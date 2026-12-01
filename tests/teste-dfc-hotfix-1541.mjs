/* v15.4.1 · HOTFIX DA DFC — testes de unidade do CÓDIGO REAL do painel (public/index.html) em contexto isolado do Node, com a massa de produção (40.734 lançamentos OFX × 18.615 saídas).
   Cobre: (1) regra mais específica × genérica, trava, chave desligada, selo (termo/posição); (2) casamento de avulsos: protege regra do usuário e mercadoria, 388 = R$ 7.522.061,06;
   (3) planejar síncrono == cooperativo (fatias ≤ 100 ms); (4) Hot1541: lista do mês síncrona == cooperativa, KPIs por diferença == reconsolidação, debounce de 1,2 s num lote só.
   Uso: node tests/teste-dfc-hotfix-1541.mjs */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const { gerarMassa } = require(path.join(aqui, 'estresse-dfc-1541/massa.cjs'));
const html = fs.readFileSync(path.join(aqui, '../public/index.html'), 'utf8');
const corta = (ini, fim) => { const a = html.indexOf(ini), b = html.indexOf(fim, a + ini.length); if (a < 0 || b < 0) throw new Error('bloco não encontrado: ' + ini.slice(0, 60)); return html.slice(a, b); };
let ok = 0, falhas = 0; const chk = (nome, cond, det = '') => { if (cond) { ok++; console.log('  ✔', nome); } else { falhas++; console.log('  ✘', nome, det); } };

const parcCod = corta('const Parc11 = {', 'const PartesContratuais11 = {');
const ofxCod = corta('const OFX = {', '/* ======================= CONTAS (de-para)');
const csvCod = corta('const CSV = {', '/**\n * WhatsApp (camada Util)');
const dfcCod = corta('const DFC_GRUPOS = {', '/* ============================ IEO ============================ */');
const prevCod = corta('/** Conta contábil do FCX → categoria de saída da DFC, pelo prefixo do código', 'const Cruzamento = {');
const diasUteisCod = html.slice(html.indexOf('const DiasUteis = {'), html.indexOf('\n};\n', html.indexOf('const DiasUteis = {')) + 4);
const cnabMotor = corta('const CNAB17 = {', '/* =====================================================================\n   v14.17 · FRENTE 2 · DESDOBRAMENTO CNAB — TELA');
const cnab152 = corta('const CNAB152 = {', "if (typeof window !== 'undefined') window.CNAB152 = CNAB152;");
const adq151 = corta('const ADQ151 = {', '/* ---------------- dados brutos só em memória');
const hotCod = corta('const Hot1541 = {', 'Object.assign(FluxoDFC, {\n  _o1541');

/* guarda estática: Cruzamento.calcular usa `tr` em `semRealizado` — a variável tem de ser declarada ANTES do uso (o cache da consolidação não pode removê-la; já quebrou o painel uma vez) */
{
  const corpo = corta('  calcular(mes, hoje = Datas.hojeISO()) {\n    const r2 = n =>', '\n  },\n};'), iDecl = corpo.search(/const tr = FluxoDFC\.trDFC\(\)\.filter\(/), iUso = corpo.indexOf('semRealizado: !tr.length');
  chk('Cruzamento.calcular: `tr` é declarada antes de `semRealizado: !tr.length` e a consolidação em memória (consMes1541) continua valendo', iDecl > 0 && iUso > iDecl && /consMes1541\(mes, '', true\)\) \|\| DFC\.consolidar\(tr, DFC\.regras\(\)\)/.test(corpo), `decl=${iDecl} uso=${iUso}`);
}

