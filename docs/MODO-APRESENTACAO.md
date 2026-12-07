# Modo de apresentação

Versão do Baú das Lendas para **demonstrar na faculdade**: sem conta, sem login, sem dados
pessoais, sem API, banco, e-mail ou Docker, e **sem limite de uma carta por dia**.

```bash
npm run apresentar          # gera/confere o QR, compila e abre o servidor
```

Abra **http://localhost:5176** · QR para imprimir: **`IMPRESSAO/QR-APRESENTACAO-A4.pdf`**

Estado: implementado em 05/12/2026 (etapa 9). Antes este modo aparecia como **adiado**
(`SORTEIO-E-RARIDADES.md`). Ele foi autorizado e feito como um **build separado**. O site normal
continua com conta, QR por conta, sorteio no servidor e uma carta por dia.

## Apresentação × site normal

| | Site normal (`npm start`, porta 5175) | Apresentação (`npm run apresentar`, porta 5176) |
|---|---|---|
| Conta e login | obrigatórios para abrir o baú | não existem |
| Onde fica a coleção | banco PostgreSQL, por conta | **só na memória da aba** |
| Cartas por dia | uma (meia-noite de Brasília) | sem limite |
| QR que abre o baú | o QR da própria conta | o QR único da apresentação (`IMPRESSAO/`) |
| API e banco | necessários | **não usados** (a API pode estar desligada) |
| Pasta compilada | `dist/` | `dist-apresentacao/` |
| Raridades, catálogo, artes, casa, livro, baú | os mesmos | os mesmos |

A apresentação não é um "atalho" do site normal. Ela é outra compilação, escolhida no comando:
`?demo=1`, `?apresentacao=1`, valores no `localStorage` ou cabeçalhos **não** a ligam no site
normal (conferido em teste). No site normal, o QR da apresentação é reconhecido, mas mostra
um aviso e **não concede carta**.

## Instalação inicial (uma vez por computador)

1. **Node.js 22 LTS** ou mais novo (testado com o 24).
2. Na pasta do projeto: `npm install`.

Não precisa de Python, PostgreSQL, `backend/.env`, conta de e-mail nem Docker para apresentar.
Opcional, só para rodar os testes: `npx playwright install chromium` e, para a conferência do
PDF, `poppler-utils` (`pdftoppm`) ou Ghostscript.

## Uso no dia

1. `npm run apresentar` (Windows: no PowerShell, o mesmo comando). Ele:
   - confere se a porta **5176** está livre. Se estiver ocupada, avisa e para, sem encerrar nenhum
     outro programa (use `BAU_APRESENTACAO_PORTA=5177 npm run apresentar`; no PowerShell,
     `$env:BAU_APRESENTACAO_PORTA=5177; npm run apresentar`);
   - gera/confere os arquivos de `IMPRESSAO/`;
   - compila a versão da apresentação (`dist-apresentacao/`; o `dist/` do site normal não é tocado);
   - serve esse build em `http://localhost:5176`. Não é o servidor de desenvolvimento;
   - mostra no terminal um quadro "MODO DE TESTES (APRESENTAÇÃO)" com o progresso temporário, o
     endereço e o caminho do QR para impressão, e confirma "✓ Modo de testes servido em …" quando
     o servidor responde. O `npm start` do site normal não mostra nada disso.
2. Abra **http://localhost:5176** e leia o aviso (abaixo). No canto direito do cabeçalho aparecem
   **Modo de apresentação** e **Progresso temporário · N/60**, no lugar de Entrar/Inscrever-se.
3. **Ctrl+C** no terminal encerra só o servidor que o comando abriu.

### Aviso ao abrir

Ao abrir a página aparece um diálogo por cima de tudo:

> **Modo de testes do Baú das Lendas**
> Esta é uma versão de demonstração do site para apresentação. Não é necessário criar conta e você
> pode abrir vários baús. Seu progresso é temporário: as cartas serão apagadas ao atualizar a
> página ou fechar esta aba.
> [ Entendi, continuar ]

- Aparece ao abrir a apresentação, ao **atualizar** a página e em **outra aba**.
- Depois de dispensado, não volta ao ir ao Álbum, à casa ou à Câmera, nem ao reiniciar a coleção.
- O estado fica só na memória da página: nenhum cookie, `localStorage` ou outro armazenamento.
- Fechar o aviso não liga a câmera, não pede permissão e não sorteia nada.
- Teclado: o foco começa no botão e não sai do diálogo; Enter ou Espaço no botão, ou **Escape**,
  fecham. O fundo não responde enquanto o aviso está aberto. Ao fechar, o foco vai para
  "Entrar na casa" (ou para o menu, se outro painel estiver aberto).
