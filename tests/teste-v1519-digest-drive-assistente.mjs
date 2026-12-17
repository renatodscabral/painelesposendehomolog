/* v15.19 · Acabamento do Modo Diurno (#F3F5F9) + Painel de Saúde do Google Drive com migração sob demanda + Digest Executivo do Dia + Assistente Executor 2.0 (recurso `gestao_v1519`, sobre as v15.17 e v15.18).
   Painel REAL (Chromium) + servidor REAL (Netlify Functions emuladas, subido por esta suíte) + PostgreSQL REAL + "Google Drive" SIMULADO em HTTP local (Apps Script de mentira).
   Dados FICTÍCIOS; a chave do Drive de teste é FALSA e gerada na hora — o STORAGE_SECRET real nunca entra em código, teste, README ou ZIP. O provedor de IA nunca é chamado.
     A) MOTOR (Node, host de mentira com `exec.v19`): autocomplete (lojas e comandos prontos), CTO × Faturamento, Risco Operacional Consolidado (faltas × DVC × IEO), Auditoria de Adquirentes/POS
        (resumo de adquirentes e custo de POS; divergências de repasse do mês), faixas de % ("acima de 15%", "entre 10% e 20%"), períodos, trava de permissão, flag desligada = v15.18, ZERO rede;
     a) DIURNO: com a flag ligada o fundo da área de conteúdo do Modo Diurno é #F3F5F9 e os cards #FFFFFF; degradê azul-marinho do topo/menu, farol, Noturno/Padrão/Rosa/Preto e Falco IGUAIS à v15.18;
     b) DRIVE: bloco "Armazenamento Híbrido (Google Drive × PostgreSQL)" em Backup e dados SÓ para o Master — contadores Drive × PostgreSQL (Legados), ponte, migração automática, botão
        "Migrar lote de legados agora" com barra de progresso, Parar, auditoria; SEM polling; servidor 401/403 para quem não é Master; nenhum endereço do Apps Script nem chave na tela ou na resposta; Drive fora do ar = anexo continua no PostgreSQL;
     c) DIGEST: cartão no topo da Tela Inicial UMA vez por dia por pessoa (F5 não repete; Fechar fecha), Master/Gestor = visão da empresa; Loja/Operacional = só a própria loja (sem contratos, seguros, viagens, valores), ZERO consultas extras;
     d) ASSISTENTE 2.0 no painel real: autocomplete (setas/Enter/Esc/clique), cruzamentos com tabela interativa, "Gerar PDF A4" (pílulas de farol) e "Baixar CSV", zero chamadas extras, LGPD, perfil sem permissão bloqueado;
     e) Regra de Ouro e segurança: fcx.html / contabilidade*.html byte a byte; Falco fora; nenhuma chave real; nenhum erro de JavaScript.
   Uso: bash tests/preparar-banco.sh; NETLIFY_DB_URL=postgres://… NODE_PATH=<node_modules> PDFLIBS=<pasta com html2canvas.min.js, jspdf.umd.min.js e pdf-lib.min.js> node tests/teste-v1519-digest-drive-assistente.mjs
   (sobe os próprios servidores nas portas 8897 e 8896; SO_MOTOR=1 roda só a parte A, sem navegador nem banco.) */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), http = require('http'), { execFileSync, spawn } = require('child_process');
const OK = [], FAIL = []; const note = t => console.log('nota  ' + t);
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1800) : '')); };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const AV = (() => { const m = require(path.join(ROOT, 'public/assistente-virtual.js')); return (m && typeof m.criarMotor === 'function') ? m : globalThis.AssistenteVirtual; })();
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ===================================================== A · MOTOR (Node) ===================================================== */
console.log('\n=== A · motor do Assistente Executor 2.0 (host de mentira) ===');
const FETCH0 = globalThis.fetch, XHR0 = globalThis.XMLHttpRequest, WS0 = globalThis.WebSocket;
const REDE = []; globalThis.fetch = (...a) => { REDE.push(String(a[0])); throw new Error('rede proibida no motor'); };
globalThis.XMLHttpRequest = function () { REDE.push('xhr'); throw new Error('rede proibida no motor'); }; globalThis.WebSocket = function () { REDE.push('ws'); throw new Error('rede proibida no motor'); };
const HOJE = new Date(2026, 11, 16);
const LOJ = [
  { id: 'loja-008', codigo: '08', nome: 'Esposende Tacaruna', cidade: 'Recife', uf: 'PE', tipo: 'SHOPPING', bandeira: 'ESPOSENDE', supervisor: 'JOAO SILVA', ativa: true, cnpj: '11.222.333/0001-81' },
  { id: 'loja-014', codigo: '14', nome: 'Esposende Boa Vista', cidade: 'Recife', uf: 'PE', tipo: 'RUA', bandeira: 'ESPOSENDE', supervisor: 'JOAO SILVA', ativa: true },
  { id: 'loja-022', codigo: '22', nome: 'ES Sports Caruaru', cidade: 'Caruaru', uf: 'PE', tipo: 'SHOPPING', bandeira: 'ESPOSENDE SPORTS', supervisor: 'MARIA COSTA', ativa: true },
  { id: 'loja-031', codigo: '31', nome: 'Esposende Salvador', cidade: 'Salvador', uf: 'BA', tipo: 'HIPERMERCADO', bandeira: 'ESPOSENDE', supervisor: 'MARIA COSTA', ativa: true },
  { id: 'loja-040', codigo: '40', nome: 'Esposende Antiga', cidade: 'Natal', uf: 'RN', tipo: 'RUA', bandeira: 'ESPOSENDE', supervisor: 'PEDRO LIMA', ativa: false },
];
const DADOS = {
  contratos: [{ lojaId: 'loja-008', locador: 'ALFA', venc: '2027-03-10', zona: 'vermelha', dias: 84, valor: 15000 }, { lojaId: 'loja-014', locador: 'BETA', venc: '2027-09-01', zona: 'amarela', dias: 259, valor: 8000 }, { lojaId: 'loja-022', locador: 'GAMA', venc: '2030-01-01', zona: 'verde', dias: 1112, valor: 22000 }, { lojaId: 'loja-031', locador: 'DELTA', venc: '2026-11-30', zona: 'vermelha', dias: -16, vencido: true, valor: 5000 }],
  seguros: [{ lojaIds: ['loja-008'], seguradora: 'Porto', venc: '2026-12-30', zona: 'amarela', dias: 14, txt: 'vence em 14 dias' }, { lojaIds: ['loja-014', 'loja-022'], seguradora: 'Tokio', venc: '2026-10-01', zona: 'vermelha', dias: -76, txt: 'expirou há 76 dias' }],
  faltas: [{ lojaId: 'loja-008', data: '2026-12-01', tipo: 'Falta', status: 'Em análise', valor: 45 }, { lojaId: 'loja-008', data: '2026-12-05', tipo: 'Falta', status: 'Em análise', valor: 700 }, { lojaId: 'loja-014', data: '2026-11-20', tipo: 'Falta', status: 'Descontada em folha', valor: 120 }, { lojaId: 'loja-031', data: '2026-12-10', tipo: 'Sobra', status: 'Em análise', valor: 30 }],
  ieo: [{ lojaId: 'loja-008', mes: '2026-12', pontos: 62.5, pos: 3, zona: 'vermelha' }, { lojaId: 'loja-014', mes: '2026-12', pontos: 88, pos: 1, zona: 'verde' }, { lojaId: 'loja-022', mes: '2026-12', pontos: 70, pos: 2, zona: 'amarela' }],
  viagens: [{ rota: 'Recife ➔ Salvador', ida: '2026-11-01', volta: '2026-11-03', status: 'Aguardando prestação', atraso: 12, valor: 900 }],
  colaboradores: [{ id: 'f1', nome: 'Ana Gerente', cargo: 'Gerente de Loja', lojaId: 'loja-008', status: 'Ativo' }, { id: 'f2', nome: 'Bia Vendedora', cargo: 'Vendedor', lojaId: 'loja-008', status: 'Ativo' }],
};
const D19 = (k, o = {}) => ({
  cto: [{ lojaId: 'loja-008', fat: 200000, ocup: 36000, pos: 1200, cto: 37200 }, { lojaId: 'loja-014', fat: 150000, ocup: 12000, pos: 600, cto: 12600 }, { lojaId: 'loja-022', fat: 100000, ocup: 21000, pos: 0, cto: 21000 }, { lojaId: 'loja-031', fat: 0, ocup: 5000, pos: 0, cto: 5000 }],
  dvc: [{ lojaId: 'loja-008', data: '2026-12-03', valor: 120, erro: true }, { lojaId: 'loja-014', data: '2026-12-04', valor: 80, erro: false }, { lojaId: 'loja-008', data: '2026-11-03', valor: 50, erro: false }],
  adqpos: { grupos: [{ lojaId: 'loja-008', codigo: '08', loja: 'Esposende Tacaruna', qtd: 3, custo: 450, semValor: 0, linhas: [{ adquirente: 'GETNET' }, { adquirente: 'STONE' }] }, { lojaId: 'loja-014', codigo: '14', loja: 'Esposende Boa Vista', qtd: 2, custo: 200, semValor: 1, linhas: [{ adquirente: 'GETNET' }] }], adqs: [{ adquirente: 'GETNET', qtd: 3, custo: 400, lojas: 2 }, { adquirente: 'STONE', qtd: 2, custo: 250, lojas: 1 }], total: { qtd: 5, custo: 650, lojas: 2, semValor: 1, medio: 130 } },
  adqdiv: o.mes && o.mes !== '2026-11' ? { mes: '', mesPedido: o.mes, ausente: true, meses: ['2026-11'], kpis: {}, excecoes: [] } : { mes: '2026-11', meses: ['2026-11'], kpis: { divergencia: 320.5, naoRepassado: 1000, bruto: 90000, nDiv: 3, nFuros: 1 }, excecoes: [{ t: 'taxa', lojaId: 'loja-008', lojaTxt: '1', adq: 'GETNET', dif: 120.5 }, { t: 'taxa', lojaId: 'loja-008', lojaTxt: '1', adq: 'GETNET', dif: 80 }, { t: 'taxa', lojaId: 'loja-014', lojaTxt: '1', adq: 'STONE', dif: 120 }, { t: 'repasse', lojaId: null, lojaTxt: '3 loja(s)', adq: 'GETNET', dif: 1000 }] },
})[k];
const PERMS = ['lojas.ver', 'lojas.contratos.ver', 'lojas.editar', 'retaguarda.faltas.lancar', 'retaguarda.ieo.ver', 'pessoal.ver', 'fcx.dfc.importar', 'fcx.dfc.ver', 'lojas.contratos.editar', 'viagens.solicitar', 'rh.ver', 'pessoal.salario.ver', 'pdi.ver'];
const EXECUTADAS = []; let V19 = true;
const hostExec = (perms, semAcesso = []) => {
  const set = new Set(perms);
  return { versao: 'v15.19', hoje: () => HOJE, pode: p => set.has(p), moduloLiberado: () => true, pronto: () => true, lojas: () => LOJ, cnpjValido: () => true, gerentes: () => 1, contratosAtivos: () => 1, apolices: () => ({ total: 1, vigentes: 1 }), contas: () => [{ contaContrato: '1' }],
    pendencias: () => ({ ok: true, linhas: ['x'], resumo: 'Contratos: 2 na Zona Vermelha', itens: [{ texto: '08 · Tacaruna — Zona Vermelha: vence em 3 meses' }] }), navegar: () => ({ ok: true }),
    exec: { v19: () => V19, auto: () => V19, dados19: (k, o) => D19(k, o), ativo: () => true, acesso: k => semAcesso.includes(k) ? 'seu perfil não abre isso' : true, dados: k => JSON.parse(JSON.stringify(DADOS[k] || [])),
      permissao: a => ({ ok: set.has(a === 'falta' ? 'retaguarda.faltas.lancar' : a === 'viagem' ? 'viagens.solicitar' : 'lojas.ver'), motivo: 'sem permissão de escrita', edita: set.has('lojas.editar') }),
      executar: a => { EXECUTADAS.push(a); return { ok: true }; }, pdf: () => { }, csv: () => { }, guia: () => ({ ok: true }) } };
};
const m = AV.criarMotor(hostExec(PERMS)), mSem = AV.criarMotor(hostExec(['lojas.ver'], ['cto', 'dvc', 'adqpos', 'adqdiv']));
const tab = (q, mm = m) => { const r = mm.responder(q); return { r, t: r.tabela }; };
const cods = t => t.linhas.map(l => String(l[0]).split(' ')[0].replace(/^0+/, ''));
const avisos = r => (r.avisos || []).join(' | ');

