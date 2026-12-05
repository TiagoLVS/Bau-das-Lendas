# Sorteio do baú: uma carta por dia e raridades

Regra em vigor desde 01/12/2026 (substitui "sem limite diário"). O servidor decide tudo; o
cliente não envia data, fuso, limite, raridade nem carta.

## Uma carta por dia

- Cada conta recebe **no máximo uma carta nova por dia de calendário**, no fuso
  **America/Sao_Paulo**: o dia vira à **meia-noite de Brasília** (não é uma espera de 24 h).
  O fuso é configurável no servidor (`DRAW_TIMEZONE`, nome IANA).
- Vale para a conta inteira: outro aparelho, navegador, aba, QR impresso, sair/entrar ou
  reiniciar a API não liberam outra carta (a regra vem do banco: `user_cards.collected_at`).
- Só uma concessão **gravada** consome o dia. Visitar a casa, abrir o Álbum, ligar a câmera,
  ler o QR (inclusive o de teste), negar a permissão ou receber um erro não consomem.
- Abrir o baú continua exigindo sessão válida **e** o QR da própria conta (ver `QR-POR-CONTA.md`).
- Criar uma conta não concede carta.

### Ordem dentro da operação (atômica, sob a trava da conta)

1. Trava a linha da conta (`SELECT … FOR UPDATE`; no PostgreSQL, aberturas simultâneas da mesma
   conta são serializadas).
2. **Mesma `Idempotency-Key` já gravada → devolve a resposta original** (mesma carta e raridade),
   inclusive depois de perder a resposta, reiniciar a API ou virar o dia. Não consome o dia novo.
3. Coleção completa → responde a conclusão (`complete: true`, `legend: null`) **sem gravar**
   registro novo (antes, cada chave nova criava um registro vazio).
4. Já recebeu carta hoje → **HTTP 409** com `{"code": "daily_draw_limit", "detail": "...",
   "next_draw_at": "2026-12-02T00:00:00-03:00"}` (ISO 8601 com fuso). **A recusa não é gravada.**
5. Sorteia a carta (abaixo), grava a carta e o registro de idempotência com um **único instante
   do servidor** obtido sob a trava.

Diferente do **429** (excesso de tentativas de login/cadastro): o 409 é a regra do jogo.

### API

| Rota | Resposta |
| --- | --- |
| `GET /api/draws/status` (com sessão) | `available`, `received_today`, `complete`, `next_draw_at` (quando não disponível), `timezone`, `server_time` |
| `POST /api/draws` | 200 com a carta (`rarity`, `legend.raridade`, `drawn_at`, `next_draw_at`); 409 `daily_draw_limit`; 403 sem o QR da conta; 401 sem sessão |

Na câmera: depois da carta do dia, apontar o QR mostra "Você já recebeu a carta de hoje. A
próxima abertura fica disponível em DD/MM, às 00:00 (horário de Brasília)" e o ABRIR BAÚ não
aparece. A data vem do servidor; o aparelho só a formata. A câmera reconsulta o servidor ao
tocar em ESCANEAR NOVAMENTE e quando o horário informado passa (no máximo uma vez por minuto).

### Concessões antigas (antes desta regra)

Nada é apagado nem alterado. Se uma conta recebeu **várias** cartas no dia da atualização
(regra antiga), todas continuam na coleção e contam como "a carta de hoje": a próxima abre na
meia-noite seguinte. As respostas idempotentes antigas continuam valendo.

**Sem mudança no banco:** a regra usa `user_cards.collected_at`, que já existia. Não há
migration nova e nada precisa ser executado no pgAdmin.

## Raridades

Arquivo único e versionado: **`public/raridades.json`** (pesos + classificação dos 60 IDs). A
API valida o arquivo ao iniciar (60 IDs do catálogo, três categorias presentes, pesos inteiros
positivos) e recusa iniciar se estiver incoerente.

| Categoria | Peso | Cartas nesta classificação |
| --- | --- | --- |
| Comum | 75 | 36 |
| Rara | 20 | 18 |
| Lendária | 5 | 6 |

### Algoritmo

