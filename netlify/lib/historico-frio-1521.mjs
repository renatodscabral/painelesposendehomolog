/* v15.21 · ARQUIVAMENTO HISTÓRICO FRIO (> 120 dias) no Google Drive.
   O que é "frio": o detalhe pesado de meses já ENCERRADOS (a competência terminou há mais de 120 dias) de três coleções que só crescem —
     adq_lotes  (lotes de Adquirentes da Conciliação de Cartões)        adq_lotes/<adq>__<cnpj14>__<AAAA-MM>      competência = dados.competencia
     extratos   (extratos OFX do FCX/Conciliação)                        extratos/<contaId>_<AAAA-MM>_<n>          competência = dados.mes
     auditoria  (logs de auditoria por usuário e dia)                    auditoria/<uid>/dias/<AAAA-MM-DD>[_n]     competência = AAAA-MM do dia
   Para cada (classe × mês) o servidor:
     1. junta os documentos, compacta (gzip) e envia ao Drive em <pasta do cliente>/Historico_Frio/ — o Drive precisa responder ok:true com ID, SHA-256 e tamanho iguais (storage-nuvem.enviar);
     2. SÓ DEPOIS grava no PostgreSQL o ÍNDICE do mês  historico_frio/<classe>__<AAAA-MM>  { classe, competencia, docs, bytes, resumo (KPIs), storage_file_id, sha256, arquivadoEm }  (< 1 KB);
     3. e deixa cada documento original como "casca": campos simples e objetos pequenos ficam, as listas/objetos grandes viram [] / {} e entra o marcador `_frio`
        (telas antigas continuam abrindo; o que foi arquivado aparece como vazio até o Master clicar em "Carregar detalhe do Drive" ou "Restaurar").
   Garantias: nada é apagado do Postgres se o Drive não confirmou; se algum documento mudou durante o envio, nada é trocado (o arquivo enviado vai para a lixeira do Drive);
   a casca tem o mesmo caminho e o `_frio` guarda a referência; "Restaurar" devolve o original (só onde o documento ainda é a casca — um reimportado depois vale mais).
   A rotina noturna (historico-frio-agendado.mjs) roda sozinha com o Drive ligado e o recurso gestao_v1521 ativo; o Master pode pausar e rodar na hora (Backup e dados). Sem polling. */
import { gzipSync, gunzipSync } from 'node:zlib';
import { q, tx } from './db.mjs';
import * as Storage from './storage-nuvem.mjs';
import { ErroHttp } from './http.mjs';

export const JANELA_DIAS = 120;
export const COL_INDICE = 'historico_frio';
export const CONFIG_CAMINHO = 'config/historico_frio_1521';
export const LIMITE_CAMPO_FRIO = 600;       // bytes de JSON: acima disto a lista/objeto do documento vira vazio na casca
export const LIMITE_INDICE = 1000;          // bytes do índice mensal (meta: < 1 KB)
export const LIMITE_GZ = 16 * 1024 * 1024;  // um mês acima disto não vai em um arquivo só (o painel avisa)
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const r2 = v => Math.round((Number(v) || 0) * 100) / 100;

/** Como achar os documentos de cada classe (SQL fixo — nada vem do cliente). */
export const CLASSES = {
  adq_lotes: { rotulo: 'Lotes de Adquirentes', onde: `colecao = 'adq_lotes'`, mes: `dados->>'competencia'`, extra: `pg_column_size(dados) > 2048` },
  extratos: { rotulo: 'Extratos OFX conciliados', onde: `colecao = 'extratos'`, mes: `dados->>'mes'`, extra: `pg_column_size(dados) > 2048` },
  auditoria: { rotulo: 'Logs de auditoria', onde: `colecao LIKE 'auditoria/%/dias'`, mes: `substring(doc_id from 1 for 7)`, extra: `CASE WHEN jsonb_typeof(dados->'eventos') = 'array' THEN jsonb_array_length(dados->'eventos') ELSE 0 END > 0` },
};
export const idIndice = (classe, mes) => `${classe}__${mes}`;

/* ---------- datas (puras) ---------- */
export const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
export const fimDoMes = mes => { const [a, m] = mes.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10); };
export const limiteFrio = (hoje = hojeBR(), dias = JANELA_DIAS) => { const d = new Date(hoje + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - dias); return d.toISOString().slice(0, 10); };
/** Mês ENCERRADO há mais de 120 dias: o último dia do mês é anterior (ou igual) a hoje − 120 dias. */
export const mesEhFrio = (mes, hoje = hojeBR()) => MES.test(String(mes)) && fimDoMes(mes) <= limiteFrio(hoje);

