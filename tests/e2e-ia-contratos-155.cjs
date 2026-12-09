/* v15.5 · PAINEL REAL + SERVIDOR REAL (Netlify Functions emuladas + Postgres) — Leitura de contratos por IA em PRODUÇÃO (Netlify), de ponta a ponta no navegador:
   Contratos → Novo documento → "Leitura por IA indisponível" SÓ quando não há chave (e com o motivo exato) → Configurações · Integrações (Master): testar e salvar a chave →
   botão "Selecionar PDF para leitura com IA" → PDF.js extrai o texto no navegador → /api/ia-ler-documento → provedor (SIMULADO, nenhuma chave real) → formulário preenchido
   (locador, CNPJ, início, vencimento, índice, data-base, aluguel mínimo, percentual, condomínio e fundo de promoção) → a chave nunca aparece em resposta nem na tela;
   PDF digitalizado vai como imagem; provedor recusando a chave mostra mensagem útil; Remover chave → cai na variável de ambiente ANTHROPIC_API_KEY (2ª fase, servidor reiniciado)
   → um usuário comum que só EDITA contratos lê com a mesma chave, sem permissão de ler a tabela de integrações. Dados 100% fictícios.
   Uso (banco novo; o teste sobe e derruba o próprio servidor local na porta 8891):
     export NETLIFY_DB_URL=postgres://usuario@127.0.0.1:5432/painel_teste; bash tests/preparar-banco.sh
     PDFJS_DIR=<pasta com pdf.min.js e pdf.worker.min.js 3.11.174 (npm pack pdfjs-dist@3.11.174)> NODE_PATH=<node_modules do projeto> node tests/e2e-ia-contratos-155.cjs */
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execFileSync } = require('child_process'), { pathToFileURL } = require('url');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1200) : '')); };
const raiz = path.resolve(__dirname, '..'), PORTA = 8891, PORTA_IA = 8896, U = `http://localhost:${PORTA}/`, TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const PDFJS = process.env.PDFJS_DIR || '/home/claude/w/pdfjs/package/build';
const PDF_TEXTO = path.join(__dirname, 'fixtures-ia-155/contrato-exemplo.pdf'), PDF_SCAN = path.join(__dirname, 'fixtures-ia-155/contrato-digitalizado.pdf');
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const KEY = 'sk-ant-E2E-BANCO-4444444444444444444ZZ99', KENV = 'sk-ant-E2E-AMBIENTE-555555555555555555YY88';

/* ---------- provedor simulado (Anthropic) ---------- */
const visto = []; let modo = 'ok';
const JSON_OK = { locador: 'EMPREENDIMENTOS EXEMPLO LTDA', locador_cnpj: '11.444.777/0001-61', data_inicio: '2026-03-01', data_vencimento: '2031-02-28', indice_reajuste: 'IGP-M/FGV', data_base_reajuste: '2027-03-01', valor_atual: 12500, percentual_faturamento: 6, condominio: 1800, fundo_promocao: 950, imovel: 'Loja 101, Shopping Exemplo, Recife/PE', prazo_meses: 60,
  confianca: { locador: 'alta', valor_atual: 'alta' }, evidencias: { valor_atual: 'Aluguel minimo mensal de R$ 12.500,00', condominio: 'Condominio de R$ 1.800,00 por mes' }, observacoes: 'Conferir o aluguel percentual.' };
