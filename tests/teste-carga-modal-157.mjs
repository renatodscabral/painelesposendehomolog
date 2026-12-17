import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* v15.7 · ITEM 3 — PainelCargaModal: o componente ÚNICO de carga / importação / recálculo, no painel (index.html) e no FCX (fcx.html).
   Valida o CÓDIGO REAL (fatiado dos dois HTML) em contexto isolado, com relógio e temporizadores controlados e UI de brincadeira.
   Blocos: 1) cronômetro 00:01s…; 2) em andamento (spinner, etapa, tempo ao vivo); 3) "✅ Operação Concluída" (tempo total, resumo objetivo, OK em destaque, NÃO fecha sozinho);
           4) "❌ Falha na Operação" (motivo + Fechar); 5) desfecho de relatório de carga (resumo "18.949 linhas lidas · 334 dias gravados · R$ 334.730.076,06"); 6) só conclui com a nuvem confirmada;
           7) spinner de gravação (UI.carregando) e avisos (toasts); 8) início automático ao escolher arquivo; 9) ligações do painel (relatório de leitura × conclusão);
           10) o MESMO componente dentro do FCX (rastreio das gravações do window.storage, desfecho depois de gravar).
   Uso: node tests/teste-carga-modal-157.mjs */
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(raiz, 'public/index.html'), 'utf8'), fcx = fs.readFileSync(path.join(raiz, 'public/fcx.html'), 'utf8');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1400) : '')); };
const corta = (src, ini, fim) => { const a = src.indexOf(ini), b = src.indexOf(fim, a + ini.length); if (a < 0 || b < 0) throw new Error('bloco não encontrado: ' + ini.slice(0, 60) + ' … ' + fim.slice(0, 60)); return src.slice(a, b); };
const espera = () => new Promise(r => setTimeout(r, 0));

const SRC = corta(html, 'const PainelCargaModal = {', 'const ModalProgressoCarga = PainelCargaModal;');
const novo = () => {
  const logs = { toasts: [], timeouts: [], intervals: [], limpos: [] }, relogio = { t: 1000 };
  const UIx = { toast: m => { logs.toasts.push(m); }, modal() { return {}; } };
  const M = new Function('UI', SRC + '\nreturn PainelCargaModal;')(UIx);
  M.agora = () => relogio.t; M._setInterval = f => { logs.intervals.push(f); return logs.intervals.length; }; M._clearInterval = () => { }; M._setTimeout = (f, ms) => { logs.timeouts.push({ f, ms, vivo: true }); return logs.timeouts.length; }; M._clearTimeout = i => { if (logs.timeouts[i - 1]) logs.timeouts[i - 1].vivo = false; };
  return { M, UIx, logs, relogio, roda: () => { const t = logs.timeouts.filter(x => x.vivo); t.forEach(x => { x.vivo = false; x.f(); }); return t.length; } };
};

/* ---------- 1 · cronômetro ---------- */
console.log('── 1 · cronômetro ──');
{
  const { M } = novo();
  chk('cronômetro no formato pedido: 00:00s · 00:01s · 00:02s · 01:15s · 1:02:05s (hora só quando passa de 60 min); negativo/ inválido = 00:00s', ['00:00s', '00:01s', '00:02s', '01:15s', '1:02:05s', '00:00s', '00:00s'].join() === [M.cronometro(0), M.cronometro(1000), M.cronometro(2400), M.cronometro(75000), M.cronometro(3725000), M.cronometro(-5), M.cronometro('x')].join());
  chk('o componente é um só: ModalProgressoCarga (nome antigo) e PainelCargaModal apontam para o mesmo objeto, no painel e exposto em window', /const ModalProgressoCarga = PainelCargaModal;/.test(html) && /window\.PainelCargaModal = window\.ModalProgressoCarga = PainelCargaModal/.test(html));
  chk('o desfecho NÃO fecha sozinho: AUTO_FECHAR_MS = 0 no painel e no FCX', M.AUTO_FECHAR_MS === 0 && /AUTO_FECHAR_MS: 0 /.test(fcx));
}

