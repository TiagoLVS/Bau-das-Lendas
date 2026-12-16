# Banco de dados pelo pgAdmin

Esta pasta prepara, do zero, o banco PostgreSQL usado pelo backend (FastAPI) do Baú das
Lendas, usando somente o **Query Tool do pgAdmin**. Não precisa de Docker, Python, Node,
`psql` nem de arquivos no servidor: cada arquivo é SQL puro para abrir e executar.

| Ordem | Arquivo | Conectado ao banco | O que faz |
| --- | --- | --- | --- |
| 1 | `00_criar_banco.sql` | `postgres` | Cria o banco `bau_das_lendas` (comando isolado, com Auto commit). |
| 2 | `00_criar_usuario.sql` | `postgres` | Cria a role de login `bau_app` (senha escolhida por você) e a torna dona do banco. Recomendado. |
| 3 | `01_estrutura.sql` | **`bau_das_lendas`** | Cria as 5 tabelas do backend + `alembic_version`, confere a estrutura e registra a revisão `0001`. |
| 4 | `02_catalogo.sql` | **`bau_das_lendas`** | Insere/atualiza as 60 lendas (textos, imagens e atributos). |
| 5 | `04_contas_privacidade.sql` | **`bau_das_lendas`** | Cria `password_resets` (recuperação de senha), confere e muda a revisão de `0001` para `0002`. |
| 6 | `03_validacao.sql` | **`bau_das_lendas`** | Só leitura: confere estrutura, revisão `0002`, 60 IDs, numeração e relações. |

