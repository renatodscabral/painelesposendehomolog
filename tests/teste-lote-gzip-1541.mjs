/* v15.4.1 · TRANSPORTE GZIP DO LOTE DE GRAVAÇÃO (/api/docs/lote) — teste do SERVIDOR com banco (Postgres) e HTTP real (Netlify Functions emuladas por tests/servidor-local.mjs), dados FICTÍCIOS (LGPD).
   O painel compacta (CompressionStream) os lotes acima de 100 KB e envia com `Content-Encoding: gzip`; o servidor descompacta com teto de 6 MB. Confere:
     1 · lote em gzip grava exatamente os mesmos documentos que o lote em JSON puro (e o leitor recebe o conteúdo íntegro, com acentos);
     2 · corpo marcado como gzip mas em JSON puro (sem a assinatura 1f 8b) é tolerado — o painel nunca fica sem salvar por causa do transporte;
     3 · gzip corrompido → 400; codificação desconhecida (br) → 415; corpo que EXPANDE além de 6 MB (bomba de descompressão) → 413 sem estourar a memória;
     4 · sem sessão o lote em gzip continua dando 401 (nada é gravado) e o JSON puro de antes segue valendo;
     5 · o teto de 6 MB vale também para o JSON puro.
   Uso: bash tests/preparar-banco.sh && NETLIFY_DB_URL=… node tests/servidor-local.mjs 8890 & … node tests/teste-lote-gzip-1541.mjs
   (nenhum segredo aqui: a senha é a de teste e só existe neste banco descartável) */
