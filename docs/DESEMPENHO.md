# Desempenho, consumo de GPU/memória, aparelhos antigos e baú 3D

> **Na `new-implements`:** as medições das etapas 16 e 17 abaixo foram feitas na `modo-teste` (builds da
> apresentação/Pages) e são **contexto**, não resultado desta branch. O comparativo curto antes × depois no site
> normal desta branch está em [MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md](MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md) (“Comparativo curto de desempenho”).

> **Atual (12/12/2026):** a seção "Etapa 17" abaixo descreve a casa no computador como está agora. As seções seguintes são histórico.

Atualizado em 30/11/2026 (noite, etapas 3 e 4): **tela inicial leve** com a entrada e as velas, casa aberta só por **Entrar na
casa** e corredor **carregado por trechos** perto da câmera. Medições feitas no **build
servido** (`vite preview` do `dist/`, o mesmo de `npm start`), nesta máquina: Linux,
16 threads, GPU integrada AMD Radeon (Barcelo, memória compartilhada), Chromium 156 do
Playwright em modo headless **com a GPU real** (`--use-angle=gl-egl`). **Nenhum celular
físico e nenhum Firefox foram medidos**; "celular" abaixo é **emulação** no desktop (tela
390×844 com toque) e "CPU 4×" é a desaceleração de CPU do DevTools.


## Etapa 17 (10–12/12/2026): CPU da casa no computador — agenda única e escritas por necessidade

Trabalho **local, não commitado nem publicado**: HEAD `a586863` mais as alterações locais. O celular continua **sem
casa** (etapa 16). Registro completo, tarefa por tarefa, em `docs/CPU-CASA-TAREFAS.md`; rastreabilidade dos builds
em `tests/artifacts/cpu-casa/tarefa7n/MANIFESTO.md`.

### O que mudou (só `public/casa/`)

| Onde | Antes (HEAD) | Agora |
| --- | --- | --- |
| Agenda (`corredor.js`) | Laços separados (casa, planta, efeitos) pedindo quadro continuamente, ~30 Hz mesmo com a câmera parada | **Uma** agenda: um `requestAnimationFrame` **ou** um timer. A casa dorme quando nada visível muda e acorda por entrada (mouse que mudou, roda, tecla, clique, `irPara`, redimensionar), por mudança no DOM da cena (MutationObserver), pela retomada ou pelo prazo da próxima animação |
| Câmera (`corredor.js`) | Interpolação assintótica: continuava escrevendo variações invisíveis (~0,2 px do alvo) | Encaixa na **pose exata** (tolerâncias 0,5 px / 0,02°) e para de escrever |
| Animações ambientes (`config.js`, `Bau.animacoes`) | Avançadas a cada quadro do laço | Relógio comum de **100 ms** (33 ms para ciclos ≤ 1,2 s, como o balanço da Chapeuzinho e do lobo). As em degraus (velas, lâmpadas, REC) só são escritas na virada do degrau. As **distantes** (fora da janela de trechos) não recebem escrita. A fase e a duração narrativa não mudam |
| Jardim (`jardim.js`) | Personagens e varanda escritos a cada quadro | Chapeuzinho e lobo a ~30 Hz **só quando visíveis**; invisíveis, sem escrita, e a casa acorda quando reaparecem. Varanda escrita só quando muda |
| Planta (`planta.js`) | Laço próprio | Sem laço: desenhada pelo quadro processado da casa |
| Pausa e aba oculta (`main.js`, `config.js`) | — | `Bau.suspenderCasa()`: nada pendente com a casa pausada pelo site ou a aba oculta |
| Scanner do quadro (`estilo.css`) | Animava `top` (layout e repintura) | Mesmo trajeto por `transform` |
| Chão e teto | Pedaços de 800 px (etapa 16) | **Mantidos em 800 px.** 1600 px foi medido e descartado (mais memória) |

### Medidas válidas (pares controlados)

**Condições:** pares base × otimizado na mesma sessão, Chromium headless do Playwright com a GPU real desta máquina
(Ryzen 7 5825U, Radeon integrada), 1366 × 768, mouse, sorteios espontâneos desligados, **uma passagem de cada** e
janelas curtas (7 s parado; 7–9 s por efeito). A base é o build com a casa de HEAD (`build-base/`).

**Como ler:**

- "tarefas" é o `TaskDuration` do processo da página **por segundo de janela**. Com CPU 4× ele soma o tempo
  desacelerado e pode passar de 1000 ms/s, então **não é porcentagem de ocupação de um núcleo**.
- As parcelas (script, estilo, Layerize, pintura) se sobrepõem e não devem ser somadas.
- A composição roda no processo de GPU.

| Cenário | Tarefa | Base | Otimizado | Variação | Outros |
| --- | --- | ---: | ---: | ---: | --- |
| Carta parada, parede esquerda, CPU 4× | 5A | 1175,5 ms/s | 668,1 ms/s | −43% | composição −30%; rAF da casa 44,9 → 13,6/s; roda após repouso, mediana 171 → 65 ms (3 amostras) |
| Carta parada, parede esquerda, CPU 1× | 5B | 725,8 ms/s | 256,9 ms/s | −65% | composição 378 → 195 ms/s (−49%); quadros desenhados 31 → 12/s; roda **sem ganho** (18 → 26 ms de mediana, 3 amostras) |
| Carta parada, parede direita (ala Japão), CPU 4× | 5C | 1221,6 ms/s | 974,1 ms/s | **−20%** (ganho menor) | Layerize −17%, pintura −8%: as decorações visíveis seguem invalidando camadas a cada tique de 100 ms |
| 6 trocas ida e volta, CPU 4× | 5D.1 | 18 040 ms (total) | 15 444 ms | −14% | chegada (critério de 3 quadros a ≤ 1 px), mediana 1186,5 → 1173 ms (**−1%, praticamente igual**); resposta 132,5 → 118,5 ms; Layerize, pintura e composição iguais em movimento |
| Aparição com o mesmo cenário (frase, posição e sorteios iguais), CPU 4× | 5E.1 | 8 530 ms em 7 s | 6 853 ms | −20% | Layerize −26%, composição −14%, tarefas longas 135 → 48; **pintura +25% e quadros desenhados +12%** |

- **Observações sem par controlado:**
  - **Porta (5E):** −32% na janela de 9 s, mas o tempo aberta foi sorteado pelo produto (4,3 × 5,4 s). Os ciclos não
    foram idênticos, então fica como observação.
  - **`etapa17/`:** roteiro longo de 09–10/12 com builds perdidos e artes antigas. Serve de contexto, não de par.
- **Números retirados:** os da 5D (preliminar) e a aparição da 5E (exploratória). O "assentamento" da 5D media a
  cauda invisível da base, e não uma chegada.

### O que não melhorou ou subiu

- **Memória:** **nenhum ganho**. Tiles, imagens decodificadas e imagens na GPU ficaram iguais ou 2–6% acima (um despejo
  por lado). Só JS + DOM caiu (−4 a −13%). A otimização é de processamento.
- **Timer:** o agendador cria ~12–13 timeouts/s em repouso, contra 0 na base, porque dorme por timer em vez de pedir
  quadro.
- **Aparição:** a pintura e os quadros desenhados subiram (+25% / +12%). A leitura provável, não verificada, é que
  com o thread principal mais livre o navegador desenha mais quadros do traço do SVG.
