// Inclinação da carta em foco (public/card-tilt.js) com eventos de orientação SIMULADOS.
// Não substitui o teste em aparelho físico. Requer Vite em BAU_TEST_ORIGIN.
// Uso: node tests/inclinacao-browser.mjs
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const browser = await chromium.launch({ executablePath: process.env.EDITOR_TEST_BROWSER || undefined, headless: true })
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const results = []
// O Chromium atual também expõe DeviceOrientationEvent.requestPermission(); sem um
// aparelho real ele responde "denied". Nos cenários com sensor, simulamos a concessão.
async function phoneContext(extra = {}, permission = 'granted') {
  const context = await browser.newContext({ ...phone, ...extra })
  await context.addInitScript(answer => {
    if (window.DeviceOrientationEvent) window.DeviceOrientationEvent.requestPermission = async () => answer
  }, permission)
  return context
}
const ok = message => { results.push(message); console.log('ok -', message) }

async function openLargeCard(context) {
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${origin}/casa/cartas.html`)
  await page.locator('.mesa-registro .filtro').first().waitFor()
  await page.locator('.mesa-registro .filtro').first().click()
  await page.locator('#revelar .carta-grande').waitFor()
  return { page, errors }
}
const orient = (page, beta, gamma) => page.evaluate(([b, g]) =>
  window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: b, gamma: g, alpha: 0 })), [beta, gamma])
const angles = page => page.locator('#revelar .carta-grande').evaluate(el =>
  [parseFloat(el.style.getPropertyValue('--rx')) || 0, parseFloat(el.style.getPropertyValue('--ry')) || 0])

try {
  // 1. Eventos simulados: calibração, limite, suavização, flip independente.
  {
    const context = await phoneContext()
    const { page, errors } = await openLargeCard(context)
    const button = page.locator('#revelar .inclinacao-botao')
    assert.equal(await button.isVisible(), true, 'controle visível em tela de toque')
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    await orient(page, 40, 5) // posição inicial = neutra
    // Conta escritas de estilo e quadros enquanto 120 eventos chegam em rajada.
    await page.evaluate(() => {
      const card = document.querySelector('#revelar .carta-grande')
      window.__writes = 0; window.__frames = 0; window.__counting = true
      new MutationObserver(list => { window.__writes += list.length }).observe(card, { attributes: true, attributeFilter: ['style'] })
      const tick = () => { if (!window.__counting) return; window.__frames++; requestAnimationFrame(tick) }
      requestAnimationFrame(tick)
    })
    for (let i = 0; i < 120; i++) await orient(page, 40 + 80, 5 + 60) // giro exagerado
    await page.waitForTimeout(900)
    const { writes, frames } = await page.evaluate(() => { window.__counting = false; return { writes: window.__writes, frames: window.__frames } })
    const [rx, ry] = await angles(page)
    assert.ok(Math.abs(rx) <= 10.01 && Math.abs(ry) <= 10.01, `ângulos limitados: ${rx}, ${ry}`)
    assert.ok(Math.abs(rx) > 8 && Math.abs(ry) > 8, `ângulos devem se aproximar do limite: ${rx}, ${ry}`)
    // Cada quadro grava --rx e --ry (2 mutações); nunca mais que isso por quadro.
    assert.ok(writes <= frames * 2 + 4, `escritas (${writes}) acima de 2 por quadro (${frames} quadros)`)
    ok(`ângulos limitados a ±10° (${rx.toFixed(1)}°, ${ry.toFixed(1)}°); ${writes} escritas de estilo em ${frames} quadros para 120 eventos`)
    // Virar continua funcionando e não apaga a inclinação (wrappers separados).
    await page.locator('#revelar .carta-grande').tap()
    assert.equal(await page.locator('#revelar .carta-grande').getAttribute('data-face'), 'verso')
    assert.match(await page.locator('#revelar .cx-virador').getAttribute('style'), /rotateY\(180deg\)/)
    const [rx2] = await angles(page)
    assert.ok(Math.abs(rx2) > 8, 'flip não sobrescreve a inclinação')
    assert.match(await page.locator('#revelar .cx-inclina').evaluate(el => getComputedStyle(el).transform), /matrix3d/)
    ok('virar frente/verso continua funcionando com a inclinação ativa (transforms em elementos diferentes)')
    // Desativar volta ao neutro; fechar remove controle e listeners.
    await button.click()
    assert.deepEqual(await angles(page), [0, 0])
    await button.click()
    await page.locator('#revelar-fechar').click()
    assert.equal(await page.locator('.inclinacao-controle').count(), 0, 'controle removido ao fechar')
    await orient(page, 10, 10)
    assert.deepEqual(errors, [])
    ok('desativar zera a inclinação; fechar a carta remove controle e listeners sem erros')
    await context.close()
  }

  // 2. Permissão recusada (API de permissão simulada).
  {
    const context = await phoneContext({}, 'denied')
    const { page } = await openLargeCard(context)
    await page.locator('#revelar .inclinacao-botao').click()
    await page.locator('#revelar .inclinacao-aviso', { hasText: 'recusada' }).waitFor()
    assert.equal(await page.locator('#revelar .inclinacao-botao').getAttribute('aria-pressed'), 'false')
    await page.locator('#revelar .carta-grande').tap()
    assert.equal(await page.locator('#revelar .carta-grande').getAttribute('data-face'), 'verso')
    ok('permissão recusada: aviso exibido, efeito desligado e carta continua virando')
    await context.close()
  }

  // 3. Permissão concedida via requestPermission chamada no gesto.
  {
    const context = await browser.newContext(phone)
    await context.addInitScript(() => {
      window.__permissionCalls = 0
      window.DeviceOrientationEvent.requestPermission = async () => { window.__permissionCalls++; return 'granted' }
    })
    const { page } = await openLargeCard(context)
    await page.locator('#revelar .inclinacao-botao').click()
    assert.equal(await page.evaluate(() => window.__permissionCalls), 1)
    assert.equal(await page.locator('#revelar .inclinacao-botao').getAttribute('aria-pressed'), 'true')
    ok('requestPermission() é chamado no toque em "Ativar movimento"')
    await context.close()
  }

  // 4. Sem sensores: nenhum evento chega.
  {
    const context = await phoneContext()
    const { page } = await openLargeCard(context)
    await page.locator('#revelar .inclinacao-botao').click()
    await page.locator('#revelar .inclinacao-aviso', { hasText: 'Nenhum sensor' }).waitFor({ timeout: 4000 })
    assert.equal(await page.locator('#revelar .inclinacao-botao').getAttribute('aria-pressed'), 'false')
    ok('sem leituras do sensor em 1,5 s: efeito desliga com aviso')
    await context.close()
  }

  // 5. Movimento reduzido do sistema bloqueia; a preferência herdada do antigo botão de
  //    ondas (removido) não bloqueia mais.
  {
    const context = await phoneContext({ reducedMotion: 'reduce' })
    const { page } = await openLargeCard(context)
    await page.locator('#revelar .inclinacao-botao').click()
    await page.locator('#revelar .inclinacao-aviso', { hasText: 'Movimento reduzido' }).waitFor()
    assert.equal(await page.locator('#revelar .inclinacao-botao').getAttribute('aria-pressed'), 'false')
    await context.close()
    const legacy = await phoneContext()
    await legacy.addInitScript(() => localStorage.setItem('bau-das-lendas-movimento-reduzido', 'true'))
    const second = await openLargeCard(legacy)
    await second.page.locator('#revelar .inclinacao-botao').click()
    assert.equal(await second.page.locator('#revelar .inclinacao-botao').getAttribute('aria-pressed'), 'true')
    ok('movimento reduzido do sistema mantém a inclinação desligada; preferência herdada do botão removido não bloqueia')
    await legacy.close()
  }

  // 6. Desktop: sem controle de sensor; efeito por ponteiro existente continua.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const { page } = await openLargeCard(context)
    assert.equal(await page.locator('#revelar .inclinacao-controle').isHidden(), true)
    const box = await page.locator('#revelar .carta-grande').boundingBox()
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.1)
    const [rx, ry] = await angles(page)
    assert.ok(rx !== 0 || ry !== 0, 'ponteiro inclina a carta no desktop')
    ok('desktop: controle de sensor oculto; inclinação por ponteiro preservada')
    await context.close()
  }

  // 7. Grimório (React): carta conquistada em inspeção, wrapper de inclinação separado da troca de faces.
  {
    const context = await phoneContext()
    const headers = { Origin: origin, 'X-Bau-Request': '1' }
    await context.request.post(`${origin}/api/auth/register`, { headers,
      data: { username: 'Inclinação', email: `tilt-${Date.now()}@example.com`, password: 'senha-de-teste-123' } })
    const qrHeader = { 'X-Bau-Qr': (await (await context.request.get(`${origin}/api/qr`)).json()).token }
    await context.request.post(`${origin}/api/draws`, { headers: { ...headers, ...qrHeader, 'Idempotency-Key': `tilt-${Date.now()}` } })
    const page = await context.newPage()
    await page.goto(`${origin}/?album=1`)
    await page.getByText('1/60', { exact: true }).waitFor()
    const card = page.locator('.posicao.revelada').first()
    for (let i = 0; i < 12 && !await card.isVisible(); i++) {
      await page.getByRole('button', { name: 'Próxima folha', exact: true }).click()
      await page.waitForTimeout(1150)
    }
    await card.click()
    const button = page.locator('.inspecao-movimento .inclinacao-botao')
    await button.click()
    await orient(page, 30, 0)
    for (let i = 0; i < 40; i++) await orient(page, 50, 20)
    await page.waitForTimeout(600)
    const tilt = await page.locator('.inspecao-inclinacao').evaluate(el => [parseFloat(el.style.getPropertyValue('--rx')), parseFloat(el.style.getPropertyValue('--ry'))])
    assert.ok(Math.abs(tilt[0]) > 5 && Math.abs(tilt[1]) > 5, `inclinação no Grimório: ${tilt}`)
    await page.getByRole('button', { name: /na carta para virar/ }).click()
    // Etapa 13: carta de duas faces; o verso (resumo) substitui o antigo título "O relato" da terceira face.
    await page.locator('.inspecao [data-face="verso"]').waitFor()
    assert.ok(Math.abs(parseFloat(await page.locator('.inspecao-inclinacao').evaluate(el => el.style.getPropertyValue('--rx')))) > 5)
    await page.keyboard.press('Escape')
    await page.locator('.inspecao').waitFor({ state: 'detached' })
    assert.equal(await page.locator('.inclinacao-controle').count(), 0)
    ok('Grimório: inclinação na carta em inspeção, virar pela legenda acessível (o antigo botão "Virar carta" saiu na etapa 10), controle removido ao fechar')
    await context.close()
  }
} finally {
  await browser.close()
}
console.log(`\n${results.length} verificações de inclinação aprovadas (eventos simulados; aparelho físico não testado).`)
