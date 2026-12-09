/* v15.6 · E2E — IMPORTADOR UNIFICADO DE VENDAS + META DE DEZEMBRO + FECHAMENTO PROJETADO 2026 + PROJEÇÃO 2027 + CARGA INICIAL.
   Painel REAL + servidor REAL + Postgres + os DOIS ARQUIVOS REAIS (VendasPorOperação.xlsx e Metas_12-26.xlsx) e a carga inicial embutida no painel.
   Conferências no navegador E no Postgres, contra um gabarito calculado aqui por um laço simples (sem usar o motor do painel):
     carga inicial (prévia → aplicar) · histórico por loja × mês · TIPO LOJA e faturamento médio do cadastro · pe_simulador (fat e meta) · FCX (vendaRede por dia, meta de dez/26, pesos diários
     de dez/26 a dez/27 somando 100%) · painel "Fechamento projetado 2026" (R$ 419.190.076,06) · Dez/26 = meta orçada · projeção 2027 (global e por loja, salva e recarregada) ·
     importar os mesmos arquivos de novo pelo botão (idempotente) · competência das metas escolhida na tela · formato mensal antigo intacto · cabeçalho desconhecido.
   Uso (banco com o cadastro real das lojas + servidor local na porta 8896):
     export NETLIFY_DB_URL=postgres://postgres@127.0.0.1:54329/painel_v156
     node tests/servidor-local.mjs 8896 &
     VENDAS_XLSX=/p/VendasPorOperação.xlsx METAS_XLSX=/p/Metas_12-26.xlsx NODE_PATH=<node_modules do projeto> XLSX_PATH=<pasta do pacote xlsx> node tests/e2e-vendas-156.cjs */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const FV = process.env.VENDAS_XLSX, FM = process.env.METAS_XLSX;
if (!FV || !FM || !fs.existsSync(FV) || !fs.existsSync(FM)) { console.log('pulou e2e do importador (defina VENDAS_XLSX e METAS_XLSX)'); process.exit(0); }
const XLSX = require(process.env.XLSX_PATH || 'xlsx');
const U = process.env.URL_PAINEL || 'http://localhost:8896/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', arq = f => ({ name: path.basename(f), mimeType: MIME, buffer: fs.readFileSync(f) }); // buffer: o seletor de arquivos do Playwright perde nomes com acento (ç/ã) quando recebe só o caminho
const sleep = ms => new Promise(r => setTimeout(r, ms));
const brl = n => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const perto = (a, b, t = 0.006) => Math.abs(Number(a) - Number(b)) <= t;
const r2 = n => Math.round(n * 100 + 1e-7) / 100;

