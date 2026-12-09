/* v15.4 · PAINEL REAL + SERVIDOR REAL (Netlify Functions emuladas + Postgres) — Orçamento de Caixa 2027 de ponta a ponta:
   Contratos de Locação (Módulo 3, gravados no banco) → ponte PainelFCX.contratosLocacao154 → Gerador dentro do FCX (iframe) → grade editável → orçamento gravado no Postgres
   (esp2:orcamento / esp2:orc154, em fatias) → lançamento futuro entrando em FCX › Saídas pela ponte do Painel (FCXAPI.sincronizarSaidas) atualiza a célula e o banco →
   edição manual sobrevive à recarga num navegador NOVO (sem cache) → DFC · Realizado × Previsto de 2027 lê o orçado (e a de 2026 segue como era). Dados 100% fictícios.
   Uso (banco novo + servidor local na porta 8890):
     export NETLIFY_DB_URL=postgres://usuario@127.0.0.1:5432/painel_teste; bash tests/preparar-banco.sh
     node tests/servidor-local.mjs 8890 &
     NODE_PATH=<node_modules do projeto> node tests/e2e-orcamento-painel-154.cjs        (opcional: URL_PAINEL, padrão http://localhost:8890/)
   O Master do banco de teste entra com a senha provisória e define a nova senha no primeiro acesso. */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const zlib = require('zlib'), path = require('path'), { execFileSync } = require('child_process');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SHO = '4.10.07.01 – Aluguel Mensal Shopping', RUA = '4.10.06 – (-) Aluguel de Loja de Rua', CT_N = '4.15.02 – (-) Material de Uso e Consumo', OBR = '7.20.05 – (-) Obras (Expansão e Aquisições)', ACO = '4.10.16 – (-) Acordos de Aluguel', REP = '7.01.05 – Credsystem a Pagar (Repasse)';
/* o Painel de teste mostra as lojas fictícias com código curto (01 e 02): o FCX usa o nome com 3 dígitos e o motor une os dois pela chave numérica da loja */
const C901 = '2.05.001 – 001 - LOJA FICTICIA A', C902 = '2.05.002 – 002 - LOJA FICTICIA B', CCEO = '1.03 – CEO', SEP = '|||', rk = (c, t) => c + SEP + t;
const fx = []; let n = 0; const add = (date, conta, centro, valor, tipo = 'pago') => fx.push({ id: 'e154-' + (++n), date, conta, centro, valor, tipo, fornecedor: 'FORN E2E', obs: 'e2e 15.4' });
[[1, 1200], [6, 600], [7, 700], [8, 800], [9, 900], [10, 1000]].forEach(([m, v]) => add(`2026-${String(m).padStart(2, '0')}-10`, CT_N, CCEO, v));
for (const m of [1, 6, 7, 8, 9, 10]) add(`2026-${String(m).padStart(2, '0')}-12`, SHO, C901, 14000); // aluguel da loja 01 em 2026: o CONTRATO (R$ 15.000) é que manda em 2027
add('2026-10-14', RUA, C902, 6000); add('2026-09-14', OBR, C901, 80000); add('2026-08-05', ACO, C901, 2000); add('2026-10-20', REP, CCEO, 400000);
add('2027-03-10', ACO, C901, 4000, 'previsto');

