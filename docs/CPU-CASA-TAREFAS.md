# CPU da casa no computador — registro das tarefas

> **Na `new-implements`:** registro tarefa a tarefa da etapa 17, feito na `modo-teste` e mantido como histórico. O
> código da casa resultante foi trazido sem mudança; a validação no normal está em [MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md](MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md).

Registro para retomar o trabalho sem depender do histórico da conversa. Cada tarefa acrescenta sua seção;
as anteriores são preservadas. Nada aqui foi commitado, enviado ou publicado.

Máquina de todas as medições: ASUS VivoBook M1502YA (Ryzen 7 5825U, 16 GB, Radeon integrada), Kubuntu,
**Chromium headless do Playwright** com a GPU real (`--use-angle=gl-egl`), janela 1366 × 768 com mouse,
CPU desacelerada 4× pelo DevTools salvo indicação. Não é Firefox nem medição interativa no navegador do
usuário; os números servem para comparar builds nas mesmas condições.

> ## Estado atual (12/12/2026, tarefa 7N) — substitui as pendências das seções antigas
>
> **Concluída localmente nas condições documentadas, sem commit e sem publicação.** A HEAD `a586863` mais as
> alterações locais.
>
> - **Builds servidos:** `dist*/` preservados, sem substituição.
> - **Itens que a tabela da Tarefa 1 deixava "não começados"** (suítes antigas da casa, vídeo e documentação final)
>   e as pendências das tarefas 5–7M **estão fechados**:
>   - validação em [CORRECOES-E-VALIDACAO-LOCAL.md](CORRECOES-E-VALIDACAO-LOCAL.md), etapa 17, com a tabela por
>     suíte, navegador e ressalva;
>   - desempenho em [DESEMPENHO.md](DESEMPENHO.md), etapa 17;
>   - builds, manifesto e vídeo em `tests/artifacts/cpu-casa/tarefa{7l,7n}/`.
> - **Validação principal:**
>   - `npm test` 77/77 com Pages;
>   - três builds completos (7L);
>   - pytest PostgreSQL 144 aprovados / 13 ignorados, SQLite 71 / 86 (7M);
>   - suítes de navegador 7A.2–7K;
>   - vídeo `fechamento-casa.webm` (7N).
> - **Ganho medido** (Chromium, pares de uma passagem):
>   - carta parada −43% (4×) e −65% (1×) do trabalho do thread principal na parede esquerda;
>   - −20% na direita;
>   - −14% nas trocas, com chegada igual;
>   - −20% na aparição, com pintura +25%;
>   - sem ganho de memória.
> - **Ressalvas que continuam:** câmera sintética; Firefox parcial e só de computador (headless lento); sem A34 nem
>   câmera física; abortos de `bau.glb`/Pages e causa da falha da 7A com trace em aberto.
> - **Leitura das seções seguintes:** "pendente", "não concluída" e "falta" nelas refletem o momento em que cada
>   tarefa terminou. Este resumo prevalece.

---

## Tarefa 1 — retomar e medir (10/12/2026)

**Estado no início:** `pwd` = `.../modo-teste/Bau-das-Lendas`, branch `modo-teste`, HEAD
`a5868638a37ed39c44dab9780f811d9d41f80841`, sem nada staged. Alterações locais preservadas (nenhum
reset/clean):
- casa (trabalho parcial da otimização de CPU): `public/casa/js/{corredor,config,jardim,planta,main}.js`,
  `public/casa/css/estilo.css`;
- medidor e teste: `tests/casa-medida.mjs` (modificado), `tests/casa-agenda-browser.mjs` (novo);
- **não relacionadas à CPU** (pedido separado de 10/12): 10 artes de cartas trocadas e 2 novas
  (`public/casa/img/cartas/`, `public/card-art.js`, catálogo e derivados gerados pelos scripts).

### O que a tentativa interrompida já tinha feito (inspecionado, sem erro de sintaxe)

| Parte | Situação | Onde |
| --- | --- | --- |
| Agendador único (um rAF **ou** um timer), casa dorme quando nada visível muda | pronto | `corredor.js`: `agendar`, `acordar`, `suspender`, fim de `quadro()` |
| Câmera com pose final exata (tolerâncias 0,5 px / 0,02°) e marca da roda que expira | pronto | `corredor.js`: `EPS_Z`, `EPS_ANG`, `cameraEmMovimento` |
| Acordar por evento: mouse (só se mudou), roda, teclas, cliques, `irPara`, `seguir`, `sair`, redimensionar, DOM da cena (MutationObserver), retomada | pronto | `corredor.js`: `olhar`, `andar`, `observarCena`, `aoRetomar` |
| Aba oculta / casa pausada: nada pendente | pronto | `corredor.js` `Bau.suspenderCasa`; `config.js` visibilitychange; `main.js` mensagem `pausar` |
| Animações decorativas: relógio comum de 100 ms (33 ms para ciclos ≤ 1,2 s), degraus escritos só na virada, fora da janela de trechos nada é escrito, fase preservada, lista revisada por evento | pronto | `config.js` `Bau.animacoes` |
| Jardim: personagens ~30 Hz só quando visíveis; invisíveis sem escrita; varanda só quando muda | pronto | `jardim.js` `moverAtores` |
| Planta sem laço próprio (desenhada pelo quadro da casa) | pronto | `planta.js` |
| Scanner da carta por `transform` em vez de `top` | pronto | `estilo.css` |
| Chão/teto: 800 × 1600 px medido; ficou 800 (gancho `?piso=` de experimento já removido) | pronto | `corredor.js` `PEDACO_PISO` |
| Suíte de regressão do agendador (9 verificações; última execução passou) | pronto, a reconfirmar na tarefa 4 | `tests/casa-agenda-browser.mjs` |
| Medidor: janelas de 30 s em cada parede, Layerize/estilo/pintura/composição, latência medida no instante da **escrita** da câmera (MutationObserver) | pronto | `tests/casa-medida.mjs` |
| Suítes antigas da casa, vídeo, documentação final | não começado | tarefa 7 |

Medições anteriores (roteiro completo, mesmas condições) ficam em `tests/artifacts/etapa17/`
(`base*.json`, `depois*.json`; a primeira rodada, com a latência ainda medida pelo rAF da sonda, em
`primeira-rodada/`). Falta `depois-cpu1`. Os builds usados nelas estavam no scratchpad e se perderam;
por isso a base foi refeita abaixo.

### Base imutável para a tarefa 5

- Pasta (ignorada pelo git): `tests/artifacts/cpu-casa/build-base/` — build do Pages / apresentação
  (base `/Bau-das-Lendas/`, `npm run build:pages` com `BAU_PAGES_SAIDA`), com `casa/css/estilo.css` e
  `casa/js/{config,corredor,jardim,main,planta}.js` **trocados pelos de HEAD**. Ou seja: o cenário exatamente
  como publicado em `a586863`; o resto (site e artes das cartas) é a árvore atual, igual nos dois lados.
- Condições, `git status` e sha256 dos arquivos da casa: `tests/artifacts/cpu-casa/build-base.LEIA.txt`.
- O build servido pelo usuário (`dist/`, `dist-pages/`, `dist-apresentacao/`) não foi tocado nesta tarefa.

### Medição curta (uma rodada, um navegador)

Medidor existente com o novo roteiro curto (`BAU_MEDIDA_CURTO=1`, acrescentado nesta tarefa):
entrada → SEGUIR AS PEGADAS → 1ª carta (parede esquerda) parada 7 s com o mouse parado → roda após 3 s
de repouso (3 vezes).

```
BAU_MEDIDA_CURTO=1 node tests/casa-medida.mjs tests/artifacts/cpu-casa/build-base base-curta tests/artifacts/cpu-casa/base-curta.json
```

Resultado da base (CPU 4×), carta parada 7 s:

| Métrica | Valor |
| --- | --- |
| tarefas (Performance.getMetrics, soma do processo da página) | 1182 ms/s |
| quadros pedidos pela casa (rAF) | 45/s |
| quadros desenhados | 15,6/s |
| escritas do transform da câmera | 2,7/s (câmera praticamente parada) |
| script | 105 ms/s |
| estilo (UpdateLayoutTree) / RecalcStyle | 94 / 129 ms/s |
| Layerize | 235 ms/s |
| layout | 73 ms/s |
| pintura (Paint + PrePaint) | 115 ms/s |
| HitTest | 67 ms/s |
| FireAnimationFrame | 179 ms/s |
| composição (DrawAndSwap, fora do thread principal) | 199 ms/s |
| roda após repouso, até a escrita da câmera | mediana 150 ms, p95 193 ms (3 amostras) |
| memória | tiles 199 MB, imagens decodificadas 212 MB, GPU 293 MB, JS 28 MB |

Arquivos: `tests/artifacts/cpu-casa/base-curta.json`, `base-curta.log`; trace e captura no diagnóstico
da execução (`tests/artifacts/diagnostico/casa-medida/…`).

**Parcela dominante:** o trabalho de renderização disparado a cada quadro da casa, não o JavaScript em
si. Layerize (235) + estilo (94–129) + pintura (115) + layout (73) + HitTest (67) ≈ 600 ms/s, contra 105 ms/s
de script. A composição (199 ms/s) roda fora do thread principal. Isso acontece com a câmera parada
(2,7 escritas/s), porque o laço segue pedindo 45 quadros/s e as animações ambientes, avançadas a cada
quadro, invalidam estilo e camadas. Conclusão: o ganho vem de **pedir menos quadros e escrever menos
animações** (tarefas 2 e 3), não de otimizar o código JS.

Observação: as "tarefas" passam de 1000 ms/s porque somam o tempo do processo desacelerado 4× (não é
ocupação de um núcleo). Compare só entre builds nas mesmas condições.

**Verificações realmente executadas nesta tarefa:** inspeção de `git status`/`git diff --stat`;
`node --check tests/casa-medida.mjs`; build do Pages da base (verificação de artefato do `pages.mjs`:
181 arquivos, 184 referências ok); conferência dos arquivos da casa da base com HEAD (`cmp`); uma rodada
curta do medidor (acima). Nenhuma suíte, banco ou API.

**Próximo passo:** tarefa 2. Como a separação da câmera já está implementada, ela deve ser só conferência
e ajuste pequeno, se preciso. Mesmo roteiro curto com o build atual
(`npm run build:pages` com `BAU_PAGES_SAIDA` em pasta ignorada) e `tests/casa-agenda-browser.mjs`.

---

## Tarefa 2 — conferência da câmera (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações locais da tarefa 1 e das artes preservadas.
**Nenhum código alterado nesta tarefa** (nenhum defeito encontrado no recorte).

### Conferido em `public/casa/js/corredor.js` (e entradas em `main.js`)

1. **Pose final exata:** `quadro()` encaixa `camZ`, `yaw` e `pitch` no alvo abaixo de `EPS_Z = 0,5 px` /
   `EPS_ANG = 0,02°`; `aplicarTransformCena` só escreve se o texto do transform mudou; sem movimento
   (`cameraEmMovimento` falso e câmera sem mudança), o laço não pede rAF e dorme em `agendar(...)`.
2. **Acordar sem esperar timer decorativo:** `olhar` (pointermove, só se o valor mudou), `andar` (roda e
   arrastar), `irPara` (setas/PageUp/PageDown, botões, planta), `seguir`, `sair`, `girar` e `posicionar`
   chamam `acordar()` → `agendar(0)`, que **cancela o timer pendente** e pede rAF na hora.
3. **Encaixe, entrada automática e prazos futuros:** `rolouEm` mantém a câmera "em movimento" (rAF, não
   timer) até o encaixe aos 380 ms, e expira fora da faixa de cartas; `e.auto` (SEGUIR AS PEGADAS) mantém o
   rAF até chegar; parado, o próximo instante é `min(animação visível, personagem do jardim, portas 700 ms)`.
4. **Primeiro quadro e "pronta":** `iniciar` pede o 1º rAF diretamente; o 1º ciclo chama
   `Bau.diagnostico.registrarCiclo({ transformAplicada, … })`, que confirma `pronta`.

### Teste executado (um smoke, sem suítes)

Build atual em pasta temporária (`npm run build:pages` com `BAU_PAGES_SAIDA` no scratchpad; builds do
usuário e a base imutável intactos), modo de apresentação sem API, Chromium headless com GPU, 1366 × 768,
**sem desaceleração de CPU**, aparições e easter eggs desligados no smoke. Script e captura final:
`tests/artifacts/cpu-casa/tarefa2/` (`smoke-t2.mjs`, `smoke-t2-final.png`).

| Verificação | Resultado |
| --- | --- |
| casa pronta (1º ciclo confirmado) | ok |
| SEGUIR AS PEGADAS até a 1ª carta: pose final exata, transform igual por 1 s | ok (camZ = alvo −50) |
| mouse acorda a câmera | ok, 31 ms até a escrita do transform |
| roda acorda a câmera | ok, 36 ms |
| encaixe após a roda: carta seguinte, `camZ` = `alvoDe(i)`, `rolouEm` zerado, pose estável | ok (camZ = 270) |
| seta ↓ acorda a câmera e vai à carta seguinte, pose estável | ok, 13 ms (camZ = 590) |
| cartas conferidas nas duas paredes | ok (E e D) |
| erros de página | nenhum |

**Resultado:** aprovado neste recorte. Latências medidas no instante da escrita da câmera, sem CPU 4×;
não comparáveis às da tarefa 1 (que usou CPU 4×).

**Pendências:** tarefa 3 (conferir animações e repouso), tarefa 4 (`tests/casa-agenda-browser.mjs` e
regressões curtas), tarefa 5 (comparação com a base imutável).

---

## Tarefa 3 — conferência das animações e do repouso (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações locais preservadas (casa, medidor, registro,
artes e derivados). **Nenhum código alterado nesta tarefa** (nenhum defeito no recorte).

### Conferido em `public/casa/js/config.js`, `corredor.js` e `jardim.js`

1. **Relógio comum** (`Bau.animacoes`, `config.js`): efeitos lentos num relógio comum de 100 ms
   (`GRADE`); ciclos de até 1,2 s com cadência própria de ~33 ms (`RAPIDO`); personagens do jardim ~30 Hz
   à parte (`jardim.js`, `ATOR_MS`). Não há 10 Hz imposto a tudo.
2. **Degraus** (velas, lâmpadas, REC): instantes de virada calculados dos keyframes (`viradas`); o tempo
   só é escrito quando a virada chega (`ateVirada`), somando o tempo real decorrido → duração e fase
   corretas. Direção não normal ou trecho contínuo caem na cadência contínua.
3. **Fora da vista:** animações de trechos fora de `Bau.trechos.animaEm` não são escritas (`za/zb`
   guardados ao adotar, sem ler layout); o tempo parado é somado quando voltam. Jardim: personagens
   invisíveis recebem só `opacity 0` uma vez; varanda só quando muda.
4. **Próximo prazo:** `avancar(agora)` devolve o próximo instante necessário; `quadro()` agenda
   `min(animação, jardim, portas 700 ms)` sem recalcular a navegação; sem nada pendente
   (`Infinity`), não agenda nada. A lista é revisada só quando o DOM da cena muda (`marcarSuja`).
5. **Porta/aparição em repouso:** o MutationObserver da cena e da camada de eggs acorda a casa; as portas
   que abrem por proximidade são conferidas a cada 700 ms dentro do corredor. **Pausa/retomada:**
   `Bau.suspenderCasa` (mensagem `pausar` e aba oculta) cancela quadro e timer; `Bau.aoRetomar` recebe a
   função de retomada uma única vez por carga da casa; `agendar` nunca deixa rAF e timer juntos.

### Teste executado (um smoke, sem suítes)

Build atual em pasta temporária (scratchpad; builds do usuário e base imutável intactos), apresentação sem
API, Chromium headless com GPU, 1366 × 768, **sem desaceleração de CPU**; aparições e eggs sorteados
desligados, porta e aparição forçadas. Script e captura: `tests/artifacts/cpu-casa/tarefa3/`.

| Verificação | Resultado |
| --- | --- |
| jardim: Chapeuzinho/lobo andam quando visíveis | ok (posição muda; ~30 Hz de processamento — 44 rAF/s pedidos contando os quadros pulados pelo ritmo de 30 Hz) |
| 8 s parado na 1ª carta: câmera estável | ok (transform sem mudança) |
| decoração visível continua animando (não é zero) | ok: 32 animações na janela, 10,2 quadros/s pedidos |
| efeitos lentos no relógio de 100 ms | ok: 10 escritas/s cada |
| ciclos rápidos | nenhum visível nessa parada (os do jardim conferidos acima) |
| degraus só na virada | ok: 0,6–1,4 escritas/s (piscar 6–9 s, REC 1,6 s) |
| fase: contínuas acompanham o relógio real | ok: desvio máx. 6 ms |
| fase: degraus com a aparência do instante esperado (estilo computado) | ok: 5 de 5 |
| fora da janela de trechos | ok: 7 animações, 0 escritas |
| jardim oculto (dentro do corredor) | ok: 0 escritas nos personagens |
| repouso | 10,2 rAF/s e 10,5 timeouts/s (um por tique) |
| mouse após repouso | ok: 23 ms até a escrita da câmera |
| porta (saguão) + aparição forçadas em repouso | ok: porta aberta, 7 nós novos, casa acordou em 11 ms; depois voltou a dormir |
| pausa pela mensagem real do site | ok: sem quadro nem timer pendente; 0 rAF em 2 s |
| retomada | ok: rAF e timer nunca juntos (532 amostras); 10,3 rAF/s, como antes; 1 função em `Bau.aoRetomar` |
| erros de página | nenhum |

A primeira execução teve duas falhas **da sonda**, não da casa: seletor errado dos personagens e uma
checagem de fase que comparava o tempo bruto das animações em degraus (por desenho, ele só avança na
virada). Corrigida a sonda (aparência no instante esperado), a rodada passou inteira.

**Resultado:** aprovado neste recorte (teste funcional; desempenho comparado na tarefa 5).

**Pendências:** tarefa 4 (`tests/casa-agenda-browser.mjs` e regressões curtas), tarefa 5 (comparação com
a base imutável), tarefa 7 (suítes antigas, builds, vídeo e documentação).

---

## Tarefa 4 — regressões do agendador (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações locais preservadas. **Nenhum código alterado.**

### Fonte do resultado

- Resultado anterior da suíte (09/12, 17:30, `tests/artifacts/diagnostico/casa-agenda/2026-12-09T20-30-26…`)
  **não reaproveitado**: `public/casa/js/corredor.js` mudou depois dele (09/12, 22:56 — remoção do gancho
  `?piso=`).
- **Reconfirmado com uma passagem** de `tests/casa-agenda-browser.mjs` (a suíte existente; nenhuma nova
  criada), sozinha, em 10/12:
  `BAU_PAGES_SAIDA=<scratchpad>/pages-t3 node tests/casa-agenda-browser.mjs`.
- Build: o mesmo build temporário do Pages/apresentação da tarefa 3; seus `casa/css/estilo.css` e
  `casa/js/{config,corredor,jardim,main,planta}.js` conferidos **idênticos** aos da árvore atual (`cmp`).
  sha256 desses arquivos e da suíte: `tests/artifacts/cpu-casa/tarefa4/build-sha256.txt`.
- Condições: apresentação sem API/banco, Chromium headless com GPU, 1366 × 768, mouse, sem desaceleração.
- Log: `tests/artifacts/cpu-casa/tarefa4/casa-agenda.log`; registro completo (capturas, console) em
  `tests/artifacts/diagnostico/casa-agenda/2026-12-10T19-13-22-511Z-r1-p19459`.

### Resultado: 9 de 9 verificações passaram

| Caso | Verificação da suíte | Resultado |
| --- | --- | --- |
| animações preservadas (jardim) | Chapeuzinho e lobo continuam andando com a câmera parada | ok |
| estabilização + animações | 1ª carta: pose exata e estável; 10,0 rAF/s; quadro em foco flutua e REC pisca no tempo certo; 7 animações de trechos longe paradas | ok |
| resposta da câmera | acorda no 1º mouse / roda / tecla | ok: 196 / 107 / 254 ms* |
| encaixe após a roda | câmera assenta exatamente numa parada | ok |
| porta/aparição em repouso | porta (saguão) e aparição acontecem; a casa volta a dormir (10,0 rAF/s) | ok |
| giro de easter egg, segundo plano, retomada | giro do Saci completo; aba oculta sem rAF nem timer; retomada sem salto e responde ao mouse | ok |
| sem agendadores/ouvintes duplicados | 3 ciclos de entrada e saída: 4 intervalos e 167 ouvintes por casa, iguais em todos | ok |

\* A suíte mede a resposta por idas e voltas do Playwright (limite 500 ms), não no instante da escrita
da câmera. No instante da escrita, os smokes das tarefas 2 e 3 deram 13–36 ms.

### Evidência complementar (não reexecutada)

- Tarefa 2: pose exata após entrada, mouse, roda e seta; encaixe exato após a roda; cartas nas duas paredes.
- Tarefa 3: cadência de 100 ms dos efeitos lentos; degraus só na virada e com a aparência certa; fase
  das contínuas; jardim oculto sem escrita; **pausa pela mensagem real do site** (`pausar`) e retomada sem
  rAF e timer juntos.

### Lacunas reais (não testadas aqui)

- **Ciclos rápidos (≤ 1,2 s) em cena**, como o balanço da Chapeuzinho/lobo atravessando o corredor (easter
  egg sorteado): a suíte desliga os eggs sorteados; nenhum ciclo rápido estava visível nas paradas testadas.
- **Outros easter eggs com animação** além do giro do Saci (Hachishakusama, Loira, Kisaragi) não são
  exercitados por esta suíte.
- **Pausa pelo site** dentro da suíte: ela usa a aba oculta; a mensagem `pausar` só foi conferida no smoke
  da tarefa 3.
- Tudo sem desaceleração de CPU e em Chromium; Firefox e CPU 4× ficam para as tarefas 5 e 7.

**Pendências:** tarefa 5 (comparação com a base imutável); tarefa 7 (suítes antigas da casa, builds dos três
modos, vídeo, documentação final).

---

## Tarefa 5A — par curto base × otimizado com CPU 4× (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações preservadas; **nenhum código alterado**.
Base imutável conferida (hashes iguais aos de `build-base.LEIA.txt`); build otimizado = build temporário da
tarefa 3, com os hashes da tarefa 4 e a casa idêntica à árvore atual.

**Condições (iguais nos dois):** Chromium headless com GPU real, 1366 × 768, DPR 1, mouse, CPU 4× aplicada
(`cpuAplicada = 4`), roteiro curto do medidor (`BAU_MEDIDA_CURTO=1`): entrada → SEGUIR AS PEGADAS →
1ª carta parada 7 s → roda após 3 s de repouso (3×); sorteios desligados nos dois. Rodados em sequência,
um navegador por vez, sem outra carga. Arquivos: `tests/artifacts/cpu-casa/tarefa5/`
(`base.json`, `otimizado.json`, logs, `CONDICOES.txt`, `otimizado-sha256.txt`).

### Carta parada 7 s (1ª carta, parede esquerda)

Thread principal da página (tempos por segundo de janela; as linhas **não se somam**: "estilo" aparece por
duas fontes, e o quadro de animação inclui o script que roda nele):

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| tarefas (Performance.getMetrics) | 1175,5 ms/s | 668,1 ms/s | −43% |
| script | 105,8 | 43,9 | −59% |
| estilo (RecalcStyle / UpdateLayoutTree no trace) | 130,7 / 95,1 | 66,6 / 54,9 | −49% / −42% |
| layout | 71,2 | 21,9 | −69% |
| Layerize | 238,0 | 154,6 | −35% |
| pintura (Paint + PrePaint) | 104,6 | 66,3 | −37% |
| quadro de animação (FireAnimationFrame, inclui script) | 178,5 | 87,9 | −51% |
| HitTest (no trace) | 70 | 33 | −53% |

Fora do thread principal e contagens:

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| composição (Display::DrawAndSwap, processo de GPU) | 199,4 ms/s | 138,9 ms/s | −30% |
| quadros desenhados | 15,4/s | 11,3/s | −27% |
| rAF pedidos pela casa | 44,9/s | 13,6/s | −70% |
| escritas do transform da câmera | 2,4/s | 1,4/s | −42% |
| timeouts criados pela casa | 0/s | 12,3/s | (novo: o agendador dorme por timer) |

Memória (um despejo no fim da janela, uma amostra de cada lado):

| Memória | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| camadas rasterizadas (tiles) | 199,1 MB | 211,5 MB | +6% |
| imagens decodificadas | 215,3 MB | 219,9 MB | +2% |
| imagens na GPU | 293,2 MB | 305,7 MB | +4% |
| JS + DOM | 27,9 MB | 24,3 MB | −13% |

Resposta da roda após 3 s de repouso, até a **escrita** da câmera (3 amostras):
base mediana 171 ms (p95 178; 178/171/138) → otimizado **65 ms** (p95 87; 65/34/87), −62%.

Entrada até "pronta" (informativo, uma amostra): 1526 → 1079 ms.

### O que este par demonstra (só neste cenário curto)

- Com a câmera parada numa carta, o thread principal da página faz **−43% de trabalho** (1176 → 668 ms/s
  do processo desacelerado 4×; não é porcentagem de um núcleo). Todas as parcelas caíram: script, estilo,
  layout, Layerize e pintura. A composição no processo de GPU caiu 30%.
- A resposta à roda depois do repouso **não piorou**: ficou mais rápida (171 → 65 ms de mediana), porque o
  thread principal está menos ocupado quando o evento chega.
- **Memória sem ganho:** tiles e imagens ficaram iguais ou 2–6% acima (uma amostra; o despejo varia
  entre execuções). JS/DOM −13%. A otimização é de processamento, não de memória.
- A parcela dominante restante continua sendo a renderização: Layerize (155) + estilo (55–67) + pintura
  (66) + layout (22). A janela inclui ~2 s de assentamento do olhar depois do mouse se mover para o centro,
  igual nos dois lados (por isso 13,6 rAF/s, e não os ~10/s do repouso puro medidos na tarefa 3).

### Medições anteriores: o que ainda vale e o que falta

- `tests/artifacts/cpu-casa/base-curta.json` (tarefa 1): mesma base e roteiro, outra sessão. Serve de
  contexto (1182 ms/s, quase igual aos 1176 deste par), não de par.
- `tests/artifacts/etapa17/` (09–10/12, roteiro **completo**, CPU 4× e 1×): o código da casa dos dois
  lados equivale ao de agora (base = HEAD; "depois" só difere pelo gancho `?piso=`, desligado, já removido),
  mas os builds se perderam e as artes das cartas eram as antigas. **Aproveitáveis como contexto** das
  janelas longas (30 s em cada parede, 15/30 trocas, porta/aparição, sorteios ligados, Álbum, fundo e
  ciclos), que este recorte não repete. Ali a carta parada caiu de 832 para 230 ms/s (esquerda) e de
  1095 para 307 ms/s (direita); com sorteios ligados, de 1056 para 689 ms/s.
- **Falta `depois-cpu1`:** sem ele, `base-cpu1.json` não tem par. Só é necessário para afirmar o ganho
  sem desaceleração (o notebook real a 1×). Se for preciso, o caminho mais barato é **um par curto a 1×**
  (base e otimizado na mesma sessão), não a bateria completa.
- **Ainda não medido:** segunda parede, trocas, jardim, porta/aparição sob CPU 4× neste formato
  curto; Firefox; ciclos rápidos em cena. Este par não é suíte funcional com CPU 4× e não valida outros
  computadores nem o A34.

**Situação:** 5A concluída. A tarefa 5 inteira **não** está concluída: falta decidir se o par a 1× e as
janelas longas precisam ser refeitos ou se o contexto de `etapa17/` basta.

---

## Tarefa 5B — par curto base × otimizado sem desaceleração (CPU 1×, 10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações preservadas; **nenhum código alterado**.
Hashes da base iguais aos de `build-base.LEIA.txt`; build otimizado o mesmo da 5A (hashes iguais aos da 5A
e à árvore atual; nenhuma mudança de código desde então).

