/* v15.13 · Compliance e Auditoria de Comprovantes no Adiantamento de Viagens.
   PARTE 1 — motor (no painel real, sem tela): lista de palavras proibidas, políticas Liberada × Restrita, vínculo por pessoa (vinculada → padrão → nenhuma),
             trava de duplicidade (SHA-256, chave de acesso, nº do cupom + emitente, CNPJ+data+valor) entre viagens, código da viagem, paridade da crítica antiga
             quando NÃO há política cadastrada, tetos por política, exigência de comprovante fiscal e leitura da chave/itens pela IA.
   PARTE 2 — tela (Chromium + painel real + servidor local + Postgres): (a) comprovante duplicado entre viagens diferentes (alerta com código, colaborador e data da viagem),
             (b) criação de políticas Liberada × Seguir à Risca em Parâmetros de viagem, (c) vínculo da política na ficha do colaborador (RH) e no lote, badge na viagem,
             (d) álcool: bloqueio (exceção auditada só para Financeiro/Master), glosa automática e liberação total para a política livre; texto lido do PDF do comprovante.
   Uso:  bash tests/preparar-banco.sh; NETLIFY_DB_URL=postgres://… node tests/servidor-local.mjs 8890 &
         PDFJS_DIR=<pdfjs 3.11.174/build> NETLIFY_DB_URL=postgres://… node tests/teste-politicas-viagem-1513.mjs */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { gerar } from '../netlify/lib/senha.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const db = new pg.Pool({ connectionString: process.env.NETLIFY_DB_URL }), sql = (t, p) => db.query(t, p).then(r => r.rows);
