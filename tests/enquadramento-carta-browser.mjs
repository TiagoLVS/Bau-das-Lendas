// Enquadramento da carta na revelação do baú (câmera e cena REAIS do projeto, entrada simulada), no
// build da apresentação (sem API). Em cada abertura, um amostrador roda a cada quadro DENTRO da câmera
// e projeta os quatro cantos da carta 3D exibida (câmera Three.js da cena + tamanho CSS do canvas),
// sem usar o cálculo da correção. Exige:
//  - durante a subida, a parte visível da carta nunca passa das bordas da tela;
//  - ao terminar, a carta inteira (moldura incluída) dentro da área útil: abaixo da linha de cima da
//    câmera e acima dos controles de baixo, com margem; proporção preservada; sem saltos;
//  - o painel HTML da carta revelada (que aparece depois) dentro da tela;
//  - QR pequeno, médio e grande, no centro e perto das bordas; telas de computador, janela larga/baixa,
//    celular em pé e deitado; redimensionar/girar durante a revelação; movimento reduzido; várias
//    aberturas seguidas sem acumular recursos.
// Título durante a revelação (etapa 10.2): o mesmo amostrador mede, a cada quadro, o estado visual
// EFETIVO do título "O ritual de descoberta" (opacidade acumulada, visibility, display; um título
// invisível conserva o retângulo) e a área do TEXTO dele sobre a carta. Exige: título visível antes de
// abrir e depois de terminar (inclusive na abertura seguinte); nenhum quadro com o título visível sobre
// a carta; recolhido onde a carta termina sobre ele e mantido onde não termina (tela larga); giro
// retrato ↔ paisagem e retrato → computador no meio da subida; reinício, suspensão e saída/retorno no
// meio da animação (título restaurado, nenhuma carta antiga reaparece); movimento reduzido.
// Uso: npm run build:apresentacao && node tests/enquadramento-carta-browser.mjs
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'

const PORTA = Number(process.env.BAU_TEST_PORTA_ENQUADRAMENTO || 5188)
const origin = `http://localhost:${PORTA}`
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
if (!existsSync('dist-apresentacao/index.html')) { console.error('Compile antes: npm run build:apresentacao'); process.exit(1) }
const diag = await criarDiagnostico({ suite: 'enquadramento-carta', origem: origin, build: { pasta: 'dist-apresentacao' },
  navegador: { motor: 'chromium', headless: true, args: gpu, video: 'canvas 1280×720 com o PNG de IMPRESSAO/ (tamanho e posição variáveis)' } })
const capturas = join(diag.pasta, 'capturas')
mkdirSync(capturas, { recursive: true })
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }

const servidor = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--mode', 'apresentacao', '--port', String(PORTA), '--strictPort'], { stdio: 'ignore' })
for (let i = 0; ; i++) {
  try { if ((await fetch(origin)).ok) break } catch { /* subindo */ }
  if (i > 100 || servidor.exitCode !== null) { await diag.finalizar(Error('servidor não subiu')); process.exit(1) }
  await new Promise(r => setTimeout(r, 100))
}

// Câmera simulada: o PNG impresso do QR desenhado num vídeo 1280×720, com tamanho e posição ajustáveis.
// (7F.1) O init script também roda no about:blank inicial da página (contexto não seguro, sem
// navigator.mediaDevices): só esse documento auxiliar é pulado. Em qualquer outro documento sem a API, a
// atribuição continua lançando (preparação incompleta não é aceita). __camera.instalado/chamadas confirmam o mock.
function cameraSimulada(src) {
  if (!navigator.mediaDevices && location.href === 'about:blank' && !window.isSecureContext) return
  const image = new Image(); image.src = src
  window.__camera = { qr: { x: 390, y: 110, lado: 500 }, instalado: false, chamadas: 0 }
  navigator.mediaDevices.getUserMedia = async () => {
    window.__camera.chamadas++
    await image.decode()
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720
    const x = c.getContext('2d')
    const pintar = () => { const q = window.__camera.qr; x.fillStyle = '#7d7d7d'; x.fillRect(0, 0, 1280, 720); x.imageSmoothingEnabled = false; x.drawImage(image, q.x, q.y, q.lado, q.lado) }
    pintar(); setInterval(pintar, 50)
    return c.captureStream(20)
  }
  window.__camera.instalado = true
}
const QR = `data:image/png;base64,${readFileSync('IMPRESSAO/QR-APRESENTACAO.png').toString('base64')}`

