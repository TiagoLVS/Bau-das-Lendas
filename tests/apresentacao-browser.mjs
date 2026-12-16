// Modo de apresentação em Chromium, contra o BUILD (dist-apresentacao/), com API e banco desligados:
//  - aviso inicial (diálogo modal): aparece ao abrir, atualizar e em outra aba; botão e Escape fecham;
//    não volta ao navegar; não liga câmera nem sorteia; nada fica guardado no navegador;
//  - todas as chamadas /api são bloqueadas e contadas (devem ser zero), com um cookie de "conta real" presente;
//  - câmera injetada (getUserMedia → canvas) mostrando o PNG impresso de IMPRESSAO/ e outros QRs;
//  - vários baús sem conta nem limite diário; uma carta por toque válido; Novo baú com o QR enquadrado;
//  - coleção preservada entre Câmera, Álbum, Início e casa; outra aba / atualizar / reabrir = vazia;
//  - nenhum progresso em localStorage, sessionStorage, IndexedDB, Cache Storage, cookies ou service worker;
//  - Reiniciar apresentação (com confirmação; durante a animação; mensagens atrasadas descartadas);
//  - coleção completa sem repetidas; câmera negada, ausente, erro de recurso e saída da tela.
// Diagnóstico (tests/diagnostico.mjs): etapas, erros, rede, trace e capturas em
// tests/artifacts/diagnostico/apresentacao/<execução>/; fila com as outras suítes de navegador.
// Câmera injetada NÃO substitui o teste num aparelho físico (roteiro em docs/MODO-APRESENTACAO.md).
// Uso: npm run build:apresentacao && npm run test:apresentacao
//      (ou BAU_TEST_ORIGIN_APRESENTACAO=http://localhost:5176 para usar um servidor já aberto;
//       BAU_TEST_RODADA=2 identifica a rodada; BAU_TEST_FALHA_CONTROLADA=<etapa> confere a coleta de evidências)
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gerarPng, matrizDoQr } from '../scripts/gerar-qr-apresentacao.mjs'
import { criarDiagnostico } from './diagnostico.mjs'

const PORTA_TESTE = Number(process.env.BAU_TEST_PORTA_APRESENTACAO || 5186)
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
const results = []
const ok = message => { results.push(message); console.log('ok -', message) }
const raridades = JSON.parse(readFileSync('public/raridades.json', 'utf8'))
const TITULO_AVISO = 'Modo de testes do Baú das Lendas'

// ------------------------------------------------------------------ servidor do build e diagnóstico
let origin = process.env.BAU_TEST_ORIGIN_APRESENTACAO
const servidorProprio = !origin
if (servidorProprio && !existsSync('dist-apresentacao/index.html')) { console.error('Compile antes: npm run build:apresentacao'); process.exit(1) }
origin ||= `http://localhost:${PORTA_TESTE}`
const build = existsSync('dist-apresentacao/index.html') ? {
  pasta: 'dist-apresentacao', compilado: statSync('dist-apresentacao/index.html').mtime.toISOString(),
  pacotes: readdirSync('dist-apresentacao/assets').filter(a => a.endsWith('.js')).sort(),
} : null
const diag = await criarDiagnostico({ suite: 'apresentacao', origem: origin, build,
  navegador: { motor: 'chromium', headless: true, args: gpu, movimentoReduzido: 'reduce (exceto o cenário de reinício)', viewport: '1280×800 (+ 390×844, 320×568, 360×640)' } })
const shots = process.env.BAU_TEST_SHOTS || join(diag.pasta, 'capturas')
mkdirSync(shots, { recursive: true })

let servidor = null
if (servidorProprio) {
  servidor = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--mode', 'apresentacao', '--port', String(PORTA_TESTE), '--strictPort'],
    { stdio: ['ignore', 'pipe', 'pipe'] })
  let saida = ''
  servidor.stdout.on('data', d => { saida += d }); servidor.stderr.on('data', d => { saida += d })
  for (let i = 0; ; i++) {
    try { if ((await fetch(origin)).ok) break } catch { /* subindo */ }
    if (i > 100 || servidor.exitCode !== null) { console.error(saida); await diag.finalizar(Error('servidor do build não subiu')); process.exit(1) }
    await new Promise(r => setTimeout(r, 100))
  }
}

// ------------------------------------------------------------------ QRs mostrados pela câmera injetada
const dataUrl = buffer => `data:image/png;base64,${buffer.toString('base64')}`
const QRS = {
  // o arquivo impresso; sem a pasta IMPRESSAO/ (fora da new-implements), o mesmo QR gerado em memória (16/12/2026)
  apresentacao: dataUrl(existsSync('IMPRESSAO/QR-APRESENTACAO.png') ? readFileSync('IMPRESSAO/QR-APRESENTACAO.png') : gerarPng(matrizDoQr())),
  teste: dataUrl(gerarPng(matrizDoQr(`${origin}/ra.html#teste-leitura`))),
  conta: dataUrl(gerarPng(matrizDoQr(`${origin}/ra.html#bau=CodigoDeUmaContaQualquer1`))),
  desconhecido: dataUrl(gerarPng(matrizDoQr('https://example.com/nao-e-do-bau'))),
}
const INDICE = { apresentacao: 0, teste: 1, conta: 2, desconhecido: 3 }

// Em TODOS os frames: auditoria de armazenamento e câmera injetada (canvas com um dos QRs).
function instrumentar({ qrs, erro }) {
  window.__escritas = []
  const anotar = tipo => window.__escritas.push(tipo)
  const setItem = Storage.prototype.setItem
  Storage.prototype.setItem = function (...args) { anotar(this === window.localStorage ? 'localStorage' : 'sessionStorage'); return setItem.apply(this, args) }
  if (window.indexedDB) { const abrir = indexedDB.open.bind(indexedDB); indexedDB.open = (...a) => { anotar('indexedDB'); return abrir(...a) } }
  if (window.caches) { const abrir = caches.open.bind(caches); caches.open = (...a) => { anotar('caches'); return abrir(...a) } }
  const cookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')
  Object.defineProperty(document, 'cookie', { configurable: true, get() { return cookie.get.call(document) }, set(v) { anotar('cookie'); cookie.set.call(document, v) } })
  if (navigator.serviceWorker) { const r = navigator.serviceWorker.register.bind(navigator.serviceWorker); navigator.serviceWorker.register = (...a) => { anotar('serviceWorker'); return r(...a) } }

  const imagens = qrs.map(src => { const image = new Image(); image.src = src; return image })
  window.__camera = { pedidos: 0, streams: [], mostrar: true, atual: 0, mostrarQr(i) { this.atual = i } }
  if (!navigator.mediaDevices) return
  navigator.mediaDevices.getUserMedia = async constraints => {
    window.__camera.pedidos++
    if (constraints?.audio) throw Error('áudio não deveria ser pedido')
    if (erro) { const e = Error(erro); e.name = erro; throw e }
    await Promise.all(imagens.map(image => image.decode()))
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720
    const ctx = canvas.getContext('2d')
    const pintar = () => {
      ctx.fillStyle = '#8a8a8a'; ctx.fillRect(0, 0, 1280, 720)
      if (window.__camera.mostrar) { ctx.imageSmoothingEnabled = false; ctx.drawImage(imagens[window.__camera.atual], 390, 110, 500, 500) }
    }
    pintar(); setInterval(pintar, 66)
    const stream = canvas.captureStream(15); window.__camera.streams.push(stream)
    return stream
  }
}

