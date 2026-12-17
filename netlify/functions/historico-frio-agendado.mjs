/* Rotina programada (Netlify Scheduled Function) — v15.21: arquiva no Google Drive (pasta Historico_Frio) o detalhe pesado dos meses encerrados há mais de 120 dias
   (lotes de Adquirentes, extratos OFX e logs de auditoria), deixando no PostgreSQL só o índice mensal (< 1 KB) e a "casca" de cada documento.
   Roda uma vez por dia, 00:50 de Brasília (03:50 UTC), depois do backup das 23:59 e do envio de anexos das 00:30. Janela noturna: o painel não é usado e nada fica consultando em segundo plano.
   Encerra na hora (204, sem abrir o banco) quando: o Drive não está configurado · é o ambiente da Falco. Pula quando o recurso gestao_v1521 não está ativo (Produção antes de "Liberar Versão em Produção")
   ou o Master pausou a rotina. Só troca o documento por uma casca depois de o Drive confirmar o envio (ID + SHA-256 + tamanho). O log traz só contagens. Limite do Netlify: 30 s (a rodada para em ~20 s e a seguinte continua). */
import { estado } from '../lib/storage-nuvem.mjs';
import { ambienteAtual } from '../lib/ambiente.mjs';
import { q } from '../lib/db.mjs';
import { rodar, lerConfig } from '../lib/historico-frio-1521.mjs';

export default async () => {
  if (!estado().ativo || ambienteAtual() === 'rc') return new Response(null, { status: 204 });
  try {
    if (ambienteAtual() !== 'homolog') { const [r] = await q(`SELECT dados->'gestao_v1521'->>'ativo' AS a FROM documentos WHERE caminho = 'config/recursos'`); if (r?.a !== 'true') return new Response(null, { status: 204 }); }
    if ((await lerConfig()).pausado) return new Response(JSON.stringify({ ok: true, pausado: true }), { status: 200, headers: { 'content-type': 'application/json' } });
    const r = await rodar({ origem: 'noturna' });
    console.info('[painel][historico-frio]', `${r.meses} mês(es) arquivado(s), ${r.docs} documento(s), ${r.falhas.length} falha(s), ${r.restantes} na fila`);
    return new Response(JSON.stringify({ ok: true, meses: r.meses, docs: r.docs, falhas: r.falhas.length, restantes: r.restantes }), { status: 200, headers: { 'content-type': 'application/json' } });
  } catch (e) {
    console.error('[painel][historico-frio] FALHOU —', String(e?.message || e).split('\n')[0].slice(0, 300));
    return new Response(JSON.stringify({ ok: false }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};
export const config = { schedule: '50 3 * * *' };
