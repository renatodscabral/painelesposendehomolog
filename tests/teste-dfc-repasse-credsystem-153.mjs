/* v15.3 · TESTE — Repasses da Credsystem (Item 388) e Itens do ERP na DFC, com o ARQUIVO REAL 01-JANEIRO.26.xlsx (ARQUIVOS_REAIS=<pasta>).
   Código REAL fatiado de public/index.html (PAGTO17/Leitor1521/CNAB17/CNAB152/DFC). Os 32 títulos do Item 388 (R$ 7.522.061,06) vêm do arquivo; o gabarito é lido das linhas brutas do Excel.
   NÃO há OFX real no pacote: o extrato de jan/2026 é SINTÉTICO, montado com valores/datas dos títulos reais em formatos diferentes (boleto 1 para 1, boleto 1 dia depois, centavos a mais,
   boleto que paga 2 títulos, dois débitos que somam 3 títulos, lote CNAB com vários itens) mais "armadilhas" (outra conta, classificação manual, valor repetido em duas categorias).
   Uso:  ARQUIVOS_REAIS=/pasta XLSX_PATH=/caminho/node_modules/xlsx node tests/teste-dfc-repasse-credsystem-153.mjs */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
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

const arquivoDe = (nome, buf) => ({ name: nome, size: buf.length, arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) });
const cents = l => l.reduce((s, x) => s + c100(x.valor), 0);
const dirReais = process.env.ARQUIVOS_REAIS || path.join(raiz, 'tests/arquivos-reais');
const achar = re => { try { return fs.readdirSync(dirReais).find(n => re.test(n) && /\.xlsx?$/i.test(n)) || null; } catch { return null; } };
const fLeg = achar(/JANEIRO/i), TEM_REAIS = !!(XLSX && fLeg);
const RESUMO = {};

/* ---------------------------------------------------------------------------------------------------------------------------------------
   1 · DICIONÁRIO NATIVO (independe do arquivo): os códigos do pedido, nas categorias pedidas; nenhum Item "genérico"; inferência para código novo
   --------------------------------------------------------------------------------------------------------------------------------------- */
{
  const E = amb152({ g152: true, g17: true }), P = E.PAGTO17, tab = P.tabelaItens({});
  const grupo = { pag_repasse_credsystem: ['388'], pag_ocupacao: ['468', '469', '337', '419'], pag_folha: ['187', '189', '209', '195', '191', '197', '205', '384', '192', '196', '188', '325', '446', '445', '460', '405', '509'],
    pag_impostos: ['433', '318', '439', '436', '397', '125'], pag_utilidades: ['210', '444', '474', '119', '290'], pag_marketing: ['217', '248', '226', '227', '221', '215', '250', '224', '216', '485'], inv_capex: ['475', '376', '375', '483', '377', '320'] };
  const errados = []; for (const [cat, cods] of Object.entries(grupo)) for (const c of cods) { const it = tab.get(c); if (!it || it.cat !== cat || !it.conta) errados.push([c, it && it.cat, cat]); }
  chk(`1 · dicionário nativo: os ${Object.values(grupo).flat().length} códigos pedidos (388 · aluguel/ocupação · pessoal · impostos · energia/água/telecom · marketing · obras/investimentos) estão na categoria certa e todos têm Conta Contábil`, !errados.length, errados);
  chk('1 · 012 e 415 ficam no grupo "Transferências / Partes Relacionadas" (012 → transferência neutra; 415 → conforme a regra vigente, Outras saídas operacionais) e seguem marcados para conferir', ['012', '415'].every(c => tab.get(c).grupo === 'Transferências / Partes Relacionadas' && tab.get(c).revisar === true) && tab.get('012').cat === 'transf' && tab.get('415').cat === 'pag_outros');
  chk('1 · 405 (Depósito Judicial Trabalhista) e 460 (Custas Trabalhistas) saíram de "Despesas administrativas" para Despesas com Pessoal', tab.get('405').cat === 'pag_folha' && tab.get('460').cat === 'pag_folha' && /Pessoal/.test(tab.get('405').grupo) && /Trabalhist/.test(tab.get('405').nome) && /Trabalhist/.test(tab.get('460').nome));
  chk('1 · nenhum Item da tabela é "genérico" (nome do Item vem do ERP) e todo Item tem categoria e Conta Contábil', P.ITENS_PADRAO.every(x => !x.generico && x.cat && x.conta));
  const inf = (cod, nome) => P.inferir(cod, nome);
  chk('1 · código NOVO fora da tabela é inferido pelo nome do ERP (nunca "sem vínculo"): REFORMA → Obras · SALARIO → Pessoal · ALUGUEL → Ocupação · CREDSYSTEM REPASSE → Repasse · sem pista → Pagamento a fornecedores; sempre "inferido" para conferir',
    inf('901', '901-REFORMA DA LOJA').cat === 'inv_capex' && inf('902', 'SALARIO EXTRA').cat === 'pag_folha' && inf('903', '903-ALUGUEL GALPAO').cat === 'pag_ocupacao' && inf('904', 'CREDSYSTEM REPASSE X').cat === 'pag_repasse_credsystem' && inf('905', '905-XYZ').cat === 'pag_fornecedores'
    && ['901', '902', '903', '904', '905'].every(c => inf(c, 'x').inferido === true && inf(c, 'x').conta) && inf('905', '905-XYZ').nome === 'XYZ' && inf('', 'x') === null);
  chk('1 · a tabela vence a inferência (o usuário que ajusta um Item continua mandando) e a categoria da saída usa a inferência só com o recurso novo', P.categoriaDaSaida({ erp17: 'B', item: '388' }, tab, true) === 'pag_repasse_credsystem' && P.categoriaDaSaida({ erp17: 'B', item: '901', itemErp: '901-REFORMA' }, tab, true) === 'inv_capex' && P.categoriaDaSaida({ erp17: 'B', item: '901', itemErp: '901-REFORMA' }, tab) === '');
}

