# Modo de apresentação no GitHub Pages

Endereço esperado depois da publicação: **https://tiagolvs.github.io/Bau-das-Lendas/**
(caminho base **`/Bau-das-Lendas/`**). Preparado na etapa 11 (05/12/2026), sem commit, push ou
publicação: o envio e a ativação no GitHub ficam com você.

O que vai para o Pages é **só a apresentação**:
- sem cadastro, login, API ou PostgreSQL;
- vários baús;
- a coleção fica só na memória da aba (atualizar ou fechar começa do zero);
- o QR é o mesmo de `IMPRESSAO/` (`BAU_DAS_LENDAS:APRESENTACAO:V1`), um marcador lido pela câmera, que
  não depende do endereço.

Depois de publicado, o notebook não precisa continuar servindo nada.

## Passo a passo (por sua conta)

1. **Settings → Pages → Build and deployment → Source → GitHub Actions.**
2. Revise os arquivos desta etapa (lista abaixo). Faça o commit e o push **para a `modo-teste`**.
   O push que adiciona `.github/workflows/pages-apresentacao.yml` já dispara a primeira publicação.
3. Acompanhe na aba **Actions** o workflow **"Pages · apresentação"**:
   - o job **Build e verificações** precisa terminar em verde;
   - em seguida, o job **Publicar no GitHub Pages**.
   O endereço só vale quando a implantação terminar. Ele aparece no job de publicação e em
   **Settings → Pages**.
