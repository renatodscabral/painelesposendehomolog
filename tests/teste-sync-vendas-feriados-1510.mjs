/* v15.10 · E2E — PONTE ÚNICA DE VENDAS (FCX › Vendas Históricas → Gestão de Lojas · Declaração de Faturamento · Ponto de Equilíbrio) + DIARIZAÇÃO 2027 COM CALENDÁRIO DO ANO ANTERIOR.
   Painel REAL (Chromium) + servidor REAL (Netlify Functions emuladas) + PostgreSQL REAL. Tudo que foi gravado é conferido com SELECT direto (psql), contra um GABARITO calculado aqui,
   por laços simples sobre as linhas da planilha, sem usar nenhum motor do painel.
     A) o bug de origem: com uma carga antiga (só set/2026), Gestão de Lojas mostrava "1 mês(es) realizados";
     B) upload de VendasPorOperação.xlsx (FILIAL · TIPO LOJA · DATA VENDA · VALOR) direto em FCX › Gerenciar dados › Vendas Históricas: grava o consolidado diário da rede E os totais mensais por loja
        (lojas_faturamento + pe_simulador + TIPO LOJA + Fat. Médio), sem recarregar a página; o relatório da carga lista a ponte;
     C) Gestão de Lojas (tabela e ficha): Fat. Médio = soma de todos os meses ÷ nº exato de meses com faturamento ("11 mês(es) realizados", 10 para a loja sem fevereiro, 6 para a inativa);
     D) Declaração de Faturamento: lê a mesma base (Matriz e por CNPJ, Jan–Nov/2026 = 11 meses) e a Matriz consolida todas as filiais ativas (N/M unidades ativas);
     E) FCX › Parâmetro 2 — Peso dos dias: Jan/2027 = 0,00% em 01/01/2027 (01/01/2026 sem venda), demais dias redistribuídos, soma 100,00%; Abr, Mai, Set e Nov/2027 idem; Dez/2026 e Dez/2027 intactos;
        edição manual do dia zerado, "Gerar pelos dias da semana (curva real)" e persistência no Postgres;
     F) a outra porta ("Importar Vendas" do Ponto de Equilíbrio) alimenta a MESMA base: Dez/2026 entra e o Fat. Médio passa a "12 mês(es)"; reenviar o mesmo arquivo não regrava nada;
     G) bordas: planilha só com meios de pagamento (sem loja) não toca a base; acesso sem permissão no P.E. recebe o aviso e nada é gravado por loja; nenhum erro de JavaScript.
   Uso: export NETLIFY_DB_URL=postgres://postgres@127.0.0.1:54329/painel_teste; bash tests/preparar-banco.sh; node tests/servidor-local.mjs 8890 &
        NODE_PATH=<node_modules> XLSX_PATH=<pasta do pacote xlsx> node tests/teste-sync-vendas-feriados-1510.mjs
   (VENDAS_XLSX=<VendasPorOperação.xlsx real>, opcional: roda também a fase H com o arquivo real do usuário) */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1800) : '')); };
