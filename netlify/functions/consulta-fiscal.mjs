/* GET /api/consulta-fiscal?cnpj=<14 dígitos, com ou sem máscara>[&uf=PE][&codigo_ibge=2611606][&municipio=Recife]      (v15.12)
   (também aceita POST com { cnpj, uf, codigo_ibge, municipio } em JSON)
   Consulta fiscal pelo servidor, em cascata: Inscrição Estadual (BrasilAPI → CNPJá pública → CNPJ.ws pública → OpenCNPJ → ReceitaWS → CCC/SINTEGRA
   configurado) e Inscrição Municipal (conectores por município; sem consulta aberta devolve im_status "manual" com o link do portal da prefeitura).
   Exige sessão aberta; o navegador nunca chama as APIs públicas.
   200 → { ok, cnpj, fonte, cache, dados: {cadastro da Receita + codigoIbge} | null,
           inscricao_estadual, uf, situacao_ie ('Habilitada'|'Isento'|'Baixada'|''), isento, ie_status, ie_fonte, ie_candidatas[],
           im_status ('encontrada'|'manual'|'nao_encontrada'|'indisponivel'), inscricao_municipal, im_fonte, im_municipio, im_uf, im_codigo_ibge, im_link, im_portal, im_rotulo, im_orientacao,
           fontes[] }
   400 parâmetro inválido · 401 sem sessão · 404 CNPJ não existe · 405 método · 429 limite de consultas · 502 nenhuma fonte respondeu */
import { json, erro, rota } from '../lib/http.mjs';
import { sessaoDe } from '../lib/sessao.mjs';
import { consultarFiscal, corpoPlano, limiteExcedido } from '../lib/consulta-fiscal.mjs';

export default rota(async req => {
  if (req.method !== 'GET' && req.method !== 'POST') return erro(405, 'Método não permitido.');
  const sess = await sessaoDe(req);
  if (!sess || sess.trocaPendente) return erro(401, 'Sessão encerrada. Faça login de novo.');
  if (limiteExcedido('fiscal:' + sess.tokenHash)) return erro(429, 'Muitas consultas fiscais em pouco tempo. Aguarde um minuto.');
  const url = new URL(req.url); let p = {};
  if (req.method === 'POST') { try { p = await req.json(); } catch { return erro(400, 'Corpo JSON inválido.'); } if (!p || typeof p !== 'object') p = {}; }
  const q = k => (p[k] ?? url.searchParams.get(k) ?? '');
  const r = await consultarFiscal(q('cnpj') || url.pathname.split('/').pop(), { uf: String(q('uf')), codigoIbge: String(q('codigo_ibge') || q('codigoIbge')), municipio: String(q('municipio')) });
  if (!r.ok) return erro(r.status, r.erro, { fontes: r.tentativas.map(t => ({ fonte: t.fonte, status: t.status })) });
  return json(200, corpoPlano(r));
});
export const config = { path: ['/api/consulta-fiscal', '/api/consulta-fiscal/*'] };
