/* v15.7 · TESTE — FCX · importSalesFile com COLUNA TOTALIZADORA (VALOR/VENDA/VENDAS/TOTAL/FATURAMENTO), várias lojas por data, distribuição pelos meios
   de pagamento (em centavos exatos) e PROJEÇÃO AUTOMÁTICA 2027 (pesos pela curva real do mês equivalente de 2026 + meta pela base 2026 × % crescimento do PE).
   Código REAL fatiado de public/fcx.html (VEND156/VEND157, importSalesFile, ensureMonthParams, updateMonthMeta/updateWeightDay) em vm com dublês mínimos.
     A · sintético: leitura de colunas (cada nome totalizador, acentos/caixa/espaços), números em texto pt-BR, linhas inválidas, várias lojas na mesma data, arquivo clássico por meio
         intacto, data com meios informados vale a linha por meio, modos mesclar/substituir, soma exata em centavos (sem deriva) e composição (cadeia de 6 níveis);
     B · projeção 2027: pesos fecham 100%, herdam a curva do mês equivalente, meta = base 2026 (+ crescimento), edição manual de peso/meta congela o mês, Dez/26, mês parcial;
     C · arquivo REAL (VENDAS_XLSX + XLSX_PATH; sem eles a seção é pulada e diz isso): 18.949 linhas, 333 dias, R$ 334.730.076,06, cada dia fecha ao centavo.
   Uso: [VENDAS_XLSX=/caminho/VendasPorOperação.xlsx XLSX_PATH=/caminho/node_modules/xlsx] node tests/teste-vendas-total-157.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(process.env.FCX_HTML || path.join(raiz, 'public/fcx.html'), 'utf8');
const OK = [], FAIL = [], PULOU = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1200) : '')); };
const corta = (ini, fim) => { const a = html.indexOf(ini), b = html.indexOf(fim, a + ini.length); if (a < 0 || b < 0) throw new Error('bloco não encontrado: ' + ini.slice(0, 70)); return html.slice(a, b + fim.length); };
const linha = ini => { const l = html.split('\n').find(x => x.startsWith(ini)); if (!l) throw new Error('linha não encontrada: ' + ini); return l; };

/* ---------- ambiente: o código real do FCX + dublês ---------- */
const montar = () => {
  const log = { cargas: [], salvos: 0, persist: 0, autosave: 0, toasts: [] };
  const state = { salesHistory: [], monthMeta: {}, weightsByMonth: {}, monthParams: {}, loaded: true, _salesImportMode: 'merge' };
  const ctx = vm.createContext({ console, Date, Math, Number, String, Object, Array, Set, Map, JSON, isFinite, isNaN, RegExp, Error, state, log, window: {} });
  ctx.window.__embed = false;
  ctx.readWorkbookFile = (file, cb) => cb(file.rows);
  ctx.fcxCarga99 = rel => log.cargas.push(rel); ctx.fcxArq99 = f => [{ nome: f.name, tamanho: 1 }]; ctx.showToast = m => log.toasts.push(m);
  ctx.saveSalesHistory = async () => { log.salvos++; }; ctx.persistAll = async () => { log.persist++; }; ctx.render = () => { }; ctx.scheduleAutosave = () => { log.autosave++; };
  ctx.refreshMetaCaixaDisplay = () => { }; ctx.refreshLiveTables = () => { }; ctx.refreshWeightSumBadge = () => { };
  const src = [linha('function pad('), linha('function toISO('), linha('function monthKey('), linha('function monthLabel('), linha('const BRL = '), linha('const BRL2 = '),
    corta('const METHOD_LABELS = {', 'esposende_card:{taxa:0.04, prazo:2},\n};'),
    corta('function normKey(s){', '\n}\n'), corta('function excelDateToISO(v){', '\n}\n'),
    corta('const SALES_COL_MAP = {', "'DEPOSITO':'deposito','PIX':'pix',\n};"),
    corta('function computeHistMonthStats(mk){', '\n}\n'), corta('function allMethodIds(){', '\n}\n'), corta('function ensureMonthParams(mk){', '\n}\n'), corta('function ensureMonthMeta(mk){', '\n}\n'), corta('function metaCaixaDoMes(mk){', '\n}\n'),
    corta('const VEND156 = {', 'window.VEND157 = VEND157;'), corta('function pesosDoMes(mk){', '\n'),
    corta('function importSalesFile(input){', 'window.importSalesFile = importSalesFile;'),
    corta('function updateMonthMeta(mk, field, val){', 'window.updateMonthMeta = updateMonthMeta;'), corta('function updateWeightDay(mk, dia, val){', 'window.updateWeightDay = updateWeightDay;'),
    'this.api = { VEND156, VEND157, importSalesFile, updateMonthMeta, updateWeightDay, ensureMonthParams, computeHistMonthStats, metaCaixaDoMes, pesosDoMes, excelDateToISO, normKey };'].join('\n');
  vm.runInContext(src, ctx);
  return { ...ctx.api, state, log, ctx };
};
const imp = async (A, rows, nome = 'vendas.xlsx') => { A.importSalesFile({ files: [{ name: nome, size: 1, rows }] }); await new Promise(r => setTimeout(r, 5)); return A.log.cargas.at(-1); };
const D = (y, m, d) => new Date(y, m - 1, d);
const soma = o => Object.values(o).reduce((a, x) => a + x, 0);
const c100 = n => Math.round(n * 100 + 1e-7);
const perto = (a, b, t = 1e-6) => Math.abs(a - b) <= t;

