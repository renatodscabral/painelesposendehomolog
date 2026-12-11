/* v15.12 · Inscrição Municipal (IM): cadastro de municípios e conectores.
   A IM é um cadastro de cada PREFEITURA (não existe base nacional aberta) e as consultas públicas, quando existem, pedem login,
   certificado digital ou CAPTCHA. Por isso cada município fica numa destas situações:
     · modo "manual"  — sem consulta aberta e automática confirmada: o painel devolve o link do portal oficial da prefeitura e deixa
                        o campo editável para preenchimento à mão (im_status "manual");
     · modo "conector" — há um endpoint aberto (sem CAPTCHA/login) configurado em FISCAL_IM_CONECTORES: o servidor consulta e devolve
                        a IM (im_status "encontrada").
   Os links abaixo são os portais oficiais indicados nas páginas públicas de cada prefeitura (conferidos em 10/12/2026 pela busca pública;
   nenhum deles foi confirmado como consulta aberta SEM login/CAPTCHA — por isso todos nascem como "manual").
   FISCAL_IM_CONECTORES (JSON, opcional): { "<código IBGE>": { "url": "https://…/{cnpj}", "campo": "dados.inscricao_municipal",
       "metodo": "GET", "headers": { "x-chave": "…" }, "nome": "Portal X" } }   — {cnpj} = 14 dígitos; "campo" = caminho no JSON (a.b[0].c). */
const env = k => (globalThis.Netlify?.env?.get?.(k) ?? process.env[k] ?? '').trim();

const P = (nome, uf, rotulo, link, portal, orientacao) => ({ nome, uf, rotulo, link, portal, orientacao, modo: 'manual' });

/** código IBGE do município (7 dígitos) → dados do portal da prefeitura */
export const MUNICIPIOS = {
  '2611606': P('Recife', 'PE', 'Cadastro Mercantil de Contribuintes (CMC)', 'https://conecta.recife.pe.gov.br/', 'Conecta Recife (Prefeitura do Recife)',
    'No Conecta Recife (login do contribuinte) emite-se o Cartão de Inscrição Municipal (CIM); a inscrição é a do Cadastro Mercantil de Contribuintes (CMC). Site da prefeitura: https://www.recife.pe.gov.br/'),
  '2607901': P('Jaboatão dos Guararapes', 'PE', 'Inscrição municipal (cadastro mobiliário)', 'https://www.jaboatao.pe.gov.br', 'Prefeitura do Jaboatão dos Guararapes',
    'Procure em "Serviços › Empresas / Nota Fiscal Eletrônica" do portal da prefeitura (Secretaria da Fazenda). A consulta pública de IM por CNPJ não foi confirmada.'),
  '2609600': P('Olinda', 'PE', 'Inscrição no Cadastro Mercantil de Contribuintes', 'https://www.olinda.pe.gov.br', 'Portal do Contribuinte (Prefeitura de Olinda)',
    'Acesse o Portal do Contribuinte no site da prefeitura (área restrita, com login). A consulta pública de IM por CNPJ não foi confirmada.'),
  '2610707': P('Paulista', 'PE', 'Inscrição municipal (cadastro mobiliário)', 'https://www.paulista.pe.gov.br', 'Prefeitura de Paulista (Secretaria de Finanças)',
    'Procure em "Empresas / Nota Fiscal" no portal da prefeitura (SEFIN). A consulta pública de IM por CNPJ não foi confirmada.'),
  '2604106': P('Caruaru', 'PE', 'Inscrição municipal (cadastro mobiliário)', 'https://www.caruaru.pe.gov.br', 'Prefeitura de Caruaru',
    'Procure em "Empresas / Tributos / Nota Fiscal" no portal da prefeitura. A consulta pública de IM por CNPJ não foi confirmada.'),
  '2408102': P('Natal', 'RN', 'Cadastro de Atividades Mobiliárias (CAM)', 'https://directa.natal.rn.gov.br', 'Portal Directa (SEMUT / Prefeitura do Natal)',
    'No Portal Directa, com login e senha do CNPJ: Mobiliário › Consultas › Cadastro Mobiliário Contribuinte. Em Natal a inscrição municipal chama-se CAM.'),
  '2507507': P('João Pessoa', 'PB', 'Inscrição municipal', 'https://www.joaopessoa.pb.gov.br/pc/fichaCadastralEmpresa.xhtml', 'Portal do Contribuinte (Prefeitura de João Pessoa)',
    'O Portal do Contribuinte tem a "Consulta à Ficha Cadastral da Empresa" (busca pela inscrição municipal já conhecida). Não foi confirmada consulta aberta por CNPJ nem a ausência de CAPTCHA.'),
  '2704302': P('Maceió', 'AL', 'Inscrição no Cadastro Mercantil', 'https://www.servicos.maceio.al.gov.br', 'Portal de Serviços da Fazenda (Prefeitura de Maceió) e NFS-e em maceio.giss.com.br',
    'Portal de Serviços da Fazenda Municipal; a NFS-e é emitida em https://maceio.giss.com.br/ (com cadastro). A consulta pública de IM por CNPJ não foi confirmada.'),
  '2927408': P('Salvador', 'BA', 'Cadastro Geral de Atividades (CGA)', 'https://www2.sefaz.salvador.ba.gov.br', 'Portal da SEFAZ Salvador',
    'Em Salvador a inscrição municipal é a CGA (Cadastro Geral de Atividades). Consulte no Portal da SEFAZ Salvador (serviços do contribuinte); a NFS-e fica em https://nfse.salvador.ba.gov.br/. A consulta pública por CNPJ não foi confirmada.'),
};

