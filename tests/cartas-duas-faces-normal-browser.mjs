// Carta de duas faces no SITE NORMAL (contas, API, PostgreSQL) — migração das etapas 13/13.1/18 para a
// new-implements (16/12/2026). Equivalente normal de tests/cartas-duas-faces-browser.mjs (apresentação).
// No normal a câmera é a página ra.html (sem iframe nem sobreposição ao cabeçalho do site), o sorteio é do
// servidor (um por dia, com o QR da própria conta) e o Álbum mostra a coleção da conta.
// Em cada tela (320×568, 360×640, 390×844, 844×390, 740×360, 568×320, 1366×768, 1920×1080), com uma conta nova:
//  - câmera: carta revelada 2:3 inteira na tela, legenda, Frente/Verso, ESCANEAR NOVAMENTE e "Abrir meu grimório"
//    alcançáveis e fora da carta; um toque/clique vira; verso sem rolagem;
//  - as 60 cartas montadas no tamanho REAL do palco da câmera e do Álbum cabem no verso (resumo 14–16 px);
//  - Álbum: a MESMA carta (pelo ID devolvido pelo servidor), inteira, controles alcançáveis, sem rolagem.
// 568×320 (deitado): uma carta com várias fontes e SEM ameaça/encontro (a conta recebe antes as outras 59, então o
// sorteio real só pode trazer essa): Fontes abre dentro da carta, rola por dentro, tocar na nota não vira; girar.
// Álbum (teclado, conta com as 60): abrir não vira; face escondida inerte; foco preso; Enter/Espaço com foco
// visível; Fontes, link e seleção não viram; cliques rápidos; Escape devolve o foco; nome longo; várias fontes.
// Câmera (celular): legenda discreta, Enter/Espaço, 0,6 s; ESCANEAR NOVAMENTE desmonta a carta; arte que falha vira
// frente com o nome. Movimento reduzido sem animação. Firefox (opcional): as 60 nos palcos medidos + revelação.
// Requer: BAU_TEST_SITE (padrão http://localhost:5175/), API de TESTES, BAU_PYTHON, BAU_TEST_DATABASE_URL e
// DATABASE_URL sentinela (backend/conta_teste.py concede/remove cartas e contas @example.com).
import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { gerarPng, matrizDoQr } from '../scripts/gerar-qr-apresentacao.mjs'

const site = process.env.BAU_TEST_SITE || 'http://localhost:5175/'
const origin = new URL(site).origin
const FIREFOX = process.env.BAU_TEST_FIREFOX || ''
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const python = process.env.BAU_PYTHON || ['backend/.venv/bin/python'].find(existsSync)
if (!python || !process.env.BAU_TEST_DATABASE_URL) { console.error('Defina BAU_PYTHON e BAU_TEST_DATABASE_URL (banco de TESTES).'); process.exit(2) }
const helper = (...args) => execFileSync(python, ['conta_teste.py', ...args], { cwd: 'backend', env: process.env, encoding: 'utf8' })
const diag = await criarDiagnostico({ suite: 'cartas-duas-faces-normal', origem: site, build: { pasta: 'site normal' },
  navegador: { motor: FIREFOX ? 'chromium + firefox' : 'chromium', headless: true, args: gpu } })
const EVID = 'tests/artifacts/migracao-new-implements/cartas-normal'
mkdirSync(EVID, { recursive: true })
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }
const acao = d => diag.acao(d)
const verifica = d => diag.verificacao(d)
const criadas = []

const CATALOGO = JSON.parse(readFileSync('public/lendas-ra.json', 'utf8'))
const IDS = CATALOGO.map(l => l.id)
const POS_NEGRINHO = String(CATALOGO.find(l => l.id === 'negrinho-do-pastoreio').numero)
const NOME_LONGO = CATALOGO.reduce((a, b) => (b.nome.length > a.nome.length ? b : a))
const POS_NOME_LONGO = String(NOME_LONGO.numero)
// Carta com várias fontes e SEM ameaça/encontro (o painel Fontes fica à esquerda do rodapé): a de mais fontes.
const VARIAS = CATALOGO.filter(l => !l.ameaca && !l.encontro && (l.fontes?.length ?? 0) >= 2).sort((a, b) => b.fontes.length - a.fontes.length)[0]
assert.ok(VARIAS, 'há carta com 2+ fontes e sem ameaça/encontro')

