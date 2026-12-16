# Migração das melhorias da `modo-teste` para a `new-implements`

Registro de trabalho para retomada. Cada bloco termina com o estado e o próximo passo. Sem stage, commit, push,
merge, cherry-pick ou publicação: tudo fica como alteração local para revisão.

## Estado por bloco

| Bloco | Estado | Data |
| --- | --- | --- |
| 1. Retomar e mapear | concluído | 16/12/2026 |
| 2. Catálogo e recursos | concluído | 16/12/2026 |
| 3. Interface compartilhada | concluído | 16/12/2026 |
| 4. Casa e infraestrutura | concluído | 16/12/2026 |
| 5. Validação focada | concluído | 16/12/2026 |
| 6. Fechamento local | concluído | 16/12/2026 |

## 1. Retomar e mapear

### Pastas, branches e hashes

| Papel | Pasta | Branch | Commit usado |
| --- | --- | --- | --- |
| Destino | `/home/tiagopa/bau-das-lendas/new-implements/Bau-das-Lendas` | `new-implements` | `de6903789b5af80bc7e8de9aa9801b3aa337e780` (HEAD = `origin/new-implements`) |
| Origem | lida por `git show 341b03b:…` no repositório do destino | `origin/modo-teste` | `341b03bc192152b66d25a608a1a90523cc749373` |

- O prompt citava a origem em `bc8ff920166b`. Depois de `git fetch` (16/12/2026), `origin/modo-teste` estava um
  commit à frente: `341b03b` (“Mudanca documento divergencias-pdfs”), que **só** altera `docs/DIVERGENCIAS-PDFS.md`
  (7+/2−). Foi usado `341b03b`; as diferenças de código são as mesmas de `bc8ff92`.
- O destino é ancestral da origem (11 commits à frente). Comparação completa `de69037..341b03b`: **281 caminhos**
  (179 adicionados, 101 modificados, 1 removido: `src/IllustratedCard.tsx`). Lista bruta: `git diff --name-status
  de69037 341b03b`.
- A pasta `../../modo-teste/Bau-das-Lendas` (worktree separado da `modo-teste`) **não foi alterada**. Dela só se usa,
  por execução, o Python de `backend/.venv` (caminho absoluto, `PYTHONDONTWRITEBYTECODE=1`, sem instalar nada).
- `main` não foi tocada. Nenhum `git worktree`, `checkout`, `merge`, `reset` ou `stash`.

### Alterações locais preexistentes no destino

Nenhuma: `git status --short` vazio no início (16/12/2026). Também não havia `node_modules`, `backend/.venv`,
`backend/.env` nem `dist*` no destino. `npm ci` criou `node_modules/` (ignorado; `package-lock.json` idêntico nas
duas branches).

### Base “antes” (normal do destino, sem nenhuma mudança)

| Verificação | Resultado | Evidência |
| --- | --- | --- |
| `tsc --noEmit` | sem erros | `tests/artifacts/migracao-new-implements/base-destino/logs/tsc.log` |
| `npm test` | 36/36 | `…/base-destino/logs/npm-test.log` |
| `npm run build` em cópia isolada (`git archive de69037`) | ok | `…/base-destino/copia-de69037/dist`, `logs/build.log` |

A cópia isolada serve de build “antes” para o comparativo curto do bloco 5.

### Decisão de arquitetura

A `modo-teste` nasceu do mesmo commit `de69037` e **não alterou** autenticação, API nem contas (`src/Conta.tsx`,
`src/api.ts`, `backend/app/` exceto `services/catalog.py`). O modo de apresentação é decidido **na compilação**
(`import.meta.env.MODE === 'apresentacao'` em `src/App.tsx`; `public/modo.js` com `APRESENTACAO = false` no build
normal, sobrescrito só em `dist-apresentacao/`). Os módulos compartilhados (casa, câmera, `qr-pose.js`) importam
`modo.js` e `qr-apresentacao.js`.

Por isso o caminho de menor risco é **transportar os arquivos finais da origem** e manter a apresentação como
**suporte opcional e separado** (`npm run build:apresentacao` / `npm run apresentar`), com o build e o `npm start`
padrão no modo normal. Reescrever o `App.tsx` sem os ramos da apresentação afastaria o código do que já foi testado
sem benefício para o normal (os ramos somem do pacote normal; conferido por `tests/apresentacao.test.mjs`).

**Fica de fora (exclusivo da publicação/impressão da apresentação):**

- `.github/workflows/pages-apresentacao.yml` (deploy do GitHub Pages da apresentação);
- build do GitHub Pages: `scripts/pages.mjs`, `build:pages`, `test:pages`, `tests/pages.test.mjs`,
  `tests/pages-subpasta-browser.mjs`, `docs/GITHUB-PAGES.md`;
- `IMPRESSAO/` (PDF/SVG do QR fixo da apresentação). O gerador `scripts/gerar-qr-apresentacao.mjs` é mantido porque
  `tests/apresentacao.test.mjs` o usa para conferir o QR; a pasta pode ser gerada sob demanda e o teste que a
  compara é pulado quando ela não existe;
- `tests/qr-apresentacao-arquivos.mjs` (confere a `IMPRESSAO/`).

**Não ressuscitar:** câmera fixa/setas/texturas `-leve` das etapas 14–15 (a origem final já não as tem).

### Matriz de validação (requisito → teste → ambiente)

Ambiente descartável: PostgreSQL próprio (`initdb` em pasta temporária, porta em loopback), API uvicorn em porta
própria, `vite preview` do build normal em `localhost:5175` com proxy para essa API, contas/e-mails fictícios.

