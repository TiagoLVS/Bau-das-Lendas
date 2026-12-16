// Site NORMAL (build de npm run build) depois do modo de apresentação: nada muda para quem usa contas.
//  - ?apresentacao=1, ?demo=1, localStorage e cabeçalhos não transformam o site em apresentação;
//  - visitante: a câmera mostra só a prévia; o QR da apresentação não carrega leitor nem abre baú;
//  - conta logada: o QR da apresentação é avisado e NÃO concede carta; o QR da própria conta abre o
//    baú uma vez e a cota diária do servidor continua valendo (409 no segundo sorteio do dia).
// Requer o site normal em BAU_TEST_ORIGIN e a API ligada a um banco de TESTES (cria contas @example.com).
// Uso: BAU_TEST_ORIGIN=http://localhost:5175 node tests/apresentacao-normal-browser.mjs
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { gerarPng, matrizDoQr } from '../scripts/gerar-qr-apresentacao.mjs'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }
const dataUrl = buffer => `data:image/png;base64,${buffer.toString('base64')}`
// A pasta IMPRESSAO/ (QR impresso da apresentação) não faz parte da new-implements: sem ela, o mesmo QR é
// gerado em memória pelo gerador oficial (conteúdo QR_APRESENTACAO) — migração 16/12/2026.
const QR_APRESENTACAO_PNG = dataUrl(existsSync('IMPRESSAO/QR-APRESENTACAO.png') ? readFileSync('IMPRESSAO/QR-APRESENTACAO.png') : gerarPng(matrizDoQr()))

function cameraInjetada({ qrs }) {
  const imagens = qrs.map(src => { const image = new Image(); image.src = src; return image })
  window.__camera = { pedidos: 0, streams: [], atual: 0,
    trocarQr(src) { const image = new Image(); image.src = src; return image.decode().then(() => { imagens.push(image); this.atual = imagens.length - 1 }) },
    mostrarQr(i) { this.atual = i } }
  navigator.mediaDevices.getUserMedia = async () => {
    window.__camera.pedidos++
    await Promise.all(imagens.map(image => image.decode()))
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720
    const ctx = canvas.getContext('2d')
    const pintar = () => { ctx.fillStyle = '#8a8a8a'; ctx.fillRect(0, 0, 1280, 720); ctx.imageSmoothingEnabled = false; ctx.drawImage(imagens[window.__camera.atual], 390, 110, 500, 500) }
    pintar(); setInterval(pintar, 66)
    const stream = canvas.captureStream(15); window.__camera.streams.push(stream); return stream
  }
}

