/* v15.12 · Consulta fiscal pelo CNPJ: Inscrição Estadual (IE) em cascata + Inscrição Municipal (IM) por município.
   O navegador nunca chama as APIs públicas (sem CORS, com cache e com reserva automática entre fontes).
   IE — fontes, em ordem (a primeira que trouxer uma IE da UF desejada encerra a cascata):
     1) BrasilAPI        https://brasilapi.com.br/api/cnpj/v1/{cnpj}      cadastro + campo "inscricoes_estaduais" (quando houver)
     2) CNPJá (pública)  https://open.cnpja.com/office/{cnpj}             inscrições estaduais do CCC (5 consultas/min por IP)
     3) CNPJ.ws (pública) https://publica.cnpj.ws/cnpj/{cnpj}            estabelecimento.inscricoes_estaduais (3 consultas/min por IP; só alguns estados)
     4) OpenCNPJ         https://kitana.opencnpj.com/cnpj/{cnpj}
     5) ReceitaWS        https://receitaws.com.br/v1/cnpj/{cnpj}          (a versão gratuita costuma NÃO trazer IE; entra como reserva)
     6) CCC/SINTEGRA     provedor configurado em FISCAL_URL_CCC (com {cnpj} e, se quiser, {uf}) e FISCAL_TOKEN_CCC — o CCC oficial pede CAPTCHA,
                         então só entra se houver um provedor autorizado; sem a variável, esta fonte fica desligada.
   Cadastro (razão social, endereço, código IBGE): BrasilAPI e, se falhar, MinhaReceita (as mesmas da consulta-cnpj).
   Variáveis (só para testes ou para trocar de provedor): CNPJ_URL_BRASILAPI, CNPJ_URL_MINHARECEITA, FISCAL_URL_CNPJA, FISCAL_URL_CNPJWS,
   FISCAL_URL_OPENCNPJ, FISCAL_URL_RECEITAWS, FISCAL_URL_CCC, FISCAL_TOKEN_CCC, FISCAL_TIMEOUT_MS (6000 por fonte), FISCAL_BUDGET_MS (20000 no total). */
import { limpar, cnpjValido, fontes as fontesCadastro, normalizar as normalizarCadastro } from './consulta-cnpj.mjs';
import { consultarIM, resolverMunicipio, sem } from './consulta-fiscal-municipios.mjs';

export { limpar, cnpjValido };
const env = k => (globalThis.Netlify?.env?.get?.(k) ?? process.env[k] ?? '').trim();
const txt = v => (v == null ? '' : String(v).replace(/\s+/g, ' ').trim());

/* ---------------------------------------------------------------- normalização de uma inscrição estadual ---------------------------------------------------------------- */
const UF_RE = /^[A-Za-z]{2}$/;
/** "Habilitada" | "Isento" | "Baixada" | '' — a partir do texto de situação e/ou do indicador ativo/habilitado da fonte */
export function situacaoIE({ ativo, sit, isento } = {}) {
  if (isento) return 'Isento';
  const t = sem(sit);
  if (/baix|cancel|inativ|nao habilit|suspens|inapt|cessad|bloquead|nula|extint|desativ/.test(t)) return 'Baixada';
  if (/habilit|ativ|regular|sem restri|normal/.test(t)) return 'Habilitada';
  if (ativo === true) return 'Habilitada';
  if (ativo === false) return 'Baixada';
  return '';
}
const bool = v => (v === true || v === 'true' || v === 1 || v === '1' || v === 'S' || v === 's' ? true : v === false || v === 'false' || v === 0 || v === '0' || v === 'N' || v === 'n' ? false : undefined);

