/* v15.21 · Auditoria de Loja — rotas (as regras de quem pode o quê estão em lib/auditoria-loja-1521.mjs).
   GET    /api/auditoria-loja              → modelos (5 pilares), visitas e planos de ação do ESCOPO de quem pediu (perfil Loja: só a própria filial, só auditorias concluídas)
   POST   /api/auditoria-loja/modelo       → { pilarId, nome?, itens[] }            só o Master (criar/editar/inativar perguntas e pesos)
   POST   /api/auditoria-loja/visita       → { lojaId, pilarId, data? }             abre um rascunho com as perguntas ativas do pilar
   PUT    /api/auditoria-loja/visita/<id>  → { itens:[{ id, resp, obs, anexos }], concluir? }   salva as respostas; concluir calcula o score e abre os planos de ação
   DELETE /api/auditoria-loja/visita/<id>  → descarta um rascunho
   PUT    /api/auditoria-loja/plano/<id>   → { responsavel?, prazo?, status?, obsPlano? }   baixa/andamento do plano de ação
   Só funciona com o recurso gestao_v1521 ligado no ambiente (Homologação: sempre) e nunca no ambiente da Falco. Evidências: /api/arquivos com pasta "Auditorias" (Drive). */
import { json, erro, rota } from '../lib/http.mjs';
import { sessaoDe } from '../lib/sessao.mjs';
import { ambienteAtual } from '../lib/ambiente.mjs';
import { painel, salvarModelo, criarVisita, atualizarVisita, excluirRascunho, atualizarPlano } from '../lib/auditoria-loja-1521.mjs';

export default rota(async req => {
  if (ambienteAtual() === 'rc') return erro(404, 'Rota não encontrada.'); /* a Falco não tem este módulo */
  const sess = await sessaoDe(req); if (!sess || sess.trocaPendente) return erro(401, 'Faça login para continuar.');
  if (!sess.recursoAtivo('gestao_v1521')) return erro(403, 'A Auditoria de Loja (v15.21) ainda não foi liberada neste ambiente.');
  const seg = new URL(req.url).pathname.split('/').filter(Boolean); // ['api','auditoria-loja', recurso?, id?]
  const [, , recurso, id] = seg;
  if (!recurso) { if (req.method !== 'GET') return erro(405, 'Método não permitido.'); return json(200, await painel(sess)); }
  const corpo = async () => (await req.json().catch(() => null)) || {};
  if (recurso === 'modelo' && req.method === 'POST') return json(200, await salvarModelo(sess, await corpo()));
  if (recurso === 'visita') {
    if (!id && req.method === 'POST') return json(201, await criarVisita(sess, await corpo()));
    if (id && req.method === 'PUT') return json(200, await atualizarVisita(sess, decodeURIComponent(id), await corpo()));
    if (id && req.method === 'DELETE') return json(200, await excluirRascunho(sess, decodeURIComponent(id)));
  }
  if (recurso === 'plano' && id && req.method === 'PUT') return json(200, await atualizarPlano(sess, decodeURIComponent(id), await corpo()));
  return erro(404, 'Rota não encontrada.');
});
export const config = { path: ['/api/auditoria-loja', '/api/auditoria-loja/*'] };
