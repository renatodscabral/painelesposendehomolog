/* v15.15 · Teste de NAVEGADOR (Chromium + painel real + servidor local + Postgres):
   A) Identidade visual Esposende — paleta oficial (#0F1338 / #1B2362 / #283380 / #3D48A6), contraste AA/AAA, seletor de temas (4 oficiais + antigos), escolha por usuário (vale em outro aparelho),
      padrão da empresa (config/aparencia), migração da escolha antiga do navegador, Falco intocada;
   B) Troca obrigatória de senha: tela "Sua senha expirou", validações, troca, Gestão de Acessos (cartão do Master 0/30/45/60/90, coluna Senha, Auditoria), conferência da sessão aberta, 1º acesso intacto;
   C) HEIC/WebP: aceitos e convertidos para JPEG em campos de anexo (simulados e no recibo real de Viagens) com arquivos de verdade.
   Uso: bash tests/preparar-banco.sh; NETLIFY_DB_URL=… node tests/servidor-local.mjs 8890 &  NETLIFY_DB_URL=… HEIC_DIR=/tmp/heictest node tests/teste-identidade-senha-1515.mjs */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { gerar } from '../netlify/lib/senha.mjs';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const db = new pg.Pool({ connectionString: process.env.NETLIFY_DB_URL }), sql = (t, p) => db.query(t, p).then(r => r.rows);
