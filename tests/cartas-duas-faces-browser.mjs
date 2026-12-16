// Etapa 13: carta de duas faces (frente = arte oficial inteira, verso = relato resumido), no build da
// apresentação (sem conta, sem API). Câmera REAL do projeto com entrada simulada (PNG de IMPRESSAO/).
// Em cada tela (celular pequeno, médio, grande, deitado; notebook; monitor):
//  - câmera: carta revelada 2:3 inteira na tela, legenda, Frente/Verso, NOVO BAÚ e VER NO ÁLBUM
//    alcançáveis e fora da carta; um toque vira; VER NO ÁLBUM abre a MESMA carta (mesmo ID);
//  - Álbum: carta inteira, Fechar e legenda alcançáveis, sem rolagem do documento;
//  - as 60 cartas montadas no tamanho REAL do palco da câmera e do Álbum: o verso de cada uma cabe
//    sem rolagem (scrollHeight ≤ clientHeight) e o resumo fica entre 14 e 16 px.
// Interação (computador e celular): clique/toque, Enter/Espaço na legenda, foco visível e preso no
// diálogo, face escondida inerte, Escape fecha e devolve o foco, seleção de texto, Fontes e link não
// viram, cliques rápidos terminam na face certa, movimento reduzido sem animação, falha da imagem vira
// a frente sem arte. Sem requisições à API e sem respostas ≥ 400.
// Uso: npm run build:apresentacao && node tests/cartas-duas-faces-browser.mjs
//   BAU_TEST_FIREFOX=<executável>  repete no Firefox (canal moz-firefox do Playwright) a medida das 60
//                                  cartas nos tamanhos de palco medidos aqui e uma revelação na câmera.
//                                  Firefox em snap: TMPDIR=~/snap/firefox/common/<pasta>
// Evidências: tests/artifacts/etapa13-cartas/ (capturas frente/verso e vídeo curto da virada).
import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'

const FIREFOX = process.env.BAU_TEST_FIREFOX || ''
const PORTA = Number(process.env.BAU_TEST_PORTA_CARTAS || 5196)
const origin = `http://localhost:${PORTA}`
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
if (!existsSync('dist-apresentacao/index.html')) { console.error('Compile antes: npm run build:apresentacao'); process.exit(1) }
const diag = await criarDiagnostico({ suite: 'cartas-duas-faces', origem: origin, build: { pasta: 'dist-apresentacao' },
  navegador: { motor: 'chromium', headless: true, args: gpu, video: 'canvas 1280×720 com o PNG de IMPRESSAO/' } })
const EVID = 'tests/artifacts/etapa13-cartas'
mkdirSync(EVID, { recursive: true })
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }
const acao = d => diag.acao(d)
const verifica = d => diag.verificacao(d)

const servidor = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--mode', 'apresentacao', '--port', String(PORTA), '--strictPort'], { stdio: 'ignore' })
for (let i = 0; ; i++) {
  try { if ((await fetch(origin)).ok) break } catch { /* subindo */ }
  if (i > 100 || servidor.exitCode !== null) { await diag.finalizar(Error('servidor não subiu')); process.exit(1) }
  await new Promise(r => setTimeout(r, 100))
}

function cameraSimulada(src) {
  if (!navigator.mediaDevices) return       // quadros sem câmera (about:blank etc.)
  navigator.mediaDevices.getUserMedia = async () => {
    const i = new Image(); i.src = src; await i.decode()
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d')
    const pintar = () => { x.fillStyle = '#7d7d7d'; x.fillRect(0, 0, 1280, 720); x.imageSmoothingEnabled = false; x.drawImage(i, 390, 110, 500, 500) }
    pintar(); setInterval(pintar, 60)
    return c.captureStream(15)
  }
}
const QR = `data:image/png;base64,${readFileSync('IMPRESSAO/QR-APRESENTACAO.png').toString('base64')}`
// Posições lidas do catálogo pelo ID estável (a ordem muda com a organização da coleção).
const CATALOGO = JSON.parse(readFileSync('public/lendas-ra.json', 'utf8'))
const POS_NEGRINHO = String(CATALOGO.find(l => l.id === 'negrinho-do-pastoreio').numero)
const NOME_LONGO = CATALOGO.reduce((a, b) => (b.nome.length > a.nome.length ? b : a))
const POS_NOME_LONGO = String(NOME_LONGO.numero)