/* ---------- ambiente de teste ---------- */
const m = gerarMassa(), regrasUsuario = m.regrasUsuario;
const docs = m.partes.map(p => ({ id: p.id, ...p.dados }));
let cfg = null, versoes = {}, salvos = [], bases = [], renders = 0, falharSalvar = 0, ocupado = 0, bumpExterno = 0;
const Repo = {
  prontas: new Set(['config', 'extratos']),
  get: (col, id) => col === 'config' && id === 'dfc' ? cfg : col === 'extratos' ? docs.find(d => d.id === id) || null : null,
  todos: col => col === 'extratos' ? docs : [],
  versao: col => versoes[col] || 0,
  async salvar(col, id, dados, meta) { if (falharSalvar > 0) { falharSalvar--; throw new Error('sem conexão'); } const i = docs.findIndex(d => d.id === id); salvos.push({ col, id, n: (dados.transacoes || []).length, meta, t: Date.now() }); if (i >= 0) docs[i] = { id, ...dados }; versoes[col] = (versoes[col] || 0) + 1 + bumpExterno; },
};
const g = n => () => ({ g04: true, g05: false, g09: true, g11: false, g13: true, g17: true, g18: false, g152: true }[n]);
const MotorConciliacao = { somaDias: (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); } };
const stubs = {
  esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), sleep: ms => new Promise(r => setTimeout(r, ms)),
  App: { render() { renders++; }, agendarRender() { } }, UI: { toast() { }, alerta() { } }, Sync: { ocupado(b) { ocupado += b ? 1 : -1; } }, Auth: { can: () => true }, Fmt: { num: x => String(x) },
  FluxoDFC: { ui: { conta: '' }, mesLabel: x => x, atualizarBaseDFC: async ms => { bases.push([...ms]); } },
};
const E = new Function('MotorConciliacao', 'Repo', 'g04', 'g05', 'g09', 'g11', 'g13', 'g17', 'g18', 'g152', 'esc', 'sleep', 'App', 'UI', 'Sync', 'Auth', 'Fmt', 'FluxoDFC',
  parcCod + '\n' + csvCod + '\n' + ofxCod + '\n' + diasUteisCod + '\n' + dfcCod + '\n' + prevCod + '\n' + cnabMotor + '\n' + cnab152 + '\n' + adq151 + '\n' + hotCod
  + '\nreturn { DFC, CNAB17, CNAB152, DFC_REGRAS_PADRAO, Coop151, Hot1541, DiasUteis };')(
  MotorConciliacao, Repo, g('g04'), g('g05'), g('g09'), g('g11'), g('g13'), g('g17'), g('g18'), g('g152'), stubs.esc, stubs.sleep, stubs.App, stubs.UI, stubs.Sync, stubs.Auth, stubs.Fmt, stubs.FluxoDFC);
const { DFC, CNAB17, CNAB152, DFC_REGRAS_PADRAO, Coop151, Hot1541, DiasUteis } = E;
const clone = o => JSON.parse(JSON.stringify(o));
const ordena = v => Array.isArray(v) ? v.map(ordena) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordena(v[k])])) : v, est = v => JSON.stringify(ordena(v));
const REGRAS = [...regrasUsuario.topo, ...clone(DFC_REGRAS_PADRAO), ...regrasUsuario.fim];
cfg = { id: 'dfc', regras: REGRAS };
const H_STAR = 'PAGAMENTO DE BOLETO OUTROS BANCOS STAR FLEX CALCADOS LTDA';