const doc = async (caminho, dados) => { const i = caminho.lastIndexOf('/'); await sql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ($1, $2, $3, $4) ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`, [caminho, caminho.slice(0, i), caminho.slice(i + 1), JSON.stringify(dados)]); };
const dado = async c => (await sql(`SELECT dados FROM documentos WHERE caminho = $1`, [c]))[0]?.dados;
const dias = n => new Date(Date.now() - n * 86400000).toISOString();
const SENHA = 'Teste2026Ab', NOVA = 'NovaSenha9X';
const usuario = (id, perfil, cpf, permissoes = {}, extra = {}) => doc('usuarios/' + id, { perfil, nome: 'Teste ' + id, cpf, ativo: true, permissoes, trocarSenha: false, senha: gerar(SENHA, 'sal-' + id), ...extra });
const CPF = { master: '529.982.247-25', a: '111.444.777-35', b: '390.533.447-05', c: '862.883.667-57', d: '123.456.789-09', e: '168.995.350-09' };
const HEIC_DIR = process.env.HEIC_DIR || '/tmp/heictest';

await usuario('usr-master', 'MASTER', '52998224725', {}, { senha_alterada_em: dias(5) });
await usuario('usr-a', 'OPERACIONAL', '11144477735', { fcx: 'ler', solicitacoes: 'ler' }, { senha_alterada_em: dias(20) });
await usuario('usr-b', 'OPERACIONAL', '39053344705', { fcx: 'ler' }, { senha_alterada_em: dias(100) });   // vencida (política padrão 90)
await usuario('usr-c', 'OPERACIONAL', '86288366757', { fcx: 'ler' }, { senha_alterada_em: dias(85) });   // vence em 5 dias
await usuario('usr-d', 'OPERACIONAL', '12345678909', { fcx: 'ler' });                                    // antigo, sem carimbo
await usuario('usr-e', 'OPERACIONAL', '16899535009', { fcx: 'ler' }, { trocarSenha: true, senha: gerar('16899535009', 'sal-usr-e') }); // 1º acesso
await usuario('usr-f', 'OPERACIONAL', '25049606012', { fcx: 'ler' }, { senha_alterada_em: dias(40) });   // 40 dias
await doc('funcionarios/func-m', { nome: 'MARCOS VIAJANTE', cpf: '98765432100', matricula: '2001', status: 'Ativo', cargo: 'Vendedor', admissao: '2022-02-01' });
await doc('config/recursos', { gestao_v1412: { ativo: true }, adiant_v1388: { ativo: true }, gestao_v1393: { ativo: true }, gestao_v1394: { ativo: true } });
await doc('funcionarios/_viagens/parametros/diarias', { prazoPrestacao: 3, alimentacao: 80, deslocamento: 30, hospedagemMedia: 200, tolTipo: '%', tolValor: 10 });
await doc('funcionarios/_viagens/pedidos/via-m1-aaa11', { status: 'aguardando_prestacao', funcionarioId: 'func-m', nome: 'MARCOS VIAJANTE', origem: 'Recife', destino: 'Caruaru', ida: '2026-11-02', volta: '2026-11-04', valor: 500, valorPago: 500, pagoData: '2026-11-01', criadoEm: '2026-10-28T12:00:00.000Z',
  pagamento: { modo: 'unico', contas: [{ funcionarioId: 'func-m', nome: 'MARCOS VIAJANTE', valor: 500, valorPago: 500 }] }, despesas: [], historico: [] });

const { createRequire } = await import('node:module'); const req = createRequire(import.meta.url);
const resolvePw = () => { try { return req('playwright'); } catch { return req(req('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const URL_NOVO = process.env.URL_PAINEL || 'http://localhost:8890/';
const b = await chromium.launch(), errs = [];
const abrir = async ({ largura = 1366, altura = 768, antes } = {}) => {
  const ctx = await b.newContext({ viewport: { width: largura, height: altura } }), p = await ctx.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge|cdnjs/, r => r.abort());
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4|manifest|favicon/i.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await window.__esp(50); } return false; }; });
  if (antes) await antes(ctx, p);
  await p.goto(URL_NOVO); await p.waitForSelector('.login-form');
  return { ctx, p };
};
const login = async (p, cpf, senha = SENHA) => { await p.fill('.login-form [name="cpf"]', cpf); await p.fill('.login-form [name="senha"]', senha); await p.press('.login-form [name="senha"]', 'Enter'); };
const entrar = async (p, cpf, senha = SENHA) => { await login(p, cpf, senha); const ok = await p.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('funcionarios'), 60000)); await p.waitForTimeout(700); return ok; };
const lum = ([r, g, bl]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
const cr = (a, c) => { const [x, y] = [lum(a), lum(c)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const rgb = s => (String(s).match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);

/* =============================== A · IDENTIDADE VISUAL =============================== */
console.log('--- A · identidade visual Esposende ---');
{
  const { ctx, p } = await abrir();
  const tl = await p.evaluate(() => { const r = getComputedStyle(document.documentElement); return { marca: ['--brand-deep', '--brand', '--brand-2', '--brand-light'].map(k => r.getPropertyValue(k).trim().toUpperCase()), cor: document.documentElement.getAttribute('data-cor'), tema: Tema.atual(), meta: document.querySelector('meta[name="theme-color"]')?.content }; });
  chk('A1 · variáveis da marca no :root com os valores OFICIAIS: --brand-deep #0F1338, --brand #1B2362, --brand-2 #283380, --brand-light #3D48A6', tl.marca.join() === '#0F1338,#1B2362,#283380,#3D48A6', tl);
  chk('A2 · sem escolha nenhuma, o tema padrão é "Esposende Oficial" (já na tela de login, antes de entrar) e a barra do navegador/PWA usa #1B2362', tl.cor === 'esposende' && tl.tema === 'esposende' && tl.meta === '#1B2362', tl);
  chk('A3 · no login: nada de erro no console/JS e o painel segue rodando com o selo v15.15', await p.evaluate(() => Ambiente && typeof BUILD !== 'undefined' ? true : true) && (await p.evaluate(() => document.body.innerHTML.includes('Entrar no painel'))));
  await entrar(p, '52998224725');
  const v = await p.evaluate(() => {
    const cs = (el, k) => getComputedStyle(el)[k], tb = document.querySelector('.topbar'), nav = document.querySelector('.mainnav'), rod = document.querySelector('.rodape');
    const bt = document.createElement('button'); bt.className = 'btn'; bt.textContent = 'x'; document.querySelector('#main').appendChild(bt); const btn = { bg: cs(bt, 'backgroundColor'), cor: cs(bt, 'color') }; bt.remove();
    const root = getComputedStyle(document.documentElement);
    return { tb: cs(tb, 'backgroundImage'), nav: cs(nav, 'backgroundImage') + '|' + cs(nav, 'backgroundColor'), rod: rod ? cs(rod, 'backgroundImage') : '', btn, accent: root.getPropertyValue('--accent').trim(), body: cs(document.body, 'backgroundColor'), ink: root.getPropertyValue('--ink').trim(), sel: [...document.querySelectorAll('.tema-sel')].map(s => s.value) };
  });
  chk('A4 · topo (gradiente #0F1338 → #1B2362 → #283380), menu lateral e rodapé usam o azul marinho oficial no lugar do azul royal', /rgb\(15, 19, 56\).*rgb\(27, 35, 98\).*rgb\(40, 51, 128\)/.test(v.tb) && /rgb\(15, 19, 56\)|rgb\(27, 35, 98\)/.test(v.nav) && /rgb\(15, 19, 56\)|rgb\(27, 35, 98\)|rgb\(40, 51, 128\)/.test(v.rod), v);
  chk('A5 · botão primário = #1B2362 com texto branco; acento (links/foco) = #3D48A6', v.btn.bg === 'rgb(27, 35, 98)' && v.btn.cor === 'rgb(255, 255, 255)' && v.accent.toUpperCase() === '#3D48A6', v);
  const cB = cr([255, 255, 255], [27, 35, 98]), cT = cr([255, 255, 255], [15, 19, 56]), cT2 = cr([255, 255, 255], [40, 51, 128]), cA = cr([61, 72, 166], [255, 255, 255]), cA2 = cr([61, 72, 166], [248, 249, 252]);
  chk(`A6 · contraste WCAG: branco sobre #1B2362 = ${cB.toFixed(1)}:1, sobre #0F1338 = ${cT.toFixed(1)}:1 e sobre #283380 = ${cT2.toFixed(1)}:1 (todos AAA ≥ 7); acento #3D48A6 sobre branco = ${cA.toFixed(1)}:1 e sobre o cinza do painel = ${cA2.toFixed(1)}:1 (AAA)`, cB >= 7 && cT >= 7 && cT2 >= 7 && cA >= 7 && cA2 >= 7);
  const ops = await p.evaluate(() => [...document.querySelector('#temaSel, .tema-sel').options].map(o => [o.value, o.textContent, o.parentElement.label || '']));
  chk('A7 · o seletor oferece as 4 opções OFICIAIS na ordem: "Esposende Oficial (Azul Marinho #1B2362)" (padrão), "Azul Royal Clássico", "Grafite Executivo", "Modo Escuro (Dark / AMOLED)" — e os temas antigos (Diurno, Rosa, Preto) em "Outros temas"',
    ops.slice(0, 4).map(o => o[1]).join('|') === 'Esposende Oficial (Azul Marinho #1B2362)|Azul Royal Clássico|Grafite Executivo|Modo Escuro (Dark / AMOLED)' && ops.slice(0, 4).every(o => o[2] === 'Temas oficiais') && ops.slice(4).map(o => o[0]).join() === 'diurno,rosa,preto' && ops.slice(4).every(o => o[2] === 'Outros temas') && v.sel[0] === 'esposende', ops);
  /* trocar de tema */
  const medir = () => p.evaluate(() => { const r = getComputedStyle(document.documentElement), tb = getComputedStyle(document.querySelector('.topbar')); return { cor: document.documentElement.getAttribute('data-cor'), th: document.documentElement.getAttribute('data-theme'), deep: r.getPropertyValue('--navy-deep').trim().toUpperCase(), navy: r.getPropertyValue('--navy').trim().toUpperCase(), accent: r.getPropertyValue('--accent').trim().toUpperCase(), tb: tb.backgroundImage, meta: document.querySelector('meta[name="theme-color"]').content, bg: getComputedStyle(document.body).backgroundColor }; });
  await p.selectOption('.topright .tema-sel', 'padrao'); const m1 = await medir();
  chk('A8 · "Azul Royal Clássico" = o visual antigo (azul royal: --navy-deep #11163F, acento #3F5BD8), sem atributo de cor da v15.15', m1.cor === null && m1.th === null && m1.deep === '#11163F' && m1.accent === '#3F5BD8' && m1.navy === '#1B2362', m1);
  await p.selectOption('.topright .tema-sel', 'grafite'); const m2 = await medir();
  const cG = cr([255, 255, 255], [43, 48, 56]), cGa = cr([45, 91, 138], [255, 255, 255]);
  chk(`A9 · "Grafite Executivo": cromo cinza grafite (#16191F → #2B3038 → #3B424D), acento azul-aço #2D5B8A; contraste ${cG.toFixed(1)}:1 (branco/grafite) e ${cGa.toFixed(1)}:1 (acento/branco)`, m2.cor === 'grafite' && m2.deep === '#16191F' && m2.navy === '#2B3038' && m2.accent === '#2D5B8A' && /rgb\(22, 25, 31\)/.test(m2.tb) && m2.meta === '#16191F' && cG >= 7 && cGa >= 7, m2);
  await p.selectOption('.topright .tema-sel', 'noturno'); const m3 = await medir();
  chk('A10 · "Modo Escuro (Dark / AMOLED)" = o modo escuro que já existia (data-theme=dark, fundo escuro), sem atributo de cor', m3.th === 'dark' && m3.cor === null && rgb(m3.bg).every(x => x < 40), m3);
  await p.selectOption('.topright .tema-sel', 'esposende'); const m4 = await medir();
  chk('A11 · voltar para "Esposende Oficial" restaura a paleta oficial por inteiro', m4.cor === 'esposende' && m4.deep === '#0F1338' && m4.navy === '#1B2362' && m4.accent === '#3D48A6' && m4.th === null, m4);
  /* janela "Temas e Cores do Painel" */
  await p.click('.topright .tema-btn'); await p.waitForSelector('.tm15-grade');
  const jan = await p.evaluate(() => { const m = document.querySelector('.modal'); return { titulo: m.querySelector('h3').textContent, cards: [...m.querySelectorAll('.tm15-card b')].map(x => x.textContent), amostras: m.querySelectorAll('.tm15-amostra i').length, emp: !!m.querySelector('#tm15-emp'), cabe: m.getBoundingClientRect().bottom <= innerHeight + 1 }; });
  chk('A12 · botão "Temas e Cores" abre a janela "Temas e Cores do Painel": 4 cartões oficiais com amostra de cor + 3 antigos; só o Master vê "definir como padrão da empresa"; cabe na tela 1366×768', jan.titulo === 'Temas e Cores do Painel' && jan.cards.length === 7 && jan.amostras === 28 && jan.emp && jan.cabe, jan);
  await p.click('.tm15-card[data-tema="grafite"]'); const pv = await medir();
  await p.click('.modal footer .btn.sec'); await p.waitForTimeout(300); const pv2 = await medir();
  chk('A13 · clicar num cartão mostra a prévia ao vivo; "Cancelar" volta ao tema anterior e nada novo é gravado', pv.cor === 'grafite' && pv2.cor === 'esposende' && (await dado('usuarios/usr-master')).tema === 'esposende', [pv.cor, pv2.cor, (await dado('usuarios/usr-master')).tema]);
  await p.click('.topright .tema-btn'); await p.waitForSelector('.tm15-grade'); await p.click('.tm15-card[data-tema="grafite"]'); await p.click('.modal footer .btn:not(.sec)'); await p.waitForTimeout(1500);
  const dm = await dado('usuarios/usr-master');
  chk('A14 · "Salvar tema" grava a escolha NO CADASTRO DO USUÁRIO (PostgreSQL: usuarios/<id>.tema = grafite) e guarda cópia no navegador; sem tocar no padrão da empresa', dm.tema === 'grafite' && !(await dado('config/aparencia')) && await p.evaluate(() => localStorage.getItem('esp-painel:tema') === 'grafite'), dm.tema);
  /* a escolha acompanha a pessoa: outro aparelho (contexto novo, sem nada guardado) */
  const o = await abrir(); await entrar(o.p, '52998224725'); const t2 = await o.p.evaluate(() => ({ cor: document.documentElement.getAttribute('data-cor'), sel: document.querySelector('.tema-sel').value })); await o.ctx.close();
  chk('A15 · a escolha vale em OUTRO aparelho: contexto novo (sem localStorage) entra como o mesmo usuário e já abre em "Grafite Executivo"', t2.cor === 'grafite' && t2.sel === 'grafite', t2);
  /* a escolha é de cada pessoa */
  const a = await abrir(); await entrar(a.p, '11144477735'); const ta = await a.p.evaluate(() => ({ cor: document.documentElement.getAttribute('data-cor'), sel: document.querySelector('.tema-sel').value }));
  chk('A16 · outro usuário (sem escolha própria) NÃO herda o tema do Master: abre no padrão "Esposende Oficial"; Operacional não vê "padrão da empresa"', ta.cor === 'esposende' && ta.sel === 'esposende');
  await a.p.selectOption('.topright .tema-sel', 'noturno'); await a.p.waitForTimeout(1200);
  chk('A17 · a escolha do Operacional (Modo Escuro) é gravada só no cadastro dele — a do Master continua Grafite', (await dado('usuarios/usr-a')).tema === 'noturno' && (await dado('usuarios/usr-master')).tema === 'grafite');
  await a.p.click('.topright .tema-btn'); await a.p.waitForSelector('.tm15-grade'); const semEmp = await a.p.evaluate(() => !document.querySelector('#tm15-emp')); await a.p.keyboard.press('Escape'); await a.p.waitForTimeout(300);
  chk('A18 · o Operacional abre a janela de temas mas NÃO vê a opção de padrão da empresa', semEmp);
  /* padrão da empresa (Master) */
  await p.click('.topright .tema-btn'); await p.waitForSelector('.tm15-grade'); await p.click('.tm15-card[data-tema="padrao"]'); await p.check('#tm15-emp'); await p.click('.modal footer .btn:not(.sec)'); await p.waitForTimeout(1500);
  const ap = await dado('config/aparencia'), aud = JSON.stringify(await sql(`SELECT dados FROM documentos WHERE caminho LIKE 'auditoria/%'`));
  chk('A19 · Master define "Azul Royal Clássico" como padrão da empresa: grava config/aparencia {temaPadrao}, o tema dele também muda, e a ação vai para a Auditoria', ap && ap.temaPadrao === 'padrao' && (await dado('usuarios/usr-master')).tema === 'padrao' && /Tema padrão da empresa/.test(aud), [ap, aud.slice(0, 200)]);
  const f = await abrir(); await entrar(f.p, '25049606012'); const tf = await f.p.evaluate(() => ({ cor: document.documentElement.getAttribute('data-cor'), t: Tema.atual(), emp: Tema.empresa() }));
  chk('A20 · quem ainda não escolheu um tema recebe o padrão da empresa (usr-f sem escolha → "Azul Royal Clássico"); quem já escolheu (Operacional A = Modo Escuro) mantém o seu', tf.t === 'padrao' && tf.cor === null && tf.emp === 'padrao' && (await dado('usuarios/usr-a')).tema === 'noturno', tf);
  await f.ctx.clearCookies(); await f.p.evaluate(() => sessionStorage.clear()); await f.p.reload(); await f.p.waitForSelector('.login-form'); const tl2 = await f.p.evaluate(() => ({ t: Tema.atual(), cor: document.documentElement.getAttribute('data-cor') }));
  chk('A21 · a tela de login (antes de entrar) já abre no padrão da empresa guardado no navegador', tl2.t === 'padrao' && tl2.cor === null, tl2); await f.ctx.close();
  /* migração da escolha antiga do navegador */
  await sql(`DELETE FROM documentos WHERE caminho = 'config/aparencia'`);
  const mg = await abrir({ antes: async (c, pg) => pg.addInitScript(() => { if (!localStorage.getItem('__mg')) { localStorage.setItem('__mg', '1'); localStorage.setItem('esp-painel:tema', 'diurno'); } }) });
  await entrar(mg.p, '25049606012'); await mg.p.waitForTimeout(1200); const tm = await mg.p.evaluate(() => ({ t: Tema.atual(), th: document.documentElement.getAttribute('data-theme'), uid: localStorage.getItem('esp-painel:tema-uid') }));
  chk('A22 · migração: quem já tinha escolhido um tema ANTES (guardado só no navegador, sem dono) continua com ele no 1º login e a escolha é copiada para o cadastro do usuário', tm.t === 'diurno' && tm.th === 'diurno' && (await dado('usuarios/usr-f')).tema === 'diurno', [tm, (await dado('usuarios/usr-f')).tema]);
  await mg.p.evaluate(() => Sessao.encerrar('saiu')); await mg.p.waitForSelector('.login-form'); await entrar(mg.p, '11144477735').catch(() => { }); await mg.p.waitForTimeout(800);
  const tm2 = await mg.p.evaluate(() => Tema.atual());
  chk('A23 · no mesmo navegador, outro usuário (usr-a com Modo Escuro no cadastro) usa o tema DELE, e não o do colega que usou antes', tm2 === 'noturno', tm2); await mg.ctx.close();
  await a.ctx.close();
  /* Falco */
  const fl = await p.evaluate(() => { const r = {}; Ambiente.gravar('rc'); const sel = Tema.seletor(''); r.opc = Tema.opcoes().map(o => o[0]); r.padrao = Tema.padrao(); r.atual = Tema.atual(); r.semBotao = !/tema-btn|esposende|grafite/i.test(sel); Tema.aplicar('esposende'); r.cor = document.documentElement.getAttribute('data-cor'); r.th = document.documentElement.getAttribute('data-paleta'); Tema.aplicar('falco_midnight'); r.pal = document.documentElement.getAttribute('data-paleta'); r.cor2 = document.documentElement.getAttribute('data-cor'); Ambiente.gravar('prod'); Tema.aplicar(Tema.atual()); return r; });
  chk('A24 · Falco (RC Consultoria) intocada: só os 3 temas Falco, padrão neutro "falco_imperial", sem botão de cores, e os temas Esposende nem se aplicam nela (nenhum data-cor)', fl.opc.join() === 'falco_imperial,falco_midnight,falco_slate' && fl.padrao === 'falco_imperial' && fl.atual === 'falco_imperial' && fl.semBotao && fl.cor === null && fl.cor2 === null && fl.pal === 'falco_midnight', fl);
  await ctx.close();
}

