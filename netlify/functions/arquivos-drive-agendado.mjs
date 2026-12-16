/* Rotina programada (Netlify Scheduled Function) — v15.16: refaz o envio ao Google Drive dos anexos que ficaram no Postgres porque o Drive não respondeu na hora do upload
   (e, só com STORAGE_MIGRAR_ANTIGOS=1, move também os anexos antigos, de antes da v15.16). Roda uma vez por dia, 00:30 de Brasília (03:30 UTC), depois do backup das 23:59.
   Sem o Drive configurado (STORAGE_WEBHOOK_URL + STORAGE_SECRET) encerra na hora com 204, sem abrir conexão com o banco. Limite do Netlify: 30 s (o envio para em ~18 s e a rodada seguinte continua).
   Só apaga as partes do Postgres depois de o Drive confirmar o envio (ID + SHA-256 + tamanho). O log traz só contagens. */
import { estado } from '../lib/storage-nuvem.mjs';
import { migrarPendentes } from '../lib/arquivos-drive.mjs';

export default async () => {
  if (!estado().ativo) return new Response(null, { status: 204 });
  try {
    const r = await migrarPendentes();
    console.info('[painel][arquivos-drive]', `${r.tentados} tentado(s), ${r.migrados} no Drive, ${r.falhas} falha(s), ${r.restantes} ainda no Postgres`);
    return new Response(JSON.stringify({ ok: true, ...r }), { status: 200, headers: { 'content-type': 'application/json' } });
  } catch (e) {
    console.error('[painel][arquivos-drive] FALHOU —', String(e?.message || e).split('\n')[0].slice(0, 300));
    return new Response(JSON.stringify({ ok: false }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};
export const config = { schedule: '30 3 * * *' };