/* ================= A · SINTÉTICO ================= */
console.log('\n=== A · sintético ===');
{
  const A = montar();
  chk('A1 · colunas: cada nome totalizador é reconhecido (VALOR, VENDA, VENDAS, TOTAL, FATURAMENTO), com espaços/acentos/caixa; prioridade na ordem da lista; coluna de loja detectada', (() => {
    const t = n => A.VEND157.colunas([{ 'DATA VENDA': 1, [n]: 2 }]).total;
    return t(' VALOR ') === 'VALOR' && t('Venda') === 'VENDA' && t('vendas') === 'VENDAS' && t('Total') === 'TOTAL' && t('Faturamento') === 'FATURAMENTO' && t('FATURAMENTÓ') === 'FATURAMENTO'
      && A.VEND157.colunas([{ A: 1, TOTAL: 1, VALOR: 2 }]).total === 'VALOR' && A.VEND157.colunas([{ A: 1 }]).total === null && A.VEND157.colunas([{ FILIAL: '1', VALOR: 1 }]).loja === true && A.VEND157.colunas([{ VALOR: 1 }]).loja === false;
  })());
  chk('A2 · num: número, "R$ 1.234,56", "1.234,56", "1234,5", "1234.5", vazio e texto inválido', A.VEND157.num(10.5) === 10.5 && A.VEND157.num('R$ 1.234,56') === 1234.56 && A.VEND157.num('1.234,56') === 1234.56 && A.VEND157.num('1234,5') === 1234.5 && A.VEND157.num('1234.5') === 1234.5 && A.VEND157.num('') === null && A.VEND157.num(null) === null && A.VEND157.num('abc') === null && A.VEND157.num(NaN) === null);
  chk('A3 · excelDateToISO: Date normal, Date com deriva (23:59:30 do dia anterior = dia seguinte), data-hora de venda às 23:30 NÃO muda, texto ISO e DD/MM/AAAA', A.excelDateToISO(D(2026, 1, 2)) === '2026-01-02' && A.excelDateToISO(new Date(2026, 0, 1, 23, 59, 30)) === '2026-01-02' && A.excelDateToISO(new Date(2026, 0, 2, 0, 0, 36)) === '2026-01-02' && A.excelDateToISO(new Date(2026, 0, 2, 23, 30)) === '2026-01-02' && A.excelDateToISO('2026-03-04') === '2026-03-04' && A.excelDateToISO('5/3/2026') === '2026-03-05' && A.excelDateToISO(new Date('x')) === null);
}
{
  const A = montar();
  const rows = [
    { FILIAL: '005 - CAMARAGIBE', 'TIPO LOJA': 'RUA', 'DATA VENDA': D(2026, 1, 2), ' VALOR ': 100.10, dia: 6 },
    { FILIAL: '006 - ABREU E LIMA', 'TIPO LOJA': 'SHOPPING', 'DATA VENDA': D(2026, 1, 2), ' VALOR ': '1.000,00', dia: 6 },
    { FILIAL: '007 - CASA AMARELA', 'TIPO LOJA': 'RUA', 'DATA VENDA': D(2026, 1, 2), ' VALOR ': 0.2, dia: 6 },
    { FILIAL: '005 - CAMARAGIBE', 'TIPO LOJA': 'RUA', 'DATA VENDA': D(2026, 1, 3), ' VALOR ': 0.1, dia: 7 },
    { FILIAL: '006 - ABREU E LIMA', 'TIPO LOJA': 'SHOPPING', 'DATA VENDA': D(2026, 1, 3), ' VALOR ': 0.2, dia: 7 },
    { FILIAL: '006', 'TIPO LOJA': 'SHOPPING', 'DATA VENDA': D(2026, 1, 3), ' VALOR ': -0.05, dia: 7 },      // devolução: soma
    { FILIAL: '007', 'TIPO LOJA': 'RUA', 'DATA VENDA': null, ' VALOR ': 5 },                                     // data ausente
    { FILIAL: '007', 'TIPO LOJA': 'RUA', 'DATA VENDA': 'data ruim', ' VALOR ': 5 },                              // data inválida
    { FILIAL: '007', 'TIPO LOJA': 'RUA', 'DATA VENDA': D(2026, 1, 4), ' VALOR ': null },                         // valor ausente
    { FILIAL: '007', 'TIPO LOJA': 'RUA', 'DATA VENDA': D(2026, 1, 4), ' VALOR ': 'abc' },                        // valor inválido
    { FILIAL: '008', 'TIPO LOJA': 'RUA', 'DATA VENDA': D(2026, 2, 10), ' VALOR ': 'R$ 2.500,50' },
  ];
  const rel = await imp(A, rows);
  const h = Object.fromEntries(A.state.salesHistory.map(r => [r.date, r]));
  chk('A4 · soma por DATA em centavos (várias lojas): 02/01 = 1.100,30 · 03/01 = 0,25 (0,10 + 0,20 − 0,05, sem deriva de ponto flutuante) · 10/02 = 2.500,50 (texto pt-BR)', c100(h['2026-01-02'].vendaRede) === 110030 && c100(h['2026-01-03'].vendaRede) === 25 && c100(h['2026-02-10'].vendaRede) === 250050, A.state.salesHistory);
  chk('A5 · só 3 dias gravados; as 4 linhas ruins (data ausente/inválida, valor ausente/inválido) ficam como inválidas e a carga diz o motivo', A.state.salesHistory.length === 3 && rel.invalidas === 4 && rel.lidas === 11 && rel.processadas === 3 && rel.inconsistencias.some(i => /valor ausente/.test(i.motivo)) && rel.inconsistencias.some(i => /valor inválido/.test(i.motivo)), rel);
  chk('A6 · repetição de data em modo total NÃO é "duplicada" (é a soma das lojas): nenhuma inconsistência de duplicidade; a média de lojas por dia aparece na carga', !rel.inconsistencias.some(i => i.tipo === 'duplicada') && rel.campos.some(([k, v]) => /Lojas por dia/.test(k) && /^\d+,\d$/.test(v)), rel.campos);
  chk('A7 · cada dia fecha ao centavo com a soma dos meios (values) e leva vendaRede; sem composição nenhuma → 100% no meio padrão (Dinheiro) e a carga informa a origem', Object.values(h).every(r => c100(soma(r.values)) === c100(r.vendaRede)) && h['2026-01-02'].values.dinheiro === 1100.3 && rel.campos.some(([k, v]) => /Distribuição/.test(k) && /meio padrão \(Dinheiro, 100%\)/.test(v)), [h['2026-01-02'], rel.campos]);
  chk('A8 · linhas do total entram marcadas dist157 (meios derivados, refeitos se a venda da rede mudar); total do arquivo e resumo da carga com 2 casas', Object.values(h).every(r => r.dist157 === true) && rel.total === 3600.05 + 0 * 1 || perto(rel.total, 1100.3 + 0.25 + 2500.5), rel.total);
  chk('A8b · resumo da carga: "11 linhas lidas · 3 dias gravados · R$ 3.601,05"', /^11 linhas lidas · 3 dias gravados · R\$\s?3\.601,05$/.test(rel.resumo157.replace(/ /g, ' ')), rel.resumo157);
}
{ /* arquivo CLÁSSICO por meio de pagamento: comportamento antigo intacto */
  const A = montar();
  const rows = [
    { 'DATA VENDA': D(2026, 3, 2), DINHEIRO: 100, PIX: 50, 'CREDITO': 25 }, { 'DATA VENDA': D(2026, 3, 2), DINHEIRO: 10 }, { 'DATA VENDA': D(2026, 3, 3), DINHEIRO: 7, DEBITO: 3 },
  ];
  const rel = await imp(A, rows);
  chk('A9 · arquivo por meio de pagamento (sem coluna de total): igual ao de antes — data repetida vale a última linha e é avisada como duplicada; nada de vendaRede nem dist157', rel.duplicadas === 1 && A.state.salesHistory.length === 2 && A.state.salesHistory[0].values.dinheiro === 10 && A.state.salesHistory[0].values.pix === 0 && A.state.salesHistory.every(r => r.vendaRede === undefined && !r.dist157), A.state.salesHistory);
  chk('A9b · mensagem de arquivo vazio cita as duas formas (meios de pagamento, ou Data + Valor/Venda/Vendas/Total/Faturamento)', (await imp(montar(), [{ X: 1 }])).erro.includes('Valor, Venda, Vendas, Total ou Faturamento'));
}
{ /* arquivo com coluna de loja e meios: várias lojas na mesma data somam */
  const A = montar();
  const rel = await imp(A, [{ FILIAL: '1', 'DATA VENDA': D(2026, 3, 2), DINHEIRO: 100, PIX: 50 }, { FILIAL: '2', 'DATA VENDA': D(2026, 3, 2), DINHEIRO: 10, PIX: 5 }]);
  chk('A10 · coluna de loja + meios de pagamento: as lojas da mesma data são SOMADAS por meio (antes valia só a última)', A.state.salesHistory.length === 1 && A.state.salesHistory[0].values.dinheiro === 110 && A.state.salesHistory[0].values.pix === 55 && rel.duplicadas === 0, A.state.salesHistory);
}
{ /* data com meios informados + total no mesmo arquivo */
  const A = montar();
  await imp(A, [{ 'DATA VENDA': D(2026, 3, 2), DINHEIRO: 100, VALOR: 999 }, { 'DATA VENDA': D(2026, 3, 3), VALOR: 40 }]);
  const h = Object.fromEntries(A.state.salesHistory.map(r => [r.date, r]));
  chk('A11 · linha com meios informados vale a linha por meio (a coluna de total não a sobrescreve); a linha só com total é distribuída', h['2026-03-02'].values.dinheiro === 100 && h['2026-03-02'].vendaRede === undefined && h['2026-03-03'].vendaRede === 40 && c100(soma(h['2026-03-03'].values)) === 4000, h);
}

