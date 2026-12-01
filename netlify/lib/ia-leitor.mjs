/* Leitura de contratos e apólices por IA, no SERVIDOR (v15.5).
   O navegador extrai o texto do PDF (PDF.js) e manda só o texto + o tipo do documento; quem fala com a Anthropic (Claude) ou a OpenAI é esta biblioteca,
   com a chave guardada no banco (Configurações → Integrações = documento config/integracoes) ou, na falta dela, nas variáveis de ambiente do Netlify
   (ANTHROPIC_API_KEY / OPENAI_API_KEY). A chave nunca volta para o navegador. Nada aqui grava no banco: só lê config/integracoes.

   config/integracoes  →  { ia: { provedor: 'anthropic' | 'openai', chave: 'sk-…', modelo?: 'claude-…' | 'gpt-…', atualizadoEm, atualizadoPor } }
   Variáveis de ambiente: ANTHROPIC_API_KEY · OPENAI_API_KEY · IA_PROVEDOR (anthropic | openai, escolhe quando as duas existem) ·
                          IA_MODELO / ANTHROPIC_MODEL / OPENAI_MODEL · ANTHROPIC_BASE_URL / OPENAI_BASE_URL (gateway ou servidor de teste) · IA_TIMEOUT_MS */
import { PROMPTS } from './ia-prompts.mjs';
import { ErroHttp } from './http.mjs';

export { PROMPTS };
export const TIPOS = Object.keys(PROMPTS);
export const PROVEDORES = { anthropic: 'Anthropic (Claude)', openai: 'OpenAI' };
export const MODELO_PADRAO = { anthropic: 'claude-sonnet-5-5', openai: 'gpt-4.1' };
export const URL_PADRAO = { anthropic: 'https://api.anthropic.com', openai: 'https://api.openai.com' };
/** A API da Anthropic exige o cabeçalho anthropic-version: usa a versão estável e, se o servidor recusar, tenta a seguinte (o 400 cita o cabeçalho). */
export const ANTHROPIC_VERSOES = ['2023-06-01', '2026-10-21'];
export const LIMITE_TEXTO = 300000;            // caracteres de texto do PDF aceitos por leitura (o resto é cortado com aviso)
export const LIMITE_IMAGENS = 6;                // páginas de PDF digitalizado
export const LIMITE_IMAGEM_B64 = 2.4 * 1024 * 1024; // por imagem (base64)
export const MOTIVO_SEM_CHAVE = 'Configure a chave OpenAI ou Anthropic em Configurações → Integrações ou na variável ANTHROPIC_API_KEY do Netlify.';

const limpo = v => String(v ?? '').trim();
/** Anthropic começa com "sk-ant-"; qualquer outra "sk-…" é OpenAI. Só serve quando o provedor não foi informado. */
export function provedorDaChave(chave) { const c = limpo(chave); return /^sk-ant-/i.test(c) ? 'anthropic' : /^sk-/i.test(c) ? 'openai' : ''; }
export const fimDaChave = chave => { const c = limpo(chave); return c.length >= 8 ? c.slice(-4) : ''; };
/** Tira a chave (e qualquer "sk-…") de uma mensagem antes de ela ir para o log ou para o navegador. */
export function ocultarChave(msg, ...chaves) {
  let t = String(msg ?? '');
  for (const c of chaves) { const k = limpo(c); if (k.length >= 8) t = t.split(k).join('***'); }
  return t.replace(/sk-[A-Za-z0-9_\-]{12,}/g, 'sk-***');
}

/**
 * Qual provedor/chave usar. 1º a Integrações do banco (doc = dados de config/integracoes), 2º o ambiente do Netlify.
 * → { ok:true, provedor, chave, modelo, origem:'integracoes'|'ambiente', baseUrl } | { ok:false, motivo, detalhe }
 */