| Requisito | Teste | Ambiente |
| --- | --- | --- |
| Tipos, sincronização, recursos, build normal; apresentação ausente do pacote normal | `tsc`, `npm test`, `npm run build` (cópia isolada), `build:apresentacao` (cópia isolada) | Node |
| Catálogo 60/81/Saci nº 02; SQL; renumeração; remoção explícita da Kasa; idempotência | `pytest` PostgreSQL + SQLite; roteiro SQL do banco antigo com contas fictícias | PostgreSQL descartável |
| Conta, isolamento, persistência, QR próprio/outro/teste/apresentação, cota, idempotência | `navegacao`, `contas`, `seguranca`, `ra-browser`, pytest | normal + API |
| Celular sem casa com coleção autenticada; 3 ciclos câmera/revelação/Álbum | `movel-sem-casa` adaptado ao normal | normal + API, Chromium (+ Firefox emulado) |
| Cartas: 2 faces, 60 resumos, Fontes, teclado/foco, paisagem pequena | `cartas-duas-faces`, `enquadramento-carta` adaptados ao normal | normal + API, Chromium + Firefox |
| Casa desktop: quadros/portas, carga progressiva, agenda, pausa, ciclos, falha controlada | `casa-quadros`, `casa-progressiva`, `casa-agenda`, `casa-ciclos-pausa`, `test:diagnostico` adaptados | normal + API, Chromium + Firefox |
| Desempenho curto antes/depois | `casa-medida` (carta parada, trocas) e `entrada-movel-medida` | builds normais `de69037` × migrado |

## 2. Catálogo e recursos

**Transportados da origem sem mudança** (`git restore --source=341b03b --worktree`, índice intacto):

- artes: 104 caminhos em `public/casa/img/cartas/` (84 novos, 20 modificados; arte + miniatura `-320`);
- dados: `public/lendas-ra.json`, `public/card-art.js`, `public/legend-images.js`, `public/lendas/manifest.json`,
  `public/raridades.json`, `public/resumos-cartas.js`, `src/data/lendas.ts`;
- banco/backend: `database/02_catalogo.sql`, `database/05_remover_kasa_obake.sql`,
  `backend/app/services/catalog.py` (libera as posições únicas antes de renumerar), `backend/demo_account.py`,
  `backend/tests/test_demo.py`, `backend/tests/test_game.py`;
- geradores/sincronizadores: `scripts/catalogo-sql.mjs`, `scripts/sincronizar-catalogo.mjs`,
  `scripts/sincronizar-imagens.mjs`;
- testes Node: `tests/images.test.mjs`, `tests/collection.test.mjs`, `tests/api-ra.test.mjs`;
- documentação: `docs/FONTES.md`, `docs/IMAGENS.md`, `docs/SORTEIO-E-RARIDADES.md`.

**Derivados regenerados** com `node scripts/sincronizar-imagens.mjs && node scripts/sincronizar-catalogo.mjs`:
“60 oficiais”, “60 lendas (TypeScript e database/02_catalogo.sql)”; o resultado é **idêntico byte a byte** ao da
origem. Catálogo conferido: 60 lendas, 81 referências, `saci-perere` nº 2, sem `kasa-obake`; nenhum arquivo de
arte da Kasa-obake no repositório.

**Adaptado:** `database/README.md` (da origem + tabela “Qual é o seu caso”: instalação nova, banco anterior a
15/12 e atualização futura só de textos; aviso explícito de que o `05` **apaga** a Kasa-obake das coleções;
consulta só de leitura para ver quem será afetado; exceção na seção “Banco já preparado”).

**Novo:** `backend/ensaio_atualizacao_catalogo.py` — ensaio reproduzível da atualização em banco descartável
(trava: só loopback e banco sem tabelas; não lê `backend/.env`; config por variáveis de ambiente).

### Resultados do bloco 2

Ambiente: PostgreSQL 18 descartável (`initdb` no scratchpad da sessão, `127.0.0.1:55491`, sem socket Unix),
bancos `bau_mig_pytest` e `bau_mig_antigo`; Python 3.14.4 do `.venv` da `modo-teste` (só executado,
`PYTHONDONTWRITEBYTECODE=1`, `-p no:cacheprovider`).

| Verificação | Resultado | Evidência (`tests/artifacts/migracao-new-implements/bloco2/`) |
| --- | --- | --- |
| pytest PostgreSQL | **144 aprovados, 13 ignorados** (variantes SQLite de concorrência) | `pytest-postgres.log` |
| pytest SQLite | **71 aprovados, 86 ignorados** (exigem PostgreSQL) | `pytest-sqlite.log` |
| Ensaio banco antigo → atual | **27/27 conferências** | `ensaio-atualizacao-catalogo.{log,json}` |
| `images`, `collection`, `database-sql` (Node) | aprovados | `node-catalogo.log` |
| `api-ra.test.mjs` | falhou ao importar `public/toque-carta.js` (arquivo do bloco 3) — reavaliar no bloco 3 | idem |

Ensaio, em resumo: banco instalado pelos SQL do `de69037` (Kasa-obake nº 59); 3 contas criadas pela API com
o catálogo/raridades antigos (A recebeu uma carta real hoje); por SQL, A com Kasa-obake de 3 dias atrás, B com
Kasa-obake **de hoje** e C com as 59 cartas restantes. O `02` novo **recusou** antes do `05` sem alterar nada;
o `05` informou 2 cartas retiradas e 2 sorteios desligados; `02` e `03` passaram. Conferido: 60 IDs = JSON,
números 1–60 únicos, Saci nº 02; contas, sessões e demais cartas idênticas; sorteios com a mesma resposta
guardada; sessões de antes válidas; A continua com a cota de hoje consumida (409 numa chave nova) e a chave
antiga da Kasa devolve a resposta guardada; **B pode receber outra carta hoje** (efeito documentado da cota
contada pelas cartas); C sorteou o Saci (60/60), com repetição idempotente; `05` e `02` repetidos inofensivos.

**Não executado:** nenhum SQL no banco real. O roteiro para o banco real está em `database/README.md`
(“Qual é o seu caso”), para o usuário executar com backup.

## 3. Interface compartilhada