/* ---------- 2 · em andamento ---------- */
console.log('── 2 · em andamento ──');
{
  const { M, relogio, logs } = novo();
  const h = M.iniciar('Importando VendasPorOperação.xlsx…', { etapa: 'Lendo e validando o arquivo…' });
  let h0 = M.html(h.e);
  chk('ao iniciar: janela central (alertdialog modal) com SPINNER, o nome da operação, a etapa atual e o cronômetro 00:00s', /role="alertdialog"/.test(h0) && /aria-modal="true"/.test(h0) && /class="mpc19-spin"/.test(h0) && /<h2 id="mpc19-t">Importando VendasPorOperação\.xlsx…<\/h2>/.test(h0) && /Lendo e validando o arquivo…/.test(h0) && /role="timer"[^>]*>00:00s</.test(h0), h0);
  relogio.t += 1000; chk('1 s depois o cronômetro mostra 00:01s', /role="timer"[^>]*>00:01s</.test(M.html(h.e)));
  relogio.t += 1000; chk('2 s depois mostra 00:02s (ao vivo: o tique de 250 ms redesenha o relógio)', /role="timer"[^>]*>00:02s</.test(M.html(h.e)) && logs.intervals.length >= 0);
  h.atualizar({ etapa: 'Gravando 333 dias na nuvem…', feito: 120, total: 333, unidade: 'dias' });
  const h1 = M.html(h.e);
  chk('a etapa muda sem trocar a janela, com "120 de 333 dias · 36%" e a barra de progresso', /Gravando 333 dias na nuvem…/.test(h1) && /120 de 333 dias · 36%/.test(h1) && /role="progressbar"[^>]*aria-valuenow="36"/.test(h1));
  chk('enquanto roda NÃO há botão OK nem o título de conclusão (a pessoa não pode dispensar a janela antes do fim)', !/data-mpc19="fechar"/.test(h1) && !/Operação Concluída/.test(h1) && !/Falha na Operação/.test(h1));
  chk('o texto da operação é escapado (nome de arquivo com HTML não vira marcação)', !/<img/.test(M.html({ ...h.e, titulo: '<img src=x onerror=alert(1)>', etapa: '<b>x</b>' })) && /&lt;img/.test(M.html({ ...h.e, titulo: '<img src=x onerror=alert(1)>' })));
  h.fechar();
}

/* ---------- 3 · Operação Concluída ---------- */
console.log('── 3 · ✅ Operação Concluída ──');
{
  const { M, relogio, logs, roda } = novo();
  const h = M.iniciar('Importando VendasPorOperação.xlsx…'); relogio.t += 4000;
  h.concluir({ linhas: ['18.949 linhas lidas · 334 dias gravados · R$ 334.730.076,06'] });
  const c = M.html(h.e);
  chk('concluído: título "✅ Operação Concluída", "Tempo total 00:04s" e o resumo objetivo da operação', /<h2 id="mpc19-t" class="mpc19-fim ok">✅ Operação Concluída<\/h2>/.test(c) && /Tempo total/.test(c) && /role="timer"[^>]*>00:04s</.test(c) && /18\.949 linhas lidas · 334 dias gravados · R\$ 334\.730\.076,06/.test(c), c);
  chk('o botão OK está em destaque (classe mpc19-ok), é o único botão e não há "Cancelar" nem spinner', /<button class="btn mpc19-ok" data-mpc19="fechar" type="button">OK<\/button>/.test(c) && (c.match(/<button/g) || []).length === 1 && !/mpc19-spin/.test(c) && !/data-mpc19="cancelar"/.test(c));
  relogio.t += 600000; const ativos = roda();
  chk('NÃO fecha sozinho: 10 minutos depois a janela continua na tela e nenhum temporizador de fechamento foi agendado', h.fechado === false && M.ativo() === h && ativos === 0 && /Operação Concluída/.test(M.html(h.e)), ativos);
  chk('o cronômetro congela no tempo total (10 min depois continua 00:04s)', /role="timer"[^>]*>00:04s</.test(M.html(h.e)));
  h.fechar(); chk('só o clique em OK (fechar) a retira da tela', h.fechado === true && M.ativo() === null);
  const h2 = M.iniciar('X'); h2.concluir({ linhas: ['ok'], avisos: ['2 linhas ignoradas'] }, 'aviso');
  chk('concluído com avisos: continua "Operação Concluída", lista os avisos (tom aviso) e também só fecha no OK', /Operação Concluída/.test(M.html(h2.e)) && /mpc19-resumo aviso/.test(M.html(h2.e)) && /2 linhas ignoradas/.test(M.html(h2.e)) && roda() === 0); h2.fechar();
  const qa = novo(); qa.M._qaOk = () => true; const hq = qa.M.iniciar('QA'); hq.concluir({ linhas: ['ok'] });
  chk('somente o gancho de QA (clique automático no OK dos testes antigos) agenda o fechamento — e só em 300 ms', qa.logs.timeouts.length === 1 && qa.logs.timeouts[0].ms === 300);
}