chk('A0 · o motor é JS puro e exporta v15.19; a flag desligada mantém o comportamento da v15.18', typeof AV.criarMotor === 'function' && AV.VERSAO === 'v15.19' && !/\b(import\s|require\()/.test(fs.readFileSync(path.join(ROOT, 'public/assistente-virtual.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')), AV.VERSAO);
let q = tab('Quais lojas têm CTO acima de 15% do faturamento?');
chk('A1 · "CTO acima de 15% do faturamento" → tabela com as lojas 22 (21,0%) e 08 (18,0%), da maior para a menor; colunas de ocupação, CTO ÷ faturamento e CTO c/ POS; filtro descrito', q.r.tipo === 'tabela' && igual(cods(q.t), ['22', '8']) && ['Faturamento médio (R$)', 'Ocupação (R$)', 'CTO ÷ faturamento', 'Aluguel de POS (R$)', 'CTO c/ POS ÷ faturamento'].every(c => q.t.cab.includes(c)) && q.t.filtros.some(f => /acima de 15,0%/.test(f)), { c: cods(q.t), cab: q.t.cab, f: q.t.filtros });
const iPct = q.t.cab.indexOf('CTO ÷ faturamento');
chk('A2 · farol do CTO: 21,0% vermelho e 18,0% âmbar (verde até 12% · âmbar até 18% · vermelho acima), e o aviso diz que a faixa é do assistente (o painel não define faixa)', q.t.tons[0][iPct][0].tom === 'bad' && q.t.tons[1][iPct][0].tom === 'warn' && /o painel não define faixa/.test(avisos(q.r)) && /ficha da loja e contrato/.test(avisos(q.r)), { tons: q.t.tons.map(l => l[iPct]), av: avisos(q.r).slice(0, 300) });
q = tab('Lojas com CTO entre 10% e 20% do faturamento em PDF');
chk('A3 · "entre 10% e 20%" → só a loja 08 (18,0%); "de PE com CTO acima de 12%" → UF + faixa; "Ranking de ocupação das lojas" → 4 lojas, e a loja sem faturamento aparece SEM percentual', igual(cods(q.t), ['8']) && q.t.filtros.some(f => /10,0%/.test(f) && /20,0%/.test(f)) && igual(cods(tab('Liste as lojas de PE com CTO acima de 12%').t), ['22', '8']) && (() => { const t = tab('Ranking de ocupação das lojas').t; const r = t.linhas.find(l => String(l[0]) === '31'); return t.total === 4 && !!r && /sem faturamento/.test(JSON.stringify(t.tons.at(-1))); })(), { c: cods(q.t), f: q.t.filtros });
q = tab('Lojas com maior risco operacional');
const rk = q.t.cab;
chk('A4 · Risco Operacional Consolidado: colunas faltas × DVC × IEO + Risco 0–100 + Nível; loja 08 em 1º (risco 100, Alto, IEO 62,5 Zona Vermelha); 14 e 22 Baixo; período = mês atual', q.r.tipo === 'tabela' && ['Faltas (nº)', 'Faltas (R$)', 'DVC (nº)', 'DVC (R$)', 'IEO · pontos', 'IEO · zona', 'Risco (0–100)', 'Nível'].every(c => rk.includes(c)) && igual(cods(q.t), ['8', '14', '22']) && q.t.linhas[0][rk.indexOf('Nível')] === 'Alto' && String(q.t.linhas[0][rk.indexOf('Risco (0–100)')]) === '100' && q.t.filtros.some(f => /mês atual/.test(f)), { c: cods(q.t), l0: q.t.linhas[0] });
chk('A5 · o "Risco 0–100" é declarado como ORDENAÇÃO do assistente (40% faltas · 30% DVC · 30% IEO), nunca como índice oficial; faltas só do tipo Falta (sobra não entra)', /ordenação do assistente, não um índice oficial/.test(avisos(q.r)) && /40%/.test(avisos(q.r)) && /sobras não entram/.test(avisos(q.r)), avisos(q.r).slice(0, 400));
q = tab('Ranking de faltas de caixa e DVC por loja nos últimos 3 meses');
chk('A6 · "faltas e DVC … nos últimos 3 meses" → período ampliado (loja 08: 2 DVC e R$ 170,00; loja 14: 1 falta de R$ 120,00) e IEO do ciclo do começo do período', q.t.filtros.some(f => /últimos 3 meses/.test(f)) && /170,00/.test(q.t.linhas[0].join(' ')) && q.t.linhas.find(l => String(l[0]) === '14')[q.t.cab.indexOf('Faltas (R$)')] === 'R$ 120,00', q.t.linhas.map(l => l.join('|')));
q = tab('Resumo de adquirentes e custo de POS por loja');
chk('A7 · Adquirentes/POS: 2 lojas, 5 POS, R$ 650,00/mês, por adquirente (GETNET 3 POS · R$ 400,00; STONE 2 POS · R$ 250,00); só o NOME do adquirente — nunca EC, TEF ou CNPJ', q.r.tipo === 'tabela' && q.t.total === 2 && /5 POS em 2 lojas/.test(q.r.linhas.join(' ')) && /GETNET: 3 POS/.test(q.r.linhas.join(' ')) && /STONE: 2 POS/.test(q.r.linhas.join(' ')) && !/\bEC\b|\d{7}|\d{2}\.\d{3}\.\d{3}\/\d{4}/.test(JSON.stringify(q.t.linhas) + q.r.linhas.join(' ')), q.r.linhas);
q = tab('Divergências de repasse no mês');
chk('A8 · Divergências de repasse: auditoria já processada de 2026-11 → 3 linhas por adquirente/tipo (GETNET repasse não creditado R$ 1.000,00 · GETNET taxa R$ 200,50 · STONE taxa R$ 120,00), com os KPIs do mês', q.r.tipo === 'tabela' && q.t.total === 3 && q.t.linhas.some(l => /GETNET/.test(l[0]) && /1\.000,00/.test(l.join(' '))) && q.t.linhas.some(l => /200,50/.test(l.join(' '))) && /320,50/.test(q.r.linhas.join(' ')) && q.t.filtros.some(f => /2026-11/.test(f)), q.t.linhas);
const outub = m.responder('Divergências de repasse em outubro de 2026');
chk('A9 · mês sem auditoria: o assistente AVISA e lista os meses disponíveis (não inventa tabela vazia e não busca nada no servidor)', outub.tipo === 'aguarde' && /2026-10/.test(outub.linhas.join(' ')) && /2026-11/.test(outub.linhas.join(' ')) && !outub.tabela, outub);
chk('A10 · pergunta de navegação continua navegação ("onde vejo o cto" → caminho), e os diagnósticos de cadastro da v15.18 não são sequestrados ("quais lojas estão sem adquirente" não vira tabela de POS)', m.responder('onde vejo o cto').tipo === 'navegacao' && !(m.responder('quais lojas estão sem adquirente').tabela && /POS/.test(m.responder('quais lojas estão sem adquirente').tabela.titulo || '')) && m.responder('Quais lojas estão faltando cadastro?').tipo === 'diagnostico' && m.responder('Contratos na Zona Amarela ou Vermelha').tipo === 'pendencia');
chk('A11 · sem permissão/acesso (perfil que não vê custos, DVC, POS nem Auditoria): os 4 cruzamentos saem BLOQUEADOS, sem tabela e sem número algum', ['Ranking de ocupação das lojas', 'Lojas com maior risco operacional', 'Resumo de adquirentes e custo de POS por loja', 'Divergências de repasse no mês'].every(p => { const r = mSem.responder(p); return r.tipo === 'bloqueado' && !r.tabela && !/\d{3}\.\d{3}|R\$ \d/.test(JSON.stringify(r)); }));
V19 = false; const off = { cto: m.responder('Ranking de ocupação das lojas'), sug: m.sugerir('cto'), chips: m.chips() }; V19 = true;
chk('A12 · flag desligada (v19() = false): sem cruzamento (cai na navegação da v15.18), sem sugestões e sem os chips novos', off.cto.tipo === 'navegacao' && !off.cto.tabela && off.sug.length === 0 && !off.chips.includes('Resumo de adquirentes e custo de POS por loja') && !off.chips.includes('Ranking de ocupação das lojas'), { t: off.cto.tipo, s: off.sug.length });
const R = e => m.sugerir(e).map(x => x.rotulo);
chk('A13 · autocomplete: "lo" (2 letras) não sugere nada; "loja" lista as lojas ativas; "loja 0" só a 08; "cobrar" traz as cobranças; "cto", "ieo", "adq" e "risco" levam aos comandos prontos', R('lo').length === 0 && R('loja').length === 4 && R('loja').every(x => /^Loja \d+ · /.test(x)) && igual(R('loja 0'), ['Loja 08 · Esposende Tacaruna']) && R('cobrar').some(x => /Cobrar/.test(x)) && R('cto').some(x => /CTO/.test(x)) && R('ieo').some(x => /IEO/.test(x)) && R('adq').some(x => /Adquirentes|repasse/i.test(x)) && R('risco').some(x => /risco operacional/i.test(x)), { loja: R('loja'), cto: R('cto'), adq: R('adq') });
chk('A14 · "relatório" sugere relatórios em PDF; a loja inativa (40) nunca é sugerida; sugestões têm no máximo 6 itens e cada uma tem rótulo e texto', R('relatório').every(x => /PDF/.test(x)) && !R('loja').some(x => /Antiga|\b40\b/.test(x)) && ['loja', 'cobrar', 'falta', 'resumo'].every(e => m.sugerir(e).length <= 6 && m.sugerir(e).every(s => s.rotulo && s.texto)), { rel: R('relatório') });
const cat = m.catalogoSugestoes(), ruins = cat.filter(t => ['naoentendi', 'erro'].includes(m.responder(t).tipo));
chk('A15 · TODA sugestão do catálogo (' + cat.length + ') é entendida pelo motor — nenhum "não entendi" e nenhum erro', cat.length >= 25 && ruins.length === 0, ruins);
const tt = tab('Ranking de ocupação das lojas').t;
chk('A16 · a tabela traz tudo o que a interface precisa para o PDF A4 colorido e o CSV: cab, kinds, linhas, tons (farol), chaves de ordenação, filtros, total e título — e o motor NÃO exporta nada sozinho', ['cab', 'kinds', 'linhas', 'tons', 'chaves', 'filtros', 'total', 'titulo'].every(k => k in tt) && tt.cab.length === tt.kinds.length && tt.linhas.every(l => l.length === tt.cab.length) && EXECUTADAS.length === 0);
chk('A17 · ZERO rede no motor: nenhuma chamada de fetch/XHR/WebSocket em toda a parte A; o arquivo não contém fetch/XMLHttpRequest/WebSocket/sendBeacon, localStorage/sessionStorage/indexedDB, eval/new Function', REDE.length === 0 && !/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|eval)\b|new Function/.test(fs.readFileSync(path.join(ROOT, 'public/assistente-virtual.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')), REDE);

if (process.env.SO_MOTOR === '1') { console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (FAIL.length) console.log('FALHARAM:\n - ' + FAIL.join('\n - ')); process.exit(FAIL.length ? 1 : 0); }
globalThis.fetch = FETCH0; if (XHR0) globalThis.XMLHttpRequest = XHR0; else delete globalThis.XMLHttpRequest; if (WS0) globalThis.WebSocket = WS0; else delete globalThis.WebSocket;

/* ===================================================== B · infraestrutura: Drive simulado + servidor próprio + banco ===================================================== */
const pg = require('pg');
const { gerar } = await import('../netlify/lib/senha.mjs');
const SEGREDO = 'chave-falsa-' + crypto.randomBytes(12).toString('hex');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const drive = { arquivos: new Map(), modo: 'ok', atraso: 0, envios: 0 }; let seq = 0;
const apps = http.createServer(async (req, res) => {
  const partes = []; for await (const c of req) partes.push(c);
  let c = {}; try { c = JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { /* vazio */ }
  const r = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (drive.modo === 'fora') return r({ erro: 'fora' }, 503);
  if (c.secret !== SEGREDO) return r({ ok: false, erro: 'não autorizado' });
  if (c.acao === 'ping') return r({ ok: true });
  if (c.acao === 'enviar') {
    if (drive.atraso) await sleep(drive.atraso);
    const b = Buffer.from(c.base64 || '', 'base64'), h = sha(b); if (c.sha256 && c.sha256 !== h) return r({ ok: false, erro: 'corrompido' });
    const id = 'DRV' + String(++seq).padStart(8, '0') + crypto.randomBytes(6).toString('hex'); drive.envios++; drive.arquivos.set(id, { pasta: c.pasta, subpasta: c.subpasta, nome: c.nome, mime: c.mime, bytes: b });
    return r({ ok: true, id, url: 'https://drive.google.com/file/d/' + id + '/view', sha256: h, tamanho: b.length });
  }
  const a = drive.arquivos.get(c.id); if (!a || a.pasta !== c.pasta) return r({ ok: false, erro: 'não encontrado' });
  if (c.acao === 'ler') return r({ ok: true, nome: a.nome, mime: a.mime, tamanho: a.bytes.length, base64: a.bytes.toString('base64') });
  if (c.acao === 'remover') { drive.arquivos.delete(c.id); return r({ ok: true }); }
  return r({ ok: false });
});
await new Promise(ok => apps.listen(8896, '127.0.0.1', ok));
const PORTA = 8897, U = `http://localhost:${PORTA}/`, DB = process.env.NETLIFY_DB_URL;
const srv = spawn('node', ['tests/servidor-local.mjs', String(PORTA)], { cwd: ROOT, env: { ...process.env, STORAGE_DRIVER: 'gdrive', STORAGE_WEBHOOK_URL: 'http://127.0.0.1:8896/exec', STORAGE_SECRET: SEGREDO, STORAGE_PASTA_CLIENTE: 'Esposende', STORAGE_PERMITIR_HTTP_LOCAL: '1', STORAGE_COOLDOWN_MS: '0', PAINEL_AMBIENTE: 'prod' }, stdio: 'ignore' });
for (let i = 0; i < 80; i++) { try { if ((await fetch(U + 'manifest.json')).ok) break; } catch { /* subindo */ } await sleep(250); }
const pool = new pg.Pool({ connectionString: DB });
const psql = sql => execFileSync('psql', [DB, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const ins = (col, id, d) => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('${col}/${id}','${col}','${id}','${JSON.stringify(d).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const setRecursos = obj => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('config/recursos','config','recursos','${JSON.stringify(obj).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const REC_BASE = { gestao_v1399: { ativo: true, versao: 'v13.99' }, rel_v1389: { ativo: true, versao: 'v13.89' }, gestao_v1393: { ativo: true, versao: 'v13.93' } };   // v13.93: prazo de prestação de contas de viagem
const R1718 = { gestao_v1517: { ativo: true, versao: 'v15.17' }, gestao_v1518: { ativo: true, versao: 'v15.18' } };
const R19 = on => ({ ...REC_BASE, ...R1718, gestao_v1519: { ativo: on, versao: 'v15.19' } });
const iso = d => d.toISOString().slice(0, 10), em = dias => iso(new Date(Date.now() + dias * 864e5)), emMeses = m => { const d = new Date(); d.setMonth(d.getMonth() + m); return iso(d); };
const MES = iso(new Date()).slice(0, 7), MES_ANT = emMeses(-1).slice(0, 7);

/* ---------- dados fictícios ---------- */
const LOJAS = [
  { id: 'loja-091', codigo: '91', nome: 'TESTE V19 TACARUNA', cidade: 'Recife', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE', tipo: 'SHOPPING', cnpj: '11.222.333/0001-81', supervisor: 'Marcos Lima', faturamentoMedio: 200000, areaM2: 100, ocupacao: { aluguel: 30000, condominio: 4000, fundoPromocao: 2000 }, despesas: { agua: { valorMedio: 500 }, energia: { valorMedio: 1500 } }, adquirentes: [{ adquirente: 'CIELO', ec: '1234567', qtdePos: '2', posAluguel: 150 }] },
  { id: 'loja-092', codigo: '92', nome: 'TESTE V19 BOA VISTA', cidade: 'Recife', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: '', supervisor: '', ocupacao: { aluguel: 5000 }, despesas: { agua: {}, energia: {} }, adquirentes: [] },
  { id: 'loja-093', codigo: '93', nome: 'TESTE V19 CARUARU', cidade: 'Caruaru', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: '11.222.333/0001-80', supervisor: 'Joana Reis', faturamentoMedio: 100000, areaM2: 80, ocupacao: { aluguel: 8000, condominio: 1000 }, despesas: { agua: { valorMedio: 300 }, energia: { valorMedio: 700 } }, adquirentes: [{ adquirente: 'REDE', ec: '55', qtdePos: '1', posAluguel: 100 }] },
  { id: 'loja-094', codigo: '94', nome: 'TESTE V19 GARANHUNS', cidade: 'Garanhuns', uf: 'PE', ativa: true, bandeira: 'ESPOSENDE SPORTS', tipo: 'RUA', cnpj: '11.222.333/0002-62', supervisor: 'Joana Reis', faturamentoMedio: 50000, areaM2: 60, ocupacao: { aluguel: 6500, iptu: 500 }, despesas: { agua: {}, energia: {} }, adquirentes: [{ adquirente: 'CIELO', ec: '7654321', qtdePos: '3', posAluguel: 120 }] },
  { id: 'loja-095', codigo: '95', nome: 'TESTE V19 FECHADA', cidade: 'Olinda', uf: 'PE', ativa: false, bandeira: 'ESPOSENDE', tipo: 'RUA', cnpj: '', supervisor: '', adquirentes: [], despesas: { agua: {}, energia: {} } },
];
const CONTRATOS = [
  { id: 'ct-091', tipo: 'locacao', status: 'Ativo', loja_ref: 'loja-091', locador: 'SHOPPING TACARUNA SA', data_inicio: '2023-01-01', data_vencimento: emMeses(30), valor_atual: 15000 },
  { id: 'ct-093', tipo: 'locacao', status: 'Ativo', loja_ref: 'loja-093', locador: 'IMOVEIS CARUARU LTDA', data_inicio: '2021-01-01', data_vencimento: emMeses(3), valor_atual: 8000 },
  { id: 'ct-094', tipo: 'locacao', status: 'Ativo', loja_ref: 'loja-094', locador: 'GARANHUNS PARTICIPACOES', data_inicio: '2022-01-01', data_vencimento: emMeses(9), valor_atual: 6000 },
];
const APOL = [
  { id: 'sg-091', tipo: 'seguro', status: 'Ativo', seguradora: 'Porto Seguro', numero_apolice: 'P-91', data_inicio: em(-100), data_vencimento: em(200), lojas_ids: ['loja-091'] },
  { id: 'sg-093', tipo: 'seguro', status: 'Ativo', seguradora: 'Tokio Marine', numero_apolice: 'T-93', data_inicio: em(-350), data_vencimento: em(10), lojas_ids: ['loja-093'] },
  { id: 'sg-094', tipo: 'seguro', status: 'Ativo', seguradora: 'Bradesco Seguros', numero_apolice: 'B-94', data_inicio: em(-370), data_vencimento: em(-5), lojas_ids: ['loja-094'] },
];
const FUNCS = [
  { id: 'f-091', nome: 'Gerente Tacaruna Teste', cpf: '11144477735', lotacao: 'loja-091', cargo: 'Gerente de Loja', status: 'Ativo', origem: 'base-ativa' },
  { id: 'f-093', nome: 'Gerente Caruaru Teste', cpf: '33366699957', lotacao: 'loja-093', cargo: 'Gerente de Loja', status: 'Ativo', origem: 'base-ativa' },
];
const CPF_LOJA = '39053344705', CPF_OPER = '16899535009', SENHA = 'Teste2026Ab';
const usuario = (id, perfil, cpf, extra) => ins('usuarios', id, { perfil, nome: 'Teste v19 ' + id, cpf, ativo: true, trocarSenha: false, senha: gerar(SENHA, 'sal-' + id), permissoes: {}, ...extra });
const semear = () => {
  psql("DELETE FROM documentos WHERE colecao IN ('lojas','contratos_locacao','seguros_vigencia','faltas','lojas_faturamento','ieo_log','ret_ocorrencias','ieo_auto','adq_auditorias','adq_excecoes','solicitacoes','funcionarios/_viagens/pedidos','funcionarios/_liberacoes/pedidos')");
  psql("DELETE FROM documentos WHERE caminho IN ('funcionarios/f-091','funcionarios/f-093','usuarios/usr-lj093','usuarios/usr-op094')");
  LOJAS.forEach(l => ins('lojas', l.id, { ...l, contrato: { indice: 'IGP-M', historico: [] }, horario: {}, seguros: [] }));
  CONTRATOS.forEach(c => ins('contratos_locacao', c.id, c)); APOL.forEach(a => ins('contratos_locacao', a.id, a)); FUNCS.forEach(f => ins('funcionarios', f.id, f));
  ins('faltas', 'ft-093', { id: 'ft-093', lojaId: 'loja-093', itens: [{ id: 'i1', data: MES + '-03', tipo: 'Falta', valor: 150.5, status: 'Em análise', caixa: 'Caixa 1' }, { id: 'i2', data: MES + '-04', tipo: 'Falta', valor: 80, status: 'Em análise', caixa: 'Caixa 2' }, { id: 'i3', data: MES + '-05', tipo: 'Falta', valor: 20, status: 'Justificada', caixa: 'Caixa 1' }] });
  ins('faltas', 'ft-094', { id: 'ft-094', lojaId: 'loja-094', itens: [{ id: 'j1', data: MES + '-06', tipo: 'Falta', valor: 45, status: 'Em análise', caixa: 'Caixa 3' }] });
  /* DVC: a ocorrência E o espelho do IEO (ieo_auto) idênticos — o painel do Master mantém o espelho igual às ocorrências */
  const dvc = (id, lojaId, valor, dia, erro) => { const o = { id, tipo: 'dvc', lojaId, valor, dataDevolucao: dia, erroOperacional: erro }; ins('ret_ocorrencias', id, o); ins('ieo_auto', id, { tipo: 'dvc', lojaId, valor, dataDevolucao: dia, erroOperacional: erro, operador: '', termoAnexado: false }); };
  dvc('dv-1', 'loja-093', 120, MES + '-02', true); dvc('dv-2', 'loja-091', 80, MES + '-04', false); dvc('dv-3', 'loja-093', 50, emMeses(-2).slice(0, 8) + '10', false);
  /* Auditoria de Adquirentes já processada do mês passado */
  ins('adq_auditorias', MES_ANT, { mes: MES_ANT, kpis: { divergencia: 320.5, naoRepassado: 1000, bruto: 90000, nDiv: 3, nFuros: 1 } });
  ins('adq_excecoes', MES_ANT + '_0', { id: MES_ANT + '_0', mes: MES_ANT, parte: 0, itens: [{ t: 'taxa', loja: 'loja-093', lojaTxt: '93', adq: 'GETNET', dif: 120.5 }, { t: 'taxa', loja: 'loja-093', lojaTxt: '93', adq: 'GETNET', dif: 80 }, { t: 'taxa', loja: 'loja-091', lojaTxt: '91', adq: 'STONE', dif: 120 }, { t: 'repasse', adq: 'GETNET', lojaTxt: '3 loja(s)', dif: 1000 }] });
  ins('solicitacoes', 'sl-1', { id: 'sl-1', lojaId: 'loja-093', solicitante: { id: 'x', nome: 'Fulano Teste' }, tipo: 'Outros', itens: {}, criadoEm: new Date().toISOString() });
  ins('solicitacoes', 'sl-2', { id: 'sl-2', lojaId: 'loja-094', solicitante: { id: 'y', nome: 'Beltrano Teste' }, tipo: 'Outros', itens: {}, criadoEm: new Date().toISOString() });
  ins('funcionarios/_viagens/parametros', 'diarias', { prazoPrestacao: 3, alimentacao: 80, deslocamento: 30, hospedagemMedia: 200, tolTipo: '%', tolValor: 10 });
  ins('funcionarios/_viagens/pedidos', 'vg-1', { id: 'vg-1', status: 'aguardando_prestacao', funcionarioId: 'f-093', nome: 'Gerente Caruaru Teste', origem: 'Recife', destino: 'Caruaru', ida: em(-30), volta: em(-26), valor: 500, valorPago: 500, pagoData: em(-31), criadoEm: new Date(Date.now() - 32 * 864e5).toISOString(), politica: { prazoDiasUteis: 3, prazoData: em(-10), atual: true }, pagamento: { modo: 'unico', contas: [{ funcionarioId: 'f-093', nome: 'Gerente Caruaru Teste', valor: 500, valorPago: 500 }] }, despesas: [], historico: [] });
  ins('funcionarios/_liberacoes/pedidos', 'lb-1', { id: 'lb-1', tipo: 'ferias', status: 'pendente', solicitanteId: 'f-093', funcionarioId: 'f-093', nome: 'Gerente Caruaru Teste', criadoEm: new Date().toISOString() });
  usuario('usr-lj093', 'LOJA', CPF_LOJA, { escopo: 'loja:loja-093', permissoes: { retaguarda: 'ler', solicitacoes: 'ler' } });
  usuario('usr-op094', 'OPERACIONAL', CPF_OPER, { escopo: 'loja:loja-094', permissoes: { retaguarda: 'ler', solicitacoes: 'ler', contratos: 'ler', lojas: 'ler' } });
};
/* anexos: legados (sem pasta), recentes (com pasta, o Drive não respondeu), um já no Drive e um incompleto */
const anexo = async (id, { pasta = null, drive_id = null, concluido = true, idadeMin = 60, conteudo = null } = {}) => {
  const bytes = Buffer.from(conteudo || ('conteudo-fictício-' + id + '-' + crypto.randomBytes(8).toString('hex')));
  await pool.query(`INSERT INTO arquivos (id, nome, tipo, tamanho, partes, concluido, criado_em, criado_por, pasta, drive_id) VALUES ($1,$2,'application/pdf',$3,1,$4, now() - ($5 || ' minutes')::interval,'teste',$6,$7) ON CONFLICT (id) DO NOTHING`, [id, id + '.pdf', bytes.length, concluido, String(idadeMin), pasta, drive_id]);
  if (!drive_id) await pool.query('INSERT INTO arquivo_partes (arquivo_id, n, dados) VALUES ($1,0,$2) ON CONFLICT DO NOTHING', [id, bytes]);
};
const limparAnexos = async () => { await pool.query("DELETE FROM arquivos WHERE criado_por = 'teste'"); await pool.query("DELETE FROM painel_backups_drive WHERE nome LIKE 'T19-%'"); await pool.query("DELETE FROM painel_backups_historico WHERE nota = 'T19'"); };
const semearAnexos = async (nLeg = 20) => {
  await limparAnexos();
  for (let i = 1; i <= nLeg; i++) await anexo('T19-L' + String(i).padStart(2, '0'), { idadeMin: 120 + i });
  await anexo('T19-R01', { pasta: 'Contratos', idadeMin: 90 }); await anexo('T19-R02', { pasta: 'Viagens', idadeMin: 80 });
  await anexo('T19-D01', { pasta: 'Contratos', drive_id: 'DRVJAMAIS01', idadeMin: 300 }); await pool.query("UPDATE arquivos SET drive_em = now() - interval '2 hours' WHERE id = 'T19-D01'");
  await anexo('T19-I01', { concluido: false, idadeMin: 500 });
  const a = (await pool.query("INSERT INTO painel_backups_historico (tipo_backup, payload_json, total_registros, versao_painel, nota) VALUES ('MANUAL','{}',0,'v15.19','T19'),('MANUAL','{}',0,'v15.19','T19') RETURNING id")).rows;
  await pool.query("INSERT INTO painel_backups_drive (ponto_id, nome, drive_id) VALUES ($1,'T19-ponto-1.json.gz','DRVBKP0001')", [a[0].id]);
};
const contagem = async () => (await pool.query(`SELECT count(*) FILTER (WHERE concluido AND drive_id IS NOT NULL)::int AS drive, count(*) FILTER (WHERE concluido AND drive_id IS NULL AND pasta IS NULL)::int AS leg, count(*) FILTER (WHERE concluido AND drive_id IS NULL AND pasta IS NOT NULL)::int AS rec,
  (SELECT count(*)::int FROM arquivo_partes WHERE arquivo_id LIKE 'T19-%' AND arquivo_id <> 'T19-I01') AS partes FROM arquivos`)).rows[0];

/* ---------- navegador ---------- */
const { chromium } = resolvePw();
const b = await chromium.launch(), errs = [];
const LIB = process.env.PDFLIBS || '';
const fim = async code => { await b.close().catch(() => { }); srv.kill(); apps.close(); await pool.end().catch(() => { }); process.exit(code); };
/** abre uma "pessoa" (contexto isolado: localStorage próprio) com o registro de TODAS as chamadas à API do painel */
const pessoa = async (nome) => {
  const c = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true }), p = await c.newPage();
  await c.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => { });
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge|cdnjs.*Chart/, r => r.abort());
  await p.route(/cdnjs/, r => { const u = r.request().url(); const f = /html2canvas/.test(u) ? 'html2canvas.min.js' : /jspdf/.test(u) ? 'jspdf.umd.min.js' : /pdf-lib/.test(u) ? 'pdf-lib.min.js' : null; if (f && LIB && fs.existsSync(path.join(LIB, f))) return r.fulfill({ path: path.join(LIB, f), contentType: 'application/javascript' }); return r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push(nome + ' PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4|status of 5/.test(m.text())) errs.push(nome + ' ' + m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  const API = []; p.on('request', r => { const u = new URL(r.url()); if (u.origin === new URL(U).origin && u.pathname.startsWith('/api/')) API.push({ m: r.method(), k: r.method() + ' ' + u.pathname + (u.searchParams.get('colecao') ? '?colecao=' + u.searchParams.get('colecao') : u.searchParams.get('caminho') ? '?caminho=' + u.searchParams.get('caminho') : '') }); });
  const H = { c, p, API, nome };
  H.ajudas = () => p.evaluate(() => { window.__esp = ms => new Promise(r => setTimeout(r, ms)); window.__ate = async (f, ms = 20000) => { for (let t = 0; t < ms; t += 50) { try { if (await f()) return true; } catch { } await __esp(50); } return false; }; });
  H.enviar = async campos => { await p.evaluate(() => __ate(() => document.querySelector('.login-form'))); for (const [k, v] of Object.entries(campos)) await p.fill(`.login-form [name="${k}"]`, v); await p.press(`.login-form [name="${Object.keys(campos).pop()}"]`, 'Enter'); await p.waitForTimeout(900); };
  H.entrar = async (cpf, senhas) => {
    await p.goto(U); await H.ajudas(); await p.evaluate(() => __ate(() => document.querySelector('.login-form') || (typeof Sessao !== 'undefined' && Sessao.ativa), 30000));
    if (await p.evaluate(() => !!document.querySelector('.login-form'))) {
      for (const s of senhas) {
        if (await p.evaluate(() => !!document.querySelector('.login-form [name="cpf"]'))) await H.enviar({ cpf, senha: s });
        if (await p.evaluate(() => !!document.querySelector('.login-form [name="nova"]'))) { await H.enviar({ nova: 'NovaSenha9X', conf: 'NovaSenha9X' }); }
        if (await p.evaluate(() => !!Sessao.ativa)) break;
      }
    }
    await p.evaluate(() => __ate(() => Sessao.ativa && Repo.prontas.has('config') && Repo.prontas.has('lojas'), 90000));
  };
  H.pronto = cols => p.evaluate(c => __ate(() => c.every(x => Repo.prontas.has(x)), 60000), cols);
  H.abrirAssist = async () => { if (!(await p.evaluate(() => !document.querySelector('.av-painel')?.hidden))) await p.click('.av-fab'); await p.waitForSelector('.av-painel:not([hidden])'); };
  H.perguntar = async t => { await H.abrirAssist(); const n0 = await p.evaluate(() => document.querySelectorAll('.av-m.av-bot').length); await p.fill('.av-form input', t); await p.press('.av-form input', 'Enter'); await p.waitForFunction(n => document.querySelectorAll('.av-m.av-bot').length > n, n0, { timeout: 15000 }); await p.waitForTimeout(300); };
  H.ultima = () => p.evaluate(() => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); return { tipo: m.dataset.avTipo, txt: m.innerText, botoes: [...m.querySelectorAll('button')].map(x => x.textContent.trim()) }; });
  H.tabela = () => p.evaluate(() => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); return { cab: [...m.querySelectorAll('thead th')].map(x => x.textContent.trim()), linhas: [...m.querySelectorAll('tbody tr')].filter(tr => tr.offsetParent !== null).map(tr => [...tr.children].map(td => td.textContent.trim())), cont: m.querySelector('.av-cont')?.textContent.trim() || '' }; });
  H.baixar = async sel => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click(sel)]); const f = path.join(os.tmpdir(), 'av1519_' + Date.now() + '_' + d.suggestedFilename()); await d.saveAs(f); return { nome: d.suggestedFilename(), buf: fs.readFileSync(f), f }; };
  H.painelTxt = () => p.evaluate(() => document.querySelector('.av-painel')?.innerText || '');
  H.fechaModais = async () => { for (let i = 0; i < 8; i++) { const n = await p.evaluate(() => document.querySelectorAll('#modais .overlay').length); if (!n) break; await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1), bt = [...o.querySelectorAll('button')]; (bt.find(x => /^\s*(fechar|cancelar|agora não|✕)/i.test(x.textContent)) || bt[0])?.click(); }); await p.waitForTimeout(250); } };
  return H;
};
const snap = p => p.evaluate(() => {
  const R = document.documentElement, rs = getComputedStyle(R), v = k => rs.getPropertyValue(k).trim().toUpperCase();
  document.querySelectorAll('.__t').forEach(x => x.remove());
  const t = document.createElement('div'); t.className = '__t'; t.style.cssText = 'position:fixed;left:200px;top:300px;z-index:99999;width:400px';
  t.innerHTML = '<div class="panel" id="__tp">p</div><span class="pill navy">a</span><span class="pill ok">b</span><span class="pill warn">c</span><span class="pill bad">d</span><button id="__tb" class="btn">x</button><button id="__ts" class="btn sec">s</button>';
  document.body.appendChild(t);
  const e = (sel, prop) => getComputedStyle(t.querySelector(sel)).getPropertyValue(prop).trim(), g = (sel, prop) => { const x = document.querySelector(sel); return x ? getComputedStyle(x).getPropertyValue(prop).trim() : null; };
  const o = {
    vars: Object.fromEntries(['--navy', '--navy-deep', '--navy-2', '--accent', '--bg', '--panel', '--panel-2', '--line', '--line-soft', '--ink', '--ok', '--warn', '--bad', '--ok-soft', '--warn-soft', '--bad-soft'].map(k => [k, v(k)])),
    body: getComputedStyle(document.body).backgroundColor, panel: e('#__tp', 'background-color'), topbar: { img: g('.topbar', 'background-image'), sombra: g('.topbar', 'box-shadow') }, mainnav: g('.mainnav', 'background-image'),
    btn: e('#__tb', 'background-color'), btnSec: e('#__ts', 'background-color'), pillNavy: e('.pill.navy', 'background-color'), pillOk: [e('.pill.ok', 'background-color'), e('.pill.ok', 'color')], pillWarn: [e('.pill.warn', 'background-color'), e('.pill.warn', 'color')], pillBad: [e('.pill.bad', 'background-color'), e('.pill.bad', 'color')], meta: document.querySelector('meta[name="theme-color"]')?.content || '',
  };
  t.remove(); return o;
});
const snapTemas = async p => { const o = {}; for (const t of ['padrao', 'noturno', 'diurno', 'rosa', 'preto']) { await p.evaluate(x => Tema.aplicar(x), t); await p.waitForTimeout(120); o[t] = await snap(p); } return o; };
const rgbDe = hex => { const n = parseInt(hex.replace('#', ''), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
const norm = k => k.replace(/\?caminho=sistema.*/, '?caminho=sistema').replace(/\?caminho=auditoria.*/, '?caminho=auditoria');
const COLS = ['config', 'lojas', 'funcionarios', 'contratos_locacao', 'faltas'];
const MAR = rgbDe('#1B2262'), PROF = rgbDe('#101942'), CLARO = rgbDe('#232D7A'), F3F5F9 = rgbDe('#F3F5F9');

try {
  semear(); await semearAnexos(); setRecursos(R19(false));
  const M = await pessoa('Master');

  /* ===================================================== B0 · flag gestao_v1519 DESLIGADA (v15.18 pura) ===================================================== */
  console.log('\n=== B0 · flag gestao_v1519 desligada: o painel é a v15.18 (Produção só muda depois de "Liberar Versão em Produção") ===');
  await M.entrar('529.982.247-25', ['Temp2026Ab', 'NovaSenha9X', SENHA]); await M.pronto(COLS); await M.p.evaluate(() => __ate(() => document.querySelector('.av-fab'), 20000));
  const p = M.p, API = M.API;
  chk('B0.1 · selo v15.19 (ou v15.20, que o inclui: ajuste só de backend) e o código bate com o selo; o recurso gestao_v1519 está registrado (v15.19)', await p.evaluate(() => ['v15.19', 'v15.20', 'v15.21'].includes(Recursos.BUILD) && Recursos.codigo() === Recursos.BUILD && !!Recursos.LISTA.gestao_v1519 && Recursos.LISTA.gestao_v1519.versao === 'v15.19'));
  await p.waitForTimeout(6000); const OFF_SET = new Set(API.map(x => norm(x.k)));
  const OFF = await snapTemas(p);
  chk('b0.1 · desligada: nenhuma classe az1519 nem <style id="az1519-estilo">; o Modo Diurno segue com o fundo #EEF4FC da v15.18', await p.evaluate(() => { Tema.aplicar('diurno'); return !document.documentElement.classList.contains('az1519') && !document.getElementById('az1519-estilo'); }) && OFF.diurno.vars['--bg'] === '#EEF4FC' && OFF.diurno.body === rgbDe('#EEF4FC'), { bg: OFF.diurno.vars['--bg'], body: OFF.diurno.body });
  chk('c0.1 · desligada: NENHUM cartão de resumo do dia na Tela Inicial e nenhuma chave digest1519 no localStorage', await p.evaluate(() => { App.ir('inicio'); return !document.getElementById('dg1519') && !Object.keys(localStorage).some(k => k.startsWith('digest1519:')); }));
  await p.evaluate(() => { App.ir('backup'); }); await p.waitForTimeout(1500); const n0 = API.length; await p.waitForTimeout(2500);
  chk('b0.2 · desligada: Backup e dados é o da v15.18 — sem bloco "Armazenamento Híbrido" e ZERO chamadas a /api/armazenamento', await p.evaluate(() => !document.getElementById('arm1519') && !/Armazenamento Híbrido/.test(document.body.innerText)) && !API.some(x => /api\/armazenamento/.test(x.k)), API.filter(x => /armazenamento/.test(x.k)));
  await M.perguntar('Ranking de ocupação das lojas'); let u = await M.ultima();
  chk('d0.1 · desligada: o assistente é o da v15.18 — "Ranking de ocupação das lojas" NÃO vira tabela, não há chip novo e a lista de sugestões não aparece ao digitar', u.tipo !== 'tabela' && !(await p.evaluate(() => [...document.querySelectorAll('.av-chips button')].some(x => /Ranking de ocupação|adquirentes e custo de POS/.test(x.textContent)))) && (await (async () => { await p.fill('.av-form input', 'loja'); await p.waitForTimeout(300); return p.evaluate(() => !document.querySelector('.av-sug') || document.querySelector('.av-sug').hidden); })()), u);
  await p.fill('.av-form input', ''); await p.keyboard.press('Escape');

  /* ---------- liga a flag, como o Master faz em "Liberar Versão em Produção", e recarrega ---------- */
  setRecursos(R19(true));
  const t0 = API.length;
  await M.entrar('529.982.247-25', ['NovaSenha9X', SENHA, 'Temp2026Ab']); await M.pronto(COLS); await p.evaluate(() => __ate(() => document.querySelector('.av-fab'), 20000));

  /* ===================================================== a · DIURNO ===================================================== */
  console.log('\n=== a · acabamento do Modo Diurno: fundo #F3F5F9, cards brancos, azul-marinho mantido ===');
  const ON = await snapTemas(p), D1 = ON.diurno, D0 = OFF.diurno;
  chk('a1 · ligada: <html class="az1519"> e <style id="az1519-estilo"> existem', await p.evaluate(() => { Tema.aplicar('diurno'); return document.documentElement.classList.contains('az1519') && !!document.getElementById('az1519-estilo'); }));
  chk('a2 · Modo Diurno: --bg e o fundo da página/área de conteúdo = #F3F5F9 (antes #EEF4FC) e o card (--panel e .panel) = #FFFFFF', D1.vars['--bg'] === '#F3F5F9' && D1.body === F3F5F9 && D1.vars['--panel'] === '#FFFFFF' && D1.panel === 'rgb(255, 255, 255)' && D0.vars['--bg'] === '#EEF4FC', { on: D1.vars['--bg'], body: D1.body, panel: D1.panel });
  chk('a3 · o fundo da área de conteúdo renderizada é #F3F5F9 de verdade (o elemento #main e o corpo, não só a variável)', await p.evaluate(() => { App.ir('inicio'); const bg = e => getComputedStyle(e).backgroundColor; const m = document.querySelector('#main') || document.querySelector('main'); return bg(document.body) === 'rgb(243, 245, 249)' && (!m || ['rgba(0, 0, 0, 0)', 'transparent', 'rgb(243, 245, 249)'].includes(bg(m))); }));
  const gradOk = img => !!img && /^linear-gradient\(135deg/.test(img) && img.includes(PROF) && img.includes(MAR) && img.includes(CLARO);
  chk('a4 · o degradê azul-marinho do topo e do menu (#101942 → #1B2262 → #232D7A) continua igual ao da v15.18, e o fio dourado da barra também', gradOk(D1.topbar.img) && gradOk(D1.mainnav) && D1.topbar.img === D0.topbar.img && D1.mainnav === D0.mainnav && D1.topbar.sombra === D0.topbar.sombra && D1.vars['--navy'] === D0.vars['--navy'] && D1.vars['--navy-deep'] === D0.vars['--navy-deep'] && D1.vars['--navy-2'] === D0.vars['--navy-2'], { top: D1.topbar.img });
  chk('a5 · SÓ o fundo muda no Diurno: as demais variáveis (cards, linhas, tinta, azul, farol verde/âmbar/vermelho) e os botões/pílulas são iguais aos da v15.18', Object.keys(D1.vars).filter(k => k !== '--bg').every(k => D1.vars[k] === D0.vars[k]) && D1.btn === D0.btn && D1.btnSec === D0.btnSec && D1.pillNavy === D0.pillNavy && igual([D1.pillOk, D1.pillWarn, D1.pillBad], [D0.pillOk, D0.pillWarn, D0.pillBad]), Object.keys(D1.vars).filter(k => D1.vars[k] !== D0.vars[k]));
  chk('a6 · ISOLAMENTO: Padrão, Noturno, Rosa e Preto ficam IDÊNTICOS aos da v15.18 (variáveis, topo, menu, botões, pílulas) com a flag ligada', ['padrao', 'noturno', 'rosa', 'preto'].every(t => igual(ON[t], OFF[t])), ['padrao', 'noturno', 'rosa', 'preto'].filter(t => !igual(ON[t], OFF[t])));
  const falco = await p.evaluate(() => { const antes = document.documentElement.classList.contains('az1519'); Ambiente._id = 'rc'; Fundo1519.sincronizar(); const dentro = document.documentElement.classList.contains('az1519'); const g = g1519(); Ambiente._id = null; Fundo1519.sincronizar(); return { antes, dentro, g, depois: document.documentElement.classList.contains('az1519') }; });
  chk('a7 · a Falco fica de fora: no ambiente Falco a camada se desliga sozinha (classe removida e g1519() = false) e volta no ambiente da Esposende', falco.antes === true && falco.dentro === false && falco.g === false && falco.depois === true, falco);
  await p.evaluate(() => Tema.aplicar('diurno')); await p.screenshot({ path: path.join(os.tmpdir(), 'v1519_diurno.png') });

  /* ===================================================== c · DIGEST (Master) ===================================================== */
  console.log('\n=== c · Digest Executivo do Dia (Master: visão da empresa) ===');
  await p.evaluate(() => { App.ir('inicio'); }); await p.waitForSelector('#dg1519', { timeout: 40000 }).catch(() => { });
  const cartao = () => p.evaluate(() => { const e = document.getElementById('dg1519'); return e ? { modo: e.dataset.modo, txt: e.innerText, itens: [...e.querySelectorAll('li')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), botoes: [...e.querySelectorAll('button')].map(x => x.textContent.trim()), topo: e.getBoundingClientRect().top, mainTop: (document.querySelector('#main') || document.body).getBoundingClientRect().top } : null; });
  const cM = await cartao();
  chk('c1 · o cartão "Resumo do dia" aparece no topo da Tela Inicial para o Master, em modo gestor ("visão da empresa")', !!cM && cM.modo === 'gestor' && /Resumo do dia/.test(cM.txt) && /visão da empresa/.test(cM.txt), cM);
  const J = cM ? cM.itens.join(' | ') : '';
  chk('c2 · Master: contratos (1 na Zona Vermelha e 1 na janela da renovatória), seguros (1 expirada e 1 a vencer em 30 dias) e faltas de caixa em análise (3 registros · R$ 275,50)', /Contratos de locação: .*1 na Zona Vermelha.*1 na janela da renovatória/.test(J) && /Seguros: 1 apólice expirada · 1 vence em até 30 dias/.test(J) && /Faltas de caixa em análise \(\d{4}\): 3 registros · R\$ 275,50/.test(J), J);
  chk('c3 · Master: prestação de viagem vencida (1) e pedido de Liberação Remota aguardando decisão (1)', /Viagens: 1 prestação de contas vencida/.test(J) && /Liberação Remota: 1 pedido aguardando a sua decisão/.test(J), J);
  chk('c4 · botões "Analisar no Assistente" e "Fechar" e um "Abrir" por item; o cartão fica ACIMA do conteúdo da Tela Inicial', !!cM && cM.botoes.includes('Analisar no Assistente') && cM.botoes.includes('Fechar') && cM.botoes.filter(x => x === 'Abrir').length === cM.itens.length, cM && cM.botoes);
  const chave = await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('digest1519:')));
  chk('c5 · o dia foi marcado no localStorage UMA vez, com a chave por pessoa e por data: digest1519:<usuário>:<AAAA-MM-DD>', chave.length === 1 && new RegExp('^digest1519:[^:]+:' + new Date().toISOString().slice(0, 4) + '-\\d\\d-\\d\\d$').test(chave[0]), chave);
  await p.waitForTimeout(6000);
  const ON_SET = new Set(API.slice(t0).map(x => norm(x.k))), extras = [...ON_SET].filter(k => !OFF_SET.has(k));
  chk('c6 · ZERO consultas extras: tudo o que o painel pediu ao servidor com a flag ligada (login, Tela Inicial e cartão) já era pedido com a flag desligada — nenhum endpoint novo', extras.length === 0, extras);
  const marca1 = API.length;
  await p.click('#dg1519 [data-a="dg19-analisar"]'); await p.waitForSelector('.av-painel:not([hidden])', { timeout: 20000 }); await p.waitForFunction(() => document.querySelectorAll('.av-m.av-bot').length > 0, null, { timeout: 15000 }); await p.waitForTimeout(500);
  const ultimaBot = await M.ultima();
  chk('c7 · "Analisar no Assistente" abre o chat e já traz o resumo executivo das pendências (texto pronto, sem tocar na rede)', /RESUMO EXECUTIVO|resumo|pendência/i.test(ultimaBot.txt) && ultimaBot.tipo === 'texto' && API.slice(marca1).filter(x => !/mudancas|saude|docs\?caminho=sistema|usuarios/.test(x.k)).length === 0, { t: ultimaBot.tipo, txt: ultimaBot.txt.slice(0, 200), api: API.slice(marca1).map(x => x.k) });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.click('#dg1519 [data-a="dg19-fechar"]'); await p.waitForTimeout(300);
  chk('c8 · "Fechar" tira o cartão da tela (e ele não volta ao redesenhar a Tela Inicial)', await p.evaluate(() => { App.render(); return !document.getElementById('dg1519'); }));
  const apiAntesF5 = API.length; await M.entrar('529.982.247-25', ['NovaSenha9X', SENHA, 'Temp2026Ab']); await M.pronto(COLS); await p.evaluate(() => { App.ir('inicio'); }); await p.waitForTimeout(3500);
  chk('c9 · F5 no mesmo dia NÃO repete o cartão (a marca do dia está no localStorage) e continua uma só chave', await p.evaluate(() => !document.getElementById('dg1519') && Object.keys(localStorage).filter(k => k.startsWith('digest1519:')).length === 1));
  const novoDia = await p.evaluate(() => { const k = Object.keys(localStorage).find(x => x.startsWith('digest1519:')); localStorage.removeItem(k); return k; });
  await M.entrar('529.982.247-25', ['NovaSenha9X', SENHA, 'Temp2026Ab']); await M.pronto(COLS); await p.evaluate(() => { App.ir('inicio'); }); await p.waitForSelector('#dg1519', { timeout: 40000 }).catch(() => { });
  chk('c10 · "outro dia" (marca do dia apagada) → o cartão volta uma vez e marca a mesma chave de novo — é a data que controla, não a sessão', await p.evaluate(() => !!document.getElementById('dg1519')) && (await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('digest1519:')))).includes(novoDia), novoDia);
  await p.click('#dg1519 [data-a="dg19-fechar"]').catch(() => { });

  /* ===================================================== b · PAINEL DO DRIVE (Master) ===================================================== */
  console.log('\n=== b · Painel de Saúde do Google Drive + migração sob demanda (Master, em Backup e dados) ===');
  await semearAnexos(20); drive.arquivos.clear(); drive.envios = 0; drive.atraso = 120;
  const base = await contagem(), hist = (await pool.query("SELECT count(*)::int AS n FROM painel_backups_historico")).rows[0].n;
  chk('b1 · semente: 20 anexos legados + 2 recentes aguardando + 1 já no Drive + 1 incompleto; 2 pontos de backup (1 com cópia no Drive)', base.leg === 20 && base.rec === 2 && base.drive === 1, base);
  const g0 = API.filter(x => /api\/armazenamento/.test(x.k)).length;
  await p.evaluate(() => { App.ir('menu'); }); await p.waitForTimeout(150); await p.evaluate(() => { App.ir('backup'); });
  await p.waitForSelector('#arm1519 .arm-kpi', { timeout: 20000 }).catch(() => { });
  const kp = await p.evaluate(() => ({ kpis: [...document.querySelectorAll('#arm1519 .arm-kpi')].map(x => ({ n: x.querySelector('b').textContent.trim(), r: x.querySelector('span').textContent.trim() })), txt: document.getElementById('arm1519')?.innerText || '', pill: !!document.querySelector('#arm1519 h2 .pill'), antesDe: !!(document.getElementById('arm1519')?.nextElementSibling && /Rotina recomendada/.test(document.getElementById('arm1519').nextElementSibling.innerText)) }));
  chk('b2 · Backup e dados mostra o bloco "Armazenamento Híbrido (Google Drive × PostgreSQL)" com a etiqueta "só Master", logo acima da "Rotina recomendada"', /Armazenamento Híbrido \(Google Drive × PostgreSQL\)/.test(kp.txt) && /só Master/.test(kp.txt) && kp.antesDe, kp.txt.slice(0, 200));
  chk('b3 · contadores = banco: Drive 1 · Legados 20 · recentes 2 · backups com cópia no Drive 1 · pontos só no PostgreSQL = total − 1', kp.kpis.length === 5 && kp.kpis[0].n === '1' && kp.kpis[1].n === '20' && kp.kpis[2].n === '2' && kp.kpis[3].n === '1' && kp.kpis[4].n === String(hist - 1) && /Legados/.test(kp.kpis[1].r), { kpis: kp.kpis, hist });
  chk('b4 · estado da ponte e da migração: modo Google Drive (STORAGE_DRIVER), pasta do cliente "Esposende", migração automática (STORAGE_MIGRAR_ANTIGOS) DESLIGADA, rotina noturna 03:30 UTC', /STORAGE_DRIVER/.test(kp.txt) && /Google Drive/.test(kp.txt) && /Esposende/.test(kp.txt) && /STORAGE_MIGRAR_ANTIGOS/.test(kp.txt) && /desligada/.test(kp.txt) && /03:30 UTC/.test(kp.txt), kp.txt);
  const html = await p.evaluate(() => document.documentElement.outerHTML);
  chk('b5 · nada secreto na tela: nem a chave do Drive, nem o endereço do Apps Script (127.0.0.1:8896), nem STORAGE_SECRET/STORAGE_WEBHOOK_URL', !html.includes(SEGREDO) && !/127\.0\.0\.1:8896|script\.google|STORAGE_SECRET|STORAGE_WEBHOOK/.test(html), 'vazou');
  const g1 = API.filter(x => /api\/armazenamento/.test(x.k)).length - g0;
  await p.waitForTimeout(9000); const g2 = API.filter(x => /api\/armazenamento/.test(x.k)).length - g0;
  chk('b6 · SEM polling: abrir Backup e dados fez UMA leitura (GET /api/armazenamento) e, 9 s depois, continua uma só', g1 === 1 && g2 === 1, { g1, g2 });
  await p.click('#arm1519 [data-a="arm19-atualizar"]'); await p.waitForTimeout(1200);
  chk('b7 · "Atualizar" faz mais UMA leitura e só ela; sair e voltar para a tela lê de novo (uma por visita)', API.filter(x => /api\/armazenamento/.test(x.k)).length - g0 === 2 && await (async () => { await p.evaluate(() => { App.ir('menu'); }); await p.waitForTimeout(150); await p.evaluate(() => { App.ir('backup'); }); await p.waitForSelector('#arm1519 .arm-kpi', { timeout: 15000 }); await p.waitForTimeout(800); return API.filter(x => /api\/armazenamento/.test(x.k)).length - g0 === 3; })());

  /* ---- API: 401 sem sessão, resposta sem segredos ---- */
  const semSessao = await fetch(U + 'api/armazenamento'), semSessaoP = await fetch(U + 'api/armazenamento/migrar', { method: 'POST', body: '{}' });
  chk('b8 · servidor: sem sessão → 401 em GET /api/armazenamento e recusa (401/403) em POST /api/armazenamento/migrar; nada é migrado', semSessao.status === 401 && [401, 403].includes(semSessaoP.status) && (await contagem()).leg === 20, [semSessao.status, semSessaoP.status]);
  const corpo = await p.evaluate(async () => { const r = await Cloud.base._req('GET', '/api/armazenamento'); return JSON.stringify(r); });
  chk('b9 · a resposta do servidor só tem o ESTADO PÚBLICO da ponte: sem chave, sem endereço do Apps Script, sem URL do Drive (drive_url) e sem nomes de arquivo', !corpo.includes(SEGREDO) && !/127\.0\.0\.1|script\.google|drive\.google|webhook|secret|drive_url|\.pdf/i.test(corpo) && JSON.parse(corpo).ponte.pasta === 'Esposende', corpo.slice(0, 300));

  /* ---- clique duplo: duas rodadas simultâneas não duplicam envio ---- */
  const dup = await p.evaluate(async () => { const f = () => Cloud.base._req('POST', '/api/armazenamento/migrar', { limite: 4 }); const [a, c] = await Promise.all([f(), f()]); return [a, c]; });
  const enviadosDup = drive.envios, aposDup = await contagem();
  chk('b10 · clique duplo (duas rodadas ao mesmo tempo): uma roda e a outra responde "ocupado"; nenhum arquivo é enviado duas vezes ao Drive', dup.filter(x => x.ocupado === true).length === 1 && dup.some(x => x.migrados > 0) && enviadosDup === dup.reduce((s, x) => s + (x.migrados || 0), 0) && aposDup.drive === 1 + enviadosDup, { dup, enviadosDup, aposDup });
  chk('b11 · a rodada manual leva os LEGADOS primeiro (sem pasta → subpasta Legados) mesmo com a migração automática desligada, e só apaga as partes do PostgreSQL de quem o Drive confirmou', [...drive.arquivos.values()].every(a => a.subpasta === 'Legados') && aposDup.partes === (await pool.query("SELECT count(*)::int AS n FROM arquivo_partes WHERE arquivo_id LIKE 'T19-%' AND arquivo_id <> 'T19-I01'")).rows[0].n && aposDup.leg === 20 - enviadosDup, { aposDup, subs: [...new Set([...drive.arquivos.values()].map(a => a.subpasta))] });

  /* ---- migração pelo botão, com barra de progresso ---- */
  await p.click('#arm1519 [data-a="arm19-atualizar"]'); await p.waitForTimeout(1000);
  const pend0 = await p.evaluate(() => Armazenamento1519.ui.dados.anexos.legados.n + Armazenamento1519.ui.dados.anexos.recentes.n);
  const apiAntes = API.length;
  await p.click('#arm1519 [data-a="arm19-migrar"]'); await p.waitForSelector('#modais .overlay button', { timeout: 10000 });
  const pedido = await p.evaluate(() => document.querySelector('#modais .overlay').innerText);
  chk('b12 · o botão "Migrar lote de legados agora" pede confirmação e explica: o arquivo só sai do PostgreSQL depois que o Drive confirma; o que falhar continua onde está; dá para parar', /Migrar lote de legados agora/.test(pedido) && /só sai do PostgreSQL depois que o Drive confirma/.test(pedido) && /continua onde está/.test(pedido) && /parar/i.test(pedido), pedido.slice(0, 400));
  const progresso = [];
  await p.evaluate(() => { const bt = [...document.querySelectorAll('#modais .overlay button')].filter(x => !/cancelar|✕|fechar/i.test(x.textContent)); bt.at(-1).click(); });
  let viuParar = false, viuBarra = false;
  for (let i = 0; i < 400; i++) { const s = await p.evaluate(() => ({ barra: document.querySelector('#arm1519 .arm-barra')?.getAttribute('aria-valuenow'), parar: !!document.querySelector('#arm1519 [data-a="arm19-parar"]'), msg: document.querySelector('#arm1519 .arm-prog b')?.textContent || '' })); if (s.barra != null) { viuBarra = true; progresso.push(Number(s.barra)); } if (s.parar) viuParar = true; if (/Concluída|Interrompida|Parada/.test(s.msg)) break; await p.waitForTimeout(100); }
  await p.waitForTimeout(1500);
  const fimMig = await p.evaluate(() => ({ msg: document.querySelector('#arm1519 .arm-prog')?.innerText || '', kpis: [...document.querySelectorAll('#arm1519 .arm-kpi b')].map(x => x.textContent.trim()), toast: [...document.querySelectorAll('.toast, #toasts *')].map(x => x.textContent).join(' ') }));
  const apos = await contagem();
  chk('b13 · com 20+ pendentes a migração roda em RODADAS (limite 8): a barra de progresso aparece, o valor só cresce até 100% e o botão "Parar após esta rodada" fica disponível durante a execução', viuBarra && viuParar && progresso.length >= 2 && progresso.every((v, i) => i === 0 || v >= progresso[i - 1]) && progresso.at(-1) === 100, { progresso: progresso.slice(0, 30), viuParar });
  chk('b14 · resultado: todos os ' + pend0 + ' pendentes foram para o Drive (legados → Legados; recentes → Contratos/Viagens), as partes saíram do PostgreSQL e os contadores da tela caem a 0 / 0', apos.leg === 0 && apos.rec === 0 && apos.drive === 1 + 22 && apos.partes === 0 && fimMig.kpis[1] === '0' && fimMig.kpis[2] === '0' && /Concluída/.test(fimMig.msg) && drive.arquivos.size === 22 && new Set([...drive.arquivos.values()].map(a => a.subpasta)).has('Legados') && [...drive.arquivos.values()].some(a => a.subpasta === 'Contratos'), { apos, kpis: fimMig.kpis, msg: fimMig.msg.slice(0, 120), drive: drive.arquivos.size });
  const bytesOk = [...drive.arquivos.values()].every(a => /^conteudo-fict/.test(a.bytes.toString('utf8')));
  chk('b15 · o conteúdo que chegou ao Drive é o do arquivo (SHA-256 conferido pelo servidor) e a auditoria registrou a migração (Backup e dados › "Migrar lote de legados para o Google Drive")', bytesOk && Number(psql("SELECT count(*) FROM documentos WHERE dados::text LIKE '%Migrar lote de legados para o Google Drive%'")) >= 1, 'auditoria');
  const apiMig = API.slice(apiAntes).filter(x => /api\/armazenamento\/migrar/.test(x.k));
  chk('b16 · a migração só fala com /api/armazenamento (rodadas POST + uma releitura dos contadores no fim) — nenhuma escrita em /api/docs', apiMig.length >= 3 && apiMig.every(x => x.m === 'POST') && !API.slice(apiAntes).some(x => x.m !== 'GET' && !/api\/armazenamento\/migrar|auditoria|\/docs\/lote|mudancas|presenca/.test(x.k)), { rodadas: apiMig.length, outras: API.slice(apiAntes).filter(x => x.m !== 'GET').map(x => x.k) });

  /* ---- Drive fora do ar: o anexo continua seguro no PostgreSQL ---- */
  await anexo('T19-F01', { idadeMin: 200 }); await anexo('T19-F02', { idadeMin: 201 }); drive.modo = 'fora';
  await p.click('#arm1519 [data-a="arm19-atualizar"]'); await p.waitForTimeout(1200);
  await p.click('#arm1519 [data-a="arm19-migrar"]'); await p.waitForSelector('#modais .overlay button', { timeout: 10000 });
  await p.evaluate(() => { const bt = [...document.querySelectorAll('#modais .overlay button')].filter(x => !/cancelar|✕|fechar/i.test(x.textContent)); bt.at(-1).click(); });
  await p.waitForFunction(() => /A migração parou|Concluída|Interrompida/.test(document.getElementById('arm1519')?.innerText || ''), null, { timeout: 40000 }).catch(() => { });
  const fora = await p.evaluate(() => document.getElementById('arm1519').innerText), cfora = await contagem();
  chk('b17 · Drive fora do ar: a tela avisa "A migração parou", os 2 arquivos continuam no PostgreSQL COM as partes (nada se perde) e nada novo chega ao Drive', /A migração parou|Interrompida/.test(fora) && cfora.leg === 2 && cfora.partes === 2 && drive.arquivos.size === 22, { fora: fora.slice(0, 300), cfora });
  drive.modo = 'ok'; drive.atraso = 0;
  await p.click('#arm1519 [data-a="arm19-atualizar"]'); await p.waitForTimeout(1200);
  await p.click('#arm1519 [data-a="arm19-migrar"]'); await p.waitForSelector('#modais .overlay button', { timeout: 10000 });
  await p.evaluate(() => { const bt = [...document.querySelectorAll('#modais .overlay button')].filter(x => !/cancelar|✕|fechar/i.test(x.textContent)); bt.at(-1).click(); });
  await p.waitForFunction(() => /Concluída/.test(document.getElementById('arm1519')?.innerText || ''), null, { timeout: 40000 }).catch(() => { });
  const volta = await contagem();
  chk('b18 · Drive de volta: a mesma ação conclui, os 2 arquivos sobem e as partes saem do PostgreSQL', volta.leg === 0 && volta.partes === 0 && drive.arquivos.size === 24, { volta, n: drive.arquivos.size });
  /* só quem é Master vê o botão: sem pendência ele fica desabilitado */
  chk('b19 · sem pendências o botão "Migrar lote de legados agora" fica DESABILITADO (não há o que migrar)', await p.evaluate(() => { const b = document.querySelector('#arm1519 [data-a="arm19-migrar"]'); return !!b && b.disabled; }));
  await p.screenshot({ path: path.join(os.tmpdir(), 'v1519_drive.png') });

  /* ===================================================== d · ASSISTENTE 2.0 (Master) ===================================================== */
  console.log('\n=== d · Assistente Executor 2.0: autocomplete + cruzamentos gerenciais no painel real ===');
  await p.evaluate(() => { App.ir('inicio'); }); await p.waitForTimeout(500);
  await M.abrirAssist();
  const chipsD = await p.evaluate(() => [...document.querySelectorAll('.av-chips button')].map(x => x.textContent.trim()));
  chk('d1 · com a flag ligada o cabeçalho anuncia a v15.19 e os chips novos aparecem ("Ranking de ocupação das lojas", "Resumo de adquirentes e custo de POS por loja")', /v15\.(19|20)/.test(await M.painelTxt()) && ['Ranking de ocupação das lojas', 'Resumo de adquirentes e custo de POS por loja'].every(x => chipsD.includes(x)), chipsD);
  const sugTxt = () => p.evaluate(() => [...document.querySelectorAll('.av-sug .av-sug-i')].map(x => x.textContent.trim()));
  await p.fill('.av-form input', 'lo'); await p.waitForTimeout(250);
  const dois = await p.evaluate(() => !document.querySelector('.av-sug') || document.querySelector('.av-sug').hidden);
  await p.fill('.av-form input', 'loja'); await p.waitForTimeout(250);
  const s1 = await sugTxt(), listbox = await p.evaluate(() => ({ role: document.querySelector('.av-sug').getAttribute('role'), exp: document.querySelector('.av-form input').getAttribute('aria-expanded'), ops: [...document.querySelectorAll('.av-sug .av-sug-i')].every(x => x.getAttribute('role') === 'option') }));
  chk('d2 · autocomplete: com 2 letras nada aparece; "loja" lista as lojas ativas (91–94, nunca a inativa 95) num listbox acessível (role=listbox/option, aria-expanded=true)', dois && s1.length === 4 && s1.every(x => /^Loja 9[1-4] · /.test(x)) && listbox.role === 'listbox' && listbox.exp === 'true' && listbox.ops, { s1, listbox });
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(100);
  const marcado = await p.evaluate(() => document.querySelector('.av-sug .av-sug-on')?.textContent.trim());
  await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  const campo = await p.inputValue('.av-form input'), nMsgs = await p.evaluate(() => document.querySelectorAll('.av-m.av-eu').length);
  chk('d3 · setas navegam, Enter ESCOLHE (preenche o campo com a pergunta pronta) e NÃO envia; a lista fecha; quem envia é a pessoa', !!marcado && /^Loja 92 · /.test(marcado) && campo.length > 3 && nMsgs === 0 && await p.evaluate(() => document.querySelector('.av-sug').hidden), { marcado, campo, nMsgs });
  await p.fill('.av-form input', 'cto'); await p.waitForTimeout(250); const sCto = await sugTxt();
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  chk('d4 · "cto" sugere os comandos prontos de CTO; Esc com a lista aberta fecha SÓ a lista (o painel do assistente continua aberto); um segundo Esc fecha o painel', sCto.some(x => /CTO/.test(x)) && await p.evaluate(() => document.querySelector('.av-sug').hidden && !document.querySelector('.av-painel').hidden) && await (async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(250); return p.evaluate(() => document.querySelector('.av-painel').hidden); })(), sCto);
  await M.abrirAssist(); await p.fill('.av-form input', 'cobrar'); await p.waitForTimeout(250);
  await p.click('.av-sug .av-sug-i'); await p.waitForTimeout(150);
  chk('d5 · clicar numa sugestão preenche o campo (sem enviar); digitar "cobrar" mostra as cobranças prontas', /Cobrar/.test(await p.inputValue('.av-form input')) && (await p.evaluate(() => document.querySelectorAll('.av-m.av-eu').length)) === 0);
  await p.fill('.av-form input', '');

  /* ---- CTO × Faturamento ---- */
  await p.evaluate(() => { App.ir('lojas'); }); await p.waitForTimeout(900);
  await M.pronto(['lojas', 'contratos_locacao']);
  const quieto = new Set(); await p.waitForTimeout(500); let marca = API.length;
  const POLL = /^GET \/api\/(mudancas|saude|ambientes\/[a-z]+\/docs\?colecao=usuarios|docs\?caminho=sistema|docs\?colecao=seguros_vigencia)/;
  const novas = i0 => API.slice(i0).filter(x => !POLL.test(x.k) && !/auditoria|\/docs\/lote/.test(x.k));
  await M.perguntar('Quais lojas têm CTO acima de 15% do faturamento?'); u = await M.ultima(); let tb = await M.tabela();
  chk('d6 · "CTO acima de 15%" no painel real → tabela com a loja 91 (CTO 19,0% = (R$ 30.000 + 4.000 + 2.000 de ocupação + água e energia R$ 2.000) ÷ R$ 200.000), com os filtros descritos', u.tipo === 'tabela' && tb.linhas.length === 1 && /^91\b/.test(tb.linhas[0][0]) && /19,0%/.test(tb.linhas[0].join(' ')) && /acima de 15,0%/.test(u.txt), { tb, u: u.txt.slice(0, 200) });
  await M.perguntar('Ranking de ocupação das lojas'); u = await M.ultima(); tb = await M.tabela();
  const iC = tb.cab.indexOf('CTO ÷ faturamento'), cto = Object.fromEntries(tb.linhas.map(l => [l[0].split(' ')[0], l[iC]]));
  chk('d7 · "Ranking de ocupação": 91 = 19,0% · 94 = 14,0% · 93 = 10,0%; a loja 92 (sem faturamento cadastrado) aparece SEM percentual; a inativa 95 fica de fora', cto['91'] === '19,0%' && cto['94'] === '14,0%' && cto['93'] === '10,0%' && !/%/.test(cto['92'] || '%') && !('95' in cto) && Object.keys(cto)[0] === '91', cto);
  const pillTons = await p.evaluate(() => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); return [...m.querySelectorAll('.av-pill')].map(x => [...x.classList].find(c => /^av-(ok|warn|bad|neutral)$/.test(c)) + '|' + getComputedStyle(x).backgroundColor); });
  chk('d8 · farol do CTO nas células: 10,0% verde · 14,0% âmbar · 19,0% vermelho, com cores computadas diferentes entre si', ['av-ok', 'av-warn', 'av-bad'].every(k => pillTons.some(t => t.startsWith(k))) && new Set(pillTons.map(t => t.split('|')[1])).size >= 3, pillTons);
  const csv1 = await M.baixar('.av-m.av-bot:last-child [data-av-exp="csv"]'), txt1 = csv1.buf.toString('utf8');
  chk('d9 · "Baixar CSV": BOM UTF-8, separador ";", CRLF, cabeçalho do cruzamento e as lojas na ordem da tela; sem CPF, salário, EC ou CNPJ', csv1.buf[0] === 0xEF && csv1.buf[1] === 0xBB && csv1.buf[2] === 0xBF && /^﻿Código;Loja;UF;Faturamento médio \(R\$\);Ocupação \(R\$\);CTO ÷ faturamento \(%\);Aluguel de POS \(R\$\);CTO c\/ POS ÷ faturamento \(%\)\r\n91;/.test(txt1) && !/\d{3}\.\d{3}\.\d{3}-\d{2}|1234567|7654321|\d{2}\.\d{3}\.\d{3}\/\d{4}/.test(txt1) && /\.csv$/.test(csv1.nome), { nome: csv1.nome, txt1: txt1.slice(0, 300) });
  await p.click('.av-m.av-bot:last-child [data-av-exp="pdf"]'); await p.waitForSelector('iframe.prev-folha', { timeout: 20000 }); await p.waitForTimeout(1200);
  const prev = await p.evaluate(() => { const d = document.querySelector('iframe.prev-folha').contentDocument; return { pills: [...d.querySelectorAll('.tp-pill')].map(x => { const cs = d.defaultView.getComputedStyle(x); return { bg: cs.backgroundColor, pca: cs.getPropertyValue('print-color-adjust') || cs.getPropertyValue('-webkit-print-color-adjust') }; }), titulo: d.body.innerText.slice(0, 200), linhas: d.querySelectorAll('table.tp-rel tbody tr').length, legenda: !!d.querySelector('.tp-legenda') }; });
  const rgb = h => { const n = parseInt(h, 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
  chk('d10 · "Gerar PDF A4": prévia A4 do painel com o relatório CTO × Faturamento (4 lojas) e as pílulas de farol nas cores do PDF (verde #CDEFD9, âmbar #FFE6A3, vermelho #F9CFCF) com print-color-adjust: exact', prev.linhas === 4 && /CTO × Faturamento/.test(prev.titulo) && prev.pills.some(x => x.bg === rgb('CDEFD9')) && prev.pills.some(x => x.bg === rgb('FFE6A3')) && prev.pills.some(x => x.bg === rgb('F9CFCF')) && prev.pills.every(x => x.pca === 'exact'), prev);
  if (LIB && fs.existsSync(path.join(LIB, 'html2canvas.min.js'))) {
    const pdf = await M.baixar('#modais button:has-text("Baixar PDF")');
    const info = execFileSync('pdfinfo', [pdf.f]).toString(), tam = info.match(/Page size:\s+([\d.]+) x ([\d.]+)/);
    const base = pdf.f.replace(/\.pdf$/, ''); execFileSync('pdftoppm', ['-r', '70', '-png', '-f', '1', '-l', '1', pdf.f, base]); const png = fs.readdirSync(os.tmpdir()).find(x => x.startsWith(path.basename(base)) && x.endsWith('.png'));
    const py = `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB'); px=im.load(); w,h=im.size\ndef perto(c,a,t=14): return all(abs(c[i]-a[i])<=t for i in range(3))\nalvos={'verde':(0xCD,0xEF,0xD9),'ambar':(0xFF,0xE6,0xA3),'vermelho':(0xF9,0xCF,0xCF)}\nout={k:0 for k in alvos}\nfor y in range(h):\n  for x in range(w):\n    c=px[x,y]\n    for k,a in alvos.items():\n      if perto(c,a): out[k]+=1\nprint(out)`;
    fs.writeFileSync(path.join(os.tmpdir(), 'pix1519.py'), py); const pix = execFileSync('python3', ['-I', path.join(os.tmpdir(), 'pix1519.py'), path.join(os.tmpdir(), png)]).toString().trim();
    const o = eval('(' + pix.replace(/'/g, '"').replace(/(\w+):/g, '"$1":') + ')'), w = tam ? Number(tam[1]) : 0, h = tam ? Number(tam[2]) : 0, a4 = (x, y) => Math.abs(x - 595.3) < 3 && Math.abs(y - 841.9) < 3;
    chk('d11 · o PDF BAIXADO é A4 (595 × 842 pt, em pé ou deitado) e, rasterizado, tem pixels verdes, âmbar e vermelhos do farol do CTO', (a4(w, h) || a4(h, w)) && o.verde > 30 && o.ambar > 30 && o.vermelho > 30 && /\.pdf$/.test(pdf.nome), { tam: tam && tam[0], pix, nome: pdf.nome });
  } else console.log('aviso · PDFLIBS não informado: a conferência do PDF baixado (d11) foi pulada');
  await M.fechaModais();
  const rede1 = novas(marca);
  chk('d12 · consultas de CTO, ordenação, CSV e PDF: ZERO chamadas novas às Netlify Functions (além da sincronização do painel e do registro de auditoria da exportação)', rede1.length === 0, rede1.map(x => x.k));

  /* ---- Risco Operacional Consolidado ---- */
  marca = API.length;
  await M.perguntar('Lojas com maior risco operacional'); u = await M.ultima(); tb = await M.tabela();
  const iR = tb.cab.indexOf('Risco (0–100)'), iN = tb.cab.indexOf('Nível'), iF = tb.cab.indexOf('Faltas (R$)'), iD = tb.cab.indexOf('DVC (R$)'), iE = tb.cab.indexOf('DVC por erro operacional (nº)');
  const r93 = tb.linhas.find(l => /^93\b/.test(l[0])), r91 = tb.linhas.find(l => /^91\b/.test(l[0])), r94 = tb.linhas.find(l => /^94\b/.test(l[0]));
  chk('d13 · Risco Operacional: loja 93 em 1º (3 faltas lançadas = R$ 250,50 (a justificada também é falta lançada) · 1 DVC de R$ 120,00 por erro operacional), loja 91 com DVC de R$ 80,00 e loja 94 com 1 falta de R$ 45,00; colunas de IEO presentes; só dados do mês atual', u.tipo === 'tabela' && !!r93 && /^93\b/.test(tb.linhas[0][0]) && r93[iF] === 'R$ 250,50' && r93[iD] === 'R$ 120,00' && r93[iE] === '1' && !!r91 && r91[iD] === 'R$ 80,00' && !!r94 && r94[iF] === 'R$ 45,00' && tb.cab.includes('IEO · pontos') && tb.cab.includes('IEO · zona') && r93[iR] !== undefined && ['Alto', 'Médio', 'Baixo'].includes(r93[iN]), { tb: tb.linhas.map(l => l.join('|')), cab: tb.cab });
  chk('d14 · o DVC de 2 meses atrás (R$ 50,00 da loja 93) NÃO entra no mês atual e entra em "últimos 3 meses" — o período é respeitado', !tb.linhas.some(l => /R\$ 170,00/.test(l.join(' '))) && await (async () => { await M.perguntar('Ranking de faltas de caixa e DVC por loja nos últimos 3 meses'); const t2 = await M.tabela(); const l = t2.linhas.find(x => /^93\b/.test(x[0])); return !!l && l[t2.cab.indexOf('DVC (R$)')] === 'R$ 170,00'; })(), tb.linhas.map(l => l.join('|')));
  const csvR = await M.baixar('.av-m.av-bot:last-child [data-av-exp="csv"]'), txtR = csvR.buf.toString('utf8');
  chk('d15 · CSV do risco: cabeçalho com Risco (0–100) e Nível, uma linha por loja e SEM dado de cliente (o espelho do IEO não traz nome nem CPF do cliente)', /^﻿Código;Loja;UF;Faltas \(nº\);Faltas \(R\$\);DVC \(nº\);DVC \(R\$\);DVC por erro operacional \(nº\);IEO · pontos;IEO · zona;Risco \(0–100\);Nível\r\n/.test(txtR) && txtR.trim().split('\r\n').length >= 4 && !/\d{3}\.\d{3}\.\d{3}-\d{2}/.test(txtR), txtR.slice(0, 300));
  chk('d16 · o aviso do risco declara que é uma ORDENAÇÃO do assistente (40% faltas · 30% DVC · 30% IEO), não um índice oficial', await p.evaluate(() => /ordenação do assistente, não um índice oficial/.test([...document.querySelectorAll('.av-m.av-bot')].at(-2).innerText + [...document.querySelectorAll('.av-m.av-bot')].at(-3).innerText)), 'aviso');

  /* ---- Adquirentes / POS ---- */
  marca = API.length;
  await M.perguntar('Resumo de adquirentes e custo de POS por loja'); u = await M.ultima(); tb = await M.tabela();
  const iAdq = tb.cab.indexOf('Adquirentes'), iPosC = tb.cab.indexOf('Custo de POS/mês (R$)');
  chk('d17 · Adquirentes/POS: 3 lojas (91: CIELO 2 POS = R$ 300,00 · 93: REDE 1 POS = R$ 100,00 · 94: CIELO 3 POS = R$ 360,00), resumo por adquirente (CIELO 5 POS · R$ 660,00; REDE 1 POS · R$ 100,00) e NENHUM número de EC na tela', u.tipo === 'tabela' && tb.linhas.length === 3 && tb.linhas.find(l => /^91\b/.test(l[0]))[iPosC] === 'R$ 300,00' && tb.linhas.find(l => /^93\b/.test(l[0]))[iPosC] === 'R$ 100,00' && tb.linhas.find(l => /^94\b/.test(l[0]))[iPosC] === 'R$ 360,00' && /CIELO: 5 POS · R\$ 660,00/.test(u.txt) && /REDE: 1 POS · R\$ 100,00/.test(u.txt) && !/1234567|7654321/.test(await M.painelTxt()) && tb.linhas.every(l => /CIELO|REDE/.test(l[iAdq])), { tb, txt: u.txt.slice(0, 300) });
  const csvP = await M.baixar('.av-m.av-bot:last-child [data-av-exp="csv"]');
  chk('d18 · CSV de POS sem EC, TEF nem CNPJ', !/1234567|7654321|\d{2}\.\d{3}\.\d{3}\/\d{4}/.test(csvP.buf.toString('utf8')) && /Custo de POS\/mês/.test(csvP.buf.toString('utf8')));
  /* Divergências de repasse: a auditoria precisa estar carregada; o assistente nunca busca nada sozinho */
  const carregada = await p.evaluate(() => ['adq_auditorias', 'adq_excecoes', 'lojas'].every(c => Repo.prontas.has(c)));
  marca = API.length;
  await M.perguntar('Divergências de repasse no mês'); u = await M.ultima();
  if (!carregada) {
    chk('d19a · auditoria ainda não carregada: o assistente AVISA ("abra Conciliação … uma vez") e não faz nenhuma chamada ao servidor', ['aguarde', 'bloqueado'].includes(u.tipo) && /Auditoria de Adquirentes/.test(u.txt) && novas(marca).length === 0, { t: u.tipo, txt: u.txt.slice(0, 200), api: novas(marca).map(x => x.k) });
    await p.evaluate(() => { Retaguarda.ui.adq.mes = ''; App.ir('retaguarda'); }); await p.waitForTimeout(1500); await M.pronto(['adq_auditorias', 'adq_excecoes', 'lojas']);
    await M.perguntar('Divergências de repasse no mês'); u = await M.ultima();
  }
  tb = await M.tabela();
  chk('d19 · Divergências de repasse no mês (' + MES_ANT + ', a última auditoria): 3 linhas — GETNET repasse não creditado R$ 1.000,00 · GETNET taxa R$ 200,50 (loja 93) · STONE taxa R$ 120,00 (loja 91) — com os KPIs do mês', u.tipo === 'tabela' && tb.linhas.length === 3 && tb.linhas.some(l => /GETNET/.test(l[0]) && /1\.000,00/.test(l.join(' '))) && tb.linhas.some(l => /200,50/.test(l.join(' ')) && /93/.test(l.join(' '))) && tb.linhas.some(l => /STONE/.test(l[0]) && /120,00/.test(l.join(' '))) && /320,50/.test(u.txt) && new RegExp(MES_ANT).test(u.txt), { tb, txt: u.txt.slice(0, 300) });
  const redePOS = novas(marca);
  chk('d20 · POS e divergências: ZERO chamadas novas às Netlify Functions (tudo é calculado no navegador sobre o que o painel já tem em memória)', redePOS.length === 0, redePOS.map(x => x.k));
  await M.perguntar('Divergências de repasse em outubro de 1999'); u = await M.ultima();
  chk('d21 · mês sem auditoria → o assistente avisa e mostra os meses disponíveis, sem tabela', u.tipo === 'aguarde' && new RegExp(MES_ANT).test(u.txt) && !(await p.evaluate(() => !!document.querySelector('.av-m.av-bot:last-child .av-tabela'))), u);
  for (const [qq, k] of [['mostre o salário do gerente da loja 91', 'restrito'], ['liste colaboradores com salário acima de 5000', 'bloqueado'], ['exporte o cpf dos gerentes em csv', 'bloqueado']]) {
    await M.perguntar(qq); u = await M.ultima(); const tp = await M.painelTxt();
    chk(`d22 · LGPD: "${qq}" → ${k}; nenhuma tabela e nenhum valor sensível no chat`, ['restrito', 'bloqueado'].includes(u.tipo) && !(await p.evaluate(() => !!document.querySelector('.av-m.av-bot:last-child .av-tabela'))) && !/111\.444\.777|11144477735/.test(tp), u);
  }
  await p.keyboard.press('Escape');
  await M.fechaModais();

  /* ===================================================== c/b/d · Loja e Operacional (isolamento) ===================================================== */
  console.log('\n=== c/b/d · perfis Loja e Operacional: só a própria loja, sem Drive e sem cruzamentos gerenciais ===');
  const L = await pessoa('Loja'); await L.entrar(CPF_LOJA, [SENHA]); await L.pronto(['config', 'lojas']);
  const lp = L.p; await lp.evaluate(() => { App.ir('inicio'); }); await lp.waitForSelector('#dg1519', { timeout: 40000 }).catch(() => { });
  const cartaoL = await lp.evaluate(() => { const e = document.getElementById('dg1519'); return e ? { modo: e.dataset.modo, itens: [...e.querySelectorAll('li')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), txt: e.innerText, botoes: [...e.querySelectorAll('button')].map(x => x.textContent.trim()) } : null; });
  chk('c11 · perfil LOJA: cartão em modo "operacional" com só o que é da loja dele — 2 faltas em análise na sua loja (a falta da loja 94 NÃO entra) e 1 solicitação operacional em aberto', !!cartaoL && cartaoL.modo === 'operacional' && cartaoL.itens.some(x => /2 faltas de caixa em análise na sua loja/.test(x)) && cartaoL.itens.some(x => /1 solicitação operacional em aberto na sua loja/.test(x)), cartaoL);
  chk('c12 · LGPD no cartão da Loja: NENHUM contrato, seguro, viagem, Liberação de terceiros, valor em R$, salário ou CPF — só contagens', !!cartaoL && !/Contratos|Seguros|Viagens|Liberação Remota: \d+ pedido aguardando a sua decisão|R\$|salário|\d{3}\.\d{3}\.\d{3}-\d{2}|aluguel|apólice/i.test(cartaoL.txt), cartaoL && cartaoL.txt);
  chk('c13 · cada pessoa tem a sua marca do dia: a chave do localStorage da Loja é diferente da do Master', await lp.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('digest1519:')).length === 1), 'chaves');
  /* o assistente da Loja: sem acesso a custos, POS e Auditoria os cruzamentos saem bloqueados; o risco operacional (faltas × DVC × IEO) sai SÓ com a própria loja */
  const bloq = [];
  for (const pq of ['Ranking de ocupação das lojas', 'Resumo de adquirentes e custo de POS por loja', 'Divergências de repasse no mês']) { await L.perguntar(pq); bloq.push((await L.ultima()).tipo); }
  chk('d23 · perfil Loja: CTO, POS e divergências de repasse saem BLOQUEADOS (sem custos de ocupação, POS nem Auditoria) e nenhuma tabela é montada', bloq.every(t => t === 'bloqueado') && !(await lp.evaluate(() => !!document.querySelector('.av-m.av-bot .av-tabela'))), bloq);
  await L.perguntar('Lojas com maior risco operacional'); const lr = await L.ultima(), tbL = await L.tabela();
  chk('d24 · ALCANCE: o risco operacional do perfil Loja traz SÓ a loja dele (93); as lojas 91 e 94 — que têm DVC e faltas no banco — não aparecem, nem os valores delas (R$ 80,00 e R$ 45,00)', lr.tipo === 'tabela' && tbL.linhas.length === 1 && /^93\b/.test(tbL.linhas[0][0]) && !/TACARUNA|GARANHUNS|R\$ 80,00|R\$ 45,00/.test(lr.txt), { tbL, txt: lr.txt.slice(0, 300) });
  await L.perguntar('Faltas de caixa em análise'); const lf = await L.ultima();
  chk('d25 · ALCANCE (correção da v15.19): a pergunta rápida "Faltas de caixa em análise" do perfil Loja soma só a loja dele (2 faltas · R$ 230,50), e não a rede inteira (3 · R$ 275,50 — como respondia na v15.17/v15.18)', /2 faltas de caixa em análise em \d{4}, somando R\$\s*230,50, em 1 loja/.test(lf.txt) && !/275,50/.test(lf.txt), lf.txt.slice(0, 300));
  await L.perguntar('liste faltas de caixa em análise'); const lt = await L.tabela();
  chk('d26 · ALCANCE: a tabela de faltas em análise da Loja lista só as faltas da loja 93 (a da loja 94, R$ 45,00, fica fora)', lt.linhas.length === 2 && lt.linhas.every(l => /^93 /.test(l[0])), lt);
  await L.abrirAssist(); await lp.fill('.av-form input', 'loja'); await lp.waitForTimeout(300);
  const sugL = await lp.evaluate(() => [...document.querySelectorAll('.av-sug .av-sug-i')].map(x => x.textContent.trim()));
  chk('d27 · o autocomplete da Loja sugere só a loja dele ("Loja 93 · …"), nunca as outras', sugL.length >= 1 && sugL.filter(x => /^Loja \d+/.test(x)).every(x => /^Loja 93/.test(x)), sugL);
  await lp.fill('.av-form input', ''); await lp.keyboard.press('Escape');
  /* Drive: o perfil Loja não vê o bloco e o servidor responde 403 */
  await lp.evaluate(() => { try { App.ir('backup'); } catch { } }); await lp.waitForTimeout(1200);
  const ap = await lp.evaluate(async () => { const f = async (m, u, b) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json', ...(window.Cloud?.base?._h ? window.Cloud.base._h() : {}) }, credentials: 'include', body: b ? JSON.stringify(b) : undefined }); return r.status; }; let s1 = 0, s2 = 0; try { await Cloud.base._req('GET', '/api/armazenamento'); s1 = 200; } catch (e) { s1 = (e && (e.status || e.codigo)) || String(e && e.message || e); } try { await Cloud.base._req('POST', '/api/armazenamento/migrar', { limite: 8 }); s2 = 200; } catch (e) { s2 = (e && (e.status || e.codigo)) || String(e && e.message || e); } return { s1, s2, painel: !!document.getElementById('arm1519'), ativo: Armazenamento1519.ativo(), txt: /Armazenamento Híbrido/.test(document.body.innerText) }; });
  chk('b20 · perfil Loja: o bloco do Drive NÃO existe e Armazenamento1519.ativo() = false; o servidor recusa (GET e POST) e nada é migrado', !ap.painel && ap.ativo === false && !ap.txt && String(ap.s1).match(/403|Só o Master/) !== null && String(ap.s2).match(/403|Só o Master/) !== null && (await contagem()).leg === 0, ap);
  const O = await pessoa('Operacional'); await O.entrar(CPF_OPER, [SENHA]); await O.pronto(['config', 'lojas']);
  const op = O.p; await op.evaluate(() => { App.ir('inicio'); }); await op.waitForSelector('#dg1519', { timeout: 40000 }).catch(() => { });
  const cartaoO = await op.evaluate(() => { const e = document.getElementById('dg1519'); return e ? { modo: e.dataset.modo, itens: [...e.querySelectorAll('li')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), txt: e.innerText } : null; });
  chk('c14 · perfil OPERACIONAL (com módulos Contratos e Lojas liberados): o cartão continua operacional — só a loja 94 (1 falta em análise e 1 solicitação), sem contratos, seguros nem viagens, mesmo tendo acesso às telas', !!cartaoO && cartaoO.modo === 'operacional' && cartaoO.itens.some(x => /1 falta de caixa em análise na sua loja/.test(x)) && cartaoO.itens.some(x => /1 solicitação operacional em aberto/.test(x)) && !/Contratos de locação|Seguros:|Viagens:|R\$|apólice/i.test(cartaoO.txt), cartaoO);
  const ap2 = await op.evaluate(async () => { let s = 0; try { await Cloud.base._req('GET', '/api/armazenamento'); s = 200; } catch (e) { s = (e && (e.status || e.codigo)) || String(e && e.message || e); } return { s, painel: !!document.getElementById('arm1519'), ativo: Armazenamento1519.ativo() }; });
  chk('b21 · perfil Operacional: servidor recusa /api/armazenamento (403) e o painel não monta o bloco do Drive', !ap2.painel && !ap2.ativo && String(ap2.s).match(/403|Só o Master/) !== null, ap2);
  await O.perguntar('Ranking de ocupação das lojas'); const oc = await O.ultima(); const tbO = oc.tipo === 'tabela' ? await O.tabela() : null;
  chk('d28 · perfil Operacional da loja 94: o ranking de ocupação (CTO) vem só com a loja 94 — ou bloqueado se o perfil não vê custos —, nunca com as outras lojas', (oc.tipo === 'bloqueado') || (!!tbO && tbO.linhas.length === 1 && /^94\b/.test(tbO.linhas[0][0]) && !/TACARUNA|CARUARU|BOA VISTA/.test(oc.txt)), { t: oc.tipo, tbO });
  await O.perguntar('Resumo de adquirentes e custo de POS por loja'); const op2 = await O.ultima();
  chk('d29 · perfil com alcance restrito (Operacional): o resumo de adquirentes/POS e as divergências de repasse são da REDE inteira e saem bloqueados', op2.tipo === 'bloqueado' && /própria loja/.test(op2.txt) && (await (async () => { await O.perguntar('Divergências de repasse no mês'); return (await O.ultima()).tipo === 'bloqueado'; })()), op2.txt.slice(0, 200));
  /* ---- ZERO consultas extras também nos perfis operacionais ---- */
  const extrasL = [...new Set(L.API.map(x => norm(x.k)))].filter(k => !OFF_SET.has(k) && !/mudancas|saude|presenca/.test(k) && !/ieo_auto|adq_|usuarios|armazenamento/.test(k));
  note('rede · endpoints exclusivos do perfil Loja (comparados com o Master sem a flag): ' + JSON.stringify(extrasL));

  /* ===================================================== e · Regra de Ouro e segurança ===================================================== */
  console.log('\n=== e · Regra de Ouro e segurança ===');
  chk('e1 · fcx.html, contabilidade.html e contabilidade_v1391.html byte a byte iguais aos da v15.18', md5('public/fcx.html') === 'e0b1814410c17332b6225c2b39682ba7' && md5('public/contabilidade.html') === 'a41642fbe1908cac67d067b66dfcd4aa' && md5('public/contabilidade_v1391.html') === 'ea73d20b5f2769c8c2dd20323b71f3d5');
  const idx = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
  chk('e2 · a Falco fica fora: as quatro camadas só ligam com !Ambiente.rc (guarda g1519) e o código da Falco (v16.0-falco) não é tocado', /const g1519 = \(\) => \{ try \{ return !Ambiente\.rc && Recursos\.ativo\('gestao_v1519'\); \} catch \{ return false; \} \};/.test(idx));
  const bloco = idx.slice(idx.indexOf('/* ---- v15.19 · '), idx.indexOf('/* ---- fim do hotfix v15.19 ---- */'));
  chk('e3 · o bloco novo do painel é só o da v15.19: não menciona nenhum tema da Falco, o fundo só muda em html.az1519[data-theme="diurno"] e não há timer (setInterval) nem polling nele', bloco.length > 5000 && !/falco_(imperial|midnight|slate)/.test(bloco) && /html\.az1519\[data-theme="diurno"\]/.test(bloco) && !/\bsetInterval\b/.test(bloco) && !/\[data-theme="dark"\]/.test(bloco));
  const fonteNova = idx + fs.readFileSync(path.join(ROOT, 'public/assistente-virtual.js'), 'utf8') + fs.readFileSync(new URL(import.meta.url).pathname, 'utf8') + fs.readFileSync(path.join(ROOT, 'netlify/lib/armazenamento-1519.mjs'), 'utf8') + fs.readFileSync(path.join(ROOT, 'netlify/functions/armazenamento.mjs'), 'utf8');
  chk('e4 · nenhuma chave ou segredo real (sem "sk-…", sem STORAGE_SECRET literal); a chave do Drive desta suíte é gerada na hora e nunca gravada', !/sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}/.test(fonteNova.replace(/sk-ant-CHAVE-FICTICIA-SO-PARA-TESTE-123456/g, '')) && !/STORAGE_SECRET\s*[=:]\s*['"][^'"]{6,}/.test(fonteNova) && !fonteNova.includes(SEGREDO));
  chk('e5 · nenhum erro de JavaScript no console durante todo o roteiro (Master, Loja e Operacional)', errs.length === 0, errs.slice(0, 6));
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (FAIL.length) console.log('FALHARAM:\n - ' + FAIL.join('\n - '));
  await fim(FAIL.length ? 1 : 0);
} catch (e) { console.error('ERRO', e); await fim(2); }
