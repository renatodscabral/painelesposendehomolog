/* v15.11 · TESTE DE UNIDADE (sem navegador e sem servidor) — o código REAL do motor de endereço (index.html › EnderecoLojas1511), fatiado do arquivo de produção e executado num
   contexto isolado:
     (1) separação do endereço cadastrado em Logradouro · Número · Complemento (e o que já tem coluna própria — bairro, cidade, UF, CEP — não se repete);
     (2) o "Endereço Completo": `Logradouro, Número - Complemento - Bairro - Cidade/UF - CEP 00000-000`, só com o que existe, SEM vírgula, traço, barra ou espaço solto —
         confirmado também por 2.000 combinações sorteadas de campos cheios, vazios, só com espaços e só com pontuação;
     (3) a linha da relação (19 colunas, mesma ordem do arquivo), seguro e Fat. Médio;
     (4) Regra de Ouro da v15.11: fcx.html, contabilidade.html, contabilidade_v1391.html e a pasta netlify/ byte a byte iguais à v15.10; no index.html só foi ACRESCENTADO o bloco
         v15.11 e trocado o selo (tirando os dois, sai o arquivo da v15.10).
   Uso: node tests/teste-motor-endereco-1511.mjs */
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const idx = fs.readFileSync(path.join(raiz, 'public/index.html'), 'utf8');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 900) : '')); };
const md5 = t => crypto.createHash('md5').update(t).digest('hex');
const corta = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('trecho não encontrado: ' + a); return src.slice(i, j + b.length); };

/* ---------------- o motor, fatiado do index.html de produção ---------------- */
const codigo = corta(idx, 'const EnderecoLojas1511 = window.EnderecoLojas1511 = {', '/* ---- fim do motor de endereço v15.11 ---- */');
const lojas = {}, apolices = {};
const ctx = { window: {}, console, Lojas: { segurosProntos: () => true }, RadarSeguros: { daLoja: id => apolices[id] || [] }, BaseVendas1510: { vista: l => l } };
vm.createContext(ctx); vm.runInContext(codigo.replace('const EnderecoLojas1511 =', 'var EnderecoLojas1511 ='), ctx);
const E = ctx.EnderecoLojas1511;
const sep = (t, c) => { const o = E.separar(t, c || {}); return [o.logradouro, o.numero, o.complemento]; };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------------- (1) separação ---------------- */
console.log('=== 1 · logradouro · número · complemento ===');
const CASOS = [
  ['Av. Governador Agamenon Magalhães, 153, Loja 204', {}, ['Av. Governador Agamenon Magalhães', '153', 'Loja 204']],
  ['Av. Governador Agamenon Magalhães, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900', { bairro: 'Santo Amaro', cidade: 'Recife', uf: 'PE' }, ['Av. Governador Agamenon Magalhães', '153', 'Loja 204']],
  ['RUA DO COMERCIO, S/N', {}, ['RUA DO COMERCIO', 'S/N', '']], ['RUA A, sn', {}, ['RUA A', 'S/N', '']], ['RUA A, s/nº', {}, ['RUA A', 'S/N', '']],
  ['AV BRASIL 1500 LOJA 3', {}, ['AV BRASIL', '1500', 'LOJA 3']], ['AV BRASIL 1500', {}, ['AV BRASIL', '1500', '']], ['AV BRASIL N 1500', {}, ['AV BRASIL', '1500', '']],
  ['RUA 7 DE SETEMBRO', {}, ['RUA 7 DE SETEMBRO', '', '']], ['RUA 7 DE SETEMBRO 123', {}, ['RUA 7 DE SETEMBRO', '123', '']], ['RUA 15', {}, ['RUA 15', '', '']], ['RUA 15, 200', {}, ['RUA 15', '200', '']],
  ['RODOVIA BR 232 KM 14', {}, ['RODOVIA BR 232 KM 14', '', '']], ['RODOVIA BR 232, 600', {}, ['RODOVIA BR 232', '600', '']],
  ['Shopping Recife - Piso L1 Loja 204', {}, ['Shopping Recife', '', 'Piso L1 Loja 204']],
  ['RUA DO COMERCIO, 1.234-A', {}, ['RUA DO COMERCIO', '1.234-A', '']], ['R. X, nº 12 A, Sala 4, Bloco B', {}, ['R. X', '12A', 'Sala 4, Bloco B']],
  ['Rua X, 123 Loja 4', {}, ['Rua X', '123', 'Loja 4']], ['Rua X, 12 - Loja 3 - Térreo', {}, ['Rua X', '12', 'Loja 3 - Térreo']],
  ['RUA Y, 10 - ', {}, ['RUA Y', '10', '']], [' , RUA Z ,, 5 ,', {}, ['RUA Z', '5', '']], ['—', {}, ['', '', '']], ['', {}, ['', '', '']], [null, {}, ['', '', '']], [undefined, {}, ['', '', '']], ['  -  ', {}, ['', '', '']],
  ['AV. SAO JOAO, 20 - Recife - PE', { cidade: 'Recife', uf: 'PE' }, ['AV. SAO JOAO', '20', '']],
  ['AV X, 1500 - Loja 12 - Shopping Y - Centro - Olinda - PE - 53000000', { bairro: 'Centro', cidade: 'Olinda', uf: 'PE' }, ['AV X', '1500', 'Loja 12 - Shopping Y']],
  ['Rua da Aurora, 100 - Boa Vista', { bairro: 'Boa Vista' }, ['Rua da Aurora', '100', '']], ['Rua da Aurora, 100 - BOA VISTA', { bairro: 'Boa Vista' }, ['Rua da Aurora', '100', '']],
  ['Rua da Aurora, 100 - Boa Vista', {}, ['Rua da Aurora', '100', 'Boa Vista']],
];
CASOS.forEach(([t, c, e]) => { const r = sep(t, c); chk(`1 · ${JSON.stringify(t)} → ${JSON.stringify(e)}`, eq(r, e), r); });
{ const o = E.separar('Rua A, 10 - CEP 50110-900', {}); chk('1 · CEP escrito no texto (sem CEP cadastrado) é aproveitado e sai do complemento', o.cep === '50110-900' && o.complemento === '' && o.numero === '10', o); }