const ia = http.createServer((req, res) => { const b = []; req.on('data', c => b.push(c)); req.on('end', () => {
  const corpo = JSON.parse(Buffer.concat(b).toString() || '{}'); visto.push({ h: req.headers, corpo });
  const fim = (st, o) => { res.writeHead(st, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (modo === '401') return fim(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key: ' + req.headers['x-api-key'] } });
  fim(200, { id: 'msg_e2e', type: 'message', role: 'assistant', content: [{ type: 'text', text: JSON.stringify(JSON_OK) }], usage: { input_tokens: 200, output_tokens: 90 } });
}); }).listen(PORTA_IA, '127.0.0.1');

/* ---------- servidor local do painel (reiniciado entre as fases) ---------- */
let srv = null;
const subir = (extraEnv = {}) => new Promise((ok, falha) => {
  const env = { ...process.env, ANTHROPIC_BASE_URL: `http://127.0.0.1:${PORTA_IA}` }; delete env.ANTHROPIC_API_KEY; delete env.OPENAI_API_KEY; Object.assign(env, extraEnv);
  srv = spawn('node', [path.join(raiz, 'tests/servidor-local.mjs'), String(PORTA)], { env, cwd: raiz, stdio: ['ignore', 'pipe', 'pipe'] });
  const t = setTimeout(() => falha(new Error('servidor local não subiu')), 20000);
  srv.stdout.on('data', d => { if (/painel local em/.test(String(d))) { clearTimeout(t); ok(); } }); srv.stderr.on('data', d => process.stderr.write('[srv] ' + d));
});
const derrubar = async () => { if (srv) { srv.kill('SIGTERM'); await sleep(700); srv = null; } };

(async () => {
  const { gerar } = await import(pathToFileURL(path.join(raiz, 'netlify/lib/senha.mjs')).href);
  const b = await chromium.launch(), errs = [], respostas = [], pedidos = [];
  const aba = async () => {
    const c = await b.newContext({ viewport: { width: 1440, height: 950 } }), p = await c.newPage();
    await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
    await p.route(/cdnjs/, r => { const u = r.request().url(); const f = /pdf\.worker\.min\.js/.test(u) ? 'pdf.worker.min.js' : /pdf\.min\.js/.test(u) ? 'pdf.min.js' : null; if (f && fs.existsSync(path.join(PDFJS, f))) return r.fulfill({ path: path.join(PDFJS, f), contentType: 'application/javascript' }); return r.abort(); });
    p.on('pageerror', e => { if (!/cdnjs|xlsx|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
    p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|429|502|503/.test(m.text())) errs.push(m.text()); });
    p.on('dialog', d => d.dismiss().catch(() => { }));
    await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; window.__QA_MODAL_AUTO_OK = true; }); /* a trava do backup diário (modal que bloqueia cliques de verdade) não é assunto deste teste */
    p.on('request', r => { pedidos.push({ url: r.url(), corpo: r.postData() || '' }); });
    p.on('response', async r => { if (/\/api\//.test(r.url())) { try { respostas.push({ url: r.url(), txt: await r.text() }); } catch { /* sem corpo */ } } });
    await p.goto(U); await p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
    return { c, p };
  };
  const enviar = async (p, campos) => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  const pronto = p => p.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('lojas') && Repo.prontas.has('contratos_locacao'), 40000));
  const abrirNovo = async p => { await p.evaluate(() => { document.querySelectorAll('#modais .overlay [data-x]').forEach(x => x.click()); App.ir('contratos'); }); await p.waitForTimeout(300); await p.evaluate(() => Contratos.abrirForm(null)); await p.waitForSelector('#modais .modal', { timeout: 15000 }); };
  const campos = p => p.evaluate(() => Object.fromEntries(['locador', 'locador_cnpj', 'data_inicio', 'data_vencimento', 'indice_reajuste', 'data_base_reajuste', 'valor_atual', 'percentual_faturamento', 'condominio', 'fundo_promocao'].map(n => [n, document.querySelector(`#modais [name="${n}"]`)?.value ?? null])));
  const ultimaTexto = () => { const t = visto.at(-1)?.corpo?.messages?.[0]?.content; return t ? t.filter(x => x.type === 'text').map(x => x.text).join('\n') : ''; };

  /* ============================== FASE A · nenhuma chave no servidor ============================== */
  psql(`DELETE FROM documentos WHERE caminho = 'config/integracoes'`);
  await subir();
  let { p: M } = await aba();
  await enviar(M, { cpf: '529.982.247-25', senha: TEMP }); await enviar(M, { nova: NOVA, conf: NOVA });
  await pronto(M); await M.evaluate(() => __esp(600));

  /* 1 · sem chave em lugar nenhum: o modal explica o motivo exato */
  await abrirNovo(M);
  await M.waitForSelector('#modais [data-ct-ia-diag="sem-chave"]', { timeout: 15000 }).catch(() => { });
  const t1 = await M.evaluate(() => ({ pill: document.querySelector('#modais [data-ct-ia-diag]')?.textContent || '', motivo: document.querySelector('#modais [data-ct-ia-motivo]')?.textContent || '', temBotao: !!document.querySelector('#modais [data-ct-pdf]'), abrir: !!document.querySelector('#modais [data-ct-ia-integracoes]'), de_novo: !!document.querySelector('#modais [data-ct-ia-verificar]'), anexar: !!document.querySelector('#modais [data-ct-anexo]') }));
  chk('1 · SEM chave (banco e ambiente): o modal diz "Leitura por IA indisponível" e o motivo exato — Configurações → Integrações ou ANTHROPIC_API_KEY do Netlify — sem o botão de leitura', /Leitura por IA indisponível/.test(t1.pill) && /Configure a chave OpenAI ou Anthropic em Configurações → Integrações ou na variável ANTHROPIC_API_KEY do Netlify/.test(t1.motivo) && !t1.temBotao, t1);
  chk('1b · o Master recebe o atalho "Abrir Integrações" e "Verificar de novo"; "Anexar PDF sem leitura" continua', t1.abrir && t1.de_novo && t1.anexar, t1);

  /* 2 · Integrações: testar e salvar */
  await M.click('#modais [data-ct-ia-integracoes]'); await M.waitForSelector('#igPainel', { timeout: 15000 });
  const t2 = await M.evaluate(() => ({ rota: App.rota, menu: [...document.querySelectorAll('#mainnav button, #mainnav a')].some(x => /Integra/.test(x.textContent)), txt: document.querySelector('#igPainel')?.textContent || '' }));
  chk('2 · Integrações abre pelo atalho (Master), aparece no menu "Sistema & Segurança" e mostra "Sem chave"', t2.rota === 'integracoes' && /Sem chave/.test(t2.txt) && /ANTHROPIC_API_KEY/.test(t2.txt), t2);
  await M.selectOption('#igProv', 'anthropic'); await M.fill('#igChave', KEY);
  await M.click('button[data-a="ig-testar"]'); await M.waitForFunction(() => /Leitura de teste concluída|O teste falhou/.test(document.querySelector('#igPainel')?.textContent || ''), null, { timeout: 30000 });
  const t3 = await M.evaluate(() => document.querySelector('#igPainel')?.textContent || '');
  const x2b = { concl: /Leitura de teste concluída/.test(t3), loc: /EMPREENDIMENTOS EXEMPLO/.test(t3), cnpj: /11\.444\.777\/0001-61/.test(t3), chave: visto.at(-1)?.h['x-api-key'] === KEY, db: psql(`SELECT count(*) FROM documentos WHERE caminho='config/integracoes'`) };
chk('2b · "Testar leitura" com a chave digitada (ainda sem salvar): lê o contrato de exemplo pelo servidor e mostra a amostra', x2b.concl && x2b.loc && x2b.cnpj && x2b.chave && x2b.db === '0', { x2b, t3: t3.slice(-500) });
  await M.click('button[data-a="ig-salvar"]'); await M.waitForFunction(() => /Configurada/.test(document.querySelector('#igPainel')?.textContent || ''), null, { timeout: 20000 });
  const t4 = await M.evaluate(() => ({ txt: document.querySelector('#igPainel')?.textContent || '', chave: document.querySelector('#igChave')?.value, ph: document.querySelector('#igChave')?.placeholder || '', html: document.documentElement.outerHTML.includes('E2E-BANCO') }));
  chk('2c · Salvar: status "Configurada · chave salva nesta tela · termina em …ZZ99"; o campo da chave é esvaziado e a chave não está em lugar nenhum da tela', /Configurada/.test(t4.txt) && /chave salva nesta tela/.test(t4.txt) && /…ZZ99/.test(t4.txt) && t4.chave === '' && !t4.html && /deixe em branco para manter/.test(t4.ph), t4);
  chk('2d · no Postgres: config/integracoes guarda provedor + chave', psql(`SELECT dados->'ia'->>'provedor' || '|' || (dados->'ia'->>'chave') FROM documentos WHERE caminho='config/integracoes'`) === 'anthropic|' + KEY);
  const api = await M.evaluate(async () => { const g = async u => { const r = await fetch(u, { headers: { 'x-painel': '1' }, credentials: 'same-origin' }); return { s: r.status, t: await r.text() }; }; return { doc: await g('/api/docs?caminho=' + encodeURIComponent('config/integracoes')), col: await g('/api/docs?colecao=config'), st: await g('/api/ia-ler-documento') }; });
  chk('2e · a chave NÃO sai pelo servidor: nem o documento config/integracoes, nem a lista da coleção config, nem o status (nem para o Master) — só chaveConfigurada e os 4 últimos', api.doc.s === 200 && !api.doc.t.includes('E2E-BANCO') && /"chaveConfigurada":true/.test(api.doc.t) && !api.col.t.includes('E2E-BANCO') && api.st.s === 200 && !api.st.t.includes('E2E-BANCO') && /"chaveFim":"ZZ99"/.test(api.st.t), { d: api.doc.t.slice(0, 300) });
  chk('2f · a chave viaja uma única vez, só em requisições para /api/ia-ler-documento (testar e salvar)', pedidos.filter(r => r.corpo.includes('E2E-BANCO')).every(r => /\/api\/ia-ler-documento$/.test(r.url)) && pedidos.filter(r => r.corpo.includes('E2E-BANCO')).length === 2, pedidos.filter(r => r.corpo.includes('E2E-BANCO')).map(r => r.url));

  /* 3 · leitura do contrato (PDF com texto) */
  visto.length = 0; await abrirNovo(M);
  await M.waitForSelector('#modais [data-ct-pdf]', { state: 'attached', timeout: 15000 }).catch(() => { });
  const t5 = await M.evaluate(() => ({ botao: document.querySelector('#modais [data-ct-ia-botao]')?.textContent.trim() || '', rotulo: document.querySelector('#modais [data-ct-ia-rotulo]')?.textContent || '', indisponivel: /indisponível/.test(document.querySelector('#modais .leitor-ia')?.textContent || '') }));
  chk('3 · com a chave salva: aparece o botão "Selecionar PDF para leitura com IA" (e some o aviso de indisponível), com o provedor e o modelo em uso', /^Selecionar PDF para leitura com IA/.test(t5.botao) && !t5.indisponivel && /Anthropic/.test(t5.rotulo) && /claude-sonnet-5-5/.test(t5.rotulo) && /chave de Integrações/.test(t5.rotulo), t5);
  await M.setInputFiles('#modais [data-ct-pdf]', PDF_TEXTO);
  await M.waitForFunction(() => /preenchidos pela IA|Não foi possível ler/.test(document.querySelector('#modais #ctIaResultado')?.textContent || ''), null, { timeout: 40000 });
  const f1 = await campos(M), esperadoBase = await M.evaluate(() => LeitorContratoIA.dataBase('2027-03-01')), hojeIso = await M.evaluate(() => Datas.hojeISO());
  const resumo = await M.evaluate(() => document.querySelector('#modais #ctIaResultado')?.textContent || '');
  chk('3b · PDF.js lê o texto no navegador e o servidor devolve os 10 campos: locador, CNPJ, início, vencimento, índice, data-base, aluguel mínimo, percentual, condomínio e fundo de promoção',
    f1.locador === 'EMPREENDIMENTOS EXEMPLO LTDA' && f1.locador_cnpj === '11.444.777/0001-61' && f1.data_inicio === '2026-03-01' && f1.data_vencimento === '2031-02-28' && f1.indice_reajuste === 'IGP-M' && Number(f1.valor_atual) === 12500
    && Number(f1.percentual_faturamento) === 6 && Number(f1.condominio) === 1800 && Number(f1.fundo_promocao) === 950, f1);
  chk('3c · a data-base nunca fica no passado (a IA leu 01/03/2027 → "próxima data-base" = a próxima ocorrência de 1º de março a partir de hoje)', f1.data_base_reajuste === esperadoBase && f1.data_base_reajuste >= hojeIso && /-03-01$/.test(f1.data_base_reajuste), { f1: f1.data_base_reajuste, esperadoBase, hojeIso });
  chk('3d · o painel avisa quantos campos vieram da IA e destaca os preenchidos', /5 de 5 campos preenchidos pela IA/.test(resumo) && /também: CNPJ do locador, data-base do reajuste, condomínio, fundo de promoção/.test(resumo) && (await M.evaluate(() => document.querySelectorAll('#modais .ia-preenchido').length)) >= 9, resumo.slice(0, 300));
  const a1 = visto.at(-1), tx = ultimaTexto();
  chk('3e · o servidor chamou a Anthropic com a chave DO BANCO, o prompt do contrato (do servidor) e o TEXTO extraído do PDF no navegador', visto.length === 1 && a1.h['x-api-key'] === KEY && /Você é analista jurídico especializado em locação comercial/.test(tx) && tx.includes('--- DOCUMENTO ---') && /EMPREENDIMENTOS EXEMPLO LTDA/.test(tx) && /Fundo de Promocao de R\$ 950,00/.test(tx), { n: visto.length, tx: tx.slice(-300) });
  chk('3f · nenhuma resposta do servidor contém a chave (nem as de erro), e a tela também não', respostas.every(r => !r.txt.includes('E2E-BANCO')) && !(await M.evaluate(() => document.documentElement.outerHTML.includes('E2E-BANCO'))));
  const vali = await M.evaluate(() => ({ ok: ContratosLocacao.validar({ tipo: 'locacao', status: 'Inativo', valor_atual: 1000, data_inicio: '2026-01-01', data_vencimento: '2027-01-01', locador: 'X', locador_cnpj: '11.444.777/0001-61', loja_ref: 'x' }, null), ruim: ContratosLocacao.validar({ tipo: 'locacao', status: 'Inativo', valor_atual: 1000, data_inicio: '2026-01-01', data_vencimento: '2027-01-01', locador: 'X', locador_cnpj: '11.444.777/0001-62', loja_ref: 'x' }, null) }));
  chk('3g · o CNPJ do locador é validado ao salvar (dígitos verificadores) e um CNPJ inválido lido pela IA não é preenchido', !vali.ok.some(e => /CNPJ/.test(e)) && vali.ruim.some(e => /CNPJ do locador é inválido/.test(e)) && (await M.evaluate(() => LeitorContratoIA.documento('11.444.777/0001-62') === '' && LeitorContratoIA.documento('11444777000161') === '11.444.777/0001-61')));

  /* 4 · PDF digitalizado (só imagem): vai como imagem JPEG */
  visto.length = 0; await M.setInputFiles('#modais [data-ct-pdf]', PDF_SCAN);
  await M.waitForFunction(() => /preenchidos pela IA|Não foi possível ler/.test(document.querySelector('#modais #ctIaResultado')?.textContent || ''), null, { timeout: 60000 });
  const ci = visto.at(-1)?.corpo?.messages?.[0]?.content || [];
  chk('4 · PDF digitalizado (sem texto): o painel envia as páginas como imagem JPEG em base64 (o texto vazio vira "veja as imagens anexas") e o formulário é preenchido igual', ci[0]?.type === 'image' && ci[0].source?.media_type === 'image/jpeg' && ci[0].source.data.length > 1000 && /veja as imagens anexas/.test(ci.at(-1)?.text || '') && (await campos(M)).locador === 'EMPREENDIMENTOS EXEMPLO LTDA', ci.map(x => x.type));

  /* 5 · provedor recusa a chave */
  modo = '401'; await M.setInputFiles('#modais [data-ct-pdf]', PDF_TEXTO);
  await M.waitForFunction(() => /Não foi possível ler o documento/.test(document.querySelector('#modais #ctIaResultado')?.textContent || ''), null, { timeout: 40000 });
  const e5 = await M.evaluate(() => ({ t: document.querySelector('#modais #ctIaResultado')?.textContent || '', h: document.documentElement.outerHTML.includes('E2E-BANCO') }));
  chk('5 · se o provedor recusar a chave, o modal explica (chave recusada → conferir em Configurações → Integrações), sugere preencher à mão e NÃO vaza a chave', /recusou a chave/.test(e5.t) && /Integrações/.test(e5.t) && /Preencha manualmente/.test(e5.t) && !e5.h && respostas.every(r => !r.txt.includes('E2E-BANCO')), e5.t.slice(0, 300));
  modo = 'ok';

  /* 6 · remover a chave salva */
  await M.evaluate(() => { document.querySelectorAll('#modais .overlay [data-x]').forEach(x => x.click()); App.ir('integracoes'); }); await M.waitForSelector('#igPainel', { timeout: 15000 });
  await M.click('button[data-a="ig-remover"]'); await M.waitForSelector('#modais .modal', { timeout: 10000 });
  await M.click('#modais footer .btn.danger, #modais footer button:has-text("Remover")');
  await M.waitForFunction(() => /Sem chave/.test(document.querySelector('#igPainel')?.textContent || ''), null, { timeout: 20000 });
  chk('6 · "Remover chave salva" apaga só a chave: o painel volta a "Sem chave" e o Postgres fica sem a chave', psql(`SELECT coalesce(dados->'ia'->>'chave','') FROM documentos WHERE caminho='config/integracoes'`) === '' && /Sem chave/.test(await M.evaluate(() => document.querySelector('#igPainel')?.textContent || '')));
  await M.context().close(); await derrubar();

  /* ============================== FASE B · só a variável de ambiente do Netlify ============================== */
  await sleep(500); await subir({ ANTHROPIC_API_KEY: KENV });
  ({ p: M } = await aba());
  await enviar(M, { cpf: '529.982.247-25', senha: NOVA }); await pronto(M); await M.evaluate(() => __esp(600));
  visto.length = 0; await abrirNovo(M);
  await M.waitForSelector('#modais [data-ct-pdf]', { state: 'attached', timeout: 15000 }).catch(() => { });
  const b1 = await M.evaluate(() => ({ botao: document.querySelector('#modais [data-ct-ia-botao]')?.textContent.trim() || '', rotulo: document.querySelector('#modais [data-ct-ia-rotulo]')?.textContent || '', indisp: /indisponível/.test(document.querySelector('#modais .leitor-ia')?.textContent || '') }));
  chk('7 · só com ANTHROPIC_API_KEY no ambiente (sem chave no banco): o botão de leitura aparece sozinho, indicando "variável do Netlify"', /^Selecionar PDF para leitura com IA/.test(b1.botao) && !b1.indisp && /variável do Netlify/.test(b1.rotulo), b1);
  await M.setInputFiles('#modais [data-ct-pdf]', PDF_TEXTO);
  await M.waitForFunction(() => /preenchidos pela IA|Não foi possível ler/.test(document.querySelector('#modais #ctIaResultado')?.textContent || ''), null, { timeout: 40000 });
  const f2 = await campos(M);
  chk('7b · a leitura funciona com a chave da variável de ambiente (o servidor mandou ANTHROPIC_API_KEY ao provedor) e preenche os campos', visto.at(-1)?.h['x-api-key'] === KENV && f2.locador === 'EMPREENDIMENTOS EXEMPLO LTDA' && Number(f2.condominio) === 1800 && Number(f2.fundo_promocao) === 950, { k: visto.at(-1)?.h['x-api-key'], f2 });
  chk('7c · a chave da variável de ambiente também nunca aparece em resposta ou na tela', respostas.every(r => !r.txt.includes('E2E-AMBIENTE')) && !(await M.evaluate(() => document.documentElement.outerHTML.includes('E2E-AMBIENTE'))));
  await M.evaluate(() => { document.querySelectorAll('#modais .overlay [data-x]').forEach(x => x.click()); App.ir('integracoes'); }); await M.waitForSelector('#igPainel', { timeout: 15000 });
  chk('7d · Integrações mostra "Configurada · variável de ambiente do Netlify" (sem a chave) e não oferece "Remover chave salva"', await M.evaluate(() => { const t = document.querySelector('#igPainel')?.textContent || ''; return /Configurada/.test(t) && /variável de ambiente do Netlify/.test(t) && !/E2E-AMBIENTE/.test(t) && !document.querySelector('button[data-a="ig-remover"]'); }));

  /* 8 · usuário comum que só EDITA contratos (sem permissão de ler a tabela de integrações) */
  psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('usuarios/e2e-ia-ed', 'usuarios', 'e2e-ia-ed', '${JSON.stringify({ perfil: 'OPERACIONAL', nome: 'Editor IA E2E', cpf: '11144477735', ativo: true, permissoes: { contratos: 'modificar', lojas: 'ler' }, trocarSenha: false, senha: gerar('Teste2026Ab', 'sal-e2e-ia') }).replace(/'/g, "''")}'::jsonb) ON CONFLICT (caminho) DO NOTHING`);
  const { p: E } = await aba(); await enviar(E, { cpf: '111.444.777-35', senha: 'Teste2026Ab' }); await pronto(E); await E.evaluate(() => __esp(600));
  visto.length = 0; await abrirNovo(E); await E.waitForSelector('#modais [data-ct-pdf]', { state: 'attached', timeout: 15000 }).catch(() => { });
  const u1 = await E.evaluate(() => ({ botao: !!document.querySelector('#modais [data-ct-ia-botao]'), rotulo: document.querySelector('#modais [data-ct-ia-rotulo]')?.textContent || '', menuInteg: [...document.querySelectorAll('#mainnav button, #mainnav a')].some(x => /Integra/.test(x.textContent)), pode: IntegracoesIA.pode() }));
  await E.setInputFiles('#modais [data-ct-pdf]', PDF_TEXTO);
  await E.waitForFunction(() => /preenchidos pela IA|Não foi possível ler/.test(document.querySelector('#modais #ctIaResultado')?.textContent || ''), null, { timeout: 40000 });
  const f3 = await campos(E);
  const lerCfg = await E.evaluate(async () => (await fetch('/api/docs?caminho=' + encodeURIComponent('config/integracoes'), { headers: { 'x-painel': '1' } })).status);
  chk('8 · um usuário comum que só edita Contratos usa o leitor com IA (mesmo sem poder abrir Integrações nem ler config/integracoes — 403 na API de documentos)', u1.botao && /variável do Netlify/.test(u1.rotulo) && !u1.menuInteg && !u1.pode && lerCfg === 403 && f3.locador === 'EMPREENDIMENTOS EXEMPLO LTDA' && Number(f3.valor_atual) === 12500 && visto.at(-1)?.h['x-api-key'] === KENV, { u1, lerCfg, f3 });
  const salvaComum = await E.evaluate(async () => { const r = await fetch('/api/ia-ler-documento', { method: 'POST', headers: { 'x-painel': '1', 'content-type': 'application/json' }, body: JSON.stringify({ acao: 'salvar', provedor: 'anthropic', chave: 'sk-ant-INTRUSO-000000000000000000000' }) }); return r.status; });
  chk('8b · esse usuário NÃO consegue salvar nem trocar a chave (403)', salvaComum === 403 && psql(`SELECT count(*) FROM documentos WHERE caminho='config/integracoes' AND dados->'ia'->>'chave' LIKE '%INTRUSO%'`) === '0');

  chk('sem erros de JavaScript no painel durante todo o fluxo', errs.length === 0, errs.slice(0, 6));
  await b.close(); ia.close(); await derrubar();
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); process.exit(FAIL.length ? 1 : 0);
})().catch(async e => { console.error('ERRO', e); try { await derrubar(); } catch { } process.exit(2); });
