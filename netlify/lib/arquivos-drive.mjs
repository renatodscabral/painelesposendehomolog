/* v15.16 · Anexos no Google Drive. O envio do painel continua em partes de 1 MB para o Postgres (/api/arquivos); ao CONCLUIR, o servidor junta as partes,
   manda para <pasta do cliente>/<Contratos|Viagens|Retaguarda>/ e, SÓ depois de o Drive confirmar (ID + SHA-256 + tamanho), apaga as partes do Postgres e guarda o ID e o link.
   Falhou ou demorou? O arquivo simplesmente continua no Postgres (fallback silencioso) e a rotina das 23:59 tenta de novo. Anexos antigos (sem drive_id) seguem legíveis do Postgres. */
import { q, tx } from './db.mjs';
import * as Storage from './storage-nuvem.mjs';
import { exigido } from './regras.mjs';
import { acessoPorMatriz, normalizarPerfil, tem } from './permissoes.mjs';

export const SUBPASTA_LEGADO = 'Legados';
const env = k => (globalThis.Netlify?.env?.get?.(k) ?? process.env[k] ?? '').trim();
export const migrarAntigos = () => /^(1|true|sim)$/i.test(env('STORAGE_MIGRAR_ANTIGOS'));

/** Termos da Retaguarda (Faltas de Caixa, DVC, Depósitos) só abrem para quem lê essas coleções (a mesma regra que valia para as partes Base64 dentro do documento). */
const podeLer = (sess, col) => !!sess && !sess.trocaPendente && (sess.nivel >= exigido(col, 'r', sess.uid) || acessoPorMatriz(sess, col, 'r')); /* mesma regra de documentos.podeLer (sem puxar o módulo inteiro para esta função) */
/** v15.21 · evidências da Auditoria de Loja (pasta Auditorias): quem aplica a auditoria (Master, ou Operacional com lojas.editar) anexa e abre; o perfil Loja só vê o checklist e o plano de ação, não as fotos. */
const aplicaAuditoria = sess => !!sess && !sess.trocaPendente && normalizarPerfil(sess.perfil) !== 'LOJA' && (sess.nivel >= 3 || tem(sess.perms, 'lojas.editar'));
export const podeAbrirPasta = (sess, pasta) => pasta === 'Auditorias' ? aplicaAuditoria(sess) || (!!sess && !sess.trocaPendente && normalizarPerfil(sess.perfil) !== 'LOJA' && tem(sess.perms, 'lojas.ver')) : (pasta !== 'Retaguarda' || podeLer(sess, 'ret_ocorrencias') || podeLer(sess, 'faltas') || podeLer(sess, 'ret_depositos'));
/** ANEXAR um termo da Retaguarda exige o mesmo que gravar Faltas/DVC/Depósitos: nível de gravação na coleção (ou liberação da matriz) e perfil que não seja Loja (a Loja nunca grava nelas — ver lojaPodeGravar). */
const podeGravarCol = (sess, col) => !!sess && !sess.trocaPendente && (sess.nivel >= exigido(col, 'w', sess.uid) || acessoPorMatriz(sess, col, 'w'));
export const podeGravarPasta = (sess, pasta) => pasta === 'Auditorias' ? aplicaAuditoria(sess) : pasta !== 'Retaguarda' || (!!sess && normalizarPerfil(sess.perfil) !== 'LOJA' && (podeGravarCol(sess, 'ret_ocorrencias') || podeGravarCol(sess, 'faltas') || podeGravarCol(sess, 'ret_depositos')));

async function juntarPartes(id) {
  const rs = await q('SELECT dados FROM arquivo_partes WHERE arquivo_id = $1 ORDER BY n', [id]);
  return Buffer.concat(rs.map(r => r.dados));
}

/** Sobe um arquivo CONCLUÍDO (ainda nas partes do Postgres) para o Drive. → true se ficou no Drive (partes apagadas), false se continua no Postgres. Nunca lança. */
export async function subirParaDrive(a, { timeoutMs } = {}) {
  try {
    if (!Storage.disponivel()) return false;
    const bytes = await juntarPartes(a.id);
    if (!bytes.length || bytes.length !== Number(a.tamanho)) return false;
    const r = await Storage.enviar({ subpasta: a.pasta || SUBPASTA_LEGADO, nome: a.nome, mime: a.tipo, bytes }, { timeoutMs });
    if (!r.ok) return false;
    const gravou = await tx(async t => {
      const ok = await t('UPDATE arquivos SET drive_id = $2, drive_url = $3, drive_em = now() WHERE id = $1 AND drive_id IS NULL AND concluido RETURNING id', [a.id, r.id, r.url || null]);
      if (ok.length) await t('DELETE FROM arquivo_partes WHERE arquivo_id = $1', [a.id]);
      return ok.length > 0;
    });
    if (!gravou) { await Storage.remover(r.id); return false; } /* outra rodada já tinha subido (ou o arquivo foi excluído no meio): a cópia nova vai para a lixeira do Drive */
    return true;
  } catch (e) { console.warn('[painel][storage-nuvem] anexo continua no Postgres —', String(e?.message || e).split('\n')[0].slice(0, 160)); return false; }
}

/** Rotina noturna: refaz o envio dos anexos que ficaram no Postgres porque o Drive não respondeu (arquivos criados na v15.16, com pasta) e — só com STORAGE_MIGRAR_ANTIGOS=1 — move também
    os anexos antigos (sem pasta; vão para a subpasta Legados). Para no orçamento de tempo. → { ativo, tentados, migrados, falhas, restantes } */
export async function migrarPendentes({ limite = 25, orcamentoMs = 18000, timeoutMs = 9000 } = {}) {
  if (!Storage.estado().ativo) return { ativo: false, tentados: 0, migrados: 0, falhas: 0, restantes: 0 };
  const antigos = migrarAntigos(), onde = `concluido AND drive_id IS NULL AND criado_em < now() - interval '10 minutes'${antigos ? '' : ' AND pasta IS NOT NULL'}`;
  const fim = Date.now() + orcamentoMs, lista = await q(`SELECT id, nome, tipo, tamanho, pasta FROM arquivos WHERE ${onde} ORDER BY criado_em LIMIT $1`, [limite]);
  let migrados = 0, falhas = 0, tentados = 0;
  for (const a of lista) {
    if (Date.now() > fim - timeoutMs) break;
    tentados++;
    if (await subirParaDrive(a, { timeoutMs })) migrados++; else { falhas++; if (!Storage.disponivel()) break; }
  }
  const [r] = await q(`SELECT count(*)::int AS n FROM arquivos WHERE ${onde}`);
  return { ativo: true, tentados, migrados, falhas, restantes: r.n };
}

/** Bytes de um anexo que está no Drive. → { ok, bytes, mime } | { ok: false } */
export const lerDoDrive = driveId => Storage.ler(driveId);
