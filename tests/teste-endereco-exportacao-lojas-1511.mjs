/* v15.11 · E2E — Gestão de Lojas › Lojas › "Gerar Relatório / Exportar": ENDEREÇO COMPLETO no Excel (.xlsx) e no CSV (relação de locais de risco para a seguradora).
   Painel REAL (Chromium) + servidor REAL (Netlify Functions emuladas) + PostgreSQL REAL. Os arquivos baixados são abertos aqui com a biblioteca xlsx e conferidos contra um
   GABARITO escrito à mão (texto esperado de cada loja), sem usar nenhum motor do painel:
     A) a lista (filtro "Situação = Ativas" + busca) exporta as colunas, na ordem pedida, com Logradouro · Número · Complemento · Bairro · Cidade · UF · CEP e o Endereço Completo
        (formato `Av. …, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900`), omitindo só o que está vazio — sem vírgula, traço ou espaço solto —, com seguradora / apólice,
        vigência do seguro e Fat. Médio (número em R$ no Excel);
     B) o CSV traz as mesmas colunas e os mesmos valores (";" e BOM), com o Fat. Médio em número com vírgula decimal;
     C) os filtros ativos na tela (Situação, Tipo, UF) e a ordenação por clique no cabeçalho valem para o arquivo; a aba "Filtros" do Excel registra o que foi aplicado;
     D) campos estruturados da loja (logradouro/número/complemento) valem mais que o texto do endereço; texto livre é separado (número com "S/N", "LOJA 3" colado, etc.);
     E) as outras tabelas do painel continuam com o exportador de sempre ("CSV / Excel" e "PDF A4") e o PDF da lista de lojas segue com as colunas da tela;
     F) nenhum erro de JavaScript.
   Uso: export NETLIFY_DB_URL=postgres://postgres@127.0.0.1:54329/painel_teste; bash tests/preparar-banco.sh; node tests/servidor-local.mjs 8890 &
        NODE_PATH=<node_modules> XLSX_PATH=<pasta do pacote xlsx> node tests/teste-endereco-exportacao-lojas-1511.mjs */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const { chromium } = resolvePw();
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const OK = [], FAIL = []; const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1800) : '')); };
const XLSX = require(process.env.XLSX_PATH || 'xlsx');
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const ins = (col, id, d) => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('${col}/${id}','${col}','${id}','${JSON.stringify(d).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const sp = s => String(s == null ? '' : s).replace(/\s/g, ' ');

/* ---------- as lojas do cenário e o GABARITO do que cada uma deve gerar (escrito à mão) ---------- */
const COLUNAS = ['Código', 'Loja', 'Razão Social', 'CNPJ', 'Logradouro / Endereço', 'Número', 'Complemento', 'Bairro', 'Cidade', 'UF', 'CEP', 'Endereço Completo', 'Bandeira', 'Tipo', 'Regional / Supervisor', 'Situação', 'Seguradora / Apólice', 'Vigência Seguro', 'Fat. Médio'];
const L = [
  { id: 'loja-071', codigo: '71', nome: 'TESTE END RECIFE SHOPPING', ativa: true, bandeira: 'ESPOSENDE', tipo: 'SHOPPING', cnpj: '11.222.333/0001-81', razaoSocial: 'ESPOSENDE CALCADOS LTDA', supervisor: 'Marcos Lima', faturamentoMedio: 250000.5,
    endereco: 'Av. Governador Agamenon Magalhães, 153, Loja 204', bairro: 'Santo Amaro', cidade: 'Recife', uf: 'PE', cep: '50110900' },
  { id: 'loja-072', codigo: '72', nome: 'TESTE END OLINDA RUA', ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: '11.222.333/0002-62', razaoSocial: 'ESPOSENDE CALCADOS LTDA', supervisor: 'Marcos Lima', faturamentoMedio: 98000,
    endereco: 'RUA DO COMERCIO, S/N', bairro: '', cidade: 'Olinda', uf: 'PE', cep: '53020-000' },
  { id: 'loja-073', codigo: '73', nome: 'TESTE END CARUARU RUA', ativa: true, bandeira: 'ESPOSENDE SPORTS', tipo: 'RUA', cnpj: '11.222.333/0003-43', supervisor: 'Joana Reis',
    endereco: 'AV BRASIL 1500 LOJA 3', bairro: 'Centro', cidade: 'Caruaru', uf: 'PE', cep: '' },
  { id: 'loja-074', codigo: '74', nome: 'TESTE END GARANHUNS', ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: '', supervisor: '', endereco: '', bairro: '', cidade: 'Garanhuns', uf: 'PE', cep: '' },
  { id: 'loja-075', codigo: '75', nome: 'TESTE END JOAO PESSOA (INATIVA)', ativa: false, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: '11.222.333/0005-05', supervisor: 'Joana Reis', faturamentoMedio: 41000.25,
    endereco: 'Rua Sem Numero Alguma', bairro: 'Tambaú', cidade: 'João Pessoa', uf: 'pb', cep: '58039000' },
  { id: 'loja-076', codigo: '76', nome: 'TESTE END GRAVATA HIPER', ativa: true, bandeira: 'ESPOSENDE SPORTS', tipo: 'HIPERMERCADO', cnpj: '11.222.333/0006-24', razaoSocial: 'GRAVATA COMERCIO LTDA', supervisor: 'Joana Reis',
    logradouro: 'Rodovia BR 232', numero: 'Km 14', complemento: 'Galpão 2', endereco: 'TEXTO ANTIGO QUE NÃO DEVE APARECER, 999', bairro: 'Distrito Industrial', cidade: 'Gravatá', uf: 'PE', cep: '55640-000' },
];
const ESP = {   // [Logradouro, Número, Complemento, Bairro, Cidade, UF, CEP, Endereço Completo]
  '71': ['Av. Governador Agamenon Magalhães', '153', 'Loja 204', 'Santo Amaro', 'Recife', 'PE', '50110-900', 'Av. Governador Agamenon Magalhães, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900'],
  '72': ['RUA DO COMERCIO', 'S/N', '', '', 'Olinda', 'PE', '53020-000', 'RUA DO COMERCIO, S/N - Olinda/PE - CEP 53020-000'],
  '73': ['AV BRASIL', '1500', 'LOJA 3', 'Centro', 'Caruaru', 'PE', '', 'AV BRASIL, 1500 - LOJA 3 - Centro - Caruaru/PE'],
  '74': ['', '', '', '', 'Garanhuns', 'PE', '', 'Garanhuns/PE'],
  '75': ['Rua Sem Numero Alguma', '', '', 'Tambaú', 'João Pessoa', 'PB', '58039-000', 'Rua Sem Numero Alguma - Tambaú - João Pessoa/PB - CEP 58039-000'],
  '76': ['Rodovia BR 232', 'Km 14', 'Galpão 2', 'Distrito Industrial', 'Gravatá', 'PE', '55640-000', 'Rodovia BR 232, Km 14 - Galpão 2 - Distrito Industrial - Gravatá/PE - CEP 55640-000'],
};
const SEG = {   // apólices (Módulo 3): [seguradora/apólice, vigência]
  '71': ['Porto Seguro · Apólice 123456 | Tokio Marine · Apólice 99887', '01/01/2026 a 31/12/2026 | 01/03/2026 a 28/02/2027'],
  '72': ['Bradesco Seguros · Apólice A-77', '15/06/2026 a 14/06/2027'],
};
const APOLICES = [
  { id: 'seg-071a', tipo: 'seguro', seguradora: 'Porto Seguro', ramo: 'Patrimonial', numero_apolice: '123456', data_inicio: '2026-01-01', data_vencimento: '2026-12-31', lojas_ids: ['loja-071'], status: 'Ativo' },
  { id: 'seg-071b', tipo: 'seguro', seguradora: 'Tokio Marine', ramo: 'Responsabilidade civil', numero_apolice: '99887', data_inicio: '2026-03-01', data_vencimento: '2027-02-28', lojas_ids: ['loja-071'], status: 'Ativo' },
  { id: 'seg-072a', tipo: 'seguro', seguradora: 'Bradesco Seguros', ramo: 'Patrimonial', numero_apolice: 'A-77', data_inicio: '2026-06-15', data_vencimento: '2027-06-14', lojas_ids: ['loja-072'], status: 'Ativo' },
  { id: 'seg-073x', tipo: 'seguro', seguradora: 'Seguradora Inativa', ramo: 'Patrimonial', numero_apolice: 'X-1', data_inicio: '2025-01-01', data_vencimento: '2025-12-31', lojas_ids: ['loja-073'], status: 'Inativo' },
];
const gab = l => { const e = ESP[l.codigo], s = SEG[l.codigo] || ['', '']; return [l.codigo, l.nome, l.razaoSocial || '', l.cnpj || '', e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7], l.bandeira, l.tipo, l.supervisor || '', l.ativa ? 'Ativa' : 'Inativa', s[0], s[1], l.faturamentoMedio || '']; };
const porCod = c => L.find(l => l.codigo === c);
const RUIM = /(^|\s)[-,;]\s*$|^\s*[-,;]|,\s*,|\s-\s+-\s|\s-\s*$|,\s*-|-\s*,|\s{2,}|undefined|null|NaN|—|\bCEP\s*$|\/\s*$|^\/|\/\s*-/;   // separador solto, vazio mal formatado