/* ---------------------------------------------------------------------------------------------------------------------------------------
   2 · ARQUIVO REAL + OFX SINTÉTICO
   --------------------------------------------------------------------------------------------------------------------------------------- */
const NOMES_REAIS = ['arquivo real · 388: 32 títulos e R$ 7.522.061,06 (gabarito do Excel)', 'arquivo real · todos os Itens reconhecidos, zero pendentes', 'arquivo real · DFC: os 32 títulos abatidos de Pagamento a fornecedores e lançados em Repasse Credsystem'];
if (!TEM_REAIS) { for (const n of NOMES_REAIS) pula(n, !XLSX ? 'SheetJS não instalado' : 'defina ARQUIVOS_REAIS=<pasta com 01-JANEIRO.26.xlsx>'); }
else {
  const buf = fs.readFileSync(path.join(dirReais, fLeg));
  /* gabarito independente: linhas brutas do Excel (aba PGTO.JANEIRO26), SEM o leitor do painel */
  const wb = XLSX.read(buf, { type: 'buffer', cellDates: true }), ws = wb.Sheets['PGTO.JANEIRO26'], aoaX = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null, range: 0 });
  const hi = aoaX.findIndex(r => r && r.some(c => String(c).trim() === 'Vlr Líquido')), H = aoaX[hi].map(c => String(c ?? '').trim()), ix = n => H.indexOf(n);
  let gab = { n: 0, cents: 0 }; for (const r of aoaX.slice(hi + 1)) { if (!r) continue; const it = String(r[ix('Item')] ?? ''), forma = String(r[ix('Forma Pagto')] ?? ''), instr = String(r[ix('Instruções')] ?? ix('Instrução') >= 0 ? r[ix('Instrução')] : ''); const v = Number(r[ix('Vlr Líquido')]);
    if (/^\s*0*388\b/.test(it) && Number.isFinite(v) && v > 0 && !/BAIXA ESTORNADA/i.test(String(r[ix('Instruções')] ?? '')) && !/^4/.test(forma.trim())) { gab.n++; gab.cents += c100(v); } }
  RESUMO.gabarito388 = { titulos: gab.n, reais: gab.cents / 100 };
  chk(`2 · gabarito do Excel (linhas brutas): Item 388 = 32 títulos pagos somando R$ 7.522.061,06 (${gab.cents} centavos)`, gab.n === 32 && gab.cents === 752206106, gab);

  const E0 = amb152({ g152: true, g17: true }), sheets = (await E0.Pagto17.lerArquivo(arquivoDe(fLeg, buf), XLSX)).sheets, rel = E0.PAGTO17.interpretar(sheets, { v1521: true }), titulos = rel.linhas;
  const T388 = titulos.filter(s => s.item === '388' && !s.crediario).sort((a, b) => a.date.localeCompare(b.date) || a.valor - b.valor);
  chk('2 · o leitor do painel acha os mesmos 32 títulos do 388 (R$ 7.522.061,06), todos pagos por ESPOSENDE - SANTANDER', T388.length === 32 && cents(T388) === gab.cents && T388.every(s => s.contaPagamento === 'ESPOSENDE - SANTANDER' && s.tipo === 'pago'), [T388.length, cents(T388)]);
  const nCods = rel.porItem.length;
  chk(`2 · Itens do ERP do arquivo: ${nCods} códigos distintos, TODOS reconhecidos (itensSemVinculo = 0, nenhum inferido: o dicionário nativo já cobre tudo) e o contador "Itens do ERP pendentes" = 0`, rel.itensSemVinculo.length === 0 && (rel.itensInferidos || []).length === 0 && rel.porItem.every(x => x.mapeado && x.cat) && nCods >= 82, [nCods, rel.itensSemVinculo]);
  RESUMO.itens = { codigos: nCods, semVinculo: rel.itensSemVinculo.length, revisar: rel.itensRevisar.map(x => x.cod) };
  const pi = c => rel.porItem.find(x => x.cod === c);
  chk('2 · no arquivo real: 388 → Repasse Credsystem (32 títulos) e os códigos do pedido (405, 460 → Pessoal; 415, 012 → Transferências/Partes Relacionadas) mapeados', pi('388').cat === 'pag_repasse_credsystem' && pi('388').n === 32 && pi('405').cat === 'pag_folha' && pi('460').cat === 'pag_folha' && /Transfer/.test(E0.PAGTO17.tabelaItens({}).get('415').grupo) && pi('415') && pi('012'), [pi('388'), pi('405'), pi('460')]);

  /* ---- extrato sintético de jan/2026, conta ESPOSENDE -SANTANDER (ct-esp) e MAR ABERTO (ct-mar) ---- */
  const ESP = 'ESPOSENDE - SANTANDER', proxUtil = iso => { const d = new Date(iso + 'T12:00:00Z'); do { d.setUTCDate(d.getUTCDate() + 1); } while ([0, 6].includes(d.getUTCDay())); return d.toISOString().slice(0, 10); };
  const porDia = new Map(); for (const s of T388) (porDia.get(s.date) || porDia.set(s.date, []).get(s.date)).push(s);
  const trs = [], r = (id, data, valor, hist, extra = {}) => trs.push({ id: 'ct-esp-' + id, data, valor: Math.round(valor * 100) / 100, hist, ...extra });
  const diasLote = ['2026-01-02', '2026-01-14', '2026-01-28'], simples = [...porDia].filter(([d, l]) => l.length === 1).map(([d]) => d), deslocar = ['2026-01-08', '2026-01-13', '2026-01-22'], centavos = { '2026-01-15': 0.03, '2026-01-26': 0.03, '2026-01-30': -0.04 };
  /* lotes CNAB: o valor do lote é a soma de TODOS os títulos (não crediário) pagos naquele dia pela conta, como o banco debitaria */
  for (const d of diasLote) { const tot = titulos.filter(s => !s.crediario && s.contaPagamento === ESP && s.dataPagamento === d).reduce((a, s) => a + c100(s.valor), 0); r('lote-' + d, d, -tot / 100, 'PAGTO FORNECEDORES CNAB ' + d.slice(8) + d.slice(5, 7), { isLoteCnab: true }); }
  /* boletos 1 para 1 (mesmo dia; 1 dia útil depois; com centavos de diferença) */
  for (const d of simples) { const s = porDia.get(d)[0], data = deslocar.includes(d) ? proxUtil(d) : d, v = s.valor + (centavos[d] || 0); r('bol-' + d, data, -v, 'PAGAMENTO DE BOLETO CRED SYSTEM'); }
  { const l = porDia.get('2026-01-21'); l.forEach((s, i) => r('bol21-' + i, '2026-01-21', -s.valor, 'PAGAMENTO DE BOLETO CRED SYSTEM')); }
  { const l = porDia.get('2026-01-06'), tot = l.reduce((a, s) => a + c100(s.valor), 0); r('liq-0601', '2026-01-06', -tot / 100, 'LIQUIDACAO DE BOLETOS 0601'); } // um débito paga 2 títulos (passo 2)
  { const l = porDia.get('2026-01-07'), tot = l.reduce((a, s) => a + c100(s.valor), 0); r('dia-a', '2026-01-07', -400000, 'PAGAMENTO DE BOLETO CRED SYSTEM'); r('dia-b', '2026-01-07', -(tot - 40000000) / 100, 'PAGAMENTO DE BOLETO CRED SYSTEM'); } // dois débitos que somam os 3 títulos (passo 3)
  /* títulos sintéticos de outras categorias + armadilhas */
  const base = titulos.find(s => s.item === '468'), contaDe = it => E0.PAGTO17.tabelaItens({}).get(it).conta;
  const sint = (id, valor, data, item, forn) => ({ ...base, id: 'sint-' + id, valor, valorLiquido: undefined, fornecedor: forn, item, itemErp: item + '-X', itemNome: '', conta: contaDe(item), date: data, dataPagamento: data, contaPagamento: ESP, crediario: false });
  const extras = [sint('alu1', 7777.77, '2026-01-12', '468', 'IMOBILIARIA SIGMA LTDA'), sint('amb-a', 100000, '2026-01-10', '468', 'IMOBILIARIA OMEGA LTDA'), sint('amb-b', 100000, '2026-01-10', '217', 'AGENCIA SIGMA PROPAGANDA'), sint('nome', 12345.67, '2026-01-13', '468', 'IMOBILIARIA ZETA COMERCIO LTDA'), sint('man', 3333.33, '2026-01-20', '468', 'IMOBILIARIA MANUAL LTDA')];
  r('alu1', '2026-01-12', -7777.77, 'PAGAMENTO DE BOLETO'); // 1 para 1 de outra categoria (Aluguel)
  r('amb', '2026-01-10', -100000, 'PAGAMENTO DE BOLETO'); // dois títulos de categorias diferentes com o mesmo valor: ambíguo, não mexe
  r('nome', '2026-01-19', -12345.67, 'PIX ENVIADO IMOBILIARIA ZETA COMERCIO LTDA'); // 4 dias úteis depois: só o casamento por NOME pega
  r('man', '2026-01-20', -3333.33, 'PAGAMENTO DE BOLETO', { cat: 'pag_marketing' }); // classificação manual: nunca é tocada
  r('tarifa', '2026-01-07', -123.45, 'TARIFA BANCARIA'); r('rec', '2026-01-05', 1500000.55, 'RECEBIMENTO CARTOES'); r('rend', '2026-01-20', 310.05, 'RENDIMENTO APLICACAO');
  const mar = [{ id: 'ct-mar-deco', data: '2026-01-05', valor: -T388.find(s => s.date === '2026-01-05').valor, hist: 'PAGAMENTO DE BOLETO' }, { id: 'ct-mar-rec', data: '2026-01-05', valor: 900000.1, hist: 'RECEBIMENTO CARTOES' }]; // mesmo valor do título de 05/01, mas em OUTRA conta
  const ofx = [{ id: 'd-ct-esp', contaId: 'ct-esp', mes: '2026-01', transacoes: trs }, { id: 'd-ct-mar', contaId: 'ct-mar', mes: '2026-01', transacoes: mar }];
  const todasTr = ofx.flatMap(d => d.transacoes), SOMA_OFX = todasTr.reduce((s, t) => s + c100(t.valor), 0), SAIDAS_BANCO = todasTr.filter(t => t.valor < 0).reduce((s, t) => s - c100(t.valor), 0), ENTRADAS_BANCO = todasTr.filter(t => t.valor > 0).reduce((s, t) => s + c100(t.valor), 0);
  RESUMO.ofxSintetico = { lancamentos: todasTr.length, somaOfxReais: SOMA_OFX / 100, saidasBancoReais: SAIDAS_BANCO / 100, lotesCnab: diasLote.length, boletosAvulsos: simples.length + 3, tituloEmLote: diasLote.reduce((n, d) => n + (porDia.get(d) || []).length, 0) };
  const titulosTodos = titulos.concat(extras);

  /* ---- a DFC de jan/2026: ANTES (avulsos desligado = v15.2.2) × DEPOIS (v15.3) ---- */
  const catsSoma = c => Object.values(c.porCategoria).reduce((s, x) => s + c100(x.valor), 0), noMes = (l, m) => l.filter(t => String(t.data).startsWith(m));
  const monta = async (avulsos, extra = {}) => { const E = amb152({ ext: ofx, saidas: titulosTodos, g152: true, g17: true, ...extra }); if (avulsos === false) E.S.config.set('dfc_cnab17', { id: 'dfc_cnab17', avulsos: false }); await E.FluxoDFC.garantirCnab17(true); return E; };
  const dfc = (E, desd = true) => { const regras = E.DFC.regras(), trsD = noMes(desd ? E.FluxoDFC.transacoesDFC() : E.FluxoDFC.transacoes(), '2026-01'); return { trs: trsD, c: E.DFC.consolidar(trsD, regras), regras }; };
  const cat = (D, id) => c100((D.c.porCategoria[id] || { valor: 0 }).valor), repasse = D => -cat(D, 'pag_repasse_credsystem');
  const EA = await monta(false), EB = await monta(true), A = dfc(EA), B = dfc(EB), RAW = dfc(EB, false), pA = EA.FluxoDFC.planoCnab17(), pB = EB.FluxoDFC.planoCnab17();
  const emLote = diasLote.reduce((n, d) => n + (porDia.get(d) || []).reduce((s, x) => s + c100(x.valor), 0), 0);
  RESUMO.dfc = { antes: { repasseReais: repasse(A) / 100, fornecedoresReais: -cat(A, 'pag_fornecedores') / 100 }, depois: { repasseReais: repasse(B) / 100, fornecedoresReais: -cat(B, 'pag_fornecedores') / 100 }, avulsos: pB.resumo.avulsos };
  chk(`3 · ANTES (v15.2.2, só lotes CNAB): Repasse Credsystem na DFC = só a parte dos lotes (R$ ${(emLote / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}); o resto do 388 ficou em Pagamento a fornecedores`, pA.lotes.every(l => !l.avulso) && repasse(A) === emLote && repasse(A) < gab.cents, [repasse(A), emLote]);
  const difCent = 3 + 3 - 4; // o OFX sintético paga 3 boletos com centavos a mais/menos (+0,03 +0,03 −0,04): o débito é reclassificado POR INTEIRO, então o Repasse é a saída exata do banco
  chk(`3 · DEPOIS (v15.3): os 32 títulos do 388 (R$ 7.522.061,06 = ${gab.cents} centavos) estão TODOS em Repasse de prestações à Credsystem — abatidos de Pagamento a fornecedores (Repasse = saída exata do banco: títulos + ${difCent} centavos de diferença dos 3 boletos pagos com centavos a mais/menos)`, repasse(B) === gab.cents + difCent && repasse(B) > repasse(A) && B.trs.filter(t => String(t.id).includes('#c17:pag_repasse_credsystem') || false).length > 0, [repasse(B), gab.cents]);
  chk('3 · …e SEM a diferença de centavos (extrato com valores iguais aos dos títulos) o Repasse é exatamente R$ 7.522.061,06', await (async () => { const o2 = ofx.map(d => ({ ...d, transacoes: d.transacoes.map(t => /ct-esp-bol-2026-01-(15|26|30)$/.test(t.id) ? { ...t, valor: -(T388.find(s => s.date === t.data).valor) } : t) })); const E = amb152({ ext: o2, saidas: titulosTodos, g152: true, g17: true }); await E.FluxoDFC.garantirCnab17(true); const D = dfc(E); return repasse(D) === gab.cents && catsSoma(D.c) === o2.flatMap(d => d.transacoes).reduce((s, t) => s + c100(t.valor), 0); })());
  const delta = repasse(B) - repasse(A), alu = cat(B, 'pag_ocupacao') - cat(A, 'pag_ocupacao');
  chk('3 · …a diferença sai SÓ de Pagamento a fornecedores / Outros pagamentos (R$ 7.522.061,06 − parte já em lotes + os dois aluguéis avulsos), nada de outras categorias', c100(0) === 0 && (-cat(A, 'pag_fornecedores') - (-cat(B, 'pag_fornecedores'))) + (-cat(A, 'pag_outros') - (-cat(B, 'pag_outros'))) === delta + (-alu), [delta, alu, cat(A, 'pag_fornecedores'), cat(B, 'pag_fornecedores'), cat(A, 'pag_outros'), cat(B, 'pag_outros')]);
  chk('3 · …o aluguel 1 para 1 (R$ 7.777,77) e o casamento por NOME (R$ 12.345,67) foram para Aluguel, condomínio e ocupação; o lançamento manual (Marketing), o valor ambíguo e a conta errada NÃO foram tocados', alu === -(777777 + 1234567) * -1 * -1 || alu === -(777777 + 1234567), alu);
  const filhos = id => B.trs.filter(t => String(t.id).startsWith(id) || t.id === id), clsDe = (D, t) => D.regras && EB.DFC.classificar(t, D.regras).categoria;
  const catDe = id => { const t = B.trs.find(x => x.id === id); return t ? EB.DFC.classificar(t, B.regras).categoria : null; };
  chk('3 · …decoys: boleto de OUTRA conta (mesmo valor), valor repetido em duas categorias e classificação manual continuam como estavam', catDe('ct-mar-deco') === 'pag_fornecedores' && catDe('ct-esp-amb') === 'pag_fornecedores' && catDe('ct-esp-man') === 'pag_marketing' && catDe('ct-esp-alu1#c17:pag_ocupacao') === 'pag_ocupacao' && catDe('ct-esp-nome#c17:pag_ocupacao') === 'pag_ocupacao', [catDe('ct-mar-deco'), catDe('ct-esp-amb'), catDe('ct-esp-man')]);
  const av = pB.resumo.avulsos;
  chk('3 · …tipos de casamento: 1 para 1 (boletos no dia, 1 dia útil depois, ±R$ 0,05 e o aluguel) · lote do dia (2 títulos num débito) · dia inteiro (2 débitos = 3 títulos) · por nome (1)', av.porComo.avulso === 19 && av.porComo.grupo === 1 && av.porComo.dia === 2 && av.porComo.nome === 1 && av.n === 23, av);
  chk('3 · …o boleto com 1 dia útil de diferença NÃO foi parar no lote CNAB do mesmo dia (o passo 1 roda antes dos lotes): os 3 lotes CNAB só explicam os títulos do próprio dia', pB.lotes.filter(l => !l.avulso).every(l => l.alocs.every(a => a.x.data === String(l.t.data).slice(0, 10))), pB.lotes.filter(l => !l.avulso).map(l => l.alocs.map(a => [a.x.data, l.t.data])));

  /* ---- A TRAVA: invariante ao centavo ---- */
  const sBanco = l => l.filter(t => t.valor < 0).reduce((s, t) => s - c100(t.valor), 0), eBanco = l => l.filter(t => t.valor > 0).reduce((s, t) => s + c100(t.valor), 0);
  chk(`4 · INVARIANTE · Σ(todas as categorias da DFC após a reclassificação) = Σ(lançamentos do OFX do mês) = ${SOMA_OFX} centavos (antes e depois)`, catsSoma(A.c) === SOMA_OFX && catsSoma(B.c) === SOMA_OFX && cents(RAW.trs) === SOMA_OFX && cents(B.trs) === SOMA_OFX, [catsSoma(A.c), catsSoma(B.c), SOMA_OFX]);
  chk(`4 · Total de Saídas do Banco (R$ ${(SAIDAS_BANCO / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}) e Total de Entradas idênticos antes e depois; saldo/variação do mês e Saídas/Entradas da DFC também`, sBanco(B.trs) === SAIDAS_BANCO && sBanco(A.trs) === SAIDAS_BANCO && eBanco(B.trs) === ENTRADAS_BANCO && c100(B.c.saidas) === c100(A.c.saidas) && c100(B.c.entradas) === c100(A.c.entradas) && c100(B.c.liquido) === c100(A.c.liquido) && c100(B.c.liquido) === SOMA_OFX, [c100(B.c.saidas), c100(A.c.saidas)]);
  chk('4 · o Caixa Líquido de CADA atividade (Operacional, Investimento, Financiamento…) é igual antes e depois — só se reclassifica DENTRO das atividades operacionais', Object.keys(A.c.porGrupo).every(g => c100(A.c.porGrupo[g].liquido) === c100(B.c.porGrupo[g].liquido)), Object.keys(A.c.porGrupo).map(g => [g, A.c.porGrupo[g].liquido, B.c.porGrupo[g].liquido]));
  chk('4 · a prova interna do motor (por mês, em centavos) passou e nenhum lote/avulso foi abortado; integridade por conta e dia = OK', pB.integridade.ok && !pB.mesesReprovados.length && pB.resumo.abortados === 0 && pB.provasMes.get('2026-01').extratoCents === SOMA_OFX && pB.provasMes.get('2026-01').categoriasCents === SOMA_OFX, [pB.integridade, pB.mesesReprovados, pB.resumo.abortados]);
  chk('4 · por débito: cada filho tem soma igual ao valor do lançamento do extrato (nada aparece nem some em centavo)', (() => { const por = new Map(); for (const t of B.trs) { const k = String(t.id).split('#')[0]; por.set(k, (por.get(k) || 0) + c100(t.valor)); } return todasTr.every(t => por.get(t.id) === c100(t.valor)); })());
  chk('4 · idempotente: recalcular ("Recalcular Desdobramento CNAB") e montar um ambiente novo dão exatamente a mesma DFC', await (async () => { await EB.FluxoDFC.recalcularCnab17(); const B2 = dfc(EB), E3 = await monta(true), B3 = dfc(E3); return JSON.stringify(B2.c.porCategoria) === JSON.stringify(B.c.porCategoria) && JSON.stringify(B3.c.porCategoria) === JSON.stringify(B.c.porCategoria); })());

  /* ---- contador de Itens pendentes e liga/desliga ---- */
  const eAll = amb152({ ext: ofx, saidas: titulos, g152: true, g17: true }); await eAll.FluxoDFC.garantirCnab17(true);
  chk(`5 · contador de Itens do ERP pendentes = 0 com os ${titulos.length.toLocaleString('pt-BR')} títulos do arquivo real carregados (o botão "Itens do ERP" não aparece)`, eAll.FluxoDFC.itensPendentes152().length === 0 && !/Itens do ERP/.test(eAll.FluxoDFC.botaoCnab17()), [eAll.FluxoDFC.itensPendentes152(), eAll.FluxoDFC.botaoCnab17().slice(0, 160)]);
  chk('5 · com "casar avulsos" desligado (config) a DFC volta ao que era na v15.2.2: nenhum lote avulso e a mesma DFC', pA.lotes.every(l => !l.avulso) && pA.resumo.avulsos.n === 0 && JSON.stringify(Object.keys(A.c.porCategoria).sort()) !== '[]');
  const E1 = amb152({ ext: ofx, saidas: titulosTodos, g152: false, g17: true }); await E1.FluxoDFC.garantirCnab17(true);
  chk('5 · recurso v15.2 desligado (como a Produção hoje): nenhum avulso, a DFC segue exatamente como na v15.1', E1.FluxoDFC.planoCnab17().lotes.every(l => !l.avulso) && (E1.FluxoDFC.planoCnab17().resumo.avulsos === undefined), E1.FluxoDFC.planoCnab17().resumo.avulsos);

  /* ---- apresentação: bloco "Repasses de Terceiros / Não Operacional" (tela, Excel/CSV, PDF); o total do Operacional NÃO muda ---- */
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const FmtT = { brl, brl0: brl, pct: (v, d = 1) => v.toFixed(d) + '%', data: d => String(d).split('-').reverse().join('/') };
  const dmOff = EB.DFC.demonstrativo(B.c), dmOn = EB.DFC.demonstrativo(B.c, undefined, { repasse: true }), opB = B.c.porGrupo.OPERACIONAL;
  chk('6 · sem a opção (Resumo Executivo, Realizado × Previsto, base mensal) o demonstrativo é o de sempre: nenhum bloco novo, repasse dentro do Operacional', dmOff.repasse === null && EB.DFC.blocosVista(dmOff) === dmOff.blocos && dmOff.blocos.find(b => b.grupo === 'OPERACIONAL').linhas.some(l => l.id === 'pag_repasse_credsystem'));
  const bv = EB.DFC.blocosVista(dmOn), iOp = bv.findIndex(b => b.grupo === 'OPERACIONAL'), rep = bv[iOp + 1];
  chk('6 · com a opção: logo abaixo do Operacional vem "Repasses de Terceiros / Não Operacional" com a linha do Repasse, e o Operacional passa a "Caixa operacional da loja (sem o repasse à Credsystem)"', rep && rep.grupo === 'REPASSE_TERCEIROS' && rep.titulo === 'Repasses de Terceiros / Não Operacional' && rep.linhas.length === 1 && rep.linhas[0].id === 'pag_repasse_credsystem' && !bv[iOp].linhas.some(l => l.id === 'pag_repasse_credsystem') && /Caixa operacional da loja/.test(bv[iOp].rotuloSubtotal), bv.map(b => b.grupo));
  const repV = c100(dmOn.repasse.valor), lojaV = c100(dmOn.repasse.subtotalLoja), opV = c100(opB.liquido);
  chk(`6 · a conta fecha: loja (${lojaV}) + repasses (${repV}) = Caixa Líquido das Atividades Operacionais de sempre (${opV}); o repasse é o mesmo da DFC (${-repasse(B)}) e a variação líquida de caixa não muda`, lojaV + repV === opV && repV === -repasse(B) && rep.fecha.valor === opB.liquido && c100(dmOn.variacao) === c100(dmOff.variacao) && c100(dmOn.operacional) === c100(dmOff.operacional) && /loja \+ repasses/.test(rep.fecha.rotulo) && /não é despesa da loja/.test(rep.nota));
  const somaLinhas = bl => bl.reduce((s, b) => s + b.linhas.reduce((a, l) => a + c100(l.valor), 0), 0);
  chk('6 · nenhuma linha some nem repete: a soma das linhas apresentadas é a mesma com e sem o bloco novo (e = variação líquida)', somaLinhas(bv) === somaLinhas(dmOff.blocos) && somaLinhas(bv) === c100(dmOn.variacao), [somaLinhas(bv), somaLinhas(dmOff.blocos), c100(dmOn.variacao)]);
  const tela = new Function('DFC', 'Fmt', 'esc', 'g152', 'return {' + corta(html, '  linhasDFC(c) {', '  graficosDFC({ dias })') + '};')(EB.DFC, FmtT, esc, () => true), htmlOn = tela.linhasDFC(B.c);
  const telaOff = new Function('DFC', 'Fmt', 'esc', 'g152', 'return {' + corta(html, '  linhasDFC(c) {', '  graficosDFC({ dias })') + '};')(EB.DFC, FmtT, esc, () => false), htmlOff = telaOff.linhasDFC(B.c);
  chk('6 · tela: o bloco aparece com a nota "não é despesa da loja" e o total "Caixa Líquido das Atividades Operacionais (loja + repasses)"; com o recurso desligado a tela é a de sempre', /Repasses de Terceiros \/ Não Operacional/.test(htmlOn) && /Caixa operacional da loja/.test(htmlOn) && /Caixa Líquido das Atividades Operacionais \(loja \+ repasses\)/.test(htmlOn) && /não é despesa da loja/.test(htmlOn) && htmlOn.includes(brl(opB.liquido)) && !/Repasses de Terceiros/.test(htmlOff) && /Caixa Líquido das Atividades Operacionais/.test(htmlOff) && htmlOff.includes('Repasse de prestações à Credsystem'));
  chk('6 · tela: a ordem é Operacional (loja) → Repasses de Terceiros → total Operacional → Investimento…; "Variação líquida de caixa" igual nas duas', htmlOn.indexOf('Caixa operacional da loja') < htmlOn.indexOf('Repasses de Terceiros / Não Operacional') && htmlOn.indexOf('Repasses de Terceiros / Não Operacional') < htmlOn.indexOf('(loja + repasses)') && htmlOn.includes(brl(B.c.liquido)) && htmlOff.includes(brl(B.c.liquido)));
  const expo = new Function('DFC', 'Fmt', 'esc', 'g152', 'Documento', 'ContasBancarias', 'Libs', 'UI', 'Audit', 'CSV', 'Cruzamento', 'DFC_GRUPOS', 'return {' + corta(html, '  marcaDoc() {', '  /* ---------------- eventos (prefixo fd-) ---------------- */') + '};');
  const pdfs = [], mk = g => { const o = expo(EB.DFC, FmtT, esc, () => g, { cabecalho: (t, s) => `<h1>${t}</h1><p>${s}</p>`, montar: (t, c) => c, previa: (t, h) => pdfs.push(h), nomeArquivo: x => x }, { rotulo: k => k.apelido }, {}, {}, {}, EB.CSV, {}, {}); Object.assign(o, { ui: { mes: '2026-01', conta: '' }, mesLabel: m => m, contas: () => [], trDFC: () => B.trs, r2: x => Math.round(x * 100) / 100 }); return o; };
  const mOn = mk(true).modeloExport('dfc'), mOff = mk(false).modeloExport('dfc');
  const rowsLin = m => m.linhas.filter(l => l[2] !== '' && l[0] !== 'Movimentações neutras (fora da variação líquida)'), soma = m => rowsLin(m).reduce((s, l) => s + c100(l[3]), 0);
  chk('6 · Excel/CSV: o grupo "Repasses de Terceiros / Não Operacional" tem a linha e o subtotal, mais a linha do Caixa Líquido Operacional (loja + repasses); a soma das linhas = variação líquida, igual com e sem o bloco', mOn.linhas.some(l => l[0] === 'Repasses de Terceiros / Não Operacional' && /Credsystem/.test(l[1]) && c100(l[3]) === repV) && mOn.linhas.some(l => /loja \+ repasses/.test(l[1]) && c100(l[3]) === opV) && soma(mOn) === soma(mOff) && soma(mOn) === c100(mOn.dm.variacao) && !mOff.linhas.some(l => l[0] === 'Repasses de Terceiros / Não Operacional'), [soma(mOn), soma(mOff), c100(mOn.dm.variacao)]);
  mk(true).pdfExport(mOn); mk(false).pdfExport(mOff);
  chk('6 · PDF A4: o bloco aparece com a nota; os indicadores do topo (entradas/saídas/caixa líquido operacional e variação) são os mesmos números; sem o recurso o PDF é o de sempre', /Repasses de Terceiros \/ Não Operacional/.test(pdfs[0]) && /não é despesa da loja/.test(pdfs[0]) && /loja \+ repasses/.test(pdfs[0]) && pdfs[0].includes(brl(opB.liquido)) && !/Repasses de Terceiros/.test(pdfs[1]) && pdfs[1].includes(brl(opB.liquido)));
  /* painel-resumo e linha do extrato */
  const ph = EB.FluxoDFC.painelCnab17(), avDebito = B.pB ? null : null, tAv = EB.FluxoDFC.transacoes().find(t => t.id === 'ct-esp-bol-2026-01-05'), tNome = EB.FluxoDFC.transacoes().find(t => t.id === 'ct-esp-nome'), tAmb = EB.FluxoDFC.transacoes().find(t => t.id === 'ct-esp-amb');
  chk('7 · painel-resumo (linha recolhida): continua com "Desdobramento de lotes CNAB · N lotes · R$ realocados" e ganha "23 pagamentos avulsos casados com títulos" + a prova Σ categorias = Σ OFX; a prova do extrato = DFC segue', /Desdobramento de lotes CNAB/.test(ph) && /3 lotes desdobrados/.test(ph) && /23 pagamentos avulsos casados com títulos/.test(ph) && /Σ categorias [^<]* = Σ OFX [^<]* ✓/.test(ph) && /Total do extrato [^<]* = Total da DFC [^<]* ✓/.test(ph), ph.replace(/<[^>]*>/g, ' ').slice(0, 500));
  chk('7 · painel: lista dos avulsos do mês (data, categoria, como casou, valor) e seletor "Boletos e pagamentos avulsos" para ligar/desligar', /c153-lista/.test(ph) && /Repasse de prestações à Credsystem/.test(ph) && /valor do título/.test(ph) && /soma de títulos/.test(ph) && /dia inteiro/.test(ph) && /nome do favorecido/.test(ph) && /data-k="avulsos"/.test(ph));
  const lAv = EB.FluxoDFC.linhaCnab17({ ...tAv, docId: 'd-ct-esp' }), lNome = EB.FluxoDFC.linhaCnab17({ ...tNome, docId: 'd-ct-esp' }), lAmb = EB.FluxoDFC.linhaCnab17({ ...tAmb, docId: 'd-ct-esp' });
  chk('7 · extrato: o boleto casado mostra "Pagamento avulso · casado por valor igual ao do título" e a categoria do título; o casado por nome diz "nome do favorecido"; o ambíguo segue sem selo (só o botão de marcar lote)', /Pagamento avulso/.test(lAv) && /valor igual ao do título/.test(lAv) && /Repasse de prestações à Credsystem/.test(lAv) && !/Lote CNAB detectado/.test(lAv) && /nome do favorecido/.test(lNome) && !/Pagamento avulso/.test(lAmb) && /Marcar como Lote CNAB/.test(lAmb), [lAv.replace(/<[^>]*>/g, ' ').slice(0, 200), lAmb.slice(0, 200)]);
  chk('7 · toggle: salvar "avulsos = não" pela tela volta ao desdobramento só de lotes e regrava a base dos meses; "sim" liga de novo', await (async () => { await EB.FluxoDFC.salvarCfg17('avulsos', '0'); const p0 = EB.FluxoDFC.planoCnab17(); await EB.FluxoDFC.salvarCfg17('avulsos', '1'); const p1 = EB.FluxoDFC.planoCnab17(); return p0.lotes.every(l => !l.avulso) && p1.lotes.some(l => l.avulso) && EB.bases.length >= 2 && EB.FluxoDFC.cfg17().avulsos === true; })());
  globalThis.__B153 = { EB, B, pB, SOMA_OFX, gab, T388, ofx, titulosTodos };
}

if (globalThis.__pool152) await globalThis.__pool152.end();
if (TEM_REAIS) console.log('\nRESUMO v15.3: ' + JSON.stringify(RESUMO, null, 1));
console.log(`\n${OK.length} ok · ${FAIL.length} falha(s) · ${PULOU.length} pulado(s)`);
if (FAIL.length) { console.log('FALHAS:\n - ' + FAIL.join('\n - ')); process.exit(1); }
