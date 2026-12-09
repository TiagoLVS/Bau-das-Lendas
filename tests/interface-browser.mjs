// Composição da interface em várias telas: casa como página inicial, contador de registros,
// anterior/próximo e teclado na casa, marcadores (QR) e livro. API simulada: este teste
// não valida persistência (ver navegacao-browser.mjs e integration-browser.mjs).
//
// Histórico: até 29/11/2026 este teste percorria a "travessia" React (World3D) com o
// contador "Percurso pelas lendas". Essa cena deixou de ser a entrada (a main já levava
// para /casa/ ao rolar) e a casa da main foi restaurada como experiência principal; os
// mesmos comportamentos são verificados agora na casa.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const destination = 'tests/artifacts/interface'
const catalog = JSON.parse(await readFile('public/lendas-ra.json', 'utf8'))
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1'
await mkdir(destination, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.EDITOR_TEST_BROWSER || undefined,
  headless: true,
  // A casa (CSS 3D, ~7 mil nós) precisa de GPU para rodar em tempo real; sem GPU (SwiftShader) cai
  // para 2–3 fps e os testes expiram. BAU_TEST_SOFTWARE=1 força a renderização por software.
  args: process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist'],
})
const requested = process.argv.slice(2)
const sizes = [[1440, 900], [1024, 768], [390, 844], [360, 740], [844, 390], [667, 375]]
  .filter(([width, height]) => !requested.length || requested.includes(`${width}x${height}`))

