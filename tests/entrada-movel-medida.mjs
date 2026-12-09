// Medida repetível da ENTRADA NO CELULAR e de um fluxo móvel típico (etapa 16), para comparar builds do Pages
// nas mesmas condições. Não é teste de aprovação: só mede e grava.
//  - Chromium com GPU desta máquina, celular emulado (toque, DPR 2), CPU desacelerada (padrão 4×). Não é o A34.
//  - Entrada: da navegação até a ação principal disponível (aviso dispensado): "Abrir câmera" (direta) ou
//    "Entrar na casa" (build antigo, em que o celular ainda tinha a casa); bytes transferidos; 10 s em repouso
//    (tarefas, quadros, nós, imagens, memória por alocador).
//  - Fluxo típico daquela versão no celular:
//      antigo: Entrar na casa → SEGUIR AS PEGADAS → 5 cartas pelas setas → Álbum → Câmera → Início
//      novo:   Ver álbum → fechar → Câmera → Início
//    bytes (separando os exclusivos do cenário: /casa/ menos /casa/img/cartas/), memória e repouso no fim.
// Uso: node tests/entrada-movel-medida.mjs <pasta-do-build-pages> <rótulo> [saida.json]
//   BAU_MEDIDA_CPU=4  BAU_MEDIDA_PORTA=5296  BAU_MEDIDA_TELA=390x844
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { servirEstatico } from './servidor-estatico.mjs'

const [PASTA, ROTULO = 'build', SAIDA] = process.argv.slice(2)
if (!PASTA) { console.error('uso: node tests/entrada-movel-medida.mjs <pasta> <rótulo> [saida.json]'); process.exit(1) }
const BASE = '/Bau-das-Lendas/'
const CPU = Number(process.env.BAU_MEDIDA_CPU || 4)
const [LARG, ALT] = (process.env.BAU_MEDIDA_TELA || '390x844').split('x').map(Number)
const gpu = ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
const servidor = await servirEstatico({ pasta: PASTA, porta: Number(process.env.BAU_MEDIDA_PORTA || 5296), base: BASE })
const site = servidor.origem + BASE
const diag = await criarDiagnostico({ suite: 'entrada-movel-medida', origem: site, build: { pasta: PASTA, rotulo: ROTULO }, navegador: { motor: 'chromium', cpu: CPU } })
const r = { rotulo: ROTULO, cpu: CPU, tela: `${LARG}x${ALT}`, quando: new Date().toISOString() }
const exclusivo = c => c.startsWith(`${BASE}casa/`) && !c.startsWith(`${BASE}casa/img/cartas/`)

