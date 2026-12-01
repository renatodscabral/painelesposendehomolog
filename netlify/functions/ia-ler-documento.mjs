/* /api/ia-ler-documento   (v15.5) — Leitura de contratos e apólices por IA, feita no servidor.
   Antes (v15.4.x) a leitura só existia dentro do claude.ai; no Netlify o painel mostrava "Leitura por IA indisponível neste acesso". Agora o navegador extrai o texto
   do PDF (PDF.js) e manda para cá; esta função chama a Anthropic (Claude) ou a OpenAI com a chave que o Master salvou em Configurações → Integrações
   (config/integracoes) ou, se não houver, com ANTHROPIC_API_KEY / OPENAI_API_KEY do Netlify. A chave nunca sai do servidor.

   GET  /api/ia-ler-documento
        → { disponivel, configurado, origem?, provedor?, modelo?, chaveFim?, motivo?, tipos }        (sem a chave; quem edita contratos/apólices pode consultar)
   POST /api/ia-ler-documento   { tipo: 'contrato'|'apolice'|'contrato-resumo'|'apolice-resumo', texto, imagens?: [{ mediaType, data(base64) }] }
        → { ok:true, json, provedor, modelo, origem, ms, truncado? }
   POST { acao:'testar', provedor?, chave?, modelo? }     (só Master)  → lê um contrato de exemplo; com chave informada testa ESSA chave sem salvar
   POST { acao:'salvar', provedor, chave?, modelo?, removerChave? }   (só Master)  → grava config/integracoes (chave vazia mantém a atual)
   Códigos: 400 entrada inválida · 401 sem sessão · 403 sem permissão · 413 grande demais · 429 limite (local ou do provedor) · 502 provedor recusou/falhou
            503 sem chave configurada (mensagem com o que configurar) · 504 a IA demorou. Permissão: lojas.contratos.editar, lojas.contrato.editar ou ia.resumo (Master: todas). */
import { json, erro, rota, ErroHttp } from '../lib/http.mjs';
import { sessaoDe } from '../lib/sessao.mjs';
import { tem } from '../lib/permissoes.mjs';
import { q } from '../lib/db.mjs';
import { gravar } from '../lib/documentos.mjs';
import { CAMINHO_INTEGRACOES } from '../lib/integracoes.mjs';
import { resolverConfig, statusPublico, validarEntrada, lerDocumento, limiteExcedido, dependencias, TIPOS, PROVEDORES, MODELO_PADRAO, provedorDaChave, MOTIVO_SEM_CHAVE } from '../lib/ia-leitor.mjs';

const PERMS_LEITURA = ['lojas.contratos.editar', 'lojas.contrato.editar', 'ia.resumo'];
const pode = sess => !!sess && !sess.trocaPendente && PERMS_LEITURA.some(p => tem(sess.perms, p));
const ehMaster = sess => !!sess && !sess.trocaPendente && tem(sess.perms, '*');
const env = k => String((globalThis.Netlify?.env?.get?.(k) ?? process.env[k]) ?? '').trim();
const ENV = () => ({ ANTHROPIC_API_KEY: env('ANTHROPIC_API_KEY'), OPENAI_API_KEY: env('OPENAI_API_KEY'), IA_PROVEDOR: env('IA_PROVEDOR'), IA_MODELO: env('IA_MODELO'), ANTHROPIC_MODEL: env('ANTHROPIC_MODEL'),
  OPENAI_MODEL: env('OPENAI_MODEL'), ANTHROPIC_BASE_URL: env('ANTHROPIC_BASE_URL'), OPENAI_BASE_URL: env('OPENAI_BASE_URL') });

async function configAtual() {
  const [r] = await q('SELECT dados FROM documentos WHERE caminho = $1', [CAMINHO_INTEGRACOES]);
  return resolverConfig(r?.dados || null, ENV());
}

const CONTRATO_TESTE = `CONTRATO DE LOCAÇÃO COMERCIAL (TRECHO PARA TESTE DE LEITURA)
LOCADOR: EMPREENDIMENTOS EXEMPLO LTDA, CNPJ 11.444.777/0001-61. LOCATÁRIA: ESPOSENDE COMERCIO DE CALCADOS LTDA. Imóvel: Loja 101, Shopping Exemplo, Recife/PE.
Prazo: 60 (sessenta) meses, de 01/03/2026 a 28/02/2031. Aluguel mínimo mensal: R$ 12.500,00, reajustado anualmente em março pelo IGP-M/FGV.
Aluguel percentual: 6% do faturamento bruto da loja, devendo-se o maior valor entre o mínimo e o percentual. Condomínio: R$ 1.800,00 por mês. Fundo de Promoção: R$ 950,00 por mês.`;

