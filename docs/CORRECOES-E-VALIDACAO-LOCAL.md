# Correções e validação local — 30/11/2026

> **Na `new-implements` (16/12/2026):** as etapas 9 a 18 abaixo foram feitas na branch `modo-teste` e trazidas para
> cá na migração descrita em [MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md](MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md) (etapa 19 deste projeto: hashes, o que foi copiado/adaptado, testes no normal
> com API e PostgreSQL descartáveis, correções e pendências). Os resultados de teste das etapas 9–18 são **da
> origem**; os da versão normal desta branch estão no registro da migração. Referências ao workflow e ao build do
> GitHub Pages, à pasta `IMPRESSAO/` e a `dist-pages/` descrevem a `modo-teste`: não existem aqui.

Base: `main` de <https://github.com/TiagoLVS/Bau-das-Lendas>, commit
`89485a08d6864e78266c8829d4c5d4c4073799bf` (conferido com `git fetch`: a `main` remota não
mudou). As melhorias locais de 29/11 foram preservadas; nada foi enviado ao GitHub, publicado
ou implantado automaticamente nesta etapa. Nenhuma branch alternativa foi usada. A casa foi recuperada dos arquivos da
própria `main` que já estavam na cópia local (`public/casa/`).

## Etapa 18 — referências das 60 lendas (15–16/12/2026)

**Estado: concluída localmente, sem commit e sem publicação.** Base: HEAD `a493ffc` (“Adição das novas cartas”),
árvore limpa no início. Branch `modo-teste`; nada em stage.

- **O que entrou:** as referências do documento de pesquisa *Referências para as lendas pendentes* (15/12/2026),
  relacionadas **por ID estável**. Resultado: 54 lendas que não tinham fonte receberam fontes novas; La Ursa e Kappa
  ganharam os URLs (e o título publicado do artigo de Marília Santos); o Flautista ganhou a versão dos Grimm da
  prefeitura de Hameln. Ficaram 60/60 com fonte e 77 referências, cada uma com nota do que sustenta e do nível de
  consulta. Tabela completa por ID e pendências: [FONTES.md](FONTES.md).
- **Conferências próprias:** links testados (os bloqueados estão listados em FONTES.md); 1931 conferido na ficha dos
  tribunais da Nova Zelândia (a NZTA não abriu); 1284 e 130 crianças na página de Hameln; nove caudas e Sesshō-seki
  no texto da Agência de Turismo do Japão, com a nota da Nippon.com sobre as duas caudas antigas; recipiente sem
  fundo no verbete BYU Bakemono. Para Tamamo e Umibōzu foram feitas duas buscas direcionadas; não houve outras.
- **Correções de conteúdo (relato e resumo):** Mount Victoria 1930 → 1931; Saci sem o absoluto “não mata
  ninguém”; Boitatá creditado a Simões Lopes Neto; Pássaro Negro de Chernobyl como lenda posterior; Flautista sem a
  frase do museu sem fonte; Tamamo-no-Mae com as duas caudas antigas (as nove caudas e a arte continuam); Kayako com
  Ju-On identificado e a linha solta “japão” removida. Nenhum ID, número, ordem, raridade, país ou arte mudou
  (conferido pelo script de aplicação).
- **Não alterado, registrado como pendência (15/12):** país das Escadas no Meio da Floresta (decisão editorial) e
  relação Umibōzu–funayūrei. Esta última foi reclassificada no fechamento de 16/12 (abaixo).
- **Carta:** a nota de cada fonte aparece abaixo do título no painel **Fontes** (`public/carta-duas-faces.js`). O
  painel passou a se ancorar no rodapé (`public/carta-duas-faces.css`): em cartas sem ameaça/encontro, “Fontes” fica
  à esquerda, e o painel ancorado no botão abria para fora da carta. Com várias fontes, o painel rola por dentro.
  Tocar no painel aberto não vira a carta (`public/toque-carta.js`).
- **Teste de cartas (`tests/cartas-duas-faces-browser.mjs`):** as posições do Negrinho e da carta de nome mais longo
  passam a vir do catálogo pelo ID (eram 016 e 029 fixos, anteriores à organização por país). Duas conferências
  novas: painel com três fontes dentro da carta no Álbum; painel dentro da menor carta da câmera (568 × 320, deitado),
  e tocar na nota não vira a carta.

### Verificações (15/12/2026, em sequência)

| Verificação | Resultado |
| --- | --- |
| `npm test` | 77/77 |
| `tsc --noEmit` | sem erros |
| Builds normal, apresentação e Pages | os três passaram, com saída numa cópia temporária; o Pages conferiu 184 referências dentro da base. `dist/`, `dist-apresentacao/` e `dist-pages/` servidos não foram tocados |
| `tests/cartas-duas-faces-browser.mjs` (Chromium) | 13/13; as 60 cartas cabem no verso em todos os tamanhos (resumo 14–16 px) |
| `tests/pages-subpasta-browser.mjs` | 11/11; 454 pedidos dentro de `/Bau-das-Lendas/`, nenhum à API |
| pytest (SQLite, sem `.env`) | 71 passaram, 86 pulados (PostgreSQL) |

Não executados: Firefox, celular físico (A34), câmera real, PostgreSQL. O SQL não foi aplicado a nenhum banco. Para
levar as fontes ao banco local, rode `database/02_catalogo.sql`: se o banco ainda estiver antes da etapa de
15/12, a sequência é `05`, `02`, `03`, conforme `database/README.md`.

### Fechamento das pendências pontuais (16/12/2026)

Execução separada da de 15/12, sobre as mesmas alterações locais (nada desfeito; HEAD continua `a493ffc`).

- **Atribuições com fonte nova (3):** Boitatá — carta de Anchieta de 31/05/1560 (tradução no *Digesto Econômico*
  n. 477, p. 39, com o “baêtatá”), que sustenta o “registro de 1560” da origem; Procissão das Almas — página da
  Secretaria de Estado da Cultura de Goiás (seção “Lendas”), que sustenta a atribuição do relato; Meng Jiangnü —
  ficha da lista **nacional** chinesa de patrimônio imaterial (ihchina.cn, item I-8), com a frase precisada (não é
  UNESCO). Os três trechos foram lidos (PDF baixado e extraído; página lida; ficha baixada).
- **Reformuladas (2):** Loira do Banheiro — saíram o incêndio de 1916 e a reportagem da Folha de 2024 (não
  localizados; o plano municipal lido não fala de 1916); Kuldhara — “protegidas pelo patrimônio histórico” virou
  “recebem visitantes” (ato de proteção não localizado; não se afirma que não exista). Nenhum resumo citava esses
  pontos, então os resumos não mudaram.
- **Buscas:** uma por caso (cinco no total), dentro do limite de duas.
- **Umibōzu:** saiu das decisões. O verbete da BYU atribui ao próprio Umibōzu o pedido e o recipiente sem fundo, e o
  relato não cita funayūrei; a comparação ficou como candidata opcional.
- **Documentação:** `docs/FONTES.md` separa **ações pendentes** (eram 2 IDs, Hachishakusama e Kappa, ambos fechados
  depois; ver o próximo item) e **1 decisão editorial** (Escadas) de **limites das fontes** e **candidatas**; o “25 IDs pendentes” de
  15/12 contava observações, não ações. `docs/DIVERGENCIAS-PDFS.md` passou a descrever a `modo-teste`: 60/60
  artes, Saci como carta oficial nº 02, entrada com casa sob demanda no computador e direta no celular, 6 tabelas
  de domínio (incluía `password_resets`, que faltava) e as referências.
- **Kappa e Hachishakusama (segunda passagem de 16/12, com links dados pelo usuário):** o PDF da NDL foi baixado e
  conferido. É Foster, *Asian Folklore Studies* v. 57 (1998), p. 1–24, e a p. 4 traz a versão de Okayama do relato.
  A nota deixou de ser “referência do autor”, e o link continua o permanente (`dl.ndl.go.jp/pid/10209528`). Foi
  acrescentado o artigo de Asari Itsuki (web ムー), que data a primeira postagem do Hachishakusama em 26/08/2008, no
  2channel, e sustenta o “publicada em 2008” da origem. Nenhum relato ou resumo mudou. Ficou **nenhuma ação de fonte
  pendente**; resta a decisão editorial das Escadas, cujo país continua Canadá.
- **Referências:** 81 (77 + 4). IDs, números, ordem, imagens, países, raridades e o campo origem conferidos sem
  mudança pelo script de aplicação.

| Verificação (16/12) | Resultado |
| --- | --- |
| `npm test` | 77/77 (repetido depois da segunda passagem) |
| `tsc --noEmit` | sem erros (repetido depois da segunda passagem) |
| Builds apresentação e Pages (cópia temporária) | passaram, repetidos depois da segunda passagem; Pages conferiu 184 referências dentro da base; os `dist*` servidos não foram tocados |
| Firefox 162 de computador, headless — painel Fontes (roteiro pontual, câmera **sintética**) | **4/4 cenários**: câmera e Álbum em 1366 × 768 (Licaão, 1 fonte) e em 568 × 320 (Boneca da Xuxa, 2 fontes, lista de 532 px rolando dentro de 240 px). Ambas as cartas são sem ameaça/encontro. Em cada um: Enter no summary abre o painel dentro da carta, o último link fica alcançável, clicar e selecionar a nota não vira, o link abre o endereço esperado em outra aba (destino interceptado, 4 links) sem virar, o clique no summary fecha e Escape com Fontes aberto fecha só a carta |

Como foi o Firefox: o atalho da suíte que completa a coleção (59 sorteios por `postMessage`) não respondeu no Firefox
(o `evaluate` do BiDi roda isolado, e a injeção como script da página também não avançou). Por isso o roteiro usa o
fluxo real: revelar → painel na câmera → VER NO ÁLBUM → painel no Álbum. O sorteio não é controlável, e em 12
aberturas em 1366 × 768 não saiu carta com 2+ fontes; a de várias fontes foi conferida em 568 × 320. O roteiro está em
`tests/fontes-firefox-browser.mjs` (não entra no `package.json`). As capturas, o log da execução e a sonda da
captura do Álbum estão em `tests/artifacts/etapa18-fontes-firefox/` (pasta ignorada pelo git, como as outras
evidências). O roteiro rodou antes da segunda passagem; ela só mudou dados de Kappa e Hachishakusama, que não estavam
nas cartas sorteadas. Nada no painel precisou de correção, então o Chromium não foi
reexecutado.

**Observação aberta (não é do painel):** no Álbum em 1366 × 768, a *captura* do Firefox headless pinta a carta em
x = 0, enquanto o layout e o acerto dos cliques a colocam centralizada (x = 468; `elementFromPoint` no centro acerta
o resumo e, no ponto pintado, não acerta a carta). Acontece já na frente, antes de abrir Fontes. O ancestral
`.inspecao` é `position: fixed` com `filter`, e o Firefox headless usou composição por software (SWGL). Não foi
possível provar se o Firefox com GPU mostra o mesmo: conferir à mão, abrindo uma carta no Álbum em tela de
computador. A janela pequena do Firefox de computador **não** equivale ao Firefox Android nem ao A34.

Não reexecutados por não haver mudança nos arquivos exercitados: suíte de cartas no Chromium, Pages no navegador e
pytest (o código do painel não mudou desde as execuções de 15/12).

### Checkpoints dos lotes

1. Brasil (01–14): fontes de 12 IDs; correções Saci e Boitatá; La Ursa completada.
2. Américas (15–26): 12 IDs; Escadas pendente (país).
3. Europa (27–43): 15 IDs; Flautista completado; Chernobyl corrigido.
4. África, Ásia e Oceania (44–60): 15 IDs; Mount Victoria, Tamamo e Kayako corrigidos; Kappa completado.

## Etapa 17 — CPU da casa no computador (10–12/12/2026)

**Estado: concluída localmente, nas condições documentadas abaixo, sem commit e sem publicação.**

- **Base:** HEAD `a5868638a37e` mais alterações locais não commitadas. Branch `modo-teste`; nada staged, enviado ou
  publicado.
- **Builds servidos preservados:** `dist/`, `dist-apresentacao/` e `dist-pages/` não foram substituídos.
- **Registro tarefa por tarefa:** [CPU-CASA-TAREFAS.md](CPU-CASA-TAREFAS.md).
- **Números de desempenho:** [DESEMPENHO.md](DESEMPENHO.md), etapa 17.
- **Rastreabilidade dos builds e do vídeo:** `tests/artifacts/cpu-casa/tarefa7n/` (`MANIFESTO.md`, `VIDEO.md`).

### O que mudou, para quem não acompanhou

Só a casa do **computador**; o celular continua sem casa (etapa 16). Arquivos alterados:
`public/casa/js/{corredor,config,jardim,planta,main}.js` e `public/casa/css/estilo.css`.

- **A câmera termina na pose exata.** Antes, a interpolação continuava escrevendo variações invisíveis (~0,2 px do
  alvo) por muito tempo; agora encaixa no alvo (0,5 px / 0,02°) e para.
- **Uma agenda única.** Os laços separados de casa, planta e efeitos, que pediam quadro ~30 vezes por segundo mesmo
  parados, viraram uma agenda só: um `requestAnimationFrame` **ou** um timer. A casa dorme quando nada visível muda e
  acorda:
  - por entrada (mouse que mudou, roda, tecla, clique, botões, redimensionar);
  - por mudança no DOM da cena;
  - pela retomada;
  - pelo **prazo** da próxima animação visível.
- **Animações visíveis mantêm a cadência:**
  - ciclos curtos (balanço da Chapeuzinho e do lobo, pulsos) a ~30 escritas/s;
  - flutuar, scanner, pêndulos e similares a cada 100 ms;
  - velas, lâmpadas e REC só na virada do degrau.

  A fase e a duração não mudam.
- **As distantes param de receber escritas.** Fora da janela de trechos montados, nenhuma animação é avançada.
- **Jardim e planta sem laços redundantes:**
  - Chapeuzinho e lobo a ~30 Hz só enquanto visíveis;
  - a varanda é escrita só quando muda;
  - a planta é desenhada pelo quadro da casa.
- **Pausa e aba oculta:** com a casa pausada pelo site (Álbum, Câmera, conta) ou a aba oculta, nada fica pendente.
- **Scanner do quadro:** usa `transform`, no lugar de `top`.
- **Chão e teto:** continuam em **pedaços de 800 px**. 1600 px foi medido e descartado, por usar mais memória.

**Resultado de desempenho:** pares controlados, uma passagem cada, Chromium desta máquina.

- **Carta parada, parede esquerda:** −43% do trabalho do thread principal com CPU 4× e −65% a 1×.
- **Parede direita:** −20%.
- **Trocas entre cartas:** −14% do trabalho total, com chegada praticamente igual.
- **Aparição com o mesmo cenário:** −20%, com pintura +25%.

