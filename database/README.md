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
| 5 | `03_validacao.sql` | **`bau_das_lendas`** | Só leitura: confere estrutura, revisão, 60 IDs, numeração e relações. |

Requisitos: PostgreSQL 13 ou mais novo (testado no 18) e pgAdmin 4 conectado como
superusuário (normalmente `postgres`) ou role com permissão para criar bancos e roles.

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

### 6. Validação

Abra `03_validacao.sql` e execute. Todas as linhas obrigatórias devem mostrar **OK**;
as linhas **INFO** são contagens (contas, cartas, sorteios), sem dados pessoais.

### 7. Configurar o backend

No arquivo `backend/.env` (copie de `backend/.env.example`):

```env
DATABASE_URL=postgresql+psycopg://bau_app:SUA_SENHA@localhost:5432/bau_das_lendas
```

Troque servidor e porta se o PostgreSQL não estiver na mesma máquina ou não usar 5432.
Se a senha tiver `@ : / # %`, codifique-a (por exemplo, `@` vira `%40`). Depois siga o
[guia do backend](../backend/README.md) e teste `http://127.0.0.1:8000/api/health`.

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
`03_validacao.sql`). Contas, cartas e sorteios são preservados.

Na etapa de 30/11/2026 isso é necessário: 9 lendas ganharam arte (o campo `imagem` muda) e 4
ganharam fontes (campo `fontes` dentro de `attributes`). A estrutura não mudou: `01_estrutura.sql`
e o Alembic continuam na revisão `0001`.

## Repetir e atualizar com segurança

- `01_estrutura.sql` e `02_catalogo.sql` podem ser executados de novo a qualquer momento.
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

- estrutura e dados idênticos aos produzidos por `alembic upgrade head` + seed Python;
- `alembic upgrade head` aceita o banco criado pelo SQL sem recriar nada;
- reexecutar 01 e 02 preserva contas, cartas e sorteios (mesma chave devolve a mesma carta);
- um banco antigo criado pelo Alembic é atualizado sem perda;
- estrutura incompatível é recusada sem registrar revisão; IDs desconhecidos são recusados.

O fluxo de `00_criar_banco.sql` e `00_criar_usuario.sql` (Auto commit, repetição, senha de
exemplo recusada, posse do banco) foi exercitado numa instância PostgreSQL 18 descartável.
A interface do pgAdmin em si não foi automatizada.