- Em telas pequenas (testado em 320 × 568 e 360 × 640, emulado), o diálogo cabe na tela e rola
  por dentro, se precisar.
- Só existe no build da apresentação; o site normal não tem esse aviso.

### Abrir vários baús

1. Toque em **Câmera** (no cabeçalho, na tela inicial ou na casa) e depois em **INICIAR CÂMERA**;
   permita a câmera.
2. Aponte para o QR impresso, inteiro e com boa luz. Aparece o baú e o botão **ABRIR BAÚ**.
3. **ABRIR BAÚ**: uma carta sorteada sai do baú com a animação de sempre (girar a carta e
   "Ativar movimento" continuam iguais).
4. **NOVO BAÚ**: fecha a carta. O QR pode continuar enquadrado, mas a próxima carta só sai com
   um novo toque em ABRIR BAÚ.
5. **VER NO ÁLBUM** abre o livro nessa carta; **Álbum** mostra todas as cartas da aba.

Ler o QR, deixá-lo parado na frente da câmera ou tocar várias vezes durante a animação não
gera cartas extras: **um toque válido = uma carta**. O sorteio é o mesmo do servidor:
75% comum, 20% rara e 5% lendária (`public/raridades.json`), carta uniforme dentro da
categoria, sem repetidas até completar as 60. Categorias esgotadas saem do sorteio.

### Reiniciar

- **Reiniciar** (cabeçalho) pede confirmação ("Apagar as N cartas desta aba?").
- Com as 60 cartas, aparece **Reiniciar apresentação**, sem confirmação, no cabeçalho e na câmera.
- O reinício apaga a coleção, a abertura pendente e a carta na tela, inclusive no meio da animação.
  Uma resposta atrasada da rodada anterior não devolve nenhuma carta.

### Entrada, carta e luz do baú (etapa 10, valem também para o site normal)

- **Entrada:** além do corredor e do portal, há um pentagrama gasto no piso (parte sai pela borda de
  baixo), manchas e escorridos de sangue antigo nas paredes e duas lanternas de parede acesas. É tudo
  estático, exceto as duas chamas, que ficam paradas com movimento reduzido. Nada disso recebe clique
  ou foco.
- **Carta no Álbum:** toque (celular) ou clique (computador) na carta para virar. Desde a etapa 13
  a carta tem **duas faces** (frente e verso; veja a seção abaixo). A legenda "Toque/Clique na carta
  para virar" também é o botão para teclado (Enter/Espaço). Arrastar, selecionar texto, abrir
  "Fontes", tocar em links e o toque que abriu a carta não viram. Escape fecha a carta e, no segundo
  toque, o Álbum. Etapa 10.4: tocar na arte vira a carta inteira (não uma miniatura dentro dela). O
  Álbum já abre com o contador certo, sem passar por "—/60" com a coleção pronta.
- **Carta na câmera:** tocar na carta revelada vira. Desde a etapa 13, o botão grande GIRAR CARTA deu
  lugar à legenda discreta "Toque/Clique na carta para virar".
- **Luz da revelação:** ao abrir o baú, um brilho quente nasce na abertura, a carta sobe com um
  halo breve e a luz apaga ao terminar (mesmo tempo de antes: 1,75 s). Com movimento reduzido, o
  brilho é fraco e fixo. A animação só apresenta a carta já sorteada: não sorteia de novo nem gasta
  outra abertura. "Reiniciar" e fechar a câmera apagam a luz.
- **Carta inteira na tela (etapa 10.1):** com o QR grande ou perto da câmera, a carta subia para
  fora do topo. Agora ela sai do baú e termina inteira na área útil da câmera (abaixo da linha de
  cima, acima dos controles), reduzida proporcionalmente se não couber; o mesmo vale ao girar o
  celular no meio da revelação. Com movimento reduzido, aparece direto nessa posição.
- **Título sem encobrir a carta (etapa 10.2):** onde a carta termina sobre o título "O ritual de
  descoberta" (celular em pé ou deitado, tablet, computador com o QR à esquerda), o título some
  enquanto a carta sobe e volta ao terminar, ao tocar em NOVO BAÚ, reiniciar, fechar a câmera ou
  deixar a aba. Em telas largas onde a carta não chega a ele, o título fica. FECHAR CÂMERA, a frase de
  estado, o contador e os botões continuam visíveis. Limitação: em celular em pé, a frase de estado
  e o contador ainda passam por cima da carta durante a subida (~1,2 s).

