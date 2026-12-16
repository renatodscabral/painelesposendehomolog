/* Conexão com o Netlify Database (Postgres). getDatabase() lê NETLIFY_DB_URL, que o Netlify injeta sozinho. */
import { getDatabase } from '@netlify/database';

let _db = null;
export const db = () => (_db ||= getDatabase());

/** Consulta parametrizada ($1, $2…) — devolve as linhas. */
export async function q(texto, params = []) { return (await db().pool.query(texto, params)).rows; }

/** Transação: BEGIN … COMMIT na mesma conexão (ROLLBACK em erro). */
export async function tx(fn) {
  const c = await db().pool.connect();
  try {
    await c.query('BEGIN');
    const r = await fn(async (texto, params = []) => (await c.query(texto, params)).rows);
    await c.query('COMMIT'); return r;
  } catch (e) { try { await c.query('ROLLBACK'); } catch { /* conexão perdida */ } throw e; }
  finally { c.release(); }
}

/** Limpeza do que é só "técnico" (log de mudanças com mais de 3 dias, sessões vencidas, tentativas de login antigas, envios de arquivo abandonados).
    v15.16: no máximo UMA vez por hora por instância do servidor (antes: sorteio de 2% das gravações — em hora de pico rodava dezenas de vezes por hora; com pouco uso podia ficar dias sem rodar).
    O maior seq descartado do log de mudanças fica em painel_mudancas_marca: quem ficou offline mais que 3 dias (cursor anterior à marca) é mandado reler tudo (ver functions/mudancas.mjs). */
export const FAXINA_INTERVALO_MS = 3600e3;
let _faxinaEm = 0;
export function reiniciarFaxina() { _faxinaEm = 0; }
export async function faxina({ forcar = false } = {}) {
  const agora = Date.now(); if (!forcar && agora - _faxinaEm < FAXINA_INTERVALO_MS) return;
  _faxinaEm = agora;
  try {
    const [d] = await q(`WITH d AS (DELETE FROM mudancas WHERE em < now() - interval '3 days' RETURNING seq) SELECT count(*)::int AS n, max(seq)::text AS topo FROM d`);
    if (d?.n > 0) { try { await q(`INSERT INTO painel_mudancas_marca (id, seq_purgado) VALUES (1, $1::bigint) ON CONFLICT (id) DO UPDATE SET seq_purgado = GREATEST(painel_mudancas_marca.seq_purgado, EXCLUDED.seq_purgado), atualizado_em = now()`, [d.topo]); } catch { /* migração da v15.16 ainda não aplicada: sem a marca, vale a releitura completa diária do painel */ } }
    await q(`DELETE FROM sessoes WHERE expira_em < now()`);
    await q(`DELETE FROM tentativas_login WHERE em < now() - interval '1 day'`);
    await q(`DELETE FROM arquivos WHERE NOT concluido AND criado_em < now() - interval '1 day'`);
  } catch { /* não bloqueia a gravação */ }
}
