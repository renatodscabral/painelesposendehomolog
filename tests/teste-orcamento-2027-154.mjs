/* v15.4 · TESTE — GERADOR INTELIGENTE DE ORÇAMENTO DE CAIXA 2027 (FCX · Orçamento de Caixa).
   Código REAL fatiado de public/fcx.html (motor ORC154, orcamentoEfetivo, buildOrcamentoRows) e de public/index.html (ponte de contratos, PrevistoFCX da DFC, REAJ, leitor do ERP).
   Regras provadas (a–e do pedido): (a) projeção sazonal a partir do Realizado 2026 · (b) Obras zeradas · (c) Acordos de Aluguel só com lançamentos futuros de 2027 · (d) aluguel por Contratos + reajuste
   (e sem contrato = último aluguel pago, marcado) · (e) lançamento futuro novo no FCX atualiza o orçamento e as edições manuais ficam. Também: Regra de Ouro (contabilidade.html e contabilidade_v1391.html
   byte a byte), DFC de 2026 inalterada, DFC de 2027 lendo o orçado, Orçado × Realizado, persistência compacta, idempotência, e os arquivos REAIS de 2026 (ARQUIVOS_REAIS=<pasta>; sem eles a seção é pulada e diz isso).
   Uso:  [ARQUIVOS_REAIS=/pasta XLSX_PATH=/caminho/node_modules/xlsx] node tests/teste-orcamento-2027-154.mjs */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(process.env.PAINEL_HTML || path.join(raiz, 'public/index.html'), 'utf8');
const fcx = fs.readFileSync(process.env.FCX_HTML || path.join(raiz, 'public/fcx.html'), 'utf8');
const OK = [], FAIL = [], PULOU = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1800) : '')); };
const pula = (n, porque = 'SheetJS não instalado') => { PULOU.push(n); console.log('pulou ' + n + ' (' + porque + ')'); };
const md5 = t => createHash('md5').update(t).digest('hex');
const corta = (src, ini, fim) => { const a = src.indexOf(ini), b = src.indexOf(fim, a + ini.length); if (a < 0 || b < 0) throw new Error('bloco não encontrado: ' + ini.slice(0, 60) + ' … ' + fim.slice(0, 60)); return src.slice(a, b); };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const c100 = x => Math.round((Number(x) + Number.EPSILON) * 100);
const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const espera = (ms = 30) => new Promise(r => setTimeout(r, ms));
let XLSX = null; try { const req = createRequire(import.meta.url); XLSX = req(process.env.XLSX_PATH || 'xlsx'); } catch { XLSX = null; }
const DB_URL = process.env.NETLIFY_DB_URL || '';
const csvCod = corta(html, 'const CSV = {', '/**\n * WhatsApp (camada Util)');
const ofxCod = corta(html, 'const OFX = {', '/* ======================= CONTAS (de-para)');
const dfcCod = corta(html, 'const DFC_GRUPOS = {', '/* ============================ IEO ============================ */');
const prevCod = corta(html, '/** Conta contábil do FCX → categoria de saída da DFC, pelo prefixo do código', 'const Cruzamento = {');
const uiCod09 = corta(html, '/* v14.09 · Extratos OFX × Contas a Pagar do FCX (FCX → Saídas): cruzamento na importação', '/* v14.06 · DFC · Resumo Executivo Oficial');
const parcCod = corta(html, 'const Parc11 = {', 'const PartesContratuais11 = {');
const cnabMotor = corta(html, 'const CNAB17 = {', '/* =====================================================================\n   v14.17 · FRENTE 2 · DESDOBRAMENTO CNAB — TELA');
const cnabTela = corta(html, 'Object.assign(FluxoDFC, {\n  _c17:', '/* ---- fim v14.17 ---- */');
const diasUteisCod = html.slice(html.indexOf('const DiasUteis = {'), html.indexOf('\n};\n', html.indexOf('const DiasUteis = {')) + 4);
const fcxPonte = html.slice(html.indexOf('const FCX = {\n  html: null'), html.indexOf('window.FCX = FCX;'));
const mod152 = corta(html, 'const Z152 = {', '/* ---- fim v15.2 ---- */');

/** IndexedDB mínimo em memória (compartilhado entre "sessões": recarregar o painel = novo ambiente, mesmo IndexedDB) */
function idbSimulado() {
  const dbs = new Map();
  return { open(nome) {
    const rq = {}; queueMicrotask(() => {
      let d = dbs.get(nome); const novo = !d; if (!d) { d = { lojas: new Map() }; dbs.set(nome, d); }
      rq.result = { createObjectStore(n) { d.lojas.set(n, new Map()); return {}; }, close() { },
        transaction(loja) { const st = d.lojas.get(loja), tx = {}, store = { getAll() { return { result: [...st.values()].map(v => JSON.parse(JSON.stringify(v))) }; }, put(v) { st.set(v.id, JSON.parse(JSON.stringify(v))); return {}; }, delete(k) { st.delete(k); return {}; }, clear() { st.clear(); return {}; } }; tx.objectStore = () => store; setTimeout(() => tx.oncomplete && tx.oncomplete(), 0); return tx; } };
      if (novo && rq.onupgradeneeded) rq.onupgradeneeded(); if (rq.onsuccess) rq.onsuccess();
    }); return rq; } };
}
globalThis.indexedDB = idbSimulado();

/** Banco online simulado: guarda os documentos do adaptador da nuvem e conta o que "desceu" (listas, documentos e bytes). `semFiltro` imita um servidor da v15.1 (ignora semFatias/idPrefixos). */
function bancoSimulado() {
  const docs = new Map(), A = { docs, listas: 0, docsBaixados: 0, bytesBaixados: 0, gets: 0, sets: 0, removes: 0, falhaSet: false, semFiltro: false, chamadas: [] }, clone = o => JSON.parse(JSON.stringify(o));
  A.zerar = () => { A.listas = 0; A.docsBaixados = 0; A.bytesBaixados = 0; A.gets = 0; A.sets = 0; A.removes = 0; A.chamadas = []; };
  A.adapter = {
    async list(col, o = {}) {
      A.listas++; A.chamadas.push(['list', col, JSON.stringify(o)]);
      let l = [...docs].filter(([p]) => p.startsWith(col + '/')).map(([p, d]) => ({ id: p.slice(col.length + 1), ...clone(d) }));
      if (!A.semFiltro) { if (o.semFatias) l = l.filter(d => !d.id.includes('~')); if (o.idPrefixos) l = l.filter(d => o.idPrefixos.some(p => d.id === p || d.id.startsWith(p + '~'))); }
      A.docsBaixados += l.length; A.bytesBaixados += JSON.stringify(l).length; return l;
    },
    async get(p) { A.gets++; A.chamadas.push(['get', p]); const d = docs.get(p); if (d) A.bytesBaixados += JSON.stringify(d).length; return d ? { id: p.slice(p.indexOf('/') + 1), ...clone(d) } : null; },
    async set(p, d) { if (A.falhaSet) throw new Error('banco indisponível (simulado)'); A.sets++; docs.set(p, clone(d)); return true; },
    async remove(p) { A.removes++; docs.delete(p); return true; },
  };
  return A;
}