### Carta de duas faces (etapa 13, vale também para o site normal)

A carta aberta no Álbum e a carta revelada na câmera são **a mesma carta**, montada pelo mesmo módulo
(`public/carta-duas-faces.js` + `public/carta-duas-faces.css`):

- **Frente:** a arte oficial inteira, em 2:3, como a própria carta (a moldura impressa faz parte da
  arte; nada de painel ou moldura extra em volta). Sem arte, ou se a imagem falhar, a frente é uma
  carta 2:3 com o número do registro, o nome e "Ilustração pendente" / "Ilustração indisponível" —
  nunca a imagem de outra lenda.
- **Verso:** o mesmo retângulo, com o nome, a origem, o **relato resumido** e, no rodapé, ameaça/encontro
  e o controle discreto **Fontes** (abre a lista por cima do relato, sem aumentar a carta).
- **Virar:** frente → verso → frente, em torno do eixo vertical (0,6 s; sem animação com movimento
  reduzido). Só existe "Frente" ou "Verso" no indicador; não há terceira face.
- **Fora da carta:** a raridade ("Carta rara" etc.) e Fechar (Álbum) / NOVO BAÚ e VER NO ÁLBUM (câmera).
- **Acessibilidade:** a face escondida fica inerte (fora do Tab e do leitor de tela); o foco fica
  preso na carta do Álbum; Escape fecha e devolve o foco a quem a abriu; a legenda tem foco visível.

**Onde ficam os resumos:** `public/resumos-cartas.js`, um texto por ID estável do catálogo (as 60).
Cada um foi escrito a partir do relato completo da própria carta (`historia` em
`public/lendas-ra.json`, às vezes com o lugar/data de `origem`), sem acrescentar fatos. O catálogo, a
API e o SQL continuam com o relato completo; nada é cortado em tempo de execução (sem reticências,
sem `line-clamp`). Tamanho: 26–44 palavras, até ~230 caracteres, para caber **sem rolagem** na menor
carta real (câmera com o celular deitado, ≈ 197 × 296 px, a 14 px). Para mudar um resumo, edite só o
texto do ID e rode `npm test` e `node tests/cartas-duas-faces-browser.mjs`. O verso tem rolagem
própria só como rede de segurança para zoom ou fonte ampliada; no uso comum a 100% as 60 cabem
inteiras, inclusive no celular de 4" deitado (568 × 320, etapa 13.1).

**Carta da câmera em paisagem baixa (etapa 13.1):** com o celular deitado (altura até 560 px), a carta
revelada passa a cobrir também o cabeçalho do site, como a carta do Álbum, para usar a altura toda
(em 568 × 320: 205 × 308 px em vez de 171 × 256). Enquanto isso o cabeçalho fica inerte e o painel
ganha **FECHAR CÂMERA ×**; NOVO BAÚ, VER NO ÁLBUM, fechar a câmera ou girar para retrato devolvem
o cabeçalho na hora.

**Resumos provisórios:** Kappa (058), Kasa-obake (059) e La Ursa (060) não têm história no catálogo
(`lendas-ra.json` e `database/02_catalogo.sql` dizem "Texto em preparação"). O verso deles avisa
que o relato está em preparação; há **57 resumos definitivos e 3 provisórios**. Completar exige
pesquisar relatos e fontes primeiro.

**Arte do verso (ponto único de troca):** hoje o verso usa um fundo provisório de papel feito em CSS.
Quando a arte comum do verso existir:

1. Exporte **uma** imagem 2:3, de preferência **1024 × 1536** em WebP (≈ 100–250 kB). Deixe o
   centro limpo: o texto ocupa a área a ~6–7% das bordas laterais e ~6–7% de cima/baixo.
2. Salve em `public/casa/img/verso-relato.webp` (ou outro nome dentro de `public/`).
3. Em `public/carta-duas-faces.js`, troque `export const ARTE_VERSO = null` por
   `export const ARTE_VERSO = '/casa/img/verso-relato.webp'` (caminho a partir da raiz do site; a
   base `/Bau-das-Lendas/` do Pages é acrescentada sozinha por `recurso()`).
4. Rode `npm run build:apresentacao`, `npm run build:pages` e os testes acima.

A imagem é pedida **uma vez por página**; se falhar, fica o fundo provisório (sem repetir 404). O
texto continua em HTML por cima da arte (selecionável, legível por leitor de tela, sem imagem com
texto embutido).

