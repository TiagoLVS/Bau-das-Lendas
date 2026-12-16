// Etapa 17 (tarefa 7B) — ciclos rápidos e pausa pelo site, na apresentação (computador, mouse, 1366×768).
// Três cenários, uma ocorrência de cada, contra o artefato do Pages:
//  1. Chapeuzinho e lobo atravessando o corredor, pelo gatilho real (timer de easter-eggs.js: 7 s depois de
//     iniciar e a cada 24 s, só com a câmera dentro): início, movimento, balanço de 0,5 s avançando pelo laço
//     da casa, limpeza e volta ao repouso. Lobo em três marcos, no relógio do ciclo (currentTime da animação
//     `atravessar`): criado junto da Chapeuzinho, parado em -200 px durante o atraso de 4,5 s, depois anda; removido;
//     Isolamento: Bau.eggs.encerrar() no instante em que a 1ª travessia surge (só disparos futuros); repouso
//     medido numa janela fixa de 3 s, verificada contra travessias, rachaduras, marcas dos eggs e animações finitas.
//  2. ciclo curto além do Saci: rachaduras (aparicoes.js), cujo pulso `racha-pulsa` dura 0,85 s (infinito,
//     com atraso de 3,2 s); termina com `.some` aos 11 s e remoção aos 13,6 s;
//  3. pausa pelo site: com as rachaduras em andamento, Álbum pelo cabeçalho e Fechar. Contrato do app
//     (src/App.tsx, docs/DESEMPENHO.md): o Álbum REMOVE o iframe e guarda só a posição; Fechar recria a casa em
//     `&z=`. Efeitos em andamento não são guardados. Confere iframe destruído, uma única casa na volta,
//     posição retomada e agendamento sem duplicação.
// Observa os callbacks reais do laço (`quadro`) por um invólucro de requestAnimationFrame; amostras por
// setInterval (sem rAF próprio). Callbacks não são quadros desenhados.
// Uso: npm run build:pages && node tests/casa-ciclos-pausa-browser.mjs
// new-implements (sem build do Pages): BAU_TEST_SITE=http://localhost:5175/ node tests/casa-ciclos-pausa-browser.mjs — site normal com
//   API de testes (alvo em tests/alvo-teste.mjs; migração de 16/12/2026).
//   BAU_PAGES_SAIDA=<pasta>  BAU_TEST_PORTA_CICLOS=5211  BAU_TEST_TRACE=nao (sem trace contínuo)
//   BAU_TEST_CICLOS_NAVEGADOR=firefox com BAU_TEST_FIREFOX=<executável> (padrão: chromium). Snap: TMPDIR=~/snap/firefox/common/<pasta>.
import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { alvoDoTeste, dispensarAvisoSeHouver } from './alvo-teste.mjs'

const PASTA = process.env.BAU_PAGES_SAIDA || 'dist-pages'
const BASE = '/Bau-das-Lendas/'
const PORTA = Number(process.env.BAU_TEST_PORTA_CICLOS || 5211)
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
if (!process.env.BAU_TEST_SITE && !existsSync(join(PASTA, 'index.html'))) { console.error('Compile antes: npm run build:pages (ou BAU_PAGES_SAIDA=<pasta>); na new-implements, use BAU_TEST_SITE=http://localhost:5175/'); process.exit(1) }
const MOTOR = process.env.BAU_TEST_CICLOS_NAVEGADOR === 'firefox' ? 'firefox' : 'chromium'
const FIREFOX = process.env.BAU_TEST_FIREFOX || ''
// Calibração (tarefa 7B.3): roda só o cenário 1 até a janela de repouso e grava os metadados; não aprova nada.
const CALIBRAR = process.env.BAU_TEST_CICLOS_CALIBRAR === '1'
// Seleção explícita de cenários (tarefa 7B.4): BAU_TEST_CICLOS_CENARIOS=3 ou 1,2,3; padrão: os três.
const CENARIOS = new Set((process.env.BAU_TEST_CICLOS_CENARIOS || '1,2,3').split(',').map(x => Number(x.trim())).filter(n => [1, 2, 3].includes(n)))
if (!CENARIOS.size) { console.error('BAU_TEST_CICLOS_CENARIOS sem cenário válido (1, 2, 3)'); process.exit(1) }
const PREPARO_FIREFOX_MS = 30000   // espera de preparação do olhar no cenário 2, só no Firefox (tarefa 7B.6)
const PALCO_LIMITE_MS = 6000   // abertura de #palco: transition transform 3,2 s (estilo.css:702) + margem
if (MOTOR === 'firefox' && !FIREFOX) { console.error('Defina BAU_TEST_FIREFOX=<executável do Firefox>'); process.exit(1) }

// Durações pelo código (não alteradas pelo teste) e tolerâncias.
const D = {
  chapeuMs: 9000, loboAtrasoMs: 4500, limpezaMs: 200,            // easter-eggs.js: atravessar 9 s, lobo +4,5 s, remove +200 ms
  inicioEggsMs: 7000, intervaloEggsMs: 24000,                    // timers reais do gatilho
  rachaAtrasoMs: 3200, rachaCicloMs: 850, rachaSomeMs: 11000, rachaFimMs: 13600,
  tolFimMs: 2500,                                                // timers da página + amostragem de 400 ms
  xInicial: -200, tolXpx: 0.5,                                   // @keyframes atravessar: from translateX(-200px); folga numérica
  tolRelogioMs: 50,                                              // coerência entre o relógio do ciclo e o translateX lido junto
  tolInicioLoboMs: 1500,                                         // 1º registro em movimento até 4,5 s + amostragem/tique do navegador
  repousoRafS: 12,                                               // mesmo limite da suíte do agendador (parada numa carta)
  posicaoPx: 40,                                                 // mesma tolerância de navegacao-browser.mjs (volta do Álbum)
}

