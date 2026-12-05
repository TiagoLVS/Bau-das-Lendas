# Baú das Lendas — roteiro de apresentação

> **Modo de apresentação (05/12/2026):** para demonstrar sem conta, sem banco e com vários baús,
> use `npm run apresentar` → http://localhost:5176 e o QR impresso de
> `IMPRESSAO/QR-APRESENTACAO-A4.pdf`. As cartas ficam só na aba (atualizar a página zera).
> Veja [docs/MODO-APRESENTACAO.md](docs/MODO-APRESENTACAO.md). O roteiro abaixo descreve o
> site normal, com contas.

## O conceito

O Baú das Lendas é um arquivo interativo de 60 lendas e histórias folclóricas. O fluxo central é: entrar na conta, abrir a câmera, reconhecer o marcador, tocar para abrir o baú, receber uma carta, ler a lenda e consultar a coleção. A casa assombrada em 3D continua disponível como visita opcional.

## O que mostrar na demonstração

1. **Casa:** o site abre na tela inicial; toque em **Entrar na casa** (alguns segundos de carregamento), "Seguir as pegadas", role pelo corredor e mostre a ficha e a planta.
2. **Conta:** use "Inscrever-se" no canto direito do cabeçalho.
3. **Câmera:** antes, abra **Minha conta → Meu QR do baú** em outra tela ou impresso (o QR de teste confere a leitura); abra "Câmera", autorize a câmera (sem conta aparece só a prévia, com "Entrar para ler o QR"), mantenha o QR visível e toque em ABRIR BAÚ. Gire a carta e, no celular, teste "Ativar movimento". Depende de HTTPS, câmera e backend.
4. **Álbum:** abra "Álbum", vire as folhas e leia a carta conquistada (relato e fontes). Na casa, "VER NO ÁLBUM" abre a mesma carta.

## Arquitetura para explicar

- **Frontend:** React, TypeScript, Vite e Three.js para a experiência 3D e interface.
- **RA:** câmera do navegador, leitura do QR por jsQR e pose aproximada do baú renderizado em Three.js. Não é rastreamento espacial persistente.
- **Backend:** FastAPI com autenticação, sorteio e coleção individual.
- **Banco:** PostgreSQL para contas, cartas e progresso.

## Checklist antes de apresentar

- [ ] Executar `npm install` e `npm run build` no computador de apresentação.
- [ ] Preparar o banco pelo pgAdmin (`database/README.md`) e iniciar o backend (`README.md`).
- [ ] Testar login, casa e Álbum com o backend ligado, usando `bash scripts/iniciar-local.sh`.
- [ ] Testar a câmera da RA **no celular real**, sob HTTPS. Não anunciar RA validada sem esse teste.
- [ ] Guardar gravação curta do fluxo completo como contingência caso a internet ou a câmera falhem.
- [ ] Conferir que nenhum arquivo `.env`, banco local ou `node_modules` foi enviado ao GitHub.

> Atualizado em 30/11/2026: tela inicial leve com **Entrar na casa** (a casa carrega por trechos e é liberada ao voltar ao Início), menu Início · Álbum · Câmera, livro com acesso direto e uso local por build (`npm start`). Consumo medido em `docs/DESEMPENHO.md`.

## Recuperação artística — 04/11/2026

Nesta revisão, o cenário foi levado para uma paleta de cinza-petróleo frio, madeira escurecida, acentos bordô e luzes âmbar localizadas. A iluminação ambiente foi reduzida e a névoa reforçada. As aparições de olhos isolados foram excluídas do catálogo de eventos; as manifestações ligadas a lendas foram preservadas.

**Validação:** as alterações são de código. Não foi possível instalar as dependências no ambiente de revisão, então a compilação final, a experiência no navegador e a RA física ainda precisam ser verificadas no computador de apresentação.