const browser = await chromium.launch({ args: gpu })
const apis = [], ruins = []
async function contexto(nome, opcoes) {
  const ctx = await diag.contexto(browser, nome, opcoes)
  await ctx.addInitScript(cameraSimulada, QR)
  ctx.on('request', r => { if (new URL(r.url()).pathname.startsWith('/api/')) apis.push(r.url()) })
  ctx.on('response', r => { if (r.status() >= 400) ruins.push(`${r.status()} ${r.url()}`) })
  return ctx
}
const menu = page => page.getByRole('navigation', { name: 'Principal' })
async function abrirSite(page) {
  await page.goto(origin)
  await page.getByRole('button', { name: 'Entendi, continuar' }).click()
}
async function revelar(page) {
  acao('Câmera → INICIAR → ABRIR BAÚ')
  await menu(page).getByRole('button', { name: 'Câmera' }).click()
  const fr = await (await page.locator('iframe.camera-moldura').elementHandle()).contentFrame()
  await fr.waitForFunction(() => Number(document.documentElement.dataset.rodada) > 0)
  await fr.locator('#start').click()
  await fr.locator('#openChest').waitFor({ state: 'visible', timeout: 30000 })
  await fr.locator('#openChest').click()
  await fr.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 20000 })
  await fr.locator('#cardStage .carta2').waitFor()
  return fr
}
// Retângulo de um elemento em coordenadas da página (soma o deslocamento do iframe da câmera).
async function caixa(alvo, sel, page) {
  const r = await alvo.locator(sel).first().evaluate(e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom } })
  if (alvo === page) return r
  const f = await page.locator('iframe.camera-moldura').evaluate(e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top } })
  return { l: r.l + f.l, t: r.t + f.t, r: r.r + f.l, b: r.b + f.t }
}
const dentro = (c, w, h, m = 0) => c.l >= -m && c.t >= -m && c.r <= w + m && c.b <= h + m
const cruza = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1
// As 60 cartas montadas no tamanho REAL do palco (mesma classe, mesma largura/altura), verso medido.
function medir60(alvo, palco, modulo) {
  return alvo.evaluate(async ([palco, modulo]) => {
    await document.fonts.ready
    const { criarCarta } = await import(modulo)
    const lendas = await (await fetch(new URL('lendas-ra.json', new URL(modulo, location.href)))).json()
    const r = typeof palco === 'string' ? document.querySelector(palco).getBoundingClientRect() : palco
    const caixa = document.createElement('div'); caixa.className = 'carta2-palco'
    caixa.style.cssText = `position:fixed;left:${-Math.ceil(r.width) - 50}px;top:0;width:${r.width}px;height:${r.height}px`
    const enc = document.createElement('div'); enc.className = 'carta2-encaixe'; caixa.append(enc); document.body.append(caixa)
    const transbordam = []; let fonteMin = 99, fonteMax = 0
    for (const l of lendas) {
      const c = criarCarta(l); enc.replaceChildren(c.el); c.virar()
      const t = c.el.querySelector('.carta2-verso-texto'), f = parseFloat(getComputedStyle(c.el.querySelector('.carta2-resumo')).fontSize)
      fonteMin = Math.min(fonteMin, f); fonteMax = Math.max(fonteMax, f)
      if (t.scrollHeight > t.clientHeight + 1) transbordam.push(`${l.id} +${t.scrollHeight - t.clientHeight}px`)
    }
    const q = enc.getBoundingClientRect(); caixa.remove()
    return { total: lendas.length, palco: { width: r.width, height: r.height }, carta: [Math.round(q.width), Math.round(q.height)], fonteMin, fonteMax, transbordam }
  }, [palco, modulo])
}
const faceAlbum = async page => /(Frente|Verso)\s*$/.exec(await page.locator('.inspecao-topo small').textContent())?.[1]