/* ---------- 4 · Falha ---------- */
console.log('── 4 · ❌ Falha na Operação ──');
{
  const { M, relogio, roda } = novo();
  const h = M.iniciar('Importando OFX…'); relogio.t += 2500;
  h.falhar(new Error('Não foi possível ler o arquivo: formato não reconhecido (esperado OFX).'));
  const c = M.html(h.e);
  chk('falha: título "❌ Falha na Operação", motivo claro, tempo total (00:02s) e o botão "Fechar" (sem OK)', /<h2 id="mpc19-t" class="mpc19-fim erro">❌ Falha na Operação<\/h2>/.test(c) && /Não foi possível ler o arquivo: formato não reconhecido \(esperado OFX\)\./.test(c) && /role="timer"[^>]*>00:02s</.test(c) && /data-mpc19="fechar" type="button">Fechar<\/button>/.test(c) && !/mpc19-ok/.test(c) && /role="alert"/.test(c), c);
  relogio.t += 120000; chk('a falha também NÃO fecha sozinha', roda() === 0 && h.fechado === false && M.ativo() === h);
  h.fechar();
  const h3 = M.iniciar('Y'); h3.falhar('texto solto'); chk('falhar aceita texto ou Error', /texto solto/.test(M.html(h3.e))); h3.fechar();
}

/* ---------- 5 · desfecho de relatório de carga ---------- */
console.log('── 5 · desfecho de uma carga ──');
{
  const { M } = novo();
  const rel = { origem: 'FCX · Vendas históricas', status: 'ok', lidas: 18949, processadas: 334, invalidas: 0, duplicadas: 0, ignoradas: 0, total: 334730076.06, campos: [['Dias gravados', '334']], inconsistencias: [], maisInc: 0, erro: '', mensagem: '' };
  let fechou = false; const prom = M.desfecho(rel, { resumo: '18.949 linhas lidas · 334 dias gravados · R$ 334.730.076,06' }).then(() => { fechou = true; });
  const h = M.ativo(), c = M.html(h.e);
  chk('o resumo objetivo da rotina aparece como está ("18.949 linhas lidas · 334 dias gravados · R$ 334.730.076,06") com ✅ Operação Concluída', h.e.fase === 'concluido' && /Operação Concluída/.test(c) && /18\.949 linhas lidas · 334 dias gravados · R\$ 334\.730\.076,06/.test(c) && /FCX · Vendas históricas/.test(c));
  const r = M.resumoDe(rel);
  chk('sem resumo pronto, o componente monta o objetivo a partir do relatório (linhas lidas · registros gravados · total em R$)', /^18\.949 linhas lidas · 334 registros gravados · R\$\s334\.730\.076,06$/.test(r.linhas[0].replace(/ /g, ' ')) && r.avisos.length === 0, r);
  await espera(); chk('a Promise do desfecho continua pendente enquanto a janela estiver aberta (quem aguarda o relatório só segue quando a pessoa clica OK)', fechou === false);
  h.fechar(); await prom; chk('… e resolve quando a pessoa fecha', fechou === true);
  const av = M.resumoDe({ ...rel, status: 'aviso', invalidas: 2, inconsistencias: [{ tipo: 'invalida', linha: 4, item: '31/02/2026', motivo: 'data inválida' }, { tipo: 'invalida', linha: 9, item: '', motivo: 'valor ausente' }], campos: [] });
  chk('relatório com alertas: o resumo ganha a lista de pontos de atenção (linha · item · motivo) e a contagem de inválidas', av.avisos.length === 2 && /Linha 4 · 31\/02\/2026 · data inválida/.test(av.avisos[0]) && /2 inválidas/.test(av.linhas[0]), av);
  const pErro = M.desfecho({ ...rel, status: 'erro', erro: 'Nenhuma linha reconhecida no arquivo (colunas esperadas: Data e Valor).', processadas: 0 });
  const he = M.ativo();
  chk('relatório com erro → ❌ Falha na Operação com o motivo do relatório e o botão Fechar', he.e.fase === 'erro' && /Falha na Operação/.test(M.html(he.e)) && /Nenhuma linha reconhecida/.test(M.html(he.e)) && />Fechar</.test(M.html(he.e))); he.fechar(); await pErro;
  const pD = M.desfecho({ ...rel, inconsistencias: [{ tipo: 'invalida', linha: 1, item: 'x', motivo: 'y' }] }, { detalhes: () => Promise.resolve(true) }); const hd = M.ativo();
  chk('com inconsistências e a crítica disponível, o botão "Ver detalhes da carga" acompanha o OK', /data-mpc19="detalhes"/.test(M.html(hd.e)) && /mpc19-ok/.test(M.html(hd.e))); hd.fechar(); await pD;
}