1. Candidatas = cartas que a conta **ainda não tem** (nunca há repetidas).
2. Sorteia a **categoria** entre as que têm candidatas, com os pesos **normalizados** entre elas:
   - todas presentes: comum 75%, rara 20%, lendária 5%;
   - sem comuns: rara 20/25 = **80%**, lendária 5/25 = **20%**;
   - sem raras: comum 75/80 = 93,75%, lendária 6,25%;
   - só uma categoria: 100% dela (a última carta sempre sai, mesmo lendária).
3. Dentro da categoria, escolhe **uma carta de forma uniforme**.
4. Aleatoriedade do servidor: `secrets.randbelow` (pesos inteiros). O cliente não escolhe a carta,
   não muda a chance e não força categoria; o QR só identifica a conta.

**Porcentagens por categoria, não por carta.** A chance de uma carta específica é a chance da
categoria dividida pelo número de candidatas nela. Ex.: no primeiro dia, cada comum tem
75% ÷ 36 ≈ 2.08%, cada rara 20% ÷ 18 ≈ 1.11% e cada lendária
5% ÷ 6 ≈ 0.83%. Os pesos 75/20/5 não são a quantidade de cartas de cada grupo.

Sem repetidas, a raridade muda principalmente a **ordem** em que as cartas aparecem: abrindo
com sucesso todos os dias, as 60 cartas exigem 60 dias com concessão. Não existe "não ganhar
nada" nem outro limite oculto.

A categoria recebida fica gravada no resultado do sorteio (`rarity`, `legend.raridade`): uma
repetição devolve a categoria original mesmo que a tabela seja editada depois. A raridade é
mostrada como texto discreto fora da arte (Álbum: "Raridade"; câmera: "Carta rara"); as
artes e molduras oficiais não mudam.

### Como mudar

Edite `public/raridades.json` (pesos ou categorias) e reinicie a API (`npm start` refaz o build).
Não é preciso mexer no banco.

## Classificação provisória das 60 lendas

**Provisória e de jogo**, não um fato sobre as lendas: lendárias = figuras centrais e antigas
de tradições de vários continentes (ponto alto da coleção); raras = lendas de grande circulação
ou tradições antigas, distribuídas entre regiões; comuns = as demais (principalmente lendas
urbanas e regionais recentes). Não considera a existência de arte. Ajuste à vontade.

