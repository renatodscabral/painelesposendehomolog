/* v15.12 · Teste do Motor de Consulta Automática de IE e IM pelo CNPJ.
   PARTE 1 — unidade da biblioteca (netlify/lib/consulta-fiscal*.mjs): situação da IE (Habilitada/Isento/Baixada), leitura tolerante dos formatos de cada fonte,
             escolha pela UF, registro das 9 praças e conectores de IM.
   PARTE 2 — endpoint GET/POST /api/consulta-fiscal no servidor local, com TODAS as APIs públicas SIMULADAS por um servidor de teste (nenhuma chamada externa; dados FICTÍCIOS):
             cascata BrasilAPI → CNPJá → CNPJ.ws → OpenCNPJ → ReceitaWS → CCC, filtro por UF, Isento/Baixada, outra UF, tempo limite, pausa por 429 da fonte,
             sessão obrigatória, validação, cache, limite de uso, IM "manual" com atalho do portal nas 9 praças e conector aberto de IM por variável de ambiente.
   PARTE 3 — tela (navegador real, painel real + servidor real): ver mais abaixo (preenchimento nas fichas e atualização em lote).
   Uso:
     bash tests/preparar-banco.sh
     S=http://127.0.0.1:8896
     CNPJ_URL_BRASILAPI="$S/brasil/{cnpj}" CNPJ_URL_MINHARECEITA="$S/minha/{cnpj}" FISCAL_URL_CNPJA="$S/cnpja/{cnpj}" FISCAL_URL_CNPJWS="$S/cnpjws/{cnpj}" \
     FISCAL_URL_OPENCNPJ="$S/opencnpj/{cnpj}" FISCAL_URL_RECEITAWS="$S/receitaws/{cnpj}" FISCAL_URL_CCC="$S/ccc/{cnpj}?uf={uf}" FISCAL_TOKEN_CCC=tok-teste \
     FISCAL_TIMEOUT_MS=700 FISCAL_IM_CONECTORES='{"2408102":{"url":"'$S'/im/{cnpj}","campo":"dados.inscricao","nome":"Conector de teste"}}' \
     NETLIFY_DB_URL=postgres://… node tests/servidor-local.mjs 8890 &
     NETLIFY_DB_URL=postgres://… node tests/teste-consulta-ie-im-1512.mjs */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { gerar } from '../netlify/lib/senha.mjs';
