// Regressão do limite por IP com HTTP REAL: cliente → proxy do Vite (build servido, vite preview)
// → Uvicorn → FastAPI. Banco SQLite descartável, portas livres, credenciais fictícias.
// Cada cenário sobe a API com a sua configuração (limites baixos SÓ aqui) e derruba ao final.
//
// Uso (depois de `npm run build`):
//   BAU_PYTHON=/caminho/venv/bin/python node tests/proxy-ip-http.mjs
//   BAU_API_COMANDO=antigo ...   usa a inicialização anterior (uvicorn sem --no-proxy-headers e
//                                Vite sem normalizar cabeçalhos) para mostrar que o teste detecta a falha.
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, existsSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import http from 'node:http'
import net from 'node:net'

const raiz = resolve(import.meta.dirname, '..')
const python = process.env.BAU_PYTHON || ['backend/.venv/bin/python', 'backend/.venv/Scripts/python.exe'].map(p => join(raiz, p)).find(existsSync)
if (!python) { console.error('Defina BAU_PYTHON (Python com as dependências do backend).'); process.exit(2) }
if (!existsSync(join(raiz, 'dist/index.html'))) { console.error('Rode `npm run build` antes.'); process.exit(2) }
const ANTIGO = process.env.BAU_API_COMANDO === 'antigo'
const temp = mkdtempSync(join(tmpdir(), 'bau-proxy-ip-'))
const processos = new Set()
const resultados = [], falhas = []
const ok = m => { resultados.push(m); console.log('ok -', m) }

function portaLivre() {
  return new Promise((res, rej) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)) }); s.on('error', rej) })
}
function iniciar(cmd, args, env, cwd) {
  const p = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  let saida = ''; p.stdout.on('data', d => { saida += d }); p.stderr.on('data', d => { saida += d })
  p.saida = () => saida
  processos.add(p); p.on('exit', () => processos.delete(p))
  return p
}
async function parar(p) {
  if (!p || p.exitCode !== null) return
  p.kill('SIGTERM')
  await Promise.race([new Promise(r => p.once('exit', r)), new Promise(r => setTimeout(r, 4000))])
  if (p.exitCode === null) p.kill('SIGKILL')
}
async function esperar(url, proc, ms = 20000) {
  const fim = Date.now() + ms
  while (Date.now() < fim) {
    if (proc.exitCode !== null) throw Error(`processo encerrou: ${proc.saida().slice(-800)}`)
    try { const r = await pedir(url, { method: 'GET' }); if (r.status === 200) return } catch {}
    await new Promise(r => setTimeout(r, 200))
  }
  throw Error(`não respondeu: ${url}\n${proc.saida().slice(-800)}`)
}

// Requisição HTTP crua (permite cabeçalhos repetidos e endereço de origem local escolhido).
function pedir(url, { method = 'POST', headers = {}, corpo = null, localAddress } = {}) {
  return new Promise((res, rej) => {
    const u = new URL(url)
    const dados = corpo ? JSON.stringify(corpo) : null
    const req = http.request({ hostname: u.hostname, port: u.port, path: u.pathname, method, localAddress,
      headers: { ...(dados ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(dados) } : {}), ...headers } }, r => {
      let b = ''; r.on('data', d => { b += d }); r.on('end', () => {
        let json = null; try { json = JSON.parse(b) } catch {}
        res({ status: r.statusCode, headers: r.headers, json, texto: b })
      })
    })
    req.on('error', rej)
    if (dados) req.write(dados)
    req.end()
  })
}

let contador = 0
const novaConta = () => ({ username: 'Teste Proxy', email: `proxy-${process.pid}-${++contador}@example.com`, password: 'senha-de-teste-123' })