function cameraSimulada(src) {
  if (!navigator.mediaDevices || !src) return
  navigator.mediaDevices.getUserMedia = async () => {
    const i = new Image(); i.src = src; await i.decode()
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d')
    const pintar = () => { x.fillStyle = '#7d7d7d'; x.fillRect(0, 0, 1280, 720); x.imageSmoothingEnabled = false; x.drawImage(i, 390, 110, 500, 500) }
    pintar(); const t = setInterval(pintar, 60); addEventListener('pagehide', () => clearInterval(t), { once: true })
    return c.captureStream(15)
  }
}

const browser = await chromium.launch({ args: gpu })
const ruins = []
// Conta nova (opcionalmente com cartas concedidas) e o QR DELA, para a câmera simulada.
async function conta(nome, concedidas = []) {
  const tmp = await browser.newContext()
  const email = `cartas-normal-${randomUUID()}@example.com`
  const r = await tmp.request.post(`${origin}/api/auth/register`, { headers, data: { username: nome, email, password: randomUUID() } })
  assert.equal(r.status(), 201, await r.text())
  criadas.push(email)
  if (concedidas.length) helper('conceder', '--email', email, '--ids', concedidas.join(','))
  const token = (await (await tmp.request.get(`${origin}/api/qr`)).json()).token
  const cookies = await tmp.cookies(); await tmp.close()
  const qr = `data:image/png;base64,${Buffer.from(gerarPng(matrizDoQr(`${origin}/ra.html#bau=${token}`))).toString('base64')}`
  return { email, cookies, qr }
}
async function contexto(nome, opcoes, c) {
  const ctx = await diag.contexto(browser, nome, opcoes)
  if (c) { await ctx.addCookies(c.cookies); await ctx.addInitScript(cameraSimulada, c.qr) }
  ctx.on('response', r => { const u = new URL(r.url()); if (r.status() >= 400 && !(u.pathname.startsWith('/api/') && [401, 409].includes(r.status()))) ruins.push(`${r.status()} ${r.url()}`) })
  return ctx
}
// Câmera do normal: ra.html → INICIAR CÂMERA → ABRIR BAÚ (sorteio no servidor). Devolve o ID sorteado.
async function revelar(page) {
  acao('ra.html → INICIAR CÂMERA → ABRIR BAÚ')
  await page.goto(`${origin}/ra.html`)
  await page.getByRole('button', { name: 'INICIAR CÂMERA' }).click()
  await page.locator('#openChest:not([hidden])').waitFor({ timeout: 30000 })
  const resposta = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/draws')
  await page.locator('#openChest').click()
  const corpo = await (await resposta).json()
  await page.locator('#rewardOverlay:not([hidden])').waitFor({ timeout: 20000 })
  await page.locator('#cardStage .carta2').waitFor()
  assert.equal(await page.locator('#cardStage .carta2').getAttribute('data-legend-id'), corpo.legend.id, 'a carta mostrada é a sorteada pelo servidor')
  return corpo.legend.id
}
async function caixa(page, sel) {
  return page.locator(sel).first().evaluate(e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom } })
}
const dentro = (c, w, h, m = 0) => c.l >= -m && c.t >= -m && c.r <= w + m && c.b <= h + m
const cruza = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1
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
async function abrirNoAlbum(page, id) {
  await page.goto(`${origin}/?album=1&carta=${encodeURIComponent(id)}`)
  await page.locator('.inspecao-carta').waitFor({ timeout: 15000 })
}