const servidor = await alvoDoTeste({ pasta: PASTA, porta: PORTA, base: BASE })   // BAU_TEST_SITE → site normal
const site = servidor.site
const diag = await criarDiagnostico({ suite: 'casa-ciclos', origem: site, build: { pasta: PASTA, base: BASE },
  navegador: MOTOR === 'firefox' ? { motor: 'firefox', headless: true, executavel: FIREFOX } : { motor: 'chromium', headless: true, args: gpu } })
const results = [], medidas = {}
const ok = m => { results.push(m); console.log('ok -', m); diag.log(`ok - ${m}`) }
let cenarioAtual = null, casaAtual = null
const cenario = r => { if (cenarioAtual) console.log(`  [${new Date().toISOString()}] fim: ${cenarioAtual}`); cenarioAtual = r; console.log(`▸ [${new Date().toISOString()}] início: ${r}`); diag.log(`cenário: ${r}`) }

function instrumentar() {
  window.__sondaSI = window.setInterval.bind(window); window.__sondaCI = window.clearInterval.bind(window)
  window.__intervalos = new Set()
  const si = window.setInterval, ci = window.clearInterval
  window.setInterval = (...a) => { const id = si(...a); window.__intervalos.add(id); return id }
  window.clearInterval = id => { window.__intervalos.delete(id); return ci(id) }
  // callbacks do laço da casa (função `quadro` do corredor): pedidos, execuções, pendentes
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window)
  const S = window.__sp = { pedidos: 0, execs: 0, pendentes: new Set(), maxPendentes: 0 }
  window.requestAnimationFrame = cb => {
    if (cb && cb.name === 'quadro') {
      S.pedidos++
      let id
      id = raf(t => { S.pendentes.delete(id); S.execs++; cb(t) })
      S.pendentes.add(id); S.maxPendentes = Math.max(S.maxPendentes, S.pendentes.size)
      return id
    }
    return raf(cb)
  }
  window.cancelAnimationFrame = id => { S.pendentes.delete(id); return caf(id) }
}