/** um item de lista de inscrições (formatos da BrasilAPI, CNPJá, CNPJ.ws e genéricos) → { numero, uf, ativo, situacao, isento, tipo } | null */
export function itemIE(x, ufPadrao = '') {
  if (x == null) return null;
  if (typeof x !== 'object') x = { inscricao_estadual: x };
  const numero = txt(x.inscricao_estadual ?? x.inscricaoEstadual ?? x.numero ?? x.number ?? x.ie ?? x.inscricao);
  if (!numero || numero.length > 30) return null;
  const e = x.estado ?? x.state ?? x.uf ?? x.ufie ?? x.sigla;
  let uf = typeof e === 'string' ? e : (e && (e.sigla || e.uf)) || '';
  uf = UF_RE.test(txt(uf)) ? txt(uf).toUpperCase() : (UF_RE.test(ufPadrao) ? ufPadrao.toUpperCase() : '');
  const ativo = bool(x.ativo ?? x.enabled ?? x.isEnabled ?? x.habilitado ?? x.habilitada);
  const st = x.situacao ?? x.situacao_cadastral ?? x.situacaoCadastral ?? x.status; const sit = txt(typeof st === 'object' && st ? (st.text || st.label || st.descricao) : st);
  const tp = x.tipo ?? x.type; const tipo = txt(typeof tp === 'object' && tp ? (tp.text || tp.label || tp.descricao) : tp);
  const isento = /isent/i.test(numero) || /isent/i.test(tipo) || /isent/i.test(sit);
  return { numero: isento && !/\d/.test(numero) ? 'ISENTO' : numero, uf, ativo, situacao: txt(sit), tipo, isento, situacao_ie: situacaoIE({ ativo, sit: sit || tipo, isento }) };
}

/** todas as inscrições que a resposta de uma fonte traz (listas conhecidas + campo solto) */
export function coletarIE(json) {
  const raiz = json && typeof json === 'object' ? (json.data && typeof json.data === 'object' && !Array.isArray(json.data) ? json.data : json) : {};
  const ufRaiz = txt(raiz.uf ?? raiz.estado?.sigla ?? raiz.estabelecimento?.estado?.sigla ?? raiz.address?.state);
  const listas = [raiz.inscricoes_estaduais, raiz.inscricoesEstaduais, raiz.estabelecimento?.inscricoes_estaduais, raiz.registrations, raiz.stateRegistry?.registrations, raiz.sintegra, raiz.inscricoes];
  const out = [];
  for (const l of listas) if (Array.isArray(l)) for (const x of l) { const i = itemIE(x, ufRaiz); if (i) out.push(i); }
  if (!out.length) { const solto = raiz.inscricao_estadual ?? raiz.inscricaoEstadual ?? raiz.estabelecimento?.inscricao_estadual ?? raiz.ie; const i = solto ? itemIE({ inscricao_estadual: solto, uf: ufRaiz, situacao: raiz.situacao_ie ?? raiz.situacao_inscricao_estadual }, ufRaiz) : null; if (i) out.push(i); }
  const vistos = new Set(); return out.filter(i => { const k = i.uf + '|' + i.numero.replace(/\D/g, '') + '|' + i.numero; if (vistos.has(k)) return false; vistos.add(k); return true; });
}

const PESO = { Habilitada: 0, Isento: 1, '': 2, Baixada: 3 };
/** escolhe a inscrição da UF desejada (com várias, a habilitada primeiro). Sem UF informada, vale a primeira por prioridade. → { escolhida, daUf, outras } */
export function escolherIE(cands, ufAlvo = '') {
  const uf = txt(ufAlvo).toUpperCase(), lista = cands.slice();
  const daUf = uf ? lista.filter(c => c.uf === uf || (!c.uf && lista.length === 1)) : lista;
  const ordena = a => a.map((c, i) => [c, i]).sort((x, y) => (PESO[x[0].situacao_ie] ?? 2) - (PESO[y[0].situacao_ie] ?? 2) || x[1] - y[1]).map(p => p[0]);
  const o = ordena(daUf);
  return { escolhida: o[0] || null, daUf: o, outras: lista.filter(c => !o.includes(c)) };
}

