/* v15.7 · Item 1 — quadro "Versões dos Ambientes" sincronizado com a versão do CÓDIGO.
   Monta o Recursos e o Versoes REAIS do index.html em Node (dublês mínimos de Ambiente/Cloud/Repo/Auth/Audit) e confere:
   (a) banco desatualizado (v15.2 liberada em 25/11/2026) + código v15.7 → sincronizarCodigo grava _versaoCodigo sem tocar em recursos/_versao/_liberadoEm/_liberadoPor;
   (b) o quadro mostra v15.7 e "atualizado via deploy · v15.7" mantendo a data da última liberação formal; idempotente; nunca regride;
   (c) Homologação, Produção e Falco (os 3 bancos) são sincronizados quando é o ambiente ativo;
   (d) o alerta de liberação continua olhando os RECURSOS pendentes (o deploy não esconde o que falta liberar);
   (e) "Liberar Versão em Produção" leva todos os ambientes para v15.7 (código real de promover/gravarPromocao com dublês). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(raiz, 'public/index.html'), 'utf8');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 700) : '')); };
const corta = (a, b) => { const i = html.indexOf(a); if (i < 0) throw new Error('âncora não encontrada: ' + a); const j = html.indexOf(b, i); if (j < 0) throw new Error('fim não encontrado: ' + b); return html.slice(i, j + b.length); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const txt = h => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- banco em memória com 3 ambientes (mesmo formato do PrefixAdapter) ---------- */
const AMBIENTES = [{ id: 'prod', banco: 'DB_Esposende_Prod' }, { id: 'homolog', banco: 'DB_Esposende_Homolog' }, { id: 'rc', banco: 'DB_Falco_Controladoria' }];
const montar = (ativo, bancos, { editor = true } = {}) => {
  const gravacoes = [], auditoria = [];
  const adapter = id => ({ get: async p => (bancos[id][p] ? { id: p.split('/')[1], ...clone(bancos[id][p]) } : null), set: async (p, o) => { if (!editor) throw new Error('sem permissão'); gravacoes.push({ amb: id, p }); bancos[id][p] = clone(o); } });
  const Ambiente = { id: ativo, homolog: ativo === 'homolog', rc: ativo === 'rc', producao: ativo === 'prod', atual: { banco: AMBIENTES.find(a => a.id === ativo).banco }, adapter };
  const Cloud = { adapter: adapter(ativo) };
  const Repo = { get: () => (bancos[ativo]['config/recursos'] || null), cols: {}, recarregar: async () => { } };
  const Auth = { podeEditarNuvem: editor, perfilReal: 'GESTOR', id: 'u1', nome: 'Master QA' };
  const Audit = { registrar: ev => { auditoria.push(ev); return Promise.resolve(); } };
  const Fmt = { dataHora: iso => { const d = new Date(iso); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`; } };
  const cod = corta('const Recursos = {', '\n};\n') + '\n' + corta('const Versoes = {', '\n};\n') + '\nreturn { Recursos, Versoes };';
  const o = new Function('Ambiente', 'Repo', 'AMBIENTES', 'esc', 'Fmt', 'Auth', 'Cloud', 'UI', 'Audit', cod)(Ambiente, Repo, AMBIENTES, esc, Fmt, Auth, Cloud, {}, Audit);
  return { ...o, gravacoes, auditoria, Ambiente };
};

/* banco "de fábrica" do cenário do chamado: Produção com a v15.2 liberada em 25/11/2026 */
const base = () => {
  const R = montar('prod', { prod: {}, homolog: {}, rc: {} }).Recursos;
  /* v15.17/v15.18/v15.21: a gestao_v1517 (assistente + faróis no PDF), a gestao_v1518 (azul marinho + assistente executor) e a gestao_v1519 (diurno #F3F5F9, painel do Drive, digest e assistente 2.0) e a gestao_v1521 (Comercial Diário, Auditoria de Loja e Histórico Frio) nasceram depois da liberação de 25/11/2026: o cenário do chamado só tem os recursos até a v15.2 (a flag nova fica de fora, como na Produção real) */
  const todos = Object.fromEntries(Object.keys(R.LISTA).filter(k => k !== 'gestao_v1517' && k !== 'gestao_v1518' && k !== 'gestao_v1519' && k !== 'gestao_v1521').map(k => [k, { ativo: true, desde: '2026-11-25T12:00:00.000Z' }]));
  const rec = { ...todos, _versao: 'v15.2', _liberadoEm: '2026-11-25T15:30:00.000Z', _liberadoPor: 'Renato' };
  return { prod: { 'config/recursos': clone(rec) }, homolog: { 'config/recursos': clone(todos) }, rc: { 'config/recursos': clone(rec) } };
};

/* ================= 0 · pré-condições ================= */
{
  chk('o selo do código é v15.21 (BUILD); a lista de recursos tem como topo a gestao_v1519 (v15.19; desde a v15.2 só entraram a gestao_v1517, a gestao_v1518 e a gestao_v1519) — o cenário do chamado usa os recursos até a v15.2', /BUILD: 'v15\.21',/.test(html) && !/gestao_v157/.test(html) && /gestao_v1519: \{ versao: 'v15\.19'/.test(html));
  const { Recursos: R } = montar('prod', base());
  chk('o código atual é MAIOR que a versão dos recursos liberados (v15.21 > v15.2) e a Homologação (todos os recursos, topo v15.19) também fica atrás do código — é o cenário do chamado (tabela presa em v15.2 / 25-11-2026)', R.BUILD === 'v15.21' && R.num(R.BUILD) > R.num(R.versaoDoc(base().prod['config/recursos'])) && R.versaoDoc(base().prod['config/recursos']) === 'v15.2');
}

/* ================= 1 · Produção: sincroniza e mostra "atualizado via deploy · v15.21" ================= */
{
  const bancos = base(), antes = clone(bancos.prod['config/recursos']);
  const A = montar('prod', bancos);
  const r = await A.Recursos.sincronizarCodigo();
  const dep = bancos.prod['config/recursos'];
  chk('sincronizarCodigo() gravou _versaoCodigo = v15.21 no banco da Produção (de v15.2 → v15.21)', r && r.de === 'v15.2' && r.para === 'v15.21' && dep._versaoCodigo === 'v15.21' && !!dep._sincronizadoEm, { r, dep: Object.keys(dep).filter(k => k[0] === '_') });
  chk('a data da última liberação formal foi MANTIDA (_liberadoEm 25/11/2026, _liberadoPor, _versao = v15.2) e os recursos ficaram idênticos', dep._liberadoEm === antes._liberadoEm && dep._liberadoPor === 'Renato' && dep._versao === 'v15.2' && Object.keys(A.Recursos.LISTA).every(k => JSON.stringify(dep[k]) === JSON.stringify(antes[k])));
  chk('só a Produção foi gravada (o ambiente ativo): nenhuma escrita em Homologação/Falco', A.gravacoes.length === 1 && A.gravacoes[0].amb === 'prod' && A.gravacoes[0].p === 'config/recursos', A.gravacoes);
  chk('auditoria registrada: "atualizado via deploy · v15.21" com de v15.2 e para v15.21', A.auditoria.length === 1 && /atualizado via deploy · v15\.21/.test(A.auditoria[0].rotulo) && A.auditoria[0].mudancas[0].de === 'v15.2' && A.auditoria[0].mudancas[0].para === 'v15.21');
  const v = await A.Versoes.carregar(true), quadro = A.Versoes.html(v), t = txt(quadro);
  chk('o quadro mostra Produção v15.21 (não mais v15.2) com a etiqueta "atualizado via deploy · v15.21"', v.prod.versao === 'v15.21' && v.prod.viaDeploy === true && /ver-tag prod">v15\.21</.test(quadro) && /atualizado via deploy · v15\.21/.test(t), t.slice(0, 900));
  chk('a coluna Situação mantém a data da última liberação formal ("última liberação formal em 25/11/2026 · Renato")', /atualizado via deploy · v15\.21 · última liberação formal em 25\/11\/2026 · Renato/.test(t), t);
  chk('idempotente: abrir de novo não grava nada (já está em v15.21)', (await A.Recursos.sincronizarCodigo()) === null && A.gravacoes.length === 1);
  chk('o texto do quadro explica "Código instalado: v15.21" e o conceito de atualizado via deploy', /Código instalado: v15\.21/.test(t) && /atualizado via deploy/.test(t) && /Liberar Versão em Produção/.test(t));
  chk('o selo do cabeçalho segue v15.21 (VERSAO do código) — o quadro agora bate com ele', /v15\.21 · Produção/.test(txt(A.Versoes.badge())), txt(A.Versoes.badge()));
}

/* ================= 2 · Homologação e Falco (cada site sincroniza o SEU banco) ================= */
for (const [amb, rot] of [['homolog', 'Homologação'], ['rc', 'Falco']]) {
  const bancos = base(), A = montar(amb, bancos), r = await A.Recursos.sincronizarCodigo();
  if (amb === 'homolog') {
    /* v15.21: o topo dos recursos (gestao_v1521) e o código passam a ser a MESMA versão (v15.21): a Homologação roda todos os recursos e já está em v15.21, então não há o que sincronizar por deploy (como na v15.19, quando código = topo) */
    chk('Homologação: os recursos de teste (todos) já chegam a v15.21 = o código instalado → sincronizarCodigo() não grava nada (nenhuma escrita em nenhum ambiente)', r === null && A.gravacoes.length === 0 && ['homolog', 'prod', 'rc'].every(x => bancos[x]['config/recursos']._versaoCodigo === undefined), { r, g: A.gravacoes });
    const vh = await A.Versoes.carregar(true), th = txt(A.Versoes.html(vh));
    chk('Homologação: o quadro mostra v15.21 (versão dos recursos em teste, igual ao código — sem a etiqueta "atualizado via deploy") e continua com "versão em testes"', vh.homolog.versao === 'v15.21' && vh.homolog.viaDeploy !== true && /versão em testes/.test(th), th.slice(0, 900));
    continue;
  }
  chk(`${rot}: sincronizarCodigo() grava _versaoCodigo = v15.21 só no banco ${amb}`, r?.para === 'v15.21' && bancos[amb]['config/recursos']._versaoCodigo === 'v15.21' && A.gravacoes.every(g => g.amb === amb));
  chk(`${rot}: os outros bancos NÃO foram tocados (ficam como estavam até o próprio site abrir ou a liberação)`, ['prod', 'homolog', 'rc'].filter(x => x !== amb).every(x => bancos[x]['config/recursos']._versaoCodigo === undefined));
  const v = await A.Versoes.carregar(true), t = txt(A.Versoes.html(v));
  chk(`${rot}: o ambiente em uso aparece em v15.21 "atualizado via deploy"`, v[amb].versao === 'v15.21' && v[amb].viaDeploy === true && /atualizado via deploy · v15\.21/.test(t));
}

/* ================= 3 · sem permissão: o ambiente em uso continua exibindo o código instalado ================= */
{
  const bancos = base(), A = montar('prod', bancos, { editor: false }), r = await A.Recursos.sincronizarCodigo();
  chk('sem permissão de editar a nuvem: não grava nada e não quebra o painel', r === null && A.gravacoes.length === 0 && bancos.prod['config/recursos']._versaoCodigo === undefined);
  const v = await A.Versoes.carregar(true);
  chk('mesmo assim, o quadro do ambiente em uso mostra v15.21 (o código que está rodando), e os outros ambientes mostram o que está registrado no banco deles', v.prod.versao === 'v15.21' && v.prod.viaDeploy && v.rc.versao === 'v15.2' && !v.rc.viaDeploy && v.homolog.versao === 'v15.21' && !v.homolog.viaDeploy, { p: v.prod.versao, h: v.homolog.versao, r: v.rc.versao });
  const t = txt(A.Versoes.html(v));
  chk('Falco (outro site) segue com "liberada em 25/11/2026 · Renato" enquanto não for atualizado', /liberada em 25\/11\/2026 · Renato/.test(t), t);
}

/* ================= 4 · nunca regride e nunca apaga ================= */
{
  const bancos = base(); bancos.prod['config/recursos']._versaoCodigo = 'v16.0';
  const A = montar('prod', bancos), r = await A.Recursos.sincronizarCodigo();
  chk('banco já registrado numa versão MAIOR que o código (v16.0): nada é gravado (um site antigo não faz o banco regredir)', r === null && A.gravacoes.length === 0 && bancos.prod['config/recursos']._versaoCodigo === 'v16.0');
  const bancos2 = { prod: {}, homolog: {}, rc: {} }, B = montar('prod', bancos2), r2 = await B.Recursos.sincronizarCodigo();
  chk('banco sem nenhum config/recursos (primeiro uso): cria só o registro de versão, sem ativar recurso nenhum', r2?.para === 'v15.21' && Object.keys(bancos2.prod['config/recursos']).sort().join() === '_sincronizadoEm,_versaoCodigo');
}

/* ================= 5 · o alerta de liberação olha os RECURSOS pendentes, não a versão do código ================= */
{
  const bancos = base(), R0 = montar('prod', bancos).Recursos, semNova = Object.fromEntries(Object.keys(R0.LISTA).filter(k => k !== 'gestao_v152' && k !== 'gestao_v1519' && k !== 'gestao_v1521').map(k => [k, { ativo: true }]));
  bancos.prod['config/recursos'] = { ...semNova, _versao: 'v15.1' };
  const A = montar('homolog', bancos); await A.Recursos.sincronizarCodigo();
  const B = montar('prod', bancos); await B.Recursos.sincronizarCodigo();
  const v = await B.Versoes.carregar(true);
  chk('Produção sincronizada para v15.21 via deploy, mas com a gestao_v152, a gestao_v1519 e a gestao_v1521 desligadas: o ALERTA de liberação continua aparecendo (pendentes v15.2, v15.19 e v15.21)', v.prod.versao === 'v15.21' && /Existem 3 atualizações testadas e aguardando liberação/.test(B.Versoes.alerta(v)) && /v15\.2/.test(B.Versoes.alerta(v)) && /v15\.19/.test(B.Versoes.alerta(v)) && /v15\.21/.test(B.Versoes.alerta(v)), B.Versoes.alerta(v));
  chk('e com todos os recursos liberados o alerta some (paridade real), mesmo com a Produção "via deploy"', B.Versoes.alerta({ prod: { versao: 'v15.21', versaoFlags: 'v15.2', pend: [] }, homolog: { versao: 'v15.21', versaoFlags: 'v15.2', pend: [] } }) === '');
  chk('compatível com o formato antigo (sem versaoFlags): continua comparando a versão', /aguardando liberação/.test(B.Versoes.alerta({ prod: { versao: 'v14.18', pend: ['v14.19'] }, homolog: { versao: 'v14.19', pend: [] } })));
}

/* ================= 6 · Liberar Versão em Produção → todos os ambientes em v15.21 ================= */
{
  const bancos = base(), A = montar('homolog', bancos);
  // trecho REAL do gravarPromocao que grava a versão (libera) — executado com os dublês
  const i = html.indexOf("if (ver) { // v13.68: versão (recursos de código) liberada em Produção e na Falco"), j = html.indexOf('Versoes._cache = null;', i) + 'Versoes._cache = null;'.length;
  chk('o trecho de liberação (libera → prod, rc e homolog) existe no código e grava _versao e _versaoCodigo', i > 0 && /_versaoCodigo: ver\.para/.test(html.slice(i, j)) && /Ambiente\.adapter\('homolog'\)/.test(html.slice(i, j)));
  const trecho = html.slice(i, j).replace(/^if \(ver\) \{[^\n]*\n/, '');
  const Backup = { registrarLog: async () => { } }, UI = { toast() { } };
  const exec = new Function('ver', 'prod', 'Recursos', 'Auth', 'Ambiente', 'Audit', 'Repo', 'Versoes', 'Backup', `return (async () => { ${trecho.replace(/this\.registrarLog/g, 'Backup.registrarLog')} })();`);
  const ver = { de: 'v15.2', deRc: 'v15.2', para: 'v15.21', recProd: bancos.prod['config/recursos'] };
  await exec(ver, A.Ambiente.adapter('prod'), A.Recursos, { id: 'u1', nome: 'Master QA' }, A.Ambiente, { registrar: () => Promise.resolve() }, { cols: {}, recarregar: async () => { } }, A.Versoes, Backup);
  const todos = ['prod', 'rc', 'homolog'].map(x => [x, bancos[x]['config/recursos']]);
  chk('depois de "Liberar Versão em Produção": Produção, Falco e Homologação registram v15.21', todos.every(([, d]) => d._versaoCodigo === 'v15.21'), todos.map(([x, d]) => [x, d._versaoCodigo]));
  chk('Produção e Falco recebem a liberação formal (_versao v15.21 + _liberadoEm novo + _liberadoPor); a Homologação NÃO ganha data de liberação', bancos.prod['config/recursos']._versao === 'v15.21' && bancos.rc['config/recursos']._versao === 'v15.21' && !!bancos.prod['config/recursos']._liberadoEm && bancos.prod['config/recursos']._liberadoEm !== '2026-11-25T15:30:00.000Z' && bancos.homolog['config/recursos']._liberadoEm === undefined);
  const P = montar('prod', bancos), v = await P.Versoes.carregar(true), t = txt(P.Versoes.html(v));
  chk('o quadro, depois da liberação: Produção v15.21 SEM a etiqueta de deploy ("liberada em <hoje> · Master QA")', v.prod.versao === 'v15.21' && v.prod.viaDeploy === false && !/atualizado via deploy · v15\.21 · última/.test(t) && /liberada em \d{2}\/\d{2}\/\d{4} · Master QA/.test(t), t);
}

/* ================= 7 · telas de liberação usam a versão do código ================= */
{
  chk('promover(): vHom = maior(recursos da Homologação, código) → v15.21; vProd/vRc = versão LIBERADA (inclui a última liberação formal)', /vHom = Recursos\.maior\(Recursos\.versaoDoc\(null, true\), Recursos\.BUILD\), vProd = Recursos\.versaoLiberada\(recProd\), vRc = Recursos\.versaoLiberada\(recRc\)/.test(html));
  chk('o login encadeia garantirHomolog → sincronizarCodigo (um de cada vez: os dois gravam config/recursos)', /Promise\.resolve\(Recursos\.garantirHomolog\(\)\)\.then\(\(\) => Recursos\.sincronizarCodigo\(\)\)/.test(html));
}

console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`);
process.exit(FAIL.length ? 1 : 0);