const browser = await chromium.launch({ headless: true, args: gpu })
const apiPedidos = []
// Linha do tempo de diagnóstico (etapa 10.4), só no quadro principal e só nesta suíte: eventos de
// ponteiro/clique (alvo), ouvintes instalados/removidos na carta do Álbum, textos do contador do Álbum,
// da face exibida e do progresso no topo, e o aparecimento do Álbum. Fica em window.__linha e vai
// para o execucao.log do diagnóstico ao fim das etapas que dependem dela.
function linhaDoTempo() {
  if (window.top !== window) return
  const t0 = performance.now(), L = window.__linha = []
  const rec = (tipo, dados = {}) => { if (L.length < 4000) L.push({ t: Math.round(performance.now() - t0), tipo, ...dados }) }
  window.__marcarLinha = rotulo => rec('marca', { rotulo })
  const nome = el => !el || el.nodeType !== 1 ? String(el?.nodeName || el)
    : (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : el.tagName.toLowerCase())
  const add = EventTarget.prototype.addEventListener
  EventTarget.prototype.addEventListener = function (tipo, fn, opcoes) {
    if ((tipo === 'pointerdown' || tipo === 'click') && this.nodeType === 1 && /inspecao|carta-inclina/.test(this.className || '')) {
      rec('ouvinte+', { evento: tipo, el: nome(this) })
      opcoes?.signal?.addEventListener?.('abort', () => rec('ouvinte-', { evento: tipo, el: nome(this) }))
    }
    return add.call(this, tipo, fn, opcoes)
  }
  for (const ev of ['pointerdown', 'pointerup', 'click']) add.call(document, ev, e => rec(ev, { alvo: nome(e.target), x: Math.round(e.clientX), y: Math.round(e.clientY), selecao: String(getSelection() || '').length }), true)
  const ultimo = {}
  const olhar = (chave, sel, f = el => el.textContent.trim().replace(/\s+/g, ' ')) => {
    const el = document.querySelector(sel), v = el ? f(el) : null
    if (v !== ultimo[chave]) { ultimo[chave] = v; rec(chave, { valor: v }) }
  }
  const observar = () => {
    olhar('album', '.grimorio', () => 'montado')
    olhar('contador', '.grimorio-progresso strong')
    olhar('desbloqueadas', '.grimorio', el => el.querySelectorAll('.posicao.revelada').length)
    olhar('face', '.inspecao-topo small')
    olhar('topo', '.selo-apresentacao', el => /(\d+)\/60/.exec(el.textContent)?.[1] ?? el.textContent.slice(0, 40))
  }
  new MutationObserver(observar).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] })
}
async function registrarLinha(page, rotulo) {
  try {
    const linha = await page.evaluate(() => (window.__linha || []).splice(0))
    diag.log(`linha do tempo (${rotulo}): ${JSON.stringify(linha)}`)
  } catch (e) { diag.log(`linha do tempo (${rotulo}) indisponível: ${e.message}`) }
}
const marcar = (page, rotulo) => page.evaluate(r => window.__marcarLinha?.(r), rotulo).catch(() => {})
// Eventos da linha do tempo desde o início da etapa atual (ainda não descarregados).
const eventos = (page, tipo) => page.evaluate(t => (window.__linha || []).filter(e => !t || e.tipo === t), tipo)

// Etapa com linha do tempo: marca o início e descarrega a linha no log ao fim (inclusive na falha).
const etapaComLinha = (page, nome, fn) => diag.etapa(nome, async () => {
  await marcar(page, `início: ${nome}`)
  try { return await fn() } finally { await registrarLinha(page, nome) }
})

async function novoContexto(nome, { erro = null, movimento = 'reduce', viewport = { width: 1280, height: 800 }, ...extra } = {}) {
  const context = await diag.contexto(browser, nome, { viewport, reducedMotion: movimento, ...extra })
  // Cookie de uma conta real no navegador: a apresentação não pode consultá-la nem alterá-la.
  await context.addCookies([{ name: 'bau_session', value: 'cookie-de-uma-conta-real', domain: 'localhost', path: '/api', httpOnly: true, sameSite: 'Lax' }])
  context.on('request', pedido => { if (/^\/api(\/|$)/.test(new URL(pedido.url()).pathname)) apiPedidos.push(pedido.url()) })   // /api.js é só o módulo estático
  await context.route('**/api/**', route => route.abort())
  await context.addInitScript(instrumentar, { qrs: Object.values(QRS), erro })
  await context.addInitScript(linhaDoTempo)
  return context
}

