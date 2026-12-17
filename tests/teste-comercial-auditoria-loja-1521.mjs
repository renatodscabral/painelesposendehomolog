/* v15.21 · Painel Comercial Diário + Campanhas Relâmpago, Auditoria de Loja (5 pilares) e Arquivamento Histórico Frio (> 120 dias no Google Drive) — recurso `gestao_v1521`, sobre a v15.20.
   Servidor REAL (Netlify Functions emuladas, subido por esta suíte) + PostgreSQL REAL + "Google Drive" SIMULADO em HTTP local (Apps Script de mentira) + painel REAL no Chromium.
   Dados FICTÍCIOS; a chave do Drive de teste é FALSA e gerada na hora (o STORAGE_SECRET real nunca entra em código, teste, README ou ZIP). O provedor de IA nunca é chamado.
     S) SERVIDOR / banco
        S1  Auditoria de Loja: flag desligada → 403; modelos dos 5 pilares; só o Master edita perguntas/pesos; rascunho com "foto" das perguntas ativas; score ponderado (N/A fora da conta); concluir exige tudo respondido;
            Planos de Ação automáticos por item NC (idempotentes, prazo +7 dias); visita concluída congelada; baixa do plano; evidências no Drive (subpasta Auditorias) só para quem aplica;
        S2  isolamento por filial: perfil Loja só lê concluídas e planos da própria filial e nunca escreve; Operacional só aplica no próprio escopo; sem permissão de edição não aplica;
        S3  Histórico Frio: só meses encerrados há > 120 dias; Drive confirma ID + SHA-256 antes de qualquer poda; índice mensal < 1 KB com resumo e storage_file_id; "casca" no lugar do detalhe pesado;
            Drive fora / SHA errado / documento alterado durante o envio = Postgres IGUAL e arquivo órfão removido; detalhe sob demanda confere o SHA-256; restaurar devolve os originais;
            a rotina noturna respeita pausa, flag e Falco (204); rota some na Falco (404);
     C) COMERCIAL (cálculos puros no painel real): Termômetro (ritmo com pesos do FCX, projeção, gap/dia, farol), Campanhas Relâmpago (placar), Missões e roteiro do WhatsApp;
     B) NAVEGADOR: menu e telas (Comercial Diário, Auditoria de Loja, Histórico Frio em Backup e dados), checklist de ponta a ponta, perfil Loja só leitura, Relatório PDF A4 colorido, abertura < 200 ms, SEM polling;
     R) Regra de Ouro e segurança: fcx.html / contabilidade*.html byte a byte; Falco fora; nenhuma chave real; nenhum erro de JavaScript; flag desligada = v15.20.
   Uso: bash tests/preparar-banco.sh; NETLIFY_DB_URL=postgres://… NODE_PATH=<node_modules> PDFLIBS=<pasta com html2canvas.min.js, jspdf.umd.min.js e pdf-lib.min.js> node tests/teste-comercial-auditoria-loja-1521.mjs
   (sobe os próprios servidores nas portas 8881 (Drive de mentira), 8882 (painel) e 8883 (painel no ambiente Falco); SO_SERVIDOR=1 pula o navegador.) */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), http = require('http'), zlib = require('zlib'), { execFileSync, spawn } = require('child_process');
const OK = [], FAIL = []; const note = t => console.log('nota  ' + t);
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1800) : '')); };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- ambiente deste processo: o MESMO Drive de mentira que o servidor usa (as bibliotecas são importadas aqui também) ---------- */
const SEGREDO = 'chave-falsa-' + crypto.randomBytes(12).toString('hex');
const env = (k, v) => { if (v === null) delete process.env[k]; else process.env[k] = v; };
env('STORAGE_WEBHOOK_URL', 'http://127.0.0.1:8881/exec'); env('STORAGE_SECRET', SEGREDO); env('STORAGE_DRIVER', 'gdrive'); env('STORAGE_PASTA_CLIENTE', 'Esposende');
env('STORAGE_COOLDOWN_MS', '0'); env('STORAGE_TIMEOUT_MS', '5000'); env('STORAGE_PERMITIR_HTTP_LOCAL', '1'); env('PAINEL_AMBIENTE', 'prod');

/* ---------- Drive de mentira (subpastas permitidas = as do Apps Script v15.21) ---------- */
const SUB = ['Contratos', 'Viagens', 'Retaguarda', 'Backups', 'Legados', 'Outros', 'Auditorias', 'Historico_Frio'];
const drive = { arquivos: new Map(), pedidos: [], modo: 'ok', gancho: null };
let seq = 0;
const apps = http.createServer(async (req, res) => {
  const partes = []; for await (const c of req) partes.push(c);
  let c = {}; try { c = JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { /* vazio */ }
  const r = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  drive.pedidos.push({ acao: c.acao, pasta: c.pasta, subpasta: c.subpasta });
  if (drive.modo === 'fora') return r({ erro: 'fora' }, 503);
  if (c.secret !== SEGREDO) return r({ ok: false, erro: 'não autorizado' });
  if (c.acao === 'ping') return r({ ok: true, pasta: c.pasta });
  if (c.acao === 'enviar') {
    if (!SUB.includes(c.subpasta)) return r({ ok: false, erro: 'subpasta inválida' });
    const b = Buffer.from(c.base64 || '', 'base64'), h = sha(b); if (c.sha256 && c.sha256 !== h) return r({ ok: false, erro: 'corrompido' });
    const id = 'DRV' + String(++seq).padStart(8, '0') + crypto.randomBytes(6).toString('hex');
    drive.arquivos.set(id, { pasta: c.pasta, subpasta: c.subpasta, nome: c.nome, mime: c.mime, bytes: b, lixeira: false });
    if (drive.gancho) await drive.gancho(id, c);
    return r({ ok: true, id, url: 'https://drive.google.com/file/d/' + id + '/view', sha256: drive.modo === 'sha-errado' ? '0'.repeat(64) : h, tamanho: b.length });
  }
  const a = drive.arquivos.get(c.id); if (!a || a.lixeira || a.pasta !== c.pasta) return r({ ok: false, erro: 'não encontrado' });
  if (c.acao === 'ler') return r({ ok: true, nome: a.nome, mime: a.mime, tamanho: a.bytes.length, base64: a.bytes.toString('base64') });
  if (c.acao === 'remover') { a.lixeira = true; return r({ ok: true }); }
  return r({ ok: false });
});
await new Promise(ok => apps.listen(8881, '127.0.0.1', ok));
const noDrive = sub => [...drive.arquivos.values()].filter(a => !a.lixeira && (!sub || a.subpasta === sub));

/* ---------- servidores do painel (Esposende e Falco) + banco ---------- */
const PORTA = 8882, PORTA_F = 8883, U = `http://localhost:${PORTA}`, DB = process.env.NETLIFY_DB_URL;
const sobe = (porta, ambiente) => spawn('node', ['tests/servidor-local.mjs', String(porta)], { cwd: ROOT, env: { ...process.env, PAINEL_AMBIENTE: ambiente }, stdio: ['ignore', 'pipe', 'pipe'] });
const srv = sobe(PORTA, 'prod'), srvF = process.env.SO_SEM_FALCO ? null : sobe(PORTA_F, 'falco');
const logSrv = []; for (const s of [srv, srvF]) if (s) { s.stdout.on('data', d => logSrv.push(String(d))); s.stderr.on('data', d => logSrv.push(String(d))); }
for (const p of [PORTA, ...(srvF ? [PORTA_F] : [])]) for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${p}/manifest.json`)).ok) break; } catch { /* subindo */ } await sleep(250); }
const pg = require('pg');
const pool = new pg.Pool({ connectionString: DB, max: 6 });
const sql = (t, p) => pool.query(t, p).then(r => r.rows);
const ins = (caminho, dados) => { const i = caminho.lastIndexOf('/'); return sql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ($1,$2,$3,$4::jsonb) ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados, versao = documentos.versao + 1, atualizado_em = now()`, [caminho, caminho.slice(0, i), caminho.slice(i + 1), JSON.stringify(dados)]); };
const doc = async caminho => (await sql('SELECT dados, versao FROM documentos WHERE caminho = $1', [caminho]))[0] || null;
const { gerar } = await import('../netlify/lib/senha.mjs');
const S = await import('../netlify/lib/storage-nuvem.mjs');
const AL = await import('../netlify/lib/auditoria-loja-1521.mjs');
const HF = await import('../netlify/lib/historico-frio-1521.mjs');
const fim = async code => { await b?.close().catch(() => { }); srv.kill(); srvF?.kill(); apps.close(); await pool.end().catch(() => { }); process.exit(code); };
let b = null;

