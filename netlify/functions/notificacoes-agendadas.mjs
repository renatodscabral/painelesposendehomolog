/* Rotina programada (Netlify Scheduled Function) — v14.00: Central de Notificações. (v15.16: roda a cada 15 minutos, só das 07:00 às 21:59 de Brasília — ver o fim deste comentário.) Decide, pelo horário de
   Brasília de cada evento (UTC−3, sem horário de verão), o que está na hora de enviar: lembretes de prestação de contas, IEO semanal por
   regional (segunda, 08:00), solicitações acima do SLA (08:30), relatório matinal executivo (07:30), férias, falta de caixa acima da
   tolerância (a cada rodada, ≤ 5 min) e a confirmação do Backup na Nuvem. Cada evento só envia se estiver LIGADO na Central de Notificações.
   Regras do Netlify: só roda no deploy PUBLICADO, não tem URL e tem limite de 30 s (o motor para em 24 s e a rodada seguinte continua).
   Só age onde o recurso gestao_v1400 está ativo; sem as chaves de API (NOTIFICACAO_*) nada é enviado e o aviso aparece no log da Central.
   Para testar sem esperar: Netlify › Functions › notificacoes-agendadas › Run now. O log do Netlify traz só contagens (nenhum dado pessoal).
   v15.16 · CORTE DE CRÉDITOS: de 288 execuções por dia (a cada 5 min) para no máximo 60 (a cada 15 min, só das 07:00 às 21:45 de Brasília = 4 por hora × 15 h; cron em UTC: minutos 0/15/30/45, horas 10 a 23 e 0) — 79% a menos. Fora desse horário, com NOTIFICACOES_DESLIGADAS=1, ou quando a rodada anterior desta
   instância viu que não há módulo/regra ativa (lembrado por 30 min), a função devolve 204 NA HORA, sem abrir conexão com o Postgres (< 5 ms). O que isso muda: "falta de caixa" e a conferência das aprovações passam de a cada 5 para
   a cada 15 min, e um disparo marcado para depois das 21:59 de Brasília não sai (os horários padrão vão de 07:00 a 09:00). Quem precisar do ritmo antigo troca a linha `schedule` (no fim do arquivo) pela expressão de 5 em 5 minutos. */
import { rodarAgendado } from '../lib/notif-motor.mjs';
import { motivoParaPular, registrarRodada } from '../lib/economia-1516.mjs';

/** Uma rodada. `agora`, `ambiente` e `motor` existem para os testes; a Netlify chama o export default sem argumentos. */
export async function executar({ agora = new Date(), ambiente = null, motor = rodarAgendado } = {}) {
  const pular = motivoParaPular({ agora, ambiente });
  if (pular) { console.info('[painel][notificacoes-agendadas] 204 —', pular); return new Response(null, { status: 204 }); }
  try {
    const r = await motor();
    registrarRodada(r, agora.getTime());
    const linha = r.inativo || r.ocupado || r.semRegras ? r.motivo : `${r.hora} · ${(r.eventos || []).map(e => `${e.chave}:${e.adiado ? 'adiado' : e.falhou ? 'falhou' : `${e.enviados || 0}ok/${e.erros || 0}erro`}`).join(' ') || 'nenhum evento na hora'}${r.repetidos ? ` · ${r.repetidos} nova(s) tentativa(s)` : ''}`;
    console.info('[painel][notificacoes-agendadas]', linha);
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
  } catch (e) {
    console.error('[painel][notificacoes-agendadas] FALHOU —', String(e?.message || e).split('\n')[0].slice(0, 300));
    return new Response(JSON.stringify({ ok: false }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
}
export default async () => executar();
export const config = { schedule: '*/15 10-23,0 * * *' }; /* literal de propósito: o Netlify lê o `config` sem executar o arquivo */