### Quadros e portas da casa (etapa 10.3, valem também para o site normal)

- **Quadros afastados da parede:** fora de foco, cada quadro fica 6 px à frente da parede, nos dois
  lados. Antes, ele ficava no mesmo plano da parede, e no Firefox a parede, as marcas de sangue ou
  as placas eram desenhadas por cima dele: o quadro piscava, aparecia cortado ou sumia ao andar. O
  foco (o quadro que sai da parede e vira para você) continua igual.
- **Portas fora do lugar dos quadros:** quatro portas mudaram de lugar, cada uma para o vão entre dois
  quadros do mesmo lado e da mesma ala: shoji, porta da ofuda, portão da lua e janela jharokha.
  A porta da Sala do Baú também mudou. As pegadas, a poça e as mãos de sangue ligadas ao shoji e à
  ofuda foram junto. Nenhum quadro, número ou parada da câmera mudou.
- **Clique e toque:** clicar num quadro fora de foco leva até ele; no quadro em foco, abre a carta no
  Álbum. Antes, em alguns pontos, o clique ia para a porta atrás do quadro. No celular deitado, tocar
  no quadro sob a ficha (título e frase da lenda) também funciona.

## Progresso só na memória da aba

As cartas ficam numa variável da página principal da aba e em nenhum outro lugar. Não são
gravadas em `localStorage`, `sessionStorage`, IndexedDB, cookies, Cache Storage, service worker,
arquivos ou no servidor, nem ficam numa fila para sincronizar depois.

| Ação | Coleção |
|---|---|
| Ir de Câmera para Álbum, Início, casa e voltar | **preservada** (a página principal continua aberta) |
| App em segundo plano, trocar de aplicativo, negar a câmera | **preservada** (a câmera pausa a leitura) |
| **Atualizar** a página (F5) | começa vazia |
| **Fechar** a aba e abrir de novo | começa vazia |
| **Outra aba** ou outro aparelho | coleção própria, começa vazia |

Como isso funciona: no site normal, a câmera é outra página (`/ra.html`), e navegar até ela
destruiria a memória da página anterior. Na apresentação, a câmera abre **dentro** da página
principal, num iframe da mesma origem (`/ra-apresentacao.html`), como a casa. A coleção fica na
página principal; a câmera só pede "sortear uma carta" e recebe a resposta por mensagem. Ao
sair da câmera, o iframe é removido e libera a câmera, o leitor de QR, a cena 3D e os listeners.

Limitação: em celulares com pouca memória, o navegador pode descartar uma aba em segundo
plano por conta própria. Ao voltar, ela recarrega e começa vazia. Isso é consequência direta
de não gravar nada.

## O QR para imprimir (`IMPRESSAO/`)

Pasta na raiz do projeto, gerada e conferida por `npm run gerar:qr-apresentacao` (também
executado por `npm run apresentar`). Leia `IMPRESSAO/LEIA-ME.md`.

| Arquivo | Uso |
|---|---|
| `QR-APRESENTACAO-A4.pdf` | **imprimir este**: A4, símbolo vetorial de **8 × 8 cm**, instruções fora da margem branca |
| `QR-APRESENTACAO.png` | 1480 × 1480 px, 40 px por módulo, sem suavização; densidade gravada (8 cm impresso a 100%) |
| `QR-APRESENTACAO.svg` | vetorial, 102,07 mm com a margem |
| `LEIA-ME.md` | como abrir, imprimir, usar e regenerar |

- **Conteúdo:** `BAU_DAS_LENDAS:APRESENTACAO:V1`, um texto fixo e versionado (fonte única:
  `public/qr-apresentacao.js`, usada pelo gerador e pelo leitor). Não contém endereço do site,
  ID de usuário, token, senha ou chave: trocar `localhost` por um endereço HTTPS não exige
  reimprimir.
- QR versão 3 (29 × 29 módulos), correção de erros Q, preto sobre branco, margem de 4 módulos,
  nada desenhado por cima.
- É lido pela **câmera do próprio site**. A câmera comum do celular só mostra o texto.
- O **QR de teste** (`/ra.html#teste-leitura`) continua separado: só confere a leitura. O QR
  pessoal de uma conta não abre baús na apresentação. QRs desconhecidos recebem uma mensagem e
  o leitor continua funcionando.
- Gerado com a biblioteca `qrcode.react` (já dependência do site, usa o `qrcodegen`). A
  conferência decodifica o PNG e o SVG lidos do disco e uma rasterização do PDF, e mede o
  símbolo impresso. O QR não muda ao regenerar.