console.log('\n1 · Especificidade de regra, trava e selo');
{
  const k = DFC.classificar({ hist: H_STAR, valor: -100 }, REGRAS);
  chk('STAR FLEX CALCADOS LTDA (22 caracteres) vence as genéricas FLEX e STAR que estão acima: categoria Pagamento a fornecedores', k.categoria === 'pag_fornecedores' && k.regra === 'u-27', JSON.stringify(k));
  chk('o selo traz a posição e o termo: Regra #27 · STAR FLEX CALCADOS LTDA (+ a regra genérica que ela passou na frente)', k.pos === 27 && k.termo === 'STAR FLEX CALCADOS LTDA' && k.sobre === 'u-03' && k.sobrePos === 3, JSON.stringify(k));
  chk('lançamento só com o termo genérico (FLEX) continua na regra genérica', DFC.classificar({ hist: 'PAGAMENTO FLEX ACADEMIA', valor: -10 }, REGRAS).regra === 'u-03');
  const travadas = clone(REGRAS); travadas[2].trava = true;
  const kt = DFC.classificar({ hist: H_STAR, valor: -100 }, travadas);
  chk('regra com TRAVA de prioridade vale na posição em que está (a genérica travada prevalece)', kt.regra === 'u-03' && kt.trava === true && kt.categoria === 'pag_marketing', JSON.stringify(kt));
  cfg = { id: 'dfc', regras: REGRAS, prioridade_especifica: false };
  const kd = DFC.classificar({ hist: H_STAR, valor: -100 }, REGRAS);
  chk('chave "prioridade por especificidade" DESLIGADA: volta a valer a primeira regra que casa (u-03)', kd.regra === 'u-03', JSON.stringify(kd));
  cfg = { id: 'dfc', regras: REGRAS };
  const padr = clone(DFC_REGRAS_PADRAO).slice(0, 2).map((r, i) => ({ ...r, termos: i ? ['PAGAMENTO FORNECEDOR LONGO'] : ['PAGAMENTO'], sentido: 'S' }));
  chk('entre regras de FÁBRICA vale a primeira da lista (só as regras do usuário passam na frente pelo termo mais longo)', DFC.classificar({ hist: 'PAGAMENTO FORNECEDOR LONGO X', valor: -1 }, padr).regra === padr[0].id);
  const topoUser = [{ id: 'u-x', termos: ['PAGAMENTO FORNECEDOR LONGO'], sentido: 'S', categoria: 'pag_outros' }];
  chk('regra do usuário abaixo de uma de fábrica genérica passa na frente quando o termo é mais longo', DFC.classificar({ hist: 'PAGAMENTO FORNECEDOR LONGO X', valor: -1 }, [padr[0], ...topoUser]).regra === 'u-x');
  chk('classificação manual continua acima de tudo', DFC.classificar({ hist: H_STAR, valor: -100, cat: 'pag_aluguel' }, REGRAS).origem === 'manual');
  chk('Hot1541.protegida: regra do usuário e regra travada sim; regra de fábrica e manual não', Hot1541.protegida({ origem: 'regra', regra: 'u-27' }) && Hot1541.protegida({ origem: 'regra', regra: DFC_REGRAS_PADRAO[0].id, trava: true }) && !Hot1541.protegida({ origem: 'regra', regra: DFC_REGRAS_PADRAO[0].id }) && !Hot1541.protegida({ origem: 'manual' }) && !Hot1541.protegida(null));
}

console.log('\n2 · Casamento de avulsos: proteção do fornecedor, mercadoria e Repasse Credsystem 388');
const raw = docs.flatMap(d => d.transacoes.map(t => ({ ...t, contaId: d.contaId, docId: d.id })));
const nomes = new Map(m.contas.map(k => [k.id, [k.apelido]]));
const opts = (prot) => ({ transacoes: raw, saidas: m.saidas, tolDias: 1, modoTeto: 'prioridade', util: iso => DiasUteis.util(iso), avulsos: true, categoriaDe: () => null,
  categoriaDeItem: s => ({ '005': 'pag_fornecedores', '388': 'pag_repasse_credsystem', '468': 'pag_ocupacao', '187': 'pag_folha', '217': 'pag_marketing' })[String(s.item).slice(0, 3)] || null,
  nomesConta: id => nomes.get(id) || [], todasContas: [...nomes.values()].flat(), categoriaValida: () => true, classificar: t => DFC.classificar(t, REGRAS), classificacaoProtegida: prot, dica: () => false });