- **Resposta a 1×:** a roda após repouso não ganhou nada (a casa acorda do repouso para pedir o quadro).
- **Firefox headless:** fica **lento** nesta máquina, com 2 a 3,5 callbacks da casa por segundo e intervalos de até
  ~1 s. Os ganhos acima são de Chromium, e a lentidão do Firefox **não** está resolvida nem medida em comparação.
- **Abrangência:** nada foi medido em outros computadores, no A34 ou em navegador interativo.

### Antes × depois: o que esta etapa substitui

A linha "Laço da casa … ~30 atualizações/s" e a das animações "avançadas pelo laço (~30 Hz)", na seção
"O que mudou" da etapa 4, e a ressalva da etapa 16 ("processamento contínuo do corredor … preservado") descrevem
o estado **anterior**. Com o código da etapa 17, a casa só pede quadros quando algo visível muda ou uma animação
visível vence o prazo.

### Validação funcional

Tabela completa em `docs/CPU-CASA-TAREFAS.md` (tarefa 7N) e na etapa 17 de `docs/CORRECOES-E-VALIDACAO-LOCAL.md`:

- `npm test`: **77/77**, com Pages obrigatório;
- três builds completos;
- pytest: **PostgreSQL 144 aprovados, 13 ignorados**; **SQLite 71 aprovados, 86 ignorados**;
- suítes de navegador da casa e do site em Chromium, com parte em Firefox de computador.

## Etapa 16 (08/12/2026): celular sem casa; casa só no computador e mais leve

- **Celular:** a casa não é carregada (`src/experiencia.ts`).
  - O fluxo típico baixa 244 kB e nada do cenário, contra 2561 kB (1688 kB do cenário) quando o celular
    ainda entrava na casa.
  - Em repouso, a entrada pede 0 quadros/s; antes, as chamas animadas faziam 60 quadros/s.
- **Computador (CPU 4×, 1366 × 768):**
  - imagens na GPU 16–27% menores no corredor (chão e teto em pedaços);
  - chão com metade da resolução, gerado do desenho (11,8 → 2,9 MB decodificados);
  - miniaturas nos quadros da parede;
  - no jardim, processamento −23% (animações em degraus).
- **Não melhorou:**
  - o processamento contínuo do corredor (laço de ~30 Hz das animações ambientes, preservado);
  - os tiles rasterizados subiram ~13% depois de trocas, custo do chão e teto em pedaços.

Tabelas completas e decisões em `docs/CORRECOES-E-VALIDACAO-LOCAL.md`, etapa 16.

## Etapa 15 (07/12/2026): versão publicada, jardim fixo, texturas menores e chão/teto em pedaços

O vídeo do A34 (06/12, 22:54) foi gravado com a versão publicada `519cc10`, anterior à etapa 14. O `main.js`
servido é idêntico ao do commit e ainda move o olhar pela orientação. Nesta etapa:
- **Memória de rasterização:** medida com memory-infra do Chromium (camadas rasterizadas e imagens na GPU),
  não só a área nominal das camadas.
- **Chão e teto:** o chão e o teto inteiros do corredor, vistos de raspão, eram ~137 de 172 MB de camadas
  numa parada. No celular cada pedaço vira uma camada própria: **42 MB**.
- **Texturas leves:** geradas do desenho com metade da resolução: 1,39 MB → 227 kB e 22,6 → 5,7 MB
  decodificados.
- **Jardim:** câmera fixa olhando a casa e laço parado; os personagens andam por um timer leve. Com o
  jardim parado, o processamento caiu de 617 para 306 ms/s (CPU 4×). A animação nativa (WAAPI) dos
  personagens foi descartada, porque dobrava a memória de camadas.

| CPU 4×, 390 × 844 | publicado | etapa 14 | etapa 15 |
| --- | --- | --- | --- |
| carta parada: tarefas / camadas / imagens GPU | 1021 ms/s / 80 MB / 201 MB | 7 ms/s / 39 MB / 80 MB | 5 ms/s / 31 MB / 45 MB |
| jardim parado: tarefas | 822 ms/s | 617 ms/s | 306 ms/s |
| fundo e volta: imagens GPU | 458 MB | 199 MB | 80 MB |
| toque → carta assentada (mediana) | 3112 ms | 144 ms | 144 ms |

Tabela completa, o que não melhorou (jardim +24 MB de camadas, sem causa identificada) e limites em
`docs/CORRECOES-E-VALIDACAO-LOCAL.md`, etapa 15.

## Etapa 14 (06/12/2026): casa no celular — câmera fixa, laço parado e perfil leve

Motivo: no A34/Firefox (aba privativa) a casa abriu, mas **travava muito**. A etapa 12 tinha melhorado
a montagem inicial; esta etapa ataca o **custo de manter a cena aberta e de trocar de carta**.

O modo toque (`(hover: none) and (pointer: coarse)`) liga o perfil leve:
- câmera fixa por parada e troca por corte curto;
- laço de ~30 Hz **parado** quando a pose não muda (uma vigia de 750 ms cuida das portas e das animações
  novas);
- animações ambientes congeladas dentro da casa;
- sem `#grao`, sem filtro em `#palco` (claridade nas texturas `*-leve.webp`), sem lanterna/holo/filtros
  por quadro;
- janela de montagem 450/1700 e cache 2;
- miniaturas nos quadros;
- pré-montagem oculta da 1ª parada enquanto o jardim está parado.

Medida (`tests/casa-mobile-medida.mjs`, Chromium com GPU desta máquina, emulação de celular, CPU 4×, mesmas
condições antes e depois; **não equivale ao A34**):

| | antes | depois |
| --- | --- | --- |
| carta parada: tarefas do processo da página | 847 ms/s | 3,6 ms/s |
| carta parada: quadros desenhados por s | 30 | 0 |
| toque → pose assentada (mediana / p95) | 2798 / 2843 ms | 62 / 137 ms |
| camadas compostas numa parada | 221 (128 Mpx) | 147 (80 Mpx) |
| jardim parado: tarefas | 255 ms/s | 228 ms/s |
| entrada até "pronta" | 382 ms | 388 ms |

A tabela completa (retrato e paisagem) e os limites restantes estão em
`docs/CORRECOES-E-VALIDACAO-LOCAL.md`, etapa 14. Os limites restantes são:
- o jardim com o laço dos personagens;
- as aparições;
- o chão/teto do corredor em uma camada longa.

O computador não mudou.

## Etapa 12 (06/12/2026): carregamento progressivo real, jardim estático e diagnóstico

Antes desta etapa, `corredor.js::construir()` ainda criava todas as paredes, 60 quadros, portas,
marcas, jardim completo e 8 texturas em `<canvas>` antes de `registrarTrechos()` remover os pedaços
e guardá-los como HTML. Além disso, `jardim.js` duplicava o SVG de 62 kB da fachada 9 vezes
(`3600 × 3300`) e desenhava o chão num `<canvas>` de `2800 × 2400` px esticado para `7000 × 6000`.

**O que mudou na arquitetura da casa:**
- **Receitas leves sem DOM/HTML antecipados:** `corredor.js`, `decor.js::receitas()` e
  `gore.js::receitas()` registram apenas descritores JS nos 27 trechos de 800 px. No portão
  (`camZ = -5600`), **0 trechos** e **0 nós do corredor** existem; ao retomar no corredor (`?z=…`),
  o jardim fica adiado até `camZ < -850`.