export const sem = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const POR_NOME = new Map(Object.entries(MUNICIPIOS).map(([ibge, m]) => [sem(m.nome) + '|' + m.uf, ibge]));

/** { ibge?, municipio?, uf? } → { ibge, ...dados } | null  (pelo código IBGE; sem ele, pelo nome + UF, sem acento nem caixa) */
export function resolverMunicipio({ ibge, municipio, uf } = {}) {
  const cod = String(ibge ?? '').replace(/\D/g, '');
  if (cod.length === 7 && MUNICIPIOS[cod]) return { ibge: cod, ...MUNICIPIOS[cod] };
  const k = sem(municipio) + '|' + String(uf ?? '').trim().toUpperCase();
  const i = POR_NOME.get(k); return i ? { ibge: i, ...MUNICIPIOS[i] } : null;
}

/** conectores abertos configurados no ambiente ({} se não houver ou se o JSON estiver inválido) */
export function conectoresDeAmbiente() {
  const bruto = env('FISCAL_IM_CONECTORES'); if (!bruto) return {};
  try { const o = JSON.parse(bruto); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; }
}

/** valor de um caminho "a.b[0].c" dentro de um objeto */
export function caminho(o, c) {
  let v = o; for (const p of String(c || '').replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean)) { if (v == null) return undefined; v = v[p]; } return v;
}

/**
 * IM do estabelecimento. → { im_status: 'encontrada' | 'manual' | 'nao_encontrada' | 'indisponivel', inscricao_municipal, im_fonte, im_municipio, im_uf,
 *   im_codigo_ibge, im_link, im_portal, im_rotulo, im_orientacao }
 * "manual" = sem consulta aberta automática (ou que exige login/CAPTCHA): devolve o atalho do portal da prefeitura e o campo segue editável.
 */
export async function consultarIM({ cnpj, ibge, municipio, uf, fetchImpl = globalThis.fetch, timeoutMs = Number(env('FISCAL_TIMEOUT_MS')) || 6000 } = {}) {
  const m = resolverMunicipio({ ibge, municipio, uf });
  const base = { im_status: 'manual', inscricao_municipal: '', im_fonte: '', im_municipio: m ? m.nome : String(municipio || '').trim(), im_uf: m ? m.uf : String(uf || '').trim().toUpperCase(),
    im_codigo_ibge: m ? m.ibge : String(ibge || '').replace(/\D/g, ''), im_link: m ? m.link : '', im_portal: m ? m.portal : '', im_rotulo: m ? m.rotulo : 'Inscrição municipal',
    im_orientacao: m ? m.orientacao : 'Este município ainda não está no cadastro de portais do painel: consulte o cadastro mobiliário (inscrição municipal) no site da prefeitura e digite o número no campo.' };
  const cod = base.im_codigo_ibge, con = cod ? conectoresDeAmbiente()[cod] : null;
  if (!con || !con.url) return base;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetchImpl(String(con.url).replace('{cnpj}', cnpj), { method: con.metodo === 'POST' ? 'POST' : 'GET', signal: ctl.signal, headers: { accept: 'application/json', 'user-agent': 'painel-gestao/15.12', ...(con.headers || {}) } });
    if (r.status === 404) return { ...base, im_status: 'nao_encontrada', im_fonte: con.nome || 'conector' };
    if (!r.ok) return { ...base, im_status: 'indisponivel', im_fonte: con.nome || 'conector' };
    const v = caminho(await r.json(), con.campo || 'inscricao_municipal'), im = String(v ?? '').trim();
    return im ? { ...base, im_status: 'encontrada', inscricao_municipal: im, im_fonte: con.nome || 'conector' } : { ...base, im_status: 'nao_encontrada', im_fonte: con.nome || 'conector' };
  } catch { return { ...base, im_status: 'indisponivel', im_fonte: con.nome || 'conector' }; }
  finally { clearTimeout(t); }
}