const palcos = []
let erro = null
try {
  // ======================================================== 1. tamanhos de tela (uma conta por tela)
  const TELAS = [[320, 568], [360, 640], [390, 844], [844, 390], [740, 360], [568, 320], [1366, 768], [1920, 1080]]
  for (const [w, h] of TELAS) {
    const nome = `${w}x${h}`, celular = w < 900
    await diag.etapa(`tela-${nome}`, async () => {
      const c = await conta(`Cartas ${nome}`)
      const ctx = await contexto(nome, { viewport: { width: w, height: h }, isMobile: celular, hasTouch: celular, reducedMotion: 'reduce' }, c)
      const page = await ctx.newPage()
      const id = await revelar(page)
      await page.waitForTimeout(300)
      verifica(`${nome}: câmera — carta 2:3 inteira, controles alcançáveis e fora da carta`)
      const carta = await caixa(page, '#cardTilt')
      assert.ok(dentro(carta, w, h, 0.5), `${nome}: carta da câmera na tela ${JSON.stringify(carta)}`)
      assert.ok(Math.abs((carta.r - carta.l) / (carta.b - carta.t) - 2 / 3) < 0.01, `${nome}: proporção 2:3`)
      for (const sel of ['#flipButton', '#rescanButton', '#flipLabel', '#demoNotice a']) {
        const q = await caixa(page, sel)
        assert.ok(dentro(q, w, h, 0.5), `${nome}: ${sel} alcançável ${JSON.stringify(q)}`)
        assert.ok(!cruza(q, carta), `${nome}: ${sel} fora da carta`)
      }
      assert.equal(await page.locator('#flipLabel').textContent(), 'Frente')
      assert.equal(await page.locator('.carta2').count(), 1, 'uma carta só (sem terceira face nem cópia)')
      const cam = await medir60(page, '#cardStage', './carta-duas-faces.js')
      palcos.push({ rotulo: `${nome} câmera`, ...cam.palco })
      assert.equal(cam.total, 60)
      assert.deepEqual(cam.transbordam, [], `${nome}: câmera ${cam.carta.join('×')}: versos que não cabem`)
      assert.ok(cam.fonteMin >= 14 && cam.fonteMax <= 16, `${nome}: câmera, resumo ${cam.fonteMin}–${cam.fonteMax} px`)
      await page.screenshot({ path: join(EVID, `${nome}-camera-frente.png`) })
      acao('tocar/clicar na carta da câmera')
      if (celular) await page.locator('#cardStage .carta2').tap(); else await page.locator('#cardStage .carta2').click()
      assert.equal(await page.locator('#flipLabel').textContent(), 'Verso')
      assert.ok(await page.locator('#cardStage .carta2-verso-texto').evaluate(e => e.scrollHeight <= e.clientHeight + 1), `${nome}: verso da carta revelada sem rolagem`)
      await page.screenshot({ path: join(EVID, `${nome}-camera-verso.png`) })
      acao('Abrir meu grimório → a mesma carta no Álbum')
      await page.getByRole('link', { name: 'Abrir meu grimório' }).click()
      await page.locator('.grimorio').waitFor({ timeout: 15000 })
      await abrirNoAlbum(page, id)
      verifica(`${nome}: Álbum abre a mesma carta, inteira, com controles alcançáveis`)
      assert.equal(await page.locator('.inspecao-carta .carta2').getAttribute('data-legend-id'), id, 'mesma carta da câmera')
      assert.equal(await faceAlbum(page), 'Frente')
      const cartaAlb = await caixa(page, '.inspecao-inclinacao')
      assert.ok(dentro(cartaAlb, w, h, 0.5), `${nome}: carta do Álbum na tela ${JSON.stringify(cartaAlb)}`)
      for (const sel of ['.inspecao-fechar', '.inspecao-virar-legenda']) {
        const q = await caixa(page, sel)
        assert.ok(dentro(q, w, h, 0.5), `${nome}: ${sel} alcançável`)
        assert.ok(!cruza(q, cartaAlb), `${nome}: ${sel} fora da carta`)
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1), `${nome}: sem rolagem do documento`)
      const alb = await medir60(page, '.inspecao-palco', '/carta-duas-faces.js')
      palcos.push({ rotulo: `${nome} Álbum`, ...alb.palco })
      assert.deepEqual(alb.transbordam, [], `${nome}: Álbum ${alb.carta.join('×')}: versos que não cabem`)
      assert.ok(alb.fonteMin >= 14 && alb.fonteMax <= 16, `${nome}: Álbum, resumo ${alb.fonteMin}–${alb.fonteMax} px`)
      await page.screenshot({ path: join(EVID, `${nome}-album-frente.png`) })
      await page.locator('.inspecao-virar-legenda').click()
      await page.screenshot({ path: join(EVID, `${nome}-album-verso.png`) })
      await diag.fechar(ctx)
      ok(`${nome}: câmera ${cam.carta.join('×')} e Álbum ${alb.carta.join('×')} — as 60 cabem no verso (resumo ${Math.min(cam.fonteMin, alb.fonteMin)}–${Math.max(cam.fonteMax, alb.fonteMax)} px); controles alcançáveis; mesma carta (${id}) da câmera no Álbum`)
    })
  }

  // ======================================================== 1b. 568 × 320: carta com várias fontes, sem ameaça/encontro
  await diag.etapa('paisagem-baixa-fontes', async () => {
    const c = await conta('Cartas deitado', IDS.filter(id => id !== VARIAS.id))
    const ctx = await contexto('deitado', { viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true }, c)
    const page = await ctx.newPage()
    const id = await revelar(page)
    assert.equal(id, VARIAS.id, 'o sorteio real trouxe a única carta que faltava')
    await page.waitForTimeout(1200)
    const carta = await caixa(page, '#cardTilt')
    assert.ok(dentro(carta, 568, 320, 0.5), `568×320: carta inteira (${JSON.stringify(carta)})`)
    await page.screenshot({ path: join(EVID, '568x320-camera-frente.png') })
    acao(`${VARIAS.id} (${VARIAS.fontes.length} fontes, sem ameaça/encontro): Fontes dentro da carta`)
    await page.locator('#flipButton').click(); assert.equal(await page.locator('#flipLabel').textContent(), 'Verso')
    await page.waitForTimeout(800)
    assert.ok(await page.locator('#cardStage .carta2-verso-texto').evaluate(e => e.scrollHeight <= e.clientHeight + 1), 'verso sem rolagem do relato em 568×320')
    await page.locator('#cardStage .carta2-fontes summary').tap()
    const painel = await caixa(page, '#cardStage .carta2-fontes ul'), cartaEl = await caixa(page, '#cardStage .carta2')
    assert.ok(painel.l >= cartaEl.l - 1 && painel.t >= cartaEl.t - 1 && painel.r <= cartaEl.r + 1 && painel.b <= cartaEl.b + 1, `painel dentro da carta: ${JSON.stringify({ painel, cartaEl })}`)
    assert.equal(await page.locator('#cardStage .carta2-fontes li').count(), VARIAS.fontes.length)
    const rolagem = await page.locator('#cardStage .carta2-fontes ul').evaluate(e => { const antes = e.scrollHeight > e.clientHeight; e.scrollTop = e.scrollHeight; return { rola: antes, ultimoVisivel: (() => { const a = [...e.querySelectorAll('a')].pop().getBoundingClientRect(), q = e.getBoundingClientRect(); return a.bottom > q.top + 8 && a.top < q.bottom - 8 })() } })   // alcançável (o título longo pode ser mais alto que o painel)
    assert.ok(rolagem.ultimoVisivel, `último link alcançável rolando o painel (${JSON.stringify(rolagem)})`)
    await page.locator('#cardStage .carta2-fonte-nota').first().tap()
    assert.equal(await page.locator('#flipLabel').textContent(), 'Verso', 'tocar na nota não vira')
    await page.screenshot({ path: join(EVID, '568x320-camera-fontes.png') })
    await page.locator('#cardStage .carta2-fontes summary').tap()
    acao('girar para retrato e voltar com a carta aberta')
    await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(400)
    assert.ok(dentro(await caixa(page, '#cardTilt'), 320, 568, 0.5), 'retrato: carta inteira')
    await page.setViewportSize({ width: 568, height: 320 }); await page.waitForTimeout(400)
    assert.ok(dentro(await caixa(page, '#cardTilt'), 568, 320, 0.5), 'deitado de novo: carta inteira')
    acao('no Álbum: a mesma carta, Fontes dentro da carta')
    await abrirNoAlbum(page, id)
    await page.locator('.inspecao-virar-legenda').click()
    await page.locator('.inspecao-carta .carta2-fontes summary').click()
    const pa = await page.locator('.inspecao-carta .carta2-fontes ul').boundingBox(), ca = await page.locator('.inspecao-carta .carta2').boundingBox()
    assert.ok(pa.y >= ca.y - 1 && pa.y + pa.height <= ca.y + ca.height + 1 && pa.x >= ca.x - 1 && pa.x + pa.width <= ca.x + ca.width + 1, `Álbum 568×320: painel dentro da carta ${JSON.stringify({ pa, ca })}`)
    assert.equal(await faceAlbum(page), 'Verso', 'abrir Fontes não vira')
    await page.screenshot({ path: join(EVID, '568x320-album-fontes.png') })
    await diag.fechar(ctx)
    ok(`568 × 320: ${VARIAS.nome} (${VARIAS.fontes.length} fontes, sem ameaça/encontro) sorteada pelo servidor; verso sem rolagem; Fontes abre dentro da carta na câmera e no Álbum, rola por dentro até o último link, tocar na nota não vira; girar mantém a carta inteira`)
  })

  // ======================================================== 2. interação no Álbum (computador, conta com as 60)
  await diag.etapa('album-interacao', async () => {
    const c = await conta('Cartas Álbum', IDS)
    const ctx = await contexto('album', { viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }, c)
    const page = await ctx.newPage()
    await page.goto(`${origin}/?album=1`)
    await page.getByText('60/60', { exact: true }).waitFor({ timeout: 15000 })
    const ant = page.getByRole('button', { name: 'Folha anterior' }), prox = page.getByRole('button', { name: 'Próxima folha' })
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
    for (let k = 0; k < 30 && !await page.locator(`.posicao[data-posicao="${POS_NOME_LONGO}"]`).isVisible(); k++) {
      const n = Number(POS_NOME_LONGO), visiveis = await page.locator('.posicao:visible').evaluateAll(es => es.map(e => Number(e.dataset.posicao)))
      if (visiveis.length && Math.min(...visiveis) > n) await ant.click(); else await prox.click()
      await page.waitForTimeout(250)
    }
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
    ok('Álbum (teclado, conta com 60/60): abrir não vira; face escondida inerte e fora do Tab; foco preso no diálogo; Enter/Espaço com foco visível; Fontes e link não viram; seleção não vira; 5 cliques rápidos a partir do verso = frente (rotor 8 × 180°); Escape fecha só a carta e devolve o foco à posição do Negrinho; nome longo cabe; Fontes com várias notas dentro da carta')
  })

  // ======================================================== 3. câmera: teclado, ESCANEAR NOVAMENTE, falha da arte
  await diag.etapa('camera-interacao', async () => {
    const c = await conta('Cartas câmera')
    const ctx = await contexto('camera', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, c)
    const page = await ctx.newPage()
    await revelar(page)
    assert.equal(await page.getByRole('button', { name: 'Toque na carta para virar' }).isVisible(), true)
    assert.equal(await page.getByRole('button', { name: /GIRAR CARTA/ }).count(), 0)
    assert.match(await page.locator('#cardStage .carta2-rotor').evaluate(e => getComputedStyle(e).transitionDuration), /^0\.6s/)
    await page.locator('#flipButton').focus()
    await page.keyboard.press('Enter'); assert.equal(await page.locator('#flipLabel').textContent(), 'Verso')
    await page.keyboard.press('Space'); assert.equal(await page.locator('#flipLabel').textContent(), 'Frente')
    acao('ESCANEAR NOVAMENTE: a carta é desmontada (a próxima abertura exige outro dia: cota do servidor)')
    await page.locator('#cardStage .carta2').tap()
    await page.locator('#rescanButton').click()
    await page.locator('#rewardOverlay').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('.carta2').count(), 0, 'carta anterior desmontada')
    verifica('arte que não carrega: frente 2:3 com o nome, sem imagem de outra lenda')
    await ctx.route(/\/casa\/img\/cartas\/[^/]+\.(jpg|webp)$/, r => r.abort())
    const falha = await page.evaluate(async () => {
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
    await diag.fechar(ctx)
    ok('câmera (celular): legenda discreta no lugar de GIRAR CARTA; Enter/Espaço; virada animada em 0,6 s; ESCANEAR NOVAMENTE desmonta a carta; arte que falha vira frente com o nome')
  })

  await diag.etapa('movimento-reduzido-e-video', async () => {
    const c = await conta('Cartas reduzido')
    const ctx = await contexto('reduzido', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, c)
    const page = await ctx.newPage()
    const id = await revelar(page)
    assert.match(await page.locator('#cardStage .carta2-rotor').evaluate(e => getComputedStyle(e).transitionDuration), /^(0s|1e-05s)/, 'câmera sem animação de virar')
    await abrirNoAlbum(page, id)
    assert.match(await page.locator('.inspecao-carta .carta2-rotor').evaluate(e => getComputedStyle(e).transitionDuration), /^(0s|1e-05s)$/, 'Álbum sem animação de virar')
    await diag.fechar(ctx)
    const cv = await conta('Cartas vídeo')
    const vctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, recordVideo: { dir: EVID, size: { width: 390, height: 844 } } })
    await vctx.addCookies(cv.cookies); await vctx.addInitScript(cameraSimulada, cv.qr)
    const vp = await vctx.newPage()
    await revelar(vp)
    await vp.waitForTimeout(1400)
    for (let i = 0; i < 2; i++) { await vp.locator('#cardStage .carta2').tap(); await vp.waitForTimeout(1500) }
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
      await page.goto(`${origin}/ra.html`)
      const linhas = []
      for (const p of palcos) {
        const m = await medir60(page, { width: p.width, height: p.height }, '/carta-duas-faces.js')
        assert.deepEqual(m.transbordam, [], `Firefox, palco ${p.rotulo} (${m.carta.join('×')}): versos que não cabem`)
        assert.ok(m.fonteMin >= 14 && m.fonteMax <= 16, `Firefox ${p.rotulo}: ${m.fonteMin}–${m.fonteMax} px`)
        linhas.push(`${p.rotulo} ${m.carta.join('×')}`)
      }
      await ctx.close()
      ok(`Firefox ${ff.version()}: as 60 cabem no verso nos ${palcos.length} tamanhos reais de palco (${linhas.join('; ')})`)
      const c = await conta('Cartas Firefox')
      const c2 = await ff.newContext({ viewport: { width: 390, height: 844 } })
      await c2.addCookies(c.cookies); await c2.addInitScript(cameraSimulada, c.qr)
      const p2 = await c2.newPage()
      const id = await revelar(p2)
      await p2.locator('#cardStage .carta2').click()
      assert.equal(await p2.locator('#flipLabel').textContent(), 'Verso')
      assert.ok(await p2.locator('#cardStage .carta2-verso-texto').evaluate(e => e.scrollHeight <= e.clientHeight + 1))
      await p2.waitForTimeout(800)
      await p2.screenshot({ path: join(EVID, 'firefox-390x844-camera-verso.png') })
      await abrirNoAlbum(p2, id)
      await p2.locator('.inspecao-virar-legenda').focus(); await p2.keyboard.press('Enter')
      assert.equal(await faceAlbum(p2), 'Verso')
      await p2.keyboard.press('Escape')
      await p2.locator('.inspecao-carta').waitFor({ state: 'detached' })
      await c2.close()
      ok('Firefox 390×844 (conta real): revelação na câmera, clique vira, verso sem rolagem; a mesma carta no Álbum, Enter na legenda vira, Escape fecha')
    } finally { await ff.close() }
  })

  verifica('nenhuma resposta ≥ 400 inesperada')
  assert.deepEqual(ruins.filter(u => !/\/casa\/img\/cartas\//.test(u)), [], 'nenhuma resposta ≥ 400 (fora a falha simulada e 401/409 da API)')
  ok(`nenhuma resposta ≥ 400 inesperada; evidências em ${EVID}/ (${readdirSync(EVID).length} arquivos)`)
} catch (e) { erro = e }
await diag.finalizar(erro)
await browser.close()
try { if (criadas.length) console.log(helper('remover', ...criadas.flatMap(e => ['--email', e])).trim()) } catch (e) { console.error('aviso: contas não removidas:', e.message) }
if (erro) { console.error(erro); process.exit(1) }
console.log(`\n${results.length} verificações de cartas de duas faces (site normal) passaram`)
