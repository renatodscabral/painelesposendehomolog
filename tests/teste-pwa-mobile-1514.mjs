/* v15.14 · Teste do PWA mobile (instalação no iPhone e no Android) — sem mudar nada no Desktop.
   PARTE 1 — arquivos: manifest.json e manifest-falco.json (validade, ícones que existem com o tamanho declarado), apple-touch-icon, tags do <head>,
             sw.js executado num "navegador de mentira" (Network-First, nunca toca em /api/* nem em POST, só guarda a casca) e a Regra de Ouro.
   PARTE 2 — navegador real (Chromium + painel + servidor local + Postgres):
             (b) 390×844 (iPhone): barra inferior, permissões (Master e 4 perfis), folha "Lojas / Rotina", gaveta, câmera nos comprovantes, compactação de imagem,
                 aviso de instalação (uma vez por sessão, recolher, "Não mostrar novamente", Android com botão Instalar, app instalado), Falco, service worker e modo sem rede;
             (c) 1366×768: o painel fica IDÊNTICO ao da v15.13 (estrutura, posições e imagem, em 4 telas) — nada novo no DOM, nenhum service worker.
   Uso:  bash tests/preparar-banco.sh; NETLIFY_DB_URL=postgres://… node tests/servidor-local.mjs 8890 &
         NETLIFY_DB_URL=postgres://… node tests/teste-pwa-mobile-1514.mjs */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { gerar } from '../netlify/lib/senha.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const md5 = f => crypto.createHash('md5').update(typeof f === 'string' && fs.existsSync(f) ? fs.readFileSync(f) : f).digest('hex');
const pub = f => path.join(raiz, 'public', f);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lerJson = f => { try { return JSON.parse(fs.readFileSync(pub(f), 'utf8')); } catch { return null; } };
const png = f => { try { const b = fs.readFileSync(pub(f)); return b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; } catch { return null; } };

