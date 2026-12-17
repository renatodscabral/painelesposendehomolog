/* v15.4.1 · DFC COM 40.734 TRANSAÇÕES OFX NO MÊS + 18.615 SAÍDAS, NO NAVEGADOR REAL (Chromium + servidor local + Postgres) — dados FICTÍCIOS (massa.cjs, determinística).
   Mede, dentro do navegador, os QUADROS (requestAnimationFrame) e as TAREFAS LONGAS (PerformanceObserver) ao: abrir DFC › Extratos OFX, trocar a categoria de um lançamento (várias vezes
   seguidas), clicar em "Recalcular Desdobramento CNAB" e trocar de conta/filtro; confere a regra mais específica (Regra #27 STAR FLEX), o selo "Regra #n · termo", a proteção do cruzamento
   de avulsos, "abatido via ERP", o salvamento com debounce de 1.200 ms (um só save) e o Repasse Credsystem (Item 388) de R$ 7.522.061,06.
   Uso (banco novo + servidor local na porta 8890):
     export NETLIFY_DB_URL=postgres://postgres@127.0.0.1:54329/painel_teste; bash tests/preparar-banco.sh
     node tests/servidor-local.mjs 8890 &
     NODE_PATH=<node_modules do projeto> node tests/e2e-dfc-estresse-1541.cjs        (MEDIR=1 só imprime os números, sem reprovar: usado para o "antes") */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { gerarMassa } = require('./estresse-dfc-1541/massa.cjs');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1800) : '')); };
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X', MEDIR = !!process.env.MEDIR;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LIMITE = 100; /* nenhum quadro acima de 100 ms (exigência do hotfix) */
const LIMITE_TAREFA = 120; /* tarefa longa (≥ 50 ms): alvo ≤ 100 ms; 20% de margem para a variação do ambiente (coleta de lixo do navegador sem script: nas rodadas finais ficou entre 52 e 102 ms) */

