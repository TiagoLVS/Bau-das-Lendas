// Integração da casa (experiência principal) com o site: aparições sem erro, rolagem para
// frente e para trás, olhar com o mouse para os dois lados, quadro da parede abrindo o
// registro correspondente no livro e acesso ao Álbum e aos marcadores.
//
// Histórico: até 29/11/2026 este teste exercitava a cena React World3D (canvas WebGL,
// ?assombracao=, arraste com botão direito, interiores 3D de quarto/banheiro). Essa cena
// deixou de ser usada na página inicial; a casa da main (public/casa/, CSS 3D) a substitui.
// O arraste com botão direito e os interiores 3D eram exclusivos da cena React e não existem
// na casa; as portas da casa continuam presentes e contadas na planta.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const browser = await chromium.launch({
  executablePath: process.env.EDITOR_TEST_BROWSER || undefined,
  headless: true,
  args: process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist'],
})
// A casa só é criada depois de "Entrar na casa"; o Álbum a descarrega e Fechar a recria.
async function waitHouse(page) {
  await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit, null, { timeout: 30000 })
  await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 30000 })
  return page.frame({ url: /\/casa\/index\.html/ })
}
async function openHouse(page) {
  await page.goto(origin)
  await page.getByRole('button', { name: 'Entrar na casa' }).click()
  return waitHouse(page)
}
try {
  // 1. Aparições da casa (atalhos de apresentação 1–9 e risada) não interrompem a cena.
  {
    const page = await browser.newPage({ viewport: { width: 1100, height: 750 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const house = await openHouse(page)
    await house.evaluate(() => Bau.corredor.entrar())
    await house.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 30000 })
    for (let n = 1; n <= 9; n++) { await house.evaluate(i => Bau.aparicoes.forcar(i), n); await page.waitForTimeout(400) }
    await page.waitForTimeout(3000)
    assert.deepEqual(errors, [], 'As aparições não podem interromper a casa')
    assert.ok(await house.evaluate(() => Bau.corredor.estado.dentro))
    console.log('Aparições 1–9 forçadas na casa sem erro JavaScript.')
    await page.close()
  }

  // 2. Rolagem, olhar com o mouse, retorno e Álbum.
  {
    const page = await browser.newPage({ viewport: { width: 1100, height: 750 } })
    const house = await openHouse(page)
    const frame = await page.locator('.casa-moldura').boundingBox()
    const z0 = await house.evaluate(() => Bau.corredor.estado.camZ)
    await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2)
    for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(150) }
    await house.waitForFunction(z => Bau.corredor.estado.camZ > z + 50, z0, { timeout: 15000 })
    const z1 = await house.evaluate(() => Bau.corredor.estado.camZ)
    await page.mouse.move(frame.x + 2, frame.y + frame.height / 2)
    await page.waitForTimeout(900)
    const yawLeft = await house.evaluate(() => Bau.corredor.estado.yaw)
    await page.mouse.move(frame.x + frame.width - 2, frame.y + frame.height / 2)
    await page.waitForTimeout(900)
    const yawRight = await house.evaluate(() => Bau.corredor.estado.yaw)
    assert.ok(Math.sign(yawLeft) !== Math.sign(yawRight) && Math.abs(yawLeft) > 5 && Math.abs(yawRight) > 5,
      `O mouse deve olhar para os dois lados (${yawLeft.toFixed(1)}°, ${yawRight.toFixed(1)}°)`)
    await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2)
    for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -500); await page.waitForTimeout(150) }
    await house.waitForFunction(z => Bau.corredor.estado.camZ < z - 50, z1, { timeout: 15000 })
    await house.waitForFunction(() => Math.abs(Bau.corredor.estado.camZ - Bau.corredor.estado.alvoZ) < 2, null, { timeout: 15000 })
    const z2 = await house.evaluate(() => Bau.corredor.estado.camZ)
    await page.waitForTimeout(900) // a casa informa a posição ao site a cada 700 ms
    await page.locator('.menu-principal').getByRole('button', { name: 'Álbum' }).click()
    await page.getByRole('dialog', { name: 'Grimório dos Esquecidos' }).waitFor()
    assert.equal(await page.locator('.casa-moldura').count(), 0, 'Sob o Álbum a casa é descarregada')
    await page.locator('.grimorio-fechar').click()
    const reaberta = await waitHouse(page)
    await reaberta.waitForFunction(z => Bau.pausado === false && Math.abs(Bau.corredor.estado.camZ - z) < 40, z2, { timeout: 15000 })
    console.log('Rolagem para frente e para trás, olhar para os dois lados, Álbum (descarrega) e retorno à casa no mesmo ponto aprovados.')
    await page.close()
  }

  // 3. Quadro da parede abre o registro correspondente no livro (lacrado sem sessão).
  {
    const page = await browser.newPage({ viewport: { width: 1100, height: 750 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const house = await openHouse(page)
    await house.evaluate(() => Bau.corredor.entrar())
    await house.waitForFunction(() => Bau.corredor.estado.dentro && Bau.corredor.estado.i === 0, null, { timeout: 30000 })
    await page.waitForTimeout(1500)
    const id = await house.evaluate(() => Bau.lendas[Bau.corredor.estado.i].id)
    const card = house.locator(`#mundo .carta[data-legend-id="${id}"]`)
    // O olhar da casa segue o mouse: como uma pessoa, aponta para o quadro, espera a câmera
    // assentar e só clica quando o quadro está de fato sob o cursor (hit-test real).
    const frameBox = await page.locator('.casa-moldura').boundingBox()
    const centro = () => card.evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .45 } })
    let alvo = null
    for (let tentativa = 0; tentativa < 10 && !alvo; tentativa++) {
      const c = await centro()
      await page.mouse.move(frameBox.x + Math.max(2, c.x), frameBox.y + Math.max(2, c.y), { steps: 4 })
      await page.waitForTimeout(700)
      const sob = await card.evaluate((el, [x, y]) => el.contains(document.elementsFromPoint(x, y)[0]), [Math.max(2, c.x), Math.max(2, c.y)])
      if (sob) alvo = c
    }
    assert.ok(alvo, 'O quadro da lenda atual deve ficar sob o cursor depois que a câmera assenta')
    await page.mouse.down(); await page.mouse.up()
    const record = JSON.parse(await (await page.request.get(`${origin}/lendas-ra.json`)).text()).find(l => l.id === id)
    await page.locator('.grimorio').waitFor()
    await page.locator('.grimorio-aviso', { hasText: record.nome }).waitFor()
    assert.equal(await page.locator('.posicao.revelada').count(), 0, 'Clique no cenário não concede carta')
    await page.locator('.grimorio-fechar').click()
    assert.match(await (await waitHouse(page)).locator('#planta-portas').textContent(), /PORTA/)
    await page.goto(`${origin}/?portais`)                  // endereço antigo leva ao QR do baú
    await page.locator('.portal-teste svg').waitFor()
    assert.equal(await page.locator('.portal-conta svg').count(), 0, 'sem conta não há QR do baú')
    assert.ok(await page.locator('.portal-conta').getByRole('button', { name: 'Entrar ou inscrever-se' }).isVisible())
    assert.deepEqual(errors, [])
    console.log(`Quadro "${record.nome}" abre o mesmo registro no livro sem conceder carta; portas na planta; RA acessível.`)
    await page.close()
  }
} finally { await browser.close() }