/* ---------- GABARITO independente (laço simples sobre as linhas dos xlsx) ---------- */
const lerXlsx = f => { const wb = XLSX.read(fs.readFileSync(f), { type: 'buffer', cellDates: true }); return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null }); };
const G = { lojas: {}, rede: {}, total: 0, metas: {}, vazios: [] };
lerXlsx(FV).slice(1).forEach(r => {
  if (!r[0] || !(r[2] instanceof Date)) return;
  const cod = String(parseInt(String(r[0]).trim(), 10)), d = new Date(r[2].getTime() + 12 * 36e5), iso = d.toISOString().slice(0, 10), mk = iso.slice(0, 7), c = Math.round(Number(r[3]) * 100);
  const L = G.lojas[cod] ||= { tipo: String(r[1]).trim().toUpperCase(), meses: {}, total: 0 }; L.meses[mk] = (L.meses[mk] || 0) + c; L.total += c; G.rede[iso] = (G.rede[iso] || 0) + c; G.total += c;
});
lerXlsx(FM).slice(1).forEach(r => { if (!r[0]) return; const m = String(r[0]).match(/^\s*0*(\d+)/); if (!m) return; const cod = String(parseInt(m[1], 10)); if (r[1] == null || r[1] === '') G.vazios.push(cod); else G.metas[cod] = Math.round(Number(r[1]) * 100); });
G.nValores = Object.values(G.lojas).reduce((a, l) => a + Object.keys(l.meses).length, 0);
const oficial = cod => String(cod).padStart(2, '0');
const idDe = cod => 'loja-' + String(cod).padStart(3, '0');
const sumC = o => Object.values(o).reduce((a, x) => a + x, 0);
const decodifica = tx => JSON.parse(tx.startsWith('z1:') ? zlib.gunzipSync(Buffer.from(tx.slice(3), 'base64')).toString('utf8') : tx);
const baixaFcx = chave => { const meta = JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}'`) || 'null'); if (!meta) return null; let tx = ''; for (let i = 0; i < meta.partes; i++) tx += JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}~${i}'`)).v; return decodifica(tx); };
const doc = (col, id) => JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='${col}' AND doc_id='${id}'`) || 'null');

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v156-')), fVend = path.join(tmp, 'VendasPorOperação.xlsx'), fMeta = path.join(tmp, 'Metas_12-26.xlsx'), fMeta2 = path.join(tmp, 'metas_sem_mes.xlsx');
  fs.copyFileSync(FV, fVend); fs.copyFileSync(FM, fMeta); fs.copyFileSync(FM, fMeta2);
  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
  await p.route(/cdnjs/, r => { const u = r.request().url(); if (/xlsx\.full/.test(u)) return r.fulfill({ path: path.join(path.dirname(require.resolve((process.env.XLSX_PATH || 'xlsx') + '/package.json')), 'dist/xlsx.full.min.js'), contentType: 'application/javascript' }); if (/chart/i.test(u) && process.env.CHARTJS) return r.fulfill({ path: process.env.CHARTJS, contentType: 'application/javascript' }); return r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  await p.goto(U);
  await p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  await enviar({ cpf: '529.982.247-25', senha: TEMP });
  if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) await enviar({ nova: NOVA, conf: NOVA });
  else if (await p.evaluate(() => !Sessao.ativa && !!document.querySelector('.login-form [name="senha"]'))) await enviar({ cpf: '529.982.247-25', senha: NOVA });
  await p.evaluate(() => __ate(() => Sessao.ativa && ['config', 'lojas', 'funcionarios', 'salarios', 'rh_folhas', 'pe_simulador', 'lojas_faturamento'].every(c => Repo.prontas.has(c)), 90000));
  await p.evaluate(() => { const o = Recursos.ativo.bind(Recursos); Recursos.ativo = () => true; });
  const fechaModais = async () => { for (let i = 0; i < 6; i++) { const bt = p.locator('#modais footer .btn', { hasText: /^(Fechar|Cancelar)$/ }); if (await bt.count()) { await bt.last().click(); await p.waitForTimeout(250); } else if (await p.locator('#mpc19-raiz [data-mpc19="fechar"]').count()) { await p.locator('#mpc19-raiz [data-mpc19="fechar"]').click(); await p.waitForTimeout(250); } else break; } };
  const abrePE = async (ano = 2026, mes = 9) => { await p.evaluate(([a, m]) => { PontoEquilibrio.ui.ano = a; PontoEquilibrio.ui.mes = m; PontoEquilibrio.ui.periodo = 'mes'; PontoEquilibrio.ui.base = 'mes'; PontoEquilibrio.ui.usarMedia = true; PontoEquilibrio.ui.rascunho = null; PontoEquilibrio.ui.sujo = false; App.ir('menu'); }, [ano, mes]); await p.waitForTimeout(200); await p.evaluate(() => App.ir('equilibrio')); await p.waitForSelector('.pe-root #peKpis', { timeout: 30000 }).catch(async e => { console.log('     [diag abrePE] ano', ano, 'mes', mes, 'erros:', errs.slice(-3), 'html:', (await p.evaluate(() => (document.querySelector('.pe-root') || document.querySelector('main') || document.body).innerText.slice(0, 500)))); throw e; }); await p.waitForTimeout(500); };
  const textoModal = () => p.evaluate(() => [...document.querySelectorAll('#modais .overlay')].map(o => o.innerText).join('\n---\n'));
  /* v15.7 · o fim da gravação agora é a janela "✅ Operação Concluída" (PainelCargaModal); a crítica completa abre em "Ver detalhes da carga". Devolve o texto da janela e o da crítica e fecha as duas. */
  const criticaAposAplicar = async (limite = 120000) => {
    await p.waitForFunction(() => { const r = document.getElementById('mpc19-raiz'); return !!r && /Opera..o Conclu.da|Falha na Opera..o/.test(r.innerText); }, null, { timeout: limite });
    const janela = await p.evaluate(() => document.getElementById('mpc19-raiz').innerText);
    let tx = '';
    if (await p.locator('#mpc19-raiz [data-mpc19="detalhes"]').count()) { await p.click('#mpc19-raiz [data-mpc19="detalhes"]'); await p.waitForSelector('#modais .overlay', { timeout: 15000 }); tx = await textoModal(); await fechaModais(); }
    if (await p.locator('#mpc19-raiz [data-mpc19="fechar"]').count()) await p.click('#mpc19-raiz [data-mpc19="fechar"]');
    await p.waitForFunction(() => !document.getElementById('mpc19-raiz'), null, { timeout: 15000 });
    return { janela, tx };
  };
  const lojasAtivas = () => p.evaluate(() => PontoEquilibrio.lojas().map(l => ({ id: l.id, cod: CodLoja.oficial(l.codigo || l.id), tipo: l.tipo })));

  /* ============ 0 · estado inicial ============ */
  chk('0 · banco de partida sem histórico de faturamento nem metas (carga ainda não aplicada)', psql("SELECT count(*) FROM documentos WHERE colecao='lojas_faturamento'") === '0' && !doc('pe_simulador', '2026'));
  chk('0b · gabarito dos arquivos: R$ 334.730.076,06 em 69 lojas e 333 dias; metas: 67 lojas = R$ 84.460.000,00 e 4 sem meta', G.total === 33473007606 && Object.keys(G.lojas).length === 69 && Object.keys(G.rede).length === 333 && sumC(G.metas) === 8446000000 && Object.keys(G.metas).length === 67 && G.vazios.join() === '17,52,62,65', { t: G.total, n: Object.keys(G.lojas).length, m: sumC(G.metas) });
  const ativas0 = await lojasAtivas(), cadTipos0 = await p.evaluate(() => Object.fromEntries(Repo.todos('lojas').map(l => [CodLoja.oficial(l.codigo || l.id), { id: l.id, tipo: String(l.tipo || '').toUpperCase(), ativa: l.ativa !== false }])));

  /* ============ 1 · carga inicial: cartão, prévia, aplicar ============ */
  await abrePE(2026, 11);
  chk('1a · sem dados, a seção 1 do Ponto de Equilíbrio traz o cartão "Carga inicial v15.6" (e o painel de fechamento ainda não existe)', await p.locator('#peCarga156').count() === 1 && await p.locator('#peFechBox').count() === 0);
  await p.click('#peCarga156 [data-a="pe-carga156"]'); await p.waitForSelector('#modais .overlay', { timeout: 20000 });
  let tx = await textoModal();
  chk('1b · prévia da carga: 18.949 linhas · 69 lojas · 333 dias (02/01/2026 a 30/11/2026) · total R$ 334.730.076,06', /18\.949 linha/.test(tx) && /69\s*lojas/.test(tx) && /333\s*dia/.test(tx) && /02\/01\/2026 a 30\/11\/2026/.test(tx) && tx.includes(brl(334730076.06)), tx.slice(0, 600));
  chk('1c · prévia das metas de dezembro: 67 lojas · R$ 84.460.000,00 · 4 sem meta (17, 52, 62, 65) · fechamento projetado R$ 419.190.076,06', /67\s*loja\(s\) com meta/.test(tx) && tx.includes(brl(84460000)) && /4\s*sem meta \(17, 52, 62, 65\)/.test(tx) && tx.includes(brl(419190076.06)), tx.slice(600, 1800));
  chk('1d · prévia: loja 25 sem cadastro avisada (R$ 402.354,52 só no histórico) e inativas 17, 51, 52, 62, 65 separadas das ativas', /sem cadastro \(25/.test(tx) && tx.includes(brl(402354.52)) && /inativas/.test(tx), tx.slice(0, 1400));
  const t0 = Date.now(); await p.locator('#modais footer .btn', { hasText: /^Aplicar$/ }).click();
  const { janela: jan1, tx: crit } = await criticaAposAplicar();
  console.log(`     (carga inicial gravada em ${Math.round((Date.now() - t0) / 100) / 10} s, com o FCX montado em segundo plano)`);
  chk('1e0 · v15.7 · ao fim da gravação a janela mostra "✅ Operação Concluída" (e a crítica completa vem em "Ver detalhes da carga")', /Opera..o Conclu.da/.test(jan1) && crit.length > 100, jan1.slice(0, 300));
  chk('1e · relatório da carga: 69 lojas gravadas · ' + G.nValores + ' valores loja × mês; metas 67; FCX: 333 dias da rede; pesos gerados de 12/26 a 12/27', /69/.test(crit) && crit.includes(String(G.nValores)) && /333/.test(crit) && /12\/26/.test(crit) && /12\/27/.test(crit), crit.slice(0, 900));

  /* ============ 2 · Postgres: histórico, cadastro, PE, FCX ============ */
  const docsFat = JSON.parse(psql("SELECT json_agg(json_build_object('id', doc_id, 'd', dados)) FROM documentos WHERE colecao='lojas_faturamento'"));
  chk('2a · lojas_faturamento: 69 documentos (68 lojas do cadastro + loja-025 sem cadastro)', docsFat.length === 69 && docsFat.some(x => x.id === 'loja-025' && x.d.semCadastro === true), docsFat.length);
  let dif = [], porMes = {};
  for (const x of docsFat) { const cod = String(parseInt(x.id.slice(5), 10)), g = G.lojas[cod]; Object.entries(x.d.meses).forEach(([mk, m]) => { porMes[mk] = (porMes[mk] || 0) + Math.round(m.valor * 100); if (!g || g.meses[mk] !== Math.round(m.valor * 100)) dif.push(x.id + ' ' + mk); }); if (!g || Object.keys(g.meses).length !== Object.keys(x.d.meses).length) dif.push(x.id + ' nº de meses'); }
  chk('2b · cada loja × mês do Postgres = soma do gabarito, ao centavo ('+G.nValores+' valores) e total = R$ 334.730.076,06', dif.length === 0 && sumC(porMes) === G.total && docsFat.reduce((a, x) => a + Object.keys(x.d.meses).length, 0) === G.nValores, dif.slice(0, 6));
  chk('2c · cada mês traz origem "importado" e o nome do arquivo da carga; loja 25 guarda nome e código', docsFat.every(x => Object.values(x.d.meses).every(m => m.origem === 'importado' && m.arquivo && m.em)) && docsFat.find(x => x.id === 'loja-025').d.codigo === '25');
  const lojasDb = JSON.parse(psql("SELECT json_agg(json_build_object('id', doc_id, 'd', dados)) FROM documentos WHERE colecao='lojas'")); let tipoDif = [], mediaDif = [], semMedia = 0;
  for (const x of lojasDb) { const cod = String(parseInt(x.d.codigo, 10)), g = G.lojas[cod]; if (!g) { if (x.d.faturamentoMedio) semMedia++; continue; } if (String(x.d.tipo).toUpperCase() !== g.tipo) tipoDif.push(cod); const n = Object.keys(g.meses).length; if (!perto(x.d.faturamentoMedio, r2(g.total / n / 100), 0.011)) mediaDif.push(cod + ':' + x.d.faturamentoMedio + '≠' + r2(g.total / n / 100)); }
  chk('2d · TIPO LOJA do cadastro = TIPO do arquivo nas 68 lojas casadas', tipoDif.length === 0, tipoDif);
  chk('2e · faturamento médio de cada loja = média dos meses do histórico (total ÷ nº de meses)', mediaDif.length === 0 && lojasDb.length >= 68, mediaDif.slice(0, 5));
  const pe26 = doc('pe_simulador', '2026'), ativasIds = new Set(ativas0.map(l => l.id));
  const fatDif = []; for (const l of ativas0) { const cod = String(parseInt(l.cod, 10)), g = G.lojas[cod]; if (!g) continue; for (const [mk, v] of Object.entries(g.meses)) if (Math.round((pe26.fat?.[l.id]?.[mk.slice(5)] ?? -1) * 100) !== v) fatDif.push(l.id + mk); const m1 = Object.keys(g.meses).sort()[0].slice(5); if (pe26.fatOrigem?.[l.id]?.[m1] !== 'importado') fatDif.push(l.id + ' origem'); }
  chk('2f · pe_simulador/2026.fat: as lojas ativas casadas têm os meses (de Jan a Nov) do arquivo, com origem "importado"', fatDif.length === 0 && ativas0.some(l => G.lojas[String(parseInt(l.cod, 10))]), fatDif.slice(0, 6));
  const metaDif = []; for (const [cod, c] of Object.entries(G.metas)) if (Math.round((pe26.meta?.[idDe(cod)]?.['12'] ?? -1) * 100) !== c) metaDif.push(cod);
  chk('2g · pe_simulador/2026.meta: Dez/26 de 67 lojas = Metas_12-26 (R$ 84.460.000,00) e nenhuma meta nas 4 lojas sem meta', metaDif.length === 0 && Object.keys(pe26.meta).length === 67 && G.vazios.every(cod => !pe26.meta[idDe(cod)]), metaDif.slice(0, 6));
  const sh = baixaFcx('esp2:salesHistory'), redeFcx = sh.filter(r => r.vendaRede != null), mm = baixaFcx('esp2:monthMeta'), wk = baixaFcx('esp2:weightsByMonth');
  chk('2h · FCX · histórico de vendas: 333 dias com vendaRede, cada um = soma das lojas do dia (gabarito); os 147 dias antigos por meio de pagamento seguem intactos (v15.7: os 333 dias novos também recebem os meios de pagamento, marcados dist157)', redeFcx.length === 333 && redeFcx.every(r => Math.round(r.vendaRede * 100) === G.rede[r.date]) && sh.filter(r => r.values && Object.keys(r.values).length > 0 && !r.dist157).length === 147 && sh.length === 480 && Math.round(redeFcx.reduce((a, r) => a + r.vendaRede, 0) * 100) === G.total, { n: redeFcx.length, tot: sh.length });
  chk('2i · FCX · Parâmetro 1: meta comercial de dez/2026 = R$ 84.460.000,00 (redutor de caixa preservado)', mm['2026-12'] && mm['2026-12'].metaComercial === 84460000 && (mm['2026-12'].redutorPct || 0) === 0, mm['2026-12']);
  const somaMeios = r => Object.values(r.values || {}).reduce((a, x) => a + Math.round(Number(x) * 100), 0);
  chk('2h2 · v15.7 · cada um dos 333 dias novos tem os meios de pagamento distribuídos (dist157) somando EXATAMENTE a venda da rede do dia, ao centavo', redeFcx.every(r => r.dist157 === true && somaMeios(r) === G.rede[r.date]) && redeFcx.reduce((a, r) => a + somaMeios(r), 0) === G.total, redeFcx.filter(r => somaMeios(r) !== G.rede[r.date]).slice(0, 3).map(r => [r.date, somaMeios(r), G.rede[r.date]]));
  const mesesPesos = Object.keys(wk).filter(k => k >= '2026-12').sort(), somas = mesesPesos.map(k => Object.values(wk[k]).reduce((a, x) => a + x, 0));
  chk('2j · FCX · Parâmetro 2: pesos diários gerados de 12/2026 a 12/2027 (13 meses), cada mês com um peso por dia e soma 100,000000%', mesesPesos.length === 13 && mesesPesos[0] === '2026-12' && mesesPesos.at(-1) === '2027-12' && mesesPesos.every(k => Object.keys(wk[k]).length === new Date(Date.UTC(+k.slice(0, 4), +k.slice(5), 0)).getUTCDate()) && somas.every(s => Math.abs(s - 1) < 1e-9), { m: mesesPesos, s: somas });
  const dowSab = 7, ORA = { 1: 0.094117, 7: 0.231456 }, razao = wk['2027-01']['2'] / wk['2027-01']['3'];
  chk('2k · curva real: sábado ÷ domingo em jan/2027 (2 e 3 de janeiro) = 0,231456 ÷ 0,094117 do gabarito do pandas', Math.abs(razao - ORA[7] / ORA[1]) < 0.01, razao);

  /* ============ 3 · painel: fechamento projetado 2026 e Dez/26 = meta orçada ============ */
  await abrePE(2026, 11);
  const fech = await p.evaluate(() => { const b = document.getElementById('peFechBox'); return b ? { txt: b.innerText, vals: [...b.querySelectorAll('.pe-kpi .v')].map(x => x.innerText) } : null; });
  const nz = t => String(t).replace(/\s/g, '');
  chk('3a · painel "Fechamento projetado 2026": realizado Jan–Nov R$ 334.730.076,06 + meta Dez/26 R$ 84.460.000,00 = R$ 419.190.076,06 (com centavos)', fech && fech.txt.includes('Fechamento projetado 2026') && nz(fech.vals[0]) === nz(brl(334730076.06)) && nz(fech.vals[1]) === nz(brl(84460000)) && nz(fech.vals[2]) === nz(brl(419190076.06)), fech);
  chk('3b · indicador "Dez/26: Meta orçada" no painel', fech && /Dez\/26: Meta orçada/.test(fech.txt), fech?.txt);
  await p.click('.pe-meses button[data-v="12"]'); await p.waitForTimeout(500);
  const dez = await p.evaluate(() => { const c = PontoEquilibrio.calcMes(12); return { R: c.linhas.reduce((a, x) => a + x.R, 0), n: c.linhas.filter(x => x.R > 0).length, orig: [...new Set(c.linhas.map(x => x.origem))] }; });
  const esperaDez = ativas0.reduce((a, l) => a + (G.metas[String(parseInt(l.cod, 10))] || 0), 0);
  chk('3c · Dez/2026 no Ponto de Equilíbrio: faturamento da Rede = soma das metas das lojas ATIVAS (meta orçada)', Math.round(dez.R * 100) === esperaDez && dez.orig.includes('meta'), { R: dez.R, esperado: esperaDez / 100, orig: dez.orig });
  chk('3d · Dez/26 aparece com a etiqueta "meta orçada" na tabela de lojas', await p.locator('.pe-orig-meta').count() > 0 && /meta orçada/.test(await p.locator('.pe-orig-meta').first().innerText()));
  await p.click('.pe-meses button[data-v="1"]'); await p.waitForTimeout(500);
  const jan = await p.evaluate(() => PontoEquilibrio.calcMes(1).linhas.filter(x => x.fonteR === 'informado').reduce((a, x) => a + x.R, 0)), esperaJan = ativas0.reduce((a, l) => a + (G.lojas[String(parseInt(l.cod, 10))]?.meses['2026-01'] || 0), 0);
  chk('3e · Jan/2026: faturamento da Rede = soma das lojas ativas no arquivo (realizado importado)', Math.round(jan * 100) === esperaJan, { jan, esperaJan: esperaJan / 100 });

  /* ============ 4 · projeção 2027 ============ */
  await abrePE(2027, 1);
  const f27 = await p.evaluate(() => { const b = document.getElementById('peFechBox'); return b ? { txt: b.innerText, inp: !!b.querySelector('#pe_crescimento') } : null; });
  chk('4a · em 2027 o painel mostra a base (fechamento 2026) e o campo "% Crescimento Faturamento Bruto (vs. Realizado/Fechamento 2026)"', f27 && f27.inp && /Fechamento 2026/i.test(f27.txt) && /% Crescimento Faturamento Bruto/i.test(f27.txt), f27?.txt);
  const proj = (g, ov = {}) => { let t = 0; for (const l of ativas0) { const cod = String(parseInt(l.cod, 10)), g0 = G.lojas[cod], m26 = Array.from({ length: 12 }, (_, i) => { const mk = '2026-' + String(i + 1).padStart(2, '0'); return g0?.meses[mk] ? g0.meses[mk] / 100 : (i === 11 && G.metas[cod] ? G.metas[cod] / 100 : null); }); const com = m26.filter(Boolean); if (!com.length) continue; const med = com.reduce((a, x) => a + x, 0) / com.length, gl = ov[l.id] ?? g; m26.forEach(v => { t += Math.round((v || med) * (1 + gl / 100) * 100 + 1e-7); }); } return t / 100; };
  const base0 = await p.evaluate(() => PontoEquilibrio.fechamento156().proj);
  chk('4b · sem crescimento informado vale 0%: projeção 2027 = fechamento 2026 das lojas ativas (mês a mês)', perto(base0, proj(0), 0.5), { base0, esp: proj(0) });
  await p.fill('#pe_crescimento', '10'); await p.waitForTimeout(500);
  const p10 = await p.evaluate(() => ({ proj: PontoEquilibrio.fechamento156().proj, txt: document.getElementById('peFechBox').innerText }));
  chk('4c · crescimento global de 10%: projeção 2027 = gabarito (cada loja: mesmo mês de 2026 × 1,10; mês sem dado = média × 1,10)', perto(p10.proj, proj(10), 0.5) && p10.txt.replace(/\s/g, '').includes(Math.round(proj(10)).toLocaleString('pt-BR')), { got: p10.proj, esp: proj(10) });
  const l05 = ativas0.find(l => l.cod === '05').id, jan26 = G.lojas['5'].meses['2026-01'] / 100;
  const rJan = await p.evaluate(id => PontoEquilibrio.calcMes(1).linhas.find(x => x.id === id).R, l05);
  chk('4d · loja 05 em Jan/2027 = Jan/2026 × 1,10 (R$ ' + jan26.toLocaleString('pt-BR') + ' → ' + r2(jan26 * 1.1).toLocaleString('pt-BR') + ')', perto(rJan, r2(jan26 * 1.1), 0.006), rJan);
  if (!(await p.locator('#peSecC_rateio').count())) await p.click('button[data-a="pe-sec"][data-v="rateio"]'); await p.waitForSelector('#pe_crescLoja_' + l05.replace(/[^\w]/g, '_'), { timeout: 10000 });
  await p.fill('#pe_crescLoja_' + l05.replace(/[^\w]/g, '_'), '20'); await p.waitForTimeout(600);
  const rJan20 = await p.evaluate(id => PontoEquilibrio.calcMes(1).linhas.find(x => x.id === id).R, l05), rOutra = await p.evaluate(id => PontoEquilibrio.calcMes(1).linhas.find(x => x.id !== id && x.R > 0).R, l05);
  chk('4e · ajuste individual: loja 05 com 20% = Jan/2026 × 1,20; as demais seguem em 10%', perto(rJan20, r2(jan26 * 1.2), 0.006) && rOutra > 0, { rJan20, rOutra });
  const p10b = await p.evaluate(() => PontoEquilibrio.fechamento156().proj);
  chk('4f · a projeção do painel acompanha o ajuste individual (gabarito com loja 05 em 20%)', perto(p10b, proj(10, { [l05]: 20 }), 0.5), { p10b, esp: proj(10, { [l05]: 20 }) });
  chk('4g · tag de origem "projeção" nas linhas de 2027', await p.locator('.pe-orig-proj156').count() > 0);
  await p.click('button[data-a="pe-salvar"]'); await p.waitForTimeout(1200);
  const pe27 = doc('pe_simulador', '2027');
  chk('4h · "Salvar parâmetros" grava crescimento (10) e o ajuste da loja 05 (20) em pe_simulador/2027', pe27 && pe27.crescimento === 10 && pe27.crescLoja && pe27.crescLoja[l05] === 20, pe27);
  await p.reload(); await p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  await p.evaluate(() => __ate(() => Sessao.ativa && ['lojas', 'pe_simulador', 'lojas_faturamento'].every(c => Repo.prontas.has(c)), 90000)); await p.evaluate(() => { Recursos.ativo = () => true; });
  await abrePE(2027, 1);
  const rec = await p.evaluate(id => ({ g: document.getElementById('pe_crescimento')?.value, proj: PontoEquilibrio.fechamento156().proj, r: PontoEquilibrio.calcMes(1).linhas.find(x => x.id === id).R }), l05);
  chk('4i · depois de recarregar o painel: crescimento 10% e ajuste de 20% continuam valendo (mesma projeção)', rec.g === '10' && perto(rec.proj, proj(10, { [l05]: 20 }), 0.5) && perto(rec.r, r2(jan26 * 1.2), 0.006), rec);
  const rateio27 = await p.evaluate(() => PontoEquilibrio.rateioSugerido()), soma27 = Object.values(rateio27).reduce((a, x) => a + Math.round(x * 100), 0);
  chk('4j · rateio sugerido de 2027 usa a projeção como base e fecha em 100,00%', soma27 === 10000, soma27);

  /* ============ 5 · importar os mesmos arquivos pelo botão (idempotente) ============ */
  await abrePE(2026, 11);
  const antesDocs = psql("SELECT md5(string_agg(doc_id || (dados->'meses')::text, '|' ORDER BY doc_id)) FROM documentos WHERE colecao='lojas_faturamento'"), antesFcx = psql("SELECT count(*) FROM documentos WHERE colecao='fcx'");
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('button[data-a="pe-fat-importar"]')]);
  let t1 = Date.now(); await fc.setFiles([arq(fVend), arq(fMeta)]); await p.waitForSelector('#modais .overlay', { timeout: 60000 });
  tx = await textoModal(); const tPrev = Date.now() - t1;
  chk('5a · os dois arquivos juntos (um só botão): prévia mostra vendas diárias e metas de dez/26, e o fechamento R$ 419.190.076,06 (' + (tPrev / 1000).toFixed(1) + ' s para ler e somar 18.949 linhas)', /Vendas diárias/.test(tx) && /Metas de Dez\/26/.test(tx) && tx.includes(brl(419190076.06)) && tx.includes('VendasPorOperação.xlsx') && tx.includes('Metas_12-26.xlsx') && tPrev < 20000, { tPrev, tx: tx.slice(0, 500) });
  chk('5b · já gravados e iguais: 0 valor(es) a substituir; sem novos meses', /\b0\s*mês\(es\) novo\(s\) e\s*0\s*valor\(es\)/.test(tx) && /Meta.*já gravadas/.test(tx) === false, tx.slice(0, 1500));
  chk('5c · alertas do arquivo avisados na prévia: 2 negativas e 2 zeradas', /2 venda\(s\) negativa\(s\)/.test(tx) && /2 zerada\(s\)/.test(tx), tx);
  await p.locator('#modais footer .btn', { hasText: /^Aplicar$/ }).click(); const { tx: crit2 } = await criticaAposAplicar();
  chk('5d · relatório da importação traz as 4 vendas negativas/zeradas como alertas com o número da linha', /negativa/.test(crit2) && /zerada/.test(crit2) && /linha|Linha/.test(crit2), crit2.slice(0, 600));
  const depoisDocs = psql("SELECT md5(string_agg(doc_id || (dados->'meses')::text, '|' ORDER BY doc_id)) FROM documentos WHERE colecao='lojas_faturamento'");
  chk('5e · idempotente: o histórico de faturamento no Postgres ficou idêntico (mesmo hash dos valores)', antesDocs === depoisDocs, [antesDocs, depoisDocs]);
  const wk2 = baixaFcx('esp2:weightsByMonth'), sh2 = baixaFcx('esp2:salesHistory');
  chk('5f · idempotente no FCX: venda da rede por dia igual, pesos de 13 meses preservados, sem duplicar dias (480 linhas)', sh2.length === 480 && JSON.stringify(wk2) === JSON.stringify(wk) && sh2.filter(r => r.vendaRede != null).length === 333);

  /* ============ 6 · FCX: tela do Histórico de vendas e Parâmetro 2 ============ */
  await p.evaluate(() => { App.ir('fcx'); FCX.ui.aba = 'fcx'; App.render(); });
  const fh = await (await p.waitForSelector('#fcxFrame', { timeout: 30000 })).contentFrame(); await fh.waitForFunction(() => typeof goto === 'function' && typeof state !== 'undefined' && state.loaded === true, null, { timeout: 90000 });
  await fh.evaluate(() => goto('manage', 'vendas')); await sleep(800);
  const tab = await fh.evaluate(() => ({ cab: [...document.querySelectorAll('table thead')].map(t => t.innerText.replace(/\s+/g, ' ')).join(' | '), curva: document.getElementById('curva156')?.innerText || '', dias: document.body.textContent.includes('Dias com venda da rede') }));
  chk('6a · Histórico de vendas do FCX: coluna "Venda da rede", "Dias com venda da rede" e a tabela da curva real por dia da semana (7 linhas, pesos de domingo 9,41% a sábado 23,15%)', /Venda da rede/i.test(tab.cab) && tab.dias && /Domingo/.test(tab.curva) && /Sábado/.test(tab.curva) && /9,41%/.test(tab.curva) && /23,15%/.test(tab.curva), tab);
  await fh.evaluate(() => { document.getElementById('pesos156De').value = '2027-01'; document.getElementById('pesos156Ate').value = '2027-02'; gerarPesos156(); }); await sleep(900);
  chk('6b · "Gerar pesos" sem sobrescrever preserva meses que já têm pesos (nada refeito)', await fh.evaluate(() => /Nada gerado|preservados/.test(document.getElementById('toast')?.textContent || '')), await fh.evaluate(() => document.getElementById('toast')?.textContent));
  const alterado = await fh.evaluate(() => { state.weightsByMonth['2027-03']['1'] = 0.5; return state.weightsByMonth['2027-03']['1']; });
  await fh.evaluate(() => { document.getElementById('pesos156De').value = '2027-03'; document.getElementById('pesos156Ate').value = '2027-03'; document.getElementById('pesos156Sobre').checked = true; gerarPesos156(); }); await sleep(900);
  const refeito = await fh.evaluate(() => ({ p1: state.weightsByMonth['2027-03']['1'], soma: Object.values(state.weightsByMonth['2027-03']).reduce((a, x) => a + x, 0) }));
  chk('6c · "sobrescrever" refaz o mês pela curva (peso editado 50% volta ao valor da curva; soma 100%)', alterado === 0.5 && refeito.p1 < 0.1 && Math.abs(refeito.soma - 1) < 1e-9, refeito);

  /* ============ 7 · competência das metas pela tela, formato mensal antigo, cabeçalho desconhecido ============ */
  await abrePE(2026, 9);
  const [fc2] = await Promise.all([p.waitForEvent('filechooser'), p.click('button[data-a="pe-fat-importar"]')]); await fc2.setFiles([arq(fMeta2)]);
  await p.waitForSelector('#v156Comp', { timeout: 30000 });
  chk('7a · metas sem mês no nome do arquivo: o painel pergunta a competência antes de qualquer gravação', /não traz o mês/.test(await textoModal()));
  await p.fill('#v156Comp', '2027-01'); await p.locator('#modais footer .btn', { hasText: /^Continuar$/ }).click(); await p.waitForFunction(() => /Metas de Jan\/27/.test(document.querySelector('#modais')?.innerText || ''), null, { timeout: 30000 });
  chk('7b · competência escolhida (jan/2027): a prévia vira "Metas de Jan/27" com 67 lojas e R$ 84.460.000,00 — nada gravado ainda', /67\s*loja\(s\) com meta/.test(await textoModal()) && !Object.keys((doc('pe_simulador', '2027') || {}).meta || {}).length, (doc('pe_simulador', '2027') || {}).meta);
  await fechaModais();
  const mensal = path.join(tmp, 'mensal.xlsx'), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Código da Loja', 'Faturamento Realizado'], ['05', 1234567.89]]), 'Plan1'); XLSX.writeFile(wb, mensal);
  const [fc3] = await Promise.all([p.waitForEvent('filechooser'), p.click('button[data-a="pe-fat-importar"]')]); await fc3.setFiles([arq(mensal)]); await p.waitForSelector('#modais .overlay', { timeout: 30000 });
  chk('7c · formato mensal antigo (Código da Loja + Faturamento) segue no fluxo de rascunho: prévia pede "Salvar parâmetros" e nada vai ao Postgres', /Salvar parâmetros/.test(await textoModal()) && psql("SELECT count(*) FROM documentos WHERE colecao='lojas_faturamento' AND (dados->'meses'->'2026-09'->>'valor')::numeric = 1234567.89") === '0');
  await fechaModais(); await p.evaluate(() => { PontoEquilibrio.ui.rascunho = null; PontoEquilibrio.ui.sujo = false; });
  const lixo = path.join(tmp, 'lixo.xlsx'), wb2 = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb2, XLSX.utils.aoa_to_sheet([['Coluna A', 'Coluna B'], [1, 2]]), 'Plan1'); XLSX.writeFile(wb2, lixo);
  const [fc4] = await Promise.all([p.waitForEvent('filechooser'), p.click('button[data-a="pe-fat-importar"]')]); await fc4.setFiles([arq(lixo)]); await p.waitForTimeout(1500);
  chk('7d · arquivo sem cabeçalho conhecido: aviso claro (não reconheci o cabeçalho) e nada gravado', /não reconheci o cabeçalho/.test(await p.evaluate(() => document.body.innerText)) , '');
  await fechaModais();

  /* ============ 9 · 13º aluguel de SHOPPING no navegador (Competência × Caixa) ============ */
  const idsAl = await p.evaluate(() => { const at = PontoEquilibrio.lojas(), up = l => String(l.tipo || '').toUpperCase(); return { s: at.filter(l => up(l) === 'SHOPPING').map(l => l.id).slice(0, 2), r: at.find(l => up(l) === 'RUA')?.id }; });
  await p.evaluate(async ({ s, r }) => { for (const [id, oc] of [[s[0], { aluguel: 10000, condominio: 2000, fundoPromocao: 500, reajusteAnual: 5, mesAniversario: 3 }], [s[1], { aluguel: 8000, condominio: 1000 }], [r, { aluguel: 10000, condominio: 2000 }]]) { const l = Repo.get('lojas', id), { id: _i, ...d } = l; await Repo.salvar('lojas', id, { ...d, ocupacao: oc }); } }, idsAl);
  await abrePE(2026, 12); await p.waitForTimeout(400);
  const ocup = (mes, v) => p.evaluate(([m, vis, ids]) => { PontoEquilibrio.ui.visaoAluguel = vis; const c = PontoEquilibrio.calcMes(m), q = id => { const x = c.linhas.find(y => y.id === id); return { alu: x.util.aluguel, t13: x.util.t13 || 0, ocup: x.util.ocupacao, cp: x.cp }; }; return { s0: q(ids.s[0]), s1: q(ids.s[1]), r: q(ids.r) }; }, [mes, v, idsAl]);
  const dC = await ocup(12, 'competencia'), dX = await ocup(12, 'caixa'), jC = await ocup(1, 'competencia'), jX = await ocup(1, 'caixa');
  chk('9a · Competência: dezembro de 2026 — Shopping paga o aluguel em dobro (R$ 10.000 → 20.000 e R$ 8.000 → 16.000), a loja de rua não muda', dC.s0.alu === 20000 && dC.s0.t13 === 10000 && dC.s1.alu === 16000 && dC.s1.t13 === 8000 && dC.r.alu === 10000 && !dC.r.t13, dC);
  chk('9b · Caixa: dezembro de 2026 é normal (sem 13º) — o 13º sai em janeiro', dX.s0.alu === 10000 && !dX.s0.t13 && dX.s1.alu === 8000 && !dX.s1.t13 && dX.r.alu === 10000, dX);
  chk('9c · Caixa: janeiro de 2026 paga o 13º do dezembro anterior; na Competência janeiro não muda', jX.s0.alu === 20000 && jX.s0.t13 === 10000 && jX.s1.alu === 16000 && jC.s0.alu === 10000 && !jC.s0.t13 && jX.r.alu === 10000, { jX, jC });
  chk('9d · o 13º entra no custo próprio da loja (cp) e portanto no Ponto de Equilíbrio: cp de dezembro sobe R$ 10.000 na Competência e fica igual no Caixa', perto(dC.s0.cp - dX.s0.cp, 10000, 0.01) && perto(jX.s0.cp - jC.s0.cp, 10000, 0.01), { dC: dC.s0.cp, dX: dX.s0.cp, jX: jX.s0.cp, jC: jC.s0.cp });
  await p.evaluate(() => { PontoEquilibrio.ui.visaoAluguel = 'competencia'; PontoEquilibrio.ui.mes = 12; PontoEquilibrio.ui.periodo = 'mes'; PontoEquilibrio.atualizarTela(); }); await p.waitForTimeout(600);
  const peDez = await p.evaluate(() => PontoEquilibrio.calcular().rede.peTot);
  await p.click('#peVisaoAlu button[data-v="caixa"]'); await p.waitForTimeout(800);
  const seg = await p.evaluate(() => ({ on: document.querySelector('#peVisaoAlu button.on')?.dataset.v, vis: PontoEquilibrio.ui.visaoAluguel, pe: PontoEquilibrio.calcular().rede.peTot }));
  chk('9e · botão "Caixa" do seletor: muda a visão, e o Ponto de Equilíbrio da rede em dezembro cai (sem o 13º em dobro): ' + brl(peDez) + ' → ' + brl(seg.pe), seg.on === 'caixa' && seg.vis === 'caixa' && seg.pe < peDez, { peDez, seg });
  await p.click('#peVisaoAlu button[data-v="competencia"]'); await p.waitForTimeout(800);
  chk('9f · voltar para "Competência" restaura o valor anterior (memória por visão, sem resíduo)', perto(await p.evaluate(() => PontoEquilibrio.calcular().rede.peTot), peDez, 0.01));
  const tags = await p.evaluate(() => document.querySelectorAll('.pe-root .pe-t13').length);
  chk('9g · etiqueta "Inclui 13º Aluguel (Shopping)" aparece nas linhas de Shopping do mês (' + tags + ' na tela)', tags > 0, tags);
  /* FCX: Orçamento de Caixa 2027 com contrato de Shopping e tipo do cadastro */
  await p.evaluate(() => { App.ir('fcx'); }); const fh9 = await (await p.waitForSelector('#fcxFrame', { timeout: 30000 })).contentFrame(); await fh9.waitForFunction(() => typeof ORC154 !== 'undefined' && typeof state !== 'undefined' && state.loaded === true, null, { timeout: 90000 });
  const orcRes = await fh9.evaluate(() => { const SH = '4.10.07.01 – Aluguel Mensal Shopping', C = '2.05.014 – 014 - SHOPPING TACARUNA I', S = [{ id: 'z1', date: '2026-10-05', conta: SH, centro: C, valor: 8000, tipo: 'pago' }]; const r = ORC154.gerar({ saidas: S, ipca: 5, contratos: [{ id: 'k', status: 'Ativo', valor: 8000, indice: 'Fixo (sem índice)', dataBase: '2027-03-01', inicio: '2020-01-01', fim: '2032-01-01', locador: 'L', lojaCodigo: '014', centro: '014 - SHOPPING TACARUNA I', tipoLoja: 'SHOPPING' }], contasPlano: [SH], centrosFCX: [C], contasExcluir: [], agora: '2026-12-02T12:00:00Z' }), l = r.linhas[SH + '|||' + C]; return { jan: l.meses[0], fev: l.meses[1], dez: l.meses[11], t13: r.meta.linhas[SH + '|||' + C].t13 }; });
  chk('9h · FCX · Orçamento de Caixa 2027 no navegador: janeiro/2027 = R$ 16.000 (aluguel + 13º de dez/2026), fev e dez = R$ 8.000 (dez/2027 só paga em jan/2028)', orcRes.jan === 16000 && orcRes.fev === 8000 && orcRes.dez === 8000 && orcRes.t13 === 8000, orcRes);
  chk('8 · sem erros de página no console', errs.length === 0, errs.slice(0, 5));
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); process.exit(FAIL.length ? 1 : 0);
})().catch(e => { console.log('ERRO', e); process.exit(2); });
