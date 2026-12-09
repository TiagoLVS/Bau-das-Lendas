// Medida repetível do custo da CASA NO COMPUTADOR (etapa 16; a casa não existe mais no celular). O mesmo
// roteiro para qualquer build do Pages, para comparar antes × depois nas mesmas condições. Não é teste de
// aprovação: só mede e grava.
//  - Chromium com GPU (ANGLE/EGL desta máquina), janela de computador com MOUSE (sem toque), CPU opcionalmente
//    desacelerada (padrão 4×). Comparação relativa entre builds, não promessa de FPS.
//  - Roteiro: entrada ("Entrar na casa" até "pronta") → jardim parado → SEGUIR AS PEGADAS até a 1ª carta →
//    carta parada → 15 cliques em "próxima" (resposta e assentamento) → parada → mais 15 → parada → olhar
//    com o mouse (resposta) → porta + aparição forçadas → Álbum e volta → fundo do corredor e volta →
//    ciclos Início → Entrar → cartas → Álbum → Câmera → casa.
//  - Em cada janela: trabalho de renderização (trace), script/estilo/layout (Performance.getMetrics), quadros
//    pedidos pela casa, nós, imagens, animações, timers e ouvintes, camadas (LayerTree) e memória por
//    alocador (memory-infra: camadas rasterizadas, imagens decodificadas, imagens na GPU, heaps de JS/DOM).
// Uso: node tests/casa-medida.mjs <pasta-do-build-pages> <rótulo> [saida.json]
//   BAU_MEDIDA_CPU=4  BAU_MEDIDA_TOQUES=15  BAU_MEDIDA_PORTA=5297  BAU_MEDIDA_TELA=1366x768  BAU_MEDIDA_CICLOS=3
//   BAU_MEDIDA_SORTEIOS=1  deixa aparições, portas e easter eggs sorteados acontecerem (padrão: desligados nas
//                          janelas paradas; uma porta e uma aparição são medidas à parte, forçadas)
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { servirEstatico } from './servidor-estatico.mjs'

const [PASTA, ROTULO = 'build', SAIDA] = process.argv.slice(2)
if (!PASTA) { console.error('uso: node tests/casa-mobile-medida.mjs <pasta> <rótulo> [saida.json]'); process.exit(1) }
const BASE = '/Bau-das-Lendas/'
const CPU = Number(process.env.BAU_MEDIDA_CPU || 4)
const TOQUES = Number(process.env.BAU_MEDIDA_TOQUES || 15)
const [LARG, ALT] = (process.env.BAU_MEDIDA_TELA || '1366x768').split('x').map(Number)
const PARADO_MS = 5000
const gpu = ['--use-angle=gl-egl', '--ignore-gpu-blocklist']

const servidor = await servirEstatico({ pasta: PASTA, porta: Number(process.env.BAU_MEDIDA_PORTA || 5297), base: BASE })
const site = servidor.origem + BASE
const diag = await criarDiagnostico({ suite: 'casa-medida', origem: site, build: { pasta: PASTA, rotulo: ROTULO },
  navegador: { motor: 'chromium', args: gpu, cpu: CPU, tela: `${LARG}x${ALT}` } })
const r = { rotulo: ROTULO, pasta: PASTA, cpu: CPU, tela: `${LARG}x${ALT}`, quando: new Date().toISOString() }
const mediana = v => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null }
const p95 = v => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.ceil(s.length * 0.95) - 1)] : null }