4. Se a publicação for **rejeitada pela regra do ambiente `github-pages`** (mensagem do tipo "Branch
   "modo-teste" is not allowed to deploy to github-pages due to environment protection rules"):
   - em **Settings → Environments → github-pages → Deployment branches and tags**, adicione a branch
     `modo-teste`;
   - depois use **Re-run all jobs** na mesma execução.

   Não mude o branch padrão (`main`) nem publique outra versão para contornar.
5. Abra o endereço publicado:
   - confira o **HTTPS** (cadeado);
   - no celular, abra o endereço, dispense o aviso, toque em **Câmera → INICIAR CÂMERA** e permita a
     câmera;
   - aponte para o QR impresso (`IMPRESSAO/QR-APRESENTACAO-A4.pdf`) e toque em **ABRIR BAÚ**.

**Execução manual:** o workflow não tem o botão "Run workflow" (`workflow_dispatch`). A documentação do
GitHub exige o arquivo no branch padrão para esse gatilho, e a `main` não muda nesta etapa. Para repetir
uma publicação, faça um novo push na `modo-teste` ou use **Re-run all jobs** na execução **mais recente**.

**Não reexecute execuções antigas (etapa 16).** Reexecutar a execução de um commit antigo publica aquele
commit por cima do mais novo. Foi o que aconteceu em 07/12: depois do deploy de `d71e83e` (03:36 UTC), as
execuções de `519cc10` (tentativa 4) e de `b9b92fe` foram reexecutadas e o site ficou em `b9b92fe`
(deployments do ambiente `github-pages` às 03:37, 03:38, 03:45 e 03:46 UTC). Desde esta etapa o job de
publicação confere se o commit da execução ainda é o topo da `modo-teste`; se não for, falha sem publicar.

## O que o workflow faz

Arquivo: `.github/workflows/pages-apresentacao.yml`.

- **Gatilho:** só `push` na `modo-teste`. O job de publicação também confere
  `github.ref == 'refs/heads/modo-teste'`, para que outra branch nunca publique.
- **Job `build`** (permissão `contents: read`):
  - checkout do commit que disparou a execução;
  - Node.js 24 e `npm ci` (lockfile);
  - `npm run build` e `npm run build:apresentacao`, **só para validação**: os testes conferem que os
    dois builds ficam separados;
  - `npm run build:pages`, que gera e confere o artefato;
  - `npm test` com `BAU_EXIGIR_PAGES=1`, para que a falta do artefato seja falha e não teste pulado;
  - envio **somente de `dist-pages/`** com `actions/upload-pages-artifact`.
- **Job `deploy`:**
  - permissões `pages: write` e `id-token: write`;
  - ambiente `github-pages`, com a URL vinda da implantação;
  - `actions/configure-pages` e `actions/deploy-pages`.
- **Falhas:** se o build, a conferência do artefato ou qualquer teste falhar, nada é publicado.
- **Concorrência:** grupo `pages-apresentacao` com `cancel-in-progress: false`. A implantação em
  andamento termina, e das que esperam só segue a mais recente; uma versão anterior nunca substitui a
  mais nova.
- **Versões:** as Actions estão fixadas por SHA, conferidas em 05/12/2026 nas etiquetas oficiais:

  | Action | Versão |
  | --- | --- |
  | `actions/checkout` | v7.0.1 |
  | `actions/setup-node` | v7.1.0 (a v7.2.0 tinha 3 dias) |
  | `actions/configure-pages` | v6.0.0 |
  | `actions/upload-pages-artifact` | v5.0.0 |
  | `actions/deploy-pages` | v5.0.1 |

- **Segredos:** nenhum, nem token pessoal; só o `GITHUB_TOKEN` com as permissões acima.
- **Fora do artefato:** backend, ambientes virtuais, dados de teste e traces. A raiz do repositório
  não é publicada, e nenhuma branch `gh-pages` é criada.

## Comandos locais

```bash
npm run build:pages                     # dist-pages/ com base /Bau-das-Lendas/ + conferência do artefato
node tests/servidor-estatico.mjs        # serve dist-pages/ em http://localhost:5190/Bau-das-Lendas/ (como o Pages)
npm run test:pages                      # navegador: a apresentação inteira na subpasta (API bloqueada)
node scripts/pages.mjs --verificar dist-pages /Bau-das-Lendas/   # só conferir um artefato já gerado
BAU_PAGES_BASE=/outra/ npm run build:pages                       # outra base (ex.: outro nome de repositório)
```

- **`dist-pages/`** é a pasta publicada. Ela fica separada do `dist-apresentacao/` (base `/`), que o
  `npm run apresentar` serve em http://localhost:5176. Os dois não se misturam: gerar o build do Pages
  não deixa o prefixo no build local.
- **Build do Pages:** o `scripts/pages.mjs` roda
  `vite build --mode apresentacao --base /Bau-das-Lendas/ --outDir dist-pages`. Continua sendo o modo
  de apresentação (gera o `modo.js` com `APRESENTACAO = true` e copia `apresentacao/estatico/`); só a
  base e a pasta mudam. **Não use `--mode pages`**: isso geraria o site normal.
- **O que a conferência exige:**
  - `index.html` na raiz, sem pasta `Bau-das-Lendas/` repetida dentro;
  - a câmera da apresentação presente;
  - toda referência que o navegador resolve sozinho (atributos do HTML, `url()` do CSS, importmap,
    `import`/`import()`) existindo no artefato e dentro da base;
  - nada de backend, testes, `.env`, `.git` ou mapas de código.

## Como os caminhos funcionam

O `base` do Vite só reescreve o que passa pelo Vite (o `index.html`, o CSS e o JS do React). Os
arquivos de `public/` e `apresentacao/estatico/` são copiados como estão. Por isso:

| Onde | Regra |
| --- | --- |
| Código do React (`src/`) | `src/caminhos.ts` usa `import.meta.env.BASE_URL`: iframe da câmera, endereço da casa, links do Álbum e imagens (`LegendImage`, inclusive cada URL do `srcset`). |
| Módulos estáticos (`public/*.js`, `casa/js/*` em módulo) | importações relativas ao módulo (`./ra-leitor.js`, `../../caminhos.js`); dados com caminho a partir da raiz passam por `recurso()`/`recursoSrcSet()` de `public/caminhos.js`. Isso vale para as imagens do catálogo e do `legend-images.js`, o verso das cartas, `lendas-ra.json`, `bau.glb` e jsQR. |
| HTML e CSS estáticos | caminhos relativos ao documento: importmap `./vendor/…`, `fontes/…`, `../fontes/…` na casa, `url(arquivo.woff2)` nas fontes, links `./` e `../`. |
| Scripts clássicos da casa | `Bau.BASE` e `Bau.recurso` em `casa/js/config.js`; as rotas e o redirecionamento da casa aberta sozinha usam a base. |

`public/caminhos.js` calcula a base pelo endereço da página atual: as páginas ficam na raiz do site ou em
`casa/`. Os **dados não mudam** (catálogo, `legend-images.js`, `card-art.js` e SQL guardam
`/casa/img/…`); a resolução acontece no uso. Links externos, `data:`, `//host` e as rotas da API
(`/api/…`, só do site normal) não são tocados.

A troca de mensagens entre a página e os iframes não mudou: continua `postMessage(…, location.origin)`,
com conferência de origem, janela e formato, e nunca `*`. A base não altera a origem.

## Cabeçalhos: o que vale no Pages

O `vite preview` local (`npm run apresentar`) envia:
- CSP com o hash do importmap;
- `X-Frame-Options`;
- `Permissions-Policy`;
- `Cross-Origin-Opener-Policy`;
- `X-Content-Type-Options`;
- `Referrer-Policy`.

**O GitHub Pages não usa esses cabeçalhos**: ele não lê o `vite.config.ts`, e o projeto não tem como
configurar cabeçalhos de resposta lá. No endereço publicado, **essas proteções não estão ativas**.

O que continua valendo, por estar no próprio HTML e código:
- o `allow="camera; accelerometer; gyroscope"` do iframe da câmera (mesma origem), que pede só o
  que é usado;
- a validação de origem, janela e formato das mensagens;
- o importmap fixo;
- nenhum script embutido além dele;
- nenhum armazenamento do navegador.

A CSP do uso local continua conferida: o hash do importmap é recalculado do próprio arquivo, que agora
usa `./vendor/…`.

## Câmera publicada

O GitHub Pages serve por HTTPS, o que é exigido pela câmera. A câmera só liga depois do toque em
INICIAR CÂMERA e da permissão do navegador. As mensagens de permissão negada, câmera ausente e WebGL
indisponível são as mesmas do uso local. Nenhum pedido vai para a API, para `localhost` ou para outro
servidor.

## Rollback e falhas comuns

- **Voltar uma versão:**
  - opção 1: `git revert` do commit problemático e push na `modo-teste` (gera uma nova publicação);
  - opção 2 (só até a etapa 15): reexecutar uma execução antiga. **Desde a etapa 16 o deploy recusa**
    commits que não são o topo da `modo-teste`; use `git revert` (opção 1);
  - **despublicar:** Settings → Pages → *Unpublish site* (se disponível) ou desativar o Pages.
- **Página em branco ou 404 de JS/CSS:** a base não confere com o nome do repositório. Gere com
  `BAU_PAGES_BASE=/<repositório>/` e confira com `node scripts/pages.mjs --verificar`.
- **Imagens, fontes ou casa sem estilo:** um caminho novo começando com `/` num arquivo de `public/`.
  Use `recurso()` ou um caminho relativo; a conferência do artefato e o `npm run test:pages` acusam
  isso.
- **"not allowed to deploy to github-pages":** veja o passo 4 acima.
- **Workflow não roda:** confira se o push foi para a `modo-teste` e se o Source é "GitHub Actions".
- **Câmera não abre no celular:** confira HTTPS e a permissão do navegador para o site; em iPhone, use o
  Safari atualizado.

## Estado da publicação e pendências

- **Etapa 11 (concluída no GitHub):** a publicação inicial na `modo-teste` foi enviada e concluída no
  workflow `Pages · apresentação` (commit `b9b92fe`), colocando a demonstração no ar em
  `https://tiagolvs.github.io/Bau-das-Lendas/`.
- **Etapa 12 (publicada):** carga progressiva, recursos estáticos em `casa/img/jardim/` e
  `casa/img/texturas/` e diagnóstico (`casa/js/diagnostico.js`) foram enviados no commit
  `519cc100a44a303d7ff140632980d98fc6d0e474` ("Arrumando o projeto no celular") e publicados pelo
  workflow `Pages · apresentação`
  ([execução 47663992964](https://github.com/TiagoLVS/Bau-das-Lendas/actions/runs/47663992964),
  informada por você) em `https://tiagolvs.github.io/Bau-das-Lendas/`.
- **Etapa 13 e complemento 13.1 (somente locais, não enviados nem publicados):** carta de duas faces no
  Álbum e na câmera (`carta-duas-faces.js/.css`, `resumos-cartas.js`) e, na 13.1, a carta revelada
  da câmera sobreposta ao cabeçalho em paisagem baixa. Estão no diretório de trabalho da `modo-teste`
  sobre o `519cc10` (sem commit; `git status` em 06/12/2026: `modo-teste` igual a `origin/modo-teste`
  no último `fetch` local) e foram validadas só localmente, inclusive no artefato sob
  `/Bau-das-Lendas/`. Commit, push e publicação dependem de você.
- **Etapa 14 (somente local, não enviada nem publicada):** casa no celular com câmera fixa por parada,
  setas e perfil leve (`public/casa/`, texturas `*-leve.webp`, `scripts/gerar-texturas-leves.mjs`).
  Validada localmente, inclusive sob `/Bau-das-Lendas/` (183 arquivos no artefato). Commit, push e
  publicação dependem de você.
- **Etapa 15 (somente local):** diagnóstico do vídeo do A34. A versão publicada era a `519cc10`, anterior à
  etapa 14: o `main.js` servido é idêntico ao do commit e não tem o modo toque. Além disso, nesta etapa:
  - versão do build em `versao.json`, visível na Ajuda da casa;
  - câmera do jardim fixa na fachada e altura de referência contra a barra do navegador;
  - texturas leves com metade da resolução, geradas do desenho;
  - chão e teto em pedaços no celular.

  Depois de publicar, confira a versão em **? → Diagnóstico** na casa: o commit precisa ser o publicado,
  sem "alterações locais".
- **Etapas 13 a 15 (publicadas em `d71e83e`, mas sobrescritas):** o commit `d71e83e1b82e09916f5d17a3d2b390c5006c38d5`
  ("Atualização gráfica para ficar mais leve") foi publicado pela execução 47743041534 (03:36 UTC de
  07/12), mas reexecuções de execuções antigas publicaram `519cc10` e `b9b92fe` logo depois. Conferido em
  08/12: `versao.json` dá 404 no site e o `config.js` servido é o de `519cc10`/anterior; os deployments do
  ambiente `github-pages` mais recentes são de `b9b92fe`. **O site não serve o `d71e83e`.**
- **Etapa 16 (somente local, não enviada nem publicada):** celular sem casa (entrada direta com
  Câmera, Álbum, progresso e última carta), casa só no computador e mais leve, e a trava no workflow contra
  reexecução de commit antigo. Depois de publicar, confira na entrada → **Versão**: o commit precisa ser
  o publicado, sem "alterações locais".
- **Pendente em todas:** confirmação física no **Galaxy A34 / Firefox Android** (roteiro em
  `docs/MODO-APRESENTACAO.md`). Na etapa 16 o celular deixa de carregar a casa; só o aparelho confirma a
  fluidez.

A validação local está registrada em `docs/CORRECOES-E-VALIDACAO-LOCAL.md` (etapas 11 a 16): builds,
artefato, servidor estático em subpasta e suítes no Chromium headless.
