/* v15.16 · Ponte ÚNICA com o Google Drive pessoal (Google Apps Script publicado como "Aplicativo da Web").
   Anexos de Contratos/Apólices, comprovantes de Viagens, termos da Retaguarda e os backups históricos saem do Postgres do Netlify
   (crédito de armazenamento) e vão para uma pasta do Drive; o Postgres guarda só o ID e o link.

   Variáveis de ambiente do Netlify (cada site — Esposende, Falco, Empório — tem as suas; NADA disto vai para o código):
     STORAGE_DRIVER         gdrive  (padrão quando STORAGE_WEBHOOK_URL e STORAGE_SECRET existem) | postgres (força o armazenamento antigo no Postgres)
     STORAGE_WEBHOOK_URL    endereço do Aplicativo da Web do Apps Script (termina em /exec)
     STORAGE_SECRET         chave de autenticação (o mesmo valor está nas Propriedades do script, nunca no código-fonte)
     STORAGE_PASTA_CLIENTE  pasta raiz do projeto no Drive: Esposende · Falco · Emporio_Tio_Paulo (padrão: Falco no ambiente Falco, Esposende nos demais)
     STORAGE_TIMEOUT_MS     (opcional) espera máxima por chamada ao Drive; padrão 8000 (a função do Netlify tem ~10 s)
     STORAGE_COOLDOWN_MS    (opcional) depois de uma falha de ENVIO, não tenta o Drive por este tempo; padrão 60000

   Regras: (1) qualquer falha do Drive é SILENCIOSA para o usuário — o arquivo/backup continua no Postgres e o envio é refeito depois;
   (2) só se apaga do Postgres depois de o Drive confirmar o envio E devolver o mesmo SHA-256 e o mesmo tamanho; (3) a chave, o endereço e o conteúdo
   nunca vão para o log; (4) o ID do arquivo no Drive só é aceito no formato [A-Za-z0-9_-]. */
import { createHash } from 'node:crypto';
import { ambienteAtual } from './ambiente.mjs';

const env = k => (globalThis.Netlify?.env?.get?.(k) ?? process.env[k] ?? '').trim();

/** Subpastas permitidas dentro da pasta do cliente. */
export const SUBPASTAS = ['Contratos', 'Viagens', 'Retaguarda', 'Backups', 'Legados', 'Outros', 'Auditorias', 'Historico_Frio']; /* v15.21: + Auditorias (evidências da Auditoria de Loja) e Historico_Frio (arquivamento > 120 dias) */
/** Categorias que o painel pode escolher ao enviar um anexo (as demais subpastas são do servidor). */
export const PASTAS_ANEXO = ['Contratos', 'Viagens', 'Retaguarda', 'Auditorias']; /* v15.21: + Auditorias */
export const ID_DRIVE = /^[A-Za-z0-9_-]{10,200}$/;

const num = (v, padrao, min, max) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : padrao; };
const limparPasta = s => String(s || '').replace(/[^A-Za-z0-9 _.\-]/g, '').trim().slice(0, 60);

/** Configuração pública (sem a chave nem o endereço). */
export function estado() {
  const url = env('STORAGE_WEBHOOK_URL'), segredo = env('STORAGE_SECRET'), pedido = env('STORAGE_DRIVER').toLowerCase();
  /* O Apps Script é sempre https. Só para testes automáticos existe uma porta de serviço que aceita http em loopback (127.0.0.1/localhost). */
  const httpsOk = /^https:\/\//i.test(url) || (env('STORAGE_PERMITIR_HTTP_LOCAL') === '1' && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/i.test(url));
  const configurado = !!(url && segredo && httpsOk);
  const driver = pedido === 'postgres' ? 'postgres' : configurado ? 'gdrive' : 'postgres';
  const pasta = limparPasta(env('STORAGE_PASTA_CLIENTE')) || (ambienteAtual() === 'rc' ? 'Falco' : 'Esposende');
  return { ativo: driver === 'gdrive', driver, configurado, pasta, pedido: pedido || null };
}

let _falhaEm = 0;
/** Só para os testes. */
export function reiniciar() { _falhaEm = 0; }
const cooldownMs = () => num(env('STORAGE_COOLDOWN_MS'), 60000, 0, 3600000);
/** O Drive está ligado e não está no "descanso" que vem depois de uma falha de envio? */
export function disponivel() { const e = estado(); return e.ativo && (Date.now() - _falhaEm >= cooldownMs()); }
export const timeoutPadrao = () => num(env('STORAGE_TIMEOUT_MS'), 8000, 1000, 25000);

