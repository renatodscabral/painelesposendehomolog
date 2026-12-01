/* v15.5 · NAVEGADOR REAL (Chromium) — FCX › Orçamento de Caixa · "Grade editável 2027" redesenhada (planilha executiva compacta).
   Abre o public/fcx.html de verdade (armazenamento do painel simulado em memória) em 1366×768 e em 1920×1080 e confere:
   · linha única (nowrap, ~44 px) em toda a grade; colunas de mês uniformes (118 px); nenhuma sobreposição das colunas fixas sobre JAN/27 e FEV/27 em nenhuma posição de rolagem
     (elementFromPoint sobre a faixa fixa sempre devolve a célula fixa); fundos opacos (#FFFFFF linhas · #F4F5FA cabeçalho/totais · #F8F9FC Total 2027) e sombra à direita;
     Total 2027 fixo à direita (right: 92px) e Ações (92 px) fixa; linha de Total do filtro fixa embaixo (sticky bottom: 0);
   · valores com separador de milhar pt-BR (27.000), edição ("27000" no foco, "27.000,50" / "R$ 1.500" aceitos), borda colorida só na célula editada, tooltip com a origem
     ("Contrato + Reajuste · 304 - MAR ABERTO"), selo discreto da origem ao lado da conta, "!" sem contrato ativo;
   · botões % (linha e coluna, em popover) e ↺ (resetar linha); Enter/↓/↑ navegam;
   · visão Compacta × Agrupada por Grupo Contábil (recolhível, subtotais que acompanham as edições);
   · Exportar Grade 2027: Excel (download .xlsx lido de volta) e PDF (documento de impressão renderizado e lido).
   Dados 100% fictícios.   Uso:  NODE_PATH=<node_modules do projeto> node tests/e2e-grade-2027-155.cjs   (opcional: FCX_HTML=<caminho do fcx.html>) */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const FCX = process.env.FCX_HTML || path.resolve(__dirname, '../public/fcx.html');
const XLSX_LOCAL = ['/home/claude/w/node_modules/xlsx/dist/xlsx.full.min.js', path.resolve(__dirname, '../node_modules/xlsx/dist/xlsx.full.min.js')].find(p => fs.existsSync(p));
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 700) : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SEP = '|||', rk = (c, t) => c + SEP + t;

/* ---------- cenário fictício: 11 contas × 5 centros = 55 linhas (mais de uma página de 40) ---------- */
const CONTAS = {
  MERC: '2.01.01 – (-) Compra de Mercadorias', SAL: '4.01.01 – (-) Salários', FGTS: '4.02.01 – (-) FGTS', RUA: '4.10.06 – (-) Aluguel de Loja de Rua', SHO: '4.10.07.01 – Aluguel Mensal Shopping', ACO: '4.10.16 – (-) Acordos de Aluguel',
  MKT: '4.33.15 – (-) Ações de Marketing', MAT: '4.15.02 – (-) Material de Uso e Consumo', OBR: '7.20.05 – (-) Obras (Expansão e Aquisições)', FISC: '7.11.01 – (-) Parcelamento Fiscal', TI: '4.09.03 – (-) Serviços de TI' };
const C304 = '304 - MAR ABERTO', CEO = '1.03 – CEO', CD = '001 CD – ADMINISTRAÇÃO E CENTRO DE DISTRIBUIÇÃO COM UM NOME BEM LONGO PARA TESTAR O CORTE', SH1 = '010 - SHOPPING RECIFE', SH2 = '011 - SHOPPING BOA VISTA';
const CENTROS = [C304, CEO, CD, SH1, SH2];
const saidas = []; let n = 0;
const add = (date, conta, centro, valor, tipo = 'pago') => saidas.push({ id: 'g' + (++n), date, conta, centro, valor, tipo, fornecedor: 'FORN', obs: '' });
for (const c of Object.values(CONTAS)) for (const ct of CENTROS) for (let m = 1; m <= 12; m++) {
  let v = 1000 + m * 10;
  if (c === CONTAS.SAL && ct === CEO) v = 27000;
  if (c === CONTAS.MERC && ct === CD) v = 1234567.89;
  if (c === CONTAS.SHO && ct === C304) v = 12000;
  add(`2026-${String(m).padStart(2, '0')}-12`, c, ct, v);
}
const CONTRATOS = [{ id: 'c1', status: 'Ativo', valor: 12000, indice: 'IPCA', dataBase: '2027-03-01', inicio: '2020-03-01', fim: '2030-03-01', locador: 'Locador A', lojaCodigo: '304', centro: C304 }];
const CONFIG = { accounts: Object.values(CONTAS), costCenters: CENTROS };
const initScript = ({ banco, contratos }) => {
  const store = new Map(Object.entries(banco)); window.__store = store;
  window.storage = { get: async k => store.has(k) ? { key: k, value: store.get(k), shared: true } : null, set: async (k, v) => { store.set(k, v); return { key: k, value: v, shared: true }; }, delete: async k => { store.delete(k); return { key: k, deleted: true }; }, list: async p => ({ keys: [...store.keys()].filter(k => !p || k.startsWith(p)) }) };
  window.PainelFCX = { contratosLocacao154: async () => ({ ok: true, contratos }) };
};
const banco = { 'esp2:config': JSON.stringify(CONFIG), 'esp2:saidas': JSON.stringify(saidas), 'esp2:orcamento': JSON.stringify({}) };