Sem ganho de memória. ms/s **não** é ocupação de um núcleo. Detalhes e custos que subiram em
[DESEMPENHO.md](DESEMPENHO.md#etapa-17-1012122026-cpu-da-casa-no-computador--agenda-única-e-escritas-por-necessidade).

### Validação (resultados válidos desta etapa)

| Suíte / verificação | Resultado | Navegador / configuração | Tarefa / evidência | Ressalva |
| --- | --- | --- | --- | --- |
| `tests/casa-agenda-browser.mjs` (nova, 9 casos) | **9/9** | Chromium | tarefa 4 | — |
| idem | **9/9** | Firefox de computador, sem trace contínuo (`BAU_TEST_TRACE=nao`) | 7A.2 | Com trace ligado, a 7A falhou no 2º caso (Firefox headless lento, 2–3,5 callbacks/s). A causa com trace segue em aberto |
| `tests/casa-ciclos-pausa-browser.mjs` (nova: travessia, rachaduras, pausa pelo site) | **3/3** em cada navegador | Chromium e Firefox | 7B.6 | 7B–7B.5 corrigiram só o teste |
| `tests/casa-quadros-browser.mjs` | **8/8** | Chromium, apresentação | 7C | — |
| idem, ramo Firefox | **aprovado** (36 vistas) | Firefox | 7C.1 | O ramo Firefox cobre só alvos e foco |
| `tests/casa-progressiva-browser.mjs` | **5/5** | Chromium, Pages | 7D | — |
| `tests/pages-subpasta-browser.mjs` e `tests/apresentacao-browser.mjs` | **11/11** e **22/22** | Chromium | 7E | 2 abortos de rede no Pages, sem causa atribuída |
| `tests/cartas-duas-faces-browser.mjs` | **15/15** | 13 Chromium + 2 Firefox | 7F | Câmera sintética |
| `tests/enquadramento-carta-browser.mjs` | **14/14** | Chromium | 7F.1 (mock corrigido) | Câmera sintética |
| `tests/movel-sem-casa-browser.mjs` | **6/6** | 4 Chromium + 2 Firefox (emulação) | 7G | Não valida A34 nem celular físico. Aborto de `bau.glb` em aberto |
| `tests/interface-browser.mjs` e `tests/navegacao-browser.mjs` | **6 telas** e **16/16** | Chromium, API e PostgreSQL descartáveis | 7H | — |
| `tests/cards-official-browser.mjs` e `tests/assets-browser.mjs` | **aprovadas** | Chromium, API descartável | 7I | `BAU_PYTHON` absoluto (execução 1 falhou pelo caminho relativo) |
| `tests/visual-browser.mjs` | **aprovada** (desktop e celular emulado) | Chromium, API descartável | 7J | Teste ajustado à etapa 16; celular aprovado na repetição |
| `tests/integration-browser.mjs` | **aprovada** (desktop e celular emulado) | Chromium, API descartável | 7J | Câmera sintética |
| `tests/world-integration-browser.mjs` | **3/3** | Chromium, site normal, API descartável | 7K | — |
| `npm run test:diagnostico` | **verificador saída 0**; a suíte falhou de propósito (saída 1) na etapa planejada | Chromium, trace padrão | 7K | Confere a coleta de evidências; **não é nova passagem da apresentação** |
| `npm test` com `BAU_EXIGIR_PAGES=1` | **77/77**, 0 ignorados | Node 24.18.0 | 7L | Usou os builds da 7L |
| `npm run build`, `build:apresentacao`, `build:pages` (`tsc` + pré-builds) | **ok** (Pages: 184 referências) | cópia isolada do estado atual | 7L | `versao.json` com `commit: "desconhecido"` (sem `.git`); ver manifesto |
| `pytest`, PostgreSQL descartável | **144 aprovados, 13 ignorados** | Python 3.14.4, PostgreSQL 18.7 | 7M | Os 13 ignorados são variantes SQLite de concorrência e `FOR UPDATE`. Os 8 testes de instalação SQL (catálogo com as 2 artes) rodaram |
| `pytest`, SQLite | **71 aprovados, 86 ignorados** | idem | 7M | Os 86 ignorados exigem PostgreSQL |
| Vídeo `fechamento-casa.webm` | **gravado** (59,6 s) | Chromium, mouse, Pages da 7L | 7N | Demonstração, não medição |

**Fora do impacto desta etapa, sem nova execução (não é aprovação):** `inclinacao`, `escape-paineis`,
`apresentacao-normal`, `ra-browser`, `seguranca`, `contas`, `test:proxy`, `test:qr-apresentacao` e as suítes da cena
antiga. A justificativa está na 7J.

**Limitações mantidas:**

- câmera sintética;
- Firefox parcial e só de computador;
- sem medição no A34 ou em câmera física;
- abortos de `bau.glb` e do Pages sem causa atribuída;
- causa da falha da 7A com trace em aberto;
- pares de desempenho com uma passagem e janelas curtas;
- os números de `tests/artifacts/etapa17/` são só contexto.

### Antes do commit (feito por você)

1. **Inclua os não rastreados:**
   - `public/casa/img/cartas/{el-hombre-caiman,ilha-das-bonecas}{,-320}.*`. Sem eles, o pré-build do workflow
     interrompe com "Imagem ausente";
   - `tests/casa-agenda-browser.mjs` e `tests/casa-ciclos-pausa-browser.mjs`;
   - `docs/CPU-CASA-TAREFAS.md`.
2. **Revise por grupo:**
   - casa: `public/casa/js/*`, `estilo.css`;
   - artes e catálogo: imagens, `card-art.js`, `legend-images.js`, `lendas/manifest.json`, `lendas-ra.json`,
     `src/data/lendas.ts`, `database/02_catalogo.sql`, `docs/IMAGENS.md`;
   - testes: os quatro modificados e os dois novos;
   - documentação: este arquivo, `DESEMPENHO.md` e `CPU-CASA-TAREFAS.md`.

   Fica de fora: `tests/artifacts/`, ignorado.
3. **No push:** o workflow `pages-apresentacao.yml` refaz os três builds no checkout do commit, roda `npm test` e
   publica só o `dist-pages/`. O `versao.json` recebe o `GITHUB_SHA` real.

### Roteiro manual curto, depois do push e da publicação

1. Abra `https://tiagolvs.github.io/Bau-das-Lendas/` no computador. No botão **Versão** da tela inicial, confira o
   commit: os 12 primeiros caracteres do enviado, sem "+ alterações locais".
2. **Jardim:** a Chapeuzinho e o lobo atravessam. **SEGUIR AS PEGADAS** leva à 1ª carta, e a câmera para sem tremor.
3. **Navegação:** próxima e anterior pelas duas paredes. Deixe parado alguns segundos: velas e lâmpadas continuam
   piscando.
4. **Álbum:** clique no quadro em foco, o Álbum abre o registro; Fechar volta ao mesmo ponto.
5. **Firefox de computador:** o mesmo percurso. Anote se fica lento; a lentidão do headless não está resolvida.
6. **Celular (A34):** entrada direta, sem casa, com Abrir câmera e Ver álbum. Se possível, leia o QR impresso com a
   câmera física.

## Etapa 16 — celular sem casa, casa só no computador e mais leve (08/12/2026)

Trabalho **local, não publicado** na `modo-teste` (HEAD = `origin/modo-teste` =
`d71e83e1b82e09916f5d17a3d2b390c5006c38d5`, após `git fetch`; diretório de trabalho limpo no início).
Restrições respeitadas:
- nada staged nem commitado;
- sem push, deploy ou mudança nas configurações do GitHub;
- `main` e `new-implements` intocadas;
- `backend/.env`, banco pessoal e `.venv` não lidos nem alterados (o Python do `.venv` só foi executado,
  com `PYTHONDONTWRITEBYTECODE=1`, na API descartável);
- sem Docker e sem dependências novas.

Dois comandos meus mexeram no índice (`git mv` e `git rm --cached`) e foram desfeitos na hora com
`git reset -- <arquivos>`: o índice terminou vazio.

**Decisão de produto:** o celular deixa de ter a casa. As etapas 14–15 (casa no celular com câmera fixa,
setas e perfil leve) ficam como histórico abaixo.

### Estado real da publicação (conferido em 08/12)

O site **não** serve o `d71e83e`. A execução 47743041534 publicou `d71e83e` às 03:36 UTC de 07/12, mas
execuções **antigas** foram reexecutadas em seguida e publicaram por cima:
- `519cc10`, na tentativa 4 da execução 47663992964, às 03:37;
- `b9b92fe`, nos deployments do ambiente `github-pages` de 03:38, 03:45 e 03:46.

Evidências:
- `versao.json` dá 404 no site;
- o `casa/js/config.js` servido é idêntico ao de `519cc10`, e não ao de `d71e83e`;
- `gh api …/deployments` lista `b9b92fe` como os quatro deployments mais recentes.

Qualquer teste no A34 feito desde então usou essa versão antiga.

**Correção:** o job de publicação de `.github/workflows/pages-apresentacao.yml` ganhou o passo "Recusar
publicação de commit que não é mais o topo da modo-teste":
- `git ls-remote` do repositório público lê o topo da `modo-teste`;
- se for diferente de `github.sha`, o job falha sem publicar;
- o comentário do workflow e `docs/GITHUB-PAGES.md` passaram a orientar a reexecutar só a execução **mais
  recente**.

É uma mudança no arquivo do workflow, para você revisar e commitar; nada foi alterado nas configurações
do GitHub. **Ela só vale depois de publicada:** reexecuções de execuções antigas, que não têm o passo,
ainda podem publicar por cima até lá.

### O que o celular mostra

**Política única** (`src/experiencia.ts`):
- `(hover: none) and (pointer: coarse)` → experiência **direta**; o resto → **casa**;
- calculada uma vez, ao carregar o módulo, de forma síncrona (não há estado "desconhecido");
- não usa User-Agent, largura nem `maxTouchPoints` isolado;
- girar a tela, a barra do navegador ou ligar um mouse depois não trocam a experiência;
- marca `<html data-experiencia>`;
- sem escolha manual: não houve necessidade, e as antigas opções "câmera fixa/livre" da casa foram
  removidas.

No Chromium, o contexto só com `hasTouch` já declara ponteiro grosso. Por isso um notebook com tela de
toque e mouse foi conferido só pelas consultas (teste Node) e no Firefox, por preferência.

**Entrada direta** (`src/App.tsx` + `src/EntradaDireta.tsx` + `src/style.css`):
- mesma composição estática da entrada aprovada: imagem do corredor e do portal, pentagrama, sangue
  antigo e as duas lanternas;
- título, uma frase curta e **Abrir câmera** e **Ver álbum** em destaque, com 48 px de altura;
- o progresso;
- a **última carta recebida**: miniatura da arte (ou o sigilo ✦ para lenda sem arte), número e nome. Ela
  abre a posição no Álbum;
- antes da primeira carta, um estado vazio com o próximo passo.

De onde vêm os dados, sem duplicar o estado:
- **Apresentação:** a coleção temporária da aba. `ultima()` devolve a última pela **ordem de chegada**
  (não a de maior número). O resumo é derivado do mesmo aviso que atualiza o contador do cabeçalho, então
  sorteio e Reiniciar mudam os dois juntos.
- **Versão normal:** `GET /album` da conta, com a última pela `collected_at` do servidor. Sem conta, um
  convite para entrar.

Outros pontos:
- As chamas das lanternas ficam **paradas** no celular. Medido: animadas, elas faziam a entrada recompor a
  página inteira a 60 quadros/s em repouso.
- Um link discreto **Versão** abre o diagnóstico: commit do `versao.json`, se havia alterações locais,
  experiência, consultas de ponteiro/hover e tela.
- Rolagem simples quando falta altura (paisagem baixa ou fonte grande), sem altura fixa, `overflow: hidden`
  ou bloqueio de zoom.
- O cabeçalho continua **Início · Álbum · Câmera**. Na apresentação ficam o aviso inicial, o progresso
  temporário e Reiniciar.

**A casa não existe no celular:**
- `casaMontada = !SEM_CASA && …` e `entrarNaCasa` retorna logo, então o iframe não monta nem por um
  instante;
- nenhum preload/prefetch;
- os avisos de carregamento e recuperação da casa e a antiga Ajuda "?" da casa não aparecem.

### Recursos exclusivos da casa no celular: zero (comprovado)

`tests/movel-sem-casa-browser.mjs` registra cada pedido de rede, cada iframe criado (`MutationObserver`
desde o primeiro script) e as trilhas de câmera. Classificação: tudo em `<base>casa/` é exclusivo do
cenário, **exceto `<base>casa/img/cartas/`** (ilustrações das cartas, compartilhadas com o Álbum e a
recompensa).

O percurso, em 390 × 844 com toque:
1. entrada e aviso;
2. **30 s em repouso**;
3. Álbum → fechar → Início;
4. três ciclos de Câmera (QR impresso, câmera simulada) → abrir baú → virar → VER NO ÁLBUM → fechar →
   Início, conferindo o contador e a última carta. O destaque abre exatamente a carta mais recente;
5. Reiniciar, com um `MutationObserver` conferindo que contador e destaque nunca divergiram;
6. giro, segundo plano e recarga.

Resultado: 105 pedidos, **0 recursos exclusivos da casa, 0 iframe da casa, 0 pedidos à API**. Depois de
fechar a câmera, nenhuma trilha de vídeo continuou viva. Na rodada gravada, nenhuma das três cartas
sorteadas tinha arte, por isso houve 0 pedidos de ilustração em `casa/img/cartas/`. O teste aceita esses
pedidos quando aparecem.

### Computador: o que mudou na casa

**Retirado da casa** (código das etapas 14–15, inalcançável agora):
- o modo toque (câmera fixa por parada, corte, véu, vigia, laço ocioso, pré-montagem da entrada, jardim
  fixo);
- o perfil leve;
- a Ajuda "?" e a escolha de modo (`?modo=`, `modo-casa` no `App.tsx`);
- as 8 texturas `*-leve.webp`.

O CSS da casa voltou a ser **idêntico ao de antes da etapa 14**, mais o bloco da etapa 16.

**Mantido e aplicado ao computador** (decisão por medição):
- **Quadros da parede:** só a miniatura de 320 px; a arte maior (768 px) só no quadro em foco. Antes, em
  telas densas, o `srcset` pedia a de 768 px para todos.
- **Animações em degraus** (velas, lâmpadas): só atualizadas na virada do degrau (≤ 150 ms de atraso).
  No jardim, o estilo foi de 71 para 38 ms/s.
- **Personagens do jardim:** só escrevem `transform`/`opacity` quando mudam.
- **Escala do palco:** só é reescrita quando muda.
- **Chão do corredor com metade da resolução** (`chao-meia.webp`, 720 × 1024, gerado do desenho por
  `scripts/gerar-texturas-reduzidas.mjs`), exibido no mesmo tamanho.
- **Chão e teto em pedaços** (cada pedaço montado é uma camada 3D, 1 px atrás das marcas).

**Texturas: inventário e decisão** (DPR 1; comparação visual em 1920 × 1080: `capturas/textura-*.png`):

| Textura | Uso | Original | Decisão |
| --- | --- | --- | --- |
| `chao.webp` | chão (repetido em y, exibido a 1440 × 2048) | 1440 × 2048, 564 kB, 11,8 MB decodificados | **`chao-meia.webp` 720 × 1024, 52 kB, 2,9 MB**: em escorço fica igual ao original |
| `estampa-*.webp` (6) | paredes (repetidas em x, exibidas a 480 × 900) | 480 × 900, 86–131 kB, 1,7 MB cada | **originais**: a 75% já perdem o grão do papel, vistas de perto |
| `lambri.webp` | lambri (repetido em x) | 960 × 290, 51 kB, 1,1 MB | **original**: a 50%, sem `background-size` no computador, o lambri encolhia e mostrava a estampa (defeito visto na comparação) |
| jardim (fachada, chão, árvores, mata, lua) | portão | perto do tamanho exibido; ~42 MB decodificados | sem mudança |

Os originais foram preservados; as variantes são geradas do desenho procedural, sem recomprimir WebP.

**Descartados com medida** (sonda na parada 6, 5 s, 1366 × 768 e 1920 × 1080):
- `#grao` desligado: 8% menos tiles, 3% menos composição;
- filtro do `#palco` desligado: 5% menos composição;
- holograma ou filtros das cartas desligados: sem diferença mensurável.

Todos são parte da identidade e ficaram.

**Chão e teto em pedaços, custo medido (3 amostras):**
- imagens na GPU: **−30%** (444 → 305 MB; em 1920 × 1080, 508 → 370 MB);
- tiles: **+7%**;
- composição: **+25–35%** (~1 ms por quadro a 30 quadros/s).

Adotado pela memória, que um notebook com GPU integrada divide com o sistema; o custo fica registrado.

### Medições (mesmo roteiro, mesma máquina, mesma sessão; Chromium com GPU, CPU 4×; não é o A34)

Ferramentas: `tests/entrada-movel-medida.mjs` (celular) e `tests/casa-medida.mjs` (casa no computador).
Base = `git archive d71e83e`.

Celular, 390 × 844 com toque (`etapa16/{antes,depois}-movel.json`):

| | antes (`d71e83e`) | depois |
| --- | --- | --- |
| aviso na tela / ação principal disponível | 176 / 267 ms ("Entrar na casa") | 183 / 294 ms ("Abrir câmera") |
| bytes da entrada (11 pedidos) | 458 kB | 477 kB |
| **entrada em repouso**: tarefas / quadros por s | 2,2 ms/s / **60** | **0,2 ms/s / 0** |
| entrada em repouso: camadas / imagens decodificadas / JS | 3,1 / 4,3 / 4,8 MB | 3,0 / 4,2 / 5,0 MB |
| fluxo típico daquela versão | casa → SEGUIR AS PEGADAS → 5 cartas → Álbum → Câmera → Início | Ver álbum → Câmera → Início |
| bytes do fluxo / do cenário / pedidos do cenário | **2561 kB / 1688 kB / 78** | **244 kB / 0 / 0** |
| entrada depois do fluxo: tarefas / quadros por s | 15,9 ms/s / 60 | 0,1 ms/s / 0 |
| entrada depois do fluxo: imagens decodificadas / JS | 38,4 / 16,4 MB | 5,4 / 8,1 MB |

A entrada já era leve antes, porque o celular só carregava a casa depois de "Entrar na casa": o tempo e
os bytes dela praticamente não mudam. O ganho está em não montar nem baixar o cenário no fluxo, e na
entrada parada de verdade.

Casa no computador, 1366 × 768 com mouse (`etapa16/{base,depois}-computador.json`):

| | antes (`d71e83e`) | depois |
| --- | --- | --- |
| entrada até "pronta" | 479 ms | 387 ms |
| jardim parado: tarefas / estilo | 318 / 71 ms/s | **246 / 38 ms/s** |
| carta parada: tarefas | 759 ms/s | 781 ms/s (igual, dentro do ruído) |
| carta parada: tiles / imagens decodificadas / imagens na GPU | 147 / 154 / 227 MB | 141 / 148 / **190 MB** |
| depois de 15 trocas: tiles / imagens na GPU | 303 / 525 MB | 343 / **416 MB** |
| depois de 30 trocas: tiles / decodificadas / GPU | 269 / 131 / 482 MB | 312 / 109 / **377 MB** |
| porta + aparição: tarefas / decodificadas / GPU | 821 ms/s / 110 / 518 MB | 799 ms/s / 78 / **372 MB** |
| fundo do corredor e volta: tiles / decodificadas / GPU | 478 / 246 / 741 MB | 427 / 267 / **544 MB** |
| clique → carta assentada (mediana / p95) | 2497 / 2585 ms | 2500 / 2660 ms (caminhada animada, igual) |
| movimento do mouse → 1ª mudança (mediana / p95) | 35 / 66 ms | 34 / 64 ms |
| ciclos (Início → casa → cartas → Álbum → Câmera → jardim): nós / intervalos / ouvintes / camadas | 705 / 2 / 160 / 67, estáveis | 689 / 2 / 154 / 67, estáveis |

Leitura:
- **Ganhos no computador:** memória de GPU 16–27% menor no corredor, imagens decodificadas até 29% menor e
  jardim 23% menos processamento.
- **Sem ganho:** o processamento no corredor não caiu. Ele vem do laço de ~30 Hz que mantém as animações
  ambientes visíveis (lâmpadas, pêndulos, olhos), preservado por identidade, e a análise registrada aponta
  para o `Layerize` como maior parcela.
- **Piorou:** os tiles subiram depois das trocas, por causa do chão e do teto em pedaços.
- **Fim dos ciclos:** a memória medida no fim de cada ciclo, de volta ao jardim, não mudou (o jardim não
  foi alterado).
- Bytes de rede, imagens decodificadas, heap JS e memória de camadas/GPU estão separados. Nenhum é número
  do A34.

### Testes

| Suíte | Resultado |
| --- | --- |
| `tsc`; builds normal (temporário), apresentação e Pages (`versao.json` presente) | ok |
| `npm test` (inclui o novo `tests/experiencia.test.mjs`: classificação, trava da casa no App, última carta pela chegada, casa sem sobras do modo toque, texturas, versão) | 77/77 |
| `movel-sem-casa-browser.mjs` (nova), Chromium + Firefox 162 | 6/6 |
| `casa-quadros` (com Firefox; celular → janela estreita com mouse) | 9/9 |
| `casa-progressiva` | 5/5 (depois de corrigir o teste; ver abaixo) |
| `pages-subpasta` / `apresentacao` / `enquadramento-carta` | 11/11 / 22/22 / 14/14 |
| `cartas-duas-faces` (com Firefox; inclui a recompensa em paisagem baixa) | 15/15 |
| site normal, API e banco descartáveis: `interface`, `navegacao` (16), `world-integration`, `cards-official`, `seguranca` (5), `inclinacao` (9), `ra-browser` (13) | aprovadas |

`movel-sem-casa-browser.mjs` cobre:
- o percurso completo acima;
- os tamanhos 320×568, 360×640, 390×844, 412×915, 568×320 e 844×390: sem rolagem lateral, ações de 48 px
  abaixo do cabeçalho e alcançáveis, sem sobreposição;
- teclado: foco inicial em Abrir câmera, Enter/Escape e o diagnóstico fechando com Escape;
- movimento reduzido;
- computador com mouse (largo e estreito): nada do cenário antes do pedido, e a casa carrega com "Entrar
  na casa";
- Firefox: ponteiro grosso → direta, sem pedidos da casa; mouse → casa.

**Mudanças intencionais de requisito nas suítes antigas** (a cobertura da casa no computador foi mantida):
- **`casa-quadros` e `casa-progressiva`:** o celular com toque virou janela estreita **com mouse**. A
  `casa-progressiva` voltou ao texto anterior à etapa 14, mais esse contexto.
- **`navegacao`:**
  - no laço de tamanhos, o celular confere a entrada direta e a ausência da casa;
  - o bloco da conta, que usa a casa, foi para a janela estreita com mouse;
  - um bloco novo no celular, com conta real, confere o convite sem conta, 0/60, e depois do sorteio 1/60
    e a última carta pela data do servidor.
- **`interface`:** no celular, entrada direta.
- **`cards-official`:** no celular, a entrada direta com o total da conta e a última carta, abrindo no
  Álbum; o computador segue com a casa.

**Falhas intermediárias registradas:**
1. A `casa-progressiva` usava `touchscreen.tap`, que exige `hasTouch`; com `hasTouch`, o contexto é
   celular. Trocado por clique; o gesto de arrastar continua por `TouchEvent` sintético. Erro do teste.
2. A `cards-official` tinha um segundo uso de "Entrar na casa" no percurso de celular, que eu não tinha
   visto. Adaptado. Erro de adaptação do teste.
3. Ao reescrever a `cards-official`, um corte de texto pegou uma ocorrência anterior e duplicou parte do
   arquivo (erro de sintaxe). Restaurada do HEAD e refeita.
4. Na ferramenta de medição, a espera com `pgrep -f` achava a própria linha de comando. Interrompida e
   refeita.

Nenhuma suíte foi repetida até passar sem registro.

**Não testado:**
- Galaxy A34 físico;
- Firefox Android;
- emulação de celular no Firefox (só as preferências de ponteiro no Firefox de computador);
- zoom real do navegador (a fonte ampliada foi coberta pela rolagem da entrada, não medida);
- memória de GPU de outra máquina.

A câmera de QR não foi reescrita nem medida à parte nesta etapa.

Evidências (ignoradas pelo Git), em `tests/artifacts/etapa16/`:
- medições em JSON;
- capturas de antes e depois da entrada no celular e da casa no computador;
- capturas de todos os tamanhos e do Firefox;
- comparação de texturas;
- `video/percurso-celular-390x844.webm`;
- logs das suítes.

### Arquivos

- **Novos:**
  - `src/experiencia.ts`, `src/EntradaDireta.tsx`;
  - `public/casa/img/texturas/chao-meia.webp`;
  - `scripts/gerar-texturas-reduzidas.mjs` (substitui `gerar-texturas-leves.mjs`);
  - `tests/movel-sem-casa-browser.mjs`, `tests/experiencia.test.mjs`, `tests/casa-medida.mjs` (substitui
    `casa-mobile-medida.mjs`), `tests/entrada-movel-medida.mjs`.
- **Alterados:**
  - workflow: `.github/workflows/pages-apresentacao.yml`;
  - site: `src/App.tsx`, `src/style.css`, `src/apresentacao/colecao-temporaria.{js,d.ts}`;
  - casa: `public/casa/{index.html, css/estilo.css}`, `public/casa/js/{config,corredor,main,jardim,planta,easter-eggs,texturas,cartas}.js`;
  - testes: `casa-quadros`, `casa-progressiva`, `navegacao`, `interface`, `cards-official`;
  - documentação: `README.md`, `public/casa/LEIA-ME.md` e, em `docs/`, `GITHUB-PAGES.md`,
    `MODO-APRESENTACAO.md`, `DESEMPENHO.md`, `CHECKLIST-CELULAR.md` e este arquivo.
- **Removidos:**
  - as 8 texturas `public/casa/img/texturas/*-leve.webp`;
  - `scripts/gerar-texturas-leves.mjs`;
  - `tests/casa-mobile-browser.mjs`, `tests/casa-mobile-medida.mjs`, `tests/casa-mobile.test.mjs`.

**Blocos para levar depois à `new-implements`** (sem transferir agora):
- `src/experiencia.ts`;
- `src/EntradaDireta.tsx` e o CSS "Etapa 16" de `src/style.css`;
- a trava `SEM_CASA` e o resumo da coleção em `src/App.tsx`, adaptando o `GET /album` dela;
- `ultima()` da coleção temporária (se ela tiver apresentação);
- o plugin `versaoDoBuild` do `vite.config.ts`;
- a trava de commit antigo no workflow;
- a casa (só se ela tiver a casa): `arteDoQuadro` e as miniaturas em `cartas.js`, as animações em degraus
  em `config.js`, `chao-meia.webp` com o gerador, e o CSS do chão/teto em pedaços.

## Etapa 15 — vídeo do A34: versão publicada, câmera realmente fixa e casa mais leve (07/12/2026)

Trabalho **local** na `modo-teste`, por cima das etapas 13 e 14:
- `pwd`: `…/modo-teste/Bau-das-Lendas`;
- HEAD local e `origin/modo-teste` (depois de `git fetch`) = `519cc100a44a303d7ff140632980d98fc6d0e474`;
- as etapas 13 e 14 estão **no índice (staged) sem commit**; as mudanças desta etapa estão no diretório de trabalho, fora do índice.

Não houve commit, push, publicação, troca de branch nem workflow. `backend/.env`, banco pessoal e
`backend/.venv` não foram lidos nem alterados (o Python do `.venv` só foi executado, com
`PYTHONDONTWRITEBYTECODE=1`, para a API descartável). Sem Docker.

### 1. Por que a visão do vídeo se movia (causa comprovada: versão publicada antiga)

O vídeo `WhatsApp Video 2026-12-06 at 22.54.22.mp4` (A34, REGISTRO 04/60 / Tamamo-no-Mae) mostra:
- a perspectiva mudando com a carta selecionada;
- depois, a Kisaragi Station;
- por fim, uma recarga.

Evidências:

| Conferência | Resultado |
| --- | --- |
| `git rev-parse HEAD` / `origin/modo-teste` (após `fetch`) | ambos `519cc10` ("Arrumando o projeto no celular") |
| Última execução do workflow `Pages · apresentação` (`gh run list`) | 47663992964, `519cc10`, sucesso, concluída em 2026-12-07 01:33 UTC = **22:33 de 06/12 em Brasília**, 21 min antes do vídeo |
| `casa/js/main.js` publicado × `git show 519cc10:public/casa/js/main.js` | **idênticos** (mesmo MD5); contém `addEventListener('deviceorientation'` e `touchend` (caminhada por arraste) |
| `config.js`, `main.js`, `corredor.js`, `estilo.css` publicados | nenhuma ocorrência de `modoToque`/`casa-toque` |
| `casa/img/texturas/chao-leve.webp` publicado | 404 |

Conclusão: o A34 rodou a versão **anterior à etapa 14**. Nela, a orientação do aparelho movia o olhar
(possibilidade 1 das três). A Kisaragi Station também combina com essa versão: ela só é alcançável andando
além da 60ª carta, o que o modo toque da etapa 14 impede.
- A detecção do modo toque (possibilidade 2) não pôde ser conferida no A34, porque o código dela não
  estava publicado.
- No código local, auditado abaixo, nenhum controlador disputa a câmera (possibilidade 3).
- O travamento relatado também corresponde à versão antiga. A versão nova continua **sem confirmação física**.

**Para não depender de suposição na próxima vez:**
- **Versão no artefato.** Todo build grava `versao.json`, pelo plugin `versaoDoBuild` em `vite.config.ts`.
  Ele traz:
  - o commit (no GitHub Actions, `GITHUB_SHA`);
  - se havia alterações locais;
  - a data e o modo do build.
- **Ajuda na casa.** O botão "?" no rodapé abre a Ajuda. No item "Diagnóstico", recolhido, ela mostra:
  - a versão;
  - o modo ativo e a origem dele (automático ou escolhido);
  - as consultas `hover: none`, `pointer: coarse`, `any-pointer: fine` e `any-hover: hover`, e `maxTouchPoints`;
  - o tamanho da tela e o DPR;
  - se o sensor de orientação é ouvido.
- **Privacidade.** O `versao.json` só é pedido quando a Ajuda abre. Nada é gravado no navegador nem enviado
  para fora.

### 2. Auditoria de quem escreve a câmera (código local)

No modo toque, ninguém além da pose da parada escreve a câmera:
- **Sensores e entradas:** nenhum ouvinte de `deviceorientation`, `pointermove`, `wheel` ou
  `touchstart`/`touchend` é registrado. `devicemotion` não é usado em nenhum lugar da casa.
- **Funções de movimento:** `olhar()`, `girar()` (o giro do Saci) e `andar()` retornam sem efeito. Não há
  balanço de caminhada, e `seguir()`/`entrar()` viram corte, sem passeio automático.
- **Escrita da pose:** a pose é escrita em um só lugar (`aplicarTransformCena`) e só quando muda. O laço
  para em repouso, e retomada, vigia e timers não alteram a pose.
- **Componente pai:** só posiciona o iframe; não transforma a cena.

Achados e correções desta etapa:
- **Barra do navegador:** uma mudança só de altura (a barra de endereço aparecendo e sumindo) recalculava a
  escala e o enquadramento, dando um "zoom" involuntário. Agora, no toque:
  - a escala e a pose usam uma altura de referência por largura e orientação;
  - só largura, orientação ou mudança de altura acima de 25% reenquadram (`ajustar`, `corredor.js`).
- **Jardim:** a câmera estava fixa, mas olhava reto a partir do início do caminho, com a casa deslocada.
  Agora (`poseJardim`) ela mira a fachada: centrada em pé (o texto da entrada fica embaixo) e a 66% da
  largura quando deitada (o texto fica à esquerda). Recalcula só ao girar ou redimensionar.
- **Escolha explícita do modo:** a Ajuda tem "Câmera da casa: Fixa · modo leve / Livre". A escolha:
  - vale só na aba: fica guardada na memória do site (`useRef` em `App.tsx`) e chega à casa como `?modo=`;
  - recria a casa uma vez, na mesma carta (a casa envia a profundidade equivalente no outro modo, porque a
    câmera do toque para a 470 px e a do computador a 650);
  - some ao recarregar;
  - não depende de configuração escondida do navegador e não recarrega em ciclo.

  A detecção automática continua sendo `(hover: none) and (pointer: coarse)`, decidida uma vez em
  `config.js`, antes dos controles e da cena.

### 3. Jardim e cartas no celular

- **Jardim:**
  - **Câmera:** fixa, olhando a casa desde o primeiro quadro. Sensores, movimento, ponteiro, roda, arraste
    e toque no cenário não mudam a visão (testado com arraste real).
  - **Laço:** o laço da casa **para** no jardim também.
  - **Personagens:** a Chapeuzinho e o lobo andam por um timer leve (~15 atualizações/s), que só escreve
    o que mudou e para quando o jardim sai de cena ou a aba fica em segundo plano.
  - **Animações:** o OVNI, o feixe e a vaca seguem com as animações nativas do navegador. As velas e as
    luzes ficam paradas.
  - **Entrada:** SEGUIR AS PEGADAS corta para a 1ª carta.
- **Cartas:** enquadramento fixo por parada, nas duas paredes; carta inteira e tocável; setas como único
  meio de mudar de parada; limites de 1 a 60. Sensores, eggs, portas e aparições não mexem na pose. Testado:
  - pose idêntica para a mesma parada com sensores disparados durante a troca;
  - depois de 30 trocas;
  - depois do Álbum e do segundo plano;
  - com a altura mudando como a barra do navegador.

  Início volta ao jardim com a mesma visão.
- **Descartado com medida:** os personagens como animação do navegador (WAAPI) zeravam o processamento,
  mas dobravam a memória de camadas do jardim (167 MB contra 82,5 MB), porque o navegador rasteriza a
  camada animada na maior escala do trajeto. Voltaram ao timer leve.

### 4. Recursos: inventário e reduções

Inventário do perfil móvel (dimensões naturais, bytes, memória decodificada a 4 bytes/px):

| Recurso | Uso | Antes (etapa 14, "-leve") | Depois (etapa 15) |
| --- | --- | --- | --- |
| `chao-leve.webp` | chão do corredor (repetido em y, exibido a 1440 × 2048) | 1440 × 2048, 660 kB, 11,8 MB | **720 × 1024, 90 kB, 2,9 MB** |
| `estampa-*-leve.webp` (6 alas) | paredes (repetidas em x, exibidas a 480 × 900) | 480 × 900, 94–141 kB, 1,7 MB cada | **240 × 450, 16–32 kB, 0,4 MB cada** |
| `lambri-leve.webp` | lambri (repetido em x, exibido a 960 × 290) | 960 × 290, 52 kB, 1,1 MB | **480 × 145, 6,5 kB, 0,3 MB** |
| total das 8 texturas leves | — | 1,39 MB, 22,6 MB decodificados | **227 kB, 5,7 MB decodificados** |
| jardim (fachada 9 peças, chão 3 faixas, árvores, mata 8, lua) | portão | 1800 px de fachada para ~1460 px de tela no A34 (já perto do exibido); ~42 MB decodificados | sem mudança (reduzir borraria) |
| quadros das paredes | miniatura de 320 px; a arte de 768 px só no quadro em foco (etapa 14) | — | sem mudança |

Como as texturas foram geradas:
- **Origem:** as texturas leves da etapa 14 eram **recomprimidas** dos WebP, nas mesmas dimensões, e por
  isso não reduziam memória. Agora `scripts/gerar-texturas-leves.mjs` parte do **desenho procedural**
  original (`Bau.texturas.procedural`, o mesmo de `scripts/gerar-jardim-estatico.mjs`).
- **Escala e claridade:** metade da resolução por lado, com a claridade do filtro do `#palco` embutida.
- **Exibição:** cada textura aparece no mesmo tamanho da original (`background-size` no CSS), então o
  desenho e a repetição não mudam.
- **Comparação visual:** em DPR 2,6, 100%, 75% e 50% ficam iguais na escala da tela. Num recorte em tamanho
  real, a parede a 50% perde o grão fino, mas mantém o desenho; a carta é HTML e não muda.
- **Computador:** as originais do computador não foram tocadas.

**Chão e teto em pedaços (a maior redução).** Medido com memory-infra (ver `sondas-memoria.txt`), na
parada 6:
- o chão e o teto inteiros (1440 × 21380 px, vistos de raspão) eram rasterizados numa só escala: ~137 MB de
  172 MB de tiles;
- no perfil leve, cada pedaço montado vira a própria camada 3D, 1 px atrás das marcas do chão, que
  continuam por cima: **42,5 MB**;
- conferido visualmente no Chromium e no Firefox 162.

As paredes renderiam só ~6 MB a mais e têm peças sobrepostas, então ficaram como estão.

### 5. Medição (três builds, mesmo roteiro, mesmas condições)

Ferramenta: `tests/casa-mobile-medida.mjs`, ampliada nesta etapa com:
- memória de rasterização e de imagens por alocador (memory-infra);
- timers e ouvintes ativos;
- janelas paradas após 15 e após 30 trocas;
- 5 ciclos de entrada → cartas → Álbum → Câmera → jardim.

Condições: Chromium headless 156 com GPU desta máquina, 390 × 844, DPR 2, toque emulado e CPU 4×, nos
builds do Pages sob `/Bau-das-Lendas/`:
- **publicado** = `git archive 519cc10`, idêntico ao servido;
- **etapa 14** = o índice;
- **etapa 15** = o diretório de trabalho.

Aparições, portas e eggs sorteados ficaram desligados nas janelas paradas; uma porta e uma aparição foram
medidas à parte, forçadas. **Não equivale ao A34 nem ao Firefox Android.** O computador estava mais
carregado do que na etapa 14 (a entrada do publicado subiu de ~380 para ~1200 ms), então compare as colunas
entre si, não com a tabela da etapa 14. Arquivos: `tests/artifacts/etapa15-casa-mobile/{pub,e14,e15}-retrato.json`.

| CPU 4×, retrato 390 × 844 | publicado (519cc10) | etapa 14 | **etapa 15** |
| --- | --- | --- | --- |
| entrada até "pronta" | 1188 ms | 830 ms | 1216 ms (ruído entre rodadas; sem mudança na carga) |
| SEGUIR AS PEGADAS → 1ª carta assentada | 8015 ms | 197 ms | 368 ms |
| **jardim parado**: tarefas / quadros desenhados por s | 822 ms/s / 8 | 617 ms/s / 11 | **306 ms/s / 15** |
| jardim parado: quadros pedidos pela casa (rAF/s) | 149 | 76 | **0** |
| jardim parado: memória de camadas | 62 MB | 65 MB | 88 MB (+24 MB, causa não identificada; ver § 4) |
| **carta parada**: tarefas | 1021 ms/s | 7 ms/s | **5 ms/s** |
| carta parada: memória de camadas / imagens na GPU | 80 / 201 MB | 39 / 80 MB | **31 / 45 MB** |
| carta parada: camadas (área nominal) | 217 (128 Mpx) | 143 (80 Mpx) | 186 (**30 Mpx**) |
| depois de 15 trocas: tarefas / camadas MB | 965 ms/s / 72 MB | 7 ms/s / 36 MB | **6 ms/s / 28 MB** |
| depois de 30 trocas: tarefas / camadas MB | 1051 ms/s / 167 MB | 55 ms/s / 96 MB | 45 ms/s / 98 MB (coleta de lixo; ver abaixo) |
| porta + aparição forçadas: tarefas / quadros por s | 1049 ms/s / 24 | 458 ms/s / 58 | **399 ms/s / 58** |
| toque → carta assentada, mediana / p95 (15 toques) | 3112 / 3612 ms | 144 / 414 ms | 144 / 347 ms |
| idem, toques 16 a 30 | 2785 / 2975 ms | 95 / 157 ms | 113 / 162 ms |
| tarefas longas nas 15 trocas (maior) | 607 (342 ms) | 7 (240 ms) | 7 (213 ms) |
| fundo do corredor e volta: camadas / imagens na GPU | 225 / 458 MB | 75 / 199 MB | **68 / 80 MB** |

Leitura:
- **Ganhos desta etapa sobre a 14:**
  - **jardim:** o processamento caiu pela metade e a casa deixou de pedir quadros. É redução de trabalho:
    câmera, trechos, planta e animações ambientes param, e só dois personagens se movem;
  - **cartas:** menos memória de camadas e de imagens, pelas texturas menores e pelo chão/teto em pedaços;
  - **fundo e volta:** imagens na GPU de 199 para 80 MB.
- **Quase iguais à etapa 14:** a carta parada já era praticamente ociosa, e as trocas assentam igual.
- **Custo ocioso depois de 15/30 trocas** (pedido do item 4):
  - timers (3–4 intervalos fixos), ouvintes (constantes) e animações (caem) não crescem;
  - o tempo extra é `MajorGC`, coleta de lixo das trocas;
  - não há sinal de vazamento.
- **Ciclos (5 ×):**
  - nós (1772–1848), intervalos (4), ouvintes (155) e camadas (64) ficam estáveis em todos os ciclos, nos
    três builds;
  - a memória de imagens decodificadas oscila de 135 a 271 MB (publicado 114–179, etapa 14 149–316) sem
    crescer em linha reta. É o cache de decodificação do Chromium, compartilhado com o Álbum e a Câmera e
    liberado sob pressão, não um vazamento da casa;
  - a memória de camadas no fim de cada ciclo (175 MB) foi medida 2,5 s depois de entrar e inclui o pico
    transitório da entrada, que cai para ~83 MB em regime (ver `sondas-memoria.txt`).

### 6. Testes

| Suíte | Resultado |
| --- | --- |
| `tsc`; builds normal, apresentação e Pages (184 arquivos, 184 referências na base, com `versao.json`) | ok |
| `npm test` (inclui `casa-mobile.test.mjs`: regra centralizada, escolha só pelo site, sem armazenamento, texturas com metade das dimensões e geradas do desenho, `versao.json`, Ajuda) | 77/77 |
| `casa-mobile-browser.mjs`, Chromium + Firefox 162 | **17/17** (novas: jardim estável, pose de referência, Ajuda e modo) |
| `casa-quadros` (com Firefox) / repetida após o ajuste do rodapé | 9/9 / 8/8 |
| `casa-progressiva` | 5/5 |
| `pages-subpasta` | 11/11 |
| `apresentacao` | 22/22 |
| `cartas-duas-faces` (com Firefox; recompensa em paisagem baixa) | 15/15 |
| `enquadramento-carta` | 14/14 |
| site normal, API/banco descartáveis: `interface`, `navegacao`, `world-integration`, `cards-official`, `seguranca`, `inclinacao`, `ra-browser` | aprovadas (`ra-browser` 13/13; fluxo `.y4m` ignorado como antes) |

`casa-mobile-browser.mjs` passou a verificar também:
- **Jardim:** pose idêntica e a fachada no mesmo lugar da tela sob orientação, `devicemotion`, ponteiro,
  roda, arraste real (toques do DevTools) e toque no cenário; personagens se movendo; laço parado.
- **Durante a troca:** sensores e ponteiro disparados no meio da troca não mudam a pose final.
- **Pose de referência:** a mesma pose depois de 30 trocas, do Álbum e do segundo plano, e com a altura
  790/800/844 (escala igual). Início volta à mesma visão do jardim.
- **Ajuda e modo:**
  - diagnóstico com a versão (12 dígitos), modo e consultas;
  - Livre ↔ Fixa na mesma carta; Escape e foco;
  - recarregar volta ao automático, sem `localStorage`/`sessionStorage`;
  - num computador com mouse, "Fixa" liga a câmera fixa (mouse e roda não mexem).
- **Tamanhos:** os 6 tamanhos agora conferem também o botão "?".

Falhas intermediárias registradas:
1. **Produto:**
   - **Troca de modo uma carta adiante:** a troca de modo pela Ajuda abria uma carta adiante, porque a
     posição era guardada como profundidade e as câmeras param a distâncias diferentes. Corrigido: a casa
     envia a profundidade equivalente.
   - **"?" sobre a carta em 568 × 320:** o "?" empurrou o SOM para cima da carta. Corrigido: em paisagem
     baixa o "?" vai para o canto superior direito.
   - **"?" sobre as setas no computador a 1024 × 768:** o "?" fazia o rodapé quebrar linha e cobrir as
     setas (pego pela `interface`). Corrigido: no computador ele tem a altura do SOM e o grupo não quebra
     linha. A `interface` passou na repetição.
2. **Teste:** depois de trocar o modo, o teste procurou a casa enquanto o iframe era trocado. Corrigido
   esperando o iframe novo (`modo=` no endereço).
3. **Ferramenta de medição:** contava como ouvinte da página o `click` que ela mesma registrava a cada toque.
   Corrigido.

**Não testado:**
- A34 físico;
- Firefox Android;
- emulação móvel no Firefox (só as preferências de ponteiro no Firefox de computador);
- zoom real do navegador;
- memória de GPU do A34 (os números de memória são do Chromium desta máquina).

### Arquivos

- **Câmera e modo:**
  - `public/casa/js/corredor.js`: `poseJardim`, `ajusteDaTela`, altura de referência em `ajustar`, laço
    parado também no jardim, `zDaCartaNoModo`;
  - `public/casa/js/config.js`: `Bau.consultas`, `Bau.modoOrigem`, `?modo=`, animações nativas do OVNI no
    leve;
  - `public/casa/js/jardim.js`: `atoresLeves`, `moverAtores`, `encerrar`;
  - `public/casa/js/main.js`: Ajuda.
- **Página da casa e site:**
  - `public/casa/index.html`: o "?" e o diálogo da Ajuda;
  - `public/casa/css/estilo.css`: Ajuda, lambri leve, chão e teto em pedaços;
  - `src/App.tsx`: modo da casa só na memória da aba;
  - `vite.config.ts`: `versaoDoBuild`.
- **Texturas:** `scripts/gerar-texturas-leves.mjs` (reescrito: gera do desenho) e as 8
  `public/casa/img/texturas/*-leve.webp` **regeneradas** (já estavam no índice com o conteúdo antigo: é
  preciso adicioná-las de novo ao commit).
- **Testes:** `tests/casa-mobile.test.mjs`, `tests/casa-mobile-browser.mjs`, `tests/casa-mobile-medida.mjs`.

Blocos para portar depois à `new-implements`: os mesmos da etapa 14, mais `versaoDoBuild`, a Ajuda
(`index.html` + `main.js` + CSS), `poseJardim`/`ajusteDaTela`, `atoresLeves`, o CSS do chão/teto em
pedaços, o gerador de texturas e o tratamento de `modo-casa` no `App.tsx`.

## Etapa 14 — casa no celular: câmera fixa por parada, setas e perfil leve (06/12/2026)

Trabalho local na `modo-teste` (HEAD `519cc100a44a303d7ff140632980d98fc6d0e474`, igual a
`origin/modo-teste` no último `fetch` local), por cima das etapas 13/13.1, que continuam sem commit. Sem
commit, push, publicação, deploy ou workflow. `main` e `new-implements` intocadas; `backend/.env`, banco
pessoal e `backend/.venv` não lidos nem alterados (o Python do `.venv` só foi executado, com
`PYTHONDONTWRITEBYTECODE=1`, para a API descartável). Sem Docker.

### Relato físico que motivou a etapa

No **Galaxy A34, Android, Firefox**, em **aba privativa**, a casa **abriu**, mas **travava muito**, e olhar/caminhar
livremente ficou ruim pelo celular. Isso atualiza o relato anterior de tela vazia. **Não** se conclui que o
cache era a causa única. **Não** se declara o A34 resolvido. As versões exatas do Android e do Firefox não
foram informadas. A confirmação física continua **pendente** (roteiro em `docs/MODO-APRESENTACAO.md`).

### O que mudou

**Detecção do modo toque** (`public/casa/js/config.js`). A regra é única:
`matchMedia('(hover: none) and (pointer: coarse)')`, ou seja, o ponteiro principal é o dedo e não há
passar o mouse por cima.
- A decisão não usa User-Agent nem largura. Um computador com mouse em janela estreita continua no modo
  de computador (testado). Um notebook com tela de toque e mouse também, porque o ponteiro principal dele
  é fino.
- O modo é decidido uma vez, quando a casa é montada. Girar o aparelho não muda o modo nem registra
  ouvintes de novo.
- Liga as classes `html.casa-toque` e `html.casa-leve`, e `Bau.leve`. O perfil leve é automático e não
  depende de memória do aparelho nem de outra informação opcional.

**Câmera virtual fixa** (`corredor.js`, `main.js`). No modo toque:
- Não são registrados ouvintes de `deviceorientation` (nem pedido de permissão), `pointermove` (olhar e
  lanterna), `wheel` nem `touchstart`/`touchend` (arrastar para caminhar).
- `olhar()`, `girar()` (giro de 360° do Saci) e `andar()` não fazem nada. O balanço de caminhada é zero.
- Cada parada tem uma pose fixa que mira o centro da carta em foco, na parede esquerda ou direita:
  - a câmera fica a 470 px da carta (no computador, 650);
  - o ângulo base é ≈ 49,5°;
  - um ajuste fixo de enquadramento é recalculado só ao girar/redimensionar a tela. Em pé, a carta fica
    centrada acima da ficha. Deitado, a carta fica a 64% da largura e a ficha fica à esquerda.
- A pose não é recalculada por sensor nem por dedo. Parada, a casa não reescreve o transform da câmera.

**Setas** (`#btn-ant`/`#btn-prox`, os mesmos botões, agora com os nomes acessíveis **Carta anterior** e
**Próxima carta**):
- No toque: 52 × 52 px (48 em tela baixa), fundo escuro, borda clara e foco visível. A seta esquerda
  (anterior) fica à esquerda, VER NO ÁLBUM no meio e a seta direita (próxima) à direita.
- Cada acionamento muda uma carta. A troca é um corte curto: um véu escuro de 200 ms some sobre o novo
  enquadramento. Com movimento reduzido, o corte é seco.
- Toques rápidos não deixam fila: 8 toques dão exatamente 8 passos, e o índice e a ficha já mostram a
  parada nova.
- Anterior fica desativada na 1ª carta e próxima na 60ª, sem dar a volta na lista.
- Dica nova: **USE AS SETAS PARA EXPLORAR AS CARTAS** (no jardim: TOQUE EM SEGUIR AS PEGADAS PARA ENTRAR).
- No computador, as setas, o mouse, a roda, o teclado e o fim do corredor continuam como antes.

**Entrada, retorno e orientação:**
- O jardim, a Chapeuzinho e o lobo continuam na entrada. SEGUIR AS PEGADAS corta direto para a 1ª parada,
  em vez da caminhada automática de ~8 s.
- Enquanto o jardim está parado na tela, os trechos da 1ª parada são montados um por vez, em tempo ocioso,
  ainda ocultos. Assim a entrada não cria tudo de uma vez.
- Casa → Álbum/Câmera → Casa volta à mesma parada, porque `?z=` sempre cai numa parada no toque.
- Em segundo plano o laço para. Sensores atrasados não fazem nada e, ao voltar, a pose é a mesma.
- Girar a tela só reenquadra. A volta ao início continua pelo **Início** do cabeçalho do site.
- O fim do corredor (Kisaragi) não é alcançável no toque, porque próxima para na 60ª.

**Perfil leve (só no celular):**

| Antes | Depois (perfil leve) | Por quê |
| --- | --- | --- |
| `#grao`: SVG `feTurbulence` de tela inteira com `mix-blend-mode: screen` | removido da página (`config.js`) | ruído procedural e mistura de tela inteira |
| `filter: brightness(1.3) contrast(1.05)` em `#palco` (cena 3D inteira) | sem filtro; a claridade foi para as texturas `*-leve.webp` (`scripts/gerar-texturas-leves.mjs`) | obrigava uma superfície extra da cena inteira |
| `#lanterna` (gradiente que seguia o mouse) e `#vinheta` (sombra interna de 220 px) | uma camada estática com gradiente | uma mistura de tela inteira a menos |
| `filter: brightness(.85)` em cada quadro; reflexo holográfico com `mix-blend-mode` | sem filtro (só o quadro em foco: brilho 1,25) e sem reflexo | cada filtro numa peça 3D vira uma superfície |
| foco do quadro em 1,3 s | 0,35 s | transição curta |
| `backdrop-filter` da planta, `drop-shadow` duplo nos olhos, brilhos das lanternas, desfoques de vulto, sombra do shoji, rosto na parede (com mistura) | sem filtro, sem desfoque e sem mistura | — |
| apagão e "hora morta" com filtro na cena inteira | apagão pela vinheta; hora morta sem o filtro animado | — |
| animações ambientes (lâmpadas, pêndulos, olhos, flutuar/scanner do quadro, lacre) avançadas a ~30 Hz | **congeladas dentro da casa** (adotadas e pausadas no 1º quadro) | sem desenho contínuo |
| no jardim, as animações em degraus (velas) eram escritas a cada quadro | só a cada 150 ms | a virada do degrau atrasa no máximo isso |
| montagem: 900 atrás / 2800 à frente, desmontar 1700/3600, cache 4, névoa 1800/2300/2800, recorte 1100/5600 | 450 / 1700, desmontar 1000/2400, cache 2, névoa 1000/1350/1700, recorte 600/1900 | parada atual, anterior e próxima, com a névoa opaca na borda da montagem |
| quadros da parede com `srcset` (arte de 768 px em telas densas) | só a miniatura de 320 px; a arte maior só para o quadro em foco | volta à miniatura ao sair do foco |
| laço de ~30 Hz sempre rodando; planta com laço próprio (mesmo oculta) | **laço parado** na parada; uma vigia de 750 ms cuida das portas, da pausa de animações novas e da planta | qualquer seta, giro ou retomada acorda o laço |

**Personagens preservados:**
- O jardim continua com o laço de ~30 Hz, porque a Chapeuzinho e o lobo andam pelo caminho a cada quadro.
- As portas abrem, ao acaso ou pelo toque.
- As aparições acontecem. As partes finitas (crescer, escorrer, sumir) seguem com o navegador e as partes
  em laço ficam paradas.
- A travessia da Chapeuzinho e do lobo no corredor passa mais perto (700 px), para cruzar a vista fixa.

**Câmera real/QR, carta de duas faces, recompensa em paisagem baixa, coleção temporária, QR, catálogo,
IDs, raridades, sorteio e regras não foram tocados.**

### Medição antes × depois

Ferramenta: `tests/casa-mobile-medida.mjs`. O mesmo roteiro foi aplicado aos dois builds do Pages, sob
`/Bau-das-Lendas/`:
- build **antes**: o código local antes desta etapa;
- build **depois**: o código final.

Condições:
- Chromium headless com GPU desta máquina (ANGLE/EGL);
- emulação de celular (toque, DPR 2);
- CPU desacelerada 4× via DevTools, aplicada depois da navegação inicial (antes dela a troca de processo
  a descartava);
- sorteios de aparições, portas e easter eggs desligados durante a medida, igual nos dois builds. O custo
  de uma aparição e de uma porta é medido à parte, forçado.

**Isto não equivale ao A34 nem ao Firefox Android.** É comparação relativa. Arquivos:
`tests/artifacts/etapa14-casa-mobile/{antes,depois}-{retrato,paisagem}.json`.

| Medida (CPU 4×) | Retrato 390×844 antes | depois | Paisagem 844×390 antes | depois |
| --- | --- | --- | --- | --- |
| Entrada (clique → casa pronta) | 382 ms | 388 ms | 390 ms | 383 ms |
| SEGUIR AS PEGADAS → 1ª parada assentada | 7948 ms (caminhada) | 83 ms (corte) | 7969 ms | 103 ms |
| maior tarefa longa nessa entrada | 107 ms | 77 ms | 116 ms | 77 ms |
| **Carta parada**: tempo de tarefas do processo da página | **847 ms/s** | **3,6 ms/s** | **850 ms/s** | **3,2 ms/s** |
| carta parada: quadros desenhados / pinturas por s | 30 / 67 | 0 / 0 | 30 / 64 | 0 / 0 |
| carta parada: quadros pedidos pela casa (rAF) por s | 136 | 0 | 137 | 0 |
| carta parada: camadas compostas (área em Mpx) | 221 (128) | 147 (80) | 218 (128) | 144 (80) |
| carta parada: nós / animações / imagens | 1889 / 44 / 55 | 1552 / 24 / 42 | 1851 / 42 / 55 | 1533 / 22 / 42 |
| parada depois de 15 trocas: tarefas / quadros por s | 723 ms/s / 30 | 34 ms/s / 0 | 750 ms/s / 30 | 28 ms/s / 0 |
| com 1 aparição + 1 porta forçadas: tarefas / quadros por s | 904 ms/s / 48 | 274 ms/s / 58 | 932 ms/s / 46 | 303 ms/s / 58 |
| jardim parado: tarefas / quadros por s | 255 ms/s / 17 | 228 ms/s / 16 | 296 ms/s / 31 | 243 ms/s / 30 |
| **Toque em "próxima" (15 toques)**: 1ª mudança, mediana / p95 | 99 / 139 ms | 62 / 137 ms | 92 / 142 ms | 64 / 153 ms |
| toque → pose assentada, mediana / p95 | **2798 / 2843 ms** | **62 / 137 ms** | 2778 / 2860 ms | 64 / 153 ms |
| tarefas longas nas 15 trocas (maior) | 27 (107 ms) | 3 (94 ms) | 22 (123 ms) | 3 (89 ms) |
| fundo do corredor e volta: trechos montados / em cache / nós / camadas | 6 / 4 / 2397 / 287 | 4 / 2 / 1686 / 156 | 6 / 4 / 2359 / 284 | 4 / 2 / 1667 / 153 |
| Álbum e volta: mesma parada | 15 → 15 | 15 → 15 | 15 → 15 | 15 → 15 |

Leitura dos números:
- O ganho principal está **durante o uso**, não na carga inicial (a entrada ficou igual, ~0,38 s).
  - Parada numa carta, a casa deixou de ocupar ~85% do processo da página emulado e de desenhar 30
    quadros por segundo; agora fica praticamente ociosa.
  - Cada troca assenta em ~60 ms, contra ~2,8 s antes.
- O que resta de custo contínuo:
  - O **jardim**: o laço continua para os personagens (−11% a −18%).
  - As **aparições e portas**: efeitos finitos do navegador, ~⅓ do custo anterior.
- A maior camada continua sendo o chão/teto do corredor inteiro (1442 × 21380 px em espaço de camada; só a
  parte visível é rasterizada). Ela não foi dividida, porque não houve ganho demonstrado. Fica como próximo
  alvo, se o A34 ainda travar.
- Memória: `performance.memory` do Chromium headless ficou quantizada em 10 MB nos dois builds e não
  serve de comparação. A GPU desta máquina não equivale à Mali do A34.

### Testes

Builds em pastas temporárias e `dist-apresentacao` reconstruído (nenhum servidor o usava). Banco/API
descartáveis: Postgres 18 em 55433 e API em 8001, a partir do diretório temporário. Todas as portas e
processos criados foram encerrados.

| Suíte | Resultado |
| --- | --- |
| `tsc`; builds normal, apresentação e Pages (Pages: 183 arquivos, 184 referências na base) | ok |
| `npm test` (inclui o novo `tests/casa-mobile.test.mjs`) | 76/76 |
| `tests/casa-mobile-browser.mjs` (nova), Chromium + Firefox 162 | 15/15 |
| `casa-quadros` (celular adaptado), com Firefox | 9/9 |
| `casa-progressiva` (gesto adaptado) | 5/5 |
| `pages-subpasta` | 11/11 |
| `apresentacao` | 22/22 |
| `cartas-duas-faces` (inclui paisagem baixa: fechar e recuperar o cabeçalho), com Firefox | 15/15 |
| `enquadramento-carta` | 14/14 |
| `interface`, `navegacao`, `world-integration`, `seguranca` | aprovadas |
| `cards-official` (celular adaptado) | aprovada |
| `ra-browser` (câmera do site normal) | 13/13 (o fluxo `.y4m` exige `BAU_FAKE_CAMERA_Y4M` e foi ignorado, como antes) |
| `inclinacao` | 9/9, depois de ajustar uma expectativa antiga |

`casa-mobile-browser.mjs` cobre:
- setas em ordem, limites e toques rápidos;
- pose idêntica sob orientação, ponteiro, roda e **arraste real (toques do DevTools)**;
- laço parado (0 quadros em 1,5 s) e retomada;
- quadros 1, 2, 25, 38 e 60 inteiros e tocáveis;
- Álbum e Câmera com volta à parada;
- portas e aparições sem mexer na câmera;
- miniatura × arte maior;
- 25 trocas com montagem ≤ 5 e cache ≤ 2;
- giro 390×844 ↔ 844×390 ↔ 568×320 ↔ 360×640 sem ouvintes duplicados;
- segundo plano;
- os 6 tamanhos de celular sem controles sobre o quadro e sem rolagem lateral;
- 3 entradas/saídas;
- computador 1366×768 e janela estreita **com mouse** (modo computador, rolagem, mouse e teclado);
- Firefox 162: com mouse fica no modo computador. Com as preferências de ponteiro grosso sem hover
  (`ui.primaryPointerCapabilities = 1`), entra no modo toque.
- nenhum pedido à API.

Expectativas móveis ajustadas porque o requisito mudou de propósito (a cobertura do computador foi mantida):
- `casa-progressiva`: no toque, arrastar **não** anda. No jardim, os nós são contados sem o corredor
  oculto pré-montado, que tem seu próprio limite (≤ 4 trechos).
- `casa-quadros`: no celular não existe mais a vista "de longe" olhando de lado. Cada carta é conferida em
  foco na própria parada, e o toque nela abre o Álbum.
- `cards-official`: no celular, entra por SEGUIR AS PEGADAS e confere que a roda não anda.
- `inclinacao`: esperava o título "O relato" da carta de três faces. A carta é de duas faces desde a etapa
  13 (expectativa que ficou para trás lá). Agora espera o verso.

Registro de falhas durante a etapa:
- 1ª rodada da suíte nova:
  - a exposição do Saci ainda usava `srcset`, corrigido;
  - em 568×320 o botão SOM encostava no canto do quadro, então o alvo deitado passou de 68% para 64%.
- A intermitência de foco da `casa-quadros` no Firefox (13.1) não se repetiu nesta rodada.
- Uma rodada de `cards-official`/`seguranca` foi recusada pela proteção do teste: eu tinha posto
  `DATABASE_URL` igual ao banco de testes. A rodada seguinte faltou o papel `bau_app` no banco descartável.
  Nenhuma das duas executou testes. Corrigido o ambiente, ambas passaram.

**Não testado:**
- A34 físico;
- Firefox Android;
- emulação móvel no Firefox (só preferências de ponteiro no Firefox de computador);
- zoom real do navegador;
- memória de GPU.

Evidências (ignoradas pelo Git): `tests/artifacts/etapa14-casa-mobile/`, com as medidas JSON, as
capturas antes/depois, jardim, tamanhos, giro, aparição e Firefox, e os logs das suítes.

### Arquivos e blocos para portar depois à `new-implements` (não transferidos agora)

- `public/casa/js/config.js`: a regra `Bau.modoToque`/`Bau.leve`, a remoção do `#grao` e
  `Bau.animacoes` (congelar e degraus).
- `public/casa/js/corredor.js`:
  - as constantes por modo;
  - `YAW_TOQUE`/`calcularPoseToque`;
  - `cortarPara` e o véu;
  - `acordar`/vigia/laço ocioso;
  - `prepararEntrada`;
  - `arteDoQuadro`;
  - `posicionar` e `?z=` em paradas.
- `public/casa/js/main.js`: os ouvintes condicionados a `!TOQUE`, `passo()` no toque, a dica e próxima
  desativada no fim.
- `public/casa/js/planta.js` (`tique`), `cartas.js` (miniatura no leve), `texturas.js` (sufixo `-leve`),
  `easter-eggs.js` (toque conta como movimento; travessia mais perto).
- `public/casa/css/estilo.css`: o bloco "ETAPA 14".
- `public/casa/index.html`: os rótulos das setas.
- `public/casa/img/texturas/*-leve.webp` e `scripts/gerar-texturas-leves.mjs`.
- Testes: `tests/casa-mobile-browser.mjs`, `tests/casa-mobile.test.mjs`, `tests/casa-mobile-medida.mjs` e
  os ajustes em `casa-progressiva`, `casa-quadros`, `cards-official` e `inclinacao`.

## Etapa 13.1 — câmera em paisagem baixa, resumos provisórios e estado da publicação (06/12/2026)

Complemento local da etapa 13 na `modo-teste` (HEAD `519cc100a44a303d7ff140632980d98fc6d0e474`, igual a
`origin/modo-teste` no último `fetch` local; etapa 13 ainda sem commit). Sem commit, push, publicação
ou alteração de `main` / `new-implements`. **O fundo do verso ficou como estava** (`ARTE_VERSO = null`,
papel em CSS); nenhuma imagem nova. A falha da casa no **A34 / Firefox Android continua pendente** de
confirmação física.

**1. Por que a câmera tinha menos espaço que o Álbum (568 × 320, build real, medido):**

| | Álbum | Câmera (etapa 13) | Câmera (13.1) |
| --- | --- | --- | --- |
| Onde fica | portal no `<body>`, cobre a página inteira (z 1001) | iframe **abaixo do cabeçalho** (`top: 52px`, altura 268) | iframe cobre o cabeçalho enquanto a carta está aberta (`top: 0`, altura 320) |
| Margens verticais | 8 + 8 px | 6 + 6 px | 6 + 6 px |
| Cabeçalho/controles na coluna da carta | nenhum (ficam ao lado) | nenhum (ficam ao lado) | nenhum |
| Altura para a carta | 304 px | **256 px** | **308 px** |
| Carta 2:3 | 203 × 304 | **171 × 256** | **205 × 308** |
| Versos que não cabem (60 cartas, 14 px) | 0 | **50** | **0** |

O limite era só a altura do iframe: os 52 px do cabeçalho do site. A composição dentro da recompensa
já punha raridade, legenda e botões numa coluna lateral; margens e títulos não ocupavam a coluna da
carta. Medidas em `tests/artifacts/etapa13-1-paisagem/` (`medida-60-antes.txt`, `medida-60-depois.txt`,
`caixas-*.txt`, `568x320-camera-antes.png` / `-depois.png`). O "antes" é um build temporário igual
ao atual, só sem a sobreposição.

**Mudança:** em paisagem baixa (`orientation: landscape` e altura ≤ 560 px, mesma condição do layout em
duas colunas de `public/ra.css`), com a carta revelada aberta, o iframe da câmera cobre também o
cabeçalho, como a inspeção do Álbum:
- a câmera avisa a página (`recompensa { aberta }`, `apresentacao/estatico/ra-apresentacao.js`);
- `src/apresentacao/CameraApresentacao.tsx` aplica `.camera-moldura.sobreposta` (`src/style.css`) e
  `src/App.tsx` deixa o cabeçalho `inert` só durante a sobreposição;
- saída própria nessa condição: **FECHAR CÂMERA ×** no painel (`ra-apresentacao.html`, `public/ra.css`);
- NOVO BAÚ, VER NO ÁLBUM, FECHAR CÂMERA ou girar para retrato devolvem o cabeçalho na hora.

Também melhora 740 × 360 (carta 197 × 296 → 232 × 348) e 844 × 390 (217 × 326 → 252 × 378). Proporção
2:3, as duas faces no mesmo retângulo, arte inteira, fonte do relato ≥ 14 px (sem `scale`/`zoom`),
nenhum resumo encurtado. O site normal (`/ra.html`, sem cabeçalho) não muda. A rolagem própria do verso
continua só como rede de segurança para zoom/fonte ampliada.

**2. Resumos provisórios:**

| ID | Nome | Antes | Material no catálogo | Resultado |
| --- | --- | --- | --- | --- |
| `kappa` | Kappa (058) | aviso "Relato em preparação" | `historia` = "Texto em preparação…"; origem "Japão · Yōkai aquático"; sem fontes; sem arte | mantido o aviso honesto (sem história de onde derivar) |
| `kasa-obake` | Kasa-obake (059) | idem | `historia` provisória; origem "Japão · Yōkai de objetos"; sem fontes; sem arte | idem |
| `la-ursa` | La Ursa (060) | idem | `historia` provisória; origem "Brasil · Tradição carnavalesca"; sem fontes; sem arte | idem |

`database/02_catalogo.sql` traz o mesmo texto provisório. Logo, há **57 resumos definitivos e 3
provisórios**. Para completar, é preciso pesquisar relatos e fontes para essas três lendas e
atualizar o catálogo, a API e o SQL numa etapa própria; só depois escrever os resumos.
(`docs/IMAGENS.md` lista caminhos de arte para elas, mas os arquivos não existem.)

**3. Guia do Pages:** `docs/GITHUB-PAGES.md`, seção "Estado da publicação e pendências". Etapa 12
publicada (commit `519cc10…`, workflow `Pages · apresentação`, execução 47663992964 informada por você);
etapas 13 e 13.1 só locais; A34 pendente.

**Validação 13.1** (em sequência; saídas e portas temporárias; `dist/` e as suas 5175/5176 intocados):

| Execução | Resultado |
| --- | --- |
| `npx tsc`; `vite build` normal (pasta temporária); `npm run build:apresentacao`; `npm run build:pages` | ok; Pages: 175 arquivos, 184 referências dentro da base |
| `BAU_EXIGIR_PAGES=1 npm test` | **71/71** |
| `node tests/cartas-duas-faces-browser.mjs` (+ Firefox 162) | 1ª rodada: **falhou por erro do próprio teste** (conferia o cabeçalho depois de fechar o contexto), corrigido; 2ª: **15/15**. Em 568 × 320: câmera 205 × 308, **0/60** transbordam (antes 171 × 256, 50/60); 740 × 360 232 × 348; 844 × 390 252 × 378; 320 × 568, 360 × 640, 390 × 844, 1366 × 768 e 1920 × 1080 sem mudança e sem transbordar. No Firefox, os 16 palcos reais cabem |
| `npm run test:apresentacao` | **22/22** |
| `npm run test:pages` | **11/11** |
| `node tests/enquadramento-carta-browser.mjs` | **14/14** |
| `node tests/casa-quadros-browser.mjs` com `BAU_TEST_FIREFOX` | 1ª rodada: Chromium ok, **Firefox falhou** ("carta 4 em foco: foco false"); repetida no build do `519cc10` (sem etapa 13) e no atual: **9/9 nas duas**. A casa não foi alterada; registrado como intermitente do Firefox, não reproduzido |
| Site normal (navegação, câmera, cartas oficiais, assets, integração, visual) | **não reexecutado na 13.1**: as mudanças só valem para a câmera em iframe da apresentação (a regra nova de `ra.css` não tem elemento no `ra.html`); passaram na etapa 13 |

**Não testado:** aparelho físico (A34 / Firefox Android); Firefox com emulação de celular/toque; zoom
real do navegador acima de 100%.

**Arquivos (13.1):** `src/apresentacao/CameraApresentacao.tsx`, `src/App.tsx`, `src/style.css`,
`apresentacao/estatico/ra-apresentacao.js`, `apresentacao/estatico/ra-apresentacao.html`,
`public/ra.css`, `tests/cartas-duas-faces-browser.mjs` (568 × 320 volta a exigir 0/60 e ganha a etapa
"paisagem-baixa-sobreposicao"), `docs/GITHUB-PAGES.md`, `docs/MODO-APRESENTACAO.md` e este arquivo.
**Para portar à `new-implements`:** o protocolo `recompensa` e a classe `sobreposta` só valem para a
câmera em iframe da apresentação.

## Etapa 13 — carta de duas faces no Álbum e na câmera (06/12/2026)

Na branch `modo-teste`, sobre o commit `519cc10` (etapa 12 já registrada por você). Sem commit, push,
merge, PR, publicação ou alteração de `main` / `new-implements`. Escopo: só a carta aberta no Álbum e a
carta revelada na câmera; capa/folhas do livro, casa e abertura do site não mudaram. **Esta etapa é
visual e não é correção comprovada do problema do Galaxy A34 / Firefox Android**, que continua
pendente de confirmação física.

**Contrato da carta (Álbum e câmera, mesmo módulo `public/carta-duas-faces.js` + `.css`):**
- duas faces no mesmo retângulo 2:3: **frente** = arte oficial inteira (`object-fit: contain`, a moldura
  impressa é da arte; sem painel extra); **verso** = nome, origem, relato resumido e rodapé com
  ameaça/encontro e "Fontes" (lista por cima do relato, sem aumentar a carta);
- frente → verso → frente, rotação no eixo vertical (0,6 s; sem animação com movimento reduzido);
  indicador só "Frente"/"Verso"; a terceira face decorativa saiu;
- sem arte, ou se a imagem falhar: frente 2:3 com registro, nome e "Ilustração pendente" /
  "Ilustração indisponível" (também com verso); nunca a arte de outra lenda;
- raridade como texto discreto **fora** da carta; Fechar (Álbum) e NOVO BAÚ / VER NO ÁLBUM (câmera)
  fora da superfície que gira;
- a carta não tem ouvintes próprios: quem vira é `public/toque-carta.js` (etapa 10/10.4), que ignora
  seleção de texto, links, `<summary>`, arrastar e o toque que abriu — a correção da etapa 10.4
  (nenhuma miniatura interna que vira sozinha) continua valendo;
- acessibilidade: face escondida com `inert` + `aria-hidden`; foco preso no diálogo do Álbum
  (renderizado em portal no `<body>`); Escape fecha e devolve o foco a quem abriu; legenda
  "Toque/Clique na carta para virar" é botão (Enter/Espaço) com foco visível.

**Resumos (`public/resumos-cartas.js`):** um texto por ID estável (as 60), derivado só do campo
`historia` da própria carta em `public/lendas-ra.json` (às vezes com lugar/data de `origem`).
`lendas-ra.json`, textos da API e SQL **não** mudaram. Nada é cortado em tempo de execução (sem
`substring`, reticências, `line-clamp` ou `overflow: hidden` no texto). Medindo as 60 nas cartas
reais, a 1ª versão (29–58 palavras, até 335 caracteres) **não cabia** na câmera em celular pequeno e
deitado (até 139 px a mais). Seguindo "reduza o texto antes da fonte", os resumos foram reescritos
para **26–44 palavras, 169–227 caracteres** (as 3 entradas provisórias dizem que o relato está em
preparação). Fonte do resumo: 16 px; 14 px só nas cartas menores (piso).

**Arte do verso:** fundo provisório de papel em CSS. Ponto único de troca: `ARTE_VERSO` em
`public/carta-duas-faces.js` (hoje `null`). Instruções (imagem 2:3, sugerido 1024 × 1536 WebP, área
segura ~6–7% das bordas, caminho a partir da raiz; a base `/Bau-das-Lendas/` entra por `recurso()`)
em `docs/MODO-APRESENTACAO.md`, "Carta de duas faces". A imagem é pedida uma vez por página; se
falhar, fica o fundo provisório (sem 404 repetido).

**Câmera:** o botão grande GIRAR CARTA virou a legenda discreta; "Frente/Verso" foi para a linha da
raridade, no cabeçalho; NOVO BAÚ e VER NO ÁLBUM lado a lado (40 px); "Ativar movimento" compacto na
linha da legenda; aviso duplicado "Progresso temporário" do painel removido (já está no topo).
Celular deitado: carta à esquerda com a altura toda, cabeçalho e botões à direita, margem vertical de
6 px. A carta 3D da revelação (canvas 512 × 724) desenha a arte inteira em `contain`, ou uma frente
sem arte com o nome. Luz, halo, tempo da revelação (1,75 s), enquadramento 10.1, título 10.2, giro de
tela e movimento reduzido preservados. Único ajuste na entrada do painel: o pico de 109% da animação
`emerge` virou 100% (mesmo tempo), porque a carta agora ocupa toda a altura livre e o pico a levava
para fora da tela (achado por `tests/enquadramento-carta-browser.mjs`).

**Tamanhos medidos (cartas reais; Chromium e Firefox 162 desktop):**

| Tela | Carta na câmera | Carta no Álbum | Resumo |
| --- | --- | --- | --- |
| 320 × 568 | 222 × 334 | 271 × 406 | 14–16 px |
| 360 × 640 | 270 × 406 | 319 × 478 | 16 px |
| 390 × 844 | 362 × 543 | 362 × 543 | 16 px |
| 844 × 390 (deitado) | 217 × 326 | 249 × 374 | 14–15,2 px |
| 740 × 360 (deitado) | 197 × 296 | 229 × 344 | 14 px |
| 1366 × 768 | 365 × 548 | 431 × 646 | 16 px |
| 1920 × 1080 | 460 × 690 | 560 × 840 | 16 px |
| 568 × 320 (4" deitado) — **limite na entrega da 13; resolvido na 13.1** | 171 × 256: 50/60 versos usavam a rolagem de segurança | 203 × 304: cabem | 14 px |

Em todos, exceto a câmera em 568 × 320: as **60** cartas montadas no tamanho real do palco têm `scrollHeight ≤ clientHeight` no
verso; carta inteira na tela; legenda, Fechar, NOVO BAÚ, VER NO ÁLBUM e Frente/Verso alcançáveis e
fora da carta; sem rolagem do documento.

**Falhas encontradas durante a etapa e corrigidas:**
1. Versos transbordando (1ª medição): câmera 320 × 568 (carta 174 × 261) e celular deitado. Corrigido
   com controles compactos (carta 194 → 222 px de largura em 320 × 568), verso mais eficiente e
   resumos reescritos (acima).
2. Firefox: cartas sem rodapé (sem fontes nem ameaça/encontro) tinham o relato encostado embaixo;
   corrigido com `.carta2-resumo:last-child { margin-bottom: auto }` (centralizado com e sem rodapé).
3. `tests/enquadramento-carta-browser.mjs` (1600 × 600, QR grande): "painel HTML da carta fora da
   tela" (topo −25 px) por causa do pico de 109% da entrada — corrigido (acima); o teste agora mede a
   carta 2:3 (`#cardTilt`), já que `#cardStage` passou a ser o palco inteiro.
4. Sondas: "Ativar movimento" sem estilo no Álbum após remover `src/IllustratedCard.tsx` (o CSS vinha
   por ele) → `src/Album.tsx` importa `public/casa/css/card-view.css`; canvas falso do teste Node sem
   `createRadialGradient` → frente sem arte da carta 3D usa gradiente linear.

**Testes:** novo `tests/cartas-duas-faces.test.mjs` (Node: 60 IDs, tamanho, sem reticências, não é
começo do relato, CSS sem truncamento, `ARTE_VERSO` único, Álbum e câmera no mesmo módulo) e novo
`tests/cartas-duas-faces-browser.mjs` (7 telas, as 60 em cada palco real, teclado, foco, Escape,
`inert`, Fontes/link/seleção, cliques rápidos, NOVO BAÚ, falha da arte, movimento reduzido, sem
`/api`, sem resposta ≥ 400; `BAU_TEST_FIREFOX=/snap/bin/firefox` repete no Firefox). Adaptados à
carta de duas faces: `tests/apresentacao-browser.mjs`, `pages-subpasta-browser.mjs`,
`cards-official-browser.mjs`, `assets-browser.mjs`, `visual-browser.mjs`, `integration-browser.mjs`,
`navegacao-browser.mjs`, `ra-browser.mjs`, `enquadramento-carta-browser.mjs` e `api-ra.test.mjs`.

| Execução (em sequência; `dist/` e suas 5175/5176 intocados; site normal temporário na 5185 com API e PostgreSQL 18 descartáveis em 8001/55433, configurados só por variáveis, sem ler `backend/.env`) | Resultado |
| --- | --- |
| `npx tsc`; `vite build` normal (pasta temporária); `npm run build:apresentacao`; `npm run build:pages` | ok; Pages: 175 arquivos, 184 referências dentro da base |
| `BAU_EXIGIR_PAGES=1 npm test` | **71/71** (67 + 4 novos de `cartas-duas-faces.test.mjs`) |
| `node tests/cartas-duas-faces-browser.mjs` com `BAU_TEST_FIREFOX=/snap/bin/firefox` | **15/15** (Chromium: 8 telas, Álbum/teclado, câmera, movimento reduzido; Firefox 162 desktop: 15 palcos reais + revelação 390 × 844) — 1ª rodada falhou por erro de sintaxe do próprio teste, corrigido |
| `npm run test:apresentacao` | **22/22** (duas rodadas) |
| `npm run test:pages` | **11/11** (duas rodadas; 428 e 439 pedidos, todos na base, sem `/api`) |
| `node tests/enquadramento-carta-browser.mjs` | 1ª: **falhou** (pico de 109% da entrada, ver falha 3); depois **14/14** |
| `node tests/casa-quadros-browser.mjs` (casa sem regressão) | **8/8** |
| Site normal: navegação, câmera (`ra-browser`), cartas oficiais, assets, integração, visual | **15**, **13**, aprovadas (desktop e celular), aprovada, aprovadas, aprovadas |

**Evidências** (`tests/artifacts/etapa13-cartas/`, ignorado pelo Git): frente e verso da câmera e do
Álbum nas 8 telas; Fontes abertas; nome longo; frente sem arte e arte indisponível; Firefox 390 × 844;
`virada-camera.webm` (vídeo curto da virada); `antes-depois/` com o mesmo roteiro no build do commit
`519cc10` e no atual (390 × 844 e 1366 × 768) e `comparacao-390x844-camera.png` /
`comparacao-390x844-album.png` lado a lado. Relatórios e traces das suítes em
`tests/artifacts/diagnostico/`.

**Arquivos:** novos `public/carta-duas-faces.js`, `public/carta-duas-faces.css`,
`public/resumos-cartas.js` e os dois testes; alterados `src/Album.tsx`, `src/album.css`,
`public/ra-leitor.js`, `public/ra.css`, `public/ra.html`, `apresentacao/estatico/ra-apresentacao.html`,
`public/casa/js/card-view.js` (comentário), README e guias; removido `src/IllustratedCard.tsx` (sem uso).

**Blocos para portar depois para a `new-implements`** (não alterada aqui): (1) `public/carta-duas-faces.js`
+ `.css` + `public/resumos-cartas.js` inteiros; (2) em `src/Album.tsx`, o diálogo da inspeção em
portal com `criarCarta`, foco preso/devolvido e `src/album.css` (bloco `.inspecao*`); (3) em
`public/ra-leitor.js`, `showReward`/`girarCarta`/`drawCanvasCard`/`drawCanvasArt` e a remoção de
`makeFace`/`setFace`; (4) em `public/ra.css`, o bloco "Carta revelada (etapa 13)", a legenda
`.legenda-virar`, o `emerge` sem pico e a paisagem baixa; (5) a marcação do painel da recompensa em
`public/ra.html` (e, só na apresentação, `ra-apresentacao.html`); (6) os dois testes novos.

**Limitações:** câmera em 568 × 320 (celular de 4" deitado): o cabeçalho do site deixa a carta com
≈ 171 × 256 px e 50 dos 60 versos passam a usar a rolagem própria do verso (texto inteiro, sem corte;
deslizar o texto não vira a carta); no Álbum, na mesma tela, todos cabem. Encurtar todos os resumos
para esse tamanho deixaria cerca de 22 palavras por lenda. Não testado no aparelho físico (**Galaxy A34 / Firefox Android pendente**); Firefox só
desktop (sem emulação de toque/celular); Chromium emulado não confirma navegador móvel real. Zoom do
navegador/fonte grande do sistema acima do normal pode não caber: nesse caso o verso ganha rolagem
própria (rede de segurança), em vez de cortar o texto. Em telas muito grandes o verso tem espaço
sobrando (o bloco fica centrado; a fonte não passa de 16 px).

## Etapa 12 — carregamento progressivo real da casa, diagnóstico e recuperação (05–06/12/2026)

Na branch `modo-teste`, sobre o commit `b9b92fe25f69e9e69c19e81dfe00bff5bed1fec2` (no qual a
etapa 11 já havia sido enviada e publicada no GitHub Pages pelo workflow `Pages · apresentação`).
Sem commit, push, merge ou alteração de `main` / `new-implements`.

**Problema relatado (em aberto no aparelho físico):** no **Samsung Galaxy A34 (Android, Firefox)**,
a abertura do site publicado abre normalmente, mas ao tocar em **Entrar na casa** surge o aviso de
carregamento e em seguida a área da casa fica vazia/cinza, impedindo continuar. A versão exata do
Firefox/Android e o comportamento no Chrome do mesmo aparelho ainda não foram informados.

**Hipóteses investigadas no código (`b9b92fe`):**
1. **Pico síncrono de inicialização (~1 s no desktop, ~2 s em CPU 4×):** `corredor.js::construir()`
   ainda gerava todas as 8 texturas procedurais em `<canvas>`, criava todas as paredes, 60 quadros,
   portas, marcas de `gore.js` e o jardim inteiro (6.670–6.708 nós de pico) antes de
   `registrarTrechos()` remover os pedaços e guardá-los como strings HTML.
2. **Superfícies gigantes e SVGs duplicados no jardim:** `jardim.js` criava 9 cópias completas do SVG
   de 62 kB da fachada (`3600 × 3300` px cada), um `<canvas>` de `2800 × 2400` px esticado para
   `7000 × 6000` CSS px, 6 SVGs de estrelas de `4000 × 2200` px e 10 árvores recursivas. Em GPU
   móvel / WebRender, alocação ou reset de superfície fora dos limites pode resultar em quadro vazio.
3. **`pronta` enviada antes do primeiro ciclo:** `main.js` enviava `{ tipo: 'pronta' }` após o fim
   síncrono de `iniciar()`, antes de `quadro()` executar no `requestAnimationFrame` e antes de haver
   qualquer tratamento global de falha em scripts/módulos/ciclo dentro do iframe.

**O que NÃO foi possível comprovar localmente:** Firefox não está instalado nesta máquina (o wrapper
`/usr/bin/firefox` exige o snap, ausente, e o Playwright local tem apenas Chromium 147 / `chromium-1248`)
e não há aparelho Android físico acessível. Portanto, a tela vazia/cinza **não foi reproduzida**
localmente e sua causa específica no Firefox Android **permanece em aberto** até validação no A34.

**Mudanças implementadas:**
- **Diagnóstico e recuperação confiável (`public/casa/js/diagnostico.js`, `public/casa/index.html`, `src/App.tsx`, `src/style.css`):**
  - `diagnostico.js` (script externo carregado antes de `config.js`, compatível com CSP) captura
    erros precoces de `<script>`/`<link>`, erros de execução, rejeições não tratadas e falhas do laço
    `quadro()`, diferenciando recursos opcionais (artes ausentes, árvores distantes) de falhas
    críticas. Guarda fases, tarefas longas, dimensões e erros apenas em memória.
  - `main.js` só libera `pronta` quando o primeiro ciclo `quadro()` conclui sem erro com dimensões
    válidas de `#palco`, `Bau.lendas.length === 60`, `kit` e transformações aplicadas.
  - `src/App.tsx` acompanha fases (`recursos`, `catalogo`, `montagem-inicial`, `primeiro-ciclo`),
    verifica `onError` e `onLoad` do iframe e, em erro ou timeout (25 s), exibe mensagem simples com
    **Tentar novamente**, **Voltar ao início** e linha técnica discreta (etapa/código/detalhe).
- **Carregamento progressivo real (`public/casa/js/corredor.js`, `decor.js`, `gore.js`, `jardim.js`, `main.js`):**
  - `decor.receitas(kit)` e `gore.receitas(kit)` retornam descritores leves (sem criar DOM, `Bau.olho()`
    ou `data:image/svg+xml` na entrada), mantendo o estado das 7 portas fora do DOM e o cache de
    marcas limitado (64 entradas).
  - `corredor.js` cria apenas os 8 contêineres estruturais permanentes (paredes, chão, teto, fundo
    oculto até o fim e 3 planos de névoa) e agrupa receitas leves em 27 trechos de 800 px. HTML/SVG
    e nós são materializados só quando o trecho entra na janela de carga e reciclados pelo cache LRU
    (`CACHE_TRECHOS = 4`).
  - `iniciar()` é assíncrono em fatias cedidas por `requestAnimationFrame` com `AbortController`
    ligado a `pagehide` (cancelando timers, listeners, `fetch` e montagens se o usuário sair no meio).
  - Ao retomar dentro do corredor (`?z=…`), `jardim.js` adia a montagem do jardim até o usuário voltar
    para perto da entrada (`camZ < -850`).
- **Recursos estáticos pré-gerados do jardim e texturas (`scripts/gerar-jardim-estatico.mjs`, `public/casa/img/jardim/`, `public/casa/img/texturas/`, `public/casa/js/texturas.js`, `public/casa/js/jardim.js`):**
  - 23 WebPs no jardim (621,8 kB no disco: 3 faixas de chão `1750 × 500`, 9 pedaços da fachada sem
    duplicar SVG, 10 árvores e lua `780 × 780`), mantendo vivas em SVG apenas as 6 janelas acesas/Loira,
    folhas da porta, varanda, lampiões, OVNI/vaca, Chapeuzinho e lobo.
  - 8 WebPs de texturas do corredor (1.233,1 kB no disco: `chao`, `lambri` e 6 `estampa-*`) geradas
    diretamente de `Bau.texturas.procedural`, eliminando o bloqueio de 420–732 ms em `<canvas>` na entrada.

**Antes × depois (Chromium headless com GPU AMD, `dist-pages/` sob `/Bau-das-Lendas/`, `tests/artifacts/etapa12-casa/`):**

| Cenário | Antes (`b9b92fe`) | Depois (etapa 12) |
| --- | --- | --- |
| Desktop 1366×768: até `pronta` / tarefa longa máx. | 1.359 ms / 951 ms | **330 ms** / **0 tarefas > 50 ms** |
| Desktop: nós na página / na casa (portão) / pico | 11.704 / 1.703 / 6.670 | **1.333** / **689** / **~689** |
| Desktop: GTT acima da base / PSS | +1.591 MB / 507 MB | **+906 MB** / **435 MB** |
| Celular emulado 390×844 (CPU 4×): até `pronta` / tarefa longa máx. | 2.427 ms / 2.073 ms | **855 ms** / **58 ms** |
| Celular emulado (CPU 4×): `corredor.iniciar` / GTT | 1.917 ms / +673 MB | **16,3 ms** / **+378 MB** |

**Experimento controlado de composição (`#grao` e filtro de `#palco`, Chromium 1366×768):**
- Com `#grao` e filtro: GPU média 24,0%, 67 camadas, 266 ms de tarefa em 4 s;
- Sem `#grao`: GPU 25,1%, 64 camadas, 260 ms;
- Sem `#grao` e sem `filter` em `#palco`: GPU 22,1%, 63 camadas, 237 ms.
Diferença dentro do ruído em Chromium; ambos foram preservados para não alterar o visual (`--brilho` e `apagao`).

**Falhas registradas nas rodadas e corrigidas antes da entrega:**
1. `tests/casa-quadros-browser.mjs` (1ª rodada após mudança): `chromium (depois da câmera) carta 5 de longe` falhou com `{"estampa":48}` sobre a carta. Causa: `montarTrecho` em `corredor.js` não chamava `inserirOrdenado` quando criava nós novos pela primeira vez, deixando a `estampa` de um trecho vizinho montado depois ficar após a carta na ordem do DOM. Corrigido chamando `inserirOrdenado` também nos nós novos; rodada seguinte **8/8**.
2. `tests/casa-progressiva-browser.mjs` (rodadas 1–3): falhas de seletores estritos do próprio teste (`getByText(/catalogo/)`, `Voltar ao início` ambíguo com a marca, `/erro-ciclo|primeiro-ciclo/`). Ajustados para texto exato; rodada final **5/5**.

**Verificações executadas após a edição final:**
- `npm run build`, `npm run build:apresentacao`, `npm run build:pages` (172 arquivos, 176 referências ok).
- `BAU_EXIGIR_PAGES=1 npm test`: **67/67** (inclui 2 novos testes em `tests/casa-progressiva.test.mjs`).
- `npm run test:apresentacao`: **22/22**.
- `npm run test:pages`: **11/11** (430 pedidos, todos na base, sem `/api`, sem 404 inesperado).
- `node tests/casa-quadros-browser.mjs`: **8/8**.
- `node tests/casa-progressiva-browser.mjs`: **5/5**.
- `node tests/enquadramento-carta-browser.mjs`: **14/14**.

**Limitações e pendências:**
- Não testado em Firefox desktop (binário ausente na máquina) nem no aparelho físico **Galaxy A34 / Firefox Android**; confirmação física pendente conforme roteiro em [MODO-APRESENTACAO.md](MODO-APRESENTACAO.md).
- Suítes autenticadas do site normal (`navegacao`, `contas`, `ra`, `integration`, `assets`, etc.) não foram reexecutadas contra API/PostgreSQL nesta etapa (backend e banco pessoal intocados).

## Etapa 11 — apresentação preparada para o GitHub Pages (05/12/2026)

Sem commit, push ou publicação, na branch `modo-teste`, sobre o commit `3e40c21` (local = remoto;
contém as etapas 10.3 e 10.4). Guia para publicar: [GITHUB-PAGES.md](https://github.com/TiagoLVS/Bau-das-Lendas/blob/modo-teste/docs/GITHUB-PAGES.md).
Endereço esperado: https://tiagolvs.github.io/Bau-das-Lendas/ (base `/Bau-das-Lendas/`). Backend, banco,
SQL, catálogo, raridades, IDs, `IMPRESSAO/` e o QR (`BAU_DAS_LENDAS:APRESENTACAO:V1`) sem mudança.

**Problema:** o `base` do Vite só reescreve o que passa pelo Vite (`index.html`, CSS e JS do React). A
câmera, a casa, as fontes e os módulos de `public/` e `apresentacao/estatico/` são copiados como estão,
e usavam caminhos a partir da raiz (`/ra-leitor.js`, `/vendor/…`, `/fontes/…`, `/casa/…`,
`/lendas-ra.json`). Numa subpasta, eles iriam para `https://tiagolvs.github.io/…`, fora do projeto. O
artefato gerado com o código anterior tinha **91 referências quebradas ou fora da base**.

**Inventário e regra adotada** (detalhes em GITHUB-PAGES.md, "Como os caminhos funcionam"):

| Onde | Mudança |
| --- | --- |
| `src/` (React) | `src/caminhos.ts` (`import.meta.env.BASE_URL`): iframe da câmera, endereço da casa, links do Álbum e imagens e cada URL de `srcset` (`LegendImage`) |
| `public/caminhos.js` (novo) | base pelo endereço da página (raiz ou `casa/`); `recurso()`/`recursoSrcSet()` para dados com caminho a partir da raiz. Não usa `import.meta`, porque também entra no bundle via `card-view.js`/`card-art.js` |
| câmera (`ra-apresentacao.html/.js`, `ra.html`, `ra.js`, `ra-leitor.js`, `qr-tracker.js`) | importmap `./vendor/…`, CSS e scripts relativos; `import`/`import()` relativos; jsQR, `bau.glb` e artes por `recurso()`; `ra.js` aberto na apresentação volta à base, não a `/` |
| `qr-pose.js` | `lerQrDoBau(valor, origem, base = '/')`: o QR de teste ou de conta é `<origem><base>ra.html`; o marcador da apresentação não depende de endereço |
| casa | `config.js`: `Bau.BASE`, `Bau.recurso`, rotas e redirecionamento na base. `main.js`/`cartas-flip.js`: catálogo e link de cartas. `cartas.js`: imagens dos quadros. `card-view.js`: arte e verso. `index.html`/`cartas.html`: fontes e links `../` |
| fontes, `privacidade.html`, `marcador.html` | `url(arquivo.woff2)` relativo ao CSS; links `./` |

Os dados não mudam (catálogo, `legend-images.js`, `card-art.js`, SQL): a resolução acontece no uso.
Links externos, `data:` e as rotas da API (`/api/…`, só do site normal) não são tocados. As mensagens
entre página e iframes continuam com origem, janela e formato conferidos, nunca com `*`.

**Build do Pages:** `npm run build:pages`, em `scripts/pages.mjs`.
- Roda `vite build --mode apresentacao --base /Bau-das-Lendas/ --outDir dist-pages`: mantém o modo de
  apresentação (`modo.js` verdadeiro e câmera própria); não é `--mode pages`.
- O `dist-pages/` fica separado do `dist-apresentacao/` (base `/`, do `npm run apresentar`).
- Depois do build, confere o artefato: `index.html` na raiz, sem pasta duplicada, e toda referência
  que o navegador resolve sozinho (HTML, CSS, importmap, `import`/`import()`) existindo e dentro da
  base. Também barra backend, testes, `.env`, `.git` e mapas de código.
- Resultado: **140 arquivos, 175 referências, 12 MB**.

**Workflow:** `.github/workflows/pages-apresentacao.yml`.
- Gatilho só por push na `modo-teste`; o job de publicação também exige
  `github.ref == refs/heads/modo-teste`.
- Node 24 e `npm ci`.
- Os builds normal e da apresentação, só para validação.
- `build:pages` e `npm test` com `BAU_EXIGIR_PAGES=1`.
- Envia só `dist-pages/`; publica com `deploy-pages` no ambiente `github-pages`.
- Permissões: `contents: read` no build; `pages: write` e `id-token: write` na publicação.
- `concurrency` sem cancelar a implantação em andamento.
- Actions fixadas por SHA: checkout v7.0.1, setup-node v7.1.0, configure-pages v6.0.0,
  upload-pages-artifact v5.0.0, deploy-pages v5.0.1.
- Sem `workflow_dispatch`, porque exige o arquivo no branch padrão (documentação oficial).

**Testes novos:**
- `tests/pages.test.mjs` (Node):
  - regra da base em 10 endereços;
  - `recurso`/`recursoSrcSet`;
  - QR numa base;
  - artefato;
  - servidor estático (MIME, 404 real, 301).
- `tests/servidor-estatico.mjs`: servidor como o Pages, só sob a base, **sem fallback para o
  `index.html`** e sem os cabeçalhos do preview.
- `tests/pages-subpasta-browser.mjs` (navegador, API bloqueada), 11 verificações:
  - artefato;
  - 22 recursos com 200, MIME e corpo certos; 404 real; nada fora da base; `/Bau-das-Lendas` → 301;
  - entrada e aviso;
  - casa com ida e volta pelo Álbum;
  - câmera com o QR impresso, baú GLB, 3 baús, carta virando, luz apagada e trilhas encerradas;
  - Álbum com o 1º contador já em "3/60" e "60/60";
  - arte da carta 011 servida da base, e o clique nela avança uma face;
  - recarregar zera;
  - acesso direto a `casa/index.html`, `ra.html` e `ra-apresentacao.html` e `?album=1`, tudo dentro
    da base;
  - no fim: 356 pedidos, todos na base, sem 404 inesperado, sem `/api` e sem erro de página.

**Testes ajustados:**
- `api-ra.test.mjs` e `qr-tracker.test.mjs`: o contexto simulado ganhou `recurso` e `BASE`.
- `ra-browser.mjs`: dois links do `ra.html`, agora relativos, são conferidos pelo destino resolvido em
  vez do texto literal do atributo. Ver a falha abaixo.

| Execução (em sequência; build normal temporário na 5185 com API/PostgreSQL descartáveis em 8001/55433; `dist/` e sua 5175/5176 intocados) | Resultado |
| --- | --- |
| Simulação do workflow numa cópia limpa (só arquivos do Git, sem `.env`/`.venv`): `npm ci`, `build`, `build:apresentacao`, `build:pages`, `npm test` com `BAU_EXIGIR_PAGES=1` | tudo ok; **65/65**, nenhum pulado |
| `pages-subpasta-browser` contra o artefato do código anterior | **falhou**: 91 referências fora da base ou inexistentes |
| `pages-subpasta-browser` com as mudanças, rodadas 1 a 3 | falharam por erros do próprio teste: painel da carta cobrindo "Fechar câmera"; `decode()` do simulador de câmera; chaves de sorteio de 7 caracteres, que a página ignora corretamente (mínimo 8). Corrigidos no teste |
| rodadas 4 e final | **11/11** cada |
| `tests/apresentacao-browser.mjs`, série de 3 rodadas (local, base `/`) | **22/22, 22/22, 22/22** |
| Enquadramento da carta / casa | 14/14 / 8/8 |
| Site normal: navegação 15, inclinação 9, interface, integração do mundo, cartas oficiais, assets, integração, visual, segurança 5, Escape 3, contas 5, apresentação × normal 4 | todas passaram |
| `ra-browser` (site normal) | **falhou** na 1ª execução: conferia o `href` literal `/?conta=1&retorno=ritual` e `#help a[href="/?qr=1"]`, que viraram `./?…` com o mesmo destino. Ajustado para conferir o destino; depois **13/13** |
| `npm run apresentar` | sobe na 5176 com base `/`; câmera e fontes com o MIME certo |

**Evidências:**
- `tests/artifacts/etapa11-pages/`: logs do build, da simulação do workflow, da suíte da subpasta
  (final e contra o artefato anterior), da `ra-browser` antes e depois do ajuste, e o resumo.
- `tests/artifacts/diagnostico/pages-subpasta/` e `tests/artifacts/diagnostico/apresentacao/`, com
  `etapa11-serie1` a `serie3`.

**Cabeçalhos:** o Pages não envia os cabeçalhos do `vite preview` (CSP, `X-Frame-Options`,
`Permissions-Policy`, COOP…). No endereço publicado eles não estão ativos. Continuam valendo:
- o `allow` do iframe da câmera;
- a validação das mensagens;
- o importmap fixo;
- a ausência de armazenamento do navegador.

**Limitações:**
- **Não executados:** o workflow nos runners do GitHub, a publicação, o teste no endereço HTTPS
  publicado e em celular ou câmera físicos.
- Os testes de navegador rodaram só no Chromium headless deste computador. O workflow roda apenas os
  testes do Node e a conferência do artefato, porque os de navegador dependem de GPU.

## Etapa 10.4 — investigação das falhas do Álbum e da câmera (05/12/2026)

Sem commit, na branch `modo-teste`, sobre o commit `0b879f4` com a etapa 10.3 local (preservada).
Execução: Chromium 156 do Playwright, headless, com GPU (`gl-egl`). Apresentação: build próprio na 5186,
API bloqueada. Site normal: build temporário no rascunho na 5185, API e PostgreSQL 18 descartáveis
(8001/55433), com configuração própria; `backend/.env` não foi lido. O `dist/` e a 5175/5176 não
foram usados.

**Método:** as três falhas foram reproduzidas com os arquivos reais dos testes. A suíte da
apresentação ganhou uma linha do tempo de diagnóstico, injetada só pelo teste (`linhaDoTempo` em
`tests/apresentacao-browser.mjs`), que vai para o `execucao.log`. Ela registra:
- eventos de ponteiro e clique, com o alvo;
- ouvintes da carta instalados e removidos;
- contador do Álbum, posições desbloqueadas, face exibida e progresso do topo.

A `tests/ra-browser.mjs` ganhou a linha do `#status`: cada escrita, com instante, texto, função de
origem e número de leituras do QR de teste, mais as respostas de cota e progresso.

| Ocorrência | Causa comprovada | Tipo | Correção | Antes → depois |
| --- | --- | --- | --- | --- |
| 1. Coleção completa em "—/60" | O Álbum da apresentação começava com o estado vazio e só copiava a coleção (já pronta na memória) num `useEffect` depois da primeira pintura. Por um instante aparecia "—/60 · Nenhum registro descoberto" com 60 cartas, e o teste lia esse quadro | **produto** (com efeito no teste) | `src/Album.tsx`: o estado nasce da coleção temporária (`useState` com inicializador); o efeito continua sincronizando as mudanças. Site normal sem mudança | ver a linha do tempo abaixo; depois, o 1º valor do contador ao montar é "6/60" e "60/60" |
| 2. "Um clique = uma face" | Nas cartas **com ilustração**, a arte era montada por `card-view.js` como **botão próprio** (`role="button"`) que virava só a miniatura. `public/toque-carta.js` ignora toques em `[role=button]`, então a face do Álbum não avançava. Parecia intermitente porque dependia da carta sorteada | **produto** | `public/casa/js/card-view.js`: opção `interativa: false`, usada pelo `src/IllustratedCard.tsx` (só no Álbum). A miniatura deixa de ser botão e mantém a inclinação decorativa. As páginas da casa continuam com a miniatura que vira | 12 rodadas antes: alvo `img` → nenhuma mudança de face (2/2); alvo `span` → face 2 (10/10). Depois: a carta ilustrada 011 avança uma face, sem segunda virada |
| 3. "QR de teste lido ✓" ausente | Em `public/ra-leitor.js`, os limitadores de frequência (`teste.aviso`, `avisoOutra`, `avisoOutroQr`) começavam em **0** e eram comparados com o relógio da página. As leituras dos primeiros 400 ms (ou 1,5 s) depois de abrir a página eram descartadas **sem mensagem**; numa máquina rápida, as 3 primeiras leituras caíam nesse intervalo | **produto** | Os três começam em `-Infinity`, e `teste.aviso` recomeça ao religar a leitura: a primeira leitura sempre aparece, e depois vale o limite de 400 ms ou 1,5 s. O QR de teste continua só confirmando a leitura | antes: leitura 3 sem nenhuma escrita no status (falha); depois: a mensagem já aparece na 1ª leitura |

**Linhas do tempo (evidência):**
- **Ocorrência 1** (rodada `etapa104-diag2`):
  - 12961 ms: topo com 60 cartas;
  - 13003 ms: clique em Álbum;
  - 13006 ms: Álbum montado com "—/60" e 0 posições;
  - 13012 ms: o teste lê "—/60";
  - a captura da falha, um pouco depois, mostra "60/60 registros descobertos".

  Em "ver no Álbum", o mesmo intervalo: "—/60" aos 10473 ms → "6/60" aos 10484 ms. A coleção nunca
  perdeu dados.
- **Ocorrência 2** (rodadas `etapa104-laco7` e `laco11`):
  - ouvintes de virar instalados ~530 ms **antes** do clique, ou seja, a interação estava pronta;
  - `pointerdown`/`pointerup`/`click` sem seleção de texto, alvo `img`;
  - nenhuma mudança de face;
  - a captura mostra a miniatura no verso e a face em "1 de 3", a mesma imagem da falha da etapa 10.2.

  Encontrada também uma janela de ~13 ms entre a carta aparecer e os ouvintes serem instalados
  (`useEffect`). Ela **não** causou as falhas, mas foi fechada: os ouvintes passam a ser instalados
  com `useLayoutEffect`, antes da pintura.
- **Ocorrência 3** (`ra-browser`, isolada, ambiente descartável):
  - 154 ms: leitor ativado, "Aponte para o QR do baú da sua conta…";
  - leituras 1 a 3 do QR de teste sem escrita no `#status`;
  - o teste lê "Aponte…".

  Na rodada que passou, a 1ª escrita "QR de teste lido" só veio na leitura 3 (474 ms): as duas
  primeiras foram descartadas. As hipóteses do pedido foram separadas: a câmera tinha imagem (3
  leituras), o QR foi decodificado, e nada sobrescreveu a mensagem; ela nunca foi escrita.

**Comparação com o código anterior** (cópia temporária dos arquivos, restaurada e conferida por hash):

| Execução | Resultado |
| --- | --- |
| Suíte da apresentação nova com `Album.tsx`, `IllustratedCard.tsx` e `card-view.js` do commit | **falhou**: "primeiro valor do contador ao montar" |
| idem, só com a correção do Álbum | **falhou**: "clique na arte ilustrada = uma face" (1 em vez de 2) |
| Teste do Node novo com o `ra-leitor.js` do commit | **falhou**: 1ª leitura sem "QR de teste lido" |

**Regressões novas:**
- `tests/apresentacao-browser.mjs`:
  - 1º valor do contador ao montar o Álbum ("6/60" e "60/60");
  - ouvintes de virar instalados antes de a carta aparecer;
  - carta ilustrada 011 (A Dama Pé-de-Cabra) aberta com as 60 cartas: o clique na arte avança
    exatamente uma face, sem segunda virada numa janela de 0,9 s (animação de 0,7 s + margem), e a
    arte não é botão;
- `tests/api-ra.test.mjs`: leituras com a página recém-aberta mostram o QR de teste e os avisos de
  outra conta e de QR desconhecido, respeitam o limite e não sorteiam;
- `tests/ra-browser.mjs`: a 1ª escrita "QR de teste lido" acontece na 1ª leitura.

**Teste ajustado ao contrato vigente:** `tests/cards-official-browser.mjs` ainda esperava o
comportamento anterior à etapa 10 no Álbum (clique vira a miniatura; Enter na miniatura a desvira).
Agora confere o contrato atual: a arte não é botão, o clique avança da face 1 para a 2 e Enter na
legenda avança para a 3. A miniatura que vira na página de cartas da casa continua verificada como
antes.

**Validação** (em sequência, depois das correções):

| Execução | Resultado |
| --- | --- |
| `npm test` | 61/61 (um teste novo) |
| Builds normal (temporário) e da apresentação | ok |
| `ra-browser` **isolada** | 13/13 |
| `test:navegador` em sequência, com `ra-browser` depois de `inclinacao` (a sequência das falhas): navegação 15, inclinação 9, ra-browser 13, interface, integração do mundo, assets, integração, visual, segurança 5, Escape 3 | todas passaram |
| `cards-official-browser` | **falhou** na 1ª execução (teste ainda com o comportamento anterior à etapa 10; ver acima); depois do ajuste, passou no computador e no celular emulado |
| **Série definida antes: 3 rodadas seguidas** de `tests/apresentacao-browser.mjs`, sem novas tentativas | **22/22, 22/22, 22/22** |
| Ouvintes da carta nas 3 rodadas (linha do tempo) | cada abertura +2, cada fechamento −2; acumulado 0 |
| `tests/enquadramento-carta-browser.mjs` | 14/14 |
| `tests/casa-quadros-browser.mjs` (Chromium) | 8/8 |

**Evidências:**
- `tests/artifacts/diagnostico/apresentacao/`:
  - rodadas `etapa104-diag2` (falha 1 com linha do tempo);
  - `etapa104-laco1` a `laco12` (12 rodadas antes da correção);
  - `antes-etapa104-A`, `-B` e `-B2`;
  - `etapa104-serie1` a `serie3`.
- `tests/artifacts/etapa10.4-falhas/`: linhas do `#status` da `ra-browser` (antes: passou e falhou;
  depois: isolada e em sequência), o resumo das 12 rodadas e o log da `cards-official`.

**Limitações:**
- Só Chromium headless. **Não testados:** Firefox, Safari, câmera e celular físicos; o toque foi emulado.
- As 12 rodadas antes da correção cobriram duas cartas ilustradas (011 e 005); a regressão nova usa a 011.
- O limite de 400 ms ou 1,5 s das mensagens de QR continua o mesmo; só o primeiro aviso deixou de
  ser descartado.

## Etapa 10.3 — quadros e portas da casa sem cintilação nem sobreposição (05/12/2026)

Sem commit, na branch `modo-teste`, sobre o commit `0b879f4` (etapas 10.1 e 10.2), com a cópia limpa
no início. Só a casa (`public/casa/`) mudou: câmera, luz, enquadramento, conta, sorteio, raridades,
cota, catálogo, `IMPRESSAO/`, backend e banco sem mudança. Blender e WebGL não foram usados (a casa é
CSS 3D).

**Reprodução (antes de corrigir):**
- Navegadores: Firefox 162 do sistema (Playwright, WebDriver BiDi, headless) e Chromium 156 do Playwright.
- Câmera da casa levada em passos de 16 a 40 px pelo corredor, olhando para cada parede, com portas
  fechadas e abrindo.
- Sonda de diagnóstico (só nas medições): cartas em magenta, parede em azul e portas em verde,
  contando o que aparece dentro de cada carta.

**Causas (são três, distintas):**
1. **Mesmo plano da parede.** Cartas, estampa, lambri, placas de ala, marcas de sangue e portas são
   filhas da mesma parede, sem afastamento (z = 0). A ordem entre superfícies coplanares fica a
   critério do navegador. No Firefox, a parede chegava a ser desenhada por cima da carta inteira:
   - a carta 8 some por completo com a câmera em z = 2542;
   - em sequências longas, as cartas aparecem com 80–85% do que o Chromium mostra.
   No Chromium, a ordem do DOM pôs as marcas de sangue e a escrita "ninguém volta" *sobre* a carta 9.
2. **Portas no lugar de cartas** (sobreposição física, não só coplanar): shoji sobre a carta 4,
   ofuda exatamente sobre a carta 5, portão da lua sobre a carta 7, Sala do Baú sobre 40 px da carta 11
   e jharokha encostada na carta 8. Fora de foco, a porta cobria a carta, e o clique abria a porta:
   36 de 48 pontos da carta 4 iam para o shoji, e 24 de 48 da carta 5 para a ofuda.
3. **Teste de clique do Chromium diferente do desenho.** Para elementos transformados ao lado ou atrás
   da câmera, o Chromium projeta no teste de clique coisas que não desenha. Isso aparece em três
   casos, vistos durante a correção:
   - os cantos invisíveis de outras cartas (`.carta-cantos`) passaram por cima da carta em foco
     assim que as cartas ganharam o afastamento;
   - a folha de uma porta aberta, que fica atrás da parede, passava por cima da carta vizinha;
   - uma porta logo atrás da carta em foco às vezes vencia no teste de clique, embora a carta fosse
     desenhada na frente.

**Correção (estática, sem laço, colisão por quadro, filtro ou `will-change` novos):**
- `public/casa/css/estilo.css`:
  - **afastamento:** `#mundo .parede > .carta { --quadro-afastamento: 6px; transform:
    translateZ(var(--quadro-afastamento)) rotateY(0deg) }`. O +Z das duas paredes aponta para o
    corredor. **O valor fica nessa regra.**
  - **foco:** as regras continuam com os mesmos valores (`translateZ(170px)` ± `34deg`), agora
    restritas a `#mundo .parede`. A mesma lista de funções faz a transição interpolar sem passar pelo
    plano da parede. Álbum e outros usos de `.carta` não mudam.
  - **ponteiro:** os filhos do quadro não recebem o ponteiro (`#mundo .parede > .carta *`), porque o
    clique é do quadro inteiro. A folha de uma porta aberta também não recebe. Na ficha, só os botões
    recebem: no celular deitado, a caixa da ficha ficava sobre a carta em foco e tomava o toque
    (encontrado na validação).
- `public/casa/js/decor.js`: **reposicionamentos** para o vão entre dois quadros do mesmo lado, na mesma
  ala.

  | Porta | De | Para |
  | --- | --- | --- |
  | shoji | 1820 | 1560 |
  | ofuda | 2200 | 1880 |
  | portão da lua | 3000 | 3160 |
  | jharokha | 3400 | 3480 |
  | Sala do Baú | 4310 | 4440 (com a placa) |

  O portão da lua (300 px) não cabe entre as pilastras dessa região (274 px livres). Na posição nova,
  as pilastras tocam 13 px das bordas; antes, uma pilastra cortava o portão ao meio. Nenhum quadro, ID,
  número, ordem do catálogo ou parada da câmera mudou. A planta lê as portas de `Bau.decor.PORTAS` e
  acompanha sozinha.
- `public/casa/js/gore.js`: a trilha de pés e o arrasto até o shoji, a poça, as pegadas e a trilha no
  teto que saem da ofuda, e as mãos em volta das portas acompanham as posições novas. Elas leem
  `Bau.decor.PORTAS`, que é montado antes.
- `public/casa/js/corredor.js`: o clique é resolvido por `alvoEm(x, y)`. Se a carta em foco está no
  ponto, ela é o alvo, porque nada interativo da parede fica entre ela e a câmera. Fora isso, a regra
  antiga (`elementsFromPoint`) vale. A função fica exposta em `Bau.corredor.alvoEm` para os testes.

**Medição (sonda; navegadores headless; mesmas posições antes × depois):**

| | Antes | Depois |
| --- | --- | --- |
| Porta desenhada sobre carta (geometria do Chromium, 286 passos) | 21 | **0** |
| Passos em que o Firefox mostra menos de 90% das cartas que o Chromium | 87 de 282 | **27** de 279 |
| Mediana / percentil 5 dessa razão | 95% / 79% | 97% / 87% |
| Clique no centro da carta em foco 0 (Chromium) | registro da carta 0 | registro da carta 0 (no meio da correção chegou a abrir a exposição; corrigido) |

Os 27 passos restantes, conferidos nas imagens, não são cintilação:
- o primeiro quadro de cada varredura, logo depois de um salto da câmera, quando o Firefox ainda não
  pintou os trechos recém-montados;
- quadros escurecidos pelos efeitos de luz da casa;
- pequenas diferenças de projeção entre os dois navegadores.

Em cores reais, as cartas aparecem inteiras nos dois navegadores, inclusive com as portas abrindo.

**Testes:**

| Execução (em sequência; build normal temporário no rascunho, servido na 5185; API e PostgreSQL descartáveis em 8001/55433; `dist/` intocado; sua 5176 estava desligada ao recompilar `dist-apresentacao/`) | Resultado |
| --- | --- |
| `tests/casa-quadros-browser.mjs` (novo) contra o build anterior, `BAU_TEST_SEM_AFASTAMENTO=1` | **falhou**: carta 4 de longe, shoji em 36/48 pontos |
| mesma suíte com a correção, rodadas 1 a 8 | falharam por defeitos encontrados e corrigidos (cantos invisíveis; porta atrás da carta em foco; ficha no celular deitado) ou por erros do próprio teste (porta abrindo sozinha; Álbum de carta não coletada; grade fora do trapézio; telas baixas) |
| rodada 9 (Chromium) e rodada `etapa103-ff` (Chromium + Firefox 162) | 7/7 e 8/8 |
| rodada `etapa103-final` | **falhou**: uma porta que abriu sozinha tomou o clique da carta vizinha (folha aberta); corrigido e coberto por uma etapa nova |
| rodada `etapa103-final2` (Chromium + Firefox 162) | **9/9** |
| `npm test` | 60/60 |
| Site normal: navegação 15, integração do mundo, interface, visual, integração, cartas oficiais, assets, inclinação 9, segurança 5, Escape 3 | todas passaram |
| `tests/enquadramento-carta-browser.mjs` | 14/14 |
| `tests/ra-browser.mjs` (site normal) | **falhou** 2× no mesmo ponto: a frase "QR de teste lido ✓" não estava no status quando foi lida. **Falha igual com o build anterior** (sem esta etapa); a página da câmera não mudou |
| `tests/apresentacao-browser.mjs` | 1ª rodada: falhou em "um clique = uma face" (a falha intermitente do Álbum já registrada na 10.2). 2ª e 3ª: falharam em "coleção completa", com o Álbum mostrando "—/60" onde se espera "60/60". **Falha igual com o código anterior da casa.** Causa não investigada nesta etapa |

A regressão nova cobre:
- **Cartas e vistas:** cartas 0–15 (todas as portas) e 24, 37 e 59, de longe e em foco. Em cada vista,
  o que o clique aciona numa grade 6×8 dentro do quadrilátero projetado da carta não pode ser nada da
  parede.
- **Cliques e toques reais:** carta fora de foco leva até ela; carta em foco abre no Álbum; porta abre;
  toque no celular em pé (390 × 844) e deitado (844 × 390).
- **Portas abertas:** shoji, ofuda, lua, jharokha e capiz abertas, com as cartas vizinhas.
- **Transição de foco** com movimento normal.
- **Trechos e painéis:** trechos desmontados e recriados; Álbum e Câmera e volta à casa; cache de
  trechos ≤ 4.
- **Escopo:** `.carta` fora da parede sem afastamento.

**Evidências:**
- `tests/artifacts/etapa10.3-casa/` (local, ignorada pelo Git): vídeos `antes-x-depois-firefox.webm`
  e `antes-x-depois-chromium.webm` (cores reais, em movimento, com as portas abrindo; esquerda = antes),
  capturas e a sonda com os scripts. Ver o `LEIA-ME.txt` da pasta.
- `tests/artifacts/diagnostico/casa-quadros/`: rodadas `antes-etapa103-comportamento` (falha) e
  `etapa103-final2`.
- `tests/artifacts/diagnostico/apresentacao/`: falhas `etapa103`, `etapa103-r1`, `etapa103-r2` e
  `antes-etapa103`.

**Limitações:**
- **Navegadores:** só headless, com GPU real. O Firefox automatizado não renderiza exatamente como o
  aberto na tela.
- **Não testados:** celular e tablet físicos, Safari e Firefox para Android. O toque e as telas de
  celular foram emulados no Chromium.
- A carta que entra em foco ainda avança 170 px. Uma lanterna pendurada ou uma planta no meio do
  corredor pode legitimamente ficar à frente de uma carta.
- A placa de ala continua com a parte de baixo atrás da primeira carta da ala, como já era no Chromium.
  Agora isso acontece também no Firefox, de forma estável.

**Para levar à `new-implements`** (só a casa, sem nada da apresentação):
- `public/casa/css/estilo.css`: as regras de "Etapa 10.3" (afastamento e foco, ponteiro dos filhos do
  quadro, folha aberta, ficha);
- `public/casa/js/decor.js`: `PORTAS` e a constante `SALA`;
- `public/casa/js/gore.js`: `profPorta`, `dShoji` e `dOfuda`;
- `public/casa/js/corredor.js`: `alvoEm` e o clique;
- `tests/casa-quadros-browser.mjs`: para a `new-implements`, ele precisa de um build com a casa (o atual
  usa o da apresentação).

## Etapa 10.2 — título da câmera sem encobrir a carta na revelação (05/12/2026)

Sem commit, na branch `modo-teste` (mesma pasta e base da 10.1: commit `507fefe` + alterações da
10.1, preservadas). Backend, banco, raridades, QR, `IMPRESSAO/` e o modelo do baú sem mudança.

**Medição antes de corrigir** (build da apresentação, câmera simulada; sonda que mede, a cada quadro,
a área do texto de cada elemento do HUD sobre a carta projetada). O título "O ritual de descoberta"
fica dentro da área útil da 10.1 (abaixo da linha de cima), então não era só 320 × 568:

| Composição | Título sobre a carta |
| --- | --- |
| Celular em pé (320 × 568 a 412 × 915) | ~1,2 s por abertura |
| Celular deitado (568 × 320, 740 × 360, 844 × 390) | a revelação inteira |
| 768 × 1024 e 1024 × 768 | ~1,2 s |
| 1366 × 768, QR à esquerda | ~1,2 s; QR no centro: 10 quadros, de passagem |
| 1600 × 600 e 1920 × 1080 | não |

Uma regra só de largura (CSS) deixaria casos de fora ou esconderia o título sem necessidade em tela
larga. Por isso a decisão usa a composição real.

**Correção:**
- `public/ra-leitor.js` (bloco "Título durante a revelação (etapa 10.2)"): ao abrir o baú (antes de
  a carta aparecer, aos 360 ms) e quando a tela muda de tamanho ou gira durante a abertura,
  compara a coluna que a carta pode ocupar com o retângulo do texto do título. A coluna considera o
  fim da trajetória projetado, a altura da área útil da 10.1 × a proporção da carta, mais uma folga
  para a subida. Se elas se cruzam, `#hud` recebe `data-titulo="recolhido"`. Reaproveita
  `medirAreaUtil()` e os vetores da 10.1; nenhum trabalho por quadro, temporizador ou biblioteca.
- O atributo sai ao mostrar a carta, reiniciar a coleção, suspender (aba oculta, câmera parada,
  sessão perdida) e destruir (fechar a câmera, sair, trocar de conta). Um erro no pedido do sorteio
  acontece antes da abertura, e o título nem chega a sair.
- `public/ra.css`: `#hud[data-titulo="recolhido"] h1 { opacity:0 }`. Some de uma vez e volta com um
  esmaecer de 0,18 s (instantâneo com movimento reduzido). Só opacidade: o layout e a área útil
  não mudam (sem saltos nem nova medição), e o título continua na árvore de acessibilidade (não é
  focável). O cabeçalho, FECHAR CÂMERA/INÍCIO, `#status` (`role=status`), o contador e os botões
  continuam visíveis.
- A carta mantém exatamente o tamanho e a posição da 10.1 (mesmos números finais medidos antes e
  depois nas 16 composições).
- **Defeito anterior encontrado pela regressão nova e corrigido:** se a câmera era suspensa no meio
  da revelação (aba em segundo plano), `suspender()` cancelava a abertura mas deixava a carta 3D
  visível; ao voltar, ela ficava parada sobre o baú. Agora sai da cena. A abertura pendente continua
  recuperável pela mesma chave, como antes: nada de novo sorteio.

**Testes ajustados:** `tests/enquadramento-carta-browser.mjs` mede, em cada quadro, o estado visual
efetivo do título (opacidade acumulada, `visibility`, `display`) e a área do texto dele sobre a
carta; `tests/ra-browser.mjs` confere o título no site normal; `tests/api-ra.test.mjs`: o elemento
falso ganhou `dataset`.

| Execução (em sequência; build normal temporário no rascunho, servido na 5185; API e PostgreSQL descartáveis em 8001/55433; `dist/` e a 5175 intocados) | Resultado |
| --- | --- |
| `tests/enquadramento-carta-browser.mjs` com o código anterior (10.1) | **falhou**: 1366 × 768, QR grande, título visível sobre a carta aos 795 ms |
| mesma suíte com a correção, rodadas 1 a 4 | falharam por erros do próprio teste (amostras filtradas pelo tamanho da página em vez do iframe; giro cedo/tarde demais), corrigidos; e a rodada 4 achou o defeito de suspensão acima |
| rodadas 5 e `final` | **14/14** cada |
| `npm test` | 60/60 |
| `tests/apresentacao-browser.mjs` | 1ª rodada: **falhou** em "um clique = uma face" no **Álbum** (React; a câmera não está na página nesse ponto, e nada do Álbum mudou); 2ª e 3ª rodadas: **22/22** cada. Tratada como intermitente; evidências em `tests/artifacts/diagnostico/apresentacao/2026-12-05T14-45-13-938Z-retapa102-p53533/` |
| Site normal: `ra-browser` (com a checagem do título) 13, `visual` (computador e celular emulado), `inclinacao` 9, `escape-paineis` 3 | todas passaram |
| Custo (10 aberturas, antes × depois) | equivalente; ver [DESEMPENHO.md](DESEMPENHO.md#etapa-102-05122026-título-recolhido-na-revelação) |

A regressão (14 verificações) agora cobre:
- **Composições:** 1366 × 768, 1600 × 600, 1920 × 1080, 1024 × 768, 320 × 568, 360 × 640,
  740 × 360 e 568 × 320. O título é recolhido onde a carta termina sobre ele e **mantido** em
  1600 × 600 e 1920 × 1080.
- **Antes e depois:** título visível antes de abrir e depois de terminar, inclusive na abertura
  seguinte (NOVO BAÚ).
- **Giros no meio da subida:** retrato ↔ paisagem num celular, e retrato (390 × 844) → computador
  (1920 × 1080). Neste, o título volta no primeiro quadro.
- **Movimento reduzido** em 320 × 568 e 1366 × 768.
- **Interrupções no meio da animação:** reiniciar, suspender/retomar e fechar/reabrir a câmera. O
  título é restaurado, nenhuma carta antiga reaparece e a abertura seguinte funciona.

**Evidências** (pastas locais ignoradas pelo Git):
- `tests/artifacts/etapa10.2-titulo/`: capturas do meio da subida em 16 composições, antes e
  depois, com `sonda.json` de cada lado; a sonda usada (`sonda.mjs`); a captura do site normal em
  390 × 844 (`site-normal-390x844-revelacao.png`).
- `tests/artifacts/diagnostico/enquadramento-carta/`: rodadas `antes-etapa102` (falha),
  `etapa102-4` (falha da suspensão) e `etapa102-final`.

**Limitações:**
- A frase de estado (`#status`, "O baú foi aberto…") e o contador ("1 / 60 REGISTROS…") continuam
  sobre a carta em celular em pé (~1,2 s). São informação da câmera e foram mantidos de propósito.
  A dica de baixo e o eyebrow só cruzam a carta de passagem (150–300 ms).
- A decisão usa a posição do QR ao abrir o baú (e a cada giro). Se a câmera se mover muito durante
  os 1,75 s, numa tela larga a carta pode passar pelo título.
- Em celular deitado (568 × 320, 740 × 360) a carta continua pequena (≈ 80 × 110 px), porque a
  área útil da 10.1 é baixa. Isso não mudou nesta etapa.
- **Não testado:** celular e câmera físicos, Firefox, Safari e leitor de tela. O toque e o giro
  foram emulados no Chromium.

**Para levar à `new-implements`** (junto com a 10.1, sem nada da apresentação):
- em `public/ra-leitor.js`: o bloco "Título durante a revelação (etapa 10.2)"; `avaliarTitulo()`
  no clique de ABRIR BAÚ e no `resize`; `marcarTitulo(false)` em `showReward`, `fecharRecompensa`,
  `suspender` e `destruir`; `card3d.visible = false` em `suspender`;
- em `public/ra.css`: as duas regras do `#hud h1`;
- os ajustes de `tests/api-ra.test.mjs` e `tests/ra-browser.mjs`.

## Etapa 10.1 — carta inteira na tela durante a revelação (05/12/2026)

Sem commit, na branch `modo-teste` (pasta movida pelo usuário para
`/home/tiagopa/bau-das-lendas/modo-teste/Bau-das-Lendas`; base: commit `507fefe`). Backend, banco,
raridades, QR e `IMPRESSAO/` sem mudança. Blender não foi usado (o problema não está no `bau.glb`).

**Reprodução (antes de corrigir):** build da apresentação, câmera simulada, tela 1366 × 768 (canvas
1366 × 680 CSS), vídeo 1280 × 720 (cobrindo a tela), QR de 700 px desenhado em (290, 10) no vídeo,
movimento normal. A regressão nova (`tests/enquadramento-carta-browser.mjs`) falhou: aos **621 ms** da
abertura a carta já estava **28 px acima do topo** da tela, e no fim da subida tinha saído inteira.
Evidências: `tests/artifacts/diagnostico/enquadramento-carta/<…>-rantes-correcao-<pid>/` e
`tests/artifacts/etapa10.1-enquadramento/` (capturas e vídeo "antes").

**Causa:**
- A carta 3D é filha do grupo do QR e seguia uma trajetória fixa em unidades do QR (largura do QR = 1):
  0,73 acima do centro, 1,02 mais perto da câmera e escala 1,21.
- Com o QR grande na tela (ou a câmera perto dele), uma unidade vale centenas de pixels, e a carta
  passa da borda de cima. Nada considerava a área visível.
- O painel HTML da carta (que aparece depois) não tinha o problema: ele já cabia na tela em todos os
  cenários medidos.

**Correção** (`public/ra-leitor.js`, só durante a abertura):
- Depois da trajetória original, os quatro cantos da carta são projetados com a câmera da cena e o
  tamanho CSS do canvas. Se a carta não cabe, ela é reduzida proporcionalmente e deslocada no plano da
  câmera, na profundidade em que está (duas passadas, por causa da perspectiva).
- A região permitida vai da tela inteira, no começo da subida (a carta continua saindo do baú), até a
  área útil ao terminar: abaixo da linha de cima da câmera e acima dos controles de baixo, com margem.
- Profundidade mínima: a carta nunca fica atrás da câmera.
- A área é medida no DOM só ao abrir o baú e quando a janela muda de tamanho ou orientação (inclusive
  no meio da animação).
- Com movimento reduzido, a carta aparece direto na posição final enquadrada.
- O halo acompanha a carta corrigida; o brilho da abertura continua no baú. O tempo da revelação
  não mudou.
- Um erro no enquadramento é capturado e a revelação continua.

**Testes ajustados:** `api-ra.test.mjs` (o THREE falso ganhou `Vector3`); `scripts/medir-entrada-bau.mjs`
aceita `DIST` para comparar builds.

| Execução (em sequência; build normal temporário na 5185, fora do `dist/`; API/PostgreSQL descartáveis em 8001/55433) | Resultado |
| --- | --- |
| `tests/enquadramento-carta-browser.mjs` com o código anterior | **falhou** (reprodução acima) |
| mesma suíte com a correção, rodada `depois-1` | **falhou** no próprio teste: com movimento reduzido a sequência dura ~0,6 s e o teste esperava amostras depois de 1,5 s; a espera foi corrigida |
| rodadas `depois-2` e `final` | 7/7 cada: 1366 × 768 (QR grande, pequeno, médio na borda esquerda, grande perto do topo), 1600 × 600 (grande, médio na borda direita), 320 × 568 (grande, pequeno), 360 × 640 (grande, médio perto de baixo), 740 × 360 (grande, médio); redimensionar 1366×768 ↔ 768×1024 no meio da subida; movimento reduzido. Cada abertura: carta dentro da tela em todos os quadros, inteira na área útil ao terminar, proporção mantida, sem saltos, painel HTML na tela, recursos 3D constantes |
| `npm test` | 60/60 |
| `tests/apresentacao-browser.mjs` (reinício durante a animação, luz, várias aberturas, toque) | 22/22 |
| Site normal: `ra-browser` 13, `visual` (desktop e celular emulado), `inclinacao` 9, `escape-paineis` 3 | todas passaram |
| Custo (10 aberturas, antes × depois) | equivalente; ver [DESEMPENHO.md](DESEMPENHO.md#etapa-101-05122026-carta-enquadrada-na-revelação) |

**Limitações:**
- Na tela de 320 × 568, o título da câmera ("O ritual de descoberta") é desenhado por cima da carta
  durante a subida (≈1,4 s), até o painel da carta cobrir a tela. É texto, não controle; excluí-lo da
  área útil deixaria só ~100 px de altura. **Resolvido na etapa 10.2** (título recolhido durante a
  revelação, sem reduzir a carta).
- QR tão grande que sai do vídeo não é lido. Os cenários cobrem até 700 px num vídeo de 720.
- **Não testado:** celular e câmera físicos, Firefox e Safari.

**Para levar à `new-implements` (só esta correção visual, sem nada da apresentação):** em
`public/ra-leitor.js`:
- o bloco "Enquadramento da carta na revelação (etapa 10.1)", logo após a criação de `card3d`
  (incluindo `__bauCena`);
- no `quadro()`, a linha `const t=reducedMotion()?1:…` e a chamada `enquadrarCarta(t)`;
- no clique de ABRIR BAÚ, `enq.suja=true`;
- junto, o ajuste de `tests/api-ra.test.mjs`.

Depende da luz da etapa 10 (`brilho`) apenas porque o halo copia a posição da carta: se a etapa 10
não for levada junto, ignore as linhas do halo. `tests/enquadramento-carta-browser.mjs` roda no
build da apresentação; para a `new-implements`, a mesma medição precisaria de uma conta de teste.

## Etapa 10 — entrada ritual, carta por toque e luz do baú (05/12/2026)

Sem commit, na branch `modo-teste`. Backend, banco, raridades, QR e `IMPRESSAO/` não mudaram (o
SHA-256 dos quatro arquivos de impressão é o mesmo). **Blender não foi usado:** o baú (`bau.glb`)
não precisou de geometria nem de animação nova; a luz é feita no Three.js já carregado.

- **Entrada:**
  - pentagrama gasto no piso e sangue antigo nas paredes, numa camada SVG estática gerada por
    `scripts/gerar-entrada-ritual.mjs`, com a perspectiva da própria imagem (horizonte e distância
    focal estimados pelas linhas das paredes e dos trilhos), em versões de paisagem e retrato;
  - os castiçais foram trocados por duas lanternas de parede em SVG (espelho, braço curvo, gaiola
    ornamentada, cobertura, ponta, vela);
  - no retrato, as paredes laterais ficam fora da imagem, então lanternas e marcas vão na parede do
    fundo, ao lado do portal;
  - tudo é decorativo: sem clique, sem foco, `aria-hidden`.
- **Carta:**
  - no Álbum, o botão "Virar carta" saiu; tocar ou clicar na carta vira uma face (as 3 faces
    continuam);
  - a legenda "Toque/Clique na carta para virar" é o botão acessível (Enter/Espaço, foco visível);
  - a regra de toque intencional fica em `public/toque-carta.js`, usada também pela carta revelada
    na câmera (o GIRAR CARTA continua);
  - Escape fecha a carta e depois o Álbum.
- **Luz:** brilho quente na abertura do baú e halo atrás da carta que sobe. São dois sprites
  aditivos no grupo do QR, com uma textura criada uma vez; apagados ao revelar, reiniciar,
  suspender ou fechar. Com movimento reduzido, brilho fraco e fixo; aparelho modesto, só o brilho.
  Se a luz falhar, a revelação segue sem ela (visto no teste do Node, onde o canvas falso não tem
  gradiente).
- **Testes antigos ajustados:** `navegacao`, `inclinacao`, `visual` e `assets` usavam o antigo
  "Virar carta" e passaram a usar a legenda acessível; `navegacao` conta as chamas das lanternas.
  Em `api-ra.test.mjs`, a sandbox recebe `toqueParaVirar`. `apresentacao.test.mjs` aceita
  `BAU_DIST_NORMAL` (build normal fora de `dist/`).

| Execução (em sequência; build normal temporário no rascunho, servido na 5185, para não substituir o `dist/` do seu servidor na 5175; API e PostgreSQL descartáveis em 8001/55433) | Resultado |
| --- | --- |
| `npm test` (`BAU_DIST_NORMAL` = build normal temporário) | 60/60 |
| `tests/apresentacao-browser.mjs`, preliminar 1 | **falhou** no próprio teste: `focus()` programático não ativa `:focus-visible`; corrigido para chegar à legenda por Tab |
| mesma suíte, preliminar 2 | 22/22 |
| `tests/apresentacao-browser.mjs`, rodadas `etapa10-1`, `etapa10-2` e `etapa10-3`, consecutivas e sem novas tentativas | 22/22 cada |
| `npm run test:diagnostico` (falha controlada) | saída 1 com evidências (esperado) |
| `tests/escape-paineis-browser.mjs` (novo; Álbum, conta e QR no build normal) | 3/3 |
| Site normal: navegação 15, inclinação 9, câmera 13 (repetida no build final: 13), visual, assets, interface, contas 5, site normal × apresentação 4 | todas passaram |
| QR (`--verificar`) | ok, arquivos inalterados |

Capturas antes/depois, medições e um vídeo curto da revelação e da virada (`revelacao-e-virada.webm`)
estão em `tests/artifacts/etapa10-visual/` (local, ignorado pelo Git). Desempenho:
[DESEMPENHO.md](DESEMPENHO.md#etapa-10-05122026-entrada-ritual-carta-por-toque-e-luz-do-baú).

**Não executado:** celular e câmera físicos, Firefox, Safari e leitor de tela; toque real (o toque
foi emulado no Chromium).

## Etapa 9.1 — diagnóstico dos testes, origem do teste de contas e aviso da apresentação (05/12/2026)

Sem commit, na branch `modo-teste` (não trocada). Backend, banco, raridades e `IMPRESSAO/` sem
mudança (os quatro arquivos de impressão têm o mesmo SHA-256 e o mesmo tamanho de antes).

**1. Falha isolada da suíte da apresentação (etapa 9).**

- **Falha histórica:** não reproduzida; **causa não identificada.** A 1ª execução da etapa 9
  falhou sem registro da etapa nem do erro, enquanto a regressão pesada rodava em paralelo.
- **Instrumentação nova** (`tests/diagnostico.mjs`, usada em `tests/apresentacao-browser.mjs`):
  - etapas nomeadas com início, fim e duração, última ação e última verificação;
  - build, origem, porta, navegador e carga do sistema;
  - erros de console, `pageerror`, requisições que falharam e respostas HTTP ≥ 400;
  - trace do Playwright de cada contexto (iniciado antes das ações e gravado antes de fechar,
    inclusive numa exceção) e, na falha, captura de tela e estado de cada página e iframe;
  - uma pasta por execução: `tests/artifacts/diagnostico/<suite>/<data-hora>-r<rodada>-p<pid>/`,
    ignorada pelo Git e nunca sobrescrita;
  - a falha original é preservada e a saída é 1, mesmo que a captura ou o fechamento do
    navegador falhem;
  - fila: as suítes instrumentadas esperam a outra terminar, para não disputar a GPU.
- **Pontos frágeis encontrados no teste e corrigidos.** Nenhum foi comprovado como a causa histórica.
  - Depois de "Reiniciar" durante a animação, o teste lia o estado da câmera na hora, mas o aviso
    chega por `postMessage` (assíncrono). Agora espera a condição.
  - O quadro da câmera era procurado pela URL num laço que podia seguir com `undefined`. Agora usa
    o `contentFrame` do próprio iframe.
  - Duas pausas fixas para afirmar "nada aconteceu" foram trocadas por uma ida e volta de mensagem
    (a ordem das mensagens garante que as anteriores já foram tratadas).
  - Resta uma janela fixa de 2,5 s, maior que a animação de 1,75 s, para provar que a carta não
    aparece depois do reinício.
- **Defeito do site encontrado pela suíte nova (reproduzido e corrigido):** com o Álbum aberto
  (`?album=1`), o Escape que fecha o aviso também fechava o livro. O Álbum escuta Escape na
  janela, na fase de captura. Agora o Álbum, o painel da conta e o QR ignoram o Escape que vem de
  dentro de um `<dialog>` nativo. A regressão está na etapa `aviso-inicial`: outra aba em
  `?album=1`, aviso fechado com Escape, livro aberto.

**2. Teste de contas preso a `localhost:5175`.**

- **Correção:** `tests/contas-browser.mjs` usava uma regex com `localhost:5175`. Agora valida o
  link com `tests/link-redefinicao.mjs`, que analisa o link com `URL` e exige a origem de
  `BAU_TEST_ORIGIN` (padrão `http://localhost:5175`), o caminho `/`, `?redefinir` e o token de
  43 caracteres no fragmento.
- **Configuração necessária:** a API de teste deve ter `PUBLIC_ORIGIN` e `ALLOWED_ORIGINS` iguais
  a essa origem.
- **Teste no Node** (`tests/link-redefinicao.test.mjs`): aceita 5175, 5185 e HTTPS; recusa porta,
  host ou esquema diferentes, caminho errado, token malformado e credenciais na URL.

**3. Aviso ao abrir a apresentação:**

- diálogo "Modo de testes do Baú das Lendas" (`<dialog>` modal, só no build da apresentação);
- estado só em memória: não volta ao navegar, volta ao atualizar ou abrir outra aba;
- não liga a câmera nem sorteia;
- mensagem própria no terminal do `npm run apresentar`. Ver [MODO-APRESENTACAO.md](MODO-APRESENTACAO.md#aviso-ao-abrir).

| Execução (em sequência; site normal e API descartáveis em 5185/8001, PostgreSQL em 55433; a 5175 do usuário não foi usada) | Resultado |
| --- | --- |
| `npm run build` e `npm run build:apresentacao` | ok; o aviso não existe no pacote normal |
| `npm test` (inclui os testes novos do link) | 59/59 |
| `tests/apresentacao-browser.mjs`, execução preliminar | **falhou**: etapa `aviso-inicial` (defeito do Escape acima, comprovado pelas evidências salvas) |
| mesma suíte depois da correção, execução preliminar 2 | 19/19 |
| `npm run test:diagnostico` (falha controlada na etapa `abertura`) | saída 1; relatório "falha controlada"; trace, captura e estado salvos (verificação intencional, não é falha do site) |
| `tests/apresentacao-browser.mjs`, rodadas `final-1`, `final-2` e `final-3`, consecutivas e sem novas tentativas | 19/19 cada (52 s, 51 s, 49 s; sem `pageerror`; os erros de console e o 500 são só os do cenário proposital do jsQR) |
| `tests/contas-browser.mjs`, **arquivo real**, `BAU_TEST_ORIGIN=http://localhost:5185` | 5/5 |
| Link de redefinição com `Host` e `X-Forwarded-Host` forjados | usa `PUBLIC_ORIGIN` (`http://localhost:5185`) |
| `tests/apresentacao-normal-browser.mjs` (5185) | 4/4 (sem aviso no site normal) |
| `scripts/gerar-qr-apresentacao.mjs --verificar` | ok, arquivos inalterados |
| `npm run apresentar`: mensagem no terminal e Ctrl+C no próprio grupo de processos | ok |

**Não executado:**
- as demais suítes de navegador do site normal. A mudança do Escape no Álbum, no painel da conta e
  no QR do site normal só foi exercitada indiretamente: `contas-browser` passou, mas não há teste
  dedicado ao Escape desses painéis nesta rodada;
- Firefox, Safari, leitor de tela e câmera física. As telas pequenas foram emuladas no Chromium.

## Etapa 9 — modo de apresentação (05/12/2026)

Sem commit, na cópia local (branch `modo-teste`, mesmo commit `de69037` da `new-implements`;
nenhuma branch foi criada ou trocada). O modo de testes com vários baús, antes **adiado**,
foi autorizado e implementado como **modo de apresentação**: um build separado, sem conta,
sem API e sem banco, com a coleção só na memória da aba. Guia completo:
[MODO-APRESENTACAO.md](MODO-APRESENTACAO.md).

- **Uso:** `npm run apresentar` → http://localhost:5176. QR para imprimir:
  `IMPRESSAO/QR-APRESENTACAO-A4.pdf` (PNG, SVG e LEIA-ME na mesma pasta).
- **Separação:** `vite build --mode apresentacao` → `dist-apresentacao/`. O `public/modo.js`
  só vira `true` nesse build (plugin no `vite.config.ts`), e a câmera da apresentação
  (`apresentacao/estatico/`) só existe nele. O preview responde 404 a `/api`. No build normal,
  os ramos da apresentação não entram no pacote (conferido).
- **Memória:** a câmera abre num iframe da mesma origem dentro da página principal, que guarda
  a coleção. A troca de dados é por `postMessage`, com origem, janela e formato conferidos e
  rodada para descartar respostas atrasadas.
- **Sorteio:** o mesmo do servidor (75/20/5, uniforme na categoria, sem repetidas), em
  `src/apresentacao/colecao-temporaria.js`. Uma carta por toque válido (chave por toque).
- **Backend:** não foi alterado. Não há bypass da cota, e o servidor continua exigindo conta,
  QR da conta e uma carta por dia.

| Verificação (05/12/2026) | Resultado |
| --- | --- |
| `npm test` (inclui sorteio 75/20/5 com aleatoriedade controlada, reinício, os dois builds e o QR) | 54/54 |
| `npm run test:qr-apresentacao`: PNG e SVG renderizados no Chromium, PDF rasterizado por `pdftoppm` e Ghostscript a 100 e 300 dpi, símbolo de 80 mm, margem livre, regeneração idêntica | 8/8 |
| `npm run test:apresentacao`: build, `/api` bloqueada, cookie de conta presente, câmera injetada com o PNG impresso | 4 execuções: a 1ª **falhou** (rodando em paralelo com a regressão pesada; a etapa e o erro não foram registrados); as 3 seguintes passaram (19/19 cada). Ver etapa 9.1: falha histórica não reproduzida, causa não identificada |
| `tests/apresentacao-normal-browser.mjs`: site normal + API e banco descartáveis | 4/4 |
| `npm run apresentar`: porta ocupada (avisa e para, nada encerrado) e Ctrl+C (encerra só o próprio servidor) | ok |
| Regressão do site normal (build + API de testes na 5185/8001, PostgreSQL descartável criado por 01→02→04→03): navegação, inclinação, RA, interface, world-integration, cartas oficiais, assets, integração, visual, segurança, contas e `test:proxy` | 10 passaram na 1ª execução; **world-integration falhou** (rodando em paralelo com a suíte da apresentação) e passou repetido sozinho — causa não comprovada; **contas falhou** por esperar `localhost:5175` fixo no link e passou numa cópia reescrita em memória (isso não vale como aprovação do arquivo; corrigido e executado de verdade na etapa 9.1) |

**Não executado:** testes do backend (backend não alterado); celular e câmera **físicos**
(roteiro manual em MODO-APRESENTACAO.md); Firefox e Safari.

## Etapa 8.1 — ordem das travas na recuperação de senha (04/12/2026, noite)

Branch `new-implements`, sobre o commit `de7c839`, sem commit. Atende ao item 1 da
revisão de publicação.

**Problema (reproduzido):** `concluir_recuperacao` travava o pedido de recuperação e depois a
conta; troca de senha, emissão de outro link e exclusão travam a conta e depois os pedidos →
impasse do PostgreSQL (`40P01`), resposta 503. **Correção:** ordem única "conta primeiro":
a recuperação lê o pedido sem trava, trava a conta e só então consome o token reconferindo
validade, dono e uso; "sair de todos os aparelhos" também passa a travar a conta; a limpeza usa
`FOR UPDATE SKIP LOCKED` e nunca espera. Detalhes:
[CONTAS-E-PRIVACIDADE.md](CONTAS-E-PRIVACIDADE.md#ordem-das-travas-correção-de-04122026-após-a-revisão-do-commit-de7c839).

**Arquivos:** `backend/app/services/contas.py`, `backend/app/routers/auth.py` (`logout-all`),
`backend/app/limpeza.py`, `backend/tests/test_contas.py` (8 testes novos), CONTAS-E-PRIVACIDADE,
SEGURANCA, este arquivo. Sem mudança de banco (continua na revisão 0002) nem de interface.

| Comando (PostgreSQL 18 descartável em 127.0.0.1:55433) | Resultado |
| --- | --- |
| 8 testes novos com o código do `de7c839` (mutação) | 4 falham: 3 × 503 por impasse (`deadlock detected` ×3 no log do PostgreSQL) e a limpeza presa na trava |
| 8 testes novos com a correção | 8 passaram |
| `pytest -q` (PostgreSQL), 2 rodadas | 144 passaram, 13 ignorados (variantes SQLite dos testes só-PostgreSQL); nenhum impasse novo no log |
| `pytest -q` (SQLite) | 71 passaram, 86 ignorados |
| `node tests/contas-browser.mjs` (build + API de teste, banco criado por 00→01→02→04→03), 2 rodadas | 5/5 cada |
| `npm run test:proxy`; `npm test`; `npm run build` | 9 verificações; 36/36; ok |

**Não executado:** as outras suítes de navegador (o front não mudou); o fluxo no seu banco.
**Ação sua:** nenhuma no banco. Basta reiniciar a API.

## Etapa 8 — contas e privacidade (04/12/2026, noite)

Branch local `new-implements` (base: commit `9a100d5` + etapa 7 ainda sem commit), sem commit.
Fluxos, rotas, e-mail, retenção e roteiro manual: **[CONTAS-E-PRIVACIDADE.md](CONTAS-E-PRIVACIDADE.md)**.

**Implementado (código local, testado):** alterar senha; sair de todos os aparelhos; esqueci
minha senha + tela de nova senha (token de uso único, 30 min, só o SHA-256 no banco, link da
origem configurada, token no fragmento); caixa de saída local de e-mails (desenvolvimento) e
adaptador SMTP com TLS verificado (produção); baixar meus dados (JSON); excluir minha conta;
reconferência da senha no login (corrida com troca/exclusão); a tela limpa a conta ao perceber
sessão revogada (401 ou volta à aba, sem polling contínuo); aviso de privacidade
(`/privacidade.html`); fontes locais (sem Google Fonts; CSP sem origens externas); comando de
limpeza `python -m app.limpeza`; `/api/health` exige o banco na revisão 0002; 429 do proxy
(HTML, `Retry-After` em data) tratado no cliente. Documentação do nginx completada
(`limit_req_zone` no `http`, `limit_req_status 429`, limite só nas rotas de autenticação,
resposta JSON com `Retry-After`).

**Não configurado (serviço externo):** e-mail real (SMTP) — sem ele, em produção, a recuperação
fica indisponível (503 uniforme). **Pendente de você:** dados administrativos do aviso de
privacidade (responsável, contato, base legal, hospedagem, retenção de backups/logs, provedor
de e-mail).

**Banco:** nova migration `0002_contas_privacidade` (tabela `password_resets`; as tabelas da
0001 não mudam) e `database/04_contas_privacidade.sql` equivalente para o pgAdmin.

**Arquivos novos:** `backend/alembic/versions/0002_contas_privacidade.py`,
`backend/app/services/{contas,email}.py`, `backend/app/routers/conta.py`, `backend/app/limpeza.py`,
`backend/tests/{test_contas,test_email}.py`, `database/04_contas_privacidade.sql`,
`public/privacidade.html`, `public/fontes/` (19 WOFF2, 2 CSS, 6 licenças),
`tests/contas-browser.mjs`, `docs/CONTAS-E-PRIVACIDADE.md`, `docs/FONTES-LOCAIS.md`.
**Alterados:** `backend/app/{main.py,models,schemas,core/config.py,core/rate_limit.py,db/session.py,routers/auth.py,services/collection.py}`,
`backend/tests/{conftest,test_database_sql,test_seguranca}.py`, `backend/.env.example`,
`database/{01_estrutura,03_validacao}.sql`, `src/{App,Conta}.tsx`, `src/style.css`,
`index.html`, `public/{api.js,ra.html}`, `public/casa/{index,cartas}.html`, `vite.config.ts`,
`scripts/iniciar-local.{sh,ps1}` (mensagem de banco desatualizado), `tests/{api-ra,database-sql}.test.mjs`,
`package.json` (`test:contas`), `.gitignore` (`backend/var/`), READMEs, SEGURANCA, este arquivo.

**Comandos executados** (venv temporária; PostgreSQL 18 descartável em 127.0.0.1:55433 com o
banco criado do zero pelos SQLs 00 → 01 → 02 → 04 → 03; API de teste na 8001 por
`python -m app.servidor` com `EMAIL_BACKEND=local` numa pasta temporária; build servido em
5175; seu `.env`, seu banco e a porta 8000 não usados; nenhuma mensagem enviada a pessoas):

| Comando | Resultado |
| --- | --- |
| SQLs `00 → 01 → 02 → 04 → 03` num banco novo (PostgreSQL 18 descartável) | 01 registra `0001`; 04 → `0002`; tabelas de `bau_app`; 03: 21 linhas, todas OK/INFO; repetir 01 e 04 não muda nada |
| `pytest -q` (SQLite) | 71 passaram, 70 ignorados (variantes que exigem PostgreSQL) |
| `TEST_DATABASE_URL=… pytest -q` (PostgreSQL) | 136 passaram, 5 ignorados (variantes SQLite dos testes de concorrência) |
| ↳ `test_database_sql.py` | 01+02+04 idêntico ao Alembic `0002`; banco `0001` com conta/carta/sorteio/sessão → 04 sem perdas, repetível; recusas sem gravar |
| ↳ `test_contas.py` (21 casos × 2 bancos) | troca, sair de todos, recuperação (genérica, expirada, reutilizada, substituída), origem do link com `Host` malicioso, envio indisponível/falho, limites, exportação sem segredos, exclusão isolada e com rollback, limpeza, banco indisponível, `/api/health` com revisão antiga, caixa 0700/0600 |
| ↳ concorrência (PostgreSQL) | duas conclusões do mesmo link: só uma vence (3 rodadas); login × troca de senha: 401, nenhuma sessão; exclusão × sorteio e login: 401, nenhum órfão. **Mutação conferida:** sem a trava/reconferência, os 3 testes falham |
| ↳ `test_email.py` (SMTP falso local, certificado gerado na hora) | STARTTLS e TLS direto com autenticação; certificado não confiável, servidor sem STARTTLS, senha errada e timeout viram falha sem enviar; recuperação de ponta a ponta |
| `npm test` | 36/36 (inclui 429 do proxy em HTML e `Retry-After` em data) |
| `npm run build` | ok |
| `node tests/contas-browser.mjs` (2 rodadas) | 5/5 cada: fontes locais sem requisição externa; troca de senha pelo teclado em 360 px; outro aparelho e câmera perdem a sessão; sair de todos; recuperação pela caixa local com token fora do endereço; exportação e exclusão |
| `node tests/{seguranca,navegacao,ra}-browser.mjs` | segurança 5, navegação 15, câmera 13 |
| `node tests/interface-browser.mjs` | aprovado nos 6 tamanhos (antes do ajuste final do `api.js`) |
| `tests/backend-http-smoke.mjs`; `npm run test:proxy` | aprovado; 9 verificações |
| log da API de teste | nenhum e-mail, token ou senha |

**Não executado:** e-mail real (só caixa local e SMTP falso); `iniciar-local.sh` completo
(exige o seu `.env`/banco: o trecho novo passou só em `bash -n`); `iniciar-local.ps1` (sem
Windows aqui); `alembic upgrade head` e o `04` no **seu** banco; suítes de navegador não ligadas
a contas além das listadas (world-integration, cards-official, assets, visual, inclinacao etc.);
Firefox/Safari; leitores de tela; aparelhos físicos (câmera do celular simulada não é teste físico).

**Ação sua, nesta ordem:** (1) backup do banco no pgAdmin; (2) Query Tool em `bau_das_lendas`
→ `database/04_contas_privacidade.sql`; (3) `03_validacao.sql` (todas OK); (4) reiniciar por
`bash scripts/iniciar-local.sh`. Detalhes em [database/README.md](../database/README.md).

## Etapa 7 — origem do IP no limite de tentativas (04/12/2026)

Branch local `new-implements` (base: commit `9a100d5`), sem commit. Detalhes, topologias de
produção e tabela antes/depois: **[SEGURANCA.md](SEGURANCA.md#origem-do-ip-no-limite-de-tentativas-correção-de-04122026)**.

**Problema:** o Uvicorn (0.54, `proxy_headers` ligado e confiando em 127.0.0.1/::1 por padrão)
reescrevia o IP do cliente a partir do `X-Forwarded-For` repassado pelo proxy do Vite, antes da
verificação de `TRUSTED_PROXIES`; cadastros e logins com cabeçalhos falsos renovavam o limite
por IP (201, 201, 201 com limite 2). Limite por e-mail, autenticação e cota diária não afetados.

**Correção:** `python -m app.servidor` (Uvicorn sem interpretar cabeçalhos) em inicializadores e
comandos manuais; a API é a única que lê `X-Forwarded-For`, só de `TRUSTED_PROXIES` (padrão
vazio; `*`/`0.0.0.0/0`/`::/0` recusados), com normalização de IPv4/IPv6 e tratamento de
cadeias repetidas, longas e malformadas; o proxy do Vite (dev e preview) descarta os cabeçalhos
de encaminhamento do cliente e grava o endereço real; aviso no log se o IP parecer reescrito.
Limites, 429 e `Retry-After` inalterados.

**Arquivos:** `backend/app/servidor.py` (novo), `backend/app/core/rate_limit.py`,
`backend/app/core/config.py`, `vite.config.ts`, `scripts/iniciar-local.{sh,ps1}`,
`backend/.env.example`, `backend/tests/test_seguranca.py`, `tests/proxy-ip-http.mjs` (novo),
`package.json` (`npm run test:proxy`), README, backend/README, SEGURANCA, este arquivo e notas
nos registros históricos que citavam `uvicorn app.main:app` (CARTAS-INTEGRADAS,
AUDITORIA-FINAL, integracao, verificacao). Também `public/ra-leitor.js`: a suíte da câmera
expôs uma corrida antiga (a resposta da cota do dia sobrescrevia por um instante o "QR de teste
lido ✓"); o status agora não é apagado enquanto o QR de teste continua sendo lido.

**Comandos executados** (venv temporária; SQLite descartável na regressão HTTP; PostgreSQL 18
descartável em 127.0.0.1:55433 pelos SQLs de `database/`; API de teste na 8001 iniciada por
`python -m app.servidor`; seu `.env`, seu banco e a porta 8000 não usados):

| Comando | Resultado |
| --- | --- |
| `BAU_API_COMANDO=antigo node tests/proxy-ip-http.mjs` (antes da correção) | 4 cenários falham (201/201/201; 401/401/401) |
| `node tests/proxy-ip-http.mjs` (depois) | 9 verificações aprovadas |
| idem com `BAU_API_COMANDO=antigo` e Vite corrigido | acesso direto à API ainda falha → as duas camadas são necessárias |
| eco atrás do Vite (dev e preview) | só `x-forwarded-for: ::1` chega à API |
| `pytest -q` (SQLite / PostgreSQL) | 46 passaram, 42 ignorados / 86 passaram, 2 ignorados |
| `npm test` | 35/35 |
| `npm run build` | ok |
| `node tests/{seguranca,navegacao,ra}-browser.mjs`, `tests/backend-http-smoke.mjs` | segurança 5, navegação 15, câmera 13 (2 rodadas), smoke aprovado |

**Não executado:** `scripts/iniciar-local.ps1` (revisado, sem Windows aqui); o atalho
`iniciar-local.sh` completo (exige o seu `.env`/banco); demais suítes de navegador não ligadas à
autenticação (não mudaram nesta etapa); Firefox/Safari/aparelhos físicos.

**Ação sua:** nenhuma no banco. Basta reiniciar pelo inicializador (`bash scripts/iniciar-local.sh`).
Se você inicia a API à mão, troque `uvicorn app.main:app ...` por
`APP_ENV=development .venv/bin/python -m app.servidor --host 127.0.0.1 --port 8000` (pasta
`backend`). Mantenha `TRUSTED_PROXIES` vazio no uso local.

## Etapa 6 — segurança, uma carta por dia e raridades (01/12/2026)

Feito na branch local `new-implements` (sem criar/trocar branch, sem commit). Detalhes:
**[SEGURANCA.md](SEGURANCA.md)** e **[SORTEIO-E-RARIDADES.md](SORTEIO-E-RARIDADES.md)**.

**Implementado**

- Limite de tentativas de login (por IP e por e-mail) e cadastro (por IP): 429 + `Retry-After`,
  antes do hash da senha, contadores com expiração e teto de memória; `X-Forwarded-For` só de
  `TRUSTED_PROXIES`. O site mostra quando tentar de novo, sem reenviar.
- `APP_ENV`: o atalho local usa `development` se o `.env` não declarar; produção (padrão)
  recusa cookie inseguro/origens http; documentação da API só fora de produção (`/api/docs`).
- Cabeçalhos: CSP (com hash do importmap), `SAMEORIGIN`, `Permissions-Policy` (câmera só da
  origem, microfone desligado), `Referrer-Policy`, `nosniff`, COOP nas páginas (`vite.config.ts`);
  cabeçalhos próprios na API. Limite de corpo 16 KiB (413), inclusive sem `Content-Length`.
- `dnspython` 2.9.1 → 2.9.2 (só essa linha do lock).
- Quadros da casa: texto escapado e imagem restrita a `/casa/img/cartas/<nome>.jpg|png|webp`.
- **Uma carta por dia** (meia-noite de Brasília, configurável), 409 `daily_draw_limit` com
  `next_draw_at`, `GET /api/draws/status`, aviso na câmera; coleção completa sem registros vazios.
- **Raridades** (pesos 75/20/5 por categoria, normalizados quando uma acaba; carta uniforme na
  categoria; sem repetidas) em `public/raridades.json` com classificação **provisória** dos 60
  IDs (36/18/6); raridade gravada no snapshot do sorteio e exibida como texto no Álbum e na
  câmera.
- **Banco:** sem mudança de estrutura nem migration; nada a executar no pgAdmin.

**Arquivos alterados/criados:** `backend/app/core/{config,rate_limit}.py`,
`backend/app/main.py`, `backend/app/routers/{auth,game}.py`, `backend/app/services/{collection,
catalog,raridade}.py`, `backend/conta_teste.py`, `backend/requirements.lock.txt`,
`backend/.env.example`, `backend/tests/{conftest,test_game,test_demo,test_seguranca,test_sorteio}.py`,
`public/raridades.json`, `public/api.js`, `public/ra-leitor.js`, `public/ra.html`,
`public/casa/js/cartas.js`, `src/Conta.tsx`, `src/Album.tsx`, `vite.config.ts`, `package.json`,
`scripts/iniciar-local.{sh,ps1}`, `tests/{api-ra.test,ra-browser,assets-browser,visual-browser,
seguranca-browser}.mjs`, docs (README, LEIA-ME, backend/README, database/README,
DIVERGENCIAS-PDFS, SEGURANCA, SORTEIO-E-RARIDADES, este arquivo).

**Comandos executados** (ambiente descartável recriado: PostgreSQL 18 em 127.0.0.1:55433
instalado pelos SQLs de `database/`; venv temporária; API de teste na 8001 com
`APP_ENV=development` e limites de autenticação altos **só para as suítes de navegador**, que
criam muitas contas; site por `vite preview` do build; seu banco, seu `.env` e a porta 8000 não
foram usados):

| Comando | Resultado |
| --- | --- |
| `pytest -q` (SQLite) | 44 passaram, 42 ignorados (variantes que exigem PostgreSQL) |
| `pytest -q` com `TEST_DATABASE_URL` (PostgreSQL) | 84 passaram, 2 ignorados (variantes SQLite da concorrência) |
| `npm test` | 35/35 |
| `npm run build` | ok |
| `node tests/{ra,navegacao,seguranca,interface,world-integration,cards-official,visual,integration,assets,inclinacao}-browser.mjs` | 10 suítes aprovadas (câmera: 13 verificações; segurança: 5; navegação: 15) |
| `node tests/backend-http-smoke.mjs` | aprovado |
| `pip-audit 2.10.1 -r backend/requirements.lock.txt` | nenhuma vulnerabilidade conhecida |
| `npm audit` (npm 11.16.0) | 0 vulnerabilidades |
| escuta local (`ss -ltn`) | `npm start` e `npm run dev`: só `[::1]`; `BAU_DEV_EXPOR=1 npm run dev`: `*` |

**Ignorado / limitações:** fluxo opcional com vídeo `.y4m` do Chromium (o arquivo foi apagado
com o diretório temporário; a recusa do QR antigo segue coberta pelos testes Node). Navegador
só Chromium headless; Firefox, Safari e aparelhos físicos não testados; câmera simulada. A
lógica do atalho `iniciar-local.sh` que escolhe `APP_ENV` foi testada com `.env` fictícios; o
atalho completo não foi executado (exige o seu `.env` e banco). Revisão de código + testes
automatizados não equivalem a teste de invasão.

**Ação sua:** reiniciar a API (o atalho faz isso). Se você inicia a API **sem o atalho**, use
`APP_ENV=development` no comando (ou declare `APP_ENV=development` no `backend/.env`):
sem isso, a API agora assume produção e recusa `COOKIE_SECURE=false`. Opcional: atualizar o
`dnspython` no seu venv (`backend/.venv/bin/python -m pip install -r backend/requirements.lock.txt`,
uma vez).

**Adiado (não é pendência desta entrega):** modo de testes com vários sorteios por dia —
desenvolver somente após concluir todas as modificações.

## Etapa 5 — QR do baú por conta e QR de teste (30/11/2026, noite)

Os dois QR fixos (QR 01 → site; QR 02 → câmera) foram **removidos**. Cada conta tem agora o
próprio **QR do baú** (Minha conta → Meu QR do baú, ou `/?qr=1`), e há um **QR de teste** que
só confere a leitura. O baú abre apenas com sessão válida **e** o QR da mesma conta; o servidor
confere o código no sorteio (`X-Bau-Qr`; ausente/outra conta/adulterado → 403). Sem mudança no
banco (código por HMAC do `JWT_SECRET`); trocar o `JWT_SECRET` troca todos os QR. Descrição
completa, segurança, arquivos e uso: **[QR-POR-CONTA.md](QR-POR-CONTA.md)**.

| Comando (build servido, API de testes 8001, PostgreSQL descartável) | Resultado |
| --- | --- |
| `npm test` | 35/35 |
| `pytest -q` com `TEST_DATABASE_URL` / sem PostgreSQL | 41 passaram, 2 ignorados / 18 passaram |
| `node tests/ra-browser.mjs` (com `.y4m`) | 13 verificações (QR de teste, 403 sem código ou com código errado, QR de outra conta recusado, antigo QR 02 ignorado) |
| `navegacao`, `interface`, `world-integration`, `cards-official`, `visual`, `integration`, `assets`, `inclinacao` | aprovados (atualizados para `/?qr=1` e `X-Bau-Qr`) |
| `node tests/backend-http-smoke.mjs` | aprovado (403 sem QR; 200 com o QR da conta) |

**Atenção:** QR 01/02 impressos antes desta mudança não abrem mais o baú; imprima o QR da
conta. A API que você usa na porta 8000 precisa ser **reiniciada** para carregar o backend novo
(o atalho `scripts/iniciar-local.sh` já faz isso a cada uso). Câmera física e QR impresso: não
testados.

## Etapa 4 — entrada com velas, câmera pública e leitura autenticada (30/11/2026, noite)

Evidências, tabelas e ambiente de medição: **[DESEMPENHO.md](DESEMPENHO.md#etapa-4-3011-noite-entrada-com-velas-câmera-pública-e-medição-final)**.

**Entrada.** A abertura da etapa 3 (gradientes CSS) foi substituída pela composição da
referência: o corredor e o portal da cena `World3D` da `main`, renderizados uma vez em imagem
(`public/entrada/`, 13–23 kB), mais dois castiçais com velas nas laterais (CSS/SVG; chamas com
oscilação discreta em 2 elementos, paradas com movimento reduzido). Título, tipografia, paleta
e "Entrar na casa" preservados. Em `/` continuam sem iframe, canvas, áudio ou laço da casa;
custo medido igual à base de GPU, +28 MB de GTT. Observação: a `main` não tem velas na
entrada (as luzes verticais quentes eram as ripas da porta); os castiçais foram acrescentados
a pedido. Se a referência que você tinha em mente for outra, diga qual.

**Câmera.** Causa do bloqueio: `startExperience()` esperava `/auth/me` e `/album/progress`
antes de habilitar o botão; o 401 virava erro fatal ("Não foi possível preparar a RA…"),
deixava INICIAR CÂMERA desabilitado e "CARREGANDO 60 REGISTROS…" fixo. Correção:

- `public/ra-camera.js` (novo): prévia de vídeo para qualquer pessoa (`getUserMedia` sem áudio,
  traseira preferida, fallback para qualquer câmera, um pedido por vez, estados por tipo de
  erro, liberação ao sair, inclusive de stream concedido depois).
- `public/ra.js` (reescrito): sessão verificada em paralelo (conta / visitante / API
  indisponível), revalidada ao voltar o foco/aba (sem polling); convite "Entrar para ler o QR"
  (`/?conta=1&retorno=ritual`); "VERIFICAR A CONTA DE NOVO" quando a API cai.
- `public/ra-leitor.js` (novo, código do baú movido): importado só com sessão; jsQR, Three.js e
  o GLB são baixados aí; `ativar`/`suspender`/`destruir`; respostas atrasadas ignoradas; 401 no
  sorteio desliga a leitura.
- `public/qr-tracker.js`: aceita o vídeo da prévia e separa `startScanning`/`stopScanning`
  (o `start()` antigo continua para os testes).
- Servidor sem mudança: `POST /api/draws` anônimo continua 401.

**Também:** quadros da parede usam a miniatura `-320.webp` existente (original só em telas de
alta densidade).

**Arquivos alterados nesta etapa:** `src/App.tsx`, `src/style.css`, `public/entrada/*.webp`
(novos), `public/ra.html`, `public/ra.js`, `public/ra-camera.js` (novo), `public/ra-leitor.js`
(novo), `public/qr-tracker.js`, `public/casa/js/cartas.js`, `scripts/medir-consumo.mjs`,
`tests/ra-browser.mjs` (reescrito), `tests/api-ra.test.mjs`, `tests/navegacao-browser.mjs`,
`tests/assets-browser.mjs`, docs (README, LEIA-ME, DESEMPENHO, este arquivo, CHECKLIST-CELULAR,
APRESENTACAO-AMANHA).

**Ajustáveis:** posição e tamanho dos castiçais em `src/style.css` (`.castical-*`); imagens da
entrada em `public/entrada/`; intervalo mínimo de revalidação da sessão (4 s) em `public/ra.js`.

**Comandos executados** (build servido por `vite preview`, API de testes na porta 8001,
PostgreSQL 18 descartável na 55433; sua API na 8000 e seu banco não foram tocados):

| Comando | Resultado |
| --- | --- |
| `npm test` | 35/35 |
| `npm run build` | ok |
| `pytest -q` com `TEST_DATABASE_URL` (banco `bau_test`) / sem PostgreSQL | 39 passaram, 2 ignorados / 17 passaram |
| `node tests/navegacao-browser.mjs` | 15 verificações |
| `BAU_FAKE_CAMERA_Y4M=… node tests/ra-browser.mjs` | 12 verificações (matriz da câmera) |
| `interface`, `world-integration`, `cards-official`, `visual`, `integration`, `assets`, `inclinacao` | aprovados |
| `node scripts/medir-consumo.mjs` (desktop e `TELA=390x844 MOVEL=1 CPU=4`), 2× cada | tabelas em DESEMPENHO.md |

Ambiente: Chromium headless com GPU real; notebook **na bateria, perfil power-saver**; câmera
simulada; **sem** webcam física testada, Firefox ou celular físico.

**Pendências reais:** confirmar no seu Firefox com a webcam e num celular (roteiro em
DESEMPENHO.md); corredor sob CPU 4× limitado pela CPU (22–33 fps na bateria); 43 artes a
produzir (17/60 vinculadas) e fontes ainda parciais (4 lendas verificadas).

## Etapa 3 — consumo de GPU e memória (30/11/2026, noite)

Pedido: reduzir GPU e memória, carregar a casa por trechos e restaurar a tela inicial, sem
perder casa, personagens, livro, coleção, flip e inclinação. Evidências completas, tabela
antes × depois, parâmetros e limitações: **[DESEMPENHO.md](DESEMPENHO.md)**.

**Causas medidas:** casa inteira carregada já em `/` (GPU 36%, +1,26 GB de GTT parada);
animações CSS infinitas recompondo a cena 3D a 60 quadros/s (corredor parado: GPU 99%; com
elas pausadas, 14%); todos os ~7 mil nós do corredor montados ao mesmo tempo (memória da
GPU proporcional aos elementos visíveis); velas do jardim criando 203 camadas; marcas de
sangue aleatórias acumulando ~60 imagens SVG por visita; laços pedindo quadros com a aba
oculta.

**O que mudou:**

1. **Tela inicial leve** (`src/App.tsx`, `src/style.css`): título, "Entre devagar…",
   **Entrar na casa** e link da câmera, fundo em CSS (substituído na etapa 4 pela entrada original com velas). Em `/` não há iframe, personagens,
   áudio, canvas nem laços. `?album`/`?lendas` abrem o livro sem carregar a casa. Recarregar
   volta à abertura. Sem seletor de qualidade.
2. **Ciclo de vida da casa:** criada só em Entrar na casa, com "Abrindo a casa…" e, em falha,
   **Tentar novamente** / **Voltar ao início**. Álbum e conta **removem** o iframe e guardam
   a posição (lida da casa no instante de abrir o painel); ao fechar, ela volta no mesmo
   ponto. **Início** descarrega a casa e devolve o foco a "Entrar na casa".
3. **Trechos** (`public/casa/js/corredor.js`): 27 trechos de 800 px, montados entre 900 px
   atrás e 2.800 px à frente da câmera, desmontados só fora de 1.700/3.600 px (histerese),
   4 em cache (LRU); o resto vira receita HTML. Cliques delegados. Diagnóstico:
   `Bau.trechos.ativos()` e `Bau.trechos.quadros()`.
4. **Laço e animações** (`corredor.js`, `planta.js`, `config.js`): ~30 atualizações/s, escrita
   só quando muda, parada com aba oculta/casa pausada e retomada por `Bau.retomar`; animações
   infinitas avançadas pelo laço só perto da câmera (600 atrás / 2.400 à frente).
5. **Jardim** (`jardim.js`, `estilo.css`): palcos fora do DOM quando a câmera está no
   corredor; velas e moça da janela piscam por `fill-opacity` (203 → 64 camadas).
6. **Marcas** (`gore.js`): 4 variantes fixas por forma; as imagens se repetem entre visitas.
7. **Mesa de cartas** (`public/casa/js/cartas-flip.js`): a "FICHA DA LENDA" mostra origem e
   atributos; o relato completo não é mais publicado ali. Carta conquistada → link **LER O
   RELATO NO ÁLBUM** (`/?album=1&carta=id`); não conquistada → aviso de que o relato fica no
   Álbum depois da conquista. Teste: `cards-official` confere que nenhum relato aparece na mesa.

**Resultado (desktop 1366×768, build):** tela inicial 36% → 8% de GPU (≈ base) e +1.263 →
+47 MB de GTT; corredor parado 99% → 35%; corredor andando 99% → 60%; jardim 33% → 22% e
208 → 64 camadas; Álbum com a casa descarregada (PSS 547 → 417 MB). Seis ciclos completos
(entrar, 5 saltos, Álbum, Início) sem acúmulo: 183 listeners e ~4 MB de heap após cada um.

**Preservado e verificado nos testes:** menu Início · Álbum · Câmera sem botão de ondas;
Chapeuzinho, lobo e demais personagens do jardim (animações mantidas); quadros abrindo o
livro sem conceder carta; livro, coleção, flip e inclinação; sem dossiê, abas, quizzes ou
limite diário; 60 lendas, 17/60 artes (43 a produzir), fontes parciais (4 lendas), Saci em
exposição; PNGs, GLB, banco e `.env` intactos; `npm start` com build; porta 5175 com `/api`
para a 8000.

**Arquivos alterados nesta etapa:** `src/App.tsx`, `src/style.css`,
`public/casa/js/{corredor,config,main,jardim,decor,planta,gore,cartas-flip}.js`,
`public/casa/css/estilo.css`; testes `tests/{navegacao,interface,world-integration,cards-official,visual}-browser.mjs`;
novos `scripts/medir-consumo.mjs` e `scripts/medir-casa-console.js`; documentação (README,
LEIA-ME, DESEMPENHO, este arquivo, CHECKLIST-CELULAR, DIVERGENCIAS-PDFS,
APRESENTACAO-AMANHA, `public/casa/LEIA-ME.md`).

**Parâmetros ajustáveis:** constantes no topo de `public/casa/js/corredor.js` (`TRECHO`,
`CARREGAR_*`, `DESCARREGAR_*`, `CACHE_TRECHOS`, `ANIMAR_*`, `QUADRO_MS`) e
`LIMITE_CARGA_MS` (25 s) em `src/App.tsx`.

**Comandos executados nesta etapa** (build servido por `vite preview` com a API de testes
na porta 8001 via `BAU_API_PORT=8001`, porque a 8000 estava ocupada pela sua API, que não
foi tocada; PostgreSQL 18 descartável na porta 55433):

| Comando | Resultado |
| --- | --- |
| `npm test` | 34/34 |
| `npm run build` | ok |
| `pytest -q` com `TEST_DATABASE_URL` (banco `bau_test` descartável) | 39 passaram, 2 ignorados |
| `pytest -q` sem PostgreSQL | 17 passaram, 24 ignorados |
| `node tests/navegacao-browser.mjs` | 15 verificações (8 tamanhos, inclusive 320×568 e 3 em paisagem; movimento reduzido; ciclo de vida) |
| `interface`, `world-integration`, `visual`, `integration`, `assets`, `inclinacao` | aprovados |
| `cards-official` | desktop + celular emulado + isolamento; contas de teste removidas |
| `ra` com `BAU_FAKE_CAMERA_Y4M` | 4 verificações; QR 02 em ~300 ms |
| `node scripts/medir-consumo.mjs` (desktop e `TELA=390x844 MOVEL=1 CPU=4`) | tabelas em DESEMPENHO.md |
| ciclos de entrada/saída (6×) com coleta de lixo forçada pela ferramenta | estável (DESEMPENHO.md) |

Ambiente de validação: Chromium headless com GPU real (desktop); celular **emulado** e CPU 4×
**simulada**; **nenhum** aparelho físico; Firefox não medido (use
`scripts/medir-casa-console.js`, instruções em DESEMPENHO.md).

## Decisão visual atual (substitui a navegação de 29/11)

A navegação definida em 29/11 (Dossiê das Lendas, abas "Todas as lendas"/"Minha coleção",
casa como visita opcional e botão de ondas do modo econômico) **foi substituída**:

1. **A casa da `main` é a experiência principal**, aberta por **Entrar na casa** na tela
   inicial leve (desde a [etapa 3](#etapa-3--consumo-de-gpu-e-memória-30112026-noite); antes
   o site abria direto no jardim, o que mantinha a casa inteira carregada em `/`). Dentro
   dela, a entrada é a própria da casa ("Seguir as pegadas", rolar, deslizar).
2. **Menu:** marca à esquerda; ao centro **Início · Álbum · Câmera**, com Álbum no centro
   exato da tela; conta à direita (Entrar / Inscrever-se, ou nome / Minha conta / Sair).
3. **Dossiê independente removido:** sem opção "Dossiê das Lendas", sem "Ler o dossiê", sem
   aba "Todas as lendas". **Álbum abre direto o livro.** A leitura acontece na carta
   conquistada, dentro do livro (frente, relato com fontes, verso).
4. **Botão de ondas removido** do cabeçalho, sem espaço reservado. Movimento reduzido do
   sistema (`prefers-reduced-motion`) continua respeitado automaticamente.

## Problemas, causas e correções

### 1. Casa relegada a um link opcional
- **Reprodução:** abrir `http://localhost:5175`: aparecia o corredor React (`World3D`) com o
  texto "Esta casa guarda histórias…" e a casa só por "Visitar a casa assombrada · opcional".
- **Causa:** na `main`, a página React era uma antessala e qualquer rolagem levava a
  `/casa/index.html` (`App.tsx`, comentário "NOVA CASA OFICIAL"). Em 29/11 eu retirei esse
  redirecionamento e deixei a casa como link opcional. Há duas cenas: `World3D` (React/WebGL,
  antessala) e `public/casa/` (CSS 3D, a casa oficial à qual a `main` levava).
- **Correção** (revista na etapa 3: hoje o iframe só é criado em **Entrar na casa**): a página inicial passa a exibir `public/casa/index.html?embutido=1` num
  `iframe` abaixo do cabeçalho (um só cabeçalho e uma só conta). `/casa/index.html` aberto
  sozinho redireciona para `/` (preserva `?brilho=` do modo projetor). Início fecha painéis e
  volta à casa; se já está na casa, volta ao portão (como a marca da casa fazia). O
  `World3D` não é mais carregado na página inicial (arquivos preservados).
- **Interações da casa mantidas:** jardim → porta → corredor, rolar/deslizar/setas, olhar com
  mouse e giroscópio, ficha com anterior/próximo, planta, aparições, portas, som, easter eggs.
- **Interações adaptadas:** "ABRIR DOSSIÊ" virou **"VER NO ÁLBUM"**: abre o livro na carta
  (leitura se conquistada; senão, a folha da posição lacrada com aviso). Clique no quadro e
  Enter fazem o mesmo. Nada concede carta. O dossiê próprio da casa saiu. A exposição do Saci
  abre a mesa de cartas.
- **Arquivos:** `src/App.tsx`, `src/style.css`, `src/Album.tsx`, `src/Conta.tsx`,
  `public/casa/js/config.js`, `main.js`, `corredor.js`, `planta.js`, `aparicoes.js`,
  `decor.js`, `easter-eggs.js`, `public/casa/index.html`, `public/casa/css/estilo.css`.

### 2. Clique nos quadros da parede não funcionava (defeito já presente na `main`)
- **Reprodução:** na casa original da `main`, apontar e clicar no quadro da lenda atual:
  o dossiê não abria. O alvo real do clique era o contêiner `#mundo`.
- **Causa:** no Chrome, o teste de clique de elementos inclinados em `preserve-3d` devolve o
  contêiner; `elementsFromPoint` devolve a pilha correta.
- **Correção:** quando o clique cai no contêiner, a casa consulta a pilha no ponto e repassa
  o clique ao quadro do topo (`corredor.js`). Verificado com clique real do mouse.

### 3. Botão de ondas
- **Causa:** `menu-movimento`, ligado ao "modo econômico" (movimento reduzido + sem cena 3D).
- **Correção:** removido do cabeçalho e do CSS; a preferência herdada
  (`bau-das-lendas-movimento-reduzido` no `localStorage`) é apagada ao abrir o site e não
  bloqueia mais a inclinação das cartas. `prefers-reduced-motion` continua desligando
  animações, balanço da câmera, olhar por giroscópio da casa e inclinação das cartas.

### 4. Menu centralizado
- O grupo Início · Álbum · Câmera é uma grade `1fr auto 1fr`: Álbum no centro exato,
  vizinhos encostados nele; a marca e a conta ficam nas colunas laterais iguais. Em retrato
  estreito (≤560 px), duas linhas: marca + conta / menu (Álbum segue no centro da tela).
- Verificado em 8 tamanhos (de 320×568 a 1440×900, retrato e paisagem): centro do Álbum a
  ≤2 px do centro da tela, sem sobreposição nem rolagem lateral, também com nome longo.

### 5. Capa do Grimório estreita e título cortado em 320×568
- **Causa:** tipografia fixa da capa (título com mínimo de 24 px e espaçamento largo) numa
  página de ~130 px.
- **Correção:** a capa usa *container queries* (a tipografia acompanha a largura real da
  página; valores antigos como teto e como alternativa sem suporte). O livro também desconta
  a altura do cabeçalho; em retrato baixo o título "Grimório dos Esquecidos" do painel some
  (a capa continua com o nome).
- **Regressão:** `navegacao-browser.mjs` mede o título da capa (dentro da página, nenhuma
  palavra em mais de uma linha, ≥12 px), Fechar alcançável e cabeçalho sem cobrir o livro em
  8 tamanhos e com zoom de texto 125% em 320×568. Capturas em `tests/artifacts/navegacao/`.

### 6. Falhas de teste relatadas

| Teste | Expectativa | Causa | Correção |
| --- | --- | --- | --- |
| `hauntings.test.mjs` | demonstração começava com `olhos` | O catálogo retirou de propósito as aparições de olhos (comentário no código e decisão de 04/11 em `APRESENTACAO-AMANHA.md`); o teste ficou desatualizado. | Expectativa atualizada para a sequência real (`espelho, lobo, saci, alta, boitata`, igual a `SEQUENCIA_APRESENTACAO`) e nova asserção de que nenhum evento `olhos` existe. |
| `interface-browser.mjs` | contador/anterior/próximo/teclado na "travessia" React | A travessia React deixou de ser a entrada (já na `main`). | Mesmas verificações agora na casa (ficha "REGISTRO 0X / 60", botões, seta do teclado), além de casa abaixo do cabeçalho, QRs e livro, em 6 tamanhos. Histórico no cabeçalho do arquivo. |
| `world-integration-browser.mjs` | rolagem, olhar, card abrindo o registro, aparições, interiores (cena React) | Mesma causa. | Reescrito para a casa: aparições 1–9 sem erro, rolar para frente/trás, olhar para os dois lados, clique real no quadro abrindo o mesmo registro no livro sem conceder carta, portas na planta, RA. O arraste com botão direito e os interiores 3D eram exclusivos da cena React e não existem na casa. |
| `assets-browser.mjs` (última asserção) | 8 cartas desbloqueadas numa conta com as 60 | Expectativa contraditória (a própria mensagem dizia "o progresso inclui as 60"). | Agora: 60 desbloqueadas, N com arte oficial, 60−N sem arte. O trecho do índice do dossiê virou a mesma verificação no livro, conferindo que cada arte carrega. |
| `cards-official-browser.mjs` | dependia da conta de demonstração local | Credenciais da instância exclusiva. | Ver item 7. |

Os testes também deixaram de apontar, por padrão, para o Chrome do Windows e passaram a usar
a GPU (`BAU_TEST_SOFTWARE=1` força renderização por software, na qual a casa roda a 2–3 fps e
os testes da casa expiram).

### 7. Teste das cartas sem a conta de demonstração
- A conta é criada pela API (cadastro real, senha aleatória, cookie, CSRF). As cartas
  ilustradas são gravadas por `backend/conta_teste.py` **no banco de testes** (exige
  `BAU_TEST_DATABASE_URL`, recusa o banco de uso, só aceita `@example.com`, não imprime URL
  nem senha). Ao final, remove só as contas criadas pela execução. Sem rota de produção.
- Cobre: artes oficiais e Saci, prévia pública × conquista (virar prévia não conquista),
  bloqueadas/desbloqueadas, ampliação, flip por toque/clique/teclado, controle de inclinação
  só em tela de toque, livro, casa com a mesma coleção, jardim ↔ corredor, leitura no livro
  a partir da casa, isolamento entre contas, coleção forjada no `localStorage`, catálogo
  local quando a API falha, arquivos do backend não servidos e ausência de rolagem lateral.
- Duas cópias do React: conferido no modo dev em `?portais=1`, `?album=1` e na mesa de
  cartas — sem "Invalid hook call" e sem rolagem lateral.

### 8. Build antes de iniciar (`npm start`)
- `package.json`: `prestart` = `npm run build` (que já roda `prebuild`: sincroniza imagens,
  catálogo TS/SQL e arquivos da RA, depois `tsc` e `vite build`); `start` =
  `vite preview --host localhost --port 5175 --strictPort`. `vite.config.ts`: `preview` com
  `localhost:5175`, `strictPort` e proxy `/api` → `127.0.0.1:${BAU_API_PORT || 8000}`.
- Verificado: build com erro de TypeScript (arquivo temporário) → saída 2, servidor **não**
  inicia; porta 5175 ocupada → build feito, erro "Port 5175 is already in use", saída 1,
  nenhum processo encerrado nem outra porta escolhida.
- Atalhos `scripts/iniciar-local.sh` e `scripts/iniciar-local.ps1`: conferem venv, `.env` e
  `node_modules`, recusam portas ocupadas, iniciam a API sem `--reload`, esperam
  `/api/health`, rodam `npm start`; Ctrl+C encerra ambos. O `.sh` foi executado aqui (API na
  8001 apontada por variáveis para o banco de testes; saúde ok; site servido; Ctrl+C liberou
  as portas). O `.ps1` **não foi executado** (sem PowerShell nesta máquina).
- Docker: nenhum comando ativo usa Docker, Compose ou Testcontainers; menções restantes estão
  em relatórios marcados como históricos.

### 9. Conteúdo
- **Fontes:** 4 lendas com fontes conferidas por leitura da página (Kiyohime, As Sereias de
  Odisseu, Negrinho do Pastoreio, Flautista de Hamelin — esta parcial). Detalhes, pendências e
  causas em [FONTES.md](FONTES.md).
- **Artes:** encontradas em `~/Imagens/Baú das Lendas/` e `~/Downloads/` artes no padrão das
  oficiais. A pasta é a origem das 8 artes já vinculadas (comparação pixel a pixel). Vinculadas
  7 novas, uma por lenda e com o nome impresso na carta: Bakunawa, Boitatá, A Dama Pé-de-Cabra,
  O Flautista de Hamelin, Licaão, O Holandês Voador, Ana Jansen (JPG 768×1152, proporção
  original, + WebP de 320 px; originais intocados). Entre versões alternativas, a equipe
  escolheu "Negrinho do Pastoreio ao amanhecer.png" e "A chave manchada no espelho.png"
  (Barba Azul), também vinculadas. Total: **17 de 60**. Inventário das 43 ausentes, com
  caminho esperado, em [IMAGENS.md](IMAGENS.md).

## Reutilizar o banco desta máquina

Nada precisa ser recriado. Para o banco receber as 9 artes e as fontes desta etapa, execute
**uma vez** `database/02_catalogo.sql` no Query Tool conectado a `bau_das_lendas` (ou
`cd backend && .venv/bin/python -m app.services.catalog`). Contas, cartas e sorteios são
preservados; a estrutura e a revisão Alembic `0001` não mudam. Depois, o uso normal é:

```bash
bash scripts/iniciar-local.sh        # Windows: powershell -ExecutionPolicy Bypass -File scripts\iniciar-local.ps1
```

e abrir <http://localhost:5175>. Instalação do zero (outra máquina): [README](../README.md).

## Comandos executados na validação anterior (tarde de 30/11)

Ambiente: Kubuntu, Node 24.18, Python 3.14.4, PostgreSQL 18.6 **descartável** (cluster
próprio no diretório temporário, porta 55433), instalado pelos próprios arquivos de
`database/` com role `bau_app`. O seu PostgreSQL (porta 5432) e o seu `backend/.env` não
foram usados por nenhum teste; a API de teste recebeu `DATABASE_URL`, `JWT_SECRET`,
`COOKIE_SECURE` e `ALLOWED_ORIGINS` por variáveis de ambiente.

| Comando | Resultado |
| --- | --- |
| `npm test` | 34/34 |
| `npm run build` | ok (~2 s); `index` 232 kB / 73 kB gzip, `Album` 153 kB |
| `pytest -q` com `TEST_DATABASE_URL` (banco `bau_test` separado) | 39 passaram, 2 ignorados (variantes SQLite dos testes de concorrência) |
| `pytest -q` sem PostgreSQL | 17 passaram, 24 ignorados |
| `node tests/navegacao-browser.mjs` (contra `npm start`) | 11 verificações |
| `node tests/inclinacao-browser.mjs` | 9 verificações (eventos simulados) |
| `node tests/ra-browser.mjs` com câmera falsa | 4 verificações; QR 02 em ~320 ms |
| `node tests/interface-browser.mjs` | 6 tamanhos (2 rodadas seguidas) |
| `node tests/world-integration-browser.mjs` | 3 blocos |
| `node tests/cards-official-browser.mjs` | desktop + celular + isolamento; 4 contas de teste removidas |
| `node tests/assets-browser.mjs`, `integration-browser.mjs`, `visual-browser.mjs` | aprovados |
| Seed `02_catalogo.sql` reaplicado no banco de teste | 130 cartas de teste antes e depois; 15 artes; 4 com fontes |
| HTTP: `/api/health`, `/`, `/casa/index.html`, `/ra.html`, `/modelos/bau.glb`, vendor, catálogo, WebP | 200 no build servido |

Câmera e sensores: **simulados** (eventos de orientação sintéticos; câmera falsa `.y4m`
mostrando o QR 02). **Navegador real no desktop:** Chromium headless com GPU AMD real.
**Aparelho físico:** nenhum. **Não testado:** Android antigo, iPhone/Safari, câmera e
sensores reais, rede móvel, PowerShell/Windows.

## Como repetir os testes

Use uma API ligada a um **banco de testes** (nunca o de uso): crie `bau_das_lendas_test`
pelos SQLs de `database/` (00 → 01 → 02 → 04 → 03) e rode a API apontando para ele, na pasta
`backend`, por exemplo
`APP_ENV=development DATABASE_URL=postgresql+psycopg://...bau_das_lendas_test EMAIL_OUTBOX_DIR=/tmp/caixa-teste .venv/bin/python -m app.servidor --port 8001`
(e `BAU_API_PORT=8001 npm start`). Depois:

```bash
npm test                                          # Node
npm start                                         # build + site em localhost:5175 (outro terminal)
npx playwright install chromium                   # uma vez
export BAU_TEST_DATABASE_URL=postgresql+psycopg://...bau_das_lendas_test
export BAU_PYTHON="$PWD/backend/.venv/bin/python"   # ABSOLUTO: o helper conta_teste.py roda com cwd backend
export DATABASE_URL=postgresql+psycopg://...banco_sentinela_vazio   # distinto do de teste: sem ele, conta_teste.py lê backend/.env
node tests/navegacao-browser.mjs
node tests/inclinacao-browser.mjs
node tests/ra-browser.mjs                         # BAU_FAKE_CAMERA_Y4M=qr02.y4m para a câmera falsa
node tests/interface-browser.mjs
node tests/world-integration-browser.mjs
node tests/cards-official-browser.mjs
node tests/assets-browser.mjs
node tests/integration-browser.mjs
node tests/visual-browser.mjs
node tests/seguranca-browser.mjs
BAU_TEST_CAIXA=/tmp/caixa-teste node tests/contas-browser.mjs   # mesma pasta do EMAIL_OUTBOX_DIR da API
npm run test:proxy                                # sobe a própria API (SQLite temporário)
cd backend && TEST_DATABASE_URL=postgresql+psycopg://...bau_test .venv/bin/python -m pytest -q
```

`npm run test:navegador` roda as suítes de navegador em sequência. Elas criam contas
`@example.com`; o `cards-official` remove as suas.

## Efeitos, custos e manutenção

- **Positivo:** a casa volta a ser a abertura, com o menu pedido; o livro é o único acesso à
  coleção; clique nos quadros passou a funcionar; a casa ficou 2–3× mais fluida sob CPU
  limitada; capa legível em telas pequenas; uso local por build obrigatório.
- **Custo:** entrar na casa baixa ~547 kB (34 arquivos) e cria um segundo documento
  (iframe); voltar do Álbum recria a casa. Sem GPU a casa fica lenta. O JS da casa não é
  minificado. A tela inicial não carrega a casa.
- **Manutenção:** mudanças em `public/casa/` só entram em `dist/` com novo build (o
  `npm start` faz). Novas artes: `public/card-art.js` + `python scripts/preparar-imagens.py`.
  Fontes: campo `fontes` no JSON + `02_catalogo.sql`.

## Acompanhamento

| Item | Estado | Correção | Validação | Dependência restante |
| --- | --- | --- | --- | --- |
| Casa como experiência principal | Resolvido e testado | iframe criado por "Entrar na casa"; redirecionamento de `/casa/index.html` | `navegacao`, `interface`, `world-integration`, `cards-official` no build | Teste em aparelho físico |
| Tela inicial leve; casa por trechos; GPU/memória | Resolvido, medido e testado (etapa 3) | Abertura em CSS; trechos com histerese e cache 4; laço ~30/s; animações só perto da câmera; descarga sob painéis/Início | `navegacao` (ciclo de vida), medições e 6 ciclos em DESEMPENHO.md | Firefox e celular físico |
| Entrada com velas | Resolvido e testado (etapa 4) | Imagem da cena original + castiçais CSS | `navegacao` (velas visíveis em 8 telas, sem cobrir o botão), medição | Confirmar se é a referência desejada |
| QR do baú por conta + QR de teste (QR 01/02 removidos) | Resolvido e testado (etapa 5) | `GET /api/qr`, `X-Bau-Qr` no sorteio, painel `/?qr=1` | `ra` (13), backend, smoke HTTP | Câmera física com QR impresso |
| Câmera pública; QR e baú com conta | Resolvido e testado (etapa 4) | `ra-camera.js`, `ra.js`, `ra-leitor.js` | `ra` (12 verificações), `api-ra` | Webcam real no Firefox; celular |
| Mesa de cartas sem relato completo | Resolvido e testado | Ficha com origem/atributos + link para o Álbum | `cards-official` | — |
| Menu Início · Álbum · Câmera centralizado | Resolvido e testado | Grade `1fr auto 1fr` | 8 tamanhos + nome longo | — |
| Botão de ondas removido | Resolvido e testado | Removido; preferência herdada descartada | `navegacao` (bloco 6), `inclinacao` (bloco 5) | — |
| Dossiê removido; Álbum direto; `?lendas` → livro | Resolvido e testado | `App.tsx`, `Album.tsx` | `navegacao` | — |
| Leitura da casa no livro, sem conquista | Resolvido e testado | `abrirNoAlbum` + `?carta` no livro | `navegacao`, `world-integration`, `cards-official` | — |
| Clique nos quadros da casa | Resolvido e testado | Encaminhamento por `elementsFromPoint` | Clique real em `world-integration` | Outros navegadores (Safari/Firefox) não testados |
| Capa 320×568 | Resolvido e testado | Container queries | Medidas + capturas, zoom 125% | — |
| `hauntings`, `interface`, `world-integration`, `assets` | Resolvido e testado | Expectativas atualizadas com cobertura equivalente | Suítes passam | — |
| `cards-official` sem conta demo | Resolvido e testado | `conta_teste.py` em banco de testes | Passa; contas removidas | — |
| `npm start` com build obrigatório | Resolvido e testado | `prestart`/`start`/`preview` | Build quebrado bloqueia; porta ocupada avisa | — |
| Atalho Linux (versão de 30/11, com `uvicorn app.main:app`) | Resolvido e testado na época | `iniciar-local.sh` | Fluxo completo executado em 30/11 | — |
| Atalho Linux (revisão atual: `python -m app.servidor`, `APP_ENV`, aviso de banco desatualizado) | Implementado, validado em partes | `iniciar-local.sh` | `bash -n`; escolha de `APP_ENV` com `.env` fictícios; mesmo comando da API usado nos testes. **Fluxo completo não executado** com o seu `.env`/banco | Rodar uma vez na sua máquina após aplicar o 04 |
| Atalho Windows | Implementado sem validação | `iniciar-local.ps1` | Não executado | Máquina Windows |
| Fluidez da casa | Resolvido e medido (emulação) | Escritas só quando mudam; trechos; casa descarregada sob painéis | Corredor 99% → 35% de GPU; 51–60 fps no celular emulado com CPU 4× | Celular antigo físico |
| Fontes | 60/60 com ao menos uma fonte (etapa 18, 15–16/12/2026); cobertura desigual | 81 referências com nota de nível de consulta | Exibidas no verso da carta, com nota; suíte de cartas (Chromium) e `tests/fontes-firefox-browser.mjs` (Firefox de computador) | nenhuma ação de fonte; 1 decisão editorial (Escadas) em FONTES.md; limites registrados (não é verificação integral) |
| Artes | Parcial | 9 vinculadas (17/60) | Testes de imagens e cartas | 43 artes a produzir |
| Contas: troca/recuperação de senha, sair de todos, exportar, excluir (etapa 8) | Implementado e testado localmente | `routers/auth.py`, `routers/conta.py`, `services/contas.py`, `Conta.tsx` | pytest (SQLite e PostgreSQL, concorrência real), `contas-browser` | E-mail real não configurado |
| Aviso de privacidade | Implementado, dados administrativos pendentes | `public/privacidade.html` | `contas-browser` | Preencher responsável, contato, base legal, hospedagem, retenção |
| Fontes locais (sem Google Fonts) | Resolvido e testado | `public/fontes/`, CSP | `contas-browser` (nenhuma requisição externa) | — |
| Banco desta máquina na revisão 0002 | Pendente (sua ação) | `database/04_contas_privacidade.sql` | Instalação nova e atualização testadas em banco descartável | Backup + executar no seu pgAdmin |
| Banco desta máquina com artes/fontes novas | Pendente (sua ação) | `02_catalogo.sql` gerado | Seed testado no banco descartável | Executar uma vez no seu pgAdmin |
| RA, câmera e sensores reais | Pendente de hardware | — | Simulados | Celular com HTTPS (roteiro em DESEMPENHO.md) |