**Condições:** iguais às da 5A, exceto a CPU: `BAU_MEDIDA_CPU=1` (opção real do medidor; com 1 ele não
chama `Emulation.setCPUThrottlingRate`, e o JSON registra `cpuAplicada = 1` nos dois). Chromium headless com
GPU real, 1366 × 768, DPR 1, mouse, roteiro curto (`BAU_MEDIDA_CURTO=1`), sorteios desligados, mesma janela
de assentamento. Uma passagem de cada, em sequência. Arquivos: `tests/artifacts/cpu-casa/tarefa5b/`
(`base.json`, `otimizado.json`, logs, `base-sha256.txt`, `otimizado-sha256.txt`, `CONDICOES.txt`).

### Carta parada 7 s (1ª carta, parede esquerda), CPU 1×

Thread principal da página (as linhas não se somam; "estilo" vem de duas fontes, e o quadro de animação
inclui o script):

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| tarefas (Performance.getMetrics) | 725,8 ms/s | 256,9 ms/s | −65% |
| script | 51,1 | 16,6 | −68% |
| estilo (RecalcStyle / UpdateLayoutTree) | 73,9 / 44,2 | 25,2 / 18,8 | −66% / −57% |
| layout | 39,2 | 9,4 | −76% |
| Layerize | 112,7 | 56,3 | −50% |
| pintura (Paint + PrePaint) | 47,8 | 26,6 | −44% |
| quadro de animação (FireAnimationFrame) | 84,9 | 31,6 | −63% |

Fora do thread principal e contagens:

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| composição (Display::DrawAndSwap, processo de GPU) | 378,4 ms/s | 194,8 ms/s | −49% |
| quadros desenhados | 31,1/s | 12,3/s | −60% |
| rAF pedidos na casa | 212,6/s | 17,7/s | −92% |
| escritas do transform da câmera | 4,3/s | 2,0/s | −53% |
| timeouts criados pela casa | 0/s | 13,4/s | (o agendador dorme por timer) |

Memória (observação: um despejo por lado; não indica ganho nem vazamento):
tiles 203,2 → 211,3 MB; imagens decodificadas 218,2 → 223,3 MB; imagens na GPU 297,6 → 305,8 MB;
JS + DOM 26,2 → 25,2 MB.

Roda após 3 s de repouso, até a **escrita** da câmera (3 amostras): base mediana 18 ms (p95 34;
18/34/11) → otimizado 26 ms (p95 33; 33/26/17). **Sem ganho de resposta a 1×:** a mediana ficou 8 ms
maior (menos de um quadro de 60 Hz), e o p95 igual. Explicação provável: a base já tem um quadro pedido
quando o evento chega, enquanto o otimizado acorda do repouso e pede o quadro. Com 3 amostras, é uma
observação, não uma diferença estabelecida.

Entrada até "pronta" (informativo): 627 → 452 ms.

### Conclusão sobre CPU 1× (só este par)

- Com a câmera parada, o thread principal da página cai de 726 para 257 ms/s (−65%), e a composição no
  processo de GPU cai pela metade (378 → 195 ms/s; −49%). Os quadros desenhados vão de 31 para 12 por
  segundo. ms/s não é porcentagem de um núcleo.
- A resposta à roda fica na mesma faixa (18 × 26 ms de mediana), sem a vantagem vista a 4×.
- A base pede 212,6 rAF/s nesta janela (o laço da casa, o da planta e o dos efeitos a cada atualização da
  tela, contando os quadros pulados pelo ritmo de 30 Hz); o otimizado, 17,7/s (inclui o assentamento do olhar).

### Situação da tarefa 5

- **5A** (CPU 4×) e **5B** (CPU 1×) concluídas, cada uma com seu próprio par. `base-cpu1.json` antigo
  (`etapa17/`) não é usado na conclusão; o par 1× desta tarefa substitui a falta de `depois-cpu1`.
- Ainda não medido no formato curto: segunda parede, trocas, jardim, porta/aparição. Contexto longo
  disponível em `tests/artifacts/etapa17/` (ver 5A).
- Pendências funcionais: Firefox, ciclos rápidos em cena, outros easter eggs animados, pausa pelo site
  dentro da suíte. A otimização **não** está declarada validada como um todo; outros computadores e o A34
  não foram medidos.

---

## Tarefa 5C — par curto na 1ª carta da parede direita, CPU 4× (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações preservadas; **nenhum código de produção
alterado**. Base conferida contra `build-base.LEIA.txt`; build otimizado o mesmo da 5A/5B (hashes iguais,
casa idêntica à árvore atual; nenhuma mudança desde a 5B).

**Ajuste no medidor (só o roteiro curto; padrão inalterado):** `tests/casa-medida.mjs` ganhou
`BAU_MEDIDA_CURTO_CARTA=n` (avança n cartas pelo botão "próxima", o mesmo caminho do roteiro completo para
chegar à parede direita; padrão 0 = 1ª carta, esquerda) e `BAU_MEDIDA_CURTO_RODA=0` (pula a medida da roda;
padrão: mede). O roteiro curto também passou a gravar a carta medida (`cartaCurta`) e uma captura dela.

**Carta:** a casa alterna as paredes pelo índice (`corredor.js`: par = esquerda, ímpar = direita). Índice 1,
`a-maldicao-de-kayako-saeki`, nº 2, lado D, `camZ` = alvo 270 nos dois builds; capturas idênticas no
enquadramento (`base-carta.png`, `otimizado-carta.png`).

**Condições:** Chromium headless com GPU real, 1366 × 768, DPR 1, mouse, `cpuAplicada = 4` nos dois, sorteios
desligados, mesma janela (mouse ao centro e 7 s parado), sem roda. Uma passagem de cada, em sequência.
Comando e detalhes: `tests/artifacts/cpu-casa/tarefa5c/CONDICOES.txt`.

### Carta parada 7 s (nº 2, parede direita), CPU 4×

Thread principal da página (as linhas não se somam):

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| tarefas (Performance.getMetrics) | 1221,6 ms/s | 974,1 ms/s | −20% |
| script | 103,4 | 57,3 | −45% |
| estilo (RecalcStyle / UpdateLayoutTree) | 137,6 / 96,3 | 89,9 / 64,6 | −35% / −33% |
| layout | 63,0 | 30,6 | −51% |
| Layerize | 241,4 | 200,7 | −17% |
| pintura (Paint + PrePaint) | 106,4 | 97,4 | −8% |
| quadro de animação (FireAnimationFrame) | 179,7 | 106,5 | −41% |

Fora do thread principal e contagens:

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| composição (Display::DrawAndSwap, processo de GPU) | 237,1 ms/s | 205,0 ms/s | −14% |
| quadros desenhados | 16,9/s | 15,4/s | −9% |
| rAF pedidos na casa | 36,0/s | 14,0/s | −61% |
| escritas do transform da câmera | 2,6/s | 1,4/s | −46% |
| timeouts criados pela casa | 0/s | 12,7/s | (agendador por timer) |

Memória (observação, um despejo por lado): tiles 279,1 → 286,7 MB; imagens decodificadas 254,5 → 261,4 MB;
imagens na GPU 392,7 → 400,3 MB; JS + DOM 31,3 → 29,2 MB. Mais memória que na 1ª carta nos dois lados
(mais decoração da ala Japão à vista), sem diferença relevante entre eles.

### Leitura (só este par)

- Há ganho, **menor que na parede esquerda**: −20% de tarefas no thread principal e −14% de composição.
  Script, estilo e layout caem de 35 a 51%, mas Layerize (−17%) e pintura (−8%) quase não caem, e os
  quadros desenhados ficam em ~15/s nos dois.
- Os rAF caem 61%, mas isso **não** se converte na mesma proporção em processamento: nessa vista (ala Japão,
  53 animações na casa, lanternas, tōrō e porta com ofuda à vista) as decorações visíveis no relógio de
  100 ms continuam invalidando camadas e pintura a cada tique. A parcela dominante que sobra é
  Layerize + pintura dessas decorações.
- Diferença em relação às janelas longas antigas (`etapa17/`, 30 s na mesma parede: 1095 → 307 ms/s): numa
  janela de 7 s pesa mais o assentamento do olhar depois de o mouse ir ao centro (igual nos dois lados). Não
  investigado nesta tarefa; fica como observação, não como conclusão.

**Situação:** só a **5C** concluída. Pendentes da tarefa 5: trocas repetidas e porta/aparição no formato
curto; demais cenários não revalidados (jardim, Álbum, fundo, ciclos). Pendências funcionais: Firefox,
ciclos rápidos em cena, outros easter eggs animados, pausa pelo site dentro da suíte. A tarefa 5 **não**
está concluída como um todo, e a otimização não está declarada validada.

---

## Tarefa 5D — par curto com 6 trocas por "próxima", CPU 4× (10/12/2026)

**Observação de escopo:** o arquivo da tarefa 5D não veio anexado (a mensagem trouxe este registro). As
condições seguiram as convenções da 5A/5C e o pedido da mensagem ("comparar apenas as seis trocas").

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações preservadas; **nenhum código de produção
alterado**. Base conferida contra `build-base.LEIA.txt`; otimizado = mesmo build da 5A–5C (hashes iguais).

**Ajuste no medidor (roteiro curto; padrão inalterado):** `BAU_MEDIDA_CURTO_TROCAS=n` mede n cliques em
"próxima" **no lugar** da carta parada: o trace e as métricas cobrem a sequência inteira (a janela de
`parado()` aceita uma ação e passa a usar a duração real), e cada troca registra a resposta (clique → 1ª
escrita da câmera) e o assentamento (clique → última escrita, com 300 ms sem mudança).

**Condições:** Chromium headless com GPU real, 1366 × 768, DPR 1, mouse, `cpuAplicada = 4` nos dois, sorteios
desligados, sem roda. Partida na 1ª carta (nº 1, esquerda, `camZ` = alvo −50), mouse ao centro, 6 trocas
(índice final 6 nos dois). Base primeiro, otimizado em seguida. Arquivos: `tests/artifacts/cpu-casa/tarefa5d/`
(`base.json`, `otimizado.json`, logs, hashes, `CONDICOES.txt`, capturas finais).

### Resposta e assentamento por troca (6 amostras)

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| resposta (clique → 1ª escrita da câmera), mediana | 115 ms | 45 ms | −61% |
| resposta, p95 | 180 ms | 129 ms | −28% |
| assentamento, mediana | 3428 ms | 2464 ms | −28% |
| assentamento, p95 | 3527 ms | 2667 ms | −24% |
| tarefas longas (> 50 ms) somadas nas 6 trocas | 246 | 139 | −43% |
| maior tarefa longa | 372 ms | 369 ms | igual |

Amostras [resposta, assentamento] em ms — base: [180, 3398] [115, 3041] [89, 3527] [121, 3428] [108, 3439]
[127, 3475]; otimizado: [129, 455] [52, 2179] [42, 2667] [51, 2497] [45, 2499] [41, 2464]. O
assentamento de 455 ms da 1ª troca otimizada é provavelmente artefato da sonda (uma tarefa longa de ~370 ms
interrompe as escritas por mais de 300 ms e a sonda conclui cedo); as outras 5 ficam em 2,2–2,7 s.

### Trabalho durante a sequência (por segundo de janela)

Thread principal (as linhas não se somam):

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| tarefas (Performance.getMetrics) | 1295,7 ms/s | 1243,0 ms/s | −4% |
| script | 97,7 | 82,6 | −15% |
| estilo (RecalcStyle / UpdateLayoutTree) | 173,5 / 110,2 | 150,3 / 107,4 | −13% / −3% |
| layout | 58,0 | 45,9 | −21% |
| Layerize | 268,3 | 262,7 | −2% |
| pintura (Paint + PrePaint) | 148,3 | 173,1 | +17% |
| quadro de animação (FireAnimationFrame) | 177,7 | 162,0 | −9% |

Fora do thread principal e contagens:

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| composição (Display::DrawAndSwap, processo de GPU) | 236,2 ms/s | 243,2 ms/s | +3% |
| quadros desenhados | 29,7/s | 35,0/s | +18% |
| rAF pedidos na casa | 43,5/s | 27,0/s | −38% |
| escritas da câmera | 7,3/s | 7,9/s | +8% |

Memória (observação, um despejo por lado): tiles 323,3 → 340,1 MB; imagens decodificadas 196,9 → 202,0 MB;
imagens na GPU 417,7 → 434,5 MB; JS + DOM 35,7 → 33,6 MB.

### Leitura (só este par)

- **Em movimento, a otimização não reduz o trabalho por segundo** (−4% de tarefas; Layerize e composição
  iguais): com a câmera andando, a casa precisa dos quadros, como previsto. Ela não pretendia baixar esse
  custo, e não o baixou.
- **A resposta e o assentamento melhoram:** a câmera reage mais cedo ao clique (115 → 45 ms) e chega ao fim
  ~1 s antes (3,4 → 2,5 s), com menos tarefas longas. Com o thread principal menos disputado, o navegador
  também desenha mais quadros por segundo (29,7 → 35,0) durante o movimento. Como cada troca dura menos, o
  trabalho **total** da sequência também cai (estimativa pela soma das durações: ~22 s × 1296 ms/s na base,
  ~15 s × 1243 ms/s no otimizado); a janela exata não é gravada no JSON, por isso é só estimativa.
- Coerente com a rodada longa antiga (`etapa17/`, 15 trocas: base 48 ms / 2,5 s; depois 15 ms / 1,7 s),
  que não é usada como par.

**Situação:** só a **5D** concluída. Pendentes da tarefa 5: porta/aparição no formato curto; jardim, Álbum,
fundo e ciclos não revalidados. Pendências funcionais: Firefox, ciclos rápidos em cena, outros easter
eggs animados, pausa pelo site dentro da suíte. A tarefa 5 não está concluída como um todo, e a
otimização não está declarada validada.

---

## Tarefa 5D.1 — trocas com sonda corrigida: 3 avanços e 3 retornos, CPU 4× (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações preservadas; **nenhum código de produção
alterado**. Base conferida contra `build-base.LEIA.txt`; otimizado = mesmo build da 5A–5D (hashes iguais,
casa idêntica à árvore atual).

### A 5D passa a ser preliminar

Conferido nos arquivos da 5D: o JSON não grava a duração da janela, e o registro da execução só tem
início/fim da rodada inteira. Portanto:
- a **redução do trabalho total da 5D não está demonstrada** (a estimativa por soma de assentamentos fica
  retirada);
- a explicação dos 455 ms da 1ª troca (tarefa longa interrompendo as escritas) **continua hipótese**: não há
  linha do tempo para conferir;
- o "assentamento" da 5D era o instante da **última escrita** seguida de 300 ms sem escrita: isso não prova
  chegada, e a base antiga continua escrevendo variações invisíveis por muito tempo (cauda assintótica);
- os rAF da 5D incluíam os quadros da própria sonda nos dois lados.

### Ajuste mínimo no medidor (`tests/casa-medida.mjs`; modos e padrões preservados)

- `BAU_MEDIDA_CURTO_IDAVOLTA=n`: n cliques em **"próxima"** e n em **"anterior"** (botões reais), cada um
  esperando a chegada ao destino; para e guarda a evidência se uma troca não for aceita ou não chegar.
- **Critério de chegada** (igual nos dois builds): `e.i` = destino e `|camZ − alvoDe(destino)| ≤ 1 px` em
  **3 quadros observados distintos e seguidos**. Conta quadros, não tempo, então uma lacuna de observação
  não vira estabilidade (a maior lacuna é gravada). Não exige imobilidade da base.
- Por troca: IDs/índices de origem e destino, aceita, instante do evento (timeStamp do clique), resposta
  (até a 1ª escrita do transform), chegada (até o 1º dos 3 quadros), pose final e tarefas longas.
- Janela de medida: `parado()` grava agora `duracaoMs`, `tarefasMsTotal`, `composicaoMsTotal` e
  `layerizeMsTotal`, além dos valores por segundo. As esperas (idas e voltas do Playwright entre trocas) são
  a janela menos a soma das chegadas.
- A sonda usa o rAF original (`window.__rafSonda`), fora da contagem de rAF da casa.

**Defeito da sonda encontrado e corrigido nesta tarefa:** no primeiro par, o clique só era lido no quadro
seguinte da sonda, e a 1ª escrita da câmera podia ser ignorada (respostas de 200–387 ms). As chegadas
estavam certas; as respostas, não. O par foi guardado em `tarefa5d1/v1-resposta-invalida/`, a sonda passou
a ler o clique também no MutationObserver, e o par foi repetido **uma vez**.

### Par corrigido (válido)

Condições: Chromium headless com GPU real, 1366 × 768, DPR 1, mouse, `cpuAplicada = 4` nos dois, sorteios
desligados; base primeiro, otimizado em seguida. Plano 0→1→2→3→2→1→0: Loira do Banheiro → Kayako →
Kiyohime → Tamamo-no-Mae → Kiyohime → Kayako → Loira do Banheiro. **As 6 trocas foram aceitas e chegaram
ao destino nos dois builds**, terminando no índice 0. Pose final: base a 0,21–0,23 px do alvo (a cauda
assintótica), otimizado exatamente no alvo. Arquivos: `tests/artifacts/cpu-casa/tarefa5d1/`.

Por troca [resposta, chegada] em ms:

| Troca | Base | Otimizado |
| --- | --- | --- |
| 0 → 1 (Loira → Kayako) | 160 / 1413 | 158 / 1364 |
| 1 → 2 (Kayako → Kiyohime) | 119 / 1022 | 105 / 978 |
| 2 → 3 (Kiyohime → Tamamo) | 104 / 1267 | 98 / 1209 |
| 3 → 2 (Tamamo → Kiyohime) | 178 / 1222 | 181 / 1266 |
| 2 → 1 (Kiyohime → Kayako) | 129 / 1138 | 104 / 1078 |
| 1 → 0 (Kayako → Loira) | 136 / 1151 | 132 / 1137 |

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| resposta, mediana (média dos dois centrais) | 132,5 ms | 118,5 ms | −10,6% |
| chegada, mediana (média dos dois centrais) | 1186,5 ms | 1173 ms | −1,1% |
| resposta / chegada, maior das 6 (o "p95" do medidor, com 6 amostras) | 178 / 1413 ms | 181 / 1364 ms | +2% / −3% |
| janela real | 12 420 ms | 11 989 ms | −3% |
| movimento (soma das chegadas) | 7 213 ms | 7 032 ms | −3% |
| esperas entre trocas (Playwright) | 5 207 ms | 4 957 ms | −5% |
| **trabalho total do thread principal** (TaskDuration) | **18 040 ms** | **15 444 ms** | **−14%** |
| composição total (processo de GPU) | 4 055 ms | 3 920 ms | −3% |
| Layerize total | 3 155 ms | 3 166 ms | 0% |
| tarefas longas (> 50 ms) na janela | 111 (8,9/s; soma 9 556 ms; maior 335) | 104 (8,7/s; soma 8 974 ms; maior 318) | −6% em número |

Por segundo de janela (thread principal; as linhas não se somam):

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| tarefas | 1452,5 ms/s | 1288,2 ms/s | −11% |
| script | 101,1 | 73,8 | −27% |
| estilo (RecalcStyle / UpdateLayoutTree) | 160,2 / 101,1 | 136,3 / 99,8 | −15% / −1% |
| layout | 65,6 | 49,8 | −24% |
| Layerize | 254,0 | 264,1 | +4% |
| pintura | 184,6 | 184,7 | 0% |
| composição (processo de GPU) | 326,5 | 326,9 | 0% |
| quadros desenhados | 48,3/s | 45,4/s | −6% |
| rAF da casa (sem a sonda) | 39,1/s | 16,8/s | −57% |

Memória (observação, um despejo por lado): tiles 319,2 → 323,2 MB; imagens decodificadas 231,8 → 229,9 MB;
imagens na GPU 434,9 → 438,9 MB; JS + DOM 34,5 → 32,6 MB.

**Correção do resumo (tarefa 5E, sem nova execução):** a primeira versão desta tabela usou a `mediana()`
do medidor, que com número par de amostras toma o **menor dos dois valores centrais**: resposta
129 → 105 ms (−19%) e chegada 1151 → 1137 ms (−1%). Com a mediana usual (média dos dois centrais), recalculada
dos JSONs, os valores são os da tabela acima. Dados brutos inalterados. O trabalho total não depende disso.

### Leitura (só este par)

- **Chegada ao destino praticamente igual** (1186,5 × 1173 ms de mediana). O ganho de ~1 s no "assentamento"
  da 5D vinha do critério antigo (última escrita), que media a cauda invisível da base, não uma chegada
  mais rápida. Agora a base fica a ~0,2 px do alvo e o otimizado encaixa exatamente.
- **Resposta ao clique:** mediana 132,5 → 118,5 ms (−10,6%); o maior valor fica igual. Diferença pequena, com 6 amostras.
- **Trabalho total do thread principal −14%** (18,0 → 15,4 s em janelas de duração parecida, −3%): é a
  redução demonstrada nas trocas. Vem de script, estilo e layout; Layerize, pintura e composição ficam
  iguais em movimento, como esperado.
- As tarefas longas são quase as mesmas (111 × 104; 8,9 × 8,7 por segundo): não há demonstração de menor
  frequência delas.

**Situação:** recorte das trocas (ida e volta) **concluído** com sonda válida. A 5D fica como preliminar.
Pendentes da tarefa 5: porta/aparição no formato curto; jardim, Álbum, fundo e ciclos não revalidados.
Pendências funcionais: Firefox, ciclos rápidos em cena, outros easter eggs animados, pausa pelo site dentro
da suíte. A tarefa 5 não está concluída como um todo.

---

## Tarefa 5E — uma porta e uma aparição forçadas, CPU 4× (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações preservadas; **nenhum código de produção
alterado**. Base conferida contra `build-base.LEIA.txt`; otimizado = mesmo build da 5A–5D.1 (hashes iguais).
`decor.js`, `aparicoes.js` e `gore.js` são iguais nos dois lados (sem mudança desde HEAD). Nesta tarefa
também foi corrigido o resumo de medianas da 5D.1 (ver nota na seção 5D.1).

**Ajuste no medidor (roteiro curto; padrões preservados):** `BAU_MEDIDA_CURTO_EFEITOS=<id da porta>` mede, com
a câmera em repouso (critério da 5D.1 + 1,5 s), a porta e depois a aparição em **janelas fixas** a partir do
gatilho real, cada uma seguida de 3 s de repouso medidos. A sonda marca o gatilho, a 1ª mudança visível (1º
quadro em que o estilo computado difere do inicial, com rAF fora da contagem da casa e encerrado ao ver a
mudança) e a linha do tempo por MutationObserver; não escreve estilos.

**Cenários (iguais nos dois builds):** carta nº 2 (*A Maldição de Kayako Saeki*, parede direita), `camZ` = 270,
yaw 19,98°, mouse ao centro, sorteios desligados, `cpuAplicada = 4` nos dois.
- **Porta:** "Porta selada com ofuda" (`ofuda`, parede direita, prof 1880), visível no centro-direita.
  Gatilho `Bau.decor.clicarPorta('ofuda')`. Ciclo nominal: abre (1,5 s), aberta 4,2–6,0 s (sorteio do próprio
  `decor.js`, não alterado), fecha (1,5 s), estado liberado 0,9 s depois. **Janela fixa: 9000 ms.**
- **Aparição:** "frase se escrevendo" (`Bau.aparicoes.escrita`), ciclo nominal de 6 s (traço, preenchimento,
  gotas). **Janela fixa: 7000 ms.** Frase e posição são sorteadas pelo produto: "por que você veio" (base) e
  "ela está atrás de você" (otimizado).

Arquivos: `tests/artifacts/cpu-casa/tarefa5e/` (JSONs, logs, hashes, `CONDICOES.txt`, capturas
`*-porta.png` aos 2 s e `*-aparicao.png` aos 4 s).

### Funcionamento (os dois builds)

| | Base | Otimizado |
| --- | --- | --- |
| porta: gatilho → 1ª mudança visível | 33 ms | 10 ms |
| porta: abriu / fechou (classe) | 5 ms / 4339 ms | 3 ms / 5377 ms (o tempo aberta é sorteado pelo produto) |
| porta: estado final | fechada, folha no transform inicial | fechada, folha no transform inicial |
| aparição: gatilho → nó na cena / 1ª mudança visível | 37 / 210 ms | 38 / 123 ms |
| aparição: término | 5 de 5 animações terminadas, marca na cena | 5 de 5 terminadas, marca na cena |

Uma ocorrência de cada: os tempos até a 1ª mudança visível não sustentam percentis nem garantias. No otimizado
a casa acorda pelo MutationObserver; na base o laço já está rodando.

**Limite da evidência visual:** a porta aparece aberta na captura (e a planta mostra "PORTA ABERTA"). A
aparição foi escrita na parede direita, na faixa sorteada pelo produto, e ficou **quase toda atrás do painel
da planta**: só o fim da frase aparece na borda. O trabalho de renderização acontece mesmo assim, mas a
aparição não estava plenamente visível.

### Trabalho em cada janela (totais e por segundo)

Porta (janela fixa de 9 s):

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| duração real da janela | 9034 ms | 9006 ms | 0% |
| **trabalho total do thread principal** | **11 243 ms** | **7 616 ms** | **−32%** |
| tarefas por segundo | 1244,5 ms/s | 845,6 ms/s | −32% |
| script / estilo (RecalcStyle) / layout | 97,8 / 133,8 / 61,6 ms/s | 45,7 / 77,5 / 28,4 ms/s | −53% / −42% / −54% |
| Layerize (total / por s) | 2149 ms / 237,9 | 1577 ms / 175,1 | −27% / −26% |
| pintura | 110,3 ms/s | 83,9 ms/s | −24% |
| composição (processo de GPU; total / por s) | 2592 ms / 286,9 | 2121 ms / 235,5 | −18% |
| quadros desenhados | 29,8/s | 27,8/s | −7% |
| rAF da casa | 43,4/s | 14,2/s | −67% |

Aparição (janela fixa de 7 s):

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| duração real da janela | 7038 ms | 7005 ms | 0% |
| **trabalho total do thread principal** | **8 397 ms** | **6 657 ms** | **−21%** |
| tarefas por segundo | 1193,1 ms/s | 950,3 ms/s | −20% |
| script / estilo (RecalcStyle) / layout | 78,2 / 132,0 / 61,1 ms/s | 43,4 / 81,0 / 26,2 ms/s | −45% / −39% / −57% |
| Layerize (total / por s) | 1645 ms / 233,8 | 1176 ms / 167,8 | −29% / −28% |
| pintura | 127,0 ms/s | 145,1 ms/s | +14% |
| composição (total / por s) | 2026 ms / 287,8 | 1758 ms / 251,0 | −13% |
| quadros desenhados | 26,4/s | 29,4/s | +11% |
| rAF da casa | 39,5/s | 12,6/s | −68% |

A pintura e os quadros da aparição sobem um pouco no otimizado: a frase é outra (sorteada) e a animação
de traço do SVG é pintada a cada quadro pelo navegador nos dois. Uma ocorrência; não é conclusão.

> **Nota (tarefa 5E.1):** a comparação da aparição desta seção é **exploratória** — frases e posições sorteadas
> diferentes nos dois builds e a marca quase toda atrás da planta. A comparação com cenário igual e visível
> está na 5E.1. Os números da **porta** ficam como observação desta rodada: o tempo aberta foi sorteado pelo
> produto (4,3 s na base, 5,4 s no otimizado), então o ciclo não foi idêntico.

**Tarefas longas: não gravadas neste par.** A janela do medidor não as contava. O medidor passou a gravá-las
por janela (`tarefasLongas`, `tarefasLongasMsTotal`) depois do par, sem nova execução.

### Repouso depois de cada efeito (3 s, decoração visível)

| | Base | Otimizado |
| --- | --- | --- |
| após a porta: tarefas / rAF da casa / quadros desenhados | 1141,8 ms/s / 42,0/s / 14,7/s | 732,6 ms/s / 13,0/s / 11,0/s |
| após a aparição: tarefas / rAF da casa / quadros desenhados | 1122,2 ms/s / 39,3/s / 14,0/s | 753,0 ms/s / 13,0/s / 11,0/s |

O otimizado volta à cadência de repouso (≈ 13 rAF/s e 11 quadros/s, como na 5A), com as decorações
visíveis ainda animando (rAF diferente de zero; 51–56 animações geridas). Câmera sem escrita nas janelas.

Memória (observação, um despejo por lado no fim de cada janela): tiles 277,5–277,8 → 289,0–289,3 MB;
imagens na GPU 385,9–386,9 → 397,4–398,5 MB; JS + DOM 31,8–32,4 → 29,0–29,9 MB.