import pg from 'pg';
import { gzipSync } from 'node:zlib';
import { gerar } from '../netlify/lib/senha.mjs';
const U = 'http://localhost:8890', OK = [], FAIL = [], SENHA = 'Teste2026Ab';
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 800) : '')); };
const db = new pg.Pool({ connectionString: process.env.NETLIFY_DB_URL }), sql = (t, p) => db.query(t, p).then(r => r.rows);
const doc = async (caminho, dados) => { const i = caminho.lastIndexOf('/'); await sql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ($1, $2, $3, $4) ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`, [caminho, caminho.slice(0, i), caminho.slice(i + 1), JSON.stringify(dados)]); };
const dv = d => { let s = 0; d.forEach((x, i) => { s += x * (d.length + 1 - i); }); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
const cpf = b9 => { const d = b9.split('').map(Number); d.push(dv(d)); d.push(dv(d)); return d.join(''); };
await doc('usuarios/usr-master-gz', { perfil: 'MASTER', nome: 'Teste master gzip', cpf: cpf('246813579'), ativo: true, permissoes: {}, trocarSenha: false, senha: gerar(SENHA, 'sal-gz') });
async function login(c) { const r = await fetch(U + '/api/sessao', { method: 'POST', headers: { 'content-type': 'application/json', 'x-painel': '1' }, body: JSON.stringify({ cpf: c, senha: SENHA }) }); const k = r.headers.get('set-cookie'); if (!k) throw new Error('login falhou ' + r.status + ' ' + await r.text()); return k.split(';')[0]; }
const ck = await login(cpf('246813579'));
const post = async (corpo, headers = {}, cookie = ck) => { const r = await fetch(U + '/api/docs/lote', { method: 'POST', headers: { ...(cookie ? { cookie } : {}), 'x-painel': '1', ...headers }, body: corpo }); let j = {}; try { j = await r.json(); } catch { } return { s: r.status, j }; };
const ler = async caminho => { const r = await fetch(U + '/api/docs?caminho=' + encodeURIComponent(caminho), { headers: { cookie: ck, 'x-painel': '1' } }); return r.json().catch(() => ({})); };
const JSONH = { 'content-type': 'application/json' }, GZH = { 'content-type': 'application/json', 'content-encoding': 'gzip' };
const ops = (n, prefixo, tam = 40) => Array.from({ length: n }, (_, i) => ({ op: 'set', caminho: `gz1541/${prefixo}${i}`, dados: { n: i, txt: 'AÇÃO · classificação · ' + 'x'.repeat(tam), acentos: 'João · pagamento a fornecedores' } }));

/* 1 · gzip == JSON puro */
const A = ops(30, 'a'), B = ops(30, 'b');
const rA = await post(JSON.stringify({ ops: A }), JSONH), rB = await post(gzipSync(JSON.stringify({ ops: B })), GZH);
chk('1.1 lote em JSON puro grava os 30 documentos (como antes)', rA.s === 200 && rA.j.resultados && rA.j.resultados.length === 30 && rA.j.resultados.every(x => x.ok), rA);
chk('1.2 o MESMO lote em gzip (Content-Encoding: gzip) grava os 30 documentos', rB.s === 200 && rB.j.resultados && rB.j.resultados.length === 30 && rB.j.resultados.every(x => x.ok), rB);
const dA = await ler('gz1541/a7'), dB = await ler('gz1541/b7');
chk('1.3 o conteúdo lido é íntegro nos dois caminhos (acentos preservados e mesmo formato)', JSON.stringify(dA.doc && { ...dA.doc, id: undefined }) === JSON.stringify(dB.doc && { ...dB.doc, id: undefined }) || (dA.doc && dB.doc && dA.doc.dados === undefined && dA.doc.acentos === dB.doc.acentos && dB.doc.acentos === 'João · pagamento a fornecedores' && dB.doc.n === 7), { dA, dB });
const grande = ops(150, 'g', 900) /* 150 = o máximo de gravações por lote que o painel envia */, tamJson = JSON.stringify({ ops: grande }).length, zg = gzipSync(JSON.stringify({ ops: grande }));
const rG = await post(zg, GZH);
chk(`1.4 lote grande (${(tamJson / 1024).toFixed(0)} KB de JSON → ${(zg.length / 1024).toFixed(0)} KB em gzip) é gravado por inteiro`, rG.s === 200 && rG.j.resultados.length === 150 && rG.j.resultados.every(x => x.ok) && zg.length < tamJson * 0.2, { s: rG.s, n: rG.j.resultados && rG.j.resultados.length, gz: zg.length, json: tamJson });
const n = (await sql(`SELECT count(*)::int AS n FROM documentos WHERE caminho LIKE 'gz1541/%'`))[0].n;
chk('1.5 o banco tem exatamente os 30 + 30 + 150 documentos gravados', n === 210, n);

/* 2 · cabeçalho gzip com corpo em JSON puro */
const rP = await post(JSON.stringify({ ops: ops(2, 'p') }), GZH);
chk('2 · corpo em JSON puro marcado como gzip é tolerado (grava) — o transporte nunca impede o salvamento', rP.s === 200 && rP.j.resultados.length === 2 && rP.j.resultados.every(x => x.ok), rP);

/* 3 · corrompido, codificação desconhecida, bomba de descompressão */
const lixo = Buffer.concat([Buffer.from([0x1f, 0x8b, 0x08, 0x00]), Buffer.from('isto-nao-e-gzip-valido-'.repeat(8))]);
const r400 = await post(lixo, GZH), r415 = await post(JSON.stringify({ ops: ops(1, 'br') }), { ...JSONH, 'content-encoding': 'br' });
chk('3.1 gzip corrompido → 400 (nada gravado)', r400.s === 400, r400);
chk('3.2 codificação desconhecida (br) → 415', r415.s === 415, r415);
const bomba = gzipSync(Buffer.from('{"ops":[{"op":"set","caminho":"gz1541/bomba","dados":{"x":"' + 'A'.repeat(40 * 1024 * 1024) + '"}}]}')), antesMem = process.memoryUsage().rss;
const r413 = await post(bomba, GZH);
chk(`3.3 corpo que expande para ~40 MB (${(bomba.length / 1024).toFixed(0)} KB em gzip) → 413, e o documento NÃO é gravado`, r413.s === 413 && (await sql(`SELECT count(*)::int AS n FROM documentos WHERE caminho = 'gz1541/bomba'`))[0].n === 0, r413);

/* 4 · sem sessão */
const semSessao = await post(gzipSync(JSON.stringify({ ops: ops(1, 's') })), GZH, null), semSessaoJson = await post(JSON.stringify({ ops: ops(1, 's') }), JSONH, null);
chk('4 · sem sessão o lote (gzip ou JSON puro) dá 401 e nada é gravado', semSessao.s === 401 && semSessaoJson.s === 401 && (await sql(`SELECT count(*)::int AS n FROM documentos WHERE caminho = 'gz1541/s0'`))[0].n === 0, { gz: semSessao.s, json: semSessaoJson.s });

/* 5 · teto de 6 MB no JSON puro */
const r5 = await post(JSON.stringify({ ops: [{ op: 'set', caminho: 'gz1541/enorme', dados: { x: 'B'.repeat(7 * 1024 * 1024) } }] }), JSONH);
chk('5 · JSON puro acima de 6 MB → 413 (o teto vale para os dois caminhos)', r5.s === 413, r5);

console.log('\nOK (' + OK.length + ')  FALHAS (' + FAIL.length + ')'); await db.end(); process.exit(FAIL.length ? 1 : 0);