/* ---------- casca e resumo (puros) ---------- */
export function casca(dados, marca) {
  const out = {};
  for (const [k, v] of Object.entries(dados || {})) {
    if (v === null || typeof v !== 'object') { out[k] = v; continue; }
    out[k] = Buffer.byteLength(JSON.stringify(v)) <= LIMITE_CAMPO_FRIO ? v : (Array.isArray(v) ? [] : {});
  }
  out._frio = marca;
  return out;
}
export function resumir(classe, docs) {
  if (classe === 'adq_lotes') {
    let qtd = 0, bruto = 0, liq = 0, esp = 0; const adq = new Set();
    for (const d of docs) { const r = d.dados?.resumo || {}; qtd += Number(r.qtd) || 0; bruto += Number(r.bruto) || 0; liq += Number(r.liquidoArq) || 0; esp += Number(r.esperado) || 0; if (d.dados?.adquirente) adq.add(String(d.dados.adquirente).slice(0, 24)); }
    return { lotes: docs.length, transacoes: qtd, bruto: r2(bruto), liquidoArq: r2(liq), esperado: r2(esp), adquirentes: [...adq].slice(0, 4) };
  }
  if (classe === 'extratos') {
    let n = 0, cred = 0, deb = 0; const contas = new Set();
    for (const d of docs) { if (d.dados?.contaId) contas.add(d.dados.contaId); for (const t of d.dados?.transacoes || []) { n++; const v = Number(t?.valor ?? t?.amount) || 0; if (v >= 0) cred += v; else deb += v; } }
    return { docs: docs.length, transacoes: n, creditos: r2(cred), debitos: r2(deb), contas: contas.size };
  }
  let ev = 0; const mods = {}, us = new Set();
  for (const d of docs) { if (d.dados?.uid) us.add(d.dados.uid); for (const e of d.dados?.eventos || []) { ev++; const m = String(e?.modulo || '?').slice(0, 20); mods[m] = (mods[m] || 0) + 1; } }
  return { dias: docs.length, eventos: ev, usuarios: us.size, modulos: Object.fromEntries(Object.entries(mods).sort((a, b) => b[1] - a[1]).slice(0, 5)) };
}
const somarResumo = (a, b) => {
  const o = { ...a };
  for (const [k, v] of Object.entries(b || {})) { if (typeof v === 'number') o[k] = r2((Number(o[k]) || 0) + v); else if (Array.isArray(v)) o[k] = [...new Set([...(o[k] || []), ...v])].slice(0, 4); else if (v && typeof v === 'object') { o[k] = { ...(o[k] || {}) }; for (const [m, n] of Object.entries(v)) o[k][m] = (o[k][m] || 0) + n; } }
  return o;
};
/** Garante o teto do índice mensal: tira campos do resumo (do último para o primeiro) até caber. */
export function ajustarIndice(idx) {
  const tam = () => Buffer.byteLength(JSON.stringify(idx));
  while (tam() > LIMITE_INDICE && idx.resumo && Object.keys(idx.resumo).length) { delete idx.resumo[Object.keys(idx.resumo).at(-1)]; }
  while (tam() > LIMITE_INDICE && idx.anteriores?.length) idx.anteriores.shift();
  return idx;
}

/* ---------- acesso direto aos documentos (rota própria) ---------- */
async function gravarDoc(t, uid, colecao, id, dados) {
  const caminho = `${colecao}/${id}`;
  await t(`INSERT INTO documentos (caminho, colecao, doc_id, dados, atualizado_por) VALUES ($1, $2, $3, $4::jsonb, $5)
           ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados, versao = documentos.versao + 1, atualizado_em = now(), atualizado_por = EXCLUDED.atualizado_por`, [caminho, colecao, id, JSON.stringify(dados), uid]);
  await t('INSERT INTO mudancas (caminho, colecao, op, por) VALUES ($1, $2, $3, $4)', [caminho, colecao, 'set', uid]);
}
async function lerIndices() { return (await q('SELECT doc_id, dados FROM documentos WHERE colecao = $1 ORDER BY doc_id DESC LIMIT 600', [COL_INDICE])).map(r => ({ id: r.doc_id, ...r.dados })); }
export async function lerConfig() { const [r] = await q('SELECT dados FROM documentos WHERE caminho = $1', [CONFIG_CAMINHO]); return r?.dados || {}; }
async function gravarConfig(uid, parcial) { const atual = await lerConfig(); await tx(t => gravarDoc(t, uid, 'config', 'historico_frio_1521', { ...atual, ...parcial })); }