const tira18 = t => { const b0 = t.indexOf('/* ---- v15.18 · '), F = '/* ---- fim do hotfix v15.18 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1518: \{ versao: 'v15\.18', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.18',", "  BUILD: 'v15.17',"); }; // v15.18: 1 bloco por cima (Azul Marinho + Assistente Executor), a flag gestao_v1518 e o selo; tirando-os o arquivo volta a ser o da v15.17
const tira21 = t => { const A0 = '/* ---- v15.21 · ', F = '/* ---- fim da v15.21 ---- */\n\n', b0 = t.indexOf(A0), b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; let r = t.slice(0, b0) + t.slice(b1 + F.length); const a = r.indexOf('gestao_v1521: { versao'), z = r.indexOf('gestao_v1519: {'); if (a > 0 && z > a) r = r.slice(0, a) + r.slice(z); return r.replace("  BUILD: 'v15.21',", "  BUILD: 'v15.20',"); }; // v15.21: 1 bloco por cima (Comercial Diário, Auditoria de Loja e Histórico Frio) + flag + selo; tirando-os o arquivo volta a ser o da v15.20
const tira20 = t => t.replace("  BUILD: 'v15.20',", "  BUILD: 'v15.19',"); // v15.20: só o selo (ajuste de backend, sem camada nem flag nova); tirando-o o arquivo volta a ser o da v15.19
const tira19 = t => { const b0 = t.indexOf('/* ---- v15.19 · '), F = '/* ---- fim do hotfix v15.19 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1519: \{ versao: 'v15\.19', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.19',", "  BUILD: 'v15.18',"); }; // v15.19: 1 bloco por cima (Diurno #F3F5F9, painel do Drive, Digest, Assistente 2.0), a flag gestao_v1519 e o selo; tirando-os o arquivo volta a ser o da v15.18
const tira17 = t => { const b0 = t.indexOf('/* ---- v15.17 · Assistente'), F = '/* ---- fim do hotfix v15.17 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1517: \{ versao: 'v15\.17', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.17',", "  BUILD: 'v15.16',"); }; // v15.17: 1 bloco por cima (assistente + faróis do PDF), a flag gestao_v1517 e o selo; tirando-os o arquivo volta a ser o da v15.16

const tira16 = t => { const b0 = t.indexOf('/* ---- v15.16 · Off-load'), F = '/* ---- fim do hotfix v15.16 ---- */\n\n', b1 = t.indexOf(F); return b0 > 0 && b1 > b0 ? (t.slice(0, b0) + t.slice(b1 + F.length)).replace("  BUILD: 'v15.16',", "  BUILD: 'v15.15',") : t; }; // v15.16: 1 bloco por cima (Drive + economia) e o selo; tirando-os o arquivo volta a ser o da v15.15
const tira15 = t => { const b0 = t.indexOf('/* ---- v15.15 · Identidade Visual'), F = '/* ---- fim do hotfix v15.15 ---- */\n\n', b1 = t.indexOf(F); return b0 > 0 && b1 > b0 ? (t.slice(0, b0) + t.slice(b1 + F.length)).replace("  BUILD: 'v15.15',", "  BUILD: 'v15.14',") : t; }; // v15.15: 1 bloco por cima (CSS+JS); tirando-o (e voltando o selo) volta o arquivo da v15.14
const idx = tira15(tira16(tira17(tira18(tira19(tira20(tira21(fs.readFileSync(pub('index.html'), 'utf8')))))))); /* v15.15 é uma camada por cima: o painel de hoje, sem ela, é a v15.14 que este teste sempre verificou */
const HEAD_I = '<!-- v15.14 · PWA: instalação no iPhone (iOS) e no Android -->', HEAD_F = '<!-- /v15.14 -->\n', BLOCO_I = '/* ---- v15.14 · PWA no celular', BLOCO_F = '/* ---- fim do hotfix v15.14 ---- */\n\n';
const h0 = idx.indexOf(HEAD_I), h1 = idx.indexOf(HEAD_F), b0 = idx.indexOf(BLOCO_I), b1 = idx.indexOf(BLOCO_F);
const semV1514 = h0 > 0 && h1 > h0 && b0 > h1 && b1 > b0 ? (idx.slice(0, h0) + idx.slice(h1 + HEAD_F.length, b0) + idx.slice(b1 + BLOCO_F.length)).replace("  BUILD: 'v15.14',", "  BUILD: 'v15.13',") : '';
const bloco = idx.slice(b0, b1);

/* ======================= PARTE 1 · arquivos ======================= */
console.log('--- 1 · manifest.json, ícones, apple-touch-icon e <head> ---');
const man = lerJson('manifest.json'), manF = lerJson('manifest-falco.json');
chk('1.1 manifest.json é JSON válido, com display standalone, orientação portrait-primary, theme_color e background_color #0f172a, nome "Painel Esposende" e short_name "Esposende"',
  !!man && man.display === 'standalone' && man.orientation === 'portrait-primary' && man.theme_color === '#0f172a' && man.background_color === '#0f172a' && man.name === 'Painel Esposende' && man.short_name === 'Esposende' && man.start_url === '/' && man.scope === '/', man);
const iconesOk = m => !!m && Array.isArray(m.icons) && ['192x192', '512x512'].every(t => m.icons.some(i => i.sizes === t && i.type === 'image/png' && (i.purpose || 'any') === 'any'))
  && m.icons.every(i => { const d = png(i.src.replace(/^\//, '')), [w, h] = i.sizes.split('x').map(Number); return !!d && d[0] === w && d[1] === h; });
chk('1.2 os ícones do manifesto existem como PNG e têm EXATAMENTE o tamanho declarado: 192×192 e 512×512 (e as versões "maskable")', iconesOk(man) && man.icons.some(i => i.purpose === 'maskable'), man?.icons);
chk('1.3 variante Falco: manifest-falco.json válido (standalone, portrait-primary), ícones próprios (emblema da Falco) existentes e SEM a palavra "Esposende" em lugar nenhum',
  !!manF && manF.display === 'standalone' && manF.orientation === 'portrait-primary' && iconesOk(manF) && !/esposende/i.test(JSON.stringify(manF)) && manF.icons.every(i => i.src.startsWith('/icons/falco/')), manF);
chk('1.4 apple-touch-icon 180×180 existe nas duas marcas (Esposende e Falco)', JSON.stringify(png('icons/apple-touch-icon.png')) === '[180,180]' && JSON.stringify(png('icons/falco/apple-touch-icon.png')) === '[180,180]');
const cab = idx.slice(0, idx.indexOf('</head>'));
chk('1.5 <head> do index.html: link do manifest, apple-mobile-web-app-capable=yes, status-bar-style=black-translucent, title "Esposende" e link apple-touch-icon',
  /<link rel="manifest" href="\/manifest\.json">/.test(cab) && /<meta name="apple-mobile-web-app-capable" content="yes">/.test(cab) && /<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">/.test(cab)
  && /<meta name="apple-mobile-web-app-title" content="Esposende">/.test(cab) && /<link rel="apple-touch-icon"[^>]*href="\/icons\/apple-touch-icon\.png"/.test(cab));
chk('1.6 a meta viewport original segue exatamente igual (nada muda no layout do navegador comum)', cab.includes('<meta name="viewport" content="width=device-width, initial-scale=1">\n' + HEAD_I));

/* ---- sw.js executado num navegador de mentira ---- */
console.log('\n--- 1b · sw.js (Network-First, só a casca, nunca /api/*) ---');
const swSrc = fs.readFileSync(pub('sw.js'), 'utf8');
chk('1.7 sw.js tem sintaxe válida, estratégia Network-First (fetch antes do cache) e deixa explícito que /api/ e /.netlify/ nunca passam por ele', (() => { try { new vm.Script(swSrc); } catch { return false; } return /redeDepoisCache/.test(swSrc) && /startsWith\('\/api\/'\)/.test(swSrc) && /\.netlify/.test(swSrc); })());
const criarSW = rede => {
  const lojas = new Map(), handlers = {}, espera = [], est = { skip: false, claim: false, puts: 0 };
  const hdr = h => ({ get: k => (h && h[k.toLowerCase()]) ?? null, has: k => !!(h && k.toLowerCase() in h) });
  class Resp { constructor(corpo, init = {}) { this.corpo = corpo; this.status = init.status ?? 200; this.ok = this.status >= 200 && this.status < 300; this.type = init.type || 'basic'; this._h = init.headers; this.headers = hdr(init.headers); } clone() { return new Resp(this.corpo, { status: this.status, type: this.type, headers: this._h }); } static error() { const r = new Resp('', { status: 0, type: 'error' }); r.erro = true; return r; } }
  const abs = u => new URL(typeof u === 'string' ? u : u.url, 'https://painel.test');
  class Req { constructor(url, init = {}) { this.url = abs(url).href; this.method = init.method || 'GET'; this.mode = init.mode || 'cors'; this.headers = hdr(init.headers); this.cache = init.cache; } }
  const rede_ = async rq => { rede.chamadas.push(abs(rq).pathname); if (rede.modo === 'cai') throw new TypeError('Failed to fetch'); if (rede.modo === '503') return new Resp('indisponivel', { status: 503 }); return new Resp(rede.corpo, { headers: { etag: rede.etag } }); };
  const caches = {
    async open(n) { if (!lojas.has(n)) lojas.set(n, new Map()); const m = lojas.get(n); return { match: async k => m.get(abs(k).pathname), put: async (k, r) => { est.puts++; m.set(abs(k).pathname, r); }, add: async rq => { const r = await rede_(rq); if (!r.ok) throw new Error('falhou'); m.set(abs(rq).pathname, r); } }; },
    keys: async () => [...lojas.keys()], delete: async n => lojas.delete(n),
  };
  const self_ = { addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting: () => { est.skip = true; }, clients: { claim: async () => { est.claim = true; } }, location: { origin: 'https://painel.test' } };
  vm.runInContext(swSrc, vm.createContext({ self: self_, caches, fetch: rede_, Request: Req, Response: Resp, URL, Promise, console }));
  const dispara = async (url, init = {}) => { let usou = false, res = null; handlers.fetch({ request: new Req(url, init), respondWith: p => { usou = true; res = p; } }); return { usou, res: usou ? await res : null }; };
  const evento = async t => { const e = { waitUntil: p => espera.push(p) }; handlers[t](e); await Promise.all(espera.splice(0)); };
  const chaves = async () => { const o = {}; for (const [n, m] of lojas) o[n] = [...m.keys()]; return o; };
  return { dispara, evento, chaves, est, lojas, Resp };
};
{
  const rede = { modo: 'ok', corpo: '<html>v1', etag: '"v1"', chamadas: [] }, sw = criarSW(rede);
  await sw.evento('install');
  const k0 = await sw.chaves();
  chk('1.8 instalação: pré-carrega só a casca (index.html, manifestos e ícones) em "painel-casca-v15.14" e assume o controle na hora (skipWaiting)', sw.est.skip && (k0['painel-casca-v15.14'] || []).includes('/index.html') && k0['painel-casca-v15.14'].includes('/manifest.json') && k0['painel-casca-v15.14'].includes('/icons/icon-192.png') && k0['painel-casca-v15.14'].every(p => p === '/index.html' || /^\/(manifest(-falco)?\.json|icons\/)/.test(p)), k0);
  rede.chamadas.length = 0;
  const NAO = [['GET', '/api/docs/funcionarios'], ['GET', '/api/docs/lote?c=x'], ['POST', '/api/sessao'], ['PUT', '/api/docs/x'], ['DELETE', '/api/docs/x'], ['GET', '/.netlify/functions/sessao'], ['GET', 'https://fonts.googleapis.com/css2?family=Sora'], ['GET', '/fcx.html'], ['GET', '/contabilidade.html'], ['GET', '/contabilidade_v1391.html'], ['GET', '/logo_navy.png'], ['POST', '/index.html'], ['POST', '/']];
  const r1 = []; for (const [m, u] of NAO) r1.push([m, u, (await sw.dispara(u, { method: m, mode: 'cors' })).usou]);
  const r2 = (await sw.dispara('/index.html', { headers: { range: 'bytes=0-9' } })).usou;
  chk('1.9 NUNCA intercepta: /api/*, /.netlify/*, POST/PUT/DELETE, outros domínios, fcx.html, contabilidade*.html, anexos e imagens fora da casca — vão direto à rede, sem cache', r1.every(x => x[2] === false) && r2 === false && rede.chamadas.length === 0, { r1, r2, chamadas: rede.chamadas });
  rede.corpo = '<html>v2'; rede.etag = '"v2"';
  const a = await sw.dispara('/', { mode: 'navigate' });
  chk('1.10 Network-First: com rede, a resposta é SEMPRE a do servidor (a versão nova do deploy vale na hora) e a cópia guardada é atualizada', a.usou && a.res.corpo === '<html>v2' && (await sw.lojas.get('painel-casca-v15.14').get('/index.html')).corpo === '<html>v2');
  const puts0 = sw.est.puts; await sw.dispara('/index.html', { mode: 'navigate' });
  chk('1.11 com a mesma versão (ETag igual) não regrava os 4 MB no cache', sw.est.puts === puts0, [sw.est.puts, puts0]);
  rede.modo = 'cai';
  const off = await sw.dispara('/?origem=pwa#viagens', { mode: 'navigate' });
  chk('1.12 sem rede (aparelho sem sinal): entrega a casca guardada (qualquer ?consulta ou #rota cai em /index.html)', off.usou && off.res.corpo === '<html>v2');
  rede.modo = '503';
  const e503 = await sw.dispara('/index.html', { mode: 'navigate' });
  chk('1.13 servidor fora do ar (HTTP 503): também entrega a casca guardada', e503.usou && e503.res.corpo === '<html>v2');
  const semCache = criarSW({ modo: 'cai', corpo: '', etag: '', chamadas: [] }), sc = await semCache.dispara('/icons/falco/icon-192.png');
  chk('1.14 sem rede e sem cópia guardada: devolve erro de rede normal (não inventa conteúdo)', sc.usou && sc.res.erro === true);
  rede.modo = 'ok'; for (const u of ['/api/docs/x', '/manifest.json', '/icons/icon-512.png']) await sw.dispara(u);
  const k1 = await sw.chaves(), todas = Object.values(k1).flat();
  chk('1.15 depois de tudo isso o cache só tem casca (index.html, manifestos e ícones): nenhuma chave de /api/*', todas.length > 0 && todas.every(p => p === '/index.html' || /^\/(manifest(-falco)?\.json|icons\/[\w./-]+\.png)$/.test(p)) && !todas.some(p => /api/.test(p)), k1);
  sw.lojas.set('painel-casca-v15.13', new Map()); sw.lojas.set('outra-coisa', new Map()); await sw.evento('activate');
  chk('1.16 ativação: apaga os caches de versões antigas do painel, preserva os que não são dele e assume as abas abertas (clients.claim)', !sw.lojas.has('painel-casca-v15.13') && sw.lojas.has('outra-coisa') && sw.lojas.has('painel-casca-v15.14') && sw.est.claim);
}

/* ---- Regra de Ouro ---- */
console.log('\n--- 1c · Regra de Ouro ---');
chk('G1 · fcx.html, contabilidade.html e contabilidade_v1391.html byte a byte iguais', md5(pub('fcx.html')) === 'e0b1814410c17332b6225c2b39682ba7' && md5(pub('contabilidade.html')) === 'a41642fbe1908cac67d067b66dfcd4aa' && md5(pub('contabilidade_v1391.html')) === 'ea73d20b5f2769c8c2dd20323b71f3d5');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const linhas = walk(path.join(raiz, 'netlify')).map(f => path.relative(raiz, f).split(path.sep).join('/')).sort().map(r => (r === 'netlify/lib/regras.mjs' ? md5(Buffer.from(fs.readFileSync(path.join(raiz, 'netlify/lib/regras.mjs'), 'utf8').replace(/^  auditoria_loja_modelos:.*\n/m, ''))) : md5(path.join(raiz, r))) + '  ' + r); /* v15.21: regras.mjs só ganhou 1 linha (4 coleções novas); sem ela é o da v15.20 */
const M15 = ['netlify/lib/seguranca.mjs', 'netlify/lib/sessao.mjs', 'netlify/functions/sessao.mjs', 'netlify/lib/documentos.mjs'];
/* v15.19: + 2 arquivos NOVOS em netlify/ (functions/armazenamento.mjs e lib/armazenamento-1519.mjs — painel de saúde do Drive e migração sob demanda); nenhum existente foi tocado. v15.17: + 2 arquivos NOVOS em netlify/ (functions/ia-assistente.mjs e lib/ia-assistente-1517.mjs — IA opcional do assistente); nenhum existente foi tocado. v15.16: 11 arquivos alterados (estes 10 + lib/documentos.mjs, já em M15; Drive, backups, ETag/304, cron, purga de mudanças, migrações embutidas) + 5 novos (storage-nuvem, arquivos-drive, economia-1516, arquivos-drive-agendado e a migração do esquema); os demais seguem iguais */
const M16 = ['netlify/functions/arquivos.mjs', 'netlify/functions/backup-agendado.mjs', 'netlify/functions/docs.mjs', 'netlify/functions/mudancas.mjs', 'netlify/functions/notificacoes-agendadas.mjs', 'netlify/functions/saude.mjs', 'netlify/lib/backup-nuvem.mjs', 'netlify/lib/db.mjs', 'netlify/lib/notif-motor.mjs', 'netlify/lib/migracoes-embutidas.mjs', 'netlify/database/migrations/20261217120000_esquema_storage_nuvem.sql', 'netlify/functions/arquivos-drive-agendado.mjs', 'netlify/lib/arquivos-drive.mjs', 'netlify/lib/economia-1516.mjs', 'netlify/lib/storage-nuvem.mjs', 'netlify/functions/ia-assistente.mjs', 'netlify/lib/ia-assistente-1517.mjs', 'netlify/functions/armazenamento.mjs', 'netlify/lib/armazenamento-1519.mjs', /* v15.21: 5 arquivos NOVOS (regras.mjs só ganhou 1 linha e é conferido SEM ela: igual ao da v15.20) */ 'netlify/lib/auditoria-loja-1521.mjs', 'netlify/functions/auditoria-loja.mjs', 'netlify/lib/historico-frio-1521.mjs', 'netlify/functions/historico-frio.mjs', 'netlify/functions/historico-frio-agendado.mjs'];
const linhasSemM15 = linhas.filter(l => !M15.includes(l.split('  ')[1]) && !M16.includes(l.split('  ')[1]));
chk('G2 · pasta netlify/: os 54 arquivos que a v15.15 e a v15.16 NÃO tocaram (todos menos os 3 alterados e o 1 novo da v15.15, os 10 alterados e os 5 novos da v15.16 os 2 novos da v15.17, os 2 novos da v15.19 e os 5 novos da v15.21) seguem byte a byte iguais à v15.13 (e v15.14)', linhasSemM15.length === 54 && crypto.createHash('md5').update(linhasSemM15.join('\n')).digest('hex') === 'e5de6357eb16ac60351a141b186a248b' && linhas.length === 82 /* v15.21: 77 + 5 arquivos novos (auditoria-loja, historico-frio e a rotina agendada) */, [linhas.length, linhasSemM15.length]);
chk('G3 · o painel é a v15.13 + as tags do <head> + UM bloco novo e o selo: tirando-os e voltando o selo para v15.13, o index.html é idêntico ao entregue na v15.13 (md5 8e303960…)', !!semV1514 && md5(Buffer.from(semV1514)) === '8e303960fc123a5da7ab7e9274573744');
chk('G4 · a camada não faz chamada nenhuma ao servidor: nenhum fetch/XMLHttpRequest/endpoint /api no bloco (só registra o /sw.js)', !/\bfetch\(|XMLHttpRequest|\/api\/|sendBeacon/.test(bloco) && /register\('\/sw\.js'/.test(bloco));
chk('G5 · arquivos NOVOS só em public/ (manifest.json, manifest-falco.json, sw.js, icons/): nenhuma troca em netlify/, scripts/ nem netlify.toml', ['manifest.json', 'manifest-falco.json', 'sw.js'].every(f => fs.existsSync(pub(f))) && fs.existsSync(pub('icons/icon-512.png')) && (() => { let t = fs.readFileSync(path.join(raiz, 'netlify.toml'), 'utf8'); const i = t.indexOf('\n# v15.16 · Cache estático longo'); if (i > 0) t = t.slice(0, i); /* a v15.16 acrescentou, ao FIM, os cabeçalhos de cache do manifesto/ícones; o resto do arquivo segue como era */ return !t.includes('manifest'); })());
{ // CSS da camada: fora de @media só existe "display:none"; o resto vale só em celular (≤768px), no app instalado (html.pwa14-sa) ou na impressão
  const css = (bloco.match(/const CSS = `([\s\S]*?)`;/) || [])[1] || '';
  const tira = (s, ini) => { let i = s.indexOf(ini), out = s; while (i >= 0) { let d = 0, j = out.indexOf('{', i); for (; j < out.length; j++) { if (out[j] === '{') d++; else if (out[j] === '}' && --d === 0) break; } out = out.slice(0, i) + out.slice(j + 1); i = out.indexOf(ini); } return out; };
  const fora = tira(tira(tira(css.replace(/\/\*[\s\S]*?\*\//g, ''), '@media (max-width:768px)'), '@media (max-width:900px)'), '@media print').trim();
  const mq = [...css.matchAll(/@media[^{]+/g)].map(m => m[0].trim());
  chk('G6 · CSS da camada: fora de @media só há a regra base "display:none"; o restante está em @media (max-width:768px), em html.pwa14-sa (≤900px) ou na impressão — zero pixel acima de 768px', /^#bnav14,#bn14-sheet,#bn14-scrim,#pwa14-banner\{display:none;\}$/.test(fora) && mq.length === 3 && mq.includes('@media (max-width:768px)') && mq.includes('@media (max-width:900px)') && mq.includes('@media print')
    && /@media \(max-width:900px\)\{\s*html\.pwa14-sa body\{[^}]*\}\s*\}/.test(css), { fora, mq });
}

/* ======================= PARTE 2 · navegador ======================= */
console.log('\n--- 2 · navegador (Chromium + painel real) ---');
const db = new pg.Pool({ connectionString: process.env.NETLIFY_DB_URL }), sql = (t, p) => db.query(t, p).then(r => r.rows);
const doc = async (caminho, dados) => { const i = caminho.lastIndexOf('/'); await sql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ($1, $2, $3, $4) ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`, [caminho, caminho.slice(0, i), caminho.slice(i + 1), JSON.stringify(dados)]); };
const usuario = (id, perfil, cpf, permissoes = {}) => doc('usuarios/' + id, { perfil, nome: 'Teste ' + id, cpf, ativo: true, permissoes, trocarSenha: false, senha: gerar('Teste2026Ab', 'sal-' + id) });
const CPF = { master: '529.982.247-25', a: '111.444.777-35', b: '390.533.447-05', c: '862.883.667-57', d: '123.456.789-09', e: '168.995.350-09' };
await usuario('usr-master-pwa', 'MASTER', '52998224725');
// matriz de acessos por módulo ('' = sem acesso). Atenção: Solicitações Operacionais vem LIBERADA por padrão (modificar) quando a linha não é gravada.
await usuario('usr-op-a', 'OPERACIONAL', '11144477735', { viagens: 'ler', retaguarda: 'ler', solicitacoes: 'ler' });
await usuario('usr-op-b', 'OPERACIONAL', '39053344705', { viagens: 'ler', solicitacoes: 'ler' });
await usuario('usr-op-c', 'OPERACIONAL', '86288366757', { retaguarda: 'ler', solicitacoes: '' });
await usuario('usr-op-d', 'OPERACIONAL', '12345678909', { solicitacoes: '' });
await usuario('usr-op-e', 'OPERACIONAL', '16899535009', {});
await doc('funcionarios/func-m', { nome: 'MARCOS VIAJANTE', cpf: '98765432100', matricula: '2001', status: 'Ativo', cargo: 'Vendedor', admissao: '2022-02-01' });
await doc('config/recursos', { gestao_v1412: { ativo: true }, adiant_v1388: { ativo: true }, gestao_v1393: { ativo: true }, gestao_v1394: { ativo: true } });
await doc('funcionarios/_viagens/parametros/diarias', { prazoPrestacao: 3, alimentacao: 80, deslocamento: 30, hospedagemMedia: 200, tolTipo: '%', tolValor: 10 });
await doc('funcionarios/_viagens/pedidos/via-m1-aaa11', { status: 'aguardando_prestacao', funcionarioId: 'func-m', nome: 'MARCOS VIAJANTE', origem: 'Recife', destino: 'Caruaru', ida: '2026-11-02', volta: '2026-11-04', valor: 500, valorPago: 500, pagoData: '2026-11-01', criadoEm: '2026-10-28T12:00:00.000Z',
  pagamento: { modo: 'unico', contas: [{ funcionarioId: 'func-m', nome: 'MARCOS VIAJANTE', valor: 500, valorPago: 500 }] }, despesas: [], historico: [] });

const { createRequire } = await import('node:module'); const req = createRequire(import.meta.url);
const resolvePw = () => { try { return req('playwright'); } catch { return req(req('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const URL_NOVO = process.env.URL_PAINEL || 'http://localhost:8890/';
const filhos = [];
const sobe = async (porta, publicDir) => {
  const cp = spawn('node', [path.join(raiz, 'tests/servidor-local.mjs'), String(porta)], { env: { ...process.env, ...(publicDir ? { PAINEL_PUBLIC: publicDir } : {}) }, stdio: 'ignore' }); filhos.push(cp);
  for (let i = 0; i < 80; i++) { try { const r = await fetch(`http://localhost:${porta}/manifest.json`); if (r.status < 500) return cp; } catch { } await sleep(250); }
  throw new Error('servidor ' + porta + ' não subiu');
};
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const b = await chromium.launch(), errs = [];
const abrir = async ({ url = URL_NOVO, ua, largura = 390, altura = 844, mobile = true, antes, sw = 'allow' } = {}) => {
  const ctx = await b.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: mobile ? 2 : 1, hasTouch: mobile, isMobile: mobile, ...(ua ? { userAgent: ua } : {}), serviceWorkers: sw });
  const p = await ctx.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
  await p.route(/cdnjs/, r => r.abort());
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4|manifest|favicon/i.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await window.__esp(50); } return false; }; });
  if (antes) await antes(ctx, p);
  await p.goto(url);
  return { ctx, p };
};
const entrar = async (p, cpf = CPF.master) => {
  await p.evaluate(() => __ate(() => document.querySelector('.login-form')));
  await p.fill('.login-form [name="cpf"]', cpf); await p.fill('.login-form [name="senha"]', 'Teste2026Ab'); await p.press('.login-form [name="senha"]', 'Enter');
  const ok = await p.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('funcionarios'), 60000));
  await p.waitForTimeout(600); return ok;
};
const barra = p => p.evaluate(() => [...document.querySelectorAll('#bnav14 button')].map(x => x.textContent.trim()));
const gaveta = p => p.evaluate(() => [...document.querySelectorAll('#mainnav button[data-r]')].map(x => x.dataset.r));
const fechaBanner = p => p.evaluate(() => { document.getElementById('pwa14-banner')?.remove(); });

/* ---------- (b) celular 390×844 · Master ---------- */
console.log('\n--- 2b · celular 390×844 (iPhone) · Master ---');
const M = await abrir({ ua: UA_IPHONE });
const mp = M.p;
chk('M1 · o painel referencia o manifesto e o ícone do iPhone, e os dois arquivos são servidos de verdade (JSON e PNG 180×180)', await mp.evaluate(async () => { const m = document.querySelector('link[rel="manifest"]')?.href, i = document.querySelector('link[rel="apple-touch-icon"]')?.href; const rm = await fetch(m), ri = await fetch(i); const j = await rm.json(); const buf = new Uint8Array(await ri.arrayBuffer()); return rm.ok && ri.ok && j.name === 'Painel Esposende' && /\/manifest\.json$/.test(m) && buf[0] === 0x89 && ((buf[16] << 24) | (buf[17] << 16) | (buf[18] << 8) | buf[19]) === 180; }));
chk('M2 · na tela de entrada (sem login) a barra inferior NÃO existe', await mp.evaluate(() => !document.getElementById('bnav14') && !document.body.classList.contains('bn14')));
chk('M3 · login como Master e dados carregados', await entrar(mp));
await mp.waitForSelector('#bnav14');
chk('M4 · barra inferior com os 4 atalhos do Master, na ordem: Início, Viagens, Lojas / Rotina, Menu — Início ativo (aria-current)', JSON.stringify(await barra(mp)) === JSON.stringify(['Início', 'Viagens', 'Lojas / Rotina', 'Menu']) && await mp.evaluate(() => document.querySelector('#bnav14 .on')?.textContent.trim() === 'Início' && document.querySelector('#bnav14 .on')?.getAttribute('aria-current') === 'page'));
const geo = await mp.evaluate(() => { const n = document.getElementById('bnav14'), r = n.getBoundingClientRect(), cs = getComputedStyle(n), rod = document.querySelector('.rodape')?.getBoundingClientRect(), tb = getComputedStyle(document.querySelector('.topbar')); return { pos: cs.position, bottom: r.bottom, alt: r.height, larg: r.width, z: +cs.zIndex, zTop: +tb.zIndex, rodBottom: rod?.bottom ?? null, vh: innerHeight, alvo: Math.min(...[...n.querySelectorAll('button')].map(x => x.getBoundingClientRect().height)) }; });
chk('M5 · barra fixa no rodapé da tela (largura total, ≥ 56 px, alvos de toque ≥ 44 px), com o rodapé "centro de comando" ACIMA dela e abaixo da barra superior em profundidade (z < 40, a gaveta continua por cima)', geo.pos === 'fixed' && Math.round(geo.bottom) === geo.vh && geo.larg === 390 && geo.alt >= 56 && geo.alvo >= 44 && geo.z < geo.zTop && (geo.rodBottom === null || geo.rodBottom <= geo.vh - geo.alt + 1), geo);
chk('M6 · respeita o notch/barra do iPhone: o CSS da barra usa padding-bottom: env(safe-area-inset-bottom) (o rodapé e o topo do painel já usavam env())', /#bnav14\{[^}]*padding:0 0 env\(safe-area-inset-bottom,0px\)/.test(await mp.evaluate(() => document.getElementById('pwa14-css').textContent)));
chk('M7 · o conteúdo não fica escondido atrás da barra: o fim da página tem folga igual à altura da barra + safe-area', await mp.evaluate(() => { const pb = parseFloat(getComputedStyle(document.body).paddingBottom), h = document.getElementById('bnav14').getBoundingClientRect().height; return pb >= h; }));
await mp.click('#bnav14 [data-bn14="viagens"]'); await mp.waitForTimeout(900);
chk('M8 · toque em Viagens abre o módulo Adiantamento de Viagens e o destaque passa para ele', await mp.evaluate(() => App.rota === 'viagens' && document.querySelector('#bnav14 .on')?.textContent.trim() === 'Viagens' && [...document.querySelectorAll('#bnav14 [aria-current]')].length === 1));
await mp.click('#bnav14 [data-bn14="rotina"]'); await mp.waitForTimeout(300);
const sheet = await mp.evaluate(() => ({ vis: !!document.getElementById('bn14-sheet') && !document.getElementById('bn14-sheet').hidden, itens: [...document.querySelectorAll('#bn14-sheet button')].map(x => x.textContent.trim()) }));
chk('M9 · "Lojas / Rotina" (Master vê Retaguarda e Solicitações) abre uma folhinha com as duas opções, em vez de adivinhar uma', sheet.vis && JSON.stringify(sheet.itens) === JSON.stringify(['Retaguarda Financeira', 'Solicitações Operacionais']), sheet);
await mp.keyboard.press('Escape');
chk('M10 · Esc fecha a folhinha; tocar fora (no fundo) também fecha', await mp.evaluate(() => document.getElementById('bn14-sheet').hidden) && await (async () => { await mp.click('#bnav14 [data-bn14="rotina"]'); await mp.waitForTimeout(200); await mp.evaluate(() => document.getElementById('bn14-scrim').click()); return mp.evaluate(() => document.getElementById('bn14-sheet').hidden && document.getElementById('bn14-scrim').hidden); })());
await mp.click('#bnav14 [data-bn14="rotina"]'); await mp.click('#bn14-sheet [data-r="solicitacoes"]'); await mp.waitForTimeout(900);
chk('M11 · escolher "Solicitações Operacionais" navega, fecha a folhinha e marca "Lojas / Rotina" como ativo', await mp.evaluate(() => App.rota === 'solicitacoes' && document.getElementById('bn14-sheet').hidden && document.querySelector('#bnav14 .on')?.textContent.trim() === 'Lojas / Rotina'));
await mp.click('#bnav14 [data-bn14="rotina"]'); await mp.click('#bn14-sheet [data-r="retaguarda"]'); await mp.waitForTimeout(900);
chk('M12 · e "Retaguarda Financeira" abre a Retaguarda (onde ficam Faltas de Caixa e Depósitos)', await mp.evaluate(() => App.rota === 'retaguarda'));
await mp.click('#bnav14 [data-bn14="menu"]'); await mp.waitForTimeout(900);
chk('M13 · toque em Início volta ao resumo diário', await mp.evaluate(() => App.rota === 'menu' && document.querySelector('#bnav14 .on')?.textContent.trim() === 'Início'));
await fechaBanner(mp);
await mp.click('#bnav14 [data-bn14="gaveta"]'); await mp.waitForTimeout(500);
const gv = await mp.evaluate(() => { const d = document.getElementById('mainnav'), r = d.getBoundingClientRect(), pt = document.elementFromPoint(40, innerHeight - 20); return { aberta: document.body.classList.contains('nav-open') && d.classList.contains('open'), larg: Math.round(r.width), cobreBarra: !!pt && !!pt.closest('#mainnav') }; });
chk('M14 · "Menu" abre a MESMA gaveta lateral do botão ☰ (todos os módulos) e a gaveta fica por cima da barra', gv.aberta && gv.larg > 250 && gv.cobreBarra, gv);
await mp.evaluate(() => document.querySelector('.nav-scrim').click()); await mp.waitForTimeout(400);
chk('M15 · tocar no fundo escurecido fecha a gaveta', await mp.evaluate(() => !document.body.classList.contains('nav-open') && !document.getElementById('mainnav').classList.contains('open')));
await mp.evaluate(() => { const i = document.createElement('input'); i.id = 't14'; i.type = 'text'; document.body.appendChild(i); i.focus(); });
await mp.waitForTimeout(150);
const kb1 = await mp.evaluate(() => getComputedStyle(document.getElementById('bnav14')).display);
await mp.evaluate(() => { document.getElementById('t14').blur(); document.getElementById('t14').remove(); }); await mp.waitForTimeout(250);
chk('M16 · com o teclado aberto (campo de texto em foco) a barra some para não cobrir o campo; ao sair do campo volta', kb1 === 'none' && await mp.evaluate(() => getComputedStyle(document.getElementById('bnav14')).display === 'flex'), kb1);

/* ---- comprovantes: câmera/galeria/arquivo ---- */
await mp.evaluate(() => Viagens.abrir('via-m1-aaa11')); await mp.waitForSelector('[data-vg-id="via-m1-aaa11"]', { state: 'attached' }); await mp.waitForTimeout(500);
const ac = await mp.evaluate(() => [...document.querySelectorAll(PWA14.SEL_ANEXOS)].map(i => ({ id: i.id || i.getAttribute('data-r12-arq') !== null ? 'r12' : '?', acc: i.getAttribute('accept'), cap: i.getAttribute('capture') })));
chk('M17 · Viagens: os campos de anexo de comprovante/cupom (câmera e arquivo) aceitam image/*,application/pdf — a câmera do celular continua com capture="environment"', ac.length >= 2 && ac.every(x => x.acc === 'image/*,application/pdf') && ac.some(x => x.cap === 'environment'), ac);
const retag = await mp.evaluate(() => { const sim = [['ftAnexo', '.pdf,.jpg,.jpeg,.png', {}], ['x1', '.pdf,.jpg,.jpeg,.png', { 'data-a': 'rt-ft-anexo' }], ['x2', '.pdf,.jpg,.jpeg,.png', { 'data-a': 'rt-oc-anexo' }], ['vgVc_1', 'application/pdf,image/*', {}]].map(([id, acc, at]) => { const i = document.createElement('input'); i.type = 'file'; i.id = id; i.setAttribute('accept', acc); Object.entries(at).forEach(([k, v]) => i.setAttribute(k, v)); i.className = 'sim14'; document.body.appendChild(i); return i; }); PWA14.anexos(); const r = sim.map(i => i.getAttribute('accept')); sim.forEach(i => i.remove()); return r; });
chk('M18 · Retaguarda (Faltas de Caixa: documento assinado; Ocorrências: termo) e voucher de Viagens: os campos que só aceitavam .pdf/.jpg/.png passam a aceitar image/*,application/pdf no celular', retag.every(x => x === 'image/*,application/pdf'), retag);
chk('M19 · os seletores da camada correspondem a campos que existem no painel (#vgArq, vgVc_*, data-r12-arq, data-d12-arq, #ftAnexo, rt-ft-anexo, rt-oc-anexo); "Depósito de Valores" é só checklist e não tem campo de anexo', ['id="vgArq"', 'id="vgVc_', 'data-r12-arq', 'data-d12-arq', 'id="ftAnexo"', 'data-a="rt-ft-anexo"', 'data-a="rt-oc-anexo"'].every(t => semV1514.includes(t)));
const comp = await mp.evaluate(async () => { const c = document.createElement('canvas'); c.width = 2400; c.height = 1800; const g = c.getContext('2d'); const im0 = g.createImageData(2400, 1800); let sd = 12345; for (let i = 0; i < im0.data.length; i += 4) { sd = (sd * 1664525 + 1013904223) >>> 0; im0.data[i] = sd >>> 24; im0.data[i + 1] = (sd >>> 16) & 255; im0.data[i + 2] = (sd >>> 8) & 255; im0.data[i + 3] = 255; } g.putImageData(im0, 0, 0); const blob = await new Promise(r => c.toBlob(r, 'image/png')); const f = new File([blob], 'cupom.png', { type: 'image/png' }); const o = await ImgEco.comprimir(f); const im = await createImageBitmap(o); return { antes: f.size, depois: o.size, tipo: o.type, maior: Math.max(im.width, im.height) }; });
chk('M20 · a compactação automática de imagens antes do envio segue valendo no celular: PNG de 2400×1800 (foto com muito detalhe) vira JPEG menor, com o maior lado em 1600 px', comp.depois < comp.antes && comp.tipo === 'image/jpeg' && comp.maior === 1600, comp);

/* ---- aviso de instalação ---- */
console.log('\n--- 2b · aviso de instalação ---');
const avisoDe = p => p.evaluate(() => { const a = document.getElementById('pwa14-banner'); return a ? { txt: a.innerText, rec: a.classList.contains('recolhido'), bts: [...a.querySelectorAll('button')].map(x => x.dataset.pb) } : null; });
await mp.evaluate(() => { document.querySelectorAll('.overlay').forEach(o => o.remove()); document.body.classList.remove('modal-aberto'); App.ir('menu'); });
await mp.evaluate(() => { try { sessionStorage.removeItem('esp-painel:pwa14-banner:sessao'); localStorage.removeItem('esp-painel:pwa14-banner'); } catch { } PWA14._E.bannerVisto = false; PWA14._E.timerBanner = null; App.render(); });
await mp.waitForFunction(() => !!document.getElementById('pwa14-banner'), null, { timeout: 8000 }).catch(() => { });
const av = await avisoDe(mp);
chk('A1 · no celular o aviso aparece sozinho, com o passo a passo do iPhone ("Compartilhar" › "Adicionar à Tela de Início") e SEM o do Android', !!av && /Instale o Painel Esposende/.test(av.txt) && /Compartilhar/.test(av.txt) && /Adicionar à Tela de Início/.test(av.txt) && !/Instalar aplicativo/.test(av.txt), av);
chk('A2 · tem "Agora não" e "Não mostrar novamente" (sem botão Instalar fora do Android)', !!av && av.bts.includes('depois') && av.bts.includes('nunca') && !av.bts.includes('instalar'), av);
await mp.click('#pwa14-banner [data-pb="recolher"]');
const r1 = await avisoDe(mp); await mp.click('#pwa14-banner [data-pb="recolher"]'); const r2 = await avisoDe(mp);
chk('A3 · é recolhível: a seta esconde o texto e deixa só o título; toque de novo expande', r1.rec === true && r2.rec === false);
await mp.click('#pwa14-banner [data-pb="depois"]'); await mp.waitForTimeout(3500);
chk('A4 · "Agora não" fecha e o aviso NÃO volta na mesma sessão do navegador, nem navegando entre telas', !(await avisoDe(mp)) && await (async () => { await mp.evaluate(() => App.ir('viagens')); await mp.waitForTimeout(3200); return !(await avisoDe(mp)); })());

const N = await abrir({ ua: UA_IPHONE });
await entrar(N.p); await N.p.waitForFunction(() => !!document.getElementById('pwa14-banner'), null, { timeout: 8000 }).catch(() => { });
chk('A5 · numa sessão nova o aviso aparece de novo (uma vez por sessão) até a pessoa pedir para não mostrar', !!(await avisoDe(N.p)));
await N.p.click('#pwa14-banner [data-pb="nunca"]');
chk('A6 · "Não mostrar novamente" fecha o aviso e grava a escolha no aparelho (localStorage = nunca)', !(await avisoDe(N.p)) && await N.p.evaluate(() => localStorage.getItem('esp-painel:pwa14-banner') === 'nunca'));
await N.p.evaluate(() => { try { sessionStorage.removeItem('esp-painel:pwa14-banner:sessao'); } catch { } }); await N.p.reload();
if (await N.p.evaluate(() => __ate(() => document.querySelector('.login-form') || Sessao.ativa, 15000)) && await N.p.evaluate(() => !Sessao.ativa)) await entrar(N.p);
await N.p.waitForTimeout(4200);
chk('A7 · depois de "Não mostrar novamente" o aviso nunca mais aparece (mesmo em sessão nova)', !(await avisoDe(N.p)));
await N.ctx.close();

const A = await abrir({ ua: UA_ANDROID, antes: async (c, p) => { await p.addInitScript(() => { window.addEventListener('load', () => setTimeout(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__prompted = true; return Promise.resolve(); }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }, 300)); }); } });
await entrar(A.p); await A.p.waitForFunction(() => !!document.getElementById('pwa14-banner'), null, { timeout: 8000 }).catch(() => { });
const avA = await avisoDe(A.p);
chk('A8 · Android: o aviso mostra o passo "Instalar aplicativo" (sem o do iPhone) e ganha o botão "Instalar", que aciona o pedido de instalação do próprio Chrome', !!avA && /Instalar aplicativo/.test(avA.txt) && !/Adicionar à Tela de Início/.test(avA.txt) && avA.bts.includes('instalar'), avA);
await A.p.click('#pwa14-banner [data-pb="instalar"]'); await A.p.waitForTimeout(300);
chk('A9 · tocar em "Instalar" chama prompt() e fecha o aviso', await A.p.evaluate(() => window.__prompted === true) && !(await avisoDe(A.p)));
chk('A10 · as barras são as mesmas no Android', JSON.stringify(await barra(A.p)) === JSON.stringify(['Início', 'Viagens', 'Lojas / Rotina', 'Menu']));
await A.ctx.close();

const S = await abrir({ ua: UA_IPHONE, antes: async (c, p) => { await p.addInitScript(() => { const mm = window.matchMedia.bind(window); window.matchMedia = q => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, onchange: null, addEventListener() { }, removeEventListener() { }, addListener() { }, removeListener() { }, dispatchEvent() { return false; } } : mm(q); }); } });
await entrar(S.p); await S.p.waitForTimeout(4200);
const st = await S.p.evaluate(() => ({ sa: document.documentElement.classList.contains('pwa14-sa'), vp: document.querySelector('meta[name=viewport]').content, banner: !!document.getElementById('pwa14-banner'), barra: !!document.getElementById('bnav14') }));
chk('A11 · app já instalado (modo standalone): não mostra o aviso, ocupa a tela toda (viewport-fit=cover, para o env(safe-area-inset-*) valer) e mantém a barra inferior', st.sa && /viewport-fit=cover/.test(st.vp) && !st.banner && st.barra, st);
await S.ctx.close();

/* ---- Falco ---- */
const F = await abrir({ ua: UA_IPHONE });
const fal = await F.p.evaluate(async () => { const par = () => ({ man: document.querySelector('link[rel="manifest"]').getAttribute('href'), ico: document.querySelector('link[rel="apple-touch-icon"]').getAttribute('href'), tit: document.querySelector('meta[name="apple-mobile-web-app-title"]').content });
  const a = par(); Ambiente.gravar('rc'); Marca.aplicar(); const f = par(); const j = await (await fetch(f.man)).text(); const im = await fetch(f.ico); Ambiente.gravar('prod'); Marca.aplicar(); const v = par();
  return { a, f, v, semEsposende: !/esposende/i.test(j), icoOk: im.ok }; });
chk('F1 · na Falco o manifesto, o ícone do iPhone e o título do app trocam para a variante neutra (sem "Esposende") e voltam ao normal na Esposende', fal.a.man === '/manifest.json' && fal.f.man === '/manifest-falco.json' && fal.f.ico === '/icons/falco/apple-touch-icon.png' && fal.f.tit === 'Falco' && fal.semEsposende && fal.icoOk && fal.v.man === '/manifest.json' && fal.v.tit === 'Esposende', fal);
await F.ctx.close();

/* ---- perfis e permissões ---- */
console.log('\n--- 2b · permissões: a barra segue o que o perfil pode abrir ---');
const PERFIS = [['a', 'viagens + retaguarda + solicitações', ['Início', 'Viagens', 'Lojas / Rotina', 'Menu'], 2], ['b', 'viagens + solicitações', ['Início', 'Viagens', 'Lojas / Rotina', 'Menu'], 1], ['c', 'só retaguarda', ['Início', 'Lojas / Rotina', 'Menu'], 1], ['d', 'sem permissão nenhuma', ['Início', 'Menu'], 0], ['e', 'padrão do sistema (nada marcado: só Solicitações vem liberada)', ['Início', 'Lojas / Rotina', 'Menu'], 1]];
for (const [k, rot, esperado, nSheet] of PERFIS) {
  const X = await abrir({ ua: UA_IPHONE }); await entrar(X.p, CPF[k]); await X.p.waitForTimeout(700); await fechaBanner(X.p);
  const it = await barra(X.p), gv2 = await gaveta(X.p);
  const dentro = id => gv2.includes(id), rotinas = ['retaguarda', 'solicitacoes'].filter(dentro);
  const esperaDaGaveta = ['Início', ...(dentro('viagens') ? ['Viagens'] : []), ...(rotinas.length ? ['Lojas / Rotina'] : []), 'Menu'];
  chk(`P-${k.toUpperCase()}.1 perfil "${rot}": a barra mostra ${esperado.join(' · ')}`, JSON.stringify(it) === JSON.stringify(esperado), { it, gv2 });
  chk(`P-${k.toUpperCase()}.2 a barra bate com o que a gaveta (menu completo) deixa esse perfil abrir: nenhum atalho para módulo sem permissão e nenhum módulo permitido sem atalho`, JSON.stringify(it) === JSON.stringify(esperaDaGaveta) && rotinas.length === nSheet, { it, esperaDaGaveta, rotinas });
  if (nSheet === 1) { await X.p.click('#bnav14 [data-bn14="rotina"]'); await X.p.waitForTimeout(900); chk(`P-${k.toUpperCase()}.3 com um só destino possível, "Lojas / Rotina" vai direto para ele (sem folhinha)`, await X.p.evaluate(r => App.rota === r && document.getElementById('bn14-sheet')?.hidden !== false, rotinas[0]), rotinas); }
  if (nSheet === 2) { await X.p.click('#bnav14 [data-bn14="rotina"]'); await X.p.waitForTimeout(250); chk(`P-${k.toUpperCase()}.3 com dois destinos, abre a folhinha com Retaguarda e Solicitações`, await X.p.evaluate(() => document.querySelectorAll('#bn14-sheet button').length === 2)); }
  if (k === 'd') { await X.p.evaluate(() => App.ir('viagens')); await X.p.waitForTimeout(600); chk('P-D.3 mesmo digitando a rota à mão, o painel recusa o módulo (a barra nunca abre o que o servidor/menu não permite) e a barra continua com Início e Menu', await X.p.evaluate(() => App.rota === 'menu') && JSON.stringify(await barra(X.p)) === JSON.stringify(['Início', 'Menu'])); }
  await X.ctx.close();
}

/* ---- sair: a barra some ---- */
await mp.evaluate(() => App.ir('menu')); await mp.waitForTimeout(500);
await mp.click('[data-a="sess-sair"]'); await mp.waitForTimeout(1200);
chk('M21 · ao sair do painel (volta à tela de entrada) a barra inferior desaparece', await mp.evaluate(() => !Sessao.ativa && !document.getElementById('bnav14') && !document.body.classList.contains('bn14')));
await M.ctx.close();

/* ---------- service worker no navegador, inclusive sem rede ---------- */
console.log('\n--- 2b · service worker real (registro, cache da casca, modo sem rede) ---');
const srvOff = await sobe(8892);
const W = await abrir({ url: 'http://localhost:8892/', ua: UA_IPHONE });
const reg = await W.p.evaluate(async () => { const t0 = Date.now(); let r = null; while (Date.now() - t0 < 15000) { r = await navigator.serviceWorker.getRegistration(); if (r && r.active) break; await new Promise(x => setTimeout(x, 100)); } return r ? { escopo: new URL(r.scope).pathname, script: new URL((r.active || r.waiting || r.installing).scriptURL).pathname, estado: (r.active || {}).state } : null; });
chk('W1 · no celular o service worker /sw.js é registrado (escopo /) e fica ativo', !!reg && reg.escopo === '/' && reg.script === '/sw.js' && reg.estado === 'activated', reg);
await entrar(W.p); await W.p.waitForTimeout(800);
const cch = await W.p.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).map(r => new URL(r.url).pathname); return o; });
const todasCh = Object.values(cch).flat();
chk('W2 · o cache real só tem a casca (index.html, manifestos, ícones), mesmo depois do login e de ler dados: nenhuma resposta de /api/*', Object.keys(cch).join() === 'painel-casca-v15.14' && todasCh.includes('/index.html') && todasCh.every(p => p === '/index.html' || /^\/(manifest(-falco)?\.json|icons\/)/.test(p)) && !todasCh.some(p => /api/.test(p)), cch);
await W.p.reload(); await W.p.evaluate(() => __ate(() => document.querySelector('.login-form') || Sessao.ativa, 20000));
chk('W3 · depois do primeiro recarregamento a página já é controlada pelo service worker', await W.p.evaluate(() => !!navigator.serviceWorker.controller));
srvOff.kill(); await sleep(800);
await W.p.reload({ waitUntil: 'domcontentloaded' }).catch(() => { });
await W.p.waitForTimeout(2500);
const offl = await W.p.evaluate(() => ({ titulo: document.title, app: typeof App !== 'undefined' && typeof PWA14 !== 'undefined', corpo: document.body.innerText.length }));
chk('W4 · SEM REDE (servidor parado): o painel ainda abre pela casca guardada no aparelho (a tela abre; os dados dependem da conexão)', /Painel de Gestão Esposende/.test(offl.titulo) && offl.app && offl.corpo > 50, offl);
await W.ctx.close();