**Transportados sem mudança:** `src/{Album,Portais,LegendImage,EntradaDireta}.tsx`, `src/{style,album}.css`,
`src/experiencia.ts`, `src/caminhos.ts`, `src/apresentacao/*` (só entra no pacote do build `--mode apresentacao`),
`apresentacao/estatico/ra-apresentacao.{html,js}`, `public/carta-duas-faces.{js,css}`, `public/toque-carta.js`,
`public/ra-leitor.js`, `public/ra.{js,html,css}`, `public/qr-tracker.js`, `public/qr-pose.js`,
`public/qr-apresentacao.js`, `public/modo.js` (`APRESENTACAO = false`), `public/caminhos.js`,
`public/entrada/ritual-{paisagem,retrato}.svg`, `public/fontes/fontes-{casa,site}.css`, `public/marcador.html`,
`public/privacidade.html`, `scripts/{gerar-entrada-ritual,apresentar,gerar-qr-apresentacao,medir-entrada-bau}.mjs`
e 36 arquivos de `tests/` (todos os novos/modificados da origem, menos os três do Pages/impressão).

**Removido:** `src/IllustratedCard.tsx` — nenhum import restante (o Álbum da origem usa a carta de duas faces).

**Adaptado — `src/App.tsx`** (único arquivo de código diferente da origem):

1. O resumo da coleção da entrada direta guarda o **dono** (`{ dono: usuarioId, resumo }`) e só é mostrado se
   `dono` for a conta atual. Na origem, ao sair e entrar com outra conta, o resumo da conta anterior continuava
   no estado até a resposta da nova conta chegar. Agora vira “carregando” (sem falso vazio) até a resposta
   correta; respostas atrasadas da conta anterior continuam descartadas (`vivo = false`).
2. Volta pelo histórico com a página restaurada do bfcache (`pageshow` com `persisted`): pede o resumo de novo,
   mantendo o atual na tela até a resposta. Sem isso, voltar da câmera (`ra.html`, página separada no normal)
   pelo botão Voltar poderia mostrar o contador de antes do sorteio.

Conferido no diff: conta, sessão, redefinição de senha (`capturarTokenDeRedefinicao`), proxy e rotas de API do
normal sem alteração de comportamento; os ramos da apresentação estão todos atrás de
`APRESENTACAO = import.meta.env.MODE === 'apresentacao'`. Na versão normal a câmera continua sendo a página
`ra.html` (link “Abrir câmera”), sem o iframe da apresentação: o ajuste de paisagem baixa que vale para o normal
é o do CSS compartilhado (`public/ra.css`, `public/carta-duas-faces.css`); a classe `sobreposta`/protocolo
`recompensa` só existem no iframe da apresentação.

## 4. Casa e infraestrutura

**Transportados sem mudança:** 54 caminhos de `public/casa/` (fora as artes do bloco 2): `index.html`,
`cartas.html`, `LEIA-ME.md`, `css/estilo.css`, `js/{config,corredor,decor,gore,jardim,texturas,planta,main,
aparicoes,easter-eggs,colecao,house-catalog,card-view,cartas,cartas-flip}.js`, **novo** `js/diagnostico.js`,
23 imagens do jardim rasterizado (`img/jardim/`), 9 texturas (`img/texturas/`, incluindo `chao-meia.webp`);
geradores `scripts/gerar-jardim-estatico.mjs` e `scripts/gerar-texturas-reduzidas.mjs`; `.gitignore`
(ignora `dist-apresentacao` e `dist-pages`). A árvore `public/casa/` ficou idêntica à da origem (conferido
caminho a caminho, sem sobras nem faltas).

**`vite.config.ts`:** copiado da origem. O cálculo do hash do importmap lê `public/ra.html` **e**
`apresentacao/estatico/ra-apresentacao.html`; como a apresentação opcional foi mantida, o arquivo existe e não
há dependência quebrada. Inclui o plugin `versaoDoBuild` (grava `versao.json`). CSP, cabeçalhos, proxy
(`^/api/`, porta `BAU_API_PORT`, limpeza dos cabeçalhos de encaminhamento) e `strictPort` iguais aos do destino
para o build normal.

**`package.json`:** scripts da origem **menos** `build:pages`, `prebuild:pages`, `test:pages` e
`test:qr-apresentacao`. Ficam opcionais: `build:apresentacao`, `apresentar`, `gerar:qr-apresentacao`,
`test:apresentacao`, `test:diagnostico`. `npm start` / `npm run build` continuam no modo normal.

### Resultados dos blocos 3–4

| Verificação | Resultado | Evidência (`tests/artifacts/migracao-new-implements/`) |
| --- | --- | --- |
| `tsc --noEmit` | sem erros | — |
| `npm test` (sem builds) | 73 testes: **70 aprovados**, 0 falhas, 3 pulados (exigem builds) | `bloco4/npm-test.log` |
| build normal (`vite build --outDir` na pasta de evidências, no repositório) | ok; `versao.json` = `de6903789b5a` + `alteracoesLocais: true`; `modo.js` falso | `builds/build-normal.log`, `builds/dist-normal/` |
| build da apresentação (opcional) | ok; saída movida para `builds/dist-apresentacao/` | `builds/build-apresentacao.log` |
| `tests/apresentacao.test.mjs` com os dois builds | **16/17**; o pulado é a comparação da pasta `IMPRESSAO/` (excluída de propósito) | — |

`api-ra.test.mjs` (que falhava no bloco 2 por falta de `toque-carta.js`) passou no `npm test` acima.
Nenhuma pasta `dist*` foi criada ou substituída na raiz.

## 5. Validação focada

### Ambiente descartável usado

| Peça | Configuração |
| --- | --- |
| PostgreSQL 18 | `initdb` no scratchpad da sessão, `127.0.0.1:55491`, só TCP; bancos `bau_mig_api` (API), `bau_mig_vazio` (sentinela de `DATABASE_URL` para `conta_teste.py`), `bau_mig_pytest`, `bau_mig_antigo` |
| API | `python -m app.servidor --port 8791` em `backend/`, Python do `.venv` da `modo-teste` (só executado), `APP_ENV=development`, `COOKIE_SECURE=false`, `EMAIL_BACKEND=local` (caixa no scratchpad), `REGISTER_IP_LIMIT=100000`; sem `backend/.env` |
| Site | build normal em `tests/artifacts/migracao-new-implements/builds/dist-normal`, servido por `BAU_API_PORT=8791 vite preview --outDir … --port 5175 --strictPort` (mesma CSP/cabeçalhos/proxy do `npm start`) |
| Suítes | `BAU_PYTHON` absoluto, `BAU_TEST_DATABASE_URL=…/bau_mig_api`, `DATABASE_URL=…/bau_mig_vazio` (sentinela), `BAU_TEST_CAIXA` |

