/* GET /api/mudancas?desde=<seq> — coleções alteradas desde a última consulta (sincroniza os computadores).
   desde=-1 devolve só o número atual. O painel consulta a cada poucos segundos e relê só o que mudou.
   v15.16 · O log só guarda 3 dias (a limpeza anota o maior seq descartado em painel_mudancas_marca). Se o cursor do computador for ANTERIOR a essa marca (ficou offline/adormecido mais de 3 dias) ele pode ter perdido avisos:
   a resposta traz TODAS as coleções que ele pode ler (`resync: true`) e o painel — que já relê cada coleção avisada — refaz a leitura completa. Uma consulta só ao banco (a marca vem junto). */
import { q } from '../lib/db.mjs';
import { json, erro, rota } from '../lib/http.mjs';
import { sessaoDe } from '../lib/sessao.mjs';
import { podeLer } from '../lib/documentos.mjs';
import { salariosLiberados, ehColecaoSalarios } from '../lib/arvore-rh.mjs';

export default rota(async req => {
  const sess = await sessaoDe(req); if (!sess) return erro(401, 'Sessão encerrada. Faça login de novo.');
  const desde = Number(new URL(req.url).searchParams.get('desde'));
  if (!Number.isFinite(desde) || desde < 0) {
    let r; /* o número atual nunca fica abaixo da marca da limpeza (log vazio depois da purga) — senão a 1ª consulta seguinte pediria uma releitura à toa */
    try { [r] = await q('SELECT GREATEST(COALESCE(max(seq), 0), COALESCE((SELECT seq_purgado FROM painel_mudancas_marca WHERE id = 1), 0))::bigint AS seq FROM mudancas'); }
    catch (e) { if (e?.code !== '42P01') throw e; [r] = await q('SELECT COALESCE(max(seq), 0)::bigint AS seq FROM mudancas'); }
    return json(200, { seq: Number(r.seq), colecoes: [] });
  }
  let rs, marca = 0, topo = 0;
  try {
    const linhas = await q(`WITH m AS (SELECT COALESCE((SELECT seq_purgado FROM painel_mudancas_marca WHERE id = 1), 0)::bigint AS marca, COALESCE((SELECT max(seq) FROM mudancas), 0)::bigint AS topo)
      SELECT g.colecao, g.s, m.marca, m.topo FROM m LEFT JOIN (SELECT colecao, max(seq)::bigint AS s FROM mudancas WHERE seq > $1 GROUP BY colecao ORDER BY s LIMIT 5000) g ON true`, [desde]);
    marca = Number(linhas[0]?.marca || 0); topo = Number(linhas[0]?.topo || 0); rs = linhas.filter(r => r.colecao != null);
  } catch (e) { if (e?.code !== '42P01') throw e; rs = await q('SELECT colecao, max(seq)::bigint AS s FROM mudancas WHERE seq > $1 GROUP BY colecao ORDER BY s LIMIT 5000', [desde]); } /* banco ainda sem a migração da v15.16 */
  const resync = marca > 0 && desde < marca;
  if (resync) rs = (await q(`SELECT DISTINCT colecao FROM documentos ORDER BY colecao LIMIT 5000`)).map(r => ({ colecao: r.colecao, s: topo }));
  const seq = rs.reduce((m, r) => Math.max(m, Number(r.s)), resync ? Math.max(desde, topo) : desde);
  const cols = rs.map(r => r.colecao), arv = cols.some(ehColecaoSalarios) && !sess.trocaPendente ? await salariosLiberados(sess) : null; /* v14.12: o gestor de topo também é avisado das mudanças de salário (só leem os da própria árvore) */
  return json(200, { seq, colecoes: cols.filter(c => podeLer(sess, c) || (arv && ehColecaoSalarios(c))), ...(resync ? { resync: true } : {}) });
});
export const config = { path: '/api/mudancas' };
