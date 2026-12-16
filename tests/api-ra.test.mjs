import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { api, ApiError, segundosDeEspera } from '../public/api.js'
import { legendImages } from '../public/legend-images.js'
import { toqueParaVirar } from '../public/toque-carta.js'

test('cliente usa cookie, proteção CSRF e preserva a chave no erro de rede', async () => {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    if (calls.length === 1) throw Error('offline')
    return new Response(JSON.stringify({ id: 'draw-1' }), { headers: { 'Content-Type': 'application/json' } })
  }
  try {
    const options = { method: 'POST', headers: { 'Idempotency-Key': 'same-opening' } }
    await assert.rejects(api('/draws', options), error => error instanceof ApiError && error.status === 0)
    assert.deepEqual(await api('/draws', options), { id: 'draw-1' })
    for (const call of calls) {
      assert.equal(call.url, '/api/draws')
      assert.equal(call.options.credentials, 'include')
      assert.equal(call.options.headers['X-Bau-Request'], '1')
      assert.equal(call.options.headers['Idempotency-Key'], 'same-opening')
    }
  } finally { globalThis.fetch = original }
})

test('cliente trata API indisponível e sessão expirada sem inventar resultado', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async () => new Response('<html>offline</html>', { status: 502 })
    await assert.rejects(api('/album'), error => error.status === 502)
    globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'Entre na conta.' }), { status: 401 })
    await assert.rejects(api('/album'), error => error.status === 401 && error.message === 'Entre na conta.')
  } finally { globalThis.fetch = original }
})

test('429 do proxy (HTML, sem JSON) tem mensagem própria e Retry-After em segundos ou data', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async () => new Response('<html><body>429 Too Many Requests</body></html>',
      { status: 429, headers: { 'Content-Type': 'text/html', 'Retry-After': '60' } })
    await assert.rejects(api('/auth/login', { method: 'POST' }), error =>
      error.status === 429 && error.retryAfter === 60 && /Muitas tentativas/.test(error.message) && !/html/i.test(error.message))
    globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'Muitas tentativas seguidas. Por segurança, tente novamente em 15 minutos.' }),
      { status: 429, headers: { 'Retry-After': '900' } })
    await assert.rejects(api('/auth/login', { method: 'POST' }), error => error.retryAfter === 900 && /15 minutos/.test(error.message))
  } finally { globalThis.fetch = original }
  const agora = Date.parse('2026-12-04T12:00:00Z')
  assert.equal(segundosDeEspera('Fri, 04 Dec 2026 12:02:00 GMT', agora), 120)
  assert.equal(segundosDeEspera('Fri, 04 Dec 2026 11:00:00 GMT', agora), null)
  assert.equal(segundosDeEspera('abc', agora), null)
  assert.equal(segundosDeEspera('0', agora), null)
  assert.equal(segundosDeEspera(null, agora), null)
})