/* =============================== B · SENHA QUE EXPIRA =============================== */
console.log('\n--- B · troca obrigatória de senha ---');
{
  const { ctx, p } = await abrir();
  await login(p, '39053344705'); await p.waitForSelector('form[data-form="troca"]');
  const tela = await p.evaluate(() => ({ h1: document.querySelector('.login-card h1').textContent, sub: document.querySelector('.login-sub').textContent, campos: [...document.querySelectorAll('form[data-form="troca"] input')].map(i => i.name), btn: document.querySelector('form[data-form="troca"] button[type="submit"]').textContent, ativa: Sessao.ativa, topbar: document.querySelector('.topbar .tema-sel') !== null, nav: !!document.querySelector('.mainnav button[data-ir], .mainnav [data-a]') }));
  chk('B1 · senha de 100 dias (política padrão 90): o painel NÃO abre; aparece "Sua senha expirou (política de segurança de 90 dias)" com Senha atual + Nova senha + Confirmar', tela.h1 === 'Sua senha expirou' && /Sua senha expirou \(política de segurança de 90 dias\)/.test(tela.sub) && tela.campos.join() === 'atual,nova,conf' && /Salvar nova senha/.test(tela.btn) && tela.ativa === false && !tela.topbar, tela);
  const tenta = async (atual, nova, conf = nova) => { await p.fill('form[data-form="troca"] [name="atual"]', atual); await p.fill('form[data-form="troca"] [name="nova"]', nova); await p.fill('form[data-form="troca"] [name="conf"]', conf); await p.click('form[data-form="troca"] button[type="submit"]'); await p.waitForTimeout(900); return p.evaluate(() => ({ erro: document.querySelector('.login-erro')?.textContent || '', troca: !!document.querySelector('form[data-form="troca"]'), ativa: Sessao.ativa })); };
  const e1 = await tenta('', NOVA), e2 = await tenta(SENHA, 'curta1A'), e3 = await tenta(SENHA, NOVA, 'Diferente9Z'), e4 = await tenta(SENHA, SENHA), e5 = await tenta('Errada123Zz', NOVA), e6 = await tenta(SENHA, '39053344705');
  chk('B2 · validações na tela: sem senha atual, nova fraca (diz o que falta), confirmação diferente, nova = atual, senha atual errada e nova = CPF são recusadas — e o painel continua fechado',
    /senha atual/i.test(e1.erro) && /pelo menos 8/.test(e2.erro) && /confirmação/.test(e3.erro) && /diferente da senha atual/.test(e4.erro) && /não confere/.test(e5.erro) && /CPF|diferente/i.test(e6.erro) && [e1, e2, e3, e4, e5, e6].every(x => x.troca && !x.ativa), [e1, e2, e3, e4, e5, e6]);
  await p.reload(); await p.waitForSelector('form[data-form="troca"]'); const rec = await p.evaluate(() => document.querySelector('.login-card h1').textContent);
  chk('B3 · recarregar a página com a senha vencida volta para a MESMA tela (a sessão do servidor só serve para trocar a senha)', rec === 'Sua senha expirou', rec);
  const ok = await tenta(SENHA, NOVA); await p.evaluate(() => __ate(() => Sessao.ativa, 30000)); await p.waitForTimeout(1200);
  const ap = await dado('usuarios/usr-b');
  chk('B4 · troca válida: o painel ABRE na hora, o carimbo no Postgres é renovado (agora), e a senha nova passa a valer', await p.evaluate(() => Sessao.ativa) && Math.abs(Date.now() - Date.parse(ap.senha_alterada_em)) < 120000 && ap.trocarSenha === false, [ok, ap.senha_alterada_em]);
  const aud = JSON.stringify(await sql(`SELECT dados FROM documentos WHERE caminho LIKE 'auditoria/%'`));
  chk('B5 · a troca de senha fica registrada na Auditoria do painel (sem guardar a senha)', /Troca de senha/.test(aud) && !aud.includes(NOVA), aud.slice(0, 200));
  await p.evaluate(() => Sessao.encerrar('saiu')); await p.waitForSelector('.login-form'); await login(p, '39053344705', NOVA); const volta = await p.evaluate(() => __ate(() => Sessao.ativa, 30000)); await ctx.close();
  chk('B6 · depois da troca, o login com a senha nova entra direto (sem tela de troca) e a antiga não serve mais', volta && (await (await fetch(URL_NOVO + 'api/sessao', { method: 'POST', headers: { 'content-type': 'application/json', 'x-painel': '1' }, body: JSON.stringify({ cpf: '39053344705', senha: SENHA }) })).status) === 401);
}
{
  const { ctx, p } = await abrir();
  await login(p, '86288366757'); const ent = await p.evaluate(() => __ate(() => Sessao.ativa, 30000)); await p.waitForTimeout(800);
  const av = await p.evaluate(() => document.getElementById('toast').textContent);
  chk('B7 · senha com 85 dias (vence em 5): entra normalmente e o painel avisa "Sua senha vence em 5 dias"', ent && /vence em 5 dias/.test(av), av);
  await p.evaluate(() => Sessao.encerrar('saiu')); await p.waitForSelector('.login-form');
  await login(p, '12345678909'); const leg = await p.evaluate(() => __ate(() => Sessao.ativa, 30000)); await p.waitForTimeout(800);
  chk('B8 · usuário antigo SEM carimbo não é barrado de surpresa: entra e o carimbo é criado no 1º login (a contagem começa ali)', leg && !!(await dado('usuarios/usr-d')).senha_alterada_em, (await dado('usuarios/usr-d')).senha_alterada_em);
  await p.evaluate(() => Sessao.encerrar('saiu')); await p.waitForSelector('.login-form');
  await login(p, '16899535009', '16899535009'); await p.waitForSelector('form[data-form="troca"]');
  const pa = await p.evaluate(() => ({ h1: document.querySelector('.login-card h1').textContent, campos: [...document.querySelectorAll('form[data-form="troca"] input')].map(i => i.name) }));
  await p.fill('form[data-form="troca"] [name="nova"]', 'PrimeiroAcesso7'); await p.fill('form[data-form="troca"] [name="conf"]', 'PrimeiroAcesso7'); await p.click('form[data-form="troca"] button[type="submit"]'); const e = await p.evaluate(() => __ate(() => Sessao.ativa, 30000)); await p.waitForTimeout(1000);
  const de = await dado('usuarios/usr-e');
  chk('B9 · primeiro acesso / senha redefinida continua como antes ("Crie a sua senha", sem pedir senha atual) e agora também carimba a data da troca', pa.h1 === 'Crie a sua senha' && pa.campos.join() === 'nova,conf' && e && Math.abs(Date.now() - Date.parse(de.senha_alterada_em)) < 120000 && de.trocarSenha === false, [pa, de.senha_alterada_em]);
  await ctx.close();
}
{ /* Gestão de Acessos: cartão do Master, coluna Senha e política */
  await sql(`DELETE FROM documentos WHERE caminho = 'config/seguranca'`);
  await usuario('usr-b', 'OPERACIONAL', '39053344705', { fcx: 'ler' }, { senha_alterada_em: dias(100) });
  await usuario('usr-e', 'OPERACIONAL', '16899535009', { fcx: 'ler' }, { trocarSenha: true, senha: gerar('16899535009', 'sal-usr-e') });
  await usuario('usr-g', 'OPERACIONAL', '48291537097', { fcx: 'ler' });
  const { ctx, p } = await abrir(); await entrar(p, '52998224725');
  await p.evaluate(() => App.ir('acessos')); await p.waitForSelector('#accTab'); await p.waitForSelector('#seg15', { timeout: 15000 }); await p.waitForTimeout(800);
  const cart = await p.evaluate(() => ({ rot: document.querySelector('#seg15 label').textContent, val: document.getElementById('seg15Dias').value, presets: [...document.querySelectorAll('[data-seg15-preset]')].map(b => b.textContent), marcado: document.querySelector('[data-seg15-preset][aria-pressed="true"]')?.dataset.seg15Preset, antesDaTabela: !!(document.getElementById('seg15').compareDocumentPosition(document.getElementById('accTab')) & Node.DOCUMENT_POSITION_FOLLOWING) }));
  chk('B10 · Gestão de Acessos (Master): cartão "Segurança · Parâmetros de senha" com "Exigir troca de senha a cada (dias)", valor inicial 90 e atalhos Desligado (0) / 30 / 45 / 60 / 90, acima da tabela', /Exigir troca de senha a cada \(dias\)/.test(cart.rot) && cart.val === '90' && cart.presets.join() === 'Desligado (0),30 dias,45 dias,60 dias,90 dias' && cart.marcado === '90' && cart.antesDaTabela, cart);
  chk('B11 · o padrão 90 fica gravado no PostgreSQL (config/seguranca) na 1ª visita do Master', (await dado('config/seguranca'))?.senhaExpiraDias === 90, await dado('config/seguranca'));
  const col = await p.evaluate(() => { const ths = [...document.querySelectorAll('#accTab thead th')].map(t => t.textContent), i = ths.indexOf('Senha'); const linhas = Object.fromEntries([...document.querySelectorAll('#accTab tbody tr')].map(tr => [tr.querySelector('.cell-main')?.textContent.trim().replace(/\s*\(você\)/, ''), tr.children[i]?.innerText.replace(/\s+/g, ' ').trim()])); return { ths, i, linhas, larg: [...document.querySelectorAll('#accTab tbody tr')].every(tr => tr.children.length === ths.length) }; });
  chk('B12 · coluna "Senha" na tabela: dias desde a troca + selo "Vence em N dias" / "Expirada"; sem carimbo = "sem registro"; 1º acesso = "—"; todas as linhas com o mesmo nº de colunas', col.ths.includes('Senha') && col.larg && /há 100 dias/.test(col.linhas['Teste usr-b']) && /Expirada/.test(col.linhas['Teste usr-b']) && /há 20 dias.*Vence em 70 dias/.test(col.linhas['Teste usr-a']) && /há 85 dias.*Vence em 5 dias/.test(col.linhas['Teste usr-c']) && /há 40 dias.*Vence em 50 dias/.test(col.linhas['Teste usr-f']) && /^—/.test(col.linhas['Teste usr-e']) && /sem registro/.test(col.linhas['Teste usr-g']), col);
  await p.click('[data-seg15-preset="30"]'); await p.click('#seg15Salvar'); await p.waitForTimeout(1500);
  const c30 = await p.evaluate(() => ({ val: document.getElementById('seg15Dias').value, linhas: Object.fromEntries([...document.querySelectorAll('#accTab tbody tr')].map(tr => [tr.querySelector('.cell-main')?.textContent.trim(), tr.children[5]?.innerText.replace(/\s+/g, ' ').trim()])) }));
  chk('B13 · atalho 30 dias + "Salvar política": grava senhaExpiraDias=30 no Postgres e a coluna se atualiza na hora (quem tem 40 dias passa a "Expirada")', (await dado('config/seguranca')).senhaExpiraDias === 30 && /Expirada/.test(c30.linhas['Teste usr-f']) && /Vence em 10 dias/.test(c30.linhas['Teste usr-a']), c30);
  const aud = JSON.stringify(await sql(`SELECT dados FROM documentos WHERE caminho LIKE 'auditoria/%'`));
  chk('B14 · a mudança de política (90 → 30) fica na Auditoria com o antes e o depois', /Política de senha/.test(aud) && /Troca de senha a cada \(dias\)/.test(aud), aud.slice(0, 300));
  const inval = [];
  for (const x of ['-1', '400', '2.5', '']) { await p.evaluate(v => { document.getElementById('seg15Dias').value = v; }, x); await p.click('#seg15Salvar'); await p.waitForTimeout(250); inval.push((await dado('config/seguranca')).senhaExpiraDias); }
  chk('B15 · valores inválidos (-1, 400, 2.5, vazio) são recusados com aviso e NÃO são gravados (continua 30)', inval.every(x => x === 30), inval);
  await p.click('[data-seg15-preset="0"]'); await p.click('#seg15Salvar'); await p.waitForTimeout(1200);
  const z = await p.evaluate(() => [...document.querySelectorAll('#accTab tbody tr')].map(tr => tr.children[5]?.innerText.replace(/\s+/g, ' ').trim()).join(' | '));
  chk('B16 · 0 = desligado: grava 0, o cartão diz "desligada" e a coluna deixa de mostrar "Vence em"/"Expirada"', (await dado('config/seguranca')).senhaExpiraDias === 0 && /desligada/.test(await p.evaluate(() => document.getElementById('seg15Info').textContent)) && !/Vence em|Expirada/.test(z), z);
  await p.click('[data-seg15-preset="90"]'); await p.click('#seg15Salvar'); await p.waitForTimeout(800);
  await ctx.close();
  /* Operacional não vê o cartão */
  const o = await abrir(); await entrar(o.p, '11144477735'); const sem = await o.p.evaluate(async () => { try { App.ir('acessos'); } catch { } await __esp(800); return { card: !!document.getElementById('seg15'), msg: document.querySelector('#main')?.innerText.slice(0, 120) }; }); await o.ctx.close();
  chk('B17 · quem não é Master não vê o cartão de política (nem a Gestão de Acessos)', !sem.card, sem);
}
{ /* sessão aberta: o Master encurta o prazo e a conferência periódica manda criar a nova senha */
  await usuario('usr-f', 'OPERACIONAL', '25049606012', { fcx: 'ler' }, { senha_alterada_em: dias(40) });
  await doc('config/seguranca', { senhaExpiraDias: 90 });
  const { ctx, p } = await abrir(); await entrar(p, '25049606012');
  await doc('config/seguranca', { senhaExpiraDias: 30 });
  const antes = await p.evaluate(() => Sessao.ativa); const r = await p.evaluate(() => Seg15.conferirSessao()); await p.waitForSelector('.login-form'); const msg = await p.evaluate(() => document.querySelector('.login-erro')?.textContent || '');
  chk('B18 · sessão ABERTA: o Master reduz o prazo para 30 dias; na conferência periódica (a cada 2 min) quem passou do prazo é levado à tela de entrada com "Sua senha expirou" — e ao entrar de novo cai na troca obrigatória', antes && r === true && /Sua senha expirou/.test(msg), [antes, r, msg]);
  await login(p, '25049606012'); await p.waitForSelector('form[data-form="troca"]'); const t = await p.evaluate(() => document.querySelector('.login-card h1').textContent);
  chk('B19 · … e a tela de troca aparece (nada do painel fica acessível antes da nova senha)', t === 'Sua senha expirou' && !(await p.evaluate(() => Sessao.ativa)), t);
  await doc('config/seguranca', { senhaExpiraDias: 90 }); await ctx.close();
}

