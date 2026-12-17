/* v15.16 · Off-load completo para o Google Drive pessoal + corte máximo de consumo de créditos do Netlify.
   Dados FICTÍCIOS (LGPD). A chave de autenticação do teste é FALSA e gerada na hora (o valor real do STORAGE_SECRET nunca aparece no código, nos testes nem no ZIP).
   O "Google Drive" é um Apps Script simulado em HTTP local (mesmo protocolo de scripts/google-drive/painel-storage.gs: secret + acao enviar/ler/remover/ping, SHA-256, pasta/subpasta).
   Uso, com um Postgres local:  bash tests/preparar-banco.sh && NETLIFY_DB_URL=postgres://… node tests/teste-gdrive-economia-1516.mjs
   (o teste sobe os próprios servidores: o Apps Script simulado e um painel local com as variáveis STORAGE_*; não depende do servidor 8890)
   Cobre: (a) envio ao Drive com separação por STORAGE_PASTA_CLIENTE (Contratos / Viagens / Retaguarda / Backups), conferência de integridade, fallback silencioso no Postgres, anexos antigos legíveis, nova tentativa noturna;
   (b) retenção de pontos de backup no Postgres com o Drive ativo (v15.16: 3; v15.20: só o 1 mais recente) + envio dos anteriores e do ponto do dia ao Drive (só apaga depois do "ok": true do Drive; teto sem Drive);
   (b2) v15.20: vários backups com STORAGE_DRIVER=gdrive → 1 ponto no Postgres e os anteriores em <pasta>/Backups (Esposende · Esposende_Homolog), nada apagado se o Drive falhar, fallback sem Drive e poda segura sem a tabela das cópias;
   (c) curto-circuito do cron de notificações (horário comercial, 204 sem tocar no banco, memória de "sem regra ativa");
   (d) ETag / 304 Not Modified em /api/docs (por usuário, sem vazar dado sensível) e purga de 3 dias do log de mudanças com resync seguro;
   e as peças estáticas (netlify.toml, Regra de Ouro, front 45 s, segredo fora do código). */
import { randomBytes, createHash } from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1200) : '')); };
const md5 = b => createHash('md5').update(b).digest('hex'), sha = b => createHash('sha256').update(b).digest('hex');
const esperar = ms => new Promise(r => setTimeout(r, ms));