// O fluxo do baú vive em public/ra-leitor.js (criado por ra.js só com sessão confirmada).
async function prepareRa({ pending = false, complete = false, unauthorized = false, slowDraw = null } = {}) {
  const elements = new Map()
  function element() {
    return { handlers: {}, dataset: {}, style: { setProperty() {} }, classList: { add() {}, remove() {} },
      addEventListener(event, handler) { this.handlers[event] = handler }, append() {}, focus() {}, querySelectorAll() { return [] },
      replaceChildren() { this.innerHTML = '' },
      getContext() { return { clearRect() {}, createLinearGradient() { return { addColorStop() {} } },
        fillRect() {}, strokeRect() {}, fillText() {}, measureText() { return { width: 10 } } } } }
  }
  const document = { querySelector(selector) {
    if (!elements.has(selector)) elements.set(selector, element())
    return elements.get(selector)
  }, createElement: element, documentElement: { dataset: {} } }
  const objects = []
  class Object3D {
    constructor() {
      objects.push(this)
      this.position = { set(x, y, z) { this.x = x; this.y = y; this.z = z } }; this.rotation = { x: 0 }; this.scale = { setScalar() {} }
    }
    add() {}
    dispose() {}
  }
  const THREE = {
    Group: Object3D, Mesh: Object3D, AmbientLight: Object3D, DirectionalLight: Object3D,
    PointLight: Object3D, MeshStandardMaterial: Object3D, BoxGeometry: Object3D,
    CanvasTexture: Object3D, PlaneGeometry: Object3D, MeshBasicMaterial: Object3D,
    MathUtils: { lerp: (a, b, t) => a + (b - a) * t, degToRad: g => g * Math.PI / 180 },
    // Vetores do enquadramento da carta (sem canvas real aqui, o enquadramento não age).
    Vector3: class { set() { return this } copy() { return this } },
  }
  let mindar
  class MindARThree {
    constructor() {
      mindar = this
      this.scene = new Object3D(); this.camera = {}
      this.anchor = { group: new Object3D() }
      this.renderer = { setAnimationLoop: fn => { this.animate = fn }, render() {} }
    }
    addAnchor() { return this.anchor }
    async start() {}
    startScanning() { this.scanning = true }
    stopScanning() { this.scanning = false }
    dispose() { this.disposed = true }
  }
  const calls = []
  let fail = true, clock = 0
  const storage = new Map(pending ? [['bau-pending-draw:user-1', 'pending-opening']] : [])
  const ui = { statuses: [], lost: 0 }
  // Estado da cota informado pelo "servidor" (os testes mudam para simular o dia seguinte).
  const diaServidor = { available: true, complete, next_draw_at: null, timezone: 'America/Sao_Paulo' }
  // Carta de duas faces (etapa 13) simulada: registra a lenda revelada e as viradas (sem DOM real).
  const cartas = []
  const criarCarta = (lenda, { aoVirar } = {}) => {
    const carta = { lenda, viradas: 0, el: element(), destruida: false,
      get face() { return this.viradas % 2 }, virar() { this.viradas++; aoVirar?.(this.face) }, destruir() { this.destruida = true } }
    cartas.push(carta); return carta
  }
  const arteDe = lenda => legendImages.find(a => a.id === lenda.id && a.src) || null
  const context = vm.createContext({ document, THREE, QRTrackerThree: MindARThree, console, crypto, legendImages, AbortController, toqueParaVirar,
    jsQR: () => null, ui, recurso: caminho => caminho, recursoSrcSet: srcset => srcset, criarCarta, arteDe,
    window: { addEventListener() {}, location: { reload() {} } },
    performance: { now: () => clock }, innerWidth: 800, innerHeight: 600,
    sessionStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
    api: async (path, options) => {
      calls.push({ path, options })
      if (path === '/auth/me') return { id: 'user-1' }
      if (path === '/qr') return { token: 'CodigoDaContaUser1abcd' }
      if (path === '/draws/status') return { ...diaServidor }
      if (path === '/album/progress') return { total: 60, obtained: complete ? 60 : 0, complete }
      if (unauthorized) throw new ApiError('Entre na sua conta para continuar.', 401)
      if (slowDraw) await slowDraw
      if (fail) { fail = false; throw new ApiError('offline', 0) }
      return { legend: { id: 'real-server-card', numero: 1, nome: 'Carta do servidor' },
        progress: { obtained: complete ? 60 : 1, complete } }
    },
  })
  const source = (await readFile(new URL('../public/ra-leitor.js', import.meta.url), 'utf8'))
    .replace(/^import .*;\r?\n/gm, '').replace('export async function criarLeitor', 'async function criarLeitor')
  vm.runInContext(`${source}
globalThis.ready = criarLeitor({ user: { id: 'user-1' }, video: {}, container: {}, ui: {
  status: text => ui.statuses.push(text), progresso() {}, sessaoPerdida: () => { ui.lost++ } } })
  .then(leitor => { leitor.ativar(); return leitor })`, context)
  const leitor = await context.ready
  await new Promise(resolve => setImmediate(resolve)) // progresso carregado em paralelo
  return { elements, calls, mindar, storage, objects, leitor, ui, diaServidor, cartas, setTime: value => { clock = value } }
}

test('RA: leituras logo ao abrir a página já mostram o QR de teste e os avisos de outros QRs (etapa 10.4)', async () => {
  const { mindar, ui, setTime, calls } = await prepareRa()
  // Relógio da página em 120 ms: antes, o limitador começava em 0 e descartava as leituras sem mensagem.
  setTime(120); mindar.onTeste(120)
  assert.match(ui.statuses.at(-1), /^QR de teste lido ✓ — primeira leitura \d+ ms após ligar a leitura/)
  const depoisDaPrimeira = ui.statuses.length
  setTime(220); mindar.onTeste(220)                   // menos de 400 ms depois: continua limitado
  assert.equal(ui.statuses.length, depoisDaPrimeira)
  setTime(560); mindar.onTeste(560)
  assert.equal(ui.statuses.length, depoisDaPrimeira + 1)
  setTime(600); mindar.onOutraConta(600)
  assert.match(ui.statuses.at(-1), /de outra conta/)
  setTime(700); mindar.onDesconhecido(700)
  assert.match(ui.statuses.at(-1), /não é do Baú das Lendas/)
  assert.equal(calls.filter(c => c.path === '/draws').length, 0, 'QR de teste e outros QRs não sorteiam')
})

