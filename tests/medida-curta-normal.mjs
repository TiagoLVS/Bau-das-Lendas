// Comparativo CURTO antes × depois no SITE NORMAL (migração 16/12/2026). Não é teste de aprovação: mede e grava.
// Usa só o que existe nos dois builds (o normal anterior à migração não tem os ganchos de tests/casa-medida.mjs):
// botão "Entrar na casa", iframe .casa-moldura, Bau.corredor.{entrar, irPara, estado}, #btn-prox e o menu Álbum.
// Condições: Chromium com GPU desta máquina, CPU desacelerada (padrão 4×, como a etapa 17), visitante (sem conta),
// mesma API de testes, uma passagem. Não é o A34 nem promessa de FPS; ms/s não é ocupação de núcleo.
//  1. Computador 1366×768 com mouse: entrar na casa → corredor → carta 1 parada por 7 s (tarefas, script, estilo,
//     layout em ms/s; callbacks de rAF/s nos quadros) → 6 trocas por "próxima" (tempo até assentar e trabalho total).
//  2. Celular 390×844 com toque: entrada em repouso por 10 s; Álbum aberto e fechado; pedidos e bytes EXCLUSIVOS da
//     casa (/casa/ menos /casa/img/cartas/) e iframe da casa.
// Uso: BAU_TEST_SITE=http://localhost:5175/ node tests/medida-curta-normal.mjs <rótulo> <saida.json>
//   BAU_MEDIDA_CPU=4  BAU_MEDIDA_PARADO_MS=7000  BAU_MEDIDA_TROCAS=6
//   BAU_MEDIDA_CATALOGO_LOCAL=1  bloqueia só GET /api/legends: cada build usa o PRÓPRIO lendas-ra.json (e as próprias
//                                artes), para comparar builds de catálogos diferentes contra a mesma API
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const [ROTULO = 'build', SAIDA] = process.argv.slice(2)
const site = process.env.BAU_TEST_SITE || 'http://localhost:5175/'
const CPU = Number(process.env.BAU_MEDIDA_CPU || 4)
const PARADO = Number(process.env.BAU_MEDIDA_PARADO_MS || 7000)
const TROCAS = Number(process.env.BAU_MEDIDA_TROCAS || 6)
const r = { rotulo: ROTULO, cpu: CPU, quando: new Date().toISOString(), site, catalogoLocal: process.env.BAU_MEDIDA_CATALOGO_LOCAL === '1' }
const exclusivo = c => c.startsWith('/casa/') && !c.startsWith('/casa/img/cartas/')

// Conta callbacks de rAF em cada documento (topo e iframes), sem alterar o que a página pede.
function contarRaf() {
  window.__rafs = 0
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = cb => raf(t => { window.__rafs++; cb(t) })
}
const browser = await chromium.launch({ headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
async function preparar(opcoes) {
  const ctx = await browser.newContext(opcoes)
  if (process.env.BAU_MEDIDA_CATALOGO_LOCAL === '1') await ctx.route(/\/api\/legends$/, rota => rota.abort())
  await ctx.addInitScript(contarRaf)
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Performance.enable')
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU })
  const rede = []
  await cdp.send('Network.enable')
  const porId = new Map()
  cdp.on('Network.responseReceived', e => porId.set(e.requestId, new URL(e.response.url).pathname))
  cdp.on('Network.loadingFinished', e => rede.push({ caminho: porId.get(e.requestId) || '?', bytes: e.encodedDataLength }))
  const metricas = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
  const rafs = async () => { let n = 0; for (const f of page.frames()) { try { n += await f.evaluate(() => window.__rafs || 0) } catch { /* quadro saindo */ } } return n }
  async function janela(ms, fazer) {
    const m0 = await metricas(), q0 = await rafs(), t0 = Date.now()
    if (fazer) await fazer(); else await page.waitForTimeout(ms)
    const m1 = await metricas(), q1 = await rafs(), s = (Date.now() - t0) / 1000
    const d = k => +(((m1[k] - m0[k]) * 1000) / s).toFixed(1)
    return { segundos: +s.toFixed(2), tarefasMsPorS: d('TaskDuration'), scriptMsPorS: d('ScriptDuration'), estiloMsPorS: d('RecalcStyleDuration'), layoutMsPorS: d('LayoutDuration'), rafPorS: +((q1 - q0) / s).toFixed(1), heapMB: +(m1.JSHeapUsedSize / 1e6).toFixed(1), nos: m1.Nodes }
  }
  return { ctx, page, janela, rede }
}

