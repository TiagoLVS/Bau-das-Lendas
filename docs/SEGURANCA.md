# Segurança — revisão de 30/11/2026

Revisão do código local (base `main` 89485a0 + alterações locais). Não foi teste de invasão;
o `backend/.env` não foi lido.

## O que já está protegido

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

## Corrigido nesta revisão

1. **Quadros da casa montavam HTML com campos do catálogo sem escape** (`public/casa/js/cartas.js`):
   nome, local, número, id e imagem agora são escapados, e imagens só aceitam caminhos locais.
   Verificado: com um nome `<img src=x onerror=…>` nada é executado e o texto aparece literal.
   O risco era baixo (o catálogo vem do seu servidor), mas um dado errado no banco poderia
   executar código no site.
2. **`npm run dev` ficava exposto na rede** (todas as interfaces e qualquer `Host`): numa rede
   Wi-Fi pública, outras pessoas alcançavam o site de desenvolvimento. Agora escuta só em
   `localhost`; para testar no celular pela rede ou túnel: `BAU_DEV_EXPOR=1 npm run dev`.
   O uso normal (`npm start`) já era só `localhost`.

## O que falta (por prioridade)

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