### Leitura (só este par)

- Com uma porta abrindo e fechando, o thread principal faz −32% de trabalho na janela de 9 s, e a
  composição −18%. Com uma aparição escrevendo, −21% e −13%.
- Os dois efeitos acontecem por inteiro nos dois builds; a mudança visível começa logo após o gatilho.
- Depois de cada efeito, o otimizado volta ao repouso de antes, sem deixar laço extra.

**Situação:** só a **5E** concluída (uma porta e uma aparição, uma ocorrência cada). Revalidação atual da
tarefa 5: carta parada esquerda (5A 4×, 5B 1×), direita (5C), trocas ida/volta (5D.1), porta e aparição (5E).
Só cobertura antiga (`etapa17/`, roteiro completo, builds perdidos): jardim parado, Álbum e volta, fundo do
corredor, ciclos de entrada/saída e sorteios ligados. Pendências funcionais: Firefox, ciclos rápidos em
cena, outros easter eggs animados, pausa pelo site dentro da suíte. A otimização não está declarada
validada como um todo.

---

## Tarefa 5E.1 — a aparição, igual e visível nos dois builds, CPU 4× (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações preservadas; **nenhum código de produção
alterado**. Base conferida contra `build-base.LEIA.txt`; otimizado = mesmo build da 5A–5E (hashes iguais;
`aparicoes.js`, `gore.js` e `som.js` iguais à árvore atual).

**Ajuste no medidor (roteiro curto; padrões preservados):** `BAU_MEDIDA_CURTO_APARICAO_FIXA=a,b,c` mede só a
aparição, com os sorteios do produto controlados **apenas durante** `Bau.aparicoes.escrita()`: primeiro os
valores dados (frase, profundidade, altura), depois um gerador com semente fixa (17); `Math.random` é
restaurado em `finally`. `BAU_MEDIDA_CURTO_MOUSE_X` fixa a pose do olhar (padrão 683). A sonda grava o
resultado gerado (texto, estilo, hash da marcação, retângulo na tela, cruzamento com a planta) e chama a
latência de **1ª alteração de estilo** (não instante dos pixels).

**Cenário (igual nos dois):** carta nº 2, mouse em x = 341 (olhar para a parede esquerda; yaw −19,49°),
`camZ` = 270 em repouso, sorteios espontâneos desligados, `cpuAplicada = 4` nos dois. Frase **"me encontre"**
na parede esquerda a camZ+690, altura 253: mesmo `style` (`left:1830px;top:253px`), **mesmo hash da
marcação**, mesmo retângulo na tela (175 × 117 px), fora da planta e dentro da janela, nos dois builds;
72 012 sorteios controlados nos dois (gotas e ruído do sussurro) e `Math.random` restaurado.
A planta não tem controle de recolher; a posição foi escolhida fora dela. Duas posições anteriores foram
descartadas na conferência prévia (atrás do quadro em foco; atrás do quadro da Kiyohime). A frase adotada
fica em parte sobre uma marca fixa da cena ("três vezes"), mas legível (capturas `*-frase-inteira.png`).

Janela fixa de **7 s** a partir do gatilho (ciclo nominal de 6 s) e **3 s** de repouso depois. Arquivos:
`tests/artifacts/cpu-casa/tarefa5e1/` (JSONs, logs, hashes, `CONDICOES.txt`, capturas da frase inteira,
capturas e script da conferência prévia).

### Funcionamento

| | Base | Otimizado |
| --- | --- | --- |
| gatilho → nó na cena | 24 ms | 28 ms |
| gatilho → 1ª alteração de estilo (stroke-dashoffset) | 204 ms | 119 ms |
| término | 5 de 5 animações terminadas, marca na cena | 5 de 5 terminadas, marca na cena |

### Aparição (janela fixa de 7 s)

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| duração real | 7065 ms | 7069 ms | 0% |
| **trabalho total do thread principal** | **8 530 ms** | **6 853 ms** | **−20%** |
| tarefas por segundo | 1207,3 ms/s | 969,5 ms/s | −20% |
| script / estilo (RecalcStyle) / layout | 88,3 / 130,7 / 54,7 ms/s | 45,3 / 80,0 / 29,3 ms/s | −49% / −39% / −46% |
| Layerize (total / por s) | 1610 ms / 227,9 | 1199 ms / 169,5 | −26% |
| pintura (Paint + PrePaint) | 117,0 ms/s | 146,2 ms/s | +25% |
| composição (processo de GPU; total / por s) | 1935 ms / 273,8 | 1670 ms / 236,3 | −14% |
| quadros desenhados | 26,6/s | 29,8/s | +12% |
| rAF da casa (sem a sonda) | 39,6/s | 12,9/s | −67% |
| tarefas longas (> 50 ms): número / total | 135 / 8 060 ms (19,1/s) | 48 / 2 663 ms (6,8/s) | −64% / −67% |

### Repouso depois (3 s, decoração visível)

| Métrica | Base | Otimizado | Variação |
| --- | ---: | ---: | ---: |
| trabalho total | 3 323 ms | 2 409 ms | −28% |
| Layerize total | 741 ms | 533 ms | −28% |
| composição total | 590 ms | 477 ms | −19% |
| quadros desenhados | 13,7/s | 11,0/s | −20% |
| rAF da casa | 38,7/s | 13,0/s | −66% |
| tarefas longas: número / total | 51 / 2 925 ms | 14 / 721 ms | −73% / −75% |

O otimizado volta à cadência de repouso (13 rAF/s, 11 quadros/s), com a decoração visível animando.
Memória (observação, um despejo por lado): tiles 262,9 → 268,5 MB; imagens na GPU 375,0 → 380,8 MB;
JS + DOM 30,7 → 29,0 MB.

### Leitura (só esta ocorrência)

- Com a mesma frase no mesmo lugar, a aparição custa ao thread principal −20% (8,5 → 6,9 s em 7 s),
  com −26% de Layerize e −14% de composição; as tarefas longas caem de 135 para 48 na janela, com a mesma
  duração (19,1 → 6,8 por segundo).
- **Pintura +25% e quadros desenhados +12% no otimizado**, agora com frase idêntica — portanto, não era efeito
  da frase diferente da 5E. Leitura provável, não verificada: com o thread principal menos ocupado, o navegador
  desenha mais quadros da animação de traço do SVG e a repinta mais vezes. Uma ocorrência; fica como
  observação.
- A 1ª alteração de estilo veio antes no otimizado (204 → 119 ms); uma amostra, sem percentis.

**Situação:** só a **5E.1** concluída (aparição, cenário igual e visível, uma ocorrência). A aparição da 5E fica
como comparação exploratória; a porta da 5E, como observação daquela rodada (ciclo não idêntico).
Revalidação atual da tarefa 5: cartas paradas (5A, 5B, 5C), trocas (5D.1), porta (5E, observação) e
aparição (5E.1). Só cobertura antiga (`etapa17/`): jardim parado, Álbum e volta, fundo, ciclos, sorteios
ligados. Pendências funcionais: Firefox, ciclos rápidos em cena, outros easter eggs animados, pausa pelo site
dentro da suíte. A otimização não está declarada validada como um todo.

---

## Tarefa 7A — suíte do agendador no Firefox (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações preservadas; **nenhum código de produção
alterado**. Build: o mesmo build otimizado temporário (hashes da casa iguais aos da 5E.1 e à árvore atual).

**Ajuste na suíte (seleção de navegador; Chromium continua o padrão, casos e asserções inalterados):**
`tests/casa-agenda-browser.mjs` aceita `BAU_TEST_AGENDA_NAVEGADOR=firefox` com o executável de
`BAU_TEST_FIREFOX`, lançado como nas outras suítes da casa (`firefox.launch({ channel: 'moz-firefox',
executablePath })`), sem flags do Chromium. A suíte não usa CDP nem APIs exclusivas do Chromium.

**Condições:** Firefox **162.0** (snap, `/snap/bin/firefox`), headless, 1366 × 768, mouse, sem desaceleração de
CPU, apresentação sem API/banco. Comando real:

```
TMPDIR=$HOME/snap/firefox/common/pw-tmp BAU_TEST_AGENDA_NAVEGADOR=firefox BAU_TEST_FIREFOX=/snap/bin/firefox \
  BAU_PAGES_SAIDA=<scratchpad>/pages-t3 node tests/casa-agenda-browser.mjs
```

Arquivos: `tests/artifacts/cpu-casa/tarefa7a/` (comando, versão, hashes do build e da suíte, log e a pasta
`diagnostico/` com captura, estado, relatório e `trace-agenda.zip`).

### Resultado: **falhou no 2º caso**; a suíte não está aprovada no Firefox

| Caso | Resultado |
| --- | --- |
| jardim: Chapeuzinho e lobo andando com a câmera parada | **aprovado** |
| entrada (SEGUIR AS PEGADAS) até a 1ª carta; pose exata e estável; decoração visível e animações distantes paradas | **falhou**: em 30 s a câmera não chegou à 1ª carta (`dentro`, `camZ = alvoZ`, `auto` nulo) |
| acordar no 1º mouse / roda / tecla | não executado |
| encaixe depois da roda | não executado |
| porta e aparição depois do repouso | não executado |
| giro do Saci; aba oculta sem rAF nem timer; retomada | não executado |
| 3 ciclos sem intervalos/ouvintes duplicados | não executado |

**Última ação:** clique em `#btn-entrar` ("SEGUIR AS PEGADAS"), depois espera de 30 s pela chegada à 1ª carta
(`casa-agenda-browser.mjs:97`). **Erros de página:** nenhum; console vazio. **Captura no instante da falha**
(`diagnostico/agenda-pagina1.png`): a câmera ainda no **jardim**, junto à fachada ("CAM 01 — JARDIM"), a
caminho da porta.

**O que isso prova e o que não prova:** o passeio não terminou no prazo no Firefox headless. **Não** está
estabelecido se é um defeito do agendador no Firefox ou lentidão de renderização do Firefox headless nesta
máquina. O passeio avança `vel × dt` por quadro, com `dt` limitado a 80 ms. A poucos quadros por segundo, ele
fica muito mais lento em tempo real, e esse limite **já existia na base** (`HEAD:corredor.js:502`). Não houve
nova execução nem mudança no produto. Próximo passo pequeno sugerido: uma sonda de diagnóstico no Firefox,
sem a suíte, registrando quadros por segundo e a progressão de `camZ`/`auto` durante o passeio, **na base e
no otimizado**, para separar regressão de limite do ambiente.

### Lacunas abertas

- Suíte do agendador no Firefox: casos 2–9 sem resultado (bloqueados pela falha acima).
- Suítes antigas da casa (quadros, progressiva, Pages em subpasta, apresentação, cartas de duas faces,
  enquadramento, celular sem casa, interface/navegação) não rodadas no código atual.