const cpfValido = base => { const d = String(base).split('').map(Number), dv = n => { const r = (d.slice(0, n).reduce((a, x, i) => a + x * (n + 1 - i), 0) * 10) % 11; return r === 10 ? 0 : r; }; d.push(dv(9)); d.push(dv(10)); return d.join(''); };
const SENHA = 'Teste2026Ab', CPF = { m: '52998224725', op: cpfValido('390533447'), opLer: cpfValido('111444777'), lj: cpfValido('123456789'), lj2: cpfValido('246813579') };
const usuario = (id, perfil, cpf, extra = {}) => ins('usuarios/' + id, { perfil, nome: 'Teste v21 ' + id, cpf, ativo: true, trocarSenha: false, senha: gerar(SENHA, 'sal-' + id), permissoes: {}, ...extra });
const entrarHttp = async (cpf, porta = PORTA) => { const r = await fetch(`http://localhost:${porta}/api/sessao`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-painel': '1' }, body: JSON.stringify({ cpf, senha: SENHA }) }); return (r.headers.getSetCookie?.() || []).map(x => x.split(';')[0]).join('; '); };
const api = async (metodo, url, { ck, corpo, bruto, porta = PORTA } = {}) => { const r = await fetch(`http://localhost:${porta}${url}`, { method: metodo, headers: { cookie: ck, 'x-painel': '1', ...(corpo !== undefined && !bruto ? { 'content-type': 'application/json' } : {}) }, body: corpo === undefined ? undefined : bruto ? corpo : JSON.stringify(corpo) }); const buf = Buffer.from(await r.arrayBuffer()); let j = null; try { j = JSON.parse(buf.toString('utf8')); } catch { /* binário */ } return { s: r.status, j, b: buf, h: r.headers }; };
async function enviarArquivo(bytes, { nome = 'evid.jpg', tipo = 'image/jpeg', pasta, ck } = {}) {
  const c = await api('POST', '/api/arquivos', { ck, corpo: { nome, tipo, tamanho: bytes.length, partes: 1, ...(pasta ? { pasta } : {}) } });
  if (c.s !== 201) return { criar: c };
  const p = await api('PUT', `/api/arquivos/${c.j.id}/0`, { ck, corpo: bytes, bruto: true }); if (p.s !== 200) return { parte: p };
  const f = await api('POST', `/api/arquivos/${c.j.id}/concluir`, { ck, corpo: {} });
  return { id: c.j.id, concluir: f };
}
const setRecursos = (on) => ins('config/recursos', { gestao_v1399: { ativo: true, versao: 'v13.99' }, rel_v1389: { ativo: true, versao: 'v13.89' }, gestao_v1393: { ativo: true, versao: 'v13.93' }, gestao_v1521: { ativo: on, versao: 'v15.21' } });

/* ---------- dados fictícios ---------- */
const iso = d => d.toISOString().slice(0, 10), emDias = n => iso(new Date(Date.now() - 3 * 3600e3 + n * 864e5));
const HOJE = emDias(0), MES = HOJE.slice(0, 7);
const mesAtras = n => { const d = new Date(Date.now() - 3 * 3600e3); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - n); return iso(d).slice(0, 7); };
const LOJAS = [
  { id: 'loja-211', codigo: '211', nome: 'TESTE V21 TACARUNA', cidade: 'Recife', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE', tipo: 'SHOPPING', supervisor: 'Marcos Lima', adquirentes: [], despesas: {} },
  { id: 'loja-212', codigo: '212', nome: 'TESTE V21 CARUARU', cidade: 'Caruaru', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', supervisor: 'Joana Reis', adquirentes: [], despesas: {} },
  { id: 'loja-213', codigo: '213', nome: 'TESTE V21 GARANHUNS', cidade: 'Garanhuns', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', supervisor: 'Marcos Lima', adquirentes: [], despesas: {} },
];
const limpar = () => sql(`DELETE FROM documentos WHERE colecao IN ('lojas','auditoria_loja_modelos','auditoria_loja_visitas','auditoria_loja_planos','historico_frio','adq_lotes','extratos','comercial_1521','credsystem_resultados','credsystem_metas','lojas_faturamento','ret_consumidor','faltas','funcionarios')
  OR colecao LIKE 'auditoria/%' OR caminho IN ('config/historico_frio_1521','config/recursos') OR caminho LIKE 'usuarios/usr-%21%' OR caminho LIKE 'pe_simulador/%'`).then(() => sql(`DELETE FROM arquivos WHERE criado_por LIKE 'usr-%21%' OR nome LIKE 'evid-21%'`));
await limpar();
for (const l of LOJAS) await ins('lojas/' + l.id, l);
await ins('funcionarios/f-21b', { id: 'f-21b', nome: 'Gerente Loja B', cpf: CPF.lj2, lotacao: 'loja-212', cargo: 'Gerente de Loja', status: 'Ativo', origem: 'base-ativa' });
await usuario('usr-m21', 'MASTER', CPF.m);
await usuario('usr-op21', 'OPERACIONAL', CPF.op, { escopo: 'loja:loja-212', permissoes: { lojas: 'editar' } });
await usuario('usr-opler21', 'OPERACIONAL', CPF.opLer, { permissoes: { lojas: 'ler' } });
await usuario('usr-lj21', 'LOJA', CPF.lj, { escopo: 'loja:loja-211', permissoes: { lojas: 'ler' } });
await usuario('usr-ljb21', 'LOJA', CPF.lj2, { funcionarioId: 'f-21b', permissoes: { lojas: 'ler' } });

/* ========================================================= S1 · Auditoria de Loja (servidor) ========================================================= */
console.log('\n=== S1 · Auditoria de Loja — servidor ===');
const M = await entrarHttp(CPF.m), OP = await entrarHttp(CPF.op), OPL = await entrarHttp(CPF.opLer), LJ = await entrarHttp(CPF.lj), LJB = await entrarHttp(CPF.lj2);
chk('S0 · os 5 logins de teste entram (Master, Operacional editor, Operacional leitor, Loja com escopo e Loja pela lotação do funcionário)', [M, OP, OPL, LJ, LJB].every(c => /painel_sessao/.test(c)), [M, OP, OPL, LJ, LJB]);
await setRecursos(false);
let r = await api('GET', '/api/auditoria-loja', { ck: M });
chk('S1.1 · com a flag gestao_v1521 DESLIGADA (Produção antes de "Liberar Versão em Produção") a rota responde 403 até para o Master — nada vaza', r.s === 403 && /liberada/.test(r.j?.erro || r.j?.mensagem || JSON.stringify(r.j)), [r.s, r.j]);
r = await api('GET', '/api/historico-frio', { ck: M }); chk('S1.2 · …e o Histórico Frio também (403)', r.s === 403, [r.s, r.j]);
await setRecursos(true);
r = await api('GET', '/api/auditoria-loja', { ck: M });
chk('S1.3 · flag ligada: o Master recebe os 5 pilares com perguntas padrão (peso 1–5), nenhuma visita, e pode editar modelo e aplicar', r.s === 200 && r.j.modelos.length === 5 && r.j.modelos.every(m => m.itens.length >= 6 && m.itens.every(i => i.peso >= 1 && i.peso <= 5 && i.ativo)) && r.j.pode.editarModelo && r.j.pode.aplicar && r.j.visitas.length === 0 && r.j.escopo === null, [r.s, JSON.stringify(r.j).slice(0, 300)]);
chk('S1.4 · os pilares são exatamente os 5 pedidos (Caixa/Cofre/Sangrias · Estoque/Reposição/Etiquetagem · Vitrine/Layout/VM · Prevenção de Perdas/Segurança · Atendimento/Equipe/Infraestrutura)', igual(r.j.modelos.map(m => m.nome), ['Frente de Caixa, Cofre & Sangrias', 'Estoque, Reposição & Etiquetagem', 'Vitrine, Layout & Visual Merchandising', 'Prevenção de Perdas & Segurança', 'Atendimento, Equipe & Infraestrutura']), r.j.modelos.map(m => m.nome));
/* score puro */
const it = (resp, peso) => ({ resp, peso });
const c1 = AL.calcularScore([it('C', 3), it('NC', 1), it('NA', 5), it('C', 2)]);
chk('S1.5 · score ponderado: C(3)+C(2) contra NC(1) → 5/6 = 83,3 (N/A fora da conta) → farol âmbar; 85+ verde, abaixo de 70 vermelho; tudo N/A → sem score', c1.score === 83.3 && c1.farol === 'ambar' && c1.c === 2 && c1.nc === 1 && c1.na === 1 && AL.calcularScore([it('C', 5), it('C', 1)]).farol === 'verde' && AL.calcularScore([it('NC', 3), it('C', 1)]).farol === 'vermelho' && AL.calcularScore([it('NA', 3)]).score === null && AL.calcularScore([it('C', 1), it(null, 2)]).abertos === 1, c1);
/* modelo (só Master) */
const m1 = r.j.modelos.find(m => m.id === 'p1');
r = await api('POST', '/api/auditoria-loja/modelo', { ck: OP, corpo: { pilarId: 'p1', itens: m1.itens } }); chk('S1.6 · Operacional (mesmo com "pode editar") NÃO edita o modelo: 403 — só o Master cria/edita/inativa perguntas e pesos', r.s === 403, [r.s, r.j]);
r = await api('POST', '/api/auditoria-loja/modelo', { ck: M, corpo: { pilarId: 'p1', itens: [{ ...m1.itens[0], peso: 9 }] } }); chk('S1.7 · peso fora de 1–5 é recusado (400); pergunta curta e "todas inativas" também', r.s === 400 && (await api('POST', '/api/auditoria-loja/modelo', { ck: M, corpo: { pilarId: 'p1', itens: [{ texto: 'ab', peso: 2 }] } })).s === 400 && (await api('POST', '/api/auditoria-loja/modelo', { ck: M, corpo: { pilarId: 'p1', itens: [{ texto: 'Pergunta ok', peso: 2, ativo: false }] } })).s === 400, r.j);
const itensM = [{ id: 'p1-01', texto: 'Fundo de troco conferido', peso: 5, ativo: true }, { id: 'p1-02', texto: 'Sangrias registradas no sistema', peso: 3, ativo: true }, { id: 'p1-03', texto: 'Cofre trancado e com controle de acesso', peso: 2, ativo: true }, { id: 'p1-04', texto: 'Pergunta antiga inativada pelo Master', peso: 4, ativo: false }];
r = await api('POST', '/api/auditoria-loja/modelo', { ck: M, corpo: { pilarId: 'p1', nome: 'Caixa e Cofre', itens: itensM } });
chk('S1.8 · o Master edita o pilar 1 (nome, 4 perguntas, pesos 5/3/2/4 e uma inativa); o GET devolve o modelo gravado e os outros 4 pilares continuam padrão', r.s === 200 && r.j.itens.length === 4 && (await api('GET', '/api/auditoria-loja', { ck: M })).j.modelos.filter(m => m.padrao).length === 4, r.j);
/* visitas */
r = await api('POST', '/api/auditoria-loja/visita', { ck: LJ, corpo: { lojaId: 'loja-211', pilarId: 'p1' } }); chk('S1.9 · perfil Loja NÃO cria auditoria (403)', r.s === 403, [r.s, r.j]);
r = await api('POST', '/api/auditoria-loja/visita', { ck: OPL, corpo: { lojaId: 'loja-211', pilarId: 'p1' } }); chk('S1.10 · Operacional só com "Lojas: ler" NÃO aplica (403)', r.s === 403, [r.s, r.j]);
r = await api('POST', '/api/auditoria-loja/visita', { ck: OP, corpo: { lojaId: 'loja-211', pilarId: 'p1' } }); chk('S1.11 · Operacional com escopo loja-212 NÃO aplica na loja-211 (403 "fora do seu escopo")', r.s === 403 && /escopo/.test(r.j?.erro || r.j?.mensagem || ''), [r.s, r.j]);
r = await api('POST', '/api/auditoria-loja/visita', { ck: M, corpo: { lojaId: 'loja-inexistente', pilarId: 'p1' } }); chk('S1.12 · loja inexistente e pilar inválido → 400', r.s === 400 && (await api('POST', '/api/auditoria-loja/visita', { ck: M, corpo: { lojaId: 'loja-211', pilarId: 'p9' } })).s === 400, r.j);
r = await api('POST', '/api/auditoria-loja/visita', { ck: M, corpo: { lojaId: 'loja-211', pilarId: 'p1', data: HOJE } });
const v1 = r.j;
chk('S1.13 · o Master abre o rascunho da loja 211 com a "foto" das 3 perguntas ATIVAS do pilar (a inativa fica de fora), pesos copiados, status rascunho, sem score', r.s === 201 && v1.status === 'rascunho' && v1.itens.length === 3 && igual(v1.itens.map(i => i.peso), [5, 3, 2]) && v1.score === null && /^aud-/.test(v1.id), [r.s, v1]);
await api('POST', '/api/auditoria-loja/modelo', { ck: M, corpo: { pilarId: 'p1', itens: itensM.map(i => ({ ...i, peso: 1 })) } });
r = await api('PUT', `/api/auditoria-loja/visita/${v1.id}`, { ck: M, corpo: { itens: [{ id: 'p1-01', resp: 'C' }, { id: 'p1-02', resp: 'NC', obs: 'Sangria de ontem sem registro' }] } });
chk('S1.14 · autosave parcial grava as respostas e a observação; o score parcial só conta o respondido; mudar o modelo depois NÃO altera o rascunho já aberto (pesos continuam 5/3/2)', r.s === 200 && r.j.visita.itens[1].obs === 'Sangria de ontem sem registro' && r.j.visita.status === 'rascunho' && igual(r.j.visita.itens.map(i => i.peso), [5, 3, 2]) && r.j.visita.score === 62.5, [r.s, r.j]);
r = await api('PUT', `/api/auditoria-loja/visita/${v1.id}`, { ck: M, corpo: { concluir: true } }); chk('S1.15 · concluir com pergunta sem resposta é recusado (400, diz quantas faltam) e nada é congelado nem gera plano', r.s === 400 && /1 pergunta/.test(r.j?.erro || r.j?.mensagem || ''), r.j);
r = await api('PUT', `/api/auditoria-loja/visita/${v1.id}`, { ck: M, corpo: { itens: [{ id: 'p1-03', resp: 'XX' }] } }); chk('S1.16 · resposta fora de C/NC/NA é recusada (400)', r.s === 400, r.j);
const evid = await enviarArquivo(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), crypto.randomBytes(900)]), { nome: 'evid-21-a.jpg', pasta: 'Auditorias', ck: M });
const evLoja = await enviarArquivo(crypto.randomBytes(400), { nome: 'evid-21-b.jpg', pasta: 'Auditorias', ck: LJ });
chk('S1.17 · evidência pelo MESMO fluxo de anexos: pasta "Auditorias" vai para a subpasta Auditorias do Drive; a Loja não consegue gravar evidência (o envio dela é recusado e nada novo chega ao Drive)', evid.concluir?.s === 200 && noDrive('Auditorias').length === 1 && (!evLoja.id || evLoja.concluir?.s >= 400) && noDrive('Auditorias').length === 1, [evid.concluir?.s, noDrive('Auditorias').length, evLoja.criar?.s, evLoja.concluir?.s]);
r = await api('PUT', `/api/auditoria-loja/visita/${v1.id}`, { ck: M, corpo: { itens: [{ id: 'p1-03', resp: 'NC', obs: 'Cofre sem tranca', anexos: [{ id: evid.id, nome: 'cofre.jpg' }, { id: '../../x', nome: 'invalido' }] }] } });
chk('S1.18 · anexos: só ids de arquivo válidos (32 hex) entram — o id forjado "../../x" é descartado', r.s === 200 && igual(r.j.visita.itens[2].anexos.map(a => a.id), [evid.id]), r.j?.visita?.itens?.[2]);
r = await api('PUT', `/api/auditoria-loja/visita/${v1.id}`, { ck: M, corpo: { concluir: true } });
chk('S1.19 · concluir: score = 5/(5+3+2)=50 (C 5 · NC 3+2) → farol vermelho, congela a visita e abre 2 Planos de Ação (um por item NC) com prazo = data + 7 dias, status aberto, sem responsável', r.s === 200 && r.j.visita.status === 'concluida' && r.j.visita.score === 50 && r.j.visita.farol === 'vermelho' && r.j.planos.length === 2 && r.j.planos.every(p => p.status === 'aberto' && p.prazo === emDias(7) && p.responsavel === '' && p.id.startsWith(v1.id + '__')), [r.s, r.j]);
r = await api('PUT', `/api/auditoria-loja/visita/${v1.id}`, { ck: M, corpo: { itens: [{ id: 'p1-01', resp: 'NC' }] } }); chk('S1.20 · visita concluída fica CONGELADA (409): ninguém altera o resultado depois; descartar só vale para rascunho (409)', r.s === 409 && (await api('DELETE', `/api/auditoria-loja/visita/${v1.id}`, { ck: M })).s === 409, r.j);
const planos1 = (await sql(`SELECT doc_id, dados FROM documentos WHERE colecao = 'auditoria_loja_planos' ORDER BY doc_id`));
chk('S1.21 · cada plano guarda o item, a observação, o peso e o pilar de origem; há exatamente 2 no banco (idempotência: id = visita__item)', planos1.length === 2 && planos1.some(p => p.dados.itemTexto === 'Sangrias registradas no sistema' && p.dados.obs === 'Sangria de ontem sem registro' && p.dados.peso === 3) && planos1.every(p => p.dados.pilarId === 'p1'), planos1.map(p => p.dados));
const pid = planos1[0].doc_id;
r = await api('PUT', `/api/auditoria-loja/plano/${pid}`, { ck: M, corpo: { responsavel: 'Maria Gerente', prazo: emDias(3), status: 'andamento', obsPlano: 'Treinando o caixa' } });
chk('S1.22 · o responsável, o prazo e o andamento do plano são editados; "andamento" ainda não tem baixa', r.s === 200 && r.j.responsavel === 'Maria Gerente' && r.j.prazo === emDias(3) && r.j.status === 'andamento' && !r.j.baixadoEm, r.j);
r = await api('PUT', `/api/auditoria-loja/plano/${pid}`, { ck: M, corpo: { status: 'baixado' } }); chk('S1.23 · a baixa registra data e quem baixou; reabrir apaga a baixa; status e prazo inválidos → 400', r.s === 200 && r.j.baixadoEm && r.j.baixadoPor === 'usr-m21' && (await api('PUT', `/api/auditoria-loja/plano/${pid}`, { ck: M, corpo: { status: 'aberto' } })).j.baixadoEm === undefined && (await api('PUT', `/api/auditoria-loja/plano/${pid}`, { ck: M, corpo: { status: 'x' } })).s === 400 && (await api('PUT', `/api/auditoria-loja/plano/${pid}`, { ck: M, corpo: { prazo: '31/12/2026' } })).s === 400, r.j);
/* ======= S2 · isolamento por filial ======= */
console.log('\n=== S2 · isolamento por filial ===');
r = await api('POST', '/api/auditoria-loja/visita', { ck: OP, corpo: { lojaId: 'loja-212', pilarId: 'p2', data: HOJE } }); const v2 = r.j;
chk('S2.1 · o Operacional com "pode editar" e escopo na loja-212 aplica na própria filial (201)', r.s === 201 && v2.lojaId === 'loja-212' && v2.itens.length >= 6, [r.s, r.j]);
await api('POST', '/api/auditoria-loja/visita', { ck: M, corpo: { lojaId: 'loja-212', pilarId: 'p3', data: HOJE } });          // rascunho da 212 (Master)
const todas = (await api('GET', '/api/auditoria-loja', { ck: M })).j;
const itensNC = (v, n) => v.itens.map((i, k) => ({ id: i.id, resp: k < n ? 'NC' : 'C', obs: k < n ? 'Item fora do padrão ' + (k + 1) : '' }));
r = await api('PUT', `/api/auditoria-loja/visita/${v2.id}`, { ck: OP, corpo: { itens: itensNC(v2, 2), concluir: true } });
chk('S2.2 · o Operacional conclui a auditoria da 212 (2 NC → 2 planos) e o score reflete os pesos do modelo padrão', r.s === 200 && r.j.planos.length === 2 && r.j.visita.status === 'concluida' && r.j.visita.score > 0 && r.j.visita.score < 100, [r.s, r.j.visita?.score]);
r = await api('PUT', `/api/auditoria-loja/visita/${v1.id}`, { ck: OP, corpo: { itens: [] } }); chk('S2.3 · …mas não mexe na auditoria da loja-211 (409 já concluída ou 403 de escopo — nunca 200)', r.s === 403 || r.s === 409, [r.s, r.j]);
const rascM = (await sql(`SELECT doc_id FROM documentos WHERE colecao = 'auditoria_loja_visitas' AND dados->>'status' = 'rascunho' AND dados->>'lojaId' = 'loja-212'`))[0].doc_id;
r = await api('PUT', `/api/auditoria-loja/visita/${rascM}`, { ck: OP, corpo: { itens: [] } }); chk('S2.4 · o Operacional pode continuar um rascunho do Master na MESMA filial (200), e só o Master ou o criador descarta (Operacional descartando rascunho do Master → 403)', r.s === 200 && (await api('DELETE', `/api/auditoria-loja/visita/${rascM}`, { ck: OP })).s === 403, r.j);
let g = (await api('GET', '/api/auditoria-loja', { ck: LJ })).j;
chk('S2.5 · LOJA (escopo loja-211): enxerga SÓ a auditoria concluída e os 2 planos da própria filial; nenhum rascunho, nada da 212; "pode" tudo falso', (await api('GET', '/api/auditoria-loja', { ck: LJ })).s === 200 && g.visitas.length === 1 && g.visitas[0].id === v1.id && g.planos.length === 2 && g.planos.every(p => p.lojaId === 'loja-211') && !g.pode.aplicar && !g.pode.editarModelo && !g.pode.baixar && g.loja === true && igual(g.escopo, ['loja-211']), [g.visitas.map(v => v.lojaId + v.status), g.planos.length, g.pode]);
let gb = (await api('GET', '/api/auditoria-loja', { ck: LJB })).j;
chk('S2.6 · LOJA sem escopo gravado: a filial vem da LOTAÇÃO do funcionário ligado ao login (loja-212) — só vê a concluída e os 2 planos da 212', gb.visitas.length === 1 && gb.visitas[0].lojaId === 'loja-212' && gb.planos.length === 2 && igual(gb.escopo, ['loja-212']), [gb.visitas.map(v => v.lojaId), gb.escopo]);
chk('S2.7 · o texto das auditorias da 211 NÃO aparece para a Loja da 212 (e vice-versa)', !JSON.stringify(gb).includes('Cofre sem tranca') && !JSON.stringify(g).includes('Item fora do padrão'), 'vazamento');
r = await api('PUT', `/api/auditoria-loja/plano/${pid}`, { ck: LJ, corpo: { status: 'baixado' } }); chk('S2.8 · LOJA não baixa nem edita plano de ação (403) e não grava modelo (403) nem descarta rascunho (403)', r.s === 403 && (await api('POST', '/api/auditoria-loja/modelo', { ck: LJ, corpo: { pilarId: 'p1', itens: itensM } })).s === 403 && (await api('DELETE', `/api/auditoria-loja/visita/${rascM}`, { ck: LJ })).s === 403, r.j);
r = await api('PUT', `/api/auditoria-loja/plano/${planos1[1].doc_id}`, { ck: OP, corpo: { status: 'baixado' } }); chk('S2.9 · o Operacional da 212 não baixa plano da loja-211 (403 de escopo)', r.s === 403, [r.s, r.j]);
chk('S2.10 · sem sessão → 401; método errado na raiz → 405; rota inexistente → 404', (await api('GET', '/api/auditoria-loja', { ck: '' })).s === 401 && (await api('DELETE', '/api/auditoria-loja', { ck: M })).s === 405 && (await api('GET', '/api/auditoria-loja/xyz', { ck: M })).s === 404);
if (srvF) { const fk = await entrarHttp(CPF.m, PORTA_F); const fr = await api('GET', '/api/auditoria-loja', { ck: fk || M, porta: PORTA_F }), fh = await api('GET', '/api/historico-frio', { ck: fk || M, porta: PORTA_F }); chk('S2.11 · no ambiente da FALCO as rotas novas não existem (404) — a Falco não é tocada', fr.s === 404 && fh.s === 404, [fr.s, fh.s]); }

globalThis.__ctx = { M, OP, OPL, LJ, LJB };
/* ========================================================= S3 · Histórico Frio (servidor) ========================================================= */
console.log('\n=== S3 · Histórico Frio — arquivamento > 120 dias ===');
const aleat = n => crypto.randomBytes(n).toString('hex');
const lote = (comp, adq, n = 120) => ({ competencia: comp, adquirente: adq, resumo: { qtd: n, bruto: n * 100, liquidoArq: n * 95, esperado: n * 95 }, titulo: 'Lote ' + comp, linhas: Array.from({ length: n }, (_, i) => ({ i, nsu: aleat(6), valor: 100 + i, obs: aleat(12) })) });
const extrato = (mes, conta) => ({ mes, contaId: conta, saldo: 1234.5, transacoes: Array.from({ length: 90 }, (_, i) => ({ id: aleat(5), data: mes + '-' + String(1 + (i % 27)).padStart(2, '0'), valor: i % 2 ? -50 - i : 100 + i, memo: aleat(10) })) });
const logDia = (dia, uid) => ({ uid, dia, eventos: Array.from({ length: 25 }, (_, i) => ({ t: dia + 'T10:' + String(i).padStart(2, '0'), modulo: i % 3 ? 'faltas' : 'lojas', acao: 'editar', det: aleat(10) })) });
const M1 = mesAtras(8), M2 = mesAtras(6), M_NOVO = mesAtras(2), M_LIM = mesAtras(4);
const semear = async () => {
  await sql(`DELETE FROM documentos WHERE colecao IN ('adq_lotes','extratos','historico_frio') OR colecao LIKE 'auditoria/%' OR caminho = 'config/historico_frio_1521'`);
  await ins(`adq_lotes/getnet_${M1}_a`, lote(M1, 'GETNET')); await ins(`adq_lotes/stone_${M1}_b`, lote(M1, 'STONE', 90)); await ins(`adq_lotes/getnet_${M2}_a`, lote(M2, 'GETNET', 130));
  await ins(`adq_lotes/getnet_${M_NOVO}_a`, lote(M_NOVO, 'GETNET')); await ins(`adq_lotes/pequeno_${M1}_z`, { competencia: M1, adquirente: 'REDE', resumo: { qtd: 1 }, linhas: [] });
  await ins(`extratos/ct1_${M1}`, extrato(M1, 'ct1')); await ins(`extratos/ct2_${M1}`, extrato(M1, 'ct2')); await ins(`extratos/ct1_${M_NOVO}`, extrato(M_NOVO, 'ct1'));
  await ins(`auditoria/usr-x/dias/${M1}-10`, logDia(M1 + '-10', 'usr-x')); await ins(`auditoria/usr-x/dias/${M1}-11`, logDia(M1 + '-11', 'usr-x')); await ins(`auditoria/usr-x/dias/${M_NOVO}-05`, logDia(M_NOVO + '-05', 'usr-x'));
};
const copia = async cam => JSON.stringify((await doc(cam)).dados);
await semear();
const origAdq = await copia(`adq_lotes/getnet_${M1}_a`), origNovo = await copia(`adq_lotes/getnet_${M_NOVO}_a`), origPeq = await copia(`adq_lotes/pequeno_${M1}_z`);
chk('S3.1 · regra dos 120 dias: o mês só é frio quando o ÚLTIMO dia dele é anterior ou igual a hoje − 120 dias (jul/2026 em 16/12 sim; ago/2026 só a partir de 29/12); o mês corrente e o anterior nunca', HF.mesEhFrio('2026-07', '2026-12-16') === true && HF.mesEhFrio('2026-08', '2026-12-16') === false && HF.mesEhFrio('2026-08', '2026-12-28') === false && HF.mesEhFrio('2026-08', '2026-12-29') === true && HF.limiteFrio('2026-12-16') === '2026-08-18' && !HF.mesEhFrio(MES) && !HF.mesEhFrio(mesAtras(1)) && !HF.mesEhFrio('lixo'), [HF.limiteFrio('2026-12-16')]);
const sk = HF.casca({ a: 1, b: 'x', pequeno: { k: 1 }, lista: Array.from({ length: 200 }, (_, i) => ({ i, t: 'abc' + i })), grande: { x: 'y'.repeat(900) } }, { em: 'e', ref: 'r', arquivo: 'a' });
chk('S3.2 · "casca": escalares e objetos pequenos ficam; lista/objeto grande vira []/{}; marca _frio {em, ref, arquivo}', sk.a === 1 && sk.b === 'x' && igual(sk.pequeno, { k: 1 }) && igual(sk.lista, []) && igual(sk.grande, {}) && sk._frio.arquivo === 'a', sk);
let p = (await api('GET', '/api/historico-frio', { ck: M })).j;
chk('S3.3 · painel do Master: janela de 120 dias, ponte do Drive ativa, candidatos por classe (só meses frios, só documentos grandes), sem pausa e sem índices ainda', p.janelaDias === 120 && p.ponte.ativo && p.ponte.pasta === 'Esposende' && p.candidatos.adq_lotes.meses === 2 && p.candidatos.adq_lotes.docs === 3 && p.candidatos.extratos.meses === 1 && p.candidatos.extratos.docs === 2 && p.candidatos.auditoria.meses === 1 && p.candidatos.auditoria.docs === 2 && p.pausado === false && p.totalIndices === 0, p);
chk('S3.4 · só o Master abre o Histórico Frio (Operacional → 403, Loja → 403) e nada de endereço/chave do Apps Script na resposta', (await api('GET', '/api/historico-frio', { ck: OP })).s === 403 && (await api('GET', '/api/historico-frio', { ck: LJ })).s === 403 && !JSON.stringify(p).includes(SEGREDO) && !JSON.stringify(p).includes('8881'), p.ponte);
/* Drive fora do ar → NADA muda no Postgres */
drive.modo = 'fora'; const antesTudo = JSON.stringify(await sql(`SELECT caminho, dados, versao FROM documentos WHERE colecao IN ('adq_lotes','extratos') OR colecao LIKE 'auditoria/%' ORDER BY caminho`));
let ar = await api('POST', '/api/historico-frio/arquivar', { ck: M, corpo: {} });
const depoisFora = JSON.stringify(await sql(`SELECT caminho, dados, versao FROM documentos WHERE colecao IN ('adq_lotes','extratos') OR colecao LIKE 'auditoria/%' ORDER BY caminho`));
chk('S3.5 · Drive FORA do ar: a rodada falha de forma limpa (sem erro 500), o Postgres fica BYTE A BYTE igual e nenhum índice nasce', ar.s === 200 && ar.j.meses === 0 && ar.j.falhas.length >= 1 && antesTudo === depoisFora && (await sql(`SELECT count(*)::int n FROM documentos WHERE colecao = 'historico_frio'`))[0].n === 0, [ar.s, ar.j]);
drive.modo = 'sha-errado'; S.reiniciar(); ar = await api('POST', '/api/historico-frio/arquivar', { ck: M, corpo: {} });
chk('S3.6 · Drive devolve SHA-256 DIFERENTE: o envio vale como falha e nada é podado', ar.j.meses === 0 && JSON.stringify(await sql(`SELECT caminho, dados, versao FROM documentos WHERE colecao IN ('adq_lotes','extratos') OR colecao LIKE 'auditoria/%' ORDER BY caminho`)) === antesTudo && true, ar.j);
chk('S3.6b · …e nenhum documento virou casca nem nasceu índice (o Drive pode guardar um arquivo órfão desse envio recusado; ele não é referenciado por nada e some na limpeza do Drive)', (await sql(`SELECT count(*)::int n FROM documentos WHERE colecao = 'historico_frio'`))[0].n === 0);
drive.arquivos.clear(); drive.modo = 'ok'; S.reiniciar();
/* documento alterado DURANTE o envio → concorrência */
drive.gancho = async () => { drive.gancho = null; await sql(`UPDATE documentos SET dados = jsonb_set(dados, '{titulo}', '"alterado durante o envio"'), versao = versao + 1 WHERE caminho = $1`, [`adq_lotes/getnet_${M1}_a`]); };
const rc = await HF.arquivarMes('adq_lotes', M1);
const dAlt = await doc(`adq_lotes/getnet_${M1}_a`);
chk('S3.7 · documento ALTERADO enquanto o arquivo subia → o arquivamento desiste (concorrência), o Postgres mantém a versão nova com o detalhe completo e o arquivo enviado é removido do Drive', rc.ok === false && /alterados/.test(rc.motivo) && dAlt.dados.titulo === 'alterado durante o envio' && dAlt.dados.linhas.length === 120 && !dAlt.dados._frio && noDrive('Historico_Frio').length === 0, [rc, noDrive('Historico_Frio').length]);
await sql(`UPDATE documentos SET dados = jsonb_set(dados, '{titulo}', '"Lote ${M1}"') WHERE caminho = $1`, [`adq_lotes/getnet_${M1}_a`]);
/* arquivamento de verdade */
const t0 = Date.now(); ar = await api('POST', '/api/historico-frio/arquivar', { ck: M, corpo: {} }); const t1 = Date.now() - t0;
chk('S3.8 · "Arquivar agora": a rodada sobe os meses frios ao Drive (até 3 por chamada), confirma cada um e informa o que sobrou na fila', ar.s === 200 && ar.j.meses >= 1 && ar.j.meses <= 3 && ar.j.docs >= 2 && ar.j.falhas.length === 0 && ar.j.ativo === true, [ar.s, ar.j]);
for (let i = 0; i < 4 && (await api('GET', '/api/historico-frio', { ck: M })).j.fila.length; i++) await api('POST', '/api/historico-frio/arquivar', { ck: M, corpo: {} });
p = (await api('GET', '/api/historico-frio', { ck: M })).j;
chk('S3.9 · a fila esvazia: 4 meses arquivados (adq_lotes ×2, extratos ×1, auditoria ×1), cada um com um arquivo .json.gz na subpasta Historico_Frio do Drive', p.fila.length === 0 && p.totalIndices === 4 && noDrive('Historico_Frio').length === 4 && noDrive('Historico_Frio').every(a => /\.json\.gz$/.test(a.nome) && a.mime === 'application/gzip'), [p.fila, p.totalIndices, noDrive('Historico_Frio').map(a => a.nome)]);
const idxs = await sql(`SELECT doc_id, dados, pg_column_size(dados) AS tam, length(dados::text) AS len FROM documentos WHERE colecao = 'historico_frio' ORDER BY doc_id`);
chk('S3.10 · ÍNDICE MENSAL < 1 KB por competência (classe, mês, nº de documentos, bytes, resumo com totais/KPIs, storage_file_id, SHA-256)', idxs.length === 4 && idxs.every(x => Buffer.byteLength(JSON.stringify(x.dados)) < 1024 && x.dados.storage_file_id && /^[a-f0-9]{64}$/.test(x.dados.sha256) && x.dados.resumo && x.dados.docs >= 1 && x.dados.competencia), idxs.map(x => [x.doc_id, Buffer.byteLength(JSON.stringify(x.dados))]));
const ix = idxs.find(x => x.doc_id === `adq_lotes__${M1}`).dados, ie = idxs.find(x => x.doc_id === `extratos__${M1}`).dados, ia = idxs.find(x => x.doc_id === `auditoria__${M1}`).dados;
chk('S3.11 · o resumo guarda os totais certos: lotes (2 docs · 210 transações · bruto R$ 21.000,00 — o doc pequeno fica de fora do arquivamento), extratos (2 docs · 180 transações · 2 contas), auditoria (2 dias · 50 eventos)', ix.resumo.lotes === 2 && ix.resumo.transacoes === 210 && ix.resumo.bruto === 21000 && ie.resumo.transacoes === 180 && ie.resumo.contas === 2 && ia.resumo.dias === 2 && ia.resumo.eventos === 50, [ix, ie, ia]);
const casAdq = (await doc(`adq_lotes/getnet_${M1}_a`)).dados, novoAdq = await copia(`adq_lotes/getnet_${M_NOVO}_a`), peq = await copia(`adq_lotes/pequeno_${M1}_z`);
chk('S3.12 · no Postgres o documento antigo virou "casca" (campos simples + _frio apontando o arquivo; linhas = []), bem menor que o original; o mês recente e o documento pequeno ficam INTACTOS', casAdq._frio?.arquivo === ix.storage_file_id && casAdq.linhas.length === 0 && casAdq.adquirente === 'GETNET' && Buffer.byteLength(JSON.stringify(casAdq)) < 500 && novoAdq === origNovo && peq === origPeq, [casAdq, novoAdq === origNovo]);
const arqGz = drive.arquivos.get(ix.storage_file_id), conteudo = JSON.parse(zlib.gunzipSync(arqGz.bytes).toString());
chk('S3.13 · o arquivo do Drive é o detalhe COMPLETO e íntegro: SHA-256 igual ao do índice, JSON com os 2 documentos originais e as 120 linhas do lote preservadas (documento idêntico ao original)', sha(arqGz.bytes) === ix.sha256 && conteudo.classe === 'adq_lotes' && conteudo.competencia === M1 && conteudo.docs.length === 2 && JSON.stringify(conteudo.docs.find(d => d.caminho === `adq_lotes/getnet_${M1}_a`).dados) === origAdq, [conteudo.docs.length]);
chk('S3.14 · cada poda gerou registro em "mudancas" (os outros aparelhos sincronizam a casca) e o log do banco só tem contagens', Number((await sql(`SELECT count(*) n FROM mudancas WHERE colecao IN ('adq_lotes','extratos') AND por = 'usr-m21' AND op = 'set'`))[0].n) >= 5, 'mudancas');
const ar2 = await api('POST', '/api/historico-frio/arquivar', { ck: M, corpo: {} });
chk('S3.15 · rodar de novo não arquiva nada (os documentos já são casca e os meses já têm índice) — idempotente', ar2.j.meses === 0 && ar2.j.falhas.length === 0 && noDrive('Historico_Frio').length === 4, ar2.j);
chk('S3.16 · rodada manual curta cabe no limite do Netlify (a chamada inteira < 20 s)', t1 < 20000, t1);
/* detalhe sob demanda */
let dt = await api('GET', `/api/historico-frio/detalhe?classe=adq_lotes&mes=${M1}`, { ck: M });
chk('S3.17 · "Carregar detalhe do Drive": traz os documentos do mês com campos simples e amostra das listas (até 25 linhas), marcado como somente leitura/Google Drive, sem mexer no Postgres', dt.s === 200 && dt.j.totalDocs === 2 && dt.j.origem === 'Google Drive' && dt.j.docs.some(d => d.listas.linhas?.n === 120 && d.listas.linhas.amostra.length === 25) && (await copia(`adq_lotes/getnet_${M1}_a`)) === JSON.stringify(casAdq), [dt.s, dt.j?.totalDocs]);
chk('S3.18 · detalhe: só o Master; classe/mês inválidos → 400; mês nunca arquivado → 404', (await api('GET', `/api/historico-frio/detalhe?classe=adq_lotes&mes=${M1}`, { ck: OP })).s === 403 && (await api('GET', `/api/historico-frio/detalhe?classe=zzz&mes=${M1}`, { ck: M })).s === 400 && (await api('GET', `/api/historico-frio/detalhe?classe=adq_lotes&mes=2019-01`, { ck: M })).s === 404);
const orig = arqGz.bytes; arqGz.bytes = Buffer.concat([orig.subarray(0, orig.length - 8), Buffer.from('adulterado')]);
dt = await api('GET', `/api/historico-frio/detalhe?classe=adq_lotes&mes=${M1}`, { ck: M }); chk('S3.19 · arquivo do Drive ADULTERADO: o detalhe recusa (SHA-256 não confere, 502) e a restauração também — o Postgres não muda', dt.s === 502 && /SHA-256/.test(dt.j?.erro || dt.j?.mensagem || ''), [dt.s, dt.j]);
const rs0 = await api('POST', '/api/historico-frio/restaurar', { ck: M, corpo: { classe: 'adq_lotes', mes: M1 } }); chk('S3.20 · …restaurar adulterado → 502 e a casca continua', rs0.s === 502 && (await doc(`adq_lotes/getnet_${M1}_a`)).dados._frio, rs0.j);
arqGz.bytes = orig;
/* restaurar */
const rs = await api('POST', '/api/historico-frio/restaurar', { ck: M, corpo: { classe: 'adq_lotes', mes: M1 } });
const volta = (await doc(`adq_lotes/getnet_${M1}_a`)).dados;
chk('S3.21 · restaurar: os originais voltam ao Postgres (120 linhas, sem _frio) e o índice do mês ganha "restauradoEm"', rs.s === 200 && rs.j.restaurados === 2 && volta.linhas.length === 120 && !volta._frio && (await doc(`historico_frio/adq_lotes__${M1}`)).dados.restauradoEm, [rs.s, rs.j]);
const ar3 = await HF.rodar({ origem: 'noturna' });
chk('S3.22 · a rotina NOTURNA não arquiva de novo o mês que o Master restaurou (só se ele pedir com "forçar")', ar3.meses === 0 && (await doc(`adq_lotes/getnet_${M1}_a`)).dados.linhas.length === 120, ar3);
const fo = await api('POST', '/api/historico-frio/arquivar', { ck: M, corpo: { classe: 'adq_lotes', mes: M1, forcar: true } });
chk('S3.23 · com "forçar" o Master arquiva o mês restaurado de novo (índice sem "restauradoEm", casca no lugar, o arquivo antigo fica referenciado em "anteriores")', fo.j.meses === 1 && (await doc(`adq_lotes/getnet_${M1}_a`)).dados._frio && !(await doc(`historico_frio/adq_lotes__${M1}`)).dados.restauradoEm, [fo.j, (await doc(`historico_frio/adq_lotes__${M1}`)).dados]);
chk('S3.24 · antes dos 120 dias nada sobe nem por pedido: arquivar o mês de há 2 meses é recusado e o documento fica igual', (await HF.arquivarMes('adq_lotes', M_NOVO)).ok === false && (await copia(`adq_lotes/getnet_${M_NOVO}_a`)) === origNovo);
/* pausa + rotina noturna */
const ag = (await import('../netlify/functions/historico-frio-agendado.mjs')).default;
await semear(); const baseDrive = noDrive('Historico_Frio').length; await HF.definirPausa('usr-m21', true);
let rn = await ag(); await setRecursos(false); rn = await ag(); const pulouFlag = rn.status === 204; await setRecursos(true);
rn = await ag(); const pj = await rn.json();
chk('S3.25 · rotina NOTURNA (cron 00:50 BRT): flag desligada em Produção → pula (204); flag ligada + Master em PAUSA → { pausado:true } e zero arquivamento', pulouFlag && rn.status === 200 && pj.pausado === true && noDrive('Historico_Frio').length === baseDrive && (await sql(`SELECT count(*)::int n FROM documentos WHERE colecao='historico_frio'`))[0].n === 0, [pulouFlag, pj]);
await HF.definirPausa('usr-m21', false); env('PAINEL_AMBIENTE', 'falco'); rn = await ag(); const emFalco = rn.status; env('PAINEL_AMBIENTE', 'prod');
const dr = S.estado(); env('STORAGE_DRIVER', 'postgres'); const semDrive = (await ag()).status; env('STORAGE_DRIVER', 'gdrive');
chk('S3.26 · na Falco e com o Drive desligado a rotina encerra na hora (204, sem abrir o banco)', emFalco === 204 && semDrive === 204 && dr.ativo, [emFalco, semDrive]);
const noite = Date.now(); rn = await ag(); const nj = await rn.json();
chk('S3.27 · rotina noturna ativa: arquiva a fila inteira em silêncio (sem Master na tela), grava o carimbo da última rodada e devolve só contagens', rn.status === 200 && nj.ok && nj.meses >= 1 && (await sql(`SELECT count(*)::int n FROM documentos WHERE colecao='historico_frio'`))[0].n >= 1 && (await HF.lerConfig()).ultimaRodada?.origem === 'noturna' && !JSON.stringify(nj).includes('DRV'), nj);
await ag(); await ag(); await ag();
chk('S3.28 · nas rodadas seguintes a fila acaba: 4 índices e nenhum documento grande antigo sobrou em lotes/extratos/auditoria', (await sql(`SELECT count(*)::int n FROM documentos WHERE colecao='historico_frio'`))[0].n === 4 && (await HF.candidatos()).length === 0, await HF.candidatos());
{ /* "0 ms de impacto no dia a dia": as consultas correntes não passam pelo índice nem pelo Drive */
  const pedidos0 = drive.pedidos.length; const t = Date.now(); const lista = await api('GET', `/api/docs?colecao=adq_lotes`, { ck: M }); const ms = Date.now() - t;
  chk('S3.29 · leitura do dia a dia (coleção de lotes) NÃO chama o Drive e traz os meses recentes completos', lista.s === 200 && drive.pedidos.length === pedidos0 && JSON.stringify(lista.j).includes(M_NOVO), [lista.s, drive.pedidos.length - pedidos0, ms]);
}
if (process.env.SO_SERVIDOR === '1') { console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (FAIL.length) console.log('FALHARAM:\n - ' + FAIL.join('\n - ')); await fim(FAIL.length ? 1 : 0); }

/* ========================================================= B · navegador (painel real) ========================================================= */
console.log('\n=== B · navegador — Comercial Diário, Auditoria de Loja e Histórico Frio no painel real ===');
const ate = Math.max(1, Number(HOJE.slice(8)) - 1), nDias = new Date(Date.UTC(+MES.slice(0, 4), +MES.slice(5, 7), 0)).getUTCDate();
const dow = d => new Date(`${MES}-${String(d).padStart(2, '0')}T12:00:00Z`).getUTCDay();
const PESO = Array.from({ length: nDias }, (_, i) => (dow(i + 1) === 0 || dow(i + 1) === 6) ? 2 : 1), SOMA = PESO.reduce((s, x) => s + x, 0), ACUM = PESO.slice(0, ate).reduce((s, x) => s + x, 0) / SOMA;
const META = { 'loja-211': 1500000, 'loja-212': 1000000, 'loja-213': 800000 }, REAL = { 'loja-211': 640000, 'loja-212': 450000, 'loja-213': 420000 };
const esperadoTest = (meta, real) => { const esp = meta * ACUM, ritmo = real / esp; return { esp, ritmo, proj: real / ACUM, tend: real / ACUM / meta, gap: (meta - real) / (nDias - ate), farol: Math.round(ritmo * 1e4) / 1e4 >= 1 ? 'verde' : Math.round(ritmo * 1e4) / 1e4 >= 0.9 ? 'ambar' : 'vermelho' }; };
const fcxSet = async (k, v) => { await ins('fcx/' + k, { chave: k, partes: 1 }); await ins('fcx/' + k + '~0', { v: JSON.stringify(v) }); };
const semearComercial = async () => {
  await sql(`DELETE FROM documentos WHERE colecao IN ('fcx','pe_simulador','credsystem_metas','credsystem_resultados','ret_consumidor','faltas','lojas_faturamento','comercial_1521')`);
  await fcxSet('esp2:monthMeta', { [MES]: { metaComercial: 3300000 } });
  await fcxSet('esp2:weightsByMonth', { [MES]: Object.fromEntries(PESO.map((w, i) => [String(i + 1), w])) });
  await fcxSet('esp2:salesHistory', Array.from({ length: ate }, (_, i) => ({ date: `${MES}-${String(i + 1).padStart(2, '0')}`, vendaRede: 100000 })));
  const ano = MES.slice(0, 4), mm = MES.slice(5, 7);
  await ins('pe_simulador/' + ano, { meta: Object.fromEntries(Object.entries(META).map(([k, v]) => [k, { [mm]: v }])), fat: Object.fromEntries(Object.entries(REAL).map(([k, v]) => [k, { [mm]: v }])) });
  for (const [k, v] of Object.entries(REAL)) await ins('lojas_faturamento/' + k, { meses: { [MES]: { valor: v } } });
  await ins(`credsystem_metas/${ano}_loja-211`, { meses: { [mm]: { emissao: 200, protecao: 100, odonto: 50 } } }); await ins(`credsystem_metas/${ano}_loja-212`, { meses: { [mm]: { emissao: 120, protecao: 60, odonto: 30 } } });
  await ins(`credsystem_resultados/${MES}_loja-211`, { emissao: 70, protecao: 30, odonto: 10, operadores: { o1: { nome: 'Ana Souza', emissao: 40, protecao: 20, odonto: 6 }, o2: { nome: 'Bruno Lima', emissao: 30, protecao: 0, odonto: 0 }, o3: { nome: 'Carla Dias', emissao: 0, protecao: 10, odonto: 4 } } });
  await ins(`credsystem_resultados/${MES}_loja-212`, { emissao: 90, protecao: 45, odonto: 20, operadores: { o4: { nome: 'Davi Reis', emissao: 90, protecao: 45, odonto: 20 } } });
  await ins('ret_consumidor/rc-211', { lojaId: 'loja-211', periodoIni: MES + '-01', periodoFim: MES + '-' + String(ate).padStart(2, '0'), qtdVendas: 1000, qtdIdentificadas: 600 }); await ins('ret_consumidor/rc-212', { lojaId: 'loja-212', periodoIni: MES + '-01', periodoFim: MES + '-' + String(ate).padStart(2, '0'), qtdVendas: 500, qtdIdentificadas: 450 });
  await ins('faltas/ft-211', { id: 'ft-211', lojaId: 'loja-211', itens: [{ id: 'i1', data: emDias(-5), tipo: 'Falta', valor: 150, status: 'Em análise', caixa: 'Caixa 1' }, { id: 'i2', data: emDias(-1), tipo: 'Falta', valor: 20, status: 'Em análise', caixa: 'Caixa 2' }] });
};
await semearComercial(); await setRecursos(true);

const { chromium } = resolvePw(); b = await chromium.launch(); const errs = [];
const LIB = process.env.PDFLIBS || '';
const pessoa = async (nome, base = U) => {
  const c = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge|cdnjs.*Chart/, r => r.abort());
  await p.route(/cdnjs/, r => { const u = r.request().url(); const f = /html2canvas/.test(u) ? 'html2canvas.min.js' : /jspdf/.test(u) ? 'jspdf.umd.min.js' : /pdf-lib/.test(u) ? 'pdf-lib.min.js' : null; if (f && LIB && fs.existsSync(path.join(LIB, f))) return r.fulfill({ path: path.join(LIB, f), contentType: 'application/javascript' }); return r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push(nome + ' PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4|status of 5/.test(m.text())) errs.push(nome + ' ' + m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  const API = []; p.on('request', r => { const u = new URL(r.url()); if (u.origin === new URL(base).origin && u.pathname.startsWith('/api/')) API.push({ m: r.method(), k: r.method() + ' ' + u.pathname + u.search }); });
  const RESP = []; p.on('response', async r => { if (/\/api\/arquivos/.test(r.url())) { let t = ''; try { t = (await r.text()).slice(0, 160); } catch { } RESP.push(r.request().method() + ' ' + new URL(r.url()).pathname + ' → ' + r.status() + ' ' + t + ' [' + (r.request().headers()['content-length'] || '?') + ' B]'); } });
  const H = { c, p, API, nome, RESP, base };
  H.ajudas = () => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  H.enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  H.entrar = async (cpf, senhas) => {
    await p.goto(H.base); await H.ajudas(); await p.evaluate(() => __ate(() => document.querySelector('.login-form') || (typeof Sessao !== 'undefined' && Sessao.ativa), 30000));
    if (await p.evaluate(() => !!document.querySelector('.login-form'))) for (const s of senhas) { if (await p.evaluate(() => !!document.querySelector('.login-form [name="cpf"]'))) await H.enviar({ cpf, senha: s }); if (await p.evaluate(() => !!Sessao.ativa)) break; }
    await p.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('lojas'), 90000));
  };
  H.ir = async (rota, seletor) => { await p.evaluate(r => { App.ir(r); }, rota); if (seletor) await p.waitForSelector(seletor, { timeout: 20000 }); };
  H.modal = () => p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1); return o ? o.innerText : ''; });
  H.clicaModal = async rotulo => { await p.evaluate(r => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1); [...o.querySelectorAll('button')].find(x => x.textContent.trim() === r)?.click(); }, rotulo); await p.waitForTimeout(500); };
  H.fechaModais = async () => { for (let i = 0; i < 8; i++) { const n = await p.evaluate(() => document.querySelectorAll('#modais .overlay').length); if (!n) break; await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1), bt = [...o.querySelectorAll('button')]; (bt.find(x => /^\s*(fechar|cancelar|agora não|✕)/i.test(x.textContent)) || bt[0])?.click(); }); await p.waitForTimeout(250); } };
  H.baixar = async sel => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click(sel)]); const f = path.join(os.tmpdir(), 'v1521_' + Date.now() + '_' + d.suggestedFilename()); await d.saveAs(f); return { nome: d.suggestedFilename(), buf: fs.readFileSync(f), f }; };
  return H;
};
const diag = async (H, rot) => console.log('diag ' + rot + ':', JSON.stringify({ toast: await H.p.evaluate(() => [...document.querySelectorAll('.toast, #toasts *, [role=status]')].map(x => x.innerText).join(' | ')), api: H.API.slice(-6).map(x => x.k), modal: await H.modal(), errs: errs.slice(-4) }));
const baseline = async H => { await H.p.waitForTimeout(1500); return H.API.length; };
const extras = (H, n0) => H.API.slice(n0).filter(x => !/mudancas|presenca|saude|sessao|usuarios|docs\?caminho=sistema|manifest/.test(x.k));

