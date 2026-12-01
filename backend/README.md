# Backend do Baú das Lendas

FastAPI + SQLAlchemy 2 + Alembic + PostgreSQL, executado em um ambiente virtual Python
(sem Docker). Instalação completa (Linux e Windows) no [README principal](../README.md);
banco pelo pgAdmin em [database/README.md](../database/README.md).

## Configuração (`backend/.env`)

Copie `.env.example` para `.env` **somente se ainda não existir** e preencha:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | `postgresql+psycopg://usuario:senha@servidor:porta/banco` — qualquer PostgreSQL acessível; nada é fixo. |
| `JWT_SECRET` | Segredo aleatório (`python -c "import secrets; print(secrets.token_urlsafe(48))"`). |
| `SESSION_MINUTES` | Duração da sessão (padrão 120). |
| `COOKIE_SECURE` | `false` só em `http://localhost`; `true` em HTTPS. |
| `ALLOWED_ORIGINS` | Lista JSON de origens exatas do site, sem barra final. |
| `CATALOG_PATH` | Opcional: caminho do `public/lendas-ra.json` se a API rodar fora do repositório. |

Nunca envie `.env` ao Git nem copie esses valores para variáveis `VITE_*`.

## Executar

Uso local normal: `bash scripts/iniciar-local.sh` (Linux) ou `scripts\iniciar-local.ps1`
(Windows) na raiz, que inicia esta API **sem `--reload`** e depois o site compilado
(`npm start`). Para iniciar só a API, na pasta `backend`:

```bash
# Linux
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

```powershell
# Windows
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Desenvolvimento (recarrega ao editar o código): acrescente `--reload`. Não use esse modo
como caminho de uso.

`python -m alembic upgrade head` é uma verificação única por máquina (ou após uma futura
migration). Em um banco instalado por `database/`, a estrutura já está registrada na
revisão `0001` e nada é recriado; não é preciso rodar a cada início. A API **não** cria tabelas sozinha.
Para sincronizar o catálogo pelo Python (equivale a `database/02_catalogo.sql`):
`python -m app.services.catalog`. O seed exige 60 IDs distintos e números 1–60, preserva
contas e cartas e recusa IDs extras no banco sem apagar nada.

Verificação: `curl -i http://127.0.0.1:8000/api/health` → `200 {"status":"ok"}` (consulta o
banco; 503 se ele estiver indisponível). Swagger: <http://127.0.0.1:8000/docs>.

### Instância PostgreSQL exclusiva (opcional)

`local_postgres.py` cria/inicia um PostgreSQL só do projeto em `backend/.pg-local`, na
porta `BAU_PG_PORT` (padrão 55432), sem tocar no serviço do sistema. **Não é necessário**:
use-o apenas se não quiser usar uma instalação existente. Ele procura os binários no PATH,
em `/usr/lib/postgresql/*/bin` ou `C:\Program Files\PostgreSQL\*\bin`, ou em `BAU_PG_BIN`,
e só cria `backend/.env` se o arquivo ainda não existir.

## Autenticação e segurança

- Senhas com Argon2id (pwdlib); o banco guarda só o hash. Não há contas ou senhas fixas.
- Sessão em JWT com expiração, issuer e audience, **somente** em cookie HttpOnly
  `SameSite=Lax`, caminho `/api`. A tabela `auth_sessions` permite revogar no logout.
- Todo POST exige `Origin` presente em `ALLOWED_ORIGINS` e o header `X-Bau-Request: 1`
  (proteção CSRF, inclusive em login/cadastro). CORS só para origens explícitas.
- Erros de validação nunca devolvem o conteúdo enviado (senhas); falhas de banco viram 503
  sem detalhes internos.
- Em publicação: HTTPS, `/api/` encaminhado ao FastAPI na mesma origem do site,
  `COOKIE_SECURE=true`. Recuperação de senha, confirmação de e-mail e limite de tentativas
  de login não estão implementados.

## Rotas