/** CSV (";" e aspas) → matriz */
const lerCsv = txt => { const rows = []; let row = [], c = '', q = false; txt = txt.replace(/^﻿/, ''); for (let i = 0; i < txt.length; i++) { const ch = txt[i]; if (q) { if (ch === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; continue; } if (ch === '"') q = true; else if (ch === ';') { row.push(c); c = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; row.push(c); rows.push(row); row = []; c = ''; } else c += ch; } if (c !== '' || row.length) { row.push(c); rows.push(row); } return rows.filter(r => r.some(x => x !== '')); };

(async () => {
  psql("DELETE FROM documentos WHERE colecao IN ('lojas','contratos_locacao','seguros_vigencia','lojas_faturamento','pe_simulador')");
  L.forEach(l => ins('lojas', l.id, { ...l, contrato: { indice: 'IGP-M', historico: [] }, horario: {}, despesas: { agua: {}, energia: {} }, seguros: [] }));
  APOLICES.forEach(a => ins('contratos_locacao', a.id, a));
  // o botão "Gerar Relatório / Exportar" é o recurso gestao_v1399 (ligado em Produção): o teste o liga como um Master faria na Gestão de Recursos
  psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('config/recursos','config','recursos','{"gestao_v1399":{"ativo":true,"versao":"v13.99"}}') ON CONFLICT (caminho) DO UPDATE SET dados = documentos.dados || '{"gestao_v1399":{"ativo":true,"versao":"v13.99"}}'::jsonb`);

  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
  await p.route(/cdnjs/, r => { const u = r.request().url(); if (/xlsx\.full/.test(u)) return r.fulfill({ path: path.join(path.dirname(require.resolve((process.env.XLSX_PATH || 'xlsx') + '/package.json')), 'dist/xlsx.full.min.js'), contentType: 'application/javascript' }); return r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  const ajudas = () => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  const pronto = () => p.evaluate(() => __ate(() => Sessao.ativa && ['config', 'lojas', 'contratos_locacao', 'lojas_faturamento', 'pe_simulador'].every(x => Repo.prontas.has(x)), 90000));
  await p.goto(U); await ajudas();
  await enviar({ cpf: '529.982.247-25', senha: TEMP });
  if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) await enviar({ nova: NOVA, conf: NOVA });
  else if (await p.evaluate(() => !Sessao.ativa && !!document.querySelector('.login-form [name="senha"]'))) await enviar({ cpf: '529.982.247-25', senha: NOVA });
  await pronto();
  chk('0 · selo do painel = v15.11 (ou v15.12 / v15.13 / v15.14 / v15.15 / v15.16 / v15.17 / v15.18 / v15.19 / v15.20, que a incluem)', await p.evaluate(() => ['v15.11', 'v15.12', 'v15.13', 'v15.14', 'v15.15', 'v15.16', 'v15.17', 'v15.18', 'v15.19', 'v15.20', 'v15.21'].includes(Recursos.BUILD) && Recursos.codigo() === Recursos.BUILD));

  const topo = '#modais > .overlay:last-child';
  const fechaModais = async () => { for (let i = 0; i < 8; i++) { const n = await p.evaluate(() => document.querySelectorAll('#modais .overlay').length); if (!n) break; await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1), bt = [...o.querySelectorAll('button')]; (bt.find(x => /^\s*(fechar|cancelar|ok)\s*$/i.test(x.textContent)) || bt.find(x => /×|✕|fechar/i.test(x.textContent)) || bt[0])?.click(); }); await p.waitForTimeout(200); } };
  const abreLojas = async () => { await p.evaluate(() => { Lojas.ui.sel = null; Lojas.ui.aba = 'dados'; Lojas.ui.vista = 'lista'; Lojas.ui.busca = ''; Lojas.ui.bandeira = ''; Lojas.ui.tipo = ''; Lojas.ui.supervisor = ''; Lojas.ui.uf = ''; Lojas.ui.ativa = 'SIM'; App.ir('menu'); }); await p.waitForTimeout(150); await p.evaluate(() => App.ir('lojas')); await p.waitForSelector('#ljBody tr', { timeout: 20000 }); await p.waitForTimeout(500); };
  const buscar = async t => { await p.fill('#ljBusca', t); await p.waitForTimeout(700); };
  const linhasTela = () => p.evaluate(() => [...document.querySelectorAll('#ljBody tr')].map(tr => tr.dataset.id).filter(Boolean));
  const abreExport = async () => { await p.waitForSelector('.tp-bar .tp-exp', { timeout: 15000 }); await p.click('.tp-bar .tp-exp'); await p.waitForSelector(topo, { timeout: 10000 }); await p.waitForTimeout(250); };
  const botoesModal = () => p.evaluate(s => [...document.querySelectorAll(s + ' button')].map(x => x.textContent.trim()), topo);
  const baixa = async rotulo => { const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.locator(topo + ' button', { hasText: new RegExp('^' + rotulo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).click()]); const f = path.join(os.tmpdir(), 'lojas1511_' + Date.now() + '_' + dl.suggestedFilename().replace(/[^\w.-]/g, '_')); await dl.saveAs(f); await p.waitForTimeout(400); return { nome: dl.suggestedFilename(), f }; };
  /* v15.12: o painel acrescentou 3 colunas (IE, Situação da IE, IM) logo depois do Endereço Completo. Este teste da v15.11 segue conferindo as 19 colunas originais: as 3 novas são
     separadas aqui (e conferidas no teste da v15.12); o que importa à v15.11 — ordem, valores, formatos — continua exatamente igual. */
  const NOVAS12 = ['Inscrição Estadual (IE)', 'Situação da IE', 'Inscrição Municipal (IM)'], tira12 = rows => rows[0] && rows[0].length === 22 && rows[0][12] === NOVAS12[0] ? rows.map(r => [...r.slice(0, 12), ...r.slice(15)]) : rows;
  const lerXlsx = f => { const wb = XLSX.read(fs.readFileSync(f), { cellNF: true }), ws = wb.Sheets['Lojas'], bruto = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }), v12 = bruto[0] && bruto[0].length === 22 && bruto[0][12] === NOVAS12[0]; return { wb, ws, bruto, v12, aoa: tira12(bruto), cel: (r, cI) => ws[XLSX.utils.encode_cell({ r, c: v12 && cI >= 12 ? cI + 3 : cI })] }; };
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /* ============ A · Excel (.xlsx) com a lista filtrada (Situação = Ativas + busca) ============ */
  console.log('\n=== A · Excel (.xlsx) da lista de lojas ===');
  await abreLojas(); await buscar('TESTE END');
  const tela1 = await linhasTela();
  chk('A1 · a tela lista as 5 lojas ATIVAS do cenário (a inativa 75 não aparece com "Situação = Ativas")', igual(tela1.slice().sort(), ['loja-071', 'loja-072', 'loja-073', 'loja-074', 'loja-076']), tela1);
  await abreExport();
  const rot1 = await botoesModal(), corpo1 = sp(await p.evaluate(s => document.querySelector(s).innerText, topo));
  chk('A2 · o diálogo oferece Excel (.xlsx), CSV e PDF A4, informa 5 loja(s) e o filtro "Situação: Ativas"', ['Cancelar', 'PDF A4', 'CSV', 'Excel (.xlsx)'].every(x => rot1.includes(x)) && /\b5\b.*loja\(s\)/.test(corpo1) && /Situa(ç|c)ão: Ativas/i.test(corpo1) && /endereço completo/i.test(corpo1), { rot1, corpo1: corpo1.slice(0, 400) });
  const x1 = await baixa('Excel (.xlsx)');
  chk('A3 · arquivo baixado com extensão .xlsx e nome "Relatorio_…"', /^Relatorio_.*\.xlsx$/i.test(x1.nome), x1.nome);
  const X = lerXlsx(x1.f), cab = X.aoa[0], corpo = X.aoa.slice(1);
  chk('A4 · cabeçalho = as 19 colunas pedidas, na ordem: …CNPJ, Logradouro / Endereço, Número, Complemento, Bairro, Cidade, UF, CEP, Endereço Completo, Bandeira, Tipo, Regional / Supervisor, Situação, Seguradora / Apólice, Vigência Seguro, Fat. Médio', igual(cab, COLUNAS), cab);
  chk('A4b · (v15.12) as 3 colunas novas vêm logo depois do Endereço Completo e, neste cenário (lojas sem IE/IM), saem vazias', !X.v12 || (igual(X.bruto[0].slice(12, 15), NOVAS12) && X.bruto.slice(1).every(r => r.slice(12, 15).every(x => x === ''))), X.bruto[0]);
  chk('A5 · as colunas de endereço vêm LOGO APÓS CNPJ (posições 4 a 11) e a identificação/seguro permanecem', cab.indexOf('CNPJ') === 3 && cab.indexOf('Logradouro / Endereço') === 4 && cab.indexOf('Endereço Completo') === 11 && cab[0] === 'Código' && cab[2] === 'Razão Social', cab);
  chk('A6 · 5 linhas de dados, uma por loja ativa, na ordem da tela', corpo.length === 5 && igual(corpo.map(r => r[0]), tela1.map(id => id.slice(-2))), corpo.map(r => r[0]));
  for (const r of corpo) {
    const l = porCod(String(r[0])), g = gab(l);
    const dif = COLUNAS.map((n, j) => [n, r[j], g[j]]).filter(([, a, e]) => (typeof e === 'number' ? Number(a) !== e : String(a) !== String(e)));
    chk(`A7 · loja ${l.codigo}: todas as 19 colunas conferem com o gabarito`, dif.length === 0, dif);
  }
  chk('A8 · o exemplo do pedido sai idêntico: "Av. Governador Agamenon Magalhães, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900"', corpo.some(r => r[11] === 'Av. Governador Agamenon Magalhães, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900'));
  chk('A9 · Endereço Completo sem vírgula, traço, barra ou espaço solto, sem "undefined/null/—" e sem CEP vazio ("CEP" sozinho)', corpo.every(r => !RUIM.test(String(r[11])) && String(r[11]) === String(r[11]).trim()), corpo.map(r => r[11]).filter(x => RUIM.test(String(x))));
  chk('A10 · NENHUMA célula do arquivo tem "undefined", "null", "NaN" ou "—"', corpo.every(r => r.every(x => !/undefined|null|NaN|—/.test(String(x)))), corpo.filter(r => r.some(x => /undefined|null|NaN|—/.test(String(x)))));
  chk('A11 · loja sem endereço nem bairro/CEP (74) → só "Garanhuns/PE" e as colunas vazias ficam vazias', (() => { const r = corpo.find(x => x[0] === '74'); return r && r[4] === '' && r[5] === '' && r[6] === '' && r[7] === '' && r[10] === '' && r[11] === 'Garanhuns/PE' && r[9] === 'PE'; })());
  chk('A12 · Código e CEP ficam como TEXTO no Excel ("71", "50110-900"); Fat. Médio é NÚMERO com formato R$ (250000,5 e vazio quando a loja não tem)', (() => { const i = X.aoa.findIndex(r => r[0] === '71'), c0 = X.cel(i, 0), c10 = X.cel(i, 10), cf = X.cel(i, 18), cv = X.cel(X.aoa.findIndex(r => r[0] === '73'), 18); return c0.t === 's' && c10.t === 's' && cf.t === 'n' && cf.v === 250000.5 && /R\$/.test(cf.z || '') && (!cv || cv.v === '' || cv.v == null); })());
  chk('A13 · seguro: lojas com apólices trazem "Seguradora · Apólice nº" e a vigência de cada uma na mesma ordem (" | "); apólice inativa (73) fica de fora', (() => { const a = corpo.find(r => r[0] === '71'), bb = corpo.find(r => r[0] === '72'), cc = corpo.find(r => r[0] === '73'); return a[16] === SEG['71'][0] && a[17] === SEG['71'][1] && bb[16] === SEG['72'][0] && bb[17] === SEG['72'][1] && cc[16] === '' && cc[17] === ''; })(), corpo.map(r => [r[0], r[16], r[17]]));
  chk('A14 · aba "Filtros" do Excel registra o filtro aplicado, a ordenação e o número de lojas', (() => { const f = XLSX.utils.sheet_to_json(X.wb.Sheets['Filtros'], { header: 1, defval: '' }); const t = f.map(r => r.join(' ')).join(' | '); return X.wb.SheetNames.join() === 'Lojas,Filtros' && /Situa(ç|c)ão: Ativas/i.test(t) && /Lojas na relação 5/.test(t.replace(/\s+/g, ' ')) && /Ordena(ç|c)ão/i.test(t); })());
  chk('A15 · autofiltro ligado na 1ª linha do cabeçalho', !!X.ws['!autofilter'] && /^A1:[SV]6$/.test(X.ws['!autofilter'].ref), X.ws['!autofilter']);

  /* ============ B · CSV ============ */
  console.log('\n=== B · CSV ===');
  await fechaModais(); await abreExport();
  const cs = await baixa('CSV'), bruto = fs.readFileSync(cs.f, 'utf8'), M0 = lerCsv(bruto), M = tira12(M0);
  chk('B1 · CSV com BOM, separador ";" e extensão .csv', /\.csv$/i.test(cs.nome) && bruto.charCodeAt(0) === 0xFEFF && bruto.split('\n')[0].includes(';'), cs.nome);
  chk('B2 · mesmo cabeçalho de 19 colunas (o Fat. Médio sem sufixo)', igual(M[0], COLUNAS), M[0]);
  chk('B3 · 5 linhas e todas as colunas de texto idênticas ao Excel', M.length === 6 && M.slice(1).every((r, i) => igual(r.slice(0, 18), corpo[i].slice(0, 18).map(String))), M.slice(1).map(r => r.slice(0, 12)));
  chk('B4 · Fat. Médio como número com vírgula decimal (250000,5 · 98000 · vazio) e sem "R$"', (() => { const f = Object.fromEntries(M.slice(1).map(r => [r[0], r[18]])); return f['71'] === '250000,5' && f['72'] === '98000' && f['73'] === '' && f['74'] === '' && f['76'] === ''; })(), M.slice(1).map(r => [r[0], r[18]]));
  chk('B5 · o Endereço Completo do CSV continua intacto com vírgulas dentro do campo (nenhuma coluna a mais por causa de ", ")', M.every(r => r.length === 19), M.map(r => r.length));

  /* ============ C · filtros e ordenação da tela valem para o arquivo ============ */
  console.log('\n=== C · filtros e ordenação ===');
  await fechaModais();
  await p.selectOption('#lj_ativa', 'NAO'); await p.waitForTimeout(700);
  await abreExport(); const xi = lerXlsx((await baixa('Excel (.xlsx)')).f);
  chk('C1 · Situação = Inativas → só a loja 75, "Inativa", com o endereço sem número ("Rua Sem Numero Alguma - Tambaú - João Pessoa/PB - CEP 58039-000"; UF "pb" sai "PB" e o CEP de 8 dígitos sai formatado)', xi.aoa.length === 2 && igual(xi.aoa[1].map((x, j) => j === 18 ? Number(x) : String(x)), gab(porCod('75')).map((x, j) => j === 18 ? Number(x) : String(x))), xi.aoa);
  await fechaModais(); await p.selectOption('#lj_ativa', 'SIM'); await p.waitForTimeout(500); await p.selectOption('#lj_uf', 'PE'); await p.waitForTimeout(500); await p.selectOption('#lj_tipo', 'RUA'); await p.waitForTimeout(700);
  const tela2 = await linhasTela();
  await abreExport(); const xt = lerXlsx((await baixa('Excel (.xlsx)')).f);
  const finf = XLSX.utils.sheet_to_json(xt.wb.Sheets['Filtros'], { header: 1, defval: '' }).map(r => r.join(' ')).join(' | ');
  chk('C2 · Ativas + UF = PE + Tipo = RUA → 72, 73 e 74 (o mesmo que a tela); a aba "Filtros" cita os três filtros', igual(xt.aoa.slice(1).map(r => r[0]).sort(), ['72', '73', '74']) && igual(xt.aoa.slice(1).map(r => 'loja-0' + r[0]), tela2) && /UF: PE/.test(finf) && /Tipo: RUA/.test(finf) && /Situa(ç|c)ão: Ativas/i.test(finf), { tela2, cods: xt.aoa.slice(1).map(r => r[0]), finf });
  await fechaModais();
  await p.selectOption('#lj_uf', ''); await p.selectOption('#lj_tipo', ''); await p.waitForTimeout(700);
  await p.evaluate(() => { const th = [...document.querySelectorAll('#main table th.tp-th')].find(x => /^\s*Loja\s*$/i.test(x.textContent)); th.click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const th = [...document.querySelectorAll('#main table th.tp-th')].find(x => /^\s*Loja\s*$/i.test(x.textContent)); th.click(); }); await p.waitForTimeout(400); // 2º clique → decrescente
  const tela3 = await linhasTela(), ord3 = await p.evaluate(() => TabelaPro._est[document.querySelector('#ljBody').closest('table')._tp.chave]);
  await abreExport(); const xo = lerXlsx((await baixa('Excel (.xlsx)')).f);
  chk('C3 · ordenar a coluna "Loja" (decrescente) na tela → o Excel sai na mesma ordem da tela', ord3 && ord3.dir === 'desc' && igual(xo.aoa.slice(1).map(r => 'loja-0' + r[0]), tela3) && tela3.length >= 5 && tela3[0] > tela3[tela3.length - 1], { ord3, tela3, xl: xo.aoa.slice(1).map(r => r[0]) });
  const fo = XLSX.utils.sheet_to_json(xo.wb.Sheets['Filtros'], { header: 1, defval: '' }).map(r => r.join(' ')).join(' | ');
  chk('C4 · a aba "Filtros" registra a ordenação escolhida na tela', /Loja/.test(fo) && /decrescente/i.test(fo), fo);
  await fechaModais();

  /* ============ D · estruturados valem mais que o texto; texto livre é separado ============ */
  console.log('\n=== D · campos estruturados × texto livre ===');
  const r76 = corpo.find(r => r[0] === '76'), r73 = corpo.find(r => r[0] === '73'), r72 = corpo.find(r => r[0] === '72');
  chk('D1 · loja 76 (logradouro/número/complemento cadastrados): vale o cadastro, o texto antigo ("TEXTO ANTIGO…") não aparece em lugar nenhum', r76[4] === 'Rodovia BR 232' && r76[5] === 'Km 14' && r76[6] === 'Galpão 2' && !r76.some(x => /TEXTO ANTIGO/.test(String(x))), r76);
  chk('D2 · loja 73 ("AV BRASIL 1500 LOJA 3"): logradouro "AV BRASIL", número "1500", complemento "LOJA 3"', r73[4] === 'AV BRASIL' && r73[5] === '1500' && r73[6] === 'LOJA 3', r73.slice(4, 8));
  chk('D3 · loja 72 ("RUA DO COMERCIO, S/N"): número "S/N" e nenhum complemento', r72[4] === 'RUA DO COMERCIO' && r72[5] === 'S/N' && r72[6] === '', r72.slice(4, 8));

  /* ============ E · o resto do painel não mudou ============ */
  console.log('\n=== E · outras tabelas e PDF ===');
  await abreLojas(); await buscar('TESTE END'); await abreExport();
  const rotE = await botoesModal(); await fechaModais();
  chk('E1 · o PDF A4 continua no diálogo de Gestão de Lojas (colunas da tela) e o "Cancelar" fecha sem baixar nada', rotE.includes('PDF A4') && rotE.includes('Cancelar') && (await p.evaluate(() => document.querySelectorAll('#modais .overlay').length)) === 0);
  const outras = await p.evaluate(async () => { const ok = typeof TabelaPro !== 'undefined' && !!TabelaPro._o1511 && typeof TabelaPro._o1511.abrirExportar === 'function'; const fn = TabelaPro.abrirExportar.toString(); return { ok, delega: /ehListaDeLojas/.test(fn) }; });
  chk('E2 · o exportador genérico fica por baixo (TabelaPro._o1511.abrirExportar) e só a tabela #ljBody é desviada', outras.ok && outras.delega, outras);
  const outra = await p.evaluate(async () => {
    const tabelas = ['dfc', 'rh', 'fornecedores', 'auditoria', 'usuarios'];
    for (const rota of tabelas) { try { App.ir(rota); await new Promise(r => setTimeout(r, 900)); } catch { continue; }
      const bar = document.querySelector('#main .tp-bar .tp-exp'); if (!bar || document.querySelector('#ljBody')) continue;
      bar.click(); await new Promise(r => setTimeout(r, 300)); const o = [...document.querySelectorAll('#modais .overlay')].at(-1); if (!o) continue;
      return { rota, botoes: [...o.querySelectorAll('button')].map(x => x.textContent.trim()) }; }
    return null; });
  if (outra) chk('E3 · em outra tela do painel (' + outra.rota + ') o diálogo segue o de sempre: "CSV / Excel" e "PDF A4", sem o "Excel (.xlsx)" novo', outra.botoes.includes('CSV / Excel') && outra.botoes.includes('PDF A4') && !outra.botoes.includes('Excel (.xlsx)'), outra);
  else console.log('     (E3 pulado: nenhuma outra tela com tabela exportável foi aberta neste ambiente)');
  await fechaModais();

  /* ---- E4 · falha ao gerar o Excel (biblioteca fora do ar): aviso em português, tela segue viva, CSV continua funcionando ---- */
  await abreLojas(); await buscar('TESTE END'); await abreExport();
  const falha = await p.evaluate(async () => {
    const orig = Libs.xlsx, toastOrig = UI.toast; window.__toasts = []; UI.toast = function (m) { window.__toasts.push(String(m)); return toastOrig.apply(this, arguments); };
    Libs.xlsx = async () => { throw new Error('biblioteca indisponível (teste)'); };
    const o = [...document.querySelectorAll('#modais .overlay')].at(-1), btn = [...o.querySelectorAll('button')].find(x => /Excel \(\.xlsx\)/.test(x.textContent));
    btn.click(); await new Promise(r => setTimeout(r, 600));
    Libs.xlsx = orig; UI.toast = toastOrig; return { toasts: window.__toasts.slice(), vivo: !!document.querySelector('#main') };
  });
  chk('E4 · se o Excel não puder ser gerado, o painel avisa "Não foi possível gerar o Excel … use o CSV" e a tela continua funcionando', falha.vivo && falha.toasts.some(t => /Não foi possível gerar o Excel/.test(t) && /use o CSV/.test(t)), falha);
  await fechaModais();

  chk('F · nenhum erro de JavaScript durante todo o fluxo', errs.length === 0, errs.slice(0, 6));
  await b.close();
  console.log(`\n${OK.length} ok, ${FAIL.length} falhas`); if (FAIL.length) { console.log('FALHAS:\n - ' + FAIL.join('\n - ')); process.exit(1); } console.log('OK (' + OK.length + ' verificações)');
})().catch(e => { console.error('ERRO FATAL', e); process.exit(2); });