- **Limites mantidos:** janela de montagem `CARREGAR_ATRAS = 900` / `CARREGAR_FRENTE = 2800`,
  desmontagem `1700` / `3600`, `CACHE_TRECHOS = 4` (LRU devolvendo nós para receita leve),
  `Bau.gore` limitado a 64 imagens em cache e `Bau.aparicoes` a 40 marcas ativas.
- **Recursos estáticos pré-gerados (`scripts/gerar-jardim-estatico.mjs`):**
  - `public/casa/img/jardim/` (23 WebPs, **621,8 kB**): 3 faixas de chão `1750 × 500` px (`28–30 kB`),
    9 pedaços da fachada (`600 × 550` px; porta `900 × 825` px, `6–26 kB` cada), 10 árvores e lua
    `780 × 780` px. Ficam em SVG vivo apenas as 6 janelas acesas/Loira, portas, varanda, lampiões,
    OVNI/vaca, Chapeuzinho e lobo.
  - `public/casa/img/texturas/` (8 WebPs, **1.233,1 kB**): `chao.webp` (`1440 × 2048`), `lambri.webp`
    (`960 × 290`) e 6 `estampa-*.webp` (`480 × 900`), geradas de `Bau.texturas.procedural`.
- **Inicialização em etapas cedidas + diagnóstico (`public/casa/js/diagnostico.js`):**
  `corredor.iniciar()` cede quadros entre preparação, jardim essencial e jardim distante com
  `AbortController` ligado a `pagehide`. O sinal `pronta` só sai após o primeiro ciclo válido de
  `quadro()`.

Medição reproduzível no artefato `dist-pages/` sob `/Bau-das-Lendas/` (Chromium headless + GPU AMD
`gl-egl`, sem cache prévio de imagens no contexto, `tests/artifacts/etapa12-casa/`):

| Métrica | Antes (`b9b92fe`) 1366×768 | Depois 1366×768 | Antes CPU 4× (390×844) | Depois CPU 4× (390×844) |
| --- | --- | --- | --- | --- |
| Até `pronta` | 1.359,2 ms | **329,9 ms** | 2.426,5 ms | **855,0 ms** |
| Maior tarefa longa (> 50 ms) | 951 ms | **0 tarefas** | 2.073 ms | **58 ms** |
| `corredor.iniciar` | 915,0 ms | **2,8 ms** | 1.917,2 ms | **16,3 ms** |
| Texturas procedurais na entrada | 732,2 ms | **0 ms** | 1.101,9 ms | **0 ms** |
| Pico de nós no jardim / casa no portão | 6.670 / 1.703 | **~689 / 689** | 6.708 / 1.703 | **~689 / 689** |
| Nós totais na página | 11.704 | **1.333** | 4.177 | **1.309** |
| GTT acima da base / PSS | +1.591 MB / 507 MB | **+906 MB / 435 MB** | +673 MB / 478 MB | **+378 MB / 424 MB** |
| Corredor (fundo carta 59 → carta 2) | 4 / 7 trechos (cache 4/4) | 4 / 6 trechos (cache 4/4) | 4 / 7 trechos (cache 4/4) | 4 / 6 trechos (cache 4/4) |

Em 3 ciclos completos (`Entrar → toque → fundo → Álbum → Fechar → portão → Início`) no celular
emulado (390×844): **689 → 689 → 689 nós** ao voltar ao portão (sem acúmulo).

**Experimento controlado de composição (`1366×768`, 4 s por caso):**

| Caso | GPU média | GTT | Camadas | Tarefa JS (4 s) |
| --- | --- | --- | --- | --- |
| 1. Original (com `#grao` e `filter` em `#palco`) | 24,0% | 1.807 MB | 67 | 266 ms |
| 2. Sem `#grao` (`feTurbulence`) | 25,1% | 1.913 MB | 64 | 260 ms |
| 3. Sem `#grao` e sem `filter` em `#palco` | 22,1% | 1.941 MB | 63 | 237 ms |
| 4. Restaurado | 22,8% | 1.965 MB | 67 | 265 ms |

Sem diferença relevante em Chromium; filtros e ruído foram preservados. Firefox desktop e Galaxy A34
(Firefox Android) não estavam disponíveis nesta máquina para confirmar se algum filtro afeta o
WebRender móvel.

## Etapa 10.3 (05/12/2026): quadros afastados da parede e portas reposicionadas

As mudanças são estáticas:
- um `transform` fixo em cada quadro montado (6 px à frente da parede);
- `pointer-events` nos filhos dos quadros, na folha aberta e na ficha;
- novas posições de portas e marcas.

Não há laço, verificação por quadro, filtro ou `will-change` novos. Os trechos, a histerese, o cache e
a pausa em segundo plano não mudaram. Medição com `node scripts/medir-consumo.mjs`, no build normal
anterior × corrigido, na mesma máquina, em duas rodadas alternadas (antes, depois, antes, depois);
os valores são "rodada 1 / rodada 2":

| Cenário | GPU (GPU inteira) | GTT | PSS do navegador | Camadas | fps da casa |
| --- | --- | --- | --- | --- | --- |
| Corredor parado | 27,9 / 35,7% → 27,6 / 28,2% | 1053 / 1059 → 1039 / 1057 MB | 586 / 564 → 552 / 548 MB | 281 / 282 → 290 / 287 | 60 → 60 |
| Deslocamento contínuo | 51,8 / 51,1% → 52,9 / 51,3% | 1228 / 1292 → 1249 / 1244 MB | 598 / 590 → 591 / 590 MB | 188 / 181 → 184 / 172 | 60 → 60 |
| Portão/jardim | 16,5 / 16,9% → 16,9 / 16,5% | 1136 / 1131 → 1148 / 1152 MB | 495 / 498 → 483 / 483 MB | 64 → 64 | 60 → 60 |
| Volta à casa (fechar o Álbum) | 40,5 / 40,9% → 36,9 / 47,2% | 726 / 785 → 829 / 760 MB | 564 / 583 → 566 / 588 MB | 177 / 164 → 161 / 160 | 60 → 60 |

O resultado é equivalente, dentro da variação entre rodadas. O único efeito consistente é o corredor
parado com cerca de 6 a 8 camadas a mais (~3%), sem reflexo em GPU ou memória. Na regressão nova,
depois de ir ao fundo do corredor e voltar: 7 trechos montados e cache 4/4. Álbum, Câmera e tela
inicial continuam com a casa descarregada.

## Etapa 10.2 (05/12/2026): título recolhido na revelação

Uma decisão por abertura (e por giro de tela durante ela) com medidas de DOM que a 10.1 já fazia,
mais um atributo no `#hud` e uma regra de opacidade no CSS. Nenhum trabalho por quadro, laço,
temporizador ou recurso novo. Mesma máquina, build da apresentação com e sem a etapa
(`DIST=<pasta> TELA=<tela> node scripts/medir-entrada-bau.mjs`), 10 aberturas seguidas:

| | 320 × 568 antes | 320 × 568 depois | 1366 × 768 antes | 1366 × 768 depois |
| --- | --- | --- | --- | --- |
| Tarefas da página nas 10 aberturas | 9834 ms | 9876 ms | 9519 ms | 9556 ms |
| GPU média durante as aberturas (GPU inteira) | 10,8% | 10,5% | 15,2% | 15,7% |
| Duração de cada revelação | 1908–2077 ms | 1910–2106 ms | 1882–2047 ms | 1884–2051 ms |
| Recursos do renderizador | 16/2/4 em todas | 16/2/4 em todas | 16/2/4 em todas | 16/2/4 em todas |
| Listeners (da 2ª abertura em diante) | 225–227 | 225–226 | 225–227 | 225–226 |

