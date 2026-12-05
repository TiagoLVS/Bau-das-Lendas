# Fontes tipográficas hospedadas localmente (04/12/2026)

Antes, todas as páginas carregavam as fontes do Google Fonts (`fonts.googleapis.com` e
`fonts.gstatic.com`), o que enviava o IP e o navegador de cada visitante a um terceiro. Agora os
arquivos ficam em `public/fontes/` e são servidos pelo próprio site. A CSP passou a
`font-src 'self'` e `style-src 'self' 'unsafe-inline'` (sem origens externas).

Não é uma pasta de bibliografia das lendas: essa é [FONTES.md](FONTES.md).

## O que foi copiado

Os mesmos arquivos WOFF2 que o Google Fonts entregava (subconjuntos **latin** e **latin-ext**,
que cobrem todo o português, inclusive ã, õ, ç, á, ê e aspas tipográficas). Cirílico, grego e
vietnamita foram omitidos porque o site não usa esses alfabetos. São 19 arquivos, cerca de 560 KB
no total, e o navegador baixa só os pesos e subconjuntos que a página usa.

| Família | Pesos / estilos | Usada em | Licença |
| --- | --- | --- | --- |
| Cormorant Garamond | 400, 500, 600, 700 e itálico 400 | site (React), câmera, privacidade | SIL OFL 1.1 |
| DM Sans | 400, 500, 600, 700 | site, câmera, privacidade | SIL OFL 1.1 |
| Newsreader | 400 e itálico 400 (eixo óptico 6–72) | casa, mesa de cartas | SIL OFL 1.1 |
| Instrument Serif | 400 e itálico | casa, mesa de cartas | SIL OFL 1.1 |
| IBM Plex Mono | 400, 500 | casa, mesa de cartas | SIL OFL 1.1 |
| Homemade Apple | 400 | casa | Apache 2.0 |

Os textos das licenças estão em `public/fontes/licencas/` (copiados do repositório oficial
`google/fonts`) e são servidos junto com as fontes, como as licenças pedem.

## Arquivos

- `public/fontes/fontes-site.css`: `@font-face` de Cormorant Garamond e DM Sans. Carregado por
  `index.html`, `public/ra.html` e `public/privacidade.html`.
- `public/fontes/fontes-casa.css`: `@font-face` da casa. Carregado por `public/casa/index.html`
  e `public/casa/cartas.html` (substitui o `<link>` e os `preconnect` ao Google).
- `font-display: swap` e as pilhas de fallback já existentes (Georgia/Times para as serifadas,
  system-ui para DM Sans) foram mantidos: sem a fonte, o texto aparece na hora com a substituta.

## Verificação

`tests/contas-browser.mjs` (bloco 1) abre a entrada, a casa, a mesa de cartas, a câmera e o
aviso de privacidade. Ele confere que nenhuma requisição sai para outra origem, que os WOFF2
locais respondem 200 (ou 304, quando revalidados do cache) e que `document.fonts` tem
DM Sans, Cormorant Garamond e Newsreader carregadas.

## Para atualizar ou acrescentar uma fonte

1. Pegue o CSS em `https://fonts.googleapis.com/css2?family=…&display=swap` com um navegador
   moderno.
2. Baixe os `.woff2` dos blocos `latin` e `latin-ext`.
3. Copie os blocos para o CSS local, trocando as URLs por `/fontes/arquivo.woff2`.
4. Acrescente a licença em `public/fontes/licencas/`.