// Sobe API + proxy do Vite para um cenário e devolve funções de acesso.
async function ambiente(nome, extraEnv = {}, { hostVite = 'localhost' } = {}) {
  const apiPort = await portaLivre(), sitePort = await portaLivre()
  const banco = join(temp, `${nome}.db`)
  const origemSite = `http://${hostVite === '127.0.0.1' ? '127.0.0.1' : 'localhost'}:${sitePort}`
  const env = { DATABASE_URL: `sqlite:///${banco}`, JWT_SECRET: 'segredo-ficticio-de-teste-' + 'z'.repeat(40), APP_ENV: 'development',
    COOKIE_SECURE: 'false', ALLOWED_ORIGINS: JSON.stringify([origemSite, `http://127.0.0.1:${apiPort}`]),
    TRUSTED_PROXIES: '[]', LOGIN_IP_LIMIT: '1000', LOGIN_EMAIL_LIMIT: '1000', REGISTER_IP_LIMIT: '1000', ...extraEnv }
  const backend = join(raiz, 'backend')
  execFileSync(python, ['-m', 'alembic', 'upgrade', 'head'], { cwd: backend, env: { ...process.env, ...env }, stdio: 'ignore' })
  execFileSync(python, ['-m', 'app.services.catalog'], { cwd: backend, env: { ...process.env, ...env }, stdio: 'ignore' })
  // Comando da API: o atual é o mesmo dos inicializadores (python -m app.servidor).
  const api = ANTIGO
    ? iniciar(python, ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', String(apiPort)], env, backend)
    : iniciar(python, ['-m', 'app.servidor', '--host', '127.0.0.1', '--port', String(apiPort)], env, backend)
  await esperar(`http://127.0.0.1:${apiPort}/api/health`, api)
  const viteEnv = { BAU_API_PORT: String(apiPort), ...(ANTIGO ? { BAU_PROXY_SEM_NORMALIZAR: '1' } : {}) }
  const vite = iniciar(process.execPath, [join(raiz, 'node_modules/vite/bin/vite.js'), 'preview', '--host', hostVite, '--port', String(sitePort), '--strictPort'], viteEnv, raiz)
  await esperar(`${origemSite}/api/health`, vite)
  const headersBase = origem => ({ Origin: origem, 'X-Bau-Request': '1' })
  return {
    viaProxy: (caminho, corpo, headers = {}, opcoes = {}) => pedir(`${origemSite}${caminho}`, { corpo, headers: { ...headersBase(origemSite), ...headers }, ...opcoes }),
    direto: (caminho, corpo, headers = {}) => pedir(`http://127.0.0.1:${apiPort}${caminho}`, { corpo, headers: { ...headersBase(`http://127.0.0.1:${apiPort}`), ...headers } }),
    encerrar: async () => { await parar(vite); await parar(api) },
  }
}

async function cenario(nome, fn) {
  try { await fn(); } catch (erro) {
    const obtido = erro.actual !== undefined ? ` — obtido ${JSON.stringify(erro.actual)}, esperado ${JSON.stringify(erro.expected)}` : ''
    falhas.push(`${nome}: ${erro.message.split('\n')[0]}${obtido}`); console.log('FALHOU -', nome + obtido)
  }
}
const codigos = rs => rs.map(r => r.status)

try {
  // 1. Cadastro pelo proxy com cabeçalhos falsos variando: o 3º precisa ser 429.
  await cenario('cadastro pelo proxy com X-Forwarded-For falso', async () => {
    const amb = await ambiente('cadastro-proxy', { REGISTER_IP_LIMIT: '2' })
    try {
      const falsos = [{ 'X-Forwarded-For': '203.0.113.1' }, { 'X-Forwarded-For': '203.0.113.2', 'X-Real-IP': '203.0.113.2' },
        { 'X-Forwarded-For': '198.51.100.3, 203.0.113.3', Forwarded: 'for=203.0.113.3' }]
      const rs = []
      for (const h of falsos) rs.push(await amb.viaProxy('/api/auth/register', novaConta(), h))
      assert.deepEqual(codigos(rs), [201, 201, 429], 'cabeçalhos falsos não podem renovar o limite')
      assert.match(rs[2].headers['retry-after'] || '', /^\d+$/)
      ok(`cadastro pelo proxy, X-Forwarded-For/X-Real-IP/Forwarded falsos diferentes: ${codigos(rs).join(', ')} (Retry-After ${rs[2].headers['retry-after']} s)`)
    } finally { await amb.encerrar() }
  })

  // 2. Acesso direto à API (sem o Vite), mesma coisa.
  await cenario('cadastro direto na API', async () => {
    const amb = await ambiente('cadastro-direto', { REGISTER_IP_LIMIT: '2' })
    try {
      const rs = []
      for (const ip of ['203.0.113.10', '203.0.113.11', '203.0.113.12']) rs.push(await amb.direto('/api/auth/register', novaConta(), { 'X-Forwarded-For': ip }))
      assert.deepEqual(codigos(rs), [201, 201, 429])
      ok(`cadastro direto na API com X-Forwarded-For falso: ${codigos(rs).join(', ')}`)
    } finally { await amb.encerrar() }
  })

  // 3. Login: limite por IP isolado (por e-mail alto) e limite por e-mail isolado (por IP alto).
  await cenario('login por IP', async () => {
    const amb = await ambiente('login-ip', { LOGIN_IP_LIMIT: '2' })
    try {
      const rs = []
      for (let i = 0; i < 3; i++) rs.push(await amb.viaProxy('/api/auth/login', { email: `x${i}@example.com`, password: 'senha-errada-123' }, { 'X-Forwarded-For': `203.0.113.${20 + i}` }))
      assert.deepEqual(codigos(rs), [401, 401, 429])
      ok(`login pelo proxy, e-mails e IPs falsos diferentes (só o limite por IP baixo): ${codigos(rs).join(', ')}`)
    } finally { await amb.encerrar() }
  })
  await cenario('login por e-mail', async () => {
    const amb = await ambiente('login-email', { LOGIN_EMAIL_LIMIT: '2' })
    try {
      const rs = []
      for (let i = 0; i < 3; i++) rs.push(await amb.viaProxy('/api/auth/login', { email: 'alvo@example.com', password: 'senha-errada-123' }, { 'X-Forwarded-For': `203.0.113.${30 + i}` }))
      const outro = await amb.viaProxy('/api/auth/login', { email: 'outro@example.com', password: 'senha-errada-123' })
      assert.deepEqual([...codigos(rs), outro.status], [401, 401, 429, 401], 'só o e-mail alvo fica bloqueado')
      ok(`login pelo proxy, mesmo e-mail (só o limite por e-mail baixo): ${codigos(rs).join(', ')}; outro e-mail segue 401`)
    } finally { await amb.encerrar() }
  })

  // 4. Sessão, cookies, CSRF e X-Forwarded-Proto pelo proxy (comportamento preservado).
  await cenario('sessão pelo proxy', async () => {
    const amb = await ambiente('sessao')
    try {
      const conta = novaConta()
      const reg = await amb.viaProxy('/api/auth/register', conta, { 'X-Forwarded-Proto': 'https' })
      assert.equal(reg.status, 201)
      const cookie = reg.headers['set-cookie'][0]
      assert.match(cookie, /HttpOnly/i); assert.match(cookie, /Path=\/api/i); assert.doesNotMatch(cookie, /;\s*Secure/i, 'X-Forwarded-Proto do cliente não muda o cookie local')
      const valor = cookie.split(';')[0]
      assert.equal((await amb.viaProxy('/api/auth/me', null, { Cookie: valor }, { method: 'GET' })).status, 200)
      assert.equal((await amb.viaProxy('/api/auth/logout', null, { Cookie: valor })).status, 204)
      assert.equal((await amb.viaProxy('/api/auth/me', null, { Cookie: valor }, { method: 'GET' })).status, 401)
      assert.equal((await amb.viaProxy('/api/auth/login', conta, { Origin: 'https://evil.example' })).status, 403, 'CSRF/origem preservados')
      ok('pelo proxy: cadastro, cookie HttpOnly Path=/api (sem Secure mesmo com X-Forwarded-Proto: https), /me, logout revoga, CSRF 403')
    } finally { await amb.encerrar() }
  })

  // 5. Proxy explicitamente confiável: clientes diferentes com contadores independentes; valores
  //    falsos à esquerda descartados; cadeias, IPv6, IPv4 mapeado e malformados.
  await cenario('proxy confiável', async () => {
    const amb = await ambiente('confiavel', { REGISTER_IP_LIMIT: '2', TRUSTED_PROXIES: '["127.0.0.1","::1"]' }, { hostVite: '127.0.0.1' })
    try {
      const deA = (h = {}) => amb.viaProxy('/api/auth/register', novaConta(), h, { localAddress: '127.0.0.2' })
      const deB = (h = {}) => amb.viaProxy('/api/auth/register', novaConta(), h, { localAddress: '127.0.0.3' })
      const a = [await deA({ 'X-Forwarded-For': '203.0.113.50' }), await deA({ 'X-Forwarded-For': '203.0.113.51' })]
      const b = [await deB(), await deB({ 'X-Forwarded-For': '6.6.6.6, 127.0.0.2' })]
      const a3 = await deA({ 'X-Forwarded-For': '203.0.113.52' })
      assert.deepEqual([...codigos(a), ...codigos(b), a3.status], [201, 201, 201, 201, 429], 'A e B independentes; A bloqueado no 3º')
      ok('proxy confiável (Vite em 127.0.0.1, TRUSTED_PROXIES=127.0.0.1/::1): clientes 127.0.0.2 e 127.0.0.3 com contadores separados; valores falsos do cliente descartados pelo proxy')
      // Cadeia direta de um proxy confiável: o valor falso à esquerda não importa; formas equivalentes contam juntas.
      const cadeia = async xff => (await amb.direto('/api/auth/register', novaConta(), { 'X-Forwarded-For': xff })).status
      const c = [await cadeia('1.1.1.1, 198.51.100.7'), await cadeia('9.9.9.9, ::ffff:198.51.100.7'), await cadeia('2.2.2.2, 198.51.100.7')]
      assert.deepEqual(c, [201, 201, 429], 'mesmo cliente (IPv4 e IPv4 mapeado em IPv6) com valores falsos à esquerda')
      const v6 = [await cadeia('2001:db8::1'), await cadeia('2001:0db8:0:0:0:0:0:1'), await cadeia('2001:DB8::1')]
      assert.deepEqual(v6, [201, 201, 429], 'representações equivalentes de IPv6 = mesma chave')
      ok(`cadeia de proxy confiável: valores falsos à esquerda ignorados; 198.51.100.7 = ::ffff:198.51.100.7 → ${c.join(', ')}; 2001:db8::1 em 3 grafias → ${v6.join(', ')}`)
      // Malformados, vazios e repetidos: sem 500 e sem chave escolhida pelo atacante.
      const estranhos = ['lixo', '', ' , ,', '300.1.1.1', '[2001:db8::9]:443', '198.51.100.9:8080', 'a'.repeat(4000), 'unknown, 198.51.100.8']
      const st = []
      for (const x of estranhos) st.push((await amb.direto('/api/auth/login', { email: 'z@example.com', password: 'senha-errada-123' }, { 'X-Forwarded-For': x })).status)
      assert.ok(st.every(s => s === 401 || s === 429), `sem erro 500: ${st}`)
      ok(`cabeçalhos malformados/vazios/porta/enormes: ${st.join(', ')} (nenhum 500)`)
      // Cabeçalho repetido (duas linhas): lido como uma cadeia só, na ordem recebida.
      const rep = [await cadeia(['5.5.5.5', '198.51.100.20']), await cadeia(['7.7.7.7', '198.51.100.20']), await cadeia('198.51.100.20')]
      assert.deepEqual(rep, [201, 201, 429], 'X-Forwarded-For repetido = mesma cadeia')
      ok(`X-Forwarded-For em duas linhas tratado como uma cadeia: ${rep.join(', ')}`)
    } finally { await amb.encerrar() }
  })
} finally {
  for (const p of [...processos]) await parar(p)
  rmSync(temp, { recursive: true, force: true })
}
if (falhas.length) {
  console.log(`\n${falhas.length} cenário(s) FALHARAM${ANTIGO ? ' (esperado com BAU_API_COMANDO=antigo: o teste detecta a falha anterior)' : ''}:`)
  for (const f of falhas) console.log(' -', f)
  process.exit(1)
}
console.log(`\n${resultados.length} verificações de origem do IP aprovadas (HTTP real: proxy do Vite → Uvicorn → FastAPI).`)