const palcos = []           // tamanhos reais de palco (câmera e Álbum) medidos no Chromium, para o Firefox
let erro = null
try {
  // ======================================================== 1. tamanhos de tela
  // 568 × 320 (celular de 4" deitado): até a etapa 13 a carta da câmera ficava com 171 × 256 px (o
  // iframe começava abaixo do cabeçalho) e 50/60 versos transbordavam. Etapa 13.1: em paisagem baixa a
  // carta revelada cobre o cabeçalho, como a do Álbum — exigência igual às outras telas (0/60).
  const TELAS = [[320, 568], [360, 640], [390, 844], [844, 390], [740, 360], [568, 320], [1366, 768], [1920, 1080]]
  for (const [w, h] of TELAS) {
    const paisagemBaixa = w > h && h <= 560
    const nome = `${w}x${h}`, celular = w < 900
    await diag.etapa(`tela-${nome}`, async () => {
      const ctx = await contexto(nome, { viewport: { width: w, height: h }, isMobile: celular, hasTouch: celular, reducedMotion: 'reduce' })
      const page = await ctx.newPage()
      await abrirSite(page)
      const fr = await revelar(page)
      await page.waitForTimeout(300)
      verifica(`${nome}: câmera — carta 2:3 inteira, controles alcançáveis e fora da carta`)
      const carta = await caixa(fr, '#cardTilt', page)
      assert.ok(dentro(carta, w, h, 0.5), `${nome}: carta da câmera na tela ${JSON.stringify(carta)}`)
      assert.ok(Math.abs((carta.r - carta.l) / (carta.b - carta.t) - 2 / 3) < 0.01, `${nome}: proporção 2:3`)
      for (const sel of ['#flipButton', '#rescanButton', '#verNoAlbum', '#flipLabel']) {
        const c = await caixa(fr, sel, page)
        assert.ok(dentro(c, w, h, 0.5), `${nome}: ${sel} alcançável ${JSON.stringify(c)}`)
        assert.ok(!cruza(c, carta), `${nome}: ${sel} fora da carta`)
      }
      assert.equal(await fr.locator('#flipLabel').textContent(), 'Frente')
      assert.equal(await fr.locator('.carta2').count(), 1, 'uma carta só (sem terceira face nem cópia)')
      const cam = await medir60(fr, '#cardStage', './carta-duas-faces.js')
      palcos.push({ rotulo: `${nome} câmera`, ...cam.palco })
      assert.equal(cam.total, 60)
      assert.deepEqual(cam.transbordam, [], `${nome}: câmera ${cam.carta.join('×')}: versos que não cabem`)
      verifica(`${nome}: sobreposição da carta da câmera ao cabeçalho só em paisagem baixa`)
      const moldura = await page.locator('iframe.camera-moldura').evaluate(e => ({ top: e.getBoundingClientRect().top, sobreposta: e.classList.contains('sobreposta') }))
      const menuInerte = await page.locator('header.menu').evaluate(e => e.inert)
      assert.equal(moldura.sobreposta, paisagemBaixa, `${nome}: iframe sobreposto = ${moldura.sobreposta}`)
      assert.equal(menuInerte, paisagemBaixa, `${nome}: cabeçalho inerte só enquanto coberto`)
      if (paisagemBaixa) {
        assert.equal(moldura.top, 0, 'carta usa a altura toda')
        const fechar = await caixa(fr, '#fecharCarta', page)
        assert.ok(dentro(fechar, w, h, 0.5) && !cruza(fechar, carta), `${nome}: "Fechar câmera" alcançável`)
      } else assert.equal(await fr.locator('#fecharCarta').isVisible(), false, 'fora da paisagem baixa o cabeçalho é a saída')
      assert.ok(cam.fonteMin >= 14 && cam.fonteMax <= 16, `${nome}: câmera, resumo ${cam.fonteMin}–${cam.fonteMax} px`)
      await page.screenshot({ path: join(EVID, `${nome}-camera-frente.png`) })
      acao('tocar/clicar na carta da câmera')
      if (celular) await fr.locator('#cardStage .carta2').tap(); else await fr.locator('#cardStage .carta2').click()
      assert.equal(await fr.locator('#flipLabel').textContent(), 'Verso')
      const t = fr.locator('#cardStage .carta2-verso-texto')
      assert.ok(await t.evaluate(e => e.scrollHeight <= e.clientHeight + 1), `${nome}: verso da carta revelada sem rolagem`)
      await page.screenshot({ path: join(EVID, `${nome}-camera-verso.png`) })
      const id = await fr.locator('#cardStage .carta2').getAttribute('data-legend-id')
      acao('VER NO ÁLBUM')
      await fr.locator('#verNoAlbum').click()
      await page.locator('.inspecao-carta').waitFor({ timeout: 15000 })
      verifica(`${nome}: Álbum abre a mesma carta, inteira, com controles alcançáveis`)
      assert.equal(await page.locator('.inspecao-carta .carta2').getAttribute('data-legend-id'), id, 'mesma carta da câmera')
      assert.equal(await faceAlbum(page), 'Frente')
      const cartaAlb = await caixa(page, '.inspecao-inclinacao', page)
      assert.ok(dentro(cartaAlb, w, h, 0.5), `${nome}: carta do Álbum na tela ${JSON.stringify(cartaAlb)}`)
      for (const sel of ['.inspecao-fechar', '.inspecao-virar-legenda']) {
        const c = await caixa(page, sel, page)
        assert.ok(dentro(c, w, h, 0.5), `${nome}: ${sel} alcançável`)
        assert.ok(!cruza(c, cartaAlb), `${nome}: ${sel} fora da carta`)
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1), `${nome}: sem rolagem do documento`)
      const alb = await medir60(page, '.inspecao-palco', '/carta-duas-faces.js')
      palcos.push({ rotulo: `${nome} Álbum`, ...alb.palco })
      assert.deepEqual(alb.transbordam, [], `${nome}: Álbum ${alb.carta.join('×')}: versos que não cabem`)
      assert.ok(alb.fonteMin >= 14 && alb.fonteMax <= 16, `${nome}: Álbum, resumo ${alb.fonteMin}–${alb.fonteMax} px`)
      await page.screenshot({ path: join(EVID, `${nome}-album-frente.png`) })
      await page.locator('.inspecao-virar-legenda').click()
      await page.screenshot({ path: join(EVID, `${nome}-album-verso.png`) })
      verifica(`${nome}: cabeçalho de volta depois de VER NO ÁLBUM`)
      assert.equal(await page.locator('header.menu').evaluate(e => e.inert), false)
      await diag.fechar(ctx)
      ok(`${nome}: câmera ${cam.carta.join('×')}${paisagemBaixa ? ' (sobreposta ao cabeçalho)' : ''} e Álbum ${alb.carta.join('×')} — as 60 cabem no verso (resumo ${Math.min(cam.fonteMin, alb.fonteMin)}–${Math.max(cam.fonteMax, alb.fonteMax)} px); controles alcançáveis; mesma carta (${id}) da câmera no Álbum`)
    })
  }

  // ======================================================== 1b. sobreposição em paisagem baixa (etapa 13.1)
  await diag.etapa('paisagem-baixa-sobreposicao', async () => {
    const ctx = await contexto('sobreposicao', { viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    await abrirSite(page)
    const sobreposta = () => page.locator('iframe.camera-moldura').evaluate(e => e.classList.contains('sobreposta'))
    const inerte = () => page.locator('header.menu').evaluate(e => e.inert)
    let fr = await revelar(page)
    await page.waitForTimeout(1200)
    assert.equal(await sobreposta(), true); assert.equal(await inerte(), true)
    await page.screenshot({ path: join(EVID, '568x320-sobreposta-frente.png') })
    acao('menor carta (câmera deitada): Fontes abre dentro da carta; tocar na nota ou no painel não vira')
    await fr.locator('#flipButton').click(); assert.equal(await fr.locator('#flipLabel').textContent(), 'Verso')
    await page.waitForTimeout(800)
    await fr.locator('#cardStage .carta2-fontes summary').tap()
    const painelCam = await caixa(fr, '#cardStage .carta2-fontes ul', page), cartaCam = await caixa(fr, '#cardStage .carta2', page)
    assert.ok(painelCam.l >= cartaCam.l - 1 && painelCam.t >= cartaCam.t - 1 && painelCam.r <= cartaCam.r + 1 && painelCam.b <= cartaCam.b + 1, `painel dentro da carta: ${JSON.stringify({ painelCam, cartaCam })}`)
    await fr.locator('#cardStage .carta2-fonte-nota').first().tap()
    assert.equal(await fr.locator('#flipLabel').textContent(), 'Verso', 'tocar na nota não vira')
    await page.screenshot({ path: join(EVID, '568x320-camera-fontes.png') })
    await fr.locator('#cardStage .carta2-fontes summary').tap()
    await fr.locator('#flipButton').click(); assert.equal(await fr.locator('#flipLabel').textContent(), 'Frente')
    acao('girar para retrato com a carta aberta e voltar')
    await page.setViewportSize({ width: 320, height: 568 })
    await page.waitForFunction(() => !document.querySelector('iframe.camera-moldura').classList.contains('sobreposta'))
    assert.equal(await inerte(), false, 'retrato: cabeçalho de volta')
    assert.ok(dentro(await caixa(fr, '#cardTilt', page), 320, 568, 0.5), 'retrato: carta inteira')
    await page.setViewportSize({ width: 568, height: 320 })
    await page.waitForFunction(() => document.querySelector('iframe.camera-moldura').classList.contains('sobreposta'))
    acao('NOVO BAÚ: a carta fecha e o cabeçalho volta')
    await fr.locator('#rescanButton').click()
    await fr.locator('#rewardOverlay').waitFor({ state: 'hidden' })
    await page.waitForFunction(() => !document.querySelector('iframe.camera-moldura').classList.contains('sobreposta'))
    assert.equal(await inerte(), false)
    assert.ok((await page.locator('iframe.camera-moldura').boundingBox()).y > 0, 'iframe de volta abaixo do cabeçalho')
    acao('nova carta e "Fechar câmera"')
    await fr.locator('#openChest').waitFor({ state: 'visible', timeout: 30000 })
    await fr.locator('#openChest').click()
    await fr.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 20000 })
    await page.waitForFunction(() => document.querySelector('iframe.camera-moldura')?.classList.contains('sobreposta'))
    await fr.locator('#fecharCarta').click()
    await page.locator('iframe.camera-moldura').waitFor({ state: 'detached' })
    assert.equal(await inerte(), false, 'cabeçalho operável depois de fechar a câmera')
    acao('navegação pelos painéis depois da sobreposição: Álbum, Início, Câmera')
    await menu(page).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio').waitFor()
    await menu(page).getByRole('button', { name: 'Início' }).click()
    await page.locator('.grimorio').waitFor({ state: 'detached' })
    fr = await revelar(page)
    assert.equal(await sobreposta(), true)
    await fr.locator('#verNoAlbum').click()
    await page.locator('.inspecao-carta').waitFor()
    assert.equal(await inerte(), false, 'VER NO ÁLBUM: cabeçalho de volta')
    await diag.fechar(ctx)
    ok('568 × 320: Fontes da menor carta abre dentro dela e tocar na nota não vira; carta da câmera cobre o cabeçalho (inerte) só com a carta aberta; girar para retrato devolve o cabeçalho e volta a cobrir ao deitar; NOVO BAÚ, "Fechar câmera" e VER NO ÁLBUM devolvem o cabeçalho; Álbum/Início/Câmera seguem navegáveis')
  })

  // ======================================================== 2. interação no Álbum (computador)
  await diag.etapa('album-interacao', async () => {
    // Movimento reduzido só para folhear o livro sem esperar a animação das folhas.
    const ctx = await contexto('album', { viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await abrirSite(page)
    const fr = await revelar(page)
    acao('completar a coleção pelo canal da câmera (59 sorteios temporários)')
    await fr.evaluate(async origem => {
      const rodada = Number(document.documentElement.dataset.rodada)
      await new Promise(fim => { let n = 0; addEventListener('message', ev => { if (ev.data?.tipo === 'sorteio' && ++n === 59) fim() })
        for (let i = 0; i < 59; i++) parent.postMessage({ bau: true, tipo: 'sortear', chave: `cartas-${String(i).padStart(4, '0')}`, rodada }, origem) })
    }, origin)
    await fr.locator('#verNoAlbum').click()
    await page.locator('.inspecao-carta').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.inspecao-carta').waitFor({ state: 'detached' })
    const ant = page.getByRole('button', { name: 'Folha anterior' }), prox = page.getByRole('button', { name: 'Próxima folha' })
    for (let k = 0; k < 30 && await ant.getAttribute('aria-disabled') !== 'true'; k++) { await ant.click(); await page.waitForTimeout(150) }
    for (let k = 0; k < 30 && !await page.locator(`.posicao[data-posicao="${POS_NEGRINHO}"]`).isVisible(); k++) { await prox.click(); await page.waitForTimeout(250) }
    acao(`abrir Negrinho do Pastoreio (${POS_NEGRINHO}) pelo teclado`)
    const abridor = page.locator(`.posicao[data-posicao="${POS_NEGRINHO}"]`)
    await abridor.focus(); await page.keyboard.press('Enter')
    await page.locator('.inspecao-carta').waitFor()
    assert.equal(await page.locator('.inspecao-carta .carta2').getAttribute('data-legend-id'), 'negrinho-do-pastoreio')
    assert.equal(await faceAlbum(page), 'Frente', 'abrir não vira')
    verifica('face escondida inerte e fora do Tab; foco preso no diálogo')
    assert.equal(await page.locator('.inspecao-carta .carta2-verso').getAttribute('inert'), '')
    assert.equal(await page.locator('.inspecao-carta .carta2-verso').getAttribute('aria-hidden'), 'true')
    const focados = new Set()
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab')
      focados.add(await page.evaluate(() => { const a = document.activeElement; return a.closest('[role=dialog]') ? (a.className || a.tagName) : `FORA:${a.tagName}.${a.className}` }))
    }
    assert.ok([...focados].every(f => !f.startsWith('FORA')), `Tab fica no diálogo: ${[...focados]}`)
    assert.ok(![...focados].some(f => /SUMMARY|carta2/.test(f)), `nada da face escondida recebe foco: ${[...focados]}`)
    verifica('Enter/Espaço na legenda, com foco visível')
    await page.locator('.inspecao-virar-legenda').focus()
    for (let i = 0; i < 6 && !await page.evaluate(() => document.activeElement.matches(':focus-visible')); i++) { await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab') }
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('inspecao-virar-legenda') && document.activeElement.matches(':focus-visible') && getComputedStyle(document.activeElement).outlineStyle !== 'none'), true, 'foco visível na legenda')
    await page.keyboard.press('Enter'); assert.equal(await faceAlbum(page), 'Verso')
    await page.keyboard.press('Space'); assert.equal(await faceAlbum(page), 'Frente')
    await page.keyboard.press('Enter'); assert.equal(await faceAlbum(page), 'Verso')
    assert.equal(await page.locator('.inspecao-carta .carta2-frente').getAttribute('inert'), '')
    verifica('Fontes e link não viram a carta')
    await page.locator('.inspecao-carta .carta2-fontes summary').click()
    assert.equal(await page.locator('.inspecao-carta .carta2-fontes').getAttribute('open'), '')
    assert.equal(await faceAlbum(page), 'Verso', 'abrir Fontes não vira')
    const popup = page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null)
    await page.locator('.inspecao-carta .carta2-fontes a').first().click({ modifiers: [] })
    const aba = await popup; if (aba) await aba.close()
    assert.equal(await faceAlbum(page), 'Verso', 'link não vira')
    await page.screenshot({ path: join(EVID, 'album-fontes-abertas.png') })
    verifica('seleção de texto não vira')
    const r = await page.locator('.inspecao-carta .carta2-resumo').boundingBox()
    await page.mouse.move(r.x + 3, r.y + 5); await page.mouse.down(); await page.mouse.move(r.x + r.width - 6, r.y + r.height - 5, { steps: 8 }); await page.mouse.up()
    assert.ok((await page.evaluate(() => String(getSelection()))).length > 20, 'texto selecionado')
    assert.equal(await faceAlbum(page), 'Verso', 'selecionar não vira')
    await page.evaluate(() => getSelection().removeAllRanges())
    verifica('cliques rápidos: verso (3 viradas) + 5 cliques = frente; rotor coerente (8 × 180°)')
    for (let i = 0; i < 5; i++) await page.locator('.inspecao-carta .carta2').click({ delay: 0, position: { x: 30, y: 40 } })
    assert.equal(await faceAlbum(page), 'Frente')
    assert.match(await page.locator('.inspecao-carta .carta2-rotor').getAttribute('style'), /rotateY\(1440deg\)/)
    assert.equal(await page.locator('.inspecao-carta .carta2-fontes[open]').count(), 0, 'Fontes fecham ao voltar à frente')
    verifica('Escape fecha e devolve o foco a quem abriu')
    await page.keyboard.press('Escape')
    await page.locator('.inspecao-carta').waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.posicao ?? document.activeElement?.closest('[data-posicao]')?.dataset.posicao), POS_NEGRINHO, 'foco volta à posição do Negrinho')
    assert.equal(await page.locator('.grimorio').count(), 1, 'só a carta fechou')
    acao(`carta de nome mais longo (${NOME_LONGO.id}, ${POS_NOME_LONGO}), com ${NOME_LONGO.fontes?.length ?? 0} fontes`)
    for (let k = 0; k < 30 && !await page.locator(`.posicao[data-posicao="${POS_NOME_LONGO}"]`).isVisible(); k++) { await prox.click(); await page.waitForTimeout(250) }
    await page.locator(`.posicao[data-posicao="${POS_NOME_LONGO}"]`).click()
    await page.locator('.inspecao-carta').waitFor()
    await page.locator('.inspecao-virar-legenda').click()
    assert.ok(await page.locator('.inspecao-carta .carta2-verso-texto').evaluate(e => e.scrollHeight <= e.clientHeight + 1))
    await page.screenshot({ path: join(EVID, 'album-nome-longo-verso.png') })
    verifica('Fontes com várias referências e notas: painel dentro da carta, nota visível, sem virar')
    await page.locator('.inspecao-carta .carta2-fontes summary').click()
    const painel = await page.locator('.inspecao-carta .carta2-fontes ul').boundingBox(), carta = await page.locator('.inspecao-carta .carta2').boundingBox()
    assert.ok(painel.y >= carta.y - 1 && painel.y + painel.height <= carta.y + carta.height + 1 && painel.x >= carta.x - 1, `painel de fontes dentro da carta: ${JSON.stringify({ painel, carta })}`)
    assert.equal(await page.locator('.inspecao-carta .carta2-fontes li').count(), NOME_LONGO.fontes.length)
    assert.ok(await page.locator('.inspecao-carta .carta2-fonte-nota').first().isVisible(), 'nota da fonte visível')
    await page.locator('.inspecao-carta .carta2-fonte-nota').first().click()
    assert.equal(await faceAlbum(page), 'Verso', 'clicar na nota não vira')
    await page.screenshot({ path: join(EVID, 'album-fontes-varias.png') })
    await diag.fechar(ctx)
    ok('Álbum (teclado): abrir não vira; face escondida inerte e fora do Tab; foco preso no diálogo; Enter/Espaço com foco visível; Fontes e link não viram; seleção não vira; 5 cliques rápidos a partir do verso = frente (rotor 8 × 180°); Escape fecha só a carta e devolve o foco à posição do Negrinho; nome longo cabe; Fontes com várias notas dentro da carta')
  })

  // ======================================================== 3. câmera: teclado, NOVO BAÚ, falha da arte, movimento
  await diag.etapa('camera-interacao', async () => {
    const ctx = await contexto('camera', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    await abrirSite(page)
    const fr = await revelar(page)
    assert.equal(await fr.getByRole('button', { name: 'Toque na carta para virar' }).isVisible(), true)
    assert.equal(await fr.getByRole('button', { name: /GIRAR CARTA/ }).count(), 0)
    verifica('movimento normal: o rotor anima a virada (0,6 s)')
    assert.match(await fr.locator('#cardStage .carta2-rotor').evaluate(e => getComputedStyle(e).transitionDuration), /^0\.6s/)
    acao('Enter e Espaço na legenda da câmera')
    await fr.locator('#flipButton').focus()
    await page.keyboard.press('Enter'); assert.equal(await fr.locator('#flipLabel').textContent(), 'Verso')
    await page.keyboard.press('Space'); assert.equal(await fr.locator('#flipLabel').textContent(), 'Frente')
    acao('NOVO BAÚ: nova carta começa pela frente')
    await fr.locator('#cardStage .carta2').tap()
    await fr.locator('#rescanButton').click()
    await fr.locator('#rewardOverlay').waitFor({ state: 'hidden' })
    assert.equal(await fr.locator('.carta2').count(), 0, 'carta anterior desmontada')
    await ctx.route(/\/casa\/img\/cartas\/[^/]+\.(jpg|webp)$/, r => r.abort())
    await fr.locator('#openChest').waitFor({ state: 'visible', timeout: 30000 })
    await fr.locator('#openChest').click()
    await fr.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 20000 })
    assert.equal(await fr.locator('#flipLabel').textContent(), 'Frente')
    verifica('arte que não carrega: frente 2:3 com o nome, sem imagem de outra lenda')
    await fr.locator('#cardStage .carta2[data-arte="falhou"], #cardStage .carta2[data-arte="pendente"]').waitFor({ timeout: 10000 })
    assert.ok((await fr.locator('#cardStage .carta2-pendente-nome').textContent()).length > 2)
    await page.waitForTimeout(1200)         // fim da entrada da carta (0,94 s)
    await page.screenshot({ path: join(EVID, 'camera-sem-arte.png') })
    // Determinístico: uma carta COM arte oficial montada no mesmo palco, com a imagem bloqueada.
    const falha = await fr.evaluate(async () => {
      const { criarCarta, arteDe } = await import('./carta-duas-faces.js')
      const lendas = await (await fetch('lendas-ra.json')).json()
      const lenda = lendas.find(l => arteDe(l))
      const c = criarCarta(lenda); document.querySelector('#cardTilt').replaceChildren(c.el)
      for (let i = 0; i < 100 && c.el.dataset.arte !== 'falhou'; i++) await new Promise(r => setTimeout(r, 50))
      return { id: lenda.id, arte: c.el.dataset.arte, nome: c.el.querySelector('.carta2-pendente-nome')?.textContent, imgs: c.el.querySelectorAll('img').length }
    })
    assert.equal(falha.arte, 'falhou', JSON.stringify(falha))
    assert.equal(falha.imgs, 0, 'nenhuma imagem quebrada (nem de outra lenda)')
    assert.ok(falha.nome.length > 2)
    await page.screenshot({ path: join(EVID, 'camera-arte-indisponivel.png') })
    await diag.fechar(ctx)
    ok('câmera (celular): legenda discreta no lugar de GIRAR CARTA; Enter/Espaço; virada animada em 0,6 s; NOVO BAÚ desmonta a carta e a próxima começa pela frente; arte que falha vira frente com o nome')
  })

  await diag.etapa('movimento-reduzido-e-video', async () => {
    const ctx = await contexto('reduzido', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await abrirSite(page)
    const fr = await revelar(page)
    assert.match(await fr.locator('#cardStage .carta2-rotor').evaluate(e => getComputedStyle(e).transitionDuration), /^(0s|1e-05s)/, 'câmera sem animação de virar')
    await fr.locator('#verNoAlbum').click()
    await page.locator('.inspecao-carta').waitFor()
    assert.match(await page.locator('.inspecao-carta .carta2-rotor').evaluate(e => getComputedStyle(e).transitionDuration), /^(0s|1e-05s)$/, 'Álbum sem animação de virar')
    await diag.fechar(ctx)
    // Vídeo curto da virada (evidência): movimento normal, celular.
    const vctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, recordVideo: { dir: EVID, size: { width: 390, height: 844 } } })
    await vctx.addInitScript(cameraSimulada, QR)
    const vp = await vctx.newPage()
    await abrirSite(vp)
    const vf = await revelar(vp)
    await vp.waitForTimeout(1400)
    for (let i = 0; i < 2; i++) { await vf.locator('#cardStage .carta2').tap(); await vp.waitForTimeout(1500) }
    const video = vp.video()
    await vctx.close()
    if (video) renameSync(await video.path(), join(EVID, 'virada-camera.webm'))
    ok('movimento reduzido: sem animação de virar na câmera e no Álbum; vídeo curto da virada gravado')
  })

  if (FIREFOX) await diag.etapa('firefox', async () => {
    const ff = await firefox.launch({ channel: 'moz-firefox', executablePath: FIREFOX, headless: true, timeout: 90000 })
    try {
      const ctx = await ff.newContext({ viewport: { width: 1366, height: 768 } })
      const page = await ctx.newPage()
      ctx.on('request', r => { if (new URL(r.url()).pathname.startsWith('/api/')) apis.push(r.url()) })
      await page.goto(`${origin}/ra-apresentacao.html`)
      const linhas = []
      for (const p of palcos) {
        const m = await medir60(page, { width: p.width, height: p.height }, '/carta-duas-faces.js')
        assert.deepEqual(m.transbordam, [], `Firefox, palco ${p.rotulo} (${m.carta.join('×')}): versos que não cabem`)
        assert.ok(m.fonteMin >= 14 && m.fonteMax <= 16, `Firefox ${p.rotulo}: ${m.fonteMin}–${m.fonteMax} px`)
        linhas.push(`${p.rotulo} ${m.carta.join('×')}`)
      }
      await ctx.close()
      ok(`Firefox ${ff.version()}: as 60 cabem no verso nos ${palcos.length} tamanhos reais de palco (${linhas.join('; ')})`)
      // Revelação na câmera e Álbum no Firefox (celular em pé, sem emulação de toque).
      const c2 = await ff.newContext({ viewport: { width: 390, height: 844 } })
      await c2.addInitScript(cameraSimulada, QR)
      const p2 = await c2.newPage()
      await abrirSite(p2)
      const fr = await revelar(p2)
      await fr.locator('#cardStage .carta2').click()
      assert.equal(await fr.locator('#flipLabel').textContent(), 'Verso')
      assert.ok(await fr.locator('#cardStage .carta2-verso-texto').evaluate(e => e.scrollHeight <= e.clientHeight + 1))
      await p2.waitForTimeout(800)
      await p2.screenshot({ path: join(EVID, 'firefox-390x844-camera-verso.png') })
      await fr.locator('#verNoAlbum').click()
      await p2.locator('.inspecao-carta').waitFor({ timeout: 15000 })
      await p2.keyboard.press('Tab')
      await p2.locator('.inspecao-virar-legenda').focus(); await p2.keyboard.press('Enter')
      assert.equal(await faceAlbum(p2), 'Verso')
      await p2.keyboard.press('Escape')
      await p2.locator('.inspecao-carta').waitFor({ state: 'detached' })
      await c2.close()
      ok('Firefox 390×844: revelação na câmera, toque/clique vira, verso sem rolagem; VER NO ÁLBUM, Enter na legenda vira, Escape fecha')
    } finally { await ff.close() }
  })

  verifica('sem API e sem respostas ≥ 400')
  assert.deepEqual(apis, [], 'a apresentação não chama a API')
  assert.deepEqual(ruins.filter(u => !/\/casa\/img\/cartas\//.test(u)), [], 'nenhuma resposta ≥ 400 (fora a falha simulada)')
  ok(`sem chamadas à API; nenhuma resposta ≥ 400; evidências em ${EVID}/ (${readdirSync(EVID).length} arquivos)`)
} catch (e) { erro = e }
await diag.finalizar(erro)
await browser.close(); servidor.kill()
if (erro) { console.error(erro); process.exit(1) }
console.log(`\n${results.length} verificações de cartas de duas faces passaram`)