| Nº | ID | Lenda | Raridade |
| --- | --- | --- | --- |
| 1 | `loira-do-banheiro` | Loira do Banheiro | Rara |
| 2 | `a-maldicao-de-kayako-saeki` | A Maldição de Kayako Saeki | Rara |
| 3 | `kiyohime` | Kiyohime | Lendária |
| 4 | `tamamo-no-mae` | Tamamo-no-Mae | Lendária |
| 5 | `kisaragi-station` | Kisaragi Station | Comum |
| 6 | `hachishakusama` | Hachishakusama | Rara |
| 7 | `meng-jiangnu` | Meng Jiangnü | Rara |
| 8 | `kuldhara` | Kuldhara | Rara |
| 9 | `bakunawa` | Bakunawa | Rara |
| 10 | `o-flautista-de-hamelin` | O Flautista de Hamelin | Rara |
| 11 | `a-dama-pe-de-cabra` | A Dama Pé-de-Cabra | Comum |
| 12 | `peter-stumpp` | Peter Stumpp | Comum |
| 13 | `licaao` | Licaão | Rara |
| 14 | `o-holandes-voador` | O Holandês Voador | Lendária |
| 15 | `barba-azul` | Barba Azul | Rara |
| 16 | `negrinho-do-pastoreio` | Negrinho do Pastoreio | Rara |
| 17 | `ana-jansen` | Ana Jansen | Comum |
| 18 | `el-hombre-caiman` | El Hombre Caimán | Comum |
| 19 | `a-ilha-das-bonecas` | A Ilha das Bonecas | Comum |
| 20 | `mary-san` | Mary-san | Rara |
| 21 | `ningen` | Ningen | Comum |
| 22 | `o-jogo-do-elevador` | O Jogo do Elevador | Comum |
| 23 | `o-fusca-amarelo-da-rodovia-karak` | O Fusca Amarelo da Rodovia Karak | Comum |
| 24 | `the-crying-boy` | The Crying Boy | Comum |
| 25 | `black-volga` | Black Volga | Comum |
| 26 | `this-man` | This Man | Comum |
| 27 | `bush-baby` | Bush Baby | Comum |
| 28 | `mamlambo` | Mamlambo | Rara |
| 29 | `a-mulher-do-tunel-de-mount-victoria` | A Mulher do Túnel de Mount Victoria | Comum |
| 30 | `a-boneca-da-xuxa` | A Boneca da Xuxa | Comum |
| 31 | `a-faca-do-fofao` | A Faca do Fofão | Comum |
| 32 | `a-gangue-dos-palhacos` | A Gangue dos Palhaços | Comum |
| 33 | `o-et-de-varginha` | O ET de Varginha | Comum |
| 34 | `a-bruxa-de-guadalupe` | A Bruxa de Guadalupe | Comum |
| 35 | `a-freira-do-hospital-de-torreon` | A Freira do Hospital de Torreón | Comum |
| 36 | `maria-de-avila` | María de Ávila | Comum |
| 37 | `slender-man` | Slender Man | Lendária |
| 38 | `polybius` | Polybius | Rara |
| 39 | `the-hands-resist-him` | The Hands Resist Him | Comum |
| 40 | `as-escadas-no-meio-da-floresta` | As Escadas no Meio da Floresta | Comum |
| 41 | `romaozinho` | Romãozinho | Comum |
| 42 | `a-procissao-das-almas` | A Procissão das Almas | Comum |
| 43 | `barbara-dos-prazeres` | Bárbara dos Prazeres | Comum |
| 44 | `almamula` | Almamula | Rara |
| 45 | `morgan-s-corner` | Morgan's Corner | Comum |
| 46 | `alyoshenka` | Alyoshenka | Comum |
| 47 | `o-passaro-negro-de-chernobyl` | O Pássaro Negro de Chernobyl | Comum |
| 48 | `silverpilen` | Silverpilen | Comum |
| 49 | `sereias` | Sereias | Comum |
| 50 | `homem-do-saco` | Homem do Saco | Comum |
| 51 | `leprechaun` | Leprechaun | Comum |
| 52 | `selkie` | Selkie | Rara |
| 53 | `as-sereias-de-odisseu` | As Sereias de Odisseu | Comum |
| 54 | `baba-yaga` | Baba Yaga | Lendária |
| 55 | `boitata` | Boitatá | Lendária |
| 56 | `annabelle` | Annabelle | Rara |
| 57 | `umibozu` | Umibōzu | Rara |
| 58 | `kappa` | Kappa | Comum |
| 59 | `kasa-obake` | Kasa-obake | Comum |
| 60 | `la-ursa` | La Ursa | Rara |

## Validação

`backend/tests/test_sorteio.py` (relógio e gerador controlados só nos testes): virada à
meia-noite de Brasília (23:59 × 00:00), replay de chave antiga depois da virada, erros que não
consomem o dia, outro aparelho e reinício, concessões antigas do mesmo dia, coleção completa
sem registros vazios, snapshot da raridade, 75/20/5 por enumeração exata, categorias esgotadas
(80/20), uniformidade dentro do grupo, simulação reprodutível (semente fixa) e 60 dias sem
repetidas. Concorrência real em PostgreSQL (`test_game.py`): 8 aberturas simultâneas com
chaves diferentes → 1 carta e 7 recusas 409; com a mesma chave → todas a mesma resposta.

## Pendente (adiado)

**Modo de testes com vários sorteios no mesmo dia: adiado — desenvolver somente após concluir
todas as modificações.** Não existe hoje configuração, tela, rota, conta especial ou atalho que
desligue a cota diária. Os testes automatizados simulam dias com relógio controlado e montam
cenários no banco de testes (`backend/conta_teste.py conceder`, com cartas datadas no passado),
sem oferecer esse modo no aplicativo.

**Atualização de 05/12/2026: autorizado e implementado como [modo de apresentação](MODO-APRESENTACAO.md).**
É um build separado (`npm run apresentar`, `dist-apresentacao/`), sem conta, com vários baús
por dia e a coleção só na memória da aba. Ele usa o mesmo algoritmo e os mesmos pesos deste
documento, em `src/apresentacao/colecao-temporaria.js`. **A cota do servidor não mudou**: o
backend não foi alterado e continua sem rota, configuração ou conta que desligue a carta
diária. No site normal, o QR da apresentação não concede cartas.