const browser = await chromium.launch({ headless: true, args: gpu })
let falha = null
try {
  const ctx = await browser.newContext({ viewport: { width: LARG, height: ALT }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await ctx.route('**/api/**', rota => rota.abort())
  const page = await ctx.newPage()
  // Bytes por resposta (tamanho codificado na rede), em todos os quadros.
  const transf = []
  const cdp = await ctx.newCDPSession(page)
  const porId = new Map()
  const ligarRede = async s => {
    await s.send('Network.enable')
    s.on('Network.responseReceived', e => porId.set(e.requestId, new URL(e.response.url).pathname))
    s.on('Network.loadingFinished', e => transf.push({ caminho: porId.get(e.requestId) || '?', bytes: e.encodedDataLength }))
  }
  await ligarRede(cdp)
  const cdpB = await browser.newBrowserCDPSession()
  async function memoria() {
    const ev = []; const f = e => ev.push(...e.value); cdpB.on('Tracing.dataCollected', f)
    const fim = new Promise(ok => cdpB.once('Tracing.tracingComplete', ok))
    await cdpB.send('Tracing.start', { traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], memoryDumpConfig: { triggers: [] } }, transferMode: 'ReportEvents' })
    await cdpB.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' }); await cdpB.send('Tracing.end'); await fim; cdpB.off('Tracing.dataCollected', f)
    const s = {}; for (const d of ev.filter(e => e.ph === 'v')) for (const [k, v] of Object.entries(d.args?.dumps?.allocators || {})) if (k.split('/').length === 2) s[k] = (s[k] || 0) + parseInt(v.attrs?.size?.value || '0', 16)
    const mb = k => +((s[k] || 0) / 1e6).toFixed(1)
    return { camadasRasterMB: mb('cc/tile_memory'), imagensDecodificadasMB: +(mb('cc/image_memory') + mb('cc/resource_memory')).toFixed(1), gpuImagensMB: mb('gpu/shared_images'), jsMB: +(mb('v8/main') + mb('blink_gc/main')).toFixed(1) }
  }
  const metricas = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
  async function repouso(rotulo) {
    await page.waitForTimeout(1500)
    const m0 = await metricas()
    await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.frame'] })
    await page.waitForTimeout(10000)
    const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents
    const m1 = await metricas()
    const dom = await page.evaluate(() => {
      let nos = 0, imgs = 0, ifr = 0
      const contar = d => { nos += d.querySelectorAll('*').length; imgs += [...d.images].filter(i => i.complete && i.naturalWidth).length; d.querySelectorAll('iframe').forEach(f => { ifr++; try { if (f.contentDocument) contar(f.contentDocument) } catch { /* */ } }) }
      contar(document); return { nos, imagens: imgs, iframes: ifr }
    })
    const res = { tarefasMsPorS: +(((m1.TaskDuration - m0.TaskDuration) * 1000) / 10).toFixed(1), quadrosPorS: +(ev.filter(e => e.name === 'DrawFrame').length / 10).toFixed(1), ...dom, memoria: await memoria() }
    console.log(rotulo, JSON.stringify(res))
    return res
  }
  const bytes = desde => { const lista = transf.slice(desde); return { totalKB: Math.round(lista.reduce((s, t) => s + t.bytes, 0) / 1024), casaKB: Math.round(lista.filter(t => exclusivo(t.caminho)).reduce((s, t) => s + t.bytes, 0) / 1024), pedidos: lista.length, pedidosCasa: lista.filter(t => exclusivo(t.caminho)).length } }

  // 1. Entrada
  await cdp.send('Performance.enable')
  const t0 = Date.now()
  await page.goto(site)
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU })   // depois da troca de processo
  const dlg = page.getByRole('dialog', { name: 'Modo de testes do Baú das Lendas' })
  await dlg.waitFor(); const tAviso = Date.now() - t0
  await dlg.getByRole('button', { name: 'Entendi, continuar' }).click()
  const acao = page.locator('.limiar .botao-principal, .limiar .botao-entrar').first()
  await acao.waitFor({ state: 'visible' })
  r.entrada = { avisoMs: tAviso, acaoDisponivelMs: Date.now() - t0, acao: (await acao.textContent()).trim(), ...bytes(0) }
  console.log('entrada', JSON.stringify(r.entrada))
  r.entradaRepouso = await repouso('entrada em repouso')
  await page.screenshot({ path: join(diag.pasta, `${ROTULO}-entrada.png`) })

  // 2. Fluxo típico desta versão no celular
  const n0 = transf.length, tFluxo = Date.now()
  const menu = page.getByRole('navigation', { name: 'Principal' })
  const temCasa = await page.getByRole('button', { name: /Entrar na casa/ }).count() > 0
  if (temCasa) {
    await page.getByRole('button', { name: /Entrar na casa/ }).click()
    await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.diagnostico?.pronta, null, { timeout: 120000 })
    const casa = page.frame({ url: /\/casa\/index\.html/ })
    const toque = async sel => { const b = await casa.locator(sel).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2) }
    await toque('#btn-entrar'); await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 30000 })
    for (let k = 0; k < 5; k++) { await toque('#btn-prox'); await page.waitForTimeout(400) }
    await menu.getByRole('button', { name: 'Álbum' }).click()
  } else {
    await page.getByRole('button', { name: /Ver álbum/ }).click()
  }
  await page.locator('.grimorio-fechar').waitFor({ timeout: 30000 }); await page.locator('.grimorio-fechar').click()
  await menu.getByRole('button', { name: 'Câmera' }).click()
  await page.locator('iframe.camera-moldura').waitFor({ timeout: 30000 }); await page.waitForTimeout(1500)
  await menu.getByRole('button', { name: 'Início' }).click()
  await page.locator('.limiar').first().waitFor()
  r.fluxo = { tipo: temCasa ? 'casa (antigo: casa no celular)' : 'direto', duracaoMs: Date.now() - tFluxo, ...bytes(n0) }
  console.log('fluxo', JSON.stringify(r.fluxo))
  r.fluxoRepousoNaEntrada = await repouso('repouso na entrada depois do fluxo')
  r.totalSessao = bytes(0)
  await ctx.close()
} catch (e) { falha = e }
await diag.finalizar(falha)
await browser.close().catch(() => {})
await servidor.fechar()
const destino = SAIDA || join(diag.pasta, `${ROTULO}.json`)
mkdirSync(dirname(destino), { recursive: true })
writeFileSync(destino, JSON.stringify(r, null, 2))
if (falha) { console.error('FALHOU:', falha); process.exit(1) }
console.log('gravado em', destino)
process.exit(0)