// ------------------------------------------------------------------ ajudantes
const verifica = d => diag.verificacao(d)
const acao = d => diag.acao(d)
const cartasNoTopo = async page => Number(/Progresso temporário · (\d+)\/60/.exec(await page.locator('.selo-apresentacao').textContent())?.[1])
const aviso = page => page.getByRole('dialog', { name: TITULO_AVISO })
const proximoQuadro = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
// Dispensa o aviso inicial de verdade (botão ou Escape) e confere que ele saiu.
async function dispensarAviso(page, via = 'botao') {
  acao(`dispensar o aviso (${via})`)
  await aviso(page).waitFor()
  if (via === 'botao') await aviso(page).getByRole('button', { name: 'Entendi, continuar' }).click()
  else await page.keyboard.press('Escape')
  await aviso(page).waitFor({ state: 'detached' })
}
async function abrirApresentacao(page, caminho = '/') {
  acao(`abrir ${caminho}`)
  await page.goto(`${origin}${caminho}`)
  await dispensarAviso(page)
  await page.locator('.selo-apresentacao').waitFor()
}
// Quadro do iframe da câmera desta página (o do próprio elemento, nunca um quadro antigo).
async function quadroCamera(page) {
  const iframe = page.locator('iframe.camera-moldura')
  await iframe.waitFor()
  const frame = await (await iframe.elementHandle()).contentFrame()
  if (!frame) throw Error('iframe da câmera sem documento')
  await frame.waitForURL(/\/ra-apresentacao\.html$/)
  await frame.waitForFunction(() => Number(document.documentElement.dataset.rodada) > 0)
  return frame
}
const menu = page => page.getByRole('navigation', { name: 'Principal' })
async function abrirCamera(page) {
  acao('menu → Câmera')
  await menu(page).getByRole('button', { name: 'Câmera' }).click()
  return quadroCamera(page)
}
async function iniciarCamera(frame) {
  acao('INICIAR CÂMERA')
  await frame.locator('#start').click()
  await frame.waitForFunction(() => document.documentElement.dataset.camera === 'ativa' && document.documentElement.dataset.leitura === 'ativa', null, { timeout: 20000 })
}
const status = frame => frame.locator('#status').innerText()
async function abrirUmBau(frame) {
  acao('ABRIR BAÚ')
  await frame.locator('#openChest').waitFor({ state: 'visible', timeout: 15000 })
  await frame.locator('#openChest').click()
  await frame.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 15000 })
  return frame.locator('#cardStage .carta2-titulo').textContent()
}
// Ida e volta de mensagem câmera → página → câmera. As mensagens chegam em ordem: quando a
// resposta volta, tudo o que a câmera enviou antes já foi tratado pela página (sem pausa fixa).
const sincronizar = frame => frame.evaluate(() => new Promise(resolve => {
  const h = ev => { if (ev.source === parent && ev.data?.tipo === 'estado') { removeEventListener('message', h); resolve() } }
  addEventListener('message', h)
  parent.postMessage({ bau: true, tipo: 'camera-pronta' }, location.origin)
}))
const guardarTrilhas = frame => frame.evaluate(() => {
  window.top.__trilhas = [...(window.top.__trilhas || []), ...window.__camera.streams.flatMap(s => s.getTracks())]
})
const trilhasEncerradas = page => page.waitForFunction(() => (window.__trilhas || []).length > 0 && window.__trilhas.every(t => t.readyState === 'ended'), null, { timeout: 5000 })
async function armazenamento(alvo) {
  return alvo.evaluate(async () => ({
    local: localStorage.length, sessao: sessionStorage.length,
    idb: (await indexedDB.databases?.())?.length ?? 0, caches: (await caches.keys()).length,
    escritas: window.__escritas, sw: (await navigator.serviceWorker?.getRegistrations?.())?.length ?? 0,
  }))
}
const VAZIO = { local: 0, sessao: 0, idb: 0, caches: 0, escritas: [], sw: 0 }
// Carta de duas faces (etapa 13): 1 = Frente, 2 = Verso (indicador "Registro NNN · Frente/Verso").
const faceAlbum = async page => ({ Frente: 1, Verso: 2 })[/(Frente|Verso)\s*$/.exec(await page.locator('.inspecao-topo small').textContent())?.[1]]
const intersecta = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
// Registra as mudanças de data-brilho na câmera (aceso/apagado) a partir de agora.
const gravarBrilho = frame => frame.evaluate(() => {
  window.__brilhos = []
  window.__obsBrilho?.disconnect()
  window.__obsBrilho = new MutationObserver(() => window.__brilhos.push(document.documentElement.dataset.brilho))
  window.__obsBrilho.observe(document.documentElement, { attributes: true, attributeFilter: ['data-brilho'] })
})
const brilhos = frame => frame.evaluate(() => window.__brilhos)
// Entrada: lanternas presas às paredes, camada ritual estática e nada cobrindo texto ou controles.
async function conferirEntrada(page, rotulo, retrato) {
  const r = await page.evaluate(() => {
    const q = document.querySelector('.entrada-quadro').getBoundingClientRect()
    const cena = document.querySelector('.entrada-cena')
    const lanternas = [...document.querySelectorAll('.entrada-cena .lanterna')].map(el => {
      const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2
      const sob = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, cx)), Math.min(innerHeight - 1, Math.max(0, cy)))
      return { b: b.toJSON(), rx: (cx - q.left) / q.width, ry: (cy - q.top) / q.height, chama: Boolean(el.querySelector('.vela-chama')), clicavel: Boolean(sob?.closest('.entrada-cena')) }
    })
    const textos = [...document.querySelectorAll('.limiar .rotulo, .limiar h1, .limiar-texto, .limiar .botao-entrar, .limiar-camera, .menu')]
      .filter(e => getComputedStyle(e).display !== 'none').map(e => ({ nome: e.className || e.tagName, b: e.getBoundingClientRect().toJSON() }))
    const infinitas = document.getAnimations().filter(a => a.effect?.getTiming().iterations === Infinity && a.playState === 'running')
    return { lanternas, textos, fundo: getComputedStyle(document.querySelector('.entrada-quadro')).backgroundImage,
      pe: getComputedStyle(cena).pointerEvents, oculto: cena.getAttribute('aria-hidden'), focaveis: cena.querySelectorAll('a,button,[tabindex]').length,
      outras: infinitas.filter(a => !a.effect.target?.classList?.contains('vela-chama')).length, vw: innerWidth, vh: innerHeight, rolagem: document.documentElement.scrollWidth }
  })
  assert.equal(r.lanternas.length, 2, rotulo)
  assert.ok(r.lanternas.every(l => l.chama), `${rotulo}: chama em cada lanterna`)
  assert.match(r.fundo, retrato ? /ritual-retrato\.svg/ : /ritual-paisagem\.svg/, `${rotulo}: camada ritual`)
  assert.deepEqual([r.pe, r.oculto, r.focaveis, r.outras], ['none', 'true', 0, 0], `${rotulo}: decorativo, sem foco e sem outras animações`)
  assert.ok(r.rolagem <= r.vw, `${rotulo}: sem rolagem lateral`)
  for (const [i, l] of r.lanternas.entries()) {
    assert.ok(l.b.left >= -2 && l.b.right <= r.vw + 2 && l.b.top >= 0 && l.b.bottom <= r.vh, `${rotulo}: lanterna ${i} fora da tela ${JSON.stringify(l.b)}`)
    assert.equal(l.clicavel, false, `${rotulo}: lanterna não recebe clique`)
    for (const t of r.textos) assert.ok(!intersecta(l.b, t.b), `${rotulo}: lanterna ${i} cobre ${t.nome}`)
    // Presa à parede da imagem: paredes laterais (paisagem) ou parede do fundo ao lado do portal (retrato).
    if (retrato) assert.ok((l.rx < 0.105 || l.rx > 0.895) && l.ry > 0.24 && l.ry < 0.62, `${rotulo}: lanterna ${i} fora da parede do fundo ${l.rx.toFixed(3)},${l.ry.toFixed(3)}`)
    else assert.ok(((l.rx > 0.12 && l.rx < 0.23) || (l.rx > 0.77 && l.rx < 0.88)) && l.ry > 0.15 && l.ry < 0.65, `${rotulo}: lanterna ${i} fora da parede ${l.rx.toFixed(3)},${l.ry.toFixed(3)}`)
  }
  for (const arquivo of ['ritual-paisagem.svg', 'ritual-retrato.svg']) {
    const resposta = await page.request.get(`${origin}/entrada/${arquivo}`)
    assert.equal(resposta.status(), 200, arquivo)
  }
}

