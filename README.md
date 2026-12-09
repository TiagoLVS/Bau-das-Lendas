# Baú das Lendas

Projeto Aplicado V (Realidade Virtual e Aumentada) — Giovanna Duarte e Tiago Pereira.

Site com realidade aumentada no navegador. Ao abrir o site, a pessoa vê uma **tela inicial
leve** e, em **Entrar na casa**, percorre a **casa das lendas** (jardim e corredor
interativos, carregados por trechos). Qualquer pessoa pode abrir a câmera e ver a imagem;
com uma conta, aponta para o **QR do baú da própria conta**, toca em **Abrir baú**, recebe uma carta sorteada pelo servidor e a lê no
**Álbum** (o livro da coleção). São **60 lendas**, **uma carta nova por dia** (meia-noite de Brasília; raridades comum/rara/lendária, sem repetidas; ver [sorteio](docs/SORTEIO-E-RARIDADES.md)), sem quizzes nem
pontuação: a leitura das histórias é a parte educativa.

## Modo de apresentação (demonstração na faculdade)

```bash
npm install            # só na primeira vez
npm run apresentar     # abre http://localhost:5176
```

**Celular (etapa 16):** no celular/tablet usado por toque a entrada é direta — **Abrir câmera**, **Ver
álbum**, o progresso da coleção e a última carta recebida — e **a casa (jardim e corredor) não é
carregada**. No computador, a casa continua disponível pelo botão **Entrar na casa**. Um link discreto
**Versão** na entrada mostra o commit publicado e a experiência escolhida.

Sem conta, login, API, banco ou Docker, e **sem limite diário**. Ao abrir, um aviso explica que é
um modo de testes com progresso temporário (**Entendi, continuar**). Câmera → aponte para o QR de
**`IMPRESSAO/QR-APRESENTACAO-A4.pdf`** (impresso em tamanho real) → **ABRIR BAÚ**, e
**NOVO BAÚ** para outra carta. As cartas ficam **só na memória da aba**: navegar entre Câmera,
Álbum e casa preserva; atualizar ou fechar a página começa do zero. É um build separado
(`dist-apresentacao/`); o site normal continua com contas e uma carta por dia. Detalhes,
celular (HTTPS) e testes: [docs/MODO-APRESENTACAO.md](docs/MODO-APRESENTACAO.md).

**GitHub Pages (etapa 11):** a mesma apresentação pode ser publicada em
**https://tiagolvs.github.io/Bau-das-Lendas/** pelo workflow `.github/workflows/pages-apresentacao.yml`
(push na `modo-teste`). O build é `npm run build:pages`, com saída em `dist-pages/` e base
`/Bau-das-Lendas/`; a conferência é `npm run test:pages`. Passo a passo, cabeçalhos e rollback:
[docs/GITHUB-PAGES.md](docs/GITHUB-PAGES.md).

## Como o site é organizado

- **Cabeçalho:** marca à esquerda; ao centro **Início · Álbum · Câmera** (Álbum no centro
  da tela); à direita **Entrar / Inscrever-se** ou o nome da conta e **Sair**.
- **Início:** abertura leve com o corredor e o portal da entrada original (imagem
  pré-renderizada da cena 3D da `main`), com um pentagrama gasto no piso, sangue antigo nas
  paredes e duas lanternas de parede acesas (camadas estáticas; só as duas chamas oscilam), título e
  **Entrar na casa** (no computador; no celular, **Abrir câmera**, **Ver álbum**, progresso e última
  carta — etapa 16), sem casa,
  personagens, áudio nem animações contínuas. **Entrar na casa** carrega a casa da `main`
  (`public/casa/`) sob o cabeçalho, com aviso de carregamento e **Tentar novamente** se
  falhar. Clicar num quadro da parede ou em **VER NO ÁLBUM** abre aquela carta no livro
  (leitura só se ela já foi conquistada; navegar na casa nunca concede cartas). Abrir o
  Álbum ou a conta descarrega a casa; ao fechar, ela volta no mesmo ponto. **Início** (ou
  recarregar a página) volta à abertura e libera a casa.
- **Álbum:** abre direto o livro da coleção da conta (`/?album=1`, sem carregar a casa; o
  antigo `/?lendas=1` também leva a ele). Cartas conquistadas têm **duas faces** (etapa 13): frente com
  a arte oficial inteira e verso com o relato resumido (e "Fontes", quando houver): **toque/clique na
  carta para virar** (ou Enter/Espaço na legenda), além de "Ativar movimento" no celular. A carta
  revelada na câmera é a mesma (`public/carta-duas-faces.js`; resumos em `public/resumos-cartas.js`).