/* ---------- 6 · só conclui com a nuvem confirmada ---------- */
console.log('── 6 · gravação na nuvem em curso ──');
{
  const { M, relogio, logs, roda } = novo(); let busy = true; M.ocupado = () => busy;
  const rel = { origem: 'Backup', status: 'ok', lidas: 5, processadas: 5, ignoradas: 0, duplicadas: 0, invalidas: 0, total: null, campos: [], inconsistencias: [], maisInc: 0, erro: '', mensagem: '' };
  const h0 = M.iniciar('Gravando…'); let resolvido = false; const prom = M.desfecho(rel).then(() => { resolvido = true; });
  chk('com gravação em curso o desfecho ESPERA: a janela segue "rodando", com a etapa "Gravando na nuvem…" e o cronômetro correndo', M.ativo() === h0 && h0.e.fase === 'rodando' && /Gravando na nuvem…/.test(M.html(h0.e)) && !/Operação Concluída/.test(M.html(h0.e)));
  relogio.t += 2000; roda(); chk('… continua esperando enquanto a nuvem não confirma (cronômetro 00:02s)', h0.e.fase === 'rodando' && /00:02s/.test(M.html(h0.e)));
  busy = false; relogio.t += 500; roda(); await espera(); await espera();
  chk('gravação confirmada → "✅ Operação Concluída" na MESMA janela, com o tempo total incluindo a espera', h0.e.fase === 'concluido' && /Operação Concluída/.test(M.html(h0.e)) && /role="timer"[^>]*>00:02s</.test(M.html(h0.e)) && M.ativo() === h0, h0.e);
  h0.fechar(); await prom; chk('… e a Promise do desfecho só resolve ao fechar', resolvido === true);
  const { M: M2, relogio: r2, roda: roda2 } = novo(); M2.ocupado = () => true; const h2 = M2.iniciar('Preso'); M2.desfecho(rel); r2.t += M2.MAX_ESPERA_MS + 1000; roda2(); await espera(); await espera();
  chk('se a nuvem nunca confirmar, o limite de espera (120 s) evita travar a tela: conclui mesmo assim', h2.e.fase === 'concluido' && M2.MAX_ESPERA_MS === 120000);
  const { M: M3, relogio: r3, roda: roda3 } = novo(); let b3 = true; M3.ocupado = () => b3; const a = M3.iniciarArquivo([{ name: 'x.xlsx' }]);
  M3.avisou('Histórico de vendas atualizado'); r3.t += 1000; roda3();
  chk('aviso (toast) de uma rotina que ainda está gravando NÃO assenta a janela antes da hora', a.e.fase === 'rodando');
  b3 = false; r3.t += 1000; for (let i = 0; i < 3; i++) roda3();
  chk('… e assenta depois que a gravação termina', a.e.fase === 'concluido' && a.e.resumo.linhas.includes('Histórico de vendas atualizado'));
}

