# Auditoria geral — `new-implements` (16/12/2026)

Diagnóstico do projeto inteiro depois da migração da `modo-teste` e da correção dos roteiros de celular.
**Nada do produto foi alterado nesta auditoria.** Saídas: este arquivo e `tests/artifacts/auditoria-geral-new-implements/`
(ignorada pelo Git).

## 0. Snapshot auditado

| Item | Valor |
| --- | --- |
| Raiz / branch | `…/new-implements/Bau-das-Lendas`, branch `new-implements` |
| HEAD | `de6903789b5af80bc7e8de9aa9801b3aa337e780` (igual à base histórica da migração) |
| Árvore | **suja**: 101 modificados, 140 novos, 1 removido (`src/IllustratedCard.tsx`) — `git-status.txt` |
| Manifesto | 451 arquivos próprios (rastreados + novos não ignorados, sem `node_modules`) com SHA-256: `manifesto-arquivos.txt`, `manifesto-sha256.txt` |
| Origem das melhorias | `341b03b` (`modo-teste`), referência histórica |
| Alterações desde a migração | só `docs/CHECKLIST-CELULAR.md` e `docs/DESEMPENHO.md` (prompt 1, texto). Nenhum arquivo de produto mudou depois dos testes desta auditoria |

Builds e testes desta auditoria rodaram numa **cópia fiel** da árvore local (rsync sem `node_modules`, `.env`, `.venv`,
`dist*`, `tests/artifacts`; `node_modules` por link) no scratchpad da sessão. O pré-build (`sincronizar-imagens`,
`sincronizar-catalogo`, `preparar-leitor-qr`) não alterou nenhum arquivo-fonte na cópia (`git status` idêntico).

### Matriz de cobertura

| Área | Arquivos principais | Como foi coberta |
| --- | --- | --- |
| React/TS | `src/*.tsx`, `src/experience`, `src/apresentacao` | `tsc` (no build), leitura de App/Entrada/Album/Conta, suítes de navegador |
| JS estático / RA | `public/ra*.js`, `carta-duas-faces.js`, `toque-carta.js`, `card-art.js`, `modo.js` | leitura do fluxo de chave/QR/cota, `npm test`, `ra-browser` (migração) |
| Casa | `public/casa/**` (180 arquivos) | leitura de mensagens entre janelas; suítes da casa da migração (não repetidas, ver §5) |
| Backend | `backend/app/**` | leitura de rotas de sorteio, sessão, CSRF, config; pytest SQLite + PostgreSQL; sonda própria |
| Banco/SQL | `database/0*.sql`, Alembic | instalação nova `01→02→04` + `03`; pytest SQL; ensaio de atualização `05→02→03` |
| Catálogo | `public/lendas-ra.json`, `raridades.json`, `resumos-cartas.js` | conferência por script (IDs, números, artes, fontes, pesos) |
| Artes/recursos | `public/casa/img/cartas` (120), `modelos/bau.glb` | existência + tipo de arquivo de todas |
| Scripts | `scripts/*`, `backend/*.py` helpers | leitura dos que foram executados (pré-build, `app.servidor`, ensaio) |
| Testes | `tests/*.mjs`, `backend/tests` | executados (§5); não alterados |
| Docs | README, `database/README.md`, `docs/*` | revisão cruzada focada (§4) |
| Config/publicação | `vite.config.ts`, `.gitignore`, `.env.example`, `package.json` | leitura; sem `.env` real |

**Não examinados linha a linha:** os 180 arquivos da casa além das mensagens entre janelas (cobertos pelas suítes
da migração), `public/vendor/*` (bibliotecas copiadas; só presença), docs históricos (`assombracoes.md`, `criaturas.md`,
`atmosfera.md`, `integracao.md`, `verificacao.md`, `AUDITORIA-FINAL.md`).

## 1. Defeitos comprovados

Nenhum defeito crítico ou alto foi encontrado. Os itens abaixo são confirmados por leitura do código (indicado em
"Evidência"); nenhum deles perde cartas ou quebra autorização.

### D-01 — Entrada fica em esqueleto "carregando" para sempre quando `/api/album` falha (baixa)

