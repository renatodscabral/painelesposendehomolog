/* v15.6 · TESTE — MOTOR DO IMPORTADOR UNIFICADO DE VENDAS (Vendas156) e curva real por dia da semana.
   Código REAL fatiado de public/index.html (const Vendas156 … fim v15.6). Provas:
     A · linhas sintéticas: números (pt-BR/en/parênteses), datas (Date, série do Excel, texto), competência pelo nome do arquivo, detecção dos 3 formatos,
         agregação em centavos (sem deriva), linhas inválidas/negativas/zeradas/repetidas, TIPO LOJA conflitante, metas (célula vazia, repetida, coluna MÊS),
         curva por dia da semana e pesos diários que fecham 100,000000%, fechamento do ano e projeção do ano seguinte.
     B · arquivos REAIS (VENDAS_XLSX e METAS_XLSX; sem eles a seção é pulada e diz isso): os números do motor batem com os calculados de forma independente
         (pandas/openpyxl): R$ 334.730.076,06 · 69 lojas · 333 dias · tipos 36/26/7 · Meta Dez R$ 84.460.000,00 (67 lojas; 17, 52, 62 e 65 sem meta) ·
         fechamento R$ 419.190.076,06 · curva semanal.
   Uso:  [VENDAS_XLSX=/caminho/Vendas.xlsx METAS_XLSX=/caminho/Metas_12-26.xlsx XLSX_PATH=/caminho/node_modules/xlsx] node tests/teste-vendas-156.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(process.env.PAINEL_HTML || path.join(raiz, 'public/index.html'), 'utf8');
const OK = [], FAIL = [], PULOU = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const pula = (n, porque) => { PULOU.push(n); console.log('pulou ' + n + ' (' + porque + ')'); };
const corta = (src, ini, fim) => { const a = src.indexOf(ini), b = src.indexOf(fim, a + ini.length); if (a < 0 || b < 0) throw new Error('bloco não encontrado: ' + ini.slice(0, 60)); return src.slice(a, b + fim.length); };
const perto = (a, b, t = 0.005) => Math.abs(a - b) <= t;
const ctx = vm.createContext({ console, Date, Math, Number, String, Object, Array, Set, Map, JSON, isFinite, isNaN, RegExp, Error });
vm.runInContext(corta(html, 'const Vendas156 = {', '/* ---- fim v15.6 · motor do importador de vendas ---- */') + '\nthis.V = Vendas156;', ctx);
const V = ctx.V;