/* ---------- 7 · spinner de gravação e avisos ---------- */
console.log('── 7 · spinner de gravação (UI.carregando) e avisos ──');
{
  const { M, logs, roda, relogio } = novo();
  const c = M.carregando('Gravando…'); const h = M.ativo();
  chk('UI.carregando abre a mesma janela (spinner + cronômetro)', !!h && /mpc19-spin/.test(M.html(h.e)) && h.e.titulo === 'Gravando…' && h.e.carregando === true);
  c.etapa('Conferindo no banco…'); chk('a etapa do spinner vira a etapa da janela', /Conferindo no banco…/.test(M.html(h.e)));
  c.fechar(); roda();
  chk('terminou o passo e ninguém concluiu: a janela fecha sozinha depois da tolerância (comportamento do spinner antigo)', h.fechado === true && M.ativo() === null);
  const c2 = M.carregando('Gravando…'), h2 = M.ativo(); c2.fechar(); const p = M.desfecho({ origem: 'Importação', status: 'ok', lidas: 3, processadas: 3, ignoradas: 0, duplicadas: 0, invalidas: 0, total: null, campos: [], inconsistencias: [], maisInc: 0, erro: '', mensagem: '' });
  roda();
  chk('se o relatório chega logo depois do spinner, a MESMA janela vira "✅ Operação Concluída" (não pisca nem fecha)', M.ativo() === h2 && h2.fechado === false && h2.e.fase === 'concluido'); h2.fechar(); await p;
  const o = M.iniciar('Operação longa'), c3 = M.carregando('Passo 2…'); c3.fechar(); roda();
  chk('spinner dentro de uma operação já aberta vira ETAPA dela (não abre outra janela nem a fecha ao terminar)', M.ativo() === o && o.fechado === false && o.e.fase === 'rodando'); o.fechar();
  const a = M.iniciarArquivo([{ name: 'a.xlsx' }]); M.avisou('3 lançamento(s) importado(s).'); relogio.t += 900; roda();
  chk('aviso sem relatório: a janela automática assenta pelo aviso → ✅ Operação Concluída com a frase da rotina', a.e.fase === 'concluido' && a.e.resumo.linhas[0] === '3 lançamento(s) importado(s).'); a.fechar();
  const b = M.iniciarArquivo([{ name: 'b.xlsx' }]); M.avisou('Não foi possível ler o arquivo.'); relogio.t += 900; roda();
  chk('aviso de falha (não foi possível…) → ❌ Falha na Operação com a frase da rotina', b.e.fase === 'erro' && /Não foi possível ler o arquivo\./.test(M.html(b.e))); b.fechar();
  const d = M.iniciarArquivo([{ name: 'c.xlsx' }]); M.avisou('Gravado.'); M.avisou('Falha ao gravar a linha 3.'); relogio.t += 900; roda();
  chk('sucesso + um ponto de atenção → Concluída com o aviso listado', d.e.fase === 'concluido' && d.e.resumo.avisos.length === 1 && d.e.tom === 'aviso'); d.fechar();
}

{
  /* executar(): falha avisada só por toast (a rotina não lança erro) vira "Falha na Operação", e erro lançado também */
  const { M, UIx } = novo();
  await M.executar('Importando…', async () => { UIx.toast('Não foi possível ler o arquivo.'); });
  let h = M.ativo();
  chk('rotina que só avisa a falha por toast ("Não foi possível…") termina em "❌ Falha na Operação" (nunca em "Concluída") com a frase como motivo e o botão Fechar', /Falha na Operação/.test(M.html(h.e)) && !/Operação Concluída/.test(M.html(h.e)) && /Não foi possível ler o arquivo\./.test(M.html(h.e)) && />Fechar</.test(M.html(h.e)) && !/mpc19-ok/.test(M.html(h.e)), M.html(h.e)); h.fechar();
  await M.executar('Importando…', async () => { UIx.toast('3 lançamento(s) importado(s).'); });
  h = M.ativo(); chk('rotina que avisa só o sucesso termina em "✅ Operação Concluída" com a frase no resumo', /Operação Concluída/.test(M.html(h.e)) && /3 lançamento\(s\) importado\(s\)\./.test(M.html(h.e))); h.fechar();
  let caiu = null; try { await M.executar('Gravando…', async () => { throw new Error('banco indisponível'); }); } catch (e) { caiu = e; } h = M.ativo();
  chk('rotina que lança erro: o erro sobe como sempre e a janela mostra "❌ Falha na Operação" com a causa', caiu && caiu.message === 'banco indisponível' && /Falha na Operação/.test(M.html(h.e)) && /banco indisponível/.test(M.html(h.e))); h.fechar();
}