/* ---------------------------------------------------------------- fontes de IE ---------------------------------------------------------------- */
export const fontesIE = () => {
  const l = [
    { id: 'brasilapi', nome: 'BrasilAPI', url: env('CNPJ_URL_BRASILAPI') || 'https://brasilapi.com.br/api/cnpj/v1/{cnpj}', cadastro: true },
    { id: 'cnpja', nome: 'CNPJá (API pública)', url: env('FISCAL_URL_CNPJA') || 'https://open.cnpja.com/office/{cnpj}' },
    { id: 'cnpjws', nome: 'CNPJ.ws (API pública)', url: env('FISCAL_URL_CNPJWS') || 'https://publica.cnpj.ws/cnpj/{cnpj}' },
    { id: 'opencnpj', nome: 'OpenCNPJ', url: env('FISCAL_URL_OPENCNPJ') || 'https://kitana.opencnpj.com/cnpj/{cnpj}' },
    { id: 'receitaws', nome: 'ReceitaWS', url: env('FISCAL_URL_RECEITAWS') || 'https://receitaws.com.br/v1/cnpj/{cnpj}' },
  ];
  const ccc = env('FISCAL_URL_CCC'); if (ccc) l.push({ id: 'ccc', nome: 'CCC/SINTEGRA (provedor configurado)', url: ccc, token: env('FISCAL_TOKEN_CCC') });
  return l;
};

/* uma fonte que respondeu 429 fica em pausa por 60 s (nas outras instâncias vale o mesmo: o limite é por IP) */
const PAUSA = new Map();
export const pausar = (id, ms = 60000) => PAUSA.set(id, Date.now() + ms);
export const pausada = id => (PAUSA.get(id) || 0) > Date.now();

async function buscar(url, { fetchImpl, timeoutMs, token }) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const headers = { accept: 'application/json', 'user-agent': 'painel-gestao/15.12' }; if (token) headers.authorization = 'Bearer ' + token;
    const r = await fetchImpl(url, { signal: ctl.signal, headers });
    if (r.status === 404) return { status: 404 };
    if (r.status === 429) return { status: 429, falha: 'limite de consultas da fonte' };
    if (!r.ok) return { status: r.status, falha: `HTTP ${r.status}` };
    const json = await r.json().catch(() => null);
    if (!json || typeof json !== 'object') return { status: 502, falha: 'resposta inválida' };
    return { status: 200, json };
  } catch (e) { return { status: 0, falha: e?.name === 'AbortError' ? 'tempo esgotado' : String(e?.message || e).slice(0, 120) }; }
  finally { clearTimeout(t); }
}

/* cache em memória da instância (10 min), por CNPJ + UF + município pedidos */
const CACHE = new Map(), TTL = 10 * 60 * 1000, MAX = 500;
export const limparCache = () => { CACHE.clear(); PAUSA.clear(); };

/**
 * → { ok: true, cnpj, fonte_cadastro, dados | null, ie: {...}, im: {...}, tentativas, cache? }
 *   | { ok: false, status: 400 | 404 | 502, erro, tentativas }
 * ie = { ie_status: 'encontrada' | 'isento' | 'outra_uf' | 'nao_encontrada' | 'indisponivel', inscricao_estadual, uf, situacao_ie, isento, ie_fonte, ie_candidatas[] }
 */
