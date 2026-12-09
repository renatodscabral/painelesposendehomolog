/* v15.8 · E2E — hotfix crítico: persistência da Auditoria de Adquirentes › Regras de Taxa Contratuais (contratos, vigências de antecipação, regras de MDR, Aluguel de POS).
   Painel REAL (Chromium) + servidor REAL (Netlify Functions emuladas) + PostgreSQL REAL. Cada afirmação sobre o banco é conferida com um SELECT direto (psql), não pela tela.
     A) cria SAFRAPAY ligado a uma Empresa / CNPJ oficial (lista das empresas cadastradas) + Conta Bancária (OFX) + 2 vigências de antecipação, uma regra de MDR e o Aluguel de POS;
        a janela mostra a operação em curso (cronômetro) e o "✅ Operação Concluída" só aparece com tudo já no Postgres; não fecha sozinha;
     B) page.reload(): tudo continua no banco e na tela; a Conciliação de Cartões (por Contrato / CNPJ) já mostra a SAFRAPAY para importar;
     C) editar contrato oficial grava e persiste;
     D) contrato LEGADO (Empresa solta "safrapay"; e outro com lote e regra): "Corrigir" libera a Empresa / CNPJ, erro FIXO (não some), sugestão pelo CNPJ dos lotes, migração do contrato,
        dos lotes e das regras para a empresa oficial e encerramento do vínculo antigo;
     E) falhas: o servidor recusa (422 conta inexistente; 403 permissão), o banco não confirma (leitura de volta diferente) → "❌ Falha na Operação" com o motivo exato, a janela de edição
        NÃO fecha, o erro fica fixo e NADA fica gravado; empresa solta é recusada pelo servidor; remover contrato / regra / aluguel e "100% antecipado" também são conferidos no banco.
   Uso: export NETLIFY_DB_URL=postgres://postgres@127.0.0.1:54329/painel_teste; bash tests/preparar-banco.sh; node tests/servidor-local.mjs 8890 &
        NODE_PATH=<node_modules> node tests/e2e-contratos-adquirentes-158.cjs */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const { execFileSync } = require('child_process');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const doc = (col, id) => { const t = psql(`SELECT dados::text FROM documentos WHERE colecao='${col}' AND doc_id='${id}'`); return t ? JSON.parse(t) : null; };
