// Descobertas e imagens reais, sem respostas de API simuladas.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { officialArtFiles } from '../public/card-art.js'
const ARTES = Object.keys(officialArtFiles).length
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

// Cenário de 59 cartas montado direto no banco de TESTES (backend/conta_teste.py; datadas no
// passado, não consomem a carta do dia) + 1 sorteio real pela API. Exige BAU_TEST_DATABASE_URL.
const python = process.env.BAU_PYTHON || ['backend/.venv/bin/python', 'backend/.venv/Scripts/python.exe'].find(existsSync)
if (!python || !process.env.BAU_TEST_DATABASE_URL) { console.error('Defina BAU_PYTHON e BAU_TEST_DATABASE_URL (banco de testes).'); process.exit(2) }
const helper = (...args) => execFileSync(python, ['conta_teste.py', ...args], { cwd: 'backend', env: process.env, encoding: 'utf8' })

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const headers = { Origin: origin, 'X-Bau-Request': '1' }
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1'
await mkdir('tests/artifacts/integration', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.EDITOR_TEST_BROWSER || undefined, headless: true,
  args: process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
try {
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 } })
  const email = `assets-${randomUUID()}@example.com`
  const response = await context.request.post(`${origin}/api/auth/register`, { headers,
    data: { username: 'Auditoria de imagens', email, password: randomUUID() } })
  assert.equal(response.status(), 201)
  const user = await response.json()
  // Uma carta por dia: 59 cartas pelo helper do banco de testes e a última (Loira) pelo sorteio real.
  const catalogo = await (await context.request.get(`${origin}/api/legends`)).json()
  helper('conceder', '--email', email, '--ids', catalogo.map(l => l.id).filter(id => id !== 'loira-do-banheiro').join(','))
  const loiraKey = 'assets-loira'
  const qrHeader = { 'X-Bau-Qr': (await (await context.request.get(`${origin}/api/qr`)).json()).token }
  const sorteio = await context.request.post(`${origin}/api/draws`, { headers: { ...headers, ...qrHeader, 'Idempotency-Key': loiraKey } })
  assert.equal(sorteio.status(), 200)
  const draw = await sorteio.json()
  assert.equal(draw.legend.id, 'loira-do-banheiro', 'a última carta restante sempre sai')
  assert.equal(draw.complete, true)
  // Segunda abertura com outra chave: coleção completa, sem novo registro nem carta.
  const depois = await (await context.request.post(`${origin}/api/draws`, { headers: { ...headers, ...qrHeader, 'Idempotency-Key': 'assets-depois' } })).json()
  assert.equal(depois.complete, true); assert.equal(depois.legend, null)
  const page = await context.newPage()
  page.on('pageerror', error => console.error('Erro JavaScript:', error.message))
  page.setDefaultTimeout(20000)
  await page.goto(`${origin}/?album=1`)
  await page.getByText('60/60', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Próxima folha', exact: true }).click()
  const image = page.locator('.posicao[data-posicao="1"] img')
  await image.waitFor()
  await page.waitForFunction(() => document.querySelector('.posicao[data-posicao="1"] img')?.naturalWidth > 0)
  assert.equal(await image.getAttribute('src'), '/casa/img/cartas/loira.jpg')
  assert.equal(await image.evaluate(img => getComputedStyle(img).objectFit), 'contain')
  assert.match(await image.getAttribute('alt'), /Loira do Banheiro/)
  await page.getByRole('button', { name: 'Abrir carta Loira do Banheiro', exact: true }).click()
  await page.waitForFunction(() => document.querySelector('.inspecao-carta .carta2-arte')?.naturalWidth > 0)
  await page.screenshot({ path: 'tests/artifacts/integration/loira-arte.png', animations: 'disabled' })
  // Duas faces (etapa 13): a legenda leva ao verso (relato resumido) e de volta à frente.
  await page.getByRole('button', { name: /na carta para virar/ }).click()
  await page.locator('.inspecao-carta .carta2[data-face="verso"] .carta2-resumo').waitFor()
  await page.getByRole('button', { name: /na carta para virar/ }).click()
  await page.locator('.inspecao-carta .carta2[data-face="frente"]').waitFor()
  await page.goto(origin)
  // O índice do dossiê foi removido (navegação de 30/11/2026); a mesma cobertura agora é
  // no livro: 60 posições reveladas, 8 com arte oficial, e cada arte carrega de fato.
  await page.locator('.menu-principal').getByRole('button', { name: 'Álbum', exact: true }).click()
  await page.getByText('60/60', { exact: true }).waitFor()
  assert.equal(await page.locator('.posicao.revelada').count(), 60)
  assert.equal(await page.locator('.posicao img').count(), ARTES)
  for (const src of await page.locator('.posicao img').evaluateAll(images => images.map(img => img.getAttribute('src')))) {
    const response = await page.request.get(`${origin}${src}`)
    assert.equal(response.status(), 200, src)
    assert.match(response.headers()['content-type'], /^image\//)
  }
  await page.locator('.grimorio-fechar').click()
  // Recupera na RA o sorteio real da Loira pela mesma chave, sem alterar a coleção.
  await page.goto(`${origin}/?qr=1`)
  await page.locator('.portal-conta svg').waitFor()
  const qr = await page.locator('.portal-conta svg').evaluate(async svg => {
    const image = new Image(); image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
    await image.decode()
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 800
    canvas.getContext('2d').drawImage(image, 0, 0, 800, 800)
    return canvas.toDataURL()
  })
  await context.addInitScript(({ qr, userId, key }) => {
    if (location.pathname !== '/ra.html') return
    sessionStorage.setItem(`bau-pending-draw:${userId}`, key)
    const image = new Image(); image.src = qr
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720
    navigator.mediaDevices.getUserMedia = async () => {
      await image.decode()
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#888'; ctx.fillRect(0, 0, 1280, 720)
      ctx.drawImage(image, 390, 110, 500, 500)
      return canvas.captureStream(15)
    }
  }, { qr, userId: user.id, key: loiraKey })
  await page.goto(`${origin}/ra.html`)
  await page.locator('#start').click()
  await page.locator('#openChest:not([hidden])').waitFor()
  await page.locator('#openChest').click()
  await page.locator('#rewardOverlay:not([hidden])').waitFor()
  await page.waitForFunction(() => document.querySelector('#cardStage .carta2-arte')?.naturalWidth > 0)
  assert.match(await page.locator('#cardStage .carta2-arte').getAttribute('src'), /loira\.jpg/)
  await page.screenshot({ path: 'tests/artifacts/integration/loira-ra.png', animations: 'disabled' })
  // Falha de transporte da imagem, mantendo a API e a coleção reais.
  // Simula arte ausente em todos os formatos servidos (JPG original e variante WebP do srcset).
  await context.route(/\/casa\/img\/cartas\/[^/]+\.(jpg|webp)$/, route => route.abort())
  await page.goto(`${origin}/?album=1`)
  await page.getByText('60/60', { exact: true }).waitFor().catch(async error => {
    console.error('Aviso do álbum:', await page.locator('.grimorio-aviso').allTextContents())
    await page.screenshot({ path: 'tests/artifacts/integration/fallback-error.png' })
    throw error
  })
  await page.locator('.posicao[data-posicao="1"] [role="img"]').waitFor({ state: 'attached' })
  await page.getByRole('button', { name: 'Próxima folha', exact: true }).click()
  await page.getByRole('button', { name: 'Abrir carta Loira do Banheiro', exact: true }).click()
  // Imagem indisponível: a frente vira a carta sem arte, com o nome legível (sem tela quebrada).
  await page.locator('.inspecao-carta .carta2[data-arte="falhou"] .carta2-pendente').waitFor()
  await page.screenshot({ path: 'tests/artifacts/integration/loira-fallback.png', animations: 'disabled' })
  await page.goto(`${origin}/casa/cartas.html`)
  await page.waitForFunction(() => document.getElementById('contagem')?.textContent === '60')
  // Antes esperava 8 desbloqueadas, mas esta conta tem as 60: a expectativa contradizia a
  // própria mensagem. O correto: 60 desbloqueadas, ARTES com arte oficial, as demais sem arte.
  assert.equal(await page.locator('#mesa .carta-x[data-unlocked="true"]').count(), 60, 'O progresso inclui as 60 cartas')
  // Neste ponto as imagens estão bloqueadas pela simulação de falha acima: as cartas com arte
  // mostram o aviso de imagem indisponível, sem tela quebrada.
  assert.equal(await page.locator('#mesa .carta-x[data-unlocked="true"] .cx-frente').filter({ has: page.locator('img, .cx-ausente:text("Imagem indisponível")') }).count(), ARTES, 'só as cartas com arte oficial')
  assert.equal(await page.locator('#mesa .carta-x[data-unlocked="true"] .cx-ausente', { hasText: 'Arte ainda não fornecida' }).count(), 60 - ARTES)
  await context.close()

  const anonymous = await browser.newContext()
  const unauthPage = await anonymous.newPage()
  await unauthPage.goto(`${origin}/ra.html`)
  // Sem conta a câmera abre em prévia; a leitura do QR pede login (com retorno à câmera).
  const loginLink = unauthPage.getByRole('link', { name: 'Entrar para ler o QR', exact: true })
  await loginLink.click()
  await unauthPage.getByLabel('E-mail', { exact: true }).waitFor()
  await anonymous.close()
  console.log('APROVADO: 60 cartas únicas persistidas; artes responsivas no catálogo/Grimório/RA; recuperação idempotente da Loira; frente e verso; fallback em falha de imagem; link "Entrar para ler o QR" da câmera clicável. Câmera sintética.')
} finally { await browser.close() }