Banco da API instalado pelos SQL atuais (`01` → `02` → `04`), `03_validacao.sql` todo **OK**, 60/60 artes.
`/api/health` = ok pelo proxy; `versao.json` servido = `de6903789b5a` + alterações locais.

### Suítes do site normal (sem adaptação de alvo)

Logs em `tests/artifacts/migracao-new-implements/bloco5/` (resumo em `resumo.txt`).

| Suíte | Resultado | Observação |
| --- | --- | --- |
| `interface-browser` | aprovada (6 telas) | celular: entrada direta sem casa |
| `seguranca-browser` | 5/5 | — |
| `navegacao-browser` | **16/16** na 2ª execução | 1ª: falha em “ao voltar, as animações retomam” — **erro do teste** (ver abaixo) |
| `contas-browser` | 5/5 | recuperação de senha pela caixa local, exportar/excluir conta |
| `ra-browser` | 13/13 | câmera simulada; fluxo `.y4m` não executado (sem `BAU_FAKE_CAMERA_Y4M`) |
| `inclinacao-browser` | 9/9 | — |
| `cards-official-browser` | aprovada na 3ª execução | 1ª e 2ª: **teste desatualizado** com o catálogo 60/60 (ver abaixo) |
| `assets-browser` | aprovada | 60 cartas persistidas |
| `integration-browser` | aprovada (computador e celular emulado) | QR incorreto/correto, PostgreSQL, isolamento |
| `visual-browser` | aprovada (computador e celular) | cota diária: 2ª abertura do dia recusada |
| `world-integration-browser` | 3/3 | — |
| `escape-paineis-browser` | 3/3 na 2ª execução | 1ª: asserção genérica demais (ver abaixo) |
| `apresentacao-normal-browser` | 4/4 na 3ª execução | QR da apresentação **não** concede carta no normal; QR da conta concede 1; 409 no 2º sorteio do dia |

### Suítes da origem adaptadas ao normal (`BAU_TEST_SITE=http://localhost:5175/`)

Novo `tests/alvo-teste.mjs`: sem a variável, comportamento original (servidor estático do Pages); com ela, usa o
site normal em execução, registra as respostas dos contextos para as auditorias e confere que o aviso da
apresentação **não** aparece. Nas suítes da casa, a API deixa de ser abortada no normal (a casa de um visitante só
pode fazer GET; conferido).

| Suíte | Resultado no normal | Ajustes |
| --- | --- | --- |
| `casa-agenda-browser` | **9/9** | alvo + aviso |
| `casa-ciclos-pausa-browser` | **3/3** (travessia, rachaduras, pausa pelo site) | alvo + aviso |
| `casa-progressiva-browser` | **5/5** (4ª execução) | alvo; API viva só com GET; falha/atraso do catálogo aplicados a `/api/legends` **e** `lendas-ra.json`; porta escolhida no trecho atual |
| `casa-quadros-browser` | **8/8** (2ª execução) | alvo; vizinhas das portas derivadas do catálogo; câmera como página `ra.html`; mensagem do Álbum para visitante |

### Falhas investigadas (todas de teste/instrumentação; nenhuma no produto)

1. **`navegacao` — “ao voltar, as animações retomam”.** Desde a etapa 17 a agenda da casa avança só as animações
   visíveis (as `paused` distantes ficam paradas de propósito). O teste lia a **primeira** animação infinita do
   documento — aqui um lacre distante (sonda `bloco5/sonda-anim.mjs`: lacres distantes parados, visíveis avançando
   857 → 1657 ms em 800 ms). Correção: comparar o conjunto de todas as animações infinitas (nenhuma muda com a aba
   oculta; alguma muda ao voltar).
2. **`cards-official` — Kappa “depois de a carta ser conquistada” e 61 cartas na mesa.** O teste supunha a Kappa
   sem arte e o Saci como carta de exposição (61º). Desde `a493ffc` as 60 têm arte e o Saci é o nº 02. Correção:
   a conta de teste recebe as ilustradas **menos a Kappa**, mantendo a verificação de que virar uma prévia
   pública lacrada **não concede** carta; mesa com 60 cartas e 60 imagens.
3. **`escape-paineis` e `apresentacao-normal` — “nenhum diálogo”.** Contavam qualquer `<dialog>`; a entrada tem
   desde a etapa 16 o diálogo **fechado** do diagnóstico Versão (sonda `bloco5/sonda-dialogos.mjs`: só
   `.diagnostico-dialogo`, fechado, nenhum texto de apresentação em `/`, `?album`, `?conta`, `?qr`). Correção:
   conferir ausência de `dialog.aviso-apresentacao` e de qualquer `dialog[open]`.
4. **`apresentacao-normal` — `IMPRESSAO/QR-APRESENTACAO.png` ausente.** A pasta não foi transportada; o mesmo QR
   passa a ser gerado em memória por `scripts/gerar-qr-apresentacao.mjs` quando a pasta não existe.
5. **`casa-progressiva` — porta `shoji` perto da carta 2.** Com a organização por país (15/12), a shoji fica perto
   da carta 50 (sonda `bloco5/sonda-portas.mjs`: na carta 2 só `saguao` e `colonial` no DOM). O controle com o
   build da apresentação falhou igual (`casa-progressiva-controle-apresentacao.log`), confirmando que não é do
   normal. Correção: porta montada no trecho atual.
