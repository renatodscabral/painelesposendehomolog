/* v15.16 · Corte máximo de consumo de créditos do Netlify — peças puras (sem banco) usadas pelas funções:
   1) rotina de notificações só em horário comercial (07:00–21:59 de Brasília) e com "curto-circuito" (204 sem abrir conexão com o Postgres);
   2) ETag / 304 Not Modified nas leituras de /api/docs (a resposta de "nada mudou" não leva JSON nenhum). */
import { createHash } from 'node:crypto';

const env = k => (globalThis.Netlify?.env?.get?.(k) ?? process.env[k] ?? '').trim();
const sim = v => /^(1|true|sim|on)$/i.test(String(v || '').trim());

/* ------------------------------------------------------------------ notificações agendadas */
export const HORA_INI = 7, HORA_FIM = 22;             // [07:00, 22:00) em Brasília; o cron (*/15 10-23,0 * * * em UTC) cobre 07:00–21:45
export const CRON_NOTIFICACOES = '*/15 10-23,0 * * *'; // 10:00–23:45 e 00:00–00:45 UTC = 07:00–20:45 e 21:00–21:45 em Brasília → 60 execuções por dia (eram 288)
export const SEM_REGRA_MS = 30 * 60e3;                 // instância "quente" sem regra ativa: não consulta o banco por 30 min

/** Hora e minuto de Brasília (UTC−3, sem horário de verão desde 2019) de uma data. */
export function horaBrasilia(d = new Date()) { const t = new Date(d.getTime() - 3 * 3600e3); return { h: t.getUTCHours(), m: t.getUTCMinutes() }; }
export const dentroDoHorarioComercial = (d = new Date()) => { const { h } = horaBrasilia(d); return h >= HORA_INI && h < HORA_FIM; };

let _semRegraAte = 0;
export function lembrarSemRegra(agora = Date.now()) { _semRegraAte = agora + SEM_REGRA_MS; }
export function esquecerSemRegra() { _semRegraAte = 0; }
export const semRegraLembrada = (agora = Date.now()) => agora < _semRegraAte;

/** Motivo para NÃO rodar a rodada (nenhuma consulta ao banco), ou null se deve rodar. */
export function motivoParaPular({ agora = new Date(), ambiente = null } = {}) {
  const e = k => (ambiente ? String(ambiente[k] ?? '').trim() : env(k));
  if (sim(e('NOTIFICACOES_DESLIGADAS'))) return 'desligada por NOTIFICACOES_DESLIGADAS';
  if (sim(e('NOTIFICACOES_SEM_JANELA'))) return null; /* válvula: roda toda vez que o cron disparar (sem checar horário comercial nem memória de "sem regra") — também usada pelos testes automáticos */
  if (!dentroDoHorarioComercial(agora)) return 'fora do horário comercial (07:00–21:59 de Brasília)';
  if (semRegraLembrada(agora.getTime())) return 'nenhuma regra ativa (verificado há menos de 30 min)';
  return null;
}
/** Memoriza o resultado de uma rodada real: sem módulo / sem regra ativa → as próximas rodadas desta instância pulam o banco. */
export function registrarRodada(r, agora = Date.now()) { if (r && (r.inativo || r.semRegras)) lembrarSemRegra(agora); else esquecerSemRegra(); }

/* ------------------------------------------------------------------ ETag / 304 */
/** Leituras que NUNCA recebem ETag (continuam "no-store"): usuários e senhas, salários (dependem da árvore de gestão), chave de IA e sessões. */
export function leituraSensivel(caminhoOuColecao) {
  const c = String(caminhoOuColecao || '').replace(/^amb\/[^/]+\//, '');
  return /^(usuarios|salarios|sessoes)(\/|$)/.test(c) || c === 'config/integracoes';
}

const sha = t => createHash('sha256').update(t).digest('hex');
/** Impressão digital de QUEM lê: o que cada pessoa enxerga depende do perfil e das permissões; o ETag de um usuário nunca vale para outro. */
export function impressaoDoLeitor(sess) {
  if (!sess) return 'anonimo';
  const perms = sess.perms instanceof Set ? [...sess.perms].sort() : [];
  return sha(JSON.stringify([sess.uid, sess.nivel, sess.perfil, !!sess.trocaPendente, perms])).slice(0, 24);
}
export const etagDe = partes => `W/"${sha(partes.map(String).join('|')).slice(0, 32)}"`;
/** If-None-Match do navegador bate com o ETag atual? (aceita lista e o prefixo W/) */
export function etagConfere(req, etag) {
  const h = req.headers.get('if-none-match'); if (!h) return false;
  const limpa = x => x.trim().replace(/^W\//, '');
  return h.split(',').some(x => limpa(x) === limpa(etag));
}
export const CABECALHOS_ETAG = etag => ({ etag, 'cache-control': 'private, no-cache', vary: 'Cookie' });