// Amostrador (roda no iframe da câmera): cantos da carta 3D projetados em px CSS, a cada quadro.
function iniciarAmostras() {
  const canvas = document.querySelector('#ar canvas'), cena = canvas?.__bauCena
  if (!cena) throw Error('cena da câmera indisponível')
  const { camera, carta } = cena, V = carta.position.constructor
  const v = new V(), cantos = [[-0.21, -0.295], [0.21, -0.295], [0.21, 0.295], [-0.21, 0.295]]
  const hud = document.querySelector('#hud'), titulo = document.querySelector('#hud h1')
  const opacidade = el => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return 0; o *= Number(s.opacity) } return o }
  const sobre = (el, c) => { if (!el) return 0; const f = document.createRange(); f.selectNodeContents(el); let area = 0
    for (const q of f.getClientRects()) { const w = Math.min(q.right, c.r) - Math.max(q.left, c.l), h = Math.min(q.bottom, c.b) - Math.max(q.top, c.tp); if (w > 0 && h > 0) area += w * h }
    return Math.round(area) }
  window.__amostras = []; window.__amostrando = true; const t0 = performance.now()
  const passo = () => {
    if (!window.__amostrando) return
    if (carta.visible) {
      carta.updateMatrixWorld(true); camera.updateMatrixWorld(true)
      const r = canvas.getBoundingClientRect(), xs = [], ys = []; let atras = false
      for (const [x, y] of cantos) {
        v.set(x, y, 0).applyMatrix4(carta.matrixWorld).project(camera)
        if (v.z > 1 || v.z < -1) atras = true
        xs.push(r.left + (v.x + 1) / 2 * r.width); ys.push(r.top + (1 - v.y) / 2 * r.height)
      }
      const caixa = { l: Math.min(...xs), r: Math.max(...xs), tp: Math.min(...ys), b: Math.max(...ys) }
      const outros = {}
      for (const sel of ['#status', '#progress']) { const el = document.querySelector(sel); if (opacidade(el) > 0.05) outros[sel] = sobre(el, caixa) }
      window.__amostras.push({ t: Math.round(performance.now() - t0), ...caixa, atras, vw: innerWidth, vh: innerHeight,
        titulo: { op: +opacidade(titulo).toFixed(3), sobre: sobre(titulo, caixa), recolhido: hud.dataset.titulo === 'recolhido' }, outros })
    }
    requestAnimationFrame(passo)
  }
  requestAnimationFrame(passo)
}
// Estado visual efetivo do título (fora da revelação ele deve estar normal: opacidade 1, sem atributo).
const estadoTitulo = frame => frame.evaluate(() => {
  const el = document.querySelector('#hud h1'); let o = 1
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') { o = 0; break } o *= Number(s.opacity) }
  return { op: o, recolhido: document.querySelector('#hud').dataset.titulo === 'recolhido' }
})
async function tituloNormal(frame, rotulo) {
  diag.verificacao(`${rotulo}: título visível (estado visual efetivo)`)
  // A volta tem um esmaecer de 0,18 s: espera terminar (sem passar disso a verificação falha abaixo).
  await frame.waitForFunction(() => !document.querySelector('#hud').dataset.titulo && getComputedStyle(document.querySelector('#hud h1')).opacity === '1', null, { timeout: 3000 })
    .catch(() => {})
  const e = await estadoTitulo(frame)
  assert.ok(e.op > 0.99 && !e.recolhido, `${rotulo}: título não está visível normalmente: ${JSON.stringify(e)}`)
}
const cartaNaCena = frame => frame.evaluate(() => Boolean(document.querySelector('#ar canvas')?.__bauCena?.carta.visible))
const areaUtil = frame => frame.evaluate(() => {
  const linha = document.querySelector('#hud .row').getBoundingClientRect(), baixo = document.querySelector('#hud .bottom').getBoundingClientRect()
  return { l: 8, r: innerWidth - 8, tp: linha.bottom + 8, b: baixo.top - 8, vw: innerWidth, vh: innerHeight }
})