/* ---------- distribuição e composição ---------- */
console.log('\n=== A2 · distribuição por meio de pagamento ===');
{
  const A = montar(), V = A.VEND157;
  let ruim = 0, n = 0; let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 4000; i++) { const ids = ['dinheiro', 'pix', 'debito', 'credito', 'esposende_card', 'deposito'].slice(0, 1 + Math.floor(rnd() * 6)), part = V.norm(Object.fromEntries(ids.map(x => [x, rnd() + 0.001]))), cents = Math.floor(rnd() * 1e9) - (i % 7 === 0 ? 5e8 : 0), d = V.distribuir(cents, part); n++; if (Math.round(soma(d) * 100) !== cents) ruim++; if (ids.some(x => Math.abs(d[x] * 100 - cents * part[x]) > 1.0000001)) ruim++; }
  chk('A12 · 4.000 casos aleatórios (até 6 meios, totais de centavos a R$ 10 milhões, inclusive negativos): a soma dos meios é EXATAMENTE o total do dia e cada meio fica a < 1 centavo da proporção', ruim === 0, { n, ruim });
  chk('A13 · desempate dos maiores restos é determinístico (mesma entrada → mesma saída) e 1 centavo entre 3 meios iguais vai para o primeiro em ordem alfabética', JSON.stringify(V.distribuir(1, { a: 1 / 3, b: 1 / 3, c: 1 / 3 })) === '{"a":0.01,"b":0,"c":0}' && JSON.stringify(V.distribuir(100, { pix: 0.5, dinheiro: 0.5 })) === '{"dinheiro":0.5,"pix":0.5}');
}
{ /* cadeia de composição */
  const mk = () => { const A = montar(); return A; };
  const par = (A, m, o) => { A.state.monthParams[m] = { methods: Object.fromEntries(Object.entries(o).map(([id, v]) => [id, { participacao: v, taxa: 0, prazo: 1, geraCaixa: true }])) }; };
  const hist = (A, m, o) => { A.state.salesHistory.push({ date: m + '-10', values: o }); };
  let A = mk(); par(A, '2026-03', { pix: 0.6, debito: 0.2, credito: 0.2 }); hist(A, '2026-03', { dinheiro: 1 });
  let c = A.VEND157.composicao('2026-03');
  chk('A14 · 1º nível — parâmetros do mês (Meios de Pagamento) vencem o histórico: PIX 60 / Débito 20 / Crédito 20', c.origem === 'parâmetros do mês' && perto(c.part.pix, 0.6) && !c.part.dinheiro, c);
  A = mk(); hist(A, '2026-03', { pix: 30, dinheiro: 70 }); c = A.VEND157.composicao('2026-03');
  chk('A15 · 2º nível — sem parâmetros, o histórico do próprio mês (PIX 30% / Dinheiro 70%)', c.origem === 'histórico do mês' && perto(c.part.pix, 0.3) && perto(c.part.dinheiro, 0.7), c);
  A = mk(); hist(A, '2025-03', { pix: 50, credito: 50 }); c = A.VEND157.composicao('2026-03');
  chk('A16 · 3º nível — mesmo mês do ano anterior', c.origem === 'mesmo mês do ano anterior' && perto(c.part.pix, 0.5), c);
  A = mk(); hist(A, '2026-01', { debito: 100 }); par(A, '2026-02', { pix: 1 }); c = A.VEND157.composicao('2026-03');
  chk('A17 · 4º nível — último mês anterior com composição (fev, parâmetros) antes de jan', /último mês com composição \(Fev\/2026\)/.test(c.origem) && perto(c.part.pix, 1), c);
  A = mk(); par(A, '2026-06', { credito: 1 }); c = A.VEND157.composicao('2026-03');
  chk('A18 · 5º nível — só há mês POSTERIOR com composição: usa o mais próximo (jun)', /mês mais próximo com composição \(Jun\/2026\)/.test(c.origem) && perto(c.part.credito, 1), c);
  A = mk(); c = A.VEND157.composicao('2026-03');
  chk('A19 · 6º nível — nenhuma composição conhecida: meio padrão 100% (Dinheiro); com padrao:false devolve null (usado para não inventar participação nos parâmetros)', /meio padrão/.test(c.origem) && c.part.dinheiro === 1 && A.VEND157.composicao('2026-03', { padrao: false }) === null);
  A = mk(); par(A, '2026-03', { pix: 3, debito: 1 }); c = A.VEND157.composicao('2026-03');
  chk('A20 · participações que não somam 1 são normalizadas (3 e 1 → 75% e 25%); meio excluído (boleto) é ignorado', perto(c.part.pix, 0.75) && perto(c.part.debito, 0.25) && (par(A, '2026-04', { boleto: 1, pix: 1 }), perto(A.VEND157.composicao('2026-04').part.pix, 1) && !A.VEND157.composicao('2026-04').part.boleto));
}
{ /* usa a composição cadastrada ao importar */
  const A = montar();
  A.state.monthParams['2026-03'] = { methods: { pix: { participacao: 0.4, taxa: 0, prazo: 1, geraCaixa: true }, debito: { participacao: 0.1, taxa: 0, prazo: 1, geraCaixa: true }, credito: { participacao: 0.5, taxa: 0, prazo: 1, geraCaixa: true } } };
  const rel = await imp(A, [{ FILIAL: '1', 'DATA VENDA': D(2026, 3, 2), VALOR: 1000.01 }, { FILIAL: '2', 'DATA VENDA': D(2026, 3, 2), VALOR: 999.99 }, { FILIAL: '1', 'DATA VENDA': D(2026, 4, 2), VALOR: 100 }]);
  const h = Object.fromEntries(A.state.salesHistory.map(r => [r.date, r]));
  chk('A21 · importar com meios cadastrados no mês: R$ 2.000,00 do dia 02/03 viram PIX 800,00 / Débito 200,00 / Crédito 1.000,00; abril (sem cadastro) herda a composição de março', h['2026-03-02'].values.pix === 800 && h['2026-03-02'].values.debito === 200 && h['2026-03-02'].values.credito === 1000 && h['2026-04-02'].values.pix === 40 && h['2026-04-02'].values.credito === 50, h);
  chk('A22 · a carga informa a(s) origem(ns) da composição por contagem de dias', rel.campos.some(([k, v]) => /Distribuição/.test(k) && /parâmetros do mês \(1 dias\)/.test(v) && /último mês com composição/.test(v)), rel.campos);
}
{ /* mesclar × substituir */
  const A = montar();
  A.state.salesHistory = [{ date: '2026-01-05', values: { pix: 10 }, vendaRede: 77 }, { date: '2026-01-06', values: { pix: 5 } }, { date: '2026-01-07', values: {}, vendaRede: 50 }];
  await imp(A, [{ 'DATA VENDA': D(2026, 1, 5), VALOR: 200 }]);
  const h = Object.fromEntries(A.state.salesHistory.map(r => [r.date, r]));
  chk('A23 · mesclar: a data do arquivo vale (vendaRede 200, não a antiga 77), as demais datas ficam (06 com meios, 07 só com venda da rede)', h['2026-01-05'].vendaRede === 200 && c100(soma(h['2026-01-05'].values)) === 20000 && h['2026-01-06'].values.pix === 5 && h['2026-01-07'].vendaRede === 50, h);
  const B = montar(); B.state._salesImportMode = 'replace';
  B.state.salesHistory = [{ date: '2026-01-05', values: { pix: 10 }, vendaRede: 77 }, { date: '2026-01-06', values: { pix: 5 } }, { date: '2026-01-07', values: {}, vendaRede: 50 }];
  await imp(B, [{ 'DATA VENDA': D(2026, 1, 5), VALOR: 200 }]);
  const g = Object.fromEntries(B.state.salesHistory.map(r => [r.date, r]));
  chk('A24 · substituir tudo: o histórico por meio antigo sai (06 some), a venda da rede antiga de OUTRAS datas sobrevive (07) como na v15.6, e a data do arquivo vale o novo valor', !g['2026-01-06'] && g['2026-01-07'].vendaRede === 50 && g['2026-01-05'].vendaRede === 200, g);
}

