/* /api/docs — leitura e gravação dos documentos do painel (com as regras de acesso).
   GET    ?caminho=col/id                                   → { doc }
   GET    ?colecao=col[&ordem=campo&dir=desc&limite=n][&apos=id] → { docs, proximo }
   GET    ?colecao=extratos&contaId=a,b[&mesDe=AAAA-MM&mesAte=AAAA-MM][&maxBytes=n][&apos=id] → { docs, proximo, filtrado: true }   (v15.1: extratos OFX por conta bancária)
   GET    ?colecao=fcx&semFatias=1                           → { docs, proximo, filtrado152: true }   (v15.2: só os documentos-meta do FCX, sem as fatias de dados)
   GET    ?colecao=fcx&idPrefixos=esp2:saidas,esp2:config    → { docs, proximo, filtrado152: true }   (v15.2: só as chaves pedidas, meta + fatias)
   PUT    ?caminho=col/id   { dados }                       → grava (substitui)
   DELETE ?caminho=col/id                                   → exclui
   POST   /api/docs/lote    { ops: [{ op: 'set'|'remove', caminho, dados }] } → grava em lote (uma transação)
   POST   /api/docs/massa   { colecao, docs: [{ id, dados }] } → v14.11: grava até 2.000 documentos de uma coleção numa só instrução (importação de planilhas grandes; idempotente)
   v15.16 · ETag / 304: toda LEITURA (GET) devolve `ETag` + `Cache-Control: private, no-cache`; o navegador (o painel lê com cache: 'no-cache') pergunta de novo com If-None-Match e, se nada mudou, o servidor responde 304 sem JSON.
   O ETag mistura QUEM lê (perfil e permissões), o que foi pedido e a revisão dos documentos (versão + carimbo de cada um) — nunca vale para outro usuário nem para outro pedido. Usuários, salários, sessões e a chave de IA
   (config/integracoes) ficam de fora: seguem "no-store", sem ETag. */
import { gunzipSync } from 'node:zlib';
import { tx, faxina } from '../lib/db.mjs';
import { json, erro, rota, ErroHttp } from '../lib/http.mjs';
import { sessaoDe } from '../lib/sessao.mjs';
import { lerDoc, listar, gravar, remover, executarLote, gravarMassa, revisaoDoc, revisaoColecao } from '../lib/documentos.mjs';
import { leituraSensivel, impressaoDoLeitor, etagDe, etagConfere, CABECALHOS_ETAG } from '../lib/economia-1516.mjs';

/** v15.4.1 · o painel compacta em gzip os lotes grandes (Content-Encoding: gzip). Aqui o corpo é descompactado com TETO de tamanho (o mesmo de `max`: nenhuma "bomba de compressão" passa);
    corpo que já chegou descompactado (a plataforma pode tirar o gzip antes) ou sem o cabeçalho segue como JSON puro. Outra codificação → 415. */
async function corpoJson(req, max = 6 * 1024 * 1024) {
  const enc = String(req.headers.get('content-encoding') || '').trim().toLowerCase();
  let t;
  if (enc === 'gzip' || enc === 'x-gzip') {
    const buf = Buffer.from(await req.arrayBuffer());
    if (buf.length > max) throw new ErroHttp(413, 'Requisição grande demais.');
    if (buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
      try { t = gunzipSync(buf, { maxOutputLength: max }).toString('utf8'); }
      catch (e) { throw new ErroHttp(/ERR_BUFFER_TOO_LARGE|larger than|maxOutputLength/i.test(String((e && (e.code || e.message)) || '')) ? 413 : 400, /ERR_BUFFER_TOO_LARGE|larger than|maxOutputLength/i.test(String((e && (e.code || e.message)) || '')) ? 'Requisição grande demais.' : 'Corpo compactado inválido.'); }
    } else t = buf.toString('utf8');
  } else if (enc && enc !== 'identity') throw new ErroHttp(415, 'Codificação de conteúdo não suportada.');
  else t = await req.text();
  if (t.length > max) throw new ErroHttp(413, 'Requisição grande demais.');
  try { return JSON.parse(t); } catch { throw new ErroHttp(400, 'Corpo inválido.'); }
}

/** v15.16 · Executa a leitura só se o ETag mudou: igual → 304 (sem JSON e, nas listagens, sem ler os documentos); diferente → a resposta normal + ETag. Qualquer falha na revisão → resposta normal, sem ETag. */
async function comEtag(req, sess, alvo, consulta, revisao, gerar) {
  if (leituraSensivel(alvo)) return gerar();
  let etag;
  try { etag = etagDe(['docs', impressaoDoLeitor(sess), alvo, consulta, await revisao()]); } catch { return gerar(); }
  if (etagConfere(req, etag)) return new Response(null, { status: 304, headers: CABECALHOS_ETAG(etag) });
  const r = await gerar();
  if (r.status !== 200) return r;
  const h = new Headers(r.headers); for (const [k, v] of Object.entries(CABECALHOS_ETAG(etag))) h.set(k, v);
  return new Response(r.body, { status: 200, headers: h });
}

export default rota(async req => {
  const url = new URL(req.url), sess = await sessaoDe(req);
  if (!sess) return erro(401, 'Sessão encerrada. Faça login de novo.');

  if (url.pathname.endsWith('/lote')) {
    if (req.method !== 'POST') return erro(405, 'Método não permitido.');
    const { ops } = await corpoJson(req);
    const resultados = await executarLote(sess, ops);
    faxina();
    return json(200, { resultados });
  }

  if (url.pathname.endsWith('/massa')) { /* v14.11 */
    if (req.method !== 'POST') return erro(405, 'Método não permitido.');
    const { colecao, docs } = await corpoJson(req);
    const r = await gravarMassa(sess, colecao, docs);
    faxina();
    return json(200, r);
  }

  const caminho = url.searchParams.get('caminho');
  if (req.method === 'GET') {
    if (caminho) return comEtag(req, sess, caminho, '', () => revisaoDoc(caminho), async () => json(200, { doc: await lerDoc(sess, caminho) }));
    const colecao = url.searchParams.get('colecao'); if (!colecao) throw new ErroHttp(400, 'Informe caminho ou colecao.');
    const consulta = [...url.searchParams.entries()].filter(([k]) => k !== '_').sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => k + '=' + v).join('&');
    return comEtag(req, sess, colecao, consulta, () => revisaoColecao(colecao, url.searchParams.get('apos') || ''), async () => json(200, await listar(sess, colecao, { ordem: url.searchParams.get('ordem'), dir: url.searchParams.get('dir'), limite: url.searchParams.get('limite'), apos: url.searchParams.get('apos'), contaId: url.searchParams.get('contaId'), mesDe: url.searchParams.get('mesDe'), mesAte: url.searchParams.get('mesAte'), maxBytes: url.searchParams.get('maxBytes'), semFatias: url.searchParams.get('semFatias'), idPrefixos: url.searchParams.get('idPrefixos') }))); /* v15.2: filtros aditivos do FCX (metas / chaves pedidas) · v15.1: filtros aditivos (extratos por conta / competência) e teto de bytes da página */
  }
  if (!caminho) throw new ErroHttp(400, 'Informe o caminho.');
  if (req.method === 'PUT') { const { dados } = await corpoJson(req); await tx(t => gravar(t, sess, caminho, dados)); faxina(); return json(200, { ok: true }); }
  if (req.method === 'DELETE') { await tx(t => remover(t, sess, caminho)); return json(200, { ok: true }); }
  return erro(405, 'Método não permitido.');
});
export const config = { path: ['/api/docs', '/api/docs/lote', '/api/docs/massa'] };
