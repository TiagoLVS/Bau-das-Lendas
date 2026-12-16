<div align="center">

# 🗝️ Baú das Lendas

### Aponte a câmera. Abra o baú. Descubra uma história.

**Realidade aumentada no navegador · Folclore mundial · Cartas colecionáveis**

<p>
  <img src="https://img.shields.io/badge/Projeto-Acad%C3%AAmico-7B2D36?style=flat-square" alt="Projeto acadêmico" />
  <img src="https://img.shields.io/badge/Cat%C3%A1logo-60%20lendas-B88A57?style=flat-square" alt="Catálogo com 60 lendas" />
  <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>

### [🌐 Acessar o site para teste](https://tiagolvs.github.io/Bau-das-Lendas/)

[Sobre](#-sobre-o-projeto) · [Participantes](#-participantes) · [Como testar](#-como-testar) · [Tecnologias](#-tecnologias) · [Execução local](#-execução-local)

</div>

---

## 📖 Sobre o projeto

O **Baú das Lendas** é um projeto acadêmico da disciplina **Projeto Aplicado V — Realidade Virtual e Aumentada**, desenvolvido no curso de **Engenharia de Software**.

A proposta combina um marcador físico, um baú virtual e uma coleção de histórias. Ao enquadrar um **QR Code** com a câmera do navegador, o usuário visualiza um **baú 3D em realidade aumentada**. Ao abri-lo, revela uma carta ilustrada e pode conhecer a narrativa por trás dela no **Álbum**, também chamado de Grimório.

O catálogo reúne **60 lendas, mitos e narrativas urbanas de diferentes países**, com artes próprias para as cartas, relatos resumidos e referências culturais. A leitura das histórias é a parte educativa da experiência.

## 👥 Participantes

| Integrante | Curso |
| --- | --- |
| **Giovanna Duarte** | Engenharia de Software |
| **Tiago Pereira** | Engenharia de Software |

**Disciplina:** Projeto Aplicado - V: Gestão e Produção — Realidade Virtual e Aumentada  
**Ano:** 2026

## ✨ A experiência

| Recurso | O que o usuário encontra |
| --- | --- |
| **Baú em realidade aumentada** | Um modelo 3D que acompanha o marcador e abre para revelar uma carta. |
| **60 cartas ilustradas** | Personagens e histórias do Brasil e de outras partes do mundo. |
| **Frente e verso** | Arte inteira na frente; relato resumido e painel Fontes no verso. |
| **Álbum da coleção** | Um livro interativo para consultar as cartas conquistadas. |
| **Casa das lendas** | Jardim e corredor interativos disponíveis no computador. |
| **Entrada móvel direta** | No celular por toque, acesso à câmera, ao Álbum, ao progresso e à última carta, sem carregar a casa. |
| **Coleção por conta** | Na versão normal, as cartas ficam salvas no servidor e podem ser acessadas novamente. |

### Uma coleção com identidade visual

As cartas têm proporção vertical **2:3** e uma direção de arte inspirada em **ukiyo-e e xilogravura japonesa**, com molduras de ondas, papel texturizado e composições sobrenaturais.

<p align="center">
  <img src="public/casa/img/cartas/saci-320.webp" alt="Carta ilustrada do Saci Pererê" width="160" />
  &nbsp;&nbsp;
  <img src="public/casa/img/cartas/boitata-320.webp" alt="Carta ilustrada do Boitatá" width="160" />
  &nbsp;&nbsp;
  <img src="public/casa/img/cartas/kappa-320.webp" alt="Carta ilustrada do Kappa" width="160" />
</p>

<p align="center"><em>Saci Pererê · Boitatá · Kappa</em></p>

## 🌐 Como testar

O endereço público disponibiliza a **versão de apresentação**, preparada para conhecer o projeto sem criar uma conta:

**[https://tiagolvs.github.io/Bau-das-Lendas/](https://tiagolvs.github.io/Bau-das-Lendas/)**

1. Abra o site e leia o aviso do modo de apresentação.
2. Entre em **Câmera** e permita o acesso à câmera do dispositivo.
3. Aponte para o **QR da apresentação**, exibido em outra tela ou impresso.
4. Com o marcador reconhecido, toque em **ABRIR BAÚ**.
5. Toque na carta para alternar entre a arte e o relato. Abra **Fontes** para consultar as referências.
6. Use **VER NO ÁLBUM** para encontrar a carta na coleção da apresentação.

### QR para a demonstração

- **[Abrir o QR em imagem](https://raw.githubusercontent.com/TiagoLVS/Bau-das-Lendas/modo-teste/IMPRESSAO/QR-APRESENTACAO.png)**
- **[Abrir o PDF A4 para impressão](https://github.com/TiagoLVS/Bau-das-Lendas/blob/modo-teste/IMPRESSAO/QR-APRESENTACAO-A4.pdf)**

Use outra tela para mostrar o QR ao aparelho que está com a câmera aberta. Para imprimir, utilize o PDF em tamanho real, sem ajustar à página, e mantenha o marcador inteiro e bem iluminado.

> **Sobre o progresso no site de teste:** a apresentação não usa contas, API ou banco de dados. A coleção é temporária e é apagada ao atualizar a página ou fechar a aba. O limite diário da versão normal não se aplica à demonstração.

### Apresentação e versão normal

| Característica | Apresentação online | Versão normal |
| --- | --- | --- |
| Objetivo | Demonstrar a experiência | Usar uma coleção vinculada à conta |
| Login | Não exige | Necessário para receber cartas |
| QR do baú | QR reutilizável da apresentação | QR pessoal da própria conta |
| Coleção | Temporária, na aba | Persistente, no PostgreSQL |
| Concessão de cartas | Aberturas para demonstração | Uma carta nova por dia, sem repetição |
| API e banco | Não utiliza | FastAPI + PostgreSQL |
| Onde executar | GitHub Pages ou build de apresentação | Ambiente com frontend, API e banco configurados |

Na versão normal, o servidor controla o sorteio e a cota diária, com virada à meia-noite de **America/Sao_Paulo**. As categorias usam pesos **75% comum, 20% rara e 5% lendária**, redistribuídos entre as categorias que ainda têm cartas disponíveis para a conta.

A câmera pode ser aberta sem login; receber uma carta exige sessão válida e o QR da própria conta. O QR de teste apenas confirma a leitura.

## 🛠️ Tecnologias

| Área | Tecnologias | Aplicação no projeto |
| --- | --- | --- |
| Interface web | **React 19 + Vite** | Navegação, conta, entrada e Álbum. |
| Realidade aumentada | **Three.js + jsQR** | Renderização do baú e leitura do marcador; pose estimada pelos quatro cantos do QR. |
| Casa interativa | **HTML, CSS 3D e JavaScript** | Jardim, corredor, quadros, portas e efeitos do cenário. |
| API | **FastAPI + Pydantic** | Rotas, validação de dados e regras do sistema. |
| Persistência | **PostgreSQL + SQLAlchemy** | Contas, coleção, sessões e registros de sorteio. |
| Migrações | **Alembic** | Controle da estrutura do banco de dados. |
| Modelagem 3D | **Blender + glTF/GLB** | Modelo do baú e animação de abertura. |
| Testes | **Playwright, pytest e Node.js Test Runner** | Verificações de interface, API, banco e comportamento. |
| Versionamento e apresentação | **Git, GitHub, GitHub Actions e GitHub Pages** | Histórico do código e publicação da demonstração. |

### Linguagens utilizadas

| Linguagem | Uso |
| --- | --- |
| **TypeScript** | Componentes React e integração da interface. |
| **JavaScript** | RA, leitor de QR, casa, componentes compartilhados, scripts e testes. |
| **Python** | Backend, serviços e testes da API. |
| **SQL** | Estrutura, catálogo e validações do banco. |
| **HTML** | Estrutura das páginas e conteúdos estáticos. |
| **CSS** | Identidade visual, responsividade, animações e cenário 3D. |

## ⚙️ Execução local

A versão normal fica na branch **`new-implements`**. A demonstração publicada é mantida na **`modo-teste`**.

**Pré-requisitos:** Git, Node.js compatível com o projeto (Node.js 24 no ambiente de publicação), Python 3.12+ e PostgreSQL 13 ou superior. O pgAdmin pode ser usado para preparar o banco. A execução local não utiliza Docker.

<details>
<summary><strong>Preparar e iniciar a versão normal — Linux/Kubuntu</strong></summary>

### 1. Obter o projeto

```bash
git clone --branch new-implements https://github.com/TiagoLVS/Bau-das-Lendas.git
cd Bau-das-Lendas
npm ci
```

### 2. Preparar o backend

```bash
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.lock.txt
```

Se ainda não existir, crie `backend/.env` a partir de `backend/.env.example`. Configure a conexão `DATABASE_URL`, um `JWT_SECRET` aleatório e as opções do ambiente.

Para uso local em `http://localhost:5175`, utilize `APP_ENV=development`, `COOKIE_SECURE=false` e `ALLOWED_ORIGINS=["http://localhost:5175"]`. Essas opções de HTTP local não são configuração de hospedagem pública.

Os detalhes estão no [guia do backend](backend/README.md).

### 3. Preparar o banco

Siga o [guia do PostgreSQL e pgAdmin](database/README.md), escolhendo o procedimento de instalação nova ou de atualização de banco existente. Mantenha o PostgreSQL ativo antes de iniciar o sistema.

**Banco antigo com Kasa-obake:** faça backup e siga o procedimento documentado `05` → `02` → `03`. O `05_remover_kasa_obake.sql` remove essa carta das coleções; não há compensação automática. Esse procedimento não é necessário para uma instalação nova.

### 4. Iniciar

Na raiz do projeto:

```bash
bash scripts/iniciar-local.sh
```

O inicializador confere a preparação do ambiente, inicia a API e executa `npm start`, que gera um build antes de servir o frontend.

- **Site:** <http://localhost:5175>
- **Saúde da API:** <http://localhost:5175/api/health>

No Windows, prepare o ambiente Python equivalente e utilize `scripts/iniciar-local.ps1`. As orientações de configuração da API e do banco permanecem nos guias vinculados acima.

</details>

### Rodar apenas a apresentação local

Com as dependências Node instaladas:

```bash
npm run apresentar
```

Abra **<http://localhost:5176>**. Esse comando usa o build opcional de apresentação, sem precisar iniciar API ou banco.

> Para testar a câmera no celular, use um endereço HTTPS acessível no aparelho. `localhost` no telefone aponta para o próprio telefone; abrir o IP do computador por HTTP simples não fornece o contexto seguro necessário para a câmera.

## 🧪 Qualidade e desempenho

O projeto possui testes de catálogo, regras de sorteio, autenticação, banco de dados, interface, cartas, câmera e ciclo de vida do cenário.

```bash
npm run build
npm test
```

Os testes de integração com API/PostgreSQL e os fluxos que criam ou excluem contas devem ser executados em ambiente descartável. Configurações e resultados estão no [registro da migração](docs/MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md).

Na casa do computador, o cenário é montado por trechos, os quadros usam miniaturas e a agenda de animações evita trabalho contínuo quando nada visível muda. No celular, o cenário não é carregado.

A automação utiliza também câmera sintética e toque emulado. A validação com câmera física e diferentes aparelhos segue o [checklist de celular](docs/CHECKLIST-CELULAR.md); resultados emulados não substituem esse teste.

## 📚 Histórias e referências

As 60 lendas possuem referências cadastradas, com **81 fontes** no fechamento de 16/12/2026. O painel **Fontes**, no verso de cada carta, apresenta os links e notas sobre o que cada referência sustenta e o nível da consulta.

O catálogo reúne variantes tradicionais, narrativas literárias e lendas urbanas. Ter uma fonte não significa confirmar acontecimentos sobrenaturais nem verificar integralmente todas as versões de uma história.

Consulte a [documentação das fontes](docs/FONTES.md) e o [catálogo de artes](docs/IMAGENS.md).

## 🗂️ Organização do repositório

| Caminho | Conteúdo |
| --- | --- |
| `src/` | Interface React e integração da aplicação. |
| `public/` | Páginas estáticas, RA, recursos compartilhados e catálogo. |
| `public/casa/` | Cenário, scripts, texturas e artes utilizadas pelas cartas. |
| `backend/` | API FastAPI, modelos, serviços e migrations. |
| `database/` | Scripts SQL e instruções para o PostgreSQL. |
| `scripts/` | Inicialização, sincronização, geração de recursos e builds. |
| `tests/` | Testes automatizados e ferramentas de diagnóstico. |
| `docs/` | Documentação técnica, fontes e registros de validação. |
| `apresentacao/` | Arquivos do modo opcional de demonstração. |

## 🔎 Documentação

- [Backend e configuração](backend/README.md)
- [Banco de dados e atualização do catálogo](database/README.md)
- [Sorteio, raridades e limite diário](docs/SORTEIO-E-RARIDADES.md)
- [QR por conta](docs/QR-POR-CONTA.md)
- [Segurança](docs/SEGURANCA.md)
- [Contas e privacidade](docs/CONTAS-E-PRIVACIDADE.md)
- [Desempenho](docs/DESEMPENHO.md)
- [Validação no celular](docs/CHECKLIST-CELULAR.md)
- [Migração para a versão normal](docs/MIGRACAO-MODO-TESTE-PARA-NEW-IMPLEMENTS.md)
- [Modo de apresentação](docs/MODO-APRESENTACAO.md)

---

<p align="center">
  <strong>Baú das Lendas</strong><br />
  Giovanna Duarte e Tiago Pereira · Engenharia de Software · 2026
</p>
