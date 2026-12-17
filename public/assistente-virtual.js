/* =====================================================================================================================
   Assistente Virtual / Copiloto + Executor do Painel de Gestão | Esposende — v15.19 (v15.19: autocomplete inteligente + cruzamentos gerenciais)
   JavaScript puro, sem bibliotecas e sem requisição própria: tudo é calculado no navegador, com os dados que o painel JÁ carregou na memória
   (lojas, funcionários, contratos, apólices, faltas, viagens, IEO...). O assistente nunca consulta o PostgreSQL e nunca grava nada.

   Estrutura (o mesmo arquivo serve ao painel e aos testes em Node):
     1. MOTOR (função pura sobre um "host"): localizador de lojas, diagnóstico de cadastros incompletos, catálogo de telas com deep-link,
        consultas de pendências, bloqueio por permissão (LGPD) e o contexto mínimo para a IA opcional. Não toca no DOM.
     2. INTERFACE: botão flutuante no canto inferior direito + atalho discreto no topo, painel de conversa, perguntas sugeridas.
   O painel monta o "host" (window.AssistenteVirtual.iniciar(host)); os testes montam um host de mentira (criarMotor(host)).
   v15.18: com h.exec (entregue pelo painel só com o recurso gestao_v1518 ligado) o assistente também EXECUTA: consultas em tabela (PDF A4 / CSV), ações assistidas com
   confirmação humana, cobranças e resumo executivo (WhatsApp / copiar) e guia passo a passo — ver o bloco "EXECUTOR" mais abaixo. Sem h.exec, tudo se comporta como na v15.17.

   O host oferece (todos síncronos, sem rede):
     hoje() Date · pode(perm) · moduloLiberado(rota, aba?) · pronto('lojas'|'funcionarios'|'contratos'|'seguros') · lojas() ·
     cnpjValido(c) · gerentes(loja)→n|null · contratosAtivos(loja)→n|null · apolices(loja)→{total,vigentes}|null · contas(loja,'energia'|'agua')→[] ·
     pendencias(tipo)→{ok,…} · navegar(destino)→{ok,motivo?} · ia?(pedido)→Promise<{texto}> · versao
   Destino de navegação: { tipo:'ficha', lojaId } | { tipo:'tela', rota, aba?, abaLoja?, ui?, loja?, filtro? }.
   ===================================================================================================================== */
