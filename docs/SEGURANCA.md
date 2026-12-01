# Segurança

Atualizado em 01/12/2026. Revisão de código e testes automatizados (backend, Node e navegador
Chromium headless) contra o build local e um PostgreSQL descartável. **Não é teste de invasão,
não é auditoria jurídica e não declara o site pronto para a internet.** O `backend/.env` não
foi lido.

## Etapa de 01/12/2026: o que mudou

| Problema | Comportamento agora | Onde |
| --- | --- | --- |
| Sem limite de tentativas de login/cadastro | Limites por IP e por e-mail normalizado; 429 + `Retry-After`; verificação antes do hash da senha | `backend/app/core/rate_limit.py`, `routers/auth.py` |
| API aceitava produção com cookie inseguro | `APP_ENV=production` recusa iniciar com `COOKIE_SECURE=false` ou origens sem `https://` | `backend/app/core/config.py` |
| Páginas sem cabeçalhos de segurança | CSP, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, `Referrer-Policy`, `nosniff`, COOP no site; cabeçalhos próprios na API | `vite.config.ts`, `backend/app/main.py` |
| Corpo de requisição sem limite | 413 acima de 16 KiB (configurável), inclusive sem `Content-Length` | `backend/app/main.py` (`LimiteDeCorpo`) |
| `/docs` e `openapi.json` sempre ativos | Só fora de produção, em `/api/docs`, `/api/redoc`, `/api/openapi.json` | `backend/app/main.py` |
| `dnspython` 2.9.1 (GHSA-vvf4-9x63-8xvv) | 2.9.2 no lock | `backend/requirements.lock.txt` |
| Imagem dos quadros aceitava qualquer caminho local | Só `/casa/img/cartas/<nome>.jpg|png|webp` | `public/casa/js/cartas.js` |
| Sorteio por script sem limite | Uma carta por dia por conta (regra de jogo; `SORTEIO-E-RARIDADES.md`) | `backend/app/services/collection.py` |

### Limite de tentativas de autenticação

| Configuração (`backend/.env`) | Padrão | Conta |
| --- | --- | --- |
| `LOGIN_IP_LIMIT` / `AUTH_WINDOW_SECONDS` | 30 / 900 s | tentativas de login por IP em 15 min |
| `LOGIN_EMAIL_LIMIT` | 10 / 900 s | tentativas de login por e-mail normalizado (minúsculas), exista a conta ou não |
| `REGISTER_IP_LIMIT` / `REGISTER_WINDOW_SECONDS` | 20 / 3600 s | cadastros por IP em 1 h |
| `RATE_LIMIT_MAX_KEYS` | 10000 | teto de chaves guardadas por limite (as mais antigas saem primeiro) |
| `TRUSTED_PROXIES` | `[]` | IPs/redes de proxy cujo `X-Forwarded-For` é aceito |

- **Por IP e por e-mail ao mesmo tempo:** trocar só o e-mail esbarra no limite do IP; trocar só
  o IP esbarra no limite do e-mail.
- **Mesmo tratamento** para e-mail existente ou não (mesma contagem, mensagem e código). O
  login também calcula um hash falso quando o e-mail não existe, o que **reduz** a diferença de
  tempo entre os dois casos; isso não foi medido como garantia contra análise de tempo.
- **Antes de trabalho caro:** o limite é conferido antes de calcular o hash da senha (testado).
  Os campos continuam limitados (e-mail ≤ 254, senha 10–128, corpo ≤ 16 KiB).
- **429** com `Retry-After` (segundos) e mensagem "tente novamente em N minutos"; o site mostra
  também o horário aproximado e **não reenvia sozinho**.
- **Bloqueio temporário, nunca permanente.** Compromisso: alguém que insista com o seu e-mail
  pode impedir seu login por até 15 min enquanto continuar tentando; o limite por IP restringe
  quem faz isso de um único endereço. Com muitos endereços diferentes, o teto de chaves pode
  descartar contadores antigos (a memória fica limitada, a proteção enfraquece nesse caso).
- **`X-Forwarded-For` só vale de proxy listado em `TRUSTED_PROXIES`** (padrão: nunca). Com proxy
  confiável, usa-se o último endereço da cadeia que não é proxy.
