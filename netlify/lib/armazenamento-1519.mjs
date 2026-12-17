/* v15.19 · Painel de Saúde do Google Drive + migração sob demanda (só o Master, em Backup e dados).
   Só LÊ contagens do Postgres e do estado público da ponte (storage-nuvem.estado(): nunca o endereço nem a chave) e, quando o Master clica em "Migrar lote de legados agora",
   roda UMA rodada curta do mesmo operário da rotina das 03:30 UTC (arquivos-drive.subirParaDrive: só apaga as partes do Postgres depois que o Drive confirma ID + SHA-256 + tamanho).
   Diferença para a rotina noturna: a rodada manual leva os anexos antigos (sem pasta → subpasta Legados) mesmo com STORAGE_MIGRAR_ANTIGOS desligado — foi o Master quem pediu, na hora.
   Funções síncronas da Netlify têm ~10 s: cada rodada é pequena (orçamento de 8 s); o painel repete as rodadas e mostra a barra de progresso. Uma rodada por vez por instância (clique duplo não duplica). */
import { q } from './db.mjs';
import * as Storage from './storage-nuvem.mjs';
import { subirParaDrive, migrarAntigos } from './arquivos-drive.mjs';

export const ROTINA_NOTURNA = '03:30 UTC (00:30 em Brasília)';
const n0 = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const semTabela = e => e && (e.code === '42703' || e.code === '42P01'); /* coluna/tabela ainda sem a migração da v15.16 */

/** Contadores do armazenamento híbrido. Nunca lança por falta de migração (devolve zeros e "semMigracao"). */
export async function painel() {
  const e = Storage.estado();
  const out = {
    geradoEm: new Date().toISOString(),
    ponte: { driver: e.driver, configurado: !!e.configurado, ativo: !!e.ativo, disponivel: !!Storage.disponivel(), pasta: e.pasta, pedido: e.pedido || null, ultimoEnvio: null },
    anexos: { drive: { n: 0, bytes: 0 }, legados: { n: 0, bytes: 0 }, recentes: { n: 0, bytes: 0 }, incompletos: 0, semMigracao: false },
    backups: { drive: { n: 0, ultimaEm: null }, postgres: { n: 0, semCopia: 0 }, semMigracao: false },
    migracao: { automatica: !!migrarAntigos(), variavel: 'STORAGE_MIGRAR_ANTIGOS', rotina: ROTINA_NOTURNA },
  };
  try {
    const [r] = await q(`SELECT
        count(*) FILTER (WHERE concluido AND drive_id IS NOT NULL)::int AS drive_n,
        coalesce(sum(tamanho) FILTER (WHERE concluido AND drive_id IS NOT NULL), 0)::float8 AS drive_b,
        count(*) FILTER (WHERE concluido AND drive_id IS NULL AND pasta IS NULL)::int AS leg_n,
        coalesce(sum(tamanho) FILTER (WHERE concluido AND drive_id IS NULL AND pasta IS NULL), 0)::float8 AS leg_b,
        count(*) FILTER (WHERE concluido AND drive_id IS NULL AND pasta IS NOT NULL)::int AS rec_n,
        coalesce(sum(tamanho) FILTER (WHERE concluido AND drive_id IS NULL AND pasta IS NOT NULL), 0)::float8 AS rec_b,
        count(*) FILTER (WHERE NOT concluido)::int AS incompletos,
        max(drive_em) AS ultimo
      FROM arquivos`);
    out.anexos = { drive: { n: n0(r.drive_n), bytes: n0(r.drive_b) }, legados: { n: n0(r.leg_n), bytes: n0(r.leg_b) }, recentes: { n: n0(r.rec_n), bytes: n0(r.rec_b) }, incompletos: n0(r.incompletos), semMigracao: false };
    out.ponte.ultimoEnvio = r.ultimo ? new Date(r.ultimo).toISOString() : null;
  } catch (er) { if (!semTabela(er)) throw er; out.anexos.semMigracao = true; }
  try {
    const [d] = await q('SELECT count(*)::int AS n, max(enviado_em) AS ultima FROM painel_backups_drive');
    const [h] = await q('SELECT count(*)::int AS n, count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM painel_backups_drive x WHERE x.ponto_id = painel_backups_historico.id))::int AS sem FROM painel_backups_historico');
    out.backups = { drive: { n: n0(d.n), ultimaEm: d.ultima ? new Date(d.ultima).toISOString() : null }, postgres: { n: n0(h.n), semCopia: n0(h.sem) }, semMigracao: false };
  } catch (er) { if (!semTabela(er)) throw er; out.backups.semMigracao = true; }
  return out;
}

let _rodando = false;
/** UMA rodada controlada: anexos antigos primeiro (pasta nula → Legados), depois os recentes que o Drive deixou para trás. Para no orçamento de tempo. */
export async function migrarLote({ limite = 8, orcamentoMs = 8000, timeoutMs = 4000 } = {}) {
  const e = Storage.estado();
  if (!e.ativo) return { ok: false, motivo: e.pedido === 'postgres' ? 'o Drive está desligado de propósito (STORAGE_DRIVER=postgres)' : 'a ponte com o Drive não está configurada', tentados: 0, migrados: 0, falhas: 0, restantes: 0, restantesLegados: 0 };
  if (_rodando) return { ok: false, ocupado: true, motivo: 'já existe uma rodada em andamento — aguarde terminar', tentados: 0, migrados: 0, falhas: 0, restantes: 0, restantesLegados: 0 };
  _rodando = true;
  try {
    const lim = Math.min(Math.max(parseInt(limite, 10) || 8, 1), 20), fim = Date.now() + Math.min(Math.max(parseInt(orcamentoMs, 10) || 8000, 2000), 9000);
    const lista = await q(`SELECT id, nome, tipo, tamanho, pasta FROM arquivos WHERE concluido AND drive_id IS NULL AND criado_em < now() - interval '10 minutes'
                           ORDER BY (pasta IS NULL) DESC, criado_em LIMIT $1`, [lim]);
    let tentados = 0, migrados = 0, falhas = 0, motivo = '';
    for (const a of lista) {
      if (Date.now() > fim - timeoutMs) break;
      tentados++;
      if (await subirParaDrive(a, { timeoutMs })) migrados++; else { falhas++; if (!Storage.disponivel()) { motivo = 'o Drive não respondeu; ele entra em descanso por alguns instantes'; break; } }
    }
    const [r] = await q(`SELECT count(*)::int AS n, count(*) FILTER (WHERE pasta IS NULL)::int AS leg FROM arquivos WHERE concluido AND drive_id IS NULL AND criado_em < now() - interval '10 minutes'`);
    return { ok: true, tentados, migrados, falhas, restantes: r.n, restantesLegados: r.leg, ...(motivo ? { motivo } : {}) };
  } finally { _rodando = false; }
}
/** Só para os testes. */
export const _reiniciar1519 = () => { _rodando = false; };