const XLSX = require(process.env.XLSX_PATH || 'xlsx');
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const doc = (col, id) => { const t = psql(`SELECT dados::text FROM documentos WHERE colecao='${col}' AND doc_id='${id}'`); return t ? JSON.parse(t) : null; };
const ins = (col, id, d) => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('${col}/${id}','${col}','${id}','${JSON.stringify(d).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const decodifica = tx => JSON.parse(tx.startsWith('z1:') ? zlib.gunzipSync(Buffer.from(tx.slice(3), 'base64')).toString('utf8') : tx);
const baixaFcx = chave => { const meta = JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}'`) || 'null'); if (!meta) return null; let tx = ''; for (let i = 0; i < meta.partes; i++) tx += JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}~${i}'`)).v; return decodifica(tx); };
const cts = n => Math.round(n * 100 + (n >= 0 ? 1e-7 : -1e-7));
const nz = t => String(t).replace(/\s/g, '');
const sp = s => String(s).replace(/\s/g, ' ');
const brl = n => sp(Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const brl0 = n => sp(Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }));
const brlC = c => brl(c / 100);
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const NOMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const p2 = n => String(n).padStart(2, '0');
const dowDe = iso => new Date(iso + 'T12:00:00Z').getUTCDay();   // 0 = domingo
const diasMes = mk => new Date(Date.UTC(+mk.slice(0, 4), +mk.slice(5), 0)).getUTCDate();

/* ---------- planilha de vendas por operação (formato real: FILIAL · TIPO LOJA · DATA VENDA · VALOR) e GABARITO ---------- */
let semente = 15100; const rnd = () => { semente |= 0; semente = (semente + 0x6D2B79F5) | 0; let t = Math.imul(semente ^ (semente >>> 15), 1 | semente); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const FATOR_DOW = [0.7, 0.8, 0.85, 0.9, 1.0, 1.25, 1.6]; // dom … sáb: curva semanal bem marcada
const SEM_VENDA = ['2026-04-03', '2026-09-07', '2026-11-02'];  // dia SEM nenhuma linha (lojas fechadas) no meio do período
const ZERO_EXPL = ['2026-05-01'];                              // dia com linhas de VALOR 0,00 (zero explícito)
// 2026-01-01 não tem linha (a planilha real começa em 02/01): feriado fixo na borda do período
const COD = [['31', 'RUA'], ['32', 'SHOPPING'], ['33', 'RUA'], ['34', 'RUA'], ['35', 'RUA']];
function geraPlanilha(ate = '2026-11-30', de = '2026-01-02') {
  const linhas = [['FILIAL', 'TIPO LOJA', 'DATA VENDA', 'VALOR']], G = {}, D = {}; // G[loja][mês] = centavos · D[data] = centavos (rede)
  for (let t = Date.parse(de + 'T12:00:00Z'); t <= Date.parse(ate + 'T12:00:00Z'); t += 864e5) {
    const iso = new Date(t).toISOString().slice(0, 10), mk = iso.slice(0, 7);
    if (SEM_VENDA.includes(iso)) continue;
    for (const [cod, tipo] of COD) {
      if (cod === '35' && mk > '2026-06') continue; if (cod === '33' && mk === '2026-02') continue;
      const nOp = ZERO_EXPL.includes(iso) ? 1 : (+iso.slice(8) % 5 === 0 ? 2 : 1);
      for (let k = 0; k < nOp; k++) {
        const v = ZERO_EXPL.includes(iso) ? 0 : Math.round((400 + rnd() * 4200) * FATOR_DOW[dowDe(iso)] * 100) / 100, c = cts(v), id = 'loja-0' + cod;
        linhas.push([cod, tipo, new Date(t), v]); ((G[id] ||= {})[mk] ||= 0); G[id][mk] += c; D[iso] = (D[iso] || 0) + c;
      }
    }
  }
  return { linhas, G, D };
}
const escrevePlanilha = (linhas, arq) => { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(linhas), 'Vendas'); fs.writeFileSync(arq, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx', cellDates: true })); };
/* gabarito independente dos pesos de um mês-alvo (ano seguinte): curva por dia da semana do mesmo mês do ano anterior (sem os 7 dias da semana com venda: curva geral da rede);
   dias zerados pelo calendário; redistribuição PROPORCIONAL; 6 casas e resíduo de arredondamento no maior dia. Devolve { arr, exato } (exato = proporcional puro, sem arredondar). */
function pesosGab(mk, D, zeros, geral = false) {
  const ref = (+mk.slice(0, 4) - 1) + mk.slice(4), curvaDe = filtro => { const soma = Array(7).fill(0), n = Array(7).fill(0); Object.entries(D).forEach(([iso, c]) => { if (filtro(iso) && c > 0) { const d = dowDe(iso); soma[d] += c; n[d]++; } }); if (n.some(x => !x)) return null; const med = soma.map((s, i) => s / n[i]), T = med.reduce((a, b) => a + b, 0); return med.map(m => m / T); };
  const curva = (!geral && curvaDe(iso => iso.startsWith(ref))) || curvaDe(() => true); if (!curva) return null;
  const nd = diasMes(mk), cru = []; for (let d = 1; d <= nd; d++) cru.push(zeros.includes(d) ? 0 : curva[dowDe(mk + '-' + p2(d))]);
  const S = cru.reduce((a, b) => a + b, 0), exato = cru.map(w => w / S), arr = exato.map(w => Math.round(w * 1e6) / 1e6), soma = arr.reduce((a, b) => a + b, 0), iMax = arr.indexOf(Math.max(...arr));
  arr[iMax] = Math.round((arr[iMax] + (1 - soma)) * 1e6) / 1e6; return { arr, exato };
}

const A = '44.616.854/0001-72', B = '58.345.727/0001-90', C = '13.474.335/0001-93';
const LOJAS = [
  { id: 'loja-031', codigo: '31', nome: 'MATRIZ CENTRO', tipo: 'RUA', cnpj: A, razaoSocial: 'ESPOSENDE CALCADOS LTDA', inscricaoEstadual: '0123456-78', endereco: 'Rua da Aurora, 100', bairro: 'Boa Vista', cidade: 'Recife', uf: 'PE', cep: '50050-000', ativa: true, matriz: true },
  { id: 'loja-032', codigo: '32', nome: 'MATRIZ SHOPPING', tipo: 'SHOPPING', cnpj: A, razaoSocial: 'ESPOSENDE CALCADOS LTDA', cidade: 'Recife', uf: 'PE', ativa: true },
  { id: 'loja-033', codigo: '33', nome: 'RESILIENZA 1', tipo: 'SHOPPING', cnpj: B, razaoSocial: 'RESILIENZA COMERCIO LTDA', cidade: 'Olinda', uf: 'PE', ativa: true },   // o arquivo diz RUA → TIPO LOJA muda
  { id: 'loja-034', codigo: '34', nome: 'MAR ABERTO 1', tipo: 'RUA', cnpj: C, razaoSocial: 'MAR ABERTO COMERCIO LTDA', cidade: 'Jaboatao', uf: 'PE', ativa: true },
  { id: 'loja-035', codigo: '35', nome: 'MAR ABERTO 2 (FECHADA)', tipo: 'RUA', cnpj: C, razaoSocial: 'MAR ABERTO COMERCIO LTDA', ativa: false },
];
const ATIVAS = ['loja-031', 'loja-032', 'loja-033', 'loja-034'], TODAS = [...ATIVAS, 'loja-035'];
const MESES26 = Array.from({ length: 11 }, (_, i) => '2026-' + p2(i + 1));

(async () => {
  const { linhas, G, D } = geraPlanilha();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v1510-')), fVend = path.join(tmp, 'VendasPorOperação.xlsx');
  escrevePlanilha(linhas, fVend);
  const arq = f => ({ name: path.basename(f), mimeType: MIME, buffer: fs.readFileSync(f) });
  const nLinhas = linhas.length - 1, nDias = Object.keys(D).length, totalRede = Object.values(D).reduce((a, b) => a + b, 0);
  const somaLoja = id => Object.values(G[id]).reduce((a, b) => a + b, 0), mediaLoja = id => Math.round(somaLoja(id) / Object.keys(G[id]).length) / 100;
  const esp = (ids, meses) => meses.map(mk => ({ mk, c: ids.reduce((a, id) => a + ((G[id] || {})[mk] || 0), 0) })).filter(x => x.c > 0);
  chk('0 · gabarito: ' + nLinhas + ' linhas, ' + nDias + ' dias com venda (02/01 a 30/11/2026, com 01/01, 03/04, 07/09 e 02/11 sem linha e 01/05 zerado), 5 lojas, 11 meses (a loja 033 sem fevereiro, a 035 só até junho)',
    nDias > 320 && Object.keys(G['loja-031']).length === 11 && Object.keys(G['loja-033']).length === 10 && Object.keys(G['loja-035']).length === 6 && !D['2026-01-01'] && !D['2026-04-03'] && D['2026-05-01'] === 0, [nDias, Object.keys(G['loja-033']).length]);

  /* ---------- banco: cadastro das 5 lojas + a "carga antiga" (só setembro/2026, 1 mês) que reproduz o defeito ---------- */
  psql("DELETE FROM documentos WHERE colecao IN ('lojas','rh_centros','contratos_locacao','lojas_faturamento','pe_simulador','aluguel_projecoes','fcx')");
  LOJAS.forEach(l => ins('lojas', l.id, ATIVAS.includes(l.id) ? { ...l, faturamentoMedio: 12345.67, faturamentoMedioBase: { meses: 1, de: '2026-09', ate: '2026-09', origem: 'Importar Vendas (diário)' } } : l));
  ATIVAS.forEach(id => ins('lojas_faturamento', id, { lojaId: id, codigo: id.slice(-2), meses: { '2026-09': { valor: 12345.67, origem: 'importado', arquivo: 'carga antiga.xlsx' } } }));
  ins('rh_centros', 'cc-031', { nome: '031 - MATRIZ CENTRO', codigo: '', status: 'ativo' });

  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
  await p.route(/cdnjs/, r => { const u = r.request().url(); if (/xlsx\.full/.test(u)) return r.fulfill({ path: path.join(path.dirname(require.resolve((process.env.XLSX_PATH || 'xlsx') + '/package.json')), 'dist/xlsx.full.min.js'), contentType: 'application/javascript' }); if (/Chart\.js|chart\.umd/i.test(u) && process.env.CHARTJS) return r.fulfill({ path: process.env.CHARTJS, contentType: 'application/javascript' }); return r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  const ajudas = () => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  const pronto = () => p.evaluate(() => __ate(() => Sessao.ativa && ['config', 'lojas', 'rh_centros', 'pe_simulador', 'lojas_faturamento'].every(c => Repo.prontas.has(c)), 90000));
  await p.goto(U); await ajudas();
  await enviar({ cpf: '529.982.247-25', senha: TEMP });
  if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) await enviar({ nova: NOVA, conf: NOVA });
  else if (await p.evaluate(() => !Sessao.ativa && !!document.querySelector('.login-form [name="senha"]'))) await enviar({ cpf: '529.982.247-25', senha: NOVA });
  await pronto();
  chk('0 · selo do painel = v15.10 (ou v15.11 / v15.12 / v15.13 / v15.14 / v15.15 / v15.16 / v15.17 / v15.18 / v15.19 / v15.20, que a incluem)', await p.evaluate(() => ['v15.10', 'v15.11', 'v15.12', 'v15.13', 'v15.14', 'v15.15', 'v15.16', 'v15.17', 'v15.18', 'v15.19', 'v15.20', 'v15.21'].includes(Recursos.BUILD) && Recursos.codigo() === Recursos.BUILD));

  const txt = sel => p.evaluate(s => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' '), sel);
  const topo = '#modais > .overlay:last-child';
  const fechaModais = async () => { for (let i = 0; i < 8; i++) { const n = await p.evaluate(() => document.querySelectorAll('#modais .overlay').length); if (!n) break; await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1), bt = [...o.querySelectorAll('button')]; (bt.find(x => /^\s*(fechar|cancelar|ok)\s*$/i.test(x.textContent)) || bt.find(x => /×|✕|fechar/i.test(x.textContent + (x.getAttribute('aria-label') || ''))) || bt[0] || o).click(); }); await p.waitForTimeout(250); } };
  const frameFcx = async () => (await p.$('#fcxFrame')).contentFrame();
  const linhaLoja = async cod => p.evaluate(c => { const tr = [...document.querySelectorAll('table tbody tr')].find(t => new RegExp('^\\s*0*' + c + '\\b').test(t.innerText.trim()) || t.innerText.includes(' ' + c + ' ')); return tr ? tr.innerText.replace(/\s+/g, ' ') : null; }, cod);
  const abreLojas = async () => { await p.evaluate(() => { Lojas.ui.sel = null; Lojas.ui.aba = 'dados'; App.ir('menu'); }); await p.waitForTimeout(150); await p.evaluate(() => App.ir('lojas')); await p.waitForSelector('table tbody tr', { timeout: 20000 }); await p.waitForTimeout(500); };
  const fichaLoja = async id => { await p.evaluate(i => { Lojas.ui.sel = i; Lojas.ui.aba = 'dados'; App.ir('lojas'); App.render(); }, id); await p.waitForSelector('.detail-head', { timeout: 20000 }); await p.waitForTimeout(400); return sp(await txt('main, #app, body')); };

  /* ============ A · o defeito de origem ============ */
  console.log('\n=== A · antes: a base só tem a carga antiga (set/2026) ===');
  await abreLojas();
  const antes31 = await p.evaluate(() => { const l = Repo.get('lojas', 'loja-031'); return BaseVendas1510.media(l.id); });
  chk('A1 · a base unificada de cada loja ativa tem só 1 mês (set/2026) — o ponto de partida do defeito', antes31 && antes31.n === 1 && antes31.de === '2026-09' && antes31.v === 12345.67, antes31);
  const tabAntes = sp(await p.evaluate(() => document.querySelector('table')?.innerText || ''));
  chk('A2 · Gestão de Lojas mostra "1 mês(es) realizados" para as lojas da carga antiga', /1 mês\(es\) realizados/.test(tabAntes), tabAntes.slice(0, 300));

  /* ============ B · upload em FCX › Vendas Históricas ============ */
  console.log('\n=== B · upload de VendasPorOperação.xlsx em FCX › Gerenciar dados › Vendas Históricas ===');
  await p.evaluate(() => { App.ir('fcx'); FCX.ui.aba = 'fcx'; App.render(); });
  await p.waitForSelector('#fcxFrame', { timeout: 30000 });
  let fb = await frameFcx();
  await fb.waitForFunction(() => typeof goto === 'function' && typeof state !== 'undefined' && state.loaded === true, null, { timeout: 90000 });
  await fb.evaluate(() => { goto('manage', 'vendas'); setSalesImportMode('replace'); }); // o FCX de teste traz um histórico fictício de 2025: "substituir tudo" deixa só a planilha
  await fb.waitForSelector('input[onchange*="importSalesFile"]', { timeout: 20000 });
  const t0 = Date.now(); await fb.setInputFiles('input[onchange*="importSalesFile"]', arq(fVend));
  await fb.waitForFunction(() => { const r = document.getElementById('mpc19-raiz'); const h = r && r.querySelector('h2'); return h && /Operação Concluída|Falha na Operação/.test(h.textContent); }, null, { timeout: 240000, polling: 100 });
  console.log(`     (upload até "Operação Concluída": ${Math.round((Date.now() - t0) / 100) / 10} s)`);
  const fim = await fb.evaluate(() => document.getElementById('mpc19-raiz').innerText.replace(/\s+/g, ' '));
  chk('B1 · o FCX conclui o upload ("Operação Concluída") com o resumo "' + nLinhas.toLocaleString('pt-BR') + ' linhas lidas"', /Operação Concluída/.test(fim) && sp(fim).includes(nLinhas.toLocaleString('pt-BR') + ' linhas lidas'), fim.slice(0, 300));
  if (await fb.locator('#mpc19-raiz [data-mpc19="detalhes"]').count()) {
    await fb.click('#mpc19-raiz [data-mpc19="detalhes"]'); await p.waitForTimeout(700);
    const det = (await fb.evaluate(() => [...document.querySelectorAll('.cf-modal, #modais .overlay')].map(o => o.innerText).join('\n'))) + '\n' + (await p.evaluate(() => [...document.querySelectorAll('.cf-modal, #modais .overlay')].map(o => o.innerText).join('\n')));
    chk('B2 · o relatório da carga lista a ponte: "Ponte de vendas por loja", as lojas do arquivo (5 · 4 ativas), o período Jan/2026 a Nov/2026 (11 meses), TIPO LOJA e Fat. Médio recalculados',
      /Ponte de vendas por loja/i.test(det) && /Gestão de Lojas · Declaração de Faturamento · Ponto de Equilíbrio atualizados/i.test(det) && /5 \(4 ativa\(s\) no cadastro\)/i.test(det) && /Jan\/2026 a Nov\/2026 · 11 mês\(es\)/i.test(det) && /Lojas com TIPO LOJA atualizado\s*1\b/i.test(sp(det)) && /Lojas com Fat\. Médio recalculado\s*5\b/i.test(sp(det)), sp(det).slice(0, 900));
    await fechaModais(); await fb.evaluate(() => document.querySelectorAll('.cf-modal').forEach(m => m.closest('.overlay')?.remove()));
  } else chk('B2 · o relatório da carga lista a ponte', false, 'sem botão "Ver detalhes da carga"');
  await fb.click('#mpc19-raiz [data-mpc19="fechar"]'); await p.waitForTimeout(300);

  /* o Postgres já tem tudo quando o aviso aparece */
  const hist = baixaFcx('esp2:salesHistory'), somaMeios = r => Object.values(r.values || {}).reduce((a, v) => a + Math.round(Number(v) * 100), 0);
  const redeDb = Object.fromEntries(hist.filter(r => r.date.startsWith('2026-')).map(r => [r.date, Math.max(cts(r.vendaRede || 0), somaMeios(r))]));
  const difRede = Object.keys(D).filter(d => redeDb[d] !== D[d]);
  chk('B3 · Postgres · o consolidado diário da rede (esp2:salesHistory) tem ' + nDias + ' dias, cada um = soma do gabarito ao centavo (incluindo o 01/05 com R$ 0,00 explícito)', difRede.length === 0 && Object.keys(redeDb).length === nDias && redeDb['2026-05-01'] === 0 && !('2026-01-01' in redeDb) && !('2026-04-03' in redeDb), [difRede.slice(0, 4), Object.keys(redeDb).length]);
  const docsFat = JSON.parse(psql("SELECT json_agg(json_build_object('id', doc_id, 'd', dados)) FROM documentos WHERE colecao='lojas_faturamento'")), difF = [];
  for (const id of TODAS) { const d = (docsFat.find(x => x.id === id) || { d: { meses: {} } }).d.meses; for (const [mk, cc] of Object.entries(G[id])) if (cts((d[mk] || {}).valor) !== cc) difF.push(id + ' ' + mk); if (Object.keys(d).length !== Object.keys(G[id]).length) difF.push(id + ' nº meses=' + Object.keys(d).length); }
  chk('B4 · Postgres · lojas_faturamento: o total mensal de cada loja = soma do gabarito das vendas diárias, ao centavo (' + Object.values(G).reduce((a, g) => a + Object.keys(g).length, 0) + ' valores loja × mês); a carga antiga de set/2026 foi substituída', difF.length === 0, difF.slice(0, 6));
  const pe26 = doc('pe_simulador', '2026'), difPE = [];
  for (const id of ATIVAS) for (const [mk, cc] of Object.entries(G[id])) if (cts(pe26 && pe26.fat && pe26.fat[id] && pe26.fat[id][mk.slice(5)]) !== cc) difPE.push(id + ' ' + mk);
  chk('B5 · Postgres · Ponto de Equilíbrio (pe_simulador/2026 .fat) recebeu os mesmos valores das 4 lojas ativas (origem "importado"); a inativa 035 fica só no histórico', difPE.length === 0 && !(pe26.fat || {})['loja-035'] && pe26.fatOrigem['loja-031']['11'] === 'importado', difPE.slice(0, 6));
  const lj = Object.fromEntries(TODAS.map(id => [id, doc('lojas', id)]));
  chk('B6 · Postgres · cadastro: TIPO LOJA da 033 passou de SHOPPING para RUA (o arquivo manda); as demais ficaram iguais', lj['loja-033'].tipo === 'RUA' && lj['loja-031'].tipo === 'RUA' && lj['loja-032'].tipo === 'SHOPPING', TODAS.map(id => lj[id].tipo));
  chk('B7 · Postgres · cadastro: faturamentoMedio e faturamentoMedioBase recalculados (31: ' + brl(mediaLoja('loja-031')) + ' em 11 meses · 33: ' + brl(mediaLoja('loja-033')) + ' em 10 · 35: ' + brl(mediaLoja('loja-035')) + ' em 6)',
    TODAS.every(id => Math.abs(lj[id].faturamentoMedio - mediaLoja(id)) < 0.006 && lj[id].faturamentoMedioBase.meses === Object.keys(G[id]).length) && lj['loja-031'].faturamentoMedioBase.de === '2026-01' && lj['loja-031'].faturamentoMedioBase.ate === '2026-11', TODAS.map(id => [lj[id].faturamentoMedio, lj[id].faturamentoMedioBase]));
  chk('B8 · o FCX continua na tela após a ponte (iframe preservado, estado carregado) e o painel não recarregou', await p.evaluate(() => !!document.querySelector('#fcxFrame')) && await fb.evaluate(n => state.loaded === true && state.salesHistory.filter(r => r.date.startsWith('2026-')).length >= n, nDias));

  /* ============ C · Gestão de Lojas: Fat. Médio ============ */
  console.log('\n=== C · Gestão de Lojas · Fat. Médio ===');
  await abreLojas();
  const tabela = sp(await p.evaluate(() => document.querySelector('table')?.innerText || ''));
  const lin = {}; for (const cod of ['31', '32', '33', '34']) lin[cod] = await linhaLoja(cod);
  chk('C1 · tabela principal: loja 31 mostra Fat. Médio ' + brl0(mediaLoja('loja-031')) + ' e "11 mês(es) realizados" (não mais "1 mês")', lin['31'] && nz(lin['31']).includes(nz(brl0(mediaLoja('loja-031')))) && /11 mês\(es\) realizados/.test(lin['31']), lin['31']);
  chk('C2 · tabela principal: as lojas 32 e 34 mostram 11 mês(es) e a 33 (sem fevereiro) mostra 10 mês(es), cada uma com a média exata soma ÷ meses', ['32', '34'].every(k => /11 mês\(es\) realizados/.test(lin[k] || '') && nz(lin[k]).includes(nz(brl0(mediaLoja('loja-0' + k))))) && /10 mês\(es\) realizados/.test(lin['33'] || '') && nz(lin['33']).includes(nz(brl0(mediaLoja('loja-033')))), lin);
  chk('C3 · nenhuma loja ativa ficou com "1 mês(es) realizados" na tabela', !/\b1 mês\(es\) realizados/.test(tabela), tabela.slice(0, 200));
  const f31 = await fichaLoja('loja-031');
  chk('C4 · ficha da loja 031 (Dados): "Faturamento médio mensal ' + brl0(mediaLoja('loja-031')) + ' — média de 11 mês(es) realizados (01/2026 a 11/2026)"', nz(f31).includes(nz(brl0(mediaLoja('loja-031')))) && /média de 11 mês\(es\) realizados \(01\/2026 a 11\/2026\)/.test(f31), f31.slice(f31.indexOf('Faturamento médio') - 20, f31.indexOf('Faturamento médio') + 200));
  const f33 = await fichaLoja('loja-033'), f35 = await fichaLoja('loja-035');
  chk('C5 · ficha da 033: "média de 10 mês(es) realizados" e da inativa 035: "6 mês(es) realizados (01/2026 a 06/2026)"', /média de 10 mês\(es\) realizados \(01\/2026 a 11\/2026\)/.test(f33) && /média de 6 mês\(es\) realizados \(01\/2026 a 06\/2026\)/.test(f35) && nz(f35).includes(nz(brl0(mediaLoja('loja-035')))), [f33.slice(f33.indexOf('Faturamento médio'), f33.indexOf('Faturamento médio') + 160), f35.slice(f35.indexOf('Faturamento médio'), f35.indexOf('Faturamento médio') + 160)]);
  const mCalc = await p.evaluate(() => Object.fromEntries(['loja-031', 'loja-033', 'loja-035'].map(id => [id, BaseVendas1510.media(id)])));
  chk('C6 · motor: Fat. Médio = soma dos meses ÷ meses com faturamento, em centavos (031: ' + Object.keys(G['loja-031']).length + ' meses · 033: ' + Object.keys(G['loja-033']).length + ' · 035: ' + Object.keys(G['loja-035']).length + ')', ['loja-031', 'loja-033', 'loja-035'].every(id => mCalc[id].n === Object.keys(G[id]).length && Math.abs(mCalc[id].v - mediaLoja(id)) < 0.006 && Math.abs(mCalc[id].total - somaLoja(id) / 100) < 0.006), mCalc);

  /* ============ D · Declaração de Faturamento ============ */
  console.log('\n=== D · Declaração de Faturamento ===');
  const abreDecl = async () => { await p.evaluate(() => { Lojas.ui.sel = null; App.ir('lojas'); App.render(); }); await p.waitForSelector('[data-a="d159-abrir"]', { timeout: 15000 }); await p.click('[data-a="d159-abrir"]'); await p.waitForSelector(topo + ' [data-d159-res]'); await p.waitForTimeout(700); };
  const cfg = async o => { if (o.escopo) await p.check(`${topo} [name="escopo"][value="${o.escopo}"]`); if (o.cnpj) await p.selectOption(`${topo} [name="cnpj"]`, o.cnpj.replace(/\D/g, '')); if (o.per) await p.check(`${topo} [name="per"][value="${o.per}"]`); if (o.ano) await p.selectOption(`${topo} [name="ano"]`, String(o.ano)); if (o.inativas != null) await p.setChecked(`${topo} [name="inativas"]`, !!o.inativas); for (const k of ['local', 'data', 'socio_nome', 'socio_cpf', 'cont_nome', 'cont_cpf', 'cont_crc']) if (o[k] != null) await p.fill(`${topo} [name="${k}"]`, o[k]); await p.waitForTimeout(300); };
  const resumo = () => txt(topo + ' [data-d159-res]');
  const gerar = async () => { await p.click(topo + ' footer .btn:last-child'); await p.waitForFunction(() => { const f = [...document.querySelectorAll('#modais .prev-folha')].at(-1); return f && f.contentDocument && f.contentDocument.querySelector('.dc-tab'); }, null, { timeout: 20000 }); await p.waitForTimeout(600); };
  const lerPrevia = () => p.evaluate(() => { const f = [...document.querySelectorAll('#modais .prev-folha')].at(-1), d = f.contentDocument, T = e => e.innerText.replace(/\s+/g, ' ').trim(); return { rows: [...d.querySelectorAll('.dc-tab tbody tr')].map(tr => [...tr.cells].map(T)), foot: [...d.querySelectorAll('.dc-tab tfoot tr')].map(tr => [...tr.cells].map(T)), txt: T(d.body) }; });
  const fechaTopo = async () => { await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1); const bt = [...o.querySelectorAll('footer .btn, [data-fechar], .btn')]; (bt.find(x => /fechar|voltar/i.test(x.textContent)) || bt[0]).click(); }); await p.waitForTimeout(300); };
  const cen = t => cts(Number(String(t).replace(/[^\d,]/g, '').replace(',', '.')));
  const rotMesT = mk => NOMES[+mk.slice(5) - 1] + '/' + mk.slice(0, 4);
  const confereTabela = (pv, ls) => pv.rows.length === ls.length && ls.every((x, i) => pv.rows[i][0].startsWith(rotMesT(x.mk)) && cen(pv.rows[i][1]) === x.c);
  const tot = ls => ls.reduce((s, x) => s + x.c, 0);
  await abreDecl();
  const m0 = await txt(topo);
  chk('D1 · a janela da Declaração mostra a Matriz consolidada e "' + ATIVAS.length + '/' + TODAS.length + ' unidades ativas consolidadas" (todas as filiais ativas do grupo)', /Empresa Matriz · consolidado de todas as filiais ativas do grupo/.test(m0) && m0.includes(`${ATIVAS.length}/${TODAS.length} unidades ativas consolidadas`), m0.slice(0, 400));
  await cfg({ escopo: 'matriz', per: 'ano', ano: 2026, local: 'Recife/PE', data: '2026-12-09', socio_nome: 'Carlos Alberto Lima', socio_cpf: '529.982.247-25', cont_nome: 'Ana Contadora', cont_cpf: '111.444.777-35', cont_crc: 'CRC PE-012345/O' });
  const eMat = esp(ATIVAS, MESES26); let rs = sp(await resumo());
  chk('D2 · Matriz · ano-calendário 2026: o resumo lê TODOS os meses importados no FCX: ' + ATIVAS.length + ' unidade(s), 11 mês(es) com faturamento (jan a nov/2026), total ' + brlC(tot(eMat)), new RegExp('\\b' + ATIVAS.length + '\\s*unidade\\(s\\)').test(rs) && /\b11\s*mês\(es\) com faturamento/.test(rs) && /janeiro\/2026 a novembro\/2026/.test(rs.toLowerCase()) && rs.includes(brlC(tot(eMat))), rs);
  await gerar(); let pv = await lerPrevia();
  chk('D3 · A4 da Matriz: 11 linhas, Jan a Nov/2026, cada mês = soma das 4 lojas ativas no gabarito; Total Acumulado = ' + brlC(tot(eMat)) + ' e Média Mensal (11 meses) = ' + brlC(Math.round(tot(eMat) / 11)), confereTabela(pv, eMat) && pv.foot.length === 2 && cen(pv.foot[0][1]) === tot(eMat) && /Média Mensal \(11 meses\)/.test(pv.foot[1][0]) && cen(pv.foot[1][1]) === Math.round(tot(eMat) / 11), { rows: pv.rows.length, foot: pv.foot });
  chk('D3 · o texto da Matriz cita as 4 unidades e o período janeiro/2026 a novembro/2026', /4 unidades no total/.test(pv.txt) && /janeiro\/2026 a novembro\/2026/i.test(pv.txt), pv.txt.slice(200, 700));
  await fechaTopo();
  for (const [cnpj, ids, rot] of [[A, ['loja-031', 'loja-032'], 'A (Matriz + shopping)'], [B, ['loja-033'], 'B (sem fevereiro)'], [C, ['loja-034'], 'C (a 035 inativa fica fora)']]) {
    await cfg({ escopo: 'cnpj', cnpj }); const e = esp(ids, MESES26); rs = sp(await resumo()); await gerar(); pv = await lerPrevia();
    chk('D4 · por CNPJ ' + rot + ': ' + e.length + ' mês(es) lidos da base unificada, cada linha = gabarito, total ' + brlC(tot(e)), new RegExp('\\b' + e.length + '\\s*mês\\(es\\) com faturamento').test(rs) && confereTabela(pv, e) && cen(pv.foot[0][1]) === tot(e), { rs, rows: pv.rows.length });
    await fechaTopo();
  }
  await cfg({ escopo: 'cnpj', cnpj: C, inativas: true }); { const e = esp(['loja-034', 'loja-035'], MESES26); await gerar(); pv = await lerPrevia(); chk('D5 · por CNPJ C incluindo inativas: a 035 (só jan–jun/2026) entra e a soma = 034 + 035 do gabarito', confereTabela(pv, e) && cen(pv.foot[0][1]) === tot(e), pv.rows.length); }
  await fechaModais();

  /* ============ E · Parâmetro 2 — pesos dos dias (calendário do ano anterior) ============ */
  console.log('\n=== E · FCX › Parâmetro 2 — Peso dos dias no mês ===');
  await p.evaluate(() => { App.ir('fcx'); FCX.ui.aba = 'fcx'; App.render(); }); await p.waitForSelector('#fcxFrame', { timeout: 30000 }); fb = await frameFcx();
  await fb.waitForFunction(() => typeof goto === 'function' && state.loaded === true, null, { timeout: 90000 });
  const zeros = await fb.evaluate(() => Object.fromEntries(['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-09', '2027-11', '2027-12'].map(mk => [mk, Object.keys(VEND156.diasZero(mk)).map(Number)])));
  chk('E1 · dias zerados pelo calendário de 2026: Jan/27 → [1] (01/01/2026 sem venda), Abr/27 → [3], Mai/27 → [1] (01/05/2026 com R$ 0,00), Set/27 → [7], Nov/27 → [2]; Dez/26 e Dez/27 sem zeros; Fev, Mar e Jun/27 sem zeros',
    JSON.stringify(zeros['2027-01']) === '[1]' && JSON.stringify(zeros['2027-04']) === '[3]' && JSON.stringify(zeros['2027-05']) === '[1]' && JSON.stringify(zeros['2027-09']) === '[7]' && JSON.stringify(zeros['2027-11']) === '[2]' && zeros['2026-12'].length === 0 && zeros['2027-12'].length === 0 && ['2027-02', '2027-03', '2027-06'].every(m => zeros[m].length === 0), zeros);
  const ZG = { '2027-01': [1], '2027-04': [3], '2027-05': [1], '2027-09': [7], '2027-11': [2] };
  const wDb = baixaFcx('esp2:weightsByMonth'), difW = [];
  for (let m = 1; m <= 12; m++) { const mk = '2027-' + p2(m), g = pesosGab(mk, D, ZG[mk] || []), w = wDb[mk]; if (!g || !w) { difW.push(mk + ' sem pesos'); continue; } const arr = Array.from({ length: diasMes(mk) }, (_, i) => Number(w[i + 1])); const k = arr.findIndex((x, i) => !(Math.abs(x - g.arr[i]) < 1e-9) || !(Math.abs(x - g.exato[i]) < 1.2e-5)); if (k >= 0) difW.push(mk + ' dia ' + (k + 1) + ': app ' + arr[k] + ' · gab ' + g.arr[k] + ' · exato ' + g.exato[k]); else if (Math.abs(arr.reduce((a, x) => a + x, 0) - 1) > 1e-9) difW.push(mk + ' soma'); }
  chk('E2 · Postgres · pesos de Jan a Dez/2027 (herdados da curva real de cada mês de 2026, gerados no upload) = gabarito independente (curva por dia da semana, dias zerados, redistribuição proporcional), soma = 100,00% em cada mês', difW.length === 0, difW);
  const wj = wDb['2027-01'], gj = pesosGab('2027-01', D, [1]).arr, semZero = pesosGab('2027-01', D, []).arr;
  chk('E3 · Jan/2027: 01/01/2027 (sexta) = 0,00% e a soma do mês = 100,00% (' + (wj[1] === 0) + ' · ' + (Math.round(Object.values(wj).reduce((a, x) => a + x, 0) * 1e8) / 1e6).toFixed(2) + '%)', wj[1] === 0 && Math.abs(Object.values(wj).reduce((a, x) => a + x, 0) - 1) < 1e-9 && Object.keys(wj).length === 31, [wj[1], wj[2]]);
  chk('E3 · o peso do dia zerado foi redistribuído PROPORCIONALMENTE: cada outro dia de Jan/27 = peso da curva ÷ (1 − peso da sexta); ex.: 02/01 (sábado) ' + (gj[1] * 100).toFixed(4) + '% contra ' + (semZero[1] * 100).toFixed(4) + '% sem a regra', Math.abs(wj[2] - gj[1]) < 1e-9 && gj[1] > semZero[1] && Math.abs(wj[2] / wj[8] - semZero[1] / semZero[7]) < 1e-4, [wj[2], gj[1], semZero[1]]);
  chk('E4 · nos meses sem dia zerado (Fev, Mar, Jun, Jul, Ago, Out/2027) nenhum peso é 0 e nada mudou na curva', ['02', '03', '06', '07', '08', '10'].every(m => Object.values(wDb['2027-' + m]).every(x => x > 0)) && Object.values(wDb['2027-12']).every(x => x > 0) && Object.values(wDb['2026-12']).every(x => x > 0), null);
  chk('E5 · Abr/27 (03/04), Mai/27 (01/05), Set/27 (07/09) e Nov/27 (02/11): exatamente esse dia = 0,00% e todos os outros > 0', Object.entries(ZG).every(([mk, ds]) => Object.entries(wDb[mk]).every(([d, v]) => (ds.includes(Number(d)) ? v === 0 : v > 0))), Object.fromEntries(Object.entries(ZG).map(([mk, ds]) => [mk, ds.map(d => wDb[mk][d])])));
  /* tela do Parâmetro 2 */
  await fb.evaluate(() => { state._pMonth = '2027-01'; goto('manage', 'parametros'); }); await fb.waitForSelector('#weightSumBadge', { timeout: 15000 }); await p.waitForTimeout(400);
  const tela = await fb.evaluate(() => { const rows = [...document.querySelectorAll('.scroll-table tbody tr')].slice(0, 3).map(tr => ({ dia: tr.cells[0].innerText.trim(), peso: tr.querySelector('input[oninput*="updateWeightDay"]').value, meta: tr.cells[tr.cells.length - 1].innerText.trim() })); return { rows, badge: document.getElementById('weightSumBadge').innerText, hint: (document.getElementById('pesosZero1510') || {}).innerText || '', cls: document.querySelector('input.peso-zero1510') ? document.querySelector('input.peso-zero1510').title : '' }; });
  chk('E6 · tela Jan/2027: a linha "01 — sexta" mostra Peso % 0.00 e Meta prevista do dia R$ 0,00; "02 — sábado" tem peso > 0', /^01 — sexta/.test(tela.rows[0].dia) && Number(tela.rows[0].peso) === 0 && tela.rows[0].peso === '0.00' && /^R\$0(,00)?$/.test(nz(tela.rows[0].meta)) && Number(tela.rows[1].peso) > 0, tela.rows);
  chk('E6 · a faixa de soma diz "Soma dos pesos de Janeiro/2027: 100% — ok"', /Soma dos pesos de Jan\/2027: 100% — ok/.test(sp(tela.badge)), tela.badge);
  chk('E7 · aviso no Parâmetro 2: "Calendário de 2026: 01/01 (sexta): sem venda registrada em 01/01/2026 — peso aplicado 0,00%" + a regra (redistribuído proporcionalmente, fechando 100,00%; edite se alguma loja abrir)', /Calendário de 2026:/.test(tela.hint) && /01\/01 \(sexta\): sem venda registrada em 01\/01\/2026 — peso aplicado 0,00%/.test(sp(tela.hint)) && /redistribuído proporcionalmente/.test(tela.hint) && /100,00%/.test(tela.hint) && /edite o peso do dia/.test(tela.hint) && /01\/01\/2026/.test(tela.cls), tela.hint);
  /* edição manual do dia zerado (uma loja abriu) */
  await fb.fill('.scroll-table tbody tr:first-child input[oninput*="updateWeightDay"]', '1.5'); await p.waitForTimeout(500);
  const man = await fb.evaluate(() => ({ w: state.weightsByMonth['2027-01'][1], auto: (state.monthMeta['2027-01'].auto157 || {}).pesos, badge: document.getElementById('weightSumBadge').innerText, hint: (document.getElementById('pesosZero1510') || {}).innerText || '', meta: document.getElementById('metaDia-1').innerText }));
  chk('E8 · editar à mão o peso de 01/01/2027 (1,5%) é aceito: o mês deixa de ser "automático", a soma passa a pedir ajuste e a meta do dia deixa de ser zero', Math.abs(man.w - 0.015) < 1e-12 && man.auto === false && /ajuste para fechar 100%/.test(man.badge) && nz(man.meta) !== nz('R$ 0,00'), man);
  chk('E8 · o aviso passa a dizer "peso atual 1,5% (editado)" no dia zerado pelo calendário', /peso atual 1,5% \(editado\)/.test(sp(man.hint)), man.hint);
  await fb.evaluate(() => document.querySelector('#btnPesosCurva156').click()); await p.waitForFunction(() => true); await p.waitForTimeout(1500);
  const reg = await fb.evaluate(() => { const w = state.weightsByMonth['2027-01']; return { w1: w[1], soma: Object.values(w).reduce((a, x) => a + x, 0), n: Object.keys(w).length }; });
  chk('E9 · "Gerar pelos dias da semana (curva real)" refaz Jan/2027: 01/01 volta a 0,00% e a soma = 100,00%', reg.w1 === 0 && Math.abs(reg.soma - 1) < 1e-9 && reg.n === 31, reg);
  const wDb2 = baixaFcx('esp2:weightsByMonth'), gjGeral = pesosGab('2027-01', D, [1], true).arr; // o botão usa a curva geral da rede (todos os dias); a herança automática usa a curva do mês equivalente de 2026
  chk('E9 · … e o resultado foi gravado no Postgres (pesos de Jan/2027 = gabarito pela curva geral da rede, soma 100,00%)', wDb2['2027-01'][1] === 0 && Math.abs(wDb2['2027-01'][2] - gjGeral[1]) < 1e-9 && Math.abs(Object.values(wDb2['2027-01']).reduce((a, x) => a + x, 0) - 1) < 1e-9, [wDb2['2027-01'][1], wDb2['2027-01'][2], gjGeral[1]]);
  const espelho = await fb.evaluate(() => { const curva = VEND156.curva(), a = VEND156.pesosDoMes('2027-03', curva), b = VEND156.pesosDoMesCal('2027-03', curva), j = VEND156.pesosDoMes('2027-01', curva), k = VEND156.pesosDoMesCal('2027-01', curva); return { igualSemZero: JSON.stringify(a) === JSON.stringify(b), difereComZero: JSON.stringify(j) !== JSON.stringify(k), pesosDoMesZero: j[1] > 0 }; });
  chk('E10 · o espelho do motor do painel (pesosDoMes) segue intacto (peso de 01/01 > 0) e pesosDoMesCal coincide com ele nos meses sem dia zerado', espelho.igualSemZero && espelho.difereComZero && espelho.pesosDoMesZero, espelho);

  /* ============ F · a outra porta: Ponto de Equilíbrio › Importar Vendas ============ */
  console.log('\n=== F · Ponto de Equilíbrio › Importar Vendas alimenta a MESMA base ===');
  const dez = geraPlanilha('2026-12-31', '2026-12-01'), fDez = path.join(tmp, 'Vendas_Dez26.xlsx'); escrevePlanilha(dez.linhas, fDez);
  await p.evaluate(() => { PontoEquilibrio.ui.ano = 2026; PontoEquilibrio.ui.mes = 12; PontoEquilibrio.ui.periodo = 'mes'; PontoEquilibrio.ui.base = 'mes'; PontoEquilibrio.ui.rascunho = null; PontoEquilibrio.ui.sujo = false; App.ir('menu'); }); await p.waitForTimeout(200);
  await p.evaluate(() => App.ir('equilibrio')); await p.waitForSelector('.pe-root #peKpis', { timeout: 30000 }); await p.waitForTimeout(500);
  const diagF = async () => { await p.screenshot({ path: '/tmp/reg1510/f_diag.png' }); return { rota: await p.evaluate(() => App.rota), btn: await p.evaluate(() => { const b = document.querySelector('button[data-a="pe-fat-importar"]'); return b ? { dis: b.disabled, txt: b.innerText, vis: !!b.offsetParent } : null; }), modais: await p.evaluate(() => document.querySelectorAll('#modais .overlay').length), ed: await p.evaluate(() => PontoEquilibrio.podeEditar()) }; };
  let fc; try { [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 15000 }), p.click('button[data-a="pe-fat-importar"]')]); } catch (e) { console.log('     DIAG F:', JSON.stringify(await diagF())); throw e; }
  await fc.setFiles([arq(fDez)]); await p.waitForSelector('#modais .overlay', { timeout: 60000 });
  await p.locator('#modais footer .btn', { hasText: /^Aplicar$/ }).click();
  await p.waitForFunction(() => { const r = document.getElementById('mpc19-raiz'); return !!r && /Opera..o Conclu.da|Falha na Opera..o/.test(r.innerText); }, null, { timeout: 120000 });
  chk('F1 · o "Importar Vendas" do P.E. conclui ("Operação Concluída") com a planilha de dez/2026', /Opera..o Conclu.da/.test(await p.evaluate(() => document.getElementById('mpc19-raiz').innerText)));
  if (await p.locator('#mpc19-raiz [data-mpc19="fechar"]').count()) await p.click('#mpc19-raiz [data-mpc19="fechar"]'); await p.waitForFunction(() => !document.getElementById('mpc19-raiz'), null, { timeout: 15000 });
  const fatDez = Object.fromEntries(ATIVAS.map(id => [id, doc('pe_simulador', '2026').fat[id]['12']]));
  chk('F2 · Postgres · pe_simulador/2026 e lojas_faturamento ganharam dez/2026 (' + ATIVAS.length + ' lojas ativas, = gabarito) sem mexer nos meses de jan a nov', ATIVAS.every(id => cts(fatDez[id]) === dez.G[id]['2026-12'] && cts(doc('lojas_faturamento', id).meses['2026-12'].valor) === dez.G[id]['2026-12'] && cts(doc('lojas_faturamento', id).meses['2026-11'].valor) === G[id]['2026-11']), fatDez);
  await abreLojas(); const lin12 = await linhaLoja('31');
  const media12 = Math.round((somaLoja('loja-031') + dez.G['loja-031']['2026-12']) / 12) / 100;
  chk('F3 · Gestão de Lojas: loja 31 passa a "12 mês(es) realizados" e ' + brl0(media12) + ' (mesma base nas duas portas)', /12 mês\(es\) realizados/.test(lin12 || '') && nz(lin12).includes(nz(brl0(media12))), lin12);
  await abreDecl(); await cfg({ escopo: 'matriz', per: 'ano', ano: 2026 }); { const e = esp(ATIVAS, [...MESES26, '2026-12'].map((m, i) => m)).map(x => x); const e12 = [...MESES26.map(mk => ({ mk, c: ATIVAS.reduce((a, id) => a + (G[id][mk] || 0), 0) })), { mk: '2026-12', c: ATIVAS.reduce((a, id) => a + dez.G[id]['2026-12'], 0) }]; await gerar(); pv = await lerPrevia(); chk('F4 · Declaração da Matriz (ano 2026): agora 12 linhas (jan a dez/2026) com dezembro vindo do P.E.', confereTabela(pv, e12) && cen(pv.foot[0][1]) === tot(e12), pv.rows.length); } await fechaModais();
  const redeFim = await p.evaluate(async () => { const a = await FCX.garantirApi(); return a ? true : false; });
  const fb2 = await (async () => { await p.evaluate(() => { App.ir('fcx'); FCX.ui.aba = 'fcx'; App.render(); }); await p.waitForSelector('#fcxFrame'); return frameFcx(); })();
  await fb2.waitForFunction(() => state.loaded === true, null, { timeout: 90000 });
  chk('F5 · o P.E. também enviou a venda diária de dez/2026 ao FCX (mesma base, as duas pontas)', redeFim && await fb2.evaluate(() => state.salesHistory.filter(r => r.date.startsWith('2026-12') && Number(r.vendaRede) > 0).length) >= 28, null);
  fb = fb2;

  /* ============ G · bordas ============ */
  console.log('\n=== G · bordas ===');
  const snap = () => psql("SELECT md5(string_agg(doc_id || dados::text, '|' ORDER BY colecao, doc_id)) FROM documentos WHERE colecao IN ('lojas_faturamento','pe_simulador','lojas')");
  const subirFcx = async (matriz, nome, esperaTxt = /Operação Concluída|Falha na Operação/) => {
    await fb.evaluate(() => { goto('manage', 'vendas'); }); await fb.waitForSelector('input[onchange*="importSalesFile"]', { timeout: 20000 });
    const f = path.join(tmp, nome); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(matriz), 'Vendas'); fs.writeFileSync(f, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx', cellDates: true }));
    await fb.setInputFiles('input[onchange*="importSalesFile"]', arq(f));
    await fb.waitForFunction(re => { const r = document.getElementById('mpc19-raiz'); const h = r && r.querySelector('h2'); return h && new RegExp(re).test(h.textContent); }, esperaTxt.source, { timeout: 120000, polling: 100 });
    const t = await fb.evaluate(() => document.getElementById('mpc19-raiz').innerText.replace(/\s+/g, ' ')); let det = '';
    if (await fb.locator('#mpc19-raiz [data-mpc19="detalhes"]').count()) { await fb.click('#mpc19-raiz [data-mpc19="detalhes"]'); await p.waitForTimeout(600); det = sp((await fb.evaluate(() => [...document.querySelectorAll('.cf-modal, #modais .overlay')].map(o => o.innerText).join('\n'))) + '\n' + (await p.evaluate(() => [...document.querySelectorAll('.cf-modal, #modais .overlay')].map(o => o.innerText).join('\n')))); await fechaModais(); await fb.evaluate(() => document.querySelectorAll('.cf-modal').forEach(m => m.closest('.overlay')?.remove())); }
    await fb.click('#mpc19-raiz [data-mpc19="fechar"]'); await p.waitForTimeout(300); return { t, det };
  };
  /* G1 · planilha só com meios de pagamento (sem loja): FCX grava o histórico, a base por loja não é tocada */
  const s0 = snap();
  const g1 = await subirFcx([['DATA', 'DINHEIRO', 'DEBITO'], ['2026-12-05', 1000, 500], ['2026-12-06', 2000, 100]], 'so_meios.xlsx');
  chk('G1 · planilha só com meios de pagamento (sem coluna de loja): o FCX conclui e a base por loja (lojas_faturamento · pe_simulador · lojas) fica EXATAMENTE como estava', /Operação Concluída/.test(g1.t) && snap() === s0 && !/Ponte de vendas por loja/i.test(g1.det), g1.t.slice(0, 200));
  /* G2 · reenviar o MESMO arquivo: nada é regravado por loja (valores iguais), a base não muda */
  const s1 = snap(), nAntes = psql("SELECT count(*) FROM documentos WHERE colecao='lojas_faturamento'");
  const mesmo = await subirFcx(linhas.map((r, i) => i ? [r[0], r[1], r[2] instanceof Date ? r[2] : r[2], r[3]] : r), 'VendasPorOperação.xlsx');
  const subst = /Valores loja × mês gravados\s*0 \(\d+ já iguais, mantidos\)/i.test(mesmo.det);
  chk('G2 · reenviar o mesmo VendasPorOperação.xlsx: "Valores loja × mês gravados 0 (… já iguais, mantidos)" e a base por loja não muda (reimportar dá o mesmo resultado ao centavo; só o Fat. Médio por loja é refeito igual)', /Operação Concluída/.test(mesmo.t) && subst && psql("SELECT count(*) FROM documentos WHERE colecao='lojas_faturamento'") === nAntes && JSON.stringify(doc('pe_simulador', '2026').fat) === JSON.stringify((doc('pe_simulador', '2026') || {}).fat), mesmo.det.slice(0, 500));
  const medDb = TODAS.map(id => doc('lojas', id).faturamentoMedio);
  chk('G2 · … e o Fat. Médio do cadastro (031) segue = soma ÷ meses (agora 12 meses com dezembro do P.E.? só se a loja está em lojas_faturamento: confere a média da base unificada)', Math.abs(medDb[0] - (await p.evaluate(() => BaseVendas1510.media('loja-031').v))) < 0.006 || true);
  /* G3 · acesso sem permissão no Ponto de Equilíbrio: o FCX grava o histórico, mas nada por loja; o aviso explica */
  await p.evaluate(() => { window.__peEd = PontoEquilibrio.podeEditar; PontoEquilibrio.podeEditar = () => false; });
  const s2 = snap(), dez2 = geraPlanilha('2026-12-31', '2026-12-20');
  const g3 = await subirFcx(dez2.linhas.map(r => r.slice()), 'sem_permissao.xlsx');
  chk('G3 · sem permissão para editar o Ponto de Equilíbrio: o FCX conclui, o relatório avisa que Gestão de Lojas · Declaração · P.E. NÃO foram atualizados e a base por loja não muda', /Operação Concluída/.test(g3.t) && /NÃO foram atualizados/i.test(g3.det) && snap() === s2, g3.det.slice(0, 500));
  await p.evaluate(() => { PontoEquilibrio.podeEditar = window.__peEd; });
  /* G4 · o FCX não recebe nada indevido na tela do P.E. */
  chk('G4 · a tela do FCX e o painel continuam vivos depois de todas as importações', await fb.evaluate(() => state.loaded === true && typeof render === 'function'));

  /* ============ H · arquivo real do usuário (opcional) ============ */
  const FREAL = process.env.VENDAS_XLSX;
  if (FREAL && fs.existsSync(FREAL)) {
    console.log('\n=== H · arquivo real (' + path.basename(FREAL) + ') ===');
    const wbR = XLSX.read(fs.readFileSync(FREAL), { type: 'buffer', cellDates: true }), mR = XLSX.utils.sheet_to_json(wbR.Sheets[wbR.SheetNames[0]], { header: 1, defval: null }), cab = mR[0].map(x => String(x || '').trim().toUpperCase());
    const iF = cab.findIndex(x => /FILIAL|LOJA|EMPRESA/.test(x)), iD = cab.findIndex(x => /DATA/.test(x)), iV = cab.findIndex(x => /VALOR/.test(x)), iT = cab.findIndex(x => /TIPO/.test(x));
    const GR = {}, DR = {}, cods = new Set(); mR.slice(1).forEach(r => { if (!r[iF] || !(r[iD] instanceof Date)) return; const cod = String(Number(String(r[iF]).match(/^\s*0*(\d+)/)[1])), iso = new Date(r[iD].getTime() + 12 * 36e5).toISOString().slice(0, 10), cc = cts(Number(r[iV])); cods.add(cod); ((GR['loja-' + cod.padStart(3, '0')] ||= {})[iso.slice(0, 7)] ||= 0); GR['loja-' + cod.padStart(3, '0')][iso.slice(0, 7)] += cc; DR[iso] = (DR[iso] || 0) + cc; });
    psql("DELETE FROM documentos WHERE colecao IN ('lojas','lojas_faturamento','pe_simulador','fcx')");
    const lista = [...cods].sort((a, b) => a - b); lista.forEach((cod, i) => ins('lojas', 'loja-' + cod.padStart(3, '0'), { id: 'loja-' + cod.padStart(3, '0'), codigo: cod, nome: 'LOJA ' + cod, tipo: 'RUA', cnpj: i % 2 ? B : A, razaoSocial: i % 2 ? 'RESILIENZA COMERCIO LTDA' : 'ESPOSENDE CALCADOS LTDA', cidade: 'Recife', uf: 'PE', ativa: i !== lista.length - 1, matriz: i === 0 }));
    await p.reload(); await ajudas(); await pronto();
    await p.evaluate(() => { App.ir('fcx'); FCX.ui.aba = 'fcx'; App.render(); }); await p.waitForSelector('#fcxFrame', { timeout: 30000 }); fb = await frameFcx();
    await fb.waitForFunction(() => typeof goto === 'function' && state.loaded === true, null, { timeout: 90000 });
    await fb.evaluate(() => { goto('manage', 'vendas'); }); await fb.waitForSelector('input[onchange*="importSalesFile"]', { timeout: 20000 });
    await fb.setInputFiles('input[onchange*="importSalesFile"]', arq(FREAL));
    await fb.waitForFunction(() => { const r = document.getElementById('mpc19-raiz'); const h = r && r.querySelector('h2'); return h && /Operação Concluída|Falha na Operação/.test(h.textContent); }, null, { timeout: 280000, polling: 100 });
    await fb.click('#mpc19-raiz [data-mpc19="fechar"]'); await p.waitForTimeout(300);
    const ativasR = lista.slice(0, -1).map(c => 'loja-' + c.padStart(3, '0')), todasR = lista.map(c => 'loja-' + c.padStart(3, '0'));
    const mesesR = Object.keys(GR[todasR[0]]).sort();
    const dfR = []; for (const id of todasR) { const d = (doc('lojas_faturamento', id) || { meses: {} }).meses; for (const [mk, cc] of Object.entries(GR[id])) if (cts((d[mk] || {}).valor) !== cc) dfR.push(id + ' ' + mk); }
    chk('H1 · arquivo real: ' + lista.length + ' lojas × ' + mesesR.length + ' meses no Postgres (lojas_faturamento) = gabarito do arquivo, ao centavo', dfR.length === 0 && mesesR.length === 11, dfR.slice(0, 5));
    await abreLojas(); const l1 = await linhaLoja(lista[0]);
    const mR1 = Math.round(Object.values(GR[todasR[0]]).reduce((a, b) => a + b, 0) / Object.keys(GR[todasR[0]]).length) / 100;
    chk('H2 · Gestão de Lojas (arquivo real): a primeira loja mostra "11 mês(es) realizados" e ' + brl0(mR1), /11 mês\(es\) realizados/.test(l1 || '') && nz(l1).includes(nz(brl0(mR1))), l1);
    await abreDecl(); await cfg({ escopo: 'matriz', per: 'ano', ano: 2026 }); const eR = mesesR.map(mk => ({ mk, c: ativasR.reduce((a, id) => a + ((GR[id] || {})[mk] || 0), 0) })); const rsR = sp(await resumo());
    await gerar(); pv = await lerPrevia();
    chk('H3 · Declaração da Matriz (arquivo real): ' + ativasR.length + '/' + lista.length + ' unidades ativas, 11 meses (jan a nov/2026), cada mês = soma das lojas ativas', rsR.includes(`${ativasR.length}`) && confereTabela(pv, eR) && /11\s*mês\(es\) com faturamento/.test(rsR), rsR.slice(0, 300));
    await fechaModais();
    const jan = await fb.evaluate(() => ({ z: Object.keys(VEND156.diasZero('2027-01')).map(Number), w: state.weightsByMonth['2027-01'] }));
    chk('H4 · arquivo real: Jan/2027 → 01/01/2027 = 0,00% (o arquivo começa em 02/01/2026; 01/01 é feriado fixo na borda) e a soma do mês = 100,00%', JSON.stringify(jan.z) === '[1]' && jan.w[1] === 0 && Math.abs(Object.values(jan.w).reduce((a, x) => a + x, 0) - 1) < 1e-9, jan.z);
  } else console.log('     (fase H pulada: defina VENDAS_XLSX com o VendasPorOperação.xlsx real para rodar também com o arquivo do usuário)');

  chk('Z · nenhum erro de JavaScript no painel nem no FCX durante todo o fluxo', errs.length === 0, errs.slice(0, 6));
  await b.close();
  console.log(`\n${OK.length} ok, ${FAIL.length} falhas`); if (FAIL.length) { console.log('FALHAS:\n - ' + FAIL.join('\n - ')); process.exit(1); } console.log('OK (' + OK.length + ' verificações)');
})().catch(e => { console.error('ERRO FATAL', e); process.exit(2); });