- **Câmera:** `/ra.html`. **Sem conta:** INICIAR CÂMERA mostra a prévia do vídeo (após a
  permissão do navegador), sem ler QR, sem baú e sem sorteio, com **Entrar para ler o QR**
  (o login volta para a câmera). **Com conta:** leitura do **QR do baú da conta** (jsQR), baú 3D
  (`public/modelos/bau.glb`) e sorteio no toque em ABRIR BAÚ, validado pelo servidor. Logout
  ou sessão expirada param a leitura; a prévia continua.
- **Minha conta** (desde 04/12/2026): alterar senha, sair de todos os aparelhos, baixar meus
  dados (JSON), excluir a conta; no login, **Esqueci minha senha** (link por e-mail, uso único,
  30 min). [Aviso de privacidade](public/privacidade.html) (`/privacidade.html`) ligado no
  login, cadastro e conta — com dados do responsável **ainda a preencher**. Fontes servidas pelo
  próprio site (sem Google Fonts). Ver [contas e privacidade](docs/CONTAS-E-PRIVACIDADE.md).

Documentos: [modo de apresentação](docs/MODO-APRESENTACAO.md) · [uso local e validação desta etapa](docs/CORRECOES-E-VALIDACAO-LOCAL.md) ·
[banco pelo pgAdmin](database/README.md) · [backend](backend/README.md) ·
[desempenho e consumo](docs/DESEMPENHO.md) · [divergências dos PDFs](docs/DIVERGENCIAS-PDFS.md) ·
[QR por conta](docs/QR-POR-CONTA.md) · [sorteio e raridades](docs/SORTEIO-E-RARIDADES.md) · [segurança](docs/SEGURANCA.md) · [contas e privacidade](docs/CONTAS-E-PRIVACIDADE.md) · [fontes tipográficas locais](docs/FONTES-LOCAIS.md) · [fontes](docs/FONTES.md) · [artes](docs/IMAGENS.md) · [checklist no celular](docs/CHECKLIST-CELULAR.md).

## Arquitetura

| Parte | Tecnologia | Onde |
| --- | --- | --- |
| Site (cabeçalho, conta, Álbum) | React 19 + TypeScript + Vite | `src/`, `index.html` |
| Casa (após "Entrar na casa") | HTML/CSS 3D/JS estático, embutido no site, montado por trechos | `public/casa/` |
| RA | HTML/JS estático, jsQR, Three.js 0.160 | `public/ra.html`, `public/ra.js`, `public/qr-*.js` |
| API | Python, FastAPI, SQLAlchemy 2, Alembic | `backend/` |
| Banco | PostgreSQL (13+; testado no 18) | instalação por `database/` |
| Catálogo | `public/lendas-ra.json` (fonte única) | gera `src/data/lendas.ts` e `database/02_catalogo.sql` |

PostgreSQL, Python e Node ficam **no computador que hospeda o sistema**. O celular só abre o
site no navegador; ele nunca acessa o banco diretamente.

## Uso local (sem Docker)

### Toda vez que for usar

O PostgreSQL precisa estar ativo (serviço normal do sistema). Na **raiz do projeto**:

```bash
# Linux / Kubuntu
bash scripts/iniciar-local.sh
```

```powershell
# Windows (PowerShell)
powershell -ExecutionPolicy Bypass -File scripts\iniciar-local.ps1
```

O atalho confere `backend/.venv`, `backend/.env` e `node_modules`, inicia a API
(`python -m app.servidor`: uvicorn sem `--reload` e sem interpretar cabeçalhos de proxy) em `127.0.0.1:8000`, espera `/api/health`, e então roda
**`npm start`**, que **gera um build novo** e só depois serve `dist/` em
**<http://localhost:5175>**. Se o build falhar, nada é iniciado. Se a porta 5175 ou 8000
estiver ocupada, ele avisa e para (não encerra processos nem troca de porta). **Ctrl+C**
encerra o site e a API. O atalho não cria nem altera o `.env`, não instala pacotes e não
mexe no PostgreSQL.

Sem o atalho, em dois terminais:

```bash
# Terminal 1 — API (Linux; no Windows: backend\.venv\Scripts\python.exe)
# APP_ENV=development = uso local por HTTP. Sem APP_ENV (nem no .env), a API assume produção e
# recusa iniciar com COOKIE_SECURE=false; o atalho acima já escolhe development sozinho.
cd backend
APP_ENV=development .venv/bin/python -m app.servidor --host 127.0.0.1 --port 8000
# (app.servidor = uvicorn sem interpretar X-Forwarded-For; não use `uvicorn app.main:app` puro)
```