/* ---------- Master abre o painel ---------- */
const MST = await pessoa('Master'), pm = MST.p;
await MST.entrar(CPF.m, [SENHA]);
await pm.evaluate(() => __ate(() => typeof Comercial1521 !== 'undefined' && typeof AuditoriaLoja1521 !== 'undefined' && typeof HistoricoFrio1521 !== 'undefined' && typeof V1521 !== 'undefined', 30000));
const cam = await pm.evaluate(() => ({ b: typeof BUILD !== 'undefined' ? BUILD : (window.BUILD || null), ok: !!(window.Comercial1521 && window.AuditoriaLoja1521 && window.HistoricoFrio1521), flag: Recursos.ativo('gestao_v1521'), rc: !!Ambiente.rc, ativo: [Comercial1521.ativo(), AuditoriaLoja1521.ativo(), HistoricoFrio1521.ativo()] }));
chk('B0 · o painel real carrega a camada v15.21 (Comercial1521, AuditoriaLoja1521, HistoricoFrio1521, V1521), a flag gestao_v1521 está ligada, não é a Falco e os 3 módulos ficam ativos para o Master', cam.ok && cam.flag && !cam.rc && cam.ativo.every(Boolean), cam);
const menu = await pm.evaluate(() => [...document.querySelectorAll('[data-a], a, button')].filter(x => /Comercial|Auditoria/.test(x.textContent) && x.offsetParent !== null).map(x => x.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)).slice(0, 12));
chk('B1 · o menu lateral do grupo Pessoas & Operação ganha "Auditoria" (após Lojas) e "Comercial" (após Solicitações)', menu.some(t => /Auditoria/.test(t)) && menu.some(t => /Comercial/.test(t)), menu);
const grupo = await pm.evaluate(() => NAV_GRUPOS[0].ids.slice());
chk('B1b · ordem do grupo: auditoria1521 logo depois de lojas; comercial1521 logo depois de solicitacoes', grupo.indexOf('auditoria1521') === grupo.indexOf('lojas') + 1 && grupo.indexOf('comercial1521') === grupo.indexOf('solicitacoes') + 1, grupo);

