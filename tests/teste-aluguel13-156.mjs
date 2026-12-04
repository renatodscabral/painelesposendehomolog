/* v15.6 · TESTE — 13º ALUGUEL DE LOJAS DE SHOPPING (Competência × Caixa).
   Código REAL fatiado de public/index.html (Ponto de Equilíbrio: ehShopping/_ocupBase/_ocupacaoMes/tag13; Motor de Aluguel: calcular) e de public/fcx.html (ORC154.gerar · Orçamento de Caixa 2027).
   Regras provadas:
     COMPETÊNCIA (PE/DRE): dezembro paga o aluguel em dobro (2× o aluguel-base) — só loja de SHOPPING, só o aluguel (condomínio, fundo e depósito não dobram); loja de rua e os outros meses não mudam.
     CAIXA (FCX · Orçamento de Caixa / Fluxo / PE financeiro): dezembro é normal e o 13º sai em JANEIRO do ano seguinte (dez/2026 → jan/2027); o 13º de dez/2027 só sai em jan/2028 (fora de 2027).
     Reajuste anual: o 13º de janeiro usa o aluguel-base de dezembro do ano anterior (com o reajuste que valia lá).
     Etiqueta "Inclui 13º Aluguel (Shopping)" nas linhas afetadas; contrato que começa depois de dez/2026 não gera 13º em jan/2027; tipo do cadastro vence o nome do centro de custo.
   Uso:  node tests/teste-aluguel13-156.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(process.env.PAINEL_HTML || path.join(raiz, 'public/index.html'), 'utf8');
const fcx = fs.readFileSync(process.env.FCX_HTML || path.join(raiz, 'public/fcx.html'), 'utf8');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const corta = (src, ini, fim) => { const a = src.indexOf(ini), b = src.indexOf(fim, a + ini.length); if (a < 0 || b < 0) throw new Error('bloco não encontrado: ' + ini.slice(0, 60)); return src.slice(a, b); };
const perto = (a, b, t = 0.005) => Math.abs(a - b) <= t;
const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/* ===================== A · Ponto de Equilíbrio (index.html) ===================== */
console.log('\n=== A · Ponto de Equilíbrio: Competência × Caixa ===');
const peCod = corta(html, '  /** Ocupação-base (sem 13º) da loja num (ano, mês)', '  docAno(ano) { return Repo.get(this.COL, String(ano)); },');
const tagCod = corta(html, '  /** etiqueta "Inclui 13º Aluguel (Shopping)"', '  /** Ocupação-base (sem 13º)');
const Fmt = { brl: n => 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) };
const mkPE = ({ ano, visao, a0 = 2026 }) => new Function('Fmt', 'Lojas', `return ({ ui: { ano: ${ano}, visaoAluguel: '${visao}' }, anoAtual: () => ${a0}, utilidades: l => l._u, ${tagCod}\n${peCod} });`)(Fmt, { reajusteAluguel: l => l._rj || { pct: 0 } });
const u0 = { agua: 100, energia: 200, iptu: 300, aluguel: 10000, condominio: 2000, fundo: 500, deposito: 100 }; u0.ocupacao = u0.aluguel + u0.condominio + u0.fundo + u0.deposito;
const SHOP = { id: 'loja-014', tipo: 'SHOPPING', _u: u0 }, RUA = { id: 'loja-005', tipo: 'RUA', _u: u0 }, HIPER = { id: 'loja-072', tipo: 'HIPERMERCADO', _u: u0 };
{
  const c26 = mkPE({ ano: 2026, visao: 'competencia' });
  const dez = c26._ocupacaoMes(SHOP, 12), nov = c26._ocupacaoMes(SHOP, 11), jan = c26._ocupacaoMes(SHOP, 1);
  chk('A1 · Competência: dezembro de Shopping paga o aluguel em dobro (R$ 10.000 → R$ 20.000) e a ocupação sobe os mesmos R$ 10.000', dez.aluguel === 20000 && dez.ocupacao === u0.ocupacao + 10000 && dez.t13 === 10000 && dez.t13visao === 'competencia', dez);
  chk('A2 · Competência: condomínio, fundo e depósito NÃO dobram em dezembro', dez.condominio === 2000 && dez.fundo === 500 && dez.deposito === 100 && dez.agua === 100 && dez.iptu === 300);
  chk('A3 · Competência: os outros 11 meses não mudam (nov e jan = aluguel-base, sem 13º)', nov.aluguel === 10000 && !nov.t13 && jan.aluguel === 10000 && !jan.t13 && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].every(m => c26._ocupacaoMes(SHOP, m).aluguel === 10000));
  chk('A4 · Loja de RUA e HIPERMERCADO não têm 13º em nenhum mês, em nenhuma visão', ['competencia', 'caixa'].every(v => { const p = mkPE({ ano: 2026, visao: v }); return [RUA, HIPER].every(l => Array.from({ length: 12 }, (_, i) => p._ocupacaoMes(l, i + 1)).every(o => o.aluguel === 10000 && !o.t13)); }));
  const cx = mkPE({ ano: 2026, visao: 'caixa' }), dezC = cx._ocupacaoMes(SHOP, 12), janC = cx._ocupacaoMes(SHOP, 1);
  chk('A5 · Caixa: dezembro é normal (R$ 10.000) e janeiro paga o 13º do dezembro anterior (R$ 10.000 + R$ 10.000)', dezC.aluguel === 10000 && !dezC.t13 && janC.aluguel === 20000 && janC.t13 === 10000 && janC.t13visao === 'caixa' && janC.ocupacao === u0.ocupacao + 10000, { dezC, janC });
  chk('A6 · Caixa: os meses de fevereiro a novembro não mudam', Array.from({ length: 10 }, (_, i) => cx._ocupacaoMes(SHOP, i + 2)).every(o => o.aluguel === 10000 && !o.t13));
  /* o total do ano é o mesmo nas duas visões quando o 13º cai dentro do mesmo ano: competência = 13 aluguéis em dez; caixa = 13 aluguéis do ano (jan do ano seguinte sai do ano de 2026) */
  const tot = (p, l) => Array.from({ length: 12 }, (_, i) => p._ocupacaoMes(l, i + 1).aluguel).reduce((a, x) => a + x, 0);
  chk('A7 · total de aluguel do ano: Competência = 13 aluguéis (dez em dobro); Caixa = 13 aluguéis (jan carrega o 13º do ano anterior) — o 13º muda de MÊS, não de valor', tot(c26, SHOP) === 130000 && tot(cx, SHOP) === 130000, [tot(c26, SHOP), tot(cx, SHOP)]);
  /* anos futuros com reajuste anual de 5% a partir de março: o 13º de janeiro/2028 usa o aluguel de dez/2027 (já reajustado) */
  const SH5 = { id: 'loja-014', tipo: 'SHOPPING', _u: u0, _rj: { pct: 5, mes: 3 } };
  const c27 = mkPE({ ano: 2027, visao: 'caixa' }), c28 = mkPE({ ano: 2028, visao: 'caixa' }), c27c = mkPE({ ano: 2027, visao: 'competencia' });
  const jan27 = c27._ocupacaoMes(SH5, 1), dez26 = mkPE({ ano: 2026, visao: 'caixa' })._ocupacaoMes(SH5, 12), dez27 = c27._ocupacaoMes(SH5, 12), jan28 = c28._ocupacaoMes(SH5, 1);
  chk('A8 · Caixa 2027: jan/2027 = aluguel-base de jan/2027 + 13º de dez/2026 (R$ 10.000, sem reajuste: 2026 é o ano atual) · base de jan/2027 ainda não reajustado (aniversário em março)', jan27.aluguel === r2(u0.aluguel * 1 + 10000) && jan27.t13 === 10000 && dez26.aluguel === 10000, { jan27: jan27.aluguel, t13: jan27.t13, dez26: dez26.aluguel });
  chk('A9 · Caixa 2028: jan/2028 paga o 13º de dez/2027 = aluguel de dez/2027 já reajustado em 5% (R$ 10.500)', dez27.aluguel === 10500 && jan28.t13 === 10500 && jan28.t13 === dez27.aluguel && jan28.aluguel === 21000 /* base de jan/2028 já reajustada (R$ 10.500) + 13º de dez/2027 (R$ 10.500) */, { dez27: dez27.aluguel, jan28 });
  chk('A10 · Competência 2027: dezembro/2027 em dobro com o aluguel reajustado (R$ 10.500 × 2 = R$ 21.000) e janeiro sem 13º', c27c._ocupacaoMes(SH5, 12).aluguel === 21000 && !c27c._ocupacaoMes(SH5, 1).t13);
  chk('A11 · loja sem aluguel (R$ 0) não gera 13º; ehShopping reconhece SHOPPING / SHOP / MALL e ignora RUA e HIPERMERCADO', !mkPE({ ano: 2026, visao: 'competencia' })._ocupacaoMes({ id: 'x', tipo: 'SHOPPING', _u: { ...u0, aluguel: 0, ocupacao: 2600 } }, 12).t13 && ['SHOPPING', 'shopping', 'Shop', 'MALL'].every(t => c26.ehShopping({ tipo: t })) && ['RUA', 'HIPERMERCADO', '', null].every(t => !c26.ehShopping({ tipo: t })));
  chk('A12 · etiqueta "Inclui 13º Aluguel (Shopping)" com o valor e a visão no tooltip; sem 13º não há etiqueta', /Inclui 13º Aluguel \(Shopping\)/.test(c26.tag13({ t13: 10000 })) && /R\$ 10\.000,00/.test(c26.tag13({ t13: 10000 })) && /dezembro paga o aluguel em dobro/.test(c26.tag13({ t13: 10000 })) && /pago em janeiro/.test(cx.tag13({ t13: 10000 })) && c26.tag13({ t13: 0 }) === '' && c26.tag13({}) === '');
}