export async function consultarFiscal(cnpjBruto, { uf = '', codigoIbge = '', municipio = '', fetchImpl = globalThis.fetch, timeoutMs = Number(env('FISCAL_TIMEOUT_MS')) || 6000, orcamentoMs = Number(env('FISCAL_BUDGET_MS')) || 20000 } = {}) {
  const cnpj = limpar(cnpjBruto);
  if (!cnpjValido(cnpj)) return { ok: false, status: 400, erro: 'CNPJ inválido (confira os dígitos).', tentativas: [] };
  const ufPedida = txt(uf).toUpperCase(); if (ufPedida && !UF_RE.test(ufPedida)) return { ok: false, status: 400, erro: 'UF inválida (use a sigla de 2 letras).', tentativas: [] };
  const ibgePedido = limpar(codigoIbge); if (txt(codigoIbge) && ibgePedido.length !== 7) return { ok: false, status: 400, erro: 'Código IBGE inválido (7 dígitos).', tentativas: [] };
  const chave = [cnpj, ufPedida, ibgePedido, sem(municipio)].join('|'), hit = CACHE.get(chave);
  if (hit && Date.now() - hit.t < TTL) return { ...hit.r, cache: true };
  const ini = Date.now(), tentativas = [], dentro = () => Date.now() - ini < orcamentoMs;
  let cad = null, fonteCad = '', ibgeCad = '', todas404 = true, algum200 = false;
  const cands = []; // inscrições vistas (de qualquer fonte)

  /* 1) cadastro (BrasilAPI → MinhaReceita) + as inscrições que essas respostas já tragam */
  const brasil = fontesIE()[0];
  for (const f of [{ id: 'brasilapi', url: brasil.url }, ...fontesCadastro().filter(x => x.id !== 'brasilapi')]) {
    if (cad || !dentro()) break;
    if (pausada(f.id)) { tentativas.push({ fonte: f.id, status: 'pausada', falha: 'fonte em pausa por limite de uso' }); todas404 = false; continue; }
    const r = await buscar(f.url.replace('{cnpj}', cnpj), { fetchImpl, timeoutMs });
    tentativas.push({ fonte: f.id, status: r.status, falha: r.falha || '' });
    if (r.status === 429) pausar(f.id);
    if (r.status !== 404) todas404 = false;
    if (r.status === 200 && txt(r.json.razao_social)) {
      algum200 = true; cad = { ...normalizarCadastro(r.json, cnpj), codigoIbge: limpar(r.json.codigo_municipio_ibge ?? r.json.codigo_ibge ?? '').padStart(7, '0').slice(-7) };
      if (!/^\d{7}$/.test(cad.codigoIbge) || cad.codigoIbge === '0000000') cad.codigoIbge = '';
      fonteCad = f.id; ibgeCad = cad.codigoIbge; for (const i of coletarIE(r.json)) cands.push({ ...i, fonte: f.id });
    }
  }
  if (!cad && todas404 && tentativas.length) return { ok: false, status: 404, erro: 'CNPJ não encontrado na base da Receita Federal.', tentativas };
  const ufAlvo = ufPedida || (cad && cad.uf) || '';

  /* 2) cascata de IE: para na primeira fonte que traz uma inscrição da UF desejada */
  let esc = escolherIE(cands, ufAlvo), ieFonte = esc.escolhida ? esc.escolhida.fonte : '', falhouAlgumaIE = false;
  if (!esc.escolhida) for (const f of fontesIE()) {
    if (f.id === 'brasilapi') continue; // já consultada acima
    if (!dentro()) { tentativas.push({ fonte: f.id, status: 'orcamento', falha: 'tempo total da consulta esgotado' }); break; }
    if (pausada(f.id)) { tentativas.push({ fonte: f.id, status: 'pausada', falha: 'fonte em pausa por limite de uso' }); falhouAlgumaIE = true; continue; }
    const url = f.url.replace('{cnpj}', cnpj).replace('{uf}', encodeURIComponent(ufAlvo)), r = await buscar(url, { fetchImpl, timeoutMs, token: f.token });
    tentativas.push({ fonte: f.id, status: r.status, falha: r.falha || '' });
    if (r.status === 429) pausar(f.id);
    if (r.status === 200) {
      algum200 = true; todas404 = false;
      for (const i of coletarIE(r.json)) cands.push({ ...i, fonte: f.id });
      esc = escolherIE(cands, ufAlvo); if (esc.escolhida) { ieFonte = esc.escolhida.fonte; break; }
    } else if (r.status !== 404) { falhouAlgumaIE = true; todas404 = false; }
  }
  if (!algum200) return todas404
    ? { ok: false, status: 404, erro: 'CNPJ não encontrado na base da Receita Federal.', tentativas }
    : { ok: false, status: 502, erro: 'Não foi possível consultar as fontes fiscais agora. Preencha IE e IM manualmente ou tente em instantes.', tentativas };

  const e = esc.escolhida, nivel = c => ({ inscricao_estadual: c.numero, uf: c.uf || ufAlvo, situacao_ie: c.situacao_ie, isento: !!c.isento });
  const ie = e
    ? { ie_status: e.isento ? 'isento' : 'encontrada', ...nivel(e), ie_fonte: ieFonte }
    : { ie_status: cands.length ? 'outra_uf' : falhouAlgumaIE ? 'indisponivel' : 'nao_encontrada', inscricao_estadual: '', uf: ufAlvo, situacao_ie: '', isento: false, ie_fonte: '' };
  ie.ie_candidatas = cands.map(c => ({ inscricao_estadual: c.numero, uf: c.uf, situacao_ie: c.situacao_ie, isento: !!c.isento, fonte: c.fonte }));

  /* 3) IM: o município pedido (IBGE, ou nome + UF) vale primeiro; se não bater com nenhuma praça e nada foi pedido por IBGE, vale o município do cadastro da Receita */
  const ufIm = ufAlvo || (cad && cad.uf) || '', pedido = resolverMunicipio({ ibge: ibgePedido, municipio, uf: ufIm });
  const usarCad = !pedido && !ibgePedido;
  const im = await consultarIM({ cnpj, ibge: ibgePedido || (usarCad ? ibgeCad : ''), municipio: usarCad ? (cad && cad.municipio) || municipio : municipio, uf: ufIm, fetchImpl, timeoutMs });
  const r = { ok: true, cnpj, fonte_cadastro: fonteCad, dados: cad, ie, im, tentativas };
  if (CACHE.size >= MAX) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(chave, { t: Date.now(), r });
  return r;
}