/* ------------------------------------------------------------------ "Google Drive" simulado (Apps Script) */
const SEGREDO = 'chave-falsa-' + randomBytes(12).toString('hex');           // só existe durante este teste
const SUB = ['Contratos', 'Viagens', 'Retaguarda', 'Backups', 'Legados', 'Outros'];
const drive = { arquivos: new Map(), pedidos: [], modo: 'ok', recusados: 0, lentoMs: 0 };
let seqId = 0;
const servidorDrive = http.createServer(async (req, res) => {
  const partes = []; for await (const c of req) partes.push(c);
  let corpo = {}; try { corpo = JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { /* vazio */ }
  const resp = (obj, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
  drive.pedidos.push({ acao: corpo.acao, pasta: corpo.pasta, subpasta: corpo.subpasta });
  if (drive.lentoMs) await esperar(drive.lentoMs);
  if (drive.modo === 'fora') return resp({ erro: 'indisponível' }, 503);
  if (drive.modo === 'html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<html>Erro do Google</html>'); }
  if (drive.modo === 'ok-falso') return resp({ ok: false, erro: 'cota do Drive excedida' });   // v15.20: HTTP 200, mas "ok": false
  if (corpo.secret !== SEGREDO) { drive.recusados++; return resp({ ok: false, erro: 'não autorizado' }); }
  if (corpo.acao === 'ping') return resp({ ok: true, pasta: corpo.pasta });
  if (corpo.acao === 'enviar') {
    if (!SUB.includes(corpo.subpasta)) return resp({ ok: false, erro: 'subpasta inválida' });
    const bytes = Buffer.from(corpo.base64 || '', 'base64'), hash = sha(bytes);
    if (corpo.sha256 && corpo.sha256 !== hash) return resp({ ok: false, erro: 'conteúdo corrompido' });
    const id = 'DRV' + String(++seqId).padStart(8, '0') + randomBytes(6).toString('hex');
    drive.arquivos.set(id, { pasta: corpo.pasta, subpasta: corpo.subpasta, nome: corpo.nome, mime: corpo.mime, bytes, lixeira: false });
    return resp({ ok: true, id, url: 'https://drive.google.com/file/d/' + id + '/view', sha256: drive.modo === 'sha-errado' ? '0'.repeat(64) : hash, tamanho: bytes.length });
  }
  const a = drive.arquivos.get(corpo.id);
  if (!a || a.lixeira || a.pasta !== corpo.pasta) return resp({ ok: false, erro: 'arquivo não encontrado' });
  if (corpo.acao === 'ler') return resp({ ok: true, nome: a.nome, mime: a.mime, tamanho: a.bytes.length, base64: a.bytes.toString('base64') });
  if (corpo.acao === 'remover') { a.lixeira = true; return resp({ ok: true }); }
  return resp({ ok: false, erro: 'ação desconhecida' });
});
await new Promise(ok => servidorDrive.listen(8895, '127.0.0.1', ok));
/* O Apps Script real é sempre https; o código só aceita http em loopback com STORAGE_PERMITIR_HTTP_LOCAL=1 (porta de serviço para testes). */
const env = (k, v) => { if (v == null) delete process.env[k]; else process.env[k] = v; };
const URL_DRIVE = 'http://127.0.0.1:8895/exec';

env('STORAGE_WEBHOOK_URL', URL_DRIVE); env('STORAGE_SECRET', SEGREDO); env('STORAGE_DRIVER', 'gdrive'); env('STORAGE_PASTA_CLIENTE', 'Esposende');
env('STORAGE_COOLDOWN_MS', '0'); env('STORAGE_TIMEOUT_MS', '4000'); env('STORAGE_PERMITIR_HTTP_LOCAL', '1'); env('PAINEL_AMBIENTE', 'prod');
env('STORAGE_MIGRAR_ANTIGOS', null);

const db = new pg.Pool({ connectionString: process.env.NETLIFY_DB_URL, max: 6 }), sql = (t, p) => db.query(t, p).then(r => r.rows);
const S = await import('../netlify/lib/storage-nuvem.mjs');
const B = await import('../netlify/lib/backup-nuvem.mjs');
const AD = await import('../netlify/lib/arquivos-drive.mjs');
const E = await import('../netlify/lib/economia-1516.mjs');
const { faxina, reiniciarFaxina } = await import('../netlify/lib/db.mjs');
const { gerar } = await import('../netlify/lib/senha.mjs');
const reiniciarTudo = () => { S.reiniciar(); drive.modo = 'ok'; drive.lentoMs = 0; };

/* ------------------------------------------------------------------ painel local com as variáveis STORAGE_* (processo à parte) */
const PORTA = 8897, U = 'http://localhost:' + PORTA;
const srv = spawn('node', ['tests/servidor-local.mjs', String(PORTA)], { cwd: raiz, env: { ...process.env, NETLIFY_DB_URL: process.env.NETLIFY_DB_URL }, stdio: ['ignore', 'pipe', 'pipe'] });
const logSrv = []; srv.stdout.on('data', d => logSrv.push(String(d))); srv.stderr.on('data', d => logSrv.push(String(d)));
for (let i = 0; i < 60; i++) { try { if ((await fetch(U + '/manifest.json')).ok) break; } catch { /* ainda subindo */ } await esperar(250); }
const sair = async code => { srv.kill(); servidorDrive.close(); await db.end().catch(() => {}); process.exit(code); };

const cpfValido = base => { const d = String(base).split('').map(Number), dv = n => { const r = (d.slice(0, n).reduce((a, x, i) => a + x * (n + 1 - i), 0) * 10) % 11; return r === 10 ? 0 : r; }; d.push(dv(9)); d.push(dv(10)); return d.join(''); };
const SENHA = 'Teste2026Ab', CPF = { m: '52998224725', op: cpfValido('390533447'), loja: cpfValido('111444777') };
const doc = (caminho, dados) => { const i = caminho.lastIndexOf('/'); return sql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados, versao = documentos.versao + 1, atualizado_em = now()`, [caminho, caminho.slice(0, i), caminho.slice(i + 1), JSON.stringify(dados)]); };
const usuario = (id, perfil, cpf) => doc('usuarios/' + id, { perfil, nome: 'Teste ' + id, cpf, ativo: true, permissoes: {}, trocarSenha: false, senha: gerar(SENHA, 'sal-' + id) });
async function entrar(cpf) { const r = await fetch(U + '/api/sessao', { method: 'POST', headers: { 'content-type': 'application/json', 'x-painel': '1' }, body: JSON.stringify({ cpf, senha: SENHA }) }); const c = (r.headers.getSetCookie?.() || []).map(x => x.split(';')[0]).join('; '); return c; }
await usuario('usr-master', 'MASTER', CPF.m); await usuario('usr-op16', 'OPERACIONAL', CPF.op); await usuario('usr-loja16', 'LOJA', CPF.loja);
const M = await entrar(CPF.m), OP = await entrar(CPF.op), LJ = await entrar(CPF.loja);
const api = async (metodo, url, { ck = M, corpo, bruto, cab = {} } = {}) => { const r = await fetch(U + url, { method: metodo, headers: { cookie: ck, 'x-painel': '1', ...(corpo !== undefined && !bruto ? { 'content-type': 'application/json' } : {}), ...cab }, body: corpo === undefined ? undefined : bruto ? corpo : JSON.stringify(corpo) }); const b = Buffer.from(await r.arrayBuffer()); let j = null; try { j = JSON.parse(b.toString('utf8')); } catch { /* binário */ } return { s: r.status, j, b, h: r.headers }; };
/** Envia um arquivo pelo MESMO fluxo do painel (criar → partes de 1 MB → concluir). */
async function enviarArquivo(bytes, { nome = 'doc.pdf', tipo = 'application/pdf', pasta, ck = M } = {}) {
  const MB = 1048576, partes = Math.max(1, Math.ceil(bytes.length / MB)), c = await api('POST', '/api/arquivos', { ck, corpo: { nome, tipo, tamanho: bytes.length, partes, ...(pasta ? { pasta } : {}) } });
  if (c.s !== 201) return { criar: c };
  for (let i = 0; i < partes; i++) { const p = await api('PUT', `/api/arquivos/${c.j.id}/${i}`, { ck, corpo: bytes.subarray(i * MB, (i + 1) * MB), bruto: true }); if (p.s !== 200) return { parte: p }; }
  const f = await api('POST', `/api/arquivos/${c.j.id}/concluir`, { ck, corpo: {} });
  return { id: c.j.id, concluir: f };
}
const linhaArq = async id => (await sql('SELECT id, pasta, drive_id, drive_url, concluido FROM arquivos WHERE id = $1', [id]))[0];
const nPartes = async id => (await sql('SELECT count(*)::int n FROM arquivo_partes WHERE arquivo_id = $1', [id]))[0].n;
const pdf = n => Buffer.concat([Buffer.from('%PDF-1.4\n'), randomBytes(n), Buffer.from('\n%%EOF')]);

/* ================================================================== (a) Google Drive */
console.log('\n=== (a) off-load para o Google Drive ===');
let st = S.estado();
chk('estado(): com WEBHOOK + SECRET o driver padrão é gdrive e a pasta do cliente vem de STORAGE_PASTA_CLIENTE (Esposende)', st.ativo && st.driver === 'gdrive' && st.pasta === 'Esposende', st);
env('STORAGE_PASTA_CLIENTE', null); env('PAINEL_AMBIENTE', 'falco'); chk('sem STORAGE_PASTA_CLIENTE a pasta padrão do ambiente Falco é "Falco"', S.estado().pasta === 'Falco', S.estado());
env('PAINEL_AMBIENTE', 'prod'); chk('…e a dos demais ambientes é "Esposende"', S.estado().pasta === 'Esposende');
env('STORAGE_PASTA_CLIENTE', 'Emporio_Tio_Paulo'); chk('STORAGE_PASTA_CLIENTE=Emporio_Tio_Paulo vale (nome saneado)', S.estado().pasta === 'Emporio_Tio_Paulo'); env('STORAGE_PASTA_CLIENTE', '../../x/Evil*'); chk('nome de pasta com barras/curingas é saneado (sem "/" nem "*")', !/[\\/*]/.test(S.estado().pasta), S.estado());
env('STORAGE_PASTA_CLIENTE', 'Esposende');
env('STORAGE_DRIVER', 'postgres'); chk('STORAGE_DRIVER=postgres desliga o Drive na hora (fallback total)', S.estado().ativo === false && !S.disponivel()); env('STORAGE_DRIVER', 'gdrive');
const wh = process.env.STORAGE_WEBHOOK_URL; env('STORAGE_WEBHOOK_URL', null); chk('sem STORAGE_WEBHOOK_URL (ou sem chave) o Drive fica desligado mesmo com STORAGE_DRIVER=gdrive', S.estado().ativo === false); env('STORAGE_WEBHOOK_URL', wh);

drive.pedidos.length = 0;
let r1 = await S.enviar({ subpasta: 'Contratos', nome: 'contrato-teste.pdf', mime: 'application/pdf', bytes: pdf(2000) });
chk('enviar(): o Drive confirma ID, tamanho e SHA-256 e o arquivo cai em Esposende/Contratos', r1.ok && drive.arquivos.get(r1.id)?.pasta === 'Esposende' && drive.arquivos.get(r1.id)?.subpasta === 'Contratos', r1);
const logs = []; const w0 = console.warn; console.warn = (...a) => logs.push(a.join(' '));
drive.modo = 'sha-errado'; let r2 = await S.enviar({ subpasta: 'Viagens', nome: 'x.pdf', mime: 'application/pdf', bytes: pdf(500) }); drive.modo = 'ok';
chk('se o Drive devolve outro SHA-256 o envio é tratado como FALHA (nada é apagado do Postgres por causa dele)', r2.ok === false && /SHA-256/.test(r2.motivo || ''), r2);
drive.modo = 'html'; let r3 = await S.enviar({ subpasta: 'Viagens', nome: 'x.pdf', mime: 'application/pdf', bytes: pdf(500) }); drive.modo = 'fora'; let r4 = await S.enviar({ subpasta: 'Viagens', nome: 'x.pdf', mime: 'application/pdf', bytes: pdf(500) }); drive.modo = 'ok';
chk('resposta HTML do Google e HTTP 503 → { ok: false } sem lançar erro', r3.ok === false && r4.ok === false, [r3, r4]);
env('STORAGE_SECRET', 'outra-chave-errada'); let r5 = await S.enviar({ subpasta: 'Viagens', nome: 'x.pdf', mime: 'application/pdf', bytes: pdf(500) }); env('STORAGE_SECRET', SEGREDO);
console.warn = w0;
chk('chave errada → o Apps Script recusa ("não autorizado") e nada é gravado', r5.ok === false && drive.recusados >= 1, r5);
chk('o log de falhas nunca traz a chave, o endereço do Apps Script nem o conteúdo', logs.length >= 3 && !logs.some(l => l.includes(SEGREDO) || l.includes('outra-chave-errada') || l.includes('127.0.0.1') || l.includes(':8895')), logs);
env('STORAGE_COOLDOWN_MS', '60000'); S.reiniciar(); drive.modo = 'fora'; await S.enviar({ subpasta: 'Viagens', nome: 'x', mime: 'application/pdf', bytes: pdf(100) }); drive.modo = 'ok';
const antes = drive.pedidos.length; const rc = await S.enviar({ subpasta: 'Viagens', nome: 'x', mime: 'application/pdf', bytes: pdf(100) });
chk('depois de uma falha de ENVIO o Drive "descansa" (60 s): a tentativa seguinte nem sai do servidor (não gasta espera)', rc.ok === false && drive.pedidos.length === antes && !S.disponivel(), rc);
env('STORAGE_COOLDOWN_MS', '0'); reiniciarTudo();
let lido = await S.ler(r1.id); chk('ler(): devolve exatamente os bytes enviados', lido.ok && lido.bytes.length > 2000 && sha(lido.bytes) === sha(drive.arquivos.get(r1.id).bytes), lido.ok);
chk('ler() com ID mal formado / de outro cliente não chega ao Drive', (await S.ler('../x')).ok === false);
const rm = await S.remover(r1.id); chk('remover(): vai para a lixeira (recuperável) e some da leitura', rm.ok && drive.arquivos.get(r1.id).lixeira && (await S.ler(r1.id)).ok === false);

/* --- pelo painel (HTTP): /api/arquivos --- */
const meu = { Contratos: pdf(3000), Viagens: pdf(4000), Retaguarda: pdf(5000) };
const ids = {};
for (const [pasta, bytes] of Object.entries(meu)) {
  const r = await enviarArquivo(bytes, { nome: pasta.toLowerCase() + '.pdf', pasta }); ids[pasta] = r.id;
  const l = await linhaArq(r.id), a = drive.arquivos.get(l?.drive_id);
  chk(`anexo de ${pasta}: concluir devolve drive:true, o arquivo está em Esposende/${pasta}, as partes saíram do Postgres e o banco guarda só ID + link`, r.concluir?.s === 200 && r.concluir.j.drive === true && a?.pasta === 'Esposende' && a?.subpasta === pasta && await nPartes(r.id) === 0 && /^DRV/.test(l.drive_id) && /drive\.google\.com/.test(l.drive_url) && l.pasta === pasta, [r.concluir, l]);
  const g = await api('GET', '/_blob/' + r.id);
  chk(`GET /_blob/<id> de ${pasta} serve do Drive o mesmo arquivo (bytes idênticos, tipo e nome preservados)`, g.s === 200 && sha(g.b) === sha(bytes) && g.h.get('content-type') === 'application/pdf' && /filename/.test(g.h.get('content-disposition') || ''), [g.s, g.b.length]);
}
chk('o link do Drive nunca é entregue ao navegador (a resposta do concluir só traz /_blob/<id>)', !JSON.stringify((await enviarArquivo(pdf(800), { pasta: 'Viagens' })).concluir.j).includes('drive.google'));
const grande = randomBytes(2.6 * 1048576), rg = await enviarArquivo(grande, { nome: 'foto.jpg', tipo: 'image/jpeg', pasta: 'Contratos' });
chk('arquivo de 2,6 MB (3 partes de 1 MB) é montado no servidor, enviado inteiro e volta idêntico', rg.concluir?.j?.drive === true && sha((await api('GET', '/_blob/' + rg.id)).b) === sha(grande));
const sem = await enviarArquivo(pdf(700), {}); chk('cliente sem "pasta" cai na subpasta Outros (nunca perde o arquivo)', drive.arquivos.get((await linhaArq(sem.id)).drive_id)?.subpasta === 'Outros');
const inv = await api('POST', '/api/arquivos', { corpo: { nome: 'a.pdf', tipo: 'application/pdf', tamanho: 10, partes: 1, pasta: '../../Meu Drive' } }); chk('pasta fora da lista (../../) é ignorada — nunca vira caminho no Drive', inv.s === 201 && (await linhaArq(inv.j.id)).pasta === null);
const lj = await api('POST', '/api/arquivos', { ck: LJ, corpo: { nome: 'a.pdf', tipo: 'application/pdf', tamanho: 10, partes: 1, pasta: 'Retaguarda' } }); chk('perfil Loja não anexa documentos da Retaguarda (403) — mesma regra de quem grava Faltas/DVC', lj.s === 403, lj.j);
const op2 = await api('POST', '/api/arquivos', { ck: OP, corpo: { nome: 'a.pdf', tipo: 'application/pdf', tamanho: 10, partes: 1, pasta: 'Retaguarda' } }); chk('Operacional (nível de gravação em Faltas) anexa termos da Retaguarda normalmente (201)', op2.s === 201, op2.j);
const lerLj = await api('GET', '/_blob/' + ids.Retaguarda, { ck: LJ }); chk('abrir um termo da Retaguarda segue a regra de LEITURA que já valia para as partes Base64 (quem lê Faltas/DVC abre; Loja lê Faltas como Operacional → 200)', lerLj.s === 200 && sha(lerLj.b) === sha(meu.Retaguarda), lerLj.s);
const lerOp = await api('GET', '/_blob/' + ids.Contratos, { ck: OP }); chk('os anexos de Contratos continuam abrindo para qualquer usuário logado (regra de sempre)', lerOp.s === 200);
chk('sem sessão não abre nada (401)', (await api('GET', '/_blob/' + ids.Contratos, { ck: '' })).s === 401);
const tst = await api('GET', '/api/arquivos/teste'); chk('GET /api/arquivos/teste (Master): drive "ok", pasta Esposende, sem chave nem endereço na resposta', tst.s === 200 && tst.j.drive === 'ok' && tst.j.pasta === 'Esposende' && !JSON.stringify(tst.j).includes(SEGREDO) && !JSON.stringify(tst.j).includes('8895'), tst.j);
chk('…e é só do Master (Operacional → 403)', (await api('GET', '/api/arquivos/teste', { ck: OP })).s === 403);
const sa = await (await fetch(U + '/api/saude')).json(); chk('/api/saude avisa o painel que o Drive está ligado (drive: true) — sem revelar pasta, endereço ou chave', sa.drive === true && !JSON.stringify(sa).includes(SEGREDO) && !JSON.stringify(sa).includes('Esposende/'), sa);

/* --- Drive fora do ar: fallback silencioso no Postgres e nova tentativa depois --- */
drive.modo = 'fora'; const pdfFora = pdf(6000), fo = await enviarArquivo(pdfFora, { nome: 'comprovante.pdf', pasta: 'Viagens' });
const lf = await linhaArq(fo.id);
chk('Drive fora do ar: o envio DÁ CERTO para o usuário (200, sem erro), o arquivo fica nas partes do Postgres e nada aponta para o Drive', fo.concluir.s === 200 && fo.concluir.j.drive === undefined && lf.drive_id === null && await nPartes(fo.id) === 1 && lf.concluido === true, [fo.concluir, lf]);
chk('…e ele abre normalmente (lido do Postgres)', sha((await api('GET', '/_blob/' + fo.id)).b) === sha(pdfFora));
drive.modo = 'sha-errado'; const fs2 = await enviarArquivo(pdf(900), { pasta: 'Contratos' }); chk('Drive devolvendo SHA-256 diferente: o arquivo FICA no Postgres (nunca se apaga sem confirmação)', (await linhaArq(fs2.id)).drive_id === null && await nPartes(fs2.id) === 1);
drive.modo = 'ok'; await sql(`UPDATE arquivos SET criado_em = now() - interval '1 hour' WHERE id = ANY($1)`, [[fo.id, fs2.id]]);
const mig = await AD.migrarPendentes();
chk('rotina noturna (migrarPendentes): com o Drive de volta, os dois arquivos pendentes sobem, as partes saem do Postgres e continuam abrindo', mig.migrados === 2 && (await linhaArq(fo.id)).drive_id && await nPartes(fo.id) === 0 && sha((await api('GET', '/_blob/' + fo.id)).b) === sha(pdfFora), mig);

/* --- compatibilidade retroativa: anexo antigo (sem pasta/drive_id) --- */
const antigo = pdf(1500), idAnt = randomBytes(16).toString('hex');
await sql(`INSERT INTO arquivos (id, nome, tipo, tamanho, partes, concluido, criado_por, criado_em) VALUES ($1, 'antigo.pdf', 'application/pdf', $2, 1, true, 'x', now() - interval '40 days')`, [idAnt, antigo.length]);
await sql('INSERT INTO arquivo_partes (arquivo_id, n, dados) VALUES ($1, 0, $2)', [idAnt, antigo]);
chk('anexo ANTIGO (criado antes da v15.16, só no Postgres) continua abrindo, byte a byte', sha((await api('GET', '/_blob/' + idAnt)).b) === sha(antigo));
const mig2 = await AD.migrarPendentes(); chk('a rotina noturna NÃO mexe nos anexos antigos por conta própria (precisa de STORAGE_MIGRAR_ANTIGOS=1)', mig2.tentados === 0 && (await linhaArq(idAnt)).drive_id === null && await nPartes(idAnt) === 1, mig2);
env('STORAGE_MIGRAR_ANTIGOS', '1'); const mig3 = await AD.migrarPendentes(); env('STORAGE_MIGRAR_ANTIGOS', null);
const la = await linhaArq(idAnt);
chk('com STORAGE_MIGRAR_ANTIGOS=1 o anexo antigo vai para Esposende/Legados, sai do Postgres e segue abrindo idêntico', mig3.migrados >= 1 && drive.arquivos.get(la.drive_id)?.subpasta === 'Legados' && await nPartes(idAnt) === 0 && sha((await api('GET', '/_blob/' + idAnt)).b) === sha(antigo), [mig3, la]);

/* --- leitura com o Drive fora e exclusão --- */
drive.modo = 'fora'; const gOff = await api('GET', '/_blob/' + ids.Contratos); drive.modo = 'ok';
chk('arquivo que mora só no Drive e o Drive não responde: 502 com mensagem clara (sem vazar chave/endereço)', gOff.s === 502 && /Google Drive/.test(gOff.j?.erro || '') && !JSON.stringify(gOff.j).includes(SEGREDO), gOff.j);
const del = await api('DELETE', '/api/arquivos/' + ids.Viagens); chk('DELETE apaga o registro e manda o arquivo para a lixeira do Drive', del.s === 200 && !(await linhaArq(ids.Viagens)) && [...drive.arquivos.values()].filter(a => a.subpasta === 'Viagens' && a.lixeira).length >= 1);
chk('Drive nunca recebeu pedido sem a pasta do cliente certa (todo arquivo guardado está sob "Esposende")', [...drive.arquivos.values()].every(a => a.pasta === 'Esposende'));

/* ================================================================== (b) backups */
console.log('\n=== (b) backups históricos: 1 no Postgres (v15.20) + Drive ===');
reiniciarTudo(); await sql('DELETE FROM painel_backups_drive'); await sql('DELETE FROM painel_backups_historico');
drive.arquivos.clear();
const ponto = async (horasAtras, tipo = 'MANUAL', extra = {}) => (await sql(`INSERT INTO painel_backups_historico (tipo_backup, payload_json, total_registros, versao_painel, tamanho_bytes, sha256, data_hora, preventivo) VALUES ($1, $2::jsonb, 1, 'v15.16', 100, 'x', now() - ($3 || ' hours')::interval, false) RETURNING id`, [tipo, JSON.stringify({ formato: 1, app: 'teste', documentos: [{ caminho: 'lojas/t' + horasAtras, dados: { nome: 'LOJA FICTICIA ' + horasAtras, extra } }] }), String(horasAtras)]))[0].id;
const idsP = []; for (const h of [60, 50, 40, 30, 20, 10]) idsP.push(await ponto(h));
chk('retencao(): com o Drive ligado o Postgres guarda só o 1 ponto mais recente (v15.20; qualquer que seja o recurso gestao_v152)', B.retencao() === 1 && B.retencao(true) === 1 && B.RETENCAO_DRIVE === 1);
env('STORAGE_DRIVER', 'postgres'); chk('…e sem Drive volta ao que era (2 com gestao_v152; 60 sem)', B.retencao(true) === 2 && B.retencao() === 60); env('STORAGE_DRIVER', 'gdrive');
drive.pedidos.length = 0; const d1 = await B.drenar();
const restam = (await sql('SELECT id FROM painel_backups_historico ORDER BY data_hora DESC')).map(r => Number(r.id)), noDrive = [...drive.arquivos.values()];
chk('drenar(): 6 pontos → o Postgres fica só com o MAIS RECENTE e os 5 mais antigos vão para o Drive', restam.length === 1 && JSON.stringify(restam) === JSON.stringify([Number(idsP[5])]) && noDrive.length === 5 && d1.enviados === 5 && d1.podados === 5, [restam, d1]);
chk('os arquivos do Drive estão em Esposende/Backups, compactados (.json.gz) e descompactam para o JSON original', noDrive.every(a => a.pasta === 'Esposende' && a.subpasta === 'Backups' && /\.json\.gz$/.test(a.nome) && JSON.parse(gunzipSync(a.bytes).toString('utf8')).documentos?.[0]?.caminho?.startsWith('lojas/t')), noDrive.map(a => a.nome));
chk('o Postgres guarda só ID + link das cópias (painel_backups_drive) — uma por ponto enviado', (await sql('SELECT count(*)::int n FROM painel_backups_drive'))[0].n === 5 && (await sql(`SELECT count(*)::int n FROM painel_backups_drive WHERE drive_id LIKE 'DRV%' AND drive_url LIKE 'https://%'`))[0].n === 5);
const d1b = await B.drenar(); chk('drenar() de novo não repete nada (idempotente)', d1b.enviados === 0 && d1b.podados === 0 && drive.arquivos.size === 5, d1b);
const li = await B.listar(); chk('listar(): retenção 1, guardados 1 e resumo do Drive (5 cópias)', li.retencao === 1 && li.guardados === 1 && li.drive?.ativo && li.drive.copias === 5 && li.drive.pasta === 'Esposende/Backups', li);

/* ponto do dia (cópia dos diários) pela rotina das 23:59 */
await sql('DELETE FROM painel_backups_historico'); await sql('DELETE FROM painel_backups_drive'); drive.arquivos.clear();
const ag = await B.agendado();
const dia = await sql('SELECT id FROM painel_backups_historico WHERE tipo_backup = $1', ['AUTOMATICO']);
chk('rotina das 23:59 com Drive: cria o ponto e JÁ manda a cópia do dia para Esposende/Backups (sem esperar sair da retenção)', ag.criado === true && ag.drive?.copiaDoDia === true && dia.length === 1 && [...drive.arquivos.values()].some(a => a.subpasta === 'Backups' && a.nome.includes('ponto' + dia[0].id)), ag);
chk('o ponto do dia segue no Postgres (é o mais recente) e a cópia é marcada como diária', (await sql('SELECT count(*)::int n FROM painel_backups_historico'))[0].n === 1 && (await sql('SELECT diario FROM painel_backups_drive'))[0].diario === true);
const ag2 = await B.agendado(); chk('rodar a rotina de novo no mesmo dia não duplica ponto nem cópia (idempotente)', ag2.criado === false && drive.arquivos.size === 1, ag2);

/* Drive fora: nada é apagado; teto de 10 */
await sql('DELETE FROM painel_backups_historico'); await sql('DELETE FROM painel_backups_drive'); drive.arquivos.clear();
for (let h = 90; h >= 10; h -= 10) await ponto(h); // 9 pontos
drive.modo = 'fora'; const dOff = await B.drenar();
chk('Drive fora do ar: a rotina NÃO apaga nenhum ponto do Postgres (9 continuam lá) e registra a falha sem lançar erro', dOff.falhas >= 1 && dOff.enviados === 0 && (await sql('SELECT count(*)::int n FROM painel_backups_historico'))[0].n === 9, dOff);
for (let h = 8; h >= 1; h -= 2) await ponto(h); // mais 4 → 13
await sql(`UPDATE painel_backups_historico SET data_hora = data_hora - interval '5 minutes' WHERE tipo_backup = 'MANUAL'`);
const sess = { uid: 'usr-master', usuario: { cpf: CPF.m, nome: 'Master Teste' } };
await B.criarManual(sess);
const nPg = (await sql('SELECT count(*)::int n FROM painel_backups_historico'))[0].n;
chk('teto sem cópia: com o Drive fora e 13 pontos, o novo ponto manual limita o Postgres a 10 (o banco nunca cresce sem limite)', nPg === 10, nPg);
drive.modo = 'ok'; const dBack = await B.drenar({ limite: 20 });
chk('Drive de volta: os pontos além do mais recente sobem e saem do Postgres (retenção volta a 1)', (await sql('SELECT count(*)::int n FROM painel_backups_historico'))[0].n === 1 && dBack.enviados >= 1, dBack);
await sql('DELETE FROM painel_backups_historico'); await sql('DELETE FROM painel_backups_drive'); drive.arquivos.clear();
chk('esgotamento de tempo: drenar() respeita o orçamento (para sem erro e deixa o resto para a próxima rodada)', await (async () => { for (let h = 50; h >= 10; h -= 10) await ponto(h); drive.lentoMs = 700; const t0 = Date.now(); const r = await B.drenar({ orcamentoMs: 2500, timeoutMs: 2000 }); drive.lentoMs = 0; return r.enviados >= 1 && r.enviados < 2 + 1 && Date.now() - t0 < 4500; })());

/* ================================================================== (b2) v15.20 · 1 ponto no Postgres com o Drive ativo */
console.log('\n=== (b2) v15.20: STORAGE_DRIVER=gdrive → o Postgres guarda só 1 ponto; os anteriores vão para <pasta>/Backups ===');
const limparBk = async () => { await sql('DELETE FROM painel_backups_drive'); await sql('DELETE FROM painel_backups_historico'); drive.arquivos.clear(); drive.pedidos.length = 0; reiniciarTudo(); };
const idsPg = async () => (await sql('SELECT id FROM painel_backups_historico ORDER BY data_hora DESC, id DESC')).map(r => Number(r.id));
const hashPonto = async ids => Object.fromEntries((await sql(`SELECT id, encode(sha256(convert_to(payload_json::text, 'UTF8')), 'hex') AS h FROM painel_backups_historico WHERE id = ANY($1::bigint[])`, [ids])).map(r => [Number(r.id), r.h]));
const sessM = { uid: 'usr-master', usuario: { cpf: CPF.m, nome: 'Master Teste' } }, sessV = { ...sessM, recursoAtivo: k => k === 'gestao_v152' };
/** Cria um ponto MANUAL pelo caminho real (criarManual) e "envelhece" os manuais 2 min para contornar o intervalo mínimo entre pontos manuais. */
const novoManual = async (S = sessM) => { const r = await B.criarManual(S, 'v15.20'); await sql(`UPDATE painel_backups_historico SET data_hora = data_hora - interval '2 minutes' WHERE tipo_backup = 'MANUAL' AND NOT preventivo`); return Number(r.ponto.id); };
const noDriveBk = () => [...drive.arquivos.values()].filter(a => a.subpasta === 'Backups' && !a.lixeira);
const nCopias = async () => (await sql('SELECT count(*)::int n FROM painel_backups_drive'))[0].n;

/* --- vários backups no mesmo dia → rotina das 23:59 → 1 ponto no Postgres, o resto em Esposende/Backups --- */
await limparBk();
const man = []; for (let i = 0; i < 4; i++) man.push(await novoManual());
const orig = await hashPonto(man);
chk('b2.1 · 4 backups no mesmo dia, ainda sem cópia no Drive: nenhum é apagado do Postgres (o Postgres só abre mão de um ponto depois do "ok": true do Drive)', (await idsPg()).length === 4 && noDriveBk().length === 0 && await nCopias() === 0, await idsPg());
const agB2 = await B.agendado(), restoP = await idsPg(), cps = noDriveBk();
chk('b2.2 · rotina das 23:59 com STORAGE_DRIVER=gdrive: SÓ 1 ponto fica no Postgres (o mais recente); os 4 anteriores + a cópia do dia estão em Esposende/Backups', agB2.criado === true && restoP.length === 1 && restoP[0] === agB2.ponto.id && cps.length === 5 && cps.every(a => a.pasta === 'Esposende') && agB2.drive?.copiaDoDia === true && agB2.drive.enviados === 4 && agB2.drive.podados === 4 && agB2.drive.falhas === 0, [restoP, cps.length, agB2.drive]);
const linhasD = await sql('SELECT ponto_id, drive_id, sha256, diario, tamanho_bytes FROM painel_backups_drive ORDER BY ponto_id');
const integros = man.every(id => { const l = linhasD.find(x => Number(x.ponto_id) === id), a = l && drive.arquivos.get(l.drive_id); return !!a && sha(a.bytes) === l.sha256 && a.bytes.length === Number(l.tamanho_bytes) && sha(gunzipSync(a.bytes)) === orig[id] && a.nome.includes('ponto' + id) && a.nome.endsWith('.json.gz'); });
chk('b2.3 · cada ponto chegou íntegro ao Drive: o SHA-256 do arquivo bate com o registrado e o .json.gz descompactado é idêntico ao snapshot que estava no Postgres; só a cópia do dia é marcada como diária', integros && linhasD.length === 5 && linhasD.filter(x => x.diario).length === 1 && Number(linhasD.find(x => x.diario).ponto_id) === agB2.ponto.id, linhasD);
const li2 = await B.listar();
chk('b2.4 · listar(): retenção 1, 1 ponto guardado e 5 cópias em Esposende/Backups', li2.retencao === 1 && li2.guardados === 1 && li2.drive?.copias === 5 && li2.drive.pasta === 'Esposende/Backups', li2);
const m5 = await novoManual(), ap = await idsPg();
chk('b2.5 · o ponto que já tem cópia confirmada no Drive (o do dia anterior) sai do Postgres NA HORA em que o próximo é criado — fica só o novo, e as 5 cópias seguem no Drive', ap.length === 1 && ap[0] === m5 && noDriveBk().length === 5, ap);

/* --- o Drive falha de várias formas: NADA é apagado; quando volta, envia, confirma e só então limpa --- */
for (const modo of ['fora', 'html', 'sha-errado', 'ok-falso', 'chave']) {
  await limparBk(); for (let i = 0; i < 3; i++) await novoManual();
  const recusados0 = drive.recusados;
  if (modo === 'chave') env('STORAGE_SECRET', 'chave-errada-' + randomBytes(6).toString('hex')); else drive.modo = modo;
  const agF = await B.agendado(), nP = (await idsPg()).length;
  chk(`b2.6 · Drive com falha (${modo === 'ok-falso' ? 'HTTP 200 com "ok": false' : modo === 'chave' ? 'chave recusada, "ok": false' : modo}): NADA é apagado do Postgres (3 manuais + o do dia) e nenhuma cópia é registrada`, agF.criado === true && nP === 4 && await nCopias() === 0 && agF.drive?.falhas >= 1 && agF.drive.podados === 0 && agF.drive.copiaDoDia === false && (modo !== 'chave' || drive.recusados > recusados0), [nP, await nCopias(), agF.drive]);
  env('STORAGE_SECRET', SEGREDO); reiniciarTudo();
  const agR = await B.drenar({ limite: 20 });
  chk(`b2.6 · …Drive de volta (${modo}): envia os 3 anteriores, confirma (3 cópias registradas) e só então o Postgres fica com 1 ponto`, agR.enviados === 3 && agR.podados === 3 && await nCopias() === 3 && (await idsPg()).length === 1, agR);
}

/* --- a pasta é a do cliente de cada ambiente (variável STORAGE_PASTA_CLIENTE de cada site) --- */
for (const [amb, pasta, prefixo] of [['homolog', 'Esposende_Homolog', 'backup_homolog_'], ['prod', 'Esposende', 'backup_prod_']]) {
  env('PAINEL_AMBIENTE', amb); env('STORAGE_PASTA_CLIENTE', pasta); await limparBk();
  for (let i = 0; i < 3; i++) await novoManual();
  await B.agendado();
  const envios = drive.pedidos.filter(p => p.acao === 'enviar'), arq = noDriveBk(), liP = await B.listar();
  chk(`b2.7 · ${amb === 'prod' ? 'Produção' : 'Homologação'}: todo envio vai para ${pasta}/Backups (nenhum para outra pasta), os arquivos levam "${prefixo}…" e o Postgres fica com 1 ponto`, envios.length >= 3 && envios.every(p => p.pasta === pasta && p.subpasta === 'Backups') && arq.length >= 3 && arq.every(a => a.pasta === pasta && a.nome.startsWith(prefixo)) && (await idsPg()).length === 1 && liP.drive?.pasta === pasta + '/Backups' && liP.retencao === 1, [envios.map(p => p.pasta + '/' + p.subpasta), arq.map(a => a.nome), liP.drive]);
}
env('PAINEL_AMBIENTE', 'prod'); env('STORAGE_PASTA_CLIENTE', 'Esposende');

/* --- fallback: sem Drive ativo vale o comportamento seguro de antes (2 com gestao_v152; 60 sem ele) --- */
env('STORAGE_DRIVER', 'postgres'); await limparBk();
for (let i = 0; i < 4; i++) await novoManual();
const agPg = await B.agendado();
chk('b2.8 · STORAGE_DRIVER=postgres: nada vai para o Drive, retenção de antes (60) e NENHUM ponto é apagado (4 manuais + o do dia = 5)', B.retencao() === 60 && drive.pedidos.length === 0 && agPg.drive === undefined && (await idsPg()).length === 5, [B.retencao(), drive.pedidos.length, await idsPg()]);
await sql('DELETE FROM painel_backups_historico'); for (let i = 0; i < 4; i++) await novoManual(sessV);
chk('b2.8 · …com o recurso gestao_v152 a retenção de antes é 2 (não 1): ficam os 2 mais recentes e nada vai ao Drive', B.retencao(true) === 2 && (await idsPg()).length === 2 && drive.pedidos.length === 0, await idsPg());
env('STORAGE_DRIVER', 'gdrive'); env('STORAGE_SECRET', null); await limparBk();
for (let i = 0; i < 3; i++) await novoManual();
chk('b2.8 · STORAGE_DRIVER=gdrive pedido, mas SEM a chave: o Drive não está ativo, vale o comportamento seguro (retenção 60, 3 pontos mantidos, nenhuma chamada ao Drive)', S.estado().ativo === false && B.retencao() === 60 && (await idsPg()).length === 3 && drive.pedidos.length === 0, S.estado());
env('STORAGE_SECRET', SEGREDO); env('STORAGE_DRIVER', 'gdrive'); reiniciarTudo();

/* --- rede de segurança: sem a tabela das cópias (migração da v15.16 pendente) a poda NUNCA cai para 1 ponto --- */
await limparBk();
await sql('ALTER TABLE painel_backups_drive RENAME TO painel_backups_drive_t1520');
let n1 = -1, n2 = -1, erro9 = null;
try {
  for (let i = 0; i < 4; i++) await novoManual(); n1 = (await idsPg()).length;
  await sql('DELETE FROM painel_backups_historico');
  for (let i = 0; i < 4; i++) await novoManual(sessV); n2 = (await idsPg()).length;
} catch (e) { erro9 = e; } finally { await sql('ALTER TABLE painel_backups_drive_t1520 RENAME TO painel_backups_drive'); }
chk('b2.9 · Drive ativo mas a tabela painel_backups_drive não existe (nenhuma cópia pode estar confirmada): a poda usa a retenção SEGURA de antes (60 / 2 com gestao_v152) e não apaga os pontos até 1', !erro9 && n1 === 4 && n2 === 2, [n1, n2, String(erro9?.message || '')]);
const bkSrc = fs.readFileSync(path.join(raiz, 'netlify/lib/backup-nuvem.mjs'), 'utf8');
chk('b2.10 · constantes e poda: RETENCAO_DRIVE = 1; TETO_SEM_COPIA = 10 (não mudou); retencaoPadrao() = a de antes; com Drive a poda só apaga o que tem linha em painel_backups_drive', B.RETENCAO_DRIVE === 1 && B.TETO_SEM_COPIA === 10 && B.retencaoPadrao(true) === 2 && B.retencaoPadrao() === 60 && /EXISTS \(SELECT 1 FROM painel_backups_drive d WHERE d\.ponto_id = h\.id\)/.test(bkSrc) && /\[retencaoPadrao\(v152\), prot\]/.test(bkSrc));

/* --- restaurar com um único ponto no Postgres: o restaurado e o preventivo não são descartados; depois o excedente vai para o Drive --- */
await limparBk(); const mr = await novoManual();
const rest = await B.restaurar(sessM, { id: mr, confirmacao: 'RESTAURAR' }), aposR = await idsPg();
chk('b2.11 · restaurar o único ponto: cria o preventivo e a retenção NÃO descarta nem o ponto restaurado nem o preventivo (os 2 ficam até a rotina)', rest.ok === true && aposR.length === 2 && aposR.includes(mr) && aposR.includes(Number(rest.preventivo.id)), [rest.ok, aposR, rest.preventivo]);
const dR = await B.drenar({ limite: 20 }), aposD = await idsPg();
chk('b2.11 · …na rotina seguinte o restaurado vai para o Drive (cópia confirmada) e só o mais recente (o preventivo) fica no Postgres', dR.enviados === 1 && dR.podados === 1 && aposD.length === 1 && aposD[0] === Number(rest.preventivo.id) && noDriveBk().some(a => a.nome.includes('ponto' + mr)), [dR, aposD]);
await limparBk();

/* ================================================================== (c) cron das notificações */
console.log('\n=== (c) cron de notificações ===');
const utc = (h, m = 0) => new Date(Date.UTC(2026, 11, 16, h, m));            // 16/12/2026, UTC
const brt = (h, m = 0) => utc(h + 3, m);                                      // mesma hora no relógio de Brasília
E.esquecerSemRegra();
chk('horário comercial: 06:59 pula, 07:00 roda, 21:59 roda, 22:00 pula (Brasília)', !E.dentroDoHorarioComercial(brt(6, 59)) && E.dentroDoHorarioComercial(brt(7, 0)) && E.dentroDoHorarioComercial(brt(21, 59)) && !E.dentroDoHorarioComercial(brt(22, 0)));
chk('madrugada (02:00 de Brasília = 05:00 UTC) pula; a virada de dia em UTC não confunde (00:30 UTC = 21:30 BRT roda)', E.motivoParaPular({ agora: brt(2) }) !== null && E.motivoParaPular({ agora: utc(0, 30) }) === null);
const cfg = fs.readFileSync(path.join(raiz, 'netlify/functions/notificacoes-agendadas.mjs'), 'utf8').match(/schedule:\s*'([^']+)'/)?.[1];
const ticks = (() => { const [mm, hh] = cfg.split(' '); const mins = mm.startsWith('*/') ? Array.from({ length: 60 / Number(mm.slice(2)) }, (_, i) => i * Number(mm.slice(2))) : [Number(mm)]; const horas = hh.split(',').flatMap(x => x.includes('-') ? Array.from({ length: Number(x.split('-')[1]) - Number(x.split('-')[0]) + 1 }, (_, i) => Number(x.split('-')[0]) + i) : [Number(x)]); return horas.flatMap(h => mins.map(m => [h, m])); })();
chk(`cron "${cfg}" = ${ticks.length} execuções por dia (eram 288), todas dentro de 07:00–21:45 de Brasília`, ticks.length === 60 && ticks.every(([h, m]) => E.dentroDoHorarioComercial(utc(h, m))) && !fs.readFileSync(path.join(raiz, 'netlify/functions/notificacoes-agendadas.mjs'), 'utf8').includes("schedule: '*/5"), ticks.length);
const NF = await import('../netlify/functions/notificacoes-agendadas.mjs');
chk('o export default e o `config` da função continuam válidos para o Netlify (schedule literal)', typeof NF.default === 'function' && NF.config.schedule === cfg);
const urlBanco = process.env.NETLIFY_DB_URL; process.env.NETLIFY_DB_URL = 'postgres://nunca:nunca@127.0.0.1:1/nada';   // se a rodada tocasse no banco, quebraria
let chamadas = 0; const motor = async () => { chamadas++; return { ok: true, inativo: true, motivo: 'módulo desligado' }; };
const t0 = process.hrtime.bigint(); const fora = await NF.executar({ agora: brt(3), motor }); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
chk(`fora do horário: 204 imediato (${ms.toFixed(2)} ms), o motor (e o banco) nem é chamado`, fora.status === 204 && chamadas === 0 && ms < 50, [fora.status, chamadas, ms]);
env('NOTIFICACOES_DESLIGADAS', '1'); const desl = await NF.executar({ agora: brt(10), motor }); env('NOTIFICACOES_DESLIGADAS', null);
chk('NOTIFICACOES_DESLIGADAS=1: 204 imediato mesmo em horário comercial', desl.status === 204 && chamadas === 0);
const r1c = await NF.executar({ agora: brt(10), motor }); const r2c = await NF.executar({ agora: brt(10, 15), motor });
chk('sem módulo/regra ativa: a 1ª rodada consulta (motor 1×) e a 2ª (15 min depois) volta 204 sem consultar nada', r1c.status === 200 && r2c.status === 204 && chamadas === 1, [r1c.status, r2c.status, chamadas]);
const r3c = await NF.executar({ agora: brt(10, 45), motor }); chk('passados 30 min a instância confere de novo (uma regra pode ter sido ligada)', r3c.status === 200 && chamadas === 2, chamadas);
E.esquecerSemRegra(); const motorAtivo = async () => { chamadas++; return { ok: true, hoje: '2026-12-16', hora: '10:00', eventos: [{ chave: 'x', enviados: 1, erros: 0 }], repetidos: 0 }; };
await NF.executar({ agora: brt(11), motor: motorAtivo }); const cheia = await NF.executar({ agora: brt(11, 15), motor: motorAtivo });
chk('com regra ativa a rodada SEMPRE roda (nunca fica memorizada como "sem regra")', cheia.status === 200 && chamadas === 4, chamadas);
process.env.NETLIFY_DB_URL = urlBanco; E.esquecerSemRegra();
const real = await NF.executar({ agora: brt(10) }); const real2 = await NF.executar({ agora: brt(10, 15) });
chk('rodada REAL contra o banco (módulo desligado neste ambiente de teste): 200 na 1ª, 204 na 2ª', real.status === 200 && real2.status === 204, [real.status, real2.status]);
E.esquecerSemRegra();

/* ================================================================== (d) ETag / 304 e mudanças */
console.log('\n=== (d) ETag / 304 e log de mudanças ===');
await doc('config/param-1516', { valor: 1 });
const g1 = await api('GET', '/api/docs?caminho=config/param-1516'), et = g1.h.get('etag');
chk('GET de documento: 200 com ETag e "Cache-Control: private, no-cache" (o navegador guarda e REVALIDA)', g1.s === 200 && /^W\/"[0-9a-f]{32}"$/.test(et || '') && g1.h.get('cache-control') === 'private, no-cache' && g1.j.doc.valor === 1, [g1.s, et, g1.h.get('cache-control')]);
const g2 = await api('GET', '/api/docs?caminho=config/param-1516', { cab: { 'if-none-match': et } });
chk('mesma leitura com If-None-Match: 304 Not Modified SEM corpo (zero JSON trafegado)', g2.s === 304 && g2.b.length === 0 && g2.h.get('etag') === et, [g2.s, g2.b.length]);
await api('PUT', '/api/docs?caminho=config/param-1516', { corpo: { dados: { valor: 2 } } });
const g3 = await api('GET', '/api/docs?caminho=config/param-1516', { cab: { 'if-none-match': et } });
chk('depois de gravar, o ETag antigo não vale mais: 200 com o dado novo e outro ETag', g3.s === 200 && g3.j.doc.valor === 2 && g3.h.get('etag') !== et);
const gOp = await api('GET', '/api/docs?caminho=config/param-1516', { ck: OP, cab: { 'if-none-match': g3.h.get('etag') } });
chk('o ETag de um usuário NÃO vale para outro (Operacional com o ETag do Master recebe 200 / o que ele pode ler), e o ETag dele é diferente', gOp.s !== 304 && (gOp.h.get('etag') || '') !== g3.h.get('etag'), [gOp.s, gOp.h.get('etag')]);
const l1 = await api('GET', '/api/docs?colecao=lojas'), el = l1.h.get('etag');
chk('listagem de coleção: 200 + ETag; repetida com If-None-Match → 304 sem corpo', l1.s === 200 && !!el && (await api('GET', '/api/docs?colecao=lojas', { cab: { 'if-none-match': el } })).s === 304);
const l1b = await api('GET', '/api/docs?colecao=lojas&limite=1&ordem=nome'); chk('o ETag considera os parâmetros da consulta (outra consulta → outro ETag, nunca 304 cruzado)', l1b.h.get('etag') && l1b.h.get('etag') !== el && (await api('GET', '/api/docs?colecao=lojas&limite=1&ordem=nome', { cab: { 'if-none-match': el } })).s === 200);
await doc('lojas/loja-etag16', { codigo: 'E16', nome: 'LOJA ETAG' });
const l2 = await api('GET', '/api/docs?colecao=lojas', { cab: { 'if-none-match': el } }); chk('incluir um documento na coleção muda o ETag (200 com o documento novo)', l2.s === 200 && l2.j.docs.some(d => d.id === 'loja-etag16'));
await sql(`DELETE FROM documentos WHERE caminho = 'lojas/loja-etag16'`);
const l3 = await api('GET', '/api/docs?colecao=lojas', { cab: { 'if-none-match': l2.h.get('etag') } }); chk('apagar um documento também muda o ETag (nunca devolve 304 com dado velho)', l3.s === 200 && !l3.j.docs.some(d => d.id === 'loja-etag16'));
const us = await api('GET', '/api/docs?colecao=usuarios'), us1 = await api('GET', '/api/docs?caminho=usuarios/usr-master');
chk('usuários (senhas) e outros dados sensíveis NÃO recebem ETag: seguem "no-store", sem cache no navegador', us.s === 200 && !us.h.get('etag') && /no-store/.test(us.h.get('cache-control') || '') && !us1.h.get('etag') && /no-store/.test(us1.h.get('cache-control') || ''), [us.h.get('etag'), us.h.get('cache-control')]);
chk('leitura negada continua negada (403) e sem ETag (coleção "salarios" é só do Master)', await (async () => { const r = await api('GET', '/api/docs?colecao=salarios', { ck: LJ }); return r.s === 403 && !r.h.get('etag'); })());
chk('gravação (PUT) e exclusão não ganham ETag nem cache', !(await api('PUT', '/api/docs?caminho=config/param-1516', { corpo: { dados: { valor: 3 } } })).h.get('etag'));
chk('/api/mudancas continua sem cache (a consulta de 45 s sempre vai ao servidor)', /no-store/.test((await api('GET', '/api/mudancas?desde=-1')).h.get('cache-control') || ''));

/* --- purga de 3 dias do log de mudanças + resync seguro --- */
await sql('DELETE FROM mudancas'); await sql('DELETE FROM painel_mudancas_marca');
const ins = (dias, col) => sql(`INSERT INTO mudancas (caminho, colecao, op, por, em) VALUES ($1, $2, 'set', 't', now() - ($3 || ' days')::interval) RETURNING seq`, [col + '/x', col, String(dias)]).then(r => Number(r[0].seq));
const sVelho1 = await ins(5, 'lojas'), sVelho2 = await ins(4, 'config'), sNovo = await ins(1, 'lojas');
reiniciarFaxina(); await faxina();
chk('faxina: apaga do log o que tem mais de 3 dias e mantém o recente', (await sql('SELECT seq FROM mudancas')).map(r => Number(r.seq)).join() === String(sNovo), (await sql('SELECT seq FROM mudancas')));
chk('a marca do que foi descartado (painel_mudancas_marca) guarda o maior seq apagado', Number((await sql('SELECT seq_purgado FROM painel_mudancas_marca WHERE id = 1'))[0]?.seq_purgado) === sVelho2);
const sVelho3 = await ins(6, 'lojas'); await faxina();
chk('a limpeza roda no máximo 1× por hora por instância (a 2ª chamada na mesma hora não faz nada) — sem sorteio de 2%', (await sql('SELECT count(*)::int n FROM mudancas WHERE seq = $1', [sVelho3]))[0].n === 1);
await faxina({ forcar: true }); chk('…e forcar:true limpa na hora', (await sql('SELECT count(*)::int n FROM mudancas WHERE seq = $1', [sVelho3]))[0].n === 0);
const marca = Number((await sql('SELECT seq_purgado FROM painel_mudancas_marca WHERE id = 1'))[0].seq_purgado);
const sFresco = await ins(0, 'lojas'); const topoAgora = (await api('GET', '/api/mudancas?desde=-1')).j.seq;
chk('o número atual (desde=-1) nunca fica abaixo da marca da limpeza', topoAgora >= Math.max(marca, sFresco) && topoAgora === sFresco, [topoAgora, marca, sFresco]);
const pAtual = await api('GET', '/api/mudancas?desde=' + topoAgora); chk('computador em dia (cursor ≥ marca): resposta normal, sem resync, sem coleções', pAtual.s === 200 && pAtual.j.resync === undefined && pAtual.j.colecoes.length === 0 && pAtual.j.seq === topoAgora, pAtual.j);
const pVelho = await api('GET', '/api/mudancas?desde=' + (sVelho1 - 1)); chk('computador que ficou offline mais de 3 dias (cursor anterior à marca): resync:true com TODAS as coleções que ele pode ler — o painel relê tudo', pVelho.j.resync === true && pVelho.j.colecoes.includes('lojas') && pVelho.j.colecoes.includes('config') && pVelho.j.seq >= sNovo, pVelho.j);
await doc('contasBancarias/cb16', { banco: 'FICTICIO' });
const pOp = await api('GET', '/api/mudancas?desde=' + (sVelho1 - 1), { ck: OP }), pMa = await api('GET', '/api/mudancas?desde=' + (sVelho1 - 1));
chk('o resync só lista coleções que o usuário pode ler (contasBancarias aparece para o Master e NÃO para o Operacional)', pOp.j.resync === true && pMa.j.colecoes.includes('contasBancarias') && !pOp.j.colecoes.includes('contasBancarias') && pOp.j.colecoes.includes('lojas'), [pOp.j.colecoes, pMa.j.colecoes]);
chk('desde=-1 (primeira consulta) devolve só o número atual, sem resync', (await api('GET', '/api/mudancas?desde=-1')).j.resync === undefined);
chk('a gravação normal (PUT) continua registrando em mudancas e a consulta seguinte as enxerga', await (async () => { const a = await api('GET', '/api/mudancas?desde=-1'); await api('PUT', '/api/docs?caminho=config/param-1516', { corpo: { dados: { valor: 9 } } }); const b = await api('GET', '/api/mudancas?desde=' + a.j.seq); return b.j.colecoes.includes('config') && b.j.seq > a.j.seq; })());

/* ================================================================== peças estáticas */
console.log('\n=== estáticos: netlify.toml, front, Regra de Ouro, segredo ===');
const toml = fs.readFileSync(path.join(raiz, 'netlify.toml'), 'utf8'), bloco = f => toml.split('[[headers]]').find(b => b.includes(`for = "${f}"`)) || '';
chk('netlify.toml: logos, ícones, vendor e marca → cache de 30 dias; manifest → 1 dia; sw.js → SEMPRE revalida (deploy novo chega na hora)', ['/logo_branco.png', '/logo_navy.png', '/logo_fcx.png', '/icons/*', '/marca-falco/*', '/vendor/*'].every(f => /max-age=2592000/.test(bloco(f))) && /max-age=86400/.test(bloco('/manifest.json')) && /max-age=86400/.test(bloco('/manifest-falco.json')) && /max-age=0, must-revalidate/.test(bloco('/sw.js')));
chk('netlify.toml: nenhuma página .html recebe cache longo (index.html, fcx.html… continuam revalidando) e o cabeçalho de segurança de "/*" segue lá', !/for = "[^"]*\.html"/.test(toml) && /for = "\/\*"/.test(toml) && /X-Frame-Options/.test(toml));
const idx = fs.readFileSync(path.join(raiz, 'public/index.html'), 'utf8');
chk("front: selo v15.16 (ou v15.17 / v15.18 / v15.19 / v15.20, que a incluem), cadência de 45 s e nada de 30 s no ciclo (SyncEco.INTERVALO = 45000 pela camada v15.16)", /BUILD: 'v15\.(1[6789]|2[01])'/.test(idx) && /INTERVALO_MS: 45000/.test(idx) && /SyncEco\.INTERVALO = N\.INTERVALO_MS/.test(idx));
chk('front: leituras /api/docs com cache:"no-cache"; upload com pasta; termos da Retaguarda pelo Drive com fallback; conferência de senha pausada com aba oculta', /cache: 'no-cache'/.test(idx) && /pasta: 'Retaguarda'/.test(idx) && /guardar1\.call\(this, file, colBase, opcoes\)/.test(idx) && /SyncEco\.pausado\(\)\) return Promise\.resolve\(false\)/.test(idx));
const gold = { 'fcx.html': 'e0b1814410c17332b6225c2b39682ba7', 'contabilidade.html': 'a41642fbe1908cac67d067b66dfcd4aa', 'contabilidade_v1391.html': 'ea73d20b5f2769c8c2dd20323b71f3d5' };
chk('Regra de Ouro: fcx.html, contabilidade.html e contabilidade_v1391.html byte a byte iguais', Object.entries(gold).every(([f, h]) => md5(fs.readFileSync(path.join(raiz, 'public', f))) === h));
const varre = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => x.name === 'node_modules' || x.name === '.git' ? [] : x.isDirectory() ? varre(path.join(d, x.name)) : [path.join(d, x.name)]);
const tudo = varre(raiz).filter(f => !/\.(png|xlsx|woff2?|ico)$/.test(f) && f !== fileURLToPath(import.meta.url));
chk('o segredo do teste (falso) não vazou para nenhum arquivo do pacote', !tudo.some(f => { try { return fs.readFileSync(f, 'utf8').includes(SEGREDO); } catch { return false; } }));
const gs = fs.readFileSync(path.join(raiz, 'scripts/google-drive/painel-storage.gs'), 'utf8');
chk('Apps Script: a chave vem das Propriedades do script (nunca literal), compara em tempo constante, só lê/apaga dentro de <cliente>/<subpasta permitida> e verifica o SHA-256', /getProperty\('STORAGE_SECRET'\)/.test(gs) && !/STORAGE_SECRET\s*=\s*['"][^'"]+['"]/.test(gs.replace(/ \*.*$/gm, '')) && /function iguais_/.test(gs) && /SUBPASTAS_\.indexOf\(sub\.getName\(\)\)/.test(gs) && /computeDigest\(Utilities\.DigestAlgorithm\.SHA_256/.test(gs));
chk('nenhum arquivo do servidor/teste/README traz a palavra-chave real combinada com "STORAGE_SECRET=" (valor sempre via variável de ambiente)', !tudo.some(f => /\.(mjs|cjs|js|md|toml|gs|json|html)$/.test(f) && /STORAGE_SECRET\s*[=:]\s*['"][^'"\s<]{6,}['"]/.test((() => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(l => !/process\.env|env\(|SEGREDO/.test(l)).join('\n'); } catch { return ''; } })())));
const logTodo = logSrv.join('');
chk('o log do servidor de teste não contém a chave nem o endereço do Apps Script', !logTodo.includes(SEGREDO) && !logTodo.includes('8895'), logTodo.slice(0, 300));

console.log(`\n${OK.length} verificações ok, ${FAIL.length} falha(s)`);
if (FAIL.length) { console.log('FALHARAM:\n - ' + FAIL.join('\n - ')); }
await sair(FAIL.length ? 1 : 0);