O número do arquivo não é a ordem: o `04` vem **antes** do `03`, porque a validação já espera a
revisão `0002`. **Banco que já existe** (o seu): veja
[Atualizar um banco existente para a revisão 0002](#atualizar-um-banco-existente-para-a-revisão-0002-etapa-de-04122026).

Requisitos: PostgreSQL 13 ou mais novo (testado no 18) e pgAdmin 4 conectado como
superusuário (normalmente `postgres`) ou role com permissão para criar bancos e roles.

## Qual é o seu caso

| Situação | O que executar | Apaga dados? |
| --- | --- | --- |
| **Instalação nova** (banco vazio) | `00_criar_banco` → `00_criar_usuario` → `01` → `02` → `04` → `03` ([passo a passo](#passo-a-passo)). O `02` atual já vem sem a Kasa-obake e com o Saci nº 02: **não precisa do `05`**. | Não |
| **Banco existente anterior a 15/12/2026** (catálogo com a Kasa-obake na posição 59) | **Backup** → (`04` se ainda estiver na revisão `0001`) → **`05`** → `02` → `03` ([detalhes](#reorganização-por-país-saci-e-saída-da-kasa-obake-etapa-de-15122026)). O `02` novo recusa rodar antes do `05`. | **Sim: o `05` apaga a carta Kasa-obake das coleções** e a lenda; nada mais |
| **Atualização futura só de textos, fontes ou artes** (banco já com o catálogo de 15/12) | `02` → `03` ([Banco já preparado](#banco-já-preparado-reutilizar)). | Não |

Nenhuma revisão Alembic nova foi criada para a reorganização de 15/12/2026: a estrutura continua na
revisão `0002`; só os dados do catálogo mudam.

## Passo a passo

### 1. Criar o banco

1. No pgAdmin, expanda **Servers › (seu servidor) › Databases**.
2. Clique com o botão direito em **postgres** › **Query Tool**.
3. Menu **File › Open** (ou ícone de pasta) e escolha `database/00_criar_banco.sql`
   — ou copie e cole o conteúdo.
4. Confira que **Auto commit** está ligado: botão ▼ ao lado de *Execute* › *Auto commit?*
   marcado (é o padrão).
5. Execute com **F5**. Resultado esperado: `CREATE DATABASE`.

`CREATE DATABASE` não pode rodar dentro de transação nem de bloco `DO`, por isso este
arquivo tem apenas esse comando. Se o banco já existir, o erro `already exists` não altera
nada: siga para o próximo passo.

### 2. Criar o usuário do aplicativo (recomendado)

1. Ainda no Query Tool do banco **postgres**, abra `00_criar_usuario.sql`.
2. Troque `TROQUE_POR_UMA_SENHA_FORTE` por uma senha sua (12+ caracteres). O script
   recusa a senha de exemplo.
3. Execute (F5). Mensagens esperadas: `Role bau_app criada.` e `Banco bau_das_lendas agora pertence a bau_app.`
4. Feche essa aba **sem salvar** o arquivo com a senha.

Para usar outro usuário já existente, pule este passo e ponha esse usuário em `DATABASE_URL`.

### 3. Trocar a conexão para o banco criado

Um script não consegue mudar a conexão do Query Tool. Feche a aba atual e, na árvore,
clique com o botão direito em **Databases › bau_das_lendas › Query Tool** (se não
aparecer, clique com o botão direito em *Databases* › *Refresh*). O título da aba deve
mostrar `bau_das_lendas/...`.

### 4. Estrutura

Abra `01_estrutura.sql` nessa nova aba e execute (F5). Mensagem esperada:
`Estrutura verificada. Revisão Alembic 0001 registrada.` (e `Tabelas pertencem à role bau_app.`).

O arquivo inteiro roda numa transação. Depois de criar o que falta, ele compara colunas,
tipos, nulabilidade, defaults, constraints e índices (inclusive os nomes) com a migration
`backend/alembic/versions/0001_initial.py`. **Só registra a revisão em `alembic_version` se
tudo for equivalente.** Em qualquer divergência, nada é gravado e a mensagem mostra o
esperado e o encontrado.

### 5. Catálogo

Na mesma aba, abra `02_catalogo.sql` e execute. Mensagem: `Catálogo sincronizado: 60 lendas.`

### 6. Contas e privacidade (revisão 0002)

Na mesma aba, abra `04_contas_privacidade.sql` e execute. Mensagens: `Estrutura verificada.
Banco atualizado da revisão 0001 para a 0002.` e `password_resets pertence à role bau_app.`

### 7. Validação

Abra `03_validacao.sql` e execute. Todas as linhas obrigatórias devem mostrar **OK**;
as linhas **INFO** são contagens (contas, cartas, sorteios), sem dados pessoais.

### 8. Configurar o backend

No arquivo `backend/.env` (copie de `backend/.env.example`):

```env
DATABASE_URL=postgresql+psycopg://bau_app:SUA_SENHA@localhost:5432/bau_das_lendas
```

Troque servidor e porta se o PostgreSQL não estiver na mesma máquina ou não usar 5432.
Se a senha tiver `@ : / # %`, codifique-a (por exemplo, `@` vira `%40`). Depois siga o
[guia do backend](../backend/README.md) e teste `http://127.0.0.1:8000/api/health`.

## Reorganização por país, Saci e saída da Kasa-obake (etapa de 15/12/2026)

O catálogo continua com **60 lendas**, agora **organizadas por país** e renumeradas: a
**Kasa-obake saiu**, o **Saci Pererê** (antes carta de exposição) entrou como **nº 2** e cada
lenda ganhou o atributo `pais`. As cartas das contas são guardadas pelo ID, então ninguém perde
carta por causa da nova numeração. Num banco que já existe, o `02_catalogo.sql` novo **recusa**
rodar enquanto a Kasa-obake estiver lá (nenhuma carta é removida automaticamente). Ordem:

1. **Backup** (pgAdmin › botão direito em `bau_das_lendas` › **Backup…**) e feche a API.
2. Query Tool em **`bau_das_lendas`** › abra `05_remover_kasa_obake.sql` › F5. Mensagem:
   `Kasa-obake removida: N carta(s) retirada(s) de coleções, M sorteio(s) desligado(s).`
3. Na mesma aba, `02_catalogo.sql` › F5: `Catálogo sincronizado: 60 lendas.` (acrescenta o Saci
   e renumera tudo; libera as posições antes, porque `numero` é único).
4. `03_validacao.sql`: todas as linhas obrigatórias **OK**.
5. Reinicie a API.

**O `05` não preserva todas as cartas:** ele **apaga** a Kasa-obake de todas as coleções
(`user_cards`), desliga a ligação dos sorteios antigos dela (`draw_requests.legend_id = NULL`) e
**apaga a lenda**. Não há conversão automática em Saci nem compensação; se quiser compensar alguém,
é uma decisão à parte. Antes de rodar, para saber quem será afetado (só leitura):

```sql
SELECT u.username, u.email, c.collected_at
FROM user_cards c JOIN users u ON u.id = c.user_id
WHERE c.legend_id = 'kasa-obake' ORDER BY c.collected_at;
```

Efeito nas contas: quem tinha a Kasa-obake fica com uma carta a menos e o Saci passa a poder sair
no sorteio (é comum). O sorteio antigo da Kasa-obake continua registrado, só sem ligação com a
lenda, e a mesma chave devolve a mesma resposta guardada (que ainda cita a Kasa-obake). Se a carta
tiver sido recebida **hoje** (dia de `America/Sao_Paulo`), a conta pode receber outra ainda hoje,
porque a cota diária é contada pelas cartas da coleção. Contas, senhas, sessões, as demais cartas
(com as datas) e os outros sorteios não mudam. Rodar o `05` de novo não muda nada. Banco criado do
zero não precisa do `05`.

**Respostas antigas são um retrato histórico.** Repetir a chave de uma abertura feita antes da
atualização devolve a resposta guardada naquele dia: ela pode citar a Kasa-obake ou o **número
antigo** de uma carta (antes da renumeração por país). Isso é o contrato de idempotência, não perda
de dados; as respostas antigas não são reescritas. A coleção atual de cada conta é a do **Álbum**.
Só uma abertura que tenha ficado pendente na aba, sem resposta, chega a repetir uma chave antiga.

Ensaio reproduzível (16/12/2026, na migração para a `new-implements`): `backend/ensaio_atualizacao_catalogo.py`
monta um banco **descartável** com o catálogo antigo, contas e sessões criadas pela API, cartas e sorteios
fictícios da Kasa-obake e uma conta com 59 cartas; confere que o `02` novo recusa antes do `05`, aplica
`05` → `02` → `03`, e verifica 60 IDs com números 1–60 únicos, Saci nº 02, contas/sessões/demais cartas
idênticas, respostas idempotentes preservadas, o Saci sorteável e a repetição inofensiva de `05`/`02`
(27 conferências aprovadas). O script recusa banco fora de loopback ou que já tenha tabelas; **não o
aponte para o banco real**.

## Atualizar um banco existente para a revisão 0002 (etapa de 04/12/2026)

A etapa de contas e privacidade precisa de **uma tabela nova**, `password_resets` (pedidos de
recuperação de senha: guarda só o resumo SHA-256 do código, a validade e quando foi usado). As
tabelas existentes (`users`, `legends`, `user_cards`, `draw_requests`, `auth_sessions`) **não
mudam**: contas, senhas, cartas, sorteios e sessões ficam como estão. Sem esta atualização, a
nova versão da API responde **503** em `/api/health` ("Banco desatualizado…") e o atalho
`iniciar-local` para com essa mensagem.

Ordem exata, para o banco `bau_das_lendas` que já funciona:

1. **Backup antes de tudo.** pgAdmin › botão direito em `bau_das_lendas` › **Backup…** ›
   formato *Custom*, um nome de arquivo com a data › **Backup**. Guarde o arquivo fora do
   repositório (ele tem os dados das contas).
2. Feche a API, se estiver rodando (Ctrl+C no terminal do atalho).
3. Botão direito em **`bau_das_lendas` › Query Tool** (o título da aba deve mostrar
   `bau_das_lendas/...`). Conecte como `postgres` (superusuário) ou como `bau_app`.
4. Abra `database/04_contas_privacidade.sql` e execute (F5). Mensagens esperadas:
   `Estrutura verificada. Banco atualizado da revisão 0001 para a 0002.` e
   `password_resets pertence à role bau_app.`
5. Na mesma aba, abra `03_validacao.sql` e execute: todas as linhas obrigatórias **OK**
   (agora são 7 tabelas, revisão `0002`, 6 chaves estrangeiras, 5 unicidades e 4 índices).
6. Reinicie pelo atalho (`bash scripts/iniciar-local.sh`).

Alternativa sem pgAdmin (mesmo resultado): na pasta `backend`,
`.venv/bin/alembic upgrade head` — usa o `DATABASE_URL` do seu `.env`.

Garantias do `04`: roda numa única transação; recusa (sem gravar nada) se o banco não tiver a
base (`01_estrutura.sql` não executado), se estiver numa revisão diferente de `0001`/`0002`, ou
se já existir uma `password_resets` com estrutura diferente — a mensagem mostra o esperado e o
encontrado. Executar de novo num banco já na `0002` não muda nada. Não usa `DROP`/`TRUNCATE`,
não repete o seed e não mexe em permissões além de passar a posse da tabela nova para `bau_app`
(como o `01` faz com as demais). `01_estrutura.sql` pode continuar sendo reexecutado: num banco
na `0002` ele confere as tabelas da `0001` e mantém a revisão.

Para desfazer (só se necessário): restaure o backup do passo 1. Não use `alembic stamp` para
"forçar" uma revisão.

## Etapa de 01/12/2026 (uma carta por dia, raridades, segurança): nada a executar

Esta etapa **não muda a estrutura nem o catálogo do banco**: a cota diária usa a coluna
`user_cards.collected_at`, que já existia, e as raridades ficam em `public/raridades.json`,
lidas pela API. **Não há migration nova** (o banco continua na revisão `0001`) e não é preciso
executar nenhum SQL no pgAdmin. Contas, sessões, cartas e chaves de sorteio antigas ficam
intactas; cartas recebidas no mesmo dia pela regra antiga contam como a carta daquele dia.
Reinicie a API para carregar o código novo (o atalho faz isso).

## Banco já preparado (reutilizar)

Se `bau_das_lendas`, o usuário `bau_app` e o `backend/.env` já funcionam (a validação deu OK
e `/api/health` responde), **não execute** `00_criar_banco.sql` nem `00_criar_usuario.sql` de
novo e não apague nada. Para receber mudanças do catálogo (textos, artes, fontes), abra o
Query Tool em `bau_das_lendas` e execute apenas `02_catalogo.sql` (e, se quiser conferir,
`03_validacao.sql`). Contas, cartas e sorteios são preservados. **Exceção:** se o banco ainda tiver
a Kasa-obake (anterior a 15/12/2026), o `02` recusa; siga antes a seção da reorganização (`05`).

Na etapa de 30/11/2026 isso é necessário: 9 lendas ganharam arte (o campo `imagem` muda) e 4
ganharam fontes (campo `fontes` dentro de `attributes`). A estrutura não mudou: `01_estrutura.sql`
e o Alembic continuam na revisão `0001`.

## Repetir e atualizar com segurança

- `01_estrutura.sql`, `02_catalogo.sql` e `04_contas_privacidade.sql` podem ser executados de novo a qualquer momento.
  Em um banco correto, a estrutura não muda; o catálogo é atualizado por **UPSERT** (por
  `id`), preservando contas, senhas (hash), cartas conquistadas, sorteios e IDs.
- Nenhum arquivo usa `DROP DATABASE`, `DROP SCHEMA`, `DROP TABLE` ou `TRUNCATE`.
- Se o banco contiver lendas com ID fora do catálogo oficial, `02_catalogo.sql` desfaz
  tudo e avisa; nenhuma carta é removida automaticamente.
- **Banco existente criado pelo backend (Alembic):** os mesmos arquivos servem para
  atualizá-lo. `01_estrutura.sql` apenas confirma a estrutura (revisão `0001` já
  registrada) e `02_catalogo.sql` atualiza os textos. Esta entrega **não exigiu nova
  migration**: o esquema continua o da revisão `0001` (campos opcionais de fontes, se
  forem usados, ficam dentro de `attributes`, que já é JSON).
- Se uma futura migration for criada, aplique-a pelo backend (`python -m alembic upgrade head`).
  Se `alembic_version` estiver numa revisão mais nova, `01_estrutura.sql` recusa a execução
  em vez de mascarar a diferença.

## Mantendo o SQL igual ao JSON oficial

A fonte das histórias é `public/lendas-ra.json`. O arquivo `02_catalogo.sql` é **gerado**
por `scripts/sincronizar-catalogo.mjs` (o mesmo script que gera `src/data/lendas.ts`), que
roda automaticamente em `npm run dev` e `npm run build`. Para regenerar só os arquivos:

```sh
node scripts/sincronizar-catalogo.mjs
```

Não edite histórias no SQL nem no TypeScript. O teste `node --test tests/database-sql.test.mjs`
falha se o SQL estiver desatualizado em relação ao JSON.

## Para desenvolvedores: como isto foi verificado

`backend/tests/test_database_sql.py` (requer `TEST_DATABASE_URL` de um banco de testes)
executa cada arquivo como um texto único, do mesmo jeito que o Query Tool envia, e confere:

- estrutura e dados idênticos aos produzidos por `alembic upgrade head` + seed Python
  (01 + 02 + 04 comparados com a revisão `0002`: colunas, tipos, nulabilidade, constraints e
  índices com os mesmos nomes);
- banco na revisão `0001` com conta, carta, sorteio e sessão → `04` → nada perdido (a sessão
  continua válida), revisão `0002`, mesma estrutura de um banco criado do zero, `alembic upgrade
  head` não recria nada, `03` toda OK; repetir `04` e `01` não muda dados nem revisão;
- `04` recusa banco sem base, revisão desconhecida e `password_resets` divergente, sem gravar;
- `alembic upgrade head` aceita o banco criado pelo SQL sem recriar nada;
- reexecutar 01 e 02 preserva contas, cartas e sorteios (mesma chave devolve a mesma carta);
- um banco antigo criado pelo Alembic é atualizado sem perda;
- estrutura incompatível é recusada sem registrar revisão; IDs desconhecidos são recusados.

O fluxo de `00_criar_banco.sql` e `00_criar_usuario.sql` (Auto commit, repetição, senha de
exemplo recusada, posse do banco) foi exercitado numa instância PostgreSQL 18 descartável.
A interface do pgAdmin em si não foi automatizada.
