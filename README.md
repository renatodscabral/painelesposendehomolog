# Painel de Gestão Esposende · Netlify + Netlify Database (Postgres)

Versão v14.9 (código interno v14.19.2 · recurso `gestao_v1419`); o selo atual do painel é **v15.16** (Off-load para o Google Drive pessoal — anexos de Contratos/Apólices, Viagens e termos da Retaguarda e cópias dos backups saem do Postgres, que guarda só o ID e o link, com fallback silencioso e compatibilidade com os anexos antigos — e corte máximo de consumo de créditos do Netlify: cron das notificações 288→60 execuções/dia, polling de 45 s e zero com a aba oculta, `ETag`/`304` nas leituras, purga de 3 dias do log de mudanças e cache estático longo; 16 arquivos de `netlify/`, o painel e o script do Google — `fcx.html` e `contabilidade*.html` byte a byte iguais; antes, a v15.15 — Identidade Visual Esposende com a paleta oficial e seletor de temas por usuário/empresa, troca obrigatória de senha a cada X dias (política do Master, carimbo do servidor), HEIC/WebP convertidos para JPEG nos anexos, carga de planilhas estável e pente-fino de layout/impressão em 4 resoluções; só 4 arquivos de `netlify/` (senha) e o painel — `fcx.html` e `contabilidade*.html` byte a byte iguais; antes, a v15.14 — Aplicativo mobile PWA para iPhone e Android: manifesto, ícones oficiais e service worker Network-First só da casca (nunca `/api/*`), barra inferior no celular conforme as permissões, câmera/arquivo nos comprovantes de Viagens e Retaguarda e aviso de instalação; Desktop sem nenhuma alteração; só o painel e arquivos novos em `public/` — `netlify/`, `fcx.html` e `contabilidade*.html` byte a byte iguais; antes, a v15.13 — Compliance e Auditoria de Comprovantes no Adiantamento de Viagens: trava global de comprovantes duplicados (hash, nº do cupom/chave de acesso, CNPJ+data+valor) com a viagem anterior no alerta, Políticas de Viagem (Liberado Total × Restrito) em Parâmetros de Viagem, vínculo da política no cadastro do RH e crítica automática na Prestação de Contas; só o painel muda — `netlify/`, `fcx.html` e `contabilidade*.html` byte a byte iguais; antes, a v15.12 — Motor de Consulta Automática de Inscrição Estadual (IE) e Inscrição Municipal (IM) a partir do CNPJ: nova Netlify Function `/api/consulta-fiscal`, campos IE (Habilitada/Isento/Baixada) e IM em Lojas, Empresas e Fornecedores, botão "Consultar CNPJ / IE / IM", "Atualizar IE/IM em Lote" e 22 colunas na exportação da lista de lojas; painel + 3 arquivos novos em `netlify/` (os 64 existentes, `fcx.html` e `contabilidade*.html` byte a byte iguais); antes, a v15.11 — Gestão de Lojas › Lojas: o "Gerar Relatório / Exportar" ganhou Excel (.xlsx) e CSV com o endereço completo — logradouro, número, complemento, bairro, cidade, UF, CEP e Endereço Completo —, seguradora / apólice, vigência do seguro e Fat. Médio, respeitando os filtros e a ordem da tela; só o painel, sem flag nova e sem alterar `fcx.html`, `contabilidade*.html` nem `netlify/`; antes, a v15.10 — ponte única de vendas: o upload em FCX › Vendas Históricas alimenta Gestão de Lojas — Fat. Médio = soma ÷ nº exato de meses —, Declaração de Faturamento e Ponto de Equilíbrio pela mesma base do Importar Vendas; e diarização de 2027 com peso 0,00 % para o dia sem venda no ano anterior; painel + alteração pontual autorizada no `fcx.html`, sem flag nova e sem alterar `netlify/`; antes, a v15.9 — contratos de locação com vários proprietários / locadores e rateio do aluguel por % ou R$, preservado em todo reajuste, e Declaração de Faturamento oficial em A4 — Matriz consolidada ou por CNPJ — na Gestão de Lojas; só o painel e testes mudaram, sem flag nova e sem alterar `netlify/`; antes, a v15.8 — hotfix crítico das Regras de Taxa Contratuais: contratos, vigências de antecipação, MDR por bandeira e Aluguel de POS passam a gravar com confirmação do banco (janela com cronômetro e "Operação Concluída" só depois de ler de volta do Postgres), Empresa / CNPJ só de empresas cadastradas, migração dos contratos antigos e servidor que recusa empresa solta; só o painel, `netlify/lib/adq-1414.mjs`, `netlify/lib/permissoes.mjs` e testes mudaram; antes, a v15.7 — Versões dos Ambientes sincronizadas com o código, Importar Vendas do FCX pela coluna de total (soma por data, distribuição pelos meios de pagamento e projeção automática de Dez/26 e 2027) e uma janela única de carga com cronômetro, com "Operação Concluída" só depois de tudo gravado na nuvem; só front-end e testes, `netlify/` inalterado; antes, a v15.6 — Ponto de Equilíbrio abaixo de 100 ms (memória de cálculo de 2 posições, tabela virtual, gráficos reaproveitados), importador unificado de vendas diárias e mensais com a carga inicial embutida (PE, cadastro de lojas e FCX), Meta de Dez/26, Fechamento projetado 2026 de R$ 419.190.076,06 e projeção 2027 com crescimento global e por loja, e 13º aluguel das lojas de Shopping (competência e caixa); só front-end e testes, `netlify/` inalterado; antes, a v15.5 — Grade editável 2027 redesenhada, em linha única com colunas fixas opacas, visão agrupada por Grupo Contábil e exportação Excel/PDF, e leitura de contratos e apólices por IA em Produção por meio da função `ia-ler-documento` — chave do banco ou do ambiente, nunca no navegador; antes, a v15.4.1 (hotfix de desempenho e de regras da DFC: sem congelar com 40.734 transações OFX, regra mais específica vence, avulsos não reclassificam fornecedor, salvamento com debounce de 1,2 s em gzip; só front-end e `netlify/functions/docs.mjs`; antes, a v15.4 — Gerador Inteligente de Orçamento de Caixa 2027 no FCX — sugestão a partir do Realizado 2026, regras de Obras, Acordos de Aluguel e Contratos de Locação, atualização automática pelos compromissos futuros e grade editável que alimenta o Orçado × Realizado e a DFC; só front-end e testes, `netlify/` inalterado; antes, a v15.3 — repasses da Credsystem — `388-CREDSYSTEM A PAGAR (REPASSE)` — e códigos legados do ERP corretamente abatidos e classificados na DFC, sem mexer em nenhum total do banco; a v15.2.2 corrigiu definitivamente FCX › Saídas: o leitor dos dois ERPs roda sem flag em todos os ambientes; a v15.2 trouxe economia de créditos do Netlify, fonte única de pagamentos em FCX › Saídas e desdobramento CNAB blindado, recurso `gestao_v152`; a v15.1 — hotfix de desempenho da Conciliação de Cartões, `gestao_v151` — vem logo depois na lista de versões abaixo)). O painel roda no Netlify com um banco **Postgres gerenciado (Netlify Database)** e as rotas da API em
**Netlify Functions**. Os dados ficam no servidor: valem em qualquer computador e são sincronizados entre quem está usando.

## Como funciona

```
Navegador (public/index.html)
   │  fetch /api/...  (cookie de sessão HttpOnly)
   ▼
Netlify Functions (netlify/functions)            Netlify Database (Postgres)
   /api/saude      → banco no ar?                  documentos        (JSONB, 1 linha por registro)
   /api/sessao     → login por CPF no servidor     mudancas          (sincronização entre computadores)
   /api/docs       → ler / gravar / excluir        sessoes           (login, 12 h)
   /api/docs/lote  → gravações em lote             tentativas_login  (bloqueio após 5 erros)
   /api/docs/massa → importação em massa (v14.11)
   /api/mudancas   → o que mudou desde…            arquivos + arquivo_partes (PDF/imagens)
   /api/arquivos, /_blob/<id> → arquivos           views vw_* para consultas em SQL/BI
   /api/ambientes/<id>/docs → outro ambiente (Master) → /api/inter/* no site de destino (chave entre ambientes)
```

- **Detecção automática:** ao abrir, o painel chama `/api/saude`. No Netlify ele usa o Postgres; no claude.ai continua com o banco do claude.ai. O motor do FCX e a Auditoria de Adquirentes não mudaram: gravam pelo mesmo caminho de sempre.
- **Login no servidor:** o CPF e a senha são conferidos na função `/api/sessao`, com o mesmo hash do painel (sal + SHA-256 em 3.000 rodadas). Antes do login o navegador não recebe nenhum usuário nem senha. A sessão fica num cookie `HttpOnly; Secure; SameSite=Strict`.
- **Regras de acesso no servidor:** as mesmas 39 regras do banco do claude.ai (`netlify/lib/regras.mjs`). O **Master** tem o papel de editor (salários, contratos, DFC, adquirentes, auditoria, Homologação/RC). O **Operacional** tem acesso de uso.
  - Usuários não-Master nunca recebem os hashes de senha.
  - Só alteram o próprio login (senha e último acesso) e não conseguem mudar perfil, permissões ou situação.
- **Sincronização:** cada gravação entra na tabela `mudancas`. O painel consulta `/api/mudancas` e relê só as coleções que mudaram: a cada 5 s (30 s com a aba em segundo plano) até a v14.09 e, **desde a v14.10 (recurso `gestao_v1410`)**, a cada 30 s com a aba em uso, nenhuma consulta com a aba oculta ou sem uso por 10 minutos, e consulta imediata ao voltar, mexer ou gravar (ver a seção v14.10).
  - Exemplo: o desligamento de um funcionário encerra a sessão dele em outro computador.
- **Arquivos:** contratos, termos e comprovantes vão em partes de 1 MB para o Postgres e são servidos em `/_blob/<id>`, só para quem está logado.

## Estrutura

```
netlify.toml                         publish = public, funções em netlify/functions
package.json                         dependência @netlify/database (provisiona o banco no deploy)
public/                              index.html (painel), fcx.html (Fluxo de Caixa), logos
netlify/functions/                   saude, sessao, docs, mudancas, arquivos, ambientes, inter, consulta-cnpj, migracoes, backup-nuvem, notificar, aprovacoes-saidas, ia-ler-documento (rotas /api/*), backup-agendado (rotina das 23:59) e notificacoes-agendadas (cron de 5 min), sem rota
netlify/lib/                         db (getDatabase), ambiente (v13.76), inter, regras de acesso, sessão, senha, usuários, documentos, ia-leitor / ia-prompts / integracoes (v15.5)
public/marca-rc/                     logos da RC Consultoria (aplicadas no build quando PAINEL_AMBIENTE=rc)
scripts/run-migrations.mjs           etapa de build (v13.94): aplica as migrações repetíveis pendentes antes de compilar o site
scripts/preparar-ambiente.mjs        etapa de build: logos do ambiente
netlify/database/migrations/
  20261027120000_esquema_inicial.sql tabelas, índices e views
  20261027120100_semente_inicial.sql Master padrão (senha temporária em hash) + 71 lojas, ECs e configurações
scripts/gerar-semente-sql.mjs        gera a migração de semente a partir de um JSON
tests/servidor-local.mjs             servidor de teste que imita o Netlify (opcional)
tests/tres-ambientes.sh              sobe 3 sites locais interligados (Produção, Homologação, RC)
```

## Três ambientes, três sites (v13.76)

Cada ambiente é um **site (projeto) próprio no Netlify**, com o **seu próprio Netlify Database**. O código é o mesmo nos três; o que muda são as variáveis de ambiente de cada site (*Site configuration › Environment variables*):

| Variável | Esposende (Produção) | Esposende (Homologação) | RC Consultoria (White-Label) |
|---|---|---|---|
| `PAINEL_AMBIENTE` | `prod` | `homolog` | `rc` |
| `PAINEL_URL_PROD` | endereço da Produção | endereço da Produção | endereço da Produção |
| `PAINEL_URL_HOMOLOG` | endereço da Homologação | endereço da Homologação | endereço da Homologação |
| `PAINEL_URL_RC` | endereço da RC | endereço da RC | endereço da RC |
| `PAINEL_CHAVE_AMBIENTES` | **o mesmo segredo nos três** (mínimo 16 caracteres; recomendado 32+ aleatórios) | idem | idem |
| `PAINEL_MOSTRAR_AMBIENTES` | — | — | `0` para os clientes da RC não verem a Esposende no seletor (opcional) |
| `PAINEL_SO_MASTER` | — (padrão: todos) | — (padrão: só o Master) | — (padrão: todos) |

Os endereços são completos, com `https://` e sem barra no final, como `https://painel-esposende.netlify.app`.

Para gerar a chave, rode `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` uma vez e cole o mesmo valor nos três sites.

Depois de alterar variáveis, faça um novo deploy (*Deploys › Trigger deploy*).

**v13.83 · Perfil Loja (ponta).** O servidor trata o perfil `LOJA` como Operacional na leitura, mas só aceita gravar:

- a viagem nova "Aguardando Aprovação" feita pelo próprio usuário, quando ele tem "Pode solicitar viagem";
- o pedido dessa viagem na Liberação Remota;
- CPF, RG e nascimento do RH pedidos na viagem;
- as Solicitações Operacionais;
- o próprio login, a auditoria e a presença.

O perfil Loja não exclui nada (regras em `netlify/lib/regras.mjs`, função `lojaPodeGravar`).

Para testar um usuário Loja no site da Homologação, defina `PAINEL_SO_MASTER=0` nele, porque por padrão só o Master entra na Homologação.

**O que cada parte faz:**

- **Seletor de ambiente.** A tela de login e o menu interno (botão do ambiente, no topo: *Trocar ambiente*) mostram Esposende (Produção), Esposende (Homologação) e RC Consultoria (White-Label). Ao escolher outro ambiente, o navegador vai para o endereço daquele site. Cada site tem o seu login, e as sessões convivem no mesmo navegador.
- **RC Consultoria (white-label).** No site com `PAINEL_AMBIENTE=rc`:
  - o título é "RC Consultoria · Painel de Gestão";
  - o tema é AMOLED (preto) fixo;
  - a marca RC fica no lugar da logomarca da Esposende;
  - "Esposende" vira "RC Consultoria" nas telas e relatórios.
  - Na etapa de build, `scripts/preparar-ambiente.mjs` troca as logos estáticas (inclusive a do FCX) pelas de `public/marca-rc/`.
  - Na mesma etapa, o `fcx.html` da RC perde o bloco `const SEED`. Esse bloco traz os dados de exemplo da Esposende: vendas, plano de contas, centros de custo, fornecedores e saídas. No lugar fica a mesma estrutura vazia, e o FCX da RC começa zerado.
  - Essa remoção é uma exceção à Regra de Ouro, autorizada em 28/10/2026 e exclusiva do site da RC. Produção e Homologação usam o `fcx.html` original, sem nenhuma alteração.
  - Se o bloco não puder ser removido com segurança, o build falha e nada é publicado.
  - Também no build da RC, o FCX fica com marca neutra:
    - título "Fluxo de Caixa — RC Consultoria";
    - "Cartão Próprio / Private Label" no lugar de "Esposende Card";
    - arquivo de backup `backup-fluxo-caixa-rc-consultoria-<data>.json`;
    - catálogo oficial sem nomes de lojas: "002 - LOJA MATRIZ", "005 - LOJA 005", "ESCRITÓRIO CENTRAL", "CENTRO DE DISTRIBUIÇÃO";
    - empresas do grupo como "EMPRESA DO GRUPO A…H";
    - contas de reestruturação com nomes neutros.
  - O build confere que não sobrou nenhum nome interno; se sobrar, falha. Só textos mudam: a chave interna `esposende_card` continua, para não quebrar dados gravados.
- **Master.** Na Homologação e na RC, o Master que ainda não existe no banco local é **herdado do site da Produção** no primeiro login, com o mesmo CPF e senha.
- **Backup › Gestão de Ambientes.** Clonar Produção → Homologação, Liberar Versão em Produção, Resetar Banco da RC, versões dos ambientes e sincronização do Master continuam funcionando. O site em uso repassa a ação ao outro site (`/api/ambientes/<id>/docs` → `/api/inter/docs`), autenticado pela chave. Quem recebe aplica esta política:
  - **Produção → Homologação/RC:** acesso completo (clonar, resetar, Master).
  - **Homologação → Produção:** lê tudo e grava só os parâmetros da Liberação: `config`, `rh_cargos`, `rh_centros`, `rh_departamentos`, parâmetros de viagens, `adq_taxas`, metas e campanhas Credsystem e `pe_simulador`. Nunca apaga.
  - **RC → Esposende:** só lê a versão (`config/recursos`). A RC não enxerga dados da Esposende.
- **Banco inicial por site:**
  - **Produção e Homologação:** usam as duas migrações (esquema + semente).
  - **RC:** **apague `netlify/database/migrations/20261027120100_semente_inicial.sql` do repositório da RC antes do primeiro deploy.** Ela tem as lojas da Esposende. A RC começa vazia, e o Master vem herdado da Produção.

### Se a Produção mostrar "não interligado" ou "sem acesso a este banco"

Entre como Master em **Backup › Gestão de Ambientes** e clique em **Testar conexão entre ambientes** (v13.76.1). O teste mostra, para cada ambiente:

- o endereço chamado;
- o código HTTP;
- a causa exata, que pode ser uma destas:
  - endereço vazio ou inválido;
  - falha de rede ou tempo esgotado;
  - redirecionamento (endereço diferente do real);
  - rota `/api/inter` inexistente (site de destino numa versão antiga);
  - chave diferente;
  - chave curta demais (menos de 16 caracteres);
  - chave não configurada no destino.

A **impressão da chave**, um código curto que não revela o valor, precisa ser igual nos três sites. Rode o teste em cada um para comparar.

O mesmo detalhe vai para o console do navegador (`[painel][ambientes]`) e para **Netlify › Logs › Functions** (`[painel][inter]`), dos dois lados da chamada.

A chave é conferida sem espaços nas pontas e sem aspas coladas por engano. Depois de mudar uma variável, faça **um novo deploy** em cada site: o Netlify só aplica a variável nova às funções publicadas depois.

As rotas `/api/saude`, `/api/inter/*` e `/api/ambientes/*` respondem com CORS (`*`) e aceitam o pre-flight `OPTIONS`. A comunicação entre os sites é de servidor para servidor e não depende de CORS. O cookie de login (HttpOnly, SameSite=Strict) nunca é enviado a outro domínio.

## Publicar

> Requisitos do Netlify Database: plano com créditos (Credit-based), Node 20.12.2+ e, para uso local, Netlify CLI 26+.

1. Crie um repositório **privado** no GitHub com esta pasta. A migração de semente tem o CPF do Master e o cadastro das lojas.
2. No Netlify, escolha **Add new project → Import an existing project** e selecione o repositório. As configurações já vêm do `netlify.toml`.
3. No deploy, o Netlify vê o `@netlify/database` no `package.json` e **cria o banco sozinho**. Antes de publicar, ele aplica as migrações de `netlify/database/migrations/`; se alguma falhar, a publicação é bloqueada. A variável `NETLIFY_DB_URL` é criada automaticamente.
4. Abra o site e entre com o **CPF do Master** e a **senha temporária** (informada à parte). O painel obriga a trocar a senha no primeiro acesso.

Pelo terminal, a alternativa é `npm i -g netlify-cli`, depois `netlify login`, `netlify init` e `netlify deploy --prod`.

O "arrastar a pasta" do Netlify Drop **não** serve aqui: ele não instala dependências nem cria o banco.

## Trazer os dados do painel do claude.ai

1. No painel do **claude.ai**, entre como Master e abra **Backup**. Baixe o backup completo (.json).
2. No painel do **Netlify**, entre como Master e abra **Backup › Restaurar backup**. Escolha o arquivo, marque as coleções e grave:
   - "Substituir" deixa tudo igual ao claude.ai.
   - "Só o que falta" mantém o que já existe.
3. Usuários e funcionários vêm com as senhas atuais (só em hash), e cada pessoa entra com a senha que já usava.
4. **Arquivos anexados** no claude.ai (PDFs de contratos, por exemplo) não vêm no backup. Eles precisam ser enviados de novo no Netlify.

## Desenvolvimento local

```bash
npm install
netlify dev                                   # sobe o site, as funções e um banco local
netlify database migrations apply             # aplica as migrações no banco local
```

`netlify database connect` abre o `psql` do banco. Exemplos de consulta:

```sql
SELECT * FROM vw_lojas ORDER BY codigo;
SELECT * FROM vw_lojas_ecs WHERE adquirente = 'GETNET';
SELECT data, loja_id, websystem, dinheiro, cartao, cartao_lote, pix FROM vw_credsystem_recebimentos WHERE data >= '2026-09-01';
SELECT * FROM vw_conc_fechamento WHERE modalidade = 'credito';
```

## Mudanças no banco

Nunca edite uma migração já aplicada. Crie uma nova em `netlify/database/migrations/`, com prefixo de data e hora (`AAAAMMDDHHMMSS_descricao.sql`).

**Automação (v13.94):** o build roda `scripts/run-migrations.mjs` antes de compilar o site e o Master tem o botão **Executar Migrações do Banco** (Backup e dados). Ninguém precisa abrir console SQL. A regra de segurança, o que roda e o que fica com o Netlify estão na seção "v13.94 · Automação de migrações do banco", mais abaixo. **Escreva as migrações novas como "só cria o que falta"** (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`): assim a automação também as roda.

## Segurança e LGPD

- O repositório precisa ser **privado**: a migração de semente tem o CPF e o nome do Master e o cadastro das lojas.
- **Previews de deploy** recebem uma cópia dos dados da Produção, e o link de preview é público. Não compartilhe previews.
- Depois de 5 senhas erradas, o CPF fica bloqueado por 5 minutos. Há também um limite de 30 tentativas por IP em 10 minutos.
- Toda gravação exige o cabeçalho `x-painel: 1`, que protege contra CSRF, e o cookie é `SameSite=Strict`.
- A matriz de permissões por módulo (Ler/Modificar/Excluir) continua sendo aplicada pela tela, como no claude.ai. O servidor garante as regras por coleção.

## Limites

- Os arquivos anexados (PDF/imagens) ficam no banco de cada site. A Clonagem copia os registros, mas não os arquivos.

- Importação de Fornecedores e Clientes: até **30.000 linhas e 30 MB** por planilha com a v14.11 ligada (antes, 2.000 linhas e 8 MB), gravada em lotes de 2.000 cadastros por requisição; cada requisição de `/api/docs/massa` aceita no máximo 2.000 cadastros e 5 MB de JSON.
- Até 5,5 MB por registro e 15 MB por arquivo (no painel, 5 MB por anexo e 15 MB por imagem de termo, conferidos antes do envio). Desde a v14.10 as imagens JPG, PNG e WebP são compactadas no navegador antes de subir; PDF segue intacto.
- Listagens vêm em páginas de até 3,5 MB.
- A leitura por IA de documentos não existe fora do claude.ai.

## Módulo Contábil (v13.86 · Parte 1: backend)

A API fica em `netlify/functions/contabil.mjs`, com o caminho `/api/contabil`. O motor está em `netlify/lib/contabil-motor.mjs` e o esquema em `netlify/database/migrations/20261106120000_esquema_contabil.sql`, que o Netlify DB aplica sozinho no deploy.

**Plano de contas único.** As contas ficam numa árvore sintética/analítica, com códigos como `1.1.1.02.001`. Os grupos são 1 Ativo, 2 Passivo, 3 PL, 4 Receitas e 5 Custos/Despesas.
- A natureza da conta vem do grupo, e as retificadoras têm a natureza oposta.
- A conta-mãe precisa ser sintética, e só contas analíticas recebem lançamentos.
- `POST /api/contabil/plano-padrao` cria o plano padrão do comércio varejista, com 184 contas.

**Classificação automática.** `POST /api/contabil/classificar { nome }` sugere, a partir do nome:
- grupo, natureza, tipo, conta-mãe e próximo código;
- linhas da DRE e da DVA;
- tributos: ICMS/PIS/COFINS/ISS no modelo atual e IBS/CBS/IS na reforma.

As sugestões vêm de regras contábeis com pesos e de contas parecidas que já estão no plano. Quem cria uma conta pode mandar só o nome: o que faltar é preenchido pela classificação.

**Partidas dobradas e intangibilidade.** As travas valem na API e no próprio Postgres:
- o débito precisa ser igual ao crédito (conferido no COMMIT);
- `UPDATE`, `DELETE` e `TRUNCATE` de lançamentos e partidas são bloqueados;
- nenhuma partida pode ser incluída num lançamento já gravado;
- não se lança em período fechado.

A correção é feita por `POST /api/contabil/lancamentos/estorno`, ligada ao ID do lançamento original, com um único estorno por lançamento. Cada lançamento guarda o hash do anterior, e `GET /api/contabil/integridade` confere a cadeia.

**Relatórios.** `GET /api/contabil/relatorios/<tipo>?de=&ate=` gera diario, razao (`&conta=`), balancete, dre (`&modelo=atual|reforma&anoReforma=`), balanco, dmpl, dra, dva e lalur (`&regime=real|presumido`).

**Parâmetros.** `PUT /api/contabil/parametros` guarda:
- o regime (`real` com LALUR, ou `presumido`, com a majoração da LC 224/2025 opcional);
- o toggle da DRE (`dreModelo`) e as alíquotas e o ano da simulação da reforma;
- a conta do encerramento e a data de fechamento.

`POST /api/contabil/encerramento { ano }` apura o resultado e o leva para Lucros ou Prejuízos Acumulados.

**Acesso.** O Master tem tudo. O Operacional segue a linha `contabil` da Gestão de Acessos:
- Ler: consultar;
- Modificar: lançar e mexer no plano;
- Excluir: estornar, encerrar e alterar os parâmetros.

O perfil Loja não tem acesso.

**Teste.** Com o servidor local rodando sobre o `painel_teste`, rode `node tests/teste-contabil.mjs`. Ele usa dados fictícios e cobre 29 verificações.

## Módulo Contábil (v13.86 · Parte 2: tela, menu e plano de contas do FCX)

- **Tela:** `public/contabilidade.html` (Módulo 12 · Contabilidade no menu Financeiro & Caixa, ao lado do FCX). Abas: Plano de contas
  (árvore sintética/analítica, nova conta com classificação automática, edição/inativação), De-para do FCX, Lançamentos (partidas
  dobradas com totalizador D × C e estorno), Relatórios (Diário, Razão, Balancete, DRE com botão Modelo Atual × Nova Reforma, Balanço,
  DMPL, DRA, DVA, LALUR) e Parâmetros (regime, presunção, LC 224, Reforma, fechamento, LALUR, encerramento, integridade).
- **Recurso:** `contabil_v1386` (Homologação sempre; Produção só depois de "Liberar Versão em Produção"). Sem ele, painel e FCX ficam
  exatamente como na v13.85.
- **Acesso:** linha "Contabilidade" na Gestão de Acessos — Ler = consultar · Modificar = lançar e plano/de-para · Excluir = estornar,
  encerrar e parâmetros. Perfil Loja: só leitura.
- **FCX (exceção à Regra de Ouro autorizada só para o plano de contas):** a aba "Contas & Centros de Custo" mostra o plano em
  **modo consulta** (conta do FCX → conta contábil → situação). Não se cadastra, renomeia nem remove conta no FCX. Centros de custo
  continuam no FCX. O motor (buildCashBook, buildAggregated, drawChart) não mudou.
- **Migração** `20261106130000_esquema_contabil_depara.sql`: tabela `contab_depara` (rótulo do FCX → conta do plano; status
  automático/revisado/pendente). Uma trava no banco impede que um rótulo de movimento aponte para uma sintética.
- **Ponto de partida:** em Contabilidade › De-para do FCX › **Importar contas do FCX**. Se o banco não tem plano, cria o padrão (184).
  Depois mapeia as contas do FCX pela faixa do código do ERP + nome (o mais longo vence) e cria só as 6 analíticas que faltam
  (Viagens, Seguros, Manutenção, Fretes, Brindes/Doações, Partes Relacionadas). Acrescenta ao FCX as contas da Reforma:
  2.05.10/11/12 IBS/CBS/IS sobre vendas e 2.06.06/07 IBS/CBS sobre compras. O que não tem regra fica **Pendente** para revisão.
- **Limpeza do cadastro antigo:** na abertura do FCX, a lista local passa a ser a do Contábil mais as contas com saídas ou orçamento
  lançados. O catálogo embutido não volta a ser mesclado. Conta nova que chega por planilha entra na lista e vai para o de-para
  (pendente/automática).
- **Testes:** `tests/teste-contabil.mjs` (38 verificações, inclui o de-para).

## v13.87 · Recebível Diário (FCX): cartão por operação e bandeira

- **Recurso:** `rd_cartao_v1387` (Homologação sempre; Produção depois da liberação). Sem ele, o relatório fica como na v13.86.
- **Prestação no cartão de débito (antes "Débito (LOTE)"):** aparece como "Débito Visa", "Débito Mastercard"… (sem o texto LOTE),
  pelo líquido do MDR do ERP. Se o ERP não traz a taxa, usa o MDR % das vendas no débito da mesma adquirente e bandeira no dia (marcado com *).
- **Cartão:** a tabela ganha a coluna Operação (Débito × Crédito). O novo **Resumo de Fechamento por Adquirente** mostra Débito (bruto,
  MDR, líquido), Crédito (bruto, MDR, antecipação, líquido), aluguel de POS, subtotal por adquirente e Total Geral.
- **Credsystem:** sai a tabela analítica (as linhas "OUTRAS"). Ficam o bruto, o MDR com o % médio, o líquido futuro e a agenda
  (vencimento D+30/1º dia útil e valor total).
- **Dados:** o Cruzamento da Auditoria de Adquirentes passa a gravar `bandeiras[].modalidade` e `loteBandeiras` no
  `conc_fechamento`. Dias gravados antes da v13.87 mostram um aviso para regravar o Cruzamento; até lá, a prestação entra bruta.
- Nenhuma mudança no servidor, no banco nem no `contabilidade.html`.

## v13.88 · Correção da Gestão de Acessos + Prestação de Contas de Adiantamentos

### Correção: "permissão marcada, mas o menu não aparece"
- **Causa:** no Netlify, os dados de Contratos, Auditoria de Adquirentes/Conciliação, DFC e IEO eram entregues só ao Master
  (regra `admin` do banco), e o painel escondia esses menus de quem não é Master, mesmo com a matriz liberando. Permissões
  gravadas em formatos antigos (`true`, `"LEITURA"`, `{ nivel: 'Ler' }`…) também eram lidas como "sem acesso".
- **Servidor:** `netlify/lib/permissoes.mjs` normaliza o JSON de permissões (strings, booleanos, números, aninhamentos, JSON em
  texto) e calcula as permissões efetivas pela matriz. `sessaoDe` relê a conta a cada requisição. `documentos.mjs` entrega as
  coleções da tabela `COLECOES_MATRIZ` a quem a matriz libera. A matriz do servidor (`netlify/lib/matriz-acessos.mjs`) é
  **gerada do index.html** no build, então servidor e painel usam a mesma regra.
- **Painel:** leitura padronizada (`PermNorm`), `temAcesso(modulo, acao)` global (menu, roteador e telas). Ao salvar, as linhas da
  matriz que estão fora da tela não se perdem. As permissões da sessão são revalidadas na hora: conta alterada, volta para a
  aba e a cada 60 s. Quem perde a tela aberta volta ao Início.
- Salários, PDI, Ponto de Equilíbrio, Ocorrências/Pendências Credsystem, Auditoria, Backup e Gestão de Acessos continuam só do Master.

### Prestação de Contas de Adiantamentos (recurso `adiant_v1388`)
- **Importação** do arquivo de prestação (CSV, Excel ou JSON) no detalhe da viagem. Só o Master ou quem tem a nova opção
  **"Pode importar arquivo de prestação de contas"** (`viagens.importar`, linha de Viagens na Gestão de Acessos).
- **Motor de Crítica:** sinaliza despesa fora do período da viagem/solicitação, comprovante duplicado (na viagem e em outras
  viagens), gasto não reembolsável (bebida alcoólica, multas, gastos pessoais) e teto por categoria (alimentação e transporte =
  diárias; hospedagem = teto da política). A crítica sugere o valor aprovado; o Master/financeiro ajusta.
- **Acerto de Contas Final** (tela + impressão A4): (+) adiantamento, (−) despesas comprovadas e aprovadas, (=) saldo a devolver ao
  caixa ou a reembolsar ao viajante.
- **Encerrar Prestação de Contas** (só o Master, ou aprovando na Liberação Remota) chama `POST /api/contabil/adiantamentos/encerrar`.
  Isso trava a prestação, gera o título (devolução a receber / reembolso a pagar) e grava em partidas dobradas: o adiantamento pago
  (D 1.1.2.03.002 / C Banco) e a liquidação (D Viagens e Estadias [+ D Devoluções a Receber] / C Adiantamentos [+ C Reembolsos a Pagar]).
  Sem plano de contas, a contabilização fica pendente (`/contabilizar` depois). A baixa do título é feita em `/baixar`.
  Tudo é idempotente pelo documento do lançamento.
- **Migração** `20261107120000_esquema_adiantamentos.sql`: índice por documento nos lançamentos (checagem de duplicidade).
- **Testes:** `tests/teste-adiantamentos.mjs` (13) e `tests/teste-contabil.mjs` (38).

## v13.89 · Relatórios operacionais e pré-visualização de impressão padronizada (recurso `rel_v1389`)
Só tela (painel e Módulo Contábil). Nenhuma função, tabela ou migração nova no backend.
- **Solicitações Operacionais → aba "Relatório por período":** filtro de/até (data da solicitação) e loja. Mostra a contagem e os
  valores por **status** (Atendida/Concluída, Em Andamento, Pendente), por **loja/filial** e por **tipo** (Manutenção, Insumos, TI,
  Serviços, Equipamentos de Segurança, Outros), com a linha de total, o % de conclusão e o prazo médio de atendimento. No pedido
  entram os campos **Tipo** (se vazio, vem do 1º item marcado), **Valor** (opcional) e **Situação** (Pendente / Em Andamento).
  Na lista há o botão **"Em andamento"**.
- **Adiantamento de Viagens → aba "Resumo Operacional":** filtro de/até (data de ida). Considera as viagens pagas. Cards no topo
  (total adiantado, despesas comprovadas, deslocamento, saldo). Custos por tipo: adiantamentos, hotelaria/hospedagem,
  alimentação, deslocamento/passagens e outros. Despesa = valor aprovado no Acerto de Contas, senão o comprovado. A tabela por
  **setor/centro de custo** é expansível e abre as viagens de cada setor. Pode ser impressa.
- **Pessoas → Imprimir relatório da equipe:** antes de imprimir abre as opções (período de/até e Férias).
  - Folgas: saem só as **folgas agendadas no período** (aprovadas na Liberação Remota). As folgas fixas da escala não saem.
  - Férias: o padrão é **"Imprimir apenas Períodos de Férias Programados/Agendados"**. A opção **"Incluir Períodos Aquisitivos
    A Vencer"** acrescenta a situação do período aquisitivo.
- **Pré-visualização de impressão universal:** todo documento abre numa folha A4 (retrato ou paisagem) com a barra
  **[Imprimir] [Baixar PDF] [Fechar]** no topo. No celular, a folha aparece em escala reduzida.
  - Os botões que baixavam o PDF direto agora passam pela prévia: Falta de Caixa, Histórico de Infrações, Termo de DVC, Ponto
    de Equilíbrio e Resumo de Adiantamentos.
  - No resumo de viagem, "Baixar PDF" continua gerando o PDF completo com os vouchers.
  - O "Imprimir" do Módulo Contábil usa a mesma prévia.
- Com o recurso desligado, tudo funciona como na v13.88.

## v13.90 · RC Consultoria → Falco Controladoria e Gestão
- **Nome:** todas as telas, documentos, nomes de arquivo e o FCX do site white-label passam a exibir **Falco Controladoria e Gestão**.
  Nas versões reduzidas aparece só **Falco**: cabeçalho ("Falco · Painel de Gestão"), chip do ambiente e rodapé ("ERP Falco").
- **Compatibilidade (backend):** o identificador gravado continua `rc`. Isso vale para a coluna `sessoes.ambiente`, o cookie
  `painel_sessao_rc`, o prefixo `amb/rc/` e os registros existentes, então nenhuma sessão aberta cai.
  - `netlify/lib/ambiente.mjs` → `normalizarAmbiente()` aceita `falco` e `rc` em todas as entradas: `PAINEL_AMBIENTE`,
    `?amb=`, `/api/ambientes/falco/…` e o cabeçalho `x-painel-origem`.
  - `lib/sessao.mjs` grava e lê sempre o id normalizado.
  - Endereço do site: `PAINEL_URL_FALCO`. A antiga `PAINEL_URL_RC` continua valendo se a nova não existir.
  - **No Netlify, nada precisa mudar.** Opcional: no site da Falco, trocar `PAINEL_AMBIENTE=rc` por `falco`; nos três sites,
    criar `PAINEL_URL_FALCO`.
- **Logomarca oficial (a imagem enviada pela Falco, usada como está):** pasta `public/marca-falco/`. Nenhum vetor ou ícone novo foi criado.
  - `logo_falco.png`: a imagem original, cópia byte a byte.
  - `logo_falco_transparente.png`: o mesmo desenho sem o fundo azul, para os temas Midnight e Slate e para a tela de entrada.
  - `emblema_falco.png` e `emblema_falco_transparente.png`: recorte do círculo com o falcão, usado no topo e no ícone da aba.
  - `logo_branco.png`, `logo_navy.png` e `logo_fcx.png`: a imagem inteira centrada no próprio azul do fundo, nos tamanhos que o
    build do site usa.
  - O build (`scripts/preparar-ambiente.mjs`) usa essa pasta. A pasta antiga `public/marca-rc/` pode ser apagada.
- **Cores extraídas da logomarca:**
  - azul do fundo `#19283f`: fundo da plataforma, topo e menu (a logomarca se funde nele);
  - dourado do traço `#d5af66`: botões, bordas e destaques; `#c19a55` no hover;
  - títulos em ouro suave `#f0d8a8` e texto em branco;
  - bordas `rgba(213,175,102,.2)`.
- **Temas exclusivos da Falco:** seletor na barra superior com **Falco Imperial** (padrão), **Falco Midnight Gold** e
  **Falco Slate & Gold**. A escolha fica lembrada no navegador, separada dos temas da Esposende.
- **Tela Inicial:** na Falco, sem o Resumo do Recebível do Dia; aparecem só os cards padrão e os indicadores operacionais. Na
  Esposende (Produção e Homologação), nada muda.
- **Sem recurso de liberação:** a identidade vale no site da Falco assim que publicar, inclusive na tela de entrada.
  A v13.90 fica registrada na lista de versões.
- **Testes:** `tests/teste-ambiente-falco.mjs` (7). O `tests/tres-ambientes.sh` sobe o 3º site com `PAINEL_AMBIENTE=falco`.

## v13.91 · Módulo Contábil executivo multiempresas (recurso `contabil_v1391`)
A tela nova é `public/contabilidade_v1391.html`. Com o recurso ligado, o painel abre essa tela; desligado, abre a da v13.86
(`contabilidade.html`). O backend novo é compatível com as duas.
- **Multiempresas:** migração `20261108120000_esquema_empresas.sql`.
  - Tabela `contab_empresas`: CNPJ validado, razão social, nome fantasia, regime tributário, capital social, QSA (sócios e
    participações) e contador responsável (nome, CRC, UF).
  - Coluna `contab_lancamentos.empresa_id`. O plano de contas, o de-para do FCX e os parâmetros continuam únicos.
  - Os lançamentos que já existiam ficam na "Empresa principal". Os hashes antigos não mudam; a empresa entra no hash dos
    lançamentos novos (mover um lançamento de empresa por fora quebra a cadeia).
  - Todas as rotas de lançamento e de relatório aceitam `?empresa=`; o encerramento é feito por empresa.
- **Barra de Disponibilidades em tempo real:**
  - cards: Caixa Geral (1.1.1.01) com entradas e saídas; Bancos c/ Movimento (1.1.1.02) com depósitos e pagamentos;
    Estoque de Mercadorias (1.1.3) com entradas e baixas de CMV; Total consolidado circulante;
  - card expansível da Empresa Ativa com os atalhos Efetuar lançamentos, Ver lançamentos, Quadro de sócios e Resumo da
    escrituração (Σ Débitos × Σ Créditos e integridade).
  - Rota `GET /api/contabil/disponibilidades`.
  - Os códigos são os do plano padrão do painel (1.1.1.01, 1.1.1.02 e 1.1.3), que correspondem às contas 1.1.01, 1.1.02 e 1.1.05
    pedidas.
- **Relatórios em abas horizontais, sem caixas de seleção:** Livro Diário | Livro Caixa | Livro Razão | Balancete Geral |
  DRE CPC 26 | DRE CPC 51 | Balanço Patrimonial | DRA | DMPL | DFC, mais DVA e LALUR. Cada aba tem os seus KPIs:
  - Livro Diário: Total de Débitos, Total de Créditos, integridade das partidas dobradas e a divisão em 1ª, 2ª, 3ª e 4ª fórmula.
  - Livro Caixa: saldo inicial, entradas, saídas e saldo final, com o selo do responsável técnico (CRC).
  - DRE e Balanço: comparativo lado a lado com o exercício anterior e seletor de exercício.
  - DFC: caixa inicial, fluxos operacional, de investimento e de financiamento, e caixa final.
- **Novos relatórios no servidor:**
  - `caixa` (Livro Caixa);
  - `dfc` (DFC pelo método direto, classificada pela contrapartida do Disponível);
  - `dre51` (DRE no formato do CPC 51 / IFRS 18, com as categorias operacional, de investimento e de financiamento; é uma
    aproximação gerencial pelo plano de contas).
- **Radar de Saúde Empresarial:** `GET /api/contabil/radar`, com a lógica em `netlify/lib/contabil-radar.mjs`.
  - Score de 0 a 100, dividido em integridade da escrituração e saúde financeira (12 fatores), mais os indicadores de liquidez,
    endividamento, margem e retorno sobre o PL.
  - **Motor de Crítica, bloco "Sugestões de Ação e Correção":**
    - contas do Ativo com saldo credor e do Passivo com saldo devedor, com a reclassificação proposta;
    - movimentos do Disponível sem documento de origem (pendentes de conciliação com o FCX) e contas pendentes no de-para;
    - variação desproporcional em relação ao mês anterior;
    - recomendações tributárias: retenções na fonte, ano-teste 2026 do IBS/CBS, simulação Modelo Atual × Reforma
      (LC 214/2025), tributos sem recolhimento e limites do Lucro Presumido.
  - As correções de saldo voltam como proposta de lançamento: o formulário abre preenchido, o usuário confere e grava.
    `POST /api/contabil/radar/corrigir {tipo:'retencoes'}` cria as contas de tributos retidos (2.1.3.03).
- **Laudo Técnico & Parecer Contábil:** prévia em A4 com o cabeçalho da empresa e do responsável técnico, o resumo da DRE, do
  BP e da DFC, o Radar e os riscos, o parecer conclusivo com os ajustes sugeridos e as assinaturas do contador e da diretoria.
  O laudo é um relatório de apoio à gestão: não substitui o relatório do auditor independente.
- **"Exportar para PDF Relatório Selecionado":** gera o PDF em A4 direto pelo painel, com a empresa e o CRC no cabeçalho.
- **Cores do ambiente:** a tela segue os tokens do painel (paleta institucional ou a da Falco: azul-marinho e dourado, com
  títulos em ouro suave). Também foi corrigida a detecção de tema escuro quando as cores vêm em hexadecimal.
- **Testes:**
  - `tests/teste-contabil-v1391.mjs` (20 verificações);
  - `test1391n` (16 verificações, ponta a ponta dentro do painel).

## v13.92 · Carga de dados de teste do Módulo Contábil (somente no site da Falco)
Carrega uma base de teste para validar o Diário, o Razão, o Balancete, a DRE, o Balanço e o Radar: os 60 lançamentos de
`LançamentosIniciais.xlsx` (jan–fev/2025) e mais 10 de março/2025.

**Os lançamentos de março (10):**
- empréstimo bancário de longo prazo de R$ 600 mil (metade no circulante);
- compra de matéria-prima com IBS/CBS a recuperar;
- produção;
- venda com IBS/CBS;
- custo da venda;
- folha de março;
- depreciação e seguro;
- 1ª parcela do empréstimo com juros passivos;
- IRPJ e CSLL do 1º trimestre (Lucro Real trimestral: 15% + adicional de 10% acima de R$ 60 mil e 9%);
- distribuição de 50% do lucro aos sócios.

**Travas de segurança** (o site do Netlify da Esposende, de Produção ou de Homologação, recusa sempre com 403):
- **Script:** só roda com `PAINEL_AMBIENTE=falco` (exatamente) no terminal e confere em `/api/saude` que o site informado é o da
  Falco antes de enviar qualquer coisa.
- **Servidor (`POST /api/contabil/carga-teste`):** só aceita no site da Falco (`PAINEL_AMBIENTE=falco`; a variável antiga `rc`
  também identifica a Falco), só para o Master e só com a frase `CARREGAR DADOS DE TESTE NA FALCO`.
- **Desligar a rota:** `PAINEL_CARGA_TESTE=0` no site da Falco.

**O que a carga faz:**
- **Plano de contas:** cria as contas da planilha (1.1.01 Caixa, 1.1.02 Bancos, 2.1.01 Fornecedores, 5.1.01 CMV…) e as de março,
  com a árvore Ativo / Passivo / PL / Receitas / Custos e Despesas, só o que faltar.
  - Classificação automática: natureza pelo grupo, retificadoras "(-)", linhas da DRE/DVA pelo subgrupo e IBS/CBS/IRPJ/CSLL pelo nome.
  - Se o plano padrão já existir, as contas novas entram nele; nomes repetidos na mesma conta-mãe ganham o sufixo
    "— plano de testes", com aviso.
- **Empresa:** tudo fica em uma empresa fictícia própria, "INDÚSTRIA FICTÍCIA DE TESTES FALCO LTDA" (CNPJ 11.444.777/0001-61).
  Lançamentos não se apagam (só estorno), por isso a empresa principal não é tocada.
- **Idempotente:** cada lançamento tem o documento `CARGA-LI-001…060` ou `CARGA-MAR-01…10`; rodar de novo não duplica.
- **Transação única:** a carga é tudo ou nada. `simular: true` confere tudo e desfaz.

**Como rodar — opção 1, terminal** (Node 20+; não precisa do Netlify CLI, porque o script fala com o site publicado):
```bash
PAINEL_AMBIENTE=falco node scripts/seed-contabil-falco.mjs --url https://SEU-SITE-FALCO.netlify.app --planilha "LançamentosIniciais.xlsx" --simular
PAINEL_AMBIENTE=falco node scripts/seed-contabil-falco.mjs --url https://SEU-SITE-FALCO.netlify.app --planilha "LançamentosIniciais.xlsx"
```
- No Windows (PowerShell): `$env:PAINEL_AMBIENTE="falco"; node scripts/seed-contabil-falco.mjs --url … --planilha …`.
- O script pede o CPF e a senha do Master (ou use `PAINEL_CPF` e `PAINEL_SENHA`) e a frase de confirmação.
- Sem `--planilha`, o servidor usa a cópia da planilha que já vem no código (`netlify/lib/carga-falco-dados.mjs`).
- Para regravar essa cópia a partir de outra versão da planilha: `node scripts/seed-contabil-falco.mjs --gerar-dados planilha.xlsx`.

**Como rodar — opção 2, botão oculto:** no site da Falco, entre como Master › Contabilidade › aba Parâmetros ›
"Carga de dados de teste (somente Falco)". Digite a frase e clique em Executar; a opção "Só simular" confere sem gravar.
O botão só aparece para o Master no site da Falco. Ao terminar, a empresa de teste fica ativa, no período de 01/01 a 31/03/2025.

**Resultados esperados (1º trimestre/2025):**

| Item | Valor |
|---|---|
| Σ débitos = Σ créditos | R$ 8.195.161,46 |
| Receita bruta | R$ 974.200,00 |
| Deduções de IBS/CBS | R$ 258.163,00 |
| Receita líquida | R$ 716.037,00 |
| CMV | R$ 409.164,00 |
| LAIR | R$ 41.533,00 |
| IRPJ | R$ 6.229,95 |
| CSLL | R$ 3.737,97 |
| Lucro líquido | R$ 31.565,08 |
| Lucros distribuídos | R$ 15.782,54 |

- O Balanço de 31/03 fecha.
- Teste: `tests/teste-carga-falco.mjs` (19 verificações; passe o caminho da planilha para testar o script com o .xlsx).

**Correções que a carga revelou:**
- **DRE:** uma conta de dedução com dois tributos, como "(-) IBS/CBS s/ Vendas", era somada duas vezes. Agora entra uma vez,
  numa linha "IBS/CBS (escriturados)".
- **Radar, disponibilidades, Livro Caixa e DFC:** agora reconhecem planos de contas próprios pelo nome das contas (ex.:
  1.1.01 Caixa, 1.1.02 Bancos, 1.1.04–06 Estoques), além do plano padrão.

## v13.93 · RH, Viagens, Retaguarda e Lojas (recurso `gestao_v1393`)

Tudo fica atrás do recurso `gestao_v1393`: ativo na Homologação; Produção e Falco só depois de **Liberar Versão em Produção**.
Não há migração de banco, rota nova nem variável de ambiente nova. Para atualizar, descompacte o ZIP na raiz do projeto e envie pelo GitHub Desktop.

**1 · Permissão isolada de salários**
- Nova opção **Pode ver salários** (`rh.ver_salarios`) no módulo RH da Gestão de Acessos. Só quem a recebe (ou o Master) vê salário, líquido e custo.
- O perfil Gestor de Área/Setor deixa de herdar essa visão: continua vendo a equipe, sem os valores.
- No servidor, `salarios` e `rh_folhas` só são lidos com `rh.ver_salarios` (403 sem ela ou com o recurso desligado); a gravação segue só do Master.
- O relatório da equipe ganhou a opção "Incluir salário base, líquido e custo", que só aparece para quem tem a permissão.

**2 · Férias em períodos**
- Até 3 períodos, somando no máximo 30 dias (20 se vender 1/3): um com 14 dias ou mais e os demais com 5 ou mais (CLT, art. 134, §1º), sem sobreposição e sem datas no passado.
- Antes das datas, duas opções: vender 1/3 (abono pecuniário de 10 dias, art. 143 da CLT) e adiantar a 1ª parcela do 13º (art. 2º da Lei 4.749/1965).
- Atenção: **10 + 10 + 10 não passa** (falta um período de 14 dias); 15 + 15, 20 + 10 e 14 + 8 + 8 passam. Não cobre a regra do art. 134, §3º (início das férias nos 2 dias antes de feriado ou descanso semanal).

**3 · Folga por período:** Data Inicial e Data Final, com contagem automática dos dias (até 31).

**4 · Hierarquia transitiva:** o gestor do setor vê e aprova férias, folga e a solicitação de viagem de toda a árvore abaixo dele
(liderados dos liderados, departamentos e sub-departamentos), sem decidir o próprio pedido. Prestação, exclusão de viagem e zerar FCX seguem só do Master.

**5 · Depósitos "Parcialmente":** Check 1 com Sim = 100% dos pontos mantidos, Parcialmente = 50% e Não = 0%. Registros antigos continuam valendo.

**6 · Gestão de Lojas › Máquinas POS Consolidado:** Filial, Adquirente, Qtd de POS, valor unitário de aluguel e custo total, por filial e para a rede (Excel e PDF).

**7 · Gestão de Lojas › Indicadores & KPIs Operacionais:** venda, custo operacional e resultado por m² (área de vendas cadastrada). Custos restritos a quem acessa Contratos; folha só com `rh.ver_salarios`.

**8 · Viagens:** selo vermelho **PRAZO EXCEDIDO - PRESTAÇÃO PENDENTE** quando o prazo da prestação passou, com filtro "Prazo excedido".

**Arquivos do backend alterados:** `netlify/lib/permissoes.mjs` e `netlify/lib/matriz-acessos.mjs` (regerado do painel). `public/index.html` é a v13.93.

**Como conceder a permissão:** Gestão de Acessos › editar o usuário › módulo RH › marque **Pode ver salários**.

**Testes:** `tests/teste-contabil.mjs`, `teste-contabil-v1391.mjs`, `teste-adiantamentos.mjs`, `teste-carga-falco.mjs` e `teste-ambiente-falco.mjs` seguem verdes (rode cada um com o banco recriado por `tests/preparar-banco.sh`).

## v13.94 · Layout 100% da largura e consulta automática de CNPJ/CPF (recurso `gestao_v1394`)

Tudo fica atrás do recurso `gestao_v1394`: ativo na Homologação; Produção e Falco só depois de **Liberar Versão em Produção**.
Há **uma migração nova** (`20261110120000_esquema_empresas_receita.sql`: coluna `receita` em `contab_empresas`, sem perda de dados) e **nenhuma variável de ambiente obrigatória**.
Para atualizar, descompacte o ZIP na raiz do projeto e envie pelo GitHub Desktop (o Netlify aplica a migração no deploy; o build e o botão do Master também sabem aplicá-la — veja "Automação de migrações", abaixo).

**1 · Layout responsivo, 100% da largura, sem rolagem horizontal** (painel, FCX e Módulo Contábil)
- Sem largura máxima nos contêineres principais; respiro lateral fluido de 1,5 a 2 rem (1 rem no celular). Vale para laptop 1366/1440, Full HD 1920 e ultra-wide.
- Grades e cartões (`.g2` a `.g5`, formulários, módulos, FCX, Contábil) se redistribuem sozinhos conforme a largura.
- Tabelas: densidade menor (fonte e espaçamento proporcionais). Se mesmo assim não couberem, o painel mede e troca a barra de rolagem por **cartões**: um cartão por linha, com o nome da coluna acima de cada valor. A medição é refeita a cada render, ao redimensionar e ao abrir/fechar o menu. Vale para Gestão de Pessoal, Rateio de Faturamento por Loja (Ponto de Equilíbrio), Lojas, Contratos, Fornecedores e Clientes etc.
- Fica com rolagem só dentro do próprio quadro: mapas de calor/matrizes (`.heat`), relatórios A4 e impressão, e tabelas marcadas com `data-rt94="off"`.
- O FCX ganhou apenas um bloco `<style id="fw94">` (CSS, só na tela). Nenhuma função do FCX mudou (Regra de Ouro).

**2 · Consulta automática de CNPJ (Receita Federal)**
- Nova função `GET /api/consulta-cnpj?cnpj=…` (`netlify/functions/consulta-cnpj.mjs` + `netlify/lib/consulta-cnpj.mjs`): consulta a **BrasilAPI** e, se ela falhar (erro, tempo esgotado ou resposta vazia), a **MinhaReceita**. Exige sessão aberta (401 sem login), valida os dígitos (400), devolve 404 se o CNPJ não existe, 429 após 40 consultas por minuto por sessão e 502 se as duas fontes estiverem fora. Cache de 10 min em memória (por instância). O navegador nunca chama as APIs públicas.
- Ao digitar o 14º dígito (ou ao sair do campo) o painel mostra "Buscando dados do CNPJ..." e preenche Razão Social, Nome Fantasia, CEP, Logradouro/número/complemento, Bairro, Cidade, UF, Capital Social e Situação Cadastral. Campos vazios na resposta não apagam o que já foi digitado; se a Receita não responder, o formulário segue livre para preencher à mão.
- Onde vale: Gestão de Lojas (CNPJ da loja), Empresa da Conciliação de Meios de Pagamento, **CNPJ do TEF**, Módulo Contábil › Empresas (botão "Consultar Receita") e o novo cadastro de Fornecedores e Clientes.
- Variáveis opcionais (só para testes ou troca de provedor): `CNPJ_URL_BRASILAPI`, `CNPJ_URL_MINHARECEITA` (com `{cnpj}`) e `CNPJ_TIMEOUT_MS`.
- No painel hospedado no claude.ai (sem servidor) a consulta direta fica bloqueada: o painel avisa e o formulário segue livre. A consulta funciona na versão Netlify.

**3 · CPF:** máscara automática 000.000.000-00, conferência dos dígitos verificadores ao sair do campo e alerta (campo vermelho + mensagem) antes de salvar; CPF inválido não grava.

**4 · Novo módulo 13 · Fornecedores e Clientes** (pessoa jurídica pelo CNPJ, pessoa física pelo CPF; papéis fornecedor e/ou cliente; busca e filtros; inativar/reativar; excluir com confirmação; CNPJ/CPF repetido é barrado).
- Permissões na Gestão de Acessos: Ler (`parceiros.ver`), Modificar (`parceiros.editar`) e Excluir (`parceiros.excluir`).
- No servidor, a coleção `parceiros` só é lida/gravada com essas permissões (contém CPF de pessoa física); o perfil Loja nunca acessa; excluir exige `parceiros.excluir`.

**Arquivos do backend alterados/novos:** `netlify/functions/consulta-cnpj.mjs`, `netlify/lib/consulta-cnpj.mjs`, `netlify/functions/contabil.mjs` (empresa guarda o bloco `receita`), `netlify/lib/regras.mjs`, `netlify/lib/permissoes.mjs`, `netlify/lib/documentos.mjs`, `netlify/lib/matriz-acessos.mjs` (regerado), migração `20261110120000_esquema_empresas_receita.sql`. `public/` é a v13.94.

**Testes novos:** `tests/teste-consulta-cnpj.mjs` (API da consulta com a Receita simulada). Para rodá-lo:
`bash tests/preparar-banco.sh` e suba `tests/servidor-local.mjs 8890` com `CNPJ_URL_BRASILAPI='http://127.0.0.1:8895/brasil/{cnpj}' CNPJ_URL_MINHARECEITA='http://127.0.0.1:8895/minha/{cnpj}' CNPJ_TIMEOUT_MS=700`.

### v13.94 · Automação de migrações do banco (revisão do pacote v13.94)

O banco é gerenciado pelo Netlify (Netlify Database) e ninguém usa console SQL. Duas peças aplicam as migrações sozinhas:

1. **Build:** o `netlify.toml` agora roda `node scripts/run-migrations.mjs && node scripts/preparar-ambiente.mjs`. O script lê `netlify/database/migrations/`, conecta com `NETLIFY_DB_URL` (a mesma que as funções usam; se ela não existir, usa `DATABASE_URL`) e aplica as migrações pendentes **antes** de compilar o site.
2. **Botão do Master:** em **Sistema & Segurança › Backup e dados**, logo abaixo da Gestão de Ambientes, há o bloco recolhido **Banco de dados · Migrações** (etiqueta "avançado · só Master"). Ao abrir, ele mostra o que está aplicado e pendente e se o esquema que o painel exige está completo; **Executar Migrações do Banco** pede confirmação e roda na hora, pela função `POST /api/migracoes`. Só aparece para o Master (não simulado), só nos sites do Netlify e só com o recurso `gestao_v1394` ligado. Cada execução vai para o log de auditoria. A função recusa quem não é Master (401/403).

**Por que só as migrações "repetíveis".** O Netlify também aplica essa pasta no deploy, antes de publicar, e a documentação dele manda usar outra pasta quando se quer um sistema próprio, para não haver conflito. Se o script rodasse o esquema inicial ou a semente e depois o Netlify tentasse de novo, o deploy seria bloqueado por duplicidade. Por isso:

- O script só executa migrações **aditivas**, que podem rodar duas vezes sem alterar nada: `CREATE TABLE IF NOT EXISTS`, `CREATE [UNIQUE] INDEX IF NOT EXISTS`, `ALTER TABLE … ADD COLUMN IF NOT EXISTS` e `CREATE EXTENSION IF NOT EXISTS`. Quando o Netlify aplicar a mesma migração no deploy, ela é um "não faz nada".
- Todo o resto (esquema inicial, semente, INSERT/UPDATE/DELETE, funções, gatilhos, views, DROP…) continua sendo do Netlify. O script lista essas migrações como "geridas pelo Netlify" e **nunca** as executa. Hoje, das 8 migrações do projeto, 3 são repetíveis (`20261107120000_esquema_adiantamentos.sql`, `20261110120000_esquema_empresas_receita.sql` e, desde a v13.95, `20261111120000_esquema_backups_nuvem.sql`) e 5 são do Netlify.
- Banco novo (ainda sem o esquema inicial): o script não toca em nada; o esquema inicial é do deploy do Netlify.
- Pré-requisito ausente (tabela ou coluna que o Netlify ainda não criou): a migração fica "adiada", sem erro.
- Cada migração roda numa transação (ou entra inteira, ou nada), com trava consultiva: build e botão ao mesmo tempo não se atropelam. `lock_timeout` e `statement_timeout` impedem o build de ficar pendurado.
- Erro de SQL: o build **falha** (sai com 1), mostra o arquivo, o código e a primeira linha da mensagem, e não publica código que depende da migração. Sem conexão com o banco: avisa e segue (o deploy do Netlify aplica); com `MIGRACOES_ESTRITO=1` falha.
- Livro-razão próprio: tabela `painel_migracoes` (nome do arquivo, hash, origem `build`/`botao`, data). Não guarda dado pessoal. Migração já aplicada **não é refeita** mesmo que o arquivo mude (o status avisa "alterado depois de aplicado").
- A saída do script e as respostas da função nunca mostram a URL do banco, host, usuário ou o texto SQL.

**Variáveis (todas opcionais):** `MIGRACOES_DESLIGADAS=1` (pula tudo), `MIGRACOES_ESTRITO=1` (falha o build também sem conexão), `MIGRACOES_LOCK_MS` e `MIGRACOES_STMT_MS` (esperas máximas em ms).

**Comandos:** `npm run migrar` (aplica as pendentes), `npm run migrar:status` (só lista, não altera o banco) e `node scripts/run-migrations.mjs --embutir` (só regenera o módulo embutido).

**Módulo embutido.** As Netlify Functions não leem arquivos .sql no servidor; por isso o build gera `netlify/lib/migracoes-embutidas.mjs` com o SQL **só das migrações repetíveis** (da semente vai só o nome). O arquivo é refeito a cada build e já vem no ZIP; não o edite.

**Quando criar uma migração nova:** escreva-a como "só cria o que falta" (veja acima). Se uma migração precisar de INSERT/UPDATE ou de um `CREATE` sem `IF NOT EXISTS`, ela continua valendo: fica por conta do deploy do Netlify, como sempre. Quando a migração passar a ser exigida pelo painel, acrescente o item em `VERIFICACOES`, em `netlify/lib/migracoes.mjs`, para o bloco do Master mostrar se o esquema está completo.

**Arquivos novos/alterados:** `scripts/run-migrations.mjs`, `netlify/lib/migracoes.mjs`, `netlify/lib/migracoes-embutidas.mjs` (gerado), `netlify/functions/migracoes.mjs`, `netlify.toml` (comando de build), `package.json` (scripts `migrar` e `migrar:status`), `tests/teste-migracoes.mjs`, painel (`public/index.html`).

**Teste:** `tests/teste-migracoes.mjs` (43 verificações: análise do SQL, banco novo e existente, migração pendente da v13.94, idempotência, falha com desfazer, execução simultânea, `lock_timeout`, o script de build com todas as variáveis e a API com 401/403/405/200). Com o servidor local no `painel_teste` (`bash tests/preparar-banco.sh`, `NETLIFY_DB_URL=… node tests/servidor-local.mjs 8890`): `NETLIFY_DB_URL=… node tests/teste-migracoes.mjs`. Ele cria e apaga bancos temporários `painel_mig_*` no mesmo Postgres.

## v13.95 · Pontos de Restauração na Nuvem (recurso `backup_nuvem_v1395`)

O backup deixa de depender de um arquivo `.json` baixado no computador: o próprio banco guarda **fotografias (snapshots) versionadas** dos dados do painel, e o Master volta a qualquer uma delas. O arquivo `.json` continua existindo, mas como **contingência secundária** (bloco recolhido na tela).

**Onde fica.** Sistema & Segurança › **Backup e dados**, seção **Pontos de Restauração na Nuvem** (acima das planilhas): botão **Criar Ponto de Restauração Agora**, tabela dos 30 pontos mais recentes (Data/Hora, Tipo, Criador, Registros · Tamanho) e, só para o Master, **Restaurar esta versão**. Abaixo, o bloco recolhido **Contingência · cópia em arquivo local (.json)** guarda o download e o upload do `.json`. Só aparece nos sites do Netlify, e só com o recurso ligado: a Homologação já nasce com ele; Produção e Falco recebem em **Liberar Versão** (marque Configurações gerais).

**Banco.** Tabela `painel_backups_historico` (migração repetível `20261111120000_esquema_backups_nuvem.sql`, criada no deploy, no build e pelo botão Executar Migrações do Banco): `id`, `data_hora`, `usuario_cpf`, `tipo_backup` (`AUTOMATICO`, `MANUAL` ou `PRIMEIRO_ACESSO`), `payload_json`, `total_registros`, `versao_painel`, e ainda `usuario_nome`, `tamanho_bytes`, `sha256` (integridade), `preventivo` e `nota`. Cada site do Netlify tem o seu banco e, portanto, o seu histórico.

**Quando um ponto é criado.**

- **Primeiro acesso do dia (`PRIMEIRO_ACESSO`):** logo depois do login de **qualquer** usuário (Master, Operacional, Loja…), o painel chama em segundo plano `verificar-primeiro-acesso`. Se ainda não existe ponto de hoje (dia de Brasília), o servidor cria um, sem aviso nem espera na tela. Várias pessoas entrando juntas geram um único ponto (trava consultiva no banco). Se o banco estiver ocupado ou a tabela ainda não existir, o servidor só adia (a tela não é afetada) e a próxima entrada tenta de novo.
- **Agendado (`AUTOMATICO`):** a função `netlify/functions/backup-agendado.mjs` roda todo dia às **23:59 de Brasília**. Como o agendador do Netlify usa UTC, o cron é `59 2 * * *` (Brasília não tem horário de verão). É idempotente: se já houve um ponto agendado nas últimas 20 h, não cria outro.
- **Manual (`MANUAL`):** botão **Criar Ponto de Restauração Agora** (Master). No máximo um a cada 20 s e 20 por dia, para rajadas não empurrarem os pontos antigos para fora da retenção.

**O que entra e o que não entra.** Entram todas as coleções de documentos (lojas, colaboradores, FCX, Retaguarda, contratos, configurações, usuários…). Ficam de fora: log de auditoria, presença, marcadores do sistema, os arquivos anexos (PDFs e imagens) e o livro contábil (os lançamentos contábeis são intangíveis e só se corrigem por estorno). O ponto é montado inteiro dentro do Postgres (sem trazer os dados para a função), com SHA-256 do conteúdo.

**Retenção.** Mantém os 60 pontos mais recentes (variável opcional `BACKUP_NUVEM_RETENCAO`, de 30 a 365). A poda roda depois de cada criação e nunca apaga o ponto recém-criado nem o preventivo da restauração em andamento.

**Restaurar (só Master).** O modal explica o que acontece e só libera **Restaurar agora** quando a palavra **RESTAURAR** é digitada (exata, em maiúsculas); o servidor confere de novo e recusa sem ela. O servidor:

1. cria antes, e grava de forma definitiva, um **ponto preventivo** com o estado de agora (para desfazer, é só restaurá-lo);
2. confere a integridade do ponto escolhido (SHA-256), o formato e se é do mesmo ambiente; recusa ponto vazio ou adulterado;
3. aplica tudo **numa única transação**: o que existe no ponto é recriado ou voltado, o que foi criado depois some, e cada coleção entra no log de mudanças (os outros computadores se atualizam sozinhos pela sincronização). Ou tudo é aplicado, ou nada;
4. antes de confirmar, checa duas travas: precisa continuar existindo ao menos um Master ativo e **quem está restaurando precisa continuar sendo Master ativo** (senão a transação é desfeita e a tela explica);
5. por padrão, **usuários e senhas ficam como estão hoje** (uma senha trocada depois do ponto não volta e ninguém perde o acesso); a caixa "Restaurar também usuários e acessos" muda isso. Sessões abertas continuam válidas.

Depois, a tela mostra o resumo (criados, atualizados, removidos), o número do ponto preventivo e o botão **Recarregar o painel**. Criar e restaurar ficam no log de auditoria (módulo backup). O CPF do criador aparece mascarado (`•••.•••.•••-NN`) e o `payload_json` nunca vai para a tela.

**Função agendada no Netlify.** O Netlify só executa funções agendadas no deploy **publicado** (não em previews e branch deploys). Em **Logs › Functions › backup-agendado** aparecem as execuções, e é possível rodar na hora com **Run now** (pelo painel do Netlify, nunca pelo painel do Esposende). O limite de uma função agendada é de 30 s. Em cada um dos três sites a rotina age sobre o banco do próprio site.

**Limite de tempo da restauração.** A restauração roda na função `/api/backup-nuvem` (limite padrão de 10 s no Netlify, ajustável nas configurações do site para bases grandes). A transação é atômica: se o tempo estourar, a tela mostra o erro do servidor e nada fica aplicado pela metade; o ponto preventivo já foi gravado antes. Se isso acontecer, confira em **Atualizar** se o ponto preventivo apareceu, aumente o limite da função nas configurações do site e tente de novo.

**Arquivos novos/alterados:** `netlify/database/migrations/20261111120000_esquema_backups_nuvem.sql`, `netlify/lib/backup-nuvem.mjs` (núcleo: criar, listar, restaurar, primeiro acesso, agendado), `netlify/functions/backup-nuvem.mjs` (`/api/backup-nuvem`: GET listar; POST `criar`, `listar`, `restaurar`, `verificar-primeiro-acesso`), `netlify/functions/backup-agendado.mjs`, `netlify/lib/migracoes.mjs` (item no `VERIFICACOES`), `netlify/lib/migracoes-embutidas.mjs` (regenerado), `tests/servidor-local.mjs` (ignora funções sem rota), `tests/teste-backup-nuvem.mjs`, `tests/teste-migracoes.mjs`, painel (`public/index.html`).

**Teste:** `tests/teste-backup-nuvem.mjs` (54 verificações: tabela e restrições, 401/403/405/429, ponto de primeiro acesso com 6 pedidos simultâneos gerando 1 ponto, dia de Brasília, agendado idempotente, retenção, restauração completa, preventivo, travas de Master, adulteração, outro ambiente e restaurações simultâneas). Mesmo preparo do `teste-migracoes.mjs`: `bash tests/preparar-banco.sh`, `NETLIFY_DB_URL=… node tests/servidor-local.mjs` e `NETLIFY_DB_URL=… node tests/teste-backup-nuvem.mjs`.

## v13.96 · Recebível sem "LOTE", partidas dobradas coloridas e Biblioteca CPC & Regras Fiscais (recurso `gestao_v1396`)

Tudo fica atrás do recurso `gestao_v1396`: ativo na Homologação; Produção e Falco só depois de **Liberar Versão em Produção**. Desligado, a tela fica exatamente como era na v13.95.
**Não há migração nova, função nova nem variável de ambiente nova.** Para atualizar, descompacte o ZIP na raiz do projeto e envie pelo GitHub Desktop (mudam só `public/index.html`, `public/fcx.html`, `public/contabilidade_v1391.html` e este README).

**1 · Consolidado de Entradas (Vendas + Prestações): rótulo da prestação sem "LOTE"** (painel inicial e FCX · Recebível Diário)
- O identificador interno `LOTE` do arquivo de cartões do ERP continua sendo usado **apenas** para classificar o valor na coluna **Prestação**. Ele não aparece mais para o usuário.
- O rótulo mostra a adquirente e a forma de recebimento, por exemplo **GETNET Débito**, e a bandeira quando o arquivo traz uma (**GETNET Débito · Visa**). Se o arquivo não identifica uma única adquirente, aparece "Cartão de Débito · prestação".
- Os totais não mudam; só o texto. Com o recurso desligado, os rótulos antigos permanecem.

**2 · Módulo Contábil: partidas dobradas redesenhadas**
- Cada linha mostra **[Código] - [Nome da conta]** na primeira coluna; o nome repetido depois do valor foi removido.
- **Débito** e **Crédito** por extenso, em selo (badge) destacado, no lançamento, na lista de lançamentos e no Livro Diário. No Razão e no Balancete, o saldo aparece como Devedor/Credor.
- Cores por grupo contábil (selos e indicadores): **verde** Ativo (grupo 1), **vermelho** Passivo (grupo 2), **azul** Patrimônio Líquido (grupo 3), **laranja** Resultado/DRE (grupos 4, 5 e 6). Indicadores usam #059669, #DC2626, #2563EB e #EA580C no tema claro e #10B981, #EF4444, #3B82F6 e #F97316 nos temas escuros; o texto dos selos usa tons ajustados para contraste mínimo de 4,5:1 (WCAG AA) em todos os temas.
- Layout responsivo (980 e 760 px, e celular), sem rolagem horizontal, com regras de impressão no CSS.

**3 · Módulo Contábil › aba "Biblioteca CPC & Regras Fiscais"**
- Busca por palavra-chave (sem diferenciar acentos) e filtro por categoria (Contábil, Fiscal, Todos), com contador de resultados; com até 3 resultados os cartões abrem sozinhos.
- Oito cartões expansíveis com resumos práticos para varejo de calçados e lojas: **CPC 00** (estrutura conceitual, débito/crédito, ativo/passivo), **CPC 06 (R2)** (aluguéis de lojas em shopping e rua), **CPC 16** (estoques e custo de aquisição), **CPC 27** (imobilizado, benfeitorias em lojas alugadas e depreciação) e o **Guia Fiscal Varejo** (consumidor final × contribuinte, ICMS-ST, PIS/COFINS e tabela rápida de CFOPs de entrada e saída).
- Conteúdo **orientativo**, com data de revisão (novembro de 2026); não substitui a análise do contador. Pontos de atenção do conteúdo: calçados (NCM 64) **não** são monofásicos de PIS/COFINS; o ICMS-ST de calçados depende do estado; a Reforma Tributária (EC 132/2023 e LC 214/2025) tem calendário de transição (CBS/IBS de teste em 2026, PIS/COFINS dando lugar à CBS em 2027, ICMS/ISS dando lugar ao IBS de 2029 a 2032); empresas sob a NBC TG 1000 / ITG 1000 não aplicam o CPC 06 (R2).
- Só aparece dentro do painel (iframe embutido); o Módulo Contábil aberto sozinho trata o recurso como desligado.

**Como o recurso é lido.** O FCX e o Módulo Contábil (que rodam em iframe) consultam `window.parent.Recursos.ativo('gestao_v1396')`; sem o painel pai, ficam no comportamento antigo.

**Testes:** `test1396.js` (Recebível no painel e no FCX, com recurso ligado e desligado, mais as guardas da Regra de Ouro) e `test1396c.js` (Contábil com o servidor Netlify: partidas, cores, selos, Biblioteca, contraste, 5 larguras de tela). Todos os dados de teste são fictícios.

## v13.97 · Consolidado de Entradas reestruturado: PIX real, Crédito e Débito por adquirente e Resumo por Adquirente (recurso `gestao_v1397`)

Tudo fica atrás do recurso `gestao_v1397`: ativo na Homologação; Produção e Falco só depois de **Liberar Versão em Produção**. Desligado, o quadro fica exatamente como na v13.96.
**Não há migração nova, função nova nem variável de ambiente nova.** Para atualizar, descompacte o ZIP na raiz do projeto e envie pelo GitHub Desktop (mudam só `public/index.html`, `public/fcx.html` e este README).
O quadro **Consolidado de Entradas (Vendas + Prestações)** vale no painel (tela inicial › Resumo do Recebível do Dia) e no FCX (Recebível Diário). Os dois usam o mesmo cálculo, então mostram os mesmos números e a mesma estrutura.

**1 · Estrutura** (colunas Meio de pagamento | Vendas | Prestação | Total | Part.)
- **Total em Dinheiro**: como era.
- **Total em PIX**: o valor real do dia nas duas colunas. Vendas: o valor digitado no Recebível Diário; se nada foi digitado, o PIX do dia no **histórico de vendas do FCX** (com aviso da origem). Um R$ 0,00 digitado de propósito é respeitado. Prestação: o PIX da Conciliação dos recebimentos (Retaguarda). Desligado, o histórico não entra.
- **Total Cartões de Crédito** (linha de soma e detalhamento): Credsystem (Cartão da Loja; entra só no dia do vencimento), Getnet - Crédito e Safra - Crédito (já líquidos de MDR, antecipação e POS, como antes).
- **Total Cartões de Débito** (linha de soma e detalhamento): Getnet - Débito e Safra - Débito, com as vendas na coluna Vendas e as prestações na coluna Prestação, na mesma linha. Outra adquirente que apareça no fechamento ganha as próprias linhas de Crédito e Débito.
- **Total Geral de Entradas do Dia**: igual ao de antes. A v13.97 só reparte o que já entrava no cartão; o total do dia não muda (salvo o PIX, quando o histórico do FCX é usado).
- Os grupos Crédito e Débito têm um botão ▾/▸ para recolher e mostrar o detalhamento (começa aberto). Na impressão e no PDF o relatório sai sempre aberto e sem os botões.

**2 · Resumo por Adquirente** (logo abaixo da tabela): Getnet, SafraPay (Safra) e Credsystem (Cartão da Loja), com Débito (vendas + prestação), Crédito, Total e Part., e o total em cartões. A Credsystem fica na coluna Crédito, como na tabela principal.

**3 · Regras de consolidação**
- O identificador `LOTE` do arquivo de cartões do ERP continua sendo só a marca interna de "prestação": ele nunca aparece para o usuário e o valor vai para o Débito da adquirente que o recebeu (Getnet ou Safra), na coluna Prestação.
- A adquirente de cada prestação vem do fechamento da Auditoria de Adquirentes (Conciliação e Cruzamento › Gravar). Se esse fechamento e a Conciliação dos recebimentos não fecham, o valor da Conciliação é repartido na proporção do fechamento e aparece um aviso. Se o fechamento não identifica a adquirente: com uma só adquirente com débito, ela recebe o valor; com mais de uma, aparece a linha "Débito · adquirente não identificada" (e um aviso), sem chutar.
- Débito × Crédito vem da operação gravada no fechamento. Fechamentos gravados antes da v13.87, sem separar débito e crédito, entram em Crédito, com aviso para regravar o Cruzamento.
- No FCX, a prestação continua pelo líquido de MDR (como na v13.87); no painel, pelo valor bruto da Conciliação.
- O rótulo da Credsystem é "Credsystem (Cartão da Loja)", sem o nome da empresa, para o FCX continuar neutro na marca.

**4 · Impressão (A4 paisagem):** a capa continua em uma página. No quadro novo o gráfico "Entradas × Saídas" passa para a coluna das Saídas, e as linhas ficam um pouco mais compactas.

**Como o recurso é lido.** O FCX consulta `window.parent.Recursos.ativo('gestao_v1397')` e usa as funções `PainelFCX.consolidado1397`, `pixReal1397` e `pixDoHistorico1397` do painel; sem o painel pai (FCX aberto sozinho), ele fica no comportamento antigo.

**Testes:** `test1397.js` (38 verificações: estrutura, ordem e valores do quadro no FCX e no painel; Resumo; recolher/mostrar; Credsystem do dia; PIX digitado × histórico × zero; prestação por adquirente, proporcional, sem adquirente e com bandeira "LOTE"; recurso desligado; impressão em A4 com o mesmo número de páginas; celular sem rolagem lateral e com o botão de recolher; guardas da Regra de Ouro, incluindo o patch reverso do FCX). Os testes antigos de Recebível (1382, 1383, 1387 e 1396) passam a rodar com os recursos novos desligados, e os guardas do FCX comparam com `fcx_v1397.html`. Todos os dados de teste são fictícios.

## v13.98 · PIX do Consolidado de Entradas pela entrada prevista do dia e blocos de cartão sem linhas de PIX (recurso `gestao_v1398`)

Tudo fica atrás do recurso `gestao_v1398`: ativo na Homologação; Produção e Falco só depois de **Liberar Versão em Produção**. Desligado, o quadro fica exatamente como na v13.97. O recurso depende da estrutura nova da v13.97 (`gestao_v1397`): se ela estiver desligada, a v13.98 também não age.
**Não há migração nova, função nova nem variável de ambiente nova.** Para atualizar, descompacte o ZIP na raiz do projeto e envie pelo GitHub Desktop (mudam só `public/index.html`, `public/fcx.html` e este README).
Vale no painel (tela inicial › Resumo do Recebível do Dia) e no FCX (Recebível Diário), com o mesmo motor (`PainelFCX.pixPrevisto1398`, `cartaoSemPix1398` e `consolidado1398`).

**1 · PIX = entrada prevista do dia do relatório (D0).** O PIX liquida no próprio dia (prazo 0), então a linha **Total em PIX (Entrada Prevista)** projeta o dia do relatório e **não lê mais as vendas em PIX do dia anterior**.
- **Vendas** = Vendas Previstas do dia em R$ × % do PIX nos Meios de Pagamento do mês. Vendas Previstas do dia = Peso do dia (Parâmetro 2) × Meta de Caixa do mês (Parâmetro 1, já com o redutor), a mesma conta do FCX.
- **Prestação** = Vendas Previstas do dia × % de Impacto da Prestação no Caixa (Parâmetro 3) × % do PIX na distribuição da prestação do dia (Parâmetro 3).
- Exemplo: vendas previstas R$ 100,00 com 10% de PIX = R$ 10,00; prestação de 10% (R$ 10,00) com 20% em PIX = R$ 2,00; o PIX do dia é R$ 12,00.
- Os valores são brutos, como na fórmula (sem a taxa do PIX). Dia com peso zero (por exemplo domingo) dá R$ 0,00 sem aviso. Sem Meta de Caixa, sem pesos dos dias ou sem Meios de Pagamento do mês, o PIX fica em R$ 0,00 e um aviso diz qual parâmetro falta.
- O PIX digitado em Vendas (D-1), o PIX do histórico de vendas do FCX (v13.97) e o PIX da Conciliação dos recebimentos **deixam de ser somados**; uma nota abaixo do quadro avisa. No FCX o campo de PIX do formulário vira somente leitura ("PIX · entrada prevista de <dia>") e só o Dinheiro continua sendo digitado; no painel o aviso de "digitar" pede só o Dinheiro.
- Dinheiro, cartões, prestação em Dinheiro e prestação no Débito continuam como na v13.97 (D-1 e Conciliação). No cartão "Entradas do dia" o **Previsto FCX** passa a usar o PIX previsto de hoje.

**2 · Sem "Pix - Crédito" e "Pix - Débito" nos blocos de cartão.** Essas linhas vinham do fechamento de cartão: a prestação paga em PIX aparecia como uma adquirente chamada "PIX" (e ainda puxava parte da prestação do Débito da Getnet ou da Safra), e operações Pix dentro do arquivo da adquirente caíam no Crédito. Agora o motor tira do cartão a adquirente "PIX" (ou "PIX - POS") e as operações com modalidade Pix de qualquer adquirente, antes de montar o quadro. Total Cartões de Crédito e de Débito só têm credenciadoras (Credsystem, Getnet, Safra e as que aparecerem), e o PIX só existe na linha Total em PIX (Entrada Prevista). O valor retirado do cartão sai do total (não soma duas vezes) e um aviso mostra quanto foi. O mesmo vale na página do cartão do FCX.

**3 · Impressão (A4 paisagem):** a capa continua do mesmo tamanho; o PIX previsto e o PIX digitado não geram aviso diário na capa (a explicação fica numa nota do quadro).

**Como o recurso é lido.** O FCX consulta `window.parent.Recursos.ativo('gestao_v1398')`; sem o painel pai (FCX aberto sozinho), fica no comportamento da v13.97. Os parâmetros (Meta, pesos, meios de pagamento e prestação por modalidade) são os do próprio FCX (`esp2:monthMeta`, `esp2:weightsByMonth`, `esp2:monthParams`, `esp2:prestacaoModalidadePct`); o painel os lê do armazenamento do FCX.

**Testes:** `test1398.js` (41 verificações: o exemplo do pedido, redutor, peso zero, parâmetro faltando, percentuais diferentes, linhas Pix - Crédito/Débito fora dos blocos de cartão com a prova do defeito na v13.97, totais sem somar duas vezes, painel e FCX iguais, recurso desligado, PDF, celular e guardas da Regra de Ouro com o patch reverso do FCX). Os testes de 1388, 1389, 1390, 1393 e 1394 passam a comparar o FCX com `fcx_v1398.html`; 1396 e 1397 desfazem o patch em cadeia (v13.98, v13.97 e v13.96) e o 1397 roda com o recurso novo desligado; o smoke espera 39 atualizações (v13.65 a v13.98). Todos os dados de teste são fictícios.


## v13.99 · Popup universal de crítica de carga e ordenação com relatórios nas tabelas (recurso `gestao_v1399`)

Tudo fica atrás do recurso `gestao_v1399`: ativo na Homologação; Produção e Falco só depois de **Liberar Versão em Produção**. Desligado, o painel, o FCX e o Módulo Contábil ficam exatamente como na v13.98.
**Não há migração nova, função nova nem variável de ambiente nova.** Para atualizar, descompacte o ZIP na raiz do projeto e envie pelo GitHub Desktop (mudam só `public/index.html`, `public/fcx.html`, `public/contabilidade.html`, `public/contabilidade_v1391.html` e este README).

**1 · Popup de crítica de toda carga de arquivo.** Ao terminar de ler qualquer arquivo, abre na hora uma janela com o resultado da operação:
- **Ícone em destaque:** verde (carga concluída), amarelo (concluída com alertas: houve linha ignorada, repetida ou inválida) ou vermelho (carga não concluída, com o motivo em linguagem simples).
- **Resumo da carga:** nome e tamanho do arquivo (ou de cada arquivo), data e hora da operação, linhas lidas, registros processados, ignorados, repetidos, inválidos e o valor total consolidado quando existe (vendas brutas, créditos, saídas, orçamento, folha…), mais os campos próprios de cada tela.
- **Detalhe das inconsistências:** cada item ignorado, repetido ou inválido aparece numa lista com barra de rolagem, com o tipo, a linha do arquivo e o motivo.
- **Botões:** **Copiar Relatório de Carga** (texto pronto para colar em e-mail ou chamado) e **Fechar**. Sem CPF, CNPJ ou dados de cliente na janela: a lista mostra a linha e o motivo, não a pessoa.
- **Onde vale:** ERP (Vendas Consolidadas) e arquivos de adquirentes/LOTE da Auditoria de Adquirentes; Conciliação de Meios de Pagamento (ERP, adquirente, Getnet, OFX e lançamentos); DFC (extratos OFX); Credsystem (relatório diário e metas); Faltas de Caixa (lote) e Base de caixas; Lojas (BASECADASTRO e custos de ocupação); Planejamento Econômico (realizado e vendas); RH (Base Ativa, Folha de pagamento e parametrizações por CSV); Viagens (solicitação por planilha e prestação de contas de Adiantamentos); Backup (leitura e restauração); anexos de PDF e imagem; **FCX** (vendas históricas, pesos por dia, saídas, orçamento e backup) e **Módulo Contábil** (Importar contas do FCX). O FCX e o Módulo Contábil, que rodam dentro do painel, usam a mesma janela do painel; abertos sozinhos continuam como antes.
- **Onde fica a decisão:** a janela só informa. Quem decide continua sendo a tela de cada importação (prévia, confirmação, gravação); a janela de crítica abre por cima e a prévia continua por baixo.

**2 · Ordenação por clique no cabeçalho e "Gerar Relatório / Exportar".** Vale nas tabelas simples do painel. Retaguarda Financeira: Vendas como Consumidor, Faltas de Caixa, Conta Cofre, Depósito de Valores, Ocorrências Globais, Pendências Credsystem e IEO · Ranking. Demais módulos: Início (Resumo do Recebível), Gestão de Lojas, Planejamento Econômico, RH (Colaboradores), Credsystem (Metas), Acessos e Auditoria, todos conferidos no navegador. Pessoal, Viagens, Parceiros, Solicitações, Contratos e Conciliação seguem a mesma regra automática (qualquer tabela simples ganha a barra), mas não tinham dados no ambiente de teste e não foram conferidos tela a tela. A barra também aparece em listas que o módulo redesenha só no corpo (busca e filtro da Gestão de Lojas, por exemplo), mantendo a ordem escolhida.
- **Ordenação:** o título de cada coluna vira botão. Cada clique alterna **crescente (▲)** e **decrescente (▼)**, com a seta no cabeçalho (acessível pelo teclado: Tab e Enter). A coluna é reconhecida como data, número ou texto: período e datas ordenam como data, "R$ 1.234,56" e "12,5%" ordenam como número, o resto em ordem alfabética (acentos e maiúsculas não atrapalham). Célula vazia ("—") vai sempre para o fim. Linha de detalhe acompanha a linha de cima e a linha "Total…" fica no fim. A ordem escolhida continua quando a tela é redesenhada. No celular, a barra acima da tabela traz o seletor **Ordenar por** e o botão ▲/▼.
- **Gerar Relatório / Exportar** (botão no topo da tabela): leva os dados **como estão na tela** (filtros aplicados e ordem atual) em dois formatos. **PDF A4:** cabeçalho com a marca e o título da tela, quantidade de registros, **Filtros aplicados**, **Ordenação** e a tabela (A4 paisagem quando há mais de 6 colunas), com pré-visualização e os botões Imprimir e Baixar PDF. **CSV / Excel:** separador ";" e acentos corretos no Excel (UTF-8 com marca de ordem de bytes), uma coluna por título, números sem "R$" e "%" para somar e filtrar na planilha (a unidade vai no título da coluna, por exemplo "Valor (R$)").
- **Fora desta versão:** matrizes e tabelas de parâmetros, grades de edição, tabelas dentro de janelas, as tabelas paginadas (Contratos, projeção de ocupação, exceções de Adquirentes) e as telas internas do FCX e do Módulo Contábil (que têm seus próprios relatórios) não ganham a barra.

**Como o recurso é lido.** O painel usa `Recursos.ativo('gestao_v1399')`; o FCX consulta `window.parent.Recursos.ativo('gestao_v1399')` e o Módulo Contábil faz o mesmo. Sem o painel pai (FCX ou Contábil abertos sozinhos), ficam no comportamento da v13.98.

**Testes:** `test1399.js` (101 verificações: o popup em si — verde, amarelo e vermelho, copiar, fechar, rolagem, tema escuro e celular —, cada importação com arquivos fictícios (Credsystem, Faltas, Caixas, Ocupação, Planejamento, Backup, ERP, adquirentes, OFX, RH, Folha, Metas, Viagens, Conciliação, FCX e anexos), ordenação de todas as colunas da aba Vendas como Consumidor e de Faltas, Cofre, Depósitos, Ocorrências, Pendências, IEO e Gestão de Lojas (inclusive busca e filtro redesenhando só o corpo), persistência da ordem, teclado, exportação em CSV e PDF A4 com filtro e ordem, linhas de detalhe e total, celular, recurso desligado e guardas da Regra de Ouro) e `test1399c.js` (3 verificações do Módulo Contábil com o servidor local e o Postgres). Os testes antigos passam a rodar com o recurso novo desligado (é o que prova que nada mudou) e os que comparam o FCX e o Contábil desfazem primeiro as trocas da v13.99; o smoke espera 40 atualizações (v13.65 a v13.99). Todos os dados de teste são fictícios.

## v14.00 · Central de Notificações: alertas automáticos por e-mail e WhatsApp (recurso `gestao_v1400`)

Tudo fica atrás do recurso `gestao_v1400`: ativo na Homologação; Produção e Falco só depois de **Liberar Versão em Produção**. Desligado, a tela some do menu, o painel não faz nenhuma chamada nova e o servidor responde `403 recurso_desligado`: o painel, o FCX e o Módulo Contábil ficam exatamente como na v13.99.
**Esta versão muda o backend:** 1 migração aditiva, 2 funções novas, 7 módulos novos em `netlify/lib` e **4 variáveis de ambiente** (a lista está abaixo). Para atualizar, descompacte o ZIP na raiz do projeto e envie pelo GitHub Desktop; o build do Netlify aplica a migração sozinho (`node scripts/run-migrations.mjs`). O FCX e o Módulo Contábil não mudaram.

**Regra de ouro das notificações: faltar chave não trava nada.** Sem as variáveis de ambiente o painel continua igual; a Central mostra "Não configurado" com o **nome** das variáveis que faltam, o teste e o envio automático registram uma linha de **Erro · Configuração** no log com o aviso em português, e o cron simplesmente segue. As regras nascem **todas desligadas**: nada é enviado até o Master ligar.

**1 · Variáveis de ambiente do Netlify** (cada site, ou seja, cada ambiente, tem as suas; nunca vão para o painel, o log ou o ZIP):

| Variável | Para quê |
|---|---|
| `NOTIFICACAO_EMAIL_API_KEY` | Chave da API de e-mail (padrão: Resend, `Authorization: Bearer`). |
| `NOTIFICACAO_EMAIL_FROM` | Remetente, ex.: `Painel de Gestão <alertas@seudominio.com.br>` (domínio verificado no provedor). |
| `NOTIFICACAO_WHATSAPP_ENDPOINT` | URL `https://` completa do envio de texto do provedor de WhatsApp. |
| `NOTIFICACAO_WHATSAPP_TOKEN` | Token/chave do provedor de WhatsApp. |
| `NOTIFICACAO_EMAIL_ENDPOINT` (opcional) | Troca o endereço da API de e-mail (outro provedor REST compatível). Padrão: `https://api.resend.com/emails`. |
| `NOTIFICACAO_WHATSAPP_PROVEDOR` (opcional) | Força `evolution`, `zapi`, `meta` ou `generico` quando a URL não deixa claro. |

O provedor de WhatsApp é reconhecido pela URL: **Evolution API** (`/message/sendText/<instância>`, cabeçalho `apikey`), **Z-API** (`z-api.io`, cabeçalho `Client-Token`), **Meta Cloud API** (`graph.facebook.com`, `Authorization: Bearer`) ou **genérico** (POST JSON com `number`, `phone`, `to`, `text` e `message`, cabeçalhos `Authorization: Bearer` e `apikey`). Endereço que não seja `https://` (exceto localhost, para testes) é recusado. **Meta Cloud API:** texto livre só chega a quem falou com o número nas últimas 24 h; fora dessa janela a Meta exige mensagem de modelo (template) aprovada, e a Central mostra o erro devolvido pelo provedor.

**2 · Banco (migração aditiva `20261112120000_esquema_notificacoes.sql`):**
- `painel_notificacoes_regras` (id, `evento_chave` único, `canal` EMAIL/WHATSAPP/AMBOS, `ativo`, `destinatarios_json`, `parametros_json`, `frequencia`, `ultimo_envio`, mais `ultima_rodada_em`, resumo da rodada e quem alterou).
- `painel_notificacoes_log` (id, `data_hora`, `canal`, `evento_chave`, `destinatario`, `titulo`, `payload_mensagem`, `status` SUCESSO/ERRO, `detalhe_erro`, mais `referencia` (evita envio em dobro), `teste`, `tentativa`, `reenvio_de`). Guarda 120 dias.
- `painel_notificacoes_instantaneo`: o último Resumo do Recebível publicado pelo painel (usado pelo Relatório matinal executivo).
- Só cria tabelas e índices; não mexe em nada existente (o teste de migrações agora confere 9 arquivos, 4 aditivos).

**3 · Funções:**
- `netlify/functions/notificar.mjs` · `/api/notificar` (só o Master): `estado`, `salvar-regra`, `testar`, `logs`, `log` (detalhe), `reenviar` e `instantaneo` (recebe o snapshot do painel). Exige o cabeçalho do painel (CSRF) e o recurso ligado.
- `netlify/functions/notificacoes-agendadas.mjs`: cron `*/5 * * * *` (UTC; a lógica compara no horário de Brasília). Cada rodada: trava (advisory lock) para não rodar duas ao mesmo tempo, avalia as regras ligadas, **janela de 3 horas** depois do horário marcado (se o cron atrasar, ainda envia no mesmo dia), no máximo **60 envios** e **24 s** por rodada (o limite do Netlify é 30 s; o resto fica para a próxima), cada envio é registrado antes de contar como feito (nunca duplica: mesmo evento + referência + canal + destinatário). Falha de rede, 429 ou 5xx tenta de novo até 3 vezes, de 15 em 15 minutos; erro de configuração, destino inválido ou recusa do provedor não repete (aparece no log com o motivo). Só roda no deploy publicado (limite do Netlify para funções agendadas).
- E-mail: HTML limpo (marca, título, tabela de dados, rodapé "Painel de Gestão"), com **PDF A4 anexado** quando o evento tem PDF (gerado no servidor, sem biblioteca externa). Na Homologação o assunto ganha "[Homologação]"; nos testes, "[TESTE]".

**4 · Eventos (9, todos desligados de início):**
- **Adiantamentos de Viagens:** *Lembrete de prestação de contas* (todo dia 09:00; 3 e 1 dia antes do prazo; ao colaborador, e-mail e/ou WhatsApp do cadastro) e *Prazo excedido · prestação pendente* (08:00; quando a viagem vira "PRAZO EXCEDIDO - PRESTAÇÃO PENDENTE": alerta ao colaborador e **resumo à Tesouraria/Financeiro**, só com as viagens ainda não resumidas).
- **Relatório IEO por Gerente Regional:** segunda-feira 08:00; cada Gerente Regional recebe **só os indicadores das lojas da sua regional**, e-mail com **PDF A4** e resumo no WhatsApp. É o mês corrente até a data (na primeira semana do mês, acrescenta o fechamento do mês anterior). Os valores seguem a mesma conta do IEO da tela (conferido no teste contra o código do painel). Regional sem Gerente cadastrado vai só para a cópia (e aparece como Erro · Destino no log).
- **Solicitações Operacionais:** resumo matinal 08:30 para os gestores de controle de loja com as solicitações pendentes acima do SLA (só envia se houver).
- **Relatório matinal executivo (Diretoria/Master):** 07:30; WhatsApp com texto resumido e e-mail com **PDF consolidado**: entradas do dia anterior (vendas + prestações por adquirente), saldo de caixa, faltas de caixa e pendências da Retaguarda.
- **RH:** *Risco de dobra de férias* (60 e 30 dias antes do vencimento do 2º período aquisitivo, para RH e loja) e *Aviso de início de férias* (5 dias antes, ao colaborador).
- **Tesouraria:** *Falta de caixa acima da tolerância*: WhatsApp na hora (verificado a cada 5 min; cada falta é avisada uma vez).
- **TI/Master:** *Confirmação diária do Backup na Nuvem* (07:00): confirma o ponto de restauração da noite (23:59) ou avisa que não foi criado.

**5 · Central de Notificações (Sistema & Segurança, só o Master real; não aparece na simulação de perfil):**
- **Painel de Regras:** faixa de status (E-mail e WhatsApp configurados ou não, envios dos últimos 7 dias, "Como configurar"), um cartão por evento com **liga/desliga**, **Configurar** (canal E-mail, WhatsApp ou Ambos, horário e parâmetros do evento, destinatários automáticos como o colaborador ou o Gerente Regional, destinatários fixos com nome, e-mail e WhatsApp), **Salvar / Descartar alterações** (o rascunho não se perde ao recolher o cartão) e **Testar Disparo** (manda um exemplo marcado como teste para o e-mail/telefone digitado ou para os destinatários salvos; máximo 20 testes por hora).
- **Auditoria de Logs:** tabela dos últimos envios (data e hora, evento, canal, destinatário **mascarado**, mensagem, status) com filtros de status, canal, evento, testes, período e busca; 50 por página com **Carregar mais**; **Detalhes** (motivo do erro, conteúdo enviado, anexos) e **Reenviar Notificação** (com confirmação; grava uma linha nova ligada à original).
- Ligar, salvar, testar e reenviar entram na **Auditoria** do painel só com contagens (sem e-mail, telefone ou chave).

**6 · Resumo do Recebível para o relatório executivo.** O motor do FCX roda só no navegador; por isso o painel, ao calcular o Resumo do Recebível do dia (e a cada 20 minutos quando há alteração), publica o resultado já agregado em `/api/notificar` (`instantaneo`). O relatório matinal usa o instantâneo **de hoje**; se o painel ainda não foi aberto hoje, usa o último publicado e **avisa no próprio relatório** de quando é ("Os valores de entradas e saldo vêm do Resumo do Recebível calculado em …"); se nunca foi publicado, as entradas e o saldo saem vazios com a explicação. Para os números do dia aparecerem às 07:30, o painel (Master ou quem usa o FCX) precisa ter sido aberto antes, e o dinheiro/PIX do dia anterior digitado no FCX (senão entra como R$ 0,00, com aviso). Os instantâneos com mais de 30 dias são apagados.

**7 · Suposições assumidas** (ajustáveis na Central): "falta acima da tolerância" = mais de **10%** das vendas em dinheiro do dia da loja (Credsystem); sem base de comparação, a partir de **R$ 100,00**; janela de 3 dias; "imediato" = até 5 minutos.

**Testes (dados fictícios):** `tests/teste-notificacoes.mjs` **134** (esquema, provedores falsos, PDF, mensagens, paridade do IEO com o painel, cada evento, repetição, limite de tempo, trava, API e permissões, função agendada, segredos); `tests/teste-migracoes.mjs` **43**; `test1400.js` **50** (tela: recurso desligado, menu, 9 cartões, ligar/desligar, configurar e validar, Testar Disparo, logs com filtros, paginação, detalhes e reenvio, servidor **sem chaves**, Resumo do Recebível, celular e escuro). Testes antigos rodam com o recurso novo desligado (`qa_login.js`).

**Regra de Ouro:** região `ADQ_CFG` → `CS_INDICADORES` idêntica à v13.82; OFX/DFC da v13.74.2 intactos; `buildCashBook`/`buildAggregated`/`drawChart` do FCX idênticos à v13.77; `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` **iguais aos da v13.99**.

**Segurança:** a chave entre ambientes (`PAINEL_CHAVE_AMBIENTES`) deve ser trocada (rotacionada) por quem a divulgou; as chaves de e-mail e WhatsApp ficam só nas variáveis do Netlify; o painel nunca mostra a chave (erros do provedor saem com `***`).

## v14.01 · Correção do Backup: sem o modal "Backup diário obrigatório" quando os pontos de restauração na nuvem estão ativos

**Mudança só no front-end e nos testes: sem migração, função, biblioteca nem variável de ambiente nova.** Para atualizar, descompacte o ZIP na raiz do projeto e envie pelo GitHub Desktop (mudam `public/index.html`, este README e o teste novo `tests/teste-backup-modal.mjs`; `public/fcx.html`, `public/contabilidade.html`, `public/contabilidade_v1391.html` e todo o backend ficam iguais aos da v14.00).

**O defeito.** A trava da v13.64 ("Backup diário obrigatório", tela cheia, exige baixar um .json antes de liberar o painel) nunca consultava o recurso `backup_nuvem_v1395`: ela só era desligada por uma variável de teste (`__QA_SEM_TRAVA_BACKUP`). Por isso, mesmo com os pontos de restauração na nuvem funcionando, o modal continuava abrindo no primeiro acesso do dia, e os testes não pegavam o problema (o test1395 rodava com a trava desligada).

**1 · Modal suprimido.** Com o recurso `backup_nuvem_v1395` ativo **e** o banco Postgres do Netlify conectado, o painel não abre mais o modal "Backup diário obrigatório" (Master) nem o "Painel bloqueado" (demais perfis: Operacional, Loja…) e não bloqueia clique, teclado nem rolagem. Detalhes que evitam o "piscar" do modal:
- Em Produção e Falco os recursos liberados vêm do banco (`config/recursos`); enquanto essa lista não chegou o painel **não decide nada** (se não vier em cerca de 20 s, vale a regra antiga, para a proteção nunca depender da rede de recursos). Na Homologação o recurso é sempre ativo e a resposta é imediata.
- O painel também espera a primeira leitura do estado do dia (`sistema/backup_diario`) antes de decidir.
- Liberar o recurso com o modal aberto **fecha** o modal na hora (no máximo 1 minuto, na próxima verificação); desligar o recurso reabre a trava antiga: é reversível.
- **Sem a nuvem a trava continua como era:** no artefato do claude.ai (sem o banco do Netlify) e em ambientes em que o recurso ainda não foi liberado (Produção/Falco antes de "Liberar Versão em Produção") nada muda, porque nesses casos não existe ponto de restauração na nuvem e o .json diário é a única proteção.

**2 · Fluxo automático na nuvem (só em segundo plano).** Ficam apenas o ponto `PRIMEIRO_ACESSO` (o painel chama `POST /api/backup-nuvem` com `verificar-primeiro-acesso` logo depois do login, qualquer perfil, uma vez por abertura do painel; o servidor só cria se ainda não houver ponto no dia) e o agendamento das 23:59 de Brasília. Se a chamada falhar por instabilidade de rede (ou o servidor responder erro), o painel **só registra um aviso no console** ("ponto de restauração do primeiro acesso não criado agora: …"), não mostra nada na tela e não trava. Como a chamada é idempotente, há **uma nova tentativa depois de 1 minuto** (e outra na próxima abertura do painel).

**3 · O .json fica só na Contingência.** Em Backup e dados, com a nuvem ativa, o único botão "Baixar backup completo" (.json) e a restauração de arquivo ficam no bloco recolhido **Contingência** (abre por clique). O arquivo continua contando como o backup do dia (`sistema/backup_diario`).

**Versão no painel.** A lista de recursos ganhou o marcador `backup_corr_v1401` (v14.01), só para o selo de versão e a lista de "Liberar Versão em Produção"; a trava **não** depende dele: vale sempre que `backup_nuvem_v1395` estiver ativo com o banco do Netlify.

**Como conferir:** entre como Master, Operacional e Loja num ambiente com o recurso ativo: nenhum modal aparece e o painel abre direto; em Backup e dados, abra "Contingência" para o .json. Na aba Backup, a lista de pontos mostra o "1º Acesso" do dia.

**Testes (dados fictícios):** `tests/teste-backup-modal.mjs` **24** (sem navegador nem banco: roda a trava e o primeiro acesso extraídos do `public/index.html`: nuvem ativa nunca abre, sem nuvem abre, liberar/desligar ao vivo, espera da lista de recursos, falha de rede só no console com 1 nova tentativa, .json só na Contingência); `test1401.js` **22** (tela, com a trava de verdade e o Postgres: recurso desligado = modal e "Painel bloqueado" como antes; ligado = nunca aparece, nem por um instante, para Master, Operacional e Loja; liberar/desligar ao vivo; ponto PRIMEIRO_ACESSO; rede caída e erro 500; Contingência baixa o .json e conta como backup do dia); `test1395.js` **28** (agora com a trava de verdade nas abas com o recurso ativo); regressão das versões anteriores sem alteração (smoke ajustado: 42 atualizações, v13.65 a v14.01).

**Regra de Ouro:** região `ADQ_CFG` → `CS_INDICADORES` idêntica à v13.82; OFX/DFC da v13.74.2 intactos; `buildCashBook`/`buildAggregated`/`drawChart` do FCX idênticos à v13.77; `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` iguais aos da v14.00; backend inalterado.

**Segurança:** a chave entre ambientes (`PAINEL_CHAVE_AMBIENTES`) deve ser trocada (rotacionada) por quem a divulgou; este pacote não contém segredos.

## v14.02 · Recebíveis em accordion no celular, aprovação de pagamentos das Saídas do Dia e revisão estrita das permissões (recurso `gestao_v1402`)

Tudo novo fica atrás do recurso `gestao_v1402`: ativo na Homologação; Produção e Falco só depois de **Liberar Versão em Produção**. Desligado, a Tela Inicial é a da v14.01 (2 blocos, sem checkboxes), o painel não faz nenhuma chamada nova, as duas permissões novas não aparecem na Gestão de Acessos e o servidor responde `403 recurso_desligado` em `/api/aprovacoes-saidas`.
**Esta versão muda o backend:** 1 migração aditiva (`20261113120000_esquema_aprovacoes_saidas.sql`), 1 função nova (`netlify/functions/aprovacoes-saidas.mjs`, rota `/api/aprovacoes-saidas`), 1 biblioteca nova (`netlify/lib/saidas-aprovacoes.mjs`) e ajustes em `permissoes.mjs`, `matriz-acessos.mjs` (gerado do painel), `migracoes.mjs` / `migracoes-embutidas.mjs`, `notificar.mjs` e nos módulos `notif-*` (10º evento). **Nenhuma variável de ambiente nova.** Para atualizar, descompacte o ZIP na raiz do projeto e envie pelo GitHub Desktop; o build do Netlify aplica a migração sozinho. `public/fcx.html`, `public/contabilidade.html` e `public/contabilidade_v1391.html` **não mudaram** (foram auditados: não havia trava Master de negócio neles).

**1 · Recebíveis em accordion (só celular, largura até 768 px).** Na Tela Inicial › Resumo do Recebível do Dia, os 3 cartões ("Entradas do Dia", "Saídas do Dia", "Saldo do Dia") viram botões (`aria-expanded`) e os blocos detalhados abaixo deles **começam recolhidos**:
- **Entradas do Dia** abre o *Consolidado de Entradas* por modalidade; dentro dele, *Crédito* e *Débito* abrem para mostrar as adquirentes e o *Resumo por Adquirente*.
- **Saídas do Dia** abre a lista de contas/títulos a pagar do dia (com os checkboxes de quem pode autorizar).
- **Saldo do Dia** abre o comparativo **Saldo Previsto Total × Saldo Projetado Pós-Aprovações** (Saldo Projetado = entradas do dia − pagamentos autorizados; muda ao vivo conforme a seleção).
- Acima de 768 px nada muda na disposição: os blocos seguem lado a lado, e o bloco do Saldo aparece em largura total. Girar o aparelho ou redimensionar a janela troca o modo na hora.

**2 · Autorização das Saídas do Dia.** Na lista de títulos (celular e computador, para quem tem a permissão *Autorizar Pagamentos nas Saídas do Dia*; o Master sempre tem):
- Um **checkbox** por título e os botões **Selecionar Todos** / **Limpar seleção**. Nada vem marcado de fábrica; só voltam marcados os títulos que a última aprovação do dia já tinha APROVADO.
- Barra fixa com **Total Previsto | Total Autorizado (R$) | Total Retido (R$)**, recalculada a cada clique. Marcado = APROVADO; desmarcado = RETIDO.
- **Finalizar Aprovações** (com confirmação): grava no banco um *lote* com o status de cada título (APROVADO ou RETIDO), o aprovador (usuário, nome e CPF) e a data/hora. Em seguida avisa o Financeiro e o Master pela Central de Notificações e abre o **Relatório de Pagamentos Aprovados**. Quem não tem a permissão vê a lista só para consulta (se enxerga o FCX).
- **Aprovações já finalizadas hoje** (os 5 últimos lotes: número, hora, aprovador, autorizado, retido e situação do aviso), cada uma com o botão **Relatório** para reabrir o PDF/CSV.

**3 · Relatório de Pagamentos Aprovados.** Gerado na hora a partir do lote gravado: **PDF A4** (cabeçalho padrão dos relatórios do painel, com o dia e o número do lote; lista dos títulos aprovados com fornecedor, conta, forma de pagamento, vencimento e valor; resumo dos **retidos**; totais; e a **assinatura digital do aprovador**: nome, CPF mascarado, data/hora e o selo SHA-256 do conteúdo) e **CSV** (separador `;`, UTF-8 com BOM; uma linha por título aprovado ou retido, com aprovador, CPF mascarado e data/hora, e as linhas de total previsto, autorizado e retido). É assinatura eletrônica simples (identifica o usuário logado e sela o conteúdo); **não** é certificado ICP-Brasil.

**4 · Aviso pela Central de Notificações.** Novo 10º evento **"Pagamentos aprovados nas Saídas do Dia"** (`saidas_aprovadas`, imediato, canal E-mail/WhatsApp/Ambos): avisa o Financeiro (papel configurável na Central), todos os **Masters ativos** (automático, com o contato do cadastro do colaborador) e uma cópia opcional, com o valor total liberado e retido; o e-mail leva o **PDF anexado**. O painel dispara `/api/notificar` (`acao: saidas-aprovadas`) depois de gravar; se o navegador fechar ou a função estiver ocupada, **o cron de 5 minutos reenvia** o lote que ficou sem aviso entre 10 minutos e 6 horas depois. Como todas as regras, **nasce DESLIGADO**: ligue em Central de Notificações e cadastre o Financeiro. A aprovação **nunca falha por causa do aviso** (a tela diz se enviou e, se não, por quê: módulo desligado, regra desligada, sem destinatários, provedor sem configuração). Um Master sem e-mail/telefone no cadastro gera uma linha de ERRO no log (comportamento do motor da v14.00).

**5 · Revisão estrita de permissões.** O painel, o `fcx.html` e as funções foram auditados atrás de travas "só Master" que escondiam negócio de quem tinha a permissão marcada. O que mudou:
- **Flags do perfil mandam.** O acesso ao FCX, a montagem do Resumo do Recebível (que lê o fechamento da conciliação, `conc_fechamento`) e as coleções da Retaguarda e Lojas que só o Master lia (`ret_ocorrencias`, `cred_pendencias`, `alertas`, `seguros_vigencia`) passam a seguir **Ler / Modificar / Excluir** do perfil (`netlify/lib/permissoes.mjs`, `COLECOES_MATRIZ`). Menu, tela e servidor respondem igual.
- **Só o Master real** acessa as áreas técnicas: Banco de dados / Migrações, Backup na Nuvem, Gestão de Ambientes, Central de Notificações e Controle de Acessos (também continuam só do Master: Auditoria, Configurações, PDI, Ponto de Equilíbrio e salários). Nenhuma permissão da matriz as libera.
- **Duas permissões novas** na Gestão de Acessos (aparecem só com o recurso ligado):
  - `recebiveis_aprovar_saidas` · *Autorizar Pagamentos nas Saídas do Dia* (dentro de Visão / Dashboard; exige "Ler" lá): libera os checkboxes, o Selecionar Todos e o Finalizar Aprovações. O perfil **Loja nunca** autoriza pagamentos.
  - `liberacao_gerencial` · *Liberação Gerencial / Aprovação de Exclusões* (linha própria "Gerencial"): o Operacional passa a operar **todos os módulos de negócio habilitados** (Ler, Modificar e Excluir), aprova e executa as exclusões da equipe e as decisões de Liberação Remota (excluir adiantamento pago, zerar o FCX, viagens), e vê a base inteira. **Não abre** banco, backup, ambientes, notificações nem acessos. **Não inclui** *autorizar pagamentos* (marque à parte: separação de funções) **nem salários** (continuam só com "Pode ver salários"). Nunca vale para o perfil Loja e não existe sem a Gestão de Acessos v13.83.

**6 · Banco (migração aditiva `20261113120000_esquema_aprovacoes_saidas.sql`, só `IF NOT EXISTS`):** `painel_saidas_lotes` (um lote por "Finalizar": dia, aprovador com id/nome/CPF, totais, selo SHA-256, chave de idempotência, andamento do aviso) e `painel_saidas_decisoes` (uma linha por título: decisão, cópia do título no momento, aprovador e data/hora). **Nada é apagado**: nova aprovação do mesmo dia cria outro lote e a decisão mais recente de cada título vale. O CPF é gravado inteiro (auditoria) e **só a máscara sai** nas telas, no relatório e nos avisos. O servidor lê fornecedor, conta, forma e valor **do FCX gravado no banco** (o navegador só manda id, status e o valor que viu): se o valor mudou ou o título sumiu, responde `409 fcx_mudou` e a tela manda atualizar. A identidade do título é o conteúdo (data, conta, centro, fornecedor, valor, item, observação e forma), então a decisão sobrevive a uma nova importação do FCX. O teste de migrações agora confere 10 arquivos (5 aditivos). Sem banco do Netlify (artefato do claude.ai) a aprovação não grava: só os sites Netlify a oferecem.

**Rotas:** `GET ?dia=` ou `POST { acao: 'estado', dia }` (quem vê), `{ acao: 'lote', id }` (reabrir o relatório) e `{ acao: 'finalizar', dia, idem, itens: [{ id, status, valor }] }` (Master ou a permissão). `401` sem sessão · `403` sem permissão ou recurso desligado · `409` o FCX mudou · `422` dados inválidos (dia fora de 30 dias atrás a 7 à frente, mais de 1.500 títulos, aprovador sem CPF cadastrado…) · `503 sem_esquema` (rode as migrações). Duplo clique ou nova tentativa com a mesma chave devolve o mesmo lote.

**Versão no painel.** `gestao_v1402` na lista de recursos (selo v14.02 e "Liberar Versão em Produção").

**Testes (dados fictícios):** `test1402.js` **65** (navegador + Postgres: accordion no celular e no desktop, aprovação ponta a ponta, relatório PDF/CSV, aviso com provedores falsos, perfis Master/Diretor/Financeiro/Gerencial/Loja/Operacional, matriz de acessos, recurso desligado); `tests/teste-aprovacoes-saidas.mjs` **43** (servidor com banco: recusas, lote, idempotência, decisão mais recente, nova importação do FCX, gravação em fatias, aviso e cron de resgate); `tests/teste-permissoes-1402.mjs` **31** (sem banco: as duas permissões, elevação Gerencial, o que ela não leva, coleções liberadas pela matriz); `tests/teste-notificacoes.mjs` **134** e `tests/teste-migracoes.mjs` **43** atualizados para o 10º evento e a 10ª migração. Regressão executada nesta versão: `test1401` 22, `test1399c` 3 e `test1398` 41 (o teste passou a abrir o accordion das Entradas no celular antes de medir a rolagem) e `test1400`: 48 de 50 passaram; as 2 que falharam eram só a contagem de 9 eventos (a Central agora tem 10), já ajustada no teste, **sem nova execução**. **Não reexecutados na v14.02:** `test1397` e anteriores, Contábil, Adiantamentos, CNPJ, Backup na Nuvem, Backup modal e a bateria local (`test1399`, smoke…); rode a regressão completa na Homologação antes de "Liberar Versão em Produção". Os testes acharam e corrigiram um erro real: data inválida (ex.: mês 13) no "Finalizar" respondia 500 em vez de 422.

**Regra de Ouro:** região `ADQ_CFG` → `CS_INDICADORES` idêntica à v13.82; OFX/DFC da v13.74.2 intactos; `buildCashBook`/`buildAggregated`/`drawChart` do FCX idênticos à v13.77; `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` iguais aos da v14.01.

**Segurança:** a chave entre ambientes (`PAINEL_CHAVE_AMBIENTES`) deve ser trocada (rotacionada) por quem a divulgou; este pacote não contém segredos, senhas nem CPFs reais (os testes usam CPFs fictícios).

## v14.02.1 · Correção pontual: Indicadores & KPIs Operacionais (Gestão de Lojas) com o custo da folha

Só o **front-end** (`public/index.html`) e um teste novo. **Nenhuma mudança de backend, banco ou variável de ambiente**; `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` iguais aos da v14.02.

- **Causa do defeito:** a caixa "Incluir folha de pagamento (salário + encargos)" é um `<input>`. O despachante global de cliques ignora campos de formulário e entrega a mudança pelo evento `change` a `Lojas.mudanca()`, que não tratava `lj-v93-folha` (só `Lojas.acao()` tratava, e nunca era chamada). Agora o `change` guarda o estado e redesenha na hora os cards e a tabela. Esse conserto vale em qualquer ambiente.
- **Vínculo da folha:** a lotação do colaborador e a loja são comparadas pelo número oficial de 2 dígitos (`CodLoja.oficial`): `05` = `5` = `05 - CAMARAGIBE` = `05 · CAMARAGIBE` = `loja-005`. Soma-se o custo real da empresa (salário vigente + encargos patronais) dos colaboradores ativos lotados na filial; desligados e admissões futuras ficam fora. Lotação sem número de loja (ex.: "Matriz") não entra em nenhuma filial.
- **Colunas (recurso `gestao_v14021`):** LOJA | TIPO | M² | FATURAMENTO MÉDIO/MÊS | VENDA POR M² | **CTO (OCUPAÇÃO)** | **CUSTO DA FOLHA** (só com a caixa marcada) | **CUSTO OPERACIONAL/MÊS** (= CTO + folha; desmarcada, = CTO) | **CUSTO POR M²** (= custo operacional ÷ m²) | RESULTADO/MÊS | RESULTADO POR M² | MARGEM (recalculados sobre o custo operacional). Uma única definição (`colunasKpi93`) alimenta a tela, o Imprimir / PDF e o Excel; a barra "Ordenar por / Gerar Relatório / Exportar" lê a tela, então a ordem e o estado da caixa são os mesmos em todas as saídas. O Excel ganhou a aba "Parâmetros" (tipo, regional, folha incluída ou não). A linha REDE soma CTO, folha e custo operacional do mês e fica sempre no fim ao ordenar pelos cabeçalhos (atributo `data-tp-fixa`, novo na tabela universal).
- **Card do topo:** "Custo operacional por m²" mostra **"CTO + folha de pagamento"** com a caixa marcada. Com a folha incluída aparece também a linha "Folha incluída · mês (fonte): N colaboradores em M filiais · salários + encargos".
- **Permissões (decisão):** a folha segue a permissão própria "Pode ver salários" (`rh.ver_salarios`, LGPD) e só entra no custo de quem também vê a ocupação (Módulo 3 · Contratos). Com a permissão, o Master e qualquer perfil com a chave leem a folha consolidada; a revisão da v14.02 **não** zera nem bloqueia isso (o servidor entrega `salarios` e `funcionarios` a quem tem a chave). A **Liberação Gerencial** continua sem salários por desenho. Sem a chave, a caixa não aparece; com a chave e sem Contratos, a caixa fica desabilitada com explicação; com os dados do RH ainda carregando, a tela avisa em vez de somar zero.
- **Sem o recurso `gestao_v14021`** (Produção/Falco antes de "Liberar Versão"): layout de colunas da v14.02, mas a caixa já recalcula (o custo operacional/mês inclui a folha).
- **Testes (dados fictícios):** `tests/teste-kpis-folha-1402-1.mjs` **42** (Node, sem navegador: roda o código real de `public/index.html`; caixa desmarcada × marcada, CTO + Folha = Custo operacional/mês por loja e na REDE, formatos de lotação, ordem das colunas, cards, permissões, recurso desligado) e `test14021.js` **60** no navegador (clique real na caixa, tabela e cards, ordenação por cabeçalho, Excel, PDF, Gerar Relatório / Exportar, permissões; não faz parte do pacote). Regressão rápida: `test1399.js` **101** (tabela universal) e Regra de Ouro. **Não foram reexecutadas** as demais baterias (ver o status do projeto).
- **Uso:** `node tests/teste-kpis-folha-1402-1.mjs` (precisa só do Node; lê `public/index.html`).


## v14.03 · Balanced Scorecard (BSC) & Farol Estratégico (recurso `gestao_v1403`, permissão `bsc_visualizar`)

Só o **front-end** (`public/index.html`), a **matriz de permissões do servidor** (`netlify/lib/matriz-acessos.mjs`, regenerada do painel: entra a linha "BSC") e um teste novo. **Nenhuma mudança de banco, rota ou variável de ambiente**; `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` iguais aos da v14.02 (Regra de Ouro: bloco do Motor de Aluguel/Adquirentes/DFC, OFX→IEO e motor do FCX idênticos às bases anteriores).

- **Onde fica:** menu lateral, grupo **Financeiro & Caixa** › "Balanced Scorecard (BSC)" (e card **Farol BSC** na Tela Inicial › Indicadores / Cards, que abre a tela). Só aparece com o recurso `gestao_v1403` (na Homologação sempre; em Produção/Falco só depois de "Liberar Versão") e a permissão `bsc_visualizar`.
- **13 indicadores em 4 perspectivas**, cada um com Meta/Previsto, Realizado, Variância (%) e Farol:
  - **Financeira:** Liquidez & Cobertura de Caixa (FCX) · Margem de Contribuição e Ponto de Equilíbrio · Custo de Ocupação Eficiente (aluguel fixo × % sobre vendas) · Perda por Vazamento Financeiro (divergência de MDR/antecipação).
  - **Cliente & Vendas:** Atingimento de Meta (global e por segmento: Esposende Tradicional × ES Sports) · Ativação e Penetração Credsystem · Ticket Médio e Mix de Produtos.
  - **Processos Internos:** Placar Médio do IEO · Aderência à Conciliação de Caixas · Radar Renovatório (Zona Verde, > 12 meses).
  - **Aprendizado & Crescimento:** Nota Média das Competências do PDI · Prontidão para Promoção · Produtividade da Folha (vendas ÷ custo real da folha).
- **Regras do Farol:** Verde ≥ 85% da meta · Amarelo 70% a 84,9% · Vermelho < 70% (comparado com 1 casa decimal). IEO: Verde ≥ 85 · Amarelo 60 a 84,9 · Vermelho < 60. Custo e perda ("menor é melhor"): atingimento = meta ÷ realizado (realizado ≤ meta = 100%). **Liquidez (FCX):** Índice de Cobertura = (Saldo + Entradas) ÷ Saídas; Verde ≥ 1,15, Amarelo 1,00 a 1,14, Vermelho < 1,00 (déficit projetado). O índice é **truncado** em 2 casas (1,149 aparece "1,14" e é Amarelo; 0,999 aparece "0,99" e é Vermelho), então a tela nunca mostra uma cobertura maior que a real. Sem saídas previstas (e com base positiva) o índice é "∞" e o farol é Verde. O card mostra também o **Saldo Líquido Projetado** = Saldo + Entradas − Saídas.
- **Fonte dos dados (nada dos módulos existentes foi alterado):** Liquidez = FCX (`PrevistoFCX.doMes`: entradas e saídas previstas do mês) + saldo inicial do mês (informado no FCX › DFC ou do extrato OFX; sem saldo, vale R$ 0,00 e a tela avisa) · Margem/PE = Ponto de Equilíbrio, sobre os dados gravados · Ocupação = Motor de Aluguel · Vazamento = Auditoria de Adquirentes · Meta de vendas = meta comercial do FCX × participação de cada loja ÷ faturamento realizado (PE › Importar Realizado) · Credsystem = resultados importados + Cadastro de Metas · IEO = ranking da Retaguarda · Conciliação = confronto Credsystem × Websystem (divergência "tratada" = com observação ou já lançada como falta decidida) · Radar = Radar Renovatório de Contratos (posição de hoje, não depende do mês) · PDI = última avaliação de cada colaborador até o fim do mês (prontidão = objetivo "Promoção" com nota média ≥ nível-meta) · Folha = custo real da empresa (folha importada do mês ou, sem ela, estimada pelo cadastro).
- **Metas assumidas (ajustáveis em `BSC_MOTOR.P`):** vazamento ≤ 0,5% do volume bruto · conciliação 100% · radar 100% · prontidão 70% · nota do PDI = nível-meta do cargo (padrão 4) · IEO 100. A meta de ativação vem do Cadastro de Metas do Credsystem; a de vendas, do FCX.
- **"Sem dados no período":** indicador sem base lançada no mês aparece em cinza neutro, com o motivo, e **não afeta** o cálculo dos demais (nem o farol geral). **Ticket Médio e Mix de Produtos** ainda não tem fonte: o painel não recebe vendas por cupom nem mix do ERP, então o indicador fica "aguardando a carga" até esse dado existir (o motor já calcula quando a fonte entregar vendas, faturamento e meta de ticket).
- **Filtros:** Escopo (Rede consolidada, Regional/Supervisor ou Loja individual) · Segmento (Todas, Esposende ou ES Sports — só aparece se a empresa tem loja Sports; no Falco os rótulos são "Tradicional"/"Sports") · Mês de referência. **A liquidez do FCX é consolidada da Tesouraria**: o FCX não é segmentado por filial, regional ou segmento; nesses recortes (e para quem só tem parte das lojas) o indicador aparece como "Indicador consolidado" em vez de misturar o saldo da rede com a filial.
- **Laudo Estratégico BSC:** botão que monta o parecer executivo na tela: leitura geral (Saudável / Em atenção / Crítico), alerta de liquidez e cobertura de caixa (déficit projetado, folga abaixo de 15% ou liquidez confortável), pontos fortes (zona verde), gargalos críticos (zona vermelha) com a ação recomendada, pontos de atenção, indicadores sem leitura e encaminhamentos. **Imprimir / Exportar PDF A4** (cabeçalho da empresa, filtros aplicados, 4 perspectivas e laudo; pré-visualização com "Imprimir" e "Baixar PDF") · **CSV** (`;`, UTF-8 com BOM, 11 colunas) e **Excel** (abas Indicadores e Laudo). Cada emissão entra no log de auditoria.
- **Permissões (matriz da v14.02, 100%):** nova flag **`bsc_visualizar`** (Gestão de Acessos › linha "Balanced Scorecard (BSC)" › Ler; só leitura). O Master e a Liberação Gerencial a recebem automaticamente. **Cada indicador exige a permissão do módulo de origem** (FCX `fcx.ver`, PE `pe.ver` (também da Produtividade, que usa o faturamento do PE), Contratos `lojas.contratos.ver`, Adquirentes `retaguarda.adq.ver`, Credsystem `credsystem.ver`, IEO `retaguarda.ieo.ver`, Conciliação `retaguarda.ver`, PDI `pdi.ver`); sem ela, o indicador mostra "Sem acesso" (com a permissão citada) e a base **nem é lida**. **Consequência da matriz atual (decisão a revisar):** `pe.ver` (Ponto de Equilíbrio) e `pdi.*` não pertencem a nenhum módulo da matriz — são só do Master (nem a Liberação Gerencial os concede, e o banco só entrega `lojas_faturamento` e `pdi` a quem os tem). Logo, **5 dos 13 indicadores (Meta de Vendas, Margem/PE, Produtividade da Folha, Nota do PDI e Prontidão para Promoção) só são lidos pelo Master**; os demais perfis veem "Sem acesso" neles e os outros 8 normalmente. Para abri-los a perfis executivos será preciso criar módulos na matriz para o PE e o PDI numa versão própria.
- **Perfil Loja:** com a flag marcada, o escopo é travado na **própria filial** (nunca vira a rede, mesmo que a tela peça) e a **Liquidez do FCX e o consolidado financeiro da rede ficam "Sem acesso"** (o FCX nem é consultado). A Home do perfil Loja mostra o farol só da filial.
- **LGPD (Produtividade da Folha, só com `pe.ver`):** sem "Pode ver salários" o indicador mostra **só o Farol e o atingimento da meta**; meta e realizado aparecem "oculto" — o R$ de venda por R$ 1,00 de folha, multiplicado pelas vendas, revelaria o custo da folha, então ele também fica fora da tela, do laudo, do PDF, do CSV e do Excel. Sem a permissão e sem folha lançada, aparece "Sem acesso" (não "Sem dados"), para não revelar se há folha.
- **White-label (Falco):** a tela, o laudo, o PDF e os arquivos usam a marca e os rótulos de segmento do ambiente (o motor não escreve a marca por conta própria).
- **Testes (dados fictícios):** `tests/teste-bsc-1403.mjs` **69** (Node, sem navegador e sem banco: roda o código real do `BSC_MOTOR` de `public/index.html` e a matriz do servidor; limites exatos do Farol, Liquidez com truncamento, os 13 indicadores, "Sem dados" sem quebrar os demais, filtros, perfil Loja, permissão por indicador, mascaramento da folha, laudo, CSV/Excel, mini-card, flag `bsc_visualizar` e recurso desligado) e, no navegador (bancada local, fora do repositório), `test1403.js` **30** (tela, filtros, laudo, PDF, CSV/Excel, mini-card da Home) e `test1403b.js` **16** (perfil Loja, Operacional, mascaramento da folha e Falco).
- **Uso:** `node tests/teste-bsc-1403.mjs` (precisa só do Node; lê `public/index.html` e `netlify/lib`).

## v14.04 · DFC com Categorias personalizadas, grupo "Atividades não operacionais" e exportações (recurso `gestao_v1404`)

Front-end (`public/index.html`), **uma exceção de permissão no servidor** (`netlify/lib/permissoes.mjs`) e um teste novo. **Nenhuma mudança de banco, rota ou variável de ambiente.** `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` seguem **idênticos** (Regra de Ouro).

- **Onde:** FCX · Fluxo de Caixa › DFC › **Regras de classificação** › painel **"Categorias da DFC"** (e o botão **+ Nova categoria** no topo da aba e dentro do modal de criar/editar regra).
- **Cadastro (nova, editar, excluir):** Nome · **Sentido** (Entrada/Saída) · **Grupo no Demonstrativo** (Operacional, Investimento, Financiamento ou **Não Operacional**) · **Impacto no Caixa** (**Soma no fluxo líquido**, padrão, ou **Neutra / Transferência**: fica fora de entradas, saídas e da variação líquida, como as transferências entre contas próprias). Nome único (sem diferenciar maiúsculas e acentos), de 3 a 60 caracteres.
- **Base preservada:** as 21 categorias padrão seguem pré-carregadas, aparecem como "padrão" e **não podem ser editadas nem excluídas** (o motor depende delas: "Outras entradas/saídas operacionais" são o destino quando nenhuma regra casa). A categoria personalizada **não pode ser excluída enquanto estiver em uso**: o painel mostra um aviso amigável com a contagem (regras de classificação, lançamentos reclassificados manualmente nos Extratos OFX e contas do De-para FCX → DFC). O **Sentido** de uma categoria em uso fica travado; mudar o grupo ou o impacto recalcula a base mensal (`dfc/AAAA-MM`).
- **Persistência:** `config/dfc.categorias` (`[{ id, nome, sentido, grupo, impacto }]`), no mesmo documento das regras (`regras`) e do De-para (`mapaFCX`); a gravação mescla, não apaga o restante. Registros quebrados são ignorados sem erro.
- **Integração automática:** a categoria nova aparece (1) no seletor **Categoria DFC** da regra, **filtrado pelo Sentido escolhido** (Entrada/Saída/Ambos; muda na hora ao trocar o Sentido; a regra recusa categoria que não combina com o sentido); (2) na **reclassificação manual dos Extratos OFX** (agrupada por atividade, marcada com ★); (3) no **De-para FCX → DFC** (só as de Saída e de impacto "soma", ★); (4) no Realizado × Previsto e na DFC do mês.
- **DFC do mês:** um bloco por atividade, cada um com seu **subtotal isolado** ("Caixa Líquido das Atividades Operacionais", "… de Investimento", "… de Financiamento"), o bloco **Atividades Não Operacionais logo abaixo de Financiamento** (aparece quando há categoria cadastrada no grupo ou valores nele) e a **Variação Líquida de Caixa somando todos os blocos**; movimentações neutras e transferências aparecem à parte, fora do total.
- **Realizado × Previsto:** mesma estrutura (grupos dinâmicos, subtotal por atividade e **Variação Líquida de Caixa** no fim, líquido = entradas − saídas).
- **Exportações (PDF A4, Excel e CSV)** em **DFC do mês** e **Realizado × Previsto** (não existiam antes): botões na barra da aba; PDF na pré-visualização A4 padrão do painel; CSV com `;`, vírgula decimal e BOM UTF-8; Excel com colunas numéricas formatadas. Cada emissão fica na auditoria. Arquivos `DFC_<marca>_<AAAA-MM>` e `Realizado_x_Previsto_<marca>_<AAAA-MM>` (marca Falco no ambiente white-label).
- **Permissões (matriz estrita da v14.02):** criar/editar/excluir categorias exige **`fcx.dfc.regras`** ("Regras de classificação") ou Master; Ler (`fcx.dfc.ver`) vê a tabela e exporta, sem botões de edição. **Servidor:** `config/dfc` (e só ele) passou a aceitar gravação de quem tem `fcx.dfc.regras` — antes só o Master gravava a coleção `config`, então as regras de um Operacional não persistiam no Netlify; o resto de `config` (IEO, saldos, parâmetros) segue só do Master, **excluir** o documento segue só do Master e o perfil Loja nunca grava (`DOCS_MATRIZ` em `permissoes.mjs`).
- **Recurso desligado (Produção/Falco até "Liberar Versão"):** a DFC volta ao comportamento anterior (21 categorias, sem painel, sem exportações, sem subtotais novos).
- **Regra de Ouro, com transparência:** o motor e a tela da DFC ficam dentro das regiões que antes eram protegidas por hash. Esta versão altera **somente o código da DFC** (grupos/categorias/consolidação, regras, Extratos OFX, DFC do mês, Realizado × Previsto, De-para); o restante dessas regiões (OFX e contas bancárias, adquirentes, FCX, Credsystem) foi **conferido por hash e segue idêntico**.
- **Testes (dados fictícios):** `tests/teste-dfc-categorias-1404.mjs` **58** (Node, sem navegador e sem banco: roda o código real da DFC de `public/index.html` e as permissões do servidor: criação de "Saídas não operacionais", validações, regra associada, apuração isolada, neutra, exclusão bloqueada, recurso desligado, registros quebrados e `config/dfc` por perfil). Teste de navegador (local, dados fictícios): 48 verificações da tela. Os testes que precisam de Postgres (`teste-migracoes`, `teste-contabil*`, `teste-adiantamentos`…) seguem como antes.
- **Uso:** `node tests/teste-dfc-categorias-1404.mjs` (precisa só do Node; lê `public/index.html` e `netlify/lib`).

## v14.05 · Fornecedores e Clientes com chaves PIX e Categoria DFC padrão, importação em lote e cruzamento automático com os Extratos OFX e a DFC (recurso `gestao_v1405`)

Somente front-end (`public/index.html`) e um teste novo. **Nenhuma mudança de banco, rota, permissão no servidor ou variável de ambiente.** `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` seguem **idênticos** aos da v14.04 (Regra de Ouro).

- **Cadastro de parceiros (coleção `parceiros`, Módulo 13):** campo **Tipo** (Fornecedor, padrão, Cliente ou Ambos); seção **"Chaves PIX para Conciliação (OFX)"** com várias chaves por parceiro (CNPJ, CPF, Telefone/Celular, E-mail e Chave Aleatória/EVP; o tipo é detectado ao digitar) e o **CNPJ/CPF principal do cadastro vale como chave automaticamente**; campo opcional **"Categoria DFC Padrão"** com todas as categorias padrão e personalizadas da v14.04 (agrupadas por atividade, as personalizadas com ★).
- **Conflito de chaves:** a mesma chave PIX (depois de normalizada: só dígitos para CNPJ/CPF/telefone, minúsculas para e-mail e aleatória; telefone compara DDD+número com ou sem `+55`/`0`) não pode ficar em dois cadastros. O formulário avisa **ao vivo**, e **Salvar é bloqueado** com o aviso "Chave PIX já vinculada a outro cadastro" dizendo qual fornecedor já a usa. Cadastros antigos com conflito aparecem num aviso no topo da lista.
- **Lista "Fornecedores e Clientes":** nova coluna **"Chaves PIX · Categoria DFC"** e a busca também encontra por chave PIX.
- **Modelo e importação:** botões no topo **Baixar Modelo Planilha** (`.xlsx`, e `.csv` com `;` e BOM UTF-8; 20 colunas, linhas de exemplo e aba de instruções) e **Importar Planilha** (`.xlsx` ou `.csv` com `;` ou `,`). Cabeçalhos lidos sem diferenciar maiúsculas/acentos, com apelidos (Razão Social ou Nome, CNPJ/CPF, `Chaves_PIX` consolidada separada por `;` ou `,` etc.). O Excel que come zeros à esquerda do CNPJ/CPF é corrigido. Limites: 2.000 linhas e 8 MB.
- **Prévia antes de gravar (upsert):** modal com **novos**, **já existentes pelo CNPJ/CPF (completados, com chaves PIX mescladas)**, sem alteração, **CNPJ/CPF ou tipo inválido** (a linha não entra) e **chave PIX duplicada** (a chave fica de fora e a linha entra), com a lista das ocorrências e do que muda em cada linha. Quem já existe **só recebe o que estava vazio**: nada preenchido é apagado e célula vazia não apaga nada (opção explícita "Atualizar também os campos já preenchidos"). Gravação em lotes, **um único registro no log de auditoria** (`importou · parceiros`).
- **Cruzamento automático** (ao importar OFX e no botão **Cruzar Fornecedores / Reprocessar PIX** da aba Extratos OFX, que mostra uma prévia sem gravar: lidos, com fornecedor, vínculos novos, trocados/desfeitos, ambíguos e lançamentos que mudam de categoria; escopo "só o mês" ou "todos"): lê histórico/MEMO/NAME/PAYEE normalizados e procura, nesta ordem, **1) chave PIX cadastrada** (CNPJ e CPF com ou sem máscara, e-mail sem diferenciar maiúsculas, telefone com ou sem `+55`/`0`, chave aleatória), **2) CNPJ/CPF do cadastro** em TED/DOC/boleto/PIX e **3) Razão Social ou Nome Fantasia idênticos** (6 caracteres ou mais e sem ambiguidade; nome em mais de um cadastro não vincula). O vínculo grava no lançamento `par`, `via` (pix/documento/nome), `vch` (tipo da chave) e `pcat` (categoria padrão do cadastro naquele momento).
- **Extratos OFX:** coluna **"Fornecedor / Favorecido"** com selo de como casou (`Chave PIX · e-mail`, `Documento · CNPJ`, `Nome`), **filtro por fornecedor** (todos, com, sem ou um específico) e busca também pelo nome do fornecedor.
- **Prioridade da classificação na DFC:** **1º classificação manual**, **2º regra explícita** de "Regras de classificação da DFC", **3º Categoria DFC Padrão** do fornecedor vinculado, **4º** fornecedor vinculado sem categoria nem regra: **"Pagamento a fornecedores (operacional)"** nas Saídas ou **"Outras entradas operacionais (operacional)"** nas Entradas (o motor usa as categorias de sistema `pag_fornecedores` e `rec_outros`), 5º padrão de sempre. O texto de origem aparece abaixo do seletor ("categoria padrão do fornecedor", "padrão do fornecedor (automático)"). Trocar a categoria padrão do cadastro (ou excluir o parceiro) recalcula `dfc/AAAA-MM` dos meses afetados; categoria personalizada em uso por parceiro **não pode ser excluída** (o aviso conta os fornecedores/clientes).
- **Quem não lê o cadastro de parceiros** (sem `parceiros.ver`) classifica pela categoria gravada no lançamento (`pcat`), sem sumir com o vínculo.
- **Permissões (travas da v14.02/v14.04, sem mudar o servidor):** criar/editar/importar parceiros exige `parceiros.editar` (ou Master); gravar extratos (importar OFX e reprocessar) exige `fcx.dfc.importar`; ler o cadastro, `parceiros.ver`. Sem a permissão, os botões não aparecem e as funções recusam. Funciona igual no ambiente white-label Falco (nenhum nome de empresa no código novo).
- **Recurso `gestao_v1405` (marcador `v14.05`):** ativo na Homologação; na Produção/Falco só depois de **Liberar Versão em Produção**. Desligado, nada muda: sem campos novos, coluna, botões nem cruzamento, e a DFC ignora os vínculos (os dados gravados ficam preservados).
- **Regra de Ouro, com transparência:** o código novo ficou **fora** dos trechos protegidos por hash. `OFX.ler` e `ContasBancarias` **não foram alterados**: o cruzamento roda depois da leitura, em motor próprio (`PARC_PIX`/`PARC_IMP`, antes do marcador da IEO). As mudanças na DFC (coluna, filtro, prioridade) ficam na região da DFC, liberada desde a v14.04.
- **Teste (dados fictícios):** `tests/teste-fornecedores-pix-dfc-1405.mjs` com **78** verificações em Node (sem navegador e sem banco, roda o código real de `public/index.html`): normalização de CNPJ/CPF/telefone (com e sem `+55`)/e-mail, conflitos, importação da planilha (idempotência, mesclagem sem apagar, zeros à esquerda, linhas inválidas, duplicidade), ordem do cruzamento, OFX de ponta a ponta, prioridade manual > regra > categoria do fornecedor > automático, isolamento de "Saídas não operacionais", recurso desligado, categoria em uso e fallback `pcat`.
- **Uso:** `node tests/teste-fornecedores-pix-dfc-1405.mjs` (precisa só do Node; lê `public/index.html`).

## v14.06 · Resumo Executivo Oficial da DFC (padrão bancário / institucional) (recurso `gestao_v1406`)

Somente front-end (`public/index.html`) e um teste novo. **Nenhuma mudança de banco, rota, permissão no servidor ou variável de ambiente.** `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` seguem **idênticos** à v14.05 (conferidos por hash).

- **Botão "Resumo Executivo DFC (Padrão Banco / PDF)":** aparece no topo da aba **DFC** (ao lado de "Importar OFX", em qualquer sub-aba) e em **"DFC do mês"**, junto de PDF A4 / Excel / CSV. Exige a permissão `fcx.dfc.ver`; sem ela o botão some e a função recusa abrir.
- **Modal de pré-configuração (antes de gerar o A4):** (1) **Empresa emissora**, escolhida no cadastro de empresas do ambiente ativo (`config/empresas`), com razão social e CNPJ já preenchidos e editáveis, ou "Outra empresa (informar abaixo)"; no Falco o painel não injeta empresas padrão da Esposende, então razão e CNPJ vêm do cadastro do próprio ambiente ou são informados na hora (neutralidade white-label); (2) **Período:** mês de referência, trimestre (3 meses terminando no mês), acumulado do ano (janeiro até o mês) ou intervalo personalizado (até 36 meses); (3) **Notas explicativas / parecer da controladoria** (opcional, até 4.000 caracteres) para justificar sazonalidade, investimentos ou movimentações extraordinárias; (4) **Signatários:** nome e cargo da Diretoria / Gestão Financeira e do Contador Responsável, com registro no CRC. A última configuração usada é lembrada no navegador (por ambiente, só dados da empresa e signatários; as notas não são guardadas). Valida CNPJ (dígitos verificadores), razão social, nomes e período e lista o que falta sem fechar o modal.
- **Documento A4 retrato (CPC 03, método direto)**, com **Imprimir** e **Baixar PDF** (mesma pré-visualização dos outros documentos do painel): **cabeçalho** com logo da empresa ativa, razão social, CNPJ, período de competência, critério "Demonstração dos Fluxos de Caixa — Método Direto / CPC 03" e data/hora de emissão; **Quadro 1 · Síntese Executiva e Indicadores de Liquidez** (saldo inicial consolidado com detalhe por conta bancária cadastrada, geração líquida das atividades operacionais com margem de caixa, fluxo líquido de investimento, de financiamento, movimentações não operacionais isoladas conforme a v14.04, variação líquida, movimentações neutras e transferências entre contas próprias, saldo final conciliado × saldo final dos extratos OFX, e índice de cobertura do serviço da dívida); **Quadro 2 · Demonstrativo detalhado por grupo e categoria** (Realizado OFX × Previsto FCX, variação em R$ e %, subtotais por grupo); **Quadro 3 · Notas explicativas da controladoria** (só aparece quando preenchido; o texto é escapado, não aceita HTML); **rodapé** com linhas de assinatura da Diretoria / Gestão Financeira e do Contador (com CRC).
- **Reconciliação de saldos:** saldo inicial = saldo do último extrato do mês anterior ao primeiro mês do período, por conta (ou o saldo manual informado na DFC); saldo final conciliado = saldo inicial + variação líquida + movimentações neutras. O documento compara com o saldo final dos extratos e mostra **Conciliado**, **Divergente** (com a diferença em R$), **Parcial** (alguma conta sem extrato) ou **Sem saldo inicial**, no consolidado e em cada conta.
- **Índice de cobertura do serviço da dívida:** caixa operacional antes dos juros ÷ (amortizações + juros do período). Amortizações = categorias de financiamento com saída (inclui categorias personalizadas); juros = lançamentos de "Tarifas e juros bancários" cujo histórico indica juros, IOF, encargos ou mora (tarifas puras não entram). Faixas: **Confortável ≥ 1,20x**, **Atenção 1,00x a 1,20x**, **Insuficiente < 1,00x**; sem amortizações nem juros no período o indicador fica "n/d" (sem divisão por zero).
- **Sem tags internas:** o documento não mostra ★, contagens de lançamentos, origem da classificação, ids de categoria, nomes de parceiros nem textos de histórico do extrato.
- **Perfil sem "Pode ver salários" (`rh.ver_salarios`):** a linha da folha não aparece nem isolada nem somada de forma que dê para separá-la: a folha é fundida com as demais saídas operacionais numa linha única "Pessoal, administrativas e outras saídas operacionais (detalhe restrito)". Se a folha for a única saída operacional do período, não há como escondê-la sem falsear o total; nesse caso o modal avisa (`mascaraExposta`). As variações líquidas e os subtotais seguem corretos.
- **Auditoria:** cada emissão grava um evento "emitiu · documento" (período, empresa e CNPJ; indica quando a folha saiu agregada).
- **Recurso `gestao_v1406` (marcador `v14.06`):** ativo na Homologação; na Produção/Falco só depois de **Liberar Versão em Produção**. Desligado, nada muda: nenhum botão novo, e as exportações PDF A4 / Excel / CSV da v14.04 seguem iguais.
- **Regra de Ouro, com transparência:** o código novo ficou **fora** dos trechos protegidos por hash (motor `DFC_RESUMO` antes do marcador do IEO; interface em `Object.assign(FluxoDFC…)` antes do Módulo 6). `OFX.ler` e `ContasBancarias` **não foram alterados**.
- **Teste (dados fictícios):** `tests/teste-dfc-resumo-bancario-1406.mjs` com **72** verificações em Node (sem navegador e sem banco, roda o código real de `public/index.html`): períodos e formatação, indicadores, reconciliação (conciliado, divergente, parcial, sem saldo inicial, saldo manual, neutras, mês vazio), cobertura da dívida (juros × tarifas, categoria personalizada, faixas, n/d), Quadro 2 (previsto, variação, subtotais, acumulado trimestral), máscara da folha em cinco cenários, validação e montagem do documento (cabeçalho, ordem dos quadros, notas escapadas, assinaturas, ausência de tags internas, HTML equilibrado, neutralidade white-label).
- **Uso:** `node tests/teste-dfc-resumo-bancario-1406.mjs` (precisa só do Node; lê `public/index.html`).

## v14.07 · Empresas (Matriz) × Contas bancárias da DFC × Resumo Executivo Oficial (recurso `gestao_v1407`)

Somente front-end (`public/index.html`) e um teste novo. **Nenhuma mudança de banco, rota, permissão no servidor ou variável de ambiente.** `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` seguem **idênticos** à v14.06 (conferidos por hash).

- **Gerenciar Empresas / Matriz:** novo atalho em **FCX › DFC › Contas bancárias** (e o mesmo formulário abre pelo editor de empresas do Conciliador de Meios de Pagamento). O cadastro tem **Nome, Razão social, CNPJ** (com a busca automática na Receita já existente, que também preenche a **Situação**), **Situação** (Ativa, Inativa, Suspensa, Inapta, Baixada, Nula), o checkbox **Empresa Matriz** (só pode haver uma: marcar outra desmarca a atual, com aviso) e a seção **Contas Bancárias Associadas (Padrão desta Empresa)**, com todas as contas da DFC (banco, agência/conta, descrição e titular), "Marcar todas" e "Limpar seleção". A Matriz aparece com o selo **[Matriz]** na lista de empresas (do gerenciador e do Conciliador). O CNPJ não pode repetir entre empresas.
- **Contas bancárias da DFC:** cada conta ganha, de forma opcional, **CNPJ / Empresa titular** (escolha uma empresa do cadastro, que preenche o CNPJ, ou "Outro CNPJ", validado pelos dígitos verificadores) e o checkbox **Conta padrão da Empresa Matriz**. A lista de contas mostra a coluna **Titular** e o selo "Padrão da Matriz". O vínculo "conta padrão" mora **somente no cadastro da empresa** (`contasPadrao`); a conta guarda apenas o titular (`titularEmpresaId`, `titularCnpj`), nunca uma cópia do padrão. Excluir uma conta a retira dos padrões das empresas.
- **Resumo Executivo DFC (Padrão Banco / Institucional):** o campo **Empresa emissora** vem do cadastro do ambiente, com a **[Matriz]** no topo, as demais empresas e "Outra empresa (informar abaixo)". Novo campo **Contas bancárias consideradas no resumo**: checkboxes com banco, agência/conta, descrição e vínculos (padrão da Matriz/da empresa, titular), "Marcar todas" e "Limpar seleção". **Em branco = contas padrão da empresa emissora**: o modal informa "Nenhuma conta marcada manualmente — serão consideradas automaticamente as X contas padrão vinculadas à [empresa]". Marcando 1 ou mais contas, vale **estritamente** a seleção. Sem marcação e sem contas padrão (ou com "Outra empresa"), aparece o alerta orientando marcar ao menos uma conta ou configurar o vínculo, e **o documento não é emitido**.
- **Apuração filtrada (CPC 03):** saldo inicial, entradas e saídas dos extratos, geração operacional, investimentos, financiamentos, não operacionais, cobertura do serviço da dívida e saldo final conciliado são recalculados **somente com as contas do escopo**. O **Quadro 1** lista linha a linha as contas incluídas (banco, agência/conta, saldo inicial, variação líquida, saldo final conciliado, saldo final do extrato e situação) com o total, e o subtítulo e a ficha de identificação trazem o escopo ("Contas consideradas: N contas bancárias (contas padrão da Matriz / contas selecionadas manualmente / todas as contas bancárias cadastradas)"). A emissão registra o escopo na auditoria.
- **Permissões (sem mudar o servidor):** editar empresas e vínculos exige `retaguarda.adq.taxas` (a mesma trava do editor de empresas do Conciliador); editar contas segue `fcx.dfc.contas`; emitir o Resumo segue `fcx.dfc.ver`; a folha continua agregada sem `rh.ver_salarios`. Sem a permissão de empresas, o gerenciador só consulta, o checkbox "Conta padrão da Matriz" fica travado e salvar a conta não mexe na Matriz.
- **White-label (Falco):** nenhuma empresa da Esposende é pré-cadastrada: sem cadastro no ambiente a lista de empresas fica vazia (só "Outra empresa"); a sugestão inicial do Conciliador segue valendo apenas fora do Falco. O motor `DFC_MATRIZ` não tem nome de empresa escrito.
- **Recurso `gestao_v1407` (marcador `v14.07`):** ativo na Homologação; na Produção/Falco só depois de **Liberar Versão em Produção**. Desligado, nada muda: sem atalho, coluna, campos nem seletor, e o Resumo volta a usar todas as contas com extrato, como na v14.06. O editor antigo de empresas do Conciliador passou a preservar `matriz`, `situacao` e `contasPadrao` já gravados mesmo com o recurso desligado.
- **Limites a saber:** (1) no servidor, o documento `config/empresas` continua só do Master; a trava `retaguarda.adq.taxas` é do cliente (o servidor recusa a gravação de quem não é Master). Liberar `config/empresas` para outros perfis exige mudança de servidor, não feita aqui; (2) o **previsto do FCX é da empresa toda**, não por conta: com escopo parcial, a variação do Quadro 2 também reflete a diferença de escopo, e o documento avisa; (3) com escopo parcial o saldo inicial manual consolidado da DFC é ignorado (com aviso), pois se refere a todas as contas; (4) conta do escopo sem extrato aparece na lista e deixa a conciliação "parcial"; (5) só uma Matriz por vez.
- **Regra de Ouro, com transparência:** o código novo ficou **fora** dos trechos protegidos por hash (motor `DFC_MATRIZ` antes do marcador do IEO, ajustes no `DFC_RESUMO`, interface em `Object.assign(FluxoDFC…)` antes do Módulo 6; no Conciliador, só o editor e a lista de empresas). `OFX.ler` e `ContasBancarias` **não foram alterados**.
- **Teste (dados fictícios):** `tests/teste-dfc-matriz-contas-1407.mjs` com **73** verificações em Node (sem navegador e sem banco, roda o código real de `public/index.html`): cadastro da Matriz (uma só, ordem, situação, CNPJ, white-label), contas padrão (marcar, desmarcar, remover conta), escopo manual × fallback em branco com os textos exatos e o alerta, titular divergente, **isolamento dos saldos** (cada conta, subconjuntos e todas) e o documento A4 (Quadro 1 só com as contas do escopo, subtítulo, HTML equilibrado, sem nome de empresa fixo). Foi validado também por mutação (sem o filtro de escopo, 16 verificações falham).
- **Uso:** `node tests/teste-dfc-matriz-contas-1407.mjs` (precisa só do Node; lê `public/index.html`).


## v14.08 · Empresa Matriz no Cadastro de Lojas × Resumo Executivo DFC sem empresas de adquirência (recurso `gestao_v1408`)

Somente front-end (`public/index.html`) e um teste novo. **Nenhuma mudança de banco, rota, permissão no servidor ou variável de ambiente.** `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` seguem **idênticos** à v14.07 (conferidos por hash).

- **Empresa Matriz na ficha da loja (Gestão de Lojas):** a ficha ganha o checkbox **"Esta unidade é a Empresa Matriz"**. Só pode haver **uma Matriz ativa por ambiente**: marcar outra unidade desmarca a atual (com aviso, e as contas padrão da anterior são limpas). A loja marcada aparece com o selo **[Matriz]** na listagem. Loja inativa não pode ser a Matriz, e a Matriz precisa de **Razão Social** e **CNPJ válido** (a ficha já os tem; a Razão Social pode vir da consulta à Receita).
- **Contas Bancárias Padrão da Matriz:** marcada a Matriz, a própria ficha mostra a seção com **todas as contas cadastradas na DFC** (banco, agência/conta e descrição), com "Marcar todas" e "Limpar seleção". O vínculo fica **na própria loja** (`matriz: true` e `contasPadraoMatriz: [contaId…]`). Desmarcar a Matriz limpa as contas padrão. Excluir uma conta a retira do vínculo. Na aba **Contas** da DFC, o atalho passou a ser "Empresa Matriz (Cadastro de Lojas)" e o checkbox "Conta padrão da Empresa Matriz" grava na loja Matriz.
- **Retrocompatibilidade com a v14.07 (sem perda):** se já existe uma Matriz salva no cadastro de empresas da v14.07, ela continua valendo **virtualmente** (origem "herdada") até alguma loja ser marcada. A loja de **mesmo CNPJ** já aparece como [Matriz] e a ficha dela abre marcada, com as contas padrão da v14.07 já marcadas e um aviso para **salvar e consolidar** (a Razão Social também é aproveitada). O documento `config/empresas` **não é alterado** pela migração. Marcar "Conta padrão" numa conta com a Matriz ainda na v14.07 migra o vínculo para a loja de mesmo CNPJ. Desmarcar de propósito a loja da Matriz herdada **cancela** a Matriz da v14.07; editar outra loja não cancela.
- **Resumo Executivo DFC (Padrão Banco / Institucional) sem empresas de adquirência:** o seletor de empresas (Resilienza, Mar Aberto, Esposende Card, "Outra empresa") **foi removido** do modal. A **Empresa emissora** vem **exclusivamente da Matriz do Cadastro de Lojas**, num cartão de identificação (Razão Social, CNPJ oficial, unidade) com o atalho **"Editar Matriz no Cadastro de Lojas"**, que abre a ficha por cima do modal e atualiza o cartão ao salvar. Sem Matriz definida, o modal mostra um alerta com o atalho para defini-la e **bloqueia a emissão** (não existe emitente livre).
- **Contas abrem em branco, com as padrão aplicadas:** o seletor de contas abre **desmarcado**; havendo contas padrão vinculadas à Matriz no Cadastro de Lojas, elas já valem automaticamente (destacadas com o selo "Padrão da Matriz" e explicadas na mensagem do escopo). Marcando contas à mão, vale **estritamente** a seleção. Matriz sem contas padrão e sem marcação: o modal alerta e a emissão fica bloqueada.
- **Descrições das contas no A4 (parâmetro novo):** "**Exibir descrições internas das contas no documento A4**", **desmarcado por padrão**. Desmarcado, o Quadro 1 mostra só **código e nome do banco** ("033 · Santander") e **agência / conta** ("Ag 3418 · CC 13003698-0"), sem descrições como "ESPOSENDE - CONTAS A PAGAR"; isso vale para o documento inteiro (subtítulo, ficha, notas e avisos de conciliação parcial). Marcado, a descrição aparece logo abaixo do nome do banco, como na v14.07. Na **tela do modal** as descrições continuam visíveis para a conferência interna.
- **Permissões (sem mudar o servidor):** editar a Matriz e o vínculo segue a permissão de editar o Cadastro de Lojas (`lojas.editar`); emitir o Resumo exige `fcx.dfc.ver`; a folha continua agregada/mascarada sem `rh.ver_salarios`. Quem não vê as contas da DFC (`fcx.dfc.ver`) vê só a contagem na ficha e, ao salvar, o vínculo existente **não se perde**.
- **White-label (Falco):** sem lojas marcadas nem empresas gravadas não há Matriz nem empresa pré-cadastrada: o modal mostra o alerta e nenhuma menção à Esposende. O motor `DFC_MATRIZ` não tem nome de empresa escrito.
- **Recurso `gestao_v1408` (marcador `v14.08`):** ativo na Homologação; na Produção/Falco só depois de **Liberar Versão em Produção**. Desligado, tudo volta à v14.07 (seletor de empresas no Resumo, sem checkbox nem selo nas lojas).
- **Limites a saber:** (1) a Matriz agora é editável por quem tem `lojas.editar`; a limitação da v14.07 (`config/empresas` só do Master no servidor) deixa de valer para a Matriz, e **não houve mudança de servidor**; (2) não há emitente em texto livre: sem Matriz no Cadastro de Lojas (ou Matriz herdada da v14.07 já salva), a emissão fica bloqueada com aviso claro; (3) empresas de exemplo da v14.07 **nunca gravadas** não contam como Matriz; (4) com a v14.08 ativa, o editor de empresas do Conciliador esconde "Matriz" e "contas padrão" e **preserva** os dados da v14.07 ao salvar; (5) o **previsto do FCX é da empresa toda**: com escopo parcial, a variação do Quadro 2 reflete também a diferença de escopo (o documento avisa); (6) só uma Matriz por vez e só unidade ativa; (7) o legado da v14.07 só é consolidado na loja ao **salvar a ficha** (ou ao gravar o vínculo pela aba Contas com loja de mesmo CNPJ).
- **Regra de Ouro, com transparência:** o código novo ficou **fora** dos trechos protegidos por hash (motor `DFC_MATRIZ` antes do marcador do IEO, ajustes no `DFC_RESUMO`, interface em `Object.assign(FluxoDFC…)` antes do Módulo 6; em Lojas, só a ficha e a lista). `OFX.ler` e `ContasBancarias` **não foram alterados**.
- **Teste (dados fictícios):** `tests/teste-dfc-matriz-lojas-1408.mjs` com **60** verificações em Node (sem navegador e sem banco, roda o código real de `public/index.html`): Matriz na loja (uma só, ordem, inativa, razão social, CNPJ), contas padrão (marcar, desmarcar, conta excluída), retrocompatibilidade da v14.07, cartão do emissor, escopo (em branco × manual) com os textos exatos, ocultação/exibição das descrições no Quadro 1 e nos avisos, white-label e v14.07 intacta. Validado também por mutação (8 mutantes mortos).
- **Uso:** `node tests/teste-dfc-matriz-lojas-1408.mjs` (precisa só do Node; lê `public/index.html`).


## v14.09 · Extratos OFX (saídas) × Contas a Pagar do FCX × Conta Contábil × De-para FCX → DFC (recurso `gestao_v1409`)

Somente front-end (`public/index.html`) e dois testes novos (o cruzamento com o Contas a Pagar e, no complemento, as categorias padrão editáveis). **Nenhuma mudança de banco, rota, permissão no servidor ou variável de ambiente.** `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` seguem **idênticos** à v14.08 (conferidos por hash).

- **Cruzamento das saídas do OFX com o Contas a Pagar (FCX → Saídas):** cada saída do extrato é comparada com os títulos do Contas a Pagar do FCX. O **favorecido** do extrato é normalizado (sem acentos e caracteres especiais; sem datas, CNPJ/CPF e sequências longas de dígitos; sem os prefixos PIX ENVIADO, PIX TRANSF, TED ENVIADA, DOC, PAGTO, PAGAMENTO, BOLETO e DB AUTOM). O vínculo exige **valor idêntico (até R$ 0,05 de diferença)**, **razão social do fornecedor igual ou prefixo normalizado de 12 caracteres ou mais** (nomes truncados pelo banco: o nome do extrato precisa ser o início do nome do título) e **data do extrato em até ±5 dias úteis** do vencimento do título (segunda a sexta, **sem calendário de feriados**). Valor e fornecedor são comparados também com o valor líquido do título, quando houver.
- **Desempate:** primeiro o título **Pago/Efetivo**; depois o **Previsto** de vencimento mais próximo da data do extrato. Se dois fornecedores **diferentes** casam só por prefixo, a saída é marcada como **ambígua e não é vinculada**. **Um título casa uma única saída** (também entre importações e meses diferentes): o par é gravado na própria saída (`cp`: id do título, conta contábil, fornecedor, status e se foi nome exato ou prefixo).
- **Conta Contábil → De-para FCX → DFC → Categoria DFC:** a categoria da saída vem da conta contábil do título pelo **De-para FCX → DFC** (override em `config/dfc.mapaFCX` e, na falta dele, o prefixo do código da conta). A categoria é resolvida **na hora de exibir**: mudar o De-para muda a categoria dos lançamentos já vinculados, e **salvar o De-para recalcula a base da DFC** (com o recurso ligado). Categoria personalizada que não existe mais cai no padrão do código.
- **Hierarquia (nunca sobrescreve o manual):** 1) classificação **manual** do usuário; 2) **regra** explícita; 3) **Contas a Pagar** (conta contábil → De-para); 4) categoria padrão do **cadastro de fornecedores** (v14.05); 5) padrão (Pagamento a fornecedores / Outras entradas). Lançamentos manuais **não são tocados** pelo cruzamento. Quando a regra ou a classificação manual prevalece, o vínculo com o título continua gravado e a tabela avisa "vinculado ao Contas a Pagar · Conta … (a regra/classificação manual prevalece)".
- **Onde aparece (Extratos OFX):** na coluna **Categoria DFC**, selo "Contas a Pagar" e a linha **"Contas a Pagar · Conta [Código - Nome]"**, com o fornecedor do título e o status (Pago, Efetivo ou Previsto). A busca também acha pelo fornecedor e pela conta do título. A dica da barra informa quantas saídas foram classificadas pelo Contas a Pagar.
- **Importação e reprocessamento:** o cruzamento roda **na importação do OFX** (a confirmação informa quantas saídas já têm título identificado) e no botão, que passou a se chamar **"Cruzar Fornecedores, PIX e Contas a Pagar"**. A prévia (**nada é gravado antes de confirmar**) mostra os vínculos novos, trocados e desfeitos com fornecedores e com o Contas a Pagar, os ambíguos, quantos lançamentos ficam **classificados via Contas a Pagar / Conta Contábil**, quantos têm vínculo mas a regra/manual prevalece e quantos mudam de categoria. Reprocessar de novo não muda nada (idempotente). Escolha do escopo: só o mês aberto ou todos os meses importados.
- **FCX indisponível:** se o FCX ainda não carregou (o Contas a Pagar vem do motor do FCX, em iframe), o painel espera até 15 s; se continuar indisponível, o cruzamento com as saídas é **pulado**, os vínculos já gravados são **mantidos** e a prévia mostra o aviso.
- **Permissões (sem mudar o servidor):** o botão aparece para quem pode importar extratos (`fcx.dfc.importar`); a parte de fornecedores e clientes só roda para quem pode ler esse cadastro.
- **Recurso `gestao_v1409` (marcador `v14.09`):** ativo na Homologação; na Produção/Falco só depois de **Liberar Versão em Produção**. Desligado, tudo volta à v14.08: botão "Cruzar Fornecedores / Reprocessar PIX", sem linha do Contas a Pagar e a DFC ignora os vínculos `cp` já gravados (que ficam preservados).
- **Regra de Ouro, com transparência:** o código novo (motor `CP_OFX`, passo novo em `DFC.classificar`, interface em `Object.assign(FluxoDFC…)`) ficou **fora** dos trechos protegidos por hash (OFX/contas, adquirentes e FCX, Credsystem). `OFX.ler` e `ContasBancarias` **não foram alterados**.
- **Limites a saber:** (1) dias úteis = segunda a sexta, **sem feriados**; (2) o casamento por prefixo cobre só o truncamento do banco (o nome do extrato precisa ser o início do nome do título); nomes muito diferentes não casam; (3) o desempate usa apenas o status do título no FCX (Pago/Efetivo antes de Previsto), sem checar a baixa em outro lugar; (4) o cruzamento depende do FCX carregado no navegador; (5) os testes usam **dados fictícios**; arquivo OFX real de banco e os testes que dependem do Postgres **não foram executados** nesta versão.
- **Teste (dados fictícios):** `tests/teste-ofx-contas-pagar-dfc-1409.mjs` com **71** verificações em Node (sem navegador e sem banco, roda o código real de `public/index.html`): normalização do favorecido, nome exato × prefixo (nome truncado do PIX + valor exato), tolerância de R$ 0,05, janela de ±5 dias úteis, desempate Pago/Efetivo × Previsto, um título por saída, ambiguidade, Conta Contábil → De-para → DFC (override e padrão), hierarquia completa sem sobrescrever o manual, recurso desligado, prévia e reprocessamento (idempotência, FCX indisponível, permissões) e linhas da tabela.
- **Uso:** `node tests/teste-ofx-contas-pagar-dfc-1409.mjs` (precisa só do Node; lê `public/index.html`).

### Complemento da v14.09 · Categorias padrão da DFC com nome e grupo editáveis (mesmo recurso `gestao_v1409`)

- **Lápis nas 21 categorias padrão:** na tabela "Categorias da DFC" (FCX → DFC → Regras de classificação), as categorias marcadas como `padrão` ganham o ícone de **Editar**. O ícone de **Excluir** segue **bloqueado** (aparece desabilitado), para o motor não perder as referências base. As personalizadas continuam como antes.
- **Modal da categoria padrão:** o **Nome exibido** e o **Grupo no Demonstrativo** (Operacional, Investimento, Financiamento ou Não Operacional) são livres. O **ID interno** e o **Sentido** (Entrada/Saída) ficam **travados**. A **transferência entre contas próprias** só aceita mudar o nome: o grupo fica fixo em "Transferência" para ela continuar fora do fluxo líquido. Se a categoria já foi ajustada, o modal ganha **"Restaurar original"**; digitar de volta o nome e o grupo originais também remove o ajuste.
- **Onde fica gravado:** em `config/dfc.ajustesPadrao` (`{ [id]: { nome, grupo } }`, só o que difere do original), no mesmo documento das regras, do De-para e das categorias personalizadas, que quem tem "Regras de classificação" (`fcx.dfc.regras`) já grava. A constante `DFC_CATEGORIAS` **não é alterada**: o motor devolve a categoria já ajustada em `DFC.categorias()` / `DFC.cat()`. Regras, De-para FCX → DFC, classificações manuais e cadastro de fornecedores continuam apontando pelo **ID**, então nada se perde.
- **Reflexo imediato:** o nome e o grupo novos valem nos seletores de regras e de categoria dos Extratos OFX, na DFC do mês (o bloco muda de grupo), no Realizado × Previsto, nas exportações (PDF A4, Excel e CSV) e no **Resumo Executivo Oficial (A4)**. Mudar o **grupo** regrava a base mensal da DFC (`dfc/AAAA-MM`); só renomear não precisa. O log registra o nome e o grupo antigos e novos.
- **Selo e textos:** a linha ajustada mostra o selo **"ajustada"** (o nome e o grupo originais no `title`). Os textos que citavam "Pagamento a fornecedores" e "Outras entradas operacionais" como destino padrão (Regras e cadastro de Fornecedores e Clientes) passam a mostrar o nome ajustado.
- **Recurso desligado:** nomes e grupos voltam aos originais (os ajustes gravados ficam preservados e voltam a valer ao religar); padrão sem lápis nem lixeira, como na v14.08.
- **Limites a saber:** (1) mudar o **grupo** muda o que o demonstrativo e o Resumo Executivo mostram: uma categoria de **saída** movida para **Financiamento** entra no serviço da dívida (DSCR) do Resumo, e as de entrada/saída movidas para fora do Operacional saem da geração operacional; o modal avisa; (2) o nome ajustado não pode repetir o de outra categoria; (3) planilhas de importação de Fornecedores e Clientes passam a casar a categoria pelo **nome atual** (ou pelo ID); o nome antigo deixa de ser reconhecido; (4) nenhuma mudança de servidor: `config/dfc` já aceita a gravação por quem tem `fcx.dfc.regras`.
- **Teste (dados fictícios):** `tests/teste-dfc-categorias-padrao-1409.mjs` com **72** verificações em Node (roda o código real de `public/index.html`, sem navegador e sem banco): validação do ajuste (nome saneado, 3 a 60 caracteres, sem repetir, os 4 grupos), ID e sentido nunca mudam, transferência só renomeia, reflexo em `categorias()`, seletor por sentido, demonstrativo, consolidação e Resumo A4, referências pelo ID, exclusão da padrão bloqueada, registros quebrados ignorados, recurso desligado e religado, a tabela (21 lápis, lixeira desabilitada, selo, permissão), o modal (campos travados, validações, gravação, recálculo só quando o grupo muda, restaurar) e a constante `DFC_CATEGORIAS` idêntica à da v14.08 (md5).
- **Uso:** `node tests/teste-dfc-categorias-padrao-1409.mjs`.


## v14.10 · Economia silenciosa de consumo no Netlify: sincronização inteligente e imagens compactadas (recurso `gestao_v1410`)

Versão **só de front-end** (`public/index.html`), sem mudar nenhuma tela e sem nenhum botão novo. O objetivo é gastar menos invocações das Netlify Functions e deixar o Postgres do Netlify entrar em suspensão (*scale-to-zero*) quando ninguém está usando o painel. O backend **não mudou** (`mudancas.mjs`, `arquivos.mjs` e todo o `netlify/` são idênticos aos da v14.09). Com o recurso `gestao_v1410` ativo só na **Homologação**; em **Produção** e na **Falco** passa a valer depois de **"Liberar Versão em Produção"** (a página passa do ciclo antigo para o novo na hora, sem recarregar).

### 1 · Sincronização entre computadores (polling inteligente)

- **Aba em uso:** consulta a cada **30 s** (antes: 5 s). A primeira consulta continua saindo 5 s depois de abrir o painel.
- **Aba oculta ou minimizada** (`document.visibilityState === 'hidden'`): **nenhuma** consulta (antes: uma a cada 30 s).
- **Ociosidade de 10 minutos:** sem movimento do mouse, clique, rolagem, toque ou tecla por 10 minutos, **nenhuma** consulta, mesmo com a aba aberta na tela (madrugada, domingos e feriados). Os eventos são vigiados na página e também **dentro do iframe do FCX** (mesma origem), para não tratar como ocioso quem trabalha só no FCX.
- **Retomada imediata e silenciosa**, sem botão, aviso ou modal: ao **voltar para a aba** (`visibilitychange` para visível ou `focus`), ao **voltar a mexer** depois da ociosidade e ao **concluir qualquer gravação** do painel. Pedidos seguidos viram **uma** consulta: no máximo uma a cada 2 s na volta/interação e uma a cada 5 s em rajada de gravações (a primeira sai na hora). Com a aba oculta nem a gravação consulta (a volta à aba é quem sincroniza).
- **Falha de rede ou do servidor:** recuo progressivo **60 s → 120 s**; ao responder de novo volta aos 30 s. **Sessão encerrada (401):** a consulta para (sem insistir a cada ciclo) e tenta de novo na próxima volta, interação ou novo login.
- **Nada se perde na pausa:** o painel guarda o último número da fila de mudanças (`seq`) e, ao retomar, pergunta só o que mudou desde então. Como o servidor guarda o log de mudanças por **3 dias** (`faxina`), se a última consulta bem-sucedida tem **24 h ou mais** (fim de semana, feriadão), a volta **relê também todas as coleções vigiadas** (uma vez). Antes disso relê só o que mudou.
- **Outros temporizadores que mantinham o banco acordado seguem a mesma pausa:** a revalidação da sessão (a cada 60 s) e a publicação do Resumo do Recebível do relatório matinal (a cada 20 min). Ao voltar, a revalidação roda (já rodava ao voltar à aba) e o Resumo do Recebível é publicado se o que ficou adiado mudou ou passou de 20 min.
- **Recurso desligado:** vale exatamente o ciclo da v14.09 (5 s em uso, 30 s oculta, sem pausa por ociosidade, sem consulta por gravação).
- **Estimativa (por pessoa com o painel aberto, só as consultas de sincronização):** 8 h em uso passam de ~5.760 para ~960 consultas; aba oculta passa de ~120 por hora para 0; painel esquecido aberto à noite passa de ~720 por hora para 0 depois dos 10 primeiros minutos.

### 2 · Compactação transparente de imagens antes do envio

- **Quais:** `.jpg`, `.jpeg`, `.png` e `.webp`, no envio de anexos para o servidor (`Arquivos.enviar`: contratos, apólices, comprovantes, vouchers, PDF anexo) e nos termos assinados gravados em Base64 (`Arquivos.reduzirImagem`; a redução antiga de 2000 px/85 % passa a seguir a regra abaixo com o recurso ligado).
- **Regra:** o maior lado só é reduzido se passar de **1600 px** (proporcional, via `<canvas>`, respeitando a orientação EXIF) e a imagem é regravada em **JPEG com qualidade 0,82**; PNG transparente ganha fundo branco. A versão comprimida **só é usada quando fica menor** que o original; se não ficar (JPEG já otimizado), segue o original, o mesmo arquivo.
- **Intactos:** **PDF** (o mesmo arquivo, byte a byte, sem sequer abrir), GIF e qualquer outro tipo. Se o navegador não conseguir decodificar a imagem, segue o original, sem erro e sem aviso.
- **Limites preservados:** 5 MB por anexo e 15 MB por imagem de termo continuam conferidos **antes** da compactação, com as mesmas mensagens (uma imagem acima do limite continua recusada).
- **Nome e tipo:** a imagem compactada vira `.jpg` / `image/jpeg`; o nome, o tamanho e o tipo gravados no registro são os do arquivo final (o servidor confere partes e tamanho do que recebe).
- **Efeito no consumo:** o envio ocupa `1 + partes + 1` chamadas (partes de 1 MB). Uma foto de 2,7 MB passou de 5 chamadas para 3; fotos de celular de 3 a 5 MB costumam caber em uma parte só.
- **Sem passo novo:** acontece durante o envio atual, sem modal, aviso ou botão. A compactação leva cerca de 0,1 s por foto comum.

### O que esta versão NÃO resolve sozinha: a rotina de notificações a cada 5 minutos

A função agendada `notificacoes-agendadas.mjs` roda a cada **5 minutos, 24 horas por dia** (`schedule: '*/5 * * * *'`) e consulta o banco em cada rodada (alertas de falta de caixa, relatório das 07:30, IEO de segunda às 08:00, SLA às 08:30, confirmação do backup). Isso é uma ida ao Postgres a cada 5 minutos, a noite toda, e **por si só impede a suspensão automática do banco**, mesmo com todos os navegadores parados. A v14.10 **não mexe nela** porque os horários e a frequência (a falta de caixa é avisada a cada rodada) são decisão de negócio. Se a economia da madrugada for prioridade, as opções são: limitar o cron às horas de operação (por exemplo `*/5` só entre 10:00 e 01:00 UTC, mantendo a janela do backup das 02:59 UTC), ou espaçar para `*/15` fora do horário comercial. Fica para uma versão própria, com a sua decisão dos horários.

### Limites a saber

1. A pausa por ociosidade olha a interação na página e no iframe do FCX; uma janela de **outra origem** não é vista (o painel não abre nenhuma).
2. O relatório matinal das 07:30 usa o Resumo do Recebível mais recente: se ninguém usar o painel de madrugada, ele não é atualizado por uma aba esquecida aberta, e o relatório avisa que está defasado, como já fazia quando ninguém abria o painel.
3. Uma pessoa que fica parada a 9 min 50 s e volta a mexer continua sem pausa; o limite é contado desde a última interação.
4. Com a aba oculta, uma gravação que termina em segundo plano espera a volta à aba para sincronizar.
5. A compactação regrava a imagem em JPEG: texto pequeno em foto de documento continua legível a 1600 px, mas quem precisa do arquivo original em alta resolução deve anexá-lo como PDF.

### Teste (dados fictícios)

- `tests/teste-economia-netlify-1410.mjs`: **106** verificações em Node, em segundos, **sem navegador, sem banco e sem esperar de verdade** (relógio e temporizadores simulados rodam 24 h de ociosidade em milissegundos). Roda o código real de `public/index.html` (`SyncEco`, `NetlifyAdapter`, `ImgEco`, `Arquivos.enviar`/`reduzirImagem`) e confere: recurso desligado = ciclo da v14.09; 30 s em uso; pausa com a aba oculta; pausa aos 10 min (exata, sem timers pendentes); retomada imediata ao voltar à aba, mexer (os 8 eventos, inclusive no iframe) e gravar; coalescência de rajadas; recuo 60/120 s e volta a 30 s; 401; releitura geral só depois de 24 h; ativação no meio do uso; imagens (dimensões, qualidade, só-se-ficar-menor, PDF/GIF intactos, limites, menos chamadas); CSS, botões e ações idênticos aos da v14.09; servidor intacto; Regra de Ouro.
- **Uso:** `node tests/teste-economia-netlify-1410.mjs`.
- Verificado também fora do ZIP: 32 mutações do código do painel (todas detectadas pelo teste), 34 verificações no Chromium real (mouse, teclado, clique, rolagem, iframe e canvas de verdade, com o relógio simulado do Playwright) e 18 ponta a ponta com o servidor das funções e um Postgres local (Produção antes e depois de liberar o recurso, `/api/arquivos` com imagem compactada e PDF idêntico, dois computadores com um ocioso e outro com a aba oculta).

## v14.11 · Lote 1 de melhorias: pagamentos em acordeão, menu com rolagem, reajuste de contratos pelo Banco Central, Locatários/Locadores e importação de até 30.000 linhas (recurso `gestao_v1411`)

Ativa na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção" (o recurso vale na hora, sem recarregar). Com o recurso desligado, o painel é o da v14.10. A **Regra de Ouro** foi preservada: `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` não foram alterados, e nada muda no layout do celular (`<= 768 px`) da Tela Inicial.

### 1 · Tela Inicial: Pagamentos (Saídas) em acordeão (só acima de 768 px)

- Em notebook e iPad (largura acima de 768 px), a lista "Títulos a pagar hoje" das Saídas do Dia ganha um cabeçalho com o resumo (**quantidade de lançamentos e valor total**) e mostra por padrão só os **3 títulos mais próximos do vencimento**, com o botão **"Ver todos os X pagamentos ▾"** / **"Recolher ▴"**.
- Os títulos ocultos continuam no HTML (só levam o atributo `hidden`), então **Selecionar Todos**, os totais e **Finalizar Aprovações** valem para o lote inteiro, aberto ou recolhido. Abrir e fechar não refaz a tela (mantém a rolagem e as marcações).
- A ordem é a do vencimento (empate mantém a ordem do FCX). Atenção: nas Saídas do Dia o vencimento de cada título é a **data da saída no FCX**, então, num dia comum, todos têm a mesma data e aparecem os 3 primeiros na ordem do FCX; a ordenação por data só faz diferença quando há saídas de fim de semana ou feriado que caem no mesmo dia útil.
- **Celular e tablet pequeno (`<= 768 px`):** exatamente como antes (sem cabeçalho, sem botão, sem título oculto).

### 2 · Menu lateral com rolagem própria

- A lista de módulos rola sozinha (`overflow-y: auto`, barra fina e discreta, sem rolagem lateral) em telas de menor altura; a barra superior (logo e ambiente) e o bloco do usuário ficam sempre visíveis. A posição da rolagem é mantida quando a tela é redesenhada e o módulo ativo é trazido para a vista.
- Vale de 769 px para cima (acima de 900 px, o menu fixo à esquerda; de 769 a 900 px, a gaveta). Em `<= 768 px` nenhuma regra nova vale (o CSS computado do menu é idêntico com e sem a versão).

### 3 · Controles de Contratos (Módulo 3)

**Reajuste anual com o botão "Recalcular"** (contratos de locação e "outros" ativos, com valor e índice):

- **Índices e série oficial:** `IPCA` = série **433**, `IGP-M` = **189**, `INPC` = **188** da API pública e gratuita do Banco Central (SGS, `https://api.bcb.gov.br/dados/serie/bcdata.sgs.<série>/dados?formato=json&dataInicial=…&dataFinal=…`). A consulta é feita **pelo navegador**, uma requisição por série (guardada em memória por 6 horas, limite de 9 s), sem chave e sem passar pelo servidor do painel. `% Manual` e `IVAR` (sem série pública) pedem o percentual; `Fixo (sem índice)` não tem o botão.
- **Cálculo:** índice acumulado = produto dos fatores `(1 + i/100)` dos **12 meses que terminam no mês anterior ao da data-base** (data-base 01/03/2026 → mar/2025 a fev/2026), arredondado a 2 casas; novo valor = valor atual × (1 + acumulado/100), em centavos.
- **Prévia comparativa** antes de gravar: **Valor atual**, **Índice acumulado no período** e **Novo valor reajustado** (com a origem, a variação mês a mês e o histórico de reajustes do contrato). Se o acumulado for negativo, uma caixa permite não reduzir o aluguel (piso de 0%).
- **Fallback manual:** API fora do ar, tempo esgotado, mês ainda não divulgado (a janela exige os 12 meses) ou índice sem série: aparece o motivo e o campo **% manual**; nada é inventado.
- **Ao confirmar:** regrava `valor_atual` no contrato, acrescenta ao `historico_reajustes` {data-base, índice, percentual aplicado, acumulado, de, para, fonte (API do Banco Central ou percentual manual), janela, série, quem e quando}, leva a **data-base para +1 ano** e aciona o Motor de Aluguel, que atualiza a projeção/provisão de ocupação no FCX (o mesmo caminho de qualquer alteração de contrato). O mesmo ciclo não é reajustado duas vezes sem a confirmação "Reajustar mesmo assim".
- **Ação em lote** ("Recalcular reajustes", no topo da lista): tabela com os contratos de data-base vencida (há opção para incluir os de data-base futura), % manual por linha, soma "Aluguel mensal: de → para" e confirmação única. No lote, o índice acumulado negativo **não reduz** o aluguel (piso de 0%). Contratos que mudaram depois da prévia são pulados e avisados.
- Novo campo opcional **% manual de reajuste (a.a.)** no contrato e a opção **% Manual** na lista de índices.

**Aba "Locatários / Locadores"** (coleção `partes_contratuais`, permissões `lojas.contratos.ver/editar/excluir`, nunca para o perfil Loja): Razão Social ou Nome, Nome Fantasia, CPF/CNPJ (validados, sem repetição), Chaves PIX (as mesmas regras dos Fornecedores; uma chave não fica em dois cadastros), Loja/Contrato vinculado (vários) e Categoria DFC padrão das saídas (padrão: **Aluguel, condomínio e ocupação**) e das entradas.

**Cruzamento com os Extratos OFX e a DFC** (v14.05/v14.09): as partes entram no índice do cruzamento como cadastros virtuais (`pc-…`). A saída bancária cujo histórico contenha o **CPF/CNPJ**, a **chave PIX**, a **razão social ou o nome fantasia** (inclusive o nome **truncado pelo banco**, com pelo menos 12 caracteres, no fim do histórico) de uma parte é vinculada a ela e classificada na categoria dela ou, se não houver, em **Aluguel, condomínio e ocupação**; a entrada do locatário vai para a categoria de entrada do cadastro ou para "Outras entradas". Regras: classificação manual e regra explícita da DFC continuam valendo antes do cadastro; em chave ou nome igual num Fornecedor e numa parte, vale a **parte**. Para aplicar a partes cadastradas depois aos extratos já importados, use **"Cruzar Fornecedores, PIX e Contas a Pagar"** na DFC.

### 4 · Fornecedores e Clientes: importação de até 30.000 linhas

- **Limite:** de 2.000 para **30.000 linhas** (30 MB). Vale com a v14.11 ligada **e** o banco do Netlify; sem isso, segue o limite e o caminho antigos.
- **Navegador:** leitura e validação em fatias de ~25 ms (a tela continua respondendo), com `Map`/`Set` no planejamento, **barra de progresso** em cada etapa (lendo, validando, conferindo cadastros e chaves PIX) e prévia antes de gravar.
- **Servidor:** novo `POST /api/docs/massa` (`{ colecao: 'parceiros', docs: [{ id, dados }] }`): até **2.000 cadastros e 5 MB por requisição**, **uma única instrução SQL** (`INSERT … SELECT … FROM unnest(…) ON CONFLICT (caminho) DO UPDATE`, idempotente) e **uma** linha de mudança para os outros computadores, numa transação, com a mesma permissão de editar Fornecedores. Só aceita a coleção `parceiros`.
- **Gravação:** lotes de até 2.000 (e ~4,5 MB), com barra "Gravando cadastros: X de N · lote K de L"; falha transitória (rede, 5xx, 429) é repetida até 3 vezes; lote grande demais (413) é dividido ao meio; perda de acesso (401/403) para e informa quantos ficaram de fora; erro permanente de um lote não impede os demais e o relatório lista o que faltou. Reimportar o mesmo arquivo não duplica nada (retoma de onde parou).
- **Log de Auditoria:** **um único** registro com o resumo consolidado (linhas lidas, novos, atualizados, chaves PIX vinculadas, recusadas, chaves duplicadas, lotes).
- **Lista paginada (achado do teste de navegador):** a tela de Fornecedores e Clientes desenhava todas as linhas e ordenava a base várias vezes por tela; com 24.000 cadastros o navegador caiu. Com a v14.11 a lista mostra **200 por página** ("Mostrando 1–200 de 24.000 · página 1 de 120", Anterior/Próxima; a busca e os filtros valem para a base inteira) e a ordenação fica em cache por alteração da coleção.

### Mudanças no servidor (aditivas)

`netlify/functions/docs.mjs` (rota `/api/docs/massa`), `netlify/lib/documentos.mjs` (`gravarMassa`), `netlify/lib/regras.mjs` e `netlify/lib/permissoes.mjs` (coleção `partes_contratuais`). Nenhuma migração, variável de ambiente ou rota existente foi alterada.

### Limites a saber

1. A consulta ao Banco Central parte do navegador de cada pessoa: precisa de internet e a API pública precisa responder (senão, % manual). Fora do Netlify (dentro do claude.ai) a rede costuma bloquear o domínio e vale o % manual.
2. O Banco Central divulga o IPCA e o INPC em torno do dia 10 do mês seguinte e o IGP-M perto do fim do mês: para uma data-base logo no início do mês, o último mês da janela pode ainda não existir (o painel avisa e pede o percentual).
3. A importação de `.xlsx` com 30.000 linhas é lida de uma vez pela biblioteca de planilhas (alguns segundos com a tela parada nessa etapa); prefira `.csv` para arquivos muito grandes.
4. A lista paginada vale só com o recurso ligado; a primeira ordenação de 24.000 cadastros leva uma fração de segundo por alteração da coleção.
5. O cruzamento das partes com extratos já importados não é automático: rode "Cruzar Fornecedores, PIX e Contas a Pagar" depois de cadastrar ou alterar uma parte.

### Teste (dados fictícios)

- `tests/teste-lote1-1411.mjs`: **101** verificações em Node (sem banco): flag e Regra de Ouro; CSS do menu e do acordeão (só `@media`; bloco de celular intacto); acordeão (3 visíveis, ordem, abrir/recolher, celular igual ao legado); cálculo IPCA/IGP-M/INPC com a API simulada, fallback manual e regravação do "Recalcular" (individual e em lote); vínculo Locador/Locatário × OFX × DFC (documento, chave PIX, nome truncado, sem falso positivo); parser e planejamento de **25.000 linhas** em lotes (idêntico ao síncrono, reimportação idempotente, retomada, nova tentativa, divisão em 413, 403, um só log); lista paginada e ordenação em cache; regras e rota do servidor. **Uso:** `node tests/teste-lote1-1411.mjs`.
- `tests/teste-massa-db-1411.mjs`: **18** verificações do `/api/docs/massa` com o **Postgres local** (2.000 numa requisição, idempotência, permissões, 401/403/400/413, uma linha de mudança por lote). **Uso:** `bash tests/preparar-banco.sh`, `NETLIFY_DB_URL=… node tests/servidor-local.mjs 8890` e `node tests/teste-massa-db-1411.mjs`.
- Ajustados por causa desta versão: `tests/teste-economia-netlify-1410.mjs` (CSS e contagem de botões aceitam a v14.10 ou a v14.11) e `tests/teste-ofx-contas-pagar-dfc-1409.mjs` (o ambiente de teste passa a incluir o cadastro de partes).
- Verificado também fora do ZIP, no Chromium com o servidor local e o Postgres (68 verificações, a API do Banco Central simulada): acordeão a 1440, 1024 e 820 px e igual ao legado a 768 e 390 px; menu com rolagem em 1440×560, 1280×640, 1024×600 e 820×600; Recalcular IPCA, fallback com a API fora do ar e lote; cadastro de locador pela tela e cruzamento de um extrato; importação de 25.000 linhas (24.000 gravadas em 12 requisições, barra de progresso, um log, reimportação sem duplicar) e lista paginada.

## v14.12 · Lote 2 de melhorias: Solicitação de Férias com calendário, organograma como base de aprovação, viagens com aprovação delegada ao Financeiro, prestação por foto, devolução × OFX e ClickBus (recurso `gestao_v1412`)

Ativa na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção" (o recurso vale na hora, sem recarregar). Com o recurso desligado, o painel **e o servidor** são os da v14.11 (testado: o gestor de topo segue com 403 nos salários, só o Master encerra adiantamentos, nenhum botão novo aparece). A **Regra de Ouro** foi preservada: `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` não foram alterados e nenhuma linha foi acrescentada dentro das três regiões protegidas do `index.html` (OFX/contas, Adquirentes e Credsystem Módulo 6); o cruzamento OFX × devolução é um invólucro **fora** delas, que chama a importação original e só depois roda o cruzamento.

### 1 · Cadastro de Funcionários (RH)

**Botão "Solicitação de Férias"** no bloco "Férias e folgas" da ficha do colaborador (quem pode pedir: o próprio colaborador, o Master, os superiores dele no organograma, quem edita a equipe no seu escopo e o RH). O modal tem:

- **Dois seletores antes das datas:** "Vender 1/3 das férias (Abono Pecuniário, 10 dias, art. 143 da CLT)" e "Adiantar a 1ª parcela do 13º salário (Lei 4.749/1965)".
- **Calendário interativo** de dois meses (toque no primeiro e no último dia; navegação por mês; um chip por período). **Até 3 períodos**, somando no máximo 30 dias de gozo (20 com abono). **Regras da CLT conferidas na hora** pela mesma função de validação da v13.93: um dos períodos com **14 dias corridos ou mais** e os demais com **5 ou mais** (passam 15 + 15, 14 + 8 + 8 e 20 + 10).
- **Prévia estimada em tempo real (bruta):** valor do dia = salário ÷ 30; férias = valor do dia × dias de gozo; 1/3 constitucional; com abono, 10 dias vendidos + 1/3 do abono; com o 13º, **50% do salário**. Mostra uma linha por componente e o total, com a nota "Estimativa bruta, sem INSS, IRRF, descontos nem médias de horas extras/comissões: o valor final é calculado pela folha". Exemplo: salário R$ 3.000,00, 14 dias, abono e 13º = 1.400,00 + 466,67 + 1.000,00 + 333,33 + 1.500,00 = **R$ 4.700,00**.
- **Respeita a visibilidade do salário:** quem não vê o salário daquele colaborador (permissão "Pode ver salários", Master ou gestor de topo da árvore) **não recebe nenhum valor**, só o aviso de que a prévia está indisponível; as datas e as regras da CLT continuam sendo conferidas.
- O pedido não altera o cadastro: vai para a **Liberação Remota** com o resumo (períodos, abono, 13º) e só entra no cadastro depois de aprovado.

**Organograma como base da aprovação (objeto `Org12`):** Férias e Folgas de todos os colaboradores abaixo de um nó de topo seguem para o gestor daquele ramo **mesmo com o campo "Gestor direto" vazio**. O pedido grava `rota` = `{ cadeia, imediato, topo }` (só ids) e `gestorId` (o Gestor direto, se houver; senão o superior imediato). Decide quem está na cadeia (superior imediato e todos acima, até o topo do ramo) ou o Master; **ninguém decide o próprio pedido**; sem superior no organograma, volta para o Master. O cartão da Liberação mostra para quem o pedido foi roteado.

**Salários pela árvore (cliente e servidor):** o gestor de topo (quem tem subordinados: "Gestor direto", responsável de departamento, sub-departamentos e lotados) passa a ver o salário **só da própria árvore**. No servidor, `GET /api/docs?caminho=salarios/<id>` devolve 200 se o colaborador está na árvore do usuário e **403 para outros setores**; a listagem da coleção `salarios` vem filtrada e o aviso de mudanças (`/api/mudancas`) chega ao gestor. **Master e quem tem a permissão global `rh.ver_salarios` continuam vendo todos** (a regra nova só acrescenta). Ler pela árvore não dá direito de gravar nem excluir salário. Vale só para o perfil Operacional (Loja nunca) e só com o recurso ligado; o servidor guarda a árvore em memória por 20 s.

### 2 · Viagens e Adiantamentos

**Permissão delegável `viagens.aprovar`** (Gestão de Acessos › Viagens, opção extra que só existe com o recurso; entrou na matriz `netlify/lib/matriz-acessos.mjs`, a que o `netlify/lib/permissoes.mjs` lê, e na tabela do painel). Para usuários **do setor Financeiro** (departamento com "FINANC" no nome ou abaixo de um, como lotado ou responsável) **com a permissão marcada**: aprovam solicitações de viagem e encerram prestações de contas pela Liberação Remota e pela tela de Adiantamentos. **Autoaprovação bloqueada**: o aprovador não pode ser viajante (inclusive em viagem em grupo) nem quem abriu o pedido; perfil Loja nunca aprova. **No servidor** a regra é imposta em `POST /api/contabil/adiantamentos/encerrar` (403 com mensagem própria para "sem permissão", "fora do Financeiro" e "autoaprovação"). A exclusão de adiantamento já pago continua só do Master.

**Notificações padronizadas** (9 eventos: solicitada, aprovada, recusada, paga, prestação enviada, aguardando OFX, crédito localizado, encerrada, encerrada sem OFX):

- **WhatsApp, resumo curto:** status, viajante, destino, período, valor, link direto do painel e a frase "O documento oficial segue por e-mail".
- **E-mail, versão completa:** assunto, corpo em HTML e texto com todos os fatos, pronto para **anexar o PDF-resumo oficial** (`comPdf`) ou apenas referenciá-lo (Viagens › Imprimir Resumo).
- O gerador do servidor (`netlify/lib/notif-viagem-1412.mjs`) e o do painel (botão **"Resumo para WhatsApp e e-mail"** no cartão da viagem, com "Copiar texto", "Abrir no WhatsApp" e "Abrir no e-mail") geram **exatamente o mesmo texto** (testado).

**Prestação de contas mobile-first com câmera:** o campo de comprovante usa `accept="image/*,application/pdf" capture="environment"` (abre a câmera traseira no celular) e há o botão "Escolher da galeria ou arquivo". A foto é reduzida antes de anexar e o **SHA-256 do arquivo** é calculado no navegador. A **IA lê** Data, CNPJ e Estabelecimento, Valor Total, Categoria e Nº do cupom/nota, preenche o formulário **para conferência** (mostra a confiança e valida os dígitos do CNPJ) e nada é gravado sem o usuário revisar. Conferências antes de gravar a despesa: **período da viagem**, **política** (por exemplo bebida alcoólica) e **teto diário** (alertas que pedem confirmação, a glosa segue com o Financeiro); **duplicidade** (bloqueia): mesmo arquivo (hash), mesmo cupom do mesmo emitente (CNPJ) ou a combinação CNPJ + data + valor, na própria prestação ou em outra viagem. Para o Financeiro há a opção "lançar mesmo assim" (a despesa fica marcada para a análise).

**Devolução de saldo × extrato OFX:**

- **Comprovante da devolução** lido por IA e validado: valor igual ao saldo (±R$ 0,05), data não futura e não anterior ao pagamento do adiantamento; devolução incompleta ou maior que o saldo é recusada.
- **Novo status "Aguardando Confirmação Bancária (OFX)":** o viajante conclui a parte dele e o adiantamento **não encerra**.
- **Cruzamento ao importar o OFX** (Entradas × devoluções pendentes): valor ±R$ 0,05 **e** data na janela de −1 a +5 dias do comprovante **ou** nome do viajante no histórico; um crédito para uma viagem, crédito já vinculado não é reaproveitado, chave = conta + id do lançamento. O crédito aparece no cartão da viagem como **"Crédito localizado no banco"**.
- **Só o Master ou o aprovador do Financeiro clica "Encerrar Adiantamento"** (antes, "Encerrar Prestação de Contas"). **Encerrar antes de o crédito aparecer no OFX exige justificativa** (mínimo de 10 caracteres, máximo de 500; o servidor responde 422 sem ela) e **grava o evento `encerramento_viagem_sem_ofx` no Log de Auditoria** (ramo `auditoria/<uid>/dias/<dia>`, na **mesma transação** do encerramento), além de `acerto.semOfx` e do estado final da devolução (`encerrada_sem_ofx`, ou `confirmada_ofx` quando o crédito já tinha sido localizado). A regra vale também para o Master.

**ClickBus:** com transporte Ônibus (viagem aprovada ou aguardando prestação), o cartão ganha **"Comprar Passagem no ClickBus"**, que abre `https://www.clickbus.com.br/onibus/<origem-uf>/<destino-uf>?departureDate=AAAA-MM-DD` (por exemplo `recife-pe/caruaru-pe`). Sem cidade e UF de origem e destino, o painel avisa em vez de abrir.

### Mudanças no servidor (aditivas, todas atrás do recurso `gestao_v1412`)

Arquivos novos: `netlify/lib/arvore-rh.mjs` (árvore do organograma, salários liberados, aprovador delegado), `netlify/lib/viagem-1412.mjs` (regra do encerramento sem OFX e gravação do evento de auditoria) e `netlify/lib/notif-viagem-1412.mjs` (e-mail e WhatsApp das viagens). Alterados: `netlify/lib/documentos.mjs` e `netlify/functions/mudancas.mjs` (salário pela árvore), `netlify/functions/contabil.mjs` (rota `encerrar`: aprovador delegado, status `aguardando_ofx`, justificativa e auditoria) e `netlify/lib/matriz-acessos.mjs` (opção `viagens.aprovar`). Nenhuma migração, variável de ambiente ou rota nova.

### Limites a saber

1. **A leitura por IA só existe dentro do claude.ai** (capacidade `sample`). No site do Netlify este pacote não tem chamada de IA no servidor: o comprovante é anexado, o hash é calculado e as conferências (duplicidade, período, política, teto) funcionam sobre o que for digitado, mas os campos **não são preenchidos sozinhos**; o painel avisa "Leitura por IA indisponível neste acesso". Levar a leitura para o Netlify exigiria uma função de servidor com chave de API de IA (decisão e custo do negócio).
2. A aprovação **delegada** é imposta no servidor só no **encerramento** do adiantamento. A aprovação da solicitação e da prestação pela Liberação Remota segue a regra do painel (a gravação de documentos genéricos continua checada no cliente, como já era para o Master e os gestores).
3. A **detecção de duplicidade** olha as viagens que o usuário consegue ler.
4. O vínculo do crédito do OFX com a viagem (`devolucao12.ofx`) é gravado pelo painel de quem importa o extrato (Financeiro); o servidor confia nessa marca ao decidir se exige justificativa. O que o servidor garante é o 422 e a auditoria quando a marca não existe.
5. O padrão de endereço do ClickBus (`/onibus/<origem-uf>/<destino-uf>`) foi conferido no portal; **o parâmetro de data `departureDate` não pôde ser confirmado**: se o portal não o aceitar, ele apenas ignora a data.
6. O gerador de notificações das viagens **não está ligado aos disparos automáticos** da Central de Notificações: nesta versão ele entrega o texto pelo botão do cartão da viagem e a função do servidor, pronta para ser chamada.
7. Na devolução com mais de um viajante (repasse individual) há **um comprovante para a soma dos saldos positivos**.
8. A cadeia regional/loja do organograma serve ao **roteamento de Férias e Folgas**; a visibilidade de salários usa só a árvore de subordinação (Gestor direto, responsável e departamentos).
9. O recorte de salários por árvore é **garantido pelo servidor do Netlify** (200 na árvore, 403 fora). Fora do Netlify (painel dentro do claude.ai, sem servidor próprio) o cliente só **esconde** o que não é da árvore: quem filtra a leitura da coleção `salarios` é a regra de acesso da plataforma, que não foi alterada.

### Teste (dados fictícios)

- `tests/teste-lote2-1412.mjs`: **100** verificações em Node, sem navegador e sem banco, sobre o código real do painel e do servidor: recurso e Regra de Ouro; estimativa de férias + 1/3 + abono + 13º, calendário e regras da CLT; prévia só para quem vê o salário; roteamento pelo organograma (colegas e outros ramos não decidem; sem autoaprovação); salário por árvore; permissões delegadas do painel × servidor; resumo de WhatsApp e e-mail (painel = servidor, PDF anexado ou referenciado) e ClickBus; leitura de recibo por IA, duplicidade (hash, cupom, CNPJ + data + valor) e política/período/teto; devolução × OFX (±R$ 0,05, janela de datas, nome, um crédito por viagem) e encerramento sem OFX com justificativa e o evento no Log de Auditoria. **Uso:** `node tests/teste-lote2-1412.mjs`.
- `tests/teste-lote2-1412-servidor.mjs`: **24** verificações com o **Postgres local** e HTTP real: salário 200 na árvore e 403 fora dela (rota, listagem, aviso de mudanças, gravação negada, Master e `rh.ver_salarios` intactos), aprovador delegado no `encerrar` (permissão, setor, autoaprovação, recurso desligado, 409) e justificativa 422 + evento `encerramento_viagem_sem_ofx`. **Uso:** `bash tests/preparar-banco.sh`, `NETLIFY_DB_URL=… node tests/servidor-local.mjs 8890` e `node tests/teste-lote2-1412-servidor.mjs`.
- Bateria antiga de navegador (21 testes locais, painel local com a v14.12 ligada), **comparada com a mesma bateria sobre a base da v14.11**: as falhas são as mesmas de antes (testes que comparam as regiões protegidas e o número de botões de arquivo com versões antigas) e há **três diferenças esperadas desta versão**: o botão do acerto passa a se chamar "Encerrar Adiantamento" (o teste da v13.88 procurava "Encerrar Prestação de Contas"), o gestor de topo passa a carregar os salários da própria árvore (o teste da v13.93 esperava que nenhum gestor carregasse a coleção) e o varredor de botões de arquivo conta os 4 campos novos de câmera (a falha de `par-importar-arq` já existia na v14.11).
- Ajustados por causa desta versão: `tests/teste-economia-netlify-1410.mjs` (contagem de botões da v14.12 e hash do `mudancas.mjs`) e `tests/teste-lote1-1411.mjs` (o CSS do Lote 1 termina onde começa o do Lote 2).
- Verificado também fora do ZIP, no Chromium com o servidor local e o Postgres (**26 verificações**): recurso desligado e ligado e de novo desligado; ficha, modal de férias (calendário, CLT em tempo real, prévia de R$ 1.866,67 e de R$ 4.700,00), pedido roteado ao Gerente Financeiro sem "Gestor direto", decisão pelo gestor de topo, salário por árvore (200 e 403 reais), ClickBus, resumo de WhatsApp e câmera da prestação. **A leitura por IA, a API do Banco Central e a rede foram simuladas ou ficaram de fora**, e a importação de um OFX real pela tela não foi exercitada no navegador (o cruzamento foi testado sobre o código real em Node).


## v15.16 · Off-load para o Google Drive pessoal e corte máximo de consumo de créditos do Netlify; selo **v15.16**

**O que mudou.** O painel (`public/index.html`, em **uma única camada nova** antes do arranque — **nenhum bloco antigo foi editado**), **16 arquivos de `netlify/`** (11 alterados — um deles, `lib/documentos.mjs`, já tinha sido alterado na v15.15 — e 5 novos), `netlify.toml` (cabeçalhos de cache **acrescentados** no fim), o script do Google (`scripts/google-drive/painel-storage.gs`) e testes. **Regra de Ouro:** `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` **byte a byte iguais** (md5 `e0b18144…`, `a41642fb…`, `ea73d20b…`); a **Falco não foi tocada** (cada site lê as próprias variáveis; sem elas nada muda). **1 migração SQL aditiva** (`20261217120000_esquema_storage_nuvem.sql`: colunas novas em `arquivos`, tabela `painel_backups_drive` e a marca da purga do log de mudanças — só `ADD COLUMN`/`CREATE TABLE IF NOT EXISTS`, o painel a aplica sozinho). **Nenhuma flag nova.**

### 1. Ponte única com o Google Drive (`netlify/lib/storage-nuvem.mjs`)
Variáveis de ambiente **por site** (Site configuration › Environment variables):

| Variável | Valor |
|---|---|
| `STORAGE_WEBHOOK_URL` | endereço `https://script.google.com/macros/s/…/exec` do Web App (passo a passo abaixo) |
| `STORAGE_SECRET` | chave longa e aleatória — **a mesma** que vai nas Propriedades do script. **Nunca** vai para código, teste, README ou ZIP |
| `STORAGE_PASTA_CLIENTE` | `Esposende` · `Falco` · `Emporio_Tio_Paulo` (sem ela: `Falco` no ambiente Falco e `Esposende` nos demais) |
| `STORAGE_DRIVER` | `gdrive` (padrão quando URL + chave existem) ou `postgres` — **volta ao armazenamento antigo na hora**, sem deploy de código |
| *(opcionais)* | `STORAGE_TIMEOUT_MS` (8000), `STORAGE_COOLDOWN_MS` (60000: depois de uma falha o Drive "descansa" 1 min), `STORAGE_MIGRAR_ANTIGOS=1` (ver 1.4) |

**Instalar o Apps Script (uma vez):** script.google.com › novo projeto › colar `scripts/google-drive/painel-storage.gs` › Configurações › **Propriedades do script** › `STORAGE_SECRET` (e, se quiser, `BASE_PASTA_ID` = pasta do Drive que guardará as pastas dos clientes) › Implantar › App da Web › executar como **você** › acesso **qualquer pessoa** (o endereço é público; **toda** chamada exige a chave) › copiar o URL `/exec` para `STORAGE_WEBHOOK_URL`. Teste: logado como Master, abra `https://<site>/api/arquivos/teste` → `"drive": "ok"` (nunca mostra chave nem endereço).

**1.1 Anexos.** O envio do painel não mudou (partes de 1 MB para o Postgres). Ao **concluir**, o servidor junta as partes, manda para `<cliente>/Contratos`, `Viagens` ou `Retaguarda` (a pasta vem do módulo aberto; sem pasta: `Outros`) e **só depois de o Drive confirmar ID + SHA-256 + tamanho** apaga as partes do Postgres e guarda **apenas o ID e o link** (`arquivos.drive_id`, `drive_url`). O arquivo abre pelo mesmo `/_blob/<id>` de sempre (o servidor busca no Drive; o link do Drive **nunca** vai ao navegador).
**1.2 Termos da Retaguarda (Faltas de Caixa e DVC).** Com o Drive ligado seguem pelo mesmo caminho dos anexos (`assetId`, pasta `Retaguarda`) em vez de Base64 dentro do documento — era o item mais pesado do banco. Anexar exige o mesmo nível de gravação de quem grava Faltas/DVC (a Loja não anexa); abrir segue a regra de leitura que já valia. Se o envio pelo Drive falhar, o painel cai no Base64 de antes sem aviso. *Depósitos:* o painel não tem anexo em Depósitos hoje; a pasta e a regra de permissão já estão prontas para quando houver.
**1.3 Fallback silencioso.** Drive fora do ar, resposta HTML do Google, SHA-256 diferente, tempo esgotado ou chave errada → o arquivo **fica no Postgres** (o usuário nem percebe), registrado como pendente; a função agendada `arquivos-drive-agendado` (03:30 UTC) tenta de novo. Só um arquivo que **já mora só no Drive** não tem plano B: se o Drive não responder na hora de abrir, o painel mostra uma mensagem clara (HTTP 502).
**1.4 Compatibilidade retroativa.** Anexos antigos (partes no Postgres, sem `drive_id`) continuam abrindo exatamente como antes e **não são movidos sozinhos**. Para mover os antigos para `<cliente>/Legados`, ligue `STORAGE_MIGRAR_ANTIGOS=1` (a rotina noturna move até 25 por rodada).

### 2. Backups históricos: 3 no Postgres + cópia no Drive
Com o Drive ligado o Postgres guarda os **3 pontos mais recentes** (antes: 2 com o recurso `gestao_v152`, ou 60 sem ele — a premissa de "30" estava desatualizada; com o Drive o limite sobe de 2 para 3 pontos). A rotina das 23:59 já **copia o ponto do dia** (JSON compactado `.json.gz`) para `<cliente>/Backups` e envia os que saem da retenção; um ponto **só é apagado do Postgres depois que o Drive confirmou a cópia** (registro em `painel_backups_drive`). Drive fora do ar: nada é apagado; teto de segurança de 10 pontos sem cópia. Nenhuma chamada ao Drive acontece dentro de requisição de usuário. **Restaurar a partir de uma cópia do Drive é manual** (baixar o `.json.gz`, descompactar e importar); a tela "Restaurar" continua usando os 3 pontos do Postgres. Pontos acima de 30 MB compactados ficam no Postgres.

### 3. Corte de consumo de créditos
- **Cron das notificações:** de `*/5` (288 execuções/dia) para `*/15 10-23,0 * * *` UTC = **07:00–21:45 de Brasília, 60 execuções/dia (−79%)**; fora do horário e com `NOTIFICACOES_DESLIGADAS=1` responde **204 sem abrir o Postgres**; se uma rodada viu "módulo desligado/nenhuma regra ativa", esta instância pula as próximas por 30 min (ler as regras exige o banco: a única forma de "204 sem banco" é por horário, variável ou essa memória). `NOTIFICACOES_SEM_JANELA=1` desliga a janela e a memória. *Efeitos que você deve conhecer:* "falta de caixa" e a recuperação de aprovações passam de 5 para 15 min; envios agendados para depois das 21:59 não saem; ligar uma regra pode levar até 30 min para uma instância "quente" notar.
- **Polling `/api/mudancas`:** 45 s com a aba visível, **0 chamadas com a aba oculta**, com ou sem o recurso `gestao_v1410` (a chamada de rede é limitada; os cronômetros locais não custam nada). A conferência de senha vencida (2 min) também para com a aba oculta/ociosa. A revalidação da sessão (60 s, só aba visível) não mudou.
- **`ETag` / `304` nas leituras de `/api/docs`** (documento e listagem): `ETag` por **usuário** + alvo + consulta + revisão dos dados; o navegador revalida (`Cache-Control: private, no-cache`) e o servidor responde 304 **sem JSON**. **Nunca** recebem ETag: `usuarios`, `salarios`, `sessoes` e `config/integracoes` (continuam `no-store`). *Troca:* o navegador passa a guardar, no cache privado do próprio aparelho, cópias das leituras liberadas.
- **Log de mudanças:** purga de **mais de 3 dias**, no máximo 1×/hora por instância (antes: sorteio de 2% por requisição); a marca do que foi descartado (`painel_mudancas_marca`) faz um computador que ficou parado mais de 3 dias **reler tudo** (`resync`) em vez de perder avisos.
- **Cache estático (`netlify.toml`):** logos, ícones, `vendor/` e marca Falco 30 dias; manifestos 1 dia; **`sw.js` sempre revalida** (desvio consciente do pedido de "cache longo": um service worker preso no cache impede o deploy novo de chegar). Páginas `.html` não entram (continuam revalidando).

### 4. Limites e riscos (honestos)
- **Não foi testado contra o Google de verdade** — só contra um Apps Script **simulado** (mesmo protocolo). Faça o teste do passo "Instalar" antes de confiar. Cotas e tempo de resposta do Apps Script (partida a frio de 1–3 s; arquivos de 15 MB viram ~20 MB em Base64) não foram medidos: um envio que passe do tempo limite cai no Postgres e é retomado de madrugada.
- O **Apps Script é um ponto único de falha e de acesso**: quem tiver URL **e** chave lê/grava na pasta do cliente. Trocar a chave exige mudar **dois** lugares (Propriedades do script e Netlify) — e só vale quando os dois batem.
- **Segredo:** o valor de `STORAGE_SECRET` informado no pedido desta versão foi escrito no chat; **não foi gravado em nenhum arquivo** deste pacote. Como ele está no histórico da conversa, considere **trocá-lo** e mantê-lo apenas nas variáveis do Netlify e nas Propriedades do script.
- Publique `public/` **e** `netlify/` juntos (o front novo conversa com o servidor novo). Em cada ambiente (Produção, Homologação, Falco) configure as variáveis do respectivo site.

**Testes:** `tests/teste-gdrive-economia-1516.mjs` (Drive simulado com separação por pasta do cliente, retenção de 3 backups + cópias, curto-circuito do cron sem tocar o banco, ETag/304 e fallback, purga/resync, segredo fora do código) e `tests/e2e-nuvem-1516.mjs` (navegador real: 45 s, 0 chamadas oculta, pastas por módulo, termos, 304). Regressão completa: 78 suítes, 4.901 verificações, 0 falhas (última execução de cada; o benchmark e2e-pe-desempenho-156 teve 1 falha de tempo isolada — pior caso 193 ms contra o limite de 150 ms — e passou 3 de 3 depois, sozinho na máquina).

## v15.15 · Identidade Visual Esposende (paleta oficial + seletor de temas), expiração de senha a cada X dias, HEIC/WebP nos anexos e pente-fino de layout/impressão; selo **v15.15**

**O que mudou.** O painel (`public/index.html`, em **uma única camada nova** antes do arranque — **nenhum bloco antigo foi editado**), `public/vendor/heic2any.min.js` (+ licença), **4 arquivos do servidor** (`netlify/lib/seguranca.mjs` novo; `netlify/lib/sessao.mjs`, `netlify/functions/sessao.mjs` e `netlify/lib/documentos.mjs` alterados) e testes. **Regra de Ouro desta versão:** `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` **byte a byte iguais** (md5 `e0b18144…`, `a41642fb…`, `ea73d20b…`); os **64 outros arquivos de `netlify/`** seguem iguais aos da v15.14 (as suítes antigas passaram a comparar a pasta **sem esses 4 arquivos** — hash `1277ae2c…`). **Nenhuma flag nova e nenhuma migração SQL** (a política fica em `config/seguranca`, no mesmo banco de documentos).

### 1. Identidade visual (paleta oficial)
- Variáveis `--brand-deep:#0F1338; --brand:#1B2362; --brand-2:#283380; --brand-light:#3D48A6` aplicadas à barra superior, ao menu lateral e aos botões primários. Contrastes conferidos por cálculo (branco sobre `#1B2362` 14,3:1; sobre `#0F1338` 17,9:1; sobre `#283380` 11,2:1; `#3D48A6` sobre branco 7,85:1 — todos ≥ AA, a maioria AAA).
- **Seletor de tema** na barra superior e janela **"Temas e Cores do Painel"** (prévia ao vivo; "Cancelar" desfaz): **Esposende Oficial (Azul Marinho #1B2362)** — padrão —, **Azul Royal Clássico** (o visual anterior), **Grafite Executivo** e **Modo Escuro (Dark / AMOLED)**; os temas antigos (Diurno, Rosa, Preto) ficam em "Outros temas".
- **Por usuário** (`usuarios/<id>.tema`, vale em qualquer aparelho) e **padrão da empresa** (`config/aparencia.temaPadrao`, só o Master altera, com registro na Auditoria). Prioridade: escolha do usuário › escolha antiga guardada no navegador (migrada para o usuário no 1º acesso) › padrão da empresa › Esposende Oficial. A **Falco** mantém o visual neutro/AMOLED de sempre (a camada se desliga nela).

### 2. Troca obrigatória de senha a cada X dias
- **Gestão de Acessos › Política de senha (Master):** "Exigir troca de senha a cada (dias)", `0` = desligado, atalhos 30/45/60/90, inteiro de 0 a 365; **padrão 90** (gravado em `config/seguranca` na 1ª visita do Master). Cada alteração vai para a **Auditoria**.
- `senha_alterada_em` é **carimbado pelo servidor** na criação, na troca e no reset (um valor enviado pelo navegador é ignorado). Usuário antigo sem carimbo começa a contar **no 1º login depois do deploy**.
- No login, com senha vencida (idade ≥ X), o painel **bloqueia tudo** e mostra **"Sua senha expirou (política de segurança de X dias)"**: nova senha forte (mín. 8, maiúscula, minúscula, número, ≠ CPF, ≠ atual) via `PUT /api/sessao` (limite 5 tentativas / 5 min por CPF; encerra as outras sessões do usuário). A conferência também roda **a cada 2 min** com o painel aberto e o servidor recusa gravações de uma sessão vencida (403 `motivo: expirada`). Aviso 7 dias antes ("Sua senha vence em N dias").
- **Gestão de Acessos:** coluna **Senha** ("há N dias", **Expirada**, **Vence em N dias**).
- No modo local/Artifact (sem servidor) a regra é aplicada pelo navegador — serve para teste, não é barreira de segurança.

### 3. HEIC/HEIF e WebP nos anexos (Viagens, Retaguarda e demais campos de foto)
Fotos do iPhone (HEIC/HEIF) e WebP agora são **aceitas e convertidas automaticamente para JPEG** (lado máximo 2400 px, qualidade 0,88, fundo branco, limite de 40 MB) antes da validação e do envio; o campo do termo (PDF/JPG/PNG) também aceita as três extensões. A conversão de HEIC usa `public/vendor/heic2any.min.js` (heic2any 0.0.4, MIT), **carregada só quando aparece o 1º HEIC**; arquivo corrompido é recusado com aviso. Só funciona no site publicado (dentro do Artifact do claude.ai a biblioteca não é servida).

### 4. Carga de planilhas estável (`e2e-carga-modal-157`)
A janela de carga do FCX é uma **cópia própria dentro do iframe** (`fcx.html`, congelado). A causa da falha intermitente era o resumo ser dado por concluído num "vão" entre duas gravações seguidas. A camada passou a exigir **1 s de silêncio** (amostras a cada 100 ms) antes de concluir e reabre a janela se ela foi fechada por aviso; é aplicada à cópia do painel e à do iframe sem tocar no `fcx.html`.

### 5. Pente-fino (4 resoluções: 1920×1080, 1366×768, 768×1024, 390×844)
Varredura automática (`tests/teste-varredura-1515.mjs`: 21 telas × 4 resoluções + 116 abas, Chromium + Postgres) achou e **corrigiu**: filtro "Por loja" do Ponto de Equilíbrio (largura mínima fixa) e botão "Liberar Versão em Produção" do Backup vazando em 390/768 px; grupo de botões do Dashboard de Metas (Credsystem) vazando em 768 px; **modais altos** sem rodapé de botões à vista (agora `max-height` da tela, só o miolo rola, cabeçalho e rodapé fixos, ≥ 721 px); e **impressão** sem `@media print` geral (menus/barras fixas na folha, tabelas cortadas, tema escuro impresso escuro) — agora A4, tema claro, tabelas ajustadas à largura, cabeçalho de tabela repetido, botões ocultos. Sem erros de JavaScript e sem botão sem rotina nas 84 telas medidas. Todos os `Chart` já chamam `destroy()` antes de recriar.

### Testes
`teste-senha-servidor-1515` (24), `teste-identidade-senha-1515` (54; fotos de teste: `python3 tests/gerar-fixtures-heic-1515.py /tmp/heictest`), `teste-varredura-1515` (8). Regressão: 77 suítes, 4.784 verificações contadas (última execução de cada suíte), 0 falhas; as suítes antigas só receberam novos pinos de selo/árvore (v15.15; pasta `netlify/` sem os 4 arquivos da senha); `e2e-carga-modal-157` passou 10 de 10 vezes seguidas em banco novo (30/30 cada; antes falhava em 5 de 5); a varredura passou 3 vezes (8/8); o benchmark do Ponto de Equilíbrio (< 100 ms) ficou 17/17 — teve 1 falha isolada por corrida de tempo que já existia na v15.14 (o painel se redesenha ~3 s depois do login) e o teste agora espera esse eco.

### Suposições e limites
Esta versão alterou o servidor (4 arquivos, sem migração); fazer o deploy do `netlify/` junto com o `public/`. A conversão de HEIC foi testada com arquivo HEIC real no Chromium, **não** em um iPhone físico. O manifesto/ícone do PWA e o `sw.js` não mudaram (`theme_color` `#0f172a`). O "Modo Escuro (Dark / AMOLED)" usa o tema escuro existente (o preto puro continua em "Outros temas"). Em telas de impressão muito largas, tabelas com muitas colunas ficam pequenas (A4 retrato; use paisagem no diálogo de impressão se preferir).

## v15.14 · Aplicativo mobile (PWA) para iPhone e Android: instalar pela tela inicial, barra inferior no celular, câmera/arquivo nos comprovantes e aviso de instalação; selo **v15.14**

**O que mudou.** O painel (`public/index.html`, em uma camada nova — as tags do `<head>` e um bloco de JavaScript ao final; **nenhum bloco antigo foi editado**), **arquivos novos em `public/`** (`manifest.json`, `manifest-falco.json`, `sw.js` e `icons/`) e testes. **`netlify/` não mudou** (os 67 arquivos seguem byte a byte iguais), nem `fcx.html`, `contabilidade.html`, `contabilidade_v1391.html`, `netlify.toml` e `scripts/`. **Nenhuma flag nova, nenhuma migração SQL e nenhuma chamada nova ao servidor.** **Nada muda no Desktop** (acima de 768 px de largura): o teste compara estrutura, posições e imagem das telas com a v15.13.

### 1. Manifesto, ícones e service worker
- **`public/manifest.json`**: `name` "Painel Esposende", `short_name` "Esposende", `display: standalone` (abre sem a barra do navegador), `orientation: portrait-primary`, `theme_color` e `background_color` `#0f172a`, `start_url`/`scope` `/`, ícones **192×192** e **512×512** (e as versões *maskable*, com margem de segurança para o Android recortar em círculo/quadrado). Os ícones foram gerados a partir do logotipo oficial em `public/` (a marca "ESPOSENDE" sobre `#0f172a`, sem o slogan, que ficaria ilegível em 192 px). **`public/icons/apple-touch-icon.png`** (180×180) para o iPhone.
- **Falco**: `manifest-falco.json` e `icons/falco/` (emblema da Falco, sem a palavra "Esposende"). A troca é feita **em tempo de execução** pelo painel (quando o ambiente é a Falco ele troca o `<link rel="manifest">`, o ícone do iPhone e o título do app), porque `scripts/preparar-ambiente.mjs` e `netlify.toml` ficaram intocados.
- **`<head>` do `index.html`**: `<link rel="manifest" href="/manifest.json">`, `apple-mobile-web-app-capable=yes`, `apple-mobile-web-app-status-bar-style=black-translucent`, `apple-mobile-web-app-title=Esposende`, `<link rel="apple-touch-icon">` (+ `mobile-web-app-capable`). A meta `viewport` original **não foi editada**; só quando o app está **instalado** (modo standalone) o painel acrescenta `viewport-fit=cover`, para as margens do notch/barra do iPhone (`env(safe-area-inset-*)`) valerem.
- **`public/sw.js`** (service worker leve, *Network-First*): tenta **sempre a rede primeiro** — a versão nova do deploy vale na hora — e só usa a cópia guardada se não houver rede ou o servidor responder 5xx. **Guarda apenas a casca** (`/`, `/index.html`, os dois manifestos e os ícones) no cache `painel-casca-v15.14`; **nunca toca em `/api/*`**, `/.netlify/*`, métodos diferentes de GET, outros domínios, pedidos parciais (Range), `fcx.html`, `contabilidade*.html`, anexos e imagens fora da casca. Só regrava os 4 MB do `index.html` quando o `ETag`/`Last-Modified` muda; ao ativar, apaga os caches `painel-casca-*` de versões antigas. É registrado **somente em celular/tela de toque (≤ 768 px) ou app instalado** — no desktop não se registra nada.

### 2. Experiência de app no celular (`@media (max-width: 768px)`)
- **Barra inferior fixa** (com `padding-bottom: env(safe-area-inset-bottom)`, alvos de toque ≥ 44 px) com 4 atalhos **que seguem as permissões do usuário logado**: **Início**; **Viagens** (se puder abrir o módulo); **Lojas / Rotina** (Retaguarda Financeira e/ou Solicitações Operacionais: com um só destino permitido vai direto; com os dois abre uma folhinha com as duas opções; sem nenhum, some); **Menu** (abre a mesma gaveta lateral do botão ☰, com todos os módulos). Ela não aparece na tela de entrada, some com o teclado aberto (para não cobrir o campo) e com um modal aberto, e o rodapé "centro de comando" passa a ficar **acima** dela. O teste usa a gaveta como "gabarito" de permissão: nenhum atalho para módulo que a gaveta não mostra e nenhum módulo permitido sem atalho.
- **Câmera e arquivos nos comprovantes**: os campos de anexo de **Viagens** (cupom/comprovante, voucher) e da **Retaguarda** (Faltas de Caixa — documento assinado — e Ocorrências — termo) passam a aceitar `image/*,application/pdf` no celular, abrindo o seletor do sistema (Câmera, Fotos ou Arquivos). Campos que já tinham `capture` seguem como eram. **A compactação automática de imagens (v14.10) continua valendo** (maior lado 1600 px, JPEG). "Depósito de Valores" é só um checklist e não tem campo de anexo.
- **Aviso de instalação** (um só, recolhível pela seta): **Android** "Instalar aplicativo" (com botão **Instalar** quando o Chrome oferece o `beforeinstallprompt`); **iPhone (Safari)** "Compartilhar › Adicionar à Tela de Início". Aparece uma vez por sessão do navegador, ~2,5 s depois do login, com **"Agora não"** e **"Não mostrar novamente"** (gravado no aparelho); não aparece com o app já instalado.

### Como instalar
- **iPhone:** abra o endereço do painel no **Safari** › **Compartilhar** › **Adicionar à Tela de Início**. **Android:** abra no **Chrome** › **Instalar aplicativo** (no aviso ou no menu ⋮).

### Limites e suposições (leia)
1. **O PWA só existe no site publicado (HTTPS, Netlify).** `manifest.json`, `sw.js` e `icons/` são arquivos de `public/`: a **prévia do Artifact** e o **`painel_v1514.html` avulso não têm manifesto nem service worker** (os links dão 404 sem efeito e o registro falha em silêncio). A barra inferior, o aviso e o `accept` dos anexos funcionam em qualquer um dos dois.
2. **Não foi testado em iPhone/Android reais** — só no Chromium com emulação de 390×844, user-agent de iPhone/Android e toque. O comportamento do iOS (barra de status `black-translucent`, `viewport-fit=cover` só no modo standalone, margens do notch) e o pedido nativo de instalação do Android **precisam ser conferidos num aparelho** depois do deploy.
3. O `sw.js` depende do cabeçalho padrão do Netlify para arquivos estáticos (revalidar sempre); `netlify.toml` não foi alterado e o cabeçalho **não foi verificado no site real**. Sem rede, o painel **abre** pela casca guardada, mas os dados dependem da conexão.
4. A interpretação de "uma vez por sessão" para o aviso foi minha (o pedido admitia mais de uma): uma vez por sessão do navegador até instalar ou tocar em "Não mostrar novamente".
5. **Ícones**: o do Android/iPhone usa a marca "ESPOSENDE" recortada do logotipo oficial (sem o slogan); o da Falco usa o emblema (arquivo de 420 px, ampliado para 512 px — com perda de nitidez). Troque por arte final em `public/icons/` se preferir; o manifesto não precisa mudar.
6. O desktop pode mostrar o ícone de "instalar" do próprio Chrome/Edge por causa do manifesto (o painel em si não muda). O modo paisagem do iPhone acima de 900 px de largura no app instalado não foi tratado.
7. `Arquivos.validarTermo` continua aceitando só PDF, JPG e PNG: **HEIC e WebP continuam sendo recusados com a mensagem de sempre** (a câmera do iPhone costuma entregar JPEG pelo seletor do Safari, mas não foi verificado num aparelho).

### Testes e entrega
`tests/teste-pwa-mobile-1514.mjs`: **86 verificações** — manifesto/ícones (tamanho real do PNG), `apple-touch-icon` e tags do `<head>`; `sw.js` executado num navegador simulado (rede/sem rede/503, nunca `/api/*`, só a casca, limpeza de caches antigos) e no Chromium real (registro, cache real só com a casca, painel abrindo com o servidor parado); a 390×844 a barra inferior para o Master e para 5 perfis de permissão, a folhinha, a gaveta, o teclado, os campos de anexo, a compactação de imagem, o aviso (iPhone/Android/instalado/"não mostrar") e a Falco; a 1366×768 estrutura, posições e imagem **idênticas** à v15.13 nas 4 telas comparadas, e o limite exato em 768/769 px; Regra de Ouro e nenhum erro de JavaScript. Roda contra `tests/servidor-local.mjs` (Postgres de teste). Regressão completa: 74 suítes (≈4.590 verificações contadas), sem falha real: `e2e-carga-modal-157` (2a/2e) segue **intermitente e preexistente** (28 ok · 2 falhas nesta rodada; já ocorre no `index.html` original da v15.12); `dfc-saidas-unificado-152` (193) e `consulta-cnpj` (15) só passam em banco limpo / com as APIs simuladas (rodados assim); `e2e-pe-desempenho-156` 17/17. Nas suítes antigas só mudaram **pinos de versão** (selo v15.14; botões 604/683/469) e o "tirar o bloco do PWA antes dos blocos v15.13/v15.12/v15.11" — nenhuma lógica de teste foi enfraquecida.

## v15.13 · Compliance e Auditoria de Comprovantes no Adiantamento de Viagens (trava global de duplicados, Políticas de Viagem, vínculo no RH e crítica automática); selo **v15.13**

**O que mudou.** Só o painel (`public/index.html`, em uma camada nova ao final — **nenhum bloco antigo foi editado**) e testes. **`netlify/` não mudou** (os 67 arquivos, inclusive os 3 da v15.12, seguem byte a byte iguais), nem `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html`. **Não há flag nova nem migração SQL**: as políticas ficam no documento `funcionarios/_viagens/parametros/politicas` e o vínculo no cadastro da pessoa (`funcionarios[id].politicaViagemId`).

### 1. Trava global de comprovantes duplicados
- Vale para **todas as viagens e todas as pessoas**, na Prestação de Contas (lançamento da despesa). Três critérios, nesta ordem de prioridade: **(a)** mesmo **hash SHA-256** do arquivo; **(b)** mesmo **nº do cupom / NFC-e / NF-e / chave de acesso** (a chave de 44 dígitos também é comparada pelo CNPJ + nº da nota que carrega); **(c)** mesma combinação **CNPJ do emitente + data de emissão + valor total**.
- O lançamento é **bloqueado na hora** e o alerta diz **em qual viagem anterior** o comprovante já foi usado: código (`VG-AAMMDD-XXXXX`, derivado da data de criação + final do id — a viagem não tinha código), colaborador, data e o critério que bateu. **Ninguém libera**: nem Financeiro nem Master (a opção "Lançar mesmo assim" da v15.12 **foi removida** para duplicados). Cada tentativa barrada vai para o **Log de Auditoria** (ação `bloqueou`).
- A chave antiga (data + valor + texto) continua existindo, mas só como **alerta com confirmação** — não bloqueia.

### 2. Políticas de Viagem (Adiantamento de Viagens › Parâmetros de Viagem › Políticas de Viagem)
- **+ Nova Política** (várias), com: nome (único), **modo** `Liberado Total (Sem restrição de itens/tetos)` ou `Restrito / Seguir à Risca`; **categorias permitidas** por checkbox (Alimentação, Transporte, Combustível, Pedágio, Hospedagem, Passagem, Lavanderia, Outros — a Lavanderia é nova); **itens proibidos** editáveis (lista padrão: cerveja, chopp, vinho, whisky, vodka, destilado, bebida alcoólica, álcool, cigarro, tabacaria, frigobar, entretenimento, gorjeta); **ação ao encontrar item proibido**: *Bloquear o lançamento* ou *Exigir justificativa / glosa automática*; **tetos R$/dia** opcionais (alimentação e deslocamento); exigência de **comprovante fiscal anexo + CNPJ/CPF do emissor**.
- Uma política é a **Padrão** (a que vale para quem não tem vínculo). Editar uma política existente pede confirmação em 2 passos; não se exclui a Padrão enquanto houver outras. Há **histórico** das alterações (últimas 40) e botão **Vincular pessoas** (em lote, com confirmação e auditoria).

### 3. Vínculo no cadastro de pessoas (RH)
Campo **Política de Viagem** na ficha do colaborador (RH › Equipe; lista de políticas; vazio = "Padrão do sistema: <nome>"). No topo da Prestação de Contas aparece o **selo da política**, por pessoa (ex.: `Política: Padrão Colaboradores (Restrita)`, `Política: Diretoria (Liberada)`), junto do código da viagem. Na criação da viagem, cada participante mostra a política que o cobrirá. A importação da **Base Ativa** preserva o campo (ela mantém os campos que não conhece).

### 4. Crítica automática na Prestação de Contas
O texto analisado é a **descrição**, a **categoria** e o **texto do comprovante** (PDF lido pelo pdf.js; foto/PDF lido pela IA, quando a leitura de comprovantes da v14.12 estiver ligada — o prompt passou a pedir `chaveAcesso`, itens e a categoria Lavanderia).
- **Restrita:** item proibido → **bloqueia** o lançamento (só Master, ou Financeiro em despesa de **outra** pessoa, libera com **justificativa**, registrada como exceção auditada) ou **glosa** automaticamente (lança como *Não reembolsável*, com justificativa do lançador); categoria fora da lista segue a mesma ação escolhida (bloquear ou glosar); quando a política exige comprovante fiscal, a despesa **sem arquivo anexo ou sem CNPJ/CPF do emissor é barrada** (liberável por Master/Financeiro com justificativa, como as demais exceções); tetos diários glosam só o excedente. No **Acerto de Contas**, aprovar valor numa despesa glosada pela política exige a **ciência do Financeiro/Master com justificativa** (gravada em `excecaoPolitica13` + auditoria `excecao_politica`).
- **Liberada:** lança normalmente — sem bloqueio de item, sem teto, qualquer categoria; período e **duplicidade continuam valendo**.
- **Sem política cadastrada:** o comportamento é exatamente o anterior à v15.13 (regras internas fixas; testado em paridade).

### Limites e suposições (leia)
1. **A trava de duplicados é do painel (navegador).** O servidor (`netlify/`) não foi alterado; quem gravar diretamente na API contorna a trava. Para travar no servidor seria preciso mexer em `netlify/` (fora da Regra de Ouro desta entrega).
2. **A combinação CNPJ + data + valor é estrita:** duas compras realmente idênticas no mesmo estabelecimento, no mesmo dia e com o mesmo valor também são barradas (sem liberação). Importação de arquivo de prestação (`Adiantamentos.importar`) **não** é barrada: mantém a sugestão/glosa da v13.88, agora usando as regras novas.
3. **Palavras-chave** casam por palavra inteira (com plural): "álcool" também casa "álcool gel". A crítica por texto depende do que a descrição e o comprovante dizem; um comprovante ilegível não é analisado.
4. **Modo Liberado** desliga a política interna padrão (bebida alcoólica/multa/gasto pessoal) e os tetos para aquela pessoa; **Restrito** troca a lista interna pela da política. Em viagem de grupo a política é **por pessoa**; em viagem **centralizada/única** vale a política do titular; o teto do grupo é a soma dos tetos dos participantes (sem teto se algum for Liberado) e a hospedagem só é livre se todos forem.
5. **Quem libera exceção:** Master; Financeiro só em despesa de **outra** pessoa (a matriz foi testada simulando as funções; o teste usa um único login Master). **Duplicado não tem exceção.**
6. As políticas **não são retroativas no lançamento**, mas a crítica e o Acerto reavaliam com a política vigente.
7. A **leitura por IA** não foi testada com uma IA real (só o prompt, o normalizador e o texto de PDF pelo pdf.js). A preservação do campo na importação da Base Ativa foi verificada **por leitura de código**. Não há coluna de política na importação da Base Ativa.

### Testes e entrega
`tests/teste-politicas-viagem-1513.mjs`: **84 verificações** — motor (duplicados por hash/chave/cupom/combinação, normalização, política efetiva), telas no Chromium (políticas Liberada × Seguir à Risca, vínculo no RH e em lote, badge, duplicado entre viagens diferentes inclusive com upload real, álcool bloqueado/glosado para a restrita e liberado para a livre, exceção auditada, tetos, Acerto de Contas, flag `gestao_v1412` desligada), a Regra de Ouro e nenhum erro de JavaScript. Roda contra `tests/servidor-local.mjs` (Postgres de teste). Regressão completa: **73 suítes, cerca de 4.600 verificações, 0 falhas reais** (locais, de servidor com Postgres e e2e no Chromium; a contagem das suítes dfc-hotfix-1541, extratos-caixa-1416 e dfc-estresse-1541 vem de logs em outro formato e é aproximada). Ajustes só de pinos de versão (selo v15.12 → v15.13) em testes antigos: orçamento 2027, saídas/arquivos reais, carga-modal, rateio de locadores, calendário-base, sync de vendas, motor de endereço (4.5), economia-netlify (contagem de botões 598/680/469), padronização, versões-deploy, consulta IE/IM, endereço/exportação e três e2e. Duas ressalvas honestas: o e2e `carga-modal-157` mostra o mesmo problema intermitente de antes (itens 2a e 2e, com a mesma mensagem: 28 ok/2 falhas em 5 de 5 execuções na v15.13 e em 2 de 3 no `index.html` original da v15.12, que numa execução passou 30/30 — ou seja, ocorre sem a v15.13, mas não dá para afirmar que a frequência é igual com tão poucas execuções); e o benchmark `e2e-pe-desempenho-156` falhou uma vez no item 2 (reuso dos gráficos) numa execução e passou 17/17 em duas reexecuções.

## v15.12 · Motor de Consulta Automática de Inscrição Estadual (IE) e Inscrição Municipal (IM) a partir do CNPJ; selo **v15.12**

**O que mudou.** Painel (`public/index.html`, em uma camada nova ao final — **nenhum bloco antigo foi editado**), **3 arquivos novos** em `netlify/` (`functions/consulta-fiscal.mjs`, `lib/consulta-fiscal.mjs`, `lib/consulta-fiscal-municipios.mjs`) e testes. **Não há flag nova** nem migração SQL. `fcx.html`, `contabilidade.html`, `contabilidade_v1391.html` e os **64 arquivos de `netlify/` que já existiam** ficaram **byte a byte iguais** à v15.11 (md5 `e0b18144…`, `a41642fb…`, `ea73d20b…`; árvore dos 64 arquivos, hash `3c0c6a84…`) — só foram acrescentados arquivos.

### Endpoint `/api/consulta-fiscal` (Netlify Function)
`GET ?cnpj=…&uf=…&codigo_ibge=…&municipio=…` (ou `POST` com o mesmo JSON). Exige sessão do painel (401 sem login), limita a 90 consultas por minuto por sessão (429) e devolve JSON plano: `cnpj`, `razao_social`, endereço/CEP/cidade/UF/`codigo_ibge` do cadastro, **`inscricao_estadual`**, `uf`, **`situacao_ie`** (`Habilitada` / `Isento` / `Baixada`), **`isento`**, `ie_status` (`encontrada`, `isento`, `outra_uf`, `nao_encontrada`, `indisponivel`), `ie_fonte`, **`inscricao_municipal`**, **`im_status`** (`encontrada` ou **`manual`**), `im_link`, `im_portal`, `im_orientacao`, `fontes` consultadas e avisos.
- **Cadastro:** BrasilAPI → MinhaReceita (a mesma cascata da consulta de CNPJ já existente).
- **IE em cascata, parando na primeira fonte que traga uma IE da UF pedida** (UF = `uf` informada, senão a do cadastro): BrasilAPI (`inscricoes_estaduais`, filtrado pela UF) → CNPJá (API pública) → CNPJ.ws (API pública) → OpenCNPJ → ReceitaWS → provedor **CCC/SINTEGRA** opcional. Se só houver IE de **outra** UF, devolve `ie_status: "outra_uf"` e não a atribui à loja. A situação é normalizada: "isento" → `Isento`; baixada/cancelada/inativa/suspensa/inapta/não habilitada → `Baixada` (conferido **antes** de habilitada/ativa/regular); ativa/regular/sem restrição → `Habilitada`.
- **IM por município** (código IBGE → município+UF → o do cadastro da Receita, nessa ordem): Recife, Jaboatão dos Guararapes, Olinda, Paulista, Caruaru (PE), Natal (RN), João Pessoa (PB), Maceió (AL) e Salvador (BA). Quando não há consulta aberta automática, devolve `im_status: "manual"` com o **link do portal da prefeitura** e a orientação (em Natal a IM é o CAM; em Salvador, a CGA; em Recife, o CMC), e o campo continua **editável**.
- **Tempos e cache:** cada fonte tem timeout (`FISCAL_TIMEOUT_MS`, 6 000 ms) e a consulta inteira tem orçamento (`FISCAL_BUDGET_MS`, 20 000 ms); uma fonte que responde 429 fica em pausa por 60 s; as respostas ficam em cache por 10 minutos.

### Variáveis de ambiente (todas opcionais)
`FISCAL_URL_CNPJA`, `FISCAL_URL_CNPJWS`, `FISCAL_URL_OPENCNPJ`, `FISCAL_URL_RECEITAWS` (trocam a URL de cada fonte; `{cnpj}` = 14 dígitos), `FISCAL_URL_CCC` (+ `FISCAL_TOKEN_CCC`, enviado como `Authorization: Bearer`; aceita `{cnpj}` e `{uf}`) para ligar um provedor **CCC/SINTEGRA** contratado, `FISCAL_TIMEOUT_MS`, `FISCAL_BUDGET_MS`, `CNPJ_URL_BRASILAPI` / `CNPJ_URL_MINHARECEITA` (cadastro) e **`FISCAL_IM_CONECTORES`** — JSON `{ "<código IBGE>": { "url": "https://…/{cnpj}", "campo": "dados.inscricao_municipal", "headers": {…}, "nome": "Portal X" } }` para ligar um **conector aberto de IM** de um município assim que existir um endpoint sem login/CAPTCHA. **Nenhum segredo vai no repositório.**

### Nas telas
- **Campos.** **Inscrição Estadual (IE)** (com a situação `Habilitada` / `Isento` / `Baixada` e o selo colorido) e **Inscrição Municipal (IM)** aparecem na **ficha e no formulário da Loja** (Gestão de Lojas › Lojas), no cadastro de **Empresas** (Razão Social / CNPJ) e no de **Fornecedores** (só pessoa jurídica). Na loja o dado fica no próprio cadastro; no fornecedor, no registro do parceiro; na empresa, no item da lista de empresas (casado pelo CNPJ ou pelo nome).
- **Consulta.** O botão passa a se chamar **Consultar CNPJ / IE / IM** e, com o recurso `gestao_v1394` ligado, a consulta também roda sozinha ao completar o CNPJ. Preenche Razão Social, Endereço Completo, CEP, **IE** e **IM** (quando disponível). **Regra de preenchimento:** IE/IM só são gravadas se o campo estiver vazio, se foi preenchido por uma consulta anterior ou se o CNPJ foi trocado; se você digitou outro valor, ele é mantido e aparece o botão **Usar a encontrada**. Digitar "isento" na IE marca `Isento`. Quando a IM não é obtida, o formulário mostra o atalho para o portal da prefeitura.
- **Exportação.** O Excel/CSV da lista de lojas passa de 19 para **22 colunas**: `Inscrição Estadual (IE)`, `Situação da IE` e `Inscrição Municipal (IM)` entram logo depois do `Endereço Completo` (código e IE/IM como **texto**, sem perder zeros).
- **Atualizar IE/IM em Lote** (Gestão de Lojas › Lojas; exige `lojas.editar` e perfil sem restrição a uma loja): pede confirmação, e consulta apenas as lojas com **CNPJ válido** e IE ou IM **em branco**, usando o **`PainelCargaModal`** (cronômetro, cancelar, **"Operação Concluída"** e resumo). Agrupa por CNPJ/UF/cidade, usa 3 consultas simultâneas com intervalo global de 700 ms, espera 30 s e tenta de novo (até 3×) se o servidor pedir calma (429) e **para após 5 falhas seguidas**. Só grava campos que estavam em branco (nunca sobrescreve) e registra **um** evento de auditoria ao final.

### Limites e suposições (leia)
1. **IE:** o formato do campo `inscricoes_estaduais` da BrasilAPI **não pôde ser conferido ao vivo** nesta sessão (a documentação estava bloqueada para o robô); o leitor é tolerante a variações, mas confira com um CNPJ real. CNPJá e CNPJ.ws foram implementados pelo formato da documentação pública (limites gratuitos: CNPJ.ws ~3 consultas/min e CNPJá ~5/min por IP) e a ReceitaWS gratuita normalmente **não traz IE**. **CCC/SINTEGRA exige CAPTCHA ou contrato**: só funciona via provedor configurado em `FISCAL_URL_CCC`. Sem IE publicada, o resultado é `nao_encontrada` e o campo fica para digitação.
2. **IM:** a IM é cadastro de cada prefeitura e **nenhuma das 9 praças teve consulta aberta por CNPJ, sem login/CAPTCHA, confirmada** — por isso todas saem `manual` com link do portal oficial. A estrutura de conectores abertos (`FISCAL_IM_CONECTORES`) está pronta e testada com um conector simulado (Natal); basta cadastrar o endpoint quando a prefeitura oferecer um.
3. **Chaves de recurso:** a consulta automática na Loja e na Empresa depende de `gestao_v1394` (que já liga o botão de CNPJ); o formulário de Empresa já exige `gestao_v1407`; a exportação, `gestao_v1399` (todos já ligados). O Fornecedor chama a consulta sempre.
4. Em lote, a IM só é preenchida onde houver conector; nas demais praças o lote preenche a IE e deixa a IM para preenchimento manual.

### Testes e entrega
`tests/teste-consulta-ie-im-1512.mjs`: **111 verificações** — biblioteca (cascata, filtro por UF, situações, 429/timeout, cache), endpoint (sessão, limites, mock e fallback manual), motor do painel (testes de unidade com o código extraído), telas no Chromium (Loja, ficha, Empresa, Fornecedor, exportação em 22 colunas, lote com cancelamento, nenhum erro de JS) e a Regra de Ouro. Roda contra um servidor local com as APIs externas **simuladas** (porta 8896): nenhuma chamada real a CNPJá/CNPJ.ws/prefeituras é feita nos testes. Regressão: 72 suítes executadas (41 locais, 15 com servidor local + Postgres, 15 e2e com Chromium, mais a nova da v15.12) — **todas verdes, exceto `tests/e2e-carga-modal-157.cjs` (28 ok · 2 falhas, checagens 2a e 2e)**, o achado intermitente descrito abaixo, que falha **igual numa cópia da v15.11 original** (conferido nesta versão). Na primeira passada falharam, só por pinos antigos, `economia-netlify-1410` (contagem de botões), `padronizacao-versao-v149` e `v14192-melhorias` (hash da pasta `netlify/`, agora sem os 3 arquivos novos), `endereco-exportacao-lojas-1511` (22 colunas em vez de 19), `e2e-saidas-v152`, `e2e-saidas-reais-1522` e `e2e-dfc-estresse-1541` (padrão do selo); todos foram ajustados e passam. `dfc-saidas-unificado-152` (193 ok) e `consulta-cnpj` (15 ok, com as APIs simuladas) exigem banco limpo / APIs simuladas e foram rodados assim. Pinos que mudam de propósito: o selo `v15.12` e `Recursos.num('v15.12')` nos testes de versão, as 22 colunas no teste da exportação da v15.11 (que continua conferindo as 19 originais) e o hash dos 64 arquivos de `netlify/` (agora excluindo os 3 novos).

## v15.11 · Gestão de Lojas › Lojas: endereço completo no "Gerar Relatório / Exportar" (Excel .xlsx e CSV) para a seguradora; selo **v15.11**

**O que mudou.** Só o painel (`public/index.html`, em uma camada nova ao final — **nenhum bloco antigo foi editado**) e testes. **Não há flag nova**, nenhuma migração SQL, e `fcx.html`, `contabilidade.html`, `contabilidade_v1391.html` e a pasta `netlify/` ficaram **byte a byte iguais** à v15.10 (md5 `e0b18144…`, `a41642fb…`, `ea73d20b…` e árvore `netlify/` com 64 arquivos, hash `3c0c6a84…`).

### Exportação da lista de lojas
O botão **Gerar Relatório / Exportar** da tela **Gestão de Lojas › Lojas** (o mesmo botão de sempre; depende do recurso `gestao_v1399`, já ligado) agora oferece **Excel (.xlsx)**, **CSV** e **PDF A4**. Excel e CSV levam **19 colunas**, na ordem: `Código`, `Loja`, `Razão Social`, `CNPJ`, **`Logradouro / Endereço`, `Número`, `Complemento`, `Bairro`, `Cidade`, `UF`, `CEP`, `Endereço Completo`**, `Bandeira`, `Tipo`, `Regional / Supervisor`, `Situação`, `Seguradora / Apólice`, `Vigência Seguro`, `Fat. Médio` — pronto como relação de locais de risco.
- **Filtros e ordem da tela.** O arquivo leva exatamente as lojas que estão na tela (Situação, Tipo, UF, Regional, Bandeira, busca e a ordenação por clique no cabeçalho). O Excel tem uma 2ª aba, **Filtros**, com o título, a data, o nº de lojas, os filtros e a ordenação aplicados.
- **Endereço Completo** numa linha só: `Logradouro, Número - Complemento - Bairro - Cidade/UF - CEP 00000-000` (ex.: `Av. Governador Agamenon Magalhães, 153 - Loja 204 - Santo Amaro - Recife/PE - CEP 50110-900`). Só entra o que existe: sem vírgula, traço ou barra solta, sem "undefined/null/—" e sem "CEP" vazio.
- **De onde vêm os campos.** O cadastro da loja guarda `endereco` (logradouro, número e complemento numa linha — também é assim que a consulta de CNPJ preenche), `bairro`, `cidade`, `uf` e `cep`. O motor (`EnderecoLojas1511`) **separa** Logradouro, Número e Complemento desse texto (vírgula ou " - " como separadores; "S/N", "nº 12 A", "AV BRASIL 1500 LOJA 3", "RUA 7 DE SETEMBRO", "BR 232 KM 14" tratados), descarta do complemento o que já tem coluna própria (bairro, cidade, UF, CEP escrito no texto) e formata o CEP (8 dígitos → `00000-000`; 7 dígitos, zero perdido no Excel, ganha o zero; UF em minúscula vira maiúscula). **Se a loja tiver os campos estruturados `logradouro`/`numero`/`complemento`, eles valem mais que o texto.**
- **Seguradora / Apólice e Vigência Seguro** vêm das apólices da loja no Módulo 3 (as não inativas): `Seguradora · Apólice nº`, e a vigência `dd/mm/aaaa a dd/mm/aaaa` na mesma ordem; com mais de uma apólice, separadas por ` | `. Se as apólices ainda não carregaram ou o perfil não as enxerga, as duas colunas saem em branco e o diálogo avisa.
- **Fat. Médio** é o mesmo da tela (base unificada da v15.10); no Excel é **número** com formato `R$`, no CSV número com vírgula decimal (sem "R$"; o título da coluna fica `Fat. Médio`). Código e CEP ficam como **texto** no Excel (o "05" não vira 5).
- **PDF A4** segue com as colunas da tela. As demais tabelas do painel não mudam (o exportador genérico continua por baixo; só a tabela da lista de lojas é desviada).

### Suposições (leia)
1. Como o cadastro não tem campos separados de número e complemento, a separação é feita por **interpretação do texto** do endereço; textos muito fora do padrão podem sair com o número no logradouro ou sem número. Para corrigir uma loja basta ajustar o endereço no cadastro (ou, no futuro, preencher os campos estruturados, que passam a valer).
2. `Razão Social` usa o cadastro da loja (ou a da consulta à Receita, quando existir); fica vazia se nenhuma das duas existe.
3. `Bandeira` e `Tipo` saem como estão no cadastro (`ESPOSENDE`/`ESPOSENDE SPORTS`, `RUA`/`SHOPPING`/`HIPERMERCADO`).

### Testes e entrega
`tests/teste-endereco-exportacao-lojas-1511.mjs` (e2e: Chromium + servidor + Postgres; abre os arquivos baixados com a biblioteca xlsx e confere contra um gabarito escrito à mão: 37 verificações, incluindo o aviso quando o Excel não pode ser gerado) e `tests/teste-motor-endereco-1511.mjs` (unidade, 58, incl. 2.000 combinações sorteadas sem separador solto e a Regra de Ouro). Regressão: 41 suítes locais (inclui as 58 verificações do motor novo), 15 de servidor com Postgres (consulta de CNPJ com as APIs simuladas: 15 ok) e 14 e2e em Chromium — tudo verde, com duas ressalvas honestas: (1) `e2e-carga-modal-157` é intermitente e preexistente (veja "Achado" abaixo); (2) no grupo local o `teste-dfc-saidas-unificado-152` falhou 4 checagens por resíduo de banco e passou **193 ok** em banco novo; o benchmark do Ponto de Equilíbrio falhou 1 checagem numa rodada isolada e passou 17 ok em 3 rodadas seguidas (e 17 ok na v15.10 original). Pinos que mudam de propósito: o selo `v15.11` e `Recursos.num('v15.11')` (15 011 000 > 15 010 000) nos testes de versão.

**Achado preexistente (não vem da v15.11).** `tests/e2e-carga-modal-157.cjs` é **intermitente**: no mesmo código passou (30 ok) e falhou (28 ok, checagens 2a e 2e) em rodadas diferentes, e falha igual na v15.10 original. Causa: ao importar o histórico de vendas, a janela de carga conclui ~0,4 s antes de a ponte de vendas da v15.10 terminar (o `PainelCargaModal.ocupado()` do `fcx.html` só enxerga as gravações do próprio FCX) e mostra o aviso genérico em vez do resumo objetivo (linhas lidas · dias gravados · total). Nenhum dado se perde. Como o `fcx.html` está protegido pela Regra de Ouro e o pedido da v15.11 era só a exportação, o comportamento **não foi alterado**; fica como candidato à v15.12 (corrigir pela camada do `index.html`).

## v15.10 · Ponte única de vendas (FCX › Vendas Históricas → Gestão de Lojas · Declaração de Faturamento · Ponto de Equilíbrio) e diarização de 2027 com o calendário do ano anterior; selo **v15.10**

**O que mudou.** O painel (`public/index.html`, em uma camada nova ao final, **sem editar nenhum bloco antigo**), uma alteração **pontual e autorizada** no `public/fcx.html` e testes. **Não há flag nova**, nenhuma migração SQL e a pasta `netlify/` não mudou. Regra de Ouro: `contabilidade.html` (`a41642fb…`) e `contabilidade_v1391.html` (`ea73d20b…`) **idênticos byte a byte** à v15.9; o `fcx.html` muda (md5 `e0b18144…`, antes `d138d531…`) só nos pontos descritos abaixo — `buildCashBook`, `buildAggregated`, `isVencido` e o bloco `window.FCXAPI…` seguem com o mesmo hash. A camada nova é ligada dentro de um `seguro()` (try/catch).

### 1 · Ponte única de vendas: um upload, uma base
- **O defeito.** Subir a planilha de vendas diárias por loja (`VendasPorOperação.xlsx`: `FILIAL`, `TIPO LOJA`, `DATA VENDA`, `VALOR`) em **FCX › Gerenciar dados › Vendas Históricas** gravava só o consolidado diário da rede (`esp2:salesHistory`). Gestão de Lojas e Declaração de Faturamento só enxergavam o que veio de uma carga antiga (setembro/2026).
- **A correção.** `importSalesFile` (FCX) continua gravando o consolidado da rede e, **depois** de gravar, se o cabeçalho tem **loja + data + valor** (`FILIAL`/`LOJA`/`EMPRESA`/`COD`…, o mesmo reconhecimento do "Importar Vendas"), entrega as linhas ao painel (`window.Vendas1510.sincronizar`), que roda o **mesmo motor** do botão **Importar Vendas** do Ponto de Equilíbrio (`Vendas156Painel.aplicar`): soma **loja × mês** em centavos e grava em `lojas_faturamento/<loja>.meses[AAAA-MM]` (histórico), em `pe_simulador/<ano>.fat` (lojas ativas; origem `importado`), atualiza o **TIPO LOJA** do cadastro quando o arquivo traz e recalcula o `faturamentoMedio`. Lojas sem cadastro ficam só no histórico (avisadas). A janela **Operação Concluída** do FCX só aparece com tudo já gravado; **Ver detalhes da carga** lista a ponte (lojas no arquivo, período, valores gravados / já iguais / substituídos, TIPO LOJA e Fat. Médio recalculados). Sem recarregar a página e sem remontar o FCX.
- **As duas portas, uma base.** Os dois caminhos (upload no FCX e **Importar Vendas** do P.E.) usam o mesmo `aplicar`: a base oficial é a **união** de `pe_simulador/<ano>.fat` (valor do P.E., informado ou importado; origem "simulação" não conta) e `lojas_faturamento` (em cada mês vale o do P.E.; sem ele, o histórico). `BaseVendas1510` (`realizado`, `meses`, `media`, `vista`) é a leitura única dessa base. Reenviar o mesmo arquivo não regrava nada (valores iguais) e dá o mesmo resultado ao centavo.
- **Bordas.** Planilha só com meios de pagamento (sem coluna de loja) segue como sempre: nada é tocado na base por loja. Acesso **sem permissão de edição do Ponto de Equilíbrio**: o FCX grava o histórico da rede e o relatório avisa que Gestão de Lojas, Declaração e P.E. **não** foram atualizados.

### 2 · Gestão de Lojas: Fat. Médio = soma do realizado ÷ nº exato de meses
Tabela principal e ficha da loja mostram `Fat. Médio` = soma do faturamento realizado de **todos os meses da base unificada** ÷ **quantidade exata de meses com faturamento da loja** (ex.: "11 mês(es) realizados", "01/2026 a 11/2026"; a loja sem fevereiro mostra 10; a que fechou em junho, 6). O valor é recalculado na hora da exibição (`Lojas.linhaLoja` / `Lojas.abaDados` recebem uma cópia da loja com a média da base) e também gravado no cadastro pelas importações. Loja **sem nenhum mês** na base mantém o valor digitado à mão.

### 3 · Declaração de Faturamento lê a base unificada
`Decl159UI.acc().realizado` passa a ler `BaseVendas1510.realizado`: todos os meses importados no FCX / P.E. aparecem (Jan/2026 a Nov/2026 = 11 linhas, na Matriz ou por CNPJ). O escopo **Empresa Matriz** consolida **todas as filiais ativas** do grupo e a janela mostra "**N/M unidades ativas consolidadas**" (ex.: 69/70).

### 4 · FCX › Parâmetro 2: dia sem venda no ano anterior = peso 0,00%
No botão **Gerar pelos dias da semana (curva real)** e na herança automática dos meses de Dez/2026 e 2027, antes de distribuir o peso pelo dia da semana o FCX consulta o histórico do **ano anterior** (`VEND156.diasZero(mês)`): a data calendário `DD/MM/(ano−1)` conta como **sem venda** quando (a) existe linha com venda total R$ 0,00 ou (b) **não existe nenhuma linha** e o mês do ano anterior tem venda em **pelo menos 80 % dos dias** (histórico "completo"), **desde que** a data esteja dentro do período importado **ou** seja **feriado nacional fixo** (01/01, 21/04, 01/05, 07/09, 12/10, 02/11, 15/11, 20/11, 25/12) — é o que zera `01/01/2027` quando a planilha real começa em `02/01/2026`. Esses dias ficam com **Peso % = 0,00 %** (meta prevista R$ 0) e o peso é **redistribuído proporcionalmente** aos demais (`pesosDoMesCal`: 6 casas, resíduo no maior dia, soma exata **100,00 %**). Mês do ano anterior incompleto, sem venda nenhuma ou sem histórico: nada é zerado. O aviso **"Calendário de 2026: 01/01 (sexta): …"** aparece no Parâmetro 2 (com "peso aplicado 0,00 %" ou "peso atual x % (editado)"); o peso do dia continua **editável** (loja que abra excepcionalmente) e o mês passa a "manual". O espelho do motor do painel (`VEND156.pesosDoMes` = `Vendas156.pesosDoMes`) **não mudou**: a regra mora em `pesosDoMesCal`.

### Suposições (leia)
1. A regra do calendário usa a **mesma data (DD/MM)** do ano anterior; feriados móveis (Carnaval, Sexta-feira Santa, Corpus Christi) só são zerados se a data coincidir. Planilha "por operação" não tem linha em dia de loja fechada, por isso a ausência de linha (com as proteções acima) também vale como "sem venda".
2. O upload no FCX **substitui** o valor loja × mês que já existia (o mesmo comportamento do Importar Vendas, que mostra "substituídos"); arquivo com mês parcial regrava o mês com o total parcial.
3. O modo "substituir tudo" do FCX vale só para o consolidado diário da rede; a base por loja é sempre mesclada por loja × mês.
4. "Baixar PDF" da Declaração segue dependendo da biblioteca de PDF por CDN (sem mudança).

### Testes e entrega
`tests/teste-sync-vendas-feriados-1510.mjs` (e2e: Chromium + servidor + Postgres + gabarito independente, 55 verificações com o arquivo real; 51 sem ele) e `tests/teste-motor-calendario-base-1510.mjs` (unidade, 31). Regressão completa: 39/39 suítes locais + 1 de unidade nova (31 ok); 14/14 de servidor (13 no grupo + `consulta-cnpj` reexecutada com as APIs simuladas, 15 ok); 14/14 e2e de navegador (inclui `vendas-156`, 57 ok, e `rateio-locadores-declaracao-159`, 81 ok); benchmark do Ponto de Equilíbrio (`e2e-pe-desempenho-156`, 17 verificações) intermitente nesta máquina — a v15.10 fechou 17/17 em 4 de 6 reexecuções isoladas e a v15.9, comparada nas mesmas condições, em 5 de 6; as falhas foram sempre o pior caso de um tempo (troca de ano 2026 ↔ 2027) acima de 150 ms, e uma execução logo após a carga da regressão também reprovou a checagem de identidade dos gráficos, sem reproduzir nas reexecuções. Pinos que mudam de propósito nesta versão e foram atualizados: hash do `fcx.html` e dos blocos autorizados, selo `v15.10` e `Recursos.num('v15.10')` (15 010 000 > 15 009 000).

## v15.9 · Múltiplos proprietários / locadores com rateio do aluguel (% ou R$) e Declaração de Faturamento oficial (Matriz consolidada ou por CNPJ); selo **v15.9**

**O que mudou.** Só o painel (`public/index.html`, em camadas novas ao final, **sem editar nenhum bloco antigo**) e testes. **Não há flag nova**, nenhuma migração SQL e a pasta `netlify/` não mudou. Regra de Ouro: `fcx.html` (md5 `d138d531…`), `contabilidade.html` (`a41642fb…`) e `contabilidade_v1391.html` (`ea73d20b…`) **idênticos byte a byte** à v15.8. Cada camada nova é ligada dentro de um `seguro()` (try/catch): se uma falhar, o painel continua o de sempre.

### 1 · Contratos de Locação e Outros: vários proprietários / beneficiários e rateio do aluguel
- **Cadastro.** O campo único *Locador* (e *CNPJ do locador*) do formulário do contrato (Módulo 3 › Contratos, e a ficha **Contrato e Aluguel** da Gestão de Lojas, que usa o mesmo formulário) dá lugar à lista **Proprietários / Beneficiários do aluguel** com **+ Adicionar proprietário** (até 30): cada linha tem *Nome / Razão Social*, *CPF / CNPJ* (validado), *Dados bancários / chave PIX* (opcional) e a forma de rateio do contrato. Ao adicionar, a linha nova já sugere o que falta para fechar 100 %.
- **Por percentual (%).** A pessoa informa o % de cada um (até 4 casas); a tela calcula o R$ de cada um e mostra a soma ("Soma: 100,00 % · fecha" em verde; "faltam 0,01 %" / "passam …" em vermelho). **Só salva se a soma for exatamente 100,00 %** (aviso "precisa fechar exatamente 100,00 %", janela fica aberta, nada vai ao banco).
- **Por valor (R$).** A pessoa informa o R$ de cada um; a tela calcula e grava o % equivalente. **Só salva se a soma for igual ao Aluguel Mínimo / Fixo Atual** ("precisa fechar o aluguel mínimo / fixo atual").
- **Sem erro de centavo.** Dinheiro em **centavos inteiros** e participação em **milionésimos de %** (inteiros); a divisão usa **maiores restos** (BigInt), então a soma dos R$ de todos os proprietários é **sempre exatamente** o aluguel (ex.: R$ 12.000,00 a 33,3333 / 33,3333 / 33,3334 %). O contrato guarda `proprietarios:[{nome,documento,pix,pct,valor}]` e `rateio_modo`; `locador` (nomes unidos por " / ") e `locador_cnpj` (documento do 1º) continuam gravados, então relatórios, IA de contratos e filtros antigos seguem funcionando.
- **Retrocompatibilidade.** Contrato antigo com um só `locador` abre como **um proprietário com 100 %** do aluguel (com o CNPJ do locador). Abrir não altera nada no banco; o contrato só ganha a lista `proprietarios` quando é salvo pelo formulário.
- **Propagação automática nos reajustes.** Em **qualquer** reajuste — botão **Recalcular** (IPCA, IGP-M ou % manual), **calculadora de reajuste da ficha da loja** ou **edição manual do valor do aluguel** — o % de cada proprietário é **preservado** e o R$ de cada um é **refeito** pelo novo aluguel (a soma bate com o centavo). Nos reajustes, a linha do **histórico de reajustes** ganha o detalhamento `rateio:[{nome,documento,pct,de,para}]`, exibido na janela *Recalcular* e na ficha da loja ("Rateio: Maria Souza 33,33 % · R$ … → R$ …"). Edição do aluguel que não é reajuste não cria linha de histórico.
- **Ficha da loja e projeção.** A ficha **Contrato e Aluguel** mostra "Proprietários / Locadores" com documento, % e R$ de cada um e a forma de rateio. A **Projeção de Ocupação** divide o **valor final do mês** entre os proprietários (nome · % · R$); o motor de aluguel acrescenta "Rateio entre proprietários: …" à observação da provisão no FCX e grava o detalhamento em `aluguel_projecoes/<mês>.rateio` (só quando muda). Contrato de um só proprietário não ganha linha de rateio.

### 2 · Gestão de Lojas › Cadastro de Lojas: "Emitir Declaração de Faturamento"
- **Botão** ao lado de "Resumo da rede" (exige ver Lojas **e** o Ponto de Equilíbrio, de onde saem os números). Abre uma janela com:
  - **Escopo** — *Empresa Matriz (consolidado)*: soma o faturamento mensal de **todas as lojas ativas** (a Matriz e as filiais; lojas inativas só se marcar "Incluir lojas inativas que faturaram no período"); ou *Por CNPJ*: lista os CNPJs únicos do cadastro (razão social · CNPJ · nº de lojas ativas; o da Matriz vem com "[Matriz]") e consolida **todas as lojas daquele CNPJ**. Sem nenhuma loja marcada como Matriz, a opção consolidada fica desabilitada com a orientação de onde marcar, e o "Por CNPJ" continua emitindo.
  - **Período** — últimos 12 meses (até o último mês fechado) ou ano-calendário (2026, etc.). Mês a mês, **valores realizados**; a **meta orçada** de meses ainda sem realizado (ex.: dezembro) só entra se a pessoa marcar a opção, e fica sinalizada **"(meta)\*"** com nota de rodapé. Meses sem faturamento apurado ficam de fora e o resumo avisa quais.
  - **Resumo ao vivo** (unidades, período, nº de meses, total e média) antes de gerar, e **assinaturas**: local, data, Sócio / Representante Legal (nome, CPF) e Contador Responsável (nome, CPF, CRC). Sócio-administrador e contador/CRC são **preenchidos automaticamente do Módulo Contábil** (QSA e CRC do CNPJ da Matriz) quando o servidor e a permissão existirem — o CPF do contador (que o cadastro não tem) fica para digitar; nada digitado é sobrescrito. Local, sócio e contador da última emissão são **lembrados** neste navegador.
- **De onde vêm os números.** O faturamento mensal já importado em *Importar Vendas / Ponto de Equilíbrio* (`pe_simulador` — exceto o que veio de simulação) e, na falta, o histórico `lojas_faturamento`; a meta vem do orçamento do Ponto de Equilíbrio. Totais somados em **centavos**, média = total ÷ meses com faturamento.
- **Documento A4 retrato** (prévia do painel + Imprimir / Baixar PDF): cabeçalho com **logotipo**, Razão Social, CNPJ, Inscrição Estadual e endereço da Matriz (ou da loja representante do CNPJ); título **DECLARAÇÃO DE FATURAMENTO**; texto formal (*"Declaramos, para os devidos fins comerciais e bancários…"*); tabela *Mês / Competência × Faturamento Bruto (R$)* com **Total Acumulado no Período** e **Média Mensal**; "Recife/PE, 9 de dezembro de 2026."; **bloco duplo de assinaturas lado a lado**. O layout foi compactado para **caber em 1 página** também no pior caso (12 meses + meta); em teste, o PDF de impressão (mídia `print`) sai com 1 página A4. Cada emissão é registrada na auditoria.
- Os erros aparecem na própria janela, que continua aberta: CPF inválido, CNPJ ou Razão Social ausentes na loja representante, nenhuma loja no escopo, sem faturamento no período e sem data de emissão.

### 3 · Testes
- **Novo `tests/teste-rateio-locadores-declaracao-159.mjs`** (55 verificações, Node): motores de rateio e de declaração contra gabaritos independentes (maiores restos, `%` e `R$`, reajuste IPCA/IGP-M/manual com % preservado, histórico, projeção, consolidação Matriz × CNPJ, meta, inativas, texto, logotipo e assinaturas); a sensibilidade dos testes foi conferida mutando o código (a mutação é detectada).
- **Novo `tests/e2e-rateio-locadores-declaracao-159.cjs`** (81 verificações, Node + Chromium + servidor local + PostgreSQL real; tudo conferido por **SELECT direto**): formulário com 3 proprietários, bloqueios de soma, contrato antigo, modo R$, **Recalcular IPCA / IGP-M / % manual com a API do Banco Central simulada** (gabarito próprio), calculadora da ficha, edição do aluguel, histórico, ficha da loja, Projeção de Ocupação, sincronização do FCX, **importação das vendas pelo importador real** (conferida ao centavo contra o gabarito das vendas diárias) e emissão da Declaração (Matriz 12 meses, CNPJ B com mês faltante, CNPJ C com inativa, ano 2026 com meta, Matriz + inativas + meta), conferindo o A4 renderizado (logotipo carregado, tabela, total, média, data por extenso, assinaturas lado a lado, 1 página no PDF de impressão), Módulo Contábil, valores lembrados, CPF inválido, permissões, "sem Matriz marcada" e **zero erros de console**. Esse teste achou um defeito real (a Declaração estourava para 2 páginas na impressão), já corrigido.
- Pinos de versão, de árvore e de contagem de botões atualizados nos testes antigos (`padronizacao-versao-v149`, `versoes-deploy-157`, `carga-modal-157`, `orcamento-2027-154`, `saidas-arquivos-reais-1522`, `economia-netlify-1410`: +3 ações de tela — "Emitir Declaração de Faturamento", "+ Adicionar proprietário" e "Remover proprietário"); nenhum bloco antigo do `index.html` foi editado.
- **Regressão:** 39 suítes locais, 13 com servidor e Postgres (a consulta de CNPJ roda com as APIs simuladas: 15 ok), 14 e2e em navegador real (os 13 da v15.8 + o novo `rateio-locadores-declaracao-159`, 81 ok) e o benchmark do Ponto de Equilíbrio (17 ok) — todas verdes no fim. Na 1ª passada: 6 testes antigos só travavam a string de versão ou a contagem de botões (ajustados para aceitar v15.9 / +3 ações), 3 e2e só travavam a string de versão (`saidas-v152`, `saidas-reais-1522`, `dfc-estresse-1541`), `dfc-saidas-unificado-152` falhou porque o banco estava sujo do meu e2e (193 ok em banco limpo), a consulta de CNPJ precisa do ambiente simulado, e dois testes de tempo (`ofx-conta-v151`: um quadro de 67 ms; benchmark do Ponto de Equilíbrio: troca de mês / de ano acima do limite em 2 de 4 rodadas) oscilam nesta máquina — `ofx-conta-v151` passou sozinho (15 ok) e o benchmark fechou 17 ok nas outras 2 rodadas (cada falha foi em uma métrica diferente); **a mesma oscilação ocorre na v15.8** (controle com o painel da v15.8 na mesma máquina: 1 de 3 rodadas falhou em 1 métrica), então não indica regressão (a v15.9 não toca o Ponto de Equilíbrio).

### Premissas a confirmar
- "Consolidado da Matriz" = **todas as lojas ativas do cadastro** (a Matriz marcada + filiais), não um subconjunto por grupo; inativas só por opção.
- Faturamento = o do Ponto de Equilíbrio (importado ou informado) e, na falta, o histórico de *Importar Vendas*; meses sem valor não entram (com aviso); meta só por opção, sinalizada.
- O botão exige **Lojas · ver** e **Ponto de Equilíbrio · ver**. A ficha individual da loja não ganhou o botão (fica na lista do Cadastro de Lojas).
- O cadastro de **Locatários / Locadores** (`partes_contratuais`) não foi integrado: os proprietários são digitados no contrato (nome, CPF/CNPJ, PIX).
- A lista `proprietarios` só passa a existir no contrato quando ele é **salvo pelo formulário**; antes disso, o contrato antigo é tratado como um proprietário com 100 %.
- Preenchimento automático de sócio / contador só com o servidor Netlify e a permissão do Módulo Contábil; sem isso, os campos ficam em branco e editáveis.
- "Baixar PDF" usa o gerador de PDF do painel (bibliotecas por CDN), que **não pôde ser exercitado neste ambiente de teste**; o caminho validado foi o de impressão em A4 (mídia `print`), igual ao dos demais documentos.

## v15.8 · Hotfix crítico: Regras de Taxa Contratuais (contratos, vigências de antecipação, MDR por bandeira e Aluguel de POS) gravam de verdade, com confirmação do banco; Empresa / CNPJ só de empresas cadastradas; selo **v15.8**

**O problema em produção.** No cadastro de Adquirentes (Auditoria de Adquirentes › Regras de Taxa Contratuais) a pessoa salvava um contrato (por exemplo, SAFRAPAY), a edição fechava, o aviso passava e, ao reabrir ou recarregar, o dado não estava lá. Três causas reais, todas reproduzidas em teste: (1) a **única prova de gravação era um aviso rápido (toast)** — nada garantia que o banco tinha confirmado; (2) o contrato era salvo em **duas gravações separadas** (contrato e vigências) a partir de uma cópia em cache, então uma falha no meio ou um cache antigo deixava o contrato incompleto; (3) a **Empresa / CNPJ aceitava nome solto** (`safrapay`) e, nos contratos antigos, o campo vinha **vazio e travado** ("sem CNPJ no cadastro"), de modo que o contrato não podia ser corrigido nem enxergado pela Conciliação de Cartões por Contrato / CNPJ. Além disso, quem tinha só a permissão "Regras de taxa" recebia **403** do servidor ao salvar **Aluguel de POS** e **Empresas** (documentos de `config`, que eram só do Master).

**O que mudou.** Código do painel (`public/index.html`, em camadas novas ao final, sem editar bloco antigo), do servidor (`netlify/lib/adq-1414.mjs`, `netlify/lib/permissoes.mjs`) e testes. **Não há flag nova** e nenhuma migração SQL: a correção vale sempre. Regra de Ouro: `fcx.html` (md5 `d138d531…`), `contabilidade.html` (`a41642fb…`) e `contabilidade_v1391.html` (`ea73d20b…`) **idênticos byte a byte**.

### 1 · Persistência real, síncrona e com feedback (janela de carga)
- Criar, editar e remover **contrato**; salvar **regra de MDR por bandeira** (com vigências de antecipação); alternar **100 % antecipado**; remover **regra**; salvar e remover **Aluguel de POS** passam por `PainelCargaModal` (cronômetro): a janela mostra "em curso" e **só vira "✅ Operação Concluída" depois de o banco ter gravado e de o painel ter lido de volta** o que ficou no Postgres e conferido campo a campo (adquirente, empresa, conta, observação, ativo, vigências). O resumo diz o que foi conferido, e a janela **não fecha sozinha**: só o **OK** encerra.
- A leitura de confirmação usa um caminho novo (`lerAgora`, no `NetlifyAdapter` e no `PrefixAdapter`) que **lê direto do servidor**, sem esperar a fila de gravações e sem cache.
- Falhou (HTTP diferente de 200, validação do servidor ou leitura de volta que não confere)? A janela mostra **"❌ Falha na Operação" com o motivo exato do servidor**, a **janela de edição NÃO fecha** e o mesmo texto fica **fixo** dentro dela (não some como o toast); fechar a janela de falha não apaga o erro nem fecha a edição. Nada é dado como salvo.
- O contrato passa a ser gravado em **uma única gravação** (contrato + vigências), partindo do documento lido do banco (não do cache), para não misturar versões.

### 2 · Empresa / CNPJ do contrato
- O seletor lista **só as Empresas cadastradas** (Razão Social / CNPJ: Resilienza, Mar Aberto, Esposende Matriz, Esposende Card…), nunca um nome solto.
- **Contratos antigos** com empresa que não existe no cadastro aparecem marcados ("empresa não cadastrada · Corrigir") e, ao editar, a Empresa / CNPJ vem **liberada** com um aviso; se houver lote importado com CNPJ, a empresa oficial é **sugerida pelo CNPJ do lote** (a pessoa confere antes de salvar). Ao salvar, o contrato é **migrado**: grava o contrato oficial, leva junto os **lotes** cujo CNPJ confere e as **regras de taxa da mesma adquirente** (se houver conflito, mantém a existente e avisa) e **encerra o vínculo antigo** (`ativo:false`, `migradoPara`). A migração é retomável (`migradoDe`) se for interrompida.
- A **Conciliação de Cartões (por Contrato / CNPJ)** lê o mesmo `adq_contratos`: a SAFRAPAY aparece pronta para importar no seletor (contrato ativo, empresa com CNPJ válido, conta cadastrada).
- **Servidor estrito** (`erroEmpresaContrato`): contrato **ativo** com Empresa / CNPJ que não está no cadastro de Empresas, ou cuja empresa não tem CNPJ válido, é recusado com **422** e mensagem clara. Encerrar/remover (`ativo:false`) nunca depende de conta nem de empresa.

### 3 · Auditoria das rotas (`adq_contratos`, `adq_taxas`, `empresas`)
- `gravar` é **UPSERT** (`ON CONFLICT (caminho) DO UPDATE`), último a gravar vence: INSERT e UPDATE são a mesma rota e não há perda por "já existe". Não há camada de conversão snake_case ↔ camelCase: os documentos são `jsonb` e guardam exatamente os nomes que o painel envia (o jsonb só **reordena as chaves**, e o teste compara de forma canônica).
- Lote em `/api/lote`: cada operação roda num SAVEPOINT e o HTTP é 200 mesmo quando uma operação falha — o erro vem em `{ok:false,status,erro}` por operação. A fila do painel já repassava esse erro; o que mudou é que a janela de carga agora o mostra **com o motivo exato** e mantém a edição aberta.
- Permissões: `adq_contratos` e `adq_taxas` já eram "ver / Regras de taxa". `config/pos_aluguel` e `config/empresas` (dentro de `config`, só Master) ganharam **exceção por documento** (`DOCS_MATRIZ`): ver = "Adquirentes · ver", gravar = "Regras de taxa". **O resto de `config` continua só do Master** e a **exclusão desses documentos continua só do Master**.

### 4 · Testes
- **Novo `tests/e2e-contratos-adquirentes-158.cjs`** (Node + Chromium + Postgres real, 38 verificações): cria SAFRAPAY ligada a Empresa / CNPJ + Conta Bancária (OFX), duas vigências de antecipação, regra de MDR por bandeira e Aluguel de POS; confere cada gravação por **SELECT direto**; faz `page.reload()` e prova que tudo persiste; confere que a Conciliação de Cartões enxerga o contrato; migra contratos antigos (`safrapay` solto) com lote e regra; simula 422, 403 e leitura de volta divergente (a edição não fecha, nada é dado como salvo); remoções persistem após reload; nenhum erro de JavaScript.
- `tests/teste-conciliacao-adquirentes-cnpj-1414.mjs` ganhou 6 verificações do servidor (empresa solta, `ativo:false`, ACL de `pos_aluguel`/`empresas`, resto de `config` e exclusão só do Master).
- Pinos de versão e de árvore atualizados nos testes antigos (`padronizacao-versao-v149`, `v14192-melhorias`, `versoes-deploy-157`, `carga-modal-157`, `orcamento-2027-154`, `saidas-arquivos-reais-1522` e os e2e `saidas-v152`, `saidas-reais-1522`, `estresse-v151`, `dfc-estresse-1541`); nenhum bloco antigo do `index.html` foi editado (os testes que fixam o hash de blocos continuam passando).
- **Regressão:** 38 suítes locais, 13 com servidor e Postgres (a consulta de CNPJ roda com o ambiente simulado dela: 15 ok) e 13 e2e em navegador real, mais o benchmark do Ponto de Equilíbrio (17 ok) — **todas verdes no fim**. Na primeira passada completa apareceram falhas que NÃO eram da correção: 7 testes antigos (3 locais e 4 e2e) só fixavam a string de versão (v15.4/v15.7) e foram ajustados para aceitar a v15.8; dois e2e de tempo de quadro (`estresse-v151`, `ofx-conta-v151`) estouraram porque eu rodava outra tarefa na máquina e passaram quando reexecutados sozinhos (14 e 15 ok); e a consulta de CNPJ falhou por rodar sem as APIs simuladas. Novos: e2e `contratos-adquirentes-158` (38) e 6 verificações do servidor em `teste-conciliacao-adquirentes-cnpj-1414` (130 no total).

### Premissas a confirmar
- Sem flag: a correção vale para todos os ambientes assim que o painel for publicado; o servidor (`netlify/`) precisa ser implantado junto para a validação 422 e para a exceção de permissão do Aluguel de POS / Empresas.
- A migração de contratos antigos exige que a pessoa **escolha** a empresa (só sugere pelo CNPJ do lote, nunca grava sozinha); regras de taxa da mesma adquirente vão junto; lotes só se o CNPJ conferir.
- A janela de resultado fica aberta até o OK (também para o sucesso), para que a confirmação nunca passe despercebida.

## v15.7 · Versões dos Ambientes sincronizadas com o código, Importar Vendas pelo total do dia com projeção automática de 2027 e janela única de carga com cronômetro; selo **v15.7**

**Três pedidos, uma versão.** (1) A tabela **"Versões dos Ambientes"** (Configurações) passava a mostrar uma versão antiga depois de um deploy. (2) O **Importar Vendas do FCX** precisava aceitar arquivos com **uma coluna de total** (`VALOR`, `VENDA`, `VENDAS`, `TOTAL`, `FATURAMENTO`) e **várias lojas na mesma data**, somar por `DATA VENDA`, distribuir pelos meios de pagamento e já deixar **Dez/26 e 2027** prontos. (3) Toda carga, importação ou recálculo em lote passa a abrir **uma só janela centralizada**, com cronômetro, que só diz "concluída" quando tudo foi gravado na nuvem.

**O que mudou.** Só front-end e testes: `public/index.html` (selo, sincronização das versões, `PainelCargaModal`), `public/fcx.html` (motor `VEND157`, `importSalesFile`, projeção 2027, `PainelCargaModal`) e os testes. **`netlify/` não mudou** (nenhuma função, nenhuma migração, nenhuma variável de ambiente), e **não há flag nova**: a janela de carga vale sempre. Regra de Ouro: `contabilidade.html` (md5 `a41642fb…`) e `contabilidade_v1391.html` (`ea73d20b…`) **idênticos byte a byte**. No `fcx.html` (exceção autorizada no pedido) a mexida ficou restrita a `importSalesFile`, à projeção 2027 (`VEND157`, `aplicarVendas156`), a **uma linha** em `buildCashBook` (a composição de Dez/26 e 2027 nunca fica zerada) e à janela de carga.

### 1 · "Versões dos Ambientes" acompanham o código
- Ao abrir o painel, se a versão do código (`BUILD`, **v15.7**) for **maior** que a gravada no registro do ambiente em uso, o próprio painel **atualiza esse registro** e a linha passa a mostrar **"atualizado via deploy · v15.7"**. A **data da última liberação formal é mantida** (a sincronização não finge uma liberação).
- **"Liberar Versão em Produção"** passa a levar **todos os ambientes** (Produção, Homologação e os demais da lista) para **v15.7**.
- Cada site sincroniza **o próprio banco**: o Falco e a homologação atualizam o registro deles na primeira abertura depois do deploy.
- Teste: `tests/teste-versoes-deploy-157.mjs` (**32 verificações**).

### 2 · Importar Vendas pelo total do dia (FCX) e projeção automática de 2027
- **Colunas.** O arquivo pode trazer os meios de pagamento (como sempre) **ou** uma coluna de total (prioridade: `VALOR` › `VENDA` › `VENDAS` › `TOTAL` › `FATURAMENTO`; aceita número ou texto `R$ 1.234,56`) e, opcionalmente, uma coluna de loja (`FILIAL`, `LOJA`…). **Várias linhas na mesma data (várias lojas) são somadas por `DATA VENDA`**, em **centavos** (sem deriva).
- **Distribuição pelos meios.** O total do dia é repartido pela composição do mês pelo método dos **maiores restos**: a soma dos meios é **exatamente** o total do dia, ao centavo. Ordem para achar a composição: **1)** participações do mês em *Meios de Pagamento* › **2)** histórico real do próprio mês › **3)** mesmo mês do ano anterior › **4)** último mês anterior com composição (e, só se nenhum anterior tiver, o mais próximo depois) › **5)** meio padrão **Dinheiro 100%**. Linhas derivadas ficam marcadas (`dist157`): reimportar o mesmo arquivo dá o mesmo resultado, e linhas com meios informados à mão ou por arquivo nunca são sobrescritas.
- **"Total de vendas" real.** Com `VendasPorOperação.xlsx` (18.949 linhas · 333 dias, 02/01 a 30/11/2026) o total é **R$ 334.730.076,06**, igual ao do arquivo, e a venda da rede por dia (`vendaRede`) também é gravada.
- **Projeção automática de Dez/2026 e 2027** (`VEND157.prepararTodos`, roda ao importar e ao aplicar a carga do painel):
  - **Pesos diários:** curva do **mesmo mês de 2026** por dia da semana (`curvaMes`); sem os 7 dias da semana no mês de referência, usa a curva geral da rede. Cada mês fecha em **100%**.
  - **Meta comercial de 2027:** base de 2026 do mês equivalente (realizado; mês parcial no fim do arquivo é completado pela curva da semana; Dez/26 usa a **meta orçada**) × **(1 + "% Crescimento" do Ponto de Equilíbrio)**.
  - **Meios de pagamento / Fluxo de Caixa:** cada mês projetado recebe a composição (ordem acima) e o fluxo de caixa de 2027 passa a ter lançamentos por meio de pagamento.
  - **Edição manual vence a automática:** cada mês guarda marcas `monthMeta[mk].auto157` (`pesos`, `meta`). Se o usuário editar pesos ou meta à mão, a marca cai e as próximas importações **não sobrescrevem**.
- Testes: `tests/teste-vendas-total-157.mjs` (**59 verificações**: colunas, soma por data, maiores restos, ordem de composição, projeção, edição manual) e o e2e com o arquivo real dentro de `tests/e2e-carga-modal-157.cjs`.

### 3 · `PainelCargaModal`: uma janela para toda carga
- **Componente único** (`window.PainelCargaModal`), igual em `index.html` e `fcx.html`. Cobre **upload, importação, carga e recálculo em lote** (planilhas, OFX, CSV, JSON, cargas do Ponto de Equilíbrio, FCX, Conciliação, DFC etc.): escolheu o arquivo em qualquer tela, a janela abre.
- **Durante:** janela centralizada com **spinner, etapa atual e cronômetro ao vivo** (`00:01s`, `00:02s`…).
- **Fim com sucesso:** quando o processamento **e** a gravação na nuvem terminaram, vira **"✅ Operação Concluída"**, com **tempo total** e **resumo objetivo** (ex.: "18.949 linhas lidas · 333 dias gravados · R$ 334.730.076,06"). **Não fecha sozinha**; o botão **OK** fica em destaque e com o foco. A crítica completa continua disponível em **"Ver detalhes da carga"**.
- **Fim com erro:** **"❌ Falha na Operação"**, com o motivo claro e o botão **Fechar** (o `OK` não aparece).
- **"Concluída" só depois de gravar:** o painel espera as gravações pendentes (`Sync`) e o FCX espera `persistAll` e o `storage`; no FCX o histórico e a projeção 2027 já estão no Postgres no instante do aviso. Espera máxima de **120 s** pela confirmação da nuvem (depois disso a janela avisa em vez de ficar presa).
- A crítica de **leitura** (prévia "nada foi gravado ainda") segue como antes (flag `gestao_v1399`); o **desfecho** vale sempre. Janela aberta ao escolher o arquivo e esquecida fecha sozinha após **60 s** ociosa.
- Testes: `tests/teste-carga-modal-157.mjs` (**74 verificações**, relógio simulado) e `tests/e2e-carga-modal-157.cjs` (**30 verificações**, Chromium + servidor + Postgres + o arquivo real: cronômetro avançando, "Concluída" só com tudo no banco, total ao centavo, projeção 2027, OK em destaque, falha com `Fechar`).

### Testes novos / atualizados
- Novos: `teste-versoes-deploy-157` (32), `teste-vendas-total-157` (59), `teste-carga-modal-157` (74) e `e2e-carga-modal-157` (30).
- `tests/e2e-vendas-156.cjs` agora com **57 verificações** (as 55 anteriores + o desfecho "Operação Concluída" da carga inicial + a distribuição dos 333 dias pelos meios) e adaptado ao modal novo (a crítica abre por "Ver detalhes da carga").
- Os testes que fixam selo, hash do `fcx.html`, contagem de botões e afins foram atualizados para a v15.7, com a justificativa em cada um; a bandeira de teste `__QA_MODAL_AUTO_OK` fecha sozinha a janela de desfecho nos testes antigos que não tratam o modal.
- **Regressão completa:** 38 suítes locais, 13 com servidor e Postgres (a consulta de CNPJ roda com o ambiente simulado dela) e 13 e2e em navegador real (inclui o desempenho do PE, 17 ok, e o de estresse da DFC) — **todas verdes**.

### Premissas assumidas (decisões a confirmar)
1. **Meio padrão:** sem nenhuma composição conhecida em lugar nenhum, a venda vai para **Dinheiro 100%** (primeiro do catálogo, sem taxa).
2. **% Crescimento de 2027:** vem do Ponto de Equilíbrio (`PontoEquilibrio.cresc156('')`, global); sem o painel disponível vale **0%**.
3. **Mês parcial:** se um arquivo parar no meio de um mês, a base de 2027 completa esse mês pela curva da semana (o painel mostra a fonte da base em cada mês).
4. **Só Dez/26 e os 12 meses de 2027** são preparados automaticamente; meses de 2026 já realizados não são tocados.
5. **O arquivo real tem 333 dias** (02/01 a 30/11/2026); o exemplo do pedido falava em 334.
6. **Sincronização das versões:** cada site (Produção, Falco, homologação) atualiza o **próprio** banco na primeira abertura depois do deploy.
7. **A janela de carga vale sempre** (sem flag). A crítica de leitura continua dependendo de `gestao_v1399`.
8. No FCX (que roda num iframe) a janela aparece dentro do próprio FCX; a crítica completa abre no painel por "Ver detalhes da carga".

## v15.6 · Ponto de Equilíbrio abaixo de 100 ms, importador unificado de vendas, Meta de Dez/26, Fechamento projetado 2026, projeção 2027 e 13º aluguel de Shopping; selo **v15.6**

**Cinco pedidos, uma versão.** (1) O **Ponto de Equilíbrio** (PE) precisava responder em **menos de 100 ms** em cada interação. (2) Um **importador unificado de vendas** (diário *e* mensal) que alimenta de uma vez o PE/cadastro de lojas e o FCX, com a carga inicial (`VendasPorOperação.xlsx`) já embutida no painel. (3) **Fechamento projetado 2026** (Realizado até nov/26 + Meta orçada de dez/26) e **projeção 2027** com crescimento global e por loja. (4) **13º aluguel das lojas de Shopping** (competência × caixa). (5) Validação e entrega.

**O que mudou.** Só front-end e testes: `public/index.html` (selo, motor do PE, importador, painel de fechamento, 13º), `public/fcx.html` (curva de vendas por dia da semana, pesos diários, 13º no Orçamento de Caixa 2027) e os testes. **`netlify/` não mudou** (nenhuma função, nenhuma migração, nenhuma variável de ambiente). Regra de Ouro: `contabilidade.html` (md5 `a41642fb…`) e `contabilidade_v1391.html` (`ea73d20b…`) **idênticos byte a byte**.

### 1 · Ponto de Equilíbrio em menos de 100 ms
Cenário de carga do teste: **69 lojas ativas × 12 meses, ~1.500 colaboradores, 30 documentos de folha, 69 históricos de faturamento**, todos os recursos liberados (Produção depois de "Liberar versão"). Medição dentro da página, do clique até a pintura concluída (dois `requestAnimationFrame`), com cliques reais.

| Interação (cliques reais) | Amostras | Mediana | Pior caso |
|---|---:|---:|---:|
| Abertura da tela, fria (motor sem memória) | 5 | 71,1 ms | 95,3 ms |
| Abertura da tela, quente | 5 | 62,6 ms | 84,1 ms |
| Troca de mês (jan…dez) | 48 | 75,5 ms | 102,1 ms |
| Por mês ⇄ Por semestre / troca de semestre | 16 | 76,0 a 81,7 ms | 92,8 ms |
| Filtro "Por loja" | 12 | 53,6 ms | 74,4 ms |
| Chave de visão (Globais × Mensais) | 8 | 57,0 ms | 88,9 ms |
| Digitar um parâmetro global | 12 | 23,4 ms | 43,9 ms |
| Abrir/fechar seção | 16 | 38,5 ms | 67,5 ms |
| Troca de ano (2026 ⇄ 2027) | 6 | 93,8 ms | 125,7 ms |

Critério do teste: **mediana < 100 ms e pior caso < 150 ms** em cada linha. A 1ª abertura da sessão (JIT do navegador e Chart.js a frio, custo único) mediu 75 ms. Em execuções repetidas na mesma VM de 2 núcleos, as medianas variaram em torno de ±20 ms (a troca de ano ficou entre 68 e 94 ms; a abertura fria, entre 60 e 105 ms), por isso a abertura fria agora usa 5 amostras em vez de 3.

Como: (a) **memória de cálculo por chave** (`memo`/`memoMapa`: folha, ocupação, utilidades, projeção, rateio, mês e consolidado só recalculam quando muda algum insumo; agora com **2 posições**, então voltar de 2027 para 2026 reaproveita o que já foi calculado); (b) **tabela virtual** (`VTabela`: só as linhas visíveis ficam no DOM; ordenar e exportar usam todas as linhas; a altura da linha é medida uma vez por sessão); (c) **os 4 gráficos são os mesmos objetos Chart.js** (só o de custos muda de forma entre Rede e loja); (d) o DOM das seções só é reescrito quando o HTML muda; (e) a projeção de 2027 de cada loja é calculada **uma vez** (antes, 12 vezes, uma por mês, na base do rateio). Resultados numéricos idênticos.

### 2 · Importador unificado de vendas (diário + mensal)
Um só botão — **Importar Vendas**, no Ponto de Equilíbrio — aceita **1 ou 2 arquivos de uma vez** e reconhece o formato pelo cabeçalho: **diário por loja** (`VendasPorOperação.xlsx`: 18.949 linhas, 02/01–30/11/2026), **metas de um mês** (`Metas_12-26.xlsx`, com a competência inferida do nome do arquivo ou escolhida na tela) e o **mensal antigo** (Código da Loja + Faturamento Realizado, que segue no fluxo de rascunho de sempre). Agregação em **centavos** (sem deriva), valores `pt-BR`/`en`/parênteses, datas como texto, `Date` ou série do Excel; **prévia com crítica antes de gravar** (linhas inválidas, negativas, zeradas, repetidas, TIPO LOJA conflitante, cabeçalho desconhecido) e **reimportação idempotente** (valores idênticos não são regravados). **As linhas diárias não são guardadas**: só os totais por loja × mês e por data da rede.

| Destino | O que recebe |
|---|---|
| PE / cadastro de lojas | faturamento **mensal** por loja (`lojas_faturamento`), `TIPO LOJA` e **faturamento médio** da loja |
| `pe_simulador/2026` | `fat` (realizado) e `meta` (orçada) por loja e mês |
| FCX | `salesHistory` (venda da rede **por dia**, `vendaRede`), `monthMeta['2026-12']` (meta comercial de dezembro) e **pesos diários** de dez/26 a dez/27 que somam **100%**, calculados da **curva real por dia da semana** |

**Carga inicial embutida** (`VENDAS156_CARGA`): o painel já abre com os dados dos dois arquivos, aplicáveis por "prévia → aplicar" sem precisar do arquivo. Números do arquivo real (conferidos de forma independente): **R$ 334.730.076,06 · 69 lojas · 333 dias · tipos 36/26/7 · Meta Dez/26 R$ 84.460.000,00 em 67 lojas** (as lojas 17, 52, 62 e 65 não têm meta).

### 3 · Fechamento projetado 2026 e projeção 2027
Painel **"Fechamento projetado 2026"** no PE: **Realizado (jan–nov) R$ 334.730.076,06 + Meta de Dez/26 R$ 84.460.000,00 = R$ 419.190.076,06**, com dez/26 rotulado **"Dez/26: Meta orçada"**; mostra o total das lojas ativas e o de todas (inclui inativas e sem cadastro). Em **2027**, cada loja projeta **o mesmo mês do fechamento × (1 + crescimento)**: campo global **"% Crescimento Faturamento Bruto (vs. Realizado/Fechamento 2026)"** e **override por loja**; vale loja › global › 0%. A projeção entra no faturamento do PE de 2027 (origem `Projeção`), na base do rateio e nos cartões; salva e recarrega.

### 4 · 13º aluguel das lojas de Shopping
- **Competência (PE / DRE):** dezembro paga o aluguel **em dobro** (2×), só em **loja de Shopping** (`tipo` SHOPPING/SHOP/MALL do cadastro; o tipo do cadastro vence o nome do centro de custo) e **só o aluguel** (condomínio, fundo de promoção e depósito não dobram). Loja de rua e os outros meses não mudam.
- **Caixa (FCX Orçamento de Caixa 2027, Fluxo e PE financeiro):** dezembro é normal e o 13º **sai em janeiro do ano seguinte** (dez/2026 → **jan/2027**); o de dez/2027 só sai em jan/2028 (fora de 2027). Usa o aluguel-base de dezembro do ano anterior (com o reajuste que valia lá).
- Chave **Competência × Caixa** na tela do PE (`#peVisaoAlu`); etiqueta **"Inclui 13º Aluguel (Shopping)"** nas linhas afetadas (PE, Orçamento de Caixa e Motor de Aluguel); contrato que começa depois de dez/2026 não gera 13º em jan/2027.

### Testes novos / atualizados
- `tests/teste-vendas-156.mjs` (**45 verificações**): motor do importador (sintético e arquivos reais), curva semanal, pesos que fecham 100,000000%, fechamento e projeção.
- `tests/teste-aluguel13-156.mjs` (**30 verificações**): 13º em competência e em caixa, reajuste, etiqueta, contrato novo, tipo do cadastro × centro de custo.
- `tests/e2e-vendas-156.cjs` (**55 verificações**, Chromium + servidor + Postgres + os dois arquivos reais, conferido contra um gabarito calculado por laço simples): carga inicial, histórico por loja × mês, cadastro, `pe_simulador`, FCX, painel de fechamento (R$ 419.190.076,06), projeção 2027 global e por loja, reimportação idempotente, metas, formato antigo, cabeçalho desconhecido.
- `tests/e2e-pe-desempenho-156.cjs` (**17 verificações**, Chromium + servidor + Postgres, 69 lojas): medianas e pior caso de cada interação, gráficos nunca recriados, motor memorizado, sem erro de console.
- Os testes que fixam selo, hash do `fcx.html`, contagem de botões e afins foram atualizados para a v15.6 (com a justificativa em cada um).

### Premissas assumidas (decisões a confirmar)
1. **13º aluguel:** a base do 13º é o **aluguel mínimo vigente** do contrato; só o aluguel dobra; Shopping é definido pelo `tipo` do cadastro (SHOPPING/SHOP/MALL).
2. **Meta de dezembro:** a meta orçada de dez/26 fecha o ano de 2026; **lojas sem meta** (17, 52, 62, 65) ficam sem dezembro; a loja **25 não tem cadastro** e entra só no fechamento de todas as lojas (não no das ativas); **2 vendas negativas e 2 zeradas** do arquivo foram mantidas na soma (como vieram).
3. **Crescimento 2027:** padrão **0%** até alguém preencher (global ou por loja); a projeção usa o mesmo mês de 2026 (dez/26 = meta orçada).
4. **Pesos diários do FCX** usam a curva real por dia da semana da própria rede (jan–nov/2026).
5. **Medições de desempenho** foram feitas em Chromium headless numa VM de 2 núcleos, sem GPU: em hardware comum devem ser iguais ou melhores.

## v15.5 · Grade editável 2027 redesenhada (planilha executiva compacta) e leitura de contratos e apólices por IA em Produção; selo **v15.5**

**Dois pedidos, uma versão.** (1) A **Grade editável 2027** do Orçamento de Caixa (FCX › Gerenciar dados › Orçamento de Caixa) estava quebrada na tela: `CONTA CONTÁBIL` e `CENTRO DE CUSTO` passavam por cima de `JAN/27` e `FEV/27`, as células dos meses quebravam em várias linhas, os valores saíam sem milhar (`27000`) e os controles de linha ficavam empilhados. (2) Em Produção, `Contratos › Novo documento` mostrava **"Leitura por IA indisponível neste acesso"** mesmo com a chave configurada: a leitura só existia dentro do claude.ai (capacidade `sample`, que o Netlify nunca teve) e a tela de chave não era lida por quem edita contratos.

**O que mudou.** `public/fcx.html` (só a grade; o motor `ORC154`, a gravação e a sincronização com FCX › Saídas **não mudam**), `public/index.html` (selo, leitor de IA, tela de Integrações) e o backend: **1 função nova** (`netlify/functions/ia-ler-documento.mjs`) e **3 módulos novos** em `netlify/lib` (`ia-leitor.mjs`, `ia-prompts.mjs`, `integracoes.mjs`), mais ajustes em `documentos.mjs`, `backup-nuvem.mjs` e `backup-escopo-1413.mjs`. **Nenhuma migração**; a única variável de ambiente nova é **opcional** (veja abaixo). Regra de Ouro: `contabilidade.html` (md5 `a41642fb…`) e `contabilidade_v1391.html` (`ea73d20b…`) **idênticos byte a byte**.

### 1 · Grade editável 2027

| Item | Como ficou |
|---|---|
| Linha | **uma linha por Conta × Centro**, `white-space: nowrap`, altura fixa de **44 px** (medida: 44,0 px em todas as linhas), `table-layout: fixed` |
| Colunas fixas à esquerda | `Conta Contábil` (240 px, `position: sticky; left: 0`) e `Centro de Custo` (168 px, `left: 240px`), **fundo opaco** (`#FFFFFF` nas linhas, `#F4F5FA` no cabeçalho e nos totais) e sombra `2px 0 6px rgba(0,0,0,.06)`: nenhum texto aparece por baixo de `JAN/27` e `FEV/27` |
| Conta Contábil | código + nome numa linha, tooltip com o texto completo (e a regra: Obras/Acordo/Aluguel), **selo discreto da origem** ao lado (`Base`, `Contrato`, `FCX`, `Manual`, `Regra`; "+" quando a linha mistura origens; o detalhe por mês fica no tooltip do selo), `!` quando não há contrato ativo e `ⓘ` com a nota do motor |
| Meses | `JAN/27` … `DEZ/27` com **118 px** cada, campo numérico à direita no padrão brasileiro (`27.000`, `1.234.567,89`); no foco o campo mostra o valor cru (`27000`) e aceita `27.000,50`, `R$ 1.500` e `1.5` (decimal); valor negativo ou texto é recusado com aviso; **borda dourada só na célula editada manualmente**; **tooltip com a origem detalhada**, por exemplo `Contrato + Reajuste · 304 - MAR ABERTO`; Enter/↓/↑ navegam entre linhas, Esc desfaz a digitação; só grava (e trava a célula) se o valor mudou |
| Total 2027 | fixo à direita (`position: sticky; right: 92px`), fundo `#F8F9FC`, negrito |
| Ações | 92 px, fixa à direita (`right: 0`): **`%`** abre um popover pequeno (campo + Aplicar; Enter aplica, Esc fecha) e **`↺`** reseta a linha para o valor sugerido; no cabeçalho de cada mês, o `%` aplica a coluna (com a confirmação de sempre) |
| Total do filtro | **uma única linha** `position: sticky; bottom: 0`, alinhada coluna a coluna com o cabeçalho |
| Barra de ferramentas | **Compacta · 1 linha/conta** × **Agrupada por Grupo Contábil** (cabeçalhos recolhíveis com subtotal e nº de linhas, "Recolher/Expandir grupos"; os subtotais acompanham as edições na hora e a rolagem é preservada) e **Exportar Grade 2027 · Excel / PDF** |
| Exportação | sempre as **linhas do filtro atual** (todas, não só a página), na visão escolhida. **Excel**: `orcamento_caixa_2027_grade_AAAA-MM-DD.xlsx`, aba `Grade 2027`, números como número (`#,##0.00`), linhas de subtotal por grupo na visão agrupada e linha de total. **PDF**: documento A4 paisagem (cabeçalho repetido a cada página, valores arredondados ao real) aberto na impressão do navegador, pelo mesmo caminho do Recebível Diário |

Os grupos contábeis seguem as mesmas regras por prefixo do código usadas no Painel Analítico (Mercadorias, Pessoal & encargos, Ocupação, Parcelamentos fiscais, Obras & investimentos, Serviços & TI, Marketing e Outros).

### 2 · Leitura de contratos e apólices por IA em Produção (Netlify)

**Fluxo.** O navegador extrai o texto do PDF (PDF.js; PDF digitalizado vai como até 4 imagens JPEG) e envia para **`POST /api/ia-ler-documento`** com apenas o `tipo` (`contrato`, `apolice`, `contrato-resumo` ou `apolice-resumo`) e o texto. Os **prompts moram no servidor** (`netlify/lib/ia-prompts.mjs`, idênticos aos do painel). A função chama a **Anthropic (Claude)** ou a **OpenAI** e devolve o JSON; a chave **nunca** vai para o navegador.

**Qual chave é usada (nesta ordem).** 1º a configuração salva em **Configurações · Integrações** (documento `config/integracoes`: provedor + chave + modelo); 2º as variáveis de ambiente do site no Netlify: `ANTHROPIC_API_KEY` ou `OPENAI_API_KEY` (e, opcionais, `IA_PROVEDOR` quando as duas existem, `IA_MODELO`, `ANTHROPIC_MODEL`, `OPENAI_MODEL`, `IA_TIMEOUT_MS`). Modelos padrão: `claude-sonnet-5-5` e `gpt-4.1`.

**Quem pode usar.** Qualquer usuário com `lojas.contratos.editar`, `lojas.contrato.editar` ou `ia.resumo` (Master tem todas), **sem precisar ler a tabela de integrações**. Só o **Master** salva, testa e remove a chave. Limite local de 20 leituras a cada 5 minutos por sessão; texto de até 300.000 caracteres.

**Códigos de resposta.** 400 entrada inválida · 401 sem sessão · 403 sem permissão · 413 grande demais · 429 limite (local ou do provedor) · 502 o provedor recusou a chave/o modelo ou falhou · **503 sem chave configurada, com o motivo exato** · 504 a IA demorou.

**Diagnóstico no modal `Novo documento`.** O painel consulta `GET /api/ia-ler-documento`. Com chave (do banco **ou** do ambiente) o botão **"Selecionar PDF para leitura com IA"** aparece na hora, com "provedor · modelo · origem". Só aparece **"Leitura por IA indisponível"** quando **nenhuma** das duas fontes tem chave, e então o painel mostra o motivo exato: *"Configure a chave OpenAI ou Anthropic em Configurações → Integrações ou na variável ANTHROPIC_API_KEY do Netlify."* (com **Abrir Integrações** para o Master e **Verificar de novo**). Há ainda estados próprios para "sem permissão" e "servidor sem a função (publique a v15.5 completa)". Dentro do claude.ai a leitura segue pela capacidade `sample`, como antes.

**Campos lidos.** Contrato: Locador, **CNPJ do locador** (campo novo, validado pelo dígito verificador), Início, Vencimento, Índice de Reajuste, **Data-Base** (próxima ocorrência; vazia se passar do fim do contrato), Aluguel Mínimo, Percentual do faturamento, **Condomínio** e **Fundo de Promoção**; cada campo vem com confiança e a evidência do texto.

**Segurança da chave.** Mascarada em toda leitura da API (`chaveConfigurada`, `chaveFim`); gravar sem digitar a chave **mantém** a atual (`removerChave: true` apaga); só o Master lê o documento `config/integracoes` (os demais recebem 403, e a linha some da lista da coleção `config`); **fica fora dos pontos de restauração e dos backups** e não é apagada por uma restauração; mensagens de erro do provedor passam por um filtro que remove qualquer trecho parecido com a chave. A chave só trafega para `/api/ia-ler-documento`.

### Testes novos / atualizados
- `tests/teste-ia-leitor-155.mjs` (**60 verificações**, servidor + Postgres, provedores falsos em portas locais): paridade dos prompts com o painel, extração do JSON, ordem banco → ambiente, permissões, Anthropic e OpenAI, nova tentativa de versão da API, mapeamento de erros, chave nunca vazando, exclusão do backup, limite de uso, CSRF, e que um editor comum **não lê** `config/integracoes`.
- `tests/e2e-ia-contratos-155.cjs` (**25 verificações**, Chromium + servidor local): sem chave, com variável de ambiente, com chave do banco (editor de contratos sem acesso à tabela), tela de Integrações (salvar, testar, remover), PDF de texto e PDF digitalizado, preenchimento dos campos.
- `tests/e2e-grade-2027-155.cjs` (**75 verificações**, Chromium em **1366 px e 1920 px**): linha única de 44 px, 12 colunas de 118 px, fundos opacos, sombra, `sticky` esquerdo/direito/rodapé nas posições exatas, **nenhum ponto da faixa fixa pertence a uma célula de mês em nenhuma posição de rolagem** (`elementFromPoint`), formatação e edição, borda dourada, tooltips, `%`/`↺`, visão agrupada, Excel lido de volta (openpyxl) e PDF renderizado e lido (pdftotext).
- `tests/e2e-orcamento-2027-154.cjs` e `tests/e2e-orcamento-painel-154.cjs` adaptados à nova grade; os testes que fixam selo, contagem de botões, hash do `fcx.html` e hash da pasta `netlify/` foram atualizados para a v15.5.

### Premissas assumidas (decisões a confirmar)
1. **Endereço da função:** o painel chama `/api/ia-ler-documento` (a mesma convenção de `/api/docs`), não `/.netlify/functions/ia-ler-documento`.
2. **Modelos padrão:** `claude-sonnet-5-5` (Anthropic) e `gpt-4.1` (OpenAI); este último **não foi verificado** com a API real: troque pelo campo "Modelo" da tela de Integrações ou por `IA_MODELO` / `OPENAI_MODEL`. Para a Anthropic, a função usa `anthropic-version: 2023-06-01` e repete **uma vez** com `2026-10-21` se o provedor reclamar do cabeçalho.
3. **Chave no banco:** fica em texto no documento `config/integracoes` (acesso só do servidor e do Master). A variável de ambiente do Netlify continua sendo a opção mais segura e vale como reserva automática.
4. **Prompts do servidor** dizem "Esposende" (a marca configurável do painel não é aplicada no servidor). Outras leituras que usam `sample` (como a de comprovantes de pagamento) seguem só no claude.ai.
5. **Tempo limite:** a função aborta a chamada ao provedor em 50 s (`IA_TIMEOUT_MS`); o limite da função em si é o do plano/site no Netlify.
6. **CNPJ do locador** foi implementado como campo opcional novo do contrato de locação.
7. **PDF da grade** usa a impressão do navegador ("Salvar como PDF"), sem biblioteca nova; o Excel usa a biblioteca de planilhas que o FCX já carrega.

## v15.4.1 · Hotfix de desempenho e de regras da DFC (40.734 transações OFX × 18.615 saídas); selo **v15.4.1**

**O problema (produção, v15.4).** Com **40.734 lançamentos OFX no mês** a DFC congelava o navegador ("Página sem resposta") e ficava presa em "salvando…" ao trocar categoria ou clicar em Recalcular; e regras específicas de fornecedor (a **Regra 27** `STAR FLEX CALCADOS LTDA` → *Pagamento a fornecedores*) eram engolidas por termos genéricos acima delas ou alteradas pelo cruzamento de avulsos. Reproduzido no navegador real com a massa de produção (`tests/estresse-dfc-1541/massa.cjs`: 40.734 OFX, 18.615 saídas, 132 lotes CNAB, 4.500 avulsos por nome, 150 débitos STAR FLEX + 40 colisões, 1.600 genéricos, Repasse Credsystem 388 = **R$ 7.522.061,06**): abrir a DFC levava **428,7 s** (e **430,0 s** na repetição), com uma única tarefa de **426,8 s** bloqueando a página.

**Só front-end + um ajuste de transporte.** Mudam `public/index.html` (selo, motor, DFC, `Hot1541`) e `netlify/functions/docs.mjs` (aceita o lote em gzip, com teto de 6 MB). Nenhuma migração, nenhuma variável de ambiente, nenhum recurso novo. `public/fcx.html` ficou **byte a byte igual** (md5 `5a483bab…`), e `contabilidade.html` e `contabilidade_v1391.html` também (Regra de Ouro).

### As 4 correções do pedido

1. **Fim do congelamento.** Um escalonador cooperativo (`Coop151`) cede o controle ao navegador **a cada 8 ms** em todo o caminho pesado: planejamento e blindagem do CNAB (`CNAB17.planejarGen/expandirGen/verificarGen`, `CNAB152.blindarGen/recomporGen/guardarMesesGen`), consolidação da DFC (`DFC.consolidarGen`), saldos do mês (`DFC_RESUMO.saldosGen1541`) e o cruzamento de lotes e avulsos contra `esp2:saidas`, que agora é **indexado uma única vez** por conta + data (`Map`, busca O(1)) em vez de varrer as 18.615 saídas por lançamento. Volume pequeno segue pelo caminho síncrono de antes; o assíncrono liga a partir de **1.500 transações** ou **4.000 saídas** (`FluxoDFC.LIMITE_ASSINC1541`). **DOM leve:** a coluna Categoria da tabela de Transações passou de centenas de `<select>` com todas as `<option>` para um **botão com a categoria atual**; o seletor é **um só, compartilhado (`#fdCatUnico`)**, aberto sob demanda no clique; em mês de volume de produção (acima de **1.500 lançamentos**) a tabela desenha **100 linhas por vez** (o botão "Mostrar mais" abre o resto; meses pequenos seguem com 200 e o relatório/Exportar continua levando todas). **Edição sem travar:** ao mudar a categoria a tela atualiza **na hora, em memória** (lista, KPIs corrigidos por diferença, selo da linha) e o salvamento é agendado com **debounce de 1.200 ms** — várias edições seguidas viram **uma gravação**, num lote **compactado em gzip** (`CompressionStream`, só acima de 100 KB, com volta automática ao JSON puro se o servidor não aceitar). Depois de gravar, a lista do mês guardada em memória **continua válida** (a chave é trocada quando só a gravação própria mexeu nos extratos) em vez de recalcular as 40 mil linhas e redesenhar a tela com a lista "velha". Clicar numa linha **não** reexecuta o cruzamento CNAB; o Recalcular roda o cálculo em fatias e a tela mostra "Calculando…" até terminar.
2. **Regra mais específica vence + transparência.** Entre as regras **do usuário** que casam com o lançamento, vale o termo de **maior comprimento** (`STAR FLEX CALCADOS LTDA`, 22 caracteres, ganha de um termo genérico curto que esteja acima), **exceto** se alguma regra estiver com **trava de prioridade** (a trava vence sempre). Chave em `config/dfc.prioridade_especifica` (padrão ligada; caixa "priorizar o termo mais específico" em Regras). Em Regras há o botão **↑↑** (leva a regra ao topo com 1 clique) e a **trava**. O selo da linha mostra a origem exata: **"Regra #27 · STAR FLEX CALCADOS LTDA"** (em vez de "por regra"); a categoria manual continua prevalecendo sobre tudo.
3. **Avulsos não reclassificam fornecedor.** O casamento de avulsos (`dfc_cnab17.avulsos`) **nunca** toca em título de mercadoria/fornecedor (Item `005 - COMPRAS A PRAZO`, conta `2.02 – Compras a Prazo`) nem em lançamento que já casou com uma **regra nominativa do usuário** (regra criada pelo usuário ou travada); o abatimento fica nas categorias não-fornecedor (`388 - CREDSYSTEM A PAGAR (REPASSE)`, aluguéis, folha, impostos, concessionárias). Quando a categoria vem do Contas a Pagar, a linha ganha o indicador **"abatido via ERP"**. Os títulos de um lote são carregados sob demanda ("Ver todos os títulos do lote"; a tela mostra 6 por vez).
4. **Validação com 40.734 transações.** Teste de navegador `tests/e2e-dfc-estresse-1541.cjs` (Chromium, Postgres e servidor locais) mede cada ação com `PerformanceObserver` (tarefas longas) e quadros de animação, e confere as regras. Resultado da rodada final:

| Ação (40.734 OFX × 18.615 saídas) | v15.4 (produção) | v15.4.1 | Maior tarefa | Pior quadro |
|---|---|---|---|---|
| Abrir a DFC (Transações do mês) | **428,7 s** / 430,0 s (congelado) | **1,5 s** | 74 ms | 67 ms |
| Trocar a categoria de uma linha | travava / "salvando…" preso | tela na hora; gravação 1,2 s depois | 0 ms | 83 ms |
| Cinco trocas seguidas | travava | **1 gravação**; sem bloqueio | 0 ms | 100 ms |
| Clicar em **Recalcular** | travava | 0,3 s | 0 ms | 33 ms |
| Trocar de conta / voltar para todas | travava | 0,3 s / 0,3 s | 0 / 0 ms | 33 / 33 ms |
| Abrir "DFC do mês" / "Realizado × Previsto" | travava | 2,3 s / 0,3 s | 0 / 0 ms | 67 / 17 ms |

Na rodada final a maior tarefa longa foi de **74 ms** e nenhum quadro passou de **100 ms** (o pior deu exatamente 100 ms); nunca apareceu "Página sem resposta" e o "salvando…" não ficou preso. Conferências funcionais no mesmo navegador: **(a)** os **190 débitos** `…STAR FLEX CALCADOS LTDA` do mês (inclui `PAGAMENTO DE BOLETO OUTROS BANCOS STAR FLEX CALCADOS LTDA` e 40 colisões com termos genéricos) caem em *Pagamento a fornecedores* pela **Regra #27**, com o selo "Regra #27 · STAR FLEX CALCADOS LTDA", e **nenhum** foi desdobrado/reclassificado pelos avulsos; **(b)** Repasse Credsystem 388 = **R$ 7.522.061,06** (752.206.106 centavos) e Item 005 intocado; **(c)** o Orçamento de Caixa 2027 da v15.4 segue idêntico (suítes `teste-orcamento-2027-154` 80 ok, `e2e-orcamento-2027-154` 40 ok, `e2e-orcamento-painel-154` 16 ok, `e2e-orcamento-real-154` 10 ok); **(d)** cartões de saldo calculados em fatias == cálculo completo antigo (todas as contas e `ct2`).

### Testes novos / atualizados
`tests/teste-dfc-hotfix-1541.mjs` (37 verificações: especificidade × trava × chave desligada, selo, proteção do avulso e da mercadoria, 388, planejamento síncrono == cooperativo com fatias ≤ 100 ms, `Hot1541` síncrono == cooperativo, KPIs por diferença == reconsolidação, debounce num lote só, chave da lista trocada após a gravação própria (e **não** trocada se algo de fora mexeu nos extratos), página de 100 linhas em mês grande, falha de gravação sem perda), `tests/e2e-dfc-estresse-1541.cjs` (22 verificações no navegador), `tests/teste-lote-gzip-1541.mjs` (11 verificações do servidor: gzip == JSON puro, corpo corrompido → 400, codificação desconhecida → 415, bomba de descompressão e JSON > 6 MB → 413, sem sessão → 401) e `tests/estresse-dfc-1541/massa.cjs` (massa fictícia, LGPD). Os testes antigos que **fixam o texto do código** (selo, contagem de botões, `<select>` por linha, hash da pasta `netlify/`) foram atualizados com comentário explicando cada mudança deliberada. Regressão completa: suítes unitárias, suítes com servidor + Postgres, consulta de CNPJ com APIs simuladas e 8 testes de navegador.

### Premissas assumidas (decisões a confirmar)
1. **Especificidade só eleva regras do usuário.** As regras de fábrica mantêm "primeira que casa"; para um caso específico o usuário usa **↑↑** ou a **trava**. Quem preferir o comportamento antigo desliga a caixa em Regras (`prioridade_especifica = false`).
2. **"Regra nominativa" = regra criada pelo usuário (ou travada).** Lançamento classificado por ela fica protegido contra o cruzamento de avulsos; "mercadoria" = Item `005` / conta `2.02`.
3. **Limiar do modo cooperativo:** 1.500 transações ou 4.000 saídas; abaixo disso nada muda.
4. **Recálculo único da base mensal:** a mudança de motor (`Dfc13.MOTOR = 'm2'`) força uma reconstrução da base mensal na primeira abertura após a atualização.
5. **gzip:** só para lote acima de 100 KB, no `/api/docs`; teto do servidor 6 MB e 150 operações por lote; qualquer recusa (400/413/415) volta ao JSON puro automaticamente. Cada gravação com debounce também grava as cópias de versão/auditoria, por isso há mais de um POST, mas **um só carrega o documento de extratos**.
6. **Cartões de saldo** ("DFC do mês") e a aba de cruzamento mostram "Calculando…" por instantes e completam em fatias; o primeiro resumo da Auditoria de Adquirentes após uma mudança de dados ainda é síncrono (memorizado depois) e não pôde ser medido com a massa sintética, que não tem lotes de adquirência.
7. **Página de 100 linhas em mês grande.** Acima de 1.500 lançamentos a primeira página da tabela de Transações mostra 100 linhas (antes 200) para cada desenho custar menos layout; "Mostrar mais" abre +400. Para voltar às 200, basta o mês ter até 1.500 lançamentos (ou ajustar `Hot1541.limiteTela`).
8. **Métrica de quadro e de tarefa.** O quadro é medido por `requestAnimationFrame` (inclui layout/pintura, que num Chromium sem GPU é lento) e a tarefa pela API de tarefas longas (≥ 50 ms). Em 4 rodadas depois das duas últimas otimizações (troca de chave após gravar e página de 100 linhas) o **pior quadro ficou entre 67 e 100 ms** e a **maior tarefa longa entre 68 e 102 ms** (a de ~100 ms é uma pausa de coleta de lixo do navegador no "abrir", sem script); antes delas o quadro chegava a 133 ms. Por isso o teste exige **quadro ≤ 100 ms** e **tarefa longa ≤ 120 ms** (20% de margem só para a tarefa). Num computador mais rápido, com GPU, os números tendem a ser menores.

## v15.4 · Gerador Inteligente de Orçamento de Caixa 2027 dentro do FCX (Gerenciar dados › Orçamento de Caixa); selo **v15.4**

**O que entrega.** Um motor de sugestão que lê o **Realizado (Pago) de 2026** de FCX › Saídas (`esp2:saidas`, só `tipo = pago`) e monta o orçamento de 2027 **linha a linha (Conta Contábil × Centro de Custo × mês)**, mais uma grade livre para editar tudo. Nada muda no orçamento até alguém apertar **"Gerar / Atualizar Projeção 2027"**; quem nunca gerar continua com o Orçamento de Caixa exatamente como na v15.3.

**Sem recurso novo e sem mexer em servidor.** O `netlify/` fica idêntico ao da v15.3 (nenhuma migração, nenhuma variável de ambiente). Mudam `public/fcx.html` (motor `ORC154` + tela) e `public/index.html` (selo, ponte de Contratos de Locação, alimentação da DFC e a chave `esp2:orcamento` na lista de compactação da v15.2). A DFC e o Orçamento de Caixa (Orçado × Realizado) leem a base oficial; a correção da DFC / Repasse Credsystem 388 da v15.3 segue **100% intacta** (teste dedicado na regressão).

### As 5 regras do pedido

1. **Motor de Sugestão 2027.** Botão **Gerar / Atualizar Projeção 2027** em Gerenciar dados › Orçamento de Caixa (e atalho na tela de consulta). **Índice geral editável** (padrão **0%**) aplicado à base e aos contratos de índice (IPCA, IGP-M, INPC…). Cada linha repete a **sazonalidade de 2026** do próprio mês; **mês sem movimento em 2026 usa a média mensal 2026 da linha**. Os dois ERPs entram numa chave única (Centro por número de loja, Conta por código), então "001" e "01" ou o mesmo item com nomes diferentes nos dois ERPs viram **uma** linha.
2. **Regras especiais.** **Obras** (itens 475 e 483, conta `7.20.05` e qualquer conta/item "OBRA"): histórico **ignorado**, R$ 0,00 por mês, campo livre para digitar. **Acordos de Aluguel** (item 419, conta `4.10.16`): histórico **ignorado**; só entram os lançamentos de 2027 que existirem em FCX › Saídas. **Aluguéis** (itens 468, 469 e 337 e as contas de aluguel): valor vem dos **Contratos de Locação ativos** (`valor_atual` + motor de reajuste por índice/aniversário, início e vencimento do contrato), alocado na conta de aluguel principal da loja; loja **sem contrato ativo** repete o **último aluguel pago em 2026** e a linha leva o selo **"sem contrato ativo"**.
3. **Atualização automática.** Toda gravação de Saídas (importação, "Lançar saída manual", remoção, sincronização do Painel) reaplica os **compromissos futuros (Previsto/Efetivo com vencimento em 2027)** nas células certas, **sem tocar nas células editadas à mão (travadas)**. Cada célula mostra a origem: `[Base 2026]`, `[Contrato + Reajuste]`, `[Compromisso Futuro FCX]`, `[Editado Manualmente]` (e `[Regra automática]` para Obras/Acordos). Por padrão o compromisso **substitui** a projeção da célula; há a opção **"Vale o maior"**. Se a gravação das Saídas falhar e voltar atrás, o orçamento volta junto.
4. **Grade livre.** Conta × Centro × Jan–Dez/2027 + **Total Anual**, com filtros por **Centro**, **Conta** e **Origem**, edição direta da célula, **ajuste rápido em %** por linha e por coluna (só linhas do filtro; pede confirmação; só mexe em célula com valor), **"Resetar linha"** (volta ao valor sugerido e destrava) e **"Adicionar linha"**. Fica na **base oficial do FCX** (`esp2:orcamento` = células `{p154:{v,b,o,f,t}}`; `esp2:orc154` = parâmetros, nomes e notas) e alimenta o **Orçamento de Caixa (Orçado × Realizado)** e a **DFC (Realizado × Previsto)**: nos meses com orçamento, as saídas `conta:` do FCX são substituídas pelo orçado por categoria (as `prestacao_repasse:` ficam) e o orçado é distribuído pelos dias úteis, rotulado "(orçado)".
5. **Validação e entrega única.** Teste `tests/teste-orcamento-2027-154.mjs` (cenários a–e do pedido e mais), dois testes de navegador do FCX/Painel e um teste com os **arquivos reais** (veja "Prova" abaixo), regressão completa, selo `v15.4`, Artifact republicado no **mesmo link**, pacote `painel_netlify_v154_completo.zip` e `painel_v154.html`.

### Como usar

Gerenciar dados › **Orçamento de Caixa** → ajuste o índice (ou deixe 0%) → **Gerar / Atualizar Projeção 2027**. A grade aparece abaixo; digite direto numa célula, ou use o **±%** da linha/coluna. **Atualizar** mantém tudo o que foi editado (células travadas) e reaplica Contratos e compromissos futuros. Os avisos da geração (meses sem movimento ou incompletos, lojas sem contrato, contratos sem loja) ficam num quadro dobrável acima da grade.

### Prova com os arquivos reais (`01-JANEIRO.26.xlsx` + `CTGP_Sállamos.xlsx`, **18.615 títulos pagos**)

Rodado no navegador real (Chromium) com o painel, o servidor local e o Postgres, importando os dois arquivos em FCX › Saídas e apertando o botão:

| Conferência | Resultado |
|---|---|
| Títulos pagos gravados no Postgres | **18.615** (2.874 do ERP Legado + 15.741 do ERP Sállamos) |
| Geração | **0,6 a 0,9 s**; **1.533 linhas** Conta × Centro × 12 meses = 18.396 células |
| Realizado 2026 por mês lido pelo motor × gabarito somado direto do Postgres | **iguais, ao centavo**; meses com movimento: jan e mai–nov; **mai e nov tratados como incompletos** (menos de 40% da mediana) |
| Classes | **35** linhas de Obras e **19** de Acordos de Aluguel em R$ 0,00; **106** de aluguel sem contrato com o último valor pago; 1.373 normais |
| Tamanho gravado do orçamento | JSON de 1.581 KB → **230 KB em 3 fatias** (compactado, igual às Saídas); editar **uma** célula regrava as 3 fatias (sem a compactação seriam 21 fatias, 1,6 MB, a cada edição) |
| Lançamento futuro sobre a base real (Previsto 09/10/2027, R$ 4.242,42) | entra na célula certa, no banco, sem mexer na edição manual de jan (R$ 123.456,78 travada) |
| Navegador novo lendo tudo do Postgres | grade volta ativa em ~0,7 s com a edição travada |

### Premissas assumidas (decisões a confirmar)

1. **"Item Contábil" = Conta Contábil.** A linha do orçamento é Conta Contábil × Centro; os códigos de Item do ERP (475, 483, 419, 468, 469, 337) só servem para **classificar** a regra (Obras / Acordos / Aluguel), em conjunto com as contas `7.20.05`, `4.10.16` e as de aluguel (`4.10.02`, `4.10.06`, `4.10.07`, `4.10.07.01`, `4.10.15`, `7.20.06`). A caixa **"Tratar Obras e Reformas (4.26.08) como gasto recorrente"** existe porque essa conta tem nome de obra mas pode ser recorrente; por padrão ela segue a regra de Obras.
2. **Mês incompleto.** Mês de 2026 com volume abaixo de **40% da mediana** (com ao menos 3 meses carregados) é carga parcial do ERP: por padrão é tratado como **sem movimento** (usa a média mensal 2026 da linha); há a opção "Replicar como estão". Nos arquivos reais: jan e mai–nov com movimento (mai e nov incompletos); fev–abr e dez sem movimento.
3. **Contrato × linha.** O valor do contrato vai para a **conta de aluguel principal da loja** (a de maior valor pago em 2026 entre as contas de aluguel principais; sem histórico, a conta padrão do tipo da loja, com aviso). As demais contas de aluguel da mesma loja ficam em R$ 0,00 com nota. Contrato com vencimento antes do fim de 2027 **mantém o valor** (renovação presumida); reajuste de ciclo de 2026 ainda pendente fica a cargo do painel de Contratos.
4. **Repasse à Credsystem (388 / `7.01.05`) fica fora** da base de projeção (não é despesa operacional; segue em Repasses de Terceiros na DFC).
5. **Compromisso futuro substitui a projeção da célula** (opção "Vale o maior" disponível). Linhas do Motor de Aluguel (`mtr-alg-`) são projeção do sistema, **não** compromisso.
6. **DFC 2027** usa o orçado do mês espalhado pelos dias úteis; sem orçamento no mês, a DFC se comporta como na v15.3.
7. **A ponte com Contratos de Locação exige a permissão `lojas.contratos.ver`** e que a lista de contratos já tenha carregado; se não, o motor avisa e usa o último aluguel pago.
8. **A importação genérica de Excel/CSV continua recusando planilhas com cabeçalho de ERP** (regra da v15.2.2, não alterada): lançamentos de 2027 entram por "Lançar saída manual" ou pela sincronização do Painel.
9. **A compactação do orçamento (gzip, `z1:`) segue a mesma chave de recurso das Saídas (`gestao_v152`)**; com o recurso desligado o orçamento é gravado em texto, como antes (funciona, só regrava mais fatias por edição). A leitura descompacta sempre.
10. Testes antigos foram ajustados **só onde a v15.4 muda de propósito**: impressão digital do `fcx.html` (prefixo md5 `5a483bab…`), selo "v15.3" → "v15.4", exceções autorizadas no `fcx.html`, contagem de gravações do `persistAll` (+1: `esp2:orc154`) e dois hashes de funções de importação do `teste-baixas-erp-layouts-1417`.

### Testes

- `tests/teste-orcamento-2027-154.mjs` (**novo**) — cenários **(a)** Obras R$ 0,00; **(b)** Acordos só com lançamentos de 2027; **(c)** aluguel por contrato + reajuste, e sem contrato com o selo; **(d)** compromissos futuros e travas manuais; **(e)** edição direta e persistência/idempotência; mais grade, filtros, resumo, Orçado × Realizado, alimentação da DFC, ponte de contratos e a seção com os arquivos reais (`ARQUIVOS_REAIS=<pasta>`; sem eles se declara pulada). Inclui a **Regra de Ouro** (md5 dos dois arquivos contábeis).
- `tests/e2e-orcamento-2027-154.cjs` (**novo**, Chromium, `fcx.html` avulso), `tests/e2e-orcamento-painel-154.cjs` (**novo**, painel + servidor local + Postgres, com contrato de locação real e lançamentos pelo formulário) e `tests/e2e-orcamento-real-154.cjs` (**novo**, os dois arquivos reais de 2026 de ponta a ponta; precisa de `ARQUIVOS_REAIS`).
- Regressão completa: as suítes `tests/teste-*.mjs` e os 4 testes de navegador antigos continuam com o mesmo resultado da v15.3 (incluindo `teste-dfc-repasse-credsystem-153`).
- Pacote entregue como `painel_netlify_v154_completo.zip` e painel avulso `painel_v154.html`. A Regra de Ouro segue intacta: `contabilidade.html` (md5 `a41642fb…`) e `contabilidade_v1391.html` (md5 `ea73d20b…`) byte a byte; `netlify/` idêntico ao da v15.3.

## v15.3 · Repasses da Credsystem (388) e códigos legados do ERP corretamente abatidos e classificados na DFC; selo **v15.3**

**O problema.** Com `01-JANEIRO.26.xlsx` (aba `PGTO.JANEIRO26`), os **32 títulos pagos de `388-CREDSYSTEM A PAGAR (REPASSE)` somam R$ 7.522.061,06** (forma `5-BL Boletos`, conta `070-ESPOSENDE -SANTANDER`), mas a DFC só reclassificava para "Repasse à Credsystem" os que vinham dentro de um **lote CNAB**: o resto, pago como **boleto/pagamento avulso** no extrato (`PAGAMENTO DE BOLETO`, `LIQUIDACAO`…), continuava em **Pagamento a fornecedores** (regra `r-fornec`). Além disso, vários códigos legados do ERP ficavam "pendentes" no quadro de Itens do ERP.

**Sem recurso novo e sem mexer em servidor.** A v15.3 só altera `public/index.html` (o `fcx.html` e `netlify/` ficam idênticos aos da v15.2.2) e **roda sobre a `gestao_v152`** (mesma flag; com ela desligada nada muda). Há uma chave de configuração, `dfc_cnab17.avulsos` (padrão **ligada**), para voltar ao comportamento da v15.2.2 se precisar.

### As 4 correções

1. **Dicionário nativo de itens do ERP (`PAGTO17.ITENS_PADRAO`, 89 entradas) cobre todos os códigos legados, com zero pendência.** `388 → Repasse à Credsystem`; `468, 469, 337, 419 → Aluguel/ocupação`; `187, 189, 209, 195, 191, 197, 205, 384, 192, 196, 188, 325, 446, 445, 460, 405, 509 → Pessoal`; `433, 318, 439, 436, 397, 125 → Impostos`; `210, 444, 474, 119, 290 → Energia/água/telecom`; `217, 248, 226, 227, 221, 215, 250, 224, 216, 485 → Marketing`; `475, 376, 375, 483, 377, 320 → Obras/Investimentos`; `012, 415 → Transferências/Partes Relacionadas`. Nenhuma entrada é "genérica". Um código **fora** do dicionário não fica mais pendente: ele é **inferido** pelo nome do item (palavras-chave: aluguel, salário, imposto, energia, publicidade, obra…), marcado `inferido` + `revisar` e, sem pista nenhuma, cai em Pagamento a fornecedores. Só fica pendente quem não tem **conta contábil** nenhuma.
2. **Abatimento obrigatório do 388 (e das demais categorias operacionais) também nos boletos e pagamentos avulsos**, automático ao carregar o mês e ao apertar **Recalcular Desdobramento CNAB**. O débito do OFX que está em Pagamento a fornecedores / Outros pagamentos (sem categoria manual nem contraparte) é casado com os títulos pagos na **mesma conta bancária**, na mesma data (**±1 dia útil**, configurável) e com valor **±R$ 0,05**, de quatro formas, nesta ordem: (a) **por nome** (a contraparte do OFX já bate com o título); (b) **1 para 1** (um título do mesmo valor); (c) **grupo** (o débito é a soma de 2 a 6 títulos de uma só categoria); (d) **dia inteiro** (os débitos que sobraram na conta/dia somam exatamente os títulos de uma só categoria — o banco quebrou o lote). **Ambiguidade (mais de uma categoria fecha a conta) = nada é feito.** O débito casado é reclassificado **por inteiro** (a diferença de até R$ 0,05 é absorvida), então a categoria vale exatamente o que saiu do banco. Os lotes CNAB seguem como na v15.2.2 (só a parte do 388 muda de categoria). Na DFC aparece o bloco **"Repasses de Terceiros / Não Operacional"** com a nota e o fechamento "(loja + repasses)"; na tela de desdobramento há o contador de avulsos, a prova e a lista dos reclassificados.
3. **Invariante matemático.** Σ(categorias da DFC, depois da reclassificação) **=** Σ(lançamentos do OFX) **ao centavo**; **Total de Saídas do Banco**, **Saldo Final** e **Caixa por atividade** não mudam. Repasses saem do grupo operacional só como **sub-bloco** (o grupo `OPERACIONAL` e as travas da v15.2 continuam iguais; o Resumo Executivo não muda).
4. **Selo `v15.3`** (`Recursos.BUILD`), Artifact republicado no mesmo link, pacote `painel_netlify_v153_completo.zip` e `painel_v153.html`.

### Prova com o arquivo real (`01-JANEIRO.26.xlsx`)

| Conferência | Resultado |
|---|---|
| Títulos pagos do `388` (gabarito lido das linhas brutas do Excel) | **32 · R$ 7.522.061,06** |
| Códigos de Item do arquivo | **85**, **0 sem vínculo** (pendentes = 0); `012` e `415` marcados "revisar" |
| Repasse à Credsystem na DFC (extrato **sintético**) antes → depois | R$ 1.805.956,24 → **R$ 7.522.061,08** |
| Pagamento a fornecedores antes → depois | R$ 8.698.011,24 → R$ 2.974.128,63 |
| Débitos avulsos reclassificados | **23** (19 um-para-um · 1 grupo · 2 dia inteiro · 1 por nome) = R$ 5.736.228,28 (Repasse R$ 5.716.104,84 · Ocupação R$ 20.123,44) |
| Σ categorias = Σ OFX; Total de Saídas e Saldo Final | idênticos antes e depois |

### Premissas assumidas (decisões a confirmar)

1. **O arquivo tem 85 códigos de Item (o enunciado dizia 82).** Os "39 pendentes" não aparecem no arquivo de janeiro (devem vir de outros meses ou de ajustes manuais); com o dicionário completo e a inferência, **nenhum código fica pendente**.
2. **`405` e `460` mantêm a conta contábil 4.22**, mas a categoria da DFC passa a ser Pessoal (folha). **`012` e `415` mantêm as categorias que já tinham** (transferência e outros pagamentos): só o rótulo de grupo mudou; ficam marcados "revisar".
3. Os nomes de categoria do enunciado são **rótulos de grupo**, mapeados para as categorias que já existem no plano da DFC (nenhuma categoria nova).
4. **Repasse continua dentro do grupo operacional**, em sub-bloco com subtotal próprio, para não alterar o Caixa Operacional, as travas do desdobramento nem o Resumo Executivo.
5. **Não há OFX real no pacote**: a prova usa um extrato **sintético** de jan/2026 montado com os títulos reais (3 lotes CNAB e boletos avulsos). Os "7 lançamentos / R$ 1.531.278,91" do enunciado vêm do OFX real e **não são reproduzíveis aqui**.
6. **"Integralmente" = o débito inteiro do banco é reclassificado** nos casamentos 1:1, grupo, dia e nome; o Repasse fica igual ao que **saiu do banco**, que pode diferir dos títulos em **até R$ 0,05 por débito** (na prova sintética, três débitos têm ±R$ 0,03/0,03/0,04, daí R$ 7.522.061,08; com valores iguais o resultado é exatamente R$ 7.522.061,06 — verificado no teste). Dentro de lote CNAB só a parte do 388 muda.
7. **Regras do casamento avulso:** só entram débitos hoje em Pagamento a fornecedores/Outros pagamentos **sem** categoria manual nem contraparte; mesma conta (nomes normalizados); tolerância de dias úteis da configuração; ambiguidade = não mexe. Débitos casados **por nome** (contraparte do OFX) passam a seguir a categoria do título em memória, sem precisar de "Cruzar". Vale para **todas** as categorias operacionais, não só o 388.
8. A inferência de itens desconhecidos assume **Pagamento a fornecedores** quando nada indica o contrário e sempre sinaliza para revisão.
9. Testes antigos foram ajustados **só onde a v15.3 muda de propósito**: selo "v15.2.2" → "v15.3", contagem de botões (+1 `<button>`, +2 `data-a`, +1 `btn`: o seletor "Boletos e pagamentos avulsos" e o botão da lista), dicionário sem itens genéricos (`999` inferido, `405/460` em folha, pendentes = 0).

### Testes

- `tests/teste-dfc-repasse-credsystem-153.mjs` (**novo, 39 verificações**) — usa os arquivos reais (`ARQUIVOS_REAIS=<pasta>`, sem eles se declara pulado): gabarito do 388 (32 · R$ 7.522.061,06); 85 códigos, pendentes = 0; cada grupo do dicionário; reclassificação por 1:1, grupo, dia e nome; decoys (outra conta, valor repetido em duas categorias, classificação manual) intocados; Σ categorias = Σ OFX; Total de Saídas e Saldo Final intactos; bloco "Repasses de Terceiros" na tela, no CSV/Excel e no PDF; `avulsos` desligado = v15.2.2; `gestao_v152` desligada = nada muda.
- Regressão completa **verde**: as 42 suítes `tests/teste-*.mjs` (as de servidor, cada uma em banco novo com `preparar-banco.sh`; a de CNPJ com as APIs simuladas) e os 4 testes de navegador real (Chromium + servidor local + Postgres): `e2e-saidas-reais-1522` 26/26, `e2e-saidas-v152` 37/37, `e2e-estresse-v151` 14/14 e `e2e-ofx-conta-v151` 15/15.
- Pacote entregue como `painel_netlify_v153_completo.zip` e painel avulso `painel_v153.html`. A Regra de Ouro segue intacta: `contabilidade.html` (md5 `a41642fb…`) e `contabilidade_v1391.html` (md5 `ea73d20b…`) byte a byte; `fcx.html` (md5 `145f7f37…`) e `netlify/` idênticos aos da v15.2.2.

## v15.2.2 · Correção definitiva de FCX › Saídas: o leitor unificado dos dois ERPs roda SEMPRE, sem flag, em todos os ambientes (Artifact, Homologação, Produção e Falco); selo **v15.2.2**

**O erro.** `Nenhuma linha reconhecida no arquivo (colunas esperadas: Data, Conta, Valor)` voltou em **Produção** mesmo depois da v15.2.1, com `01-JANEIRO.26.xlsx` (ERP Legado) e `CTGP_Sállamos.xlsx` (ERP Sállamos).

**Causa.** O FCX roda num `iframe` isolado (`public/fcx.html`, carregado por `fetch` e montado em `srcdoc`) e o leitor novo só era chamado quando `fcxV152()` era verdadeiro — ou seja, com o recurso `gestao_v152` **liberado** no ambiente. Em Produção ele ainda não estava liberado, então o botão **Importar** caía no importador genérico antigo (colunas `Data, Conta, Valor`), que, sem essas colunas, rejeitava as 16.097 linhas do Sállamos (e, no `.xlsx` do Legado, lia a aba errada, `AgendaPagto`, e não a `PGTO.JANEIRO26`). Duas causas agravantes encontradas na investigação:

1. O `fcx.html` publicado **no Artifact do claude.ai estava defasado** (nunca tinha sido atualizado desde antes da v14.17): publicações anteriores enviavam só o `index.html`. A partir de agora o `fcx.html` é publicado junto, no mesmo link.
2. A aba `PGTO.JANEIRO26` declara o intervalo `A1:AC1048576` (1 milhão de linhas) embora tenha 2.911 linhas de verdade; o `sheet_to_json` do SheetJS levava ~22 s e ~444 MB só para montar linhas vazias. A leitura passou a **aparar o intervalo declarado ao intervalo realmente usado** (≈ 1,2 s).

### As 4 correções

1. **Sem trava de flag no leitor de FCX › Saídas.** `importSaidasFile` não consulta mais `gestao_v152`, nem `g152`/`g151`/`g17`, nem `Recursos`: a única condição é o painel carregado ter os motores (`fcxLeitor1522()`; se um navegador estiver com painel velho, o FCX manda **recarregar com Ctrl+F5** em vez de importar errado). **Não há mais fallback para o importador genérico quando o arquivo é Excel/CSV de baixas do ERP:** arquivo com cara de ERP (aba `PGTO*`/`AgendaPagto` ou cabeçalho parcial) que não é reconhecido mostra o **diagnóstico do que faltou**; só planilha que não é de ERP (ex.: `Data;Conta;Valor`) continua indo ao importador simples. O que **continua atrás da flag `gestao_v152`**: a compactação gzip/cache de `esp2:saidas` e a releitura automática da DFC depois de gravar.
2. **Validado contra os dois arquivos reais anexados** (ver "Contagens" abaixo): `01-JANEIRO.26.xlsx` → 2.874 títulos pagos (`erp_legado`); `CTGP_Sállamos.xlsx` → 15.741 títulos pagos de mai–nov/2026 (`erp_sallamos`).
3. **Trava de não sobreposição entre ERPs mantida** (agora provada com os arquivos reais): subir o Sállamos (mai–nov) **não toca** nos 2.874 títulos de jan/2026 do Legado; outro ERP num mês que já tem lançamentos do primeiro é **bloqueado** com o alerta "Sobreposição entre ERPs bloqueada" e só troca depois de confirmação explícita ("Substituir…" → "Confirmar substituição e gravar no banco").
4. **Selo `v15.2.2`.** `Recursos.BUILD = 'v15.2.2'`; o selo do cabeçalho mostra a versão do **código instalado** (`Recursos.codigo()` = o maior entre `BUILD` e a versão dos recursos liberados), igual em todos os ambientes. A versão dos **recursos liberados** em cada ambiente continua no quadro "Versões dos Ambientes" e na dica do selo ("Código instalado v15.2.2 · recursos liberados neste ambiente: v15.1").

### Contagens com os arquivos reais (conferidas contra um gabarito independente, lido das linhas brutas do Excel)

| Arquivo | Aba | Linhas | Importadas | Fora | Total |
|---|---|---|---|---|---|
| `01-JANEIRO.26.xlsx` (ERP Legado) | `PGTO.JANEIRO26` (cabeçalho na linha 5; `AgendaPagto` ignorada) | 2.906 | **2.874** | 32 `Baixa Estornada` | R$ 45.265.088,80 |
| `CTGP_Sállamos.xlsx` (ERP Sállamos) | `Sheet1` (16.097 linhas) | 16.097 | **15.741** | 351 com Status ≠ Pago (165 Vencido · 107 Renegociado · 71 Previsto · 4 Cancelado · 4 Vinculado) + 5 `Pago` com Valor Pago = 0 e data "-" | R$ 185.520.875,09 |

Competências do Sállamos: 05/2026 (17) · 06 (3.100) · 07 (3.380) · 08 (3.433) · 09 (3.142) · 10 (2.618) · 11 (51).

### Premissas assumidas (decisões a confirmar)

1. **Crediário (24 títulos do Legado) entra e vem marcado `crediario: true`**, mas **nunca entra em lote CNAB** (não é débito bancário). Por isso o total do Legado é 2.874 (o enunciado) e não 2.850.
2. **Sállamos: 15.746 "Pago" no arquivo, 15.741 importados.** As 5 linhas `Pago` têm `Valor Pago = 0` e `Data de Pagamento = "-"`; pela regra "só `Pago` com `Valor Pago > 0`" ficam de fora e são contadas no relatório (`valorZero`), não como inválidas.
3. **O selo mostra o código instalado**, não o recurso liberado. Ele aparece quando o recurso (antigo) `versoes_v1368` está ligado no ambiente; sem ele o cabeçalho mostra só o chip do ambiente, como sempre foi.
4. **Sem a flag, as Saídas são gravadas em JSON puro** (como na v15.1, em fatias de 80.000 caracteres — cerca de 2 MB só com o Legado e vários MB a mais com o Sállamos). A compactação/cache e a releitura da DFC seguem na `gestao_v152`: sem ela, a DFC enxerga os títulos novos no próximo "Recalcular Desdobramento CNAB" ou F5.
5. **`_erroLeitura` passou a ser carregada sem flag**: se as Saídas não puderem ser lidas do banco, a importação recusa gravar (evita sobrescrever dados reais com os de demonstração). É a única alteração no trecho do `fcx.html` que a Regra de Ouro fixa por hash; o pin foi atualizado.
6. `fcxImportSaidas17` (importador intermediário da v14.17) continua no `fcx.html`, mas já não é chamado pelo botão; fica coberto por `tests/teste-baixas-erp-layouts-1417.mjs`.
7. **Não há OFX real no pacote**: a prova ao centavo da DFC usa um extrato **sintético** de jan/2026 montado com os títulos reais (um lote CNAB por banco e dia). Os arquivos `.xlsx` reais **não acompanham o ZIP** (folha e fornecedores): os testes pulam a parte de arquivo quando `ARQUIVOS_REAIS` não está definida.

### Testes

- `tests/teste-saidas-arquivos-reais-1522.mjs` — **45 verificações** sobre o código real do painel e do `fcx.html`, com a flag desligada, lendo os **arquivos reais** (`ARQUIVOS_REAIS=<pasta>`): gabarito independente; importação de cada arquivo apertando "Importar" (`importSaidasFile`) com espião no importador genérico (0 chamadas); 2.874 / 15.741; soma ao centavo; formas de pagamento e competências; gravação conferida no banco; jan/2026 do Legado preservado ao subir o Sállamos (nas duas ordens); reimportação sem duplicar; sobreposição bloqueada nos dois sentidos, "Gravar só os meses sem conflito" e "Substituir…" com confirmação, lançamento manual preservado; DFC de jan/2026 (40 lotes CNAB × 2.848 títulos reais) com **Σ categorias = Σ OFX ao centavo**, nos modos com e sem a v15.2, crediário fora dos lotes. A parte estática (sem arquivos) confere a ausência de flag em `importSaidasFile`/`fcxLeitor1522`/`fcxImportSaidas152`, o selo e a Regra de Ouro. Provado que o teste pega o defeito: recolocando a trava num `fcx.html` de teste ele falha.
- `tests/e2e-saidas-reais-1522.cjs` — **26 verificações no navegador real** (Chromium + servidor local + Postgres) com os mesmos arquivos, em dois cenários de Produção (A: `gestao_v152` desligada; B: também sem `gestao_v151`/`v1419`/`v1417`): selo "v15.2.2", botão Importar dentro do iframe do FCX, Postgres com 2.874 + 15.741 títulos (JSON puro), reimportação, F5, sobreposição na tela e DFC de jan/2026 fechando ao centavo.
- Ajustadas só nas expectativas que a v15.2.2 muda de propósito: o pin de md5 do `fcx.html` (14 suítes), o selo "v15.2" → "v15.2.2" (`teste-padronizacao-versao-v149`), o hash do trecho anterior a `fcxV1417` e o despachante do botão (`teste-baixas-erp-layouts-1417`), e a verificação 7.2 de `e2e-saidas-v152.cjs` (com a flag desligada o FCX agora mantém o leitor unificado). Nenhuma outra verificação foi afrouxada.
- Pacote entregue como `painel_netlify_v1522_completo.zip` e painel avulso `painel_v1522.html`.

## v15.2.1 · Ajuste pontual da v15.2: leitor unificado dos dois ERPs em FCX › Saídas e proteção contra sobreposição entre ERP Legado e ERP Sállamos (mesma flag `gestao_v152`; o selo continua **v15.2**)

**Por que o `01-JANEIRO.26.xlsx` era rejeitado ("data ausente").** O leitor só reconhecia o modelo se a planilha tivesse **também** a coluna `Fornecedor` (e `Centro de Custo`, no modelo Sállamos). A aba `PGTO.JANEIRO26` não tem `Fornecedor`; sem reconhecer o layout, o FCX caía no importador genérico (`Data`, `Conta`, `Valor`, **só a primeira aba**) e todas as linhas viravam "data ausente". Agora o reconhecimento exige só as colunas que **definem** cada modelo, e quando nada é reconhecido a mensagem diz o que faltou (ex.: "Aba PGTO.X: o cabeçalho mais próximo está na linha 5 e falta Vlr Líquido").

Tudo atrás de `fcxV152()` (flag `gestao_v152`) **e** de um pedido explícito do FCX (`Pagto17.interpretar(…, { v1521: true })`): **desligada, ou para a DFC, o `PAGTO17` é exatamente o da v15.1** (as linhas lidas sem o pedido não ganham `origemModelo`/`itemErp`). Código novo: `Leitor1521` (módulo `adq152_e_leitor`, dentro do bloco v15.2 do `index.html`) e `Saidas152.planejarImportacao` (agora por mês **e** origem); o `fcx.html` só ganhou o painel de conflito e o diagnóstico.

### Modelo 1 · ERP Legado (`Relação dos Títulos Pagos`, ex.: `01-JANEIRO.26.xlsx`)

- **Aba:** a que começa com `PGTO` (obrigatória quando existe, mesmo que não seja a primeira); `AgendaPagto` só se não houver `PGTO*`.
- **Cabeçalho dinâmico:** a linha que tem `Pagamento`, `Vlr Líquido`, `Item` e `Conta` (linha 5 em `PGTO.JANEIRO26`). `Fornecedor`, `Nome Loja`, `Gestão`, `Instruções`, `Forma Pagto` e `Descrição do Título` são opcionais.
- **Fora:** linhas de total/subtotal/rodapé e cabeçalhos repetidos (quebra de página); `Instruções` com **"Baixa Estornada"** (qualquer caixa); contas internas sem banco (`152-RECEITAS NÃO OPERACIONAIS`, `CONCILIAÇÃO …`, `001-CAIXA`, …); crediário (`4-CR`, regra que já existia); `Vlr Líquido ≤ 0`. Uma linha de pagamento de verdade sem data ou sem valor **não** é engolida: vira "inválida" no relatório.
- **Mapeamento para `state.saidas`:** `date` = `Pagamento` (serial do Excel, `Date`, texto `DD/MM/AAAA`, `DD/MM/AA`, com hora, ou serial em texto → `AAAA-MM-DD`); `valor` = `Vlr Líquido`; `conta` = `Item` → Conta Contábil do Plano (tabela de Itens: `187-SALARIOS E ORDENADOS` → `4.01.01 – Salários e Ordenados`, `468-ALUGUEL LOJA DE RUA` → `4.10.06`, `005-COMPRAS A PRAZO` → `2.02`…), com a Categoria DFC vinda do mesmo código (Pessoal, Aluguel, Fornecedores, Impostos, Repasse Credsystem…); `item` = código de 3 dígitos; **`itemErp` = texto original da coluna Item**; `centro` = `Nome Loja` (se vazio, `Gestão`); `contaPagamento` = `Conta` sem o prefixo numérico e com `" - "` padronizado (`070-ESPOSENDE -SANTANDER` → `ESPOSENDE - SANTANDER`, `091-MAR ABERTO - SANTANDER` → `MAR ABERTO - SANTANDER`, `080-CAIXA ECONÔMICA FEDERAL` → `CAIXA ECONÔMICA FEDERAL`; o desdobramento CNAB continua casando com a conta cadastrada `ESPOSENDE -SANTANDER`); `tipo` = `'pago'`; **`origemModelo` = `'erp_legado'`**.

### Modelo 2 · ERP Sállamos (`CTGP_Sállamos.xlsx`)

- **Cabeçalho dinâmico:** `Status`, `Valor Pago`, `Data de Pagamento` e `Conta Contábil` (`Conta Bancária`/`Banco de Pagamento`, `Centro de Custo` e `Fornecedor`/`Favorecido` são opcionais).
- **Só entra `Status = Pago` com `Valor Pago > 0`.** `Vencido`, `Renegociado`, `Previsto`, `Cancelado`, `Vinculado` (e qualquer outro) ficam de fora — **mesmo os que trazem Valor Pago e data** — e o relatório conta por status.
- **Mapeamento:** `date` = `Data de Pagamento`; `valor` = `Valor Pago`; `conta` = `Conta Contábil`; `centro` = `Centro de Custo`; `contaPagamento` = `Conta Bancária` (fallback `Banco de Pagamento`) padronizada; `tipo` = `'pago'`; **`origemModelo` = `'erp_sallamos'`**.

### Regra estrita: um ERP nunca sobrepõe o outro no mesmo mês

A competência é o mês (`AAAA-MM`) da data do pagamento das linhas válidas do arquivo (`rel.competencias`).

- **Mês que não está no arquivo nunca é alterado** (subir o `CTGP_Sállamos` de mai–nov não toca em jan–abr do ERP Legado).
- **Mesmo ERP no mesmo mês** (reimportação/atualização): troca só os títulos daquele mês **e** daquele ERP; lançamentos manuais ficam. Ids estáveis: reimportar o mesmo arquivo não duplica.
- **Outro ERP no mesmo mês = conflito.** Nada é gravado para esse mês e o painel "Conferir antes de gravar" mostra o alerta **"Sobreposição entre ERPs bloqueada"** (ex.: "01/2026 já possui 7 lançamento(s) do ERP Legado e o arquivo é do ERP Sállamos"), com **Gravar só os meses sem conflito**, **Substituir ERP … em MM/AAAA…** (só depois de um segundo passo, com aviso vermelho de quantos lançamentos serão apagados e botão **Confirmar substituição e gravar no banco**) e **Cancelar**. A substituição nunca é o padrão; lançamentos manuais nunca são tocados.
- A regra vale em **Inteligente por mês** e em **Adicionar**; **Substituir todos** continua com a confirmação própria. Lançamentos de cargas antigas (só com `erp17`: `B` = ERP Legado, `A` = ERP Sállamos) são tratados pela mesma regra.

### Premissas assumidas (decisões a confirmar)

1. **Sállamos: só `Pago` entra em FCX › Saídas** (como pedido). Quem importava o Contas a Pagar atual com `A vencer`/`Previsto` (que alimentavam as projeções do FCX) deixa de ter esses títulos vindos do arquivo; a DFC já lia só `Pago`.
2. `centro` do ERP Legado: **`Nome Loja`** (como na v14.17) e, se vazio, a coluna **`Gestão`**.
3. `itemErp` guarda o **texto original** da coluna Item (ex.: `187-SALARIOS E ORDENADOS`); o código normalizado segue em `item` (`187`).
4. O conflito também protege o modo **Adicionar** (para não duplicar pagamento do outro ERP no mês).
5. O selo do painel continua **v15.2** (é ajuste pontual); o pacote é entregue como `painel_netlify_v1521_completo.zip` e o painel avulso como `painel_v1521.html` (a v15.2.2 os substitui por `painel_netlify_v1522_completo.zip` e `painel_v1522.html`).

### Testes do ajuste

`tests/teste-dfc-saidas-unificado-152.mjs` (seção 6): os dois layouts exatos (`PGTO.JANEIRO26` com cabeçalho na linha 5, sem `Fornecedor`, `Item` em texto, prefixo `070-`; `CTGP_Sállamos` de 2026-05 a 2026-11 com todos os status), o defeito reproduzido com o leitor antigo, zero "data ausente", Jan/2026 desdobrando os lotes CNAB com a paridade ao centavo (Σ categorias = Σ OFX = 10.670.890), upload do Sállamos preservando 100% de jan/2026, bloqueio de sobreposição cruzada (nos dois sentidos), substituição só com confirmação e XLSX reais (SheetJS). `tests/e2e-saidas-v152.cjs` (seção 6b): o mesmo roteiro no navegador real, lendo o Postgres.

## v15.2 · Economia de créditos do Netlify, fonte única de pagamentos em FCX › Saídas e desdobramento CNAB blindado (recurso `gestao_v152`, depende da `gestao_v151`; rótulo visual **v15.2**)

Tudo atrás da flag `gestao_v152`: **desligada, o painel é a v15.1 tela por tela** (retenção de backups, rotina das 23:59, gravação do FCX e DFC voltam ao que eram). **Homologação** sempre ligada; **Produção e Falco só depois de "Liberar Versão em Produção"**. A **Regra de Ouro** segue de pé: `contabilidade.html` (md5 `a41642fb…`) e `contabilidade_v1391.html` (md5 `ea73d20b…`) estão **byte a byte iguais**. `public/fcx.html` mudou **só** na importação/gravação das Saídas, com a autorização explícita desta versão e sempre atrás de `fcxV152()` (md5 `80a05e8b…` depois do ajuste v15.2.1; o da v15.2 original era `b91641ba…` e o da v15.1, `640800e0…`).

### 1 · Economia de créditos (backups, tráfego, banco dormindo)

- **Backups na nuvem: só os 2 últimos.** `netlify/lib/backup-nuvem.mjs` (`RETENCAO_152 = 2`): o `DELETE` do excedente roda **na mesma transação** que grava o ponto novo — o banco nunca fica com mais de 2 pontos (mais o ponto protegido de uma restauração, que sai na poda seguinte). Com a flag ligada a variável `BACKUP_NUVEM_RETENCAO` não vale; com ela desligada a retenção é a de antes.
- **Rotina das 23:59 sem acordar o banco à toa.** `netlify/functions/backup-agendado.mjs` faz **uma consulta leve primeiro**: se o dia civil de Brasília já tem um ponto `PRIMEIRO_ACESSO` ou `MANUAL`, encerra na hora (`{ criado: false, pulado152: true }`), sem regravar o snapshot e sem podar. Sem ponto do dia, grava e poda normalmente. Na rotina (sem sessão) a flag é lida de `config/recursos`.
- **`esp2:saidas` compactada + cache.** O JSON de `esp2:saidas` (e só ele) vai ao `docs.mjs` em **gzip → base64** (prefixo `z1:`); o documento-meta guarda `z`, `tamanho`, `zTamanho` e a **impressão (hash)** do conteúdo. O painel mantém um **cache em memória + IndexedDB** (`painel-fcx-cache-v152`) por assinatura do meta: DFC e FCX só baixam as fatias quando o hash/versão mudou. Navegador sem `CompressionStream` grava texto puro (como sempre) e lê normalmente; cache adulterado é detectado pelo hash e descartado. Ao dar F5 já na tela do FCX, o painel **espera a coleção `config` (as flags) por até 6 s** antes de escolher o caminho — sem isso a abertura cairia no caminho completo (sem cache) até o próximo F5.
- **Servidor (aditivo e compatível):** `GET /api/docs?colecao=fcx&semFatias=1` (só os documentos-meta) e `&idPrefixos=a,b` (até 20, sem `~`); só a coleção `fcx`, mesma regra de acesso de qualquer listagem, resposta com `filtrado152: true`. Servidor antigo ignora os filtros e o painel percebe (lista completa).

### 2 · Fonte única de pagamentos: FCX › Saídas

- **Saiu da DFC** o botão **"Importar Baixas do ERP (CNAB)"** e o modal dele. Ficam **"Recalcular Desdobramento CNAB"** e **"Itens do ERP"** (este só aparece se houver Item legado sem vínculo de Conta Contábil). Quem tentar o caminho antigo recebe um aviso que leva ao FCX › Saídas.
- **FCX › Saídas importa os dois layouts:** (a) o atual — `Contas a Pagar` CSV/XLSX com `Status`, `Valor Pago`, `Data de Pagamento`, `Conta Contábil`, `Centro de Custo`, `Conta Bancária` (fallback `Banco de Pagamento`); (b) o antigo — `Relação dos Títulos Pagos` (abas `PGTO.*` ou `AgendaPagto`), ignorando `Baixa Estornada` e contas internas, removendo o prefixo `070-` da conta bancária e usando a coluna `Item` → Conta Contábil / Categoria DFC.
- **Modo "Inteligente por mês" (padrão):** para cada mês que aparece no arquivo, os títulos que vieram **do mesmo layout do ERP** naquele mês são trocados pelos do arquivo — subir o arquivo atualizado do dia **não duplica**, mesmo quando um título passa de "A vencer" para "Pago". Lançamentos manuais, de outros meses e do outro layout **não são tocados** (e o relatório avisa se há baixas do outro layout no mesmo mês). Também existem "Adicionar" (ids estáveis) e "Substituir todos". Arquivo com **menos títulos** que o gravado no mês abre o quadro **"Conferir antes de gravar"** e só grava após confirmação.
- **Gravação 100% no Postgres, com conferência:** `saveSaidas` relê o que o servidor guardou (conteúdo completo na importação; tamanho + hash do meta nas edições comuns) e mostra o relatório/faixa **"Gravado no banco (conferido): N registro(s) · R$ total"**, mais uma linha por mês do arquivo (**títulos e R$ no mês**, com o quanto é Pago) — ou a faixa vermelha, com o motivo — e nesse caso a tela **volta ao que estava**, sem gravar meia importação). A DFC é recalculada só depois da confirmação do banco.
- A DFC lê **exclusivamente** os títulos com status `Pago` desta base (`dataPagamento` + `contaPagamento` normalizada).

### 3 · Motor blindado do desdobramento CNAB (zero erro contábil)

O desdobramento **só reclassifica** parcelas de "Pagamento a fornecedores" nas categorias da DFC, conforme os títulos pagos na **mesma conta e data (±1 dia útil)**. **Invariante (trava de integridade):** o Total de Saídas do Banco, o Caixa Líquido das Atividades Operacionais e o Saldo Final **não mudam**. Cada lote passa por guardas (`CNAB152.blindar`): lançamento repetido no extrato (mesma conta e identificador) → aborta **todos** os lotes com aquela chave; valor inválido/negativo; `|Σ categorias + resto − total do extrato| > R$ 0,01` → **aborta o rateio daquele lote** e mantém o valor original do extrato, com **alerta de conferência**; diferença de até R$ 0,01 é absorvida no resto. Depois, a prova do mês roda com o `DFC.consolidar` real (`guardarMeses`): se qualquer total divergir, o mês volta ao extrato original.

### 4 · Limpeza visual da DFC

Em "Desdobramento de lotes CNAB" **não há mais** a listagem linha a linha dos lotes nem os alertas amarelos "Excedente Contas a Pagar sem cobertura CNAB no dia…". Fica **um resumo recolhido de uma linha**: quantos lotes foram desdobrados, o valor realocado de *Pagamento a fornecedores* para as demais categorias e a prova **"Total do extrato = Total da DFC"**. O quadro só abre sozinho quando há **conferência** a fazer (lote abortado).

### Premissas assumidas (decisões a confirmar)

1. **Realocação só dentro das atividades operacionais** (padrão): títulos de Obras/Investimento ficam em "Pagamento a fornecedores" e são contados como "não realocados" — assim o **Caixa Líquido Operacional nunca muda**, como o enunciado exige. Há uma opção (**"Atividades da DFC → Também para Investimento / Financiamento"**) que realoca também para elas; ela muda o Caixa Operacional (e o de Investimento), **nunca** o total de saídas do banco nem o saldo final.
2. Títulos do Contas a Pagar **além do teto do lote** são descartados em silêncio (sem alerta, como pedido). A marca discreta por linha do extrato "sem títulos Pago no Contas a Pagar neste dia" foi mantida (é leve e por linha, não uma lista).
3. A compactação vale **só para `esp2:saidas`**; as demais chaves do FCX seguem em texto puro.

### Testes

`tests/teste-dfc-saidas-unificado-152.mjs` — **192 verificações** (129 da v15.2, adaptadas, + 63 do ajuste v15.2.1) com código real extraído de `index.html`/`fcx.html` e dados 100% fictícios: retenção de 2 backups e rotina das 23:59 (Postgres), filtros do servidor, compactação/cache (IndexedDB simulado), importação dos dois layouts (CSV/XLSX/XLS reais quando o SheetJS está instalado; senão os casos ficam "pulados"), **prova ao centavo** `Σ categorias DFC após o desdobramento = Σ lançamentos OFX do mês` (jan/2026 = R$ 106.708,90), invariantes (banco, saldo final, caixa operacional), abortos por lote e por mês, estresse com 24 cenários (289 lotes desdobrados), ausência do botão e dos alertas na DFC e paridade com a v15.1 com a flag desligada. Rodar: `NETLIFY_DB_URL=… NODE_PATH=… XLSX_PATH=<pasta do xlsx> node tests/teste-dfc-saidas-unificado-152.mjs`.

`tests/e2e-saidas-v152.cjs` — **37 verificações no navegador real** (27 da v15.2, adaptadas, + 10 do ajuste v15.2.1) (Chromium + servidor local + Postgres, SheetJS): importa o CSV do Contas a Pagar atual e o XLSX do layout antigo (`PGTO.*` + `AgendaPagto`) pela tela FCX › Saídas, confere no Postgres (compactado, hash, contagem e valor), mostra a DFC de janeiro/2026 desdobrada com a prova ao centavo, a ausência do botão e dos alertas, o modo inteligente sem duplicar, o "Substituir" com confirmação, o cache (reabrir o painel baixa só os metas) e a volta à v15.1 com a flag desligada. Rodar: `bash tests/preparar-banco.sh`, `node tests/servidor-local.mjs 8890 &` e `NODE_PATH=… XLSX_PATH=… node tests/e2e-saidas-v152.cjs`.

Os testes das versões anteriores foram **adaptados só nas expectativas que a v15.2 muda de propósito**: o hash do `fcx.html`, o rótulo/selo "v15.2", o hash da árvore `netlify/` e a contagem de botões/ações. Nenhuma outra verificação foi afrouxada.

## v15.1 · Hotfix crítico de arquitetura e desempenho da Conciliação de Cartões (recurso `gestao_v151`, depende da `gestao_v1419`; rótulo visual **v15.1**)

**O problema.** Em Produção (cerca de R$ 20,15 milhões por mês e mais de 150.000 transações entre ERP, Getnet, SafraPay, Credsystem e OFX) a tela **Conciliação de Cartões** da v14.9 travava ("Página sem resposta") e mostrava **"OFX: não foi possível ler — use Recalcular"**. Quatro causas, todas fechadas aqui:

1. **OFX lido como coleção inteira.** A tela esperava a coleção `extratos` completa (centenas de páginas) e estourava o limite de 10 s das Netlify Functions. **Agora** cada conta bancária dos contratos é lida **sozinha**, em segundo plano, em páginas de até **768 KB**, com limite de **25 s** por requisição e **uma** nova tentativa automática (só em erro 5xx, 429, 408 ou tempo esgotado; nunca em 4xx). A tela **não espera** a leitura: a pílula do topo mostra **"OFX: lendo conta 2/4…"** (a conta vai no `title`) e o **Creditado OFX** de cada contrato é atualizado quando a conta dele termina. Se uma conta falha, as outras continuam e a mensagem diz qual conta e por quê. Se **duas contas seguidas** falham (cada uma já com a nova tentativa), o servidor está fora do ar: as demais contas são marcadas como "não lida" **sem esperar** (disjuntor, `ADQ151.OFX_DISJUNTOR`), em vez de 2 × 25 s por conta; o **Recalcular** tenta de novo.
2. **Cruzamento síncrono sobre ~150.000 linhas.** ERP × Adquirente × Taxas × OFX, o Saldo a Receber, o Nível 1, a auditoria, a ordenação e a assinatura (hash) dos documentos agora rodam em **fatias cooperativas**: no máximo **1.500 registros por fatia**, devolvendo a thread ao navegador (MessageChannel) a cada **8 ms**. O resultado é guardado em memórias que as funções síncronas já existentes consultam; o que ainda não está pronto aparece como "calculando", nunca como tela congelada. O relógio é lido a cada **8 registros** (`ADQ151.CHECA_RELOGIO`; era 32 no primeiro desenho da v15.1). A etapa "Indicadores e taxa efetiva" foi dividida em duas tarefas (triangulação ERP × adquirente × OFX e resumo dos indicadores, ~15–20 ms cada, com cessão entre elas) e toda chamada síncrona que sobra depois do preparo em fatias é cronometrada (`Pipe151.stats.sinc`; hoje a maior é a triangulação, ~14–21 ms). Os desenhos de **andamento** (conta do OFX lida, etapa pronta) são espaçados em, no mínimo, **200 ms** (`Coop151.renderAndamento`, `ADQ151.RENDER_ANDAMENTO_MS`): cada desenho completo da tela custa cerca de 30 ms de layout e, em sequência, competiam com o cálculo; ação da pessoa (clique, filtro, mês) continua imediata. A ordenação cooperativa é **estável e idêntica** ao `Array.sort` (testada).
3. **Nada grande no `localStorage` / `sessionStorage`.** Dados brutos (ERP, Adquirente, OFX, lotes, agendas) e os índices ficam **só na memória do navegador** (Maps em RAM). Uma trava no `setItem` **recusa qualquer valor acima de 256 KB** (`QuotaExceededError`, que todo chamador do painel já trata) e o adaptador local grava **apenas em memória** as coleções brutas e qualquer documento com mais de 2.000 linhas num array. Com a massa do stress-test o armazenamento do navegador ficou em **52 bytes** no total.
4. **DOM.** Nenhum contrato abre sozinho com mais de **500 linhas diárias** (na prática o que estava aberto de outra competência volta recolhido); toda sub-tabela expandida nasce com **30 linhas**, com **"Ver mais 30"** e **"Ver todas"** sob demanda, e **teto de 1.000 linhas** no DOM mesmo clicando muitas vezes.

**Decisão técnica registrada: Web Worker não foi usado.** O enunciado aceitava Web Worker **ou** time-slicing de 8 ms. Um Worker exigiria copiar (clonar) as ~150.000 linhas para outra thread a cada cálculo e reescrever as funções do motor (que leem `Repo`, `AdqTaxas`, `DiasUteis`…), com risco real de resultado diferente. O time-slicing preserva **exatamente** o código da v14.9: as funções são **derivadas do próprio código-fonte** em versão assíncrona cooperativa (com âncoras de contagem exata: se uma âncora não bater, a otimização daquela função **não liga** e vale a v14.9). A equivalência foi **medida**: 23 de 23 resultados idênticos aos da v14.9 sobre a massa.

### Mudanças no servidor (aditivas e compatíveis)

- `GET /api/docs?colecao=extratos` ganhou filtros opcionais **`contaId`** (uma ou várias contas, até 20), **`mesDe`** / **`mesAte`** (competência AAAA-MM) e **`maxBytes`** (teto de JSON da página, de 64 KB a 3,5 MB). A resposta traz **`filtrado: true`**. Sem os parâmetros nada muda (a leitura da coleção inteira é a mesma de antes). Um painel novo falando com um servidor antigo filtra no navegador e conta o fato (`OfxInc.stats.filtroIgnorado`).
- Migração nova `20261114120000_indice_extratos_conta.sql`: índice parcial `idx_documentos_extratos_conta` em `((dados->>'contaId'), doc_id) WHERE colecao = 'extratos'`, repetível (`IF NOT EXISTS`) e que não altera dados. **Atenção:** é um `CREATE INDEX` comum (não concorrente), então **bloqueia gravações em `documentos` por alguns instantes** durante a publicação; faça a publicação fora do horário de movimento. Sem o índice o filtro continua correto, só mais lento.
- O teste de migrações agora conta **11 migrações (6 aditivas)**; o módulo embutido (`netlify/lib/migracoes-embutidas.mjs`) foi regenerado e confere com a pasta.

### Como liga e desliga

- Recurso `gestao_v151` (versão `v15.1`), dependente da `gestao_v1419`. **Homologação** sempre ligada; **Produção e Falco só depois de "Liberar Versão em Produção"**. **Desligado = v14.9**, tela por tela: cada função trocada guarda a original e é devolvida exatamente (`Otim151._remover`).
- O selo do cabeçalho passa a mostrar **"v15.1 · Homologação"** (e Produção / Falco após a liberação). A versão interna do recurso é a própria `v15.1` (sem mapeamento de rótulo); a `gestao_v1419` segue com o valor interno `v14.19` e o rótulo `v14.9`.

### Resultado do stress-test (navegador real, servidor local + Postgres, dados fictícios)

Massa: **50.000 linhas de ERP**, **120.000 vendas de adquirente** (Getnet e SafraPay, em CSV e xlsx, gravadas pelo painel e pelo servidor reais), **20.000 lançamentos de OFX no mês** (6 contas) e histórico de 6 meses (36.000), total de 55.776 lançamentos de OFX lidos pela tela. Quadros e tarefas longas medidos no próprio navegador (`requestAnimationFrame` e `PerformanceObserver`), com o carregamento inicial do FCX fora da janela (ver "Limites").

| Ação | v14.9 (recurso desligado) | v15.1 (pior quadro por execução limpa) |
|---|---|---|
| Abrir a Conciliação (jan/2026) | 7 quadros > 55 ms · pior **1.533 ms** · 5 tarefas longas | **0 quadros > 50 ms** · pior 33–50 ms · 0 tarefas longas |
| Trocar o filtro para um contrato | 6 quadros · pior **800 ms** · 6 tarefas longas | **0** · pior 17 ms |
| Voltar para Todos | 1 quadro · pior **433 ms** · 1 tarefa longa | **0** · pior 17 ms |
| Abrir o detalhe (clique real) | 0 · pior 17 ms | **0** · pior 17 ms (19 linhas no DOM) |
| Trocar de competência | 0 · pior 17 ms | **0** · pior 17 ms |
| Recalcular | 12 quadros · pior **1.617 ms** · 10 tarefas longas | **0** · pior 17–33 ms |
| Total de quadros bloqueados no roteiro | **26** | **0** |

**Como ler os números e o que ficou de fora.**

1. O relógio de quadros (`requestAnimationFrame`) avança de 16,7 em 16,7 ms: os valores possíveis são 17, 33, 50, 67 ms…; 50 ms = 3 quadros e **não** conta como bloqueio; só se conta quadro acima de **55 ms** (67 ms em diante), e tarefa longa é a do Chrome (≥ 50 ms).
2. A **primeira pintura** sai em ~0,5 s (461–687 ms) e a tela completa, com as 6 contas do OFX, em ~1,9–2,4 s; a v14.9 congelava a tela por até 1,5 s ao abrir e 1,6 s no Recalcular.
3. **Nem toda execução é limpa de primeira.** Em 10 execuções do roteiro completo com o código final, **6 foram limpas** e **4 tiveram, só na abertura, um quadro isolado de 67 ms (3 vezes) ou uma tarefa de 50–62 ms com quadros de até 50 ms (1 vez, mais as tarefas longas que acompanharam os 67 ms)**; a repetição passou. Nunca houve quadro acima de 67 ms (a v14.9: 433 a 1.617 ms). A causa medida é o **primeiro desenho com dados da tela**: ~21 ms de montagem do HTML com o código ainda frio mais ~25 ms do primeiro layout (a mesma tela re-layouta em 3–4 ms depois), ou seja ~46–52 ms no limiar, somados ao acaso a uma fatia de ≤ 8 ms ou a uma coleta de lixo de 5–15 ms. O sandbox de teste (Chromium com renderização por software, 2 CPUs divididas com o servidor e o Postgres) agrava o caso.
4. Por isso o teste **repete o roteiro (até 3 vezes, página nova)** e só **reprova de imediato com quadro ou tarefa de 100 ms ou mais**; as tentativas ficam impressas (use `TENTATIVAS=1` para exigir uma tentativa limpa de primeira). Isso não esconde congelamento: a tela segue respondendo, e uma regressão de verdade (centenas de ms) reprova em todas as tentativas.
5. A medição inicial usava `document.body.innerText` dentro da janela medida, o que força layout da página inteira e **inflava** os quadros; a janela medida agora só lê o estado em JavaScript (a pílula e o texto da tela são conferidos fora dela).

### Limites a saber

1. **Tudo isto vale com o recurso ligado.** Em Produção, só depois de "Liberar Versão em Produção".
2. O **Netlify tem limite de 10 s por função** e o servidor local do teste não o reproduz. O desenho (páginas ≤ 768 KB por conta, 25 s no navegador, 1 nova tentativa) foi **testado com falhas simuladas** (503, 429, resposta que não chega, 4xx sem repetição), mas **o tempo real de cada página no Netlify só se confirma em Produção**. Se uma conta ainda estourar, a mensagem diz qual conta e o **Recalcular** tenta de novo só o que falta.
3. A coleção `extratos` inteira continua sendo assinada **pela DFC** (ela precisa de todos os meses). A Conciliação deixou de **esperar** por ela e, quando ela termina de chegar, os índices por conta são refeitos a partir da memória, uma vez, sem nova requisição.
4. A **pré-carga do FCX** (iframe + biblioteca xlsx, ~110 ms) acontece logo após o login e **não é da Conciliação**; `fcx.html` é a Regra de Ouro e não foi alterado. O stress-test espera 6,5 s depois do login para medir só a Conciliação.
5. A ordem interna de alguns mapas auxiliares (`usados`) pode diferir da v14.9; os **valores, totais e linhas exibidos** foram conferidos como idênticos.
6. O modo cooperativo troca tempo de CPU por fluidez: a primeira pintura sai em ~0,5 s e a tela completa em ~1,8–2,4 s com a massa, contra a tela **congelada** por até 1,4 s da v14.9.
7. **Web Worker não foi usado** (veja a decisão acima): o limite prático é o primeiro desenho com dados (~45–50 ms com código frio) e a coleta de lixo; ambos ficam no limiar de 50 ms e, em casos raros do sandbox de teste, aparece um quadro isolado de 67 ms.
8. **Voltar do Recalcular:** o clique em Recalcular logo depois de outro Recalcular, com as memórias ainda frias, recalcula o "antes" na hora (~0,3 s na massa, contra 1,6 s da v14.9); com as memórias quentes (o caso normal) não passa de um quadro.
9. **DFC e leitura da coleção inteira:** a DFC continua precisando de todos os meses do OFX. Se ela pedir um extrato antes de a Conciliação ter lido a conta, a v15.1 responde pelo caminho da v14.9 (só quando a coleção já está na memória e a Conciliação não está calculando) e **sobe a versão dos extratos** a cada conta lida, para que nenhuma memória da v14.9 (tarifas, auditoria, indicadores) fique com o OFX velho.

### Testes

- `tests/teste-hotfix-v151.mjs`: **76** verificações em Node, sem navegador e sem banco, sobre o **código real** do painel: Regra de Ouro e recurso; constantes (25 s, 1 nova tentativa, 768 KB, 1.500 registros, 8 ms, 30 linhas, teto 1.000, 500 diárias, 256 KB); leitura por conta com repetição (503/429, tempo esgotado, 4xx sem repetição), páginas com cursor, servidor antigo e índice por conta; pílula; fatias nunca acima de 1.500 registros nem de ~8 ms e ordenação idêntica ao `Array.sort`; trava de armazenamento e adaptador em RAM; varredura que garante **nenhum acesso direto a `localStorage`/`sessionStorage`/IndexedDB** nos módulos v15.1; DOM de 30 linhas ("Ver mais 30", teto 1.000, recolher ao trocar de mês); desligado devolve as funções originais.
- `tests/teste-extratos-filtro-v151.mjs` (servidor + Postgres): filtros `contaId` / `mesDe` / `mesAte`, `filtrado: true`, páginas com `maxBytes` e `apos`, validações 400/401 e índice repetível com `EXPLAIN`.
- `tests/e2e-ofx-conta-v151.mjs` e `tests/e2e-estresse-v151.mjs` (navegador, **à parte dos testes de Node puro**: pedem Playwright, `psql` e `pg_restore`; veja `tests/estresse-v151/LEIA-ME.md`): o primeiro (15 verificações) simula atraso, 503 com nova tentativa, conta que não responde, servidor fora do ar (disjuntor) e recuperação pela pílula e pelo Creditado OFX; o segundo (13 verificações) restaura a massa (`tests/estresse-v151/massa151.dump`, 1,7 MB), mede quadros e tarefas longas em abrir, filtro, voltar, detalhe, competência e Recalcular, confere o armazenamento do navegador e o máximo de 30 linhas por sub-tabela, e **falha se algum quadro passar de 55 ms ou houver tarefa longa em todas as tentativas** (veja "Como ler os números").
- Ajustados por causa desta versão: `teste-migracoes` (11 migrações), `teste-padronizacao-versao-v149` (v15.1 no topo da ordem e no selo), `teste-v14192-melhorias` e `teste-economia-netlify-1410` (hash do backend e contagem de botões).
- **Regra de Ouro:** `public/fcx.html`, `public/contabilidade.html` e `public/contabilidade_v1391.html` são **byte a byte** os mesmos (md5 `640800e0…`, `a41642fb…`, `ea73d20b…`), e as regiões protegidas do painel mantêm os hashes da v14.17.

## v14.9 · Padronização de versão e auditoria de entrega (o rótulo visual é v14.9; o código é o da v14.19.2 e a flag continua `gestao_v1419`)

**O que mudou.** Só o **texto exibido** da versão: o selo do cabeçalho passa a dizer **"v14.9 · Homologação"** (e "v14.9 · Produção" / "v14.9 · Falco" depois da liberação), e o mesmo rótulo aparece no quadro "Versões dos Ambientes", no alerta de liberação, na tela "Liberar Versão em Produção" (nota, confirmação, aviso e registro de auditoria). Não existe recurso novo: **a ativação gravada no banco (`gestao_v1419`) continua valendo**, nada precisa ser religado.

**Correspondência de nomes.** v14.9 = o pacote que antes chamávamos de v14.19 (+ hotfix v14.19.1 + melhorias v14.19.2) = flag `gestao_v1419`. A versão **interna** do recurso segue `v14.19` (é ela que ordena as versões, detecta pendências e leva a liberação para a Produção); `Recursos.rot()` só troca o texto na tela.

**Por que o valor interno não foi trocado para "v14.9".** A ordenação lê a versão como número (`Recursos.num`): `v14.9` e a antiga `v14.09` (a versão de janeiro/2026 do cruzamento OFX × Contas a Pagar, que continua existindo) dão **o mesmo número**, e a Homologação passaria a exibir uma versão menor que a v14.18. Por isso o rótulo é só visual. Atenção: na tela, "v14.9" (esta) e "v14.09" (a antiga) parecem iguais — são pacotes diferentes.

**Padrão daqui para a frente:** `v14.9` → **`v15.1`** → `v15.2` → `v15.3` … sem números longos (nada de `v14.19.2`) e **sem zero à esquerda** (`v15.01` e `v15.1` dariam o mesmo número na ordenação; `v15.10` já ordena depois de `v15.9`). Cada versão nova entra com a versão interna no mesmo formato (`'v15.1'`), e o rótulo só precisa de um mapeamento em `Recursos.ROTULO_VERSAO` se um dia o texto exibido diferir do interno.

**Auditoria do HTML entregue (as 6 funcionalidades da v14.19.2).** Conferidas no `public/index.html` (código presente e atrás da flag), no teste de unidade e no **navegador real** (Chromium, servidor das Functions emuladas + Postgres): 1 · "Sem movimento no mês" (documento `semMovimento: true`, `2/2 contrato(s)` no Nível 1, e importar o arquivo real depois da marca a substitui); 2 · DFC só com o Realizado (tela, PDF A4, Excel e CSV da DFC do mês e Resumo Executivo, sem Previsto/Orçado/variação); 3 · Relatório DFC Horizontal — Mês a Mês (inclusive com a Matriz cadastrada); 4 · exportação completa do Extrato OFX (todas as páginas, não só as 200 linhas); 5 · Ajuste em Lote com as 3 travas; 6 · `ModalProgressoCarga` nas cargas de OFX, ERP, Adquirentes, Agenda SafraPay, Baixas CNAB e Ajuste em Lote (janela central bloqueante, cronômetro e **Cancelar** que de fato cancela as leituras e as conferências).

**Lacuna achada e corrigida na auditoria.** O botão **"Gravar agenda"** da SafraPay chama `Adq15.gravarAgenda` direto (não passa por `Adq14.gravarLote`), e essa gravação **não** abria o modal de progresso. Agora roda em "Gravando a Agenda de Vendas (SafraPay)…" (não cancelável, como as demais gravações). Foi a única carga fora do modal.

**Como o Cancelar se comporta (por desenho).** Nas **leituras** (arquivo do ERP, da adquirente, baixas CNAB, leitura e conferência do Ajuste em Lote) e **entre um extrato e outro** do OFX, "Cancelar" funciona: a leitura é descartada ou o que já foi gravado fica e o resto não começa. Nas **gravações** (ERP, lote da adquirente, Agenda SafraPay, baixas CNAB e a gravação do Ajuste em Lote) o botão aparece **desabilitado**, com a explicação "Esta etapa não pode ser interrompida com segurança": interromper no meio deixaria um lote pela metade.

**Suposições (a confirmar).** (1) O rótulo "v14.9" vale para todo o pacote v14.19.2 e fica visível nos três ambientes só quando a flag estiver ativa no banco de cada um (na Homologação, sempre). (2) O texto do recurso na tela de liberação deixou de citar "v14.19.1"/"v14.19.2" (virou "desempenho" e "refinamentos"). (3) Os comentários internos do código continuam citando v14.19.x (histórico); o que o usuário vê é v14.9.

**Testes e Regra de Ouro.** `tests/teste-padronizacao-versao-v149.mjs` (novo: rótulo x versão interna, ordem das versões, selo/quadro/alerta, auditoria estática dos 6 itens, lacuna da Agenda, Regra de Ouro, backend e este README). Roteiro de navegador da auditoria (Chromium + Postgres, 63 verificações; não faz parte do ZIP). `public/fcx.html`, `public/contabilidade.html` e `public/contabilidade_v1391.html` seguem **byte a byte iguais**; a pasta `netlify/` não mudou (só front-end e documentação).

## v14.19.2 · "Sem movimento no mês", DFC executiva só com o Realizado, relatório DFC Horizontal, exportação completa e Ajuste em Lote do Extrato OFX e janela central de progresso (dentro do recurso `gestao_v1419`)

Seis melhorias dentro do mesmo recurso `gestao_v1419` (ativo na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção"). **Desligado = v14.19.1**, tela por tela, e **só front-end**: nenhuma migração, variável de ambiente, rota ou mudança no servidor (a pasta `netlify/`, o `netlify.toml` e o `package.json` são idênticos aos da v14.19.1).

**1 · Contrato "Sem movimento no mês" (Auditoria de Adquirentes, Bloco 3).** Na linha de cada contrato Getnet / SafraPay que ainda não tem arquivo na competência aparece o botão discreto **Sem movimento no mês**. Ao confirmar (a janela explica o efeito), o painel grava no servidor um registro com `semMovimento: true`, **bruto R$ 0,00 e líquido R$ 0,00** (na SafraPay, nos dois documentos que a adquirente usa: lote e agenda). O contrato passa a contar como presente: a pílula do Bloco 1 sobe (ex.: **"GETNET: 2/2 contrato(s)"**, em verde), o cruzamento **ERP × Adquirente** consolidado (Nível 1) é liberado somando R$ 0,00 para ele, e a linha mostra o selo neutro **Sem movimento no mês** com o botão **Desfazer**. Importar depois um arquivo real do contrato **substitui a marca automaticamente**; o **Desfazer** remove só a marca e **nunca apaga um arquivo importado**. Exige a permissão de importação da Conciliação de Cartões e a empresa do contrato com CNPJ cadastrado. Tudo vai para a auditoria.

**2 · DFC executiva só com o Realizado.** A tela da DFC e o **Resumo Executivo Oficial** (PDF A4, Excel e CSV) deixam de ter Previsto, Orçado e variação: ficam o Realizado dos extratos OFX, Entradas, Saídas, Geração Líquida de Caixa, Saldo Inicial / Final conciliado e o Quadro de Reconciliação de Cartões. A sub-aba "Realizado × Previsto" sai do menu da DFC (quem a usava cai em "DFC do mês"; o botão "Saldo inicial do mês" foi para lá).

**3 · Relatório DFC horizontal.** O Resumo Executivo ganhou o campo **Formato do relatório**: **Acumulado** (como sempre foi: o período inteiro numa coluna, também para "Mês de referência") ou **Horizontal — Mês a Mês** (linhas = a estrutura completa da DFC; uma coluna por mês + **Total Acumulado**; exige 2 ou mais meses, e a tela explica quando o formato não está disponível). Saídas: **PDF em A4 paisagem** (pré-visualização com Imprimir / Baixar PDF), **Excel** (aba "DFC Horizontal", números como número) e **CSV** (BOM UTF-8, separador `;`, decimal com vírgula). Excel e CSV também existem para o formato Acumulado (uma coluna "Realizado (OFX)"). Vale tanto no modal da Matriz (v14.08 em diante: o emitente é a Empresa Matriz do Cadastro de Lojas) quanto no modal antigo.

**4 · Exportação completa do Extrato OFX.** O botão **Gerar Relatório / Exportar** da tabela do Extrato OFX leva **todos** os lançamentos que combinam com os filtros ativos (**Conta, Mês, Tipo, Categoria DFC e Busca**), em todas as páginas, e não só as 200 linhas da tela. O diálogo mostra a contagem completa. O Extrato ganhou o filtro **Categoria DFC**.

**5 · Reclassificação em lote no Extrato OFX (Ajuste em Lote).** Dois botões no Extrato: **Exportar p/ Ajuste em Lote** (CSV ou Excel com: Conta (ID), Conta, FITID (ID único), Data, Histórico, Valor, Categoria Atual, Categoria Sugerida e **Nova Categoria**; o Excel traz ainda as abas "Categorias válidas" e "Instruções") e **Importar Ajuste em Lote**. Três travas invioláveis:

1. **Uma conta por exportação.** Com o filtro CONTA em "Todas" o painel **bloqueia** com o aviso "Selecione uma única conta bancária antes de exportar para ajuste em lote." e não gera arquivo (o importar também só abre com uma conta selecionada).
2. **O arquivo só pode ter linhas da conta selecionada.** Se aparecer **qualquer** linha de outra conta (ID da conta diferente, ou FITID que pertence a outra conta), o **arquivo inteiro é recusado**, com alerta bloqueante dizendo a regra, a linha e o motivo; **nada é gravado**, nem as linhas boas.
3. **Categoria inválida não derruba a importação nem sobrescreve.** A linha com nome ou código inexistente no plano da DFC mantém a categoria que já tinha e, no fim, uma tabela mostra as linhas **mantidas** (linha da planilha, FITID, data, histórico, valor, categoria informada, categoria mantida e motivo), com o botão "Baixar linhas mantidas (CSV)".

Regras do importador: "Nova Categoria" em branco = sem mudança; a categoria casa pelo **ID** ou pelo **nome** (sem diferença de acento ou maiúsculas; nome ambíguo é inválido; "★" e "(neutra)" são ignorados); o FITID não localizado na conta é listado como não localizado; FITID repetido no arquivo vale o primeiro; cada extrato afetado é gravado **uma vez**, a base da DFC dos meses afetados é recalculada uma vez e a auditoria recebe um registro-resumo.

**6 · `ModalProgressoCarga` — janela central de progresso.** Componente global (janela centralizada que **bloqueia a tela**) com título, etapa em andamento, barra, **cronômetro**, botão **Cancelar** seguro e, no fim, o resumo rápido do que foi feito (**Concluir** fecha; sem avisos ele some sozinho). Ligado a: Extrato OFX / Excel, ERP, Adquirentes (inclui a Agenda SafraPay), Baixas do ERP (CNAB) e a reclassificação em lote, e também ao relatório horizontal e às exportações. O botão Cancelar só vale em **pontos seguros**: na leitura de arquivo (o resultado é descartado) e **entre um extrato e outro** na importação do OFX (o que já foi gravado fica e a base da DFC desses meses é recalculada); as gravações do ERP, do lote da adquirente e das baixas (CNAB) **não** são canceláveis, para nunca ficar um lote pela metade. Quando a rotina precisa de uma resposta (confirmar a importação, "Crítica da carga"), a janela some enquanto o diálogo está aberto. A tela é atualizada **no lugar** (o botão não é recriado a cada passo).

**Suposições (a confirmar)**

1. A sub-aba "Realizado × Previsto" fica escondida enquanto o recurso estiver ligado (o Previsto deixa de existir na DFC executiva); o relatório e o menu voltam ao normal com o recurso desligado.
2. A importação do Ajuste em Lote exige a **mesma conta única selecionada** no filtro CONTA do Extrato (a exportação e a importação são da mesma conta).
3. "Nova Categoria" em branco **não altera** a linha; categoria por ID ou por nome sem acento/maiúsculas.
4. FITID de outra conta no arquivo recusa o arquivo inteiro (trava 2) e FITID não encontrado na conta só é listado como não localizado.
5. Cancelar só interrompe em pontos seguros (leituras; entre extratos do OFX); gravações do ERP, do lote da adquirente e do CNAB terminam sempre.
6. O Excel do Ajuste em Lote e do DFC é gerado no navegador (SheetJS), validado no navegador real.

**Testes e Regra de Ouro.** `tests/teste-v14192-melhorias.mjs` (novo, **220 verificações**: os 6 itens com o código real do painel, as 3 travas, o modal de progresso e as exportações, o recurso desligado = v14.19.1, o backend e a documentação) e um roteiro de navegador (Playwright, **44 verificações**) com servidor e Postgres reais, cliques e downloads de verdade. As suítes anteriores seguem passando (a linha de base de botões do teste de economia foi atualizada de propósito). **Regra de Ouro:** `public/fcx.html`, `public/contabilidade.html` e `public/contabilidade_v1391.html` byte a byte iguais aos da versão anterior, e os blocos protegidos do painel com os mesmos hashes.

## v14.19.1 · Hotfix de desempenho: Conciliação de Cartões e DFC sem travar o navegador (dentro do recurso `gestao_v1419`)

Ajuste dentro do mesmo recurso `gestao_v1419` (ativo na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção"). **Desligado = v14.18.2**, tela por tela, e **só front-end**: nenhuma migração, variável de ambiente, rota ou mudança no servidor (`netlify/` é o mesmo da v14.18). **Sintoma corrigido:** com meses grandes (dezenas de milhares de linhas de ERP, transações de adquirente e lançamentos de OFX) a Auditoria de Adquirentes › Conciliação de Cartões ficava presa em "Carregando os extratos OFX do DFC no servidor..." / `OFX: carregando...` e a DFC congelava o navegador, porque a tela esperava a coleção de extratos e refazia o cruzamento inteiro, na thread principal, a cada pintura.

**Otimização 1 · Pintura imediata, sem bloqueio.** A barra de carga (bloco 1), os 4 cards (bloco 2) e a tabela por adquirente (bloco 3) saem na hora com o que já está em memória (ERP e adquirentes). O OFX do servidor é lido **em segundo plano** e só atualiza os indicadores que dependem dele: a tela **não espera mais os extratos** (`Adq14.pronto()` exigia a coleção `extratos`; a tela passou a esperar só contratos, lotes, taxas, contas e lojas). Mês pesado (a partir de 12.000 registros: lotes + agendas + ERP + lançamentos de OFX) mostra o esqueleto dos 4 cards com o andamento ("Calculando a conciliação de N registros · etapa 3 de 5: aguardando os extratos OFX — a tela continua livre") e calcula em **5 etapas** (ERP × Adquirente por contrato · consolidado · repasses × extratos OFX · indicadores e taxa efetiva · saldo a receber), **cedendo a thread entre as etapas**; a conferência ERP × Adquirente já aparece sem o OFX. Mês leve segue calculando na hora. **Limite de tempo de 10 s por coleção** (`ADQ19.PERF_TIMEOUT_MS`): as duas coleções (`contasBancarias` e `extratos`) são lidas em paralelo, sem baixar duas vezes o que a assinatura já trouxe; se o servidor não responde, a tela mostra **"OFX: não foi possível ler — use Recalcular"** com o motivo ("tempo esgotado") e nunca fica em `OFX: carregando…`. Resposta que chega depois do limite ainda atualiza a memória e a tela. Passado o TTL de 10 min, a releitura é em segundo plano, sem esconder o que já está na tela.

**Otimização 2 · Memória por competência + verificação de mudança (dirty check).** O resultado de cada etapa (ERP × Adquirente × Taxas × OFX) fica numa memória por competência (`AAAA-MM`, até 8 meses) e vale pelo **conteúdo**, não pelo contador de snapshots: cada coleção tem uma impressão digital (contagem + soma, independente da ordem, do hash de cada documento), refeita só quando o contador da coleção muda. Snapshot idêntico (releitura, polling, abrir a aba) **não recalcula**. O cálculo é refeito só quando: (a) **Recalcular**, (b) entra **ERP, adquirente ou OFX** novo, (c) **contrato ou taxa** é editado (e só o que depende da coleção alterada: importar OFX novo mantém ERP × Adquirente em memória). Trocar de sub-aba, abrir o detalhe de um contrato, trocar a Visualização (empresa / adquirente / contrato) e abrir a DFC leem da memória (< 50 ms); com mês pesado, os demais filtros e a janela de meses da DFC são pré-calculados em segundo plano, um por vez, quando a tela já está pronta. A Auditoria da DFC (`Adq18._cx18`) usa a mesma memória e deixou de ser refeita a cada snapshot.

**Otimização 3 · Consulta enxuta do OFX.** Só passam pelo classificador os **débitos** com cara de adquirente / POS (`GETNET`, `SAFRA`, `SAFRAPAY`, `CREDSYSTEM`, `ALUGUEL`, `TARIFA`, `MENSALIDADE`, `POS`, `MAQUIN…`, `CHARGEBACK`, `ESTORNO`, retenção, comissão e as frases de cada adquirente cadastrada), nas contas do mesmo CNPJ: o pré-filtro é um **superconjunto provado** do critério do motor (testado em 40 mil históricos aleatórios, nenhum débito classificado foi descartado), então o resultado é **idêntico**, com cerca de 2,5% das chamadas ao classificador. Os **créditos** são indexados por **conta + data** (`Map` data → lançamentos; índice que já existia no `bancoConta` e agora fica em memória), tornando a busca D+0…D+2 O(1) por dia.

**Otimização 4 · Detalhe sob demanda (lazy).** Com a linha do contrato ou da adquirente **recolhida**, nenhuma tabela diária é montada (Dia a dia ERP × Adquirente e Antecipação & Extratos OFX). Ao expandir, só a aba aberta é montada, com as **50 primeiras linhas** e o botão **"Ver todas (N)"** (até 1.000 linhas) e **"Mostrar só 50"** para voltar. É o único botão novo da versão (2 ocorrências no código: 550 `<button>`, 637 `data-a` e 429 `class="btn"`).

**Medidas** (massa fictícia: 15.000 linhas de ERP em 11.610 grupos, 50.000 transações de adquirente — 36.000 Getnet em 2 contratos e 14.000 SafraPay — e cerca de 5.100 lançamentos de OFX em 4 contas, peso de 65.000 registros na competência). Node, código real do painel: **1ª pintura fria com o OFX ainda pendente 34–40 ms** (meta < 200 ms); cálculo frio completo ≈ 0,3–0,4 s, fatiado em etapas de no máximo ≈ 135 ms; **render com a competência em memória 0,1–0,3 ms** (meta < 50 ms); trocar a Visualização 0,3–1 ms; Auditoria da DFC 0,1 ms; selo e painel de cartões da DFC 17–26 ms; classificar os 5.134 lançamentos do OFX com a sobreposição da Auditoria 43–45 ms; débitos 450 chamadas ao classificador contra 18.000 sem o pré-filtro. Chromium real com servidor real e Postgres (15.000 vendas gravadas pelo painel + 5.491 lançamentos de OFX, leitura dos extratos **atrasada 9 s** no servidor): tela com os 3 blocos em ≈ 260 ms, maior pausa da thread principal **38 ms**, trocar a Visualização 3–6 ms, abrir a DFC ≈ 115–130 ms sem recalcular, erro explícito do limite de tempo em ≈ 1,9 s (limite de teste de 1,5 s).

**Chave de segurança.** `ADQ19.PERF = false` (constante do módulo) devolve a tela ao comportamento da v14.19 (aguarda o OFX, sem memória nem pré-filtro), sem mexer em dados. O recurso `gestao_v1419` desligado continua sendo a v14.18.2.

**Limites a saber**

1. O mês pesado calcula em etapas: os números aparecem aos poucos (esqueleto → ERP × Adquirente → indicadores com o OFX), em vez de tudo de uma vez; mês leve (< 12.000 registros) segue síncrono e idêntico à v14.19.
2. **Abrir a DFC sem ter aberto a Conciliação de Cartões antes** ainda calcula a Auditoria dos meses da janela na hora (uma vez; depois fica em memória). O pré-cálculo em segundo plano só acontece depois que a Conciliação foi aberta com mês pesado.
3. **Recalcular** relê os extratos com o limite de 10 s e refaz da memória o que o botão usa (ERP × Adquirente e repasses × OFX do mês); os indicadores e o saldo são refeitos pela tela, em etapas. O cálculo desse passo final ainda roda na hora, porque é uma ação explícita do usuário.
4. A memória é por aba do navegador e se perde ao recarregar a página (o OFX volta a ser lido do servidor uma vez); ela guarda até 8 competências.
5. O limite de 10 s vale por coleção; num servidor muito lento os dados chegam à tela quando a resposta vier, mesmo depois do aviso de erro.

**Testes e Regra de Ouro.** `tests/teste-desempenho-1419.mjs` (novo, **69 verificações**: Regra de Ouro; tela sem bloqueio com a massa de 65.000 registros; memória por competência e dirty check; leitura do OFX com limite de tempo; pré-filtro como superconjunto e índice por conta + data; detalhe sob demanda; equivalência com × sem a otimização; recurso desligado = v14.18.2) e `tests/teste-cartoes-dfc-1419.mjs` **214/214** (a mensagem de carregamento passou a aceitar "Carregando contratos, taxas, agendas e ERP…"), mais o restante da bateria (`tests/teste-economia-netlify-1410.mjs` com a nova linha 550 / 637 / 429). `public/fcx.html`, `public/contabilidade.html` e `public/contabilidade_v1391.html` ficam **byte a byte iguais**, e as regiões protegidas do painel mantêm os mesmos md5.

## v14.19 · Conciliação de Cartões simplificada e automática: DFC limpo, tela em 3 blocos, cruzamento em 2 níveis e Líquido após a Taxa Efetiva Total (recurso `gestao_v1419`, depende da `gestao_v1418`)

Recurso novo `gestao_v1419` (depende da v14.18, que depende da v14.17): ativo na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção". **Desligado = v14.18.2**, tela por tela, e **ligar / desligar é só leitura**: nenhuma migração, variável de ambiente, rota ou mudança no servidor, e nenhum dado é apagado ou regravado (contratos, lotes, ERP, extratos e as Lojas e ECs já gravadas nos contratos ficam como estão). O pacote traz também, num único ZIP, a v14.18.1 (OP = CX) e a v14.18.2 (várias taxas de antecipação por vigência), que continuam funcionando com a v14.19 ligada.

**Item 1 · DFC limpo e 100% automático.** Some o bloco azul "Auditoria de Adquirentes × DFC" e os seus dois seletores ("Categoria dos créditos auditados" e "Previsto dos cartões"): não há mais pergunta nem parâmetro. As regras e as classificações manuais do usuário continuam mandando; só o crédito que a Auditoria casou com um repasse **e** que não tem categoria específica (ou está em "Outras entradas operacionais") vira **Recebimento de cartões (adquirentes)** (`rec_cartoes`) ou **Recebimento Credsystem** (`rec_credsystem`). O **Previsto** das linhas de cartões é o **Líquido Esperado da Auditoria** por data de repasse sempre que há lotes auditados na competência (mesmo que o FCX tenha meta); sem lotes, o FCX segue como estava. A configuração antiga gravada em `config/dfc_cartoes18` deixa de ser lida (não é apagada). No lugar do bloco fica um selo de uma linha: **"Cartões conciliados automaticamente: R$ X"**. A DFC também assina sozinha os lotes, contratos, agendas e ERP da Conciliação, de modo que o selo e a classificação já valem quando a DFC é a primeira tela aberta na sessão.

**Item 2 · Conciliação de Cartões em 3 blocos** (some a sequência de 3 etapas e o Painel Executivo antigo):

1. **Barra de carga compacta:** competência, status (ERP importado · Adquirentes `x/y` contratos · OFX `x/y` contas com extrato), botões **Importar ERP**, **Importar Adquirente** e **Recalcular**, e o acordeão **"Ver arquivos importados (X)"** (lotes, agendas, ERP e extratos lidos, com excluir / reimportar). Os painéis de importação abrem na própria barra.
2. **Uma linha de 4 cards:** **Faturamento conciliado ERP × Adquirente** (só o que é comparável; Getnet com contrato faltando aparece como "só informativo") · **Custo financeiro total / Taxa Efetiva** (MDR, Antecipação, tarifas / aluguel de POS e retenções) · **Repasse bancário** (OFX × esperado, % de realização, dias em trânsito e furo) · **Saldo a receber futuro** (bruto − taxas efetivas = líquido final).
3. **Tabela única agrupada por Adquirente:** uma linha de subtotal por adquirente e, abaixo, os contratos (colunas Contrato / CNPJ · Bruto ERP · Bruto Adquirente · Dif. ERP × Adq. · MDR efet. × contr. · Antecipação · Taxa efetiva total · Creditado OFX · Trânsito · Situação). Clicar numa linha abre o detalhe com duas abas: **(a) Dia a dia ERP × Adquirente** e **(b) Antecipação ERP × Contrato & Extratos OFX**. Há o seletor de visualização (Todos · cada adquirente · cada contrato), "só divergências", o Laudo (A4) e o CSV, e um acordeão "Detalhamentos e controles" com a composição da taxa, a ponte, o saldo e os extratos OFX lidos.

**Item 3 · Cruzamento em 2 níveis e contrato sem lojas.** O ERP (Apuração dos Créditos) traz todos os CNPJs juntos e não diz de qual contrato é cada venda, então:

- **Nível 1 · ERP × Adquirente (consolidado):** o bruto do ERP por adquirente contra a **soma dos contratos importados** da adquirente, por **Dt Venda + Bandeira + Modalidade** (SafraPay: Dt Venda + Bandeira), tolerância de ± R$ 0,50 por dia. Se **nem todos os contratos** da adquirente têm arquivo no mês, o comparativo é **só informativo** ("X de Y contratos importados"): não gera divergência e não enche as Maiores Divergências de linhas falsas de "ERP R$ 0,00". Quando todos estão importados, as divergências aparecem como "GETNET (consolidado)".
- **Nível 2 · por contrato:** MDR, antecipação, saldo a receber e batimento com a Conta Bancária (OFX) seguem individuais. Na linha do contrato o ERP aparece como **"Conferido no consolidado [Adquirente]"**.
- **Cadastro de contratos** só pede **Adquirente, Empresa / CNPJ, Conta Bancária (OFX)** e as **Regras de Taxa** (MDR por bandeira e as Vigências de Antecipação do contrato). Saem **Lojas Vinculadas**, **ECs** e **Puxar do Cadastro**. Salvar um contrato antigo **não apaga** as lojas e ECs que já estavam gravadas; a Credsystem (ERP × OFX direto), quando precisa separar as lojas de dois contratos, usa o **Cadastro de Lojas** sozinha.

**Item 4 · Líquido Esperado abate a Taxa Efetiva Total completa.** Taxa Efetiva Total = **MDR efetivo + antecipação efetiva + tarifas e aluguel de POS + retenções / chargebacks**; **Líquido Esperado após taxas = Bruto conciliado − Taxa Efetiva Total** (um só número para o card, o Laudo e o saldo). Os débitos de POS e de retenção são buscados também nas **demais contas bancárias do mesmo CNPJ / empresa** que têm extrato importado, e só entram os que citam a adquirente (ou os termos de aluguel / tarifa / chargeback de POS); **cada lançamento entra uma vez só** (a conta de crédito de outro contrato é dona dos próprios débitos; o genérico só vai para um contrato quando a empresa tem um único contrato de cartões, senão fica sem dono e é avisado). Sem nenhum débito explícito de aluguel de POS no OFX do CNPJ no mês, soma-se o **aluguel de POS cadastrado por filial** (Cadastro de Lojas › Máquinas POS) e a linha diz **"apurado pelo cadastro de POS"**. A **ponte** até o **crédito esperado no banco** (o que o Quadro 3 do Laudo procura no OFX) aparece aberta: líquido esperado + tarifas de POS e retenções (debitadas à parte) + antecipação efetiva − estimada ± resíduo explícito. O **Saldo a Receber** (card, série mensal e Quadro 5 do Laudo) passa a ser **"Saldo Bruto Futuro − Taxas Efetivas Abatidas = Saldo Líquido Final a Receber"**, com as mesmas taxas do painel e o rateio proporcional por mês de pagamento (a diferença de centavos vai para o último mês).

**Itens 5 e 6.** Seguem como entregues: **OP = CX → Retaguarda / Recebíveis** (regra mista, v14.18.1) e **múltiplas taxas de antecipação por vigência** (v14.18.2, com trava de sobreposição). Com a v14.19 ligada o modal do contrato mostra e grava as vigências, e salvar sem mexer nelas não as apaga.

**Onde aparece.** Auditoria de Adquirentes › Conciliação de Cartões (3 blocos) · Regras de Taxa Contratuais › Contratos × Conta Bancária · FCX › DFC (selo, classificação e Previsto) · Laudo Operacional Mensal (A4: Quadros 1, 2, 3 e 5, parecer sugerido) · Exportar KPIs (.csv).

**Limites a saber**

1. O **Líquido Esperado após taxas** e o **crédito esperado no banco** são números diferentes de propósito: a adquirente repassa o líquido pela antecipação **estimada** do contrato e os débitos de POS e retenções saem à parte; a ponte mostra a diferença e um resíduo (estornos da Credsystem, parcelas em trânsito de outro mês) quando passa de R$ 0,01.
2. O **Previsto da DFC** continua em base de caixa: é o Líquido Esperado da Auditoria pela **data do repasse**, não pela data da venda.
3. O **Nível 1** só vira diferença quando todos os contratos cadastrados da adquirente têm arquivo na competência; cadastre apenas os contratos que de fato existem para a comparação fechar.
4. O **saldo por mês de pagamento** é um rateio proporcional das taxas do mês pelo saldo bruto de cada mês (projeção gerencial, não um lançamento contábil).
5. A **busca ampliada de POS / retenções** depende de a conta bancária ter titular (empresa ou CNPJ) ou ser conta padrão da empresa; o débito genérico em outra conta que não cita a adquirente fica sem dono quando a empresa tem mais de um contrato de cartões (aparece num aviso).
6. As Lojas e ECs já gravadas nos contratos **não são mais mostradas nem usadas** pelo cruzamento ERP × adquirente; continuam no cadastro, e o Cadastro de Lojas é a fonte do aluguel de POS e das lojas da Credsystem.
7. O motor legado da Conciliação de Meios de Pagamento (região protegida pela Regra de Ouro) **não foi alterado**.

**Testes e Regra de Ouro.** `tests/teste-cartoes-dfc-1419.mjs` com **214 verificações** (Regra de Ouro; recurso desligado = v14.18.2; DFC automático; nível 1 e 2 e cadastro de contratos; Taxa Efetiva Total, ponte e saldo; tela em 3 blocos, Laudo e CSV; OP = CX e vigências de antecipação com a v14.19 ligada; documentação) mais as baterias anteriores sem alteração de resultado. Navegador + servidor real (Netlify Functions emuladas + Postgres): **41 verificações** do novo roteiro e as 3 suítes antigas com o recurso desligado. `public/fcx.html`, `public/contabilidade.html` e `public/contabilidade_v1391.html` ficam **byte a byte iguais** aos da v14.17, e as regiões protegidas do painel (OFX/contas, adquirentes e FCX, Credsystem, motor CP_OFX, regras e categorias padrão da DFC) mantêm os mesmos md5.

## v14.18.2 · Múltiplas Taxas de Antecipação por Período de Vigência (ajuste na v14.18, recurso `gestao_v1418`)

Ajuste dentro do mesmo recurso da v14.18: ativo na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção". **Desligado = comportamento da v14.18.1** (sem a coluna e sem o bloco de vigências; o motor usa a taxa da regra). **Só front-end:** nenhuma migração, variável de ambiente, rota ou mudança no servidor. O dado novo é o campo `vigAnt` dentro do documento do contrato (coleção `adq_contratos`, que já existia).

**Onde fica.** Auditoria de Adquirentes › Regras de Taxa Contratuais › tabela **Contratos × Conta Bancária × Lojas e ECs** › **Editar** › bloco **Vigências de Antecipação (taxa por período)**. Cada contrato (Adquirente + Empresa / CNPJ) passa a ter uma lista de faixas, em vez de uma taxa de antecipação única:

- **Data Início** (obrigatória, `DD/MM/AAAA`, com máscara) · **Data Fim** (opcional; em branco = **Em aberto / vigente até nova alteração**) · **Taxa** com a **Unidade** (`% a.m.` ou `% a.a.`) e o **Método** (simples pro rata ou composto), que são os mesmos parâmetros que a taxa de antecipação do contrato já tinha · **Observação** (ex.: "Renegociação comercial").
- **Adicionar, Editar e Excluir** faixas à vontade. A lista é trabalhada na tela e só **grava ao clicar em Salvar contrato** (com auditoria: módulo conciliação, cada período e taxa no detalhe). Salvar o contrato sem mexer nas vigências **não** grava nada novo.
- **Migração automática (retrocompatibilidade).** Contrato sem vigências gravadas mostra a taxa de antecipação do formato anterior (a das Regras de Taxa Contratuais) como a **1ª faixa, em aberto**, marcada "migrada" (início `01/01/2000`, para cobrir qualquer venda antiga). Enquanto o usuário não mexer, **os cálculos não mudam** (o motor segue usando a taxa da regra); a faixa migrada é gravada no contrato na primeira edição das vigências.

**Validação estrita contra sobreposição.** Antes de gravar uma faixa nova ou editada no mesmo contrato:

- a **Data Fim** (quando preenchida) não pode ser anterior à Data Início (faixa de um dia, Início = Fim, vale);
- o intervalo `[Data Início, Data Fim]`, com Data Fim vazia contada como **infinito futuro**, **não pode tocar nenhuma outra faixa do contrato, nem em 1 dia**: se uma termina em 31/01/2026, a próxima começa em 01/02/2026;
- em caso de conflito o salvamento é **bloqueado** com o período conflitante, por exemplo: *"Período conflitante com a vigência já cadastrada de 01/01/2026 a 31/01/2026 (1,49% a.m.). Ajuste as datas antes de salvar."* (faixa em aberto: *"… de 01/02/2026 até nova alteração (1,79% a.m.) …"*). A mesma trava vale na lista inteira, no momento de Salvar contrato.
- Para cadastrar uma taxa nova num contrato legado, primeiro feche a faixa migrada (Editar → Data Fim = dia anterior) e depois adicione a nova.

**Motor de cálculo.** Toda vez que o motor precisa da taxa de antecipação, ele busca a faixa do contrato cuja vigência cobre a **Dt Venda** da operação: **teto / estimativa de antecipação**, **Líquido Esperado** (que é o Previsto da DFC), **Taxa Efetiva**, **prazo médio e taxa contratada ponderada** do Painel Executivo e do Laudo, **dia a dia do repasse** (antecipação apurada no OFX) e **Saldo a Receber**. Numa competência com troca de taxa no meio do mês, **cada venda usa a taxa do seu dia** (a taxa vale só para as vendas da sua vigência, sem média nem rateio): é o resultado proporcional exato, e a taxa contratada do painel é a média ponderada pela base de cada venda.

- **Getnet:** a Dt Venda do grupo de vendas. **SafraPay (Recebíveis):** a planilha só traz a **data do pagamento** (não há Dt Venda), que é a data de referência da venda (e a da competência do lote).
- Data **fora de qualquer faixa** de um contrato com vigências ⇒ **sem taxa de antecipação** naquela data: o motor sinaliza "sem taxa de antecipação" (como já fazia para regra sem taxa) e nunca cai em outra taxa; a tela avisa lacunas entre faixas e quando **nenhuma faixa está em aberto** ("a partir de 16/01/2026 as vendas são auditadas sem taxa de antecipação").
- A regra original nunca é alterada: o motor recebe uma cópia da regra com a taxa da faixa (memorizada). MDR, prazo de repasse e a marca "100% antecipado" continuam vindo da regra.

**Onde aparece.**

- **Contratos × Conta Bancária × Lojas e ECs:** nova coluna **"Antecipação vigente · mês"** (mês = competência escolhida na Auditoria): a taxa vigente na competência ou **"Múltiplas vigências no período"** quando há troca dentro do mês, com cada taxa, o período recortado no mês e os dias (ex.: "1,60% a.m. (01/01/2026 a 15/01/2026 · 15 dia(s)) · 2,50% a.m. (16/01/2026 a 31/01/2026 · 16 dia(s))").
- **Painel Executivo (Conciliação de Cartões):** na linha **Antecipação** (consolidado) e na do contrato: "Múltiplas vigências no período" com as faixas; contrato com uma faixa só mostra "taxa vigente X% a.m.".
- **Laudo Operacional (A4)** e **Exportar KPIs (.csv):** o mesmo aviso e as faixas na linha da Antecipação (e uma linha por contrato no CSV).

**Limites a saber**

1. **As vigências valem para todas as bandeiras do contrato.** Hoje a taxa de antecipação mora em cada regra (adquirente + bandeira + empresa); a faixa do contrato a substitui para todas as bandeiras daquela adquirente + empresa. Se o cadastro de taxas tinha taxas de antecipação **diferentes por bandeira**, a migração usa a da regra "Todas" (senão a mais comum) e a tela **avisa** as divergentes (a vigência gravada passa a valer para todas).
2. **Contrato sem vigências gravadas** segue com a taxa da regra (nada muda). O campo de taxa de antecipação da regra continua existindo e serve de base para a migração e para esses contratos.
3. **Excluir uma faixa não reabre a anterior** (fica um intervalo sem taxa, avisado na tela). Reabra a anterior apagando a Data Fim dela.
4. **Meses já importados são recalculados na hora** com as faixas (o cálculo parte do lote guardado; nada de taxa fica gravado no lote). Mexer nas vigências muda a Auditoria, o Painel e a DFC dos meses afetados.
5. **Conciliação de Meios de Pagamento (v13.69, ERP × adquirente)**: o trecho do motor legado está na região protegida pela Regra de Ouro e **não foi alterado**; só a venda dessa tela que lê a taxa de antecipação (`taxasVenda`, fora da região protegida) passou a usar a faixa. O motor protegido continua com a taxa da regra.
6. O limite é de 60 faixas por contrato.

**Testes e Regra de Ouro.** `tests/teste-contratos-taxas-dfc-1418.mjs` agora com **255 verificações** (182 até a v14.18.1 + 73 das vigências: cadastro de várias faixas em períodos distintos, bloqueio de sobreposição inclusive com Data Fim em aberto e de 1 dia, mensagem do período conflitante, cálculo de cada taxa no seu período na Getnet e na SafraPay com troca no meio do mês, unidade a.a. e método composto, lacunas, Painel / Laudo / tabela de contratos / CSV, contrato legado idêntico à v14.18.1, recurso desligado e ganchos no código). Conferido também no Chromium real com o servidor real e o Postgres: **25/25** do roteiro das vigências (inclusive a tela de conflito, salvar, recarregar, editar e excluir), 14/14 da ponte OP = CX e 36/36 da v14.18. **`fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` não foram alterados** (md5 do `fcx.html` `640800e0…`) e os trechos protegidos do painel seguem idênticos.

## v14.18.1 · Gravar ERP grava os Recebimentos de Prestação (`OP = CX`) na Retaguarda › Conciliação (ajuste pontual na v14.18, recurso `gestao_v1418`)

Ajuste dentro do mesmo recurso da v14.18: ativo na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção". **Desligado = comportamento da v14.18** (sem confirmação nova, sem tocar na Retaguarda). **Só front-end:** nenhuma migração, variável de ambiente, rota ou mudança no servidor.

No layout atual da **Apuração dos Créditos** (aba `ApuraCreditos`) a prestação / carnê paga no POS vem na coluna **`OP = CX`** (antes vinha como `DOCUMENTO = LOTE…`). Ao clicar em **Gravar ERP** na **Conciliação de Cartões (por Contrato / CNPJ)**:

- **Agrupa por `Dt Venda` + `Loja`.** O código da filial é normalizado como o Cadastro de Lojas (`5` → `05` → `loja-005`). Linhas `OP = VE` (venda) não entram.
- **Regra mista do sinal (decidida com o Renato).** Na **Credsystem (Adq 304)** `DC = DB` é estorno e **subtrai**; nas **demais adquirentes** (Getnet, SafraPay…) **toda linha CX soma** (Vda Bruta com o próprio sinal), porque nesse layout o DC das vendas é débito/crédito do cartão, não estorno.
- **Grava na Retaguarda › Conciliação Credsystem, coluna Cartão.** A estrutura que alimenta Recebíveis / Recebível Diário é a coleção `credsystem` (um documento por dia, uma linha por loja); o campo é `cartLote` (Cartão da prestação) e a marca `lote.origem = 'apuracao-op-cx'`. O pedido citava `state.conciliacaoCredsystem`, que não existe no código: é essa a estrutura equivalente (`PainelFCX.recebiveis` soma `cartLote`).
- **Substitui só o que está no arquivo, sem somar com o que já estava.** Reimportar o arquivo corrigido troca o valor do dia × loja; reimportar o mesmo arquivo não regrava nada. Um dia × loja que está no arquivo **sem** `OP = CX` só é zerado se o valor anterior tinha sido gravado por esta ponte (compra e estorno que fecham em zero também zeram).
- **Não toca em Dinheiro, PIX, PIX de LOTE nem no Cartão digitado à mão.** Esses campos nem são lidos pela gravação; o LOTE antigo (importação do layout antigo, sem a marca da ponte) é substituído só no dia × loja que o arquivo traz.
- **Linhas novas** nascem com **Websystem = 0** (como a ponte do LOTE fazia) e aparecem como divergência até o arquivo do Websystem ser importado.

**Feedback transparente**

- **Quadro de leitura do ERP:** "Recebimento de Prestação (OP = CX) → Recebíveis / Retaguarda" com **linhas e R$**, dias × lojas, adquirentes, o que ficou de fora e a lista "Dt Venda × Loja" que será gravada.
- **Confirmação do Gravar ERP** (só quando o arquivo tem `OP = CX`): repete as linhas e o total, e avisa que só esses dias × lojas são substituídos. Recusar não grava nada (nem o ERP).
- **Depois de gravar:** o aviso (toast) e um cartão na tela do ERP mostram **quantas linhas e quantos R$ de `OP = CX` foram gravados** nos Recebíveis / Retaguarda (e quantos lançamentos dia × loja).
- **Retaguarda › Conciliação:** o aviso do Cartão agora diz "**Valores da coluna Cartão atualizados via importação ERP (OP = CX)**", com o total, os lançamentos e o LOTE antigo à parte. Sem valores desta ponte, o texto antigo do LOTE continua.

**Limites a saber**

1. **Permissão:** gravar na Retaguarda exige `retaguarda.credsystem.importar` ou `retaguarda.credsystem.editar`. Sem elas o ERP grava normalmente e o painel avisa (quadro, confirmação, aviso e cartão) que a prestação **NÃO foi enviada**.
2. **Loja sem cadastro** no Cadastro de Lojas não é gravada (não existe a loja na Retaguarda): fica listada com linhas e valor. **QR-LINX e CREDNOSSO** continuam só informativos: as linhas CX deles são contadas e avisadas, não gravadas.
3. A ponte grava o **Cartão da prestação**; PIX de prestação (`pixLote`) segue vindo só do layout antigo / digitação.

**Testes e Regra de Ouro.** `tests/teste-contratos-taxas-dfc-1418.mjs` agora com **182 verificações** (148 da v14.18 + 34 da ponte: agrupamento por `Dt Venda` + `Loja` das linhas `OP = CX` do `ApuraCreditos` e gravação na Retaguarda, regra mista, preservação de Dinheiro / PIX / Cartão manual, substituição sem somar, idempotência, sem permissão, recurso desligado e ganchos no código). `teste-economia-netlify-1410` com o baseline de botões 528 / 615 / 408 (só o "Entendi") e `teste-triangulacao-erp-safra-ofx-1415` com o stub `g18`. Conferido também no Chromium real com o servidor real (14/14 da ponte e 36/36 da v14.18). **`fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` não foram alterados** (md5 do `fcx.html` `640800e0…`) e os trechos protegidos do painel seguem idênticos.

## v14.18 · Contratos × Conta Bancária × Lojas e ECs em tabela única, Taxa Efetiva com Antecipação Apurada, Saldo a Receber com abatimento mensal e Auditoria de Adquirentes × DFC (recurso `gestao_v1418`)

Recurso novo, **dependente da `gestao_v1417`**. Ativo na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção" (vale na hora, sem recarregar). **Desligado = comportamento da v14.17.** Nenhuma migração, variável de ambiente, rota ou mudança no servidor: os dados novos usam coleções que já existem (`adq_contratos` ganha os campos que já tinha, `config/dfc_cartoes18` é um documento novo do `config`). **`fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` não foram alterados** (o `fcx.html` continua com o md5 da v14.17, `640800e0547886185e7231087f3260d0`).

### Item 1 · Auditoria de Adquirentes › Regras de Taxa Contratuais: **Contratos × Conta Bancária × Lojas e ECs**

- **Tabela única.** A tabela de contratos e a de vínculos de lojas viraram uma só: **Adquirente · Empresa / CNPJ · Conta Bancária (OFX) · Lojas Vinculadas · ECs · Bandeiras com Taxa · Lotes · Ações**, uma linha por contrato (Adquirente + Empresa). Botões: **+ Contrato**, **Editar**, **Remover**, **Vincular conta** (regra de taxa sem contrato) e os novos **Puxar do Cadastro** (na linha) e **Puxar Lojas e ECs do Cadastro (todos)**.
- **Auto-sincronização com o Cadastro de Lojas (Módulo 2).** O contrato lê sozinho as **filiais ATIVAS** que têm aquela adquirente e a empresa do contrato e traz o **código da loja** (2 dígitos, como a coluna Loja do ERP) e o **EC**. A empresa de cada linha de adquirente vem da **Empresa escolhida na loja**; sem ela, do **CNPJ do EC/TEF** e, por último, do **CNPJ da loja** (mesma raiz). Filial inativa e linha de outra adquirente ou de outra empresa **não entram**.
- **Nada é atribuído por palpite.** Com mais de um contrato da mesma adquirente, a linha **sem empresa definida** não vai para nenhum (aparece em "sem empresa definida" para o usuário escolher a Empresa no cadastro da loja); linha **sem EC** entra como loja, mas não gera EC vazio e vem avisada.
- **Só soma.** "Puxar" junta ao contrato o que falta e **mantém o que já estava** (inclusive lojas digitadas à mão que não estão no Cadastro). As linhas que o Cadastro completaria vêm marcadas com **"+ no Cadastro"** e um aviso no topo. **"Puxar (todos)"** lista o impacto por contrato e pede **dupla confirmação de alteração** (não de exclusão); com tudo igual, só avisa. Cada gravação passa pela auditoria como qualquer edição de contrato.
- **Modal Novo contrato / Editar:** ao escolher **Adquirente + Empresa / CNPJ** o modal já **lê o Cadastro de Lojas**, pré-preenche Lojas e ECs, mostra a **prévia** (as linhas do Cadastro usadas, avisos de "sem empresa", "outra empresa" e "sem EC") e tem o botão **Puxar Lojas e ECs do Cadastro de Lojas**; o que o usuário digitou à mão não é apagado. Em **Editar**, Adquirente e Empresa ficam travadas.

### Item 2 · Taxa Efetiva: Antecipação Efetiva e Antecipação Efetiva Apurada (Painel Executivo e Laudo A4)

- **Antecipação Efetiva = a coluna exata do arquivo quando a adquirente entrega:** SafraPay (**Taxa de Antecipação** dos Recebíveis) e Credsystem (coluna **Antecipação** do ERP, Adq 304).
- **Antecipação Efetiva Apurada (Getnet):** o extrato detalhado da Getnet traz só Bruto e MDR. A antecipação passa a ser **apurada contra o OFX da conta do contrato, dia de repasse a dia de repasse**: `(Bruto − MDR efetivo) − líquido efetivamente creditado`. A apuração considera a **virada de mês / trânsito** (repasse ainda sem crédito fica fora e entra pela estimativa do contrato, rotulado como "apuração OFX + estimativa"), **desconta as tarifas/aluguel de POS e as retenções debitados no OFX** que explicam um crédito a menor e usa o **teto/estimativa do contrato** como referência de excesso (folga: só acima de 5% da estimativa **e** R$ 1,00).
- **A linha sempre diz de onde veio o número:** coluna da adquirente · apurada no OFX · apurada no OFX + estimativa do contrato · coluna Antecipação do ERP · estimativa pelo contrato. **Nunca fica em R$ 0,00 sem explicação** quando há antecipação contratada sobre vendas a crédito. A origem aparece na tabela "Composição da taxa efetiva", no CSV dos KPIs e no parecer sugerido do Laudo ("Origem da antecipação: …").
- **Leitor de débitos do OFX ampliado** (conta do contrato, só dentro do mês da competência): **Tarifas e aluguel de POS** (ALUGUEL POS/MAQ, MAQUINETA, TARIFA CARTÃO/POS, MENSALIDADE de POS, COMISSÃO com adquirente) e **Retenções / Chargebacks** (RETENÇÃO, RETIDO, BLOQUEIO, CHARGEBACK, CONTESTAÇÃO, CANCELAMENTO, ESTORNO, AJUSTE, DÉBITO ADQ e débito que cita Getnet / Safra / Credsystem). Termos genéricos só valem se o histórico fala de cartão ou adquirente, e pagamento/transferência comum que apenas cita a adquirente **não** é retenção. As duas linhas somam na **Taxa Efetiva Total** (MDR + antecipação + tarifas de POS + retenções).

### Item 3 · Saldo a Receber de Antecipações / Recebíveis Futuros com **abatimento mensal**

- Novo controle no **Painel Executivo** (e no **Laudo A4**, como **Quadro 5 — Saldo a Receber e Abatimento Mensal das Taxas**, e no **CSV**): **Saldo Bruto a Receber (−) Taxas / Antecipação Cobradas no Mês (=) Saldo Líquido Disponível a Receber**, com a **% do saldo abatida**, a **tabela por contrato** (MDR, antecipação, tarifas de POS, retenções, total abatido, saldo líquido), os **recebíveis futuros por mês de pagamento** e a **série do abatimento mensal** (últimas competências, com o % do bruto).
- **Saldo bruto = valor de face das parcelas ainda não pagas na data de corte** (último dia do mês; no mês corrente, hoje) de vendas feitas até o corte: **Getnet** (parcelas dos lotes depois do corte, antes de MDR e antecipação; o que já foi antecipado ou pago não entra), **SafraPay** (Recebíveis com pagamento futuro + vendas da Agenda ainda sem Recebível; venda já vencida sem Recebível **não entra** no saldo: é divergência, não saldo futuro) e **Credsystem** (ERP com Dt Crédito depois do corte, créditos − estornos DB, só as lojas do contrato).
- **O abatimento do mês é a Taxa Efetiva Total do próprio Painel Executivo**, sem recálculo à parte (por contrato e consolidado, a soma fecha). O saldo líquido é uma **projeção gerencial**: não substitui o extrato.

### Item 4 · FCX › DFC: **Auditoria de Adquirentes × DFC** (DFC do mês, Realizado × Previsto, Resumo Executivo Oficial A4)

- **Categoria automática dos créditos do OFX.** O crédito que a **Auditoria casou com o repasse de uma adquirente** (Getnet e SafraPay → **Recebimento de cartões (adquirentes)**; Credsystem → **Recebimento Credsystem**) ganha essa categoria na DFC quando **não** tem classificação manual nem outra categoria específica (ou seja, estava em *Outras entradas operacionais*, por regra ou por padrão). A DFC mostra a origem **"Auditoria"** na linha do extrato. O crédito que a Auditoria **não casou** continua onde estava: a categoria só vem do casamento, nunca de palpite.
- **A reclassificação só MOVE valor entre categorias:** entradas, saídas e variação líquida são iguais às da v14.17 e a sobreposição é **virtual** (não regrava o extrato, não altera saldo). Ela só vale dentro da leitura da DFC; **o motor da Auditoria sempre lê a classificação original** (sem circularidade). Para classificar um crédito, a Auditoria também olha as **6 competências anteriores** (parcelas caem em meses seguintes); o crédito disputado por duas competências fica com a mais antiga.
- **Painel "Auditoria de Adquirentes × DFC"** (DFC do mês e Realizado × Previsto): quanto foi reclassificado e para onde, o Líquido Esperado da Auditoria por data de repasse no mês e dois seletores gravados em `config/dfc_cartoes18` (permissão `fcx.dfc.regras`; quem não tem a permissão vê o texto):
  - **Categoria dos créditos auditados:** *Pela Auditoria (padrão)* ou *Como no extrato* (volta ao comportamento da v14.17).
  - **Previsto dos cartões:** *Auditoria só onde o FCX não tem meta específica* (padrão) · *Sempre o Líquido Esperado da Auditoria* · *Somente o FCX (como na v14.17)*. No Realizado × Previsto o cabeçalho passa a **"Previsto (FCX / Auditoria)"**, a linha ganha a etiqueta "previsto: Auditoria" e a composição diz "na Auditoria de Adquirentes". A **projeção de saldo do mês continua 100% pelo FCX** (o `fcx.html` não foi alterado).
- **Resumo Executivo Oficial (A4): novo Quadro 3 — Reconciliação de Recebíveis de Cartões (Auditoria × Caixa OFX)**, entre o Quadro 2 e as notas (que passam a ser o **Quadro 4 — Notas Explicativas**): Faturamento Bruto de Cartões → (−) MDR efetivo → (−) Antecipação efetiva → (−) Tarifas e aluguel de POS / retenções e chargebacks → **(=) Líquido Esperado na Competência** → (+/−) Virada de Mês / Trânsito e Divergências → **(=) Total Creditado no OFX (casado pela Auditoria)**. Bruto, MDR, antecipação, tarifas e líquido são **os mesmos do Painel Executivo**; o caixa é o que a Auditoria casou no OFX com data dentro do período. **A ponte fecha sempre ao centavo** e mostra o que a compõe: a receber depois do período (trânsito), dias de repasse sem OFX importado, divergências e **"Outras diferenças de apuração"** (o resíduo: tarifas e retenções debitadas à parte, antecipação estimada, arredondamentos; conferido contra o cálculo teórico). Respeita o **escopo de contas** do Resumo, mês, trimestre e ano.

### Nomes das categorias da DFC

O pedido citava as categorias com nomes longos; **no plano da DFC elas existem com os ids `rec_cartoes` ("Recebimento de cartões (adquirentes)") e `rec_credsystem` ("Recebimento Credsystem")**, que são as usadas (as regras padrão da DFC não foram alteradas).

### Regra de Ouro e testes

- `contabilidade.html`, `contabilidade_v1391.html` e **`fcx.html` byte a byte** (md5 do `fcx.html` `640800e0547886185e7231087f3260d0`, o da v14.17); os três blocos protegidos do painel (OFX/contas, `ADQ_CFG` → `PARTE_EXTRATO` e Credsystem), `CP_OFX`, `DFC_REGRAS_PADRAO` e `DFC_CATEGORIAS` conferidos por hash (o teste novo confere todos).
- `tests/teste-contratos-taxas-dfc-1418.mjs` — **148 verificações** (só Node + código real do painel, dados fictícios): **(1)** auto-pull de Lojas/ECs do Cadastro de Lojas (empresa escolhida, CNPJ do EC/TEF, CNPJ da loja, inativa, outra adquirente, sem empresa, sem EC, "só soma", idempotência, tabela única); **(2)** Antecipação Efetiva (coluna da SafraPay e do ERP; apurada contra o OFX na Getnet; trânsito, tarifas e retenções; origem do número) e a composição de tarifas de POS × retenções/chargebacks do OFX; **(3)** saldo a receber com abatimento mensal (Getnet, SafraPay, Credsystem, corte, série, filtro por contrato, Laudo Quadro 5, CSV); **(4)** Auditoria refletida na DFC e no **Resumo Executivo** (categorias, exceções manual/regra explícita/recurso desligado, sem circularidade, Previsto auto/sempre/FCX, ponte que fecha, escopo, trimestre, A4). **(5)** documentação, versão e flag. Em todos, **recurso desligado ≡ v14.17**.
- `tests/teste-cartoes-kpis-cnab-1417.mjs` (122) ganhou o stub `g18` e o novo número de chamadas de `trDFC`; `tests/teste-economia-netlify-1410.mjs`: novo baseline de botões **527 / 614 / 407**.
- Fora do ZIP: roteiro no **Chromium real com o servidor local e o Postgres** **36/36**, com o recurso desligado (telas da v14.17) e ligado: tabela única, "Puxar do Cadastro" (linha, todos com dupla confirmação de alteração, modal Novo contrato/Editar), Painel Executivo (origem da Antecipação, saldo a receber, filtro por contrato, Laudo com Quadro 5), DFC (painel da Auditoria, categoria "Auditoria" nos Extratos OFX, seletores, Realizado × Previsto nos três modos), Resumo A4 com o Quadro 3, configuração gravada no servidor, persistência depois de recarregar e desligar o recurso de novo.

### Limites a saber (v14.18)

- **Permissão e carga:** a Auditoria de Adquirentes só carrega para quem tem `retaguarda.adq.ver`; sem ela (ou sem lotes/contratos) a reclassificação fica silenciosamente inativa e a DFC é a da v14.17.
- **Bases da DFC já gravadas:** `dfc/AAAA-MM` é atualizada ao importar OFX, reclassificar ou mudar o seletor da Auditoria — **não** quando se importam lotes de adquirente depois. Para refletir lotes novos num mês já gravado, use **Recalcular DFC** (atalho opcional da DFC), reimporte o OFX do mês ou troque o seletor.
- **Saldo a Receber:** é o valor de face depois da data de corte, abatido pela Taxa Efetiva Total do mês (não projeta o MDR nem a antecipação das parcelas futuras). A venda da SafraPay sem par na Agenda é assumida como vendida até o corte e avisada.
- **Antecipação da Getnet:** é uma **apuração contra o OFX** (e, nos dias sem repasse conferido, estimativa pelo contrato); mostra a origem e o que ficou estimado. Sem OFX da conta do contrato, cai na estimativa.
- **Realizado × Previsto:** o Previsto da Auditoria só altera as linhas de cartões; a projeção de caixa do mês segue pelo FCX.
- **Resumo A4:** o Quadro 3 só aparece quando há contratos de adquirente e Auditoria no período; a numeração dos quadros seguintes muda (as notas viram o Quadro 4).

## v14.17 · Conciliação de Cartões: Painel Executivo de Custos e Taxas + Laudo Operacional Mensal (A4) e DFC: desdobramento sintético de Lote CNAB pelo Contas a Pagar + complemento: Contas a Pagar / Baixas do ERP em dois layouts (recurso `gestao_v1417`)

Recurso novo, **dependente da `gestao_v1416`** (e, por ela, da família `gestao_v1414`/`gestao_v1415` na parte de cartões). Ativo na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção" (vale na hora, sem recarregar). **Desligado = comportamento da v14.16.** Nenhuma migração, variável de ambiente, rota ou mudança no servidor: os dados novos usam coleções genéricas que já existem (`extratos` para a marca `isLoteCnab` e `config` para `config/dfc_cnab17`).

### Frente 1 · Auditoria de Adquirentes › Conciliação de Cartões (por Contrato / CNPJ)

- **Painel Executivo de Custos e Taxas de Cartões** (acima da Triangulação, mesmo mês e mesmo filtro de escopo: Consolidado ou um contrato). Tudo sai da **mesma triangulação ERP × adquirente × OFX da v14.16** (`Adq15.triangular`): o painel não recalcula o cruzamento, só lê os números.
  - **Faturamento bruto conciliado** (base de cálculo das taxas: o bruto dos lotes da competência, o mesmo usado no MDR e na antecipação) ao lado de **ERP × adquirente** nos contratos comparáveis; **diferença não conciliada** em R$ e % (e quantos dias/bandeiras divergem). Para a SafraPay a base vem dos Recebíveis de antecipação e a comparação com o ERP usa a Agenda de Vendas, por isso a base pode diferir do "bruto da adquirente".
  - **Taxa efetiva total** (R$ e % do bruto) = **MDR + antecipação + tarifas/aluguel de POS + retenções bancárias do OFX**. **MDR efetivo × contratado** sobre a mesma base (só vendas com regra de MDR cadastrada; "a maior" e "a menor" separados); **antecipação** (R$, % efetivo × contratado, **prazo médio ponderado em dias**, excesso sobre o teto do contrato).
  - **Saúde do repasse bancário:** líquido esperado × creditado, **% de realização** (só os dias cobertos pelo OFX), **furos** (R$ e dias), **liquidado a menor / a maior**, e **virada de mês / trânsito** (repasses esperados depois do fim do mês).
  - **Comparativo por contrato / adquirente** (Getnet por CNPJ, SafraPay, Credsystem; QR-LINX e CREDNOSSO só como informativo) e **ranking das maiores divergências do mês** (furo, a menor, a maior, ERP × adquirente, MDR acima do contratado, antecipação acima do contrato); avisos de dado faltando; exportação **CSV dos KPIs** (`kpis_cartoes_AAAA-MM.csv`, com BOM).
  - **Tarifas e retenções** vêm do OFX da conta do contrato, **só dentro do mês da competência** (lançamentos fora do mês geram aviso e não entram); tarifa de POS = `Adq14.tarifaPos`; retenção = histórico com retenção/bloqueio/chargeback/contestação/cancelamento/estorno/ajuste de adquirente. Conta compartilhada por vários contratos: rateio pelo bruto.
- **Laudo Operacional Mensal:** botão **"Imprimir Laudo Operacional (PDF)"** no painel. O modal pede **Empresa/Matriz** (as empresas cadastradas; ou outra empresa), Razão Social, **CNPJ válido**, o **Parecer / Notas da Controladoria** (já vem com uma sugestão com os fatos do mês, editável, até 3.000 caracteres, texto escapado) e as **assinaturas** (Gestor Financeiro e Controladoria). Abre na **pré-visualização padrão do painel** (Fechar · Imprimir / Salvar PDF · Baixar PDF), folha **A4**, linhas e cabeçalhos de tabela sem quebrar no meio da página.
  - **Cabeçalho institucional:** empresa/matriz, CNPJ, competência, escopo, data e hora de emissão e **código de verificação** `LOP-AAAAMM-<hash>` (determinístico para o mês/escopo/números).
  - **Quadros:** 1 · Indicadores de custos, taxas efetivas e antecipação; 2 · Resumo comparativo por contrato/adquirente; 3 · Reconciliação de repasses no extrato bancário (OFX), furos e pendências; 4 · Detalhamento das divergências críticas do período; depois o parecer e as assinaturas. Os números são os do painel. A emissão é registrada na **auditoria** e empresa/CNPJ/signatários ficam lembrados **no navegador** (nada novo no servidor).

### Frente 2 · FCX · Fluxo de Caixa › DFC (Extratos OFX, DFC do mês, Realizado × Previsto, Resumo Executivo Oficial): desdobramento sintético de Lote CNAB

O banco debita **um lançamento por arquivo de remessa** (CNAB / "PAGTO FORNECEDORES" / "REMESSA" / "ARQUIVO PAG…") e a DFC jogava tudo em *Pagamento a fornecedores*, embora o lote tenha pago aluguel, marketing, obras. O motor distribui o lote pelas categorias dos títulos **Pago** do Contas a Pagar do FCX, **sem alterar o extrato nem o saldo**: o desdobramento existe só numa **lista virtual** lida pela DFC (os seis consumidores da DFC passam a ler `FluxoDFC.trDFC()`); a aba **Extratos OFX** continua mostrando os lançamentos originais.

1. **Etapa 1 · consumo 1 para 1 antes:** as saídas detalhadas já casadas com um título (vínculo gravado `cp` da v14.09 ou casamento em memória: valor e fornecedor, ±5 dias úteis) consomem o título; **um título consumido nunca é contado duas vezes**.
2. **Etapa 2 · títulos candidatos:** títulos **`Pago`** do FCX → Saídas na **mesma data** do lote, com **tolerância configurável de ±0 a ±3 dias úteis** (padrão ±1), ainda não consumidos. O Previsto e o Pago fora do prazo ficam de fora.
3. **Etapa 3 · agrupar por Categoria DFC** (Conta Contábil → De-para FCX → DFC): o lote vira **um filho por categoria + o resto** (o que não foi explicado), com **alocações virtuais que abatem exatamente de Pagamento a fornecedores** (o resto permanece lá). **Trava de teto:** o total desdobrado nunca passa de |lote|; se os títulos do dia passam do lote, o excedente é cortado **por prioridade** (data exata, maior valor primeiro, só títulos que cabem inteiros) ou **proporcionalmente** (configurável) e sai o alerta **"Excedente Contas a Pagar sem cobertura CNAB no dia"**. Total de saídas, soma dos lançamentos e **SALDO FINAL (EXTRATO)** ficam **idênticos** ao banco: o plano confere a soma em centavos (por conta, por dia e no total) e, se houver qualquer diferença, **desliga o desdobramento daquele cálculo** e a DFC usa os lotes inteiros.
4. **Etapa 4 · Extratos OFX:** o lote é **detectado pelo histórico** (só quando já cai em *Pagamento a fornecedores*, sem vínculo 1 para 1) e qualquer saída pode ser **marcada / desmarcada como Lote CNAB** (grava `isLoteCnab` no lançamento: `true` força, `false` desmarca a detecção, ausente = automático). A linha ganha o **selo** "Desdobrado via Contas a Pagar: X títulos · R$ Y realocados de Fornecedores" com **detalhe expansível** (categoria × títulos × valor, resto e lote) e o botão **"Recalcular Desdobramento CNAB"** fica **ao lado do filtro de mês** (Realizado × Previsto, DFC do mês e Extratos OFX): relê as saídas do FCX, refaz o plano e regrava a base mensal. O painel "Desdobramento de lotes CNAB" (quem pode importar extratos) mostra os lotes do mês, os alertas, a conferência (extrato = DFC) e a configuração (`config/dfc_cnab17`: tolerância e modo da trava).
- **Reflexo:** DFC do mês, **Realizado × Previsto** e o **Resumo Executivo Oficial** passam a ler a lista desdobrada (Aluguel, Marketing, Obras com os valores dos títulos; o total de saídas não muda).

### Complemento · Contas a Pagar / Baixas do ERP em **dois layouts** (FCX · Saídas e DFC · Desdobramento CNAB)

Os dois lugares leem os arquivos pelo **mesmo leitor** (`PAGTO17`, sem tela, só código) e **detectam o layout sozinhos**, sem perguntar ao usuário: a importação de **Saídas** do FCX e o botão novo **"Importar Baixas do ERP (CNAB)"** da DFC (ao lado de "Recalcular Desdobramento CNAB"; só as linhas **Pago** entram por ele, o FCX importa todos os status como sempre). Aceita `.csv` (UTF-8, com BOM ou Windows-1252; `,` ou `;`), `.xlsx` e `.xls`. Tudo atrás de `gestao_v1417`; desligada, o FCX volta ao leitor de sempre e a DFC não mostra os botões novos.

- **Layout A · Contas a Pagar atual (CSV/XLSX):** colunas `Status`, `Fornecedor`, `Valor Pago`/`Valor`, `Data de Pagamento`, `Conta Contábil`, `Centro de Custo`, `Conta Bancária` (**quando vazia, usa `Banco de Pagamento`**) e `Forma de Pagamento`. Valores `R$101355.76`, `R$ 1.234,56` e `1.234,56`; datas `DD/MM/AAAA` → ISO em `dataPagamento` (sem data de pagamento cai no `Vencimento`). O `date` da saída continua sendo o vencimento: **nenhum cálculo do FCX muda**.
- **Layout B · ERP antigo ("Relação dos Títulos Pagos", abas `PGTO.*` / `AgendaPagto`):** cabeçalho **dinâmico** (procurado nas 80 primeiras linhas: `Vlr Líquido`, `Pagamento`, `Item`, `Fornecedor`, `Conta`); lê as abas `PGTO.*` (ou, se não houver, a `AgendaPagto`). Ignora **"Baixa Estornada"** em `Instruções`, as contas internas (CONCILIAÇÃO GETNET/CREDSYSTEM, DEVOLUÇÕES EFETUADAS, RESILIENZA NEGÓCIOS, CAIXA BENEFÍCIOS, 001-CAIXA, SDIGITAL, RECEITAS NÃO OPERACIONAIS) e a Forma Pagto `4-CR` (crediário); a linha de total não conta. A conta perde o prefixo numérico (`070-ESPOSENDE -SANTANDER` → `ESPOSENDE -SANTANDER`). Grava `status = pago`, `dataPagamento = Pagamento`, `valor = Vlr Líquido`, observação = Descrição do Título, centro = Nome Loja (ou "Gestão") e a forma de pagamento.
- **Saída gravada** (campos novos, aditivos): `dataPagamento`, `contaPagamento`, `item`, `itemNome` e `erp17` (`A`/`B`). Ids **estáveis** (`erp17-<A|B>-<hash + ocorrência>`): importar o mesmo arquivo de novo atualiza em vez de duplicar. Contas e centros de custo novos são criados como no leitor de sempre, e o **popup de crítica de carga** informa layout, abas lidas, estornadas, internas, crediário, itens sem vínculo e contas sem cadastro.
- **Item (ERP antigo) → Conta Contábil / Categoria DFC:** tabela padrão com **89 Itens** (fornecedores 005/008/158/350/351/389/477, Credsystem 388, pessoal 187…510, ocupação 337/419/468/469, utilidades, impostos, marketing, tarifas, administrativas e investimento 320/375/376/377/475/483), com as contas exatas do catálogo oficial do FCX. Botão **"Itens do ERP"** (DFC; permissão `fcx.dfc.regras`): editar conta e categoria, marcar **ignorar**, acrescentar Itens novos e ver, ao lado, o que o De-para FCX → DFC diz para a mesma conta (aviso quando diverge). Só as **diferenças** da tabela padrão ficam no servidor (`config/dfc_item17`); "Salvar e reaplicar" atualiza a conta das Saídas do layout antigo já gravadas. **No desdobramento, o Item tem precedência sobre o De-para pela Conta Contábil.**
- **Para conferir (marcados `revisar`):** Item **415 Partes Relacionadas** (→ Outros pagamentos) e **012 Transferências** (→ transferência): confira contra o OFX. Itens cujo nome o ERP não informou (marketing 215…485; viagens, alimentação, locomoção e veículos 314…476; TI 328/333/443; seguros 421/422/424/459) entram por **grupo** e estão marcados `generico`; 445, 446, 205, 158, 350, 368/369, 405/460 e 152 foram mapeados por suposição. Revise e ajuste em "Itens do ERP".
- **Desdobramento CNAB:** passa a usar `dataPagamento` (e a `contaPagamento` para filtrar pelo extrato: nome igual, mesmas palavras em qualquer ordem ou subconjunto de 2+ palavras); títulos **sem** `contaPagamento` não são filtrados (compatível com o que já estava gravado) e, quando a conta do arquivo não existe no cadastro de Contas Bancárias, o plano avisa ("contas sem cadastro"). Mesmo lote com títulos de contas diferentes: cada extrato só consome os da própria conta.
- **Permissões:** importar baixas = `fcx.dfc.importar` + `fcx.editar`; editar Itens = `fcx.dfc.regras`. Auditoria: "Importar Baixas do ERP (CNAB)".
- **O Painel lê o cache de Saídas do FCX:** depois de importar pela tela do FCX, use **Recalcular Desdobramento CNAB** na DFC para refazer o plano. A conta de pagamento da Saída fica fixada na importação (a edição dos Itens só reaplica com "Salvar e reaplicar").
- **Exceção à Regra de Ouro (autorizada):** em `fcx.html` mudou **só** a importação de Saídas (`importSaidasFile` → leitor novo quando o recurso está ligado e o layout é reconhecido; senão o corpo original, agora `importSaidasLegado`). Três regiões idênticas por hash: antes da exceção (md5 `3985ab53…`, inclui `isVencido`, Orçamento, `buildCashBook`, `buildAggregated` e gráficos), o bloco central (Recebível Diário, popups, leitura de planilhas) e de `window.FCXAPI` ao fim. Novo md5 do `fcx.html`: `640800e0547886185e7231087f3260d0`. Layout não reconhecido (inclusive o padrão antigo do FCX sem `Data de Pagamento`) cai no leitor de sempre.

### Regra de Ouro e testes

- `contabilidade.html` e `contabilidade_v1391.html` byte a byte; **`fcx.html` com uma única exceção autorizada** (a importação de Saídas aceitar os dois layouts do ERP, atrás de `gestao_v1417`; todo o resto idêntico por hash, ver o Complemento); os três blocos protegidos do painel (OFX/contas, `ADQ_CFG` → `PARTE_EXTRATO` e Credsystem) e `CP_OFX`, `DFC_REGRAS_PADRAO` e `DFC_CATEGORIAS` com o **mesmo md5** (o novo código mora em `ADQ17`/`Adq17` e `CNAB17`/ganchos de `FluxoDFC`, todos atrás de `g17()`).
- `tests/teste-cartoes-kpis-cnab-1417.mjs` — **122 verificações** (só Node + código real do painel, dados fictícios): KPIs de cartões (bruto, diferença, taxa efetiva, MDR a maior/a menor, antecipação e prazo médio, tarifas e retenções só do mês, realização, furos, a menor/a maior, virada de mês, Credsystem e informativos, escopo por contrato, CSV) e o **Laudo** (HTML/PDF: 4 quadros, parecer editável e escapado, assinaturas, código de verificação, A4 sem cortar tabelas, prévia padrão, auditoria); e o desdobramento CNAB: **(a)** consumo 1 para 1 sem duplicidade, **(b)** realocação para Aluguel/Marketing/Obras abatendo de Pagamento a fornecedores, **(c)** preservação exata das saídas do OFX e trava de teto (por prioridade e proporcional, tolerância 0–3, fim de semana → segunda-feira), marcação manual, FCX indisponível, permissões e **recurso desligado ≡ v14.16**.
- `tests/teste-baixas-erp-layouts-1417.mjs` — **96 verificações** do Complemento (Node + código real do painel e do `fcx.html`, dados fictícios; roda com `XLSX_PATH=node_modules/xlsx` para as leituras de `.xlsx`/`.xls`): **(a)** CSV atual com `Conta Bancária` vazia → fallback para `Banco de Pagamento`, valor `R$101355.76` e `1.234,56`, datas DD/MM/AAAA → ISO; **(b)** Excel legado (`PGTO.JANEIRO26` e `AgendaPagto`) ignorando "Baixa Estornada" e as contas internas de conciliação, removendo o prefixo `070-` e classificando os Itens **468, 187, 475 e 217** no desdobramento CNAB; mais UTF-8/BOM/Windows-1252/`;`, XLSX com células de data, detecção do cabeçalho em qualquer linha, Itens editáveis, idempotência, desempenho (6.720 títulos × 56 lotes) e o código real do `fcx.html` (hashes das regiões protegidas, recurso desligado ≡ leitor de sempre).
- `tests/teste-economia-netlify-1410.mjs`: novo baseline de botões **518 / 604 / 398**; `tests/teste-dfc-regras-backup-1413.mjs`: o stub de `FluxoDFC` ganhou `trDFC()` e `g17`.
- Fora do ZIP: roteiro no **Chromium real com o servidor local e o Postgres** **51/51**, com o recurso desligado (tela da v14.16) e ligado: Painel Executivo, Laudo (prévia A4 com Fechar / Imprimir / Baixar PDF e o PDF baixado de verdade), detecção dos lotes, selo e detalhe, marcar / desmarcar, Recalcular, configuração gravada no servidor, persistência depois de recarregar e desligar o recurso voltando à v14.16.

### Limites a saber (v14.17)

- **Títulos sem conta de pagamento:** o Contas a Pagar do FCX no layout padrão antigo (e as Saídas gravadas antes do Complemento) **não tem conta bancária nem data de pagamento**: para esses títulos o casamento com o lote continua só por **data ± tolerância de dias úteis**, sem filtro de conta. Com o Complemento, as Saídas importadas pelos layouts do ERP guardam `dataPagamento` e `contaPagamento` e o desdobramento filtra pela conta do extrato. Com mais de um lote no mesmo dia em contas diferentes e títulos sem conta, eles são divididos pela ordem do plano; revise com o selo de cada linha.
- A **detecção automática** exige texto de lote no histórico **e** classificação do lançamento em *Pagamento a fornecedores* (as regras padrão da DFC não classificam, por exemplo, "ARQUIVO PAG FORNECEDORES" ali: crie a regra ou use **Marcar como Lote CNAB**). As regras padrão não foram alteradas.
- O **bruto conciliado** do painel é a base de cálculo das taxas (para a SafraPay, os Recebíveis); a comparação ERP × adquirente usa a Agenda de Vendas. Tarifas e retenções **só entram se estiverem no mês da competência** no OFX da conta do contrato.
- Sem o **Contas a Pagar do FCX carregado** (FCX ainda lendo ou indisponível) o painel avisa e a DFC segue com os lotes inteiros; "Recalcular Desdobramento CNAB" tenta de novo. O plano só muda quando o usuário recalcula ou marca/desmarca (não relê o FCX sozinho a cada tela).
- O PDF do laudo é gerado pelo mesmo gerador A4 do painel (html2canvas + jsPDF, bibliotecas carregadas da CDN); sem acesso à CDN use "Imprimir / Salvar PDF".

## v14.16 · DFC · Extratos da Caixa: OFX sem perda de lançamentos e extrato em Excel (.xls / .xlsx) (recurso `gestao_v1416`)

Recurso novo, **independente dos anteriores** (não depende da `gestao_v1414`/`gestao_v1415`). Ativo na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção" (vale na hora, sem recarregar). **Desligado = comportamento da v14.15.1** (mesmo botão, mesma leitura, mesma gravação). Nenhuma migração, variável de ambiente, rota ou mudança no servidor: os extratos continuam na coleção `extratos` (o servidor não valida o conteúdo das transações).

### 1 · O defeito: lançamentos perdidos nos extratos da Caixa

- **Causa raiz** (extratos reais de jan/2026, `BANKID 0104`): a Caixa repete o **mesmo `<FITID>` / `<CHECKNUM>`** (o código do terminal: `324200`, `064800`, `094300`…) em dezenas de depósitos de R$ 2.000,00 **do mesmo dia** e também entre `DEB PIX CHAVE` (−R$ 157.941,00) e `TAR PIX` (−R$ 8,50). O painel usava o FITID como identidade única: o leitor (`OFX.ler`) devolvia `id = FITID`, a conferência de duplicadas (`importarOFX`: `existentes`) e a gravação (`gravarExtrato`: `Map` por id) descartavam tudo que repetisse o id. Resultado: **832 dos 869 depósitos** (lidos R$ 70.865,50 de R$ 1.245.035,50) e as **20 tarifas PIX** (−R$ 170,00) sumiam.
- **Correção:** a identidade passa a ser **conteúdo + ocorrência**, nunca o FITID sozinho. `OFX16.planejar` compara o arquivo com o que já está gravado **como multiconjunto** (cada lançamento gravado "cobre" no máximo um do arquivo; o que sobra é novo), em três passadas, da mais exata à mais frouxa: (1) **FITID + data + valor + histórico** (reimportar o mesmo arquivo); (2) **FITID + data + valor** (o banco só reescreveu o texto do histórico entre duas exportações — continua sendo o mesmo lançamento); (3) **documento + data + valor**, só entre origens diferentes (**OFX × Excel** do mesmo período).
- **Id do lançamento novo:** o próprio **FITID** quando está livre na conta (compatível com tudo que já estava gravado: classificações manuais, vínculos, referências) e, quando já existe, **`FITID~hash(data|valor|histórico)[#n]`** com o FITID original guardado em `fid`. O id é único na conta e **determinístico** para o mesmo conteúdo; sem FITID no arquivo vale o hash do conteúdo + a ocorrência no arquivo, como antes. O `OFX.ler` original (região protegida) não foi tocado: a leitura nova é `OFX16.ler` (mesma leitura, mais o texto completo para o cruzamento PIX), fora da região protegida.
- **Reimportar o MESMO arquivo continua bloqueado** (0 novos), inclusive dois arquivos que se sobrepõem. **Mesmo FITID com data/valor diferentes** (outro mês, outro depósito) agora **é** um lançamento novo. **Dados gravados pelo caminho antigo** (um lançamento por FITID) são **completados** quando o mesmo arquivo é importado de novo: os que já existiam não são duplicados e mantêm o id.
- **Gravação em partes por tamanho:** cada documento `extratos/<conta>_<AAAA-MM>_<n>` fica abaixo de **~200 KB** (limite do banco do claude.ai: 256 KiB) e de 900 lançamentos; antes eram só 900 por documento. A gravação nunca descarta: se um id repetido escapasse do planejamento, ganha sufixo `#n`.
- **Transparência:** a confirmação mostra, por arquivo, os lançamentos, **créditos e débitos do arquivo**, quantos são novos × já gravados e avisa quando lançamentos compartilham o mesmo código ("todos são gravados, nenhum é descartado"). O popup de crítica de carga (v13.99) usa a mesma contagem.

### 2 · Extrato em Excel (.xls / .xlsx) da conta

- O botão vira **"Importar Extrato (OFX / Excel)"** e aceita `.ofx`, `.xlsx` e `.xls` (vários arquivos de uma vez, misturando formatos). O Excel **não traz a conta**: abre-se a janela **"Conta bancária do extrato em Excel"** com a **Conta Bancária obrigatória** (sem escolher, "Continuar" não avança; se só houver uma conta da Caixa, ela já vem marcada) e a escolha da **data a usar**: *Data Lançamento* (padrão: o dia em que o valor entrou no saldo) ou *Data Movimento*; se a escolhida estiver vazia na linha, vale a outra. Conta que não é da Caixa (banco 104) gera apenas um aviso.
- **Leitor da Caixa** (`OFX16.lerExcelLinhas`): aba `Extrato` (ou a primeira que tiver o cabeçalho); o cabeçalho é procurado nas 80 primeiras linhas por `Data Lancamento`, `Data Movimento`, `Histórico`, `Documento`, `Valor Lançamento`, `Saldo`, `CPF/CNPJ`, `Nome/Razão Social` (sem diferenciar acento, caixa ou pontuação). **Ignora** linhas de saldo (`SALDO DIA`, `SALDO ANTERIOR`…) e valor zero (inclui `Valor Lançamento = 0` com documento `000000`); linhas sem data ou sem valor são contadas e informadas.
- **Valores brasileiros:** `- 136.200,00` (sinal antes, com espaço comum ou **NBSP `\u00A0`**) → `-136200.00`; também `1.234,56`, `136.200,00-`, `(1.234,56)`, `1.234,56 D/C`, `R$ 10,50` e célula numérica. **Datas:** `dd/mm/aaaa [hh:mm]`, `aaaa-mm-dd`, `AAAAMMDD` ou número de série do Excel.
- **CPF/CNPJ e Nome/Razão Social:** o nome e o CPF/CNPJ formatado entram no **histórico** (até 140 caracteres; o CPF/CNPJ nunca é cortado) e ficam em `nm`/`cd`; o texto completo vai ao **cruzamento com Fornecedores e Clientes** (o CNPJ da coluna é reconhecido mesmo fora do histórico) e as **regras de transferência entre contas próprias** (termos como `ESPOSENDE CALCADOS`) enxergam o nome. CPF mascarado (`***.123.456-**`) é ignorado.
- **Saldo final do extrato** (card "Saldo final (extrato)"): o saldo da **última linha válida** do período, em ordem cronológica (o arquivo pode vir do mais antigo ao mais novo ou o contrário); sem saldo nas linhas de movimento, o da última linha `SALDO DIA`.
- **Excel × OFX do mesmo período:** o Excel depois do OFX **não duplica** (documento + data + valor) e **completa** os lançamentos do OFX com CPF/CNPJ e nome, refazendo o cruzamento (sem mudar histórico, id nem classificação manual); o OFX depois do Excel também não duplica. Os lançamentos do Excel têm origem marcada (`o: "x"`) e id `x<documento>` (sem documento: `xh<hash>`); `.xls` (Excel 97-2003) e `.xlsx` usam o mesmo leitor (SheetJS, já usado pelo painel).

### 3 · Limpar / reimportar os extratos de uma conta no mês

Na aba **Extratos OFX** (só quem tem `fcx.dfc.importar`), o botão **"Limpar / reimportar extratos do mês…"** abre a janela com as contas que têm extrato no mês selecionado (e a contagem de lançamentos de cada uma). **"Limpar o mês"** remove **de uma vez** todos os documentos da conta naquele mês (não toca em outros meses nem outras contas) depois de uma confirmação que diz quantos lançamentos saem, quantos têm **classificação manual (que se perde)** e que não tem volta, e **recalcula a DFC do mês**; **"Limpar e reimportar…"** faz o mesmo e abre a janela "Reimportar extrato" com o seletor de arquivos (OFX, `.xlsx` ou `.xls`), já com a conta lembrada. Sem escolher a conta, nada é apagado. O reprocessamento do cruzamento com Fornecedores continua no botão que já existia.

### Regra de Ouro e testes

- `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` byte a byte; os três blocos protegidos do painel (OFX/contas, `ADQ_CFG` → `PARTE_EXTRATO` e Credsystem) com o **mesmo md5**; a lógica nova mora no módulo `OFX16`/`FluxoDFC.importar16` (fora das regiões protegidas) e os ganchos em `FluxoDFC` são pequenos e todos atrás de `g16()`.
- `tests/teste-extratos-caixa-1416.mjs` — **70 verificações** (só Node + código real do painel, dados fictícios): recurso e Regra de Ouro; **o defeito reproduzido com o recurso desligado** (16 de 895 lançamentos do arquivo de teste; 11 dos depósitos e nenhuma tarifa PIX) e a correção ligada (869 depósitos = R$ 1.245.035,50, 20 TAR PIX = −R$ 170,00, DEB PIX CHAVE); reimportação bloqueada, arquivos sobrepostos, histórico reescrito, mesmo FITID em outro mês; dados antigos completados sem duplicar; Excel (`.xlsx` e `.xls` reais): cabeçalho em qualquer linha, `SALDO DIA` e zero ignorados, NBSP e sinal antes do número, CPF/CNPJ e Nome, saldo final, ordem decrescente, conta obrigatória, Excel × OFX; cruzamento pelo CNPJ do Excel e regra de transferência; limpar/reimportar; partição por tamanho; recurso desligado ≡ v14.15.1. O leitor de planilhas é o SheetJS (`xlsx`), **fora do pacote** (sem `node_modules`): para rodar os blocos de arquivo `.xlsx`/`.xls` use `npm i --no-save xlsx@0.18.5` (ou `XLSX_PATH=/caminho/xlsx`); sem ele esses blocos aparecem como PULADOS.
- `tests/teste-economia-netlify-1410.mjs`: novo baseline de botões **514 / 597 / 394** (só o botão "Limpar / reimportar extratos do mês…").
- Fora do ZIP: roteiro no **Chromium real com o servidor local e o Postgres** (**31/31**): recurso desligado (o defeito no navegador) e ligado; OFX da Caixa sem perda (card "Entradas" R$ 1.245.036); reimportação bloqueada; limpar e "limpar e reimportar" pela tela; `.xlsx` e `.xls` com a Conta Bancária obrigatória, reimportação bloqueada, Excel × OFX nos dois sentidos, vínculo com fornecedor pelo CNPJ do Excel e card "Saldo final (extrato)".

### Limites a saber (v14.16)

- Não havia **amostra real do Excel da Caixa** para validar o leitor: ele segue o layout descrito (cabeçalhos, `SALDO DIA`, `000000`, NBSP, `CPF/CNPJ`, `Nome/Razão Social`) e é flexível na posição do cabeçalho, nas datas e nos valores. Se o arquivo real tiver outra coluna de data ou saldo, a janela de importação mostra o resumo (créditos, débitos, ignoradas) **antes** de gravar, e "Limpar e reimportar…" desfaz uma importação ruim.
- **Limpar o mês perde as classificações manuais** dessa conta nesse mês (a confirmação informa quantas). Dados de outros meses e contas não são tocados.
- A "Data Lançamento" é a data padrão do Excel; se o seu OFX usa o dia do movimento, escolha "Data Movimento" na janela (o mesmo extrato importado com datas diferentes vira lançamentos diferentes).
- Lançamentos antigos já perdidos só voltam importando de novo o arquivo (OFX ou Excel) com o recurso ligado; o painel não tem como recuperá-los sozinho.

## v14.15.1 · Ajuste pontual: Tela Única da Conciliação de Cartões (3 sub-abas, fluxo em 3 etapas, sub-aba legada oculta), ERP gravado em pedaços de JSON puro e Credsystem (Adq 304) conciliada com o OFX (mesmo recurso `gestao_v1415`)

Não há recurso novo: o ERP em pedaços, a Credsystem e as 3 etapas valem com a `gestao_v1415` (que depende da `gestao_v1414`); com ela desligada a tela da Conciliação de Cartões e o servidor continuam sendo os da v14.14. A **Tela Única de navegação** (3 sub-abas, abertura na Conciliação por Contrato / CNPJ e sub-aba legada oculta) vale com a `gestao_v1414` ativa, como pedido; com a `gestao_v1414` desligada a Auditoria de Adquirentes é a de sempre (v14.13). Regra de Ouro preservada (`fcx.html`, `contabilidade.html`, `contabilidade_v1391.html` e os três blocos protegidos do painel com o mesmo md5; `ADQ_CFG` intocido). Nenhuma migração, variável de ambiente ou rota nova.

### 1 · "Gravar ERP" com o mês cheio (erro "arguments must be plain JSON data within the store's limits")

- **Causa:** o ERP de um mês era gravado em **um documento só**. O arquivo real de janeiro (≈ 43,9 mil linhas válidas, ≈ 14,2 mil já agregadas) passa de 1 MB em JSON; o banco do claude.ai aceita no máximo **256 KiB por documento** e só **JSON puro** (sem `Date`, `NaN`, `undefined` nem texto onde se espera número).
- **JSON puro na origem:** datas são sempre texto `AAAA-MM-DD`; Loja é `String(loja).trim()` sem zeros à esquerda (`005` = `5`); valores são `Number.isFinite(v) ? Math.round(v*100)/100 : 0`; tudo passa por `JSON.parse(JSON.stringify(...))` antes de gravar (`numJ`, `dataJ`, `lojaJ`, `tuplaErp` em `adq1415`).
- **Compactação + pedaços de até 250 KB:** cada linha agregada vira uma **tupla** `[Loja, Dt Venda, Dt Crédito, Adq, índice da descrição, DC, OP, Vda Bruta, MDR, Líquido, Antecipação, Tx Extra, nº de linhas]` e as descrições (`GETNET VISA CREDITO 3X`…) ficam num **dicionário** por pedaço. Chaves: `adq_erp` / **`2026-01:meta`** (resumo: arquivos importados, dias, bruto, informativos QR-LINX/CREDNOSSO, marca de gravação `rev`, nº de pedaços) + **`2026-01:p0`, `:p1`, …** (as tuplas). O empacotamento fecha cada pedaço em ≈ 236 KB e **confere o tamanho real** do documento (nunca passa de 250.000 bytes; o teto do banco é 262.144). Um mês de ≈ 14,4 mil linhas agregadas vira 5 pedaços + 1 resumo.
- **Leitura:** `loadERP` reassembla o mês (todos os pedaços da mesma marca `rev`, na ordem). Mês com pedaço faltando é marcado **incompleto**, aparece na tela com aviso e **nunca é calculado pela metade**. O `meta` é gravado por último; pedaços de uma gravação anterior (outra `rev`) são ignorados e **apagados** ao final (inclusive o documento do formato antigo da v14.15, que continua legível até a próxima importação do mês).
- **Reimportar** continua substituindo só os dias do arquivo novo; a gravação mostra "Gravando o ERP em N partes…" e o Log de Auditoria registra pedaços e o maior documento (KB).
- **Servidor** (`adq-1415.mjs`): `validarErp` aceita os ids `AAAA-MM:meta` e `AAAA-MM:p<n>` (e os ids antigos), exige `rev`, o tipo certo, tuplas de 13 campos, datas válidas, números finitos e **recusa documento > 256 KiB com 413**.

### 2 · Credsystem (Adq 304) entra: conciliação direta ERP × OFX pela Dt Crédito

- A Credsystem **não é mais descartada** na importação do ERP; o ERP guarda a **Dt Crédito** de cada linha (se a coluna não existir ou vier vazia, vale o **Vencimento**; sem nenhuma das duas a linha fica "sem Dt Crédito" e é apenas contada). **QR-LINX (303) e CREDNOSSO (372)** seguem só como resumo informativo.
- **Contrato:** o editor de contratos aceita **Adquirente = Credsystem** (Empresa/CNPJ, Conta Bancária de crédito do OFX e **Lojas do ERP** vinculadas). Sem arquivo da adquirente: o cálculo vem do ERP.
- **Dia esperado** = Dt Crédito (fim de semana ou feriado → próximo dia útil). **Líquido esperado do dia** = Σ (**Vda Líquida − Antecipação − Tx Extra**) das linhas `DC = CR` **menos** o mesmo cálculo das linhas `DC = DB` (estornos), só das lojas do contrato. Dia com líquido ≤ 0 não gera repasse a esperar (fica listado à parte).
- **Conferência com o OFX** da conta do contrato, pelo mesmo motor da v14.14: janela **D+0 a D+2 dias úteis**, créditos fracionados somados, histórico reconhecido (`CREDSYSTEM`, `CRED SYSTEM`, `PIX RECEBIDO 04670195000138`…) ou crédito de mesmo valor e data. Aparece nos KPIs (Líquido Esperado, Crédito Confirmado no OFX, Furo / Divergência) e na tabela "Por contrato"; a tela ganha o bloco **ERP × OFX direto (Dt Crédito)** com Antecipação, Tx Extra, Estornos (DB) e os créditos localizados. Na lista de arquivos do período a linha da Credsystem diz "vem do ERP" (sem reimportar/excluir lote: o cálculo não grava nada em `adq_lotes`).

### 3 · Tela Única: tudo em "Conciliação de Cartões (por Contrato / CNPJ)"

- **Só 3 sub-abas.** Com a `gestao_v1414` ativa (e a permissão `retaguarda.adq.ver`), **Auditoria de Adquirentes** mostra apenas **1 · Conciliação de Cartões (por Contrato / CNPJ)**, **2 · Regras de Taxa Contratuais** (cadastro de Contratos e Taxas) e **3 · Resumo do Fechamento**, e abre direto na primeira; a escolha do usuário em outra sub-aba é respeitada.
- **Legado oculto por inteiro.** A sub-aba **Conciliação e Cruzamento**, o painel dela e o link **"Abrir o motor original ERP × adquirente × banco"** não são sequer desenhados (nem escondidos no DOM): a lista `ConcMP.SUBS72` deixa de trazer `cruzamento` e qualquer estado antigo (`cruzamento`, `motor`, `motorOriginal` ligado ou valor desconhecido) cai na Conciliação por Contrato / CNPJ (`ecs` e `auditoria` seguem indo para as Regras de Taxa). O **código legado continua intacto no arquivo** (`renderCruzamento`, `renderMotorOriginal`, o botão `cmp-cz-original` e a lista de fábrica) e é o que roda com a `gestao_v1414` desligada, ou para um perfil sem `retaguarda.adq.ver`; a Regra de Ouro segue conferida por hash. O aviso provisório "Motor legado (v13.74)…" da primeira versão deste ajuste foi retirado, pois a sub-aba deixou de ser alcançável.
- **Fluxo único e linear em 3 etapas** dentro da sub-aba (com a `gestao_v1415`; só a v14.14 ligada mantém a tela da v14.14), **sem nenhum campo de upload de OFX**:
  1. **ERP unificado (Apuração dos Créditos):** upload do `.xlsx` único do ERP (aba `ApuraCreditos`) com todas as operadoras juntas — Getnet, SafraPay e Credsystem (QR-LINX e CREDNOSSO só como resumo informativo).
  2. **Adquirente por contrato (com validação de CNPJ):** escolhe-se o contrato e sobe-se o arquivo padrão da adquirente (CSV da Getnet ou Excel da SafraPay — "Agenda de Vendas" ou "Recebíveis de antecipação"). Antes de gravar o CNPJ do arquivo é conferido com o do contrato: **Getnet divergente é bloqueada** ("Nada foi gravado", com sugestão do contrato certo); na **SafraPay** o CNPJ do cabeçalho é o do Banco Safra, então registra-se o aviso e o lote é vinculado ao contrato escolhido. Para a **Credsystem** não há arquivo: o contrato aparece na escolha como "sem arquivo (usa o ERP)", nada é pedido e um quadro lista Conta Bancária (OFX) e Lojas do ERP de cada contrato dela.
  3. **Extrato bancário (OFX) automático via DFC:** o painel lê sozinho os extratos já importados no DFC (FCX › Extratos OFX) pela Conta Bancária de cada contrato e confere cada repasse esperado em D+0 a D+2 dias úteis; o quadro **"Extratos OFX lidos no DFC"** mostra tudo o que foi lido (com a triangulação ERP × Adquirente × Banco e a auditoria logo abaixo).

### 4 · Testes (dados fictícios)

- `tests/teste-triangulacao-erp-safra-ofx-1415.mjs` — **194/194** (eram 119 na v14.15): os blocos antigos adaptados e quatro novos — **(8)** mês de 43.951 linhas → ≈ 14,4 mil agregadas gravado em pedaços ≤ 250 KB com um armazenamento de teste que recusa > 256 KiB e valor que não seja JSON puro (reproduz o erro), relido idêntico, sanitização (`NaN`, `Date`, `undefined`, Loja com zeros), sobras, exclusão e mês incompleto; **(9)** Credsystem ERP × OFX (Dt Crédito, fim de semana/feriado, `Vda Líquida − Antecipação − Tx Extra`, estorno DB, D+0..D+2, fracionado, só valor, CNPJ no histórico, lojas do contrato, KPIs, tela, recurso desligado = v14.14); **(10)** **Tela Única — ocultação da sub-aba legada** (lista com exatamente 3 sub-abas, abertura na Conciliação por Contrato / CNPJ, "Conciliação e Cruzamento" e o link do motor original ausentes, estados antigos caindo na tela nova, `ecs`/`auditoria` → Regras, perfil sem `retaguarda.adq.ver`, módulo 7.2 desligado, **v14.14 desligada = tudo como era**, código legado ainda no arquivo); **(11)** **as 3 etapas** (ordem, upload do ERP na Etapa 1, contrato + arquivo da adquirente na Etapa 2, triangulação + auditoria + "Extratos OFX lidos no DFC" na Etapa 3, **nenhum campo de upload de OFX**, validação de CNPJ da Getnet/SafraPay, Credsystem "sem arquivo (usa o ERP)", recurso desligado = tela da v14.14).
- Navegador real + servidor real + Postgres: **54/54** (eram 33 na v14.15), incluindo o mês cheio de 43.951 linhas no `.xlsx` gravado em 5 pedaços (com o limite de 256 KiB emulado) e relido do servidor, a Credsystem × OFX de março e a Tela Única no DOM real (3 sub-abas, nada do legado na página, 3 etapas na ordem, sem upload de OFX, Credsystem sem campo de arquivo). Regressões: roteiro da v14.14 **41/41**, bateria de servidor completa, bateria legada de navegador sem falha nova, `teste-conciliacao-adquirentes-cnpj-1414` **124/124**, `teste-economia-netlify-1410` **106/106** (contagem de botões: o atalho "Abrir" do aviso provisório saiu junto com a sub-aba legada).

### Limites a saber (v14.15.1)

1. **`DC = DB` na Credsystem** foi tratado como **estorno** (subtrai do repasse), como pedido; na Getnet `DB` é modalidade débito. Confirme com um arquivo real da Credsystem se há `DB` que não seja estorno.
2. A **Dt Crédito** é lida do ERP do **mês da venda**: repasse de venda do fim do mês que cai no mês seguinte aparece como "Sem OFX" (nunca furo) se o OFX do mês seguinte não cobrir, e um dia de repasse que mistura vendas de dois meses pode mostrar diferença só pela parte do mês importado.
3. Não houve amostra real da Credsystem nem do OFX dela: os históricos reconhecidos vêm do CNPJ e do nome informados; outros textos ainda fecham por **valor + data**.
4. O banco do Artifact também limita **5.000 documentos**: cada mês do ERP usa 1 resumo + N pedaços (≈ 5 para um mês cheio); e a assinatura da coleção `adq_erp` carrega todos os meses gravados. Lotes e agendas da v14.14 também podem passar de 256 KiB no Artifact (não medido).
5. Os ids usam o formato `adq_erp` + `2026-01:meta` (equivalente a `adq_erp:2026-01:meta`) e a tupla tem um 13º campo (nº de linhas agregadas).

## v14.15 · Triangulação ERP × Adquirentes (Getnet e SafraPay) × Banco (OFX) (recurso `gestao_v1415`)

Ativa na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção" (o recurso vale na hora, sem recarregar). Depende da `gestao_v1414`: com a `gestao_v1415` desligada o painel **e o servidor** são os da v14.14 (tela, regras e redação dos avisos idênticas). Escopo: Getnet e SafraPay; a Credsystem ficou fora nesta versão e **entrou na v14.15.1** (seção acima). Regra de Ouro preservada: `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` byte a byte, os três blocos protegidos do painel (OFX/contas, `ADQ_CFG` → `PARTE_EXTRATO` e Credsystem) com o mesmo md5 e `ADQ_CFG` intocado; o leitor e o cruzamento antigos do ERP (Getnet, v13.7x) seguem como estavam e o novo módulo é separado (`ADQ15` / `Adq15`, ações `a15-*`, por cima do `Adq14` sem alterá-lo).

### 1 · ERP · Apuração dos Créditos (aba `ApuraCreditos`)

- Importação única em **Conciliação de Meios de Pagamento › Auditoria de Adquirentes › Conciliação de Cartões › ERP · Apuração dos Créditos**. Vale para todos os contratos: cada linha traz a **Loja**, que é ligada ao contrato (item 2). `.xlsx`, `.xls` e `.csv`.
- **Cabeçalhos normalizados** (aceita espaços nas pontas, como `" MDR"`, acentos e caixa). Colunas lidas: Loja, Dt Venda, Dt Crédito, Adq, Descrição, Vda Bruta, MDR, Vda Líquida, Vencimento, Antecipação, Tx Extra, OP (`VE` Venda · `CX` Prestação no POS) e DC (`DB` débito · `CR` crédito). Linhas **sem Loja ou sem Dt Venda são descartadas** (e contadas), assim como a linha de total do arquivo.
- *(Superado na v14.15.1: a Credsystem entra e é conciliada direto com o OFX.)* Na v14.15 a Credsystem (Adq 304) ficava fora: não entrava em nenhum grupo; o painel guarda só a *contagem* de linhas descartadas (nunca valor nem detalhe) e o servidor recusa (422) qualquer documento de ERP que a traga. **QR-LINX (303) e CREDNOSSO (372)** não entram na conciliação: viram um **resumo informativo** separado. Os códigos 303, 304 e 372 são fixos; o código de Getnet e SafraPay é aprendido pela descrição da própria linha.
- *(Formato superado na v14.15.1: pedaços `AAAA-MM:meta` + `AAAA-MM:p<n>`, ≤ 250 KB.)* Gravação em `adq_erp/<AAAA-MM>[__<parte>]`: agregado por **Loja × Dt Venda × Adq × Bandeira × Modalidade × OP**, um documento por competência da Dt Venda (meses grandes se dividem em partes). **Reimportar um arquivo substitui só os dias que vieram nele**; os demais dias do mês ficam. A cobertura (quais dias o ERP importado cobre) é guardada e usada na comparação, e o arquivo (nome, aba, faixa de dias) fica registrado.

### 2 · Lojas do ERP e Estabelecimentos Comerciais por contrato

- O contrato (v14.14) ganhou campos **opcionais**: **Lojas do ERP vinculadas** (ex.: `05, 28, 31`) e **ECs** (ex.: `1454475`). Cada contrato só enxerga o ERP das próprias lojas: por exemplo Lojas 05, 28 e 31 → SafraPay (EC 1454475); outras lojas → Getnet Resilienza ou Mar Aberto. `05` e `5` são a mesma loja.
- Contrato **único** da adquirente sem lojas informadas recebe o ERP inteiro dela; com mais de um contrato e sem lojas o ERP **não é adivinhado** ("sem lojas ligadas"). Uma loja ligada a dois contratos da mesma adquirente é apontada como conflito, e lojas do ERP sem contrato aparecem como "sem contrato".
- Servidor: `adq_contratos` valida `lojas` e `ecs` (listas de texto, sem repetição, com limite).

### 3 · SafraPay com dois layouts (detecção automática)

- **Agenda de Vendas** (visão *venda*: Data da Venda, Horário, Bandeira / Arranjo, Modalidade, Número do Terminal, Estabelecimento Comercial, Valor Bruto da Venda, Valor Líquido da Venda, Número Sequencial Único, Número de Autorização, Parcela…) e **Recebíveis de antecipação** (visão *pagamento*: Data do Pagamento … Valor Recebido). O botão aceita qualquer um dos dois; o layout é reconhecido pelo cabeçalho (linha 7 nos modelos), o CNPJ do Banco Safra (linha 2) só gera aviso e o arquivo é ligado ao **CNPJ do contrato** escolhido.
- **Armazenamento independente** no mesmo contrato SafraPay: os Recebíveis continuam em `adq_lotes` (competência = mês do *pagamento*) e a Agenda vai para `adq_agendas/<SAFRAPAY>__<cnpj14>__<AAAA-MM>` (competência = mês da *venda*). Uma importação nunca sobrescreve a outra; reimportar um mantém o outro byte a byte. A Agenda registra os ECs lidos; uma venda com várias linhas (uma por parcela) conta **uma vez** por **NSU + Autorização + Terminal**.
- **Agenda × Recebíveis** pela mesma chave (NSU + Autorização + Terminal): cada venda fica **Liquidada**, **Liquidada em parte** (parcelas pagas de n), **Pendente (prazo vencido)** ou **Aguardando pagamento** (o prazo previsto ainda não chegou ou os Recebíveis importados ainda não chegam lá). Vendas de 30/01 e 31/01 que liquidam em fevereiro aparecem como "liquida no mês seguinte" e passam a Liquidadas quando os Recebíveis de fevereiro são importados; recebíveis sem venda na Agenda são contados à parte.

### 4 · ERP × Adquirente (Getnet e SafraPay)

- **Getnet:** o ERP é agrupado por Dt Venda + Bandeira + Modalidade **somando OP = VE e OP = CX** e comparado com o lote Getnet aprovado do contrato, com tolerância de **± R$ 0,50 por dia**: *Conciliado ERP × Getnet*, *Diferença ERP × Getnet*, *ERP sem venda na adquirente* ou *Adquirente sem venda no ERP*. A **Antecipação** do ERP é comparada com a estimada pelo contrato (tolerância: a maior entre R$ 1,00 e 1%).
- **SafraPay:** o ERP das lojas ligadas ao EC é comparado com a **Agenda de Vendas** por Dt Venda + Bandeira; diferença de modalidade/parcelamento com valor igual é sinalizada à parte ("modalidade diferente").
- **Cobertura parcial nunca vira divergência falsa:** dia que o ERP importado não cobre, ou que a Agenda/lote não cobre, aparece como informativo ("fora da cobertura"), não como diferença.

### 5 · KPIs da Auditoria (triangulação)

Painel **Triangulação · ERP × Adquirente × Banco (OFX)**, por contrato ou consolidado: **Bruto ERP** · **Bruto Adquirente** · **Diferença ERP × Adquirente** · **Líquido Esperado (após MDR e Antecipação)** · **Crédito Confirmado no OFX** · **Furo / Divergência de Repasse** (furo + a menor + a maior). Mais: comparativo por contrato com só as divergências (opção), Agenda × Recebíveis, resumo informativo (QR-LINX, CREDNOSSO) e **exportação em `.csv`**. O Líquido Esperado e o Crédito Confirmado vêm da auditoria de repasse da v14.14 (não foram refeitos).

### 6 · Busca nos extratos OFX / DFC (revisão do Bloco 1)

As garantias da revisão da v14.14 (item 4b) foram **reauditadas com testes próprios** e seguem valendo sob o novo recurso: carga **direta do servidor/Postgres** de contas e extratos (nunca depende de a FCX ter sido aberta) ao abrir a Auditoria, ao importar e ao clicar **Recalcular**; conta casada por ID e por Banco + Agência + Conta normalizados; varredura de **todos** os créditos (valor > 0) qualquer que seja a categoria na DFC; históricos da Getnet (`GETNET`, `PAGAMENTO CARTAO DE DEBITO/CREDITO`, `ANTECIPACAO GETNET`, `LIQ GETNET`, `VISA ELECTRON`, `MAESTRO`, `ELO DEBITO`…) e da SafraPay (`SAFRA`, `SAFRAPAY`, `BANCO SAFRA`, `CREDITO CARTAO`, `LIQ RECEBIVEIS`, `TED 422`…) com *fallback* por valor + data; créditos fracionados do mesmo dia somados; janela D+0 a D+2 úteis (± R$ 0,10); débito de aluguel/tarifa de POS explicando o líquido a menor; período lido do 1º dia da competência ao 5º dia útil do mês seguinte (virada de mês, ex.: 30–31/01 liquidando em 02/02). O que a v14.15 acrescenta: o **Recalcular** também relê `adq_agendas` e `adq_erp`; o aviso de conta sem extrato passa a dizer *"Nenhum lançamento OFX encontrado no DFC para a conta [Nome] no período (…)"* (a v14.14 dizia "entre … e …") e **nunca** vira "Furo de repasse"; leitura recusada pelo servidor (HTTP 403) é erro explícito na tela, também nunca furo; o painel **"Extratos OFX lidos no DFC para esta conta"** (Data, Conta, Histórico/MEMO, Valor, Status *Casado com Lote* ou *Crédito OFX sem Lote correspondente*) acompanha a triangulação.

### 7 · Servidor, permissões e backup

- Arquivo novo: `netlify/lib/adq-1415.mjs` (`validarAgenda`, `validarErp`, `validarContratoExtras`, `protegerAdq1415`). Alterados: `documentos.mjs` (chama o gancho depois do `protegerAdq1414`), `regras.mjs` (`adq_agendas` e `adq_erp` admin/admin), `permissoes.mjs` (ler: `retaguarda.adq.ver`; gravar: `retaguarda.adq.importar`), `backup-escopo-1413.mjs` (as duas coleções entram na frente "Auditoria de Adquirentes e conciliação", nuvem e `.json`, iguais).
- O servidor só valida com o recurso ligado; recusa (422) agenda cuja chave não seja SAFRAPAY + CNPJ + competência da venda, ERP com id diferente da competência, formato inválido, grupo fora da competência (a recusa à Credsystem foi retirada na v14.15.1) e documento de contrato com `lojas`/`ecs` inválidos (também no ramo de ambiente). **Agendas e ERP não são promovidos** por "Liberar Versão em Produção" (são dados do ambiente, como contratos e lotes). Nenhuma migração, variável de ambiente ou rota nova.

### 8 · Testes (dados fictícios)

- `tests/teste-triangulacao-erp-safra-ofx-1415.mjs` — **119/119 na v14.15 (176/176 na v14.15.1)** (só Node, CNPJs gerados): recurso e Regra de Ouro; leitor do ERP (`" MDR"`, linhas sem Loja/Dt Venda, Credsystem fora, QR-LINX e CREDNOSSO informativos, VE + CX, DB/CR, `.csv`, 30 mil linhas); gravação por competência (mesclagem por dia, partes, exclusão); SafraPay nos dois layouts e armazenamento independente; Agenda × Recebíveis (liquidada, em parte, pendente, aguardando, virada de mês); ERP × Getnet (VE + CX, ± R$ 0,50, antecipação) e ERP × Agenda SafraPay (loja ligada, modalidade, cobertura parcial); KPIs; carga automática do DFC/OFX sem abrir a FCX, créditos fracionados, 30–31/01 → 02/02 e aviso sem OFX; validadores do servidor, ACL e backup; recurso desligado = v14.14.
- Navegador real + servidor real + Postgres, com **arquivos fictícios** (`.xlsx` de ERP, Agenda e Recebíveis gerados na hora): **33/33**. Regressões: o roteiro da v14.14 (com o recurso novo desligado) **41/41**, toda a bateria de servidor da v14.14 e os testes do painel (`teste-conciliacao-adquirentes-cnpj-1414` 124/124; `teste-economia-netlify-1410` com a contagem de botões da v14.15).

### Limites a saber

1. **Os formatos foram construídos pelas listas de colunas**, sem amostra real da Agenda de Vendas nem da Apuração dos Créditos. Se um arquivo real tiver coluna com outro nome, a leitura recusa com a mensagem "Não encontrei o cabeçalho…" e dá para ajustar o mapeamento.
2. O código da coluna **Adq** só é fixo para 303 (QR-LINX), 304 (Credsystem) e 372 (CREDNOSSO); Getnet e SafraPay são reconhecidas pela **descrição** da linha (e o código passa a ser aprendido dentro do arquivo).
3. **"Valor Bruto da Venda" por parcela ou por venda:** a Agenda conta o bruto **uma vez** quando ele é igual nas linhas repetidas da mesma venda e **soma** quando difere.
4. **Competências diferentes:** a Agenda é do mês da *venda*; Recebíveis e OFX são do mês do *pagamento*. Por isso o furo só é apontado quando o OFX cobre D+0 a D+2 do repasse.
5. Ler os extratos exige a permissão do DFC (`fcx.dfc.ver`); sem ela a tela mostra o erro do servidor (não o furo).
6. O ERP precisa ter as **lojas ligadas a cada contrato** para a comparação; sem isso só há o resumo.
7. Em **Produção e Falco**, nada disto aparece antes de "Liberar Versão em Produção".

## v14.14 · Conciliação de Cartões por contrato (Adquirente + Empresa/CNPJ) × Conta Bancária de Crédito (OFX) (recurso `gestao_v1414`)

Ativa na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção" (o recurso vale na hora, sem recarregar). Com o recurso desligado, o painel **e o servidor** são os da v14.13. O escopo é **somente** o elo *arquivos das adquirentes (Getnet e SafraPay) × Regras de Taxa por CNPJ × Extratos Bancários (OFX do FCX)*: o leitor e o cruzamento do **ERP não foram tocados** (o ERP segue opcional e desacoplado, na aba "Conciliação e Cruzamento") e a **Credsystem** segue em aberto. A Regra de Ouro foi conferida por hash: OFX/contas, adquirentes e FCX (`ADQ_CFG` → `PARTE_EXTRATO`) e Credsystem estão idênticos; `fcx.html` e os dois `contabilidade*.html` não foram tocados. Todo o código novo é um módulo próprio (`Adq14`) ligado por ganchos em tempo de execução.

### 1 · Contrato com a "Conta Bancária de Crédito (OFX)" obrigatória

- Em **Conciliação de Meios de Pagamento › Auditoria de Adquirentes › Regras de Taxa Contratuais** aparece o painel **Contratos × Conta Bancária de Crédito (OFX)**. Um contrato é **Adquirente + Empresa/CNPJ**; o campo **Conta Bancária de Crédito (OFX)** é obrigatório e lista **só as contas já cadastradas** no painel (as mesmas do FCX / Extratos OFX). Exemplo: GETNET · Resilienza → Conta A; GETNET · Mar Aberto → Conta B; SAFRAPAY · Resilienza → Conta C.
- A empresa precisa ter **CNPJ no cadastro** (Empresas · Razão Social / CNPJ): sem ele o contrato não é criado e a importação é bloqueada, porque a trava de CNPJ do upload não teria o que conferir.
- Regras de taxa por Empresa/CNPJ que ainda não têm contrato aparecem como **pendentes**, com o botão "Vincular conta". As taxas continuam sendo as de **Regras de Taxa** (adquirente + bandeira + Empresa/CNPJ; sem regra da empresa vale a Todas / Padrão): fonte única, sem duplicar cadastro.
- Servidor: a coleção `adq_contratos` recusa (422) contrato sem conta ou com conta que não exista na base (também no ramo de ambiente).

### 2 · Importação isolada por contrato e lista "Arquivos carregados no período"

- Nova sub-aba **Conciliação de Cartões** (a 2ª, depois de "Conciliação e Cruzamento"). O primeiro passo é **escolher o contrato**; só então aparece o seletor de arquivo. A tela mostra o CNPJ, a **conta vinculada** e as **taxas cadastradas** do contrato.
- Cada arquivo vira **um lote por competência** guardado na chave **Adquirente + CNPJ + Competência** (`adq_lotes/<adq>__<cnpj14>__<AAAA-MM>`). Importar GETNET · Mar Aberto regrava **somente** os lotes de GETNET · Mar Aberto daquele mês; GETNET · Resilienza, SAFRAPAY e qualquer outro CNPJ ficam intactos **por construção** (e o servidor recusa, com 422, qualquer lote cujo identificador não bata com adquirente + CNPJ + competência do conteúdo). A tela avisa "substitui o lote de dd/mm hh:mm" antes de gravar.
- **Arquivos carregados no período** (por competência, com chips para pular de mês): Adquirente, Empresa/CNPJ, **Conta vinculada**, **Qtd. de transações**, **Valor bruto**, **Líquido esperado**, arquivo e data, com **Reimportar** (só aquele lote: o arquivo pode ter outros meses, mas só a competência escolhida é substituída) e **Excluir** (dupla confirmação; só aquele lote). Remover um contrato não apaga os lotes.
- **Segurança do upload:** o CNPJ do arquivo Getnet precisa ser o do contrato escolhido; se for outro, a leitura é **bloqueada antes de gravar**, a tela cita os dois CNPJs e sugere o contrato certo (botão "Usar o contrato …"). O cabeçalho da SafraPay traz o CNPJ do **Banco Safra** (58.160.789/0001-28 no modelo): não bloqueia, vira aviso, o lote é **vinculado ao CNPJ do contrato** e o **Estabelecimento Comercial** (1454475) fica registrado no lote; se esse EC já foi importado para outro CNPJ, a tela avisa.

### 3 · Leitores exatos dos arquivos reais

- **Getnet (`extrato_detalhado_cartao_….csv`)**: separador `;`, **ISO-8859-1**; linhas em branco e separadoras (`;;;…;-`) ignoradas e contadas; **só `STATUS DA TRANSAÇÃO = "Aprovada"`** entra no financeiro (Negada, Estornada e Desfeita são totalizadas à parte, como informativo). `VALOR TAXA` é só o **MDR** (negativo). Cada venda é conferida pela regra **Empresa/CNPJ + Bandeira + Modalidade (débito, crédito 1x, 2–6x, 7–12x)**. Para contrato **100% antecipado**, o custo de antecipação é calculado **pro rata** (% a.m. do contrato × dias de cada parcela até o repasse em **D+1 útil**) e sai do líquido: é o **Líquido Esperado no Banco**, por data de repasse. O arquivo real de 34 MB (~104 mil linhas) é lido no navegador em poucos segundos; o lote guarda **fatos agregados** (um resumo por venda × 1º pagamento × bandeira × forma × parcelas: ~800 linhas em vez de 100 mil), o que cabe no limite de documento e deixa o cálculo refazível com as regras de hoje.
- **SafraPay (`Recebiveis de antecipação.xlsx`)**: o **cabeçalho é achado sozinho** (linha 7 no modelo), as máscaras `R$ 110,08` e `- R$ 1,97` são limpas, totais e rodapé ignorados. Cada linha é uma **parcela já antecipada**: confere a **Taxa de Administração (MDR)** venda a venda e a **Taxa de Antecipação** contra o contrato; o Líquido Esperado é a **soma do `Valor Recebido` por `Data do Pagamento`**. Competência = mês da **Data do Pagamento** (o arquivo não traz a data da venda).

### 4 · Auditoria Adquirente × Banco (OFX), por contrato ou consolidada

- Filtro: **um contrato** (os créditos são procurados **somente no OFX da conta vinculada** a ele) ou **todos os CNPJs e adquirentes** (consolidado + detalhamento por Empresa/CNPJ e Adquirente).
- **Divergências de taxa:** MDR (e antecipação, na SafraPay) **acima do contrato**, por bandeira/modalidade, e as vendas da SafraPay acima do contrato uma a uma.
- **Divergências de repasse:** **Furo de Repasse** (nada creditado, com o extrato OFX da conta cobrindo toda a janela), **Liquidado a Menor**, **Liquidado a Maior** e **Sem OFX na data** (a conta não tem extrato daquele período: não é furo, falta o arquivo). A chave de conferência é conta + adquirente + dia do repasse, com **janela de D+0 a D+2 dias úteis** (fim de semana e feriados nacionais fora); dois contratos da mesma adquirente que dividem a conta têm os créditos conferidos pela soma. O dia conciliado aparece como **Conciliado (D+0 / D+1 / D+2)**. Tolerâncias: `max(0,10; 0,01%)` quando o valor é exato (SafraPay) e `max(1,00; 0,05%)` quando é estimado pelo contrato (Getnet).
- **Recalcular:** o cálculo é feito em memória a partir dos fatos do lote + as regras de hoje; depois de editar uma taxa (ou carregar um OFX novo), o botão relê do servidor as regras de taxa **e os extratos OFX do DFC** e, para quem pode importar, atualiza o resumo gravado dos lotes — sem reimportar o arquivo. Há exportação em `.csv` das divergências.

### 4b · Blindagem da leitura do OFX / DFC (revisão antes de liberar em Produção)

Motivo: testes reais mostraram "falta de valores / furo de repasse" para créditos que existiam no OFX. Causas tratadas no front (nenhuma mudança no servidor, nenhuma permissão nova):

1. **Carga obrigatória do servidor.** A auditoria **nunca** presume que a lista de extratos já está em memória (ela só é preenchida quando a pessoa abre a FCX/DFC). Ao abrir a Auditoria de Adquirentes, ao clicar **Recalcular** e depois de **importar um lote**, o painel relê `contasBancarias` e `extratos` direto do servidor/Postgres (`Repo.recarregar`) quando a coleção está vazia, nunca foi lida, tem mais de 10 minutos ou o usuário forçou. Enquanto lê, a tela mostra "Carregando os extratos OFX do DFC…". Se o servidor recusar (perfil sem acesso ao DFC, rede), aparece o erro com a causa e os repasses ficam "Sem OFX na data" — **nunca** "Furo de repasse". A leitura de extratos continua exigindo `fcx.dfc.ver` (a ACL do servidor não foi ampliada).
2. **Conta bancária casada por ID e pela conta real.** O OFX da conta vinculada é lido pelo ID interno **e** por Banco + Agência + Conta normalizados (sem zeros à esquerda, traços, DV junto ou separado, `ofxAcctId`), de modo que um cadastro duplicado da mesma conta não esconde créditos. Contas diferentes (outro banco, outra agência ou outro número) nunca se misturam.
3. **Varredura de todos os créditos da conta.** Entram todas as linhas de entrada (valor > 0) do OFX, qualquer que seja a categoria no DFC ("Sem regra", "Outras entradas", transferências). A adquirente é reconhecida pelo histórico (NAME · MEMO) com o apelido cadastrado + a lista padrão — Getnet: `GETNET`, `LIQ GETNET`, `ANTECIPACAO GETNET`, `PAGAMENTO CARTAO DE DEBITO/CREDITO`, `VISA ELECTRON`, `MAESTRO`, `ELO DEBITO`; SafraPay: `SAFRAPAY`, `SAFRA`, `BANCO SAFRA`, `CREDITO CARTAO`, `LIQ RECEBIVEIS`, `TED 422`. Se o banco trouxe só "TED"/"CRÉDITO" genérico, o **crédito único** que bate com o líquido esperado na janela é casado **só pelo valor e pela data** (e a tela diz isso); crédito que cita **outra** adquirente nunca é usado.
4. **Créditos fracionados.** No dia do repasse (e em D+1/D+2) o painel testa o crédito único, a **soma de todos** os créditos da adquirente, o **subconjunto** que fecha o valor (até 12 créditos) e o casamento **por modalidade** (débito + crédito); também junta créditos de mais de um dia da janela. Tolerância ± R$ 0,10 (valor exato) ou ± R$ 1,00 / 0,05% (estimado).
5. **Aluguel/tarifa de POS.** Débitos de aluguel/tarifa/mensalidade que citam a adquirente ou o POS, na janela do repasse, explicam um **Liquidado a Menor** ("explicado por aluguel/tarifa de POS" quando fecha a diferença; "parcialmente" quando não).
6. **Painel de transparência "Extratos OFX lidos no DFC para esta conta".** Por conta vinculada: o período lido (do 1º dia da competência ao 5º dia útil do mês seguinte, o que cobre a virada de mês), o total de lançamentos, cada crédito com Data, Conta Bancária, Histórico/MEMO, Valor e status **Casado com Lote** ou **Crédito OFX sem Lote correspondente**, as faixas de datas com extrato importado e os débitos de POS. Sem nenhum lançamento OFX no período aparece em destaque: **"Nenhum lançamento OFX encontrado no DFC para a conta [conta] entre [data inicial] e [data final]."** — e os repasses dela ficam "Sem OFX na data", não "Furo de repasse". O `.csv` exportado inclui os créditos do OFX sem lote.

Regra de Ouro preservada: `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` byte a byte; blocos OFX/DFC e `ADQ_CFG` do painel com o mesmo md5 (as tolerâncias novas ficam em `ADQ14.TOL`, sem tocar `ADQ_CFG`). Com o recurso `gestao_v1414` desligado nada disso existe.

### 5 · Servidor, permissões e backup

- Arquivos novos/alterados: `netlify/lib/adq-1414.mjs` (novo); `documentos.mjs` (chama `protegerAdq1414`), `regras.mjs` (`adq_contratos` e `adq_lotes` admin/admin), `permissoes.mjs` (ler: `retaguarda.adq.ver`; contratos gravam com `retaguarda.adq.taxas`; lotes gravam com `retaguarda.adq.importar`), `backup-escopo-1413.mjs` (as duas coleções entram na frente "Auditoria de Adquirentes e conciliação" dos dois backups). Nenhuma migração, variável de ambiente ou rota nova.
- **Contratos e lotes não são promovidos** por "Liberar Versão em Produção" (o identificador da conta bancária é de cada ambiente e os lotes são dados importados): as **taxas** seguem a promoção de sempre; em cada ambiente os contratos são cadastrados uma vez.

### 6 · Testes (dados fictícios)

- `tests/teste-conciliacao-adquirentes-cnpj-1414.mjs` — **124/124** (só Node): Regra de Ouro, leitores com arquivos fictícios nos layouts reais, trava de CNPJ, cálculo por contrato, importação simultânea Getnet Resilienza + Getnet Mar Aberto + SafraPay sem sobrescrita, vínculo contrato→conta, cruzamento com o OFX por contrato e consolidado (isolamento entre contas, conta compartilhada, Furo, a Menor, a Maior, Sem OFX), **leitura direta do DFC/OFX no servidor sem abrir a aba FCX (e erro 403), créditos fracionados do mesmo dia (soma, subconjunto, modalidade), virada de mês (31/01 → 02/02), alerta de conta sem OFX, contas equivalentes (Banco + Agência + Conta), créditos genéricos casados só pelo valor, tarifa de POS e janela D+0..D+2 com tolerância de R$ 0,10**, Recalcular, trava do servidor (422), ACL e catálogo de backup.
- Chromium real + servidor real + Postgres, com os **arquivos reais do cliente** (Getnet Resilienza 34 MB, Getnet Mar Aberto e SafraPay): **41/41**, incluindo contrato sem conta (bloqueado), CNPJ trocado (bloqueado, nada gravado), três arquivos juntos, reimportação só da chave, exclusão de um lote, recusa do servidor, OFX por conta, leitura do OFX direto do servidor numa aba sem extratos em memória, painel "Extratos OFX lidos" por conta, alerta da conta sem OFX e Recalcular. Esse roteiro e os arquivos reais **não fazem parte do ZIP** (dados do cliente).
- Regressão: toda a bateria de servidor da v14.13 (inclusive o teste do catálogo de backup) e `teste-economia-netlify-1410` (contagem de botões ajustada) continuam verdes.

### Limites a saber

1. **Getnet: a antecipação não está no arquivo** (`VALOR TAXA` é só o MDR). O Líquido Esperado é **estimado pelo contrato** (por isso a tolerância maior e a marca "estimado pelo contrato"); a divergência de antecipação da Getnet só aparece como diferença de repasse no OFX.
2. **SafraPay: o arquivo não traz a data da venda nem o número da parcela.** O MDR é conferido exatamente por venda; a antecipação é conferida contra o **máximo plausível** do contrato (faixa de dias úteis), então só diferenças claras são sinalizadas.
3. Os lotes da Getnet guardam fatos **agregados**: o MDR do contrato é calculado por grupo e pode diferir de centavos do cálculo venda a venda (tolerância por raiz da quantidade).
4. O limite por lote é de ~15 mil vendas da SafraPay e ~4,8 MB por documento; acima disso a leitura é bloqueada com a orientação de dividir o arquivo por período.
5. A trava de CNPJ do arquivo Getnet depende de a empresa ter CNPJ no cadastro. Na SafraPay o CNPJ do arquivo é o do banco, então a única pista é o Estabelecimento Comercial.
6. Em **Produção e Falco**, nada disto aparece antes de "Liberar Versão em Produção".

## v14.13 · Regras da DFC "pétreas", reaplicação automática aos meses do OFX e auditoria dos backups (recurso `gestao_v1413`)

Ativa na **Homologação**; em **Produção** e na **Falco** só depois de "Liberar Versão em Produção" (o recurso vale na hora, sem recarregar). Com o recurso desligado, o painel **e o servidor** são os da v14.12. `fcx.html`, `contabilidade.html` e `contabilidade_v1391.html` **não foram tocados** (Regra de Ouro: os 3 hashes conferem). Nenhuma migração de banco, variável de ambiente ou rota nova (há ações novas na rota existente `/api/backup-nuvem`).

### 1 · Regras de classificação da DFC protegidas (documento `config/dfc`)

**O problema que isto fecha:** o `config/dfc` guarda, no mesmo documento, as regras, as categorias da DFC, os ajustes das categorias padrão e o De-para FCX → DFC, e o painel regravava o documento **inteiro** a cada alteração. Uma aba com cópia vazia, antiga ou "de fábrica" (leitura que falhou, tela aberta há horas, outro computador que já alterou) apagava o que o servidor tinha.

- **Servidor (`netlify/lib/dfc-1413.mjs`, dentro da transação de `documentos.gravar`, com lock consultivo):** `regras_inicializadas` é permanente (nunca volta a `false`; um documento antigo que já tem a lista `regras` conta como inicializado, sem migração). A **semente de fábrica** chega marcada (`regras_semente`) e só entra se o servidor respondeu e o documento **nunca foi inicializado**; caso contrário, 409 `regras_ja_inicializadas` e as regras do usuário ficam. `regras_rev` é o contador da lista: quem muda a lista manda o do servidor **+ 1**, senão 409 `regras_desatualizadas`. Gravar só categorias, ajustes ou De-para passa e **preserva a lista do servidor** (uma cópia de fábrica, velha ou vazia enviada por engano não a substitui). Lista inválida: 422 com o motivo.
- **Nenhuma rotina automática grava o `config/dfc`:** abrir a tela, login, F5, ciclo de sincronização (`mudancas.mjs`) e leituras não escrevem nada (testado: o documento mantém a mesma versão). Só uma ação do usuário (criar, editar, **subir ↑, descer ↓**, excluir regra ou categoria, ajuste de categoria padrão, De-para) grava.
- **Gravação confirmada e à vista:** o painel **lê o servidor na hora**, aplica a sua mudança **por id** sobre a versão que está lá (não substitui a lista inteira: duas pessoas criando regras ao mesmo tempo ficam com as duas), grava **esperando a confirmação do servidor** e só então mostra **"Regras salvas no servidor"**. Se outra pessoa mudou no meio (409), relê e refaz (até 3 tentativas). Se não der, abre um **alerta em linguagem simples** ("As regras da DFC NÃO foram salvas… Nada foi alterado no servidor") — nunca silencioso. Sem permissão, ou com a leitura do servidor falhando, **nada é gravado** e o aviso diz o porquê.
- **Polling entre abas e computadores nunca regride:** um snapshot da coleção `config` com contador menor, ou sem o documento, **não troca** a cópia local; uma gravação confirmada por esta aba não é desfeita por uma leitura que viajou ao mesmo tempo (o adaptador descarta e refaz essa leitura). A aba "Regras de classificação" ganhou uma faixa de situação ("Regras de fábrica em uso" até a primeira alteração; depois "Regras protegidas no servidor · versão N") e avisa quando não consegue ler o servidor.
- **"Liberar Versão em Produção" não leva o `config/dfc` da Homologação** quando o recurso está ligado (copiar as regras de teste por cima das regras reais da Produção seria exatamente o que esta versão proíbe).

### 2 · Regras aplicadas sozinhas a todos os meses do OFX

- Depois de **criar, editar, reordenar ou excluir** uma regra (e de mudar categorias, ajustes de categoria padrão ou o De-para), o painel **reclassifica todos os meses importados** e grava as bases mensais (`dfc/AAAA-MM`) — sem clicar em "Recalcular DFC". Cada base mensal guarda a **assinatura das regras** (hash de regras + categorias + ajustes + De-para + versão do motor): só é regravado o mês que mudou (reaplicar sem mudança grava 0 bases), com **um único registro** resumido na auditoria e um aviso de progresso quando são muitos meses.
- **Ao trocar o mês** em Extratos OFX, DFC do mês ou Realizado × Previsto, e **ao gerar o Resumo Executivo (PDF)**, o painel traz as regras vigentes do servidor e reclassifica antes de exibir o mês cuja base tem assinatura antiga. Quem só lê (sem permissão para gravar) vê sempre o cálculo ao vivo e não regrava nada.
- **Classificação manual nunca é sobrescrita:** a classificação do usuário fica no extrato (`cat`; as novas também levam `manual: true`) e a reaplicação **nunca altera os extratos**. Hierarquia (a mesma da v14.09): Manual > Regras > Contas a Pagar do FCX > Categoria padrão do Fornecedor/Cliente > Padrão por sentido.
- **"Recalcular DFC" virou atalho opcional** (relê o servidor e regrava todas as bases). Se a leitura das regras falhou, a base **não** é recalculada (para nunca gravar `dfc/` com regras de fábrica por engano).

### 3 · Auditoria e paridade dos backups

**Um catálogo só** (`netlify/lib/backup-escopo-1413.mjs`): 14 frentes (lojas e PE, RH e organograma com férias e folgas, viagens e adiantamentos, contratos/apólices/reajustes, Fornecedores e Clientes com PIX e categoria DFC, DFC com contas/extratos/bases, FCX, Retaguarda, Credsystem, Auditoria de Adquirentes, configurações, usuários e permissões, Central de Notificações, Contábil). O painel **embute esse mesmo arquivo na hora do build**, então o `.json` e o ponto na nuvem **não podem divergir** (o teste confere); uma coleção nova usada pelo painel e sem frente **reprova o teste**.

- **Ponto na nuvem, formato 2 (recurso ligado):** os quatro tipos — **PRIMEIRO_ACESSO, AUTOMATICO das 23:59, MANUAL e PREVENTIVO** — gravam os documentos de tudo o que está no escopo **mais as tabelas de configuração** `painel_notificacoes_regras` (regras e disparos da Central de Notificações), `contab_empresas` e `contab_depara`, com as contagens por tabela e os destaques da DFC (regras, categorias, ajustes, De-para, inicializada). O formato 1 continua restaurável. A restauração aplica as tabelas **na mesma transação**; o de-para cuja conta do plano não existe mais volta como "pendente" (nunca viola a chave estrangeira) e o **contador `regras_rev` sempre anda para a frente**, para os outros computadores aceitarem a lista restaurada.
- **Arquivo `.json` de contingência (versão 2):** agora inclui **Fornecedores e Clientes (`parceiros`)**, os anexos dos termos assinados em partes (`faltas` e `ret_ocorrencias`) e as **três tabelas** (via `/api/backup-nuvem` `{acao:'tabelas'}`), mais um resumo por módulo. Se uma coleção falhar na leitura, o arquivo **não** é gerado pela metade. Na restauração, uma caixa "Restaurar também as tabelas de configuração do arquivo" cria antes um ponto preventivo e mostra o que foi aplicado; o `config/dfc` do arquivo volta pela trava do servidor (contador do servidor + 1).
- **Resumo conferível:** ao criar o ponto na nuvem, ao baixar o `.json` e no botão **"Ver conteúdo"** de cada ponto, o painel mostra **por módulo** as coleções e tabelas com o total de registros, mais as regras, categorias e ajustes da DFC e o que fica de fora de propósito. Ações novas de `/api/backup-nuvem`: `conteudo`, `tabelas` e `restaurar-tabelas` (só Master, corpo até 2 MB); com o recurso desligado respondem 404 `recurso_indisponivel`.
- **Fica de fora de propósito** (não deve ser sobrescrito por uma restauração): log de auditoria (opcional no `.json`), presença, marcadores do sistema e ramos de ambiente; os arquivos binários enviados (PDF e imagens); o **livro contábil** (lançamentos, partidas e LALUR), o plano de contas e os parâmetros contábeis (data de fechamento — uma restauração nunca reabre período fechado); as decisões de aprovação de pagamentos (`painel_saidas_*`); e o log de envios e os números instantâneos da Central de Notificações (histórico/derivado, não configuração).

### Limites a saber

1. A trava e a reaplicação valem com o recurso ligado; **em Produção, só depois de "Liberar Versão em Produção"**.
2. A **reaplicação aos meses roda no navegador de quem altera a regra** (grava as bases `dfc/AAAA-MM`). Se a pessoa fechar a aba no meio, o que faltou é completado na próxima troca de mês de quem tiver permissão; as telas, de qualquer forma, calculam ao vivo com as regras vigentes.
3. Restaurar o `config/dfc` de um `.json` **substitui a lista de regras pela do arquivo** (é o que o usuário pediu ao restaurar); o contador sobe, então nenhuma aba desatualizada a desfaz.
4. O **livro contábil, o plano de contas e as aprovações de pagamento não entram nos backups** (decisão de segurança acima); uma restauração de ponto não os altera.
5. Uma aba aberta **antes** da v14.13 (sem o contador) que tente mudar a lista recebe o 409 com a orientação de dar F5.
6. A **trava atômica do servidor** (`regras_inicializadas`, `regras_rev`, 409) existe no **Netlify**. Dentro do claude.ai (painel local, sem servidor próprio) valem a leitura fresca, a mudança por id e o aviso de gravação, mas não há a recusa do servidor: o banco do artefato aceita a gravação como sempre (testado no painel local: telas de regras e categorias abrem e salvam; as 2 falhas antigas do teste de categorias da v14.04 são as mesmas da base v14.12).
7. O E2E de navegador e a bateria antiga de navegador ficam fora do ZIP (dependem do painel local e do servidor de teste).

### Teste (dados fictícios)

- `tests/teste-dfc-regras-backup-1413.mjs`: **100** verificações. **Bloco A (Node, sem banco):** recurso e Regra de Ouro; catálogo de backup idêntico no painel e no servidor, todas as coleções do `.json` anterior ainda presentes, **toda coleção usada pelo painel pertence a uma frente**; mesclagem por id (criar, editar, mover, excluir sem pisar no que outra pessoa fez), snapshot que nunca regride, reaplicação em **3 meses de OFX** com o código real da DFC (manual preservado, extratos intocados, idempotente), leitura que falhou não grava, alerta explícito, permissão, recurso desligado = v14.12. **Bloco B (Postgres local e HTTP real):** trava no servidor (semente única, F5/login/sync sem alterar, 409/422, recurso desligado), o **código real do painel falando com o servidor real** (criar/editar/mover/excluir, base velha, snapshot atrasado, adaptador), e a **prova de backup**: registros simulados em todas as frentes (DFC e regras, empresas/Matriz, parceiros/PIX, notificações, contratos, férias, viagens, retaguarda, adquirentes, usuários…), ponto na nuvem (os 4 tipos) **e** `.json`, base apagada e restaurada **duas vezes** (do ponto e do `.json`): documentos e tabelas voltam idênticos; paridade dos conjuntos; auditoria/presença/sistema intactos.
- Regressão (todas verdes): servidor com Postgres — permissões 31, aprovações de saídas 43, notificações 134, migrações 43, backup nuvem 54 (ajustado: formato legado e versão), contábil 38 e 20, adiantamentos 13, consulta CNPJ 15, carga em massa 18, carga Falco 18, ambiente Falco 7, lote 2 servidor 24; painel (Node) — economia 106 (ajustado: contagem de botões da v14.13), lote 1 101, lote 2 100, DFC categorias 58 e 72, matriz 73 e 60, resumo bancário 72, fornecedores/PIX 78, OFX × Contas a Pagar 71, BSC 69, KPIs 42, modal de backup 24.
- Bateria antiga de navegador (21 testes locais, painel local com a v14.13): **as mesmas 28 falhas da mesma bateria sobre a base da v14.12 e o mesmo número de verificações aprovadas em cada teste** — as falhas são de testes que comparam as regiões protegidas, o selo "v14.01" e o número de botões de arquivo com versões antigas (e a visibilidade de salários do gestor de topo, da v14.12); nenhuma é nova.
- Fora do ZIP: roteiro no **Chromium real com o servidor local e o Postgres** (**33/33**): recurso desligado e ligado; criar, editar, ↑, ↓ e excluir regra pela tela com o aviso e a gravação conferida no servidor; reclassificação dos 3 meses sem clicar; F5; segunda aba; duas abas criando regras ao mesmo tempo; servidor derrubado na hora de salvar; troca de mês; Recalcular opcional; ponto na nuvem com resumo e "Ver conteúdo"; download do `.json`; **restauração do `.json` pela tela** com as tabelas.