let falha = null
try {
  // ================================================================ 0. aviso inicial
  await diag.etapa('aviso-inicial', async () => {
    const ctx = await novoContexto('aviso')
    const page = await ctx.newPage()
    acao('abrir a apresentação')
    await page.goto(origin)
    verifica('aviso visível com título, texto e botão; foco no botão')
    await aviso(page).waitFor()
    const texto = await aviso(page).textContent()
    assert.match(texto, /versão de demonstração/)
    assert.match(texto, /Não é necessário criar conta/)
    assert.match(texto, /vários baús/)
    assert.match(texto, /apagadas ao atualizar a página ou fechar esta aba/)
    assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Entendi, continuar')
    assert.equal(await page.evaluate(() => document.querySelector('dialog.aviso-apresentacao')?.matches(':modal')), true)
    // Indicador permanente continua no cabeçalho, atrás do aviso.
    assert.match(await page.locator('.selo-apresentacao').textContent(), /Modo de apresentação[\s\S]*Progresso temporário · 0\/60/)
    await page.screenshot({ path: `${shots}/00-aviso-1280.png` })
    verifica('aviso não liga câmera nem sorteia')
    assert.equal(await page.locator('iframe').count(), 0)
    assert.equal(await page.evaluate(() => window.__camera.pedidos), 0)
    // Fundo inerte: Tab não sai do diálogo; clicar no "Álbum" atrás dele não abre nada.
    verifica('fundo sem interação enquanto o aviso está aberto')
    for (let i = 0; i < 3; i++) await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => {
      const ativo = document.activeElement
      return ativo === document.body || Boolean(ativo?.closest('dialog.aviso-apresentacao'))
    }), true, 'foco não vai para a página atrás do aviso')
    const albumBox = await menu(page).getByRole('button', { name: 'Álbum' }).boundingBox()
    await page.mouse.click(albumBox.x + albumBox.width / 2, albumBox.y + albumBox.height / 2)
    await proximoQuadro(page)
    assert.equal(await page.locator('.grimorio').count(), 0, 'clique no fundo não abriu o Álbum')
    await aviso(page).waitFor()
    // Dispensar pelo botão: foco vai para "Entrar na casa"; nada é guardado.
    await dispensarAviso(page, 'botao')
    await page.waitForFunction(() => /Entrar na casa/.test(document.activeElement?.textContent || ''))
    assert.equal(await page.locator('iframe').count(), 0, 'fechar o aviso não abre a câmera')
    assert.equal(await page.evaluate(() => window.__camera.pedidos), 0)
    assert.equal(await cartasNoTopo(page), 0)
    verifica('nenhuma preferência persistente do aviso')
    assert.deepEqual(await armazenamento(page), VAZIO)
    assert.deepEqual((await ctx.cookies()).map(c => c.name), ['bau_session'])
    // Navegar dentro da página não reabre o aviso (Álbum, Início, Câmera, casa).
    verifica('navegação interna não reabre o aviso')
    for (const destino of ['Álbum', 'Início', 'Câmera', 'Início']) {
      acao(`menu → ${destino}`)
      await menu(page).getByRole('button', { name: destino }).click()
      if (destino === 'Câmera') await quadroCamera(page)
      await proximoQuadro(page)
      assert.equal(await aviso(page).count(), 0, destino)
    }
    acao('Entrar na casa')
    await page.getByRole('button', { name: /Entrar na casa/ }).click()
    await page.locator('iframe.casa-moldura').waitFor()
    await page.waitForFunction(() => !document.querySelector('.casa-aviso'), null, { timeout: 30000 })
    assert.equal(await aviso(page).count(), 0, 'casa')
    // Escape também dispensa (outra página = outra instância: o aviso volta).
    const outra = await ctx.newPage()
    acao('outra aba')
    await outra.goto(`${origin}/?album=1`)
    await dispensarAviso(outra, 'Escape')
    await outra.locator('.grimorio').waitFor()
    assert.equal(await aviso(outra).count(), 0)
    assert.equal(await cartasNoTopo(outra), 0)
    // Atualizar mostra de novo.
    acao('atualizar a primeira aba')
    await page.reload()
    await aviso(page).waitFor()
    await dispensarAviso(page)
    assert.deepEqual(await armazenamento(page), VAZIO)
    await diag.fechar(ctx)
  })
  ok('aviso "Modo de testes do Baú das Lendas": aparece ao abrir, com foco no botão e fundo inerte; não liga câmera; botão e Escape fecham; navegar não reabre; atualizar e outra aba mostram de novo; nada guardado no navegador')

  await diag.etapa('aviso-telas-pequenas', async () => {
    for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 640 }]) {
      const ctx = await novoContexto(`aviso-${viewport.width}`, { viewport })
      const page = await ctx.newPage()
      await page.goto(origin)
      await aviso(page).waitFor()
      verifica(`aviso cabe em ${viewport.width}×${viewport.height} (ou rola) e o botão é alcançável`)
      const caixa = await page.locator('dialog.aviso-apresentacao').boundingBox()
      assert.ok(caixa.x >= 0 && caixa.y >= 0 && caixa.x + caixa.width <= viewport.width && caixa.y + caixa.height <= viewport.height, JSON.stringify(caixa))
      const botao = aviso(page).getByRole('button', { name: 'Entendi, continuar' })
      await botao.scrollIntoViewIfNeeded()
      const b = await botao.boundingBox()
      assert.ok(b.y >= 0 && b.y + b.height <= viewport.height && b.x + b.width <= viewport.width, JSON.stringify(b))
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= viewport.width, 'sem rolagem lateral')
      await page.screenshot({ path: `${shots}/00-aviso-${viewport.width}x${viewport.height}.png` })
      await botao.click()
      await aviso(page).waitFor({ state: 'detached' })
      await diag.fechar(ctx)
    }
  })
  ok('aviso em 320 × 568 e 360 × 640: dentro da tela, sem rolagem lateral, botão alcançável')

  await diag.etapa('entrada-visual', async () => {
    for (const [largura, altura] of [[1366, 768], [1920, 1080], [320, 568], [360, 640]]) {
      const ctx = await novoContexto(`entrada-${largura}`, { viewport: { width: largura, height: altura } })
      const page = await ctx.newPage()
      await abrirApresentacao(page)
      verifica(`entrada ${largura}×${altura}: lanternas na parede, camada ritual, nada cobrindo texto`)
      await conferirEntrada(page, `${largura}×${altura}`, largura / altura <= 0.8)
      await page.screenshot({ path: `${shots}/00-entrada-${largura}x${altura}.png` })
      await diag.fechar(ctx)
    }
  })
  ok('entrada em 1366 × 768, 1920 × 1080, 320 × 568 e 360 × 640: duas lanternas presas à parede, pentagrama e sangue em camada estática, sem foco nem clique, sem cobrir textos, botões ou menu; únicas animações = duas chamas')

  await diag.etapa('toque-carta-componente', async () => {
    const ctx = await novoContexto('toque-componente')
    const page = await ctx.newPage()
    await abrirApresentacao(page)
    verifica('toque intencional = 1 virada; arrastar, rolar, selecionar, link e clique sem toque = 0')
    const r = await page.evaluate(async () => {
      const { toqueParaVirar } = await import('/toque-carta.js')
      const carta = document.createElement('div')
      carta.style.cssText = 'position:fixed;left:40px;top:120px;width:300px;height:420px;z-index:99999;background:#222;color:#eee'
      carta.innerHTML = '<p id="arte" style="height:120px;margin:0">arte</p><div id="relato" style="height:120px;overflow:auto"><p style="height:600px;margin:0">relato longo para rolar e selecionar</p></div><a id="fonte" href="#fonte-teste">fonte</a>'
      document.body.append(carta)
      let viradas = 0
      const parar = toqueParaVirar(carta, () => viradas++)
      const arte = carta.querySelector('#arte'), relato = carta.querySelector('#relato'), link = carta.querySelector('#fonte')
      const ev = (alvo, tipo, x, y, extra = {}) => alvo.dispatchEvent(new PointerEvent(tipo, { bubbles: true, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y, ...extra }))
      const toque = (alvo, x = 100, y = 160, dx = 0) => { ev(alvo, 'pointerdown', x, y); if (dx) ev(alvo, 'pointermove', x + dx, y); ev(alvo, 'pointerup', x + dx, y); alvo.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x + dx, clientY: y })) }
      const casos = {}
      const medir = (nome, fn) => { const antes = viradas; fn(); casos[nome] = viradas - antes }
      medir('toque simples', () => toque(arte))
      medir('clique sem pressionar antes (o toque que abriu a carta)', () => arte.dispatchEvent(new MouseEvent('click', { bubbles: true })))
      medir('arrastar 30 px', () => toque(arte, 100, 160, 30))
      medir('toque cancelado pela rolagem do navegador', () => { ev(relato, 'pointerdown', 100, 260); ev(relato, 'pointercancel', 100, 230); relato.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
      medir('relato rolado durante o toque', () => { ev(relato, 'pointerdown', 100, 260); relato.scrollTop = 80; ev(relato, 'pointerup', 100, 260); relato.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
      medir('link dentro da carta', () => { link.addEventListener('click', e => e.preventDefault(), { once: true }); toque(link, 60, 380) })
      medir('texto selecionado na carta', () => { const s = getSelection(); s.selectAllChildren(relato); toque(relato, 100, 260); s.removeAllRanges() })
      medir('dois toques', () => { toque(arte); toque(arte) })
      parar()
      medir('depois de remover os ouvintes', () => toque(arte))
      carta.remove()
      return casos
    })
    assert.deepEqual(r, {
      'toque simples': 1, 'clique sem pressionar antes (o toque que abriu a carta)': 0, 'arrastar 30 px': 0,
      'toque cancelado pela rolagem do navegador': 0, 'relato rolado durante o toque': 0, 'link dentro da carta': 0,
      'texto selecionado na carta': 0, 'dois toques': 2, 'depois de remover os ouvintes': 0,
    })
    await diag.fechar(ctx)
  })
  ok('toque na carta (public/toque-carta.js): um toque = uma face; arrastar, rolar o relato, selecionar texto, link e o clique que abriu a carta não viram')

  // ================================================================ 1. fluxo principal
  const context = await novoContexto('principal')
  let page = await context.newPage()
  const erros = []
  page.on('pageerror', e => erros.push(e.message))
  let camera, nomes
  await diag.etapa('abertura', async () => {
    await abrirApresentacao(page)
    verifica('sem Entrar/Inscrever-se; título da apresentação')
    assert.equal(await page.getByRole('button', { name: 'Entrar', exact: true }).count(), 0)
    assert.equal(await page.getByRole('button', { name: 'Inscrever-se' }).count(), 0)
    assert.match(await page.title(), /Modo de apresentação/)
    await page.screenshot({ path: `${shots}/01-inicio.png` })
  })
  ok('apresentação abre sem conta: "Modo de apresentação · Progresso temporário 0/60" no lugar de Entrar/Inscrever-se')

  await diag.etapa('camera-e-leitura-continua', async () => {
    camera = await abrirCamera(page)
    verifica('só o iframe da câmera, com allow de câmera')
    assert.equal(await page.locator('iframe').count(), 1, 'só a câmera (sem casa escondida)')
    assert.equal(await page.locator('iframe.camera-moldura').getAttribute('allow'), 'camera; accelerometer; gyroscope')
    await iniciarCamera(camera)
    await camera.locator('#openChest').waitFor({ state: 'visible', timeout: 15000 })
    assert.match(await status(camera), /QR da apresentação reconhecido/)
    // QR lido continuamente por 3 s (cerca de 30 leituras): nenhuma carta sem toque.
    await page.waitForTimeout(3000)
    await sincronizar(camera)
    verifica('3 s de leitura contínua sem carta')
    assert.equal(await cartasNoTopo(page), 0)
    assert.equal(await camera.evaluate(() => document.documentElement.dataset.cartas), '0')
  })
  ok('câmera no iframe da própria página: QR impresso (PNG de IMPRESSAO/) reconhecido; 3 s de leitura contínua não concedem carta')

  await diag.etapa('toques-repetidos', async () => {
    await gravarBrilho(camera)
    acao('8 toques seguidos em ABRIR BAÚ')
    await camera.evaluate(() => { const b = document.querySelector('#openChest'); for (let i = 0; i < 8; i++) b.click() })
    await camera.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 15000 })
    acao('5 toques durante a carta')
    await camera.evaluate(() => { const b = document.querySelector('#openChest'); for (let i = 0; i < 5; i++) b.click() })
    await sincronizar(camera)
    verifica('13 toques = 1 carta')
    assert.equal(await cartasNoTopo(page), 1)
    assert.match(await camera.locator('#rescanButton').innerText(), /NOVO BAÚ/)
    verifica('luz da revelação acendeu e apagou ao terminar')
    const estados = await brilhos(camera)
    assert.ok(estados.includes('aceso'), JSON.stringify(estados))
    assert.equal(await camera.evaluate(() => document.documentElement.dataset.brilho), 'apagado')
    await camera.locator('#cardStage').screenshot({ path: `${shots}/02-carta.png` })
  })
  ok('8 toques seguidos + 5 durante a carta = 1 carta (uma abertura por toque válido); a luz da revelação acende e apaga ao terminar')

  await diag.etapa('novo-bau', async () => {
    nomes = [await camera.locator('#cardStage .carta2-titulo').textContent()]
    const recursos = [await camera.evaluate(() => document.documentElement.dataset.gl)]
    for (let i = 0; i < 5; i++) {
      acao(`NOVO BAÚ ${i + 1}`)
      await camera.locator('#rescanButton').click()
      await camera.locator('#rewardOverlay').waitFor({ state: 'hidden' })
      nomes.push(await abrirUmBau(camera))
      recursos.push(await camera.evaluate(() => document.documentElement.dataset.gl))
      assert.equal(await camera.evaluate(() => document.documentElement.dataset.brilho), 'apagado', `luz apagada ao revelar a carta ${i + 2}`)
    }
    verifica('geometrias/texturas/programas do renderizador iguais em todas as aberturas (sem acúmulo)')
    assert.ok(recursos[0] && recursos.every(r => r === recursos[0]), JSON.stringify(recursos))
    verifica('6 cartas diferentes')
    assert.equal(await cartasNoTopo(page), 6)
    assert.equal(new Set(nomes).size, 6, 'sem repetidas')
    assert.match(await camera.locator('#progress').innerText(), /6 \/ 60/)
    await page.screenshot({ path: `${shots}/03-camera-recompensa.png` })
  })
  ok(`Novo baú com o QR enquadrado: 6 cartas diferentes sem conta nem limite diário (${nomes.join(', ')}); recursos 3D constantes entre aberturas`)

  await diag.etapa('segundo-plano', async () => {
    acao('simular aba oculta e visível')
    await camera.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
    assert.equal(await camera.evaluate(() => document.documentElement.dataset.leitura), 'desligada')
    await camera.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')) })
    assert.equal(await camera.evaluate(() => document.documentElement.dataset.leitura), 'ativa')
    assert.equal(await cartasNoTopo(page), 6)
  })
  ok('aba em segundo plano pausa a leitura e não apaga o progresso')

  await etapaComLinha(page, 'ver-no-album', async () => {
    await guardarTrilhas(camera)
    acao('VER NO ÁLBUM')
    await camera.locator('#verNoAlbum').click()
    await page.locator('.grimorio').waitFor()
    verifica('stream encerrado, sem iframe, carta aberta no livro')
    await trilhasEncerradas(page)
    assert.equal(await page.locator('iframe').count(), 0)
    assert.match(await page.locator('.grimorio-progresso').innerText(), /6\/60/)
    await page.locator('.inspecao-carta').waitFor()
    verifica('etapa 10.4: o Álbum já monta com 6/60 (sem "—/60") e a carta já responde ao toque quando aparece')
    const linhaAlbum = await eventos(page)
    assert.deepEqual(linhaAlbum.filter(e => e.tipo === 'contador' && e.valor).map(e => e.valor).slice(0, 1), ['6/60'], 'primeiro valor do contador ao montar')
    const iFace = linhaAlbum.findIndex(e => e.tipo === 'face' && e.valor), iOuvinte = linhaAlbum.findIndex(e => e.tipo === 'ouvinte+')
    assert.ok(iOuvinte >= 0 && iOuvinte < iFace, `ouvintes de virar instalados antes de a carta aparecer (${iOuvinte} < ${iFace})`)
    assert.equal((await page.locator('.inspecao-carta h3').first().innerText()).trim(), nomes.at(-1))
    assert.match(await page.locator('.grimorio-sobretitulo').innerText(), /apresentação/i)
    await page.screenshot({ path: `${shots}/04-album-carta.png` })
  })
  ok('VER NO ÁLBUM abre a carta no livro (6/60); o iframe da câmera sai e o stream termina')

  await etapaComLinha(page, 'virar-carta', async () => {
    verifica('o clique que abriu a carta não a virou; sem o antigo botão "Virar carta"')
    assert.equal(await faceAlbum(page), 1)
    assert.equal(await page.getByRole('button', { name: /^Virar carta/ }).count(), 0)
    const legenda = page.getByRole('button', { name: 'Clique na carta para virar' })
    assert.equal(await legenda.isVisible(), true)
    acao('clique na arte da carta')
    const arte = page.locator('.inspecao-carta .carta2-frente')
    await marcar(page, 'teste: clique na arte')
    await arte.click()
    await marcar(page, 'teste: lê a face')
    assert.equal(await faceAlbum(page), 2, 'um clique = uma face (frente → verso)')
    assert.equal(await page.locator('.inspecao-carta .carta2-frente').getAttribute('inert'), '', 'a face escondida fica inerte')
    acao('arrastar sobre o relato (seleção de texto)')
    const caixa = await page.locator('.inspecao-carta .carta2-resumo').boundingBox()
    await page.mouse.move(caixa.x + 4, caixa.y + 6); await page.mouse.down()
    await page.mouse.move(caixa.x + caixa.width - 8, caixa.y + caixa.height - 6, { steps: 6 }); await page.mouse.up()
    assert.equal(await faceAlbum(page), 2, 'arrastar/selecionar não vira')
    await page.evaluate(() => getSelection().removeAllRanges())
    acao('roda do mouse sobre o verso')
    await page.locator('.inspecao-carta .carta2-resumo').hover()
    await page.mouse.wheel(0, 300)
    await proximoQuadro(page)
    assert.equal(await faceAlbum(page), 2, 'rolar não vira')
    acao('clique no título do verso → frente')
    await page.locator('.inspecao-carta .carta2-titulo').click()
    assert.equal(await faceAlbum(page), 1)
    acao('teclado: Enter e Espaço no botão da legenda')
    // Pelo teclado de verdade: Tab a partir de "Fechar" até a legenda (foco visível só vem do teclado).
    await page.locator('.inspecao-fechar').focus()
    for (let i = 0; i < 12 && !(await page.evaluate(() => document.activeElement?.classList.contains('inspecao-virar-legenda'))); i++) await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('inspecao-virar-legenda')), true, 'legenda alcançável por Tab')
    assert.equal(await page.evaluate(() => document.activeElement.matches(':focus-visible') && getComputedStyle(document.activeElement).outlineStyle !== 'none'), true, 'foco visível')
    await page.keyboard.press('Enter')
    assert.equal(await faceAlbum(page), 2)
    await page.keyboard.press('Space')
    assert.equal(await faceAlbum(page), 1)
    assert.equal(await page.getByRole('button', { name: /^Face \d/ }).count(), 0, 'sem os antigos pontos de três faces')
    verifica('Escape fecha só a carta; o segundo Escape fecha o Álbum')
    await page.keyboard.press('Escape')
    await page.locator('.inspecao-carta').waitFor({ state: 'detached' })
    assert.equal(await page.locator('.grimorio').count(), 1, 'Álbum continua aberto')
    await page.keyboard.press('Escape')
    await page.locator('.grimorio').waitFor({ state: 'detached' })
  })
  ok('carta no Álbum: clicar/tocar alterna frente e verso (duas faces); arrastar e rolar não viram; o clique que abriu não vira; Enter/Espaço na legenda; foco visível; Escape fecha só a carta e depois o Álbum')

  await diag.etapa('casa', async () => {
    acao('Início → Entrar na casa')
    await menu(page).getByRole('button', { name: 'Início' }).click()
    await page.getByRole('button', { name: /Entrar na casa/ }).click()
    await page.locator('iframe.casa-moldura').waitFor()
    await page.waitForFunction(() => !document.querySelector('.casa-aviso'), null, { timeout: 30000 })
    const casa = await (await page.locator('iframe.casa-moldura').elementHandle()).contentFrame()
    verifica('casa com os 6 selos da coleção')
    await casa.waitForFunction(() => window.Bau?.colecao?.cards?.size === 6, null, { timeout: 10000 })
    acao('casa → ABRIR O BAÚ EM RA')
    await casa.locator('a.j-link[data-rota="ra"]').click()
    camera = await quadroCamera(page)
    verifica('casa descarregada; coleção preservada; mesma página')
    assert.equal(await page.locator('iframe.casa-moldura').count(), 0, 'casa descarregada sob a câmera')
    assert.match(await camera.locator('#progress').innerText(), /6 \/ 60/)
    assert.equal(new URL(page.url()).pathname, '/')
    assert.equal(await aviso(page).count(), 0, 'aviso não volta')
  })
  ok('casa recebe a coleção da aba (6 selos) por mensagem; "Abrir o baú em RA" da casa abre a câmera na mesma página (casa descarregada; 6/60 preservada)')

  await diag.etapa('reiniciar-e-mensagens-atrasadas', async () => {
    const rodadaAntiga = Number(await camera.evaluate(() => document.documentElement.dataset.rodada))
    acao('Reiniciar → Cancelar')
    await page.getByRole('button', { name: 'Reiniciar', exact: true }).click()
    verifica('confirmação de reinício própria (não é o aviso inicial)')
    assert.match(await page.locator('.selo-apresentacao').textContent(), /Apagar as 6 cartas/)
    assert.equal(await aviso(page).count(), 0)
    await page.getByRole('button', { name: 'Cancelar' }).click()
    assert.equal(await cartasNoTopo(page), 6)
    acao('Reiniciar → confirmar')
    await page.getByRole('button', { name: 'Reiniciar', exact: true }).click()
    await page.locator('.menu-reiniciar-sim').click()
    assert.equal(await cartasNoTopo(page), 0)
    await camera.waitForFunction(r => Number(document.documentElement.dataset.rodada) === r + 1, rodadaAntiga)
    assert.equal(await camera.evaluate(() => document.documentElement.dataset.cartas), '0')
    assert.equal(await aviso(page).count(), 0, 'reiniciar não reabre o aviso')
    acao('mensagens atrasadas, forjadas e de outra janela')
    await camera.evaluate(({ rodada, origem }) => {
      parent.postMessage({ bau: true, tipo: 'sortear', chave: 'atrasada-0001', rodada }, origem)          // rodada antiga
      window.postMessage({ bau: true, tipo: 'sorteio', chave: 'x-forjada-01', rodada: rodada + 1,        // não veio da página
        resultado: { legend: null, progress: { total: 60, obtained: 59, remaining: 1, complete: false }, complete: false } }, origem)
    }, { rodada: rodadaAntiga, origem: origin })
    // A própria página manda um "sortear" a si mesma e uma marca logo depois: quando a marca chega, o
    // pedido já foi tratado (e ignorado, por não vir da câmera).
    await page.evaluate(() => new Promise(resolve => {
      addEventListener('message', function h(ev) { if (ev.data === 'marca-fim') { removeEventListener('message', h); resolve() } })
      postMessage({ bau: true, tipo: 'sortear', chave: 'da-propria-pagina', rodada: 2 }, location.origin)
      postMessage('marca-fim', location.origin)
    }))
    await sincronizar(camera)
    verifica('nada reposto depois do reinício')
    assert.equal(await cartasNoTopo(page), 0)
    assert.equal(await camera.evaluate(() => document.documentElement.dataset.cartas), '0')
  })
  ok('Reiniciar pede confirmação própria (Cancelar mantém 6; o aviso inicial não volta); confirmado zera; pedidos atrasados, forjados ou de outra janela não repõem cartas')

  await etapaComLinha(page, 'colecao-completa', async () => {
    acao('61 pedidos pelo protocolo')
    const completas = await camera.evaluate(async ({ origem }) => {
      const rodada = Number(document.documentElement.dataset.rodada), resultados = []
      await new Promise(resolve => {
        addEventListener('message', ev => {
          if (ev.source === parent && ev.data?.tipo === 'sorteio') { resultados.push(ev.data.resultado); if (resultados.length === 61) resolve() }
        })
        for (let i = 0; i < 61; i++) parent.postMessage({ bau: true, tipo: 'sortear', chave: `completa-${String(i).padStart(4, '0')}`, rodada }, origem)
      })
      return resultados.map(r => r.legend && { id: r.legend.id, raridade: r.legend.raridade })
    }, { origem: origin })
    verifica('60 sem repetir, raridades oficiais, 61ª vazia')
    const legendas = completas.slice(0, 60)
    assert.equal(new Set(legendas.map(c => c.id)).size, 60)
    assert.ok(legendas.every(c => c.raridade === raridades.classificacao[c.id]))
    assert.equal(completas[60], null)
    assert.equal(await cartasNoTopo(page), 60)
    assert.match(await page.locator('.menu-reiniciar').textContent(), /Reiniciar apresentação/)
    await marcar(page, 'teste: clique em Álbum')
    await menu(page).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio').waitFor()
    await marcar(page, 'teste: .grimorio existe; lê o contador')
    assert.match(await page.locator('.grimorio-progresso').innerText(), /60\/60/)
    verifica('etapa 10.4: contador, posições e conclusão concordam desde a montagem')
    assert.deepEqual((await eventos(page, 'contador')).filter(e => e.valor).map(e => e.valor).slice(0, 1), ['60/60'], 'primeiro valor do contador ao montar')
    assert.match(await page.locator('.grimorio-progresso').innerText(), /registros descobertos/i)
    // Carta com ilustração (011, A Dama Pé-de-Cabra): o clique na arte avança uma face do Álbum. Antes,
    // a miniatura ilustrada era um botão próprio que virava só ela (a face ficava em 1).
    acao('abrir a carta ilustrada 011 e clicar na arte')
    await page.getByRole('button', { name: 'Próxima folha' }).click()
    await page.locator('.posicao[data-posicao="11"]').click()
    await page.locator('.inspecao-carta').waitFor()
    assert.equal(await faceAlbum(page), 1, 'o clique que abriu a carta não a virou')
    assert.equal(await page.locator('.inspecao-carta .carta2-arte').count() > 0, true, 'a carta 011 tem ilustração')
    const facesAntes = (await eventos(page, 'face')).length
    await page.locator('.inspecao-carta .carta2-arte').click()
    assert.equal(await faceAlbum(page), 2, 'clique na arte ilustrada = uma face')
    await page.waitForTimeout(900)    // janela da animação de virar (0,7 s) + margem: uma virada tardia apareceria aqui
    assert.equal(await faceAlbum(page), 2, 'sem segunda virada tardia')
    assert.equal((await eventos(page, 'face')).length - facesAntes, 1, 'exatamente uma mudança de face')
    assert.equal(await page.locator('.inspecao-carta .carta2-frente [role="button"], .inspecao-carta .carta2-frente [tabindex]').count(), 0, 'a arte não é um botão próprio (teclado: a legenda vira a carta)')
    await page.keyboard.press('Escape')
    await page.locator('.inspecao-carta').waitFor({ state: 'detached' })
    camera = await abrirCamera(page)
    await iniciarCamera(camera)
    await camera.locator('#reiniciarCamera').waitFor({ state: 'visible' })
    await camera.waitForFunction(() => /Coleção completa/.test(document.querySelector('#status').textContent), null, { timeout: 15000 })
    assert.equal(await camera.locator('#openChest').isVisible(), false)
    await page.screenshot({ path: `${shots}/05-colecao-completa.png` })
    acao('REINICIAR APRESENTAÇÃO na câmera')
    await camera.locator('#reiniciarCamera').click()
    await page.waitForFunction(() => /0\/60/.test(document.querySelector('.selo-apresentacao')?.textContent || ''))
    await camera.waitForFunction(() => document.documentElement.dataset.cartas === '0')
    await camera.locator('#openChest').waitFor({ state: 'visible', timeout: 15000 })
  })
  ok('coleção completa: 60 cartas sem repetidas com as raridades oficiais, 61ª sem carta; Álbum 60/60; REINICIAR APRESENTAÇÃO na câmera zera')

  await diag.etapa('outros-qrs', async () => {
    for (const [qr, texto] of [['teste', /QR de teste lido/], ['conta', /QR pessoal de uma conta/], ['desconhecido', /não é do Baú das Lendas/]]) {
      acao(`mostrar QR ${qr}`)
      await camera.evaluate(i => window.__camera.mostrarQr(i), INDICE[qr])
      verifica(`mensagem do QR ${qr}, sem baú`)
      await camera.waitForFunction(re => new RegExp(re).test(document.querySelector('#status').textContent), texto.source, { timeout: 10000 })
      assert.equal(await camera.locator('#openChest').isVisible(), false, qr)
    }
    await camera.evaluate(i => window.__camera.mostrarQr(i), INDICE.apresentacao)
    await camera.locator('#openChest').waitFor({ state: 'visible', timeout: 15000 })
    await guardarTrilhas(camera)
    acao('Início fecha a câmera')
    await menu(page).getByRole('button', { name: 'Início' }).click()
    await trilhasEncerradas(page)
    assert.equal(await page.locator('iframe').count(), 0)
    verifica('nenhum armazenamento e nenhum pageerror')
    assert.deepEqual(await armazenamento(page), VAZIO)
    assert.deepEqual(erros, [])
  })
  ok('QR de teste, QR pessoal de conta e QR desconhecido: mensagem clara, sem baú; o leitor volta ao QR da apresentação; Início fecha a câmera e encerra o stream')

  await diag.etapa('abas-atualizar-reabrir', async () => {
    camera = await abrirCamera(page)
    await iniciarCamera(camera)
    await abrirUmBau(camera)
    assert.equal(await cartasNoTopo(page), 1)
    assert.deepEqual(await armazenamento(camera), VAZIO, 'iframe da câmera sem armazenamento')
    acao('outra aba')
    const outra = await context.newPage()
    await outra.goto(origin)
    verifica('outra aba: aviso de novo e coleção vazia')
    await aviso(outra).waitFor()
    await dispensarAviso(outra)
    assert.equal(await cartasNoTopo(outra), 0)
    assert.equal(await cartasNoTopo(page), 1)
    await outra.close()
    acao('atualizar')
    await page.reload()
    verifica('atualizar: aviso de novo e coleção vazia')
    await aviso(page).waitFor()
    assert.equal(await cartasNoTopo(page), 0)
    await dispensarAviso(page)
    await page.close()
    acao('fechar e abrir de novo (?album=1)')
    page = await context.newPage()
    await abrirApresentacao(page, '/?album=1')
    await page.locator('.grimorio').waitFor()
    assert.equal(await cartasNoTopo(page), 0)
    assert.match(await page.locator('.grimorio-aviso').textContent(), /Nenhuma carta nesta apresentação/)
    assert.deepEqual(await armazenamento(page), VAZIO)
  })
  ok('outra aba começa vazia, com o aviso (a primeira continua com 1); atualizar zera e mostra o aviso; fechar e abrir de novo começa vazia')

  await diag.etapa('enderecos-do-site-normal', async () => {
    acao('/ra.html no build da apresentação')
    await page.goto(`${origin}/ra.html`)
    await page.waitForURL(`${origin}/`)
    const isolada = await context.newPage()
    await isolada.goto(`${origin}/ra-apresentacao.html`)
    await isolada.locator('#isolada').waitFor()
    assert.equal(await isolada.evaluate(() => window.__camera.pedidos), 0)
    assert.equal(await isolada.locator('#hud').isHidden(), true)
    for (const caminho of ['/?conta=1', '/?qr=1', '/?conta=1&modo=inscrever']) {
      acao(caminho)
      await page.goto(`${origin}${caminho}`)
      await page.locator('.selo-apresentacao').waitFor()
      assert.equal(await page.locator('.painel').count(), 0, caminho)
    }
    verifica('cookie da conta real intocado')
    assert.deepEqual((await context.cookies()).map(c => [c.name, c.value]), [['bau_session', 'cookie-de-uma-conta-real']])
  })
  ok('na apresentação, /ra.html volta ao início; /ra-apresentacao.html sozinha não liga câmera; ?conta e ?qr não abrem conta')
  await diag.fechar(context)

  // ================================================================ 3. reiniciar durante a animação (movimento normal)
  await diag.etapa('reiniciar-durante-animacao', async () => {
    const lento = await novoContexto('animacao', { movimento: 'no-preference' })
    const pagina = await lento.newPage()
    await abrirApresentacao(pagina)
    const cam = await abrirCamera(pagina)
    await iniciarCamera(cam)
    await cam.locator('#openChest').waitFor({ state: 'visible', timeout: 15000 })
    acao('ABRIR BAÚ e reiniciar durante a animação')
    await cam.locator('#openChest').click()
    await pagina.waitForFunction(() => /1\/60/.test(document.querySelector('.selo-apresentacao')?.textContent || ''))
    await pagina.locator('.menu-reiniciar').click()
    await pagina.locator('.menu-reiniciar-sim').click()
    // O aviso de reinício chega à câmera por mensagem (assíncrona): espera a condição, não lê na hora.
    await cam.waitForFunction(() => document.documentElement.dataset.cartas === '0')
    // Janela de ausência maior que a animação (1,75 s): a carta da rodada anterior não pode aparecer.
    await pagina.waitForTimeout(2500)
    verifica('sem carta depois do reinício; luz apagada; próximo toque funciona')
    assert.equal(await cam.locator('#rewardOverlay').isVisible(), false)
    assert.equal(await cam.evaluate(() => document.documentElement.dataset.brilho), 'apagado')
    assert.equal(await cartasNoTopo(pagina), 0)
    assert.doesNotMatch(await status(cam), /entrou na coleção/)
    await cam.locator('#openChest').waitFor({ state: 'visible', timeout: 15000 })
    await abrirUmBau(cam)
    assert.equal(await cartasNoTopo(pagina), 1)
    await diag.fechar(lento)
  })
  ok('Reiniciar durante a animação do baú: a carta não aparece depois, a coleção fica vazia e o próximo toque funciona')

  // ================================================================ 4. câmera negada, ausente e erro de recurso
  await diag.etapa('camera-negada-ausente', async () => {
    for (const [erro, tipo, texto] of [['NotAllowedError', 'negada', /Permissão da câmera negada/], ['NotFoundError', 'ausente', /Nenhuma câmera foi encontrada/]]) {
      const ctx = await novoContexto(`camera-${tipo}`, { erro })
      const p = await ctx.newPage()
      await abrirApresentacao(p)
      const c = await abrirCamera(p)
      acao(`INICIAR CÂMERA com ${erro}`)
      await c.locator('#start').click()
      await c.waitForFunction(t => document.documentElement.dataset.erroCamera === t, tipo, { timeout: 10000 })
      verifica(`mensagem de câmera ${tipo}`)
      assert.match(await status(c), texto)
      assert.equal(await c.locator('#start').innerText(), 'TENTAR NOVAMENTE')
      assert.equal(await c.locator('#start').isEnabled(), true)
      assert.equal(await c.evaluate(() => document.documentElement.dataset.leitor ?? null), null, 'leitor descartado')
      await menu(p).getByRole('button', { name: 'Álbum' }).click()
      await p.locator('.grimorio').waitFor()
      assert.equal(await cartasNoTopo(p), 0)
      await diag.fechar(ctx)
    }
  })
  ok('câmera negada e câmera ausente: mensagem própria, TENTAR NOVAMENTE disponível, sem carregamento infinito; Álbum segue funcionando')

  await diag.etapa('erro-de-recurso', async () => {
    const recurso = await novoContexto('recurso')
    await recurso.route('**/vendor/jsQR.js', route => route.fulfill({ status: 500, body: 'falha (proposital do teste)' }))
    const pr = await recurso.newPage()
    await abrirApresentacao(pr)
    const cr = await abrirCamera(pr)
    acao('INICIAR CÂMERA com jsQR indisponível (500 proposital)')
    await cr.locator('#start').click()
    await cr.waitForFunction(() => document.documentElement.dataset.leitor === 'falha', null, { timeout: 15000 })
    await cr.waitForFunction(() => /Não foi possível preparar a leitura do QR/.test(document.querySelector('#status').textContent), null, { timeout: 10000 })
    verifica('mensagem de falha do leitor com a câmera ativa')
    assert.equal(await cr.evaluate(() => document.documentElement.dataset.camera), 'ativa')
    assert.equal(await cr.locator('#start').innerText(), 'TENTAR NOVAMENTE')
    await guardarTrilhas(cr)
    await menu(pr).getByRole('button', { name: 'Álbum' }).click()
    await trilhasEncerradas(pr)
    await diag.fechar(recurso)
  })
  ok('erro de recurso (jsQR indisponível): mensagem e TENTAR NOVAMENTE, sem carregamento infinito; sair da câmera encerra o stream')

  // ================================================================ 5. celular (layout)
  await diag.etapa('celular', async () => {
    const celular = await novoContexto('celular', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const pc = await celular.newPage()
    await abrirApresentacao(pc)
    const largura = await pc.evaluate(() => document.documentElement.scrollWidth)
    assert.ok(largura <= 390, `sem rolagem lateral (${largura})`)
    await pc.screenshot({ path: `${shots}/06-celular-inicio.png` })
    const cc = await abrirCamera(pc)
    await iniciarCamera(cc)
    await abrirUmBau(cc)
    await pc.screenshot({ path: `${shots}/07-celular-carta.png` })
    acao('tocar na carta revelada na câmera')
    assert.equal(await cc.locator('#flipLabel').textContent(), 'Frente')
    await cc.locator('#cardStage .carta2').tap()
    assert.equal(await cc.locator('#flipLabel').textContent(), 'Verso', 'um toque = uma face na câmera')
    assert.equal(await cc.getByRole('button', { name: 'Toque na carta para virar' }).isVisible(), true, 'legenda discreta de virar (o antigo GIRAR CARTA saiu)')
    acao('VER NO ÁLBUM e tocar na carta')
    await cc.locator('#verNoAlbum').click()
    await pc.locator('.inspecao-carta').waitFor()
    assert.equal(await pc.getByRole('button', { name: 'Toque na carta para virar' }).isVisible(), true, 'legenda de toque no celular')
    assert.equal(await faceAlbum(pc), 1)
    await pc.locator('.inspecao-carta .carta2-frente').tap()
    assert.equal(await faceAlbum(pc), 2)
    await pc.screenshot({ path: `${shots}/08-celular-album-toque.png` })
    await diag.fechar(celular)
  })
  ok('celular (390 × 844, toque): sem rolagem lateral; tocar na carta da câmera e na do Álbum alterna frente/verso; legenda "Toque na carta para virar"')

  await diag.etapa('sem-api', async () => {
    verifica('nenhuma chamada a /api')
    assert.deepEqual(apiPedidos, [], 'nenhuma chamada a /api')
  })
  ok('nenhuma tentativa de chamar /api em todo o percurso (cookie de conta real presente e intocado)')
} catch (erro) {
  falha = erro
}

// Evidências antes de fechar qualquer coisa; erros de limpeza nunca escondem a falha principal.
await diag.finalizar(falha)
await browser.close().catch(e => console.error('aviso: fechar o navegador falhou:', e.message))
servidor?.kill()
if (falha) {
  console.error(`\nFALHOU${falha.controlada ? ' (falha controlada)' : ''}:`, falha)
  process.exit(1)
}
console.log(`\n${results.length} verificações do modo de apresentação passaram. Registro: ${diag.pasta}`)
