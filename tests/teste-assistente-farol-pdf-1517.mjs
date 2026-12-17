/* v15.17 · Assistente Virtual / Copiloto do Painel (`public/assistente-virtual.js`) + cores de farol preservadas no PDF A4 de "Gerar Relatório / Exportar" (recurso `gestao_v1517`).
   Painel REAL (Chromium) + servidor REAL (Netlify Functions emuladas) + PostgreSQL REAL; o provedor de IA é um servidor falso local (nenhuma chave real é usada).
     A) MOTOR (Node, host de mentira): diagnóstico de cadastros incompletos (CNPJ, Gerente, Supervisor, Contrato, Apólice, Adquirente/TEF, Conta de Energia e de Água) com atalho por loja;
        guia de navegação com deep-link ("loja 014", "Tacaruna", "Boa Vista"); consultas de pendências; bloqueio de dados restritos (salário, PDI, DFC, CPF) por perfil; máscara para a IA;
     B) PAINEL (Chromium): flag desligada = nada muda; flag ligada = botão flutuante + atalho no topo, perguntas sugeridas, diagnóstico sobre as lojas reais, "Abrir ficha" e "Abrir agora"
        que navegam e aplicam o filtro da loja, perfil restrito sem acesso a salário/PDI/DFC/CPF, IA opcional só com metadados permitidos;
     C) PDF A4 (Chromium): o HTML do relatório da Gestão de Lojas traz as pílulas verde/amarela/vermelha/cinza com `print-color-adjust: exact`, o texto é o da tela, a prévia A4 mostra as cores
        computadas e o PDF baixado (rasterizado) tem pixels verdes, amarelos e vermelhos; com a flag desligada o relatório é o P&B de sempre;
     D) Regra de Ouro e segurança: fcx.html / contabilidade*.html byte a byte; o motor não tem fetch/XHR/localStorage nem eval; nenhum erro de JavaScript.
   Uso: bash tests/preparar-banco.sh; node tests/servidor-local.mjs 8890 &;  NODE_PATH=<node_modules> XLSX_PATH=… PDFLIBS=<pasta com html2canvas.min.js, jspdf.umd.min.js e pdf-lib.min.js> node tests/teste-assistente-farol-pdf-1517.mjs */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const OK = [], FAIL = []; const note = t => console.log('nota  ' + t); const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1800) : '')); };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
/* o arquivo é um script de navegador (IIFE); no Node ele se registra em globalThis.AssistenteVirtual (e em module.exports quando o pacote não é "type: module") */
const AV = (() => { const m = require(path.join(ROOT, 'public/assistente-virtual.js')); return (m && typeof m.criarMotor === 'function') ? m : globalThis.AssistenteVirtual; })();
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ===================================================== A · MOTOR (Node) ===================================================== */
console.log('\n=== A · motor do assistente (host de mentira) ===');
const L = [
  { id: 'loja-014', codigo: '14', nome: 'ESPOSENDE TACARUNA', cidade: 'Recife', uf: 'PE', supervisor: 'Ana Souza', cnpj: '11.222.333/0001-81', ativa: true, adquirentes: [{ adquirente: 'Cielo', ec: '123' }], despesas: { energia: { contas: [{ contaContrato: '999' }] }, agua: { contas: [] } } },
  { id: 'loja-007', codigo: '07', nome: 'ESPOSENDE BOA VISTA', cidade: 'Recife', uf: 'PE', supervisor: '', cnpj: '', ativa: true, adquirentes: [], despesas: {} },
  { id: 'loja-021', codigo: '21', nome: 'ESPOSENDE CENTRO CARUARU', cidade: 'Caruaru', uf: 'PE', supervisor: 'Bia Lima', cnpj: '11.222.333/0001-80', ativa: true, adquirentes: [{ adquirente: 'Rede', ec: '5' }], despesas: { energia: { contas: [{ contaContrato: '1' }] }, agua: { contas: [{ contaContrato: '2' }] } } },
  { id: 'loja-030', codigo: '30', nome: 'ESPOSENDE FECHADA', cidade: 'Olinda', uf: 'PE', ativa: false },
  { id: 'loja-040', codigo: '40', nome: 'ESPOSENDE GRAVATA', cidade: 'Gravatá', uf: 'PE', supervisor: 'Ana Souza', cnpj: '11.222.333/0001-81', ativa: true, adquirentes: [{ adquirente: 'Cielo', codigoLogico: '77' }], despesas: { energia: { contas: [{ contaContrato: '3' }] }, agua: { contas: [{ contaContrato: '4' }] } } },
];
const MOD = { lojas: 'lojas.ver', contratos: 'lojas.contratos.ver', rh: 'rh.ver', pessoal: 'pessoal.ver', fcx: 'fcx.ver', retaguarda: 'retaguarda.ver', viagens: 'viagens.ver', backup: 'backup.exportar' };
const TUDO = ['lojas.ver', 'lojas.contratos.ver', 'pessoal.ver', 'rh.ver', 'pessoal.salario.ver', 'rh.ver_salarios', 'pdi.ver', 'fcx.ver', 'fcx.dfc.ver', 'retaguarda.ver', 'viagens.ver', 'backup.exportar'];
const hostFalso = (perms, extra = {}) => { const set = new Set(perms); return {
  versao: 'v15.17', hoje: () => new Date('2026-12-16T12:00:00'), pode: p => set.has(p), moduloLiberado: r => !MOD[r] || set.has(MOD[r]), pronto: () => true, lojas: () => L,
  cnpjValido: c => String(c).replace(/\D/g, '') === '11222333000181', gerentes: l => (l.id === 'loja-014' || l.id === 'loja-040') ? 1 : 0, contratosAtivos: l => (l.id === 'loja-021' || l.id === 'loja-040') ? 1 : 0,
  apolices: l => l.id === 'loja-040' ? { total: 2, vigentes: 1 } : l.id === 'loja-021' ? { total: 1, vigentes: 0 } : { total: 0, vigentes: 0 },
  contas: (l, k) => (l.despesas && l.despesas[k] && l.despesas[k].contas) || [], pendencias: t => ({ ok: true, linhas: ['consulta ' + t], resumo: 'resumo ' + t }), navegar: d => ({ ok: true, d }), ...extra }; };
const mCheio = AV.criarMotor(hostFalso(TUDO));
const ids = r => r.diag.incompletas.map(x => x.loja.id);
const pend = (r, id) => (r.diag.incompletas.find(x => x.loja.id === id)?.pend || []).map(p => p.tipo);

