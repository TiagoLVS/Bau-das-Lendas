#!/usr/bin/env bash
# Baú das Lendas — uso local sem Docker (Linux/Kubuntu).
# Ordem: confere pré-requisitos → inicia a API (python -m app.servidor, sem --reload) → espera /api/health
# → `npm start` (build novo obrigatório + vite preview em http://localhost:5175).
# Ctrl+C encerra o site e a API iniciados por este script.
#
# Não cria nem altera backend/.env, não instala pacotes, não apaga dados e não mexe no
# serviço PostgreSQL (ele precisa já estar ativo). Uso, na raiz do projeto:
#   bash scripts/iniciar-local.sh
# Porta da API configurável: BAU_API_PORT=8001 bash scripts/iniciar-local.sh
set -euo pipefail
cd "$(dirname "$0")/.."

API_PORT="${BAU_API_PORT:-8000}"
PY=backend/.venv/bin/python
falha() { echo "ERRO: $*" >&2; exit 1; }

[ -x "$PY" ] || falha "backend/.venv não encontrado. Faça a preparação única descrita no README (python3 -m venv backend/.venv ...)."
[ -f backend/.env ] || falha "backend/.env não encontrado. Copie backend/.env.example e preencha (preparação única)."
[ -d node_modules ] || falha "node_modules não encontrado. Rode 'npm ci' uma vez (preparação única)."
porta_ocupada() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null && exec 3>&- 3<&-; }
porta_ocupada "$API_PORT" && falha "a porta $API_PORT já está em uso. Encerre o processo que a usa ou defina BAU_API_PORT."
porta_ocupada 5175 && falha "a porta 5175 já está em uso. Encerre o processo que a usa (o site precisa dessa porta para login/CSRF)."

# Ambiente: uso local por HTTP = desenvolvimento. Só é escolhido aqui se o backend/.env (e o
# ambiente do terminal) não declararem APP_ENV; um APP_ENV declarado é respeitado (o script só
# verifica se a chave existe; não lê nem mostra valores).
if [ -z "${APP_ENV:-}" ] && ! grep -qE '^[[:space:]]*APP_ENV[[:space:]]*=' backend/.env; then
  export APP_ENV=development
  echo "APP_ENV não declarado: usando APP_ENV=development (uso local por HTTP)."
fi

mkdir -p backend/logs
API_LOG=backend/logs/api-local.log
echo "Iniciando a API em http://127.0.0.1:$API_PORT (log: $API_LOG)…"
# python -m app.servidor = uvicorn SEM interpretar X-Forwarded-For (proxy_headers=False): a API
# decide a origem do IP com TRUSTED_PROXIES. Não troque por `uvicorn app.main:app` puro.
( cd backend && exec .venv/bin/python -m app.servidor --host 127.0.0.1 --port "$API_PORT" ) >"$API_LOG" 2>&1 &
API_PID=$!
encerrar() { kill "$API_PID" 2>/dev/null && wait "$API_PID" 2>/dev/null; echo "API encerrada."; }
trap encerrar EXIT INT TERM

for _ in $(seq 1 40); do
  if "$PY" -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:$API_PORT/api/health', timeout=2).status == 200 else 1)" 2>/dev/null; then
    echo "API saudável: http://127.0.0.1:$API_PORT/api/health"; break
  fi
  kill -0 "$API_PID" 2>/dev/null || falha "a API encerrou ao iniciar. Veja $API_LOG (banco ativo? DATABASE_URL correta?)."
  sleep 0.5
done
# Banco na revisão antiga (ex.: sem database/04_contas_privacidade.sql): a API responde 503 com a instrução.
DETALHE=$("$PY" -c "import json,urllib.request,urllib.error
try: urllib.request.urlopen('http://127.0.0.1:$API_PORT/api/health', timeout=2)
except urllib.error.HTTPError as e: print(json.load(e).get('detail', ''))
except Exception: print('sem resposta')" 2>/dev/null || echo "sem resposta")
[ -z "$DETALHE" ] || falha "a API não ficou saudável: $DETALHE Veja $API_LOG (o PostgreSQL está ativo?)."

echo "Gerando o build e servindo dist/ em http://localhost:5175 (Ctrl+C para encerrar tudo)…"
BAU_API_PORT="$API_PORT" npm start