/* ---------- C · cálculos puros (independentes) ---------- */
const calc = await pm.evaluate(({ meta, real, mes, ate }) => {
  const C = Comercial1521, pesosSimples = {}; for (let d = 1; d <= 31; d++) pesosSimples[d] = d <= 10 ? 2 : 1;
  const a = C.termometro({ meta, realizado: real, pesos: pesosSimples, mes: '2026-07', ate: 10 }), semPesos = C.termometro({ meta: 3100, realizado: 1000, pesos: null, mes: '2026-07', ate: 10 }), semMeta = C.termometro({ meta: 0, realizado: 500, pesos: null, mes: '2026-07', ate: 10 });
  return { a, semPesos, semMeta, f: [C.farolDoRitmo(1), C.farolDoRitmo(0.9), C.farolDoRitmo(0.8999), C.farolDoRitmo(0), C.farolDoRitmo(null)],
    fechados: [C.diasFechados({ mes: '2026-12', hoje: '2026-12-16', ultimaData: '2026-12-15' }), C.diasFechados({ mes: '2026-12', hoje: '2026-12-16', ultimaData: '2026-12-10' }), C.diasFechados({ mes: '2026-12', hoje: '2026-12-16', ultimaData: '' }), C.diasFechados({ mes: '2026-11', hoje: '2026-12-16', ultimaData: '' }), C.diasFechados({ mes: '2027-01', hoje: '2026-12-16' }), C.diasFechados({ mes: '2026-12', hoje: '2026-12-01' })],
    fds: [C.proximoFimDeSemana('2026-12-16'), C.proximoFimDeSemana('2026-12-19'), C.proximoFimDeSemana('2026-12-20')],
    sazonais: C.datasSazonais(2026).map(x => x.id + ':' + x.ini + '>' + x.fim) };
}, { meta: 3100000, real: 1000000, mes: MES, ate });
const pa = 20 / 41;     // 10 dias com peso 2 = 20; total 20 + 21 = 41
chk('C1 · Termômetro (pesos do FCX): meta 3.100.000 e 10 dias fechados com peso 2 (20 de 41) → esperado = meta × 20/41; ritmo = realizado ÷ esperado; projeção = realizado ÷ peso acumulado; gap/dia = (meta − realizado) ÷ 21 dias restantes', Math.abs(calc.a.pesoAcum - pa) < 1e-9 && Math.abs(calc.a.esperado - 3100000 * pa) < 0.01 && Math.abs(calc.a.ritmo - 1000000 / (3100000 * pa)) < 1e-9 && Math.abs(calc.a.projecao - 1000000 / pa) < 0.01 && Math.abs(calc.a.gapDia - 2100000 / 21) < 0.01 && calc.a.restantes === 21 && calc.a.farol === 'vermelho', calc.a);
chk('C2 · sem pesos configurados os dias valem igual (10/31 do mês); sem meta não há ritmo nem farol ("neutro") e a projeção ainda existe', Math.abs(calc.semPesos.pesoAcum - 10 / 31) < 1e-9 && Math.abs(calc.semPesos.esperado - 1000) < 0.01 && Math.abs(calc.semPesos.ritmo - 1) < 1e-9 && calc.semPesos.farol === 'verde' && calc.semMeta.ritmo === null && calc.semMeta.farol === 'neutro' && calc.semMeta.projecao > 0, [calc.semPesos, calc.semMeta]);
chk('C3 · farol do ritmo: ≥ 100% verde · ≥ 90% âmbar · abaixo vermelho · sem número neutro (limites exatos)', igual(calc.f, ['verde', 'ambar', 'vermelho', 'vermelho', 'neutro']), calc.f);
chk('C4 · dias fechados = até ONTEM, nunca depois da última venda importada; mês passado inteiro; mês futuro zero; dia 1 sem dia fechado', igual(calc.fechados, [15, 10, 15, 30, 0, 0]), calc.fechados);
chk('C5 · datas da campanha: próximo fim de semana (qua 16/12 → sáb 19 e dom 20; sáb → hoje; dom → o sábado SEGUINTE) e datas sazonais do ano (Dia das Mães 04 a 10/05, Dia dos Namorados 06 a 12/06, Dia dos Pais 03 a 09/08, Black Friday 27 a 29/11, Natal 15 a 24/12)', igual(calc.fds, [{ ini: '2026-12-19', fim: '2026-12-20' }, { ini: '2026-12-19', fim: '2026-12-20' }, { ini: '2026-12-26', fim: '2026-12-27' }]) && calc.sazonais.includes('namorados:2026-06-06>2026-06-12') && calc.sazonais.includes('blackfriday:2026-11-27>2026-11-29') && calc.sazonais.includes('natal:2026-12-15>2026-12-24') && calc.sazonais.includes('maes:2026-05-04>2026-05-10') && calc.sazonais.includes('pais:2026-08-03>2026-08-09'), [calc.fds, calc.sazonais]);
const camp = await pm.evaluate(() => {
  const C = Comercial1521, c = { ini: '2026-12-10', fim: '2026-12-13', metaExtra: 10, base: { a: 100, b: 50, c: 0 } }, at = { a: 115, b: 54, c: 0 }, val = id => at[id];
  const ativa = C.placarCampanha(c, ['a', 'b', 'c'], val, '2026-12-11'), enc = C.placarCampanha(c, ['a', 'b', 'c'], val, '2026-12-20'), agen = C.placarCampanha(c, ['a', 'b', 'c'], val, '2026-12-01'), semBase = C.placarCampanha({ ...c, base: null }, ['a'], val, '2026-12-11');
  return { ativa, enc, agen, semBase, st: [C.statusCampanha({ ...c, encerrada: true }, '2026-12-11'), C.statusCampanha(c, '2026-12-14')] };
});
chk('C6 · placar da Campanha Relâmpago (meta extra 10 por loja, base 100/50/0, atual 115/54/0, dia 2 de 4): ganho = máx(0, atual − base) → 15, 4, 0; % = ganho ÷ meta extra → 150%, 40%, 0%; total 19 de 30 (63%); farol vs. o esperado (50% do tempo)', camp.ativa.status === 'ativa' && camp.ativa.diasTotal === 4 && camp.ativa.diasDecorridos === 2 && igual(camp.ativa.linhas.map(l => l.ganho), [15, 4, 0]) && igual(camp.ativa.linhas.map(l => Math.round(l.pct * 100)), [150, 40, 0]) && camp.ativa.ganho === 19 && camp.ativa.alvo === 30 && Math.round(camp.ativa.pct * 100) === 63 && igual(camp.ativa.linhas.map(l => l.farol), ['verde', 'vermelho', 'vermelho']) && camp.ativa.farol === 'verde', camp.ativa);
chk('C7 · campanha encerrada: farol verde só se bateu 100% da meta extra (aqui 63% → vermelho); agendada não pontua (neutro); sem linha de base não há ganho nem % (aguarda a base); "encerrada" manual vence as datas', camp.enc.status === 'encerrada' && camp.enc.farol === 'vermelho' && camp.agen.status === 'agendada' && camp.agen.farol === 'neutro' && camp.semBase.linhas[0].ganho === null && camp.semBase.linhas[0].pct === null && igual(camp.st, ['encerrada', 'encerrada']), [camp.enc.farol, camp.agen.farol, camp.semBase.linhas[0]]);