/** Meses candidatos (já com o filtro exato dos 120 dias): [{ classe, mes, docs, bytes }] do mais antigo para o mais novo. */
export async function candidatos({ hoje = hojeBR() } = {}) {
  const limiteMes = limiteFrio(hoje).slice(0, 7), out = [];
  for (const [classe, c] of Object.entries(CLASSES)) {
    const rs = await q(`SELECT ${c.mes} AS mes, count(*)::int AS docs, COALESCE(sum(pg_column_size(dados)), 0)::bigint AS bytes FROM documentos
                        WHERE ${c.onde} AND ${c.mes} ~ '^[0-9]{4}-[0-9]{2}$' AND ${c.mes} <= $1 AND NOT (dados ? '_frio') AND ${c.extra} GROUP BY 1 ORDER BY 1`, [limiteMes]);
    for (const r of rs) if (mesEhFrio(r.mes, hoje)) out.push({ classe, mes: r.mes, docs: r.docs, bytes: Number(r.bytes) });
  }
  return out.sort((a, b) => a.mes.localeCompare(b.mes) || a.classe.localeCompare(b.classe));
}

export function estadoPonte() { const e = Storage.estado(); return { ativo: e.ativo, disponivel: Storage.disponivel(), pasta: e.pasta, driver: e.driver }; }

/** Painel do Master: ponte, janela, pausa, candidatos (por classe), meses já arquivados e a última rodada. */
export async function painel({ hoje = hojeBR() } = {}) {
  const [cand, indices, cfg] = await Promise.all([candidatos({ hoje }), lerIndices(), lerConfig()]);
  const porClasse = Object.fromEntries(Object.keys(CLASSES).map(k => [k, { rotulo: CLASSES[k].rotulo, meses: 0, docs: 0, bytes: 0 }]));
  const pend = cand.filter(c => !indices.find(i => i.id === idIndice(c.classe, c.mes) && i.restauradoEm));
  for (const c of pend) { const p = porClasse[c.classe]; p.meses++; p.docs += c.docs; p.bytes += c.bytes; }
  return { versao: 'v15.21', janelaDias: JANELA_DIAS, hoje, limite: limiteFrio(hoje), ponte: estadoPonte(), pausado: !!cfg.pausado, ultimaRodada: cfg.ultimaRodada || null,
    candidatos: porClasse, fila: pend.slice(0, 40), indices: indices.slice(0, 240), totalIndices: indices.length };
}

