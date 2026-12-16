# Segurança

Estado atual em **04/12/2026 (noite)** — etapa 8, contas e privacidade, sobre a correção da
origem do IP (etapa 7, mesmo dia) e a revisão de 01/12. As seções das etapas anteriores ficam
abaixo como histórico. Revisão de código e testes automatizados (backend, Node e navegador
Chromium headless) contra o build local e um PostgreSQL descartável. **Não é teste de invasão,
não é auditoria jurídica e não declara o site pronto para a internet.** O `backend/.env` não
foi lido.

## Contas e privacidade (etapa 8, 04/12/2026) — estado atual

Detalhes, rotas, configuração de e-mail, retenção e roteiro: **[CONTAS-E-PRIVACIDADE.md](CONTAS-E-PRIVACIDADE.md)**.

- **Troca de senha** (sessão + senha atual + confirmação) e **recuperação concluída** revogam
  todas as sessões da conta no servidor (cookie copiado deixa de valer), invalidam recuperações
  pendentes e exigem novo login; cartas, sorteios e cota diária intactos.
- **Sair de todos os aparelhos**; cookie apagado com os mesmos atributos (`Path=/api`).
- **Recuperação de senha:** resposta e tempo uniformes (trabalho depois da resposta), limites
  próprios por IP/e-mail e por uso do link, token de 256 bits só como SHA-256 no banco, 30 min,
  uso único atômico, link da origem configurada (`PUBLIC_ORIGIN`, nunca de `Host`), token no
  fragmento e removido do endereço; indisponível de forma uniforme sem e-mail configurado.
- **E-mail:** caixa de saída local privada (recusada em produção) ou SMTP com TLS verificado.
  E-mail real **não configurado**.
- **Exportação** (JSON, campos explícitos, sem segredos) e **exclusão** transacional da conta,
  ambas com senha atual; concorrência com sorteio/login testada em PostgreSQL (sem órfãos).
- **Corrida login × troca de senha:** o login trava a conta e reconfere o hash antes de criar a
  sessão.