const browser = await chromium.launch({ headless: true, args: gpu })
try {
  // 1. Nada no endereço, no armazenamento ou em cabeçalhos liga a apresentação.
  const ctx = await browser.newContext({ extraHTTPHeaders: { 'X-Bau-Modo': 'apresentacao', 'X-Apresentacao': '1' } })
  await ctx.addInitScript(() => { try { localStorage.setItem('apresentacao', '1'); localStorage.setItem('bau-modo', 'apresentacao'); sessionStorage.setItem('demo', '1') } catch {} })
  const p = await ctx.newPage()
  for (const caminho of ['/', '/?apresentacao=1', '/?demo=1', '/?modo=apresentacao', '/ra-apresentacao.html']) {
    await p.goto(`${origin}${caminho}`)
    await p.locator('.menu-inscrever, .menu-usuario').first().waitFor()
    assert.equal(await p.locator('.selo-apresentacao').count(), 0, caminho)
    // Sem o aviso "Modo de testes" (só existe no build da apresentação).
    // O <dialog> FECHADO do diagnóstico "Versão" (etapa 16) existe na entrada; nenhum aviso da apresentação
    // nem diálogo aberto (migração 16/12/2026).
    assert.equal(await p.locator('dialog.aviso-apresentacao').count(), 0, `${caminho}: sem o aviso da apresentação`)
    assert.equal(await p.locator('dialog[open]').count(), 0, `${caminho}: nenhum diálogo aberto`)
    assert.equal(await p.getByText('Modo de testes do Baú das Lendas').count(), 0, caminho)
    assert.equal(await p.locator('iframe.camera-moldura').count(), 0, caminho)
    assert.equal(await p.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Câmera' }).getAttribute('href'), '/ra.html')
  }
  assert.match(await (await p.request.get(`${origin}/modo.js`)).text(), /APRESENTACAO = false/)
  await ctx.close()
  ok('site normal: sem o aviso "Modo de testes"; ?apresentacao=1, ?demo=1, localStorage, cabeçalhos e /ra-apresentacao.html não ligam a apresentação (Entrar/Inscrever-se, Câmera = /ra.html, modo.js falso)')

  // 2. Visitante com o QR da apresentação: só a prévia; leitor, Three.js e sorteio nunca carregam.
  const visitante = await browser.newContext()
  await visitante.addInitScript(cameraInjetada, { qrs: [QR_APRESENTACAO_PNG] })
  const pesados = [], sorteios = []
  visitante.on('request', r => {
    if (/\/(vendor\/jsQR\.js|ra-leitor\.js|vendor\/three\.module\.min\.js)$/.test(r.url())) pesados.push(r.url())
    if (/\/api\/draws/.test(r.url())) sorteios.push(`${r.method()} ${r.url()}`)
  })
  const pv = await visitante.newPage()
  await pv.goto(`${origin}/ra.html`)
  await pv.waitForFunction(() => document.documentElement.dataset.sessao === 'visitante')
  await pv.locator('#start').click()
  await pv.waitForFunction(() => document.documentElement.dataset.camera === 'ativa')
  await pv.waitForTimeout(2500)
  assert.equal(await pv.locator('#openChest').isVisible(), false)
  assert.match(await pv.locator('#status').innerText(), /Sem conta, a leitura do QR e o baú ficam desligados/)
  assert.deepEqual(pesados, [])
  assert.deepEqual(sorteios, [])
  await visitante.close()
  ok('visitante no site normal com o QR da apresentação: só a prévia da câmera; leitor/Three.js não carregam; nenhum sorteio')

  // 3. Conta logada: o QR da apresentação não concede carta; o da conta abre uma vez; cota intacta.
  const conta = await browser.newContext()
  await conta.addInitScript(cameraInjetada, { qrs: [QR_APRESENTACAO_PNG] })
  const pedidosSorteio = []
  conta.on('request', r => { if (/\/api\/draws$/.test(new URL(r.url()).pathname) && r.method() === 'POST') pedidosSorteio.push(r.url()) })
  const email = `apresentacao-${Date.now()}@example.com`
  const registro = await conta.request.post(`${origin}/api/auth/register`, { headers, data: { username: 'Teste Normal', email, password: 'senha-de-teste-123' } })
  assert.equal(registro.status(), 201)
  const { token } = await (await conta.request.get(`${origin}/api/qr`, { headers })).json()
  const pc = await conta.newPage()
  await pc.goto(`${origin}/ra.html`)
  await pc.waitForFunction(() => document.documentElement.dataset.sessao === 'conta')
  await pc.locator('#start').click()
  await pc.waitForFunction(() => document.documentElement.dataset.leitura === 'ativa', null, { timeout: 20000 })
  await pc.waitForFunction(() => /QR do modo de apresentação: no site normal ele não abre o baú/.test(document.querySelector('#status').textContent), null, { timeout: 15000 })
  await pc.waitForTimeout(2000)
  assert.equal(await pc.locator('#openChest').isVisible(), false)
  assert.ok(Number(await pc.evaluate(() => document.documentElement.dataset.qrApresentacao)) >= 1)
  assert.deepEqual(pedidosSorteio, [])
  const progresso0 = await (await conta.request.get(`${origin}/api/album/progress`, { headers })).json()
  assert.equal(progresso0.obtained, 0)
  ok('conta logada no site normal: QR da apresentação reconhecido com aviso, sem ABRIR BAÚ e sem POST /api/draws (0 cartas)')

  await pc.evaluate(src => window.__camera.trocarQr(src), dataUrl(gerarPng(matrizDoQr(`${origin}/ra.html#bau=${token}`))))
  await pc.locator('#openChest').waitFor({ state: 'visible', timeout: 15000 })
  await pc.locator('#openChest').click()
  await pc.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 15000 })
  assert.equal(pedidosSorteio.length, 1)
  assert.equal((await (await conta.request.get(`${origin}/api/album/progress`, { headers })).json()).obtained, 1)
  await pc.locator('#rescanButton').click()
  await pc.evaluate(() => window.__camera.mostrarQr(0))            // de volta ao QR da apresentação
  await pc.waitForFunction(() => /QR do modo de apresentação/.test(document.querySelector('#status').textContent), null, { timeout: 15000 })
  assert.equal(await pc.locator('#openChest').isVisible(), false)
  const segundo = await conta.request.post(`${origin}/api/draws`, { headers: { ...headers, 'Idempotency-Key': crypto.randomUUID(), 'X-Bau-Qr': token } })
  assert.equal(segundo.status(), 409)
  assert.equal((await segundo.json()).code, 'daily_draw_limit')
  assert.equal((await (await conta.request.get(`${origin}/api/album/progress`, { headers })).json()).obtained, 1)
  await conta.close()
  ok('o QR da própria conta continua abrindo o baú (1 carta); voltar ao QR da apresentação não concede nada; a cota diária do servidor responde 409')
} finally {
  await browser.close()
}
console.log(`\n${results.length} verificações do site normal passaram.`)