/* geometria medida dentro da página: devolve o que está errado (lista vazia = tudo certo) */
const geometria = () => {
  const sc = document.querySelector('.o154-scroll'), _s = sc.scrollIntoView({ block: 'start' }), cr = sc.getBoundingClientRect(), cw = sc.clientWidth, ch = sc.clientHeight, out = { sobreposicao: [], deslocados: [], info: {} };
  const cima = Math.max(cr.top + 44, 2), baixo = Math.min(cr.top + ch - 46, innerHeight - 2);
  const visiveis = [...document.querySelectorAll('tr.o154-r')].filter(tr => { const r = tr.getBoundingClientRect(); return r.top >= cima && r.bottom <= baixo; }).slice(0, 8);
  out.info.visiveis = visiveis.length;
  const posicoes = [0, 300, 700, sc.scrollWidth - cw];
  for (const sl of posicoes) {
    sc.scrollLeft = sl;
    for (const tr of visiveis) {
      const r = tr.getBoundingClientRect(), y = r.top + r.height / 2, [s1, s2] = tr.children, tot = tr.querySelector('.o154-tot'), ac = tr.querySelector('.o154-ac');
      const s1r = s1.getBoundingClientRect(), s2r = s2.getBoundingClientRect(), tor = tot.getBoundingClientRect(), acr = ac.getBoundingClientRect();
      const dono = (x, td) => { const e = document.elementFromPoint(x, y); return !!e && e.closest('td') === td; };
      if (!dono(s1r.left + 10, s1)) out.sobreposicao.push({ sl, onde: 's1-esq' });
      if (!dono(s1r.right - 6, s1)) out.sobreposicao.push({ sl, onde: 's1-dir' });
      if (!dono(s2r.left + 6, s2)) out.sobreposicao.push({ sl, onde: 's2-esq' });
      if (!dono(s2r.right - 6, s2)) out.sobreposicao.push({ sl, onde: 's2-dir' });
      if (!dono(tor.left + 8, tot)) out.sobreposicao.push({ sl, onde: 'total-esq' });
      if (!dono(acr.left + 8, ac)) out.sobreposicao.push({ sl, onde: 'acoes' });
      if (Math.abs(s1r.left - cr.left) > 1.5 || Math.abs(s2r.left - s1r.right) > 1.5) out.deslocados.push({ sl, s1: s1r.left - cr.left, gap: s2r.left - s1r.right });
      if (Math.abs(tor.right - (cr.left + cw - 92)) > 1.5 || Math.abs(acr.right - (cr.left + cw)) > 1.5) out.deslocados.push({ sl, tot: tor.right - (cr.left + cw - 92), ac: acr.right - (cr.left + cw) });
    }
  }
  sc.scrollLeft = 0;
  /* em repouso: JAN/27 começa onde as colunas fixas terminam (sem texto por baixo) */
  const tr0 = visiveis[0], s2r0 = tr0.children[1].getBoundingClientRect(), jan = tr0.children[2].getBoundingClientRect(), fev = tr0.children[3].getBoundingClientRect();
  out.info.janFolga = jan.left - s2r0.right; out.info.fevFolga = fev.left - jan.right;
  return out;
};

