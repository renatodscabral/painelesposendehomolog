/* v15.7 · E2E — PainelCargaModal + importação de vendas por TOTAL (VendasPorOperação.xlsx real) + projeção 2027, no navegador real.
   Painel REAL + servidor REAL (Netlify Functions emuladas) + Postgres + o ARQUIVO REAL. Conferido por um gabarito calculado aqui por um laço simples sobre as linhas do xlsx.
     1) FCX › Vendas Históricas: escolher o arquivo abre a janela central (spinner, etapa, cronômetro 00:00s → 00:01s → 00:02s…); a gravação é atrasada de propósito para o relógio correr;
     2) "✅ Operação Concluída" só aparece com tudo já gravado no Postgres (histórico + projeção 2027); mostra o tempo total e o resumo objetivo; NÃO fecha sozinha; OK em destaque;
     3) "Total de vendas" do FCX = R$ 334.730.076,06 (Jan–Nov/2026, 333 dias); 4) projeção 2027 pronta (pesos = 100%, meta, meios de pagamento, entradas de caixa por meio em todos os meses);
     5) falhas: arquivo sem colunas reconhecidas e gravação recusada → "❌ Falha na Operação" com o motivo e o botão Fechar (nada salvo);
     6) painel: escolher qualquer planilha abre a janela; relatório de leitura segue como crítica; conclusão e falha de importação viram o desfecho.
   Uso: export NETLIFY_DB_URL=postgres://postgres@127.0.0.1:54329/painel_teste; bash tests/preparar-banco.sh; node tests/servidor-local.mjs 8890 &
        VENDAS_XLSX=/p/VendasPorOperação.xlsx NODE_PATH=<node_modules> XLSX_PATH=<pasta do pacote xlsx> node tests/e2e-carga-modal-157.cjs */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const FV = process.env.VENDAS_XLSX || '/mnt/user-data/uploads/147c3e1d-VendasPorOpera__o.xlsx';