- **Ordem única de travas (correção após a revisão do commit `de7c839`):** concluir a
  recuperação travava o pedido antes da conta e entrava em impasse (40P01 → 503) com a troca de
  senha. Agora toda operação trava a **conta primeiro**, e "sair de todos" também. A limpeza usa
  `SKIP LOCKED` e não espera travas. Coberto por testes PostgreSQL coordenados, nas duas ordens
  ([CONTAS-E-PRIVACIDADE.md](CONTAS-E-PRIVACIDADE.md#ordem-das-travas-correção-de-04122026-após-a-revisão-do-commit-de7c839)).
- **Fontes locais** ([FONTES-LOCAIS.md](FONTES-LOCAIS.md)): Google Fonts removido; CSP
  `font-src 'self'` e `style-src 'self' 'unsafe-inline'`.
- **Aviso de privacidade** (`/privacidade.html`) com dados administrativos **pendentes**.
- **Limpeza** de sessões expiradas e recuperações encerradas: `python -m app.limpeza` (sem rota).
- **Banco:** revisão 0002 (`password_resets`); `/api/health` responde 503 até o banco ser
  atualizado com `database/04_contas_privacidade.sql`.
- **429 vindo do proxy:** o site agora mostra mensagem própria e entende `Retry-After` em
  segundos ou data HTTP, mesmo sem o JSON da API (ver Nginx abaixo).

## Origem do IP no limite de tentativas (correção de 04/12/2026)

### Falha encontrada

Caminho real: cliente → proxy do Vite (`npm start`/`npm run dev`) → Uvicorn → FastAPI. O
Uvicorn 0.54 vem com `proxy_headers` **ligado** e confia por padrão em `127.0.0.1` e `::1`
(`FORWARDED_ALLOW_IPS`), justamente de onde o proxy do Vite conecta. O Vite repassava o
`X-Forwarded-For` **escrito pelo cliente** sem mexer, e o Uvicorn trocava `request.client` por
esse valor **antes** da aplicação aplicar `TRUSTED_PROXIES`. Resultado: o cliente escolhia o
próprio "IP" e renovava o limite por IP a cada requisição. Acesso direto à API (porta 8000, a
partir do próprio computador) tinha o mesmo problema.

Reproduzido com `tests/proxy-ip-http.mjs` (HTTP real, SQLite descartável, limites baixos só no
teste), no código anterior (`BAU_API_COMANDO=antigo`):

| Cenário | Antes | Depois |
| --- | --- | --- |
| 3 cadastros pelo proxy, `X-Forwarded-For`/`X-Real-IP`/`Forwarded` falsos (limite 2) | 201, 201, **201** | 201, 201, **429** (`Retry-After: 3600`) |
| 3 cadastros direto na API, `X-Forwarded-For` falso (limite 2) | 201, 201, **201** | 201, 201, **429** |
| 3 logins pelo proxy, e-mails e IPs falsos (só limite por IP = 2) | 401, 401, **401** | 401, 401, **429** |
| 3 logins, mesmo e-mail, IPs falsos (só limite por e-mail = 2) | 401, 401, 429 | 401, 401, 429 |
| Proxy confiável: clientes 127.0.0.2 e 127.0.0.3, 2 cadastros cada, 3º de A | 201 ×5 | 201 ×4, **429** |

Não foi demonstrado desvio do limite por e-mail, da autenticação (senha/sessão) nem da cota
diária: esses não dependem do IP. O achado é o desvio do limite **por IP**.

### Política adotada (uma só camada interpreta)

1. **Uvicorn não interpreta cabeçalhos encaminhados.** A API é iniciada por
   **`python -m app.servidor`** (`backend/app/servidor.py`), que roda o Uvicorn com
   `proxy_headers=False` e `forwarded_allow_ips=''`: `request.client` é sempre a conexão TCP.
   Os dois inicializadores (`scripts/iniciar-local.sh` e `.ps1`) e os comandos manuais dos
   READMEs usam esse módulo. `uvicorn app.main:app` puro **não** é suportado (se precisar dele,
   acrescente `--no-proxy-headers`). Se a API notar que o IP da conexão coincide com o
   `X-Forwarded-For` (sinal de um servidor à frente reescrevendo), registra um aviso no log
   uma vez.
2. **A aplicação é a única que lê `X-Forwarded-For`**, e só quando a conexão vem de um proxy em
   `TRUSTED_PROXIES` (padrão: **nenhum**). Nesse caso usa o último endereço da cadeia que não é
   proxy confiável; valores à esquerda (escritos pelo cliente) não contam. `X-Real-IP`,
   `Forwarded` e similares nunca são usados. Cabeçalhos repetidos são lidos como uma cadeia;
   valor malformado ou vazio → usa a própria conexão (o cliente não escolhe a chave); cadeias
   longas guardam as entradas da direita. Endereços normalizados: IPv4 mapeado em IPv6 = IPv4,
   grafias equivalentes de IPv6 = mesma chave, colchetes/porta/zona removidos.
   `TRUSTED_PROXIES` recusa `*`, `0.0.0.0/0` e `::/0`.
3. **O proxy de entrada normaliza.** No uso local, o proxy do Vite (dev e preview, mesma
   configuração em `vite.config.ts`) **remove** `Forwarded`, `X-Forwarded-*`, `X-Real-IP`,
   `X-Client-IP`, `True-Client-IP`, `CF-Connecting-IP` e afins vindos do cliente e **grava**
   `X-Forwarded-For` com o endereço real da conexão. Em produção, o proxy reverso faz o
   equivalente (abaixo).
4. **`X-Forwarded-Proto`** não é interpretado pelo Uvicorn nem pela API (antes, o Uvicorn o
   aceitava do loopback). Nada na API decide pelo esquema: o cookie `Secure` vem de
   `COOKIE_SECURE` e as origens de `ALLOWED_ORIGINS` (testado: `X-Forwarded-Proto: https` do
   cliente não altera o cookie local).

**Uso local (padrão):** `TRUSTED_PROXIES` vazio. Todo acesso pelo site chega do Vite em
`::1`/`127.0.0.1`, então o limite por IP vale para **este computador** (que, com a escuta só em
loopback, é o único cliente possível). Com `BAU_DEV_EXPOR=1` (rede local/túnel, opcional),
os aparelhos passam pelo mesmo proxy e **compartilham** o contador por IP, a menos que você
defina `TRUSTED_PROXIES=["127.0.0.1","::1"]` para a API ler o endereço gravado pelo Vite (aí
cada aparelho tem o seu contador; em troca, um programa rodando neste computador e conectando
direto na API pode informar outro IP).

### Produção (hospedagem ainda não escolhida; exemplos com valores fictícios, não instalados)

**Topologia A — um proxy reverso (ex.: nginx) na mesma máquina da API:**

```
cliente → nginx (TLS, porta 443, IP público) → 127.0.0.1:8000 (python -m app.servidor)
```

Exemplo para implantação futura (**não instalado nem testado com nginx**; domínio, caminhos e
taxas fictícios — ajuste ao tráfego real). Conferido com a documentação do
`ngx_http_limit_req_module` (04/12/2026): `limit_req_zone` só vale no contexto `http`;
`limit_req` e `limit_req_status` em `http`/`server`/`location`; o status padrão de recusa é
**503** (por isso `limit_req_status 429`); um `limit_req` num nível interno substitui os de
fora; o módulo **não** envia `Retry-After`.

```nginx
# --- contexto http (ex.: /etc/nginx/nginx.conf, dentro de http { }) ---
# Chave = IP da conexão com o nginx (na topologia A, o próprio cliente).
limit_req_zone $binary_remote_addr zone=bau_auth:10m rate=10r/m;   # rotas de autenticação

# --- contexto server ---
server {
    listen 443 ssl;
    server_name bau.exemplo;
    # (certificados TLS, HSTS e cabeçalhos das páginas: ver "Cabeçalhos" abaixo)

    # Cabeçalhos repassados à API: definidos UMA vez no server e herdados pelas locations
    # (nenhuma location abaixo define proxy_set_header, senão perderia estes).
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;   # SOBRESCREVE (não use $proxy_add_x_forwarded_for)
    proxy_set_header Forwarded "";                   # descarta o que o cliente mandou
    proxy_set_header X-Real-IP "";
    proxy_set_header X-Forwarded-Proto "";
    proxy_set_header X-Forwarded-Host "";

    limit_req_status 429;                            # padrão do nginx seria 503
    limit_req_log_level warn;

    # Limite no proxy SÓ nas rotas de autenticação (login, cadastro, recuperação). Somam-se
    # aos limites da própria API, que continuam valendo. NÃO coloque limit_req em /api/
    # inteiro: álbum, QR, status e sorteios seriam limitados junto.
    location ~ ^/api/auth/(login|register|password/forgot|password/reset)$ {
        limit_req zone=bau_auth burst=5 nodelay;
        proxy_pass http://127.0.0.1:8000;
    }

    # Demais rotas da API: sem limit_req aqui (a API tem os próprios limites).
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
    }

    # Resposta do bloqueio do proxy: JSON no mesmo formato da API + Retry-After.
    error_page 429 = @bau_limite;
    location @bau_limite {
        default_type application/json;
        add_header Retry-After 60 always;
        add_header Cache-Control no-store always;
        add_header X-Content-Type-Options nosniff always;
        return 429 '{"detail":"Muitas tentativas seguidas. Por segurança, tente novamente em 1 minuto."}';
    }

    # Site compilado (dist/) e cabeçalhos das páginas: ver "Cabeçalhos: onde cada um é aplicado".
    location / {
        root /srv/bau-das-lendas/dist;
        try_files $uri $uri/ /index.html;
    }
}
```

**Retry-After e mensagem quando o bloqueio é do proxy.** O site não presume que o 429 venha
da API. `public/api.js` (o mesmo cliente do React e da câmera): (1) se o corpo for JSON com
`detail`, mostra esse texto; (2) se não for (página HTML padrão do nginx, por exemplo), mostra
"Muitas tentativas seguidas. Por segurança, aguarde um pouco e tente novamente."; (3) lê
`Retry-After` em segundos **ou** como data HTTP e, se houver, a tela de login acrescenta "Liberado
por volta das HH:MM". Sem `Retry-After`, nenhum horário é inventado. Nada é reenviado
automaticamente. Coberto por `tests/api-ra.test.mjs`. O `Retry-After 60` do exemplo é fixo
(o nginx não informa quanto falta); com `rate=10r/m`, um minuto é uma estimativa conservadora.

`backend/.env`: `APP_ENV=production`, `COOKIE_SECURE=true`,
`ALLOWED_ORIGINS=["https://bau.exemplo"]`, `TRUSTED_PROXIES=["127.0.0.1"]`. API:
`python -m app.servidor --host 127.0.0.1 --port 8000` (nunca exposta direto à internet;
PostgreSQL também só local).

**Topologia B — balanceador/CDN → nginx → API:** o primeiro salto (balanceador) sobrescreve
`X-Forwarded-For` com o IP do cliente; o nginx **acrescenta** (`$proxy_add_x_forwarded_for`)
e só aceita conexões vindas das faixas do balanceador; `TRUSTED_PROXIES` = IP do nginx +
faixas publicadas pelo provedor do balanceador (ex. fictício: `["127.0.0.1","10.20.0.0/24"]`).
Não use cabeçalhos próprios do provedor (`CF-Connecting-IP` etc.) sem validar que a conexão
veio dele; a API não os lê.

O `vite preview` **não** é servidor de produção; serve para validar o build localmente.

### Limitações que continuam

- Contadores **em memória de um processo**: reiniciar zera; vários processos/réplicas não
  compartilham (cada um conta sozinho). Para produção com vários trabalhadores, usar um
  armazenamento compartilhado ou o limite do proxy (`limit_req`). Não implementado.
- Quem compartilha o mesmo IP público (escola, operadora com NAT) compartilha o limite por IP.
- IPv6 é contado por endereço completo (/128): quem controla uma faixa /64 pode alternar
  endereços. Agrupar por /64 fica como possível melhoria.

### Testes desta correção

| Comando | Resultado |
| --- | --- |
| `BAU_PYTHON=… BAU_API_COMANDO=antigo node tests/proxy-ip-http.mjs` (código anterior) | 4 cenários falham: 201/201/201 (cadastro proxy e direto), 401/401/401 (login por IP), proxy confiável sem 429 |
| `BAU_PYTHON=… node tests/proxy-ip-http.mjs` (corrigido) | 9 verificações aprovadas |
| Mesmo teste com `BAU_API_COMANDO=antigo` e o Vite já corrigido | acesso **direto** à API ainda 201/201/201 → as duas camadas são necessárias |
| Servidor de eco atrás do Vite (dev e preview) | só chega `x-forwarded-for: ::1`; `X-Forwarded-For`/`X-Real-IP`/`Forwarded`/`X-Forwarded-Proto` do cliente descartados |
| `pytest` (`test_seguranca.py`: formatos, repetidos, cadeia longa, malformados, aviso, `app.servidor` sem proxy_headers, `TRUSTED_PROXIES` irrestrito recusado) | ver `CORRECOES-E-VALIDACAO-LOCAL.md` |

`scripts/iniciar-local.ps1` foi revisado e alterado, **não executado** (sem Windows aqui).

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
  confiável, usa-se o último endereço da cadeia que não é proxy. **Incompleto em 01/12:** o
  Uvicorn reescrevia o IP antes dessa verificação; corrigido em 04/12 (seção acima).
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
'unsafe-inline'` (a casa e o React usam atributos `style`); `font-src 'self'` (fontes locais em
`public/fontes/` desde 04/12; antes, Google Fonts); `img-src 'self' data: blob:`; `media-src 'self'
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

Concluídos em 04/12 (etapa 8, ver acima): exportação e exclusão da conta, aviso de privacidade
(com dados administrativos pendentes), fontes locais, troca e recuperação de senha, "sair de
todos os aparelhos", limpeza de sessões expiradas. Continuam pendentes:

- Configurar e-mail real (SMTP) e preencher os dados do responsável no aviso de privacidade.
- Separar a role de migrações da role de execução (`bau_app` é dona do banco); **não alterado**.
- Limite de tentativas compartilhado entre processos (Redis ou proxy) para produção com vários
  trabalhadores; cabeçalhos e HTTPS/HSTS no servidor da hospedagem.
- Modo de testes com vários sorteios por dia: **adiado — desenvolver somente após concluir
  todas as modificações** (ver `SORTEIO-E-RARIDADES.md`). *Atualização de 05/12/2026:* feito
  como [modo de apresentação](MODO-APRESENTACAO.md). É um build separado e estático: não chama
  a API, não lê o cookie de sessão e não grava nada no navegador. O preview responde 404 a `/api`.
  O backend e a cota diária do servidor não foram alterados, e o site normal não vira
  apresentação por endereço, armazenamento ou cabeçalho.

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