/* ================= A · SINTÉTICO ================= */
console.log('\n=== A · linhas sintéticas ===');
chk('A1 · num: pt-BR, en, R$, parênteses, negativo, vazio, texto', V.num('1.234,56') === 1234.56 && V.num('1,234.56') === 1234.56 && V.num('R$ 1.234,56') === 1234.56 && V.num('(10,50)') === -10.5 && V.num('-5') === -5 && V.num('7,5') === 7.5 && V.num(12.3) === 12.3 && V.num('') === null && V.num(null) === null && V.num('abc') === null && V.num('1.2.3') === null);
chk('A2 · cents/reais sem deriva: 0,1 + 0,2 = 0,30 e 19.947,98 → 1994798', V.cents(0.1) + V.cents(0.2) === 30 && V.reais(V.cents(0.1) + V.cents(0.2)) === 0.3 && V.cents(19947.98) === 1994798 && V.cents(-3.456) === -346);
chk('A3 · dataISO: Date (com deriva de segundos), série do Excel, texto ISO e DD/MM/AAAA; inválidas → null', V.dataISO(new Date(2026, 0, 2, 0, 0, 0)) === '2026-01-02' && V.dataISO(new Date(2026, 0, 1, 23, 59, 30)) === '2026-01-02' && V.dataISO(46024) === '2026-01-02' && V.dataISO('2026-03-05') === '2026-03-05' && V.dataISO('05/03/2026') === '2026-03-05' && V.dataISO('31/02/2026') === null && V.dataISO('xx') === null && V.dataISO(5) === null && V.dataISO(new Date('x')) === null);
chk('A4 · dow: 1 = domingo … 7 = sábado (2026-01-02 é sexta = 6; 2026-11-29 é domingo = 1)', V.dow('2026-01-02') === 6 && V.dow('2026-11-29') === 1 && V.dow('2027-01-02') === 7);
chk('A5 · competência pelo nome do arquivo', V.competenciaDoNome('Metas_12-26.xlsx') === '2026-12' && V.competenciaDoNome('metas 2026-11.xlsx') === '2026-11' && V.competenciaDoNome('Meta 03/2027.csv') === '2027-03' && V.competenciaDoNome('metas dez-26.xlsx') === '2026-12' && V.competenciaDoNome('Metas_2026.xlsx') === null && V.competenciaDoNome('relatorio.xlsx') === null && V.competenciaDoNome('x_13-26.xlsx') === null, ['Metas_12-26.xlsx', V.competenciaDoNome('Metas_12-26.xlsx'), V.competenciaDoNome('Metas_2026.xlsx')]);
chk('A6 · lojaDe: "005 - CAMARAGIBE" → 5; "62-  ES - SPORTS" → 62; "0912" → 912; "TOTAL" → null', JSON.stringify(V.lojaDe('005 - CAMARAGIBE        ')) === '{"cod":"5","nome":"CAMARAGIBE"}' && V.lojaDe('62-  ES - SPORTS TACARUNA').cod === '62' && V.lojaDe('62-  ES - SPORTS TACARUNA').nome === 'ES - SPORTS TACARUNA' && V.lojaDe('0912').cod === '912' && V.lojaDe('TOTAL') === null && V.lojaDe('') === null);
chk('A7 · tipoDe: RUA, SHOPPING (SHOP, Shopping Center), HIPERMERCADO (HIPER); desconhecido → vazio', V.tipoDe('RUA') === 'RUA' && V.tipoDe(' shopping ') === 'SHOPPING' && V.tipoDe('SHOP') === 'SHOPPING' && V.tipoDe('Hipermercado') === 'HIPERMERCADO' && V.tipoDe('HIPER') === 'HIPERMERCADO' && V.tipoDe('QUIOSQUE') === '' && V.tipoDe(null) === '');

const CAB_D = ['FILIAL', 'TIPO LOJA', 'DATA VENDA', 'VALOR', 'dia'];
const dd = (d, m = 1) => new Date(2026, m - 1, d);
const linhasD = [
  ['Relatório de vendas', null, null, null, null],           // título antes do cabeçalho
  CAB_D,
  ['005 - CAMARAGIBE', 'RUA', dd(2), 100.10, 6],
  ['005 - CAMARAGIBE', 'RUA', dd(3), 200.20, 7],
  ['006 - ABREU E LIMA ', 'SHOPPING', dd(2), '1.000,00', 6],
  ['006 - ABREU E LIMA ', 'SHOPPING', dd(2), 50, 6],       // repetida (loja+data): somada
  ['006 - ABREU E LIMA ', 'SHOPPING', dd(3, 2), -30, 7],   // negativa
  ['007 - CASA AMARELA', 'RUA', dd(2), 0, 6],               // zero
  ['007 - CASA AMARELA', 'HIPERMERCADO', dd(4), 10.05, 1], // tipo diferente: vale o mais frequente
  ['007 - CASA AMARELA', 'RUA', dd(5), 10.05, 2],
  ['007 - CASA AMARELA', 'RUA', dd(6), 10.05, 3],
  ['SEM CODIGO', 'RUA', dd(2), 5, 6],                       // loja inválida
  ['008 - X', 'RUA', 'data ruim', 5, 6],                    // data inválida
  ['008 - X', 'RUA', dd(2), 'abc', 6],                      // valor inválido
  [null, null, null, null, null],                           // vazia
];
const det = V.detectar(linhasD);
chk('A8 · detectar: diário (cabeçalho na linha 2, tipo e colunas)', det && det.tipo === 'diario' && det.iCab === 1 && det.col.loja === 0 && det.col.tipo === 1 && det.col.data === 2 && det.col.valor === 3 && det.col.dia === 4, det);
const D = V.lerDiario(linhasD);
chk('A9 · diário: lojas, linhas lidas/processadas/inválidas/vazias', D.lojas.length === 3 && D.lidas === 12 && D.processadas === 9 && D.contagens.invalidas === 3 && D.contagens.vazias === 1, { l: D.lojas.length, lidas: D.lidas, proc: D.processadas, c: D.contagens });
const L5 = D.lojas.find(l => l.cod === '5'), L6 = D.lojas.find(l => l.cod === '6'), L7 = D.lojas.find(l => l.cod === '7');
chk('A10 · soma por loja × mês em centavos: loja 5 jan = 300,30 · loja 6 jan = 1.050,00 (repetida somada) e fev = −30,00 (negativa mantida)', L5.meses['2026-01'] === 300.3 && L6.meses['2026-01'] === 1050 && L6.meses['2026-02'] === -30 && L5.total === 300.3 && L6.total === 1020, { L5, L6 });
chk('A11 · TIPO LOJA: o mais frequente vale (loja 7: RUA 3× × HIPERMERCADO 1×) e o conflito é avisado', L7.tipo === 'RUA' && D.contagens.tipoConflito === 1 && D.criticas.some(c => /loja 7: mais de um TIPO LOJA/.test(c.msg)), D.criticas.map(c => c.msg));
chk('A12 · críticas com número da linha: negativa, zerada, repetida, loja sem código, data inválida, valor inválido', ['negativa', 'zerada', 'repetida', 'sem código', 'data inválida', 'valor inválido'].every(t => D.criticas.some(c => c.msg.includes(t))) && D.criticas.find(c => /negativa/.test(c.msg)).linha === 7 && D.contagens.negativas === 1 && D.contagens.zeros === 1 && D.contagens.repetidas === 1, D.criticas.slice(0, 8));
chk('A13 · rede por dia soma as lojas do dia; total geral = soma exata (R$ 1.370,60 − 30 …)', D.rede['2026-01-02'] === 1150.1 && D.rede['2026-01-03'] === 200.2 && D.rede['2026-02-03'] === -30 && D.total === V.reais(Object.values(D.rede).reduce((a, x) => a + V.cents(x), 0)) && D.de === '2026-01-02' && D.ate === '2026-02-03' && D.dias === 6, { rede: D.rede, total: D.total });
chk('A14 · totais por mês conferem com as lojas', D.mesesTotais['2026-01'] === 1.0 * (300.3 + 1050 + 10.05 * 3) && perto(D.mesesTotais['2026-02'], -30), D.mesesTotais);