| Rota | Contrato |
| --- | --- |
| `POST /api/auth/register` | `{username,email,password}` (senha 10–128); inicia sessão |
| `POST /api/auth/login` | `{email,password}`; inicia sessão |
| `POST /api/auth/logout` | Revoga a sessão atual e remove o cookie |
| `GET /api/auth/me` | Usuário atual (sem hash) |
| `GET /api/legends` | Catálogo público com as 60 lendas |
| `GET /api/album` | Autenticado; 60 posições, cartas conquistadas e progresso |
| `GET /api/album/progress` | Autenticado; `total`, `obtained`, `remaining`, `complete` |
| `GET /api/qr` | Autenticado; `{"token": …}`: código do QR do baú da conta (HMAC do `JWT_SECRET`; ver `docs/QR-POR-CONTA.md`) |
| `POST /api/draws` | Autenticado; headers `Idempotency-Key` e `X-Bau-Qr` (código do QR **da própria conta**; ausente ou de outra conta → 403); corpo vazio ou `{}` |
| `GET /api/health` | Consulta ao banco; 503 em falha |

**Sorteio:** o servidor escolhe a carta (`secrets.randbelow`) entre as que a conta ainda não
tem; o cliente não envia carta nem identidade. A linha do usuário é bloqueada com
`SELECT ... FOR UPDATE`; carta e registro do sorteio são gravados na mesma transação; as
constraints `uq_user_legend` e `uq_user_draw_key` impedem duplicação. Repetir a mesma
`Idempotency-Key` devolve o resultado original (recuperação após resposta perdida). Com a
coleção completa, uma chave nova devolve `legend=null`, `complete=true`. Não há limite
diário, XP, ranking nem raridade.

**RA:** abrir `/ra.html` ou reconhecer o QR não sorteia. Só o toque em **ABRIR BAÚ** faz o
POST. A chave pendente fica em `sessionStorage` (por conta e aba) apenas para repetir a
mesma abertura após falha; **ESCANEAR NOVAMENTE** encerra a abertura e a próxima usa chave
nova. A coleção nunca é guardada no navegador.

## Testes

Use sempre um banco de **testes** separado. Cada teste cria e remove apenas os próprios
schemas temporários (`test_bau_*`, `test_sql_*`).

```bash
# Sem PostgreSQL: variante SQLite (não valida locks/concorrência)
.venv/bin/python -m pytest -q

# Com PostgreSQL: crie antes um banco vazio de testes (ex.: bau_das_lendas_test, no pgAdmin)
TEST_DATABASE_URL="postgresql+psycopg://bau_app:SENHA@localhost:5432/bau_das_lendas_test" .venv/bin/python -m pytest -q
# ou: python run_tests.py  (usa DATABASE_URL do .env com o sufixo _test; recusa o banco de uso)
```

No PowerShell: `$env:TEST_DATABASE_URL = "postgresql+psycopg://..."` antes do pytest.

Cobertura: cadastro/login/logout, cookies, revogação/expiração, CSRF/CORS, validação sem
eco de senha, seed idempotente, paridade migration × modelos, isolamento entre contas,
60 cartas sem repetição, constraints, rollback, indisponibilidade do banco, oito sorteios
simultâneos reais (PostgreSQL) e a instalação por SQL (`tests/test_database_sql.py`).

`conta_teste.py` (somente testes de navegador) grava cartas para uma conta `@example.com`
criada pela API e remove as contas de teste ao final. Exige `BAU_TEST_DATABASE_URL`, recusa
o mesmo servidor/porta/banco do `DATABASE_URL` de uso e não imprime URLs ou senhas. Não há
rota de API equivalente; a aplicação continua sem atalho para desbloquear cartas.

`demo_account.py` (opcional) prepara uma conta de demonstração apenas na instância exclusiva
de `local_postgres.py`, com `APP_ENV=development` e `BAU_ENABLE_DEMO_ACCOUNT=1`. Não o
execute no banco de uso.