/* ---------- (c) desktop 1366×768: idêntico ao da v15.13 ---------- */
console.log('\n--- 2c · desktop 1366×768: idêntico ao da v15.13 ---');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pub1513-'));
fs.cpSync(path.join(raiz, 'public'), tmp, { recursive: true }); fs.writeFileSync(path.join(tmp, 'index.html'), semV1514);
for (const f of ['manifest.json', 'manifest-falco.json', 'sw.js']) fs.rmSync(path.join(tmp, f), { force: true }); fs.rmSync(path.join(tmp, 'icons'), { recursive: true, force: true });
await sobe(8891, tmp);
const tmp14 = fs.mkdtempSync(path.join(os.tmpdir(), 'pub1514-')); fs.cpSync(path.join(raiz, 'public'), tmp14, { recursive: true }); fs.writeFileSync(path.join(tmp14, 'index.html'), idx); await sobe(8893, tmp14); /* v15.14 reconstruída (sem a camada v15.15) */
const retrato = async url => {
  const { ctx, p } = await abrir({ url, mobile: false, largura: 1366, altura: 768 }); await entrar(p);
  const out = [];
  for (const rota of ['menu', 'viagens', 'retaguarda', 'solicitacoes']) {
    await p.evaluate(r => App.ir(r), rota); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '*{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}.rodape,.sync,.ver-badge,.rod-hora{visibility:hidden!important}' });
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(250);
    const estrutura = await p.evaluate(() => [...document.body.querySelectorAll('*')].filter(e => !/^(SCRIPT|STYLE)$/.test(e.tagName) && !e.closest('.rodape')).map(e => { const r = e.getBoundingClientRect(); return e.tagName + '#' + e.id + '.' + (typeof e.className === 'string' ? e.className : '') + '@' + [r.x, r.y, r.width, r.height].map(n => Math.round(n * 10) / 10).join(','); }).join('\n'));
    out.push({ rota, estrutura, img: await p.screenshot() });
  }
  const extra = await p.evaluate(async () => ({ bar: !!document.getElementById('bnav14'), bn14: document.body.classList.contains('bn14'), banner: !!document.getElementById('pwa14-banner'), sa: document.documentElement.classList.contains('pwa14-sa'), sheet: !!document.getElementById('bn14-sheet'), regs: 'serviceWorker' in navigator ? (await navigator.serviceWorker.getRegistrations()).length : 0, cel: typeof PWA14 !== 'undefined' ? PWA14.celular() : null, vp: document.querySelector('meta[name=viewport]').content, bodyCls: document.body.className }));
  return { ctx, p, out, extra };
};
const velho = await retrato('http://localhost:8891/'); await velho.ctx.close();
const novo = await retrato('http://localhost:8893/');
for (let i = 0; i < 4; i++) {
  const a = velho.out[i], n = novo.out[i], eq = a.estrutura === n.estrutura;
  chk(`D${i + 1}a · tela "${a.rota}" a 1366×768: mesma estrutura de elementos e MESMAS posições/tamanhos (${a.estrutura.split('\n').length} elementos) na v15.13 e na v15.14`, eq, eq ? '' : (() => { const x = a.estrutura.split('\n'), y = n.estrutura.split('\n'); const j = x.findIndex((l, k) => l !== y[k]); return { j, v13: x[j], v14: y[j], nx: x.length, ny: y.length }; })());
  chk(`D${i + 1}b · tela "${a.rota}" a 1366×768: a imagem da tela é idêntica, byte a byte, à da v15.13`, Buffer.compare(a.img, n.img) === 0, [a.img.length, n.img.length]);
}
chk('D5 · no desktop nada da camada existe: sem barra inferior, sem aviso, sem folhinha, sem classe nova no body/html, meta viewport original e NENHUM service worker registrado', novo.extra.bar === false && novo.extra.bn14 === false && novo.extra.banner === false && novo.extra.sa === false && novo.extra.sheet === false && novo.extra.regs === 0 && novo.extra.cel === false && novo.extra.vp === 'width=device-width, initial-scale=1' && !/bn14/.test(novo.extra.bodyCls), novo.extra);
const lim = await novo.p.evaluate(async () => { const r = []; for (const w of [769, 768, 769]) { await new Promise(x => setTimeout(x, 0)); window.__vw = w; } return r; });
await novo.p.setViewportSize({ width: 768, height: 900 }); await novo.p.waitForTimeout(500);
const em768 = await novo.p.evaluate(() => !!document.getElementById('bnav14'));
await novo.p.setViewportSize({ width: 769, height: 900 }); await novo.p.waitForTimeout(500);
const em769 = await novo.p.evaluate(() => ({ bar: !!document.getElementById('bnav14'), cls: document.body.classList.contains('bn14') }));
chk('D6 · o limite é exato: com 768 px de largura a barra aparece; com 769 px ela some por completo (DOM e classe) — acima disso o painel é o de sempre', em768 === true && em769.bar === false && em769.cls === false, { em768, em769 });
const anexDesk = await novo.p.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'ftAnexo'; i.setAttribute('accept', '.pdf,.jpg,.jpeg,.png'); document.body.appendChild(i); PWA14.anexos(); const r = i.getAttribute('accept'); i.remove(); return r; });
chk('D7 · no desktop os campos de anexo continuam com o filtro original (a câmera/galeria só é ampliada no celular)', anexDesk === '.pdf,.jpg,.jpeg,.png', anexDesk);
await novo.ctx.close();

chk('Z · nenhum erro de JavaScript durante o teste', errs.length === 0, errs);
for (const f of filhos) { try { f.kill(); } catch { } }
fs.rmSync(tmp, { recursive: true, force: true });
await b.close(); await db.end();
console.log(`\n${OK.length} verificações ok, ${FAIL.length} falha(s)`);
if (FAIL.length) { console.log('FALHAS:'); FAIL.forEach(f => console.log(' - ' + f)); }
process.exit(FAIL.length ? 1 : 0);
