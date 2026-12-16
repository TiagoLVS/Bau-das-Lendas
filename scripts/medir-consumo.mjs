// Medição de consumo por cenário (Chromium do Playwright, headless, com a GPU real da máquina).
// Uso (com o site servido por `npm start` ou `vite preview`):
//   node scripts/medir-consumo.mjs [origem] [rótulo] [novo|antigo] > medicao.jsonl
//   BAU_MEDIR_CONTA=1 ...  cria UMA conta descartável (@example.com) para o cenário da câmera;
//                          só use com a API ligada a um banco de TESTES.
//   TELA=390x844 MOVEL=1 CPU=4 ...  emula tela/toque de celular e desacelera a CPU 4× (DevTools).
//                          É emulação no desktop: não substitui um aparelho físico.
// O que cada número é:
// - GPU (Linux, GPU AMD): /sys/class/drm/<card>/device/gpu_busy_percent = ocupação da GPU INTEIRA
//   (inclui a área de trabalho e outros programas); mem_info_gtt_used = memória do sistema
//   mapeada para a GPU (numa APU, é onde ficam texturas e camadas). Sem esses arquivos: "não medido".
// - navegadorPSS_MB: memória (PSS) somada de todos os processos do navegador.
// - heapJS_MB, nosDOM, listeners: métricas do DevTools da página (o heap JS NÃO é a RAM do processo).
// - camadas: camadas de composição (LayerTree); fpsTopo: quadros da página do site;
//   fpsCasa: quadros entregues dentro da casa (o laço da casa atualiza a ~30/s de propósito).
import { chromium } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'

const origin = process.argv[2] || 'http://localhost:5175'
const rotulo = process.argv[3] || 'medicao'
const modo = process.argv[4] || 'novo' // 'antigo' = casa abre direto em "/"
const JANELA = Number(process.env.JANELA_MS || 8000), AQUECER = Number(process.env.AQUECER_MS || 3000)
const card = process.env.BAU_DRM || '/sys/class/drm/card1/device'
const ler = f => { try { return Number(readFileSync(`${card}/${f}`, 'utf8')) } catch { return NaN } }
const dormir = ms => new Promise(r => setTimeout(r, ms))

function filhos(pid) {
  const todos = readdirSync('/proc').filter(d => /^\d+$/.test(d))
  const pai = new Map(); for (const d of todos) { try { pai.set(d, readFileSync(`/proc/${d}/stat`, 'utf8').split(') ')[1].split(' ')[1]) } catch {} }
  const out = new Set([String(pid)]); let mudou = true
  while (mudou) { mudou = false; for (const [d, pp] of pai) if (out.has(pp) && !out.has(d)) { out.add(d); mudou = true } }
  return [...out]
}
function pssMB(pid) {
  let kb = 0
  for (const p of filhos(pid)) { try { const m = readFileSync(`/proc/${p}/smaps_rollup`, 'utf8').match(/^Pss:\s+(\d+)/m); if (m) kb += Number(m[1]) } catch {} }
  return Math.round(kb / 1024)
}
function sistemaMB() { const m = readFileSync('/proc/meminfo', 'utf8'); const v = k => Number(m.match(new RegExp(`^${k}:\\s+(\\d+)`, 'm'))[1]); return Math.round((v('MemTotal') - v('MemAvailable')) / 1024) }

async function amostrarGPU(ms) {
  const busy = [], vram = [], gtt = []
  const fim = Date.now() + ms
  while (Date.now() < fim) { busy.push(ler('gpu_busy_percent')); vram.push(ler('mem_info_vram_used')); gtt.push(ler('mem_info_gtt_used')); await dormir(100) }
  if (busy.some(Number.isNaN)) return { gpuMedia: 'não medido', gpuP95: 'não medido', vramMB: 'não medido', gttMB: 'não medido' }
  busy.sort((a, b) => a - b)
  const med = a => a.reduce((s, x) => s + x, 0) / a.length
  return { gpuMedia: +med(busy).toFixed(1), gpuP95: busy[Math.floor(busy.length * .95)], vramMB: Math.round(med(vram) / 2 ** 20), gttMB: Math.round(med(gtt) / 2 ** 20) }
}

const resultados = []
async function medir(nome, page, cdp, pid, acao) {
  if (acao) await acao()
  await dormir(AQUECER)
  const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
  const a = await met()
  const quadrosCasa = page.evaluate(ms => new Promise(r => { const w = document.querySelector('.casa-moldura')?.contentWindow; if (!w) return r(null)
    let n = 0; const t0 = w.performance.now(); const f = () => { n++; w.performance.now() - t0 < ms ? w.requestAnimationFrame(f) : r(n) }; w.requestAnimationFrame(f) }), JANELA - 300).catch(() => null)
  const quadros = page.evaluate(ms => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; performance.now() - t0 < ms ? requestAnimationFrame(f) : r(n) }; requestAnimationFrame(f) }), JANELA - 300).catch(() => null)
  const gpu = await amostrarGPU(JANELA)
  const z = await met()
  let camadas = null
  try {
    const ev = new Promise(r => cdp.once('LayerTree.layerTreeDidChange', e => r(e.layers?.length ?? null)))
    await cdp.send('LayerTree.enable'); camadas = await Promise.race([ev, dormir(1500).then(() => null)]); await cdp.send('LayerTree.disable')
  } catch {}
  const casa = await page.evaluate(() => { const fr = document.querySelector('.casa-moldura'); const w = fr?.contentWindow; if (!w?.document) return null
    return { nos: w.document.querySelectorAll('*').length, animInfinitas: w.document.getAnimations().filter(x => x.effect?.getTiming().iterations === Infinity).length, trechos: w.Bau?.trechos?.ativos?.() ?? null } }).catch(() => null)
  const d = k => (z[k] - a[k]) * 1000
  const linha = { cenario: nome, ...gpu, navegadorPSS_MB: pssMB(pid), sistemaUsado_MB: sistemaMB(),
    heapJS_MB: +(z.JSHeapUsedSize / 2 ** 20).toFixed(1), nosDOM: z.Nodes, listeners: z.JSEventListeners, documentos: z.Documents, frames: z.Frames,
    camadas, fpsTopo: (await quadros) == null ? null : Math.round((await quadros) / ((JANELA - 300) / 1000)),
    fpsCasa: (await quadrosCasa) == null ? null : Math.round((await quadrosCasa) / ((JANELA - 300) / 1000)),
    cpuPrincipal_pct: +(d('TaskDuration') / JANELA * 100).toFixed(1), estilo_ms: Math.round(d('RecalcStyleDuration')), layout_ms: Math.round(d('LayoutDuration')), casa }
  resultados.push(linha); console.log(JSON.stringify(linha))
}

