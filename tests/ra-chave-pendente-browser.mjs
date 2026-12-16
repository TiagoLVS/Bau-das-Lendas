// Regressão H-01 (auditoria geral, 16/12/2026): a chave da abertura deixa de estar pendente assim que a
// resposta de SUCESSO do sorteio chega e é válida — não só no fim da animação (showReward).
// Cenários, todos na MESMA aba e com a câmera injetada mostrando o QR da conta (Chromium):
//  1. Saída pela navegação real ("← INÍCIO") durante a revelação, depois da resposta 200: nenhuma chave
//     pendente fica no sessionStorage; a carta continua na coleção do servidor.
//  2. Dia seguinte (preparado SÓ no banco descartável: as datas das cartas da conta recuam 1 dia): voltar à
//     câmera na mesma aba usa chave NOVA e concede carta NOVA, sem repetir a revelação anterior.
//  3. Resposta perdida (o servidor grava, o navegador não recebe): a chave fica; a nova tentativa usa a
//     MESMA chave e recupera o mesmo resultado, sem duplicar carta.
//  4. Mesmo dia: nova tentativa recusada pela cota (409 daily_draw_limit), nada concedido.
// Requer o site normal em BAU_TEST_ORIGIN com a API ligada a um banco de TESTES, e o acesso a ESSE banco
// para simular a virada do dia: BAU_TEST_PG_URI (URI libpq, ex.: postgresql://u@127.0.0.1:55493/banco_teste)
// e, opcional, BAU_TEST_PSQL (caminho do psql). Nunca aponte para o banco real.
// Uso: BAU_TEST_PG_URI=… node tests/ra-chave-pendente-browser.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const pgUri = process.env.BAU_TEST_PG_URI
const psql = process.env.BAU_TEST_PSQL || 'psql'
const shots = process.env.BAU_TEST_SHOTS || 'tests/artifacts/ra-chave-pendente'
if (!pgUri) { console.error('Defina BAU_TEST_PG_URI (banco de TESTES da API) para simular a virada do dia.'); process.exit(2) }
await mkdir(shots, { recursive: true })
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const password = 'senha-de-teste-123'
const ok = m => console.log('ok -', m)
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']

function cameraInjetada({ qrs }) {
  const imagens = qrs.map(src => { const image = new Image(); image.src = src; return image })
  window.__camera = { mostrar: true }
  navigator.mediaDevices.getUserMedia = async () => {
    await Promise.all(imagens.map(image => image.decode()))
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720
    const ctx = canvas.getContext('2d')
    const paint = () => { ctx.fillStyle = '#8a8a8a'; ctx.fillRect(0, 0, 1280, 720); if (window.__camera.mostrar) ctx.drawImage(imagens[0], 390, 110, 500, 500) }
    paint(); setInterval(paint, 66)
    return canvas.captureStream(15)
  }
}
async function qrDaConta(context) {
  const page = await context.newPage()
  await page.goto(`${origin}/?qr=1`)
  await page.locator('.portal-conta svg').waitFor()
  const dataUrl = await page.locator('.portal-conta svg').evaluate(async svg => {
    const image = new Image(); image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
    await image.decode()
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 800
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 800, 800); ctx.drawImage(image, 40, 40, 720, 720)
    return canvas.toDataURL()
  })
  await page.close()
  return dataUrl
}
// Virada do dia SÓ no banco de testes: recua 1 dia as datas das cartas desta conta (a cota é contada por elas).
function virarODia(email) {
  const sql = `UPDATE user_cards SET collected_at = collected_at - interval '1 day' WHERE user_id = (SELECT id FROM users WHERE email = '${email.replace(/'/g, "''")}')`
  const saida = execFileSync(psql, [pgUri, '-v', 'ON_ERROR_STOP=1', '-Atc', sql], { encoding: 'utf8' })
  assert.match(saida, /^UPDATE [1-9]/m, 'a conta de teste tinha cartas para recuar')
}