/** o corpo plano da resposta HTTP (campos no nível principal, como pedido: inscricao_estadual, uf, situacao_ie, isento, im_status…) */
export function corpoPlano(r) {
  return { ok: true, cnpj: r.cnpj, fonte: r.fonte_cadastro || '', cache: !!r.cache, dados: r.dados,
    inscricao_estadual: r.ie.inscricao_estadual, uf: r.ie.uf, situacao_ie: r.ie.situacao_ie, isento: r.ie.isento, ie_status: r.ie.ie_status, ie_fonte: r.ie.ie_fonte, ie_candidatas: r.ie.ie_candidatas,
    im_status: r.im.im_status, inscricao_municipal: r.im.inscricao_municipal, im_fonte: r.im.im_fonte, im_municipio: r.im.im_municipio, im_uf: r.im.im_uf, im_codigo_ibge: r.im.im_codigo_ibge,
    im_link: r.im.im_link, im_portal: r.im.im_portal, im_rotulo: r.im.im_rotulo, im_orientacao: r.im.im_orientacao,
    fontes: r.tentativas.map(t => ({ fonte: t.fonte, status: t.status })) };
}

/* limite de uso por sessão (por instância): o lote consulta várias lojas em sequência, então o teto é maior que o da consulta de CNPJ */
const JANELA = new Map();
export function limiteExcedido(chave, max = 90, ms = 60000) {
  const agora = Date.now(), a = (JANELA.get(chave) || []).filter(t => agora - t < ms);
  a.push(agora); JANELA.set(chave, a);
  if (JANELA.size > 2000) for (const [k, v] of JANELA) if (!v.some(t => agora - t < ms)) JANELA.delete(k);
  return a.length > max;
}
