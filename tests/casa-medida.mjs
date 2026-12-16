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
//   BAU_MEDIDA_CURTO=1 (BAU_MEDIDA_CURTO_MS=7000)  roteiro curto: 1ª carta parada e roda após repouso
//     BAU_MEDIDA_CURTO_TROCAS=6  mede 6 trocas por "próxima" em vez da carta parada
//     BAU_MEDIDA_CURTO_IDAVOLTA=3  3 avanços + 3 retornos, cada troca até a chegada geométrica ao destino
//     BAU_MEDIDA_CURTO_EFEITOS=ofuda  porta e aparição forçadas em janelas fixas, cada uma com 3 s de repouso depois
//     BAU_MEDIDA_CURTO_APARICAO_FIXA=0.65,0.3,0.3 BAU_MEDIDA_CURTO_MOUSE_X=341  só a aparição, igual nos dois builds
//     BAU_MEDIDA_CURTO_CARTA=1  avança 1 carta por "próxima" (1ª da parede direita); BAU_MEDIDA_CURTO_RODA=0  sem roda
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
const PARADO_LONGO_MS = Number(process.env.BAU_MEDIDA_PARADO_LONGO || 30000)   // carta parada em cada parede
// Roteiro curto (CPU-01): entrada → SEGUIR AS PEGADAS → 1ª carta parada BAU_MEDIDA_CURTO_MS (padrão 7000) →
// roda depois de 3 s parado (3 vezes) → fim. Sem jardim parado, trocas, Álbum, fundo nem ciclos.
const CURTO = process.env.BAU_MEDIDA_CURTO === '1'
const CURTO_MS = Number(process.env.BAU_MEDIDA_CURTO_MS || 7000)
// CPU-05C: carta do roteiro curto = 1ª + N cliques em "próxima" (padrão 0, a 1ª, parede esquerda; 1 = 1ª da
// parede direita); BAU_MEDIDA_CURTO_RODA=0 pula a medida da roda (padrão: mede).
const CURTO_CARTA = Number(process.env.BAU_MEDIDA_CURTO_CARTA || 0)
const CURTO_RODA = process.env.BAU_MEDIDA_CURTO_RODA !== '0'
// CPU-05D: BAU_MEDIDA_CURTO_TROCAS=n mede n cliques em "próxima" (resposta/assentamento por troca e o trabalho
// durante toda a sequência) NO LUGAR da carta parada; padrão 0 = carta parada.
const CURTO_TROCAS = Number(process.env.BAU_MEDIDA_CURTO_TROCAS || 0)
// CPU-05D.1: BAU_MEDIDA_CURTO_IDAVOLTA=n → n avanços ("próxima") e n retornos ("anterior") pelos botões reais, cada
// troca esperando a CHEGADA (critério geométrico, ver trocarAteAlvo); padrão 0 = desligado.
const CURTO_IDAVOLTA = Number(process.env.BAU_MEDIDA_CURTO_IDAVOLTA || 0)
// CPU-05E: BAU_MEDIDA_CURTO_EFEITOS=<id da porta> → com a câmera em repouso na carta do roteiro curto, mede em janelas
// FIXAS a porta (Bau.decor.clicarPorta, PORTA_JANELA_MS) e a aparição "frase se escrevendo" (Bau.aparicoes.escrita,
// APARICAO_JANELA_MS), cada uma seguida de 3 s de repouso; padrão vazio = desligado.
const CURTO_EFEITOS = process.env.BAU_MEDIDA_CURTO_EFEITOS || ''
const PORTA_JANELA_MS = 9000, APARICAO_JANELA_MS = 7000, REPOUSO_POS_MS = 3000
// CPU-05E.1: BAU_MEDIDA_CURTO_APARICAO_FIXA="0.65,0.3,0.3" → só a aparição "frase se escrevendo", com os sorteios do
// produto controlados SÓ durante o disparo (estes valores primeiro: frase, profundidade, altura; depois um gerador
// com semente fixa) e Math.random restaurado em finally. BAU_MEDIDA_CURTO_MOUSE_X: x do mouse na pose (padrão 683).
const CURTO_APARICAO_FIXA = process.env.BAU_MEDIDA_CURTO_APARICAO_FIXA ? process.env.BAU_MEDIDA_CURTO_APARICAO_FIXA.split(',').map(Number) : null
const CURTO_MOUSE_X = Number(process.env.BAU_MEDIDA_CURTO_MOUSE_X || 683)
// Chegada: e.i = destino e |camZ − alvoDe(destino)| ≤ CHEGADA_PX em CHEGADA_QUADROS quadros observados distintos e seguidos.
const CHEGADA_PX = 1, CHEGADA_QUADROS = 3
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
    window.__rafSonda = raf          // sondas da medida usam este (fora da contagem)
    window.__raf = 0
    window.requestAnimationFrame = cb => { window.__raf++; return raf(cb) }
    window.__longas = []
    // timers vivos: intervalos ativos e timeouts ainda pendentes
    window.__intervalos = new Set(); window.__timeouts = new Set()
    const si = window.setInterval, ci = window.clearInterval, st = window.setTimeout, ct = window.clearTimeout
    window.setInterval = (...a) => { const id = si(...a); window.__intervalos.add(id); return id }
    window.clearInterval = id => { window.__intervalos.delete(id); return ci(id) }
    window.__timeoutsCriados = 0
    window.setTimeout = (fn, ...a) => { window.__timeoutsCriados++; let id; id = st(function (...b) { window.__timeouts.delete(id); return typeof fn === 'function' ? fn.apply(this, b) : undefined }, ...a); window.__timeouts.add(id); return id }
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
      // main.js inicia eggs e aparições DEPOIS do sinal de "pronta" (após montar a planta). Até a etapa 17
      // este desligamento rodava antes disso e não pegava os eggs/aparições: agora espera.
      await casa.waitForFunction(() => document.getElementById('planta-svg')?.childElementCount > 0, null, { timeout: 30000 })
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
  // acao (opcional): em vez de esperar parado, executa a ação durante a janela; a duração passa a ser a real.
  async function parado(casa, nome, duracao = PARADO_MS, acao = null) {
    await page.waitForTimeout(1200)                                // deixa terminar transições curtas
    await casa.evaluate(() => { window.__longas0 = window.__longas.length; window.__to0 = window.__timeoutsCriados; window.__raf0 = window.__raf; window.__escritas = 0; window.__obs?.disconnect(); window.__obs = new MutationObserver(l => { window.__escritas += l.length }); window.__obs.observe(document.getElementById('mundo'), { attributes: true, attributeFilter: ['style'] }) })
    const m0 = await metricas()
    await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'cc', 'viz', 'gpu'] })
    if (acao) { const tIni = Date.now(); await acao(); duracao = Date.now() - tIni } else await page.waitForTimeout(duracao)
    const trace = JSON.parse((await browser.stopTracing()).toString())
    const m1 = await metricas()
    const casaInfo = await casa.evaluate(() => { window.__obs.disconnect(); return { raf: window.__raf - window.__raf0, escritasCamera: window.__escritas, timeouts: window.__timeoutsCriados - window.__to0, longas: window.__longas.slice(window.__longas0) } })
    const ev = trace.traceEvents || trace
    // Onde foi o tempo do processo da página (eventos de topo do timeline, por nome).
    const porNome = {}
    for (const e of ev) if (e.ph === 'X' && e.dur && /devtools\.timeline/.test(e.cat || '') && !/disabled/.test(e.cat || '')) porNome[e.name] = (porNome[e.name] || 0) + e.dur / 1000
    const topo = Object.entries(porNome).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, ms]) => `${n} ${Math.round(ms / (duracao / 1000))}`)
    const nome1 = n => +(((porNome[n] || 0)) / (duracao / 1000)).toFixed(1)
    const conta = nome => ev.filter(e => e.name === nome && (e.ph === 'X' || e.ph === 'B' || e.ph === 'I' || e.ph === 'i' || e.ph === 'n')).length
    const dur = nome => ev.filter(e => e.name === nome && e.ph === 'X').reduce((s, e) => s + (e.dur || 0), 0) / 1000
    const s = duracao / 1000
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
      timeoutsCriadosPorS: +(casaInfo.timeouts / s).toFixed(1),
      layerizeMsPorS: nome1('Layerize'), estiloTimelineMsPorS: nome1('UpdateLayoutTree'), pinturaMsPorS: +(nome1('Paint') + nome1('PrePaint')).toFixed(1),
      animacaoFrameMsPorS: nome1('FireAnimationFrame'),
      composicaoMsPorS: +(ev.filter(e => e.ph === 'X' && /^(Display::DrawAndSwap|DirectRenderer::DrawFrame)$/.test(e.name)).reduce((t, e) => t + (e.dur || 0), 0) / 1000 / s).toFixed(1),
      ondeMsPorS: topo,
      // totais da janela (não só por segundo): duração real e trabalho total
      duracaoMs: Math.round(duracao),
      tarefasMsTotal: Math.round((m1.TaskDuration - m0.TaskDuration) * 1000),
      composicaoMsTotal: Math.round(ev.filter(e => e.ph === 'X' && /^(Display::DrawAndSwap|DirectRenderer::DrawFrame)$/.test(e.name)).reduce((t, e) => t + (e.dur || 0), 0) / 1000),
      layerizeMsTotal: Math.round(porNome.Layerize || 0),
      // tarefas longas (> 50 ms) da casa dentro da janela (CPU-05E: antes não eram gravadas por janela)
      tarefasLongas: casaInfo.longas.length, tarefasLongasMsTotal: casaInfo.longas.reduce((a, v) => a + v, 0),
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
        // Etapa 17: o instante é o da ESCRITA do transform da câmera (MutationObserver), não o do próximo rAF
        // desta sonda: com a casa dormindo, o quadro dela é pedido depois do rAF da sonda e a sonda só veria a
        // mudança um quadro depois (até ~90 ms a 4× de CPU), penalizando o build que dorme.
        const mo = new MutationObserver(() => {
          if (t0 === null && window.__ultimoClique !== cliqueAntes) t0 = window.__ultimoClique
          const cur = mundo.style.transform
          if (t0 !== null && cur !== ult) { ult = cur; ultMud = performance.now(); if (primeira === null) primeira = ultMud - t0 }
        })
        mo.observe(mundo, { attributes: true, attributeFilter: ['style'] })
        const f = agora => {
          if (t0 === null && window.__ultimoClique !== cliqueAntes) t0 = window.__ultimoClique
          const ref = ultMud ?? t0
          if (t0 !== null && ((ultMud !== null && performance.now() - ultMud > 300) || performance.now() - t0 > 20000)) {
            mo.disconnect()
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

  // Espera a câmera chegar ao alvo da carta atual (mesmo critério da 5D.1) e mais `folga` ms de repouso.
  async function esperarRepouso(casa, folga = 1500) {
    await casa.evaluate(({ PX, N }) => new Promise((ok, erro) => {
      const C = Bau.corredor, t0 = performance.now(); let seguidos = 0
      const f = () => { const e = C.estado; seguidos = Math.abs(e.camZ - C.alvoDe(e.i)) <= PX ? seguidos + 1 : 0
        if (seguidos >= N) return ok(); if (performance.now() - t0 > 20000) return erro(new Error('câmera sem chegar ao alvo')); window.__rafSonda(f) }
      window.__rafSonda(f)
    }), { PX: CHEGADA_PX, N: CHEGADA_QUADROS })
    await page.waitForTimeout(folga)
  }
  // Um efeito real numa janela FIXA de `janelaMs` a partir do gatilho. A sonda: (1) instante do gatilho; (2) 1ª
  // mudança visível = 1º quadro (rAF da sonda, fora da contagem) em que `mudou()` lê no estilo computado algo
  // diferente do estado inicial — a sonda para de pedir quadros assim que vê a mudança (máx. 3 s); (3) linha do tempo
  // por MutationObserver (classes/nós); (4) captura em `capturaEm` ms. Nada de estilo é escrito pela sonda.
  async function efeitoJanela(casa, nome, janelaMs, capturaEm, preparar) {
    let info = null
    const janela = await parado(casa, nome, 0, async () => {
      const tNode = Date.now()
      await casa.evaluate(preparar)
      if (capturaEm !== null) {
        await page.waitForTimeout(Math.max(0, capturaEm - (Date.now() - tNode)))
        await page.screenshot({ path: join(diag.pasta, 'capturas', `${ROTULO}-${nome}.png`) })
      }
      await page.waitForTimeout(Math.max(0, janelaMs - (Date.now() - tNode)))
      info = await casa.evaluate(() => window.__efeito.fim())
    })
    r[nome + 'Efeito'] = info
    console.log(nome, JSON.stringify(info), 'janela', janela.duracaoMs, 'ms')
    return janela
  }

  // Uma troca por botão real até a CHEGADA ao destino (CPU-05D.1). Instantes no relógio da casa:
  //   evento (timeStamp do clique), 1ª escrita do transform (MutationObserver), chegada = 1º de CHEGADA_QUADROS
  //   quadros observados distintos e seguidos com e.i = destino e |camZ − alvoDe(destino)| ≤ CHEGADA_PX.
  // Uma lacuna de observação não conta como estabilidade: conta-se quadros, não tempo; a maior lacuna é gravada.
  async function trocarAteAlvo(casa, seletor, destino) {
    await casa.evaluate(({ destino, PX, N }) => {
      window.__troca = new Promise(ok => {
        const C = Bau.corredor, mundo = document.getElementById('mundo'), antes = window.__ultimoClique
        const longas0 = window.__longas.length, origem = C.estado.i
        let evento = null, primeira = null, seguidos = 0, inicioSeguidos = null, ultimoQuadro = null, maiorLacuna = 0
        // o clique é lido também aqui: a 1ª escrita pode vir antes do próximo quadro da sonda
        const mo = new MutationObserver(() => { if (evento === null && window.__ultimoClique !== antes) evento = window.__ultimoClique; if (primeira === null && evento !== null) primeira = performance.now() })
        mo.observe(mundo, { attributes: true, attributeFilter: ['style'] })
        const f = t => {
          if (evento === null && window.__ultimoClique !== antes) evento = window.__ultimoClique
          if (evento !== null) {
            if (ultimoQuadro !== null) maiorLacuna = Math.max(maiorLacuna, t - ultimoQuadro)
            ultimoQuadro = t
            const e = C.estado, perto = e.i === destino && Math.abs(e.camZ - C.alvoDe(destino)) <= PX
            if (perto) { if (seguidos === 0) inicioSeguidos = performance.now(); seguidos++ } else seguidos = 0
            const fim = seguidos >= N, esgotou = performance.now() - evento > 20000
            if (fim || esgotou) {
              mo.disconnect()
              ok({ origem: Bau.lendas[origem].id, origemIndice: origem, destino: Bau.lendas[destino].id, destinoIndice: destino,
                aceita: e.i === destino, chegou: fim, eventoMs: Math.round(evento), respostaMs: primeira === null ? null : Math.round(primeira - evento),
                chegadaMs: fim ? Math.round(inicioSeguidos - evento) : null, camZ: +e.camZ.toFixed(2), alvo: C.alvoDe(destino),
                maiorLacunaQuadroMs: Math.round(maiorLacuna), longas: window.__longas.slice(longas0) })
              return
            }
          }
          window.__rafSonda(f)
        }
        window.__rafSonda(f)
      })
    }, { destino, PX: CHEGADA_PX, N: CHEGADA_QUADROS })
    const b = await casa.locator(seletor).boundingBox()
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
    return casa.evaluate(() => window.__troca)
  }

  // Caminhar com a roda depois de 3 s parado: do evento à ESCRITA da câmera (instante do MutationObserver).
  async function medirRoda(casa, vezes) {
    const moldura = await page.locator('.casa-moldura').boundingBox()
    const rodas = []
    await page.mouse.move(moldura.x + moldura.width / 2, moldura.y + moldura.height / 2)
    for (let k = 0; k < vezes; k++) {
      await page.waitForTimeout(3000)
      await casa.evaluate(() => {
        window.__roda = new Promise(ok => {
          const mundo = document.getElementById('mundo'); const ult = mundo.style.transform; let t0 = null
          window.addEventListener('wheel', ev => { if (t0 === null) t0 = ev.timeStamp }, { capture: true, once: true })
          let feito = false
          const mo = new MutationObserver(() => { if (!feito && t0 !== null && mundo.style.transform !== ult) { feito = true; mo.disconnect(); ok(Math.round(performance.now() - t0)) } })
          mo.observe(mundo, { attributes: true, attributeFilter: ['style'] })   // instante da escrita (ver tocar)
          const f = () => { if (feito) return; if (t0 !== null && performance.now() - t0 > 4000) { feito = true; mo.disconnect(); ok(null); return } requestAnimationFrame(f) }
          requestAnimationFrame(f)
        })
      })
      await page.mouse.wheel(0, k % 2 ? -300 : 300)
      rodas.push(await casa.evaluate(() => window.__roda))
    }
    const rv = rodas.filter(v => v !== null)
    r.rodaAposRepouso = { respostaMediana: mediana(rv), respostaP95: p95(rv), amostras: rodas }
    console.log('roda após repouso', JSON.stringify(r.rodaAposRepouso))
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
  if (!CURTO) await parado(casa, 'jardimParado')

  // 3. SEGUIR AS PEGADAS até a primeira carta.
  const ent = await tocar(casa, '#btn-entrar')
  await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 20000 })
  r.seguirPegadas = ent
  console.log('seguir pegadas', JSON.stringify(ent))
  await page.waitForTimeout(800)
  await page.screenshot({ path: join(diag.pasta, 'capturas', `${ROTULO}-carta0.png`) })

  if (CURTO) {
    r.roteiro = 'curto'
    for (let k = 0; k < CURTO_CARTA; k++) await tocar(casa, '#btn-prox')
    r.cartaCurta = await casa.evaluate(() => { const e = Bau.corredor.estado, l = Bau.lendas[e.i]; return { indice: e.i, id: l.id, numero: l.numero, nome: l.nome, lado: l.lado, camZ: e.camZ, alvo: Bau.corredor.alvoDe(e.i) } })
    console.log('carta do roteiro curto', JSON.stringify(r.cartaCurta))
    await page.mouse.move(CURTO_MOUSE_X, 384)
    if (CURTO_APARICAO_FIXA) {
      await esperarRepouso(casa)
      r.efeitosPose = await casa.evaluate(() => { const e = Bau.corredor.estado; return { indice: e.i, camZ: e.camZ, yaw: +e.yaw.toFixed(3), pitch: +e.pitch.toFixed(3) } })
      r.mouseX = CURTO_MOUSE_X
      await efeitoJanela(casa, 'aparicaoFixa', APARICAO_JANELA_MS, null, `(() => {
        const PREFIXO = ${JSON.stringify(CURTO_APARICAO_FIXA)}
        const cena = document.getElementById('cena'), linha = [], t0 = performance.now(); let el = null, estilo = null
        const mo = new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (!el && n.classList?.contains('escrevendo')) { el = n; linha.push([Math.round(performance.now() - t0), 'inserida']) } })
        mo.observe(cena, { childList: true, subtree: true })
        // 1ª alteração de ESTILO (não o instante dos pixels): 1º quadro da sonda em que o stroke-dashoffset do texto
        // deixa de ser o inicial; a sonda para de pedir quadros ao ver a mudança (máx. 3 s).
        const f = () => { const t = el?.querySelector('.escrita-texto'); if (t) { const v = getComputedStyle(t).strokeDashoffset; if (v !== '600px' && v !== '600') { estilo = Math.round(performance.now() - t0); return } } if (performance.now() - t0 < 3000) window.__rafSonda(f) }
        const orig = Math.random; let k = 0, a = 17
        const prng = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
        Math.random = () => k < PREFIXO.length ? PREFIXO[k++] : (k++, prng())
        try { Bau.aparicoes.escrita() } finally { Math.random = orig }
        const restaurado = Math.random === orig, sorteios = k
        const hash = txt => { let h = 0; for (const c of txt) h = (h * 31 + c.charCodeAt(0)) | 0; return h }
        window.__rafSonda(f)
        window.__efeito = { fim: () => { mo.disconnect(); const anims = el ? el.getAnimations({ subtree: true }) : [], r = el?.getBoundingClientRect(), p = document.getElementById('planta').getBoundingClientRect()
          return { aparicao: 'escrita (sorteios controlados)', prefixo: PREFIXO, semente: 17, sorteios, mathRandomRestaurado: restaurado,
            texto: el?.textContent?.trim() ?? null, estiloElemento: el?.getAttribute('style') ?? null, hashMarcacao: el ? hash(el.outerHTML) : null,
            rect: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null,
            cruzaPlanta: r ? !(r.right < p.left || r.left > p.right || r.bottom < p.top || r.top > p.bottom) : null,
            dentroDaJanela: r ? r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight : null,
            primeiraAlteracaoEstiloMs: estilo, linha, animacoes: anims.length, terminadas: anims.filter(a => a.playState === 'finished').length, naCena: Boolean(el?.isConnected) } } }
      })()`)
      await parado(casa, 'repousoPosAparicaoFixa', REPOUSO_POS_MS)
      await page.screenshot({ path: join(diag.pasta, 'capturas', `${ROTULO}-frase-inteira.png`) })
    } else if (CURTO_EFEITOS) {
      await esperarRepouso(casa)
      r.efeitosPose = await casa.evaluate(() => { const e = Bau.corredor.estado; return { indice: e.i, camZ: e.camZ, yaw: +e.yaw.toFixed(3), pitch: +e.pitch.toFixed(3) } })
      // Porta: gatilho real (o mesmo do clique na porta). Ciclo do produto: abre (transição de 1,5 s), fica aberta
      // 4,2–6,0 s (sorteio do próprio decor.js, não alterado), fecha (1,5 s) e libera o estado 0,9 s depois.
      await efeitoJanela(casa, 'porta', PORTA_JANELA_MS, 2000, `(() => {
        const id = ${JSON.stringify(CURTO_EFEITOS)}, el = document.querySelector('.porta3d[data-porta="' + id + '"]'), folha = el?.querySelector('.porta-folha')
        if (!folha) throw new Error('porta ' + id + ' sem folha montada')
        const ini = getComputedStyle(folha).transform, linha = [], t0 = performance.now(); let visivel = null
        const mo = new MutationObserver(() => linha.push([Math.round(performance.now() - t0), el.className.includes('aberta') ? 'aberta' : 'fechada']))
        mo.observe(el, { attributes: true, attributeFilter: ['class'] })
        const f = () => { if (getComputedStyle(folha).transform !== ini) { visivel = Math.round(performance.now() - t0); return } if (performance.now() - t0 < 3000) window.__rafSonda(f) }
        window.__efeito = { fim: () => { mo.disconnect(); const p = Bau.decor.portas.find(x => x.cfg.id === id)
          return { porta: id, gatilhoParaVisivelMs: visivel, linha, estadoFinal: { aberta: Boolean(p?.aberta), classeAberta: el.className.includes('aberta'), transformFolha: getComputedStyle(folha).transform, igualAoInicio: getComputedStyle(folha).transform === ini } } } }
        Bau.decor.clicarPorta(id)
        window.__rafSonda(f)
      })()`)
      await parado(casa, 'repousoPosPorta', REPOUSO_POS_MS)
      // Aparição "frase se escrevendo" (Bau.aparicoes.escrita): traço 3,6 s, preenchimento 3,2–4,6 s, gotas 4–6 s.
      await efeitoJanela(casa, 'aparicao', APARICAO_JANELA_MS, 4000, `(() => {
        const cena = document.getElementById('cena'), linha = [], t0 = performance.now(); let el = null, visivel = null, ini = null
        const mo = new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (!el && n.classList?.contains('escrevendo')) { el = n; linha.push([Math.round(performance.now() - t0), 'inserida']) } })
        mo.observe(cena, { childList: true, subtree: true })
        const f = () => { const t = el?.querySelector('.escrita-texto'); if (t) { const v = getComputedStyle(t).strokeDashoffset; if (ini === null) ini = '600px'; if (v !== ini && v !== '600') { visivel = Math.round(performance.now() - t0); return } } if (performance.now() - t0 < 3000) window.__rafSonda(f) }
        window.__efeito = { fim: () => { mo.disconnect(); const anims = el ? el.getAnimations({ subtree: true }) : []
          return { aparicao: 'escrita', texto: el?.textContent?.trim().slice(0, 40) ?? null, gatilhoParaVisivelMs: visivel, linha,
            animacoes: anims.length, terminadas: anims.filter(a => a.playState === 'finished').length, naCena: Boolean(el?.isConnected) } } }
        Bau.aparicoes.escrita()
        window.__rafSonda(f)
      })()`)
      await parado(casa, 'repousoPosAparicao', REPOUSO_POS_MS)
    } else if (CURTO_IDAVOLTA > 0) {
      const lista = [], i0 = r.cartaCurta.indice
      const plano = [...Array(CURTO_IDAVOLTA)].map((_, k) => ['#btn-prox', i0 + k + 1]).concat([...Array(CURTO_IDAVOLTA)].map((_, k) => ['#btn-ant', i0 + CURTO_IDAVOLTA - k - 1]))
      let falhaTroca = null
      const janela = await parado(casa, 'idaVoltaJanela', 0, async () => {
        for (const [sel, destino] of plano) {
          const t = await trocarAteAlvo(casa, sel, destino); lista.push(t)
          if (!t.aceita || !t.chegou) { falhaTroca = t; break }       // evidência guardada; a sequência para aqui
        }
      })
      const resp = lista.map(t => t.respostaMs).filter(v => v !== null), cheg = lista.map(t => t.chegadaMs).filter(v => v !== null)
      const movimentoMs = cheg.reduce((a, v) => a + v, 0)
      r.idaVolta = { plano: plano.map(p => p[1]), trocas: lista, indiceFinal: await casa.evaluate(() => Bau.corredor.estado.i),
        respostaMediana: mediana(resp), respostaP95: p95(resp), chegadaMediana: mediana(cheg), chegadaP95: p95(cheg),
        // janela = do início do trace ao fim da última chegada (inclui as idas e voltas do Playwright entre trocas)
        janelaMs: janela.duracaoMs, movimentoMs, esperasMs: janela.duracaoMs - movimentoMs,
        criterio: `e.i = destino e |camZ − alvo| ≤ ${CHEGADA_PX} px em ${CHEGADA_QUADROS} quadros observados seguidos` }
      console.log('ida e volta', JSON.stringify({ ...r.idaVolta, trocas: lista.map(t => [t.origemIndice, t.destinoIndice, t.respostaMs, t.chegadaMs, t.maiorLacunaQuadroMs, t.longas.length]) }))
      if (falhaTroca) throw new Error('troca sem chegada ao destino: ' + JSON.stringify(falhaTroca))
    } else if (CURTO_TROCAS > 0) {
      const lista = []
      await parado(casa, 'trocas', 0, async () => { for (let k = 0; k < CURTO_TROCAS; k++) lista.push(await tocar(casa, '#btn-prox')) })
      const resp = lista.map(t => t.resposta).filter(v => v !== null), ass = lista.map(t => t.assentou).filter(v => v !== null)
      r.trocasCurtas = { trocas: lista.length, indiceFinal: await casa.evaluate(() => Bau.corredor.estado.i),
        respostaMediana: mediana(resp), respostaP95: p95(resp), assentouMediana: mediana(ass), assentouP95: p95(ass),
        tarefasLongas: lista.reduce((n, t) => n + t.longas.length, 0), tarefaLongaMaiorMs: Math.max(0, ...lista.flatMap(t => t.longas)),
        amostras: lista.map(t => [t.resposta, t.assentou]) }
      console.log('trocas curtas', JSON.stringify(r.trocasCurtas))
    } else await parado(casa, 'cartaParada', CURTO_MS)
    await page.screenshot({ path: join(diag.pasta, 'capturas', `${ROTULO}-carta-curta-${r.cartaCurta.indice}.png`) })
    if (CURTO_RODA) await medirRoda(casa, 3)
  } else {
  // 4. Carta parada por PARADO_LONGO_MS em cada parede: a 1ª carta (esquerda) e a 2ª (direita).
  await parado(casa, 'cartaParada', PARADO_LONGO_MS)
  await tocar(casa, '#btn-prox')
  await parado(casa, 'cartaParadaDireita', PARADO_LONGO_MS)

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
        const pm = ev => { if (t0 === null) t0 = ev.timeStamp }
        window.addEventListener('pointermove', pm, { capture: true })
        const mo = new MutationObserver(() => {      // instante da escrita da câmera (ver tocar)
          const cur = mundo.style.transform
          if (t0 !== null && cur !== ult) { ult = cur; ultMud = performance.now(); if (primeira === null) primeira = ultMud - t0 }
        })
        mo.observe(mundo, { attributes: true, attributeFilter: ['style'] })
        const f = () => {
          if (t0 !== null && ((ultMud !== null && performance.now() - ultMud > 300) || performance.now() - t0 > 6000)) { mo.disconnect(); window.removeEventListener('pointermove', pm, { capture: true }); ok([primeira === null ? null : Math.round(primeira), ultMud === null ? null : Math.round(ultMud - t0)]); return }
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

  // 6b. Caminhar com a roda depois de 3 s parado (5 vezes).
  await medirRoda(casa, 5)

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
