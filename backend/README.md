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
# Linux (uso local por HTTP: declare o ambiente)
APP_ENV=development .venv/bin/python -m app.servidor --host 127.0.0.1 --port 8000
```

```powershell
# Windows
$env:APP_ENV = 'development'; .venv\Scripts\python.exe -m app.servidor --host 127.0.0.1 --port 8000
```

**Ambiente (`APP_ENV`).** `development` = uso local por HTTP (`COOKIE_SECURE=false` aceito;
documentação em `/api/docs`). `test` = testes automatizados. `production` (**padrão quando
omitido**) = recusa iniciar com `COOKIE_SECURE=false` ou `ALLOWED_ORIGINS` sem `https://`,
mostrando o motivo sem segredos, e desliga `/api/docs`, `/api/redoc` e `/api/openapi.json`.
Produção exige HTTPS real (certificado/TLS no servidor ou proxy): marcar o cookie como
`Secure` não instala TLS. O atalho `scripts/iniciar-local.*` usa `development` quando o
`.env` não declara `APP_ENV`, e respeita o valor quando declarado. Demais opções (limites de
tentativas, proxies confiáveis, tamanho do corpo, fuso da cota): `backend/.env.example` e
`docs/SEGURANCA.md`.

`python -m app.servidor` é o `uvicorn` com `proxy_headers=False`: o Uvicorn não interpreta
`X-Forwarded-For`; quem decide a origem do IP é a API, com `TRUSTED_PROXIES`. **Não use
`uvicorn app.main:app` puro**: o Uvicorn 0.54 confia por padrão no loopback e aceita o IP
que o cliente escolher (falha corrigida em 04/12/2026; ver `docs/SEGURANCA.md`, "Origem do IP").
Se precisar do `uvicorn` diretamente, acrescente `--no-proxy-headers`.

Desenvolvimento (recarrega ao editar o código): acrescente `--reload` ao `python -m app.servidor`. Não use esse modo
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
  `COOKIE_SECURE=true`. Confirmação de e-mail no cadastro não está implementada.
- Contas e privacidade (desde 04/12/2026; detalhes em `docs/CONTAS-E-PRIVACIDADE.md`): troca de
  senha (senha atual), recuperação por e-mail (token de uso único guardado só como SHA-256),
  sair de todos os aparelhos, exportação e exclusão da conta (senha atual). Toda mudança de
  credencial e a exclusão travam a linha da conta; trocar ou recuperar a senha revoga todas as
  sessões. E-mail: `EMAIL_BACKEND` = `local` (caixa `.eml` em `backend/var/caixa-de-saida`, só
  fora de produção), `smtp` (TLS verificado) ou `none`.
- Limite de tentativas (desde 01/12/2026): login por IP e por e-mail, cadastro por IP, 429 com
  `Retry-After` (contadores em memória deste processo). A origem do IP segue a política de
  `docs/SEGURANCA.md` ("Origem do IP", corrigida em 04/12/2026): API iniciada por
  `python -m app.servidor` e `TRUSTED_PROXIES` só com o proxy de entrada.

## Rotas

| Rota | Contrato |
| --- | --- |
| `POST /api/auth/register` | `{username,email,password}` (senha 10–128); inicia sessão |
| `POST /api/auth/login` | `{email,password}`; inicia sessão |
| `POST /api/auth/logout` | Revoga a sessão atual e remove o cookie |
| `GET /api/auth/me` | Usuário atual (sem hash) |
| `POST /api/auth/logout-all` | Autenticado; revoga **todas** as sessões da conta e remove o cookie |
| `POST /api/auth/password/change` | Autenticado; `{current_password,new_password,new_password_confirm}` → 204, revoga todas as sessões |
| `GET /api/auth/password/recovery` | `{available, minutes}`: se a recuperação por e-mail está configurada (igual para todos) |
| `POST /api/auth/password/forgot` | `{email}` → **202** genérico sempre (o e-mail é enviado depois da resposta, se a conta existir); 503 uniforme sem envio configurado |
| `POST /api/auth/password/reset` | `{token,new_password,new_password_confirm}` → 204 ou 400 genérico (inválido/expirado/usado) |
| `POST /api/account/export` | Autenticado; `{password}` → download JSON (`attachment`, `no-store`) só da própria conta |
| `POST /api/account/delete` | Autenticado; `{password, confirm_loss: true}` → 204; apaga conta, cartas, sorteios, sessões e recuperações |
| `GET /api/legends` | Catálogo público com as 60 lendas |
| `GET /api/album` | Autenticado; 60 posições, cartas conquistadas e progresso |
| `GET /api/album/progress` | Autenticado; `total`, `obtained`, `remaining`, `complete` |
| `GET /api/qr` | Autenticado; `{"token": …}`: código do QR do baú da conta (HMAC do `JWT_SECRET`; ver `docs/QR-POR-CONTA.md`) |
| `POST /api/draws` | Autenticado; headers `Idempotency-Key` e `X-Bau-Qr` (código do QR **da própria conta**; ausente ou de outra conta → 403); corpo vazio ou `{}` |
| `GET /api/health` | Consulta ao banco e confere a revisão (`0002`); 503 em falha ou banco desatualizado |

**Limpeza** (sem rota HTTP): `.venv/bin/python -m app.limpeza [--simular] [--reter-horas 24]`
apaga sessões expiradas e pedidos de recuperação encerrados; nunca toca contas, cartas ou
sorteios. **Banco:** revisão Alembic `0002` (`alembic/versions/0002_contas_privacidade.py`,
SQL equivalente em `database/04_contas_privacidade.sql`).

**Sorteio (desde 01/12/2026):** uma carta nova **por dia** por conta (meia-noite de
America/Sao_Paulo; `DRAW_TIMEZONE`), escolhida no servidor (`secrets.randbelow`) por
**raridade**: categoria sorteada com pesos 75/20/5 (comum/rara/lendária) entre as que ainda
têm cartas que a conta não possui, e carta uniforme dentro dela (`public/raridades.json`). A
linha do usuário é bloqueada com `SELECT ... FOR UPDATE`; idempotência, verificação do dia,
escolha e gravação acontecem na mesma transação; `uq_user_legend` e `uq_user_draw_key` impedem
duplicação. A mesma `Idempotency-Key` devolve o resultado original (mesmo após virar o dia).
Outra chave no mesmo dia: **409** `daily_draw_limit` com `next_draw_at`, sem gravar nada.
Coleção completa: `legend=null`, `complete=true`, sem gravar registro. `GET /api/draws/status`
informa a cota. Detalhes: `docs/SORTEIO-E-RARIDADES.md`.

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
Contas e privacidade (`tests/test_contas.py`, `tests/test_email.py`): troca e recuperação de
senha, revogação de todas as sessões, link de uso único (duas conclusões simultâneas em
PostgreSQL), corrida login × troca de senha, exclusão × sorteio/login sem órfãos, exportação
sem segredos, limpeza, limites, origem dos links e SMTP contra um servidor falso local com TLS.

`conta_teste.py` (somente testes de navegador) grava cartas para uma conta `@example.com`
criada pela API e remove as contas de teste ao final. Exige `BAU_TEST_DATABASE_URL`, recusa
o mesmo servidor/porta/banco do `DATABASE_URL` de uso e não imprime URLs ou senhas. Não há
rota de API equivalente; a aplicação continua sem atalho para desbloquear cartas.

`demo_account.py` (opcional) prepara uma conta de demonstração apenas na instância exclusiva
de `local_postgres.py`, com `APP_ENV=development` e `BAU_ENABLE_DEMO_ACCOUNT=1`. Não o
execute no banco de uso.
