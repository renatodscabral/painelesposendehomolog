/* Arquivos do painel (contratos, termos, comprovantes) guardados no Postgres, em partes de até 1 MB.
   POST   /api/arquivos                 { nome, tipo, tamanho, partes } → { id }
   PUT    /api/arquivos/<id>/<n>        corpo binário da parte n
   POST   /api/arquivos/<id>/concluir   → { id, url, contentType }
   GET    /api/arquivos/<id>  ou  /_blob/<id>   → o arquivo (precisa estar logado)
   DELETE /api/arquivos/<id>            → Master ou quem enviou
   v15.16 · Google Drive pessoal (variáveis STORAGE_* — ver netlify/lib/storage-nuvem.mjs): o POST de criação aceita { pasta: 'Contratos' | 'Viagens' | 'Retaguarda' };
   ao CONCLUIR, o servidor manda o arquivo para <pasta do cliente>/<pasta>/ no Drive e, confirmado o envio (ID + SHA-256 + tamanho), apaga as partes do Postgres (fica só o ID e o link).
   O GET (e /_blob/<id>) serve do Drive quando o arquivo está lá e do Postgres nos anexos antigos. Drive fora do ar = o arquivo fica no Postgres (a rotina das 23:59 tenta de novo). */
import { randomBytes } from 'node:crypto';
import { q } from '../lib/db.mjs';
import { json, erro, rota, ErroHttp } from '../lib/http.mjs';
import { sessaoDe } from '../lib/sessao.mjs';
import { NIVEL } from '../lib/regras.mjs';
import { PASTAS_ANEXO, remover as removerDoDrive, estado as estadoDrive, ping as pingDrive } from '../lib/storage-nuvem.mjs';
import { subirParaDrive, lerDoDrive, podeAbrirPasta, podeGravarPasta } from '../lib/arquivos-drive.mjs';

const TIPOS = /^(application\/pdf|image\/(png|jpeg|jpg|webp|gif))$/, MAX = 15 * 1024 * 1024, PARTE = 1024 * 1024 + 1024;
const ID = /^[0-9a-f]{32}$/;

