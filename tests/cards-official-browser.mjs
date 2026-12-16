// Cartas oficiais com autenticação e coleção reais, sem conta de demonstração nem credenciais fixas.
//
// Preparação reproduzível em banco de TESTES separado:
//   - a conta é criada pela API (cadastro real, senha aleatória, cookie HttpOnly, CSRF);
//   - as cartas ilustradas (public/card-art.js) são gravadas por backend/conta_teste.py no banco de testes
//     (o sorteio é aleatório e não permite montar esse cenário pela interface);
//   - ao final, só as contas criadas por esta execução são removidas.
// Requer: site em BAU_TEST_ORIGIN (padrão http://localhost:5175), API ligada ao banco de
// testes e BAU_TEST_DATABASE_URL apontando para ESSE banco. BAU_PYTHON: Python do venv.
// Uso: BAU_TEST_DATABASE_URL=postgresql+psycopg://... node tests/cards-official-browser.mjs
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { officialArtFiles } from '../public/card-art.js'

if (!process.env.BAU_TEST_DATABASE_URL) {
  console.error('Defina BAU_TEST_DATABASE_URL (banco de TESTES usado pela API). Nada foi executado.')
  process.exit(2)
}
const python = process.env.BAU_PYTHON || ['backend/.venv/bin/python', 'backend/.venv/Scripts/python.exe'].find(existsSync)
if (!python) { console.error('Defina BAU_PYTHON com o Python do venv do backend.'); process.exit(2) }
const helper = (...args) => execFileSync(python, ['conta_teste.py', ...args], { cwd: 'backend', env: process.env, encoding: 'utf8' })

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const destination = 'tests/artifacts/cards-official'
const ids = Object.keys(officialArtFiles)
// A casa só é criada depois de "Entrar na casa"; `!!` evita manter um handle do iframe removido.
async function waitHouse(page) {
  await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit && document.querySelector('.casa-moldura').contentWindow.Bau.lendas?.length === 60, null, { timeout: 30000 })
  await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 30000 })
  return page.frame({ url: /\/casa\/index\.html/ })
}
const ARTES = ids.length
// Desde 15/12/2026 as 60 lendas têm arte. Para continuar conferindo a prévia pública de uma carta LACRADA
// (virar não concede carta), a conta de teste recebe todas as ilustradas menos uma (migração 16/12/2026).
const LACRADA = 'kappa'
const concedidas = ids.filter(id => id !== LACRADA)
const CONCEDIDAS = concedidas.length
const created = []
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1'
await mkdir(destination, { recursive: true })

async function testAccount(request, name) {
  const credentials = { email: `cartas-${randomUUID()}@example.com`, password: randomUUID() }
  const response = await request.post(`${origin}/api/auth/register`, { headers,
    data: { username: name, email: credentials.email, password: credentials.password } })
  assert.equal(response.status(), 201)
  created.push(credentials.email)
  await request.post(`${origin}/api/auth/logout`, { headers })
  return credentials
}