6. **`casa-progressiva` — falha/cancelamento do catálogo.** No normal o catálogo vem de `/api/legends`; bloquear ou
   atrasar só o JSON não exercitava a falha. Correção: as duas fontes.
7. **`casa-quadros`** — mesmas causas (portas pela numeração antiga; câmera em iframe; texto do Álbum). Antes da
   correção, o bloco de portas abertas teria **pulado em silêncio** as portas distantes; agora exige ≥ 1 vista
   conferida por porta (shoji 2, ofuda 4, lua 4, jharokha 3, capiz 4).

### Suítes novas para o normal (equivalentes às da apresentação)

As suítes de celular, cartas e enquadramento da origem dependem da câmera em iframe e da coleção temporária da
apresentação. Para o normal foram escritas versões que **reaproveitam o código de medição** da origem, com conta
real, QR da conta, `ra.html` e a cota do servidor:

| Suíte nova | Resultado | O que exercita |
| --- | --- | --- |
| `tests/movel-sem-casa-normal-browser.mjs` | **6/6** (Chromium + Firefox) | visitante com convite; conta nova 0/60; **3 ciclos** Abrir câmera → `ra.html` → QR da conta → ABRIR BAÚ → virar → Abrir meu grimório → Início (contador e última carta pela data do servidor; destaque abre a mais recente); câmera encerrada ao sair (0 trilhas vivas); cota conferida e “dias fictícios” (cartas recuadas um dia no banco de testes entre ciclos); giro, segundo plano, recarga; **troca de conta com resposta atrasada**; tamanhos 320×568 a 844×390; teclado, Versão, chamas paradas; computador com mouse só carrega a casa sob pedido; Firefox ponteiro grosso → direta sem casa. 204 pedidos, **0 da casa**, 0 iframe da casa |
| `tests/cartas-duas-faces-normal-browser.mjs` | **15/15** (13 Chromium + 2 Firefox) | 8 telas: carta 2:3 inteira, controles fora dela, as **60** cabem no verso em cada palco (resumo 14–16 px), mesma carta (ID do servidor) no Álbum; 568×320 com **Boitatá** (3 fontes, sem ameaça/encontro — a conta recebe as outras 59, então o sorteio real só pode trazê-la): Fontes dentro da carta, rola até o último link, nota não vira; Álbum por teclado (inércia, foco preso, Enter/Espaço, Fontes/link/seleção não viram, cliques rápidos, Escape devolve o foco, nome longo); falha de arte; movimento reduzido; Firefox: 60 versos em 16 palcos + revelação com conta |
| `tests/enquadramento-carta-normal-browser.mjs` | **3/3** (18 aberturas) | amostrador quadro a quadro da origem: 16 aberturas (8 telas × QR pequeno/médio/grande, centro/bordas), giro retrato → paisagem no meio da subida, movimento reduzido; carta nunca cortada, termina na área útil, sem saltos, título nunca sobre ela |

### Defeitos encontrados e corrigidos no produto

1. **Resumo da conta anterior visível para a conta seguinte** (`src/App.tsx`, já descrito no bloco 3). A suíte do
   celular segura o `GET /api/album` da conta A por 2 s enquanto B entra. **Controle:** com o `App.tsx` da origem
   (build em `builds/dist-controle-app-origem`), a suíte falha: “o resumo da conta A apareceu para B: 3/60”
   (`bloco5/movel-sem-casa-normal-CONTROLE-app-origem.log`). Com a correção: nenhuma ocorrência.
2. **Chave de abertura pendente nunca descartada depois da revelação** (`public/ra-leitor.js`) — **preexistente**
   (o HEAD `de69037` já fazia igual). Depois de “Abrir meu grimório”, a chave ficava no `sessionStorage`; na
   visita seguinte à câmera na mesma aba (outro dia), ABRIR BAÚ reenviava a chave antiga e recebia de novo a carta
   anterior, sem sortear, até tocar em ESCANEAR NOVAMENTE. Correção: `showReward()` chama `esquecerChave()` (a
   abertura deixou de estar pendente quando a carta está à vista). Recuperação de resposta perdida antes da
   revelação continua igual. Revalidados depois: `ra`, `assets` (recuperação idempotente), `integration`,
   `visual`, `apresentacao-normal`, `movel-sem-casa-normal`.
3. **Carta do Álbum pintada no canto no Firefox** (`src/album.css`) — a observação aberta da etapa 18.
   - Reprodução: Firefox 162, 1366×768, **headless e com janela normal** (Wayland): layout e `elementFromPoint`
     põem a carta em x = 468, y = 54, mas a captura a mostra em (0, 0) (`bloco5/firefox-album/`).
   - Hipótese de composição da etapa 18 (ancestral `position: fixed` com `filter`): **refutada** — sem
     `backdrop-filter`, sem a animação de entrada, sem `perspective` ou sem `container-type`, o defeito continua.
   - Causa isolada: `transform-style: preserve-3d` em `.inspecao-inclinacao`. O único filho (`.carta2`) não tem
     transform e tem a própria `perspective`, então o `preserve-3d` não compunha nada. Trocado por `flat`.
   - Validação: Firefox (headless e janela) pinta a carta no lugar do layout; Chromium com capturas **idênticas
     byte a byte** antes e depois (frente, verso e com inclinação aplicada); `cartas-duas-faces-normal` (com
     Firefox), `inclinacao` e `cards-official` repetidas e aprovadas.
   - Limite: as capturas são do caminho de captura do Firefox (WebDriver BiDi). A tela do aparelho e o Firefox
     Android não foram vistos; ficam no roteiro manual.

### Firefox (computador, headless, snap 162.0; `TMPDIR=~/snap/firefox/common/pw-tmp`)

