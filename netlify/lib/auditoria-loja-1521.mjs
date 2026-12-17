/* v15.21 · AUDITORIA DE LOJA (módulo do grupo "Pessoas & Operação").
   Checklists por 5 pilares, aplicados na loja (celular ou computador): cada pergunta recebe Conforme / Não Conforme / N/A, observação e evidências (fotos/PDF no Google Drive, pasta Auditorias).
   Ao CONCLUIR a visita o servidor calcula o Score 0–100 e abre um Plano de Ação para cada item Não Conforme (responsável, prazo e baixa).

   Coleções (todas admin/admin em regras.mjs — só passam por /api/auditoria-loja, que aplica o escopo por filial):
     auditoria_loja_modelos/<pilarId>   { id, pilar, nome, itens:[{ id, texto, peso 1–5, ativo }], atualizadoEm, atualizadoPor }     (só o Master edita; sem documento = modelo padrão deste arquivo)
     auditoria_loja_visitas/<id>        { id, lojaId, data, pilarId, pilarNome, status 'rascunho'|'concluida', itens:[{ id, texto, peso, resp 'C'|'NC'|'NA'|null, obs, anexos:[{ id, nome }] }], score, farol, … }
     auditoria_loja_planos/<id>         { id, visitaId, lojaId, itemId, itemTexto, pilarId, pilarNome, responsavel, prazo, status 'aberto'|'andamento'|'baixado', obs, … }   (id = <visitaId>__<itemId>: idempotente)

   Quem pode o quê (aplicado AQUI, no servidor):
     MASTER ........................ tudo (também edita o modelo: criar, editar e inativar perguntas e pesos)
     OPERACIONAL com lojas.editar .. aplica visitas e edita planos das lojas do seu escopo (usuarios.escopo = loja:<id> | regional:<nome>; sem escopo, todas — o painel ainda recorta pela hierarquia)
     OPERACIONAL com lojas.ver ..... só lê
     LOJA .......................... só LÊ checklists concluídos e planos de ação da PRÓPRIA filial (nunca grava, nunca recebe outra filial, não abre as evidências)
   Score = Σ pesos Conforme ÷ Σ pesos (Conforme + Não Conforme) × 100 (N/A fora da conta). Farol: ≥ 85 verde · ≥ 70 âmbar · < 70 vermelho. */
import { randomBytes } from 'node:crypto';
import { q, tx } from './db.mjs';
import { ErroHttp } from './http.mjs';
import { normalizarPerfil, tem } from './permissoes.mjs';

export const PILARES = [
  { id: 'p1', pilar: 1, nome: 'Frente de Caixa, Cofre & Sangrias' },
  { id: 'p2', pilar: 2, nome: 'Estoque, Reposição & Etiquetagem' },
  { id: 'p3', pilar: 3, nome: 'Vitrine, Layout & Visual Merchandising' },
  { id: 'p4', pilar: 4, nome: 'Prevenção de Perdas & Segurança' },
  { id: 'p5', pilar: 5, nome: 'Atendimento, Equipe & Infraestrutura' },
];
const PADRAO = {
  p1: [['Fundo de troco conferido e dentro do limite definido pela empresa', 2], ['Sangrias feitas nos valores e horários da norma e registradas no sistema', 3], ['Cofre trancado, com controle de acesso e sem dinheiro fora dele', 3],
       ['Fechamento de caixa conferido e assinado pelo gerente', 2], ['Depósitos do dia realizados e comprovantes arquivados', 2], ['Diferenças de caixa (faltas) registradas e justificadas', 3],
       ['Cada operador usa só o próprio login (sem compartilhar senha)', 3], ['Maquininhas e PIN pads funcionando e identificados', 1]],
  p2: [['Produtos com etiqueta de preço visível e correta', 3], ['Reposição de grade e numerações em dia', 2], ['Estoque (back-office) organizado por grade e identificado', 2],
       ['Recebimento de mercadorias conferido e lançado no sistema', 3], ['Contagens/inventário rotativo do mês realizados', 2], ['Coleção antiga (aging) separada e com ação promocional', 2], ['Sem pares desencontrados ou danificados expostos', 2]],
  p3: [['Vitrine atualizada conforme a campanha vigente', 3], ['Iluminação da vitrine e do salão funcionando', 2], ['Layout, ilhas e gôndolas conforme o planograma', 2],
       ['Peças de destaque e promoções sinalizadas (cartazes atualizados)', 2], ['Salão limpo e organizado', 3], ['Fachada, letreiro e placas em bom estado', 2]],
  p4: [['Câmeras (CFTV) funcionando e gravando', 3], ['Antifurto (etiquetas e sensores) em operação', 3], ['Saídas de emergência desobstruídas e sinalizadas', 3], ['Extintores dentro da validade e acessíveis', 3],
       ['Controle de entrada e saída de funcionários e de mercadorias', 2], ['Provadores controlados (nº de peças)', 2], ['Rotina de abertura e fechamento da loja seguida', 2]],
  p5: [['Equipe uniformizada e identificada', 2], ['Atendimento no padrão (abordagem, oferta de Cartão Esposende, Proteção Premiada e Odonto)', 3], ['Escala de trabalho e controle de ponto em dia', 2],
       ['Alinhamentos e treinamentos de meta registrados', 2], ['Banheiros, copa e áreas de apoio limpos', 2], ['Ar-condicionado, som e iluminação em ordem', 1], ['Chamados de manutenção abertos e acompanhados', 2]],
};
/** Modelo padrão de um pilar (usado enquanto o Master ainda não editou). */
export function modeloPadrao(pilarId) {
  const p = PILARES.find(x => x.id === pilarId); if (!p) return null;
  return { id: p.id, pilar: p.pilar, nome: p.nome, padrao: true, itens: PADRAO[p.id].map(([texto, peso], i) => ({ id: `${p.id}-${String(i + 1).padStart(2, '0')}`, texto, peso, ativo: true })) };
}

