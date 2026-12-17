/* v15.18 · Identidade visual "Azul Marinho Esposende" no Modo Diurno + Assistente Virtual EXECUTOR (recurso `gestao_v1518`, depende do `gestao_v1517`).
   Painel REAL (Chromium) + servidor REAL (Netlify Functions emuladas) + PostgreSQL REAL; o provedor de IA nunca é chamado nesta suíte.
     A) MOTOR (Node, host de mentira com `exec`): construtor de consultas em linguagem natural (filtros combinados, cruzamentos, negação, faixas de valor, UF inexistente, lojas inativas,
        sobras), ações assistidas só abrem/preenchem (o motor nunca executa nada), trava de permissão, loja inexistente, cobranças e resumo com `wa.me` sem telefone/CPF, guias "Como faço…",
        blindagem LGPD (salário/CPF/PDI/DFC; entidade sem acesso bloqueia a consulta inteira), perguntas da v15.17 intactas, ZERO rede no motor;
     B) AZUL (Chromium): com a flag ligada as variáveis e os componentes do Modo Diurno usam #1B2262 / #101942 (gradiente 135° na barra superior e no menu), com o fundo claro, os cards brancos
        e as cores de farol IGUAIS aos da v15.17; Modo Noturno, Padrão e Falco não mudam; flag desligada = idêntico à v15.17;
     C) EXECUTOR (Chromium): tabela interativa no chat (ordenar, filtrar, "mostrar mais"), "Gerar PDF A4" (prévia + PDF baixado com pixels de farol) e "Baixar CSV" (BOM, ';', visão atual),
        formulários de falta, viagem e ficha PRÉ-PREENCHIDOS e SEM gravar nada até o clique humano, perfil sem permissão bloqueado, cobrança com `wa.me`, "Copiar texto", guia com destaque,
        zero chamadas de rede nas consultas/pré-preenchimentos/guias, LGPD no navegador;
     D) Regra de Ouro e segurança: fcx.html / contabilidade*.html byte a byte; Falco fora; nenhuma chave real; nenhum erro de JavaScript.
   Uso: bash tests/preparar-banco.sh; node tests/servidor-local.mjs 8890 &;  NODE_PATH=<node_modules> PDFLIBS=<pasta com html2canvas.min.js, jspdf.umd.min.js e pdf-lib.min.js> node tests/teste-assistente-azul-esposende-1518.mjs
   (SO_MOTOR=1 roda só a parte A, sem navegador nem banco.) */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const resolvePw = () => { try { return require('playwright'); } catch { return require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); } };
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const OK = [], FAIL = []; const note = t => console.log('nota  ' + t); const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (x !== '' && !c ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1800) : '')); };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const AV = (() => { const m = require(path.join(ROOT, 'public/assistente-virtual.js')); return (m && typeof m.criarMotor === 'function') ? m : globalThis.AssistenteVirtual; })();
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ===================================================== A · MOTOR (Node) ===================================================== */
console.log('\n=== A · motor do assistente executor (host de mentira) ===');
/* armadilha de rede: qualquer fetch/XHR/WebSocket/sendBeacon durante a parte A reprova */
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
const PERMS = ['lojas.ver', 'lojas.contratos.ver', 'lojas.editar', 'retaguarda.faltas.lancar', 'retaguarda.ieo.ver', 'pessoal.ver', 'fcx.dfc.importar', 'fcx.dfc.ver', 'lojas.contratos.editar', 'viagens.solicitar', 'rh.ver', 'pessoal.salario.ver', 'pdi.ver'];
const EXECUTADAS = [];
const hostExec = (perms, semAcesso = []) => { const set = new Set(perms); return { versao: 'v15.18', hoje: () => HOJE, pode: p => set.has(p), moduloLiberado: () => true, pronto: () => true, lojas: () => LOJ, cnpjValido: () => true, gerentes: () => 1, contratosAtivos: () => 1, apolices: () => ({ total: 1, vigentes: 1 }), contas: () => [{ contaContrato: '1' }],
  pendencias: t => ({ ok: true, linhas: ['x'], resumo: 'Contratos: 2 na Zona Vermelha', itens: [{ texto: '08 · Tacaruna — Zona Vermelha: vence em 3 meses' }] }), navegar: () => ({ ok: true }),
  exec: { ativo: () => true, acesso: k => semAcesso.includes(k) ? 'seu perfil não abre isso' : true, dados: k => JSON.parse(JSON.stringify(DADOS[k] || [])),
    permissao: a => ({ ok: set.has(a === 'falta' ? 'retaguarda.faltas.lancar' : a === 'viagem' ? 'viagens.solicitar' : 'lojas.ver'), motivo: 'sem permissão de escrita', edita: set.has('lojas.editar') }),
    executar: a => { EXECUTADAS.push(a); return { ok: true }; }, pdf: () => { }, csv: () => { }, guia: () => ({ ok: true }) } }; };
const m = AV.criarMotor(hostExec(PERMS)), mSem = AV.criarMotor(hostExec(['lojas.ver']));
const tab = (q, mm = m) => { const r = mm.responder(q); return { r, t: r.tabela }; };
const cods = t => t.linhas.map(l => String(l[0]).split(' ')[0].replace(/^0+/, ''));