- Nada é enviado à impressora automaticamente.

Imprima em **A4, tamanho real (100%)**, desmarcando "ajustar à página". Confira com uma régua
que o símbolo mede 8 cm. Prefira papel fosco.

## Câmera: computador e celular

O navegador só libera a câmera em **contexto seguro**: `https://…` ou `http://localhost`.

- **No computador da apresentação** (webcam), `http://localhost:5176` já é seguro: basta
  `npm run apresentar`.
- **No celular**, o endereço precisa ser **HTTPS** e apontar para o computador que roda a
  apresentação. Um endereço HTTP da rede local (`http://192.168.x.x:5176`) **não basta**: a
  câmera fica bloqueada. Além disso, o servidor só escuta em `localhost`.
  Quando houver um endereço HTTPS adequado, por exemplo um proxy reverso com certificado
  confiável **neste computador** (Caddy, nginx) ou a hospedagem de teste de vocês:
  1. o proxy encaminha para `http://localhost:5176`, preservando o cabeçalho `Host`;
  2. libere o nome desse endereço: `BAU_APRESENTACAO_HOSTS=bau.exemplo.com npm run apresentar`.
     Sem isso, o servidor recusa outros nomes com 403;
  3. no celular, abra `https://bau.exemplo.com` (o mesmo QR impresso continua valendo).

  O projeto não abre túnel público nem expõe a rede por conta própria, e não é preciso
  desligar nenhuma proteção do navegador.
- **Pelo GitHub Pages (etapa 11):** depois da publicação, o celular abre
  **https://tiagolvs.github.io/Bau-das-Lendas/**, que já é HTTPS e não depende deste computador.
  Basta permitir a câmera. Publicação, workflow e o que muda em relação ao uso local (sem os cabeçalhos
  de segurança do preview): [GITHUB-PAGES.md](GITHUB-PAGES.md).
- WebGL é necessário para o baú 3D. Sem ele aparece uma mensagem, e o Álbum e a casa
  continuam funcionando.

## Desempenho (notebook com GPU integrada e celulares antigos)

Mesmas otimizações do site normal, sem nenhuma animação contínua nova:

- a casa só carrega em "Entrar na casa" e é descarregada ao abrir Câmera ou Álbum (nunca fica
  escondida rodando);
- Three.js, jsQR e o baú só são baixados depois de INICIAR CÂMERA;
- a leitura do QR acontece de 100 a 200 ms e pausa em segundo plano;
- a cena desenha só quando algo muda;
- as imagens são responsivas.

O catálogo da apresentação (46 kB) só é carregado quando a página precisa dele. Não foi
adicionada nenhuma dependência ao site.

**Casa no celular (etapa 14):** a regra `(hover: none) and (pointer: coarse)` liga o modo toque e o
perfil leve (detalhes e medidas em `docs/CORRECOES-E-VALIDACAO-LOCAL.md`, etapa 14).
- A câmera virtual fica fixa em cada parada e muda só pelas setas (**Carta anterior** / **Próxima
  carta**), com um corte curto.
- Sensores, arraste e roda não mexem na visão.
- Sem `#grao`, sem filtro na cena inteira e com menos trechos montados.
- O laço da casa para quando a câmera está parada. No jardim ele continua, porque a Chapeuzinho e o lobo
  andam.
- No computador nada mudou.
- Relato físico mais recente: no A34/Firefox, em aba privativa, a casa abriu mas travava muito. Que o
  perfil leve resolve isso **ainda precisa ser confirmado no aparelho**.
- Etapa 15: o vídeo de 06/12 (22:54) foi gravado com a versão publicada `519cc10`, **anterior** à etapa 14.
  Nesta etapa:
  - **Ajuda (?):** traz a versão do build, o modo e as consultas de ponteiro/hover, e a escolha **Câmera
    fixa / livre**, válida só na aba;
  - **jardim:** a câmera fica fixa olhando a casa;
  - **barra do navegador:** a barra que aparece e some não reenquadra;
  - **memória:** texturas leves com ¼ dos pixels e chão/teto do corredor em pedaços, com menos memória de
    camadas.

## Roteiro manual no celular (Galaxy A34 / Firefox Android pendente)

A câmera simulada e o Chromium desktop dos testes **não** substituem o aparelho físico nem o
Firefox Android. Depois da publicação (ou num servidor HTTPS local), conferir no **Galaxy A34**:

