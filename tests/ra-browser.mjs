// Câmera (/ra.html) em Chromium contra o build servido:
//  - prévia de vídeo pública (visitante, API fora do ar) sem leitor de QR, Three.js nem sorteio;
//  - leitura do QR e baú só com sessão; login com retorno; logout/troca de conta interrompem;
//  - permissão negada, câmera ausente, cliques repetidos, saída da página e WebGL indisponível;
//  - opcional: fluxo completo com câmera FALSA do Chromium exibindo o QR 02 (arquivo .y4m).
// Câmera "injetada" = getUserMedia substituído por um canvas que mostra QRs reais gerados pelo
// site (/?qr=1): o QR do baú de uma conta e o QR de teste.
// Nada disso substitui o teste com câmera física (roteiro em docs/DESEMPENHO.md).
// Requer o site em BAU_TEST_ORIGIN e API ligada a um banco de TESTES (cria contas @example.com).
// Uso: node tests/ra-browser.mjs
//      BAU_FAKE_CAMERA_Y4M=/caminho/qr02.y4m node tests/ra-browser.mjs   (inclui o fluxo .y4m)
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const shots = process.env.BAU_TEST_SHOTS || 'tests/artifacts/ra'
await mkdir(shots, { recursive: true })
const executablePath = process.env.EDITOR_TEST_BROWSER || undefined
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const password = 'senha-de-teste-123'
const results = []
const ok = message => { results.push(message); console.log('ok -', message) }
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']

async function register(request, name = 'Teste RA') {
  const email = `ra-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`
  const response = await request.post(`${origin}/api/auth/register`, { headers, data: { username: name, email, password } })
  assert.equal(response.status(), 201)
  return email
}
const estado = page => page.evaluate(() => ({ ...document.documentElement.dataset }))
// Recursos pesados que um visitante nunca deve baixar.
// Linha do tempo do #status (diagnóstico da etapa 10.4): cada escrita, com instante, texto, quem
// escreveu (pilha curta) e quantas leituras do QR de teste já houve; e as respostas de cota/progresso.
function linhaDoStatus() {
  const t0 = performance.now(), L = window.__status = []
  const d = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent')
  Object.defineProperty(Node.prototype, 'textContent', { configurable: true, get: d.get, set(v) {
    if (this.id === 'status') {
      const pilha = (new Error().stack || '').split('\n').slice(2, 5).map(l => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+/, '').replace(/\)$/, ''))
      L.push({ t: Math.round(performance.now() - t0), texto: String(v).slice(0, 70), qrTeste: Number(document.documentElement.dataset.qrTeste) || 0, pilha })
    }
    return d.set.call(this, v)
  } })
  const f = window.fetch
  window.fetch = function (url, ...r) {
    const u = String(url?.url || url)
    const p = f.call(this, url, ...r)
    if (/draws\/status|album\/progress/.test(u)) p.then(() => L.push({ t: Math.round(performance.now() - t0), resposta: u.replace(/^.*\/api/, '/api') })).catch(() => {})
    return p
  }
}
const PESADOS = /\/(vendor\/jsQR\.js|vendor\/three\.module\.min\.js|ra-leitor\.js|qr-tracker\.js|modelos\/bau\.glb)$/