(async () => {
  const b = await chromium.launch(), errs = [], reqs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 950 } }), M = await ctx.newPage();
  await M.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort()); await M.route(/cdnjs/, r => r.abort());
  await M.addInitScript(() => {
    window.__QA_SEM_TRAVA_BACKUP = true; window.__QA_MODAL_AUTO_OK = true; window.__fr = { gaps: [], max: 0 }; window.__lt = []; let ult = performance.now();
    const tick = t => { const d = t - ult; if (d > 55) window.__fr.gaps.push([Math.round(t), Math.round(d)]); if (d > window.__fr.max) window.__fr.max = d; ult = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }); } catch { /* sem longtask */ }
    window.__loaf = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__loaf.push({ d: Math.round(e.duration), rs: Math.round(e.renderStart - e.startTime), sl: Math.round(e.styleAndLayoutStart - e.startTime), b: Math.round(e.blockingDuration), sc: e.scripts.map(x => [x.invokerType, x.sourceFunctionName || x.invoker || '', Math.round(x.duration)]).slice(0, 4) }))).observe({ type: 'long-animation-frame' }); } catch { /* sem long-animation-frame */ }
  });
  M.on('pageerror', e => errs.push('PE ' + e.message)); M.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409/.test(m.text())) errs.push(m.text()); });
  M.on('dialog', d => d.dismiss().catch(() => { }));
  M.on('request', r => { if (r.method() !== 'GET' && /\/api\/docs/.test(r.url())) reqs.push({ t: Date.now(), m: r.method(), u: r.url().replace(/^https?:\/\/[^/]+/, ''), enc: r.headers()['content-encoding'] || '', n: (r.postDataBuffer() || Buffer.alloc(0)).length }); });
  const ponta = () => M.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const enviar = async campos => { await M.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await M.fill(`.login-form [name="${k}"]`, v); await M.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await M.waitForTimeout(900); };
  await M.goto(U); await ponta(); await enviar({ cpf: '529.982.247-25', senha: TEMP }); await enviar({ nova: NOVA, conf: NOVA });
  await M.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config'), 30000));
  await M.evaluate(async () => { const d = (await Cloud.adapter.get('config/recursos')) || {}, { id, ...x } = d; Object.keys(Recursos.LISTA).forEach(k => { x[k] = { ...Recursos.LISTA[k], ativo: true, desde: new Date().toISOString() }; }); await Cloud.adapter.set('config/recursos', x); });
  await M.reload(); await ponta(); await M.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config'), 30000)); await M.waitForTimeout(900);

  /* ---------- semeadura: contas, 48 partes de extrato (40.734 lançamentos), regras do usuário, 18.615 saídas ---------- */
  let t0 = Date.now();
  const resumo = await M.evaluate(async ({ src }) => {
    const m = new Function('return ' + src)()(); window.__massa = m.resumo;
    for (const c of m.contas) await Cloud.adapter.set('contasBancarias/' + c.id, c);
    for (const p of m.partes) await Cloud.adapter.set('extratos/' + p.id, p.dados);
    const base = JSON.parse(JSON.stringify(DFC_REGRAS_PADRAO)), regras = [...m.regrasUsuario.topo, ...base, ...m.regrasUsuario.fim];
    await Cloud.adapter.set('config/dfc', { regras, regras_inicializadas: true, regras_rev: 1 });
    await FCX.storage.set('esp2:saidas', JSON.stringify(m.saidas));
    return { ...m.resumo, regras: regras.length };
  }, { src: gerarMassa.toString() });
  console.log('     (massa semeada em ' + Math.round((Date.now() - t0) / 1000) + ' s) ' + JSON.stringify({ ...resumo, colisaoIds: undefined }));
  await M.reload(); await ponta(); await M.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('extratos') && Repo.prontas.has('config'), 90000)); await M.waitForTimeout(1500);
  const n0 = await M.evaluate(() => ({ tx: FluxoDFC.transacoes().length, regras: DFC.regras().length, versao: document.querySelector('.ver-badge')?.innerText }));
  chk('massa no painel: 40.734 lançamentos OFX (48 partes de 900) e 27 regras (8 do usuário + 18 padrão + a Regra #27)', n0.tx === 40734 && n0.regras === 27, n0);

  if (process.env.TRACE) await M.evaluate(() => { /* diagnóstico: cronometra as funções candidatas e guarda as que passam de 15 ms */
    window.__tr = []; window.__trMin = 8; const env = (o, k, nome) => { const f = o[k]; if (typeof f !== 'function') return; o[k] = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { const d = performance.now() - t; if (d > (window.__trMin || 15)) window.__tr.push([nome || k, Math.round(d), Math.round(t)].concat(d > 50 && /consolidar|renderDFC|calcular/.test(nome || k) ? [String(new Error().stack).split('\n').slice(2, 9).map(x => x.replace(/^\s*at\s+/, '').replace(/\(.*[\\/]/, '(')).join(' < ')] : [])); } }; };
    ['render', 'agendarRender'].forEach(k => env(App, k, 'App.' + k));
    ['renderExtratos', 'toolbarForn05', 'toolbarCat19', 'listaFiltrada19', 'afterRender', 'renderDFC', 'renderCruzamento', 'renderRegras', 'planoCnab17', 'transacoes', 'trDFC', 'transacoesDFC', 'atualizarBaseDFC', 'celulaForn05', 'linhaCnab17', 'linhaCP09', 'origemRot05', 'painelCnab17', 'recalcularCnab17', 'garantirCnab17', 'mesesBanco', 'docsDaConta', 'toolbarExtratos', 'botoesPagto17', 'itensPendentes152'].forEach(k => env(FluxoDFC, k, 'FluxoDFC.' + k));
    ['consolidar', 'classificar'].forEach(k => { if (k === 'consolidar') env(DFC, k, 'DFC.' + k); });
    ['extratos', 'editar', 'gravar'].forEach(k => env(Hot1541, k, 'Hot1541.' + k));
    ['atualizarBases', 'aoRenderizar', 'garantirMeses', 'reaplicar', 'sincronizar'].forEach(k => env(Dfc13, k, 'Dfc13.' + k));
    ['expandir'].forEach(k => env(CNAB17, k, 'CNAB17.' + k));
    if (window.FCX && FCX.render) env(FCX, 'render', 'FCX.render');
    if (window.TP) ['aplicar', 'montar', 'varrer'].forEach(k => env(TP, k, 'TP.' + k));
  });
  /* ---------- medição ---------- */
  const zerar = () => M.evaluate(() => { window.__fr.gaps = []; window.__fr.max = 0; window.__lt = []; window.__loaf = []; window.__t0 = performance.now(); });
  const ler = () => M.evaluate(() => ({ t: Math.round(performance.now() - window.__t0), pior: Math.round(window.__fr.max), gaps: window.__fr.gaps.length, longas: window.__lt.map(x => x[1]), lt: window.__lt.slice(), maiorLonga: Math.max(0, ...window.__lt.map(x => x[1])) }));
  const parado = () => M.evaluate(() => __ate(async () => { await __esp(250); return Sync.n === 0 && !FluxoDFC._c17?.carregando && !(window.Coop151 && Coop151._rt) && !App._raf && !(window.Dfc13 && (Dfc13._pend || Dfc13._pendente || Dfc13.ui.salvando)); }, 180000));
  const passos = {};
  const passo = async (nome, fn) => { await zerar(); const ini = Date.now(); await fn(); const ok = await parado(); const r = await ler(); r.ok = ok; r.tempo = Date.now() - ini; passos[nome] = r; chk(`${nome}: estabilizou, nenhuma tarefa longa > ${LIMITE_TAREFA} ms e nenhum quadro > ${LIMITE} ms (maior tarefa ${r.maiorLonga} ms · pior quadro ${r.pior} ms)`, ok && r.maiorLonga <= LIMITE_TAREFA && r.pior <= LIMITE, { maiorLonga: r.maiorLonga, pior: r.pior, longas: r.longas }); if (process.env.TRACE) console.log('       longas@' + JSON.stringify(r.lt)); if (process.env.LOAF) console.log('       LoAF ' + JSON.stringify(await M.evaluate(() => window.__loaf))); console.log(`     · ${nome}: ${r.tempo} ms · pior quadro ${r.pior} ms · maior tarefa longa ${r.maiorLonga} ms (${r.longas.length}) · estabilizou: ${ok}`); return r; };

  let cdp = null; if (process.env.PROFILE) { cdp = await ctx.newCDPSession(M); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 2000 }); await cdp.send('Profiler.start'); }
  await passo('abrir', async () => { await M.evaluate(() => { App.ir('fcx'); FCX.ui.aba = 'dfc'; FluxoDFC.ui.sub = 'extratos'; FluxoDFC.ui.mes = '2026-10'; FluxoDFC.ui.conta = ''; App.render(); }); await M.evaluate(() => __ate(() => document.querySelector('table[data-tp-fonte19="extratos"] tbody tr'), 180000)); });
  if (cdp) { const { profile } = await cdp.send('Profiler.stop'); fs.writeFileSync(process.env.PROFILE, JSON.stringify(profile)); console.log('     · perfil de CPU gravado em ' + process.env.PROFILE); if (process.env.SO_ABRIR) { await b.close(); return; } }
  const dom = await M.evaluate(() => ({ selects: document.querySelectorAll('table[data-tp-fonte19="extratos"] select').length, linhas: document.querySelectorAll('table[data-tp-fonte19="extratos"] tbody tr').length, opcoes: document.querySelectorAll('table[data-tp-fonte19="extratos"] option').length, nos: document.getElementsByTagName('*').length }));
  console.log('     · DOM da tabela: ' + JSON.stringify(dom));
  const trocar = async (i, cat) => M.evaluate(async ({ i, cat }) => { const sel = document.querySelectorAll('select[data-a="fd-bc-cat"]')[i]; if (sel) { sel.value = cat; sel.dispatchEvent(new Event('change', { bubbles: true })); return 'select'; } const bt = document.querySelectorAll('[data-a="fd-bc-cat-abrir"]')[i]; if (!bt) return 'sem controle'; bt.click(); await __esp(30); const un = document.querySelector('#fdCatUnico'); un.value = cat; un.dispatchEvent(new Event('change', { bubbles: true })); return 'botão'; }, { i, cat });
  await passo('categoria', async () => { console.log('       ' + await trocar(3, 'pag_marketing')); });
  await passo('cinco categorias seguidas', async () => { for (let k = 0; k < 5; k++) { await trocar(5 + k, k % 2 ? 'pag_tarifas' : 'pag_administrativas'); await M.waitForTimeout(150); } });
  await passo('recalcular', async () => { await M.evaluate(() => { document.querySelector('[data-a="fd-cnab-recalcular"]').click(); }); });
  await passo('trocar de conta', async () => { await M.evaluate(() => { FluxoDFC.ui.conta = 'ct2'; App.render(); }); });
  await passo('voltar para todas as contas', async () => { await M.evaluate(() => { FluxoDFC.ui.conta = ''; App.render(); }); });
  const saldosIguais = async (conta, rot) => { /* os cartões de saldo (cálculo leve em fatias) têm de dar EXATAMENTE os números do cálculo completo da v14.19.2 (montagem do Resumo) */
    const r = await M.evaluate(async conta => { await __ate(() => FluxoDFC.saldosMes19(FluxoDFC.ui.mes, conta) || null, 60000); const novo = FluxoDFC.saldosMes19(FluxoDFC.ui.mes, conta), antigo = FluxoDFC._o1541b.saldosMes19.call(FluxoDFC, FluxoDFC.ui.mes, conta); return { novo, antigo, igual: JSON.stringify(novo) === JSON.stringify(antigo) }; }, conta);
    console.log('     · saldos do mês (' + rot + ') leve × completo: ' + JSON.stringify(r)); chk('cartões de saldo (' + rot + '): o cálculo leve em fatias dá os mesmos números do cálculo completo', !!r.novo && r.igual, r); };
  await passo('abrir a aba "DFC do mês"', async () => { await M.evaluate(() => { FluxoDFC.ui.sub = 'dfc'; App.render(); }); await M.evaluate(() => __ate(() => document.querySelector('#dfcConta'), 180000)); });
  await saldosIguais('', 'todas as contas');
  await passo('trocar a conta na aba "DFC do mês"', async () => { await M.evaluate(() => { FluxoDFC.ui.conta = 'ct2'; App.render(); }); });
  await saldosIguais('ct2', 'conta ct2');
  await passo('abrir a aba "Realizado × Previsto"', async () => { await M.evaluate(() => { FluxoDFC.ui.conta = ''; FluxoDFC.ui.sub = 'cruzamento'; App.render(); }); });
  /* Realizado × Previsto: o painel termina de calcular o mês (em fatias) e Cruzamento.calcular roda sem erro, com realizado no mês (guarda contra o `tr is not defined` do ajuste de cache) */
  const cz = await M.evaluate(async () => { try { FluxoDFC.ui.mes = '2026-10'; App.render(); await __ate(() => FluxoDFC.consMes1541('2026-10', '', true), 120000); await __ate(() => !/Calculando/.test((document.querySelector('main, #app, body') || document.body).innerText.slice(0, 4000)), 60000); const r = Cruzamento.calcular('2026-10'); return { ok: true, semRealizado: r.semRealizado, n: r.dfc && r.dfc.n, kpi: !!document.querySelector('.kpi, .kpis, .card') }; } catch (e) { return { ok: false, erro: String((e && e.message) || e) }; } });
  chk('Realizado × Previsto: Cruzamento.calcular abre com 40.734 lançamentos, sem erro, com realizado no mês e a tela montada', cz.ok && cz.semRealizado === false && cz.n > 0 && cz.kpi, cz);
  /* ---------- conferências funcionais (as mesmas regras da v15.4.1, agora no navegador com 40.734 lançamentos) ---------- */
  await M.evaluate(() => { FluxoDFC.ui.sub = 'extratos'; FluxoDFC.ui.conta = ''; FluxoDFC.ui.busca = ''; FluxoDFC.ui.mes = '2026-10'; App.render(); });
  await M.evaluate(() => __ate(() => document.querySelector('table[data-tp-fonte19="extratos"] tbody tr'), 120000)); await parado();
  const fim = await M.evaluate(async () => {
    const mes = FluxoDFC.ui.mes, H = Hot1541.extratos(mes, ''), plano = FluxoDFC.planoCnab17(), R = {};
    const stars = H.todas.filter(t => t.valor < 0 && /STAR FLEX CALCADOS LTDA/.test(t.hist));
    R.nStars = stars.length; R.starsOk = stars.every(t => t.cls && t.cls.categoria === 'pag_fornecedores' && t.cls.origem === 'regra' && t.cls.pos === 27);
    const exp = FluxoDFC.trDFC(); R.starsDesdobrados = exp.filter(t => /STAR FLEX CALCADOS LTDA/.test(t.hist) && t.valor < 0 && t.cnab17).length;
    R.starsClasseDepois = exp.filter(t => /STAR FLEX CALCADOS LTDA/.test(t.hist) && t.valor < 0).every(t => { const k = DFC.classificar(t); return k.categoria === 'pag_fornecedores' && k.pos === 27; });
    R.cents388 = [...plano.porTx.values()].flatMap(l => l.cats || []).filter(c => c.cat === 'pag_repasse_credsystem').reduce((a, c) => a + c.cents, 0);
    R.merc = [...plano.porTx.values()].filter(l => l.avulso).flatMap(l => l.cats.flatMap(c => c.titulos || [])).filter(x => String(x.item || '').startsWith('005')).length;
    FluxoDFC.ui.busca = 'PAGAMENTO DE BOLETO OUTROS BANCOS STAR FLEX CALCADOS LTDA'; FluxoDFC.ui.limite = 200; App.render(); await __ate(() => document.querySelector('table[data-tp-fonte19="extratos"] tbody tr'), 60000); await __esp(400);
    const linhas = [...document.querySelectorAll('table[data-tp-fonte19="extratos"] tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' '));
    R.linhasStar = linhas.length; R.seloStar = linhas.filter(x => x.includes('Regra #27 · STAR FLEX CALCADOS LTDA')).length; R.fornStar = linhas.filter(x => x.includes('Regra #27 · STAR FLEX CALCADOS LTDA') && x.includes('Pagamento a fornecedores')).length; R.exemplo = (linhas[0] || '').slice(0, 260);
    FluxoDFC.ui.busca = ''; App.render();
    const lote = [...plano.porTx.values()].find(l => l.aloc > 0 && !l.avulso), av = [...plano.porTx.values()].find(l => l.aloc > 0 && l.avulso);
    R.erpLote = !!lote && FluxoDFC.linhaCnab17(lote.t).includes('abatido via ERP'); R.erpAvulso = !!av && FluxoDFC.linhaCnab17(av.t).includes('abatido via ERP');
    R.erpOrigem = typeof FluxoDFC.origemRot05 === 'function' && /abatido via ERP/.test(FluxoDFC.origemRot05({ origem: 'contas_pagar', conta: '2.02', titulo: 't1' }, { hist: 'x' }) || '');
    R.badge = document.querySelector('.ver-badge') ? document.querySelector('.ver-badge').innerText : '';
    R.regras = DFC.regras().slice(0, 3).map(r => r.id); R.salvando = /salvando/i.test(document.body.innerText);
    return R;
  });
  console.log('     · conferências: ' + JSON.stringify(fim));
  chk(`todos os ${fim.nStars} débitos STAR FLEX CALCADOS LTDA do mês estão em "Pagamento a fornecedores" pela Regra #27 (a regra específica vence os termos genéricos acima dela)`, fim.nStars >= 150 && fim.starsOk, fim);
  chk('nenhum débito STAR FLEX foi desdobrado/reclassificado pelo cruzamento de avulsos e a classificação continua a da Regra #27 depois da expansão da DFC', fim.starsDesdobrados === 0 && fim.starsClasseDepois, fim);
  chk('"PAGAMENTO DE BOLETO OUTROS BANCOS STAR FLEX CALCADOS LTDA" aparece na tela com o selo "Regra #27 · STAR FLEX CALCADOS LTDA" e em Pagamento a fornecedores', fim.linhasStar > 0 && fim.seloStar === fim.linhasStar && fim.fornStar === fim.linhasStar, fim);
  chk('Repasse Credsystem (Item 388) = R$ 7.522.061,06 (752.206.106 centavos) preservado e nenhum título de mercadoria (Item 005) foi reclassificado pelos avulsos', fim.cents388 === 752206106 && fim.merc === 0, fim);
  chk('"abatido via ERP": o indicador aparece nas linhas desdobradas (lote e avulso) e na origem "Contas a Pagar"', fim.erpLote && fim.erpAvulso && fim.erpOrigem, fim);
  chk('selo da versão = v15.4.1 (ou a v15.5/v15.6, que o incluem) e o indicador "salvando…" não ficou preso', /v15\.(4\.1|5|6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21)/.test(fim.badge) && !fim.salvando, fim);
  /* debounce: 5 edições com 150 ms entre elas = UMA gravação (stats do Hot1541 durante o passo) */
  const ed = await M.evaluate(async () => { const a = { ...Hot1541.stats }; for (let k = 0; k < 4; k++) { const bt = document.querySelectorAll('[data-a="fd-bc-cat-abrir"]')[k + 20]; if (!bt) break; bt.click(); await __esp(30); const un = document.querySelector('#fdCatUnico'); un.value = k % 2 ? 'pag_tarifas' : 'pag_marketing'; un.dispatchEvent(new Event('change', { bubbles: true })); await __esp(150); } const meio = { ...Hot1541.stats }; await __ate(async () => { await __esp(200); return Sync.n === 0 && !Hot1541._t && !Hot1541._gravando && !Hot1541._sujos.size; }, 60000); return { a, meio, depois: { ...Hot1541.stats } }; });
  chk('quatro edições seguidas viram UMA gravação (debounce de 1.200 ms): nada gravado durante as edições', ed.meio.gravacoes === ed.a.gravacoes && ed.depois.edicoes - ed.a.edicoes === 4 && ed.depois.gravacoes - ed.a.gravacoes === 1, ed);
  /* regras: ↑↑ (topo) e a Regra #27 passa a Regra #1 */
  const rg = await M.evaluate(async () => { FluxoDFC.ui.sub = 'regras'; App.render(); await __esp(500); const h = document.body.innerHTML; const R = { topo: /data-a="fd-regra-topo"/.test(h), trava: /data-a="fd-regra-trava"/.test(h), esp: /data-a="fd-regra-esp"/.test(h) }; const i = DFC.regras().findIndex(r => /STAR FLEX/.test((r.termos || []).join('|'))); R.pos0 = i + 1; const bt = document.querySelector(`[data-a="fd-regra-topo"][data-i="${i}"]`) || document.querySelectorAll('[data-a="fd-regra-topo"]')[i]; if (bt) { bt.click(); await __ate(async () => { await __esp(200); return DFC.regras()[0] && /STAR FLEX/.test((DFC.regras()[0].termos || []).join('|')) && !Hot1541._gravando && Sync.n === 0; }, 60000); } R.pos1 = DFC.regras().findIndex(r => /STAR FLEX/.test((r.termos || []).join('|'))) + 1; return R; });
  chk('regras: os controles "↑↑ topo", trava e "priorizar o termo mais específico" existem e "↑↑" leva a Regra #27 ao topo com 1 clique', rg.topo && rg.trava && rg.esp && rg.pos0 === 27 && rg.pos1 === 1, rg);
  const reqLote = reqs.filter(r => r.m === 'POST' && /docs\/lote/.test(r.u)); console.log('     · lotes enviados: ' + reqLote.length + ' · gzip: ' + reqLote.filter(r => r.enc === 'gzip').length + ' · maior corpo: ' + Math.max(0, ...reqLote.map(r => r.n)) + ' bytes');
  const errsReais = errs.filter(e => !/Chart\.js|cdnjs/.test(e)); chk('nenhum erro de script na página (fora o CDN do Chart.js, bloqueado de propósito no teste)', errsReais.length === 0, errsReais.slice(0, 5));
  if (process.env.TRACE) console.log('     · COOP: ' + JSON.stringify(await M.evaluate(() => Coop151.stats))); if (process.env.TRACE) console.log('     · TRACE: ' + JSON.stringify(await M.evaluate(() => window.__tr)));
  console.log('     · gravações no servidor: ' + JSON.stringify(reqs.map(r => [r.m, r.u, r.enc, r.n])));
  console.log('     · erros: ' + JSON.stringify(errs.slice(0, 5)));
  await b.close();
  if (MEDIR) { console.log(JSON.stringify(passos)); return; }
  process.exit(FAIL.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