| Suíte | Resultado | Observação |
| --- | --- | --- |
| `casa-agenda` (`BAU_TEST_TRACE=nao`) | **9/9** | — |
| `casa-ciclos-pausa` | **3/3** na 4ª execução | o laço recebeu **~1 callback/s** (origem: 2–3,5/s). Duas correções **só de instrumentação**: o amostrador do cenário 1 começa na própria página no instante da travessia (antes começava ~3 s depois, pela latência do protocolo, e sobravam 1–2 amostras do lobo parado); os tempos do cenário 2 contam do gatilho gravado na página (antes, “some aos ~11 s” era lido como 9,9 s). Critérios e tolerâncias inalterados; Chromium repetido: 3/3 |
| `casa-quadros` (`BAU_TEST_QUADROS_SO_FIREFOX=1`) | **36 vistas + clique** na 3ª execução | o clique final era feito com a vista ainda girando (o olhar leva ~21 ciclos para assentar no Firefox headless); agora espera o giro parar antes de ler a grade e clicar. Sonda: o clique na carta 5 define o alvo na hora (`bloco5/sonda-clique-firefox.log`) |
| `movel-sem-casa-normal`, `cartas-duas-faces-normal` | aprovadas (ramos Firefox) | ver acima |

Firefox de computador e toque emulado **não** validam Firefox Android, Galaxy A34 nem câmera física.

### Outras verificações

| Verificação | Resultado |
| --- | --- |
| `proxy-ip-http.mjs` (HTTP real: proxy do Vite → Uvicorn → FastAPI, SQLite descartável) | **9/9**; `dist/` temporário copiado do build normal e removido em seguida |
| Mensagens entre páginas | nenhum `postMessage(..., '*')`; todos os ouvintes conferem `origin` e `source` |
| Apresentação opcional: `apresentacao-browser` (build de hoje em `builds/dist-apresentacao`, servido na 5176 sem API) | **22/22**; nenhuma chamada à API |
| `diagnostico-falha-controlada` (coleta de evidências) | aprovada (falha injetada de propósito, relatório/trace/captura conferidos) |
| `tsc --noEmit` (final) | sem erros |
| `npm test` (final, com os dois builds) | **73: 72 aprovados, 0 falhas, 1 pulado** (pasta `IMPRESSAO/`, excluída de propósito) |

### Comparativo curto de desempenho (normal, antes × depois)

Ferramenta nova `tests/medida-curta-normal.mjs` (só usa o que existe nos dois builds). Condições: Chromium com GPU
desta máquina, CPU 4×, visitante, mesma API/banco descartáveis, **uma passagem**, cada build com o **próprio**
`lendas-ra.json` (`BAU_MEDIDA_CATALOGO_LOCAL=1`, bloqueia só `GET /api/legends`). Antes = build de `de69037`
(cópia isolada); depois = build migrado. Arquivos: `tests/artifacts/migracao-new-implements/desempenho/`.

| Medida | Antes (`de69037`) | Depois (migrado) |
| --- | --- | --- |
| Computador: “Entrar na casa” até a casa pronta | 5 182 ms | 1 301 ms |
| Carta parada (7 s): tarefas / estilo / layout | 955,8 / 169,7 / 45,5 ms/s | 236,4 / 36,4 / 9,8 ms/s |
| Carta parada: rAF da página | 49,9 /s | 10,1 /s |
| 6 trocas por “próxima”: tarefas | 974 ms/s em 9,2 s | 920 ms/s em 5,5 s |
| Tempo até assentar cada troca (mediana / máx.) | 1 597 / 1 742 ms | 866 / 1 020 ms |
| Bytes de `/casa/` no percurso do computador | 149 kB | 1 068 kB (texturas e jardim pré-gerados) |
| Celular 390×844: botão “Entrar na casa” | sim | não |
| Celular: iframe da casa / pedidos exclusivos da casa | 0 / 0 | 0 / 0 |
| Celular: entrada em repouso (10 s): tarefas | 4,4 ms/s | 1,1 ms/s |
| Celular: repouso depois do Álbum (5 s) | 3,4 ms/s | 0,7 ms/s |

Leitura e limites:

- O build antigo **não tem** como desligar aparições e easter eggs (`Bau.aparicoes.encerrar`/`Bau.eggs.encerrar`
  não existem); no novo eles foram desligados nas janelas. Parte da diferença de “carta parada” pode vir disso.
- O novo troca **CPU por bytes**: texturas e jardim deixaram de ser gerados no navegador e passaram a ser baixados
  (~0,9 MB a mais na primeira visita à casa).
- O tempo de troca inclui a animação de caminhada, cuja duração pode ter mudado entre as versões; não é só custo de
  processamento.
- No celular, nos dois builds a casa só carregava sob pedido; o ganho é não oferecer a casa e manter a entrada
  parada.
- Uma passagem, uma máquina, Chromium; **sem medição de memória** e sem A34. Não é um percentual universal.

### Não executado nesta etapa

- câmera física, Galaxy A34, Firefox Android e zoom real do navegador;
- vídeo `.y4m` da câmera falsa do Chromium (`BAU_FAKE_CAMERA_Y4M`);
- suítes antigas não relacionadas à migração: `atmosphere`, `creatures*`, `hauntings*` (cena 3D antiga);
- `tests/enquadramento-carta-browser.mjs` e `tests/cartas-duas-faces-browser.mjs` da **apresentação** (as versões
  normais acima cobrem o normal);
- campanha de medição da etapa 17 (fora do escopo).

## 6. Fechamento local

### Documentação atualizada para descrever o normal

- `README.md`: normal primeiro (situação da branch, atualização do banco antigo, testes reais do normal com API);
  apresentação como **opcional** no fim; sem Pages/`IMPRESSAO/`.
- `LEIA-ME.txt`, `APRESENTACAO-AMANHA.md`: normal primeiro; apresentação opcional.
- `database/README.md`: “Qual é o seu caso” (instalação nova, banco anterior a 15/12, atualização futura de textos).
- `docs/DIVERGENCIAS-PDFS.md`: coluna “sistema atual” = `new-implements` normal; fechamento corrigido (a
  **apresentação** foi publicada em HTTPS a partir da `modo-teste`; a versão normal com backend **não** está
  publicada; 81 referências sem ação pontual pendente; limites das fontes e Escadas no Canadá em `FONTES.md`).