| Campo | Conteúdo |
| --- | --- |
| Local | `src/App.tsx:518-524` (`.catch(() => setResumoConta(null))`) + `src/EntradaDireta.tsx:31` |
| Reprodução | Logado, Início com a API caída ou devolvendo 503 no `/api/album` |
| Esperado × observado | Esperado: aviso de falha / nova tentativa. Observado (código): `resumo = null` → seção vazia com `aria-busy="true"`, sem texto e sem nova tentativa até trocar de tela, focar a aba de volta via bfcache ou recarregar |
| Evidência | Leitura estática; não reproduzido em navegador |
| Causa | Comprovada no código: erro e "carregando" usam o mesmo estado `null` |
| Impacto | Pessoa logada sem ver contador/última carta e sem explicação; não é um falso 0/60 nem perda de dados |
| Correção proposta | Estado de erro distinto (`{dono, erro: true}`) com frase curta e botão "Tentar de novo"; validar com rota `/api/album` abortada no Playwright |

### D-02 — Respostas idempotentes antigas devolvem o retrato do catálogo antigo (baixa)

| Campo | Conteúdo |
| --- | --- |
| Local | `backend/app/services/collection.py` (`DrawRequest.result` guarda `legend_data` no momento do sorteio); `database/05_remover_kasa_obake.sql` |
| Reprodução | Ensaio `backend/ensaio_atualizacao_catalogo.py`: "B: chave da Kasa de hoje devolve a resposta guardada" |
| Esperado × observado | A repetição devolve a resposta original — **comportamento desejado** pela idempotência. Efeito colateral: ela traz número antigo (pré-renumeração) ou a Kasa-obake, que já não está no catálogo nem na coleção |
| Evidência | Execução (`ensaio-catalogo.log`) + leitura |
| Causa | Comprovada: snapshot congelado por projeto |
| Impacto | Só quem tinha uma abertura pendente na aba (chave em `sessionStorage`) no momento da atualização. Verá a carta antiga uma vez; a coleção do servidor está correta |
| Correção proposta | Nenhuma obrigatória. Opcional: documentar no `database/README.md`; ou, no cliente, mesclar `legend` com o catálogo atual por ID ao exibir |

## 2. Itens necessários ainda ausentes

| Item | Objetivo | Situação |
| --- | --- | --- |
| Preparação local desta pasta: `backend/.env` e `backend/.venv` não existem aqui | uso local | Condição de preparação, não defeito. Seguir "Preparação única" do README |
| Atualizar o banco real (`05 → 02 → 03`, com backup) se ainda tiver a Kasa-obake | uso local | Depende de você; procedimento e impacto documentados em `database/README.md` |
| Commit da árvore (140 novos, 1 removido) | entrega | Nenhum recurso necessário está ignorado por engano (`git ls-files -o -i` em `src public database backend/app scripts apresentacao` vazio) |
| Hospedagem do normal (frontend + API + PostgreSQL) com HTTPS, `PUBLIC_ORIGIN`, `COOKIE_SECURE=true`, HSTS no proxy | publicação | **Não existe**. Exemplos fictícios em `docs/SEGURANCA.md` §Produção |
| SMTP real e dados administrativos do aviso de privacidade (`[A preencher]`) | publicação | Pendentes (`docs/CONTAS-E-PRIVACIDADE.md`) |
| Política de backup/retensão de logs; rotação do log local | publicação | "definir antes de publicar" |
| Limite de tentativas compartilhado (hoje em memória do processo) | publicação com >1 worker | Pendente, documentado |
| Separar role de migração da role da aplicação | publicação | Pendente, documentado |
| Enunciado/rubrica acadêmica | entrega acadêmica | Não está no repositório: não é possível certificar cumprimento acadêmico integral |

## 3. Hipóteses e validações pendentes

### H-01 — Chave de abertura fica guardada se a pessoa sai durante a animação (média-baixa, provável)

`public/ra-leitor.js`: a chave só é esquecida em `showReward()` (linha ~415) ou em recusas. Entre a resposta 200 do
`POST /draws` e o fim da animação (~1,75 s; mais se a aba for para segundo plano, porque o rAF para), sair da câmera
(`pagehide` → `encerrarLeitor`) deixa `bau-pending-draw:<id>` no `sessionStorage`. Voltar à câmera na **mesma aba**
num dia seguinte reenviaria a chave antiga: aparece de novo a carta de ontem e só o toque seguinte sorteia.
A carta já está gravada no servidor; nada se perde. É a mesma família do defeito corrigido na migração, numa janela
menor. **Não reproduzido em navegador**. Validar com Playwright: atrasar `showReward` (rota lenta da arte ou aba
oculta), navegar para fora, avançar o relógio do servidor de teste e voltar. Correção mínima: esquecer a chave logo
que a resposta 200 chega (o resultado já está em memória).