- **Onde fica:** memória do processo da API (janela fixa, expiração preguiçosa, sem tarefa de
  limpeza, seguro com requisições concorrentes). **Reiniciar a API zera os contadores**, e
  **processos ou réplicas diferentes não compartilham** o estado: isso basta para o uso local
  (um processo `uvicorn`), **não para produção com vários trabalhadores**. Para isso, use um
  armazenamento compartilhado (ex.: Redis) ou o limite do proxy (ex.: `limit_req` do nginx) —
  não é exigido localmente.
- Nada de senha, cookie, token ou e-mail é registrado em log por esses limites.

### Desenvolvimento, testes e produção

| | Desenvolvimento (`APP_ENV=development`) | Testes automatizados (`test`) | Produção (`production`, **padrão**) |
| --- | --- | --- | --- |
| Quem escolhe | `scripts/iniciar-local.*` quando o `.env` não declara `APP_ENV`; ou declarado | `backend/tests/conftest.py`; API de teste dos testes de navegador usa `development` | omitir `APP_ENV` ou declarar |
| Cookie | `HttpOnly`, `SameSite=Lax`, `Path=/api`, expiração, `Secure` conforme `COOKIE_SECURE` | igual | `Secure` obrigatório (recusa iniciar sem) |
| Origens | `http://localhost:5175` | igual | só `https://` |
| Documentação da API | `/api/docs`, `/api/redoc`, `/api/openapi.json` | idem | desligada (404) |
| Cota diária | **sim** (uma carta por dia) | relógio controlado só nos testes | **sim** |
| HSTS / redirecionar para HTTPS | não (HTTP local) | — | no servidor da hospedagem |

Produção precisa de **HTTPS real**: certificado e TLS no servidor ou proxy. `COOKIE_SECURE=true`
só marca o cookie; não instala TLS. A API não usa cabeçalhos encaminhados para decidir se a
conexão é segura; com terminação TLS num proxy, configure `TRUSTED_PROXIES` e as origens
`https://`.

Ocultar `/api/docs` e `openapi.json` reduz informação exposta, mas **não substitui**
autenticação e autorização (as rotas privadas continuam exigindo sessão).

### Cabeçalhos: onde cada um é aplicado

| Resposta | Quem envia (local) | Cabeçalhos |
| --- | --- | --- |
| Páginas e arquivos do site (`/`, `/casa/…`, `/ra.html`, imagens, scripts) | `vite preview` (`npm start`), `vite.config.ts` → `preview.headers` | `Content-Security-Policy` (abaixo), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(self), gyroscope=(self), magnetometer=(self)`, `Cross-Origin-Opener-Policy: same-origin` |
| Desenvolvimento (`npm run dev`) | `server.headers` | os mesmos, **sem CSP** (o Vite injeta scripts de recarga) |
| API (`/api/…`) | FastAPI (`backend/app/main.py`) | `X-Frame-Options: DENY`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` |

CSP do site (bloqueio, não só relatório): `default-src 'self'`; `script-src 'self'` + hash do
único script inline (o importmap da câmera, recalculado a cada início); `style-src 'self'
'unsafe-inline' https://fonts.googleapis.com` (a casa e o React usam atributos `style`);
`font-src 'self' https://fonts.gstatic.com`; `img-src 'self' data: blob:`; `media-src 'self'
blob:`; `connect-src 'self'`; `frame-src 'self'`; `frame-ancestors 'self'`; `object-src 'none'`;
`base-uri 'self'`; `form-action 'self'`. **`frame-ancestors 'self'` e `SAMEORIGIN` (não
`'none'`/`DENY`)** porque a casa é um iframe da própria origem. Limitação: `'unsafe-inline'` em
estilos continua permitido.

**Na hospedagem pública,** `vite.config.ts` não vale: configure os mesmos cabeçalhos no servidor
web/proxy que servir `dist/` (o valor da CSP com o hash está em `vite.config.ts`; ele muda se o
importmap de `public/ra.html` mudar), mais `Strict-Transport-Security` e o redirecionamento
para HTTPS. O `vite preview` serve para validar o build localmente; não é o servidor de produção.

### Tamanho das requisições

`MAX_BODY_BYTES` (padrão 16384). Middleware ASGI mais externo: recusa pelo `Content-Length`
quando existe e **conta os bytes recebidos** quando não existe (envio em partes), parando a
leitura ao passar do limite (o corpo não é lido inteiro antes). Resposta 413 "Requisição grande
demais." sem detalhes internos. Testado abaixo, no limite, acima e sem tamanho declarado.