export default rota(async req => {
  const sess = await sessaoDe(req);
  if (!sess || sess.trocaPendente) return erro(401, 'Sessão encerrada. Faça login de novo.');
  if (!pode(sess)) return erro(403, 'Seu acesso não libera a leitura de documentos por IA (precisa editar Contratos e apólices).');

  if (req.method === 'GET') {
    const cfg = await configAtual();
    return json(200, { disponivel: cfg.ok, ...statusPublico(cfg), tipos: TIPOS, ...(ehMaster(sess) ? { provedores: PROVEDORES, modelosPadrao: MODELO_PADRAO } : {}) });
  }
  if (req.method !== 'POST') return erro(405, 'Método não permitido.');

  let corpo; try { corpo = await req.json(); } catch { throw new ErroHttp(400, 'Corpo da requisição inválido (JSON).'); }
  const acao = String(corpo?.acao || 'ler');
  const fetchImpl = dependencias.fetch || globalThis.fetch;

  if (acao === 'salvar') {
    if (!ehMaster(sess)) return erro(403, 'Só o Master configura as integrações.');
    const chave = String(corpo.chave ?? '').trim(), pedido = String(corpo.provedor || '').toLowerCase();
    const provedor = PROVEDORES[pedido] ? pedido : provedorDaChave(chave);
    if (corpo.removerChave === true) { /* só tira a chave: o provedor e o modelo ficam */ }
    else if (!provedor) return erro(400, 'Escolha o provedor da IA (Anthropic ou OpenAI).');
    if (chave && chave.length < 20) return erro(400, 'A chave de API parece incompleta.');
    if (chave && /\s/.test(chave)) return erro(400, 'A chave de API não pode ter espaços.');
    const modelo = String(corpo.modelo ?? '').trim().slice(0, 80);
    if (modelo && !/^[A-Za-z0-9._:\-\/]+$/.test(modelo)) return erro(400, 'Nome de modelo inválido.');
    const [ex] = await q('SELECT dados FROM documentos WHERE caminho = $1', [CAMINHO_INTEGRACOES]), atual = ex?.dados || {};
    const ia = { ...(atual.ia || {}), ...(provedor ? { provedor } : {}), modelo, atualizadoEm: new Date().toISOString(), atualizadoPor: sess.uid };
    if (!modelo) delete ia.modelo;
    if (chave) ia.chave = chave; else if (corpo.removerChave === true) ia.removerChave = true;
    await gravar(q, sess, CAMINHO_INTEGRACOES, { ...atual, ia });
    const cfg = await configAtual();
    return json(200, { ok: true, ...statusPublico(cfg), disponivel: cfg.ok });
  }

  if (acao === 'testar') {
    if (!ehMaster(sess)) return erro(403, 'Só o Master testa a integração.');
    let cfg;
    if (String(corpo.chave ?? '').trim()) {
      const chave = String(corpo.chave).trim(), provedor = PROVEDORES[String(corpo.provedor || '').toLowerCase()] ? String(corpo.provedor).toLowerCase() : provedorDaChave(chave);
      if (!provedor) return erro(400, 'Escolha o provedor da IA (Anthropic ou OpenAI).');
      cfg = resolverConfig({ ia: { provedor, chave, modelo: String(corpo.modelo || '').trim() } }, ENV());
    } else {
      cfg = await configAtual();
      if (cfg.ok && String(corpo.modelo ?? '').trim()) cfg = { ...cfg, modelo: String(corpo.modelo).trim() };
    }
    if (!cfg.ok) return erro(503, cfg.motivo || MOTIVO_SEM_CHAVE, { configurado: false });
    if (limiteExcedido('teste:' + sess.tokenHash)) return erro(429, 'Muitos testes em pouco tempo. Aguarde alguns minutos.');
    const r = await lerDocumento({ cfg, tipo: 'contrato', texto: CONTRATO_TESTE, fetchImpl });
    const j = r.json || {};
    return json(200, { ok: true, provedor: r.provedor, modelo: r.modelo, origem: cfg.origem, ms: r.ms,
      amostra: { locador: j.locador ?? null, locador_cnpj: j.locador_cnpj ?? null, data_inicio: j.data_inicio ?? null, data_vencimento: j.data_vencimento ?? null, valor_atual: j.valor_atual ?? null, condominio: j.condominio ?? null, fundo_promocao: j.fundo_promocao ?? null } });
  }

  if (acao !== 'ler') return erro(400, 'Ação inválida.');
  const entrada = validarEntrada(corpo);
  const cfg = await configAtual();
  if (!cfg.ok) return erro(503, cfg.motivo || MOTIVO_SEM_CHAVE, { configurado: false, ...(cfg.detalhe ? { detalhe: cfg.detalhe } : {}) });
  if (limiteExcedido('ler:' + sess.tokenHash)) return erro(429, 'Muitas leituras por IA em pouco tempo. Aguarde alguns minutos e tente de novo.');
  const r = await lerDocumento({ cfg, tipo: entrada.tipo, texto: entrada.texto, imagens: entrada.imagens, fetchImpl });
  return json(200, { ok: true, json: r.json, provedor: r.provedor, modelo: r.modelo, origem: r.origem, ms: r.ms, ...(entrada.truncado ? { truncado: true } : {}) });
});
export const config = { path: ['/api/ia-ler-documento'] };