0. **Versão (etapa 15):** na casa, toque em **?** → **Diagnóstico** e anote a linha **Versão** (deve ser o commit publicado, sem "alterações locais") e **Modo** (esperado: "câmera fixa · perfil leve (automático)"); anote também `hover: none` e `pointer: coarse`. Se o modo aparecer como "câmera livre", use **Fixa · modo leve** na mesma Ajuda e informe os valores das consultas.
1. **Cache frio e depois quente:** abrir em aba anônima/nova, dispensar o aviso ("Entendi, continuar") e tocar em **Entrar na casa**; atualizar e repetir com cache quente. Anotar se o aviso passa de "Abrindo a casa…" / "Preparando o jardim e a entrada…" para o jardim ou se aparece o quadro de erro (anotar o código e a etapa técnica exibidos).
2. **Retrato e paisagem:** girar o aparelho ainda no jardim e dentro do corredor, conferindo se há rolagem lateral, corte ou tela cinza.
3. **Jardim e personagens:** no portão, a visão fica parada olhando a casa — **incline e mova o aparelho, arraste e toque no cenário**: nada deve girar. Chapeuzinho e o lobo continuam atravessando o caminho. Tocar em **SEGUIR AS PEGADAS** (entra direto na 1ª carta, com um corte curto).
4. **Corredor, setas, portas e quadros (etapa 14):** avançar e voltar pelas setas (**Carta anterior** à esquerda, **Próxima carta** à direita). Conferir que cada toque troca uma carta, sem pausa longa, e que a anterior fica apagada na 1ª. Parado numa carta, **inclinar e mover o aparelho e arrastar o dedo na cena**: a visão não pode se mexer. Abrir uma porta pelo toque e tocar no quadro em foco (abre no Álbum). Para voltar ao início, use **Início** no cabeçalho.
4a. **Fluidez (o relato que motivou a etapa 14):** parar numa carta por ~30 s e trocar várias vezes seguidas. Anotar se ainda trava, em que momento (entrada, troca, parado, aparição) e as versões do Android e do Firefox.
5. **Alternar painéis e segundo plano:** ir de Casa → Álbum → Câmera (apontar para `IMPRESSAO/QR-APRESENTACAO-A4.pdf`, abrir baús) → Casa; trocar de aplicativo ou deixar a aba em segundo plano por ~30 s e voltar.
6. **Recuperação de erro (se ocorrer ou simulando modo avião ao entrar na casa):** conferir que **Tentar novamente**, **Voltar ao início** e o cabeçalho continuam operáveis.
7. **Dados para diagnóstico (se a tela vazia persistir):** informar versão exata do Firefox e do Android, se o Chrome no mesmo A34 abre a casa normalmente e o que aparece em **Diagnóstico: etapa / código** (ou no console remoto via `about:debugging`, executando `scripts/medir-casa-console.js`).

Roteiro geral de apresentação (câmera e QR):

1. Abrir o endereço: aparecem "Modo de apresentação" e "0/60".
2. Câmera → INICIAR CÂMERA → permitir. Apontar para o QR impresso a ~25–40 cm: aparece o baú.
3. ABRIR BAÚ → carta (frente = arte inteira); tocar na carta: verso com o relato inteiro, sem rolagem;
   tocar de novo: frente. "Ativar movimento" (iPhone pede permissão). NOVO BAÚ e repetir 5 vezes;
   girar o celular com a carta aberta (deitado, a carta fica à esquerda e os botões à direita).
4. Álbum: 5 cartas. Início → Entrar na casa → selos "no Grimório". Câmera de novo: "5 / 60".
5. Trocar de aplicativo por ~30 s e voltar: as cartas continuam.
6. Atualizar a página: 0/60.
7. Negar a câmera nas permissões do navegador: aparece a mensagem e TENTAR NOVAMENTE; o Álbum funciona.
8. Testar com pouca luz e com reflexo no papel. Se a leitura falhar, aproxime e incline menos.

## Testes

```bash
npm test                          # Node: sorteio/raridades/reinício, builds, QR, leitor, link, casa progressiva
npm run test:qr-apresentacao      # PNG e SVG renderizados no Chromium, PDF rasterizado, regeneração idêntica
npm run build:apresentacao && npm run test:apresentacao   # navegador contra o build, API bloqueada, aviso
npm run build:apresentacao && node tests/cartas-duas-faces-browser.mjs   # carta de duas faces: 60 versos × 7 telas
npm run build:pages && npm run test:pages                 # apresentação na subpasta (/Bau-das-Lendas/)
npm run build:pages && node tests/casa-progressiva-browser.mjs   # carga progressiva, cache, falhas e cancelamento
npm run test:diagnostico          # falha CONTROLADA: confere que as evidências são salvas e a saída é 1
BAU_TEST_ORIGIN=http://localhost:5185 node tests/apresentacao-normal-browser.mjs   # site normal + API de TESTES
```