const doc = async (caminho, dados) => { const i = caminho.lastIndexOf('/'); await sql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ($1, $2, $3, $4) ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`, [caminho, caminho.slice(0, i), caminho.slice(i + 1), JSON.stringify(dados)]); };
const lerDoc = async caminho => (await sql('SELECT dados FROM documentos WHERE caminho=$1', [caminho]))[0]?.dados || null;
const usuario = (id, perfil, cpf, extra = {}) => doc('usuarios/' + id, { perfil, nome: 'Teste ' + id, cpf, ativo: true, permissoes: {}, trocarSenha: false, senha: gerar('Teste2026Ab', 'sal-' + id), ...extra });
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- comprovantes de teste ---------- */
const pdfComTexto = linhas => { // PDF mínimo, com texto selecionável (para a leitura do comprovante por PDF textual)
  const stream = 'BT /F1 14 Tf 40 740 Td 16 TL ' + linhas.map(l => `(${l.replace(/[()\\]/g, '')}) Tj T*`).join(' ') + ' ET';
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let out = '%PDF-1.4\n'; const offs = []; objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(out, 'latin1');
};
const PDF_CHOPP = pdfComTexto(['CUPOM FISCAL', 'BAR DO ZE LTDA', '2 CHOPP 300ML      R$ 24,00', '1 PORCAO BATATA    R$ 30,00', 'TOTAL R$ 54,00']);
const PDF_LIMPO = pdfComTexto(['CUPOM FISCAL', 'RESTAURANTE SABOR LTDA', '1 PRATO EXECUTIVO   R$ 38,00', 'TOTAL R$ 38,00']);
const PDF_CHOPP2 = pdfComTexto(['CUPOM FISCAL', 'ADEGA DO CENTRO LTDA', '1 CHOPP 600ML      R$ 90,00', 'TOTAL R$ 90,00']);
const PDF_DUP = pdfComTexto(['CUPOM FISCAL', 'LANCHONETE DO PORTO', '1 SANDUICHE   R$ 21,00', 'TOTAL R$ 21,00']);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

/* ---------- CNPJs fictícios com dígitos verificadores válidos ---------- */
const gerarCnpj = base12 => { const c = base12.split('').map(Number); for (const n of [12, 13]) { let s = 0, p = n - 7; for (let i = 0; i < n; i++) { s += c[i] * p--; if (p < 2) p = 9; } const r = s % 11; c.push(r < 2 ? 0 : 11 - r); } return c.join(''); };
const CN = { bar: gerarCnpj('123450010001'), rest: gerarCnpj('123450020001'), lanch: gerarCnpj('123450030001'), posto: gerarCnpj('123450040001'), taxi: gerarCnpj('123450050001') };
const chaveDe = (cnpj, nNF) => '26' + '2611' + cnpj + '65' + '001' + String(nNF).padStart(9, '0') + '1' + '12345678' + '9'; // 2+4+14+2+3+9+1+8+1 = 44

/* ---------- semente: usuários, colaboradores, viagens ---------- */
await usuario('usr-master-pv', 'MASTER', '52998224725');
for (const t of ['documentos']) await sql(`DELETE FROM ${t} WHERE colecao IN ('funcionarios','funcionarios/_viagens/pedidos','funcionarios/_viagens/parametros','rh_cargos','config')`);
await sql(`DELETE FROM documentos WHERE caminho LIKE 'auditoria/%'`);
const funcs = {
  'func-a': { nome: 'ANA PADRAO SILVA', cpf: '11144477735', matricula: '1001', status: 'Ativo', cargoId: 'cg-vend', cargo: 'Vendedor', admissao: '2022-02-01' },
  'func-b': { nome: 'BRUNO GERENCIA LIMA', cpf: '39053344705', matricula: '1002', status: 'Ativo', cargoId: 'cg-ger', cargo: 'Gerente', admissao: '2020-02-01' },
  'func-c': { nome: 'CARLA DIRETORA COSTA', cpf: '86288366757', matricula: '1003', status: 'Ativo', cargoId: 'cg-dir', cargo: 'Diretor', admissao: '2018-02-01' },
  'func-d': { nome: 'DIEGO SEM VINCULO', cpf: '12345678909', matricula: '1004', status: 'Ativo', cargoId: 'cg-vend', cargo: 'Vendedor', admissao: '2023-02-01' },
};
for (const [id, d] of Object.entries(funcs)) await doc('funcionarios/' + id, d);
for (const [id, nome] of [['cg-vend', 'Vendedor'], ['cg-ger', 'Gerente'], ['cg-dir', 'Diretor']]) await doc('rh_cargos/' + id, { nome });
await doc('config/recursos', { gestao_v1412: { ativo: true }, adiant_v1388: { ativo: true }, gestao_v1393: { ativo: true }, gestao_v1394: { ativo: true } });
await doc('funcionarios/_viagens/parametros/diarias', { prazoPrestacao: 3, alimentacao: 80, deslocamento: 30, hospedagemMedia: 200, tolTipo: '%', tolValor: 10 });
const viagem = (id, x = {}) => doc('funcionarios/_viagens/pedidos/' + id, { status: 'aguardando_prestacao', funcionarioId: 'func-a', nome: funcs['func-a'].nome, origem: 'Recife', destino: 'Caruaru', ida: '2026-11-02', volta: '2026-11-04', valor: 500, valorPago: 500, pagoData: '2026-11-01', criadoEm: '2026-10-28T12:00:00.000Z', pagamento: { modo: 'unico', contas: [{ funcionarioId: x.funcionarioId || 'func-a', nome: x.nome || funcs['func-a'].nome, valor: 500, valorPago: 500 }] }, despesas: [], historico: [], ...x });
const HASH_ORIG = sha(PDF_DUP);
await viagem('via-t1-aaa11', { funcionarioId: 'func-a', nome: funcs['func-a'].nome, despesas: [
  { id: 'd-orig1', data: '2026-11-03', categoria: 'Alimentação', descricao: 'Lanche', valor: 21, funcionarioId: 'func-a', nomePessoa: funcs['func-a'].nome, fornecedor: 'LANCHONETE DO PORTO', cnpj: CN.lanch, doc: '000123', hash: HASH_ORIG, em: '2026-11-03T15:00:00.000Z' },
  { id: 'd-orig2', data: '2026-11-03', categoria: 'Combustível', descricao: 'Posto', valor: 150, funcionarioId: 'func-a', nomePessoa: funcs['func-a'].nome, fornecedor: 'POSTO ESTRADA', cnpj: CN.posto, doc: 'NFC-77', chave: chaveDe(CN.posto, 4455), em: '2026-11-03T16:00:00.000Z' },
  { id: 'd-orig3', data: '2026-11-04', categoria: 'Transporte (táxi, aplicativo, ônibus)', descricao: 'Táxi', valor: 63.5, funcionarioId: 'func-a', nomePessoa: funcs['func-a'].nome, fornecedor: 'TAXI CENTRAL', cnpj: CN.taxi, em: '2026-11-04T10:00:00.000Z' }] });
await viagem('via-t2-bbb22', { funcionarioId: 'func-b', nome: funcs['func-b'].nome, destino: 'Garanhuns', criadoEm: '2026-10-29T12:00:00.000Z', pagamento: { modo: 'unico', contas: [{ funcionarioId: 'func-b', nome: funcs['func-b'].nome, valor: 500, valorPago: 500 }] } });
await viagem('via-t3-ccc33', { funcionarioId: 'func-a', nome: funcs['func-a'].nome, destino: 'Petrolina', criadoEm: '2026-10-30T12:00:00.000Z',
  participantes: [{ funcionarioId: 'func-a', nome: funcs['func-a'].nome }, { funcionarioId: 'func-c', nome: funcs['func-c'].nome }],
  pagamento: { modo: 'individual', contas: [{ funcionarioId: 'func-a', nome: funcs['func-a'].nome, valor: 250, valorPago: 250 }, { funcionarioId: 'func-c', nome: funcs['func-c'].nome, valor: 250, valorPago: 250 }] } });
await viagem('via-t4-ddd44', { funcionarioId: 'func-d', nome: funcs['func-d'].nome, destino: 'Olinda', criadoEm: '2026-10-31T12:00:00.000Z', pagamento: { modo: 'unico', contas: [{ funcionarioId: 'func-d', nome: funcs['func-d'].nome, valor: 500, valorPago: 500 }] } });

/* =============================== navegador =============================== */
const { createRequire } = await import('node:module'); const req = createRequire(import.meta.url);
const resolvePw = () => { try { return req('playwright'); } catch { return req(req('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const PAINEL = process.env.URL_PAINEL || 'http://localhost:8890/', PDFJS = process.env.PDFJS_DIR || '/home/claude/w/pdfjs/package/build', NOVA = 'NovaSenha9X', TEMP = 'Temp2026Ab';
const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1440, height: 950 } }), p = await c.newPage();
await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
await p.route(/cdnjs/, r => { const u = r.request().url(); const f = /pdf\.worker\.min\.js/.test(u) ? 'pdf.worker.min.js' : /pdf\.min\.js/.test(u) ? 'pdf.min.js' : null; if (f && fs.existsSync(path.join(PDFJS, f))) return r.fulfill({ path: path.join(PDFJS, f), contentType: 'application/javascript' }); return r.abort(); });
p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4/.test(m.text())) errs.push(m.text()); });
p.on('dialog', d => d.dismiss().catch(() => { }));
await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
await p.goto(PAINEL);
await p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
const enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
await enviar({ cpf: '529.982.247-25', senha: 'Teste2026Ab' });
if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) await enviar({ nova: NOVA, conf: NOVA });
else if (await p.evaluate(() => !Sessao.ativa && !!document.querySelector('.login-form [name="senha"]'))) await enviar({ cpf: '529.982.247-25', senha: TEMP });
const pronto = await p.evaluate(() => __ate(() => Sessao.ativa && ['config', 'funcionarios'].every(x => Repo.prontas.has(x)) && Repo.todos(Viagens.COL).length >= 4 && Repo.todos('funcionarios').length >= 4, 90000));
chk('T-1 · login como Master e dados de teste carregados (4 colaboradores, 4 viagens)', pronto);
const ev = (fn, arg) => p.evaluate(fn, arg);
const topo = '#modais > .overlay:last-child';
const fecha = async () => { for (let i = 0; i < 12; i++) { const n = await ev(() => document.querySelectorAll('#modais .overlay').length); if (!n) break; await ev(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1), x = o.querySelector('[data-x]'); if (x) x.click(); }); await p.waitForTimeout(80); } };
const rotuloTopo = () => ev(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1); return o ? (o.querySelector('.modal')?.getAttribute('aria-label') || '') : ''; });
const textoTopo = () => ev(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1); return o ? o.querySelector('.modal').innerText.replace(/\s+/g, ' ').trim() : ''; });
const esperaTopo = (re, ms = 15000) => p.waitForFunction(r => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1); return !!o && new RegExp(r, 'i').test(o.querySelector('.modal')?.getAttribute('aria-label') || ''); }, re.source, { timeout: ms }).then(() => true, () => false);
const clicaTopo = async rot => { await p.locator(topo + ' footer button', { hasText: rot }).first().click(); await p.waitForTimeout(150); };
const confirma2 = async rotOk => { await esperaTopo(/Atenção/); await clicaTopo(/Entendi, continuar/); await esperaTopo(/Confirmar/); await clicaTopo(rotOk); await p.waitForTimeout(400); };
const toast = () => ev(() => [...document.querySelectorAll('.toast, #toasts > *, [role="status"]')].map(e => e.textContent).join(' | '));
const abreViagem = async id => { await fecha(); await ev(i => Viagens.abrir(i), id); await p.waitForSelector(`${topo} [data-vg-id="${id}"]`, { state: 'attached' }); await p.waitForTimeout(150); };
const preenche = async campos => { await ev(cs => { const fs = [...document.querySelectorAll('#modais .overlay')].at(-1).querySelector('[data-vg-desp]'); for (const [k, v] of Object.entries(cs)) { const el = fs.querySelector(`[name="${k}"]`); if (!el) throw new Error('campo ausente: ' + k); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } }, campos); };
const anexa = async (buf, nome, tipo) => { await p.setInputFiles(`${topo} [name="dArquivo"]`, { name: nome, mimeType: tipo, buffer: buf }); await p.waitForTimeout(700); };
const adiciona = async () => { await p.locator(topo + ' [data-vg-add]').click(); await p.waitForTimeout(500); };
const despesasDe = async id => (await lerDoc('funcionarios/_viagens/pedidos/' + id))?.despesas || [];
const novaDesp = (o = {}) => ({ dData: '2026-11-03', dCat: 'Alimentação', dValor: '40', dDesc: '', dDoc: '', dForn: '', dCnpj: '', dChave: '', ...o });
const SEL_TOTAL = async () => (await sql(`SELECT count(*)::int n FROM documentos WHERE colecao='funcionarios/_viagens/pedidos'`))[0].n;

/* =============================== PARTE 1 · motor =============================== */
console.log('\n=== PARTE 1 · motor (políticas, duplicidade, paridade com a crítica antiga) ===');
const m0 = await ev(() => ({ selo: Recursos.BUILD, motor: typeof Compl1513 === 'object', prop: Compl1513.PROIBIDOS_PADRAO, cats: Compl1513.CATS.map(c => c[1]), lav: VIAGEM_CATEGORIAS.includes('Lavanderia'), idxOutros: VIAGEM_CATEGORIAS.indexOf('Outros'), cat6: VIAGEM_CATEGORIAS.slice(0, 6) }));
chk('1.1 · selo v15.13 e motor carregado; lista padrão de itens proibidos = as 13 palavras pedidas', ['v15.13', 'v15.14', 'v15.15', 'v15.16', 'v15.17', 'v15.18', 'v15.19', 'v15.20', 'v15.21'].includes(m0.selo) && m0.motor && igual(m0.prop, ['cerveja', 'chopp', 'vinho', 'whisky', 'vodka', 'destilado', 'bebida alcoolica', 'alcool', 'cigarro', 'tabacaria', 'frigobar', 'entretenimento', 'gorjeta']), m0);
chk('1.2 · categorias da política: Alimentação, Transporte / Táxi / App, Combustível, Estacionamento / Pedágio, Hospedagem, Lavanderia, Outros (+ Passagem, que já existia no painel); Lavanderia entrou antes de "Outros" sem mexer nos índices 0–5',
  ['Alimentação', 'Transporte / Táxi / App', 'Combustível', 'Estacionamento / Pedágio', 'Hospedagem', 'Lavanderia', 'Outros'].every(x => m0.cats.includes(x)) && m0.lav && m0.idxOutros === 7 && igual(m0.cat6, ['Alimentação', 'Transporte (táxi, aplicativo, ônibus)', 'Hospedagem', 'Passagem', 'Combustível', 'Pedágio e estacionamento']), m0);
const m1 = await ev(() => {
  const P = Compl1513.Pol, ach = (t) => P.acharNoTexto(Compl1513.PROIBIDOS_PADRAO, t);
  return { a: ach('2x Cerveja Heineken long neck'), b: ach('CHOPP 300ML'), c: ach('Bebida Alcoólica / Vinhos'), d: ach('Almoço executivo com suco'), e: ach('convinho vinhedo'), f: ach('Álcool em gel'), g: ach('Gorjeta 10%'), h: ach('cigarros e tabacaria'), i: ach('Whisky 12 anos, vodka e destilados'),
    lp: P.lerProibidos('Cerveja,  chopp ;vinho\nCERVEJA, Água Tônica,,x'), re: String(P.re('Bebida Alcoólica')) };
});
chk('1.3 · palavras proibidas: sem acento e sem caixa, por palavra inteira, aceita plural; "vinhedo" não é "vinho"; (álcool em gel também casa com "alcool": limitação documentada)',
  igual(m1.a, ['cerveja']) && igual(m1.b, ['chopp']) && m1.c.includes('bebida alcoolica') && m1.c.includes('vinho') && !m1.d.length && !m1.e.length && igual(m1.f, ['alcool']) && igual(m1.g, ['gorjeta']) && m1.h.includes('cigarro') && m1.h.includes('tabacaria') && igual(m1.i, ['whisky', 'vodka', 'destilado']), m1);
chk('1.4 · a lista digitada vira palavras únicas (vírgula, ponto e vírgula e linha; sem repetir; ignora 1 letra)', igual(m1.lp, ['Cerveja', 'chopp', 'vinho', 'Água Tônica']), m1.lp);
const m2 = await ev(() => {
  const C = Compl1513, P = C.Pol, base = { nome: 'T', categorias: { alimentacao: true, transporte: true, lavanderia: false, outros: true }, proibidos: C.PROIBIDOS_PADRAO.slice() }, it = o => ({ categoria: 'Alimentação', descricao: '', fornecedor: '', cnpj: '', ...o });
  const rest = { ...base, modo: 'restrito', acaoProibido: 'bloquear' }, glosa = { ...base, modo: 'restrito', acaoProibido: 'glosar' }, livre = { ...base, modo: 'livre' }, exige = { ...rest, exigeComprovante: true };
  const r = {
    livre: P.avaliar(livre, it({ descricao: 'Cerveja' }), {}), nulo: P.avaliar(null, it({ descricao: 'Cerveja' }), {}),
    bloq: P.avaliar(rest, it({ descricao: 'Chopp com a equipe' }), {}), glosa: P.avaliar(glosa, it({ descricao: 'Chopp com a equipe' }), {}),
    cat: P.avaliar(rest, it({ categoria: 'Lavanderia', descricao: 'camisas' }), {}), catGlosa: P.avaliar(glosa, it({ categoria: 'Lavanderia' }), {}),
    pdf: P.avaliar(rest, it({ descricao: 'Almoço' }), { texto: '1 PRATO EXECUTIVO\n2 CHOPP 300ML\nTOTAL' }), ia: P.avaliar(rest, it({ descricao: 'Almoço' }), { itens: ['Prato do dia', 'Vinho tinto taça'] }),
    limpo: P.avaliar(rest, it({ descricao: 'Almoço executivo' }), { texto: 'PRATO EXECUTIVO', itens: ['Suco'] }),
    ex1: P.avaliar(exige, it({ descricao: 'Almoço' }), { temArquivo: false }), ex2: P.avaliar(exige, it({ descricao: 'Almoço', cnpj: '11111111111111' }), { temArquivo: true }), ex3: P.avaliar(exige, it({ descricao: 'Almoço', cnpj: '11.444.777/0001-61' }), { temArquivo: true }), ex4: P.avaliar(exige, it({ descricao: 'Almoço', cnpj: '529.982.247-25' }), { temArquivo: true }),
  };
  const f = x => x.map(v => v.tipo + ':' + v.origem + ':' + (v.palavra || '') + ':' + v.bloqueio);
  return { msgEx1: r.ex1[0]?.msg || '', livre: r.livre, nulo: r.nulo, bloq: f(r.bloq), glosa: f(r.glosa), cat: f(r.cat), catGlosa: f(r.catGlosa), pdf: f(r.pdf), ia: f(r.ia), limpo: r.limpo, ex1: f(r.ex1), ex2: f(r.ex2), ex3: r.ex3, ex4: r.ex4 };
});
chk('1.5 · política Liberada (e "sem política") não critica nada: nem álcool, nem categoria, nem teto', m2.livre.length === 0 && m2.nulo.length === 0, m2);
chk('1.6 · Restrita: item proibido na descrição → bloqueia (ação "Bloquear") ou vira glosa (ação "Exigir justificativa / glosa")', igual(m2.bloq, ['item:descrição:chopp:true']) && igual(m2.glosa, ['item:descrição:chopp:false']), m2);
chk('1.7 · Restrita: categoria desmarcada (Lavanderia) → bloqueia / glosa conforme a ação escolhida', igual(m2.cat, ['categoria:categoria:Lavanderia:true']) && igual(m2.catGlosa, ['categoria:categoria:Lavanderia:false']), m2);
chk('1.8 · texto extraído do comprovante: PDF textual ("2 CHOPP 300ML") e itens lidos pela IA ("Vinho tinto") acionam a política; comprovante limpo passa', igual(m2.pdf, ['item:comprovante:chopp:true']) && igual(m2.ia, ['item:comprovante (IA):vinho:true']) && m2.limpo.length === 0, m2);
chk('1.9 · exigência de comprovante fiscal: sem anexo e sem CNPJ/CPF → bloqueia pedindo os dois; CNPJ inválido bloqueia; CNPJ válido ou CPF válido + anexo passam',
  m2.ex1.length === 1 && m2.ex1[0].startsWith('comprovante:comprovante::true') && /anexo do comprovante e CNPJ\/CPF válido do emissor/.test(m2.msgEx1) && m2.ex2.length === 1 && m2.ex3.length === 0 && m2.ex4.length === 0, m2);

/* ---- vínculo por pessoa e códigos ---- */
const lista0 = [
  { id: 'pol-padrao', nome: 'Padrão Colaboradores', modo: 'restrito', padrao: true, categorias: { alimentacao: true, transporte: true, combustivel: true, pedagio: true, hospedagem: true, passagem: true, lavanderia: false, outros: true }, proibidos: ['cerveja', 'chopp', 'vinho', 'whisky', 'vodka', 'destilado', 'bebida alcoolica', 'alcool', 'cigarro', 'tabacaria', 'frigobar', 'entretenimento', 'gorjeta'], acaoProibido: 'bloquear', tetos: {}, exigeComprovante: false },
  { id: 'pol-ger', nome: 'Gerência', modo: 'restrito', padrao: false, categorias: { alimentacao: true, transporte: true, combustivel: true, pedagio: true, hospedagem: true, passagem: true, lavanderia: true, outros: true }, proibidos: ['cerveja', 'chopp', 'vinho'], acaoProibido: 'glosar', tetos: { alimentacao: 50 }, exigeComprovante: false },
  { id: 'pol-livre', nome: 'Diretoria / Livre', modo: 'livre', padrao: false, categorias: {}, proibidos: [], acaoProibido: 'bloquear', tetos: {}, exigeComprovante: false },
];
const cod = await ev(() => ({ a: Compl1513.codigoViagem(Repo.get(Viagens.COL, 'via-t1-aaa11')), b: Compl1513.codigoViagem(Repo.get(Viagens.COL, 'via-t2-bbb22')), x: Compl1513.codigoViagem({ id: 'abc', codigo: 'VG-MANUAL' }) }));
chk('1.10 · código de referência da viagem: VG-AAMMDD-XXXXX (data de criação + final do id), estável; um código manual prevalece', cod.a === 'VG-261028-AAA11' && cod.b === 'VG-261029-BBB22' && cod.x === 'VG-MANUAL', cod);

/* ---- paridade: sem política cadastrada a crítica é a de sempre ---- */
const par = await ev(() => {
  const v = Repo.get(Viagens.COL, 'via-t3-ccc33'), itens = [
    { id: 'x1', data: '2026-11-03', categoria: 'Alimentação', descricao: 'Almoço', valor: 60, funcionarioId: 'func-a' }, { id: 'x2', data: '2026-11-03', categoria: 'Alimentação', descricao: 'Jantar', valor: 70, funcionarioId: 'func-a' },
    { id: 'x3', data: '2026-11-03', categoria: 'Outros', descricao: 'Cerveja gelada', valor: 20, funcionarioId: 'func-a' }, { id: 'x4', data: '2026-11-03', categoria: 'Outros', descricao: 'Multa de trânsito', valor: 100, funcionarioId: 'func-c' },
    { id: 'x5', data: '2026-10-01', categoria: 'Alimentação', descricao: 'Fora do período', valor: 10, funcionarioId: 'func-a' }, { id: 'x6', data: '2026-11-04', categoria: 'Hospedagem', descricao: 'Hotel', valor: 500, funcionarioId: 'func-a' },
    { id: 'x7', data: '2026-11-03', categoria: 'Transporte (táxi, aplicativo, ônibus)', descricao: 'Perfume de presente', valor: 40, funcionarioId: 'func-c' },
  ];
  const sem = Compl1513.Pol.lista().length === 0, a = CriticaPrestacao.analisar0(v, itens), n = CriticaPrestacao.analisar(v, itens);
  const r = m => [...m.entries()].map(([k, x]) => [k, x.padrao, x.excesso, x.flags.map(f => f.tipo + ':' + f.nivel + ':' + f.msg)]);
  return { sem, a: r(a), n: r(n) };
});
chk('1.11 · PARIDADE: sem nenhuma política cadastrada, a nova crítica devolve exatamente o mesmo resultado da antiga (período, política interna, tetos de alimentação/hospedagem/transporte, valores sugeridos)', par.sem && igual(par.a, par.n), par);

/* ---- trava de duplicidade: motor ---- */
const CHAVE_A = chaveDe(CN.posto, 4455), CHAVE_B = chaveDe(CN.lanch, 123); // a viagem 1 tem a chave A; a chave B carrega o CNPJ da lanchonete e o nº 123
const dup = await ev(A => {
  const D = Compl1513.Dup, v = Repo.get(Viagens.COL, 'via-t2-bbb22'), lista = D.todas(v);
  const t = it => { const r = D.achar({ doc: '', cnpj: '', fornecedor: '', chave: '', ...it }, lista, { hash: it.hash, v }); return r && { tipo: r.tipo, cod: r.origem.codigo, col: r.origem.colaborador, data: r.origem.data, msg: r.msgTxt }; };
  return {
    hash: t({ hash: A.hash, data: '2026-11-03', valor: 99, fornecedor: 'OUTRO' }), chave: t({ data: '2026-11-03', valor: 11, chave: A.chaveA }), chaveNoDoc: t({ data: '2026-11-03', valor: 11, doc: A.chaveA }),
    cupom: t({ data: '2026-11-04', valor: 77, doc: '123', cnpj: A.lanch, fornecedor: 'LANCHONETE DO PORTO' }), cupomZeros: t({ data: '2026-11-04', valor: 77, doc: '0000123', cnpj: A.lanch }),
    cupomOutroEmissor: t({ data: '2026-11-04', valor: 77, doc: '000123', cnpj: A.rest, fornecedor: 'RESTAURANTE SABOR' }), chaveDerivada: t({ data: '2026-11-04', valor: 77, chave: A.chaveB }),
    combo: t({ data: '2026-11-04', valor: 63.5, cnpj: A.taxi }), comboNome: t({ data: '2026-11-04', valor: 63.5, fornecedor: 'taxi central' }), comboOutroValor: t({ data: '2026-11-04', valor: 63.51, cnpj: A.taxi }),
    comboOutraData: t({ data: '2026-11-05', valor: 63.5, cnpj: A.taxi }), comboOutroCnpj: t({ data: '2026-11-04', valor: 63.5, cnpj: A.rest, fornecedor: 'RESTAURANTE SABOR' }), livre: t({ data: '2026-11-04', valor: 12.34, doc: '99999', cnpj: A.rest }),
    prioridade: t({ hash: A.hash, data: '2026-11-04', valor: 63.5, cnpj: A.taxi }),
  };
}, { hash: HASH_ORIG, chaveA: CHAVE_A, chaveB: CHAVE_B, lanch: CN.lanch, rest: CN.rest, taxi: CN.taxi });
chk('1.12 · duplicado por HASH do arquivo (SHA-256): acha a viagem 1 e diz código, colaborador e data da viagem (02/11/2026)', dup.hash?.tipo === 'hash' && dup.hash.cod === 'VG-261028-AAA11' && dup.hash.col === 'ANA PADRAO SILVA' && dup.hash.data === '2026-11-02' && /VG-261028-AAA11/.test(dup.hash.msg) && /ANA PADRAO SILVA/.test(dup.hash.msg) && /02\/11\/2026/.test(dup.hash.msg), dup.hash);
chk('1.13 · duplicado por CHAVE DE ACESSO (44 dígitos): no campo próprio ou digitada no nº do documento', dup.chave?.tipo === 'chave' && dup.chave.cod === 'VG-261028-AAA11' && dup.chaveNoDoc?.tipo === 'chave', [dup.chave, dup.chaveNoDoc]);
chk('1.14 · duplicado por Nº DO CUPOM + emitente (ignora zeros à esquerda); o MESMO número em OUTRO estabelecimento não é duplicado', dup.cupom?.tipo === 'cupom' && dup.cupomZeros?.tipo === 'cupom' && dup.cupom.cod === 'VG-261028-AAA11' && dup.cupomOutroEmissor === null, [dup.cupom, dup.cupomZeros, dup.cupomOutroEmissor]);
chk('1.15 · a chave de acesso carrega o CNPJ do emitente e o nº da nota: uma chave nova com o mesmo nº e emitente de um cupom já lançado é pega como cupom', dup.chaveDerivada?.tipo === 'cupom', dup.chaveDerivada);
chk('1.16 · duplicado por CNPJ + DATA + VALOR (também pelo nome do estabelecimento quando falta o CNPJ); valor, data ou CNPJ diferentes não são duplicados', dup.combo?.tipo === 'combo' && dup.comboNome?.tipo === 'combo' && dup.comboOutroValor === null && dup.comboOutraData === null && dup.comboOutroCnpj === null && dup.livre === null, dup);
chk('1.17 · prioridade quando vários critérios batem: arquivo (hash) antes de chave, cupom e CNPJ+data+valor', dup.prioridade?.tipo === 'hash', dup.prioridade);
const chaveInfo = await ev(A => ({ der: Compl1513.Dup.derivar(A.chaveB), perfil: (() => { const x = Compl1513.Dup.perfil({ chave: A.chaveB }); return { chave: x.chave, cnpj: x.cnpj, nums: [...x.nums] }; })() }), { chaveB: CHAVE_B });
chk('1.18 · derivação da chave: CNPJ do emitente (posições 7–20) e nº da NF (posições 26–34, sem zeros)', chaveInfo.der?.cnpj === CN.lanch && chaveInfo.der?.nNF === '123' && chaveInfo.perfil.cnpj === CN.lanch && igual(chaveInfo.perfil.nums, ['123']), chaveInfo);
const ia = await ev(() => {
  const raw = { data: '2026-11-03', cnpj: '', estabelecimento: 'BAR DO ZE', valorTotal: 54, categoria: 'Alimentação', numeroDocumento: '555', chaveAcesso: '2626 1100 0000 0000 0000 0000 0000 0000 0000 0000 0000'.replace(/ /g, '').slice(0, 44), itens: ['2 CHOPP 300ML', { descricao: 'Porção de batata' }, '', null] };
  const r = Recibo12.normalizar(raw, { categorias: VIAGEM_CATEGORIAS, catDe: x => Adiantamentos.categoria(x) });
  return { chave: r.chave, itens: r.itens13, prompt: ['chaveAcesso', 'itens', 'Lavanderia'].map(k => Recibo12.PROMPT.includes(k)), lav: Adiantamentos.categoria('Lavanderia do hotel'), hosp: Adiantamentos.categoria('Hotel Central'), alim: Adiantamentos.categoria('Almoço') };
});
chk('1.19 · leitura por IA: o pedido ganhou "chaveAcesso", "itens" e a categoria Lavanderia; a resposta é normalizada (chave de 44 dígitos, lista de itens), e "Lavanderia" é reconhecida sem mudar Hospedagem/Alimentação',
  ia.prompt.every(Boolean) && ia.chave.length === 44 && igual(ia.itens, ['2 CHOPP 300ML', 'Porção de batata']) && ia.lav === 'Lavanderia' && ia.hosp === 'Hospedagem' && ia.alim === 'Alimentação', ia);

/* =============================== PARTE 2 · telas =============================== */
console.log('\n=== PARTE 2 · Parâmetros de viagem, ficha do RH, trava de duplicidade e política na prestação (Chromium + painel real + servidor real) ===');
const polDoc = async () => await lerDoc('funcionarios/_viagens/parametros/politicas');
const porNome = async n => ((await polDoc())?.lista || []).find(x => x.nome === n);

/* ---------- B · Políticas de Viagem em Parâmetros de viagem ---------- */
console.log('\n--- B · Políticas de Viagem (criar Liberada e Seguir à Risca) ---');
await ev(() => Viagens.parametros()); await esperaTopo(/Parâmetros de viagem/); await p.waitForSelector(topo + ' [data-pol13-bloco]');
const b0 = await ev(() => { const f = document.querySelector('#modais .overlay:last-child [data-pol13-bloco]'); return { tit: f.querySelector('legend')?.textContent, nova: f.querySelector('[data-pol13-nova]')?.textContent.trim(), vazio: /Nenhuma política cadastrada/.test(f.textContent) }; });
chk('B1 · Parâmetros de viagem ganhou o bloco "Políticas de Viagem" com o botão "+ Nova Política" (ainda sem políticas)', /Políticas de Viagem/.test(b0.tit) && b0.nova === '+ Nova Política' && b0.vazio, b0);
await p.click(topo + ' [data-pol13-nova]'); await esperaTopo(/Nova política de viagem/);
const e0 = await ev(() => { const m = document.querySelector('#modais .overlay:last-child .modal'), cats = [...m.querySelectorAll('[name="categorias"]')].map(x => [x.value, x.checked]), modo = [...m.querySelector('[name="modo"]').options].map(o => o.value + '=' + o.textContent);
  return { cats, modo, sel: m.querySelector('[name="modo"]').value, padrao: m.querySelector('[name="padrao"]').checked, prop: m.querySelector('[name="proibidos"]').value, acao: m.querySelector('[name="acaoProibido"]:checked')?.value, radios: [...m.querySelectorAll('[name="acaoProibido"]')].map(x => x.closest('label').textContent.trim()), tetos: ['tetoAlimentacao', 'tetoTransporte'].map(n => !!m.querySelector(`[name="${n}"]`)), exige: m.querySelector('[name="exigeComprovante"]')?.closest('label').textContent.trim(), restVis: m.querySelector('[data-pol13-rest]').style.display !== 'none' }; });
chk('B2 · editor da política: modo (Restrito / Seguir à Risca × Liberado Total (Sem restrição de itens/tetos)), categorias em checkboxes, itens proibidos com a lista padrão, ação (Bloquear lançamento × Exigir justificativa / glosa automática), tetos por dia e exigência de comprovante fiscal',
  igual(e0.modo, ['restrito=Restrito / Seguir à Risca', 'livre=Liberado Total (Sem restrição de itens/tetos)']) && e0.sel === 'restrito' && e0.cats.length === 8 && e0.cats.every(x => x[1]) && e0.prop === 'cerveja, chopp, vinho, whisky, vodka, destilado, bebida alcoolica, alcool, cigarro, tabacaria, frigobar, entretenimento, gorjeta'
  && e0.acao === 'bloquear' && e0.radios.some(x => /Bloquear lançamento/.test(x)) && e0.radios.some(x => /Exigir justificativa \/ glosa automática/.test(x)) && e0.tetos.every(Boolean) && /Exigir comprovante anexado e CNPJ\/CPF do emissor/.test(e0.exige) && e0.restVis && e0.padrao, e0);
/* política restrita padrão (Lavanderia fica de fora) */
await p.fill(topo + ' [name="nome"]', 'Padrão Colaboradores'); await p.uncheck(topo + ' [name="categorias"][value="lavanderia"]'); await clicaTopo(/Salvar política/); await p.waitForTimeout(700);
const pp = await porNome('Padrão Colaboradores');
chk('B3 · "Padrão Colaboradores" (Restrito, Bloquear, Lavanderia desmarcada, lista padrão) salva no documento de parâmetros e já nasce como política Padrão',
  pp && pp.modo === 'restrito' && pp.padrao === true && pp.acaoProibido === 'bloquear' && pp.categorias.lavanderia === false && pp.categorias.alimentacao === true && pp.proibidos.length === 13 && pp.exigeComprovante === false && /^pol-/.test(pp.id), pp);
/* política restrita com glosa e teto */
await p.click(topo + ' [data-pol13-nova]'); await esperaTopo(/Nova política de viagem/);
await p.fill(topo + ' [name="nome"]', 'Gerência'); await p.check(topo + ' [name="acaoProibido"][value="glosar"]'); await p.fill(topo + ' [name="proibidos"]', 'cerveja, chopp\nvinho'); await p.fill(topo + ' [name="tetoAlimentacao"]', '50');
chk('B4 · a política padrão só pode ser a primeira: a segunda nasce sem a marca "Padrão"', await ev(() => !document.querySelector('#modais .overlay:last-child [name="padrao"]').checked));
await clicaTopo(/Salvar política/); await p.waitForTimeout(700);
const pgr = await porNome('Gerência');
chk('B5 · "Gerência" (Restrito, Exigir justificativa / glosa automática, itens "cerveja, chopp, vinho", teto de alimentação R$ 50/dia) salva', pgr && pgr.modo === 'restrito' && pgr.padrao === false && pgr.acaoProibido === 'glosar' && igual(pgr.proibidos, ['cerveja', 'chopp', 'vinho']) && pgr.tetos.alimentacao === 50 && !pgr.tetos.transporte && Object.values(pgr.categorias).every(Boolean), pgr);
/* política liberada */
await p.click(topo + ' [data-pol13-nova]'); await esperaTopo(/Nova política de viagem/);
await p.fill(topo + ' [name="nome"]', 'Diretoria / Livre'); await p.selectOption(topo + ' [name="modo"]', 'livre');
chk('B6 · escolher "Liberado Total" esconde as regras (categorias, itens proibidos, tetos e comprovante)', await ev(() => document.querySelector('#modais .overlay:last-child [data-pol13-rest]').style.display === 'none'));
await clicaTopo(/Salvar política/); await p.waitForTimeout(700);
const pl = await porNome('Diretoria / Livre');
chk('B7 · "Diretoria / Livre" (Liberado Total) salva como modo "livre", sem ser padrão', pl && pl.modo === 'livre' && pl.padrao === false, pl);
const lst = await ev(() => [...document.querySelectorAll('#modais .overlay:last-child [data-pol13-linha]')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim()));
chk('B8 · a lista em Parâmetros mostra as três políticas com modo, resumo das regras e a marca Padrão', lst.length === 3 && /Padrão Colaboradores Padrão.*Restrito \/ Seguir à Risca/.test(lst[0]) && /Gerência.*Restrito.*glosado|Gerência.*Restrito.*glosa/.test(lst[1]) && /Diretoria \/ Livre.*Liberado Total/.test(lst[2]), lst);
/* validações */
await p.click(topo + ' [data-pol13-nova]'); await esperaTopo(/Nova política de viagem/);
await p.fill(topo + ' [name="nome"]', 'gerência'); await clicaTopo(/Salvar política/); await p.waitForTimeout(300);
const t1 = await toast(); const aindaAberto = await rotuloTopo();
chk('B9 · nome repetido (sem diferenciar acento/caixa) é recusado e a janela fica aberta', /Já existe uma política com este nome/.test(t1) && /Nova política/.test(aindaAberto) && ((await polDoc()).lista.length === 3), [t1, aindaAberto]);
await p.fill(topo + ' [name="nome"]', 'Sem categoria'); for (const v of ['alimentacao', 'transporte', 'combustivel', 'pedagio', 'hospedagem', 'passagem', 'lavanderia', 'outros']) await p.uncheck(topo + ` [name="categorias"][value="${v}"]`);
await clicaTopo(/Salvar política/); await p.waitForTimeout(300);
chk('B10 · política restrita sem nenhuma categoria permitida é recusada', /Marque ao menos uma categoria/.test(await toast()) && ((await polDoc()).lista.length === 3));
await clicaTopo(/Cancelar/); await p.waitForTimeout(200);
/* editar pede a dupla confirmação */
const idGer = (await porNome('Gerência')).id;
await p.click(topo + ` [data-pol13-edit="${idGer}"]`); await esperaTopo(/Editar política de viagem/);
await p.fill(topo + ' [name="proibidos"]', 'cerveja, chopp, vinho, narguile'); await clicaTopo(/Salvar política/); await confirma2(/Salvar alteração/); await p.waitForTimeout(500);
chk('B11 · editar uma política exige a confirmação em duas etapas e grava a alteração (itens proibidos + "narguile")', igual((await porNome('Gerência')).proibidos, ['cerveja', 'chopp', 'vinho', 'narguile']));
await ev(() => Compl1513.Tela.gravarLista(Compl1513.Pol.lista().map(x => x.nome === 'Gerência' ? { ...x, proibidos: ['cerveja', 'chopp', 'vinho'] } : x), 'teste: restaura a lista'));
const hist = (await polDoc()).historico || [];
chk('B12 · o documento guarda o histórico das alterações (quem, quando e o quê) e a ação vai para o Log de Auditoria', hist.length >= 4 && hist.every(h => h.em && h.porNome && h.txt) && hist.some(h => /Criada: "Gerência"/.test(h.txt)), hist);
await fecha();


/* ---------- C · vínculo no RH (ficha do colaborador) e badge na viagem ---------- */
console.log('\n--- C · Política de Viagem na ficha do colaborador (RH) e badge ---');
const ids = {}; for (const x of (await polDoc()).lista) ids[x.nome] = x.id;
await ev(() => Pessoal.abrirForm('func-a', { ctx: 'rh' })); await esperaTopo(/Colaborador/); await p.waitForSelector(topo + ' [name="politicaViagemId"]');
const r0 = await ev(() => { const s = document.querySelector('#modais .overlay:last-child [name="politicaViagemId"]'); return { ops: [...s.options].map(o => o.value + '|' + o.textContent), sel: s.value, dis: s.disabled, rot: s.closest('.field').querySelector('label').textContent }; });
chk('C1 · a ficha do colaborador tem o campo "Política de Viagem" (dropdown) com as 3 políticas e a opção "Padrão do sistema: Padrão Colaboradores" (fallback)', r0.rot === 'Política de Viagem' && r0.ops.length === 4 && r0.ops[0] === '|Padrão do sistema: Padrão Colaboradores' && r0.ops.some(x => /Gerência \(Restrita\)/.test(x)) && r0.ops.some(x => /Diretoria \/ Livre \(Liberada\)/.test(x)) && r0.sel === '' && !r0.dis, r0);
await fecha();
for (const [fid, nome] of [['func-b', 'Gerência'], ['func-c', 'Diretoria / Livre']]) {
  await ev(i => Pessoal.abrirForm(i, { ctx: 'rh' }), fid); await esperaTopo(/Colaborador/); await p.waitForSelector(topo + ' [name="politicaViagemId"]');
  await p.selectOption(topo + ' [name="politicaViagemId"]', ids[nome]); if (process.env.DBG) console.log('DBG footer', await ev(() => [...document.querySelectorAll('#modais .overlay:last-child footer button')].map(b => b.textContent.trim()))); await clicaTopo(/^Salvar$/); await p.waitForTimeout(900); if (process.env.DBG) console.log('DBG pós-salvar', await rotuloTopo(), await toast(), await textoTopo().then(t => t.slice(0, 300))); await fecha();
}
const fb = await lerDoc('funcionarios/func-b'), fc = await lerDoc('funcionarios/func-c'), fa = await lerDoc('funcionarios/func-a');
chk('C2 · escolher a política na ficha e salvar grava politicaViagemId no cadastro (Bruno → Gerência, Carla → Diretoria / Livre); Ana, sem escolha, continua sem vínculo; o resto da ficha não muda',
  fb.politicaViagemId === ids['Gerência'] && fc.politicaViagemId === ids['Diretoria / Livre'] && !fa.politicaViagemId && fb.nome === funcs['func-b'].nome && fb.matricula === '1002' && fb.cargoId === 'cg-ger' && fb.cargo === 'Gerente' && fb.cpf === '39053344705', [fb, fc, fa]);
const rf = await ev(() => ['func-a', 'func-b', 'func-c', 'func-d', 'inexistente'].map(f => { const r = Compl1513.Pol.deFuncionario(f); return f + ':' + r.origem + ':' + (r.pol?.nome || '') + ':' + Compl1513.Pol.rotulo(r); }));
chk('C3 · a política da pessoa: vinculada na ficha → senão a marcada como Padrão (Ana e Diego) → e o texto do badge (ex.: "Política: Padrão Colaboradores (Restrita)", "Política: Diretoria / Livre (Liberada)")',
  igual(rf, ['func-a:padrao:Padrão Colaboradores:Política: Padrão Colaboradores (Restrita)', 'func-b:vinculada:Gerência:Política: Gerência (Restrita)', 'func-c:vinculada:Diretoria / Livre:Política: Diretoria / Livre (Liberada)', 'func-d:padrao:Padrão Colaboradores:Política: Padrão Colaboradores (Restrita)', 'inexistente:padrao:Padrão Colaboradores:Política: Padrão Colaboradores (Restrita)']), rf);
const bd = {};
for (const id of ['via-t1-aaa11', 'via-t2-bbb22', 'via-t3-ccc33']) { await abreViagem(id); bd[id] = await ev(() => { const e = document.querySelector('#modais .overlay:last-child [data-pol1513]'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }); }
chk('C4 · ao abrir a viagem aparece o badge no topo com o código da viagem e a política de cada pessoa (grupo: uma etiqueta por pessoa)',
  /VG-261028-AAA11/.test(bd['via-t1-aaa11']) && /Política: Padrão Colaboradores \(Restrita\)/.test(bd['via-t1-aaa11']) && /Política: Gerência \(Restrita\)/.test(bd['via-t2-bbb22']) && /ANA · Política: Padrão Colaboradores \(Restrita\)/.test(bd['via-t3-ccc33']) && /CARLA · Política: Diretoria \/ Livre \(Liberada\)/.test(bd['via-t3-ccc33']), bd);
const rg = await ev(() => document.querySelector('#modais .overlay:last-child [data-vg-desp] [data-pol13-regras]')?.textContent || '');
chk('C5 · no bloco "Adicionar despesa" a política da pessoa mostra o resumo das regras (categorias, itens proibidos, ação, tetos)', /Padrão Colaboradores/.test(rg) && /Itens proibidos: cerveja, chopp/.test(rg) && /bloqueia o lançamento/.test(rg), rg);
await fecha();
/* nova solicitação: badge por participante escolhido */
await ev(() => Viagens.novo()); await esperaTopo(/Nova solicitação/);
const ns = await ev(() => !!document.querySelector('#modais .overlay:last-child [data-pol1513-novo]'));
await p.fill(topo + ' #vgPart', 'CARLA'); await p.waitForTimeout(400); await ev(() => { const it = document.querySelector('#vgPartLista [role="option"], #vgPartLista li, #vgPartLista button'); it && it.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })) || it?.click(); }); await p.waitForTimeout(500);
const nb = await ev(() => document.querySelector('#modais .overlay:last-child [data-pol1513-novo]')?.innerText || '');
chk('C6 · na "Nova solicitação de adiantamento" a etiqueta da política aparece para cada colaborador escolhido', ns && /CARLA · Política: Diretoria \/ Livre \(Liberada\)/.test(nb), [ns, nb]);
await fecha();
/* vínculo em lote */
await ev(() => Viagens.parametros()); await esperaTopo(/Parâmetros de viagem/); await p.waitForSelector(topo + ' [data-pol13-bloco]');
const lin = await ev(() => [...document.querySelectorAll('#modais .overlay:last-child [data-pol13-linha]')].map(tr => tr.querySelector('td.num').textContent.trim()));
chk('C7 · a lista de políticas conta as pessoas de cada uma (Padrão: Ana e Diego = 2; Gerência = 1; Diretoria = 1)', igual(lin, ['2', '1', '1']), lin);
await p.click(topo + ` [data-pol13-vinc="${ids['Gerência']}"]`); await esperaTopo(/Vincular colaboradores/);
const vb = await ev(() => [...document.querySelectorAll('#modais .overlay:last-child [name="vinc"]')].map(c => c.dataset.fid + ':' + c.checked));
await p.check(topo + ' [name="vinc"][data-fid="func-d"]'); await clicaTopo(/Salvar vínculos/); await confirma2(/Salvar vínculos/); await p.waitForTimeout(900);
const fd1 = await lerDoc('funcionarios/func-d');
chk('C8 · "Vincular pessoas" (lote): mostra quem já usa a política e grava o vínculo de Diego em Gerência', igual(vb.filter(x => /true/.test(x)), ['func-b:true']) && fd1.politicaViagemId === ids['Gerência'], [vb, fd1]);
await p.click(topo + ` [data-pol13-vinc="${ids['Gerência']}"]`); await esperaTopo(/Vincular colaboradores/);
await p.uncheck(topo + ' [name="vinc"][data-fid="func-d"]'); await clicaTopo(/Salvar vínculos/); await confirma2(/Salvar vínculos/); await p.waitForTimeout(900);
const fd2 = await lerDoc('funcionarios/func-d');
chk('C9 · desmarcar no lote devolve a pessoa à política padrão (vínculo limpo)', !fd2.politicaViagemId && (await ev(() => Compl1513.Pol.deFuncionario('func-d').origem)) === 'padrao', fd2);
/* regras de exclusão */
await p.click(topo + ` [data-pol13-del="${ids['Padrão Colaboradores']}"]`); await p.waitForTimeout(400);
chk('C10 · a política Padrão não pode ser excluída enquanto existem outras (precisa marcar outra como padrão antes)', /marque outra como padrão/.test(await toast()) && !!(await porNome('Padrão Colaboradores')));
await ev(() => Compl1513.Tela.gravarLista([...Compl1513.Pol.lista(), { id: 'pol-temp', nome: 'Temporária', modo: 'livre', padrao: false, categorias: {}, proibidos: [], acaoProibido: 'bloquear', tetos: {}, exigeComprovante: false }], 'teste: temporária'));
await ev(() => Repo.salvar('funcionarios', 'func-d', { ...Repo.get('funcionarios', 'func-d'), politicaViagemId: 'pol-temp' }, { semAudit: true }));
await p.click(topo + ' [data-pol13-del="pol-temp"]'); await confirma2(/Excluir/); await p.waitForTimeout(700);
const fb2 = await ev(() => ({ r: Compl1513.Pol.deFuncionario('func-d'), nome: Compl1513.Pol.deFuncionario('func-d').pol?.nome }));
chk('C11 · excluir uma política em uso é possível e avisa quantos colaboradores caem na padrão; quem estava nela passa a usar a Padrão', !(await porNome('Temporária')) && fb2.r.origem === 'padrao' && fb2.nome === 'Padrão Colaboradores');
await fecha();


/* ---------- A · trava global de comprovante duplicado (viagens diferentes) ---------- */
console.log('\n--- A · comprovante duplicado entre viagens diferentes ---');
const caps = await ev(() => ({ assets: !!Cloud.caps.assets, sample: Cloud.caps.sample, g12: g12() }));
console.log('   (ambiente: anexos ' + (caps.assets ? 'disponíveis' : 'INDISPONÍVEIS') + ', IA ' + (caps.sample ? 'sim' : 'não') + ', gestao_v1412 ' + (caps.g12 ? 'ligada' : 'desligada') + ')');
const botoesTopo = () => ev(() => [...document.querySelectorAll('#modais .overlay:last-child footer button')].map(b => b.textContent.trim()));
const tentaBloqueio = async (id, campos, arquivo, rotuloEsperado = /duplicado/i) => {
  await abreViagem(id); if (arquivo) await anexa(arquivo.buf, arquivo.nome, arquivo.tipo); await preenche(novaDesp(campos)); await p.waitForTimeout(450);
  const live = await ev(() => document.querySelector('#modais .overlay:last-child #r12Estado')?.innerText.replace(/\s+/g, ' ') || '');
  await adiciona(); const ok = await esperaTopo(rotuloEsperado, 8000), txt = ok ? await textoTopo() : '', btns = ok ? await botoesTopo() : [];
  if (ok) await clicaTopo(/Entendi|Cancelar/); await p.waitForTimeout(200);
  return { ok, txt, btns, live, salvas: (await despesasDe(id)).length };
};
const a1 = await tentaBloqueio('via-t2-bbb22', { dValor: '99', dDesc: 'Almoço no porto' }, { buf: PDF_DUP, nome: 'cupom.pdf', tipo: 'application/pdf' });
chk('A1 · MESMO ARQUIVO (hash SHA-256) já usado na viagem de outra pessoa: o lançamento é bloqueado e o alerta cita o código, o colaborador e a data da viagem anterior',
  a1.ok && /Comprovante duplicado/.test(a1.txt) && /SHA-256/.test(a1.txt) && /VG-261028-AAA11/.test(a1.txt) && /ANA PADRAO SILVA/.test(a1.txt) && /02\/11\/2026/.test(a1.txt) && a1.salvas === 0, a1);
chk('A2 · a conferência ao vivo (ao anexar o arquivo e informar data/valor) já mostra a duplicidade com a viagem de origem, antes de clicar em adicionar', /Duplicidade/.test(a1.live) && /VG-261028-AAA11/.test(a1.live), a1.live);
chk('A3 · o bloqueio vale para todos: só há o botão "Entendi" (nada de "Lançar mesmo assim", nem para o Master)', igual(a1.btns, ['Entendi']), a1.btns);
const a4 = await tentaBloqueio('via-t2-bbb22', { dValor: '11', dChave: CHAVE_A });
chk('A4 · mesma CHAVE DE ACESSO de NF-e/NFC-e (44 dígitos) → bloqueia e cita a viagem de origem', a4.ok && /chave de acesso/i.test(a4.txt) && /VG-261028-AAA11/.test(a4.txt) && /ANA PADRAO SILVA/.test(a4.txt) && a4.salvas === 0, a4);
const a5 = await tentaBloqueio('via-t2-bbb22', { dValor: '77', dData: '2026-11-04', dDoc: '123', dForn: 'LANCHONETE DO PORTO', dCnpj: CN.lanch.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') });
chk('A5 · mesmo Nº DO CUPOM / NFC-e / NF-e do mesmo estabelecimento (zeros à esquerda não importam) → bloqueia', a5.ok && /cupom/i.test(a5.txt) && /VG-261028-AAA11/.test(a5.txt) && a5.salvas === 0, a5);
const a6 = await tentaBloqueio('via-t2-bbb22', { dValor: '63.50', dData: '2026-11-04', dCnpj: CN.taxi });
chk('A6 · mesma combinação CNPJ + DATA DE EMISSÃO + VALOR TOTAL → bloqueia, com código, colaborador e data da viagem', a6.ok && /mesmo estabelecimento/.test(a6.txt) && /mesma data de emissão \(04\/11\/2026\)/.test(a6.txt) && /R\$\s?63,50/.test(a6.txt) && /VG-261028-AAA11/.test(a6.txt) && a6.salvas === 0, a6);
const a7 = await tentaBloqueio('via-t1-aaa11', { dValor: '21', dData: '2026-11-03', dDoc: '000123', dForn: 'LANCHONETE DO PORTO', dCnpj: CN.lanch });
chk('A7 · repetir o comprovante na PRÓPRIA viagem também é bloqueado ("nesta mesma viagem")', a7.ok && /nesta mesma viagem/.test(a7.txt) && /VG-261028-AAA11/.test(a7.txt) && a7.salvas === 3, a7);
const totalAntes = await SEL_TOTAL();
/* lança de verdade um comprovante novo (com arquivo) e depois tenta usar o MESMO arquivo em outra viagem */
await abreViagem('via-t4-ddd44'); await anexa(PDF_LIMPO, 'almoco.pdf', 'application/pdf'); await preenche(novaDesp({ dValor: '38', dDesc: 'Almoço executivo', dDoc: '777', dForn: 'RESTAURANTE SABOR LTDA', dCnpj: CN.rest }));
await adiciona(); await p.waitForTimeout(2500);
const d4 = await despesasDe('via-t4-ddd44');
chk('A8 · um comprovante novo é aceito: despesa gravada com o hash do arquivo, nº do cupom, CNPJ e a política aplicada (Padrão Colaboradores)', d4.length === 1 && d4[0].hash === sha(PDF_LIMPO) && d4[0].doc === '777' && d4[0].cnpj === CN.rest && d4[0].politica13?.nome === 'Padrão Colaboradores' && !d4[0].politica13?.violacoes && !!d4[0].arquivo, d4);
const a9 = await tentaBloqueio('via-t2-bbb22', { dValor: '12', dDesc: 'Outro almoço' }, { buf: PDF_LIMPO, nome: 'copia-do-almoco.pdf', tipo: 'application/pdf' });
chk('A9 · ponta a ponta: o MESMO arquivo lançado agora na viagem do Diego não passa na viagem do Bruno (mesmo com outro nome de arquivo), e o alerta cita VG-261031-DDD44 e DIEGO SEM VINCULO', a9.ok && /VG-261031-DDD44/.test(a9.txt) && /DIEGO SEM VINCULO/.test(a9.txt) && /SHA-256/.test(a9.txt) && a9.salvas === 0, a9);
const a10 = await tentaBloqueio('via-t4-ddd44', { dValor: '38', dDesc: 'Almoço executivo', dDoc: '777', dForn: 'RESTAURANTE SABOR LTDA', dCnpj: CN.rest });
chk('A10 · o mesmo cupom lançado de novo na mesma viagem é bloqueado (cupom + emitente)', a10.ok && /cupom/i.test(a10.txt) && a10.salvas === 1, a10);
const ev13 = await sql(`SELECT dados FROM documentos WHERE caminho LIKE 'auditoria/%'`); const eventos = ev13.flatMap(r => r.dados.eventos || []);
chk('A11 · cada tentativa bloqueada fica no Log de Auditoria (modulo viagens, "Comprovante duplicado bloqueado" + viagem de origem)', eventos.filter(e => e.acao === 'bloqueou' && /Comprovante duplicado bloqueado/.test(e.rotulo || '')).length === 7 && eventos.some(e => /VG-261028-AAA11/.test(e.detalhe || '')), eventos.filter(e => e.acao === 'bloqueou').length);
chk('A12 · nada foi gravado nas tentativas bloqueadas (as viagens 1, 2 e 3 só têm o que foi semeado; a viagem 4 só tem o comprovante aceito)', (await despesasDe('via-t2-bbb22')).length === 0 && (await despesasDe('via-t1-aaa11')).length === 3 && (await despesasDe('via-t3-ccc33')).length === 0 && (await despesasDe('via-t4-ddd44')).length === 1);
await fecha();


/* ---------- D · política na prestação: álcool bloqueado (restrita), glosa (restrita + justificativa) e liberado (livre) ---------- */
console.log('\n--- D · crítica automática pela política (descrição, categoria e texto do comprovante) ---');
const eventosAud = async () => (await sql(`SELECT dados FROM documentos WHERE caminho LIKE 'auditoria/%'`)).flatMap(r => r.dados.eventos || []);
const tentaPolitica = async (id, campos, { arquivo = null, antes = null, rotulo = /política|glosa|exceção/i, acao = null } = {}) => {
  await abreViagem(id); if (antes) await antes(); if (arquivo) await anexa(arquivo.buf, arquivo.nome, arquivo.tipo); await preenche(novaDesp(campos)); await p.waitForTimeout(500);
  const live = await ev(() => [...document.querySelectorAll('#modais .overlay:last-child [data-pol13-live]')].map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '));
  await adiciona(); const ok = await esperaTopo(rotulo, 9000), lab = ok ? await rotuloTopo() : '', txt = ok ? await textoTopo() : '', btns = ok ? await botoesTopo() : [];
  if (ok && acao) await acao(); else if (ok) await clicaTopo(/Entendi|Cancelar/);
  await p.waitForTimeout(350); return { ok, lab, txt, btns, live };
};
const escreveJust = async (texto, botao) => { await p.fill(topo + ' [name="just1513"]', texto); await clicaTopo(botao); await p.waitForTimeout(1200); };
const pexc = await ev(() => { const F = Compl1513.Fluxo, o = { m: Viagens.master, f: Viagens.financeiro, e: Viagens.eu }; const r = [];
  const sim = (m, f, id, para) => { Viagens.master = () => m; Viagens.financeiro = () => f; Viagens.eu = () => id ? { id } : null; r.push(F.podeExcecao(para)); };
  sim(false, false, 'func-d', 'func-d'); sim(false, true, 'func-d', 'func-d'); sim(false, true, 'func-x', 'func-d'); sim(true, true, 'func-d', 'func-d'); sim(false, false, 'func-x', 'func-d');
  Viagens.master = o.m; Viagens.financeiro = o.f; Viagens.eu = o.e; return r; });
chk('D1 · quem pode liberar uma exceção: Master sempre; Financeiro só para despesa de OUTRA pessoa; colaborador comum nunca', igual(pexc, [false, false, true, true, false]), pexc);
/* ---- Diego: política padrão (Restrita · Bloquear) ---- */
await ev(() => { window.__pe0 = Compl1513.Fluxo.podeExcecao; Compl1513.Fluxo.podeExcecao = () => false; });
const d2 = await tentaPolitica('via-t4-ddd44', { dValor: '18', dDesc: 'Cerveja Heineken com o cliente' }, { rotulo: /bloqueado pela política/i });
await ev(() => { Compl1513.Fluxo.podeExcecao = window.__pe0; });
chk('D2 · política Restrita + "Bloquear": álcool na descrição é bloqueado para quem não é Financeiro/Master (mensagem cita a política, a palavra e onde foi achada); nada é gravado',
  d2.ok && /Lançamento bloqueado pela política/.test(d2.lab) && /Padrão Colaboradores \(Restrita\)/.test(d2.txt) && /Item proibido pela política "Padrão Colaboradores": "cerveja" \(encontrado em: descrição\)/.test(d2.txt) && /ciência do Financeiro ou do Master/.test(d2.txt) && igual(d2.btns, ['Entendi']) && (await despesasDe('via-t4-ddd44')).length === 1, d2);
const d3 = await tentaPolitica('via-t4-ddd44', { dValor: '18', dDesc: 'Cerveja Heineken com o cliente' }, { rotulo: /exceção auditada/i, acao: async () => { await clicaTopo(/Autorizar exceção e lançar/); await p.waitForTimeout(300); } });
chk('D3 · como Master a mesma despesa pede a exceção com justificativa obrigatória (mínimo de caracteres): sem justificativa a janela fica aberta', d3.ok && /Bloqueado pela política · exceção auditada/.test(d3.lab) && /Item proibido/.test(d3.txt) && /Como Financeiro\/Master você pode autorizar uma exceção/.test(d3.txt) && /Informe a justificativa/.test(await toast()) && (await rotuloTopo()) === d3.lab, d3);
await escreveJust('ok', /Autorizar exceção e lançar/); const curto = (await rotuloTopo()) === d3.lab;
await escreveJust('Cliente importante: cortesia autorizada pela diretoria', /Autorizar exceção e lançar/);
const dd4 = await despesasDe('via-t4-ddd44'), dx = dd4.find(x => /Cerveja/.test(x.descricao || ''));
chk('D4 · com 2 caracteres continua recusando; com justificativa válida o lançamento é gravado com a EXCEÇÃO (quem, quando, justificativa, violação e política)', curto && dd4.length === 2 && dx?.politica13?.excecao?.justificativa === 'Cliente importante: cortesia autorizada pela diretoria' && !!dx.politica13.excecao.porNome && dx.politica13.nome === 'Padrão Colaboradores' && dx.politica13.violacoes[0].palavra === 'cerveja', dx);
const aud1 = (await eventosAud()).filter(e => e.acao === 'excecao_politica');
chk('D5 · a exceção fica no Log de Auditoria (ação excecao_politica, política, violação, quem autorizou e a justificativa)', aud1.length === 1 && /Padrão Colaboradores/.test(aud1[0].detalhe) && /cortesia autorizada pela diretoria/.test(aud1[0].detalhe) && /Item proibido/.test(aud1[0].detalhe) && /VG-261031-DDD44/.test(aud1[0].rotulo), aud1);
const cr4 = await ev(() => { const v = Repo.get(Viagens.COL, 'via-t4-ddd44'), c = CriticaPrestacao.analisar(v), d = v.despesas.find(x => /Cerveja/.test(x.descricao || '')); const k = c.get(d.id); return { flags: k.flags.map(f => f.tipo + ':' + f.nivel), padrao: k.padrao, valor: d.valor }; });
chk('D6 · no Acerto de Contas a despesa liberada por exceção aparece com a etiqueta "Exceção autorizada" e mantém o valor sugerido (não é glosada)', igual(cr4.flags, ['excecao:alerta']) && cr4.padrao === cr4.valor, cr4);
const d7 = await tentaPolitica('via-t4-ddd44', { dValor: '50', dCat: 'Lavanderia', dDesc: 'Lavagem de camisas' }, { rotulo: /exceção auditada/i, acao: async () => { await clicaTopo(/Cancelar/); } });
chk('D7 · categoria bloqueada pela política (Lavanderia desmarcada): pede a exceção; cancelar não grava', d7.ok && /Categoria não permitida pela política "Padrão Colaboradores": Lavanderia/.test(d7.txt) && (await despesasDe('via-t4-ddd44')).length === 2, d7);
const d8 = await tentaPolitica('via-t4-ddd44', { dValor: '54', dDesc: 'Almoço no bar', dDoc: '888', dCnpj: CN.bar, dForn: 'BAR DO ZE LTDA' }, { arquivo: { buf: PDF_CHOPP, nome: 'bar.pdf', tipo: 'application/pdf' }, rotulo: /exceção auditada/i, acao: async () => { await clicaTopo(/Cancelar/); } });
chk('D8 · TEXTO DO PDF do comprovante ("2 CHOPP 300ML") aciona a política mesmo com a descrição limpa ("Almoço no bar"); a conferência ao vivo já avisa e o bloqueio diz que o item foi achado no comprovante',
  d8.ok && /"chopp" \(encontrado em: comprovante\)/.test(d8.txt) && /Política \(bloqueia o lançamento\)/.test(d8.live) && (await despesasDe('via-t4-ddd44')).length === 2, d8);
/* ---- exigência de comprovante fiscal (política com a marca) ---- */
await ev(() => Compl1513.Tela.gravarLista(Compl1513.Pol.lista().map(x => x.nome === 'Padrão Colaboradores' ? { ...x, exigeComprovante: true } : x), 'teste: exige comprovante'));
const d9 = await tentaPolitica('via-t4-ddd44', { dValor: '25', dDesc: 'Café da manhã', dDoc: '901' }, { rotulo: /exceção auditada/i, acao: async () => { await clicaTopo(/Cancelar/); } });
chk('D9 · política com "Exigir comprovante anexado e CNPJ/CPF do emissor": lançamento sem arquivo e sem CNPJ é barrado', d9.ok && /exige comprovante fiscal: falta anexo do comprovante e CNPJ\/CPF válido do emissor/.test(d9.txt) && (await despesasDe('via-t4-ddd44')).length === 2, d9);
await ev(() => Compl1513.Tela.gravarLista(Compl1513.Pol.lista().map(x => x.nome === 'Padrão Colaboradores' ? { ...x, exigeComprovante: false } : x), 'teste: volta ao normal'));
/* ---- Bruno: Gerência (Restrita · glosa com justificativa · teto de alimentação) ---- */
const d10 = await tentaPolitica('via-t2-bbb22', { dValor: '45', dDesc: 'Cerveja e petiscos da equipe' }, { rotulo: /lançamento como glosa/i });
chk('D10 · política Restrita + "Exigir justificativa / glosa automática": o lançamento pede justificativa e avisa que será "Glosada / Não Reembolsável" (R$ 0,00 aprovado)', d10.ok && /Fora da política · lançamento como glosa/.test(d10.lab) && /Glosada \/ Não Reembolsável/.test(d10.txt) && /"cerveja"/.test(d10.txt) && /Gerência \(Restrita\)/.test(d10.txt), d10);
await abreViagem('via-t2-bbb22'); await preenche(novaDesp({ dValor: '45', dDesc: 'Cerveja e petiscos da equipe' })); await adiciona(); await esperaTopo(/lançamento como glosa/i);
await escreveJust('Confraternização da equipe após o evento', /Lançar como glosada/);
const d11 = await despesasDe('via-t2-bbb22'), dg = d11[0];
chk('D11 · gravada como glosa: política, ação "glosar", violações e a justificativa do lançamento ficam na despesa', d11.length === 1 && dg.politica13?.acao === 'glosar' && dg.politica13.justificativa === 'Confraternização da equipe após o evento' && dg.politica13.nome === 'Gerência' && dg.politica13.violacoes[0].palavra === 'cerveja' && !dg.politica13.excecao, dg);
const cr2 = await ev(id => { const v = Repo.get(Viagens.COL, 'via-t2-bbb22'), k = CriticaPrestacao.analisar(v).get(id); return { flags: k.flags.map(f => f.tipo + ':' + f.nivel + ':' + !!f.pol13), padrao: k.padrao, calc: Adiantamentos.calcular(v).itens.map(i => i.aprovado) }; }, dg.id);
chk('D12 · no Acerto de Contas a despesa vem como "Não reembolsável" (glosa da política): valor aprovado sugerido R$ 0,00, abatido do saldo aprovado', igual(cr2.flags, ['politica:glosa:true']) && cr2.padrao === 0 && igual(cr2.calc, [0]), cr2);
await abreViagem('via-t2-bbb22'); const rowTxt = await ev(() => [...document.querySelectorAll('#modais .overlay:last-child table tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ')).join(' | '));
chk('D13 · na tabela da prestação a despesa glosada mostra a etiqueta "Não reembolsável" com a mensagem da política e a justificativa do lançamento', /Não reembolsável/.test(rowTxt) && /Item proibido pela política "Gerência": "cerveja"/.test(rowTxt) && /justificativa do lançamento: Confraternização/.test(rowTxt), rowTxt);
/* Acerto: aprovar o que a política glosou exige ciência (exceção auditada) */
const antesAp = await ev(() => Adiantamentos.salvarAnalise('via-t2-bbb22', null).then(r => r)); // salva a sugestão (0 para a glosada)
const ap0 = (await despesasDe('via-t2-bbb22'))[0];
chk('D14 · salvar a análise sugerida grava a despesa como glosada (aprovado R$ 0,00)', antesAp === true && ap0.aprovacao.valor === 0 && ap0.aprovacao.status === 'glosado' && !ap0.excecaoPolitica13, ap0.aprovacao);
const pr1 = ev(([id, v]) => Adiantamentos.salvarAnalise('via-t2-bbb22', { [id]: v }), [dg.id, 45]);
await esperaTopo(/Exceção de política de viagem/); const tAc = await textoTopo(); await clicaTopo(/Cancelar/); const rCancel = await pr1;
const ap1 = (await despesasDe('via-t2-bbb22'))[0];
chk('D15 · aprovar valor numa despesa glosada pela política pede a ciência do Financeiro/Master com justificativa; cancelar interrompe e não altera nada', /Você está aprovando valor em despesa\(s\) que a política do colaborador glosou/.test(tAc) && /aprovado R\$\s?45,00/.test(tAc) && rCancel === false && ap1.aprovacao.valor === 0 && !ap1.excecaoPolitica13, [tAc, rCancel, ap1.aprovacao]);
const pr2 = ev(([id, v]) => Adiantamentos.salvarAnalise('via-t2-bbb22', { [id]: v }), [dg.id, 45]);
await esperaTopo(/Exceção de política de viagem/); await escreveJust('Evento de integração aprovado pelo diretor comercial', /Autorizar exceção/); const rOk = await pr2;
const ap2 = (await despesasDe('via-t2-bbb22'))[0], aud2 = (await eventosAud()).filter(e => e.acao === 'excecao_politica' && /Acerto/.test(e.rotulo));
chk('D16 · com a justificativa, a exceção é gravada na despesa (valor, quem, quando, violação), o valor aprovado passa a R$ 45,00 e o Log de Auditoria registra a exceção do Acerto',
  rOk === true && ap2.excecaoPolitica13?.valor === 45 && ap2.excecaoPolitica13.justificativa === 'Evento de integração aprovado pelo diretor comercial' && /Item proibido/.test(ap2.excecaoPolitica13.violacoes[0]) && ap2.aprovacao.valor === 45 && ap2.aprovacao.manual === true && aud2.length === 1 && /diretor comercial/.test(aud2[0].detalhe), [ap2, aud2]);
const rp2 = await ev(id => Adiantamentos.salvarAnalise('via-t2-bbb22', { [id]: 45 }), dg.id);
chk('D17 · repetir o mesmo valor já autorizado não pede a exceção de novo', rp2 === true && (await eventosAud()).filter(e => e.acao === 'excecao_politica' && /Acerto/.test(e.rotulo)).length === 1);
/* teto da política (alimentação R$ 50/dia) */
for (const [v, dsc] of [['40', 'Almoço executivo'], ['30', 'Jantar leve']]) { await abreViagem('via-t2-bbb22'); await preenche(novaDesp({ dData: '2026-11-04', dValor: v, dDesc: dsc })); await adiciona(); await p.waitForTimeout(700); if (/alertas/i.test(await rotuloTopo())) { await clicaTopo(/Lançar mesmo assim/); await p.waitForTimeout(900); } }
const tt = await ev(() => { const v = Repo.get(Viagens.COL, 'via-t2-bbb22'), c = CriticaPrestacao.analisar(v); return v.despesas.filter(d => d.data === '2026-11-04').map(d => { const k = c.get(d.id); return [d.valor, k.padrao, k.excesso, k.flags.map(f => f.tipo + ':' + f.nivel).join()]; }); });
chk('D18 · teto da política Gerência (alimentação R$ 50/dia): R$ 40 + R$ 30 no mesmo dia → excedente de R$ 20 glosado no último lançamento e etiqueta "Acima do teto"', igual(tt, [[40, 40, 0, 'teto:alerta'], [30, 10, 20, 'teto:alerta']]), tt);
/* ---- Carla: Liberado Total, na mesma viagem em que Ana segue à risca ---- */
await abreViagem('via-t3-ccc33'); await ev(() => { const s = document.querySelector('#modais .overlay:last-child [name="dPara"]'); s.value = 'func-c'; s.dispatchEvent(new Event('change', { bubbles: true })); });
const rgC = await ev(() => document.querySelector('#modais .overlay:last-child [data-vg-desp] [data-pol13-regras]')?.textContent || '(sem resumo)');
await anexa(PDF_CHOPP2, 'adega.pdf', 'application/pdf'); await preenche(novaDesp({ dPara: 'func-c', dValor: '90', dDesc: 'Chopp e cerveja gelada com o cliente', dDoc: '4321', dForn: 'ADEGA DO CENTRO LTDA', dCnpj: CN.bar })); await p.waitForTimeout(400);
const liveC = await ev(() => document.querySelector('#modais .overlay:last-child #r12Estado')?.innerText.replace(/\s+/g, ' ') || '');
await adiciona(); await p.waitForTimeout(2500);
const d19 = await despesasDe('via-t3-ccc33'), dc = d19.find(x => x.funcionarioId === 'func-c');
chk('D19 · política LIBERADA (Diretoria): chopp/cerveja na descrição E no PDF do comprovante são lançados direto, sem bloqueio nem justificativa; fica registrado que valeu "Diretoria / Livre" (modo livre, sem violações)', d19.length === 1 && dc && dc.politica13?.modo === 'livre' && dc.politica13.nome === 'Diretoria / Livre' && !dc.politica13.violacoes && !dc.politica13.excecao && !!dc.arquivo && !/Política \(/.test(liveC) && rgC === '(sem resumo)', [d19, liveC, rgC]);
await abreViagem('via-t3-ccc33'); await preenche(novaDesp({ dPara: 'func-c', dData: '2026-11-03', dValor: '500', dDesc: 'Jantar de negócios' })); await adiciona(); await p.waitForTimeout(900);
if (/alertas/i.test(await rotuloTopo())) await clicaTopo(/Lançar mesmo assim/); await p.waitForTimeout(900);
await abreViagem('via-t3-ccc33'); await preenche(novaDesp({ dPara: 'func-c', dCat: 'Lavanderia', dValor: '120', dDesc: 'Lavanderia do hotel' })); await adiciona(); await p.waitForTimeout(900);
const cr3 = await ev(() => { const v = Repo.get(Viagens.COL, 'via-t3-ccc33'), c = CriticaPrestacao.analisar(v); return v.despesas.filter(d => d.funcionarioId === 'func-c').map(d => { const k = c.get(d.id); return [d.valor, d.categoria, k.padrao, k.excesso, k.flags.map(f => f.tipo).join()]; }); });
chk('D20 · Carla (Liberada): R$ 500 de alimentação no dia (sem teto), categoria Lavanderia e itens proibidos → nenhuma crítica; o valor sugerido é o valor inteiro', igual(cr3, [[90, 'Alimentação', 90, 0, ''], [500, 'Alimentação', 500, 0, ''], [120, 'Lavanderia', 120, 0, '']]), cr3);
const d21 = await tentaPolitica('via-t3-ccc33', { dPara: 'func-a', dValor: '80', dDesc: 'Vinho tinto no jantar' }, { rotulo: /exceção auditada/i, acao: async () => { await clicaTopo(/Cancelar/); } });
chk('D21 · na MESMA viagem em grupo, a mesma despesa para Ana (Padrão, Restrita) é barrada enquanto a de Carla (Liberada) passou: a política é da pessoa', d21.ok && /ANA PADRAO SILVA/.test(d21.txt) && /Padrão Colaboradores \(Restrita\)/.test(d21.txt) && /"vinho"/.test(d21.txt) && (await despesasDe('via-t3-ccc33')).filter(x => x.funcionarioId === 'func-a').length === 0, d21);
await fecha();

/* ---------- E · com a flag gestao_v1412 desligada a trava e a política continuam valendo ---------- */
console.log('\n--- E · sem o recurso gestao_v1412 (leitura/câmera desligadas) ---');
await ev(() => { window.__g0 = window.g12; window.g12 = () => false; });
await abreViagem('via-t4-ddd44');
const ex = await ev(() => { const fs = document.querySelector('#modais .overlay:last-child [data-vg-desp]'); return { campos: ['dDoc', 'dForn', 'dCnpj', 'dChave'].map(n => !!fs.querySelector(`[name="${n}"]`)), regras: !!fs.querySelector('[data-pol13-regras]'), badge: !!document.querySelector('#modais .overlay:last-child [data-pol1513]'), captura: !!fs.querySelector('[data-r12-arq]') }; });
chk('E1 · com a flag desligada a tela ganha os campos Nº do cupom, Estabelecimento, CNPJ e Chave de acesso, o badge da política e o resumo das regras (sem câmera/IA)', ex.campos.every(Boolean) && ex.regras && ex.badge && !ex.captura, ex);
await anexa(PDF_LIMPO, 'de-novo.pdf', 'application/pdf'); await preenche(novaDesp({ dValor: '9', dDesc: 'Outra coisa' })); await adiciona(); const e2ok = await esperaTopo(/duplicado/i, 8000); const e2 = e2ok ? await textoTopo() : ''; if (e2ok) await clicaTopo(/Entendi/);
chk('E2 · sem a flag, o mesmo arquivo da própria viagem (hash) também é barrado, com o código da viagem', e2ok && /SHA-256/.test(e2) && /VG-261031-DDD44/.test(e2) && /nesta mesma viagem/.test(e2), e2);
await ev(() => { window.g12 = window.__g0; });
await fecha();


/* ---------- G · Regra de Ouro e rastro da camada ---------- */
console.log('\n--- G · Regra de Ouro (fcx, contabilidade e netlify intactos; camada só acrescenta) ---');
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const pub = f => path.join(raiz, 'public', f);
chk('G1 · fcx.html, contabilidade.html e contabilidade_v1391.html byte a byte iguais', md5(pub('fcx.html')) === 'e0b1814410c17332b6225c2b39682ba7' && md5(pub('contabilidade.html')) === 'a41642fbe1908cac67d067b66dfcd4aa' && md5(pub('contabilidade_v1391.html')) === 'ea73d20b5f2769c8c2dd20323b71f3d5');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const linhas = walk(path.join(raiz, 'netlify')).map(f => path.relative(raiz, f).split(path.sep).join('/')).sort().map(r => (r === 'netlify/lib/regras.mjs' ? crypto.createHash('md5').update(Buffer.from(fs.readFileSync(path.join(raiz, 'netlify/lib/regras.mjs'), 'utf8').replace(/^  auditoria_loja_modelos:.*\n/m, ''))).digest('hex') : md5(path.join(raiz, r))) + '  ' + r); /* v15.21: regras.mjs só ganhou 1 linha (4 coleções novas); sem ela é o da v15.20 */
const M15 = ['netlify/lib/seguranca.mjs', 'netlify/lib/sessao.mjs', 'netlify/functions/sessao.mjs', 'netlify/lib/documentos.mjs'];
/* v15.19: + 2 arquivos NOVOS em netlify/ (functions/armazenamento.mjs e lib/armazenamento-1519.mjs — painel de saúde do Drive e migração sob demanda); nenhum existente foi tocado. v15.17: + 2 arquivos NOVOS em netlify/ (functions/ia-assistente.mjs e lib/ia-assistente-1517.mjs — IA opcional do assistente); nenhum existente foi tocado. v15.16: 11 arquivos alterados (estes 10 + lib/documentos.mjs, já em M15; Drive, backups, ETag/304, cron, purga de mudanças, migrações embutidas) + 5 novos (storage-nuvem, arquivos-drive, economia-1516, arquivos-drive-agendado e a migração do esquema); os demais seguem iguais */
const M16 = ['netlify/functions/arquivos.mjs', 'netlify/functions/backup-agendado.mjs', 'netlify/functions/docs.mjs', 'netlify/functions/mudancas.mjs', 'netlify/functions/notificacoes-agendadas.mjs', 'netlify/functions/saude.mjs', 'netlify/lib/backup-nuvem.mjs', 'netlify/lib/db.mjs', 'netlify/lib/notif-motor.mjs', 'netlify/lib/migracoes-embutidas.mjs', 'netlify/database/migrations/20261217120000_esquema_storage_nuvem.sql', 'netlify/functions/arquivos-drive-agendado.mjs', 'netlify/lib/arquivos-drive.mjs', 'netlify/lib/economia-1516.mjs', 'netlify/lib/storage-nuvem.mjs', 'netlify/functions/ia-assistente.mjs', 'netlify/lib/ia-assistente-1517.mjs', 'netlify/functions/armazenamento.mjs', 'netlify/lib/armazenamento-1519.mjs', /* v15.21: 5 arquivos NOVOS (regras.mjs só ganhou 1 linha e é conferido SEM ela: igual ao da v15.20) */ 'netlify/lib/auditoria-loja-1521.mjs', 'netlify/functions/auditoria-loja.mjs', 'netlify/lib/historico-frio-1521.mjs', 'netlify/functions/historico-frio.mjs', 'netlify/functions/historico-frio-agendado.mjs'];
const linhasSemM15 = linhas.filter(l => !M15.includes(l.split('  ')[1]) && !M16.includes(l.split('  ')[1]));
chk('G2 · pasta netlify/: os 54 arquivos que a v15.15 e a v15.16 NÃO tocaram (todos menos os 3 alterados e o 1 novo da v15.15, os 10 alterados e os 5 novos da v15.16 os 2 novos da v15.17, os 2 novos da v15.19 e os 5 novos da v15.21) seguem byte a byte iguais à v15.12/v15.13/v15.14', linhasSemM15.length === 54 && crypto.createHash('md5').update(linhasSemM15.join('\n')).digest('hex') === 'e5de6357eb16ac60351a141b186a248b' && linhas.length === 82 /* v15.21: 77 + 5 arquivos novos (auditoria-loja, historico-frio e a rotina agendada) */, [linhas.length, linhasSemM15.length]);
const tira14 = t => { const h0 = t.indexOf('<!-- v15.14 · PWA'), h1 = t.indexOf('<!-- /v15.14 -->\n'), b0 = t.indexOf('/* ---- v15.14 · PWA no celular'), b1 = t.indexOf('/* ---- fim do hotfix v15.14 ---- */\n\n'); return h0 > 0 && h1 > h0 && b0 > h1 && b1 > b0 ? (t.slice(0, h0) + t.slice(h1 + '<!-- /v15.14 -->\n'.length, b0) + t.slice(b1 + '/* ---- fim do hotfix v15.14 ---- */\n\n'.length)).replace("  BUILD: 'v15.14',", "  BUILD: 'v15.13',") : t; }; // v15.14: PWA = tags do <head> + 1 bloco por cima; tirando-os (e voltando o selo) volta o arquivo da v15.13
const tira18 = t => { const b0 = t.indexOf('/* ---- v15.18 · '), F = '/* ---- fim do hotfix v15.18 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1518: \{ versao: 'v15\.18', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.18',", "  BUILD: 'v15.17',"); }; // v15.18: 1 bloco por cima (Azul Marinho + Assistente Executor), a flag gestao_v1518 e o selo; tirando-os o arquivo volta a ser o da v15.17
const tira21 = t => { const A0 = '/* ---- v15.21 · ', F = '/* ---- fim da v15.21 ---- */\n\n', b0 = t.indexOf(A0), b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; let r = t.slice(0, b0) + t.slice(b1 + F.length); const a = r.indexOf('gestao_v1521: { versao'), z = r.indexOf('gestao_v1519: {'); if (a > 0 && z > a) r = r.slice(0, a) + r.slice(z); return r.replace("  BUILD: 'v15.21',", "  BUILD: 'v15.20',"); }; // v15.21: 1 bloco por cima (Comercial Diário, Auditoria de Loja e Histórico Frio) + flag + selo; tirando-os o arquivo volta a ser o da v15.20
const tira20 = t => t.replace("  BUILD: 'v15.20',", "  BUILD: 'v15.19',"); // v15.20: só o selo (ajuste de backend, sem camada nem flag nova); tirando-o o arquivo volta a ser o da v15.19
const tira19 = t => { const b0 = t.indexOf('/* ---- v15.19 · '), F = '/* ---- fim do hotfix v15.19 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1519: \{ versao: 'v15\.19', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.19',", "  BUILD: 'v15.18',"); }; // v15.19: 1 bloco por cima (Diurno #F3F5F9, painel do Drive, Digest, Assistente 2.0), a flag gestao_v1519 e o selo; tirando-os o arquivo volta a ser o da v15.18
const tira17 = t => { const b0 = t.indexOf('/* ---- v15.17 · Assistente'), F = '/* ---- fim do hotfix v15.17 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1517: \{ versao: 'v15\.17', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.17',", "  BUILD: 'v15.16',"); }; // v15.17: 1 bloco por cima (assistente + faróis do PDF), a flag gestao_v1517 e o selo; tirando-os o arquivo volta a ser o da v15.16
const tira16 = t => { const b0 = t.indexOf('/* ---- v15.16 · Off-load'), F = '/* ---- fim do hotfix v15.16 ---- */\n\n', b1 = t.indexOf(F); return b0 > 0 && b1 > b0 ? (t.slice(0, b0) + t.slice(b1 + F.length)).replace("  BUILD: 'v15.16',", "  BUILD: 'v15.15',") : t; }; // v15.16: 1 bloco por cima (Drive + economia) e o selo; tirando-os o arquivo volta a ser o da v15.15
const tira15 = t => { const b0 = t.indexOf('/* ---- v15.15 · Identidade Visual'), F = '/* ---- fim do hotfix v15.15 ---- */\n\n', b1 = t.indexOf(F); return b0 > 0 && b1 > b0 ? (t.slice(0, b0) + t.slice(b1 + F.length)).replace("  BUILD: 'v15.15',", "  BUILD: 'v15.14',") : t; }; // v15.15: 1 bloco por cima (CSS+JS); tirando-o (e voltando o selo) volta o arquivo da v15.14
const idx = tira14(tira15(tira16(tira17(tira18(tira19(tira20(tira21(fs.readFileSync(pub('index.html'), 'utf8'))))))))), ini = idx.indexOf('/* ---- v15.13 · Compliance e Auditoria'), fim = idx.indexOf('/* ---- fim do hotfix v15.13 ---- */\n\n');
const semBloco = idx.slice(0, ini) + idx.slice(fim + '/* ---- fim do hotfix v15.13 ---- */\n\n'.length);
chk('G3 · o painel é a v15.12 + UM bloco novo e o selo: tirando o bloco v15.13 e voltando o selo para v15.12, o index.html é idêntico ao entregue na v15.12 (md5 e3a33fb1…)', ini > 0 && fim > ini && crypto.createHash('md5').update(semBloco.replace("  BUILD: 'v15.13',", "  BUILD: 'v15.12',")).digest('hex') === 'e3a33fb1a8d535fa5d8719d451fa4ece');
chk('G4 · a camada não grava nada no servidor por conta própria: só usa Repo.salvar/Viagens.gravar/Audit.registrar já existentes (nenhum fetch/endpoint novo no bloco)', !/\bfetch\(|XMLHttpRequest|\/api\//.test(idx.slice(ini, fim)));
chk('G5 · a importação da Base Ativa preserva campos que ela não conhece (politicaViagemId sobrevive): o gravador junta os campos antigos com os do ERP', /dados = \{ \.\.\.resto, \.\.\.rh, matricula \}/.test(idx) || /\.\.\.resto, \.\.\.rh/.test(idx));

/*__PARTE2__*/
chk('Z · nenhum erro de JavaScript durante o teste', errs.length === 0, errs);
console.log(`\n${OK.length} verificações ok, ${FAIL.length} falha(s)`);
await b.close(); await db.end();
if (FAIL.length) { console.log('FALHAS:\n - ' + FAIL.join('\n - ')); process.exit(1); }