chk('A0 · o motor é JS puro, exporta v15.18 e, SEM host.exec, não vira executor (a pergunta cai no caminho da v15.17, sem tabela)', typeof AV.criarMotor === 'function' && ['v15.18', 'v15.19'].includes(AV.VERSAO) && !/\b(import\s|require\()/.test(fs.readFileSync(path.join(ROOT, 'public/assistente-virtual.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')) && (() => { const h = hostExec(PERMS); delete h.exec; const r = AV.criarMotor(h).responder('Liste as lojas de PE do tipo Shopping'); return !r.tabela && r.tipo !== 'tabela'; })());
let q = tab('Liste as lojas de Pernambuco do tipo Shopping');
chk('A1 · "lojas de Pernambuco do tipo Shopping" → tabela com as lojas 08 e 22 (a 14 é Rua, a 31 é BA) e os filtros descritos', q.r.tipo === 'tabela' && igual(cods(q.t), ['8', '22']) && q.t.filtros.includes('UF: PE') && q.t.filtros.some(f => /Shopping/.test(f)) && q.t.cab[0] === 'Código' && q.t.total === 2, { c: cods(q.t), f: q.t.filtros });
q = tab('Lojas × Contratos × Seguros de Pernambuco');
const iCz = q.t.cab.indexOf('Contrato · zona'), iSs = q.t.cab.indexOf('Seguro · situação');
chk('A2 · cruzamento Lojas × Contratos × Seguros: uma linha por loja ativa de PE (08, 14, 22), colunas de contrato e de seguro e cores de farol (vermelho/amarelo/verde) nas células de zona e de situação', igual(cods(q.t), ['8', '14', '22']) && iCz > 0 && iSs > 0 && q.t.tons[0][iCz][0].tom === 'bad' && q.t.tons[1][iCz][0].tom === 'warn' && q.t.tons[2][iCz][0].tom === 'ok' && q.t.tons[1][iSs][0].tom === 'bad', { cab: q.t.cab, tons: q.t.tons });
q = tab('cruze lojas, faltas e ieo');
const rowFI = q.t.linhas.find(l => String(l[0]) === '08');
chk('A3 · cruzamento Lojas × Faltas × IEO: loja 08 com 2 faltas (R$ 745,00), 62,5 pontos e Zona Vermelha; a loja 31 (BA) sem IEO mostra "—"; 4 lojas ativas (a inativa 40 fica fora)', q.r.tipo === 'tabela' && !!rowFI && rowFI[q.t.cab.indexOf('Faltas (nº)')] === '2' && /745,00/.test(rowFI[q.t.cab.indexOf('Faltas (R$)')]) && /62,5/.test(rowFI[q.t.cab.indexOf('IEO · pontos')]) && /Vermelha/.test(rowFI[q.t.cab.indexOf('IEO · zona')]) && q.t.total === 4 && q.t.linhas.find(l => String(l[0]) === '31')[q.t.cab.indexOf('IEO · pontos')] === '—', { cab: q.t.cab, linhas: q.t.linhas });
q = tab('liste lojas sem seguro vigente');
chk('A4 · negação "sem seguro vigente" → só a loja sem apólice (31)', igual(cods(q.t), ['31']) && q.t.filtros.some(f => /Sem seguro/.test(f)), { c: cods(q.t), f: q.t.filtros });
q = tab('liste faltas de caixa em análise acima de R$ 100');
chk('A5 · faixa de valor "acima de R$ 100" nas faltas em análise → só a falta de R$ 700,00 da loja 08', q.t.total === 1 && /700,00/.test(q.t.linhas[0].join(' ')) && q.t.filtros.some(f => /acima de R\$ 100,00/.test(f)), q.t);
q = tab('liste lojas da regional Maria');
chk('A6 · supervisor/regional por primeiro nome ("regional Maria") → 22 e 31', igual(cods(q.t), ['22', '31']) && q.t.filtros.some(f => /MARIA COSTA/.test(f)), { c: cods(q.t), f: q.t.filtros });
q = tab('liste as lojas da bandeira ES Sports');
chk('A7 · bandeira ES Sports → só a 22; "lojas de ES Sports" não é lido como a UF ES (Espírito Santo)', igual(cods(q.t), ['22']) && !tab('liste lojas de ES Sports').t.filtros.some(f => /UF: ES/.test(f)), q.t.filtros);
q = tab('liste contratos vencidos');
chk('A8 · contratos vencidos → só o da loja 31 ("vencido há 16 dia(s)") e SEM coluna de valor de aluguel (valor só aparece se a pessoa pedir e tiver permissão)', q.t.total === 1 && /Salvador/.test(q.t.linhas[0][0]) && /vencido há 16/.test(q.t.linhas[0].join(' ')) && !q.t.cab.some(c => /valor|R\$/i.test(c)) && !/5\.?000/.test(JSON.stringify(q.t.linhas)), q.t);
q = tab('Liste as lojas com contratos que vencem nos próximos 6 meses');
chk('A9 · "vencem nos próximos 6 meses" → contrato da loja 08 (vence em 10/03/2027)', igual(cods(q.t), ['8']) && q.t.filtros.some(f => /180 dias/.test(f)), { c: cods(q.t), f: q.t.filtros });
q = tab('liste lojas de SP');
chk('A10 · UF que não existe nas lojas ("SP") continua sendo FILTRO: tabela vazia, nunca "todas as lojas"; idem "estado de São Paulo"; "lojas de PE" e "Bahia" seguem certos', q.t.total === 0 && q.t.filtros.includes('UF: SP') && tab('liste as lojas do estado de São Paulo').t.total === 0 && igual(cods(tab('liste lojas em PE').t), ['8', '14', '22']) && igual(cods(tab('liste as lojas da Bahia').t), ['31']), q.t);
q = tab('liste lojas inativas');
chk('A11 · "lojas inativas" → só a 40; "ativas e inativas" → as 5; sem pedir, só as ativas (4)', igual(cods(q.t), ['40']) && tab('liste lojas ativas e inativas').t.total === 5 && tab('liste lojas ativas').t.total === 4, q.t.filtros);
chk('A12 · "faltas do tipo sobra" e "sobras de caixa" → só a sobra da loja 31; "faltas e sobras acima de R$ 100" não filtra o tipo', tab('liste faltas do tipo sobra').t.total === 1 && tab('liste sobras de caixa').t.total === 1 && !tab('liste faltas e sobras acima de R$ 100').t.filtros.some(f => /Tipo:/.test(f)));
chk('A13 · outras consultas: IEO abaixo de 70 pontos (08), viagens atrasadas (1), seguro vencido em loja de Rua (14), mais de 1 falta (08), colaboradores da loja 08 (2 pessoas)', igual(cods(tab('liste lojas com IEO abaixo de 70 pontos').t), ['8']) && tab('liste viagens atrasadas').t.total === 1 && igual(cods(tab('liste lojas do tipo rua com seguro vencido').t), ['14']) && igual(cods(tab('liste lojas com mais de 1 falta').t), ['8']) && tab('liste colaboradores da loja 008').t.total === 2);
const SH = { 'Contratos na Zona Amarela ou Vermelha': 'contratos', 'Seguros a vencer': 'seguros', 'Faltas de caixa em análise': 'faltas', 'Lojas na Zona Vermelha do IEO': 'ieo', 'Prestações de viagem vencidas': 'viagens', 'Status do backup e do Drive': 'backup' };
chk('A14 · as perguntas rápidas da v15.17 NÃO mudam: continuam respondendo como "pendência" (contratos, seguros, faltas, IEO, viagens, backup) e "Quais lojas estão faltando cadastro?" segue como diagnóstico', Object.entries(SH).every(([p, k]) => { const r = m.responder(p); return r.tipo === 'pendencia' && r.tipoPend === k; }) && m.responder('Quais lojas estão faltando cadastro?').tipo === 'diagnostico' && m.responder('onde vejo o seguro da loja 14?').tipo === 'navegacao');
chk('A15 · a tabela traz tudo o que a interface precisa para PDF A4 e CSV: cab, kinds, linhas, tons, chaves de ordenação, filtros, total, título — e o motor NÃO exporta nada sozinho', (() => { const t = tab('Lojas × Contratos × Seguros de Pernambuco').t; return Array.isArray(t.cab) && Array.isArray(t.kinds) && Array.isArray(t.tons) && Array.isArray(t.chaves) && t.linhas.length === t.tons.length && t.linhas.length === t.chaves.length && t.cab.length === t.linhas[0].length && !!t.titulo && t.total === t.linhas.length; })());

/* ações assistidas */
const ac = x => m.responder(x);
let a1 = ac('Lançar falta de caixa de R$ 45 na loja 014'), a2 = ac('Nova viagem de Caruaru para Recife de 12/01 a 15/01'), a3 = ac('Abrir ficha da loja 008');
chk('A16 · "Lançar falta de caixa de R$ 45 na loja 014" → ação "falta" com loja-014, valor 45, tipo Falta; é o painel (não o motor) que abre o formulário', a1.tipo === 'acao' && a1.acao.tipo === 'falta' && a1.acao.lojaId === 'loja-014' && a1.acao.valor === 45 && a1.acao.tipoFalta === 'Falta' && a1.autoExecutar === true, a1.acao);
chk('A17 · "Nova viagem de Caruaru para Recife de 12/01 a 15/01" → destino Recife/PE, origem Caruaru/PE, ida 12/01/2027 e volta 15/01/2027 (a data sem ano vai para o próximo 12/01); "Nova viagem para Recife" só com destino', a2.acao.tipo === 'viagem' && a2.acao.destinoCidade === 'Recife' && a2.acao.destinoUF === 'PE' && a2.acao.origemCidade === 'Caruaru' && a2.acao.ida === '2027-01-12' && a2.acao.volta === '2027-01-15' && ac('Nova viagem para Recife').acao.destinoCidade === 'Recife' && ac('Nova viagem para Recife').acao.origemCidade === '', { a2: a2.acao });
chk('A18 · "Abrir ficha da loja 008" → ação "ficha" da loja-008 (com edição, pois o perfil tem lojas.editar)', a3.acao.tipo === 'ficha' && a3.acao.lojaId === 'loja-008' && /com a edição/.test(a3.linhas.join(' ')));
chk('A19 · o MOTOR nunca executa nada: nenhuma chamada a host.exec.executar durante todas as respostas (quem abre o formulário é a interface, e quem grava é o clique humano em "Salvar")', EXECUTADAS.length === 0, EXECUTADAS);
const sem1 = mSem.responder('Lançar falta de caixa de R$ 45 na loja 014'), sem2 = mSem.responder('Nova viagem para Recife'), sem3 = mSem.responder('Abrir ficha da loja 008');
chk('A20 · perfil SEM permissão de escrita: falta e viagem → "Sem permissão para essa ação" (nada aberto, nenhum botão); ficha → só consulta ("seu perfil não edita lojas")', sem1.tipo === 'bloqueado' && sem2.tipo === 'bloqueado' && !sem1.acoes.length && !sem2.acoes.length && /Nada foi aberto nem gravado/.test(sem1.linhas.join(' ')) && sem3.tipo === 'acao' && /somente para consulta/.test(sem3.linhas.join(' ')) && !sem1.autoExecutar && !sem2.autoExecutar, { sem1: sem1.tipo, sem2: sem2.tipo, sem3: sem3.linhas });
chk('A21 · loja inexistente: "loja 099" em ficha, falta e cobrança → "Loja não encontrada" (nada aberto, nenhuma cobrança genérica para todos os supervisores)', ['Abrir ficha da loja 099', 'Lançar falta de caixa de R$ 45 na loja 099', 'Cobrar supervisor da loja 099'].every(p => { const r = m.responder(p); return r.tipo === 'naoentendi' && /não encontrei a loja 099/i.test(r.linhas.join(' ')) && !r.autoExecutar && !r.wa; }));

/* cobranças e resumo */
const cb = m.responder('Cobrar supervisor da loja 008 sobre contrato vencido'), rs = m.responder('Resumo executivo das pendências de hoje');
const decod = r => decodeURIComponent(String(r.wa).replace('https://wa.me/?text=', ''));
chk('A22 · cobrança: texto pronto ao supervisor (Joao) com a loja 08 e o contrato; link https://wa.me/?text=… cujo conteúdo decodificado é exatamente o texto; SEM número de telefone (o usuário escolhe o contato)', cb.tipo === 'texto' && /Joao/.test(cb.texto) && /08 · Esposende Tacaruna/.test(cb.texto) && /contrato/i.test(cb.texto) && /^https:\/\/wa\.me\/\?text=/.test(cb.wa) && !/wa\.me\/\d/.test(cb.wa) && decod(cb).replace(/\s+/g, ' ').includes(cb.texto.replace(/\s+/g, ' ').slice(0, 120)) && !/\b\d{10,}\b/.test(decod(cb)), { texto: cb.texto, wa: String(cb.wa).slice(0, 120) });
chk('A23 · resumo executivo: texto com título, data de hoje (16/12/2026), blocos de pendências e rodapé "Valores, salários, PDI, DFC e CPF não entram"; link wa.me; sem telefone', rs.tipo === 'texto' && /RESUMO EXECUTIVO/.test(rs.texto) && /16\/12\/2026/.test(rs.texto) && /Contratos/.test(rs.texto) && /salários, PDI, DFC e CPF não entram/.test(rs.texto) && /^https:\/\/wa\.me\/\?text=/.test(rs.wa) && !/wa\.me\/\d/.test(rs.wa));
chk('A24 · a cobrança e o resumo não carregam dado restrito: sem CPF (###.###.###-##), sem salário e sem valor de aluguel', ![cb.texto, rs.texto].some(t => /\d{3}\.\d{3}\.\d{3}-\d{2}|salário\s*:?\s*R\$|15\.000|22\.000/.test(t)));

/* guias */
const g1 = m.responder('Como importo OFX?'), g2 = m.responder('Como cadastro um contrato?'), g3 = m.responder('Como lanço uma falta de caixa?');
chk('A25 · guia "Como importo OFX?" (com permissão) → passo a passo numerado + botão "Levar até a tela e destacar" (e NÃO o bloqueio "dado restrito" da v15.17 para a palavra OFX)', g1.tipo === 'guia' && g1.guia.passos.length >= 4 && g1.acoes.some(a => a.guiaId === 'ofx' && /Levar até a tela e destacar/.test(a.rotulo)), { t: g1.tipo, p: g1.guia && g1.guia.passos.length });
chk('A26 · guias de contrato e de falta de caixa existem com passos e botão', g2.tipo === 'guia' && g2.guia.passos.length >= 3 && g2.acoes.some(a => a.guiaId === 'contrato') && g3.tipo === 'guia' && g3.acoes.some(a => a.guiaId === 'falta'));
const gS = mSem.responder('Como importo OFX?'), gS2 = mSem.responder('Como cadastro um contrato?');
chk('A27 · guia sem permissão: perfil sem DFC → bloqueado (sem botão); perfil sem edição de contratos → "Sem acesso a essa tela" (sem botão)', gS.tipo === 'bloqueado' && !gS.acoes.length && gS2.tipo === 'bloqueado' && !gS2.acoes.length, { gS: gS.tipo, gS2: gS2.tipo });

/* LGPD */
const lgpd = ['liste colaboradores com salário acima de 5000', 'tabela de lojas com notas de pdi', 'liste o cpf dos gerentes', 'mostre o dfc das lojas', 'exporte a folha de pagamento em pdf'];
chk('A28 · LGPD: salário, PDI, CPF, DFC e folha → nenhuma tabela é montada (bloqueado/restrito), mesmo para quem TEM a permissão (o chat nunca repete o valor)', lgpd.every(p => { const r = m.responder(p); return !r.tabela && ['bloqueado', 'restrito'].includes(r.tipo); }), lgpd.map(p => m.responder(p).tipo));
q = tab('liste os gerentes das lojas de PE');
const todoTexto = JSON.stringify(q.t.linhas) + JSON.stringify(q.t.cab);
chk('A29 · tabela de colaboradores só tem Nome, Cargo, Loja e Situação — nenhum CPF, salário, PDI nem data de nascimento; com aviso "dados pessoais protegidos"', igual(q.t.cab, ['Nome', 'Cargo', 'Loja', 'Situação']) && !/\d{3}\.?\d{3}\.?\d{3}-?\d{2}|salario|salário|pdi|nascimento/i.test(todoTexto) && q.t.filtros.some(f => /protegid/i.test(f)), q.t);
const mSemCt = AV.criarMotor(hostExec(PERMS, ['contratos'])), bl = mSemCt.responder('Lojas × Contratos × Seguros de Pernambuco');
chk('A30 · entidade sem acesso bloqueia a consulta INTEIRA (não entrega só a parte que o perfil enxerga): sem acesso a Contratos, o cruzamento Lojas × Contratos × Seguros não sai nem pela metade', bl.tipo === 'bloqueado' && !bl.tabela && /seu perfil não abre isso/.test(bl.linhas.join(' ')), bl.tipo);
const mSemCol = AV.criarMotor(hostExec(PERMS, ['colaboradores'])), blc = mSemCol.responder('liste os gerentes das lojas de PE');
chk('A31 · sem acesso a Colaboradores (Pessoal) → "liste os gerentes" bloqueado, sem nome algum', blc.tipo === 'bloqueado' && !blc.tabela && !/Ana Gerente|Bia Vendedora/.test(JSON.stringify(blc)));
const ch = m.chips();
chk('A32 · chips novos do executor: resumo executivo, consulta de contratos na Zona Vermelha e "Como importo OFX?" (este só para quem pode importar)', ch.includes('Resumo executivo das pendências de hoje') && ch.includes('Liste as lojas com contrato na Zona Vermelha') && ch.includes('Como importo OFX?') && !mSem.chips().includes('Como importo OFX?'), ch);
const fonte = fs.readFileSync(path.join(ROOT, 'public/assistente-virtual.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
chk('A33 · ZERO rede no motor: nenhuma chamada de fetch/XHR/WebSocket durante toda a parte A e o arquivo não contém fetch/XMLHttpRequest/WebSocket/sendBeacon, localStorage/sessionStorage/indexedDB, eval/new Function', REDE.length === 0 && !/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/.test(fonte) && !/\b(localStorage|sessionStorage|indexedDB)\b/.test(fonte) && !/\beval\s*\(|new Function\s*\(/.test(fonte), REDE);

if (process.env.SO_MOTOR === '1') { console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (FAIL.length) console.log('FALHARAM:\n - ' + FAIL.join('\n - ')); process.exit(FAIL.length ? 1 : 0); }
delete globalThis.fetch; delete globalThis.XMLHttpRequest; delete globalThis.WebSocket;   // a parte B usa o fetch real do Node (nenhum) / navegador

/* ===================================================== B/C/D · PAINEL (Chromium + servidor + PostgreSQL) ===================================================== */
const { chromium } = resolvePw();
const U = process.env.URL_PAINEL || 'http://localhost:8890/', TEMP = 'Temp2026Ab', NOVA = 'NovaSenha9X';
const psql = sql => execFileSync('psql', [process.env.NETLIFY_DB_URL, '-At', '-c', sql], { maxBuffer: 1 << 28 }).toString().trim();
const ins = (col, id, d) => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('${col}/${id}','${col}','${id}','${JSON.stringify(d).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const setRecursos = obj => psql(`INSERT INTO documentos (caminho, colecao, doc_id, dados) VALUES ('config/recursos','config','recursos','${JSON.stringify(obj).replace(/'/g, "''")}') ON CONFLICT (caminho) DO UPDATE SET dados = EXCLUDED.dados`);
const REC_BASE = { gestao_v1399: { ativo: true, versao: 'v13.99' }, rel_v1389: { ativo: true, versao: 'v13.89' } };   // exportar (v13.99) e a prévia A4 antes do PDF (v13.89): ligados em Produção
const R17 = { gestao_v1517: { ativo: true, versao: 'v15.17' } };
const iso = d => d.toISOString().slice(0, 10), em = dias => iso(new Date(Date.now() + dias * 864e5)), emMeses = m => { const d = new Date(); d.setMonth(d.getMonth() + m); return iso(d); };
const ANO = iso(new Date()).slice(0, 4);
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
  psql("DELETE FROM documentos WHERE colecao IN ('lojas','contratos_locacao','seguros_vigencia','faltas','lojas_faturamento','pe_simulador','funcionarios/_viagens/pedidos','ieo_log','pdi')");   // (os funcionários da semente ficam: o Master faz login por eles)
  psql("DELETE FROM documentos WHERE caminho IN ('funcionarios/f-091','funcionarios/f-092','funcionarios/f-093','funcionarios/f-094','salarios/f-091')");
  LOJAS.forEach(l => ins('lojas', l.id, { ...l, contrato: { indice: 'IGP-M', historico: [] }, horario: {}, seguros: [] }));
  CONTRATOS.forEach(c => ins('contratos_locacao', c.id, c)); APOL.forEach(a => ins('contratos_locacao', a.id, a));
  FUNCS.forEach(f => ins('funcionarios', f.id, f)); ins('salarios', 'f-091', { id: 'f-091', valor: 12345.67 });
  ins('faltas', 'ft-093', { id: 'ft-093', lojaId: 'loja-093', itens: [
    { id: 'i1', data: MES + '-03', tipo: 'Falta', valor: 150.5, status: 'Em análise', caixa: 'Caixa 1' }, { id: 'i2', data: MES + '-04', tipo: 'Falta', valor: 80, status: 'Em análise', caixa: 'Caixa 2' }, { id: 'i3', data: MES + '-05', tipo: 'Falta', valor: 20, status: 'Justificada', caixa: 'Caixa 1' }] });
  ins('faltas', 'ft-094', { id: 'ft-094', lojaId: 'loja-094', itens: [{ id: 'j1', data: MES + '-06', tipo: 'Falta', valor: 45, status: 'Em análise', caixa: 'Caixa 3' }] });
  ins('funcionarios/_viagens/parametros', 'diarias', { prazoPrestacao: 3, alimentacao: 80, deslocamento: 30, hospedagemMedia: 200, tolTipo: '%', tolValor: 10 });   // sem diárias o painel não abre a solicitação de viagem
};


(async () => {
  semear(); setRecursos({ ...REC_BASE, ...R17, gestao_v1518: { ativo: false, versao: 'v15.18' } });
  const b = await chromium.launch(), errs = [];
  const c = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true }), p = await c.newPage();
  await c.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => { });
  await p.route(/fonts\.g|awesomeapi|open-meteo|servicodados\.ibge|cdnjs.*Chart/, r => r.abort());
  const LIB = process.env.PDFLIBS || '';
  await p.route(/cdnjs/, r => { const u = r.request().url(); const f = /html2canvas/.test(u) ? 'html2canvas.min.js' : /jspdf/.test(u) ? 'jspdf.umd.min.js' : /pdf-lib/.test(u) ? 'pdf-lib.min.js' : null; if (f && LIB && fs.existsSync(path.join(LIB, f))) return r.fulfill({ path: path.join(LIB, f), contentType: 'application/javascript' }); return r.abort(); });
  const WA = []; await c.route(/wa\.me/, r => { WA.push(r.request().url()); r.abort(); });
  p.on('pageerror', e => { if (!/cdnjs|Falha ao carregar/.test(e.message)) errs.push('PE ' + e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|Failed to load|net::|404|401|403|409|422|status of 4|status of 5/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.addInitScript(() => { window.__QA_SEM_TRAVA_BACKUP = true; });
  /* registro de TODAS as requisições à API do painel (Netlify Functions) — para provar "zero chamadas extras" */
  const API = []; p.on('request', r => { const u = new URL(r.url()); if (u.origin === new URL(U).origin && u.pathname.startsWith('/api/')) API.push({ m: r.method(), k: r.method() + ' ' + u.pathname + (u.searchParams.get('colecao') ? '?colecao=' + u.searchParams.get('colecao') : u.searchParams.get('caminho') ? '?caminho=' + u.searchParams.get('caminho') : '') }); });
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
  const fechaModais = async () => { for (let i = 0; i < 8; i++) { const n = await p.evaluate(() => document.querySelectorAll('#modais .overlay').length); if (!n) break; await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1), bt = [...o.querySelectorAll('button')]; (bt.find(x => /^\s*(fechar|cancelar|agora não|✕)/i.test(x.textContent)) || bt[0])?.click(); }); await p.waitForTimeout(250); } };
  const abreLojas = async () => { await p.evaluate(() => { Lojas.ui.sel = null; Lojas.ui.aba = 'dados'; Lojas.ui.vista = 'lista'; Lojas.ui.busca = 'TESTE AV'; Lojas.ui.bandeira = ''; Lojas.ui.tipo = ''; Lojas.ui.supervisor = ''; Lojas.ui.uf = ''; Lojas.ui.ativa = 'SIM'; App.ir('menu'); }); await p.waitForTimeout(150); await p.evaluate(() => { App.ir('lojas'); }); await p.waitForTimeout(900); };
  const painelTxt = () => p.evaluate(() => document.querySelector('.av-painel')?.innerText || '');
  const abrirAssist = async () => { if (!(await p.evaluate(() => !document.querySelector('.av-painel')?.hidden))) await p.click('.av-fab'); await p.waitForSelector('.av-painel:not([hidden])'); };
  const perguntar = async t => { await abrirAssist(); const n0 = await p.evaluate(() => document.querySelectorAll('.av-m.av-bot').length); await p.fill('.av-form input', t); await p.press('.av-form input', 'Enter'); await p.waitForFunction(n => document.querySelectorAll('.av-m.av-bot').length > n, n0, { timeout: 15000 }); await p.waitForTimeout(300); };
  const ultima = () => p.evaluate(() => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); return { tipo: m.dataset.avTipo, txt: m.innerText, botoes: [...m.querySelectorAll('button')].map(x => x.textContent.trim()) }; });
  const baixar = async sel => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click(sel)]); const f = path.join(os.tmpdir(), 'av1518_' + Date.now() + '_' + d.suggestedFilename()); await d.saveAs(f); return { nome: d.suggestedFilename(), buf: fs.readFileSync(f), f }; };
  const tabelaChat = () => p.evaluate(() => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); return { cab: [...m.querySelectorAll('thead th')].map(x => x.textContent.trim()), linhas: [...m.querySelectorAll('tbody tr')].filter(tr => tr.offsetParent !== null).map(tr => [...tr.children].map(td => td.textContent.trim())), cont: m.querySelector('.av-cont')?.textContent.trim() || '', titulo: m.querySelector('h4')?.textContent.trim() || '' }; });

  /* ----- instantâneo de estilos (cores computadas) — usado para comparar "flag desligada" × "flag ligada" em cada tema ----- */
  const snap = () => p.evaluate(() => {
    const R = document.documentElement, rs = getComputedStyle(R), v = k => rs.getPropertyValue(k).trim().toUpperCase();
    const g = (sel, prop) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).getPropertyValue(prop).trim() : null; };
    document.querySelectorAll('.__t').forEach(x => x.remove());
    const t = document.createElement('div'); t.className = '__t'; t.style.cssText = 'position:fixed;left:200px;top:300px;z-index:99999;width:400px';
    t.innerHTML = '<span class="pill navy">a</span><span class="pill ok">b</span><span class="pill warn">c</span><span class="pill bad">d</span><div class="bar"><i style="width:50%"></i></div><div class="dash-trilho"><i style="width:50%"></i></div><button id="__tb" class="btn">x</button><button id="__ts" class="btn sec">s</button><div class="tabs"><button class="on" id="__ton">t</button><button id="__toff">u</button></div><div class="panel" id="__tp">p</div>';
    document.body.appendChild(t);
    const e = (sel, prop) => getComputedStyle(t.querySelector(sel)).getPropertyValue(prop).trim();
    const o = {
      vars: Object.fromEntries(['--navy', '--navy-deep', '--navy-2', '--navy-soft', '--accent', '--accent-soft', '--bg', '--panel', '--panel-2', '--line', '--line-soft', '--ok', '--warn', '--bad', '--ok-soft', '--warn-soft', '--bad-soft'].map(k => [k, v(k)])),
      body: getComputedStyle(document.body).backgroundColor, panel: e('#__tp', 'background-color'),
      topbar: { img: g('.topbar', 'background-image'), cor: g('.topbar', 'background-color'), sombra: g('.topbar', 'box-shadow') }, mainnav: { img: g('.mainnav', 'background-image'), cor: g('.mainnav', 'background-color') }, rodape: g('.rodape', 'background-image'),
      btn: e('#__tb', 'background-color'), btnSec: e('#__ts', 'background-color'), tabOn: e('#__ton', 'background-color'), tabOff: e('#__toff', 'background-color'), pillNavy: e('.pill.navy', 'background-color'),
      pillOk: [e('.pill.ok', 'background-color'), e('.pill.ok', 'color')], pillWarn: [e('.pill.warn', 'background-color'), e('.pill.warn', 'color')], pillBad: [e('.pill.bad', 'background-color'), e('.pill.bad', 'color')],
      bar: e('.bar i', 'background-color'), trilho: e('.dash-trilho i', 'background-color'), meta: document.querySelector('meta[name="theme-color"]')?.content || '',
    };
    t.remove(); return o;
  });
  const snapTemas = async () => { const o = {}; for (const t of ['padrao', 'noturno', 'diurno', 'rosa', 'preto']) { await p.evaluate(x => Tema.aplicar(x), t); await p.waitForTimeout(120); o[t] = await snap(); } return o; };
  const rgbDe = hex => { const n = parseInt(hex.replace('#', ''), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
  const lum = css => { const m = css.match(/\d+/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
  const MAR = rgbDe('#1B2262'), PROF = rgbDe('#101942'), CLARO = rgbDe('#232D7A'), DOURADO = rgbDe('#C9993A');

  /* ===================================================== B0 · flag gestao_v1518 DESLIGADA (v15.17 pura) ===================================================== */
  console.log('\n=== B0 · flag gestao_v1518 desligada: o painel é a v15.17 (Produção só muda depois de "Liberar Versão em Produção") ===');
  await entrar(); await p.evaluate(() => __ate(() => document.querySelector('.av-fab'), 20000));
  chk('B0.1 · selo do painel = v15.18 e o código bate com o selo; o recurso gestao_v1518 está registrado (v15.18)', await p.evaluate(() => ['v15.18', 'v15.19', 'v15.20', 'v15.21'].includes(Recursos.BUILD) && Recursos.codigo() === Recursos.BUILD && !!Recursos.LISTA.gestao_v1518 && Recursos.LISTA.gestao_v1518.versao === 'v15.18'));
  const OFF = await snapTemas();
  chk('B0.2 · desligada: a classe az1518 e o <style id="az1518-estilo"> NÃO existem, o Modo Diurno segue com o azul claro da v15.17 e a cor do navegador (theme-color) é a antiga #0A4A94', await p.evaluate(() => { Tema.aplicar('diurno'); return !document.documentElement.classList.contains('az1518') && !document.getElementById('az1518-estilo'); }) && OFF.diurno.vars['--navy'] === '#0B4F9C' && OFF.diurno.meta.toUpperCase() === '#0A4A94' && OFF.diurno.btn === 'rgb(11, 79, 156)', { navy: OFF.diurno.vars['--navy'], meta: OFF.diurno.meta, btn: OFF.diurno.btn });
  await p.evaluate(() => Tema.aplicar('padrao')); await abreLojas();
  await perguntar('Liste as lojas de PE do tipo Rua'); let u = await ultima();
  chk('B0.3 · desligada: o assistente é o da v15.17 — "Liste as lojas de PE do tipo Rua" NÃO vira tabela executora (e não há chip de resumo executivo)', u.tipo !== 'tabela' && !(await p.evaluate(() => !!document.querySelector('.av-m.av-bot:last-child .av-tabela'))) && !(await p.evaluate(() => [...document.querySelectorAll('.av-chips button')].some(x => /Resumo executivo/.test(x.textContent)))), u);
  await perguntar('Lançar falta de caixa de R$ 45 na loja 093'); u = await ultima();
  chk('B0.4 · desligada: "Lançar falta de caixa…" não abre formulário nenhum (nenhuma ação assistida)', !(await p.evaluate(() => document.querySelectorAll('#modais .overlay').length)) && u.tipo !== 'acao', u);
  await p.keyboard.press('Escape');

  /* ---------- liga a flag, como o Master faz em "Liberar Versão em Produção", e recarrega ---------- */
  setRecursos({ ...REC_BASE, ...R17, gestao_v1518: { ativo: true, versao: 'v15.18' } });
  await entrar(); await p.evaluate(() => __ate(() => document.querySelector('.av-fab'), 20000));
  const ON = await snapTemas();

  console.log('\n=== B1 · flag ligada: Azul Marinho Esposende no Modo Diurno (fundo claro preservado) ===');
  await p.evaluate(() => Tema.aplicar('diurno'));
  const D1 = ON.diurno, D0 = OFF.diurno;
  chk('B1.1 · ligada: <html class="az1518"> e o <style id="az1518-estilo"> existem; theme-color do navegador = #1B2262 no Modo Diurno', await p.evaluate(() => document.documentElement.classList.contains('az1518') && !!document.getElementById('az1518-estilo')) && D1.meta.toUpperCase() === '#1B2262', D1.meta);
  chk('B1.2 · variáveis CSS do Modo Diurno: --navy = #1B2262, --navy-deep = #101942, --navy-2 = #232D7A, --accent = #1B2262 (antes: azul claro #0B4F9C/#1667D0)', D1.vars['--navy'] === '#1B2262' && D1.vars['--navy-deep'] === '#101942' && D1.vars['--navy-2'] === '#232D7A' && D1.vars['--accent'] === '#1B2262', D1.vars);
  chk('B1.3 · FUNDO CLARO PRESERVADO: --bg, --panel, --panel-2, --line e --line-soft idênticos aos da v15.17; página e cards continuam claros (luminância > 0,9) e o card é branco #FFFFFF', ['--bg', '--panel', '--panel-2', '--line', '--line-soft'].every(k => D1.vars[k] === D0.vars[k]) && lum(D1.body) > 0.9 && D1.body === D0.body && D1.panel === 'rgb(255, 255, 255)' && D0.panel === D1.panel, { bg: D1.vars['--bg'], body: D1.body, panel: D1.panel });
  note('B1.3 · registro honesto: o texto do pedido cita #F3F5F9 para a página, mas o painel já usa #EEF4FC no Modo Diurno desde a v13; a regra "preservar exatamente" foi cumprida mantendo o valor ATUAL (a troca para #F3F5F9 é uma linha, se desejada)');
  const gradOk = img => !!img && /^linear-gradient\(135deg/.test(img) && img.includes(PROF) && img.includes(MAR) && img.includes(CLARO) && img.indexOf(PROF) < img.indexOf(MAR) && img.indexOf(MAR) < img.indexOf(CLARO);
  chk('B1.4 · Topbar e Menu Lateral: linear-gradient(135deg, #101942 0%, #1B2262 65%, #232D7A 100%) — nas duas superfícies e no rodapé; fio dourado #C9993A discreto sob a barra superior', gradOk(D1.topbar.img) && gradOk(D1.mainnav.img) && gradOk(D1.rodape) && /rgb\(201, 153, 58\)/.test(D1.topbar.sombra) && !gradOk(D0.topbar.img), { top: D1.topbar.img, nav: D1.mainnav.img, sombra: D1.topbar.sombra });
  chk('B1.5 · botão primário (+ Nova loja, Enviar, …) = #1B2262; abas ativas, pílula "Esposende" (pill navy), barras de progresso (Regional/UF/Tipo) e trilhos de gráfico = #1B2262; o botão secundário e a aba inativa NÃO mudam', D1.btn === MAR && D1.tabOn === MAR && D1.pillNavy === MAR && D1.bar === MAR && D1.trilho === MAR && D1.btnSec === D0.btnSec && D1.tabOff === D0.tabOff, { btn: D1.btn, tab: D1.tabOn, pill: D1.pillNavy, bar: D1.bar, trilho: D1.trilho });
  await abreLojas();
  const nova = await p.evaluate(() => { const e = document.querySelector('[data-a="lj-nova"]'); return e ? getComputedStyle(e).backgroundColor : null; });
  await p.hover('[data-a="lj-nova"]'); await p.waitForTimeout(250);
  const novaHover = await p.evaluate(() => getComputedStyle(document.querySelector('[data-a="lj-nova"]')).backgroundColor);
  chk('B1.6 · no botão real "+ Nova loja": normal = #1B2262 e, com o mouse em cima, hover = #101942', nova === MAR && novaHover === PROF, { nova, novaHover });
  const aba = await p.evaluate(() => { const bs = [...document.querySelectorAll('#main .tabs button.on, #main .tab.on, #main [role="tab"][aria-selected="true"]')]; return bs.map(x => getComputedStyle(x).backgroundColor); });
  chk('B1.7 · a aba ativa real da tela (ex.: Lojas) usa o Azul Marinho (quando a tela tem abas)', aba.length === 0 || aba.every(x => x === MAR), aba);
  chk('B1.8 · cores semânticas de FAROL intactas: verde, âmbar e vermelho (fundo e texto) iguais às da v15.17 e diferentes do azul', JSON.stringify([D1.pillOk, D1.pillWarn, D1.pillBad]) === JSON.stringify([D0.pillOk, D0.pillWarn, D0.pillBad]) && D1.pillOk[0] !== MAR && D1.vars['--ok'] === D0.vars['--ok'] && D1.vars['--warn'] === D0.vars['--warn'] && D1.vars['--bad'] === D0.vars['--bad'] && D1.vars['--ok-soft'] === D0.vars['--ok-soft'] && D1.vars['--bad-soft'] === D0.vars['--bad-soft'], { on: [D1.pillOk, D1.pillWarn, D1.pillBad], off: [D0.pillOk, D0.pillWarn, D0.pillBad] });
  chk('B1.9 · ISOLAMENTO: Modo Padrão, Noturno, Rosa e Preto ficam IDÊNTICOS à v15.17 (variáveis, topbar, menu, botões, pílulas, barras) com a flag ligada', ['padrao', 'noturno', 'rosa', 'preto'].every(t => JSON.stringify(ON[t]) === JSON.stringify(OFF[t])), ['padrao', 'noturno', 'rosa', 'preto'].filter(t => JSON.stringify(ON[t]) !== JSON.stringify(OFF[t])));
  chk('B1.10 · o azul marinho NÃO vaza para os outros temas: no Noturno e no Padrão a cor primária segue a da v15.17 (≠ #1B2262)', ON.noturno.btn !== MAR && ON.padrao.btn !== MAR && ON.noturno.btn === OFF.noturno.btn);
  const falco = await p.evaluate(() => { const antes = document.documentElement.classList.contains('az1518'); Ambiente._id = 'rc'; Azul1518.sincronizar(); const dentro = document.documentElement.classList.contains('az1518'); const g = typeof g1518 === 'function' ? g1518() : null; Ambiente._id = null; Azul1518.sincronizar(); return { antes, dentro, g, depois: document.documentElement.classList.contains('az1518') }; });
  chk('B1.11 · a Falco fica de fora: simulando o ambiente Falco a camada se desliga sozinha (classe removida e g1518() = false) e volta no ambiente da Esposende', falco.antes === true && falco.dentro === false && falco.g === false && falco.depois === true, falco);
  await p.evaluate(() => Tema.aplicar('diurno')); await abrirAssist();
  const av = await p.evaluate(() => ({ cab: getComputedStyle(document.querySelector('.av-cab')).backgroundColor, cabBorda: getComputedStyle(document.querySelector('.av-cab')).borderBottomColor, fab: getComputedStyle(document.querySelector('.av-fab')).backgroundColor, pri: getComputedStyle(document.querySelector('.av-form button, .av-btn.av-pri')).backgroundColor }));
  await perguntar('lojas sem gerente');
  const bol = await p.evaluate(() => { const e = document.querySelector('.av-m.av-eu'); return e ? getComputedStyle(e).backgroundColor : null; });
  chk('B1.12 · Assistente Virtual: botão flutuante, balão do usuário e botões primários em #1B2262; cabeçalho marinho com filete dourado #C9993A', av.fab === MAR && bol === MAR && av.pri === MAR && av.cab === MAR && av.cabBorda === DOURADO, { av, bol });
  await p.screenshot({ path: path.join(os.tmpdir(), 'v1518_diurno_assistente.png') });
  await p.keyboard.press('Escape');

  console.log('\n=== C · Assistente Executor no painel real (flag ligada, Master) ===');
  await p.evaluate(() => Tema.aplicar('diurno')); await abreLojas();
  /* controle de rede: o que o próprio painel faz sozinho (sincronização em segundo plano) numa janela ociosa */
  const norm = k => k.replace(/\?caminho=sistema.*/, '?caminho=sistema').replace(/\?caminho=auditoria.*/, '?caminho=auditoria');
  const POLL = /^GET \/api\/(mudancas|saude|ambientes\/[a-z]+\/docs\?colecao=usuarios|docs\?caminho=sistema|docs\?colecao=seguros_vigencia)/;
  await p.waitForTimeout(1500); let i0 = API.length; await p.waitForTimeout(8000);
  const ocioso = new Set(API.slice(i0).map(x => norm(x.k)));
  const novas = i0 => API.slice(i0).filter(x => !POLL.test(x.k) && !ocioso.has(norm(x.k)));
  const escritas = i0 => API.slice(i0).filter(x => x.m !== 'GET');
  note('rede · requisições do próprio painel em 8 s ociosos (sincronização em segundo plano): ' + JSON.stringify([...ocioso]));
  let marca = API.length;
  const chipsC = await (async () => { await abrirAssist(); return p.evaluate(() => [...document.querySelectorAll('.av-chips button')].map(x => x.textContent.trim())); })();
  chk('C1 · chips do executor presentes: "Resumo executivo das pendências de hoje", "Liste as lojas com contrato na Zona Vermelha" e "Como importo OFX?" (o Master pode importar)', ['Resumo executivo das pendências de hoje', 'Liste as lojas com contrato na Zona Vermelha', 'Como importo OFX?'].every(x => chipsC.includes(x)), chipsC);
  chk('C2 · o assistente anuncia o modo executor (versão v15.18 no cabeçalho)', /v15\.1[89]/.test(await painelTxt()));

  /* ---- tabela interativa ---- */
  await perguntar('Liste as lojas de PE do tipo Rua'); u = await ultima();
  let tb = await tabelaChat();
  chk('C3 · "Liste as lojas de PE do tipo Rua" → tabela NO CHAT com as lojas 92, 93 e 94 (a 95, inativa, e a 91, Shopping, ficam de fora), cabeçalho Código/Loja/Cidade/UF/Tipo/Bandeira/Supervisor e os filtros descritos', u.tipo === 'tabela' && igual(tb.linhas.map(l => l[0]), ['92', '93', '94']) && igual(tb.cab.slice(0, 5), ['Código', 'Loja', 'Cidade', 'UF', 'Tipo']) && /UF: PE/.test(u.txt) && /Tipo de loja: Rua/.test(u.txt) && /3 de 3/.test(tb.cont), { u: u.txt.slice(0, 300), tb });
  await p.click('.av-m.av-bot:last-child thead th:nth-child(2) button'); await p.waitForTimeout(150);
  const asc = (await tabelaChat()).linhas.map(l => l[1]), sortAsc = await p.evaluate(() => document.querySelector('.av-m.av-bot:last-child thead th:nth-child(2)').getAttribute('aria-sort'));
  await p.click('.av-m.av-bot:last-child thead th:nth-child(2) button'); await p.waitForTimeout(150);
  const desc = (await tabelaChat()).linhas.map(l => l[1]), sortDesc = await p.evaluate(() => document.querySelector('.av-m.av-bot:last-child thead th:nth-child(2)').getAttribute('aria-sort'));
  chk('C4 · ordenar por coluna: clique em "Loja" ordena A–Z (aria-sort=ascending) e outro clique inverte (descending)', sortAsc === 'ascending' && sortDesc === 'descending' && igual(asc, [...asc].sort((x, y) => x.localeCompare(y, 'pt-BR'))) && igual(desc, [...asc].reverse()), { asc, desc, sortAsc, sortDesc });
  await p.fill('.av-m.av-bot:last-child .av-busca', 'caruaru'); await p.waitForTimeout(250);
  tb = await tabelaChat();
  chk('C5 · filtro rápido da tabela: digitar "caruaru" deixa só a loja 93 e o contador mostra "1 de 1 (filtrado de 3)"', igual(tb.linhas.map(l => l[0]), ['93']) && /1 de 1 \(filtrado de 3\)/.test(tb.cont), tb);
  const csvF = await baixar('.av-m.av-bot:last-child [data-av-exp="csv"]');
  const txtF = csvF.buf.toString('utf8');
  chk('C6 · "Baixar CSV" exporta a VISÃO ATUAL (filtrada): BOM UTF-8, separador ";", CRLF, cabeçalho + só a linha da loja 93', csvF.buf[0] === 0xEF && csvF.buf[1] === 0xBB && csvF.buf[2] === 0xBF && /^﻿Código;Loja;Cidade;UF;Tipo;Bandeira;Supervisor \/ Regional\r\n93;TESTE AV CARUARU;Caruaru;PE;RUA;ESPOSENDE;Joana Reis\r\n$/.test(txtF) && /\.csv$/.test(csvF.nome), { nome: csvF.nome, txtF });
  await p.fill('.av-m.av-bot:last-child .av-busca', ''); await p.waitForTimeout(200);
  const telaOrd = (await tabelaChat()).linhas.map(l => l[0]);
  const csvT = await baixar('.av-m.av-bot:last-child [data-av-exp="csv"]'), linhasT = csvT.buf.toString('utf8').trim().split('\r\n');
  chk('C7 · sem filtro o CSV traz as 3 lojas NA ORDEM DA TELA (a ordenação decrescente de C4 continua valendo: 94, 93, 92) e nenhum CPF/salário', linhasT.length === 4 && igual(linhasT.slice(1).map(l => l.split(';')[0]), telaOrd) && igual(telaOrd, ['94', '93', '92']) && !/\d{3}\.\d{3}\.\d{3}-\d{2}|12345/.test(csvT.buf.toString('utf8')), { linhasT, telaOrd });
  const rede1 = novas(marca).filter(x => !/auditoria|\/docs\/lote/.test(x.k));
  chk('C8 · consulta, ordenação, filtro e CSV: ZERO chamadas novas às Netlify Functions além da sincronização do próprio painel e do registro de auditoria da exportação (como em toda exportação do painel)', rede1.length === 0, rede1);
  note('rede · o CSV gera o mesmo registro de auditoria de qualquer exportação do painel: ' + JSON.stringify(API.slice(marca).filter(x => /auditoria|\/docs\/lote/.test(x.k)).map(x => x.k)));

  /* ---- PDF A4 com farol ---- */
  await perguntar('Lojas × Contratos × Seguros de Pernambuco'); u = await ultima(); tb = await tabelaChat();
  const iz = tb.cab.indexOf('Contrato · zona'), is = tb.cab.indexOf('Seguro · situação');
  chk('C9 · "Lojas × Contratos × Seguros de Pernambuco" → uma linha por loja ativa de PE (91–94) com contrato e seguro; 92 aparece "Sem contrato"/"Sem apólice"; 93 em Zona Vermelha com seguro "Vence em até 30 dias"; 94 Zona Amarela com seguro Expirada', u.tipo === 'tabela' && igual(tb.linhas.map(l => l[0]), ['91', '92', '93', '94']) && iz > 0 && is > 0 && /Verde/.test(tb.linhas[0][iz]) && /Vigente/.test(tb.linhas[0][is]) && /Sem contrato/.test(tb.linhas[1][iz]) && /Sem apólice/.test(tb.linhas[1][is]) && /Vermelha/.test(tb.linhas[2][iz]) && /30 dias/.test(tb.linhas[2][is]) && /Amarela/.test(tb.linhas[3][iz]) && /Expirada/.test(tb.linhas[3][is]), tb);
  const tons = await p.evaluate(() => { const m = [...document.querySelectorAll('.av-m.av-bot')].at(-1); return [...m.querySelectorAll('.av-pill')].map(x => [...x.classList].filter(c => c !== 'av-pill').join(' ') + '|' + getComputedStyle(x).backgroundColor); });
  chk('C10 · na tabela do chat as células de zona/situação são pílulas de farol (verde, âmbar, vermelho e cinza) com cores computadas diferentes entre si', ['av-ok', 'av-warn', 'av-bad', 'av-neutral'].every(k => tons.some(t => t.startsWith(k))) && new Set(tons.map(t => t.split('|')[1])).size >= 4, tons);
  await p.click('.av-m.av-bot:last-child [data-av-exp="pdf"]'); await p.waitForSelector('iframe.prev-folha', { timeout: 20000 }); await p.waitForTimeout(1200);
  const prev = await p.evaluate(() => { const d = document.querySelector('iframe.prev-folha').contentDocument; return { pills: [...d.querySelectorAll('.tp-pill')].map(x => { const cs = d.defaultView.getComputedStyle(x); return { cls: [...x.classList].join(' '), bg: cs.backgroundColor, pca: cs.getPropertyValue('print-color-adjust') || cs.getPropertyValue('-webkit-print-color-adjust'), t: x.textContent.trim() }; }), titulo: d.body.innerText.slice(0, 200), linhas: d.querySelectorAll('table.tp-rel tbody tr').length, legenda: !!d.querySelector('.tp-legenda') }; });
  const rgb = h => { const n = parseInt(h, 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
  chk('C11 · "Gerar PDF A4": abre a PRÉVIA A4 do painel com o relatório da tabela (4 lojas) e as pílulas de farol com as cores do PDF da v15.17 (verde #CDEFD9, âmbar #FFE6A3, vermelho #F9CFCF) e print-color-adjust: exact; legenda ao pé', prev.linhas === 4 && prev.legenda && prev.pills.length >= 6 && prev.pills.some(x => x.bg === rgb('CDEFD9')) && prev.pills.some(x => x.bg === rgb('FFE6A3')) && prev.pills.some(x => x.bg === rgb('F9CFCF')) && prev.pills.every(x => x.pca === 'exact') && /Lojas × Contratos × Seguros/.test(prev.titulo), prev);
  if (LIB && fs.existsSync(path.join(LIB, 'html2canvas.min.js'))) {
    const pdf = await baixar('#modais button:has-text("Baixar PDF")');
    const base = pdf.f.replace(/\.pdf$/, ''); execFileSync('pdftoppm', ['-r', '70', '-png', '-f', '1', '-l', '1', pdf.f, base]); const png = fs.readdirSync(os.tmpdir()).find(x => x.startsWith(path.basename(base)) && x.endsWith('.png'));
    const py = `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB'); px=im.load(); w,h=im.size\ndef perto(c,a,t=14): return all(abs(c[i]-a[i])<=t for i in range(3))\nalvos={'verde':(0xCD,0xEF,0xD9),'ambar':(0xFF,0xE6,0xA3),'vermelho':(0xF9,0xCF,0xCF)}\nout={k:0 for k in alvos}\nfor y in range(h):\n  for x in range(w):\n    c=px[x,y]\n    for k,a in alvos.items():\n      if perto(c,a): out[k]+=1\nprint(out)`;
    fs.writeFileSync(path.join(os.tmpdir(), 'pix1518.py'), py); const pix = execFileSync('python3', ['-I', path.join(os.tmpdir(), 'pix1518.py'), path.join(os.tmpdir(), png)]).toString().trim();
    const o = eval('(' + pix.replace(/'/g, '"').replace(/(\w+):/g, '"$1":') + ')');
    chk('C12 · o PDF A4 BAIXADO (rasterizado a 70 dpi) tem pixels verdes, âmbar e vermelhos das pílulas — as cores de farol da v15.17 sobrevivem ao PDF gerado pelo assistente', o.verde > 30 && o.ambar > 30 && o.vermelho > 30 && /\.pdf$/.test(pdf.nome), { pix, nome: pdf.nome });
  } else console.log('aviso · PDFLIBS não informado: a conferência do PDF baixado (C12) foi pulada');
  await fechaModais();

  /* ---- outras consultas no navegador ---- */
  await perguntar('cruze lojas, faltas e ieo'); u = await ultima(); tb = await tabelaChat();
  const i93 = tb.linhas.find(l => l[0] === '93'), iF = tb.cab.indexOf('Faltas (nº)'), iV = tb.cab.indexOf('Faltas (R$)');
  chk('C13 · "cruze lojas, faltas e ieo" → loja 93 com 3 faltas (só do tipo Falta; a Justificada entra no total do painel) e valor em R$; colunas de IEO presentes', u.tipo === 'tabela' && !!i93 && iF > 0 && iV > 0 && /^\d+$/.test(i93[iF]) && /R\$/.test(i93[iV]) && tb.cab.includes('IEO · pontos') && tb.cab.includes('IEO · zona') && tb.linhas.length === 4, tb);
  await perguntar('liste faltas de caixa em análise acima de R$ 100'); tb = await tabelaChat();
  chk('C14 · "faltas em análise acima de R$ 100" → só a falta de R$ 150,50 da loja 93 (a de R$ 80,00 e a de R$ 45,00 ficam fora)', tb.linhas.length === 1 && /93 · TESTE AV CARUARU/.test(tb.linhas[0][0]) && /150,50/.test(tb.linhas[0].join(' ')), tb);
  await perguntar('liste lojas de SP'); u = await ultima(); tb = await tabelaChat();
  chk('C15 · UF que não existe na rede ("SP") → tabela vazia com o filtro "UF: SP" (e nunca todas as lojas)', u.tipo === 'tabela' && tb.linhas.length === 1 && /Nenhum registro/.test(tb.linhas[0][0]) && /UF: SP/.test(u.txt), { tb, txt: u.txt.slice(0, 160) });
  await perguntar('liste os gerentes das lojas de PE'); u = await ultima(); tb = await tabelaChat();
  const avisoAlc = await p.evaluate(() => [...document.querySelectorAll('.av-m.av-bot:last-child .av-aviso')].map(x => x.textContent).join(' | '));
  chk('C16 · alcance de Pessoal respeitado: o Master ainda sem vínculo no RH tem a "equipe" vazia → a tabela sai vazia e o assistente EXPLICA o alcance e como ampliar ("Ver Base Inteira"), em vez de mostrar a base inteira por conta própria', tb.linhas.length === 1 && /Nenhum registro/.test(tb.linhas[0][0]) && /Alcance em Gestão de Pessoal/.test(avisoAlc) && /Ver Base Inteira/.test(avisoAlc), { tb, avisoAlc });
  await p.evaluate(() => { Pessoal.ui.verBase = true; });   // o Master marca "Ver Base Inteira" na tela de Pessoal
  await perguntar('liste os gerentes das lojas de PE'); u = await ultima(); tb = await tabelaChat();
  const todoChat = await painelTxt();
  chk('C16b · LGPD no navegador: com a base inteira liberada, "liste os gerentes das lojas de PE" mostra Nome/Cargo/Loja/Situação dos gerentes (Tacaruna, Caruaru, Garanhuns) e NENHUM CPF nem salário (111.444.777-35 / 11144477735 / 12.345,67 existem no banco) aparece no painel', igual(tb.cab, ['Nome', 'Cargo', 'Loja', 'Situação']) && ['Gerente Tacaruna Teste', 'Gerente Caruaru Teste', 'Gerente Garanhuns Teste'].every(n => tb.linhas.some(l => l[0] === n)) && !tb.linhas.some(l => /Vendedora/.test(l[0])) && !/111\.?444\.?777|11144477735|12\.?345,?67|12345/.test(todoChat), tb);
  const csvG = await baixar('.av-m.av-bot:last-child [data-av-exp="csv"]');
  chk('C17 · o CSV de colaboradores também não tem CPF, salário nem PDI', !/\d{3}\.?\d{3}\.?\d{3}-?\d{2}|12\.?345|salario|salário|pdi/i.test(csvG.buf.toString('utf8')) && /^﻿Nome;Cargo;Loja;Situação/.test(csvG.buf.toString('utf8')), csvG.buf.toString('utf8').slice(0, 200));
  for (const [qq, k] of [['mostre o salário do gerente da loja 91', 'restrito'], ['liste colaboradores com salário acima de 5000', 'bloqueado'], ['tabela de lojas com notas de pdi', 'bloqueado']]) {
    await perguntar(qq); u = await ultima(); const tp = await painelTxt();
    chk(`C18 · "${qq}" → ${k}; nenhuma tabela e nenhum valor no chat`, ['restrito', 'bloqueado'].includes(u.tipo) && !(await p.evaluate(() => !!document.querySelector('.av-m.av-bot:last-child .av-tabela'))) && !/12\.?345|11144477735|111\.444\.777/.test(tp), u);
  }
  await p.keyboard.press('Escape');

  /* ---- ações assistidas: abre e pré-preenche, nunca grava ---- */
  console.log('\n=== C · ações assistidas (pré-preenchimento com confirmação humana) ===');
  const dbFaltas = () => psql("select count(*) || '|' || coalesce(string_agg(caminho || ':' || jsonb_array_length(dados->'itens'), ',' order by caminho), '') from documentos where colecao='faltas'");
  const dbViagens = () => psql("select count(*) from documentos where colecao='funcionarios/_viagens/pedidos'");
  const dbLoja = id => psql(`select md5(dados::text) from documentos where caminho='lojas/${id}'`);
  const F0 = dbFaltas(), V0 = dbViagens(), L0 = dbLoja('loja-093'); marca = API.length;
  await perguntar('Lançar falta de caixa de R$ 45 na loja 093'); u = await ultima(); await p.waitForSelector('#f_valor', { timeout: 15000 }); await p.waitForTimeout(500);
  const fm = await p.evaluate(() => ({ valor: document.querySelector('#f_valor').value, loja: document.querySelector('#f_lojaId').value, tipo: document.querySelector('#f_tipo').value, data: document.querySelector('#f_data').value, rota: App.rota + '/' + Retaguarda.ui.aba, fechado: document.querySelector('.av-painel').hidden, titulo: [...document.querySelectorAll('#modais .overlay')].at(-1).innerText.slice(0, 40) }));
  chk('C19 · "Lançar falta de caixa de R$ 45 na loja 093": o painel vai para Retaguarda › Faltas de Caixa e abre "Lançar falta de caixa" JÁ PREENCHIDO (loja 93, tipo Falta, valor 45, data padrão do formulário); o painel do assistente se recolhe', /nada foi gravado/i.test(u.txt) && /Lançar/.test(u.txt) && fm.valor === '45' && fm.loja === 'loja-093' && fm.tipo === 'Falta' && /^\d{4}-\d{2}-\d{2}$/.test(fm.data) && fm.rota === 'retaguarda/faltas' && fm.fechado && /Lançar falta/.test(fm.titulo), { fm, u: u.txt.slice(0, 200) });
  chk('C20 · NADA foi gravado com o formulário aberto: o banco de faltas é o mesmo de antes e nenhuma escrita foi enviada ao servidor (só sincronização de leitura)', dbFaltas() === F0 && escritas(marca).length === 0, { F0, agora: dbFaltas(), w: escritas(marca) });
  await p.evaluate(() => { [...document.querySelectorAll('#modais .overlay')].at(-1).querySelectorAll('button').forEach(b => { if (b.textContent.trim() === 'Cancelar') b.click(); }); }); await p.waitForTimeout(500);
  chk('C21 · cancelar o formulário também não grava nada (banco idêntico)', dbFaltas() === F0 && !(await p.evaluate(() => document.querySelectorAll('#modais .overlay').length)));
  /* o clique humano em "Lançar" é o que grava: mesmo pré-preenchimento, agora confirmado por uma pessoa (loja 94, para não mexer nos totais da 93 usados adiante) */
  await perguntar('Lançar falta de caixa de R$ 45 na loja 094'); await p.waitForSelector('#f_valor', { timeout: 15000 }); await p.waitForTimeout(400);
  const antes94 = psql("select count(*) from documentos where caminho like 'faltas/%\\_loja-094'");
  await p.evaluate(() => { const o = [...document.querySelectorAll('#modais .overlay')].at(-1); const set = (s, i) => { const e = o.querySelector(s); if (e && e.options && e.options.length > i) { e.selectedIndex = i; e.dispatchEvent(new Event('change', { bubbles: true })); } }; set('#ftCx', 1); set('#ftLider', 1); const t = o.querySelector('#ftCxTxt'); if (t && !t.value) { t.value = 'Caixa 9'; t.dispatchEvent(new Event('input', { bubbles: true })); } [...o.querySelectorAll('button')].find(b => b.textContent.trim() === 'Lançar').click(); });
  let gravou = false; for (let k = 0; k < 40 && !gravou; k++) { await p.waitForTimeout(250); gravou = psql("select count(*) from documentos where caminho like 'faltas/%\\_loja-094'") !== '0'; }
  const gravada = psql("select dados->'itens'->0 from documentos where caminho like 'faltas/%\\_loja-094' limit 1");
  chk('C22 · SÓ depois do clique humano em "Lançar" a falta é gravada: antes do clique não havia lançamento novo da loja 94 e depois há um documento com valor 45,00, tipo Falta e situação "Em análise"', antes94 === '0' && gravou && /"valor": 45/.test(gravada) && /Em an/.test(gravada) && /"tipo": "Falta"/.test(gravada), { antes94, gravou, gravada });
  psql("DELETE FROM documentos WHERE caminho like 'faltas/%\\_loja-094'");   // limpa o lançamento de teste (não é dado do cliente)

  marca = API.length;
  await perguntar('Nova viagem de Caruaru para Recife de 12/01 a 15/01'); u = await ultima(); await p.waitForSelector('#f_ida', { timeout: 20000 }); await p.waitForTimeout(800);
  const vm = await p.evaluate(() => { const val = e => e.tagName === 'SELECT' ? (e.selectedOptions[0]?.textContent || '') : e.value; return ({ ida: document.querySelector('#f_ida').value, volta: document.querySelector('#f_volta').value, destino: val(document.querySelector('#vgCidade')), destinoUF: val(document.querySelector('#vgUF')), origem: val(document.querySelector('#vgOCidade')), origemUF: val(document.querySelector('#vgOUF')), nota: [...document.querySelectorAll('#modais .overlay')].at(-1).innerText, rota: App.rota }); });
  chk('C23 · "Nova viagem de Caruaru para Recife de 12/01 a 15/01" → solicitação aberta com origem Caruaru/PE, destino Recife/PE, ida 12/01 e volta 15/01 (próximo ano), com a nota "Pré-preenchido pelo Assistente Virtual… Nada foi gravado"', /nada foi gravado/i.test(u.txt) && /Enviar solicitação/.test(u.txt) && /Recife/.test(vm.destino) && /Pernambuco/.test(vm.destinoUF) && /Caruaru/.test(vm.origem) && /Pernambuco/.test(vm.origemUF) && /-01-12$/.test(vm.ida) && /-01-15$/.test(vm.volta) && /Pré-preenchido pelo Assistente Virtual/.test(vm.nota) && /Nada foi gravado/.test(vm.nota) && vm.rota === 'viagens', vm);
  chk('C24 · a solicitação de viagem não foi enviada: nenhum pedido novo no banco e nenhuma escrita enviada (as consultas de cidade usam o serviço público do IBGE, como o formulário sempre fez — não são Netlify)', dbViagens() === V0 && escritas(marca).length === 0, { V0, agora: dbViagens(), w: escritas(marca) });
  await fechaModais();
  marca = API.length;
  await perguntar('Abrir ficha da loja 093'); u = await ultima(); await p.waitForFunction(() => [...document.querySelectorAll('#modais .overlay')].some(o => /Editar · TESTE AV CARUARU/.test(o.innerText)), null, { timeout: 15000 });
  chk('C25 · "Abrir ficha da loja 093" → abre "Editar · TESTE AV CARUARU" (Master pode editar); a ficha só muda quando alguém salva — o banco da loja continua idêntico', /nada foi gravado|Ficha|ficha/i.test(u.txt) && dbLoja('loja-093') === L0 && escritas(marca).length === 0 && await p.evaluate(() => [...document.querySelectorAll('#modais .overlay')].some(o => /Salvar/.test(o.innerText))), u.txt.slice(0, 200));
  await fechaModais();

  /* ---- perfil restrito: bloqueio das ações e das consultas ---- */
  console.log('\n=== C · perfil sem permissão (matriz de acesso) ===');
  await p.evaluate(() => { window.__canOrig = Auth.can.bind(Auth); window.__podeCriarOrig = Viagens.podeCriar.bind(Viagens); const neg = new Set(['retaguarda.faltas.lancar', 'lojas.editar', 'lojas.contratos.ver', 'lojas.contratos.editar', 'pessoal.ver', 'pessoal.salario.ver', 'rh.ver', 'rh.ver_salarios', 'pdi.ver', 'fcx.dfc.ver', 'fcx.dfc.importar']); Auth.can = k => !neg.has(k) && window.__canOrig(k); Viagens.podeCriar = () => false; });
  marca = API.length;
  await perguntar('Lançar falta de caixa de R$ 45 na loja 093'); u = await ultima(); await p.waitForTimeout(500);
  chk('C26 · sem permissão de lançar falta: "Sem permissão para essa ação", nenhum formulário aberto, nenhum botão de execução e nada gravado', u.tipo === 'bloqueado' && /Sem permissão para essa ação/.test(u.txt) && /Nada foi aberto nem gravado/.test(u.txt) && !(await p.evaluate(() => document.querySelectorAll('#modais .overlay').length)) && dbFaltas() === F0, u);
  await perguntar('Nova viagem para Recife'); u = await ultima();
  chk('C27 · sem permissão de solicitar viagem: bloqueado, sem formulário', u.tipo === 'bloqueado' && !(await p.evaluate(() => document.querySelectorAll('#modais .overlay').length)), u);
  await perguntar('Abrir ficha da loja 093'); u = await ultima(); await p.waitForTimeout(800);
  chk('C28 · sem permissão de editar lojas: a ficha abre SOMENTE PARA CONSULTA (o assistente avisa que o perfil não edita)', /somente para consulta/.test(u.txt), u.txt.slice(0, 200));
  await fechaModais();
  await perguntar('Lojas × Contratos × Seguros de Pernambuco'); u = await ultima();
  chk('C29 · sem acesso a Contratos: o cruzamento Lojas × Contratos × Seguros é BLOQUEADO por inteiro (nenhuma tabela, nem a parte de seguros)', u.tipo === 'bloqueado' && !(await p.evaluate(() => !!document.querySelector('.av-m.av-bot:last-child .av-tabela'))), u);
  await perguntar('liste os gerentes das lojas de PE'); u = await ultima();
  chk('C30 · sem acesso a Pessoal: "liste os gerentes" bloqueado, nenhum nome de colaborador no chat', u.tipo === 'bloqueado' && !/Gerente Caruaru Teste|Vendedora Boa Vista|Gerente Garanhuns/.test(u.txt), u);
  await perguntar('Como importo OFX?'); u = await ultima();
  chk('C31 · sem permissão de importar extrato: o guia é bloqueado e não oferece "Levar até a tela"', u.tipo === 'bloqueado' && !u.botoes.some(x => /Levar até a tela/.test(x)), u);
  const direto = await p.evaluate(async () => { const r1 = await Exec1518.executar({ tipo: 'falta', lojaId: 'loja-093', valor: 45 }); const r2 = Exec1518.acesso('contratos'); const r3 = Exec1518.acesso('colaboradores'); return { r1, r2, r3, modais: document.querySelectorAll('#modais .overlay').length }; });
  chk('C32 · o executor também recusa a chamada DIRETA (sem passar pelo chat): executar(falta) → ok:false e nenhum modal; acesso a Contratos e Colaboradores → texto do motivo', direto.r1 && direto.r1.ok === false && direto.modais === 0 && typeof direto.r2 === 'string' && typeof direto.r3 === 'string', direto);
  await p.evaluate(() => { Auth.can = window.__canOrig; Viagens.podeCriar = window.__podeCriarOrig; }); await p.keyboard.press('Escape');

  /* ---- cobrança, WhatsApp e resumo ---- */
  console.log('\n=== C · cobranças, resumo executivo e WhatsApp ===');
  marca = API.length;
  await perguntar('Cobrar supervisor da loja 093 sobre faltas de caixa'); u = await ultima();
  const wa = await p.evaluate(() => { const a = document.querySelector('.av-m.av-bot:last-child a[data-av-wa]'); return a ? { href: a.href, target: a.target, rel: a.rel, txt: a.textContent.trim() } : null; });
  const textoWA = wa ? decodeURIComponent(wa.href.replace('https://wa.me/?text=', '')) : '';
  chk('C33 · cobrança: texto pronto para a supervisora (Joana) com a loja 93 e as faltas de caixa em análise; botão "Abrir no WhatsApp" com link https://wa.me/?text=… (nova aba, rel=noopener), cujo conteúdo é o texto exibido; sem telefone, sem CPF', u.tipo === 'texto' && !!wa && /^https:\/\/wa\.me\/\?text=/.test(wa.href) && !/wa\.me\/\d/.test(wa.href) && wa.target === '_blank' && /noopener/.test(wa.rel) && /Joana/.test(textoWA) && /93 · TESTE AV CARUARU/.test(textoWA) && /faltas de caixa/.test(textoWA) && /R\$\s?230,50/.test(textoWA) && !/\d{3}\.\d{3}\.\d{3}-\d{2}/.test(textoWA) && /Abrir no WhatsApp/.test(wa.txt), { wa, textoWA });
  const rotaAntes = await p.evaluate(() => App.rota), urlAntes = p.url();
  await p.click('.av-m.av-bot:last-child a[data-av-wa]'); await p.waitForTimeout(800);
  chk('C34 · clicar em "Abrir no WhatsApp" abre o wa.me em OUTRA aba com o texto e não tira o painel do lugar (mesma rota, mesma URL)', WA.length >= 1 && /^https:\/\/wa\.me\/\?text=/.test(WA[0]) && decodeURIComponent(WA[0].replace('https://wa.me/?text=', '')) === textoWA && await p.evaluate(() => App.rota) === rotaAntes && p.url() === urlAntes, { WA: WA.map(x => x.slice(0, 80)) });
  await p.evaluate(() => [...document.querySelectorAll('.av-m.av-bot:last-child button')].find(b => /Copiar texto/.test(b.textContent)).click()); await p.waitForTimeout(500);
  const copiado = await p.evaluate(async () => { let clip = null; try { clip = await navigator.clipboard.readText(); } catch { } return { rot: [...document.querySelectorAll('.av-m.av-bot:last-child button')].find(b => /Copiad|Copiar/.test(b.textContent))?.textContent.trim(), clip, texto: document.querySelector('.av-m.av-bot:last-child .av-texto')?.innerText || '' }; });
  chk('C35 · "Copiar texto" confirma ("Copiado ✓") e, quando o navegador deixa ler a área de transferência, ela contém exatamente o texto da cobrança', /Copiado/.test(copiado.rot) && (copiado.clip === null || copiado.clip.replace(/\s+/g, ' ').trim() === copiado.texto.replace(/\s+/g, ' ').trim()), copiado);
  await perguntar('Cobrar supervisor da loja 099'); u = await ultima();
  chk('C36 · cobrança para loja inexistente → "Loja não encontrada", sem texto genérico e sem link do WhatsApp', u.tipo === 'naoentendi' && !(await p.evaluate(() => !!document.querySelector('.av-m.av-bot:last-child a[data-av-wa]'))), u);
  await perguntar('Resumo executivo das pendências de hoje'); u = await ultima();
  const wa2 = await p.evaluate(() => document.querySelector('.av-m.av-bot:last-child a[data-av-wa]')?.href || '');
  chk('C37 · resumo executivo: texto com data de hoje, blocos de pendências e rodapé de LGPD; link wa.me; sem valores de aluguel (15.000 / 8.000 / 6.000), sem CPF, sem salário', u.tipo === 'texto' && /RESUMO EXECUTIVO/.test(u.txt) && /salários, PDI, DFC e CPF não entram/.test(u.txt) && /^https:\/\/wa\.me\/\?text=/.test(wa2) && !/15\.?000|8\.?000|6\.?000|12\.?345|\d{3}\.\d{3}\.\d{3}-\d{2}/.test(u.txt), u.txt.slice(0, 300));
  const rede2 = novas(marca);
  chk('C38 · consultas de cobrança, WhatsApp, copiar e resumo: ZERO chamadas novas às Netlify Functions e zero escritas', rede2.length === 0 && escritas(marca).length === 0, { rede2, w: escritas(marca) });

  /* ---- guia "Como faço para…" ---- */
  console.log('\n=== C · guia "Como faço para…" com destaque na tela ===');
  /* controle: o MESMO destino aberto à mão (sem assistente) — as requisições de abrir a tela do FCX são do próprio painel; o guia não pode pedir mais que isso */
  await abreLojas(); marca = API.length;
  await p.evaluate(() => { FCX.ui.aba = 'dfc'; App.ir('fcx'); }); await p.waitForTimeout(3500);
  const controleFCX = new Set(API.slice(marca).map(x => norm(x.k)));
  await abreLojas(); await p.waitForTimeout(1500); marca = API.length;
  await perguntar('Como importo OFX?'); u = await ultima();
  const passos = await p.evaluate(() => [...document.querySelectorAll('.av-m.av-bot:last-child ol li')].map(x => x.textContent.trim()));
  chk('C39 · "Como importo OFX?" → guia numerado (≥ 4 passos, com "Importar Extrato") e o botão "Levar até a tela e destacar" — sem repetir saldo nem extrato', u.tipo === 'guia' && passos.length >= 4 && passos.some(x => /Importar Extrato/.test(x)) && u.botoes.includes('Levar até a tela e destacar') && !/saldo\s*:?\s*R\$/i.test(u.txt), { passos, u: u.botoes });
  await p.evaluate(() => [...document.querySelectorAll('.av-m.av-bot:last-child button')].find(b => /Levar até a tela/.test(b.textContent)).click());
  await p.waitForFunction(() => document.querySelector('.av-destaque'), null, { timeout: 15000 }).catch(() => { });
  const dst = await p.evaluate(() => { const e = document.querySelector('.av-destaque'); return { rota: App.rota, achou: !!e, tag: e ? e.tagName + '.' + e.className : '', txt: e ? e.textContent.trim().slice(0, 40) : '', outline: e ? getComputedStyle(e).outlineColor + '|' + getComputedStyle(e).outlineStyle : '' , fechado: document.querySelector('.av-painel').hidden }; });
  chk('C40 · "Levar até a tela e destacar": navega até FCX › DFC e acende (contorno dourado) o botão "Importar Extrato (OFX / Excel)"; o painel do assistente se recolhe', dst.rota === 'fcx' && dst.achou && /Importar/.test(dst.txt) && /rgb\(201, 153, 58\)/.test(dst.outline) && dst.fechado, dst);
  await p.evaluate(() => { App.render(); }); await p.waitForTimeout(900);
  chk('C41 · o destaque sobrevive a um redesenho da tela (o painel troca os elementos ao terminar de carregar): continua aceso no elemento novo', await p.evaluate(() => document.querySelectorAll('.av-destaque').length === 1));
  await p.evaluate(() => { document.addEventListener('click', e => e.preventDefault(), { capture: true, once: true }); document.querySelector('.av-destaque').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); await p.waitForTimeout(300);
  chk('C42 · quem clica é a pessoa: ao clicar no botão destacado o destaque se apaga (o assistente nunca clicou nem importou nada)', await p.evaluate(() => document.querySelectorAll('.av-destaque').length === 0));
  const redeGuia = API.slice(marca).filter(x => !POLL.test(x.k) && !ocioso.has(norm(x.k)) && !controleFCX.has(norm(x.k)));
  chk('C43 · o guia não faz chamadas novas às Netlify Functions: tudo o que apareceu é sincronização do painel ou o que abrir a tela do FCX à mão já pede (controle manual), e nenhuma escrita', redeGuia.length === 0 && escritas(marca).length === 0, { redeGuia, w: escritas(marca) });
  await perguntar('Como cadastro um contrato?'); u = await ultima();
  chk('C44 · guias de contrato, falta de caixa e viagem também existem (passo a passo + botão)', u.tipo === 'guia' && u.botoes.includes('Levar até a tela e destacar') && (await (async () => { await perguntar('Como lanço uma falta de caixa?'); const a = await ultima(); await perguntar('Como solicito uma viagem?'); const b2 = await ultima(); return a.tipo === 'guia' && b2.tipo === 'guia'; })()), u);
  await p.keyboard.press('Escape');

  /* ---- perguntas da v15.17 seguem iguais com o executor ligado ---- */
  console.log('\n=== C · compatibilidade com a v15.17 ===');
  await abreLojas();
  await perguntar('Contratos na Zona Amarela ou Vermelha'); u = await ultima();
  chk('C45 · as perguntas rápidas da v15.17 continuam respondendo como antes (pendência, não tabela): contratos Zona Vermelha 1 / Amarela 1, sem valor de aluguel no chat', u.tipo === 'pendencia' && /Zona Vermelha[^:]*: 1/.test(u.txt) && /Amarela[^:]*: 1/.test(u.txt) && !/8\.?000|15\.?000|6\.?000/.test(u.txt), u.txt.slice(0, 300));
  await perguntar('Quais lojas estão faltando cadastro?'); u = await ultima();
  chk('C46 · o diagnóstico de cadastro e o guia de navegação da v15.17 seguem iguais ("onde vejo o seguro da loja 091?" → caminho + "Abrir agora")', u.tipo === 'diagnostico' && await (async () => { await perguntar('Onde vejo o seguro da loja 091?'); const a = await ultima(); return a.tipo === 'navegacao' && a.botoes.includes('Abrir agora'); })());
  await perguntar('qual a capital da França'); u = await ultima();
  chk('C47 · pergunta fora do escopo continua pedindo consentimento antes de qualquer IA (nada é enviado sozinho)', /Usar a IA|não entendi|entendi/i.test(u.txt));
  await p.keyboard.press('Escape');

  /* ===================================================== D · Regra de Ouro e segurança ===================================================== */
  console.log('\n=== D · Regra de Ouro e segurança ===');
  chk('D1 · fcx.html, contabilidade.html e contabilidade_v1391.html byte a byte iguais à v15.17', md5('public/fcx.html') === 'e0b1814410c17332b6225c2b39682ba7' && md5('public/contabilidade.html') === 'a41642fbe1908cac67d067b66dfcd4aa' && md5('public/contabilidade_v1391.html') === 'ea73d20b5f2769c8c2dd20323b71f3d5');
  const idx = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
  chk('D2 · a Falco fica fora: a camada só liga com !Ambiente.rc (guarda g1518) e o código da Falco (v16.0-falco) não é tocado', /const g1518 = \(\) => \{ try \{ return !Ambiente\.rc && Recursos\.ativo\('gestao_v1518'\); \} catch \{ return false; \} \};/.test(idx));
  const novoBloco = idx.slice(idx.indexOf('/* ---- v15.18 · '), idx.indexOf('/* ---- fim do hotfix v15.18 ---- */'));
  chk('D3 · o bloco novo do painel é só o da v15.18 (não mexe em nenhum tema da Falco) e o seletor do azul é restrito ao Modo Diurno: html.az1518[data-theme="diurno"]', novoBloco.length > 1000 && !/falco_(imperial|midnight|slate)/.test(novoBloco) && /html\.az1518\[data-theme="diurno"\]/.test(novoBloco) && !/\[data-theme="dark"\]/.test(novoBloco));
  const segredo = idx + fs.readFileSync(path.join(ROOT, 'public/assistente-virtual.js'), 'utf8') + fs.readFileSync(new URL(import.meta.url).pathname, 'utf8');
  chk('D4 · nenhuma chave ou segredo real no painel, no assistente ou nesta suíte (sem "sk-…" de verdade e sem STORAGE_SECRET literal)', !/sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}/.test(segredo.replace(/sk-ant-CHAVE-FICTICIA-SO-PARA-TESTE-123456/g, '')) && !/STORAGE_SECRET\s*[=:]\s*['"][^'"]{6,}/.test(segredo));
  chk('D5 · nenhum erro de JavaScript no console durante todo o roteiro', errs.length === 0, errs.slice(0, 5));
  await b.close();
  console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); if (FAIL.length) console.log('FALHARAM:\n - ' + FAIL.join('\n - '));
  process.exit(FAIL.length ? 1 : 0);
})().catch(e => { console.error('ERRO', e); process.exit(2); });

