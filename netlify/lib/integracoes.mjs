/* Integrações do painel (v15.5): documento config/integracoes — hoje só a IA de leitura de contratos e apólices.
     { ia: { provedor: 'anthropic' | 'openai', chave: 'sk-…', modelo?, atualizadoEm?, atualizadoPor? } }
   A chave é um SEGREDO: só o servidor a lê. Nunca sai pela API de documentos (a leitura devolve chaveConfigurada/chaveFim no lugar), uma gravação sem chave
   NÃO apaga a que já existe (só `removerChave: true` apaga) e o documento fica fora do backup na nuvem (lib/backup-escopo-1413.mjs → DOCS_FORA). */
import { fimDaChave } from './ia-leitor.mjs';

export const CAMINHO_INTEGRACOES = 'config/integracoes';
export const ehIntegracoes = caminho => caminho === CAMINHO_INTEGRACOES;

/** Cópia do documento sem a chave: { ia: { provedor, modelo, chaveConfigurada, chaveFim, … } } */
export function mascarar(dados) {
  const d = { ...(dados || {}) };
  if (d.ia && typeof d.ia === 'object' && !Array.isArray(d.ia)) {
    const { chave, removerChave, ...resto } = d.ia, c = String(chave ?? '').trim();
    d.ia = { ...resto, chaveConfigurada: !!c, chaveFim: fimDaChave(c) };
  }
  return d;
}

/** Gravação pela API de documentos: preserva a chave atual quando a nova vem vazia/ausente; `removerChave: true` a apaga; campos derivados não são gravados. */
export async function proteger(t, dados) {
  const [ex] = await t('SELECT dados FROM documentos WHERE caminho = $1', [CAMINHO_INTEGRACOES]), atual = ex?.dados?.ia || null;
  const d = { ...dados };
  if (d.ia && typeof d.ia === 'object' && !Array.isArray(d.ia)) {
    const ia = { ...d.ia }, remover = ia.removerChave === true; delete ia.removerChave; delete ia.chaveConfigurada; delete ia.chaveFim;
    const nova = String(ia.chave ?? '').trim();
    if (remover) delete ia.chave; else if (nova) ia.chave = nova; else if (atual?.chave) ia.chave = atual.chave; else delete ia.chave;
    d.ia = ia;
  } else if (atual) d.ia = atual;
  return d;
}