const browser = await chromium.launch({ executablePath: process.env.EDITOR_TEST_BROWSER || undefined, headless: true,
  args: process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1365, height: 900 },
      isMobile: mobile, hasTouch: mobile, reducedMotion: mobile ? 'reduce' : 'no-preference' })
    const credentials = await testAccount(context.request, 'Teste de cartas')
    helper('conceder', '--email', credentials.email, '--ids', concedidas.join(','))
    const page = await context.newPage()
    page.setDefaultTimeout(30000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(`${origin}/?conta=1`)
    await page.getByLabel('E-mail', { exact: true }).fill(credentials.email)
    await page.getByLabel('Senha (10 a 128 caracteres)', { exact: true }).fill(credentials.password)
    await page.locator('.conta-texto').getByRole('button', { name: 'Entrar', exact: true }).click()
    await page.getByText('Bem-vindo, Teste de cartas.', { exact: false }).waitFor()
    const album = await (await context.request.get(`${origin}/api/album`)).json()
    const catalog = await (await context.request.get(`${origin}/api/legends`)).json()
    assert.deepEqual(album.positions.filter(p => p.unlocked).map(p => p.legend.id).sort(), [...concedidas].sort())

    // Cabeçalho atual: Início · Álbum · Câmera; conta à direita.
    const navigation = page.locator('.menu-principal')
    assert.deepEqual((await navigation.locator('> *').allTextContents()).map(t => t.trim()), ['Início', 'Álbum', 'Câmera'])
    assert.equal(await navigation.getByRole('link', { name: 'Câmera' }).getAttribute('href'), '/ra.html')
    await page.goto(`${origin}/?qr=1`)
    await page.locator('.portal-conta svg').waitFor()
    assert.equal(await page.locator('.portal-qr svg').count(), 2, 'com conta: QR do baú da conta + QR de teste')
    await page.locator('.portais .painel-topo .botao-discreto').click()
    await page.locator('.menu-usuario').click()
    await page.getByText('Bem-vindo, Teste de cartas.', { exact: false }).waitFor()
    await page.locator('.painel-topo .botao-discreto').click()
    await navigation.getByRole('button', { name: 'Álbum', exact: true }).click()
    await page.getByText(`${CONCEDIDAS}/60`, { exact: true }).waitFor()
    await page.locator('.grimorio-fechar').click()
    // Fechar o livro aberto da tela inicial volta a ela; a casa (computador), ao entrar, enxerga a mesma coleção
    // da conta. No celular (etapa 16) não há casa: a entrada direta mostra o mesmo total da conta.
    if (mobile) {
      await page.waitForFunction(n => new RegExp(`^\\s*${n}/60`).test(document.querySelector('.resumo-progresso')?.textContent ?? ''), CONCEDIDAS)
    } else {
      await page.getByRole('button', { name: 'Entrar na casa' }).click()
      const house = await waitHouse(page)
      await house.waitForFunction(artes => Bau.colecao.cards.size === artes, CONCEDIDAS)
    }
    // ?lendas (antigo dossiê) agora abre o livro.
    await page.goto(`${origin}/?lendas=1`)
    await page.getByText(`${CONCEDIDAS}/60`, { exact: true }).waitFor()

    // Mesa de cartas: artes, prévia pública × conquista, flip, ampliação.
    await page.goto(`${origin}/casa/cartas.html`)
    await page.waitForFunction(artes => document.querySelectorAll('#mesa .carta-x[data-unlocked="true"]').length === artes, CONCEDIDAS)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral na mesa de cartas')
    assert.equal(await page.locator('#mesa .mesa-registro details').count(), 60)
    // A ficha da mesa mostra origem e atributos; o relato completo só é lido no Álbum.
    const relatos = catalog.map(l => l.historia.split(/\n\n+/)[0].slice(0, 60))
    const textoMesa = await page.locator('#mesa').evaluate(el => el.textContent)
    assert.equal(relatos.filter(trecho => textoMesa.includes(trecho)).length, 0, 'a mesa não publica o relato das lendas')
    assert.equal(await page.locator('#mesa .ficha-leitura a').count(), CONCEDIDAS)
    assert.equal(await page.locator('#mesa [data-legend-id="loira-do-banheiro"]').locator('xpath=..').locator('.ficha-leitura a').getAttribute('href'), '/?album=1&carta=loira-do-banheiro')
    assert.match(await page.locator('#mesa [data-legend-id="kappa"]').locator('xpath=..').locator('.ficha-leitura').textContent(), /depois de a carta ser conquistada/)
    assert.equal(await page.locator('#mesa .carta-x').count(), 60, '60 cartas oficiais; o Saci deixou de ser carta de exposição (nº 02 desde 15/12/2026)')
    assert.equal(await page.locator('#mesa .carta-x[data-preview="true"]').count(), 60 - CONCEDIDAS)
    await page.locator('#mesa .cx-frente img').evaluateAll(images => images.forEach(image => { image.loading = 'eager' }))
    await page.waitForFunction(artes => [...document.querySelectorAll('#mesa .cx-frente img')].length === artes && [...document.querySelectorAll('#mesa .cx-frente img')].every(img => img.naturalWidth > 0), ARTES)
    for (const [id, file] of Object.entries(officialArtFiles)) {
      const image = page.locator(`#mesa [data-legend-id="${id}"] .cx-frente img`)
      assert.equal(await image.getAttribute('src'), `/casa/img/cartas/${file}`)
      assert.equal(await image.evaluate(img => getComputedStyle(img).objectFit), 'contain')
    }
    const preview = page.locator('#mesa [data-legend-id="kappa"]')
    assert.equal(await preview.getAttribute('data-unlocked'), 'false')
    assert.equal(await preview.getAttribute('data-preview'), 'true')
    assert.equal(await preview.locator('.cx-frente img').getAttribute('src'), `/casa/img/cartas/${officialArtFiles[LACRADA]}`, 'prévia pública mostra a arte oficial')
    if (mobile) await preview.tap(); else await preview.click()
    assert.equal(await preview.getAttribute('data-face'), 'verso')
    assert.equal(await (await context.request.get(`${origin}/api/album`)).json().then(result => result.positions.filter(p => p.unlocked).length), CONCEDIDAS,
      'virar uma prévia pública não conquista a carta')
    await page.getByRole('button', { name: 'AMPLIAR Kappa', exact: true }).click()
    await page.locator('#revelar:not([hidden])').waitFor()
    assert.match(await page.locator('#revelar-instrucao').textContent(), /PRÉVIA PÚBLICA/)
    // Controle de inclinação presente só em tela de toque (o efeito em si: inclinacao-browser.mjs).
    assert.equal(await page.locator('#revelar .inclinacao-controle').isVisible(), mobile)
    await page.getByRole('button', { name: 'VOLTAR ÀS CARTAS', exact: true }).click()
    await page.getByLabel('Pesquisar lenda ou origem').fill('Kisaragi Station')
    assert.equal(await page.locator('#mesa .mesa-registro:not([hidden])').count(), 1)
    await page.getByLabel('Pesquisar lenda ou origem').fill('')
    const loira = page.locator('#mesa [data-legend-id="loira-do-banheiro"]')
    assert.equal(await loira.getAttribute('data-face'), 'frente')
    if (mobile) await loira.tap(); else await loira.click()
    assert.equal(await loira.getAttribute('data-face'), 'verso')
    await loira.press('Space')
    assert.equal(await loira.getAttribute('data-face'), 'frente')
    await loira.press('Enter')
    assert.equal(await loira.getAttribute('data-face'), 'verso')
    const transition = await loira.locator('.cx-virador').evaluate(el => getComputedStyle(el).transitionDuration)
    assert.equal(transition, mobile ? '0s' : '1s')
    await page.screenshot({ path: `${destination}/${mobile ? 'mobile' : 'desktop'}-flip.png`, animations: 'disabled' })
    await page.reload()
    await page.waitForFunction(artes => document.querySelectorAll('#mesa .carta-x[data-unlocked="true"]').length === artes, CONCEDIDAS)
    await page.getByRole('button', { name: 'AMPLIAR Loira do Banheiro', exact: true }).click()
    await page.locator('#revelar:not([hidden])').waitFor()
    assert.equal(await page.locator('#revelar .carta-x').getAttribute('data-face'), 'frente')
    if (!mobile) {
      await page.setViewportSize({ width: 844, height: 390 })
      const modalCard = await page.locator('#revelar .carta-x').boundingBox()
      assert.ok(modalCard.y >= 0 && modalCard.y + modalCard.height <= 390)
      await page.locator('#revelar-fechar').click()
      await page.setViewportSize({ width: 1365, height: 900 })
    } else await page.locator('#revelar-fechar').click()
    // O Saci deixou de ser exposição (15/12/2026): é uma lenda do catálogo, aberta como prévia pública.
    await page.goto(`${origin}/casa/cartas.html?carta=saci-perere`)
    await page.locator('#revelar:not([hidden])').waitFor()
    assert.doesNotMatch(await page.locator('#revelar-instrucao').textContent(), /EXPOSIÇÃO/)

    // Livro: posições, cartas reveladas e flip da carta ilustrada.
    await page.goto(`${origin}/?album=1`)
    await page.getByText(`${CONCEDIDAS}/60`, { exact: true }).waitFor()
    assert.equal(await page.locator('.posicao').count(), 60)
    assert.equal(await page.locator('.posicao.revelada').count(), CONCEDIDAS)
    await page.getByRole('button', { name: 'Próxima folha', exact: true }).click()
    await page.getByRole('button', { name: 'Abrir carta Loira do Banheiro', exact: true }).click()
    // Etapa 10.4: na inspeção do Álbum quem vira é a carta inteira; desde a etapa 13 ela tem duas faces
    // (frente = arte oficial inteira, verso = relato). A arte não é um botão próprio. Teclado: a legenda
    // "… na carta para virar" é o botão.
    const faceInspecao = async () => ({ Frente: 1, Verso: 2 })[/(Frente|Verso)\s*$/.exec(await page.locator('.inspecao-topo small').textContent())?.[1]]
    const reactCard = page.locator('.inspecao-carta .carta2-arte')
    await reactCard.waitFor()
    assert.equal(await reactCard.getAttribute('role'), null, 'a arte não é um botão próprio')
    assert.equal(await faceInspecao(), 1)
    await reactCard.click()
    assert.equal(await faceInspecao(), 2, 'clique na arte ilustrada mostra o verso')
    await page.getByRole('button', { name: /na carta para virar/ }).press('Enter')
    assert.equal(await faceInspecao(), 1, 'Enter na legenda volta à frente')
    await page.screenshot({ path: `${destination}/${mobile ? 'mobile' : 'desktop'}-grimorio.png`, animations: 'disabled' })
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')

    if (mobile) {
      // Etapa 16: no celular a casa não existe. A entrada direta mostra o contador da conta e a última carta
      // recebida (pela data do servidor); tocar nela abre o Álbum nessa carta. Nenhum recurso do cenário.
      const pedidos = []; context.on('request', r => pedidos.push(new URL(r.url()).pathname))
      await page.goto(origin)
      assert.equal(await page.getByRole('button', { name: /Entrar na casa/ }).count(), 0, 'sem "Entrar na casa" no celular')
      await page.waitForFunction(n => new RegExp(`^\\s*${n}/60`).test(document.querySelector('.resumo-progresso')?.textContent ?? ''), CONCEDIDAS)
      const nomeUltima = await page.locator('.resumo-ultima-nome').textContent()
      assert.ok(catalog.some(l => l.nome === nomeUltima), `última carta do catálogo: ${nomeUltima}`)
      await page.locator('.resumo-ultima').click()
      await page.locator('.inspecao-carta').waitFor()
      assert.match(await page.locator('.inspecao-carta').getAttribute('aria-label'), new RegExp(nomeUltima))
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape')
      assert.deepEqual(pedidos.filter(c => c.startsWith('/casa/') && !c.startsWith('/casa/img/cartas/')), [], 'nenhum recurso da casa')
      assert.equal(await page.locator('iframe').count(), 0)
    } else {
      // Casa: 60 quadros (sem exposição), mesma ordem do catálogo, jardim ↔ corredor, e a carta
      // conquistada aberta da casa direto na leitura do livro (antes: dossiê próprio da casa).
      await page.goto(origin)
      await page.getByRole('button', { name: 'Entrar na casa' }).click()
      let casa = await waitHouse(page)
      await casa.waitForFunction(artes => Bau.lendas?.length === 60 && Bau.colecao.cards.size === artes, CONCEDIDAS)
      // Os quadros ficam em trechos montados sob demanda: todos registrados, só os próximos no DOM.
      const quadros = await casa.evaluate(() => Bau.trechos.quadros())
      assert.equal(quadros.filter(id => !id.startsWith('exposicao:')).length, 60)
      assert.equal(new Set(quadros).size, 60)
      assert.ok(!quadros.some(id => id.startsWith('exposicao:')))
      assert.ok(await casa.locator('#mundo .carta[data-legend-id]').count() < 60, 'quadros distantes não ficam montados')
      assert.ok(await casa.locator('.j-fachada').count() > 0)
      const houseIds = await casa.evaluate(() => Bau.lendas.map(l => [l.id, l.numero]))
      assert.deepEqual(houseIds, catalog.map(l => [l.id, l.numero]))
      assert.equal(new Set(houseIds.map(l => l[0])).size, 60)
      const frame = await page.locator('.casa-moldura').boundingBox()
      await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2)
      for (let i = 0; i < 18 && !await casa.evaluate(() => Bau.corredor.estado.dentro); i++) {
        await page.mouse.wheel(0, 500); await page.waitForTimeout(100)
      }
      await casa.waitForFunction(() => Bau.corredor.estado.dentro)
      // Usa os controles existentes, sem ajustar a câmera por script.
      for (let i = 0; i < 12 && await casa.evaluate(() => Bau.corredor.estado.i > 0); i++) {
        await casa.locator('#btn-ant').click(); await page.waitForTimeout(200)
      }
      await casa.waitForFunction(() => Bau.corredor.estado.i === 0)
      await casa.locator('#btn-dossie').click()
      await page.locator('.inspecao-carta[aria-label="Carta Loira do Banheiro"]').waitFor()
      const bookCard = page.locator('.inspecao-carta .carta2-arte')
      assert.equal(await faceInspecao(), 1)
      await bookCard.click()
      assert.equal(await faceInspecao(), 2, 'aberta pela casa: clique na arte mostra o verso')
      await page.screenshot({ path: `${destination}/${mobile ? 'mobile' : 'desktop'}-corredor-livro.png`, animations: 'disabled' })
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      casa = await waitHouse(page) // o livro aberto pela casa, ao fechar, recria a casa no mesmo ponto
      await casa.waitForFunction(() => Bau.pausado === false && Bau.corredor.estado.dentro && Bau.corredor.estado.i === 0)
      for (let i = 0; i < 22 && await casa.evaluate(() => Bau.corredor.estado.camZ > -4500); i++) {
        await page.mouse.wheel(0, -500); await page.waitForTimeout(100)
      }
      await casa.waitForFunction(() => !Bau.corredor.estado.dentro && Bau.corredor.estado.camZ < -4500)
    }
    await page.goto(`${origin}/casa/cartas.html`)
    await page.locator('.topo nav').getByRole('link', { name: 'Álbum', exact: true }).click()
    await page.getByText(`${CONCEDIDAS}/60`, { exact: true }).waitFor()
    assert.deepEqual(errors, [])
    console.log(`${mobile ? 'Celular emulado com movimento reduzido' : 'Desktop'}: ${ARTES} imagens, ${CONCEDIDAS} cartas concedidas + 1 prévia lacrada, flip/toque/teclado, persistência, ${mobile ? 'entrada direta com contador e última carta (sem casa)' : 'livro e casa (jardim ↔ corredor, leitura no livro)'} APROVADOS.`)
    await context.close()
  }

  // Arquivos do backend nunca servidos pelo site (nem no dev nem no build).
  const context = await browser.newContext()
  for (const path of ['/backend/.env', '/backend/app/main.py', '/backend/conta_teste.py']) {
    const privateResponse = await context.request.get(`${origin}${path}`)
    const body = await privateResponse.text()
    assert.ok(!/DATABASE_URL|JWT_SECRET|from fastapi|import |def /.test(body), `${path} não pode ser servido`)
  }
  // Isolamento: outra conta não vê a coleção; localStorage não concede cartas.
  const first = await testAccount(context.request, 'Primeira conta')
  helper('conceder', '--email', first.email, '--ids', ids.join(','))
  const other = await testAccount(context.request, 'Isolamento cartas')
  await context.request.post(`${origin}/api/auth/login`, { headers, data: other })
  const page = await context.newPage()
  await page.goto(origin)
  await page.evaluate(list => localStorage.setItem('bau-grimorio', JSON.stringify(list)), ids)
  await page.goto(`${origin}/casa/cartas.html?carta=loira-do-banheiro`)
  await page.getByText('Coleção de Isolamento cartas.', { exact: false }).waitFor()
  assert.equal(await page.locator('#mesa [data-unlocked="true"]').count(), 0)
  assert.ok(await page.locator('#revelar').isHidden())
  assert.equal(await page.locator('#mesa .cx-frente img').count(), ARTES, 'As artes oficiais são públicas; localStorage não concede cartas')
  await context.request.post(`${origin}/api/auth/login`, { headers, data: first })
  await page.evaluate(() => dispatchEvent(new Event('focus')))
  await page.waitForFunction(artes => document.querySelectorAll('#mesa [data-unlocked="true"]').length === artes, ARTES)
  await context.request.post(`${origin}/api/auth/logout`, { headers })
  await page.evaluate(() => dispatchEvent(new Event('focus')))
  await page.waitForFunction(() => document.querySelectorAll('#mesa [data-unlocked="true"]').length === 0)
  await page.route('**/api/legends', route => route.abort())
  await page.goto(`${origin}/casa/cartas.html`)
  await page.waitForFunction(() => document.querySelectorAll('#mesa .mesa-registro details').length === 60)
  assert.match(await page.locator('#collection-status').textContent(), /arquivo oficial/)
  assert.equal(await page.locator('#mesa .carta-x[data-unlocked="true"]').count(), 0)
  await context.close()
  console.log('Isolamento, troca de conta, logout e rejeição de coleção forjada no localStorage APROVADOS.')
} finally {
  await browser.close()
  if (created.length) console.log(helper('remover', ...created.flatMap(email => ['--email', email])).trim())
}