// Câmera injetada: canvas com um dos QRs (troca com __camera.mostrarQr(i) / trocarQr(i, dataUrl))
// e contagem de pedidos/streams para auditoria.
function cameraInjetada({ qrs, atual = 0, atraso = 0, erro = null }) {
  const imagens = qrs.map(src => { const image = new Image(); image.src = src; return image })
  window.__camera = { pedidos: 0, streams: [], mostrar: true, atual,
    mostrarQr(i) { this.atual = i }, trocarQr(i, src) { const image = new Image(); image.src = src; image.decode().then(() => { imagens[i] = image; this.atual = i }) } }
  navigator.mediaDevices.getUserMedia = async constraints => {
    window.__camera.pedidos++
    if (constraints?.audio) throw Error('áudio não deveria ser pedido')
    if (erro) { const e = Error(erro); e.name = erro; throw e }
    if (atraso) await new Promise(resolve => setTimeout(resolve, atraso))
    await Promise.all(imagens.map(image => image.decode()))
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720
    const ctx = canvas.getContext('2d')
    const paint = () => {
      ctx.fillStyle = '#8a8a8a'; ctx.fillRect(0, 0, 1280, 720)
      const image = imagens[window.__camera.atual]
      if (window.__camera.mostrar && image?.complete) ctx.drawImage(image, 390, 110, 500, 500)
    }
    paint(); setInterval(paint, 66)
    const stream = canvas.captureStream(15); window.__camera.streams.push(stream)
    return stream
  }
}
const tracksEncerradas = page => page.evaluate(() => window.__camera.streams.every(s => s.getTracks().every(t => t.readyState === 'ended')))

const browser = await chromium.launch({ executablePath, headless: true, args: gpu })
// QR exibido pelo site em /?qr=1 (".portal-conta" = QR do baú da conta logada; ".portal-teste").
async function qrDaPagina(context, seletor) {
  const page = await context.newPage()
  await page.goto(`${origin}/?qr=1`)
  await page.locator(`${seletor} svg`).waitFor()
  const dataUrl = await page.locator(`${seletor} svg`).evaluate(async svg => {
    const image = new Image(); image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
    await image.decode()
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 800
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 800, 800); ctx.drawImage(image, 40, 40, 720, 720)
    return canvas.toDataURL()
  })
  await page.close()
  return dataUrl
}