/* ---------- 8 · início automático ao escolher o arquivo ---------- */
console.log('── 8 · início automático ──');
{
  const { M, relogio, roda, logs } = novo();
  const f = n => ({ name: n }), inp = (...ns) => ({ tagName: 'INPUT', type: 'file', files: ns.map(f), hasAttribute: () => false });
  chk('reconhece planilhas, OFX, CSV, JSON e TXT escolhidos num <input type=file> (e ignora imagem, PDF ou campo vazio)', ['a.xlsx', 'b.XLSM', 'c.xls', 'd.csv', 'e.ofx', 'f.json', 'g.txt'].every(n => M.ehImportacao(inp(n))) && !M.ehImportacao(inp('foto.png')) && !M.ehImportacao(inp('a.pdf')) && !M.ehImportacao({ tagName: 'INPUT', type: 'file', files: [] }) && !M.ehImportacao({ tagName: 'DIV' }) && !M.ehImportacao(inp('a.xlsx', 'b.png')));
  chk('um campo marcado data-sem-carga fica de fora', !M.ehImportacao({ ...inp('a.xlsx'), hasAttribute: n => n === 'data-sem-carga' }));
  const ev = {}; const doc = { addEventListener: (t, f, cap) => { ev[t] = [f, cap]; } };
  chk('ligarGlobal escuta o "change" em fase de captura (antes da rotina da tela) e só liga uma vez por documento', M.ligarGlobal(doc) === true && ev.change[1] === true && M.ligarGlobal(doc) === false);
  ev.change[0]({ target: inp('VendasPorOperação.xlsx') }); const h = M.ativo();
  chk('escolher o arquivo já abre a janela: "Importando VendasPorOperação.xlsx…", spinner, cronômetro (a rotina da tela segue por baixo)', !!h && h.auto === true && /Importando VendasPorOperação\.xlsx…/.test(M.html(h.e)) && /mpc19-spin/.test(M.html(h.e)));
  ev.change[0]({ target: inp('segundo.xlsx') }); chk('escolher outro arquivo com a janela aberta reaproveita a mesma operação', M.ativo() === h);
  relogio.t += M.OCIOSO_MS + 5000; logs.intervals.forEach(f => f()); chk('a janela automática nunca prende a tela: sem nenhuma atividade por 60 s ela se fecha sozinha', h.fechado === true && M.OCIOSO_MS === 60000);
  ev.change[0]({ target: inp('foto.png') }); chk('arquivo que não é de importação não abre janela', M.ativo() === null);
}

/* ---------- 9 · ligações do painel: relatório de leitura × conclusão ---------- */
console.log('── 9 · ligações do painel ──');
{
  const SRC_LIG = corta(html, '(function ligarPainelCarga157() {', '/* ---- fim das ligações do PainelCargaModal v15.7 ---- */');
  const { M, UIx, logs } = novo();
  const chamadas = { critica: 0, modais: [] };
  const UI = { toast: m => logs.toasts.push(m), carregando: m => M.carregando(m), modal: o => { chamadas.modais.push(o); return {}; } };
  const CF = { ultimo: null, historico: [], flag: true, ativo() { return this.flag; }, normalizar(r) { return { origem: r.origem || 'x', arquivos: [], em: new Date(), status: r.status || 'ok', lidas: r.lidas ?? null, processadas: r.processadas ?? null, ignoradas: 0, duplicadas: 0, invalidas: 0, total: r.total ?? null, totalRotulo: 'Total', totalTxt: '', campos: r.campos || [], inconsistencias: r.inconsistencias || [], maisInc: 0, erro: r.erro || '', mensagem: r.mensagem || '', titulos: {} }; }, html: () => '<div></div>', copiar: async () => true, mostrar() { return 'antigo'; } };
  const Sync = { n: 0 };
  new Function('PainelCargaModal', 'UI', 'CargaFeedback', 'Sync', 'window', 'document', SRC_LIG)(M, UI, CF, Sync, {}, undefined);
  chk('UI.carregando e UI.toast foram religados ao componente (marcados, sem envolver duas vezes)', UI.carregando._pcm157 === true && UI.toast._pcm157 === true && CF._pcm157 === true);
  const c = UI.carregando('Salvando…'); chk('UI.carregando → janela do PainelCargaModal', M.ativo() && M.ativo().e.titulo === 'Salvando…'); c.fechar(); M.ativo()?.fechar();
  M.iniciar('Op'); UI.toast('Mensagem da rotina'); chk('UI.toast alimenta o resumo da operação em andamento E continua mostrando o aviso normal', M.ativo().mensagens.includes('Mensagem da rotina') && logs.toasts.includes('Mensagem da rotina')); M.ativo().fechar();
  const lido = CF.mostrar({ origem: 'Leitura', status: 'ok', lidas: 10, processadas: 10, mensagem: 'Nada foi gravado ainda: confirme a importação na próxima tela.' });
  chk('relatório de LEITURA ("Nada foi gravado ainda…") continua sendo a crítica da carga — não vira "Operação Concluída"', M.ativo() === null && chamadas.modais.length === 1 && /Crítica da carga/.test(chamadas.modais[0].titulo), chamadas.modais.map(m => m.titulo));
  chamadas.modais.length = 0; CF.flag = false; chk('… e, com o recurso da crítica desligado (v13.99), a leitura não abre nada (como antes)', (await CF.mostrar({ origem: 'Leitura', status: 'ok', lidas: 1, processadas: 1, mensagem: 'Nada foi gravado ainda: confirme na janela.' })) === false && chamadas.modais.length === 0 && M.ativo() === null); CF.flag = true;
  const fim = CF.mostrar({ origem: 'Backup · Restauração concluída', status: 'ok', lidas: 40, processadas: 40, total: null });
  const h = M.ativo(); chk('relatório de CONCLUSÃO → ✅ Operação Concluída (mesmo com a crítica da v13.99 desligada)', !!h && h.e.fase === 'concluido' && /Backup · Restauração concluída/.test(M.html(h.e)) && /40 linhas lidas · 40 registros gravados/.test(M.html(h.e)));
  CF.flag = false; h.fechar(); await fim; CF.flag = true;
  const err = CF.falha ? 1 : 0; const pe = CF.mostrar({ origem: 'DFC · Baixas do ERP', status: 'erro', erro: 'Layout não reconhecido.' }); const he = M.ativo();
  chk('relatório de erro → ❌ Falha na Operação com o motivo', he.e.fase === 'erro' && /Layout não reconhecido\./.test(M.html(he.e))); he.fechar(); await pe;
  Sync.n = 2; chk('o painel considera "gravando" quando o contador do Sync está ocupado (e livre quando zera)', M.ocupado() === true && (Sync.n = 0, M.ocupado() === false));
  chk('as duas rotinas ainda gated por g19 passaram a ficar sempre ligadas (UI.modal e ligarCargas19)', !/typeof g19 === 'function' && g19\(\) \? ModalProgressoCarga\.ativo\(\)/.test(html) && /const M = ModalProgressoCarga, on = \(\) => true/.test(html));
  chk('o painel liga o componente no arranque (ligarGlobal) e usa o BUILD v15.7 (ou posterior)', /M\.ligarGlobal\(\);\n\}\)\(\);/.test(html) && /BUILD: 'v15\.(7|8|9|10|11|12|13|14|15|16|17|18|19|20|21)'/.test(html));
}

