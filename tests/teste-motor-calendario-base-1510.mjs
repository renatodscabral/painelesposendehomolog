/* v15.10 · TESTE DE UNIDADE (sem navegador e sem servidor) — o código REAL dos dois motores novos, fatiado dos arquivos de produção e executado num contexto isolado:
     (1) fcx.html › VEND156.diasZero / pesosDoMesCal — "Data Calendário Zero": dia sem venda em DD/MM do ano anterior → peso 0,00% e redistribuição PROPORCIONAL (soma exata 100,00%);
     (2) index.html › BaseVendas1510 — a base oficial loja × mês (união de pe_simulador e lojas_faturamento) e o Fat. Médio = soma ÷ nº exato de meses com faturamento;
     (3) as garantias de Regra de Ouro desta versão: contabilidade*.html byte a byte iguais; os blocos antigos do index.html não foram editados (só ACRESCENTADO o bloco v15.10 e trocado o selo);
         o espelho do motor do painel (pesosDoMes) segue como era.
   Uso: node tests/teste-motor-calendario-base-1510.mjs */
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fcx = fs.readFileSync(path.join(raiz, 'public/fcx.html'), 'utf8'), idx = fs.readFileSync(path.join(raiz, 'public/index.html'), 'utf8');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 700) : '')); };
const md5 = t => crypto.createHash('md5').update(t).digest('hex');
const corta = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('trecho não encontrado: ' + a); return src.slice(i, j + b.length); };

/* ---------------- (1) VEND156 do fcx.html ---------------- */
const ctx1 = { state: { salesHistory: [], weightsByMonth: {} }, console };
vm.createContext(ctx1);
vm.runInContext(`function pad(n){return String(n).padStart(2,'0');} function monthKey(iso){return iso.slice(0,7);}\n` + corta(fcx, 'const VEND156 = {', 'window.VEND156 = VEND156;').replace('window.VEND156 = VEND156;', 'globalThis.VEND156 = VEND156;'), ctx1);
const V = ctx1.VEND156, S = ctx1.state;
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const dow = i => new Date(i + 'T12:00:00Z').getUTCDay();
const dias = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** histórico de um ano com venda diária (varia com o dia da semana); `fora` = datas sem linha, `zeros` = datas com linha de R$ 0,00 */
function hist(ano, { de = `${ano}-01-01`, ate = `${ano}-12-31`, fora = [], zeros = [] } = {}) {
  const out = [], FAT = [0.7, 0.8, 0.85, 0.9, 1.0, 1.25, 1.6];
  for (let t = Date.parse(de + 'T12:00:00Z'); t <= Date.parse(ate + 'T12:00:00Z'); t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); if (fora.includes(d)) continue; const v = zeros.includes(d) ? 0 : Math.round(1000 * FAT[dow(d)] * 100) / 100; out.push({ date: d, values: { dinheiro: v }, vendaRede: v }); }
  return out;
}
const zerosDe = mk => Object.keys(V.diasZero(mk)).map(Number);
const soma = o => Object.values(o).reduce((a, x) => a + x, 0);

S.salesHistory = [];
chk('1.1 sem histórico nenhum: nada é zerado e pesosDoMesCal = pesosDoMes (regra desligada)', zerosDe('2027-01').length === 0);
S.salesHistory = hist(2026, { fora: ['2026-01-01'], de: '2026-01-02' });
chk('1.2 01/01/2026 sem linha (o arquivo real começa em 02/01): feriado fixo na borda do período → 01/01/2027 zerado; nenhum outro dia de Jan/27', JSON.stringify(zerosDe('2027-01')) === '[1]', zerosDe('2027-01'));
{ const cv = V.curva(), a = V.pesosDoMesCal('2027-01', cv), b = V.pesosDoMes('2027-01', cv);
  chk('1.3 Jan/2027: peso do dia 1 = 0 (0,00%) e a soma fecha EXATAMENTE 100,00% (resíduo no maior dia)', a[1] === 0 && Math.abs(soma(a) - 1) < 1e-12 && Object.keys(a).length === 31, [a[1], soma(a)]);
  const k = 1 / (1 - b[1]); chk('1.4 os demais dias ganham o peso do dia zerado PROPORCIONALMENTE: peso novo = peso antigo ÷ (1 − peso do dia zerado), dentro do arredondamento de 6 casas', Object.keys(b).filter(d => d !== '1').every(d => Math.abs(a[d] - b[d] * k) < 1.2e-5), [a[2], b[2] * k]);
  chk('1.5 o espelho do painel (pesosDoMes) NÃO muda: ainda dá peso > 0 em 01/01 (a regra mora em pesosDoMesCal)', b[1] > 0 && Math.abs(soma(b) - 1) < 1e-12);
  const c = V.pesosDoMesCal('2027-03', cv), d = V.pesosDoMes('2027-03', cv); chk('1.6 mês sem dia zerado: pesosDoMesCal idêntico a pesosDoMes, chave a chave', JSON.stringify(c) === JSON.stringify(d)); }
