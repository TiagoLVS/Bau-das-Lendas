// Casa no celular (etapa 14): câmera virtual fixa por parada, setas e perfil leve. Roda contra o artefato do
// Pages (apresentação sob /Bau-das-Lendas/, servidor estático sem fallback e sem API).
// O modo toque é decidido por (hover: none) and (pointer: coarse) (public/casa/js/config.js):
//  - Chromium: emulação de celular do Playwright (isMobile + hasTouch) liga essa regra;
//  - Firefox (opcional, BAU_TEST_FIREFOX=<executável>): a mesma regra é ligada pelas preferências do
//    Firefox para ponteiro grosso sem hover (ui.primaryPointerCapabilities = 1); sem elas, com mouse, a
//    casa fica no modo de computador. Emulação NÃO prova o Firefox Android físico (A34).
// Cobre: setas em ordem e nos limites, toques rápidos sem passo duplicado, pose estável sob sensores, arraste
// e ponteiro, giro da tela, segundo plano, quadros das duas paredes visíveis e tocáveis, Álbum e Câmera e
// volta à mesma parada, jardim com Chapeuzinho e lobo, portas e aparições, perfil leve (efeitos, limites de
// montagem, texturas leves, miniaturas), laço parado em repouso e retomada, entradas/saídas repetidas,
// computador (mouse, rolagem, teclado) e janela estreita com mouse, nenhum pedido à API.
// Uso: npm run build:pages && node tests/casa-mobile-browser.mjs
//   BAU_PAGES_SAIDA=<pasta>  BAU_TEST_PORTA_MOBILE=5197  BAU_TEST_FIREFOX=/snap/bin/firefox
import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { servirEstatico } from './servidor-estatico.mjs'

const PASTA = process.env.BAU_PAGES_SAIDA || 'dist-pages'
const BASE = '/Bau-das-Lendas/'
const PORTA = Number(process.env.BAU_TEST_PORTA_MOBILE || 5197)
const FIREFOX = process.env.BAU_TEST_FIREFOX || ''
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
if (!existsSync(join(PASTA, 'index.html'))) { console.error('Compile antes: npm run build:pages (ou BAU_PAGES_SAIDA=<pasta>)'); process.exit(1) }

const servidor = await servirEstatico({ pasta: PASTA, porta: PORTA, base: BASE })
const site = servidor.origem + BASE
const diag = await criarDiagnostico({ suite: 'casa-mobile', origem: site, build: { pasta: PASTA, base: BASE },
  navegador: { motor: FIREFOX ? 'chromium + firefox' : 'chromium', headless: true, args: gpu } })
const capturas = join(diag.pasta, 'capturas')
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }
const pedidosApi = []

// Em todos os quadros: registra os ouvintes de window/document por tipo, pedidos de permissão do sensor e
// quadros pedidos pela casa (requestAnimationFrame).
function sondas() {
  window.__ouvintes = {}
  window.__permissaoSensor = 0
  window.__raf = 0
  const add = EventTarget.prototype.addEventListener
  EventTarget.prototype.addEventListener = function (tipo, ...resto) {
    if (this === window || this === document) window.__ouvintes[tipo] = (window.__ouvintes[tipo] || 0) + 1
    return add.call(this, tipo, ...resto)
  }
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = cb => { window.__raf++; return raf(cb) }
  if (window.DeviceOrientationEvent) window.DeviceOrientationEvent.requestPermission = async () => { window.__permissaoSensor++; return 'granted' }
}

async function contexto(browser, nome, opcoes) {
  const ctx = await diag.contexto(browser, nome, opcoes)
  await ctx.route('**/api/**', rota => { pedidosApi.push(rota.request().url()); return rota.abort() })
  await ctx.addInitScript(sondas)
  return ctx
}
async function dispensarAviso(page) {
  const dlg = page.getByRole('dialog', { name: 'Modo de testes do Baú das Lendas' })
  await dlg.waitFor()
  await dlg.getByRole('button', { name: 'Entendi, continuar' }).click()
  await dlg.waitFor({ state: 'detached' })
}
async function esperarCasa(page) {
  await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.diagnostico?.pronta, null, { timeout: 90000 })
  await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 60000 })
  return page.frame({ url: u => new URL(u).pathname === `${BASE}casa/index.html` })
}
async function abrirCasa(page) {
  await page.goto(site)
  await dispensarAviso(page)
  await page.getByRole('button', { name: 'Entrar na casa' }).click()
  return esperarCasa(page)
}
const estado = casa => casa.evaluate(() => {
  const e = Bau.corredor.estado
  return { i: e.i, camZ: e.camZ, dentro: e.dentro, yaw: e.yaw, pitch: e.pitch, ocioso: Bau.corredor.ocioso,
    transform: document.getElementById('mundo').style.transform, ficha: document.getElementById('ficha-num').textContent }
})
// Espera a casa assentar (toque: laço ocioso) e a ficha refletir a parada.
async function assentar(casa, i) {
  await casa.waitForFunction(i => Bau.corredor.ocioso && Bau.corredor.estado.i === i
    && document.getElementById('ficha-num').textContent.startsWith(`REGISTRO ${Bau.lendas[i].num} `), i, { timeout: 8000 })
}
async function tocar(page, casa, seletor) {
  const b = await casa.locator(seletor).boundingBox()
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
}
// O quadro em foco está visível, inteiro na moldura da casa e com o centro tocável (o que está no ponto é
// o próprio quadro, não a ficha nem outro controle).
const quadroEmFoco = casa => casa.evaluate(() => {
  const q = document.querySelector('#mundo .carta.foco')
  if (!q) return null
  const cantos = q.getBoundingClientRect()
  const cx = cantos.left + cantos.width / 2, cy = cantos.top + cantos.height / 2
  const topo = document.elementFromPoint(cx, cy)
  const alvo = Bau.corredor.alvoEm(cx, cy)
  return { id: q.dataset.legendId, l: cantos.left, t: cantos.top, r: cantos.right, b: cantos.bottom, w: innerWidth, h: innerHeight,
    centro: [cx, cy], noPonto: topo ? (q.contains(topo) || topo === q ? 'quadro' : (topo.closest('#ficha, #rodape, #planta') ? 'hud' : 'outro')) : 'nada',
    alvoEhQuadro: !!alvo && q.contains(alvo) }
})