### Pendências que exigem aparelho

- Câmera física, A34, Firefox Android, Safari/iPhone: nada executado. `docs/CHECKLIST-CELULAR.md` segue todo PENDENTE.
- Firefox na tela (não captura) da carta do Álbum com `transform-style: flat`: a migração provou layout e captura; a
  pintura observada numa janela real não foi vista. Conferir abrindo uma carta no Álbum no Firefox com janela.
- Dependências Python: **não auditadas** contra advisories (sem `pip-audit` disponível sem instalar no venv). Rodar
  `pip-audit -r backend/requirements.lock.txt` num venv temporário.

## 4. Melhorias opcionais

| Melhoria | Benefício | Custo |
| --- | --- | --- |
| Rodar a API a partir de `backend/` é exigido para ler `.env` (`env_file='.env'` relativo ao diretório atual). Usar caminho absoluto | evita surpresa ao iniciar de outro diretório (hoje falha de forma segura: assume produção) | 1 linha + teste |
| Mesclar a carta repetida com o catálogo atual por ID (ver D-02) | número correto após renumeração | pequeno |
| Mensagem de erro com nova tentativa no resumo (D-01) já é a correção | — | — |
| Comparativo de desempenho equivalente (aparições desligadas nos dois builds ou em nenhum) | número causal confiável | médio |

## 5. Verificações aprovadas e cobertura

Ambiente desta auditoria (tudo descartável): PostgreSQL 18 próprio (`initdb` no scratchpad, `127.0.0.1:55492`, só TCP;
bancos `aud_api`, `aud_vazio` (sentinela), `aud_pytest`, `aud_antigo`); API `app.servidor --port 8792` executada **fora**
de `backend/` (para não carregar nenhum `.env`), Python do `.venv` da `modo-teste` só executado (`-B`,
`PYTHONDONTWRITEBYTECODE=1`), `APP_ENV=development`, e-mail local no scratchpad, JWT aleatório; site = build normal novo
da cópia servido por `vite preview` em `localhost:5175` com proxy para 8792. `/api/health` = ok.

| Verificação | Resultado (novo, neste snapshot) | Evidência |
| --- | --- | --- |
| pytest SQLite | 71 aprovados, 86 pulados (exigem PostgreSQL) | `pytest-sqlite.log` |
| pytest PostgreSQL | **144 aprovados**, 13 pulados | `pytest-pg.log` |
| Ensaio de atualização do catálogo (banco antigo fictício, `05→02→03`, repetições) | **27/27** | `ensaio-catalogo.log` |
| Instalação nova `01→02→04` + `03_validacao.sql` | 0 FALHA | `sql-instalacao.log`, `sql-03.log` |
| Build normal (`tsc && vite build`) | ok; `versao.json` = `de6903789b5a` + `alteracoesLocais: true` (não copia o SHA da origem); `modo.js` falso | `build-normal.log` |
| Build da apresentação | ok; só `dist-apresentacao/modo.js` tem `APRESENTACAO = true` | `build-apres.log` |
| `npm test` | 73: **72 aprovados**, 0 falhas, 1 pulado (`IMPRESSAO/`, excluída de propósito) | `npm-test.log` |
| `npm audit` (somente leitura) | 0 avisos (9 dependências de produção, 61 no total) | — |
| Catálogo | 60 cartas, 60 IDs e 60 números únicos; Saci nº 02; sem Kasa-obake; Escadas no Canadá; 60 artes existem; 120 arquivos de arte, todos JPEG/WebP válidos; `bau.glb` glTF 2 válido; 81 referências (80 URLs distintas), todas com título, URL http(s) e nota; resumos para os 60 IDs; pesos 75/20/5 (36/18/6 cartas) | comando no relatório da sessão |
| Sonda de concorrência na API real descartável | 10 `POST /draws` simultâneos, chaves diferentes → **1×200, 9×409**; progresso 1; mesma chave em outra conta → sorteio próprio; QR de outra conta → **403** | `sonda-concorrencia.mjs/.log` |
| Mensagens entre janelas (`App.tsx`, `casa/js/main.js`, `colecao.js`) | todas conferem `origin` **e** `source`; envios com `location.origin` | leitura |
| CSRF/cabeçalhos/config | `POST` exige `Origin` permitida + `X-Bau-Request`; cookie `HttpOnly`, `SameSite=Lax`, `path=/api`; produção recusa HTTP, e-mail local e origens não HTTPS; JWT ≥ 32 | leitura + pytest |
| Suítes de navegador (Chromium) | ver tabela abaixo | `navegador/*.log` |

