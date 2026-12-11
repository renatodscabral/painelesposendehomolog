/* v15.6 · NAVEGADOR REAL (Chromium) + SERVIDOR REAL (Netlify Functions emuladas + Postgres) — DESEMPENHO do Ponto de Equilíbrio (meta: < 100 ms).
   Cenário de carga: 69 lojas ativas × 12 meses, ~1.500 colaboradores, 10 folhas importadas (rh_folhas), faturamento histórico de Jan–Nov/2026, parâmetros globais dos 12 meses.
   Mede, dentro da página (performance.now → dois requestAnimationFrame = pintura concluída), o tempo de cada interação com cliques reais:
     abertura da tela · troca de mês · Por mês ↔ Por semestre · filtro "Por loja" · chave de visão (Parâmetros Globais × Mensais) · digitar um parâmetro · abrir/fechar seção · troca de ano.
   Cada interação é repetida várias vezes; vale a MEDIANA e o PIOR caso (limite do pior caso = PE_LIMITE_PIOR_MS, padrão 150 ms; limite da mediana = PE_LIMITE_MS, padrão 100 ms).
   Também confere que a tela NÃO recria os gráficos (mesmas instâncias Chart) nem o DOM pesado das seções (mesmo nó da tabela de rateio) a cada clique, e que o cálculo do motor é memorizado (nenhum recálculo ao repetir a mesma interação).
   Dados 100% fictícios.   Uso (banco painel_bench semeado por /home/claude/w/bench156/seed.py — 69 lojas ativas):
     NETLIFY_DB_URL=postgres://postgres@127.0.0.1:54329/painel_bench NODE_PATH=<node_modules do projeto> node tests/e2e-pe-desempenho-156.cjs
   Opcional: CHARTJS=<chart.umd.js> · PE_FLAGS=0|1 (nenhum recurso liberado / todos liberados; padrão: todos) · PE_CPU=4 (CPU estrangulada 4×) · PE_JSON=<arquivo> (grava as medições) */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 900) : '')); };
const raiz = path.resolve(__dirname, '..'), PORTA = Number(process.env.PE_PORTA || 8897), U = `http://localhost:${PORTA}/`, TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const CHARTJS = process.env.CHARTJS || ['/home/claude/w/chartjs/package/dist/chart.umd.js', path.join(raiz, 'node_modules/chart.js/dist/chart.umd.js')].find(p => fs.existsSync(p));
const LIM = Number(process.env.PE_LIMITE_MS || 100), LIM_PIOR = Number(process.env.PE_LIMITE_PIOR_MS || 150), CPU = Number(process.env.PE_CPU || 1);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mediana = xs => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const fmt = v => v.toFixed(1).padStart(7) + ' ms';

let srv = null;
const subir = () => new Promise((ok, falha) => {
  srv = spawn('node', [path.join(raiz, 'tests/servidor-local.mjs'), String(PORTA)], { env: { ...process.env }, cwd: raiz, stdio: ['ignore', 'pipe', 'pipe'] });
  const t = setTimeout(() => falha(new Error('servidor local não subiu')), 20000);
  srv.stdout.on('data', d => { if (/painel local em/.test(String(d))) { clearTimeout(t); ok(); } }); srv.stderr.on('data', d => process.stderr.write('[srv] ' + d));
});
const derrubar = async () => { if (srv) { srv.kill('SIGTERM'); await sleep(500); srv = null; } };