- `docs/CORRECOES-E-VALIDACAO-LOCAL.md`, `DESEMPENHO.md`, `CPU-CASA-TAREFAS.md`, `MODO-APRESENTACAO.md`: copiados
  da origem com nota no topo separando histórico da `modo-teste` e situação desta branch; links para
  `GITHUB-PAGES.md` apontam para o arquivo na `modo-teste` no GitHub.
- `docs/{CARTAS-INTEGRADAS,CHECKLIST-CELULAR,CONTAS-E-PRIVACIDADE,QR-POR-CONTA,SEGURANCA,VALIDACAO-VISUAL}.md`:
  atualizações factuais da origem (duas faces, celular sem casa, QR da apresentação recusado no normal).
- Suítes que orientavam `npm run build:pages` passaram a indicar `BAU_TEST_SITE` (ou a suíte normal equivalente).

### Revisão do diff

- Índice vazio (nada em stage). Nenhum commit, push, merge, reset ou publicação.
- Código de produto diferente da origem: só `src/App.tsx` (resumo por conta; bfcache), `public/ra-leitor.js`
  (chave descartada na revelação), `src/album.css` (`flat` no invólucro da carta) e `package.json` (sem Pages).
- Testes diferentes da origem: `navegacao`, `cards-official`, `escape-paineis`, `apresentacao-normal`,
  `apresentacao-browser` (QR em memória sem `IMPRESSAO/`), `casa-agenda`, `casa-ciclos-pausa`, `casa-progressiva`,
  `casa-quadros` (alvo normal e instrumentação Firefox), `movel-sem-casa-browser` (só a nota de uso).
- `git diff --check`: só a linha em branco final de `docs/IMAGENS.md`, igual à da origem.
- `docs/IMAGENS.md` e os demais documentos de catálogo são cópias da origem.

### Limpeza do ambiente descartável

Encerrados por mim: `vite preview` (5175 e 5176), API (8791) e o PostgreSQL descartável (`pg_ctl stop`; dados no
scratchpad da sessão). O PostgreSQL do sistema (`/var/lib/postgresql/18/main`) não foi tocado. Pastas `dist/` e
`dist-apresentacao/` usadas temporariamente na raiz foram removidas; nenhuma existia antes. `backend/.env` não
existe nem foi criado; `backend/.venv` não existe no destino. A pasta da `modo-teste` continua limpa (`341b03b`),
sem arquivos novos no `backend/` nem no `.venv`. O Firefox com janela foi aberto brevemente duas vezes (sondas do
Álbum) e fechado.

### Inventário para o commit

Gerado de `git status --short --untracked-files=all`. As evidências em `tests/artifacts/` são ignoradas pelo Git
e **não** entram.

### Novos (não rastreados — incluir no commit): 176

- Imagens: `public/casa/img/cartas/` (84); `public/casa/img/jardim/` (23); `public/casa/img/texturas/` (9)
- `apresentacao/estatico/ra-apresentacao.html`, `apresentacao/estatico/ra-apresentacao.js`, `backend/ensaio_atualizacao_catalogo.py`, `database/05_remover_kasa_obake.sql`, `docs/CPU-CASA-TAREFAS.md`, `docs/MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md`, `docs/MODO-APRESENTACAO.md`, `public/caminhos.js`, `public/carta-duas-faces.css`, `public/carta-duas-faces.js`, `public/casa/js/diagnostico.js`, `public/entrada/ritual-paisagem.svg`, `public/entrada/ritual-retrato.svg`, `public/modo.js`, `public/qr-apresentacao.js`, `public/ra.css`, `public/resumos-cartas.js`, `public/toque-carta.js`, `scripts/apresentar.mjs`, `scripts/gerar-entrada-ritual.mjs`, `scripts/gerar-jardim-estatico.mjs`, `scripts/gerar-qr-apresentacao.mjs`, `scripts/gerar-texturas-reduzidas.mjs`, `scripts/medir-entrada-bau.mjs`, `src/EntradaDireta.tsx`, `src/apresentacao/AvisoApresentacao.tsx`, `src/apresentacao/CameraApresentacao.tsx`, `src/apresentacao/ControlesApresentacao.tsx`, `src/apresentacao/colecao-temporaria.d.ts`, `src/apresentacao/colecao-temporaria.js`, `src/apresentacao/sessao.ts`, `src/caminhos.ts`, `src/experiencia.ts`, `tests/alvo-teste.mjs`, `tests/apresentacao-browser.mjs`, `tests/apresentacao-normal-browser.mjs`, `tests/apresentacao.test.mjs`, `tests/cartas-duas-faces-browser.mjs`, `tests/cartas-duas-faces-normal-browser.mjs`, `tests/cartas-duas-faces.test.mjs`, `tests/casa-agenda-browser.mjs`, `tests/casa-ciclos-pausa-browser.mjs`, `tests/casa-medida.mjs`, `tests/casa-progressiva-browser.mjs`, `tests/casa-progressiva.test.mjs`, `tests/casa-quadros-browser.mjs`, `tests/diagnostico-falha-controlada.mjs`, `tests/diagnostico.mjs`, `tests/enquadramento-carta-browser.mjs`, `tests/enquadramento-carta-normal-browser.mjs`, `tests/entrada-movel-medida.mjs`, `tests/escape-paineis-browser.mjs`, `tests/experiencia.test.mjs`, `tests/fontes-firefox-browser.mjs`, `tests/link-redefinicao.mjs`, `tests/link-redefinicao.test.mjs`, `tests/medida-curta-normal.mjs`, `tests/movel-sem-casa-browser.mjs`, `tests/movel-sem-casa-normal-browser.mjs`, `tests/servidor-estatico.mjs`

### Modificados: 101