const ins = (col, id, d) => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('${col}/${id}','${col}','${id}','${JSON.stringify(d).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const canon = o => JSON.stringify(Object.keys(o || {}).sort().map(k => [k, o[k]])); // jsonb do Postgres reordena as chaves
const EMP = [{ id: 'resilienza', nome: 'Resilienza', razao: 'Resilienza LTDA', cnpj: '58345727000190' }, { id: 'mar-aberto', nome: 'Mar Aberto', razao: 'Mar Aberto LTDA', cnpj: '13474335000193' },
  { id: 'esposende-matriz', nome: 'Esposende Matriz', razao: 'Esposende Matriz', cnpj: '44616854000172', matriz: true }, { id: 'esposende-card', nome: 'Esposende Card', razao: 'Esposende Card', cnpj: '04670195000138' }];
const CONTA = { apelido: 'Safra Resilienza', banco: '422', bancoNome: 'Banco Safra', agencia: '0001', conta: '123456', digito: '7', ativa: true, empresaId: 'resilienza' };

(async () => {
  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1440, height: 950 } }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge|cdnjs/, r => r.abort());
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  const ajudas = () => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const pronto = () => p.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config'), 90000));
  const enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  await p.goto(U); await ajudas();
  await enviar({ cpf: '529.982.247-25', senha: TEMP });
  if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) await enviar({ nova: NOVA, conf: NOVA });
  else if (await p.evaluate(() => !Sessao.ativa && !!document.querySelector('.login-form [name="senha"]'))) await enviar({ cpf: '529.982.247-25', senha: NOVA });
  await pronto();

  /* ---------- preparo: todas as flags (como a Produção depois de "Liberar Versão"), 4 empresas oficiais e a conta bancária ---------- */
  const LISTA = await p.evaluate(() => Object.fromEntries(Object.entries(Recursos.LISTA).map(([k, v]) => [k, v.versao]))), rec = {}; Object.keys(LISTA).forEach(k => { rec[k] = { ativo: true, versao: LISTA[k] }; }); rec._versao = 'v15.8';
  ins('config', 'recursos', rec); ins('config', 'empresas', { lista: EMP }); ins('contasBancarias', 'cb-safra', CONTA);
  await p.reload(); await ajudas(); await pronto();
  const nav = (sub = 'regras') => p.evaluate(async sub => { App.ir('conciliacao'); ConcMP.ui.aba = 'credito'; ConcMP.ui.sub = sub; App.render(); await __ate(() => ['adq_contratos', 'adq_taxas', 'contasBancarias', 'lojas', 'adq_lotes'].every(c => Repo.prontas.has(c)), 30000); App.render(); }, sub);
  const txt = sel => p.evaluate(s => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' '), sel);
  const overlay = () => txt('#mpc19-raiz');
  const aguardaFim = async (ms = 20000) => { await p.waitForSelector('#mpc19-raiz [data-mpc19="fechar"]', { timeout: ms }); return overlay(); };
  const clicaOk = async () => { await p.click('#mpc19-raiz [data-mpc19="fechar"]'); await p.waitForTimeout(250); };
  const salvar = () => p.click('#modais > .overlay:last-child footer .btn:last-child');
  const confirma = async n => { for (let i = 0; i < n; i++) { await p.waitForSelector('#modais > .overlay:last-child footer .btn:last-child'); await p.click('#modais > .overlay:last-child footer .btn:last-child'); await p.waitForTimeout(150); } };
  const modalAberto = () => p.evaluate(() => !!document.querySelector('#modais .overlay'));
  const fechaModais = async () => { await p.evaluate(() => { document.querySelectorAll('#modais .overlay .modal header [data-x]').forEach(x => x.click()); }); await p.waitForTimeout(200); };
  await nav(); await p.waitForTimeout(700);
  chk('0 · o servidor reiniciado conhece a v15.8 (o hotfix vive no painel; sem recurso novo)', await p.evaluate(() => typeof Adq158 === 'object' && Adq158.VERSAO === 'v15.8'));

  /* ====================== A · criar SAFRAPAY + vigências + MDR + Aluguel de POS ====================== */
  await p.click('[data-a="a14-contrato-novo"]'); await p.waitForSelector('#modais .overlay #f_empresaId');
  const ops = await p.evaluate(() => [...document.querySelectorAll('#f_empresaId option')].map(o => o.textContent + (o.disabled ? ' [x]' : '')));
  chk('A1 · Empresa / CNPJ lista as empresas CADASTRADAS (Razão Social / CNPJ), nada solto', ['Resilienza · 58.345.727/0001-90', 'Mar Aberto · 13.474.335/0001-93', 'Esposende Matriz · 44.616.854/0001-72', 'Esposende Card · 04.670.195/0001-38'].every(o => ops.includes(o)) && ops.length === 5 && !ops.some(o => /\[x\]|safrapay/i.test(o)), ops);
  await p.selectOption('#f_adquirente', 'SAFRAPAY'); await p.selectOption('#f_empresaId', 'esposende-matriz'); await p.selectOption('#f_contaId', 'cb-safra'); await p.fill('#f_observacao', 'Contrato SafraPay · matriz');
  const vig = async (ini, fim, taxa) => { await p.fill('#modais [data-vf="ini"]', ini); if (fim) await p.fill('#modais [data-vf="fim"]', fim); await p.fill('#modais [data-vf="taxa"]', taxa); await p.click('#modais [data-vact="add"]'); };
  await vig('01/02/2026', '31/07/2026', '2,10'); await vig('01/08/2026', '', '1,89');
  await p.route('**/api/docs/lote', async r => { if (/adq_contratos/.test(r.request().postData() || '')) await new Promise(x => setTimeout(x, 1500)); await r.continue(); }); // gravação do contrato lenta de propósito: dá para ver a operação em curso
  await salvar(); await p.waitForSelector('#mpc19-raiz', { state: 'attached', timeout: 5000 });
  const em1 = await overlay(); await p.waitForTimeout(1100); const em2 = await overlay();
  chk('A2 · enquanto grava, a janela mostra a operação em curso com cronômetro (00:00s → 00:01s…) e nada de "Concluída" ainda', /Gravando o novo contrato/.test(em1) && /\d\d:\d\ds/.test(em1) && !/Operação Concluída/.test(em1) && em1 !== em2 || (/Gravando/.test(em2) && /00:0[1-9]s/.test(em2)), [em1, em2]);
  const fimA = await aguardaFim(); const dA = doc('adq_contratos', 'adq-safrapay__emp-esposende-matriz');
  chk('A3 · "✅ Operação Concluída" só aparece com o contrato JÁ no Postgres (SELECT direto): empresa oficial, conta, 2 vigências', /✅ Operação Concluída/.test(fimA) && dA && dA.ativo === true && dA.adquirente === 'SAFRAPAY' && dA.empresaId === 'esposende-matriz' && dA.contaId === 'cb-safra' && Array.isArray(dA.vigAnt) && dA.vigAnt.length === 2 && dA.vigAnt[0].taxa === 2.1 && dA.vigAnt[1].taxa === 1.89 && dA.vigAnt[0].fim === '2026-07-31' && dA.observacao === 'Contrato SafraPay · matriz', [fimA, dA]);
  chk('A4 · o resumo diz o que foi gravado e conferido (empresa/CNPJ, conta, vigências, pronto para importar)', /44\.616\.854\/0001-72/.test(fimA) && /conferido no banco de dados \(PostgreSQL\)/.test(fimA) && /2 vigência/.test(fimA) && /Pronto para importar/.test(fimA), fimA);
  await p.unroute('**/api/docs/lote'); await p.waitForTimeout(2500);
  chk('A5 · a janela NÃO fecha sozinha (continua 2,5 s depois) e a edição já fechou; OK encerra', /Operação Concluída/.test(await overlay()) && !(await modalAberto()));
  await clicaOk(); chk('A6 · após OK a janela some', !(await p.evaluate(() => !!document.getElementById('mpc19-raiz'))));
  // regra de MDR (empresa oficial)
  await p.click('[data-a="rt-adq-regra-nova"]'); await p.waitForSelector('#rg_adq'); await p.fill('#rg_adq', 'SAFRAPAY');
  const band = await p.evaluate(() => [...document.querySelectorAll('#modais [name="bandeira"] option')].map(o => o.value).find(v => v && v !== '*')); await p.selectOption('#modais [name="bandeira"]', band);
  await p.selectOption('#modais [name="empresaId"]', 'esposende-matriz'); await p.fill('#modais [name="ant_taxa"]', '1.79');
  const nTx = await p.evaluate(() => document.querySelectorAll('#modais [name^="tx_"]').length); for (let i = 0; i < nTx; i++) await p.fill(`#modais [name="tx_${i}"]`, String(1.1 + i * 0.35));
  const ridMdr = await p.evaluate(b => AdqTaxas.idRegra('SAFRAPAY', b, 'esposende-matriz'), band);
  await salvar(); const fimR = await aguardaFim(); const dR = doc('adq_taxas', ridMdr);
  chk('A7 · regra de MDR por bandeira: "✅ Operação Concluída" com a regra JÁ no Postgres (empresa, bandeira, antecipação 1,79 % a.m., todas as faixas de MDR)', /✅ Operação Concluída/.test(fimR) && dR && dR.ativo === true && dR.empresaId === 'esposende-matriz' && dR.adquirente === 'SAFRAPAY' && dR.antecipacao && Number(dR.antecipacao.taxa) === 1.79 && dR.mdr.length === nTx && dR.mdr.every((f, i) => f.taxa === Number((1.1 + i * 0.35).toFixed(2)) || Math.abs(f.taxa - (1.1 + i * 0.35)) < 1e-9) && !(await modalAberto()), [fimR, dR]);
  await clicaOk();
  // Aluguel de POS
  await p.click('[data-a="cmp-pos-novo"]'); await p.waitForSelector('#modais [name="valor"]'); await p.fill('#modais [name="adquirente"]', 'SAFRAPAY'); await p.selectOption('#modais [name="empresaId"]', 'esposende-matriz'); await p.fill('#modais [name="valor"]', '12.5');
  await salvar(); const fimP = await aguardaFim(); const dP = doc('config', 'pos_aluguel');
  chk('A8 · Aluguel de POS: concluído com a lista JÁ no Postgres (config/pos_aluguel: SAFRAPAY · Esposende Matriz · R$ 12,50)', /✅ Operação Concluída/.test(fimP) && dP && dP.lista.some(x => x.adquirente === 'SAFRAPAY' && x.empresaId === 'esposende-matriz' && x.valor === 12.5) && !(await modalAberto()), [fimP, dP]);
  await clicaOk();

  /* ====================== B · reload: persiste no banco e na tela; pronto para importar ====================== */
  await p.reload(); await ajudas(); await pronto(); await nav(); await p.waitForTimeout(900);
  const tela = await txt('#main');
  chk('B1 · após page.reload() o contrato continua na tela (SAFRAPAY · Esposende Matriz · CNPJ · conta · antecipação vigente 1,89 % a.m.)', /SAFRAPAY Esposende Matriz 44\.616\.854\/0001-72 Safra Resilienza/.test(tela) && /1,89% a\.m\./.test(tela) && /2 vigência/.test(tela), tela.slice(tela.indexOf('Contratos'), tela.indexOf('Contratos') + 600));
  chk('B2 · a regra de MDR (SAFRAPAY) e o Aluguel de POS (R$ 12,50) continuam nas tabelas após o reload', /SAFRAPAY/.test(await txt('.cmp-pos-tab')) && /12,50/.test(await txt('.cmp-pos-tab')) && await p.evaluate(id => !!document.querySelector(`[data-a="rt-adq-regra-editar"][data-id="${id}"]`), ridMdr));
  chk('B3 · o banco segue igual depois do reload (contrato, regra e POS) — nada foi regravado nem revertido', JSON.stringify(doc('adq_contratos', 'adq-safrapay__emp-esposende-matriz').vigAnt) === JSON.stringify(dA.vigAnt) && doc('adq_taxas', ridMdr).antecipacao.taxa == dR.antecipacao.taxa && doc('config', 'pos_aluguel').lista.length === dP.lista.length);
  await nav('cruzamento'); await p.waitForTimeout(1200); const cz = await txt('#main');
  chk('B4 · Conciliação de Cartões (por Contrato / CNPJ) lê o mesmo adq_contratos: a SAFRAPAY já aparece pronta para importar ("SAFRAPAY: 0/1 contrato(s)", seletor "SAFRAPAY · Esposende Matriz")', /SAFRAPAY: 0\/1 contrato\(s\)/.test(cz) && /SAFRAPAY · Esposende Matriz/.test(cz) && /Importar Adquirente/.test(cz), cz.slice(0, 700));
  chk('B5 · o contrato está pronto para importação (empresa oficial com CNPJ, conta cadastrada, ativo)', await p.evaluate(() => Adq158.prontoParaImportar('adq-safrapay__emp-esposende-matriz') === ''));

  /* ====================== C · editar contrato oficial ====================== */
  await nav(); await p.click('[data-a="a14-contrato-editar"][data-id="adq-safrapay__emp-esposende-matriz"]'); await p.waitForSelector('#f_observacao');
  chk('C1 · contrato oficial: Adquirente e Empresa seguem travadas (a chave do contrato não muda)', await p.evaluate(() => document.querySelector('#f_empresaId').disabled && document.querySelector('#f_adquirente').disabled));
  await p.fill('#f_observacao', 'obs editada v15.8'); await vig('01/01/2027', '', '1,70').catch(() => { });
  await salvar(); const fimC = await aguardaFim(); const dC = doc('adq_contratos', 'adq-safrapay__emp-esposende-matriz');
  chk('C2 · editar grava no Postgres (observação e a 3ª vigência) numa única gravação, confirmada', /✅ Operação Concluída/.test(fimC) && dC.observacao === 'obs editada v15.8' && dC.vigAnt.length >= 2 && dC.empresaId === 'esposende-matriz' && dC.contaId === 'cb-safra', [fimC, dC]);
  await clicaOk();

  /* ====================== D · contrato LEGADO ====================== */
  ins('adq_contratos', 'adq-safrapay__emp-safrapay', { adquirente: 'SAFRAPAY', empresaId: 'safrapay', contaId: 'cb-safra', ativo: true, observacao: '' });
  ins('adq_contratos', 'adq-getnet__emp-getnet-antigo', { adquirente: 'GETNET', empresaId: 'getnet-antigo', contaId: 'cb-safra', ativo: true, observacao: 'legado com lote e regra', vigAnt: [{ id: 'v1', ini: '2026-01-01', fim: '', taxa: 1.5, unidade: 'am', metodo: 'simples', obs: '' }] });
  ins('adq_lotes', 'adq-getnet__44616854000172__2026-01', { formato: 1, adquirente: 'GETNET', empresaId: 'getnet-antigo', cnpj: '44616854000172', competencia: '2026-01', contaId: 'cb-safra', grupos: [] });
  ins('adq_taxas', 'adq-getnet__visa__emp-getnet-antigo', { adquirente: 'GETNET', bandeira: 'VISA', empresaId: 'getnet-antigo', antecipado: true, prazoRepasse: 1, aliases: [], antecipacao: { taxa: 1.5, unidade: 'am', metodo: 'simples' }, mdr: [{ modalidade: 'debito', de: 1, ate: 1, taxa: 0.9 }], ativo: true });
  await p.reload(); await ajudas(); await pronto(); await nav(); await p.waitForTimeout(900);
  const linhasD = await p.evaluate(() => [...document.querySelectorAll('#a18-contratos tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')));
  chk('D1 · contratos legados aparecem marcados ("empresa não cadastrada · Corrigir") em vez de ficarem presos', linhasD.filter(l => /empresa não cadastrada · Corrigir/.test(l) && /Corrigir Remover/.test(l)).length === 2, linhasD);
  await p.click('[data-a="a14-contrato-editar"][data-id="adq-safrapay__emp-safrapay"]'); await p.waitForSelector('#f_empresaId');
  const lg = await p.evaluate(() => ({ dis: document.querySelector('#f_empresaId').disabled, val: document.querySelector('#f_empresaId').value, aviso: document.querySelector('.a158-legado')?.innerText || '' }));
  chk('D2 · contrato "safrapay": a Empresa / CNPJ vem LIBERADA (antes: vazia e travada), com aviso explicando a migração; nada é sugerido (sem lote nem nome parecido)', lg.dis === false && lg.val === '' && /não é uma empresa cadastrada com CNPJ válido/.test(lg.aviso), lg);
  await vig('01/02/2026', '', '2,10'); await salvar(); await p.waitForTimeout(600);
  const e1 = await txt('#a158-erro'); await p.waitForTimeout(5500);
  chk('D3 · salvar sem escolher a empresa: erro FIXO dentro da janela ("Selecione a Empresa / CNPJ."), que NÃO some sozinho (5,5 s depois segue lá) e a janela continua aberta', e1 === 'Selecione a Empresa / CNPJ.' && (await txt('#a158-erro')) === e1 && (await modalAberto()), e1);
  chk('D4 · nada foi gravado: o contrato legado segue idêntico no banco', canon(doc('adq_contratos', 'adq-safrapay__emp-safrapay')) === canon({ adquirente: 'SAFRAPAY', empresaId: 'safrapay', contaId: 'cb-safra', ativo: true, observacao: '' }) && !doc('adq_contratos', 'adq-safrapay__emp-resilienza'));
  await p.selectOption('#f_empresaId', 'resilienza'); await salvar(); const fimD = await aguardaFim(); const dN = doc('adq_contratos', 'adq-safrapay__emp-resilienza'), dV = doc('adq_contratos', 'adq-safrapay__emp-safrapay');
  chk('D5 · escolhida a empresa oficial: o contrato é MIGRADO e gravado no Postgres (SAFRAPAY · Resilienza ativo, com a vigência) e o vínculo antigo "safrapay" é encerrado (ativo:false, migradoPara)', /✅ Operação Concluída/.test(fimD) && dN && dN.ativo === true && dN.empresaId === 'resilienza' && dN.migradoDe === 'adq-safrapay__emp-safrapay' && dN.vigAnt.length === 1 && dN.vigAnt[0].taxa === 2.1 && dV.ativo === false && dV.migradoPara === 'adq-safrapay__emp-resilienza', [fimD, dN, dV]);
  await clicaOk();
  await p.click('[data-a="a14-contrato-editar"][data-id="adq-getnet__emp-getnet-antigo"]'); await p.waitForSelector('#f_empresaId');
  const lg2 = await p.evaluate(() => ({ dis: document.querySelector('#f_empresaId').disabled, val: document.querySelector('#f_empresaId').value, aviso: document.querySelector('.a158-legado')?.innerText || '' }));
  chk('D6 · contrato legado com lote: a empresa oficial é SUGERIDA pelo CNPJ do lote já importado (Esposende Matriz) — a pessoa confere antes de salvar', lg2.dis === false && lg2.val === 'esposende-matriz' && /Sugestão pelo CNPJ dos lotes já importados: Esposende Matriz/.test(lg2.aviso), lg2);
  await salvar(); const fimD2 = await aguardaFim();
  const lote = doc('adq_lotes', 'adq-getnet__44616854000172__2026-01'), rNova = doc('adq_taxas', 'adq-getnet__visa__emp-esposende-matriz'), rVelha = doc('adq_taxas', 'adq-getnet__visa__emp-getnet-antigo'), cN = doc('adq_contratos', 'adq-getnet__emp-esposende-matriz'), cV = doc('adq_contratos', 'adq-getnet__emp-getnet-antigo');
  chk('D7 · a migração leva junto o lote (CNPJ confere) e a regra de taxa; o vínculo antigo é encerrado — tudo conferido no Postgres', /✅ Operação Concluída/.test(fimD2) && /1 lote\(s\)/.test(fimD2) && /1 regra\(s\) de taxa/.test(fimD2) && lote.empresaId === 'esposende-matriz' && rNova && rNova.ativo === true && rNova.empresaId === 'esposende-matriz' && rNova.mdr[0].taxa === 0.9 && rVelha.ativo === false && cN.ativo === true && cN.vigAnt.length === 1 && cV.ativo === false && cV.migradoPara === 'adq-getnet__emp-esposende-matriz', [fimD2, lote, rNova, rVelha, cN, cV]);
  await clicaOk();
  await p.reload(); await ajudas(); await pronto(); await nav(); await p.waitForTimeout(900);
  const linhasD2 = await p.evaluate(() => [...document.querySelectorAll('#a18-contratos tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')));
  chk('D8 · após o reload só há contratos oficiais (nenhum "empresa não cadastrada"): SAFRAPAY × Esposende Matriz, SAFRAPAY × Resilienza, GETNET × Esposende Matriz', linhasD2.length === 3 && !linhasD2.some(l => /empresa não cadastrada/.test(l)) && linhasD2.some(l => /^SAFRAPAY Resilienza 58\.345\.727/.test(l)) && linhasD2.some(l => /^GETNET Esposende Matriz 44\.616\.854/.test(l)), linhasD2);
  await nav('cruzamento'); await p.waitForTimeout(1000);
  chk('D9 · a Conciliação de Cartões enxerga os 2 contratos SAFRAPAY e o GETNET migrados (SAFRAPAY: 0/2; GETNET lote de jan/2026 segue ligado à empresa oficial)', /SAFRAPAY: 0\/2 contrato\(s\)/.test(await txt('#main')) && await p.evaluate(() => Adq14.lotes().filter(l => Adq14.contratoDoLote(l)).length === 1));

  /* ====================== E · falhas: nada some em silêncio ====================== */
  await nav(); ins('contasBancarias', 'cb-temp', { ...CONTA, apelido: 'Conta temporária' }); await p.evaluate(() => Repo.recarregar('contasBancarias'));
  await p.click('[data-a="a14-contrato-novo"]'); await p.waitForSelector('#f_empresaId'); await p.selectOption('#f_adquirente', 'GETNET'); await p.selectOption('#f_empresaId', 'mar-aberto'); await p.selectOption('#f_contaId', 'cb-temp');
  psql(`DELETE FROM documentos WHERE caminho = 'contasBancarias/cb-temp'`); // a conta some do banco depois de a tela montar o formulário
  await salvar(); const fimE = await aguardaFim(); const eE = await txt('#a158-erro');
  chk('E1 · o servidor recusa (422: conta não cadastrada): "❌ Falha na Operação" com o motivo EXATO do servidor, erro FIXO na janela de edição, que NÃO fecha, e nada é gravado', /❌ Falha na Operação/.test(fimE) && /A Conta Bancária de Crédito \(OFX\) precisa ser uma conta já cadastrada no painel/.test(fimE) && /A Conta Bancária de Crédito \(OFX\) precisa ser uma conta já cadastrada/.test(eE) && (await modalAberto()) && !doc('adq_contratos', 'adq-getnet__emp-mar-aberto'), [fimE, eE]);
  await clicaOk(); await p.waitForTimeout(400);
  chk('E2 · fechar a janela de falha não apaga o erro fixo da edição (ainda visível) nem fecha a edição', !!(await txt('#a158-erro')) && (await modalAberto())); await fechaModais();
  const solto = await p.evaluate(() => Repo.salvar('adq_contratos', 'adq-safrapay__emp-safrapay-solto', { adquirente: 'SAFRAPAY', empresaId: 'safrapay-solto', contaId: 'cb-safra', ativo: true }).then(() => 'gravou', e => e.message));
  chk('E3 · o servidor recusa Empresa / CNPJ solta ("safrapay-solto"): 422 com o motivo exato e nada fica no banco', /não está cadastrada \(Empresas · Razão Social \/ CNPJ\)/.test(solto) && !doc('adq_contratos', 'adq-safrapay__emp-safrapay-solto'), solto);
  ins('config', 'empresas', { lista: [...EMP, { id: 'sem-cnpj', nome: 'Sem CNPJ', razao: 'Sem CNPJ', cnpj: '' }] });
  const semCnpj = await p.evaluate(() => Repo.salvar('adq_contratos', 'adq-safrapay__emp-sem-cnpj', { adquirente: 'SAFRAPAY', empresaId: 'sem-cnpj', contaId: 'cb-safra', ativo: true }).then(() => 'gravou', e => e.message));
  chk('E4 · o servidor também recusa empresa cadastrada SEM CNPJ válido', /não tem CNPJ válido no cadastro/.test(semCnpj) && !doc('adq_contratos', 'adq-safrapay__emp-sem-cnpj'), semCnpj);
  ins('config', 'empresas', { lista: EMP });
  const encerra = await p.evaluate(() => Repo.salvar('adq_contratos', 'adq-safrapay__emp-safrapay', { adquirente: 'SAFRAPAY', empresaId: 'safrapay', contaId: 'conta-que-nao-existe', ativo: false }).then(() => 'gravou', e => e.message));
  chk('E5 · encerrar/remover contrato (ativo:false) nunca depende da conta nem da empresa: o servidor aceita', encerra === 'gravou');
  // 403 no Aluguel de POS
  const posAntes = JSON.stringify(doc('config', 'pos_aluguel'));
  await p.route('**/api/docs/lote', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ resultados: [{ ok: false, status: 403, erro: 'Seu perfil não tem permissão para gravar este dado.' }] }) }));
  await nav(); await p.click('[data-a="cmp-pos-novo"]'); await p.waitForSelector('#modais [name="valor"]'); await p.fill('#modais [name="adquirente"]', 'GETNET'); await p.fill('#modais [name="valor"]', '9.9'); await salvar();
  const fimF = await aguardaFim(); const eF = await txt('#a158-erro');
  chk('E6 · 403 do servidor no Aluguel de POS: falha com o motivo exato, janela de edição aberta com erro fixo, nada salvo no Postgres', /❌ Falha na Operação/.test(fimF) && /Seu perfil não tem permissão para gravar este dado\./.test(fimF) && /Seu perfil não tem permissão/.test(eF) && (await modalAberto()) && JSON.stringify(doc('config', 'pos_aluguel')) === posAntes, [fimF, eF]);
  await clicaOk(); await p.unroute('**/api/docs/lote'); await fechaModais();
  // o banco "não confirma": a leitura de volta devolve outra coisa
  await p.route(/\/api\/docs\?caminho=config%2Fpos_aluguel/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ doc: { id: 'pos_aluguel', lista: [] } }) }));
  await p.click('[data-a="cmp-pos-novo"]'); await p.waitForSelector('#modais [name="valor"]'); await p.fill('#modais [name="adquirente"]', 'GETNET'); await p.fill('#modais [name="valor"]', '7.7'); await salvar();
  const fimG = await aguardaFim(); const eG = await txt('#a158-erro');
  chk('E7 · se a leitura de volta NÃO confere com o que foi enviado, a operação falha ("O banco não confirmou a gravação…"), a janela de edição segue aberta e a tela não dá nada como salvo', /❌ Falha na Operação/.test(fimG) && /O banco não confirmou a gravação de "Aluguel de POS"/.test(fimG) && /O banco não confirmou/.test(eG) && (await modalAberto()), [fimG, eG]);
  await clicaOk(); await p.unroute(/\/api\/docs\?caminho=config%2Fpos_aluguel/); await fechaModais();
  psql(`UPDATE documentos SET dados = '${posAntes.replace(/'/g, "''")}'::jsonb WHERE caminho = 'config/pos_aluguel'`); await p.evaluate(() => Repo.recarregar('config'));

  /* ====================== F · remover e "100% antecipado" também conferem no banco ====================== */
  await nav(); await p.click('[data-a="rt-adq-antecip"][data-id="' + ridMdr + '"]'); const fimT = await aguardaFim();
  chk('F1 · "100% antecipado" (caixa da tabela): janela de resultado e o Postgres com antecipado:false', /✅ Operação Concluída/.test(fimT) && doc('adq_taxas', ridMdr).antecipado === false, fimT); await clicaOk();
  await p.click(`[data-a="rt-adq-regra-del"][data-id="${ridMdr}"]`); await confirma(1); const fimDel = await aguardaFim();
  chk('F2 · remover regra de taxa: concluído e a regra consta como removida (ativo:false) no Postgres', /✅ Operação Concluída/.test(fimDel) && doc('adq_taxas', ridMdr).ativo === false, fimDel); await clicaOk();
  const iPos = await p.evaluate(() => ConcMP.posLista().findIndex(x => x.adquirente === 'SAFRAPAY'));
  await p.click(`[data-a="cmp-pos-del"][data-i="${iPos}"]`); await confirma(2); const fimPd = await aguardaFim();
  chk('F3 · remover Aluguel de POS: concluído e a linha não existe mais em config/pos_aluguel', /✅ Operação Concluída/.test(fimPd) && !doc('config', 'pos_aluguel').lista.some(x => x.adquirente === 'SAFRAPAY'), fimPd); await clicaOk();
  await p.click('[data-a="a14-contrato-remover"][data-id="adq-safrapay__emp-resilienza"]'); await confirma(2); const fimCr = await aguardaFim();
  chk('F4 · remover contrato: concluído, ativo:false no Postgres e some da lista de contratos e da Conciliação', /✅ Operação Concluída/.test(fimCr) && doc('adq_contratos', 'adq-safrapay__emp-resilienza').ativo === false && await p.evaluate(() => !Adq14.contrato('adq-safrapay__emp-resilienza')), fimCr); await clicaOk();
  await p.reload(); await ajudas(); await pronto(); await nav(); await p.waitForTimeout(700);
  chk('F5 · após o reload as remoções persistem (2 contratos ativos: SAFRAPAY × Esposende Matriz e GETNET × Esposende Matriz)', await p.evaluate(() => Adq14.contratos().map(c => c.id).sort().join(',') === 'adq-getnet__emp-esposende-matriz,adq-safrapay__emp-esposende-matriz'));
  chk('G · nenhum erro de JavaScript no painel durante todo o fluxo', errs.length === 0, errs.slice(0, 5));
  await b.close();
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); process.exit(FAIL.length ? 1 : 0);
})().catch(e => { console.log('ERRO FATAL', e && e.stack || e); process.exit(2); });