## Etapa 10.1 (05/12/2026): carta enquadrada na revelação

Correção visual em `public/ra-leitor.js`: só durante a abertura, quatro cantos projetados por quadro
(vetores reaproveitados) e, se preciso, redução e deslocamento da carta. A área útil é medida no DOM
só ao abrir o baú e quando a janela muda. Nenhum laço novo, recurso por abertura ou trabalho em
repouso. Mesma máquina, mesmo build, só o `ra-leitor.js` trocado
(`DIST=<pasta> node scripts/medir-entrada-bau.mjs`), 10 aberturas seguidas:

| | Antes (commit 507fefe) | Depois |
| --- | --- | --- |
| Tarefas da página nas 10 aberturas | 10 216 ms | 10 019 ms |
| GPU média durante as aberturas (GPU inteira) | 19,3% | 18,4% |
| Duração de cada revelação | 1899–2041 ms | 1919–2073 ms |
| Recursos do renderizador (geometrias/texturas/programas) | 16/2/4 em todas | 16/2/4 em todas |
| Listeners | 224–225 | 225–226 (+1: o de redimensionar, removido ao fechar a câmera) |
| Câmera em repouso depois (5 s): GPU / tarefas | 14,0% / 2149 ms | 13,8% / 2067 ms |

## Etapa 10 (05/12/2026): entrada ritual, carta por toque e luz do baú

Medido com `scripts/medir-entrada-bau.mjs` no build da apresentação (Chromium do Playwright,
headless, GPU real, 1366 × 768), antes e depois, no mesmo computador e na mesma sessão. "GPU" é a
ocupação da GPU INTEIRA (área de trabalho e outros programas incluídos). Sem o navegador do teste
aberto, ela ficou em **7%** (duas medições de 8 s).

| Cenário | Antes | Depois |
| --- | --- | --- |
| Entrada parada, 8 s: GPU média | 8,0% | 10,1% · 7,4% · 7,7% (3 medições; a 1ª dentro do ruído) |
| Entrada parada: tarefas da página / recálculos de estilo / layouts | 14 ms / 29 / 0 | 13–15 ms / 22–26 / 0 |
| Entrada: nós do DOM / heap JS / PSS do navegador | 139 / 2,6 MB / 250 MB | 288 / 2,6 MB / 257–260 MB |
| 10 aberturas seguidas: duração de cada revelação | 1848–1932 ms | 1856–1944 ms |
| 10 aberturas: tarefas da página (total) / GPU média durante | 6692 ms / 18% | 6904 ms / 17,8% |
| 10 aberturas: listeners / heap JS | 220–221 / 7,5–9,9 MB | 224–225 / 7,6–11,3 MB (oscila, sem crescer) |
| Recursos do renderizador da câmera (geometrias/texturas/programas) | não registrado | 16/2/4 em todas as 10 aberturas (sem acúmulo) |
| Câmera em repouso depois, 5 s: GPU / tarefas | 13,5% / 1439 ms | 12,1% / 1427 ms |

- **Entrada:** a camada ritual é uma imagem SVG estática (14,3 kB; 4,6 kB com gzip) empilhada no
  fundo, sem filtros nem animação. As lanternas são SVG inline (por isso +149 nós). As únicas
  animações continuam sendo as duas chamas, paradas com movimento reduzido. Nenhum WebGL, iframe
  ou áudio na entrada.
- **Revelação:** dois sprites e uma textura de brilho de 128 px (64 px em aparelho modesto) criados
  uma vez por câmera e liberados ao fechar. Ficam visíveis só durante a abertura; o tempo da
  revelação não mudou.
- **Não medido:** celular físico e GPU de outros aparelhos. Os números acima são de um desktop e não
  garantem nada em celular antigo.

## Etapa 4 (30/11, noite): entrada com velas, câmera pública e medição final

**Ambiente desta medição:** mesma máquina (Ryzen 7 5825U, Radeon integrada, 16 GB), porém
**na bateria com o perfil "power-saver"** (CPU a ~840 MHz em média). As medições das seções
seguintes (etapa 3) foram feitas antes, em outra condição de energia: **GPU, GTT, camadas e
contagens são comparáveis; CPU e fps não**. Duas execuções por cenário; a primeira coincidiu
com o Firefox aberto e ativo (GPU de repouso 10%), a segunda com a máquina calma (0%).

**Entrada restaurada.** A referência (sua captura das 14:48) é a entrada da `main` com a cena
WebGL `World3D`: corredor de painéis em perspectiva, tapete, portal de madeira com folhas de
ripas de ferro e lâmpada quente. A cena foi **renderizada uma vez** a partir da própria `main`
(commit 89485a0, 7 s após abrir, textos ocultos) e salva em `public/entrada/` (WebP: 1920×1080
23 kB, 1280×720 13 kB, retrato 860×1864 18 kB). A tela inicial mostra essa imagem com o mesmo
enquadramento "cover" e **dois castiçais com velas** em CSS/SVG presos às paredes laterais
(desktop/paisagem) ou de pé nos cantos inferiores (retrato). O código da `main` não tem velas:
as luzes quentes verticais da referência são as ripas iluminadas da porta; os castiçais foram
acrescentados conforme o pedido. Luz das velas estática; só as duas chamas oscilam
(`transform` em 2 elementos pequenos), paradas com movimento reduzido. Sem WebGL, iframe,
áudio ou laço da casa em `/`.

| Tela inicial | GPU (base) | GTT acima da base | CPU da página | Nós DOM |
| --- | --- | --- | --- | --- |
| Antes desta etapa (gradientes CSS, etapa 3) | 8,2% (base 7,3%) | +47 MB | 0,7% | 94 |
| Com a entrada e as velas (2 execuções) | 11,3% (base 10%) · 0% (base 0%) | +28 MB | 3,2–3,9% | 136 |
| Chamas animadas × paradas (3 rodadas alternadas) | 10,3–10,8% × 10,3–11,7% (base 11–12%) | +45–55 × +52–65 MB | +1,5 ponto com as chamas | — |

**Câmera.** Antes: sem conta, nenhum vídeo (botão desabilitado e erro fatal). Depois:

| Cenário (desktop) | GPU (base) | GTT acima da base | CPU | WebGL / leitor |
| --- | --- | --- | --- | --- |
| Visitante, só prévia (câmera simulada) | 12,2% (base 10%) · 1% (base 0%) | +37–47 MB | 2,1–2,9% | nenhum canvas; jsQR/Three.js/baú não baixados |
| Com conta, leitor ativo | 14% (base 10%) · 4,3% (base 0%) | +120–129 MB | 35% | WebGL sob demanda + leitura a até 10 Hz |

**Casa e Álbum (mesmo código da etapa 3; desktop, máquina calma):** portão/jardim 29% de GPU,
GTT +984 MB, 64 camadas; corredor parado 38%, +887 MB; corredor andando 62%, +1.077 MB;
Álbum aberto 0,2% (casa descarregada); retorno à tela inicial 0%. Celular emulado com CPU 4×
na bateria: **o corredor fica limitado pela CPU** (98%): 33 fps parado, 22 fps andando;
jardim 59 fps; GPU 20%. Na etapa 3 (outra condição de energia) o mesmo cenário dava 51–60 fps.
Esse é o ponto mais fraco para um celular antigo e precisa ser confirmado num aparelho real.