console.log('\n=== 2 · CEP · UF · Endereço Completo ===');
chk('2.1 CEP: 8 dígitos → 00000-000 · 7 dígitos (zero perdido no Excel) → 0 + … · já formatado fica · vazio fica vazio', E.cep('50110900') === '50110-900' && E.cep('5011090') === '05011-090' && E.cep('50.110-900') === '50110-900' && E.cep('50110-900') === '50110-900' && E.cep('') === '' && E.cep(null) === '' && E.cep('—') === '');
chk('2.2 CEP com tamanho estranho não é inventado (volta como veio)', E.cep('123') === '123' && E.cep('1234567890') === '1234567890');
chk('2.3 UF em minúscula → maiúscula; outro formato fica como veio', E.uf('pe') === 'PE' && E.uf(' Pb ') === 'PB' && E.uf('Pernambuco') === 'Pernambuco' && E.uf(null) === '' && E.uf('—') === '');
const comp = o => E.completo(E.partes(o));
chk('2.4 o exemplo do pedido: "Av. Governador Agamenon Magalhães, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900"', comp({ endereco: 'Av. Governador Agamenon Magalhães, 153, Loja 204', bairro: 'Santo Amaro', cidade: 'Recife', uf: 'PE', cep: '50110900' }) === 'Av. Governador Agamenon Magalhães, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900');
chk('2.5 o mesmo endereço já escrito com bairro, cidade, UF e CEP no texto não repete nada', comp({ endereco: 'Av. Governador Agamenon Magalhães, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900', bairro: 'Santo Amaro', cidade: 'Recife', uf: 'PE', cep: '50110-900' }) === 'Av. Governador Agamenon Magalhães, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900');
chk('2.6 omite só o que falta: sem bairro/CEP/complemento', comp({ endereco: 'RUA A, 10', cidade: 'Olinda', uf: 'PE' }) === 'RUA A, 10 - Olinda/PE');
chk('2.7 só cidade (sem UF) e só UF (sem cidade)', comp({ cidade: 'Olinda' }) === 'Olinda' && comp({ uf: 'pe' }) === 'PE');
chk('2.8 só CEP → "CEP 50110-900" · tudo vazio → texto vazio', comp({ cep: '50110900' }) === 'CEP 50110-900' && comp({}) === '' && comp({ endereco: '—', bairro: '-', cidade: ' ', uf: null, cep: '' }) === '');
chk('2.9 sem número: o logradouro não ganha vírgula', comp({ endereco: 'Praça da República', cidade: 'Recife', uf: 'PE' }) === 'Praça da República - Recife/PE');
chk('2.10 campos estruturados da loja valem mais que o texto do endereço (e o texto antigo some)', comp({ logradouro: 'Rodovia BR 232', numero: 'Km 14', complemento: 'Galpão 2', endereco: 'TEXTO ANTIGO, 999', bairro: 'Distrito', cidade: 'Gravatá', uf: 'PE', cep: '55640000' }) === 'Rodovia BR 232, Km 14 - Galpão 2 - Distrito - Gravatá/PE - CEP 55640-000');
chk('2.11 só número/complemento estruturados com o resto no texto: valem os estruturados nesses dois campos', comp({ endereco: 'Rua B, 5, Loja 1', numero: '77', complemento: 'Sala 9' }) === 'Rua B, 77 - Sala 9');