- `test:apresentacao` sobe o próprio servidor do build na porta 5186 (`BAU_TEST_PORTA_APRESENTACAO`)
  ou usa um já aberto em `BAU_TEST_ORIGIN_APRESENTACAO`.
- `BAU_TEST_RODADA=final-1` identifica a rodada no nome da pasta de evidências.
- O teste do site normal e o de contas criam contas: use uma API ligada a um banco de **testes**,
  nunca o de uso.

**Origem do site de teste (site normal):** `BAU_TEST_ORIGIN` (padrão `http://localhost:5175`).
Se a 5175 estiver ocupada (por exemplo, pelo seu `npm start`), use outra porta para o site de
teste e configure a API de teste de forma coerente: `ALLOWED_ORIGINS=["http://localhost:5185"]` e
`PUBLIC_ORIGIN=http://localhost:5185` (o link de "esqueci minha senha" usa `PUBLIC_ORIGIN`; o
teste de contas exige que o link tenha exatamente a origem de `BAU_TEST_ORIGIN`). Exemplo:

```bash
BAU_API_PORT=8001 ./node_modules/.bin/vite preview --port 5185 --strictPort     # site normal de teste
BAU_TEST_ORIGIN=http://localhost:5185 BAU_TEST_CAIXA=<EMAIL_OUTBOX_DIR da API de teste> \
  BAU_PYTHON=backend/.venv/bin/python node tests/contas-browser.mjs
```

### Evidências e trace (diagnóstico)

Cada execução de `tests/apresentacao-browser.mjs` grava em
`tests/artifacts/diagnostico/apresentacao/<data-hora>-r<rodada>-p<pid>/` (ignorado pelo Git, nunca
sobrescrito):

- `relatorio.json` e `execucao.log`:
  - etapas com início, fim e duração;
  - build, origem, porta, navegador e carga do sistema;
  - última ação e última verificação;
  - erros de console, `pageerror`, requisições que falharam e respostas HTTP ≥ 400;
- na falha: `<contexto>-paginaN.png` e `-estado.json` (URL, `data-*` e status de cada página e
  iframe) e `trace-<contexto>.zip`. Os traces começam antes da primeira ação; numa execução que
  passa, são descartados (`BAU_TEST_TRACE=sempre` para guardar);
- `capturas/`: telas de referência (aviso, carta, Álbum, celular).

Abrir um trace localmente: `npx playwright show-trace tests/artifacts/diagnostico/apresentacao/<pasta>/trace-principal.zip`.

As suítes instrumentadas esperam umas às outras (`tests/artifacts/.fila-navegador.lock`) para não
disputar a GPU; `BAU_TEST_SEM_FILA=1` desliga a espera (fica registrado no relatório).

