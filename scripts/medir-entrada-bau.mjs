// Medição da etapa visual (entrada parada e aberturas seguidas do baú) no build da APRESENTAÇÃO,
// que não precisa de API nem banco. Chromium do Playwright, headless, com a GPU real da máquina.
//   npm run build:apresentacao && node scripts/medir-entrada-bau.mjs <rótulo> > medicao.json
// Opções: PORTA (5187), JANELA_MS (8000), ABERTURAS (10), TELA (1366x768).
// Números (mesmo significado de docs/DESEMPENHO.md):
// - gpuMedia/gpuMax: /sys/class/drm/<card>/device/gpu_busy_percent = GPU INTEIRA (área de trabalho e
//   outros programas incluídos); compare só antes × depois no mesmo computador e momento.
// - tarefas_ms, estilos, layouts: trabalho do processo da página na janela (DevTools Performance).
// - heapJS_MB, nos, listeners: métricas do DevTools ao fim de cada abertura (não é a RAM do processo).
// - gl: geometrias/texturas/programas do renderizador da câmera (data-gl, gravado ao revelar a carta).
// - navegadorPSS_MB: memória somada dos processos do Chromium do teste.
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'

const rotulo = process.argv[2] || 'medicao'
const PORTA = Number(process.env.PORTA || 5187)
const JANELA = Number(process.env.JANELA_MS || 8000)
const ABERTURAS = Number(process.env.ABERTURAS || 10)
const [largura, altura] = (process.env.TELA || '1366x768').split('x').map(Number)
const card = process.env.BAU_DRM || '/sys/class/drm/card1/device'
const ler = f => { try { return Number(readFileSync(`${card}/${f}`, 'utf8')) } catch { return NaN } }
const dormir = ms => new Promise(r => setTimeout(r, ms))

// Memória (PSS) somada dos processos do Chromium baixado pelo Playwright (só o navegador do teste).
function pssMB() {
  let kb = 0
  for (const p of readdirSync('/proc').filter(d => /^\d+$/.test(d))) {
    try {
      if (!readFileSync(`/proc/${p}/cmdline`, 'utf8').includes('ms-playwright')) continue
      const m = readFileSync(`/proc/${p}/smaps_rollup`, 'utf8').match(/^Pss:\s+(\d+)/m); if (m) kb += Number(m[1])
    } catch {}
  }
  return Math.round(kb / 1024)
}
async function janelaGpu(ms) {
  const amostras = []
  for (const fim = Date.now() + ms; Date.now() < fim;) { amostras.push(ler('gpu_busy_percent')); await dormir(200) }
  const validas = amostras.filter(Number.isFinite)
  return validas.length ? { gpuMedia: +(validas.reduce((a, b) => a + b, 0) / validas.length).toFixed(1), gpuMax: Math.max(...validas) } : { gpuMedia: 'não medido' }
}
const metricas = async cdp => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))

// DIST: outra pasta do build da apresentação (ex.: comparação antes/depois); padrão dist-apresentacao/.
const servidor = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--mode', 'apresentacao', '--port', String(PORTA), '--strictPort', ...(process.env.DIST ? ['--outDir', process.env.DIST] : [])], { stdio: 'ignore' })
const origin = `http://localhost:${PORTA}`
for (let i = 0; i < 100; i++) { try { if ((await fetch(origin)).ok) break } catch {} await dormir(100) }

const qr = `data:image/png;base64,${readFileSync('IMPRESSAO/QR-APRESENTACAO.png').toString('base64')}`
const browser = await chromium.launch({ headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
const resultado = { rotulo, quando: new Date().toISOString(), tela: `${largura}x${altura}`, janela_ms: JANELA }
try {
  const context = await browser.newContext({ viewport: { width: largura, height: altura } })
  await context.addInitScript(src => {
    const image = new Image(); image.src = src
    navigator.mediaDevices.getUserMedia = async () => {
      await image.decode()
      const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720
      const ctx = canvas.getContext('2d')
      const pintar = () => { ctx.fillStyle = '#8a8a8a'; ctx.fillRect(0, 0, 1280, 720); ctx.drawImage(image, 390, 110, 500, 500) }
      pintar(); setInterval(pintar, 66)
      return canvas.captureStream(15)
    }
  }, qr)
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Performance.enable')
  await page.goto(origin)
  const aviso = page.getByRole('dialog')
  if (await aviso.count()) await aviso.getByRole('button').click()
  // 1. Entrada parada.
  await dormir(3000)
  const m0 = await metricas(cdp)
  const gpu = await janelaGpu(JANELA)
  const m1 = await metricas(cdp)
  resultado.entrada = {
    ...gpu, tarefas_ms: Math.round((m1.TaskDuration - m0.TaskDuration) * 1000),
    estilos: m1.RecalcStyleCount - m0.RecalcStyleCount, layouts: m1.LayoutCount - m0.LayoutCount,
    nos: m1.Nodes, heapJS_MB: +(m1.JSHeapUsedSize / 1048576).toFixed(1), navegadorPSS_MB: pssMB(),
  }
  // 2. Aberturas seguidas (QR enquadrado, Novo baú).
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Câmera' }).click()
  const frame = await (await page.locator('iframe.camera-moldura').elementHandle()).contentFrame()
  await frame.waitForURL(/ra-apresentacao/)
  await frame.locator('#start').click()
  await frame.locator('#openChest').waitFor({ state: 'visible', timeout: 30000 })
  const aberturas = []
  const a0 = await metricas(cdp); const t0 = Date.now()
  const gpuAberturas = []
  for (let i = 0; i < ABERTURAS; i++) {
    const inicio = Date.now()
    const amostrar = (async () => { const g = []; while (Date.now() - inicio < 1900) { g.push(ler('gpu_busy_percent')); await dormir(150) } return g })()
    await frame.locator('#openChest').click()
    await frame.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 15000 })
    const ms = Date.now() - inicio
    gpuAberturas.push(...(await amostrar).filter(Number.isFinite))
    const m = await metricas(cdp)
    aberturas.push({ n: i + 1, revelacao_ms: ms, heapJS_MB: +(m.JSHeapUsedSize / 1048576).toFixed(1), nos: m.Nodes, listeners: m.JSEventListeners,
      gl: await frame.evaluate(() => document.documentElement.dataset.gl ?? null) })
    await frame.locator('#rescanButton').click()
    await frame.locator('#openChest').waitFor({ state: 'visible', timeout: 15000 })
  }
  const a1 = await metricas(cdp)
  resultado.aberturas = { lista: aberturas, tarefas_ms_total: Math.round((a1.TaskDuration - a0.TaskDuration) * 1000), duracao_ms: Date.now() - t0,
    gpuMediaDurante: gpuAberturas.length ? +(gpuAberturas.reduce((a, b) => a + b, 0) / gpuAberturas.length).toFixed(1) : 'não medido' }
  // 3. Repouso na câmera depois das aberturas (QR enquadrado, sem abrir).
  const r0 = await metricas(cdp)
  const gpuRepouso = await janelaGpu(5000)
  const r1 = await metricas(cdp)
  resultado.repousoCamera = { ...gpuRepouso, tarefas_ms: Math.round((r1.TaskDuration - r0.TaskDuration) * 1000), navegadorPSS_MB: pssMB() }
} finally {
  await browser.close(); servidor.kill()
}
console.log(JSON.stringify(resultado, null, 2))
