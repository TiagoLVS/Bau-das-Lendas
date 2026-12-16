// Enquadramento da carta na revelação do baú no SITE NORMAL (contas, API, PostgreSQL) — migração das etapas
// 10.1/10.2 para a new-implements (16/12/2026). Reaproveita LITERALMENTE o amostrador, a medição e os critérios de
// tests/enquadramento-carta-browser.mjs (apresentação): a cada quadro, os cantos da carta 3D projetados pela câmera
// Three.js da cena; durante a subida a carta nunca passa das bordas; ao terminar, inteira na área útil, proporção
// preservada, sem saltos; painel HTML na tela; título "O ritual de descoberta" nunca visível sobre a carta.
// Diferença do normal: a câmera é a página ra.html, o sorteio é do servidor (um por dia, com o QR da própria conta),
// então CADA abertura usa uma conta nova. Cenários: os mesmos de tela × QR da origem, giro retrato → paisagem no
// meio da subida (celular) e movimento reduzido.
// Requer: BAU_TEST_SITE (padrão http://localhost:5175/) com API de TESTES, BAU_PYTHON, BAU_TEST_DATABASE_URL e
// DATABASE_URL sentinela (backend/conta_teste.py remove as contas @example.com no fim).
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { gerarPng, matrizDoQr } from '../scripts/gerar-qr-apresentacao.mjs'

const site = process.env.BAU_TEST_SITE || 'http://localhost:5175/'
const origin = new URL(site).origin
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const python = process.env.BAU_PYTHON || ['backend/.venv/bin/python'].find(existsSync)
if (!python || !process.env.BAU_TEST_DATABASE_URL) { console.error('Defina BAU_PYTHON e BAU_TEST_DATABASE_URL (banco de TESTES).'); process.exit(2) }
const helper = (...args) => execFileSync(python, ['conta_teste.py', ...args], { cwd: 'backend', env: process.env, encoding: 'utf8' })
const diag = await criarDiagnostico({ suite: 'enquadramento-carta-normal', origem: site, build: { pasta: 'site normal' }, navegador: { motor: 'chromium', headless: true, args: gpu } })
const capturas = join(diag.pasta, 'capturas'); mkdirSync(capturas, { recursive: true })
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }
const criadas = []

// Câmera simulada com o QR DA CONTA, tamanho e posição ajustáveis (mesma da origem).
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

// Amostrador (roda na página da câmera, ra.html): cantos da carta 3D projetados em px CSS, a cada quadro.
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
// Uma conta nova por abertura (cota de uma carta por dia): cadastro, QR da conta, ra.html, INICIAR CÂMERA.
async function abrirCameraEm(nome, opcoes, qrPos) {
  const tmp = await browser.newContext()
  const email = `enquadramento-${randomUUID()}@example.com`
  const r = await tmp.request.post(`${origin}/api/auth/register`, { headers, data: { username: 'Enquadramento', email, password: randomUUID() } })
  assert.equal(r.status(), 201, await r.text())
  criadas.push(email)
  const token = (await (await tmp.request.get(`${origin}/api/qr`)).json()).token
  const cookies = await tmp.cookies(); await tmp.close()
  const qr = `data:image/png;base64,${Buffer.from(gerarPng(matrizDoQr(`${origin}/ra.html#bau=${token}`))).toString('base64')}`
  const ctx = await diag.contexto(browser, nome, opcoes)
  await ctx.addCookies(cookies)
  await ctx.addInitScript(cameraSimulada, qr)
  const page = await ctx.newPage()
  await page.goto(`${origin}/ra.html`)
  if (qrPos) await page.evaluate(q => { window.__camera.qr = q }, qrPos)
  await page.getByRole('button', { name: 'INICIAR CÂMERA' }).click()
  await page.waitForFunction(() => document.documentElement.dataset.leitura === 'ativa', null, { timeout: 20000 })
  const mock = await page.evaluate(() => ({ instalado: window.__camera?.instalado === true, chamadas: window.__camera?.chamadas ?? 0 }))
  assert.ok(mock.instalado && mock.chamadas >= 1, `câmera simulada não usada: ${JSON.stringify(mock)}`)
  return { ctx, page, frame: page }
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
  let n = 0
  for (const { tela: [w, h], qrs } of CENARIOS) {
    const celular = w < 900
    for (const [nome, qr, captura, titulo] of qrs) {
      const rotulo = `${w}x${h}-${nome}`
      await diag.etapa(rotulo, async () => {
        const s = await abrirCameraEm(rotulo, { viewport: { width: w, height: h }, isMobile: celular, hasTouch: celular }, qr)
        const r = conferir(rotulo, await abrirMedindo(s, rotulo, { captura }), { titulo })
        registrar(rotulo, r)
        await diag.fechar(s.ctx)
        n++
      })
    }
  }
  ok(`${n} aberturas (8 telas de 320×568 a 1920×1080, QR pequeno/médio/grande, centro e bordas), uma conta real cada: carta inteira na tela durante a subida, na área útil ao terminar, proporção preservada, sem saltos; painel HTML na tela; título nunca visível sobre a carta (recolhe/fica conforme a tela)`)

  await diag.etapa('giro-no-meio-da-subida', async () => {
    const s = await abrirCameraEm('giro', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, { x: 430, y: 150, lado: 420 })
    let t = 0
    const r = await abrirMedindo(s, 'giro-390x844-para-844x390', { durante: async () => {
      await s.page.waitForTimeout(350)
      t = await s.page.evaluate(() => window.__amostras.at(-1)?.t ?? 0)
      await s.page.setViewportSize({ width: 844, height: 390 })
    } })
    const final = conferir('giro 390×844 → 844×390 no meio da subida', r, { desdeT: t + 120 })
    registrar('giro', final)
    await diag.fechar(s.ctx)
  })
  ok('giro retrato → paisagem no meio da subida (390×844 → 844×390): depois do giro, carta inteira na tela, termina na área útil, título nunca sobre ela')

  await diag.etapa('movimento-reduzido', async () => {
    const s = await abrirCameraEm('reduzido', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, { x: 430, y: 150, lado: 420 })
    const r = conferir('movimento reduzido 390×844', await abrirMedindo(s, 'reduzido'))
    registrar('reduzido', r)
    await diag.fechar(s.ctx)
  })
  ok('movimento reduzido (390×844): mesma exigência de enquadramento')
} catch (e) { falha = e }
await diag.finalizar(falha)
await browser.close()
try { if (criadas.length) console.log(helper('remover', ...criadas.flatMap(e => ['--email', e])).trim()) } catch (e) { console.error('aviso: contas não removidas:', e.message) }
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações de enquadramento (site normal) passaram. Registro: ${diag.pasta}`)