Resultados: [CORRECOES-E-VALIDACAO-LOCAL.md](CORRECOES-E-VALIDACAO-LOCAL.md#etapa-91--diagnóstico-dos-testes-origem-do-teste-de-contas-e-aviso-da-apresentação-05122026)
(etapa 9.1) e [etapa 9](CORRECOES-E-VALIDACAO-LOCAL.md#etapa-9--modo-de-apresentação-05122026).

## Arquivos

**Novos:**
- `apresentacao/estatico/ra-apresentacao.html` e `ra-apresentacao.js`: câmera da apresentação,
  só no build da apresentação;
- `src/apresentacao/colecao-temporaria.js` (+ `.d.ts`), `sessao.ts`, `CameraApresentacao.tsx`,
  `ControlesApresentacao.tsx` e `AvisoApresentacao.tsx` (aviso ao abrir, etapa 9.1);
- `public/modo.js`, `public/qr-apresentacao.js` e `public/ra.css` (estilo extraído de `ra.html`,
  compartilhado pelas duas câmeras);
- `scripts/apresentar.mjs` e `scripts/gerar-qr-apresentacao.mjs`;
- a pasta `IMPRESSAO/`;
- os testes `tests/apresentacao.test.mjs`, `apresentacao-browser.mjs`,
  `apresentacao-normal-browser.mjs` e `qr-apresentacao-arquivos.mjs`;
- etapa 9.1: `tests/diagnostico.mjs`, `tests/diagnostico-falha-controlada.mjs`,
  `tests/link-redefinicao.mjs` e `tests/link-redefinicao.test.mjs`;
- este documento.

**Alterados (mudanças localizadas):**
- `vite.config.ts`: modo `apresentacao`, `dist-apresentacao/`, porta 5176, `/api` → 404 e CSP
  com o mesmo importmap;
- `package.json`: scripts;
- `.gitignore`: `dist-apresentacao`;
- `src/App.tsx`: câmera como painel, coleção da aba, controles no cabeçalho e mensagens da casa;
- `src/Album.tsx`: coleção temporária sem API; exposição do Saci em outra aba;
- `src/style.css`;
- `public/ra-leitor.js`: fonte de dados opcional, NOVO BAÚ, reinício e avisos de QR desconhecido
  e de QR de apresentação no site normal;
- `public/qr-tracker.js` e `public/qr-pose.js`: alvo do baú conforme o modo e QR de apresentação;
- `public/ra.html`: estilo em `ra.css`;
- `public/ra.js`: no build da apresentação, volta ao início;
- na casa:
  - `public/casa/js/colecao.js` e `main.js`: coleção por mensagem; Câmera e Álbum sem trocar de
    página; exposição em outra aba;
  - `corredor.js`: a porta lateral abre a câmera;
  - `cartas-flip.js`: exposição sem API;
- `tests/qr-tracker.test.mjs` e `tests/qr-pose.test.mjs`: casos novos;
- README e os documentos de acompanhamento.

**Etapa 9.1 também alterou:**
- `src/App.tsx`: aviso e Escape;
- `src/Album.tsx` e `src/Portais.tsx`: Escape vindo de um `<dialog>` não fecha o painel;
- `src/style.css`: estilo do aviso;
- `scripts/apresentar.mjs`: mensagem no terminal;
- `tests/apresentacao-browser.mjs`: etapas instrumentadas, esperas por condição e aviso;
- `tests/apresentacao-normal-browser.mjs`: sem aviso no site normal;
- `tests/contas-browser.mjs`: origem configurada no link;
- `package.json`: `test:diagnostico`.

**Etapa 10 (visual):**
- novos: `public/toque-carta.js`, `scripts/gerar-entrada-ritual.mjs` (gera
  `public/entrada/ritual-*.svg`), `scripts/medir-entrada-bau.mjs` e `tests/escape-paineis-browser.mjs`;
- alterados: `src/App.tsx` (lanternas), `src/Album.tsx`, `src/style.css`, `src/album.css`,
  `public/ra-leitor.js` (luz e toque) e `public/ra.css`.

**Etapa 10.3 (casa):** `public/casa/css/estilo.css` (afastamento dos quadros, ponteiro só no quadro e
nos botões da ficha), `public/casa/js/decor.js` (portas), `public/casa/js/gore.js` (marcas que
acompanham as portas), `public/casa/js/corredor.js` (alvo do clique) e `tests/casa-quadros-browser.mjs` (novo).

**Etapa 12 (carga progressiva e diagnóstico da casa):** `public/casa/js/diagnostico.js` (novo),
`scripts/gerar-jardim-estatico.mjs` (novo, gera `public/casa/img/jardim/*.webp` e
`public/casa/img/texturas/*.webp`), `public/casa/index.html`, `public/casa/css/estilo.css`,
`public/casa/js/corredor.js`, `jardim.js`, `decor.js`, `gore.js`, `texturas.js`, `planta.js`,
`aparicoes.js`, `easter-eggs.js`, `main.js`, `src/App.tsx`, `src/style.css`,
`tests/casa-progressiva-browser.mjs` e `tests/casa-progressiva.test.mjs`.

**Etapa 13 (carta de duas faces):** novos `public/carta-duas-faces.js`, `public/carta-duas-faces.css`,
`public/resumos-cartas.js`, `tests/cartas-duas-faces.test.mjs` e `tests/cartas-duas-faces-browser.mjs`;
alterados `src/Album.tsx`, `src/album.css`, `public/ra-leitor.js`, `public/ra.css`, `public/ra.html`,
`apresentacao/estatico/ra-apresentacao.html`, `public/casa/js/card-view.js` (comentário) e os testes
de navegador que esperavam três faces; removido `src/IllustratedCard.tsx` (sem uso).

O backend não foi alterado: não há bypass da cota e o servidor continua exigindo conta, QR da
conta e uma carta por dia.