try {
  // 1. Computador
  {
    const { ctx, page, janela, rede } = await preparar({ viewport: { width: 1366, height: 768 } })
    await page.goto(site)
    const t0 = Date.now()
    await page.getByRole('button', { name: /Entrar na casa/ }).click()
    await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor, null, { timeout: 120000 })
    await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 120000 })
    r.entradaAteCasaMs = Date.now() - t0
    const casa = page.frame({ url: /\/casa\/index\.html/ })
    // Sorteios desligados quando o build oferece isso (aparições/eggs), para janelas comparáveis.
    r.sorteiosDesligados = await casa.evaluate(() => { const f = []; try { if (Bau.aparicoes?.encerrar) { Bau.aparicoes.encerrar(); f.push('aparicoes') } } catch {} try { if (Bau.eggs?.encerrar) { Bau.eggs.encerrar(); f.push('eggs') } } catch {} return f })
    await casa.evaluate(() => Bau.corredor.entrar())
    await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 120000 })
    await casa.evaluate(() => Bau.corredor.irPara(1))
    await casa.waitForFunction(() => Bau.corredor.estado.i === 1 && Math.abs(Bau.corredor.estado.camZ - Bau.corredor.estado.alvoZ) < 3, null, { timeout: 120000 })
    await page.mouse.move(683, 430)
    await page.waitForTimeout(2000)
    r.cartaParada = await janela(PARADO)
    const assentar = []
    r.trocas = await janela(0, async () => {
      for (let k = 0; k < TROCAS; k++) {
        const i0 = await casa.evaluate(() => Bau.corredor.estado.i), t = Date.now()
        await casa.locator('#btn-prox').click()
        await casa.waitForFunction(i0 => Bau.corredor.estado.i === i0 + 1 && Math.abs(Bau.corredor.estado.camZ - Bau.corredor.estado.alvoZ) < 3, i0, { timeout: 60000 })
        assentar.push(Date.now() - t)
      }
    })
    r.trocas.assentarMs = { mediana: assentar.slice().sort((a, b) => a - b)[Math.floor(assentar.length / 2)], max: Math.max(...assentar), todas: assentar }
    r.computadorBytesCasaKB = Math.round(rede.filter(x => x.caminho.startsWith('/casa/')).reduce((s, x) => s + x.bytes, 0) / 1024)
    await ctx.close()
  }
  // 2. Celular
  {
    const { ctx, page, janela, rede } = await preparar({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
    await page.goto(site)
    await page.waitForTimeout(2000)
    r.celularEntradaRepouso = await janela(10000)
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio').waitFor({ timeout: 30000 })
    await page.waitForTimeout(1500)
    await page.locator('.grimorio-fechar').click()
    await page.waitForTimeout(1500)
    r.celularDepoisDoAlbumRepouso = await janela(5000)
    const casa = rede.filter(x => exclusivo(x.caminho))
    r.celular = {
      entradaTemEntrarNaCasa: await page.getByRole('button', { name: /Entrar na casa/ }).count() > 0,
      iframeDaCasa: await page.locator('iframe.casa-moldura').count(),
      pedidos: rede.length, bytesKB: Math.round(rede.reduce((s, x) => s + x.bytes, 0) / 1024),
      pedidosExclusivosCasa: casa.length, bytesExclusivosCasaKB: Math.round(casa.reduce((s, x) => s + x.bytes, 0) / 1024),
    }
    await ctx.close()
  }
} finally { await browser.close() }
if (SAIDA) { mkdirSync(dirname(SAIDA), { recursive: true }); writeFileSync(SAIDA, JSON.stringify(r, null, 2)) }
console.log(JSON.stringify(r, null, 1))
