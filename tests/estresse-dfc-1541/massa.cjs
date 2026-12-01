/* v15.4.1 · MASSA FICTÍCIA E DETERMINÍSTICA da DFC em escala de produção: 40.734 lançamentos OFX num mês (6 contas) + 18.615 saídas (Contas a Pagar do FCX),
   incluindo lotes CNAB, débitos avulsos, o Item 388 (Repasse Credsystem, R$ 7.522.061,06), o fornecedor STAR FLEX CALCADOS LTDA e as regras do usuário (a Regra 27).
   Função pura e sem dependências: roda no Node (testes) e é injetada no navegador (toString) pelo e2e. Mesma semente = mesma massa, byte a byte. */
function gerarMassa(opt = {}) {
  const N_OFX = opt.nOfx ?? 40734, N_SAI = opt.nSaidas ?? 18615, MES = opt.mes || '2026-10', SEMENTE = (opt.seed ?? 20261110) >>> 0;
  let s = SEMENTE; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = L => L[Math.floor(rnd() * L.length)], c2 = c => Math.round(c) / 100;
  const dias = []; for (let d = 1; d <= 31; d++) { const x = new Date(Date.UTC(+MES.slice(0, 4), +MES.slice(5, 7) - 1, d)); if (x.getUTCMonth() !== +MES.slice(5, 7) - 1) break; if (x.getUTCDay() !== 0 && x.getUTCDay() !== 6) dias.push(`${MES}-${String(d).padStart(2, '0')}`); }
  const contas = ['ESPOSENDE - SANTANDER', 'MAR ABERTO - SANTANDER', 'ESPOSENDE - BRADESCO', 'ESPOSENDE - ITAU', 'ESPOSENDE - BB', 'ESPOSENDE - CAIXA'].map((apelido, i) => ({ id: 'ct' + (i + 1), apelido, banco: ['033', '033', '237', '341', '001', '104'][i], bancoNome: ['Santander', 'Santander', 'Bradesco', 'Itaú', 'Banco do Brasil', 'Caixa'][i], agencia: String(1000 + i), conta: String(50000 + i * 111), digito: String(i), tipo: 'Conta corrente', ativa: true }));
  const FORN = ['STAR FLEX CALCADOS LTDA']; for (let i = 1; i <= 399; i++) FORN.push(`${pick(['ALFA', 'BETA', 'GAMA', 'DELTA', 'OMEGA', 'SIGMA', 'KAPPA', 'LAMBDA', 'ZETA', 'TETA'])} ${pick(['CALCADOS', 'COURO', 'SOLADOS', 'MODAS', 'COMERCIAL', 'INDUSTRIA'])} ${String(i).padStart(3, '0')} LTDA`);
  const ALUG = Array.from({ length: 60 }, (_, i) => `IMOBILIARIA ${pick(['PRIMAVERA', 'CENTRAL', 'NORTE', 'SUL', 'ATLANTICO'])} ${String(i + 1).padStart(2, '0')} LTDA`);
  const saidas = []; let seq = 0; const id = () => 'S' + (++seq).toString(36).padStart(6, '0');
  const novaSaida = (o) => { const conta = o.conta || pick(contas), cents = o.cents, dt = o.data || pick(dias);
    const r = { id: id(), tipo: 'pago', crediario: false, date: dt, dataPagamento: dt, valor: c2(cents), valorLiquido: c2(cents), fornecedor: o.forn, conta: o.contaCont, item: o.item, erp17: 'B', itemNome: o.itemNome, contaPagamento: conta.apelido, formaPagamento: 'Boleto', obs: o.obs || '', _conta: conta.id, _cents: cents }; saidas.push(r); return r; };
  const TIPOS = { merc: { contaCont: '2.02 – (-) Compras a Prazo', item: '005-COMPRAS A PRAZO', itemNome: 'COMPRAS A PRAZO' }, alug: { contaCont: '4.10.06 – (-) Aluguel de Loja de Rua', item: '468-ALUGUEL LOJA DE RUA', itemNome: 'ALUGUEL LOJA DE RUA' },
    folha: { contaCont: '4.01.01 – (-) Salários e Ordenados', item: '187-SALARIOS', itemNome: 'SALARIOS' }, mkt: { contaCont: '4.33.15 – (-) Ações de Marketing', item: '217-PUBLICIDADE MIDIA', itemNome: 'PUBLICIDADE MIDIA' }, cred: { contaCont: '7.01.05 – Credsystem a Pagar (Repasse)', item: '388-CREDSYSTEM A PAGAR (REPASSE)', itemNome: 'CREDSYSTEM A PAGAR (REPASSE)' } };
  const nAlug = 2800, nFolha = 2400, nMkt = 1200, nCred = 32, nMerc = N_SAI - nAlug - nFolha - nMkt - nCred;
  /* valores únicos por conta+dia (nenhum par de títulos com o mesmo valor no mesmo dia/conta: o casamento 1 para 1 fica sem ambiguidade; as colisões que o teste quer são feitas à mão) */
  const usados = new Set(), unico = (conta, dt, faixa) => { for (;;) { const c = ri(faixa[0], faixa[1]); const k = conta.id + dt + c; if (!usados.has(k)) { usados.add(k); return c; } } };
  const mk = (tipo, n, faixa, fornFn) => { for (let i = 0; i < n; i++) { const conta = pick(contas), dt = pick(dias); novaSaida({ ...TIPOS[tipo], conta, data: dt, cents: unico(conta, dt, faixa), forn: fornFn(i) }); } };
  mk('merc', nMerc, [30000, 1500000], i => FORN[i < 220 ? 0 : ri(1, FORN.length - 1)]); /* os 220 primeiros são do STAR FLEX */
  mk('alug', nAlug, [80000, 900000], () => pick(ALUG)); mk('folha', nFolha, [150000, 2500000], () => 'FOLHA DE PAGAMENTO'); mk('mkt', nMkt, [50000, 600000], () => pick(['AGENCIA ECO', 'META ADS', 'GOOGLE ADS', 'AGENCIA PULSO']));
  /* Item 388 · 32 títulos pagos por ESPOSENDE - SANTANDER somando EXATAMENTE R$ 7.522.061,06 */
  const ALVO = 752206106; { let resta = ALVO; const base = Math.floor(ALVO / nCred); for (let i = 0; i < nCred; i++) { const c = i === nCred - 1 ? resta : base + ri(-90000, 90000); resta -= c; const dt = dias[2 + (i % (dias.length - 4))]; novaSaida({ ...TIPOS.cred, conta: contas[0], data: dt, cents: c, forn: 'CREDSYSTEM ADMINISTRADORA DE CARTOES' }); usados.add(contas[0].id + dt + c); } }
  /* ---------- extrato (OFX) ---------- */
  const ofx = []; let fit = 0; const add = (conta, data, valor, hist, doc) => { ofx.push({ id: 'F' + (++fit).toString(36).padStart(6, '0'), data, valor: c2(valor), tipo: valor >= 0 ? 'CREDIT' : 'DEBIT', hist, doc: doc || String(ri(100000, 999999)), _c: conta.id }); };
  const livres = saidas.slice(); const tira = pred => { const r = []; for (let i = livres.length - 1; i >= 0; i--) if (pred(livres[i])) { r.push(livres[i]); livres.splice(i, 1); } return r; };
  const porId = new Map(contas.map(c => [c.id, c])), usadasTit = new Set(); let lotes = 0, avulsos = 0, stars = 0, cred = 0;
  /* 1 · lotes CNAB: 150 lotes (soma de 8 a 30 títulos do mesmo dia e conta; misturam fornecedores e despesas, que a v15.2 reclassifica) */
  const grupos = new Map(); for (const t of saidas) { if (t.item.startsWith('388') || t.fornecedor.startsWith('STAR FLEX')) continue; const k = t._conta + '|' + t.date; (grupos.get(k) || grupos.set(k, []).get(k)).push(t); }
  for (const [k, G] of [...grupos].sort((a, b) => b[1].length - a[1].length)) { if (lotes >= 150) break; if (G.length < 8) continue; const sel = G.slice(0, Math.min(G.length, ri(8, 30))); sel.forEach(t => usadasTit.add(t.id)); const [cid, dt] = k.split('|'); add(porId.get(cid), dt, -sel.reduce((a, t) => a + t._cents, 0), `PAG BOLETO CNAB LOTE ${String(++lotes).padStart(7, '0')}`, 'LOTE' + lotes); }
  /* 2 · avulsos 1 para 1 de mercadoria com o nome do fornecedor no histórico (4.500; 150 são do STAR FLEX: a Regra 27 tem de classificá-los) */
  const mercLivres = saidas.filter(t => t.item.startsWith('005') && !usadasTit.has(t.id));
  for (const t of mercLivres) { if (avulsos >= 4500) break; const star = t.fornecedor.startsWith('STAR FLEX'); if (star && stars >= 150) continue; usadasTit.add(t.id); add(porId.get(t._conta), t.date, -t._cents, `PAGAMENTO DE BOLETO OUTROS BANCOS ${t.fornecedor}`); avulsos++; if (star) stars++; }
  /* 2b · COLISÃO de propósito: 40 débitos do STAR FLEX com o MESMO valor de um aluguel pago no mesmo dia/conta (o cruzamento de avulsos NÃO pode levá-los para Aluguel) */
  const aluguelLivre = saidas.filter(t => t.item.startsWith('468') && !usadasTit.has(t.id)); let colisoes = 0; const colisaoIds = [];
  for (const t of aluguelLivre) { if (colisoes >= 40) break; usadasTit.add(t.id); add(porId.get(t._conta), t.date, -t._cents, 'PAGAMENTO DE BOLETO OUTROS BANCOS STAR FLEX CALCADOS LTDA', 'COL' + colisoes); colisaoIds.push(ofx[ofx.length - 1].id); colisoes++; }
  /* 3 · avulsos de despesa SEM nome do fornecedor (histórico genérico de boleto): 1.600 (aluguel, folha, marketing) → o cruzamento reclassifica para a categoria do título */
  let gen = 0; for (const t of saidas) { if (gen >= 1600) break; if (usadasTit.has(t.id) || t.item.startsWith('005') || t.item.startsWith('388')) continue; usadasTit.add(t.id); add(porId.get(t._conta), t.date, -t._cents, 'PAGAMENTO DE BOLETO OUTROS BANCOS', 'GEN' + gen); gen++; }
  /* 4 · os 32 títulos do Item 388: débitos genéricos de boleto com o valor exato */
  for (const t of saidas) if (t.item.startsWith('388')) { usadasTit.add(t.id); add(porId.get(t._conta), t.date, -t._cents, 'PAGAMENTO DE BOLETO OUTROS BANCOS', 'CRED' + (cred++)); }
  /* 5 · o resto do extrato: créditos (cartões, PIX, depósitos) e débitos diversos até fechar o total */
  const faltam = N_OFX - ofx.length; const DIV = [['TARIFA BANCARIA PACOTE SERVICOS', 800, 9000], ['IOF', 100, 5000], ['DARF PAGAMENTO IMPOSTO', 20000, 900000], ['FGTS GRF', 50000, 600000], ['PAGTO SALARIO FUNCIONARIOS', 100000, 2000000], ['NEOENERGIA PAGAMENTO FATURA', 30000, 400000],
    ['TRANSF ENTRE CONTAS MESMA TITULARIDADE', 100000, 3000000], ['PIX ENVIADO FULANO DE TAL', 5000, 300000], ['PIX ENVIADO BELTRANO COMERCIO', 5000, 300000], ['DEBITO AUTOMATICO SEGURO', 20000, 120000]];
  const CRE = [['GETNET CREDITO VISA', 100000, 8000000], ['GETNET DEBITO ELO', 50000, 3000000], ['SAFRAPAY LIQUIDACAO', 80000, 5000000], ['PIX RECEBIDO CLIENTE', 3000, 400000], ['DEPOSITO DINHEIRO LOJA', 100000, 2500000], ['CREDSYSTEM REPASSE CLIENTES', 500000, 9000000]];
  for (let i = 0; i < faltam; i++) { const conta = pick(contas), dt = pick(dias); if (rnd() < 0.36) { const [h, a, b] = pick(CRE); add(conta, dt, ri(a, b), h + ' ' + ri(1000, 99999)); } else { const [h, a, b] = pick(DIV); add(conta, dt, -ri(a, b), h + ' ' + ri(1000, 99999)); } }
  const partes = []; const porConta = new Map(); ofx.forEach(t => (porConta.get(t._c) || porConta.set(t._c, []).get(t._c)).push(t));
  for (const [cid, L] of porConta) { L.sort((a, b) => a.data.localeCompare(b.data) || (a.id < b.id ? -1 : 1)); for (let p = 0; p * 900 < L.length; p++) partes.push({ id: `${cid}_${MES}_${p}`, dados: { contaId: cid, mes: MES, parte: p, transacoes: L.slice(p * 900, (p + 1) * 900).map(({ _c, ...t }) => t), ...(p === 0 ? { saldo: { data: dias[dias.length - 1], valor: 1234567.89 }, arquivos: [] } : {}) } }); }
  const saidasFcx = saidas.map(({ _conta, _cents, ...x }) => x);
  const regrasUsuario = { topo: [
      { id: 'u-01', termos: ['PIX ENVIADO BELTRANO'], sentido: 'S', categoria: 'pag_outros' }, { id: 'u-02', termos: ['SEGURO PRESTAMISTA'], sentido: 'S', categoria: 'pag_administrativas' },
      { id: 'u-03', termos: ['FLEX'], sentido: 'S', categoria: 'pag_marketing' }, /* genérica CURTA acima da regra do STAR FLEX: engole */
      { id: 'u-04', termos: ['STAR'], sentido: 'S', categoria: 'pag_outros' }, { id: 'u-05', termos: ['SORVETERIA'], sentido: 'S', categoria: 'pag_outros' },
      { id: 'u-06', termos: ['LANCHONETE'], sentido: 'S', categoria: 'pag_outros' }, { id: 'u-07', termos: ['TAXI'], sentido: 'S', categoria: 'pag_outros' }, { id: 'u-08', termos: ['ESTACIONAMENTO'], sentido: 'S', categoria: 'pag_outros' }],
    fim: [{ id: 'u-27', termos: ['STAR FLEX CALCADOS LTDA'], sentido: 'S', categoria: 'pag_fornecedores' }] }; /* topo (8) + 18 padrão + esta = Regra #27 */
  return { mes: MES, contas, partes, saidas: saidasFcx, regrasUsuario, resumo: { nOfx: ofx.length, nSaidas: saidasFcx.length, lotes, avulsosNome: avulsos, stars, colisoes, colisaoIds, genericos: gen, cred388: { n: nCred, cents: ALVO }, partes: partes.length } };
}
if (typeof module !== 'undefined') module.exports = { gerarMassa };
