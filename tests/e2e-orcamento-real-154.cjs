/* v15.4 · PAINEL REAL + SERVIDOR REAL + OS DOIS ARQUIVOS REAIS de 2026 (01-JANEIRO.26.xlsx · ERP Legado, e CTGP_Sállamos.xlsx · ERP Sállamos):
   importa os dois arquivos em FCX › Saídas (≈ 18,6 mil títulos pagos), clica em "Gerar / Atualizar Projeção 2027" e confere, no navegador e no Postgres, o orçamento de verdade:
   tempo de geração, Realizado por mês = gabarito calculado direto do Postgres, regras de Obras / Acordos / aluguel sem contrato, tamanho gravado (em fatias), custo de salvar uma edição
   de célula, recarga em navegador novo e lançamento futuro sobre dado real. Os arquivos reais NÃO acompanham o pacote (folha e fornecedores): informe a pasta em ARQUIVOS_REAIS.
   Uso (banco novo + servidor local na porta 8890):
     export NETLIFY_DB_URL=postgres://postgres@127.0.0.1:54329/painel_teste; bash tests/preparar-banco.sh
     node tests/servidor-local.mjs 8890 &
     ARQUIVOS_REAIS=/pasta/dos/xlsx NODE_PATH=<node_modules do projeto> XLSX_PATH=<pasta do pacote xlsx> node tests/e2e-orcamento-real-154.cjs */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const DIR = process.env.ARQUIVOS_REAIS || path.join(__dirname, 'arquivos-reais');
const achar = re => { try { return fs.readdirSync(DIR).find(n => re.test(n) && /\.xlsx?$/i.test(n)) || null; } catch { return null; } };
const fLeg = achar(/JANEIRO/i), fSal = achar(/CTGP|S[aá]llamos/i);
if (!fLeg || !fSal) { console.log('pulou e2e com os arquivos reais (defina ARQUIVOS_REAIS=<pasta com 01-JANEIRO.26.xlsx e CTGP_Sállamos.xlsx>)'); process.exit(0); }
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const REP = /^7\.01\.05\b/;

