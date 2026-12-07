> **Atualização de 06/12/2026 (etapa 12):** a carga da casa passou a ser progressiva desde a primeira montagem: `corredor.js`, `decor.js::receitas()` e `gore.js::receitas()` guardam apenas descritores leves por trecho de 800 px (sem construir paredes, 60 quadros ou marcas antes do uso) e `jardim.js` carrega o cenário estático em WebPs pré-gerados (`scripts/gerar-jardim-estatico.mjs`) com montagem adiada ao retomar dentro do corredor (`?z=`). O estado das 7 portas fica fora do DOM em `decor.portas` e é reaplicado quando o trecho volta. `js/diagnostico.js` captura erros precoces e confirma `pronta` somente após o primeiro ciclo válido de `quadro()`. Ver `docs/DESEMPENHO.md` e `docs/CORRECOES-E-VALIDACAO-LOCAL.md`.

> **Atualização de 30/11/2026:** esta casa é aberta pelo botão **Entrar na casa** da tela inicial do site (`/`) e fica embutida sob o cabeçalho Início · Álbum · Câmera; Álbum/conta e Início a descarregam. Aberta sozinha, `index.html` redireciona para `/`. O corredor é montado por trechos perto da câmera (`js/corredor.js`, constantes no topo) e as animações ambientes andam no ritmo do laço da casa (`Bau.animacoes`, `js/config.js`); ver `docs/DESEMPENHO.md`. O antigo dossiê da casa foi substituído pelo livro do site: quadros e "VER NO ÁLBUM" abrem a carta no Álbum. As instruções abaixo sobre Live Server são históricas; use `npm start` (README da raiz).

# Baú das Lendas: corredor imersivo

O site é feito só com HTML, CSS e JavaScript, sem instalar nada.

## Como abrir no VS Code
1. Abra esta pasta no VS Code (Arquivo → Abrir Pasta).
2. Instale a extensão **Live Server** (Ritwick Dey).
3. Clique com o botão direito em `index.html` → **Open with Live Server**.

> Também abre com dois cliques no `index.html`, mas pelo Live Server os links `/ra.html` funcionam igual ao seu site.

## Cartas colecionáveis
- No corredor, cada lenda é uma **carta lacrada** pendurada na parede, sem a arte (`js/cartas.js`).
- A janela da carta mostra a padronagem tradicional da ala: grafismo marajoara (Brasil), asanoha (Japão) e jali (Ásia). Por cima vão o lacre com fechadura, o brilho holográfico, o scanner e o número de série.
- Quando você para diante dela, a carta **sai da parede e vira para você**.
- Depois que entra no Grimório, a carta ganha o selo "NO GRIMÓRIO".
- O campo `gravura` em `js/lendas.js` guarda a arte de cada lenda, caso queira mostrá-la depois de revelada.

## Modo projetor (claridade)
- Em `css/estilo.css`, no topo: `--brilho: 1.3;`. Aumente se a sala estiver clara.
- Também dá pra mudar pela URL: `index.html?brilho=1.6`.

## Controles
- **Mouse**: olhar em volta, até ~75° para cada lado (a câmera segue o cursor e tem uma lanterna).
- **Roda do mouse / setas**: andar uma lenda por vez.
- **Clique no quadro** ou **VER NO ÁLBUM**: abre a carta no Álbum do site.
- **Celular/tablet (modo toque, etapa 14)**: câmera fixa em cada parada. **Carta anterior** (seta da
  esquerda) e **Próxima carta** (seta da direita) trocam de parada com um corte curto. Não dá a volta na
  lista: anterior fica desativada na 1ª e próxima na 60ª. SEGUIR AS PEGADAS entra direto na 1ª parada.
  Inclinar o aparelho, arrastar o dedo ou tocar fora dos controles **não** mexe na visão, e o sensor de
  orientação nem é pedido. Tocar no quadro em foco abre o Álbum.

### Modo toque e perfil leve
- Regra (em `js/config.js`): `(hover: none) and (pointer: coarse)`, ou seja, dedo como ponteiro principal
  e sem passar o mouse. Não depende de User-Agent nem da largura. Um computador com mouse numa janela
  estreita continua no modo de computador.
- Perfil leve, automático no modo toque:
  - sem `#grao` (ruído de tela inteira), sem filtro na cena inteira (`#palco`), sem lanterna, sem reflexo
    holográfico e sem filtros por quadro, desfoques ou `backdrop-filter`;
  - texturas `img/texturas/*-leve.webp` com a claridade do filtro já embutida (gere de novo com
    `node scripts/gerar-texturas-leves.mjs` se as texturas originais mudarem);
  - animações ambientes paradas dentro da casa;
  - menos trechos montados (cache 2);
  - quadros da parede só com a miniatura de 320 px;
  - laço da casa parado quando a câmera está parada.
- No jardim a câmera também fica fixa, olhando a casa (etapa 15). O laço da casa para, e só a Chapeuzinho e
  o lobo andam, por um timer leve (~15/s) que para fora do jardim.
- Chão e teto do corredor viram uma camada por pedaço (bem menos memória de rasterização, medido), e as
  texturas leves têm metade da resolução (`node scripts/gerar-texturas-leves.mjs`, gerado do desenho
  original).
- **Ajuda (?)** no rodapé:
  - **Diagnóstico** com a versão do build (`versao.json`), o modo e as consultas de ponteiro/hover;
  - **Câmera fixa / livre**, escolha explícita que vale só na aba, sem nada gravado no navegador.