const linhasM = [['Empresa', 'META'], ['05 - CAMARAGIBE', 2430000], ['06 - ABREU E LIMA', '1.280.000,00'], ['17 - MIX MATEUS BOA VIAGEM', null], ['62-  ES - SPORTS TACARUNA', ''], ['TOTAL', 99], ['07 - CASA AMARELA', -5], ['05 - CAMARAGIBE', 2500000]];
chk('A15 · detectar: metas (Empresa + META)', V.detectar(linhasM)?.tipo === 'meta');
const M = V.lerMetas(linhasM, { nomeArquivo: 'Metas_12-26.xlsx' });
chk('A16 · metas: competência 2026-12 pelo nome; célula vazia = sem meta (listada); TOTAL ignorado; negativa inválida; repetida vale a última', M.competencia === '2026-12' && M.itens.length === 2 && M.itens.find(i => i.cod === '5').meta === 2500000 && M.itens.find(i => i.cod === '6').meta === 1280000 && M.vazios.map(v => v.cod).join() === '17,62' && M.contagens.invalidas === 1 && M.contagens.repetidas === 1 && M.total === 3780000, { M: M.itens, v: M.vazios, c: M.contagens });
const M2 = V.lerMetas(linhasM, { competencia: '2027-01', nomeArquivo: 'x.xlsx' });
chk('A17 · metas: a competência escolhida na tela vale quando o nome não a traz (e vence o nome do arquivo)', M2.competencia === '2027-01' && M2.porMes['2027-01'].itens.length === 2 && V.lerMetas(linhasM, { competencia: '2027-02', nomeArquivo: 'Metas_12-26.xlsx' }).competencia === '2027-02');
const M3 = V.lerMetas(linhasM, { nomeArquivo: 'sem-data.xlsx' });
chk('A18 · metas sem competência (nem nome, nem coluna MÊS): nada é gravado e cada linha vira erro', M3.itens.length === 0 && M3.contagens.semMes === 6 && M3.competencia === null, M3.contagens);
const linhasM4 = [['Loja', 'MÊS', 'REALIZADO', 'META'], ['05 - CAMARAGIBE', '2026-11', 1800000, 2000000], ['05 - CAMARAGIBE', '12/2026', null, 2430000], ['06 - ABREU E LIMA', new Date(2026, 11, 1), 900000, '1.280.000,00']];
const M4 = V.lerMetas(linhasM4, { nomeArquivo: 'x.xlsx' });
chk('A19 · formato MÊS/REALIZADO/META: várias competências na mesma planilha, realizado lido junto', M4.meses.join() === '2026-11,2026-12' && M4.porMes['2026-12'].itens.length === 2 && M4.porMes['2026-12'].total === 3710000 && M4.realizados['2026-11']['5'].valor === 1800000 && M4.realizados['2026-12']['6'].valor === 900000 && M4.competencia === null, { m: M4.meses, r: M4.realizados });
chk('A20 · mensal (Código da Loja + Faturamento Realizado) é reconhecido para seguir no fluxo antigo', V.detectar([['Código da Loja', 'Faturamento Realizado'], ['05', 10]])?.tipo === 'mensal' && V.detectar([['a', 'b'], [1, 2]]) === null);