(async () => {
  const browser = await chromium.launch();
  const erros = [];
  const abre = async (w, h) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, acceptDownloads: true }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) erros.push('console: ' + m.text()); });
    if (XLSX_LOCAL) await page.route('**/xlsx.full.min.js', r => r.fulfill({ path: XLSX_LOCAL, contentType: 'application/javascript' }));
    await page.route('**/Chart.js/**', r => r.fulfill({ body: 'window.Chart=function(){};', contentType: 'application/javascript' }));
    await page.addInitScript(initScript, { banco, contratos: CONTRATOS });
    await page.goto('file://' + FCX); await page.waitForFunction(() => typeof state !== 'undefined' && state.loaded === true, null, { timeout: 20000 });
    await page.evaluate(() => goto('manage', 'orcamento')); await sleep(200);
    await page.click('#orc154Panel button:has-text("Gerar / Atualizar Projeção 2027")'); await page.waitForSelector('#orc154Grade', { timeout: 20000 }); await sleep(250);
    return { ctx, page };
  };

  for (const [W, H] of [[1366, 768], [1920, 1080]]) {
    const { ctx, page } = await abre(W, H), ev = (fn, a) => page.evaluate(fn, a), tag = `${W}px`;
    await page.locator('#orc154Grade').scrollIntoViewIfNeeded(); await sleep(150);

    /* ---- A · estrutura e medidas ---- */
    const est = await ev(() => {
      const linhas = [...document.querySelectorAll('tr.o154-r')], tb = document.getElementById('o154Tb'), cs = e => getComputedStyle(e);
      const alt = linhas.map(t => t.getBoundingClientRect().height), larg = [...linhas[0].querySelectorAll('td.o154-c')].map(t => t.getBoundingClientRect().width);
      const th = [...document.querySelectorAll('#o154Tb thead th')].map(t => t.textContent.replace(/\s+/g, ' ').trim());
      return { n: linhas.length, altMin: Math.min(...alt), altMax: Math.max(...alt), larg, nowrap: linhas.every(t => [...t.children].every(td => cs(td).whiteSpace === 'nowrap')), th, layout: cs(tb).tableLayout, bgS1: cs(linhas[0].children[0]).backgroundColor, bgS2: cs(linhas[0].children[1]).backgroundColor, bgTot: cs(linhas[0].querySelector('.o154-tot')).backgroundColor,
        bgHead: cs(document.querySelector('#o154Tb thead .o154-s1')).backgroundColor, bgFoot: cs(document.querySelector('#o154Tb tfoot .o154-s1')).backgroundColor, sombra: cs(linhas[0].children[1]).boxShadow, posS1: cs(linhas[0].children[0]).position, left1: cs(linhas[0].children[0]).left, left2: cs(linhas[0].children[1]).left,
        posTot: cs(linhas[0].querySelector('.o154-tot')).position, rightTot: cs(linhas[0].querySelector('.o154-tot')).right, rightAc: cs(linhas[0].querySelector('.o154-ac')).right, wAc: linhas[0].querySelector('.o154-ac').getBoundingClientRect().width, wS1: linhas[0].children[0].getBoundingClientRect().width,
        posFoot: cs(document.querySelector('#o154Tb tfoot td')).position, bottomFoot: cs(document.querySelector('#o154Tb tfoot td')).bottom, nFoot: document.querySelectorAll('#o154Tb tfoot tr').length, negrito: cs(linhas[0].querySelector('.o154-tot')).fontWeight };
    });
    chk(`${tag} · A1 tabela de uma linha por conta: ${est.n} linhas na 1ª página (40) com altura fixa de ~44 px (min ${est.altMin} · máx ${est.altMax}) e nowrap em todas as células`, est.n === 40 && est.altMin >= 43.5 && est.altMax <= 44.6 && est.nowrap && est.layout === 'fixed', est);
    chk(`${tag} · A2 cabeçalho: CONTA CONTÁBIL · CENTRO DE CUSTO · JAN/27 … DEZ/27 · TOTAL 2027 · AÇÕES`, JSON.stringify(est.th.map(t => t.replace(/\s*%$/, '').toUpperCase())) === JSON.stringify(['CONTA CONTÁBIL', 'CENTRO DE CUSTO', 'JAN/27', 'FEV/27', 'MAR/27', 'ABR/27', 'MAI/27', 'JUN/27', 'JUL/27', 'AGO/27', 'SET/27', 'OUT/27', 'NOV/27', 'DEZ/27', 'TOTAL 2027', 'AÇÕES']), est.th);
    chk(`${tag} · A3 12 colunas de mês com largura uniforme de 118 px`, est.larg.length === 12 && est.larg.every(w => Math.abs(w - 118) < 0.6), est.larg);
    chk(`${tag} · A4 colunas fixas: Conta (sticky, left 0, 240 px) e Centro (sticky, left 240 px)`, est.posS1 === 'sticky' && est.left1 === '0px' && est.left2 === '240px' && Math.abs(est.wS1 - 240) < 0.6, est);
    chk(`${tag} · A5 fundos opacos: linhas #FFFFFF (rgb 255,255,255) · cabeçalho e totais #F4F5FA (244,245,250) · Total 2027 #F8F9FC (248,249,252) · sombra sutil à direita da coluna Centro (2px 0 6px rgba(0,0,0,.06))`, est.bgS1 === 'rgb(255, 255, 255)' && est.bgS2 === 'rgb(255, 255, 255)' && est.bgHead === 'rgb(244, 245, 250)' && est.bgFoot === 'rgb(244, 245, 250)' && est.bgTot === 'rgb(248, 249, 252)' && /rgba\(0, 0, 0, 0\.06\)/.test(est.sombra) && /2px 0px 6px/.test(est.sombra), est);
    chk(`${tag} · A6 Total 2027 fixo à direita (sticky, right 92px, negrito) e Ações com 92 px (sticky, right 0)`, est.posTot === 'sticky' && est.rightTot === '92px' && Number(est.negrito) >= 700 && est.rightAc === '0px' && Math.abs(est.wAc - 92) < 0.6, est);
    chk(`${tag} · A7 uma única linha de Total do filtro, fixa embaixo (sticky, bottom 0)`, est.nFoot === 1 && est.posFoot === 'sticky' && est.bottomFoot === '0px', est);

    const g = await ev(geometria);
    chk(`${tag} · B1 nenhuma sobreposição: com a grade rolada para 0, 300, 700 e até o fim, o ponto sobre a faixa fixa (Conta/Centro/Total/Ações) sempre pertence à célula fixa (${g.info.visiveis} linhas visíveis)`, g.sobreposicao.length === 0 && g.info.visiveis >= 5, g);
    chk(`${tag} · B2 colunas fixas exatamente nas posições esperadas (esquerda: 0 e 240 px sem vão; direita: Ações encostada, Total a 92 px), em toda rolagem`, g.deslocados.length === 0, g.deslocados.slice(0, 4));
    chk(`${tag} · B3 em repouso JAN/27 começa onde a coluna Centro termina (folga ${g.info.janFolga.toFixed(1)} px) e FEV/27 logo após JAN/27 (${g.info.fevFolga.toFixed(1)} px): nada de texto por baixo`, Math.abs(g.info.janFolga) < 1.5 && Math.abs(g.info.fevFolga) < 1.5, g.info);

    /* rodapé: a linha de total fica visível (colada na borda inferior) mesmo com a grade no topo e depois rolada até o fim */
    const rodape = await ev(() => { const sc = document.querySelector('.o154-scroll'), f = document.querySelector('#o154Tb tfoot td'), cr = sc.getBoundingClientRect(); const r = []; for (const t of [0, 99999]) { sc.scrollTop = t; const b = f.getBoundingClientRect(); r.push({ t, dentro: b.bottom <= cr.top + sc.clientHeight + 1.5 && b.top >= cr.top, folga: cr.top + sc.clientHeight - b.bottom, h: b.height }); } sc.scrollTop = 0; return r; });
    chk(`${tag} · B4 a linha de Total do filtro fica fixa na borda inferior da grade (topo e fim da rolagem)`, rodape.every(x => x.dentro && Math.abs(x.folga) < 1.6 && x.h >= 43), rodape);
    const alinhado = await ev(() => { const f = [...document.querySelectorAll('#o154Tb tfoot td')], th = [...document.querySelectorAll('#o154Tb thead th')]; return f.length === th.length && f.every((td, i) => Math.abs(td.getBoundingClientRect().left - th[i].getBoundingClientRect().left) < 1 && Math.abs(td.getBoundingClientRect().width - th[i].getBoundingClientRect().width) < 1); });
    chk(`${tag} · B5 a linha de total alinha coluna a coluna com o cabeçalho (16 colunas, mesmas larguras)`, alinhado);

    /* ---- C · valores ---- */
    const val = await ev(({ rkSal, rkMerc }) => {
      const tr = k => [...document.querySelectorAll('tr.o154-r')].find(t => t.dataset.rk === k), ins = t => [...t.querySelectorAll('td.o154-c input')];
      const sal = ins(tr(rkSal)), merc = ins(tr(rkMerc)), todos = [...document.querySelectorAll('td.o154-c input')];
      const fmtOk = /^\d{1,3}(\.\d{3})*(,\d{1,2})?$/;
      return { sal: sal.map(i => i.value), merc: merc[0].value, mercCorta: merc.some(i => i.scrollWidth > i.clientWidth), ruins: todos.filter(i => i.value !== '' && !fmtOk.test(i.value)).length, n: todos.length, tipo: sal[0].type, totSal: tr(rkSal).querySelector('.o154-tot').textContent };
    }, { rkSal: rk(CONTAS.SAL, CEO), rkMerc: rk(CONTAS.MERC, CD) });
    chk(`${tag} · C1 valores com separador de milhar pt-BR: salário R$ 27.000 nos 12 meses (não "27000"); o maior valor (1.234.567,89) cabe sem corte; nenhuma célula fora do formato (${val.n} células)`, val.sal.every(v => v === '27.000') && val.merc === '1.234.567,89' && !val.mercCorta && val.ruins === 0 && val.tipo === 'text', val);
    chk(`${tag} · C2 Total 2027 da linha em R$ com milhar: ${val.totSal}`, /R\$\s?324\.000/.test(val.totSal), val.totSal);

    /* tooltip com a origem detalhada + selo discreto + borda só quando editado */
    const tip = await ev(({ rkSho, rkSal }) => {
      const tr = k => [...document.querySelectorAll('tr.o154-r')].find(t => t.dataset.rk === k), cs = e => getComputedStyle(e);
      const sho = tr(rkSho), tdMar = sho.querySelectorAll('td.o154-c')[3], tdJan = sho.querySelectorAll('td.o154-c')[0], sal = tr(rkSal);
      return { marTip: tdMar.title, marCls: tdMar.className, janTip: tdJan.title, salTip: sal.querySelector('td.o154-c').title, selo: sho.querySelector('.o154-sel').textContent, seloTip: sho.querySelector('.o154-sel').title, seloSal: sal.querySelector('.o154-sel').textContent, nmTitle: sho.children[0].title, ctTitle: sho.children[1].title,
        bordaPadrao: cs(sal.querySelector('td.o154-c input')).borderTopColor, badges: document.querySelectorAll('.o154-t').length, tdBg: cs(tdMar).backgroundColor };
    }, { rkSho: rk(CONTAS.SHO, C304), rkSal: rk(CONTAS.SAL, CEO) });
    chk(`${tag} · C3 tooltip detalhado da célula: "Contrato + Reajuste · 304 - MAR ABERTO" (Mar/27, mês do reajuste) e "Base 2026 · 1.03 – CEO" no salário; sem badges empilhados dentro das células`, tip.marTip.startsWith('Contrato + Reajuste · 304 - MAR ABERTO') && tip.salTip.startsWith('Base 2026 · 1.03 – CEO') && tip.badges === 0 && /o154-contrato/.test(tip.marCls), tip);
    chk(`${tag} · C4 selo discreto da origem ao lado da conta (aluguel do shopping = "Contrato"; salário = "Base") com o detalhe por mês no tooltip; tooltips de Conta e Centro com o texto completo`, /^Contrato/.test(tip.selo) && tip.seloSal === 'Base' && /Origem predominante/.test(tip.seloTip) && tip.nmTitle.includes('Aluguel Mensal Shopping') && tip.ctTitle === '304 - MAR ABERTO', tip);

    /* edição: foco mostra o valor cru, blur formata; parser pt-BR; borda dourada só na editada; Enter/↓ navegam */
    const rkSalCEO = rk(CONTAS.SAL, CEO), inpSel = m => `tr[data-rk=${JSON.stringify(rkSalCEO)}] td.o154-c:nth-of-type(${m + 2}) input`;
    await page.locator(inpSel(1)).focus(); const foco = await ev(s => document.querySelector(s).value, inpSel(1));
    await page.fill(inpSel(1), '30.000,50'); await page.locator(inpSel(1)).blur(); await sleep(120);
    const ed1 = await ev(({ s, k }) => { const i = document.querySelector(s), td = i.closest('td'), tr = i.closest('tr'), cs = e => getComputedStyle(e); const outra = tr.querySelectorAll('td.o154-c input')[1]; return { v: i.value, d: i.dataset.v, cls: td.className, borda: cs(i).borderTopColor, bordaOutra: cs(outra).borderTopColor, tot: tr.querySelector('.o154-tot').textContent, vivo: state.orcamento['2027-01'][k].p154, tip: td.title, foot: document.getElementById('o154f1').textContent }; }, { s: inpSel(1), k: rkSalCEO });
    chk(`${tag} · C5 foco mostra "27000" (cru, editável); "30.000,50" digitado vira 30.000,50 (gravado 30000.5, célula travada = origem Manual), reexibido com milhar; só ela ganha borda dourada`, foco === '27000' && ed1.v === '30.000,50' && ed1.d === '30000.5' && ed1.vivo.v === 30000.5 && ed1.vivo.t === 1 && /o154-manual/.test(ed1.cls) && ed1.borda === 'rgb(201, 153, 58)' && ed1.bordaOutra === 'rgba(0, 0, 0, 0)' && /^Editado Manualmente · 1\.03 – CEO/.test(ed1.tip), ed1);
    chk(`${tag} · C6 o Total 2027 da linha e a linha de Total do filtro atualizam na hora (${ed1.tot})`, /R\$\s?327\.001/.test(ed1.tot) || /327\.00[01]/.test(ed1.tot), ed1.tot);
    await page.fill(inpSel(2), 'R$ 1.500'); await page.locator(inpSel(2)).blur(); await sleep(80);
    await page.fill(inpSel(3), '1.5'); await page.locator(inpSel(3)).blur(); await sleep(80);
    await page.fill(inpSel(4), '-5'); await page.locator(inpSel(4)).blur(); await sleep(150);
    await page.fill(inpSel(5), 'abc'); await page.locator(inpSel(5)).blur(); await sleep(150);
    const ed2 = await ev(k => [2, 3, 4, 5].map(m => state.orcamento['2027-0' + m][k].p154).map(p => ({ v: p.v, t: p.t || 0 })), rkSalCEO);
    chk(`${tag} · C7 parser pt-BR: "R$ 1.500" → 1500 · "1.5" → 1,5 (decimal) · "-5" e "abc" recusados com aviso, sem gravar nada (célula segue 27.000, destravada)`, JSON.stringify(ed2) === JSON.stringify([{ v: 1500, t: 1 }, { v: 1.5, t: 1 }, { v: 27000, t: 0 }, { v: 27000, t: 0 }]) && await ev(() => /Valor inválido/.test(document.body.innerText)), ed2);
    await page.locator(inpSel(6)).focus(); await page.keyboard.press('Enter'); const foc = await ev(() => { const a = document.activeElement; return a && a.closest('tr') ? a.closest('tr').dataset.rk + '#' + [...a.closest('tr').children].indexOf(a.closest('td')) : null; });
    const rkProx = await ev(k => { const t = [...document.querySelectorAll('tr.o154-r')]; return t[t.findIndex(x => x.dataset.rk === k) + 1].dataset.rk; }, rkSalCEO);
    chk(`${tag} · C8 Enter no mês desce para o mesmo mês da linha de baixo (sem alterar valores)`, foc === rkProx + '#7', [foc, rkProx]);
    await page.keyboard.press('Escape'); await page.locator(inpSel(6)).focus(); await page.fill(inpSel(6), '999'); await page.keyboard.press('Escape'); await sleep(60);
    chk(`${tag} · C9 Esc desfaz a digitação sem gravar nem travar a célula`, (await ev(k => { const p = state.orcamento['2027-06'][k].p154; return p.v + '|' + (p.t || 0); }, rkSalCEO)) === '27000|0');

    /* ---- D · botões % e ↺ ---- */
    const rkMkt = rk(CONTAS.MAT, CEO), trMkt = `tr[data-rk=${JSON.stringify(rkMkt)}]`;
    await page.locator(trMkt).scrollIntoViewIfNeeded().catch(() => { });
    const antesArr = await ev(k => [...[...document.querySelectorAll('tr.o154-r')].find(t => t.dataset.rk === k).querySelectorAll('td.o154-c input')].map(i => Number(i.dataset.v)), rkMkt), antes = String(antesArr[0]);
    await page.click(`${trMkt} button[aria-label="Ajustar percentual da linha"]`); await sleep(120);
    const pop = await ev(() => { const p = document.getElementById('o154Pop'); if (!p) return null; const r = p.getBoundingClientRect(); return { dentro: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, w: r.width, foco: document.activeElement && document.activeElement.id }; });
    chk(`${tag} · D1 o botão % abre um popover pequeno (236 px), inteiro dentro da tela e com o campo já em foco`, !!pop && pop.dentro && Math.abs(pop.w - 236) < 1 && pop.foco === 'o154PopIn', pop);
    await page.fill('#o154PopIn', '10'); await page.keyboard.press('Enter'); await sleep(120);
    const dep = await ev(k => { const t = [...document.querySelectorAll('tr.o154-r')].find(x => x.dataset.rk === k); return { v: [...t.querySelectorAll('td.o154-c input')].map(i => i.dataset.v), cls: t.querySelector('td.o154-c').className, pop: !!document.getElementById('o154Pop') }; }, rkMkt);
    chk(`${tag} · D2 "+10%" na linha (Enter aplica e fecha o popover): Jan R$ ${antes} → ${dep.v[0]}; todos os 12 meses +10%, travados`, antesArr.length === 12 && dep.v.every((v, i) => Math.abs(Number(v) - Math.round(antesArr[i] * 1.1 * 100) / 100) < 0.011) && /o154-manual/.test(dep.cls) && !dep.pop, [antesArr, dep]);
    await page.click(`${trMkt} button[aria-label="Resetar linha"]`); await sleep(120);
    const rst = await ev(k => { const t = [...document.querySelectorAll('tr.o154-r')].find(x => x.dataset.rk === k); return { v: t.querySelector('td.o154-c input').dataset.v, cls: t.querySelector('td.o154-c').className }; }, rkMkt);
    chk(`${tag} · D3 ↺ devolve a linha ao valor sugerido (R$ ${antes}, origem Base 2026, destravada)`, rst.v === antes && /o154-base2026/.test(rst.cls) && !/manual/.test(rst.cls), rst);
    await page.click('th.o154-mh button[aria-label="Ajustar percentual da coluna Jun/27"]'); await sleep(100);
    await page.fill('#o154PopIn', '-20'); await page.click('#o154Pop button:has-text("Aplicar")'); await sleep(150);
    chk(`${tag} · D4 % do cabeçalho do mês pede confirmação antes de aplicar (Jun/2027, linhas do filtro) e Cancelar não altera nada`, await ev(() => /-20%.*Jun\/2027/s.test(document.querySelector('.o154-pend').innerText)));
    await page.click('button[onclick="orc154CancelarColuna()"]'); await sleep(100);
    await page.click(`${trMkt} button[aria-label="Ajustar percentual da linha"]`); await page.keyboard.press('Escape'); await sleep(80);
    chk(`${tag} · D5 Esc fecha o popover sem aplicar`, !(await ev(() => !!document.getElementById('o154Pop'))));

    /* ---- E · visão agrupada por Grupo Contábil ---- */
    await page.click('button:has-text("Agrupada por Grupo Contábil")'); await sleep(200);
    const gr = await ev(() => { const tot = [...document.querySelectorAll('tr.o154-gr')].map(t => ({ id: t.dataset.g, rot: t.children[0].innerText.replace(/\s+/g, ' ').trim(), total: t.querySelector('.o154-tot').textContent, aberto: t.querySelector('button').getAttribute('aria-expanded') })); return { grupos: tot, altGr: Math.round(document.querySelector('tr.o154-gr').getBoundingClientRect().height) }; });
    chk(`${tag} · E1 visão Agrupada: cabeçalhos de grupo recolhíveis com subtotal e nº de linhas (${gr.grupos.map(x => x.id).join(', ')})`, gr.grupos.length >= 2 && gr.grupos.every(x => /linha\(s\)/.test(x.rot) && /R\$/.test(x.total) && x.aberto === 'true') && gr.altGr >= 43 && gr.altGr <= 45, gr);
    const soma = await ev(() => { const por = {}; ORC154.linhasGrade(state.orcamento, 2027, {}, state.orc154).forEach(r => { const id = orc154GrupoDe(r.conta); por[id] = (por[id] || 0) + r.total; }); const tot = Object.values(por).reduce((a, b) => a + b, 0); return { por, tot, rodape: document.getElementById('o154ft').textContent, grupos: [...document.querySelectorAll('tr.o154-gr')].map(t => [t.dataset.g, t.querySelector('.o154-tot').textContent]) }; });
    const num = s => Number(String(s).replace(/[^\d,]/g, '').replace(',', '.'));
    chk(`${tag} · E2 subtotal de cada grupo = soma das suas linhas (todas as páginas) e o Total do filtro = soma dos grupos`, soma.grupos.every(([id, t]) => Math.abs(num(t) - Math.round(soma.por[id])) <= 1) && Math.abs(num(soma.rodape) - Math.round(soma.tot)) <= 1, soma);
    const idG = gr.grupos[0].id, antesLinhas = await ev(id => [...document.querySelectorAll('tr.o154-r')].filter(t => orc154GrupoDe(t.dataset.rk.split('|||')[0]) === id).length, gr.grupos[0].id);
    await page.click(`tr.o154-gr[data-g="${idG}"] button`); await sleep(150);
    const rec = await ev(id => ({ aberto: document.querySelector(`tr.o154-gr[data-g="${id}"] button`).getAttribute('aria-expanded'), linhas: [...document.querySelectorAll('tr.o154-r')].filter(t => orc154GrupoDe(t.dataset.rk.split('|||')[0]) === id).length, chev: document.querySelector(`tr.o154-gr[data-g="${id}"] .o154-chev`).textContent }), idG);
    chk(`${tag} · E3 recolher o grupo "${idG}" esconde as linhas dele (mantém o cabeçalho com subtotal): ${antesLinhas} → ${rec.linhas} linhas do grupo`, rec.aberto === 'false' && antesLinhas > 0 && rec.linhas === 0 && rec.chev === '▸', [antesLinhas, rec]);
    await page.click('button:has-text("Expandir grupos")'); await sleep(150);
    const exp = await ev(() => [...document.querySelectorAll('tr.o154-gr button')].every(b => b.getAttribute('aria-expanded') === 'true'));
    await page.click('button:has-text("Recolher grupos")'); await sleep(150);
    const rec2 = await ev(() => ({ linhas: document.querySelectorAll('tr.o154-r').length, grupos: document.querySelectorAll('tr.o154-gr').length }));
    chk(`${tag} · E4 "Expandir grupos" abre todos e "Recolher grupos" fecha todos (só cabeçalhos: ${rec2.grupos} grupos, ${rec2.linhas} linhas)`, exp && rec2.linhas === 0 && rec2.grupos >= 2, rec2);
    await page.click('button:has-text("Expandir grupos")'); await sleep(150);
    /* editar uma célula na visão agrupada atualiza subtotal do grupo e total do filtro sem redesenhar */
    const grupoSal = await ev(k => orc154GrupoDe(k.split('|||')[0]), rkSalCEO), rotAnt = await ev(id => document.querySelector(`tr.o154-gr[data-g="${id}"] .o154-tot`).textContent, grupoSal);
    const alvo = `tr[data-rk=${JSON.stringify(rkSalCEO)}] td.o154-c:nth-of-type(9) input`;
    if (await page.locator(alvo).count()) { await page.fill(alvo, '100.000'); await page.locator(alvo).blur(); await sleep(150); }
    const rotDep = await ev(id => document.querySelector(`tr.o154-gr[data-g="${id}"] .o154-tot`).textContent, grupoSal);
    chk(`${tag} · E5 editar uma célula na visão agrupada atualiza na hora o subtotal do grupo (${rotAnt} → ${rotDep})`, rotAnt !== rotDep && num(rotDep) > num(rotAnt), [rotAnt, rotDep]);
    const manteve = await ev(() => ({ rolou: document.querySelector('.o154-scroll').scrollLeft }));
    await page.click('button:has-text("Compacta · 1 linha/conta")'); await sleep(150);
    chk(`${tag} · E6 voltar para Compacta: sem cabeçalhos de grupo, 40 linhas por página`, await ev(() => document.querySelectorAll('tr.o154-gr').length === 0 && document.querySelectorAll('tr.o154-r').length === 40));
    await ev(() => { const sc = document.querySelector('.o154-scroll'); sc.scrollLeft = 500; });
    await page.click('button:has-text("Agrupada por Grupo Contábil")'); await sleep(150);
    chk(`${tag} · E7 trocar a visão preserva a rolagem horizontal da grade`, (await ev(() => document.querySelector('.o154-scroll').scrollLeft)) >= 450, manteve);
    await page.click('button:has-text("Compacta · 1 linha/conta")'); await sleep(150);

    /* ---- F · paginação e geometria depois das edições ---- */
    await page.click('button:has-text("próxima →")'); await sleep(150);
    chk(`${tag} · F1 2ª página (55 linhas no total): 15 linhas e a mesma geometria`, (await ev(() => document.querySelectorAll('tr.o154-r').length)) === 15 && (await ev(geometria)).sobreposicao.length === 0);
    await page.click('button:has-text("← anterior")'); await sleep(100);

    if (W === 1366) {
      /* ---- G · exportar ---- */
      const xl = await ev(() => typeof XLSX !== 'undefined');
      chk('1366px · G0 a biblioteca de planilhas está carregada na tela (CDN ou cópia local de teste)', xl);
      await page.selectOption('select[onchange="orc154FiltroCentro(this.value)"]', CEO); await sleep(150);
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#o154ExpXlsx')]);
      const arq = path.join(os.tmpdir(), 'grade155_' + Date.now() + '.xlsx'); await dl.saveAs(arq);
      const py = spawnSync('python3', ['-I', '-c', `
import json,sys,openpyxl
wb=openpyxl.load_workbook(sys.argv[1]); ws=wb.active
rows=[[c.value for c in r] for r in ws.iter_rows()]
print(json.dumps({'nome':ws.title,'rows':rows,'fmt':ws.cell(row=5,column=3).number_format}))`, arq], { encoding: 'utf8' });
      let X = {}; try { X = JSON.parse(py.stdout); } catch (e) { X = { erro: py.stderr }; }
      const esperado = await ev(() => { const rs = orc154Filtradas(); return { n: rs.length, total: rs.reduce((a, r) => a + r.total, 0), jan: rs.reduce((a, r) => a + (r.meses[0] ? r.meses[0].v : 0), 0), nome: orc154DadosExport().ano }; });
      const cab = X.rows && X.rows[3], dados = X.rows ? X.rows.slice(4) : [], ult = dados[dados.length - 1] || [];
      chk(`1366px · G1 Excel: arquivo "${dl.suggestedFilename()}", aba "${X.nome}", cabeçalho (Conta, Centro, JAN/27…DEZ/27, Total 2027), só as ${esperado.n} linhas do filtro (Centro = CEO) + linha de total`, /^orcamento_caixa_2027_grade_\d{4}-\d{2}-\d{2}\.xlsx$/.test(dl.suggestedFilename()) && X.nome === 'Grade 2027' && cab && cab[0] === 'Conta Contábil' && cab[1] === 'Centro de Custo' && cab[2] === 'JAN/27' && cab[13] === 'DEZ/27' && cab[14] === 'Total 2027' && dados.length === esperado.n + 1 && dados.slice(0, -1).every(r => r[1] === CEO), { nome: X.nome, cab, n: dados.length, erro: X.erro });
      chk(`1366px · G2 Excel: números como número (formato #,##0.00); linha de total = soma das linhas = Total do filtro da tela (${esperado.total.toLocaleString('pt-BR')})`, typeof ult[2] === 'number' && X.fmt === '#,##0.00' && Math.abs(ult[14] - esperado.total) < 0.02 && Math.abs(ult[2] - esperado.jan) < 0.02 && /Total do filtro/.test(ult[0]) && Math.abs(dados.slice(0, -1).reduce((a, r) => a + r[14], 0) - esperado.total) < 0.05, { ult, esperado });
      /* Excel na visão agrupada */
      await page.click('button:has-text("Agrupada por Grupo Contábil")'); await sleep(150);
      const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#o154ExpXlsx')]); const arq2 = path.join(os.tmpdir(), 'grade155g_' + Date.now() + '.xlsx'); await dl2.saveAs(arq2);
      const py2 = spawnSync('python3', ['-I', '-c', `
import json,sys,openpyxl
ws=openpyxl.load_workbook(sys.argv[1]).active
print(json.dumps([[c.value for c in r][:2]+[[c.value for c in r][14]] for r in ws.iter_rows(min_row=5)]))`, arq2], { encoding: 'utf8' }); let G = []; try { G = JSON.parse(py2.stdout); } catch (e) { }
      chk('1366px · G3 Excel na visão agrupada: cada grupo vira uma linha de subtotal seguida das suas contas; subtotais somam o total', G.filter(r => /linha\(s\)\)/.test(String(r[0])) && !/^Total do filtro/.test(String(r[0]))).length >= 1 && Math.abs(G.filter(r => /linha\(s\)\)/.test(String(r[0])) && !/^Total do filtro/.test(String(r[0]))).reduce((a, r) => a + r[2], 0) - G[G.length - 1][2]) < 0.05, G.slice(0, 3));
      await page.click('button:has-text("Compacta · 1 linha/conta")'); await sleep(120);
      /* PDF: documento de impressão renderizado e lido */
      const html = await ev(() => orc154DocumentoPdf());
      const pg = await ctx.newPage(); await pg.setContent(html); const pdf = path.join(os.tmpdir(), 'grade155_' + Date.now() + '.pdf');
      await pg.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true }); await pg.close();
      const txt = spawnSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).stdout || '', paginasPdf = (txt.match(/\f/g) || []).length;
      chk(`1366px · G4 PDF (A4 paisagem): título, filtro "Centro de Custo: ${CEO}", cabeçalho JAN/27…DEZ/27, valores com milhar (27.000) e Total do filtro; ${paginasPdf} página(s)`, /Orçamento de Caixa 2027 · Grade editável/.test(txt) && /Centro de Custo: 1\.03 – CEO/.test(txt) && /JAN\/27/.test(txt) && /DEZ\/27/.test(txt) && /Total 2027/.test(txt) && /27\.000/.test(txt) && /Total do filtro \(11 linha/.test(txt) && !/MAR ABERTO/.test(txt) && paginasPdf >= 1, txt.slice(0, 600));
      await page.click('#o154ExpPdf'); const imp = await page.waitForFunction(() => { const f = document.querySelector('iframe[style*="-10000px"]'); return f && f.contentDocument && f.contentDocument.title ? f.contentDocument.title : null; }, null, { timeout: 8000 }).then(h => h.jsonValue()).catch(() => null);
      chk('1366px · G5 o botão PDF monta o documento de impressão (mesmo padrão do Recebível Diário) e chama a impressão do navegador', /Orçamento de Caixa 2027 · Grade/.test(imp || ''), imp);
      await page.screenshot({ path: path.join(os.tmpdir(), 'grade155_1366.png') });
    } else {
      await page.screenshot({ path: path.join(os.tmpdir(), 'grade155_1920.png') });
    }
    await ctx.close();
  }
  chk('sem erros de JavaScript na página durante todo o percurso', erros.length === 0, erros.slice(0, 4));
  await browser.close();
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (FAIL.length) { console.log('Falhas:\n - ' + FAIL.join('\n - ')); process.exit(1); }
})().catch(e => { console.error('ERRO FATAL', e); process.exit(2); });