function intersects(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}
async function boxOnScreen(locator, width, height, name) {
  const box = await locator.boundingBox()
  assert.ok(box, name)
  assert.ok(box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1,
    `${name} fora da tela: ${JSON.stringify(box)}`)
  return box
}
try {
  for (const [width, height] of sizes) {
    const label = `${width}x${height}`
    const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 760, hasTouch: width < 760, reducedMotion: 'no-preference' })
    // Fixture só para a revisão de interface: estes testes não validam persistência.
    await context.route('**/api/**', route => {
      const url = route.request().url()
      if (url.endsWith('/album')) return route.fulfill({ json: {
        positions: catalog.map(l => ({ numero: l.numero, unlocked: false, legend: null, collected_at: null })),
        progress: { total: 60, obtained: 0, remaining: 60, complete: false } } })
      if (url.endsWith('/legends')) return route.fulfill({ json: catalog })
      return route.fulfill({ status: 401, json: { detail: 'Entre na sua conta.' } })
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(60000)
    await page.goto(origin)
    // Tela inicial leve; a casa só é criada depois de "Entrar na casa".
    await page.locator('.limiar .botao-entrar, .limiar .botao-principal').first().waitFor()
    assert.equal(await page.locator('iframe').count(), 0, 'Sem casa na tela inicial')
    await page.screenshot({ path: `${destination}/${label}-inicio.png` })
    // Etapa 16: contexto com toque (celular) recebe a entrada direta, sem casa; o computador, a casa.
    const toque = width < 760
    if (toque) {
      assert.equal(await page.evaluate(() => document.documentElement.dataset.experiencia), 'direta')
      assert.equal(await page.getByRole('button', { name: /Entrar na casa/ }).count(), 0)
      await boxOnScreen(page.getByRole('link', { name: /Abrir câmera/ }), width, height, 'Abrir câmera')
      await boxOnScreen(page.getByRole('button', { name: /Ver álbum/ }), width, height, 'Ver álbum')
      await page.locator('.resumo-vazio', { hasText: 'Entre na sua conta' }).waitFor()
      assert.equal(await page.locator('iframe').count(), 0)
      await page.screenshot({ path: `${destination}/${label}-entrada-direta.png` })
    } else {
      await page.getByRole('button', { name: 'Entrar na casa' }).click()
      await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit)
      await page.locator('.casa-aviso').waitFor({ state: 'detached' })
      const house = page.frame({ url: /\/casa\/index\.html/ })
      const frame = await boxOnScreen(page.locator('.casa-moldura'), width, height, 'casa')
      const menu = await boxOnScreen(page.locator('.menu'), width, height, 'cabeçalho')
      assert.ok(frame.y >= menu.y + menu.height - 1, 'A casa começa abaixo do cabeçalho')
      const brand = await boxOnScreen(page.locator('.marca'), width, height, 'marca')
      const nav = await boxOnScreen(page.locator('.menu-principal'), width, height, 'menu')
      assert.ok(!intersects(brand, nav), 'Marca e navegação se sobrepõem')
      await page.screenshot({ path: `${destination}/${label}-entrada.png` })
      // Entrada da casa (a mesma do antigo "Explorar"): o corredor com a ficha do registro 1.
      await house.evaluate(() => Bau.corredor.entrar())
      await house.waitForFunction(() => Bau.corredor.estado.dentro && getComputedStyle(document.getElementById('ficha')).opacity === '1')
      const counter = house.locator('#ficha-num')
      // Espera a câmera chegar ao destino antes da próxima ação (como uma pessoa faria).
      const settle = () => house.waitForFunction(() => Math.abs(Bau.corredor.estado.camZ - Bau.corredor.estado.alvoZ) < 1 && !Bau.corredor.estado.auto)
      await house.waitForFunction(() => document.getElementById('ficha-num').textContent === 'REGISTRO 01 / 60')
      await settle()
      assert.ok(await house.locator('#btn-ant').isDisabled(), 'Anterior desativado no primeiro registro')
      await house.locator('#btn-prox').click()
      await house.waitForFunction(() => document.getElementById('ficha-num').textContent === 'REGISTRO 02 / 60')
      await settle()
      await page.locator('.casa-moldura').focus()
      await page.keyboard.press('ArrowDown')
      await house.waitForFunction(() => document.getElementById('ficha-num').textContent === 'REGISTRO 03 / 60')
      await settle()
      await house.locator('#btn-ant').click()
      await settle()
      await house.waitForFunction(() => document.getElementById('ficha-num').textContent === 'REGISTRO 02 / 60')
      assert.match(await counter.textContent(), /02 \/ 60/)
      // Ficha e rodapé da casa visíveis e sem colisão entre si (coordenadas da casa).
      const [ficha, rodape, vw, vh] = await house.evaluate(() => [
        document.getElementById('ficha').getBoundingClientRect().toJSON(),
        document.querySelector('#rodape .rodape-esq').getBoundingClientRect().toJSON(), innerWidth, innerHeight])
      assert.ok(ficha.y >= 0 && ficha.x + ficha.width <= vw + 1 && ficha.y + ficha.height <= vh + 1, `Ficha fora da casa ${JSON.stringify(ficha)}`)
      assert.ok(!intersects(ficha, rodape), 'Ficha e rodapé da casa se sobrepõem')
      await page.waitForTimeout(500)
      await page.screenshot({ path: `${destination}/${label}-corredor.png` })
    }
    // QR do baú sem sessão: só o QR de teste; o da conta pede para entrar.
    await page.goto(`${origin}/?qr=1`)
    await page.locator('.portal-teste svg').waitFor()
    assert.equal(await page.locator('.portal-qr svg').count(), 1)
    await page.locator('.portal-conta', { hasText: 'Entre para ver o seu' }).waitFor()
    await page.getByRole('button', { name: 'Fechar', exact: false }).first().click()
    // Álbum: o livro abre direto, com as 60 posições.
    await page.locator('.menu-principal').getByRole('button', { name: 'Álbum' }).click()
    await page.getByText('0/60', { exact: true }).waitFor()
    assert.equal(await page.locator('.posicao').count(), 60)
    await page.locator('.grimorio-fechar').click()
    assert.deepEqual(errors, [])
    console.log(`${label}: ${width < 760 ? 'entrada direta (sem casa)' : 'casa abaixo do cabeçalho, contador/anterior/próximo/teclado'}, dois QRs e livro aprovados.`)
    await context.close()
  }
} finally { await browser.close() }