/* ================= B · PROJEÇÃO 2027 ================= */
console.log('\n=== B · projeção automática 2027 ===');
{
  const A = montar(), V = A.VEND157;
  // 2026: jan e fev com todos os dias; fev tem curva diferente de jan (sábados fortes)
  const rows = []; for (let m = 1; m <= 2; m++) for (let d = 1; d <= new Date(2026, m, 0).getDate(); d++) { const dt = D(2026, m, d), dow = dt.getDay(); rows.push({ FILIAL: '1', 'DATA VENDA': dt, VALOR: 1000 + (m === 1 ? dow * 10 : (dow === 6 ? 5000 : 0)) }); rows.push({ FILIAL: '2', 'DATA VENDA': dt, VALOR: 500 }); }
  A.state.monthMeta['2026-12'] = { metaComercial: 84460000, redutorPct: 0 };
  const rel = await imp(A, rows);
  const jan = A.VEND157.realizadoMes('2026-01'), fev = A.VEND157.realizadoMes('2026-02');
  chk('B1 · realizado por mês = soma exata dos dias (jan 31 dias, fev 28)', jan.dias === 31 && fev.dias === 28 && c100(jan.total) === rows.filter(r => r['DATA VENDA'].getMonth() === 0).reduce((a, r) => a + c100(r.VALOR), 0), { jan, fev });
  const mm = A.state.monthMeta;
  chk('B2 · 2027-01 e 2027-02: meta comercial = realizado do mês equivalente de 2026 (sem crescimento no PE) — preparada na própria importação', c100(mm['2027-01'].metaComercial) === c100(jan.total) && c100(mm['2027-02'].metaComercial) === c100(fev.total) && mm['2027-01'].auto157.meta === true, [mm['2027-01'], jan.total]);
  chk('B3 · mês de 2027 SEM equivalente em 2026 e sem meta (mar a nov/27): meta fica vazia (nada é inventado)', !(Number(mm['2027-05']?.metaComercial) > 0));
  chk('B4 · dez/2027 = meta orçada de dez/2026 (R$ 84.460.000,00) × (1 + crescimento 0)', c100(mm['2027-12'].metaComercial) === 8446000000 && /meta de Dez\/2026/.test(mm['2027-12'].auto157.metaFonte), mm['2027-12']);
  const w1 = A.state.weightsByMonth['2027-01'], w2 = A.state.weightsByMonth['2027-02'], s1 = soma(w1);
  chk('B5 · pesos de 2027-01: 31 dias, fecham exatamente 100,000000% (soma = 1 ± 5e-7) e 2027-02 tem 28 dias', Object.keys(w1).length === 31 && Math.abs(s1 - 1) < 5e-7 && Object.keys(w2).length === 28 && Math.abs(soma(w2) - 1) < 5e-7, [s1, Object.keys(w1).length]);
  // gabarito independente: curva semanal do mês equivalente
  const gab = mk => { const sm = Array(7).fill(0), n = Array(7).fill(0); rows.filter(r => r['DATA VENDA'].getMonth() + 1 === mk).forEach(r => { }); const porDia = {}; rows.filter(r => r['DATA VENDA'].getMonth() + 1 === mk).forEach(r => { const k = r['DATA VENDA'].getDate(); porDia[k] = (porDia[k] || 0) + c100(r.VALOR); }); Object.entries(porDia).forEach(([d, c]) => { const w = D(2026, mk, +d).getDay(); sm[w] += c; n[w]++; }); const med = sm.map((x, i) => x / n[i]), t = med.reduce((a, x) => a + x, 0); return med.map(x => x / t); };
  const gj = gab(1), gf = gab(2);
  let ok1 = true, ok2 = true; { const bruto = []; for (let d = 1; d <= 31; d++) bruto.push(gj[D(2027, 1, d).getDay()]); const S = bruto.reduce((a, x) => a + x, 0); bruto.forEach((x, i) => { if (Math.abs(w1[i + 1] - x / S) > 3e-5) ok1 = false; }); }
  { const bruto = []; for (let d = 1; d <= 28; d++) bruto.push(gf[D(2027, 2, d).getDay()]); const S = bruto.reduce((a, x) => a + x, 0); bruto.forEach((x, i) => { if (Math.abs(w2[i + 1] - x / S) > 3e-5) ok2 = false; }); }
  chk('B6 · os pesos herdam a curva por dia da semana do MÊS EQUIVALENTE de 2026 (jan e fev têm curvas diferentes), conferido contra um cálculo independente', ok1 && ok2 && A.state.monthMeta['2027-02'].auto157.pesosBase === 'Fev/2026', [ok1, ok2, A.state.monthMeta['2027-02'].auto157]);
  const w5 = A.state.weightsByMonth['2027-05'];
  chk('B7 · mês de 2027 sem equivalente em 2026 (mai): usa a curva geral da rede (todos os dias importados), também fechando 100%', Object.keys(w5).length === 31 && Math.abs(soma(w5) - 1) < 5e-7 && A.state.monthMeta['2027-05'].auto157.pesosBase === 'curva geral da rede', A.state.monthMeta['2027-05']);
  chk('B8 · meios de pagamento 2027: participações fecham 100% (composição herdada: sem cadastro = Dinheiro 100%), tomando o mesmo mês do ano anterior quando existe', Object.keys(A.state.monthParams).filter(k => k.startsWith('2027-')).length === 12 && Object.values(A.state.monthParams).every(p => Math.abs(soma(Object.fromEntries(Object.entries(p.methods).map(([k, v]) => [k, v.participacao]))) - 1) < 1e-9) && A.state.monthParams['2026-12'] !== undefined, Object.keys(A.state.monthParams));
  chk('B9 · a carga informa "Projeção 2027 preparada: N mês(es)"', rel.campos.some(([k, v]) => /Projeção 2027/.test(k) && /^1[0-3] mês/.test(v)), rel.campos);
  // idempotência
  const snap = JSON.stringify([A.state.weightsByMonth, A.state.monthMeta, A.state.monthParams]);
  chk('B10 · idempotente: preparar de novo não muda nada (mudou = 0)', V.prepararTodos() === 0 && JSON.stringify([A.state.weightsByMonth, A.state.monthMeta, A.state.monthParams]) === snap);
  // crescimento do PE
  A.ctx.window.__embed = true; A.ctx.window.parent = { PainelFCX: { crescimento157() { return 10; } } };
  const mudou = V.prepararTodos();
  chk('B11 · % Crescimento do PE (10%): a meta AUTOMÁTICA de 2027 é refeita = base 2026 × 1,10 (arredondada a centavos), pesos intactos', mudou >= 2 && c100(A.state.monthMeta['2027-01'].metaComercial) === Math.round(c100(jan.total) * 1.1) && A.state.monthMeta['2027-01'].auto157.crescPct === 10 && /Jan\/2026/.test(A.state.monthMeta['2027-01'].auto157.metaFonte) && JSON.stringify(A.state.weightsByMonth['2027-01']) === JSON.stringify(w1), A.state.monthMeta['2027-01']);
  // edição manual
  A.updateMonthMeta('2027-02', 'metaComercial', '123456.78'); A.updateWeightDay('2027-01', 5, '9.99');
  chk('B12 · edição manual: digitar a meta de fev/27 e um peso de jan/27 tira o "automático" desses campos (marcadores falsos)', A.state.monthMeta['2027-02'].auto157.meta === false && A.state.monthMeta['2027-01'].auto157.pesos === false && A.state.monthMeta['2027-01'].auto157.meta === true);
  A.ctx.window.parent = { PainelFCX: { crescimento157() { return 20; } } };
  V.prepararTodos();
  chk('B13 · depois de nova mudança de crescimento (20%) e nova importação, o que o usuário editou fica: meta de fev/27 = 123.456,78 e o peso do dia 5 de jan/27 = 9,99%; a meta automática de jan/27 acompanha (×1,20)', A.state.monthMeta['2027-02'].metaComercial === 123456.78 && A.state.weightsByMonth['2027-01'][5] === 0.0999 && c100(A.state.monthMeta['2027-01'].metaComercial) === Math.round(c100(jan.total) * 1.2));
  const antes = JSON.stringify(A.state.weightsByMonth['2027-01']);
  await imp(A, rows.slice(0, 4)); // reimporta
  chk('B14 · reimportar o arquivo também respeita o que foi editado à mão (peso de jan/27 e meta de fev/27 permanecem)', JSON.stringify(A.state.weightsByMonth['2027-01']) === antes && A.state.monthMeta['2027-02'].metaComercial === 123456.78);
  // meta manual já preenchida antes de importar nunca é sobrescrita
  const B = montar(); B.state.monthMeta['2027-01'] = { metaComercial: 5000, redutorPct: 0.1 };
  await imp(B, rows.slice(0, 62));
  chk('B15 · meta de 2027 já preenchida (5.000) e o redutor de caixa (10%) permanecem, sem marcador automático', B.state.monthMeta['2027-01'].metaComercial === 5000 && B.state.monthMeta['2027-01'].redutorPct === 0.1 && !B.state.monthMeta['2027-01'].auto157?.meta);
  // pesos já existentes (digitados/importados antes da v15.7) são preservados
  const C = montar(); C.state.weightsByMonth['2027-01'] = { 1: 0.5, 2: 0.5 };
  await imp(C, rows.slice(0, 62));
  chk('B16 · pesos já existentes em 2027-01 (sem marcador: digitados ou importados antes) são preservados; o mês seguinte ganha pesos automáticos', JSON.stringify(C.state.weightsByMonth['2027-01']) === '{"1":0.5,"2":0.5}' && Object.keys(C.state.weightsByMonth['2027-02']).length === 28);
}
{ /* mês parcial no fim do arquivo */
  const A = montar();
  const rows = []; for (let m = 1; m <= 3; m++) { const ate = m === 3 ? 15 : new Date(2026, m, 0).getDate(); for (let d = 1; d <= ate; d++) rows.push({ 'DATA VENDA': D(2026, m, d), VALOR: 1000 }); }
  await imp(A, rows);
  const mm = A.state.monthMeta['2027-03'], au = mm.auto157;
  chk('B17 · mês parcial no fim do arquivo (mar/26 só até o dia 15): a base de mar/27 é completada pela curva da semana — maior que o realizado parcial (15.000) e a origem diz isso', au.metaBase > 15000 && /completado pela curva da semana \(15 de 31 dias\)/.test(au.metaFonte), mm);
  chk('B18 · com vendas constantes (R$ 1.000 todo dia) o mês completo de mar/26 seria R$ 31.000: a base completada fica a ± 2% disso', Math.abs(au.metaBase - 31000) / 31000 < 0.02, au.metaBase);
}
{ /* ensureMonthParams: Dez/26 e 2027 nunca zerados; outros meses seguem como antes */
  const A = montar();
  A.state.salesHistory = [{ date: '2026-11-10', values: { pix: 30, debito: 20, credito: 50 } }];
  const p27 = A.ensureMonthParams('2027-02'), p25 = A.ensureMonthParams('2025-02');
  chk('B19 · ensureMonthParams: 2027-02 (sem fev/26 no histórico) herda a composição do último mês com dados (nov/26); um mês antigo qualquer (2025-02) segue como antes (tudo zero)', perto(p27.methods.pix.participacao, 0.3) && perto(p27.methods.credito.participacao, 0.5) && Object.values(p25.methods).every(m => m.participacao === 0), [p27.methods.pix, p25.methods.pix]);
  chk('B20 · o meio esposende_card (Credsystem) continua com participação 0 nos parâmetros criados (regra antiga)', p27.methods.esposende_card.participacao === 0);
}

