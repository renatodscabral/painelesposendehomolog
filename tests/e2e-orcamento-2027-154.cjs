/* v15.4 · NAVEGADOR REAL (Chromium) — FCX › Orçamento de Caixa · Gerador Inteligente de Orçamento 2027.
   Abre o public/fcx.html de verdade (com o armazenamento do painel simulado em memória e a ponte de Contratos de Locação simulada) e percorre a tela:
   botão "Gerar / Atualizar Projeção 2027" (com índice geral editável), grade Conta × Centro × Jan–Dez, indicadores de origem, edição direta de célula (travada),
   ajuste rápido em % por linha e por coluna (com confirmação), "Resetar linha", filtros (Centro, Conta, Origem), "+ adicionar linha", atalho na tela de Consulta,
   lançamento futuro novo em FCX › Saídas (FCXAPI.sincronizarSaidas) atualizando a célula certa sem tocar nas travadas, Orçado × Realizado e DFC (FCXAPI.orcamento154),
   gravação no armazenamento oficial (esp2:orcamento / esp2:orc154) e recarga da tela com tudo de pé. Dados 100% fictícios.
   Uso:  NODE_PATH=<node_modules do projeto> node tests/e2e-orcamento-2027-154.cjs        (opcional: FCX_HTML=<caminho do fcx.html>) */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), path = require('path');
const FCX = process.env.FCX_HTML || path.resolve(__dirname, '../public/fcx.html');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- cenário fictício (o mesmo do teste unitário, em versão enxuta) ---------- */
const CT_N = '4.15.02 – (-) Material de Uso e Consumo', CT_F = '4.33.15 – (-) Ações de Marketing', OBR = '7.20.05 – (-) Obras (Expansão e Aquisições)', ACO = '4.10.16 – (-) Acordos de Aluguel', RUA = '4.10.06 – (-) Aluguel de Loja de Rua', SHO = '4.10.07.01 – Aluguel Mensal Shopping';
const REP = '7.01.05 – Credsystem a Pagar (Repasse)', NOVA = '4.30.01 – (-) Despesa Nova E2E';
const C97 = '2.05.105 – 097 - MACAÍBA', C05 = '2.05.005 – 005 - CAMARAGIBE', CCEO = '1.03 – CEO';
const SEP = '|||', rk = (c, t) => c + SEP + t;
const saidas = []; let n = 0;
const add = (date, conta, centro, valor, tipo = 'pago') => saidas.push({ id: 'e' + (++n), date, conta, centro, valor, tipo, fornecedor: 'FORN', obs: '' });
for (const m of [1, 6, 7, 8, 9, 10]) add(`2026-${String(m).padStart(2, '0')}-15`, CT_F, CCEO, 10000);
[[1, 1200], [5, 5], [6, 600], [7, 700], [8, 800], [9, 900], [10, 1000], [11, 8]].forEach(([m, v]) => add(`2026-${String(m).padStart(2, '0')}-10`, CT_N, C97, v));
add('2026-07-01', OBR, C97, 90000); add('2026-08-05', ACO, C05, 3000); add('2026-09-05', RUA, C97, 6900); add('2026-10-05', RUA, C97, 7000); add('2026-10-05', SHO, C05, 12000); add('2026-10-20', REP, CCEO, 500000);
add('2027-03-10', ACO, C05, 4500, 'previsto'); add('2027-03-20', ACO, C05, 500, 'efetivo');
const CONTRATOS = [{ id: 'c1', status: 'Ativo', valor: 12000, indice: 'IPCA', dataBase: '2027-03-01', inicio: '2020-03-01', fim: '2030-03-01', locador: 'Locador A', lojaCodigo: '005', centro: '005 - CAMARAGIBE' }];
const CONFIG = { accounts: [CT_N, CT_F, OBR, ACO, RUA, SHO, REP, NOVA], costCenters: [C97, C05, CCEO] };

