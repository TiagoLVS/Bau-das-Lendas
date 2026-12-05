# QR do modo de apresentação — pronto para imprimir

Pasta gerada por `npm run gerar:qr-apresentacao` (também executado por `npm run apresentar`).
Não edite os arquivos à mão: regenere.

| Arquivo | Para quê |
|---|---|
| **QR-APRESENTACAO-A4.pdf** | **Imprima este.** Uma página A4, símbolo vetorial de 8 × 8 cm e instruções curtas fora da margem branca. |
| QR-APRESENTACAO.png | Imagem de 1480 × 1480 px, 40 px por módulo, sem suavização. Densidade gravada no arquivo: impressa em tamanho real, o símbolo mede 8 cm (102,1 cm com a margem). |
| QR-APRESENTACAO.svg | Versão vetorial (102,1 mm × 102,1 mm com a margem), para outros tamanhos ou materiais. |

## O que o QR contém

```
BAU_DAS_LENDAS:APRESENTACAO:V1
```

- Texto fixo e versionado (fonte única: `public/qr-apresentacao.js`). Não tem endereço do site, ID de usuário,
  token, senha, chave nem dado pessoal: mudar de `localhost` para um endereço HTTPS não exige reimprimir.
- QR versão 3 (29 × 29 módulos), correção de erros nível Q, preto sobre branco, margem branca de 4 módulos em todos os lados.
- É lido **pela câmera do próprio site**, no modo de apresentação. A câmera comum do celular só mostra o texto.
- No site normal (com contas) este QR é reconhecido, mas **não abre o baú nem concede cartas**.

## Imprimir

1. Abra `QR-APRESENTACAO-A4.pdf` e imprima em **A4, tamanho real** (100% / "tamanho real"; desmarque "ajustar à página").
2. Confira com uma régua: o quadrado do símbolo (de uma borda preta à outra) deve medir **8 cm**.
3. Prefira papel branco fosco: plástico brilhante reflete a luz e atrapalha a leitura. Não corte nem cubra a margem branca.

Nada é enviado à impressora automaticamente.

## Usar na apresentação

1. No computador: `npm run apresentar` e abra **http://localhost:5176** (sem conta, login, banco ou API).
2. Toque em **Câmera** → **INICIAR CÂMERA** e permita o uso da câmera.
3. Aponte para o QR impresso (inteiro, com boa luz). Toque em **ABRIR BAÚ**. Para outra carta, **NOVO BAÚ**
   (o QR pode continuar enquadrado; cada carta exige um novo toque).
4. As cartas ficam no **Álbum** desta aba. Atualizar ou fechar a página começa uma apresentação nova.

No celular, a câmera exige endereço **HTTPS** (um endereço HTTP da rede local não basta). Veja
`docs/MODO-APRESENTACAO.md`.

## Regenerar e conferir

```
npm run gerar:qr-apresentacao                       # gera (só regrava o que mudou) e confere
node scripts/gerar-qr-apresentacao.mjs --verificar  # só confere
npm run test:qr-apresentacao                        # decodifica PNG, SVG e PDF renderizados no Chromium
```

O QR não muda ao regenerar, reiniciar ou abrir em outro aparelho: o conteúdo é fixo e os arquivos não têm
data nem nada aleatório. A conferência decodifica o PNG e o SVG lidos do disco e uma rasterização do PDF
(`pdftoppm` ou Ghostscript, se instalados).