| Suíte (Chromium, site normal, `BAU_TEST_SITE=http://localhost:5175/`) | Resultado |
| --- | --- |
| `interface-browser` | aprovada (6 telas; celular sem casa) |
| `seguranca-browser` | 5/5 (catálogo malicioso → texto, `javascript:` e `..` recusados) |
| `contas-browser` | aprovada (recuperação pela caixa local, exportar e excluir conta) |
| `integration-browser` | computador e celular emulado aprovados (QR incorreto/correto, PostgreSQL, recarga, logout, isolamento) |
| `visual-browser` | aprovada |
| `movel-sem-casa-normal-browser` | aprovada: 320×568 … 844×390 sem rolagem lateral, alvos ≥ 44 px, nada da casa; janela estreita com mouse mantém a casa sob demanda |
| `cartas-duas-faces-normal-browser` | aprovada (duas faces, Fontes, movimento reduzido) |
| `enquadramento-carta-normal-browser` | aprovada (giro retrato→paisagem, movimento reduzido) |
| `escape-paineis-browser` | aprovada |
| `navegacao-browser` | 16/16; listeners estáveis em 3 entradas/saídas (191, 191, 191) |

Todas aprovadas na **primeira** execução, sem alteração de testes.

Medida curta (`tests/medida-curta-normal.mjs`, Chromium, CPU 4×, uma passagem, aparições/eggs desligadas) — `medida-curta.json`:
entrada na casa 1,24 s; carta parada 251 ms/s de tarefas, 10 rAF/s; troca de quadro assenta em ~0,8 s (mediana);
celular 390×844 em repouso 1,2 ms/s, **0 pedidos exclusivos da casa**, sem iframe da casa, 15 pedidos / 289 KB.
Coerente com a migração (236 ms/s; 1,3 s). Não é medida do A34.

**Reaproveitado da migração (mesmo código de produto, mesmos hashes; só dois docs mudaram depois):** suítes da casa
(quadros, progressiva, agenda/pausa) em Chromium e Firefox, `ra-browser` 13/13, `inclinacao` 9/9, `cards-official`,
`assets`, `world-integration`, `apresentacao-*`, `proxy-ip`, desempenho antes/depois. Ver
`docs/MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md` §5. Não foram repetidas aqui.

Sobre desempenho: o "956 → 236 ms/s" da migração **não** é um ganho causal garantido (aparições desligadas só no
build novo). Vale como ordem de grandeza, não como percentual.

## 6. O que não foi verificado

| Item | Por quê | Como conferir |
| --- | --- | --- |
| Câmera física, A34, Firefox Android, Safari | sem aparelho | `docs/CHECKLIST-CELULAR.md` + roteiro de `docs/DESEMPENHO.md` |
| Pintura real da carta no Firefox com janela | headless só prova captura | abrir Álbum no Firefox com janela |
| Advisories de Python | sem ferramenta sem instalar | `pip-audit` em venv temporário |
| H-01 em navegador | exige manipular relógio do servidor de teste | sonda Playwright descrita em H-01 |
| SMTP real, HTTPS público, proxy real | não há hospedagem | após escolher hospedagem |
| Leitura linha a linha da casa e de `public/vendor` | volume; coberto por suítes | — |