/* curva semanal */
const rede = {}; let somaCt = 0;
// 4 semanas completas de jan/2026 (05→01/02): domingo 100, seg 200, ter 300, qua 400, qui 500, sex 600, sáb 700 + um feriado zerado (não conta)
for (let d = 4; d <= 31; d++) { const iso = `2026-01-${String(d).padStart(2, '0')}`, w = V.dow(iso); rede[iso] = w * 100; }
rede['2026-01-01'] = 0;
const C = V.curvaSemanal(rede);
const somaPesos = C.pesos.reduce((a, x) => a + x, 0);
chk('A21 · curva semanal: média por dia da semana (dias com venda > 0) ÷ soma das 7 médias; soma = 1', Math.abs(somaPesos - 1) < 1e-12 && perto(C.pesos[0], 100 / 2800, 1e-12) && perto(C.pesos[6], 700 / 2800, 1e-12) && C.medias.join() === '100,200,300,400,500,600,700' && C.dias.join() === '4,4,4,4,4,4,4' && C.base.dias === 28 && C.base.de === '2026-01-04', C);
chk('A22 · curva ignora dia sem venda (feriado zerado) e devolve null sem nenhuma venda', V.curvaSemanal({ '2026-01-01': 0 }) === null && V.curvaSemanal({}) === null);
let todosOk = true, msg = '';
for (const mk of V.meses('2026-12', '2027-12')) {
  const P = V.pesosDoMes(mk, C), n = V.diasNoMes(mk), s = Object.values(P).reduce((a, x) => a + x, 0), ks = Object.keys(P).length;
  if (ks !== n || Math.abs(s - 1) > 1e-9) { todosOk = false; msg += `${mk}: ${ks} dias soma ${s}; `; }
}
chk('A23 · pesos diários de Dez/2026 a Dez/2027 (13 meses): um por dia, soma 100,000000% exata', todosOk && V.meses('2026-12', '2027-12').length === 13, msg);
const P2701 = V.pesosDoMes('2027-01', C);
chk('A24 · peso de um sábado = 7× o de um domingo (curva 100…700) e pesos seguem a curva dia a dia (2027-01-02 é sábado)', V.dow('2027-01-02') === 7 && perto(P2701[2] / P2701[3], 7, 0.01) && V.dow('2027-01-03') === 1, { s: P2701[2], d: P2701[3] });
chk('A25 · meses(): intervalo inclusivo e virada de ano', V.meses('2026-11', '2027-02').join() === '2026-11,2026-12,2027-01,2027-02' && V.meses('2026-05', '2026-05').join() === '2026-05');