export default rota(async req => {
  const sess = await sessaoDe(req); if (!sess || sess.trocaPendente) return erro(401, 'Faça login para acessar arquivos.');
  const seg = new URL(req.url).pathname.split('/').filter(Boolean); // ['api','arquivos',id,n] ou ['_blob',id]
  const id = seg[0] === '_blob' ? seg[1] : seg[2], extra = seg[0] === '_blob' ? seg[2] : seg[3];

  if (!id) {
    if (req.method !== 'POST') return erro(405, 'Método não permitido.');
    const c = await req.json().catch(() => null), tipo = String(c?.tipo || '').toLowerCase(), tamanho = Number(c?.tamanho), partes = Number(c?.partes);
    if (!TIPOS.test(tipo)) throw new ErroHttp(415, 'Envie um PDF ou uma imagem (PNG, JPG, WebP, GIF).');
    if (!(tamanho > 0 && tamanho <= MAX) || !(partes >= 1 && partes <= 32) || partes !== Math.ceil(tamanho / (1024 * 1024))) throw new ErroHttp(400, 'Tamanho ou número de partes inválido (limite de 15 MB).');
    const novo = randomBytes(16).toString('hex');
    const pasta = PASTAS_ANEXO.includes(c?.pasta) ? c.pasta : null; /* v15.16: sem pasta = cliente antigo (o arquivo vai para a subpasta Outros se o Drive estiver ligado) */
    if (!podeGravarPasta(sess, pasta)) throw new ErroHttp(403, 'Sem permissão para anexar documentos da Retaguarda.');
    const nome = String(c?.nome || 'arquivo').slice(0, 250);
    try { await q('INSERT INTO arquivos (id, nome, tipo, tamanho, partes, criado_por, pasta) VALUES ($1, $2, $3, $4, $5, $6, $7)', [novo, nome, tipo, tamanho, partes, sess.uid, pasta]); }
    catch (e) { if (e?.code !== '42703') throw e; await q('INSERT INTO arquivos (id, nome, tipo, tamanho, partes, criado_por) VALUES ($1, $2, $3, $4, $5, $6)', [novo, nome, tipo, tamanho, partes, sess.uid]); } /* banco ainda sem a migração da v15.16: funciona como antes */
    return json(201, { id: novo });
  }
  if (id === 'teste') { /* v15.16 · GET /api/arquivos/teste (só Master): a ponte com o Drive está ligada e a chave confere? Nunca mostra a chave nem o endereço. */
    if (req.method !== 'GET') return erro(405, 'Método não permitido.');
    if (sess.nivel < NIVEL.admin) return erro(403, 'Só o Master testa a conexão com o Google Drive.');
    const e = estadoDrive(), p = e.ativo ? await pingDrive() : { ok: false, motivo: e.pedido === 'postgres' ? 'STORAGE_DRIVER=postgres (Drive desligado de propósito)' : 'faltam STORAGE_WEBHOOK_URL e/ou STORAGE_SECRET (ou o endereço não é https)' };
    return json(200, { driver: e.driver, pasta: e.pasta, configurado: e.configurado, drive: p.ok ? 'ok' : 'falhou', ...(p.ok ? {} : { motivo: p.motivo }) });
  }
  if (!ID.test(id)) return erro(404, 'Arquivo não encontrado.');
  let a;
  try { [a] = await q('SELECT id, nome, tipo, tamanho, partes, concluido, criado_por, pasta, drive_id FROM arquivos WHERE id = $1', [id]); }
  catch (e) { if (e?.code !== '42703') throw e; [a] = await q('SELECT id, nome, tipo, tamanho, partes, concluido, criado_por FROM arquivos WHERE id = $1', [id]); } /* banco ainda sem a migração da v15.16 */
  if (!a) return erro(404, 'Arquivo não encontrado.');

  if (req.method === 'GET') {
    if (!a.concluido) return erro(404, 'Arquivo ainda não foi concluído.');
    if (!podeAbrirPasta(sess, a.pasta)) return erro(403, 'Sem permissão para abrir este documento da Retaguarda.');
    const cab = { 'content-type': a.tipo, 'cache-control': 'private, max-age=3600', 'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(a.nome)}`, 'x-content-type-options': 'nosniff' };
    if (a.drive_id) { /* v15.16: o arquivo mora no Google Drive; o painel só repassa os bytes (ninguém recebe o link do Drive) */
      const d = await lerDoDrive(a.drive_id);
      if (!d.ok || d.bytes.length !== a.tamanho) return erro(502, 'Este arquivo está no Google Drive e ele não respondeu agora. Tente abrir de novo em instantes.');
      return new Response(d.bytes, { status: 200, headers: { ...cab, 'content-length': String(d.bytes.length) } });
    }
    let n = 0;
    const corpo = new ReadableStream({ async pull(ctrl) {
      if (n >= a.partes) return ctrl.close();
      const [p] = await q('SELECT dados FROM arquivo_partes WHERE arquivo_id = $1 AND n = $2', [id, n++]);
      if (!p) return ctrl.error(new Error('parte ausente'));
      ctrl.enqueue(new Uint8Array(p.dados));
    } });
    return new Response(corpo, { status: 200, headers: { ...cab, 'content-length': String(a.tamanho) } });
  }
  if (req.method === 'DELETE') {
    if (!(sess.nivel >= NIVEL.admin || a.criado_por === sess.uid)) return erro(403, 'Só o Master ou quem enviou pode excluir o arquivo.');
    await q('DELETE FROM arquivos WHERE id = $1', [id]);
    if (a.drive_id) await removerDoDrive(a.drive_id); /* v15.16: vai para a lixeira do Drive (recuperável); falha aqui não impede a exclusão */
    return json(200, { ok: true });
  }
  if (a.criado_por !== sess.uid) return erro(403, 'Este envio é de outro usuário.');
  if (a.concluido) return erro(409, 'Arquivo já concluído.');
  if (req.method === 'PUT' && /^\d+$/.test(extra || '')) {
    const n = Number(extra); if (n >= a.partes) throw new ErroHttp(400, 'Parte inválida.');
    const buf = Buffer.from(await req.arrayBuffer()); if (!buf.length || buf.length > PARTE) throw new ErroHttp(413, 'Parte grande demais (até 1 MB).');
    await q(`INSERT INTO arquivo_partes (arquivo_id, n, dados) VALUES ($1, $2, $3) ON CONFLICT (arquivo_id, n) DO UPDATE SET dados = EXCLUDED.dados`, [id, n, buf]);
    return json(200, { ok: true });
  }
  if (req.method === 'POST' && extra === 'concluir') {
    const [r] = await q('SELECT count(*)::int AS n, COALESCE(sum(octet_length(dados)), 0)::int AS bytes FROM arquivo_partes WHERE arquivo_id = $1', [id]);
    if (r.n !== a.partes || r.bytes !== a.tamanho) throw new ErroHttp(400, `Envio incompleto (${r.n}/${a.partes} partes).`);
    await q('UPDATE arquivos SET concluido = true WHERE id = $1', [id]);
    const noDrive = await subirParaDrive({ ...a, pasta: a.pasta || 'Outros' }); /* v15.16: Drive ligado → vai para lá e as partes saem do Postgres; falhou → continua aqui, em silêncio */
    return json(200, { id, url: '/_blob/' + id, contentType: a.tipo, ...(noDrive ? { drive: true } : {}) });
  }
  return erro(405, 'Método não permitido.');
});
export const config = { path: ['/api/arquivos', '/api/arquivos/*', '/_blob/*'] };