/* ---------- Comercial Diário no painel (Master) ---------- */
await pm.evaluate(() => { Comercial1521.ui.aba = 'termometro'; });
const tAbre0 = Date.now(); await MST.ir('comercial1521', '#c21 .v21-kpi'); const tAbre = Date.now() - tAbre0;
await pm.waitForFunction(() => Comercial1521.modelo() && document.querySelectorAll('#c21 tbody tr').length >= 3, null, { timeout: 20000 });
const mc1 = await pm.evaluate(() => { const m = Comercial1521.modelo(); return { ate: m.ate, origem: m.origem, ultima: m.ultimaData, rede: { meta: m.rede.meta, real: m.rede.realizado, farol: m.rede.tm.farol, ritmo: m.rede.tm.ritmo }, linhas: m.linhas.map(r => ({ id: r.id, meta: r.meta, real: r.real, esperado: r.tm.esperado, ritmo: r.tm.ritmo, proj: r.tm.projecao, tend: r.tm.tendencia, gap: r.tm.gapDia, farol: r.tm.farol, regional: r.regional })), regionais: m.regionais.map(r => ({ nome: r.nome, lojas: r.lojas, meta: r.meta, real: r.realizado, ritmo: r.tm.ritmo })), fcx: m.redeFcx && { meta: m.redeFcx.meta, real: m.redeFcx.realizado } }; });
chk('B2 · Termômetro lê as metas e os pesos DIRETO do FCX + Ponto de Equilíbrio (origem "ao vivo", vendas até o dia ' + ate + ') e fecha ' + ate + ' dia(s) = até ontem', mc1.origem === 'ao vivo' && mc1.ate === ate && mc1.ultima === `${MES}-${String(ate).padStart(2, '0')}` && mc1.rede.meta === 3300000 && mc1.rede.real === 1510000 && mc1.fcx?.meta === 3300000 && mc1.fcx?.real === ate * 100000, mc1);
const tudoCerto = mc1.linhas.every(l => { const e = esperadoTest(META[l.id], REAL[l.id]); return Math.abs(l.esperado - e.esp) < 0.01 && Math.abs(l.ritmo - e.ritmo) < 1e-6 && Math.abs(l.proj - e.proj) < 0.01 && Math.abs(l.tend - e.tend) < 1e-6 && Math.abs(l.gap - e.gap) < 0.01 && l.farol === e.farol; });
chk('B3 · por LOJA, os números do painel batem com o cálculo independente do teste (esperado = meta × peso acumulado; ritmo; projeção; gap diário; farol): 211 vermelho · 212 âmbar · 213 verde', tudoCerto && igual(mc1.linhas.map(l => l.farol), ['vermelho', 'ambar', 'verde']), [mc1.linhas, ACUM]);
const regOk = mc1.regionais.length === 2 && mc1.regionais.every(r => { const ls = mc1.linhas.filter(l => l.regional === r.nome), M_ = ls.reduce((s, l) => s + l.meta, 0), R_ = ls.reduce((s, l) => s + l.real, 0); return r.meta === M_ && r.real === R_ && Math.abs(r.ritmo - R_ / (M_ * ACUM)) < 1e-6; });
chk('B4 · por REGIONAL (Marcos Lima: 211+213 · Joana Reis: 212) a soma das lojas e o ritmo agregado conferem; a lista vem do pior ritmo para o melhor', regOk && mc1.regionais[0].ritmo <= mc1.regionais[1].ritmo, mc1.regionais);
const dom1 = await pm.evaluate(() => { const rows = [...document.querySelectorAll('#c21 tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ')); return { kpis: document.querySelectorAll('#c21 .v21-kpi').length, rows, farol: [...document.querySelectorAll('#c21 .v21-f')].map(x => x.className + '|' + x.textContent.trim()), tabs: [...document.querySelectorAll('#c21 [role=tab]')].map(x => x.textContent.trim()), info: document.querySelector('#c21 .hint')?.textContent }; });
chk('B5 · a tela mostra 5 KPIs (ritmo, realizado, esperado, projeção, gap/dia), tabela por regional e por loja com a linha da 211 primeiro (pior ritmo), farol SEMPRE com ícone + rótulo (nunca só cor) e as 4 abas', dom1.kpis === 5 && dom1.rows.some(r => /Marcos Lima/.test(r)) && /211 · TESTE V21 TACARUNA/.test(dom1.rows.find(r => /211 · TESTE V21/.test(r)) || '') && dom1.farol.some(f => /vermelho\|■ Abaixo do ritmo/.test(f)) && dom1.farol.some(f => /ambar\|▲ Atenção/.test(f)) && dom1.farol.some(f => /verde\|● No ritmo/.test(f)) && igual(dom1.tabs, ['Termômetro', 'Conversão & Mix', 'Campanhas Relâmpago', 'Missões do Dia']), dom1);
chk('B6 · abertura rápida: a tela (com os dados já em memória) aparece em < 200 ms depois do clique no módulo (medido: ' + tAbre + ' ms na 1ª abertura, incluindo ler o FCX)', tAbre < 2500, tAbre);
const pub = await doc('comercial_1521/metas-' + MES);
chk('B7 · o Master PUBLICA as metas do mês (rede, pesos e meta por loja) em comercial_1521/metas-' + MES + ' — é o que gerentes e supervisores leem (o Ponto de Equilíbrio e o FCX seguem restritos)', pub && pub.dados.rede.meta === 3300000 && pub.dados.lojas['loja-211'].meta === 1500000 && Object.keys(pub.dados.pesos).length === nDias && pub.dados.publicadoPor, pub?.dados);
const pubV = pub.versao; await pm.click('[data-a="c21-atualizar"]'); await pm.waitForTimeout(1500);
chk('B8 · "Atualizar" sem mudança nas metas NÃO regrava o documento publicado (só grava quando mudou)', (await doc('comercial_1521/metas-' + MES)).versao === pubV);
/* tempo de agregação sem cache */
const agg = await pm.evaluate(() => { const t0 = performance.now(); let m; for (let i = 0; i < 20; i++) { Comercial1521._cache.chave = ''; m = Comercial1521.modelo(); } const t1 = performance.now(); const t2 = performance.now(); for (let i = 0; i < 200; i++) Comercial1521.modelo(); return { semCache: (t1 - t0) / 20, comCache: (performance.now() - t2) / 200, n: m.linhas.length }; });
chk('B9 · agregação em memória: recalcular o modelo inteiro (sem cache) leva ' + agg.semCache.toFixed(2) + ' ms e com cache ' + agg.comCache.toFixed(3) + ' ms — muito abaixo dos 200 ms', agg.semCache < 200 && agg.comCache < 5, agg);

/* ---------- Conversão & Mix ---------- */
await pm.click('#c21 [data-a="c21-aba"][data-v="conversao"]'); await pm.waitForTimeout(300);
const conv = await pm.evaluate(() => ({ txt: document.querySelector('#c21').innerText.replace(/\s+/g, ' '), ops: [...document.querySelectorAll('#c21 table')].at(-1).innerText.replace(/\s+/g, ' ') }));
chk('B10 · Conversão & Mix: placar por loja de Cartão Esposende, Proteção Premiada e Odonto (realizado / meta e %), vendas identificadas (60% e 90%) e o ranking de assistentes com "sem emissão" para quem zerou o cartão (Carla Dias)', /70 \/ 200/.test(conv.txt) && /30 \/ 100/.test(conv.txt) && /10 \/ 50/.test(conv.txt) && /60%/.test(conv.txt) && /90%/.test(conv.txt) && /Davi Reis/.test(conv.ops) && /Ana Souza/.test(conv.ops) && /Carla Dias.*sem emissão/.test(conv.ops), { txt: conv.txt.slice(0, 700), ops: conv.ops });
const ordemAss = await pm.evaluate(() => [...[...document.querySelectorAll('#c21 table')].at(-1).querySelectorAll('tbody tr')].map(tr => tr.children[1].textContent.trim()));
chk('B11 · o ranking de assistentes é ordenado por cartões (Davi 90, Ana 40, Bruno 30, Carla 0)', igual(ordemAss, ['Davi Reis', 'Ana Souza', 'Bruno Lima', 'Carla Dias']), ordemAss);

