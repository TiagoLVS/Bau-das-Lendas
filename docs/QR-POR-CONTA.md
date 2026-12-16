# QR do baú por conta e QR de teste

Mudança de 30/11/2026 (noite). **Substitui os dois QR fixos** usados até então:

| Antes | Agora |
| --- | --- |
| **QR 01** → site (`/`), igual para todos | removido |
| **QR 02** → câmera (`/ra.html`), igual para todos; abria o baú de qualquer conta logada | removido; a câmera não o aceita mais |
| — | **QR do baú da conta**: um por conta; só abre o baú daquela conta |
| — | **QR de teste**: igual para todos; só confere se a câmera está lendo bem |

**05/12/2026:** existe também o **QR do modo de apresentação** (`BAU_DAS_LENDAS:APRESENTACAO:V1`,
impresso a partir de `IMPRESSAO/`, pasta gerada por `npm run gerar:qr-apresentacao` e versionada só na `modo-teste`). Ele só abre baús no build da apresentação. No site normal,
a câmera o reconhece, avisa que não vale ali e **não concede carta**. Ver
[MODO-APRESENTACAO.md](MODO-APRESENTACAO.md).

## Como funciona

1. Cada conta tem um **código** de 22 caracteres gerado pelo servidor
   (`GET /api/qr`, só com sessão). O código é opaco: não contém id, nome nem e-mail.
2. O site mostra o QR em **Minha conta → Meu QR do baú** ou em `/?qr=1` (o antigo
   `/?portais=1` e `/marcador.html` levam ao mesmo lugar). O QR contém
   `https://<site>/ra.html#bau=<código>`. O código fica depois do `#`, então não é enviado ao
   servidor quando um celular abre esse link pela câmera do sistema.
3. Na câmera (`/ra.html`), **logado**, o leitor só posiciona o baú sobre o QR **da própria
   conta**. QR de outra conta: aviso "Este QR do baú é de outra conta"; QR fixo antigo:
   ignorado; QR de teste: "QR de teste lido ✓" com o tempo até a primeira leitura e quantas
   leituras por segundo, sem baú.
4. No toque em **ABRIR BAÚ**, o site envia o código no cabeçalho `X-Bau-Qr`. O **servidor**
   confere se o código é o da conta da sessão (`POST /api/draws`): sem código, com código de
   outra conta ou adulterado → **403**, nada é sorteado. Sem sessão → 401, como antes.

Ler o QR continua não dando carta: a carta só sai no toque em ABRIR BAÚ, uma por abertura
(chave idempotente), validada pelo servidor.

## Segurança e limites

- **O QR sozinho não abre nada:** é preciso estar logado na conta dona do QR. Uma foto do QR
  de alguém não dá acesso à conta nem à coleção dela.
- **Sem mudança no banco:** o código é derivado por HMAC-SHA256 do `JWT_SECRET` com a conta
  (`backend/app/core/security.py`, `qr_token`). Não há tabela nova nem migração; o seu banco
  `bau_das_lendas` continua na revisão `0001`.
- **Consequências da derivação:** o QR de uma conta é sempre o mesmo (pode ser impresso).
  **Trocar o `JWT_SECRET` troca o QR de todas as contas** (é preciso imprimir de novo). Não há
  "gerar um QR novo" só para uma conta; se isso for necessário (ex.: QR vazado), a próxima etapa
  seria guardar uma versão por conta no banco.
- O QR de teste é público e fixo (`/ra.html#teste-leitura`); nunca abre baú nem chama o sorteio.
- Visitantes (sem conta) continuam só com a prévia do vídeo: a leitura de QR, inclusive do QR
  de teste, só liga com sessão (o decodificador nem é baixado sem conta).

## Arquivos

| Arquivo | O que mudou |
| --- | --- |
| `backend/app/core/security.py` | `qr_token` / `qr_token_valid` (HMAC, comparação em tempo constante) |
| `backend/app/routers/game.py` | `GET /api/qr`; `POST /api/draws` exige `X-Bau-Qr` da própria conta (403) |
| `backend/app/main.py` | CORS aceita o cabeçalho `X-Bau-Qr` |
| `src/urls.ts` | `urlQrDaConta(código)` e `URL_QR_TESTE`; saíram `URL_SITE`/`URL_RA` dos QR fixos |
| `src/Portais.tsx` | painel "QR do baú": QR da conta (ou convite para entrar) + QR de teste, imprimível |
| `src/App.tsx`, `src/Conta.tsx` | `/?qr=1` (e `/?portais=1`); botão "Meu QR do baú" em Minha conta |
| `public/qr-pose.js` | `lerQrDoBau()` substitui `isRitualQr()`: conta, teste ou nada |
| `public/qr-tracker.js` | só o QR com o código da conta vira alvo; `onTeste` / `onOutraConta` |
| `public/ra-leitor.js` | busca o código, mostra leitura do QR de teste e aviso de outra conta, envia `X-Bau-Qr` |
| `public/ra.html`, `public/ra.js`, `public/marcador.html`, `public/casa/js/config.js` | textos e links para `/?qr=1` |
| Testes | backend (`test_game.py`: QR ausente/outra conta/adulterado = 403, código estável e opaco), Node (`qr-pose`, `qr-tracker`, `api-ra`), navegador (`ra-browser`: QR de teste, outra conta, QR antigo do `.y4m` ignorado) e os helpers que sorteiam por API |

## Como usar

1. Entre na conta → **Minha conta → Meu QR do baú** (ou `/?qr=1`). Imprima ou deixe o QR
   aberto em outra tela.
2. Para conferir a câmera: na câmera (logado), aponte para o **QR de teste**. A mensagem mostra
   em quantos ms a primeira leitura aconteceu e quantas leituras por segundo estão saindo. Com
   boa luz, espere várias por segundo; se não ler, aproxime, melhore a luz ou limpe a lente.
3. Aponte para o **seu QR do baú** e toque em ABRIR BAÚ.

Os QR antigos (QR 01 e QR 02) impressos antes desta mudança **não funcionam mais** para abrir
o baú. Documentos anteriores que falam em "QR 02" (AUDITORIA-FINAL, VALIDACAO-VISUAL,
CARTAS-INTEGRADAS, assombracoes, criaturas) são registros históricos.

## Validação (30/11/2026, contra o build, banco de testes)

- Backend: PostgreSQL descartável 41 passaram (2 ignorados), SQLite 18; novo teste da regra do QR.
- Node: 35/35.
- Navegador: `ra-browser` 13 verificações (inclui QR de teste lido sem baú, sorteio sem código
  ou com código errado = 403, QR da conta anterior recusado após troca de conta e o antigo
  QR 02 do vídeo `.y4m` ignorado) e as demais suítes atualizadas (ver
  `CORRECOES-E-VALIDACAO-LOCAL.md`).
- Leitura com câmera física e QR impresso: **não testada** (câmera simulada). Use o QR de teste
  para conferir no seu notebook e no celular.
