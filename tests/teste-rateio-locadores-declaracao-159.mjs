/* v15.9 · TESTE — (1) MÚLTIPLOS PROPRIETÁRIOS / LOCADORES E RATEIO DO ALUGUEL · (2) DECLARAÇÃO DE FATURAMENTO OFICIAL (MATRIZ / POR CNPJ).
   Código REAL fatiado de public/index.html (marcadores RATEIO159, DECL159, REAJ_MOTOR e o leitor de vendas diárias Vendas156) — nada é reimplementado aqui.
   Provas (cada uma contra um gabarito calculado neste arquivo por um laço simples, em centavos inteiros, sem usar o motor do painel):
     A · cadastro de VÁRIOS proprietários com rateio por PERCENTUAL (a soma fecha 100,00%, o R$ de cada um sai calculado e a soma dos R$ é exatamente o aluguel)
         e por VALOR (a soma fecha o Aluguel Mínimo / Fixo Atual e o % equivalente é gravado, somando 100%); validações de CPF/CNPJ, repetidos, limite; retrocompatibilidade (locador único = 100%).
     B · o rateio contratado se MANTÉM EXATO depois de reajuste por IPCA, IGP-M e % manual (e de edição manual do aluguel): % idêntico bit a bit, R$ refeito e somando o novo aluguel ao centavo,
         detalhe por proprietário gravado no histórico de reajustes; 12 ciclos seguidos sem deriva.
     C · Declaração de Faturamento: totais mensais lidos das VENDAS DIÁRIAS importadas (leitor real) — Matriz consolidada × por CNPJ — contra o gabarito; logo, cabeçalho institucional, tabela com
         Total Acumulado e Média Mensal, local e data por extenso e os dois blocos de assinatura (Sócio com Nome/CPF e Contador com Nome/CPF/CRC).
   Uso:  node tests/teste-rateio-locadores-declaracao-159.mjs */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(process.env.PAINEL_HTML || path.join(raiz, 'public/index.html'), 'utf8');
const OK = [], FAIL = [];
const chk = (n, c, x = '') => { (c ? OK : FAIL).push(n); console.log((c ? 'ok   ' : 'FALHA ') + n + (!c && x !== '' ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 1500) : '')); };
const corta = (src, ini, fim) => { const a = src.indexOf(ini); if (a < 0) throw new Error('início não encontrado: ' + ini.slice(0, 70)); const b = src.indexOf(fim, a + ini.length); if (b < 0) throw new Error('fim não encontrado: ' + fim.slice(0, 70)); return src.slice(a, b + fim.length); };
const md5 = b => crypto.createHash('md5').update(b).digest('hex');
const sp = s => String(s).replace(/ /g, ' '); // o Intl usa espaço inseparável entre "R$" e o número