(function (raiz) {
  'use strict';
  const VERSAO = 'v15.19';

  /* ---------------------------------------------------------------- texto ---------------------------------------------------------------- */
  const sem = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9% ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const cod = c => { const d = String(c == null ? '' : c).replace(/\D/g, ''); return d ? d.replace(/^0+(?=\d)/, '').padStart(2, '0') : ''; };
  const tem = (q, rx) => rx.test(q);
  const rotLoja = l => `${l.codigo != null && l.codigo !== '' ? l.codigo + ' · ' : ''}${l.nome || l.id}`;
  const porCodigo = (a, b) => String(a.codigo || '').localeCompare(String(b.codigo || ''), 'pt-BR', { numeric: true }) || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  /** Tira do texto livre o que não pode sair do navegador (CPF, CNPJ, e-mail, telefone, números longos) — vale para a IA opcional. */
  function mascarar(t) {
    return String(t == null ? '' : t)
      .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[CPF oculto]').replace(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, '[CNPJ oculto]')
      .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[e-mail oculto]').replace(/(\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/g, '[telefone oculto]').replace(/\d{9,}/g, '[número oculto]')
      .slice(0, 400);
  }

  /* ---------------------------------------------------------------- catálogo de telas ---------------------------------------------------------------- */
  /* Cada tela do painel que o assistente sabe apontar. rota/aba = as do painel (TELAS_ROTA); abaLoja = aba da ficha da loja; ui = estado a aplicar; porLoja = aceita o filtro da loja.
     chaves = palavras (sem acento) que ligam a pergunta à tela. sensivel = nome do dado restrito que a tela mostra (valida a permissão antes de apontar). */
  const CAT = [
    { id: 'lojas-lista', caminho: ['Gestão de Lojas', 'Lojas'], rota: 'lojas', porLoja: 'busca', chaves: ['lista de lojas', 'cadastro de loja', 'cadastro das lojas', 'cadastro de lojas', 'filial', 'filiais', 'ficha da loja', 'lojas', 'loja'], peso: 1 },
    { id: 'lojas-dados', caminho: ['Gestão de Lojas', '{loja}', 'Dados fiscais e operacionais'], rota: 'lojas', abaLoja: 'dados', porLoja: 'sel', chaves: ['cnpj', 'razao social', 'dados fiscais', 'endereco', 'inscricao estadual', 'inscricao municipal', 'supervisor', 'regional', 'dados da loja', 'bandeira', 'cep', 'telefone da loja'] },
    { id: 'lojas-contrato', caminho: ['Gestão de Lojas', '{loja}', 'Contrato de locação (ficha)'], rota: 'lojas', abaLoja: 'contrato', porLoja: 'sel', chaves: ['ficha do contrato', 'contrato da loja', 'aluguel da loja', 'reajuste'] },
    { id: 'lojas-adq', caminho: ['Gestão de Lojas', '{loja}', 'Adquirentes e TI'], rota: 'lojas', abaLoja: 'adq', porLoja: 'sel', chaves: ['adquirente', 'adquirentes', 'tef', 'ec', 'pos da loja', 'numero logico', 'maquininha', 'getnet', 'safra', 'stone', 'cielo', 'rede'] },
    { id: 'lojas-despesas', caminho: ['Gestão de Lojas', '{loja}', 'Despesas fixas'], rota: 'lojas', abaLoja: 'despesas', porLoja: 'sel', chaves: ['agua', 'energia', 'luz', 'conta contrato', 'hidrometro', 'despesas fixas', 'despesa fixa', 'compesa', 'celpe', 'neoenergia'] },
    { id: 'lojas-seguros', caminho: ['Gestão de Lojas', '{loja}', 'Seguros'], rota: 'lojas', abaLoja: 'seguros', porLoja: 'sel', chaves: ['seguro', 'seguros', 'apolice', 'apolices', 'seguradora'] },
    { id: 'lojas-historico', caminho: ['Gestão de Lojas', '{loja}', 'Histórico de problemas'], rota: 'lojas', abaLoja: 'historico', porLoja: 'sel', chaves: ['historico de problemas', 'problemas da loja', 'historico da loja'] },
    { id: 'lojas-pos', caminho: ['Gestão de Lojas', 'Máquinas POS Consolidado'], rota: 'lojas', ui: { vista: 'pos', sel: null }, porLoja: 'busca-pos', chaves: ['pos consolidado', 'maquinas pos', 'maquinas de cartao', 'aluguel de pos', 'custo de pos'] },
    { id: 'lojas-kpis', caminho: ['Gestão de Lojas', 'Indicadores & KPIs Operacionais'], rota: 'lojas', ui: { vista: 'kpis', sel: null }, chaves: ['kpi', 'kpis', 'indicadores operacionais', 'venda por m2', 'custo de ocupacao', 'cto'] },
    { id: 'contratos-lista', caminho: ['Contratos de Locação e Outros', 'Contratos e apólices', '(tipo: locação)'], rota: 'contratos', aba: 'lista', ui: { tipo: 'locacao', status: 'Ativo' }, porLoja: 'busca', chaves: ['contrato', 'contratos', 'locacao', 'locador', 'aluguel', 'radar renovatorio', 'renovatoria', 'acao renovatoria', 'zona amarela', 'zona vermelha', 'radar'] },
    { id: 'contratos-seguros', caminho: ['Contratos de Locação e Outros', 'Contratos e apólices', '(tipo: seguro)'], rota: 'contratos', aba: 'lista', ui: { tipo: 'seguro', status: 'Ativo', zona: '' }, porLoja: 'busca', chaves: ['radar de seguros', 'seguro', 'seguros', 'apolice', 'apolices', 'vigencia do seguro', 'seguradora'] },
    { id: 'contratos-ocupacao', caminho: ['Contratos de Locação e Outros', 'Projeção de custos de ocupação'], rota: 'contratos', aba: 'ocupacao', chaves: ['ocupacao', 'projecao de custos', 'custos de ocupacao', 'projecao de aluguel'] },
    { id: 'rh-organograma', caminho: ['RH', 'Organograma'], rota: 'rh', aba: 'organograma', chaves: ['organograma', 'hierarquia', 'quem responde a quem', 'gestor direto'] },
    { id: 'rh-colaboradores', caminho: ['RH', 'Colaboradores'], rota: 'rh', aba: 'cadastro', ui: { status: 'Ativo' }, porLoja: 'lotacao', chaves: ['colaborador', 'colaboradores', 'funcionario', 'funcionarios', 'base ativa', 'gerente', 'gerentes', 'cadastro de colaborador', 'rh'] },
    { id: 'rh-importacoes', caminho: ['RH', 'Importações de RH'], rota: 'rh', aba: 'importacoes', chaves: ['importar base ativa', 'importar a base ativa', 'importacao de rh', 'importacoes de rh', 'importacoes da base ativa', 'importacao da base ativa', 'importar colaboradores'] },
    { id: 'pessoal-equipe', caminho: ['Gestão de Pessoal', 'Equipe'], rota: 'pessoal', ui: { aba: 'equipe' }, porLoja: 'lotacao', chaves: ['equipe', 'ferias', 'folga', 'folgas', 'banco de horas', 'jornada', 'pessoal'] },
    { id: 'pessoal-pdi', caminho: ['Gestão de Pessoal', 'PDI'], rota: 'pessoal', ui: { aba: 'pdi' }, sensivel: 'pdi', chaves: ['pdi', 'plano de desenvolvimento', 'matriz de competencias', 'parecer'] },
    { id: 'fcx', caminho: ['FCX · Fluxo de Caixa', 'FCX · projeção, orçamento e Recebível Diário'], rota: 'fcx', aba: 'fcx', chaves: ['fcx', 'fluxo de caixa', 'recebivel diario', 'orcamento', 'projecao de caixa'] },
    { id: 'dfc', caminho: ['FCX · Fluxo de Caixa', 'DFC · extratos × premissas'], rota: 'fcx', aba: 'dfc', sensivel: 'dfc', chaves: ['dfc', 'extratos ofx', 'extrato ofx', 'ofx', 'demonstrativo de fluxo de caixa', 'categorias da dfc'] },
    { id: 'ret-faltas', caminho: ['Retaguarda Financeira', 'Faltas de Caixa'], rota: 'retaguarda', aba: 'faltas', porLoja: 'ft', chaves: ['falta de caixa', 'faltas de caixa', 'faltas', 'falta', 'quebra de caixa', 'sobra de caixa', 'documento de falta'] },
    { id: 'ret-cofre', caminho: ['Retaguarda Financeira', 'Conta Cofre'], rota: 'retaguarda', aba: 'cofre', chaves: ['conta cofre', 'cofre'] },
    { id: 'ret-depositos', caminho: ['Retaguarda Financeira', 'Depósito de Valores (DVC)'], rota: 'retaguarda', aba: 'depositos', chaves: ['deposito de valores', 'depositos de valores', 'dvc', 'termo dvc', 'deposito'] },
    { id: 'ret-ocorrencias', caminho: ['Retaguarda Financeira', 'Ocorrências Globais'], rota: 'retaguarda', aba: 'ocorrencias', chaves: ['ocorrencias globais', 'ocorrencia', 'ocorrencias'] },
    { id: 'ret-ieo', caminho: ['Retaguarda Financeira', 'IEO · Ranking'], rota: 'retaguarda', aba: 'ieo', chaves: ['ieo', 'ranking', 'ranking ieo', 'indice de eficiencia', 'zona vermelha do ieo'] },
    { id: 'ret-credsystem', caminho: ['Retaguarda Financeira', 'Conciliação Credsystem'], rota: 'retaguarda', aba: 'credsystem', porLoja: 'cs', chaves: ['conciliacao credsystem', 'credsystem da retaguarda'] },
    { id: 'ret-pendencias', caminho: ['Retaguarda Financeira', 'Pendências Credsystem'], rota: 'retaguarda', aba: 'pendencias', chaves: ['pendencias credsystem', 'cancelamentos credsystem'] },
    { id: 'conc-adq', caminho: ['Conciliação de Meios de Pagamento', 'Crédito de Terceiros / Auditoria de Adquirentes'], rota: 'conciliacao', aba: 'credito', chaves: ['auditoria de adquirentes', 'auditoria de adquirente', 'conciliacao de cartoes', 'conciliacao de cartao', 'credito de terceiros', 'taxa efetiva', 'repasse'] },
    { id: 'conc-pix', caminho: ['Conciliação de Meios de Pagamento', 'Vendas Pix'], rota: 'conciliacao', aba: 'pix', chaves: ['vendas pix', 'conciliacao pix'] },
    { id: 'viagens', caminho: ['Adiantamento de Viagens', 'Pedidos'], rota: 'viagens', chaves: ['viagem', 'viagens', 'prestacao de contas', 'adiantamento', 'adiantamentos', 'diaria', 'diarias'] },
    { id: 'credsystem', caminho: ['Credsystem'], rota: 'credsystem', chaves: ['metas credsystem', 'campanhas credsystem', 'credsystem'] },
    { id: 'solicitacoes', caminho: ['Solicitações Operacionais'], rota: 'solicitacoes', chaves: ['solicitacao', 'solicitacoes', 'chamado', 'chamados'] },
    { id: 'parceiros', caminho: ['Fornecedores e Clientes'], rota: 'parceiros', chaves: ['fornecedor', 'fornecedores', 'cliente', 'clientes', 'parceiros'] },
    { id: 'contabil', caminho: ['Contabilidade'], rota: 'contabil', chaves: ['contabilidade', 'contabil', 'lancamentos contabeis', 'partidas dobradas'] },
    { id: 'bsc', caminho: ['Balanced Scorecard (BSC)'], rota: 'bsc', chaves: ['bsc', 'balanced scorecard', 'farol estrategico', 'scorecard'] },
    { id: 'equilibrio', caminho: ['Ponto de Equilíbrio'], rota: 'equilibrio', chaves: ['ponto de equilibrio', 'break even'] },
    { id: 'liberacao', caminho: ['Liberação Remota'], rota: 'liberacao', chaves: ['liberacao remota', 'aprovacao de ferias', 'aprovacoes'] },
    { id: 'acessos', caminho: ['Gestão de Acessos'], rota: 'acessos', chaves: ['gestao de acessos', 'acessos', 'permissoes', 'perfil de acesso', 'resetar senha'] },
    { id: 'auditoria', caminho: ['Auditoria'], rota: 'auditoria', chaves: ['auditoria', 'log de alteracoes', 'quem alterou'] },
    { id: 'backup', caminho: ['Backup e dados'], rota: 'backup', chaves: ['backup', 'backups', 'copia de seguranca', 'ponto de restauracao', 'restaurar', 'google drive', 'drive'] },
    { id: 'notificacoes', caminho: ['Central de Notificações'], rota: 'notificacoes', chaves: ['notificacao', 'notificacoes', 'alertas por e mail', 'whatsapp'] },
    { id: 'integracoes', caminho: ['Configurações · Integrações'], rota: 'integracoes', chaves: ['integracoes', 'chave da ia', 'configuracao de ia', 'api key'] },
    { id: 'inicio', caminho: ['Tela Inicial'], rota: 'menu', chaves: ['tela inicial', 'inicio', 'recebivel do dia', 'saidas do dia'] },
  ];

  /* dados restritos: sem a permissão o assistente nem aponta a tela; com ela, ainda assim não repete o valor no chat (LGPD / mínimo necessário) */
  const SENSIVEIS = {
    salario: { rotulo: 'salários e folha de pagamento', perms: ['pessoal.salario.ver', 'rh.ver_salarios'], rx: /(salari|folha de pagamento|holerite|contracheque|remuneracao|pro labore|quanto\b.{0,30}\b(ganha|recebe|ganham|recebem)|custo de pessoal)/, tela: 'rh-colaboradores' },
    cpf: { rotulo: 'CPF dos colaboradores', perms: ['pessoal.ver'], rx: /\bcpf\b/, tela: 'rh-colaboradores' },
    pdi: { rotulo: 'o PDI e as avaliações de desempenho', perms: ['pdi.ver'], rx: /(\bpdi\b|plano de desenvolvimento|avaliacao de desempenho|matriz de competencias|parecer do colaborador)/, tela: 'pessoal-pdi' },
    dfc: { rotulo: 'a DFC, os extratos bancários e os saldos', perms: ['fcx.dfc.ver'], rx: /(\bdfc\b|extrato bancario|extratos ofx|\bofx\b|saldo (em )?conta|saldo bancario|fluxo de caixa realizado)/, tela: 'dfc' },
  };
  const PEDE_DADO = /\b(qual|quais|quanto|quantos|valor|valores|saldo|total|mostre|mostra|me diga|diga|liste|listar|exiba|numero|informe)\b/;

  /* ---------------------------------------------------------------- permissões ---------------------------------------------------------------- */
  const podeAlgum = (h, perms) => (perms || []).some(p => { try { return !!h.pode(p); } catch { return false; } });
  const telaOk = (h, t) => { try { return !!h.moduloLiberado(t.rota, t.aba || null) && (!t.sensivel || podeAlgum(h, SENSIVEIS[t.sensivel].perms)); } catch { return false; } };

  /* ---------------------------------------------------------------- lojas ---------------------------------------------------------------- */
  const GENERICAS = new Set(['loja', 'lojas', 'filial', 'filiais', 'esposende', 'sports', 'sport', 'calcados', 'ltda', 'shopping', 'center', 'centro', 'rua', 'avenida', 'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'na', 'no', 'a', 'o', 'park', 'mall', 'hiper', 'hipermercado', 'es', 'teste']);
  const PALAVRAS_PEDIDO = new Set(['onde', 'vejo', 'ver', 'como', 'acesso', 'abrir', 'abra', 'mostrar', 'mostre', 'seguro', 'seguros', 'apolice', 'contrato', 'contratos', 'falta', 'faltas', 'cnpj', 'gerente', 'supervisor', 'regional', 'energia', 'agua', 'adquirente', 'pos', 'tef', 'dados', 'ficha', 'cofre', 'deposito', 'viagem', 'viagens', 'ieo', 'que', 'qual', 'quais', 'esta', 'estao', 'para', 'por', 'com', 'sem', 'minha', 'meu', 'tela', 'aba', 'menu', 'quero', 'preciso', 'informacao', 'informacoes']);
  const ativaLoja = l => !!l && l.ativa !== false && l.ativa !== 0;
  const tokens = s => sem(s).split(' ').filter(t => t.length >= 3 && !GENERICAS.has(t));

  /** Lojas mencionadas na pergunta: por código ("loja 014", "filial 7", "L-014") ou por nome/cidade ("Tacaruna", "Boa Vista"). Código vence nome. */
  function acharLojas(pergunta, lojas) {
    const q = sem(pergunta), achadas = new Map();
    const add = (l, pontos, por) => { const a = achadas.get(l.id); if (!a || a.pontos < pontos) achadas.set(l.id, { loja: l, pontos, por }); };
    const porCod = new Map(); lojas.forEach(l => { const c = cod(l.codigo); if (c && !porCod.has(c)) porCod.set(c, l); });
    for (const m of q.matchAll(/\b(?:loja|filial|lj|cod|codigo|unidade)\s*(?:n|no|num|numero)?\s*0*(\d{1,3})\b/g)) { const l = porCod.get(cod(m[1])); if (l) add(l, 100, 'codigo'); }
    if (!achadas.size) { const solto = [...q.matchAll(/(?<![\d,.])0*(\d{2,3})(?![\d,.])/g)].map(m => m[1]); solto.forEach(n => { const l = porCod.get(cod(n)); if (l && !/\b(r|rs|reais|dias?|meses|mes|%)\b/.test(q)) add(l, 60, 'codigo'); }); }
    if (!achadas.size || achadas.size === 0) {
      const qt = new Set(q.split(' ').filter(t => t.length >= 3 && !GENERICAS.has(t) && !PALAVRAS_PEDIDO.has(t))), qj = ' ' + q + ' ';
      if (qt.size) lojas.forEach(l => {
        const nomeN = sem(l.nome), cidN = sem(l.cidade), nucleo = tokens(l.nome).join(' ');
        let pontos = 0;
        if (nucleo.length >= 4 && qj.includes(' ' + nucleo + ' ')) pontos = 50 + nucleo.length;
        else { const tk = tokens(l.nome + ' ' + l.cidade).filter(t => t.length >= 4 && qt.has(t)); if (tk.length) pontos = 10 * new Set(tk).size + tk.join('').length / 10; }
        if (!pontos && cidN.length >= 4 && qj.includes(' ' + cidN + ' ') && !GENERICAS.has(cidN)) pontos = 8;
        if (pontos && nomeN) add(l, pontos, 'nome');
      });
    }
    const lista = [...achadas.values()].sort((a, b) => b.pontos - a.pontos || porCodigo(a.loja, b.loja));
    if (!lista.length) return [];
    const topo = lista[0].pontos;
    return lista.filter(x => x.pontos >= topo - (topo >= 100 ? 0 : 5)).slice(0, 6).map(x => x.loja);
  }

  /* ---------------------------------------------------------------- diagnóstico de cadastros ---------------------------------------------------------------- */
  const TEM_TEXTO = v => String(v == null ? '' : v).trim() !== '';
  const TIPOS_PEND = [
    { id: 'cnpj', nome: 'CNPJ', curto: 'CNPJ', disp: h => h.pronto('lojas') ? (podeAlgum(h, ['lojas.ver']) ? true : 'seu perfil não abre a Gestão de Lojas') : 'as lojas ainda não carregaram',
      avalia: (l, h) => !TEM_TEXTO(l.cnpj) ? { rotulo: 'Sem CNPJ', abaLoja: 'dados' } : (!h.cnpjValido(l.cnpj) ? { rotulo: 'CNPJ inválido (dígitos não conferem)', abaLoja: 'dados' } : null) },
    { id: 'gerente', nome: 'Gerente na Base Ativa', curto: 'Gerente', disp: h => !podeAlgum(h, ['pessoal.ver', 'rh.ver']) ? 'seu perfil não abre Gestão de Pessoal/RH' : (h.pronto('funcionarios') ? true : 'os colaboradores ainda não carregaram'),
      avalia: (l, h) => { const n = h.gerentes(l); return n == null ? undefined : (n > 0 ? null : { rotulo: 'Sem Gerente vinculado na Base Ativa', rota: 'rh', aba: 'cadastro', ui: { status: 'Ativo', origem: '' }, loja: l.id, filtro: 'lotacao' }); } },
    { id: 'supervisor', nome: 'Supervisor / Regional', curto: 'Supervisor', disp: h => h.pronto('lojas') && podeAlgum(h, ['lojas.ver']) ? true : 'seu perfil não abre a Gestão de Lojas',
      avalia: l => TEM_TEXTO(l.supervisor) ? null : { rotulo: 'Sem Supervisor / Regional', abaLoja: 'dados' } },
    { id: 'contrato', nome: 'Contrato de locação ativo', curto: 'Contrato', disp: h => !podeAlgum(h, ['lojas.contratos.ver']) ? 'seu perfil não abre o Módulo 3 (Contratos)' : (h.pronto('contratos') ? true : 'os contratos ainda não carregaram'),
      avalia: (l, h) => { const n = h.contratosAtivos(l); return n == null ? undefined : (n > 0 ? null : { rotulo: 'Sem Contrato de Locação ativo', rota: 'contratos', aba: 'lista', ui: { tipo: 'locacao', status: 'Ativo' }, loja: l.id, filtro: 'busca' }); } },
    { id: 'apolice', nome: 'Apólice de seguro vigente', curto: 'Apólice', disp: h => !podeAlgum(h, ['lojas.ver']) ? 'seu perfil não abre a Gestão de Lojas' : (h.pronto('seguros') ? true : 'as apólices ainda não carregaram'),
      avalia: (l, h) => { const a = h.apolices(l); if (!a) return undefined; if (a.vigentes > 0) return null;
        return { rotulo: a.total > 0 ? `Sem Apólice vigente (${plural(a.total, 'vencida', 'vencidas')})` : 'Sem Apólice de seguro', abaLoja: 'seguros' }; } },
    { id: 'adquirente', nome: 'Adquirente / TEF', curto: 'Adquirente', disp: h => h.pronto('lojas') && podeAlgum(h, ['lojas.ver']) && h.moduloLiberado('lojas', 'adq') ? true : 'seu perfil não abre a aba Adquirentes e TI',
      avalia: l => { const a = Array.isArray(l.adquirentes) ? l.adquirentes : []; const ok = a.some(x => x && TEM_TEXTO(x.adquirente) && (TEM_TEXTO(x.ec) || TEM_TEXTO(x.codigoLogico) || TEM_TEXTO(x.cnpjTef)));
        return ok ? null : { rotulo: a.length ? 'Adquirente sem EC / TEF informado' : 'Sem Adquirente / TEF', abaLoja: 'adq' }; } },
    { id: 'energia', nome: 'Conta Contrato de Energia', curto: 'Energia', disp: h => h.pronto('lojas') && podeAlgum(h, ['lojas.ver']) && h.moduloLiberado('lojas', 'despesas') ? true : 'seu perfil não abre a aba Despesas fixas',
      avalia: (l, h) => (h.contas(l, 'energia') || []).some(c => c && TEM_TEXTO(c.contaContrato)) ? null : { rotulo: 'Sem Conta Contrato de Energia', abaLoja: 'despesas' } },
    { id: 'agua', nome: 'Conta Contrato de Água', curto: 'Água', disp: h => h.pronto('lojas') && podeAlgum(h, ['lojas.ver']) && h.moduloLiberado('lojas', 'despesas') ? true : 'seu perfil não abre a aba Despesas fixas',
      avalia: (l, h) => (h.contas(l, 'agua') || []).some(c => c && TEM_TEXTO(c.contaContrato)) ? null : { rotulo: 'Sem Conta Contrato de Água', abaLoja: 'despesas' } },
  ];
  const TIPO_RX = [['cnpj', /\bcnpj\b/], ['gerente', /\bgerente|base ativa\b/], ['supervisor', /\b(supervisor|regional)\b/], ['contrato', /\b(contrato|locacao|aluguel)\b/], ['apolice', /\b(apolice|seguro|seguros)\b/],
    ['adquirente', /\b(adquirente|adquirentes|tef|maquininha)\b/], ['energia', /\b(energia|luz)\b/], ['agua', /\bagua\b/]];

  /** Destino de cada pendência: leva à tela onde ela se resolve (a ficha da loja, a aba certa, ou o módulo dono do dado). */
  const destinoPend = (l, p) => p.rota ? { tipo: 'tela', rota: p.rota, aba: p.aba, ui: p.ui, loja: p.loja, filtro: p.filtro, lojaCodigo: l.codigo, lojaNome: l.nome }
    : { tipo: 'tela', rota: 'lojas', abaLoja: p.abaLoja || 'dados', loja: l.id, filtro: 'sel' };

  /** Varre todas as lojas ativas e lista exatamente o que falta em cada uma. Pendência só entra quando o perfil enxerga o dado e o módulo já carregou (nada é "chutado"). */
  function diagnostico(h, opc = {}) {
    const ativas = (h.lojas() || []).filter(ativaLoja).sort(porCodigo);
    const ver = [], naoVerificado = [];
    TIPOS_PEND.forEach(t => { const d = t.disp(h); if (d === true) ver.push(t); else naoVerificado.push({ id: t.id, nome: t.nome, motivo: d }); });
    const quer = opc.tipos && opc.tipos.length ? new Set(opc.tipos) : null, usar = quer ? ver.filter(t => quer.has(t.id)) : ver;
    const incompletas = [], porTipo = Object.fromEntries(TIPOS_PEND.map(t => [t.id, 0]));
    const q = opc.texto ? sem(opc.texto) : '';
    const dentro = l => !opc.filtroLojas || opc.filtroLojas.includes(l.id);
    ativas.filter(dentro).forEach(l => {
      const pend = [];
      usar.forEach(t => { let r; try { r = t.avalia(l, h); } catch { r = undefined; } if (r) { pend.push({ tipo: t.id, rotulo: r.rotulo, destino: destinoPend(l, r) }); porTipo[t.id]++; } });
      if (pend.length) incompletas.push({ loja: l, pend });
    });
    incompletas.sort((a, b) => b.pend.length - a.pend.length || porCodigo(a.loja, b.loja));
    return { totalAtivas: ativas.length, avaliadas: ativas.filter(dentro).length, incompletas, porTipo, verificados: usar.map(t => t.id), naoVerificado: naoVerificado.filter(n => !quer || quer.has(n.id)), consulta: q };
  }

  /* ---------------------------------------------------------------- navegação (deep-link) ---------------------------------------------------------------- */
  function pontuar(q, t) { let p = 0; const qj = ' ' + q + ' '; (t.chaves || []).forEach(k => { if (qj.includes(' ' + k + ' ')) p += 2 + k.split(' ').length * 2 + (t.peso === 1 ? -1 : 0); }); return p; }
  /** O mesmo catálogo, já filtrado pela permissão de quem está logado: o que o usuário não abre, o assistente nem aponta. */
  const catalogoLiberado = h => CAT.filter(t => telaOk(h, t));
  function destinoDaTela(t, loja) {
    const d = { tipo: 'tela', rota: t.rota, aba: t.aba, abaLoja: t.abaLoja, ui: t.ui ? JSON.parse(JSON.stringify(t.ui)) : undefined };
    if (loja && t.porLoja) { d.loja = loja.id; d.filtro = t.porLoja; d.lojaCodigo = loja.codigo; d.lojaNome = loja.nome; }
    return d;
  }
  /** Rótulo curto do botão secundário (o último trecho do caminho, ou um nome próprio quando o trecho final é só um filtro). */
  const ROTULOS = { 'lojas-lista': 'Lista de lojas', 'contratos-lista': 'Contratos de locação', 'contratos-seguros': 'Apólices (Contratos e apólices)', 'lojas-seguros': 'Seguros da loja' };
  const rotuloTela = t => ROTULOS[t.id] || t.caminho.filter(x => x !== '{loja}').slice(-1)[0];
  const caminhoTexto = (t, loja) => ['Menu', ...t.caminho.map(x => x === '{loja}' ? (loja ? rotLoja(loja) : '(escolha a loja)') : x)].join(' › ');

  /* ---------------------------------------------------------------- o motor ---------------------------------------------------------------- */
  function criarMotor(h) {
    const R = (tipo, o) => ({ tipo, titulo: '', linhas: [], blocos: [], acoes: [], avisos: [], ...o });
    const chipsLista = () => {
      const c = [];
      const cad = h.pode('lojas.ver') ? 1 : 0;
      if (cad) c.push('Quais lojas estão faltando cadastro?');
      c.push('Resumo de pendências');
      if (h.moduloLiberado('contratos')) { c.push('Contratos na Zona Amarela ou Vermelha'); c.push('Seguros a vencer'); }
      if (h.moduloLiberado('retaguarda')) { c.push('Faltas de caixa em análise'); c.push('Lojas na Zona Vermelha do IEO'); }
      if (h.moduloLiberado('viagens')) c.push('Prestações de viagem vencidas');
      if (h.moduloLiberado('backup')) c.push('Status do backup e do Drive');
      if (cad) c.push('Onde vejo o seguro da loja 14?');
      if (EXE && EXE.ativo()) { c.push('Resumo executivo das pendências de hoje'); if (cad && h.moduloLiberado('contratos')) c.push('Liste as lojas com contrato na Zona Vermelha'); if (h.moduloLiberado('fcx', 'dfc') && podeAlgum(h, ['fcx.dfc.importar'])) c.push('Como importo OFX?'); }
      if (EXE && EXE.ativo() && h.exec.v19 && h.exec.v19()) { try { if (h.exec.acesso('cto') === true) c.push('Ranking de ocupação das lojas'); if (h.exec.acesso('adqpos') === true) c.push('Resumo de adquirentes e custo de POS por loja'); } catch { /* sem chips v15.19 */ } }
      return c;
    };

    /* ---------------------------------------------------------------- v15.19 · autocomplete inteligente (só com h.exec.auto(); 100% no navegador, sem rede) ---------------------------------------------------------------- */
    /* Enquanto a pessoa digita, o campo do chat sugere: (a) lojas — "loja", "filial", código ou parte do nome; (b) comandos prontos — "cobrar", "relatório", "cto", "ieo", "falta", "adquirente"… Cada frase do catálogo
       é uma pergunta que o assistente sabe responder (a suíte da v15.19 pergunta cada uma e confere que nenhuma cai em "não entendi"). Sugestão de comando só aparece se o perfil abre aquilo. */
    const autoOn = () => { try { return !!(EXE && EXE.ativo() && h.exec.auto && h.exec.auto()); } catch { return false; } };
    const CAT19 = [
      { k: ['cobrar', 'cobranca', 'cobre'], t: 'Cobrar supervisores sobre contratos vencidos', e: ['contratos'] },
      { k: ['cobrar', 'cobranca', 'cobre'], t: 'Cobrar o gerente da loja {loja} sobre falta de caixa', e: ['faltas'], loja: 1 },
      { k: ['cobrar', 'cobranca', 'cobre'], t: 'Cobrar supervisores sobre prestação de contas de viagem', e: ['viagens'] },
      { k: ['relatorio', 'relatorios', 'pdf', 'csv', 'planilha', 'exportar', 'exporte'], t: 'Relatório de lojas com contrato na Zona Vermelha em PDF', e: ['contratos', 'lojas'] },
      { k: ['relatorio', 'relatorios', 'pdf', 'csv', 'planilha', 'exportar', 'exporte'], t: 'Relatório de faltas de caixa em análise em PDF', e: ['faltas'] },
      { k: ['relatorio', 'relatorios', 'pdf', 'csv', 'planilha', 'exportar', 'exporte'], t: 'Relatório CTO × Faturamento das lojas em PDF', e: ['cto'] },
      { k: ['relatorio', 'relatorios', 'pdf', 'csv', 'planilha', 'exportar', 'exporte'], t: 'Relatório de risco operacional por loja em PDF', e: ['faltas', 'ieo', 'dvc'] },
      { k: ['cto', 'ocupacao', 'aluguel', 'faturamento'], t: 'Quais lojas têm CTO acima de 15% do faturamento?', e: ['cto'] },
      { k: ['cto', 'ocupacao', 'aluguel', 'faturamento'], t: 'Ranking de ocupação das lojas', e: ['cto'] },
      { k: ['ieo', 'ranking', 'zona'], t: 'Lojas na Zona Vermelha do IEO', e: ['ieo'] },
      { k: ['ieo', 'ranking', 'zona'], t: 'Liste o ranking do IEO deste mês', e: ['ieo'] },
      { k: ['ieo', 'ranking', 'pontos'], t: 'Liste as lojas com IEO abaixo de 80 pontos', e: ['ieo'] },
      { k: ['risco', 'operacional', 'dvc', 'falta', 'faltas'], t: 'Lojas com maior risco operacional', e: ['faltas', 'ieo', 'dvc'] },
      { k: ['risco', 'operacional', 'dvc', 'falta', 'faltas', 'ranking'], t: 'Ranking de faltas de caixa e DVC por loja', e: ['faltas', 'ieo', 'dvc'] },
      { k: ['falta', 'faltas', 'caixa', 'quebra'], t: 'Faltas de caixa em análise', e: ['faltas'] },
      { k: ['falta', 'faltas', 'caixa', 'lancar', 'lanca'], t: 'Lançar falta de caixa de R$ 45 na loja {loja}', e: ['faltas'], loja: 1, perm: 'falta' },
      { k: ['adquirente', 'adquirentes', 'pos', 'maquininha', 'repasse', 'repasses'], t: 'Resumo de adquirentes e custo de POS por loja', e: ['adqpos'] },
      { k: ['adquirente', 'adquirentes', 'repasse', 'repasses', 'divergencia', 'divergencias'], t: 'Divergências de repasse no mês', e: ['adqdiv'] },
      { k: ['contrato', 'contratos', 'locacao', 'zona'], t: 'Contratos na Zona Amarela ou Vermelha', m: ['contratos'] },
      { k: ['contrato', 'contratos', 'locacao', 'zona', 'liste', 'listar'], t: 'Liste as lojas com contrato na Zona Vermelha', e: ['contratos', 'lojas'] },
      { k: ['seguro', 'seguros', 'apolice', 'apolices'], t: 'Seguros a vencer', m: ['contratos'] },
      { k: ['seguro', 'seguros', 'apolice', 'apolices', 'liste', 'listar'], t: 'Liste os seguros que vencem em 30 dias', e: ['seguros'] },
      { k: ['viagem', 'viagens', 'prestacao', 'adiantamento'], t: 'Prestações de viagem vencidas', m: ['viagens'] },
      { k: ['viagem', 'viagens', 'adiantamento', 'nova'], t: 'Nova viagem para Recife', perm: 'viagem' },
      { k: ['backup', 'drive', 'nuvem'], t: 'Status do backup e do Drive', m: ['backup'] },
      { k: ['resumo', 'pendencia', 'pendencias', 'executivo', 'briefing'], t: 'Resumo executivo das pendências de hoje' },
      { k: ['resumo', 'pendencia', 'pendencias'], t: 'Resumo de pendências' },
      { k: ['cadastro', 'cadastros', 'incompleto', 'incompletas'], t: 'Quais lojas estão faltando cadastro?', pode: ['lojas.ver'] },
      { k: ['liste', 'listar', 'lista', 'lojas'], t: 'Liste as lojas ativas', e: ['lojas'] },
      { k: ['como', 'ofx', 'importar', 'extrato'], t: 'Como importo OFX?', m: ['fcx', 'dfc'], pode: ['fcx.dfc.importar'] },
      { k: ['como', 'lancar', 'falta', 'faltas'], t: 'Como lanço uma falta de caixa?', m: ['retaguarda', 'faltas'] },
    ];
    function disponivel19(s) {
      try {
        if (s.pode && !podeAlgum(h, s.pode)) return false;
        if (s.m && !h.moduloLiberado(s.m[0], s.m[1] || null)) return false;
        if (s.perm) { const p = h.exec.permissao(s.perm); if (!p || p.ok === false) return false; }
        for (const e of (s.e || [])) { const a = h.exec.acesso(e); if (a !== true && !/carreg|abra |ainda n/i.test(String(a))) return false; }
        if (s.loja && !((h.lojas() || []).length)) return false;
        return true;
      } catch { return false; }
    }
    function sugerir(entrada) {
      if (!autoOn()) return [];
      const bruta = String(entrada == null ? '' : entrada).slice(0, 120), q = sem(bruta);
      if (q.length < 3) return [];
      const toks = q.split(' ').filter(Boolean), ult = toks[toks.length - 1] || '', lojas = (h.lojas() || []).filter(l => l && l.ativa !== false && l.ativa !== 0).sort(porCodigo);
      const lojaOk = (() => { try { return podeAlgum(h, ['lojas.ver']) && h.pronto('lojas'); } catch { return false; } })();
      const dyn = []; let soLoja = false;
      if (lojaOk) {
        const m = /^(.*?\b(?:loja|lojas|filial|filiais|lj))\s*(.*)$/i.exec(bruta);
        const mk = (l, pre) => ({ texto: `${pre} ${l.codigo}`.replace(/\s+/g, ' ').trim(), rotulo: `Loja ${l.codigo} · ${l.nome || ''}`, tipo: 'loja' });
        if (m) {
          const pre = m[1], frag = sem(m[2]), dig = frag.replace(/\D/g, '');
          const acha = !frag ? lojas : /^\d+$/.test(frag) ? lojas.filter(l => String(l.codigo).startsWith(dig) || (dig.replace(/^0+/, '') && String(l.codigo).replace(/^0+/, '').startsWith(dig.replace(/^0+/, '')))) : frag.length >= 2 ? lojas.filter(l => sem(l.nome).split(' ').some(w => w.startsWith(frag)) || sem(l.nome).includes(frag)) : [];
          acha.slice(0, 6).forEach(l => dyn.push(mk(l, pre))); soLoja = dyn.length > 0 && toks.length <= 2;
        } else if (ult.length >= 4) {
          const acha = lojas.filter(l => sem(l.nome).split(' ').some(w => w.startsWith(ult)));
          const pre = bruta.replace(/\s*\S+\s*$/, '').trim();
          acha.slice(0, 3).forEach(l => dyn.push({ texto: `${pre} loja ${l.codigo}`.trim(), rotulo: `Loja ${l.codigo} · ${l.nome || ''}`, tipo: 'loja' }));
        }
      }
      if (soLoja) return dyn.slice(0, 6);
      const cod0 = lojas[0] ? String(lojas[0].codigo) : '';
      const cands = [];
      CAT19.forEach((s, i) => {
        const n = sem(s.t.replace('{loja}', cod0)); let sc = 0;
        if (n.startsWith(q)) sc = 4; else if (toks.every(tk => n.split(' ').some(w => w.startsWith(tk)))) sc = 3; else if (ult.length >= 2 && s.k.some(k => k.startsWith(ult))) sc = 2;
        if (sc && disponivel19(s)) cands.push({ texto: s.t.replace('{loja}', cod0), tipo: 'comando', sc, i });
      });
      cands.sort((a, b) => b.sc - a.sc || a.i - b.i);
      const visto = new Set(); const todos = [...dyn, ...cands].filter(x => { const k = sem(x.texto); if (visto.has(k) || k === q) return false; visto.add(k); return true; });
      return todos.slice(0, 6).map(x => ({ texto: x.texto, rotulo: x.rotulo || x.texto, tipo: x.tipo }));
    }
    const catalogoSugestoes = () => CAT19.map(s => s.t.replace('{loja}', ((h.lojas() || [])[0] || {}).codigo || '')).filter((t, i) => disponivel19(CAT19[i]));

    function bloqueio(chave, comTela) {
      const s = SENSIVEIS[chave], t = CAT.find(x => x.id === s.tela), pode = podeAlgum(h, s.perms);
      if (!pode) return R('bloqueado', { titulo: 'Sem permissão', linhas: [`Seu perfil não tem permissão para ver ${s.rotulo}. Por isso o assistente não consulta nem mostra esse tipo de dado.`, 'Se você precisa dele para o seu trabalho, peça a liberação ao Master (Gestão de Acessos).'], bloqueio: chave });
      const r = R('restrito', { titulo: 'Dado restrito', linhas: [`Por segurança (LGPD), o assistente não repete ${s.rotulo} no chat. Os dados continuam na tela do painel, com as regras do seu perfil.`], restrito: chave });
      if (comTela && t && telaOk(h, t)) { r.linhas.push(`Caminho: ${caminhoTexto(t, null)}`); r.acoes.push({ rotulo: 'Abrir agora', destino: destinoDaTela(t, null), primaria: true }); }
      return r;
    }

    const EXE = typeof criarExecutor === 'function' ? criarExecutor(h, R, bloqueio) : null;

    function respDiagnostico(q) {
      if (!podeAlgum(h, ['lojas.ver'])) return R('bloqueado', { titulo: 'Sem permissão', linhas: ['Seu perfil não abre a Gestão de Lojas, então o assistente não faz o diagnóstico de cadastros.'] });
      if (!h.pronto('lojas')) return R('aguarde', { titulo: 'Carregando', linhas: ['As lojas ainda estão carregando. Tente de novo em instantes.'] });
      const tipos = TIPO_RX.filter(([, rx]) => rx.test(q)).map(([id]) => id);
      const grande = (/\b(sem|falta|faltando|incomplet)/.test(q) && tipos.length) ? tipos : [];
      const d = diagnostico(h, { tipos: grande, texto: q });
      const r = R('diagnostico', { titulo: 'Cadastros incompletos', diag: d });
      const n = d.incompletas.length;
      const nome = grande.length ? grande.map(id => TIPOS_PEND.find(t => t.id === id).curto.toLowerCase()).join(', ') : '';
      r.linhas.push(n ? `${plural(n, 'loja ativa tem', 'lojas ativas têm')} cadastro incompleto${nome ? ` (${nome})` : ''}, de ${d.totalAtivas} lojas ativas verificadas.` : `Nenhuma pendência de cadastro nas ${d.totalAtivas} lojas ativas${nome ? ` (${nome})` : ''}.`);
      if (n) {
        const resumo = TIPOS_PEND.filter(t => d.porTipo[t.id]).map(t => `${t.curto}: ${d.porTipo[t.id]}`);
        if (resumo.length) r.linhas.push('Por tipo — ' + resumo.join(' · '));
        r.blocos.push({ titulo: 'Lojas com pendência', itens: d.incompletas.map(({ loja, pend }) => ({ texto: rotLoja(loja), lojaId: loja.id, pend, acoes: [{ rotulo: 'Abrir ficha', destino: { tipo: 'ficha', lojaId: loja.id }, primaria: true }] })) });
      }
      if (d.naoVerificado.length) r.avisos.push('Não verificado: ' + d.naoVerificado.map(x => `${x.nome} (${x.motivo})`).join('; ') + '. Esses itens não entram na lista — o assistente só aponta o que consegue conferir.');
      r.avisos.push('A lista mostra o que está em branco no cadastro; algumas lojas (por exemplo, em shopping) podem não ter conta própria de água ou de energia.');
      return r;
    }

    function respPendencia(tipo) {
      const p = h.pendencias(tipo);
      const nomes = { contratos: 'Contratos de locação', seguros: 'Seguros', faltas: 'Faltas de caixa', viagens: 'Prestações de viagem', ieo: 'IEO · Ranking', backup: 'Backup e Drive' };
      const r = R('pendencia', { titulo: nomes[tipo] || 'Pendências', tipoPend: tipo });
      if (!p || p.ok === false) { r.linhas.push(p && p.motivo ? p.motivo : 'Não consegui consultar esse item agora.'); r.tipo = p && p.bloqueado ? 'bloqueado' : 'aguarde'; return r; }
      (p.linhas || []).forEach(x => r.linhas.push(x));
      if (p.itens && p.itens.length) r.blocos.push({ titulo: p.tituloItens || 'Detalhes', itens: p.itens.slice(0, 12).map(i => ({ texto: i.texto, tom: i.tom, acoes: i.destino ? [{ rotulo: i.rotuloAcao || 'Abrir', destino: i.destino }] : [] })), resto: Math.max(0, p.itens.length - 12) });
      if (p.destino) r.acoes.push({ rotulo: 'Abrir agora', destino: p.destino, primaria: true });
      (p.avisos || []).forEach(a => r.avisos.push(a));
      return r;
    }

    function respResumo() {
      const r = R('resumo', { titulo: 'Resumo de pendências' });
      const lista = [['contratos', 'contratos'], ['seguros', 'contratos'], ['faltas', 'retaguarda'], ['viagens', 'viagens'], ['ieo', 'retaguarda'], ['backup', 'backup']];
      const itens = [];
      lista.forEach(([tp, mod]) => {
        if (!h.moduloLiberado(mod)) return;
        let p; try { p = h.pendencias(tp); } catch { p = null; }
        if (!p || p.ok === false) { itens.push({ texto: `${tp[0].toUpperCase() + tp.slice(1)}: ${(p && p.motivo) || 'sem dados carregados'}`, tom: 'neutral', acoes: [] }); return; }
        itens.push({ texto: p.resumo || (p.linhas || [])[0] || tp, tom: p.tom || 'neutral', acoes: p.destino ? [{ rotulo: 'Abrir', destino: p.destino }] : [] });
      });
      if (podeAlgum(h, ['lojas.ver']) && h.pronto('lojas')) { const d = diagnostico(h, {}); itens.unshift({ texto: `${plural(d.incompletas.length, 'loja com cadastro incompleto', 'lojas com cadastro incompleto')} (de ${d.totalAtivas} ativas)`, tom: d.incompletas.length ? 'warn' : 'ok', acoes: [] , pergunta: 'Quais lojas estão faltando cadastro?' }); }
      r.linhas.push(itens.length ? 'O que está pendente agora, com o que o painel já carregou:' : 'Seu perfil não tem módulos com pendências para consultar.');
      r.blocos.push({ titulo: 'Pendências', itens });
      return r;
    }

    function respNavegacao(q, lojas, quiser) {
      const lib = catalogoLiberado(h), todos = CAT.map(t => ({ t, p: pontuar(q, t) })).filter(x => x.p > 0).sort((a, b) => b.p - a.p);
      const permitidos = todos.filter(x => lib.includes(x.t));
      if (!permitidos.length && todos.length) {
        const bloq = todos[0].t, s = bloq.sensivel ? SENSIVEIS[bloq.sensivel] : null;
        return R('bloqueado', { titulo: 'Sem acesso a essa tela', linhas: [`Seu perfil não abre "${bloq.caminho.filter(x => x !== '{loja}').join(' › ')}"${s ? ` (${s.rotulo})` : ''}.`, 'Se precisar dela, peça a liberação ao Master (Gestão de Acessos › Permissões).'] });
      }
      if (!permitidos.length) return null;
      const melhor = permitidos[0], loja = lojas[0] || null;
      const r = R('navegacao', { titulo: `Onde ver: ${melhor.t.caminho.filter(x => x !== '{loja}').slice(-1)[0]}${loja && melhor.t.porLoja ? ' · ' + rotLoja(loja) : ''}` });
      r.linhas.push('Caminho: ' + caminhoTexto(melhor.t, melhor.t.porLoja ? loja : null));
      r.acoes.push({ rotulo: 'Abrir agora', destino: destinoDaTela(melhor.t, melhor.t.porLoja ? loja : null), primaria: true });
      if (lojas.length > 1 && melhor.t.porLoja) lojas.slice(0, 5).forEach(l => r.acoes.push({ rotulo: `Abrir ${rotLoja(l)}`, destino: destinoDaTela(melhor.t, l) }));
      if (loja && !melhor.t.porLoja) { const lista = CAT.find(x => x.id === 'lojas-lista'); if (lista && telaOk(h, lista)) r.acoes.push({ rotulo: `${rotLoja(loja)} na Gestão de Lojas`, destino: destinoDaTela(lista, loja), dica: 'Esta tela não filtra por loja; a lista de lojas já abre com a loja pedida.' }); }
      permitidos.slice(1, 3).filter(x => x.p >= melhor.p / 2 && x.t.id !== melhor.t.id).forEach(x => { r.acoes.push({ rotulo: rotuloTela(x.t), destino: destinoDaTela(x.t, x.t.porLoja ? loja : null), dica: caminhoTexto(x.t, x.t.porLoja ? loja : null) }); });
      if (melhor.t.porLoja && !loja) r.avisos.push('Diga o código ou o nome da loja (por exemplo, "loja 014" ou "Tacaruna") e eu abro direto, já filtrando.');
      if (loja && melhor.t.porLoja) r.avisos.push('Ao abrir, o painel já aplica a loja pedida.');
      return r;
    }

    function respLoja(lojas) {
      const l = lojas[0], r = R('loja', { titulo: rotLoja(l) });
      const d = diagnostico(h, { filtroLojas: [l.id] }), item = d.incompletas[0];
      r.linhas.push(item ? `${plural(item.pend.length, 'pendência de cadastro', 'pendências de cadastro')} nesta loja.` : 'Nenhuma pendência de cadastro encontrada nesta loja (nos itens que seu perfil consegue conferir).');
      if (item) r.blocos.push({ titulo: 'Pendências', itens: [{ texto: rotLoja(l), lojaId: l.id, pend: item.pend, acoes: [{ rotulo: 'Abrir ficha', destino: { tipo: 'ficha', lojaId: l.id }, primaria: true }] }] });
      else r.acoes.push({ rotulo: 'Abrir ficha', destino: { tipo: 'ficha', lojaId: l.id }, primaria: true });
      [['lojas-seguros', 'Seguros'], ['lojas-despesas', 'Despesas fixas'], ['lojas-adq', 'Adquirentes e TI'], ['contratos-lista', 'Contrato']].forEach(([id, rot]) => { const t = CAT.find(x => x.id === id); if (t && telaOk(h, t)) r.acoes.push({ rotulo: rot, destino: destinoDaTela(t, l) }); });
      if (lojas.length > 1) r.avisos.push(`Encontrei ${lojas.length} lojas com esse nome: ${lojas.map(rotLoja).join(' · ')}. Use o código para escolher.`);
      return r;
    }

    function responder(pergunta) {
      const bruta = String(pergunta == null ? '' : pergunta).trim().slice(0, 300), q = sem(bruta);
      if (!q) return R('ajuda', { titulo: 'Como posso ajudar?', linhas: ['Pergunte, por exemplo, quais lojas estão faltando cadastro ou onde ver o seguro de uma loja.'] });
      const lojas = podeAlgum(h, ['lojas.ver']) && h.pronto('lojas') ? acharLojas(bruta, (h.lojas() || [])) : [];
      const nav = /\b(onde|aonde|como (eu )?(vejo|acesso|abro|chego|encontro|consulto)|caminho|qual (e )?(o )?(menu|tela|aba)|abrir|abra|ir para|va para|leve|me leve|mostrar|mostre|acessar|encontrar|ver|vejo)\b/.test(q);

      /* 0) v15.18 · guia passo a passo ("Como faço para…"): ensina o caminho sem mostrar dado, por isso vem antes da trava de dado restrito (a permissão da tela é conferida dentro dele) */
      if (EXE && EXE.ativo()) { let g = null; try { g = EXE.guia(q); } catch { g = null; } if (g) return g; }

      /* 1) dado restrito: pedido de valor → bloqueio/aviso; pedido de caminho → catálogo (que já respeita a permissão) */
      for (const [chave, s] of Object.entries(SENSIVEIS)) if (s.rx.test(q) && (PEDE_DADO.test(q) || !nav) && !(chave === 'cpf' && nav && !PEDE_DADO.test(q))) return bloqueio(chave, true);

      /* 1b) v15.18 · Executor: tabelas/relatórios, ações assistidas, cobranças e guias. Só age em pedidos explícitos (lista/relatório/exporte/cruze, 2+ filtros, "cobrar", "como faço…"); o resto segue o caminho da v15.17. */
      if (EXE && EXE.ativo()) { let x = null; try { x = EXE.tentar(bruta, q); } catch (e) { x = R('erro', { titulo: 'Não consegui executar', linhas: ['Algo deu errado ao montar essa resposta. Tente reformular o pedido.'] }); try { console.warn('[assistente][exec]', e); } catch { /* sem console */ } } if (x) return x; }

      /* 2) diagnóstico de cadastro */
      if ((/\bcadastr/.test(q) && /(falt|incomplet|pendent|irregular|faltando|completar)/.test(q)) || /\blojas?\b.*\b(sem|faltando|falta)\b.*\b(cnpj|gerente|supervisor|regional|contrato|apolice|seguro|adquirente|tef|energia|agua|conta)\b/.test(q)
        || /\b(quais|que)\b.*\blojas?\b.*\b(sem|faltam|faltando|incomplet|pendent)/.test(q) || /\blojas?\b (incompletas?|com pendencias?)\b/.test(q)) return respDiagnostico(q);

      /* 3) consultas rápidas de pendências ("onde vejo as faltas de caixa" é navegação; "faltas de caixa em análise" é consulta) */
      const consulta = !nav || /\b(analise|pendente|pendentes|vencer|vencendo|vence|vencid\w*|expirad\w*|zona|atras\w*|excedid\w*|prazo|alertas?|em aberto|abertas?|status|situacao)\b/.test(q);
      if (consulta) {
      if (/\bieo\b/.test(q) && /(zona vermelha|vermelha|critic|ranking|pior)/.test(q) || (/zona vermelha/.test(q) && /\bieo\b/.test(q))) return respPendencia('ieo');
      if (/\b(contrato|contratos|locacao|renovatoria|radar)\b/.test(q) && /\b(zona|amarela|vermelha|vencer|vencendo|vence|vencido|vencidos|alerta|atencao|pendente|pendencia|renovar|renovacao)\b/.test(q)) return respPendencia('contratos');
      if (/\b(seguro|seguros|apolice|apolices)\b/.test(q) && /\b(vencer|vencendo|vence|vencida|vencidas|vencido|expirada|expiradas|expirou|alerta|alertas)\b|a vencer/.test(q)) return respPendencia('seguros');
      if (/\bfaltas?\b/.test(q) && /(analise|pendente|pendentes|aberta|abertas|em aberto)/.test(q)) return respPendencia('faltas');
      if (/\b(viagem|viagens|prestacao|prestacoes)\b/.test(q) && /(venc|atras|excedid|prazo|pendente)/.test(q)) return respPendencia('viagens');
      if (/\b(backup|backups|drive|google drive|ponto de restauracao|copia de seguranca)\b/.test(q) && /(status|situacao|ultimo|feito|ok|funcionando|esta|estao|como|quando)/.test(q) && !/^(onde|como (eu )?(acesso|abro))/.test(q)) return respPendencia('backup');
      if (/\b(pendencias|pendencia|resumo|alertas|o que (esta|ta) (pendente|vencendo|pegando))\b/.test(q)) return respResumo();
      }

      /* 4) onde ver / abrir (com a loja citada, se houver) */
      const n = respNavegacao(q, lojas, nav);
      if (n && (nav || !lojas.length)) return n;
      /* 5) só a loja */
      if (lojas.length) return n && /seguro|apolice|contrato|agua|energia|adquirente|cnpj|falta/.test(q) ? n : respLoja(lojas);
      if (n) return n;
      if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai|opa)\b/.test(q) || /\b(ajuda|ajudar|o que voce faz|o que vc faz|que voce sabe|como funciona|comandos|exemplos?)\b/.test(q))
        return R('ajuda', { titulo: 'Posso ajudar com', linhas: ['Diagnóstico de cadastros das lojas (o que falta em cada filial, com atalho para a ficha).', 'Onde ver cada informação no painel, com o botão "Abrir agora" já filtrado pela loja ("loja 014", "Tacaruna", "Boa Vista").', 'Pendências do dia: contratos e seguros em alerta, faltas de caixa, prestações de viagem, IEO e backup.'] });
      return R(h.ia ? 'ia' : 'naoentendi', { titulo: 'Não entendi essa pergunta', linhas: ['Não encontrei isso nos comandos do painel. Tente uma das perguntas sugeridas ou cite a loja e o assunto (por exemplo, "onde vejo o seguro da loja 14?").'], pergunta: bruta });
    }

    /** O que (e só o que) pode ir para a IA opcional: a pergunta com dados pessoais mascarados, o perfil genérico, as telas que o usuário abre e contagens. Nenhum nome, CPF, salário, DFC ou PDI. */
    function contextoParaIA(pergunta) {
      const telas = catalogoLiberado(h).map(t => t.caminho.filter(x => x !== '{loja}').join(' › '));
      let resumo = null;
      try { if (podeAlgum(h, ['lojas.ver']) && h.pronto('lojas')) { const d = diagnostico(h, {}); resumo = { lojasAtivas: d.totalAtivas, lojasComCadastroIncompleto: d.incompletas.length, porTipo: d.porTipo }; } } catch { /* sem resumo */ }
      return { pergunta: mascarar(pergunta), telas, resumo, versao: VERSAO };
    }

    return { responder, exec: EXE, chips: chipsLista, sugerir, catalogoSugestoes, diagnostico: opc => diagnostico(h, opc), acharLojas: t => acharLojas(t, h.lojas() || []), contextoParaIA, catalogo: () => catalogoLiberado(h).map(t => ({ id: t.id, caminho: t.caminho.slice(), rota: t.rota, aba: t.aba || null })) };
  }

  const API = { VERSAO, criarMotor, diagnostico, acharLojas, mascarar, sem, CAT, SENSIVEIS, TIPOS_PEND, caminhoTexto, destinoDaTela, rotLoja };

  /* ===================================================================================================================
     v15.18 · EXECUTOR (v15.19: + cruzamentos gerenciais CTO × Faturamento, Risco Operacional e Adquirentes/POS) — o Assistente deixa de só explicar e passa a EXECUTAR, sempre no navegador e sempre com os dados que o painel já carregou.
     Quatro frentes, todas atrás de h.exec (o painel só entrega h.exec com o recurso gestao_v1518 ligado e a v15.17 ativa):
       A) consultas em linguagem natural → tabela interativa no chat (+ PDF A4 com cores de farol e CSV), inclusive cruzamentos (Lojas × Contratos × Seguros, Lojas × Faltas × IEO);
       B) ações assistidas: pré-preenche o formulário (falta de caixa, nova viagem, ficha da loja) depois de conferir a permissão de ESCRITA — quem grava é sempre o clique humano em "Salvar";
       C) cobranças e resumo executivo em texto pronto (WhatsApp via wa.me sem número · copiar texto);
       D) guia passo a passo "Como faço para…" com o botão "Levar até a tela e destacar".
     LGPD (E): cada entidade só é consultada se o perfil abre a tela correspondente; salário, PDI, DFC e CPF nunca entram em tabela, texto ou formulário preenchido pelo assistente.
     Nenhuma rede, nenhuma gravação: o motor é função pura sobre h.exec.dados(...) (linhas já normalizadas pelo painel, só leitura).
     Linhas normalizadas (h.exec.dados):
       contratos { lojaId, locador, venc:'AAAA-MM-DD', zona, dias, vencido, valor|null } · seguros { lojaIds[], seguradora, venc, zona, dias, txt } · faltas { lojaId, data, tipo, status, valor }
       ieo { lojaId, mes, pontos, pos, zona } · viagens { rota, ida, volta, status, atraso, valor|null } · colaboradores { id, nome, cargo, lojaId, status }
     =================================================================================================================== */
  const EX_UF = { AC: 'acre', AL: 'alagoas', AP: 'amapa', AM: 'amazonas', BA: 'bahia', CE: 'ceara', DF: 'distrito federal', ES: 'espirito santo', GO: 'goias', MA: 'maranhao', MT: 'mato grosso', MS: 'mato grosso do sul', MG: 'minas gerais', PB: 'paraiba', PR: 'parana', PE: 'pernambuco', PI: 'piaui', RJ: 'rio de janeiro', RN: 'rio grande do norte', RS: 'rio grande do sul', RO: 'rondonia', RR: 'roraima', SC: 'santa catarina', SP: 'sao paulo', SE: 'sergipe', TO: 'tocantins' };
  /* capitais e cidades do Nordeste mais comuns: só para sugerir a UF no pré-preenchimento de viagem (a cidade/UF vem primeiro das lojas cadastradas) */
  const EX_CIDADE_UF = { 'recife': 'PE', 'olinda': 'PE', 'caruaru': 'PE', 'petrolina': 'PE', 'jaboatao dos guararapes': 'PE', 'salvador': 'BA', 'feira de santana': 'BA', 'vitoria da conquista': 'BA', 'fortaleza': 'CE', 'juazeiro do norte': 'CE', 'natal': 'RN', 'mossoro': 'RN', 'joao pessoa': 'PB', 'campina grande': 'PB', 'maceio': 'AL', 'arapiraca': 'AL', 'aracaju': 'SE', 'sao luis': 'MA', 'imperatriz': 'MA', 'teresina': 'PI', 'parnaiba': 'PI', 'belem': 'PA', 'brasilia': 'DF', 'sao paulo': 'SP', 'rio de janeiro': 'RJ', 'belo horizonte': 'MG', 'curitiba': 'PR', 'porto alegre': 'RS', 'goiania': 'GO', 'manaus': 'AM' };
  const EX_MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const EX_TOM = { vermelha: 'bad', amarela: 'warn', verde: 'ok' };
  const EX_ZONA_CT = { vermelha: 'Zona Vermelha', amarela: 'Zona Amarela', verde: 'Zona Verde' };
  const EX_ZONA_SG = { vermelha: 'Expirada', amarela: 'Vence em até 30 dias', verde: 'Vigente' };
  const EX_MAX_EXPORTA = 2000;
  const exBrl = n => 'R$ ' + (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const exData = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
  const exISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const exSomaDias = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  const exCmp = (a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric: true, sensitivity: 'base' });
  const exSet = () => new Set();

  /** "1.500,50" · "45" · "5 mil" · "2,5 mil" → número (ou null) */
  function exNum(txt) {
    let t = String(txt == null ? '' : txt).toLowerCase().replace(/r\$/g, '').trim(), mult = 1;
    if (/(?:\s|^)(mil|k)$/.test(t)) { mult = 1000; t = t.replace(/\s*(mil|k)$/, ''); }
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d+,\d+$/.test(t)) t = t.replace(',', '.');
    else if (!/^\d+(\.\d+)?$/.test(t)) return null;
    const n = Number(t) * mult; return Number.isFinite(n) ? n : null;
  }
  /** Faixas na frase: dinheiro (acima de / abaixo de / entre … e … / a partir de / no máximo), pontos do IEO e quantidades. Números de prazo (dias, meses, anos) não são valor. */
  function exFaixas(raw) {
    const t = String(raw || '').toLowerCase().replace(/\s+/g, ' ');
    const N = '(?:r\\$\\s*)?(\\d[\\d.]*(?:,\\d+)?(?:\\s*(?:mil|k)\\b)?)(?:\\s*(reais|pontos?|pts|dias?|mes(?:es)?|anos?|faltas?|lojas?|contratos?|%|colaboradores?))?';
    const out = { valor: null, pontos: null, qtd: null };
    const classe = u => !u ? 'valor' : /^reais$/.test(u) ? 'valor' : /^pont|^pts/.test(u) ? 'pontos' : /^falta|^loja|^contrato|^colab/.test(u) ? 'qtd' : null;
    const poe = (cls, k, v) => { if (!cls || v == null) return; (out[cls] = out[cls] || {})[k] = v; };
    const reEnt = new RegExp('entre\\s+' + N + '\\s+e\\s+' + N, 'g');
    let m; while ((m = reEnt.exec(t))) { const a = exNum(m[1]), b = exNum(m[3]), c = classe(m[4] || m[2]); if (a != null && b != null) { poe(c, 'gte', Math.min(a, b)); poe(c, 'lte', Math.max(a, b)); } }
    const reOps = [['gt', '(?:acima de|maior(?:es)? que|mais de|superior(?:es)? a|>)'], ['gte', '(?:a partir de|pelo menos|no minimo|no mínimo|minimo de|mínimo de|>=|igual ou superior a)'], ['lt', '(?:abaixo de|menor(?:es)? que|menos de|inferior(?:es)? a|<)'], ['lte', '(?:no maximo|no máximo|maximo de|máximo de|<=|igual ou inferior a)'], ['lteAte', '(?:ate|até)']];
    for (const [op0, rx] of reOps) {
      const op = op0 === 'lteAte' ? 'lte' : op0, re = new RegExp('(?:^|[^a-zà-ú])' + rx + '\\s*' + N, 'g');
      while ((m = re.exec(t))) {
        const n = exNum(m[1]), u = m[2] || '', cls = classe(u);
        if (n == null) continue;
        if (op0 === 'lteAte' && !u && !/r\$/.test(m[0])) continue; /* "até 60" sem unidade nem R$ não é valor */
        poe(cls, op, n);
      }
    }
    return out;
  }
  const exFaixaOk = (v, f) => !f || ((f.gt == null || v > f.gt) && (f.gte == null || v >= f.gte) && (f.lt == null || v < f.lt) && (f.lte == null || v <= f.lte));
  function exFaixaTxt(f, fmt) {
    if (!f) return '';
    const p = []; if (f.gt != null) p.push('acima de ' + fmt(f.gt)); if (f.gte != null) p.push('a partir de ' + fmt(f.gte)); if (f.lt != null) p.push('abaixo de ' + fmt(f.lt)); if (f.lte != null) p.push('até ' + fmt(f.lte));
    return p.join(' e ');
  }

  /* ---------------------------------------------------------------- entidades ---------------------------------------------------------------- */
  const EX_ENT = {
    lojas: { rot: 'Lojas', pal: ['loja', 'lojas', 'filial', 'filiais'] },
    contratos: { rot: 'Contratos de locação', pal: ['contrato', 'contratos', 'locacao', 'locacoes', 'aluguel', 'alugueis', 'locador', 'locadores'] },
    seguros: { rot: 'Seguros', pal: ['seguro', 'seguros', 'apolice', 'apolices', 'seguradora', 'seguradoras'] },
    faltas: { rot: 'Faltas de caixa', pal: ['falta', 'faltas', 'sobra', 'sobras', 'quebra', 'quebras'] },
    ieo: { rot: 'IEO · Ranking', pal: ['ieo'] },
    viagens: { rot: 'Viagens', pal: ['viagem', 'viagens', 'adiantamento', 'adiantamentos', 'prestacao', 'prestacoes'] },
    colaboradores: { rot: 'Colaboradores', pal: ['colaborador', 'colaboradores', 'funcionario', 'funcionarios', 'gerente', 'gerentes', 'subgerente', 'subgerentes', 'equipe', 'pessoal', 'vendedor', 'vendedores'] },
  };
  const EX_ORDEM = ['lojas', 'contratos', 'seguros', 'faltas', 'ieo', 'viagens', 'colaboradores'];
  const EX_DE_LOJA = new Set(['contratos', 'seguros', 'faltas', 'ieo']); // têm coluna por loja nos cruzamentos

  /** Posições (índice do token) de cada entidade citada, na ordem em que aparecem. */
  function exEntidades(toks) {
    const achou = [];
    toks.forEach((t, i) => { for (const [k, e] of Object.entries(EX_ENT)) if (e.pal.includes(t)) achou.push({ ent: k, i, t }); });
    return achou;
  }

  function criarExecutor(h, R, bloqueio) {
    const EXH = () => h.exec;
    const ativo = () => { try { return !!(h.exec && h.exec.ativo && h.exec.ativo()); } catch { return false; } };
    const hoje = () => { const d = h.hoje ? new Date(h.hoje()) : new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
    const lojasTodas = () => { try { return (h.lojas() || []).filter(Boolean); } catch { return []; } };
    const porId = () => new Map(lojasTodas().map(l => [l.id, l]));
    const codLoja = l => (l && l.codigo != null && l.codigo !== '' ? String(l.codigo) : '');
    const rLoja = l => l ? rotLoja(l) : '—';
    const acessoEnt = k => { try { return EXH().acesso(k); } catch { return 'não consegui conferir a permissão'; } };

    /* ---------------------------------------------------------------- 1) o que a pessoa pediu ---------------------------------------------------------------- */
    /** UFs citadas: nome por extenso (só as que existem nas lojas), "UF PE", "estado de PE" ou sigla em maiúsculas ("lojas de PE"). */
    function achaUF(bruta, q, ufsDados) {
      const out = exSet(); let resto = ' ' + q + ' ';
      /* UF pedida que não existe nas lojas continua sendo filtro (a tabela sai vazia): nunca devolver "todas as lojas" para quem pediu outro estado. "Pará" sozinho é ambíguo (preposição "para"): só com "estado/UF". */
      Object.entries(EX_UF).sort((a, b) => b[1].length - a[1].length).forEach(([sg, nome]) => { const rx = ' ' + nome + ' '; if (resto.includes(rx) && (sg !== 'PA' || ufsDados.has(sg))) { out.add(sg); resto = resto.split(rx).join(' '); } });
      if (/\b(?:estado|uf)\s+(?:do |de |da )?para\b/.test(q) && ufsDados.has('PA')) out.add('PA');
      for (const m of String(bruta).matchAll(/\b(?:uf|estado)\s+(?:de |do |da )?([A-Za-z]{2})\b/gi)) { const c = m[1].toUpperCase(); if (EX_UF[c]) out.add(c); }
      for (const m of String(bruta).matchAll(/\b(?:de|do|da|em|no|na|nas|nos)\s+([A-Z]{2})\b(?!\s+[Ss]ports?\b)/g)) if (EX_UF[m[1]]) out.add(m[1]);
      for (const m of String(bruta).matchAll(/\b([A-Z]{2})\b(?!\s+[Ss]ports?\b)/g)) if (EX_UF[m[1]] && ufsDados.has(m[1])) out.add(m[1]);
      return out;
    }
    const TIPOS_LOJA = [['RUA', /\b(rua|de rua|lojas? de rua)\b/], ['SHOPPING', /\b(shopping|shoppings)\b/], ['HIPERMERCADO', /\b(hipermercado|hipermercados|hiper)\b/]];
    function achaBandeira(q) {
      const out = exSet();
      if (/\b(es sports|esposende sports|sports?)\b/.test(q)) out.add('ESPOSENDE SPORTS');
      const semSports = q.replace(/\besposende sports\b/g, ' ');
      if (/\bbandeira\s+esposende\b/.test(semSports) || /\bbandeira esposende$/.test(semSports)) out.add('ESPOSENDE');
      return out;
    }
    function achaSupervisores(q, lojas) {
      const sups = [...new Set(lojas.map(l => String(l.supervisor || '').trim()).filter(Boolean))], out = exSet(), qj = ' ' + q + ' ';
      const norm = sups.map(s => ({ s, n: sem(s) }));
      norm.forEach(({ s, n }) => { if (n.length >= 3 && qj.includes(' ' + n + ' ')) out.add(s); });
      if (!out.size) {
        const cue = /\b(supervisor|supervisora|regional|sup|do|da|de)\s+(?=([a-z]{4,})\b)/g; let m;
        while ((m = cue.exec(q))) { const prim = m[2], cand = norm.filter(({ n }) => n.split(' ')[0] === prim); if (cand.length === 1) out.add(cand[0].s); }
      }
      return out;
    }
    function achaCidades(q, lojas) {
      const out = exSet(), qj = ' ' + q + ' ';
      [...new Set(lojas.map(l => String(l.cidade || '').trim()).filter(Boolean))].forEach(c => { const n = sem(c); if (n.length >= 4 && qj.includes(' ' + n + ' ') && !/^(shopping|centro|loja|lojas)$/.test(n)) out.add(c); });
      return out;
    }
    /** Códigos de loja citados ("loja 099") que NÃO existem nos dados — para dizer "não encontrei" em vez de cair numa resposta genérica. */
    function codigosAusentes(q, lojas) {
      const cods = new Set(lojas.map(l => cod(l.codigo))), out = [];
      for (const m of q.matchAll(/\b(?:loja|lojas|filial|filiais|lj)\s*((?:n|no|num|numero)\s*)?((?:0*\d{1,3})(?:\s*(?:,|e|ou)\s*0*\d{1,3})*)\b/g)) m[2].split(/\s*(?:,|e|ou)\s*/).forEach(n => { if (!cods.has(cod(n))) out.push(n); });
      return out;
    }
    function achaCodigos(q, lojas) {
      const cods = new Map(lojas.map(l => [cod(l.codigo), l.id])), ids = exSet();
      for (const m of q.matchAll(/\b(?:loja|lojas|filial|filiais|lj)\s*((?:n|no|num|numero)\s*)?((?:0*\d{1,3})(?:\s*(?:,|e|ou)\s*0*\d{1,3})*)\b/g)) m[2].split(/\s*(?:,|e|ou)\s*/).forEach(n => { const id = cods.get(cod(n)); if (id) ids.add(id); });
      return ids;
    }
    /** Período de datas pedido ("este mês", "mês passado", "últimos 3 meses", "outubro de 2026", "este ano") → { de, ate, mes, rot } */
    function achaPeriodo(q, deVenc) {
      const d0 = hoje(), Y = d0.getFullYear(), M = d0.getMonth();
      const fim = (y, m) => new Date(y, m + 1, 0), mk = (a, b, rot, mes) => ({ de: exISO(a), ate: exISO(b), rot, mes: mes || exISO(a).slice(0, 7) });
      let m;
      if ((m = /\bultimos?\s+(\d{1,3})\s+(dias?|meses|mes)\b/.exec(q)) && !deVenc) { const n = Number(m[1]); return /^dia/.test(m[2]) ? mk(exSomaDias(d0, -n), d0, `últimos ${n} dias`) : mk(new Date(Y, M - n + 1, 1), fim(Y, M), `últimos ${n} meses`); }
      if (/\b(este mes|neste mes|mes atual|no mes|do mes)\b/.test(q)) return mk(new Date(Y, M, 1), fim(Y, M), 'mês atual');
      if (/\b(mes passado|mes anterior)\b/.test(q)) return mk(new Date(Y, M - 1, 1), fim(Y, M - 1), 'mês passado');
      if (/\b(ano passado|ano anterior)\b/.test(q)) return mk(new Date(Y - 1, 0, 1), new Date(Y - 1, 11, 31), String(Y - 1), `${Y - 1}-01`);
      if (/\b(este ano|neste ano|no ano|ano atual|este exercicio)\b/.test(q)) return mk(new Date(Y, 0, 1), new Date(Y, 11, 31), `ano ${Y}`, `${Y}-${String(M + 1).padStart(2, '0')}`);
      if (/\bhoje\b/.test(q) && !deVenc) return mk(d0, d0, 'hoje');
      if (/\besta semana\b/.test(q)) { const ini = exSomaDias(d0, -((d0.getDay() + 6) % 7)); return mk(ini, exSomaDias(ini, 6), 'esta semana'); }
      for (let i = 0; i < 12; i++) {
        const rx = new RegExp('\\b' + EX_MESES[i] + '(?:\\s+(?:de\\s+)?(20\\d{2}))?\\b');
        if ((m = rx.exec(q))) { const y = m[1] ? Number(m[1]) : deVenc ? (i >= M ? Y : Y + 1) : (i <= M ? Y : Y - 1); return mk(new Date(y, i, 1), fim(y, i), `${EX_MESES[i]}/${y}`); }
      }
      if ((m = /\b(?:em|de|no ano de|ano de)\s+(20\d{2})\b/.exec(q))) return mk(new Date(Number(m[1]), 0, 1), new Date(Number(m[1]), 11, 31), m[1], `${m[1]}-12`);
      return null;
    }

    /** Interpreta a frase inteira. Devolve null quando não parece pedido de tabela/consulta (aí o motor segue o caminho antigo, sem mudar nenhuma resposta da v15.17). */
    function interpretar(bruta, q) {
      const toks = q.split(' ').filter(Boolean), ents = exEntidades(toks);
      if (!ents.length) return null;
      const lojas = lojasTodas(), ufsDados = new Set(lojas.map(l => String(l.uf || '').toUpperCase()).filter(Boolean));
      const plano = { bruta, q, ents: [], mencoes: ents, loja: { uf: achaUF(bruta, q, ufsDados), tipo: exSet(), bandeira: achaBandeira(q), sup: achaSupervisores(q, lojas), cidade: achaCidades(q, lojas), ids: achaCodigos(q, lojas), status: statusLoja(q) }, cond: {}, faixas: exFaixas(bruta), dims: 0, saida: false, cruzar: false };
      TIPOS_LOJA.forEach(([t, rx]) => { if (rx.test(q)) plano.loja.tipo.add(t); });
      ents.forEach(e => { if (!plano.ents.includes(e.ent)) plano.ents.push(e.ent); });
      plano.neg = {};
      ents.forEach(e => { const a = toks[e.i - 1], b = toks[e.i - 2]; if (a === 'sem' || b === 'sem' || a === 'nenhum' || a === 'nenhuma' || (a === 'nao' && /^(tem|possui|tiver|tenha)$/.test(toks[e.i - 2] || '')) || (b === 'nao' && /^(tem|possui)$/.test(a || ''))) plano.neg[e.ent] = true; });
      const posDe = k => { const x = ents.find(e => e.ent === k); return x ? x.i : -1; };
      const maisPerto = (idx, ok = () => true) => { let best = null, bd = 1e9; ents.forEach(e => { if (!ok(e.ent)) return; const d = Math.abs(e.i - idx) + (e.i > idx ? 0.5 : 0); if (d < bd) { bd = d; best = e.ent; } }); return best; };
      const tem = k => plano.ents.includes(k);
      /* zona (vermelha/amarela/verde): vai para a entidade mais próxima que tenha zona */
      const ZONAS_ENT = k => k === 'contratos' || k === 'seguros' || k === 'ieo';
      for (let i = 0; i < toks.length; i++) {
        const t = toks[i], z = /^vermelh[ao]s?$/.test(t) ? 'vermelha' : /^amarel[ao]s?$/.test(t) ? 'amarela' : /^verdes?$/.test(t) ? 'verde' : null;
        if (!z) continue;
        const alvo = maisPerto(i, ZONAS_ENT) || ['contratos', 'seguros', 'ieo'].find(tem); if (!alvo) continue;
        ((plano.cond[alvo] = plano.cond[alvo] || {}).zonas = (plano.cond[alvo].zonas || exSet())).add(z);
      }
      if (/\b(expirad[oa]s?|vencid[oa]s?|ja venceu|ja vencida|vencidos)\b/.test(q)) {
        const alvo = ['seguros', 'contratos'].filter(tem), k = alvo.length === 1 ? alvo[0] : (maisPerto(toks.findIndex(t => /^(expirad|vencid|venceu)/.test(t)), x => x === 'seguros' || x === 'contratos') || null);
        if (k) (plano.cond[k] = plano.cond[k] || {}).vencido = true;
      }
      let mh;
      if ((mh = /\b(?:vence|vencem|vencendo|a vencer|vencimento|vencerem)\s*(?:em|ate|nos proximos|dentro de|em ate|nos)?\s*(\d{1,3})\s*(dias?|meses|mes|anos?)\b/.exec(q)) || (mh = /\b(?:proximos|proximas|nos proximos)\s+(\d{1,3})\s*(dias?|meses|mes|anos?)\b/.exec(q))) {
        const n = Number(mh[1]), dias = /^dia/.test(mh[2]) ? n : /^an/.test(mh[2]) ? n * 365 : n * 30, k = ['seguros', 'contratos'].find(tem);
        if (k) (plano.cond[k] = plano.cond[k] || {}).ateDias = dias;
      } else if (/\ba vencer\b|\bvencendo\b/.test(q)) { const k = ['seguros', 'contratos'].find(tem); if (k) (plano.cond[k] = plano.cond[k] || {}).aVencer = true; }
      const deVenc = /\bvenc/.test(q) && (tem('contratos') || tem('seguros'));
      const per = achaPeriodo(q, deVenc);
      if (per) { const k = deVenc ? (['seguros', 'contratos'].find(tem)) : (['faltas', 'viagens', 'ieo'].find(tem)); if (k) (plano.cond[k] = plano.cond[k] || {}).periodo = per; }
      /* faltas: tipo e situação */
      if (tem('faltas')) {
        const c = plano.cond.faltas = plano.cond.faltas || {};
        if (/\bsobras?\b/.test(q) && !/\b(faltas?|quebras?)\s+(e|ou)\s+sobras?\b|\bsobras?\s+(e|ou)\s+(faltas?|quebras?)\b/.test(q)) c.tipo = 'Sobra'; else if (/\bfaltas?\b/.test(q) && !/\bsobras?\b/.test(q)) { c.tipo = 'Falta'; c.tipoPadrao = true; }
        const st = []; if (/\bem analise\b/.test(q)) st.push('em analise'); if (/\bdescontad[ao]s?\b/.test(q)) st.push('descontad'); if (/\bjustificad[ao]s?\b/.test(q)) st.push('justificad'); if (/\bcancelad[ao]s?\b/.test(q)) st.push('cancelad'); if (/\bpag[oa]s?\b|\bquitad[ao]s?\b/.test(q)) st.push('quitad', 'pag');
        if (st.length) c.status = st;
      }
      if (tem('viagens')) {
        const c = plano.cond.viagens = plano.cond.viagens || {};
        if (/\b(atrasad[ao]s?|vencid[ao]s?|excedid[ao]s?|em atraso|prazo vencido|prestacao vencida|prestacoes vencidas)\b/.test(q)) c.atrasada = true;
        const st = []; if (/\baguardando aprovacao\b/.test(q)) st.push('aguardando aprovacao'); if (/\baguardando prestacao\b/.test(q)) st.push('aguardando prestacao'); if (/\baguardando pagamento\b/.test(q)) st.push('aguardando pagamento'); if (/\bencerrad[ao]s?\b/.test(q)) st.push('encerrad'); if (/\brecusad[ao]s?\b/.test(q)) st.push('recusad');
        if (st.length) c.status = st;
      }
      if (tem('colaboradores')) {
        const c = plano.cond.colaboradores = plano.cond.colaboradores || {};
        if (/\bgerentes?\b/.test(q) && !/\bsubgerentes?\b/.test(q)) c.cargo = 'gerente'; else if (/\bsubgerentes?\b/.test(q)) c.cargo = 'subgerente'; else if (/\bvendedor(es)?\b/.test(q)) c.cargo = 'vendedor';
        if (/\bdesligad[oa]s?\b/.test(q)) c.status = 'Desligado'; else if (/\bativ[oa]s?\b/.test(q)) c.status = 'Ativo'; else if (/\bafastad[oa]s?\b/.test(q)) c.status = 'Afastado'; else if (/\bferias\b/.test(q)) c.status = 'Férias';
      }
      /* valor e pontos: dizem respeito à primeira entidade com dinheiro citada (faltas › contratos › viagens); pontos, ao IEO */
      plano.valorEnt = ['faltas', 'contratos', 'viagens'].map(k => ({ k, i: posDe(k) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i).map(x => x.k)[0] || null;
      if (plano.faixas.valor && !plano.valorEnt) plano.faixas.valor = null;
      if (plano.faixas.pontos && !tem('ieo')) plano.faixas.pontos = null;
      /* gatilho: pedido explícito de lista/relatório/exportação/cruzamento… ou pelo menos duas dimensões de filtro (uma só continua nos atalhos da v15.17) */
      plano.saida = /\b(liste|listar|lista|listagem|tabela|relatorio|planilha|pdf|csv|exporte|exportar|exportacao|gere|gerar|baixar|baixe|cruze|cruzar|cruzamento|filtre|filtrar|extrato de|ranking completo)\b/.test(q);
      plano.cruzar = /\b(cruze|cruzar|cruzamento|cruzados?)\b/.test(q) || (plano.ents.length >= 2 && (/×/.test(bruta) || /\s[xX]\s/.test(bruta)));
      plano.pdf = /\bpdf\b|\ba4\b/.test(q); plano.csv = /\b(csv|planilha|excel)\b/.test(q);
      const loj = plano.loja; let dims = [loj.uf.size, loj.tipo.size, loj.bandeira.size, loj.sup.size, loj.cidade.size, loj.ids.size, loj.status === 'inativas' ? 1 : 0].filter(Boolean).length;
      for (const c of Object.values(plano.cond)) { if (!c) continue; if (c.zonas && c.zonas.size) dims++; if (c.vencido || c.ateDias != null || c.aVencer) dims++; if (c.periodo) dims++; if (c.tipo && !c.tipoPadrao) dims++; if (c.status) dims++; if (c.atrasada) dims++; if (c.cargo) dims++; }
      plano.dims = dims + (plano.faixas.valor ? 1 : 0) + (plano.faixas.pontos ? 1 : 0) + (plano.faixas.qtd ? 1 : 0);
      plano.nav = /\b(onde|aonde|como (eu )?(vejo|acesso|abro|chego|encontro|consulto)|caminho|qual (e )?(o )?(menu|tela|aba)|abrir|abra|ir para|va para|leve|me leve|acessar)\b/.test(q);
      return plano;
    }
    const gatilho = p => !!p && !p.nav && (p.saida || (p.cruzar && p.ents.length >= 2) || p.dims >= 2) && p.ents.length > 0;

    /* ---------------------------------------------------------------- 2) dados cruzados por loja ---------------------------------------------------------------- */
    function gravidade(z) { return z === 'vermelha' ? 0 : z === 'amarela' ? 1 : z === 'verde' ? 2 : 3; }
    /** Linhas de cada entidade, já filtradas pelas condições próprias; o filtro por atributos da loja vem depois (comum a todas). */
    function dadosDe(k, plano) {
      let rows = []; try { rows = (EXH().dados(k, k === 'ieo' && plano.cond.ieo && plano.cond.ieo.periodo ? { mes: plano.cond.ieo.periodo.mes } : {}) || []); } catch { rows = []; }
      const c = plano.cond[k] || {}, d0 = hoje(), iso0 = exISO(d0);
      if (k === 'contratos' || k === 'seguros') {
        rows = rows.filter(r => {
          if (c.zonas && c.zonas.size && !c.zonas.has(r.zona)) return false;
          if (c.vencido && !(r.dias < 0 || r.vencido)) return false;
          if (c.ateDias != null && !(r.dias != null && r.dias >= 0 && r.dias <= c.ateDias)) return false;
          if (c.aVencer && !(r.zona !== 'verde' && !(r.dias < 0))) return false;
          if (c.periodo && !(r.venc && r.venc >= c.periodo.de && r.venc <= c.periodo.ate)) return false;
          return true;
        });
      } else if (k === 'faltas') {
        rows = rows.filter(r => (!c.tipo || r.tipo === c.tipo) && (!c.status || c.status.some(s => sem(r.status).includes(s))) && (!c.periodo || (r.data >= c.periodo.de && r.data <= c.periodo.ate)));
      } else if (k === 'ieo') {
        rows = rows.filter(r => (!c.zonas || !c.zonas.size || c.zonas.has(r.zona)) && exFaixaOk(Number(r.pontos) || 0, plano.faixas.pontos));
      } else if (k === 'viagens') {
        rows = rows.filter(r => (!c.atrasada || (r.atraso || 0) > 0) && (!c.status || c.status.some(s => sem(r.status).includes(s))) && (!c.periodo || (r.ida >= c.periodo.de && r.ida <= c.periodo.ate)));
      } else if (k === 'colaboradores') {
        rows = rows.filter(r => (!c.cargo || sem(r.cargo).includes(c.cargo)) && (!c.status || sem(r.status || 'Ativo') === sem(c.status)) && (c.status || sem(r.status || 'Ativo') !== 'desligado'));
      }
      return rows;
    }
    const statusLoja = q => /\b(ativas? e inativas?|inativas? e ativas?|incluindo (as )?inativas?|inclusive (as )?inativas?|com as inativas?|todas as lojas, ativas)\b/.test(q) ? 'todas' : /\b(inativas?|fechadas?|encerradas?|desativadas?)\b/.test(q) ? 'inativas' : '';
    function passaLoja(l, plano) {
      if (!l) return !(plano.loja.uf.size || plano.loja.tipo.size || plano.loja.bandeira.size || plano.loja.sup.size || plano.loja.cidade.size || plano.loja.ids.size || plano.loja.status === 'inativas');
      const f = plano.loja;
      return (!f.uf.size || f.uf.has(String(l.uf || '').toUpperCase())) && (!f.tipo.size || f.tipo.has(String(l.tipo || '').toUpperCase())) && (!f.bandeira.size || f.bandeira.has(String(l.bandeira || '').toUpperCase()))
        && (!f.sup.size || f.sup.has(String(l.supervisor || '').trim())) && (!f.cidade.size || f.cidade.has(String(l.cidade || '').trim())) && (!f.ids.size || f.ids.has(l.id)) && (f.status !== 'inativas' || l.ativa === false || l.ativa === 0);
    }
    const filtrosLojaTxt = plano => {
      const f = plano.loja, t = []; if (f.uf.size) t.push('UF: ' + [...f.uf].join(', ')); if (f.tipo.size) t.push('Tipo de loja: ' + [...f.tipo].map(x => x[0] + x.slice(1).toLowerCase()).join(', ')); if (f.bandeira.size) t.push('Bandeira: ' + [...f.bandeira].join(', '));
      if (f.sup.size) t.push('Supervisor/Regional: ' + [...f.sup].join(', ')); if (f.cidade.size) t.push('Cidade: ' + [...f.cidade].join(', ')); if (f.status === 'inativas') t.push('Somente lojas inativas'); if (f.status === 'todas') t.push('Lojas ativas e inativas'); return t;
    };
    function filtrosCondTxt(plano) {
      const t = [], c = plano.cond;
      if (c.contratos) { const x = c.contratos; if (x.zonas && x.zonas.size) t.push('Contrato na ' + [...x.zonas].map(z => EX_ZONA_CT[z]).join(' ou ')); if (x.vencido) t.push('Contrato vencido'); if (x.ateDias != null) t.push(`Contrato vence em até ${x.ateDias} dias`); if (x.aVencer) t.push('Contrato a vencer'); if (x.periodo) t.push('Vencimento do contrato em ' + x.periodo.rot); }
      if (c.seguros) { const x = c.seguros; if (x.zonas && x.zonas.size) t.push('Seguro: ' + [...x.zonas].map(z => EX_ZONA_SG[z]).join(' ou ')); if (x.vencido) t.push('Seguro expirado'); if (x.ateDias != null) t.push(`Seguro vence em até ${x.ateDias} dias`); if (x.aVencer) t.push('Seguro a vencer'); if (x.periodo) t.push('Vencimento do seguro em ' + x.periodo.rot); }
      if (c.faltas) { const x = c.faltas; if (x.tipo) t.push(x.tipoPadrao ? 'Só faltas (as sobras não entram)' : 'Tipo: ' + x.tipo.toLowerCase()); if (x.status) t.push('Situação da falta: ' + x.status.map(s => s === 'em analise' ? 'em análise' : s).join(' / ')); if (x.periodo) t.push('Faltas em ' + x.periodo.rot); }
      if (c.ieo) { const x = c.ieo; if (x.zonas && x.zonas.size) t.push('IEO na ' + [...x.zonas].map(z => EX_ZONA_CT[z]).join(' ou ')); if (x.periodo) t.push('IEO de ' + x.periodo.rot); }
      if (c.viagens) { const x = c.viagens; if (x.atrasada) t.push('Prestação de contas atrasada'); if (x.status) t.push('Situação da viagem: ' + x.status.join(' / ')); if (x.periodo) t.push('Viagens com ida em ' + x.periodo.rot); }
      if (c.colaboradores) { const x = c.colaboradores; if (x.cargo) t.push('Cargo: ' + x.cargo); if (x.status) t.push('Situação: ' + x.status); }
      if (plano.faixas.valor) t.push(`Valor (${plano.valorEnt === 'faltas' ? 'faltas' : plano.valorEnt === 'contratos' ? 'aluguel' : 'adiantamento'}) ${exFaixaTxt(plano.faixas.valor, exBrl)}`);
      if (plano.faixas.pontos) t.push('Pontos do IEO ' + exFaixaTxt(plano.faixas.pontos, n => String(n)));
      if (plano.faixas.qtd && plano.ents.includes('faltas')) t.push('Quantidade de faltas por loja ' + exFaixaTxt(plano.faixas.qtd, n => String(n)));
      return t;
    }
    const cel = (t, tom) => tom ? [{ t, tom }] : null;

    /** Ficha por loja: pior contrato/seguro, soma das faltas, posição no IEO. Só entidades que a pessoa pediu (e que o perfil abre). */
    function fichas(plano, ents) {
      const L = porId(), F = new Map(); const ficha = id => { if (!F.has(id)) F.set(id, {}); return F.get(id); };
      if (ents.includes('contratos')) dadosDe('contratos', plano).forEach(r => { const f = ficha(r.lojaId); if (!f.contrato || gravidade(r.zona) < gravidade(f.contrato.zona) || (r.zona === f.contrato.zona && r.venc < f.contrato.venc)) f.contrato = r; });
      if (ents.includes('seguros')) dadosDe('seguros', plano).forEach(r => (r.lojaIds || []).forEach(id => { const f = ficha(id); if (!f.seguro || gravidade(r.zona) < gravidade(f.seguro.zona) || (r.zona === f.seguro.zona && r.venc < f.seguro.venc)) f.seguro = r; }));
      if (ents.includes('faltas')) dadosDe('faltas', plano).forEach(r => { const f = ficha(r.lojaId); f.faltas = f.faltas || { n: 0, soma: 0 }; f.faltas.n++; f.faltas.soma += Number(r.valor) || 0; });
      if (ents.includes('ieo')) dadosDe('ieo', plano).forEach(r => { ficha(r.lojaId).ieo = r; });
      if (ents.includes('colaboradores')) dadosDe('colaboradores', plano).forEach(r => { if (r.lojaId) { const f = ficha(r.lojaId); f.colab = (f.colab || 0) + 1; } });
      return { F, L };
    }

    /* ---------------------------------------------------------------- 3) a tabela ---------------------------------------------------------------- */
    function montaTabela(plano) {
      const L = porId(), filtros = [...filtrosLojaTxt(plano), ...filtrosCondTxt(plano), ...Object.keys(plano.neg || {}).filter(k => plano.neg[k] && k !== 'lojas').map(k => 'Sem ' + ({ contratos: 'contrato', seguros: 'seguro', faltas: 'falta de caixa', ieo: 'posição no IEO', colaboradores: 'colaborador/gerente', viagens: 'viagem' }[k] || k))];
      const ents = plano.ents.filter(k => k !== 'lojas'), semLojaAlvo = ents.filter(k => EX_DE_LOJA.has(k));
      const modoLojas = plano.ents[0] === 'lojas' || plano.cruzar || semLojaAlvo.length >= 2 || (ents.length >= 2 && !ents.includes('viagens') && !ents.includes('colaboradores'));
      const usadas = plano.ents.slice();
      const t = { linhas: [], tons: [], chaves: [], kinds: [], cab: [], filtros, ordem: '', total: 0, entidade: '', titulo: '' };
      const push = (cols, tons, chaves) => { t.linhas.push(cols); t.tons.push(tons); t.chaves.push(chaves); };
      const temCond = c => !!c && !!((c.zonas && c.zonas.size) || c.vencido || c.ateDias != null || c.aVencer || c.periodo || (c.tipo && !c.tipoPadrao) || c.status || c.atrasada || c.cargo);
      const exigeCond = k => temCond(plano.cond[k]) || (k === 'faltas' && !!plano.faixas.valor && plano.valorEnt === 'faltas') || (k === 'ieo' && !!plano.faixas.pontos) || (k === 'contratos' && !!plano.faixas.valor && plano.valorEnt === 'contratos');
      if (modoLojas) {
        /* uma linha por loja; cada entidade citada vira colunas. Entidade com condição (ou valor) exclui as lojas que não casam. */
        const cruz = usadas.filter(k => k !== 'lojas' && k !== 'viagens' && k !== 'colaboradores').concat(usadas.includes('colaboradores') ? ['colaboradores'] : []);
        const { F } = fichas(plano, cruz);
        const lojas = [...L.values()].filter(l => (plano.loja.status === 'todas' || plano.loja.status === 'inativas' ? true : l.ativa !== false && l.ativa !== 0) && passaLoja(l, plano)).sort(porCodigo);
        const mostraVC = plano.faixas.valor && plano.valorEnt === 'contratos';
        t.cab = ['Código', 'Loja', 'UF', 'Supervisor'], t.kinds = ['txt', 'txt', 'txt', 'txt'];
        cruz.forEach(k => {
          if (k === 'contratos') { t.cab.push('Contrato · vencimento', 'Contrato · zona'); t.kinds.push('txt', 'txt'); if (mostraVC) { t.cab.push('Aluguel (R$)'); t.kinds.push('num'); } }
          if (k === 'seguros') { t.cab.push('Seguro · vencimento', 'Seguro · situação'); t.kinds.push('txt', 'txt'); }
          if (k === 'faltas') { t.cab.push('Faltas (nº)', 'Faltas (R$)'); t.kinds.push('num', 'num'); }
          if (k === 'ieo') { t.cab.push('IEO · pontos', 'IEO · zona'); t.kinds.push('num', 'txt'); }
          if (k === 'colaboradores') { t.cab.push('Colaboradores (nº)'); t.kinds.push('num'); }
        });
        if (cruz.length === 0) { t.cab = ['Código', 'Loja', 'Cidade', 'UF', 'Tipo', 'Bandeira', 'Supervisor / Regional']; t.kinds = t.cab.map(() => 'txt'); }
        lojas.forEach(l => {
          const f = F.get(l.id) || {};
          const tem = k => k === 'colaboradores' ? !!f.colab : !!f[k === 'contratos' ? 'contrato' : k === 'seguros' ? 'seguro' : k === 'faltas' ? 'faltas' : k];
          for (const k of cruz) { if (plano.neg[k]) { if (tem(k)) return; continue; } if (k !== 'colaboradores' && exigeCond(k) && !tem(k)) return; }
          if (plano.faixas.valor && plano.valorEnt === 'faltas' && !exFaixaOk((f.faltas || { soma: 0 }).soma, plano.faixas.valor)) return;
          if (plano.faixas.valor && plano.valorEnt === 'contratos' && !(f.contrato && exFaixaOk(Number(f.contrato.valor) || 0, plano.faixas.valor))) return;
          if (plano.faixas.qtd && cruz.includes('faltas') && !exFaixaOk((f.faltas || { n: 0 }).n, plano.faixas.qtd)) return;
          if (exigeCond('colaboradores') && !plano.neg.colaboradores && !f.colab) return;
          if (cruz.length === 0) { push([codLoja(l), l.nome || '', l.cidade || '', l.uf || '', l.tipo || '', l.bandeira || '', l.supervisor || ''], t.cab.map(() => null), [codLoja(l), l.nome || '', l.cidade || '', l.uf || '', l.tipo || '', l.bandeira || '', l.supervisor || '']); return; }
          const cols = [codLoja(l), l.nome || '', l.uf || '', l.supervisor || ''], tons = [null, null, null, null], ch = [codLoja(l), l.nome || '', l.uf || '', l.supervisor || ''];
          for (const k of cruz) {
            if (k === 'contratos') { const c = f.contrato; cols.push(c ? exData(c.venc) : '—', c ? EX_ZONA_CT[c.zona] : 'Sem contrato'); tons.push(null, c ? cel(EX_ZONA_CT[c.zona], EX_TOM[c.zona]) : cel('Sem contrato', 'neutral')); ch.push(c ? c.venc : '', c ? gravidade(c.zona) : 9); if (mostraVC) { cols.push(c && c.valor != null ? exBrl(c.valor) : '—'); tons.push(null); ch.push(c && c.valor != null ? Number(c.valor) : -1); } }
            if (k === 'seguros') { const s = f.seguro; cols.push(s ? exData(s.venc) : '—', s ? EX_ZONA_SG[s.zona] : 'Sem apólice'); tons.push(null, s ? cel(EX_ZONA_SG[s.zona], EX_TOM[s.zona]) : cel('Sem apólice', 'neutral')); ch.push(s ? s.venc : '', s ? gravidade(s.zona) : 9); }
            if (k === 'faltas') { const fa = f.faltas || { n: 0, soma: 0 }; cols.push(String(fa.n), exBrl(fa.soma)); tons.push(null, fa.soma > 0 ? cel(exBrl(fa.soma), 'warn') : null); ch.push(fa.n, fa.soma); }
            if (k === 'ieo') { const i = f.ieo; cols.push(i ? String(i.pontos).replace('.', ',') : '—', i ? EX_ZONA_CT[i.zona] : '—'); tons.push(null, i ? cel(EX_ZONA_CT[i.zona], EX_TOM[i.zona]) : null); ch.push(i ? Number(i.pontos) : -1, i ? gravidade(i.zona) : 9); }
            if (k === 'colaboradores') { cols.push(String(f.colab || 0)); tons.push(null); ch.push(f.colab || 0); }
          }
          push(cols, tons, ch);
        });
        t.entidade = cruz.length ? 'cruzamento' : 'lojas';
        t.titulo = cruz.length ? 'Lojas × ' + cruz.map(k => EX_ENT[k].rot.replace(' de locação', '').replace(' · Ranking', '')).join(' × ') : 'Lojas';
        t.ordem = 'Código da loja (crescente)';
        return t;
      }
      /* entidade única: uma linha por registro (contrato, apólice, falta, posição do IEO, viagem ou colaborador) */
      const k = ents[0] || plano.ents[0]; t.entidade = k; t.titulo = EX_ENT[k].rot;
      const noLoja = (id) => passaLoja(L.get(id), plano);
      const outras = ents.slice(1).filter(x => EX_DE_LOJA.has(x) || x === 'colaboradores');
      const okIds = outras.map(o => { const st = new Set(); dadosDe(o, plano).forEach(r => { if (r.lojaId) st.add(r.lojaId); (r.lojaIds || []).forEach(i => st.add(i)); }); return { o, st }; });
      const lojaOk = id => okIds.every(({ o, st }) => plano.neg[o] ? !st.has(id) : st.has(id));
      const filtraValor = (v, k2) => plano.valorEnt === k2 ? exFaixaOk(Number(v) || 0, plano.faixas.valor) : true;
      if (k === 'contratos') {
        const mostraV = !!(plano.faixas.valor && plano.valorEnt === 'contratos') || /\b(valor|valores|aluguel|alugueis|custo)\b/.test(plano.q) && EXH().acesso('contratos') === true;
        t.cab = ['Loja', 'UF', 'Locador', 'Vencimento', 'Zona', 'Prazo'].concat(mostraV ? ['Aluguel (R$)'] : []); t.kinds = ['txt', 'txt', 'txt', 'txt', 'txt', 'txt'].concat(mostraV ? ['num'] : []);
        dadosDe('contratos', plano).filter(r => noLoja(r.lojaId) && lojaOk(r.lojaId) && filtraValor(r.valor, 'contratos')).sort((a, b) => gravidade(a.zona) - gravidade(b.zona) || String(a.venc).localeCompare(String(b.venc))).forEach(r => {
          const l = L.get(r.lojaId), prazo = r.dias == null ? '' : r.dias < 0 ? `vencido há ${-r.dias} dia(s)` : `em ${r.dias} dia(s)`;
          push([rLoja(l), l ? l.uf || '' : '', r.locador || '—', exData(r.venc), EX_ZONA_CT[r.zona] || '', prazo].concat(mostraV ? [r.valor != null ? exBrl(r.valor) : '—'] : []),
            [null, null, null, null, cel(EX_ZONA_CT[r.zona], EX_TOM[r.zona]), null].concat(mostraV ? [null] : []), [l ? codLoja(l) : '', l ? l.uf || '' : '', r.locador || '', r.venc || '', gravidade(r.zona), r.dias == null ? 99999 : r.dias].concat(mostraV ? [r.valor != null ? Number(r.valor) : -1] : []));
        });
        t.ordem = 'Zona (Vermelha primeiro) e vencimento';
      } else if (k === 'seguros') {
        t.cab = ['Loja(s)', 'Seguradora', 'Vencimento', 'Situação', 'Prazo']; t.kinds = ['txt', 'txt', 'txt', 'txt', 'txt'];
        dadosDe('seguros', plano).filter(r => (r.lojaIds || []).some(id => noLoja(id) && lojaOk(id))).sort((a, b) => gravidade(a.zona) - gravidade(b.zona) || String(a.venc).localeCompare(String(b.venc))).forEach(r => {
          const ls = (r.lojaIds || []).map(id => L.get(id)).filter(Boolean), onde = !ls.length ? 'sem filial' : ls.length <= 2 ? ls.map(rLoja).join(', ') : `${ls.length} filiais`;
          push([onde, r.seguradora || '—', exData(r.venc), EX_ZONA_SG[r.zona] || '', r.txt || ''], [null, null, null, cel(EX_ZONA_SG[r.zona], EX_TOM[r.zona]), null], [ls.map(codLoja).join(','), r.seguradora || '', r.venc || '', gravidade(r.zona), r.dias == null ? 99999 : r.dias]);
        });
        t.ordem = 'Situação (expiradas primeiro) e vencimento';
      } else if (k === 'faltas') {
        t.cab = ['Loja', 'Data', 'Tipo', 'Situação', 'Valor (R$)']; t.kinds = ['txt', 'txt', 'txt', 'txt', 'num'];
        dadosDe('faltas', plano).filter(r => noLoja(r.lojaId) && lojaOk(r.lojaId) && filtraValor(r.valor, 'faltas')).sort((a, b) => (Number(b.valor) || 0) - (Number(a.valor) || 0)).forEach(r => {
          const tom = /analise/.test(sem(r.status)) ? 'warn' : /descontad|quitad|pag/.test(sem(r.status)) ? 'ok' : /cancel|recus/.test(sem(r.status)) ? 'neutral' : 'info';
          push([rLoja(L.get(r.lojaId)), exData(r.data), r.tipo || '', r.status || '', exBrl(r.valor)], [null, null, null, cel(r.status || '—', tom), null], [codLoja(L.get(r.lojaId)), r.data || '', r.tipo || '', r.status || '', Number(r.valor) || 0]);
        });
        t.ordem = 'Valor (maior primeiro)';
      } else if (k === 'ieo') {
        t.cab = ['Posição', 'Loja', 'Pontos', 'Zona']; t.kinds = ['num', 'txt', 'num', 'txt'];
        dadosDe('ieo', plano).filter(r => noLoja(r.lojaId) && lojaOk(r.lojaId)).sort((a, b) => (a.pos || 0) - (b.pos || 0)).forEach(r => push([`${r.pos}º`, rLoja(L.get(r.lojaId)), String(r.pontos).replace('.', ','), EX_ZONA_CT[r.zona] || ''], [null, null, null, cel(EX_ZONA_CT[r.zona], EX_TOM[r.zona])], [r.pos || 0, codLoja(L.get(r.lojaId)), Number(r.pontos) || 0, gravidade(r.zona)]));
        t.ordem = 'Posição no ranking'; const m = (dadosDe('ieo', plano)[0] || {}).mes; if (m) t.filtros.push('Ciclo do IEO: ' + m);
      } else if (k === 'viagens') {
        const mostraV = !!(plano.faixas.valor && plano.valorEnt === 'viagens') || /\b(valor|valores|custo|adiantado)\b/.test(plano.q);
        t.cab = ['Rota', 'Ida', 'Volta', 'Situação', 'Prestação'].concat(mostraV ? ['Adiantamento (R$)'] : []); t.kinds = ['txt', 'txt', 'txt', 'txt', 'txt'].concat(mostraV ? ['num'] : []);
        dadosDe('viagens', plano).filter(r => filtraValor(r.valor, 'viagens')).sort((a, b) => (b.atraso || 0) - (a.atraso || 0) || String(b.ida).localeCompare(String(a.ida))).forEach(r => {
          const pr = (r.atraso || 0) > 0 ? `${r.atraso} dia(s) de atraso` : 'em dia';
          push([r.rota || '—', exData(r.ida), exData(r.volta), r.status || '', pr].concat(mostraV ? [r.valor != null ? exBrl(r.valor) : '—'] : []), [null, null, null, null, (r.atraso || 0) > 0 ? cel(pr, 'bad') : null].concat(mostraV ? [null] : []), [r.rota || '', r.ida || '', r.volta || '', r.status || '', r.atraso || 0].concat(mostraV ? [r.valor != null ? Number(r.valor) : -1] : []));
        });
        t.ordem = 'Atraso da prestação e data de ida (mais recentes)';
        if (Object.keys(plano.loja).some(x => plano.loja[x].size)) t.filtros.push('Obs.: viagens não têm loja própria — os filtros de loja não se aplicam a elas.');
      } else if (k === 'colaboradores') {
        t.cab = ['Nome', 'Cargo', 'Loja', 'Situação']; t.kinds = ['txt', 'txt', 'txt', 'txt'];
        dadosDe('colaboradores', plano).filter(r => (!r.lojaId ? !(Object.keys(plano.loja).some(x => plano.loja[x].size)) : noLoja(r.lojaId) && lojaOk(r.lojaId))).sort((a, b) => exCmp(a.nome, b.nome)).forEach(r => push([r.nome || '—', r.cargo || '—', r.lojaId ? rLoja(L.get(r.lojaId)) : '—', r.status || 'Ativo'], [null, null, null, null], [r.nome || '', r.cargo || '', r.lojaId ? codLoja(L.get(r.lojaId)) : '', r.status || '']));
        t.ordem = 'Nome (A–Z)'; t.filtros.push('Dados pessoais protegidos: CPF, salário e PDI nunca aparecem aqui.');
      }
      return t;
    }

    function respConsulta(plano) {
      /* permissão por entidade: se qualquer uma não abre, a consulta inteira é bloqueada (não entrega resultado parcial que pareça completo) */
      const bloqs = []; plano.ents.forEach(k => { const a = acessoEnt(k); if (a !== true) bloqs.push({ k, motivo: a }); });
      if (bloqs.length) {
        const prontosRx = /carreg/i; const aguarde = bloqs.every(b => prontosRx.test(String(b.motivo)));
        return R(aguarde ? 'aguarde' : 'bloqueado', { titulo: aguarde ? 'Carregando' : 'Sem permissão', linhas: bloqs.map(b => `${EX_ENT[b.k].rot}: ${b.motivo}`).concat(aguarde ? [] : ['Se você precisa dessa consulta, peça a liberação ao Master (Gestão de Acessos).']) });
      }
      if (plano.ents.length === 1 && plano.ents[0] === 'lojas' && !h.pronto('lojas')) return R('aguarde', { titulo: 'Carregando', linhas: ['As lojas ainda estão carregando. Tente de novo em instantes.'] });
      const t = montaTabela(plano);
      t.total = t.linhas.length;
      const trunc = t.linhas.length > EX_MAX_EXPORTA; if (trunc) { t.linhas = t.linhas.slice(0, EX_MAX_EXPORTA); t.tons = t.tons.slice(0, EX_MAX_EXPORTA); t.chaves = t.chaves.slice(0, EX_MAX_EXPORTA); }
      const r = R('tabela', { titulo: t.titulo, tabela: t });
      r.linhas.push(t.total ? `${plural(t.total, 'registro encontrado', 'registros encontrados')}${t.filtros.length ? ' com: ' + t.filtros.filter(f => !/^Obs\.|^Dados pessoais|^Ciclo do IEO/.test(f)).join(' · ') : ''}.` : 'Nenhum registro com esses filtros' + (t.filtros.length ? ': ' + t.filtros.filter(f => !/^Obs\.|^Dados pessoais|^Ciclo do IEO/.test(f)).join(' · ') : '') + '.');
      if (trunc) r.avisos.push(`Mostrando só os primeiros ${EX_MAX_EXPORTA} registros (de ${t.total}); refine os filtros para ver o restante.`);
      if (plano.ents.includes('colaboradores')) { try { const n = EXH().nota && EXH().nota('colaboradores'); if (n) r.avisos.push(n); } catch { /* sem nota de alcance */ } }
      if (t.entidade === 'cruzamento') r.avisos.push('Cruzamento por loja ativa: cada entidade traz a situação mais crítica da loja (pior zona do contrato/seguro) e a soma das faltas que casam com o filtro.');
      r.avisos.push('Calculado no seu navegador com os dados já carregados — nenhuma consulta ao banco. O PDF e o CSV saem exatamente como a tabela está na tela.');
      return r;
    }

    /* ---------------------------------------------------------------- 4) ações assistidas (pré-preenchimento com confirmação humana) ---------------------------------------------------------------- */
    function achaDinheiro(bruta) {
      const m = /r\$\s*(\d[\d.]*(?:,\d+)?(?:\s*mil)?)|(\d[\d.]*(?:,\d+)?)\s*reais/i.exec(bruta); if (!m) return null; return exNum(m[1] || m[2]);
    }
    function achaDataBR(bruta) {
      const d0 = hoje(), out = [];
      for (const m of String(bruta).matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g)) {
        let a = m[3] ? Number(m[3]) : d0.getFullYear(); if (a < 100) a += 2000;
        let dt = new Date(a, Number(m[2]) - 1, Number(m[1])); if (isNaN(dt) || dt.getMonth() !== Number(m[2]) - 1) continue;
        if (!m[3] && dt < d0) dt = new Date(a + 1, Number(m[2]) - 1, Number(m[1]));
        out.push(exISO(dt));
      }
      return out;
    }
    function ufDaCidade(cidade) {
      const n = sem(cidade); const l = lojasTodas().find(x => sem(x.cidade) === n && x.uf); return l ? String(l.uf).toUpperCase() : (EX_CIDADE_UF[n] || '');
    }
    const titulo = s => String(s || '').split(' ').map(w => /^(de|da|do|das|dos|e)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ').trim();
    function detectaAcao(bruta, q) {
      if (/^(como|onde|quais|qual|quantos|quantas|por que|porque)\b/.test(q)) return null;
      const lojas = lojasTodas(), ids = [...achaCodigos(q, lojas)], ausentes = ids.length ? [] : codigosAusentes(q, lojas), ausente = ausentes[0] || '';
      if (/\b(lanc\w*|registr\w*|inclu\w*|crie|criar|cria|nova|novo|adicion\w*|cadastr\w*|abrir|abra|abre)\b.{0,30}\b(falta|sobra|quebra)\b/.test(q) && !/\b(liste|listar|lista|tabela|relatorio)\b/.test(q)) {
        return { tipo: 'falta', lojaId: ids[0] || '', ausente, valor: achaDinheiro(bruta), tipoFalta: /\bsobra\b/.test(q) ? 'Sobra' : 'Falta', data: /\bontem\b/.test(q) ? exISO(exSomaDias(hoje(), -1)) : (achaDataBR(bruta)[0] || '') };
      }
      if (/\b(nova|novo|solicit\w*|abrir|abra|abre|crie|criar|cria|lanc\w*|agend\w*|marcar|marque|pedir|pedido|preparar|quero)\b.{0,30}\b(viagem|adiantamento)\b/.test(q) && !/\b(liste|listar|lista|tabela|relatorio|vencid\w*|atrasad\w*)\b/.test(q)) {
        const datas = achaDataBR(bruta); let txt = String(bruta).replace(/(?:\b(?:de|dia|no dia|ida|volta|e volta|a partir de|ate|até|a)\s+)?\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/gi, ' ').replace(/[.;!?]+/g, ' ').replace(/\s+/g, ' ').trim();
        const FIM = '(?=\\s+(?:de|dia|no dia|saindo|ida|volta|em|a partir|motivo|com|as|às|para|pra|e|ate|até)\\b|[,]|$)';
        const cap = '([A-Za-zÀ-ÿ\'’ ]{3,40}?)';
        let origem = '', destino = '', m;
        if ((m = new RegExp('\\b(?:de|saindo de|origem)\\s+' + cap + '\\s+(?:para|pra|ate|até|a)\\s+' + cap + FIM, 'i').exec(txt)) && !/^(uma|um|nova|novo)\\b/i.test(m[1])) { origem = m[1].trim(); destino = m[2].trim(); }
        else if ((m = new RegExp('\\b(?:para|pra|com destino a|rumo a|destino)\\s+' + cap + FIM, 'i').exec(txt))) destino = m[1].trim();
        const limpa = s => s.replace(/\b(a viagem|uma viagem|viagem|loja\s+\d+)\b/ig, '').trim();
        origem = limpa(origem); destino = limpa(destino);
        if (/^(viagem|onibus|aviao|carro|van|trabalho|negocios|treinamento|reuniao|visita|inauguracao|auditoria|loja|lojas)\b/.test(sem(origem))) origem = '';
        return { tipo: 'viagem', destinoCidade: destino ? titulo(destino) : '', destinoUF: destino ? ufDaCidade(destino) : '', origemCidade: origem ? titulo(origem) : '', origemUF: origem ? ufDaCidade(origem) : '', ida: datas[0] || '', volta: datas[1] || '' };
      }
      if (/\b(abrir|abra|abre|ver|veja|mostrar|mostre|editar|edite|acessar|acesse)\b.{0,12}\bficha\b/.test(q) || /\bficha\s+(da|de)\s+loja\b/.test(q)) {
        const l = ids.length ? ids : []; return { tipo: 'ficha', lojaId: l[0] || '', ausente };
      }
      return null;
    }
    const ACAO_ROT = { falta: 'lançar falta de caixa', viagem: 'abrir uma nova solicitação de viagem', ficha: 'abrir a ficha da loja' };
    function respAcao(a) {
      let perm; try { perm = EXH().permissao(a.tipo); } catch { perm = { ok: false, motivo: 'não consegui conferir a permissão' }; }
      if (!perm || perm.ok === false) return R('bloqueado', { titulo: 'Sem permissão para essa ação', linhas: [`Seu perfil não pode ${ACAO_ROT[a.tipo] || 'fazer isso'}: ${(perm && perm.motivo) || 'permissão de escrita ausente'}.`, 'Nada foi aberto nem gravado. Se precisar dessa ação, peça a liberação ao Master (Gestão de Acessos).'] });
      const L = porId(), l = a.lojaId ? L.get(a.lojaId) : null;
      if (a.ausente && !l) return R('naoentendi', { titulo: 'Loja não encontrada', linhas: [`Não encontrei a loja ${a.ausente} nos dados que seu perfil enxerga. Nada foi aberto nem gravado.`, 'Confira o código (ex.: “loja 014”) ou peça “liste as lojas de PE” para ver os códigos.'] });
      const r = R('acao', { titulo: a.tipo === 'falta' ? 'Lançar falta de caixa' : a.tipo === 'viagem' ? 'Nova solicitação de viagem' : 'Ficha da loja', acao: a, autoExecutar: true });
      if (a.tipo === 'falta') {
        r.linhas.push(`Vou abrir o formulário já preenchido: ${l ? rLoja(l) : 'loja a escolher'} · ${a.tipoFalta.toLowerCase()} · ${a.valor != null ? exBrl(a.valor) : 'valor a informar'}${a.data ? ' · ' + exData(a.data) : ''}.`);
        if (!l) r.avisos.push('Não identifiquei a loja na frase — escolha-a no formulário (ex.: "loja 014").');
        if (a.valor == null) r.avisos.push('Não identifiquei o valor — informe no formulário (ex.: "R$ 45").');
      } else if (a.tipo === 'viagem') {
        r.linhas.push(`Vou abrir a solicitação com ${a.destinoCidade ? `destino ${a.destinoCidade}${a.destinoUF ? '/' + a.destinoUF : ''}` : 'destino a informar'}${a.origemCidade ? `, origem ${a.origemCidade}${a.origemUF ? '/' + a.origemUF : ''}` : ''}${a.ida ? `, ida ${exData(a.ida)}` : ''}${a.volta ? `, volta ${exData(a.volta)}` : ''}.`);
        if (!a.destinoCidade) r.avisos.push('Não identifiquei o destino — escolha a cidade no formulário (ex.: "nova viagem para Recife").');
        else if (!a.destinoUF) r.avisos.push('Não sei a UF dessa cidade — escolha o estado no formulário.');
        r.avisos.push('Viajantes, centro de custo, transporte e motivo ficam por sua conta no formulário.');
      } else {
        if (!l) return R('naoentendi', { titulo: 'Qual loja?', linhas: ['Diga o código da loja para eu abrir a ficha (por exemplo: "abrir ficha da loja 008").'] });
        r.linhas.push(`Vou abrir a ficha de ${rLoja(l)}${perm.edita ? ' (com a edição dos dados fiscais e operacionais)' : ' somente para consulta — seu perfil não edita lojas'}.`);
      }
      r.avisos.push('O assistente só abre e preenche. Nada é gravado até VOCÊ conferir e clicar em “Salvar” no formulário.');
      r.acoes.push({ rotulo: 'Abrir de novo', exec: a });
      return r;
    }

    /* ---------------------------------------------------------------- 5) cobranças e resumo executivo ---------------------------------------------------------------- */
    const ASSUNTOS = [['contrato', /\b(contrato|contratos|locacao|aluguel|renovator\w*)\b/, 'contratos'], ['seguro', /\b(seguro|seguros|apolice|apolices)\b/, 'seguros'], ['falta', /\b(falta|faltas|quebra de caixa|sobra)\b/, 'faltas'], ['viagem', /\b(viagem|viagens|prestacao|prestacoes|adiantamento)\b/, 'viagens'], ['ieo', /\bieo\b/, 'ieo'], ['cadastro', /\b(cadastro|cadastros|cnpj|gerente na base|supervisor|adquirente)\b/, null]];
    function fatosDaLoja(l, assunto, planoU) {
      const fatos = [], plano = planoU || { q: '', cond: {}, faixas: {}, loja: { uf: exSet(), tipo: exSet(), bandeira: exSet(), sup: exSet(), cidade: exSet(), ids: exSet() }, ents: [], valorEnt: null };
      const dele = k => { const a = acessoEnt(k); return a === true; };
      const L = l.id;
      if (assunto === 'contrato' || assunto === 'todos') if (dele('contratos')) { const rs = dadosDe('contratos', plano).filter(r => r.lojaId === L && r.zona && (planoU || r.zona !== 'verde')); rs.forEach(r => fatos.push(`Contrato de locação${r.locador ? ' (locador ' + r.locador + ')' : ''}: ${r.dias < 0 ? `vencido há ${-r.dias} dia(s), em ${exData(r.venc)}` : `vence em ${exData(r.venc)} (${EX_ZONA_CT[r.zona]}${r.zona === 'vermelha' ? ': menos de 6 meses' : ': janela da ação renovatória'})`}.`)); }
      if (assunto === 'seguro' || assunto === 'todos') if (dele('seguros')) { dadosDe('seguros', plano).filter(r => (r.lojaIds || []).includes(L) && (planoU || r.zona !== 'verde')).forEach(r => fatos.push(`Apólice${r.seguradora ? ' ' + r.seguradora : ''}: ${r.zona === 'vermelha' ? `expirada em ${exData(r.venc)} — a loja está sem cobertura vigente` : `vence em ${exData(r.venc)}`}.`)); }
      if (assunto === 'falta' || assunto === 'todos') if (dele('faltas')) { const fs = dadosDe('faltas', plano).filter(r => r.lojaId === L && /analise/.test(sem(r.status)) && r.tipo !== 'Sobra'); if (fs.length) fatos.push(`${plural(fs.length, 'falta de caixa em análise', 'faltas de caixa em análise')}, somando ${exBrl(fs.reduce((a, r) => a + (Number(r.valor) || 0), 0))}.`); }
      if (assunto === 'ieo' || assunto === 'todos') if (dele('ieo')) { const i = dadosDe('ieo', plano).find(r => r.lojaId === L && r.zona !== 'verde'); if (i) fatos.push(`IEO (${i.mes || 'ciclo atual'}): ${EX_ZONA_CT[i.zona]}, com ${String(i.pontos).replace('.', ',')} pontos (${i.pos}º no ranking).`); }
      if (assunto === 'cadastro' || assunto === 'todos') { try { const d = diagnostico(h, { filtroLojas: [L] }), it = d.incompletas[0]; if (it) it.pend.forEach(p => fatos.push(`Cadastro: ${p.rotulo}.`)); } catch { /* sem diagnóstico */ } }
      return fatos;
    }
    function fatosDeViagens() {
      if (acessoEnt('viagens') !== true) return [];
      return dadosDe('viagens', { cond: { viagens: { atrasada: true } }, faixas: {}, q: '', loja: {}, ents: [] }).map(r => `Viagem ${r.rota || ''} (${exData(r.ida)} a ${exData(r.volta)}): prestação de contas com ${r.atraso} dia(s) de atraso.`);
    }
    const waUrl = txt => 'https://wa.me/?text=' + encodeURIComponent(String(txt).slice(0, 1500));
    function respTexto(bruta, q) {
      const d0 = hoje(), dia = exData(exISO(d0));
      if (/\bresumo (executivo|gerencial)\b|\bbriefing\b|\bresumo d[ao]s? (pendencias|dia) de hoje\b/.test(q)) {
        const blocos = [], linhas = [`*RESUMO EXECUTIVO — PENDÊNCIAS DE HOJE (${dia})*`, 'Esposende · Painel de Gestão', ''];
        const lista = [['contratos', 'contratos', 'Contratos de locação'], ['seguros', 'contratos', 'Seguros'], ['faltas', 'retaguarda', 'Faltas de caixa'], ['viagens', 'viagens', 'Prestações de viagem'], ['ieo', 'retaguarda', 'IEO']];
        let n = 0;
        lista.forEach(([tp, mod, rot]) => {
          if (!h.moduloLiberado(mod)) return;
          let p; try { p = h.pendencias(tp); } catch { p = null; }
          if (!p || p.ok === false) { linhas.push(`• ${rot}: sem dados disponíveis agora (${(p && p.motivo) || 'carregando'}).`); return; }
          n++; linhas.push(`${n}) ${p.resumo || (p.linhas || [])[0] || rot}`);
          (p.itens || []).slice(0, 3).forEach(i => linhas.push('   – ' + i.texto)); if ((p.itens || []).length > 3) linhas.push(`   – …e mais ${(p.itens || []).length - 3} (veja no painel).`);
        });
        try { if (podeAlgum(h, ['lojas.ver']) && h.pronto('lojas')) { const d = diagnostico(h, {}); n++; linhas.push(`${n}) Cadastro: ${plural(d.incompletas.length, 'loja com cadastro incompleto', 'lojas com cadastro incompleto')} (de ${d.totalAtivas} ativas).`); } } catch { /* sem cadastro */ }
        if (n === 0) linhas.push('Seu perfil não tem módulos com pendências para resumir.');
        linhas.push('', 'Gerado pelo Assistente Virtual com os dados já carregados no painel. Valores, salários, PDI, DFC e CPF não entram neste texto.');
        const txt = linhas.join('\n'), r = R('texto', { titulo: 'Resumo executivo das pendências', texto: txt, wa: waUrl(txt) });
        r.linhas.push('Texto pronto para enviar ao time:'); r.avisos.push('O botão “Abrir no WhatsApp” abre o aplicativo com o texto e deixa VOCÊ escolher a pessoa — o assistente não conhece nem guarda telefones.');
        return r;
      }
      /* cobrança */
      const lojas = lojasTodas(), ids = [...achaCodigos(q, lojas)], L = porId(), ausentes = ids.length ? [] : codigosAusentes(q, lojas);
      if (ausentes.length) return R('naoentendi', { titulo: 'Loja não encontrada', linhas: [`Não encontrei a loja ${ausentes[0]} nos dados que seu perfil enxerga, então não montei a cobrança (para não cobrar a pessoa errada).`, 'Confira o código (ex.: “loja 008”) e tente de novo.'] });
      let assunto = (ASSUNTOS.find(([, rx]) => rx.test(q)) || [])[0] || (ids.length ? 'todos' : '');
      if (!assunto) return R('naoentendi', { titulo: 'Cobrar o quê?', linhas: ['Diga o assunto e, se quiser, a loja. Exemplos: “Cobrar supervisor da loja 008 sobre contrato vencido”, “Cobrar gerente da loja 14 sobre falta de caixa”.'] });
      const papel = /\bgerente\b/.test(q) ? 'gerente' : /\b(regional)\b/.test(q) ? 'regional' : 'supervisor';
      const rot = { contrato: 'contrato de locação', seguro: 'seguro', falta: 'faltas de caixa', viagem: 'prestação de contas de viagem', ieo: 'IEO', cadastro: 'cadastro', todos: 'pendências' }[assunto];
      const alvo = ASSUNTOS.find(x => x[0] === assunto), ent = alvo && alvo[2];
      if (ent) { const a = acessoEnt(ent); if (a !== true) return R(/carreg/i.test(String(a)) ? 'aguarde' : 'bloqueado', { titulo: /carreg/i.test(String(a)) ? 'Carregando' : 'Sem permissão', linhas: [`Para cobrar sobre ${rot}, o assistente precisa consultar ${EX_ENT[ent].rot}: ${a}.`] }); }
      if (assunto === 'cadastro' && !(podeAlgum(h, ['lojas.ver']) && h.pronto('lojas'))) return R('bloqueado', { titulo: 'Sem permissão', linhas: ['Seu perfil não abre a Gestão de Lojas, então o assistente não consulta pendências de cadastro.'] });
      let linhasTxt = [], saud = '';
      if (assunto === 'viagem') {
        const fatos = fatosDeViagens();
        if (!fatos.length) return R('texto', { titulo: 'Nada a cobrar', linhas: ['Não há prestação de contas de viagem com prazo vencido agora.'] });
        saud = `Prezado(a) ${papel === 'gerente' ? 'gerente' : 'supervisor(a)'}, tudo bem?`;
        linhasTxt = [saud, '', `Hoje (${dia}) o painel mostra ${plural(fatos.length, 'prestação de contas de viagem vencida', 'prestações de contas de viagem vencidas')}:`, ...fatos.slice(0, 8).map(f => '• ' + f), ...(fatos.length > 8 ? [`• …e mais ${fatos.length - 8}.`] : []), '', 'Peço que os viajantes enviem a prestação de contas (notas e comprovantes) com urgência e me confirmem quando estiver feito. Obrigado!'];
      } else if (ids.length) {
        const l = L.get(ids[0]); if (!l) return R('naoentendi', { titulo: 'Loja não encontrada', linhas: ['Não encontrei essa loja nos dados carregados.'] });
        const fatos = fatosDaLoja(l, assunto);
        const sup = papel === 'supervisor' || papel === 'regional' ? String(l.supervisor || '').trim() : '';
        saud = papel === 'gerente' ? `Olá! Aqui é do time de gestão. Tudo bem?` : `Olá${sup ? ', ' + titulo(sup.split(' ')[0]) : ''}! Tudo bem?`;
        if (!fatos.length) return R('texto', { titulo: 'Nada a cobrar', linhas: [`Não encontrei pendência de ${rot} para ${rLoja(l)} nos dados que seu perfil enxerga — não há o que cobrar.`] });
        linhasTxt = [saud, '', `Acompanhando as pendências das lojas, hoje (${dia}) a loja ${rLoja(l)} aparece com ${plural(fatos.length, 'ponto em aberto', 'pontos em aberto')}${assunto === 'todos' ? '' : ' de ' + rot}:`, ...fatos.map(f => '• ' + f), '', `Pode me dar um retorno ${papel === 'gerente' ? 'ainda hoje' : 'sobre o encaminhamento'}? Se já foi resolvido, me avise para eu conferir no painel. Obrigado!`];
      } else {
        const plano = interpretar(bruta, q) || { ents: ent ? [ent] : [], cond: {}, faixas: {}, loja: { uf: exSet(), tipo: exSet(), bandeira: exSet(), sup: exSet(), cidade: exSet(), ids: exSet() }, q, valorEnt: null };
        if (ent) { plano.ents = [ent]; plano.cond[ent] = plano.cond[ent] || {}; if (ent === 'contratos' && !Object.keys(plano.cond.contratos).length) plano.cond.contratos = { zonas: new Set(['vermelha', 'amarela']) }; if (ent === 'seguros' && !Object.keys(plano.cond.seguros).length) plano.cond.seguros = { zonas: new Set(['vermelha', 'amarela']) }; }
        const fatos = []; lojas.filter(l => l.ativa !== false && passaLoja(l, plano)).sort(porCodigo).forEach(l => { fatosDaLoja(l, assunto, plano).forEach(f => fatos.push(`${rLoja(l)} — ${f}`)); });
        if (!fatos.length) return R('texto', { titulo: 'Nada a cobrar', linhas: [`Não encontrei pendência de ${rot} com esses filtros — não há o que cobrar.`] });
        saud = papel === 'gerente' ? 'Olá, gerentes! Tudo bem?' : 'Olá, supervisores! Tudo bem?';
        linhasTxt = [saud, '', `Hoje (${dia}) o painel mostra ${plural(fatos.length, 'ponto em aberto', 'pontos em aberto')} de ${rot}:`, ...fatos.slice(0, 12).map(f => '• ' + f), ...(fatos.length > 12 ? [`• …e mais ${fatos.length - 12} (veja no painel).`] : []), '', 'Peço que cada responsável me retorne com o encaminhamento. Obrigado!'];
      }
      const txt = linhasTxt.join('\n'), r = R('texto', { titulo: 'Cobrança pronta para enviar', texto: txt, wa: waUrl(txt) });
      r.linhas.push('Revise o texto antes de enviar:'); r.avisos.push('Não vai telefone nem dado pessoal no texto. O WhatsApp abre com a mensagem e VOCÊ escolhe quem recebe.');
      return r;
    }

    /* ---------------------------------------------------------------- 6) guia passo a passo ---------------------------------------------------------------- */
    const GUIAS = [
      { id: 'ofx', titulo: 'Importar extrato OFX (DFC)', rx: /\b(ofx|extrato bancario|extratos bancarios|importar extrato|importo extrato)\b/, rota: 'fcx', aba: 'dfc', perm: ['fcx.dfc.importar'], sensivel: 'dfc',
        passos: ['Abra Menu › FCX · Fluxo de Caixa › DFC.', 'Confira o mês e a conta bancária que vai receber o extrato.', 'Clique em “Importar Extrato (OFX / Excel)” (ou “Importar OFX”) e escolha o arquivo — dá para selecionar vários de uma vez.', 'Se a conta ainda não estiver cadastrada, o painel oferece o cadastro com os dados do arquivo.', 'Leia o popup de crítica da carga (linhas lidas, duplicadas e ignoradas) e confirme.'], alvo: { sel: 'input[data-a="fd-bc-upload"]', fecha: 'label', texto: 'Importar' } },
      { id: 'baseativa', titulo: 'Importar a Base Ativa (RH)', rx: /\b(base ativa|importar colaboradores|importo colaboradores|importar rh)\b/, rota: 'rh', aba: 'importacoes', perm: ['rh.importar'],
        passos: ['Abra Menu › RH › Importações de RH.', 'Em “Base Ativa”, clique em “Baixar arquivo padrão” se precisar do modelo.', 'Clique em “Importar Base Ativa” e escolha a planilha (a coluna A, Estabelecimento, é ignorada; a lotação vem da loja).', 'Confira no resumo quem entra, quem sai e quem muda de lotação.', 'Confirme a importação.'], alvo: { sel: '[data-a="rhm-imp-base"]', texto: 'Importar Base Ativa' } },
      { id: 'relatorio', titulo: 'Gerar PDF A4 ou CSV de uma tabela', rx: /\b(pdf|csv|excel|relatorio|exportar|exporto|baixar tabela)\b/, rota: null, perm: [],
        passos: ['Abra a tela com a tabela que você quer (Lojas, Contratos, Retaguarda, IEO, Viagens…).', 'Aplique os filtros e a ordem desejados — o relatório sai exatamente como está na tela.', 'Clique em “Gerar Relatório / Exportar” acima da tabela.', 'Escolha “PDF A4” (cabeçalho da empresa, filtros e cores de farol) ou “CSV / Excel”.'], alvo: { texto: 'Gerar Relatório' } },
      { id: 'apolice', titulo: 'Cadastrar uma apólice de seguro', rx: /\b(apolice|apolices|seguro|seguros)\b/, rota: 'contratos', aba: 'lista', perm: ['lojas.contratos.editar'],
        passos: ['Abra Menu › Contratos de Locação e Outros › Contratos e apólices.', 'Clique em “+ Nova apólice”.', 'Anexe o PDF da apólice (o leitor com IA preenche os dados) ou digite seguradora, vigência e filiais cobertas.', 'Confira o vencimento: ele alimenta o Radar de Seguros (Zona Vermelha = expirada).', 'Clique em Salvar.'], alvo: { sel: '[data-a="ct-novo"][data-t="seguro"]', texto: 'Nova apólice' } },
      { id: 'contrato', titulo: 'Cadastrar um contrato de locação', rx: /\b(contrato|contratos|locacao)\b/, rota: 'contratos', aba: 'lista', perm: ['lojas.contratos.editar'],
        passos: ['Abra Menu › Contratos de Locação e Outros › Contratos e apólices.', 'Clique em “+ Novo contrato”.', 'Anexe o PDF — o leitor com IA preenche locador, datas, índice de reajuste e valor — ou digite os campos.', 'Vincule o contrato à loja (filial) e confira início e vencimento: eles definem a zona do Radar Renovatório.', 'Clique em Salvar.'], alvo: { sel: '[data-a="ct-novo"]:not([data-t])', texto: 'Novo contrato' } },
      { id: 'falta', titulo: 'Lançar uma falta de caixa', rx: /\b(falta|faltas|quebra de caixa|sobra)\b/, rota: 'retaguarda', aba: 'faltas', perm: ['retaguarda.faltas.lancar'],
        passos: ['Abra Menu › Retaguarda Financeira › Faltas de Caixa.', 'Clique em “+ Lançar falta”.', 'Informe data, loja, operador responsável, liderança, tipo (Falta/Sobra) e valor.', 'Todo primeiro lançamento entra como “Em análise”; a justificativa ajuda o Financeiro.', 'Clique em Salvar.'], alvo: { sel: '[data-a="rt-ft-nova"]', texto: 'Lançar falta' } },
      { id: 'viagem', titulo: 'Solicitar um adiantamento de viagem', rx: /\b(viagem|viagens|adiantamento|adiantamentos)\b/, rota: 'viagens', perm: ['viagens.solicitar', 'viagens.pagar'],
        passos: ['Abra Menu › Adiantamento de Viagens › Pedidos.', 'Clique em “+ Nova Solicitação de Viagem”.', 'Adicione os colaboradores que vão viajar e escolha o centro de custo.', 'Informe origem, destino, datas de ida e volta; o valor do adiantamento é calculado pelas diárias vigentes.', 'Escreva o motivo e envie: o pedido segue para aprovação.'], alvo: { sel: '[data-a="vg-novo"]', texto: 'Nova' } },
      { id: 'loja', titulo: 'Cadastrar uma nova loja', rx: /\b(cadastr\w*|cria\w*|criar|nova|novo|abrir|abro|inclu\w*|adicion\w*)\b.{0,25}\b(loja|filial)\b/, rota: 'lojas', perm: ['lojas.editar'],
        passos: ['Abra Menu › Gestão de Lojas › Lojas.', 'Clique em “+ Nova loja”.', 'Preencha código, nome, bandeira, tipo, UF/cidade, CNPJ e supervisor/regional.', 'Salve; depois complete adquirentes, despesas fixas, seguros e contrato nas abas da ficha.'], alvo: { sel: '[data-a="lj-nova"]', texto: 'Nova loja' } },
      { id: 'backup', titulo: 'Fazer e conferir o backup', rx: /\b(backup|backups|restaurar|ponto de restauracao)\b/, rota: 'backup', perm: ['backup.exportar'],
        passos: ['Abra Menu › Backup e dados.', 'Veja os pontos de restauração da nuvem e o status do Google Drive.', 'Use “Exportar” para baixar uma cópia ou escolha um ponto de restauração para consultar.', 'Antes de restaurar, confirme a data/hora do ponto — restaurar substitui os dados atuais.'], alvo: { texto: 'Exportar' } },
    ];
    function detectaGuia(q) {
      if (!/^(como|passo a passo|tutorial|me ensine|me ensina|ensine|quero aprender|preciso aprender|qual o passo)\b/.test(q) && !/\b(passo a passo|tutorial)\b/.test(q)) return null;
      if (/^como (eu )?(vejo|acesso|abro|chego|encontro|consulto)\b/.test(q)) return null; /* navegação da v15.17 */
      return GUIAS.find(g => g.rx.test(q)) || null;
    }
    function respGuia(g) {
      if (g.sensivel) { const s = SENSIVEIS[g.sensivel]; if (!podeAlgum(h, s.perms)) return bloqueio(g.sensivel, false); }
      let ok = true;
      if (g.rota) { try { ok = !!h.moduloLiberado(g.rota, g.aba || null); } catch { ok = false; } }
      if (!ok || (g.perm && g.perm.length && !podeAlgum(h, g.perm))) return R('bloqueado', { titulo: 'Sem acesso a essa tela', linhas: [`Seu perfil não abre o que é preciso para “${g.titulo}”.`, 'Se precisar dela, peça a liberação ao Master (Gestão de Acessos › Permissões).'] });
      const r = R('guia', { titulo: g.titulo, guia: { id: g.id, passos: g.passos.slice(), alvo: g.alvo, rota: g.rota, aba: g.aba || null } });
      r.linhas.push('Passo a passo:');
      if (g.rota) r.acoes.push({ rotulo: 'Levar até a tela e destacar', guiaId: g.id, primaria: true, alvo: g.alvo, destino: { tipo: 'tela', rota: g.rota, aba: g.aba || undefined } });
      else r.acoes.push({ rotulo: 'Destacar nesta tela', guiaId: g.id, primaria: true, alvo: g.alvo, destino: null });
      r.avisos.push('O botão só leva até a tela e acende o campo certo — quem clica e confirma é você.');
      return r;
    }

    /* ---------------------------------------------------------------- v15.19 · cruzamentos gerenciais (CTO × Faturamento · Risco Operacional · Adquirentes/POS) ---------------------------------------------------------------- */
    /* Só com h.exec.v19() (o painel entrega com o recurso gestao_v1519 ligado). Mesma regra de sempre: função pura sobre linhas já carregadas (h.exec.dados19), sem rede, sem gravar. */
    const v19 = () => { try { return !!(h.exec && h.exec.v19 && h.exec.v19()); } catch { return false; } };
    const EX_CTO_FAROL = { ok: 12, warn: 18 }; /* % do faturamento médio: até 12 verde · até 18 âmbar · acima vermelho — padrão do assistente (o painel não define faixa) */
    const exPct = n => n == null ? '—' : n.toFixed(1).replace('.', ',') + '%';
    const tomCto = p => p == null ? 'neutral' : p <= EX_CTO_FAROL.ok ? 'ok' : p <= EX_CTO_FAROL.warn ? 'warn' : 'bad';
    const dados19 = (k, o) => { try { return EXH().dados19(k, o || {}); } catch { return null; } };
    const NAV19 = /\b(onde|aonde|como (eu )?(vejo|acesso|abro|chego|encontro|consulto)|caminho|qual (e )?(o )?(menu|tela|aba)|abrir|abra|ir para|va para|leve|me leve|acessar)\b/;
    const PEDE19 = /\b(quais|qual|liste|listar|lista|listagem|ranking|rank|maior|maiores|menor|menores|piores?|acima|abaixo|mostre|mostrar|resumo|relatorio|tabela|pdf|csv|planilha|cruz\w*|divergenc\w*|exporte|gere|gerar|top)\b/;
    function tipo19(q) {
      if (!v19() || NAV19.test(q) || !PEDE19.test(q)) return null;
      if (/\brisco operacional\b/.test(q) || (/\bdvc\b/.test(q) && /\b(falta|faltas|ranking|risco|loja|lojas)\b/.test(q))) return 'risco';
      if (/\b(adquirentes?|repasses?|pos)\b/.test(q) && /\b(divergenc\w*|repasses?)\b/.test(q) && !/\bcusto de pos\b/.test(q)) return 'adqdiv';
      if (/\b(adquirentes?|pos|maquininhas?|maquinas? de cartao)\b/.test(q) && /\b(resumo|custo|custos|aluguel|lojas?|ranking|por loja)\b/.test(q) && !/\b(sem|faltando|falta|incomplet\w*|cadastr\w*|pendent\w*|tef)\b/.test(q)) return 'adqpos';
      if (/\bcto\b/.test(q) || /\b(ocupacao|custos? de ocupacao)\b/.test(q)) return 'cto';
      return null;
    }
    /** "acima de 15%", "abaixo de 10%", "entre 10% e 20%", "pelo menos 12,5%" (lê a frase bruta: o texto normalizado perde a vírgula decimal). */
    function faixaPct(bruta) {
      const t = String(bruta || '').toLowerCase().replace(/\s+/g, ' '), out = {}, num = s => Number(String(s).replace(/\./g, '').replace(',', '.'));
      let m = /entre\s+(\d+(?:[.,]\d+)?)\s*%?\s+e\s+(\d+(?:[.,]\d+)?)\s*%/.exec(t); if (m) { const a = num(m[1]), b = num(m[2]); out.gte = Math.min(a, b); out.lte = Math.max(a, b); return out; }
      const ops = [['gt', '(?:acima de|maior(?:es)? que|mais de|superior(?:es)? a|>)'], ['gte', '(?:a partir de|pelo menos|no m[ií]nimo|>=)'], ['lt', '(?:abaixo de|menor(?:es)? que|menos de|inferior(?:es)? a|<)'], ['lte', '(?:at[ée]|no m[aá]ximo|<=)']];
      for (const [op, rx] of ops) { const r = new RegExp('(?:^|[^a-zà-ú>])' + rx + '\\s*(\\d+(?:[.,]\\d+)?)\\s*%', 'g'); let x; while ((x = r.exec(t))) out[op] = num(x[1]); }
      return Object.keys(out).length ? out : null;
    }
    function planoLojas19(bruta, q) {
      const lojas = lojasTodas(), ufs = new Set(lojas.map(l => String(l.uf || '').toUpperCase()).filter(Boolean));
      const f = { uf: achaUF(bruta, q, ufs), tipo: exSet(), bandeira: achaBandeira(q), sup: achaSupervisores(q, lojas), cidade: achaCidades(q, lojas), ids: achaCodigos(q, lojas), status: statusLoja(q) };
      TIPOS_LOJA.forEach(([t, rx]) => { if (rx.test(q)) f.tipo.add(t); });
      return { loja: f, cond: {}, faixas: {}, ents: [], q, bruta, neg: {} };
    }
    const lojasDoRecorte = plano => [...porId().values()].filter(l => (plano.loja.status === 'todas' || plano.loja.status === 'inativas' ? true : l.ativa !== false && l.ativa !== 0) && passaLoja(l, plano)).sort(porCodigo);
    function bloqueio19(rotulo, ks) {
      const bl = []; ks.forEach(k => { const a = acessoEnt(k); if (a !== true) bl.push(a); });
      if (!bl.length) return null;
      const aguarde = bl.every(m => /carreg|abra |ainda n/i.test(String(m)));
      return R(aguarde ? 'aguarde' : 'bloqueado', { titulo: aguarde ? 'Carregando' : 'Sem permissão', linhas: [`${rotulo}: ${[...new Set(bl)].join('; ')}.`].concat(aguarde ? [] : ['Se você precisa dessa consulta, peça a liberação ao Master (Gestão de Acessos).']) });
    }
    function limiteTop(q) { const m = /\btop\s*(\d{1,3})\b|\bas\s+(\d{1,3})\s+(?:lojas|maiores|piores|principais)\b|\bos\s+(\d{1,3})\s+(?:maiores|piores|principais)\b/.exec(q); const n = m ? Number(m[1] || m[2] || m[3]) : 0; return n > 0 ? Math.min(n, 200) : 0; }
    function finalizaTabela19(t, extra) {
      t.total = t.linhas.length;
      const trunc = t.linhas.length > EX_MAX_EXPORTA; if (trunc) { t.linhas = t.linhas.slice(0, EX_MAX_EXPORTA); t.tons = t.tons.slice(0, EX_MAX_EXPORTA); t.chaves = t.chaves.slice(0, EX_MAX_EXPORTA); }
      const r = R('tabela', { titulo: t.titulo, tabela: t });
      r.linhas.push(t.total ? `${plural(t.total, 'linha', 'linhas')} — ${extra && extra.resumo ? extra.resumo : t.titulo}.${t.filtros.filter(f => !/^Obs\./.test(f)).length ? ' Filtros: ' + t.filtros.filter(f => !/^Obs\./.test(f)).join(' · ') + '.' : ''}` : 'Nenhum registro com esses filtros' + (t.filtros.length ? ': ' + t.filtros.filter(f => !/^Obs\./.test(f)).join(' · ') : '') + '.');
      if (trunc) r.avisos.push(`Mostrando só os primeiros ${EX_MAX_EXPORTA} registros (de ${t.total}); refine os filtros.`);
      (extra && extra.avisos || []).forEach(a => r.avisos.push(a));
      r.avisos.push('Calculado no seu navegador com os dados já carregados — nenhuma consulta ao banco. O PDF A4 colorido e o CSV saem exatamente como a tabela está na tela.');
      return r;
    }
    const novaTabela19 = (titulo, entidade, cab, kinds, filtros) => ({ linhas: [], tons: [], chaves: [], kinds, cab, filtros: filtros || [], ordem: '', total: 0, entidade, titulo });
    const push19 = (t, cols, tons, ch) => { t.linhas.push(cols); t.tons.push(tons); t.chaves.push(ch); };

    function respCto19(bruta, q) {
      const b = bloqueio19('CTO × Faturamento', ['cto']); if (b) return b;
      const plano = planoLojas19(bruta, q), pct = faixaPct(bruta), top = limiteTop(q);
      const rows = dados19('cto'); if (!rows) return R('erro', { titulo: 'Não consegui calcular', linhas: ['Os dados de ocupação não estão disponíveis agora.'] });
      const L = porId(), porLoja = new Map(rows.map(r => [r.lojaId, r]));
      const filtros = [...filtrosLojaTxt(plano)]; if (pct) filtros.push('CTO (ocupação) ' + exFaixaTxt(pct, n => exPct(n)) + ' do faturamento médio');
      if (top) filtros.push(`Só as ${top} primeiras`);
      const t = novaTabela19('CTO × Faturamento (ocupação das lojas)', 'cto', ['Código', 'Loja', 'UF', 'Faturamento médio (R$)', 'Ocupação (R$)', 'CTO ÷ faturamento', 'Aluguel de POS (R$)', 'CTO c/ POS ÷ faturamento'], ['txt', 'txt', 'txt', 'num', 'num', 'num', 'num', 'num'], filtros);
      const linhas = [];
      lojasDoRecorte(plano).forEach(l => {
        const r = porLoja.get(l.id); if (!r || r.ocup == null) return;
        const fat = Number(r.fat) || 0, ocup = Number(r.ocup) || 0, pos = Number(r.pos) || 0, p = fat > 0 ? ocup / fat * 100 : null, pp = fat > 0 ? (ocup + pos) / fat * 100 : null;
        if (pct && (p == null || !exFaixaOk(p, pct))) return;
        linhas.push({ l, fat, ocup, pos, p, pp });
      });
      linhas.sort((a, b) => (b.p == null ? -1 : b.p) - (a.p == null ? -1 : a.p) || porCodigo(a.l, b.l));
      (top ? linhas.slice(0, top) : linhas).forEach(x => push19(t, [codLoja(x.l), x.l.nome || '', x.l.uf || '', x.fat ? exBrl(x.fat) : 'sem faturamento', exBrl(x.ocup), exPct(x.p), exBrl(x.pos), exPct(x.pp)],
        [null, null, null, null, null, x.p == null ? cel('sem faturamento', 'neutral') : cel(exPct(x.p), tomCto(x.p)), null, x.pp == null ? null : cel(exPct(x.pp), tomCto(x.pp))], [codLoja(x.l), x.l.nome || '', x.l.uf || '', x.fat, x.ocup, x.p == null ? -1 : x.p, x.pos, x.pp == null ? -1 : x.pp]));
      t.ordem = 'CTO % (maior primeiro)';
      const comFat = linhas.filter(x => x.p != null), sf = comFat.reduce((a, x) => a + x.fat, 0), so = comFat.reduce((a, x) => a + x.ocup, 0), vermelhas = comFat.filter(x => tomCto(x.p) === 'bad').length;
      return finalizaTabela19(t, { resumo: comFat.length ? `CTO médio da rede (nas lojas listadas com faturamento): ${exPct(sf ? so / sf * 100 : null)} · ${plural(vermelhas, 'loja acima de ' + EX_CTO_FAROL.warn + '%', 'lojas acima de ' + EX_CTO_FAROL.warn + '%')}` : 'sem faturamento médio cadastrado nas lojas listadas',
        avisos: [`CTO % = custos de ocupação (aluguel, condomínio, fundo de promoção, IPTU e taxas, água e energia — ficha da loja e contrato do Módulo 3) ÷ faturamento médio mensal da loja. A coluna “CTO c/ POS” soma também o aluguel de POS, como na tela Gestão de Lojas › KPIs.`,
          `Farol padrão do assistente (o painel não define faixa): verde até ${EX_CTO_FAROL.ok}% · âmbar até ${EX_CTO_FAROL.warn}% · vermelho acima. Lojas sem faturamento médio cadastrado aparecem sem percentual.`] });
    }

    function respRisco19(bruta, q) {
      const b = bloqueio19('Risco Operacional', ['faltas', 'ieo', 'dvc']); if (b) return b;
      const plano = planoLojas19(bruta, q), per = achaPeriodo(q, false) || { de: exISO(new Date(hoje().getFullYear(), hoje().getMonth(), 1)), ate: exISO(hoje()), rot: 'mês atual', mes: exISO(hoje()).slice(0, 7) };
      const dentro = d => d && d >= per.de && d <= per.ate, top = limiteTop(q), risco = /\brisco\b/.test(q);
      const falt = (dados19('faltas') || dadosDe('faltas', { cond: {}, faixas: {}, loja: plano.loja })).filter(r => r.tipo !== 'Sobra' && dentro(r.data));
      const dvc = (dados19('dvc') || []).filter(r => dentro(r.data));
      const ieo = dadosDe('ieo', { cond: { ieo: { periodo: per } }, faixas: {}, loja: plano.loja }), ieoPor = new Map(ieo.map(r => [r.lojaId, r]));
      const F = new Map(), D = new Map(), ficha = (m, id) => { if (!m.has(id)) m.set(id, { n: 0, v: 0, erro: 0 }); return m.get(id); };
      falt.forEach(r => { const x = ficha(F, r.lojaId); x.n++; x.v += Number(r.valor) || 0; });
      dvc.forEach(r => { const x = ficha(D, r.lojaId); x.n++; x.v += Number(r.valor) || 0; if (r.erro) x.erro++; });
      const linhas = lojasDoRecorte(plano).map(l => { const f = F.get(l.id) || { n: 0, v: 0 }, d = D.get(l.id) || { n: 0, v: 0, erro: 0 }, i = ieoPor.get(l.id) || null; return { l, f, d, i, perda: i ? Math.max(0, 100 - (Number(i.pontos) || 0)) : 0 }; });
      const mx = k => Math.max(0, ...linhas.map(x => k(x))) || 1, mf = mx(x => x.f.v), md = mx(x => x.d.v), mi = mx(x => x.perda);
      linhas.forEach(x => { x.score = Math.round((0.4 * x.f.v / mf + 0.3 * x.d.v / md + 0.3 * x.perda / mi) * 100); });
      const ativas = linhas.filter(x => x.f.n || x.d.n || (x.i && x.i.zona !== 'verde'));
      ativas.sort(risco ? (a, b) => b.score - a.score || porCodigo(a.l, b.l) : (a, b) => (b.f.v + b.d.v) - (a.f.v + a.d.v) || porCodigo(a.l, b.l));
      const lista = top ? ativas.slice(0, top) : ativas;
      const classe = s => s >= 66 ? ['Alto', 'bad'] : s >= 33 ? ['Médio', 'warn'] : ['Baixo', 'ok'];
      const filtros = [...filtrosLojaTxt(plano), 'Período de faltas e DVC: ' + per.rot, 'IEO do ciclo ' + per.mes]; if (top) filtros.push(`Só as ${top} primeiras`);
      const t = novaTabela19(risco ? 'Risco Operacional Consolidado (faltas × DVC × IEO)' : 'Faltas de caixa e DVC por loja', 'risco', ['Código', 'Loja', 'UF', 'Faltas (nº)', 'Faltas (R$)', 'DVC (nº)', 'DVC (R$)', 'DVC por erro operacional (nº)', 'IEO · pontos', 'IEO · zona', 'Risco (0–100)', 'Nível'], ['txt', 'txt', 'txt', 'num', 'num', 'num', 'num', 'num', 'num', 'txt', 'num', 'txt'], filtros);
      lista.forEach(x => { const [nv, tom] = classe(x.score), z = x.i ? x.i.zona : null;
        push19(t, [codLoja(x.l), x.l.nome || '', x.l.uf || '', String(x.f.n), exBrl(x.f.v), String(x.d.n), exBrl(x.d.v), String(x.d.erro || 0), x.i ? String(x.i.pontos).replace('.', ',') : '—', z ? EX_ZONA_CT[z] : '—', String(x.score), nv],
          [null, null, null, null, x.f.v ? cel(exBrl(x.f.v), 'warn') : null, null, x.d.v ? cel(exBrl(x.d.v), 'warn') : null, x.d.erro ? cel(String(x.d.erro), 'bad') : null, null, z ? cel(EX_ZONA_CT[z], EX_TOM[z]) : null, cel(String(x.score), tom), cel(nv, tom)],
          [codLoja(x.l), x.l.nome || '', x.l.uf || '', x.f.n, x.f.v, x.d.n, x.d.v, x.d.erro || 0, x.i ? Number(x.i.pontos) : -1, z ? gravidade(z) : 9, x.score, x.score]); });
      t.ordem = risco ? 'Risco (maior primeiro)' : 'Faltas + DVC em R$ (maior primeiro)';
      const tf = lista.reduce((a, x) => a + x.f.v, 0), td = lista.reduce((a, x) => a + x.d.v, 0);
      return finalizaTabela19(t, { resumo: `faltas de ${exBrl(tf)} e DVC de ${exBrl(td)} em ${per.rot}`,
        avisos: ['Faltas = faltas de caixa lançadas (sobras não entram) · DVC = devoluções de venda (Retaguarda de Loja) · IEO = Índice de Eficiência Operacional do ciclo.',
          'O “Risco 0–100” é uma ordenação do assistente, não um índice oficial do painel: 40% valor das faltas + 30% valor dos DVC + 30% pontos perdidos no IEO (100 − pontos), cada parte relativa ao pior caso entre as lojas listadas. Alto ≥ 66 · Médio ≥ 33.',
          'Só entram lojas com falta/DVC no período ou fora da Zona Verde do IEO. Padrão: mês atual — diga “últimos 3 meses” ou “este ano” para ampliar.'] });
    }

    function respAdqPos19(bruta, q) {
      const b = bloqueio19('Adquirentes e POS', ['adqpos']); if (b) return b;
      const plano = planoLojas19(bruta, q), d = dados19('adqpos'); if (!d) return R('erro', { titulo: 'Não consegui calcular', linhas: ['Os dados de adquirentes não estão disponíveis agora.'] });
      const top = limiteTop(q), L = porId(), ok = new Set(lojasDoRecorte(plano).map(l => l.id));
      const t = novaTabela19('Adquirentes e custo de POS por loja', 'adqpos', ['Código', 'Loja', 'UF', 'Adquirentes', 'POS (nº)', 'Custo de POS/mês (R$)', 'POS sem valor (nº)'], ['txt', 'txt', 'txt', 'txt', 'num', 'num', 'num'], [...filtrosLojaTxt(plano)].concat(top ? [`Só as ${top} primeiras`] : []));
      const gs = (d.grupos || []).filter(g => ok.has(g.lojaId)).sort((a, b) => b.custo - a.custo || exCmp(a.codigo, b.codigo));
      (top ? gs.slice(0, top) : gs).forEach(g => { const l = L.get(g.lojaId) || { codigo: g.codigo, nome: g.loja, uf: '' }, adqs = [...new Set((g.linhas || []).map(x => x.adquirente))].join(', ');
        push19(t, [codLoja(l) || String(g.codigo || ''), l.nome || g.loja || '', l.uf || '', adqs || '—', String(g.qtd || 0), exBrl(g.custo), String(g.semValor || 0)], [null, null, null, null, null, null, g.semValor ? cel(String(g.semValor), 'warn') : null], [codLoja(l) || String(g.codigo || ''), l.nome || g.loja || '', l.uf || '', adqs, g.qtd || 0, g.custo || 0, g.semValor || 0]); });
      t.ordem = 'Custo de POS (maior primeiro)';
      const tq = gs.reduce((a, g) => a + (g.qtd || 0), 0), tc = gs.reduce((a, g) => a + (g.custo || 0), 0), por = (d.adqs || []).slice(0, 5).map(a => `${a.adquirente}: ${a.qtd} POS · ${exBrl(a.custo)}`).join(' · ');
      return finalizaTabela19(t, { resumo: `${plural(tq, 'POS', 'POS')} em ${plural(gs.length, 'loja', 'lojas')}, ${exBrl(tc)} por mês${por ? ' · por adquirente: ' + por : ''}`,
        avisos: ['Custo de POS = aluguel mensal das máquinas (exceção no EC da loja ou padrão da Regra de Taxa). POS “sem valor” = máquina sem aluguel definido: o custo dela não entra na soma.', 'Para ver as divergências de repasse do mês, peça “Divergências de repasse no mês”.'] });
    }

    function respAdqDiv19(bruta, q) {
      const b = bloqueio19('Auditoria de Adquirentes', ['adqdiv']); if (b) return b;
      const plano = planoLojas19(bruta, q), per = achaPeriodo(q, false), d = dados19('adqdiv', per && /^\d{4}-\d{2}$/.test(per.mes) && (/\//.test(per.rot) || per.rot === 'mês passado') ? { mes: per.mes } : {}); /* “no mês”/“este mês” = o último mês auditado; só mês citado por nome ou “mês passado” força o ciclo */
      if (!d) return R('erro', { titulo: 'Não consegui calcular', linhas: ['A auditoria de adquirentes não está disponível agora.'] });
      if (d.ausente) return R('aguarde', { titulo: 'Mês sem auditoria', linhas: [`Não há Auditoria de Adquirentes processada para ${d.mesPedido}.${d.meses && d.meses.length ? ' Meses disponíveis: ' + d.meses.join(', ') + '.' : ''}`] });
      if (!d.mes) return R('aguarde', { titulo: 'Sem auditoria processada', linhas: ['Nenhum mês da Auditoria de Adquirentes foi processado ainda (Conciliação de Meios de Pagamento › Auditoria de Adquirentes).'] });
      const Lm = porId(), recorte = [plano.loja.uf, plano.loja.tipo, plano.loja.bandeira, plano.loja.sup, plano.loja.cidade, plano.loja.ids].some(x => x && x.size) || plano.loja.status === 'inativas';
      const filtros = [...filtrosLojaTxt(plano), 'Mês da auditoria: ' + d.mes];
      const t = novaTabela19('Divergências de repasse · ' + d.mes, 'adqdiv', ['Adquirente', 'Tipo', 'Loja / abrangência', 'Ocorrências', 'Diferença (R$)'], ['txt', 'txt', 'txt', 'num', 'num'], filtros);
      const G = new Map();
      (d.excecoes || []).forEach(e => { const l = e.lojaId ? Lm.get(e.lojaId) : null; if (recorte && !(l && passaLoja(l, plano))) return;
        const onde = l ? rLoja(l) : String(e.lojaTxt || '—'), k = `${onde}|${e.adq || '—'}|${e.t}`, x = G.get(k) || { onde, adq: String(e.adq || '—'), t: e.t === 'repasse' ? 'Repasse não creditado' : 'Taxa / valor creditado menor', n: 0, dif: 0 }; x.n++; x.dif += Number(e.dif) || 0; G.set(k, x); });
      [...G.values()].sort((a, b) => b.dif - a.dif).forEach(x => push19(t, [x.adq, x.t, x.onde, String(x.n), exBrl(x.dif)], [null, cel(x.t, x.t === 'Repasse não creditado' ? 'bad' : 'warn'), null, null, cel(exBrl(x.dif), x.t === 'Repasse não creditado' ? 'bad' : 'warn')], [x.adq, x.t, x.onde, x.n, x.dif]));
      t.ordem = 'Diferença em R$ (maior primeiro)';
      const k = d.kpis || {};
      const extra = [`Mês ${d.mes}: divergência de taxa ${exBrl(k.divergencia)} · não repassado ${exBrl(k.naoRepassado)}${k.bruto ? ' · bruto auditado ' + exBrl(k.bruto) : ''}.`];
      const r = finalizaTabela19(t, { resumo: extra[0], avisos: [`Fonte: auditoria já processada de ${d.mes}${d.meses && d.meses.length > 1 ? ' (meses disponíveis: ' + d.meses.join(', ') + ')' : ''}. Se faltar alguma exceção, a auditoria guarda só as maiores (limite por mês).`] });
      return r;
    }
    function cruz19(bruta, q) {
      const k = tipo19(q); if (!k) return null;
      return k === 'cto' ? respCto19(bruta, q) : k === 'risco' ? respRisco19(bruta, q) : k === 'adqpos' ? respAdqPos19(bruta, q) : respAdqDiv19(bruta, q);
    }

    /* ---------------------------------------------------------------- entrada ---------------------------------------------------------------- */
    /** O guia ("Como faço para…") roda ANTES da trava de dado restrito: ele ensina o caminho, não mostra dado (e a permissão da tela é conferida em respGuia). */
    function guia(q) { if (!ativo()) return null; const g = detectaGuia(q); return g ? respGuia(g) : null; }
    function tentar(bruta, q) {
      if (!ativo()) return null;
      if (/\b(cobr\w*|resumo executivo|resumo gerencial|briefing)\b/.test(q) || /\b(mensagem|texto|recado)\b.{0,25}\b(para|pro|pra|ao|a)\b.{0,25}\b(supervisor|gerente|regional)\b/.test(q)) return respTexto(bruta, q);
      if (v19()) { const c19 = cruz19(bruta, q); if (c19) return c19; } /* v15.19 */
      const a = detectaAcao(bruta, q); if (a) return respAcao(a);
      const p = interpretar(bruta, q);
      if (gatilho(p)) return respConsulta(p);
      return null;
    }
    return { tentar, guia, ativo, cruzar19: bruta => cruz19(bruta, sem(bruta)), interpretar: (b) => interpretar(b, sem(b)), GUIAS: () => GUIAS.map(g => ({ id: g.id, titulo: g.titulo })) };
  }

  /* ==================================================================================================================
     INTERFACE — botão flutuante (canto inferior direito), atalho discreto no topo e painel de conversa.
     Tudo é desenhado com a API do DOM (textContent): nada do que o usuário digita vira HTML.
     ================================================================================================================== */
  const CSS = `
.av-raiz{position:fixed;right:16px;bottom:calc(var(--bn14-h,0px) + env(safe-area-inset-bottom,0px) + 16px);z-index:45;font-family:var(--font-body,'IBM Plex Sans',Arial,sans-serif);color:var(--ink,#151934);}
.av-fab{width:52px;height:52px;border-radius:50%;border:0;cursor:pointer;background:var(--navy,#1B2362);color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;transition:transform .15s;}
.av-fab:hover{transform:scale(1.06);} .av-fab:focus-visible,.av-topbtn:focus-visible,.av-raiz button:focus-visible,.av-raiz input:focus-visible{outline:3px solid var(--accent,#2B6BD6);outline-offset:2px;}
.av-fab svg,.av-topbtn svg{width:24px;height:24px;} .av-fab .av-ponto{position:absolute;top:6px;right:6px;width:11px;height:11px;border-radius:50%;background:var(--warn,#C08A1E);border:2px solid #fff;display:none;}
.av-fab.av-alerta .av-ponto{display:block;}
.av-painel{position:absolute;right:0;bottom:64px;width:min(420px,calc(100vw - 24px));height:min(640px,calc(100vh - 150px));background:var(--panel,#fff);border:1px solid var(--line,#D9DCEA);border-radius:16px;box-shadow:0 14px 40px rgba(10,16,48,.32);display:flex;flex-direction:column;overflow:hidden;}
.av-painel[hidden]{display:none;}
.av-cab{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--navy,#1B2362);color:#fff;} .av-cab b{font-size:14px;display:block;line-height:1.2;} .av-cab small{opacity:.8;font-size:11px;}
.av-cab .av-x{margin-left:auto;background:transparent;border:0;color:#fff;font-size:18px;line-height:1;cursor:pointer;width:34px;height:34px;border-radius:8px;} .av-cab .av-x:hover{background:rgba(255,255,255,.15);}
.av-msgs{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px;background:var(--panel-2,#F4F5FA);}
.av-m{max-width:94%;padding:9px 12px;border-radius:12px;font-size:13px;line-height:1.5;word-wrap:break-word;overflow-wrap:anywhere;}
.av-m.av-eu{align-self:flex-end;background:var(--navy,#1B2362);color:#fff;border-bottom-right-radius:4px;}
.av-m.av-bot{align-self:flex-start;background:var(--panel,#fff);border:1px solid var(--line,#D9DCEA);border-bottom-left-radius:4px;width:94%;}
.av-m h4{margin:0 0 4px;font-size:13px;color:var(--navy,#1B2362);} .av-m p{margin:4px 0;} .av-m .av-aviso{font-size:11.5px;color:var(--ink-soft,#585E7F);margin:6px 0 0;}
.av-lista{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-direction:column;gap:7px;}
.av-item{border:1px solid var(--line,#D9DCEA);border-radius:10px;padding:8px 9px;background:var(--panel-2,#F4F5FA);}
.av-item .av-it{font-weight:600;font-size:12.5px;display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap;}
.av-pend{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;}
.av-btn{font:600 12px/1.2 inherit;font-family:inherit;border:1px solid var(--line,#D9DCEA);background:var(--panel,#fff);color:var(--ink,#151934);border-radius:999px;padding:6px 10px;cursor:pointer;min-height:30px;}
.av-btn:hover{background:var(--accent-soft,#E6EEFB);} .av-btn.av-pri{background:var(--accent,#2B6BD6);border-color:var(--accent,#2B6BD6);color:#fff;} .av-btn.av-pri:hover{filter:brightness(1.08);}
.av-btn.av-warn{background:var(--warn-soft,#FFF1CF);color:var(--warn,#8A5A00);border-color:transparent;} .av-btn.av-bad{background:var(--bad-soft,#FBE0E0);color:var(--bad,#A12020);border-color:transparent;}
.av-acoes{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}
.av-chips{display:flex;gap:6px;flex-wrap:nowrap;overflow-x:auto;padding:8px 10px;border-top:1px solid var(--line,#D9DCEA);background:var(--panel,#fff);scrollbar-width:thin;}
.av-chips .av-btn{white-space:nowrap;flex:none;}
.av-sug{display:flex;flex-direction:column;gap:2px;padding:6px 10px 0;max-height:158px;overflow:auto;background:var(--panel,#fff);border-top:1px solid var(--line,#D9DCEA);}
.av-sug[hidden]{display:none;}
.av-sug-i{all:unset;box-sizing:border-box;cursor:pointer;padding:5px 9px;border-radius:8px;font-size:12.5px;color:var(--ink,#151934);border:1px solid transparent;}
.av-sug-i:hover,.av-sug-i.av-sug-on{background:var(--accent-soft,#E6EEFB);border-color:var(--line,#D9DCEA);} .av-sug-i:focus-visible{outline:2px solid #3A6FD8;outline-offset:1px;}
.av-form{display:flex;gap:6px;padding:8px 10px 6px;background:var(--panel,#fff);border-top:1px solid var(--line,#D9DCEA);}
.av-form input{flex:1;min-width:0;border:1px solid var(--line,#D9DCEA);border-radius:10px;padding:9px 10px;font:13px inherit;font-family:inherit;background:var(--panel,#fff);color:var(--ink,#151934);}
.av-nota{margin:0;padding:0 12px 8px;font-size:10.5px;color:var(--ink-faint,#8E93AE);background:var(--panel,#fff);}
.av-topbtn{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:5px 10px;font:600 12px inherit;font-family:inherit;cursor:pointer;margin-right:8px;}
.av-topbtn:hover{background:rgba(255,255,255,.22);} .av-topbtn svg{width:16px;height:16px;}
.av-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}
.av-digitando{display:inline-flex;gap:3px;} .av-digitando i{width:6px;height:6px;border-radius:50%;background:var(--ink-faint,#8E93AE);animation:avp 1s infinite;} .av-digitando i:nth-child(2){animation-delay:.15s;} .av-digitando i:nth-child(3){animation-delay:.3s;}
@keyframes avp{0%,80%,100%{opacity:.25}40%{opacity:1}}
@media (max-width:768px){.av-painel{position:fixed;left:8px;right:8px;width:auto;bottom:calc(var(--bn14-h,0px) + env(safe-area-inset-bottom,0px) + 78px);height:min(72vh,560px);} .av-topbtn span{display:none;} .av-topbtn{padding:6px;}}
@media (prefers-reduced-motion:reduce){.av-fab{transition:none;} .av-digitando i{animation:none;}}

.av-m.av-tab{width:100%;max-width:100%;}
.av-painel.av-largo{width:min(900px,calc(100vw - 24px));}
.av-busca{width:100%;box-sizing:border-box;margin:6px 0 0;border:1px solid var(--line,#D9DCEA);border-radius:8px;padding:6px 8px;font:12px inherit;font-family:inherit;background:var(--panel,#fff);color:var(--ink,#151934);}
.av-tabela-wrap{overflow:auto;max-height:280px;border:1px solid var(--line,#D9DCEA);border-radius:10px;margin-top:6px;background:var(--panel,#fff);}
.av-tabela{border-collapse:collapse;width:100%;font-size:11.5px;}
.av-tabela th{position:sticky;top:0;background:var(--panel-2,#F4F5FA);text-align:left;padding:0;white-space:nowrap;border-bottom:1px solid var(--line,#D9DCEA);}
.av-tabela th button{all:unset;cursor:pointer;display:block;padding:5px 8px;font-weight:700;font-size:11px;color:var(--ink,#151934);} .av-tabela th button:hover{background:var(--accent-soft,#E6EEFB);} .av-tabela th button:focus-visible{outline:2px solid var(--accent,#2B6BD6);outline-offset:-2px;}
.av-tabela td{padding:4px 8px;border-top:1px solid var(--line-soft,#ECEEF6);white-space:nowrap;} .av-tabela td.av-num,.av-tabela th.av-num button{text-align:right;} .av-tabela td.av-num{font-variant-numeric:tabular-nums;}
.av-pill{display:inline-block;padding:1px 7px;border-radius:999px;font-weight:700;font-size:10.5px;border:1px solid;line-height:1.45;}
.av-pill.av-ok{background:#CDEFD9;color:#0A5430;border-color:#1E9E5A;} .av-pill.av-warn{background:#FFE6A3;color:#5E3B00;border-color:#D99A00;} .av-pill.av-bad{background:#F9CFCF;color:#7F0F0F;border-color:#D33A3A;}
.av-pill.av-info{background:#D2E2FF;color:#0F3478;border-color:#3A6FD8;} .av-pill.av-neutral{background:#E5E8EF;color:#2F3750;border-color:#9AA3B8;} .av-pill.av-navy{background:#1B2262;color:#fff;border-color:#1B2262;}
.av-rodape-tab{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px;} .av-rodape-tab .av-cont{font-size:11px;color:var(--ink-soft,#585E7F);margin-right:auto;}
.av-texto{white-space:pre-wrap;background:var(--panel-2,#F4F5FA);border:1px dashed var(--line,#D9DCEA);border-radius:8px;padding:8px 10px;font-size:12px;max-height:230px;overflow:auto;margin:6px 0 0;}
.av-passos{margin:6px 0 0;padding-left:20px;font-size:12.5px;} .av-passos li{margin:4px 0;}
a.av-btn{text-decoration:none;display:inline-flex;align-items:center;}
.av-destaque{outline:4px solid #C9993A !important;outline-offset:3px !important;border-radius:8px;box-shadow:0 0 0 8px rgba(201,153,58,.28) !important;animation:avd 1.1s ease-in-out 6;}
@keyframes avd{0%,100%{box-shadow:0 0 0 4px rgba(201,153,58,.2)}50%{box-shadow:0 0 0 12px rgba(201,153,58,.4)}}
@media print{.av-raiz,.av-topbtn{display:none !important;}}`;
  const ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.7 8.7 0 0 1-3.6-.8L3 21l1.9-5.1A8.4 8.4 0 1 1 21 11.5z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/></svg>';

  function montar(host, opts = {}) {
    const doc = raiz.document; if (!doc) throw new Error('Assistente Virtual: precisa de um navegador');
    const motor = criarMotor(host), estado = { aberto: false, ocupado: false, historico: [], iaConsentida: false };
    const el = (tag, cls, txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const btn = (rotulo, cls, fn, dica) => { const b = el('button', 'av-btn ' + (cls || ''), rotulo); b.type = 'button'; if (dica) b.title = dica; b.addEventListener('click', fn); return b; };

    const estilo = el('style'); estilo.setAttribute('data-assistente', ''); estilo.textContent = CSS; doc.head.appendChild(estilo);
    const rz = el('div', 'av-raiz'); rz.setAttribute('data-assistente', 'raiz');
    const fab = el('button', 'av-fab'); fab.type = 'button'; fab.setAttribute('aria-label', 'Abrir o Assistente Virtual'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'av-painel'); fab.title = 'Assistente Virtual'; fab.innerHTML = ICONE; fab.appendChild(el('span', 'av-ponto'));
    const painel = el('section', 'av-painel'); painel.id = 'av-painel'; painel.hidden = true; painel.setAttribute('role', 'dialog'); painel.setAttribute('aria-label', 'Assistente Virtual do Painel');
    const cab = el('div', 'av-cab'), tit = el('div'); tit.append(el('b', '', 'Assistente Virtual'), el('small', '', 'Copiloto do Painel · ' + VERSAO));
    const fechar = el('button', 'av-x', '✕'); fechar.type = 'button'; fechar.setAttribute('aria-label', 'Fechar o assistente'); cab.append(tit, fechar);
    const msgs = el('div', 'av-msgs'); msgs.setAttribute('role', 'log'); msgs.setAttribute('aria-live', 'polite'); msgs.tabIndex = 0;
    const chips = el('div', 'av-chips'); chips.setAttribute('aria-label', 'Perguntas sugeridas');
    const form = el('form', 'av-form'), campo = el('input'); campo.type = 'text'; campo.maxLength = 300; campo.placeholder = (host.exec && host.exec.ativo && host.exec.ativo()) ? 'Peça… ex.: liste as lojas de PE com contrato vermelho' : 'Pergunte… ex.: onde vejo o seguro da loja 14?'; campo.setAttribute('aria-label', 'Pergunta ao assistente'); campo.autocomplete = 'off';
    const env = el('button', 'av-btn av-pri', 'Enviar'); env.type = 'submit'; form.append(campo, env);
    const nota = el('p', 'av-nota', 'Respostas calculadas no seu navegador com os dados já carregados — sem consulta extra ao banco. Não mostra salário, PDI, DFC nem CPF. Nada é gravado sem o seu clique em Salvar.');
    const sug = el('div', 'av-sug'); sug.setAttribute('role', 'listbox'); sug.setAttribute('aria-label', 'Sugestões enquanto você digita'); sug.hidden = true; sug.id = 'av-sug';
    painel.append(cab, msgs, chips, sug, form, nota); rz.append(fab, painel); doc.body.appendChild(rz);

    /* ---------- desenho das respostas ---------- */
    function acaoBtn(a) {
      if (a.exec) return btn(a.rotulo, a.primaria ? 'av-pri' : '', () => executar(a.exec), a.dica);
      if (a.guiaId) return btn(a.rotulo, 'av-pri', () => levar(a), a.dica);
      return btn(a.rotulo, a.primaria ? 'av-pri' : '', () => navegar(a.destino), a.dica);
    }
    const EXE = () => (host && host.exec) || null;
    /** Ações assistidas: abre o formulário já preenchido (quem grava é o clique humano em "Salvar"). */
    function executar(acao) {
      let p; try { p = Promise.resolve(EXE().executar(acao)); } catch (e) { p = Promise.resolve({ ok: false, motivo: (e && e.message) || 'Não foi possível abrir o formulário.' }); }
      return p.then(r => { if (r && r.ok === false) { falar(['Não consegui abrir: ' + (r.motivo || 'ação indisponível para o seu perfil.')], 'av-bot'); return r; } (r && r.avisos || []).forEach(t => falar([t])); if (opts.fecharAoNavegar !== false) fecharPainel(); return r || { ok: true }; })
        .catch(e => { falar(['Não consegui abrir: ' + ((e && e.message) || 'erro inesperado.')]); return { ok: false }; });
    }
    function levar(a) {
      let p; try { p = Promise.resolve(EXE().guia(a.guiaId, a.destino, a.alvo)); } catch (e) { p = Promise.resolve({ ok: false, motivo: (e && e.message) || 'Não foi possível abrir a tela.' }); }
      return p.then(r => { if (r && r.ok === false) { falar(['Não consegui levar até a tela: ' + (r.motivo || 'tela indisponível para o seu perfil.')]); return r; } if (r && r.achou === false) falar(['Cheguei na tela, mas não achei o botão para destacar — procure o botão descrito no passo a passo.']); if (opts.fecharAoNavegar !== false) fecharPainel(); return r || { ok: true }; })
        .catch(e => { falar(['Não consegui levar até a tela: ' + ((e && e.message) || 'erro inesperado.')]); return { ok: false }; });
    }
    function copiarTexto(txt, b) {
      const fim = ok => { if (b) { const antes = b.dataset.rot || b.textContent; b.dataset.rot = antes; b.textContent = ok ? 'Copiado ✓' : 'Não consegui copiar'; setTimeout(() => { b.textContent = antes; }, 2200); } };
      const nav = raiz.navigator;
      const antigo = () => { try { const ta = doc.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;'; doc.body.appendChild(ta); ta.select(); const ok = doc.execCommand && doc.execCommand('copy'); ta.remove(); fim(!!ok); } catch { fim(false); } };
      try { if (nav && nav.clipboard && nav.clipboard.writeText) nav.clipboard.writeText(txt).then(() => fim(true), antigo); else antigo(); } catch { antigo(); }
    }
    const numeroOrd = v => typeof v === 'number' ? v : (v === '' || v == null ? -Infinity : v);
    /** Tabela interativa no chat: ordena pelo cabeçalho, filtra pelo campo de busca e exporta EXATAMENTE o que está na tela (PDF A4 com cores de farol ou CSV). */
    function desenhaTabela(m, r) {
      m.classList.add('av-tab');
      const t = r.tabela, est = { col: -1, dir: 1, q: '', lim: 15 }, norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const busca = el('input', 'av-busca'); busca.type = 'search'; busca.placeholder = 'Filtrar nesta tabela…'; busca.setAttribute('aria-label', 'Filtrar a tabela');
      const wrap = el('div', 'av-tabela-wrap'); wrap.tabIndex = 0; wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', 'Tabela: ' + (t.titulo || ''));
      const tab = el('table', 'av-tabela'), thead = el('thead'), tr0 = el('tr'), tbody = el('tbody'); tab.append(thead, tbody); thead.appendChild(tr0); wrap.appendChild(tab);
      const cont = el('span', 'av-cont'); cont.setAttribute('aria-live', 'polite');
      const ths = t.cab.map((c, j) => { const th = el('th', t.kinds[j] === 'num' ? 'av-num' : ''); th.scope = 'col'; th.setAttribute('aria-sort', 'none'); const b = el('button', '', c); b.type = 'button'; b.title = 'Ordenar por ' + c; b.addEventListener('click', () => { est.dir = est.col === j ? -est.dir : 1; est.col = j; est.lim = 15; desenha(); }); th.appendChild(b); tr0.appendChild(th); return th; });
      const vista = () => {
        let ix = t.linhas.map((_, i) => i); if (est.q) { const q = norm(est.q); ix = ix.filter(i => norm(t.linhas[i].join(' ')).includes(q)); }
        if (est.col >= 0) { const j = est.col; ix.sort((a, b) => { const x = numeroOrd((t.chaves[a] || [])[j]), y = numeroOrd((t.chaves[b] || [])[j]); const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR', { numeric: true }); return (c || a - b) * est.dir; }); }
        return ix;
      };
      const maisBtn = btn('Mostrar mais', '', () => { est.lim += 25; desenha(); });
      function desenha() {
        const ix = vista(); tbody.replaceChildren();
        ix.slice(0, est.lim).forEach(i => { const tr = el('tr'); t.linhas[i].forEach((v, j) => { const td = el('td', t.kinds[j] === 'num' ? 'av-num' : ''); const segs = (t.tons[i] || [])[j]; if (segs) segs.forEach(s => td.appendChild(el('span', 'av-pill av-' + s.tom, s.t))); else td.textContent = v; tr.appendChild(td); }); tbody.appendChild(tr); });
        if (!ix.length) { const tr = el('tr'), td = el('td', '', 'Nenhum registro.'); td.colSpan = t.cab.length; tr.appendChild(td); tbody.appendChild(tr); }
        ths.forEach((th, j) => th.setAttribute('aria-sort', j === est.col ? (est.dir > 0 ? 'ascending' : 'descending') : 'none'));
        cont.textContent = `${Math.min(est.lim, ix.length)} de ${ix.length}${ix.length !== t.linhas.length ? ` (filtrado de ${t.linhas.length})` : ''} registro(s)`;
        maisBtn.hidden = ix.length <= est.lim;
      }
      busca.addEventListener('input', () => { est.q = busca.value; est.lim = 15; desenha(); });
      const exportavel = () => { const ix = vista(); return { ...t, linhas: ix.map(i => t.linhas[i]), tons: ix.map(i => t.tons[i]), chaves: ix.map(i => t.chaves[i]), total: ix.length, filtros: t.filtros.concat(est.q ? ['Busca rápida: “' + est.q + '”'] : []), ordem: est.col >= 0 ? `${t.cab[est.col]} ${est.dir > 0 ? '▲ (crescente)' : '▼ (decrescente)'}` : t.ordem }; };
      const saida = (rotulo, fn, ok) => btn(rotulo, 'av-pri', () => { if (!EXE()) return; let p; try { p = Promise.resolve(fn(exportavel())); } catch (e) { p = Promise.reject(e); } p.then(x => { if (x && x.ok === false) falar([x.motivo || 'Não consegui gerar o arquivo.']); else if (ok) falar([ok]); }).catch(e => falar(['Não consegui gerar o arquivo: ' + ((e && e.message) || 'erro inesperado.')])); });
      const bPdf = saida('Gerar PDF A4', x => EXE().pdf(x), ''), bCsv = saida('Baixar CSV', x => EXE().csv(x), '');
      bPdf.setAttribute('data-av-exp', 'pdf'); bCsv.setAttribute('data-av-exp', 'csv');
      const ampliar = btn('Ampliar', '', () => { const g = painel.classList.toggle('av-largo'); ampliar.textContent = g ? 'Reduzir' : 'Ampliar'; });
      const rod = el('div', 'av-rodape-tab'); rod.append(cont, maisBtn, bPdf, bCsv, ampliar);
      m.append(busca, wrap, rod); desenha();
    }
    function navegar(destino) {
      let r; try { r = host.navegar(destino); } catch (e) { r = { ok: false, motivo: (e && e.message) || 'Não foi possível abrir essa tela.' }; }
      if (r && r.ok === false) { falar(['Não consegui abrir: ' + (r.motivo || 'tela indisponível para o seu perfil.')], 'av-bot'); return r; }
      if (opts.fecharAoNavegar !== false) fecharPainel();
      return r || { ok: true };
    }
    function desenhaResposta(r) {
      const m = el('div', 'av-m av-bot'); m.setAttribute('data-av-tipo', r.tipo);
      if (r.titulo) m.appendChild(el('h4', '', r.titulo));
      r.linhas.forEach(t => m.appendChild(el('p', '', t)));
      if (r.tipo === 'tabela' && r.tabela) desenhaTabela(m, r);
      if (r.tipo === 'texto' && r.texto) {
        const pre = el('div', 'av-texto', r.texto); pre.setAttribute('data-av-texto', ''); m.appendChild(pre);
        const ac = el('div', 'av-acoes'); const wa = el('a', 'av-btn av-pri', 'Abrir no WhatsApp'); wa.href = r.wa; wa.target = '_blank'; wa.rel = 'noopener noreferrer'; wa.setAttribute('data-av-wa', ''); ac.appendChild(wa);
        const cp = btn('Copiar texto', '', () => copiarTexto(r.texto, cp)); cp.setAttribute('data-av-copiar', ''); ac.appendChild(cp); m.appendChild(ac);
      }
      if (r.tipo === 'guia' && r.guia) { const ol = el('ol', 'av-passos'); r.guia.passos.forEach(p => ol.appendChild(el('li', '', p))); m.appendChild(ol); }
      (r.blocos || []).forEach(b => {
        if (b.titulo) m.appendChild(el('p', '', b.titulo + ':')).style.fontWeight = '600';
        const ul = el('ul', 'av-lista'); let mostrados = 0; const LIM = 20;
        const itens = b.itens || [];
        const fatia = (de, ate) => itens.slice(de, ate).forEach(i => {
          const li = el('li', 'av-item'), it = el('div', 'av-it'); it.appendChild(el('span', '', i.texto));
          const dir = el('span'); (i.acoes || []).forEach(a => dir.appendChild(acaoBtn(a))); it.appendChild(dir); li.appendChild(it);
          if (i.pend && i.pend.length) { const pe = el('div', 'av-pend'); i.pend.forEach(p => pe.appendChild(btn(p.rotulo, p.tipo === 'cnpj' || p.tipo === 'apolice' ? 'av-bad' : 'av-warn', () => navegar(p.destino), 'Abrir a tela onde isso se resolve'))); li.appendChild(pe); }
          if (i.pergunta) li.appendChild(btn('Ver lojas', '', () => perguntar(i.pergunta)));
          ul.appendChild(li); mostrados++;
        });
        fatia(0, LIM); m.appendChild(ul);
        if (itens.length > LIM) { const mais = btn(`Mostrar mais ${itens.length - LIM}`, '', () => { fatia(LIM, itens.length); mais.remove(); rolar(); }); mais.style.marginTop = '8px'; m.appendChild(mais); }
        if (b.resto) m.appendChild(el('p', 'av-aviso', `…e mais ${b.resto}. Abra a tela para ver tudo.`));
      });
      if (r.acoes && r.acoes.length) { const ac = el('div', 'av-acoes'); r.acoes.forEach(a => ac.appendChild(acaoBtn(a))); m.appendChild(ac); }
      (r.avisos || []).forEach(t => m.appendChild(el('p', 'av-aviso', t)));
      if (r.tipo === 'naoentendi' || r.tipo === 'ajuda') { const ac = el('div', 'av-acoes'); motor.chips().slice(0, 4).forEach(c => ac.appendChild(btn(c, '', () => perguntar(c)))); m.appendChild(ac); }
      msgs.appendChild(m); rolar();
      if (r.tipo === 'acao' && r.autoExecutar && r.acao && EXE()) setTimeout(() => executar(r.acao), 0);
      return m;
    }
    function falar(linhas, cls) { const m = el('div', 'av-m ' + (cls || 'av-bot')); linhas.forEach(t => m.appendChild(el('p', '', t))); msgs.appendChild(m); rolar(); return m; }
    function rolar() { msgs.scrollTop = msgs.scrollHeight; }
    function desenhaChips() { chips.replaceChildren(...motor.chips().map(c => btn(c, '', () => perguntar(c)))); }

    /* ---------- IA opcional: só com consentimento e só com metadados permitidos ---------- */
    async function viaIA(pergunta, balao) {
      if (!host.ia) return;
      const ctx = motor.contextoParaIA(pergunta);
      if (!estado.iaConsentida) {
        const aviso = el('div', 'av-m av-bot'); aviso.append(el('h4', '', 'Usar a IA configurada?'),
          el('p', '', 'Essa pergunta não bate com os comandos do painel. Posso enviá-la à IA configurada em Configurações · Integrações. Seriam enviados SÓ: a pergunta (com CPF, CNPJ, e-mail e telefone ocultos), o nome das telas que você pode abrir e contagens de cadastros — nenhum nome de pessoa, salário, PDI, DFC ou CPF.'));
        const ac = el('div', 'av-acoes'); ac.append(btn('Enviar à IA', 'av-pri', () => { estado.iaConsentida = true; aviso.remove(); viaIA(pergunta); }), btn('Não enviar', '', () => { aviso.remove(); falar(['Tudo bem, não enviei nada.']); })); aviso.appendChild(ac);
        msgs.appendChild(aviso); rolar(); return;
      }
      const esp = el('div', 'av-m av-bot'); const d = el('span', 'av-digitando'); d.append(el('i'), el('i'), el('i')); esp.append(d); msgs.appendChild(esp); rolar();
      try {
        const r = await host.ia(ctx); esp.remove();
        const m = falar([String((r && r.texto) || 'A IA não devolveu texto.')]); m.appendChild(el('p', 'av-aviso', 'Resposta da IA — confira antes de agir. Enviado: pergunta com dados pessoais ocultos, telas permitidas e contagens.'));
      } catch (e) { esp.remove(); falar([(e && e.message) || 'Não foi possível consultar a IA agora.']); }
    }

    function perguntar(texto) {
      const t = String(texto == null ? campo.value : texto).trim(); if (!t) return;
      if (!estado.aberto) abrirPainel();
      campo.value = ''; sugItens = []; sugIx = -1; desenhaSug(); msgs.appendChild(el('div', 'av-m av-eu', t)); estado.historico.push({ eu: t });
      let r; try { r = motor.responder(t); } catch (e) { r = { tipo: 'erro', titulo: 'Não consegui responder', linhas: ['Algo deu errado ao montar a resposta. Tente de novo.'], blocos: [], acoes: [], avisos: [] }; try { console.warn('[assistente]', e); } catch { /* sem console */ } }
      const m = desenhaResposta(r); estado.historico.push({ bot: r.tipo });
      if (r.tipo === 'ia') viaIA(t, m);
      return r;
    }

    /* ---------- abrir / fechar ---------- */
    function abrirPainel() {
      if (estado.aberto) return; estado.aberto = true; painel.hidden = false; fab.setAttribute('aria-expanded', 'true'); fab.setAttribute('aria-label', 'Fechar o Assistente Virtual');
      if (!msgs.childElementCount) { const ex = motor.exec && motor.exec.ativo(); falar([ex ? 'Oi! Eu acho informações no painel, monto tabelas e relatórios (PDF A4 e CSV), abro formulários já preenchidos para você conferir, escrevo cobranças e resumos para WhatsApp e ensino o passo a passo. Escolha uma sugestão abaixo ou escreva o seu pedido.' : 'Oi! Eu ajudo a achar informações no painel, listar cadastros incompletos das lojas e conferir pendências. Escolha uma pergunta abaixo ou escreva a sua.']); }
      desenhaChips(); campo.focus();
    }
    function fecharPainel(devolverFoco) { if (!estado.aberto) return; estado.aberto = false; painel.hidden = true; fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-label', 'Abrir o Assistente Virtual'); if (devolverFoco) fab.focus(); }
    const alternar = () => estado.aberto ? fecharPainel(true) : abrirPainel();
    fab.addEventListener('click', alternar); fechar.addEventListener('click', () => fecharPainel(true));
    /* v15.19 · autocomplete: só aparece com h.exec.auto() (o motor devolve [] sem ele). Setas/Tab/Enter escolhem, Esc fecha só a lista, clique preenche o campo — quem envia é sempre você. */
    let sugItens = [], sugIx = -1;
    function desenhaSug() {
      sug.replaceChildren();
      if (!sugItens.length) { sug.hidden = true; campo.removeAttribute('aria-activedescendant'); campo.setAttribute('aria-expanded', 'false'); return; }
      sugItens.forEach((s, i) => { const b = el('button', 'av-sug-i' + (i === sugIx ? ' av-sug-on' : ''), s.rotulo || s.texto); b.type = 'button'; b.id = 'av-sug-' + i; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(i === sugIx)); b.setAttribute('data-sug', s.tipo || 'comando'); b.title = s.texto;
        b.addEventListener('mousedown', ev => ev.preventDefault()); b.addEventListener('click', () => aceitaSug(i)); sug.appendChild(b); });
      sug.hidden = false; campo.setAttribute('aria-expanded', 'true'); if (sugIx >= 0) campo.setAttribute('aria-activedescendant', 'av-sug-' + sugIx); else campo.removeAttribute('aria-activedescendant');
    }
    function atualizaSug() { let l = []; try { l = motor.sugerir ? motor.sugerir(campo.value) : []; } catch { l = []; } sugItens = l; sugIx = -1; desenhaSug(); }
    function aceitaSug(i) { const s = sugItens[i]; if (!s) return; campo.value = s.texto; sugItens = []; sugIx = -1; desenhaSug(); campo.focus(); }
    campo.setAttribute('aria-controls', 'av-sug'); campo.setAttribute('aria-autocomplete', 'list'); campo.setAttribute('aria-expanded', 'false');
    campo.addEventListener('input', atualizaSug);
    campo.addEventListener('keydown', ev => {
      if (!sugItens.length) return;
      if (ev.key === 'ArrowDown') { ev.preventDefault(); sugIx = (sugIx + 1) % sugItens.length; desenhaSug(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); sugIx = (sugIx - 1 + sugItens.length) % sugItens.length; desenhaSug(); }
      else if ((ev.key === 'Enter' || ev.key === 'Tab') && sugIx >= 0) { ev.preventDefault(); aceitaSug(sugIx); }
      else if (ev.key === 'Escape') { ev.stopPropagation(); sugItens = []; sugIx = -1; desenhaSug(); }
    });
    campo.addEventListener('blur', () => setTimeout(() => { sugItens = []; sugIx = -1; desenhaSug(); }, 150));
    form.addEventListener('submit', e => { e.preventDefault(); perguntar(); });
    const onKey = e => { if (e.key === 'Escape' && estado.aberto && rz.contains(doc.activeElement)) { if (!sug.hidden) return; e.stopPropagation(); fecharPainel(true); } };
    doc.addEventListener('keydown', onKey, true);

    /* ---------- atalho discreto no topo (a barra é redesenhada pelo painel: o observador recoloca o botão) ---------- */
    let topo = null, obs = null;
    function garantirTopo() {
      const barra = doc.getElementById('topbar'); if (!barra) return;
      if (topo && barra.contains(topo)) return;
      const ref = barra.querySelector('.topright'); if (!ref || !ref.parentNode) return;
      topo = el('button', 'av-topbtn'); topo.type = 'button'; topo.setAttribute('aria-label', 'Abrir o Assistente Virtual'); topo.title = 'Assistente Virtual'; topo.innerHTML = ICONE; topo.appendChild(el('span', '', 'Assistente'));
      topo.addEventListener('click', alternar); ref.parentNode.insertBefore(topo, ref);
    }
    try { garantirTopo(); const barra = doc.getElementById('topbar'); if (barra && raiz.MutationObserver) { let ag = false; obs = new raiz.MutationObserver(() => { if (ag) return; ag = true; raiz.requestAnimationFrame(() => { ag = false; garantirTopo(); }); }); obs.observe(barra, { childList: true, subtree: true }); } } catch { /* o botão flutuante basta */ }

    function destruir() { try { obs && obs.disconnect(); } catch { /* ok */ } doc.removeEventListener('keydown', onKey, true); rz.remove(); estilo.remove(); if (topo) topo.remove(); }
    return { motor, perguntar, abrir: abrirPainel, fechar: fecharPainel, alternar, destruir, estado, elementos: { raiz: rz, fab, painel, msgs, campo, chips, topo: () => topo } };
  }

  let ativo = null;
  API.iniciar = function (host, opts) { if (ativo) { try { ativo.destruir(); } catch { /* recomeça */ } } ativo = montar(host, opts); return ativo; };
  API.destruir = function () { if (ativo) { try { ativo.destruir(); } catch { /* ok */ } ativo = null; } };
  API.instancia = () => ativo;
  API.montar = montar;

  raiz.AssistenteVirtual = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