- Mudanças só de altura (barra do navegador) não reenquadram; largura ou orientação reenquadram a mesma
  carta.
- O `?brilho=` do modo projetor não vale no perfil leve, porque ele não tem o filtro de cena.

## Arquivos
| arquivo | o que faz |
|---|---|
| `index.html` | estrutura: entrada, HUD, dossiê |
| `css/estilo.css` | todo o visual (cores no topo, em `:root`) |
| `js/diagnostico.js` | captura precoce de erros/fases em memória e confirmação do 1º ciclo |
| `js/lendas.js` | **as lendas**: textos e desenhos dos quadros. Para adicionar uma, copie um bloco |
| `js/texturas.js` | aponta para `img/texturas/*.webp` (gerador `procedural` preservado para regenerar) |
| `js/jardim.js` | jardim em montagem progressiva (`img/jardim/*.webp`), janelas vivas, Chapeuzinho e lobo |
| `js/corredor.js` | receitas leves por trecho de 800 px, cache LRU (4), câmera 3D e cancelamento |
| `js/easter-eggs.js` | os easter eggs |
| `js/som.js` | sons sintetizados (sem arquivos de áudio) |
| `js/main.js` | liga tudo: mouse, scroll, ficha, planta, dossiê |

## Alas, portas e aparições
- **Alas**: papel de parede amarelado de casa assombrada (mofo, infiltração, garras, rasgos mostrando a madeira), com o desenho de cada país por cima. Saguão: damasco europeu. Brasil: azulejo colonial. Japão: seigaiha. China: laca com nuvens e greca. Índia: estampa de bloco com buta. Filipinas: banig.
- **Referências**: fanous (Marrocos), papel picado (México), nazar (Turquia), fitas do Bonfim (Bahia), noren, chōchin, teru teru bōzu e tōrō (Japão), lanterna de palácio e portão da lua (China), lamparina de sino, jharokha e cravos (Índia), parol e capiz (Filipinas).
- **Portas** (`js/decor.js`): abrem sozinhas quando você passa perto, ou com um clique. Dentro tem olhos, um rosto ou uma mão. No shoji, primeiro passa uma sombra atrás do papel. Nenhuma porta pode ficar no lugar de um quadro (quadros em 600 + 320·i ±120, pares à esquerda): ao mover ou criar uma porta, use o vão entre dois quadros do mesmo lado. As marcas de `js/gore.js` ligadas ao shoji e à ofuda acompanham a posição deles (etapa 10.3).
- **Carta ilustrada** (`js/card-view.js`, `mountCard`): na página de cartas, a miniatura vira sozinha
  (frente/verso). Com `interativa: false` (usado pelo Álbum do site, etapa 10.4), ela só mostra a arte e
  não é botão: no Álbum, quem vira é a carta inteira (três faces).
- **Quadros na parede**: ficam `--quadro-afastamento` (6 px, em `css/estilo.css`) à frente da parede; no mesmo plano dela, o Firefox desenhava a parede por cima. Os filhos do quadro não recebem o ponteiro: o clique é do quadro inteiro (etapa 10.3).
- **Sangue só como marca** (`js/gore.js`): pegadas descalças, mãos, arrastos e frases escritas a dedo, no chão, nas paredes e no teto. Nada espirra. As marcas viram imagem uma vez só, para ficar leve.
- **Olhos** (`js/olhos.js`): traço fino estilo gravura, pálpebra pesada, íris com fibras. A pupila segue o mouse.
- **Aparições** (`js/aparicoes.js`): sem monstros, acontecem a cada 7–12 s, na parede para onde você está olhando.
  - **Atalhos para a apresentação** (teclado):
    `1` frase se escrevendo · `2` pegadas vindo até você · `3` passos pelo teto · `4` mãos aparecendo · `5` apagão (voltam marcas)
    `6` olhos numa fresta · `7` mão escorregando · `8` rachaduras pulsando · `9` unhas arranhando · `0` gosma escura vazando
- **Planta**: mostra as alas, as cartas (clique para ir), as portas (ficam vermelhas quando abrem) e o cone de visão girando com o mouse.

## Easter eggs
| | como ativar |
|---|---|
| Chapeuzinho e o Lobo | aparecem sozinhos no fundo do corredor a cada ~24 s |
| Pegadas do Curupira | mexa o mouse na ala Brasil (1º quadro). As pegadas apontam ao contrário |
| Hachishakusama | fique 30 s sem mexer em nada: "po… po… po…" e pegadas enormes passam |
| Loira do Banheiro | digite `loira` três vezes |
| Saci | clique no gorro vermelho na parede direita, logo no começo |
| Kisaragi | role além da última lenda |
| Lua cheia | automático em noite de lua cheia real · para testar: `index.html?lua=cheia` |
| Hora morta | automático das 3h às 3h59 · para testar: `index.html?hora=3` |
| Aba | troque de aba e veja o título |
| Console | abra o DevTools (F12) |

## Ligar no seu projeto (React + Vite)
- **Grimório**: em `js/main.js`, o botão salva no `localStorage` e dispara o evento `bau:grimorio`. Troque pela chamada da sua API.
- **RA**: os botões e a porta "Sala do Baú" apontam para `/ra.html` (a câmera; o baú abre com o QR da conta, ver `docs/QR-POR-CONTA.md`).
- **Lendas da API**: troque o array de `js/lendas.js` pela resposta do backend, com os mesmos campos.