const R = new Function(corta(html, '/* RATEIO159:INI */', '/* RATEIO159:FIM */') + '\nreturn Rateio159;')();
const D = new Function(corta(html, '/* DECL159:INI */', '/* DECL159:FIM */') + '\nreturn Decl159;')();
const REAJ = new Function(corta(html, '/* REAJ_MOTOR:INI */', '/* REAJ_MOTOR:FIM */') + '\nreturn REAJ;')();
const V156 = new Function(corta(html, 'const Vendas156 = {', '\n};\n') + '\nreturn Vendas156;')();
const cts = n => Math.round(n * 100 + (n >= 0 ? 1e-7 : -1e-7)); // centavos (gabarito)
const somaC = a => a.reduce((x, y) => x + cts(y), 0);
const brl = n => sp(Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
let semente = 159; const rnd = () => { semente |= 0; semente = (semente + 0x6D2B79F5) | 0; let t = Math.imul(semente ^ (semente >>> 15), 1 | semente); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // mulberry32

/* ============================== 0 · estático ============================== */
console.log('\n=== 0 · estático ===');
{
  chk('0 · selo v15.9: Recursos.BUILD = \'v15.9\' (sem flag nova: as duas funções valem para todos os ambientes, as telas só aparecem com a permissão)', /BUILD: 'v15\.(9|10|11|12|13|14|15|16|17|18|19|20|21)'/.test(html) && !/gestao_v159/.test(html));
  chk('0 · os motores existem uma vez cada (RATEIO159:INI/FIM, DECL159:INI/FIM) e o bloco v15.9 termina com o marcador de fim', ['/* RATEIO159:INI */', '/* RATEIO159:FIM */', '/* DECL159:INI */', '/* DECL159:FIM */', '/* ---- fim do hotfix v15.9 ---- */'].every(m => html.split(m).length === 2));
  const rg = [['fcx.html', 'e0b1814410c17332b6225c2b39682ba7'], ['contabilidade.html', 'a41642fbe1908cac67d067b66dfcd4aa'], ['contabilidade_v1391.html', 'ea73d20b5f2769c8c2dd20323b71f3d5']];
  for (const [f, h] of rg) { const p = path.join(raiz, 'public', f); chk('0 · Regra de Ouro: ' + f + ' byte a byte igual (md5 ' + h.slice(0, 8) + '…)', fs.existsSync(p) && md5(fs.readFileSync(p)) === h, fs.existsSync(p) ? md5(fs.readFileSync(p)) : 'arquivo ausente'); }
  chk('0 · o formulário troca Locador + CNPJ por "Proprietários / Beneficiários do aluguel" com "+ Adicionar proprietário", modo % / R$, e o 1º proprietário mantém os name="locador" / "locador_cnpj"',
    /\+ Adicionar proprietário/.test(html) && /Proprietários \/ Beneficiários do aluguel/.test(html) && /data-p159-modo/.test(html) && /name="proprietarios_json"/.test(html) && /i === 0 \? ' name="locador"' : ''/.test(html) && /i === 0 \? ' name="locador_cnpj"' : ''/.test(html));
  chk('0 · todo reajuste passa por ContratosLocacao.salvar (Recalcular individual e em lote, calculadora da loja, edição do formulário), e é lá que o rateio é refeito',
    (html.match(/await ContratosLocacao\.salvar\(/g) || []).length >= 3 && /ContratosLocacao\.salvar = async function \(id, dados, detalhe = ''\) \{[\s\S]{0,400}Rateio159\.preparar\(dados/.test(html));
  chk('0 · o botão "Emitir Declaração de Faturamento" entra na tela Gestão de Lojas (ação d159-abrir, roteada por ROTEADOR) com a permissão de ver Lojas e o Ponto de Equilíbrio',
    /Emitir Declaração de Faturamento/.test(html) && /data-a="d159-abrir"/.test(html) && /ROTEADOR\.push\(\[\/\^d159-\/, \(\) => Decl159UI\]\)/.test(html) && /Auth\.can\('lojas\.ver'\) && Auth\.can\('pe\.ver'\)/.test(html));
}

/* ============================== A · cadastro e rateio ============================== */
console.log('\n=== A · múltiplos proprietários, rateio em % e em R$ ===');
const CPF1 = '529.982.247-25', CPF2 = '111.444.777-35', CNPJ1 = '44.616.854/0001-72', CNPJ2 = '58.345.727/0001-90';
{
  /* A1 · percentual: 50 / 30 / 20 sobre R$ 10.000 */
  const p = [{ nome: 'Maria Souza', documento: CPF1, pix: 'maria@pix.com', pct: '50' }, { nome: 'João Souza', documento: CPF2, pix: '', pct: '30,00' }, { nome: 'Imobiliária Mar Ltda', documento: CNPJ1, pix: 'Banco 237 · ag 1 · cc 2', pct: '20' }];
  const n = R.normalizar(p, 'percentual', 10000);
  chk('A1 · por PERCENTUAL: 50% / 30% / 20% de R$ 10.000,00 → R$ 5.000,00 / 3.000,00 / 2.000,00 (o sistema calcula o R$ de cada um; PIX opcional aceito vazio)', n.ok && n.props.map(x => x.valor).join() === '5000,3000,2000' && n.props.map(x => x.pct).join() === '50,30,20' && n.props[1].pix === '' && n.props[2].pix.startsWith('Banco 237'), n);
  /* A2 · a soma precisa fechar exatamente 100,00% */
  const mk = pcts => pcts.map((x, i) => ({ nome: 'P' + (i + 1), documento: '', pix: '', pct: x }));
  const f1 = R.normalizar(mk(['50', '30', '19,99']), 'percentual', 10000), f2 = R.normalizar(mk(['50', '30', '20,01']), 'percentual', 10000), f3 = R.normalizar(mk(['50', '30', '20']), 'percentual', 10000), f4 = R.normalizar(mk(['33,3333', '33,3333', '33,3334']), 'percentual', 10000);
  chk('A2 · a soma dos % precisa fechar EXATAMENTE 100,00%: 99,99% é recusado ("faltam 0,01%"), 100,01% é recusado ("passam 0,01%"), 100,00% passa; 33,3333 + 33,3333 + 33,3334 fecha',
    !f1.ok && /faltam 0,01%/.test(f1.erros[0]) && !f2.ok && /passam 0,01%/.test(f2.erros[0]) && f3.ok && f4.ok, [f1.erros, f2.erros, f4.erros]);
  /* A3 · os R$ sempre somam o aluguel ao centavo (R$ 10.000,01 em três partes iguais) e respeitam o % */
  const t = R.normalizar(mk(['33,3333', '33,3333', '33,3334']), 'percentual', 10000.01);
  chk('A3 · R$ 10.000,01 rateado em 33,3333 / 33,3333 / 33,3334 %: a soma dos R$ é exatamente R$ 10.000,01 (maiores restos, nenhum centavo se perde) e cada parte fica a menos de 1 centavo do valor exato',
    t.ok && somaC(t.props.map(x => x.valor)) === 1000001 && t.props.every(x => Math.abs(x.valor * 100 - 1000001 * x.pct / 100) < 1), t.props.map(x => x.valor));
  /* A4 · estresse: 2.000 combinações aleatórias (2 a 30 proprietários, % com 4 casas somando 100, aluguéis variados) — soma ao centavo, % intacto */
  let falhas = 0, casos = 0;
  for (let k = 0; k < 2000; k++) {
    const q = 2 + Math.floor(rnd() * 29), un = Array.from({ length: q }, () => 1 + Math.floor(rnd() * 1000)), S = un.reduce((a, b) => a + b, 0);
    let u = un.map(x => Math.floor(x * 1000000 / S)); u[0] += 1000000 - u.reduce((a, b) => a + b, 0); if (u.some(x => x <= 0)) continue;
    const total = Math.round((100 + rnd() * 99900) * 100) / 100, r = R.normalizar(mk(u.map(x => (x / 1e4).toFixed(4))), 'percentual', total); casos++;
    if (!r.ok || somaC(r.props.map(x => x.valor)) !== cts(total) || r.props.some((x, i) => x.pct !== u[i] / 1e4)) falhas++;
  }
  chk('A4 · estresse: ' + casos + ' rateios aleatórios (2 a 30 proprietários, aluguéis de R$ 100 a R$ 100.000): em TODOS a soma dos R$ é o aluguel exato ao centavo e o % gravado é o digitado', casos > 1900 && falhas === 0, { casos, falhas });
  /* A5 · valor (R$): a soma precisa fechar o Aluguel Mínimo / Fixo Atual; o % equivalente é gravado e soma 100% */
  const v = (...x) => x.map((y, i) => ({ nome: 'V' + (i + 1), documento: '', pix: '', valor: y }));
  const a = R.normalizar(v('6.000,00', '4000'), 'valor', 10000), b = R.normalizar(v('3.333,33', '3.333,33', '3.333,34'), 'valor', 10000), c = R.normalizar(v('3.333,33', '3.333,33', '3.333,33'), 'valor', 10000), d = R.normalizar(v('6000', '4000,01'), 'valor', 10000);
  chk('A5 · por VALOR: R$ 6.000 + R$ 4.000 = aluguel R$ 10.000 → grava 60% e 40%; R$ 3.333,33 + 3.333,33 + 3.333,34 grava 33,3333% / 33,3333% / 33,3334% (somando exatamente 100%)',
    a.ok && a.props.map(x => x.pct).join() === '60,40' && b.ok && b.props.map(x => x.pct).join() === '33.3333,33.3333,33.3334'.replace(/\./g, '.') && Math.round(b.props.reduce((s, x) => s + x.pct * 1e4, 0)) === 1000000, [a, b]);
  chk('A5 · a soma dos R$ precisa fechar o aluguel: R$ 9.999,99 é recusado ("faltam R$ 0,01"), R$ 10.000,01 também ("passam R$ 0,01")', !c.ok && /faltam R\$\s?0,01/.test(sp(c.erros[0])) && !d.ok && /passam R\$\s?0,01/.test(sp(d.erros[0])), [c.erros, d.erros]);
  /* A6 · validações */
  const ruim = (arr, modo = 'percentual', total = 10000) => R.normalizar(arr, modo, total);
  const um = (o = {}) => ({ nome: 'Fulano', documento: '', pix: '', pct: '100', ...o });
  chk('A6 · validações: nome vazio · CPF inválido · CNPJ inválido · documento repetido · sem proprietário · 31 proprietários · % zero · % acima de 100 · valor zerado em modo R$',
    /nome \/ razão social/.test(ruim([um({ nome: '' })]).erros[0]) && /CPF \/ CNPJ.*inválido/.test(ruim([um({ documento: '529.982.247-26' })]).erros[0]) && /CPF \/ CNPJ.*inválido/.test(ruim([um({ documento: '44.616.854/0001-73' })]).erros[0])
    && /repetido/.test(ruim([um({ documento: CPF1, pct: '50' }), um({ nome: 'B', documento: '52998224725', pct: '50' })]).erros.join()) && /ao menos um/.test(ruim([]).erros[0])
    && /no máximo 30/.test(ruim(Array.from({ length: 31 }, (_, i) => um({ nome: 'X' + i, pct: '3,2258' }))).erros[0]) && /percentual do proprietário/.test(ruim([um({ pct: '0' }), um({ nome: 'B', pct: '100' })]).erros[0])
    && /passa de 100%/.test(ruim([um({ pct: '100,5' })]).erros[0]) && /valor em R\$/.test(ruim([um({ valor: '' }), um({ nome: 'B', valor: '10000' })], 'valor').erros[0]));
  chk('A6 · CPF e CNPJ válidos (com ou sem máscara) passam; 30 proprietários é o limite aceito', ruim([um({ documento: CPF1, pct: '40' }), um({ nome: 'B', documento: '11144477735', pct: '30' }), um({ nome: 'C', documento: CNPJ1, pct: '30' })]).ok
    && ruim(Array.from({ length: 30 }, (_, i) => um({ nome: 'X' + i, pct: i === 29 ? '3,3343' : '3,3333' }))).ok);
  /* A7 · retrocompatibilidade */
  const velho = { locador: 'Shopping Exemplo S/A', locador_cnpj: CNPJ2, valor_atual: 7777.77 }, l1 = R.lista(velho), l0 = R.lista({ valor_atual: 100 });
  chk('A7 · retrocompatibilidade: contrato antigo com um só `locador` aparece como o 1º proprietário com 100% (R$ = aluguel, CNPJ do locador mantido); sem locador → lista vazia',
    l1.length === 1 && l1[0].nome === 'Shopping Exemplo S/A' && l1[0].pct === 100 && l1[0].valor === 7777.77 && l1[0].documento === CNPJ2 && l0.length === 0 && R.modo(velho) === 'percentual', l1);
  /* A8 · do formulário para o contrato: preparar() */
  const form = { loja_id: 'x', locador: 'Maria Souza', locador_cnpj: CPF1, valor_atual: 10000, rateio_modo: 'percentual', proprietarios_json: JSON.stringify(p.map(x => ({ ...x }))) };
  const pr = R.preparar(form, {});
  chk('A8 · gravação pelo formulário: `proprietarios` (nome, documento, PIX, %, R$) + `rateio_modo`; `locador` vira os nomes unidos (" / ") e `locador_cnpj` o documento do 1º; o campo auxiliar não é gravado',
    pr.erros.length === 0 && pr.dados.proprietarios.length === 3 && pr.dados.locador === 'Maria Souza / João Souza / Imobiliária Mar Ltda' && pr.dados.locador_cnpj === CPF1 && pr.dados.rateio_modo === 'percentual' && !('proprietarios_json' in pr.dados) && pr.dados.proprietarios[0].valor === 5000, pr);
  const ia = R.preparar({ ...form, locador: 'Nome lido pela IA', locador_cnpj: CNPJ2 }, {});
  chk('A8 · a leitura por IA preenche só os campos nomeados (1ª linha): o 1º proprietário passa a ser o que a IA leu, mesmo com a lista oculta desatualizada', ia.erros.length === 0 && ia.dados.proprietarios[0].nome === 'Nome lido pela IA' && ia.dados.proprietarios[0].documento === CNPJ2);
  const ruimF = R.preparar({ ...form, proprietarios_json: JSON.stringify(mk(['60', '30'])) }, {});
  chk('A8 · lista que não fecha 100% impede a gravação com a mensagem exata (a tela mostra o erro e o contrato NÃO é salvo)', ruimF.erros.length === 1 && /precisa fechar exatamente 100,00%/.test(ruimF.erros[0]), ruimF);
  const mv = R.preparar({ locador: 'x', valor_atual: 9000, rateio_modo: 'valor', proprietarios_json: JSON.stringify(v('5400', '3600')) }, {});
  chk('A8 · modo R$ pelo formulário: soma = aluguel (R$ 9.000), grava 60% / 40% e rateio_modo = "valor"', mv.erros.length === 0 && mv.dados.rateio_modo === 'valor' && mv.dados.proprietarios.map(x => x.pct).join() === '60,40');
  const cj = R.preparar({ ...form, valor_atual: 12345.67 }, {});
  chk('A8 · trocar o aluguel no formulário recalcula os R$ pelos % digitados (R$ 12.345,67 → soma exata)', cj.erros.length === 0 && somaC(cj.dados.proprietarios.map(x => x.valor)) === 1234567, cj.dados.proprietarios);
}

/* ============================== B · reajustes ============================== */
console.log('\n=== B · o rateio se mantém exato nos reajustes (IPCA, IGP-M, % manual, edição) ===');
const contrato = (props, extra = {}) => ({ id: 'ct-1', tipo: 'locacao', status: 'Ativo', indice_reajuste: 'IPCA', data_inicio: '2024-03-01', data_vencimento: '2029-03-01', valor_atual: 10000, data_base_reajuste: '2026-03-01', historico_reajustes: [], rateio_modo: 'percentual', ...extra, proprietarios: props, locador: props.map(x => x.nome).join(' / ') });
const base3 = () => R.normalizar([{ nome: 'Maria', documento: CPF1, pct: '33,3333' }, { nome: 'João', documento: CPF2, pct: '33,3333' }, { nome: 'Imob. Mar', documento: CNPJ1, pct: '33,3334' }], 'percentual', 10000).props;
const mensal = pcts => Object.fromEntries(REAJ.janela('2026-03-01').map((ym, i) => [ym, pcts[i % pcts.length]]));
{
  const c0 = contrato(base3()), pct0 = c0.proprietarios.map(x => x.pct);
  /* B1 · IPCA */
  const r1 = REAJ.calcular({ indice: 'IPCA', valor: c0.valor_atual, dataBase: c0.data_base_reajuste, mensal: mensal([0.42, 0.51, 0.38, 0.29, 0.44, 0.52, 0.36, 0.47, 0.41, 0.33, 0.55, 0.48]) });
  const a1 = REAJ.aplicar(c0, r1, { por: 'teste' }), p1 = R.preparar(a1, c0), d1 = p1.dados, h1 = d1.historico_reajustes.at(-1);
  chk('B1 · IPCA acumulado ' + r1.pct + '%: aluguel R$ 10.000,00 → ' + brl(r1.valorNovo) + '; o % de cada proprietário continua IDÊNTICO (33,3333 / 33,3333 / 33,3334) e o novo R$ de cada um soma exatamente o novo aluguel',
    r1.ok && p1.erros.length === 0 && d1.valor_atual === r1.valorNovo && d1.proprietarios.map(x => x.pct).join() === pct0.join() && somaC(d1.proprietarios.map(x => x.valor)) === cts(r1.valorNovo), { r1, d1: d1.proprietarios });
  chk('B1 · gabarito independente: R$ de cada um = novo aluguel × % (a menos de 1 centavo) e o histórico de reajustes guarda, por proprietário, nome · % · de → para (de soma R$ 10.000,00; para soma o novo aluguel)',
    d1.proprietarios.every((x, i) => Math.abs(x.valor * 100 - cts(r1.valorNovo) * pct0[i] / 100) < 1) && Array.isArray(h1.rateio) && h1.rateio.length === 3 && h1.rateio.every((x, i) => x.nome === c0.proprietarios[i].nome && x.pct === pct0[i] && x.de === c0.proprietarios[i].valor && x.para === d1.proprietarios[i].valor)
    && somaC(h1.rateio.map(x => x.de)) === 1000000 && somaC(h1.rateio.map(x => x.para)) === cts(r1.valorNovo) && h1.indice === 'IPCA' && h1.de === 10000 && h1.para === r1.valorNovo, h1);
  /* B2 · IGP-M (série diferente, mesmo rateio) */
  const r2 = REAJ.calcular({ indice: 'IGP-M', valor: 10000, dataBase: '2026-03-01', mensal: mensal([-0.12, 0.31, 0.77, 1.02, 0.25, -0.05, 0.4, 0.6, 0.19, 0.28, 0.71, 0.35]) });
  const p2 = R.preparar(REAJ.aplicar({ ...c0, indice_reajuste: 'IGP-M' }, r2, {}), c0);
  chk('B2 · IGP-M acumulado ' + r2.pct + '%: aluguel → ' + brl(r2.valorNovo) + '; % idêntico e soma dos R$ = novo aluguel ao centavo; histórico com o detalhe do rateio', r2.ok && p2.dados.proprietarios.map(x => x.pct).join() === pct0.join() && somaC(p2.dados.proprietarios.map(x => x.valor)) === cts(r2.valorNovo) && p2.dados.historico_reajustes.at(-1).rateio.length === 3 && p2.dados.historico_reajustes.at(-1).indice === 'IGP-M', p2.dados.proprietarios);
  /* B3 · % manual */
  const r3 = REAJ.calcular({ indice: '% Manual', valor: 10000, dataBase: '2026-03-01', manualPct: '4,75' });
  const p3 = R.preparar(REAJ.aplicar(c0, r3, {}), c0);
  chk('B3 · % manual 4,75%: R$ 10.000,00 → R$ 10.475,00, % idêntico, soma exata; histórico com fonte manual e detalhe do rateio', r3.ok && r3.valorNovo === 10475 && p3.dados.proprietarios.map(x => x.pct).join() === pct0.join() && somaC(p3.dados.proprietarios.map(x => x.valor)) === 1047500 && p3.dados.historico_reajustes.at(-1).fonte === 'manual' && p3.dados.historico_reajustes.at(-1).rateio.length === 3, p3.dados);
  /* B4 · 12 ciclos seguidos: nenhuma deriva dos percentuais */
  let cur = contrato(base3()), ok12 = true, quando = '';
  for (let k = 0; k < 12; k++) {
    const db = REAJ.addAnos('2026-03-01', k), r = REAJ.calcular({ indice: k % 2 ? 'IGP-M' : 'IPCA', valor: cur.valor_atual, dataBase: db, mensal: Object.fromEntries(REAJ.janela(db).map((ym, i) => [ym, 0.2 + ((i * 7 + k * 3) % 11) / 10])) });
    const ap = R.preparar(REAJ.aplicar({ ...cur, indice_reajuste: k % 2 ? 'IGP-M' : 'IPCA' }, r, {}), cur).dados;
    if (ap.proprietarios.map(x => x.pct).join() !== pct0.join() || somaC(ap.proprietarios.map(x => x.valor)) !== cts(r.valorNovo) || ap.historico_reajustes.length !== k + 1 || ap.historico_reajustes.at(-1).rateio.length !== 3) { ok12 = false; quando = 'ciclo ' + (k + 1); break; }
    cur = { ...ap, id: 'ct-1' };
  }
  chk('B4 · 12 reajustes anuais encadeados (IPCA e IGP-M alternados, R$ 10.000 → ' + brl(cur.valor_atual) + '): em cada ciclo o % de cada proprietário é o contratado (zero deriva), os R$ somam o aluguel ao centavo e o histórico ganha uma linha com o detalhe', ok12 && cur.historico_reajustes.length === 12, quando);
  /* B5 · edição manual do aluguel (sem reajuste): % preservado, R$ refeito, nenhuma linha de histórico inventada */
  const ed = R.preparar({ ...c0, valor_atual: 11234.56 }, c0).dados;
  chk('B5 · edição manual do aluguel (R$ 10.000 → R$ 11.234,56): % preservado, R$ refeito somando R$ 11.234,56; o histórico de reajustes não ganha linha', ed.proprietarios.map(x => x.pct).join() === pct0.join() && somaC(ed.proprietarios.map(x => x.valor)) === 1123456 && ed.historico_reajustes.length === 0);
  const ig = R.preparar({ ...c0 }, c0).dados;
  chk('B5 · salvar sem mexer no aluguel não muda nada (idempotente: mesmos R$ e mesmos %)', JSON.stringify(ig.proprietarios) === JSON.stringify(c0.proprietarios));
  /* B6 · contrato em modo R$: o % equivalente gravado é o que fica; modo preservado */
  const cv = contrato(R.normalizar([{ nome: 'A', documento: '', pix: '', valor: '7000' }, { nome: 'B', documento: '', pix: '', valor: '3000' }], 'valor', 10000).props, { rateio_modo: 'valor' });
  const rv = REAJ.calcular({ indice: '% Manual', valor: 10000, dataBase: '2026-03-01', manualPct: '3,3' }), pv = R.preparar(REAJ.aplicar(cv, rv, {}), cv).dados;
  chk('B6 · contrato rateado por R$ (70% / 30% equivalentes) reajustado em 3,3%: continua 70% / 30%, R$ 7.231,00 + R$ 3.099,00 = R$ 10.330,00, modo "valor" preservado', pv.rateio_modo === 'valor' && pv.proprietarios.map(x => x.pct).join() === '70,30' && pv.proprietarios.map(x => x.valor).join() === '7231,3099' && somaC(pv.proprietarios.map(x => x.valor)) === 1033000, pv.proprietarios);
  /* B7 · contrato antigo (um locador, sem lista): nada é inventado nem quebra */
  const leg = { id: 'ct-9', tipo: 'locacao', locador: 'Locador Antigo', valor_atual: 5000, historico_reajustes: [] }, rl = REAJ.calcular({ indice: '% Manual', valor: 5000, dataBase: '2026-03-01', manualPct: '5' }), pl = R.preparar(REAJ.aplicar(leg, rl, {}), leg);
  chk('B7 · contrato antigo (só `locador`) reajustado: sem erro, o valor sobe, não aparece lista de proprietários nem detalhe (um proprietário = 100% implícito)', pl.erros.length === 0 && pl.dados.valor_atual === 5250 && !('proprietarios' in pl.dados) && !('rateio' in pl.dados.historico_reajustes.at(-1)));
  /* B8 · o reajuste de outro tipo de documento (seguro, "outro") nunca é tocado */
  const seg = { tipo: 'seguro', seguradora: 'X', valor_atual: 100 }, ps = R.preparar(seg, seg);
  chk('B8 · documentos sem proprietários (apólices, contratos "outro") passam intactos pelo preparar()', ps.erros.length === 0 && JSON.stringify(ps.dados) === JSON.stringify(seg));
}

/* ============================== B+ · funções da tela fatiadas do código real ============================== */
console.log('\n=== B+ · formulário (derivação dos campos e faixa de soma) ===');
{
  const UI159 = new Function('Rateio159', 'esc', 'ICON', 'UI', 'Fmt', corta(html, 'const Prop159UI = {', '\n};\n') + '\nreturn Prop159UI;')(R, s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), { lixo: '' }, {}, { pct: (n, d = 2) => Number(n).toFixed(d) + '%', brl: n => brl(n) });
  const e = [{ nome: 'A', pct: '60' }, { nome: 'B', pct: '40' }];
  const d = UI159.derivar('percentual', e, 8500), s = UI159.soma('percentual', e, 8500), s2 = UI159.soma('percentual', [{ pct: '60' }, { pct: '39,99' }], 8500), s3 = UI159.soma('valor', [{ valor: '5.000' }, { valor: '3.499,99' }], 8500);
  chk('B+1 · digitando 60% / 40% sobre R$ 8.500 a tela mostra R$ 5.100,00 e R$ 3.400,00 e a faixa "Soma: 100,00% · fecha"; com 99,99% avisa "faltam 0,01%"; em R$ com R$ 8.499,99 avisa "faltam R$ 0,01"',
    d[0].valor === '5100.00' && d[1].valor === '3400.00' && s.ok && /100,00%/.test(s.texto) && !s2.ok && /faltam 0,01%/.test(s2.texto) && !s3.ok && /faltam R\$\s?0,01/.test(sp(s3.texto)), [d, s, s2, s3]);
  const dv = UI159.derivar('valor', [{ nome: 'A', valor: '3333,33' }, { nome: 'B', valor: '3333,33' }, { nome: 'C', valor: '3333,34' }], 10000);
  chk('B+2 · em modo R$ a tela mostra o % equivalente de cada um (33,3333 / 33,3333 / 33,3334)', dv.map(x => x.pct).join() === '33.3333,33.3333,33.3334', dv);
  const bl = UI159.bloco({ locador: 'Shopping Exemplo S/A', locador_cnpj: CNPJ2, valor_atual: 7777.77 });
  chk('B+3 · contrato antigo no formulário: UMA linha (1º proprietário) com o locador antigo, o CNPJ, 100% e R$ 7.777,77; a linha leva os name originais e o botão de remover fica fora', (bl.match(/data-p159-linha /g) || []).length === 1 && /name="locador" data-p159="nome" value="Shopping Exemplo S\/A"/.test(bl) && /name="locador_cnpj" data-p159="documento" value="58\.345\.727\/0001-90"/.test(bl)
    && /value="100"/.test(bl) && /value="7777\.77"/.test(bl) && /name="rateio_modo"/.test(bl) && /name="proprietarios_json"/.test(bl), bl.slice(0, 900));
}

/* ============================== C · Declaração de Faturamento ============================== */
console.log('\n=== C · Declaração de Faturamento (Matriz consolidada × por CNPJ) a partir das vendas diárias importadas ===');
{
  /* cadastro: 5 lojas — Matriz (CNPJ A, 2 unidades), Resilienza (CNPJ B), Mar Aberto (CNPJ C, 1 ativa + 1 inativa) */
  const A = '44616854000172', B = '58345727000190', C = '13474335000193';
  const lojas = [
    { id: 'loja-031', codigo: '31', nome: 'MATRIZ CENTRO', cnpj: A, razaoSocial: 'ESPOSENDE CALCADOS LTDA', inscricaoEstadual: '0123456-78', endereco: 'Rua da Aurora, 100', bairro: 'Boa Vista', cidade: 'Recife', uf: 'PE', cep: '50050-000', ativa: true, matriz: true },
    { id: 'loja-032', codigo: '32', nome: 'MATRIZ SHOPPING', cnpj: A, razaoSocial: 'ESPOSENDE CALCADOS LTDA', ativa: true },
    { id: 'loja-033', codigo: '33', nome: 'RESILIENZA 1', cnpj: B, razaoSocial: 'RESILIENZA COMERCIO LTDA', ativa: true, cidade: 'Olinda', uf: 'PE' },
    { id: 'loja-034', codigo: '34', nome: 'MAR ABERTO 1', cnpj: C, razaoSocial: 'MAR ABERTO COMERCIO LTDA', ativa: true },
    { id: 'loja-035', codigo: '35', nome: 'MAR ABERTO 2 (FECHADA)', cnpj: C, razaoSocial: 'MAR ABERTO COMERCIO LTDA', ativa: false },
  ];
  /* planilha de vendas diárias (formato do importador: Filial · Tipo · Data da Venda · Valor), jan–nov/2026 + algumas vendas de dez/2025; várias linhas por dia, 1 negativa (estorno) */
  const linhasPl = [['Filial', 'Tipo Loja', 'Data da Venda', 'Valor']];
  const esperado = {}; // gabarito: loja → mês → centavos
  const venda = (cod, iso, v) => { linhasPl.push([cod, 'RUA', iso, v]); const id = 'loja-0' + cod; ((esperado[id] ||= {})[iso.slice(0, 7)] ||= 0); esperado[id][iso.slice(0, 7)] += cts(v); };
  const meses = ['2025-12', ...Array.from({ length: 11 }, (_, i) => '2026-' + String(i + 1).padStart(2, '0'))];
  for (const mk of meses) for (const cod of ['31', '32', '33', '34', '35']) {
    if (cod === '35' && mk > '2026-06') continue; // a loja fechada só faturou até junho
    if (cod === '33' && mk === '2026-02') continue; // mês sem faturamento da Resilienza
    for (const dia of ['03', '10', '17', '24']) { venda(cod, `${mk}-${dia}`, Math.round((1000 + rnd() * 90000) * 100) / 100); venda(cod, `${mk}-${dia}`, Math.round((50 + rnd() * 900) * 100) / 100); }
  }
  venda('31', '2026-05-30', -1234.56); // estorno
  const lido = V156.lerDiario(linhasPl);
  chk('C0 · o leitor REAL das vendas diárias (Importar Vendas) leu a planilha sintética: ' + lido.processadas + ' linhas, 5 lojas, e fechou com o gabarito mês a mês', lido.lojas.length === 5 && lido.lojas.every(L => Object.entries(L.meses).every(([mk, v]) => cts(v) === esperado['loja-0' + L.cod][mk])) && lido.lojas.every(L => Object.keys(L.meses).length === Object.keys(esperado['loja-0' + L.cod]).length));
  /* o que o importador grava (mesma regra do Vendas156Painel.aplicar): histórico por loja (todas) + PE do ano só das lojas ATIVAS; metas de dez/26 por loja ativa */
  const hist = {}, pe = {}, ativas = Object.fromEntries(lojas.map(l => [l.codigo, l.ativa]));
  lido.lojas.forEach(L => { const id = 'loja-0' + L.cod; hist[id] = { meses: Object.fromEntries(Object.entries(L.meses).map(([mk, v]) => [mk, { valor: v, origem: 'importado' }])) }; if (!ativas[L.cod]) return; Object.entries(L.meses).forEach(([mk, v]) => { const d = (pe[mk.slice(0, 4)] ||= { fat: {}, fatOrigem: {}, meta: {} }); (d.fat[id] ||= {})[mk.slice(5)] = v; (d.fatOrigem[id] ||= {})[mk.slice(5)] = 'importado'; }); });
  const metaDez = { 'loja-031': 90000, 'loja-032': 70000, 'loja-033': 60000, 'loja-034': 50000, 'loja-035': 0 };
  (pe['2026'] ||= { fat: {}, fatOrigem: {}, meta: {} }).meta = Object.fromEntries(Object.entries(metaDez).filter(([, v]) => v > 0).map(([id, v]) => [id, { '12': v }]));
  const Repo = { get: (col, id) => col === 'pe_simulador' ? pe[id] || null : col === 'lojas_faturamento' ? hist[id] || null : null };
  const accCod = corta(html, '  /** O faturamento de cada loja por mês', '  opcoes(d) {').replace(/  opcoes\(d\) \{$/, '');
  const acc = new Function('Repo', 'return ({' + accCod.replace(/,\s*$/, '') + '}).acc();')(Repo);
  chk('C1 · o acessor da tela lê as vendas importadas na mesma ordem do Ponto de Equilíbrio (PE do ano → histórico por loja) e traz a meta orçada de dezembro', acc.realizado('loja-031', '2026-03') === lido.lojas[0].meses['2026-03'] && acc.realizado('loja-035', '2026-03') === lido.lojas[4].meses['2026-03'] && acc.realizado('loja-035', '2026-08') == null && acc.meta('loja-031', '2026-12') === 90000 && acc.meta('loja-035', '2026-12') == null);

  const hoje = '2026-12-09', m12 = D.meses({ tipo: '12m', hoje }), mAno = D.meses({ tipo: 'ano', ano: 2026 });
  chk('C2 · períodos: "últimos 12 meses" em 09/12/2026 = dez/2025 a nov/2026 (até o último mês fechado); "ano-calendário 2026" = jan a dez/2026', m12[0] === '2025-12' && m12[11] === '2026-11' && m12.length === 12 && mAno[0] === '2026-01' && mAno[11] === '2026-12' && mAno.length === 12, [m12, mAno]);
  const gab = (idsLoja, ms, { meta = false } = {}) => ms.map(mk => { let real = 0, mt = 0; idsLoja.forEach(id => { const r = (esperado[id] || {})[mk] || 0; if (r > 0) real += r; else if (meta && mk === '2026-12' && metaDez[id] > 0) mt += cts(metaDez[id]); }); return real + mt > 0 ? real + mt : null; });
  const eq = (C, g) => C.linhas.every((x, i) => (x.v == null ? null : cts(x.v)) === g[i]) && cts(C.total) === g.filter(x => x != null).reduce((a, b) => a + b, 0) && C.nMeses === g.filter(x => x != null).length;
  /* C3 · Matriz consolidada = TODAS as filiais ativas (4 lojas, 3 CNPJs) */
  const ativasL = D.lojasDoEscopo(lojas, { tipo: 'matriz' }), CM = D.consolidar({ lojas: ativasL, meses: m12, acc });
  const gM = gab(['loja-031', 'loja-032', 'loja-033', 'loja-034'], m12);
  chk('C3 · Matriz consolidada (últimos 12 meses): soma mês a mês as 4 filiais ATIVAS do grupo (a loja inativa fica de fora); cada mês e o total fecham com o gabarito; fev/2026 inclui só 3 lojas (Resilienza não vendeu)', ativasL.length === 4 && eq(CM, gM) && CM.nMeses === 12, { total: CM.total, g: gM.map(x => x / 100) });
  const mediaEsp = Math.round(gM.reduce((a, b) => a + b, 0) / 12);
  chk('C3 · Total Acumulado e Média Mensal: total = soma dos 12 meses; média = total ÷ 12 meses com faturamento (' + brl(CM.media) + ')', cts(CM.media) === mediaEsp && cts(CM.total) === gM.reduce((a, b) => a + b, 0));
  /* C4 · por CNPJ */
  const porCnpj = Object.fromEntries([[A, ['loja-031', 'loja-032']], [B, ['loja-033']], [C, ['loja-034']]].map(([c, ids]) => { const ls = D.lojasDoEscopo(lojas, { tipo: 'cnpj', cnpj: c }); return [c, { ls, C: D.consolidar({ lojas: ls, meses: m12, acc }), ids }]; }));
  chk('C4 · por CNPJ (3 CNPJs únicos): Matriz (2 lojas), Resilienza (1) e Mar Aberto (só a ativa) — cada consolidado fecha com o gabarito do próprio CNPJ', Object.values(porCnpj).every(x => eq(x.C, gab(x.ids, m12))) && porCnpj[A].ls.length === 2 && porCnpj[C].ls.length === 1, Object.entries(porCnpj).map(([c, x]) => [c, x.C.total]));
  chk('C4 · a soma dos 3 CNPJs é a Matriz consolidada (nenhum centavo se perde ou duplica)', Object.values(porCnpj).reduce((a, x) => a + cts(x.C.total), 0) === cts(CM.total));
  const cn = D.cnpjs(lojas);
  chk('C4 · lista de CNPJs únicos do cadastro: 3 CNPJs, o da Matriz primeiro; razão social e nº de lojas ativas corretos', cn.length === 3 && cn[0].cnpj === A && cn[0].matriz === true && cn[0].razao === 'ESPOSENDE CALCADOS LTDA' && cn[0].ativas === 2 && cn.find(x => x.cnpj === C).lojas === 2 && cn.find(x => x.cnpj === C).ativas === 1);
  /* C5 · inativas por opção; ano com meta de dezembro sinalizada */
  const comInat = D.lojasDoEscopo(lojas, { tipo: 'cnpj', cnpj: C }, { inativas: true }), CI = D.consolidar({ lojas: comInat, meses: m12, acc });
  chk('C5 · "incluir lojas inativas que faturaram no período": o CNPJ Mar Aberto passa a somar as 2 lojas (a fechada vem do histórico importado, jan–jun/2026)', comInat.length === 2 && eq(CI, gab(['loja-034', 'loja-035'], m12)));
  const CA = D.consolidar({ lojas: ativasL, meses: mAno, acc }), CAm = D.consolidar({ lojas: ativasL, meses: mAno, acc, incluirMeta: true });
  chk('C5 · ano-calendário 2026: só realizados = 11 meses (dezembro sem dado, listado em "faltantes"); com a opção da meta, dezembro entra pela soma das metas das filiais ativas (R$ 270.000,00), sinalizado como meta (fonte "meta")',
    CA.nMeses === 11 && CA.faltantes.join() === '2026-12' && !CA.temMeta && CAm.nMeses === 12 && cts(CAm.linhas[11].v) === 27000000 && CAm.linhas[11].fonte === 'meta' && CAm.temMeta && eq(CAm, gab(['loja-031', 'loja-032', 'loja-033', 'loja-034'], mAno, { meta: true })), { CA: CA.faltantes, dez: CAm.linhas[11] });
  chk('C5 · meses sem dado nunca viram zero na tabela: os 11 meses reais de 2026 + a competência sem faturamento ficam fora da média (média = total ÷ 11)', cts(CA.media) === Math.round(cts(CA.total) / 11));
  /* C6 · o documento A4 */
  const ent = D.entidade(lojas, { tipo: 'matriz' }), entC = D.entidade(lojas, { tipo: 'cnpj', cnpj: B });
  chk('C6 · cabeçalho institucional: a Matriz traz Razão Social, CNPJ, Inscrição Estadual e endereço completo; o CNPJ da Resilienza traz a razão e o CNPJ dela (sem IE cadastrada)', ent.razao === 'ESPOSENDE CALCADOS LTDA' && ent.cnpj === A && ent.ie === '0123456-78' && /Rua da Aurora, 100/.test(ent.endereco) && /Recife\/PE/.test(ent.endereco) && /CEP 50050-000/.test(ent.endereco) && entC.razao === 'RESILIENZA COMERCIO LTDA' && entC.cnpj === B && entC.ie === '', [ent, entC]);
  const corpo = D.corpo({ entidade: ent, escopo: { tipo: 'matriz' }, consolidado: CM, nLojas: ativasL.length, local: 'Recife/PE', data: hoje, socio: { nome: 'Fulano de Tal', cpf: '52998224725' }, contador: { nome: 'Beltrano Contador', cpf: '11144477735', crc: 'CRC-PE 012345/O-0' }, logo: 'logo_navy.png', emitidoEm: '09/12/2026 10:00' });
  const txt = sp(corpo.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|'));
  chk('C6 · o documento traz o logotipo (logo_navy.png), a Razão Social, CNPJ formatado, IE, endereço, o título "DECLARAÇÃO DE FATURAMENTO" e o texto formal "para os devidos fins comerciais e bancários"', /<img src="logo_navy\.png"/.test(corpo) && /ESPOSENDE CALCADOS LTDA/.test(corpo) && /44\.616\.854\/0001-72/.test(corpo) && /Inscrição Estadual: 0123456-78/.test(corpo) && /Rua da Aurora, 100/.test(corpo) && /DECLARAÇÃO DE FATURAMENTO/.test(corpo) && /para os devidos fins comerciais e bancários/.test(corpo) && /dezembro\/2025 a novembro\/2026/.test(corpo));
  chk('C6 · tabela "Mês / Competência × Faturamento Bruto (R$)": uma linha por mês com o valor do gabarito, encerrando em "Total Acumulado no Período" e "Média Mensal"', /Mês \/ Competência/.test(corpo) && /Faturamento Bruto \(R\$\)/.test(corpo) && (corpo.match(/<tbody>[\s\S]*<\/tbody>/)[0].match(/<tr>/g) || []).length === 12 && gM.every(v => sp(corpo).includes(brl(v / 100))) && sp(corpo).includes(brl(CM.total)) && /Total Acumulado no Período/.test(corpo) && /Média Mensal \(12 meses\)/.test(corpo) && sp(corpo).includes(brl(CM.media)) && corpo.indexOf('Total Acumulado no Período') > corpo.lastIndexOf('Novembro/2026'));
  chk('C6 · local e data por extenso: "Recife/PE, 9 de dezembro de 2026."', /Recife\/PE, 9 de dezembro de 2026\./.test(corpo), txt.slice(-600));
  chk('C6 · bloco duplo de assinaturas lado a lado: Sócio / Representante Legal (Nome + CPF) e Contador Responsável (Nome + CPF + CRC), CPF formatado', /class="dc-ass"/.test(corpo) && /Fulano de Tal/.test(corpo) && /CPF: 529\.982\.247-25/.test(corpo) && /Sócio \/ Representante Legal/.test(corpo) && /Beltrano Contador/.test(corpo) && /CPF: 111\.444\.777-35/.test(corpo) && /CRC: PE 012345\/O-0/.test(corpo) && !/CRC: CRC/.test(corpo) && /Contador Responsável/.test(corpo) && /grid-template-columns:1fr 1fr/.test(D.css()));
  const corpoM = D.corpo({ entidade: ent, escopo: { tipo: 'matriz' }, consolidado: CAm, nLojas: 4, local: 'Recife/PE', data: hoje, socio: {}, contador: {}, logo: 'logo_navy.png' });
  chk('C6 · com meta de dezembro: a linha vem marcada "(meta)*" com a nota de rodapé explicando; sem dados de assinatura, os campos ficam em branco para preencher à mão', /Dezembro\/2026 <span class="dc-meta" title="meta orçada">\(meta\)\*<\/span>/.test(corpoM) && /meta orçada<\/b> \(ainda sem faturamento realizado/.test(corpoM) && /CRC: _____________/.test(corpoM) && /CPF: _______________/.test(corpoM) && !/\(meta\)\*/.test(corpo));
  const corpoC = D.corpo({ entidade: entC, escopo: { tipo: 'cnpj', cnpj: B }, consolidado: porCnpj[B].C, nLojas: 1, local: 'Olinda/PE', data: hoje, socio: { nome: 'S', cpf: '' }, contador: { nome: 'C', cpf: '', crc: '' }, logo: 'logo_navy.png' });
  chk('C7 · por CNPJ (Resilienza): documento com a razão e o CNPJ dela, texto "a unidade inscrita neste CNPJ", fev/2026 (sem venda) fora da tabela, e o total do gabarito', /RESILIENZA COMERCIO LTDA/.test(corpoC) && /58\.345\.727\/0001-90/.test(corpoC) && /a unidade inscrita neste CNPJ/.test(corpoC) && !/Fevereiro\/2026/.test(corpoC) && sp(corpoC).includes(brl(porCnpj[B].C.total)) && /Média Mensal \(11 meses\)/.test(corpoC));
  const esc1 = D.corpo({ entidade: { ...ent, razao: '<b>X & Y</b> "LTDA"' }, escopo: { tipo: 'matriz' }, consolidado: CM, nLojas: 1, local: '', data: hoje, socio: { nome: '<script>alert(1)</script>' }, contador: {} });
  chk('C8 · o texto digitado (razão social, nome do sócio) é escapado no documento: nenhum HTML injetado', !/<script>alert/.test(esc1) && /&lt;script&gt;alert\(1\)&lt;\/script&gt;/.test(esc1) && /&lt;b&gt;X &amp; Y&lt;\/b&gt;/.test(esc1));
  chk('C9 · sem Matriz marcada: o escopo consolidado não gera cabeçalho (entidade nula) e a tela orienta a marcar a Matriz; sem lojas no CNPJ, também nulo', D.entidade(lojas.map(l => ({ ...l, matriz: false })), { tipo: 'matriz' }) === null && D.entidade(lojas, { tipo: 'cnpj', cnpj: '00000000000000' }) === null && /Nenhuma loja está marcada como Matriz/.test(html) && /DFC_MATRIZ\.MSG08\.SEM_MATRIZ/.test(html));
}

console.log(`\n${OK.length} ok · ${FAIL.length} falha(s)`); process.exit(FAIL.length ? 1 : 0);