```bash
# Terminal 2 — site (raiz do projeto): build obrigatório e depois o servidor do build
npm start
```

Verificação: <http://127.0.0.1:8000/api/health> e <http://localhost:5175/api/health>
respondem `{"status":"ok"}`. Encerrar: **Ctrl+C** em cada terminal.

Portas: a API pode usar outra porta com `BAU_API_PORT` (o atalho e o proxy do site a
respeitam). O site fica em `localhost:5175` de propósito: é a origem registrada em
`ALLOWED_ORIGINS`, usada por cookies e pela proteção CSRF. Use sempre `localhost` (não
`127.0.0.1`), pois os cookies são por endereço.

### Preparação única (só ao configurar uma máquina nova)

Se o banco `bau_das_lendas`, o usuário `bau_app` e o `backend/.env` já estão prontos (como
nesta máquina), **não repita** estes passos: basta reaplicar `database/02_catalogo.sql`
quando o catálogo mudar (ver abaixo).

1. **Programas:** PostgreSQL com pgAdmin 4, Python 3.12+ e Node.js 20.19+.
   - Linux: `sudo apt install postgresql python3 python3-venv python3-pip git`; pgAdmin em
     <https://www.pgadmin.org/download/pgadmin-4-apt/>; Node pelo site oficial ou nvm.
   - Windows: instaladores oficiais do PostgreSQL (inclui pgAdmin), Python (marque *Add
     python.exe to PATH*) e Node.js LTS.
2. **Banco:** siga [database/README.md](database/README.md) no pgAdmin (`00_criar_banco.sql`
   isolado e com Auto commit na conexão `postgres`; `00_criar_usuario.sql`; troque para o
   banco `bau_das_lendas`; `01_estrutura.sql`, `02_catalogo.sql`, `03_validacao.sql`).
3. **Backend:**
   ```bash
   python3 -m venv backend/.venv            # Windows: py -m venv backend\.venv
   backend/.venv/bin/python -m pip install -r backend/requirements.lock.txt
   [ -f backend/.env ] || cp backend/.env.example backend/.env   # Windows: Copy-Item, se não existir
   ```
   Edite `backend/.env`: `DATABASE_URL` (usuário, senha, servidor e porta do **seu**
   PostgreSQL; caracteres especiais da senha codificados, ex. `@` → `%40`), `JWT_SECRET`
   (gere com `python -c "import secrets; print(secrets.token_urlsafe(48))"`),
   `COOKIE_SECURE=false` e `ALLOWED_ORIGINS=["http://localhost:5175"]`.
   Depois, uma vez: `cd backend && .venv/bin/python -m alembic upgrade head` (num banco
   instalado pelos SQLs 01 → 02 → 04 isso só confirma a revisão `0002`; nada é recriado).

### Atualização de 04/12/2026 (contas e privacidade): uma ação no banco