const t0 = Date.now(); const plano = CNAB152.planejar(opts(k => Hot1541.protegida(k))); const msSync = Date.now() - t0;
console.log(`  (planejar síncrono: ${msSync} ms · ${raw.length} lançamentos × ${m.saidas.length} saídas · lotes ${plano.resumo.nLotes})`);
const controle = CNAB152.planejar(opts(null));
const avulsoCats = (p, ids) => ids.map(i => { const l = p.porTx.get(CNAB17.chave(raw.find(t => t.id === i))); return l && l.avulso ? l.cats.map(c => c.cat).join('+') : ''; });
const colId = m.resumo.colisaoIds;
chk(`${colId.length} débitos STAR FLEX com o MESMO valor de um aluguel do dia: protegidos (nenhum vira Aluguel/ocupação)`, avulsoCats(plano, colId).every(x => x === ''), JSON.stringify(avulsoCats(plano, colId).filter(Boolean).slice(0, 3)));
chk('controle (sem a proteção) o cruzamento de avulsos LEVARIA ao menos parte deles para outra categoria — a proteção é o que os segura', avulsoCats(controle, colId).some(x => x !== ''), 'o controle não reproduziu o problema');
const stars = raw.filter(t => t.valor < 0 && /STAR FLEX CALCADOS LTDA/.test(t.hist));
const classifFinal = (p) => { const exp = CNAB17.expandir(raw, p); return exp.filter(t => /STAR FLEX CALCADOS LTDA/.test(t.hist) && t.valor < 0); };
chk(`todos os ${stars.length} débitos STAR FLEX seguem classificados em Pagamento a fornecedores pela Regra #27 depois da expansão`, classifFinal(plano).every(t => { const k = DFC.classificar(t, REGRAS); return k.categoria === 'pag_fornecedores' && k.pos === 27; }));
const merc = [...plano.porTx.values()].filter(l => l.avulso).flatMap(l => l.cats.flatMap(c => c.titulos)).filter(x => String(x.item || '').startsWith('005'));
chk('o casamento de avulsos não reclassifica título de mercadoria (Item 005 · Compras a Prazo)', merc.length === 0, 'títulos 005 abatidos: ' + merc.length);
const cents388 = [...plano.porTx.values()].flatMap(l => l.cats || []).filter(c => c.cat === 'pag_repasse_credsystem').reduce((a, c) => a + c.cents, 0);
chk('Repasse Credsystem 388 = R$ 7.522.061,06 (752.206.106 centavos) preservado', cents388 === m.resumo.cred388.cents && cents388 === 752206106, 'obtido ' + cents388);
chk('prova do banco: integridade do plano íntegra', plano.integridade && plano.integridade.ok);

console.log('\n3 · Planejamento cooperativo (fatias de 8 ms) == síncrono');
{
  const S = Coop151.sessao(); let maior = 0, cedeu = 0; const ced = S.ceder; S.ceder = async function () { const d = Coop151.agora() - S.t0; if (d > maior) maior = d; cedeu++; return ced.call(S); };
  const t1 = Date.now(), pa = await CNAB152.planejarAsync(opts(k => Hot1541.protegida(k)), S); const ult = Coop151.agora() - S.t0; if (ult > maior) maior = ult;
  chk(`resultado idêntico ao síncrono (resumo, lotes, integridade)`, JSON.stringify(pa.resumo) === JSON.stringify(plano.resumo) && pa.porTx.size === plano.porTx.size && JSON.stringify(pa.integridade) === JSON.stringify(plano.integridade));
  chk(`nenhuma fatia síncrona passou de 100 ms (maior ${Math.round(maior)} ms em ${cedeu} fatias; ${Date.now() - t1} ms no total)`, maior < 100 && cedeu > 20, `maior ${maior}`);
}