export function resolverConfig(doc, env = {}) {
  const ia = (doc && typeof doc === 'object' && doc.ia && typeof doc.ia === 'object') ? doc.ia : {};
  const chaveBanco = limpo(ia.chave), motivos = [];
  const url = p => limpo(env[p === 'anthropic' ? 'ANTHROPIC_BASE_URL' : 'OPENAI_BASE_URL']).replace(/\/+$/, '') || URL_PADRAO[p];
  if (chaveBanco) {
    const provedor = PROVEDORES[limpo(ia.provedor).toLowerCase()] ? limpo(ia.provedor).toLowerCase() : provedorDaChave(chaveBanco);
    if (provedor) return { ok: true, provedor, chave: chaveBanco, modelo: limpo(ia.modelo) || limpo(env.IA_MODELO) || limpo(env[provedor === 'anthropic' ? 'ANTHROPIC_MODEL' : 'OPENAI_MODEL']) || MODELO_PADRAO[provedor], origem: 'integracoes', baseUrl: url(provedor) };
    motivos.push('A chave salva em Integrações não tem um provedor reconhecido (escolha Anthropic ou OpenAI).');
  }
  const ant = limpo(env.ANTHROPIC_API_KEY), oai = limpo(env.OPENAI_API_KEY), pref = limpo(env.IA_PROVEDOR).toLowerCase();
  const provedor = pref === 'openai' && oai ? 'openai' : pref === 'anthropic' && ant ? 'anthropic' : ant ? 'anthropic' : oai ? 'openai' : '';
  if (provedor) return { ok: true, provedor, chave: provedor === 'anthropic' ? ant : oai, modelo: limpo(env.IA_MODELO) || limpo(env[provedor === 'anthropic' ? 'ANTHROPIC_MODEL' : 'OPENAI_MODEL']) || MODELO_PADRAO[provedor], origem: 'ambiente', baseUrl: url(provedor) };
  return { ok: false, motivo: MOTIVO_SEM_CHAVE, detalhe: motivos.join(' ') };
}
/** Versão pública (sem a chave) da configuração: é o que o navegador pode ver. */
export function statusPublico(cfg) {
  return cfg.ok ? { configurado: true, origem: cfg.origem, provedor: cfg.provedor, provedorRotulo: PROVEDORES[cfg.provedor], modelo: cfg.modelo, chaveFim: fimDaChave(cfg.chave) }
    : { configurado: false, motivo: cfg.motivo, ...(cfg.detalhe ? { detalhe: cfg.detalhe } : {}) };
}

/** Primeiro objeto JSON do texto da IA (tolera ```json … ``` e texto antes/depois). */
export function extrairJson(texto) {
  let t = String(texto ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { const v = JSON.parse(t); if (v && typeof v === 'object') return v; } catch { }
  const ini = t.indexOf('{'); if (ini < 0) return null;
  let nivel = 0, dentro = false, esc = false;
  for (let i = ini; i < t.length; i++) {
    const ch = t[i];
    if (dentro) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') dentro = false; continue; }
    if (ch === '"') dentro = true; else if (ch === '{') nivel++; else if (ch === '}' && --nivel === 0) { try { return JSON.parse(t.slice(ini, i + 1)); } catch { return null; } }
  }
  return null;
}

/** Valida o corpo da requisição de leitura (a função devolve 400 com a mensagem). */
export function validarEntrada(b) {
  if (!b || typeof b !== 'object') throw new ErroHttp(400, 'Corpo da requisição inválido.');
  const tipo = limpo(b.tipo).toLowerCase();
  if (!PROMPTS[tipo]) throw new ErroHttp(400, `Tipo de documento inválido (use ${TIPOS.join(', ')}).`);
  let texto = typeof b.texto === 'string' ? b.texto : '';
  const imagens = [];
  for (const im of (Array.isArray(b.imagens) ? b.imagens : []).slice(0, LIMITE_IMAGENS)) {
    const dado = typeof im === 'string' ? im : im?.data, m = /^data:(image\/(?:jpeg|png|webp|gif));base64,/i.exec(String(dado || ''));
    const tipoMidia = m ? m[1].toLowerCase() : limpo(im?.mediaType || 'image/jpeg').toLowerCase(), b64 = (m ? String(dado).slice(m[0].length) : String(dado || '')).replace(/\s+/g, '');
    if (!/^image\/(jpeg|png|webp|gif)$/.test(tipoMidia) || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64) || !b64) throw new ErroHttp(400, 'Imagem do documento inválida (envie JPEG ou PNG em base64).');
    if (b64.length > LIMITE_IMAGEM_B64) throw new ErroHttp(413, 'Imagem do documento grande demais para a leitura por IA.');
    imagens.push({ mediaType: tipoMidia, data: b64 });
  }
  if (!imagens.length && texto.replace(/\[Página \d+\]|\s/g, '').length < 20) throw new ErroHttp(400, 'O PDF não trouxe texto para ler (se for digitalizado, o painel envia as imagens das páginas).');
  const truncado = texto.length > LIMITE_TEXTO; if (truncado) texto = texto.slice(0, LIMITE_TEXTO) + '\n[texto truncado]';
  return { tipo, texto, imagens, truncado };
}