async function abrirCasa(page) {
  await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.diagnostico?.pronta, null, { timeout: 90000 })
  await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 60000 })
  const casa = page.frame({ url: /\/casa\/index\.html/ })
  await casa.waitForFunction(() => document.getElementById('planta-svg')?.childElementCount > 0, null, { timeout: 30000 })
  casaAtual = casa
  return casa
}
// Espera o agendador dormir e mede callbacks da casa por segundo, rAF pendentes e rAF+timer simultâneos.
// Janela FIXA (ms definido antes de medir). Contaminada se, antes ou durante, houver travessia, rachaduras,
// marcas dos eggs na tela ou animação finita em execução (outro efeito ativo): aí o valor não é repouso.
async function repouso(casa, ms = 3000, prazoSonoMs = 15000) {
  // Porta pontual já em andamento (aberta: 4,2–6 s + 0,9 s; transições de 1,5 s): espera o término natural,
  // até 9 s, antes de abrir a janela fixa. Não fecha nada à força.
  const tPorta = Date.now()
  await casa.waitForFunction(() => !document.querySelector('.porta3d.aberta, .porta3d.sombra') &&
    !document.getAnimations().some(a => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity && a.effect?.target?.closest?.('.porta3d')),
    null, { timeout: 9000, polling: 100 })
  const esperaPortaMs = Date.now() - tPorta
  await casa.waitForFunction(() => Bau.corredor.agenda.dormindo || Bau.corredor.agenda.timer, null, { timeout: prazoSonoMs, polling: 100 })
  const r = await casa.evaluate(ms => new Promise(ok => {
    const alvo = t => { if (!t) return null; const c = typeof t.className === 'string' ? t.className : t.className?.baseVal || ''
      return t.nodeName.toLowerCase() + (t.id ? '#' + t.id : '') + (c.trim() ? '.' + c.trim().split(/\s+/).join('.') : '') }
    const detalhes = new Map()
    const efeitos = () => {
      const fin = document.getAnimations().filter(a => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)
      const agora = Math.round(performance.now()), chaves = []
      for (const a of fin) {
        const ti = a.effect.getTiming(), nome = a.transitionProperty || a.animationName || null
        const t = a.effect.target
        // Classificação pela função real do alvo (calibração 7B.3): porta abrindo/fechando (sorteio de decor.js),
        // travessia, rachaduras/marcas e eggs são EFEITOS e invalidam a janela; o que não for identificado deixa a
        // janela inconclusiva (não é atribuído ao produto nem ignorado).
        const classe = !t ? 'nao-identificada'
          : t.closest?.('.porta3d') ? 'efeito: porta (sorteio de decor.js)'
          : t.closest?.('svg.balanco') || t.closest?.('#mundo > div')?.querySelector?.('svg.balanco') ? 'efeito: travessia'
          : t.closest?.('.rachaduras, .riscos, .marca-parede, .marca-plano, .escrita, .gosma-fresta') ? 'efeito: aparição'
          : t.closest?.('#camada-eggs') ? 'efeito: easter egg' : 'nao-classificada'
        const d = { tipo: a.constructor.name, nome, alvo: alvo(t), pai: alvo(t?.parentElement), pseudo: a.effect.pseudoElement ?? null, duracao: ti.duration, atraso: ti.delay, classe }
        const k = JSON.stringify(d); chaves.push(k)
        const reg = detalhes.get(k) || { ...d, primeiraEm: agora, ultimaEm: agora, vezes: 0, tempoInicial: a.currentTime, tempoFinal: a.currentTime, playState: a.playState }
        reg.ultimaEm = agora; reg.vezes++; reg.tempoFinal = a.currentTime; reg.playState = a.playState
        detalhes.set(k, reg)
      }
      return { travessias: document.querySelectorAll('#mundo svg.balanco').length, rachaduras: document.querySelectorAll('#mundo .rachaduras').length,
        eggsTela: document.getElementById('camada-eggs')?.childElementCount ?? 0, finitas: chaves }
    }
    const S = window.__sp, e0 = S.execs, pose = document.getElementById('mundo').style.transform, t0 = performance.now()
    const vistos = { travessias: 0, rachaduras: 0, eggsTela: 0, finitas: new Set() }
    const juntar = f => { vistos.travessias = Math.max(vistos.travessias, f.travessias); vistos.rachaduras = Math.max(vistos.rachaduras, f.rachaduras); vistos.eggsTela = Math.max(vistos.eggsTela, f.eggsTela); f.finitas.forEach(n => vistos.finitas.add(n)) }
    juntar(efeitos())
    S.maxPendentes = S.pendentes.size
    let ambos = 0
    const iv = window.__sondaSI(() => { const a = Bau.corredor.agenda; if (a.quadroPedido && a.timer) ambos++; juntar(efeitos()) }, 100)
    setTimeout(() => {
      window.__sondaCI(iv); juntar(efeitos())
      const classes = [...detalhes.values()].map(d => d.classe)
      const contaminada = vistos.travessias > 0 || vistos.rachaduras > 0 || vistos.eggsTela > 0 || classes.some(c => c.startsWith('efeito'))
      const inconclusiva = !contaminada && classes.some(c => !c.startsWith('efeito'))
      ok({ rafS: +((S.execs - e0) / (ms / 1000)).toFixed(1), maxPendentes: S.maxPendentes, rafEtimer: ambos, mesmaPose: document.getElementById('mundo').style.transform === pose,
        janela: { ms, inicio: Math.round(t0), fim: Math.round(performance.now()) }, contaminada, inconclusiva, efeitosVistos: { ...vistos, finitas: [...vistos.finitas].length },
        animacoesFinitas: [...detalhes.values()], travessiasDisparadas: window.__travessias ? window.__travessias.length : null,
        travessias: window.__travessias || null, registrosInseridos: window.__raizes ? window.__raizes.length : null })
    }, ms)
  }), ms)
  return { ...r, esperaPortaMs }
}
// Bloqueio de isolamento (janela contaminada) é registrado à parte, antes do critério de repouso.
function conferirRepouso(r, rotulo) {
  assert.ok(!r.contaminada && !r.inconclusiva, `ISOLAMENTO: janela de repouso ${r.contaminada ? 'contaminada' : 'inconclusiva'} (${rotulo}): ${JSON.stringify({ vistos: r.efeitosVistos, animacoes: r.animacoesFinitas })}`)
  assert.ok(r.mesmaPose && r.rafS <= D.repousoRafS && r.maxPendentes <= 1 && r.rafEtimer === 0, `volta ao repouso (${rotulo}): ${JSON.stringify(r)}`)
}
// Amostra uma função da página a cada `cada` ms por até `ate` ms ou até `parar(amostra)` (no próprio navegador).
function amostrar(casa, fn, cada, ate, parar) {
  return casa.evaluate(([fn, cada, ate, parar]) => new Promise(ok => {
    const f = new Function(`return (${fn})()`), p = new Function('a', `return (${parar})(a)`)
    const t0 = performance.now(), S = window.__sp, e0 = S.execs, out = []
    const iv = window.__sondaSI(() => {
      const a = { t: Math.round(performance.now() - t0), ab: performance.now(), execs: S.execs - e0, ...f() }   // ab: relógio da página
      out.push(a)
      if (p(a) || performance.now() - t0 > ate) { window.__sondaCI(iv); ok(out) }
    }, cada)
  }), [fn.toString(), cada, ate, parar.toString()])
}
const distintos = v => new Set(v.filter(x => x !== null && x !== undefined).map(x => typeof x === 'number' ? x.toFixed(3) : String(x))).size

const browser = MOTOR === 'firefox'
  ? await firefox.launch({ channel: 'moz-firefox', executablePath: FIREFOX, headless: true, timeout: 90000 })
  : await chromium.launch({ headless: true, args: gpu })