/* ===================== B · FCX · Orçamento de Caixa 2027 (ORC154) ===================== */
console.log('\n=== B · FCX · Orçamento de Caixa 2027 ===');
const ORC_SEP = '|||', orcKey = (c, t) => c + ORC_SEP + (t || '');
const ORC154 = new Function('orcKey', 'ORC_SEP', corta(fcx, '/* ORC154:INI */', '/* ORC154:FIM */') + '\nreturn ORC154;')(orcKey, ORC_SEP);
const SHO = '4.10.07.01 – Aluguel Mensal Shopping', RUAc = '4.10.06 – (-) Aluguel de Loja de Rua', ADM = '4.10.02 – (-) Aluguel CD/ADM';
const C14 = '2.05.014 – 014 - SHOPPING TACARUNA I', C05 = '2.05.005 – 005 - CAMARAGIBE', C77 = '2.05.077 – 077 - LOJA TIPO SHOPPING NO CADASTRO';
const S = [{ id: 's1', date: '2026-10-05', conta: SHO, centro: C14, valor: 8000, tipo: 'pago' }, { id: 's2', date: '2026-10-05', conta: RUAc, centro: C05, valor: 12000, tipo: 'pago' }, { id: 's3', date: '2026-10-05', conta: RUAc, centro: C77, valor: 5000, tipo: 'pago' }];
const ct = (o) => ({ status: 'Ativo', indice: 'Fixo (sem índice)', dataBase: '2027-03-01', inicio: '2020-03-01', fim: '2032-03-01', locador: 'L', ...o });
const CONTR = [ct({ id: 'cs', valor: 8000, lojaCodigo: '014', centro: '014 - SHOPPING TACARUNA I' }), ct({ id: 'cr', valor: 12000, lojaCodigo: '005', centro: '005 - CAMARAGIBE' }), ct({ id: 'cc', valor: 5000, lojaCodigo: '077', centro: '077 - LOJA', tipoLoja: 'SHOPPING' })];
const gerar = (contratos, extra = {}) => ORC154.gerar({ saidas: S, ipca: 5, contratos, contasPlano: [RUAc, SHO, ADM], centrosFCX: [C14], contasExcluir: [], agora: '2026-12-01T12:00:00Z', ...extra });
{
  const R = gerar(CONTR), L = (conta, centro) => R.linhas[orcKey(conta, centro)], N = (conta, centro) => R.meta.linhas[orcKey(conta, centro)];
  const sh = L(SHO, C14), ru = L(RUAc, C05);
  chk('B1 · Shopping (pelo nome do centro): janeiro/2027 = aluguel R$ 8.000 + 13º de dez/2026 R$ 8.000 = R$ 16.000; fev a dez = R$ 8.000 (sem dobrar em dezembro: o 13º de dez/2027 sai em jan/2028)', sh && sh.meses[0] === 16000 && sh.meses.slice(1).every(v => v === 8000), sh && sh.meses);
  chk('B2 · loja de RUA não tem 13º: R$ 12.000 em todos os meses', ru && ru.meses.every(v => v === 12000), ru && ru.meses);
  chk('B3 · linha afetada guarda o valor do 13º na nota (t13 = 8000) e a nota explica "Inclui 13º Aluguel (Shopping)"; linha de rua sem t13', N(SHO, C14).t13 === 8000 && /Inclui 13º Aluguel \(Shopping\): R\$ 8\.000,00 em Jan\/2027/.test(N(SHO, C14).n) && !N(RUAc, C05).t13 && !/13º/.test(N(RUAc, C05).n), N(SHO, C14));
  const cc = Object.values(R.linhas).find(x => x.centro === C77 || /077/.test(x.centro));
  chk('B4 · o tipo do CADASTRO (tipoLoja = SHOPPING) vale mais que o nome do centro: loja 077 sem "Shopping" no nome também recebe o 13º em janeiro', cc && cc.meses[0] === 10000 && cc.meses.slice(1).every(v => v === 5000), cc && cc.meses);
  const Rr = gerar([ct({ id: 'cs', valor: 8000, lojaCodigo: '014', centro: '014 - SHOPPING TACARUNA I', tipoLoja: 'RUA' })]);
  chk('B5 · tipo do cadastro = RUA vence o nome "SHOPPING" do centro: sem 13º', Rr.linhas[orcKey(SHO, C14)].meses.every(v => v === 8000) && !Rr.meta.linhas[orcKey(SHO, C14)].t13);
  const Rn = gerar([ct({ id: 'cs', valor: 8000, lojaCodigo: '014', centro: '014 - SHOPPING TACARUNA I', inicio: '2027-02-01' })]);
  chk('B6 · contrato de Shopping que só começa em 2027 não gera 13º em jan/2027 (não havia aluguel em dez/2026)', Rn.linhas[orcKey(SHO, C14)].meses[0] === 0 && !Rn.meta.linhas[orcKey(SHO, C14)].t13, Rn.linhas[orcKey(SHO, C14)].meses);
  const Rj = gerar([ct({ id: 'cs', valor: 8000, lojaCodigo: '014', centro: '014 - SHOPPING TACARUNA I', indice: 'IPCA', dataBase: '2027-01-01' })]);
  chk('B7 · reajuste em janeiro (IPCA 5%): o aluguel de jan/2027 é R$ 8.400, mas o 13º é o aluguel de dez/2026 SEM o reajuste (R$ 8.000) → jan = R$ 16.400', Rj.linhas[orcKey(SHO, C14)].meses[0] === 16400 && Rj.linhas[orcKey(SHO, C14)].meses[1] === 8400 && Rj.meta.linhas[orcKey(SHO, C14)].t13 === 8000, Rj.linhas[orcKey(SHO, C14)].meses);
  const tot = x => r2(x.reduce((a, v) => a + v, 0));
  chk('B8 · o orçamento de caixa de 2027 do Shopping tem 13 aluguéis (12 + o 13º de dez/2026): R$ 104.000', tot(sh.meses) === 104000, tot(sh.meses));
  /* aplicar grava a célula de janeiro com o 13º e a grade devolve a nota com t13 */
  const orc = {}; ORC154.aplicar(orc, R, S, { contasExcluir: [] });
  const grade = ORC154.linhasGrade(orc, 2027, {}, R.meta), gl = grade.find(r => r.conta === SHO && r.centro === C14);
  chk('B9 · depois de aplicar, a grade traz Jan/2027 = R$ 16.000, total de 2027 = R$ 104.000 e a nota com t13 (usada pela etiqueta "13º" e pelo tooltip da célula)', gl && gl.meses[0].v === 16000 && r2(gl.total) === 104000 && gl.nota && gl.nota.t13 === 8000, gl && { j: gl.meses[0] && gl.meses[0].v, tot: gl.total, nota: gl.nota });
  const g2 = ORC154.gerar({ saidas: S, ipca: 5, contratos: CONTR, contasPlano: [RUAc, SHO, ADM], centrosFCX: [C14], contasExcluir: [], canon: R.meta.canon, agora: '2026-12-02T12:00:00Z' }), orc2 = JSON.parse(JSON.stringify(orc)); ORC154.aplicar(orc2, g2, S, { contasExcluir: [] });
  chk('B10 · gerar de novo é idempotente: o 13º não é somado duas vezes (Jan/2027 continua R$ 16.000)', ORC154.linhasGrade(orc2, 2027, {}, g2.meta).find(r => r.conta === SHO && r.centro === C14).meses[0].v === 16000);
}