**Quadros da parede:** com carta conquistada, a arte usa a miniatura `-320.webp` já existente
(`srcset` com o original de 768 px só em telas de alta densidade); o livro e a mesa continuam
com a arte original. Ganho estimado: ~1/6 dos pixels decodificados por quadro (não medido em
conta com cartas).

## O que cada número significa

| Medida | O que é | O que **não** é |
| --- | --- | --- |
| GPU (%) | ocupação da GPU **inteira** (`gpu_busy_percent`): inclui a área de trabalho e o que mais estiver aberto | consumo só do site |
| GTT (MB) | memória do sistema mapeada para a GPU (numa APU é onde ficam texturas e camadas). Mostrada como **acréscimo sobre a linha de base sem navegador** | "VRAM" dedicada (a VRAM fixa da APU quase não variou: 416–473 MB) |
| PSS (MB) | memória real (PSS) somada de **todos os processos do navegador** (inclui o processo de GPU) | memória só da página |
| Heap JS (MB) | objetos JavaScript da página (DevTools) | memória do processo: aqui fica em 3–10 MB, o peso real é DOM, camadas e GPU |
| CPU (%) | tempo da thread principal da página na janela de 8 s | uso de todos os núcleos |
| Camadas | camadas de composição (DevTools LayerTree) | — |
| fps | quadros entregues pela página; o **laço da casa atualiza a ~30/s de propósito** | — |

Ruído: a máquina estava em uso durante as medições (linha de base da GPU variou de 2 a 8%
entre execuções). Por isso cada causa foi confirmada por contrastes grandes ou por rodadas
**alternadas** (com/sem a mudança, 3 vezes cada).

## Causas encontradas (com evidência)

1. **A casa inteira carregava em `/`**, mesmo para quem só queria o Álbum ou a câmera:
   ~6.950 nós no iframe, 124 animações infinitas, 208 camadas. Tela inicial parada:
   GPU 36%, +1,26 GB de GTT, 500 MB de PSS.
2. **Animações CSS infinitas** (lâmpadas, pêndulos, olhos, velas…) faziam o navegador
   recompor a cena 3D inteira a 60 quadros/s com a câmera parada. Corredor parado: GPU
   **99%**; com essas animações pausadas, **14%** (mesma cena, mesma execução).
3. **Todos os elementos do corredor montados ao mesmo tempo** (231 pedaços; 94 visíveis
   pelo recorte antigo). A memória da GPU acompanha o número de elementos visíveis:
   204 elementos → +1.026 MB; 113 → +869; 78 → +730; 40 → +578; corredor oculto → +377.
4. **Velas e a moça da janela do jardim** piscavam por `opacity` dentro de SVGs: cada uma
   virava camada própria e obrigava cada traço desenhado por cima a virar outra camada do
   tamanho da fachada (até 3320×3300 px). Jardim: **203 camadas**.
5. **Marcas de sangue aleatórias** (`gore.js`) viravam imagens SVG `data:` diferentes a cada
   visita; o navegador guarda cada SVG distinto como um documento no cache de imagens, então
   cada entrada na casa somava ~60 documentos novos.
6. **Laços sem parada:** os laços de câmera, planta e aparições continuavam pedindo quadros
   com a aba oculta ou sob o Álbum.

## O que mudou

| Onde | Mudança |
| --- | --- |
| Tela inicial (`src/App.tsx`, `src/style.css`) | Abertura leve: título, "Entre devagar…", **Entrar na casa** e link da câmera, com fundo **estático em CSS** (na etapa 4, a imagem da entrada original com as velas). Em `/` não há iframe, personagens, áudio, canvas nem animações contínuas. Sem seletor de qualidade. |
| Ciclo de vida da casa (`src/App.tsx`) | O iframe só é criado em **Entrar na casa**; aviso "Abrindo a casa…" e, em falha (catálogo indisponível ou 25 s sem resposta), **Tentar novamente** / **Voltar ao início**. Álbum e conta **removem** o iframe (nada da casa fica na memória) e guardam a posição da câmera; ao fechar, a casa volta no mesmo ponto (`&z=`). **Início** e recarregar voltam à abertura. Foco: Enter em "Entrar na casa" leva o foco à casa; Início devolve o foco ao botão. |
| Trechos (`public/casa/js/corredor.js`) | O corredor vira 27 trechos de 800 px de profundidade. Cada trecho é guardado como **receita** (HTML) e montado/desmontado **de verdade** conforme a câmera, com histerese e cache limitado (tabela abaixo). Cliques delegados no `#mundo` (sem listeners por quadro). |
| Laço da casa (`corredor.js`, `planta.js`, `config.js`) | ~30 atualizações/s; escreve no DOM só quando algo muda; **para** (sem `requestAnimationFrame`) com a aba oculta ou a casa pausada e volta por `Bau.retomar`. Ao ocultar, também pausa animações recém-criadas. |
| Animações ambientes (`config.js`, `Bau.animacoes`) | As animações infinitas ficam pausadas e são avançadas pelo laço (~30 Hz), **só** nos trechos entre 600 px atrás e 2.400 px à frente da câmera. Animações finitas (aparições, portas) não são tocadas. Movimento reduzido continua desligando as animações do jardim. |
| Jardim (`jardim.js`, `estilo.css`) | Os palcos do jardim saem do DOM quando a câmera está no corredor e voltam ao sair. Velas e moça da janela piscam por `fill-opacity` (propriedade `--chama`), sem virar camada: **203 → 64 camadas**. |
| Marcas (`gore.js`) | Desenho interno das marcas com **4 variantes fixas** por forma e tamanhos arredondados (posições e rotações continuam aleatórias): as mesmas imagens são reaproveitadas entre visitas. |
| Portas (`decor.js`) | Portas encontradas pelo `data-porta`, sem guardar referência a nós que podem ser desmontados. |

### Parâmetros dos trechos (ajustáveis no topo de `public/casa/js/corredor.js`)

| Constante | Valor | Efeito |
| --- | --- | --- |
| `TRECHO` | 800 px | profundidade de cada trecho (27 no corredor) |
| `CARREGAR_ATRAS` / `CARREGAR_FRENTE` | 900 / 2.800 px | monta trechos que entram nesta faixa em volta da câmera |
| `DESCARREGAR_ATRAS` / `DESCARREGAR_FRENTE` | 1.700 / 3.600 px | desmonta só fora desta faixa maior (histerese: ir e voltar não monta/desmonta repetidamente) |
| `CACHE_TRECHOS` | 4 | trechos desmontados mantidos prontos (LRU); além disso voltam a ser só receita |
| `ANIMAR_ATRAS` / `ANIMAR_FRENTE` | 600 / 2.400 px | faixa em que as animações ambientes andam |
| `QUADRO_MS` | 1000/30 | ritmo do laço da casa |
| névoa | planos a 1.800, 2.300 e 2.800 px | o último coincide com `CARREGAR_FRENTE`, escondendo o limite de carga |

A checagem só roda quando a câmera anda ≥ 40 px (nunca reconstrói a cada quadro).
Medido: 5 a 10 trechos montados no corredor, cache sempre ≤ 4; no portão, 0 trechos.

### O que é suspenso ou descartado a cada troca de tela

