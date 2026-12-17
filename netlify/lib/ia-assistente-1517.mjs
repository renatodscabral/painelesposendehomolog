/* v15.17 · IA opcional do Assistente Virtual (fallback quando a pergunta não bate com os comandos do painel).
   Privacidade (LGPD): este módulo NUNCA recebe nem repassa dados do banco. O navegador manda só
     { pergunta, telas[], resumo{ contagens } } e AQUI tudo é reavaliado — o servidor não confia no navegador:
       • pergunta: CPF, CNPJ, e-mail, telefone e números longos são mascarados de novo, máx. 300 caracteres;
       • telas: só nomes de telas (letras, números e separadores comuns), máx. 60 itens de 120 caracteres;
       • resumo: só os números da lista branca (lojas ativas, lojas incompletas e a contagem por tipo de pendência) — nada de nomes.
   A chave de API continua só no servidor (config/integracoes ou variáveis do Netlify) e é resolvida pela mesma regra da leitura de contratos (v15.5). Nada é gravado. */
import { ErroHttp } from './http.mjs';
import { ocultarChave, PROVEDORES, ANTHROPIC_VERSOES, MOTIVO_SEM_CHAVE } from './ia-leitor.mjs';

export const MAX_PERGUNTA = 300, MAX_TELAS = 60, MAX_TELA = 120, MAX_TOKENS = 450;
const TIPOS_PEND = ['cnpj', 'gerente', 'supervisor', 'contrato', 'apolice', 'adquirente', 'energia', 'agua'];
const limpo = v => String(v ?? '').trim();

export function mascarar(t, max = MAX_PERGUNTA) {
  return String(t ?? '')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[CPF oculto]').replace(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, '[CNPJ oculto]')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[e-mail oculto]').replace(/(\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/g, '[telefone oculto]').replace(/\d{9,}/g, '[número oculto]')
    .replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, max);
}
const inteiro = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.trunc(n) : null; };

/** Reavalia o que veio do navegador: devolve só o que pode ir para a IA. */
export function sanitizarContexto(corpo) {
  const pergunta = mascarar(corpo?.pergunta).trim();
  if (!pergunta) throw new ErroHttp(400, 'Escreva a pergunta.');
  const telas = (Array.isArray(corpo?.telas) ? corpo.telas : []).slice(0, MAX_TELAS).map(t => limpo(t).replace(/[^\p{L}\p{N} ›·&()/.,:+\-–]/gu, '').slice(0, MAX_TELA)).filter(Boolean);
  let resumo = null;
  const r = corpo?.resumo;
  if (r && typeof r === 'object') {
    const porTipo = {}; for (const k of TIPOS_PEND) { const n = inteiro(r.porTipo?.[k]); if (n != null) porTipo[k] = n; }
    const lojasAtivas = inteiro(r.lojasAtivas), lojasComCadastroIncompleto = inteiro(r.lojasComCadastroIncompleto);
    if (lojasAtivas != null || lojasComCadastroIncompleto != null) resumo = { ...(lojasAtivas != null ? { lojasAtivas } : {}), ...(lojasComCadastroIncompleto != null ? { lojasComCadastroIncompleto } : {}), porTipo };
  }
  return { pergunta, telas, resumo };
}

export const SISTEMA = `Você é o Assistente Virtual do "Painel de Gestão | Esposende", sistema interno de uma rede de lojas de calçados. Responda SEMPRE em português do Brasil, em no máximo 120 palavras, de forma objetiva.
Seu papel: explicar onde encontrar informações no painel e o que significam os termos do painel (cadastro de lojas, contratos de locação, seguros, faltas de caixa, IEO, FCX, DFC, RH, backup).
Regras: (1) nunca invente números, nomes, valores ou dados de lojas ou pessoas — você NÃO tem acesso a eles; (2) nunca peça nem repita CPF, CNPJ, salário, e-mail ou telefone; (3) para indicar uma tela, use SOMENTE os caminhos da lista "Telas que o usuário pode abrir"; se a informação estiver numa tela que não está na lista, diga que o perfil dele não abre essa tela e que o Master libera em Gestão de Acessos; (4) se a pergunta não for sobre o painel, diga em uma frase que só ajuda com o painel; (5) sugira, quando fizer sentido, as perguntas "Quais lojas estão faltando cadastro?" ou "Resumo de pendências".`;

export function montarMensagem({ pergunta, telas, resumo }) {
  const partes = [];
  partes.push('Telas que o usuário pode abrir:\n' + (telas.length ? telas.map(t => '- ' + t).join('\n') : '(nenhuma informada)'));
  if (resumo) partes.push('Contagens do cadastro de lojas (sem nomes): ' + JSON.stringify(resumo));
  partes.push('Pergunta do usuário (dados pessoais já ocultados):\n' + pergunta);
  return partes.join('\n\n');
}