/* ===================== C · Motor de Aluguel (provisão de caixa no FCX) ===================== */
console.log('\n=== C · Motor de Aluguel: janeiro de Shopping ===');
{
  const motorCod = corta(html, '  calcular(mes, api = FCX.api()) {', '  /** Linhas a gravar/remover no FCX para o mês');
  const ctx = new Function('Datas', 'ContratosLocacao', 'RH', 'Repo', 'FCX', `const M = { r2: n => Math.round((Number(n) + Number.EPSILON) * 100) / 100, participacoes() { return { mapa: { 'loja-014': 50, 'loja-005': 50 }, estimadas: new Set(), explicitas: 2 }; }, ${motorCod} }; return M;`);
  const lojas = { 'loja-014': { id: 'loja-014', tipo: 'SHOPPING', ativa: true }, 'loja-005': { id: 'loja-005', tipo: 'RUA', ativa: true } };
  const centros = { c14: { id: 'c14', codigo: '2.05.014', nome: 'SHOPPING TACARUNA I', loja: 'loja-014' }, c05: { id: 'c05', codigo: '2.05.005', nome: 'CAMARAGIBE', loja: 'loja-005' } };
  const contratos = [{ id: 'k1', loja_id: 'c14', valor_atual: 8000, percentual_faturamento: 0, data_inicio: '2020-01-01', locador: 'A' }, { id: 'k2', loja_id: 'c05', valor_atual: 12000, percentual_faturamento: 0, data_inicio: '2020-01-01', locador: 'B' }, { id: 'k3', loja_id: 'c14', valor_atual: 8000, percentual_faturamento: 0, data_inicio: '2027-02-01', locador: 'C' }];
  const M = ctx({ hojeISO: () => '2026-12-02', iso: d => d.toISOString().slice(0, 10) }, { ativos: () => contratos, lojaDoCentro: cc => lojas[cc.loja] }, { get: (col, id) => centros[Object.keys(centros).find(k => centros[k].id === id)] }, { get: () => ({}) }, {});
  const api = { vendasPrevistas: () => 0, saidas: () => [] };
  const jan = M.calcular('2027-01', api), fev = M.calcular('2027-02', api), dez = M.calcular('2026-12', api);
  const sh = jan.linhas.find(l => l.contrato.id === 'k1'), ru = jan.linhas.find(l => l.contrato.id === 'k2');
  chk('C1 · Motor de Aluguel: janeiro/2027 do contrato de Shopping = mínimo R$ 8.000 + 13º R$ 8.000 = R$ 16.000, com t13 = 8.000', sh && sh.final === 16000 && sh.t13 === 8000 && sh.minimo === 8000, sh && { f: sh.final, t13: sh.t13 });
  chk('C2 · Motor: loja de rua em janeiro não tem 13º; fevereiro e dezembro de Shopping não mudam', ru.final === 12000 && !ru.t13 && fev.linhas.find(l => l.contrato.id === 'k1').final === 8000 && dez.linhas.find(l => l.contrato.id === 'k1').final === 8000 && !dez.linhas.find(l => l.contrato.id === 'k1').t13);
  chk('C3 · Motor: contrato novo (início em fev/2027) não existe em janeiro — nem 13º', !jan.linhas.some(l => l.contrato.id === 'k3') && fev.linhas.some(l => l.contrato.id === 'k3') && !fev.linhas.find(l => l.contrato.id === 'k3').t13);
  chk('C4 · Motor: o total "final" de janeiro soma o 13º (R$ 16.000 + R$ 12.000 = R$ 28.000) e o mínimo continua R$ 20.000 (o 13º não vira mínimo)', jan.totais.final === 28000 && jan.totais.minimo === 20000, jan.totais);
  chk('C5 · a tela do Motor mostra a etiqueta "Inclui 13º Aluguel (Shopping)" e a provisão do FCX leva o 13º na observação', /l\.t13 \? `<div class="cell-sub pe-t13" title="Inclui 13º Aluguel \(Shopping\)/.test(html) && /\+ 13º Aluguel \(Shopping\) \$\{Fmt\.brl\(l\.t13\)\} \(dez pago em janeiro\)/.test(html));
}

/* ===================== D · estático ===================== */
console.log('\n=== D · interface ===');
{
  chk('D1 · seletor "Aluguel (13º Shopping)": Competência | Caixa no Ponto de Equilíbrio, com a ação pe-alu', /id="peVisaoAlu"/.test(html) && /data-a="pe-alu" data-v="competencia"/.test(html) && /data-a="pe-alu" data-v="caixa"/.test(html) && /a === 'pe-alu'/.test(html));
  chk('D2 · a visão entra nas chaves de memória (chaveDados e chaveMes): trocar Competência × Caixa recalcula', /chaveDados\(\) \{ return this\.chaveBase\(\) \+ '\|' \+ this\.ui\.base \+ '\|' \+ this\.ui\.visaoAluguel/.test(html) && /chaveMes\(mes\) \{ const mm = mm2\(mes\); return this\.chaveBase\(\) \+ '\|' \+ this\.ui\.base \+ '\|' \+ this\.ui\.visaoAluguel/.test(html) && /chaveOcup\(\)[^\n]*visaoAluguel/.test(html));
  chk('D3 · a ponte de contratos do painel envia o tipo da loja (tipoLoja) ao FCX; o Orçamento mostra a etiqueta 13º e o tooltip da célula de janeiro', /tipoLoja: l \? String\(l\.tipo \|\| ''\)\.toUpperCase\(\) : ''/.test(html) && /o154-t13/.test(fcx) && /Inclui 13º Aluguel \(Shopping\): '\+BRL2\(nota\.t13\)/.test(fcx));
}
console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); process.exit(FAIL.length ? 1 : 0);
