# Baú das Lendas — uso local sem Docker (Windows PowerShell).
# Ordem: confere pré-requisitos → inicia a API (python -m app.servidor = uvicorn sem interpretar X-Forwarded-For, sem --reload) → espera /api/health
# → `npm start` (build novo obrigatório + vite preview em http://localhost:5175).
# Ctrl+C encerra o site; a API iniciada por este script é encerrada em seguida.
#
# Não cria nem altera backend\.env, não instala pacotes, não apaga dados e não mexe no
# serviço PostgreSQL (ele precisa já estar ativo). Uso, na raiz do projeto:
#   powershell -ExecutionPolicy Bypass -File scripts\iniciar-local.ps1
# Porta da API configurável: $env:BAU_API_PORT = 8001 antes de executar.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

$apiPort = if ($env:BAU_API_PORT) { [int]$env:BAU_API_PORT } else { 8000 }
$py = 'backend\.venv\Scripts\python.exe'
function Falha($msg) { Write-Error "ERRO: $msg"; exit 1 }
function PortaOcupada($porta) {
  try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', $porta); $c.Close(); return $true } catch { return $false }
}

if (-not (Test-Path $py)) { Falha 'backend\.venv não encontrado. Faça a preparação única descrita no README.' }
if (-not (Test-Path 'backend\.env')) { Falha 'backend\.env não encontrado. Copie backend\.env.example e preencha (preparação única).' }
if (-not (Test-Path 'node_modules')) { Falha "node_modules não encontrado. Rode 'npm ci' uma vez (preparação única)." }
if (PortaOcupada $apiPort) { Falha "a porta $apiPort já está em uso. Encerre o processo que a usa ou defina BAU_API_PORT." }
if (PortaOcupada 5175) { Falha 'a porta 5175 já está em uso. Encerre o processo que a usa (o site precisa dessa porta para login/CSRF).' }

# Ambiente: uso local por HTTP = desenvolvimento, só se backend\.env (e o terminal) não declararem
# APP_ENV; um APP_ENV declarado é respeitado (só verifica se a chave existe, sem ler valores).
if (-not $env:APP_ENV -and -not (Select-String -Path 'backend\.env' -Pattern '^\s*APP_ENV\s*=' -Quiet)) {
  $env:APP_ENV = 'development'
  Write-Host 'APP_ENV não declarado: usando APP_ENV=development (uso local por HTTP).'
}

New-Item -ItemType Directory -Force 'backend\logs' | Out-Null
$log = 'backend\logs\api-local.log'
Write-Host "Iniciando a API em http://127.0.0.1:$apiPort (log: $log)…"
$api = Start-Process -FilePath (Resolve-Path $py) -WorkingDirectory 'backend' -NoNewWindow -PassThru `
  -ArgumentList '-m', 'app.servidor', '--host', '127.0.0.1', '--port', "$apiPort" `
  -RedirectStandardOutput $log -RedirectStandardError 'backend\logs\api-local-erros.log'
try {
  $saudavel = $false
  for ($i = 0; $i -lt 40 -and -not $saudavel; $i++) {
    if ($api.HasExited) { Falha "a API encerrou ao iniciar. Veja backend\logs (banco ativo? DATABASE_URL correta?)." }
    try { $saudavel = (Invoke-WebRequest -UseBasicParsing "http://127.0.0.1:$apiPort/api/health" -TimeoutSec 2).StatusCode -eq 200 } catch { Start-Sleep -Milliseconds 500 }
  }
  # 503 = banco na revisão antiga (aplique database/04_contas_privacidade.sql) ou indisponível; o log traz o motivo.
  if (-not $saudavel) { Falha 'a API não respondeu em /api/health. Veja backend\logs (o PostgreSQL está ativo? O banco foi atualizado com database/04_contas_privacidade.sql?).' }
  Write-Host "API saudável: http://127.0.0.1:$apiPort/api/health"
  Write-Host 'Gerando o build e servindo dist\ em http://localhost:5175 (Ctrl+C para encerrar)…'
  $env:BAU_API_PORT = "$apiPort"
  npm start
} finally {
  if ($api -and -not $api.HasExited) { Stop-Process -Id $api.Id -Force; Write-Host 'API encerrada.' }
}