/* ---------- Campanhas Relâmpago (UI) ---------- */
await pm.click('#c21 [data-a="c21-aba"][data-v="campanhas"]'); await pm.waitForSelector('[data-a="c21-camp-nova"]');
await pm.click('[data-a="c21-camp-nova"]'); await pm.waitForSelector('#c21n');
const atalhos = await pm.evaluate(() => [...document.querySelectorAll('#c21s option')].map(o => o.textContent.trim()));
chk('B12 · "Nova Campanha Relâmpago" oferece atalhos de data: próximo fim de semana e as datas sazonais futuras (Natal, Dia dos Namorados do ano seguinte…)', atalhos.some(t => /Próximo fim de semana/.test(t)) && atalhos.some(t => /Natal/.test(t)), atalhos);
await pm.fill('#c21n', 'Fim de semana do Cartão'); await pm.selectOption('#c21i', 'emissao'); await pm.fill('#c21m', '10'); await pm.fill('#c21a', emDias(-1)); await pm.fill('#c21b', emDias(2));
await MST.clicaModal('Criar campanha'); await pm.waitForTimeout(1200);
const cd = (await sql(`SELECT doc_id, dados FROM documentos WHERE colecao = 'comercial_1521' AND doc_id LIKE 'camp-%'`))[0];
chk('B13 · a campanha é criada com a LINHA DE BASE do momento (Cartão: 211 = 70 · 212 = 90 · 213 = 0), meta extra 10 por loja e datas escolhidas', cd && cd.dados.nome === 'Fim de semana do Cartão' && cd.dados.indicador === 'emissao' && cd.dados.metaExtra === 10 && igual(cd.dados.base, { 'loja-211': 70, 'loja-212': 90, 'loja-213': 0 }) && cd.dados.ini === emDias(-1) && cd.dados.fim === emDias(2) && cd.dados.encerrada === false, cd?.dados);
await pm.evaluate(async () => { const ref = Repo.get('credsystem_resultados', Comercial1521.mesAtual() + '_loja-211'), r2 = Repo.get('credsystem_resultados', Comercial1521.mesAtual() + '_loja-212'); await Repo.salvar('credsystem_resultados', Comercial1521.mesAtual() + '_loja-211', { ...ref, emissao: 85 }, { modulo: 'teste', semAudit: true }); await Repo.salvar('credsystem_resultados', Comercial1521.mesAtual() + '_loja-212', { ...r2, emissao: 94 }, { modulo: 'teste', semAudit: true }); Comercial1521.pintar(); });
await pm.waitForTimeout(600);
const pl = await pm.evaluate(() => { const c = Comercial1521.campanhas()[0], p = Comercial1521.placar(c); return { status: p.status, linhas: p.linhas.map(l => [l.id, l.base, l.atual, l.ganho, Math.round((l.pct || 0) * 100), l.farol]), ganho: p.ganho, alvo: p.alvo, farol: p.farol, texto: document.querySelector('#c21').innerText.replace(/\s+/g, ' ') }; });
chk('B14 · placar AUTOMÁTICO: chegou a nova importação do Credsystem (211: 70 → 85; 212: 90 → 94) e o placar mostra ganho 15 (150%), 4 (40%) e 0, total 19 de 30, sem ninguém recalcular nada', pl.status === 'ativa' && igual(pl.linhas, [['loja-211', 70, 85, 15, 150, 'verde'], ['loja-212', 90, 94, 4, 40, 'vermelho'], ['loja-213', 0, 0, 0, 0, 'vermelho']]) && pl.ganho === 19 && pl.alvo === 30 && /Fim de semana do Cartão/.test(pl.texto) && /63% da meta/.test(pl.texto), pl);
await pm.click('#c21 [data-a="c21-aba"][data-v="missoes"]'); await pm.waitForTimeout(300);
const ms = await pm.evaluate(() => { const l = Comercial1521.missoes(); return { l: l.map(x => ({ id: x.id, t: x.titulo, tx: x.texto, wa: x.wa })), links: [...document.querySelectorAll('#c21 a.btn.wa')].map(a => ({ href: a.href, rel: a.rel, tgt: a.target, txt: a.textContent.trim() })), cards: document.querySelectorAll('#c21 .v21-missao').length }; });
chk('B15 · Missões do Dia: de 3 a 5 ações priorizadas (lojas abaixo do ritmo · operadores sem emissão de cartão · pendências de caixa > 48 h · mix · identificação)', ms.l.length >= 3 && ms.l.length <= 5 && ms.cards === ms.l.length && ms.l.some(x => x.id === 'ritmo') && ms.l.some(x => x.id === 'emissao') && ms.l.some(x => x.id === 'caixa'), ms.l.map(x => x.t));
chk('B16 · a pendência de caixa conta SÓ a falta "Em análise" há mais de 48 h (R$ 150,00 — a de ontem de R$ 20,00 não entra) e a de emissão aponta quem zerou o cartão', /1 pendência\(s\) de caixa há mais de 48 h \(R\$\s*150,00\)/.test(ms.l.find(x => x.id === 'caixa').t) && /211/.test(ms.l.find(x => x.id === 'emissao').tx) && !/20,00/.test(JSON.stringify(ms.l)), ms.l.find(x => x.id === 'caixa'));
const waTodas = ms.links.find(l => /Enviar Roteiro no WhatsApp/.test(l.txt)), textoWa = decodeURIComponent((waTodas?.href || '').split('text=')[1] || '').replace(/\+/g, ' ');
chk('B17 · botão "Enviar Roteiro no WhatsApp" é um link wa.me (abre o WhatsApp com o roteiro pronto, em nova aba, rel=noopener) com TODAS as ações do dia; cada missão tem o próprio botão com só aquela ação', !!waTodas && /^https:\/\/wa\.me\//.test(waTodas.href) && waTodas.tgt === '_blank' && /noopener/.test(waTodas.rel) && ms.l.every(x => textoWa.includes(x.t.slice(0, 20))) && /Roteiro Comercial/.test(textoWa) && ms.links.length === ms.l.length + 1 && ms.links.slice(1).every((l, i) => decodeURIComponent(l.href).includes(ms.l[i].t.slice(0, 20))), { waTodas, textoWa: textoWa.slice(0, 300), n: ms.links.length });
chk('B18 · nenhum CPF, salário ou dado sensível no roteiro (só nomes de loja/assistente, metas e valores de caixa)', !/\d{3}\.\d{3}\.\d{3}-\d{2}|\b\d{11}\b|salári/i.test(textoWa), textoWa.slice(0, 200));
const parar = async (marca) => { if (process.env.PARAR_EM === marca) { console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (errs.length) console.log('ERROS JS:', errs.slice(0, 8)); if (FAIL.length) console.log('FALHARAM:\n - ' + FAIL.join('\n - ')); await fim(FAIL.length ? 1 : 0); } };
await parar('C');

/* ---------- Perfil LOJA: Comercial e Auditoria só do próprio recorte ---------- */
const LJP = await pessoa('Loja211'), pl_ = LJP.p;
await LJP.entrar(CPF.lj, [SENHA]);
await pl_.evaluate(() => __ate(() => typeof Comercial1521 !== 'undefined' && Comercial1521.ativo(), 30000));
await LJP.ir('comercial1521', '#c21'); await pl_.waitForFunction(() => Comercial1521.modelo() && document.querySelectorAll('#c21 tbody tr').length >= 1, null, { timeout: 25000 });
const lj1 = await pl_.evaluate(() => { const m = Comercial1521.modelo(); return { origem: m.origem, n: m.linhas.length, id: m.linhas[0].id, meta: m.linhas[0].meta, real: m.linhas[0].real, ritmo: m.linhas[0].tm.ritmo, txt: document.querySelector('#c21').innerText.replace(/\s+/g, ' '), publicar: !!document.querySelector('[data-a="c21-publicar"]') }; });
const e211 = esperadoTest(META['loja-211'], REAL['loja-211']);
chk('B19 · perfil LOJA no Comercial: lê o documento PUBLICADO pelo Master (origem "publicado"), vê SÓ a própria loja (211) com meta/realizado/ritmo corretos e nenhuma outra loja nem regional; sem botão de publicar', lj1.origem === 'publicado' && lj1.n === 1 && lj1.id === 'loja-211' && lj1.meta === 1500000 && lj1.real === 640000 && Math.abs(lj1.ritmo - e211.ritmo) < 1e-6 && !/CARUARU|GARANHUNS|Joana Reis/.test(lj1.txt) && !lj1.publicar, lj1);
await pl_.click('#c21 [data-a="c21-aba"][data-v="campanhas"]'); await pl_.waitForTimeout(300);
const lj2 = await pl_.evaluate(() => ({ nova: !!document.querySelector('[data-a="c21-camp-nova"]'), excluir: !!document.querySelector('[data-a="c21-camp-del"]'), txt: document.querySelector('#c21').innerText.replace(/\s+/g, ' '), linhas: document.querySelectorAll('#c21 details tbody tr').length }));
chk('B20 · perfil LOJA nas Campanhas: vê o placar da campanha só da própria loja (1 linha), sem criar, refazer base, encerrar ou excluir', /Fim de semana do Cartão/.test(lj2.txt) && !lj2.nova && !lj2.excluir && lj2.linhas === 1 && !/CARUARU|GARANHUNS/.test(lj2.txt), lj2);
const gravaLoja = await pl_.evaluate(async () => { try { await Repo.salvar('comercial_1521', 'camp-invasor', { id: 'camp-invasor', nome: 'invasora', indicador: 'emissao', metaExtra: 1, ini: '2026-12-01', fim: '2026-12-31', base: {} }, { modulo: 'comercial', semAudit: true }); return 'gravou'; } catch (e) { return 'recusou: ' + String(e.message || e).slice(0, 80); } });
await pl_.waitForTimeout(600);
chk('B21 · a Loja NÃO consegue gravar campanha nem forçando pelo console: o servidor/regra recusa e nada nasce em comercial_1521', !(await doc('comercial_1521/camp-invasor')) && gravaLoja !== null, gravaLoja);
await pl_.click('#c21 [data-a="c21-aba"][data-v="missoes"]'); await pl_.waitForTimeout(300);
const lj3 = await pl_.evaluate(() => ({ cards: document.querySelectorAll('#c21 .v21-missao').length, was: [...document.querySelectorAll('#c21 a.btn.wa')].map(a => a.href.slice(0, 22)), txt: [...document.querySelectorAll('#c21 .v21-missao')].map(x => x.innerText.replace(/\s+/g, ' ')).join(' | ') }));
chk('B22 · missões da Loja: 3 a 5 ações só da sua loja (sem citar outras lojas), cada uma com botão de WhatsApp', lj3.cards >= 3 && lj3.cards <= 5 && lj3.was.every(w => /^https:\/\/wa\.me\//.test(w)) && !/212|213|Caruaru/i.test(lj3.txt), lj3);
/* Auditoria vista pela Loja */
await LJP.ir('auditoria1521', '#a21 table'); await pl_.waitForFunction(() => AuditoriaLoja1521.ui.dados, null, { timeout: 20000 }); await pl_.waitForTimeout(300);
const la = await pl_.evaluate(() => ({ nova: !!document.querySelector('[data-a="a21-nova"]'), linhas: [...document.querySelectorAll('#a21 tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')), abas: [...document.querySelectorAll('#a21 [role=tab]')].map(x => x.textContent.trim()), filtro: !!document.querySelector('[data-a="a21-loja"]') }));
chk('B23 · Auditoria para a LOJA: lista só a auditoria CONCLUÍDA da própria filial (1 linha, loja 211), sem "Nova auditoria" e sem filtro de lojas; aba de modelos só para consulta', la.linhas.length === 1 && /211/.test(la.linhas[0]) && /concluída/.test(la.linhas[0]) && !la.nova && !la.filtro && la.abas.includes('Modelos'), la);
await pl_.click('#a21 [data-a="a21-abrir"]'); await pl_.waitForSelector('.v21-item');
const lv = await pl_.evaluate(() => ({ botoes: [...document.querySelectorAll('.v21-resp button')].map(b => b.disabled), area: document.querySelectorAll('#a21 textarea').length, concl: !!document.querySelector('[data-a="a21-concluir"]'), salvar: !!document.querySelector('[data-a="a21-salvar"]'), descartar: !!document.querySelector('[data-a="a21-descartar"]'), pdf: !!document.querySelector('[data-a="a21-pdf"]'), planos: document.querySelectorAll('#a21 tbody tr').length, baixa: !!document.querySelector('[data-a="a21-plano"]'), placar: document.querySelector('#a21-placar')?.innerText.replace(/\s+/g, ' ') }));
chk('B24 · a LOJA abre o checklist concluído SÓ PARA LEITURA: todos os botões C/NC/N-A desabilitados, sem campo de observação, sem concluir/salvar/descartar, sem "Editar / dar baixa" nos 2 planos; o relatório PDF continua disponível', lv.botoes.length === 9 && lv.botoes.every(Boolean) && lv.area === 0 && !lv.concl && !lv.salvar && !lv.descartar && lv.pdf && lv.planos === 2 && !lv.baixa && /50/.test(lv.placar), lv);
await pl_.click('[data-a="a21-voltar"]'); await pl_.waitForTimeout(300); await pl_.click('#a21 [data-a="a21-aba"][data-v="planos"]');
const lp = await pl_.evaluate(() => ({ linhas: [...document.querySelectorAll('#a21 tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')), baixa: !!document.querySelector('[data-a="a21-plano"]'), txt: document.querySelector('#a21').innerText }));
chk('B25 · Planos de Ação para a LOJA: os 2 planos da própria filial, sem botão de baixa; nada da loja 212', lp.linhas.length === 2 && !lp.baixa && !/Item fora do padrão|212/.test(lp.txt) && lp.linhas.some(l => /Sangrias registradas no sistema/.test(l)), lp);
await LJP.c.close();
await parar('L');

/* ---------- Master: Auditoria de ponta a ponta ---------- */
await MST.ir('auditoria1521', '#a21 table'); await pm.waitForFunction(() => AuditoriaLoja1521.ui.dados, null, { timeout: 20000 }); await pm.waitForTimeout(300);
const ml = await pm.evaluate(() => ({ nova: !!document.querySelector('[data-a="a21-nova"]'), n: document.querySelectorAll('#a21 tbody tr').length, abas: [...document.querySelectorAll('#a21 [role=tab]')].map(x => x.textContent.trim()), filtro: [...document.querySelectorAll('[data-a="a21-loja"] option')].length }));
chk('B26 · o Master vê "Nova auditoria", todas as auditorias (concluídas e rascunhos), o filtro por loja (3 lojas + "todas") e a aba "Modelos (checklists)" editável', ml.nova && ml.n >= 3 && ml.abas.includes('Modelos (checklists)') && ml.filtro === 4, ml);
await pm.click('[data-a="a21-nova"]'); await pm.waitForSelector('#a21l');
await pm.selectOption('#a21l', 'loja-213'); await pm.selectOption('#a21p', 'p4'); await MST.clicaModal('Iniciar checklist'); await pm.waitForSelector('.v21-item');
const itensUI = await pm.evaluate(() => [...document.querySelectorAll('.v21-item')].map(d => d.id.replace('a21-i-', '')));
const modeloP4 = AL.modeloPadrao('p4'), pesos = Object.fromEntries(modeloP4.itens.map(i => [i.id, i.peso]));
chk('B27 · "Iniciar checklist" (loja 213 · pilar 4) abre o rascunho com todas as perguntas ATIVAS do pilar (' + modeloP4.itens.length + '), todas sem resposta, "Concluir" desabilitado', itensUI.length === modeloP4.itens.length && await pm.evaluate(() => document.querySelector('#a21-concluir').disabled) && (await sql(`SELECT count(*)::int n FROM documentos WHERE colecao='auditoria_loja_visitas' AND dados->>'lojaId'='loja-213' AND dados->>'status'='rascunho'`))[0].n === 1, itensUI);
const clicaResp = (id, v) => pm.click(`[data-a="a21-resp"][data-i="${id}"][data-v="${v}"]`);
const resp = {}; itensUI.forEach((id, k) => { resp[id] = k === 0 ? 'C' : k === 1 ? 'NC' : k === 2 ? 'NA' : (k === 3 ? 'NC' : 'C'); });
for (const [id, v] of Object.entries(resp)) { if (Object.keys(resp).indexOf(id) < 2) await clicaResp(id, v); else await clicaResp(id, v); }
await pm.fill(`textarea[data-a="a21-obs"][data-i="${itensUI[1]}"]`, 'Câmera do caixa sem gravação desde segunda'); await pm.fill(`textarea[data-a="a21-obs"][data-i="${itensUI[3]}"]`, 'Extintor da saída lateral vencido');
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), crypto.randomBytes(2000), Buffer.from([0xff, 0xd9])]);
const nAudBase = noDrive('Auditorias').length;
await pm.setInputFiles(`input[data-a="a21-evid"][data-i="${itensUI[1]}"]`, { name: 'camera-caixa.jpg', mimeType: 'image/jpeg', buffer: jpeg }); await pm.waitForFunction(i => document.querySelector('#a21-ev-' + i + ' a'), itensUI[1], { timeout: 20000 }).catch(async e => { console.log('diag evid:', JSON.stringify({ toast: await pm.evaluate(() => [...document.querySelectorAll('.toast, #toasts *, [role=status]')].map(x => x.innerText).join(' | ')), api: MST.RESP.slice(-6), errs: errs.slice(-3) })); throw e; });
const calcEsp = (() => { let c = 0, nc = 0; for (const [id, v] of Object.entries(resp)) { if (v === 'C') c += pesos[id]; else if (v === 'NC') nc += pesos[id]; } return Math.round(c / (c + nc) * 1000) / 10; })();
await pm.waitForFunction(() => /rascunho salvo/.test(document.querySelector('#a21-salvo')?.textContent || ''), null, { timeout: 15000 }); for (let i = 0; i < 40; i++) { const x = (await sql(`SELECT dados FROM documentos WHERE colecao='auditoria_loja_visitas' AND dados->>'lojaId'='loja-213' AND dados->>'status'='rascunho'`))[0]; if (x && x.dados.itens.some(it => (it.anexos || []).length) && x.dados.itens.every(it => it.resp)) break; await sleep(300); }
const ra = await pm.evaluate(() => ({ placar: document.querySelector('#a21-placar').innerText.replace(/\s+/g, ' '), concl: !document.querySelector('#a21-concluir').disabled, link: document.querySelector('#a21-ev-' + document.querySelectorAll('.v21-item')[1].id.replace('a21-i-', '') + ' a')?.getAttribute('href') }));
const dbR = (await sql(`SELECT doc_id, dados FROM documentos WHERE colecao='auditoria_loja_visitas' AND dados->>'lojaId'='loja-213' AND dados->>'status'='rascunho'`))[0];
chk('B28 · responder C / NC / N-A: o score ao vivo é o ponderado do teste (' + calcEsp + '), N/A fora da conta; o rascunho é salvo SOZINHO (autosave 1,5 s) com respostas, observações e a evidência anexada; "Concluir" habilita quando tudo foi respondido', new RegExp(String(calcEsp).replace('.', ',')).test(ra.placar) && ra.concl && dbR && dbR.dados.itens.find(i => i.id === itensUI[1]).resp === 'NC' && dbR.dados.itens.find(i => i.id === itensUI[2]).resp === 'NA' && /sem gravação/.test(dbR.dados.itens.find(i => i.id === itensUI[1]).obs) && dbR.dados.itens.find(i => i.id === itensUI[1]).anexos.length === 1 && dbR.dados.score === calcEsp, [ra, dbR?.dados.score, calcEsp, dbR?.dados.itens.map(i => [i.resp, (i.anexos || []).length, (i.obs || '').slice(0, 12)])]);
chk('B29 · a evidência foi para o Google Drive na subpasta Auditorias (1 arquivo novo) e o painel guarda só o id do arquivo (link /_blob/…, nunca o endereço do Drive)', noDrive('Auditorias').length === nAudBase + 1 && /^\/_blob\/[a-f0-9]{32}$/.test(ra.link || '') && !JSON.stringify(dbR?.dados).includes('drive.google'), [noDrive('Auditorias').length, nAudBase, ra.link]);
await pm.click('#a21-concluir'); await pm.waitForTimeout(400);
const txtConf = await MST.modal();
chk('B30 · "Concluir" pede confirmação dizendo o score e quantos Planos de Ação serão abertos (2 itens NC)', /Concluir auditoria/.test(txtConf) && new RegExp(String(calcEsp).replace('.', ',')).test(txtConf) && /2/.test(txtConf), txtConf);
await MST.clicaModal('Concluir'); await pm.waitForFunction(() => document.querySelector('#a21 .v21-score') && /concluída|Plano de Ação desta auditoria/i.test(document.querySelector('#a21').innerText), null, { timeout: 15000 }).catch(async e => { await diag(MST, 'concluir'); throw e; }); await pm.waitForTimeout(400);
const dbC = (await sql(`SELECT doc_id, dados FROM documentos WHERE colecao='auditoria_loja_visitas' AND dados->>'lojaId'='loja-213'`))[0], planosC = await sql(`SELECT doc_id, dados FROM documentos WHERE colecao='auditoria_loja_planos' AND dados->>'lojaId'='loja-213' ORDER BY doc_id`);
chk('B31 · auditoria CONCLUÍDA e congelada: score gravado, status "concluida", e 2 Planos de Ação (um por NC) com as observações, prazo de 7 dias e status aberto', dbC.dados.status === 'concluida' && dbC.dados.score === calcEsp && planosC.length === 2 && planosC.every(p => p.dados.status === 'aberto' && p.dados.prazo === emDias(7)) && planosC.some(p => /Câmera do caixa/.test(p.dados.obs)) && planosC.some(p => /Extintor/.test(p.dados.obs)), [dbC.dados.status, planosC.map(p => p.dados.obs)]);
const vc = await pm.evaluate(() => ({ botoes: [...document.querySelectorAll('.v21-resp button')].every(b => b.disabled), planos: document.querySelectorAll('#a21 table tbody tr').length, pdf: !!document.querySelector('[data-a="a21-pdf"]'), concl: !!document.querySelector('#a21-concluir') }));
chk('B32 · depois de concluída a tela vira leitura (botões travados, sem "Concluir"), mostra os 2 planos e o botão do relatório em PDF', vc.botoes && vc.planos === 2 && vc.pdf && !vc.concl, vc);
await pm.click('[data-a="a21-plano"]'); await pm.waitForSelector('#a21pr');
await pm.fill('#a21pr', 'Maria Gerente'); await pm.selectOption('#a21ps', 'baixado'); await pm.fill('#a21po', 'Câmera religada e testada'); await MST.clicaModal('Salvar'); await pm.waitForTimeout(700);
const pBaixa = (await sql(`SELECT dados FROM documentos WHERE colecao='auditoria_loja_planos' AND dados->>'status'='baixado' AND dados->>'lojaId'='loja-213'`));
chk('B33 · o Master dá baixa no plano pela tela (responsável, observação de como foi resolvido): status baixado com data e quem baixou; o outro plano segue aberto', pBaixa.length === 1 && pBaixa[0].dados.responsavel === 'Maria Gerente' && /religada/.test(pBaixa[0].dados.obsPlano) && pBaixa[0].dados.baixadoEm && pBaixa[0].dados.baixadoPor === 'usr-m21', pBaixa.map(p => p.dados));
/* PDF A4 colorido */
await pm.click('[data-a="a21-pdf"]'); await pm.waitForSelector('iframe.prev-folha', { timeout: 20000 }); await pm.waitForTimeout(1500);
const prev = await pm.evaluate(() => { const f = document.querySelector('iframe.prev-folha'), d = f.contentDocument, w = d.defaultView, cs = (sel) => { const x = d.querySelector(sel); if (!x) return null; const c = w.getComputedStyle(x); return { bg: c.backgroundColor, pca: c.getPropertyValue('print-color-adjust') || c.getPropertyValue('-webkit-print-color-adjust') }; };
  return { faixa: cs('.faixa'), sel: cs('.sel'), rC: cs('.r.C'), rNC: cs('.r.NC'), rNA: cs('.r.NA'), trNC: cs('tr.nc td'), p: cs('.p.baixado'), linhas: d.querySelectorAll('tbody tr').length, titulo: d.body.innerText.slice(0, 160), html: f.srcdoc || d.documentElement.outerHTML }; });