let qrTeste
try {
  {
    const context = await browser.newContext()
    qrTeste = await qrDaPagina(context, '.portal-teste')
    await context.close()
  }

  // 1. Visitante (/auth/me = 401) com um QR visível: vídeo sim; leitura, baú e sorteio não.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await context.addInitScript(cameraInjetada, { qrs: [qrTeste] })
    const page = await context.newPage()
    const errors = [], pesados = [], draws = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', r => { if (PESADOS.test(new URL(r.url()).pathname)) pesados.push(new URL(r.url()).pathname); if (r.url().endsWith('/api/draws')) draws.push(r) })
    const me = page.waitForResponse(r => r.url().endsWith('/api/auth/me'))
    await page.goto(`${origin}/ra.html`)
    assert.equal(await page.locator('#start').isEnabled(), true, 'INICIAR CÂMERA disponível sem esperar a conta')
    assert.equal((await me).status(), 401)
    await page.waitForFunction(() => document.documentElement.dataset.sessao === 'visitante')
    assert.doesNotMatch(await page.locator('#progress').innerText(), /CARREGANDO 60/i, 'sem carregamento permanente')
    const entrar = page.getByRole('link', { name: 'Entrar para ler o QR' })
    // Etapa 11: o link é relativo à página (funciona na raiz e numa subpasta); confere-se o destino.
    assert.equal(new URL(await entrar.getAttribute('href'), page.url()).href, `${origin}/?conta=1&retorno=ritual`)
    assert.match(await page.locator('#convite').innerText(), /Entre na sua conta para ler o QR e colecionar cartas/)
    await page.locator('#start').click()
    await page.waitForFunction(() => document.documentElement.dataset.camera === 'ativa')
    await page.waitForFunction(() => { const v = document.querySelector('video.ritual-camera'); return v && v.readyState >= 2 && v.videoWidth > 0 && !v.paused })
    await page.waitForTimeout(2500)                                  // tempo de sobra para "ler" o QR
    const s = await estado(page)
    assert.equal(s.leitura, 'desligada')
    assert.equal(await page.evaluate(() => typeof globalThis.jsQR), 'undefined', 'decodificador nunca carregado')
    assert.deepEqual(pesados, [], 'visitante não baixa leitor, Three.js nem baú')
    assert.equal(await page.locator('#ar canvas').count(), 0, 'sem cena WebGL só para mostrar a webcam')
    assert.ok(await page.locator('#openChest').isHidden())
    assert.equal(draws.length, 0)
    assert.equal(await page.evaluate(() => window.__camera.pedidos), 1)
    assert.match(await page.locator('#status').innerText(), /Prévia da câmera ativa\. Sem conta, a leitura do QR e o baú ficam desligados/)
    await page.screenshot({ path: `${shots}/ra-visitante.png` })
    assert.deepEqual(errors, [])
    ok('visitante (401): vídeo após o toque, QR visível sem decodificação, sem jsQR/Three.js/baú/sorteio, convite "Entrar para ler o QR"')
    // Sorteio anônimo direto, com os demais headers válidos: recusado pelo servidor.
    const direto = await context.request.post(`${origin}/api/draws`, { headers: { ...headers, 'Idempotency-Key': crypto.randomUUID() } })
    assert.equal(direto.status(), 401)
    ok('POST /api/draws anônimo com Origin, X-Bau-Request e Idempotency-Key: 401')
    await context.close()
  }

  // 2. API fora do ar: a prévia continua; leitura/baú indisponíveis com mensagem própria.
  {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 } })
    await context.addInitScript(cameraInjetada, { qrs: [qrTeste] })
    await context.route('**/api/**', route => route.abort())
    const page = await context.newPage()
    await page.goto(`${origin}/ra.html`)
    await page.waitForFunction(() => document.documentElement.dataset.sessao === 'indisponivel')
    await page.locator('#start').click()
    await page.waitForFunction(() => document.documentElement.dataset.camera === 'ativa')
    const texto = await page.locator('#status').innerText()
    assert.match(texto, /servidor indisponível/)
    assert.doesNotMatch(texto, /câmera.*(negada|em uso|encontrada)/i, 'não confunde com erro de dispositivo')
    assert.equal((await estado(page)).leitura, 'desligada')
    assert.ok(await page.locator('#verificarConta').isVisible())
    await context.unroute('**/api/**')
    await page.locator('#verificarConta').click()
    await page.waitForFunction(() => document.documentElement.dataset.sessao === 'visitante')
    assert.equal((await estado(page)).camera, 'ativa', 'a prévia não caiu durante a falha da API')
    ok('API fora do ar: vídeo funciona, "servidor indisponível" (distinto de erro de câmera); verificar de novo após a volta')
    await context.close()
  }

  // 3–4. Login com retorno à câmera, QR reconhecido, sorteio idempotente; logout e troca de conta.
  {
    const setup = await browser.newContext()
    const email = await register(setup.request, 'Leitora RA')
    const qrConta = await qrDaPagina(setup, '.portal-conta')
    const codigoConta = (await (await setup.request.get(`${origin}/api/qr`)).json()).token
    await setup.close()
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    // Começa mostrando o QR de teste (índice 1); depois o QR da conta (índice 0).
    await context.addInitScript(cameraInjetada, { qrs: [qrConta, qrTeste], atual: 1 })
    await context.addInitScript(linhaDoStatus)
    const page = await context.newPage()
    const errors = [], chaves = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', r => { if (r.url().endsWith('/api/draws')) chaves.push(r.headers()['idempotency-key']) })
    await page.goto(`${origin}/ra.html`)
    await page.getByRole('link', { name: 'Entrar para ler o QR' }).click()
    await page.getByLabel('E-mail', { exact: true }).fill(email)
    await page.getByLabel(/Senha/).fill(password)
    await page.locator('.conta-texto').getByRole('button', { name: 'Entrar', exact: true }).click()
    await page.waitForURL(/\/ra\.html$/)
    await page.waitForFunction(() => document.documentElement.dataset.sessao === 'conta')
    await page.waitForFunction(() => document.documentElement.dataset.bau === 'glb', null, { timeout: 20000 })
    await page.locator('#start').click()
    await page.waitForFunction(() => document.documentElement.dataset.leitura === 'ativa')
    // QR de teste: leitura confirmada, baú nunca aparece.
    await page.waitForFunction(() => Number(document.documentElement.dataset.qrTeste) >= 3, null, { timeout: 15000 })
    const leituraTeste = await page.locator('#status').innerText()
    const linhaStatus = await page.evaluate(() => window.__status)
    if (process.env.BAU_TEST_LINHA_STATUS) console.log('linha do #status:', JSON.stringify(linhaStatus))
    assert.match(leituraTeste, /QR de teste lido ✓ — primeira leitura \d+ ms após ligar a leitura/, `linha do #status: ${JSON.stringify(linhaStatus)}`)
    // Etapa 10.4: a confirmação aparece já na 1ª leitura (antes, leituras nos primeiros 400 ms da página
    // eram descartadas sem mensagem pelo limitador que começava em 0).
    assert.equal(linhaStatus.find(e => /QR de teste lido/.test(e.texto || ''))?.qrTeste, 1, `1ª leitura sem mensagem: ${JSON.stringify(linhaStatus)}`)
    assert.ok(await page.locator('#openChest').isHidden(), 'QR de teste nunca abre o baú')
    assert.equal(chaves.length, 0)
    ok(`QR de teste: "${leituraTeste.split(';')[0]}", sem baú nem sorteio`)
    // Servidor: sem o código do QR, ou com código adulterado, o sorteio é recusado (403).
    const semQr = await context.request.post(`${origin}/api/draws`, { headers: { ...headers, 'Idempotency-Key': crypto.randomUUID() } })
    const errado = await context.request.post(`${origin}/api/draws`, { headers: { ...headers, 'Idempotency-Key': crypto.randomUUID(), 'X-Bau-Qr': codigoConta.split('').reverse().join('') } })
    assert.deepEqual([semQr.status(), errado.status()], [403, 403])
    await page.evaluate(() => window.__camera.mostrarQr(0))
    const inicio = Date.now()
    await page.locator('#openChest:not([hidden])').waitFor({ timeout: 20000 })
    const deteccao = Date.now() - inicio
    assert.equal(chaves.length, 0, 'reconhecer o QR não sorteia')
    // Primeira tentativa perde a conexão; a segunda recupera a MESMA abertura.
    let derrubar = true
    await context.route('**/api/draws', route => { if (derrubar) { derrubar = false; return route.abort() } return route.continue() })
    // Etapa 10.2 (título): visível ao aguardar e depois de um erro no pedido; recolhido durante a
    // revelação (celular em pé: a carta termina sobre ele); restaurado com a carta revelada.
    const titulo = () => page.evaluate(() => ({ op: getComputedStyle(document.querySelector('#hud h1')).opacity, attr: document.querySelector('#hud').dataset.titulo ?? null }))
    assert.deepEqual(await titulo(), { op: '1', attr: null }, 'título visível com a câmera aguardando a abertura')
    await page.locator('#openChest').click()
    await page.locator('#openChest:not([hidden])').waitFor()
    assert.deepEqual(await titulo(), { op: '1', attr: null }, 'título visível depois do erro no pedido')
    await page.locator('#openChest').click()
    await page.waitForFunction(() => document.querySelector('#hud').dataset.titulo === 'recolhido' && getComputedStyle(document.querySelector('#hud h1')).opacity === '0', null, { timeout: 15000 })
    await page.waitForFunction(() => document.querySelector('#ar canvas')?.__bauCena?.carta.visible, null, { timeout: 5000 })
    await page.screenshot({ path: `${shots}/ra-revelacao-titulo-recolhido.png` })
    await page.locator('#rewardOverlay:not([hidden])').waitFor({ timeout: 15000 })
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#hud h1')).opacity === '1', null, { timeout: 3000 })
    assert.equal((await titulo()).attr, null, 'título restaurado com a carta revelada')
    assert.equal(chaves.length, 2); assert.equal(chaves[0], chaves[1], 'repetição usa a mesma chave')
    const progresso = await (await context.request.get(`${origin}/api/album/progress`)).json()
    assert.equal(progresso.obtained, 1, 'uma abertura, uma carta persistida')
    const nome = await page.locator('#cardStage .carta2-titulo').textContent()
    await page.screenshot({ path: `${shots}/ra-carta.png` })
    ok(`login pela câmera volta a /ra.html; QR da conta reconhecido em ${deteccao} ms; sorteio sem código ou com código errado = 403; queda de rede + nova tentativa = 1 carta (${nome}), mesma chave`)

    // Raridade como texto fora da arte; cota do dia: outra abertura hoje não é possível.
    const raridade = await page.locator('#rarityLabel').innerText()
    assert.match(raridade, /^Carta (comum|rara|lendária)$/)
    await page.locator('#rescanButton').click()
    await page.evaluate(() => window.__camera.mostrar = false)        // afasta do QR…
    await page.waitForTimeout(800)
    await page.evaluate(() => window.__camera.mostrar = true)         // …e volta a apontar
    await page.locator('#status', { hasText: 'Você já recebeu a carta de hoje' }).waitFor({ timeout: 15000 })
    const aviso = await page.locator('#status').innerText()
    assert.match(aviso, /disponível em \d{2}\/\d{2}, às 00:00 \(horário de Brasília\)/)
    assert.ok(await page.locator('#openChest').isHidden(), 'sem cota: o baú não abre')
    const status = await (await context.request.get(`${origin}/api/draws/status`)).json()
    assert.equal(status.available, false); assert.match(status.next_draw_at, /T00:00:00-03:00$/)
    const segunda = await context.request.post(`${origin}/api/draws`, { headers: { ...headers, 'Idempotency-Key': crypto.randomUUID(), 'X-Bau-Qr': codigoConta } })
    const corpo = await segunda.json()
    assert.equal(segunda.status(), 409); assert.equal(corpo.code, 'daily_draw_limit')
    assert.equal((await (await context.request.get(`${origin}/api/album/progress`)).json()).obtained, 1, 'recusa não concede')
    await page.screenshot({ path: `${shots}/ra-carta-de-hoje-recebida.png` })
    ok(`uma carta por dia: "${raridade}" exibida fora da arte; nova abertura hoje → aviso "${aviso.slice(0, 70)}…", botão oculto, API 409 daily_draw_limit sem conceder`)

    // Logout (sessão encerrada em outra aba): ao voltar o foco, leitura e baú param; vídeo segue.
    await context.request.post(`${origin}/api/auth/logout`, { headers })
    await page.waitForTimeout(4100)                                 // intervalo mínimo entre verificações
    await page.evaluate(() => dispatchEvent(new Event('focus')))
    await page.waitForFunction(() => document.documentElement.dataset.sessao === 'visitante')
    let s = await estado(page)
    assert.deepEqual([s.leitura, s.camera], ['desligada', 'ativa'])
    assert.equal(await page.locator('#ar canvas').count(), 0, 'cena do leitor descartada')
    assert.ok(await page.locator('#openChest').isHidden())
    ok('logout durante a leitura: QR e novas aberturas interrompidos, cena descartada, prévia continua')

    // Outra conta entra: leitor novo, progresso dela (0), nada da conta anterior.
    await register(context.request, 'Segunda conta RA')
    await page.waitForTimeout(4100)
    await page.evaluate(() => dispatchEvent(new Event('focus')))
    await page.waitForFunction(() => document.documentElement.dataset.leitura === 'ativa')
    await page.locator('#progress', { hasText: '0 / 60' }).waitFor()
    assert.ok(await page.locator('#rewardOverlay').isHidden(), 'carta da conta anterior não aparece')
    // A câmera ainda mostra o QR da primeira conta: é reconhecido como de outra conta, sem baú.
    await page.locator('#status', { hasText: 'é de outra conta' }).waitFor({ timeout: 15000 })
    await page.waitForTimeout(1500)
    assert.ok(await page.locator('#openChest').isHidden(), 'QR de outra conta não abre o baú')
    const qrSegunda = await qrDaPagina(context, '.portal-conta')
    await page.evaluate(src => window.__camera.trocarQr(0, src), qrSegunda)
    await page.locator('#openChest:not([hidden])').waitFor({ timeout: 20000 })
    ok('troca de conta: leitor recriado, progresso 0/60; o QR da conta anterior é recusado ("de outra conta") e o QR da nova conta abre o baú')

    // Sessão expirada no meio: o sorteio responde 401 → leitura desligada, nada concedido.
    await context.clearCookies()
    await page.locator('#openChest').click()
    await page.waitForFunction(() => document.documentElement.dataset.sessao === 'visitante')
    assert.equal((await estado(page)).leitura, 'desligada')
    assert.ok(await page.locator('#rewardOverlay').isHidden())
    assert.deepEqual(errors, [])
    ok('sessão expirada no toque em ABRIR BAÚ: 401 do servidor, leitura e aberturas bloqueadas até novo login')
    await context.close()
  }

  // 5. Permissão negada, câmera ausente/ocupada, cliques repetidos, saída da página.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    await context.addInitScript(cameraInjetada, { qrs: [qrTeste], erro: 'NotAllowedError' })
    const page = await context.newPage()
    await page.goto(`${origin}/ra.html`)
    await page.locator('#start').click()
    await page.waitForFunction(() => document.documentElement.dataset.erroCamera === 'negada')
    assert.match(await page.locator('#status').innerText(), /Permissão da câmera negada/)
    assert.equal(await page.locator('#start').innerText(), 'TENTAR NOVAMENTE')
    await page.locator('#start').click()
    await page.waitForFunction(() => window.__camera.pedidos === 2)
    ok('permissão negada: mensagem própria e TENTAR NOVAMENTE faz um novo pedido')
    await context.close()
  }
  for (const [erro, tipo, texto] of [['NotFoundError', 'ausente', /Nenhuma câmera/], ['NotReadableError', 'ocupada', /em uso/], ['OverconstrainedError', 'incompativel', /configuração/]]) {
    const context = await browser.newContext()
    await context.addInitScript(cameraInjetada, { qrs: [qrTeste], erro })
    const page = await context.newPage()
    await page.goto(`${origin}/ra.html`)
    await page.locator('#start').click()
    await page.waitForFunction(t => document.documentElement.dataset.erroCamera === t, tipo)
    assert.match(await page.locator('#status').innerText(), texto)
    await context.close()
  }
  ok('câmera ausente, ocupada e restrição incompatível: estados e mensagens distintos')
  {
    const context = await browser.newContext()
    await context.addInitScript(cameraInjetada, { qrs: [qrTeste], atraso: 900 })
    const page = await context.newPage()
    await page.goto(`${origin}/ra.html`)
    await page.locator('#start').click()
    assert.match(await page.locator('#status').innerText(), /Aguardando você permitir/)
    await page.locator('#start').click({ force: true }).catch(() => {})
    await page.waitForFunction(() => document.documentElement.dataset.camera === 'ativa')
    assert.equal(await page.evaluate(() => window.__camera.pedidos), 1, 'um único pedido mesmo com toques repetidos')
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false })))
    assert.equal(await tracksEncerradas(page), true, 'sair da página encerra as trilhas')
    assert.equal(await page.evaluate(() => document.querySelector('video.ritual-camera').srcObject), null)
    await page.close()
    // Permissão concedida só depois de sair: o stream recebido é liberado na hora.
    const tarde = await context.newPage()
    await tarde.goto(`${origin}/ra.html`)
    await tarde.locator('#start').click()
    await tarde.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false })))
    await tarde.waitForFunction(() => window.__camera.streams.length === 1, null, { timeout: 5000 })
    await tarde.waitForTimeout(100)
    assert.equal(await tracksEncerradas(tarde), true, 'stream que chegou depois da saída foi liberado')
    ok('"Aguardando você permitir…", toques repetidos = 1 pedido; saída encerra trilhas, inclusive de pedido concluído depois')
    await context.close()
  }

  // 6. WebGL indisponível (conta): a prévia segue, aviso claro e link para o Álbum.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await register(context.request)
    await context.addInitScript(cameraInjetada, { qrs: [qrTeste] })
    await context.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) ? null : original.call(this, type, ...rest) }
    })
    const page = await context.newPage()
    await page.goto(`${origin}/ra.html`)
    await page.locator('#status', { hasText: 'WebGL' }).waitFor()
    assert.equal(await page.locator('#status a[href="/?album=1"]').count(), 1)
    await page.locator('#start').click()
    await page.waitForFunction(() => document.documentElement.dataset.camera === 'ativa')
    // Etapa 11: links do ra.html relativos à página; confere-se o destino resolvido.
    assert.equal(await page.locator('#help a').evaluateAll(as => as.filter(a => a.href === `${location.origin}/?qr=1`).length), 1, 'ajuda aponta para o QR da conta e o QR de teste')
    ok('WebGL indisponível: aviso e link para o Álbum; a prévia da câmera continua funcionando')
    await context.close()
  }
} finally {
  await browser.close()
}