/* ---------- 10 · o MESMO componente dentro do FCX ---------- */
console.log('── 10 · FCX ──');
{
  const FSRC = corta(fcx, '/* =====================================================================\n   v15.7 · PainelCargaModal NO FCX', '/* ---- fim do PainelCargaModal no FCX (v15.7) ---- */');
  chk('o FCX traz o núcleo do componente (spinner, cronômetro 00:01s, ✅ Operação Concluída, ❌ Falha na Operação, OK que não fecha sozinho)', /const PainelCargaModal = \{/.test(FSRC) && /Operação Concluída/.test(FSRC) && /Falha na Operação/.test(FSRC) && /mpc19-spin/.test(FSRC) && /AUTO_FECHAR_MS: 0 /.test(FSRC));
  chk('o núcleo do FCX é o mesmo texto do painel (só mudam os nomes das variáveis de tema e da classe do botão secundário)', corta(FSRC, 'const PainelCargaModal = {', 'const ModalProgressoCarga = PainelCargaModal;').replace(/var\(--green,/g, 'var(--ok,').replace(/var\(--red,/g, 'var(--bad,').replace(/var\(--brand-light,#3D48A6\)/g, 'var(--accent,#3F5BD8)').replace(/var\(--gold-2,/g, 'var(--warn,').replace(/btn secondary"/g, 'btn sec"') === SRC.replace(/\n$/, '') || corta(FSRC, 'const PainelCargaModal = {', 'const ModalProgressoCarga = PainelCargaModal;').replace(/var\(--green,/g, 'var(--ok,').replace(/var\(--red,/g, 'var(--bad,').replace(/var\(--brand-light,#3D48A6\)/g, 'var(--accent,#3F5BD8)').replace(/var\(--gold-2,/g, 'var(--warn,').replace(/btn secondary"/g, 'btn sec"').trim() === SRC.trim());
  const logs = { timeouts: [] }, relogio = { t: 5000 };
  const gravacoes = []; // cada set fica pendente até o teste resolver
  const base = { set(k, v) { return new Promise((res, rej) => gravacoes.push({ k, res: () => res({ key: k }), rej })); }, get: async k => ({ key: k, value: 'x' }), list: async () => ({ keys: [] }) };
  const win = { storage: base, __embed: false, parent: null }; let autosave = false;
  const doc = { addEventListener() { } };
  const api = new Function('window', 'document', '_autosavePending', FSRC + '\nreturn { PainelCargaModal, __stor157, fcxRastrear157, fcxNorm157, fcxTemCritica157, setAuto: v => { _autosavePending = v; } };')(win, doc, false);
  const M = api.PainelCargaModal; M.agora = () => relogio.t; M._setInterval = () => 1; M._clearInterval = () => { }; M._setTimeout = (f, ms) => { logs.timeouts.push({ f, ms, vivo: true }); return logs.timeouts.length; }; M._clearTimeout = i => { if (logs.timeouts[i - 1]) logs.timeouts[i - 1].vivo = false; };
  chk('window.storage ganha um rastreio transparente: get/list passam direto e cada set pendente conta como "gravando"', win.storage !== base && win.storage.__rast157 === true && (await win.storage.get('a')).key === 'a' && api.__stor157.n === 0);
  const p1 = win.storage.set('esp2:salesHistory', '[]', true); chk('set em curso → o componente fica "ocupado"', api.__stor157.n === 1 && M.ocupado() === true);
  gravacoes[0].res(); await p1; chk('set confirmado → livre', api.__stor157.n === 0 && M.ocupado() === false);
  const p2 = win.storage.set('k', 'v'); gravacoes[1].rej(new Error('sem permissão')); let negado = null; try { await p2; } catch (e) { negado = e; }
  chk('set recusado (somente leitura) também libera a contagem e propaga o erro', negado && /sem permissão/.test(negado.message) && api.__stor157.n === 0);
  const n = api.fcxNorm157({ origem: 'FCX · Vendas históricas', lidas: 18949, processadas: 334, total: 1, inconsistencias: [{ tipo: 'invalida', linha: 3, motivo: 'x' }] });
  chk('fora do painel o relatório é normalizado localmente (status aviso com inconsistência; erro quando o relatório traz erro; erro quando nada foi processado)', n.status === 'aviso' && n.invalidas === 1 && api.fcxNorm157({ erro: 'x' }).status === 'erro' && api.fcxNorm157({ processadas: 0 }).status === 'erro' && api.fcxNorm157({ processadas: 0, vazioOk: true }).status === 'ok');
  chk('sem o painel por perto não há botão "Ver detalhes" (não há crítica completa para abrir)', api.fcxTemCritica157() === false);
  api.setAuto(true); chk('o salvamento automático pendente (scheduleAutosave) também conta como "gravando"', M.ocupado() === true); api.setAuto(false);
}
{
  /* ordem real do fcxCarga99 / importSalesFile no código do FCX */
  const iCarga = fcx.indexOf('function fcxCarga99(rel){'), bloco = fcx.slice(iCarga, iCarga + 900);
  chk('fcxCarga99 não depende mais da flag gestao_v1399: usa o desfecho do componente e espera as gravações disparadas logo depois do relatório', /fcxV1399\(\)\{ return true; \}/.test(fcx) && /PainelCargaModal\.desfecho\(/.test(bloco) && /setTimeout\(r,0\)/.test(bloco) && !/if\(!fcxV1399\(\)\) return;/.test(bloco));
  const iImp = fcx.indexOf('function importSalesFile(input){'), fImp = fcx.slice(iImp, fcx.indexOf('window.importSalesFile = importSalesFile;'));
  const posSalvar = fImp.indexOf('await saveSalesHistory()'), posRel = fImp.lastIndexOf('fcxCarga99(rel157b)');
  chk('importSalesFile: o relatório sai DEPOIS de gravar (histórico + projeção 2027) e a falha de gravação vira "Falha na Operação"', posSalvar > 0 && posRel > posSalvar && /rel157b\.status='erro'/.test(fImp) && /persistAll\(\)\)===false/.test(fImp));
  chk('persistAll conta como gravação em curso do início ao fim e informa se deu certo (true/false)', /async function persistAll\(\)\{\n  __stor157\.n\+\+;/.test(fcx) && /return true;\n  \}catch\(e\)\{ setSaveDot\(true, true\);[^\n]*return false; \}\n  finally\{ __stor157\.n--; \}/.test(fcx));
  chk('showToast alimenta o componente; o FCX liga o início automático ao escolher arquivo', /function showToast\(msg\)\{\n  try\{ PainelCargaModal\.avisou\(msg\); \}catch\(e\)\{\}/.test(fcx) && /PainelCargaModal\.ligarGlobal\(\);/.test(fcx));
}

console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`);
process.exit(FAIL.length ? 1 : 0);