const browser = await chromium.launch({ headless: true, args: gpu })
let falha = null
const mocks = []   // (7F.1) estado do mock por contexto
async function abrirCameraEm(nome, opcoes) {
  const ctx = await diag.contexto(browser, nome, opcoes)
  await ctx.route('**/api/**', r => r.abort())
  await ctx.addInitScript(cameraSimulada, QR)
  const page = await ctx.newPage()
  await page.goto(origin)
  await page.getByRole('dialog').getByRole('button', { name: 'Entendi, continuar' }).click()
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Câmera' }).click()
  const frame = await (await page.locator('iframe.camera-moldura').elementHandle()).contentFrame()
  await frame.waitForURL(/ra-apresentacao/)
  await frame.waitForFunction(() => Number(document.documentElement.dataset.rodada) > 0)
  await frame.locator('#start').click()
  await frame.waitForFunction(() => document.documentElement.dataset.leitura === 'ativa', null, { timeout: 20000 })
  // (7F.1) preparação: no iframe da câmera, o mock está instalado e o fluxo simulado foi pedido
  const mock = await frame.evaluate(() => ({ instalado: window.__camera?.instalado === true, chamadas: window.__camera?.chamadas ?? 0, url: location.pathname }))
  assert.ok(mock.instalado && mock.chamadas >= 1, `câmera simulada não instalada/usada no iframe da câmera: ${JSON.stringify(mock)}`)
  mocks.push({ contexto: nome, ...mock })
  return { ctx, page, frame }
}
// Uma abertura medida. `durante` roda no meio da subida (ex.: girar a tela).
async function abrirMedindo({ page, frame }, rotulo, { durante = null, captura = false } = {}) {
  await frame.locator('#openChest').waitFor({ state: 'visible', timeout: 20000 })
  await tituloNormal(frame, `${rotulo} (antes de abrir)`)
  await frame.evaluate(iniciarAmostras)
  diag.acao(`${rotulo}: ABRIR BAÚ`)
  await frame.locator('#openChest').click()
  if (captura) { await page.waitForTimeout(700); await page.screenshot({ path: join(capturas, `${rotulo}-meio.png`) }) }
  if (durante) await durante()
  // Fim da subida (≈1,6 s) ou carta já revelada (movimento reduzido: sequência 3× mais curta).
  await frame.waitForFunction(() => !document.querySelector('#rewardOverlay').hidden || (window.__amostras.length && window.__amostras.at(-1).t > 1500), null, { timeout: 15000 })
  if (captura) await page.screenshot({ path: join(capturas, `${rotulo}-fim-da-subida.png`) })
  await frame.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 15000 })
  const amostras = await frame.evaluate(() => { window.__amostrando = false; return window.__amostras })
  const area = await areaUtil(frame)
  // Etapa 13: #cardStage virou o palco (toda a área livre); a carta HTML é o encaixe 2:3 dentro dele.
  const painel = await frame.evaluate(() => { const r = document.querySelector('#cardTilt').getBoundingClientRect(); return { l: r.left, r: r.right, tp: r.top, b: r.bottom, vw: innerWidth, vh: innerHeight } })
  await tituloNormal(frame, `${rotulo} (carta revelada)`)
  if (captura) { await page.waitForTimeout(1000); await page.screenshot({ path: join(capturas, `${rotulo}-revelada.png`) }) }
  return { amostras, area, painel }
}
function conferir(rotulo, { amostras, area, painel }, { desdeT = 0, titulo = null } = {}) {
  diag.verificacao(`${rotulo}: carta inteira na tela durante a subida e na área útil ao terminar`)
  assert.ok(amostras.length >= 8, `${rotulo}: poucas amostras (${amostras.length})`)
  const tol = 1.5
  for (const a of amostras.filter(a => a.t >= desdeT)) {
    assert.ok(!a.atras, `${rotulo}: carta atrás da câmera em ${a.t} ms`)
    assert.ok(a.l >= -tol && a.tp >= -tol && a.r <= a.vw + tol && a.b <= a.vh + tol,
      `${rotulo}: carta cortada pela borda da tela em ${a.t} ms: ${JSON.stringify(a)}`)
  }
  const fim = amostras.at(-1)
  assert.ok(fim.l >= area.l - tol && fim.r <= area.r + tol && fim.tp >= area.tp - tol && fim.b <= area.b + tol,
    `${rotulo}: carta fora da área útil ao terminar: ${JSON.stringify({ fim, area })}`)
  const proporcao = (fim.r - fim.l) / (fim.b - fim.tp)
  assert.ok(proporcao > 0.5 && proporcao < 0.95, `${rotulo}: proporção da carta alterada (${proporcao.toFixed(2)})`)
  // Sem saltos: o centro não pula mais que 30% da menor dimensão da tela entre dois quadros.
  for (let i = 1; i < amostras.length; i++) {
    const [a, b] = [amostras[i - 1], amostras[i]]
    if (a.vw !== b.vw || a.vh !== b.vh) continue          // quadro do redimensionamento
    const salto = Math.hypot((a.l + a.r - b.l - b.r) / 2, (a.tp + a.b - b.tp - b.b) / 2)
    assert.ok(salto < 0.3 * Math.min(b.vw, b.vh), `${rotulo}: salto de ${salto.toFixed(0)} px em ${b.t} ms`)
  }
  assert.ok(painel.l >= -tol && painel.tp >= -tol && painel.r <= painel.vw + tol && painel.b <= painel.vh + tol, `${rotulo}: painel HTML da carta fora da tela ${JSON.stringify(painel)}`)
  // Etapa 10.2: nenhum quadro com o título visível desenhado sobre a carta.
  diag.verificacao(`${rotulo}: título não encobre a carta`)
  for (const a of amostras) assert.ok(a.titulo.op <= 0.05 || a.titulo.sobre <= 4,
    `${rotulo}: título visível (opacidade ${a.titulo.op}) sobre a carta em ${a.t} ms: ${a.titulo.sobre} px²`)
  if (titulo === 'recolhe') assert.ok(amostras[0].titulo.op <= 0.05 && amostras.every(a => a.titulo.recolhido),
    `${rotulo}: título deveria estar recolhido desde o 1º quadro da carta: ${JSON.stringify(amostras[0].titulo)}`)
  if (titulo === 'fica') assert.ok(amostras.every(a => a.titulo.op > 0.99 && !a.titulo.recolhido),
    `${rotulo}: a carta não termina sobre o título nesta tela; ele deveria continuar visível`)
  const outros = {}
  for (const a of amostras) for (const [k, v] of Object.entries(a.outros || {})) if (v > 4) { const o = outros[k] ||= { quadros: 0, maxPx2: 0 }; o.quadros++; o.maxPx2 = Math.max(o.maxPx2, v) }
  return { final: fim, area, alturaFinal: Math.round(fim.b - fim.tp), titulo: amostras.some(a => a.titulo.recolhido) ? 'recolhido' : 'visível', outrosSobreACarta: outros }
}
async function novoBau(frame) {
  await frame.locator('#rescanButton').click()
  await frame.locator('#rewardOverlay').waitFor({ state: 'hidden' })
}
const registrar = (rotulo, r) => diag.log(`${rotulo}: final ${JSON.stringify(r.final)} área ${JSON.stringify(r.area)} título ${r.titulo}; textos de estado sobre a carta ${JSON.stringify(r.outrosSobreACarta)}`)