Desvio registrado: o ensaio `backend/ensaio_atualizacao_catalogo.py` grava seu relatório num caminho fixo,
`tests/artifacts/ensaio-atualizacao-catalogo.json` (fora da pasta desta auditoria, também ignorado pelo Git); o arquivo
da migração com esse nome foi sobrescrito pela execução desta auditoria. Da mesma forma, as suítes versionadas
gravam capturas nas próprias pastas padrão (`tests/artifacts/interface`, `integration`, `cards-official`, `diagnostico`,
`migracao-new-implements/cartas-normal`), todas ignoradas pelo Git.

Encerramento: API (8792), `vite preview` (5175) e o PostgreSQL descartável (55492) foram encerrados por esta auditoria;
a cópia de build fica no scratchpad. Hashes do manifesto conferidos no fim (§0).

## 7. Prontidão por objetivo

| Objetivo | Estado | Motivo / ação |
| --- | --- | --- |
| Uso local do normal (contas/API/PostgreSQL) | **Pronto nas condições testadas, com ressalvas** | Tudo aprovado em ambiente descartável. Ressalvas: preparar `.env`/`.venv` nesta pasta; atualizar o banco real com backup (`05→02→03`) se ainda tiver a Kasa-obake |
| Apresentação opcional | **Pronto nas condições testadas** | Build separado ok; suítes da migração aprovadas |
| Galaxy A34 com câmera física | **Não verificado** | Executar o checklist |
| Publicação pública do normal com backend | **Bloqueado** | Falta hospedagem, HTTPS, SMTP, aviso de privacidade preenchido, backup e limite compartilhado. Não é falha do funcionamento local |

## 8. Sequência recomendada de correções (não implementadas)

1. H-01: esquecer a chave de abertura assim que o `POST /draws` responde 200, com teste Playwright.
2. D-01: estado de erro com "Tentar de novo" no resumo da entrada.
3. Rodar `pip-audit` num venv temporário e registrar o resultado.
4. Conferir no Firefox com janela a carta do Álbum; depois, o checklist físico no A34.
5. Atualizar o banco real com backup; commit.
6. Para publicar: escolher hospedagem e cumprir a lista do §2.

---

## Fechamento (16/12/2026, depois da auditoria)

Execução separada da auditoria original acima, que fica preservada como registro. Evidências em
`tests/artifacts/fechamento-auditoria-new-implements/` (`antes/` = build sem as correções, `depois/` = build final).

**Snapshot de partida:** HEAD `9cd465118a72` (commit "Migra melhorias da modo-teste…"), árvore **limpa**.
Builds em cópias fiéis da árvore local no scratchpad; `versao.json` do build final = `9cd465118a72` + `alteracoesLocais: true`.
Ambiente descartável: PostgreSQL 18 em `127.0.0.1:55493` (bancos `fec_api` e `fec_vazio`, este último como sentinela),
instalado por `01→02→04`; API `app.servidor` na porta 8793, executada fora de `backend/` e sem `.env`; site em `localhost:5175`.

### Status dos itens

| Item | Status | Resumo |
| --- | --- | --- |
| H-01 | **Reproduzido e corrigido** | Build anterior: depois de sair pelo "← INÍCIO" durante a revelação (resposta 200 já recebida), a chave ficou no `sessionStorage`. No dia seguinte (datas recuadas só no banco descartável), a mesma aba reenviou a chave e recebeu **o sorteio de ontem** (mesmo `id`, `barbara-dos-prazeres`, coleção continuou 1/60). Ver `antes/h01.log` e `antes/h01-diagnostico.log`. Build final: 4/4 cenários (`depois/h01.log`) |
| D-01 | **Corrigido** | Build anterior: o aviso nunca aparece (`antes/d01.log`, espera esgotada). Build final: 3/3 cenários (`depois/d01.log`, capturas em `depois/d01/`) |
| D-02 | **Reclassificado: efeito de compatibilidade histórico** | Nada reescrito. A repetição de uma chave anterior à atualização devolve a resposta guardada (Kasa-obake ou número antigo). Alcance: só uma abertura que ficou pendente na aba sem resposta. Com a correção do H-01, esse caso fica restrito a respostas realmente perdidas. Nota acrescentada em `database/README.md` |
| Dependências Python | **Sem vulnerabilidades conhecidas** | pip-audit 2.10.1 (Python 3.14.4, venv temporário já removido): `pip-audit -r backend/requirements.lock.txt --no-deps --disable-pip`. Bases **PyPI e OSV**: 45 pacotes fixados, **0 vulnerabilidades**. São de execução os pacotes de FastAPI, uvicorn, SQLAlchemy, psycopg, pwdlib, PyJWT e pydantic; são de teste pytest, iniconfig, pluggy, Pygments e httpx. Nenhuma versão mudou. Aviso da ferramenta: o lock não tem hashes (recomendação, não falha). Saída em `pip-audit.txt` e `pip-audit.json` |