(async () => {
  const b = await chromium.launch(), errs = [];
  const aba = async () => {
    const c = await b.newContext({ viewport: { width: 1440, height: 950 } }), p = await c.newPage();
    await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
    await p.route(/cdnjs/, r => { const u = r.request().url(); if (/xlsx\.full/.test(u)) return r.fulfill({ path: path.join(path.dirname(require.resolve((process.env.XLSX_PATH || 'xlsx') + '/package.json')), 'dist/xlsx.full.min.js'), contentType: 'application/javascript' }); return r.abort(); });
    p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
    p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409/.test(m.text())) errs.push(m.text()); });
    p.on('dialog', d => d.dismiss().catch(() => { }));
    await p.addInitScript(() => { window.__QA_MODAL_AUTO_OK = true; }); await p.goto(U); await p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
    return { c, p };
  };
  const ponta = p => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const enviar = async (p, campos) => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  const recursos = p => p.evaluate(async () => { const d = (await Cloud.adapter.get('config/recursos')) || {}, { id, ...x } = d; Object.keys(Recursos.LISTA).forEach(k => { x[k] = { ...Recursos.LISTA[k], ativo: true, desde: new Date().toISOString() }; }); await Cloud.adapter.set('config/recursos', x); await __ate(() => Recursos.ativo('backup_nuvem_v1395'), 20000); });
  const abrirFcx = async p => { await p.evaluate(() => { App.ir('fcx'); FCX.ui.aba = 'fcx'; App.render(); }); await p.waitForSelector('#fcxFrame', { timeout: 30000 }); const f = await (await p.$('#fcxFrame')).contentFrame(); await f.waitForFunction(() => typeof goto === 'function' && typeof state !== 'undefined' && state.loaded === true, null, { timeout: 90000 }); return f; };
  const baixaBanco = chave => {
    const meta = JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}'`) || 'null'); if (!meta) return null;
    let tx = ''; for (let i = 0; i < meta.partes; i++) tx += JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}~${i}'`)).v;
    return { meta, valor: JSON.parse(tx.startsWith('z1:') ? zlib.gunzipSync(Buffer.from(tx.slice(3), 'base64')).toString('utf8') : tx), bytes: tx.length };
  };
  const hashFatias = chave => psql(`SELECT doc_id || ':' || md5(dados::text) FROM documentos WHERE colecao='fcx' AND doc_id LIKE '${chave}~%' ORDER BY doc_id`).split('\n').filter(Boolean);

  let { c: ctx, p: M } = await aba();
  await enviar(M, { cpf: '529.982.247-25', senha: TEMP }); await enviar(M, { nova: NOVA, conf: NOVA });
  await M.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config'), 30000));
  await recursos(M); await M.reload(); await ponta(M); await M.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config'), 30000)); await M.evaluate(() => __esp(900));
  let fr = await abrirFcx(M); await fr.evaluate(() => goto('manage', 'saidas')); await sleep(600);
  const N0 = await fr.evaluate(() => state.saidas.length);
  /* depois de cada importação o Painel abre o pop-up "Crítica da carga" por cima do FCX: o usuário clica em Fechar */
  const fechaCritica = async () => { for (let i = 0; i < 40; i++) { const bt = M.locator('#modais footer .btn', { hasText: /^Fechar$/ }); if (await bt.count()) { await bt.last().click(); await M.waitForTimeout(300); } else if (i > 6) break; else await M.waitForTimeout(250); } };
  const ate = (n, ms = 300000) => fr.waitForFunction(n => state._saidasGravacao && state._saidasGravacao.ok === true && state._saidasGravacao.n === n, n, { timeout: ms });
  let t0 = Date.now(); await fr.setInputFiles('input[type=file][onchange*="importSaidasFile"]', path.join(DIR, fLeg)); await ate(N0 + 2874); await fechaCritica();
  await fr.setInputFiles('input[type=file][onchange*="importSaidasFile"]', path.join(DIR, fSal)); await ate(N0 + 2874 + 15741); await fechaCritica();
  console.log('     (importação dos dois arquivos reais em ' + Math.round((Date.now() - t0) / 1000) + ' s)');
  const sdb = baixaBanco('esp2:saidas'), pagos = sdb.valor.filter(s => s.tipo === 'pago');
  chk('1 · os dois arquivos reais entraram em FCX › Saídas e estão no Postgres: ' + pagos.length.toLocaleString('pt-BR') + ' títulos pagos (2.874 do Legado + 15.741 do Sállamos)', pagos.length === 2874 + 15741, [pagos.length]);

  /* gabarito independente: Σ por mês do que está no Postgres (pago, 2026, sem o Repasse à Credsystem) */
  const gab = Array(12).fill(0); pagos.forEach(s => { if (s.date.startsWith('2026-') && !REP.test(s.conta)) gab[+s.date.slice(5, 7) - 1] += Math.round(s.valor * 100); });

  /* ---------- gerar ---------- */
  await fr.evaluate(() => goto('manage', 'orcamento')); await sleep(500);
  await fr.fill('#orc154Panel input[oninput*="ipca"]', '4,5');
  t0 = Date.now(); await fr.click('#orc154Panel button:has-text("Gerar / Atualizar Projeção 2027")');
  await fr.waitForSelector('#orc154Grade', { timeout: 120000 }); await fr.waitForFunction(() => !state._orc154Ocupado, null, { timeout: 120000 }); const tGerar = Date.now() - t0; await sleep(500);
  const info = await fr.evaluate(() => { const r = state.orc154.resumo; return { linhas: r.linhas, mes: r.mesesCarregados, inc: r.mesesIncompletos, media: r.mesesMedia, real: r.realizadoPorMes.map(v => Math.round(v * 100)), cls: r.linhas, contratosErro: state.orc154.avisos.filter(a => /Nenhum Contrato de Locação ativo/.test(a)).length, nLinhas: ORC154.resumoGrade(state.orcamento, 2027).linhas, total: ORC154.resumoGrade(state.orcamento, 2027).total, cel: Object.keys(state.orcamento).filter(k => k.startsWith('2027-')).reduce((a, k) => a + Object.keys(state.orcamento[k]).length, 0), msg: document.getElementById('orc154Panel').innerText.match(/Projeção 2027 gerada[^.]*\./) }; });
  console.log('     (dados reais no Painel) linhas:', JSON.stringify(info.cls), '· tempo do clique até a grade:', tGerar, 'ms · células:', info.cel);
  chk('2 · gerou em ' + (tGerar / 1000).toFixed(1) + ' s (limite 30 s) com a base real inteira: 1.533 linhas Conta × Centro (nomes dos dois ERPs unificados) e 12 meses cada', tGerar < 30000 && info.nLinhas >= 1533 && info.cel === info.nLinhas * 12, [tGerar, info.nLinhas, info.cel]);
  chk('2 · o Realizado 2026 por mês que o motor leu no navegador = gabarito calculado direto do Postgres, ao centavo; Jan e Mai–Nov com movimento, Mai e Nov tratados como incompletos', JSON.stringify(info.real) === JSON.stringify(gab) && JSON.stringify(info.mes) === JSON.stringify([1, 5, 6, 7, 8, 9, 10, 11]) && JSON.stringify(info.inc) === JSON.stringify([5, 11]), [info.real, gab, info.mes, info.inc]);
  chk('2 · classes: Obras e Acordos de Aluguel zerados (35 e 19 linhas), aluguéis sem contrato (106 linhas, a base de teste não tem contratos) repetem o último pago e o aviso de "sem contratos" aparece uma vez', info.cls.obras === 35 && info.cls.acordos === 19 && info.cls.aluguel === 106 && info.cls.normal === 1373 && info.contratosErro === 1, info.cls);
  const z = await fr.evaluate(() => { const L = ORC154.linhasGrade(state.orcamento, 2027, {}, state.orc154), r = { n: L.length, obras: 0, obrasNaoZero: 0, acordos: 0, acordoNaoZero: 0, aluguel: 0, aluguelSemValor: 0 }; L.forEach(x => { const jun = x.meses[5] ? x.meses[5].v : null; if(x.classe === 'obras'){ r.obras++; if(jun !== 0) r.obrasNaoZero++; } if(x.classe === 'acordos'){ r.acordos++; if(jun !== 0) r.acordoNaoZero++; } if(x.classe === 'aluguel'){ r.aluguel++; if(!(jun > 0)) r.aluguelSemValor++; } }); return r; });
  chk('2 · Jun/2027 na base oficial: as 35 linhas de Obras e as 19 de Acordos de Aluguel em R$ 0,00 (como pedido); as 106 de aluguel sem contrato com o último valor pago', z.n === 1533 && z.obras === 35 && z.obrasNaoZero === 0 && z.acordos === 19 && z.acordoNaoZero === 0 && z.aluguel === 106 && z.aluguelSemValor === 0, z);

  /* ---------- banco ---------- */
  await sleep(1500);
  const bo = baixaBanco('esp2:orcamento'), bm = baixaBanco('esp2:orc154'), vivo = await fr.evaluate(() => JSON.stringify(state.orcamento));
  const kb = Math.round(bo.bytes / 1024), kbJson = Math.round((bo.meta.tamanho || 0) / 1024);
  chk('3 · gravado no Postgres compactado (gzip, o mesmo das Saídas): JSON de ' + kbJson.toLocaleString('pt-BR') + ' KB → ' + kb.toLocaleString('pt-BR') + ' KB em ' + bo.meta.partes + ' fatia(s), idêntico ao da tela; esp2:orc154 (parâmetros, nomes e notas) também', JSON.stringify(bo.valor) === vivo && !!bm && bo.meta.z === 'gzip-b64' && bo.meta.partes >= 1 && bo.meta.partes <= 3 && kbJson > 1000 && kb < kbJson / 5, [kb, kbJson, bo.meta]);

  /* ---------- editar uma célula: custo de salvar ---------- */
  const antes = hashFatias('esp2:orcamento'), RK = await fr.evaluate(() => state.orc154 && Object.keys(state.orc154.linhas).find(k => /^4\.01/.test(k)) || Object.keys(state.orc154.linhas)[0]);
  await fr.evaluate(() => { state._orc154g.pag = 0; render(); }); await sleep(300);
  const inp = `tr[data-rk] td.o154-c:nth-of-type(3) input`; // 1ª linha da página, Jan/2027
  const rkLinha = await fr.evaluate(() => document.querySelector('tr[data-rk]').dataset.rk);
  const t1 = Date.now(); await fr.locator(inp).first().fill('123456.78'); await fr.locator(inp).first().blur();
  await fr.waitForFunction(() => /alterações salvas|tudo salvo/i.test(document.body.innerText), null, { timeout: 60000 }).catch(() => { }); await sleep(2500); const tSalvar = Date.now() - t1;
  const depois = hashFatias('esp2:orcamento'), mudaram = depois.filter((h, i) => h !== antes[i]).length + Math.abs(depois.length - antes.length);
  const bo2 = baixaBanco('esp2:orcamento');
  chk('3 · editar UMA célula (Jan/2027 da 1ª linha = R$ 123.456,78) grava no Postgres em ' + (tSalvar / 1000).toFixed(1) + ' s (inclui 2,5 s de folga); ' + mudaram + ' de ' + depois.length + ' fatia(s) regravada(s)', !!bo2 && bo2.valor['2027-01'][rkLinha].p154.v === 123456.78 && bo2.valor['2027-01'][rkLinha].p154.t === 1 && tSalvar < 20000 && depois.length <= 3 && mudaram <= 3, [tSalvar, mudaram, depois.length]);
  console.log('     (custo de salvar uma edição: ' + mudaram + ' de ' + depois.length + ' fatia(s) mudaram no banco)');

  /* ---------- lançamento futuro sobre dado real + recarga em navegador novo ---------- */
  const alvo = await fr.evaluate(() => { const L = ORC154.linhasGrade(state.orcamento, 2027, {}, state.orc154).filter(x => x.classe === 'normal' && x.meses[9] && x.meses[9].v > 0 && x.meses[9].origem !== 'manual'); return L.length ? L[0].rk : null; });
  const [contaF, centroF] = alvo.split('|||');
  const r = await M.evaluate(([a, c]) => FCX.api().sincronizarSaidas([{ id: 'real154-fut', date: '2027-10-09', conta: a, centro: c, valor: 4242.42, tipo: 'previsto' }]), [contaF, centroF]);
  await sleep(3000);
  const bo3 = baixaBanco('esp2:orcamento');
  chk('4 · lançamento futuro sobre a base real (Previsto de 09/10/2027, R$ 4.242,42) entra na célula certa, no banco, sem mexer na edição manual de Jan (R$ 123.456,78 segue)', r === 1 && bo3.valor['2027-10'][alvo] && bo3.valor['2027-10'][alvo].p154.v === 4242.42 && bo3.valor['2027-01'][rkLinha].p154.v === 123456.78, [r, bo3.valor['2027-10'][alvo]]);
  await ctx.close();
  ({ c: ctx, p: M } = await aba());
  await enviar(M, { cpf: '529.982.247-25', senha: NOVA }); await M.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config'), 30000));
  t0 = Date.now(); fr = await abrirFcx(M); await fr.evaluate(() => goto('manage', 'orcamento')); await fr.waitForSelector('#orc154Grade', { timeout: 60000 }); const tRecarga = Date.now() - t0;
  const rec = await fr.evaluate(([k]) => ({ ok: !!state.orc154 && !!state.orc154.geradoEm, v: state.orcamento['2027-01'][k].p154, linhas: ORC154.resumoGrade(state.orcamento, 2027).linhas }), [rkLinha]);
  chk('5 · navegador novo, lendo tudo do Postgres (18,6 mil Saídas + orçamento): a grade volta ativa em ' + (tRecarga / 1000).toFixed(1) + ' s, com a edição manual (123.456,78 travada) e as ' + rec.linhas.toLocaleString('pt-BR') + ' linhas', rec.ok && rec.v.v === 123456.78 && rec.v.t === 1 && rec.linhas >= 1533 && tRecarga < 60000, [rec, tRecarga]);
  chk('6 · sem nenhum erro de JavaScript no Painel nem no FCX durante todo o roteiro', errs.length === 0, errs.slice(0, 5));
  await ctx.close(); await b.close();
  console.log('\n' + OK.length + ' ok · ' + FAIL.length + ' falha(s)');
  if (FAIL.length) { console.log('FALHARAM:\n - ' + FAIL.join('\n - ')); process.exit(1); }
})().catch(e => { console.error('ERRO FATAL', e); process.exit(2); });
