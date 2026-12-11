/* Painel de Gestão · Service Worker v15.14 (PWA) — leve, Network-First, só da CASCA visual.
 *
 * O que ele faz:
 *   • guarda uma cópia da casca (index.html, ícones e manifestos) e só a usa quando a rede FALHA (aparelho sem sinal);
 *   • com rede, a resposta é sempre a do servidor (Network-First): um deploy novo do Netlify vale na hora, sem versão velha presa;
 *   • NUNCA toca em /api/* nem em /.netlify/*, nem em POST/PUT/DELETE, nem em outro domínio: dados sempre ao vivo do PostgreSQL;
 *   • não guarda fcx.html, contabilidade*.html, planilhas, anexos nem qualquer resposta de função.
 * Nada aqui grava dado do painel: o cache só tem arquivos estáticos públicos.
 */
const VERSAO = 'v15.14';
const CACHE = 'painel-casca-' + VERSAO;
const PREFIXO = 'painel-casca-';
const SHELL = '/index.html';
const CASCA = [
  SHELL, '/manifest.json', '/manifest-falco.json',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-192.png', '/icons/icon-maskable-512.png', '/icons/apple-touch-icon.png',
  '/icons/falco/icon-192.png', '/icons/falco/icon-512.png', '/icons/falco/icon-maskable-192.png', '/icons/falco/icon-maskable-512.png', '/icons/falco/apple-touch-icon.png',
];

/** Só a casca visual entra no cache: o documento do painel (navegação para / ou /index.html), os manifestos e os ícones. */
function ehCasca(url) {
  const p = url.pathname;
  return p === '/' || p === SHELL || p === '/manifest.json' || p === '/manifest-falco.json' || /^\/icons\/(falco\/)?[\w.-]+\.png$/.test(p);
}
/** Dados e funções nunca passam pelo cache. */
function ehDado(url) { return url.pathname.startsWith('/api/') || url.pathname === '/api' || url.pathname.startsWith('/.netlify/'); }
/** A chave do documento do painel é sempre /index.html (qualquer ?consulta ou #rota cai na mesma cópia). */
function chaveDe(url) { return url.pathname === '/' ? SHELL : url.pathname; }

self.addEventListener('install', ev => {
  self.skipWaiting();
  ev.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // um arquivo que falhe não impede a instalação (allSettled); cache: 'reload' pula o cache HTTP do navegador
    await Promise.allSettled(CASCA.map(u => c.add(new Request(u, { cache: 'reload' }))));
  })());
});

self.addEventListener('activate', ev => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIXO) && k !== CACHE) await caches.delete(k); // limpa versões antigas
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;                                  // gravações nunca passam por aqui
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                   // outros domínios (fontes, CDN): navegador decide
  if (ehDado(url)) return;                                           // /api/* e /.netlify/*: direto na rede, sem cache, sem interceptar
  if (req.headers.has('range')) return;
  if (!ehCasca(url)) return;                                         // fcx.html, contabilidade*.html, anexos…: não é casca
  if (req.mode === 'navigate' && url.pathname !== '/' && url.pathname !== SHELL) return;
  ev.respondWith(redeDepoisCache(req, url));
});

async function redeDepoisCache(req, url) {
  const chave = chaveDe(url);
  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === 'basic') {
      const c = await caches.open(CACHE);
      const antes = await c.match(chave);
      const novo = res.headers.get('etag') || res.headers.get('last-modified') || '';
      const velho = antes ? (antes.headers.get('etag') || antes.headers.get('last-modified') || '') : '';
      if (!antes || !novo || novo !== velho) await c.put(chave, res.clone()); // não regrava 4 MB se nada mudou
      return res;
    }
    if (res && res.status < 500) return res;                         // 3xx/4xx são respostas de verdade do servidor
    throw new Error('http ' + (res && res.status));
  } catch (e) {
    const c = await caches.open(CACHE);
    const guardado = await c.match(chave);
    if (guardado) return guardado;                                   // sem rede: a casca guardada
    return Response.error();
  }
}