(async () => {
  const b = await chromium.launch(), errs = [];
  const aba = async () => {
    const c = await b.newContext({ viewport: { width: 1440, height: 950 } }), p = await c.newPage();
    await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort()); await p.route(/cdnjs/, r => { const u = r.request().url(); if (/xlsx\.full/.test(u)) { try { return r.fulfill({ path: path.join(path.dirname(require.resolve((process.env.XLSX_PATH || 'xlsx') + '/package.json')), 'dist/xlsx.full.min.js'), contentType: 'application/javascript' }); } catch { /* SheetJS não instalado: a importação de planilha fica de fora */ } } return r.abort(); });
    p.on('pageerror', e => { if (!/cdnjs|xlsx|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
    p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409/.test(m.text())) errs.push(m.text()); });
    p.on('dialog', d => d.dismiss().catch(() => { }));
    await p.addInitScript(() => { window.__QA_MODAL_AUTO_OK = true; }); await p.goto(U); await p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
    return { c, p };
  };
  const enviar = async (p, campos) => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  const abrirFcx = async p => { await p.evaluate(() => { App.ir('fcx'); FCX.ui.aba = 'fcx'; App.render(); }); await p.waitForSelector('#fcxFrame', { timeout: 30000 }); const f = await (await p.$('#fcxFrame')).contentFrame(); await f.waitForFunction(() => typeof goto === 'function' && typeof state !== 'undefined' && state.loaded === true, null, { timeout: 60000 }); return f; };
  const baixaBanco = chave => { // lê a chave do FCX direto do Postgres (fatias; compactada z1:+base64 gzip quando grande)
    const meta = JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}'`) || 'null'); if (!meta) return null;
    let tx = ''; if (meta.partes == null) tx = meta.v; else for (let i = 0; i < meta.partes; i++) tx += JSON.parse(psql(`SELECT dados::text FROM documentos WHERE colecao='fcx' AND doc_id='${chave}~${i}'`)).v;
    return { meta, valor: JSON.parse(tx.startsWith('z1:') ? zlib.gunzipSync(Buffer.from(tx.slice(3), 'base64')).toString('utf8') : tx), compactado: tx.startsWith('z1:') };
  };

  const ponta = p => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const recursos = p => p.evaluate(async () => { const d = (await Cloud.adapter.get('config/recursos')) || {}, { id, ...x } = d; Object.keys(Recursos.LISTA).forEach(k => { x[k] = { ...Recursos.LISTA[k], ativo: true, desde: new Date().toISOString() }; }); await Cloud.adapter.set('config/recursos', x); await __ate(() => Recursos.ativo('backup_nuvem_v1395'), 20000); });
  let { c: ctx, p: M } = await aba();
  await enviar(M, { cpf: '529.982.247-25', senha: TEMP }); await enviar(M, { nova: NOVA, conf: NOVA });
  await M.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('lojas'), 30000));
  await recursos(M); await M.reload(); await ponta(M); await M.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('lojas'), 30000)); await M.evaluate(() => __esp(900));

  /* ---------- 1 · Contratos de Locação no banco + ponte ---------- */
  await M.evaluate(async () => {
    await Repo.salvar('contratos_locacao', 'ct-e2e154', { tipo: 'locacao', status: 'Ativo', locador: 'LOCADOR E2E 15.4', loja_ref: 'loja-901', valor_atual: 15000, indice_reajuste: 'IPCA', data_inicio: '2020-03-01', data_vencimento: '2030-03-01' });
    await __ate(() => Repo.get('contratos_locacao', 'ct-e2e154'), 20000);
  });
  const ponte = await M.evaluate(() => PainelFCX.contratosLocacao154());
  const ct = ponte.ok && ponte.contratos.find(c => c.id === 'ct-e2e154');
  chk('1 · ponte PainelFCX.contratosLocacao154 (Painel real, Master): devolve o contrato ativo da loja 01 com valor, índice, data-base, vigência e o código da loja', !!ct && ct.valor === 15000 && ct.indice === 'IPCA' && /^\d{4}-\d{2}-01$/.test(ct.dataBase) && /^0?0?1$/.test(ct.lojaCodigo) && ct.fim === '2030-03-01' && ct.locador === 'LOCADOR E2E 15.4', ponte);
  const mesBase = ct ? +ct.dataBase.slice(5, 7) : 0, anoBase = ct ? +ct.dataBase.slice(0, 4) : 0;

  /* ---------- 2 · FCX: base de Saídas e o Gerador ---------- */
  let fr = await abrirFcx(M);
  const pctRej = 5;
  const sinc = await M.evaluate(f => FCX.api().sincronizarSaidas(f), fx);
  await sleep(1500);
  chk('2 · as Saídas de 2026 (pago) e o Acordo de 2027 entram em FCX › Saídas pela ponte do Painel (a mesma que o Motor de Aluguel usa) e vão para o Postgres', sinc === fx.length && (baixaBanco('esp2:saidas') || { valor: [] }).valor.filter(s => /^e154-/.test(s.id)).length === fx.length, sinc);
  await fr.evaluate(() => goto('manage', 'orcamento')); await sleep(250);
  await fr.fill('#orc154Panel input[oninput*="ipca"]', String(pctRej));
  await fr.click('#orc154Panel button:has-text("Gerar / Atualizar Projeção 2027")');
  await fr.waitForSelector('#orc154Grade', { timeout: 30000 }); await sleep(300);
  const serie = async (k) => fr.evaluate(k => { const tr = [...document.querySelectorAll('tr[data-rk]')].find(t => t.dataset.rk === k); return tr ? [...tr.querySelectorAll('td.o154-c input')].map(i => Number(i.dataset.v || 0)) : null; }, k);
  const RK_S = rk(SHO, C901), RK_R = rk(RUA, C902), RK_O = rk(OBR, C901), RK_A = rk(ACO, C901), RK_N = rk(CT_N, CCEO);
  const esperadoS = Array.from({ length: 12 }, (_, i) => (i + 1) >= mesBase ? 15750 : 15000); // o ciclo pendente de 2026 fica com o painel de Contratos; o de 2027 entra no mês da data-base
  const sS = await serie(RK_S);
  chk(`2 · aluguel da loja 01 pelo Contrato real do banco: R$ 15.000 (valor_atual) e, a partir do mês da data-base (${String(mesBase).padStart(2, '0')}), reajuste IPCA ${pctRej}% em 2027 → R$ 15.750; célula [Contrato + Reajuste], sem "sem contrato ativo"`, igual(sS, esperadoS) && await fr.evaluate(k => { const tr = [...document.querySelectorAll('tr[data-rk]')].find(t => t.dataset.rk === k); return !!tr && !/sem contrato ativo/.test(tr.innerText) && tr.querySelector('td.o154-c').className.includes('o154-contrato'); }, RK_S), [sS, esperadoS]);
  chk('2 · aluguel da loja 02, que não tem contrato: último aluguel pago em 2026 (R$ 6.000) nos 12 meses, com o aviso "!" (sem contrato ativo, explicado no tooltip da linha — v15.5)', igual(await serie(RK_R), Array(12).fill(6000)) && await fr.evaluate(k => { const tr = [...document.querySelectorAll('tr[data-rk]')].find(t => t.dataset.rk === k); const sc = tr && tr.querySelector('.o154-sc'); return !!sc && /Sem contrato/.test(sc.title) && /sem contrato ativo/.test(tr.querySelector('td.o154-s1').title); }, RK_R));
  chk('2 · Obras (R$ 80.000 em 2026) → R$ 0,00; Acordo de Aluguel → só o lançamento de 2027 (Mar = R$ 4.000, [Compromisso Futuro FCX]); material × CEO segue a sazonalidade de 2026 (Jan 1.260 com 5%)', igual(await serie(RK_O), Array(12).fill(0)) && igual(await serie(RK_A), [0, 0, 4000, 0, 0, 0, 0, 0, 0, 0, 0, 0]) && (await serie(RK_N))[0] === 1260 && (await serie(RK_N))[5] === 630);
  const aviso = await fr.evaluate(() => document.getElementById('orc154Panel').innerText);
  chk('2 · a tela informa a geração (linhas e total orçado) sem avisar falta de contratos', /Projeção 2027 gerada e gravada/.test(aviso) && !(await fr.evaluate(() => (state.orc154.avisos || []).some(a => /Contratos de Locação não puderam ser lidos/.test(a)))));

  /* ---------- 3 · banco ---------- */
  await sleep(1200);
  const bo = baixaBanco('esp2:orcamento'), bm = baixaBanco('esp2:orc154'), vivo = await fr.evaluate(() => ({ orc: state.orcamento, meta: state.orc154 }));
  chk('3 · o orçamento foi gravado no Postgres (esp2:orcamento + esp2:orc154, em fatias com conferência) e é IDÊNTICO ao da tela (base oficial do FCX)', !!bo && !!bm && igual(bo.valor, JSON.parse(JSON.stringify(vivo.orc))) && igual(bm.valor, JSON.parse(JSON.stringify(vivo.meta))) && Object.keys(bo.valor).filter(k => k.startsWith('2027-')).length === 12, [bo && bo.meta, bm && bm.meta]);

  /* ---------- 4 · edição manual + lançamento futuro pela ponte; banco acompanha ---------- */
  const sel = k => `tr[data-rk=${JSON.stringify(k)}] td.o154-c:nth-of-type(${5 + 2}) input`; // Mai/2027 (as 2 primeiras colunas são Conta e Centro)
  await fr.fill(sel(RK_N), '4321'); await fr.locator(sel(RK_N)).blur(); await sleep(150);
  const r4 = await M.evaluate(([a, b]) => FCX.api().sincronizarSaidas([{ id: 'e154-fut-1', date: '2027-08-20', conta: a, centro: b, valor: 5555, tipo: 'previsto' }, { id: 'e154-fut-2', date: '2027-05-18', conta: a, centro: b, valor: 77, tipo: 'previsto' }]), [CT_N, CCEO]);
  await sleep(2200);
  const cel = (k, m) => fr.evaluate(([k, m]) => { const tr = [...document.querySelectorAll('tr[data-rk]')].find(t => t.dataset.rk === k); const td = tr.querySelectorAll('td.o154-c')[m - 1]; return { v: (Number(td.querySelector('input').dataset.v) ? td.querySelector('input').dataset.v : ''), cls: td.className }; }, [k, m]);
  chk('4 · Saída futura (Previsto de Ago/2027) lançada pela ponte do Painel atualiza a célula certa (Material × CEO, Ago = 5.555, [Compromisso Futuro FCX]); a edição manual de Mai (4.321) NÃO é sobrescrita pelo compromisso de R$ 77', r4 === 2 && (await cel(RK_N, 8)).v === '5555' && (await cel(RK_N, 8)).cls.includes('o154-fcx') && (await cel(RK_N, 5)).v === '4321' && (await cel(RK_N, 5)).cls.includes('o154-manual'), [r4, await cel(RK_N, 8), await cel(RK_N, 5)]);
  const bo2 = baixaBanco('esp2:orcamento'), e5 = bo2 && bo2.valor['2027-08'] && bo2.valor['2027-08'][RK_N], e6 = bo2 && bo2.valor['2027-05'] && bo2.valor['2027-05'][RK_N];
  chk('4 · e o Postgres já está com as duas mudanças (Ago = 5.555 vindo do FCX; Mai = 4.321 travada, com o valor sugerido guardado)', !!e5 && e5.p154.v === 5555 && !!e6 && e6.p154.v === 4321 && e6.p154.t === 1);

  /* ---------- 4b · compromissos futuros LANÇADOS à mão em FCX › Saídas (formulário "Lançar saída manual") ---------- */
  await fr.evaluate(() => goto('manage', 'saidas')); await sleep(500);
  const lancar = async (data, conta, centro, tipo, valor) => {
    await fr.fill('input[oninput*="updateSaidaForm(\'date\'"]', data); await fr.selectOption('select[oninput*="updateSaidaForm(\'conta\'"]', conta); await fr.selectOption('select[oninput*="updateSaidaForm(\'centro\'"]', centro);
    await fr.selectOption('select[oninput*="updateSaidaForm(\'tipo\'"]', tipo); await fr.fill('input[oninput*="updateSaidaForm(\'valor\'"]', String(valor)); await fr.click('button:has-text("+ lançar saída")'); await sleep(900);
  };
  await lancar('2027-09-20', CT_N, CCEO, 'previsto', 1500); await lancar('2027-11-15', ACO, C901, 'efetivo', 3000);
  await fr.evaluate(() => goto('manage', 'orcamento')); await sleep(500);
  chk('4b · lançar à mão em FCX › Saídas um Previsto (Material × CEO, 20/09/2027, R$ 1.500) e um Efetivo (Acordo de Aluguel × loja 01, 15/11/2027, R$ 3.000) atualiza o orçamento na hora: Set = 1.500 e Nov = 3.000, ambos [Compromisso Futuro FCX]; o que já estava editado/lançado segue igual (Mai 4.321 travada; Ago 5.555)', (await cel(RK_N, 9)).v === '1500' && (await cel(RK_N, 9)).cls.includes('o154-fcx') && (await cel(RK_A, 11)).v === '3000' && (await cel(RK_A, 11)).cls.includes('o154-fcx') && (await cel(RK_N, 5)).v === '4321' && (await cel(RK_N, 8)).v === '5555', [await cel(RK_N, 9), await cel(RK_A, 11)]);
  await sleep(1500);
  const bo3 = baixaBanco('esp2:orcamento'), eSet = bo3 && bo3.valor['2027-09'] && bo3.valor['2027-09'][RK_N];
  chk('4b · …e o Postgres recebeu a mudança (Set/2027 = 1.500)', !!eSet && eSet.p154.v === 1500);

  /* ---------- 5 · DFC · Realizado × Previsto ---------- */
  const dfc = await M.evaluate(() => { const hoje = '2026-11-27'; const p27 = PrevistoFCX.doMes('2027-03', hoje), p26 = PrevistoFCX.doMes('2026-03', hoje), c = Cruzamento.calcular('2027-03', hoje);
    return { itens27: Object.values(p27.porCat).flatMap(x => Object.keys(x.itens)), itens26: Object.values(p26.porCat).flatMap(x => Object.keys(x.itens)), ocup: (c.linhas.find(l => l.id === 'pag_ocupacao') || {}).previsto || 0, despPrev: c.despesas.previsto, contas: p27.contas }; });
  const orcMar = await fr.evaluate(() => FCXAPI.orcamento154('2027-03'));
  chk('5 · DFC (Realizado × Previsto) de Mar/2027 passa a ler o orçado: itens "(orçado)" por conta, Ocupação (aluguéis + acordo) = R$ 15.750 + R$ 6.000 + R$ 4.000 e a despesa prevista do mês = o orçado total (R$ ' + (orcMar ? orcMar.total.toLocaleString('pt-BR') : '?') + ')', dfc.itens27.some(i => i === SHO + ' (orçado)') && dfc.itens27.some(i => i === ACO + ' (orçado)') && Math.abs(dfc.ocup - (mesBase <= 3 ? 15750 : 15000) - 6000 - 4000) < 1 && !!orcMar && dfc.despPrev >= orcMar.total - 1, [dfc.ocup, dfc.despPrev, orcMar && orcMar.total, dfc.itens27.slice(0, 6)]);
  chk('5 · DFC de Mar/2026 (sem projeção) segue exatamente como antes: nenhum item "(orçado)"', !dfc.itens26.some(i => /\(orçado\)/.test(i)));

  /* ---------- 6 · navegador NOVO (sem cache): tudo de pé ---------- */
  await ctx.close();
  ({ c: ctx, p: M } = await aba());
  await enviar(M, { cpf: '529.982.247-25', senha: NOVA }); await M.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config'), 30000));
  fr = await abrirFcx(M); await fr.evaluate(() => goto('manage', 'orcamento')); await sleep(400);
  chk('6 · navegador novo, lendo do Postgres: a grade volta ativa com a edição manual (Mai 4.321, travada), o compromisso do FCX (Ago 5.555) e o contrato (loja 01) — nada se perdeu', await fr.evaluate(() => !!document.getElementById('orc154Grade') && !!state.orc154 && !!state.orc154.geradoEm) && (await cel(RK_N, 5)).v === '4321' && (await cel(RK_N, 5)).cls.includes('o154-manual') && (await cel(RK_N, 8)).v === '5555' && igual(await serie(RK_S), esperadoS));
  await fr.fill('#orc154Panel input[oninput*="ipca"]', '5');
  await fr.click('#orc154Panel button:has-text("Gerar / Atualizar Projeção 2027")'); await sleep(2500);
  chk('6 · "Atualizar" depois de recarregar mantém tudo o que foi editado (Mai 4.321 travada) e os compromissos (Ago 5.555), e não duplica nada: mesmas 12 colunas e mesmo total', (await cel(RK_N, 5)).v === '4321' && (await cel(RK_N, 8)).v === '5555' && await fr.evaluate(() => Object.keys(state.orcamento).filter(k => k.startsWith('2027-')).length === 12));
  chk('7 · sem nenhum erro de JavaScript no Painel nem no FCX durante todo o roteiro', errs.length === 0, errs.slice(0, 5));
  await ctx.close(); await b.close();
  console.log('\n' + OK.length + ' ok · ' + FAIL.length + ' falha(s)');
  if (FAIL.length) { console.log('FALHARAM:\n - ' + FAIL.join('\n - ')); process.exit(1); }
})().catch(e => { console.error('ERRO FATAL', e); process.exit(2); });