| Tela / evento | Casa | Laços e animações | Memória |
| --- | --- | --- | --- |
| `/` (tela inicial), recarregar | não existe | nenhum | só o site (94 nós) |
| `/?album=1`, `/?lendas=1` | não existe | — | livro carregado sob demanda |
| Entrar na casa | iframe criado | laço a ~30/s; animações só perto da câmera | trechos perto da câmera |
| Andar no corredor | trechos entram/saem | animações fora da faixa param | ≤ ~10 trechos montados + 4 em cache |
| Álbum ou conta aberta | **iframe removido** (DOM, áudio, timers) | nenhum | posição guardada para voltar |
| Aba oculta | continua carregada | laços sem rAF, animações pausadas | — |
| Início | **iframe removido** | nenhum | volta ao nível da tela inicial (ver limitação do GTT) |
| Câmera (`/ra.html`) | outra página | — | câmera só liga nesta página e é liberada ao sair (`pagehide`) |

## Antes × depois (desktop 1366×768, build servido)

"Antes" = casa aberta direto em `/` (versão do início da etapa). GTT como acréscimo sobre a
base sem navegador (antes: base 1.164 MB e GPU 6,7%; depois: base 450 MB e GPU 7,3%).
Janela de 8 s após 3 s de aquecimento. Comando: `scripts/medir-consumo.mjs` (abaixo).

| Cenário | GPU antes → depois | GTT antes → depois | PSS antes → depois | CPU antes → depois | Camadas | Nós DOM (casa) / animações infinitas |
| --- | --- | --- | --- | --- | --- | --- |
| Tela inicial parada | 36,4% → **8,2%** (≈ base) | +1.263 → **+47 MB** | 500 → **255 MB** | 21,9% → **0,7%** | 208 → 0 | 6.957 / 124 → **sem casa** |
| Jardim (Chapeuzinho e lobo) | 32,9% → **22,0%** | +1.251 → **+944 MB** | 498 → 455 MB | 19,8% → 13,3% | 208 → **64** | 6.957 / 124 → 1.705 / 76 |
| Corredor parado | **99%** (saturada) → **34,8%** | +1.260 → **+870 MB** | 558 → 516 MB | 55,1% → **18,8%** | 360 → 287 | 7.013 / 73 → 2.194 / 57 |
| Corredor em deslocamento | **99%** → **60%** | +1.350 → **+1.063 MB** | 562 → 560 MB | 80,2% → **27,5%** | 364 → 186 | 6.973 / 75 → 1.873 / 26 |
| Álbum aberto | 7,5% → 7,3% | +735 → **+464 MB** | 547 → **417 MB** | 11,8% → 1,3% | — | casa carregada → **casa descarregada** |
| Volta à casa (fechar o Álbum) | 92,5% → **52%** (inclui recriar a casa) | +669 → +677 MB | 573 → 514 MB | 57,4% → 16,1% | 380 → 161 | 7.047 / 79 → 1.691 / 22 |
| Câmera/RA (câmera falsa) | 10% → 11% | +159 → +116 MB | 565 → 515 MB | 13,2% → 13,1% | 11 → 11 | — |
| Retorno à tela inicial | 35,6% → **9%** | +1.254 → **+61 MB** | 577 → 491 MB | 20% → 0,7% | 208 → 0 | 7.014 / 127 → **sem casa** |

fps da página: 60 em todos os cenários, antes e depois (o gargalo era GPU/energia, não
quadros perdidos nesta máquina). Heap JS: 1–10 MB em todos os cenários.

**Celular emulado (390×844, toque, CPU 4× mais lenta), depois:**

| Cenário | GPU | GTT | PSS | CPU (thread principal) | fps |
| --- | --- | --- | --- | --- | --- |
| Tela inicial | 7,4% (≈ base 7,8%) | +44 MB | 254 MB | 1% | 60 |
| Jardim | 10,6% | +535 MB | 425 MB | 40,2% | 60 |
| Corredor parado | 21,6% | +769 MB | 487 MB | 58,9% | 60 |
| Corredor em deslocamento | 26,9% | +822 MB | 519 MB | 84,8% | **51** |
| Álbum | 8,3% | +529 MB | 414 MB | 3% | 60 |

"Antes" nesta emulação com o mesmo método: **não medido**. Referência anterior (mesma tela e
CPU 4×, manhã de 30/11, casa inteira montada): portão 39 fps, corredor 35 fps (p95 67 ms).

### Experimentos medidos e **não adotados**

| Tentativa | Resultado | Decisão |
| --- | --- | --- |
| `will-change: transform` nos filhos dos planos | mais camadas, GTT igual | descartado |
| Textura do chão do jardim (2800×2400) reduzida a 2000×1714 em aparelhos "leves" | −20 MB de GTT, GPU igual (3 rodadas alternadas) | descartado: perda visual sem ganho |
| Pausar também Chapeuzinho/lobo e demais animações do jardim | jardim 23% → 8% de GPU | não adotado: personagens e interações devem continuar |

Repartição do jardim (mesma execução): normal 23%; animações CSS pausadas 13%; tudo pausado
8%. O restante do GTT do jardim é estático (palco "longe" com ~1.200 nós e a textura do chão).

### Repetição: 6 ciclos completos sem acúmulo

Cada ciclo: Entrar na casa → corredor → 5 saltos (25, 55, 10, 40, 0) → Álbum → Fechar (volta
no mesmo ponto) → Início. Leitura depois de cada ciclo, na tela inicial, após coleta de lixo
forçada **pela ferramenta de medição** (a aplicação nunca força coleta):

| Após o ciclo | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| Nós DOM | 1.119 | 1.834 | 1.118 | 1.207 | 1.830 | 1.824 |
| Listeners | 183 | 183 | 183 | 183 | 183 | 183 |
| Heap JS (MB) | 3,5 | 3,7 | 3,9 | 3,9 | 4,0 | 4,0 |
| Documentos (imagens SVG em cache) | 24 | 41 | 24 | 26 | 41 | 41 |

Dentro da casa, ciclo 1 × ciclo 6: 8.340 × 8.315 nós; 329 × 331 listeners; 7/27 trechos e
cache 4 em todos. Antes da correção das marcas, cada visita somava ~60 documentos.

**Atenção para quem medir:** `page.waitForFunction(() => …Bau.algumObjeto)` no Playwright
devolve um *handle* que mantém o iframe removido vivo (parecia um vazamento de ~12 mil nós
por ciclo). Os testes e o script usam `!!` para devolver só verdadeiro/falso.

**Limitação do GTT:** depois de sair da casa, o GTT do Chromium não volta à base enquanto o
navegador estiver aberto (casa → Início: 515 → 1.660 → ~1.220 MB; até em `about:blank`
fica em 1.183 MB; só volta a 457 MB ao fechar o navegador). É reserva do processo de GPU
do navegador, não memória da página; a página não consegue liberá-la.

## Medir no seu navegador (Firefox) e no celular

1. `npm start` (ou o atalho) e abra <http://localhost:5175>. Anote se o notebook está **na
   tomada ou na bateria** e o perfil de energia (`powerprofilesctl get`): no power-saver a CPU
   cai para ~840 MHz e a casa fica bem mais lenta.
2. Vá à tela que quer medir (inicial, jardim, corredor, Álbum). Abra o console
   (F12 → Console), cole o conteúdo de **`scripts/medir-casa-console.js`** e aguarde 10 s:
   ele mostra quadros/s do site e da casa, pior quadro, nós, trechos montados, animações e
   se há iframe/áudio/canvas. Não altera nada.
3. Memória e GPU, à parte: Firefox → `about:processes` (memória e CPU por processo; anote a
   linha do `localhost:5175`) e `about:memory` → *Measure*; Chrome/Edge → Gerenciador de
   tarefas do navegador (Shift+Esc). No Linux, a ocupação da GPU pode ser lida com
   `cat /sys/class/drm/card*/device/gpu_busy_percent` (AMD) ou `intel_gpu_top`/`nvidia-smi`.