// 7. Opcional: câmera FALSA do próprio Chromium (permissão pelo navegador) exibindo o QR 02.
const video = process.env.BAU_FAKE_CAMERA_Y4M
if (video) {
  const camera = await chromium.launch({ executablePath, headless: true, args: [...gpu,
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`] })
  try {
    const visitante = await camera.newContext({ permissions: ['camera'] })
    const p1 = await visitante.newPage()
    await p1.goto(`${origin}/ra.html`)
    await p1.locator('#start').click()
    await p1.waitForFunction(() => document.documentElement.dataset.camera === 'ativa')
    await p1.waitForTimeout(1500)
    assert.equal(await p1.evaluate(() => typeof globalThis.jsQR), 'undefined')
    await visitante.close()
    const context = await camera.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['camera'] })
    await register(context.request)
    const page = await context.newPage()
    const draws = []
    page.on('request', r => { if (r.url().endsWith('/api/draws')) draws.push(r) })
    await page.goto(`${origin}/ra.html`)
    await page.waitForFunction(() => document.documentElement.dataset.bau === 'glb', null, { timeout: 20000 })
    // O vídeo .y4m mostra o antigo QR 02 fixo (/ra.html sem código): não abre mais o baú.
    await page.locator('#start').click()
    await page.waitForFunction(() => document.documentElement.dataset.leitura === 'ativa')
    await page.waitForTimeout(4000)
    assert.ok(await page.locator('#openChest').isHidden(), 'QR fixo antigo não abre o baú')
    assert.equal(draws.length, 0)
    assert.match(await page.locator('#status').innerText(), /QR do baú da sua conta/)
    ok('câmera falsa do Chromium (.y4m): visitante só vê o vídeo; com conta, o antigo QR 02 fixo é ignorado (sem baú, sem sorteio)')
    await context.close()
  } finally { await camera.close() }
} else {
  console.log('# fluxo com a câmera falsa do Chromium (.y4m) ignorado: defina BAU_FAKE_CAMERA_Y4M')
}
console.log(`\n${results.length} verificações da câmera aprovadas (Chromium headless; câmera simulada; sem aparelho físico).`)