// [nome, posição do QR no vídeo, capturas?, título esperado (etapa 10.2): 'recolhe' | 'fica' | null = só sem sobreposição]
const CENARIOS = [
  { tela: [1366, 768], qrs: [['grande-centro', { x: 290, y: 10, lado: 700 }, true], ['pequeno-centro', { x: 540, y: 260, lado: 200 }], ['medio-borda-esquerda', { x: 30, y: 160, lado: 400 }, false, 'recolhe'], ['grande-perto-do-topo', { x: 320, y: 0, lado: 640 }]] },
  { tela: [1600, 600], qrs: [['grande-centro', { x: 290, y: 10, lado: 700 }, false, 'fica'], ['medio-borda-direita', { x: 850, y: 150, lado: 400 }, false, 'fica']] },
  { tela: [1920, 1080], qrs: [['grande-centro', { x: 290, y: 10, lado: 700 }, true, 'fica']] },
  { tela: [320, 568], qrs: [['grande-centro', { x: 430, y: 150, lado: 420 }, true, 'recolhe'], ['pequeno-centro', { x: 560, y: 280, lado: 160 }, false, 'recolhe'], ['grande-de-novo', { x: 430, y: 150, lado: 420 }, false, 'recolhe']] },
  { tela: [360, 640], qrs: [['grande-centro', { x: 420, y: 130, lado: 440 }, true, 'recolhe'], ['medio-perto-de-baixo', { x: 490, y: 400, lado: 300 }, false, 'recolhe']] },
  { tela: [740, 360], qrs: [['grande-centro', { x: 300, y: 10, lado: 700 }, true, 'recolhe'], ['medio-centro', { x: 440, y: 160, lado: 400 }, false, 'recolhe']] },
  { tela: [568, 320], qrs: [['grande-centro', { x: 300, y: 10, lado: 700 }, true, 'recolhe']] },
  { tela: [1024, 768], qrs: [['grande-centro', { x: 290, y: 10, lado: 700 }, false, 'recolhe']] },
]