4. Câmera no Firefox com a webcam do notebook: sem conta, INICIAR CÂMERA → permitir → o
   vídeo aparece e nada é lido (no console, `typeof jsQR` deve dar `"undefined"`); fechar a aba
   deve apagar a luz da webcam. Depois, com conta, o QR de teste mostra "QR de teste lido ✓" e o QR da sua conta (Meu QR do baú) em outra tela abre o ABRIR BAÚ.
5. Celular Android: Chrome no aparelho + `chrome://inspect` no computador (depuração USB)
   para colar o mesmo script (no celular não há casa: ele mede só a entrada, o Álbum e a câmera);
   Firefox Android pela depuração remota do `about:debugging`.
   iPhone: Safari → Desenvolver (Mac). Anote aparelho, aquecimento e bateria em
   `docs/CHECKLIST-CELULAR.md`.

Repetir as medições desta tabela (Linux, GPU AMD; em outra GPU as colunas de GPU saem como
"não medido"):

```bash
npm start                                              # outro terminal; API ligada a banco de TESTES
node scripts/medir-consumo.mjs http://localhost:5175 DEPOIS > medicao.jsonl
TELA=390x844 MOVEL=1 CPU=4 node scripts/medir-consumo.mjs http://localhost:5175 CELULAR > celular.jsonl
# BAU_MEDIR_CONTA=1 cria uma conta descartável para o cenário da câmera (só com banco de testes)
```

## Limitações

- Medido em Chromium headless; **Firefox e Safari não medidos** (o script de console serve
  para isso). Nenhum aparelho físico; a emulação não reproduz GPU, temperatura nem bateria
  de celular.
- A GPU é compartilhada com a área de trabalho em uso: diferenças de poucos pontos estão
  dentro do ruído.
- A casa continua sendo CSS 3D com milhares de nós: no corredor em movimento a GPU desta
  APU ainda fica em ~60% (era 99%). Sem GPU (renderização por software) ela segue lenta.
- Não há perfil automático que reduza efeitos por aparelho: o único candidato medido (textura
  do chão) não trouxe ganho. Movimento reduzido do sistema desliga animações do jardim, o
  balanço da câmera, o giroscópio e a inclinação das cartas.
- A primeira entrada na casa baixa ~550 kB (servidor local sem compressão); voltar do Álbum
  recria a casa (rápido pelo cache, mas não instantâneo).

## Câmera (`/ra.html`): prévia pública, leitura e baú com conta (etapa 4, 30/11 noite)

**Causa confirmada do bloqueio:** `startExperience()` em `public/ra.js` aguardava `/auth/me`
e `/album/progress` antes de habilitar o botão. Sem sessão, o 401 caía no `catch` final, que
deixava **INICIAR CÂMERA** desabilitado, escrevia "Não foi possível preparar a RA" e mantinha
"CARREGANDO 60 REGISTROS…" para sempre. Além disso, `QRTrackerThree.start()` abria o vídeo
**e** a leitura juntos, e `jsQR` + Three.js eram baixados antes de qualquer coisa.

**Agora (três partes separadas):**

| Parte | Arquivo | Quando existe |
| --- | --- | --- |
| Prévia de vídeo | `public/ra-camera.js` | após o toque em INICIAR CÂMERA e a permissão do navegador; para qualquer pessoa |
| Sessão | `public/ra.js` (`/auth/me` em paralelo) | 200 = conta; 401 = visitante (normal); outro erro = API indisponível. Revalida ao voltar o foco/aba (no máximo a cada 4 s; sem polling) |
| Leitor de QR + baú + sorteio | `public/ra-leitor.js` (importado sob demanda) | só com sessão confirmada; lê o QR só com a câmera ativa e a aba visível |

| Estado | Vídeo | Ler QR | Abrir baú / carta |
| --- | --- | --- | --- |
| Visitante (401) | sim, após o toque e a permissão | não (jsQR, Three.js e baú nem são baixados) | não; convite "Entrar para ler o QR" (`/?conta=1&retorno=ritual`) |
| Conta válida | sim | sim | só no toque em ABRIR BAÚ, validado pelo servidor (`POST /api/draws`) |
| Sessão encerrada/expirada | continua | leitor destruído (cena, listeners, timers) | bloqueado até novo login |
| API indisponível | continua | desligado; mensagem "servidor indisponível" + VERIFICAR A CONTA DE NOVO | indisponível |

Detalhes: `getUserMedia` sem áudio, câmera traseira preferida (`ideal`) e, se a restrição for
impossível, qualquer câmera; um único pedido em andamento; estados distintos para permissão
negada, câmera ausente, ocupada, restrição incompatível e contexto inseguro; "Aguardando você
permitir…" enquanto o navegador pergunta. Ao sair (`pagehide`): trilhas paradas, vídeo
desligado, leitor destruído; um stream concedido **depois** da saída é parado na hora.
Respostas atrasadas (sorteio, progresso, baú) de um leitor já destruído são ignoradas; a chave
da abertura pendente é por conta. O servidor continua recusando sorteio sem sessão (401).

Diagnóstico para testes e suporte: `<html data-sessao data-camera data-leitura data-erro-camera>`.

## RA: custo de leitura e renderização

> Medições desta seção e da seguinte (baú): **29/11/2026**; o rastreador e o modelo só mudaram na separação vídeo/leitura (a leitura e o desenho são os mesmos). Revalidação funcional no build (etapa 4): QR 02 reconhecido em ~340–440 ms com câmera simulada, um toque = um sorteio gravado, repetição após queda de rede com a mesma chave = uma carta.

| Item | Antes | Agora |
| --- | --- | --- |
| Three.js servido | `three.module.js` 1,27 MB (256 kB gzip) | `three.module.min.js` 0,67 MB (166 kB gzip), mesma versão 0.160 |
| Baú | geométrico (primitivas) | `bau.glb` 358 kB (59 kB gzip) + GLTFLoader 140 kB (30 kB gzip), baixados só na RA |
| Renderização | todo quadro (≈60 fps) | só quando há pose nova do QR, animação ou mudança de visibilidade |
| Leitura do QR | a cada 100 ms | 100 ms; sobe para 150/200 ms se a leitura custar >45/>70 ms (média móvel) |
| Pixel ratio / antialias | até 1,5 / ligado | até 1,5 / ligado; **1 / desligado** com `deviceMemory ≤ 2` ou `hardwareConcurrency ≤ 4` |

Transferência típica com gzip: antes ≈ 256 + 57 (jsQR) kB; agora ≈ 166 + 57 + 30 + 59 kB.
Ou seja, o GLB e o carregador cabem na economia obtida com o build minificado.

**Por que a resolução de análise do QR não foi reduzida.** O rastreador analisa o vídeo com
o lado maior reduzido a 720 px. Medição com jsQR 1.4.0 em quadros sintéticos com o QR 02
real (desfoque leve), 30 leituras por caso:

| QR na imagem 1280 px | 720×405 (atual) | 560×315 |
| --- | --- | --- |
| 360 px (perto) | 10,9 ms · 30/30 | 5,3 ms · 30/30 |
| 150 px | 7,9 ms · 30/30 | 5,1 ms · **0/30** |
| 120 px | 8,7 ms · 30/30 | 4,8 ms · **0/30** |
| 90 px (longe) | 7,4 ms · 0/30 | 4,4 ms · 0/30 |

