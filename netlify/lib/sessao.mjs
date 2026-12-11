/* Sessão do login por CPF: token aleatório no cookie HttpOnly; no banco só o SHA-256 do token. */
import { createHash, randomBytes } from 'node:crypto';
import { q } from './db.mjs';
import { lerCookie, SESSAO_HORAS } from './http.mjs';
import { nivelDoPerfil } from './regras.mjs';
import { permissoesEfetivas, normalizarPerfil } from './permissoes.mjs';
import { ambienteAtual, normalizarAmbiente } from './ambiente.mjs';
import { diasPolitica, estadoSenha } from './seguranca.mjs'; /* v15.15 */

export const hashToken = t => createHash('sha256').update(String(t)).digest('hex');

export async function criarSessao({ usuarioCaminho, ambiente, trocaPendente, ip, agente }) {
  const token = randomBytes(32).toString('base64url');
  await q(`INSERT INTO sessoes (token_hash, usuario_caminho, ambiente, troca_pendente, expira_em, ip, agente)
           VALUES ($1, $2, $3, $4, now() + ($5 || ' hours')::interval, $6, $7)`,
    [hashToken(token), usuarioCaminho, normalizarAmbiente(ambiente) || ambienteAtual() /* v13.90: 'falco' grava 'rc' (CHECK do banco) */, !!trocaPendente, String(SESSAO_HORAS), ip || null, String(agente || '').slice(0, 300)]);
  return token;
}

/** Sessão válida do cookie, com o usuário atual do banco (perfil e situação relidos a cada requisição). */
export async function sessaoDe(req) {
  const token = lerCookie(req); if (!token) return null;
  const th = hashToken(token);
  const [s] = await q(`SELECT s.token_hash, s.usuario_caminho, s.ambiente, s.troca_pendente, d.doc_id AS uid, d.dados AS usuario, r.dados AS recursos, g.dados AS seguranca
                       FROM sessoes s LEFT JOIN documentos d ON d.caminho = s.usuario_caminho LEFT JOIN documentos r ON r.caminho = 'config/recursos' LEFT JOIN documentos g ON g.caminho = 'config/seguranca'
                       WHERE s.token_hash = $1 AND s.expira_em > now()`, [th]);
  if (!s) return null;
  if (!s.usuario || s.usuario.ativo === false) { await q('DELETE FROM sessoes WHERE token_hash = $1', [th]); return null; }
  /* v13.88: perfil e permissões relidos do banco a cada requisição e normalizados (strings, booleanos, números e aninhamentos);
     perms = permissões efetivas pela matriz da Gestão de Acessos, com os recursos liberados no ambiente (Homologação: todos). */
  const perfil = normalizarPerfil(s.usuario.perfil), rec = s.recursos || {}, recursoAtivo = k => ambienteAtual() === 'homolog' || !!rec[k]?.ativo;
  /* v15.15 · senha vencida (config/seguranca, padrão 90 dias): a sessão fica como a de "troca pendente" — só o próprio login é lido/gravado até criar uma senha nova */
  const diasSenha = diasPolitica(s.seguranca), senha = estadoSenha(s.usuario, diasSenha);
  return { tokenHash: th, uid: s.uid, caminho: s.usuario_caminho, ambiente: normalizarAmbiente(s.ambiente) || s.ambiente, trocaPendente: !!s.troca_pendente || senha.expirada, senhaExpirada: senha.expirada, senha, diasSenha,
           perfil, nivel: nivelDoPerfil(perfil), usuario: s.usuario, perms: permissoesEfetivas(s.usuario, recursoAtivo), recursoAtivo };
}