### Dependências e auditorias (01/12/2026)

- **GHSA-vvf4-9x63-8xvv / CVE-2026-128089** (`dnspython` < 2.9.2, registros WKS em texto
  controlado por atacante): lock atualizado de 2.9.1 para **2.9.2** (só essa linha). Uso
  conferido: o `dnspython` entra apenas pelo `email-validator` (via `pydantic[email]`); o
  Pydantic chama `validate_email(..., check_deliverability=False)`, sem consulta DNS, e nenhum
  código do projeto importa `dns` nem interpreta zonas em texto. Login, cadastro e validação de
  e-mail testados depois da atualização.
- **Python:** `pip-audit 2.10.1 -r backend/requirements.lock.txt` → "No known vulnerabilities found".
- **Node:** `npm audit` (npm 11.16.0) → "found 0 vulnerabilities".
- Ausência de vulnerabilidades **conhecidas** nas bases consultadas nessa data, não garantia.

### XSS nos quadros da casa

Nome, local e número vindos do catálogo (API) entram como texto (escapados; o quadro é montado
como HTML porque o corredor guarda trechos como receitas). A imagem só é aceita no formato real
do catálogo (`/casa/img/cartas/<nome>.jpg|png|webp`): `javascript:`, `data:`, `http:` e `..` são
recusados (escapar HTML não torna uma URL segura). Ficha e planta já usavam `textContent`.
Testado no navegador com um catálogo malicioso simulado na resposta da API até a casa:
nada executou e o texto apareceu literal.

### Testes desta etapa

Backend (`tests/test_seguranca.py`, `tests/test_sorteio.py` e suítes existentes), Node e
navegador (`tests/seguranca-browser.mjs` e as demais) — comandos e resultados em
`CORRECOES-E-VALIDACAO-LOCAL.md`.

## Próximas etapas antes de publicar (não implementadas)

- Exclusão e exportação dos dados da conta; aviso de privacidade (LGPD).
- Fontes hospedadas no próprio site (hoje Google Fonts recebe o IP de quem visita).
- Troca e recuperação de senha; "sair de todos os aparelhos".
- Retenção e limpeza de sessões expiradas (hoje acumulam no banco).
- Separar a role de migrações da role de execução (`bau_app` é dona do banco); **não alterado**.
- Limite de tentativas compartilhado entre processos (Redis ou proxy) para produção com vários
  trabalhadores; cabeçalhos e HTTPS/HSTS no servidor da hospedagem.
- Modo de testes com vários sorteios por dia: **adiado — desenvolver somente após concluir
  todas as modificações** (ver `SORTEIO-E-RARIDADES.md`).

## Registro: revisão de 30/11/2026 (estado anterior, preservado)

> Itens 1–4 e 10 da lista "O que falta" abaixo foram tratados na etapa de 01/12/2026 (seção acima). O item 5 virou a cota de uma carta por dia.

Revisão do código local (base `main` 89485a0 + alterações locais). Não foi teste de invasão;
o `backend/.env` não foi lido.

### O que já está protegido

| Área | Como |
| --- | --- |
| Senhas | Argon2id (`pwdlib`); 10–128 caracteres; login com hash falso quando o e-mail não existe (tempo igual) |
| Sessão | JWT HS256 em cookie `HttpOnly`, `SameSite=Lax`, `path=/api`, `Secure` configurável; sessão também gravada no banco (logout revoga de verdade); expiração verificada |
| CSRF | Todo POST exige `Origin` da lista `ALLOWED_ORIGINS` **e** o cabeçalho `X-Bau-Request: 1` |
| CORS | Origens explícitas (a configuração recusa `*`); métodos e cabeçalhos limitados |
| Erros | Erros de validação não devolvem o que foi enviado (nem senha); erros de banco não expõem detalhes |
| Segredos | `.env` fora do Git (nunca versionado); `JWT_SECRET` com 32+ caracteres e rejeição do valor de exemplo; nada de segredo no build (`dist/` conferido); servidor de dev bloqueia `.env`, chaves e `backend/` |
| Sorteio | Só no servidor, com `secrets`; trava por conta; idempotente (`Idempotency-Key`); exige sessão **e** o QR da própria conta (`X-Bau-Qr`) |
| SQL | SQLAlchemy com parâmetros; sem SQL montado com texto do usuário |
| Redirecionamentos | Retorno do login só para destinos fixos (`ritual`, `cartas`, `album`) |
| Câmera | Só após toque e permissão; leitura de QR só com sessão; stream liberado ao sair |
| Conta de teste | `conta_teste.py` recusa o banco de uso e só aceita e-mails `@example.com` |
| Dependências | `npm audit`: 0 vulnerabilidades. Python (base OSV): só `dnspython` 2.9.1 (ver abaixo) |