// 0. Linha de base sem navegador
const base = await amostrarGPU(JANELA)
console.log(JSON.stringify({ cenario: '0 sem navegador', ...base, sistemaUsado_MB: sistemaMB() }))

const b = await chromium.launch({ args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist',
  '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(process.env.Y4M ? [`--use-file-for-fake-video-capture=${process.env.Y4M}`] : [])] })
const pid = readdirSync('/proc').filter(d => /^\d+$/.test(d)).find(d => {
  try { const st = readFileSync(`/proc/${d}/stat`, 'utf8'); return st.split(') ')[1].split(' ')[1] === String(process.pid) && /chrom|headless/i.test(st.split(' (')[1]) } catch { return false } })
if (!pid) throw Error('processo do navegador não encontrado')
const [LARG, ALT] = (process.env.TELA || '1366x768').split('x').map(Number), MOVEL = process.env.MOVEL === '1'
const ctx = await b.newContext({ viewport: { width: LARG, height: ALT }, isMobile: MOVEL, hasTouch: MOVEL, permissions: ['camera'] })
if (process.env.BAU_MEDIR_CONTA === '1') await ctx.request.post(`${origin}/api/auth/register`, { headers: { Origin: origin, 'X-Bau-Request': '1' }, data: { username: 'Medição', email: `medicao-${Date.now()}@example.com`, password: 'senha-de-teste-123' } })
const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable')
if (Number(process.env.CPU) > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) })
// `!!`/comparação: devolver um objeto da casa criaria um handle que mantém o iframe vivo.
const casaPronta = () => page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit && document.querySelector('.casa-moldura').contentWindow.Bau.lendas?.length === 60, null, { timeout: 60000 })
const casa = () => page.frame({ url: /\/casa\/index\.html/ })

await medir('1 navegador em branco', page, cdp, pid, () => page.goto('about:blank'))
await medir('2 tela inicial parada', page, cdp, pid, async () => { await page.goto(origin); await page.locator('.menu-principal').waitFor() })
await medir('3 casa: portão/jardim (Chapeuzinho e lobo)', page, cdp, pid, async () => {
  if (modo === 'novo') await page.getByRole('button', { name: 'Entrar na casa' }).click()
  await casaPronta() })
await medir('4 casa: corredor parado', page, cdp, pid, async () => {
  await casa().evaluate(() => Bau.corredor.entrar())
  await casa().waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 60000 }); await dormir(2500) })
await medir('5 casa: deslocamento contínuo', page, cdp, pid, async () => {
  const box = await page.locator('.casa-moldura').boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  ;(async () => { for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, 220); await dormir(250) } })() })
await dormir(JANELA)
await medir('6 Álbum aberto sobre a casa', page, cdp, pid, async () => {
  await page.locator('.menu-principal').getByRole('button', { name: 'Álbum' }).click(); await page.locator('.grimorio').waitFor() })
await medir('7 volta à casa (Início/Fechar)', page, cdp, pid, async () => { await page.locator('.grimorio-fechar').click(); if (modo === 'novo') { await page.getByRole('button', { name: 'Entrar na casa' }).click().catch(() => {}) } await casaPronta() })
await medir('8 Câmera/RA aberta (câmera falsa ligada)', page, cdp, pid, async () => {
  await page.goto(`${origin}/ra.html`); await page.waitForTimeout(1500)
  await page.locator('#start').click({ timeout: 8000 }).catch(() => {}) })
await medir('9 retorno à tela inicial', page, cdp, pid, async () => { await page.goto(origin); await page.locator('.menu-principal').waitFor() })
// Câmera sem conta: só a prévia de vídeo (sem leitor de QR, Three.js ou baú).
await medir('10 câmera como visitante (só prévia)', page, cdp, pid, async () => {
  await ctx.clearCookies(); await page.goto(`${origin}/ra.html`)
  await page.waitForFunction(() => document.documentElement.dataset.sessao === 'visitante')
  await page.locator('#start').click()
  await page.waitForFunction(() => document.documentElement.dataset.camera === 'ativa', null, { timeout: 15000 }).catch(() => {}) })
const versao = b.version(); await b.close()
console.log(`# ${rotulo}: janela ${JANELA} ms após ${AQUECER} ms de aquecimento; ${LARG}x${ALT}${MOVEL ? ' celular emulado' : ''}${Number(process.env.CPU) > 1 ? ` CPU ${process.env.CPU}× mais lenta` : ''}; Chromium ${versao} headless + GPU AMD (gl-egl)`)
