/* /api/ia-assistente   (v15.17) — IA OPCIONAL do Assistente Virtual do painel (só quando o comando do painel não entende a pergunta e o usuário aceita enviar).
   POST { pergunta, telas?: string[], resumo?: { lojasAtivas, lojasComCadastroIncompleto, porTipo } }  →  { ok:true, texto, provedor, modelo, ms }
   Sem consulta ao banco de dados do painel (só a leitura da chave em config/integracoes, a mesma da leitura de contratos), sem gravação e sem auditoria de conteúdo.
   O servidor reavalia tudo o que o navegador mandou: pergunta mascarada (CPF/CNPJ/e-mail/telefone), telas só como texto, contagens só numéricas — nunca nome, salário, PDI ou DFC.
   Permissão: qualquer usuário logado (a resposta é só orientação de navegação). Limite: 20 perguntas a cada 5 minutos por sessão. Códigos: 400 pergunta vazia · 401 sem sessão · 429 limite
   · 502 provedor recusou/falhou · 503 sem chave configurada · 504 a IA demorou. */
import { json, erro, rota, ErroHttp } from '../lib/http.mjs';
import { sessaoDe } from '../lib/sessao.mjs';
import { q } from '../lib/db.mjs';
import { CAMINHO_INTEGRACOES } from '../lib/integracoes.mjs';
import { resolverConfig, limiteExcedido, dependencias, MOTIVO_SEM_CHAVE } from '../lib/ia-leitor.mjs';
import { sanitizarContexto, perguntar } from '../lib/ia-assistente-1517.mjs';

const env = k => String((globalThis.Netlify?.env?.get?.(k) ?? process.env[k]) ?? '').trim();
const ENV = () => ({ ANTHROPIC_API_KEY: env('ANTHROPIC_API_KEY'), OPENAI_API_KEY: env('OPENAI_API_KEY'), IA_PROVEDOR: env('IA_PROVEDOR'), IA_MODELO: env('IA_MODELO'), ANTHROPIC_MODEL: env('ANTHROPIC_MODEL'),
  OPENAI_MODEL: env('OPENAI_MODEL'), ANTHROPIC_BASE_URL: env('ANTHROPIC_BASE_URL'), OPENAI_BASE_URL: env('OPENAI_BASE_URL') });

export default rota(async req => {
  if (req.method !== 'POST') return erro(405, 'Método não permitido.');
  const sess = await sessaoDe(req);
  if (!sess || sess.trocaPendente) return erro(401, 'Sessão encerrada. Faça login de novo.');
  let corpo; try { corpo = await req.json(); } catch { throw new ErroHttp(400, 'Corpo da requisição inválido (JSON).'); }
  const contexto = sanitizarContexto(corpo);
  const [r] = await q('SELECT dados FROM documentos WHERE caminho = $1', [CAMINHO_INTEGRACOES]);
  const cfg = resolverConfig(r?.dados || null, ENV());
  if (!cfg.ok) return erro(503, cfg.motivo || MOTIVO_SEM_CHAVE, { configurado: false });
  if (limiteExcedido('assistente:' + sess.tokenHash)) return erro(429, 'Muitas perguntas à IA em pouco tempo. Aguarde alguns minutos.');
  const resp = await perguntar({ cfg, contexto, fetchImpl: dependencias.fetch || globalThis.fetch });
  return json(200, { ok: true, texto: resp.texto, provedor: resp.provedor, modelo: resp.modelo, ms: resp.ms });
});
export const config = { path: ['/api/ia-assistente'] };