/* ---------- cálculo (puro) ---------- */
export const FAROL = { verde: 85, ambar: 70 };
export const farolDoScore = s => s == null ? 'neutro' : s >= FAROL.verde ? 'verde' : s >= FAROL.ambar ? 'ambar' : 'vermelho';
/** Score 0–100 de uma visita. N/A e itens sem resposta ficam fora da conta. → { score|null, farol, c, nc, na, abertos, pesoC, pesoNC } */
export function calcularScore(itens) {
  let c = 0, nc = 0, na = 0, abertos = 0, pesoC = 0, pesoNC = 0;
  for (const it of itens || []) {
    const p = Math.min(5, Math.max(1, Number(it.peso) || 1));
    if (it.resp === 'C') { c++; pesoC += p; } else if (it.resp === 'NC') { nc++; pesoNC += p; } else if (it.resp === 'NA') na++; else abertos++;
  }
  const den = pesoC + pesoNC, score = den > 0 ? Math.round((pesoC / den) * 1000) / 10 : null;
  return { score, farol: farolDoScore(score), c, nc, na, abertos, pesoC, pesoNC };
}

/* ---------- permissões e escopo por filial ---------- */
const chaveTxt = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const ehLoja = sess => normalizarPerfil(sess?.perfil) === 'LOJA';
export const ehMaster = sess => !!sess && sess.nivel >= 3 && normalizarPerfil(sess.perfil) === 'MASTER';
export const podeEditarModelo = sess => ehMaster(sess);
export const podeAplicar = sess => !!sess && !sess.trocaPendente && !ehLoja(sess) && (ehMaster(sess) || tem(sess.perms, 'lojas.editar'));
export const podeLer = sess => !!sess && !sess.trocaPendente && (ehLoja(sess) || ehMaster(sess) || tem(sess.perms, 'lojas.ver') || tem(sess.perms, 'lojas.editar'));

/** Lojas que a pessoa enxerga: null = todas (Master e Operacional sem escopo) · Set de ids (pode ser vazio: perfil Loja sem filial identificada não vê nada). */
export async function lojasDoEscopo(sess) {
  if (ehMaster(sess)) return null;
  const esc = String(sess?.usuario?.escopo || '');
  if (esc.startsWith('loja:') && esc.length > 5) return new Set([esc.slice(5)]);
  if (esc.startsWith('regional:')) {
    const alvo = chaveTxt(esc.slice(9)), ls = await q(`SELECT doc_id, dados FROM documentos WHERE colecao = 'lojas'`);
    return new Set(ls.filter(l => chaveTxt(l.dados?.supervisor) === alvo).map(l => l.doc_id));
  }
  if (ehLoja(sess)) { /* perfil Loja sem escopo gravado: a filial vem da lotação do funcionário ligado ao login */
    const fid = sess.usuario?.funcionarioId;
    if (fid) { const [f] = await q(`SELECT dados FROM documentos WHERE caminho = $1`, [`funcionarios/${fid}`]); const lot = String(f?.dados?.lotacao || ''); if (lot.startsWith('loja-')) return new Set([lot]); }
    return new Set();
  }
  return null;
}
const noEscopo = (esc, lojaId) => esc === null || esc.has(lojaId);

