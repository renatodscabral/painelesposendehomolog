/* v15.9 · E2E — MÚLTIPLOS PROPRIETÁRIOS / RATEIO DO ALUGUEL + DECLARAÇÃO DE FATURAMENTO OFICIAL.
   Painel REAL (Chromium) + servidor REAL (Netlify Functions emuladas) + PostgreSQL REAL. Toda afirmação sobre o que foi gravado é conferida com um SELECT direto (psql), não pela tela.
     A) formulário do contrato: lista dinâmica de proprietários (+ Adicionar), rateio por %, faixa de soma, bloqueio quando não fecha 100,00%, gravação no Postgres;
     B) contrato antigo (um só locador) aparece como 1º proprietário com 100%; rateio por R$ (soma = aluguel, % equivalente gravado) e edição manual do aluguel preservando o %;
     C) reajustes: Recalcular por IPCA e por IGP-M (API do Banco Central simulada na página), % manual e a calculadora da ficha da loja — % idêntico, R$ somando o aluguel ao centavo, detalhe no histórico;
     D) ficha da loja (Contrato e Aluguel) e Projeção de Ocupação mostram o rateio; a sincronização grava o detalhe na projeção;
     E) Declaração de Faturamento: vendas diárias IMPORTADAS pelo importador real (xlsx) → Matriz consolidada, por CNPJ, ano-calendário com meta de dezembro sinalizada → A4 (logo, cabeçalho, tabela, assinaturas);
     F) permissões e casos de borda (sem Matriz marcada, sem a permissão do Ponto de Equilíbrio, CPF inválido).
   Uso: export NETLIFY_DB_URL=postgres://postgres@127.0.0.1:54329/painel_teste; bash tests/preparar-banco.sh; node tests/servidor-local.mjs 8890 &
        NODE_PATH=<node_modules> XLSX_PATH=<pasta do pacote xlsx> node tests/e2e-rateio-locadores-declaracao-159.cjs */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1800) : '')); };