Reduzir para 560 px cortaria o custo pela metade, mas perderia o QR a distâncias médias.
Por isso a qualidade foi mantida e apenas a **frequência** se adapta em aparelhos lentos.

Outras proteções: câmera e listeners liberados ao sair (`pagehide`), vídeo pausado com a aba
oculta, mensagens para câmera negada/ausente/ocupada, WebGL indisponível (aviso com link para
o Álbum; a prévia do vídeo continua) e perda de contexto. Com movimento reduzido, a abertura do baú é 3× mais curta.

## Baú (`bau.blend` → `public/modelos/bau.glb`)

As ferramentas MCP de Blender **não estavam disponíveis** nesta sessão. A análise e a
exportação foram feitas com o **Blender 5.3.0 local em modo background** (CLI), sobre uma
cópia; o original não foi alterado (SHA-256 `8e507ccc…4cbe` antes e depois). O arquivo está
versionado em `assets/modelos/bau.blend` e a exportação é reproduzível:

```bash
blender -b assets/modelos/bau.blend --python scripts/exportar-bau-glb.py -- public/modelos/bau.glb
```

Inspeção confirmada: vazio `BauDasLendas` com `Base` (2.308 vértices, 4.144 triângulos) e
`Tampa` (1.484 v, 2.428 tri); 7 slots de material por malha, todos usados; materiais
Principled sem texturas nem UV (conversão direta para glTF PBR); `Azul MCP` e `Vermelho MCP`
sem uso (não exportados); câmera e luz fora do grupo (não exportadas); escala 1 (largura
1,57 m), pivô da tampa na borda traseira superior (0; 0,463; 0,775); ações `Idle` (constante,
descartada pelo exportador), `OpenChest` e `CloseChest` (rotação X da tampa 0 → −105°,
49 quadros a 24 fps, uma o inverso da outra).

| Comparação | Resultado |
| --- | --- |
| GLB sem compressão | 358 kB (59 kB gzip); 12.812 vértices após separar normais/materiais; 14 primitivas (draw calls) |
| GLB com Draco (nível 6) | 50 kB, mas exige decodificador Draco (JS+WASM) maior que a economia — **não adotado** |
| Decimação | não aplicada: 6,6 mil triângulos é custo baixo; não há medição que justifique perda de forma |
| Reduzir materiais | não aplicado: 14 draw calls é pouco, e unir madeiras/bronzes mudaria a aparência |
| Carregamento no GLTFLoader 0.160 | ok em Node e no Chromium; base e tampa separadas; tampa abre para trás e para cima |
| Adaptação de material | sem mapa de ambiente (caro em aparelhos antigos), metais a 0,68–0,72 ficariam quase pretos; no carregamento a metalicidade é limitada a 0,35 |

Na RA, o modelo é escalado para a largura do baú geométrico (0,8) e a abertura usa o clipe
`OpenChest` comprimido em 850 ms (mesmo tempo da animação anterior). Se o GLB ou o
carregador falharem, o baú geométrico continua sendo usado (`<html data-bau="geometrico">`).
Capturas da câmera simulada: `tests/artifacts/ra/` (geradas pelo teste).

## O que foi testado (30/11/2026, noite, etapa 4, contra o build)

Detalhes e comandos: [CORRECOES-E-VALIDACAO-LOCAL.md](CORRECOES-E-VALIDACAO-LOCAL.md).

- **Automatizado:** 35 testes Node (2 novos casos da RA: 401 no sorteio e resposta atrasada
  após sair); build; backend 39 testes em PostgreSQL 18 descartável (2 ignorados) e 17 em SQLite.
- **Navegador (Chromium headless com GPU real; câmera e sensores simulados):** as 9 suítes
  passam. `navegacao` (15 verificações: entrada com as duas velas e sem iframe/canvas/áudio,
  8 tamanhos incluindo 320×568 e 3 em paisagem, movimento reduzido sem chamas animadas, ciclo
  de vida da casa) e `ra` (12 verificações: visitante, API fora do ar, login com retorno,
  repetição idempotente, logout, troca de conta, sessão expirada, sorteio anônimo 401,
  permissão negada, câmera ausente/ocupada/incompatível, toques repetidos, saída da página,
  WebGL indisponível e câmera falsa `.y4m` do Chromium), além de `inclinacao`, `interface`,
  `world-integration`, `cards-official`, `assets`, `integration` e `visual`.
- **Webcam física, Firefox e celular físico:** não testados. A câmera foi simulada (stream de
  canvas com os QR do site e o dispositivo falso do Chromium). Desde a mudança para QR por conta, ver [QR-POR-CONTA.md](QR-POR-CONTA.md).

## Requisitos mínimos para a RA

HTTPS (ou `localhost`), navegador com `getUserMedia`, câmera traseira, WebGL 1, ES modules
com *import maps* (Chrome/Edge 89+, Firefox 108+, Safari 16.4+) e JavaScript habilitado.
Leitura das lendas, cadastro e coleção funcionam sem câmera e sem WebGL nos mesmos
navegadores. Não há garantia para todos os aparelhos.

## Roteiro manual curto (celular)

Roteiro atual da versão normal no celular/tablet de toque (sem casa). Os relatos de etapas anteriores neste documento, que citam casa no celular, QR 02 ou três faces, são **históricos** e não valem como execução deste roteiro.

1. Abrir a versão normal pelo endereço HTTPS de teste (não a apresentação do Pages): entrada direta com título, **Abrir câmera**, **Ver álbum**, progresso e última carta; cabeçalho Início · Álbum · Câmera e conta legível; sem "Entrar na casa" nem carregamento da casa; sem rolagem lateral em retrato e paisagem.
2. Deixar a entrada em repouso: anotar fluidez, aquecimento e bateria (não há jardim nem corredor no celular).
3. Inscrever-se com uma conta de teste nova (começa em 0/60), recarregar e conferir o nome no cabeçalho; sair e entrar de novo.
4. Câmera **sem conta** → INICIAR CÂMERA → negar a permissão uma vez (mensagem e TENTAR NOVAMENTE) → permitir: o vídeo aparece, o QR não é lido e há "Entrar para ler o QR". Entrar: volta à câmera logado.
5. Em **Minha conta → Meu QR do baú**, obter o QR da conta (em papel ou outra tela); apontar e medir o tempo até "ABRIR BAÚ"; tocar duas vezes rápido → uma única carta.
6. Virar a carta entre frente e verso, abrir Fontes, conferir o enquadramento em paisagem; selecionar texto ou tocar link não vira a carta. Opcional: "Ativar movimento" (aceitar no iPhone, inclinar, desativar) e, com movimento reduzido no sistema, conferir que a inclinação fica desligada.
7. "Abrir meu grimório" → a carta no Álbum; voltar ao Início e conferir contador e última carta; recarregar e confirmar que persistem.
8. Nova tentativa no mesmo dia com o mesmo QR: deve aparecer o aviso da cota diária, sem carta nova. Receber outra carta em outro dia é um teste separado, feito no dia seguinte (fuso America/Sao_Paulo) — não alterar relógio nem dados reais para simular.
9. Anotar aparelho, sistema, navegador, endereço e resultado em [CHECKLIST-CELULAR.md](CHECKLIST-CELULAR.md).

## Como repetir os testes

Ver [CORRECOES-E-VALIDACAO-LOCAL.md](CORRECOES-E-VALIDACAO-LOCAL.md#como-repetir-os-testes).