/* ---------- acesso a documentos (rota própria: não passa pela regra da coleção) ---------- */
const COL = { modelos: 'auditoria_loja_modelos', visitas: 'auditoria_loja_visitas', planos: 'auditoria_loja_planos' };
async function lerDoc(caminho) { const [r] = await q('SELECT doc_id, dados FROM documentos WHERE caminho = $1', [caminho]); return r ? { id: r.doc_id, ...r.dados } : null; }
async function listar(colecao, limite = 1500) { return (await q('SELECT doc_id, dados FROM documentos WHERE colecao = $1 ORDER BY atualizado_em DESC LIMIT $2', [colecao, limite])).map(r => ({ id: r.doc_id, ...r.dados })); }
async function gravarDoc(t, sess, colecao, id, dados) {
  const d = { ...dados }; delete d.id; const caminho = `${colecao}/${id}`;
  await t(`INSERT INTO documentos (caminho, colecao, doc_id, dados, atualizado_por) VALUES ($1, $2, $3, $4::jsonb, $5)
           ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados, versao = documentos.versao + 1, atualizado_em = now(), atualizado_por = EXCLUDED.atualizado_por`, [caminho, colecao, id, JSON.stringify(d), sess.uid]);
  await t('INSERT INTO mudancas (caminho, colecao, op, por) VALUES ($1, $2, $3, $4)', [caminho, colecao, 'set', sess.uid]);
}
const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const somaDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const txt = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const novoId = prefixo => `${prefixo}-${Date.now().toString(36)}${randomBytes(4).toString('hex')}`;
const ID_ARQ = /^[a-f0-9]{32}$/;

/** Modelos efetivos dos 5 pilares: o gravado pelo Master, ou o padrão. */
export async function modelosEfetivos() {
  const gravados = new Map((await listar(COL.modelos, 50)).map(m => [m.id, m]));
  return PILARES.map(p => gravados.get(p.id) || modeloPadrao(p.id));
}

/** Resposta do GET: tudo o que a pessoa pode ver. Loja: só visitas CONCLUÍDAS e planos da própria filial. */
export async function painel(sess) {
  if (!podeLer(sess)) throw new ErroHttp(403, 'Sem permissão para abrir a Auditoria de Loja.');
  const esc = await lojasDoEscopo(sess), loja = ehLoja(sess);
  const [modelos, vs, ps] = await Promise.all([modelosEfetivos(), listar(COL.visitas, 600), listar(COL.planos, 1500)]);
  const visitas = vs.filter(v => noEscopo(esc, v.lojaId) && (!loja || v.status === 'concluida')).sort((a, b) => String(b.data).localeCompare(String(a.data)) || String(b.criadoEm).localeCompare(String(a.criadoEm)));
  const planos = ps.filter(p => noEscopo(esc, p.lojaId)).sort((a, b) => String(a.prazo).localeCompare(String(b.prazo)));
  return { versao: 'v15.21', modelos, visitas, planos, escopo: esc === null ? null : [...esc],
           pode: { editarModelo: podeEditarModelo(sess), aplicar: podeAplicar(sess), baixar: podeAplicar(sess), evidencias: podeAplicar(sess) || (!loja && podeLer(sess)) }, loja };
}

/* ---------- validações ---------- */
export function validarItensModelo(itens) {
  if (!Array.isArray(itens) || !itens.length || itens.length > 60) throw new ErroHttp(400, 'O modelo precisa de 1 a 60 perguntas.');
  const vistos = new Set(), out = [];
  for (const [i, it] of itens.entries()) {
    const texto = txt(it?.texto, 240); if (texto.length < 3) throw new ErroHttp(400, `A pergunta ${i + 1} está vazia ou curta demais.`);
    const peso = Math.round(Number(it?.peso)); if (!(peso >= 1 && peso <= 5)) throw new ErroHttp(400, `O peso da pergunta ${i + 1} precisa ser de 1 a 5.`);
    let id = txt(it?.id, 40).replace(/[^A-Za-z0-9_-]/g, ''); if (!id || vistos.has(id)) id = 'i' + Date.now().toString(36) + randomBytes(2).toString('hex');
    vistos.add(id); out.push({ id, texto, peso, ativo: it?.ativo !== false });
  }
  if (!out.some(x => x.ativo)) throw new ErroHttp(400, 'Deixe pelo menos uma pergunta ativa no pilar.');
  return out;
}
const respValida = r => r === 'C' || r === 'NC' || r === 'NA' || r === null || r === undefined || r === '';

