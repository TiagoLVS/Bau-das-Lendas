# Divergências entre os PDFs do planejamento e o sistema atual

Os PDFs *One Page*, *Plano de Projeto* e *XRD* (versão 2.0, 14/10/2026) são registros
históricos do Marco 1 e não foram alterados. Este documento lista onde o sistema atual
difere deles. **A coluna "No sistema atual" descreve a branch `new-implements`, versão normal com contas,
API e PostgreSQL** (depois da migração das melhorias da `modo-teste`, conferida pelo código, pelo catálogo e
pelos testes em 16/12/2026); menções à `main` indicam de onde veio cada parte (por
exemplo, a casa). Em caso de conflito, vale o sistema atual.

| Tema | Nos PDFs | No sistema atual |
| --- | --- | --- |
| Desafio educativo | "Desafio cultural curto" após a leitura, a desenvolver. | **Excluído.** Não há quiz, questionário, perguntas, pontuação por acerto nem desbloqueio condicionado. A leitura das histórias é a parte educativa. |
| Recompensa | Uma recompensa por usuário/dia (`daily_rewards`, fuso America/Sao_Paulo). | **Uma carta nova por dia** (desde 01/12/2026; meia-noite de America/Sao_Paulo), sorteio ponderado por raridade (75/20/5 por categoria) entre as cartas ainda não obtidas; repetições usam a mesma chave de idempotência. Antes (29–30/11): sem limite diário. Ver `SORTEIO-E-RARIDADES.md`. |
| Catálogo | 10 cartas de demonstração com emoji. | **60 lendas** em `public/lendas-ra.json` (numeração 1–60, organizada por país desde 15/12/2026), **todas com arte oficial** (60/60, nenhuma provisória; ver `docs/IMAGENS.md`). **Saci Pererê integra as 60 cartas oficiais** (nº 02, conquistada como as outras); até 15/12/2026 era carta de exposição, fora da coleção. Kasa-obake saiu do catálogo (`database/05_remover_kasa_obake.sql`). |
| Rastreamento | MindAR 1.2.5 com imagem-alvo `.mind`. | **jsQR** lê o QR do baú da conta (um por conta desde 30/11; antes, o QR 02 fixo); a pose vem dos quatro cantos (`public/qr-pose.js`, `public/qr-tracker.js`). Não é rastreamento espacial persistente. |
| Modelo 3D | Baú geométrico com primitivas Three.js; Blender opcional. | Baú de `bau.blend` exportado para `public/modelos/bau.glb` (tampa e base separadas, animação `OpenChest`). O baú geométrico continua como alternativa se o GLB falhar. |
| Banco | 4 tabelas: `users`, `cards`, `user_cards`, `daily_rewards`. | 6 tabelas de domínio — `users`, `legends`, `user_cards`, `draw_requests`, `auth_sessions`, `password_resets` — e `alembic_version` (controle de migrations); ver `database/01_estrutura.sql` e `04_contas_privacidade.sql`. As fontes das lendas ficam em `legends.attributes`, sem tabela própria. IDs são texto (UUID/slug), datas com fuso, resultados de sorteio em JSON. |
| Sessão | JWT em cookie HttpOnly. | JWT em cookie HttpOnly **mais** sessões revogáveis no banco (`auth_sessions`) e proteção CSRF por origem + header. |
| Rota de recompensa | `POST /api/rewards/open`. | `POST /api/draws` com `Idempotency-Key`; álbum em `/api/album` e `/api/album/progress`. |
| Execução | PostgreSQL via Docker; SQLite em testes. | **Sem Docker.** Uso local por `npm start` (build obrigatório e depois `vite preview` em `localhost:5175`) com a API em venv; o modo apresentação é um build opcional e separado (`npm run apresentar`, `localhost:5176`), sem API nem banco; a publicação dele no GitHub Pages é feita a partir da `modo-teste`. PostgreSQL instalado normalmente (instalação por SQL no pgAdmin, pasta `database/`), backend Python em venv e frontend Vite/React. SQLite só na variante rápida dos testes. |
| Frontend | TypeScript + Vite sem framework definido. | React 19 + TypeScript + Vite para o site; a RA é uma página estática (`public/ra.html`). |
| Navegação | Login → explorar → álbum. | Desde 30/11/2026: o site abre numa **tela inicial leve**. **No computador**, a casa é carregada só sob demanda, pelo botão **Entrar na casa** (casa da `main`: jardim e corredor em CSS 3D, montados por trechos). **No celular/tablet usado por toque** (etapa 16; `(hover: none)` e `(pointer: coarse)`), a entrada é direta, **sem casa**: Abrir câmera, Ver álbum, progresso e última carta. Cabeçalho **Início · Álbum · Câmera** com a conta à direita; o **Álbum** abre direto o livro da coleção; a leitura acontece na carta conquistada, dentro do livro. (Substitui a navegação de 29/11 com Dossiê das Lendas e abas.) |
| Fontes culturais | Cada carta com fontes verificadas. | Desde 15/12/2026, as 60 lendas têm ao menos uma fonte (81 referências em 16/12/2026), exibida com nota no painel **Fontes** do verso da carta. Ter fonte não é verificação integral: o nível de consulta varia (resumo, trecho, texto conferido) e as ações pendentes, os limites e as candidatas estão separados em [FONTES.md](FONTES.md). |

A **versão de apresentação** já foi publicada em HTTPS (GitHub Pages, a partir da `modo-teste`). Isso **não**
significa que a versão normal com backend esteja publicada: a `new-implements` (contas, API e PostgreSQL) não tem
hospedagem pública; a migração de 16/12/2026 está como alterações locais, aguardando revisão e commit
([MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md](MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md)). Um banco já existente
precisa da atualização do catálogo (`database/05_remover_kasa_obake.sql` → `02` → `03`, com backup), descrita em
`database/README.md`.

Continuam pendentes os testes com câmera em celulares físicos (Galaxy A34) e os testes com usuários. As **81
referências** não têm ação pontual pendente; a curadoria das fontes é contínua, e os limites das fontes e a decisão
editorial que mantém as Escadas no Meio da Floresta no **Canadá** estão registrados em [FONTES.md](FONTES.md).