const browser = await chromium.launch({ headless: true, args: gpu })
let falha = null
try {
  const ctx = await browser.newContext({ viewport: { width: LARG, height: ALT }, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
  await ctx.route('**/api/**', rota => rota.abort())
  // Em todos os quadros: conta requestAnimationFrame (laços da página) e guarda o início real das tarefas longas.
  await ctx.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.__raf = 0
    window.requestAnimationFrame = cb => { window.__raf++; return raf(cb) }
    window.__longas = []
    // timers vivos: intervalos ativos e timeouts ainda pendentes
    window.__intervalos = new Set(); window.__timeouts = new Set()
    const si = window.setInterval, ci = window.clearInterval, st = window.setTimeout, ct = window.clearTimeout
    window.setInterval = (...a) => { const id = si(...a); window.__intervalos.add(id); return id }
    window.clearInterval = id => { window.__intervalos.delete(id); return ci(id) }
    window.setTimeout = (fn, ...a) => { let id; id = st(function (...b) { window.__timeouts.delete(id); return typeof fn === 'function' ? fn.apply(this, b) : undefined }, ...a); window.__timeouts.add(id); return id }
    window.clearTimeout = id => { window.__timeouts.delete(id); return ct(id) }
    window.__ouvintes = 0
    const add = EventTarget.prototype.addEventListener
    // um único ouvinte da própria medida (hora do último clique), registrado antes da contagem
    window.__ultimoClique = null
    add.call(document, 'click', ev => { window.__ultimoClique = ev.timeStamp }, { capture: true })
    EventTarget.prototype.addEventListener = function (...a) { window.__ouvintes++; return add.apply(this, a) }
    try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__longas.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }) } catch { /* sem longtask */ }
  })
  const page = await ctx.newPage()
  // Os domínios do DevTools são ligados DEPOIS de abrir o site: a navegação inicial troca de processo e
  // descartaria a desaceleração e o LayerTree ligados antes.
  await page.goto(site)
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Performance.enable')
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU })
  r.cpuAplicada = CPU
  let camadas = []
  cdp.on('LayerTree.layerTreeDidChange', ev => { if (ev.layers) camadas = ev.layers })
  await cdp.send('LayerTree.enable')
  await cdp.send('DOM.enable')

  // Memória do navegador por alocador (memory-infra do Chromium): camadas rasterizadas (cc/tile_memory),
  // imagens decodificadas e texturas na GPU (gpu/shared_images), heaps de JS e do DOM. É o Chromium desta
  // máquina, não a GPU Mali do A34.
  const cdpNavegador = await browser.newBrowserCDPSession()
  async function memoria() {
    const eventos = []
    const coletar = ev => eventos.push(...ev.value)
    cdpNavegador.on('Tracing.dataCollected', coletar)
    const fim = new Promise(ok => cdpNavegador.once('Tracing.tracingComplete', ok))
    await cdpNavegador.send('Tracing.start', { traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], memoryDumpConfig: { triggers: [] } }, transferMode: 'ReportEvents' })
    await cdpNavegador.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' })
    await cdpNavegador.send('Tracing.end'); await fim
    cdpNavegador.off('Tracing.dataCollected', coletar)
    const soma = {}
    for (const d of eventos.filter(e => e.ph === 'v')) for (const [k, v] of Object.entries(d.args?.dumps?.allocators || {})) {
      if (k.split('/').length !== 2) continue
      soma[k] = (soma[k] || 0) + parseInt(v.attrs?.size?.value || '0', 16)
    }
    const mb = k => +((soma[k] || 0) / 1e6).toFixed(1)
    return { camadasRasterMB: mb('cc/tile_memory'), imagensCcMB: +(mb('cc/image_memory') + mb('cc/resource_memory')).toFixed(1),
      gpuImagensMB: mb('gpu/shared_images'), jsMB: +(mb('v8/main') + mb('blink_gc/main')).toFixed(1) }
  }
  const metricas = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
  const casaFrame = () => page.frame({ url: /\/casa\/index\.html/ })
  async function esperarCasa() {
    await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.diagnostico?.pronta, null, { timeout: 120000 })
    const casa = casaFrame()
    if (process.env.BAU_MEDIDA_SORTEIOS !== '1') {
      // Mesmo controle nos dois builds (APIs da casa existentes antes e depois): sem aparições, eggs com
      // tempo e portas abrindo ao acaso durante a medida.
      await casa.evaluate(() => {
        Bau.aparicoes?.encerrar?.(); Bau.eggs?.encerrar?.()
        const orig = Bau.decor.atualizar; Bau.decor.atualizar = () => {}
        window.__decorOriginal = orig
      })
    }
    return casa
  }
  // Força um commit (sem mexer na casa) para o LayerTree mandar a árvore atual.
  async function lerCamadas() {
    // Uma camada temporária de 1 px no site (fora da casa) muda a árvore: o evento traz a árvore inteira.
    await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;will-change:transform'; document.body.append(d); window.__camadaTeste = d })
    await page.waitForTimeout(300)
    camadas = []
    await page.evaluate(() => window.__camadaTeste.remove())
    for (let i = 0; i < 40 && !camadas.length; i++) await page.waitForTimeout(50)
    const desenhadas = camadas.filter(c => c.drawsContent)
    const area = desenhadas.reduce((s, c) => s + c.width * c.height, 0)
    const maior = desenhadas.reduce((m, c) => Math.max(m, c.width * c.height), 0)
    // As 6 maiores, com o elemento de origem (quando o LayerTree informa).
    const maiores = []
    for (const c of [...desenhadas].sort((a, b) => b.width * b.height - a.width * a.height).slice(0, 6)) {
      let quem = '?'
      if (c.backendNodeId) {
        try {
          const { node } = await cdp.send('DOM.describeNode', { backendNodeId: c.backendNodeId })
          const at = Object.fromEntries((node.attributes || []).reduce((acc, v, i, a) => (i % 2 ? acc : acc.concat([[v, a[i + 1]]])), []))
          quem = node.localName + (at.id ? '#' + at.id : '') + (at.class ? '.' + at.class.split(' ').slice(0, 2).join('.') : '')
        } catch { /* nó já removido */ }
      }
      maiores.push(`${quem} ${Math.round(c.width)}×${Math.round(c.height)}`)
    }
    return { total: camadas.length, desenham: desenhadas.length, areaMpx: +(area / 1e6).toFixed(1), maiorMpx: +(maior / 1e6).toFixed(2), maiores }
  }
  async function retrato(casa) {
    const dom = await casa.evaluate(() => {
      const anims = document.getAnimations()
      const imgs = [...document.images].filter(i => i.isConnected)
      return {
        nos: document.querySelectorAll('*').length,
        imagens: imgs.length,
        imagensPx: Math.round(imgs.reduce((s, i) => s + (i.complete ? i.naturalWidth * i.naturalHeight : 0), 0) / 1e3) / 1e3,
        animacoes: anims.length,
        animacoesRodando: anims.filter(a => a.playState === 'running').length,
        trechos: window.Bau?.trechos?.ativos?.() ?? null,
        intervalos: window.__intervalos.size, timeoutsPendentes: window.__timeouts.size, ouvintes: window.__ouvintes,
      }
    })
    return { ...dom, camadas: await lerCamadas(), memoria: await memoria() }
  }
  // Janela parada: nada é tocado; mede o trabalho contínuo da página (casa + site).
  async function parado(casa, nome) {
    await page.waitForTimeout(1200)                                // deixa terminar transições curtas
    await casa.evaluate(() => { window.__raf0 = window.__raf; window.__escritas = 0; window.__obs?.disconnect(); window.__obs = new MutationObserver(l => { window.__escritas += l.length }); window.__obs.observe(document.getElementById('mundo'), { attributes: true, attributeFilter: ['style'] }) })
    const m0 = await metricas()
    await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'cc'] })
    await page.waitForTimeout(PARADO_MS)
    const trace = JSON.parse((await browser.stopTracing()).toString())
    const m1 = await metricas()
    const casaInfo = await casa.evaluate(() => { window.__obs.disconnect(); return { raf: window.__raf - window.__raf0, escritasCamera: window.__escritas } })
    const ev = trace.traceEvents || trace
    // Onde foi o tempo do processo da página (eventos de topo do timeline, por nome).
    const porNome = {}
    for (const e of ev) if (e.ph === 'X' && e.dur && /devtools\.timeline/.test(e.cat || '') && !/disabled/.test(e.cat || '')) porNome[e.name] = (porNome[e.name] || 0) + e.dur / 1000
    const topo = Object.entries(porNome).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, ms]) => `${n} ${Math.round(ms / (PARADO_MS / 1000))}`)
    const conta = nome => ev.filter(e => e.name === nome && (e.ph === 'X' || e.ph === 'B' || e.ph === 'I' || e.ph === 'i' || e.ph === 'n')).length
    const dur = nome => ev.filter(e => e.name === nome && e.ph === 'X').reduce((s, e) => s + (e.dur || 0), 0) / 1000
    const s = PARADO_MS / 1000
    const res = {
      quadrosDesenhadosPorS: +(conta('DrawFrame') / s).toFixed(1),
      pinturasPorS: +(conta('Paint') / s).toFixed(1),
      rasterMsPorS: +(dur('RasterTask') / s).toFixed(1),
      commitsPorS: +(conta('Commit') / s).toFixed(1),
      scriptMsPorS: +(((m1.ScriptDuration - m0.ScriptDuration) * 1000) / s).toFixed(1),
      estiloMsPorS: +(((m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000) / s).toFixed(1),
      layoutMsPorS: +(((m1.LayoutDuration - m0.LayoutDuration) * 1000) / s).toFixed(1),
      tarefasMsPorS: +(((m1.TaskDuration - m0.TaskDuration) * 1000) / s).toFixed(1),
      rafCasaPorS: +(casaInfo.raf / s).toFixed(1),
      escritasCameraPorS: +(casaInfo.escritasCamera / s).toFixed(1),
      ondeMsPorS: topo,
    }
    const foto = await retrato(casa)
    r[nome] = { ...res, ...foto }
    console.log(nome, JSON.stringify(r[nome]))
    return r[nome]
  }
  // Um clique real do mouse: resposta = do clique à 1ª mudança do transform da câmera; assentou = até a última
  // mudança (pose parada por 300 ms).
  async function tocar(casa, seletor) {
    await casa.evaluate(() => {
      window.__toque = new Promise(ok => {
        const mundo = document.getElementById('mundo'); let ult = mundo.style.transform, t0 = null, primeira = null, ultMud = null
        const longas0 = window.__longas.length
        const cliqueAntes = window.__ultimoClique
        const f = agora => {
          if (t0 === null && window.__ultimoClique !== cliqueAntes) t0 = window.__ultimoClique
          const cur = mundo.style.transform
          if (t0 !== null && cur !== ult) { ult = cur; ultMud = performance.now(); if (primeira === null) primeira = ultMud - t0 }
          const ref = ultMud ?? t0
          if (t0 !== null && ((ultMud !== null && performance.now() - ultMud > 300) || performance.now() - t0 > 20000)) {
            ok({ resposta: primeira === null ? null : Math.round(primeira), assentou: ultMud === null ? null : Math.round(ultMud - t0), longas: window.__longas.slice(longas0), ref })
            return
          }
          requestAnimationFrame(f)
        }
        requestAnimationFrame(f)
      })
    })
    const b = await casa.locator(seletor).boundingBox()            // já em coordenadas da página
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
    return casa.evaluate(() => window.__toque)
  }

  // 1. Entrada: do clique em "Entrar na casa" até a casa confirmar "pronta".
  await page.getByRole('button', { name: 'Entendi, continuar' }).click()
  const t0 = Date.now()
  await page.getByRole('button', { name: 'Entrar na casa' }).click()
  let casa = await esperarCasa()
  r.entradaMs = Date.now() - t0
  r.entradaTarefasLongas = await casa.evaluate(() => window.__longas.slice())
  r.diagnosticoFases = await casa.evaluate(() => Bau.diagnostico.relatorio().fases)
  console.log('entrada', r.entradaMs, 'ms; longas', JSON.stringify(r.entradaTarefasLongas))
  mkdirSync(join(diag.pasta, 'capturas'), { recursive: true })
  await page.screenshot({ path: join(diag.pasta, 'capturas', `${ROTULO}-jardim.png`) })

  // 2. Jardim parado.
  await parado(casa, 'jardimParado')

  // 3. SEGUIR AS PEGADAS até a primeira carta.
  const ent = await tocar(casa, '#btn-entrar')
  await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 20000 })
  r.seguirPegadas = ent
  console.log('seguir pegadas', JSON.stringify(ent))
  await page.waitForTimeout(800)
  await page.screenshot({ path: join(diag.pasta, 'capturas', `${ROTULO}-carta0.png`) })

  // 4. Carta parada.
  await parado(casa, 'cartaParada')

  // 5. Toques em "próxima".
  const toques = []
  const longasNav0 = await casa.evaluate(() => window.__longas.length)
  for (let k = 0; k < TOQUES; k++) {
    const t = await tocar(casa, '#btn-prox')
    toques.push(t)
    await page.waitForTimeout(250)
  }
  const respostas = toques.map(t => t.resposta).filter(v => v !== null)
  const assentos = toques.map(t => t.assentou).filter(v => v !== null)
  const longasNav = await casa.evaluate(n => window.__longas.slice(n), longasNav0)
  r.navegacao = {
    toques: toques.length, indiceFinal: await casa.evaluate(() => Bau.corredor.estado.i),
    respostaMediana: mediana(respostas), respostaP95: p95(respostas),
    assentouMediana: mediana(assentos), assentouP95: p95(assentos),
    tarefasLongas: longasNav.length, tarefaLongaMaiorMs: longasNav.length ? Math.max(...longasNav) : 0,
    amostras: toques.map(t => [t.resposta, t.assentou]),
  }
  console.log('navegação', JSON.stringify(r.navegacao))
  await page.screenshot({ path: join(diag.pasta, 'capturas', `${ROTULO}-carta${r.navegacao.indiceFinal}.png`) })

  // 6. Carta parada depois de 15 trocas; mais 15 trocas e de novo parada (30).
  await parado(casa, 'paradaDepoisDeTrocas')
  const toques2 = []
  for (let k = 0; k < TOQUES; k++) { toques2.push(await tocar(casa, '#btn-prox')); await page.waitForTimeout(250) }
  const ass2 = toques2.map(t => t.assentou).filter(v => v !== null)
  r.navegacao2 = { toques: toques2.length, indiceFinal: await casa.evaluate(() => Bau.corredor.estado.i), assentouMediana: mediana(ass2), assentouP95: p95(ass2) }
  await parado(casa, 'paradaDepois30Trocas')

  // 6a. Olhar com o mouse: do movimento à 1ª mudança da câmera e até assentar (10 movimentos de lado a lado).
  const olhares = []
  const moldura = await page.locator('.casa-moldura').boundingBox()
  for (let k = 0; k < 10; k++) {
    await casa.evaluate(() => {
      window.__olhar = new Promise(ok => {
        const mundo = document.getElementById('mundo'); let ult = mundo.style.transform, t0 = null, primeira = null, ultMud = null
        window.addEventListener('pointermove', ev => { if (t0 === null) t0 = ev.timeStamp }, { capture: true })
        const f = () => {
          const cur = mundo.style.transform
          if (t0 !== null && cur !== ult) { ult = cur; ultMud = performance.now(); if (primeira === null) primeira = ultMud - t0 }
          if (t0 !== null && ((ultMud !== null && performance.now() - ultMud > 300) || performance.now() - t0 > 6000)) { ok([primeira === null ? null : Math.round(primeira), ultMud === null ? null : Math.round(ultMud - t0)]); return }
          requestAnimationFrame(f)
        }
        requestAnimationFrame(f)
      })
    })
    await page.mouse.move(moldura.x + (k % 2 ? 60 : moldura.width - 60), moldura.y + moldura.height / 2, { steps: 3 })
    olhares.push(await casa.evaluate(() => window.__olhar))
  }
  const resp = olhares.map(o => o[0]).filter(v => v !== null), ass = olhares.map(o => o[1]).filter(v => v !== null)
  r.olhar = { respostaMediana: mediana(resp), respostaP95: p95(resp), assentouMediana: mediana(ass), assentouP95: p95(ass) }
  console.log('olhar', JSON.stringify(r.olhar))

  // 6b. Uma aparição (escrita na parede) e uma porta forçadas, paradas: o custo enquanto elas acontecem.
  await casa.evaluate(() => { Bau.aparicoes.escrita(); const p = Bau.decor.portas.find(x => Math.abs(x.cfg.prof - Bau.corredor.estado.camZ) < 1400); if (p) Bau.decor.clicarPorta(p.cfg.id) })
  await parado(casa, 'aparicaoEPorta')

  // 7. Álbum e volta: a casa é descarregada e recriada na mesma parada.
  const antesAlbum = await casa.evaluate(() => Bau.corredor.estado.i)
  await casa.locator('#btn-dossie').click()
  await page.locator('.grimorio-fechar').waitFor({ timeout: 20000 })
  const tAlb = Date.now()
  await page.locator('.grimorio-fechar').click()
  casa = await esperarCasa()
  await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 20000 })
  await page.waitForTimeout(1500)
  r.albumEVolta = { voltaMs: Date.now() - tAlb, indiceAntes: antesAlbum, indiceDepois: await casa.evaluate(() => Bau.corredor.estado.i) }
  console.log('álbum e volta', JSON.stringify(r.albumEVolta))

  // 8. Fundo do corredor e volta (trechos desmontados e recriados).
  await casa.evaluate(() => Bau.corredor.irPara(59))
  await page.waitForTimeout(4000)
  await casa.evaluate(() => Bau.corredor.irPara(3))
  await page.waitForTimeout(4000)
  r.fundoEVolta = await retrato(casa)
  console.log('fundo e volta', JSON.stringify(r.fundoEVolta))

  // 9. Ciclos (padrão 5, BAU_MEDIDA_CICLOS): Início → Entrar → (jardim) → SEGUIR AS PEGADAS → 5 cartas → Álbum → Câmera → casa.
  //    No fim de cada ciclo, de volta ao jardim (Início + Entrar), parado: recursos devem estabilizar.
  r.ciclos = []
  const nav = page.getByRole('navigation', { name: 'Principal' })
  for (let c = 0; c < Number(process.env.BAU_MEDIDA_CICLOS || 3); c++) {
    await nav.getByRole('button', { name: 'Início' }).click()
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    casa = await esperarCasa()
    await tocar(casa, '#btn-entrar'); await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 20000 })
    for (let k = 0; k < 5; k++) { await tocar(casa, '#btn-prox'); await page.waitForTimeout(150) }
    await nav.getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio-fechar').waitFor({ timeout: 20000 }); await page.locator('.grimorio-fechar').click()
    casa = await esperarCasa()
    await nav.getByRole('button', { name: 'Câmera' }).click()
    await page.locator('iframe.camera-moldura').waitFor({ timeout: 20000 }); await page.waitForTimeout(800)
    await nav.getByRole('button', { name: 'Início' }).click()
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    casa = await esperarCasa()
    await page.waitForTimeout(2500)
    const foto = await retrato(casa)
    r.ciclos.push({ nos: foto.nos, intervalos: foto.intervalos, timeoutsPendentes: foto.timeoutsPendentes, ouvintes: foto.ouvintes, animacoes: foto.animacoes,
      camadas: foto.camadas.total, memoria: foto.memoria, quadrosNoSite: page.frames().length })
    console.log('ciclo', c + 1, JSON.stringify(r.ciclos.at(-1)))
  }
  await ctx.close()
} catch (e) { falha = e }

await diag.finalizar(falha)
await browser.close().catch(() => {})
servidor.fechar?.() ?? servidor.close?.()
const destino = SAIDA || join(diag.pasta, `${ROTULO}.json`)
mkdirSync(dirname(destino), { recursive: true })
writeFileSync(destino, JSON.stringify(r, null, 2))
if (falha) { console.error('FALHOU:', falha); process.exit(1) }
console.log('gravado em', destino)
process.exit(0)