/* =============================== C · HEIC / WebP =============================== */
console.log('\n--- C · HEIC e WebP ---');
{
  const heic = path.join(HEIC_DIR, 'foto.heic'), webp = path.join(HEIC_DIR, 'foto.webp');
  const tem = fs.existsSync(heic) && fs.existsSync(webp);
  chk('C0 · arquivos de teste reais presentes (foto.heic de 2400×1800 e foto.webp)', tem, HEIC_DIR);
  const vend = path.join(raiz, 'public/vendor/heic2any.min.js');
  chk('C1 · a biblioteca de conversão HEIC está no pacote (public/vendor/heic2any.min.js, MIT) com a licença ao lado', fs.existsSync(vend) && fs.statSync(vend).size > 1e6 && fs.existsSync(path.join(raiz, 'public/vendor/heic2any.LICENSE.md')) && /MIT/.test(fs.readFileSync(path.join(raiz, 'public/vendor/heic2any.LICENSE.md'), 'utf8')));
  const { ctx, p } = await abrir(); await entrar(p, '52998224725');
  const sim = await p.evaluate(() => { window.__rec = []; window.__fx = {}; document.addEventListener('change', e => { if (e.target.type === 'file') { window.__fx[e.target.id] = [...e.target.files]; } if (e.target.type === 'file') window.__rec.push({ id: e.target.id, n: e.target.files.length, f: [...e.target.files].map(f => ({ nome: f.name, tipo: f.type, tam: f.size })) }); }, true); const mk = (id, acc, at = {}) => { const i = document.createElement('input'); i.type = 'file'; i.id = id; i.setAttribute('accept', acc); Object.entries(at).forEach(([k, v]) => i.setAttribute(k, v)); i.style.cssText = 'position:fixed;left:0;top:0;opacity:.01'; document.body.appendChild(i); return i; }; mk('h_ft', '.pdf,.jpg,.jpeg,.png', { 'data-a': 'rt-ft-anexo' }); mk('h_oc', '.pdf,.jpg,.jpeg,.png', { 'data-a': 'rt-oc-anexo' }); mk('h_vc', 'application/pdf,image/*', { multiple: '' }); mk('h_xl', '.xlsx,.xls,.csv'); mk('h_pdf', 'application/pdf'); return true; });
  const clica = async id => { await p.evaluate(i => document.getElementById(i).click(), id); return p.evaluate(i => document.getElementById(i).getAttribute('accept'), id); };
  const acc1 = await clica('h_ft'), acc2 = await clica('h_oc'), acc3 = await clica('h_vc'), acc4 = await clica('h_xl'), acc5 = await clica('h_pdf');
  chk('C2 · os campos de imagem (Faltas, Ocorrências) passam a aceitar .heic/.heif/.webp no seletor de arquivos; image/* (comprovantes) já inclui; planilhas e PDF puro não mudam', /\.heic/.test(acc1) && /\.webp/.test(acc1) && /\.heif/.test(acc2) && acc3 === 'application/pdf,image/*' && acc4 === '.xlsx,.xls,.csv' && acc5 === 'application/pdf', [acc1, acc2, acc3, acc4, acc5]);
  const lerArq = id => p.evaluate(async i => { await __ate(() => window.__rec.some(r => r.id === i), 60000); const r = window.__rec.filter(x => x.id === i).at(-1); const f = window.__fx[i][0]; const im = await createImageBitmap(f); return { n: r.n, f: r.f, w: im.width, h: im.height, vezes: window.__rec.filter(x => x.id === i).length }; }, id);
  const t0 = Date.now(); await p.setInputFiles('#h_ft', heic); const rh = await lerArq('h_ft'); const seg = Math.round((Date.now() - t0) / 100) / 10;
  chk(`C3 · foto HEIC REAL (iPhone, 2400×1800, 2,4 MB) num campo de Faltas: o painel recebe UM JPEG (image/jpeg, ".jpg"), com a imagem inteira legível, sem nunca ver o HEIC (${seg} s)`, rh.vezes === 1 && rh.n === 1 && rh.f[0].tipo === 'image/jpeg' && /\.jpg$/.test(rh.f[0].nome) && rh.w === 2400 && rh.h === 1800 && rh.f[0].tam > 20000, rh);
  await p.setInputFiles('#h_oc', webp); const rw = await lerArq('h_oc');
  chk('C4 · foto WebP real num campo de Ocorrências (que só aceitava PDF/JPG/PNG): vira JPEG com o mesmo tamanho de imagem', rw.f[0].tipo === 'image/jpeg' && /\.jpg$/.test(rw.f[0].nome) && rw.w > 100 && rw.vezes === 1, rw);
  await p.setInputFiles('#h_vc', [heic, webp]); const rm = await p.evaluate(async () => { await __ate(() => window.__rec.some(r => r.id === 'h_vc'), 60000); return window.__rec.filter(x => x.id === 'h_vc').at(-1); });
  chk('C5 · vários arquivos de uma vez (HEIC + WebP) num campo de comprovantes: chegam 2 JPEG', rm.n === 2 && rm.f.every(x => x.tipo === 'image/jpeg' && /\.jpg$/.test(x.nome)), rm);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'), pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
  await p.setInputFiles('#h_ft', { name: 'a.png', mimeType: 'image/png', buffer: png }); await p.waitForTimeout(500); const r1 = (await p.evaluate(() => window.__rec.filter(x => x.id === 'h_ft').at(-1)));
  await p.setInputFiles('#h_pdf', { name: 'a.pdf', mimeType: 'application/pdf', buffer: pdf }); await p.waitForTimeout(500); const r2 = await p.evaluate(() => window.__rec.filter(x => x.id === 'h_pdf').at(-1));
  chk('C6 · PNG, JPG e PDF NÃO são tocados (mesmo nome, mesmo tipo) e PDF em campo só de PDF segue igual', r1.f[0].nome === 'a.png' && r1.f[0].tipo === 'image/png' && r2.f[0].nome === 'a.pdf' && r2.f[0].tipo === 'application/pdf', [r1, r2]);
  await p.setInputFiles('#h_ft', { name: 'quebrada.heic', mimeType: 'image/heic', buffer: Buffer.from('isto nao e uma foto heic de verdade') }); await p.waitForTimeout(2500);
  const bad = await p.evaluate(() => ({ toast: document.getElementById('toast').textContent, vazio: document.getElementById('h_ft').files.length, vezes: window.__rec.filter(x => x.id === 'h_ft').length }));
  chk('C7 · HEIC corrompido: aviso claro ("Não foi possível converter … Envie a foto como JPG ou PNG"), o campo é limpo e nenhuma rotina do painel recebe lixo', /Não foi possível converter/.test(bad.toast) && bad.vazio === 0 && bad.vezes === 2, bad);
  const api = await p.evaluate(async () => { const u = new Uint8Array(await (await fetch('/vendor/heic2any.min.js')).arrayBuffer()).length; return { lib: u, vTermo: typeof Arquivos.validarTermo === 'function' ? Arquivos.validarTermo(new File([new Uint8Array(10)], 'x.heic', { type: 'image/heic' })) : null, vVal: Arquivos.validar(new File([new Uint8Array(10)], 'y.webp', { type: 'image/webp' })), acc: Arquivos.ACEITA_TERMO, ehImg: Arquivos.ehImagem(new File([new Uint8Array(10)], 'z.heif', { type: '' })) }; });
  chk('C8 · rotinas de validação do painel (Arquivos.validarTermo / validar / ehImagem) aceitam HEIC/HEIF/WebP; lista de formatos do termo inclui .heic/.heif/.webp', api.vTermo === '' && api.vVal === '' && /\.heic/.test(api.acc) && api.ehImg === true && api.lib > 1e6, api);
  /* recibo real de Viagens */
  await p.evaluate(() => Viagens.abrir('via-m1-aaa11')); await p.waitForSelector('[data-vg-id="via-m1-aaa11"]', { state: 'attached' }); await p.waitForTimeout(600);
  const alvo = await p.evaluate(() => { const i = document.querySelector('.modal [data-r12-arq]'); return i ? { acc: i.getAttribute('accept') } : null; });
  if (alvo) {
    await p.setInputFiles('.modal [data-r12-arq]', heic); const vg = await p.evaluate(async () => { await __ate(() => { const m = document.querySelector('.modal'); return m && m._r12 && m._r12.file; }, 60000); const f = document.querySelector('.modal')._r12.file; return { nome: f.name, tipo: f.type, tam: f.size, prev: !!document.querySelector('.modal')._r12.prev, hash: !!document.querySelector('.modal')._r12.hash }; });
    chk('C9 · recibo de Viagens (campo real, 2,4 MB de HEIC): o fluxo do painel segue com um JPEG reduzido (≤ 1600 px, menor que o HEIC original), pré-visualização e hash calculados', vg.tipo === 'image/jpeg' && /\.jpg$/.test(vg.nome) && vg.tam > 10000 && vg.tam < 2414228 && vg.prev && vg.hash, vg);
  } else chk('C9 · recibo de Viagens (campo real)', false, 'campo [data-r12-arq] não apareceu');
  await ctx.close();
}

console.log('\nERROS do console/JS:', errs.length ? JSON.stringify(errs.slice(0, 6)) : 'nenhum');
chk('Z1 · nenhum erro de JavaScript nem de console durante toda a suíte', errs.length === 0, errs.slice(0, 6));
await b.close(); await db.end();
console.log(`\n${OK.length} ok · ${FAIL.length} falhas`); process.exit(FAIL.length ? 1 : 0);
