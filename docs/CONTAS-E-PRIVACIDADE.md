# Contas e privacidade (etapa 8 — 04/12/2026)

Gestão da própria conta, recuperação de senha, controle de sessões, exportação e exclusão de
dados, aviso de privacidade, fontes locais e limpeza de registros vencidos. Implementado e
testado **localmente** (branch `new-implements`, sem commit). **Não** foi configurado e-mail
real nem publicado nada; o aviso de privacidade tem campos administrativos **pendentes**.

## Resumo do que existe

| Funcionalidade | Onde na tela | Rota da API | Exige |
| --- | --- | --- | --- |
| Alterar senha | Minha conta › Alterar senha | `POST /api/auth/password/change` | sessão + senha atual + nova (2×) |
| Sair de todos os aparelhos | Minha conta › Sair de todos os aparelhos | `POST /api/auth/logout-all` | sessão |
| Sair (só este aparelho) | Menu › Sair / Minha conta › Sair da conta | `POST /api/auth/logout` | sessão |
| Esqueci minha senha | Entrar › Esqueci minha senha | `POST /api/auth/password/forgot` | e-mail (resposta sempre genérica) |
| Recuperação disponível? | (a tela consulta sozinha) | `GET /api/auth/password/recovery` | nada (igual para todos) |
| Criar nova senha pelo link | `/?redefinir#token=…` (aberto pelo e-mail) | `POST /api/auth/password/reset` | token + nova (2×) |
| Baixar meus dados | Minha conta › Baixar meus dados | `POST /api/account/export` | sessão + senha atual |
| Excluir minha conta | Minha conta › Excluir minha conta | `POST /api/account/delete` | sessão + senha atual + `confirm_loss: true` |
| Aviso de privacidade | links no login, cadastro, conta e "Esqueci" | `/privacidade.html` (página estática) | — |
| Limpeza de vencidos | terminal do servidor | `python -m app.limpeza` (sem rota HTTP) | acesso ao servidor |

Todas as rotas `POST` continuam exigindo `Origin` permitido + `X-Bau-Request: 1` (CSRF). A
identidade vem **sempre** da sessão validada no servidor; nenhuma rota aceita `user_id` (os
esquemas usam `extra='forbid'`: campo extra = 422).

## Regras e decisões

### Sessões e revogação

- Cada login cria uma sessão nova (linha em `auth_sessions` + JWT com o `jti`); toda requisição
  autenticada confere a linha no banco. **Revogar = apagar a linha**: o cookie, ou qualquer
  cópia dele, deixa de valer na hora.