Esta versão precisa da revisão **0002** do banco (tabela nova `password_resets`; nada existente
muda). Antes de iniciar: **backup** no pgAdmin → Query Tool em `bau_das_lendas` →
`database/04_contas_privacidade.sql` → `03_validacao.sql` (tudo OK) → `bash scripts/iniciar-local.sh`.
Sem isso, `/api/health` responde 503 "Banco desatualizado" e o atalho para com essa mensagem.
Passo a passo: [database/README.md](database/README.md#atualizar-um-banco-existente-para-a-revisão-0002-etapa-de-04122026).

**E-mail no uso local:** sem configuração, os e-mails (link de recuperação, aviso de troca de
senha) vão para a **caixa de saída local** `backend/var/caixa-de-saida/` (arquivos `.eml`,
privados, ignorados pelo Git); nada é enviado a ninguém. E-mail real (SMTP) e limpeza periódica
(`python -m app.limpeza`): [contas e privacidade](docs/CONTAS-E-PRIVACIDADE.md).
4. **Frontend:** `npm ci` (instala as dependências travadas; não precisa repetir a cada uso).

### Quando o catálogo, as artes ou as fontes mudarem

`npm start` já regenera `src/data/lendas.ts` e `database/02_catalogo.sql` a partir de
`public/lendas-ra.json`. Para o banco receber os novos textos, imagens e fontes, execute
`database/02_catalogo.sql` no pgAdmin (conectado a `bau_das_lendas`) ou
`cd backend && .venv/bin/python -m app.services.catalog`. Ambos preservam contas e cartas.
**Nesta etapa isso é necessário**: 9 artes novas e fontes de 4 lendas entraram no catálogo.

### Desenvolvimento

`npm run dev` (Vite com recarga automática, só em `localhost`; `BAU_DEV_EXPOR=1 npm run dev` para abrir na rede/túnel) e `python -m app.servidor --reload` (na pasta `backend`) continuam disponíveis
para quem altera o código. Não são o caminho de uso: o build servido por `npm start` é o que
deve ser testado.

## Celular e publicação

A câmera e os sensores do celular só funcionam em **contexto seguro (HTTPS)**. Para testar
no aparelho, o endereço precisa apontar para o computador que hospeda a aplicação, servido
por HTTPS com `/api` encaminhado ao FastAPI na mesma origem; inclua essa origem exata em
`ALLOWED_ORIGINS` e use `COOKIE_SECURE=true`. Não exponha o PostgreSQL à internet nem
desligue proteções do navegador. Para os QR Codes usarem esse endereço, crie `.env.local`
com `VITE_PUBLIC_URL=https://seu-endereco` (somente a URL; nunca credenciais em `VITE_*`).
A hospedagem pública do site normal (com conta e API) fica para outra etapa. A apresentação, que é só
estática, já pode ir para o GitHub Pages: [docs/GITHUB-PAGES.md](docs/GITHUB-PAGES.md).

## Testes

```bash
npm test                                   # testes Node (cliente, RA simulada, catálogo/SQL, imagens)
npm run test:proxy                         # regressão HTTP real da origem do IP (SQLite temporário)
npm run build                              # TypeScript + bundle
npm run test:qr-apresentacao               # arquivos de IMPRESSAO/ decodificados (Chromium + PDF rasterizado)
npm run build:apresentacao && npm run test:apresentacao   # modo de apresentação no navegador, API bloqueada
npm run test:diagnostico                   # falha controlada: confere evidências (tests/artifacts/diagnostico/)
BAU_TEST_ORIGIN=<site normal> node tests/escape-paineis-browser.mjs   # Escape no Álbum, conta e QR (sem API)
npm run build:apresentacao && node tests/casa-quadros-browser.mjs     # quadros e portas da casa (alvo do clique, foco, trechos)
npm run build:pages && node tests/casa-progressiva-browser.mjs        # carga progressiva da casa, cache, falhas e cancelamento
npm run build:pages && npm run test:pages                             # GitHub Pages: apresentação numa subpasta, servidor estático sem fallback
#   + Firefox: TMPDIR=~/snap/firefox/common/pw BAU_TEST_FIREFOX=/snap/bin/firefox node tests/casa-quadros-browser.mjs
node scripts/gerar-entrada-ritual.mjs      # regenera o pentagrama/sangue da entrada (determinístico)
node scripts/gerar-jardim-estatico.mjs     # regenera os WebPs estáticos do jardim e texturas da casa
cd backend && .venv/bin/python -m pytest -q   # SQLite; PostgreSQL real com TEST_DATABASE_URL
```

Testes de navegador (Playwright, `npx playwright install chromium` uma vez) rodam contra o
build servido e **criam contas**: use uma API ligada a um **banco de testes separado**,
nunca o de uso. O site de teste fica em `BAU_TEST_ORIGIN` (padrão `http://localhost:5175`); a API
de teste precisa da mesma origem em `ALLOWED_ORIGINS` e `PUBLIC_ORIGIN`. Comandos completos em
[docs/CORRECOES-E-VALIDACAO-LOCAL.md](docs/CORRECOES-E-VALIDACAO-LOCAL.md#como-repetir-os-testes).

## Estrutura

```
backend/      API FastAPI, modelos, migrations Alembic, testes e conta_teste.py (só testes)
database/     instalação completa por SQL para o pgAdmin
public/       casa, RA, catálogo JSON, modelo do baú, artes
src/          site React (cabeçalho, conta, Álbum); src/apresentacao/ = coleção temporária e câmera da apresentação
apresentacao/ arquivos estáticos que só entram no build da apresentação (câmera /ra-apresentacao.html)
IMPRESSAO/    QR do modo de apresentação pronto para imprimir (PDF A4, PNG, SVG, LEIA-ME)
scripts/      atalhos de uso local e geradores (catálogo TS/SQL, imagens, RA, baú)
assets/       fontes de recursos (bau.blend)
docs/         documentação técnica e relatórios
tests/        testes Node e de navegador
```

Os PDFs do planejamento são registros históricos; as diferenças estão em
[docs/DIVERGENCIAS-PDFS.md](docs/DIVERGENCIAS-PDFS.md).