try {
  for (const { tela: [w, h], qrs } of CENARIOS) {
    await diag.etapa(`tela-${w}x${h}`, async () => {
      const sessao = await abrirCameraEm(`tela-${w}x${h}`, { viewport: { width: w, height: h }, reducedMotion: 'no-preference', isMobile: w < 800, hasTouch: w < 800 })
      const recursos = []
      await tituloNormal(sessao.frame, `${w}x${h} (câmera aguardando o QR)`)
      for (const [nome, qr, captura, titulo] of qrs) {
        await sessao.frame.evaluate(q => { window.__camera.qr = q }, qr)
        await sessao.frame.waitForTimeout(400)
        const rotulo = `${w}x${h}-${nome}`
        const r = conferir(rotulo, await abrirMedindo(sessao, rotulo, { captura }), { titulo })
        registrar(rotulo, r)
        recursos.push(await sessao.frame.evaluate(() => document.documentElement.dataset.gl))
        await novoBau(sessao.frame)
      }
      assert.ok(recursos.every(x => x && x === recursos[0]), `recursos 3D constantes: ${JSON.stringify(recursos)}`)
      await diag.fechar(sessao.ctx)
    })
    ok(`${w} × ${h}: ${qrs.map(q => q[0] + (q[3] ? ` (título ${q[3] === 'fica' ? 'mantido' : 'recolhido'})` : '')).join(', ')} — carta inteira na tela durante a subida e na área útil ao terminar; título nunca sobre a carta e visível antes/depois; painel HTML na tela; recursos 3D constantes`)
  }

  await diag.etapa('girar-durante-a-revelacao', async () => {
    const sessao = await abrirCameraEm('girar', { viewport: { width: 1366, height: 768 }, reducedMotion: 'no-preference' })
    await sessao.frame.evaluate(q => { window.__camera.qr = q }, { x: 290, y: 10, lado: 700 })
    await sessao.frame.waitForTimeout(400)
    for (const [de, para] of [[[1366, 768], [768, 1024]], [[768, 1024], [1366, 768]]]) {
      await sessao.page.setViewportSize({ width: de[0], height: de[1] })
      await sessao.frame.waitForTimeout(300)
      const rotulo = `girar-${de.join('x')}-para-${para.join('x')}`
      const medida = await abrirMedindo(sessao, rotulo, { captura: true, durante: async () => {
        await sessao.page.waitForTimeout(250)
        diag.acao(`${rotulo}: redimensionar no meio da subida`)
        await sessao.page.setViewportSize({ width: para[0], height: para[1] })
      } })
      const depois = medida.amostras.filter(a => a.vw === medida.area.vw && a.vh === medida.area.vh)
      assert.ok(depois.length >= 3, `${rotulo}: amostras depois de girar`)
      const r = conferir(rotulo, { ...medida, amostras: depois })
      registrar(rotulo, r)
      await novoBau(sessao.frame)
    }
    await diag.fechar(sessao.ctx)
  })
  ok('redimensionar/girar no meio da subida (1366×768 ↔ 768×1024): a carta termina inteira na área útil da nova tela')

  await diag.etapa('movimento-reduzido', async () => {
    const sessao = await abrirCameraEm('reduzido', { viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
    await sessao.frame.evaluate(q => { window.__camera.qr = q }, { x: 290, y: 10, lado: 700 })
    await sessao.frame.waitForTimeout(400)
    const r = conferir('reduzido-1366x768-grande', await abrirMedindo(sessao, 'reduzido-1366x768-grande', { captura: true }))
    registrar('reduzido', r)
    await diag.fechar(sessao.ctx)
  })
  ok('movimento reduzido com QR grande: carta apresentada já enquadrada, inteira na área útil')

  // ---------------------------------------------------------------- etapa 10.2: título
  // Giro no meio da subida: a regra da nova tela vale na hora (amostras depois do giro).
  async function girarMedindo(sessao, rotulo, de, para, esperado) {
    await sessao.page.setViewportSize({ width: de[0], height: de[1] })
    await sessao.frame.waitForTimeout(300)
    // Sem a captura de "meio" de abrirMedindo (ela atrasaria o giro): a captura vem logo depois do giro.
    const medida = await abrirMedindo(sessao, rotulo, { durante: async () => {
      await sessao.frame.waitForFunction(() => window.__amostras.length >= 4)   // carta já subindo
      diag.acao(`${rotulo}: girar/redimensionar no meio da subida`)
      await sessao.page.setViewportSize({ width: para[0], height: para[1] })
      await sessao.page.waitForTimeout(250)
      await sessao.page.screenshot({ path: join(capturas, `${rotulo}-depois-do-giro.png`) })
    } })
    // Amostras medidas no iframe da câmera (menor que a página): separa pela mudança de tamanho dele.
    const [primeira, ultima] = [medida.amostras[0], medida.amostras.at(-1)]
    const antes = medida.amostras.filter(a => a.vw === primeira.vw && a.vh === primeira.vh)
    const depois = medida.amostras.filter(a => a.vw === ultima.vw && a.vh === ultima.vh)
    assert.ok(primeira.vw !== ultima.vw, `${rotulo}: a tela não mudou de tamanho durante a subida`)
    assert.ok(antes.length >= 3 && depois.length >= 3, `${rotulo}: amostras antes (${antes.length}) e depois (${depois.length}) do giro`)
    const r = conferir(rotulo, { ...medida, amostras: depois }, { titulo: esperado === 'volta' ? null : esperado })
    // Antes do giro também nunca sobre a carta (conferir() acima só olha a nova tela).
    for (const a of antes) assert.ok(a.titulo.op <= 0.05 || a.titulo.sobre <= 4, `${rotulo}: título sobre a carta antes do giro, em ${a.t} ms`)
    if (esperado === 'volta') {
      // Estava recolhido no retrato; na tela larga volta já no 1º quadro depois do giro (esmaecer de 0,18 s).
      assert.ok(antes.at(-1).titulo.recolhido, `${rotulo}: no retrato o título deveria estar recolhido`)
      assert.ok(depois.every(a => !a.titulo.recolhido) && depois.at(-1).titulo.op > 0.99,
        `${rotulo}: título ficou escondido na tela larga: ${JSON.stringify(depois.map(a => a.titulo))}`)
    }
    registrar(rotulo, r)
    await novoBau(sessao.frame)
    return r
  }
  await diag.etapa('titulo-girar-retrato-paisagem', async () => {
    const sessao = await abrirCameraEm('titulo-girar-celular', { viewport: { width: 360, height: 640 }, reducedMotion: 'no-preference', isMobile: true, hasTouch: true })
    await sessao.frame.evaluate(q => { window.__camera.qr = q }, { x: 420, y: 130, lado: 440 })
    await sessao.frame.waitForTimeout(400)
    await girarMedindo(sessao, 'titulo-360x640-para-740x360', [360, 640], [740, 360], 'recolhe')
    await girarMedindo(sessao, 'titulo-740x360-para-360x640', [740, 360], [360, 640], 'recolhe')
    await diag.fechar(sessao.ctx)
  })
  ok('título: celular girado retrato → paisagem → retrato no meio da subida — recolhido nas duas orientações, nunca sobre a carta, restaurado ao terminar')

  await diag.etapa('titulo-retrato-para-computador', async () => {
    const sessao = await abrirCameraEm('titulo-computador', { viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' })
    await sessao.frame.evaluate(q => { window.__camera.qr = q }, { x: 290, y: 10, lado: 700 })
    await sessao.frame.waitForTimeout(400)
    // Sai do retrato para uma tela larga onde a carta não chega ao título: ele volta na hora.
    await girarMedindo(sessao, 'titulo-390x844-para-1920x1080', [390, 844], [1920, 1080], 'volta')
    await diag.fechar(sessao.ctx)
  })
  ok('título: retrato (390 × 844) → computador (1920 × 1080) no meio da subida — não fica escondido na tela larga, nunca sobre a carta')

  await diag.etapa('titulo-movimento-reduzido', async () => {
    const sessao = await abrirCameraEm('titulo-reduzido', { viewport: { width: 320, height: 568 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true })
    await sessao.frame.evaluate(q => { window.__camera.qr = q }, { x: 430, y: 150, lado: 420 })
    await sessao.frame.waitForTimeout(400)
    for (const n of [1, 2]) {
      const rotulo = `titulo-reduzido-320x568-${n}`
      const r = conferir(rotulo, await abrirMedindo(sessao, rotulo, { captura: n === 1 }), { titulo: 'recolhe' })
      registrar(rotulo, r)
      await novoBau(sessao.frame)
    }
    await diag.fechar(sessao.ctx)
  })
  ok('título: movimento reduzido em 320 × 568 — carta direto na posição final, título recolhido sem encobri-la e restaurado (2 aberturas)')

  // Interrupções no meio da animação: o título volta e nenhuma carta antiga reaparece.
  async function abrirAteRecolher(frame, rotulo) {
    await frame.locator('#openChest').waitFor({ state: 'visible', timeout: 20000 })
    await tituloNormal(frame, `${rotulo} (antes de abrir)`)
    diag.acao(`${rotulo}: ABRIR BAÚ`)
    await frame.locator('#openChest').click()
    await frame.waitForFunction(() => document.querySelector('#hud').dataset.titulo === 'recolhido', null, { timeout: 10000 })
    await frame.waitForFunction(() => document.querySelector('#ar canvas').__bauCena.carta.visible, null, { timeout: 5000 })
  }
  async function semCartaAntiga(page, frame, rotulo) {
    await page.waitForTimeout(2500)                              // mais que a revelação inteira (1,75 s)
    diag.verificacao(`${rotulo}: nenhuma carta antiga reaparece; título restaurado`)
    assert.equal(await frame.locator('#rewardOverlay').isVisible(), false, `${rotulo}: painel da carta reapareceu`)
    assert.equal(await cartaNaCena(frame), false, `${rotulo}: carta 3D da abertura interrompida continua na cena`)
    assert.doesNotMatch(await frame.locator('#status').innerText(), /entrou na coleção/, rotulo)
    await tituloNormal(frame, rotulo)
  }
  await diag.etapa('titulo-interrupcoes', async () => {
    const sessao = await abrirCameraEm('titulo-interrupcoes', { viewport: { width: 320, height: 568 }, reducedMotion: 'no-preference', isMobile: true, hasTouch: true })
    const { page } = sessao
    await sessao.frame.evaluate(q => { window.__camera.qr = q }, { x: 430, y: 150, lado: 420 })
    await sessao.frame.waitForTimeout(400)

    // 1) Reiniciar a coleção no meio da animação.
    await abrirAteRecolher(sessao.frame, 'reiniciar')
    diag.acao('reiniciar: Reiniciar → confirmar, no meio da subida')
    await page.locator('.menu-reiniciar').click()
    await page.locator('.menu-reiniciar-sim').click()
    await sessao.frame.waitForFunction(() => document.documentElement.dataset.cartas === '0')
    await tituloNormal(sessao.frame, 'reiniciar (logo após o reinício)')
    await semCartaAntiga(page, sessao.frame, 'reiniciar')

    // 2) Câmera suspensa (aba em segundo plano) no meio da animação e retomada.
    await abrirAteRecolher(sessao.frame, 'suspender')
    diag.acao('suspender: aba oculta no meio da subida')
    const ocultar = oculta => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta }); document.dispatchEvent(new Event('visibilitychange')) }
    await sessao.frame.evaluate(ocultar, true)
    await sessao.frame.waitForFunction(() => document.documentElement.dataset.leitura !== 'ativa')
    await tituloNormal(sessao.frame, 'suspender (câmera suspensa)')
    await sessao.frame.evaluate(ocultar, false)
    await sessao.frame.waitForFunction(() => document.documentElement.dataset.leitura === 'ativa', null, { timeout: 10000 })
    await semCartaAntiga(page, sessao.frame, 'suspender (retomada)')
    await page.screenshot({ path: join(capturas, 'titulo-suspender-retomada.png') })

    // 3) Fechar a câmera no meio da animação e voltar a ela.
    await abrirAteRecolher(sessao.frame, 'sair')
    diag.acao('sair: FECHAR CÂMERA no meio da subida')
    await sessao.frame.locator('#home').click()
    await page.locator('iframe.camera-moldura').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {})
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Câmera' }).click()
    const frame = await (await page.locator('iframe.camera-moldura').elementHandle()).contentFrame()
    await frame.waitForURL(/ra-apresentacao/)
    await frame.waitForFunction(() => Number(document.documentElement.dataset.rodada) > 0)
    await tituloNormal(frame, 'sair (câmera reaberta, antes de iniciar)')
    await frame.locator('#start').click()
    await frame.waitForFunction(() => document.documentElement.dataset.leitura === 'ativa', null, { timeout: 20000 })
    await frame.evaluate(q => { window.__camera.qr = q }, { x: 430, y: 150, lado: 420 })
    await semCartaAntiga(page, frame, 'sair (câmera reaberta)')
    // E a abertura seguinte funciona normalmente, com o título recolhido e restaurado.
    const r = conferir('sair-proxima-abertura', await abrirMedindo({ page, frame }, 'sair-proxima-abertura'), { titulo: 'recolhe' })
    registrar('sair-proxima-abertura', r)
    await diag.fechar(sessao.ctx)
  })
  ok('título: reiniciar, suspender e fechar/reabrir a câmera no meio da animação — título restaurado, nenhuma carta antiga reaparece, a abertura seguinte funciona')
} catch (erro) { falha = erro }

try { writeFileSync(join(diag.pasta, 'camera-simulada.json'), JSON.stringify(mocks, null, 2)) } catch { /* pasta */ }
await diag.finalizar(falha)
await browser.close().catch(e => console.error('aviso: fechar o navegador falhou:', e.message))
servidor.kill()
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações de enquadramento passaram. Registro: ${diag.pasta}`)