### Mudanças deste fechamento

- `public/ra-leitor.js`: a chave da abertura é esquecida assim que chega uma resposta de sucesso **válida** (`progress.obtained`
  numérico e `legend` nula ou com `id`), antes da animação e mesmo que o leitor já tenha sido encerrado. Só é esquecida se
  ainda for a chave daquele pedido. Resposta perdida, com erro, ilegível (o `api()` lança) ou inválida mantém a chave para a
  nova tentativa idempotente; uma resposta inválida mostra "Resposta inválida do servidor…". Os ramos de cota (409),
  coleção completa, 401 e apresentação ficaram como estavam.
- `src/App.tsx`: o resumo passa a ser `{dono, resumo, erro}`, sempre vinculado à conta. Na falha, `erro: true` mantém o
  resumo válido anterior **da mesma conta**. Uma resposta obsoleta ou uma desmontagem não mostram erro. `consultandoResumo`
  impede requisições duplicadas, e a nova tentativa incrementa a mesma revisão usada pelo bfcache.
- `src/EntradaDireta.tsx`: aviso "Não foi possível carregar sua coleção." (`role="alert"`) com o botão "Tentar novamente",
  que fica desabilitado e com `aria-busy` enquanto consulta. Os estados visitante, carregando, vazio, erro e sucesso são distintos.
- `src/style.css`: três regras para o aviso e o botão (área de 44 px e foco visível).
- `database/README.md`: nota sobre as respostas antigas como retrato histórico (D-02).
- Testes novos: `tests/ra-chave-pendente-browser.mjs` (H-01; `BAU_TEST_DIAGNOSTICO=1` só documenta um build antigo) e
  `tests/resumo-entrada-erro-browser.mjs` (D-01). Os dois exigem `BAU_TEST_PG_URI` de um banco de **testes**.

### Validação final (build com as correções)

| Verificação | Resultado |
| --- | --- |
| `tsc && vite build` (com o pré-build, que não regravou nenhuma fonte) | ok |
| `npm test` com os dois builds presentes | 73 testes: **72 aprovados**, 0 falhas, 1 pulado (`IMPRESSAO/`). Sem o build da apresentação: 71 aprovados e 2 pulados |
| `ra-chave-pendente-browser` (H-01) | 4/4: saída durante a revelação sem chave pendente; no dia seguinte, chave nova e carta nova; resposta perdida recuperada com a mesma chave, sem duplicar carta; mesmo dia recusado com 409 |
| `resumo-entrada-erro-browser` (D-01) | 3/3: 503 → aviso e nova tentativa por teclado; requisição interrompida mantendo o resumo da mesma conta; 3 toques geram 1 requisição; troca de conta durante uma nova tentativa lenta e com falha sem vazamento; conta vazia mostra "Nenhuma carta ainda" |
| `ra-browser` (câmera normal) | 13/13 |
| `movel-sem-casa-normal-browser` (entrada móvel, ciclos com conta, isolamento entre contas) | 4/4 (Firefox opcional não executado) |
| `build:apresentacao` + `apresentacao-browser` | ok; 22/22, nenhuma chamada a `/api` |
| pytest, SQL, ensaio do catálogo, casa e desempenho | **não repetidos**: backend, SQL, casa e Python não mudaram neste fechamento. Valem os resultados da auditoria (§5) sobre os mesmos arquivos |

### Continua dependendo de você ou de aparelho

- Ver no Firefox, com janela, a carta do Álbum (`transform-style: flat`).
- Galaxy A34 com câmera física, Firefox Android e Safari: `docs/CHECKLIST-CELULAR.md` segue PENDENTE.
- Hospedagem, SMTP, configuração real do backend e atualização do seu banco: etapas próprias, fora deste fechamento.

**Bloqueio para salvar o código e seguir com o teste local: nenhum comprovado.**