/* ---------- arquivar um (classe × mês) ---------- */
const COL_DOC = c => CLASSES[c];
async function docsDoMes(classe, mes) {
  const c = COL_DOC(classe);
  return (await q(`SELECT caminho, colecao, doc_id, dados, versao FROM documentos WHERE ${c.onde} AND ${c.mes} = $1 AND NOT (dados ? '_frio') AND ${c.extra} ORDER BY caminho`, [mes]))
    .map(r => ({ caminho: r.caminho, versao: Number(r.versao), dados: r.dados }));
}
/** → { ok, classe, mes, docs, bytesLiberados, arquivoId } | { ok: false, classe, mes, motivo } — nunca lança por falha do Drive. */
export async function arquivarMes(classe, mes, { uid = 'sistema-frio', hoje = hojeBR(), forcar = false, timeoutMs } = {}) {
  if (!CLASSES[classe] || !MES.test(String(mes))) return { ok: false, classe, mes, motivo: 'classe ou mês inválido' };
  if (!mesEhFrio(mes, hoje)) return { ok: false, classe, mes, motivo: `o mês ainda não passou de ${JANELA_DIAS} dias de encerrado` };
  if (!Storage.disponivel()) return { ok: false, classe, mes, motivo: 'Google Drive desligado ou em descanso após falha' };
  const [exist] = await q('SELECT dados FROM documentos WHERE caminho = $1', [`${COL_INDICE}/${idIndice(classe, mes)}`]);
  if (exist?.dados?.restauradoEm && !forcar) return { ok: false, classe, mes, motivo: 'mês restaurado pelo Master (só arquiva de novo se você pedir)' };
  const docs = await docsDoMes(classe, mes); if (!docs.length) return { ok: false, classe, mes, motivo: 'nada a arquivar neste mês' };
  const bruto = Buffer.byteLength(JSON.stringify(docs)), resumo = resumir(classe, docs);
  const gz = gzipSync(Buffer.from(JSON.stringify({ v: 1, classe, competencia: mes, geradoEm: new Date().toISOString(), docs })), { level: 9 });
  if (gz.length > LIMITE_GZ) return { ok: false, classe, mes, motivo: `mês grande demais para um arquivo só (${Math.round(gz.length / 1048576)} MB compactado)` };
  const nome = `${classe}__${mes}__${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}.json.gz`;
  const env = await Storage.enviar({ subpasta: 'Historico_Frio', nome, mime: 'application/gzip', bytes: gz }, { timeoutMs }); /* ← o Drive confirma ID + SHA-256 + tamanho, ou nada muda no Postgres */
  if (!env.ok) return { ok: false, classe, mes, motivo: env.motivo || 'o Drive não confirmou o envio' };
  const agora = new Date().toISOString(), marca = { em: agora, ref: idIndice(classe, mes), arquivo: env.id };
  try {
    const liberado = await tx(async t => {
      const vs = await t('SELECT caminho, versao FROM documentos WHERE caminho = ANY($1::text[]) FOR UPDATE', [docs.map(d => d.caminho)]);
      const atual = new Map(vs.map(v => [v.caminho, Number(v.versao)]));
      if (docs.some(d => atual.get(d.caminho) !== d.versao)) throw Object.assign(new Error('mudou'), { concorrencia: true });
      let soma = 0;
      for (const d of docs) {
        const nova = casca(d.dados, marca), antes = Buffer.byteLength(JSON.stringify(d.dados)); soma += Math.max(0, antes - Buffer.byteLength(JSON.stringify(nova)));
        await t(`UPDATE documentos SET dados = $2::jsonb, versao = versao + 1, atualizado_em = now(), atualizado_por = $3 WHERE caminho = $1`, [d.caminho, JSON.stringify(nova), uid]);
        await t('INSERT INTO mudancas (caminho, colecao, op, por) VALUES ($1, $2, $3, $4)', [d.caminho, d.caminho.slice(0, d.caminho.lastIndexOf('/')), 'set', uid]);
      }
      const ant = exist?.dados && !exist.dados.restauradoEm ? exist.dados : null;
      const idx = ajustarIndice({ classe, competencia: mes, docs: (ant?.docs || 0) + docs.length, bytes: (ant?.bytes || 0) + bruto, bytesArq: (ant?.bytesArq || 0) + gz.length,
        resumo: ant ? somarResumo(ant.resumo, resumo) : resumo, storage_file_id: env.id, sha256: env.sha256, arquivadoEm: agora,
        ...(ant ? { anteriores: [...(ant.anteriores || []), ant.storage_file_id].filter(Boolean).slice(-4) } : {}) });
      await gravarDoc(t, uid, COL_INDICE, idIndice(classe, mes), idx);
      return soma;
    });
    return { ok: true, classe, mes, docs: docs.length, bytesLiberados: liberado, arquivoId: env.id };
  } catch (e) {
    await Storage.remover(env.id); /* o envio não vale: vai para a lixeira do Drive e o Postgres fica exatamente como estava */
    if (e?.concorrencia) return { ok: false, classe, mes, motivo: 'documentos alterados durante o arquivamento; tentamos de novo na próxima rodada' };
    console.warn('[painel][historico-frio] não arquivou —', String(e?.message || e).split('\n')[0].slice(0, 160));
    return { ok: false, classe, mes, motivo: 'erro ao gravar o índice no banco (nada foi alterado)' };
  }
}

/** Rotina (noturna ou botão "Arquivar agora"): percorre os candidatos do mais antigo para o mais novo até acabar o orçamento de tempo. */
export async function rodar({ uid = 'sistema-frio', origem = 'noturna', orcamentoMs = 20000, timeoutMs = 9000, maxMeses = 6, classe, mes, forcar = false, hoje = hojeBR() } = {}) {
  const ini = Date.now(), res = { origem, meses: 0, docs: 0, bytesLiberados: 0, falhas: [], restantes: 0 };
  if (!Storage.estado().ativo) return { ...res, ativo: false, motivo: 'Google Drive desligado' };
  let lista = await candidatos({ hoje });
  if (classe && mes) lista = lista.filter(c => c.classe === classe && c.mes === mes);
  const indices = new Map((await lerIndices()).map(i => [i.id, i]));
  if (!forcar) lista = lista.filter(c => !indices.get(idIndice(c.classe, c.mes))?.restauradoEm);
  let tentados = 0;
  for (const c of lista) {
    if (tentados >= maxMeses || Date.now() - ini > orcamentoMs - timeoutMs) break;
    tentados++;
    const r = await arquivarMes(c.classe, c.mes, { uid, hoje, forcar, timeoutMs });
    if (r.ok) { res.meses++; res.docs += r.docs; res.bytesLiberados += r.bytesLiberados; } else { res.falhas.push({ classe: c.classe, mes: c.mes, motivo: r.motivo }); if (!Storage.disponivel()) break; }
  }
  res.restantes = Math.max(0, lista.length - res.meses - res.falhas.length);
  res.falhas = res.falhas.slice(0, 10); res.ativo = true;
  if (tentados) { try { await gravarConfig(uid, { ultimaRodada: { em: new Date().toISOString(), origem, meses: res.meses, docs: res.docs, falhas: res.falhas.length, bytesLiberados: res.bytesLiberados } }); } catch { /* o painel só perde o carimbo */ } }
  return res;
}