const CONTAS = [{ id: 'ct-esp', apelido: 'ESPOSENDE -SANTANDER', ativa: true }, { id: 'ct-mar', apelido: 'MAR ABERTO - SANTANDER', ativa: true }];
function amb152({ ext = [], saidas = [], g152 = true, g17 = true, contas = CONTAS, pode = () => true, itens = null, banco = null, xlsx = XLSX } = {}) {
  const S = { extratos: new Map(ext.map(d => [d.id, d])), config: new Map(), contasBancarias: new Map(contas.map(c => [c.id, c])), parceiros: new Map() }, V = {}; let tic = 0; const bump = c => { V[c] = (V[c] || 0) + 1; };
  if (itens) S.config.set('dfc_item17', { id: 'dfc_item17', itens });
  const A = banco || bancoSimulado(), ctx = { g152, g17, toasts: [], audits: [], bases: [], renders: 0, modais: [], cargas: [], sync: [], saidasFcx: saidas, apiOk: true, salvos: [], banco: A };
  ctx.api = { saidas: () => ctx.saidasFcx, contas: () => [], sincronizarSaidas: () => 0 };
  const Repo = { prontas: new Set(Object.keys(S)), todos: c => [...(S[c] || new Map()).values()], get: (c, id) => (S[c] || new Map()).get(id) || null, versao: c => V[c] || 0,
    salvar: async (c, id, d) => { S[c].set(id, { id, ...JSON.parse(JSON.stringify(d)), atualizadoEm: 't' + (++tic) }); bump(c); ctx.salvos.push([c, id]); } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const Fmt = { data: d => String(d).split('-').reverse().join('/'), brl: v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), brl0: v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }) };
  const Auth = { can: k => pode(k), id: 'usr-teste' };
  const FluxoDFC = { ui: { mes: '2026-01' }, mesLabel: m => m, podeCruzar05: () => true, cruzarUma05: t => ({ t: { ...t }, ambigua: false }), atualizarBaseDFC: async m => { ctx.bases.push(m); },
    transacoes() { return [...S.extratos.values()].flatMap(d => (d.transacoes || []).map(t => ({ ...t, contaId: d.contaId, docId: d.id }))); },
    contas: () => [...S.contasBancarias.values()], norm: s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(),
    esperarApi09: async () => (ctx.apiOk ? ctx.api : null) };
  const MotorConciliacao = { somaDias: (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); } };
  const Libs = { xlsx: async () => { if (!xlsx) throw new Error('sem SheetJS'); return xlsx; } };
  const CargaFeedback = { mostrar: r => { ctx.cargas.push(r); return Promise.resolve(true); }, falha: (o, a, e) => { ctx.cargas.push({ origem: o, arquivo: a, erro: String(e && e.message || e) }); return Promise.resolve(true); } };
  const UI = { toast: m => ctx.toasts.push(m), modal(o) { ctx.modais.push(o); return { el: {}, fechar() { } }; } };
  const Cloud = { base: { netlify: true }, nuvem: true, adapter: A.adapter }, Sync = { ocupado() { } }, MotorAluguel = { _rodando: false, agendar() { } };
  const App = { rota: '', render() { ctx.renders++; }, agendarRender() { ctx.renders++; } };
  const nomes = ['MotorConciliacao', 'Repo', 'g04', 'g05', 'g09', 'g11', 'g17', 'g152', 'FluxoDFC', 'esc', 'Fmt', 'Auth', 'sleep', 'UI', 'Acesso', 'App', 'Audit', 'ContasBancarias', 'Libs', 'CargaFeedback', 'Cloud', 'Sync', 'MotorAluguel'];
  const vals = [MotorConciliacao, Repo, () => true, () => true, () => true, () => false, () => ctx.g17, () => ctx.g152, FluxoDFC, esc, Fmt, Auth, () => Promise.resolve(), UI, { loja: () => false }, App, { registrar: a => { ctx.audits.push(a); return Promise.resolve(); } }, { rotulo: c => c.apelido }, Libs, CargaFeedback, Cloud, Sync, MotorAluguel];
  const fn = new Function(...nomes, parcCod + '\n' + csvCod + '\n' + ofxCod + '\n' + diasUteisCod + '\n' + dfcCod + '\n' + prevCod + '\n' + uiCod09 + '\n' + cnabMotor + '\n' + cnabTela + '\n' + fcxPonte + '\n' + mod152 +
    '\nreturn { CSV, OFX, DFC, PARC_PIX, CP_OFX, PrevistoFCX, DiasUteis, CNAB17, PAGTO17, Pagto17, Leitor1521, FCX, Z152, Saidas152, CNAB152, Cloud };');
  const R = fn(...vals); R.FCX.api = () => (ctx.apiOk ? ctx.api : null);
  Object.assign(ctx, R, { S, Repo, FluxoDFC, Fmt, UI, bump }); return ctx;
}
/* ============================== fatias reais ============================== */
const orcCod = corta(fcx, '/* ORC154:INI */', '/* ORC154:FIM */');
const ORC_SEP = '|||', orcKey = (c, t) => c + ORC_SEP + (t || '');
const ORC154 = new Function('orcKey', 'ORC_SEP', orcCod + '\nreturn ORC154;')(orcKey, ORC_SEP);
const efetCod = corta(fcx, 'function orcamentoEfetivo(entry){', '/* ORC154:INI */');
const orcamentoEfetivo = new Function(efetCod + '\nreturn orcamentoEfetivo;')();
const bIni = fcx.indexOf('function buildOrcamentoRows('), bCod = fcx.slice(bIni, fcx.indexOf('\n}\n', bIni) + 3);
const monthKey = iso => iso.slice(0, 7), fromISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const mkBuild = state => new Function('state', 'monthKey', 'fromISO', 'orcKey', 'ORC_SEP', 'orcamentoEfetivo', 'ORC154', bCod + '\nreturn buildOrcamentoRows;')(state, monthKey, fromISO, orcKey, ORC_SEP, orcamentoEfetivo, ORC154);
const reajCod = corta(html, '/* REAJ_MOTOR:INI */', '/* REAJ_MOTOR:FIM */');
const REAJ = new Function(reajCod + '\nreturn REAJ;')();
const ponteIni = html.indexOf('  contratosLocacao154() {'), ponteCod = html.slice(ponteIni, html.indexOf('  /** v13.86 · plano de contas do FCX', ponteIni));
const Datas = { hojeISO: () => '2026-11-27', iso: d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
globalThis.Datas = Datas;
globalThis.FCX_METODO_PARA_DFC = new Function(corta(html, 'const FCX_METODO_PARA_DFC = {', '/** Conta contábil do FCX → categoria de saída da DFC, pelo prefixo do código') + '\nreturn FCX_METODO_PARA_DFC;')();
const CONTA_REPASSE = '7.01.05 – Credsystem a Pagar (Repasse)';
const ZERO = a => a.every(v => v === 0);

/* ============================== 0 · estático ============================== */
{
  chk('0 · o motor ORC154 e a integração da tela existem no fcx.html (marcadores ORC154:INI/FIM e ORC154UI:INI/FIM, uma vez cada)', ['/* ORC154:INI */', '/* ORC154:FIM */', '/* ORC154UI:INI */', '/* ORC154UI:FIM */'].every(m => fcx.split(m).length === 2));
  chk("0 · selo da v15.4: Recursos.BUILD = 'v15.4' (sem flag nova: o gerador não muda nada até alguém clicar em Gerar)", /BUILD: 'v15\.(4(\.1)?|5|6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21)'/.test(html) && !/gestao_v154/.test(html));
  const rg = [['contabilidade.html', 'a41642fbe1908cac67d067b66dfcd4aa'], ['contabilidade_v1391.html', 'ea73d20b5f2769c8c2dd20323b71f3d5']];
  for (const [f, h] of rg) { const p = path.join(raiz, 'public', f); chk('0 · Regra de Ouro: ' + f + ' byte a byte igual (md5 ' + h.slice(0, 8) + '…)', fs.existsSync(p) && md5(fs.readFileSync(p)) === h, fs.existsSync(p) ? md5(fs.readFileSync(p)) : 'arquivo ausente'); }
  chk('0 · o orçamento antigo segue valendo: entrada sem p154 = o MAIOR entre importado e manual; com p154 = o valor da célula', orcamentoEfetivo({ importado: 100, manual: 250 }) === 250 && orcamentoEfetivo({ importado: 300, manual: 250 }) === 300 && orcamentoEfetivo({ p154: { v: 42.5 }, importado: 999 }) === 42.5 && orcamentoEfetivo(null) === 0);
  chk('0 · o gerador não está atrás de flag e não toca em nada sem clicar: orc154Ativo() só é verdadeiro com state.orc154.geradoEm; sincronizar() sem meta é inativo', /function orc154Ativo\(\)\{ return !!\(state\.orc154 && state\.orc154\.geradoEm\); \}/.test(fcx) && ORC154.sincronizar({}, [], null).inativo === true);
}

/* ============================== 1 · cenário sintético ============================== */
const CT_N = '4.15.02 – (-) Material de Uso e Consumo', CT_F = '4.33.15 – (-) Ações de Marketing';
const C97 = '2.05.105 – 097 - MACAÍBA', C97L = '097 MACAIBA', C05 = '2.05.005 – 005 - CAMARAGIBE', C14 = '2.05.014 – 014 - SHOPPING TACARUNA I', C21 = '2.05.021 – 021 - GOIANA', CCEO = '1.03 – CEO';
const OBR = '7.20.05 – (-) Obras (Expansão e Aquisições)', OBR2 = '4.26.08 – (-) Obras e Reformas', ACO = '4.10.16 – (-) Acordos de Aluguel';
const RUA = '4.10.06 – (-) Aluguel de Loja de Rua', SHO = '4.10.07.01 – Aluguel Mensal Shopping', ADM = '4.10.02 – (-) Aluguel CD/ADM';
function cenario() {
  const S = []; let n = 0;
  const add = (date, conta, centro, valor, tipo = 'pago', extra = {}) => S.push({ id: 's' + (++n), date, conta, centro, valor, tipo, ...extra });
  for (const m of [1, 6, 7, 8, 9, 10]) add(`2026-${String(m).padStart(2, '0')}-15`, CT_F, CCEO, 10000);
  add('2026-01-10', CT_N, C97L, 1200); // ERP Legado: o mesmo centro com outro nome
  [[6, 600], [7, 700], [8, 800], [9, 900], [10, 1000]].forEach(([m, v]) => add(`2026-${String(m).padStart(2, '0')}-10`, CT_N, C97, v));
  add('2026-05-03', CT_N, C97, 5); add('2026-11-04', CT_N, C97, 8);
  add('2026-08-12', CT_N, CCEO, 3000);
  add('2026-07-01', OBR, C97, 90000); add('2026-08-02', OBR2, C97, 40000);
  add('2026-09-03', OBR, C05, 5000, 'pago', { item: '475', itemNome: 'OBRAS' }); add('2026-10-03', OBR, C05, 1000, 'pago', { item: '483', itemNome: 'OBRAS NOVAS LOJAS' });
  add('2026-08-05', ACO, C05, 3000);
  add('2026-09-05', RUA, C97, 6900); add('2026-10-05', RUA, C97, 7000);
  add('2026-10-05', SHO, C05, 12000); add('2026-10-06', ADM, CCEO, 20000); add('2026-10-07', RUA, C21, 5000);
  add('2026-10-20', CONTA_REPASSE, CCEO, 500000);
  add('2027-02-10', CT_N, C97, 777, 'pago'); // Realizado de 2027: NÃO é compromisso
  add('2027-03-10', ACO, C05, 4500, 'previsto'); add('2027-03-20', ACO, C05, 500, 'efetivo');
  add('2027-04-10', CT_N, C97, 9999, 'efetivo');
  S.push({ id: 'mtr-alg-2027-01-097', date: '2027-01-05', conta: RUA, centro: C97, valor: 123, tipo: 'previsto' }); // projeção do Motor de Aluguel: não é compromisso
  add('2027-05-05', CONTA_REPASSE, CCEO, 400000, 'previsto');
  return S;
}
const CONTRATOS = [
  { id: 'c1', status: 'Ativo', valor: 12000, indice: 'IPCA', dataBase: '2027-03-01', inicio: '2020-03-01', fim: '2030-03-01', locador: 'Locador A', lojaCodigo: '005', centro: '005 - CAMARAGIBE' },
  { id: 'c5', status: 'Ativo', valor: 1000, indice: 'Fixo (sem índice)', dataBase: '2027-03-01', inicio: '2020-03-01', fim: '2030-03-01', locador: 'Locador A2', lojaCodigo: '5', centro: '005 - CAMARAGIBE' },
  { id: 'c2', status: 'Ativo', valor: 8000, indice: 'IGP-M/FGV', dataBase: '2027-06-01', inicio: '2027-02-01', fim: '2032-02-01', locador: 'Locador B', lojaCodigo: '014', centro: '014 - SHOPPING TACARUNA I' },
  { id: 'c4', status: 'Inativo', valor: 5000, indice: 'IPCA', dataBase: '2027-01-01', inicio: '2020-01-01', fim: '2025-01-01', locador: 'Antigo', lojaCodigo: '097', centro: '097 - MACAIBA' },
  { id: 'c6', status: 'Ativo', valor: 5000, indice: '% Manual', reajusteManualPct: 3, dataBase: '2027-01-01', inicio: '2021-01-01', fim: '2031-01-01', locador: 'Locador C', lojaCodigo: '021', centro: '021 - GOIANA' },
  { id: 'c7', status: 'Ativo', valor: 3000, indice: 'IPCA', dataBase: '2027-01-01', inicio: '2021-01-01', fim: '2031-01-01', locador: 'Sem loja', lojaCodigo: '', centro: '' },
];
const gerarCen = (extra = {}) => { const S = extra.saidas || cenario(); const res = ORC154.gerar({ saidas: S, ipca: 5, contratos: CONTRATOS, contasPlano: [RUA, SHO, ADM], centrosFCX: [C14], contasExcluir: [CONTA_REPASSE], agora: '2026-11-27T12:00:00Z', ...extra }); const orc = extra.orc || {}; const ap = ORC154.aplicar(orc, res, S, { contasExcluir: [CONTA_REPASSE] }); return { S, res, orc, ap }; };
const linhaDe = (res, conta, centro) => res.linhas[orcKey(conta, centro)];
const cel = (orc, m, conta, centro) => { const e = orc['2027-' + String(m).padStart(2, '0')] && orc['2027-' + String(m).padStart(2, '0')][orcKey(conta, centro)]; return e && e.p154 ? e.p154 : null; };
const serie = (orc, conta, centro) => Array.from({ length: 12 }, (_, i) => { const p = cel(orc, i + 1, conta, centro); return p ? p.v : null; });
const G = gerarCen();

/* (a) projeção sazonal a partir do Realizado de 2026 */
{
  const { res, orc } = G, L = linhaDe(res, CT_N, C97), LF = linhaDe(res, CT_F, CCEO), L2 = linhaDe(res, CT_N, CCEO);
  chk('(a) meses de 2026 com movimento: Jan, Mai–Nov; sem movimento: Fev, Mar, Abr, Dez; incompletos (volume < 40% da mediana): Mai e Nov', igual(res.meta.resumo.mesesCarregados, [1, 5, 6, 7, 8, 9, 10, 11]) && igual(res.meta.resumo.mesesIncompletos, [5, 11]) && igual(res.meta.resumo.mesesMedia, [2, 3, 4, 5, 11, 12]), res.meta.resumo);
  chk('(a) Conta × Centro × Mês: cada mês de 2027 repete o mesmo mês de 2026 × (1 + 5%); mês sem movimento/incompleto usa a MÉDIA mensal de 2026 da linha (1.200+600+…+1.000 = 5.200 ÷ 6)', igual(L.meses, [1260, 910, 910, 910, 910, 630, 735, 840, 945, 1050, 910, 910]), L.meses);
  chk('(a) o mesmo centro com nomes diferentes nos dois ERPs ("097 MACAIBA" do Legado e "2.05.105 – 097 - MACAÍBA" do Sállamos) vira UMA linha, com o nome do ERP mais recente — o Jan/2026 do Legado entrou nela', L && L.centro === C97 && !linhaDe(res, CT_N, C97L), Object.keys(res.linhas).filter(k => /097/.test(k)));
  chk('(a) linha com todo o gasto em um só mês (Ago R$ 3.000): Ago = 3.000 × 1,05; meses vazios = média (3.000 ÷ 6 × 1,05 = 525); meses cheios sem gasto = 0', igual(L2.meses, [0, 525, 525, 525, 525, 0, 0, 3150, 0, 0, 525, 525]), L2.meses);
  chk('(a) linha constante (R$ 10.000 em 6 meses cheios) projeta 10.500 em TODOS os 12 meses (os meses vazios entram pela média)', igual(LF.meses, Array(12).fill(10500)), LF.meses);
  chk('(a) a grade grava na base oficial (state.orcamento → esp2:orcamento), 2027-01…2027-12, e orcamentoEfetivo() devolve a célula (Abr = 9.999 é o compromisso do FCX, que sobrepõe os 910 da projeção)', igual(serie(orc, CT_N, C97), [1260, 910, 910, 9999, 910, 630, 735, 840, 945, 1050, 910, 910]) && orcamentoEfetivo(orc['2027-01'][orcKey(CT_N, C97)]) === 1260 && orcamentoEfetivo(orc['2027-04'][orcKey(CT_N, C97)]) === 9999, serie(orc, CT_N, C97));
  const R = gerarCen({ mesesParciais: 'replicar', ipca: 0 }), Lr = linhaDe(R.res, CT_N, C97);
  chk('(a) opção "Replicar como estão" (0%): Mai = 5 e Nov = 8 como foram; média de 8 meses (5.213 ÷ 8 = 651,63) nos meses vazios', igual(Lr.meses, [1200, 651.63, 651.63, 651.63, 5, 600, 700, 800, 900, 1000, 8, 651.63]), Lr.meses);
  const Z = gerarCen({ ipca: 0 }), Lz = linhaDe(Z.res, CT_N, C97);
  chk('(a) índice geral padrão 0%: nada de inflação (Jan = 1.200; vazios = 866,67)', Lz.meses[0] === 1200 && Lz.meses[1] === 866.67 && Lz.meses[5] === 600);
  chk('(a) o Repasse à Credsystem (conta de liquidação de recebíveis, não despesa) fica fora da projeção e dos compromissos — a DFC o trata à parte', !Object.keys(res.linhas).some(k => k.startsWith(CONTA_REPASSE)) && !Object.keys(orc['2027-05']).some(k => k.startsWith(CONTA_REPASSE)));
}

/* (b) Obras */
{
  const { res, orc } = G;
  const o1 = linhaDe(res, OBR, C97), o2 = linhaDe(res, OBR2, C97), o3 = linhaDe(res, OBR, C05);
  chk('(b) 7.20.05 – Obras (R$ 90.000 em 2026) → histórico ignorado: R$ 0,00 nos 12 meses, célula com origem "regra" (campo livre)', o1 && o1.classe === 'obras' && ZERO(o1.meses) && o1.o === 'r' && ZERO(serie(orc, OBR, C97)));
  chk('(b) "Obras e Reformas" (4.26.08, nome com Obras) também zera; a opção "usar histórico" a devolve ao tratamento normal (Ago R$ 40.000 → 42.000 em Ago; vazios 7.000)', o2 && o2.classe === 'obras' && ZERO(o2.meses) && (() => { const R = gerarCen({ obrasComoHistorico: ['4.26.08'] }), x = linhaDe(R.res, OBR2, C97); return x.classe === 'normal' && x.meses[7] === 42000 && x.meses[1] === 7000 && x.meses[0] === 0; })());
  chk('(b) Itens 475-OBRAS e 483-OBRAS NOVAS LOJAS do ERP Legado (mesma conta 7.20.05) → uma linha zerada por loja', o3 && o3.classe === 'obras' && ZERO(o3.meses) && res.meta.resumo.linhas.obras === 3, res.meta.resumo.linhas);
  chk('(b) "Aluguel de Novas Lojas (Em Obra)" tem Obra no nome mas é aluguel: não vira Obras', ORC154.classificar('4.10.15 – (-) Aluguel de Novas Lojas (Em Obra)') === 'aluguel' && ORC154.classificar('7.20.06 – (-) Aluguel de Novas Lojas (Em Obra)') === 'aluguel' && ORC154.classificar('4.26.07 – (-) Manutenção Predial') === 'normal' && ORC154.classificar('7.19.02 – (-) IRRF sobre Alugueis') === 'normal' && ORC154.classificar('4.10.07.05 – Aluguel Percentual') === 'normal');
  const e = JSON.parse(JSON.stringify(orc)); ORC154.editar(e, 2027, 5, orcKey(OBR, C97), 25000);
  chk('(b) o campo de Obras é livre: digitar R$ 25.000 em Mai vale 25.000 (travado) e as outras células seguem R$ 0,00', cel(e, 5, OBR, C97).v === 25000 && cel(e, 5, OBR, C97).t === 1 && cel(e, 4, OBR, C97).v === 0);
}

/* (c) Acordos de Aluguel */
{
  const { res, orc } = G, a = linhaDe(res, ACO, C05);
  chk('(c) Acordos de Aluguel (R$ 3.000 pagos em Ago/2026): histórico ignorado; a projeção do motor é R$ 0,00 em todos os meses', a && a.classe === 'acordos' && ZERO(a.meses));
  chk('(c) só entram os lançamentos de 2027 do FCX › Saídas: Mar = 4.500 (Previsto) + 500 (Efetivo) = 5.000; os outros 11 meses = 0; o pago de 2026 e o Motor de Aluguel (mtr-alg-) não contam', igual(serie(orc, ACO, C05), [0, 0, 5000, 0, 0, 0, 0, 0, 0, 0, 0, 0]) && cel(orc, 3, ACO, C05).f === 5000, serie(orc, ACO, C05));
  const S2 = cenario().filter(s => !(s.conta === ACO && s.date.startsWith('2027'))), R2 = gerarCen({ saidas: S2 });
  chk('(c) sem nenhum lançamento de 2027, o Acordo fica inteiro em R$ 0,00 (nada vem de 2026)', ZERO(serie(R2.orc, ACO, C05)));
  const S3 = cenario(); S3.push({ id: 'x1', date: '2027-09-15', conta: ACO, centro: C14, valor: 2500, tipo: 'previsto' });
  const R3 = gerarCen({ saidas: S3 });
  chk('(c) lançamento de Acordo em loja que nunca teve acordo em 2026 cria a linha (Set = 2.500, origem Compromisso Futuro FCX)', cel(R3.orc, 9, ACO, C14) && cel(R3.orc, 9, ACO, C14).v === 2500 && ORC154.origemP(cel(R3.orc, 9, ACO, C14)) === 'fcx');
}

/* (d) aluguéis das lojas: Contratos + reajuste; sem contrato = último aluguel pago */
{
  const { res, orc } = G;
  const s05 = serie(orc, SHO, C05);
  chk('(d) loja 005 (shopping): 2 contratos ativos somados (R$ 12.000 IPCA + R$ 1.000 fixo); IPCA 5% a partir de Mar/2027 (mês da data-base); fixo não reajusta → Jan–Fev 13.000, Mar–Dez 13.600', igual(s05, [13000, 13000, ...Array(10).fill(13600)]) && ORC154.origemP(cel(orc, 4, SHO, C05)) === 'contrato', s05);
  chk('(d) a linha do contrato mostra a nota (locadores, índice, data-base, reajuste, vigência) e NÃO tem "sem contrato ativo"', (() => { const n = res.meta.linhas[orcKey(SHO, C05)]; return n && /Locador A/.test(n.n) && /IPCA/.test(n.n) && /01\/03\/2027/.test(n.n) && /\+5%/.test(n.n) && /Mar\/2027/.test(n.n) && /índice fixo/.test(n.n) && !n.sc; })(), res.meta.linhas[orcKey(SHO, C05)]);
  chk('(d) loja 021: índice "% Manual" usa o % do contrato (3%), a data-base é 01/2027 → R$ 5.150 em todos os meses', igual(serie(orc, RUA, C21), Array(12).fill(5150)), serie(orc, RUA, C21));
  const s14 = serie(orc, SHO, C14);
  chk('(d) loja nova 014 (contrato, nenhum aluguel em 2026): linha criada na conta de shopping e no nome oficial do centro; começa em Fev/2027 (início do contrato); IGP-M 5% a partir de Jun/2027', igual(s14, [0, 8000, 8000, 8000, 8000, 8400, 8400, 8400, 8400, 8400, 8400, 8400]) && res.avisos.some(a => /Loja 14/.test(a)), s14);
  const s97 = serie(orc, RUA, C97);
  chk('(d) loja 097 sem contrato ativo (o único contrato dela está Inativo): repete o ÚLTIMO aluguel pago em 2026 (R$ 7.000, de Out) nos 12 meses, marcado "sem contrato ativo"', igual(s97, Array(12).fill(7000)) && res.meta.linhas[orcKey(RUA, C97)].sc === 1, s97);
  chk('(d) …o lançamento do Motor de Aluguel (mtr-alg-, R$ 123 em Jan/2027) é projeção do sistema e não substitui o aluguel', cel(orc, 1, RUA, C97).f === undefined);
  chk('(d) aluguel de centro sem loja (CD/ADM: "1.03 – CEO") sem contrato: último valor pago (R$ 20.000), marcado', igual(serie(orc, ADM, CCEO), Array(12).fill(20000)) && res.meta.linhas[orcKey(ADM, CCEO)].sc === 1);
  chk('(d) contrato ativo sem loja vinculada é ignorado com aviso', res.avisos.some(a => /sem loja vinculada/.test(a)) && res.meta.resumo.contratos.semLoja === 1);
  chk('(d) resumo: 3 lojas com contrato (005, 014, 021), 1 sem contrato (097), 4 contratos usados', res.meta.resumo.contratos.lojasComContrato === 3 && res.meta.resumo.contratos.lojasSemContrato === 1 && res.meta.resumo.contratos.usados === 4, res.meta.resumo.contratos);
  const R0 = gerarCen({ contratos: [], contratosErro: 'sem acesso' });
  chk('(d) sem acesso aos contratos (perfil sem permissão): TODOS os aluguéis usam o último pago + aviso claro (nada quebra)', igual(serie(R0.orc, SHO, C05), Array(12).fill(12000)) && R0.res.avisos.some(a => /Contratos de Locação não puderam ser lidos \(sem acesso\)/.test(a)));
  const Rg = gerarCen({ ipca: 0 }), sg = serie(Rg.orc, SHO, C05);
  chk('(d) com o índice geral em 0% o contrato IPCA não reajusta (a nota diz "índice geral em 0%") e o fixo segue igual', igual(sg, Array(12).fill(13000)) && /índice geral em 0%/.test(Rg.res.meta.linhas[orcKey(SHO, C05)].n));
  const Cd = [{ id: 'cp', status: 'Ativo', valor: 10000, indice: 'IPCA', dataBase: '2026-09-01', inicio: '2019-09-01', fim: '2027-06-30', locador: 'P', lojaCodigo: '005', centro: '005 - CAMARAGIBE' }], Rp = gerarCen({ contratos: Cd }), np = Rp.res.meta.linhas[orcKey(SHO, C05)].n;
  chk('(d) ciclo de 2026 ainda não aplicado ao valor atual: o painel de Contratos continua sendo quem aplica (aviso na nota); o de 2027 entra em Set/2027; vencimento em Jun/2027 avisa e mantém o valor (renovação presumida)', igual(serie(Rp.orc, SHO, C05), [...Array(8).fill(10000), ...Array(4).fill(10500)]) && /ainda não aplicado/.test(np) && /vence em 06\/2027/.test(np), [serie(Rp.orc, SHO, C05), np]);
  const dup = gerarCen({ saidas: [...cenario(), { id: 'z', date: '2026-10-09', conta: RUA, centro: C05, valor: 400, tipo: 'pago' }] });
  chk('(d) loja com contrato e dois aluguéis em contas diferentes: o contrato vai para a conta principal de maior valor (shopping); a outra conta da mesma loja fica em R$ 0 com nota (sem somar o aluguel duas vezes)', igual(serie(dup.orc, RUA, C05), Array(12).fill(0)) && /já está projetado/.test(dup.res.meta.linhas[orcKey(RUA, C05)].n) && serie(dup.orc, SHO, C05)[3] === 13600);
}

/* (e) lançamento futuro novo no FCX atualiza o orçamento; edição manual não é sobrescrita */
{
  const { S, res, orc } = G, o = JSON.parse(JSON.stringify(orc)), meta = JSON.parse(JSON.stringify(res.meta)), S2 = S.slice();
  const rkA = orcKey(ACO, C05), rkN = orcKey(CT_N, C97), NOVA = '4.30.01 – (-) Despesa Nova';
  ORC154.editar(o, 2027, 4, rkN, 1111); ORC154.editar(o, 2027, 3, rkA, 7777);
  chk('(e) edição manual: a célula vale o digitado, fica travada ([Editado Manualmente]) e guarda o valor sugerido pelo motor', cel(o, 4, CT_N, C97).v === 1111 && cel(o, 4, CT_N, C97).t === 1 && ORC154.origemP(cel(o, 4, CT_N, C97)) === 'manual' && ORC154.baseP(cel(o, 4, CT_N, C97)) === 910);
  S2.push({ id: 'n1', date: '2027-03-25', conta: ACO, centro: C05, valor: 1000, tipo: 'previsto' });
  S2.push({ id: 'n2', date: '2027-06-10', conta: CT_N, centro: C97, valor: 3333, tipo: 'previsto' });
  S2.push({ id: 'n3', date: '2027-07-10', conta: NOVA, centro: C14, valor: 888, tipo: 'efetivo' });
  S2.push({ id: 'n4', date: '2027-04-12', conta: CT_N, centro: C97, valor: 100, tipo: 'previsto' });
  const antesOutros = JSON.stringify(Object.fromEntries(Object.entries(o).map(([m, v]) => [m, v[orcKey(CT_F, CCEO)]])));
  const r = ORC154.sincronizar(o, S2, meta, { contasExcluir: [CONTA_REPASSE] });
  chk('(e) sincronizar() depois de novos lançamentos de 2027 (Previsto/Efetivo): atualiza as células casadas (Conta × Centro × Mês) e cria a que não existia', r.inativo === false && r.alteradas >= 2 && r.criadas === 1 && cel(o, 6, CT_N, C97).v === 3333 && ORC154.origemP(cel(o, 6, CT_N, C97)) === 'fcx' && cel(o, 7, NOVA, C14).v === 888 && cel(o, 3, ACO, C05).f === 6000, [r, cel(o, 6, CT_N, C97), cel(o, 7, NOVA, C14), cel(o, 3, ACO, C05)]);
  chk('(e) as edições manuais NÃO são sobrescritas (Abr = 1.111; Mar do Acordo = 7.777), mas o compromisso novo fica registrado na célula (f = 10.099 e 6.000) para o aviso na grade', cel(o, 4, CT_N, C97).v === 1111 && cel(o, 3, ACO, C05).v === 7777 && cel(o, 4, CT_N, C97).f === 10099 && cel(o, 3, ACO, C05).f === 6000, [cel(o, 4, CT_N, C97), cel(o, 3, ACO, C05)]);
  chk('(e) os OUTROS meses projetados ficam como estavam (linha de Marketing/CEO idêntica byte a byte; Jan e Mai de Material intactos)', JSON.stringify(Object.fromEntries(Object.entries(o).map(([m, v]) => [m, v[orcKey(CT_F, CCEO)]]))) === antesOutros && cel(o, 5, CT_N, C97).v === 910 && cel(o, 1, CT_N, C97).v === 1260);
  const r2b = ORC154.sincronizar(o, S2, meta, { contasExcluir: [CONTA_REPASSE] });
  chk('(e) rodar a sincronização de novo sem mudança no FCX não altera nada (0 alteradas, 0 criadas)', r2b.alteradas === 0 && r2b.criadas === 0, r2b);
  const nReset = ORC154.resetarLinha(o, 2027, rkN, false);
  chk('(e) "Resetar linha" destrava os 12 meses e volta ao sugerido: Abr = 10.099 (compromisso do FCX), Jun = 3.333, demais = projeção; nenhuma célula travada sobra', nReset === 12 && cel(o, 4, CT_N, C97).v === 10099 && cel(o, 4, CT_N, C97).t === undefined && cel(o, 6, CT_N, C97).v === 3333 && cel(o, 1, CT_N, C97).v === 1260);
  ORC154.sincronizar(o, S2.filter(x => x.id !== 'n2' && x.id !== 'n4'), meta, { contasExcluir: [CONTA_REPASSE] });
  chk('(e) compromisso removido do FCX: a célula volta ao valor da projeção (Jun = 630; Abr = 9.999, o compromisso que restou)', cel(o, 6, CT_N, C97).v === 630 && cel(o, 6, CT_N, C97).f === undefined && cel(o, 4, CT_N, C97).v === 9999, [cel(o, 6, CT_N, C97), cel(o, 4, CT_N, C97)]);
  const p1 = JSON.parse(JSON.stringify(orc)), m1 = JSON.parse(JSON.stringify(res.meta)); m1.piso = true;
  const S4 = cenario().concat([{ id: 'p1', date: '2027-05-10', conta: CT_N, centro: C97, valor: 100, tipo: 'previsto' }, { id: 'p2', date: '2027-06-10', conta: CT_N, centro: C97, valor: 5000, tipo: 'previsto' }]);
  ORC154.sincronizar(p1, S4, m1, { contasExcluir: [CONTA_REPASSE] });
  const p2 = JSON.parse(JSON.stringify(orc)); ORC154.sincronizar(p2, S4, JSON.parse(JSON.stringify(res.meta)), { contasExcluir: [CONTA_REPASSE] });
  chk('(e) opção "vale o maior": compromisso menor que a projeção não reduz (Mai: 910 > 100), maior vale (Jun: 5.000 > 630); no modo padrão o compromisso SUBSTITUI (Mai = 100)', cel(p1, 5, CT_N, C97).v === 910 && cel(p1, 6, CT_N, C97).v === 5000 && cel(p2, 5, CT_N, C97).v === 100, [cel(p1, 5, CT_N, C97), cel(p2, 5, CT_N, C97)]);
  const g2 = JSON.parse(JSON.stringify(orc)); ORC154.editar(g2, 2027, 2, orcKey(CT_F, CCEO), 12345);
  const res2 = ORC154.gerar({ saidas: S, ipca: 8, contratos: CONTRATOS, contasPlano: [RUA, SHO, ADM], centrosFCX: [C14], contasExcluir: [CONTA_REPASSE], canon: res.meta.canon, agora: '2026-11-28T12:00:00Z' });
  ORC154.aplicar(g2, res2, S, { contasExcluir: [CONTA_REPASSE] });
  chk('(e) "Atualizar" (regerar com outro índice, 8%) preserva a célula editada (Fev = 12.345) e recalcula o resto (Jan Marketing: 10.000 × 1,08 = 10.800)', cel(g2, 2, CT_F, CCEO).v === 12345 && cel(g2, 2, CT_F, CCEO).t === 1 && cel(g2, 1, CT_F, CCEO).v === 10800 && ORC154.baseP(cel(g2, 2, CT_F, CCEO)) === 10800, [cel(g2, 2, CT_F, CCEO), cel(g2, 1, CT_F, CCEO)]);
  const g3 = { '2027-05': { [orcKey(CT_F, CCEO)]: { importado: 5000, manual: 0, conta: CT_F, centro: CCEO } } };
  const resX = ORC154.gerar({ saidas: S, ipca: 5, contratos: CONTRATOS, contasPlano: [RUA, SHO, ADM], centrosFCX: [C14], contasExcluir: [CONTA_REPASSE] }), apX = ORC154.aplicar(g3, resX, S, { contasExcluir: [CONTA_REPASSE] });
  const v5 = cel(g3, 5, CT_F, CCEO).v, t5 = cel(g3, 5, CT_F, CCEO).t; ORC154.resetarLinha(g3, 2027, orcKey(CT_F, CCEO), false);
  chk('(e) orçamento que já tinha valor importado/manual em 2027 não é apagado: a célula vira travada com esse valor (R$ 5.000) e "Resetar linha" devolve à projeção (10.500)', v5 === 5000 && t5 === 1 && apX.preservadas === 1 && cel(g3, 5, CT_F, CCEO).v === 10500, [v5, t5, apX]);
  const q = JSON.parse(JSON.stringify(orc)), antes = serie(q, CT_F, CCEO);
  const nL = ORC154.ajustarLinhaPct(q, 2027, orcKey(CT_F, CCEO), 10), nC = ORC154.ajustarColunaPct(q, 2027, 3, [orcKey(CT_N, C97), orcKey(CT_N, CCEO)], -50);
  chk('(e) % rápido por linha (+10% → 11.550 nos 12 meses, todos travados) e por coluna (−50% em Mar nas 2 linhas do filtro → 455 e 262,5)', nL === 12 && serie(q, CT_F, CCEO).every(v => v === 11550) && antes.every(v => v === 10500) && nC === 2 && cel(q, 3, CT_N, C97).v === 455 && cel(q, 3, CT_N, CCEO).v === 262.5 && cel(q, 3, CT_N, C97).t === 1, [nL, nC, serie(q, CT_F, CCEO), cel(q, 3, CT_N, C97), cel(q, 3, CT_N, CCEO)]);
  const z = JSON.parse(JSON.stringify(orc)), nz = ORC154.ajustarColunaPct(z, 2027, 3, [orcKey(OBR, C97), orcKey(CT_N, C97)], 20);
  chk('(e) % rápido sobre célula em R$ 0 (Obras) não conta e não trava a célula (um compromisso futuro ainda entra); só a linha com valor foi ajustada (910 → 1.092)', nz === 1 && cel(z, 3, OBR, C97).t === undefined && cel(z, 3, OBR, C97).v === 0 && cel(z, 3, CT_N, C97).v === 1092 && cel(z, 3, CT_N, C97).t === 1, [nz, cel(z, 3, OBR, C97), cel(z, 3, CT_N, C97)]);
  const nl = JSON.parse(JSON.stringify(orc)), cr = ORC154.criarLinha(nl, 2027, '4.99.99 – (-) Teste', C14);
  chk('(e) "+ adicionar linha": 12 células em branco (R$ 0, livres); repetir a mesma linha avisa que já existe', cr.existia === false && ZERO(serie(nl, '4.99.99 – (-) Teste', C14)) && ORC154.criarLinha(nl, 2027, '4.99.99 – (-) Teste', C14).existia === true);
}

/* ============================== 2 · grade, Orçado × Realizado, persistência ============================== */
{
  const { S, res, orc } = G, meta = res.meta;
  const todas = ORC154.linhasGrade(orc, 2027, {}, meta), rs = ORC154.resumoGrade(orc, 2027);
  chk('grade: linhas Conta × Centro com 12 células, total anual e filtros por Centro de Custo, Conta Contábil e Origem', todas.length === Object.keys(orc['2027-01']).length && todas.length >= Object.keys(res.linhas).length && todas.every(r => r.meses.length === 12), [todas.length, Object.keys(orc['2027-01']).length, Object.keys(res.linhas).length]);
  const fC = ORC154.linhasGrade(orc, 2027, { centro: C97 }, meta), fA = ORC154.linhasGrade(orc, 2027, { conta: SHO }, meta), fO = ORC154.linhasGrade(orc, 2027, { origem: 'contrato' }, meta), fF = ORC154.linhasGrade(orc, 2027, { origem: 'fcx' }, meta), fCA = ORC154.linhasGrade(orc, 2027, { centro: C05, conta: SHO }, meta);
  chk('grade: filtro por Centro de Custo (só linhas da loja 097), por Conta (shopping), por Centro+Conta (1 linha) e por Origem', fC.every(r => r.centro === C97) && fC.length === 4 && /* Material, Aluguel de rua, Obras e Obras e Reformas */ fA.every(r => r.conta === SHO) && fA.length === 2 && fCA.length === 1 && fCA[0].total === r2(13000 * 2 + 13600 * 10), [fC.length, fA.length, fCA.length]);
  chk('grade: filtro de Origem "Contrato + Reajuste" traz só as linhas de aluguel por contrato; "Compromisso Futuro FCX" traz as linhas com lançamento de 2027', fO.length === 3 && fO.every(r => r.meses.some(c => c && c.origem === 'contrato')) && fF.length === 2 && fF.some(r => r.conta === ACO) && fF.some(r => r.conta === CT_N), [fO.map(r => r.conta + '|' + r.centro), fF.map(r => r.conta)]);
  chk('grade: cada célula expõe a origem ([Base 2026], [Contrato + Reajuste], [Compromisso Futuro FCX], [Editado Manualmente], [Regra automática]) e o total anual da linha soma os 12 meses', ORC154.ROTULO.base2026 === '[Base 2026]' && ORC154.ROTULO.contrato === '[Contrato + Reajuste]' && ORC154.ROTULO.fcx === '[Compromisso Futuro FCX]' && ORC154.ROTULO.manual === '[Editado Manualmente]' && fCA[0].meses.every(c => c.origem === 'contrato') && todas.every(r => r.total === r2(r.meses.reduce((a, c) => a + (c ? c.v : 0), 0))));
  const somaCel = r2(Object.values(orc).reduce((a, mes) => a + Object.values(mes).reduce((b, e) => b + (e.p154 ? e.p154.v : 0), 0), 0));
  chk('grade: o resumo (total anual e células por origem) fecha com a soma de todas as células da base oficial', rs.total === somaCel && Object.values(rs.porOrigem).reduce((a, o) => a + o.n, 0) === Object.values(orc).reduce((a, mes) => a + Object.keys(mes).length, 0), [rs.total, somaCel]);
  const back = JSON.parse(JSON.stringify(orc)), metaBack = JSON.parse(JSON.stringify(meta));
  chk('persistência: orçamento e meta sobrevivem ao JSON (esp2:orcamento / esp2:orc154) sem perda; célula compacta {v,b?,o?,f?,t?} e chaves de 12 meses', igual(back, orc) && igual(metaBack, meta) && Object.values(orc['2027-01']).every(e => Object.keys(e).length === 1 && e.p154));
  chk('regerar com os mesmos parâmetros é idempotente (a base oficial e a meta ficam idênticas, byte a byte, fora a data de geração)', (() => { const o2 = JSON.parse(JSON.stringify(orc)), r2_ = ORC154.gerar({ saidas: S, ipca: 5, contratos: CONTRATOS, contasPlano: [RUA, SHO, ADM], centrosFCX: [C14], contasExcluir: [CONTA_REPASSE], canon: meta.canon, agora: '2026-11-27T12:00:00Z' }); ORC154.aplicar(o2, r2_, S, { contasExcluir: [CONTA_REPASSE] }); return JSON.stringify(o2) === JSON.stringify(orc) && JSON.stringify(r2_.meta) === JSON.stringify(meta); })());
  /* Orçado × Realizado */
  const saidasR = S.concat([{ id: 'r1', date: '2027-04-12', conta: CT_N, centro: C97L, valor: 500, tipo: 'pago' }, { id: 'r2', date: '2027-04-13', conta: CT_N, centro: CCEO, valor: 60, tipo: 'pago' }]);
  const st = { orcamento: orc, orc154: meta, saidas: saidasR }, build = mkBuild(st);
  const porConta = build('2027-04', 1, 30, 'conta', ''), porCentro = build('2027-04', 1, 30, 'centro', ''), cn = porConta.rows.find(r => r.label === CT_N);
  chk('Orçado × Realizado (2027-04): o Realizado (pago) casa com a linha do orçamento mesmo vindo com o nome de centro do outro ERP ("097 MACAIBA"); "Por Conta Contábil" soma os centros (9.999 + 525 = 10.524 orçado; 500 + 60 realizado)', cn && cn.orcado === 10524 && cn.realizado === 560 && porConta.rows.filter(r => r.label === CT_N).length === 1, cn);
  const c97 = porCentro.rows.find(r => r.label === C97);
  chk('Orçado × Realizado: "Por Centro de Custo" junta o realizado do nome antigo ao nome oficial (097: realizado 500 no mesmo centro, orçado = soma das linhas da loja)', c97 && c97.realizado === 500 && !porCentro.rows.some(r => r.label === C97L) && c97.orcado === r2(Object.entries(orc['2027-04']).filter(([k]) => k.endsWith(ORC_SEP + C97)).reduce((a, [, e]) => a + e.p154.v, 0)), c97);
  const tot = build('2027-04', 1, 30, 'conta', '');
  chk('Orçado × Realizado: total orçado do mês = soma das células de 2027-04 e a tela antiga segue igual para orçamento sem projeção (entrada importada 100 / manual 150 → orçado 150)', tot.totalOrcado === r2(Object.values(orc['2027-04']).reduce((a, e) => a + e.p154.v, 0)) && (() => { const stOld = { orcamento: { '2026-03': { [orcKey('4.01 – X', 'Loja')]: { importado: 100, manual: 150, conta: '4.01 – X', centro: 'Loja' } } }, orc154: null, saidas: [{ id: 'o', date: '2026-03-05', conta: '4.01 – X', centro: 'Loja', valor: 40, tipo: 'pago' }] }; const b = mkBuild(stOld)('2026-03', 1, 31, 'conta', ''); return b.totalOrcado === 150 && b.totalRealizado === 40 && b.rows.length === 1; })());
}

/* ============================== 3 · DFC (Realizado × Previsto) ============================== */
{
  const { orc, res } = G, E = amb152({}), hoje = '2026-11-27';
  const livro = mes => ({ [mes + '-10']: { entradas: { 'pgto:dinheiro': 1000 }, saidas: { ['conta:' + CT_N + ':previsto']: 400, ['conta:' + RUA + ':efetivo']: 700, ['prestacao_repasse:' + CONTA_REPASSE]: 300 }, entradasTotal: 1000, saidasTotal: 1400, semCaixa: 0 } });
  const mkApi = comOrc => ({ metodos: { dinheiro: 'Dinheiro' }, livro: (ini, fim) => livro(ini.slice(0, 7)), saidas: () => [], ...(comOrc ? { orcamento154: mes => ORC154.porContaMes(orc, mes, { excluir: [CONTA_REPASSE] }) } : {}) });
  const doMes = (api, mes) => { E.api = api; E.apiOk = true; E.FCX.versao++; return E.PrevistoFCX.doMes(mes, hoje); };
  const sem = doMes(mkApi(false), '2026-03'), com = doMes(mkApi(true), '2026-03');
  chk('DFC de 2026 INALTERADA: mês sem projeção (orcamento154 devolve null) → o previsto sai idêntico ao da v15.3 (com e sem a função na API), incluindo as saídas por conta e a projeção do repasse', igual(sem, com) && sem.porCat && Object.keys(sem.porCat).length >= 3 && sem.contas.includes(CT_N));
  const semConta = { ...mkApi(false), livro: (ini) => ({ [ini.slice(0, 7) + '-10']: { entradas: { 'pgto:dinheiro': 1000 }, saidas: { ['prestacao_repasse:' + CONTA_REPASSE]: 300 }, entradasTotal: 1000, saidasTotal: 300, semCaixa: 0 } }) };
  const base27 = doMes(semConta, '2027-03'), r27 = doMes(mkApi(true), '2027-03'), bud = ORC154.porContaMes(orc, '2027-03', { excluir: [CONTA_REPASSE] });
  const esperado = {}; Object.entries(base27.porCat).forEach(([k, v]) => { esperado[k] = r2(v.valor); });
  Object.entries(bud.porConta).forEach(([c, v]) => { const k = E.PrevistoFCX.categoriaDaConta(c); esperado[k] = r2((esperado[k] || 0) + v); });
  const obtido = Object.fromEntries(Object.entries(r27.porCat).map(([k, v]) => [k, r2(v.valor)]));
  chk('DFC de 2027 (Realizado × Previsto): o previsto de saídas do mês passa a ser o ORÇADO por categoria da conta (Conta → Categoria DFC), mantendo as entradas e a projeção da prestação (repasse) do FCX; os lançamentos "conta:" do FCX saem para não contar duas vezes', igual(Object.keys(obtido).sort(), Object.keys(esperado).sort()) && Object.keys(esperado).every(k => Math.abs(obtido[k] - esperado[k]) < 0.011), [obtido, esperado]);
  const dias = []; for (let d = 1; d <= 31; d++) { const iso = '2027-03-' + String(d).padStart(2, '0'); if (E.DiasUteis.util(iso)) dias.push(iso); }
  const spread = Object.entries(r27.porDia).filter(([iso, v]) => v.saidas > 0 && iso !== '2027-03-10');
  const sumSaidas = Object.values(r27.porDia).reduce((a, v) => a + v.saidas, 0), sumEnt = Object.values(r27.porDia).reduce((a, v) => a + v.entradas, 0);
  chk('DFC de 2027: o orçado mensal se distribui pelos dias úteis do mês (' + dias.length + ' dias em Mar/2027); entradas intactas (R$ 1.000); total de saídas = orçado + repasse (R$ 300)', Math.abs(sumSaidas - (bud.total + 300)) < 0.011 && sumEnt === 1000 && dias.every(iso => r27.porDia[iso] && r27.porDia[iso].saidas > 0), [sumSaidas, bud.total]);
  chk('DFC de 2027: os itens do detalhe mostram a conta com "(orçado)" e o plano de contas do De-para FCX → DFC inclui as contas orçadas', Object.values(r27.porCat).some(c => Object.keys(c.itens).some(i => i === CT_N + ' (orçado)')) && r27.contas.includes(CT_N) && r27.contas.includes(SHO));
  chk('DFC: o Repasse à Credsystem NÃO entra no orçado (some do porContaMes) e a DFC o mantém pela projeção da prestação do FCX', !('7.01.05 – Credsystem a Pagar (Repasse)' in bud.porConta) && Object.values(r27.porCat).some(c => Object.keys(c.itens).some(i => /Credsystem a Pagar \(Repasse\) \(projeção da prestação\)/.test(i))));
  const mesSem = doMes(mkApi(true), '2027-12'), mesBase = doMes(mkApi(false), '2027-12');
  chk('DFC: mês de 2027 SEM células da projeção (ex.: Dez/2027 em uma base que só tem Jan–Nov) segue pelo FCX como antes', (() => { const o2 = JSON.parse(JSON.stringify(orc)); delete o2['2027-12']; const api = { ...mkApi(false), orcamento154: mes => ORC154.porContaMes(o2, mes, { excluir: [CONTA_REPASSE] }) }; return igual(doMes(api, '2027-12'), mesBase); })() && mesSem.porCat);
}

/* ============================== 4 · ponte de Contratos de Locação ============================== */
{
  const lojas = { L5: { codigo: '005', nome: 'CAMARAGIBE' } };
  const matriz = [
    { id: 'k1', tipo: 'locacao', status: 'Ativo', valor_atual: 12000, indice_reajuste: 'IPCA', data_inicio: '2020-03-01', data_vencimento: '2030-03-01', data_base_reajuste: '2027-03-01', locador: 'A', loja_id: 'cc5', reajuste_manual_pct: null },
    { id: 'k2', tipo: 'seguro', status: 'Ativo', valor_atual: 500, loja_id: 'cc5' },
    { id: 'k3', tipo: 'locacao', status: 'Inativo', valor_atual: 700, loja_id: 'cc5', indice_reajuste: 'IPCA' },
    { id: 'k4', tipo: 'locacao', status: 'Ativo', valor_atual: 0, loja_id: 'cc5' },
    { id: 'leg-L5', _legado: true, tipo: 'locacao', status: 'Ativo', loja_ref: 'L5', valor_atual: 900, data_inicio: '2022-05-10', data_vencimento: '2031-05-10', indice_reajuste: 'IGP-M', locador: 'Legado', reajuste_manual_pct: 2.5 },
  ];
  const CL = { matriz: ({ inativos = true } = {}) => matriz.filter(c => inativos || c.status !== 'Inativo'), tipo: c => c.tipo || 'locacao', lojaDoContrato: c => (c.loja_ref ? lojas[c.loja_ref] : c.loja_id ? lojas.L5 : null) };
  const RH = { get: () => ({ nome: '005 - CAMARAGIBE' }) };
  const ponte = ({ can = true, prontas = true } = {}) => new Function('Auth', 'Repo', 'Datas', 'ContratosLocacao', 'RH', 'REAJ', 'return ({' + ponteCod + '});')({ can: () => can }, { prontas: new Set(prontas ? ['contratos_locacao'] : []) }, Datas, CL, RH, REAJ);
  const r = ponte().contratosLocacao154();
  chk('ponte PainelFCX.contratosLocacao154: só locação ativa com valor (o seguro, o inativo e o de valor zero ficam de fora); inclui o contrato que ainda mora no cadastro da loja (legado)', r.ok === true && r.contratos.length === 2 && igual(r.contratos.map(c => c.id), ['k1', 'leg-L5']), r);
  chk('ponte: cada contrato traz valor_atual, índice, data-base do próximo reajuste (REAJ.dataBase), início, vencimento, % manual, código da loja, o tipo da loja (v15.6: tipoLoja, para o 13º aluguel de Shopping) e o centro de custo', igual(r.contratos[0], { id: 'k1', status: 'Ativo', locador: 'A', valor: 12000, indice: 'IPCA', dataBase: '2027-03-01', inicio: '2020-03-01', fim: '2030-03-01', reajusteManualPct: null, lojaCodigo: '005', tipoLoja: r.contratos[0].tipoLoja, centro: '005 - CAMARAGIBE' }) && typeof r.contratos[0].tipoLoja === 'string' && r.contratos[1].dataBase === '2026-05-10' && r.contratos[1].reajusteManualPct === 2.5 && r.contratos[1].lojaCodigo === '005', r.contratos);
  chk('ponte: perfil sem acesso aos contratos → { ok:false, erro } (o gerador avisa e usa o último aluguel); tabela ainda não carregada → idem, com instrução', (() => { const a = ponte({ can: false }).contratosLocacao154(), b = ponte({ prontas: false }).contratosLocacao154(); return a.ok === false && /Contratos de Locação/.test(a.erro) && b.ok === false && /carregados/.test(b.erro); })());
  const gen = ORC154.gerar({ saidas: cenario(), ipca: 5, contratos: r.contratos, contasPlano: [RUA, SHO, ADM], centrosFCX: [C14], contasExcluir: [CONTA_REPASSE] });
  chk('ponte → motor: o contrato do cadastro da loja (R$ 900, IGP-M, ciclo de 2026 pendente) soma ao da tabela global na loja 005 e a nota avisa do ciclo pendente', /ainda não aplicado/.test(gen.meta.linhas[orcKey(SHO, C05)].n) && gen.linhas[orcKey(SHO, C05)].meses[0] === 12900 && gen.linhas[orcKey(SHO, C05)].meses[2] === r2(12000 * 1.05 + 900), gen.linhas[orcKey(SHO, C05)].meses);
}

/* ============================== 5 · arquivos REAIS de 2026 ============================== */
{
  const dir = process.env.ARQUIVOS_REAIS || '', achar = re => dir && fs.existsSync(dir) ? fs.readdirSync(dir).find(f => re.test(f) && /\.xlsx$/i.test(f)) : null;
  const fLeg = achar(/JANEIRO/i), fSal = achar(/Sall?amos/i);
  if (!XLSX || !fLeg || !fSal) pula('5 · arquivos reais (01-JANEIRO.26.xlsx e CTGP_Sállamos.xlsx)', !XLSX ? 'SheetJS não instalado' : 'defina ARQUIVOS_REAIS=<pasta com os dois .xlsx>');
  else {
    const arquivoDe = (nome, buf) => ({ name: nome, size: buf.length, arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) });
    const bufL = fs.readFileSync(path.join(dir, fLeg)), bufS = fs.readFileSync(path.join(dir, fSal)), E = amb152({});
    const ler = async (nome, buf) => E.Pagto17.interpretar((await E.Pagto17.lerArquivo(arquivoDe(nome, buf), XLSX)).sheets, { soBaixas: false, v1521: true });
    const relL = await ler(fLeg, bufL), relS = await ler(fSal, bufS);
    const saidas = [...relL.linhas, ...relS.linhas].map((s, i) => ({ ...s, id: s.id || 'r' + i }));
    /* gabarito independente (linhas brutas do Excel) — total por mês do Pago/Pagamento */
    const gabMes = {};
    { const wb = XLSX.read(bufS, { cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]], rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true }), H = rows[0].map(x => String(x ?? '').trim());
      const iS = H.indexOf('Status'), iV = H.indexOf('Valor Pago'), iD = H.indexOf('Data de Pagamento'), iC = H.indexOf('Conta Contábil');
      for (const r of rows.slice(1)) { if (String(r[iS]) !== 'Pago' || !(typeof r[iV] === 'number' && r[iV] > 0)) continue; if (/^7\.01\.05\b/.test(String(r[iC]))) continue; const t = String(r[iD]).trim(), m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t), iso = m ? m[3] + '-' + m[2] : t.slice(0, 7); gabMes[iso] = (gabMes[iso] || 0) + c100(r[iV]); } }
    { const wb = XLSX.read(bufL, { cellDates: true }), nome = wb.SheetNames.find(s => /^PGTO/i.test(s)), ws = wb.Sheets[nome]; let mr = 0, mc = 0; for (const k of Object.keys(ws)) { if (k[0] === '!') continue; const c = XLSX.utils.decode_cell(k); if (c.r > mr) mr = c.r; if (c.c > mc) mc = c.c; } ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: mr, c: mc } });
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true }), hi = rows.findIndex(r => r.some(c => String(c ?? '').trim() === 'Vlr Líquido')), H = rows[hi].map(x => String(x ?? '').trim());
      const iI = H.indexOf('Item'), iP = H.indexOf('Pagamento'), iV = H.indexOf('Vlr Líquido'), iIn = H.indexOf('Instruções');
      for (const r of rows.slice(hi + 1)) { if (!/^\d{3}-/.test(String(r[iI] ?? '')) || !(r[iP] instanceof Date) || typeof r[iV] !== 'number') continue; if (/baixa estornada/i.test(String(r[iIn] ?? ''))) continue; if (/^388-/.test(String(r[iI]))) continue; const iso = r[iP].toISOString().slice(0, 7); gabMes[iso] = (gabMes[iso] || 0) + c100(r[iV]); } }
    chk(`5 · leitor de produção: Legado ${relL.linhas.length} títulos + Sállamos ${relS.linhas.length} títulos pagos = ${saidas.length}`, relL.linhas.length > 2000 && relS.linhas.length > 15000 && saidas.every(s => s.tipo === 'pago'));
    const t0 = Date.now(), orc = {}, res = ORC154.gerar({ saidas, ipca: 4.5, contratos: [], contratosErro: 'sem contratos no teste', contasExcluir: [CONTA_REPASSE], agora: '2026-11-27T12:00:00Z' }), ap = ORC154.aplicar(orc, res, saidas, { contasExcluir: [CONTA_REPASSE] }), ms = Date.now() - t0;
    const R = res.meta.resumo, linhasN = Object.keys(res.linhas).length, json = JSON.stringify(orc), kb = Math.round(json.length / 1024);
    console.log('     (dados reais) linhas:', linhasN, '· classes:', JSON.stringify(R.linhas), '· meses com dados:', R.mesesCarregados.join(','), '· incompletos:', R.mesesIncompletos.join(','), '· média:', R.mesesMedia.join(','), '· orçamento:', kb, 'KB ·', ms, 'ms');
    chk('5 · Realizado 2026 por mês lido pelo motor = gabarito do Excel, ao centavo (Jan do Legado e mai–nov do Sállamos, sem o Repasse Credsystem)', R.realizadoPorMes.every((v, i) => c100(v) === (gabMes['2026-' + String(i + 1).padStart(2, '0')] || 0)), R.realizadoPorMes.map((v, i) => [i + 1, c100(v), gabMes['2026-' + String(i + 1).padStart(2, '0')] || 0]).filter(([, a, b]) => a !== b));
    chk('5 · meses: Jan e Mai–Nov com movimento; Fev–Abr e Dez sem movimento (média); Mai e Nov (cargas parciais, volume < 40% da mediana) tratados como incompletos', igual(R.mesesCarregados, [1, 5, 6, 7, 8, 9, 10, 11]) && R.mesesIncompletos.includes(5) && R.mesesIncompletos.includes(11) && !R.mesesIncompletos.includes(6) && !R.mesesIncompletos.includes(10) && [2, 3, 4, 12].every(m => R.mesesMedia.includes(m)), R);
    /* gabarito independente das linhas normais: re-calculado aqui, com o mesmo critério de meses, direto das Saídas lidas */
    const kc = s => ORC154.chaveConta(s.conta) + '#' + ORC154.chaveCentro(s.centro), porCel = {}, totM = Array(13).fill(0);
    for (const s of saidas) { if (/^7\.01\.05\b/.test(s.conta)) continue; const m = +s.date.slice(5, 7); if (s.date.slice(0, 4) !== '2026') continue; (porCel[kc(s)] ||= { conta: s.conta, centro: s.centro, m: Array(12).fill(0) }).m[m - 1] += s.valor; totM[m] += s.valor; }
    const carr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(m => totM[m] > 0), vs = carr.map(m => totM[m]).sort((a, b) => a - b), med = vs.length % 2 ? vs[(vs.length - 1) / 2] : (vs[vs.length / 2 - 1] + vs[vs.length / 2]) / 2, usav = carr.filter(m => totM[m] >= 0.4 * med);
    let confere = 0, difere = [], normais = 0;
    for (const [k, L] of Object.entries(res.linhas)) {
      if (L.classe !== 'normal') continue; normais++;
      const c = Object.values(porCel).find(x => kc(x) === ORC154.chaveConta(L.conta) + '#' + ORC154.chaveCentro(L.centro)); if (!c) { difere.push(['sem célula', k]); continue; }
      const media = usav.reduce((a, m) => a + c.m[m - 1], 0) / usav.length, esperado = c.m.map((v, i) => r2(Math.max(0, usav.includes(i + 1) ? v : media) * 1.045));
      if (igual(esperado, L.meses)) confere++; else if (difere.length < 3) difere.push([k, esperado, L.meses]);
    }
    chk(`5 · projeção das ${normais.toLocaleString('pt-BR')} linhas normais = gabarito recalculado fora do motor (sazonalidade do mês, média nos meses sem movimento/incompletos, +4,5%): ${confere.toLocaleString('pt-BR')} iguais`, normais > 500 && confere === normais, difere);
    const ob = Object.values(res.linhas).filter(l => l.classe === 'obras'), ac = Object.values(res.linhas).filter(l => l.classe === 'acordos'), al = Object.entries(res.linhas).filter(([, l]) => l.classe === 'aluguel');
    chk(`5 · Obras: ${ob.length} linhas (7.20.05, 4.26.08…) com o histórico real ignorado e R$ 0,00 nos 12 meses; Acordos de Aluguel: ${ac.length} linhas zeradas (sem lançamento de 2027, nada vem de 2026)`, ob.length >= 10 && ob.every(l => l.meses.every(v => v === 0)) && ac.length >= 5 && ac.every(l => l.meses.every(v => v === 0)), [ob.length, ac.length]);
    const semUltimo = al.filter(([, l]) => { const ms_ = Array(12).fill(0); saidas.forEach(s => { if (s.date.slice(0, 4) === '2026' && ORC154.chaveConta(s.conta) === ORC154.chaveConta(l.conta) && ORC154.chaveCentro(s.centro) === ORC154.chaveCentro(l.centro)) ms_[+s.date.slice(5, 7) - 1] += s.valor; }); let ult = 0; for (let i = 11; i >= 0; i--) if (ms_[i] > 0) { ult = r2(ms_[i]); break; } return !l.meses.every(v => v === ult); });
    chk(`5 · Aluguéis sem contrato (${al.length} linhas): último aluguel pago em 2026 repetido nos 12 meses e todas marcadas "sem contrato ativo"`, al.length >= 50 && semUltimo.length === 0 && al.every(([k]) => res.meta.linhas[k] && res.meta.linhas[k].sc === 1) && res.avisos.some(a => /Contratos de Locação não puderam ser lidos/.test(a)), [al.length, semUltimo.length]);
    const stCen = new Set(saidas.map(s => s.conta + '|||' + s.centro)).size;
    chk(`5 · centros unificados entre os dois ERPs: ${stCen.toLocaleString('pt-BR')} pares conta×centro brutos viram ${linhasN.toLocaleString('pt-BR')} linhas (nomes do Legado e do Sállamos juntos)`, linhasN <= stCen && linhasN > 500, [stCen, linhasN]);
    chk(`5 · orçamento gerado cabe no banco: ${kb.toLocaleString('pt-BR')} KB para ${(linhasN * 12).toLocaleString('pt-BR')} células; geração + gravação em ${ms} ms; volta do JSON idêntica`, kb < 6000 && ms < 20000 && igual(JSON.parse(json), orc) && ap.criadas === linhasN * 12, [kb, ms, ap]);
    const o2 = JSON.parse(json), r3 = ORC154.gerar({ saidas, ipca: 4.5, contratos: [], contratosErro: 'sem contratos no teste', contasExcluir: [CONTA_REPASSE], canon: res.meta.canon, agora: '2026-11-27T12:00:00Z' }); ORC154.aplicar(o2, r3, saidas, { contasExcluir: [CONTA_REPASSE] });
    chk('5 · regerar sobre os dados reais é idempotente (mesma base oficial, mesma meta)', JSON.stringify(o2) === json && JSON.stringify(r3.meta) === JSON.stringify(res.meta));
    /* compromisso futuro sobre dado real: primeira linha de Acordo e primeira linha normal */
    const rkAc = Object.keys(res.linhas).find(k => res.linhas[k].classe === 'acordos'), rkNo = Object.keys(res.linhas).find(k => res.linhas[k].classe === 'normal'), Lac = res.linhas[rkAc], Lno = res.linhas[rkNo];
    const novos = [{ id: 'fut1', date: '2027-08-20', conta: Lac.conta, centro: Lac.centro.replace(/^.*?(\d{2,3}\b)/, (m0) => m0), valor: 12345.67, tipo: 'previsto' }, { id: 'fut2', date: '2027-02-10', conta: Lno.conta, centro: Lno.centro, valor: 999.99, tipo: 'efetivo' }];
    const o3 = JSON.parse(json); ORC154.editar(o3, 2027, 9, rkNo, 4242);
    const sy = ORC154.sincronizar(o3, saidas.concat(novos), res.meta, { contasExcluir: [CONTA_REPASSE] });
    chk('5 · lançamento futuro sobre dado real: Acordo de Ago/2027 (R$ 12.345,67) e linha normal de Fev/2027 (R$ 999,99) entram nas células certas; a edição manual de Set (R$ 4.242) continua; o resto não muda', sy.alteradas >= 2 && o3['2027-08'][rkAc].p154.v === 12345.67 && o3['2027-02'][rkNo].p154.v === 999.99 && o3['2027-09'][rkNo].p154.v === 4242 && o3['2027-09'][rkNo].p154.t === 1 && o3['2027-03'][rkNo].p154.v === Lno.meses[2], [sy, o3['2027-08'][rkAc], o3['2027-02'][rkNo]]);
  }
}

console.log('\n' + OK.length + ' ok · ' + FAIL.length + ' falha(s)' + (PULOU.length ? ' · ' + PULOU.length + ' pulado(s)' : ''));
if (FAIL.length) { console.log('FALHARAM:\n - ' + FAIL.join('\n - ')); process.exit(1); }