import { situacaoIE, itemIE, coletarIE, escolherIE, consultarFiscal, corpoPlano, fontesIE, limparCache } from '../netlify/lib/consulta-fiscal.mjs';
import { MUNICIPIOS, resolverMunicipio, caminho, sem, consultarIM } from '../netlify/lib/consulta-fiscal-municipios.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const U = 'http://localhost:8890', OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1200) : '')); };
const db = new pg.Pool({ connectionString: process.env.NETLIFY_DB_URL }), sql = (t, p) => db.query(t, p).then(r => r.rows);
const doc = async (caminhoDoc, dados) => { const i = caminhoDoc.lastIndexOf('/'); await sql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ($1, $2, $3, $4) ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`, [caminhoDoc, caminhoDoc.slice(0, i), caminhoDoc.slice(i + 1), dados]); };
const usuario = (id, perfil, cpf, extra = {}) => doc('usuarios/' + id, { perfil, nome: 'Teste ' + id, cpf, ativo: true, permissoes: {}, trocarSenha: false, senha: gerar('Teste2026Ab', 'sal-' + id), ...extra });
async function login(cpf) { const r = await fetch(U + '/api/sessao', { method: 'POST', headers: { 'content-type': 'application/json', 'x-painel': '1' }, body: JSON.stringify({ cpf, senha: 'Teste2026Ab' }) }); const c = r.headers.get('set-cookie'); if (!c) throw new Error('login falhou ' + r.status); return c.split(';')[0]; }
const get = async (rota, ck) => { const r = await fetch(U + rota, { headers: ck ? { cookie: ck } : {} }); let j = {}; try { j = await r.json(); } catch { /* sem corpo */ } return { s: r.status, j }; };
const post = async (rota, corpo, ck) => { const r = await fetch(U + rota, { method: 'POST', headers: { 'content-type': 'application/json', 'x-painel': '1', ...(ck ? { cookie: ck } : {}) }, body: JSON.stringify(corpo) }); let j = {}; try { j = await r.json(); } catch { /* sem corpo */ } return { s: r.status, j }; };
const gerarCnpj = base12 => { const c = base12.split('').map(Number); for (const n of [12, 13]) { let s = 0, p = n - 7; for (let i = 0; i < n; i++) { s += c[i] * p--; if (p < 2) p = 9; } const r = s % 11; c.push(r < 2 ? 0 : 11 - r); } return c.join(''); };
let seq = 0; const novoCnpj = () => gerarCnpj(String(700000000000 + (++seq) * 7919).padStart(12, '0').slice(-12));

/* ---------- infraestrutura: API pública simulada + usuários de teste ---------- */
const hits = {}; const reg = (prov, cnpj, req) => { (hits[prov] ||= []).push({ cnpj, auth: req.headers.authorization || '', url: req.url }); };
const cenario = {}; // cenario[cnpj][prov] = status | 'lento' | 'vazio' | corpo (objeto)
const CAD = { razao_social: 'LOJA MODELO FISCAL LTDA', nome_fantasia: 'MODELO FISCAL', cep: 50030230, descricao_tipo_de_logradouro: 'AVENIDA', logradouro: 'CONDE DA BOA VISTA', numero: '1000', complemento: 'LOJA 5', bairro: 'BOA VISTA', municipio: 'RECIFE', uf: 'PE', codigo_municipio_ibge: 2611606, descricao_situacao_cadastral: 'ATIVA', capital_social: 1000 };
const upstream = http.createServer((req, res) => {
  const [, prov, resto] = req.url.split('?')[0].split('/'), cnpj = resto; reg(prov, cnpj, req);
  const fim = (st, corpo) => { res.writeHead(st, { 'content-type': 'application/json' }); res.end(JSON.stringify(corpo)); };
  const c = cenario[cnpj]?.[prov];
  if (c === 'lento') return setTimeout(() => fim(200, { ...CAD }), 2500);
  if (typeof c === 'number') return fim(c, { message: 'simulado ' + c });
  if (prov === 'im') return fim(200, c ?? { dados: { inscricao: '00123-4' } });
  if (typeof c === 'object' && c) return fim(200, c);
  if (prov === 'brasil' || prov === 'minha') return fim(200, { ...CAD, ...(prov === 'minha' ? { razao_social: 'LOJA MODELO FISCAL LTDA (MR)' } : {}) });
  fim(200, {}); // as demais fontes: respondem 200 mas sem inscrição (o cenário diz o contrário quando o teste precisa)
}).listen(8896);
const qt = (p, c) => (hits[p] || []).filter(h => h.cnpj === c).length;
const setC = (c, o) => { cenario[c] = o; };

await usuario('usr-master-fi', 'MASTER', '52998224725'); await usuario('usr-op-fi', 'OPERACIONAL', '11144477735'); await usuario('usr-troca-fi', 'OPERACIONAL', '39053344705', { trocarSenha: true }); await usuario('usr-rl-fi', 'OPERACIONAL', '12345678909');
const M = await login('52998224725'), O = await login('11144477735');
const SO_TELA = !!process.env.SO_TELA; // só a PARTE 3 (depuração)
/* =============================== PARTE 1 · unidade =============================== */
if (!SO_TELA) {
console.log('=== PARTE 1 · biblioteca ===');
chk('situação da IE: isento → Isento; baixada/cancelada/suspensa/não habilitada/inativa → Baixada; habilitada/ativa/regular → Habilitada; ativo true/false como reserva; vazio → ""',
  situacaoIE({ isento: true }) === 'Isento' && ['BAIXADA', 'Cancelada', 'Suspensa', 'Não habilitado', 'Inativa', 'INAPTA', 'Cessada'].every(t => situacaoIE({ sit: t }) === 'Baixada')
  && ['Habilitada', 'ATIVA', 'Regular', 'Sem restrição', 'Normal'].every(t => situacaoIE({ sit: t }) === 'Habilitada') && situacaoIE({ ativo: true }) === 'Habilitada' && situacaoIE({ ativo: false }) === 'Baixada' && situacaoIE({}) === '',
  [situacaoIE({ sit: 'Não habilitado' }), situacaoIE({ sit: 'Inativa' })]);
chk('"Não habilitada" NÃO vira Habilitada (a negação é checada antes)', situacaoIE({ sit: 'Contribuinte não habilitado' }) === 'Baixada' && situacaoIE({ sit: 'Habilitado' }) === 'Habilitada');
const i1 = itemIE({ inscricao_estadual: '0123456-78', uf: 'pe', ativo: true }), i2 = itemIE({ number: '1234567', state: 'PB', enabled: false, type: { text: 'IE Normal' }, status: { text: 'Cancelada' } }),
  i3 = itemIE({ inscricao_estadual: 'ISENTO', estado: { sigla: 'RN' }, ativo: true }), i4 = itemIE({ inscricao_estadual: '99', ativo: true }, 'al'), i5 = itemIE({ inscricao_estadual: '' }), i6 = itemIE(null), i7 = itemIE('12345', 'PE');
chk('item de IE: BrasilAPI (uf + ativo), CNPJá (number/state/enabled/status.text), CNPJ.ws (estado.sigla), UF padrão do cadastro, vazio/nulo descartados, texto solto aceito',
  i1.numero === '0123456-78' && i1.uf === 'PE' && i1.situacao_ie === 'Habilitada' && i2.numero === '1234567' && i2.uf === 'PB' && i2.situacao_ie === 'Baixada' && i3.isento === true && i3.situacao_ie === 'Isento' && i3.numero === 'ISENTO' && i3.uf === 'RN'
  && i4.uf === 'AL' && i5 === null && i6 === null && i7.numero === '12345' && i7.uf === 'PE', [i1, i2, i3, i4, i7]);
const pBr = coletarIE({ uf: 'PE', inscricoes_estaduais: [{ inscricao_estadual: '0123456-78', ativo: true }, { inscricao_estadual: '555', uf: 'SP', ativo: false }] }),
  pWs = coletarIE({ estabelecimento: { estado: { sigla: 'PE' }, inscricoes_estaduais: [{ inscricao_estadual: '777', ativo: true, estado: { sigla: 'PE' } }] } }),
  pCj = coletarIE({ registrations: [{ number: '888', state: 'RN', enabled: true, status: { text: 'Sem restrição' } }] }), pEnv = coletarIE({ data: { inscricoes_estaduais: [{ inscricao_estadual: '444', uf: 'BA', ativo: true }] } }),
  pSolto = coletarIE({ uf: 'PE', inscricao_estadual: '321' }), pNada = coletarIE({ razao_social: 'X' }), pDup = coletarIE({ inscricoes_estaduais: [{ inscricao_estadual: '1', uf: 'PE' }, { inscricao_estadual: '1', uf: 'PE' }] });
chk('leitura tolerante dos formatos: BrasilAPI, CNPJ.ws (estabelecimento), CNPJá (registrations), envelope data, campo solto, sem IE e duplicadas',
  pBr.length === 2 && pBr[0].uf === 'PE' && pBr[1].uf === 'SP' && pWs.length === 1 && pWs[0].numero === '777' && pCj.length === 1 && pCj[0].uf === 'RN' && pEnv[0].numero === '444' && pSolto[0].numero === '321' && pSolto[0].uf === 'PE' && pNada.length === 0 && pDup.length === 1,
  [pBr, pWs, pCj, pEnv, pSolto, pDup]);
const cs = [itemIE({ inscricao_estadual: 'A', uf: 'PE', ativo: false }), itemIE({ inscricao_estadual: 'B', uf: 'PE', ativo: true }), itemIE({ inscricao_estadual: 'C', uf: 'SP', ativo: true }), itemIE({ inscricao_estadual: 'ISENTO', uf: 'PE' })];
const e1 = escolherIE(cs, 'PE'), e2 = escolherIE(cs, 'SP'), e3 = escolherIE(cs, 'BA'), e4 = escolherIE([cs[0]], 'PE'), e5 = escolherIE([itemIE({ inscricao_estadual: '9', ativo: true })], 'PE');
chk('escolha pela UF: com várias, a habilitada da UF vem primeiro (depois Isento, depois Baixada); UF sem inscrição → nenhuma e as outras ficam como candidatas',
  e1.escolhida.numero === 'B' && e1.daUf.map(c => c.numero).join() === 'B,ISENTO,A' && e2.escolhida.numero === 'C' && e3.escolhida === null && e3.outras.length === 4 && e4.escolhida.numero === 'A' && e5.escolhida?.numero === '9',
  [e1.daUf.map(c => c.numero), e2.escolhida, e3, e5]);
chk('9 praças de IM cadastradas por código IBGE, todas "manual" com link https oficial e orientação',
  ['2611606', '2607901', '2609600', '2610707', '2604106', '2408102', '2507507', '2704302', '2927408'].every(c => MUNICIPIOS[c] && MUNICIPIOS[c].modo === 'manual' && /^https:\/\//.test(MUNICIPIOS[c].link) && MUNICIPIOS[c].orientacao.length > 20) && Object.keys(MUNICIPIOS).length >= 9,
  Object.keys(MUNICIPIOS));
chk('município resolvido por IBGE, por nome sem acento/caixa + UF; nome igual em outra UF não casa; desconhecido → null',
  resolverMunicipio({ ibge: '2611606' })?.nome === 'Recife' && resolverMunicipio({ municipio: 'JABOATAO DOS GUARARAPES', uf: 'pe' })?.ibge === '2607901' && resolverMunicipio({ municipio: 'joão pessoa', uf: 'PB' })?.ibge === '2507507'
  && resolverMunicipio({ municipio: 'Recife', uf: 'SP' }) === null && resolverMunicipio({ municipio: 'Cidade Que Nao Existe', uf: 'PE' }) === null && sem('São Luís') === 'sao luis' && caminho({ a: { b: [{ c: 7 }] } }, 'a.b[0].c') === 7 && caminho({}, 'a.b') === undefined);
const fakeFetch = (st, corpo) => async () => ({ status: st, ok: st >= 200 && st < 300, json: async () => corpo });
const imU = await consultarIM({ cnpj: '11444777000161', municipio: 'Cidade Que Nao Existe', uf: 'PE', fetchImpl: fakeFetch(200, {}) });
chk('IM de município fora do cadastro → manual, sem link, com orientação genérica; campo segue editável (nenhuma chamada externa)', imU.im_status === 'manual' && imU.im_link === '' && /prefeitura/i.test(imU.im_orientacao) && imU.inscricao_municipal === '', imU);
limparCache();
const cnpjU = novoCnpj();
const r0 = await consultarFiscal(cnpjU, { fetchImpl: async () => ({ status: 503, ok: false, json: async () => ({}) }) });
chk('biblioteca: todas as fontes fora do ar → ok:false/502, sem lançar exceção', r0.ok === false && r0.status === 502 && r0.tentativas.length >= 2, r0);
limparCache();
const r1 = await consultarFiscal('11.444.777/0001-62'), r2 = await consultarFiscal(cnpjU, { uf: 'P' }), r3 = await consultarFiscal(cnpjU, { codigoIbge: '123' });
chk('biblioteca: CNPJ com dígito errado, UF e IBGE inválidos → 400 antes de qualquer chamada externa', r1.status === 400 && r2.status === 400 && r3.status === 400 && r1.tentativas.length === 0, [r1.status, r2.status, r3.status]);
const ins = fontesIE().map(f => f.id);
chk('ordem das fontes de IE: BrasilAPI, CNPJá, CNPJ.ws, OpenCNPJ, ReceitaWS (+ CCC só quando FISCAL_URL_CCC está definida)', ins.slice(0, 5).join() === 'brasilapi,cnpja,cnpjws,opencnpj,receitaws', ins);

console.log('\n=== PARTE 2 · endpoint /api/consulta-fiscal ===');
const f0 = await get('/api/consulta-fiscal?cnpj=' + novoCnpj());
chk('sem sessão → 401 e nenhuma chamada externa', f0.s === 401 && Object.keys(hits).length === 0, [f0.s, hits]);
let TK; try { TK = await login('39053344705'); } catch { TK = null; }
chk('sessão com troca de senha pendente → 401', (TK ? (await get('/api/consulta-fiscal?cnpj=' + novoCnpj(), TK)).s : 401) === 401);
const v1 = await get('/api/consulta-fiscal?cnpj=11.444.777/0001-62', M), v2 = await get('/api/consulta-fiscal', M), v3 = await get('/api/consulta-fiscal?cnpj=11444777000161&uf=PEX', M), v4 = await get('/api/consulta-fiscal?cnpj=11444777000161&codigo_ibge=12', M);
const v5 = await fetch(U + '/api/consulta-fiscal', { method: 'DELETE', headers: { cookie: M, 'x-painel': '1' } }), v6 = await fetch(U + '/api/consulta-fiscal', { method: 'POST', headers: { cookie: M, 'x-painel': '1', 'content-type': 'application/json' }, body: '{nao-json' });
chk('CNPJ com dígito errado/ausente, UF e IBGE inválidos, JSON quebrado → 400; método DELETE → 405; tudo sem chamada externa',
  v1.s === 400 && v2.s === 400 && v3.s === 400 && v4.s === 400 && v5.status === 405 && v6.status === 400 && /inválido/i.test(v1.j.erro) && Object.keys(hits).length === 0, [v1.s, v2.s, v3.s, v4.s, v5.status, v6.status, hits]);

/* ---- 2.1 BrasilAPI já traz as inscrições (duas UFs) ---- */
const A = novoCnpj();
setC(A, { brasil: { ...CAD, inscricoes_estaduais: [{ inscricao_estadual: '0123456-78', uf: 'PE', ativo: true }, { inscricao_estadual: '110.042.490.114', uf: 'SP', ativo: true }] } });
const a1 = await get('/api/consulta-fiscal?cnpj=' + encodeURIComponent(A.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')), M);
chk('BrasilAPI traz 2 inscrições → escolhe a da UF do cadastro (PE): inscricao_estadual, uf, situacao_ie "Habilitada", isento false, fonte brasilapi; cadastro e IBGE vêm juntos',
  a1.s === 200 && a1.j.ok && a1.j.inscricao_estadual === '0123456-78' && a1.j.uf === 'PE' && a1.j.situacao_ie === 'Habilitada' && a1.j.isento === false && a1.j.ie_status === 'encontrada' && a1.j.ie_fonte === 'brasilapi' && a1.j.fonte === 'brasilapi'
  && a1.j.dados.razaoSocial === 'LOJA MODELO FISCAL LTDA' && a1.j.dados.codigoIbge === '2611606' && a1.j.dados.cep === '50030230' && a1.j.ie_candidatas.length === 2, a1);
chk('achou a IE na 1ª fonte → as outras fontes de IE nem são chamadas (cascata para na primeira)', ['cnpja', 'cnpjws', 'opencnpj', 'receitaws', 'ccc'].every(p => qt(p, A) === 0) && qt('brasil', A) === 1, hits);
const a2 = await get('/api/consulta-fiscal?cnpj=' + A + '&uf=SP', M);
chk('?uf=SP filtra pela UF pedida (não pela do cadastro): devolve a inscrição de SP', a2.s === 200 && a2.j.inscricao_estadual === '110.042.490.114' && a2.j.uf === 'SP' && a2.j.situacao_ie === 'Habilitada', a2.j);
const a3 = await get('/api/consulta-fiscal?cnpj=' + A + '&uf=BA', M);
chk('?uf=BA (empresa sem IE na Bahia) → ie_status "outra_uf", IE vazia e as candidatas de PE/SP listadas para conferência (o painel não preenche com IE de outro estado)',
  a3.s === 200 && a3.j.ie_status === 'outra_uf' && a3.j.inscricao_estadual === '' && a3.j.uf === 'BA' && a3.j.ie_candidatas.length === 2 && qt('cnpja', A) >= 1, a3.j);
const antes = qt('brasil', A), a4 = await get('/api/consulta-fiscal?cnpj=' + A + '&uf=SP', M);
chk('mesma consulta de novo (mesma UF) → vem do cache, sem nova chamada à BrasilAPI', a4.j.cache === true && a4.j.inscricao_estadual === '110.042.490.114' && qt('brasil', A) === antes && antes === 3, [antes, qt('brasil', A), a4.j.cache]);

/* ---- 2.2 cascata ---- */
const B = novoCnpj(); setC(B, { cnpja: { registrations: [{ number: '1234567', state: 'PE', enabled: true, status: { text: 'Sem restrição' }, type: { text: 'IE Normal' } }] } });
const b1 = await get('/api/consulta-fiscal?cnpj=' + B, M);
chk('BrasilAPI sem IE → CNPJá (formato registrations/number/state/enabled): Habilitada, fonte cnpja; CNPJ.ws não é chamada', b1.s === 200 && b1.j.inscricao_estadual === '1234567' && b1.j.situacao_ie === 'Habilitada' && b1.j.ie_fonte === 'cnpja' && qt('cnpjws', B) === 0, [b1.s, b1.j.ie_fonte, b1.j.inscricao_estadual]);
const Cx = novoCnpj(); setC(Cx, { cnpja: 500, cnpjws: { estabelecimento: { estado: { sigla: 'PE' }, inscricoes_estaduais: [{ inscricao_estadual: '7654321', ativo: false, atualizado_em: '2026-01-01', estado: { sigla: 'PE' } }] } } });
const c1 = await get('/api/consulta-fiscal?cnpj=' + Cx, M);
chk('CNPJá fora do ar (500) → CNPJ.ws; inscrição inativa → situacao_ie "Baixada" (IE preenchida, marcada como baixada)', c1.s === 200 && c1.j.inscricao_estadual === '7654321' && c1.j.situacao_ie === 'Baixada' && c1.j.ie_fonte === 'cnpjws' && c1.j.ie_status === 'encontrada' && qt('cnpja', Cx) === 1, c1.j);
const D = novoCnpj(); setC(D, { cnpja: 404, cnpjws: { estabelecimento: { inscricoes_estaduais: [{ inscricao_estadual: 'ISENTO', ativo: true, estado: { sigla: 'PE' } }] } } });
const d1 = await get('/api/consulta-fiscal?cnpj=' + D, M);
chk('contribuinte Isento → isento:true, situacao_ie "Isento", ie_status "isento" e o valor ISENTO',
  d1.s === 200 && d1.j.isento === true && d1.j.situacao_ie === 'Isento' && d1.j.ie_status === 'isento' && d1.j.inscricao_estadual === 'ISENTO', d1.j);
const E = novoCnpj(); setC(E, { cnpja: 'vazio', cnpjws: 404, opencnpj: { success: true, data: { inscricao_estadual: '9988776', uf: 'PE' } } });
const e1x = await get('/api/consulta-fiscal?cnpj=' + E, M);
chk('OpenCNPJ (envelope data + campo solto) entra na cascata depois de CNPJá e CNPJ.ws', e1x.s === 200 && e1x.j.inscricao_estadual === '9988776' && e1x.j.ie_fonte === 'opencnpj' && qt('receitaws', E) === 0, [e1x.s, e1x.j.ie_fonte, e1x.j.inscricao_estadual]);
const F = novoCnpj(); setC(F, { receitaws: { status: 'OK', inscricao_estadual: '112233', uf: 'PE' } });
const f1 = await get('/api/consulta-fiscal?cnpj=' + F, M);
chk('ReceitaWS é a reserva seguinte (quando traz IE)', f1.s === 200 && f1.j.inscricao_estadual === '112233' && f1.j.ie_fonte === 'receitaws', [f1.s, f1.j.ie_fonte]);
const G = novoCnpj(); setC(G, { ccc: { inscricoes_estaduais: [{ inscricao_estadual: '445566', uf: 'PE', situacao: 'Habilitado' }] } });
const g1 = await get('/api/consulta-fiscal?cnpj=' + G + '&uf=pe', M);
chk('CCC/SINTEGRA (provedor configurado) é a última reserva, recebe a UF na URL e o token no cabeçalho Authorization',
  g1.s === 200 && g1.j.inscricao_estadual === '445566' && g1.j.ie_fonte === 'ccc' && g1.j.situacao_ie === 'Habilitada' && hits.ccc.some(h => h.cnpj === G && /uf=PE/.test(h.url) && h.auth === 'Bearer tok-teste'), [g1.j.ie_fonte, hits.ccc]);
const H = novoCnpj();
const h1 = await get('/api/consulta-fiscal?cnpj=' + H, M);
chk('nenhuma fonte traz IE → 200 com ie_status "nao_encontrada", IE vazia (campo segue editável) e o cadastro preenchido; fontes tentadas listadas',
  h1.s === 200 && h1.j.ie_status === 'nao_encontrada' && h1.j.inscricao_estadual === '' && h1.j.situacao_ie === '' && h1.j.dados.razaoSocial === 'LOJA MODELO FISCAL LTDA' && h1.j.fontes.length >= 6, h1.j);
const I = novoCnpj(); setC(I, { brasil: 500, minha: { ...CAD, razao_social: 'SO MINHA RECEITA' }, cnpja: { registrations: [{ number: '3030', state: 'PE', enabled: true }] } });
const i1x = await get('/api/consulta-fiscal?cnpj=' + I, M);
chk('BrasilAPI fora do ar → cadastro pela MinhaReceita e IE pela CNPJá, tudo na mesma resposta', i1x.s === 200 && i1x.j.fonte === 'minhareceita' && i1x.j.dados.razaoSocial === 'SO MINHA RECEITA' && i1x.j.inscricao_estadual === '3030', [i1x.s, i1x.j.fonte, i1x.j.inscricao_estadual]);
const J = novoCnpj(); setC(J, { brasil: 404, minha: 404 });
const j1 = await get('/api/consulta-fiscal?cnpj=' + J, M);
chk('CNPJ inexistente no cadastro (404/404) → 404 e as fontes de IE nem são consultadas', j1.s === 404 && /não encontrado/i.test(j1.j.erro) && ['cnpja', 'cnpjws', 'opencnpj', 'receitaws', 'ccc'].every(p => qt(p, J) === 0), [j1, hits.cnpja?.filter(h => h.cnpj === J)]);
const K = novoCnpj(); setC(K, { brasil: 503, minha: 502, cnpja: 500, cnpjws: 500, opencnpj: 500, receitaws: 500, ccc: 500 });
const k1 = await get('/api/consulta-fiscal?cnpj=' + K, M);
chk('tudo fora do ar → 502 com mensagem para preencher à mão e o status de cada fonte', k1.s === 502 && /manualmente/i.test(k1.j.erro) && k1.j.fontes.length >= 2, k1);
const L = novoCnpj(); setC(L, { cnpja: 500, cnpjws: 500, opencnpj: 500, receitaws: 500, ccc: 500 });
const l1 = await get('/api/consulta-fiscal?cnpj=' + L, M);
chk('cadastro ok mas as fontes de IE falham (500) → 200 com ie_status "indisponivel" (diferente de "não encontrada"): o painel avisa que a IE deve ser conferida', l1.s === 200 && l1.j.ie_status === 'indisponivel' && l1.j.inscricao_estadual === '' && l1.j.dados.razaoSocial, l1.j);
const N = novoCnpj(); setC(N, { cnpja: 'lento', cnpjws: { estabelecimento: { inscricoes_estaduais: [{ inscricao_estadual: '8080', ativo: true, estado: { sigla: 'PE' } }] } } });
const t0 = Date.now(), n1 = await get('/api/consulta-fiscal?cnpj=' + N, M), dt = Date.now() - t0;
chk('fonte lenta (2,5 s) → tempo limite de 0,7 s e segue para a próxima fonte, sem prender o painel', n1.s === 200 && n1.j.inscricao_estadual === '8080' && n1.j.ie_fonte === 'cnpjws' && dt < 2200, [n1.s, n1.j.ie_fonte, dt]);
const P = novoCnpj(); setC(P, { brasil: { ...CAD, inscricoes_estaduais: [{ inscricao_estadual: 'AAA', uf: 'PE', ativo: false }, { inscricao_estadual: 'BBB', uf: 'PE', ativo: true }] } });
const p1 = await post('/api/consulta-fiscal', { cnpj: P, uf: 'PE', codigo_ibge: '2611606', municipio: 'Recife' }, O);
chk('POST JSON (cnpj, uf, codigo_ibge, municipio) por outro usuário; com duas IEs na mesma UF vale a Habilitada', p1.s === 200 && p1.j.inscricao_estadual === 'BBB' && p1.j.situacao_ie === 'Habilitada', p1);

/* ---- 2.3 Inscrição Municipal ---- */
const PRACAS = [['2611606', 'Recife', 'PE'], ['2607901', 'Jaboatão dos Guararapes', 'PE'], ['2609600', 'Olinda', 'PE'], ['2610707', 'Paulista', 'PE'], ['2604106', 'Caruaru', 'PE'], ['2408102', 'Natal', 'RN'], ['2507507', 'João Pessoa', 'PB'], ['2704302', 'Maceió', 'AL'], ['2927408', 'Salvador', 'BA']];
const Q = novoCnpj(), manuais = [];
for (const [ibge, nome, uf] of PRACAS) {
  if (ibge === '2408102') continue; // Natal tem conector aberto no ambiente de teste (verificado abaixo)
  const r = await get(`/api/consulta-fiscal?cnpj=${Q}&uf=${uf}&codigo_ibge=${ibge}`, M);
  manuais.push([nome, r.s, r.j.im_status, r.j.im_municipio, r.j.im_uf, /^https:\/\//.test(r.j.im_link || ''), (r.j.im_orientacao || '').length > 20, r.j.inscricao_municipal]);
}
chk('IM nas praças sem consulta aberta (Recife, Jaboatão, Olinda, Paulista, Caruaru, João Pessoa, Maceió, Salvador) → im_status "manual" + atalho https do portal da prefeitura + orientação; IM vazia',
  manuais.length === 8 && manuais.every(m => m[1] === 200 && m[2] === 'manual' && m[5] && m[6] && m[7] === ''), manuais);
const q2 = await get(`/api/consulta-fiscal?cnpj=${Q}&municipio=${encodeURIComponent('Jaboatão dos Guararapes')}&uf=PE`, M);
chk('sem código IBGE, a praça é achada por município + UF (sem acento/caixa) → Jaboatão', q2.s === 200 && q2.j.im_status === 'manual' && q2.j.im_codigo_ibge === '2607901' && /^https:\/\//.test(q2.j.im_link), q2.j);
const q3 = await get(`/api/consulta-fiscal?cnpj=${Q}`, M);
chk('sem código nem município informado, usa o município e o IBGE do próprio cadastro da Receita (Recife/PE → portal de Recife)', q3.s === 200 && q3.j.im_codigo_ibge === '2611606' && q3.j.im_municipio === 'Recife' && q3.j.im_status === 'manual' && !!q3.j.im_link, q3.j);
const q4 = await get(`/api/consulta-fiscal?cnpj=${Q}&municipio=${encodeURIComponent('Cidade Que Nao Existe')}&uf=PE&codigo_ibge=1234567`, M);
chk('município fora das praças cadastradas → manual, link vazio e orientação genérica (campo editável)', q4.s === 200 && q4.j.im_status === 'manual' && q4.j.im_link === '' && /prefeitura/i.test(q4.j.im_orientacao), q4.j);
const R = novoCnpj();
const r1x = await get(`/api/consulta-fiscal?cnpj=${R}&uf=RN&codigo_ibge=2408102`, M);
chk('conector aberto de IM configurado para Natal (FISCAL_IM_CONECTORES): consulta e devolve im_status "encontrada" com a IM e a fonte', r1x.s === 200 && r1x.j.im_status === 'encontrada' && r1x.j.inscricao_municipal === '00123-4' && r1x.j.im_fonte === 'Conector de teste' && qt('im', R) === 1, r1x.j);
const R2 = novoCnpj(); setC(R2, { im: 404 }); const R3 = novoCnpj(); setC(R3, { im: 500 }); const R4 = novoCnpj(); setC(R4, { im: { dados: {} } });
const r2x = await get(`/api/consulta-fiscal?cnpj=${R2}&codigo_ibge=2408102`, M), r3x = await get(`/api/consulta-fiscal?cnpj=${R3}&codigo_ibge=2408102`, M), r4x = await get(`/api/consulta-fiscal?cnpj=${R4}&codigo_ibge=2408102`, M);
chk('conector de IM: 404 → "nao_encontrada"; 500 → "indisponivel"; resposta sem o campo → "nao_encontrada"; em todos o link do portal continua disponível',
  r2x.j.im_status === 'nao_encontrada' && r3x.j.im_status === 'indisponivel' && r4x.j.im_status === 'nao_encontrada' && [r2x, r3x, r4x].every(r => r.s === 200 && /^https:\/\//.test(r.j.im_link) && r.j.inscricao_municipal === ''), [r2x.j.im_status, r3x.j.im_status, r4x.j.im_status]);

/* ---- 2.4 pausa por 429 da fonte e limite de uso (por último: mexem no estado do servidor) ---- */
const S1 = novoCnpj(), S2 = novoCnpj(); setC(S1, { cnpja: 429, cnpjws: { estabelecimento: { inscricoes_estaduais: [{ inscricao_estadual: '6001', ativo: true, estado: { sigla: 'PE' } }] } } }); setC(S2, { cnpjws: { estabelecimento: { inscricoes_estaduais: [{ inscricao_estadual: '6002', ativo: true, estado: { sigla: 'PE' } }] } } });
const s1 = await get('/api/consulta-fiscal?cnpj=' + S1, M), s2 = await get('/api/consulta-fiscal?cnpj=' + S2, M);
chk('fonte que responde 429 (limite por IP) entra em pausa de 60 s: a 1ª consulta cai para a CNPJ.ws e a 2ª nem tenta a CNPJá (nenhuma chamada nova a ela)',
  s1.s === 200 && s1.j.ie_fonte === 'cnpjws' && s2.s === 200 && s2.j.inscricao_estadual === '6002' && qt('cnpja', S1) === 1 && qt('cnpja', S2) === 0 && s2.j.fontes.some(f => f.fonte === 'cnpja' && f.status === 'pausada'), [s1.j.ie_fonte, qt('cnpja', S2), s2.j.fontes]);
let ultimo = 0, primeiro429 = 0; for (let i = 1; i <= 100; i++) { const r = await get('/api/consulta-fiscal?cnpj=1', O); ultimo = r.s; if (r.s === 429 && !primeiro429) primeiro429 = i; }
chk('limite de uso por sessão (90/min, mais folgado que o da consulta de CNPJ por causa do lote) → 429 a partir da ~91ª; a outra sessão (master) segue normal', ultimo === 429 && primeiro429 >= 60 && primeiro429 <= 92 && (await get('/api/consulta-fiscal?cnpj=1', M)).s === 400, [ultimo, primeiro429]);

/* ---- 2.5 segurança e pacote ---- */
const fonteFn = fs.readFileSync(path.join(raiz, 'netlify/functions/consulta-fiscal.mjs'), 'utf8'), fonteLib = fs.readFileSync(path.join(raiz, 'netlify/lib/consulta-fiscal.mjs'), 'utf8') + fs.readFileSync(path.join(raiz, 'netlify/lib/consulta-fiscal-municipios.mjs'), 'utf8');
chk('fonte: a função exige sessão, expõe /api/consulta-fiscal, e o código não traz chave/token/senha escritos (só variáveis de ambiente)',
  /sessaoDe\(req\)/.test(fonteFn) && /trocaPendente/.test(fonteFn) && /path: \['\/api\/consulta-fiscal'/.test(fonteFn) && !/(?:Bearer [A-Za-z0-9]{12,}|sk-[A-Za-z0-9]{10,}|token\s*[:=]\s*['"][A-Za-z0-9]{10,})/.test(fonteFn + fonteLib) && /FISCAL_TOKEN_CCC/.test(fonteLib));

} // fim das partes 1 e 2
/* ===FIM-PARTE-2=== */

/* =============================== PARTE 4 · motor do navegador (unidade, sem navegador) e Regra de Ouro =============================== */
console.log('\n=== PARTE 4 · motor Fiscal1512 (fatiado do index.html de produção) e Regra de Ouro ===');
{
  const vm = await import('node:vm'), crypto = await import('node:crypto');
  const idx = fs.readFileSync(path.join(raiz, 'public/index.html'), 'utf8'), md5 = t => crypto.createHash('md5').update(t).digest('hex');
  const iniM = idx.indexOf('const Fiscal1512 = window.Fiscal1512 = {'), fimM = idx.indexOf('/* ---- fim do motor de IE/IM v15.12 ---- */');
  chk('U0 · o motor v15.12 está no index.html, entre o marcador de início e o de fim, logo antes do arranque do painel', iniM > 0 && fimM > iniM && idx.indexOf('/* ---- fim do hotfix v15.12 ---- */') > fimM && idx.indexOf('/* ---- fim do hotfix v15.12 ---- */') < idx.indexOf('Tema.aplicar(Tema.atual());\n(async function iniciar() {'));
  const codigo = idx.slice(iniM, fimM).replace('const Fiscal1512 =', 'var Fiscal1512 =');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lojas = [], CNPJ = { valido: v => { const d = String(v).replace(/\D/g, ''); return d.length === 14 && !/^(\d)\1{13}$/.test(d) && d !== '11222333000199'; }, formatar: v => v };
  const ctx = { window: {}, console, esc, CNPJ, Repo: { todos: () => lojas, get: () => null }, Parceiros: { COL: 'parceiros' }, Cloud: { base: { netlify: true } }, Auth: { can: () => true }, UI: {}, Fmt: { num: n => String(n) }, campo: () => '', PainelCargaModal: {}, Audit: {}, Date, setTimeout, clearTimeout, AbortController, URLSearchParams, fetch: async () => ({ ok: false, status: 500, json: async () => ({}) }) };
  vm.createContext(ctx); vm.runInContext(codigo, ctx); const F = ctx.Fiscal1512;
  const jOk = (extra = {}) => ({ ok: true, ie_status: 'encontrada', inscricao_estadual: '0123456-78', uf: 'PE', situacao_ie: 'Habilitada', isento: false, ie_fonte: 'brasilapi', im_status: 'manual', inscricao_municipal: '', ...extra });
  const x1 = F.extrair(jOk()), x2 = F.extrair(jOk({ ie_status: 'isento', inscricao_estadual: 'ISENTO', situacao_ie: 'Isento', isento: true })), x3 = F.extrair(jOk({ ie_status: 'outra_uf', inscricao_estadual: '' })), x4 = F.extrair(jOk({ im_status: 'encontrada', inscricao_municipal: '123', im_fonte: 'Conector' }));
  chk('U1 · extrair(): IE só quando "encontrada"/"isento" (outra UF/não encontrada não traz IE); IM só quando "encontrada"; situação só entre as 3 permitidas', x1.ie === '0123456-78' && x1.sit === 'Habilitada' && x1.im === '' && x2.ie === 'ISENTO' && x2.sit === 'Isento' && x3.ie === '' && x3.sit === '' && x4.im === '123' && x4.fonteIm === 'Conector' && F.extrair(jOk({ situacao_ie: 'Qualquer' })).sit === '', [x1, x2, x3, x4]);
  const l0 = { id: 'a', uf: 'PE', cidade: 'Recife', inscricaoEstadual: '', inscricaoMunicipal: '' };
  const n1 = F.novosCampos(l0, jOk({ im_status: 'encontrada', inscricao_municipal: '555', im_fonte: 'C' })), n2 = F.novosCampos({ ...l0, inscricaoEstadual: 'MINHA', inscricaoMunicipal: 'MINHA-IM' }, jOk({ im_status: 'encontrada', inscricao_municipal: '555' })), n3 = F.novosCampos({ ...l0, uf: 'RN' }, jOk()), n4 = F.novosCampos({ ...l0, inscricaoEstadual: '0123456-78' }, jOk()), n5 = F.novosCampos({ ...l0, inscricaoEstadual: '0123456-78', ieSituacao: 'Baixada' }, jOk());
  chk('U2 · lote: preenche só o que está em branco (IE, situação, IM, fontes e data); nunca sobrescreve IE/IM já cadastradas; IE de outra UF da loja não entra', n1.ie && n1.im && n1.campos.inscricaoEstadual === '0123456-78' && n1.campos.ieSituacao === 'Habilitada' && n1.campos.inscricaoMunicipal === '555' && !!n1.campos.fiscalConsultadoEm
    && Object.keys(n2.campos).length === 0 && !n3.campos.inscricaoEstadual && n3.ie === false, [n1, n2, n3]);
  chk('U3 · lote: IE já cadastrada IGUAL à da consulta só completa a situação (se estava vazia); com situação já escolhida não mexe em nada', n4.campos.ieSituacao === 'Habilitada' && !n4.campos.inscricaoEstadual && Object.keys(n5.campos).length === 0, [n4, n5]);
  const gr = F.agrupar([{ id: '1', cnpj: '11.444.777/0001-61', uf: 'pe', cidade: 'Recife' }, { id: '2', cnpj: '11444777000161', uf: 'PE', cidade: 'RECIFE' }, { id: '3', cnpj: '11444777000161', uf: 'PE', cidade: 'Olinda' }, { id: '4', cnpj: '22.333.444/0001-81', uf: 'RN', cidade: 'Natal' }]);
  chk('U4 · agrupar(): lojas com o mesmo CNPJ + UF + cidade (sem acento/caixa) dividem UMA consulta; cidade diferente é outra consulta', gr.length === 3 && gr[0].lojas.length === 2 && gr[0].uf === 'PE', gr.map(g => [g.cnpj, g.uf, g.cidade, g.lojas.length]));
  lojas.push({ id: 'l1', cnpj: '11.444.777/0001-61', inscricaoEstadual: '', inscricaoMunicipal: '' }, { id: 'l2', cnpj: '11.444.777/0001-61', inscricaoEstadual: 'x', inscricaoMunicipal: '' }, { id: 'l3', cnpj: '11.444.777/0001-61', inscricaoEstadual: 'x', inscricaoMunicipal: 'y' }, { id: 'l4', cnpj: '11.222.333/0001-99', inscricaoEstadual: '', inscricaoMunicipal: '' }, { id: 'l5', cnpj: '', inscricaoEstadual: '', inscricaoMunicipal: '  ' });
  chk('U5 · alvoDoLote(): CNPJ válido + IE ou IM em branco (espaços contam como branco); completa, sem CNPJ ou com CNPJ inválido ficam de fora', F.alvoDoLote().map(l => l.id).join() === 'l1,l2', F.alvoDoLote().map(l => l.id));
  /* gravação de Fornecedor/Empresa */
  F._pend = { tipo: 'empresa', pj: true, cnpj: '11444777000161', nome: 'ACME', t: Date.now(), extras: { inscricaoEstadual: '1', ieSituacao: 'Isento', inscricaoMunicipal: '2' } };
  const e1 = F.injetar('config', 'empresas', { lista: [{ id: 'x', cnpj: '22333444000181', nome: 'OUTRA' }, { id: 'a', cnpj: '11444777000161', nome: 'ACME' }] });
  chk('U6 · gravação da Empresa: os extras entram só na empresa do CNPJ da ficha (e uma única vez); outras coleções e outras empresas não mudam', e1.lista[1].ieSituacao === 'Isento' && e1.lista[1].inscricaoMunicipal === '2' && !e1.lista[0].ieSituacao && F._pend === null && F.injetar('config', 'empresas', { lista: [{ id: 'a', cnpj: '11444777000161' }] }).lista[0].ieSituacao === undefined, e1);
  F._pend = { tipo: 'empresa', pj: true, cnpj: '', nome: 'Açaí Calçados', t: Date.now(), extras: { inscricaoEstadual: '9' } };
  const e2 = F.injetar('config', 'empresas', { lista: [{ id: 'b', cnpj: '', nome: 'ACAI CALCADOS' }] });
  chk('U7 · empresa sem CNPJ: casa pelo nome (sem acento/caixa)', e2.lista[0].inscricaoEstadual === '9', e2);
  F._pend = { tipo: 'fornecedor', pj: true, t: Date.now(), extras: { ieSituacao: 'Baixada', inscricaoMunicipal: '7' } };
  const f1 = F.injetar('parceiros', 'par-1', { nome: 'F' }), f1b = F.injetar('parceiros', 'par-2', { nome: 'G' });
  F._pend = { tipo: 'fornecedor', pj: false, t: Date.now(), extras: { ieSituacao: 'Baixada' } }; const f2 = F.injetar('parceiros', 'par-3', { nome: 'PF' });
  F._pend = { tipo: 'fornecedor', pj: true, t: Date.now() - 5000, extras: { ieSituacao: 'Baixada' } }; const f3 = F.injetar('parceiros', 'par-4', { nome: 'VELHO' });
  chk('U8 · gravação do Fornecedor: extras entram no documento de "parceiros" uma única vez; pessoa física não leva IE/IM; extras velhos (>2,5 s) são descartados', f1.ieSituacao === 'Baixada' && f1.inscricaoMunicipal === '7' && f1b.ieSituacao === undefined && f2.ieSituacao === undefined && f3.ieSituacao === undefined, [f1, f1b, f2, f3]);
  const rl = F.resumoDoLote({ consultas: 4, total: 6, atualizadas: 3, ie: 3, im: 1, semNovidade: 2, imManual: 2, ieNaoAchada: 1, falhas: ['11.444.777/0001-61: x'], parou: '', imMunicipios: { 'Recife/PE': 1, 'Olinda/PE': 1 } });
  chk('U9 · resumo do lote: lojas atualizadas, IE e IM preenchidas, sem novidade, avisos de IE não achada e de municípios sem consulta aberta, e falhas', /3 lojas atualizadas de 6 lojas consultadas \(4 consultas de CNPJ\)/.test(rl.linhas[0]) && /IE preenchida em 3 · IM preenchida em 1/.test(rl.linhas[1]) && rl.avisos.some(a => /sem IE encontrada/.test(a)) && rl.avisos.some(a => /Recife\/PE, Olinda\/PE/.test(a)) && rl.avisos.some(a => /0001-61: x/.test(a)), rl);
  const ma = F.atalho({ municipio: 'JABOATAO DOS GUARARAPES', uf: 'PE' }), mb = F.atalho({ ibge: '2927408' });
  chk('U10 · atalho local do portal (sem servidor): por nome sem acento/caixa + UF ou por IBGE; município fora da lista → null', ma && /^https:\/\//.test(ma.link) && ma.nome === 'Jaboatão dos Guararapes' && mb && mb.nome === 'Salvador' && F.atalho({ municipio: 'Atlantis', uf: 'PE' }) === null);
  chk('U11 · lista de municípios embutida no navegador = a do servidor (netlify/lib/consulta-fiscal-municipios.mjs), campo a campo', (() => { const a = Object.keys(MUNICIPIOS).sort(), b = Object.keys(F.MUNICIPIOS).sort(); return a.join() === b.join() && a.every(k => ['nome', 'uf', 'rotulo', 'link', 'portal', 'orientacao', 'modo'].every(c => MUNICIPIOS[k][c] === F.MUNICIPIOS[k][c])); })());
  chk('U12 · situações e tons do badge: Habilitada=ok, Isento=info, Baixada=bad; outra coisa não vira badge', F.tom('Habilitada') === 'ok' && F.tom('Isento') === 'info' && F.tom('Baixada') === 'bad' && F.badge('Qualquer') === '' && /pill ok/.test(F.badge('Habilitada')));
  const cinv = await F.consultar('11222333000199'), cok = await F.consultar('11444777000161', { uf: 'PE', municipio: 'Recife' }), semNet = await (async () => { ctx.Cloud.base.netlify = false; const r = await F.consultar('11444777000161', { uf: 'PE', municipio: 'Olinda' }); ctx.Cloud.base.netlify = true; return r; })();
  chk('U13 · consultar(): CNPJ inválido não chama o servidor; erro 500 devolve indisponível COM o atalho do portal; fora do Netlify devolve aviso e o atalho local', cinv.invalido === true && cok.ok === false && cok.indisponivel === true && /^https:\/\//.test(cok.manual && cok.manual.link) && semNet.indisponivel === true && /Netlify/.test(semNet.motivo) && semNet.manual && semNet.manual.nome === 'Olinda', [cinv, cok, semNet]);
  /* Regra de Ouro */
  const ler = f => fs.readFileSync(path.join(raiz, f));
  chk('R1 · fcx.html, contabilidade.html e contabilidade_v1391.html byte a byte iguais às da v15.11', md5(ler('public/fcx.html')) === 'e0b1814410c17332b6225c2b39682ba7' && md5(ler('public/contabilidade.html')) === 'a41642fbe1908cac67d067b66dfcd4aa' && md5(ler('public/contabilidade_v1391.html')) === 'ea73d20b5f2769c8c2dd20323b71f3d5');
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const NOVOS = ['netlify/functions/consulta-fiscal.mjs', 'netlify/lib/consulta-fiscal.mjs', 'netlify/lib/consulta-fiscal-municipios.mjs'];
  const M15 = ['netlify/lib/seguranca.mjs', 'netlify/lib/sessao.mjs', 'netlify/functions/sessao.mjs', 'netlify/lib/documentos.mjs']; /* v15.15: 3 arquivos alterados + 1 novo (expiração de senha) — todos os demais seguem iguais */
  /* v15.17: + 2 arquivos NOVOS em netlify/ (functions/ia-assistente.mjs e lib/ia-assistente-1517.mjs — IA opcional do assistente); nenhum existente foi tocado. v15.16: 11 arquivos alterados (estes 10 + lib/documentos.mjs, já em M15; Drive, backups, ETag/304, cron, purga de mudanças, migrações embutidas) + 5 novos (storage-nuvem, arquivos-drive, economia-1516, arquivos-drive-agendado e a migração do esquema); os demais seguem iguais */
  const M16 = ['netlify/functions/arquivos.mjs', 'netlify/functions/backup-agendado.mjs', 'netlify/functions/docs.mjs', 'netlify/functions/mudancas.mjs', 'netlify/functions/notificacoes-agendadas.mjs', 'netlify/functions/saude.mjs', 'netlify/lib/backup-nuvem.mjs', 'netlify/lib/db.mjs', 'netlify/lib/notif-motor.mjs', 'netlify/lib/migracoes-embutidas.mjs', 'netlify/database/migrations/20261217120000_esquema_storage_nuvem.sql', 'netlify/functions/arquivos-drive-agendado.mjs', 'netlify/lib/arquivos-drive.mjs', 'netlify/lib/economia-1516.mjs', 'netlify/lib/storage-nuvem.mjs', 'netlify/functions/ia-assistente.mjs', 'netlify/lib/ia-assistente-1517.mjs', 'netlify/functions/armazenamento.mjs', 'netlify/lib/armazenamento-1519.mjs', /* v15.21: 5 arquivos NOVOS (regras.mjs só ganhou 1 linha e é conferido SEM ela: igual ao da v15.20) */ 'netlify/lib/auditoria-loja-1521.mjs', 'netlify/functions/auditoria-loja.mjs', 'netlify/lib/historico-frio-1521.mjs', 'netlify/functions/historico-frio.mjs', 'netlify/functions/historico-frio-agendado.mjs'];
  const todos = walk(path.join(raiz, 'netlify')).map(f => path.relative(raiz, f).split(path.sep).join('/')).sort(), antigos = todos.filter(f => !NOVOS.includes(f) && !M15.includes(f) && !M16.includes(f)).map(r => md5(r === 'netlify/lib/regras.mjs' ? Buffer.from(fs.readFileSync(path.join(raiz, 'netlify/lib/regras.mjs'), 'utf8').replace(/^  auditoria_loja_modelos:.*\n/m, '')) : ler(r)) + '  ' + r); /* v15.21: regras.mjs só ganhou 1 linha (4 coleções novas); sem ela é o da v15.20 */
  chk('R2 · netlify/: os 51 arquivos que já existiam na v15.11 e a v15.15 e a v15.16 não tocaram seguem byte a byte iguais (a v15.12 só ACRESCENTOU os 3 arquivos da consulta fiscal; a v15.15 alterou sessao/documentos e acrescentou seguranca)', NOVOS.every(f => todos.includes(f)) && antigos.length === 51 && md5(antigos.join('\n')) === 'db92eda6fc9a8aeb6d90668285049676', [antigos.length, md5(antigos.join('\n'))]);
  const tira14 = t => { const h0 = t.indexOf('<!-- v15.14 · PWA'), h1 = t.indexOf('<!-- /v15.14 -->\n'), b0 = t.indexOf('/* ---- v15.14 · PWA no celular'), b1 = t.indexOf('/* ---- fim do hotfix v15.14 ---- */\n\n'); return h0 > 0 && h1 > h0 && b0 > h1 && b1 > b0 ? (t.slice(0, h0) + t.slice(h1 + '<!-- /v15.14 -->\n'.length, b0) + t.slice(b1 + '/* ---- fim do hotfix v15.14 ---- */\n\n'.length)).replace("  BUILD: 'v15.14',", "  BUILD: 'v15.13',") : t; }; // v15.14: PWA = tags do <head> + 1 bloco por cima; tirando-os (e voltando o selo) volta o arquivo da v15.13
const tira18 = t => { const b0 = t.indexOf('/* ---- v15.18 · '), F = '/* ---- fim do hotfix v15.18 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1518: \{ versao: 'v15\.18', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.18',", "  BUILD: 'v15.17',"); }; // v15.18: 1 bloco por cima (Azul Marinho + Assistente Executor), a flag gestao_v1518 e o selo; tirando-os o arquivo volta a ser o da v15.17
const tira21 = t => { const A0 = '/* ---- v15.21 · ', F = '/* ---- fim da v15.21 ---- */\n\n', b0 = t.indexOf(A0), b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; let r = t.slice(0, b0) + t.slice(b1 + F.length); const a = r.indexOf('gestao_v1521: { versao'), z = r.indexOf('gestao_v1519: {'); if (a > 0 && z > a) r = r.slice(0, a) + r.slice(z); return r.replace("  BUILD: 'v15.21',", "  BUILD: 'v15.20',"); }; // v15.21: 1 bloco por cima (Comercial Diário, Auditoria de Loja e Histórico Frio) + flag + selo; tirando-os o arquivo volta a ser o da v15.20
const tira20 = t => t.replace("  BUILD: 'v15.20',", "  BUILD: 'v15.19',"); // v15.20: só o selo (ajuste de backend, sem camada nem flag nova); tirando-o o arquivo volta a ser o da v15.19
const tira19 = t => { const b0 = t.indexOf('/* ---- v15.19 · '), F = '/* ---- fim do hotfix v15.19 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1519: \{ versao: 'v15\.19', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.19',", "  BUILD: 'v15.18',"); }; // v15.19: 1 bloco por cima (Diurno #F3F5F9, painel do Drive, Digest, Assistente 2.0), a flag gestao_v1519 e o selo; tirando-os o arquivo volta a ser o da v15.18
const tira17 = t => { const b0 = t.indexOf('/* ---- v15.17 · Assistente'), F = '/* ---- fim do hotfix v15.17 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1517: \{ versao: 'v15\.17', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.17',", "  BUILD: 'v15.16',"); }; // v15.17: 1 bloco por cima (assistente + faróis do PDF), a flag gestao_v1517 e o selo; tirando-os o arquivo volta a ser o da v15.16
const tira16 = t => { const b0 = t.indexOf('/* ---- v15.16 · Off-load'), F = '/* ---- fim do hotfix v15.16 ---- */\n\n', b1 = t.indexOf(F); return b0 > 0 && b1 > b0 ? (t.slice(0, b0) + t.slice(b1 + F.length)).replace("  BUILD: 'v15.16',", "  BUILD: 'v15.15',") : t; }; // v15.16: 1 bloco por cima (Drive + economia) e o selo; tirando-os o arquivo volta a ser o da v15.15
const tira15 = t => { const b0 = t.indexOf('/* ---- v15.15 · Identidade Visual'), F = '/* ---- fim do hotfix v15.15 ---- */\n\n', b1 = t.indexOf(F); return b0 > 0 && b1 > b0 ? (t.slice(0, b0) + t.slice(b1 + F.length)).replace("  BUILD: 'v15.15',", "  BUILD: 'v15.14',") : t; }; // v15.15: 1 bloco por cima (CSS+JS); tirando-o (e voltando o selo) volta o arquivo da v15.14
  const idx13 = tira14(tira15(tira16(tira17(tira18(tira19(tira20(tira21(idx)))))))), ini13 = idx13.indexOf('/* ---- v15.13 · Compliance e Auditoria de Comprovantes'), fimB13 = '/* ---- fim do hotfix v15.13 ---- */\n\n', fim13 = idx13.indexOf(fimB13);
  const idx12 = (ini13 > 0 && fim13 > ini13) ? (idx13.slice(0, ini13) + idx13.slice(fim13 + fimB13.length)).replace("  BUILD: 'v15.13',", "  BUILD: 'v15.12',") : idx; // v15.13 só ACRESCENTA um bloco por cima: tirando-o, volta o arquivo da v15.12
  const ini = idx12.indexOf('/* ---- v15.12 · Motor de Consulta Automática de Inscrição Estadual (IE) e Inscrição Municipal (IM) a partir do CNPJ ----'), fimB = '/* ---- fim do hotfix v15.12 ---- */\n\n', fim = idx12.indexOf(fimB);
  const sem = ini > 0 && fim > ini ? idx12.slice(0, ini) + idx12.slice(fim + fimB.length) : '';
  chk('R3 · index.html: tirando o bloco v15.12 e voltando o selo, sai EXATAMENTE o arquivo da v15.11 (nenhum código antigo foi editado)', sem && md5(sem.replace("  BUILD: 'v15.12',", "  BUILD: 'v15.11',")) === 'c6310c59f43199e818e21a88c074cbeb', sem ? md5(sem.replace("  BUILD: 'v15.12',", "  BUILD: 'v15.11',")) : 'bloco não encontrado');
  chk('R4 · a camada só EMBRULHA o que existia (originais guardados em _o1512 / _abaDados1512 / _render1512 / _lerForm1512 / _salvar1512) e não usa localStorage nem chave de API', ['Cnpj94._o1512', 'Lojas._abaDados1512', 'Lojas._render1512', 'UI._lerForm1512', 'Repo._salvar1512', 'E._o1512'].every(t => idx12.slice(ini, fim).includes(t)) && !/localStorage|sessionStorage|sk-[A-Za-z0-9]{10}/.test(idx12.slice(ini, fim)));
}

/* =============================== PARTE 3 · tela (navegador real) =============================== */
console.log('\n=== PARTE 3 · fichas, ficha de leitura, exportação e lote (Chromium + painel real + servidor real) ===');
const { createRequire } = await import('node:module'); const req = createRequire(import.meta.url);
const resolvePw = () => { try { return req('playwright'); } catch { return req(req('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw(); const os = req('os'), { execFileSync } = req('child_process'); const XLSX = req(process.env.XLSX_PATH || 'xlsx');
const TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X', PAINEL = process.env.URL_PAINEL || 'http://localhost:8890/';
const psql = q => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', q], { maxBuffer: 1 << 28 }).toString().trim();
const ins = (col, id, d) => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('${col}/${id}','${col}','${id}','${JSON.stringify(d).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const lerDoc = (col, id) => { const t = psql(`SELECT dados::text FROM documentos WHERE caminho='${col}/${id}'`); return t ? JSON.parse(t) : null; };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const IEL = (n, uf = 'PE', ativo = true, extra = {}) => ({ ...CAD, ...extra, inscricoes_estaduais: [{ inscricao_estadual: n, uf, ativo }] });

/* ---- cenário de CNPJs (todos fictícios, com dígitos verificadores válidos) ---- */
const X = { f1: novoCnpj(), conf: novoCnpj(), iso: novoCnpj(), baix: novoCnpj(), indis: novoCnpj(), emp: novoCnpj(), forn: novoCnpj(), l801: novoCnpj(), l802: novoCnpj(), l803: novoCnpj(), l805: novoCnpj(), l808: novoCnpj() };
setC(X.f1, { brasil: IEL('0123456-78') }); setC(X.conf, { brasil: IEL('777777-7') }); setC(X.iso, { brasil: IEL('ISENTO') }); setC(X.baix, { brasil: IEL('555555-5', 'PE', false) });
setC(X.indis, { cnpja: 500, cnpjws: 500, opencnpj: 500, receitaws: 500, ccc: 500 }); setC(X.emp, { brasil: IEL('3333333-3') }); setC(X.forn, { brasil: IEL('4444444-4') });
setC(X.l801, { brasil: IEL('8010000-1') }); setC(X.l803, { brasil: IEL('8030000-3') });
setC(X.l802, { brasil: { ...CAD, uf: 'RN', municipio: 'NATAL', codigo_municipio_ibge: 2408102, inscricoes_estaduais: [{ inscricao_estadual: '20.040.040-1', uf: 'RN', ativo: true }] } });
setC(X.l808, { brasil: IEL('8080000-8', 'PE', true, { situacao: 'x' }) });
const fmt = c => c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
const LOJAS = [
  { id: 'loja-801', codigo: '81', nome: 'LOTE RECIFE A', cnpj: fmt(X.l801), cidade: 'Recife', uf: 'PE' },
  { id: 'loja-807', codigo: '87', nome: 'LOTE RECIFE B (mesmo CNPJ da A)', cnpj: fmt(X.l801), cidade: 'Recife', uf: 'PE' },
  { id: 'loja-802', codigo: '82', nome: 'LOTE NATAL', cnpj: fmt(X.l802), cidade: 'Natal', uf: 'RN' },
  { id: 'loja-803', codigo: '83', nome: 'LOTE IE JA DIGITADA', cnpj: fmt(X.l803), cidade: 'Recife', uf: 'PE', inscricaoEstadual: '99.999.999-9' },
  { id: 'loja-804', codigo: '84', nome: 'LOTE CNPJ INVALIDO', cnpj: '11.222.333/0001-99', cidade: 'Recife', uf: 'PE' },
  { id: 'loja-805', codigo: '85', nome: 'LOTE SEM IE NAS FONTES', cnpj: fmt(X.l805), cidade: 'Olinda', uf: 'PE' },
  { id: 'loja-806', codigo: '86', nome: 'LOTE JA COMPLETA', cnpj: fmt(X.f1), cidade: 'Recife', uf: 'PE', inscricaoEstadual: '1.111.111-1', ieSituacao: 'Habilitada', inscricaoMunicipal: '1234' },
  { id: 'loja-808', codigo: '88', nome: 'LOTE SEM CIDADE CADASTRADA', cnpj: fmt(X.l808), cidade: '', uf: 'PE' },
].map(l => ({ ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', contrato: { historico: [] }, horario: {}, despesas: { agua: {}, energia: {} }, seguros: [], ...l }));

{
  psql("DELETE FROM documentos WHERE colecao IN ('lojas','parceiros')"); LOJAS.forEach(l => ins('lojas', l.id, l));
  psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('config/recursos','config','recursos','{"gestao_v1394":{"ativo":true,"versao":"v13.94"},"gestao_v1399":{"ativo":true,"versao":"v13.99"},"gestao_v1407":{"ativo":true,"versao":"v14.07"}}') ON CONFLICT (caminho) DO UPDATE SET dados = documentos.dados || '{"gestao_v1394":{"ativo":true,"versao":"v13.94"},"gestao_v1399":{"ativo":true,"versao":"v13.99"},"gestao_v1407":{"ativo":true,"versao":"v14.07"}}'::jsonb`);
  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
  await p.route(/cdnjs/, r => { const u = r.request().url(); if (/xlsx\.full/.test(u)) return r.fulfill({ path: path.join(path.dirname(req.resolve((process.env.XLSX_PATH || 'xlsx') + '/package.json')), 'dist/xlsx.full.min.js'), contentType: 'application/javascript' }); return r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  const ajudas = () => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  const pronto = () => p.evaluate(() => __ate(() => Sessao.ativa && ['config', 'lojas', 'parceiros'].every(x => Repo.prontas.has(x)), 90000));
  await p.goto(PAINEL); await ajudas();
  await enviar({ cpf: '529.982.247-25', senha: 'Teste2026Ab' }); // o Master de teste criado no início (mesmo CPF do QA, sem troca de senha pendente)
  if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) await enviar({ nova: NOVA, conf: NOVA });
  else if (await p.evaluate(() => !Sessao.ativa && !!document.querySelector('.login-form [name="senha"]'))) await enviar({ cpf: '529.982.247-25', senha: TEMP });
  chk('T-1 · login no painel como Master', await pronto());
  chk('T0 · selo do painel = v15.13 ou v15.14 (a v15.12 segue por baixo) e o motor Fiscal1512 está carregado', await p.evaluate(() => ['v15.13', 'v15.14', 'v15.15', 'v15.16', 'v15.17', 'v15.18', 'v15.19', 'v15.20', 'v15.21'].includes(Recursos.BUILD) && Recursos.codigo() === Recursos.BUILD && typeof Fiscal1512 === 'object' && g94() === true), await p.evaluate(() => [Recursos.BUILD, typeof Fiscal1512]));
  const topo = '#modais > .overlay:last-child';
  const fechaModais = async () => { for (let i = 0; i < 8; i++) { const n = await p.evaluate(() => document.querySelectorAll('#modais .overlay').length); if (!n) break; await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1), bt = [...o.querySelectorAll('button')]; (bt.find(x => /^\s*(fechar|cancelar|ok)\s*$/i.test(x.textContent)) || bt.find(x => /×|✕|fechar/i.test(x.textContent)) || bt[0])?.click(); }); await p.waitForTimeout(200); } };
  const val = n => p.evaluate(([t, n]) => { const e = document.querySelector(t + ' [name="' + n + '"]'); return e ? e.value : null; }, [topo, n]);
  const est = () => p.evaluate(t => { const e = document.querySelector(t + ' [data-fiscal-st]'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, topo);
  const esperaConsulta = () => p.waitForFunction(t => { const e = document.querySelector(t + ' [data-fiscal-st]'); return e && e.textContent.trim() && !/Consultando/.test(e.textContent); }, topo, { timeout: 25000 });
  const badge = () => p.evaluate(t => { const e = document.querySelector(t + ' [data-ie-badge]'); return e ? e.textContent.trim() : null; }, topo);
  const salvar = async () => { await p.locator(topo + ' footer button', { hasText: /^Salvar$/ }).click(); await p.waitForFunction(() => !document.querySelector('#modais .overlay'), null, { timeout: 15000 }).catch(() => { }); await p.waitForTimeout(600); };

  /* ---------- A · ficha da LOJA ---------- */
  console.log('\n--- A · ficha da loja ---');
  await p.evaluate(() => { App.ir('lojas'); }); await p.waitForTimeout(500);
  await p.evaluate(() => Lojas.abrirDados()); await p.waitForSelector(topo + ' [name="cnpj"]');
  const a0 = await p.evaluate(t => { const m = document.querySelector(t), r = n => m.querySelector('[name="' + n + '"]'); return { lbl: m.querySelector('label[for="f_inscricaoEstadual"]').textContent, ops: [...r('ieSituacao').options].map(o => o.value), im: !!r('inscricaoMunicipal'), btn: m.querySelector('[data-cnpj-btn]').textContent, bloco: m.querySelectorAll('[data-fiscal1512]').length, ordem: [...m.querySelectorAll('[name]')].map(x => x.name).filter(n => ['inscricaoEstadual', 'ieSituacao', 'inscricaoMunicipal', 'endereco'].includes(n)) }; }, topo);
  chk('A1 · ficha da loja: "Inscrição Estadual (IE)", situação (—/Habilitada/Isento/Baixada), "Inscrição Municipal (IM)" e o botão "Consultar CNPJ / IE / IM"', a0.lbl === 'Inscrição Estadual (IE)' && igual(a0.ops, ['', 'Habilitada', 'Isento', 'Baixada']) && a0.im && a0.btn === 'Consultar CNPJ / IE / IM' && a0.bloco === 1, a0);
  await p.fill(topo + ' [name="cnpj"]', X.f1); await esperaConsulta();
  const a1 = { rz: await val('razaoSocial'), end: await val('endereco'), cep: await val('cep'), ie: await val('inscricaoEstadual'), sit: await val('ieSituacao'), im: await val('inscricaoMunicipal'), fonte: await val('ieFonte'), bdg: await badge(), msg: await est() };
  chk('A2 · digitar o CNPJ preenche Razão Social, Endereço, CEP, IE (0123456-78) com a situação Habilitada e o badge, e a fonte; IM fica em branco (Recife é "manual")',
    a1.rz === 'LOJA MODELO FISCAL LTDA' && a1.end === 'AVENIDA CONDE DA BOA VISTA, 1000, LOJA 5' && a1.cep === '50030-230' && a1.ie === '0123456-78' && a1.sit === 'Habilitada' && a1.bdg === 'Habilitada' && a1.fonte === 'brasilapi' && a1.im === '' && /IE 0123456-78/.test(a1.msg) && /IM:.*Recife\/PE.*consulta aberta/.test(a1.msg), a1);
  const a2 = await p.evaluate(t => { const d = document.querySelector(t + ' [data-fiscal-im]'), a = d && d.querySelector('a'); return { vis: d && d.style.display !== 'none', href: a && a.getAttribute('href'), alvo: a && a.getAttribute('target'), rel: a && a.getAttribute('rel'), txt: d && d.textContent }; }, topo);
  chk('A3 · IM manual: aparece o atalho do portal da prefeitura de Recife (abre em nova aba, noopener) e a orientação; o campo IM segue editável', a2.vis && a2.href === 'https://conecta.recife.pe.gov.br/' && a2.alvo === '_blank' && /noopener/.test(a2.rel) && /Recife/.test(a2.txt) && await p.evaluate(t => { const i = document.querySelector(t + ' [name="inscricaoMunicipal"]'); return !i.disabled && !i.readOnly; }, topo), a2);
  await p.fill(topo + ' [name="inscricaoMunicipal"]', '1234567-8'); await p.fill(topo + ' [name="codigo"]', '77'); await p.fill(topo + ' [name="nome"]', 'LOJA FISCAL 77');
  await salvar();
  const d77 = lerDoc('lojas', 'loja-077');
  chk('A4 · salvar grava IE, situação, IM digitada à mão, fonte e data da consulta na loja (Postgres), junto com razão social e endereço', d77 && d77.inscricaoEstadual === '0123456-78' && d77.ieSituacao === 'Habilitada' && d77.inscricaoMunicipal === '1234567-8' && d77.ieFonte === 'brasilapi' && !!d77.fiscalConsultadoEm && d77.razaoSocial === 'LOJA MODELO FISCAL LTDA' && /^50030-230$/.test(d77.cep), d77);
  const itensDe = l => p.evaluate(l2 => { const d = document.createElement('div'); d.innerHTML = Lojas.abaDados(l2 || Repo.get('lojas', 'loja-077')); return [...d.querySelectorAll('.dl > div')].map(x => ({ t: (x.querySelector('.t') || {}).textContent, d: (x.querySelector('.d') || {}).textContent.trim(), pill: (x.querySelector('.pill') || {}).textContent || '', link: (x.querySelector('a') || {}).href || '' })); }, l);
  const it1 = await itensDe(), g = (it, t) => it.find(x => x.t === t) || {};
  chk('A5 · ficha de leitura: "Inscrição Estadual (IE)" com o número e o badge Habilitada, e "Inscrição Municipal (IM)" com o número (o item antigo "Inscrição estadual" saiu; os outros seguem)', /^0123456-78/.test(g(it1, 'Inscrição Estadual (IE)').d) && g(it1, 'Inscrição Estadual (IE)').pill === 'Habilitada' && g(it1, 'Inscrição Municipal (IM)').d === '1234567-8' && !it1.some(x => x.t === 'Inscrição estadual') && ['Razão social', 'CNPJ', 'Nome fantasia', 'Situação cadastral'].every(t => it1.some(x => x.t === t)), it1.slice(0, 8));
  const it2 = await itensDe({ ...await p.evaluate(() => Repo.get('lojas', 'loja-077')), inscricaoMunicipal: '', inscricaoEstadual: '', ieSituacao: '' });
  chk('A6 · ficha de leitura sem IE/IM: IE mostra "—"; IM mostra o atalho "consultar no portal da prefeitura" de Recife', g(it2, 'Inscrição Estadual (IE)').d === '—' && /consultar no portal da prefeitura/.test(g(it2, 'Inscrição Municipal (IM)').d) && g(it2, 'Inscrição Municipal (IM)').link === 'https://conecta.recife.pe.gov.br/', it2.slice(0, 6));

  /* digitado à mão não é sobrescrito */
  await p.evaluate(() => Lojas.abrirDados()); await p.waitForSelector(topo + ' [name="cnpj"]');
  await p.fill(topo + ' [name="inscricaoEstadual"]', '12345-6'); await p.fill(topo + ' [name="cnpj"]', X.conf); await esperaConsulta();
  const b1 = { ie: await val('inscricaoEstadual'), sit: await val('ieSituacao'), msg: await est(), usar: await p.locator(topo + ' [data-fiscal-usar="ie"]').count() };
  chk('A7 · IE digitada à mão NÃO é sobrescrita: a consulta avisa o que encontrou (777777-7) e oferece "Usar a encontrada"', b1.ie === '12345-6' && b1.sit === '' && /IE já digitada \(12345-6\).*777777-7.*Mantive a sua/.test(b1.msg) && b1.usar === 1, b1);
  await p.click(topo + ' [data-fiscal-usar="ie"]');
  const b2 = { ie: await val('inscricaoEstadual'), sit: await val('ieSituacao'), bdg: await badge() };
  chk('A8 · "Usar a encontrada" troca a IE e põe a situação Habilitada com o badge', b2.ie === '777777-7' && b2.sit === 'Habilitada' && b2.bdg === 'Habilitada', b2);
  /* isento e baixada, na mesma ficha: trocar o CNPJ troca o que veio automático; o botão refaz a consulta */
  await p.fill(topo + ' [name="cnpj"]', X.iso); await esperaConsulta(); await p.waitForTimeout(150);
  const c1 = { ie: await val('inscricaoEstadual'), sit: await val('ieSituacao'), bdg: await badge(), msg: await est() };
  chk('A9 · contribuinte isento: IE "ISENTO", situação Isento e badge Isento (a IE anterior era automática e foi trocada)', c1.ie === 'ISENTO' && c1.sit === 'Isento' && c1.bdg === 'Isento' && /isento de IE/.test(c1.msg), c1);
  await p.fill(topo + ' [name="cnpj"]', X.baix); await esperaConsulta(); await p.waitForTimeout(150);
  const c2 = { ie: await val('inscricaoEstadual'), sit: await val('ieSituacao'), bdg: await badge(), msg: await est() };
  chk('A10 · inscrição baixada: IE preenchida, situação Baixada, badge Baixada e aviso "consta como baixada"', c2.ie === '555555-5' && c2.sit === 'Baixada' && c2.bdg === 'Baixada' && /baixada/i.test(c2.msg), c2);
  await p.evaluate(t => { document.querySelector(t + ' [data-fiscal-st]').innerHTML = ''; }, topo);
  await p.click(topo + ' [data-cnpj-btn]'); await p.waitForFunction(t => document.querySelector(t + ' [data-fiscal-st]').textContent.includes('IE 555555-5'), topo, { timeout: 20000 });
  chk('A11 · clicar em "Consultar CNPJ / IE / IM" refaz a consulta (o recado reaparece) e mantém os campos coerentes', (await val('inscricaoEstadual')) === '555555-5' && (await val('ieSituacao')) === 'Baixada' && /Baixada/.test(await est()));
  /* limpar a IE e escolher a situação à mão */
  await p.selectOption(topo + ' [name="ieSituacao"]', 'Habilitada'); chk('A12 · mudar a situação à mão atualiza o badge', (await badge()) === 'Habilitada');
  await p.fill(topo + ' [name="inscricaoEstadual"]', 'isento'); await p.press(topo + ' [name="inscricaoEstadual"]', 'Tab');
  chk('A13 · digitar "isento" vira ISENTO (maiúsculas) e, com a situação já escolhida, não a troca', (await val('inscricaoEstadual')) === 'ISENTO' && (await val('ieSituacao')) === 'Habilitada');
  await fechaModais();
  /* fontes de IE fora do ar */
  await p.evaluate(() => Lojas.abrirDados()); await p.waitForSelector(topo + ' [name="cnpj"]');
  await p.fill(topo + ' [name="cnpj"]', X.indis); await esperaConsulta();
  const d1 = { rz: await val('razaoSocial'), ie: await val('inscricaoEstadual'), msg: await est() };
  chk('A14 · fontes de IE indisponíveis: o cadastro da Receita preenche normalmente, a IE fica em branco e o aviso pede conferência (campo editável)', d1.rz === 'LOJA MODELO FISCAL LTDA' && d1.ie === '' && /IE: as fontes de consulta não responderam/.test(d1.msg), d1);
  await fechaModais();
  /* editar loja existente: valores atuais aparecem e a edição não apaga IM/situação */
  await p.evaluate(() => Lojas.abrirDados('loja-077')); await p.waitForSelector(topo + ' [name="cnpj"]');
  const e1 = { ie: await val('inscricaoEstadual'), sit: await val('ieSituacao'), im: await val('inscricaoMunicipal'), fonte: await val('ieFonte') };
  chk('A15 · editar a loja 77: IE, situação, IM e fonte aparecem preenchidos', e1.ie === '0123456-78' && e1.sit === 'Habilitada' && e1.im === '1234567-8' && e1.fonte === 'brasilapi', e1);
  await p.fill(topo + ' [name="nome"]', 'LOJA FISCAL 77 EDITADA'); await salvar();
  const d77b = lerDoc('lojas', 'loja-077');
  chk('A16 · salvar sem mexer em IE/IM mantém tudo (nada é apagado)', d77b.nome === 'LOJA FISCAL 77 EDITADA' && d77b.inscricaoEstadual === '0123456-78' && d77b.ieSituacao === 'Habilitada' && d77b.inscricaoMunicipal === '1234567-8' && d77b.ieFonte === 'brasilapi', d77b);

  /* ---------- B · EMPRESA ---------- */
  console.log('\n--- B · ficha da empresa ---');
  await p.evaluate(() => FluxoDFC.abrirEmpresa07('')); await p.waitForSelector(topo + ' [name="cnpj"]');
  const f0 = await p.evaluate(t => { const m = document.querySelector(t); return { ie: !!m.querySelector('[name="inscricaoEstadual"]'), sit: !!m.querySelector('[name="ieSituacao"]'), im: !!m.querySelector('[name="inscricaoMunicipal"]'), btn: m.querySelector('[data-cnpj-btn]').textContent, lbl: (m.querySelector('label[for="f_inscricaoEstadual"]') || {}).textContent }; }, topo);
  chk('B1 · ficha da empresa: campos "Inscrição Estadual (IE)", situação e "Inscrição Municipal (IM)" e o botão "Consultar CNPJ / IE / IM"', f0.ie && f0.sit && f0.im && f0.btn === 'Consultar CNPJ / IE / IM' && f0.lbl === 'Inscrição Estadual (IE)', f0);
  await p.fill(topo + ' [name="cnpj"]', X.emp); await esperaConsulta();
  const f1 = { razao: await val('razao'), nome: await val('nome'), ie: await val('inscricaoEstadual'), sit: await val('ieSituacao'), im: await val('inscricaoMunicipal') };
  chk('B2 · digitar o CNPJ preenche Razão Social, nome, IE (3333333-3) e situação Habilitada na empresa', f1.razao === 'LOJA MODELO FISCAL LTDA' && f1.nome && f1.ie === '3333333-3' && f1.sit === 'Habilitada' && f1.im === '', f1);
  await p.fill(topo + ' [name="inscricaoMunicipal"]', '9988-7'); await salvar();
  const emps = lerDoc('config', 'empresas'), emp = emps && (emps.lista || []).find(e => String(e.cnpj).replace(/\D/g, '') === X.emp);
  chk('B3 · salvar grava IE, situação e IM na empresa (config/empresas), sem perder CNPJ e razão social', emp && emp.inscricaoEstadual === '3333333-3' && emp.ieSituacao === 'Habilitada' && emp.inscricaoMunicipal === '9988-7' && emp.razao === 'LOJA MODELO FISCAL LTDA' && emp.ieFonte === 'brasilapi', emp);
  await p.evaluate(id => FluxoDFC.abrirEmpresa07(id), emp.id); await p.waitForSelector(topo + ' [name="cnpj"]');
  chk('B4 · reabrir a empresa traz IE, situação e IM gravadas', (await val('inscricaoEstadual')) === '3333333-3' && (await val('ieSituacao')) === 'Habilitada' && (await val('inscricaoMunicipal')) === '9988-7');
  await p.fill(topo + ' [name="nome"]', emp.nome + ' ED'); await salvar();
  const emp2 = (lerDoc('config', 'empresas').lista || []).find(e => e.id === emp.id);
  chk('B5 · editar só o nome da empresa mantém IE, situação e IM', emp2 && emp2.inscricaoEstadual === '3333333-3' && emp2.ieSituacao === 'Habilitada' && emp2.inscricaoMunicipal === '9988-7' && /ED$/.test(emp2.nome), emp2);

  /* ---------- C · FORNECEDOR ---------- */
  console.log('\n--- C · ficha do fornecedor ---');
  await p.evaluate(() => Parceiros.abrir('')); await p.waitForSelector(topo + ' [name="cnpj"]');
  const g0 = await p.evaluate(t => { const m = document.querySelector(t), b = m.querySelector('[data-fiscal1512]'); return { sit: !!m.querySelector('[name="ieSituacao"]'), im: !!m.querySelector('[name="inscricaoMunicipal"]'), oculto: b.classList.contains('hidden'), btn: m.querySelector('[data-cnpj-btn]').textContent }; }, topo);
  chk('C1 · ficha do fornecedor (pessoa jurídica): IE (já existia) + situação + IM, e o botão renomeado', g0.sit && g0.im && !g0.oculto && g0.btn === 'Consultar CNPJ / IE / IM', g0);
  await p.selectOption(topo + ' [name="tipo"]', 'PF');
  chk('C2 · pessoa física: os campos de IE/IM somem (só valem para CNPJ)', await p.evaluate(t => document.querySelector(t + ' [data-fiscal1512]').classList.contains('hidden'), topo));
  await p.selectOption(topo + ' [name="tipo"]', 'PJ');
  chk('C3 · voltando para pessoa jurídica os campos reaparecem', await p.evaluate(t => !document.querySelector(t + ' [data-fiscal1512]').classList.contains('hidden'), topo));
  await p.fill(topo + ' [name="cnpj"]', X.forn); await esperaConsulta();
  const h1 = { nome: await val('nome'), ie: await val('inscricaoEstadual'), sit: await val('ieSituacao'), im: await val('inscricaoMunicipal') };
  chk('C4 · digitar o CNPJ do fornecedor preenche razão social, IE (4444444-4) e situação Habilitada', h1.nome === 'LOJA MODELO FISCAL LTDA' && h1.ie === '4444444-4' && h1.sit === 'Habilitada', h1);
  await p.fill(topo + ' [name="inscricaoMunicipal"]', '555-0'); await salvar();
  const forn = psql(`SELECT dados::text FROM documentos WHERE colecao='parceiros'`).split('\n').filter(Boolean).map(x => JSON.parse(x)).find(x => String(x.documento).replace(/\D/g, '') === X.forn);
  chk('C5 · salvar grava IE, situação e IM do fornecedor (a lista de campos conhecidos da tela não os perde)', forn && forn.inscricaoEstadual === '4444444-4' && forn.ieSituacao === 'Habilitada' && forn.inscricaoMunicipal === '555-0' && forn.ieFonte === 'brasilapi' && forn.nome === 'LOJA MODELO FISCAL LTDA', forn);
  const fornId = psql(`SELECT doc_id FROM documentos WHERE colecao='parceiros' AND dados->>'documento' = '${fmt(X.forn)}'`);
  await p.evaluate(id => Parceiros.abrir(id), fornId); await p.waitForSelector(topo + ' [name="cnpj"]');
  chk('C6 · reabrir o fornecedor traz IE, situação e IM', (await val('inscricaoEstadual')) === '4444444-4' && (await val('ieSituacao')) === 'Habilitada' && (await val('inscricaoMunicipal')) === '555-0');
  await p.fill(topo + ' [name="telefone"]', '81999990000'); await salvar();
  const forn2 = lerDoc('parceiros', fornId);
  chk('C7 · editar outro campo do fornecedor mantém IE, situação e IM', forn2 && forn2.telefone === '81999990000' && forn2.inscricaoEstadual === '4444444-4' && forn2.ieSituacao === 'Habilitada' && forn2.inscricaoMunicipal === '555-0', forn2);
  chk('C8 · só o fornecedor da ficha aberta recebeu os extras (nenhum outro cadastro de parceiros ganhou IE/IM por engano)', psql(`SELECT count(*) FROM documentos WHERE colecao='parceiros' AND dados ? 'ieSituacao'`) === '1');

  /* ---------- D · exportação para seguradora / relatórios ---------- */
  console.log('\n--- D · exportação da lista de lojas ---');
  const abreLojas = async () => { await p.evaluate(() => { Lojas.ui.sel = null; Lojas.ui.aba = 'dados'; Lojas.ui.vista = 'lista'; Lojas.ui.busca = ''; Lojas.ui.bandeira = ''; Lojas.ui.tipo = ''; Lojas.ui.supervisor = ''; Lojas.ui.uf = ''; Lojas.ui.ativa = 'SIM'; App.ir('menu'); }); await p.waitForTimeout(150); await p.evaluate(() => App.ir('lojas')); await p.waitForSelector('#ljBody tr', { timeout: 20000 }); await p.waitForTimeout(500); };
  await abreLojas(); await p.fill('#ljBusca', 'LOJA FISCAL 77'); await p.waitForTimeout(700);
  await p.waitForSelector('.tp-bar .tp-exp', { timeout: 15000 }); await p.click('.tp-bar .tp-exp'); await p.waitForSelector(topo, { timeout: 10000 }); await p.waitForTimeout(250);
  chk('D1 · o diálogo de exportação informa que IE, situação e IM saem depois do Endereço Completo', /Inscrição Estadual \(IE\).*Situação da IE.*Inscrição Municipal \(IM\).*Endereço Completo/.test(await p.evaluate(t => document.querySelector(t).innerText.replace(/\s+/g, ' '), topo)));
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.locator(topo + ' button', { hasText: /^Excel \(\.xlsx\)$/ }).click()]);
  const fx = path.join(os.tmpdir(), 'lojas1512_' + Date.now() + '.xlsx'); await dl.saveAs(fx); await p.waitForTimeout(400);
  const wb = XLSX.read(fs.readFileSync(fx)), aoa = XLSX.utils.sheet_to_json(wb.Sheets['Lojas'], { header: 1, raw: true, defval: '' });
  const COL22 = ['Código', 'Loja', 'Razão Social', 'CNPJ', 'Logradouro / Endereço', 'Número', 'Complemento', 'Bairro', 'Cidade', 'UF', 'CEP', 'Endereço Completo', 'Inscrição Estadual (IE)', 'Situação da IE', 'Inscrição Municipal (IM)', 'Bandeira', 'Tipo', 'Regional / Supervisor', 'Situação', 'Seguradora / Apólice', 'Vigência Seguro', 'Fat. Médio'];
  chk('D2 · Excel: 22 colunas — IE, Situação da IE e IM logo depois do Endereço Completo; Fat. Médio continua a última', igual(aoa[0], COL22), aoa[0]);
  const l77 = aoa.find(r => String(r[0]) === '77');
  chk('D3 · a loja 77 sai com IE 0123456-78, situação Habilitada e IM 1234567-8, e os dados vizinhos intactos', l77 && l77[12] === '0123456-78' && l77[13] === 'Habilitada' && l77[14] === '1234567-8' && l77[3] === fmt(X.f1) && l77[2] === 'LOJA MODELO FISCAL LTDA' && /recife\/pe/i.test(String(l77[11])) && l77[15] === 'ESPOSENDE', l77);
  await fechaModais(); await p.waitForTimeout(200);
  await p.fill('#ljBusca', 'LOTE RECIFE A'); await p.waitForTimeout(700); await p.click('.tp-bar .tp-exp'); await p.waitForSelector(topo, { timeout: 10000 }); await p.waitForTimeout(250);
  const [dl2] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.locator(topo + ' button', { hasText: /^CSV$/ }).click()]);
  const fc = path.join(os.tmpdir(), 'lojas1512_' + Date.now() + '.csv'); await dl2.saveAs(fc); await p.waitForTimeout(300);
  const csv = fs.readFileSync(fc, 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean), cab = csv[0].split(';');
  chk('D4 · CSV: mesmas 22 colunas na mesma ordem; loja sem IE/IM sai com as 3 colunas vazias (sem "undefined")', igual(cab, COL22) && csv.length >= 2 && !/undefined|null|NaN/.test(csv.join('\n')), csv.slice(0, 2));
  await fechaModais();

  /* ---------- E · lote ---------- */
  console.log('\n--- E · Atualizar IE/IM em Lote ---');
  await abreLojas(); await p.fill('#ljBusca', 'LOTE'); await p.waitForTimeout(700);
  const btn = await p.evaluate(() => { const b = document.querySelector('[data-fiscal-lote]'); return b ? { txt: b.textContent.trim(), n: document.querySelectorAll('[data-fiscal-lote]').length } : null; });
  chk('E1 · a lista de lojas tem o botão "Atualizar IE/IM em Lote" (um só)', btn && /Atualizar IE\/IM em Lote/.test(btn.txt) && btn.n === 1, btn);
  const alvo = await p.evaluate(() => Fiscal1512.alvoDoLote().map(l => l.id).sort());
  chk('E2 · alvo do lote: lojas com CNPJ válido e IE ou IM em branco (801, 802, 803, 805, 807, 808); CNPJ inválido (804) e loja já completa (806) ficam de fora', !alvo.includes('loja-804') && !alvo.includes('loja-806') && ['loja-801', 'loja-802', 'loja-803', 'loja-805', 'loja-807', 'loja-808'].every(x => alvo.includes(x)), alvo);
  const hitsAntes = { l801: qt('brasil', X.l801), l802: qt('brasil', X.l802), l803: qt('brasil', X.l803), l806: qt('brasil', X.f1) };
  await p.click('[data-fiscal-lote]'); await p.waitForSelector(topo, { timeout: 10000 });
  const conf = await p.evaluate(t => document.querySelector(t).innerText.replace(/\s+/g, ' '), topo);
  chk('E3 · antes de rodar pede confirmação: informa quantas lojas/consultas e que só os campos em branco serão preenchidos', /Atualizar IE\/IM em Lote/.test(conf) && /somente os campos em branco/.test(conf) && /consulta\(s\) de CNPJ/.test(conf), conf);
  await p.locator(topo + ' footer button', { hasText: /^Consultar e preencher$/ }).click();
  await p.waitForSelector('#mpc19-raiz .mpc19-cartao', { timeout: 10000 });
  const run0 = await p.evaluate(() => { const r = document.getElementById('mpc19-raiz'); return { h2: r.querySelector('h2').textContent, spin: !!r.querySelector('.mpc19-spin'), tempo: r.querySelector('.mpc19-tempo').textContent, cancel: !!r.querySelector('[data-mpc19="cancelar"]:not([disabled])') }; });
  chk('E4 · roda dentro do PainelCargaModal: "Atualizando IE/IM das lojas…", spinner, cronômetro 00:0Xs e botão Cancelar', /Atualizando IE\/IM das lojas…/.test(run0.h2) && run0.spin && /^00:0\ds$/.test(run0.tempo) && run0.cancel, run0);
  await p.waitForFunction(() => /Operação Concluída|Falha na Operação/.test((document.querySelector('#mpc19-raiz h2') || {}).textContent || ''), null, { timeout: 120000, polling: 100 });
  const fim = await p.evaluate(() => { const r = document.getElementById('mpc19-raiz'); return { h2: r.querySelector('h2').textContent, tempo: r.querySelector('.mpc19-tempo').textContent, resumo: r.querySelector('.mpc19-resumo').innerText.replace(/\s+/g, ' '), ok: !!r.querySelector('.mpc19-ok') }; });
  chk('E5 · termina com "✅ Operação Concluída", tempo total e resumo (lojas atualizadas, IE e IM preenchidas)', /Operação Concluída/.test(fim.h2) && /^\d\d:\d\ds$/.test(fim.tempo) && fim.ok && /lojas atualizadas/.test(fim.resumo) && /IE preenchida em \d+/.test(fim.resumo), fim);
  const L2 = id => lerDoc('lojas', id);
  const r801 = L2('loja-801'), r807 = L2('loja-807'), r802 = L2('loja-802'), r803 = L2('loja-803'), r804 = L2('loja-804'), r805 = L2('loja-805'), r806 = L2('loja-806'), r808 = L2('loja-808');
  chk('E6 · loja 801 e 807 (mesmo CNPJ, Recife): IE 8010000-1 Habilitada preenchida nas duas; IM fica em branco (Recife é "manual") e a fonte é gravada', r801.inscricaoEstadual === '8010000-1' && r801.ieSituacao === 'Habilitada' && r807.inscricaoEstadual === '8010000-1' && r807.ieSituacao === 'Habilitada' && !r801.inscricaoMunicipal && !r807.inscricaoMunicipal && r801.ieFonte === 'brasilapi' && !!r801.fiscalConsultadoEm, [r801, r807]);
  chk('E7 · mesmo CNPJ nas duas lojas = UMA consulta só (a BrasilAPI foi chamada 1 vez para ele)', qt('brasil', X.l801) - hitsAntes.l801 === 1, [qt('brasil', X.l801), hitsAntes.l801]);
  chk('E8 · loja de Natal (conector aberto de IM): IE 20.040.040-1 do RN e IM 00123-4 preenchidas', r802.inscricaoEstadual === '20.040.040-1' && r802.ieSituacao === 'Habilitada' && r802.inscricaoMunicipal === '00123-4' && r802.imFonte === 'Conector de teste', r802);
  chk('E9 · loja com IE já digitada (803) NÃO é sobrescrita e continua sem IM (portal manual); sem nenhuma alteração gravada', r803.inscricaoEstadual === '99.999.999-9' && !r803.ieSituacao && !r803.inscricaoMunicipal && !r803.fiscalConsultadoEm, r803);
  chk('E10 · CNPJ inválido (804) e loja já completa (806) não foram tocados nem consultados', !r804.inscricaoEstadual && !r804.inscricaoMunicipal && r806.inscricaoEstadual === '1.111.111-1' && r806.inscricaoMunicipal === '1234' && qt('brasil', X.f1) === hitsAntes.l806, [r804, r806, qt('brasil', X.f1), hitsAntes.l806]);
  chk('E11 · loja sem IE nas fontes (805) segue em branco e entra nos avisos; loja sem cidade cadastrada (808) também é consultada pela UF/cadastro e recebe a IE', !r805.inscricaoEstadual && r808.inscricaoEstadual === '8080000-8', [r805, r808]);
  chk('E12 · os avisos do resumo dizem quantas lojas ficaram sem IE e quais municípios não têm consulta aberta de IM', /sem IE encontrada/.test(fim.resumo) && /não têm consulta aberta/.test(fim.resumo) && /Recife\/PE/.test(fim.resumo), fim.resumo);
  await p.waitForTimeout(800);
  const evs = Number(psql(`SELECT count(*) FROM documentos d, jsonb_array_elements(d.dados->'eventos') e WHERE d.caminho LIKE 'auditoria/%' AND e->>'entidadeId' = 'lote-ie-im'`)), evsLoja = Number(psql(`SELECT count(*) FROM documentos d, jsonb_array_elements(d.dados->'eventos') e WHERE d.caminho LIKE 'auditoria/%' AND e->>'rotulo' LIKE '%LOTE%' AND e->>'entidadeId' <> 'lote-ie-im'`));
  chk('E13 · o lote registra UM evento de auditoria "Atualizar IE/IM em Lote" (os saves por loja não geram um log cada)', evs === 1 && evsLoja === 0, [evs, evsLoja]);
  await p.click('#mpc19-raiz .mpc19-ok'); await p.waitForTimeout(300);
  chk('E14 · OK fecha a janela e a lista continua utilizável', await p.evaluate(() => !document.getElementById('mpc19-raiz') && !!document.querySelector('#ljBody tr')));
  /* segunda rodada: o que já foi preenchido continua fora do alvo */
  const alvo2 = await p.evaluate(() => Fiscal1512.alvoDoLote().map(l => l.id).sort());
  chk('E15 · depois do lote, 801, 807 e 808 (IE preenchida) seguem no alvo só pela IM em branco; 802 (IE e IM prontas) e 804 (CNPJ inválido) não estão', alvo2.includes('loja-801') && alvo2.includes('loja-807') && alvo2.includes('loja-808') && !alvo2.includes('loja-802') && !alvo2.includes('loja-804'), alvo2);
  /* cancelar: 6 lojas novas, cada uma com um CNPJ próprio (6 consultas, ~0,7 s de ritmo entre elas) */
  const CAN = Array.from({ length: 6 }, (_, i) => { const c = novoCnpj(); setC(c, { brasil: IEL('90000' + i + '-' + i) }); return { id: 'loja-92' + i, cnpj: c }; });
  await p.evaluate(async cs => { for (const c of cs) await Repo.salvar('lojas', c.id, { id: c.id, codigo: '92' + c.id.slice(-1), nome: 'CANCELA ' + c.id.slice(-1), ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: CNPJ.formatar(c.cnpj), cidade: 'Recife', uf: 'PE', contrato: { historico: [] }, horario: {}, despesas: { agua: {}, energia: {} }, seguros: [] }, { semAudit: true }); }, CAN);
  await p.evaluate(() => { Fiscal1512._cache.clear(); Fiscal1512._proximo = 0; });
  await p.fill('#ljBusca', 'CANCELA'); await p.waitForTimeout(600);
  await p.click('[data-fiscal-lote]'); await p.waitForSelector(topo, { timeout: 10000 });
  await p.locator(topo + ' footer button', { hasText: /^Consultar e preencher$/ }).click(); await p.waitForSelector('#mpc19-raiz .mpc19-cartao', { timeout: 10000 });
  await p.waitForSelector('#mpc19-raiz [data-mpc19="cancelar"]:not([disabled])', { timeout: 5000 }); await p.click('#mpc19-raiz [data-mpc19="cancelar"]');
  await p.waitForFunction(() => !document.getElementById('mpc19-raiz'), null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const can = CAN.map(c => lerDoc('lojas', c.id)), comIe = can.filter(x => x.inscricaoEstadual);
  chk('E16 · cancelar interrompe o lote em ponto seguro: a janela fecha, nem todas as lojas foram preenchidas e nenhuma ficou pela metade (IE sempre com a situação)', comIe.length < CAN.length && can.every(x => !x.inscricaoEstadual || x.ieSituacao === 'Habilitada'), can.map(x => [x.id, x.inscricaoEstadual, x.ieSituacao]));
  await fechaModais();
  chk('E17 · nenhum erro de JavaScript durante toda a PARTE 3', errs.length === 0, errs);
  await b.close();
}

console.log('\nOK (' + OK.length + ')  FALHAS (' + FAIL.length + ')'); await db.end(); upstream.close(); process.exit(FAIL.length ? 1 : 0);