export async function definirPausa(uid, pausado) { await gravarConfig(uid, { pausado: !!pausado }); return { pausado: !!pausado }; }

/* ---------- detalhe e restauração (sob demanda, Master) ---------- */
async function baixarArquivo(id, shaEsperado) {
  const r = await Storage.ler(id); if (!r.ok) throw new ErroHttp(502, 'O Google Drive não respondeu agora. Tente de novo em instantes.');
  if (shaEsperado) { const { createHash } = await import('node:crypto'); if (createHash('sha256').update(r.bytes).digest('hex') !== shaEsperado) throw new ErroHttp(502, 'O arquivo do Drive não confere com o índice (SHA-256). Nada foi alterado.'); }
  let j; try { j = JSON.parse(gunzipSync(r.bytes).toString('utf8')); } catch { throw new ErroHttp(502, 'O arquivo do Drive não pôde ser lido.'); }
  if (!Array.isArray(j?.docs)) throw new ErroHttp(502, 'O arquivo do Drive tem formato inesperado.');
  return j;
}
async function indiceDe(classe, mes) {
  if (!CLASSES[classe] || !MES.test(String(mes))) throw new ErroHttp(400, 'Classe ou mês inválido.');
  const [r] = await q('SELECT dados FROM documentos WHERE caminho = $1', [`${COL_INDICE}/${idIndice(classe, mes)}`]);
  if (!r) throw new ErroHttp(404, 'Este mês não está arquivado.');
  return r.dados;
}
/** "Carregar detalhe do Drive": lê o arquivo, confere o SHA-256 e devolve uma visão SOMENTE LEITURA (campos simples + até 25 linhas de cada lista), sem mexer no Postgres. */
export async function detalhe(classe, mes) {
  const idx = await indiceDe(classe, mes), arq = await baixarArquivo(idx.storage_file_id, idx.sha256);
  const docs = arq.docs.slice(0, 40).map(d => {
    const escalares = {}, listas = {};
    for (const [k, v] of Object.entries(d.dados || {})) {
      if (Array.isArray(v)) listas[k] = { n: v.length, amostra: v.slice(0, 25) };
      else if (v && typeof v === 'object') { const s = JSON.stringify(v); escalares[k] = s.length > 400 ? `{…} (${Object.keys(v).length} chaves)` : v; } else escalares[k] = v;
    }
    return { caminho: d.caminho, escalares, listas };
  });
  return { classe, mes, indice: idx, totalDocs: arq.docs.length, docs, truncado: arq.docs.length > docs.length, origem: 'Google Drive' };
}
/** Devolve os originais ao Postgres (só onde o documento ainda é a casca) e marca o mês como restaurado (a rotina noturna não o arquiva de novo sozinha). */
export async function restaurar(uid, classe, mes) {
  const idx = await indiceDe(classe, mes);
  const ids = [...(idx.anteriores || []), idx.storage_file_id].filter(Boolean), mapa = new Map();
  for (const id of ids) { const arq = await baixarArquivo(id, id === idx.storage_file_id ? idx.sha256 : null); for (const d of arq.docs) mapa.set(d.caminho, d.dados); }
  let restaurados = 0, ignorados = 0;
  await tx(async t => {
    for (const [caminho, dados] of mapa) {
      const [a] = await t('SELECT dados FROM documentos WHERE caminho = $1 FOR UPDATE', [caminho]);
      if (!a || !a.dados?._frio) { ignorados++; continue; }
      await t(`UPDATE documentos SET dados = $2::jsonb, versao = versao + 1, atualizado_em = now(), atualizado_por = $3 WHERE caminho = $1`, [caminho, JSON.stringify(dados), uid]);
      await t('INSERT INTO mudancas (caminho, colecao, op, por) VALUES ($1, $2, $3, $4)', [caminho, caminho.slice(0, caminho.lastIndexOf('/')), 'set', uid]);
      restaurados++;
    }
    await gravarDoc(t, uid, COL_INDICE, idIndice(classe, mes), ajustarIndice({ ...idx, restauradoEm: new Date().toISOString() }));
  });
  return { ok: true, classe, mes, restaurados, ignorados };
}