/* fechamento e projeção */
const hist = { '2026-01': { valor: 100 }, '2026-02': { valor: 200.5 }, '2026-03': 0, '2026-05': { valor: 300 } };
const ma = V.mesesAno(hist, { '12': 1000, '03': 50 }, 2026), fl = V.fechamentoLoja(ma);
chk('A26 · mesesAno: realizado vence a meta; mês sem nada fica vazio; meta só entra onde não há realizado', ma[0].fonte === 'realizado' && ma[2].fonte === 'meta' && ma[2].v === 50 && ma[3].fonte === null && ma[11].fonte === 'meta' && ma[11].v === 1000 && fl.real === 600.5 && fl.meta === 1050 && fl.total === 1650.5 && fl.nReal === 3 && fl.nMeta === 2, { fl });
const pj = V.projetar(ma, 10);
chk('A27 · projetar +10%: mesmo mês × 1,10; mês sem dado usa a média dos meses com dado × 1,10 (marcado proj156-media)', pj[0].v === 110 && pj[0].fonte === 'proj156' && pj[1].v === 220.55 && perto(pj[3].v, (100 + 200.5 + 50 + 300 + 1000) / 5 * 1.1) && pj[3].fonte === 'proj156-media' && V.projetar(V.mesesAno({}, {}, 2026), 10).every(x => x.v === null), pj.map(x => x.v));
chk('A28 · projetar com crescimento vazio/0 mantém o fechamento (×1,00) e com negativo reduz', V.projetar(ma, '')[0].v === 100 && V.projetar(ma, 0)[1].v === 200.5 && V.projetar(ma, -10)[0].v === 90);
const casa = (c, l) => V.casar(c, l, v => { const m = String(v ?? '').match(/\d+/); if (!m) return ''; const n = Number(m[0]); return n ? String(n).padStart(2, '0') : ''; });
chk('A29 · casar com o cadastro por código oficial de 2 dígitos ("5" = "05" = "005"); sem cadastro → null', casa('5', [{ id: 'loja-005', codigo: '05' }]).id === 'loja-005' && casa('005', [{ id: 'loja-005', codigo: '05' }]) && casa('25', [{ id: 'loja-005', codigo: '05' }]) === null);

/* carga embutida (mesmo formato) */
const K = { lojas: [{ c: '05', n: 'CAMARAGIBE', t: 'RUA', m: [100, 0, 250] }], rede: [['2026-01-02', 100], ['2026-03-04', 250]], metas: { mes: '2026-12', itens: [['05', 'CAMARAGIBE', 243000000]], vazios: ['17'] }, fonte: { linhas: 2 } };
const R = V.desdeCarga(K);
chk('A30 · desdeCarga: mesmas estruturas da leitura (meses sem valor omitidos, centavos → reais, metas e vazios)', R.diario.lojas[0].meses['2026-01'] === 1 && R.diario.lojas[0].meses['2026-03'] === 2.5 && !('2026-02' in R.diario.lojas[0].meses) && R.diario.rede['2026-03-04'] === 2.5 && R.diario.total === 3.5 && R.metas.competencia === '2026-12' && R.metas.itens[0].meta === 2430000 && R.metas.vazios[0].cod === '17' && R.diario.de === '2026-01-02' && R.diario.ate === '2026-03-04', R);