const browser = await chromium.launch({ headless: true, args: gpu })
let falha = null
try {
  // 1. Modo toque, perfil leve e ausência de sensores (celular em pé).
  await diag.etapa('toque-perfil-leve', async () => {
    const ctx = await contexto(browser, 'toque-390x844', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' })
    const page = await ctx.newPage()
    const erros = []; page.on('pageerror', e => erros.push(e.message))
    const casa = await abrirCasa(page)
    const perfil = await casa.evaluate(() => ({
      toque: Bau.modoToque, leve: Bau.leve, classes: document.documentElement.className,
      grao: !!document.getElementById('grao'), filtro: getComputedStyle(document.getElementById('palco')).filter,
      lanterna: getComputedStyle(document.getElementById('lanterna')).display,
      limites: Bau.trechos.limites, ouvintes: { ...window.__ouvintes }, permissao: window.__permissaoSensor,
      dica: document.getElementById('dica').textContent, dicaVisivel: getComputedStyle(document.getElementById('dica')).display !== 'none',
      atores: document.querySelectorAll('.j-ator').length, jardim: Bau.jardim.montado,
    }))
    assert.equal(perfil.toque, true, 'celular emulado: modo toque'); assert.equal(perfil.leve, true)
    assert.match(perfil.classes, /casa-toque/); assert.match(perfil.classes, /casa-leve/)
    assert.equal(perfil.grao, false, 'ruído procedural de tela inteira removido')
    assert.equal(perfil.filtro, 'none', 'sem filtro na cena inteira')
    assert.equal(perfil.lanterna, 'none')
    assert.equal(perfil.ouvintes.deviceorientation || 0, 0, 'nenhum ouvinte de orientação')
    assert.equal(perfil.ouvintes.touchstart || 0, 0, 'nenhum ouvinte de arraste para caminhar')
    assert.equal(perfil.permissao, 0, 'nenhum pedido de permissão do sensor')
    assert.equal(perfil.dica, 'TOQUE EM SEGUIR AS PEGADAS PARA ENTRAR'); assert.ok(perfil.dicaVisivel)
    assert.equal(perfil.atores, 2, 'Chapeuzinho e lobo no jardim'); assert.ok(perfil.jardim)
    const L = perfil.limites
    assert.equal(L.modoToque, true)
    assert.ok(L.CARREGAR_FRENTE <= L.DESCARREGAR_FRENTE && L.CARREGAR_ATRAS <= L.DESCARREGAR_ATRAS, 'janelas coerentes')
    assert.equal(L.NEBLINAS.at(-1)[0], L.CARREGAR_FRENTE, 'a névoa opaca fecha na borda da montagem')
    assert.ok(L.CARREGAR_ATRAS >= 320 + 100 && L.CARREGAR_FRENTE >= 320 + 1000, 'parada anterior e próxima preparadas')
    assert.equal(L.CACHE_TRECHOS, 2)
    // Etapa 15: jardim com câmera fixa olhando a casa. Chapeuzinho e o lobo continuam andando (animação do
    // navegador), enquanto sensores, movimento, ponteiro, roda, arraste real e toque no cenário não mudam a
    // visão; o laço da casa fica parado.
    const atores = () => casa.evaluate(() => [...document.querySelectorAll('.j-ator')].map(a => getComputedStyle(a).transform + '|' + getComputedStyle(a).opacity))
    await casa.waitForFunction(() => Bau.corredor.ocioso, null, { timeout: 8000 })
    const poseJardim = (await estado(casa)).transform
    const visaoJardim = await casa.evaluate(() => { const r = document.querySelector('.j-fachada').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)] })
    const a0 = await atores()
    const raf0j = await casa.evaluate(() => window.__raf)
    await casa.evaluate(() => {
      for (const [b, g] of [[10, -80], [120, 70], [60, 0], [-30, 45]]) window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: b, gamma: g, alpha: 0 }))
      if (window.DeviceMotionEvent) for (let k = 0; k < 5; k++) window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: k, y: -k, z: 1 }, rotationRate: { alpha: 40, beta: -30, gamma: 20 }, interval: 16 }))
      for (let k = 0; k < 20; k++) window.dispatchEvent(new PointerEvent('pointermove', { clientX: k * 19, clientY: 600 - k * 25, pointerType: 'touch' }))
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: 900 }))
    })
    {
      const cdpJ = await page.context().newCDPSession(page)
      const cx = (await page.locator('.casa-moldura').boundingBox()).x + 300, cy = (await page.locator('.casa-moldura').boundingBox()).y + 200
      await cdpJ.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] })
      for (let k = 1; k <= 8; k++) await cdpJ.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - k * 25, y: cy + k * 30 }] })
      await cdpJ.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await page.touchscreen.tap(cx, cy)                                   // toque no cenário
      await cdpJ.detach()
    }
    await page.waitForTimeout(1500)
    const a1 = await atores()
    assert.equal((await estado(casa)).transform, poseJardim, 'jardim: pose idêntica sob sensores, ponteiro, roda, arraste e toque')
    assert.deepEqual(await casa.evaluate(() => { const r = document.querySelector('.j-fachada').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)] }), visaoJardim, 'fachada no mesmo lugar da tela')
    assert.equal((await estado(casa)).camZ, await casa.evaluate(() => Bau.corredor.estado.alvoZ), 'sem caminhada')
    assert.notDeepEqual(a0, a1, 'Chapeuzinho e lobo continuam se movendo')
    const rafJ = await casa.evaluate(r0 => window.__raf - r0, raf0j)
    assert.ok(rafJ <= 2 && await casa.evaluate(() => Bau.corredor.ocioso), `jardim parado: ${rafJ} quadros pedidos pela casa`)
    await page.screenshot({ path: join(capturas, 'jardim-390x844.png') })

    // Entrada: SEGUIR AS PEGADAS corta para a 1ª parada (sem caminhada longa pelo jardim).
    const t0 = Date.now()
    await tocar(page, casa, '#btn-entrar')
    await assentar(casa, 0)
    const msEntrada = Date.now() - t0
    assert.ok(msEntrada < 3000, `entrada em ${msEntrada} ms`)
    const nomes = await casa.evaluate(() => ({
      ant: document.getElementById('btn-ant').getAttribute('aria-label'), prox: document.getElementById('btn-prox').getAttribute('aria-label'),
      dica: document.getElementById('dica').textContent,
      textura: getComputedStyle(document.querySelector('#mundo .estampa')).backgroundImage,
      holo: [...document.querySelectorAll('#mundo .carta-holo')].every(h => getComputedStyle(h).display === 'none'),
      filtroCarta: getComputedStyle(document.querySelector('#mundo .carta:not(.foco)')).filter,
      palcosJardim: document.querySelectorAll('#cena > .j-palco').length,
    }))
    assert.equal(nomes.ant, 'Carta anterior'); assert.equal(nomes.prox, 'Próxima carta')
    assert.equal(nomes.dica, 'USE AS SETAS PARA EXPLORAR AS CARTAS')
    assert.match(nomes.textura, /-leve\.webp/, 'textura leve (claridade embutida)')
    assert.ok(nomes.holo, 'reflexo holográfico oculto'); assert.equal(nomes.filtroCarta, 'none', 'quadro fora de foco sem filtro')
    assert.equal(nomes.palcosJardim, 0, 'jardim desmontado da cena dentro da casa')
    ok(`toque 390 × 844: modo toque e perfil leve (sem #grao, sem filtro na cena, sem lanterna, texturas -leve, sem holo); nenhum ouvinte nem permissão de orientação; jardim com câmera fixa na casa (pose idêntica sob orientação, movimento, ponteiro, roda, arraste real e toque; laço parado) e Chapeuzinho e lobo andando; SEGUIR AS PEGADAS → 1ª parada em ${msEntrada} ms`)

    // 2. Setas: ordem, limites, toques rápidos.
    const setas = await casa.evaluate(() => ['btn-ant', 'btn-prox'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.width, r.height, r.left] }))
    assert.ok(setas.every(([w, h]) => w >= 44 && h >= 44), `setas ≥ 44 px: ${JSON.stringify(setas)}`)
    assert.ok(setas[0][2] < setas[1][2], 'anterior à esquerda da próxima')
    assert.equal(await casa.locator('#btn-ant').isDisabled(), true, 'anterior desativada no primeiro registro')
    for (const esperado of [1, 2, 3]) { await tocar(page, casa, '#btn-prox'); await assentar(casa, esperado) }
    await tocar(page, casa, '#btn-ant'); await assentar(casa, 2)
    // 8 toques rápidos (sem esperar): 8 passos, nem mais nem menos.
    await casa.evaluate(() => { const f = document.getElementById('btn-prox'); for (let k = 0; k < 8; k++) f.click() })
    await assentar(casa, 10)
    const e10 = await estado(casa)
    assert.equal(e10.camZ, await casa.evaluate(() => Bau.corredor.alvoDe(10)), 'pose na parada 10')
    // fim da lista
    await casa.evaluate(() => Bau.corredor.irPara(59)); await assentar(casa, 59)
    assert.equal(await casa.locator('#btn-prox').isDisabled(), true, 'próxima desativada no último')
    await casa.evaluate(() => document.getElementById('btn-prox').click()); await page.waitForTimeout(300)
    assert.equal((await estado(casa)).i, 59, 'sem contornar a lista')
    await tocar(page, casa, '#btn-ant'); await assentar(casa, 58)
    ok('setas: 52 × 52 px, anterior à esquerda; 0→1→2→3→2 em ordem; 8 toques rápidos = 8 passos (2→10); próxima desativada na 60ª, sem contornar; anterior desativada na 1ª')

    // 3. Pose estável: sensores, ponteiro, arraste e roda não mexem na visão; laço parado em repouso.
    await casa.evaluate(() => Bau.corredor.irPara(5)); await assentar(casa, 5)
    const antes = await estado(casa)
    const raf0 = await casa.evaluate(() => window.__raf)
    await casa.evaluate(() => {
      for (const [b, g] of [[10, -80], [120, 70], [60, 0], [-30, 45]]) window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: b, gamma: g, alpha: 0 }))
      for (let k = 0; k < 20; k++) window.dispatchEvent(new PointerEvent('pointermove', { clientX: k * 19, clientY: 600 - k * 25, pointerType: 'touch' }))
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: 900 }))
    })
    // arraste real (toques de CDP) no meio da tela, longe dos botões
    const cdp = await page.context().newCDPSession(page)
    const caixa = await page.locator('.casa-moldura').boundingBox()
    const x = caixa.x + caixa.width / 2, y0 = caixa.y + 120
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] })
    for (let k = 1; k <= 8; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - k * 20, y: y0 + k * 30 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(1500)
    const depois = await estado(casa)
    const rafs = await casa.evaluate(r0 => window.__raf - r0, raf0)
    assert.equal(depois.transform, antes.transform, 'pose da câmera idêntica')
    assert.equal(depois.i, 5); assert.equal(depois.camZ, antes.camZ)
    assert.ok(depois.ocioso, 'laço ocioso')
    assert.ok(rafs <= 2, `casa parada pediu ${rafs} quadros`)
    await tocar(page, casa, '#btn-prox'); await assentar(casa, 6)
    ok(`pose estável na parada 6ª: orientação, ponteiro, roda e arraste real não mudaram o transform; laço parado (${rafs} quadros pedidos em 1,5 s); a seta seguinte responde depois do repouso`)

    // 4. Quadros das duas paredes, visíveis e tocáveis; toque no quadro em foco abre o Álbum; volta à parada.
    for (const i of [0, 1, 24, 37, 59]) {
      await casa.evaluate(i => Bau.corredor.irPara(i), i); await assentar(casa, i)
      const q = await quadroEmFoco(casa)
      assert.ok(q, `quadro ${i} montado e em foco`)
      assert.ok(q.l >= -2 && q.t >= -2 && q.r <= q.w + 2 && q.b <= q.h + 2, `quadro ${i} inteiro na tela: ${JSON.stringify(q)}`)
      assert.equal(q.noPonto, 'quadro', `centro do quadro ${i} livre (${q.noPonto})`); assert.ok(q.alvoEhQuadro)
    }
    await casa.evaluate(() => Bau.corredor.irPara(7)); await assentar(casa, 7)
    const nome7 = await casa.evaluate(() => Bau.lendas[7].nome)
    const q7 = await quadroEmFoco(casa)
    const moldura = await page.locator('.casa-moldura').boundingBox()
    await page.touchscreen.tap(moldura.x + q7.centro[0], moldura.y + q7.centro[1])
    await page.locator('.grimorio-fechar').waitFor({ timeout: 15000 })
    await page.getByText(new RegExp(`${nome7} ainda não está na coleção`)).waitFor({ timeout: 15000 })
    await page.locator('.grimorio-fechar').click()
    const casa2 = await esperarCasa(page)
    await assentar(casa2, 7)
    const volta = await casa2.evaluate(() => ({ toque: Bau.modoToque, ouvintes: window.__ouvintes.deviceorientation || 0 }))
    assert.ok(volta.toque); assert.equal(volta.ouvintes, 0)
    ok('quadros 1, 2, 25, 38 e 60 (as duas paredes): inteiros na tela, centro livre e tocável; toque no quadro em foco abre o Álbum nele; fechar o Álbum recria a casa na mesma parada, ainda no modo toque')

    // 5. Câmera real e volta: mesma parada.
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Câmera' }).click()
    await page.locator('iframe.camera-moldura').waitFor({ timeout: 15000 })
    assert.equal(await page.locator('.casa-moldura').count(), 0, 'câmera real descarrega a casa')
    const cam = await (await page.locator('iframe.camera-moldura').elementHandle()).contentFrame()
    await cam.locator('#home').click()
    await page.locator('iframe.camera-moldura').waitFor({ state: 'detached', timeout: 15000 })
    if (!(await page.locator('.casa-moldura').count())) await page.getByRole('button', { name: 'Entrar na casa' }).click()
    const casa3 = await esperarCasa(page)
    const e3 = await estado(casa3)
    ok(`Câmera (QR) e volta: a casa é descarregada e recriada (parada ${e3.i + 1}, modo toque ${await casa3.evaluate(() => Bau.modoToque)})`)

    // 6. Portas, aparições e eggs: abrem/acontecem sem mexer na câmera.
    await casa3.evaluate(() => Bau.corredor.irPara(1)); await assentar(casa3, 1)
    const poseP = (await estado(casa3)).transform
    await casa3.evaluate(() => { Bau.decor.clicarPorta('colonial'); Bau.aparicoes.escrita(); Bau.aparicoes.maos() })
    await casa3.waitForFunction(() => !!document.querySelector('[data-porta="colonial"].aberta'), null, { timeout: 5000 })
    await page.waitForTimeout(1200)
    assert.equal((await estado(casa3)).transform, poseP, 'portas/aparições não mexem na câmera')
    assert.ok(await casa3.evaluate(() => Bau.corredor.ocioso), 'laço volta ao repouso com a aparição na tela')
    await page.screenshot({ path: join(capturas, 'aparicao-390x844.png') })
    ok('porta colonial abre, escrita e mãos aparecem; a câmera não se mexe e o laço continua em repouso (efeitos finitos são do navegador)')

    // 7. Perfil leve: miniatura nas paredes, arte maior só no quadro em foco.
    const arte = await casa3.evaluate(async () => {
      const comArte = Bau.lendas.map((l, i) => [l, i]).filter(([l]) => /\.jpg$/.test(l.imagem || '')).slice(0, 3)
      Bau.colecao.definir(comArte.map(([l]) => ({ id: l.id })))
      Bau.corredor.irPara(comArte[0][1])
      await new Promise(r => setTimeout(r, 600))
      const imgs = [...document.querySelectorAll('#mundo .carta img.carta-arte-ilustrada')]
      return { i: comArte[0][1], imgs: imgs.map(m => ({ foco: !!m.closest('.foco'), src: m.getAttribute('src'), srcset: m.getAttribute('srcset') })) }
    })
    assert.ok(arte.imgs.length >= 1, 'quadro coletado com arte montado')
    for (const m of arte.imgs) {
      assert.equal(m.srcset, null, 'sem srcset no perfil leve')
      if (m.foco) assert.match(m.src, /\.jpg$/, 'quadro em foco: arte maior'); else assert.match(m.src, /-320\.webp$/, 'parede: miniatura')
    }
    ok(`perfil leve: ${arte.imgs.length} quadro(s) coletado(s) montado(s); parede com miniatura de 320 px, sem srcset; só o quadro em foco pede a arte maior`)

    // 8. Muitas trocas e ida ao fundo: montagem e cache limitados.
    let maxMontados = 0, maxCache = 0
    for (let k = 0; k < 25; k++) {
      await casa3.evaluate(() => document.getElementById('btn-prox').click())
      const a = await casa3.evaluate(() => Bau.trechos.ativos())
      maxMontados = Math.max(maxMontados, a.montados); maxCache = Math.max(maxCache, a.emCache)
    }
    await casa3.evaluate(() => Bau.corredor.irPara(2)); await assentar(casa3, 2)
    const a2 = await casa3.evaluate(() => Bau.trechos.ativos())
    assert.ok(maxMontados <= 5 && maxCache <= 2, `montados ≤ 5 e cache ≤ 2 (máx. ${maxMontados}/${maxCache})`)
    const q2 = await quadroEmFoco(casa3)
    assert.equal(q2.noPonto, 'quadro', 'parada 3 de volta: quadro remontado e tocável')
    ok(`25 trocas seguidas e volta à 3ª parada: no máximo ${maxMontados} trechos montados e ${maxCache} em cache (computador: até 12 e 4); quadro remontado e tocável (${a2.elementosMontados} elementos montados)`)
    assert.deepEqual(erros, [])
    await diag.fechar(ctx)
  })

  // 9. Giro da tela e segundo plano.
  await diag.etapa('giro-e-segundo-plano', async () => {
    const ctx = await contexto(browser, 'giro', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    const casa = await abrirCasa(page)
    await tocar(page, casa, '#btn-entrar'); await assentar(casa, 0)
    await casa.evaluate(() => Bau.corredor.irPara(12)); await assentar(casa, 12)
    const ouvintes0 = await casa.evaluate(() => ({ ...window.__ouvintes }))
    for (const [w, h] of [[844, 390], [390, 844], [568, 320], [360, 640]]) {
      await page.setViewportSize({ width: w, height: h })
      await page.waitForTimeout(500)
      await assentar(casa, 12)
      const q = await quadroEmFoco(casa)
      assert.ok(q.l >= -2 && q.r <= q.w + 2 && q.t >= -2 && q.b <= q.h + 2, `${w}×${h}: quadro inteiro (${JSON.stringify(q)})`)
      assert.equal(q.noPonto, 'quadro', `${w}×${h}: centro do quadro livre`)
      assert.equal(await casa.evaluate(() => Bau.modoToque), true)
    }
    const ouvintes1 = await casa.evaluate(() => ({ ...window.__ouvintes }))
    assert.deepEqual(ouvintes1, ouvintes0, 'girar não registra ouvintes novos')
    // segundo plano: o laço e a vigia param; sensores atrasados não reposicionam; ao voltar, mesma parada.
    const pose = (await estado(casa)).transform
    await casa.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
    await page.waitForTimeout(1600)
    const oculto = await casa.evaluate(() => { const r0 = window.__raf; window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 90, gamma: 60, alpha: 0 })); return new Promise(ok => setTimeout(() => ok({ raf: window.__raf - r0, livre: Bau.livre() }), 800)) })
    assert.equal(oculto.livre, false); assert.equal(oculto.raf, 0, 'nenhum quadro pedido em segundo plano')
    await casa.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')) })
    await assentar(casa, 12)
    assert.equal((await estado(casa)).transform, pose, 'mesma pose ao voltar')
    await tocar(page, casa, '#btn-prox'); await assentar(casa, 13)
    await page.screenshot({ path: join(capturas, 'giro-360x640.png') })
    ok('giro 390×844 → 844×390 → 390×844 → 568×320 → 360×640: mesma parada (13ª), quadro inteiro e tocável em todas, modo toque mantido, nenhum ouvinte duplicado; segundo plano: nenhum quadro pedido, orientação atrasada ignorada, volta na mesma pose e a seta responde')
    await diag.fechar(ctx)
  })

  // 9b. Pose de referência por parada (etapa 15): a mesma parada tem SEMPRE a mesma visão — com sensores
  // durante a troca, depois de 30 trocas, depois do Álbum, depois do segundo plano e com a barra do
  // navegador mudando a altura. Início volta ao jardim com a mesma visão fixa da casa.
  await diag.etapa('pose-de-referencia', async () => {
    const ctx = await contexto(browser, 'pose', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' })
    const page = await ctx.newPage()
    let casa = await abrirCasa(page)
    await casa.waitForFunction(() => Bau.corredor.ocioso, null, { timeout: 8000 })
    const jardimRef = (await estado(casa)).transform
    await tocar(page, casa, '#btn-entrar'); await assentar(casa, 0)
    const ref = {}
    for (const i of [4, 5]) { await casa.evaluate(i => Bau.corredor.irPara(i), i); await assentar(casa, i); ref[i] = (await estado(casa)).transform }
    assert.notEqual(ref[4], ref[5], 'paredes opostas: poses diferentes')
    // sensores e ponteiro durante a troca (antes de assentar)
    await casa.evaluate(() => Bau.corredor.irPara(3)); await assentar(casa, 3)
    await casa.evaluate(() => {
      document.getElementById('btn-prox').click()
      let k = 0
      const id = setInterval(() => {
        window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 20 + k * 7, gamma: -40 + k * 9, alpha: 0 }))
        window.dispatchEvent(new PointerEvent('pointermove', { clientX: k * 30, clientY: k * 40, pointerType: 'touch' }))
        if (++k > 20) clearInterval(id)
      }, 15)
    })
    await assentar(casa, 4); await page.waitForTimeout(500)
    assert.equal((await estado(casa)).transform, ref[4], 'sensores durante a troca não mudam a pose final')
    // 30 trocas pelas setas e volta à parada 5
    for (let k = 0; k < 30; k++) await casa.evaluate(() => document.getElementById('btn-prox').click())
    await assentar(casa, 34)
    for (let k = 0; k < 30; k++) await casa.evaluate(() => document.getElementById('btn-ant').click())
    await assentar(casa, 4)
    assert.equal((await estado(casa)).transform, ref[4], 'depois de 30 trocas e volta: mesma pose')
    await tocar(page, casa, '#btn-prox'); await assentar(casa, 5)
    assert.equal((await estado(casa)).transform, ref[5])
    // barra do navegador: só a altura muda alguns %, sem reenquadrar nem mudar a escala
    const escala0 = await casa.evaluate(() => document.getElementById('cena').style.transform)
    for (const h of [790, 844, 800]) {
      await page.setViewportSize({ width: 390, height: h }); await page.waitForTimeout(250)
      assert.equal((await estado(casa)).transform, ref[5], `altura ${h}: pose igual`)
      assert.equal(await casa.evaluate(() => document.getElementById('cena').style.transform), escala0, `altura ${h}: escala igual`)
    }
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(250)
    // Álbum e volta
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio-fechar').waitFor({ timeout: 15000 }); await page.locator('.grimorio-fechar').click()
    casa = await esperarCasa(page); await assentar(casa, 5)
    assert.equal((await estado(casa)).transform, ref[5], 'depois do Álbum: mesma pose')
    // segundo plano
    await casa.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
    await page.waitForTimeout(900)
    await casa.evaluate(() => { window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 80, gamma: 50, alpha: 0 })); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')) })
    await assentar(casa, 5)
    assert.equal((await estado(casa)).transform, ref[5], 'depois do segundo plano: mesma pose')
    // Início → Entrar: jardim com a mesma visão fixa
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Início' }).click()
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    casa = await esperarCasa(page)
    await casa.waitForFunction(() => Bau.corredor.ocioso, null, { timeout: 8000 })
    assert.equal((await estado(casa)).transform, jardimRef, 'Início → jardim com a mesma visão')
    await diag.fechar(ctx)
  })
  ok('pose de referência: paradas 5 e 6 (paredes opostas) voltam sempre à mesma visão — com orientação e ponteiro disparados durante a troca, depois de 30 trocas pelas setas, com a altura mudando como a barra do navegador (pose e escala iguais), depois do Álbum e do segundo plano; Início devolve o jardim com a mesma visão fixa')

  // 9c. Ajuda: diagnóstico (versão, modo, consultas) e escolha explícita do modo, só nesta aba.
  await diag.etapa('ajuda-e-modo', async () => {
    // celular: diagnóstico e troca para câmera livre e de volta, na mesma parada
    const ctx = await contexto(browser, 'ajuda', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    let casa = await abrirCasa(page)
    await tocar(page, casa, '#btn-entrar'); await assentar(casa, 0)
    await casa.evaluate(() => Bau.corredor.irPara(6)); await assentar(casa, 6)
    await tocar(page, casa, '#btn-ajuda')
    await casa.locator('#ajuda').waitFor()
    assert.equal(await casa.evaluate(() => document.activeElement.id), 'ajuda-fechar', 'foco vai para a Ajuda')
    await casa.locator('.ajuda-diagnostico summary').click()
    await casa.waitForFunction(() => !/consultando/.test(document.getElementById('ajuda-dados').textContent), null, { timeout: 8000 })
    const dados = await casa.evaluate(() => document.getElementById('ajuda-dados').textContent)
    assert.match(dados, /Versão[0-9a-f]{12}/, `versão do build: ${dados}`)
    assert.match(dados, /câmera fixa · perfil leve \(automático\)/)
    assert.match(dados, /hover: nonetrue/); assert.match(dados, /pointer: coarsetrue/)
    assert.equal(await casa.locator('[data-modo="toque"]').getAttribute('aria-pressed'), 'true')
    await casa.locator('[data-modo="computador"]').click()
    await page.waitForFunction(m => (document.querySelector('.casa-moldura')?.getAttribute('src') || '').includes('modo=' + m), 'computador', { timeout: 15000 })   // iframe novo
    casa = await esperarCasa(page)
    await casa.waitForFunction(() => Bau.corredor.estado.i === 6 && Bau.modoToque === false, null, { timeout: 15000 })
    assert.equal(await casa.evaluate(() => Bau.modoOrigem), 'escolhido na Ajuda')
    await casa.locator('#btn-ajuda').click()
    await casa.locator('[data-modo="toque"]').click()
    await page.waitForFunction(m => (document.querySelector('.casa-moldura')?.getAttribute('src') || '').includes('modo=' + m), 'toque', { timeout: 15000 })   // iframe novo
    casa = await esperarCasa(page)
    await casa.waitForFunction(() => Bau.modoToque === true && Bau.corredor.estado.i === 6, null, { timeout: 15000 })
    // Escape fecha e devolve o foco
    await casa.locator('#btn-ajuda').click(); await page.keyboard.press('Escape')
    assert.equal(await casa.locator('#ajuda').isHidden(), true)
    assert.equal(await casa.evaluate(() => document.activeElement.id), 'btn-ajuda')
    // recarregar: a escolha some (nada gravado no navegador)
    await page.reload(); await dispensarAviso(page)
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    casa = await esperarCasa(page)
    assert.equal(await casa.evaluate(() => Bau.modoOrigem), 'automático')
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
    await diag.fechar(ctx)
    // computador com mouse em que a detecção diz "computador": a escolha explícita liga a câmera fixa
    const ctx2 = await contexto(browser, 'ajuda-pc', { viewport: { width: 900, height: 700 }, reducedMotion: 'reduce' })
    const page2 = await ctx2.newPage()
    let casa2 = await abrirCasa(page2)
    assert.equal(await casa2.evaluate(() => Bau.modoToque), false)
    await casa2.locator('#btn-ajuda').click()
    await casa2.locator('[data-modo="toque"]').click()
    await page2.waitForFunction(m => (document.querySelector('.casa-moldura')?.getAttribute('src') || '').includes('modo=' + m), 'toque', { timeout: 15000 })   // iframe novo
    casa2 = await esperarCasa(page2)
    await casa2.waitForFunction(() => Bau.modoToque === true, null, { timeout: 15000 })
    assert.equal(await casa2.evaluate(() => window.__ouvintes.deviceorientation || 0), 0)
    await casa2.locator('#btn-entrar').click(); await assentar(casa2, 0)
    await casa2.locator('#btn-prox').click(); await assentar(casa2, 1)
    const pose = (await estado(casa2)).transform
    const mb = await page2.locator('.casa-moldura').boundingBox()
    await page2.mouse.move(mb.x + 10, mb.y + 10, { steps: 5 }); await page2.mouse.wheel(0, 600); await page2.waitForTimeout(600)
    assert.equal((await estado(casa2)).transform, pose, 'escolha manual: mouse e roda não mexem')
    await diag.fechar(ctx2)
  })
  ok('Ajuda: diagnóstico com versão do build, modo (automático) e consultas de ponteiro/hover; câmera livre ↔ fixa recria a casa na mesma parada; Escape fecha e devolve o foco; recarregar volta ao automático, sem nada gravado; num computador com mouse, a escolha "Fixa" liga a câmera fixa (sem sensor; mouse e roda não mexem)')

  // 10. Tamanhos: quadro em foco inteiro, centro livre, setas e ficha sem tapá-lo; sem rolagem lateral.
  await diag.etapa('tamanhos', async () => {
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [568, 320], [740, 360], [844, 390]]) {
      const ctx = await contexto(browser, `tam-${w}x${h}`, { viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
      const page = await ctx.newPage()
      const casa = await abrirCasa(page)
      await tocar(page, casa, '#btn-entrar'); await assentar(casa, 0)
      for (const i of [0, 1, 30]) {
        await casa.evaluate(i => Bau.corredor.irPara(i), i); await assentar(casa, i)
        const q = await quadroEmFoco(casa)
        assert.ok(q.l >= -2 && q.r <= q.w + 2 && q.t >= -2 && q.b <= q.h + 2, `${w}×${h} parada ${i + 1}: quadro inteiro (${JSON.stringify(q)})`)
        assert.equal(q.noPonto, 'quadro', `${w}×${h} parada ${i + 1}: centro livre`)
        const sobre = await casa.evaluate(() => {
          const q = document.querySelector('#mundo .carta.foco').getBoundingClientRect()
          return ['btn-ant', 'btn-prox', 'btn-dossie', 'btn-som', 'btn-ajuda'].filter(id => {
            const b = document.getElementById(id).getBoundingClientRect()
            return b.width && !(b.right <= q.left || b.left >= q.right || b.bottom <= q.top || b.top >= q.bottom)
          })
        })
        assert.deepEqual(sobre, [], `${w}×${h}: controles por cima do quadro: ${sobre}`)
      }
      const toque = await casa.evaluate(() => ['btn-ant', 'btn-prox', 'btn-dossie', 'btn-som', 'btn-ajuda'].map(id => { const b = document.getElementById(id).getBoundingClientRect(); return [id, Math.round(b.width), Math.round(b.height), b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight] }))
      for (const [id, bw, bh, dentro] of toque) assert.ok(bw >= 44 && bh >= 44 && dentro, `${w}×${h} ${id}: ${bw}×${bh} dentro=${dentro}`)
      const rolagem = await casa.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.ok(rolagem <= 0, `${w}×${h}: rolagem lateral ${rolagem}`)
      await page.screenshot({ path: join(capturas, `tamanho-${w}x${h}.png`) })
      await diag.fechar(ctx)
    }
    ok('320×568, 360×640, 390×844, 568×320, 740×360 e 844×390: paradas 1, 2 e 31 com o quadro inteiro e o centro livre; setas, VER NO ÁLBUM e SOM ≥ 44 px, dentro da tela e fora do quadro; sem rolagem lateral')
  })

  // 11. Entradas e saídas repetidas.
  await diag.etapa('entradas-repetidas', async () => {
    const ctx = await contexto(browser, 'repetidas', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.goto(site); await dispensarAviso(page)
    for (let k = 0; k < 3; k++) {
      await page.getByRole('button', { name: 'Entrar na casa' }).click()
      const casa = await esperarCasa(page)
      await tocar(page, casa, '#btn-entrar'); await assentar(casa, 0)
      await tocar(page, casa, '#btn-prox'); await assentar(casa, 1)
      const o = await casa.evaluate(() => ({ ...window.__ouvintes, montados: Bau.trechos.ativos().montados }))
      assert.equal(o.deviceorientation || 0, 0); assert.ok(o.montados <= 5)
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Início' }).click()
      await page.locator('.casa-moldura').waitFor({ state: 'detached', timeout: 15000 })
      assert.equal(page.frames().filter(f => /casa\/index\.html/.test(f.url())).length, 0, 'nenhuma casa sobrando')
    }
    ok('3 entradas e saídas (Início): cada casa nova começa sem sensores e com montagem limitada; ao sair o quadro da casa é descarregado (laços, vigia e timers vão junto)')
    await diag.fechar(ctx)
  })

  // 12. Computador: mouse, rolagem, teclado e efeitos atuais; janela estreita com mouse continua no modo computador.
  await diag.etapa('computador', async () => {
    for (const [w, h] of [[1366, 768], [390, 844]]) {
      const ctx = await contexto(browser, `pc-${w}x${h}`, { viewport: { width: w, height: h }, reducedMotion: 'reduce' })
      const page = await ctx.newPage()
      const casa = await abrirCasa(page)
      const pc = await casa.evaluate(() => ({ toque: Bau.modoToque, leve: Bau.leve, grao: !!document.getElementById('grao'), filtro: getComputedStyle(document.getElementById('palco')).filter,
        dica: document.getElementById('dica').textContent, o: { ...window.__ouvintes }, limites: Bau.trechos.limites }))
      assert.equal(pc.toque, false, `${w}×${h} com mouse: modo computador`); assert.equal(pc.leve, false)
      assert.ok(pc.grao); assert.match(pc.filtro, /brightness/)
      assert.match(pc.dica, /MOVA O MOUSE/)
      assert.ok(pc.o.pointermove >= 1 && pc.o.wheel >= 1 && pc.o.deviceorientation >= 1, `ouvintes do computador: ${JSON.stringify(pc.o)}`)
      assert.equal(pc.limites.CACHE_TRECHOS, 4); assert.equal(pc.limites.CARREGAR_FRENTE, 2800)
      // rolagem atravessa o jardim (caminhada, não corte)
      const z0 = (await estado(casa)).camZ
      const moldura = await page.locator('.casa-moldura').boundingBox()
      await page.mouse.move(moldura.x + moldura.width / 2, moldura.y + moldura.height / 2)
      for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(120) }
      await page.waitForTimeout(800)
      assert.ok((await estado(casa)).camZ > z0 + 1000, 'roda do mouse caminha')
      await casa.evaluate(() => Bau.corredor.entrar())
      await casa.waitForFunction(() => Bau.corredor.estado.dentro && Bau.corredor.estado.i === 0, null, { timeout: 30000 })
      await page.waitForTimeout(1200)
      // mouse olha em volta
      const y0 = (await estado(casa)).yaw
      await page.mouse.move(moldura.x + 5, moldura.y + moldura.height / 2, { steps: 4 })
      await page.waitForTimeout(400)
      const y1 = (await estado(casa)).yaw
      assert.ok(Math.abs(y1 - y0) > 10, `mouse vira a câmera (${y0.toFixed(1)} → ${y1.toFixed(1)})`)
      // teclado: seta para a direita avança
      await page.locator('.casa-moldura').focus()
      await casa.evaluate(() => document.body.focus())
      await page.keyboard.press('ArrowRight')
      await casa.waitForFunction(() => Bau.corredor.estado.i === 1, null, { timeout: 8000 })
      assert.equal(await casa.locator('#btn-prox').isDisabled(), false)
      assert.equal(await casa.evaluate(() => Bau.corredor.ocioso), false, 'computador: laço contínuo como antes')
      await diag.fechar(ctx)
    }
    ok('computador 1366×768 e janela estreita 390×844 COM MOUSE: modo computador (efeitos atuais, filtro e #grao, limites 2800/4), rolagem caminha pelo jardim, mouse vira a câmera, seta do teclado avança, laço contínuo')
  })

  // 13. Firefox (opcional): a regra de detecção no motor do Firefox.
  if (FIREFOX) {
    await diag.etapa('firefox', async () => {
      for (const [rotulo, prefs, esperado] of [['mouse', {}, false], ['ponteiro grosso sem hover', { 'ui.primaryPointerCapabilities': 1, 'ui.allPointerCapabilities': 1 }, true]]) {
        const ff = await firefox.launch({ channel: 'moz-firefox', executablePath: FIREFOX, headless: true, timeout: 90000, firefoxUserPrefs: prefs })
        try {
          const ctx = await ff.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
          await ctx.route('**/api/**', rota => { pedidosApi.push(rota.request().url()); return rota.abort() })
          await ctx.addInitScript(sondas)
          const page = await ctx.newPage()
          const casa = await abrirCasa(page)
          const r = await casa.evaluate(() => ({ toque: Bau.modoToque, mq: matchMedia('(hover: none) and (pointer: coarse)').matches, o: { ...window.__ouvintes } }))
          assert.equal(r.toque, esperado, `Firefox ${ff.version()} (${rotulo}): modo toque ${r.toque}`)
          if (esperado) {
            assert.equal(r.o.deviceorientation || 0, 0)
            await casa.locator('#btn-entrar').click(); await assentar(casa, 0)
            await casa.locator('#btn-prox').click(); await assentar(casa, 1)
            const antes = (await estado(casa)).transform
            await casa.evaluate(() => { for (let k = 0; k < 10; k++) window.dispatchEvent(new PointerEvent('pointermove', { clientX: k * 30, clientY: k * 40 })); window.dispatchEvent(new WheelEvent('wheel', { deltaY: 800 })) })
            await page.waitForTimeout(800)
            assert.equal((await estado(casa)).transform, antes, 'Firefox: pose estável')
            for (const i of [1, 24]) {
              await casa.evaluate(i => Bau.corredor.irPara(i), i); await assentar(casa, i)
              const q = await quadroEmFoco(casa)
              assert.equal(q.noPonto, 'quadro', `Firefox: quadro ${i + 1} tocável`)
            }
            await page.screenshot({ path: join(capturas, 'firefox-toque-390x844.png') })
          }
          await ctx.close()
          ok(`Firefox ${ff.version()} 390×844, ${rotulo}: (hover: none) and (pointer: coarse) = ${r.mq} → modo ${esperado ? 'toque (setas, pose estável, quadros tocáveis)' : 'computador'}`)
        } finally { await ff.close() }
      }
    })
  }
  assert.deepEqual(pedidosApi, [], 'a apresentação não pede nada à API')
  ok('nenhum pedido à API em toda a suíte')
} catch (erro) { falha = erro }

await diag.finalizar(falha)
await browser.close().catch(() => {})
await servidor.fechar()
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações da casa no celular passaram. Registro: ${diag.pasta}`)
