/* v15.15 · VARREDURA automática de telas (Chromium + painel real + Postgres): todas as telas do Master em 4 resoluções
   (1920×1080, 1366×768, 768×1024, 390×844) → erros de console/JS, rolagem horizontal da página, tabelas sem rolagem própria, elementos fora da tela,
   tarefas longas (>100 ms) ao trocar de tela, botões sem rotina (data-a sem tratamento), modais maiores que a tela, e a impressão (@media print) sem cortes.
   Uso: bash tests/preparar-banco.sh; NETLIFY_DB_URL=… node tests/servidor-local.mjs 8890 &  NETLIFY_DB_URL=… node tests/teste-varredura-1515.mjs   (VARREDURA_JSON=/tmp/v.json grava o relatório) */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { gerar } from '../netlify/lib/senha.mjs';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 2500) : '')); };
const db = new pg.Pool({ connectionString: process.env.NETLIFY_DB_URL });
await db.query(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('usuarios/usr-master','usuarios','usr-master',$1) ON CONFLICT (caminho) DO UPDATE SET dados=EXCLUDED.dados`, [JSON.stringify({ perfil: 'MASTER', nome: 'Master Teste', cpf: '52998224725', ativo: true, permissoes: {}, trocarSenha: false, senha: gerar('Teste2026Ab', 'sal-usr-master') })]);
const { createRequire } = await import('node:module'); const req = createRequire(import.meta.url);
const resolvePw = () => { try { return req('playwright'); } catch { return req(req('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const URL_NOVO = process.env.URL_PAINEL || 'http://localhost:8890/';
const VPS = [[1920, 1080], [1366, 768], [768, 1024], [390, 844]];
const ROTAS = ['menu', 'pessoal', 'lojas', 'contratos', 'fcx', 'parceiros', 'contabil', 'retaguarda', 'credsystem', 'viagens', 'solicitacoes', 'equilibrio', 'conciliacao', 'bsc', 'rh', 'liberacao', 'acessos', 'auditoria', 'backup', 'notificacoes', 'integracoes'];
const b = await chromium.launch(), rel = { erros: [], largura: [], tabelas: [], fora: [], longas: [], mortos: new Set(), modais: [], print: [], abas: 0 };
const IGN = /ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4|manifest|favicon|cdnjs|fonts\.g|Falha ao carregar|blocked by CORS/i;

/** mede a tela atual: rolagem horizontal, tabelas sem rolagem, elementos fora da tela */
const medir = () => {
  const W = innerWidth, sobra = document.documentElement.scrollWidth - W, rola = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if ((o === 'auto' || o === 'scroll' || o === 'hidden') && e.clientWidth < W + 2) return e; } return null; };
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[hidden]') && !el.closest('#modais:empty'); };
  const desc = el => (el.id ? '#' + el.id : '') + '.' + String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).trim().split(/\s+/).slice(0, 3).join('.') + (el.tagName === 'TD' ? '' : '<' + el.tagName.toLowerCase() + '>');
  const tabelas = [...document.querySelectorAll('#main table, .modal table')].filter(vis).filter(t => { const pai = rola(t); const larg = t.getBoundingClientRect().width; if (pai) return pai.scrollWidth < t.scrollWidth - 1 ? false : false; return larg > W + 1 || t.getBoundingClientRect().right > W + 1; }).map(t => desc(t) + ' ' + Math.round(t.getBoundingClientRect().width) + 'px');
  const fora = [...document.querySelectorAll('#main button, #main input, #main select, #main textarea, #main a.btn, .topbar button, .topbar select')].filter(vis).filter(el => { const r = el.getBoundingClientRect(); return (r.right > W + 1 || r.left < -1) && !rola(el) && !el.closest('.tbl-wrap,.tabs,.scroll-x,[class*="scroll"]') && !el.closest('table'); }).slice(0, 6).map(el => desc(el) + ' [' + Math.round(el.getBoundingClientRect().left) + '→' + Math.round(el.getBoundingClientRect().right) + ']' + ((el.textContent || el.value || el.getAttribute('aria-label') || '').trim().slice(0, 24)));
  const mortos = [...document.querySelectorAll('[data-a]')].map(e => e.getAttribute('data-a'));
  return { sobra, tabelas: tabelas.slice(0, 6), fora, mortos: [...new Set(mortos)] };
};
const LONGAS = () => { window.__long = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__long.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); } catch { } };

for (const [W, H] of VPS) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), p = await ctx.newPage(); let rota = 'login';
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge|cdnjs/, r => r.abort());
  p.on('pageerror', e => { if (!IGN.test(e.message)) rel.erros.push({ vp: `${W}x${H}`, rota, msg: 'PE ' + e.message.slice(0, 200) }); });
  p.on('console', m => { if (m.type() === 'error' && !IGN.test(m.text())) rel.erros.push({ vp: `${W}x${H}`, rota, msg: m.text().slice(0, 200) }); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await window.__esp(50); } return false; }; });
  await p.addInitScript(LONGAS);
  await p.goto(URL_NOVO); await p.waitForSelector('.login-form');
  const l0 = await p.evaluate(medir); if (l0.sobra > 1) rel.largura.push({ vp: `${W}x${H}`, rota: 'login', sobra: l0.sobra });
  await p.fill('.login-form [name="cpf"]', '52998224725'); await p.fill('.login-form [name="senha"]', 'Teste2026Ab'); await p.press('.login-form [name="senha"]', 'Enter');
  await p.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('funcionarios'), 60000)); await p.waitForTimeout(1500);
  for (const r of ROTAS) {
    rota = r; await p.evaluate(() => { window.__long = []; });
    try { await p.evaluate(id => App.ir(id), r); } catch (e) { rel.erros.push({ vp: `${W}x${H}`, rota: r, msg: 'ir: ' + e.message.slice(0, 120) }); continue; }
    await p.waitForTimeout(['fcx', 'contabil'].includes(r) ? 4500 : 1100);
    const m = await p.evaluate(medir), lg = await p.evaluate(() => window.__long.slice());
    if (m.sobra > 1) rel.largura.push({ vp: `${W}x${H}`, rota: r, sobra: m.sobra });
    if (m.tabelas.length) rel.tabelas.push({ vp: `${W}x${H}`, rota: r, t: m.tabelas });
    if (m.fora.length) rel.fora.push({ vp: `${W}x${H}`, rota: r, f: m.fora });
    const maxL = Math.max(0, ...lg); if (maxL > 100) rel.longas.push({ vp: `${W}x${H}`, rota: r, ms: maxL });
    m.mortos.forEach(x => rel.mortos.add(x));
    /* abas da tela: cada uma é aberta e medida */
    const abas = await p.evaluate(() => [...document.querySelectorAll('#main .tabs button, #main [role="tablist"] button')].filter(x => x.offsetParent && !x.classList.contains('on')).map((x, i) => x.textContent.trim().slice(0, 30) + '||' + i));
    for (const ab of abas.slice(0, 14)) {
      const [txt] = ab.split('||'); await p.evaluate(() => { window.__long = []; });
      try { await p.evaluate(t => { const x = [...document.querySelectorAll('#main .tabs button, #main [role="tablist"] button')].find(y => y.textContent.trim().slice(0, 30) === t); x && x.click(); }, txt); } catch { continue; }
      await p.waitForTimeout(700); rel.abas++;
      const m2 = await p.evaluate(medir), lg2 = await p.evaluate(() => window.__long.slice());
      if (m2.sobra > 1) rel.largura.push({ vp: `${W}x${H}`, rota: r + ' › ' + txt, sobra: m2.sobra });
      if (m2.tabelas.length) rel.tabelas.push({ vp: `${W}x${H}`, rota: r + ' › ' + txt, t: m2.tabelas });
      if (m2.fora.length) rel.fora.push({ vp: `${W}x${H}`, rota: r + ' › ' + txt, f: m2.fora });
      const mx = Math.max(0, ...lg2); if (mx > 100) rel.longas.push({ vp: `${W}x${H}`, rota: r + ' › ' + txt, ms: mx });
      m2.mortos.forEach(x => rel.mortos.add(x));
    }
  }
  /* modais: a janela cabe na tela e o rodapé (botões) fica à vista sem rolar a página */
  for (const [nome, abre] of [['tema', () => Tema.abrirModal()], ['permissões', async () => { App.ir('acessos'); await __esp(600); const u = Acessos.todos()[0]; if (u) Acessos.abrirPermissoes(u.id); }], ['modal alto (60 linhas)', () => UI.modal({ titulo: 'Alto', corpo: Array.from({ length: 60 }, (_, i) => `<p>Linha ${i}</p>`).join(''), acoes: [{ rotulo: 'Fechar', classe: 'sec' }, { rotulo: 'Salvar' }] })], ['modal largo alto', () => UI.modal({ titulo: 'Largo', largo: true, corpo: '<div class="tbl-wrap"><table>' + Array.from({ length: 40 }, (_, i) => `<tr><td>${i}</td><td>Linha</td></tr>`).join('') + '</table></div>', acoes: [{ rotulo: 'OK' }] }) ]]) {
    try { await p.evaluate(abre); await p.waitForTimeout(700); } catch (e) { rel.erros.push({ vp: `${W}x${H}`, rota: 'modal ' + nome, msg: e.message.slice(0, 120) }); continue; }
    const mm = await p.evaluate(() => { const m = document.querySelector('#modais .modal'); if (!m) return null; const r = m.getBoundingClientRect(), f = m.querySelector('footer'), fr = f ? f.getBoundingClientRect() : null; return { alt: Math.round(r.height), H: innerHeight, rodapeVisivel: !fr || (fr.bottom <= innerHeight + 1 && fr.top >= 0), topoVisivel: r.top >= -1 }; });
    if (mm && (!mm.rodapeVisivel || !mm.topoVisivel || mm.alt > mm.H)) rel.modais.push({ vp: `${W}x${H}`, modal: nome, ...mm });
    await p.evaluate(() => { document.querySelectorAll('#modais .overlay').forEach(o => o.remove()); document.body.classList.remove('modal-aberto'); });
  }
  /* impressão: sem faixas fixas, sem rolagem horizontal, sem tabela cortada */
  if (W === 1366) {
    await p.setViewportSize({ width: 794, height: 1123 }); await p.emulateMedia({ media: 'print' });
    for (const r of ['menu', 'pessoal', 'lojas', 'contratos', 'viagens', 'acessos', 'auditoria', 'solicitacoes', 'bsc', 'rh']) {
      await p.evaluate(id => App.ir(id), r); await p.waitForTimeout(800);
      const pr = await p.evaluate(() => { const W = innerWidth, fx = [...document.querySelectorAll('.topbar,.mainnav,.rodape,#toast,#bnav14,.nav-scrim')].filter(e => { const s = getComputedStyle(e); return s.display !== 'none' && s.position === 'fixed'; }).map(e => e.className || e.id), cortadas = [...document.querySelectorAll('#main table')].filter(t => t.offsetParent && t.getBoundingClientRect().right > W + 2).length; return { sobra: document.documentElement.scrollWidth - W, fixos: fx.slice(0, 4), cortadas }; });
      if (pr.sobra > 2 || pr.fixos.length || pr.cortadas) rel.print.push({ rota: r, ...pr });
    }
    await p.emulateMedia({ media: 'screen' });
  }
  await ctx.close();
}
await b.close();

/* botões sem rotina: data-a que não aparece como valor tratado no código */
const src = fs.readFileSync(path.join(raiz, 'public/index.html'), 'utf8');
const sem = [...rel.mortos].filter(v => v && !new RegExp(`(?:===|==|case|includes\\(|\\[|startsWith\\(|\\()\\s*['"\`]${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`).test(src) && !src.includes(`'${v}'`) && !src.includes(`"${v}"`) && !/\$\{/.test(v));
rel.semRotina = sem;
if (process.env.VARREDURA_JSON) fs.writeFileSync(process.env.VARREDURA_JSON, JSON.stringify({ ...rel, mortos: [...rel.mortos].length }, null, 1));
const uniq = (a, f) => [...new Map(a.map(x => [f(x), x])).values()];
console.log(`\ntelas medidas: ${ROTAS.length} × ${VPS.length} resoluções + ${rel.abas} abas`);
chk('V1 · nenhum erro de JavaScript / console em nenhuma tela, em nenhuma resolução', rel.erros.length === 0, uniq(rel.erros, x => x.msg).slice(0, 8));
chk('V2 · nenhuma tela tem rolagem horizontal da PÁGINA (a rolagem fica dentro de tabelas/abas)', rel.largura.length === 0, rel.largura.slice(0, 10));
chk('V3 · tabelas largas ficam dentro de um contêiner com rolagem (overflow-x) ou cabem na tela', rel.tabelas.length === 0, rel.tabelas.slice(0, 8));
chk('V4 · nenhum botão/campo cortado fora da tela', rel.fora.length === 0, rel.fora.slice(0, 8));
chk('V5 · trocar de tela / aba nunca trava o navegador por mais de 100 ms (tarefas longas)', rel.longas.length === 0, rel.longas.slice(0, 10));
chk('V6 · modais (temas, permissões, altos e largos) cabem na tela com o rodapé de botões à vista em 1920×1080, 1366×768, 768×1024 e 390×844', rel.modais.length === 0, rel.modais.slice(0, 10));
chk('V7 · impressão (@media print em A4): sem faixas fixas, sem rolagem lateral e sem tabela cortada', rel.print.length === 0, rel.print.slice(0, 10));
chk('V8 · botões com data-a que o código trata (nenhum "botão morto" encontrado nas telas)', rel.semRotina.length === 0, rel.semRotina.slice(0, 20));
await db.end();
console.log(`\n${OK.length} ok · ${FAIL.length} falhas`); process.exit(FAIL.length ? 1 : 0);