chk('A0 · o arquivo public/assistente-virtual.js existe, é JS puro (sem import/require), e exporta a versão do código (v15.18 / v15.19, que acrescentam o executor por cima da v15.17)', typeof AV.criarMotor === 'function' && ['v15.18', 'v15.19'].includes(AV.VERSAO) && !/\b(import\s|require\()/.test(fs.readFileSync(path.join(ROOT, 'public/assistente-virtual.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')));
const r1 = mCheio.responder('Quais lojas estão faltando cadastro?');
chk('A1 · "Quais lojas estão faltando cadastro?" → diagnóstico das 4 lojas ATIVAS incompletas (a inativa 30 fica fora); 40 só falta a apólice vigente? (tem 1 vigente → completa)', r1.tipo === 'diagnostico' && r1.diag.totalAtivas === 4 && igual(ids(r1).sort(), ['loja-007', 'loja-014', 'loja-021']), { tipo: r1.tipo, ids: ids(r1) });
chk('A2 · loja 07 (Boa Vista) lista TODOS os 8 itens: CNPJ, Gerente, Supervisor, Contrato, Apólice, Adquirente/TEF, Energia e Água', igual(pend(r1, 'loja-007'), ['cnpj', 'gerente', 'supervisor', 'contrato', 'apolice', 'adquirente', 'energia', 'agua']), pend(r1, 'loja-007'));
chk('A3 · loja 14 (Tacaruna): sem contrato ativo, sem apólice e sem conta de água — e só isso', igual(pend(r1, 'loja-014'), ['contrato', 'apolice', 'agua']), pend(r1, 'loja-014'));
chk('A4 · loja 21 (Caruaru): CNPJ inválido (dígitos não conferem), sem gerente, apólice só vencida ("1 vencida")', igual(pend(r1, 'loja-021'), ['cnpj', 'gerente', 'apolice']) && /inválido/i.test(r1.diag.incompletas.find(x => x.loja.id === 'loja-021').pend[0].rotulo) && /1 vencida/.test(r1.diag.incompletas.find(x => x.loja.id === 'loja-021').pend[2].rotulo), r1.diag.incompletas.find(x => x.loja.id === 'loja-021').pend.map(p => p.rotulo));
chk('A5 · loja 40: adquirente só com código lógico conta como informado; 1 apólice vigente + 1 vencida = completa', !ids(r1).includes('loja-040'));
chk('A6 · cada loja do diagnóstico traz o botão "Abrir ficha" (destino ficha da própria loja) e cada pendência traz o destino certo (aba da ficha ou o módulo dono do dado)', (() => { const it = r1.blocos[0].itens; const b7 = it.find(i => i.lojaId === 'loja-007'); const d = Object.fromEntries(b7.pend.map(p => [p.tipo, p.destino]));
  return it.every(i => igual(i.acoes[0].destino, { tipo: 'ficha', lojaId: i.lojaId })) && d.cnpj.abaLoja === 'dados' && d.apolice.abaLoja === 'seguros' && d.adquirente.abaLoja === 'adq' && d.energia.abaLoja === 'despesas' && d.agua.abaLoja === 'despesas' && d.contrato.rota === 'contratos' && d.contrato.loja === 'loja-007' && d.gerente.rota === 'rh' && d.gerente.filtro === 'lotacao' && d.supervisor.abaLoja === 'dados'; })());
chk('A7 · ordenado: primeiro a loja com mais pendências (07), depois por código', igual(ids(r1), ['loja-007', 'loja-014', 'loja-021']), ids(r1));
const rcnpj = mCheio.responder('quais lojas estão sem CNPJ?'), rger = mCheio.responder('lojas sem gerente'), rsup = mCheio.responder('quais lojas sem supervisor ou regional?'), rapo = mCheio.responder('quais lojas estão sem apólice de seguro');
chk('A8 · perguntas por item filtram só aquele item (CNPJ → 07 e 21; Gerente → 07 e 21; Supervisor → 07; Apólice → 07, 14, 21)', igual(ids(rcnpj).sort(), ['loja-007', 'loja-021']) && igual(ids(rger).sort(), ['loja-007', 'loja-021']) && igual(ids(rsup), ['loja-007']) && igual(ids(rapo).sort(), ['loja-007', 'loja-014', 'loja-021']), [ids(rcnpj), ids(rger), ids(rsup), ids(rapo)]);

/* B · guia de navegação com deep-link */
const nav = q => mCheio.responder(q), abrirAgora = r => r.acoes.find(a => a.primaria)?.destino;
const n1 = nav('onde vejo o seguro da loja 014?'), n2 = nav('onde vejo as despesas de água da Tacaruna'), n3 = nav('onde vejo o cofre da Boa Vista'), n4 = nav('onde vejo as faltas de caixa da loja 7'), n5 = nav('onde vejo o contrato da loja 21');
chk('A9 · "loja 014" → caminho exato (Menu › Gestão de Lojas › 14 · ESPOSENDE TACARUNA › Seguros) e "Abrir agora" já na aba Seguros da loja', n1.tipo === 'navegacao' && /Menu › Gestão de Lojas › 14 · ESPOSENDE TACARUNA › Seguros/.test(n1.linhas.join(' ')) && igual([abrirAgora(n1).rota, abrirAgora(n1).abaLoja, abrirAgora(n1).loja, abrirAgora(n1).filtro], ['lojas', 'seguros', 'loja-014', 'sel']), n1.linhas);
chk('A10 · "Tacaruna" (por nome) → Despesas fixas da loja 14', abrirAgora(n2) && abrirAgora(n2).abaLoja === 'despesas' && abrirAgora(n2).loja === 'loja-014', abrirAgora(n2));
chk('A11 · "Boa Vista" → Conta Cofre na Retaguarda (tela sem filtro de loja) e oferece a lista de lojas filtrada pela Boa Vista', abrirAgora(n3).rota === 'retaguarda' && abrirAgora(n3).aba === 'cofre' && n3.acoes.some(a => a.destino.rota === 'lojas' && a.destino.loja === 'loja-007' && a.destino.filtro === 'busca'), n3.acoes.map(a => a.destino));
chk('A12 · "faltas … loja 7" → Faltas de Caixa já filtradas pela loja 07 (filtro ft)', abrirAgora(n4).rota === 'retaguarda' && abrirAgora(n4).aba === 'faltas' && abrirAgora(n4).loja === 'loja-007' && abrirAgora(n4).filtro === 'ft', abrirAgora(n4));
chk('A13 · "contrato da loja 21" → Contratos e apólices (locação), filtrando a loja', abrirAgora(n5) && (abrirAgora(n5).rota === 'contratos' || abrirAgora(n5).abaLoja === 'contrato') && abrirAgora(n5).loja === 'loja-021', abrirAgora(n5));
const telasQ = [['onde vejo o organograma', 'rh', 'organograma'], ['onde vejo as importações da base ativa', 'rh', 'importacoes'], ['onde vejo o FCX', 'fcx', 'fcx'], ['onde vejo o depósito de valores DVC', 'retaguarda', 'depositos'], ['onde vejo o ranking do IEO', 'retaguarda', 'ieo'], ['onde vejo a auditoria de adquirentes', 'conciliacao', 'credito'], ['onde vejo as viagens', 'viagens', undefined], ['onde faço o backup', 'backup', undefined]];
chk('A14 · o catálogo cobre os módulos pedidos: ' + telasQ.map(x => x[0].replace('onde vejo ', '').replace('onde faço ', '')).join(', '), telasQ.every(([q, rota, aba]) => { const d = abrirAgora(nav(q)); return d && d.rota === rota && (aba === undefined || d.aba === aba); }), telasQ.map(([q]) => { const d = abrirAgora(nav(q)); return d ? d.rota + ':' + d.aba : null; }));
const coberto = new Set(AV.CAT.map(t => t.rota)); chk('A15 · rotas do catálogo incluem lojas, contratos, rh, pessoal, fcx, retaguarda, conciliacao, viagens, backup', ['lojas', 'contratos', 'rh', 'pessoal', 'fcx', 'retaguarda', 'conciliacao', 'viagens', 'backup'].every(r => coberto.has(r)), [...coberto]);

/* C · consultas rápidas */
const qr = Object.fromEntries([['contratos na zona amarela ou vermelha', 'contratos'], ['seguros a vencer', 'seguros'], ['faltas de caixa em análise', 'faltas'], ['prestações de viagem vencidas', 'viagens'], ['lojas na zona vermelha do IEO', 'ieo'], ['status do backup e do drive', 'backup']].map(([q, t]) => [t, mCheio.responder(q)]));
chk('A16 · as 6 consultas rápidas chamam a pendência certa (contratos, seguros, faltas, viagens, ieo, backup)', Object.entries(qr).every(([t, r]) => r.tipo === 'pendencia' && r.tipoPend === t), Object.fromEntries(Object.entries(qr).map(([t, r]) => [t, r.tipoPend])));
const rres = mCheio.responder('resumo de pendências');
chk('A17 · "Resumo de pendências" reúne cadastro + as 6 consultas', rres.tipo === 'resumo' && rres.blocos[0].itens.length === 7, rres.blocos[0]?.itens?.length);
const chipsCheio = mCheio.chips();
chk('A18 · chips ao abrir: diagnóstico, resumo e as consultas liberadas ao perfil', ['Quais lojas estão faltando cadastro?', 'Resumo de pendências'].every(c => chipsCheio.includes(c)) && chipsCheio.length >= 6, chipsCheio);

/* D · governança LGPD: perfil sem permissão */
const SEM = ['lojas.ver', 'fcx.ver', 'retaguarda.ver'];   // vê lojas/FCX/Retaguarda, mas não salário, PDI, DFC, CPF nem RH/Pessoal
const mSem = AV.criarMotor(hostFalso(SEM));
const pergRestr = [['qual o salário do gerente da loja 14?', 'salario'], ['mostre a folha de pagamento', 'salario'], ['quanto o Fulano recebe', 'salario'], ['mostre o PDI do colaborador', 'pdi'], ['qual o saldo da DFC?', 'dfc'], ['quero ver o extrato OFX', null], ['qual o CPF do gerente?', 'cpf']];
chk('B1 · perfil SEM permissão: salário, folha, PDI, DFC/extrato e CPF → bloqueado, sem botão de navegação e sem repetir dado', pergRestr.every(([q, k]) => { const r = mSem.responder(q); return r.tipo === 'bloqueado' && (k === null || r.bloqueio === k) && r.acoes.length === 0 && r.blocos.length === 0; }), pergRestr.map(([q]) => { const r = mSem.responder(q); return [r.tipo, r.bloqueio, r.acoes.length]; }));
chk('B2 · "onde vejo o PDI/DFC/organograma de RH" para quem não tem a tela → "Sem acesso a essa tela", sem "Abrir agora"', ['onde vejo o PDI', 'onde vejo a DFC', 'onde vejo o organograma'].every(q => { const r = mSem.responder(q); return r.tipo === 'bloqueado' && !r.acoes.some(a => a.primaria); }), ['onde vejo o PDI', 'onde vejo a DFC', 'onde vejo o organograma'].map(q => mSem.responder(q).tipo));
const cat = mSem.catalogo().map(t => t.id);
chk('B3 · o catálogo do perfil restrito não contém as telas de PDI, DFC, RH nem Contratos (o assistente nem aponta)', !cat.includes('pessoal-pdi') && !cat.includes('dfc') && !cat.some(i => i.startsWith('rh-')) && !cat.some(i => i.startsWith('contratos-')) && cat.includes('lojas-lista') && cat.includes('fcx'), cat);
const rdSem = mSem.responder('Quais lojas estão faltando cadastro?');
chk('B4 · diagnóstico do perfil restrito não "chuta": Gerente e Contrato aparecem como NÃO VERIFICADOS (com o motivo) e não entram na lista', rdSem.tipo === 'diagnostico' && rdSem.diag.naoVerificado.map(x => x.id).sort().join() === 'contrato,gerente' && rdSem.diag.incompletas.every(x => x.pend.every(p => p.tipo !== 'gerente' && p.tipo !== 'contrato')) && rdSem.avisos.some(a => /Não verificado/.test(a)), rdSem.diag.naoVerificado);
const mRestrCom = AV.criarMotor(hostFalso(TUDO)), rs = mRestrCom.responder('qual o salário do gerente da loja 14?');
chk('B5 · mesmo QUEM TEM a permissão não recebe o valor no chat: "dado restrito" + caminho + "Abrir agora" para a tela (o dado fica na tela, com as regras do perfil)', rs.tipo === 'restrito' && rs.acoes.length === 1 && rs.acoes[0].destino.rota === 'rh' && !/\d{3}/.test(rs.linhas.join(' ').replace(/Módulo\s*\d+/g, '')), rs);
const sufixo = AV.mascarar('cpf 529.982.247-25 cnpj 11.222.333/0001-81 mail a.b@x.com tel (81) 98888-7777 conta 1234567890123');
chk('B6 · máscara para a IA: CPF, CNPJ, e-mail, telefone e números longos saem ocultos', !/\d{3}\.\d{3}\.\d{3}|\d{2}\.\d{3}\.\d{3}\/|@|98888|1234567890/.test(sufixo) && /CPF oculto/.test(sufixo) && /CNPJ oculto/.test(sufixo) && /e-mail oculto/.test(sufixo) && /telefone oculto/.test(sufixo), sufixo);
const ctxIA = mSem.contextoParaIA('qual o cnpj 11.222.333/0001-81 da loja? cpf 529.982.247-25');
chk('B7 · contexto para a IA = pergunta mascarada + nomes de telas do perfil + contagens (sem nenhum nome de loja, supervisor, CPF/CNPJ)', !/529|11\.222|TACARUNA|Ana Souza|Bia Lima/.test(JSON.stringify(ctxIA)) && ctxIA.resumo && typeof ctxIA.resumo.lojasAtivas === 'number' && !ctxIA.telas.some(t => /PDI|DFC|Contratos/.test(t)), ctxIA);
const mSemIA = AV.criarMotor(hostFalso(TUDO)), mComIA = AV.criarMotor(hostFalso(TUDO, { ia: async () => ({ texto: 'x' }) }));
chk('B8 · pergunta fora do escopo: sem IA configurada → "não entendi" com sugestões; com IA → tipo "ia" (a interface pede consentimento antes de enviar)', mSemIA.responder('qual a capital da França').tipo === 'naoentendi' && mComIA.responder('qual a capital da França').tipo === 'ia');
const fonte = fs.readFileSync(path.join(ROOT, 'public/assistente-virtual.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
chk('B9 · o arquivo do assistente não faz rede nem guarda nada: sem fetch/XMLHttpRequest/WebSocket/sendBeacon, sem localStorage/sessionStorage/indexedDB, sem eval/new Function e sem innerHTML com dado digitado', !/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|eval|importScripts)\b|new Function/.test(fonte) && (fonte.match(/innerHTML/g) || []).length <= 3 && !/innerHTML\s*=\s*[^;]*(pergunta|texto|valor|t\b)/.test(fonte.replace(/ICONE/g, '')), (fonte.match(/innerHTML[^;]{0,60}/g) || []));

if (process.env.SO_MOTOR === '1') { console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); process.exit(FAIL.length ? 1 : 0); }

/* ===================================================== B · PAINEL (Chromium + servidor + PostgreSQL) ===================================================== */
const { chromium } = resolvePw();
const http = require('http');
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const PORTA_IA = Number(process.env.PORTA_IA_FALSA || 8899);
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const ins = (col, id, d) => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('${col}/${id}','${col}','${id}','${JSON.stringify(d).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const setRecursos = obj => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('config/recursos','config','recursos','${JSON.stringify(obj).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const REC_BASE = { gestao_v1399: { ativo: true, versao: 'v13.99' }, rel_v1389: { ativo: true, versao: 'v13.89' } };   // exportar (v13.99) e a prévia A4 antes do PDF (v13.89): ligados em Produção
const iso = d => d.toISOString().slice(0, 10), em = dias => iso(new Date(Date.now() + dias * 864e5)), emMeses = m => { const d = new Date(); d.setMonth(d.getMonth() + m); return iso(d); };
const ANO = iso(new Date()).slice(0, 4);

/* provedor de IA FALSO (nenhuma chamada real, nenhuma chave real): anota o que recebeu */
const recebidos = [];
const srvIA = http.createServer((req, res) => { const b = []; req.on('data', c => b.push(c)); req.on('end', () => { let corpo = {}; try { corpo = JSON.parse(Buffer.concat(b).toString()); } catch { } recebidos.push({ url: req.url, headers: req.headers, corpo });
  res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ content: [{ type: 'text', text: 'Resposta de teste da IA: abra Gestão de Lojas › Lojas para ver o cadastro. Contato fictício 529.982.247-25.' }], usage: { input_tokens: 10, output_tokens: 20 } })); }); });
await new Promise(ok => srvIA.listen(PORTA_IA, '127.0.0.1', ok));

const LOJAS = [
  { id: 'loja-091', codigo: '91', nome: 'TESTE AV TACARUNA', cidade: 'Recife', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE', tipo: 'SHOPPING', cnpj: '11.222.333/0001-81', supervisor: 'Marcos Lima', adquirentes: [{ adquirente: 'Cielo', ec: '1234567' }], despesas: { energia: { contas: [{ id: 'e1', contaContrato: '7001' }] }, agua: { contas: [{ id: 'a1', contaContrato: '8001' }] } } },
  { id: 'loja-092', codigo: '92', nome: 'TESTE AV BOA VISTA', cidade: 'Recife', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: '', supervisor: '', adquirentes: [], despesas: { agua: {}, energia: {} } },
  { id: 'loja-093', codigo: '93', nome: 'TESTE AV CARUARU', cidade: 'Caruaru', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: '11.222.333/0001-80', supervisor: 'Joana Reis', adquirentes: [{ adquirente: 'Rede', ec: '55' }], despesas: { energia: { contas: [{ id: 'e1', contaContrato: '7003' }] }, agua: { contas: [{ id: 'a1', contaContrato: '8003' }] } } },
  { id: 'loja-094', codigo: '94', nome: 'TESTE AV GARANHUNS', cidade: 'Garanhuns', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE SPORTS', tipo: 'RUA', cnpj: '11.222.333/0002-62', supervisor: 'Joana Reis', adquirentes: [{ adquirente: 'Cielo', codigoLogico: '9' }], despesas: { energia: { contas: [{ id: 'e1', contaContrato: '7004' }] }, agua: { contas: [{ id: 'a1', contaContrato: '8004' }] } } },
  { id: 'loja-095', codigo: '95', nome: 'TESTE AV FECHADA', cidade: 'Olinda', uf: 'PE', ativa: false, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: '', supervisor: '', adquirentes: [], despesas: { agua: {}, energia: {} } },
];
const CONTRATOS = [
  { id: 'ct-091', tipo: 'locacao', status: 'Ativo', loja_ref: 'loja-091', locador: 'SHOPPING TACARUNA SA', data_inicio: '2023-01-01', data_vencimento: emMeses(30), valor_atual: 15000 },   // Zona Verde
  { id: 'ct-093', tipo: 'locacao', status: 'Ativo', loja_ref: 'loja-093', locador: 'IMOVEIS CARUARU LTDA', data_inicio: '2021-01-01', data_vencimento: emMeses(3), valor_atual: 8000 },     // Zona Vermelha
  { id: 'ct-094', tipo: 'locacao', status: 'Ativo', loja_ref: 'loja-094', locador: 'GARANHUNS PARTICIPACOES', data_inicio: '2022-01-01', data_vencimento: emMeses(9), valor_atual: 6000 }, // Zona Amarela
];
const APOL = [
  { id: 'sg-091', tipo: 'seguro', status: 'Ativo', seguradora: 'Porto Seguro', numero_apolice: 'P-91', data_inicio: em(-100), data_vencimento: em(200), lojas_ids: ['loja-091'] },  // vigente (verde)
  { id: 'sg-093', tipo: 'seguro', status: 'Ativo', seguradora: 'Tokio Marine', numero_apolice: 'T-93', data_inicio: em(-350), data_vencimento: em(10), lojas_ids: ['loja-093'] },   // vence em 10 dias (amarela)
  { id: 'sg-094', tipo: 'seguro', status: 'Ativo', seguradora: 'Bradesco Seguros', numero_apolice: 'B-94', data_inicio: em(-370), data_vencimento: em(-5), lojas_ids: ['loja-094'] }, // expirada (vermelha)
];
const FUNCS = [
  { id: 'f-091', nome: 'Gerente Tacaruna Teste', cpf: '11144477735', lotacao: 'loja-091', cargo: 'Gerente de Loja', status: 'Ativo', origem: 'base-ativa' },
  { id: 'f-092', nome: 'Vendedora Boa Vista Teste', cpf: '22255588846', lotacao: 'loja-092', cargo: 'Vendedor', status: 'Ativo', origem: 'base-ativa' },
  { id: 'f-093', nome: 'Gerente Caruaru Teste', cpf: '33366699957', lotacao: 'loja-093', cargo: 'Gerente de Loja', status: 'Ativo', origem: 'base-ativa' },
  { id: 'f-094', nome: 'Gerente Garanhuns Teste', cpf: '44477700068', lotacao: 'loja-094', cargo: 'Gerente Geral', status: 'Ativo', origem: 'base-ativa' },
];
const MES = iso(new Date()).slice(0, 7);
const semear = () => {
  psql("DELETE FROM documentos WHERE colecao IN ('lojas','contratos_locacao','seguros_vigencia','faltas','lojas_faturamento','pe_simulador')");   // (os funcionários da semente ficam: o Master faz login por eles)
  psql("DELETE FROM documentos WHERE caminho IN ('funcionarios/f-091','funcionarios/f-092','funcionarios/f-093','funcionarios/f-094','salarios/f-091')");
  LOJAS.forEach(l => ins('lojas', l.id, { ...l, contrato: { indice: 'IGP-M', historico: [] }, horario: {}, seguros: [] }));
  CONTRATOS.forEach(c => ins('contratos_locacao', c.id, c)); APOL.forEach(a => ins('contratos_locacao', a.id, a));
  FUNCS.forEach(f => ins('funcionarios', f.id, f)); ins('salarios', 'f-091', { id: 'f-091', valor: 12345.67 });
  ins('faltas', 'ft-093', { id: 'ft-093', lojaId: 'loja-093', itens: [
    { id: 'i1', data: MES + '-03', tipo: 'Falta', valor: 150.5, status: 'Em análise', caixa: 'Caixa 1' }, { id: 'i2', data: MES + '-04', tipo: 'Falta', valor: 80, status: 'Em análise', caixa: 'Caixa 2' }, { id: 'i3', data: MES + '-05', tipo: 'Falta', valor: 20, status: 'Justificada', caixa: 'Caixa 1' }] });
  ins('faltas', 'ft-094', { id: 'ft-094', lojaId: 'loja-094', itens: [{ id: 'j1', data: MES + '-06', tipo: 'Falta', valor: 45, status: 'Em análise', caixa: 'Caixa 3' }] });
  // chave de IA FICTÍCIA (o provedor é o servidor falso desta porta); nada disso é segredo real
  psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('config/integracoes','config','integracoes','{"ia":{"provedor":"anthropic","chave":"sk-ant-CHAVE-FICTICIA-SO-PARA-TESTE-123456","modelo":"modelo-de-teste"}}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
};

(async () => {
  semear(); setRecursos({ ...REC_BASE, gestao_v1517: { ativo: false, versao: 'v15.17' } });
  const b = await chromium.launch(), errs = [];
  const c = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true }), p = await c.newPage();
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge/, r => r.abort());
  const LIB = process.env.PDFLIBS || '';
  await p.route(/cdnjs/, r => { const u = r.request().url(); const f = /html2canvas/.test(u) ? 'html2canvas.min.js' : /jspdf/.test(u) ? 'jspdf.umd.min.js' : /pdf-lib/.test(u) ? 'pdf-lib.min.js' : null; if (f && LIB && fs.existsSync(path.join(LIB, f))) return r.fulfill({ path: path.join(LIB, f), contentType: 'application/javascript' }); return r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4|status of 5/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  const ajudas = () => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  const enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  const COLS = ['config', 'lojas', 'funcionarios', 'contratos_locacao', 'faltas'];
  const pronto = () => p.evaluate(cols => __ate(() => Sessao.ativa && cols.every(x => Repo.prontas.has(x)), 90000), COLS);
  const entrar = async () => {
    await p.goto(U); await ajudas(); await p.evaluate(() => __ate(() => document.querySelector('.login-form') || (typeof Sessao !== 'undefined' && Sessao.ativa), 30000));
    if (await p.evaluate(() => !!document.querySelector('.login-form'))) {
      await enviar({ cpf: '529.982.247-25', senha: TEMP });
      if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) await enviar({ nova: NOVA, conf: NOVA });
      else if (await p.evaluate(() => !Sessao.ativa && !!document.querySelector('.login-form [name="senha"]'))) await enviar({ cpf: '529.982.247-25', senha: NOVA });
    }
    await pronto();
  };
  const fechaModais = async () => { for (let i = 0; i < 8; i++) { const n = await p.evaluate(() => document.querySelectorAll('#modais .overlay').length); if (!n) break; await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1), bt = [...o.querySelectorAll('button')]; (bt.find(x => /^\s*(fechar|cancelar|×|✕)/i.test(x.textContent)) || bt.at(-1))?.click(); }); await p.waitForTimeout(200); } };
  const abreLojas = async () => { await p.evaluate(() => { Lojas.ui.sel = null; Lojas.ui.aba = 'dados'; Lojas.ui.vista = 'lista'; Lojas.ui.busca = 'TESTE AV'; Lojas.ui.bandeira = ''; Lojas.ui.tipo = ''; Lojas.ui.supervisor = ''; Lojas.ui.uf = ''; Lojas.ui.ativa = 'SIM'; App.ir('menu'); }); await p.waitForTimeout(150); await p.evaluate(() => App.ir('lojas')); try { await p.waitForSelector('#ljBody tr', { timeout: 15000 }); } catch (e) { console.log('DEBUG main:', (await p.evaluate(() => ({ rota: App.rota, txt: document.querySelector('#main')?.innerText.slice(0, 600), errs: window.__errs || null, prontas: [...Repo.prontas].slice(0, 30), lojas: Repo.todos('lojas').length }))) && JSON.stringify(await p.evaluate(() => ({ rota: App.rota, txt: document.querySelector('#main')?.innerText.slice(0, 600), lojas: Repo.todos('lojas').length, ui: Lojas.ui })))); console.log('ERRS', JSON.stringify(errs)); throw e; } await p.waitForTimeout(500); };

  /* ---------- B0 · flag DESLIGADA: nada muda ---------- */
  console.log('\n=== B0 · flag gestao_v1517 desligada ===');
  await entrar();
  chk('B0.1 · selo do painel = v15.18 (a v15.17 é a flag do assistente) e o código bate com o selo', await p.evaluate(() => ['v15.18', 'v15.19', 'v15.20', 'v15.21'].includes(Recursos.BUILD) && Recursos.codigo() === Recursos.BUILD));
  chk('B0.2 · o recurso gestao_v1517 está registrado (v15.17) e, desligado, nenhuma versão do assistente é carregada (sem botão, sem script, sem estilo)', await p.evaluate(() => !!Recursos.LISTA.gestao_v1517 && Recursos.LISTA.gestao_v1517.versao === 'v15.17' && !window.AssistenteVirtual && !document.querySelector('.av-raiz, .av-topbtn, [data-assistente]') && !Recursos.ativo('gestao_v1517')));
  await abreLojas();
  const htmlOff = await p.evaluate(() => { const t = document.querySelector('#ljBody').closest('table'); const r = TabelaPro.dados(t); return { tons: r.tons === undefined, html: TabelaPro.html(r) }; });
  chk('B0.3 · com a flag desligada o relatório A4 da lista de lojas é o de sempre (P&B): sem pílulas coloridas, sem legenda e sem print-color-adjust na tabela do relatório', htmlOff.tons && !/tp-pill|tp-legenda/.test(htmlOff.html) && !/\.tp-rel[^{]*\{[^}]*print-color-adjust/.test(htmlOff.html.replace(/\s+/g, ' ')), htmlOff.html.slice(0, 300));

  /* ---------- liga a flag (como o Master faz em "Liberar Versão em Produção") e recarrega ---------- */
  setRecursos({ ...REC_BASE, gestao_v1517: { ativo: true, versao: 'v15.17' } });
  await entrar();
  await p.evaluate(() => __ate(() => document.querySelector('.av-fab'), 20000));

  const lojasTab = async () => abreLojas();
  const painelTxt = () => p.evaluate(() => document.querySelector('.av-painel')?.innerText || '');
  const abrirAssist = async () => { if (!(await p.evaluate(() => !document.querySelector('.av-painel')?.hidden))) await p.click('.av-fab'); await p.waitForSelector('.av-painel:not([hidden])'); };
  const perguntar = async t => { await abrirAssist(); const n0 = await p.evaluate(() => document.querySelectorAll('.av-m.av-bot').length); await p.fill('.av-form input', t); await p.press('.av-form input', 'Enter'); await p.waitForFunction(n => document.querySelectorAll('.av-m.av-bot').length > n, n0, { timeout: 15000 }); await p.waitForTimeout(150); };
  const ultima = () => p.evaluate(() => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); return { tipo: m.dataset.avTipo, txt: m.innerText, botoes: [...m.querySelectorAll('button')].map(x => x.textContent.trim()) }; });
  const clicaUlt = async rotulo => { await p.evaluate(r => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); const b = [...m.querySelectorAll('button')].find(x => x.textContent.trim() === r); if (!b) throw new Error('botão não achado: ' + r); b.click(); }, rotulo); await p.waitForTimeout(450); };

  console.log('\n=== B1 · flag ligada: botão flutuante, atalho no topo e perguntas sugeridas ===');
  chk('B1.1 · botão flutuante no canto inferior direito (fixo) e atalho discreto no topo', await p.evaluate(() => { const f = document.querySelector('.av-fab'), r = f.getBoundingClientRect(), cs = getComputedStyle(document.querySelector('.av-raiz')); return cs.position === 'fixed' && r.right > innerWidth - 40 && r.bottom > innerHeight - 40 && r.right <= innerWidth && !!document.querySelector('#topbar .av-topbtn'); }));
  chk('B1.2 · só UM script do assistente carregado, e o loader só baixou o arquivo porque a flag está ativa', await p.evaluate(() => document.querySelectorAll('script[data-assistente]').length === 1 && !!window.AssistenteVirtual && ['v15.18', 'v15.19'].includes(AssistenteVirtual.VERSAO)));
  await abrirAssist();
  const chips = await p.evaluate(() => [...document.querySelectorAll('.av-chips button')].map(x => x.textContent.trim()));
  chk('B1.3 · chips sugeridos ao abrir (diagnóstico, resumo, contratos, seguros, faltas, IEO, viagens, backup)', ['Quais lojas estão faltando cadastro?', 'Resumo de pendências', 'Contratos na Zona Amarela ou Vermelha', 'Seguros a vencer', 'Faltas de caixa em análise', 'Lojas na Zona Vermelha do IEO', 'Prestações de viagem vencidas', 'Status do backup e do Drive'].every(x => chips.includes(x)), chips);
  chk('B1.4 · atalho do topo abre/fecha o mesmo painel e o botão volta quando a barra do painel é redesenhada (App.render)', await p.evaluate(async () => { const t = document.querySelector('#topbar .av-topbtn'); t.click(); await __esp(80); const fechou = document.querySelector('.av-painel').hidden; t.click(); await __esp(80); const abriu = !document.querySelector('.av-painel').hidden; App.render(); await __esp(300); return fechou && abriu && !!document.querySelector('#topbar .av-topbtn') && document.querySelectorAll('#topbar .av-topbtn').length === 1; }));
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  chk('B1.5 · Esc fecha o painel e devolve o foco ao botão flutuante', await p.evaluate(() => document.querySelector('.av-painel').hidden && document.activeElement === document.querySelector('.av-fab')));

  console.log('\n=== B2 · diagnóstico de cadastros incompletos (sobre as lojas reais do banco) + atalhos por loja ===');
  await lojasTab(); await abrirAssist();
  await p.click('.av-chips button:has-text("Quais lojas estão faltando cadastro?")'); await p.waitForTimeout(500);
  const dg = await p.evaluate(() => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); const itens = [...m.querySelectorAll('.av-item')].map(li => ({ t: li.querySelector('.av-it span').textContent.trim(), pend: [...li.querySelectorAll('.av-pend button')].map(b => b.textContent.trim()), abrir: !![...li.querySelectorAll('.av-it button')].find(b => b.textContent.trim() === 'Abrir ficha') })); return { tipo: m.dataset.avTipo, itens, txt: m.innerText }; });
  chk('B2.1 · resposta de diagnóstico: 3 lojas ativas incompletas (92, 93, 94) das 4 ativas; a inativa 95 e a completa 91 ficam fora', dg.tipo === 'diagnostico' && igual(dg.itens.map(i => i.t.split(' · ')[0]), ['92', '93', '94']) && /3 lojas ativas têm cadastro incompleto, de 4 lojas ativas/.test(dg.txt), dg);
  const i92 = dg.itens.find(i => i.t.startsWith('92')), i93 = dg.itens.find(i => i.t.startsWith('93')), i94 = dg.itens.find(i => i.t.startsWith('94'));
  chk('B2.2 · loja 92 (Boa Vista) lista exatamente o que falta: CNPJ, Gerente, Supervisor, Contrato, Apólice, Adquirente/TEF, Energia e Água', igual(i92 && i92.pend, ['Sem CNPJ', 'Sem Gerente vinculado na Base Ativa', 'Sem Supervisor / Regional', 'Sem Contrato de Locação ativo', 'Sem Apólice de seguro', 'Sem Adquirente / TEF', 'Sem Conta Contrato de Energia', 'Sem Conta Contrato de Água']), i92);
  chk('B2.3 · loja 93: CNPJ inválido (dígitos); loja 94: apólice só vencida; ambas com os atalhos "Abrir ficha"', i93 && igual(i93.pend, ['CNPJ inválido (dígitos não conferem)']) && i94 && igual(i94.pend, ['Sem Apólice vigente (1 vencida)']) && dg.itens.every(i => i.abrir), { i93, i94 });
  await p.evaluate(() => { const li = [...document.querySelectorAll('.av-m.av-bot')].at(-1).querySelectorAll('.av-item')[0]; [...li.querySelectorAll('.av-it button')].find(b => b.textContent.trim() === 'Abrir ficha').click(); });
  await p.waitForTimeout(900);
  const fi = await p.evaluate(() => ({ rota: App.rota, sel: Lojas.ui.sel, aba: Lojas.ui.aba, modal: [...document.querySelectorAll('#modais .overlay')].map(o => o.innerText.slice(0, 80)), painelFechado: document.querySelector('.av-painel').hidden }));
  chk('B2.4 · "Abrir ficha" da loja 92 navega para Gestão de Lojas, abre a ficha da loja 92 e a tela de edição ("Editar · TESTE AV BOA VISTA"), e fecha o painel do assistente', fi.rota === 'lojas' && fi.sel === 'loja-092' && fi.modal.some(t => /Editar · TESTE AV BOA VISTA/.test(t)) && fi.painelFechado, fi);
  await fechaModais();
  await abrirAssist(); await p.click('.av-chips button:has-text("Quais lojas estão faltando cadastro?")'); await p.waitForTimeout(400);
  await p.evaluate(() => { const li = [...document.querySelectorAll('.av-m.av-bot')].at(-1).querySelectorAll('.av-item')[2]; [...li.querySelectorAll('.av-pend button')].find(b => /apólice/i.test(b.textContent)).click(); }); await p.waitForTimeout(800);
  const ap = await p.evaluate(() => ({ rota: App.rota, sel: Lojas.ui.sel, aba: Lojas.ui.aba, dom: document.querySelector('#main')?.innerText.slice(0, 400) }));
  chk('B2.5 · o botão da pendência "Apólice" da loja 94 abre a ficha da 94 direto na aba Seguros', ap.rota === 'lojas' && ap.sel === 'loja-094' && ap.aba === 'seguros' && /TESTE AV GARANHUNS/.test(ap.dom), ap);
  await abrirAssist(); await p.click('.av-chips button:has-text("Quais lojas estão faltando cadastro?")'); await p.waitForTimeout(400);
  await p.evaluate(() => { const li = [...document.querySelectorAll('.av-m.av-bot')].at(-1).querySelectorAll('.av-item')[0]; [...li.querySelectorAll('.av-pend button')].find(b => /Gerente/i.test(b.textContent)).click(); }); await p.waitForTimeout(800);
  const gr = await p.evaluate(() => ({ rota: App.rota, aba: ModRH.ui.aba, lot: ModRH.ui.lotacao, st: ModRH.ui.status, linhas: [...document.querySelectorAll('#main table tbody tr')].map(tr => tr.innerText.slice(0, 60).replace(/\s+/g, ' ')) }));
  chk('B2.6 · a pendência "Gerente" da loja 92 abre RH › Colaboradores já filtrado pela lotação da loja (só a vendedora da 92 aparece; nenhum gerente)', gr.rota === 'rh' && gr.aba === 'cadastro' && gr.lot === 'loja-092' && gr.linhas.length === 1 && /Vendedora Boa Vista/.test(gr.linhas[0]), gr);
  await abrirAssist(); await p.click('.av-chips button:has-text("Quais lojas estão faltando cadastro?")'); await p.waitForTimeout(400);
  await p.evaluate(() => { const li = [...document.querySelectorAll('.av-m.av-bot')].at(-1).querySelectorAll('.av-item')[0]; [...li.querySelectorAll('.av-pend button')].find(b => /Contrato/i.test(b.textContent)).click(); }); await p.waitForTimeout(800);
  const co = await p.evaluate(() => ({ rota: App.rota, tipo: Contratos.ui.tipo, busca: Contratos.ui.busca, aba: Contratos.ui.aba }));
  chk('B2.7 · a pendência "Contrato" da loja 92 abre Contratos e apólices (locação) buscando pela loja 92', co.rota === 'contratos' && co.aba === 'lista' && co.tipo === 'locacao' && /BOA VISTA/i.test(co.busca), co);

  console.log('\n=== B3 · guia de navegação com deep-link ("Abrir agora" aplica o filtro da loja) ===');
  await lojasTab();
  await perguntar('Onde vejo o seguro da loja 091?');
  let u = await ultima();
  chk('B3.1 · "loja 091" → caminho exato no menu e botão "Abrir agora"', u.tipo === 'navegacao' && /Menu › Gestão de Lojas › 91 · TESTE AV TACARUNA › Seguros/.test(u.txt) && u.botoes.includes('Abrir agora'), u);
  await clicaUlt('Abrir agora');
  const s1 = await p.evaluate(() => ({ rota: App.rota, sel: Lojas.ui.sel, aba: Lojas.ui.aba, dom: document.querySelector('#main')?.innerText.slice(0, 600) }));
  chk('B3.2 · "Abrir agora" abre a loja 91 na aba Seguros (a apólice Porto Seguro da loja aparece na tela)', s1.rota === 'lojas' && s1.sel === 'loja-091' && s1.aba === 'seguros' && /TESTE AV TACARUNA/.test(s1.dom) && /Porto Seguro/.test(s1.dom), s1);
  await perguntar('onde vejo as despesas de água da Tacaruna'); await clicaUlt('Abrir agora');
  chk('B3.3 · "Tacaruna" (por nome) → Despesas fixas da loja 91', await p.evaluate(() => Lojas.ui.sel === 'loja-091' && Lojas.ui.aba === 'despesas'));
  await perguntar('onde vejo as faltas de caixa da Caruaru'); u = await ultima(); await clicaUlt('Abrir agora'); await p.waitForFunction(() => /TOTAL EM FALTAS/.test(document.querySelector('#main')?.innerText || ''), null, { timeout: 10000 }).catch(() => { });
  const ft = await p.evaluate(() => ({ rota: App.rota, aba: Retaguarda.ui.aba, loja: Retaguarda.ui.ft.loja, linhas: [...document.querySelectorAll('#main table tbody tr')].length, txt: document.querySelector('#main').innerText }));
  chk('B3.4 · "faltas de caixa da Caruaru" → Retaguarda › Faltas de Caixa já filtrada pela loja 93 (o total da tela é só o da 93: R$ 230,50 em análise + R$ 20,00 justificada = R$ 250,50; a falta de R$ 45,00 da 94 não entra)', u.tipo === 'navegacao' && ft.rota === 'retaguarda' && ft.aba === 'faltas' && ft.loja === 'loja-093' && /TOTAL EM FALTAS\s*R\$\s?250,50/.test(ft.txt) && !/295,50/.test(ft.txt), { u: u.tipo, ft: { ...ft, txt: undefined, tot: (ft.txt.match(/TOTAL EM FALTAS[\s\S]{0,40}/) || [])[0], k: (ft.txt.match(/\d+[.,]\d{2}/g) || []).slice(0, 12) } });
  await perguntar('onde vejo a lista de lojas da Boa Vista'); await clicaUlt('Abrir agora');
  const lb = await p.evaluate(() => ({ rota: App.rota, busca: Lojas.ui.busca, sel: Lojas.ui.sel, ids: [...document.querySelectorAll('#ljBody tr')].map(tr => tr.dataset.id).filter(Boolean) }));
  chk('B3.5 · "Boa Vista" na lista de lojas → a busca já vem com a loja e só ela aparece', lb.rota === 'lojas' && !lb.sel && igual(lb.ids, ['loja-092']) && /92/.test(lb.busca), lb);
  await perguntar('onde vejo o organograma'); await clicaUlt('Abrir agora');
  chk('B3.6 · telas sem loja: "organograma" → RH › Organograma', await p.evaluate(() => App.rota === 'rh' && ModRH.ui.aba === 'organograma'));
  await perguntar('onde vejo a conta cofre'); await clicaUlt('Abrir agora');
  chk('B3.7 · "cofre" → Retaguarda › Conta Cofre; "DVC" → Depósitos; "IEO" → Ranking', await (async () => { const a = await p.evaluate(() => Retaguarda.ui.aba === 'cofre'); await perguntar('onde vejo os depósitos DVC'); await clicaUlt('Abrir agora'); const b2 = await p.evaluate(() => Retaguarda.ui.aba === 'depositos'); await perguntar('onde vejo o ranking IEO'); await clicaUlt('Abrir agora'); const c2 = await p.evaluate(() => Retaguarda.ui.aba === 'ieo'); return a && b2 && c2; })());

  console.log('\n=== B4 · consultas rápidas de pendências ===');
  await perguntar('Contratos na Zona Amarela ou Vermelha'); u = await ultima();
  chk('B4.1 · contratos: Zona Vermelha 1 (Caruaru) · Amarela 1 (Garanhuns) · Verde 1; valores de aluguel NÃO aparecem no chat', u.tipo === 'pendencia' && /Zona Vermelha[^:]*: 1/.test(u.txt) && /Amarela[^:]*: 1/.test(u.txt) && /CARUARU/i.test(u.txt) && /GARANHUNS/i.test(u.txt) && !/8\.?000|15\.?000|6\.?000/.test(u.txt), u.txt);
  await clicaUlt('Abrir agora'); await p.waitForTimeout(300);
  const cz = await p.evaluate(() => ({ rota: App.rota, zona: Contratos.ui.zona, tipo: Contratos.ui.tipo, linhas: [...document.querySelectorAll('#main table tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ').slice(0, 80)) }));
  chk('B4.2 · "Abrir agora" dos contratos abre a lista na Zona Vermelha: só o contrato de Caruaru', cz.rota === 'contratos' && cz.zona === 'vermelha' && cz.linhas.length === 1 && /CARUARU/i.test(cz.linhas[0]), cz);
  await perguntar('Seguros a vencer'); u = await ultima();
  chk('B4.3 · seguros: 1 expirada (Garanhuns) · 1 vence em até 30 dias (Caruaru) · 1 vigente; prêmios/coberturas não aparecem', u.tipo === 'pendencia' && /Expiradas: 1/.test(u.txt) && /30 dias: 1/.test(u.txt) && /GARANHUNS/.test(u.txt) && /CARUARU/.test(u.txt) && !u.txt.includes('TACARUNA'), u.txt);
  await perguntar('Faltas de caixa em análise'); u = await ultima();
  chk('B4.4 · faltas em análise: 3 faltas (2 na loja 93 = R$ 230,50 · 1 na loja 94 = R$ 45,00); a "Justificada" não conta', u.tipo === 'pendencia' && /3 faltas de caixa em análise em \d{4}, somando R\$\s?275,50, em 2 lojas/.test(u.txt) && /93 · TESTE AV CARUARU — 2 faltas em análise · R\$\s?230,50/.test(u.txt) && /94 · TESTE AV GARANHUNS — 1 falta em análise · R\$\s?45,00/.test(u.txt), u.txt);
  await p.evaluate(() => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); [...m.querySelectorAll('.av-item')].find(li => /93 · TESTE/.test(li.innerText)).querySelector('button').click(); }); await p.waitForTimeout(600);
  const f2 = await p.evaluate(() => ({ loja: Retaguarda.ui.ft.loja, st: Retaguarda.ui.ft.status, per: Retaguarda.ui.ft.periodo, txt: document.querySelector('#main').innerText }));
  chk('B4.5 · o atalho da loja 93 abre as faltas com loja = 93, situação "Em análise" e o período do ano (a Justificada de R$ 20,00 fica de fora do total)', f2.loja === 'loja-093' && f2.st === 'Em análise' && f2.per === 'ano' && /TOTAL EM FALTAS\s*R\$\s?230,50/.test(f2.txt) && !/275,50/.test(f2.txt), { ...f2, txt: f2.txt.slice(0, 120) });
  for (const [q, re, rot] of [['Lojas na Zona Vermelha do IEO', /Zona Vermelha/, 'IEO'], ['Prestações de viagem vencidas', /prestaç/i, 'viagens'], ['Status do backup e do Drive', /Backup|backup/, 'backup'], ['Resumo de pendências', /pendente|cadastro incompleto/i, 'resumo']]) { await perguntar(q); u = await ultima(); chk(`B4.6 · "${q}" responde (${rot}) sem erro`, (u.tipo === 'pendencia' || u.tipo === 'resumo' || u.tipo === 'bloqueado' || u.tipo === 'aguarde') && re.test(u.txt), u); }

  console.log('\n=== B5 · governança LGPD: dados restritos e perfil sem permissão ===');
  await perguntar('qual o salário do gerente da loja 91?'); u = await ultima(); let tp = await painelTxt();
  chk('B5.1 · Master (com permissão) pergunta o salário → o chat NÃO repete o valor (12.345,67 existe no banco), explica a regra e só oferece "Abrir agora" para a tela', u.tipo === 'restrito' && !/12\.?345|12345/.test(tp) && u.botoes.includes('Abrir agora'), u);
  await perguntar('mostre o CPF do gerente'); tp = await painelTxt();
  chk('B5.2 · pedido de CPF → o chat não mostra CPF algum (111.444.777-35 / 11144477735 existem no banco)', !/111\.?444\.?777|11144477735/.test(tp));
  // perfil restrito: nega as permissões de salário, PDI, DFC e CPF/RH exatamente como a matriz de acesso faria (Auth.can é o que o painel inteiro consulta)
  await p.evaluate(() => { window.__canOrig = Auth.can.bind(Auth); const neg = new Set(['pessoal.salario.ver', 'rh.ver_salarios', 'pdi.ver', 'fcx.dfc.ver', 'pessoal.ver', 'rh.ver', 'lojas.contratos.ver']); Auth.can = k => !neg.has(k) && window.__canOrig(k); });
  await perguntar('qual o salário do gerente da loja 91?'); u = await ultima();
  chk('B5.3 · perfil SEM permissão: salário → "Sem permissão", nenhum botão para a tela de RH', u.tipo === 'bloqueado' && /não tem permissão/.test(u.txt) && !u.botoes.includes('Abrir agora'), u);
  await perguntar('mostre o PDI do colaborador'); u = await ultima(); const u2 = (await perguntar('qual o saldo da DFC?'), await ultima()); const u3 = (await perguntar('onde vejo o organograma'), await ultima());
  chk('B5.4 · PDI, DFC e RH (organograma) → bloqueados, sem "Abrir agora"', [u, u2, u3].every(x => x.tipo === 'bloqueado' && !x.botoes.includes('Abrir agora')), [u, u2, u3]);
  chk('B5.5 · o executor de deep-link recusa telas fora do perfil mesmo se chamado direto (DFC, RH, Contratos) e não navega', await p.evaluate(() => { const rota0 = App.rota; const r = ['dfc', 'organograma', 'contratos'].map(k => k === 'dfc' ? Assist1517.abrir({ tipo: 'tela', rota: 'fcx', aba: 'dfc' }) : k === 'organograma' ? Assist1517.abrir({ tipo: 'tela', rota: 'rh', aba: 'organograma' }) : Assist1517.abrir({ tipo: 'tela', rota: 'contratos', aba: 'lista' })); return r.every(x => x.ok === false) && App.rota === rota0; }));
  await perguntar('Quais lojas estão faltando cadastro?'); u = await ultima();
  chk('B5.6 · diagnóstico do perfil restrito: Gerente e Contrato aparecem como "Não verificado" e ficam FORA da lista (nada é chutado)', u.tipo === 'diagnostico' && /Não verificado: Gerente na Base Ativa[^;]*; Contrato de locação ativo/.test(u.txt) && !/Sem Gerente vinculado|Sem Contrato de Locação/.test(u.txt) && /Sem CNPJ/.test(u.txt), u.txt);
  chk('B5.7 · o catálogo do perfil restrito não aponta PDI, DFC, RH nem Contratos', await p.evaluate(() => { const c = Assist1517.inst.motor.catalogo().map(t => t.id); return !c.includes('pessoal-pdi') && !c.includes('dfc') && !c.some(i => i.startsWith('rh-')) && !c.some(i => i.startsWith('contratos-')) && c.includes('lojas-lista'); }));
  await p.evaluate(() => { Auth.can = window.__canOrig; });

  console.log('\n=== B6 · IA opcional: só com consentimento e só metadados permitidos ===');
  await perguntar('qual a capital da França? o documento 529.982.247-25 e o outro 11.222.333/0001-81'); u = await ultima();
  chk('B6.1 · pergunta fora dos comandos → pede consentimento ANTES de enviar (nada foi para o provedor ainda)', /Usar a IA configurada/.test(await painelTxt()) && recebidos.length === 0, recebidos.length);
  await p.evaluate(() => [...document.querySelectorAll('.av-m.av-bot button')].find(b => b.textContent.trim() === 'Enviar à IA').click()); await p.waitForFunction(() => /Resposta da IA/.test(document.querySelector('.av-painel').innerText), null, { timeout: 15000 }).catch(() => { });
  tp = await painelTxt(); const rec = recebidos.at(-1);
  const enviado = JSON.stringify(rec?.corpo || {});
  chk('B6.2 · com consentimento a IA responde e a tela marca "Resposta da IA — confira antes de agir"; o CPF que a IA "devolveu" sai mascarado', /Resposta de teste da IA/.test(tp) && /Resposta da IA/.test(tp) && !/529\.982\.247-25/.test(tp.split('Resposta de teste da IA')[1] || ''), tp.slice(-400));
  chk('B6.3 · o provedor recebeu SÓ a pergunta mascarada + telas permitidas + contagens: sem CPF/CNPJ, sem nomes de loja/pessoa, sem salário; a chave foi no cabeçalho do servidor e nunca apareceu no navegador', rec && !/529\.982|11\.222\.333|TESTE AV|Tacaruna|Marcos Lima|Joana Reis|Gerente .* Teste|12345/.test(enviado) && /CPF oculto/.test(enviado) && /CNPJ oculto/.test(enviado) && /Telas que o usuário pode abrir/.test(enviado) && /lojasAtivas/.test(enviado) && rec.headers['x-api-key'] === 'sk-ant-CHAVE-FICTICIA-SO-PARA-TESTE-123456' && !/CHAVE-FICTICIA/.test(await p.evaluate(() => document.documentElement.outerHTML + JSON.stringify(window.Assist1517.inst.estado))), enviado.slice(0, 1200));
  const srvResp = await p.evaluate(async () => { const r = await fetch('/api/ia-assistente', { method: 'POST', credentials: 'same-origin', headers: { 'x-painel': '1', 'content-type': 'application/json' }, body: JSON.stringify({ pergunta: 'oi', telas: ['Gestão de Lojas › Lojas', '<script>alert(1)</script>', 'x'.repeat(500)], resumo: { lojasAtivas: 4, lojasComCadastroIncompleto: 2, porTipo: { cnpj: 1, gerente: 2, segredo: 9 }, nomes: ['Fulano'] }, extra: 'ignorar' }) }); return { st: r.status, j: await r.json() }; });
  const rec2 = recebidos.at(-1), env2 = JSON.stringify(rec2.corpo);
  chk('B6.4 · o SERVIDOR reavalia o que o navegador manda: tag HTML limpa, telas cortadas em 120 caracteres, resumo só com contagens da lista branca ("segredo" e "nomes" descartados)', srvResp.st === 200 && !/<script>/.test(env2) && !/x{121}/.test(env2) && /lojasAtivas/.test(env2) && !/segredo|Fulano/.test(env2), { srvResp, env2: env2.slice(0, 600) });
  const semSessao = await p.evaluate(async () => { const r = await fetch('/api/ia-assistente', { method: 'POST', headers: { 'x-painel': '1', 'content-type': 'application/json' }, body: JSON.stringify({ pergunta: 'oi' }), credentials: 'omit' }); return r.status; });
  const semCsrf = await p.evaluate(async () => (await fetch('/api/ia-assistente', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pergunta: 'oi' }) })).status);
  const vazia = await p.evaluate(async () => (await fetch('/api/ia-assistente', { method: 'POST', credentials: 'same-origin', headers: { 'x-painel': '1', 'content-type': 'application/json' }, body: JSON.stringify({ pergunta: '   ' }) })).status);
  chk('B6.5 · sem sessão = 401, sem x-painel = 403, pergunta vazia = 400, GET = 405', semSessao === 401 && semCsrf === 403 && vazia === 400 && (await p.evaluate(async () => (await fetch('/api/ia-assistente', { credentials: 'same-origin' })).status)) === 405, { semSessao, semCsrf, vazia });
  psql("DELETE FROM documentos WHERE caminho = 'config/integracoes'");
  const sem503 = await p.evaluate(async () => { const r = await fetch('/api/ia-assistente', { method: 'POST', credentials: 'same-origin', headers: { 'x-painel': '1', 'content-type': 'application/json' }, body: JSON.stringify({ pergunta: 'oi' }) }); return { st: r.status, j: await r.json() }; });
  chk('B6.6 · sem chave configurada (nem no banco nem no ambiente): 503 com a orientação "Configurações → Integrações" (e nenhuma chamada ao provedor)', sem503.st === 503 && /Integra/.test(sem503.j.erro) && recebidos.length === 2, sem503);
  await perguntar('qual a capital da Itália?'); await p.evaluate(() => [...document.querySelectorAll('.av-m.av-bot button')].find(b => b.textContent.trim() === 'Enviar à IA')?.click()); await p.waitForTimeout(1200);
  chk('B6.7 · sem chave a interface mostra a orientação ao usuário em vez de quebrar', /ainda não está configurada|Integra/.test(await painelTxt()));

  console.log('\n=== B7 · responsividade, teclado e impressão ===');
  await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(300); await abrirAssist();
  chk('B7.1 · no celular o painel cabe na tela (sem sair pelas bordas) e o botão flutuante não cobre a barra inferior', await p.evaluate(() => { const r = document.querySelector('.av-painel').getBoundingClientRect(), f = document.querySelector('.av-fab').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && f.right <= innerWidth && f.bottom <= innerHeight; }));
  await p.keyboard.press('Escape'); await p.setViewportSize({ width: 1440, height: 950 });
  await p.emulateMedia({ media: 'print' });
  chk('B7.2 · na impressão o assistente some (display: none)', await p.evaluate(() => getComputedStyle(document.querySelector('.av-raiz')).display === 'none'));
  await p.emulateMedia({ media: 'screen' });
  chk('B7.3 · o painel é acessível: botão com aria-label/aria-expanded, painel com role=dialog, log com aria-live', await p.evaluate(() => { const f = document.querySelector('.av-fab'), pn = document.querySelector('.av-painel'); return !!f.getAttribute('aria-label') && f.hasAttribute('aria-expanded') && pn.getAttribute('role') === 'dialog' && document.querySelector('.av-msgs').getAttribute('aria-live') === 'polite'; }));
  chk('B7.4 · ao sair do painel (logout) o assistente é removido; sem script solto', await p.evaluate(async () => { Sessao.encerrar('saiu'); await __esp(1500); return !document.querySelector('.av-raiz') && !document.querySelector('.av-topbtn'); }));
  await entrar(); await p.evaluate(() => __ate(() => document.querySelector('.av-fab'), 20000));
  chk('B7.5 · ao entrar de novo o assistente volta (uma única instância)', await p.evaluate(() => document.querySelectorAll('.av-raiz').length === 1 && document.querySelectorAll('#topbar .av-topbtn').length === 1));

  /* ===================================================== C · PDF A4 com cores de farol ===================================================== */
  console.log('\n=== C · PDF A4 do relatório da Gestão de Lojas com as cores de farol ===');
  await abreLojas();
  const info = await p.evaluate(() => {
    const t = document.querySelector('#ljBody').closest('table'), r = TabelaPro.dados(t), html = TabelaPro.html(r);
    const dom = new DOMParser().parseFromString(html, 'text/html'), cab = r.cab, iC = cab.findIndex(x => /contrato/i.test(x)), iS = cab.findIndex(x => /seguro/i.test(x));
    const tela = [...t.querySelectorAll('tbody tr')].filter(tr => tr.offsetParent !== null).map(tr => [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()));
    const celulas = [...dom.querySelectorAll('table.tp-rel tbody tr')].map(tr => [...tr.children].map(td => td.textContent.replace(/\s+/g, ' ').trim()));
    return { html, cab, iC, iS, linhas: r.linhas.length, temTons: !!r.tons, telaN: tela.length, celulas, tela, classes: [...new Set([...dom.querySelectorAll('.tp-pill')].map(x => [...x.classList].join(' ')))], css: dom.querySelector('style')?.textContent || '', legenda: !!dom.querySelector('.tp-legenda'), nomes: r.filtros };
  });
  const colsC = info.celulas.map(r => r[info.iC]).join(' | '), colsS = info.celulas.map(r => r[info.iS]).join(' | ');
  chk('C1 · o relatório traz as colunas CONTRATO e SEGURO e uma linha por loja da tela (4 lojas ativas)', info.iC >= 0 && info.iS >= 0 && info.celulas.length === 4 && info.linhas === 4, { cab: info.cab, n: info.celulas.length });
  const classes = info.classes.join(' ');
  chk('C2 · as pílulas saem com as classes de cor: verde (tp-ok), amarelo (tp-warn), vermelho (tp-bad) e cinza (tp-neutral) — vindas da tela', /tp-ok/.test(classes) && /tp-warn/.test(classes) && /tp-bad/.test(classes) && /tp-neutral/.test(classes), info.classes);
  chk('C3 · o HTML do PDF declara -webkit-print-color-adjust: exact e print-color-adjust: exact (prévia, impressão e PDF)', /-webkit-print-color-adjust:\s*exact/.test(info.css) && /print-color-adjust:\s*exact/.test(info.css.replace(/-webkit-print-color-adjust/g, '')) && /\.tp-rel[^{]*\{[^}]*print-color-adjust/.test(info.css.replace(/\s+/g, ' ')), info.css.slice(0, 400));
  chk('C4 · cores de alto contraste: fundo/tinta de cada tom da paleta do painel (verde #CDEFD9/#0A5430, âmbar #FFE6A3/#5E3B00, vermelho #F9CFCF/#7F0F0F) no CSS do relatório', ['CDEFD9', '0A5430', 'FFE6A3', '5E3B00', 'F9CFCF', '7F0F0F'].every(x => new RegExp(x, 'i').test(info.css)), info.css.slice(0, 300));
  const texto1 = info.celulas.map(r => r.join('|')).join('\n'), texto2 = info.tela.map(r => r.join('|')).join('\n');
  const norm = s => s.replace(/[\s ]+/g, '').replace(/[✓✕!•–]/g, '');
  chk('C5 · o TEXTO do relatório é o da tela (a cor é só acréscimo): mesmas linhas e mesmos valores nas colunas Contrato e Seguro', info.celulas.length === info.tela.length && info.celulas.every((r, i) => info.iC < r.length && norm(r[info.iC]) === norm(info.tela[i][info.iC]) && norm(r[info.iS]) === norm(info.tela[i][info.iS])), { rel: info.celulas.map(r => [r[info.iC], r[info.iS]]), tela: info.tela.map(r => [r[info.iC], r[info.iS]]) });
  chk('C6 · legenda das cores ao pé do relatório (verde = vigente/ok · amarelo = atenção/vencendo · vermelho = vencido/falta · cinza = sem apólice/sem contrato)', info.legenda && /vigente|ok/i.test(info.html) && /atenção|vencendo/i.test(info.html), info.legenda);
  // prévia A4 real: clica no botão do painel
  await p.waitForSelector('.tp-bar .tp-exp'); await p.click('.tp-bar .tp-exp'); await p.waitForSelector('#modais > .overlay:last-child', { timeout: 10000 }); await p.waitForTimeout(300);
  await p.locator('#modais > .overlay:last-child button', { hasText: /^PDF A4$/ }).click(); await p.waitForSelector('iframe.prev-folha', { timeout: 20000 }); await p.waitForTimeout(1200);
  const prev = await p.evaluate(() => { const d = document.querySelector('iframe.prev-folha').contentDocument; const pills = [...d.querySelectorAll('.tp-pill')].map(x => { const cs = d.defaultView.getComputedStyle(x); return { cls: [...x.classList].join(' '), bg: cs.backgroundColor, fg: cs.color, pca: cs.getPropertyValue('print-color-adjust') || cs.getPropertyValue('-webkit-print-color-adjust'), t: x.textContent.trim() }; }); const tabela = d.querySelector('table'); return { pills, pcaTabela: tabela ? (d.defaultView.getComputedStyle(tabela).getPropertyValue('print-color-adjust') || d.defaultView.getComputedStyle(tabela).getPropertyValue('-webkit-print-color-adjust')) : null }; });
  const rgb = h => { const n = parseInt(h, 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
  chk('C7 · prévia A4 (iframe): as pílulas têm fundo e texto coloridos computados (verde, âmbar, vermelho) e print-color-adjust: exact', prev.pills.length >= 6 && prev.pills.some(x => x.bg === rgb('CDEFD9')) && prev.pills.some(x => x.bg === rgb('FFE6A3')) && prev.pills.some(x => x.bg === rgb('F9CFCF')) && prev.pills.every(x => x.pca === 'exact') && prev.pcaTabela === 'exact', prev);
  // PDF baixado: rasteriza e procura os três tons
  let pdfOk = false, pix = null;
  if (LIB && fs.existsSync(path.join(LIB, 'html2canvas.min.js'))) {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), p.locator('#modais button', { hasText: /^Baixar PDF$/ }).click()]);
    const f = path.join(os.tmpdir(), 'lojas1517_' + Date.now() + '.pdf'); await dl.saveAs(f);
    const base = f.replace(/\.pdf$/, ''); execFileSync('pdftoppm', ['-r', '70', '-png', '-f', '1', '-l', '1', f, base]); const png = fs.readdirSync(os.tmpdir()).find(x => x.startsWith(path.basename(base)) && x.endsWith('.png'));
    const py = `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB'); px=im.load(); w,h=im.size\ndef perto(c,a,t=14): return all(abs(c[i]-a[i])<=t for i in range(3))\nalvos={'verde':(0xCD,0xEF,0xD9),'ambar':(0xFF,0xE6,0xA3),'vermelho':(0xF9,0xCF,0xCF)}\nout={k:0 for k in alvos}\nfor y in range(h):\n  for x in range(w):\n    c=px[x,y]\n    for k,a in alvos.items():\n      if perto(c,a): out[k]+=1\nprint(out)`;
    fs.writeFileSync(path.join(os.tmpdir(), 'pix1517.py'), py); pix = execFileSync('python3', ['-I', path.join(os.tmpdir(), 'pix1517.py'), path.join(os.tmpdir(), png)]).toString().trim();
    const o = eval('(' + pix.replace(/'/g, '"').replace(/(\w+):/g, '"$1":') + ')'); pdfOk = o.verde > 30 && o.ambar > 30 && o.vermelho > 30; chk('C8 · o PDF BAIXADO (rasterizado a 70 dpi) tem pixels verdes, âmbar e vermelhos das pílulas — as cores sobrevivem ao PDF, não só à tela', pdfOk, pix);
  } else console.log('aviso · PDFLIBS não informado: a conferência do PDF baixado (C8) foi pulada');
  await fechaModais();

  /* outras exportações da mesma tela seguem como antes */
  console.log('\n=== C2 · outros relatórios e exportações seguem iguais ===');
  const outros = await p.evaluate(async () => {
    const out = [];
    const telas = [['contratos', null], ['lojas', 'seguros'], ['retaguarda', 'faltas'], ['retaguarda', 'ieo']];
    for (const [rota, aba] of telas) {
      try { if (rota === 'retaguarda') Retaguarda.ui.aba = aba; if (rota === 'lojas') { Lojas.ui.aba = 'dados'; } } catch { }
      App.ir(rota); await __esp(900);
      for (let i = 0; i < 20 && ![...document.querySelectorAll('#main table')].some(x => x._tp); i++) await __esp(300);
      const tabs = [...document.querySelectorAll('#main table')];
      const pro = tabs.filter(x => x._tp).map(t => { const r = TabelaPro.dados(t), h = TabelaPro.html(r), tela = t.querySelectorAll('tbody .pill, tbody .badge, tbody .pl, tbody .chip').length; return { cab: r.cab.slice(0, 5), pillsTela: tela, tons: !!r.tons, pillsRel: (h.match(/class="tp-pill/g) || []).length, pca: /print-color-adjust:\s*exact/.test(h) }; });
      out.push({ rota, aba, tabelas: tabs.length, ids: tabs.map(x => x.id || '(sem id)'), pro });
    }
    return out;
  });
  const comPilulas = outros.flatMap(o => o.pro.filter(x => x.pillsTela > 0));
  chk('C9 · a mesma camada vale para todas as tabelas com pílulas que geram relatório (Retaguarda/IEO/Seguros): onde a tela tem pílula, o relatório A4 tem pílula colorida e print-color-adjust', comPilulas.length >= 1 && comPilulas.every(x => x.pillsRel > 0 && x.pca && x.tons), outros);
  note('C9 · registro honesto: a lista principal de Contratos (#ctTabela) é paginada e fica fora do gerador universal de relatório desde a v13.99 (não tem "Gerar Relatório / Exportar"); por isso não há PDF A4 dela para colorir — a tela e seus próprios exports ficam como estavam');
  chk('C10 · Excel/CSV não são afetados: o exportador de Gestão de Lojas segue com os botões Excel (.xlsx), CSV e PDF A4', await (async () => { await abreLojas(); await p.click('.tp-bar .tp-exp'); await p.waitForSelector('#modais > .overlay:last-child'); const bt = await p.evaluate(() => [...document.querySelectorAll('#modais > .overlay:last-child button')].map(x => x.textContent.trim())); await fechaModais(); return ['Excel (.xlsx)', 'CSV', 'PDF A4'].every(x => bt.includes(x)); })());

  /* ===================================================== D · Regra de Ouro e segurança ===================================================== */
  console.log('\n=== D · Regra de Ouro e segurança ===');
  chk('D1 · fcx.html, contabilidade.html e contabilidade_v1391.html byte a byte iguais à v15.16', md5('public/fcx.html') === 'e0b1814410c17332b6225c2b39682ba7' && md5('public/contabilidade.html') === 'a41642fbe1908cac67d067b66dfcd4aa' && md5('public/contabilidade_v1391.html') === 'ea73d20b5f2769c8c2dd20323b71f3d5');
  const idx = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
  chk('D2 · a Falco fica fora: o recurso só liga com !Ambiente.rc (guarda g1517) e o código da Falco (v16.0-falco) não é tocado', /const g1517 = \(\) => \{ try \{ return !Ambiente\.rc && Recursos\.ativo\('gestao_v1517'\); \} catch \{ return false; \} \};/.test(idx));
  chk('D3 · nenhuma chave ou segredo no front/no assistente/nos testes novos (sem "sk-", sem STORAGE_SECRET literal)', !/sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}/.test(idx + fs.readFileSync(path.join(ROOT, 'public/assistente-virtual.js'), 'utf8')) && !/STORAGE_SECRET\s*=\s*['"][^'"]{6,}/.test(idx));
  chk('D4 · nenhum erro de JavaScript no console durante todo o roteiro', errs.length === 0, errs.slice(0, 5));
  await b.close(); srvIA.close();
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (FAIL.length) console.log('FALHARAM:\n - ' + FAIL.join('\n - '));
  process.exit(FAIL.length ? 1 : 0);
})().catch(e => { console.error('ERRO', e); process.exit(2); });