/** Texto enviado à IA: o prompt do tipo + o documento (mesmo formato usado pelo painel no claude.ai). */
export const montarEntrada = (tipo, texto, temImagens) => PROMPTS[tipo] + '\n\n--- DOCUMENTO ---\n' + (temImagens && !texto.trim() ? '(documento digitalizado: veja as imagens anexas)' : texto);

async function requisitar(fetchImpl, url, init, timeoutMs) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeoutMs);
  try { return await fetchImpl(url, { ...init, signal: ac.signal }); }
  catch (e) { throw new ErroHttp(e?.name === 'AbortError' ? 504 : 502, e?.name === 'AbortError' ? 'A IA demorou demais para responder. Tente de novo (ou com um PDF menor).' : 'Não foi possível falar com o provedor de IA agora. Tente de novo em instantes.'); }
  finally { clearTimeout(t); }
}
const corpoErro = async r => { try { const j = await r.json(); return limpo(j?.error?.message || j?.error || j?.message || ''); } catch { return ''; } };
function erroDoProvedor(cfg, status, msg) {
  const nome = PROVEDORES[cfg.provedor], onde = cfg.origem === 'integracoes' ? 'em Configurações → Integrações' : `na variável ${cfg.provedor === 'anthropic' ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY'} do Netlify`;
  const det = ocultarChave(msg, cfg.chave).slice(0, 300);
  if (status === 401 || status === 403) return new ErroHttp(502, `${nome} recusou a chave de API. Confira a chave ${onde}.`, { provedorStatus: status, detalhe: det });
  if (status === 404) return new ErroHttp(502, `${nome} não encontrou o modelo "${cfg.modelo}". Ajuste o modelo ${cfg.origem === 'integracoes' ? 'em Configurações → Integrações' : 'na variável IA_MODELO do Netlify'}.`, { provedorStatus: status, detalhe: det });
  if (status === 429) return new ErroHttp(429, `${nome} limitou as chamadas (limite de uso ou saldo). Aguarde um pouco e tente de novo.`, { provedorStatus: status, detalhe: det });
  if (status === 413) return new ErroHttp(413, 'O documento é grande demais para a IA. Tente um PDF menor.', { provedorStatus: status, detalhe: det });
  return new ErroHttp(502, `${nome} respondeu com erro ${status}.`, { provedorStatus: status, detalhe: det });
}