- Ciclos rápidos em cena; outros easter eggs animados; pausa pelo site dentro da suíte.
- Jardim, Álbum, fundo e ciclos só com cobertura antiga (`etapa17/`).
- Fechamento: builds dos três modos, vídeo e documentação (`docs/CORRECOES-E-VALIDACAO-LOCAL.md`,
  `docs/DESEMPENHO.md`).
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7A.1 — diagnóstico do passeio no Firefox (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhum código de produto
alterado**. Base imutável conferida (hashes = `build-base.LEIA.txt` = HEAD); otimizado `pages-t3` = árvore atual;
suíte = `tarefa7a/suite-sha256.txt`. Obs.: o `tarefa7a/otimizado-sha256.txt` traz um hash antigo da suíte
(`11b7…`), anterior à última edição de seleção do navegador; o vigente na 7A é o de `suite-sha256.txt` (`56ae…`).

**Trecho real (iguais nos dois builds no que importa ao passeio):** o botão chama `C.seguir(alvoDe(0), 950)`
(`main.js:97`); a cada callback efetivo, `alvoZ += 950 × dt / 1000` com `dt = min(80, max(1, agora − antes))`
(base `corredor.js:502`; otimizado `corredor.js:556`, que usa `QUADRO_MS` só no 1º passo após dormir); o passeio
fica ativo enquanto `e.auto` existir, e a câmera segue `alvoZ` por interpolação. Diferenças: o otimizado acorda
com `acordar()` em `seguir()` e encaixa `camZ = alvoZ` abaixo de 0,5 px; a base pede rAF sempre e nunca encaixa.

**Sonda** (`tarefa7a1/sonda-passeio.mjs`): mesma preparação da 7A (abrir a casa, desligar sorteios, caso 1 do
jardim), Firefox **162.0** snap, headless, 1366 × 768, mouse, sem desaceleração; base e depois otimizado, um
navegador por vez, uma execução cada. Sem laço de rAF próprio: um invólucro de `requestAnimationFrame` marca só
os callbacks `quadro` da casa (pedidos, execuções, rAF pendente/cancelado, ΔalvoZ/ΔcamZ por callback); amostras
de estado a cada 500 ms por `setInterval`; nada de layout. **Diferença de condição em relação à 7A:** sem trace
do Playwright (a 7A gravava trace com screenshots e snapshots). **Medida de apresentação (pixels desenhados) não
coletada**; os números abaixo são callbacks de rAF da casa. Critério igual nos dois: `auto` nulo, `dentro`,
carta 0 e `|camZ − alvoDe(0)| ≤ 1 px`, limite de 30 s.

| | base | otimizado |
| --- | --- | --- |
| clique recebido; `auto` criado (ate −50, vel 950); rAF da casa pendente logo após | sim; sim; 1 | sim; sim; 1 |
| primeiro avanço após o clique | 186 ms | 190 ms |
| fim do `auto` (alvo chegou a −50) | 22,4 s | 22,4 s |
| chegada (≤ 1 px) | **24,7 s** | **24,8 s** |
| igualdade exata `camZ === alvoZ` (asserção da suíte) | **não** (−50,52 ao fim) | sim |
| callbacks da casa / s durante o passeio | 3,5 | 3,3 |
| intervalo entre callbacks: mediana / p90 / máx. | 253 / 469 / 681 ms | 316 / 465 / 752 ms |
| duração de cada callback: mediana / máx. | 2 / 16 ms | 2 / 16 ms |
| callbacks do passeio com `dt` no limite de 80 ms | 70 de 77 | 73 de 74 |
| tempo integrado (Σ dt) / tempo real do passeio | 5 842 / 22 174 ms (0,263) | 5 842 / 22 215 ms (0,263) |
| amostras com passeio ativo sem rAF pendente; aba oculta ou casa pausada | 0; 0 | 0; 0 |
| erros de página; console | 0; 2 logs do easter egg do console | idem |

**Conta com a fórmula do código (medido):** 5 550 px a 950 px/s exigem 5 842 ms de tempo integrado — exatamente
a soma de `dt` observada nos dois. Como quase todo callback chegou com mais de 80 ms de intervalo, cada um
contribuiu no máximo 80 ms: 5 842 / 80 ≈ 73 callbacks × ~300 ms reais ≈ 22 s até o fim do `auto`, mais ~2,4 s
de interpolação da câmera. O avanço observado é compatível com o tempo integrado e o limite de `dt`.

**Fatos:** nos dois builds o Firefox headless entregou só ~3,3–3,7 callbacks de rAF por segundo à casa, com a
casa gastando ~2 ms por callback; a aba esteve visível e a casa livre o tempo todo; o otimizado **nunca** ficou
sem quadro pedido com passeio ativo. Ambos chegaram à 1ª carta em ~25 s, dentro de 30 s nesta rodada sem trace.
Captura final dos dois na 1ª carta (`base-final.png`, `otimizado-final.png`).

**Interpretação:** não há evidência de regressão do agendador: o ritmo lento é **compartilhado** pela base, e a
casa não fica sem agendar. O que limita é o intervalo entre callbacks de rAF no Firefox headless desta máquina
(causa não medida: renderização/composição do Firefox headless é a hipótese, sem medida de apresentação),
combinado com o limite `dt ≤ 80 ms`, que transforma ~300 ms reais em 80 ms de passeio. Isso **não prova** que o
ambiente seja a única causa. Hipótese para a falha da 7A em 30 s: com trace com screenshots/snapshots ligado, o
mesmo passeio, que já leva ~25 s, passou do prazo — **não verificado** (não houve rodada com trace).
**Diferença de critério:** a asserção da suíte (`camZ === alvoZ`) só é satisfeita pelo otimizado, que encaixa;
a base nunca chegaria a ela, então a suíte não serve para comparar base e otimizado nesse caso.

**Próximo ajuste mínimo sugerido (não feito):** no Firefox, esperar a chegada na suíte com critério que não
dependa do ritmo do navegador — por exemplo, encerrar o passeio pela API existente (`Bau.corredor.entrar()` /
`posicionar`) ou dar ao caso 2 um prazo proporcional ao tempo integrado medido — sem mudar o produto; ou rodar
o Firefox sem trace com screenshots. Decidir se o limite de 80 ms deve ser revisto é questão de produto, fora
desta tarefa. A suíte do Firefox **continua sem aprovação**: casos 2–9 não executados/aprovados.

Arquivos: `tests/artifacts/cpu-casa/tarefa7a1/` (sonda, `analisar.mjs`, `base.json`, `otimizado.json`,
`resumo.json`, linhas do tempo `*.tsv`, logs, hashes, `comandos.txt`, capturas).

## Tarefa 7A.2 — suíte do agendador no Firefox sem trace contínuo (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
Build otimizado temporário `pages-t3` reutilizado; arquivos da casa iguais aos da árvore atual
(`tarefa7a2/produto-sha256.txt`). Base imutável e builds servidos intocados.

**Alterações de teste (diffs em `tarefa7a2/suite.diff` e `diagnostico.diff`; hashes em `suite-sha256.txt`):**

- `tests/diagnostico.mjs`: opção explícita `BAU_TEST_TRACE=nao`, que não inicia o trace do Playwright
  (nem screenshots/snapshots contínuos) nem o encerra; o relatório registra `trace`. Padrão inalterado
  (trace ligado) para as outras suítes e o Chromium; captura e estado das páginas na falha continuam.
- `tests/casa-agenda-browser.mjs`: log curto de início/fim de cada caso (console e `execucao.log`); na
  falha, `estado-casa-na-falha.json` com `camZ`, `alvoZ`, destino, carta, `auto`, agenda, pausa, `livre` e
  visibilidade. **Casos, asserções e prazos inalterados:** o caso 2 continua com o clique real em SEGUIR AS
  PEGADAS, prazo de 30 s e `camZ === alvoZ` exato; sem `entrar()`/`posicionar()` no caso 2; `dt ≤ 80 ms`,
  velocidade, preferências do Firefox e GPU intocados.

**Condições:** Firefox **162.0** snap, headless, 1366 × 768, mouse, sem desaceleração, uma única passagem,
sem outras suítes. Comando real:

```
TMPDIR=$HOME/snap/firefox/common/pw-tmp BAU_TEST_TRACE=nao BAU_TEST_AGENDA_NAVEGADOR=firefox \
  BAU_TEST_FIREFOX=/snap/bin/firefox BAU_PAGES_SAIDA=<scratchpad>/pages-t3 node tests/casa-agenda-browser.mjs
```

### Resultado: **9/9 aprovadas nesta configuração** (todos os casos executados)

| Caso | Resultado | Duração |
| --- | --- | --- |
| 1 jardim: Chapeuzinho e lobo andando com a câmera parada | aprovado | 1,2 s |
| 2 entrada pelo clique real até a 1ª carta; pose exata e estável (3,3 rAF/s parada); foco flutua, REC pisca; 7 animações distantes paradas | aprovado | 36,5 s (passeio + verificações) |
| 3 acordar no 1º mouse / roda / tecla | aprovado (290 / 85 / 188 ms) | 16,9 s |
| 4 encaixe exato depois da roda | aprovado | 10,6 s |
| 5 porta (saguão) e aparição depois do repouso; volta a dormir (6,0 rAF/s) | aprovado | 11,8 s |
| 6 giro do Saci; segundo plano sem rAF nem timer; retomada sem salto | aprovado | 7,1 s |
| 7 três ciclos: 4 intervalos e 167 ouvintes por casa, iguais | aprovado | 45,5 s |

Erros de página: 0; console (erros/avisos): 0. Saída 0. Arquivos: `tests/artifacts/cpu-casa/tarefa7a2/`
(log por caso, comando, hashes do produto e da suíte, diffs, `diagnostico/` com `relatorio.json` e
`execucao.log`; sem trace, por desenho).

**O que isso prova e o que não prova:** a suíte do agendador passa integralmente no Firefox 162 headless de
computador **sem trace contínuo**. Não prova, sozinha, que o trace causou a falha da 7A (não houve rodada
pareada com trace). A lentidão compartilhada do passeio (~3,3 callbacks/s e `dt ≤ 80 ms`, 7A.1) continua não
investigada; com trace ligado o caso 2 pode voltar a estourar os 30 s nesta máquina.

### Lacunas abertas

- Firefox com trace ligado: falha da 7A sem causa comprovada.
- Suítes antigas da casa não rodadas no código atual; ciclos rápidos em cena; outros easter eggs; pausa
  pelo site dentro da suíte; jardim, Álbum, fundo e ciclos só com cobertura antiga (`etapa17/`).
- Fechamento: builds dos três modos, vídeo e documentação.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7B — ciclos rápidos e pausa pelo site (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
Build otimizado temporário `pages-t3` reutilizado; arquivos da casa iguais aos da árvore atual
(`tarefa7b/produto-sha256.txt`). Conclusão da 7A.2 preservada (suíte do agendador 9/9 no Firefox sem trace).

**Teste novo, separado:** `tests/casa-ciclos-pausa-browser.mjs` (hash em `tarefa7b/teste-sha256.txt`). Reutiliza
`diagnostico.mjs` (com `BAU_TEST_TRACE=nao`), `servidor-estatico.mjs`, o lançamento do Firefox das outras
suítes (`BAU_TEST_CICLOS_NAVEGADOR=firefox` + `BAU_TEST_FIREFOX`; padrão Chromium com GPU) e a marcação dos
callbacks `quadro` da 7A.1 (sem rAF próprio; amostras por `setInterval`). Apresentação, computador, 1366 × 768,
mouse, sem desaceleração; posição na 1ª carta por `Bau.corredor.posicionar` (entrada automática fora do
objeto); aparições sorteadas desligadas por `Bau.aparicoes.encerrar()`; easter eggs mantidos para o cenário 1.

Efeitos e durações pelo código (sem alteração):

| Cenário | Efeito / gatilho real | Durações (código) |
| --- | --- | --- |
| 1 | travessia da Chapeuzinho e do lobo (`easter-eggs.js`, `chapeuzinho()`), pelo timer real: 7 s após iniciar e a cada 24 s, só com a câmera dentro | `atravessar 9s linear`; lobo com `animation-delay` de 4,5 s; remoção aos 9,2 s / 13,7 s; balanço `.balanco` de 0,5 s (infinito, cadência rápida de `Bau.animacoes`) |
| 2 | rachaduras (`Bau.aparicoes.rachaduras()`, mesma função do sorteio) | pulso `racha-pulsa` de **0,85 s** infinito, com atraso de 3,2 s; `.some` aos 11 s; remoção aos 13,6 s |
| 3 | rachaduras em andamento → **Álbum** pelo cabeçalho → **Fechar** | contrato (`src/App.tsx`, `docs/DESEMPENHO.md`): o Álbum remove o iframe e guarda só a posição; Fechar recria a casa em `&z=` |

Tolerâncias: fim dos efeitos até +2,5 s (timers da página + amostragem de 400 ms); repouso ≤ 12 callbacks/s,
≤ 1 rAF pendente e nunca rAF + timer (mesmo limite da suíte do agendador); posição na volta ≤ 40 px (mesma
tolerância de `navegacao-browser.mjs`).

Comandos reais: `tarefa7b/comandos.txt` (Chromium e depois Firefox, `BAU_TEST_TRACE=nao`).

### Resultado: **falhou no cenário 1 no Chromium, por defeito do critério do teste novo**; parado

| Cenário | Chromium 156.0.8078.4 | Firefox 162.0 |
| --- | --- | --- |
| 1 Chapeuzinho e lobo no corredor | **falhou** (asserção do lobo) | não executado |
| 2 rachaduras (pulso de 0,85 s) | não executado | não executado |
| 3 pausa pelo site (Álbum e Fechar) | não executado | não executado |

**A falha:** `lobo entra depois do atraso de 4,5 s (401 ms)`. O critério estava **errado em relação ao código**:
`chapeuzinho()` cria os dois elementos ao mesmo tempo; o lobo fica parado em `translateX(-200px)`
(`fill-mode: both`) durante o `animation-delay` de 4,5 s e só então anda. O teste mediu a *existência* do
elemento, não o início do movimento. Não é evidência contra o produto, mas **não foi corrigido nem
repetido** (parar na primeira falha). Ajuste mínimo sugerido: medir o primeiro instante em que o `translateX`
do lobo passa de −200 px.

**Observado antes da asserção que falhou (dados, não aprovação):** a travessia começou pelo timer real após
6,6 s de espera; a Chapeuzinho foi de −118 a 1 599 px e o lobo de −200 a 1 640 px; o balanço teve 16 valores
distintos e seu relógio foi de 383 a 8 783 ms; ela passou pela área visível; nenhum elemento restava na amostra
de 14,0 s; ~29,8 callbacks da casa/s durante a travessia. No estado da falha, a casa estava na carta 0, sem
`auto`, visível, livre, dormindo com timer pendente. As asserções de balanço, visibilidade, limpeza e repouso
**não chegaram a ser avaliadas**.

Arquivos: `tests/artifacts/cpu-casa/tarefa7b/` (`chromium.log`, comandos, hashes, `diagnostico-chromium/`
com `medidas.json`, `estado-casa-na-falha.json`, capturas `c1-fim.png` e `ciclos-pagina1.png`, relatório e log).

### Lacunas abertas

- Cenários 1–3 sem aprovação em Chromium e Firefox (teste precisa do ajuste acima e de nova passagem).
- Suítes antigas da casa não rodadas no código atual; jardim, Álbum, fundo e ciclos só com cobertura antiga.
- Fechamento: builds dos três modos, vídeo e documentação.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7B.1 — critério do lobo corrigido; nova falha no repouso do cenário 1 (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
`pages-t3` reutilizado, arquivos da casa iguais à árvore (`tarefa7b1/produto-sha256.txt`). A aprovação da 7A.2
continua valendo nas condições registradas. Os dados da 7B continuam só observações.

**Correção do teste** (`tests/casa-ciclos-pausa-browser.mjs`; diff em `tarefa7b1/teste.diff`, hashes em
`teste-sha256.txt`): o lobo agora tem três marcos no **relógio real do ciclo**, que é o `currentTime` da
animação `atravessar` do elemento que atravessa (começa na criação):

1. **Criação:** junto da Chapeuzinho, como o código prevê.
2. **Parado:** em translateX −200 px (folga de 0,5 px) enquanto o ciclo está abaixo de 4,5 s.
3. **Início do deslocamento:** o 1º translateX acima de −199,5 px (−200 + 0,5; o código usa `x > xInicial + tolXpx`; corrigido na 7B.2, só a descrição) tem de ter ciclo ≥ 4 450 ms, e o último
   parado ≤ 4 550 ms (coerência de 50 ms). No tempo real, esse 1º registro em movimento tem de cair até
   4,5 s + 1,5 s depois do início do ciclo (amostragem de 400 ms mais o tique do navegador).

A remoção passou a ser contada a partir do início do ciclo. As demais asserções do cenário 1 (balanço, área
visível, limpeza, repouso), as tolerâncias e os cenários 2 e 3 não mudaram; os critérios de 2 e 3 foram
conferidos contra o código sem precisar de ajuste:

- **Rachaduras:** progressão depois do atraso de 3,2 s; `.some` perto dos 11 s; remoção até 13,6 s + 2,5 s.
- **Álbum:** desmontagem verificada por contagem de molduras e pela propriedade `isDetached()` do Playwright
  (o contexto antigo não é avaliado); posição conferida depois de a nova casa ficar pronta.

Comandos: `tarefa7b1/comandos.txt`.

### Resultado: **falhou no cenário 1 no Chromium** (repouso); parado

| Cenário | Chromium 156.0.8078.4 | Firefox 162.0 |
| --- | --- | --- |
| 1 Chapeuzinho e lobo no corredor | **falhou** na volta ao repouso; as asserções da travessia passaram | não executado |
| 2 rachaduras (pulso de 0,85 s) | não executado | não executado |
| 3 pausa pelo site (Álbum e Fechar) | não executado | não executado |

**Asserções aprovadas antes da falha:**

- **Gatilho:** a travessia começou pelo timer real, após 6,2 s de espera.
- **Chapeuzinho:** foi de −118 a 1 599 px.
- **Lobo:** criado junto; parado em −200 px em 11 amostras, até 4 400 ms do ciclo; andando a partir de
  4 800 ms do ciclo; chegou a 1 640 px.
- **Balanço:** 14 valores distintos; relógio de 384 a 8 784 ms.
- **Área visível e limpeza:** passou pela área visível; nada restava aos 14,0 s do ciclo (prazo 16,2 s).
- **Cadência durante a travessia:** ~29,7 callbacks/s.

**A falha:** `volta ao repouso: {"rafS":14.7,"maxPendentes":1,"rafEtimer":0,"mesmaPose":true}`, acima do
limite de 12 callbacks/s.

No estado da falha havia **2 personagens novos** (`balancos: 2`): uma **segunda travessia real** tinha
começado. O código agenda `setTimeout(chapeuzinho, 7000)` e também `setInterval(chapeuzinho, 24000)`, a partir
da mesma inicialização. A 2ª travessia sai cerca de 24 s depois de iniciar, o que pela cronologia do log cai
no fim da janela de repouso de 3 s. Ela acordou a casa a ~30 Hz, que é o comportamento esperado durante uma
travessia.

**Interpretação:** pela evidência, é um defeito de desenho do teste — a janela de repouso cruza o próximo
disparo real do gatilho — e não uma regressão demonstrada. Não foi corrigido nem repetido. Continua sem
prova de que o repouso depois da travessia fica ≤ 12 callbacks/s.

**Ajuste mínimo sugerido:** medir o repouso fora da agenda dos eggs. Uma opção é chamar
`Bau.eggs.encerrar()` logo depois de detectar o início da 1ª travessia, sem afetar a travessia em curso. A
outra é encerrar a janela antes dos 24 s da inicialização, registrando o instante.

Arquivos: `tests/artifacts/cpu-casa/tarefa7b1/` (`chromium.log`, comandos, hashes, `teste.diff`,
`teste-antes.mjs`, `diagnostico-chromium/` com `medidas.json`, `estado-casa-na-falha.json`, capturas, relatório
e log).

### Lacunas abertas

- **7B não concluída:** cenários 1–3 sem aprovação em Chromium e Firefox.
- Suítes antigas da casa não rodadas no código atual; jardim, Álbum, fundo e ciclos só com cobertura antiga.
- Fechamento: builds dos três modos, vídeo e documentação.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7B.2 — isolar a travessia e medir o repouso (10/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
Reutilizado o `pages-t3`, com os arquivos da casa iguais aos da árvore (`tarefa7b2/produto-sha256.txt`).
Continuam valendo a aprovação da 7A.2 e o histórico da 7B e da 7B.1.

**`Bau.eggs.encerrar()` (conferido em `easter-eggs.js`):**

- **Cancela:** os ouvintes dos eggs (`AbortController`), o `setTimeout` inicial de 7 s e os `setInterval`
  (travessia a cada 24 s e Hachishakusama a cada 2 s).
- **Não cancela:** a animação CSS `atravessar` e o balanço dos personagens já criados, nem o `setTimeout` de
  remoção criado dentro de `atravessar()`, que não é guardado em `intervalos`.

Como ele só impede disparos futuros, pode ser chamado no início da 1ª travessia.

**Ajuste do teste** (diff em `tarefa7b2/teste.diff`, hashes em `teste-sha256.txt`):

- **Isolamento:** um `MutationObserver` em `#mundo` registra cada inserção com `use[href="#svg-chapeuzinho"]`
  e chama `Bau.eggs.encerrar()` na primeira.
- **Esperas:** passaram a usar `polling: 100`, em vez de rAF, para a travessia e para o sono.
- **Repouso:** janela **fixa de 3 s**, definida antes de medir. Ela é verificada a cada 100 ms contra
  travessias, rachaduras, marcas dos eggs e animações finitas em execução; se houver alguma, a janela é
  classificada como contaminada (bloqueio de isolamento), à parte do critério.
- **Asserção nova:** um único ciclo disparado.
- **Preservados:** o limite de 12 callbacks/s, os controles de rAF/timer e as asserções da travessia, das
  rachaduras e do Álbum.

**Descrição corrigida:** no item 3 da 7B.1, "acima de −200,5 px" passou a "acima de −199,5 px", como faz o
código (`x > xInicial + tolXpx`). O erro era só da descrição; os dados brutos foram mantidos.

### Resultado: **falhou no cenário 1 no Chromium, num critério novo do próprio teste**; parado

| Cenário | Chromium 156.0.8078.4 | Firefox 162.0 |
| --- | --- | --- |
| 1 Chapeuzinho e lobo no corredor | **falhou**: "um único ciclo disparado (3)"; as asserções da travessia passaram | não executado |
| 2 rachaduras (pulso de 0,85 s) | não executado | não executado |
| 3 pausa pelo site (Álbum e Fechar) | não executado | não executado |

**Aprovado antes da falha:**

- **Gatilho:** a travessia começou pelo timer real, após 6,6 s de espera.
- **Isolamento:** os eggs foram encerrados no mesmo instante em que ela surgiu (7 179 ms da página).
- **Lobo:** criado junto; parado até 4 500 ms do ciclo; andando a partir de 4 900 ms do ciclo.
- **Balanço:** 15 valores distintos.
- **Área visível e limpeza:** passou pela área visível; nada restava aos 14,1 s do ciclo.
- **Cadência durante a travessia:** ~29,7 callbacks/s.

**A falha e o que se sabe:**

- **Contagem de ciclos (3):** o contador registrou 3 inserções. A hipótese (inferência pela leitura do código,
  não verificada) é que se trata de um único ciclo contado três vezes. `atravessar()` insere de forma síncrona a
  `caixa` em `#mundo`, o `anda` dentro dela e o `svg` por `innerHTML`. Cada inserção vira um registro
  `addedNodes` cujo nó contém o `use` da Chapeuzinho, e o observador conta todos. A captura e o estado da falha
  mostram **nenhum** personagem em cena durante e depois da janela (`travessias: 0`, `balancos: 0`).
- **Janela contaminada:** a janela foi marcada como contaminada por uma **`CSSTransition`** em execução, sem
  identificação. O teste registrou só o tipo, não a propriedade nem o elemento. Não houve travessia,
  rachaduras ou marcas dos eggs.
- **Valor medido:** 10,3 callbacks/s, ≤ 1 rAF pendente, sem rAF + timer, pose estável. Como a janela foi
  classificada como contaminada, esse valor **não** é atribuído ao repouso.

**Interpretação:** os dois achados são do instrumento novo, não uma regressão demonstrada do produto. Ainda
não há aprovação do repouso depois da travessia.

**Ajuste mínimo sugerido (não feito):**

- Contar ciclos pela inserção da `caixa` (filho direto de `#mundo`) ou por ids de elemento únicos.
- Registrar `transitionProperty` e o alvo das `CSSTransition`, para decidir se a transição é um efeito
  ativo ou um resíduo de decoração (por exemplo o fade do `#aviso` ou de uma marca) antes de usá-la como
  critério de contaminação.

Arquivos: `tests/artifacts/cpu-casa/tarefa7b2/` (`chromium.log`, comandos, hashes, `teste.diff`,
`teste-antes.mjs`, `diagnostico-chromium/` com `medidas.json`, `estado-casa-na-falha.json`, capturas, relatório
e log).

### Lacunas abertas

- **7B não concluída:** cenários 1–3 sem aprovação em Chromium e Firefox.
- Suítes antigas da casa não rodadas no código atual; jardim, Álbum, fundo e ciclos só com cobertura antiga.
- Fechamento: builds dos três modos, vídeo e documentação.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7B.3 — contagem por ciclo, transições identificadas, passagem final (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
O `pages-t3` foi reutilizado; os arquivos da casa são iguais aos da árvore. A aprovação da 7A.2 e o histórico
de 7B, 7B.1 e 7B.2 foram preservados.

**1. Contagem.** As três inserções da 7B.2 foram confirmadas pelo código e pela calibração. `criar()`
(`corredor.js:70`) anexa a `caixa` vazia a `#mundo`. Em seguida, na mesma tarefa, vêm o `anda` e o SVG (por
`innerHTML`), cada um com seu próprio registro `addedNodes`. Na calibração houve **6 registros** para **1
ciclo**: 3 da Chapeuzinho e 3 do lobo.

O observador agora conta só a **caixa externa da Chapeuzinho que é filha direta de `#mundo`**, uma vez por nó
(`WeakSet`). Para cada ciclo ele registra o horário e a identidade (o `style` da raiz). `Bau.eggs.encerrar()`
continua sendo chamado no início da 1ª travessia.

**2. Transições.** A calibração foi feita uma única vez, só com o cenário 1 no Chromium, e não aprova nada
(`tarefa7b3/calibracao/`). Ela identificou as duas `CSSTransition` da 7B.2 como **abertura sorteada de uma
porta**:

- `div.porta-folha` (pai `div.porta3d…aberta`), transform, 1 500 ms;
- `div.vao-luz`, opacity, 1 000 ms com atraso de 400 ms.

As duas começaram **dentro** da janela, 705 ms depois do início, por `Bau.decor.atualizar`. Essa função sorteia
uma porta a cada 700 ms, com chance de 22% ou 7%, e a porta fica aberta por 4,2–6 s. Trata-se de um efeito
periódico de outro cenário, que invalida a janela.

**Correções a partir da calibração** (diff em `tarefa7b3/teste.diff`):

- **Classificação pelo alvo:** cada animação finita em execução é classificada pelo elemento que ela anima.
  - **Efeitos — invalidam a janela:** porta, travessia, aparição e marca dos eggs.
  - **Inconclusivo:** o que não for classificado; não é atribuído ao produto.
  - Cada registro guarda tipo, propriedade ou nome, alvo, pai, pseudo-elemento, duração, atraso, `currentTime`
    inicial e final, `playState` e os instantes.
- **Fonte periódica das portas controlada:** `Bau.decor.atualizar = () => {}` na preparação e na casa recriada,
  como `casa-agenda-browser.mjs` já faz. As portas e a decoração continuam montadas e visíveis.
- **Espera pelo fim natural:** antes da janela fixa, até **9 s** por uma porta já aberta ou em transição.
- **Preservados:** a janela fixa de 3 s, o limite de 12 callbacks/s e os controles de rAF e timer. Nenhuma
  asserção nova.

### Passagem final: **Chromium parou no cenário 3 com janela inconclusiva**; Firefox não executado

| Cenário | Chromium 156.0.8078.4 | Firefox 162.0 |
| --- | --- | --- |
| 1 Chapeuzinho e lobo no corredor | **aprovado** | não executado |
| 2 rachaduras (pulso de 0,85 s) | **aprovado** | não executado |
| 3 pausa pelo site (Álbum e Fechar) | **inconclusivo** (isolamento; ver abaixo) | não executado |

**Cenário 1:**

- **Gatilho:** a travessia começou pelo timer real, após 6,2 s de espera; houve **1 ciclo** contado.
- **Chapeuzinho:** foi de −104,6 a 1 612,7 px.
- **Lobo:** criado junto; parado em −200 px até 4 466 ms do ciclo; andando a partir de 4 866 ms.
- **Balanço, visibilidade e limpeza:** 18 valores de balanço; passou pela área visível; tudo limpo até
  14 067 ms do ciclo.
- **Cadência durante a travessia:** 29,6 callbacks/s.
- **Repouso:** janela limpa, **10 callbacks/s**, ≤ 1 rAF pendente, sem rAF + timer, pose estável.

**Cenário 2:**

- **Pulso:** 17 opacidades distintas, de 0,151 a 0,749.
- **Ciclo completo:** `.some` aos 11 200 ms e remoção aos 13 600 ms; passou pela área visível.
- **Cadência durante o efeito:** 29,9 callbacks/s.
- **Repouso:** janela limpa, **10 callbacks/s**.

**Cenário 3:**

- **Aprovado antes da falha:**
  - o efeito estava em andamento quando o Álbum abriu;
  - sob o Álbum, nenhuma moldura, o quadro antigo ficou destacado e não havia nenhum quadro da casa, também
    depois de 2 s;
  - Fechar recriou **uma única casa** (`?embutido=1&z=-50`) na carta 0, com **Δz 0 px**;
  - não havia rachaduras;
  - eram 4 intervalos, iguais aos da 1ª abertura.
- **Parou na verificação de isolamento:** a janela de repouso da casa recriada, de 2 923 a 5 926 ms da nova
  página, teve uma `CSSTransition` **transform** de **`div#palco`** (pai `body.dentro.abrindo`, 3 200 ms) que
  não estava classificada.
  - Ela foi vista de 2 924 a 3 325 ms, com `currentTime` de 2 700 a 3 117 ms; terminou nos ~400 ms iniciais da
    janela.
  - Pelo CSS (`estilo.css:702-703`), é o deslize de abertura do palco: `translateX(15vw)` → 0, quando a casa
    recém-criada já nasce dentro.
  - É uma **transição pontual de interface** da nova instância, que devia ter terminado antes da janela. Pela
    regra da tarefa, ficou **inconclusiva**, sem falha atribuída ao produto.
  - Na mesma janela: 10 callbacks/s, ≤ 1 rAF pendente, sem rAF + timer, pose estável. Esses números são só
    observação.
- **Ajuste mínimo sugerido (não feito):** classificar a transição de `#palco` como transição pontual de abertura
  da interface e esperar seu término natural (3,2 s, com limite documentado) antes da janela fixa da casa
  recriada.

Arquivos: `tests/artifacts/cpu-casa/tarefa7b3/` (`teste-antes.mjs`, `teste.diff`; `calibracao/` com comando,
hash, log e diagnóstico, em que `medidas.json` traz as raízes contadas e as transições; `final/` com comandos,
hashes do produto e do teste, `chromium.log` e `diagnostico-chromium/` com medidas, estado e capturas).

### Lacunas abertas

- **7B não concluída:** o cenário 3 está inconclusivo no Chromium e os três cenários não foram executados no
  Firefox.
- Suítes antigas da casa não rodadas no código atual; jardim, Álbum, fundo e ciclos só com cobertura antiga.
- Fechamento: builds dos três modos, vídeo e documentação.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7B.4 — esperar a abertura do palco e completar o Firefox (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
O build `pages-t3` tinha sido apagado junto com o scratchpad. Gerei só o build otimizado em saída temporária,
`npm run build:pages` com `BAU_PAGES_SAIDA=<scratchpad>/pages-t4` (`tarefa7b4/build.log`):

- os arquivos da casa são **iguais aos da 7B.3 e aos da árvore** (`produto-sha256.txt`);
- `git status` e os hashes dos arquivos alterados/novos fora de `tests/artifacts` ficaram iguais antes e
  depois do build (o pré-build não mudou derivados);
- a base imutável e os builds servidos não foram tocados.

**Ajustes no teste** (diff em `tarefa7b4/teste.diff`, hashes em `teste-sha256.txt`):

- **Seleção explícita** `BAU_TEST_CICLOS_CENARIOS` (por exemplo `3` ou `1,2,3`); o padrão continua sendo os
  três. Sem o cenário 1, os eggs são encerrados já na preparação; com ele, continuam encerrados no início da
  1ª travessia, como antes.
- **Escopo dos cenários 1 e 2:** cada um ficou dentro de um `if (CENARIOS.has(n))`, sem reindentar. A função
  `leituraR` foi **movida sem nenhuma alteração** para a preparação, porque o cenário 3 também a usa. Nenhum
  critério, prazo ou passo dos cenários 1 e 2 mudou.
- **Espera do palco, só no cenário 3:** depois de Álbum → Fechar, já na nova instância pronta, o teste espera
  a abertura pontual de `#palco`.
  - É a `transition: transform 3.2s` de `estilo.css:702-703`; ela vale com o body `dentro`/`abrindo`, e fora
    disso o palco fica em `translateX(15vw)`.
  - O fim é detectado pelo estado da própria transição (`finished`, `transitionend`; `transitioncancel` conta
    como cancelada), com limite de **6 s**.
  - O estado final é conferido (transform identidade).
  - Só essa transição de `#palco` é tratada; nada é forçado.

### Resultado por cenário e navegador

| Cenário | Chromium 156.0.8078.4 | Firefox 162.0 |
| --- | --- | --- |
| 1 Chapeuzinho e lobo no corredor | **aprovado — 7B.3** | **aprovado — 7B.4** |
| 2 rachaduras (pulso de 0,85 s) | **aprovado — 7B.3** | **falhou — 7B.4** (área visível) |
| 3 pausa pelo site (Álbum e Fechar) | **aprovado — 7B.4** (só o cenário 3) | não executado |

**Reaproveitamento dos cenários 1 e 2 no Chromium (7B.3):** o produto é o mesmo (hashes da casa idênticos) e o
código desses cenários também (`teste.diff` mostra só o `if`, sem reindentar, e a mudança de lugar de
`leituraR`). São **evidências complementares de execuções separadas**, não uma passagem completa única.

**Chromium, cenário 3** (`BAU_TEST_CICLOS_CENARIOS=3`, `chromium-c3.log`):

- **Palco:** a abertura **terminou naturalmente em 3 112 ms**, com transform final `none`.
- **Álbum e Fechar:** a casa foi desmontada (iframe removido, quadro antigo destacado); Fechar recriou **uma
  única** casa na carta 0, com Δz 0 px, sem o efeito antigo e com 4 intervalos, como na 1ª abertura.
- **Repouso:** janela limpa, **10 callbacks/s**, ≤ 1 rAF pendente, sem rAF + timer.

**Firefox, cenários 1, 2 e 3** (`firefox.log`):

- **Cenário 1, aprovado:**
  - travessia pelo timer real após 6,1 s; 1 ciclo;
  - Chapeuzinho de −200 a 1 585,5 px;
  - lobo criado junto, parado em −200 px até 4 050 ms do ciclo e andando a partir de 4 717 ms do ciclo;
  - 15 valores de balanço; tudo limpo até 13 207 ms;
  - 1,5 callbacks/s durante a travessia e **1,7 callbacks/s** no repouso, numa janela limpa.
  - Os poucos callbacks são o mesmo ritmo do Firefox headless visto na 7A.1, não travamento nem FPS.
- **Cenário 2, falhou** na asserção `rachaduras dentro da área visível`. Ela é a primeira do cenário, então as
  demais (pulso, `.some`, remoção, repouso) **não foram avaliadas**.
  - **Medido, como observação:** 15 opacidades entre 0 e 0,74; relógio do pulso de 3 037 a 10 075 ms; `.some`
    aos 11 205 ms; remoção aos 13 607 ms; 1,9 callbacks/s.
  - A captura final, tirada depois da remoção, mostra a câmera olhando para a parede esquerda, sem as
    rachaduras.
  - **O teste não guardou as coordenadas brutas (cx/cy) de cada amostra**, então não dá para dizer se elas
    nasceram fora do enquadramento (o sorteio de posição é aleatório) ou se o `getBoundingClientRect` do
    Firefox para elementos em 3D difere do Chromium. As duas são **hipóteses, não verificadas**.
- **Cenário 3:** não executado.

**Ajuste mínimo sugerido (não feito):** gravar `cx/cy` e o retângulo de cada amostra das rachaduras, para
classificar a falha antes de qualquer mudança no critério de visibilidade.

Arquivos: `tests/artifacts/cpu-casa/tarefa7b4/` (`comandos.txt`, `build.log`, hashes, `teste-antes.mjs`,
`teste.diff`, `chromium-c3.log`, `firefox.log`, `diagnostico-chromium-c3/`, `diagnostico-firefox/` com
`medidas.json`, `estado-casa-na-falha.json` e capturas).

### Lacunas abertas

- **7B não concluída:** Firefox com o cenário 2 em falha e o cenário 3 não executado.
- Suítes antigas da casa não rodadas no código atual; jardim, Álbum, fundo e ciclos só com cobertura antiga.
- Fechamento: builds dos três modos, vídeo e documentação.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7B.5 — visibilidade das rachaduras e casos pendentes (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
`pages-t4` reutilizado, com a casa idêntica à árvore. O teste no início era igual ao da 7B.4 (hash conferido).
Aprovações anteriores preservadas.

### 1. Coleta diagnóstica (uma, Firefox, só o cenário 2; não aprova)

O que foi acrescentado, só como registro: em cada amostra, a quantidade de elementos, o `style` gerado
(posição), a parede, o `getBoundingClientRect` completo, `cx/cy`, opacidades, `transform`, o viewport do
iframe, a pose da câmera e a decisão do critério antigo; mais a posição da moldura na página e uma captura
**durante o pulso**. O sorteio e o critério não mudaram (diff em `tarefa7b5/diagnostico/teste-registros.diff`).

Resultado (`tarefa7b5/diagnostico/`): a asserção falhou outra vez, como esperado. Os dados mostram:

- **Uma única rachadura**, na **parede esquerda**, com `left:1316.67px;top:130px`. A câmera estava em camZ −50,
  yaw −39,38°.
- **O `div.rachaduras` mede 0 × 0 no Firefox** em todas as amostras (rect em x 370,9 e y 55, locais). O centro
  medido era só esse ponto, e não o desenho, que fica no `<svg>` filho (460 × 500).
- **Os sistemas de coordenadas estavam misturados.** O critério compara o centro, em coordenadas **locais do
  iframe** (viewport 1366 × 680), com y 88–768, faixa que pertence à **página principal** (a moldura começa em
  y 88 da página e tem 1366 × 680). Pela regra antiga, y 55 local seria invisível; na página, ele fica em
  y 143.
- **A captura `c2-durante.png`, aos 6 510 ms do gatilho** (pulso já iniciado, opacidade 0,744, antes de
  `.some`), mostra as rachaduras **visíveis** na parede esquerda: linhas vermelhas ramificadas, por volta de
  x 380–570 e y 140–600 na página.

**Classificação:** erro **demonstrado** de medição — caixa de tamanho zero, mais a mistura de coordenadas da
página e do iframe. Não é efeito fora de quadro nem problema de renderização. Não verifiquei por que o
Chromium dá ao `div` uma caixa diferente de zero.

### 2. Correção (só no cenário 2)

O critério passou a medir o **`<svg>` das rachaduras**: largura e altura têm de ser maiores que 0, e o centro
tem de cair **dentro do viewport do próprio iframe** (`0..innerWidth × 0..innerHeight`). O critério antigo
continua sendo registrado em `criterioCentro`. Diff do critério em `tarefa7b5/final/criterio.diff`; diff
total em `tarefa7b5/teste.diff`.

Sem nova posição, sem semente e sem mudança no sorteio. Pulso, ciclo completo, repouso, cenários 1 e 3, a
espera de `#palco`, a janela de 3 s e o limite de 12 callbacks/s ficaram iguais. Os registros também
aparecem nas leituras do cenário 3, sem efeito sobre seus critérios.

**Observação (não alterada, fora do escopo):** o cenário 1 usa a mesma faixa y 88–768 sobre o centro local da
Chapeuzinho. Ali a regra é mais restritiva que o correto, e a cena passou mesmo assim.

### 3. Passagem final

| Cenário | Chromium 156.0.8078.4 | Firefox 162.0 |
| --- | --- | --- |
| 1 Chapeuzinho e lobo | **aprovado — 7B.3** (critério e execução inalterados) | **aprovado — 7B.4** (inalterado) |
| 2 rachaduras | **aprovado — 7B.5** (critério novo; só o cenário 2) | **falhou — 7B.5**, na preparação (ver abaixo) |
| 3 Álbum e Fechar | **aprovado — 7B.4** (só os registros mudaram) | não executado |

**Chromium, cenário 2** (`final/chromium-c2.log`): aprovado. 18 opacidades entre 0,154 e 0,75; `.some` aos
11 204 ms; remoção aos 13 600 ms; 29,4 callbacks/s durante o efeito; **repouso com 10 callbacks/s**.

**Firefox, cenários 2 e 3** (`BAU_TEST_CICLOS_CENARIOS=2,3`, `final/firefox-c2c3.log`): **falhou antes do
gatilho das rachaduras**.

- Erro: `frame.waitForFunction: Timeout 15000ms exceeded`, em `repouso` (linha 105), chamado pela preparação
  do cenário 2 (`repouso(casa, 1000)`, linha 300). É a espera de **até 15 s pela casa dormir** depois de o
  mouse ir para a esquerda. Ela existia desde a 7B e não foi alterada.
- Estado na falha: camZ −50 na carta 0, sem `auto`, visível e livre, com `quadroPedido: true` e
  `dormindo: false` — a casa ainda pedia quadros. Nenhuma rachadura chegou a ser criada; o cenário 3 não
  rodou.
- Na coleta diagnóstica, minutos antes e com a mesma preparação, essa espera tinha passado.
- **Hipótese (não verificada; o yaw não é registrado ao longo do tempo):** no Firefox headless há ~1,5–2
  callbacks/s. Com `dt` limitado a 80 ms, a interpolação do olhar até a tolerância de 0,02°, depois de uma
  virada de ~40°, precisa de ~20 callbacks, ou seja, ~10–15 s. Isso fica no limite do prazo de 15 s. Seria o
  mesmo ritmo lento compartilhado da 7A.1, não uma regressão demonstrada; também não foi provado que não haja
  outra causa.
- Não houve repetição, aumento de prazo nem mudança no produto.

**Ajuste mínimo sugerido (não feito):** registrar yaw e pitch, e o momento de dormir, nas esperas de repouso. Com
isso, decidir se o prazo de preparação deve acompanhar o ritmo medido do Firefox ou se há outra causa, antes
de nova passagem dos cenários 2 e 3 no Firefox.

Arquivos: `tests/artifacts/cpu-casa/tarefa7b5/`:

- `teste-antes.mjs`, `teste-com-registros.mjs` e `teste.diff`;
- `diagnostico/`: comando, hashes, log, `teste-registros.diff` e `execucao/`, com `medidas.json` (amostras
  brutas em `c2geo.brutas`), `c2-durante.png` e `c2-fim.png`;
- `final/`: comandos, hashes, `criterio.diff`, `chromium-c2.log`, `firefox-c2c3.log`,
  `diagnostico-chromium-c2/` e `diagnostico-firefox/`, com estado da falha e captura.

### Lacunas abertas

- **7B não concluída:** no Firefox, o cenário 2 falhou na preparação e o 3 não foi executado. No Chromium os
  três estão aprovados, mas em execuções complementares (7B.3, 7B.4 e 7B.5), não numa passagem única.
- Suítes antigas da casa não rodadas no código atual; jardim, Álbum, fundo e ciclos só com cobertura antiga.
- Fechamento: builds dos três modos, vídeo e documentação.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7B.6 — preparação do olhar no Firefox, critério do cenário 1 e passagem final (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
`pages-t4` reutilizado, com a casa idêntica à árvore. O teste no início era igual ao da 7B.5 (hash conferido).
Histórico e aprovação da 7A.2 preservados.

### 1. Sonda da espera de preparação (uma, Firefox; sem rachaduras)

- **Predicado real** de `repouso()`: `Bau.corredor.agenda.dormindo || Bau.corredor.agenda.timer`, com
  `dormindo = dormiu && !rafId` (`corredor.js:756`).
- **Quando a casa dorme:** só quando `cameraEmMovimento` é falso, isto é, com yaw e pitch iguais aos alvos.
  A interpolação (`corredor.js:593-602`) usa `kc = 1 − 0,93^(dt/16,7)`, com `dt ≤ 80`, e encaixa abaixo de
  `EPS_ANG = 0,02°`.

A sonda `tarefa7b6/sonda/sonda-olhar.mjs` reproduz a preparação de `2,3` e a virada do olhar do cenário 2:

- **Polling:** espera natural de porta e predicado com `polling: 100`, como na suíte.
- **Observação:** até 30 s, com marco aos 15 s; sem rAF próprio, só os callbacks `quadro` marcados.
- **Amostras e alvos:** amostras a cada 500 ms. Os alvos de yaw e pitch foram **calculados** pela fórmula do
  produto, porque não são campos do estado.

Linha do tempo em `sonda/linha-do-tempo.tsv`, dados em `sonda.json`, captura em `sonda-final.png`.

| Medido | Valor |
| --- | --- |
| espera natural de porta | 820 ms |
| erro inicial de yaw (alvo −39,378°, com mouse a 25 %) | −23,7° |
| redução do erro por callback | fator ≈ 0,706 constante (= `1 − kc` com `dt = 80`: todo callback chegou com mais de 80 ms) |
| callbacks da casa | 24; intervalo mediano 490 ms, máximo 1 037 ms (~2/s) |
| callbacks até o encaixe em 0,02° | 21 (pela fórmula: ln(0,02 / 23,7) / ln(0,706) ≈ 20,3) |
| condição do predicado atingida | **sim**: 11 443 ms depois do início da espera (12 286 ms depois da virada); `dormindo` e `timer` verdadeiros, nenhuma parte de `cameraEmMovimento` ativa |
| durante a espera | sempre 1 rAF pendente; sem pausa nem aba oculta; camZ parado em −50; sem `auto`, rolagem ou giro; 0 erros de página |

**Conclusão:** a convergência é normal e compatível com a interpolação e o ritmo medidos. Não houve falta de
agendamento. A falha da 7B.5 (mais de 15 s) cabe no mesmo mecanismo com callbacks um pouco mais espaçados:
21 callbacks ao intervalo máximo medido, ~1 s, dão ~22 s. Isso é **inferência a partir da sonda**; a falha da
7B.5 em si não teve linha do tempo.

### 2. Ajuste de prazo (só preparação, só Firefox)

O prazo foi fixado antes da passagem final: **30 s** (`PREPARO_FIREFOX_MS`), aplicado **apenas** à espera de
preparação do cenário 2, `repouso(casa, 1000, …)`, e **só no Firefox**. A justificativa é a conta acima
(~22 s) mais margem, dentro do teto da tarefa.

As demais esperas (15 s), o limite de `dt`, a velocidade, a tolerância angular, o sinal de repouso, as
preferências e a GPU não mudaram. O prazo vem do novo parâmetro `prazoSonoMs` de `repouso()`, com padrão de
15 000 ms.

### 3. Critério de visibilidade do cenário 1

Agora a caixa do `<svg>` da Chapeuzinho precisa ter largura e altura maiores que 0 e o centro **dentro do
viewport do próprio iframe** (`0..innerWidth × 0..innerHeight`), o mesmo princípio do cenário 2. O critério
antigo, `y 88–768` sobre coordenadas locais, fica só registrado (`visivelCriterioAntigo`). Ele tanto excluía o
topo válido quanto aceitava pontos abaixo dos 680 px do viewport local.

Atraso, movimento, balanço, limpeza e os demais critérios não mudaram. Diff total em `tarefa7b6/teste.diff`.

### 4. Passagem final (`BAU_TEST_CICLOS_CENARIOS=1,2,3`, `BAU_TEST_TRACE=nao`; Chromium, depois Firefox)

| Cenário | Chromium 156.0.8078.4 | Firefox 162.0 |
| --- | --- | --- |
| 1 Chapeuzinho e lobo no corredor | **aprovado — 7B.6** | **aprovado — 7B.6** |
| 2 rachaduras (pulso de 0,85 s) | **aprovado — 7B.6** | **aprovado — 7B.6** |
| 3 pausa pelo site (Álbum e Fechar) | **aprovado — 7B.6** | **aprovado — 7B.6** |

**Uma passagem completa por navegador**, os três cenários na mesma execução (`final/chromium.log` e
`final/firefox.log`, saída 0), sem reaproveitar resultados anteriores.

| | Chromium | Firefox |
| --- | --- | --- |
| **Cenário 1** | | |
| travessia, pelo timer real | após 6,4 s; 1 ciclo | após 6,1 s; 1 ciclo |
| Chapeuzinho | −101 → 1 616 px | −200 → 1 378 px |
| lobo parado até / andando a partir de (ciclo) | 4 483 / 4 883 ms | 4 000 / 4 666 ms |
| balanço | 18 valores | 12 valores |
| limpo até (ciclo) | 14 081 ms | 13 606 ms |
| visível, critério novo e antigo | sim / sim | sim / sim |
| callbacks/s durante → repouso | 29,4 → **10** | 1,6 → **1,7** |
| **Cenário 2** | | |
| opacidades do pulso | 18 (0,151–0,749) | 12 (0–0,747) |
| `.some` / remoção | 11 200 / 13 601 ms | 11 008 / 13 809 ms |
| visível (critério da 7B.5) | sim | sim |
| callbacks/s durante → repouso | 29,1 → **10** | 1,8 → **2** |
| **Cenário 3** | | |
| abertura do palco | terminou em 2 977 ms; transform `none` | terminou em 2 216 ms; transform `none` |
| casa recriada | uma única, carta 0, Δz 0 px, sem o efeito antigo, 4 intervalos | idem |
| repouso | **10** callbacks/s, ≤ 1 rAF pendente, sem rAF + timer | **1,7** callbacks/s, idem |

Janelas de repouso limpas e conclusivas nos 6 casos. 0 erros de página. No Firefox, os callbacks/s refletem o
ritmo do headless (7A.1); não são FPS apresentados. O tempo real da espera de preparação no Firefox não foi
gravado na passagem, só a aprovação dentro do novo prazo.

### Situação: **tarefa 7B concluída**

Os três cenários foram aprovados em Chromium e Firefox, em uma passagem completa por navegador, nesta
configuração (headless, 1366 × 768, mouse, sem desaceleração, sem trace contínuo, `pages-t4`).

Arquivos em `tests/artifacts/cpu-casa/tarefa7b6/`:

- `teste-antes.mjs` e `teste.diff`;
- `sonda/`: sonda, comando, hashes, log, `sonda.json`, `linha-do-tempo.tsv` e captura;
- `final/`: comandos, hashes do produto e do teste, `chromium.log`, `firefox.log`, `diagnostico-chromium/` e
  `diagnostico-firefox/`.

### Lacunas abertas

- Suítes antigas da casa não rodadas no código atual (quadros, progressiva, Pages em subpasta,
  apresentação, cartas de duas faces, enquadramento, celular sem casa, interface/navegação).
- Jardim, Álbum, fundo e ciclos com sorteios ligados só com cobertura antiga (`etapa17/`).
- Firefox com trace ligado: falha da 7A sem causa comprovada.
- Fechamento: builds dos três modos, vídeo e documentação (`docs/CORRECOES-E-VALIDACAO-LOCAL.md`,
  `docs/DESEMPENHO.md`).
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7C — regressão dos quadros e cliques da casa (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto e
nenhuma no teste**. As conclusões da 7A.2 e da 7B continuam valendo.

**Configuração real da suíte** (`tests/casa-quadros-browser.mjs`, sem alteração; hash em `tarefa7c/teste-sha256.txt`):

- **Build:** da **apresentação** (base `/`), servido pela própria suíte com
  `vite preview --mode apresentacao --outDir <pasta>` na porta 5189. Escolha da pasta: `BAU_DIST_APRESENTACAO`.
- **Serviços:** nenhum (apresentação sem API nem banco); nenhum mock adicional foi necessário.
- **Diagnóstico:** o compartilhado, com `BAU_TEST_TRACE=nao` (o relatório confirma `trace: desligado`).
- **Navegadores:** o Chromium (GPU) roda sempre; com `BAU_TEST_FIREFOX`, a mesma chamada repete no fim as
  verificações de alvo no Firefox. Foi feita **uma única chamada**; o Chromium fica aberto e ocioso enquanto
  o Firefox roda (é o desenho do script).
- **Limitação do script:** o contexto do Firefox **não** é criado por `diag.contexto`, então na falha não há
  captura nem estado da página do Firefox.

**Build:** o `pages-t4` não serve, porque usa a base `/Bau-das-Lendas/`. Gerei só o build da apresentação, em
saída temporária: `vite build --mode apresentacao --outDir <scratchpad>/apres-t7c`. É o build de
`npm run build:apresentacao`, sem o `tsc` e sem o pré-build, que na 7B.4 não alterou nada.

- Os arquivos da casa são iguais aos da árvore (`produto-sha256.txt`), e `modo.js` tem `APRESENTACAO = true`.
- `dist-apresentacao/` ficou intacto (mesma data), assim como o `git status`.

Comandos em `tarefa7c/comandos.txt`; log em `casa-quadros.log`; diagnóstico em `diagnostico/`, com relatório,
log e capturas do Chromium. Firefox **162.0** snap; Chromium 156.0.8078.4; headless.

### Resultado: **Chromium aprovado nos 8 casos; Firefox falhou**; parado sem repetir

| Caso (o que o arquivo cobre) | Chromium | Firefox |
| --- | --- | --- |
| 1 alvos do clique, 1366 × 768: cartas 0–15 e 24, 37, 59, de longe e em foco (grade 6 × 8, `alvoEm`), nada da parede por cima, carta fora de foco à frente da parede | **aprovado** (36 vistas) | **falhou** na carta 2 em foco |
| 2 cliques reais: carta fora de foco leva até ela sem abrir porta; carta em foco abre no Álbum; volta do Álbum recria a casa; porta ofuda abre | **aprovado** | não coberto pelo ramo Firefox (só o clique na carta 5) — não executado |
| 3 trechos desmontados e recriados (fundo e volta): alvos e afastamento; 6 trechos, cache 4/4 | **aprovado** | — (só Chromium) |
| 4 Câmera e volta à casa; `.carta` fora de `#mundo .parede` sem afastamento | **aprovado** | — (só Chromium) |
| 5b portas abertas (shoji, ofuda, lua, jharokha, capiz) não tomam o clique das cartas vizinhas | **aprovado** | — (só Chromium) |
| 6 transição de foco com movimento normal (3→4, 4→5, 6→7, 10→11) | **aprovado** | — (só Chromium) |
| 7 janela estreita 390 × 844 com mouse | **aprovado** | — (só Chromium) |
| 7 janela estreita 844 × 390 com mouse | **aprovado** | — (só Chromium) |
| 8 Firefox: varredura das cartas 0–15 e 24, 37, 59, mais o clique na carta 5 | — | **falhou** (ver abaixo); o clique não foi executado |

Erros de página: 0; erros e avisos de console: 0.

**A falha no Firefox:**

- **Fatos:** `AssertionError: firefox 162.0 carta 2 em foco: foco false, esperado true`. A última verificação
  registrada foi "carta 2 em foco: alvo do clique é a carta". A etapa durou 18,3 s antes da falha.
  - O teste posiciona a câmera na parada da carta 2 (`Bau.corredor.posicionar`, `olhar`) e espera **700 ms
    fixos**. Depois lê a classe `foco` da carta.
  - A classe é aplicada pelo laço da casa (`quadro` → `marcar`, `corredor.js:440` → `aplicarFoco`, `corredor.js:332`).
  - As vistas anteriores (cartas 0 e 1, de longe e em foco, e a carta 2 de longe) passaram, porque a falha
    ocorreu nessa vista.
  - Não há captura nem estado do Firefox, pela limitação do script descrita acima.
- **Hipótese (não verificada nesta tarefa):** a espera fixa de 700 ms pode ser curta para o Firefox headless
  desta máquina. Ele entregou ~2 callbacks/s à casa, com intervalos de até ~1 s (7B.6, 7A.1). Se nenhum
  `quadro` rodou dentro dos 700 ms depois de `posicionar`, a classe `foco` ainda não foi aplicada.
  - Isso **não está demonstrado** para esta falha: não houve linha do tempo nem estado. Também não está
    descartado um defeito de foco no Firefox.
  - Por isso o caso **não** foi tratado como erro inequívoco de instrumentação. Não houve ajuste nem
    repetição.
- **Próximo passo sugerido (não feito):** registrar, na falha do ramo Firefox, o estado da casa (`e.i`, `camZ`,
  callbacks e agenda) e a captura. Por exemplo, criar o contexto do Firefox por `diag.contexto`, sem mudar
  critérios. Ou fazer uma sonda curta medindo o tempo entre `posicionar` e a aplicação de `foco` no Firefox.
  Só então decidir se a espera de 700 ms precisa acompanhar o ritmo do navegador.

### Cobertura que esta suíte fecha

- **Chromium:** os quadros e cliques da casa no código atual — alvos e afastamento, cliques reais
  carta/porta/Álbum, trechos recriados, Câmera e volta, portas abertas, transição de foco e janelas estreitas
  com mouse. É regressão funcional, não comparação de desempenho.
- **Firefox:** aberto (falha acima).

### Lacunas abertas

- **Firefox da suíte dos quadros:** falha da carta 2 em foco sem causa comprovada; a varredura e o clique
  restantes não foram executados.
- Outros recortes: carga progressiva, Pages/apresentação, cartas de duas faces/enquadramento, experiência
  móvel sem casa, interface/navegação e demais suítes pertinentes.
- Firefox com trace ligado: falha da 7A sem causa comprovada.
- Fechamento: builds dos três modos, vídeo e documentação.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7C.1 — foco dos quadros no Firefox: diagnóstico e ramo Firefox revalidado (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
Build da apresentação (base `/`) da 7C reutilizado (`<scratchpad>/apres-t7c`), com a casa idêntica à árvore
(`tarefa7c1/*/produto-sha256.txt`). Firefox **162.0** snap, headless, 1366 × 768, mouse, sem desaceleração,
`BAU_TEST_TRACE=nao`.

**Ajustes de teste** em `tests/casa-quadros-browser.mjs` (diff total em `tarefa7c1/teste.diff`; da
sincronização, em `final/sincronizacao.diff`):

- `BAU_TEST_QUADROS_SO_FIREFOX=1`: roda só o ramo Firefox, **sem abrir o Chromium**. Diferença em relação à 7C,
  onde o Chromium ficava aberto e ocioso; isso **não** prova a causa da falha antiga.
- O contexto do Firefox agora vem de `diag.contexto`, com captura e estado da página na falha, mais
  `estado-casa-firefox-na-falha.json`. O navegador só fecha depois de `diag.finalizar`.
- `BAU_TEST_QUADROS_DIAG_FOCO=1`: reprodução diagnóstica, descrita no item 1.
- Padrões inalterados: sem essas variáveis, a suíte roda como antes.

### 1. Reprodução diagnóstica (uma; não aprova)

Mesma sequência de vistas do ramo Firefox: cartas 0–15 e 24, 37, 59, de longe e em foco. Cada vista foi
avaliada **aos 700 ms, como antes**, e **sem asserções**. Por posicionamento, registrei a cada 50 ms (por
`setInterval`, sem rAF próprio):

- callbacks `quadro` da casa e ciclos efetivos (chamadas de `Bau.decor.atualizar`, uma por ciclo processado,
  `corredor.js:624`);
- `camZ`, carta ativa, montagem e classe `foco` da carta;
- agenda, pausa e visibilidade.

Depois dos 700 ms, a observação continuou passiva até o estado esperado ou 5 s. Arquivos em
`tarefa7c1/diagnostico/`: `resumo-vistas.tsv`, `execucao/firefox-foco-linha-do-tempo.json` e
`execucao/firefox-diag-final.png`.

**Cadeia real:** `posicionar` escreve `camZ` e monta os trechos na hora. O **próximo ciclo efetivo** chama
`marcar` (`corredor.js:586` → `440`), que chama `aplicarFoco` (`:332`) e põe a classe `foco`.

**Fatos (38 vistas):**

- **Primeiro callback depois do posicionamento:** entre **52 e 1 112 ms**. Sempre havia 1 rAF pendente; sem
  pausa, com a aba visível e a carta montada.
- **Vistas sem ciclo efetivo aos 700 ms:** **5** — carta 0 em foco; carta 3 em foco (1ª tentativa de olhar);
  e as vistas de longe das cartas 5, 6 e 12. Nelas, o estado lido era o **anterior** ao posicionamento.
  - **Erro no comentário do teste:** o comentário de `olharVista` em `tests/casa-quadros-browser.mjs` diz "em 6
    delas"; a recontagem dá 5. O arquivo **não foi editado depois da passagem final**, para manter o hash
    registrado; corrigir o comentário fica para a próxima mudança do teste.
  - **Carta 3 em foco** (1ª tentativa de olhar, força 0,75): foco **falso aos 700 ms**, verdadeiro aos
    **823 ms**, junto com o 1º ciclo. É o mesmo sintoma da carta 2 na 7C.
  - **As outras 4 "passaram" com estado velho:** a carta 0 já estava em foco desde a entrada, e as vistas de
    longe esperavam foco falso.
- **Em todas as 38 vistas**, o estado esperado (foco verdadeiro ou falso) apareceu **no 1º ciclo efetivo**.
  Nenhuma deixou de atingi-lo em 5 s.

**Conclusão:** é processamento tardio normal do Firefox headless. A espera fixa de 700 ms é inadequada, porque
avalia antes de qualquer ciclo em parte das vistas e aceita estado anterior. A falha da 7C (carta 2) **não
reapareceu nesta carta**, mas o mesmo mecanismo reapareceu na carta 3. A causa da falha antiga fica
**fortemente indicada, não comprovada**: a execução da 7C não teve linha do tempo.

### 2. Correção de sincronização (só no ramo Firefox)

No ramo Firefox, a pausa de 700 ms deu lugar a uma **espera de condição com teto de 5 s**, em todas as vistas
da varredura e na preparação do clique na carta 5. A condição:

- pelo menos um ciclo efetivo novo depois do posicionamento;
- `camZ` igual ao solicitado;
- carta ativa = a carta da **parada** solicitada — `i − 2` nas vistas de longe, `i` em foco. De longe, a carta
  avaliada não precisa ser a ativa.

Depois disso, a grade e **todas** as asserções são as de antes, inclusive foco **falso** de longe, agora sem
estado velho: alvos do clique, nada da parede por cima e afastamento. Nada é forçado e não há novo movimento.
O caminho do Chromium continua chamando o `olhar` de 700 ms, com as mesmas asserções.

### 3. Passagem final do ramo Firefox (uma)

`tarefa7c1/final/` (comando, hashes, `firefox.log`, `execucao/` com relatório, log e captura
`capturas/firefox-final.png`): **aprovado**. São 36 vistas (cartas 0–15 e 24, 37, 59, de longe e em foco), sem
nada da parede por cima; o clique na carta 5 leva até ela. 0 erros de página ou de console; trace desligado.

| Suíte dos quadros | Chromium 156.0.8078.4 | Firefox 162.0 |
| --- | --- | --- |
| cobertura | 8 casos (alvos 1366 × 768, cliques reais carta/porta/Álbum, trechos recriados, Câmera e volta, portas abertas, transição de foco, 2 janelas estreitas) | ramo próprio: varredura das cartas 0–15, 24, 37, 59 (longe e foco) e clique na carta 5 |
| resultado | **aprovado — 7C** | **aprovado — 7C.1** (sincronização corrigida, execução isolada) |

**Preservação da aprovação do Chromium (7C):** o produto é idêntico (mesmos hashes). Os critérios e a execução
do Chromium não mudaram: o diff troca `olhar` por `olharVista`, que para motores que não são Firefox chama o
mesmo `olhar` de 700 ms, e as asserções só ficam desligadas no modo diagnóstico. São **execuções separadas**,
não uma passagem única dos dois navegadores. O ramo Firefox não cobre os 8 casos do Chromium: cliques em
porta/Álbum, trechos recriados, Câmera, portas abertas, transição de foco e janelas estreitas seguem
**sem cobertura no Firefox**.

### Lacunas abertas

- Casos da suíte dos quadros sem ramo Firefox (acima).
- Outros recortes: carga progressiva, Pages/apresentação, cartas de duas faces/enquadramento, celular sem casa,
  interface/navegação e demais suítes pertinentes.
- Firefox com trace ligado: falha da 7A sem causa comprovada.
- Fechamento: builds dos três modos, vídeo e documentação.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7D — regressão da carga progressiva da casa (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto e
nenhuma no teste**. As conclusões da 7A.2, da 7B, da 7C e da 7C.1 continuam valendo, com seus limites: o ramo
Firefox dos quadros não cobre os 8 casos do Chromium, e a falha antiga com trace ligado segue sem causa
comprovada.

**Configuração real da suíte** (`tests/casa-progressiva-browser.mjs`, sem alteração; hashes em
`tarefa7d/teste-sha256.txt`):

- **Build:** do **Pages**, com base `/Bau-das-Lendas/`, escolhido por `BAU_PAGES_SAIDA`. Servido pelo servidor
  estático do projeto, **sem fallback**, na porta 5195.
- **Navegador:** **somente Chromium** (headless, GPU `--use-angle=gl-egl`). A suíte não tem ramo Firefox, e
  nenhum foi acrescentado.
- **Diagnóstico:** o compartilhado, com `BAU_TEST_TRACE=nao` (o relatório confirma `trace: desligado`).
- **Serviços:** nenhum; `/api/**` é abortado pela própria suíte. Mocks: as rotas de falha controlada do próprio
  teste.
- **Build usado:** `pages-t4`, o Pages gerado na 7B.4. Os arquivos da casa são iguais aos da árvore
  (`produto-sha256.txt`). O build de apresentação na raiz (`apres-t7c`) **não** é compatível e não foi usado.
- **Árvore:** o `git status` ficou igual antes e depois (`git-status-antes.txt`).

Comando em `tarefa7d/comando.txt`; log em `casa-progressiva.log`; relatório e log do diagnóstico em
`tarefa7d/diagnostico/`. Chromium 156.0.8078.4.

### Resultado: **5/5 aprovadas no Chromium**, uma passagem, todos os casos executados

| Caso (o que o arquivo cobre) | Resultado |
| --- | --- |
| entrada progressiva (1280 × 800): só o jardim essencial, 0/27 trechos do corredor montados, 61 receitas de quadros, 1º ciclo validado, entrada enxuta (< 950 nós), sem gravação local nem pedido à API | **aprovado** (689 nós) |
| caminhada, cache e ciclos (janela estreita 390 × 844 **com mouse**, sem `hasTouch`; o gesto de arrastar representa um computador com tela de toque): toque no jardim, portas, retomada com jardim adiado e posição preservada, cache de trechos limitado, nós limitados ao voltar ao portão, 3 ciclos sem acúmulo | **aprovado** (689 → 689 → 689 nós) |
| falhas controladas: catálogo indisponível, script do corredor ausente e erro no 1º ciclo oferecem Tentar novamente e Voltar ao início, sem liberar tela vazia | **aprovado** |
| cancelamento durante a carga: a instância anterior é abortada e a reentrada começa limpa, sem duplicação | **aprovado** |
| subpasta sem vazamento: 750 pedidos servidos sem sair de `/Bau-das-Lendas/`, sem `/api` e sem 404 inesperado | **aprovado** |

**Erros registrados no relatório — todos das falhas controladas, nenhum inesperado:**

- 1 `pageerror`, "Catálogo oficial indisponível", no contexto `falha-catalogo`;
- 2 mensagens de console `ERR_FAILED`, nos contextos `falha-catalogo` e `falha-script`;
- 3 requisições com falha: `lendas-ra.json` e `corredor.js` bloqueados de propósito, e `lendas-ra.json`
  abortado no cancelamento.

Nenhum erro fora dessas etapas.

### Cobertura que esta suíte fecha

Carga progressiva da casa no código atual **no Chromium**, sobre o artefato do Pages em subpasta:

- montagem sob demanda, cache e limite de trechos e de nós;
- ciclos de entrada e saída sem acúmulo;
- recuperação de falhas controladas e cancelamento da carga;
- ausência de vazamento da base e de chamadas à API.

É regressão funcional, não comparação de desempenho. **Não valida o Firefox**: a suíte não tem ramo Firefox.

### Lacunas abertas

- Carga progressiva no Firefox: sem cobertura (a suíte só roda no Chromium).
- Casos da suíte dos quadros sem ramo Firefox (7C.1).
- Outros recortes: Pages/apresentação, cartas de duas faces e enquadramento, celular sem casa, interface e
  navegação, e demais suítes pertinentes.
- Firefox com trace ligado: falha da 7A sem causa comprovada.
- Fechamento: builds dos três modos, vídeo e documentação. A etapa **não** está pronta para publicar.
- Firefox de computador não valida Firefox Android nem o A34.

## Tarefa 7E — fluxos de Pages e da apresentação local (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto e
nenhuma nos testes**. `git status` e `IMPRESSAO/` ficaram iguais antes e depois (`tarefa7e/git-status-antes.txt`,
`impressao-sha256-antes.txt`; os 4 arquivos têm os mesmos hashes). As conclusões da 7A.2, da 7B, da 7C, da 7C.1
e da 7D continuam valendo, com seus limites.

Execuções em sequência, uma por vez, ambas **somente no Chromium** (as duas suítes só têm Chromium; nenhum
Firefox foi acrescentado), headless com GPU, `BAU_TEST_TRACE=nao` (o relatório confirma trace desligado).
Chromium 156.0.8078.4. Nenhuma API ou banco; as duas suítes bloqueiam e contam `/api`.

### 1. Pages em subpasta: `tests/pages-subpasta-browser.mjs`

- **Artefato:** `pages-t4`, o build do Pages com base `/Bau-das-Lendas/`, da 7B.4. Os arquivos da casa são
  iguais aos da árvore (`tarefa7e/pages/produto-sha256.txt`).
- **Servidor:** o estático da própria suíte, sem fallback, na porta 5190.
- **Opções aceitas:** `BAU_PAGES_SAIDA`, `BAU_TEST_BASE` e `BAU_TEST_PORTA_PAGES`.

Comando em `pages/comando.txt`; log e diagnóstico em `pages/`.

**Resultado: 11/11 aprovadas.**

| Caso | Resultado |
| --- | --- |
| artefato: 184 referências de HTML, CSS, importmap e `import()` existentes e dentro da base | aprovado |
| 22 recursos obrigatórios com 200, tipo MIME certo e sem HTML disfarçado; 404 real no que falta; fora da base, 404; `/Bau-das-Lendas` → 301 | aprovado |
| entrada: aviso de modo de testes, 0/60, imagens e fontes da subpasta | aprovado |
| casa: iframe dentro da base; quadro → Álbum → casa de volta | aprovado |
| câmera **simulada** lendo o QR impresso: baú GLB, 3 baús com a carta virando e luz apagada ao fim; trilhas encerradas ao sair | aprovado |
| Álbum: 3/60 já na montagem; coleção preservada entre Câmera, Álbum e casa | aprovado |
| coleção completa: 60/60 na montagem do Álbum; arte da base; clique na arte = uma face | aprovado |
| acesso direto a `casa/index.html` e a `ra.html` volta ao início dentro da base (2 verificações) | aprovado |
| recarregar começa do zero; `?album=1`; câmera da apresentação aberta sozinha não liga | aprovado |
| 391 pedidos: todos dentro da base, nenhum 404 além dos provocados, nenhum pedido à API, nenhum erro de página | aprovado |

**Erros no relatório:**

- 0 `pageerror` e 0 console de erro ou aviso.
- **2 requisições abortadas** (`ERR_ABORTED`) na etapa `colecao-completa`: `lendas-ra.json` e `modo.js`. Não
  são 404 nem erro de página, e a etapa passou.
- **Hipótese, não verificada:** aborto de pedidos em curso quando a página navega ou recarrega dentro dessa
  etapa.

### 2. Apresentação local: `tests/apresentacao-browser.mjs`

- **Artefato:** `apres-t7c`, o build da apresentação com base `/`, da 7C (`vite build --mode apresentacao`).
  `modo.js` traz `APRESENTACAO = true`; os arquivos da casa são iguais aos da árvore
  (`apresentacao/produto-sha256.txt`).
- **Servidor:** a suíte não tem opção de pasta (seu servidor próprio serve `dist-apresentacao/`), mas aceita
  `BAU_TEST_ORIGIN_APRESENTACAO`. Abri um `vite preview --mode apresentacao --outDir <apres-t7c> --port 5176`,
  o mesmo comando da suíte mais `--outDir`, e o encerrei ao fim. `dist-apresentacao/` não foi usado nem tocado.
- **Ressalva de registro:** o campo `build` do relatório da suíte descreve `dist-apresentacao/` (lido do disco),
  **não** o artefato servido. O artefato real é o de `produto-sha256.txt`.

Comandos em `apresentacao/comando.txt`; log e diagnóstico, com capturas, em `apresentacao/`.

**Resultado: 22/22 aprovadas.**

| Caso | Resultado |
| --- | --- |
| aviso inicial (foco, fundo inerte, não liga a câmera; botão e Escape; reaparece ao atualizar e em outra aba; nada guardado) | aprovado |
| aviso em 320 × 568 e 360 × 640 | aprovado |
| entrada em 1366 × 768, 1920 × 1080, 320 × 568 e 360 × 640 (lanternas, camada estática, só duas chamas animadas) | aprovado |
| toque na carta: um toque = uma face; arrastar, rolar, selecionar e link não viram | aprovado |
| abre sem conta: "Modo de apresentação · Progresso temporário 0/60" | aprovado |
| câmera **injetada** com o QR impresso (PNG de `IMPRESSAO/`); 3 s de leitura contínua não concedem carta | aprovado |
| 8 toques seguidos + 5 durante a carta = 1 carta; a luz acende e apaga | aprovado |
| Novo baú com o QR enquadrado: 6 cartas diferentes, sem conta nem limite diário; recursos 3D constantes | aprovado |
| aba em segundo plano pausa a leitura sem apagar o progresso | aprovado |
| VER NO ÁLBUM abre a carta no livro (6/60); o stream da câmera termina | aprovado |
| carta no Álbum: duas faces, arrastar e rolar não viram, Enter/Espaço, foco visível, Escape em dois níveis | aprovado |
| casa recebe a coleção da aba (6 selos) **por mensagem**; "Abrir o baú em RA" da casa abre a câmera na mesma página | aprovado |
| Reiniciar com confirmação; mensagens atrasadas, forjadas ou de outra janela não repõem cartas | aprovado |
| coleção completa: 60 cartas sem repetidas, raridades oficiais, 61ª sem carta, Álbum 60/60, reinício na câmera | aprovado |
| QR de teste, pessoal e desconhecido: mensagem clara, sem baú; Início encerra o stream | aprovado |
| outra aba começa vazia; atualizar zera; fechar e reabrir começa vazia | aprovado |
| `/ra.html` volta ao início; `/ra-apresentacao.html` sozinha não liga; `?conta` e `?qr` não abrem conta | aprovado |
| Reiniciar durante a animação do baú | aprovado |
| câmera negada e ausente: mensagem própria e TENTAR NOVAMENTE | aprovado |
| erro de recurso (jsQR indisponível): mensagem e TENTAR NOVAMENTE | aprovado |
| celular 390 × 844 com toque: câmera e Álbum da apresentação, carta alterna as faces (sem a casa) | aprovado |
| nenhuma chamada a `/api` no percurso todo (cookie de conta real presente e intocado) | aprovado |

**Erros no relatório:** 0 `pageerror`. Os demais ficaram nas etapas de falha provocada:

- `camera-negada-ausente`: console "Câmera: NotAllowedError" e "NotFoundError"; dois pedidos abortados de
  `three.module.min.js` e `jsQR.js`.
- `erro-de-recurso`: `jsQR.js` com 500 provocado, console "O leitor de QR não carregou" e um pedido abortado.

Nenhum erro fora dessas etapas. **Hipótese, não verificada:** os abortos de `three`/`jsQR` em
`camera-negada-ausente` vêm da saída da câmera antes de esses scripts terminarem de carregar.

**O que a simulação cobre e o que não cobre:**

- A câmera é **injetada** (`getUserMedia` → canvas com o PNG impresso e outros QRs) e **não** valida uma câmera
  física nem o A34. O roteiro de aparelho está em `docs/MODO-APRESENTACAO.md`.
- A coleção completa (60/60) e os selos da casa são preenchidos por **mensagens e fluxo simulado**. Isso não
  equivale a abrir 60 baús por cliques reais. A abertura real por toque foi exercitada em 6 a 7 cartas.

### Situação: **7E concluída nesta configuração**

As duas suítes passaram na cobertura existente, sem casos pulados, somente no Chromium.

**O que fecha:** os fluxos de Pages em subpasta (artefato, recursos, base, ausência de API) e da apresentação
local (aviso, câmera simulada, baús, Álbum, casa por mensagem, reinício, abas, recursos e erros provocados)
**no Chromium**, no código atual. É regressão funcional, não comparação de desempenho.

### Lacunas abertas

- Pages e apresentação no Firefox: sem cobertura (as suítes só têm Chromium).
- Carga progressiva no Firefox e casos dos quadros sem ramo Firefox (7C.1, 7D).
- Outros recortes: cartas de duas faces e enquadramento, celular sem casa, interface e navegação, e demais
  suítes pertinentes.
- Firefox com trace ligado: falha da 7A sem causa comprovada.
- Fechamento: builds dos três modos, vídeo e documentação. A etapa não está pronta para publicar.
- Câmera física e o A34: não validados por estas suítes.

## Tarefa 7F — cartas de duas faces e enquadramento (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto e
nenhuma nos testes**. Ficaram iguais antes e depois (arquivos em `tarefa7f/`): `git status`, `IMPRESSAO/`
(mesmos hashes) e `dist-apresentacao/` (mesma data). As conclusões da 7A.2 até a 7E continuam valendo, com
seus limites.

### Conferência dos registros da 7E (sem reexecução)

O relatório do Pages (`tarefa7e/pages/diagnostico/relatorio.json`) traz, para as duas requisições abortadas,
só o instante, o contexto (`pages`), a etapa (`colecao-completa`) e a URL. **Não traz o quadro que fez o
pedido.**

- **`lendas-ra.json`**, abortado 96 ms depois do início da etapa (18:19:43.432):
  - a etapa anterior (`album`) terminou com **Fechar o Álbum**, o que recria o iframe da casa;
  - esta etapa abre a **Câmera** em seguida, e a Câmera **remove** o iframe da casa (contrato de `src/App.tsx`);
  - quem pede o catálogo é a casa (`casa/js/main.js`).
  - A cronologia é **compatível** com o cancelamento da carga de uma casa desmontada.
- **`modo.js`**, abortado aos 827 ms da etapa (18:19:44.163):
  - ele é importado pela casa (`main.js`, `colecao.js`, `cartas-flip.js`) e pela câmera (`ra-apresentacao.js`);
  - nesse intervalo a câmera foi aberta, completou 57 sorteios e foi fechada;
  - sem o quadro de origem, não dá para atribuir o pedido.
- **Fluxo completo:** a etapa terminou bem (60/60, carta 011 com arte da base, uma face por clique). Nenhuma
  instância ativa ficou sem recurso; não houve 404, erro de página nem pedido à API.

**Classificação:** a causa fica **em aberto** — compatível com cancelamento por desmontagem, mas não comprovada.
Não é bloqueio.

**Ressalva mantida:** na 7E, o campo `build` do relatório da apresentação aponta `dist-apresentacao/`, mas o
artefato servido foi `apres-t7c` (hashes em `tarefa7e/apresentacao/produto-sha256.txt`). Os relatórios brutos
não foram alterados.

### Artefato servido nesta tarefa

As duas suítes iniciam o próprio `vite preview --mode apresentacao` **sem `--outDir`** e não aceitam outra
pasta nem outra origem; por isso servem sempre `dist-apresentacao/`. A pasta foi conferida antes de ser usada:

- é **idêntica byte a byte** ao build temporário atual `apres-t7c` (`diff -r`), exceto `versao.json`, que só
  difere na data de geração;
- os dois `versao.json` registram o commit `a5868638a37e`, `alteracoesLocais: true` e o modo `apresentacao`;
- os arquivos da casa são iguais aos da árvore;
- a pasta foi **apenas servida em leitura**: sem rebuild, com a mesma data antes e depois.

Hashes em `tarefa7f/produto-casa-sha256.txt`, `dist-apresentacao-arvore-sha256.txt` e
`dist-apresentacao-versao.json`.

### 1. Cartas de duas faces: `tests/cartas-duas-faces-browser.mjs`

- **Configuração:** Chromium com GPU, mais o **ramo Firefox** existente (`BAU_TEST_FIREFOX=/snap/bin/firefox`,
  Firefox 162.0) na mesma chamada. A suíte não tem seleção para separar os navegadores, então o Chromium fica
  aberto e ocioso durante o ramo Firefox.
- **Câmera:** a câmera real do projeto, com entrada simulada pelo PNG de `IMPRESSAO/`.
- **Evidências:** a suíte grava capturas e um vídeo curto da virada (gravação dela mesma) em
  `tests/artifacts/etapa13-cartas/`. A pasta anterior foi copiada em `tarefa7f/duas-faces/etapa13-cartas-antes/`,
  e a nova em `etapa13-cartas-depois/`.
- `BAU_TEST_TRACE=nao`. Comando, log e diagnóstico em `tarefa7f/duas-faces/`.

**Resultado: 15/15 aprovadas (13 no Chromium, 2 no ramo Firefox).**

| Caso | Navegador | Resultado |
| --- | --- | --- |
| 8 telas (320 × 568, 360 × 640, 390 × 844, 844 × 390, 740 × 360, 568 × 320, 1366 × 768, 1920 × 1080): carta 2:3 inteira na câmera e no Álbum; as **60** cabem no verso sem rolagem, com resumo de 14–16 px; controles alcançáveis; VER NO ÁLBUM abre a mesma carta | Chromium | 8 aprovadas |
| 568 × 320: a carta cobre o cabeçalho (inerte) só aberta; girar devolve o cabeçalho; NOVO BAÚ, Fechar e VER NO ÁLBUM devolvem; navegação segue | Chromium | aprovado |
| Álbum pelo teclado: abrir não vira; face escondida inerte; foco preso; Enter/Espaço com foco visível; Fontes, link e seleção não viram; 5 cliques rápidos terminam na frente; Escape em dois níveis; nome longo cabe | Chromium | aprovado |
| câmera (celular): legenda; Enter/Espaço; virada de 0,6 s; NOVO BAÚ recomeça pela frente; arte que falha vira frente com o nome | Chromium | aprovado |
| movimento reduzido sem animação de virar (câmera e Álbum); vídeo curto gravado | Chromium | aprovado |
| as 60 cabem no verso nos 16 tamanhos reais de palco | **Firefox 162.0** | aprovado |
| 390 × 844: revelação na câmera, toque/clique vira, verso sem rolagem, VER NO ÁLBUM, Enter vira, Escape fecha | **Firefox 162.0** | aprovado |
| sem chamadas à API; nenhuma resposta ≥ 400 | Chromium | aprovado |

**Erros no relatório:** 0 `pageerror`. 1 requisição com falha (`casa/img/cartas/loira.jpg`, `ERR_FAILED`) e o
console correspondente, na etapa `camera-interacao`. É a **arte que falha provocada** pelo caso "arte que falha
vira frente com o nome" (captura `camera-arte-indisponivel.png`). Nenhum erro inesperado.

### 2. Enquadramento da carta: `tests/enquadramento-carta-browser.mjs`

- **Configuração:** **somente Chromium**; a suíte não tem ramo Firefox.
- **Câmera e cena:** reais, com entrada simulada pelo PNG em tamanhos e posições variáveis.
- `BAU_TEST_TRACE=nao`. Comando, log e diagnóstico em `tarefa7f/enquadramento/`.

**Resultado: 14/14 aprovadas.**

| Caso | Resultado |
| --- | --- |
| 1366 × 768 (QR grande, pequeno, médio na borda, perto do topo); 1600 × 600; 1920 × 1080; 320 × 568; 360 × 640; 740 × 360; 568 × 320; 1024 × 768: carta inteira na tela durante a subida e na área útil ao terminar; título nunca sobre a carta, visível antes e depois (recolhido ou mantido conforme a tela); painel HTML na tela; recursos 3D constantes | 8 aprovadas |
| redimensionar ou girar no meio da subida (1366 × 768 ↔ 768 × 1024) | aprovado |
| movimento reduzido com QR grande | aprovado |
| título: retrato → paisagem → retrato no meio da subida | aprovado |
| título: retrato → computador no meio da subida | aprovado |
| título: movimento reduzido em 320 × 568 (2 aberturas) | aprovado |
| título: reiniciar, suspender e fechar/reabrir a câmera no meio da animação | aprovado |

**Erros no relatório:**

- **14 `pageerror`, um por contexto:** todos `TypeError: Cannot set properties of undefined (setting
  'getUserMedia') at cameraSimulada`. O erro está no **script injetado pelo próprio teste**
  (`addInitScript(cameraSimulada)`, `enquadramento-carta-browser.mjs:46-49,117`), que faz
  `navigator.mediaDevices.getUserMedia = …` em todos os quadros.
- **Fato:** em algum quadro de cada contexto, `navigator.mediaDevices` não existe. Mesmo assim a câmera simulada
  funcionou onde é usada: todas as revelações aconteceram e foram medidas.
- **Hipótese, não verificada:** é o documento inicial `about:blank` ou outro quadro sem `mediaDevices`.
- **Classificação:** ruído da instrumentação do teste, não do produto. Como a suíte passou e a tarefa não pede
  ajuste, não foi alterada. Um ajuste mínimo possível seria proteger a atribuição com
  `if (navigator.mediaDevices)`, sem mudar critérios.

**O que a simulação cobre e o que não cobre:** câmera e telas são **emuladas** (entrada simulada, viewports e
toque sintético). Isso **não** é teste no A34 nem em câmera física.

### Situação: **7F concluída nesta configuração**

As duas suítes passaram na cobertura prevista, sem casos pulados:

- **Duas faces:** Chromium completo e o ramo Firefox existente (medida das 60 cartas e uma revelação).
- **Enquadramento:** somente Chromium.

### Lacunas abertas

- Enquadramento no Firefox e os demais casos de duas faces no Firefox: sem cobertura. As suítes não têm esses
  ramos.
- Causa dos 2 abortos do Pages (7E) em aberto, compatível com desmontagem.
- Outros recortes: experiência móvel sem casa, interface e navegação, e demais regressões.
- Firefox com trace ligado: falha da 7A sem causa comprovada.
- Fechamento: builds dos três modos, vídeo e documentação. A etapa não está pronta para publicar.
- Câmera física e o A34: não validados.

## Tarefa 7F.1 — inicialização da câmera simulada do enquadramento (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto**.
Única alteração: `tests/enquadramento-carta-browser.mjs` (diff em `tarefa7f1/teste.diff`); antes ele não tinha
alteração local, agora aparece como modificado no `git status`. `dist-apresentacao/` foi servido só em leitura:
continua idêntico ao da 7F e à árvore, com a mesma data. `IMPRESSAO/` ficou com os mesmos hashes. A suíte de duas
faces não foi alterada nem repetida, e sua aprovação na 7F continua valendo. Os relatórios brutos da 7F foram
preservados.

### 1. Contexto e impacto

- **Erro confirmado:** `TypeError: Cannot set properties of undefined (setting 'getUserMedia') at cameraSimulada`,
  vindo do `addInitScript(cameraSimulada, QR)` de `abrirCameraEm`.
- **O que deixa de rodar:** a função define `window.__camera` e logo depois faz
  `navigator.mediaDevices.getUserMedia = …`. Quando essa linha lança, nada do mock é instalado **nesse
  documento**.
- **Dados da 7F insuficientes:** os relatórios trazem contexto e etapa, mas não a URL nem o quadro.

Para identificar o documento, fiz **uma reprodução mínima**, sem a suíte, com até 10 s de observação
(`tarefa7f1/reproducao/`: script, comando, log, `reproducao.json` e captura). Ela usa a mesma preparação de
`abrirCameraEm` e o corpo da função do teste, instrumentado por documento.

| Documento | Quadro | `isSecureContext` | `mediaDevices` | Mock | Chamadas ao `getUserMedia` simulado |
| --- | --- | --- | --- | --- | --- |
| `about:blank` (documento **inicial** da página) | principal | **não** | **ausente** | **erro** (o mesmo `TypeError`) | 0 |
| `http://localhost/` (o site) | principal | sim | presente | instalado | 0 |
| `/ra-apresentacao.html` (a câmera) | iframe | sim | presente | instalado | **1** (leitura ativa em 80 ms) |

**Conclusão:** o erro vem do `about:blank` inicial de cada página, um documento auxiliar que não é contexto
seguro. Por isso houve **um erro por contexto (14)**. O **documento-alvo da câmera**, o iframe
`ra-apresentacao.html`, sempre recebeu o mock e o fluxo simulado. A preparação estava íntegra onde é usada; os
erros eram da instalação no documento errado.

### 2. Ajuste mínimo, só na câmera simulada do enquadramento

- **Proteção restrita:** a função sai cedo apenas quando o documento não tem `navigator.mediaDevices`, é
  `about:blank` e não é contexto seguro.
- **Demais documentos:** se faltar a API em qualquer outro documento, a atribuição continua lançando. Preparação
  incompleta não é aceita.
- **Confirmação do mock:** `window.__camera` ganhou `instalado` e `chamadas`. Em `abrirCameraEm`, depois de a
  leitura ficar ativa, o teste confirma no iframe da câmera que o mock foi **instalado e chamado**
  (`chamadas ≥ 1`), ou falha na preparação.
- **Registro:** o estado do mock de cada contexto vai para `camera-simulada.json`, na pasta do diagnóstico.
- **Sem mudança:** PNG, dimensões e posições do QR, critérios, tolerâncias, telas e casos. Nada silencia
  `pageerror` nem filtra erros. A suíte de duas faces e os helpers compartilhados ficaram intocados.

### 3. Revalidação do enquadramento (uma passagem, Chromium)

Comando, log, hashes e diagnóstico em `tarefa7f1/final/`, com `camera-simulada.json`, `BAU_TEST_TRACE=nao`.

| | 7F (antes) | 7F.1 (corrigida) |
| --- | --- | --- |
| verificações | **14/14 aprovadas, com 14 `pageerror`** da instalação do mock no `about:blank` | **14/14 aprovadas** |
| `pageerror` / console / requisições com falha / respostas ≥ 400 | 14 / 0 / 0 / 0 | **0 / 0 / 0 / 0** |
| mock no iframe da câmera | instalado (inferido da reprodução) | **instalado e chamado 1 vez em todos os 14 contextos** (registrado) |

Nenhum erro foi provocado de propósito nesta suíte, e por isso nenhum aparece como esperado. O zero é o
resultado medido, não omissão.

**Limites:** câmera e telas emuladas não validam câmera física nem o A34. Enquadramento continua só no
Chromium.

### Lacunas abertas

- Enquadramento no Firefox e os demais casos de duas faces no Firefox: sem cobertura.
- Causa dos 2 abortos do Pages (7E) em aberto, compatível com desmontagem.
- Outros recortes: experiência móvel sem casa, interface e navegação, e demais regressões.
- Firefox com trace ligado: falha da 7A sem causa comprovada.
- Fechamento: builds dos três modos, vídeo e documentação. A etapa não está pronta para publicar.

## Tarefa 7G — experiência móvel sem casa (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto e
nenhuma no teste**. `git status` e `IMPRESSAO/` ficaram iguais antes e depois (`tarefa7g/git-status-antes.txt`,
`impressao-sha256-antes.txt`). As aprovações da 7A.2 à 7F.1 continuam valendo, com seus limites.

**Configuração real** (`tests/movel-sem-casa-browser.mjs`, sem alteração; hashes em `tarefa7g/teste-sha256.txt`):

- **Build:** do **Pages**, com base `/Bau-das-Lendas/`, escolhido por `BAU_PAGES_SAIDA`. Servido pelo servidor
  estático da suíte, sem fallback e sem API, na porta 5198. Usei `pages-t4`, o Pages da 7B.4, com os arquivos
  da casa iguais aos da árvore (`produto-sha256.txt`).
- **Navegadores:** o **Chromium** (GPU) roda sempre; o **ramo Firefox** existente entra com `BAU_TEST_FIREFOX`.
  Firefox 162.0 snap; Chromium 156.0.8078.4.
  - A suíte não tem seleção: o Chromium fica aberto e ocioso durante o ramo Firefox.
  - O ramo Firefox não usa `diag.contexto`, então não teria captura nem estado de página numa falha. Aqui não
    houve falha.
- **Vídeo e trace:** vídeo não gravado (`BAU_TEST_VIDEO` não usado); `BAU_TEST_TRACE=nao`.

Comando em `tarefa7g/comando.txt`; log em `movel-sem-casa.log`; diagnóstico e capturas em `diagnostico/`.

**Câmera simulada:**

- A suíte instala o mock com `if (!navigator.mediaDevices) return`. Por isso ela **não** tem o defeito da 7F.1:
  não há atribuição que lance erro, e o relatório registra 0 `pageerror`. A preparação ficou intacta.
- Esse retorno também valeria para um documento-alvo sem a API. Isso não foi exercitado: os 3 ciclos de câmera
  passaram, e a câmera real não fica disponível no headless.

**Como toque e ponteiro foram simulados:**

- **Chromium:** contextos Playwright com `isMobile: true` e `hasTouch: true` para o celular, e sem toque para o
  computador com mouse (1366 × 768 e janela estreita de 390 × 844).
- **Firefox:** preferências do navegador. "Ponteiro grosso sem hover" usa `ui.primaryPointerCapabilities` e
  `ui.allPointerCapabilities` = 1; "mouse" usa o padrão.
- Nenhum caso força o modo por largura nem por URL. A experiência é a que o site escolhe.

### Resultado: **6/6 aprovadas** (4 no Chromium, 2 no ramo Firefox), uma passagem

| Caso | Navegador | Resultado |
| --- | --- | --- |
| celular 390 × 844 (toque): entrada direta (Abrir câmera e Ver álbum ≥ 44 px, sem "Entrar na casa"), 30 s em repouso, Álbum, **3 ciclos** Câmera → baú → virar → VER NO ÁLBUM → Início (contador e última carta juntos), câmera fechada sem trilhas vivas, Reiniciar, giro, segundo plano e recarga — 105 pedidos: **0 exclusivos da casa, 0 iframe da casa, 0 à API** | Chromium | aprovado |
| tamanhos 320 × 568, 360 × 640, 390 × 844, 412 × 915, 568 × 320, 844 × 390: sem rolagem lateral, ações ≥ 44 px dentro da tela e sem sobreposição, nada da casa | Chromium | aprovado |
| teclado e diagnóstico: foco inicial, "Versão" com commit, experiência e consultas, Escape; chamas com movimento reduzido | Chromium | aprovado |
| computador 1366 × 768 e janela estreita 390 × 844 **com mouse**: experiência "casa"; nada do cenário antes do pedido; "Entrar na casa" carrega a casa | Chromium | aprovado |
| ponteiro grosso sem hover: experiência direta, sem pedidos nem iframe da casa | **Firefox 162.0** | aprovado |
| mouse: experiência casa | **Firefox 162.0** | aprovado |

**Critério de recurso exclusivo:** tudo em `/Bau-das-Lendas/casa/` **exceto** `casa/img/cartas/` (artes
compartilhadas). O critério não foi ampliado. A API é contada pelos pedidos **feitos**
(`ctx.on('request')`), não pelos abortados: foram 0.

**Observação:** o percurso registrou **0** artes vindas de `casa/img/cartas/`. As artes das cartas reveladas e
do Álbum vieram de outro caminho; não verificado nesta tarefa.

**Erros no relatório:**

- 0 `pageerror`, 0 console de erro ou aviso, 0 respostas ≥ 400.
- **1 requisição abortada:** `modelos/bau.glb` (`ERR_ABORTED`), na etapa `percurso-movel`. Não é recurso da
  casa e não impediu os 3 ciclos.
- **Hipótese, não verificada:** cancelamento do modelo do baú quando a câmera foi fechada ou reaberta durante
  os ciclos. Não é erro de caso negativo provocado.

### Situação: **7G concluída nesta configuração**

As 6 verificações passaram, sem casos pulados: Chromium completo e as duas verificações do ramo Firefox.

**O que fecha:**

- a experiência móvel sem casa no código atual: entrada direta, ausência do iframe e dos recursos exclusivos
  do cenário, fluxo Câmera → baú → Álbum, reinício, giro, segundo plano e recarga;
- a escolha de experiência entre toque e mouse, no Chromium e, por preferência de ponteiro, no Firefox.

**O que não fecha:** emulação de toque e Firefox de computador **não** equivalem a Android, Firefox Android ou o
A34 físico. A câmera simulada não substitui a câmera física.

### Lacunas abertas

- Causa do aborto de `bau.glb` (7G) e dos 2 abortos do Pages (7E) em aberto, compatíveis com
  cancelamento/desmontagem.
- Ramo Firefox dos quadros, da carga progressiva, de Pages/apresentação, do enquadramento e do restante de duas
  faces: sem cobertura onde as suítes não têm esse ramo.
- Interface e navegação, e demais regressões pertinentes.
- Firefox com trace ligado: falha da 7A sem causa comprovada.
- Fechamento: builds dos três modos, vídeo e documentação. A etapa não está pronta para publicar.
- A34 e câmera física: não validados.

## Tarefa 7H — interface e navegação (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto e
nenhuma nos testes**. Ficaram iguais antes e depois (arquivos em `tarefa7h/`): `git status`, `IMPRESSAO/` e os
builds servidos (`dist/`, `dist-apresentacao/`, `dist-pages/`, mesma data). Em `backend/` (inclusive o venv), nenhum
arquivo novo ou alterado. **`backend/.env` não foi lido, aberto nem carregado**; nenhum banco ou conta pessoal foi
usado. As aprovações da 7A.2 à 7G continuam valendo, com seus limites.

### 1. Dependências reais

| Suíte | Arquivo | Site | API | Navegador |
| --- | --- | --- | --- | --- |
| interface | `tests/interface-browser.mjs` | site **normal** em `BAU_TEST_ORIGIN` (padrão `:5175`, build de `npm start`) | **simulada pela própria suíte** (`route('**/api/**')`) | Chromium |
| navegação | `tests/navegacao-browser.mjs` | site normal em `BAU_TEST_ORIGIN` | **real, ligada a banco de TESTES**: cria contas `@example.com`, inscrição, login, sessão, QR e sorteio | Chromium |

As duas suítes não usam o diagnóstico compartilhado (`BAU_TEST_TRACE` não se aplica). Gravam capturas em
`tests/artifacts/interface/` e `tests/artifacts/navegacao/`, **sobrescrevendo** as anteriores, que não tinham sido
copiadas. As novas foram copiadas em `tarefa7h/capturas-*`. O agregado `test:navegador` **não** foi usado.

### 2. Ambiente descartável (procedimento documentado, em pasta temporária)

Usei o procedimento de `docs/CORRECOES-E-VALIDACAO-LOCAL.md`, seção "Como repetir os testes": banco de testes
criado pelos SQL de `database/`, API com `APP_ENV=development` e caixa de saída temporária, e o site com
`BAU_API_PORT`. Duas adaptações, para ficar **descartável e sem o `.env`**:

- **Banco:** um cluster PostgreSQL **novo** (`initdb`, PostgreSQL 18.7 do sistema, sem tocar no serviço do sistema),
  numa pasta temporária, só em `127.0.0.1:55473`.
  - O socket Unix foi desligado, porque o caminho excedia o limite.
  - O `backend/local_postgres.py` **não** foi usado: ele lê e grava `backend/.env` e usa a pasta persistente
    `backend/.pg-local`.
- **API:** `python -m app.servidor`, com o Python de `backend/.venv` (sem alterar), em `env -i` e com diretório
  de trabalho temporário **sem** `.env`.
  - O `Settings` lê `.env` relativo ao diretório de trabalho; o procedimento documentado roda na pasta `backend`,
    o que o leria.
  - Configuração explícita: `APP_ENV=development`, `DATABASE_URL` do cluster temporário, `JWT_SECRET` aleatório (não
    registrado), `COOKIE_SECURE=false`, `ALLOWED_ORIGINS` e `PUBLIC_ORIGIN` iguais a `http://localhost:5275`,
    `EMAIL_BACKEND=local` com `EMAIL_OUTBOX_DIR` temporário. Sem SMTP.
- **Schema e dados:** `01_estrutura` → `02_catalogo` → `04_contas_privacidade` → `03_validacao`, aplicados **só** no
  banco `bau_das_lendas_test` do cluster temporário. A conexão foi conferida antes de escrever (banco, endereço,
  porta e `data_directory` temporário). Resultado: 60 lendas, revisão `0002`. O `00` foi pulado, com o mesmo
  `CREATE DATABASE`, e a role `bau_app` é opcional e não existia.
- **Isolamento conferido:** a API abriu conexão no banco temporário (`pg_stat_activity`, cliente 127.0.0.1), e
  `/api/health` e `/api/legends` responderam pelo proxy do site.
- **Site:** build **normal** (`modo.js` com `APRESENTACAO = false`; `versao.json` em modo `production`), gerado por
  `vite build --outDir <temporário>`, sem `tsc` e sem pré-build; `dist/` não foi tocado. Os arquivos da casa são
  iguais aos da árvore. Servido por `BAU_API_PORT=8073 vite preview --outDir <temporário> --port 5275`, com proxy
  `/api` para `127.0.0.1:8073`.

Detalhes, sem segredos, em `tarefa7h/ambiente/isolamento.txt`; logs da API, do site e do PostgreSQL, logs dos SQL,
hashes dos SQL e da casa também em `ambiente/`.

**Limpeza:** o site, a API e o PostgreSQL abertos por mim foram encerrados, e as portas 5275, 8073 e 55473 ficaram
livres. A pasta temporária (cluster, banco, caixa de saída e site) foi **removida**. O banco tinha **7 contas
`@example.com`** da navegação e nenhuma outra; a caixa de saída ficou vazia.

### 3. Resultados (Chromium 156.0.8078.4, uma passagem cada, em sequência)

**Interface** (`tarefa7h/interface.log`): **aprovada nas 6 telas**, sem casos pulados.

| Tela | Verificado |
| --- | --- |
| 1440 × 900, 1024 × 768, 844 × 390 | casa abaixo do cabeçalho; contador, anterior, próximo e teclado; dois QRs e o livro |
| 390 × 844, 360 × 740, 667 × 375 | entrada direta (sem casa); dois QRs e o livro |

A API é **simulada** pela suíte, que não valida persistência.

**Navegação** (`tarefa7h/navegacao.log`): **16/16 aprovadas**, com a API real no banco descartável.

| Caso | Resultado |
| --- | --- |
| menu Início · Álbum · Câmera em 8 telas, sem sobreposição nem rolagem lateral | aprovado |
| tela inicial leve; no computador "Entrar na casa" abre a casa e Início a descarrega; no celular (toque) entrada direta sem iframe; Álbum sem carregar a casa | aprovado |
| capa do livro sem cortes em 8 telas | aprovado |
| zoom de 125 % em 320 × 568 | aprovado |
| `?album` e `?lendas`; `/casa/index.html` sozinho leva ao site | aprovado |
| VER NO ÁLBUM na casa abre a posição lacrada sem conceder carta | aprovado |
| carta conquistada aberta da casa na leitura do livro | aprovado |
| **inscrição, sessão após recarga, sair e login com retorno** | aprovado |
| teclado: Enter abre o Álbum, Escape fecha e devolve o foco | aprovado |
| **celular com conta**: 0/60 e estado vazio, **sorteio real por QR** → 1/60 e última carta, sem recursos da casa | aprovado |
| nome longo sem sobreposição | aprovado |
| `prefers-reduced-motion` chega à casa | aprovado |
| falha do catálogo → Tentar novamente → casa abre | aprovado |
| trechos limitados (7/27 montados, 4 em cache); Álbum descarrega e Fechar volta à carta 25 | aprovado |
| aba oculta: animações e laços parados; retomam | aprovado |
| recarga e Início voltam à tela inicial; 3 entradas e saídas com listeners estáveis (190, 190, 190) | aprovado |

Autenticação, sessão, QR e sorteio foram exercitados de verdade, contra a API e o banco descartáveis, sem resposta
artificial. A recuperação de senha por e-mail **não** é coberta por estas suítes (é da `contas-browser`).

### 4. Conferências da 7G, sem reexecutar

- **Artes:** no catálogo (`public/legend-images.js`), **só 19 das 60** lendas têm ilustração, todas em
  `/casa/img/cartas/`; as outras 41 têm `src` vazio e usam o marcador genérico, sem pedir imagem.
  - O registro da 7G não guarda os nomes sorteados.
  - A captura `entrada-390x844-com-cartas.png` mostra a última carta, **Almamula** (nº 44), que **não** tem
    ilustração (`src: ""`), com o marcador ✦.
  - Fica comprovado para essa carta que ela usou o marcador. Para as outras duas, a ausência de pedidos a
    `casa/img/cartas/` é **compatível** com cartas sem ilustração, mas os nomes não foram registrados.
- **Aborto de `modelos/bau.glb`:** às 19:06:34.690, cerca de 38 s depois do início da etapa `percurso-movel`
  (início 19:05:56.5; 30 s de repouso antes da câmera), portanto durante os ciclos de câmera.
  - O `execucao.log` não tem linha do tempo por ação.
  - A causa fica **em aberto**. Não é declarada esperada só porque o fluxo passou.

### Regressões pertinentes ainda não executadas no código atual

Mudaram: casa (js/css), artes, catálogo e derivados (`card-art.js`, `legend-images.js`, `lendas-ra.json`,
`src/data/lendas.ts`, `02_catalogo.sql`) e testes. Continuam pendentes, sem execução nesta tarefa:

- `tests/cards-official-browser.mjs`, `assets-browser.mjs`, `visual-browser.mjs` e `integration-browser.mjs`
  (artes, catálogo, visual e integração);
- `inclinacao-browser.mjs`, `escape-paineis-browser.mjs` e `apresentacao-normal-browser.mjs`;
- `world-integration-browser.mjs` e `ra-browser.mjs`;
- `seguranca-browser.mjs` e `contas-browser.mjs` (conta e recuperação de senha);
- `npm test` (Node; o último foi 77/77 depois da troca das artes) e o `pytest` do backend com `TEST_DATABASE_URL`
  descartável.

### Lacunas abertas

- As regressões acima.
- Causas em aberto: abortos de `bau.glb` (7G) e do Pages (7E); falha da 7A com trace ligado.
- Cobertura parcial no Firefox (quadros, progressiva, Pages, apresentação, enquadramento, parte de duas faces,
  interface e navegação: só Chromium).
- Fechamento: builds dos três modos, vídeo e documentação. A etapa **não** está pronta para publicar.
- A34 e câmera física: não validados.

## Tarefa 7I — cartas oficiais e recursos (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, alterações e artes preservadas; **nenhuma mudança no produto e
nenhuma nos testes**. Ficaram iguais antes e depois (arquivos em `tarefa7i/`): `git status`, `IMPRESSAO/` e os
builds servidos (mesma data). Nenhum arquivo novo ou alterado em `backend/`, inclusive o venv. **`backend/.env`
não foi lido, aberto nem carregado**; nenhum banco ou conta pessoal foi usado. As aprovações da 7A.2 à 7H
continuam valendo.

### 1. Dependências e evidências

| Suíte | Exige | Navegador | Grava (sobrescreve) |
| --- | --- | --- | --- |
| `tests/cards-official-browser.mjs` | site **normal** em `BAU_TEST_ORIGIN`; API **real** com banco de testes; `BAU_TEST_DATABASE_URL`; `BAU_PYTHON`. Usa `backend/conta_teste.py` (`cwd backend`) para gravar as 19 cartas ilustradas e remover as contas criadas | Chromium | 6 PNG fixos em `tests/artifacts/cards-official/` |
| `tests/assets-browser.mjs` | o mesmo; 59 cartas pelo helper + 1 sorteio real pela API | Chromium | 4 PNG fixos em `tests/artifacts/integration/` |

Nenhuma das duas usa o diagnóstico compartilhado (`BAU_TEST_TRACE` não se aplica). Antes de executar, copiei
**exatamente** os arquivos que seriam sobrescritos para `tarefa7i/antes/`: 6 de `cards-official/`, de 07 e 08/12, e
3 de `integration/`, de 06/12. O `fallback-error.png` não existia, porque só é gravado quando há erro. As novas
versões estão em `tarefa7i/depois/`.

**Risco encontrado e contornado sem mudar código:** `backend/conta_teste.py` faz
`os.environ.get('DATABASE_URL') or dotenv_values(backend/.env)`, ou seja, **lê `backend/.env` se `DATABASE_URL`
faltar no ambiente**.

- As suítes rodaram com `env -i`, recebendo só `PATH`, `HOME`, `BAU_TEST_ORIGIN`, `BAU_TEST_DATABASE_URL`,
  `BAU_PYTHON`, `PYTHONDONTWRITEBYTECODE=1` e um `DATABASE_URL` **sentinela**: o banco `bau_uso_sentinela`, vazio,
  no mesmo cluster descartável.
- Com a variável presente, o `.env` não é avaliado. A trava do helper (recusar quando o banco de testes for o de
  uso) compara contra a sentinela, um banco diferente, e passa.
- O helper não chama `get_settings`, então nenhum `Settings` lê `.env` pelo `cwd backend`.

### 2. Ambiente descartável (procedimento da 7H, recriado do zero)

O ambiente da 7H tinha sido removido e não foi reaproveitado.

- **Banco:** cluster PostgreSQL 18.7 novo (`initdb`), em pasta temporária, só em `127.0.0.1:55474`, sem socket Unix.
  `bau_das_lendas_test` recebeu os SQL `01` → `02` → `04` → `03` (60 lendas, revisão `0002`); a sentinela ficou
  vazia. O banco, a porta e o `data_directory` foram conferidos antes de escrever.
- **API:** `python -m app.servidor` na porta 8074, com o Python do venv existente, `env -i`, diretório de trabalho
  sem `.env`, `APP_ENV=development`, origem `http://localhost:5276` e caixa de saída temporária, sem SMTP. A
  conexão ao banco temporário foi conferida.
- **Site:** build **normal** temporário (`APRESENTACAO = false`, modo `production`), com casa, artes de
  `casa/img/cartas/` e `card-art.js` iguais aos da árvore. Servido por `BAU_API_PORT=8074 vite preview --port
  5276`; `dist/` não foi tocado.

Detalhes, sem segredos, em `tarefa7i/ambiente/isolamento.txt`, com os logs da API, do site, do PostgreSQL e dos SQL.
`backend/local_postgres.py` não foi usado.

**Limpeza:** site, API e PostgreSQL abertos por mim foram encerrados, e as portas ficaram livres. A pasta
temporária foi removida, com o cluster, as 2 contas restantes da suíte de recursos (que não remove as suas) e a
caixa de saída, que ficou vazia.

### 3. Resultados (Chromium 156.0.8078.4)

**Cartas oficiais:**

- **Execução 1 — falha de invocação minha, não da suíte nem do produto:**
  - a primeira chamada ao helper (`conceder`, linha 59, logo depois de a conta ser criada pela API) falhou com
    `spawnSync backend/.venv/bin/python ENOENT`;
  - o `remover` do `finally` repetiu o erro e o mascarou;
  - causa: eu passei `BAU_PYTHON` **relativo**, e o helper roda com `cwd: 'backend'`, onde esse caminho não
    existe;
  - nenhuma asserção de navegador chegou a rodar; o log está em `cards-official-1-falha-BAU_PYTHON-relativo.log`.
- **Execução 2 — única repetição direcionada:** mesma suíte, só com `BAU_PYTHON` **absoluto** (opção existente),
  sem mudança de código. **Aprovada** (`cards-official-2.log`):
  - **Desktop:** 20 imagens, 19 cartas oficiais, Saci em exposição, virar por clique, toque e teclado,
    persistência, livro e casa (jardim ↔ corredor, leitura no livro);
  - **Celular emulado** com movimento reduzido: o mesmo, com entrada direta, contador e última carta, **sem casa**;
  - isolamento entre contas, troca de conta, logout e rejeição de coleção forjada no `localStorage`;
  - 4 contas de teste removidas pela própria suíte (inclusive a da execução 1).
- **Observação:** o padrão da própria suíte (`find(existsSync)`) também produziria esse caminho relativo, assim
  como o exemplo `export BAU_PYTHON=backend/.venv/bin/python` de `docs/CORRECOES-E-VALIDACAO-LOCAL.md`. Não
  verifiquei como rodava antes; sugiro documentar o caminho absoluto.

**Recursos** (`assets.log`): **aprovada** numa passagem. Verifica:

- 60 cartas únicas persistidas (59 pelo helper e 1 sorteio real);
- artes responsivas no catálogo, no Grimório e na RA;
- recuperação idempotente da Loira;
- frente e verso;
- fallback quando a imagem falha;
- link "Entrar para ler o QR" na câmera.

A câmera é **sintética** (declarada pela suíte).

**Ilustrações exercitadas:** as **19** de `officialArtFiles` (`public/card-art.js`): Kayako, Kisaragi, Meng Jiangnu,
Kuldhara, Tamamo, Loira, Kiyohime, Hachishakusama, Bakunawa, Boitatá, Dama Pé-de-Cabra, Flautista de Hamelin,
Licaão, Holandês Voador, Ana Jansen, Negrinho do Pastoreio, Barba Azul, **El Hombre Caimán** e **A Ilha das
Bonecas** (as duas novas de 10/12). Também o Saci em exposição, totalizando 20 imagens. As cartas sem arte
seguiram o comportamento previsto (marcador). Nada foi gerado nem trocado no catálogo.

### Lacunas abertas

- **Regressões pertinentes não executadas:** `visual-browser.mjs`, `integration-browser.mjs`,
  `inclinacao-browser.mjs`, `escape-paineis-browser.mjs`, `apresentacao-normal-browser.mjs`,
  `world-integration-browser.mjs`, `ra-browser.mjs`, `seguranca-browser.mjs` e `contas-browser.mjs`; também
  `npm test` e o `pytest` do backend.
- **Causas em aberto:** abortos de `bau.glb` (7G) e do Pages (7E); falha da 7A com trace ligado.
- **Firefox:** cobertura parcial.
- **Fechamento:** builds dos três modos, vídeo e documentação. A etapa não está pronta para publicar.
- **Aparelho:** A34 e câmera física não validados.

## Tarefa 7J — escopo final e visual/integração (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, 44 entradas no `git status` (36 modificadas, 8 novas), iguais às
da 7I. `backend/.env` não foi lido nem carregado. Nenhum banco ou conta pessoal foi usado. Evidências em
`tests/artifacts/cpu-casa/tarefa7j/`.

### 1. Mudanças desde HEAD e lista fechada

Mudanças conferidas por `git status`/`git diff --stat`, sem abrir configurações privadas:

- **Código da casa:** `public/casa/js/{corredor,config,jardim,planta,main}.js` e `public/casa/css/estilo.css`. O agendador
  único, as animações por necessidade, o jardim/planta sem laço próprio, `suspenderCasa` na pausa e o `scanner` por
  `transform` (etapa 17). **Não há** `innerHTML`, `eval`, rede, origem nova ou mudança de `postMessage` nas linhas
  novas.
- **Artes, catálogo e SQL:**
  - 11 artes trocadas e 2 novas, El Hombre Caimán e A Ilha das Bonecas, em `public/casa/img/cartas/`;
  - `public/card-art.js` (+2);
  - `public/legend-images.js` e `public/lendas/manifest.json`, com novos hashes e srcs;
  - `public/lendas-ra.json` e `src/data/lendas.ts`, com a `imagem` das 2 cartas novas;
  - **`database/02_catalogo.sql`**, com o hash do catálogo e a `imagem` das 2 cartas. É uma mudança de dados, sem
    código backend alterado.
- **Fora disso, nada mudou:** `src/` (exceto `lendas.ts`), `vite.config.ts`, `backend/`, `scripts/`, `public/ra.js`,
  `public/card-tilt.js`, os HTML e `.github/`.
- **Testes:** `tests/{casa-medida,casa-quadros-browser,diagnostico,enquadramento-carta-browser}.mjs` modificados;
  `tests/{casa-agenda-browser,casa-ciclos-pausa-browser}.mjs` novos.
- **Documentação:** `docs/IMAGENS.md`; `docs/CPU-CASA-TAREFAS.md` (novo).

**Regras do repositório lidas:**

- **README, "Testes":** `npm test`, `npm run build`, `pytest`, e as suítes de navegador contra o build servido com
  API e banco de testes.
- **`docs/CORRECOES-E-VALIDACAO-LOCAL.md`, "Como repetir os testes".**
- **Exigência formal:** o workflow `pages-apresentacao.yml` exige os builds normal, da apresentação e do Pages, e
  `npm test` com `BAU_EXIGIR_PAGES=1`, antes de qualquer publicação.
- **Comandos do `package.json`:** `test:navegador` encadeia navegação, inclinação, RA, interface,
  world-integration, cards-official, assets, integration, visual e segurança. Os demais `test:*` são avulsos.

| Suíte | Arquivo/contrato afetado | Evidência atual que já cobre parte do risco | Decisão e motivo |
| --- | --- | --- | --- |
| `visual-browser.mjs` | Álbum/livro (60 posições, capa, dobra), QR da conta, câmera, sorteio **real** com retry e cota, carta frente/verso e Grimório. A carta sorteada vem do catálogo do banco (`02_catalogo.sql`) e das artes alteradas | 7I: artes no catálogo, Grimório e RA, frente/verso (assets); livro e casa (cards-official). Não cobre dobra, QR decodificado, retry/idempotência nem cota | **Necessária neste fechamento**, executada nesta tarefa (passo 1) |
| `integration-browser.mjs` | Fluxo real PostgreSQL → QR de teste/da conta → sorteio → carta → Grimório → reload → logout → isolamento, sobre o catálogo do `02_catalogo.sql` alterado | 7I: persistência e isolamento pelo helper; 1 sorteio real (assets). Não cobre o QR de teste nem a perda e retorno do QR | **Necessária neste fechamento**, executada nesta tarefa (passo 2) |
| `world-integration-browser.mjs` | **Casa no build normal**: aparições, rolagem para frente e para trás, olhar, quadro → registro no livro, Álbum e marcadores. É o código mais alterado da rodada | 7A.2 (agenda), 7B.6 (ciclos/pausa), 7C/7C.1 (quadros e cliques, **build da apresentação**), 7I (casa ↔ livro no build normal, cards-official) | **Necessária neste fechamento** (ordem 1 abaixo): única integração casa + site normal por inteiro; impacto direto |
| `test:diagnostico` (`diagnostico-falha-controlada.mjs`) | `tests/diagnostico.mjs` alterado: opção `BAU_TEST_TRACE=nao`; o padrão é o mesmo | O padrão foi usado implicitamente nas suítes com diagnóstico (7A–7H), mas nunca a falha controlada | **Necessária** (ordem 2): helper compartilhado mudou e tem teste próprio. Leve, sem API |
| `npm test` (`BAU_EXIGIR_PAGES=1`) | `images.test.mjs` (manifest × `card-art` × catálogo), `database-sql.test.mjs` (`02_catalogo.sql` = gerador do JSON), `casa-*`, `apresentacao`, `pages` | Nenhuma execução nesta rodada | **Necessária** (ordem 3): exigência formal do workflow e cobertura direta dos dados alterados. Precisa de build do Pages em saída temporária (`BAU_DIST_*`), sem tocar nos servidos |
| `pytest` do backend (PostgreSQL descartável com `TEST_DATABASE_URL`, e SQLite) | `test_database_sql.py` aplica `02_catalogo.sql` e confere `legends.imagem`. O código backend não mudou, mas os **dados SQL** mudaram | 7H/7I aplicaram os 4 SQL sem erro (`03_validacao` OK, 60 lendas) | **Necessária** (ordem 4): a mudança de dados atinge um teste backend específico |
| Builds normal, apresentação e Pages | Exigência do workflow; os pré-builds regeneram catálogo e imagens | 7E (Pages e apresentação, com casa atual), 7H/7I (normal temporário, `vite build` sem `tsc`/pré-build) | **Necessária** (ordem 5, fechamento): com `tsc` e pré-builds, em saída temporária. **Substituir `dist*/` servidos é decisão sua**, fora desta lista |
| `inclinacao-browser.mjs` | `public/card-tilt.js` e carta em foco no celular | `card-tilt.js` e `casa/cartas.html` sem mudança (a página não usa `estilo.css`) | **Fora do impacto desta rodada**, sem nova execução (não é aprovação) |
| `escape-paineis-browser.mjs` | Painéis do `App` (Álbum, conta, QR) e Escape | `src/` sem mudança de comportamento (só dados em `lendas.ts`); 7H navegação 16/16 | **Fora do impacto**, sem nova execução |
| `apresentacao-normal-browser.mjs` | Separação normal × apresentação, QR da apresentação, cota | `modo.js`, `App` e `ra.js` sem mudança; 7E (apresentação 22/22); `npm test` (`apresentacao.test.mjs`) entra na ordem 3 | **Fora do impacto**, sem nova execução |
| `ra-browser.mjs` | Câmera `/ra.html`: permissões, sessão, leitor, sorteio | `ra.js` sem mudança; arte na RA coberta pela 7I (assets); câmera/sorteio exercitados por visual/integração (esta tarefa); 7F (enquadramento, duas faces) | **Fora do impacto**, sem nova execução |
| `seguranca-browser.mjs` | Cabeçalhos/CSP, embutir, 429, catálogo malicioso nos quadros | Sem mudança em `vite.config.ts`, cabeçalhos, API ou na montagem do texto dos quadros. As linhas novas da casa não criam HTML, origem, `eval` ou script | **Fora do impacto**, sem nova execução. Reavaliar se a montagem dos quadros mudar |
| `contas-browser.mjs` | Senha, recuperação, caixa local, exportação/exclusão, fontes locais | `backend/`, `src/Conta*` e fontes sem mudança | **Fora do impacto**, sem nova execução |
| `test:proxy`, `test:qr-apresentacao` | Proxy/IP da API; arquivos de `IMPRESSAO/` | Ambos sem mudança (`IMPRESSAO/` conferida por hash em todas as tarefas) | **Fora do impacto**, sem nova execução |
| `hauntings*`, `creatures*`, `atmosphere-browser.mjs` | Cena React antiga (`?assombracao=`), fora do `test:navegador` | Cena sem mudança | **Fora do impacto**, sem nova execução |
| Já executadas nesta rodada | agenda (7A.2), ciclos/pausa (7B.6), quadros (7C/7C.1), progressiva (7D), Pages/apresentação (7E), duas faces/enquadramento (7F/7F.1), móvel (7G), interface/navegação (7H), cards-official/assets (7I) | — | Aprovações mantidas; nada a repetir sem mudança nova |

**Lista fechada dos recortes restantes, em ordem**, depois desta tarefa:

1. `world-integration-browser.mjs`;
2. `npm run test:diagnostico`;
3. `npm test` com `BAU_EXIGIR_PAGES=1` e builds temporários;
4. `pytest` (PostgreSQL descartável e SQLite);
5. os três builds com `tsc` e pré-build em saída temporária, mais a documentação: o guia com `BAU_PYTHON` absoluto
   e `docs/DESEMPENHO.md`.

Fora dela, nada entra sem mudança nova, falha concreta ou exigência do repositório. Os abortos de `bau.glb`/Pages e o
trace da 7A continuam como ressalvas documentadas, sem nova investigação.

### 2. Preparação

As duas suítes foram lidas. Visual e integração rodam só no **Chromium**, contra o **site normal** em `BAU_TEST_ORIGIN`,
com API **real** e PostgreSQL de testes. Elas criam contas `@example.com` e sorteiam pela API.

- **Helper e diagnóstico:** **não** usam `backend/conta_teste.py`, `BAU_PYTHON`, `BAU_TEST_DATABASE_URL` nem o
  diagnóstico compartilhado. Por isso não houve sentinela nem `BAU_TEST_TRACE`. O contrato seguro da 7I fica
  documentado abaixo para as suítes que usam o helper.
- **Arquivos sobrescritos:** só capturas, 12 PNG em `tests/artifacts/visual/` e 6 em `tests/artifacts/integration/`.
  Foram copiados antes para `tarefa7j/antes/`. Os PNG `loira-*` da 7I não são gravados por essas suítes.
- **Comparação:** não há referência visual a atualizar; as suítes só gravam capturas.

**Ambiente descartável,** procedimento da 7H/7I recriado do zero; detalhes sem segredos em
`tarefa7j/ambiente/isolamento.txt`:

- **Banco:** cluster novo em `127.0.0.1:55475`, sem socket Unix. Recebeu os SQL `01 → 02 → 04 → 03`: 60 lendas, 19 com
  `imagem`, `03` sem falhas.
- **API:** `python -m app.servidor` na 8075, com `env -i`, diretório de trabalho sem `.env`, `APP_ENV=development`,
  `DATABASE_URL` = banco de teste temporário, origens `http://localhost:5277` e caixa temporária, sem SMTP.
- **Site:** build normal temporário (`APRESENTACAO = false`). A casa, as artes, `card-art.js`, `lendas-ra.json` e
  `legend-images.js` são idênticos à árvore. Servido com `BAU_API_PORT=8075` na 5277.
- **Execução das suítes:** com `env -i`, recebendo só `PATH`, `HOME` e `BAU_TEST_ORIGIN`.

### 3. Resultados (Chromium 156.0.8078.4, Node 24.18.0)

**Visual (`visual-browser.mjs`):**

- **Execução 1** (`visual.log`, capturas em `depois/visual-execucao-1/`):
  - **desktop aprovado**;
  - **celular emulado falhou** na primeira espera: `.limiar .botao-entrar` não apareceu depois de "Início" (20 s).
- **Causa (instrumentação desatualizada, demonstrada):**
  - a etapa 16 (`src/experiencia.ts` e `src/App.tsx`, **já no HEAD `a586863`**, commit de 09/12) tirou a casa do
    celular de toque;
  - na experiência `direta`, a tela inicial mostra "Abrir câmera"/"Ver álbum" (`.botao-principal`) e não tem
    `.botao-entrar`;
  - o contexto emulado (`isMobile`, `hasTouch`) cai em `direta`;
  - a última mudança em `visual-browser.mjs` é de `d71e83e` (07/12), anterior à etapa 16, e a validação registrada
    da etapa 16 não incluiu essa suíte;
  - `src/` não mudou nesta rodada (só os dados de `lendas.ts`). Não é falha de produto.
- **Ajuste no teste** (`tarefa7j/visual-browser.diff`; original em `visual-browser.antes.mjs`; sha256
  `e7fe9fe4…` → `c263af74…`):
  - a espera usa `.botao-principal` no celular e `.botao-entrar` no desktop;
  - **acrescenta** duas asserções: `data-experiencia` igual a `direta`/`casa` e nenhum `.botao-entrar` no celular;
  - opção `BAU_TEST_VISUAL_CASOS`, cujo padrão roda os dois casos;
  - nenhuma asserção removida, nenhum prazo alterado.
- **Execução 2 — única repetição direcionada, só o caso móvel** (`visual-2-mobile.log`): **aprovada**. Cobre
  cadastro/login, capa/dobra, 60 posições, os dois QR decodificados, câmera sintética, sorteio real com retry e
  mesma chave, cota diária, frente/verso e álbum individual.
- **Conclusão: visual aprovada nos dois casos.** O desktop ficou aprovado na execução 1, com o teste original; o
  celular, na execução 2, com o teste ajustado. Capturas finais em `depois/visual/`.

**Integração (`integration-browser.mjs`)** (`integration.log`, capturas em `depois/integration/`): **aprovada** numa
passagem, no desktop e no celular emulado. Cobre:

- cadastro e login;
- QR de teste que não abre o baú, QR da conta;
- perda e retorno do QR;
- baú, carta e frente/verso;
- PostgreSQL e reload;
- Grimório;
- logout, novo login e isolamento.

A câmera é sintética.

**Cartas sorteadas no banco temporário:** 4, aleatórias. Visual: Romãozinho e María de Ávila; integração: **Boitatá
(com arte oficial)** e Bárbara dos Prazeres. As duas artes novas não saíram no sorteio; continuam cobertas pela 7I.

**Preservação:**

- **`git status`:** igual ao inicial, mais `M tests/visual-browser.mjs` (o ajuste) e
  `M docs/CORRECOES-E-VALIDACAO-LOCAL.md`, com a correção textual descrita abaixo;
- **builds servidos:** `dist*/` com as mesmas datas;
- **`IMPRESSAO/`:** mesmo sha256;
- **`backend/`:** nada novo;
- **`cards-official`, `assets` e `conta_teste.py`:** o sha256 é igual ao de `tarefa7i/teste-sha256.txt`. A aprovação
  da 7I fica preservada sem reexecução.

**Limpeza:** o site e a API que abri foram encerrados, e o PostgreSQL parado com `pg_ctl`. As portas
5277/8075/55475 ficaram livres e a pasta temporária foi removida, junto com as 6 contas de teste. A caixa de saída
ficou vazia.

### 4. Guia de repetição: `BAU_PYTHON` e helper

**Mudança só de texto**, em `docs/CORRECOES-E-VALIDACAO-LOCAL.md`, "Como repetir os testes" (diff em
`tarefa7j/guia-repeticao.diff`, sha256 antes e depois em `guia-sha256-*.txt`): `export BAU_PYTHON=backend/.venv/bin/python`
passou a `export BAU_PYTHON="$PWD/backend/.venv/bin/python"`, mais uma linha com o `DATABASE_URL` sentinela.

**Cuidados para as suítes que usam `backend/conta_teste.py`** (cards-official, assets, segurança, contas):

1. **`BAU_PYTHON` absoluto.** O helper roda com `cwd backend`, e um caminho relativo dá `ENOENT`. Foi a execução 1
   da 7I.
2. **O processo de teste recebe dois bancos diferentes:**
   - `BAU_TEST_DATABASE_URL`, o banco de teste;
   - `DATABASE_URL`, uma sentinela vazia e distinta, no mesmo cluster descartável.

   Sem o `DATABASE_URL`, o helper lê `backend/.env`. A trava (recusar quando o banco de teste é o de uso) continua
   ativa.
3. **A API recebe o seu próprio `DATABASE_URL`, o banco real de teste,** nunca a sentinela.
4. **Ambiente limpo:** `env -i`, diretório da API sem `.env`, conferência de banco, porta e `data_directory` antes
   de escrever, e nenhum uso de `backend/local_postgres.py`.

A 7I **não** foi reexecutada: o hash e os logs da execução original continuam em `tarefa7i/`.

### Pendências (lista fechada, em ordem)

1. `world-integration-browser.mjs`;
2. `npm run test:diagnostico`;
3. `npm test` com `BAU_EXIGIR_PAGES=1`, com builds temporários;
4. `pytest` do backend (PostgreSQL descartável e SQLite);
5. os três builds com `tsc` e pré-build em saída temporária. A substituição dos `dist*/` servidos é decisão sua.
6. Documentação de fechamento (`docs/DESEMPENHO.md` e o vídeo).

**Fora do impacto, sem nova execução (não equivale a aprovação):** inclinação, Escape, apresentação-normal, RA,
segurança, contas, proxy, QR da apresentação e as suítes da cena antiga.

**Ressalvas mantidas, sem reabrir:** abortos de `bau.glb`/Pages, trace da 7A, Firefox parcial, A34 e câmera física
não validados.

## Tarefa 7K — integração da casa no site normal e falha controlada (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`. O `git status` é o mesmo do fim da 7J: 46 entradas, inclusive o ajuste
de `tests/visual-browser.mjs` e o texto do guia. **Nenhuma mudança no produto nem nos testes nesta tarefa:** os
sha256 de `world-integration-browser.mjs`, `diagnostico-falha-controlada.mjs`, `diagnostico.mjs` e
`apresentacao-browser.mjs` são iguais antes e depois.

- `backend/.env` não foi lido.
- Nenhum banco ou conta pessoal foi usado.
- Não houve `npm start`.
- Evidências em `tests/artifacts/cpu-casa/tarefa7k/`.

### 1. `world-integration-browser.mjs`

**O que a leitura mostrou:**

- **Navegador e diagnóstico:** só **Chromium**. A suíte não usa o diagnóstico compartilhado (`BAU_TEST_TRACE` não se
  aplica) nem `backend/conta_teste.py`; por isso não houve sentinela nem `BAU_PYTHON`.
- **Gravação:** a suíte não grava capturas nem arquivos, então não havia evidência a preservar.
- **Execução:** roda como visitante no **site normal** em `BAU_TEST_ORIGIN`. Entra na casa pelo botão do computador
  (viewport 1100 × 750, sem toque).

**Ambiente descartável**, procedimento da 7H–7J recriado do zero:

- **Banco:** PostgreSQL novo em `127.0.0.1:55476`, sem socket Unix. Banco, porta e `data_directory` temporário foram
  conferidos antes de escrever. Os SQL `01 → 02 → 04 → 03` deram 60 lendas, 19 com imagem, revisão `0002`.
- **API:** `python -m app.servidor` na 8076, com:
  - `env -i` e diretório de trabalho temporário sem `.env`;
  - `APP_ENV=development` e `DATABASE_URL` do banco de teste temporário;
  - origens `http://localhost:5278` e caixa temporária, sem SMTP.

  `/api/health` respondeu ok, direto e pelo site, e havia uma conexão no banco temporário.
- **Site:** build **normal** temporário (`APRESENTACAO = false`, `production`). A pasta `casa/` inteira e `card-art.js`,
  `lendas-ra.json`, `legend-images.js` e `lendas/manifest.json` são idênticos à árvore (hashes em
  `ambiente/produto-casa-sha256.txt`). Foi servido com `BAU_API_PORT=8076` na 5278.

**Execução única** (`world-integration.log`, saída 0), comando
`env -i PATH HOME BAU_TEST_ORIGIN=http://localhost:5278 node tests/world-integration-browser.mjs`:
**aprovada, 3/3 no Chromium 156.0.8078.4.**

1. As aparições 1–9 forçadas não geraram erro JavaScript, e a casa continuou dentro.
2. Rolagem para frente e para trás e olhar para os dois lados aprovados. O Álbum descarrega a casa, e Fechar a recria no
   mesmo ponto.
3. O quadro "Loira do Banheiro", clicado por hit-test real, abre o mesmo registro no livro sem conceder carta. As portas
   aparecem na planta, e o QR de teste fica acessível sem conta.

O Firefox não roda nesta suíte, e não há cobertura atribuída a ele.

**Limpeza, antes do passo seguinte:**

- site (pid 233680) e API (pid 233506), abertos por mim, encerrados;
- PostgreSQL parado com `pg_ctl`;
- portas livres e pasta temporária removida;
- a suíte não criou contas, e a caixa de saída ficou vazia.

### 2. `npm run test:diagnostico` — falha controlada (esperada)

**Contrato lido:** `diagnostico-falha-controlada.mjs` roda `tests/apresentacao-browser.mjs` com
`BAU_TEST_FALHA_CONTROLADA=abertura` e exige:

- código de saída ≠ 0;
- mensagem "Falha controlada" no stderr;
- **uma pasta nova** nesta rodada;
- `relatorio.json` com resultado "falha controlada" na etapa `abertura` e as 4 etapas anteriores "ok", com tempos;
- última ação e verificação;
- `trace-principal.zip`, captura, estado e `execucao.log` não vazios;
- carga do sistema.

A suíte da apresentação **só lê** o `dist-apresentacao/` servido (sobe o próprio `vite preview` na 5186) e grava numa
pasta nova em `tests/artifacts/diagnostico/apresentacao/`. Nada é sobrescrito.

**Execução única** com `env -i PATH HOME npm run test:diagnostico`. `BAU_TEST_TRACE` estava **ausente**, ou seja,
trace padrão ligado, sem herdar o `nao` de execuções anteriores. Log em `diagnostico.log`.

- **Suíte da apresentação: saída 1, a esperada.** A falha ocorreu na etapa planejada, `abertura`, com a mensagem
  "Falha controlada (BAU_TEST_FALHA_CONTROLADA=abertura): conferência do diagnóstico, não é falha do site". As etapas
  `aviso-inicial`, `aviso-telas-pequenas`, `entrada-visual` e `toque-carta-componente` ficaram "ok", e o relatório
  registra `trace: "ligado"`.
- **Verificador: saída 0** (código real, sem `|| true`). Todas as suas asserções passaram.
- **Pasta nova:** `tests/artifacts/diagnostico/apresentacao/2026-12-12T01-05-01-996Z-rfalha-controlada-1797037501670-p234303/`.
  Era a 54ª; as 53 anteriores foram mantidas.
- **Arquivos gerados:** `relatorio.json` (3,4 kB), `trace-principal.zip` (386 kB), `principal-pagina1.png` (310 kB),
  `principal-pagina1-estado.json`, `execucao.log` e `capturas/`. Hashes em `diagnostico-evidencias-sha256.txt`, resumo
  em `diagnostico-resumo.json`.
- **Ao final:** a fila `.fila-navegador.lock` foi liberada e a porta 5186 ficou livre.

**Leitura do resultado:** o diagnóstico **funciona** com o trace padrão, inclusive o helper alterado (a opção
`BAU_TEST_TRACE=nao` não mudou o padrão). Isso **não** é aprovação da suíte da apresentação, que já está na 7E, e o
teste é só no Chromium. A investigação antiga do Firefox com trace não foi reaberta.

### Preservação

- `git status`, `dist*/` (mesmas datas), `IMPRESSAO/` (sha256) e a base imutável `build-base/` (181 arquivos, sha256)
  estão iguais antes e depois.
- Nada é novo em `backend/`.

### Próximos itens (lista fechada da 7J, não iniciados)

1. `npm test` com `BAU_EXIGIR_PAGES=1` e builds temporários;
2. `pytest` (PostgreSQL descartável e SQLite);
3. os três builds com `tsc` e pré-build em saída temporária (substituir os servidos é decisão sua);
4. documentação e vídeo de fechamento.

**Sem nova execução, o que não equivale a aprovação:** inclinação, Escape, apresentação-normal, RA, segurança, contas,
proxy, QR da apresentação e as suítes da cena antiga. **Ressalvas mantidas:** abortos de `bau.glb`/Pages, trace da 7A,
Firefox parcial, A34 e câmera física.

## Tarefa 7L — testes Node com o Pages obrigatório (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, `git status` igual ao do fim da 7K. Nenhuma mudança no produto nem nos
testes. `backend/.env` não foi lido, nenhum banco ou conta pessoal foi usado, não houve API/PostgreSQL nem
`npm start`. Evidências em `tests/artifacts/cpu-casa/tarefa7l/`.

### 1. O que `npm test` exige (lido no código)

- **Comando:** `npm test` = `node --test tests/*.test.mjs`, com 15 arquivos e sem `pretest`.
- **Pastas e variáveis, conferidas pelo uso no código:**
  - **build normal:** `BAU_DIST_NORMAL` (`apresentacao.test.mjs:164`, padrão `dist`). Sem a pasta, o teste é *pulado*.
  - **build da apresentação:** **caminho fixo `dist-apresentacao/`**, sem variável (`apresentacao.test.mjs:165-180`).
    Sem a pasta, também é pulado.
  - **Pages:** `BAU_PAGES_SAIDA` (padrão `dist-pages`) e `BAU_PAGES_BASE` (padrão `/Bau-das-Lendas/`) em
    `pages.test.mjs:41`. Com **`BAU_EXIGIR_PAGES=1`** o teste não é pulado e `assert.ok(temPages)` falha se faltar
    `index.html` (linhas 43 e 46). São 2 testes: artefato (`verificarArtefato`, mais de 100 referências) e servidor
    estático na porta 5199.
- **Gravações:** os testes só leem. As exceções são a rasterização do PDF de `IMPRESSAO/` (temporário do sistema
  via `mkdtemp`, removido) e o servidor local na 5199. Não há rede externa (só strings `example`), nem `.env`,
  nem banco.
- **Pré-builds:** `sincronizar-imagens`, `sincronizar-catalogo` e `preparar-leitor-qr` **regravam arquivos da
  árvore**: `public/lendas-ra.json`, `public/lendas/manifest.json`, `public/legend-images.js`, `docs/IMAGENS.md`,
  `src/data/lendas.ts`, `database/02_catalogo.sql` e `public/vendor/*`.

### 2. Preparação dos artefatos (cópia isolada)

Não havia builds temporários atuais: os das 7H–7K foram removidos. Os builds servidos `dist/` e `dist-pages/`
**divergem** do estado atual, com hashes de pacotes diferentes, e não foram tocados.

Gerei os **três builds completos, com `tsc` e pré-builds,** numa **cópia isolada** em `<scratchpad>/t7l/copia`:

- **Conteúdo da cópia:** os 320 arquivos rastreados e não ignorados do estado atual, **incluindo as alterações e as
  artes não commitadas**. Ficaram de fora `backend/`, `dist*`, `IMPRESSAO/` e `tests/artifacts/`. Nenhum `.env`
  (só `.env.example`), e `node_modules` entrou por link simbólico, sem instalação.
- **Conferência:** antes dos builds, a cópia era idêntica à árvore (sha256 de todos os arquivos).
- **Builds:** `env -i PATH HOME npm run build`, depois `build:apresentacao`, depois `build:pages`. Os três deram saída 0,
  de 2 a 3 s cada (`build.log`, `build-apresentacao.log`, `build-pages.log`):
  - `tsc` sem erros;
  - pré-builds com 19 artes oficiais + Saci e 60 lendas;
  - Pages com 181 arquivos e 184 referências dentro da base.
- **Pré-builds determinísticos:** depois dos builds, **nenhum** arquivo da cópia mudou de conteúdo. Os 320 hashes são
  iguais aos da árvore (`pre-build-diferencas.txt` vazio); os geradores apenas regravaram o mesmo conteúdo. A árvore
  real não foi tocada.
- **Apresentação:** o build novo é **idêntico ao `dist-apresentacao/` servido**, exceto `versao.json` (commit e data).
  Por isso a leitura fixa de `dist-apresentacao/` pelo teste é compatível com o estado atual, e o servido foi só lido.
- **Normal e Pages:** a pasta `casa/` inteira (100 arquivos) e `card-art.js`, `lendas-ra.json`, `legend-images.js` e
  `lendas/manifest.json` são iguais à árvore. `modo.js` tem `false` no normal e `true` no Pages.
- **Ressalva para o fechamento:** o `versao.json` desses builds traz `commit: "desconhecido"` e
  `alteracoesLocais: false`, porque a cópia não tem `.git`. O conteúdo é o mesmo; só esse metadado difere de um build
  feito na árvore.

**Builds conservados** para o fechamento, em pasta ignorada estável: `tests/artifacts/cpu-casa/tarefa7l/builds/`,
com `dist/` (176 arquivos), `dist-apresentacao/` (181) e `dist-pages/` (181), e os hashes por arquivo em
`builds/*.sha256`. Os hashes do catálogo e da casa da árvore estão em `catalogo-sha256.txt` e
`casa-arvore-sha256.txt`. A cópia isolada foi removida.

### 3. Uma passagem de `npm test`

Comando, em `comando-npm-test.txt`:

```
env -i PATH HOME BAU_EXIGIR_PAGES=1 BAU_DIST_NORMAL=tests/artifacts/cpu-casa/tarefa7l/builds/dist BAU_PAGES_SAIDA=tests/artifacts/cpu-casa/tarefa7l/builds/dist-pages npm test
```

Ambiente: Node 24.18.0, npm 11.16.0, `BAU_PAGES_BASE` no padrão. Saída integral em `npm-test.log`.

**Resultado: saída 0, aprovado, ≈ 0,7 s.** Foram **77 testes**: 77 aprovados, 0 falhas, 0 ignorados, 0 cancelados,
0 todo. Os quatro testes dependentes de build **rodaram** de fato, sem serem pulados:

- build normal (`…/builds/dist`);
- build da apresentação;
- artefato do Pages (`…/builds/dist-pages`, base `/Bau-das-Lendas/`);
- servidor estático como o Pages.

A contagem coincide com a histórica de 77 da etapa 16, sem diferença a explicar.

**Preservação:**

- `git status`, `dist*/` servidos (mesmas datas), `IMPRESSAO/`, a base imutável (181 arquivos) e o catálogo
  (`catalogo-sha256.txt`) estão iguais.
- Nada é novo em `backend/`, `public/`, `src/` ou `database/`.
- A porta 5199 ficou livre.

### Lista restante (fechada, não iniciada)

1. **`pytest`** (PostgreSQL descartável e SQLite).
2. **Builds:** os três completos (`tsc` e pré-build) **já têm evidência válida desta tarefa** (logs e hashes acima).
   Falta só decidir se os `dist*/` servidos serão substituídos, o que é decisão sua. Se o `versao.json` com o commit
   for exigido, refazer na árvore.
3. **Documentação e vídeo de fechamento.**

As suítes dispensadas e as ressalvas antigas (abortos, trace) seguem sem reabrir.

## Tarefa 7M — pytest com PostgreSQL descartável e SQLite (11/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, `git status` igual ao do fim da 7L. Nenhuma mudança no produto, nos
testes ou no SQL: os sha256 de `backend/tests/*.py`, `pytest.ini`, migrations e `database/0*.sql` estão em
`testes-sql-sha256.txt`, iguais antes e depois.

- `backend/.env` não foi lido, copiado nem carregado. Nenhum banco ou conta pessoal foi usado.
- O venv não foi alterado. Não houve API nem servidor.
- Evidências em `tests/artifacts/cpu-casa/tarefa7m/`.

### 1. Isolamento conferido antes de executar

- **`.env`:**
  - **`backend/run_tests.py` NÃO foi usado:** ele faz `chdir(backend)` e `dotenv_values('.env')`, isto é, lê
    `backend/.env`.
  - O `Settings` (`app/core/config.py`) usa `env_file='.env'` **relativo ao diretório de trabalho**. As duas
    passagens rodaram com o diretório num temporário **vazio**, sem `.env`: confirmado antes e depois. As variáveis
    de ambiente ainda têm prioridade.
  - Nenhum teste lê `.env`: os de configuração usam `_env_file=None`.
- **Bancos:**
  - O `conftest.py` fixa `DATABASE_URL=sqlite://`, `APP_ENV=test`, um `JWT_SECRET` de teste e
    `EMAIL_OUTBOX_DIR` = `mkdtemp`, removido no `atexit`.
  - A fixture `engine` tem dois parâmetros:
    - `sqlite`: banco em `tmp_path`;
    - `postgresql`: só com `TEST_DATABASE_URL`, que precisa ser `postgresql*`. Cria e remove o próprio schema
      `test_bau_*` e aplica o Alembic e o seed.
  - A fixture `pg` de `test_database_sql.py` cria schemas `test_sql_*` e aplica os SQL de `database/`. **Não é
    preciso preparar o banco**: basta um banco vazio, e nenhum seed foi reaplicado por hábito.
  - Como o processo só resolve `DATABASE_URL=sqlite://` e o `TEST_DATABASE_URL` descartável, **não houve sentinela**,
    porque nenhuma trava exige bancos distintos.
- **Demo:** `test_demo` importa `demo_account`, que importa só a constante `PORT` de `local_postgres.py`. O
  módulo tem apenas definições e o `main` está protegido por `if __name__`: nada é lido nem gravado. A trava
  `verify_database` recusa qualquer banco que não seja `127.0.0.1:55432/bau` em `backend/.pg-local`. O cluster
  descartável usa outra porta, então a proteção atua sem ser desligada. O `save()` das credenciais não é chamado.
- **Gravações:**
  - `PYTHONDONTWRITEBYTECODE=1`;
  - cache do pytest com `-o cache_dir=<tmp>`;
  - `--basetemp=<tmp>` e `TMPDIR=<tmp>` (SQLite e caixa de saída);
  - ambiente limpo com `env -i` e Python **absoluto** `backend/.venv/bin/python` (3.14.4), sem ativar o venv;
  - configuração e importação pelas opções reais: `-c backend/pytest.ini --rootdir backend` (`pythonpath = .`).
- **Exclusivos de PostgreSQL:** são as variantes `postgresql` da fixture `engine` e a fixture `pg`. No modo
  PostgreSQL, as variantes `sqlite` dos testes de concorrência e `SELECT FOR UPDATE` são ignoradas, porque só valem
  em PostgreSQL real.

### 2. Passagem PostgreSQL

- **Cluster:** PostgreSQL 18.7 novo (`initdb`) em pasta temporária, só em `127.0.0.1:55477`, sem socket Unix, com o
  banco vazio `bau_pytest_test`. Banco, porta e `data_directory` temporário foram conferidos antes de qualquer
  escrita. `backend/local_postgres.py` não foi executado.
- **Comando:** em `comando-pytest-postgresql.txt`, sem segredos (trust, sem senha):
  `env -i … TEST_DATABASE_URL=postgresql+psycopg://bau_teste@127.0.0.1:55477/bau_pytest_test <venv>/python -m pytest -q -c backend/pytest.ini --rootdir backend -o cache_dir=<tmp> --basetemp=<tmp> -rs backend/tests`.
- **Resultado: saída 0, 144 aprovados, 13 ignorados, 0 falhas, 35 s** (`pytest-postgresql.log`).
- **Os 13 ignorados** são as variantes **SQLite** de testes só de PostgreSQL:
  - 11 de concorrência em `test_contas.py`;
  - 2 de `SELECT FOR UPDATE` em `test_game.py`.
- **Catálogo SQL:** os **8 testes de `test_database_sql.py`** usam a fixture `pg` e **não** aparecem entre os
  ignorados, logo **rodaram no PostgreSQL e passaram**. Entre eles está
  `test_sql_install_is_equivalent_to_alembic_and_seed`: instalação por `01 → 02 → 04` igual à do Alembic + seed de
  `lendas-ra.json`, comparando as lendas inclusive pela coluna `imagem`, que cobre as 2 artes novas.
- **Sobras:** nenhum schema `test_*` ficou no banco.
- **Aviso:** 1 `StarletteDeprecationWarning` (httpx) da biblioteca, sem efeito.

### 3. Passagem SQLite

- **Execução:** outro processo limpo, **sem** `TEST_DATABASE_URL`, com outro diretório de trabalho vazio e outros
  `TMPDIR`, cache e basetemp (`comando-pytest-sqlite.txt`).
- **Resultado: saída 0, 71 aprovados, 86 ignorados, 0 falhas, 15 s** (`pytest-sqlite.log`).
- **Os 86 ignorados** precisam de PostgreSQL real:
  - variantes `postgresql` da fixture `engine` e os 8 testes de `test_database_sql.py` ("Defina TEST_DATABASE_URL…");
  - concorrência e `SELECT FOR UPDATE`.
- **Ignorados não contam como executados.** O total de 71 + 86 = 157 é o mesmo da passagem PostgreSQL (144 + 13).
- **Histórico:** as contagens coincidem com as da etapa 8 (144/13 e 71/86). Não houve contagem imposta.

### Limpeza e preservação

- **Limpeza:** o cluster foi parado (`pg_ctl stop`), a porta 55477 ficou livre e não sobrou processo. A pasta
  temporária foi removida, com cluster, diretórios de trabalho, cache, basetemp e caixas (`mkdtemp` no `TMPDIR`
  temporário). Não ficou `bau-caixa-teste*` no `/tmp`.
- **Nenhuma gravação** em `backend/`: o `find -newer` não encontrou nada, inclusive no venv; o
  `backend/.pytest_cache` pré-existente, de 29/11, não foi tocado. Na árvore também não houve gravação, exceto o
  índice do `.git`, atualizado pelo próprio `git status` de conferência.
- **Arquivos protegidos:** `git status`, `dist*/` servidos, `IMPRESSAO/`, a base imutável e os builds da 7L
  (`tarefa7l/builds/`, 541 arquivos: 538 dos builds + 3 listas de hash) estão iguais (sha256 e datas).

### O que resta

Só a **7N, de fechamento**:

- aproveitar os builds da 7L e as aprovações 7A.2–7M;
- resolver o `commit: "desconhecido"` do `versao.json` dos builds da cópia;
- decidir sobre a substituição dos `dist*/` servidos;
- documentação (`docs/CORRECOES-E-VALIDACAO-LOCAL.md`, `docs/DESEMPENHO.md`) e vídeo.

As suítes dispensadas na 7J e as ressalvas antigas (abortos de `bau.glb`/Pages, trace da 7A, Firefox parcial, A34 e
câmera física) seguem como estão.

## Tarefa 7N — fechamento: documentação, rastreabilidade e vídeo (12/12/2026)

**Estado:** branch `modo-teste`, HEAD `a586863`, `git status` igual ao do fim da 7M antes das edições de texto.

- **Decisão do usuário:** os `dist*/` servidos ficam **preservados**, sem substituição.
- **Nenhuma mudança** em produto, testes, SQL, scripts ou workflow. Também não houve API, PostgreSQL, `npm start` nem
  novas medições.
- `backend/.env` não foi lido.
- Evidências em `tests/artifacts/cpu-casa/tarefa7n/`.

### 1. Rastreabilidade (`tarefa7n/MANIFESTO.md`)

- **Conferências:**
  - os 320 arquivos de origem dos builds da 7L são iguais aos atuais, exceto este registro
    (`fontes-diff-7l.txt`);
  - os três builds conferem com as listas de hash da 7L;
  - hashes da casa e do catálogo em `casa-fontes-sha256.txt` e `catalogo-sha256.txt`.
- **`versao.json`:** os builds da cópia dizem `commit: "desconhecido"` e `alteracoesLocais: false`, porque a cópia
  não tinha `.git` (`vite.config.ts:104-120`). Os valores **não foram trocados à mão**, e o manifesto explica que
  `false` **não** significa árvore limpa.
- **Publicação real** (workflow lido, sem alterar): o push na `modo-teste` dispara checkout do commit, `npm ci`, os
  três builds, `npm test` com Pages e a publicação só do `dist-pages/`. Lá, `GITHUB_SHA` dá o commit real. Não há
  divergência no workflow.
- **Cuidado concreto:** as 2 artes novas estão **não rastreadas**. Se ficarem fora do commit, o pré-build
  (`sincronizar-imagens.mjs:11`, "Imagem ausente") e `images.test.mjs` falham antes de publicar.

### 2. Documentação

- **`docs/DESEMPENHO.md`:** aviso no topo e a seção **Etapa 17**, com:
  - o que mudou;
  - os pares válidos 5A/5B/5C/5D.1/5E.1 (a porta da 5E como observação; a 5D e a aparição da 5E retiradas);
  - o que não melhorou ou subiu: memória, timers, pintura da aparição, resposta a 1× e Firefox headless;
  - quais linhas antigas ficaram superadas.
- **`docs/CORRECOES-E-VALIDACAO-LOCAL.md`:** a **Etapa 17**, com:
  - explicação para quem não acompanhou;
  - tabela de validação por suíte, resultado, navegador, tarefa e ressalva;
  - dispensas da 7J e limitações;
  - lista para o commit;
  - roteiro manual depois do push.
- **Este registro:** resumo atual no topo, que substitui as pendências antigas, e esta seção. O histórico foi
  preservado.
- **Não editados:**
  - README: sem contradição;
  - `public/casa/LEIA-ME.md`: é copiado para os builds, e editá-lo mudaria os hashes do produto. O conteúdo, da
    etapa 16, continua verdadeiro.

### 3. Vídeo (`tarefa7n/fechamento-casa.webm`, detalhes em `VIDEO.md`)

- **Gravação:** 59,6 s, VP9, 1366 × 768. Chromium headless com GPU real e mouse, sem trace nem medição.
- **Fonte:** build do Pages da 7L, servido em `/Bau-das-Lendas/` por servidor estático temporário. Modo de
  apresentação **sem API** (0 pedidos a `/api/`, 0 erros).
- **Percurso:**
  1. entrada e jardim com Chapeuzinho e lobo visíveis;
  2. SEGUIR AS PEGADAS até a Loira, com pose exata;
  3. repouso de 4 s com a agenda dormindo;
  4. Kayako (direita), Kiyohime, Kayako, Loira;
  5. clique no quadro, que abre o registro da Loira no Álbum;
  6. Fechar volta a `camZ` −50, a mesma posição.
- **Conferência:** o arquivo decodifica inteiro, e as amostras de início, meio e fim mostram o percurso.
- **Captura:** a **1ª captura falhou por defeito do script**. O mouse preso em x ≥ 2 virou o olhar para longe do
  quadro da parede direita; evidência em `captura/falha-1/`. Houve **uma correção** (clique no quadro da parede
  esquerda, como na `world-integration`) e **uma repetição**, aprovada. Diff em `captura/gravar-v1-v2.diff`.

### Estado final

**Concluído localmente nas condições documentadas, sem commit e sem publicação.**

- **Hashes de produto:** iguais aos anteriores (`casa-fontes-sha256.txt`, `catalogo-sha256.txt`).
- **Builds:** servidos e os da 7L preservados.
- **Responsabilidade do usuário:** commit, push e publicação.
- **Sem nova lista de testes:** as ressalvas acima continuam como limitações conhecidas.
