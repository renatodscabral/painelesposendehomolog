/* v15.16 · Teste de navegador (Chromium + painel real + servidor local + Postgres + "Google Drive" simulado em HTTP local).
   Dados FICTÍCIOS; a chave do teste é FALSA e gerada na hora (o STORAGE_SECRET real nunca entra em código, teste, README ou ZIP).
   Confere no painel de verdade:
     1 · selo v15.16 e cadência de 45 s; polling real (sem o recurso gestao_v1410 → no máximo 1 chamada a cada 45 s; aba oculta → 0 chamadas; com o recurso → ciclo econômico, 0 chamadas oculta);
     2 · cada módulo manda o anexo para a subpasta certa do Drive (Contratos / Viagens / Retaguarda), o arquivo abre idêntico pelo link /_blob/<id> e o painel nunca recebe o link do Drive;
     3 · termos da Retaguarda (Faltas/DVC): Drive ligado → assetId (Drive); Drive "desligado" no painel ou envio quebrado → Base64 no documento, como antes (fallback silencioso);
     4 · leituras /api/docs revalidam com ETag (If-None-Match) e o servidor responde 304; usuários/salários nunca;
     5 · nenhum erro de JavaScript na página.
   Uso: bash tests/preparar-banco.sh; NETLIFY_DB_URL=postgres://… node tests/e2e-nuvem-1516.mjs (sobe os próprios servidores nas portas 8898 e 8899) */