/* ---------- operações ---------- */
export async function salvarModelo(sess, c) {
  if (!podeEditarModelo(sess)) throw new ErroHttp(403, 'Só o Master cria, edita e inativa as perguntas do modelo.');
  const base = modeloPadrao(String(c?.pilarId || '')); if (!base) throw new ErroHttp(400, 'Pilar inválido.');
  const itens = validarItensModelo(c?.itens), nome = txt(c?.nome, 80) || base.nome;
  const doc = { pilar: base.pilar, nome, itens, atualizadoEm: new Date().toISOString(), atualizadoPor: sess.uid };
  await tx(t => gravarDoc(t, sess, COL.modelos, base.id, doc));
  return { id: base.id, ...doc };
}

export async function criarVisita(sess, c) {
  if (!podeAplicar(sess)) throw new ErroHttp(403, 'Seu perfil não aplica auditorias (precisa de “Pode editar” em Lojas).');
  const lojaId = txt(c?.lojaId, 120), pilarId = String(c?.pilarId || '');
  const [loja] = await q(`SELECT dados FROM documentos WHERE caminho = $1`, [`lojas/${lojaId}`]); if (!loja) throw new ErroHttp(400, 'Loja não encontrada.');
  const esc = await lojasDoEscopo(sess); if (!noEscopo(esc, lojaId)) throw new ErroHttp(403, 'Esta loja está fora do seu escopo.');
  const modelo = (await modelosEfetivos()).find(m => m.id === pilarId); if (!modelo) throw new ErroHttp(400, 'Pilar inválido.');
  const data = ISO.test(String(c?.data || '')) ? c.data : hojeBR();
  const id = novoId('aud');
  const doc = { lojaId, lojaRotulo: txt(`${loja.dados?.codigo || ''} · ${loja.dados?.nome || ''}`.replace(/^ · | · $/g, ''), 120), data, pilarId, pilarNome: modelo.nome, status: 'rascunho',
    itens: modelo.itens.filter(i => i.ativo).map(i => ({ id: i.id, texto: i.texto, peso: i.peso, resp: null, obs: '', anexos: [] })), score: null, farol: 'neutro',
    criadoEm: new Date().toISOString(), criadoPor: sess.uid, criadoPorNome: txt(sess.usuario?.nome, 80) };
  await tx(t => gravarDoc(t, sess, COL.visitas, id, doc));
  return { id, ...doc };
}

/** Salva as respostas de um rascunho; com `concluir: true` fecha a visita (todas as perguntas respondidas), calcula o score e abre os planos de ação. */
export async function atualizarVisita(sess, id, c) {
  if (!podeAplicar(sess)) throw new ErroHttp(403, 'Seu perfil não aplica auditorias.');
  const v = await lerDoc(`${COL.visitas}/${id}`); if (!v) throw new ErroHttp(404, 'Auditoria não encontrada.');
  const esc = await lojasDoEscopo(sess); if (!noEscopo(esc, v.lojaId)) throw new ErroHttp(403, 'Esta loja está fora do seu escopo.');
  if (v.status === 'concluida') throw new ErroHttp(409, 'Auditoria já concluída: ela fica congelada (o que mudou depois vai no Plano de Ação).');
  const novos = new Map((Array.isArray(c?.itens) ? c.itens : []).map(i => [String(i?.id), i]));
  const itens = v.itens.map(it => {
    const n = novos.get(it.id); if (!n) return it;
    if (!respValida(n.resp)) throw new ErroHttp(400, 'Resposta inválida (use C, NC ou NA).');
    const anexos = Array.isArray(n.anexos) ? n.anexos.slice(0, 8).filter(a => ID_ARQ.test(String(a?.id || ''))).map(a => ({ id: String(a.id), nome: txt(a.nome, 120) || 'evidência' })) : it.anexos;
    return { ...it, resp: n.resp || null, obs: txt(n.obs, 600), anexos };
  });
  if (ISO.test(String(c?.data || ''))) v.data = c.data;
  let doc = { ...v, itens, atualizadoEm: new Date().toISOString(), atualizadoPor: sess.uid }; delete doc.id;
  const calc = calcularScore(itens); let planos = [];
  if (c?.concluir) {
    if (calc.abertos) throw new ErroHttp(400, `Faltam ${calc.abertos} pergunta(s) sem resposta: marque Conforme, Não Conforme ou N/A em todas.`);
    const agora = new Date().toISOString();
    doc = { ...doc, status: 'concluida', score: calc.score, farol: calc.farol, resumo: { c: calc.c, nc: calc.nc, na: calc.na }, concluidaEm: agora, concluidaPor: sess.uid, concluidaPorNome: txt(sess.usuario?.nome, 80) };
    const prazo = somaDias(doc.data, 7);
    planos = itens.filter(i => i.resp === 'NC').map(i => ({ id: `${id}__${i.id}`, visitaId: id, lojaId: v.lojaId, lojaRotulo: v.lojaRotulo, itemId: i.id, itemTexto: i.texto, peso: i.peso, obs: i.obs, pilarId: v.pilarId, pilarNome: v.pilarNome,
      responsavel: '', prazo, status: 'aberto', criadoEm: agora, criadoPor: sess.uid }));
  } else { doc.score = calc.score; doc.farol = calc.farol; }
  await tx(async t => {
    await gravarDoc(t, sess, COL.visitas, id, doc);
    for (const p of planos) { const [ex] = await t('SELECT 1 FROM documentos WHERE caminho = $1', [`${COL.planos}/${p.id}`]); if (!ex) await gravarDoc(t, sess, COL.planos, p.id, p); } /* idempotente: nunca recria nem sobrescreve um plano que já existe */
  });
  return { visita: { id, ...doc }, planos };
}