const XLSX = require(process.env.XLSX_PATH || 'xlsx');
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const doc = (col, id) => { const t = psql(`SELECT dados::text FROM documentos WHERE colecao='${col}' AND doc_id='${id}'`); return t ? JSON.parse(t) : null; };
const ins = (col, id, d) => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('${col}/${id}','${col}','${id}','${JSON.stringify(d).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cts = n => Math.round(n * 100 + (n >= 0 ? 1e-7 : -1e-7));
const somaC = a => a.reduce((x, y) => x + cts(y), 0);
const sp = s => String(s).replace(/ /g, ' ');
const brl = n => sp(Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
/* gabarito independente (maiores restos), sem usar o motor do painel */
const reparte = (totalC, pcts) => { const U = pcts.map(p => Math.round(p * 1e6)), S = U.reduce((a, b) => a + b, 0); const base = U.map(u => Math.floor(totalC * u / S)), rest = U.map((u, i) => totalC * u / S - base[i]); let falta = totalC - base.reduce((a, b) => a + b, 0); [...rest.keys()].sort((a, b) => rest[b] - rest[a] || a - b).forEach(i => { if (falta > 0) { base[i]++; falta--; } }); return base; };
const r2 = n => Math.round(n * 100 + 1e-7) / 100;

const A = '44.616.854/0001-72', B = '58.345.727/0001-90', C = '13.474.335/0001-93';
const LOJAS = [
  { id: 'loja-031', codigo: '31', nome: 'MATRIZ CENTRO', tipo: 'RUA', cnpj: A, razaoSocial: 'ESPOSENDE CALCADOS LTDA', inscricaoEstadual: '0123456-78', endereco: 'Rua da Aurora, 100', bairro: 'Boa Vista', cidade: 'Recife', uf: 'PE', cep: '50050-000', ativa: true, matriz: true },
  { id: 'loja-032', codigo: '32', nome: 'MATRIZ SHOPPING', tipo: 'SHOPPING', cnpj: A, razaoSocial: 'ESPOSENDE CALCADOS LTDA', cidade: 'Recife', uf: 'PE', ativa: true },
  { id: 'loja-033', codigo: '33', nome: 'RESILIENZA 1', tipo: 'RUA', cnpj: B, razaoSocial: 'RESILIENZA COMERCIO LTDA', cidade: 'Olinda', uf: 'PE', ativa: true },
  { id: 'loja-034', codigo: '34', nome: 'MAR ABERTO 1', tipo: 'RUA', cnpj: C, razaoSocial: 'MAR ABERTO COMERCIO LTDA', cidade: 'Jaboatao', uf: 'PE', ativa: true },
  { id: 'loja-035', codigo: '35', nome: 'MAR ABERTO 2 (FECHADA)', tipo: 'RUA', cnpj: C, razaoSocial: 'MAR ABERTO COMERCIO LTDA', ativa: false },
];

(async () => {
  /* ---------- planilha de vendas diárias (formato do Importar Vendas) + gabarito, geradas aqui ---------- */
  let semente = 1590; const rnd = () => { semente |= 0; semente = (semente + 0x6D2B79F5) | 0; let t = Math.imul(semente ^ (semente >>> 15), 1 | semente); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const linhas = [['Filial', 'Tipo Loja', 'Data da Venda', 'Valor']], G = {}; // G[loja][AAAA-MM] = centavos
  const mesesPlan = ['2025-12', ...Array.from({ length: 11 }, (_, i) => '2026-' + String(i + 1).padStart(2, '0'))];
  for (const mk of mesesPlan) for (const cod of ['31', '32', '33', '34', '35']) {
    if (cod === '35' && mk > '2026-06') continue; if (cod === '33' && mk === '2026-02') continue;
    for (const dia of ['03', '10', '17', '24']) for (let k = 0; k < 2; k++) { const v = Math.round((900 + rnd() * 70000) * 100) / 100; linhas.push([cod, cod === '32' ? 'SHOPPING' : 'RUA', `${mk}-${dia}`, v]); const id = 'loja-0' + cod; ((G[id] ||= {})[mk] ||= 0); G[id][mk] += cts(v); }
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v159-')), fVend = path.join(tmp, 'VendasPorOperacao_159.xlsx');
  { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(linhas), 'Vendas'); fs.writeFileSync(fVend, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })); }
  const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', arq = f => ({ name: path.basename(f), mimeType: MIME, buffer: fs.readFileSync(f) });

  /* ---------- preparo do banco: cadastro das 5 lojas e 2 centros de custo (a semente traz 2 lojas fictícias, que saem) ---------- */
  psql("DELETE FROM documentos WHERE colecao IN ('lojas','rh_centros','contratos_locacao','lojas_faturamento','pe_simulador','aluguel_projecoes')");
  LOJAS.forEach(l => ins('lojas', l.id, l));
  ins('rh_centros', 'cc-031', { nome: '031 - MATRIZ CENTRO', codigo: '', status: 'ativo' }); ins('rh_centros', 'cc-032', { nome: '032 - MATRIZ SHOPPING', codigo: '', status: 'ativo' });

  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
  await p.route(/cdnjs/, r => { const u = r.request().url(); if (/xlsx\.full/.test(u)) return r.fulfill({ path: path.join(path.dirname(require.resolve((process.env.XLSX_PATH || 'xlsx') + '/package.json')), 'dist/xlsx.full.min.js'), contentType: 'application/javascript' }); if (/chart/i.test(u) && process.env.CHARTJS) return r.fulfill({ path: process.env.CHARTJS, contentType: 'application/javascript' }); return r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  const ajudas = () => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  const pronto = () => p.evaluate(() => __ate(() => Sessao.ativa && ['config', 'lojas', 'rh_centros', 'contratos_locacao', 'pe_simulador', 'lojas_faturamento'].every(c => Repo.prontas.has(c)), 90000));
  await p.goto(U); await ajudas();
  await enviar({ cpf: '529.982.247-25', senha: TEMP });
  if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) await enviar({ nova: NOVA, conf: NOVA });
  else if (await p.evaluate(() => !Sessao.ativa && !!document.querySelector('.login-form [name="senha"]'))) await enviar({ cpf: '529.982.247-25', senha: NOVA });
  await pronto();
  const LISTA = await p.evaluate(() => Object.fromEntries(Object.entries(Recursos.LISTA).map(([k, v]) => [k, v.versao]))), rec = {}; Object.keys(LISTA).forEach(k => { rec[k] = { ativo: true, versao: LISTA[k] }; }); rec._versao = 'v15.9';
  ins('config', 'recursos', rec); await p.reload(); await ajudas(); await pronto();

  const txt = sel => p.evaluate(s => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' '), sel);
  const toast = () => txt('#toast');
  const modalAberto = () => p.evaluate(() => !!document.querySelector('#modais .overlay'));
  const topo = '#modais > .overlay:last-child';
  const salvar = () => p.click(topo + ' footer .btn:last-child');
  const fechaModais = async () => { for (let i = 0; i < 8; i++) { const n = await p.evaluate(() => document.querySelectorAll('#modais .overlay').length); if (!n) break; await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1); o.querySelector('header [data-x]')?.click(); }); await p.waitForTimeout(200); } };
  const linhasP = () => p.locator(topo + ' [data-p159-linha]');
  const campoP = (i, k) => linhasP().nth(i).locator(`[data-p159="${k}"]`);
  const valorP = async (i, k) => (await campoP(i, k).inputValue());
  const lerLinhas = () => p.evaluate(() => [...document.querySelectorAll('#modais > .overlay:last-child [data-p159-linha]')].map(l => Object.fromEntries(['nome', 'documento', 'pix', 'pct', 'valor'].map(k => [k, l.querySelector(`[data-p159="${k}"]`).value]))));
  const somaTxt = () => txt(topo + ' [data-p159-soma]');
  const contratos = () => psql("SELECT doc_id FROM documentos WHERE colecao='contratos_locacao' ORDER BY doc_id").split('\n').filter(Boolean);

  /* ====================== A · formulário: vários proprietários, rateio em % ====================== */
  console.log('\n=== A · formulário do contrato: lista de proprietários e rateio por % ===');
  await p.evaluate(() => { App.ir('contratos'); });
  await p.waitForTimeout(800);
  await p.evaluate(() => Contratos.abrirForm(null, {}));
  await p.waitForSelector(topo + ' [data-p159-box]');
  const cab = await txt(topo + ' [data-p159-box]');
  chk('A1 · o formulário traz "Proprietários / Beneficiários do aluguel" com "+ Adicionar proprietário", o seletor de rateio (% | R$), uma linha inicial e NÃO duplica os campos Locador / CNPJ do locador', /Proprietários \/ Beneficiários do aluguel/i.test(cab) && /\+ Adicionar proprietário/i.test(cab) && (await linhasP().count()) === 1 && (await p.evaluate(() => document.querySelectorAll('#modais [name="locador"]').length)) === 1 && (await p.evaluate(() => document.querySelectorAll('#modais [name="locador_cnpj"]').length)) === 1 && (await p.locator(topo + ' [name="rateio_modo"]').inputValue()) === 'percentual' && /Nome \/ Razão Social/i.test(cab) && /Chave PIX/i.test(cab), cab.slice(0, 500));
  await p.selectOption(topo + ' #f_loja_id', 'cc-031'); await p.fill(topo + ' #f_valor_atual', '10000'); await p.fill(topo + ' #f_data_inicio', '2024-03-01'); await p.fill(topo + ' #f_data_vencimento', '2029-03-01');
  await p.selectOption(topo + ' #f_indice_reajuste', 'IPCA'); await p.fill(topo + ' #f_data_base_reajuste', '2026-03-01');
  await campoP(0, 'nome').fill('Maria Souza'); await campoP(0, 'documento').fill('529.982.247-25'); await campoP(0, 'pct').fill('50');
  await p.click(topo + ' [data-p159-add]'); const pct2 = await valorP(1, 'pct');
  chk('A2 · "+ Adicionar proprietário" cria a 2ª linha já sugerindo o que falta para 100% (50%) e leva o foco ao nome', (await linhasP().count()) === 2 && pct2 === '50' && (await p.evaluate(() => document.activeElement?.dataset?.p159)) === 'nome', pct2);
  await campoP(1, 'nome').fill('João Souza'); await campoP(1, 'documento').fill('111.444.777-35'); await campoP(1, 'pct').fill('30');
  await p.click(topo + ' [data-p159-add]'); await campoP(2, 'nome').fill('Imobiliária Mar Ltda'); await campoP(2, 'documento').fill(B); await campoP(2, 'pix').fill('imob@mar.com.br');
  const pct3 = await valorP(2, 'pct');
  chk('A3 · a 3ª linha já vem com os 20% que faltam; a coluna R$ é calculada pelo sistema (R$ 5.000,00 / 3.000,00 / 2.000,00 sobre o aluguel de R$ 10.000,00) e fica somente leitura', pct3 === '20' && [await valorP(0, 'valor'), await valorP(1, 'valor'), await valorP(2, 'valor')].join() === '5000.00,3000.00,2000.00' && (await campoP(0, 'valor').getAttribute('readonly')) !== null && (await campoP(0, 'pct').getAttribute('readonly')) === null);
  chk('A4 · faixa de soma verde "Soma: 100,00% · fecha"', /Soma: 100,00% · fecha/.test(await somaTxt()) && await p.evaluate(() => document.querySelector('#modais > .overlay:last-child [data-p159-soma]').classList.contains('ok')));
  await campoP(2, 'pct').fill('19,99');
  chk('A5 · mudou para 19,99%: a faixa fica vermelha e avisa "faltam 0,01%"', /faltam 0,01%/.test(await somaTxt()) && await p.evaluate(() => document.querySelector('#modais > .overlay:last-child [data-p159-soma]').classList.contains('bad')), await somaTxt());
  await salvar(); await p.waitForTimeout(500);
  chk('A6 · com a soma em 99,99% o contrato NÃO é salvo: a janela continua aberta, o aviso diz "precisa fechar exatamente 100,00%" e o Postgres não recebeu nada', (await modalAberto()) && /precisa fechar exatamente 100,00%/.test(await toast()) && contratos().length === 0, await toast());
  await campoP(2, 'pct').fill('20'); await salvar(); await p.waitForFunction(() => !document.querySelector('#modais .overlay'), null, { timeout: 15000 }); await p.waitForTimeout(600);
  const ids = contratos(); const d1 = ids.length === 1 ? doc('contratos_locacao', ids[0]) : null; const CT = ids[0];
  chk('A7 · fechando 100,00% o contrato é gravado no Postgres (SELECT direto): 3 proprietários com nome, documento, PIX, % e R$; rateio_modo = percentual; locador = nomes unidos; locador_cnpj = documento do 1º; sem campo auxiliar',
    d1 && d1.proprietarios.length === 3 && d1.proprietarios.map(x => x.nome).join() === 'Maria Souza,João Souza,Imobiliária Mar Ltda' && d1.proprietarios.map(x => x.pct).join() === '50,30,20' && d1.proprietarios.map(x => x.valor).join() === '5000,3000,2000' && d1.proprietarios[2].pix === 'imob@mar.com.br' && d1.proprietarios[2].documento === B
    && d1.rateio_modo === 'percentual' && d1.locador === 'Maria Souza / João Souza / Imobiliária Mar Ltda' && d1.locador_cnpj === '529.982.247-25' && d1.valor_atual === 10000 && d1.loja_ref === 'loja-031' && !('proprietarios_json' in d1), d1);

  /* ====================== B · contrato antigo, rateio por R$, edição do aluguel ====================== */
  console.log('\n=== B · contrato antigo (locador único), rateio por R$ e edição manual do aluguel ===');
  ins('contratos_locacao', 'ct-legado', { tipo: 'locacao', status: 'Ativo', loja_id: 'cc-032', loja_ref: 'loja-032', locador: 'Shopping Exemplo S/A', locador_cnpj: B, data_inicio: '2023-05-01', data_vencimento: '2028-05-01', indice_reajuste: 'IGP-M', valor_atual: 7777.77, data_base_reajuste: '2026-05-01', historico_reajustes: [] });
  await p.reload(); await ajudas(); await pronto(); await p.evaluate(() => App.ir('contratos')); await p.waitForTimeout(600);
  await p.evaluate(() => Contratos.abrirForm('ct-legado')); await p.waitForSelector(topo + ' [data-p159-box]');
  const L0 = await lerLinhas();
  chk('B1 · contrato antigo (um só `locador`) abre com UM proprietário: o locador, o CNPJ, 100% e R$ 7.777,77 (retrocompatível; nada foi alterado no banco só por abrir)', L0.length === 1 && L0[0].nome === 'Shopping Exemplo S/A' && L0[0].documento === B && L0[0].pct === '100' && L0[0].valor === '7777.77' && !('proprietarios' in doc('contratos_locacao', 'ct-legado')), L0);
  chk('B1 · com um só proprietário o botão de remover fica oculto (o contrato precisa de ao menos um)', await p.evaluate(() => document.querySelector('#modais > .overlay:last-child [data-p159-del]').hidden === true));
  await fechaModais();
  await p.evaluate(id => Contratos.abrirForm(id), CT); await p.waitForSelector(topo + ' [data-p159-box]');
  chk('B2 · editar o contrato salvo: as 3 linhas voltam com nome, documento, PIX, % e R$ exatamente como gravados', JSON.stringify(await lerLinhas()) === JSON.stringify([{ nome: 'Maria Souza', documento: '529.982.247-25', pix: '', pct: '50', valor: '5000.00' }, { nome: 'João Souza', documento: '111.444.777-35', pix: '', pct: '30', valor: '3000.00' }, { nome: 'Imobiliária Mar Ltda', documento: B, pix: 'imob@mar.com.br', pct: '20', valor: '2000.00' }]), await lerLinhas());
  await p.selectOption(topo + ' [data-p159-modo]', 'valor');
  chk('B3 · trocar o rateio para R$: o campo R$ passa a ser editável e o % vira somente leitura, já com o valor equivalente (50 / 30 / 20)', (await campoP(0, 'valor').getAttribute('readonly')) === null && (await campoP(0, 'pct').getAttribute('readonly')) !== null && (await valorP(0, 'pct')) === '50' && (await valorP(1, 'pct')) === '30' && (await valorP(2, 'pct')) === '20' && /fecha o aluguel/.test(await somaTxt()), await somaTxt());
  await campoP(0, 'valor').fill('5500');
  chk('B4 · em R$ a soma precisa fechar o Aluguel Mínimo / Fixo Atual: R$ 5.500 + 3.000 + 2.000 = R$ 10.500 avisa "passam R$ 500,00" e o % equivalente é recalculado na tela', /passam R\$\s?500,00/.test(sp(await somaTxt())) && (await valorP(0, 'pct')) === '52.381', sp(await somaTxt()));
  await salvar(); await p.waitForTimeout(500);
  chk('B4 · R$ que não fecha o aluguel NÃO salva (janela aberta, aviso "precisa fechar o aluguel mínimo / fixo atual")', (await modalAberto()) && /precisa fechar o aluguel mínimo \/ fixo atual/.test(sp(await toast())) && doc('contratos_locacao', CT).rateio_modo === 'percentual', sp(await toast()));
  await campoP(0, 'valor').fill('5000');
  await p.fill(topo + ' #f_valor_atual', '12000');
  chk('B5 · edição manual do aluguel (R$ 10.000 → R$ 12.000) em modo R$: o % de cada um é mantido (50/30/20) e os R$ são refeitos (6.000 / 3.600 / 2.400), a soma fecha', [await valorP(0, 'valor'), await valorP(1, 'valor'), await valorP(2, 'valor')].join() === '6000.00,3600.00,2400.00' && [await valorP(0, 'pct'), await valorP(1, 'pct'), await valorP(2, 'pct')].join() === '50,30,20' && /fecha o aluguel/.test(await somaTxt()));
  await salvar(); await p.waitForFunction(() => !document.querySelector('#modais .overlay'), null, { timeout: 15000 }); await p.waitForTimeout(600);
  const d2 = doc('contratos_locacao', CT);
  chk('B6 · gravado: rateio_modo = valor, aluguel R$ 12.000, % 50/30/20 e R$ 6.000 / 3.600 / 2.400 (Postgres)', d2.rateio_modo === 'valor' && d2.valor_atual === 12000 && d2.proprietarios.map(x => x.pct).join() === '50,30,20' && d2.proprietarios.map(x => x.valor).join() === '6000,3600,2400', d2.proprietarios);
  await p.evaluate(id => Contratos.abrirForm(id), CT); await p.waitForSelector(topo + ' [data-p159-box]');
  await p.selectOption(topo + ' [data-p159-modo]', 'percentual'); await campoP(1, 'pct').fill('33,3333'); await campoP(0, 'pct').fill('33,3333'); await campoP(2, 'pct').fill('33,3334');
  await salvar(); await p.waitForFunction(() => !document.querySelector('#modais .overlay'), null, { timeout: 15000 }); await p.waitForTimeout(600);
  const d3 = doc('contratos_locacao', CT), esp3 = reparte(1200000, [33.3333, 33.3333, 33.3334]);
  chk('B7 · de volta ao rateio por %, 33,3333 / 33,3333 / 33,3334 sobre R$ 12.000,00: os R$ somam exatamente R$ 12.000,00 e batem com o gabarito de maiores restos (' + esp3.map(x => x / 100).join(' / ') + ')', d3.rateio_modo === 'percentual' && d3.proprietarios.map(x => x.pct).join() === '33.3333,33.3333,33.3334' && d3.proprietarios.map(x => cts(x.valor)).join() === esp3.join() && somaC(d3.proprietarios.map(x => x.valor)) === 1200000, d3.proprietarios);

  /* ====================== C · reajustes: o rateio contratado se mantém ====================== */
  console.log('\n=== C · reajustes (IPCA, IGP-M, % manual, calculadora da ficha, edição) ===');
  const PCTS = [33.3333, 33.3333, 33.3334];
  /* API do Banco Central simulada NA PÁGINA: série 433 (IPCA) e 189 (IGP-M), variação mensal determinística; o gabarito abaixo recalcula tudo por conta própria */
  await p.evaluate(() => {
    IndicesBCB.limpar();
    IndicesBCB.fetcher = async url => {
      const serie = Number(/sgs\.(\d+)\//.exec(url)[1]), [, m1, y1] = /dataInicial=(\d\d)\/(\d\d)\/(\d{4})/.exec(url).slice(0, 4).map((x, i) => i ? x : x), mi = /dataInicial=\d\d\/(\d\d)\/(\d{4})/.exec(url), mf = /dataFinal=\d\d\/(\d\d)\/(\d{4})/.exec(url);
      const out = []; let y = +mi[2], m = +mi[1]; while (y < +mf[2] || (y === +mf[2] && m <= +mf[1])) { out.push({ data: `01/${String(m).padStart(2, '0')}/${y}`, valor: String((((y * 12 + m) * 7 + serie) % 13) / 10 + 0.1) }); if (++m > 12) { m = 1; y++; } }
      return { ok: true, status: 200, json: async () => out };
    };
  });
  const serieMes = (serie, ym) => { const [y, m] = ym.split('-').map(Number); return (((y * 12 + m) * 7 + serie) % 13) / 10 + 0.1; };
  const janela = db => { const [y, m] = db.split('-').map(Number); return Array.from({ length: 12 }, (_, i) => { const d = new Date(y, m - 1 - 12 + i, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }); };
  const novoValor = (val, pcts) => { let f = 1; pcts.forEach(x => { f *= 1 + x / 100; }); const acum = r2((f - 1) * 100); return { acum, novo: r2(val * (1 + acum / 100)) }; };
  const aguardaCalc = () => p.waitForSelector('#rjArea .rj-card.novo', { timeout: 20000 });
  const confirmaReaj = async () => { await p.click(topo + ' footer .btn:last-child'); await p.waitForFunction(() => !document.querySelector('#modais .overlay'), null, { timeout: 20000 }); await p.waitForTimeout(700); };
  const conferirReajuste = (rotulo, antes, depois, novoEsp, nHist, ult) => {
    const h = depois.historico_reajustes[depois.historico_reajustes.length - 1], esp = reparte(cts(novoEsp), PCTS);
    chk(rotulo + ' · aluguel ' + brl(antes.valor_atual) + ' → ' + brl(novoEsp) + ' (gabarito independente); o % de cada proprietário continua IDÊNTICO (33,3333 / 33,3333 / 33,3334)', depois.valor_atual === novoEsp && depois.proprietarios.map(x => x.pct).join() === PCTS.join() && depois.historico_reajustes.length === nHist, { valor: depois.valor_atual, novoEsp, p: depois.proprietarios });
    chk(rotulo + ' · o R$ de cada um foi refeito e SOMA o novo aluguel ao centavo, igual ao gabarito de maiores restos (' + esp.map(x => x / 100).join(' / ') + ')', depois.proprietarios.map(x => cts(x.valor)).join() === esp.join() && somaC(depois.proprietarios.map(x => x.valor)) === cts(novoEsp), depois.proprietarios.map(x => x.valor));
    chk(rotulo + ' · o histórico de reajustes (Postgres) ganhou 1 linha com o detalhe por proprietário: nome · % · de → para (de = R$ antes; para = R$ depois; soma bate com o aluguel)', Array.isArray(h.rateio) && h.rateio.length === 3 && h.rateio.every((x, i) => x.nome === antes.proprietarios[i].nome && x.pct === PCTS[i] && x.de === antes.proprietarios[i].valor && x.para === depois.proprietarios[i].valor) && somaC(h.rateio.map(x => x.de)) === cts(antes.valor_atual) && somaC(h.rateio.map(x => x.para)) === cts(novoEsp) && h.de === antes.valor_atual && h.para === novoEsp && (!ult || h.indice === ult.indice), h);
  };
  /* C1 · Recalcular por IPCA */
  let antes = doc('contratos_locacao', CT);
  await p.evaluate(id => Reajustes11.abrir(id), CT); await aguardaCalc();
  let esperado = novoValor(antes.valor_atual, janela(antes.data_base_reajuste).map(ym => serieMes(433, ym)));
  chk('C1 · Recalcular (IPCA, série 433 do Banco Central simulada): a prévia mostra o acumulado ' + esperado.acum + '% e o novo valor ' + brl(esperado.novo), sp(await txt(topo + ' #rjArea')).includes(brl(esperado.novo)) && sp(await txt(topo + ' #rjArea')).includes(String(esperado.acum).replace('.', ',') + '%'), sp(await txt(topo + ' #rjArea')).slice(0, 300));
  await confirmaReaj(); let depois = doc('contratos_locacao', CT);
  conferirReajuste('C1 IPCA', antes, depois, esperado.novo, 1, { indice: 'IPCA' });
  /* C2 · Recalcular por IGP-M (outro índice, outra série, próxima data-base) */
  await p.evaluate(async id => { const x = { ...ContratosLocacao.get(id) }; delete x.id; x.indice_reajuste = 'IGP-M'; await ContratosLocacao.salvar(id, x, 'teste: troca o índice'); }, CT); await p.waitForTimeout(600);
  antes = doc('contratos_locacao', CT);
  chk('C2 · trocar o índice do contrato (sem mexer no aluguel) não mexe no rateio: mesmos % e mesmos R$', antes.indice_reajuste === 'IGP-M' && JSON.stringify(antes.proprietarios) === JSON.stringify(depois.proprietarios) && antes.historico_reajustes.length === 1, antes.proprietarios);
  await p.evaluate(id => Reajustes11.abrir(id), CT); await aguardaCalc();
  esperado = novoValor(antes.valor_atual, janela(antes.data_base_reajuste).map(ym => serieMes(189, ym)));
  chk('C2 · a janela mostra o histórico do reajuste anterior com a linha "Rateio:" por proprietário (nome, %, de → para)', await p.evaluate(() => { const t = document.querySelector('#modais > .overlay:last-child #rjArea').textContent; return /Rateio:\s*Maria Souza 33,33% · R\$\s?[\d.,]+ → R\$\s?[\d.,]+ \| João Souza/.test(t.replace(/ /g, ' ')); }));
  await confirmaReaj(); depois = doc('contratos_locacao', CT);
  conferirReajuste('C2 IGP-M', antes, depois, esperado.novo, 2, { indice: 'IGP-M' });
  /* C3 · % manual (o botão Recalcular com o campo "% manual") */
  antes = depois;
  await p.evaluate(id => Reajustes11.abrir(id), CT); await aguardaCalc(); await p.fill(topo + ' #rjMan', '4,75'); await p.waitForTimeout(900);
  const nm = r2(antes.valor_atual * 1.0475);
  chk('C3 · % manual 4,75%: a prévia mostra ' + brl(nm), sp(await txt(topo + ' #rjArea')).includes(brl(nm)), sp(await txt(topo + ' #rjArea')).slice(0, 300));
  await confirmaReaj(); depois = doc('contratos_locacao', CT);
  conferirReajuste('C3 manual', antes, depois, nm, 3, { indice: 'IGP-M' });
  chk('C3 · a origem do reajuste é registrada como manual', depois.historico_reajustes[2].fonte === 'manual' && depois.historico_reajustes[0].fonte === 'BCB' && depois.historico_reajustes[1].fonte === 'BCB');
  /* C4 · calculadora de reajuste da ficha da loja (Gestão de Lojas › Contrato e Aluguel) */
  antes = depois;
  await p.evaluate(() => { Lojas.ui.sel = 'loja-031'; Lojas.ui.aba = 'contrato'; Lojas.ui.calc = { pct: '', data: '' }; App.ir('lojas'); App.render(); });
  await p.waitForSelector('#calcPct'); await p.fill('#calcPct', '3,5'); await p.waitForTimeout(300);
  await p.click('[data-a="lj-aplicar-reajuste"]'); await p.waitForSelector(topo + ' footer .btn:last-child'); await p.click(topo + ' footer .btn:last-child'); await p.waitForFunction(() => !document.querySelector('#modais .overlay'), null, { timeout: 20000 }); await p.waitForTimeout(800);
  depois = doc('contratos_locacao', CT);
  conferirReajuste('C4 ficha da loja (3,5%)', antes, depois, r2(antes.valor_atual * 1.035), 4, null);
  /* C5 · edição manual do aluguel no formulário (sem reajuste): % preservado, R$ refeito, histórico intacto */
  antes = depois;
  await p.evaluate(() => App.ir('contratos')); await p.waitForTimeout(500);
  await p.evaluate(id => Contratos.abrirForm(id), CT); await p.waitForSelector(topo + ' [data-p159-box]');
  await p.fill(topo + ' #f_valor_atual', '15000.55');
  chk('C5 · edição manual do aluguel para R$ 15.000,55 em modo %: a tela refaz os R$ pelos mesmos % e a soma fecha', somaC([await valorP(0, 'valor'), await valorP(1, 'valor'), await valorP(2, 'valor')].map(Number)) === 1500055, [await valorP(0, 'valor'), await valorP(1, 'valor'), await valorP(2, 'valor')]);
  await salvar(); await p.waitForFunction(() => !document.querySelector('#modais .overlay'), null, { timeout: 15000 }); await p.waitForTimeout(700); depois = doc('contratos_locacao', CT);
  const esp5 = reparte(1500055, PCTS);
  chk('C5 · gravado: % idêntico, R$ = ' + esp5.map(x => x / 100).join(' / ') + ' (soma R$ 15.000,55) e o histórico de reajustes não ganhou linha (edição não é reajuste)', depois.valor_atual === 15000.55 && depois.proprietarios.map(x => x.pct).join() === PCTS.join() && depois.proprietarios.map(x => cts(x.valor)).join() === esp5.join() && depois.historico_reajustes.length === 4, depois.proprietarios);

  /* ====================== D · ficha da loja e Projeção de Ocupação ====================== */
  console.log('\n=== D · ficha da loja e projeção de ocupação ===');
  await p.evaluate(() => { Lojas.ui.sel = 'loja-031'; Lojas.ui.aba = 'contrato'; App.ir('lojas'); App.render(); });
  await p.waitForSelector('.detail-head'); await p.waitForTimeout(400);
  const ficha = sp(await txt('main, #app, body'));
  chk('D1 · ficha da loja (Contrato e Aluguel): "Proprietários / Locadores" lista os 3 com documento, % (33,33%) e o R$ de cada um, na forma de rateio e com a soma explicada', /Proprietários \/ Locadores/i.test(ficha) && ['Maria Souza', 'João Souza', 'Imobiliária Mar Ltda'].every(n => ficha.includes(n)) && (ficha.match(/33,33%/g) || []).length >= 2 && depois.proprietarios.every(x => ficha.includes(brl(x.valor))) && /Rateio por percentual/.test(ficha) && ficha.includes('imob@mar.com.br'), ficha.slice(0, 600));
  chk('D1 · o histórico de reajustes da ficha mostra 4 reajustes, cada um com a linha "Rateio:" por proprietário (nome, %, de → para)', (await p.evaluate(() => document.querySelectorAll('tr.p159-hrat').length)) === 4 && (await p.evaluate(() => [...document.querySelectorAll('tr.p159-hrat')].every(t => /Maria Souza 33,33% · R\$/.test(t.textContent.replace(/ /g, ' ')) && /→/.test(t.textContent)))));
  await p.evaluate(() => { Lojas.ui.sel = 'loja-032'; Lojas.ui.aba = 'contrato'; App.render(); }); await p.waitForTimeout(400);
  const fichaL = sp(await txt('main, #app, body'));
  chk('D2 · contrato antigo na ficha da loja 032: aparece "Locador" com o único proprietário a 100,00% e o aluguel inteiro (retrocompatível)', /Locador/i.test(fichaL) && fichaL.includes("Shopping Exemplo S/A") && fichaL.includes('100,00%') && fichaL.includes(brl(7777.77)) && !/Proprietários \/ Locadores/i.test(fichaL), { c: [/Locador/i.test(fichaL), fichaL.includes('Shopping Exemplo S/A'), fichaL.includes('100,00%'), fichaL.includes(brl(7777.77)), !/Proprietários \/ Locadores/i.test(fichaL)], trecho: fichaL.slice(Math.max(0, fichaL.indexOf('Contrato de locação') - 20), fichaL.indexOf('Contrato de locação') + 700) });
  await p.evaluate(() => { Lojas.ui.sel = null; Contratos.ui.aba = 'ocupacao'; App.ir('contratos'); App.render(); });
  const fcxOk = await p.evaluate(() => __ate(() => { try { return !!MotorAluguel.calcular(MotorAluguel.mesAtual()); } catch { return false; } }, 90000));
  if (!fcxOk) { chk('D3 · o motor do FCX ficou pronto para a Projeção de Ocupação', false, 'FCX não respondeu em 90 s'); }
  else {
    await p.evaluate(() => App.render()); await p.waitForSelector('#algBody tr', { timeout: 20000 }); await p.waitForTimeout(500);
    const proj = await p.evaluate(() => { const r = ProjecaoOcupacao._r, l = r.linhas.find(x => x.loja && x.loja.id === 'loja-031'); const linha = [...document.querySelectorAll('#algBody tr')].find(t => /MATRIZ CENTRO/.test(t.textContent)); const rat = linha && linha.querySelector('.p159-rat'); return { final: l && l.final, rat: rat ? rat.textContent.replace(/ /g, ' ') : null, mes: r.mes, ncont: r.linhas.length, leg: (() => { const t = [...document.querySelectorAll('#algBody tr')].find(x => /MATRIZ SHOPPING/.test(x.textContent)); return t ? !!t.querySelector('.p159-rat') : null; })() }; });
    const espP = reparte(cts(proj.final), PCTS);
    chk('D3 · Projeção de Ocupação: a linha da loja mostra o valor final do mês (' + brl(proj.final) + ') repartido entre os 3 proprietários: nome, % e R$, somando o valor final ao centavo', proj.rat && ['Maria Souza', 'João Souza', 'Imobiliária Mar Ltda'].every(n => proj.rat.includes(n)) && espP.every(v => proj.rat.includes(brl(v / 100))), proj);
    chk('D3 · a loja com contrato antigo (um só locador) não ganha linha de rateio (nada a repartir)', proj.leg === false);
    const sinc = await p.evaluate(async () => { const mes = MotorAluguel.mesAtual(); const res = await MotorAluguel.sincronizar([mes], 'teste v15.9'); const api = FCX.api(); const s = api.saidas().filter(x => String(x.id).startsWith(MOTOR_ALG_PREFIXO) && x.date.startsWith(mes)); return { res, mes, obs: s.map(x => ({ id: x.id, obs: x.obs, valor: x.valor })) }; });
    await p.waitForTimeout(1500);
    const dp = doc('aluguel_projecoes', sinc.mes);
    chk('D4 · a sincronização grava o detalhe do rateio na provisão do FCX (campo de observação) com nome, % e R$ de cada proprietário', sinc.obs.some(o => /Rateio entre proprietários: Maria Souza 33,3333% = R\$/.test(sp(o.obs)) && /João Souza 33,3333%/.test(sp(o.obs)) && /Imobiliária Mar Ltda 33,3334%/.test(sp(o.obs))), sinc.obs);
    chk('D4 · e na projeção de ocupação do mês (Postgres, aluguel_projecoes): o contrato e o R$ de cada proprietário, somando o valor final', dp && Array.isArray(dp.rateio) && dp.rateio.length === 1 && dp.rateio[0].loja && dp.rateio[0].proprietarios.length === 3 && somaC(dp.rateio[0].proprietarios.map(x => x.valor)) === cts(dp.rateio[0].final) && dp.rateio[0].proprietarios.map(x => x.pct).join() === PCTS.join(), dp);
  }

  /* ====================== E · Declaração de Faturamento (vendas importadas pelo importador real) ====================== */
  console.log('\n=== E · Declaração de Faturamento: Matriz consolidada, por CNPJ, ano, meta e inativas ===');
  const NOMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const rotMesT = mk => NOMES[+mk.slice(5) - 1] + '/' + mk.slice(0, 4);
  const ATIVAS = ['loja-031', 'loja-032', 'loja-033', 'loja-034'];
  const esp = (ids, meses) => meses.map(mk => ({ mk, c: ids.reduce((a, id) => a + ((G[id] || {})[mk] || 0), 0) })).filter(x => x.c > 0);
  const tot = a => a.reduce((s, x) => s + x.c, 0);
  const cen = t => cts(Number(String(t).replace(/[^\d,]/g, '').replace(',', '.')));
  const brlC = c => brl(c / 100);
  const fechaTopo = async () => { await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1); o && o.querySelector('header [data-x]')?.click(); }); await p.waitForTimeout(350); };
  const abreDecl = async () => { await p.evaluate(() => { Lojas.ui.sel = null; App.ir('lojas'); App.render(); }); await p.waitForSelector('[data-a="d159-abrir"]', { timeout: 15000 }); await p.click('[data-a="d159-abrir"]'); await p.waitForSelector(topo + ' [data-d159-res]'); await p.waitForTimeout(700); };
  const cfg = async o => {
    if (o.escopo) await p.check(`${topo} [name="escopo"][value="${o.escopo}"]`); if (o.cnpj) await p.selectOption(`${topo} [name="cnpj"]`, o.cnpj.replace(/\D/g, ''));
    if (o.per) await p.check(`${topo} [name="per"][value="${o.per}"]`); if (o.ano) await p.selectOption(`${topo} [name="ano"]`, String(o.ano));
    for (const k of ['meta', 'inativas']) if (o[k] != null) await p.setChecked(`${topo} [name="${k}"]`, !!o[k]);
    for (const k of ['local', 'data', 'socio_nome', 'socio_cpf', 'cont_nome', 'cont_cpf', 'cont_crc']) if (o[k] != null) await p.fill(`${topo} [name="${k}"]`, o[k]);
    await p.waitForTimeout(300);
  };
  const resumo = () => txt(topo + ' [data-d159-res]');
  const gerar = async () => { await p.click(topo + ' footer .btn:last-child'); await p.waitForFunction(() => { const f = [...document.querySelectorAll('#modais .prev-folha')].at(-1); return f && f.contentDocument && f.contentDocument.querySelector('.dc-tab'); }, null, { timeout: 20000 }); await p.waitForTimeout(700); };
  const lerPrevia = () => p.evaluate(() => {
    const f = [...document.querySelectorAll('#modais .prev-folha')].at(-1), d = f.contentDocument, T = e => e.innerText.replace(/\s+/g, ' ').trim(), img = d.querySelector('.dc-head img'), ass = [...d.querySelectorAll('.dc-ass > div')];
    const R = ass.map(x => x.getBoundingClientRect());
    return { rows: [...d.querySelectorAll('.dc-tab tbody tr')].map(tr => [...tr.cells].map(T)), foot: [...d.querySelectorAll('.dc-tab tfoot tr')].map(tr => [...tr.cells].map(T)), txt: T(d.body), tit: T(d.querySelector('.dc-tit')),
      logo: img ? { ok: img.complete && img.naturalWidth > 0, w: img.naturalWidth } : null, ass: ass.map(T), lado: R.length === 2 && Math.abs(R[0].top - R[1].top) < 3 && R[1].left > R[0].right - 2, nota: !!d.querySelector('.dc-nota'),
      pag: (document.querySelector('#modais [data-prev-pag]') || {}).textContent, css: [...d.querySelectorAll('style')].map(s => s.textContent).join(' ').includes('@page') && /A4/i.test([...d.querySelectorAll('style')].map(s => s.textContent).join(' ')), html: '<!doctype html>' + d.documentElement.outerHTML };
  });
  const confereTabela = (pv, linhasEsp) => pv.rows.length === linhasEsp.length && linhasEsp.every((x, i) => pv.rows[i][0].startsWith(rotMesT(x.mk)) && cen(pv.rows[i][1]) === x.c);
  const rodape = (pv, linhasEsp) => { const t = tot(linhasEsp), n = linhasEsp.length; return pv.foot.length === 2 && /Total Acumulado no Período/.test(pv.foot[0][0]) && cen(pv.foot[0][1]) === t && new RegExp('Média Mensal \\(' + n + ' ' + (n === 1 ? 'mês' : 'meses') + '\\)').test(pv.foot[1][0]) && cen(pv.foot[1][1]) === Math.round(t / n); };
  /* contador cadastrado no Módulo Contábil (QSA + CRC do CNPJ da Matriz), para provar o preenchimento automático */
  psql(`INSERT INTO contab_empresas (id, cnpj, razao_social, regime, socios, contador, criado_por) VALUES ('emp_decl159', '44616854000172', 'ESPOSENDE CALCADOS LTDA', 'presumido', '[{"nome":"Carlos Alberto Lima","documento":"529.982.247-25","qualificacao":"Sócio-Administrador","participacao":60},{"nome":"Outro Sócio","documento":"111.444.777-35","qualificacao":"Sócio","participacao":40}]'::jsonb, '{"nome":"Ana Contadora","crc":"PE-012345/O","uf":"PE"}'::jsonb, 'teste159') ON CONFLICT DO NOTHING`);
  /* E0 · antes de importar qualquer venda */
  await abreDecl();
  const m0 = await txt(topo);
  chk('E0 · Gestão de Lojas › Cadastro de Lojas: o botão "Emitir Declaração de Faturamento" existe e abre a janela com escopo (Matriz consolidado | por CNPJ), período, emissão e assinaturas', /Emitir Declaração de Faturamento/i.test(m0) && /Empresa Matriz · consolidado de todas as filiais ativas do grupo/i.test(m0) && /Por CNPJ/i.test(m0) && /Últimos 12 meses/i.test(m0) && /Ano-calendário/i.test(m0) && /Sócio \/ Representante Legal · Nome/i.test(m0) && /Contador Responsável · Nome/i.test(m0) && /Registro no CRC/i.test(m0), m0.slice(0, 500));
  chk('E0 · a Matriz marcada é a escolha inicial, mostrando a razão social e o CNPJ dela', await p.evaluate(() => document.querySelector('#modais > .overlay:last-child [name="escopo"][value="matriz"]').checked) && m0.includes('ESPOSENDE CALCADOS LTDA') && m0.includes(A));
  chk('E0 · o seletor de CNPJ lista os 3 CNPJs únicos do cadastro (A com [Matriz], B e C) com razão social e o nº de lojas ativas', await p.evaluate(() => [...document.querySelectorAll('#modais > .overlay:last-child [name="cnpj"] option')].map(o => o.textContent.replace(/\s+/g, ' ')))
    .then(o => o.length === 3 && /^\[Matriz\] ESPOSENDE CALCADOS LTDA · 44\.616\.854\/0001-72 · 2 loja\(s\) ativa\(s\)$/.test(o[0]) && o.some(x => /RESILIENZA COMERCIO LTDA · 58\.345\.727\/0001-90 · 1 loja\(s\) ativa\(s\)/.test(x)) && o.some(x => /MAR ABERTO COMERCIO LTDA · 13\.474\.335\/0001-93 · 1 loja\(s\) ativa\(s\)/.test(x))));
  const auto = await p.evaluate(() => Object.fromEntries(['socio_nome', 'socio_cpf', 'cont_nome', 'cont_cpf', 'cont_crc'].map(k => [k, document.querySelector(`#modais > .overlay:last-child [name="${k}"]`).value])));
  await p.waitForTimeout(800);
  const auto2 = await p.evaluate(() => Object.fromEntries(['socio_nome', 'socio_cpf', 'cont_nome', 'cont_cpf', 'cont_crc'].map(k => [k, document.querySelector(`#modais > .overlay:last-child [name="${k}"]`).value])));
  chk('E0 · sócio e contador vêm do Módulo Contábil (QSA e CRC do CNPJ da Matriz): sócio-administrador com CPF, contador com CRC; o CPF do contador (que o cadastro não tem) fica em branco para digitar, e a tela avisa para conferir', auto2.socio_nome === 'Carlos Alberto Lima' && auto2.socio_cpf === '529.982.247-25' && auto2.cont_nome === 'Ana Contadora' && auto2.cont_crc === 'CRC PE-012345/O' && auto2.cont_cpf === '' && /preenchidos a partir do Módulo Contábil/.test(await txt(topo)), { auto, auto2 });
  chk('E0 · sem nenhuma venda importada: o resumo mostra 0 mês(es) com faturamento e a emissão é BLOQUEADA com o aviso (a janela fica aberta, nada é gerado)', /0\s*mês\(es\) com faturamento/.test(await resumo()) && await (async () => { await p.click(topo + ' footer .btn:last-child'); await p.waitForTimeout(500); return /Não há faturamento apurado no período escolhido/.test(await txt(topo + ' [data-d159-erros]')) && (await p.locator('#modais .prev-folha').count()) === 0; })());
  await fechaModais();

  /* E1 · importa as vendas pelo importador REAL (Ponto de Equilíbrio › Importar vendas) */
  const abrePE = async (ano = 2026, mes = 11) => { await p.evaluate(([a, m]) => { PontoEquilibrio.ui.ano = a; PontoEquilibrio.ui.mes = m; PontoEquilibrio.ui.periodo = 'mes'; PontoEquilibrio.ui.base = 'mes'; PontoEquilibrio.ui.usarMedia = true; PontoEquilibrio.ui.rascunho = null; PontoEquilibrio.ui.sujo = false; App.ir('menu'); }, [ano, mes]); await p.waitForTimeout(200); await p.evaluate(() => App.ir('equilibrio')); await p.waitForSelector('.pe-root #peKpis', { timeout: 30000 }); await p.waitForTimeout(500); };
  const textoModal = () => p.evaluate(() => [...document.querySelectorAll('#modais .overlay')].map(o => o.innerText).join('\n---\n'));
  await abrePE(2026, 11);
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('button[data-a="pe-fat-importar"]')]); await fc.setFiles([arq(fVend)]); await p.waitForSelector('#modais .overlay', { timeout: 60000 });
  const prev = await textoModal();
  chk('E1 · o importador lê a planilha de vendas diárias e mostra a prévia (Vendas diárias, as 5 lojas) antes de gravar', /Vendas diárias/.test(prev) && /Aplicar/.test(prev), prev.slice(0, 400));
  await p.locator('#modais footer .btn', { hasText: /^Aplicar$/ }).click();
  await p.waitForFunction(() => { const r = document.getElementById('mpc19-raiz'); return !!r && /Opera..o Conclu.da|Falha na Opera..o/.test(r.innerText); }, null, { timeout: 120000 });
  const fimImp = await p.evaluate(() => document.getElementById('mpc19-raiz').innerText);
  if (await p.locator('#mpc19-raiz [data-mpc19="fechar"]').count()) await p.click('#mpc19-raiz [data-mpc19="fechar"]');
  await p.waitForFunction(() => !document.getElementById('mpc19-raiz'), null, { timeout: 15000 });
  chk('E1 · importação concluída ("Operação Concluída")', /Opera..o Conclu.da/.test(fimImp), fimImp.slice(0, 300));
  const docsFat = JSON.parse(psql("SELECT json_agg(json_build_object('id', doc_id, 'd', dados)) FROM documentos WHERE colecao='lojas_faturamento'")), difF = [];
  for (const id of Object.keys(G)) { const d = (docsFat.find(x => x.id === id) || { d: { meses: {} } }).d.meses; for (const [mk, c] of Object.entries(G[id])) if (cts((d[mk] || {}).valor) !== c) difF.push(id + ' ' + mk); if (Object.keys(d).length !== Object.keys(G[id]).length) difF.push(id + ' nº meses'); }
  chk('E1 · Postgres: o faturamento mensal importado de cada loja (lojas_faturamento) = soma do gabarito das vendas diárias, ao centavo (' + Object.values(G).reduce((a, g) => a + Object.keys(g).length, 0) + ' valores)', difF.length === 0, difF.slice(0, 6));
  const pe26 = doc('pe_simulador', '2026'), pe25 = doc('pe_simulador', '2025'), difPE = [];
  for (const id of ATIVAS) for (const [mk, c] of Object.entries(G[id])) { const pe = mk.startsWith('2026') ? pe26 : pe25; if (cts(pe && pe.fat && pe.fat[id] && pe.fat[id][mk.slice(5)]) !== c) difPE.push(id + ' ' + mk); }
  chk('E1 · Ponto de Equilíbrio (pe_simulador 2025/2026 .fat): as 4 lojas ativas têm os mesmos valores; a loja inativa (035) só fica no histórico', difPE.length === 0 && !(pe26.fat || {})['loja-035'], difPE.slice(0, 6));

  /* E2 · Matriz consolidada, últimos 12 meses */
  await abreDecl();
  await cfg({ escopo: 'matriz', per: '12m', local: 'Recife/PE', data: '2026-12-09', socio_nome: 'Carlos Alberto Lima', socio_cpf: '529.982.247-25', cont_nome: 'Ana Contadora', cont_cpf: '111.444.777-35', cont_crc: 'CRC PE-012345/O' });
  const eMat = esp(ATIVAS, mesesPlan);
  let rs = sp(await resumo());
  chk('E2 · resumo da Matriz consolidada: 4 unidade(s) (a Matriz + 3 filiais ativas; a inativa fica de fora), dez/2025 a nov/2026, 12 mês(es), total ' + brlC(tot(eMat)) + ' e média ' + brlC(Math.round(tot(eMat) / 12)), /\b4\s*unidade\(s\)/.test(rs) && /dezembro\/2025 a novembro\/2026/.test(rs.toLowerCase()) && /\b12\s*mês\(es\) com faturamento/.test(rs) && rs.includes(brlC(tot(eMat))) && rs.includes(brlC(Math.round(tot(eMat) / 12))), rs);
  await gerar(); let pv = await lerPrevia();
  chk('E2 · A4 da Matriz · cabeçalho institucional: logotipo carregado, razão social, CNPJ, Inscrição Estadual e endereço da Matriz', pv.logo && pv.logo.ok && /ESPOSENDE CALCADOS LTDA CNPJ: 44\.616\.854\/0001-72 Inscrição Estadual: 0123456-78 Rua da Aurora, 100 · Boa Vista · Recife\/PE · CEP 50050-000/.test(pv.txt), { logo: pv.logo, t: pv.txt.slice(0, 300) });
  chk('E2 · título "DECLARAÇÃO DE FATURAMENTO" e texto formal (devidos fins comerciais e bancários, faturamento bruto mensal, base consolidada: a Matriz e as 3 filiais ativas, 4 unidades, período dez/2025 a nov/2026)', pv.tit === 'DECLARAÇÃO DE FATURAMENTO' && /Declaramos, para os devidos fins comerciais e bancários/.test(pv.txt) && /faturamento bruto mensal/.test(pv.txt) && /em base consolidada \(a própria Matriz e as 3 filiais ativas do grupo, 4 unidades no total\)/.test(pv.txt) && /no período de dezembro\/2025 a novembro\/2026/i.test(pv.txt), pv.txt.slice(300, 900));
  chk('E2 · tabela Mês / Competência × Faturamento Bruto (R$): 12 linhas, mês a mês = soma das 4 lojas ativas no gabarito (independente do painel), na ordem cronológica', confereTabela(pv, eMat), pv.rows.slice(0, 3));
  chk('E2 · rodapé: Total Acumulado no Período = ' + brlC(tot(eMat)) + ' e Média Mensal (12 meses) = ' + brlC(Math.round(tot(eMat) / 12)), rodape(pv, eMat), pv.foot);
  chk('E2 · "Recife/PE, 9 de dezembro de 2026." (data atual por extenso)', pv.txt.includes('Recife/PE, 9 de dezembro de 2026.'), pv.txt.slice(-500));
  chk('E2 · bloco duplo de assinaturas lado a lado: Sócio / Representante Legal da Matriz (nome, CPF) e Contador Responsável (nome, CPF e CRC)', pv.lado && pv.ass.length === 2 && /Carlos Alberto Lima CPF: 529\.982\.247-25 Sócio \/ Representante Legal ESPOSENDE CALCADOS LTDA/.test(pv.ass[0]) && /Ana Contadora CPF: 111\.444\.777-35 · CRC: PE-012345\/O Contador Responsável/.test(pv.ass[1]), { lado: pv.lado, ass: pv.ass });
  chk('E2 · sem nota de meta (só realizado) e a prévia indica ≈ 1 página A4 com @page A4 no CSS de impressão', !pv.nota && /≈ 1 página/.test(pv.pag) && pv.css, { nota: pv.nota, pag: pv.pag, css: pv.css });
  const pdfA4 = async html => { const pg = await c.newPage(); await pg.setContent(html); await pg.emulateMedia({ media: 'print' }); const pdf = await pg.pdf({ preferCSSPageSize: true, printBackground: true }); await pg.close(); const t = pdf.toString('latin1'), mb = /\/MediaBox\s*\[\s*0\s+0\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*\]/.exec(t); return { nPag: (t.match(/\/Type\s*\/Page[^s]/g) || []).length, w: mb && +mb[1], h: mb && +mb[2] }; };
  { const r = await pdfA4(pv.html); chk('E2 · PDF (impressão em mídia "print"): 1 página no formato A4 retrato (595 × 842 pt)', r.nPag === 1 && Math.abs(r.w - 595.28) < 2 && Math.abs(r.h - 841.89) < 2, r); }
  await fechaTopo(); chk('E2 · fechar a prévia devolve à janela da declaração (para emitir outra sem repetir tudo)', (await p.locator('#modais .prev-folha').count()) === 0 && /Emitir Declaração de Faturamento/.test(await txt(topo)));

  /* E3 · por CNPJ: B (1 loja, fevereiro/2026 sem venda) */
  await cfg({ escopo: 'cnpj', cnpj: B });
  const eB = esp(['loja-033'], mesesPlan); rs = sp(await resumo());
  chk('E3 · CNPJ B (Resilienza): resumo com 1 unidade, 11 mês(es) e o aviso de que fev/2026 não tem faturamento apurado e fica fora da declaração', /\b1\s*unidade\(s\)/.test(rs) && /\b11\s*mês\(es\) com faturamento/.test(rs) && /Sem faturamento apurado em: fev\/2026/.test(rs) && rs.includes(brlC(tot(eB))), rs);
  await gerar(); pv = await lerPrevia();
  chk('E3 · A4 do CNPJ B: razão social e CNPJ do B, sem Inscrição Estadual (não cadastrada), 11 linhas = gabarito da loja 033, total e média (11 meses) corretos; fevereiro ausente', /RESILIENZA COMERCIO LTDA CNPJ: 58\.345\.727\/0001-90 Olinda\/PE/.test(pv.txt) && !/Inscrição Estadual/.test(pv.txt) && /considerando a unidade inscrita neste CNPJ/.test(pv.txt) && confereTabela(pv, eB) && rodape(pv, eB) && !pv.rows.some(r => /Fevereiro\/2026/.test(r[0])), { t: pv.txt.slice(0, 260), rows: pv.rows.length });
  chk('E3 · o mesmo bloco de assinaturas segue com os nomes digitados e o logotipo carregado', pv.logo.ok && pv.lado && /Carlos Alberto Lima/.test(pv.ass[0]) && /Ana Contadora/.test(pv.ass[1]) && /RESILIENZA COMERCIO LTDA/.test(pv.ass[0]));
  await fechaTopo();
  /* E4 · CNPJ C (034 ativa + 035 inativa) */
  await cfg({ cnpj: C, inativas: false }); const eC1 = esp(['loja-034'], mesesPlan), eC2 = esp(['loja-034', 'loja-035'], mesesPlan); rs = sp(await resumo());
  chk('E4 · CNPJ C sem marcar "incluir inativas": só a loja ativa (1 unidade), 12 meses, total = loja 034', /\b1\s*unidade\(s\)/.test(rs) && /\b12\s*mês\(es\)/.test(rs) && rs.includes(brlC(tot(eC1))), rs);
  await cfg({ inativas: true }); rs = sp(await resumo());
  chk('E4 · marcando "Incluir lojas inativas que faturaram no período": 2 unidades e o total passa a incluir a loja 035 (jan a jun/2026) = ' + brlC(tot(eC2)), /\b2\s*unidade\(s\)/.test(rs) && rs.includes(brlC(tot(eC2))) && tot(eC2) > tot(eC1), rs);
  await gerar(); pv = await lerPrevia();
  chk('E4 · A4 do CNPJ C com as duas unidades: 12 linhas = 034 + 035 mês a mês, total e média corretos, texto "as 2 unidades inscritas neste CNPJ"', /MAR ABERTO COMERCIO LTDA CNPJ: 13\.474\.335\/0001-93/.test(pv.txt) && /considerando as 2 unidades inscritas neste CNPJ/.test(pv.txt) && confereTabela(pv, eC2) && rodape(pv, eC2), { rows: pv.rows.length, foot: pv.foot });
  await fechaTopo();
  /* E5 · ano-calendário 2026: dezembro ainda sem realizado; meta orçada só por opção e sinalizada */
  await cfg({ escopo: 'matriz', per: 'ano', ano: 2026, inativas: false, meta: false });
  const m26 = mesesPlan.filter(x => x.startsWith('2026')), eAno = esp(ATIVAS, m26); rs = sp(await resumo());
  chk('E5 · ano-calendário 2026 da Matriz (só realizado): 11 meses (jan a nov), dezembro fora; sem meta cadastrada não há sugestão de meta', /\b11\s*mês\(es\) com faturamento/.test(rs) && /Sem faturamento apurado em: dez\/2026/.test(rs) && !/Há meta orçada/.test(rs) && rs.includes(brlC(tot(eAno))), rs);
  await fechaModais();
  const peAtual = doc('pe_simulador', '2026'); peAtual.meta = { 'loja-031': { '12': 100000 }, 'loja-032': { '12': 50000.5 }, 'loja-033': { '12': 30000 }, 'loja-034': { '12': 20000.25 }, 'loja-035': { '12': 999 } }; ins('pe_simulador', '2026', peAtual);
  await p.reload(); await ajudas(); await pronto(); await abreDecl();
  await cfg({ escopo: 'matriz', per: 'ano', ano: 2026, inativas: false, meta: false }); rs = sp(await resumo());
  chk('E5 · com a meta de dezembro orçada no Ponto de Equilíbrio: o resumo sugere incluí-la ("Há meta orçada para dez/2026") mas, sem marcar, a declaração segue só com o realizado (11 meses)', /Há meta orçada para dez\/2026/.test(rs) && /\b11\s*mês\(es\) com faturamento/.test(rs) && rs.includes(brlC(tot(eAno))), rs);
  await cfg({ meta: true }); const eAnoM = [...eAno, { mk: '2026-12', c: 20000075 }]; rs = sp(await resumo());
  chk('E5 · marcando "Incluir a meta orçada…": 12 meses; dezembro = meta somada das 4 lojas ativas (R$ 200.000,75; a da inativa não entra), total ' + brlC(tot(eAnoM)), /\b12\s*mês\(es\) com faturamento/.test(rs) && rs.includes(brlC(tot(eAnoM))), rs);
  await gerar(); pv = await lerPrevia();
  chk('E5 · A4 ano 2026 com meta: dezembro aparece como "Dezembro/2026 (meta)*" com R$ 200.000,75, a nota "* Competência com valor de meta orçada…" explica, total e média (12 meses) corretos', pv.rows.length === 12 && /^Dezembro\/2026 \(meta\)\*$/.test(pv.rows[11][0]) && cen(pv.rows[11][1]) === 20000075 && pv.rows.slice(0, 11).every((r, i) => r[0] === rotMesT(eAno[i].mk) && cen(r[1]) === eAno[i].c) && pv.nota && /\* Competência com valor de meta orçada/.test(pv.txt) && rodape(pv, eAnoM) && /no período de janeiro\/2026 a dezembro\/2026/i.test(pv.txt), { r12: pv.rows[11], foot: pv.foot });
  { const r = await pdfA4(pv.html); chk('E5 · pior caso (12 meses + 2 linhas de rodapé + nota de meta): o PDF de impressão também cabe em 1 página A4', r.nPag === 1, r); }
  await fechaTopo();
  await cfg({ inativas: true }); const eAnoMI = [...esp([...ATIVAS, 'loja-035'], m26).filter(x => x.mk <= '2026-11'), { mk: '2026-12', c: 20000075 + 99900 }];
  await gerar(); pv = await lerPrevia();
  chk('E5 · Matriz + inativas + meta: soma também a 035 (realizado de jan a jun e a meta de dez R$ 999,00 → dezembro R$ 200.999,75)', confereTabela(pv, eAnoMI) && rodape(pv, eAnoMI), { r12: pv.rows[11], foot: pv.foot });
  await fechaTopo(); await fechaModais();
  /* E6 · a janela lembra local, sócio e contador da última emissão */
  await abreDecl(); const lem = await p.evaluate(() => Object.fromEntries(['local', 'socio_nome', 'socio_cpf', 'cont_nome', 'cont_cpf', 'cont_crc'].map(k => [k, document.querySelector(`#modais > .overlay:last-child [name="${k}"]`).value])));
  chk('E6 · ao reabrir, local, sócio e contador (nome, CPF, CRC) voltam preenchidos da última emissão, sem digitar de novo', lem.local === 'Recife/PE' && lem.socio_nome === 'Carlos Alberto Lima' && lem.socio_cpf === '529.982.247-25' && lem.cont_nome === 'Ana Contadora' && lem.cont_cpf === '111.444.777-35' && lem.cont_crc === 'CRC PE-012345/O', lem);
  /* E7 · CPF inválido bloqueia */
  await cfg({ per: '12m', socio_cpf: '123.456.789-00' }); await p.click(topo + ' footer .btn:last-child'); await p.waitForTimeout(500);
  chk('E7 · CPF do sócio inválido: não gera, a janela fica aberta e o erro aparece na própria tela ("O CPF do sócio é inválido")', /O CPF do sócio é inválido/.test(await txt(topo + ' [data-d159-erros]')) && (await p.locator('#modais .prev-folha').count()) === 0);
  await cfg({ socio_cpf: '529.982.247-25', cont_cpf: '000.000.000-00' }); await p.click(topo + ' footer .btn:last-child'); await p.waitForTimeout(500);
  chk('E7 · CPF do contador inválido: também bloqueia ("O CPF do contador é inválido")', /O CPF do contador é inválido/.test(await txt(topo + ' [data-d159-erros]')) && (await p.locator('#modais .prev-folha').count()) === 0);
  await fechaModais();

  /* ====================== F · permissões, Matriz não marcada e erros ====================== */
  console.log('\n=== F · permissões, sem Matriz marcada e erros de página ===');
  await p.evaluate(() => { window.__canOrig = Auth.can; Auth.can = function (k) { return k === 'pe.ver' ? false : window.__canOrig.apply(this, arguments); }; Lojas.ui.sel = null; App.ir('lojas'); App.render(); }); await p.waitForTimeout(500);
  chk('F1 · sem a permissão do Ponto de Equilíbrio (de onde vêm os números) o botão NÃO aparece na lista de lojas e a abertura direta é recusada com aviso', (await p.locator('[data-a="d159-abrir"]').count()) === 0 && await p.evaluate(() => { Decl159UI.abrir(); return /não inclui a Declaração de Faturamento/.test(document.querySelector('#toast')?.innerText || ''); }) && !(await modalAberto()));
  await p.evaluate(() => { Auth.can = window.__canOrig; App.render(); }); await p.waitForTimeout(400);
  chk('F1 · com a permissão de volta o botão reaparece', (await p.locator('[data-a="d159-abrir"]').count()) === 1);
  const l31 = doc('lojas', 'loja-031'); l31.matriz = false; ins('lojas', 'loja-031', l31);
  await p.reload(); await ajudas(); await pronto(); await abreDecl();
  const mSem = await txt(topo);
  chk('F2 · sem nenhuma loja marcada como Matriz: a opção "Empresa Matriz" fica desabilitada, aparece a orientação para marcar na ficha da loja e o escopo "Por CNPJ" já vem escolhido', await p.evaluate(() => { const o = document.querySelector('#modais > .overlay:last-child'); return o.querySelector('[name="escopo"][value="matriz"]').disabled && o.querySelector('[name="escopo"][value="cnpj"]').checked; }) && /Nenhuma loja está marcada como Matriz/.test(mSem), mSem.slice(0, 500));
  await cfg({ per: '12m', socio_nome: 'Carlos Alberto Lima', socio_cpf: '529.982.247-25', cont_nome: 'Ana Contadora' }); await gerar(); pv = await lerPrevia();
  chk('F2 · por CNPJ continua emitindo sem Matriz marcada (representante do CNPJ A: a loja 031)', /ESPOSENDE CALCADOS LTDA CNPJ: 44\.616\.854\/0001-72/.test(pv.txt) && confereTabela(pv, esp(['loja-031', 'loja-032'], mesesPlan)), { t: pv.txt.slice(0, 200), rows: pv.rows.length });
  await fechaTopo(); await fechaModais(); l31.matriz = true; ins('lojas', 'loja-031', l31);
  chk('Z · sem erros de JavaScript nem de console durante o teste', errs.length === 0, errs.slice(0, 5));
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); await b.close(); process.exit(FAIL.length ? 1 : 0);
})().catch(e => { console.error('ERRO NO TESTE:', e); process.exit(2); });