- Imagens: `public/casa/img/cartas/` (20)
- `.gitignore`, `APRESENTACAO-AMANHA.md`, `LEIA-ME.txt`, `README.md`, `backend/app/services/catalog.py`, `backend/demo_account.py`, `backend/tests/test_demo.py`, `backend/tests/test_game.py`, `database/02_catalogo.sql`, `database/README.md`, `docs/CARTAS-INTEGRADAS.md`, `docs/CHECKLIST-CELULAR.md`, `docs/CONTAS-E-PRIVACIDADE.md`, `docs/CORRECOES-E-VALIDACAO-LOCAL.md`, `docs/DESEMPENHO.md`, `docs/DIVERGENCIAS-PDFS.md`, `docs/FONTES.md`, `docs/IMAGENS.md`, `docs/QR-POR-CONTA.md`, `docs/SEGURANCA.md`, `docs/SORTEIO-E-RARIDADES.md`, `docs/VALIDACAO-VISUAL.md`, `package.json`, `public/card-art.js`, `public/casa/LEIA-ME.md`, `public/casa/cartas.html`, `public/casa/css/estilo.css`, `public/casa/index.html`, `public/casa/js/aparicoes.js`, `public/casa/js/card-view.js`, `public/casa/js/cartas-flip.js`, `public/casa/js/cartas.js`, `public/casa/js/colecao.js`, `public/casa/js/config.js`, `public/casa/js/corredor.js`, `public/casa/js/decor.js`, `public/casa/js/easter-eggs.js`, `public/casa/js/gore.js`, `public/casa/js/house-catalog.js`, `public/casa/js/jardim.js`, `public/casa/js/main.js`, `public/casa/js/planta.js`, `public/casa/js/texturas.js`, `public/fontes/fontes-casa.css`, `public/fontes/fontes-site.css`, `public/legend-images.js`, `public/lendas-ra.json`, `public/lendas/manifest.json`, `public/marcador.html`, `public/privacidade.html`, `public/qr-pose.js`, `public/qr-tracker.js`, `public/ra-leitor.js`, `public/ra.html`, `public/ra.js`, `public/raridades.json`, `scripts/catalogo-sql.mjs`, `scripts/sincronizar-catalogo.mjs`, `scripts/sincronizar-imagens.mjs`, `src/Album.tsx`, `src/App.tsx`, `src/LegendImage.tsx`, `src/Portais.tsx`, `src/album.css`, `src/data/lendas.ts`, `src/style.css`, `tests/api-ra.test.mjs`, `tests/assets-browser.mjs`, `tests/cards-official-browser.mjs`, `tests/collection.test.mjs`, `tests/contas-browser.mjs`, `tests/images.test.mjs`, `tests/inclinacao-browser.mjs`, `tests/integration-browser.mjs`, `tests/interface-browser.mjs`, `tests/navegacao-browser.mjs`, `tests/qr-pose.test.mjs`, `tests/qr-tracker.test.mjs`, `tests/ra-browser.mjs`, `tests/visual-browser.mjs`, `vite.config.ts`

### Removidos: 1

- `src/IllustratedCard.tsx`

**Não entram (exclusivos da publicação/impressão da apresentação, ficam na `modo-teste`):**
`.github/workflows/pages-apresentacao.yml`, `IMPRESSAO/*`, `scripts/pages.mjs`, `tests/pages.test.mjs`,
`tests/pages-subpasta-browser.mjs`, `tests/qr-apresentacao-arquivos.mjs`, `docs/GITHUB-PAGES.md`.

### Roteiro para você

1. **Revisar** por grupo: catálogo/artes (bloco 2), interface (bloco 3), casa (bloco 4), testes, documentação.
   Atenção especial às quatro adaptações de produto listadas em “Revisão do diff”.
2. **Banco (se o seu tem a Kasa-obake):** pgAdmin → **Backup** de `bau_das_lendas` → feche a API → (opcional) rode a
   consulta “quem será afetado” do `database/README.md` → `05_remover_kasa_obake.sql` → `02_catalogo.sql` →
   `03_validacao.sql` (tudo OK). Lembre: o `05` **apaga** a Kasa-obake das coleções; não há compensação automática.
3. **Iniciar o normal:** `npm ci` (já feito nesta pasta) e, com o seu `backend/.venv` e `backend/.env` prontos,
   `bash scripts/iniciar-local.sh` (API em 127.0.0.1:8000 + `npm start` em <http://localhost:5175>). O botão
   discreto **Versão** deve mostrar `de6903789b5a + alterações locais` até o commit.
4. **Computador (Chromium e Firefox com janela):** Entrar na casa → SEGUIR AS PEGADAS → próxima/anterior nas duas
   paredes → clique num quadro em foco abre o Álbum, Fechar volta ao mesmo ponto → parado alguns segundos, velas e
   lâmpadas seguem piscando. No **Firefox**, abra uma carta no Álbum e confira que ela aparece **centralizada**
   (o defeito da etapa 18 foi corrigido no caminho de captura; a tela real ainda não foi vista por mim).
5. **Galaxy A34 (HTTPS até o computador, ver “Celular e publicação” no README):** entrada direta sem casa (Abrir
   câmera, Ver álbum, contador e última carta); Abrir câmera → QR **da sua conta** impresso ou na tela de outro
   aparelho → ABRIR BAÚ → tocar para virar → Abrir meu grimório → Início (contador +1). No dia seguinte, na mesma
   aba, a câmera deve sortear uma carta **nova** (correção da chave pendente). Deitado (paisagem), a carta inteira e
   o relato sem rolagem; Fontes dentro da carta. Firefox Android, se possível.
6. **Commit** (feito por você): inclua os novos da lista acima (inclusive as imagens) e as remoções.

### Pendências e limites reais

- Não validados: câmera física, Galaxy A34, Firefox Android, zoom real, a tela do Firefox de computador para a
  carta do Álbum (só o caminho de captura), memória/GPU de outra máquina.
- Firefox headless desta máquina recebeu ~1 callback/s; as suítes Firefox passaram com esperas por estado, mas a
  lentidão em si não foi investigada.
- Hospedagem pública do normal (HTTPS + API) não existe; fica para outra etapa.
- A pasta `IMPRESSAO/` não é versionada aqui; `npm run apresentar` a cria sob demanda.