### Corrigido nesta revisão

1. **Quadros da casa montavam HTML com campos do catálogo sem escape** (`public/casa/js/cartas.js`):
   nome, local, número, id e imagem agora são escapados, e imagens só aceitam caminhos locais.
   Verificado: com um nome `<img src=x onerror=…>` nada é executado e o texto aparece literal.
   O risco era baixo (o catálogo vem do seu servidor), mas um dado errado no banco poderia
   executar código no site.
2. **`npm run dev` ficava exposto na rede** (todas as interfaces e qualquer `Host`): numa rede
   Wi-Fi pública, outras pessoas alcançavam o site de desenvolvimento. Agora escuta só em
   `localhost`; para testar no celular pela rede ou túnel: `BAU_DEV_EXPOR=1 npm run dev`.
   O uso normal (`npm start`) já era só `localhost`.

### O que falta (por prioridade)

### Antes de publicar na internet

1. **Limite de tentativas** em login e cadastro (hoje não há): permite testar senhas em massa
   e criar contas em série. Solução: limite por IP e por e-mail (no proxy, ex. `limit_req` do
   nginx, ou na própria API).
2. **Cabeçalhos de segurança do site** (o `vite preview` não envia): `Content-Security-Policy`,
   `frame-ancestors 'none'`/`X-Frame-Options` (evita a página da câmera dentro de outro site),
   `Referrer-Policy`, `Strict-Transport-Security`, `Permissions-Policy: camera=(self)`. Ficam no
   servidor que for publicar o site.
3. **HTTPS com `COOKIE_SECURE=true`** e `ALLOWED_ORIGINS` exatamente o domínio público. A API
   aceita `COOKIE_SECURE=false` sem avisar; vale recusar isso quando `APP_ENV=production`
   (não alterei para não quebrar o seu `.env` atual, que não li).
4. **Limite de tamanho de requisição** e desligar `/docs`/`/openapi.json` da API em produção
   (hoje só acessíveis em 127.0.0.1, fora do proxy `/api`).

### Integridade do jogo (decisão de projeto)

5. **O QR não prova presença física.** Quem está logado pode pedir o próprio código
   (`GET /api/qr`) e chamar o sorteio por script, completando as 60 cartas sem câmera. Não expõe
   dados de ninguém; só "trapaceia" a própria coleção. Opções: intervalo mínimo entre aberturas
   (ex. 20–30 s por conta, sem limite diário) ou aceitar como está.

### Privacidade (LGPD) e contas

6. **Não há como excluir a conta nem baixar os dados** (nome, e-mail, coleção), nem aviso de
   privacidade. Para uso público com pessoas reais, isso é esperado pela LGPD.
7. **Google Fonts** (casa, câmera e site) envia o IP de quem visita ao Google. Hospedar as
   fontes no próprio site resolve.
8. Sem troca/recuperação de senha e sem "sair de todos os aparelhos"; sessões expiradas não são
   apagadas do banco (crescem com o tempo).
9. O cadastro informa "E-mail já cadastrado" (permite descobrir se um e-mail tem conta). Comum e
   aceitável; o limite de tentativas (item 1) reduz o abuso.

### Manutenção

10. **`dnspython` 2.9.1 → 2.9.2** (GHSA-vvf4-9x63-8xvv: arquivo de zona DNS malicioso consome
    memória). **Não explorável aqui**: só entra pelo validador de e-mail, sem consulta DNS nem
    leitura de zona. Atualizar quando for mexer nas dependências.
11. A role `bau_app` é dona do banco: se a API fosse comprometida, poderia apagar tabelas.
    Mínimo privilégio seria uma role só para migrações e outra, sem DDL, para a API.
12. O código do QR deriva do `JWT_SECRET`: trocar o segredo troca todos os QR (ver
    `QR-POR-CONTA.md`); não há revogação por conta.
