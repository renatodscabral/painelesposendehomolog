/* v15.21 · Histórico Frio (> 120 dias) no Google Drive — SÓ O MASTER (regras e garantias em lib/historico-frio-1521.mjs).
   GET  /api/historico-frio                         → ponte, janela, pausa, candidatos por classe, fila, meses já arquivados (índices < 1 KB) e a última rodada
   POST /api/historico-frio/arquivar                → { classe?, mes?, forcar? } roda UMA rodada curta (o painel repete até acabar); com classe+mes arquiva só aquele mês
   POST /api/historico-frio/pausa                   → { pausado } liga/desliga a rotina noturna
   GET  /api/historico-frio/detalhe?classe=&mes=    → "Carregar detalhe do Drive": visão somente leitura do mês arquivado (confere o SHA-256)
   POST /api/historico-frio/restaurar               → { classe, mes } devolve os originais ao PostgreSQL
   O painel só consulta quando o Master abre Backup e dados ou clica nos botões (sem polling). Só com o recurso gestao_v1521 ligado; nunca no ambiente da Falco. */
import { json, erro, rota } from '../lib/http.mjs';
import { sessaoDe } from '../lib/sessao.mjs';
import { ambienteAtual } from '../lib/ambiente.mjs';
import { NIVEL } from '../lib/regras.mjs';
import { painel, rodar, definirPausa, detalhe, restaurar } from '../lib/historico-frio-1521.mjs';

export default rota(async req => {
  if (ambienteAtual() === 'rc') return erro(404, 'Rota não encontrada.');
  const sess = await sessaoDe(req); if (!sess || sess.trocaPendente) return erro(401, 'Faça login para continuar.');
  if (sess.nivel < NIVEL.admin) return erro(403, 'Só o Master gerencia o Histórico Frio.');
  if (!sess.recursoAtivo('gestao_v1521')) return erro(403, 'O Histórico Frio (v15.21) ainda não foi liberado neste ambiente.');
  const url = new URL(req.url), seg = url.pathname.split('/').filter(Boolean), acao = seg[2]; // ['api','historico-frio', acao?]
  const corpo = async () => (await req.json().catch(() => null)) || {};
  if (!acao) { if (req.method !== 'GET') return erro(405, 'Método não permitido.'); return json(200, await painel()); }
  if (acao === 'arquivar' && req.method === 'POST') { const c = await corpo(); return json(200, await rodar({ uid: sess.uid, origem: 'manual', orcamentoMs: 22000, maxMeses: 3, classe: c.classe, mes: c.mes, forcar: c.forcar === true })); }
  if (acao === 'pausa' && req.method === 'POST') return json(200, await definirPausa(sess.uid, (await corpo()).pausado === true));
  if (acao === 'detalhe' && req.method === 'GET') return json(200, await detalhe(url.searchParams.get('classe'), url.searchParams.get('mes')));
  if (acao === 'restaurar' && req.method === 'POST') { const c = await corpo(); return json(200, await restaurar(sess.uid, c.classe, c.mes)); }
  return erro(404, 'Rota não encontrada.');
});
export const config = { path: ['/api/historico-frio', '/api/historico-frio/*'] };
