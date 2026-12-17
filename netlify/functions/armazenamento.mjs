/* v15.19 · Saúde do armazenamento híbrido (Google Drive × PostgreSQL) — SÓ O MASTER.
   GET  /api/armazenamento          → contadores de anexos e backups (Drive × PostgreSQL / Legados), estado da ponte e da migração automática. Nunca devolve o endereço nem a chave.
   POST /api/armazenamento/migrar   → UMA rodada curta do operário de migração (corpo opcional { limite }) → { tentados, migrados, falhas, restantes, restantesLegados }.
   O painel só consulta quando o Master abre Backup e dados ou clica em "Atualizar" (sem polling). */
import { json, erro, rota } from '../lib/http.mjs';
import { sessaoDe } from '../lib/sessao.mjs';
import { NIVEL } from '../lib/regras.mjs';
import { painel, migrarLote } from '../lib/armazenamento-1519.mjs';

export default rota(async req => {
  const sess = await sessaoDe(req); if (!sess || sess.trocaPendente) return erro(401, 'Faça login para continuar.');
  if (sess.nivel < NIVEL.admin) return erro(403, 'Só o Master vê a saúde do armazenamento e migra anexos para o Google Drive.');
  const seg = new URL(req.url).pathname.split('/').filter(Boolean); // ['api','armazenamento', 'migrar'?]
  if (!seg[2]) {
    if (req.method !== 'GET') return erro(405, 'Método não permitido.');
    return json(200, await painel());
  }
  if (seg[2] === 'migrar') {
    if (req.method !== 'POST') return erro(405, 'Método não permitido.');
    const c = await req.json().catch(() => ({}));
    return json(200, await migrarLote({ limite: c && c.limite }));
  }
  return erro(404, 'Rota não encontrada.');
});
export const config = { path: ['/api/armazenamento', '/api/armazenamento/*'] };