(async () => {
  if (!process.env.NETLIFY_DB_URL) throw new Error('defina NETLIFY_DB_URL (banco painel_bench semeado)');
  await subir();
  const b = await chromium.launch(), erros = [], medidas = {};
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
  await p.route(/cdnjs.*chart/i, r => CHARTJS ? r.fulfill({ path: CHARTJS, contentType: 'application/javascript' }) : r.abort());
  await p.route(/cdnjs/, r => { if (/chart/i.test(r.request().url())) return r.continue(); return r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|xlsx|Falha ao carregar/.test(e.message)) erros.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|429|502|503/.test(m.text())) erros.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => {
    window.__QA_SEM_TRAVA_BACKUP = true; window.__QA_MODAL_AUTO_OK = true;
    window.__t0 = 0; ['click', 'change', 'input'].forEach(ev => document.addEventListener(ev, () => { window.__t0 = performance.now(); }, true));
  });
  await p.goto(U);
  await p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  /* login do QA master: na 1ª vez a senha é a temporária (e o painel pede a nova); nas seguintes, a senha nova */
  await enviar({ cpf: '529.982.247-25', senha: TEMP });
  if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) await enviar({ nova: NOVA, conf: NOVA });
  else if (await p.evaluate(() => !Sessao.ativa && !!document.querySelector('.login-form [name="senha"]'))) await enviar({ cpf: '529.982.247-25', senha: NOVA });
  const prontoTudo = await p.evaluate(() => __ate(() => Sessao.ativa && ['config', 'lojas', 'funcionarios', 'salarios', 'rh_folhas', 'pe_simulador', 'lojas_faturamento'].every(c => Repo.prontas.has(c)), 90000));
  chk('0 · painel logado e coleções do Ponto de Equilíbrio carregadas', prontoTudo);
  const cenario = await p.evaluate(() => ({ lojas: PontoEquilibrio.lojas().length, func: Repo.todos('funcionarios').length, folhas: Repo.todos('rh_folhas').length, fat: Repo.todos('lojas_faturamento').length }));
  chk('0b · cenário de carga: 69 lojas ativas, ~1.500 colaboradores, 30 documentos de folha e 69 históricos de faturamento', cenario.lojas === 69 && cenario.func > 1400 && cenario.folhas === 30 && cenario.fat === 69, cenario);
  /* recursos: v13.65 e v13.68.1 ligados (Produção depois de "Liberar versão") ou desligados */
  const flags = process.env.PE_FLAGS === '0' ? 0 : 1;
  /* Produção depois de "Liberar versão": TODOS os recursos ligados (inclui Layout adaptativo v13.94 e Tabelas v13.99, que observam o DOM); desligado: como numa instalação sem nenhuma liberação */
  await p.evaluate(f => { const o = Recursos.ativo.bind(Recursos); Recursos.ativo = k => f ? true : o(k); }, flags);
  const cdp = CPU > 1 ? await c.newCDPSession(p) : null; if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const rotulo = flags ? 'TODOS os recursos liberados (Produção após "Liberar versão")' : 'nenhum recurso liberado'; console.log(`\n=== ${rotulo} · CPU ${CPU}× · limite mediana ${LIM} ms · pior caso ${LIM_PIOR} ms ===`);
  await p.evaluate(() => { PontoEquilibrio.ui.ano = 2026; PontoEquilibrio.ui.mes = 9; PontoEquilibrio.ui.periodo = 'mes'; PontoEquilibrio.ui.usarMedia = true; });
  const pintado = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now() - window.__t0)))));
  const esperaGraficos = () => p.evaluate(() => __ate(() => ['peCmp', 'peComp', 'peEvo', 'peLivre'].every(id => PontoEquilibrio._charts[id] && document.body.contains(PontoEquilibrio._charts[id].canvas)), 15000));
  const registra = (nome, v) => { (medidas[nome] ||= []).push(v); };

  /* 1 · ABERTURA (vários ciclos: sair para o menu e voltar).
     ciclo 0 = 1ª abertura da sessão (JIT do navegador e Chart.js a frio: custo único, medido à parte, só com teto de pior caso);
     ciclos 1-5 = "fria" (5 amostras: a mediana de 3 oscilava ±30 ms numa VM de 2 núcleos): o motor perde TODA a memória (memo + _rev) antes de abrir, mas o código já está aquecido;
     ciclos 6-10 = "quente": a memória do motor está preenchida. */
  for (let i = 0; i < 11; i++) {
    await p.evaluate(() => { App.ir('menu'); }); await p.waitForTimeout(250);
    if (i >= 1 && i <= 5) await p.evaluate(() => { PontoEquilibrio._memo = {}; PontoEquilibrio._h = new Map(); PontoEquilibrio._rev++; });
    const t = await p.evaluate(async () => { const t0 = performance.now(); App.ir('equilibrio'); const sync = performance.now() - t0; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return { sync, pintado: performance.now() - t0 }; });
    await esperaGraficos();
    registra(i === 0 ? '1ª abertura da sessão (JIT/Chart.js a frio)' : i <= 5 ? 'abertura (fria: motor sem cache)' : 'abertura (quente)', t.pintado); if (i > 0) registra('  └ só a montagem síncrona (App.ir)', t.sync);
  }

  /* 2 · INTERAÇÕES com cliques reais */
  await p.evaluate(() => { document.querySelectorAll('#modais .overlay [data-x]').forEach(x => x.click()); });
  const marca = () => p.evaluate(() => ({ graf: ['peCmp', 'peComp', 'peEvo', 'peLivre'].map(id => PontoEquilibrio._charts[id]?.id ?? -1).join(','), tab: document.querySelector('.pe-tab-in')?.__marca ?? (document.querySelector('.pe-tab-in') && (document.querySelector('.pe-tab-in').__marca = Math.random())) }));
  await p.waitForTimeout(10000); /* v15.15: o painel se redesenha ~3 s depois do login, quando chega o eco da gravação do "último acesso" (já era assim na v15.14); em máquina carregada o eco chega mais tarde e recriava os gráficos no meio dos ciclos — espera o eco antes de marcar os gráficos */
  const m0 = await marca();
  for (let ciclo = 0; ciclo < 4; ciclo++) {
    for (const mes of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) { await p.click(`.pe-meses button[data-v="${mes}"]`); registra('troca de mês (Jan…Dez)', await pintado()); }
    await p.click('button[data-a="pe-periodo"][data-v="semestre"]'); registra('Por mês → Por semestre', await pintado());
    for (const s of [2, 1]) { await p.click(`.pe-meses button[data-a="pe-sem"][data-v="${s}"]`); registra('troca de semestre', await pintado()); }
    await p.click('button[data-a="pe-periodo"][data-v="mes"]'); registra('Por semestre → Por mês', await pintado());
    const gAntesLoja = ciclo === 0 ? await marca() : null;
    for (const v of ['loja-005', 'loja-012', '']) { await p.selectOption('#peLoja', v); registra('filtro "Por loja"', await pintado()); }
    if (ciclo === 0) { await p.waitForTimeout(300); const gDepoisLoja = await marca(), a = gAntesLoja.graf.split(','), d = gDepoisLoja.graf.split(','); chk('2b · filtro "Por loja": só o gráfico de custos (cascata da Rede ↔ barras empilhadas da loja) é recriado; os outros 3 seguem os mesmos objetos', a.filter((x, i) => x !== d[i]).length <= 1 && a[0] === d[0] && a[2] === d[2] && a[3] === d[3], { a, d }); }
    for (const v of ['media', 'mes']) { await p.click(`button[data-a="pe-base"][data-v="${v}"]`); registra('chave de visão (Globais × Mensais)', await pintado()); }
    await p.click('.pe-meses button[data-v="9"]');
    for (const valor of ['1850000', '1900000', '1950000']) { await p.fill('#pe_global_09_sedeOp', valor); registra('digitar um parâmetro global (Desp. sede)', await pintado()); }
    await p.fill('#pe_global_09_sedeOp', '1800000');
    for (const s of ['integ', 'rateio', 'integ', 'rateio']) { await p.click(`button[data-a="pe-sec"][data-v="${s}"]`); registra('abrir/fechar seção (Dados integrados / Rateio)', await pintado()); }
    await p.click('button[data-a="pe-descartar"]').catch(() => { });
  }
  await p.waitForTimeout(500);
  const m1 = await marca(), g0 = m0.graf.split(','), g1 = m1.graf.split(',');
  chk('2 · após todos os ciclos de cliques, os gráficos de faturamento × P.E., evolução e margem livre continuam sendo os MESMOS objetos Chart.js (nunca recriados); só o de custos muda de forma entre Rede e loja', g0[0] === g1[0] && g0[2] === g1[2] && g0[3] === g1[3] && !m1.graf.includes('-1'), { antes: m0, depois: m1 });
  /* troca de ano (carrega os parâmetros de outro ano; ano futuro projeta folha e ocupação) */
  for (let i = 0; i < 3; i++) { for (const ano of ['2027', '2026']) { await p.selectOption('#peAno', ano); registra('troca de ano (2026 ↔ 2027)', await pintado()); await p.waitForTimeout(150); } }

  /* 3 · RELATÓRIO */
  const nomes = Object.keys(medidas); let lin = '\n' + 'interação'.padEnd(54) + 'n'.padStart(4) + '  mediana'.padStart(12) + '     pior'.padStart(12) + '\n' + '-'.repeat(84);
  const resumo = {};
  for (const n of nomes) { const xs = medidas[n], med = mediana(xs), pior = Math.max(...xs); resumo[n] = { n: xs.length, mediana: +med.toFixed(1), pior: +pior.toFixed(1) }; lin += '\n' + n.padEnd(54) + String(xs.length).padStart(4) + fmt(med) + ' ' + fmt(pior); }
  console.log(lin + '\n');
  if (process.env.PE_JSON) fs.writeFileSync(process.env.PE_JSON, JSON.stringify({ rotulo, cpu: CPU, resumo }, null, 1));
  for (const n of nomes) {
    if (/só a montagem/.test(n)) continue; const r = resumo[n];
    if (/^1ª abertura/.test(n)) { chk(`3 · ${n}: ${r.pior} ms < ${LIM_PIOR * 3} ms (custo único da sessão: código ainda sem JIT; informativo, teto de 3× o pior caso)`, r.pior < LIM_PIOR * 3, r); continue; }
    chk(`3 · ${n}: mediana ${r.mediana} ms < ${LIM} ms e pior caso ${r.pior} ms < ${LIM_PIOR} ms`, r.mediana < LIM && r.pior < LIM_PIOR, r);
  }
  chk('4 · sem erros de página no console', erros.length === 0, erros.slice(0, 5));
  await b.close(); await derrubar();
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); process.exit(FAIL.length ? 1 : 0);
})().catch(async e => { console.error('ERRO NO TESTE', e); await derrubar(); process.exit(2); });