async function requisitar(fetchImpl, url, init, timeoutMs) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeoutMs);
  try { return await fetchImpl(url, { ...init, signal: ac.signal }); }
  catch (e) { throw new ErroHttp(e?.name === 'AbortError' ? 504 : 502, e?.name === 'AbortError' ? 'A IA demorou demais para responder. Tente de novo.' : 'Não foi possível falar com o provedor de IA agora. Tente de novo em instantes.'); }
  finally { clearTimeout(t); }
}
const corpoErro = async r => { try { const j = await r.json(); return limpo(j?.error?.message || j?.error || j?.message || ''); } catch { return ''; } };
function erroDoProvedor(cfg, status, msg) {
  const nome = PROVEDORES[cfg.provedor], det = ocultarChave(msg, cfg.chave).slice(0, 200);
  if (status === 401 || status === 403) return new ErroHttp(502, `${nome} recusou a chave de API. O Master confere a chave em Configurações → Integrações.`, { provedorStatus: status, detalhe: det });
  if (status === 404) return new ErroHttp(502, `${nome} não encontrou o modelo "${cfg.modelo}". Ajuste o modelo em Configurações → Integrações.`, { provedorStatus: status, detalhe: det });
  if (status === 429) return new ErroHttp(429, `${nome} limitou as chamadas (limite de uso ou saldo). Aguarde um pouco e tente de novo.`, { provedorStatus: status, detalhe: det });
  return new ErroHttp(502, `${nome} respondeu com erro ${status}.`, { provedorStatus: status, detalhe: det });
}

async function chamarAnthropic(cfg, usuario, fetchImpl, timeoutMs) {
  const corpo = JSON.stringify({ model: cfg.modelo, max_tokens: MAX_TOKENS, system: SISTEMA, messages: [{ role: 'user', content: usuario }] });
  let r, ultimo = '';
  const versoes = [...new Set([limpo(cfg.versaoApi), ...ANTHROPIC_VERSOES].filter(Boolean))];
  for (const v of versoes) {
    r = await requisitar(fetchImpl, cfg.baseUrl + '/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': cfg.chave, 'anthropic-version': v }, body: corpo }, timeoutMs);
    if (r.ok) break;
    ultimo = await corpoErro(r.clone?.() || r);
    if (!(r.status === 400 && /anthropic-version|version/i.test(ultimo))) break;
  }
  if (!r.ok) throw erroDoProvedor(cfg, r.status, ultimo || await corpoErro(r));
  const j = await r.json().catch(() => null);
  return (Array.isArray(j?.content) ? j.content : []).filter(b => b?.type === 'text').map(b => b.text).join('\n');
}
async function chamarOpenAI(cfg, usuario, fetchImpl, timeoutMs) {
  const r = await requisitar(fetchImpl, cfg.baseUrl + '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cfg.chave },
    body: JSON.stringify({ model: cfg.modelo, max_tokens: MAX_TOKENS, messages: [{ role: 'system', content: SISTEMA }, { role: 'user', content: usuario }] }) }, timeoutMs);
  if (!r.ok) throw erroDoProvedor(cfg, r.status, await corpoErro(r));
  const j = await r.json().catch(() => null);
  return String(j?.choices?.[0]?.message?.content ?? '');
}

/** Pergunta à IA configurada. fetchImpl é injetável (testes). Devolve só o texto, já sem chave e com dados pessoais mascarados. */
export async function perguntar({ cfg, contexto, fetchImpl = globalThis.fetch, timeoutMs }) {
  if (!cfg?.ok) throw new ErroHttp(503, cfg?.motivo || MOTIVO_SEM_CHAVE, { configurado: false });
  const ms = Number(timeoutMs) || Number(process.env.IA_TIMEOUT_MS) || 25000, t0 = Date.now(), usuario = montarMensagem(contexto);
  let texto;
  try { texto = cfg.provedor === 'anthropic' ? await chamarAnthropic(cfg, usuario, fetchImpl, ms) : await chamarOpenAI(cfg, usuario, fetchImpl, ms); }
  catch (e) { if (e instanceof ErroHttp) { if (e.extra?.detalhe) e.extra.detalhe = ocultarChave(e.extra.detalhe, cfg.chave); e.message = ocultarChave(e.message, cfg.chave); } throw e; }
  texto = mascarar(ocultarChave(texto, cfg.chave), 1500).trim();
  if (!texto) throw new ErroHttp(502, 'A IA não devolveu resposta. Tente de novo.');
  return { texto: texto.slice(0, 1500), provedor: cfg.provedor, modelo: cfg.modelo, ms: Date.now() - t0 };
}