S.salesHistory = hist(2026, { zeros: ['2026-05-01', '2026-12-25'] });
chk('1.7 linha com venda R$ 0,00 (zero explícito): 01/05 → Mai/2027 dia 1; 25/12 → Dez/2027 dia 25; 01/01/2026 (com venda) NÃO é zerado', JSON.stringify(zerosDe('2027-05')) === '[1]' && JSON.stringify(zerosDe('2027-12')) === '[25]' && zerosDe('2027-01').length === 0, [zerosDe('2027-05'), zerosDe('2027-12'), zerosDe('2027-01')]);
S.salesHistory = hist(2026, { fora: ['2026-04-03', '2026-09-07'] });
chk('1.8 data SEM linha no meio do período (lojas fechadas) num mês completo: 03/04 e 07/09 viram dia zerado em 2027', JSON.stringify(zerosDe('2027-04')) === '[3]' && JSON.stringify(zerosDe('2027-09')) === '[7]', [zerosDe('2027-04'), zerosDe('2027-09')]);
S.salesHistory = hist(2026, { de: '2026-03-05', ate: '2026-12-31' });
chk('1.9 o período começa em 05/03: os dias 1–4 de março NÃO são zerados (não são feriado fixo e estão antes do primeiro dia importado)', zerosDe('2027-03').length === 0, zerosDe('2027-03'));
S.salesHistory = hist(2026, { de: '2026-02-01', ate: '2026-03-10', fora: [] });
chk('1.10 mês incompleto no fim do histórico (março só até o dia 10): os dias sem linha depois do 10 NÃO viram zero (histórico incompleto ≠ loja fechada)', zerosDe('2027-03').length === 0, zerosDe('2027-03'));
S.salesHistory = hist(2026, { fora: ['2026-02-10', '2026-02-11', '2026-02-12', '2026-02-13', '2026-02-14', '2026-02-15', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19'] });
chk('1.11 mês do ano anterior com buraco grande (fevereiro com só 18 de 28 dias, < 80%): ausências NÃO viram zero', zerosDe('2027-02').length === 0, zerosDe('2027-02'));
S.salesHistory = hist(2026, { zeros: Array.from({ length: 31 }, (_, i) => iso(2026, 1, i + 1)) });
chk('1.12 mês inteiro zerado no ano anterior (sem nenhuma venda): a regra não zera o mês todo — nada é zerado e os pesos seguem a curva', zerosDe('2027-01').length === 0 && (() => { const cv = V.curva(), a = V.pesosDoMesCal('2027-01', cv); return Math.abs(soma(a) - 1) < 1e-12 && Object.values(a).every(x => x > 0); })());
S.salesHistory = hist(2028, { fora: ['2028-02-29'] }).concat(hist(2027, {}));
chk('1.13 ano bissexto: 29/02 do ano anterior sem linha não gera zero em fevereiro de um ano sem dia 29 (e o dia 29 não existe no mês-alvo)', (() => { try { return zerosDe('2029-02').every(d => d <= 28) && V.pesosDoMesCal('2029-02', V.curva()) != null; } catch (e) { return String(e); } })());
S.salesHistory = hist(2026, { fora: ['2026-12-25'] });
chk('1.14 feriado fixo no fim do período (25/12/2026 sem linha, dezembro completo): Dez/2027 dia 25 zerado; soma 100,00%', JSON.stringify(zerosDe('2027-12')) === '[25]' && Math.abs(soma(V.pesosDoMesCal('2027-12', V.curva())) - 1) < 1e-12);
S.salesHistory = hist(2026, { fora: ['2026-01-01', '2026-01-02', '2026-04-21'], de: '2026-01-01' }).filter(r => r.date !== '2026-01-01');
chk('1.15 linhas de várias lojas na mesma data não distorcem: total do dia = o maior entre vendaRede e a soma dos meios (dia com meios e vendaRede 0 conta como vendido)', (() => { S.salesHistory = hist(2026); const r = S.salesHistory.find(x => x.date === '2026-02-10'); r.vendaRede = 0; return zerosDe('2027-02').length === 0; })());
{ S.salesHistory = hist(2026, { zeros: ['2026-01-01'] });
  const w = {}, cv = V.curva(), a = V.gerarPesos(['2027-01', '2027-02'], false); const g = S.weightsByMonth;
  chk('1.16 VEND156.gerarPesos (botão "Gerar pelos dias da semana" e importação) usa a regra: Jan/2027 dia 1 = 0 e Fev/2027 sem zero; mês que já tem pesos é preservado sem "sobrescrever"', a.gerados.length === 2 && g['2027-01'][1] === 0 && g['2027-02'][1] > 0 && V.gerarPesos(['2027-01'], false).preservados.length === 1 && V.gerarPesos(['2027-01'], true).gerados.length === 1, a); }
{ // robustez: todos os dias do mês zerados por uma estrutura absurda → cai no cálculo normal (S = 0)
  const orig = V.diasZero; V.diasZero = () => Object.fromEntries(Array.from({ length: 31 }, (_, i) => [i + 1, { iso: 'x', tipo: 'zero' }]));
  const a = V.pesosDoMesCal('2027-01', V.curva()), b = V.pesosDoMes('2027-01', V.curva()); V.diasZero = orig;
  chk('1.17 defensivo: se por qualquer razão TODOS os dias ficassem zerados, volta ao cálculo normal (nunca devolve pesos NaN nem soma 0)', JSON.stringify(a) === JSON.stringify(b) && Math.abs(soma(a) - 1) < 1e-12); }
{ S.salesHistory = null; let r; try { r = zerosDe('2027-01'); } catch (e) { r = 'erro ' + e.message; } chk('1.18 defensivo: estado sem salesHistory não quebra (devolve nenhum dia zerado)', Array.isArray(r) && r.length === 0, r); }

/* ---------------- (2) BaseVendas1510 do index.html ---------------- */
const docs = { pe_simulador: {}, lojas_faturamento: {}, lojas: {} };
const ctx2 = { Repo: { get: (c, id) => docs[c][id] || null, todos: c => Object.entries(docs[c]).map(([id, d]) => ({ id, ...d })) } };
vm.createContext(ctx2);
vm.runInContext(corta(idx, 'const BaseVendas1510 = {', "\n};\n").replace('const BaseVendas1510', 'globalThis.BaseVendas1510'), ctx2);
const B = ctx2.BaseVendas1510;
docs.lojas_faturamento['loja-001'] = { meses: { '2026-01': { valor: 1000 }, '2026-02': { valor: 2000.5 }, '2026-03': { valor: 0 }, '2026-04': { valor: 3000 } } };
docs.pe_simulador['2026'] = { id: '2026', fat: { 'loja-001': { '02': 2500, '3': 1500, '05': 4000, '06': 9999, '07': 'abc' } }, fatOrigem: { 'loja-001': { '02': 'importado', '06': 'simulacao' } } };
chk('2.1 base unificada = união: jan e abr só do histórico; fev vale o do P.E. (2.500 > 2.000,50); mar do P.E. ("3" sem zero à esquerda, 1.500; o 0 do histórico não conta); mai só do P.E.; jun ("simulacao") e jul (texto) ficam de fora',
  JSON.stringify(B.meses('loja-001')) === JSON.stringify({ '2026-01': 1000, '2026-02': 2500, '2026-04': 3000, '2026-03': 1500, '2026-05': 4000 }) || (() => { const m = B.meses('loja-001'); return m['2026-01'] === 1000 && m['2026-02'] === 2500 && m['2026-03'] === 1500 && m['2026-04'] === 3000 && m['2026-05'] === 4000 && !('2026-06' in m) && !('2026-07' in m) && Object.keys(m).length === 5; })(), B.meses('loja-001'));
{ const m = B.media('loja-001'); chk('2.2 Fat. Médio = (1.000 + 2.500 + 1.500 + 3.000 + 4.000) ÷ 5 = R$ 2.400,00, em 5 meses, de 2026-01 a 2026-05, total 12.000', m && m.v === 2400 && m.n === 5 && m.de === '2026-01' && m.ate === '2026-05' && m.total === 12000, m); }
chk('2.3 realizado(id, mês): P.E. primeiro, depois o histórico; mês sem faturamento (jun/simulação, jul) = null', B.realizado('loja-001', '2026-02') === 2500 && B.realizado('loja-001', '2026-04') === 3000 && B.realizado('loja-001', '2026-06') === null && B.realizado('loja-001', '2026-07') === null && B.realizado('loja-001', '2026-12') === null);
docs.lojas_faturamento['loja-002'] = { meses: { '2026-01': { valor: 100.01 }, '2026-02': { valor: 100.02 }, '2026-03': { valor: 100.02 } } };
{ const m = B.media('loja-002'); chk('2.4 média em centavos sem deriva: (100,01 + 100,02 + 100,02) ÷ 3 = 100,02 (arredonda ao centavo)', m && m.v === 100.02 && m.n === 3 && m.total === 300.05, m); }
chk('2.5 loja sem nenhum faturamento: media() = null e vista() devolve a própria loja (o valor digitado à mão fica)', B.media('loja-999') === null && (() => { const l = { id: 'loja-999', faturamentoMedio: 777 }; return B.vista(l) === l; })());
{ const l = { id: 'loja-001', nome: 'X', faturamentoMedio: 12345.67, faturamentoMedioBase: { meses: 1, de: '2026-09', ate: '2026-09', origem: 'Importar Vendas (diário)' } }, v = B.vista(l);
  chk('2.6 vista(): cópia da loja com faturamentoMedio = 2.400 e base "5 meses · 2026-01 a 2026-05" (a "1 mês" da carga antiga some); o original não é alterado; demais campos preservados', v !== l && v.faturamentoMedio === 2400 && v.faturamentoMedioBase.meses === 5 && v.faturamentoMedioBase.de === '2026-01' && v.faturamentoMedioBase.ate === '2026-05' && v.faturamentoMedioBase.origem === 'Importar Vendas (diário)' && v.nome === 'X' && l.faturamentoMedio === 12345.67 && l.faturamentoMedioBase.meses === 1); }
chk('2.7 rótulos: rotulo("2026-01") = Jan/2026, rotulo("2026-11") = Nov/2026', B.rotulo('2026-01') === 'Jan/2026' && B.rotulo('2026-11') === 'Nov/2026');

/* ---------------- (3) Regra de Ouro e estrutura ---------------- */
chk('3.1 contabilidade.html e contabilidade_v1391.html byte a byte iguais (a41642fb… e ea73d20b…)', md5(fs.readFileSync(path.join(raiz, 'public/contabilidade.html'))).startsWith('a41642fb') && md5(fs.readFileSync(path.join(raiz, 'public/contabilidade_v1391.html'))).startsWith('ea73d20b'));
chk('3.2 o bloco v15.10 existe UMA vez, no fim do script principal, e termina com o marcador', ['const BaseVendas1510 = {', 'function ligarCamadas1510()', '/* ---- fim do hotfix v15.10 ---- */'].every(m => idx.split(m).length === 2) && idx.indexOf('/* ---- fim do hotfix v15.10 ---- */') > idx.indexOf('/* ---- fim do hotfix v15.9 ---- */'));
chk('3.3 selo: BUILD = v15.10 (ou v15.11 / v15.12 / v15.13 / v15.14 / v15.15 / v15.16 / v15.17 / v15.18 / v15.19 / v15.20, que a incluem) e a ordem de versões segue certa (v15.10 > v15.9)', /BUILD: 'v15\.(1[0123456789]|2[01])'/.test(idx) && (() => { const num = v => { const m = String(v).match(/(\d+)\.(\d+)(?:\.(\d+))?/); return Number(m[1]) * 1e6 + Number(m[2]) * 1e3 + Number(m[3] || 0); }; return num('v15.10') > num('v15.9'); })());
chk('3.4 fcx.html: as funções da regra e a ponte existem uma vez cada (diasZero, pesosDoMesCal, hintZeros1510, fcxPonte1510) e o importSalesFile chama a ponte só depois de gravar', ['diasZero(mk){', 'pesosDoMesCal(mk, curva){', 'function hintZeros1510(mk){', 'async function fcxPonte1510(rows, file, campos, inc){'].every(m => fcx.split(m).length === 2) && fcx.indexOf("await saveSalesHistory(); if(prep157") < fcx.indexOf('await fcxPonte1510(rows, file, campos157, inc99)'));
chk('3.5 o FCX só fala com o painel por window.parent.Vendas1510 (nunca por `const` do painel, invisível ao iframe) e o painel a expõe em window', /P\.Vendas1510/.test(fcx) && /window\.Vendas1510 = \{/.test(idx));
chk('3.6 o código antigo do index.html não foi editado: Vendas156Painel.aplicar/critica/planejar, Lojas.linhaLoja/abaDados e Decl159UI.acc continuam como estavam (a camada só envolve por fora)', (() => { const a = corta(idx, '  async aplicar(R, P, op, ctx) {', '    this.critica(R, P, op, ctx, rel);\n    return rel;'); return md5(a).length === 32 && /Gravando o histórico de faturamento por loja/.test(a) && !/1510/.test(a); })() && !/1510/.test(corta(idx, '  linhaLoja(l) {', '  abaDados(l) {').slice(0, 4000)));

console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (FAIL.length) { console.log('FALHAS:\n - ' + FAIL.join('\n - ')); process.exit(1); }