test('RA sorteia só no toque, reutiliza chave no retry e cria outra após escanear novamente', async () => {
  const { elements: e, calls, mindar, objects, setTime, diaServidor, ui, cartas } = await prepareRa()
  const click = id => e.get(id).handlers.click()
  assert.equal(mindar.scanning, true, 'ativar() liga a leitura')
  assert.equal(calls.filter(c => c.path === '/auth/me').length, 0, 'o leitor não decide a sessão')
  mindar.anchor.onTargetFound()
  assert.equal(calls.filter(c => c.path === '/draws').length, 0)
  await click('#openChest') // falha de rede
  await click('#openChest') // recupera a mesma abertura
  let draws = calls.filter(c => c.path === '/draws')
  const first = draws[0].options.headers['Idempotency-Key']
  assert.equal(draws[1].options.headers['Idempotency-Key'], first)
  assert.ok(draws.every(d => d.options.headers['X-Bau-Qr'] === 'CodigoDaContaUser1abcd'), 'o sorteio envia o código do QR da conta')
  setTime(500); mindar.animate()
  const hinge = objects.find(object => object.position.y === .16 && object.position.z === -.205)
  assert.ok(hinge.rotation.x < 0 && hinge.rotation.x > -1.65, 'Tampa abre durante a animação')
  assert.ok(objects.some(object => object.visible && object.position.y > .05 && object.position.z > .22), 'Carta emerge do baú')
  mindar.anchor.onTargetLost(); setTime(2000); mindar.animate()
  // Etapa 13: duas faces. A carta revelada é a do servidor; frente → verso → frente.
  assert.equal(cartas.at(-1).lenda.nome, 'Carta do servidor')
  assert.equal(e.get('#rewardOverlay').hidden, false)
  assert.match(e.get('#flipLabel').textContent, /^Frente/)
  await click('#flipButton')
  assert.match(e.get('#flipLabel').textContent, /^Verso/)
  await click('#flipButton')
  assert.match(e.get('#flipLabel').textContent, /^Frente/)
  assert.equal(cartas.at(-1).viradas, 2, 'um clique = uma virada')
  // Mesmo dia: a cota acabou; o toque não chama o servidor. O horário informado já "passou" no
  // relógio do aparelho (simula relógio adiantado): só 1 reconsulta, sem sequência de pedidos.
  Object.assign(diaServidor, { available: false, next_draw_at: '2000-01-01T00:00:00-03:00' })
  await click('#rescanButton'); await new Promise(resolve => setImmediate(resolve))
  const statusAntes = calls.filter(c => c.path === '/draws/status').length
  for (let i = 0; i < 5; i++) { mindar.anchor.onTargetLost(); mindar.anchor.onTargetFound(); await new Promise(resolve => setImmediate(resolve)) }
  assert.ok(calls.filter(c => c.path === '/draws/status').length <= statusAntes + 1, 'no máximo 1 reconsulta automática por minuto')
  await click('#openChest')
  assert.equal(calls.filter(c => c.path === '/draws').length, 2, 'sem cota: nenhuma nova abertura enviada')
  assert.match(ui.statuses.at(-1), /carta de hoje/)
  // Um minuto depois, já no dia seguinte segundo o servidor: libera e usa chave nova.
  Object.assign(diaServidor, { available: true, next_draw_at: null })
  setTime(70000)
  mindar.anchor.onTargetLost(); mindar.anchor.onTargetFound(); await new Promise(resolve => setImmediate(resolve))
  mindar.anchor.onTargetLost(); mindar.anchor.onTargetFound()
  await click('#openChest')
  draws = calls.filter(c => c.path === '/draws')
  assert.notEqual(draws[2].options.headers['Idempotency-Key'], first)
})

test('RA recupera abertura pendente mesmo se a última carta já completou 60/60', async () => {
  const { elements: e, calls, mindar } = await prepareRa({ pending: true, complete: true })
  mindar.anchor.onTargetFound()
  assert.equal(e.get('#openChest').hidden, false)
  await e.get('#openChest').handlers.click()
  await e.get('#openChest').handlers.click()
  assert.equal(calls.filter(c => c.path === '/draws')[1].options.headers['Idempotency-Key'], 'pending-opening')
})

test('RA: sessão expirada no sorteio desliga a leitura; resposta atrasada após sair é ignorada', async () => {
  const expired = await prepareRa({ unauthorized: true })
  expired.mindar.anchor.onTargetFound()
  await expired.elements.get('#openChest').handlers.click()
  assert.equal(expired.ui.lost, 1, '401 avisa ra.js, que revalida a sessão e encerra o leitor')
  assert.equal(expired.elements.get('#rewardOverlay').hidden, undefined, 'nenhuma carta exibida')

  let release
  const late = await prepareRa({ slowDraw: new Promise(resolve => { release = resolve }) })
  late.mindar.anchor.onTargetFound()
  const pending = late.elements.get('#openChest').handlers.click()
  late.leitor.destruir()                       // logout/troca de conta durante a espera
  assert.equal(late.mindar.scanning, false)
  assert.equal(late.mindar.disposed, true)
  release(); await pending
  assert.equal(late.cartas.length, 0, 'resposta antiga não revela carta na tela')
  assert.equal(late.elements.get('#rewardOverlay').hidden, true)
})