async function chamarAnthropic(cfg, entrada, imagens, fetchImpl, timeoutMs) {
  const conteudo = [...imagens.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.mediaType, data: i.data } })), { type: 'text', text: entrada }];
  const corpo = JSON.stringify({ model: cfg.modelo, max_tokens: 6000, messages: [{ role: 'user', content: conteudo }] });
  let r, ultimo = '';
  const versoes = [...new Set([limpo(cfg.versaoApi), ...ANTHROPIC_VERSOES].filter(Boolean))];
  for (const v of versoes) {
    r = await requisitar(fetchImpl, cfg.baseUrl + '/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': cfg.chave, 'anthropic-version': v }, body: corpo }, timeoutMs);
    if (r.ok) break;
    ultimo = await corpoErro(r.clone?.() || r);
    if (!(r.status === 400 && /anthropic-version|version/i.test(ultimo))) break; // só repete quando o problema é o cabeçalho de versão
  }
  if (!r.ok) throw erroDoProvedor(cfg, r.status, ultimo || await corpoErro(r));
  const j = await r.json().catch(() => null);
  const texto = (Array.isArray(j?.content) ? j.content : []).filter(b => b?.type === 'text').map(b => b.text).join('\n');
  return { texto, uso: j?.usage ? { entrada: j.usage.input_tokens, saida: j.usage.output_tokens } : null };
}
async function chamarOpenAI(cfg, entrada, imagens, fetchImpl, timeoutMs) {
  const conteudo = [{ type: 'text', text: entrada }, ...imagens.map(i => ({ type: 'image_url', image_url: { url: `data:${i.mediaType};base64,${i.data}` } }))];
  const r = await requisitar(fetchImpl, cfg.baseUrl + '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cfg.chave },
    body: JSON.stringify({ model: cfg.modelo, messages: [{ role: 'user', content: conteudo }], response_format: { type: 'json_object' } }) }, timeoutMs);
  if (!r.ok) throw erroDoProvedor(cfg, r.status, await corpoErro(r));
  const j = await r.json().catch(() => null);
  return { texto: String(j?.choices?.[0]?.message?.content ?? ''), uso: j?.usage ? { entrada: j.usage.prompt_tokens, saida: j.usage.completion_tokens } : null };
}

/**
 * Lê um documento: monta a entrada, chama o provedor da configuração e devolve o JSON da IA.
 * fetchImpl é injetável (testes usam um provedor falso); em produção é o fetch do Node.
 */
export async function lerDocumento({ cfg, tipo, texto = '', imagens = [], fetchImpl = globalThis.fetch, timeoutMs }) {
  if (!cfg?.ok) throw new ErroHttp(503, cfg?.motivo || MOTIVO_SEM_CHAVE, { configurado: false });
  const ms = Number(timeoutMs) || Number(process.env.IA_TIMEOUT_MS) || 50000, t0 = Date.now();
  const entrada = montarEntrada(tipo, texto, imagens.length > 0);
  let r;
  try { r = cfg.provedor === 'anthropic' ? await chamarAnthropic(cfg, entrada, imagens, fetchImpl, ms) : await chamarOpenAI(cfg, entrada, imagens, fetchImpl, ms); }
  catch (e) { if (e instanceof ErroHttp) { if (e.extra?.detalhe) e.extra.detalhe = ocultarChave(e.extra.detalhe, cfg.chave); e.message = ocultarChave(e.message, cfg.chave); } throw e; }
  const json = extrairJson(r.texto);
  if (!json) throw new ErroHttp(502, 'A IA não devolveu um JSON válido. Tente de novo.', { amostra: ocultarChave(String(r.texto).slice(0, 200), cfg.chave) });
  return { json, provedor: cfg.provedor, modelo: cfg.modelo, origem: cfg.origem, ms: Date.now() - t0, uso: r.uso };
}

/** Injeção para os testes (provedor falso): em produção `fetch` fica nulo e vale o fetch do Node. */
export const dependencias = { fetch: null };

/* limite local de leituras por sessão: protege a conta paga de laço ou abuso (20 usos a cada 5 minutos, por chave de contagem) */
const JANELA_MS = 5 * 60 * 1000, MAX_USOS = 20, usos = new Map();
export function limiteExcedido(chave, agora = Date.now()) {
  const l = (usos.get(chave) || []).filter(t => agora - t < JANELA_MS);
  if (l.length >= MAX_USOS) { usos.set(chave, l); return true; }
  l.push(agora); usos.set(chave, l);
  if (usos.size > 500) for (const [k, v] of usos) if (!v.some(t => agora - t < JANELA_MS)) usos.delete(k);
  return false;
}
export const zerarLimite = () => usos.clear();
