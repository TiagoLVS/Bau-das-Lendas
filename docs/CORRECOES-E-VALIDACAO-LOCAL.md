# Correções e validação local — 30/11/2026

Base: `main` de <https://github.com/TiagoLVS/Bau-das-Lendas>, commit
`89485a08d6864e78266c8829d4c5d4c4073799bf` (conferido com `git fetch`: a `main` remota não
mudou). As melhorias locais de 29/11 foram preservadas; nada foi enviado ao GitHub, publicado
ou implantado. Nenhuma branch alternativa foi usada. A casa foi recuperada dos arquivos da
própria `main` que já estavam na cópia local (`public/casa/`).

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
export BAU_PYTHON=backend/.venv/bin/python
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
| Fontes | Parcial | 4 lendas verificadas | Exibidas no livro | Pesquisa das demais (ver FONTES.md) |
| Artes | Parcial | 9 vinculadas (17/60) | Testes de imagens e cartas | 43 artes a produzir |
| Contas: troca/recuperação de senha, sair de todos, exportar, excluir (etapa 8) | Implementado e testado localmente | `routers/auth.py`, `routers/conta.py`, `services/contas.py`, `Conta.tsx` | pytest (SQLite e PostgreSQL, concorrência real), `contas-browser` | E-mail real não configurado |
| Aviso de privacidade | Implementado, dados administrativos pendentes | `public/privacidade.html` | `contas-browser` | Preencher responsável, contato, base legal, hospedagem, retenção |
| Fontes locais (sem Google Fonts) | Resolvido e testado | `public/fontes/`, CSP | `contas-browser` (nenhuma requisição externa) | — |
| Banco desta máquina na revisão 0002 | Pendente (sua ação) | `database/04_contas_privacidade.sql` | Instalação nova e atualização testadas em banco descartável | Backup + executar no seu pgAdmin |
| Banco desta máquina com artes/fontes novas | Pendente (sua ação) | `02_catalogo.sql` gerado | Seed testado no banco descartável | Executar uma vez no seu pgAdmin |
| RA, câmera e sensores reais | Pendente de hardware | — | Simulados | Celular com HTTPS (roteiro em DESEMPENHO.md) |