- **Troca de senha** e **recuperação concluída**: na mesma transação, gravam a nova senha
  (Argon2id), apagam **todas** as sessões da conta (inclusive a atual), invalidam pedidos de
  recuperação pendentes e não tocam cartas nem sorteios (a cota diária não é renovada). Depois,
  login normal — a recuperação **não** entra automaticamente (OWASP: "don't automatically log
  the user in").
- **Sair de todos os aparelhos**: apaga todas as sessões da conta. Não pede a senha porque só
  reduz acesso (quem perdeu o celular precisa agir rápido).
- O cookie é apagado com os **mesmos atributos** de criação (`Path=/api`, `HttpOnly`,
  `SameSite=Lax`, `Secure` conforme `COOKIE_SECURE`) — uma função única (`_cookie` em
  `routers/auth.py`) cria e apaga.
- **Corrida login × troca de senha:** o login verifica a senha (Argon2, lento) e, antes de criar
  a sessão, trava a linha da conta (`SELECT … FOR UPDATE`) e confere se o hash verificado ainda é
  o atual. Troca/recuperação/exclusão também travam a conta, então uma sessão nunca nasce de uma
  credencial já substituída. Testado em PostgreSQL com a troca segurando a trava enquanto o
  login espera (`test_login_concorrente_com_troca_de_senha…`).
- **Na tela:** depois de trocar a senha, sair de todos ou excluir, a conta some do menu na hora.
  Em outro aparelho, a tela percebe a revogação (a) na próxima chamada autenticada que receber
  401 (evento `bau-sessao-perdida` disparado por `public/api.js`), ou (b) ao voltar para a
  aba/janela (no máximo uma consulta a `/api/auth/me` a cada 30 s; **sem polling contínuo**).
  A câmera já revalidava ao voltar para a aba (intervalo mínimo de 4 s) e para a leitura
  autenticada do QR quando a sessão cai.

### Recuperação de senha

- **Pedido** (`forgot`): limites por IP e por e-mail (exista ou não a conta) → `202` com a
  **mesma** mensagem para qualquer e-mail. Buscar a conta, gerar o token e enviar o e-mail
  acontece **depois da resposta** (tarefa em segundo plano), então o tempo de resposta não
  depende de a conta existir (OWASP: processamento assíncrono em vez de "quick exit").
- **Indisponível** (sem envio configurado ou sem origem pública em produção): `503` com a mesma
  mensagem para qualquer e-mail, decidida só pela configuração. Nunca se finge entrega.
- **Token:** `secrets.token_urlsafe(32)` (256 bits), finalidade única (só recuperação), validade
  `PASSWORD_RESET_MINUTES` (padrão 30). O banco guarda **só o SHA-256** (`password_resets.token_hash`).
  Um pedido novo invalida os anteriores ainda válidos.
- **Consumo atômico:** `UPDATE password_resets SET used_at = agora WHERE token_hash = … AND
  used_at IS NULL AND expires_at > agora RETURNING user_id`. Duas conclusões simultâneas: a
  segunda espera a primeira e não encontra a linha (testado com PostgreSQL, 3 rodadas).
- **Pedir não altera nada:** senha e sessões só mudam na conclusão válida.
- **Link:** `PUBLIC_ORIGIN` + `/?redefinir#token=…`. A origem vem da configuração (validada:
  precisa estar em `ALLOWED_ORIGINS`, sem caminho; `https://` em produção) — **nunca** de `Host`,
  `X-Forwarded-Host` ou `Forwarded` (testado com cabeçalhos maliciosos). O token vai no
  **fragmento** (`#`): o navegador não o envia ao servidor, nem em logs de acesso nem no
  `Referer`. Abrir o link (GET) não consome nada. A página lê o token **uma vez** para a memória
  e troca o endereço por `/?conta&modo=redefinir` na hora; nada em `localStorage`/`sessionStorage`.
- Nenhuma resposta, erro, log ou exportação contém o token. Falha no envio → o pedido é
  invalidado e só o **tipo** do erro vai ao log (sem e-mail, sem token).
- Sem perguntas de segurança. Após a troca, um **aviso** é enviado ao e-mail da conta (sem senha
  nem link reutilizável).

### Exportação ("Baixar meus dados")

`POST /api/account/export` com a senha atual → arquivo `bau-das-lendas-meus-dados-AAAA-MM-DD.json`
(`Content-Disposition: attachment`, `Cache-Control: no-store`), gerado em memória (nenhum
arquivo fica no servidor). Seleção **explícita** de campos (`services/contas.py::exportar`):

```json
{
  "formato": "bau-das-lendas/meus-dados@1",
  "exportado_em": "2026-12-04T23:10:00+00:00",
  "observacao": "…",
  "conta": {"id_interno": "…", "nome": "…", "email": "…", "criada_em": "…"},
  "cartas": [{"numero": 7, "lenda_id": "…", "nome": "…", "conquistada_em": "…"}],
  "sorteios": [{"data": "…", "lenda_id": "…", "lenda_nome": "…", "lenda_numero": 7, "raridade": "comum"}],
  "sessoes_ativas": [{"expira_em": "…"}],
  "pedidos_de_recuperacao_de_senha": [{"criado_em": "…", "expira_em": "…", "usado_ou_invalidado_em": "…"}]
}
```

Fora do arquivo: hash da senha, cookies/JWT, ids de sessão, tokens e resumos de recuperação, o
código do QR da conta (credencial de sorteio) e as chaves de idempotência dos sorteios.

### Exclusão

`POST /api/account/delete` com senha atual e `confirm_loss: true` (caixa "Entendo que vou perder
minha coleção" na tela; a exportação é oferecida antes, sem ser obrigatória). Numa transação:
trava a conta, apaga `password_resets`, `auth_sessions`, `draw_requests`, `user_cards` e por fim
`users`. Catálogo e outras contas intactos. Falha no meio → nada é apagado (testado). Depois:
cookie apagado, tela limpa, login/cookies antigos/links de recuperação antigos não funcionam, e
o e-mail fica livre para um cadastro novo do zero.

**Concorrência:** sorteio, login e troca de senha travam a mesma linha da conta. Um baú aberto
durante a exclusão recebe 401 e não grava nada; um login durante a exclusão recebe 401 e não
cria sessão (testado em PostgreSQL: nenhum registro órfão em nenhuma tabela).

### Proteção de ações sensíveis

Trocar senha, exportar e excluir pedem a **senha atual** no corpo do `POST` (nunca na URL, nunca
guardada no navegador; os campos usam `autocomplete="current-password"`/`"new-password"`). As
confirmações contam num limite próprio por conta (`SENSITIVE_ACTION_LIMIT`, padrão 5 em 15 min).
"Sair de todos" não pede senha (só reduz acesso).

### Política de senha

A mesma do cadastro: 10 a 128 caracteres, Argon2id (`pwdlib`). A nova precisa ser diferente da
atual. **Divergência registrada:** o OWASP (Authentication Cheat Sheet, citando NIST 800-63B)
considera fraco um mínimo abaixo de 15 sem MFA; o projeto manteve 10 por decisão anterior. Não
há verificação contra senhas vazadas (exigiria serviço externo ou lista grande).

### Ordem das travas (correção de 04/12/2026, após a revisão do commit `de7c839`)

**Falha encontrada pela revisão:** `concluir_recuperacao` primeiro consumia o pedido
(`UPDATE password_resets`, travando essa linha) e **depois** travava a conta; a troca de senha
travava a conta e **depois** atualizava os pedidos. Uma esperava a outra em ordem invertida, e o
PostgreSQL abortava uma delas com impasse (`40P01 deadlock_detected`), que a API mostrava como
503 "Banco indisponível". Não havia invasão de conta nem desvio da cota: era falha temporária
do fluxo. Reproduzida aqui com o código revisado (3 `deadlock detected` no log do PostgreSQL:
troca de senha, emissão de outro link e exclusão, cada uma travando a conta antes da recuperação).

**Regra agora: CONTA PRIMEIRO, sempre.** Nenhuma operação modifica `auth_sessions` ou
`password_resets` de uma conta para depois esperar a trava dessa conta.

| Operação | Ordem |
| --- | --- |
| Concluir recuperação | lê (sem trava) de que conta é o pedido → **trava a conta** → consome o pedido com `UPDATE … WHERE used_at IS NULL AND expires_at > agora AND user_id = conta` (reconfere validade, dono e uso **depois** da espera) → senha, sessões, outros pedidos |
| Trocar senha / emitir link / excluir / login / sorteio | **trava a conta** → demais tabelas |
| Sair de todos os aparelhos | agora também **trava a conta** antes de apagar as sessões (antes apagava direto e podia cruzar com uma troca de senha apagando as mesmas linhas) |
| Sair (só este aparelho); descartar link não enviado | uma única linha, nenhuma outra trava: não formam ciclo |
| Limpeza (`app.limpeza`) | nunca espera: `FOR UPDATE SKIP LOCKED` pula linhas em uso (ficam para a próxima execução) |

Uso único, revogação das sessões, invalidação dos outros links e a coleção continuam iguais.
Nenhuma exceção foi escondida: um erro de banco continua virando 503.

**Testes de regressão (PostgreSQL, coordenação determinística):** um gancho de evento do
SQLAlchemy só **observa** as consultas e segura a primeira operação logo depois de ela travar a
conta. O teste confere no `pg_stat_activity` que a segunda está esperando a trava e então libera
a primeira. Cada par roda nas duas ordens: recuperação × troca de senha, × emissão de outro link,
× exclusão da conta, duas conclusões do mesmo link, e a limpeza com uma linha em uso. Com o
código anterior, 4 desses testes falham: três com 503 por impasse e a limpeza presa na trava.
Com a correção, os 8 passam (`backend/tests/test_contas.py`, seção "ordem das travas").

## Limites (memória do processo, como os do login)

| Variável | Padrão | O que conta |
| --- | --- | --- |
| `RESET_WINDOW_SECONDS` | 3600 | janela dos três abaixo |
| `RESET_REQUEST_IP_LIMIT` | 10 | pedidos de recuperação por IP |
| `RESET_REQUEST_EMAIL_LIMIT` | 3 | pedidos por e-mail (exista ou não a conta) |
| `RESET_CONFIRM_IP_LIMIT` | 20 | tentativas de usar um link, por IP |
| `SENSITIVE_WINDOW_SECONDS` | 900 | janela abaixo |
| `SENSITIVE_ACTION_LIMIT` | 5 | confirmações de senha (troca/exportação/exclusão) por conta |

O IP vem da política corrigida na etapa 7 (`python -m app.servidor` + `TRUSTED_PROXIES`).
Bloqueio = `429` + `Retry-After`; a conta nunca é travada por pedidos de recuperação.

## E-mail

Interface única `enviar(para, assunto, texto)` em `backend/app/services/email.py`:

| `EMAIL_BACKEND` | Uso | Comportamento |
| --- | --- | --- |
| omitido | — | `local` fora de produção; `none` em produção |
| `local` | desenvolvimento/testes | grava um `.eml` por mensagem em `EMAIL_OUTBOX_DIR` (padrão `backend/var/caixa-de-saida/`): pasta `0700`, arquivos `0600`, ignorada pelo Git, fora de `public/`/`dist/` (a configuração recusa esses lugares) e não servida pelo site. **Recusado em produção.** Nada é entregue a ninguém. |
| `smtp` | produção | TLS obrigatório (`SMTP_SECURITY=starttls`, porta 587, ou `tls`, porta 465), certificado verificado (TLS ≥ 1.2, nunca desligado), `SMTP_TIMEOUT_SECONDS`, autenticação obrigatória em produção. Sem STARTTLS = erro (nunca texto puro). |
| `none` | — | recuperação indisponível (503 uniforme); avisos de troca não são enviados |

### Consultar e limpar a caixa local (desenvolvimento)

```bash
ls -l backend/var/caixa-de-saida/                     # um .eml por mensagem, do mais antigo ao mais novo
backend/.venv/bin/python -c "import email,email.policy,sys; m=email.message_from_binary_file(open(sys.argv[1],'rb'),policy=email.policy.default); print(m['To'], m['Subject'], m.get_content(), sep='\n')" backend/var/caixa-de-saida/ARQUIVO.eml
rm backend/var/caixa-de-saida/*.eml                   # limpar
```

Os `.eml` contêm links de recuperação válidos por 30 minutos: não os compartilhe. O conteúdo
não vai para o log da API.

### Configurar SMTP depois (exemplo fictício, sem credenciais reais)

```dotenv
APP_ENV=production
PUBLIC_ORIGIN=https://bau.exemplo
EMAIL_BACKEND=smtp
EMAIL_FROM=Baú das Lendas <nao-responda@bau.exemplo>
SMTP_HOST=smtp.provedor.exemplo
SMTP_PORT=587
SMTP_SECURITY=starttls
SMTP_USERNAME=usuario-do-provedor
SMTP_PASSWORD=senha-ou-chave-do-provedor
SMTP_TIMEOUT_SECONDS=10
# SMTP_CA_FILE=/caminho/ca.pem   # só se o provedor usar uma CA própria
```

Antes de ligar: domínio com SPF/DKIM/DMARC configurados no provedor; teste com um endereço seu.
O envio foi testado **apenas** contra um servidor SMTP falso local (`backend/tests/test_email.py`:
STARTTLS e TLS direto com certificado gerado na hora, certificado não confiável recusado,
servidor sem STARTTLS recusado sem enviar a senha, credencial errada, timeout, recuperação de
ponta a ponta). Nenhuma mensagem foi enviada a pessoas.

## Limpeza (`python -m app.limpeza`)

Na pasta `backend`, no servidor (não existe rota HTTP):

```bash
.venv/bin/python -m app.limpeza --simular   # só conta
.venv/bin/python -m app.limpeza             # apaga e mostra quantos
```

- Apaga sessões com `expires_at` vencido (válidas ficam; revogadas já são apagadas na hora).
- Apaga pedidos de recuperação usados/invalidados ou expirados há mais de `--reter-horas`
  (padrão 24; pedidos válidos ficam).
- **Nunca** toca `users`, `user_cards` ou `draw_requests` (cota diária e idempotência).
- Imprime só contagens. Sugestão em produção: agendar uma vez por dia (cron/systemd timer).

## Retenção (o que o código faz hoje)

| Dado | Quanto tempo |
| --- | --- |
| Conta, cartas, sorteios | enquanto a conta existir; apagados na exclusão |
| Sessão | até expirar (`SESSION_MINUTES`, padrão 120) ou ser revogada; vencidas saem na limpeza |
| Pedido de recuperação | válido por 30 min; encerrado sai na limpeza após 24 h |
| Contadores de limite (IP/e-mail) | memória do processo, até a janela vencer ou a API reiniciar |
| Log de acesso do Uvicorn (IP, horário, método, caminho, status) | arquivo `backend/logs/api-local.log` no uso local; **sem rotação automática** — prazo a definir em produção |
| Caixa local de e-mails | até você apagar (só desenvolvimento) |
| Backups do banco | fora do código: definir antes de publicar |

## Aviso de privacidade (`public/privacidade.html`)

Página estática, sem scripts, ligada no login, cadastro, "Esqueci minha senha" e Minha conta.
Descreve o comportamento observado no código: dados e finalidades, cookie `bau_session` (2 h
por padrão), câmera processada **no aparelho** (só o código lido no QR vai ao servidor),
sensores de inclinação só locais, e-mails, exportação, exclusão e limites (backups, logs,
serviço de e-mail). **Não** declara conformidade jurídica e **não** tem caixa de consentimento.

**Você precisa preencher antes de publicar** (marcados como `[A preencher]` na página):

1. identidade do responsável (nome/razão social) e contato de privacidade; encarregado (DPO), se houver;
2. base legal de cada tratamento;
3. hospedagem (provedor/país) e provedor de e-mail;
4. prazos de retenção de backups e logs;
5. como exercer direitos da LGPD que não estão na tela (ex.: correção de e-mail/nome, hoje sem tela).

## Fontes locais

Ver [FONTES-LOCAIS.md](FONTES-LOCAIS.md). Nenhuma página usada (entrada, casa, cartas, câmera,
privacidade) chama Google Fonts; a CSP agora é `font-src 'self'` e `style-src 'self' 'unsafe-inline'`.

## Banco

Nova tabela `password_resets` (revisão Alembic **0002**, `backend/alembic/versions/0002_contas_privacidade.py`;
SQL equivalente `database/04_contas_privacidade.sql`). As tabelas da 0001 não mudam. A API
recusa ficar "saudável" (`/api/health` = 503 com a instrução) enquanto o banco não estiver na
0002. Passo a passo: [database/README.md](../database/README.md).

## Roteiro manual (uso local)

1. Aplique `database/04_contas_privacidade.sql` no pgAdmin (após backup) e rode `03_validacao.sql`.
2. `bash scripts/iniciar-local.sh` → <http://localhost:5175>.
3. Crie uma conta de teste (`@example.com`), abra o baú uma vez.
4. Entre com a mesma conta em outra janela anônima.
5. Minha conta › Alterar senha → a outra janela, ao abrir o Álbum ou voltar à aba após 30 s, volta para "Entrar".
6. Entrar › Esqueci minha senha → veja o `.eml` em `backend/var/caixa-de-saida/` → abra o link → nova senha.
7. Minha conta › Baixar meus dados → confira o JSON.
8. Minha conta › Excluir minha conta (só na conta de teste!).
9. `backend/.venv/bin/python -m app.limpeza --simular`.

## Referências consultadas (04/12/2026)

- OWASP Forgot Password Cheat Sheet — resposta e tempo uniformes (processamento assíncrono),
  limites, token CSPRNG de uso único com validade e guardado com segurança, não confiar em
  `Host`, HTTPS, não entrar automaticamente, invalidar sessões/links, aviso por e-mail, sem
  perguntas de segurança. Recomenda `Referrer-Policy: no-referrer` na página de redefinição:
  aqui o token está no fragmento (nunca enviado no `Referer`) e é removido do endereço antes de
  qualquer requisição; a página não carrega recursos externos.
- OWASP Authentication Cheat Sheet — senha atual para mudanças sensíveis, mensagens genéricas,
  comprimento (ver "Política de senha").
- OWASP Session Management Cheat Sheet — invalidação no servidor, revogar todas as sessões,
  atributos do cookie, nova sessão a cada login. O cookie não usa o prefixo `__Host-` porque
  o caminho é `/api` (o prefixo exige `Path=/`); fica como possível melhoria.
- nginx `ngx_http_limit_req_module` — ver o exemplo em [SEGURANCA.md](SEGURANCA.md#produção-hospedagem-ainda-não-escolhida-exemplos-com-valores-fictícios-não-instalados).

## Limitações e pendências desta etapa

- E-mail real **não configurado** (só caixa local e SMTP falso testados).
- Aviso de privacidade com dados administrativos pendentes (lista acima).
- Não há tela para trocar e-mail ou nome, nem lista de sessões por aparelho (só "sair de todos").
- Limites em memória de um processo (mesma limitação da etapa 7).
- Fora desta etapa (registradas, não implementadas): deploy/HTTPS, Redis ou outro armazenamento
  compartilhado de limites, separação da role de migração e da role da aplicação, modo de
  sorteios ilimitados para testes (ADIADO; *atualização de 05/12/2026:* feito como
  [modo de apresentação](MODO-APRESENTACAO.md), sem conta e sem dados pessoais, num build
  separado; as contas e a cota diária do servidor não mudaram).