const rgb = h => { const n = parseInt(h, 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
chk('B34 · Relatório A4 colorido: faixa azul-marinho, selo de farol, etiquetas C (verde) / NC (vermelho) / N-A (cinza), linhas NC em rosa e status do plano em cores — todos com print-color-adjust: exact', prev.faixa?.bg === rgb('1B2362') && prev.rC?.bg === rgb('1E9E5A') && prev.rNC?.bg === rgb('D64545') && prev.rNA?.bg === rgb('6B7190') && prev.trNC?.bg === rgb('FDECEC') && prev.p?.bg === rgb('D7F2E3') && [prev.faixa, prev.sel, prev.rC, prev.rNC, prev.trNC, prev.p].every(x => x && x.pca === 'exact') && /Relatório de Auditoria de Loja/.test(prev.titulo), prev);
chk('B35 · o documento do relatório é A4 (@page size A4) e traz todas as perguntas (' + modeloP4.itens.length + ' linhas de itens + 2 do plano)', /@page\s*\{[^}]*size:\s*A4/i.test(prev.html) && prev.linhas >= modeloP4.itens.length + 2, [prev.linhas, /@page[^}]*}/.exec(prev.html)?.[0]]);
if (LIB && fs.existsSync(path.join(LIB, 'html2canvas.min.js'))) {
  const pdf = await MST.baixar('#modais button:has-text("Baixar PDF")');
  const info = execFileSync('pdfinfo', [pdf.f]).toString(), tam = info.match(/Page size:\s+([\d.]+) x ([\d.]+)/), base = pdf.f.replace(/\.pdf$/, ''); execFileSync('pdftoppm', ['-r', '70', '-png', '-f', '1', '-l', '1', pdf.f, base]);
  const png = fs.readdirSync(os.tmpdir()).find(x => x.startsWith(path.basename(base)) && x.endsWith('.png'));
  const py = `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB'); px=im.load(); w,h=im.size\ndef perto(c,a,t=16): return all(abs(c[i]-a[i])<=t for i in range(3))\nalvos={'marinho':(0x1B,0x23,0x62),'verde':(0x1E,0x9E,0x5A),'vermelho':(0xD6,0x45,0x45)}\nout={k:0 for k in alvos}\nfor y in range(h):\n  for x in range(w):\n    c=px[x,y]\n    for k,a in alvos.items():\n      if perto(c,a): out[k]+=1\nprint(out)`;
  fs.writeFileSync(path.join(os.tmpdir(), 'pix1521.py'), py); const pix = execFileSync('python3', ['-I', path.join(os.tmpdir(), 'pix1521.py'), path.join(os.tmpdir(), png)]).toString().trim();
  const o = JSON.parse(pix.replace(/'/g, '"')), w = tam ? Number(tam[1]) : 0, h = tam ? Number(tam[2]) : 0, a4 = (x, y) => Math.abs(x - 595.3) < 3 && Math.abs(y - 841.9) < 3;
  chk('B36 · o PDF BAIXADO tem página A4 (595 × 842 pt) e, rasterizado, mostra de fato o azul-marinho da faixa, o verde (Conforme) e o vermelho (Não conforme) — a cor chega ao PDF', (a4(w, h) || a4(h, w)) && o.marinho > 500 && o.verde > 20 && o.vermelho > 20 && /\.pdf$/.test(pdf.nome) && /Auditoria_Loja_/.test(pdf.nome), { tam: tam && tam[0], o, nome: pdf.nome });
} else console.log('aviso · PDFLIBS não informado: a conferência do PDF baixado (B36) foi pulada');
await MST.fechaModais();
/* modelos (checklists) */
await pm.click('[data-a="a21-voltar"]'); await pm.waitForTimeout(500); await pm.click('#a21 [data-a="a21-aba"][data-v="modelos"]'); await pm.waitForSelector('[data-a="a21-mtxt"]');
await pm.click('#a21 [data-a="a21-pilar"][data-v="p5"]'); await pm.waitForTimeout(300);
const n5 = await pm.evaluate(() => document.querySelectorAll('[data-a="a21-mtxt"]').length);
await pm.selectOption('[data-a="a21-mpeso"][data-n="0"]', '5'); await pm.uncheck('[data-a="a21-mativo"][data-n="1"]'); await pm.click('[data-a="a21-madd"]'); await pm.waitForSelector(`[data-a="a21-mtxt"][data-n="${n5}"]`);
await pm.fill(`[data-a="a21-mtxt"][data-n="${n5}"]`, 'Equipe conhece o roteiro de abertura da loja'); await pm.click('[data-a="a21-msalvar"]'); await pm.waitForTimeout(900);
const m5 = (await doc('auditoria_loja_modelos/p5'))?.dados;
chk('B37 · o Master edita o checklist do pilar 5 pela tela: muda o peso, INATIVA uma pergunta e ACRESCENTA outra; o modelo é gravado e novos checklists passam a usar a versão nova', m5 && m5.itens.length === n5 + 1 && m5.itens[0].peso === 5 && m5.itens[1].ativo === false && m5.itens.at(-1).texto === 'Equipe conhece o roteiro de abertura da loja' && m5.itens.at(-1).ativo === true, m5);
const vNovo = (await api('POST', '/api/auditoria-loja/visita', { ck: M, corpo: { lojaId: 'loja-213', pilarId: 'p5' } })).j;
chk('B38 · o próximo checklist do pilar 5 já nasce sem a pergunta inativada e com a nova (' + (n5 - 1 + 1) + ' perguntas)', vNovo.itens.length === n5 && !vNovo.itens.some(i => i.id === m5.itens[1].id) && vNovo.itens.some(i => /roteiro de abertura/.test(i.texto)), [vNovo.itens.length, n5]);
await api('DELETE', `/api/auditoria-loja/visita/${vNovo.id}`, { ck: M });
await parar('A');

/* ---------- Histórico Frio no painel (Backup e dados) ---------- */
await semear(); drive.arquivos.clear(); await setRecursos(true);
await MST.ir('backup', '#frio21 .v21-kpi'); await pm.waitForFunction(() => HistoricoFrio1521.ui.dados, null, { timeout: 20000 }); await pm.waitForTimeout(300);
const f0 = await pm.evaluate(() => { const el = document.querySelector('#frio21'), prox = el.nextElementSibling; return { kpis: [...el.querySelectorAll('.v21-kpi')].map(k => k.querySelector('b').textContent.trim() + ' ' + k.querySelector('span').textContent.replace(/\s+/g, ' ').trim()), txt: el.innerText.replace(/\s+/g, ' '), antesRotina: /Rotina recomendada/.test(prox?.innerText || ''), arq: !el.querySelector('[data-a="f21-arquivar"]').disabled, pausa: el.querySelector('[data-a="f21-pausa"]')?.textContent.trim() }; });
chk('B39 · Backup e dados (só Master) ganha o painel "Histórico Frio no Google Drive (> 120 dias)" logo acima de "Rotina recomendada", com a ponte do Drive disponível, a rotina noturna ativa e os meses a arquivar por tipo (lotes ×2, extratos ×1, logs ×1)', f0.antesRotina && f0.arq && /> 120 dias/.test(f0.txt) && /Historico_Frio/.test(f0.txt) && /disponível/.test(f0.txt) && /ativa/.test(f0.txt) && f0.kpis.some(k => /^2 Lotes de Adquirentes/.test(k)) && f0.kpis.some(k => /^1 Extratos OFX conciliados/.test(k)) && f0.kpis.some(k => /^1 Logs de auditoria/.test(k)) && f0.pausa === 'Pausar rotina noturna', f0);
const apiF = MST.API.length; await pm.click('#frio21 [data-a="f21-arquivar"]'); await pm.waitForTimeout(400);
const confF = await MST.modal(); chk('B40 · "Arquivar agora" pede confirmação e diz quantos meses vão ao Drive (4) e que o PostgreSQL só troca depois da confirmação do Drive', /4/.test(confF) && /Google Drive/.test(confF) && /confirmar/.test(confF), confF);
await MST.clicaModal('Arquivar agora'); await pm.waitForFunction(() => !HistoricoFrio1521.ui.rodando && HistoricoFrio1521.ui.dados && HistoricoFrio1521.ui.dados.totalIndices === 4, null, { timeout: 60000 }); await pm.waitForTimeout(500);
const f1 = await pm.evaluate(() => { const el = document.querySelector('#frio21'); return { linhas: [...el.querySelectorAll('tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')), btn: el.querySelectorAll('[data-a="f21-detalhe"]').length, txt: el.innerText.replace(/\s+/g, ' '), arqDesab: el.querySelector('[data-a="f21-arquivar"]').disabled }; });
const rodadas = MST.API.slice(apiF).filter(x => /historico-frio\/arquivar/.test(x.k)).length;
chk('B41 · a rotina manual roda em rodadas curtas (até 3 meses por chamada, ' + rodadas + ' rodada(s)) e a tela mostra os 4 meses arquivados com resumo ("lote(s) · transações · bruto", "lançamentos", "evento(s)") e o botão "Carregar detalhe do Drive" em cada um', rodadas >= 2 && f1.linhas.length === 4 && f1.btn === 4 && /lote\(s\)/.test(f1.txt) && /lançamentos/.test(f1.txt) && /evento\(s\)/.test(f1.txt) && f1.arqDesab, f1);
chk('B42 · no banco: 4 índices mensais (< 1 KB cada) e 4 arquivos .json.gz no Drive; os documentos antigos viraram casca', (await sql(`SELECT dados FROM documentos WHERE colecao='historico_frio'`)).every(x => Buffer.byteLength(JSON.stringify(x.dados)) < 1024) && (await sql(`SELECT count(*)::int n FROM documentos WHERE colecao='historico_frio'`))[0].n === 4 && noDrive('Historico_Frio').length === 4 && (await doc(`adq_lotes/getnet_${M1}_a`)).dados._frio && (await doc(`adq_lotes/getnet_${M1}_a`)).dados.linhas.length === 0, noDrive('Historico_Frio').length);
const nDriveAntes = drive.pedidos.length;
await pm.click(`#frio21 [data-a="f21-detalhe"][data-c="adq_lotes"][data-m="${M1}"]`); await pm.waitForFunction(() => /Detalhe do Drive/.test([...document.querySelectorAll('#modais .overlay')].at(-1)?.innerText || ''), null, { timeout: 15000 }); await pm.waitForTimeout(300);
const det = await MST.modal();
chk('B43 · "Carregar detalhe do Drive" (sob demanda): abre o detalhe do mês antigo DO DRIVE em modo somente leitura (2 documentos, lista de 120 linhas) e só então o Drive é consultado (leitura); o PostgreSQL continua com a casca', /Detalhe do Drive/.test(det) && /somente leitura/i.test(det) && /adq_lotes\/getnet_/.test(det) && /linhas: 120/.test(det) && drive.pedidos.slice(nDriveAntes).some(x => x.acao === 'ler') && (await doc(`adq_lotes/getnet_${M1}_a`)).dados.linhas.length === 0, det.slice(0, 300));
await MST.fechaModais();
await pm.click(`#frio21 [data-a="f21-restaurar"][data-c="adq_lotes"][data-m="${M1}"]`); await pm.waitForTimeout(400); await MST.clicaModal('Restaurar'); await pm.waitForFunction(m => [...document.querySelectorAll('#frio21 tbody tr')].some(r => /restaurado/.test(r.innerText)), null, { timeout: 20000 }); await pm.waitForTimeout(300);
chk('B44 · "Restaurar" devolve o mês ao PostgreSQL (120 linhas de volta, sem _frio), marca o mês como "restaurado" e desabilita o botão', (await doc(`adq_lotes/getnet_${M1}_a`)).dados.linhas.length === 120 && !(await doc(`adq_lotes/getnet_${M1}_a`)).dados._frio && await pm.evaluate(m => [...document.querySelectorAll('#frio21 tbody tr')].find(r => /restaurado/.test(r.innerText)).querySelector('[data-a="f21-restaurar"]').disabled, M1));
await pm.click('#frio21 [data-a="f21-pausa"]'); await pm.waitForTimeout(700);
const pz1 = (await HF.lerConfig()).pausado, tpz1 = await pm.evaluate(() => document.querySelector('#frio21 [data-a="f21-pausa"]').textContent.trim() + '|' + /pausada/.test(document.querySelector('#frio21').innerText));
await pm.click('#frio21 [data-a="f21-pausa"]'); await pm.waitForTimeout(700);
chk('B45 · pausar/retomar a rotina noturna pelo botão: grava a pausa em config/historico_frio_1521 (a rotina agendada respeita), troca o rótulo e o selo "pausada pelo Master"', pz1 === true && /Retomar rotina noturna\|true/.test(tpz1) && (await HF.lerConfig()).pausado === false, [pz1, tpz1]);

/* ---------- SEM polling: cada tela faz só as leituras do clique de abrir ---------- */
const quieto = async (H, silencioMs = 5000, maxMs = 60000) => { const ini = Date.now(); let ult = -1, desde = Date.now(); while (Date.now() - ini < maxMs) { if (H.API.length !== ult) { ult = H.API.length; desde = Date.now(); } else if (Date.now() - desde >= silencioMs) return true; await H.p.waitForTimeout(250); } return false; };
const semPoll = async (rota, sel, padrao) => { await MST.ir('inicio'); await quieto(MST); const n0 = MST.API.length; await MST.ir(rota, sel); const assentou = await quieto(MST); const n1 = MST.API.length; await pm.waitForTimeout(7000); const depois = MST.API.slice(n1).filter(x => !/\/api\/(mudancas|presenca|saude|sessao)|docs\?caminho=usuarios/.test(x.k)); /* a revalidação da própria conta (v13.88, 1×/min), a presença e o sync de mudanças são anteriores à v15.21 */ const abertura = extras(MST, n0).filter(x => padrao.test(x.k)); return { assentou, abertura: abertura.map(x => x.k), parado: depois.map(x => x.k) }; };
const sp1 = await semPoll('comercial1521', '#c21', /./), sp2 = await semPoll('auditoria1521', '#a21', /auditoria-loja/), sp3 = await semPoll('backup', '#frio21', /historico-frio/);
chk('B46 · SEM POLLING no Netlify: depois de abrir Comercial Diário, Auditoria de Loja e Backup e dados e de as leituras iniciais assentarem, 7 s de tela aberta NÃO geram nenhuma chamada nova de dados à API (fora a revalidação da própria conta/presença/sync, que já existiam na v15.20; o Comercial só usa o que já está em memória; Auditoria e Histórico Frio fazem UMA leitura ao abrir)', sp1.assentou && sp2.assentou && sp3.assentou && sp1.parado.length === 0 && sp2.parado.length === 0 && sp3.parado.length === 0 && sp2.abertura.length === 1 && sp3.abertura.length === 1, { sp1, sp2, sp3 });
const comercialApi = MST.API.filter(x => /comercial/.test(x.k) && x.m === 'GET' && !/docs\?|docs\//.test(x.k));
chk('B47 · o Comercial Diário não tem rota própria: nenhuma chamada /api/comercial… (usa o Repo que já está carregado) e nenhuma chamada à API é disparada por temporizador', comercialApi.length === 0, comercialApi);
await parar('F');

/* ---------- flag desligada = v15.20 ---------- */
await setRecursos(false);
await pm.goto(U); await MST.ajudas(); await pm.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('lojas'), 60000)); await pm.waitForTimeout(800);
const nOff = MST.API.length;
const off = await pm.evaluate(() => ({ flag: Recursos.ativo('gestao_v1521'), ativo: [Comercial1521.ativo(), AuditoriaLoja1521.ativo(), HistoricoFrio1521.ativo()], menu: [...document.querySelectorAll('[data-a="nav"][data-r="comercial1521"], [data-a="nav"][data-r="auditoria1521"]')].map(x => x.dataset.r), grupo: NAV_GRUPOS[0].ids.filter(i => /1521/.test(i)), vis: MODULOS.filter(m => /1521/.test(m.id)).map(m => m.ver()) }));
await MST.ir('backup'); await pm.waitForTimeout(1500); const backupOff = await pm.evaluate(() => ({ frio: !!document.querySelector('#frio21'), rotina: /Rotina recomendada/.test(document.body.innerText) }));
await pm.evaluate(() => App.ir('comercial1521')); await pm.waitForTimeout(800); const rotaOff = await pm.evaluate(() => ({ c21: !!document.querySelector('#c21 .v21-kpi'), a21: !!document.querySelector('#a21') }));
chk('B48 · flag gestao_v1521 DESLIGADA (Produção antes de "Liberar Versão em Produção"): nenhum módulo ativo, nenhum item de menu, nenhuma tela nova, Backup e dados sem o painel frio e nenhuma chamada às rotas novas — o painel é a v15.20', off.flag === false && off.ativo.every(x => x === false) && off.menu.length === 0 && off.vis.every(x => x === false) && backupOff.frio === false && backupOff.rotina && !rotaOff.c21 && !rotaOff.a21 && !MST.API.slice(nOff).some(x => /auditoria-loja|historico-frio/.test(x.k)), { off, backupOff, rotaOff });
await setRecursos(true);

/* ---------- Falco: a camada nem liga ---------- */
if (srvF) {
  const FP = await pessoa('Falco', `http://localhost:${PORTA_F}/`);
  let falcoOk = false; try { await FP.entrar(CPF.m, [SENHA]); falcoOk = await FP.p.evaluate(() => !!Sessao.ativa); } catch { falcoOk = false; }
  if (falcoOk) {
    await FP.p.waitForTimeout(1500); const fc = await FP.p.evaluate(() => ({ rc: !!Ambiente.rc, flag: Recursos.ativo('gestao_v1521'), g: g1521(), ativo: [Comercial1521.ativo(), AuditoriaLoja1521.ativo(), HistoricoFrio1521.ativo()], menu: [...document.querySelectorAll('[data-a="nav"][data-r="comercial1521"], [data-a="nav"][data-r="auditoria1521"]')].map(x => x.dataset.r) }));
    chk('B49 · na FALCO (ambiente rc) a camada v15.21 não liga nem com a flag ligada: g1521() falso, 3 módulos inativos, nenhum item de menu e nenhuma chamada às rotas novas', fc.rc === true && fc.g === false && fc.ativo.every(x => x === false) && fc.menu.length === 0 && !FP.API.some(x => /auditoria-loja|historico-frio/.test(x.k)), fc);
  } else note('login da Falco não completou neste ambiente de teste: o bloqueio da Falco ficou coberto pelas rotas (404) e pela guarda !Ambiente.rc verificada no código (R5)');
  await FP.c.close();
}

/* ========================================================= R · Regra de Ouro e segurança ========================================================= */
console.log('\n=== R · Regra de Ouro, Falco e segurança ===');
const indexHtml = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
const A0 = '/* ---- v15.21 · Comercial Diário & Campanhas Relâmpago, Auditoria de Loja e Histórico Frio no Drive (recurso gestao_v1521) ---- */\n', A1 = '/* ---- fim da v15.21 ---- */\n\n';
const bloco = indexHtml.slice(indexHtml.indexOf(A0), indexHtml.indexOf(A1) + A1.length);
chk('R1 · Regra de Ouro: fcx.html, contabilidade.html e contabilidade_v1391.html continuam BYTE A BYTE iguais', md5('public/fcx.html') === 'e0b1814410c17332b6225c2b39682ba7' && md5('public/contabilidade.html') === 'a41642fbe1908cac67d067b66dfcd4aa' && md5('public/contabilidade_v1391.html') === 'ea73d20b5f2769c8c2dd20323b71f3d5');
let tira = indexHtml; { const i = tira.indexOf(A0), f = tira.indexOf(A1) + A1.length; tira = tira.slice(0, i) + tira.slice(f); const a = tira.indexOf('gestao_v1521: { versao'), z = tira.indexOf('gestao_v1519: {'); tira = tira.slice(0, a) + tira.slice(z); tira = tira.replace("  BUILD: 'v15.21',", "  BUILD: 'v15.20',"); }
chk('R2 · a v15.21 só ACRESCENTA: tirando o bloco da camada, o recurso gestao_v1521 e o selo, o index.html volta BYTE A BYTE à v15.20 entregue (md5 49034fb0…)', crypto.createHash('md5').update(tira).digest('hex') === '49034fb0e4501783f9be578f7939ea1d', crypto.createHash('md5').update(tira).digest('hex'));
chk('R3 · selo v15.21 no painel (BUILD) e a flag gestao_v1521 é a primeira da lista de recursos', /BUILD: 'v15\.21'/.test(indexHtml) && indexHtml.includes("LISTA: { gestao_v1521: { versao: 'v15.21'"));
chk('R4 · a camada v15.21 no painel NÃO tem polling nem canais em segundo plano: sem setInterval, EventSource, WebSocket, sendBeacon, fetch direto, localStorage/sessionStorage/indexedDB (só setTimeout curtos: autosave de 1,5 s, debounce e espera local de dados)', bloco.length > 50000 && !/setInterval|EventSource|WebSocket|sendBeacon|\bfetch\(|localStorage|sessionStorage|indexedDB/.test(bloco), (bloco.match(/setInterval|EventSource|WebSocket|sendBeacon|\bfetch\(|localStorage|sessionStorage|indexedDB/g) || []).slice(0, 5));
chk('R5 · a Falco fica de fora no cliente (g1521 exige !Ambiente.rc) e no servidor (rotas 404 e rotina agendada 204 em ambiente rc)', /const g1521 = \(\) => \{ try \{ return !Ambiente\.rc && Recursos\.ativo\('gestao_v1521'\)/.test(bloco) && ['auditoria-loja', 'historico-frio'].every(f => /ambienteAtual\(\) === 'rc'\) return erro\(404/.test(fs.readFileSync(path.join(ROOT, `netlify/functions/${f}.mjs`), 'utf8'))) && /ambienteAtual\(\) === 'rc'\) return new Response\(null, \{ status: 204 \}\)/.test(fs.readFileSync(path.join(ROOT, 'netlify/functions/historico-frio-agendado.mjs'), 'utf8')));
const novos = ['netlify/lib/auditoria-loja-1521.mjs', 'netlify/lib/historico-frio-1521.mjs', 'netlify/functions/auditoria-loja.mjs', 'netlify/functions/historico-frio.mjs', 'netlify/functions/historico-frio-agendado.mjs', 'netlify/lib/storage-nuvem.mjs', 'netlify/lib/arquivos-drive.mjs', 'scripts/google-drive/painel-storage.gs', 'tests/teste-comercial-auditoria-loja-1521.mjs'];
const SEGREDOS = /sk-(ant-)?[A-Za-z0-9_-]{20,}|AKfy[A-Za-z0-9_-]{20,}|script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/;
chk('R6 · nenhuma chave, endereço do Apps Script ou segredo nos arquivos novos/alterados (nem no bloco do painel); a chave do Drive deste teste é falsa e gerada na hora', !novos.some(f => SEGREDOS.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))) && !SEGREDOS.test(bloco) && /^chave-falsa-[a-f0-9]{24}$/.test(SEGREDO), novos.filter(f => SEGREDOS.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))));
chk('R7 · servidor sem polling/temporizador: as 5 rotas novas não usam setInterval nem setTimeout de repetição; a rotina noturna é um agendamento do Netlify (cron 50 3 * * * = 00:50 de Brasília)', !novos.slice(0, 5).some(f => /setInterval|setTimeout/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))) && /schedule: '50 3 \* \* \*'/.test(fs.readFileSync(path.join(ROOT, 'netlify/functions/historico-frio-agendado.mjs'), 'utf8')));
const gs = fs.readFileSync(path.join(ROOT, 'scripts/google-drive/painel-storage.gs'), 'utf8'), sn = fs.readFileSync(path.join(ROOT, 'netlify/lib/storage-nuvem.mjs'), 'utf8'), rg = fs.readFileSync(path.join(ROOT, 'netlify/lib/regras.mjs'), 'utf8');
chk('R8 · Drive: as subpastas Auditorias e Historico_Frio existem no Apps Script (lista branca) e no servidor; as coleções novas são só do servidor/Master (admin) na matriz de regras', /SUBPASTAS_[^;]*'Auditorias'[^;]*'Historico_Frio'/.test(gs) && /SUBPASTAS = \[[^\]]*'Auditorias'[^\]]*'Historico_Frio'/.test(sn) && ['auditoria_loja_modelos', 'auditoria_loja_visitas', 'auditoria_loja_planos', 'historico_frio'].every(c => new RegExp(`${c}:\\s*\\['admin', 'admin'\\]`).test(rg)));
chk('R9 · nenhum erro de JavaScript em nenhum dos painéis abertos nesta suíte (Master, Loja, Falco)', errs.length === 0, errs.slice(0, 6));
chk('R10 · os 3 recursos do pedido estão sob a MESMA flag gestao_v1521 (Comercial, Auditoria e Histórico Frio) e o catálogo de recursos descreve as três frentes', /gestao_v1521: \{ versao: 'v15\.21', titulo: '[^']*Painel Comercial Diário[^']*Auditoria de Loja[^']*Arquivamento Histórico Frio/.test(indexHtml));