const sha256 = b => createHash('sha256').update(b).digest('hex');
const motivoCurto = m => String(m || 'erro').replace(/https?:\/\/\S+/gi, '[url]').replace(/\s+/g, ' ').slice(0, 120);
function falha(motivo, { envio = false } = {}) {
  if (envio) _falhaEm = Date.now();
  const m = motivoCurto(motivo);
  console.warn('[painel][storage-nuvem] Drive indisponível —', m);
  return { ok: false, motivo: m };
}

/** POST JSON para o Apps Script (a chave vai no corpo: o Apps Script não lê cabeçalhos). Nunca lança: devolve { ok, ... }. */
async function chamar(corpo, { timeoutMs = timeoutPadrao(), envio = false } = {}) {
  const url = env('STORAGE_WEBHOOK_URL'), segredo = env('STORAGE_SECRET');
  if (!estado().ativo || !url || !segredo) return { ok: false, motivo: 'Drive desligado' };
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { method: 'POST', redirect: 'follow', signal: ctl.signal, headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...corpo, secret: segredo }) });
    const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* resposta de erro em HTML */ }
    if (!j || typeof j !== 'object') return falha(`resposta inválida (HTTP ${r.status})`, { envio });
    if (!r.ok || j.ok !== true) return falha(j.erro || `HTTP ${r.status}`, { envio });
    return j;
  } catch (e) { return falha(e?.name === 'AbortError' ? 'tempo esgotado' : 'sem conexão', { envio }); }
  finally { clearTimeout(t); }
}

/** Envia um arquivo para <pasta do cliente>/<subpasta>/. Confere ID, tamanho e SHA-256 devolvidos pelo Drive. → { ok, id, url, sha256, tamanho } | { ok: false, motivo } */
export async function enviar({ subpasta, nome, mime, bytes }, opcoes = {}) {
  if (!disponivel()) return { ok: false, motivo: estado().ativo ? 'Drive em descanso após falha recente' : 'Drive desligado' };
  const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes || []);
  if (!buf.length) return { ok: false, motivo: 'arquivo vazio' };
  const sub = SUBPASTAS.includes(subpasta) ? subpasta : 'Outros', hash = sha256(buf);
  const r = await chamar({ acao: 'enviar', pasta: estado().pasta, subpasta: sub, nome: String(nome || 'arquivo').slice(0, 200), mime: String(mime || 'application/octet-stream').slice(0, 100), sha256: hash, tamanho: buf.length, base64: buf.toString('base64') }, { ...opcoes, envio: true });
  if (!r.ok) return r;
  if (!ID_DRIVE.test(String(r.id || ''))) return falha('ID inválido devolvido pelo Drive', { envio: true });
  if (String(r.sha256 || '').toLowerCase() !== hash || Number(r.tamanho) !== buf.length) return falha('o Drive não confirmou o mesmo conteúdo (SHA-256/tamanho)', { envio: true });
  return { ok: true, id: String(r.id), url: typeof r.url === 'string' ? r.url.slice(0, 500) : '', sha256: hash, tamanho: buf.length };
}

/** Lê o arquivo do Drive pelo ID. → { ok, bytes, mime, nome } | { ok: false, motivo } (uma nova tentativa; leitura não entra no "descanso") */
export async function ler(id, opcoes = {}) {
  if (!estado().ativo) return { ok: false, motivo: 'Drive desligado' };
  if (!ID_DRIVE.test(String(id || ''))) return { ok: false, motivo: 'ID inválido' };
  const corpo = { acao: 'ler', id, pasta: estado().pasta };
  let r = await chamar(corpo, opcoes);
  if (!r.ok) r = await chamar(corpo, opcoes);
  if (!r.ok) return r;
  const bytes = Buffer.from(String(r.base64 || ''), 'base64');
  if (!bytes.length) return falha('arquivo vazio no Drive');
  return { ok: true, bytes, mime: String(r.mime || 'application/octet-stream'), nome: String(r.nome || '') };
}

/** Manda o arquivo para a lixeira do Drive (recuperável por 30 dias). Falha é só registrada. */
export async function remover(id, opcoes = {}) {
  if (!estado().ativo || !ID_DRIVE.test(String(id || ''))) return { ok: false, motivo: 'nada a remover' };
  return chamar({ acao: 'remover', id, pasta: estado().pasta }, opcoes);
}

/** Teste de ponta a ponta (Master): o Apps Script responde e a chave confere? */
export async function ping(opcoes = {}) { return chamar({ acao: 'ping', pasta: estado().pasta }, opcoes); }