/* ================= B · ARQUIVOS REAIS ================= */
console.log('\n=== B · arquivos reais ===');
let XLSX = null; try { XLSX = createRequire(import.meta.url)(process.env.XLSX_PATH || 'xlsx'); } catch { XLSX = null; }
const FV = process.env.VENDAS_XLSX, FM = process.env.METAS_XLSX;
if (!XLSX || !FV || !FM || !fs.existsSync(FV) || !fs.existsSync(FM)) pula('B · arquivos reais', 'defina VENDAS_XLSX, METAS_XLSX e XLSX_PATH');
else {
  const le = f => { const wb = XLSX.read(fs.readFileSync(f), { type: 'buffer', cellDates: true }); return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null, raw: true }); };
  const t0 = Date.now(), rv = le(FV), t1 = Date.now(), RD = V.lerDiario(rv), t2 = Date.now();
  console.log(`   leitura do xlsx ${t1 - t0} ms · motor ${t2 - t1} ms · ${rv.length} linhas`);
  chk('B1 · 18.949 linhas lidas, 0 inválidas, 69 lojas, 333 dias (02/01 a 30/11/2026)', RD.lidas === 18949 && RD.processadas === 18949 && RD.contagens.invalidas === 0 && RD.lojas.length === 69 && RD.dias === 333 && RD.de === '2026-01-02' && RD.ate === '2026-11-30', { l: RD.lidas, p: RD.processadas, c: RD.contagens, lojas: RD.lojas.length, dias: RD.dias, de: RD.de, ate: RD.ate });
  chk('B2 · total do arquivo = R$ 334.730.076,06 (independente do pandas) e total da rede por dia fecha com o das lojas', perto(RD.total, 334730076.06, 0.001) && perto(Object.values(RD.rede).reduce((a, x) => a + x, 0), 334730076.06, 0.01) && perto(RD.lojas.reduce((a, l) => a + l.total, 0), 334730076.06, 0.01), RD.total);
  const ORA = { '2026-01': 27283296.14, '2026-02': 22540798.06, '2026-03': 24152777.00, '2026-04': 24690410.67, '2026-05': 35465605.65, '2026-06': 36189718.04, '2026-07': 29127720.38, '2026-08': 34351764.65, '2026-09': 29698355.23, '2026-10': 32381010.98, '2026-11': 38848619.26 };
  chk('B3 · total de cada mês (jan…nov) bate com o pandas ao centavo', Object.entries(ORA).every(([mk, v]) => perto(RD.mesesTotais[mk], v, 0.001)), RD.mesesTotais);
  const tc = {}; RD.lojas.forEach(l => { tc[l.tipo] = (tc[l.tipo] || 0) + 1; });
  chk('B4 · TIPO LOJA: 36 RUA · 26 SHOPPING · 7 HIPERMERCADO e nenhuma loja com tipos conflitantes', tc.RUA === 36 && tc.SHOPPING === 26 && tc.HIPERMERCADO === 7 && RD.contagens.tipoConflito === 0, tc);
  chk('B5 · 2 vendas negativas e 2 zeradas (loja 34, 44 e 64 ×2) aceitas e avisadas; nenhuma linha repetida', RD.contagens.negativas === 2 && RD.contagens.zeros === 2 && RD.contagens.repetidas === 0 && RD.criticas.filter(c => c.nivel === 'aviso').length === 4, RD.criticas);
  chk('B6 · loja 05 CAMARAGIBE = RUA, 11 meses; código 91–96 e 72–83 mantidos como no arquivo', (() => { const l = RD.lojas.find(x => x.cod === '5'); return l && l.tipo === 'RUA' && l.nome === 'CAMARAGIBE' && Object.keys(l.meses).length === 11; })() && ['91', '92', '93', '94', '95', '96', '72', '74', '75', '77', '78', '80', '82', '83'].every(c => RD.lojas.some(x => x.cod === c)));
  const RM = V.lerMetas(le(FM), { nomeArquivo: 'Metas_12-26.xlsx' });
  chk('B7 · Metas_12-26: competência 2026-12 (pelo nome), 67 lojas com meta = R$ 84.460.000,00; 17, 52, 62 e 65 sem meta', RM.competencia === '2026-12' && RM.itens.length === 67 && RM.total === 84460000 && RM.vazios.map(v => v.cod).join() === '17,52,62,65' && RM.contagens.invalidas === 0, { c: RM.competencia, n: RM.itens.length, t: RM.total, v: RM.vazios.map(v => v.cod) });
  const fech = RD.total + RM.total;
  chk('B8 · fechamento projetado 2026 = realizado jan–nov + meta dez = R$ 419.190.076,06', perto(fech, 419190076.06, 0.001), fech);
  const CU = V.curvaSemanal(RD.rede), OR = [0.094117, 0.123977, 0.124193, 0.128844, 0.138373, 0.15904, 0.231456];
  chk('B9 · curva por dia da semana (1 = domingo … 7 = sábado) igual à calculada no pandas (6 casas) e soma 1', CU.pesos.every((p, i) => Math.abs(p - OR[i]) < 1.5e-6) && Math.abs(CU.pesos.reduce((a, x) => a + x, 0) - 1) < 1e-12 && CU.dias.join() === '48,48,47,47,47,48,48' && CU.base.dias === 333, { p: CU.pesos.map(x => +x.toFixed(6)), d: CU.dias });
  /* a carga embutida no painel é a MESMA coisa que a leitura dos arquivos */
  const bloco = html.indexOf('const VENDAS156_CARGA = ');
  if (bloco < 0) pula('B10 · carga embutida × leitura dos arquivos', 'VENDAS156_CARGA ainda não existe no painel');
  else {
    const j = html.slice(bloco + 'const VENDAS156_CARGA = '.length, html.indexOf(';\n', bloco)), K2 = JSON.parse(j), R2 = V.desdeCarga(K2);
    const mesmoDiario = R2.diario.lojas.length === RD.lojas.length && RD.lojas.every(l => { const o = R2.diario.lojas.find(x => x.cod === l.cod); return o && o.tipo === l.tipo && o.nome === l.nome && Object.keys(l.meses).every(mk => perto(o.meses[mk], l.meses[mk], 0.001)) && Object.keys(o.meses).length === Object.keys(l.meses).length; });
    chk('B10 · carga embutida × leitura dos arquivos: mesmas 69 lojas, tipos, nomes e totais mensais', mesmoDiario && perto(R2.diario.total, RD.total, 0.001));
    chk('B11 · carga embutida × leitura dos arquivos: rede por dia (333) idêntica e metas de dezembro idênticas', Object.keys(RD.rede).length === Object.keys(R2.diario.rede).length && Object.keys(RD.rede).every(d => perto(RD.rede[d], R2.diario.rede[d], 0.001)) && R2.metas.itens.length === 67 && R2.metas.total === 84460000 && RM.itens.every(i => R2.metas.itens.find(x => x.cod === i.cod)?.meta === i.meta));
  }
}