import { randomBytes, createHash } from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import pg from 'pg';
import { gerar } from '../netlify/lib/senha.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const sha = b => createHash('sha256').update(b).digest('hex'), sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- "Google Drive" simulado (Apps Script) ---------- */
const SEGREDO = 'chave-falsa-' + randomBytes(12).toString('hex');
const drive = { arquivos: new Map(), modo: 'ok' };
let seq = 0;
const apps = http.createServer(async (req, res) => {
  const partes = []; for await (const c of req) partes.push(c);
  let c = {}; try { c = JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { /* vazio */ }
  const r = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (drive.modo === 'fora') return r({ erro: 'fora' }, 503);
  if (c.secret !== SEGREDO) return r({ ok: false, erro: 'não autorizado' });
  if (c.acao === 'ping') return r({ ok: true });
  if (c.acao === 'enviar') { const b = Buffer.from(c.base64 || '', 'base64'), h = sha(b); if (c.sha256 && c.sha256 !== h) return r({ ok: false, erro: 'corrompido' }); const id = 'DRV' + String(++seq).padStart(8, '0') + randomBytes(6).toString('hex'); drive.arquivos.set(id, { pasta: c.pasta, subpasta: c.subpasta, nome: c.nome, mime: c.mime, bytes: b }); return r({ ok: true, id, url: 'https://drive.google.com/file/d/' + id + '/view', sha256: h, tamanho: b.length }); }
  const a = drive.arquivos.get(c.id); if (!a || a.pasta !== c.pasta) return r({ ok: false, erro: 'não encontrado' });
  if (c.acao === 'ler') return r({ ok: true, nome: a.nome, mime: a.mime, tamanho: a.bytes.length, base64: a.bytes.toString('base64') });
  if (c.acao === 'remover') { drive.arquivos.delete(c.id); return r({ ok: true }); }
  return r({ ok: false });
});
await new Promise(ok => apps.listen(8899, '127.0.0.1', ok));

/* ---------- painel local com as variáveis STORAGE_* ---------- */
const PORTA = 8898, URL_PAINEL = `http://localhost:${PORTA}/`;
const envSrv = { ...process.env, STORAGE_DRIVER: 'gdrive', STORAGE_WEBHOOK_URL: 'http://127.0.0.1:8899/exec', STORAGE_SECRET: SEGREDO, STORAGE_PASTA_CLIENTE: 'Esposende', STORAGE_PERMITIR_HTTP_LOCAL: '1', STORAGE_COOLDOWN_MS: '0', PAINEL_AMBIENTE: 'prod' };
const srv = spawn('node', ['tests/servidor-local.mjs', String(PORTA)], { cwd: raiz, env: envSrv, stdio: 'ignore' });
for (let i = 0; i < 80; i++) { try { if ((await fetch(URL_PAINEL + 'manifest.json')).ok) break; } catch { /* subindo */ } await sleep(250); }

const db = new pg.Pool({ connectionString: process.env.NETLIFY_DB_URL }), sql = (t, p) => db.query(t, p).then(r => r.rows);
const doc = (caminho, dados) => { const i = caminho.lastIndexOf('/'); return sql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados, versao = documentos.versao + 1, atualizado_em = now()`, [caminho, caminho.slice(0, i), caminho.slice(i + 1), JSON.stringify(dados)]); };
await doc('usuarios/usr-master', { perfil: 'MASTER', nome: 'Master Teste', cpf: '52998224725', ativo: true, permissoes: {}, trocarSenha: false, senha: gerar('Teste2026Ab', 'sal-usr-master') });
await sql(`DELETE FROM documentos WHERE caminho = 'config/recursos'`);   // sem recursos liberados: é o caso mais exigente (ciclo antigo da v14.09)

const req = createRequire(import.meta.url);
const resolvePw = () => { try { return req('playwright'); } catch { return req(req('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const b = await chromium.launch(), erros = [];
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
const p = await ctx.newPage();
await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge|cdnjs/, r => r.abort());
p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) erros.push('PE ' + e.message); });
p.on('dialog', d => d.dismiss().catch(() => { }));
const chamadas = [];           // { url, status, inm }
p.on('response', r => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) chamadas.push({ url: u.pathname + u.search, status: r.status(), inm: !!r.request().headers()['if-none-match'] }); });
await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await window.__esp(50); } return false; }; });
const fim = async code => { await b.close().catch(() => {}); srv.kill(); apps.close(); await db.end().catch(() => {}); process.exit(code); };

await p.goto(URL_PAINEL);
await p.evaluate(() => __ate(() => document.querySelector('.login-form')));
await p.fill('.login-form [name="cpf"]', '52998224725'); await p.fill('.login-form [name="senha"]', 'Teste2026Ab'); await p.press('.login-form [name="senha"]', 'Enter');
const logou = await p.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('funcionarios'), 60000));
const t0 = Date.now();
chk('login como Master e dados carregados', logou);

/* ---------- 1 · selo, cadência e polling ---------- */
console.log('\n--- 1 · selo e polling ---');
const base = await p.evaluate(() => ({ build: Recursos.BUILD, intervalo: SyncEco.INTERVALO, n16: window.Nuvem16 && Nuvem16.INTERVALO_MS, prox: SyncEco.proximo(0), g10: g10(), drive: Nuvem16.driveAtivo() }));
chk('selo v15.16 (ou v15.17 / v15.18 / v15.19 / v15.20, que a incluem), SyncEco.INTERVALO = 45000 e o próximo ciclo (aba visível) em 45 s', ['v15.16', 'v15.17', 'v15.18', 'v15.19', 'v15.20', 'v15.21'].includes(base.build) && base.intervalo === 45000 && base.n16 === 45000 && base.prox === 45000, base);
chk('o painel sabe que o Drive está ligado (/api/saude → drive:true) e não tem o recurso gestao_v1410 neste banco de teste (ciclo antigo = caso mais exigente)', base.drive === true && base.g10 === false, base);
const mud = () => chamadas.filter(c => /^\/api\/mudancas\?desde=\d/.test(c.url));
const n0 = mud().length, ini = Date.now();
await sleep(57000);
const janela = (Date.now() - ini) / 1000, nVis = mud().length - n0;
chk(`sem o recurso gestao_v1410, em ${janela.toFixed(0)} s com a aba visível saem no máximo 2 consultas reais a /api/mudancas (o ciclo antigo faria ~11)`, nVis >= 1 && nVis <= 2, nVis);
await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
await sleep(1500); const n1 = mud().length; await sleep(9000);
chk('aba oculta: ZERO consultas a /api/mudancas (9 s depois de ocultar, com os cronômetros locais ainda rodando)', mud().length === n1, mud().length - n1);
const pausa = await p.evaluate(() => ({ prox: SyncEco.proximo(0), pausado: SyncEco.pausado() }));
chk('SyncEco.proximo() = null e pausado() = true com a aba oculta', pausa.prox === null && pausa.pausado === true, pausa);
/* com o recurso ligado: o ciclo econômico (a chamada vai uma vez por ciclo e nenhuma com a aba oculta) */
await p.evaluate(() => { window.__ativo0 = Recursos.ativo; Recursos.ativo = function (k) { return k === 'gestao_v1410' ? true : window.__ativo0.call(this, k); }; });
const n2 = mud().length; await p.evaluate(() => Cloud.base._ciclo('tempo')); await sleep(800);
chk('com o recurso ligado e a aba oculta o ciclo não consulta nada (pausa "oculta")', mud().length === n2 && (await p.evaluate(() => Cloud.base._pausa)) === 'oculta', mud().length - n2);
await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
await sleep(1500);
const n3 = mud().length; await p.evaluate(() => Cloud.base._ciclo('tempo')); await sleep(1200);
chk('aba visível de novo: o ciclo econômico faz UMA consulta e agenda a próxima para 45 s (não 30)', mud().length - n3 === 1 && await p.evaluate(() => Cloud.base._poll != null && SyncEco.proximo(0) === 45000), mud().length - n3);
await p.evaluate(() => { Recursos.ativo = window.__ativo0; });

/* ---------- 2 · anexos por módulo → subpasta do Drive ---------- */
console.log('\n--- 2 · anexos: módulo → subpasta do Drive ---');
const enviarNaRota = (rota, nome, conteudo) => p.evaluate(async ([rota, nome, conteudo]) => { App.rota = rota; const f = new File([Uint8Array.from(atob(conteudo), c => c.charCodeAt(0))], nome, { type: 'application/pdf' }); const ref = await Arquivos.enviar(f); const r = await fetch(Arquivos.url(ref), { cache: 'no-store' }); const b = new Uint8Array(await r.arrayBuffer()); let h = ''; const d = await crypto.subtle.digest('SHA-256', b); h = [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''); return { ref, status: r.status, sha: h }; }, [rota, nome, conteudo]);
const pdfB64 = n => Buffer.concat([Buffer.from('%PDF-1.4\n'), randomBytes(n), Buffer.from('\n%%EOF')]);
const linha = id => sql('SELECT pasta, drive_id, drive_url FROM arquivos WHERE id = $1', [id]).then(r => r[0]);
for (const [rota, pasta] of [['lojas', 'Contratos'], ['contratos', 'Contratos'], ['viagens', 'Viagens'], ['retaguarda', 'Retaguarda'], ['credsystem', 'Retaguarda'], ['menu', 'Outros']]) {
  const conteudo = pdfB64(2500 + Math.floor(Math.random() * 500)), r = await enviarNaRota(rota, `${rota}.pdf`, conteudo.toString('base64')), l = await linha(r.ref.assetId), a = drive.arquivos.get(l?.drive_id);
  const esperado = pasta;
  chk(`módulo "${rota}" → Esposende/${esperado}: o arquivo está no Drive, o banco guarda só ID + link e o painel baixa idêntico por /_blob/<id>`, !!a && a.pasta === 'Esposende' && a.subpasta === esperado && r.status === 200 && r.sha === sha(conteudo) && (l.pasta === pasta || (rota === 'menu' && l.pasta === null)) && !JSON.stringify(r.ref).includes('drive.google'), [l, a && { p: a.pasta, s: a.subpasta }, r.status]);
}
const refCont = (await enviarNaRota('contratos', 'c.pdf', pdfB64(900).toString('base64'))).ref;
chk('a referência gravada no registro tem só assetId e /_blob/ — nunca o endereço do Drive nem a chave', /^\/_blob\//.test(refCont.url || '/_blob/' + refCont.assetId) && !JSON.stringify(refCont).includes('google') && !JSON.stringify(refCont).includes(SEGREDO.slice(0, 12)), refCont);

/* ---------- 3 · termos da Retaguarda ---------- */
console.log('\n--- 3 · termos da Retaguarda (Faltas/DVC) ---');
const termo = (nome, conteudo, col = 'faltas') => p.evaluate(async ([nome, conteudo, col]) => { const f = new File([Uint8Array.from(atob(conteudo), c => c.charCodeAt(0))], nome, { type: 'application/pdf' }); return await Arquivos.guardarBase64(f, col); }, [nome, conteudo, col]);
const tConteudo = pdfB64(3000), tRef = await termo('termo.pdf', tConteudo.toString('base64'));
const tl = await linha(tRef.assetId), ta = drive.arquivos.get(tl?.drive_id);
chk('termo com o Drive ligado: referência assetId (termo:true), arquivo em Esposende/Retaguarda e nada de Base64 no documento', !!tRef.assetId && tRef.termo === true && !tRef.dataUrl && !tRef.b64 && ta?.subpasta === 'Retaguarda' && ta?.pasta === 'Esposende', [tRef, tl]);
chk('…e o termo abre idêntico pelo mesmo caminho dos anexos', await p.evaluate(async id => (await fetch('/_blob/' + id)).status, tRef.assetId) === 200);
/* envio quebrado (rede) → cai no Base64 do documento, como antes */
await p.route('**/api/arquivos', r => r.abort());
const tRef2 = await termo('termo2.pdf', pdfB64(2000).toString('base64'));
await p.unroute('**/api/arquivos');
chk('envio pelo Drive falhou (rede): o termo é gravado como Base64 no documento, como antes — o usuário nem percebe', tRef2.formato === 'base64' && !!tRef2.anexoId && !tRef2.assetId && !!(tRef2.dataUrl || tRef2.b64), tRef2);
/* painel sem Drive (servidor sem as variáveis) → caminho antigo direto */
await p.evaluate(() => { Cloud.base.info = { ...Cloud.base.info, drive: false }; });
const antes = (await sql('SELECT count(*)::int n FROM arquivos'))[0].n, tRef3 = await termo('termo3.pdf', pdfB64(1500).toString('base64')), depois = (await sql('SELECT count(*)::int n FROM arquivos'))[0].n;
chk('sem Drive (drive:false em /api/saude) o termo segue o caminho antigo (Base64 no documento) e não cria nada em arquivos', tRef3.formato === 'base64' && !tRef3.assetId && depois === antes, [tRef3.formato, antes, depois]);
await p.evaluate(() => { Cloud.base.info = { ...Cloud.base.info, drive: true }; });
/* Drive fora do ar no servidor → o servidor guarda no Postgres e o termo ainda abre */
drive.modo = 'fora'; const tConteudo4 = pdfB64(2200), tRef4 = await termo('termo4.pdf', tConteudo4.toString('base64')); drive.modo = 'ok';
const tl4 = await linha(tRef4.assetId);
chk('Drive fora do ar: o termo é aceito do mesmo jeito (guardado nas partes do Postgres, sem drive_id) e abre idêntico', !!tRef4.assetId && tl4?.drive_id === null && await p.evaluate(async id => (await fetch('/_blob/' + id)).status, tRef4.assetId) === 200, [tRef4, tl4]);
const pArq = await sql(`SELECT count(*)::int n FROM arquivo_partes WHERE arquivo_id = $1`, [tRef4.assetId]); chk('…e fica registrado para a rotina noturna tentar de novo (concluído, pasta Retaguarda, sem drive_id)', pArq[0].n === 1 && tl4.pasta === 'Retaguarda');

/* ---------- 4 · 304 ---------- */
console.log('\n--- 4 · revalidação das leituras (ETag → 304) ---');
/* o Playwright DESLIGA o cache HTTP do Chromium quando há page.route(); por isso esta parte usa um contexto novo, sem nenhuma rota interceptada */
for (let i = 0; i < 40; i++) await doc('lojas/e2e-1516-' + i, { codigo: 'E' + i, nome: 'LOJA FICTICIA NUMERO ' + i + ' ' + 'X'.repeat(120), ativa: true });
const ctx2 = await b.newContext({ viewport: { width: 1366, height: 768 } }), q = await ctx2.newPage();
q.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) erros.push('PE2 ' + e.message); });
q.on('dialog', d => d.dismiss().catch(() => { }));
await q.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await window.__esp(50); } return false; }; });
const lidas = [];
q.on('requestfinished', async r => { const u = new URL(r.url()); if (u.pathname === '/api/docs') { try { const h = await r.allHeaders(); lidas.push({ url: u.search, inm: !!h['if-none-match'] }); } catch { /* aba fechando */ } } });
await q.goto(URL_PAINEL);
await q.evaluate(() => __ate(() => document.querySelector('.login-form')));
await q.fill('.login-form [name="cpf"]', '52998224725'); await q.fill('.login-form [name="senha"]', 'Teste2026Ab'); await q.press('.login-form [name="senha"]', 'Enter');
await q.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('funcionarios'), 60000));
await sleep(1500);
const antesRecarga = lidas.length; lidas.length = 0;
await q.reload();
await q.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('funcionarios'), 60000));
await sleep(2000);
const condicionais = lidas.filter(c => c.inm), semInm = lidas.filter(c => !c.inm);
chk(`depois de recarregar, o navegador revalida as leituras de /api/docs com If-None-Match (${condicionais.length} de ${lidas.length} chamadas)`, condicionais.length >= 3 && condicionais.some(c => /colecao=lojas$/.test(c.url)), lidas.slice(0, 8));
const rt = await q.evaluate(() => performance.getEntriesByType('resource').filter(e => /\/api\/docs\?colecao=lojas$/.test(e.name)).map(e => ({ trafego: e.transferSize, corpo: e.encodedBodySize })));
chk('304 de verdade: a listagem de lojas (≈8 KB) é revalidada trafegando só os cabeçalhos (sem reenviar o corpo)', rt.length >= 1 && rt.some(e => e.corpo > 5000 && e.trafego > 0 && e.trafego < 700), rt);
chk('usuários, salários e a chave de IA nunca são revalidados nem guardados (sempre completos, sem If-None-Match)', !lidas.some(c => c.inm && /colecao=(usuarios|salarios)|caminho=(usuarios|config%2Fintegracoes)/.test(c.url)) && semInm.length >= 1, semInm.slice(0, 6));
chk('o painel segue funcionando depois do recarregamento (sessão ativa e dados carregados a partir do 304)', await q.evaluate(() => Sessao.ativa && Repo.prontas.has('funcionarios') && Repo.prontas.has('config')));
await sql(`DELETE FROM documentos WHERE caminho LIKE 'lojas/e2e-1516-%'`);

chk('nenhum erro de JavaScript na página durante todo o teste', erros.length === 0, erros.slice(0, 5));
console.log(`\n${OK.length} verificações ok, ${FAIL.length} falha(s)  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
if (FAIL.length) console.log('FALHARAM:\n - ' + FAIL.join('\n - '));
await fim(FAIL.length ? 1 : 0);