export async function excluirRascunho(sess, id) {
  if (!podeAplicar(sess)) throw new ErroHttp(403, 'Seu perfil não aplica auditorias.');
  const v = await lerDoc(`${COL.visitas}/${id}`); if (!v) throw new ErroHttp(404, 'Auditoria não encontrada.');
  if (v.status !== 'rascunho') throw new ErroHttp(409, 'Só rascunhos podem ser descartados; a auditoria concluída fica no histórico.');
  if (!ehMaster(sess) && v.criadoPor !== sess.uid) throw new ErroHttp(403, 'Só o Master ou quem criou o rascunho pode descartá-lo.');
  const esc = await lojasDoEscopo(sess); if (!noEscopo(esc, v.lojaId)) throw new ErroHttp(403, 'Esta loja está fora do seu escopo.');
  await tx(async t => { await t('DELETE FROM documentos WHERE caminho = $1', [`${COL.visitas}/${id}`]); await t('INSERT INTO mudancas (caminho, colecao, op, por) VALUES ($1, $2, $3, $4)', [`${COL.visitas}/${id}`, COL.visitas, 'remove', sess.uid]); });
  return { ok: true };
}

export const STATUS_PLANO = ['aberto', 'andamento', 'baixado'];
export async function atualizarPlano(sess, id, c) {
  if (!podeAplicar(sess)) throw new ErroHttp(403, 'Seu perfil só consulta o Plano de Ação (a baixa é de quem aplica a auditoria).');
  const p = await lerDoc(`${COL.planos}/${id}`); if (!p) throw new ErroHttp(404, 'Plano de ação não encontrado.');
  const esc = await lojasDoEscopo(sess); if (!noEscopo(esc, p.lojaId)) throw new ErroHttp(403, 'Esta loja está fora do seu escopo.');
  const status = c?.status === undefined ? p.status : String(c.status); if (!STATUS_PLANO.includes(status)) throw new ErroHttp(400, 'Status inválido (aberto, andamento ou baixado).');
  const prazo = c?.prazo === undefined ? p.prazo : String(c.prazo); if (!ISO.test(prazo)) throw new ErroHttp(400, 'Prazo inválido (use AAAA-MM-DD).');
  const agora = new Date().toISOString();
  const doc = { ...p, responsavel: c?.responsavel === undefined ? p.responsavel : txt(c.responsavel, 80), prazo, status, obsPlano: c?.obsPlano === undefined ? p.obsPlano || '' : txt(c.obsPlano, 600), atualizadoEm: agora, atualizadoPor: sess.uid };
  delete doc.id;
  if (status === 'baixado' && p.status !== 'baixado') { doc.baixadoEm = agora; doc.baixadoPor = sess.uid; doc.baixadoPorNome = txt(sess.usuario?.nome, 80); }
  if (status !== 'baixado') { delete doc.baixadoEm; delete doc.baixadoPor; delete doc.baixadoPorNome; }
  await tx(t => gravarDoc(t, sess, COL.planos, id, doc));
  return { id, ...doc };
}