/* ================= C · PARIDADE: curva e pesos do FCX (VEND156, fcx.html) × motor do painel (Vendas156) ================= */
console.log('\n=== C · paridade FCX × painel ===');
{
  const fcxHtml = fs.readFileSync(process.env.FCX_HTML || path.join(raiz, 'public/fcx.html'), 'utf8');
  const cf = vm.createContext({ console, Date, Math, Number, String, Object, Array, Set, Map, JSON, isFinite, isNaN });
  vm.runInContext('var state = { salesHistory: [], weightsByMonth: {} }; const pad = n => String(n).padStart(2, "0");\n' + corta(fcxHtml, 'const VEND156 = {', '\n};') + '\nthis.F = VEND156; this.S = state;', cf);
  const F = cf.F, S = cf.S;
  /* rede por dia sintética (180 dias, valores quebrados) */
  const rede = {}; for (let i = 0; i < 180; i++) { const d = new Date(Date.UTC(2026, 0, 2 + i)).toISOString().slice(0, 10); rede[d] = Math.round((400000 + ((i * 7919) % 650000) + (V.dow(d) === 7 ? 700000 : 0) + (i % 13) * 0.37) * 100) / 100; }
  S.salesHistory = Object.entries(rede).map(([date, vendaRede]) => ({ date, vendaRede }));
  const cP = V.curvaSemanal(rede), cF = F.curva();
  chk('C1 · curva por dia da semana: FCX e painel dão os mesmos 7 pesos (diferença < 1e-12) e os mesmos dias na base', cP && cF && cP.pesos.every((p, i) => Math.abs(p - cF.pesos[i]) < 1e-12) && cP.dias.join() === cF.dias.join(), { cP: cP && cP.pesos, cF: cF && cF.pesos });
  const meses = V.meses('2026-12', '2027-12'); let dif = [];
  meses.forEach(mk => { const a = V.pesosDoMes(mk, cP), b = F.pesosDoMes(mk, cF); if (Object.keys(a).length !== Object.keys(b).length || Object.keys(a).some(d => Math.abs(a[d] - b[d]) > 1e-12)) dif.push(mk); });
  chk('C2 · pesos diários de Dez/26 a Dez/27: FCX e painel idênticos dia a dia (13 meses) e cada mês soma 1', dif.length === 0 && meses.every(mk => Math.abs(Object.values(F.pesosDoMes(mk, cF)).reduce((a, x) => a + x, 0) - 1) < 1e-9), dif);
  chk('C3 · FCX: mesesSugeridos começa no mês seguinte ao último dia importado e vai até dez do ano seguinte', (() => { const m = F.mesesSugeridos(cF); return m[0] === '2026-07' && m.at(-1) === '2027-12' && m.length === 18; })(), F.mesesSugeridos(cF));
  const r1 = F.gerarPesos(['2027-01', '2027-02'], false), r2 = F.gerarPesos(['2027-01', '2027-03'], false);
  chk('C4 · FCX: gerarPesos preserva o mês que já tem pesos e só gera os novos; com sobrescrever refaz', r1.gerados.join() === '2027-01,2027-02' && r2.preservados.join() === '2027-01' && r2.gerados.join() === '2027-03' && F.gerarPesos(['2027-01'], true).gerados.join() === '2027-01');
}
console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)${PULOU.length ? ` · ${PULOU.length} pulado(s)` : ''}`); process.exit(FAIL.length ? 1 : 0);