console.log(`navegador: ${MOTOR} ${browser.version()}`)
medidas.navegador = `${MOTOR} ${browser.version()}`
let falha = null, page = null
try {
  await diag.etapa('ciclos-pausa', async () => {
    const ctx = await diag.contexto(browser, 'ciclos', { viewport: { width: 1366, height: 768 }, reducedMotion: 'no-preference' })
    await ctx.addInitScript(instrumentar)
    page = await ctx.newPage()
    const erros = []; page.on('pageerror', e => erros.push(e.message))
    await page.goto(site)
    await dispensarAvisoSeHouver(page, servidor)
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    let casa = await abrirCasa(page)
    // Preparação: sem aparições sorteadas (os easter eggs continuam: o cenário 1 usa o timer real deles);
    // posição na 1ª carta pela API existente (a entrada automática foi validada na 7A.2).
    // Fontes periódicas controladas: aparições sorteadas e o sorteio de portas de decor.js (a cada 700 ms; mesmo
    // controle de casa-agenda-browser.mjs). A decoração continua montada e visível; só deixa de abrir portas sozinha.
    await casa.evaluate(() => { Bau.aparicoes.encerrar(); window.__decorOriginal = Bau.decor.atualizar; Bau.decor.atualizar = () => {}; Bau.corredor.posicionar(Bau.corredor.alvoDe(0)) })
    const moldura = await page.locator('.casa-moldura').boundingBox()
    await page.mouse.move(moldura.x + moldura.width * 0.5, moldura.y + moldura.height * 0.55)
    const intervalosCasa1 = await casa.evaluate(() => window.__intervalos.size)
    medidas.cenarios = [...CENARIOS]
    console.log(`cenários selecionados: ${[...CENARIOS].join(', ')}`)
    // Sem o cenário 1, os eggs são encerrados já na preparação (com ele, no início da 1ª travessia).
    if (!CENARIOS.has(1)) await casa.evaluate(() => Bau.eggs.encerrar())
    const leituraR = function () {
      const el = document.querySelector('#mundo .rachaduras'), g = el?.querySelector('.racha-sangue')
      if (!el) return { existe: false }
      const r = el.getBoundingClientRect(), an = g.getAnimations().find(a => a.animationName === 'racha-pulsa')
      // Registros da 7B.5 (coordenadas LOCAIS do documento da casa, isto é, do viewport do iframe):
      const todos = document.querySelectorAll('#mundo .rachaduras'), e = Bau.corredor.estado, cx = Math.round(r.x + r.width / 2), cy = Math.round(r.y + r.height / 2)
      return { existe: true, some: el.classList.contains('some'), op: +Number(getComputedStyle(g).opacity).toFixed(3), pulsoT: an?.currentTime ?? null,
        cx, cy,
        n: todos.length, estilo: el.getAttribute('style'), parede: el.parentElement ? (el.parentElement.id || el.parentElement.className) : null,
        rect: { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), top: +r.top.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1) },
        transformEl: getComputedStyle(el).transform, opEl: getComputedStyle(el).opacity,
        viewport: [innerWidth, innerHeight], camera: { camZ: +e.camZ.toFixed(1), yaw: +e.yaw.toFixed(2), pitch: +e.pitch.toFixed(2) },
        criterioCentro: cx >= 0 && cx <= 1366 && cy >= 88 && cy <= 768,
        // Critério corrigido (7B.5): o conteúdo visível é o <svg> (no Firefox o div.rachaduras mede 0×0), e o
        // viewport é o do iframe (0..innerWidth × 0..innerHeight), sem misturar com a página principal.
        svgRect: (() => { const q = el.querySelector('svg')?.getBoundingClientRect(); return q ? { x: +q.x.toFixed(1), y: +q.y.toFixed(1), w: +q.width.toFixed(1), h: +q.height.toFixed(1) } : null })(),
        visivelLocal: (() => { const q = el.querySelector('svg')?.getBoundingClientRect(); if (!q || !(q.width > 0 && q.height > 0)) return false
          const x = q.x + q.width / 2, y = q.y + q.height / 2; return x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight })() }
    }

    if (CENARIOS.has(1)) {
    // ---------- 1. Chapeuzinho e lobo atravessando o corredor ----------
    cenario('1 Chapeuzinho e lobo no corredor')
    const sel = s => `#mundo svg.balanco use[href="#svg-${s}"]`
    // Isolamento: no instante em que a 1ª travessia surge (pelo timer real), Bau.eggs.encerrar() cancela só os
    // disparos FUTUROS (setTimeout inicial e os setInterval de 24 s e da Hachi) e os ouvintes dos eggs. Ele não
    // toca nos personagens já criados: a animação CSS, o balanço e o setTimeout de remoção de atravessar() seguem.
    const leitura = function () {
      const um = nome => {
        const use = document.querySelector(`#mundo svg.balanco use[href="#svg-${nome}"]`)
        if (!use) return null
        const svg = use.closest('svg'), anda = svg.parentElement, r = svg.getBoundingClientRect()
        const m = new DOMMatrix(getComputedStyle(anda).transform), b = new DOMMatrix(getComputedStyle(svg).transform)
        const at = anda.getAnimations().find(a => a.animationName === 'atravessar')
        return { x: +m.m41.toFixed(2), ciclo: at ? at.currentTime : null, agora: performance.now(), balY: +b.m42.toFixed(3), balT: svg.getAnimations()[0]?.currentTime ?? null,
          cx: Math.round(r.x + r.width / 2), cy: Math.round(r.y + r.height / 2), w: +r.width.toFixed(1), h: +r.height.toFixed(1), vw: innerWidth, vh: innerHeight }
      }
      return { chapeu: um('chapeuzinho'), lobo: um('lobo'), caixas: document.querySelectorAll('#mundo svg.balanco').length }
    }
    // (migração 16/12/2026) O amostrador do cenário 1 começa NA PÁGINA, no instante em que a travessia é criada
    // (mesmo MutationObserver abaixo). Antes ele só começava quando a chamada remota chegava: no Firefox headless
    // desta máquina, ~3 s depois da criação, e o lobo parado ficava com 1–2 amostras. Mesma leitura, mesmo
    // intervalo (400 ms) e mesmos critérios; só o início deixa de depender da latência do protocolo.
    const ATE_C1 = D.loboAtrasoMs + D.chapeuMs + D.limpezaMs + D.tolFimMs + 1000
    await casa.evaluate(([leituraSrc, ATE]) => {
      // Construída AGORA (durante a chamada do Playwright): dentro do observador, mais tarde, a CSP da casa
      // (sem 'unsafe-eval') recusaria o new Function.
      const lerAmostra = new Function(`return (${leituraSrc})()`)
      // Um ciclo lógico = a CAIXA externa da Chapeuzinho, filha direta de #mundo (criar() a anexa vazia; o `anda`
      // e o SVG entram depois, na mesma tarefa, e geram registros próprios que NÃO são ciclos). Cada raiz é
      // contada uma vez (WeakSet), com horário e identidade.
      const mundo = document.getElementById('mundo'), vistas = new WeakSet()
      window.__travessias = []; window.__raizes = []
      new MutationObserver(lista => {
        for (const m of lista) for (const n of m.addedNodes) {
          window.__raizes.push({ t: Math.round(performance.now()), filhoDeMundo: n.parentNode === mundo, tag: n.nodeName })
          if (n.nodeType !== 1 || n.parentNode !== mundo || vistas.has(n) || !n.querySelector('use[href="#svg-chapeuzinho"]')) continue
          vistas.add(n)
          window.__travessias.push({ t: Math.round(performance.now()), id: n.getAttribute('style') })
          if (window.__travessias.length === 1) { Bau.eggs.encerrar(); window.__eggsEncerradoEm = Math.round(performance.now()) }
          if (window.__travessias.length === 1) {
            const f = lerAmostra, t0 = performance.now(), S = window.__sp, e0 = S.execs
            window.__a1 = { out: [], fim: false }
            const iv = window.__sondaSI(() => {
              const a = { t: Math.round(performance.now() - t0), execs: S.execs - e0, ...f() }
              window.__a1.out.push(a)
              if (a.caixas === 0 || performance.now() - t0 > ATE) { window.__sondaCI(iv); window.__a1.fim = true }
            }, 400)
          }
        }
      }).observe(mundo, { childList: true, subtree: true })
    }, [leitura.toString(), ATE_C1])
    const tEspera = Date.now()
    await casa.waitForFunction(() => window.__travessias.length > 0, null, { timeout: D.inicioEggsMs + D.intervaloEggsMs + 4000, polling: 100 })
    medidas.c1 = { esperaInicioMs: Date.now() - tEspera, ...(await casa.evaluate(() => ({ travessiaEm: window.__travessias[0], eggsEncerradoEm: window.__eggsEncerradoEm }))) }
    await casa.waitForFunction(() => window.__a1?.fim, null, { timeout: ATE_C1 + 15000, polling: 250 })
    const a1 = await casa.evaluate(() => window.__a1.out)
    await page.screenshot({ path: join(diag.pasta, 'c1-fim.png') }).catch(() => {})
    const ch = a1.map(a => a.chapeu).filter(Boolean), lo = a1.map(a => a.lobo).filter(Boolean)
    const fim1 = a1.at(-1)
    // Marcos do lobo, no relógio real do ciclo (currentTime da animação `atravessar`, que começa na criação):
    // criação (junto da Chapeuzinho), início do deslocamento (translateX sai de -200 px) e remoção.
    const inicioCiclo = ch[0].agora - ch[0].ciclo                       // instante da criação, no relógio da página
    const parado = lo.filter(l => l.x <= D.xInicial + D.tolXpx), andando = lo.filter(l => l.x > D.xInicial + D.tolXpx)
    const lobo = { criadoComChapeu: !!a1[0].lobo, criadoCicloMs: lo[0] ? Math.round(lo[0].agora - inicioCiclo) : null,
      paradoAmostras: parado.length, paradoAteCicloMs: parado.length ? Math.round(parado.at(-1).ciclo) : null,
      paradoForaDoInicio: lo.filter(l => l.ciclo < D.loboAtrasoMs - D.tolRelogioMs && l.x > D.xInicial + D.tolXpx).length,
      inicioDeslocCicloMs: andando.length ? Math.round(andando[0].ciclo) : null,
      inicioDeslocRealMs: andando.length ? Math.round(andando[0].agora - inicioCiclo) : null,
      removidoAteRealMs: Math.round(fim1.t - a1[0].t + (a1[0].lobo ? a1[0].lobo.ciclo : 0)) }
    medidas.c1 = { ...medidas.c1, amostras: a1.length, chapeuX: [ch[0]?.x, ch.at(-1)?.x], loboX: [lo[0]?.x, lo.at(-1)?.x], lobo, balancoValores: distintos(ch.map(c => c.balY)), balancoTempo: [ch[0]?.balT, ch.at(-1)?.balT],
      // Critério corrigido (7B.6): caixa do <svg> com tamanho > 0 e centro dentro do viewport do próprio iframe;
      // o critério antigo (y 88–768 sobre coordenadas locais) fica só registrado.
      visivel: ch.some(c => c.w > 0 && c.h > 0 && c.cx >= 0 && c.cx <= c.vw && c.cy >= 0 && c.cy <= c.vh),
      visivelCriterioAntigo: ch.some(c => c.cx >= 0 && c.cx <= 1366 && c.cy >= 88 && c.cy <= 768), fimMs: fim1.t, callbacksDurante: fim1.execs,
      callbacksPorS: +(fim1.execs / (fim1.t / 1000)).toFixed(1) }
    assert.ok(ch.length >= 3 && ch.at(-1).x > ch[0].x + 300, `Chapeuzinho anda (${JSON.stringify(medidas.c1.chapeuX)})`)
    assert.ok(lo.length >= 3 && lo.at(-1).x > lo[0].x + 300, `lobo anda (${JSON.stringify(medidas.c1.loboX)})`)
    assert.ok(lobo.criadoComChapeu, 'lobo criado junto da Chapeuzinho (esperado pelo código)')
    assert.ok(lobo.paradoAmostras >= 3 && lobo.paradoForaDoInicio === 0, `lobo parado em -200 px durante o atraso (${JSON.stringify(lobo)})`)
    assert.ok(lobo.inicioDeslocCicloMs !== null && lobo.inicioDeslocCicloMs >= D.loboAtrasoMs - D.tolRelogioMs && lobo.paradoAteCicloMs <= D.loboAtrasoMs + D.tolRelogioMs,
      `deslocamento do lobo começa no fim do atraso de 4,5 s do ciclo (${JSON.stringify(lobo)})`)
    assert.ok(lobo.inicioDeslocRealMs <= D.loboAtrasoMs + D.tolInicioLoboMs, `1º registro do lobo andando a tempo (${lobo.inicioDeslocRealMs} ms do início do ciclo)`)
    assert.ok(medidas.c1.balancoValores >= 3 && ch.at(-1).balT > ch[0].balT + 1000, `balanço de 0,5 s avança pelo laço da casa (${medidas.c1.balancoValores} valores, ${JSON.stringify(medidas.c1.balancoTempo)})`)
    assert.ok(medidas.c1.visivel, 'Chapeuzinho passa dentro da área visível')
    assert.equal(fim1.caixas, 0, `travessia limpa (${fim1.caixas} restantes)`)
    assert.ok(lobo.removidoAteRealMs <= D.loboAtrasoMs + D.chapeuMs + D.limpezaMs + D.tolFimMs, `limpeza no prazo (${lobo.removidoAteRealMs} ms do início do ciclo)`)
    const r1 = await repouso(casa)
    medidas.c1.repouso = r1
    if (CALIBRAR) { console.log('calibração: dados do repouso coletados; cenário NÃO aprovado'); cenarioAtual = null; await diag.fechar(ctx); return }
    assert.equal(r1.travessiasDisparadas, 1, `um único ciclo disparado (${r1.travessiasDisparadas})`)
    conferirRepouso(r1, 'depois da travessia')
    ok(`travessia pelo timer real (início após ${medidas.c1.esperaInicioMs} ms de espera): Chapeuzinho ${medidas.c1.chapeuX.join('→')} px, lobo criado junto e parado em −200 px até ${lobo.paradoAteCicloMs} ms do ciclo, andando a partir de ${lobo.inicioDeslocCicloMs} ms, balanço com ${medidas.c1.balancoValores} valores; limpa até ${lobo.removidoAteRealMs} ms do ciclo; ${medidas.c1.callbacksPorS} callbacks/s durante; repouso ${r1.rafS} callbacks/s`)

    }
    // Os eggs já foram encerrados no início da 1ª travessia; aparições sorteadas seguem desligadas.

    if (CENARIOS.has(2)) {
    // ---------- 2. Ciclo curto: rachaduras (pulso de 0,85 s) ----------
    cenario('2 rachaduras: pulso de 0,85 s')
    await page.mouse.move(moldura.x + moldura.width * 0.25, moldura.y + moldura.height * 0.45)   // olha a parede esquerda
    // Preparação (7B.6): no Firefox headless o olhar converge em ~21 callbacks (kc 0,294 com dt = 80 ms; erro de
    // ~23,7° até 0,02°) a ~2 callbacks/s, intervalo de até ~1 s medido → até ~22 s. Só esta espera de preparação,
    // só no Firefox, vai a 30 s (sonda em tests/artifacts/cpu-casa/tarefa7b6/sonda/). As demais seguem 15 s.
    await repouso(casa, 1000, MOTOR === 'firefox' ? PREPARO_FIREFOX_MS : 15000)
    // (migração 16/12/2026) O instante do gatilho é gravado NA PÁGINA, e os tempos do cenário 2 contam a partir
    // dele: no Firefox headless o amostrador remoto chegava ~1,1 s depois, e "some aos ~11 s" era lido como ~9,9 s.
    await casa.evaluate(() => { window.__tGatilho = performance.now(); Bau.aparicoes.rachaduras() })
    const tGatilho = await casa.evaluate(() => window.__tGatilho)
    const promA2 = amostrar(casa, leituraR, 400, D.rachaFimMs + D.tolFimMs, a => !a.existe)
    // Captura enquanto o efeito existe: depois do início do pulso (3,2 s) e antes de .some (11 s).
    await page.waitForTimeout(6500)
    const tCaptura = Math.round(await casa.evaluate(() => performance.now()) - tGatilho)
    const durante = await casa.evaluate(leituraR)
    await page.screenshot({ path: join(diag.pasta, 'c2-durante.png') }).catch(() => {})
    const a2 = await promA2
    for (const a of a2) { a.tAmostrador = a.t; a.t = Math.round(a.ab - tGatilho) }
    await page.screenshot({ path: join(diag.pasta, 'c2-fim.png') }).catch(() => {})
    medidas.c2geo = { criterio: 'centro do getBoundingClientRect do <svg> das rachaduras, com largura e altura > 0, dentro do viewport do iframe (0..innerWidth × 0..innerHeight); o critério antigo (centro do div em x 0–1366, y 88–768) segue registrado em criterioCentro',
      moldura: await page.locator('.casa-moldura').boundingBox().catch(() => null), captura: { msDesdeGatilho: tCaptura, arquivo: 'c2-durante.png', leitura: durante }, brutas: a2 }
    const pulso = a2.filter(a => a.existe && !a.some && a.t >= D.rachaAtrasoMs + 200)
    const fim2 = a2.at(-1)
    medidas.c2 = { amostras: a2.length, opacidades: distintos(pulso.map(a => a.op)), faixa: [Math.min(...pulso.map(a => a.op)), Math.max(...pulso.map(a => a.op))],
      pulsoT: [pulso[0]?.pulsoT, pulso.at(-1)?.pulsoT], someMs: a2.find(a => a.some)?.t ?? null, fimMs: fim2.t,
      visivel: a2.some(a => a.existe && a.visivelLocal), callbacksPorS: +(fim2.execs / (fim2.tAmostrador / 1000)).toFixed(1), atrasoDoAmostradorMs: a2[0] ? a2[0].t - a2[0].tAmostrador : null }
    assert.ok(medidas.c2.visivel, 'rachaduras dentro da área visível')
    assert.ok(medidas.c2.opacidades >= 3 && medidas.c2.faixa[1] - medidas.c2.faixa[0] > 0.2, `pulso progride (${JSON.stringify(medidas.c2)})`)
    assert.ok(pulso.at(-1).pulsoT > pulso[0].pulsoT + 3 * D.rachaCicloMs, `relógio do pulso avança (${JSON.stringify(medidas.c2.pulsoT)})`)
    assert.ok(medidas.c2.someMs >= D.rachaSomeMs - 500 && medidas.c2.someMs <= D.rachaSomeMs + D.tolFimMs, `começa a sumir aos ~11 s (${medidas.c2.someMs})`)
    assert.ok(!fim2.existe && fim2.t <= D.rachaFimMs + D.tolFimMs, `removida no prazo (${fim2.t} ms)`)
    const r2 = await repouso(casa)
    medidas.c2.repouso = r2
    conferirRepouso(r2, 'depois das rachaduras')
    ok(`rachaduras: pulso de 0,85 s com ${medidas.c2.opacidades} opacidades (${medidas.c2.faixa.join('–')}), some aos ${medidas.c2.someMs} ms e sai aos ${fim2.t} ms; ${medidas.c2.callbacksPorS} callbacks/s durante; repouso ${r2.rafS} callbacks/s`)

    }
    if (CENARIOS.has(3)) {
    // ---------- 3. Pausa pelo site: Álbum e Fechar com efeito em andamento ----------
    cenario('3 pausa pelo site (Álbum e Fechar)')
    await casa.evaluate(() => Bau.aparicoes.rachaduras())
    const andamento = await amostrar(casa, leituraR, 400, 4600, () => false)
    const emCurso = andamento.filter(a => a.existe && a.t >= D.rachaAtrasoMs + 200)
    assert.ok(distintos(emCurso.map(a => a.op)) >= 2, `efeito em andamento antes do Álbum (${JSON.stringify(emCurso.map(a => a.op))})`)
    const antes = await casa.evaluate(() => ({ camZ: Bau.corredor.estado.camZ, i: Bau.corredor.estado.i, alvoZ: Bau.corredor.estado.alvoZ }))
    const casaVelha = casa
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio').waitFor()
    const sob = { molduras: await page.locator('.casa-moldura').count(), quadroDestacado: casaVelha.isDetached(),
      quadrosCasa: page.frames().filter(f => /\/casa\/index\.html/.test(f.url())).length }
    await page.waitForTimeout(2000)
    sob.depois2s = { molduras: await page.locator('.casa-moldura').count(), quadrosCasa: page.frames().filter(f => /\/casa\/index\.html/.test(f.url())).length }
    assert.ok(sob.molduras === 0 && sob.quadroDestacado && sob.quadrosCasa === 0 && sob.depois2s.molduras === 0, `sob o Álbum a casa é desmontada: ${JSON.stringify(sob)}`)
    await page.locator('.grimorio-fechar').click()
    casa = await abrirCasa(page)
    const volta = await casa.evaluate(() => ({ camZ: Bau.corredor.estado.camZ, i: Bau.corredor.estado.i, dentro: Bau.corredor.estado.dentro, url: location.search,
      rachaduras: document.querySelectorAll('#mundo .rachaduras').length, intervalos: window.__intervalos.size }))
    const unico = { molduras: await page.locator('.casa-moldura').count(), quadrosCasa: page.frames().filter(f => /\/casa\/index\.html/.test(f.url())).length }
    await casa.evaluate(() => { Bau.aparicoes.encerrar(); Bau.eggs.encerrar(); Bau.decor.atualizar = () => {} })
    // Abertura pontual da interface na casa recriada: #palco, transition `transform` de 3,2 s quando o body nasce
    // `dentro`/`abrindo` (estilo.css:702-703: fora disso, translateX(15vw)). Espera o término natural pelo estado
    // da própria transição (finished/transitionend; transitioncancel = cancelada), até 6 s, e confere o estado
    // final (transform identidade). Só esta transição de #palco; nada é forçado.
    const palco = await casa.evaluate(limite => new Promise(ok => {
      const el = document.getElementById('palco'), t0 = performance.now()
      const trans = () => el.getAnimations().filter(a => a.transitionProperty === 'transform')
      const final = () => { const m = new DOMMatrix(getComputedStyle(el).transform); return { transform: getComputedStyle(el).transform, identidade: m.isIdentity } }
      const corpo = document.body.className
      const lista = trans().map(a => ({ playState: a.playState, currentTime: a.currentTime, duracao: a.effect.getTiming().duration }))
      if (!lista.some(a => a.playState === 'running')) { ok({ resultado: 'ja-terminada', esperaMs: 0, corpo, transicoes: lista, ...final() }); return }
      let feito = false
      const fim = resultado => { if (feito) return; feito = true; el.removeEventListener('transitionend', fimEv); el.removeEventListener('transitioncancel', cancEv)
        ok({ resultado, esperaMs: Math.round(performance.now() - t0), corpo, transicoes: lista, depois: trans().map(a => a.playState), ...final() }) }
      const fimEv = e => { if (e.target === el && e.propertyName === 'transform') fim('terminou') }
      const cancEv = e => { if (e.target === el && e.propertyName === 'transform') fim('cancelada') }
      el.addEventListener('transitionend', fimEv); el.addEventListener('transitioncancel', cancEv)
      Promise.all(trans().map(a => a.finished)).then(() => fim('terminou'), () => fim('cancelada'))
      setTimeout(() => fim('limite'), limite)
    }), PALCO_LIMITE_MS)
    medidas.c3palco = { classe: 'interface: abertura pontual do palco (#palco transform 3,2 s)', limiteMs: PALCO_LIMITE_MS, ...palco }
    console.log(`  abertura do palco: ${palco.resultado} em ${palco.esperaMs} ms; transform final ${palco.transform}`)
    assert.ok((palco.resultado === 'terminou' || palco.resultado === 'ja-terminada') && palco.identidade,
      `abertura do palco não terminou naturalmente no limite de ${PALCO_LIMITE_MS} ms: ${JSON.stringify(palco)}`)
    const r3 = await repouso(casa)
    medidas.c3 = { antes, sob, volta, unico, intervalosCasa1, repouso: r3, deltaZ: +Math.abs(volta.camZ - antes.alvoZ).toFixed(2) }
    assert.ok(unico.molduras === 1 && unico.quadrosCasa === 1, `uma única casa na volta: ${JSON.stringify(unico)}`)
    assert.ok(volta.dentro && volta.i === antes.i && medidas.c3.deltaZ <= D.posicaoPx, `posição retomada (${JSON.stringify({ antes, volta })})`)
    assert.equal(volta.rachaduras, 0, 'o efeito em andamento não é guardado (contrato: só a posição)')
    assert.equal(volta.intervalos, intervalosCasa1, `mesmos intervalos da 1ª abertura (${volta.intervalos} × ${intervalosCasa1})`)
    conferirRepouso(r3, 'casa recriada depois do Álbum')
    assert.deepEqual(erros, [], `sem erros de página: ${erros.join(' | ')}`)
    ok(`Álbum desmonta a casa (iframe removido, quadro antigo destacado); Fechar recria uma única casa na carta ${volta.i} (Δz ${medidas.c3.deltaZ} px), sem o efeito antigo; ${volta.intervalos} intervalos como na 1ª abertura; repouso ${r3.rafS} callbacks/s, ≤ 1 rAF pendente, sem rAF+timer`)
    }
    if (cenarioAtual) console.log(`  [${new Date().toISOString()}] fim: ${cenarioAtual}`); cenarioAtual = null
    await diag.fechar(ctx)
  })
} catch (erro) {
  falha = erro
  if (cenarioAtual) console.log(`  [${new Date().toISOString()}] FALHOU: ${cenarioAtual}`)
  try {
    const estado = await casaAtual?.evaluate(() => { const C = Bau.corredor, e = C.estado
      return { camZ: e.camZ, alvoZ: e.alvoZ, i: e.i, auto: e.auto ? { ...e.auto } : null, dentro: e.dentro, agenda: C.agenda, pausado: !!Bau.pausado,
        livre: Bau.livre(), oculta: document.hidden, visibilidade: document.visibilityState, balancos: document.querySelectorAll('#mundo svg.balanco').length,
        rachaduras: document.querySelectorAll('#mundo .rachaduras').length } })
    if (estado) writeFileSync(join(diag.pasta, 'estado-casa-na-falha.json'), JSON.stringify({ cenario: cenarioAtual, ...estado }, null, 2))
  } catch (e) { diag.log(`aviso: estado da casa não lido: ${e.message}`) }
}
try { writeFileSync(join(diag.pasta, 'medidas.json'), JSON.stringify(medidas, null, 2)) } catch { /* pasta */ }
await diag.finalizar(falha)
await browser.close().catch(() => {})
await servidor.fechar()
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(CALIBRAR ? `\ncalibração encerrada (${MOTOR}); nada aprovado. Registro: ${diag.pasta}` : `\n${results.length} cenários passaram (${MOTOR}; selecionados: ${[...CENARIOS].join(', ')}). Registro: ${diag.pasta}`)