if (!fs.existsSync(FV)) { console.log('pulou o e2e do PainelCargaModal (defina VENDAS_XLSX)'); process.exit(0); }
const XLSX = require(process.env.XLSX_PATH || 'xlsx');
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const brl = n => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/ /g, ' ');
const nz = t => String(t).replace(/\s/g, '');
const decodifica = tx => JSON.parse(tx.startsWith('z1:') ? zlib.gunzipSync(Buffer.from(tx.slice(3), 'base64')).toString('utf8') : tx);
const baixaFcx = chave => { const meta = JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}'`) || 'null'); if (!meta) return null; let tx = ''; for (let i = 0; i < meta.partes; i++) tx += JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}~${i}'`)).v; return decodifica(tx); };

/* ---------- GABARITO independente: laço simples sobre as linhas do xlsx ---------- */
const wb0 = XLSX.read(fs.readFileSync(FV), { type: 'buffer', cellDates: true }), linhas = XLSX.utils.sheet_to_json(wb0.Sheets[wb0.SheetNames[0]], { header: 1, defval: null }).slice(1).filter(r => r[0] && r[2] instanceof Date);
const G = { n: linhas.length, dias: {}, total: 0, meses: {} };
linhas.forEach(r => { const iso = new Date(r[2].getTime() + 12 * 36e5).toISOString().slice(0, 10), c = Math.round(Number(r[3]) * 100); G.dias[iso] = (G.dias[iso] || 0) + c; G.total += c; G.meses[iso.slice(0, 7)] = (G.meses[iso.slice(0, 7)] || 0) + c; });
const NDIAS = Object.keys(G.dias).length;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v157-')), fVend = path.join(tmp, 'VendasPorOperação.xlsx'); fs.copyFileSync(FV, fVend);
  const arq = { name: 'VendasPorOperação.xlsx', mimeType: MIME, buffer: fs.readFileSync(fVend) };
  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1440, height: 950 } }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
  await p.route(/cdnjs/, r => { const u = r.request().url(); if (/xlsx\.full/.test(u)) return r.fulfill({ path: path.join(path.dirname(require.resolve((process.env.XLSX_PATH || 'xlsx') + '/package.json')), 'dist/xlsx.full.min.js'), contentType: 'application/javascript' }); if (/Chart\.js/.test(u)) { try { return r.fulfill({ path: require.resolve('chart.js/dist/chart.umd.js'), contentType: 'application/javascript' }); } catch { /* sem chart.js */ } } return r.abort(); });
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
  await p.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('pe_simulador'), 90000));
  chk('0 · gabarito do arquivo real: 18.949 linhas, 333 dias (02/01 a 30/11/2026), total R$ 334.730.076,06', G.n === 18949 && NDIAS === 333 && G.total === 33473007606, [G.n, NDIAS, G.total]);

  /* PE: crescimento de 2027 (alimenta a meta automática) */
  await p.evaluate(async () => { const o = (await Cloud.adapter.get('pe_simulador/2027')) || {}; await Cloud.adapter.set('pe_simulador/2027', { ...o, crescimento: 5 }); Repo.recarregar && await Repo.recarregar('pe_simulador'); });
  await p.evaluate(() => { App.ir('fcx'); FCX.ui.aba = 'fcx'; App.render(); });
  await p.waitForSelector('#fcxFrame', { timeout: 30000 });
  const fb = await (await p.$('#fcxFrame')).contentFrame();
  await fb.waitForFunction(() => typeof goto === 'function' && typeof state !== 'undefined' && state.loaded === true, null, { timeout: 90000 });
  const cresc = await fb.evaluate(() => window.parent.PainelFCX.crescimento157());
  chk('0b · o crescimento de 2027 do Ponto de Equilíbrio chega ao FCX (5 %)', cresc === 5, cresc);
  await fb.evaluate(() => { goto('manage', 'vendas'); setSalesImportMode('replace'); ensureMonthMeta('2026-12').metaComercial = 84460000; });
  await fb.waitForSelector('input[onchange*="importSalesFile"]', { timeout: 20000 });
  chk('0c · antes do upload não há janela de carga na tela', await fb.evaluate(() => !document.getElementById('mpc19-raiz') && typeof PainelCargaModal === 'object') && await p.evaluate(() => !document.getElementById('mpc19-raiz')));

  /* ============ 1 · upload do arquivo real, com a gravação atrasada para o relógio correr ============ */
  await p.evaluate(() => { const o = FCX.storage.set; window.__setOrig = o; FCX.storage.set = async function (k) { if (k === 'esp2:salesHistory') await new Promise(r => setTimeout(r, 2600)); return o.apply(this, arguments); }; });
  await fb.evaluate(() => { window.__snap = []; window.__snapT = setInterval(() => { const r = document.getElementById('mpc19-raiz'); window.__snap.push({ t: Date.now(), h2: r ? (r.querySelector('h2') || {}).textContent : null, tempo: r ? (r.querySelector('.mpc19-tempo') || {}).textContent : null, etapa: r ? (r.querySelector('.mpc19-etapa') || {}).textContent : null, spin: !!(r && r.querySelector('.mpc19-spin')), ok: !!(r && r.querySelector('.mpc19-ok')), fechar: !!(r && r.querySelector('[data-mpc19="fechar"]')) }); }, 100); });
  const t0 = Date.now(); await fb.setInputFiles('input[onchange*="importSalesFile"]', arq);
  await fb.waitForSelector('#mpc19-raiz .mpc19-cartao', { timeout: 5000 });
  const ini = await fb.evaluate(() => { const r = document.getElementById('mpc19-raiz'); return { h2: r.querySelector('h2').textContent, spin: !!r.querySelector('.mpc19-spin'), dlg: r.querySelector('[role=alertdialog]')?.getAttribute('aria-modal'), cen: getComputedStyle(r.querySelector('.mpc19-fundo')).alignItems + '/' + getComputedStyle(r.querySelector('.mpc19-fundo')).justifyContent, pos: getComputedStyle(r.querySelector('.mpc19-fundo')).position, cron: r.querySelector('.mpc19-tempo').textContent, botoes: [...r.querySelectorAll('button')].map(x => x.textContent) }; });
  chk('1a · escolher o arquivo já abre a janela central: spinner, "Importando VendasPorOperação.xlsx…", cronômetro 00:0Xs e nenhum botão OK/Fechar ainda', /^Importando VendasPorOperação\.xlsx…$/.test(ini.h2) && ini.spin && ini.dlg === 'true' && ini.cen === 'center/center' && ini.pos === 'fixed' && /^00:0\ds$/.test(ini.cron) && !ini.botoes.some(x => /^(OK|Fechar)$/.test(x)), ini);
  await fb.waitForFunction(() => (document.getElementById('mpc19-raiz') || { querySelector: () => null }).querySelector('h2') && /Operação Concluída|Falha na Operação/.test(document.getElementById('mpc19-raiz').querySelector('h2').textContent), null, { timeout: 180000, polling: 50 });
  const tFim = Date.now(); console.log(`     (importação até "Operação Concluída": ${Math.round((tFim - t0) / 100) / 10} s)`);
  const snap = await fb.evaluate(() => { clearInterval(window.__snapT); return window.__snap; });
  const rodando = snap.filter(s => s.h2 && !/Operação Concluída|Falha/.test(s.h2)), tempos = [...new Set(rodando.map(s => s.tempo))];
  chk('1b · cronômetro ao vivo durante o processamento: aparecem 00:00s, 00:01s e 00:02s (sempre no formato 00:0Xs)', ['00:00s', '00:01s', '00:02s'].every(x => tempos.includes(x)) && tempos.every(x => /^\d\d:\d\ds$/.test(x)), tempos);
  chk('1c · o spinner gira e a janela fica "em andamento" (sem OK) durante toda a gravação, e o título é o do arquivo', rodando.length > 10 && rodando.every(s => s.spin && !s.ok && !s.fechar) && rodando.every(s => /Importando VendasPorOperação\.xlsx…|Gravando na nuvem…/.test(s.h2)), rodando.slice(0, 2));
  const fim = await fb.evaluate(() => { const r = document.getElementById('mpc19-raiz'), ok = r.querySelector('.mpc19-ok'); return { h2: r.querySelector('h2').textContent, tempo: r.querySelector('.mpc19-tempo').textContent, rotulo: r.querySelector('.mpc19-total .mpc19-info')?.textContent, resumo: r.querySelector('.mpc19-resumo')?.innerText, botoes: [...r.querySelectorAll('button')].map(x => x.textContent), okFoco: !!ok && document.activeElement === ok, spin: !!r.querySelector('.mpc19-spin'), okDestaque: ok ? getComputedStyle(ok).boxShadow !== 'none' : false }; });
  const seg = Number((/^(\d\d):(\d\d)s$/.exec(fim.tempo) || [])[2]) + 60 * Number((/^(\d\d):(\d\d)s$/.exec(fim.tempo) || [])[1]);
  chk('2a · conclusão: "✅ Operação Concluída", "Tempo total" (≥ 2 s por causa do atraso da gravação) e o resumo objetivo "18.949 linhas lidas · 333 dias gravados · R$ 334.730.076,06"', fim.h2 === '✅ Operação Concluída' && fim.rotulo === 'Tempo total' && seg >= 2 && nz(fim.resumo).includes(nz(`${(18949).toLocaleString('pt-BR')} linhas lidas · 333 dias gravados · ${brl(334730076.06)}`)), fim);
  chk('2b · botão OK em destaque e com o foco (mais "Ver detalhes da carga" para a crítica completa) — sem spinner, sem Cancelar', fim.botoes.at(-1) === 'OK' && fim.botoes.every(x => /^(OK|Ver detalhes da carga)$/.test(x)) && fim.okFoco && fim.okDestaque && !fim.spin, fim);
  /* ---- a nuvem JÁ tem tudo quando a janela diz "Concluída" ---- */
  const shDb = baixaFcx('esp2:salesHistory'), mmDb = baixaFcx('esp2:monthMeta'), wkDb = baixaFcx('esp2:weightsByMonth'), mpDb = baixaFcx('esp2:monthParams');
  const somaMeios = o => Object.values(o.values || {}).reduce((a, v) => a + Math.round(Number(v) * 100), 0);
  const dias26 = shDb.filter(r => r.date.startsWith('2026-') && somaMeios(r) > 0), totDb = dias26.reduce((a, r) => a + somaMeios(r), 0);
  chk('2c · no instante do "Operação Concluída" o Postgres já tem os 333 dias, cada um = soma do gabarito ao centavo, total R$ 334.730.076,06 (histórico gravado ANTES do aviso)', dias26.length === 333 && totDb === G.total && dias26.every(r => somaMeios(r) === G.dias[r.date]), [dias26.length, totDb]);
  chk('2d · … e a projeção 2027 também (metas, pesos e meios de pagamento de jan a dez/2027) — a janela esperou a gravação toda', ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].every(m => mmDb['2027-' + m] && mmDb['2027-' + m].metaComercial > 0 && wkDb['2027-' + m] && mpDb['2027-' + m]), Object.keys(mmDb).filter(k => k.startsWith('2027')));
  await p.waitForTimeout(6500);
  const parado = await fb.evaluate(() => { const r = document.getElementById('mpc19-raiz'); return r ? { h2: r.querySelector('h2').textContent, tempo: r.querySelector('.mpc19-tempo').textContent } : null; });
  chk('2e · NÃO fecha sozinha: 6,5 s depois a janela continua na tela e o cronômetro está congelado no tempo total', parado && parado.h2 === '✅ Operação Concluída' && parado.tempo === fim.tempo, parado);
  await fb.click('#mpc19-raiz .mpc19-ok'); await p.waitForTimeout(300);
  chk('2f · clicar em OK fecha a janela e devolve o foco/tela ao FCX', await fb.evaluate(() => !document.getElementById('mpc19-raiz')));
  await p.evaluate(() => { FCX.storage.set = window.__setOrig; });

  /* ============ 3 · Total de vendas e Histórico de Vendas ============ */
  const tela = await fb.evaluate(() => ({ total: (document.getElementById('vendasTotalGeral157') || {}).innerText, linhas: [...document.querySelectorAll('#tabVendas157 tbody tr')].map(tr => [...tr.children].map(td => td.innerText.trim())) }));
  chk('3a · "Total de vendas" do FCX (rodapé do Histórico) = R$ 334.730.076,06', nz(tela.total) === nz(brl(334730076.06)), tela.total);
  const mesesTela = Object.fromEntries(tela.linhas.filter(l => l.length >= 3).map(l => [l[0], l[2]]));
  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro'];
  const okMeses = Object.entries(G.meses).every(([mk, c]) => { const lin = tela.linhas.find(l => l[0].toLowerCase().includes(MESES[Number(mk.slice(5)) - 1].toLowerCase().slice(0, 3)) && l[0].includes('2026')); return lin && nz(lin[2]) === nz(brl(c / 100)); });
  chk('3b · cada mês (Jan a Nov/2026) mostra o total do gabarito, com centavos', okMeses && Object.keys(G.meses).length === 11, tela.linhas);

  /* ============ 4 · projeção 2027 ============ */
  const st = await fb.evaluate(() => ({ mm: state.monthMeta, wk: state.weightsByMonth, mp: state.monthParams }));
  const somaW = k => Object.values(st.wk[k] || {}).reduce((a, x) => a + x, 0);
  let metaOk = true, detalhe = [];
  for (let m = 1; m <= 11; m++) { const mk = '2027-' + String(m).padStart(2, '0'), base = (G.meses['2026-' + String(m).padStart(2, '0')] || 0) / 100, esperado = Math.round(base * 1.05 * 100) / 100; if (!st.mm[mk] || Math.abs(st.mm[mk].metaComercial - esperado) > 0.011 || !st.mm[mk].auto157 || !st.mm[mk].auto157.meta) { metaOk = false; detalhe.push([mk, st.mm[mk] && st.mm[mk].metaComercial, esperado]); } }
  chk('4a · meta de cada mês de 2027 (jan a nov) = total de 2026 do mês × (1 + 5 % de crescimento do Ponto de Equilíbrio), marcada como automática', metaOk, detalhe);
  chk('4b · meta de dez/2027 = meta de dez/2026 (R$ 84.460.000,00) × 1,05 = R$ 88.683.000,00', Math.abs(st.mm['2027-12'].metaComercial - 88683000) < 0.011 && st.mm['2027-12'].auto157.meta === true, st.mm['2027-12']);
  chk('4c · pesos diários de 12/2026 e de todos os meses de 2027 somam 100 % e cobrem todos os dias do mês', ['2026-12', ...Array.from({ length: 12 }, (_, i) => '2027-' + String(i + 1).padStart(2, '0'))].every(k => { const n = new Date(Number(k.slice(0, 4)), Number(k.slice(5)), 0).getDate(); return Object.keys(st.wk[k] || {}).length === n && Math.abs(somaW(k) - 1) < 3e-5; }), ['2026-12', '2027-01', '2027-12'].map(k => [k, somaW(k)]));
  chk('4d · meios de pagamento de 2027 com participação somando 100 % (a composição de 2026 foi distribuída do total do arquivo)', Array.from({ length: 12 }, (_, i) => '2027-' + String(i + 1).padStart(2, '0')).every(k => { const s = Object.values((st.mp[k] || { methods: {} }).methods).reduce((a, x) => a + (Number(x.participacao) || 0), 0); return Math.abs(s - 100) < 0.05 || Math.abs(s - 1) < 0.0005; }), Object.fromEntries(['2027-01', '2027-06'].map(k => [k, Object.values((st.mp[k] || { methods: {} }).methods).map(x => x.participacao)])));
  const livro = await fb.evaluate(() => { const L = FCXAPI.livro('2027-01-01', '2027-12-31'), out = {}; Object.entries(L).forEach(([d, v]) => { const mk = d.slice(0, 7); out[mk] = out[mk] || { dias: 0, ent: 0, chaves: new Set() }; if (v.entradasTotal > 0) { out[mk].dias++; out[mk].ent += v.entradasTotal; Object.keys(v.entradas).forEach(k => out[mk].chaves.add(k)); } }); return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { dias: v.dias, ent: v.ent, chaves: [...v.chaves] }])); });
  chk('4e · fluxo de caixa de 2027: todos os 12 meses têm entradas por meio de pagamento (chaves "pgto:…") e valor positivo', Array.from({ length: 12 }, (_, i) => '2027-' + String(i + 1).padStart(2, '0')).every(k => livro[k] && livro[k].ent > 0 && livro[k].dias > 0 && livro[k].chaves.some(x => /^pgto:/.test(x))), Object.fromEntries(Object.entries(livro).map(([k, v]) => [k, [v.dias, Math.round(v.ent), v.chaves.length]])));

  /* ============ 5 · falhas ============ */
  await fb.evaluate(() => { goto('manage', 'vendas'); }); await fb.waitForSelector('input[onchange*="importSalesFile"]', { timeout: 20000 });
  const salvo0 = await fb.evaluate(() => JSON.stringify(state.salesHistory).length);
  const wbRuim = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wbRuim, XLSX.utils.aoa_to_sheet([['Coluna A', 'Coluna B'], ['x', 'y']]), 'Plan1');
  await fb.setInputFiles('input[onchange*="importSalesFile"]', { name: 'sem_colunas.xlsx', mimeType: MIME, buffer: XLSX.write(wbRuim, { type: 'buffer', bookType: 'xlsx' }) });
  await fb.waitForFunction(() => document.getElementById('mpc19-raiz') && /Falha na Operação/.test(document.getElementById('mpc19-raiz').innerText), null, { timeout: 30000 });
  const f1 = await fb.evaluate(() => { const r = document.getElementById('mpc19-raiz'); return { h2: r.querySelector('h2').textContent, txt: r.innerText, botoes: [...r.querySelectorAll('button')].map(x => x.textContent), tempo: r.querySelector('.mpc19-tempo').textContent }; });
  chk('5a · arquivo sem colunas reconhecidas → "❌ Falha na Operação" com o motivo ("Nenhuma linha reconhecida…"), tempo total e o botão Fechar (sem OK)', f1.h2 === '❌ Falha na Operação' && /Nenhuma linha reconhecida no arquivo/.test(f1.txt) && f1.botoes.at(-1) === 'Fechar' && !f1.botoes.includes('OK') && /^\d\d:\d\ds$/.test(f1.tempo), f1);
  await p.waitForTimeout(3500); chk('5b · a falha também não fecha sozinha e nada foi alterado no histórico', await fb.evaluate(() => !!document.getElementById('mpc19-raiz')) && (await fb.evaluate(() => JSON.stringify(state.salesHistory).length)) === salvo0);
  await fb.click('#mpc19-raiz [data-mpc19="fechar"]'); await p.waitForTimeout(250); chk('5c · Fechar retira a janela', await fb.evaluate(() => !document.getElementById('mpc19-raiz')));
  /* gravação recusada pela nuvem (acesso somente leitura): o histórico muda na tela, mas a janela NÃO pode dizer "Concluída" */
  await p.evaluate(() => { const o = FCX.storage.set; window.__setOrig = o; FCX.storage.set = async function (k) { if (k === 'esp2:salesHistory') throw new Error('FCX em modo somente leitura para o seu acesso.'); return o.apply(this, arguments); }; });
  const wbPeq = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wbPeq, XLSX.utils.aoa_to_sheet([['DATA VENDA', ' VALOR '], [new Date(Date.UTC(2026, 0, 5, 12)), 1500.55], [new Date(Date.UTC(2026, 0, 5, 12)), 200]]), 'Plan1');
  await fb.evaluate(() => setSalesImportMode('merge'));
  await fb.setInputFiles('input[onchange*="importSalesFile"]', { name: 'pequena.xlsx', mimeType: MIME, buffer: XLSX.write(wbPeq, { type: 'buffer', bookType: 'xlsx', cellDates: true }) });
  await fb.waitForFunction(() => document.getElementById('mpc19-raiz') && /Operação Concluída|Falha na Operação/.test(document.getElementById('mpc19-raiz').innerText), null, { timeout: 30000 });
  const f2 = await fb.evaluate(() => { const r = document.getElementById('mpc19-raiz'); return { h2: r.querySelector('h2').textContent, txt: r.innerText, botoes: [...r.querySelectorAll('button')].map(x => x.textContent) }; });
  chk('5d · gravação recusada na nuvem → "❌ Falha na Operação": "Não foi possível gravar na nuvem… somente leitura" (e não "Concluída")', f2.h2 === '❌ Falha na Operação' && /Não foi possível gravar na nuvem/.test(f2.txt) && /somente leitura/.test(f2.txt) && !/leitura para o seu acesso\.\./.test(f2.txt) && f2.botoes.at(-1) === 'Fechar' && !f2.botoes.includes('OK'), f2);
  await fb.click('#mpc19-raiz [data-mpc19="fechar"]'); await p.evaluate(() => { FCX.storage.set = window.__setOrig; });
  /* pequeno, mesclar, sucesso: 2 linhas da mesma data somadas, resumo no singular */
  await fb.setInputFiles('input[onchange*="importSalesFile"]', { name: 'pequena.xlsx', mimeType: MIME, buffer: XLSX.write(wbPeq, { type: 'buffer', bookType: 'xlsx', cellDates: true }) });
  await fb.waitForFunction(() => document.getElementById('mpc19-raiz') && /Operação Concluída|Falha na Operação/.test(document.getElementById('mpc19-raiz').innerText), null, { timeout: 30000 });
  const f3 = await fb.evaluate(() => { const r = document.getElementById('mpc19-raiz'); return { h2: r.querySelector('h2').textContent, resumo: r.querySelector('.mpc19-resumo')?.innerText }; });
  chk('5e · arquivo pequeno (2 linhas da mesma data) → "✅ Operação Concluída" · 2 linhas lidas · 1 dia gravado · R$ 1.700,55 (soma por data)', f3.h2 === '✅ Operação Concluída' && /2 linhas lidas · 1 dias? gravados?/.test(f3.resumo.replace(/\s+/g, ' ')) && nz(f3.resumo).includes(nz(brl(1700.55))), f3);
  await fb.click('#mpc19-raiz .mpc19-ok');

  /* ============ 6 · painel (index.html) ============ */
  await p.evaluate(() => { App.ir('inicio'); });
  const pa = await p.evaluate(async () => {
    const inp = document.createElement('input'); inp.type = 'file'; document.body.appendChild(inp); const dt = new DataTransfer(); dt.items.add(new File(['x'], 'extrato.ofx')); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
    const r = document.getElementById('mpc19-raiz'), h = r && { h2: r.querySelector('h2').textContent, spin: !!r.querySelector('.mpc19-spin'), cron: r.querySelector('.mpc19-tempo').textContent }; PainelCargaModal.ativo() && PainelCargaModal.ativo().fechar(); inp.remove(); return h;
  });
  chk('6a · no painel, escolher um arquivo OFX/planilha em qualquer tela já abre a janela ("Importando extrato.ofx…", spinner, cronômetro)', pa && /Importando extrato\.ofx…/.test(pa.h2) && pa.spin && /^00:0\ds$/.test(pa.cron), pa);
  const pf = await p.evaluate(async () => {
    const r = CargaFeedback.mostrar({ origem: 'DFC · Baixas do ERP', arquivos: [{ nome: 'baixas.csv', tamanho: 10 }], status: 'erro', erro: 'Layout não reconhecido: cabeçalho ausente.' });
    const el = document.getElementById('mpc19-raiz'), o = { h2: el.querySelector('h2').textContent, txt: el.innerText, botoes: [...el.querySelectorAll('button')].map(x => x.textContent) }; el.querySelector('[data-mpc19="fechar"]').click(); await r; return o;
  });
  chk('6b · no painel, relatório de importação com erro → "❌ Falha na Operação" com o motivo e Fechar; a Promise do relatório resolve ao fechar', pf.h2 === '❌ Falha na Operação' && /Layout não reconhecido/.test(pf.txt) && JSON.stringify(pf.botoes) === '["Fechar"]', pf);
  const pc = await p.evaluate(async () => {
    const r = CargaFeedback.mostrar({ origem: 'Backup · Restauração concluída', arquivos: [{ nome: 'backup.json', tamanho: 99 }], lidas: 40, processadas: 40, vazioOk: true });
    const el = document.getElementById('mpc19-raiz'), o = { h2: el.querySelector('h2').textContent, resumo: el.querySelector('.mpc19-resumo').innerText, botoes: [...el.querySelectorAll('button')].map(x => x.textContent) }; await new Promise(r => setTimeout(r, 4000)); o.aindaAberta = !!document.getElementById('mpc19-raiz'); el.querySelector('[data-mpc19="fechar"]').click(); await r; return o;
  });
  chk('6c · no painel, relatório de importação concluída → "✅ Operação Concluída" com o resumo (40 linhas lidas · 40 registros gravados), botão OK, não fecha sozinha', pc.h2 === '✅ Operação Concluída' && /40 linhas lidas · 40 registros gravados/.test(pc.resumo) && pc.botoes.includes('OK') && pc.aindaAberta === true, pc);
  const pl = await p.evaluate(async () => {
    const antes = document.querySelectorAll('#modais .overlay').length, ativoOrig = Recursos.ativo; Recursos.ativo = () => true; // a crítica de leitura é o recurso gestao_v1399 (como nos outros e2e)
    CargaFeedback.mostrar({ origem: 'RH · Base Ativa', arquivos: [{ nome: 'b.xlsx', tamanho: 1 }], lidas: 3, processadas: 3, titulos: CargaFeedback.TIT_LEITURA, mensagem: 'Nada foi gravado ainda: confirme a importação na próxima tela.' });
    await new Promise(r => setTimeout(r, 300)); const o = { janela: !!document.getElementById('mpc19-raiz'), critica: document.querySelectorAll('#modais .overlay').length - antes, tit: (document.querySelector('#modais .overlay h3, #modais .overlay .modal-t') || {}).innerText };
    document.querySelectorAll('#modais .overlay footer .btn').forEach(b => { if (/^Fechar$/.test(b.textContent)) b.click(); }); Recursos.ativo = ativoOrig; return o;
  });
  chk('6d · no painel, o relatório de LEITURA ("Nada foi gravado ainda…") continua abrindo a crítica da carga — a janela de conclusão não aparece', pl.janela === false && pl.critica === 1, pl);
  const sync = await p.evaluate(async () => { Sync.ocupado(true); const r = CargaFeedback.mostrar({ origem: 'Teste', arquivos: [], lidas: 1, processadas: 1, vazioOk: true }); await new Promise(x => setTimeout(x, 400)); const el = document.getElementById('mpc19-raiz'), antes = el.querySelector('h2').textContent; Sync.ocupado(false); await new Promise(x => setTimeout(x, 600)); const depois = document.getElementById('mpc19-raiz').querySelector('h2').textContent; document.querySelector('#mpc19-raiz [data-mpc19="fechar"]').click(); await r; return { antes, depois }; });
  chk('6e · no painel, com a gravação ainda em curso (Sync ocupado) a janela espera: só vira "Concluída" depois que o salvamento termina', !/Operação Concluída/.test(sync.antes) && sync.depois === '✅ Operação Concluída', sync);
  chk('7 · nenhum erro de JavaScript no painel nem no FCX durante todo o fluxo', errs.length === 0, errs.slice(0, 5));
  await b.close();
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); process.exit(FAIL.length ? 1 : 0);
})().catch(e => { console.log('ERRO FATAL', e && e.stack || e); process.exit(2); });