console.log('\n4 · Hot1541 — lista do mês, edição imediata e debounce de 1,2 s');
{
  const mes = m.mes, t1 = Date.now(); const H = await Hot1541.pronto(mes, '');
  chk(`lista do mês pronta em fatias: ${H.todas.length} lançamentos (${Date.now() - t1} ms), ordenada e com classificação`, H.todas.length === m.resumo.nOfx && H.todas.ord1541 && H.todas.every(t => t.cls) && H.todas.every((t, i) => i === 0 || H.todas[i - 1].data >= t.data));
  const fresco = DFC.consolidar(H.todas.map(t => ({ ...t })), DFC.regras()); const quase = (a, b) => est(a) === est(b);
  chk('KPIs da lista == DFC.consolidar (entradas, saídas, líquido, transferências, sem regra, grupos, categorias)', quase([H.c.entradas, H.c.saidas, H.c.liquido, H.c.transferencias, H.c.semRegra, H.c.n, H.c.porGrupo, H.c.porCategoria], [fresco.entradas, fresco.saidas, fresco.liquido, fresco.transferencias, fresco.semRegra, fresco.n, fresco.porGrupo, fresco.porCategoria]));
  chk(`maior fatia do agendador durante o cálculo: ${Math.round(Coop151.stats.maiorFatiaMs)} ms (< 100 ms)`, Coop151.stats.maiorFatiaMs < 100);
  const star = H.todas.find(t => /STAR FLEX CALCADOS LTDA/.test(t.hist) && t.valor < 0);
  chk('linha do STAR FLEX na lista: Pagamento a fornecedores · Regra #27 · STAR FLEX CALCADOS LTDA', star.cls.categoria === 'pag_fornecedores' && star.cls.pos === 27 && star.cls.termo === 'STAR FLEX CALCADOS LTDA', JSON.stringify(star.cls));

  // edições: 3 cliques seguidos em 2 documentos; nada grava antes de 1,2 s; um lote só
  const a = H.todas.filter(t => t.cls.origem !== 'manual' && t.valor < 0)[0], b = H.todas.filter(t => t.docId === a.docId && t.id !== a.id && t.valor < 0)[0], c = H.todas.find(t => t.docId !== a.docId && t.valor < 0);
  const cat = (x) => x === 'pag_outros' ? 'pag_aluguel' : 'pag_outros';
  const t0 = Date.now(); salvos.length = 0; bases.length = 0; renders = 0; ocupado = 0;
  E.Hot1541.editar(a.docId, a.id, cat(a.cls.categoria)); E.Hot1541.editar(b.docId, b.id, 'pag_outros'); E.Hot1541.editar(c.docId, c.id, 'pag_outros');
  const gasto = Date.now() - t0;
  chk(`a tela atualiza na hora (${gasto} ms, ${renders} redesenhos) e nada foi gravado ainda`, renders === 3 && salvos.length === 0 && gasto < 200);
  const nova = Hot1541.extratos(mes, ''), la = nova.todas.find(t => t.docId === a.docId && t.id === a.id);
  chk('a linha editada já mostra a classificação manual (sem reclassificar o mês)', la.cls.origem === 'manual' && la.cat === cat(a.cls.categoria));
  await new Promise(r => setTimeout(r, 900));
  chk('900 ms depois (< 1,2 s) continua sem gravar', salvos.length === 0);
  E.Hot1541.editar(a.docId, a.id, 'pag_marketing'); const tUlt = Date.now(); // novo clique: reinicia o prazo de 1,2 s
  await new Promise(r => setTimeout(r, 900));
  chk('um novo clique reinicia o prazo: 900 ms depois do clique ainda não gravou (debounce, não temporizador fixo)', salvos.length === 0);
  await new Promise(r => setTimeout(r, 700)); await Hot1541._gravando;
  const docsAlterados = new Set([a.docId, c.docId]);
  chk(`passados 1,2 s do último clique: UMA gravação por documento alterado (${salvos.length}) e UMA atualização da base mensal (${bases.length}), com todos os cliques juntos`,
    salvos.length === docsAlterados.size && new Set(salvos.map(s => s.id)).size === docsAlterados.size && bases.length === 1 && bases[0].length === 1 && bases[0][0] === mes, JSON.stringify({ salvos: salvos.map(s => s.id), bases }));
  const dA = docs.find(d => d.id === a.docId); chk('o documento gravado leva as três categorias manuais (a última vence: pag_marketing)', dA.transacoes.find(t => t.id === a.id).cat === 'pag_marketing' && dA.transacoes.find(t => t.id === b.id).cat === 'pag_outros');
  chk('indicador "salvando…" liga uma vez e desliga (nunca fica preso)', ocupado === 0 && !Hot1541._ocupado && Hot1541._sujos.size === 0, 'ocupado=' + ocupado);
  chk('o tempo entre o último clique e a gravação respeita o debounce (≥ 1.200 ms)', salvos[0].t - tUlt >= 1190 && salvos[0].t - tUlt < 1800, String(salvos[0].t - tUlt));

  // depois da PRÓPRIA gravação a lista guardada continua válida: troca a chave em vez de recalcular o mês (40 mil linhas) e redesenhar com a lista "velha"
  { const c0 = Hot1541.stats.calculos, r = Hot1541.extratos(mes, '');
    chk('depois da gravação a lista do mês continua válida (chave trocada): sem "velho", sem recalcular o mês e sem cálculo em andamento', !!r && !r.velho && Hot1541.stats.calculos === c0 && Hot1541.stats.rechaveadas >= 1 && Hot1541._calc.size === 0, JSON.stringify({ velho: r && r.velho, calc: Hot1541.stats.calculos - c0, rech: Hot1541.stats.rechaveadas, em: Hot1541._calc.size }));
    // mudança de FORA nos extratos durante a gravação (sincronização): a chave NÃO é trocada — recalcula, como antes
    bumpExterno = 1; E.Hot1541.editar(b.docId, b.id, 'pag_tarifas'); clearTimeout(Hot1541._t); Hot1541._t = null; const rech0 = Hot1541.stats.rechaveadas; await Hot1541.gravar(); await Hot1541._gravando; bumpExterno = 0;
    const r2 = Hot1541.extratos(mes, '');
    chk('se algo de fora mexeu nos extratos durante a gravação, a chave NÃO é trocada (a lista é recalculada: continua "velha" até terminar)', Hot1541.stats.rechaveadas === rech0 && (!!(r2 && r2.velho) || Hot1541._calc.size === 1), JSON.stringify({ velho: r2 && r2.velho, rech: Hot1541.stats.rechaveadas - rech0, em: Hot1541._calc.size }));
    await Hot1541.pronto(mes, ''); chk('e o recálculo termina com a edição já refletida', Hot1541.extratos(mes, '').todas.find(t => t.docId === b.docId && t.id === b.id).cat === 'pag_tarifas'); }

  // DOM leve: mês de volume de produção desenha 100 linhas por vez; mês pequeno, as 200 de sempre; "Mostrar mais" (+400) e o relatório completo seguem valendo
  chk('limiteTela: 100 linhas por vez acima de 1.500 lançamentos, 200 abaixo; "Mostrar mais" (+400) abre 500; o relatório completo (limite máximo) não é cortado',
    Hot1541.limiteTela(40734, 200) === 100 && Hot1541.limiteTela(1000, 200) === 200 && Hot1541.limiteTela(40734, 600) === 500 && Hot1541.limiteTela(40734, Number.MAX_SAFE_INTEGER) === Number.MAX_SAFE_INTEGER,
    [Hot1541.limiteTela(40734, 200), Hot1541.limiteTela(1000, 200), Hot1541.limiteTela(40734, 600)].join(','));

  // falha de gravação: nada se perde, tenta de novo
  falharSalvar = 1; salvos.length = 0; E.Hot1541.editar(c.docId, c.id, 'pag_aluguel'); await new Promise(r => setTimeout(r, 1500)); await Hot1541._gravando;
  chk('falha de gravação: a edição continua pendente (não se perde) e o indicador é liberado para nova tentativa', Hot1541._sujos.size === 1 || salvos.length === 1, `sujos=${Hot1541._sujos.size} salvos=${salvos.length}`);
  clearTimeout(Hot1541._t); Hot1541._falhas = 0; await Hot1541.gravar(); await Hot1541._gravando;
  chk('nova tentativa grava e esvazia a fila', Hot1541._sujos.size === 0 && salvos.length >= 1);

  // KPIs por diferença == reconsolidação completa (sem depender de relógio: o timer do debounce é cancelado e a gravação é pedida à mão)
  const d = Hot1541.extratos(mes, '').todas.find(t => t.valor < 0 && t.cls.origem !== 'manual' && t.cls.categoria !== 'pag_aluguel'), antes = Hot1541.extratos(mes, '').c.semRegra;
  E.Hot1541.editar(d.docId, d.id, 'pag_aluguel'); clearTimeout(Hot1541._t); Hot1541._t = null;
  const dep = Hot1541.extratos(mes, ''), f = DFC.consolidar(dep.todas.map(t => ({ ...t })), DFC.regras()), pega = c => [c.entradas, c.saidas, c.liquido, c.transferencias, c.semRegra, c.n, c.porGrupo, c.porCategoria];
  chk('KPIs corrigidos por diferença após a edição == reconsolidação completa do mês (entradas, saídas, líquido, transferências, sem regra, grupos, categorias)', quase(pega(dep.c), pega(f)), JSON.stringify(pega(dep.c).slice(0, 5)) + ' × ' + JSON.stringify(pega(f).slice(0, 5)));
  await Hot1541.gravar(); await Hot1541._gravando;
}
console.log(`\n${falhas ? '✘' : '✔'} ${ok} verificações ok, ${falhas} falha(s)`); process.exit(falhas ? 1 : 0);