/* ================= C · ARQUIVO REAL ================= */
console.log('\n=== C · arquivo real ===');
const FV = process.env.VENDAS_XLSX;
if (!FV || !fs.existsSync(FV)) console.log('pulou C (defina VENDAS_XLSX)'), PULOU.push('C');
else {
  let XLSX; try { XLSX = createRequire(import.meta.url)(process.env.XLSX_PATH || 'xlsx'); } catch { XLSX = null; }
  if (!XLSX) console.log('pulou C (pacote xlsx não encontrado: defina XLSX_PATH)'), PULOU.push('C');
  else {
    const wb = XLSX.read(fs.readFileSync(FV), { type: 'buffer', cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: null, raw: true }); // exatamente como o readWorkbookFile do FCX
    const arr = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
    /* gabarito independente por laço simples */
    const G = { dia: {}, total: 0, mes: {} };
    arr.slice(1).forEach(r => { if (!r[0] || !(r[2] instanceof Date)) return; const d = new Date(r[2].getTime() + 12 * 36e5).toISOString().slice(0, 10), c = Math.round(Number(r[3]) * 100); G.dia[d] = (G.dia[d] || 0) + c; G.total += c; G.mes[d.slice(0, 7)] = (G.mes[d.slice(0, 7)] || 0) + c; });
    const A = montar();
    A.state.monthMeta['2026-12'] = { metaComercial: 84460000, redutorPct: 0 };
    ['2026-01', '2026-02', '2026-03'].forEach((m, i) => { A.state.monthParams[m] = { methods: { pix: { participacao: 0.35, taxa: 0.0062, prazo: 1, geraCaixa: true }, debito: { participacao: 0.15, taxa: 0.0281, prazo: 1, geraCaixa: true }, credito: { participacao: 0.3, taxa: 0.0689, prazo: 1, geraCaixa: true }, dinheiro: { participacao: 0.2, taxa: 0, prazo: 1, geraCaixa: true } } }; });
    const t0 = Date.now(), rel = await imp(A, rows, 'VendasPorOperação.xlsx'), ms = Date.now() - t0;
    const h = A.state.salesHistory, porDia = Object.fromEntries(h.map(r => [r.date, r]));
    chk('C1 · 18.949 linhas lidas, 333 dias gravados, 0 inválidas', rel.lidas === 18949 && rel.processadas === 333 && rel.invalidas === 0 && h.length === 333, { lidas: rel.lidas, proc: rel.processadas, inv: rel.invalidas, dias: h.length });
    chk('C2 · total do arquivo R$ 334.730.076,06 (gabarito independente em centavos: ' + G.total + ')', G.total === 33473007606 && c100(rel.total) === G.total && c100(h.reduce((a, r) => a + c100(r.vendaRede) / 100, 0)) === G.total, { total: rel.total, G: G.total });
    chk('C3 · cada um dos 333 dias fecha AO CENTAVO: soma dos meios = soma das lojas do dia', Object.keys(G.dia).every(d => porDia[d] && c100(soma(porDia[d].values)) === G.dia[d] && c100(porDia[d].vendaRede) === G.dia[d]));
    const mesTot = {}; h.forEach(r => { const m = r.date.slice(0, 7); mesTot[m] = (mesTot[m] || 0) + c100(soma(r.values)); });
    chk('C4 · total de vendas por mês (Σ dos meios) = gabarito em todos os 11 meses (jan–nov/26)', Object.keys(G.mes).length === 11 && Object.keys(G.mes).every(m => mesTot[m] === G.mes[m]), { mesTot, G: G.mes });
    const d2 = porDia['2026-02-10'], tot2 = G.dia['2026-02-10'];
    chk('C5 · jan–mar/26 usam os meios cadastrados (PIX 35 / Débito 15 / Crédito 30 / Dinheiro 20, a < 1 centavo da proporção); abr–nov herdam o último mês com composição (mar)', Math.abs(d2.values.pix * 100 - tot2 * 0.35) < 1.0001 && Math.abs(d2.values.dinheiro * 100 - tot2 * 0.2) < 1.0001 && Math.abs(porDia['2026-08-12'].values.pix * 100 - G.dia['2026-08-12'] * 0.35) < 1.0001, [d2, rel.campos]);
    chk('C6 · lojas por dia ≈ 56,9 (18.949 ÷ 333) e a carga lista a origem da composição', rel.campos.some(([k, v]) => /Lojas por dia/.test(k) && v === (18949 / 333).toFixed(1).replace('.', ',')) && rel.campos.some(([k, v]) => /Distribuição/.test(k) && /parâmetros do mês \(\d+ dias\)/.test(v)), rel.campos);
    chk('C7 · resumo da carga: "18.949 linhas lidas · 333 dias gravados · R$ 334.730.076,06"', rel.resumo157.replace(/ /g, ' ') === '18.949 linhas lidas · 333 dias gravados · R$ 334.730.076,06', rel.resumo157);
    /* 2027 */
    const mm = A.state.monthMeta;
    chk('C8 · 2027: meta de jan a nov = realizado do mês equivalente de 2026 (centavos exatos) e dez/27 = meta orçada de dez/26 (R$ 84.460.000,00)', ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11'].every(m => c100(mm['2027-' + m].metaComercial) === G.mes['2026-' + m]) && c100(mm['2027-12'].metaComercial) === 8446000000, Object.fromEntries(Object.entries(mm).filter(([k]) => k.startsWith('2027')).map(([k, v]) => [k, v.metaComercial])));
    chk('C9 · 2027: Σ das metas jan–nov = R$ 334.730.076,06 + dez R$ 84.460.000,00 = R$ 419.190.076,06 (fechamento projetado)', Object.keys(mm).filter(k => k.startsWith('2027')).reduce((a, k) => a + c100(mm[k].metaComercial), 0) === 41919007606);
    const meses27 = Object.keys(A.state.weightsByMonth).filter(k => k.startsWith('2027')).sort();
    chk('C10 · 2027: 12 meses com pesos por dia (31/28/31/30…), cada um fechando 100%, vindos da curva do mês equivalente (dez/27 usa a curva geral: dez/26 não tem vendas)', meses27.length === 12 && meses27.every(m => Math.abs(soma(A.state.weightsByMonth[m]) - 1) < 5e-7 && Object.keys(A.state.weightsByMonth[m]).length === new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()) && A.state.monthMeta['2027-12'].auto157.pesosBase === 'curva geral da rede' && A.state.monthMeta['2027-06'].auto157.pesosBase === 'Jun/2026', A.state.monthMeta['2027-12']);
    chk('C11 · 2027: meios de pagamento criados em todos os 12 meses, participação total 100% (PIX 35 / Débito 15 / Crédito 30 / Dinheiro 20 herdados de 2026) — pronto para projetar entradas e créditos', Object.keys(A.state.monthParams).filter(k => k.startsWith('2027')).length === 12 && ['2027-01', '2027-07', '2027-12'].every(m => perto(A.state.monthParams[m].methods.pix.participacao, 0.35) && perto(A.state.monthParams[m].methods.debito.participacao, 0.15) && perto(A.state.monthParams[m].methods.credito.participacao, 0.3) && perto(A.state.monthParams[m].methods.dinheiro.participacao, 0.2)));
    chk('C12 · desempenho: importar as 18.949 linhas + distribuir + preparar 13 meses leva menos de 3 s', ms < 3000, ms + ' ms');
    // refazer importando de novo: idempotente
    const antes = JSON.stringify([A.state.salesHistory, A.state.weightsByMonth, A.state.monthMeta]);
    await imp(A, rows, 'VendasPorOperação.xlsx');
    chk('C13 · importar o MESMO arquivo de novo não duplica nem altera nada (histórico, pesos e metas idênticos)', JSON.stringify([A.state.salesHistory, A.state.weightsByMonth, A.state.monthMeta]) === antes && A.state.salesHistory.length === 333);
  }
}

console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)${PULOU.length ? ' · pulou: ' + PULOU.join(', ') : ''}`);
process.exit(FAIL.length ? 1 : 0);