const browser = await chromium.launch({ headless: true, args: gpu })
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const email = `chave-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`
  const cadastro = await context.request.post(`${origin}/api/auth/register`, { headers, data: { username: 'Chave pendente', email, password } })
  assert.equal(cadastro.status(), 201)
  const userId = (await (await context.request.get(`${origin}/api/auth/me`)).json()).id
  const codigo = (await (await context.request.get(`${origin}/api/qr`)).json()).token
  await context.addInitScript(cameraInjetada, { qrs: [await qrDaConta(context)] })
  const page = await context.newPage()
  const errors = [], pedidos = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => { if (r.url().endsWith('/api/draws') && r.method() === 'POST') pedidos.push(r.headers()['idempotency-key']) })
  const pendente = () => page.evaluate(id => sessionStorage.getItem(`bau-pending-draw:${id}`), userId)
  const progresso = async () => (await (await context.request.get(`${origin}/api/album/progress`)).json()).obtained
  async function prontoParaAbrir() {
    await page.goto(`${origin}/ra.html`)
    await page.waitForFunction(() => document.documentElement.dataset.sessao === 'conta')
    await page.waitForFunction(() => document.documentElement.dataset.bau === 'glb', null, { timeout: 20000 })
    await page.locator('#start').click()
    await page.locator('#openChest:not([hidden])').waitFor({ timeout: 20000 })
  }

  // 1. Resposta 200 recebida → revelação em andamento → saída pelo "← INÍCIO" antes de a carta aparecer.
  await prontoParaAbrir()
  const resposta = page.waitForResponse(r => r.url().endsWith('/api/draws') && r.request().method() === 'POST')
  await page.locator('#openChest').click()
  const primeira = await (await resposta).json()
  assert.equal((await resposta).status(), 200)
  // A revelação começou (o cliente já processou a resposta: título recolhido) e a carta ainda não está à vista.
  await page.waitForFunction(() => document.querySelector('#hud').dataset.titulo === 'recolhido', null, { timeout: 5000 })
  assert.ok(await page.locator('#rewardOverlay').isHidden(), 'saída acontece antes de a carta aparecer')
  await page.locator('#home').click()
  await page.waitForURL(u => !u.pathname.endsWith('/ra.html'))
  const chaveDepoisDaSaida = await pendente()
  await page.screenshot({ path: `${shots}/1-saida-durante-revelacao.png` })
  assert.equal(await progresso(), 1, 'a carta continua na coleção do servidor')
  // BAU_TEST_DIAGNOSTICO=1: só documenta o comportamento de um build anterior (não é modo de aprovação).
  if (process.env.BAU_TEST_DIAGNOSTICO === '1' && chaveDepoisDaSaida) {
    console.log('DIAGNÓSTICO - chave pendente após a saída:', chaveDepoisDaSaida)
    virarODia(email)
    await prontoParaAbrir()
    const r = page.waitForResponse(x => x.url().endsWith('/api/draws') && x.request().method() === 'POST')
    await page.locator('#openChest').click()
    const repetida = await (await r).json()
    await page.locator('#rewardOverlay:not([hidden])').waitFor({ timeout: 15000 })
    console.log('DIAGNÓSTICO - dia seguinte, mesma aba:', JSON.stringify({ chaveReenviada: pedidos[1] === chaveDepoisDaSaida,
      mesmoSorteioDeOntem: repetida.id === primeira.id, carta: repetida.legend?.id, colecao: await progresso() }))
    await page.screenshot({ path: `${shots}/diagnostico-dia-seguinte.png` })
    process.exit(1)
  }
  assert.equal(chaveDepoisDaSaida, null, `chave concluída ficou pendente na aba: ${chaveDepoisDaSaida}`)
  ok(`saída durante a revelação após 200 (${primeira.legend.id}): nenhuma chave pendente na aba; carta na coleção (1/60)`)

  // 2. Dia seguinte (banco de testes) na mesma aba: chave nova, carta nova, sem repetir a anterior.
  virarODia(email)
  await prontoParaAbrir()
  const resposta2 = page.waitForResponse(r => r.url().endsWith('/api/draws') && r.request().method() === 'POST')
  await page.locator('#openChest').click()
  const segunda = await (await resposta2).json()
  await page.locator('#rewardOverlay:not([hidden])').waitFor({ timeout: 15000 })
  assert.equal(pedidos.length, 2)
  assert.notEqual(pedidos[1], pedidos[0], 'a abertura do dia seguinte usa chave nova')
  assert.ok(segunda.id && segunda.id !== primeira.id, 'sorteio novo (não a resposta guardada de ontem)')
  assert.notEqual(segunda.legend.id, primeira.legend.id, 'carta nova, sem repetir a revelação anterior')
  assert.equal(await progresso(), 2)
  assert.equal(await pendente(), null)
  ok(`dia seguinte na mesma aba: chave nova, carta nova (${segunda.legend.id}), coleção 2/60`)

  // 3. Resposta perdida: o servidor concede, o navegador não recebe; a nova tentativa recupera com a MESMA chave.
  virarODia(email)
  await prontoParaAbrir()
  let perder = true, gravadoNoServidor = null
  await context.route('**/api/draws', async route => {
    if (!perder || route.request().method() !== 'POST') return route.continue()
    perder = false
    gravadoNoServidor = await (await route.fetch()).json()        // chega ao servidor e é gravado…
    return route.abort('connectionreset')                         // …mas a resposta se perde
  })
  await page.locator('#openChest').click()
  await page.locator('#status', { hasText: 'tentar recuperar esta abertura' }).waitFor({ timeout: 15000 })
  const chavePerdida = await pendente()
  assert.equal(chavePerdida, pedidos[2], 'resposta perdida: a chave é preservada para a nova tentativa')
  assert.equal(await progresso(), 3, 'o servidor já gravou a carta')
  const resposta3 = page.waitForResponse(r => r.url().endsWith('/api/draws') && r.request().method() === 'POST' && r.status() === 200)
  await page.locator('#openChest:not([hidden])').click()
  const recuperada = await (await resposta3).json()
  await page.locator('#rewardOverlay:not([hidden])').waitFor({ timeout: 15000 })
  await context.unroute('**/api/draws')
  assert.equal(pedidos[3], pedidos[2], 'nova tentativa com a mesma chave')
  assert.equal(recuperada.id, gravadoNoServidor.id, 'mesmo sorteio recuperado')
  assert.equal(recuperada.legend.id, gravadoNoServidor.legend.id)
  assert.equal(await progresso(), 3, 'sem carta duplicada')
  assert.equal(await pendente(), null, 'recuperada a resposta, a chave deixa de estar pendente')
  ok(`resposta perdida: chave preservada; nova tentativa com a mesma chave recupera ${recuperada.legend.id}, coleção continua 3/60`)

  // 4. Mesmo dia: a cota recusa (pelo servidor), na interface e por chamada direta.
  await page.locator('#rescanButton').click()
  await page.evaluate(() => { window.__camera.mostrar = false })
  await page.waitForTimeout(800)
  await page.evaluate(() => { window.__camera.mostrar = true })
  await page.locator('#status', { hasText: 'Você já recebeu a carta de hoje' }).waitFor({ timeout: 15000 })
  assert.ok(await page.locator('#openChest').isHidden())
  const direta = await context.request.post(`${origin}/api/draws`, { headers: { ...headers, 'Idempotency-Key': crypto.randomUUID(), 'X-Bau-Qr': codigo } })
  assert.equal(direta.status(), 409); assert.equal((await direta.json()).code, 'daily_draw_limit')
  assert.equal(await progresso(), 3)
  assert.deepEqual(errors, [])
  ok('mesmo dia: aviso da cota na câmera, botão oculto, API 409 daily_draw_limit, nada concedido')
  await context.close()
} finally { await browser.close() }