/* ---- fuzz: 2.000 combinações sorteadas; o Endereço Completo nunca pode ter separador solto ---- */
let sem = 1511; const rnd = () => { sem |= 0; sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const POOL = { endereco: ['', '   ', '—', '-', 'RUA A, 10', 'Av. B, 200, Loja 3', 'AV BRASIL 1500 LOJA 3', 'Rua C, S/N - Centro', 'Shopping D - Piso 1 Loja 9', 'Rua E, 5 - Boa Vista - Recife/PE - CEP 50050-000', ', , Rua F ,, 7 -', 'Rua G, nº 12 A, Sala 4', null, undefined],
  bairro: ['', ' ', '—', 'Centro', 'Boa Vista', null], cidade: ['', ' ', '-', 'Recife', 'Olinda', null], uf: ['', ' ', 'PE', 'pe', 'PB', '—', null], cep: ['', ' ', '50110900', '50110-900', '5011090', '—', null],
  logradouro: ['', '', '', 'Rodovia BR 232', ' '], numero: ['', '', 'Km 14', 'S/N', '—'], complemento: ['', '', 'Galpão 2', '-'] };
const RUIM = /(^|\s)[-,;]\s*$|^\s*[-,;]|,\s*,|\s-\s+-\s|\s-\s*$|,\s*-|-\s*,|\s{2,}|undefined|null|NaN|—|\bCEP\s*$|\/\s*$|^\/|\/\s*-|\s-\s*\/|\/\s*,/;
let ruins = [], vazios = 0;
for (let i = 0; i < 2000; i++) { const o = {}; for (const k of Object.keys(POOL)) o[k] = pick(POOL[k]); const c = comp(o); if (!c) vazios++; if (RUIM.test(c) || c !== c.trim()) ruins.push([o, c]); }
chk('2.12 fuzz · 2.000 combinações de campos cheios, vazios, só espaços e só pontuação: nenhum Endereço Completo com vírgula/traço/barra/espaço solto, "undefined", "null" ou "—"', ruins.length === 0, ruins.slice(0, 3));
chk('2.13 fuzz · o sorteio exercitou também o caso "tudo vazio" (texto vazio, nunca "—")', vazios > 0, vazios);
{ let tudo = 0; for (let i = 0; i < 500; i++) { const o = { bairro: pick(['Centro', 'Boa Vista']), cidade: pick(['Recife', 'Olinda']), uf: 'PE', cep: pick(['50110900', '5011090']), endereco: pick(['RUA A, 10', 'Av. B, 200, Loja 3']) }; const p = E.partes(o), c = E.completo(p);
    if (c === [[p.logradouro, p.numero].filter(Boolean).join(', '), p.complemento, p.bairro, p.cidade + '/' + p.uf, 'CEP ' + p.cep].filter(Boolean).join(' - ')) tudo++; } chk('2.14 com todos os campos preenchidos, o Endereço Completo é exatamente: via, número - complemento - bairro - cidade/UF - CEP', tudo === 500, tudo); }

/* ---------------- (3) a linha da relação ---------------- */
console.log('\n=== 3 · linha da relação (19 colunas) ===');
const NOMES = ['Código', 'Loja', 'Razão Social', 'CNPJ', 'Logradouro / Endereço', 'Número', 'Complemento', 'Bairro', 'Cidade', 'UF', 'CEP', 'Endereço Completo', 'Bandeira', 'Tipo', 'Regional / Supervisor', 'Situação', 'Seguradora / Apólice', 'Vigência Seguro', 'Fat. Médio'];
chk('3.1 as 19 colunas pedidas, na ordem pedida: endereço logo após CNPJ', eq(E.COLUNAS, NOMES) && E.COLUNAS.indexOf('CNPJ') + 1 === E.COLUNAS.indexOf('Logradouro / Endereço') && E.COLUNAS.indexOf('CEP') + 1 === E.COLUNAS.indexOf('Endereço Completo'));
apolices['loja-071'] = [{ seguradora: 'Porto Seguro', numero_apolice: '123456', data_inicio: '2026-01-01', data_vencimento: '2026-12-31' }, { seguradora: 'Tokio Marine', numero_apolice: '99887', data_inicio: '', data_vencimento: '2027-02-28' }, { seguradora: '', numero_apolice: '', data_inicio: '2026-01-01', data_vencimento: '2026-12-31' }];
const l71 = { id: 'loja-071', codigo: '71', nome: 'RECIFE', razaoSocial: '', _receita: { razaoSocial: 'ESPOSENDE CALCADOS LTDA' }, cnpj: '11.222.333/0001-81', endereco: 'Av. X, 153, Loja 204', bairro: 'Santo Amaro', cidade: 'Recife', uf: 'PE', cep: '50110900', bandeira: 'ESPOSENDE', tipo: 'SHOPPING', supervisor: 'Marcos', ativa: true, faturamentoMedio: 1234.567 };
const ln = E.linha(l71);
chk('3.2 a linha tem 19 valores; razão social cai para a da Receita quando falta; Situação "Ativa"; Fat. Médio arredondado a centavos como NÚMERO', ln.length === 19 && ln[2] === 'ESPOSENDE CALCADOS LTDA' && ln[15] === 'Ativa' && ln[18] === 1234.57 && typeof ln[18] === 'number', ln);
chk('3.3 apólices: "Seguradora · Apólice nº" separadas por " | "; vigência na MESMA ordem ("início a fim", "até fim"); apólice sem seguradora e sem número fica de fora', ln[16] === 'Porto Seguro · Apólice 123456 | Tokio Marine · Apólice 99887' && ln[17] === '01/01/2026 a 31/12/2026 | até 28/02/2027', [ln[16], ln[17]]);
const ln2 = E.linha({ id: 'loja-072', codigo: '72', nome: 'X', ativa: false, uf: 'pe' });
chk('3.4 loja quase vazia: tudo vazio ("") menos código, nome, UF, Situação "Inativa", Endereço Completo "PE" — nunca undefined/null', ln2.length === 19 && ln2[0] === '72' && ln2[9] === 'PE' && ln2[11] === 'PE' && ln2[15] === 'Inativa' && ln2[16] === '' && ln2[17] === '' && ln2[18] === '' && ln2.every(x => x != null && !/undefined|null|NaN/.test(String(x))), ln2);
ctx.Lojas.segurosProntos = () => false; const ln3 = E.linha(l71); ctx.Lojas.segurosProntos = () => true;
chk('3.5 apólices ainda não carregadas / sem permissão → colunas de seguro em branco (sem quebrar o arquivo)', ln3[16] === '' && ln3[17] === '' && ln3.length === 19);
const csv = E.matrizCsv(NOMES, [ln]);
chk('3.6 matriz do CSV: cabeçalho igual, Fat. Médio com vírgula decimal, vazio continua vazio', eq(csv[0], NOMES) && csv[1][18] === '1234,57' && E.matrizCsv(NOMES, [ln2])[1][18] === '');

/* ---------------- (4) Regra de Ouro ---------------- */
console.log('\n=== 4 · Regra de Ouro ===');
const ler = f => fs.readFileSync(path.join(raiz, f));
chk('4.1 contabilidade.html byte a byte igual', md5(ler('public/contabilidade.html')) === 'a41642fbe1908cac67d067b66dfcd4aa');
chk('4.2 contabilidade_v1391.html byte a byte igual', md5(ler('public/contabilidade_v1391.html')) === 'ea73d20b5f2769c8c2dd20323b71f3d5');
chk('4.3 fcx.html byte a byte igual ao da v15.10', md5(ler('public/fcx.html')) === 'e0b1814410c17332b6225c2b39682ba7');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
/* v15.12 acrescentou 3 arquivos em netlify/ (consulta fiscal): a Regra de Ouro vale para os 64 que já existiam na v15.10 */
const NOVOS_12 = ['netlify/functions/consulta-fiscal.mjs', 'netlify/lib/consulta-fiscal.mjs', 'netlify/lib/consulta-fiscal-municipios.mjs'];
const M15 = ['netlify/lib/seguranca.mjs', 'netlify/lib/sessao.mjs', 'netlify/functions/sessao.mjs', 'netlify/lib/documentos.mjs']; /* v15.15: alterou 3 e acrescentou 1 (expiração de senha) */
/* v15.17: + 2 arquivos NOVOS em netlify/ (functions/ia-assistente.mjs e lib/ia-assistente-1517.mjs — IA opcional do assistente); nenhum existente foi tocado. v15.16: 11 arquivos alterados (estes 10 + lib/documentos.mjs, já em M15; Drive, backups, ETag/304, cron, purga de mudanças, migrações embutidas) + 5 novos (storage-nuvem, arquivos-drive, economia-1516, arquivos-drive-agendado e a migração do esquema); os demais seguem iguais */
const M16 = ['netlify/functions/arquivos.mjs', 'netlify/functions/backup-agendado.mjs', 'netlify/functions/docs.mjs', 'netlify/functions/mudancas.mjs', 'netlify/functions/notificacoes-agendadas.mjs', 'netlify/functions/saude.mjs', 'netlify/lib/backup-nuvem.mjs', 'netlify/lib/db.mjs', 'netlify/lib/notif-motor.mjs', 'netlify/lib/migracoes-embutidas.mjs', 'netlify/database/migrations/20261217120000_esquema_storage_nuvem.sql', 'netlify/functions/arquivos-drive-agendado.mjs', 'netlify/lib/arquivos-drive.mjs', 'netlify/lib/economia-1516.mjs', 'netlify/lib/storage-nuvem.mjs', 'netlify/functions/ia-assistente.mjs', 'netlify/lib/ia-assistente-1517.mjs', 'netlify/functions/armazenamento.mjs', 'netlify/lib/armazenamento-1519.mjs', /* v15.21: 5 arquivos NOVOS (regras.mjs só ganhou 1 linha e é conferido SEM ela: igual ao da v15.20) */ 'netlify/lib/auditoria-loja-1521.mjs', 'netlify/functions/auditoria-loja.mjs', 'netlify/lib/historico-frio-1521.mjs', 'netlify/functions/historico-frio.mjs', 'netlify/functions/historico-frio-agendado.mjs'];
const arvore = walk(path.join(raiz, 'netlify')).map(f => path.relative(raiz, f).split(path.sep).join('/')).sort().filter(r => !NOVOS_12.includes(r) && !M15.includes(r) && !M16.includes(r)).map(r => md5(r === 'netlify/lib/regras.mjs' ? Buffer.from(fs.readFileSync(path.join(raiz, 'netlify/lib/regras.mjs'), 'utf8').replace(/^  auditoria_loja_modelos:.*\n/m, '')) : ler(r)) + '  ' + r); /* v15.21: regras.mjs só ganhou 1 linha (4 coleções novas); sem ela é o da v15.20 */
chk('4.4 pasta netlify/: os 51 arquivos da v15.10 que a v15.15 e a v15.16 não tocaram seguem byte a byte iguais (a v15.12 só acrescentou arquivos novos; a v15.15 alterou sessao/documentos e acrescentou seguranca)', arvore.length === 51 && md5(arvore.join('\n')) === 'db92eda6fc9a8aeb6d90668285049676', [arvore.length, md5(arvore.join('\n'))]);
{ /* a v15.14, a v15.13 e a v15.12 são camadas por cima: saem o PWA v15.14 (selo volta a v15.13), o bloco v15.13 (selo volta a v15.12), depois o v15.12 (selo volta a v15.11) e por fim o v15.11 */
  const tira = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b); return i > 0 && j > i ? t.slice(0, i) + t.slice(j + b.length) : t; };
  const tira14 = t => { const h0 = t.indexOf('<!-- v15.14 · PWA'), h1 = t.indexOf('<!-- /v15.14 -->\n'), b0 = t.indexOf('/* ---- v15.14 · PWA no celular'), b1 = t.indexOf('/* ---- fim do hotfix v15.14 ---- */\n\n'); return h0 > 0 && h1 > h0 && b0 > h1 && b1 > b0 ? (t.slice(0, h0) + t.slice(h1 + '<!-- /v15.14 -->\n'.length, b0) + t.slice(b1 + '/* ---- fim do hotfix v15.14 ---- */\n\n'.length)).replace("  BUILD: 'v15.14',", "  BUILD: 'v15.13',") : t; }; /* v15.14: PWA — tags do <head> + 1 bloco; sai primeiro */
  const tira18 = t => { const b0 = t.indexOf('/* ---- v15.18 · '), F = '/* ---- fim do hotfix v15.18 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1518: \{ versao: 'v15\.18', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.18',", "  BUILD: 'v15.17',"); }; // v15.18: 1 bloco por cima (Azul Marinho + Assistente Executor), a flag gestao_v1518 e o selo; tirando-os o arquivo volta a ser o da v15.17
    const tira21 = t => { const A0 = '/* ---- v15.21 · ', F = '/* ---- fim da v15.21 ---- */\n\n', b0 = t.indexOf(A0), b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; let r = t.slice(0, b0) + t.slice(b1 + F.length); const a = r.indexOf('gestao_v1521: { versao'), z = r.indexOf('gestao_v1519: {'); if (a > 0 && z > a) r = r.slice(0, a) + r.slice(z); return r.replace("  BUILD: 'v15.21',", "  BUILD: 'v15.20',"); }; // v15.21: 1 bloco por cima (Comercial Diário, Auditoria de Loja e Histórico Frio) + flag + selo; tirando-os o arquivo volta a ser o da v15.20
const tira20 = t => t.replace("  BUILD: 'v15.20',", "  BUILD: 'v15.19',"); // v15.20: só o selo (ajuste de backend, sem camada nem flag nova); tirando-o o arquivo volta a ser o da v15.19
  const tira19 = t => { const b0 = t.indexOf('/* ---- v15.19 · '), F = '/* ---- fim do hotfix v15.19 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1519: \{ versao: 'v15\.19', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.19',", "  BUILD: 'v15.18',"); }; // v15.19: 1 bloco por cima (Diurno #F3F5F9, painel do Drive, Digest, Assistente 2.0), a flag gestao_v1519 e o selo; tirando-os o arquivo volta a ser o da v15.18
  const tira17 = t => { const b0 = t.indexOf('/* ---- v15.17 · Assistente'), F = '/* ---- fim do hotfix v15.17 ---- */\n\n', b1 = t.indexOf(F); if (!(b0 > 0 && b1 > b0)) return t; return (t.slice(0, b0) + t.slice(b1 + F.length)).replace(/gestao_v1517: \{ versao: 'v15\.17', titulo: '[^']*' \}, /, '').replace("  BUILD: 'v15.17',", "  BUILD: 'v15.16',"); }; // v15.17: 1 bloco por cima (assistente + faróis do PDF), a flag gestao_v1517 e o selo; tirando-os o arquivo volta a ser o da v15.16
  const tira16 = t => { const b0 = t.indexOf('/* ---- v15.16 · Off-load'), F = '/* ---- fim do hotfix v15.16 ---- */\n\n', b1 = t.indexOf(F); return b0 > 0 && b1 > b0 ? (t.slice(0, b0) + t.slice(b1 + F.length)).replace("  BUILD: 'v15.16',", "  BUILD: 'v15.15',") : t; }; // v15.16: 1 bloco por cima (Drive + economia) e o selo; tirando-os o arquivo volta a ser o da v15.15
  const tira15 = t => { const b0 = t.indexOf('/* ---- v15.15 · Identidade Visual'), F = '/* ---- fim do hotfix v15.15 ---- */\n\n', b1 = t.indexOf(F); return b0 > 0 && b1 > b0 ? (t.slice(0, b0) + t.slice(b1 + F.length)).replace("  BUILD: 'v15.15',", "  BUILD: 'v15.14',") : t; }; // v15.15: 1 bloco por cima (CSS+JS)
  const sem13 = tira(tira14(tira15(tira16(tira17(tira18(tira19(tira20(tira21(idx)))))))), '/* ---- v15.13 · Compliance e Auditoria de Comprovantes', '/* ---- fim do hotfix v15.13 ---- */\n\n').replace("  BUILD: 'v15.13',", "  BUILD: 'v15.12',"); /* v15.13: outra camada por cima, sai primeiro */
  const sem12 = tira(sem13, '/* ---- v15.12 · Motor de Consulta Automática de Inscrição Estadual (IE) e Inscrição Municipal (IM) a partir do CNPJ ----', '/* ---- fim do hotfix v15.12 ---- */\n\n').replace("  BUILD: 'v15.12',", "  BUILD: 'v15.11',");
  const ini = sem12.indexOf('/* ---- v15.11 · Gestão de Lojas › Lojas · endereço completo'), fim = sem12.indexOf('/* ---- fim do hotfix v15.11 ---- */\n\n');
  const sem = ini > 0 && fim > ini ? sem12.slice(0, ini) + sem12.slice(fim + '/* ---- fim do hotfix v15.11 ---- */\n\n'.length) : '';
  chk('4.5 index.html: tirando os blocos v15.15, v15.14, v15.13, v15.12 e v15.11 e voltando o selo, sai EXATAMENTE o arquivo da v15.10 (nenhum código antigo foi editado)', sem && md5(sem.replace("  BUILD: 'v15.11',", "  BUILD: 'v15.10',")) === 'a14aaee1900c976e993512f4c98e85cc', sem ? md5(sem.replace("  BUILD: 'v15.11',", "  BUILD: 'v15.10',")) : 'bloco não encontrado'); }
chk('4.6 o bloco novo fica logo antes do arranque do painel e só mexe em TabelaPro.abrirExportar (por embrulho: o original fica em TabelaPro._o1511)', idx.indexOf('/* ---- fim do hotfix v15.11 ---- */') < idx.indexOf('Tema.aplicar(Tema.atual());\n(async function iniciar() {') && /TabelaPro\._o1511 = \{ abrirExportar: TabelaPro\.abrirExportar \}/.test(idx));

console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (FAIL.length) { console.log('FALHAS:\n - ' + FAIL.join('\n - ')); process.exit(1); }