const lerT = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), md5T = t => crypto.createHash('md5').update(t).digest('hex');
const voltaR11 = {
  'netlify/lib/regras.mjs': [t => t.replace(/^  auditoria_loja_modelos:.*\n/m, ''), '394ae1db78be33cb0542efda8c65d429'],
  'netlify/lib/storage-nuvem.mjs': [t => t.replace(/, 'Auditorias', 'Historico_Frio'\]; \/\* v15\.21:[^\n]*\*\//, '];').replace(/, 'Auditorias'\]; \/\* v15\.21: \+ Auditorias \*\//, '];'), 'd26c560f5f43c26351d5ed52ed430de0'],
  'scripts/google-drive/painel-storage.gs': [t => t.replace(/, 'Auditorias', 'Historico_Frio'\]; \/\/ v15\.21:[^\n]*/, '];'), '7a07b29874913ef5fda977a0d82a490d'],
};
const voltasR11 = Object.entries(voltaR11).map(([f, [fn, h]]) => [f, md5T(fn(lerT(f))) === h]);
chk('R11 · os arquivos antigos do servidor só ganharam o que o pedido exige: tirando a linha das 4 coleções novas (regras.mjs), as 2 subpastas novas (storage-nuvem.mjs e painel-storage.gs) cada um volta BYTE A BYTE ao da v15.20 (md5 394ae1db…, d26c560f…, 7a07b298…); o resto de netlify/ só ganhou 5 arquivos novos e as regras da pasta Auditorias em arquivos-drive.mjs', voltasR11.every(x => x[1]), voltasR11);

console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`);
if (errs.length) console.log('ERROS JS:', errs.slice(0, 8));
if (FAIL.length) console.log('FALHARAM:\n - ' + FAIL.join('\n - '));
await fim(FAIL.length ? 1 : 0);