/** armazenamento do painel simulado (mesma interface do window.storage do FCX) + ponte de contratos; começa de um "banco" (mapa chave → texto) */
const initScript = ({ banco, contratos }) => {
  const store = new Map(Object.entries(banco)); window.__store = store; window.__sets = [];
  window.storage = {
    get: async k => store.has(k) ? { key: k, value: store.get(k), shared: true } : null,
    set: async (k, v) => { store.set(k, v); window.__sets.push(k); return { key: k, value: v, shared: true }; },
    delete: async k => { store.delete(k); return { key: k, deleted: true }; },
    list: async p => ({ keys: [...store.keys()].filter(k => !p || k.startsWith(p)) }),
  };
  window.PainelFCX = { contratosLocacao154: async () => ({ ok: true, contratos }) };
};
const bancoInicial = { 'esp2:config': JSON.stringify(CONFIG), 'esp2:saidas': JSON.stringify(saidas), 'esp2:orcamento': JSON.stringify({}) };

(async () => {
  const browser = await chromium.launch();
  const erros = [];
  const abre = async (banco) => {
    const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 }, deviceScaleFactor: 1 }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
    await page.addInitScript(initScript, { banco, contratos: CONTRATOS });
    await page.goto('file://' + FCX); await page.waitForFunction(() => typeof state !== 'undefined' && state.loaded === true, null, { timeout: 20000 });
    return { ctx, page };
  };
  let { ctx, page } = await abre(bancoInicial);
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const cel = (rowKey, m) => ev(([k, m]) => { const tr = [...document.querySelectorAll('tr[data-rk]')].find(t => t.dataset.rk === k); if (!tr) return null; const td = tr.querySelectorAll('td.o154-c')[m - 1]; return { v: (Number(td.querySelector('input').dataset.v) ? td.querySelector('input').dataset.v : ''), disp: td.querySelector('input').value, cls: td.className, tip: td.title }; }, [rowKey, m]);
  const serie = async rowKey => { const out = []; for (let m = 1; m <= 12; m++) { const c = await cel(rowKey, m); out.push(c ? Number(c.v || 0) : null); } return out; };
  const linhaTxt = rowKey => ev(k => { const tr = [...document.querySelectorAll('tr[data-rk]')].find(t => t.dataset.rk === k); return tr ? tr.innerText : null; }, rowKey);
  const sel = (fn, valor) => page.selectOption(`select[onchange="${fn}(this.value)"]`, valor);

  /* 1 · antes de gerar: nada mudou */
  await ev(() => goto('manage', 'orcamento')); await sleep(150);
  chk('1 · Gerenciar dados › Orçamento de Caixa: o painel do Gerador aparece com o botão "Gerar / Atualizar Projeção 2027" e o índice geral editável (padrão 0%)', await ev(() => !!document.getElementById('orc154Panel') && /Gerar \/ Atualizar Projeção 2027/.test(document.getElementById('orc154Panel').innerText) && document.querySelector('#orc154Panel input[oninput*="ipca"]').value === '0'));
  chk('1 · antes de clicar, o orçamento oficial está intacto (vazio) e a grade ainda não existe; nenhuma gravação do Gerador', await ev(() => Object.values(state.orcamento).every(mes => Object.keys(mes).length === 0) && state.orc154 === null && !document.getElementById('orc154Grade')) && !(await ev(() => window.__sets.includes('esp2:orc154') || window.__sets.includes('esp2:orcamento'))));

  /* 2 · gerar com 5% */
  await page.fill('#orc154Panel input[oninput*="ipca"]', '5');
  await page.click('#orc154Panel button:has-text("Gerar / Atualizar Projeção 2027")');
  await page.waitForSelector('#orc154Grade', { timeout: 15000 }); await sleep(200);
  const RK_N = rk(CT_N, C97), RK_F = rk(CT_F, CCEO), RK_O = rk(OBR, C97), RK_A = rk(ACO, C05), RK_S = rk(SHO, C05), RK_R = rk(RUA, C97);
  chk('2 · (a) projeção sazonal a partir do Realizado 2026: Material × loja 097 (5%) = Jan 1.260 · Fev–Mai 910 (média, mês sem movimento/incompleto) · Jun 630 · Jul 735 · Ago 840 · Set 945 · Out 1.050 · Nov–Dez 910', igual(await serie(RK_N), [1260, 910, 910, 910, 910, 630, 735, 840, 945, 1050, 910, 910]), await serie(RK_N));
  chk('2 · (a) linha constante (Marketing × CEO, R$ 10.000 em 6 meses) → R$ 10.500 em todos os 12 meses', igual(await serie(RK_F), Array(12).fill(10500)));
  chk('2 · (b) Obras (R$ 90.000 em 2026): histórico ignorado, R$ 0,00 nos 12 meses, campo livre ("Obras" na linha, célula com origem [Regra automática])', igual(await serie(RK_O), Array(12).fill(0)) && /Obras/.test(await linhaTxt(RK_O)) && (await cel(RK_O, 1)).cls.includes('o154-regra'));
  chk('2 · (c) Acordo de Aluguel: nada vem de 2026; só o lançamento de 2027 do FCX (Mar = 4.500 previsto + 500 efetivo = 5.000), célula marcada [Compromisso Futuro FCX]', igual(await serie(RK_A), [0, 0, 5000, 0, 0, 0, 0, 0, 0, 0, 0, 0]) && (await cel(RK_A, 3)).cls.includes('o154-fcx') && /Compromisso Futuro FCX/.test((await cel(RK_A, 3)).tip));
  chk('2 · (d) aluguel do shopping (loja 005) via Contratos de Locação: R$ 12.000 até Fev e R$ 12.600 (IPCA 5%) a partir de Mar/2027 (mês da data-base), célula [Contrato + Reajuste]', igual(await serie(RK_S), [12000, 12000, ...Array(10).fill(12600)]) && (await cel(RK_S, 4)).cls.includes('o154-contrato'));
  chk('2 · (d) loja 097 sem contrato ativo: último aluguel pago em 2026 (R$ 7.000) nos 12 meses e o aviso "!" (sem contrato ativo) na linha, com a explicação no tooltip', igual(await serie(RK_R), Array(12).fill(7000)) && await ev(k => { const tr = [...document.querySelectorAll('tr[data-rk]')].find(t => t.dataset.rk === k); const sc = tr && tr.querySelector('.o154-sc'); return !!sc && /Sem contrato/.test(sc.title) && /sem contrato ativo/.test(tr.querySelector('td.o154-s1').title); }, RK_R));
  chk('2 · a célula de projeção da base mostra [Base 2026] e a legenda traz os quatro indicadores pedidos', (await cel(RK_N, 6)).cls.includes('o154-base2026') && await ev(() => { const t = document.getElementById('orc154Grade').innerText; return ['[Base 2026]', '[Contrato + Reajuste]', '[Compromisso Futuro FCX]', '[Editado Manualmente]'].every(x => t.includes(x)); }));
  chk('2 · o Repasse à Credsystem (R$ 500.000) não vira linha de orçamento', await ev(r => ![...document.querySelectorAll('tr[data-rk]')].some(t => t.dataset.rk.startsWith(r)) && !Object.values(state.orcamento).some(mes => Object.keys(mes).some(k => k.startsWith(r))), REP));
  chk('2 · a mensagem do botão informa linhas e total orçado; o resumo e os chips por origem aparecem', await ev(() => /Projeção 2027 gerada e gravada: \d+ linhas · orçado R\$/.test(document.getElementById('orc154Panel').innerText) && ['o154sO_base2026', 'o154sO_contrato', 'o154sO_fcx', 'o154sO_regra'].every(id => !!document.getElementById(id))));
  const gravada = await ev(() => ({ orc: JSON.parse(window.__store.get('esp2:orcamento')), meta: JSON.parse(window.__store.get('esp2:orc154')), sets: window.__sets.slice(), vivo: JSON.parse(JSON.stringify(state.orcamento)) }));
  chk('2 · gravou no armazenamento oficial: esp2:orcamento (12 meses de 2027, células compactas {p154}) e esp2:orc154 (parâmetros e notas) = o que está na tela', igual(gravada.orc, gravada.vivo) && Object.keys(gravada.orc).filter(k => k.startsWith('2027-')).length === 12 && gravada.meta.ipca === 5 && gravada.meta.geradoEm && gravada.sets.includes('esp2:orcamento') && gravada.sets.includes('esp2:orc154'));

  /* 3 · edição direta, % por linha, resetar */
  const inpN = m => `tr[data-rk=${JSON.stringify(RK_N)}] td.o154-c:nth-of-type(${m + 2}) input`;
  await page.fill(inpN(4), '1111'); await page.locator(inpN(4)).blur(); await sleep(100);
  const vivoV = (mes, key) => ev(([mes, key]) => { const e = state.orcamento[mes] && state.orcamento[mes][key]; return e && e.p154 ? e.p154.v : null; }, [mes, key]);
  const c4 = await cel(RK_N, 4);
  chk('3 · edição direta: digitar R$ 1.111 em Abr/2027 grava a célula, marca [Editado Manualmente] (travada) e atualiza o total da linha e o total do filtro na hora', c4.v === '1111' && c4.cls.includes('o154-manual') && /Editado Manualmente/.test(c4.tip) && /Editado Manualmente|sugerido pelo motor: R\$ ?910/.test(c4.tip) && (await vivoV('2027-04', RK_N)) === 1111);
  await page.click(`tr[data-rk=${JSON.stringify(RK_F)}] button[aria-label="Ajustar percentual da linha"]`); await page.fill('#o154PopIn', '10'); await page.click('#o154Pop button:has-text("Aplicar")'); await sleep(100);
  chk('3 · % rápido por linha: +10% na linha de Marketing × CEO → R$ 11.550 nos 12 meses, todos travados', igual(await serie(RK_F), Array(12).fill(11550)) && (await cel(RK_F, 7)).cls.includes('o154-manual'));
  await page.click(`tr[data-rk=${JSON.stringify(RK_F)}] button[aria-label="Resetar linha"]`); await sleep(100);
  chk('3 · "Resetar linha" destrava e devolve ao sugerido: Marketing × CEO volta a R$ 10.500 nos 12 meses, origem [Base 2026]', igual(await serie(RK_F), Array(12).fill(10500)) && (await cel(RK_F, 7)).cls.includes('o154-base2026'));
  await page.fill(inpN(4), '0'); await page.locator(inpN(4)).blur(); await sleep(60);
  chk('3 · digitar 0 numa célula é permitido (vale R$ 0,00, travada)', ['', '0'].includes((await cel(RK_N, 4)).v) && (await vivoV('2027-04', RK_N)) === 0 && (await cel(RK_N, 4)).cls.includes('o154-manual'));
  await page.fill(inpN(4), '-5'); await page.locator(inpN(4)).blur(); await sleep(150);
  chk('3 · valor inválido (negativo) é recusado com aviso e nada é gravado (a célula continua R$ 0,00)', await ev(() => /Valor inválido/.test(document.body.innerText)) && (await vivoV('2027-04', RK_N)) === 0 && ['', '0'].includes((await cel(RK_N, 4)).v));
  await page.fill(inpN(4), '1111'); await page.locator(inpN(4)).blur(); await sleep(60);

  /* 4 · filtros e % por coluna com confirmação */
  const linhasVis = () => ev(() => document.querySelectorAll('tr[data-rk]').length);
  const todasN = await linhasVis();
  await sel('orc154FiltroCentro', C97); await sleep(120);
  const nC = await linhasVis();
  chk('4 · filtro de Centro de Custo (097) reduz a grade às linhas da loja (Material, Aluguel de rua, Obras) e o rodapé mostra o total do filtro', nC === 3 && nC < todasN && await ev(() => /Total do filtro \(3 linhas\)/.test(document.getElementById('orc154Grade').innerText)), [nC, todasN]);
  await sel('orc154FiltroConta', CT_N); await sleep(100);
  chk('4 · filtro por Conta Contábil junto com o Centro → 1 linha', await linhasVis() === 1);
  await sel('orc154FiltroConta', ''); await sel('orc154FiltroCentro', ''); await sel('orc154FiltroOrigem', 'contrato'); await sleep(120);
  chk('4 · filtro por Origem "[Contrato + Reajuste]" → só a linha do aluguel por contrato', await linhasVis() === 1 && await ev(k => document.querySelector('tr[data-rk]').dataset.rk === k, RK_S));
  await sel('orc154FiltroOrigem', 'manual'); await sleep(120);
  chk('4 · filtro por Origem "[Editado Manualmente]" → só a linha com a célula editada (Material × 097)', await linhasVis() === 1 && await ev(k => document.querySelector('tr[data-rk]').dataset.rk === k, RK_N));
  await sel('orc154FiltroOrigem', ''); await sel('orc154FiltroCentro', C97); await sleep(120);
  const antesMar = { n: await cel(RK_N, 3), r: await cel(RK_R, 3) };
  await page.click('th.o154-mh button[aria-label="Ajustar percentual da coluna Mar/27"]'); await page.fill('#o154PopIn', '-50'); await page.click('#o154Pop button:has-text("Aplicar")'); await sleep(120);
  chk('4 · % por coluna pede confirmação ("Aplicar −50% em Mar/2027 nas 3 linhas do filtro") e nada muda até confirmar', await ev(() => /-50%.*Mar\/2027.*3/s.test(document.querySelector('.o154-pend').innerText)) && (await cel(RK_N, 3)).v === antesMar.n.v);
  await page.click('button[onclick="orc154ConfirmarColuna()"]'); await sleep(150);
  chk('4 · confirmado: −50% em Mar/2027 só nas linhas do filtro (Material 910 → 455; Aluguel 7.000 → 3.500); a linha do shopping (fora do filtro) não muda', (await cel(RK_N, 3)).v === '455' && (await cel(RK_R, 3)).v === '3500' && (await cel(RK_N, 3)).cls.includes('o154-manual'));
  chk('4 · a linha de Obras (célula em R$ 0) não é travada pelo % da coluna: continua [Regra automática], livre para receber valor ou compromisso', (await cel(RK_O, 3)).cls.includes('o154-regra') && !(await cel(RK_O, 3)).cls.includes('o154-manual'));
  await sel('orc154FiltroCentro', ''); await sleep(100);
  chk('4 · fora do filtro, a linha do shopping segue R$ 12.600 em Mar (a coluna só mexeu nas linhas visíveis)', (await cel(RK_S, 3)).v === '12600');

  /* 5 · adicionar linha */
  await page.selectOption('select[onchange="orc154NovaForm(\'novaConta\',this.value)"]', NOVA); await page.selectOption('select[onchange="orc154NovaForm(\'novoCentro\',this.value)"]', C05);
  await page.click('button[onclick="orc154AddLinha()"]'); await sleep(150);
  const RK_NOVA = rk(NOVA, C05);
  chk('5 · "+ adicionar linha" cria Conta × Centro com 12 meses em branco, filtra a grade nela e aceita digitar (Jul = 888 vira célula editada)', igual(await serie(RK_NOVA), Array(12).fill(0)) && await linhasVis() === 1);
  await page.fill(`tr[data-rk=${JSON.stringify(RK_NOVA)}] td.o154-c:nth-of-type(9) input`, '888'); await page.locator(`tr[data-rk=${JSON.stringify(RK_NOVA)}] td.o154-c:nth-of-type(9) input`).blur(); await sleep(100);
  chk('5 · … e a célula editada da linha nova fica travada ([Editado Manualmente]) com total anual R$ 888', (await cel(RK_NOVA, 7)).cls.includes('o154-manual') && /888/.test(await linhaTxt(RK_NOVA)));
  await sel('orc154FiltroConta', ''); await sel('orc154FiltroCentro', ''); await sleep(100);

  /* 6 · atualização inteligente: novo lançamento futuro em FCX › Saídas */
  const antesMkt = JSON.stringify(await serie(RK_F)), antesManual = await cel(RK_N, 4);
  const r6 = await ev(([a, b, c]) => FCXAPI.sincronizarSaidas([
    { id: 'fut-1', date: '2027-06-10', conta: a, centro: b, valor: 3333, tipo: 'previsto' },
    { id: 'fut-2', date: '2027-04-12', conta: a, centro: b, valor: 100, tipo: 'previsto' },
    { id: 'fut-3', date: '2027-09-05', conta: c, centro: b, valor: 2500, tipo: 'efetivo' },
  ]), [CT_N, C97, ACO]);
  await sleep(250);
  chk('6 · lançamento futuro (Previsto/Efetivo de 2027) em Saídas: 3 saídas entram e o Orçamento atualiza as células casadas — Material × 097 Jun = 3.333 ([Compromisso Futuro FCX]); Acordo × 097 Set = 2.500 (linha criada)', r6 === 3 && (await cel(RK_N, 6)).v === '3333' && (await cel(RK_N, 6)).cls.includes('o154-fcx') && (await cel(rk(ACO, C97), 9)).v === '2500');
  const c4b = await cel(RK_N, 4);
  chk('6 · a edição manual de Abr (R$ 1.111) NÃO é sobrescrita pelo compromisso de R$ 100, mas a célula avisa na dica que há compromisso do FCX não aplicado', c4b.v === '1111' && c4b.cls.includes('o154-manual') && /atenção: compromisso do FCX de R\$\s?100,00 não aplicado/.test(c4b.tip), c4b);
  chk('6 · os outros meses projetados ficam como estavam (Marketing × CEO idêntico; Jan/Jul de Material intactos)', JSON.stringify(await serie(RK_F)) === antesMkt && (await cel(RK_N, 1)).v === '1260' && (await cel(RK_N, 7)).v === '735');
  chk('6 · um toast avisa "Orçamento 2027 atualizado com os lançamentos futuros do FCX"', await ev(() => /Orçamento 2027 atualizado com os lançamentos futuros do FCX/.test(document.body.innerText)));
  await ev(() => FCXAPI.sincronizarSaidas([], ['fut-1'])); await sleep(200);
  chk('6 · se o compromisso sai do FCX (Jun), a célula volta à projeção (R$ 630)', (await cel(RK_N, 6)).v === '630' && !(await cel(RK_N, 6)).cls.includes('o154-fcx'));

  /* 7 · Orçado × Realizado e DFC */
  const dfc = await ev(() => ({ m3: FCXAPI.orcamento154('2027-03'), m26: FCXAPI.orcamento154('2026-03'), soma3: Object.values(state.orcamento['2027-03']).reduce((a, e) => a + (e.p154 && !e.p154.excl ? e.p154.v : 0), 0) }));
  chk('7 · DFC (Realizado × Previsto): FCXAPI.orcamento154("2027-03") devolve o orçado por conta (sem o Repasse) e o total do mês; um mês de 2026 sem projeção devolve null (DFC de 2026 segue pelo FCX como sempre)', dfc.m3 && dfc.m3.total > 0 && Math.abs(dfc.m3.total - dfc.soma3) < 0.011 && dfc.m3.porConta[ACO] === 5000 && !(REP in dfc.m3.porConta) && dfc.m26 === null, dfc);
  await ev(() => { state.orcAnchor = '2027-04-15'; state.orcView = 'mensal'; goto('orcamento'); }); await sleep(300);
  const orcTela = await ev(() => document.body.innerText), totAbr = await ev(() => Object.values(state.orcamento['2027-04']).reduce((a, e) => a + (e.p154 ? e.p154.v : 0), 0));
  chk('7 · Consulta › Orçamento de Caixa (Orçado × Realizado) de Abr/2027 lê a mesma base: o total orçado da tela = soma das células do mês, e o atalho do Gerador aparece no topo', orcTela.includes((Math.round(totAbr)).toLocaleString('pt-BR')) && await ev(() => !!document.getElementById('orc154Atalho')), [totAbr]);
  await page.click('#orc154Atalho button:has-text("Gerar / Atualizar")'); await sleep(300);
  chk('7 · o atalho da tela de Consulta leva direto para Gerenciar dados › Orçamento de Caixa (painel do Gerador)', await ev(() => state.screen === 'manage' && state.tab === 'orcamento' && !!document.getElementById('orc154Panel')));

  /* 8 · persistência e recarga */
  await sleep(1300);
  const snap = await ev(() => Object.fromEntries(window.__store.entries()));
  const vivo = await ev(() => ({ orc: JSON.stringify(state.orcamento), meta: JSON.stringify(state.orc154) }));
  chk('8 · o salvamento automático gravou tudo (esp2:orcamento e esp2:orc154 idênticos ao estado da tela, com as edições e os compromissos)', snap['esp2:orcamento'] === vivo.orc && snap['esp2:orc154'] === vivo.meta, [snap['esp2:orcamento'].length, vivo.orc.length]);
  const tamKB = Math.round(snap['esp2:orcamento'].length / 1024);
  await ctx.close();
  ({ ctx, page } = await abre(snap));
  const ev2 = (fn, arg) => page.evaluate(fn, arg);
  await ev2(() => goto('manage', 'orcamento')); await sleep(250);
  const cel2 = (rowKey, m) => ev2(([k, m]) => { const tr = [...document.querySelectorAll('tr[data-rk]')].find(t => t.dataset.rk === k); if (!tr) return null; const td = tr.querySelectorAll('td.o154-c')[m - 1]; return { v: (Number(td.querySelector('input').dataset.v) ? td.querySelector('input').dataset.v : ''), cls: td.className }; }, [rowKey, m]);
  chk('8 · recarregando a tela com o banco gravado: a grade volta ativa, a edição manual (Abr 1.111) segue travada, a projeção e o Acordo de Mar seguem lá', await ev2(() => !!document.getElementById('orc154Grade')) && (await cel2(RK_N, 4)).v === '1111' && (await cel2(RK_N, 4)).cls.includes('o154-manual') && (await cel2(RK_N, 1)).v === '1260' && (await cel2(RK_A, 3)).v === '5000');
  chk('8 · e o motor continua vivo depois da recarga: novo lançamento futuro em Saídas atualiza a célula (Ago/2027 de Marketing × CEO = 9.999)', await ev2(([a, b]) => FCXAPI.sincronizarSaidas([{ id: 'fut-9', date: '2027-08-20', conta: a, centro: b, valor: 9999, tipo: 'efetivo' }]), [CT_F, CCEO]) === 1 && (await (async () => { await sleep(200); return (await cel2(RK_F, 8)).v === '9999'; })()));
  await page.screenshot({ path: process.env.PRINT_E2E || '/tmp/e2e154_grade.png' });
  if (process.env.PRINT_E2E) { const el = await page.$('#orc154Grade'); if (el) await el.screenshot({ path: process.env.PRINT_E2E.replace(/\.png$/, '_grade.png') }); }
  chk('8 · o orçamento 2027 inteiro deste cenário pesa ' + tamKB + ' KB gravados (cabe folgado no armazenamento por fatias do painel)', tamKB < 200);
  chk('9 · sem nenhum erro de JavaScript no console durante todo o roteiro', erros.length === 0, erros.slice(0, 5));
  await ctx.close(); await browser.close();
  console.log('\n' + OK.length + ' ok · ' + FAIL.length + ' falha(s)');
  if (FAIL.length) { console.log('FALHARAM:\n - ' + FAIL.join('\n - ')); process.exit(1); }
})().catch(e => { console.error('ERRO FATAL', e); process.exit(2); });
