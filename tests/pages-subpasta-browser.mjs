// Apresentação hospedada como arquivos estáticos numa subpasta, como no GitHub Pages (etapa 11).
// Serve o artefato de `npm run build:pages` (dist-pages/) só sob /Bau-das-Lendas/, sem fallback para
// o index.html (tests/servidor-estatico.mjs), sem os cabeçalhos do preview e com a API bloqueada. Confere:
//  - o artefato (scripts/pages.mjs: referências existentes e dentro da base);
//  - recursos obrigatórios com status 200, tipo MIME certo e corpo que não é HTML; 404 real no que falta;
//    "/Bau-das-Lendas" → 301; nada servido fora da base;
//  - entrada e aviso; casa (iframe dentro da base, ida e volta pelo Álbum); câmera simulada lendo o QR
//    impresso, três baús, virar a carta, luz apagada ao fim, trilhas encerradas ao sair; Álbum com o 1º
//    contador já certo (3/60 e 60/60), arte servida da base, clique na arte ilustrada = uma face;
//    recarregar começa do zero; acesso direto à casa, à câmera antiga e à câmera da apresentação
//    continua dentro da base; ?album=1;
//  - no fim: nenhum pedido fora da base, nenhum 404 além dos provocados, nenhum pedido à API, nenhum
//    pageerror.
// Uso: npm run build:pages && npm run test:pages
//   BAU_PAGES_SAIDA (dist-pages), BAU_TEST_BASE (/Bau-das-Lendas/), BAU_TEST_PORTA_PAGES (5190)
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gerarPng, matrizDoQr } from '../scripts/gerar-qr-apresentacao.mjs'
import { verificarArtefato } from '../scripts/pages.mjs'
import { criarDiagnostico } from './diagnostico.mjs'
import { servirEstatico } from './servidor-estatico.mjs'

const PASTA = process.env.BAU_PAGES_SAIDA || 'dist-pages'
const BASE = process.env.BAU_TEST_BASE || '/Bau-das-Lendas/'
const PORTA = Number(process.env.BAU_TEST_PORTA_PAGES || 5190)
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
if (!existsSync(join(PASTA, 'index.html'))) { console.error('Compile antes: npm run build:pages'); process.exit(1) }

const servidor = await servirEstatico({ pasta: PASTA, porta: PORTA, base: BASE })
const origem = servidor.origem, site = origem + BASE
const diag = await criarDiagnostico({ suite: 'pages-subpasta', origem: site, build: { pasta: PASTA, base: BASE },
  navegador: { motor: 'chromium', headless: true, args: gpu, servidor: 'estático, sem fallback, sem cabeçalhos do preview' } })
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }
const acao = d => diag.acao(d), verifica = d => diag.verificacao(d)
const provocados = new Set()                                     // 404/301 pedidos de propósito pelo teste
const apiPedidos = [], erros = []

const dataUrl = buffer => `data:image/png;base64,${buffer.toString('base64')}`
const QRS = [dataUrl(readFileSync('IMPRESSAO/QR-APRESENTACAO.png')), dataUrl(gerarPng(matrizDoQr('https://example.com/nao-e-do-bau')))]
// Câmera simulada (em todos os quadros): canvas com o QR impresso; trilhas guardadas para conferir o fim.
function cameraSimulada({ qrs }) {
  window.__camera = { streams: [], atual: 0 }
  if (!navigator.mediaDevices) return
  navigator.mediaDevices.getUserMedia = async () => {
    // Imagens criadas no pedido e esperadas pelo "load" (decode() de uma imagem criada no início do
    // documento chegou a rejeitar com "cannot be decoded" numa segunda abertura).
    const imagens = await Promise.all(qrs.map(src => new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = src })))
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720
    const x = c.getContext('2d')
    const pintar = () => { x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 1280, 720); x.imageSmoothingEnabled = false; x.drawImage(imagens[window.__camera.atual], 390, 110, 500, 500) }
    pintar(); setInterval(pintar, 66)
    const s = c.captureStream(15); window.__camera.streams.push(s)
    try { (window.parent.__trilhas ||= []).push(...s.getTracks()) } catch { /* mesma origem */ }
    return s
  }
}
// Primeiro valor do contador do Álbum ao montar (sem "—/60" com a coleção pronta: etapa 10.4).
function observarContador() {
  if (window.top !== window) return
  window.__contadores = []
  new MutationObserver(() => {
    const v = document.querySelector('.grimorio-progresso strong')?.textContent.trim() || null
    if (v !== (window.__contadores.at(-1) ?? null)) window.__contadores.push(v)
  }).observe(document, { subtree: true, childList: true, characterData: true })
}

const aviso = page => page.getByRole('dialog', { name: 'Modo de testes do Baú das Lendas' })
const menu = page => page.getByRole('navigation', { name: 'Principal' })
const topo = async page => Number(/(\d+)\/60/.exec(await page.locator('.selo-apresentacao').textContent())?.[1])
async function dispensarAviso(page) {
  await aviso(page).waitFor()
  await aviso(page).getByRole('button', { name: 'Entendi, continuar' }).click()
  await aviso(page).waitFor({ state: 'detached' })
}
async function quadroCamera(page) {
  const iframe = page.locator('iframe.camera-moldura')
  await iframe.waitFor()
  const frame = await (await iframe.elementHandle()).contentFrame()
  await frame.waitForURL(u => new URL(u).pathname === `${BASE}ra-apresentacao.html`)
  await frame.waitForFunction(() => Number(document.documentElement.dataset.rodada) > 0)
  return frame
}
async function abrirCameraIniciada(page) {
  await menu(page).getByRole('button', { name: 'Câmera' }).click()
  const frame = await quadroCamera(page)
  await frame.locator('#start').click()
  await frame.waitForFunction(() => document.documentElement.dataset.camera === 'ativa' && document.documentElement.dataset.leitura === 'ativa', null, { timeout: 20000 })
  return frame
}
async function fecharCamera(page, frame) {
  await frame.locator('#home').click()
  await page.locator('iframe.camera-moldura').waitFor({ state: 'detached', timeout: 15000 })
}
async function esperarCasa(page) {
  await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit, null, { timeout: 60000 })
  await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 60000 })
  return page.frame({ url: u => new URL(u).pathname === `${BASE}casa/index.html` })
}

const browser = await chromium.launch({ headless: true, args: gpu })
let falha = null
try {
  await diag.etapa('artefato', async () => {
    const { problemas, conferidas } = verificarArtefato(PASTA, BASE)
    assert.deepEqual(problemas, [])
    ok(`artefato ${PASTA}/ (base ${BASE}): ${conferidas} referências de HTML, CSS, importmap e import() existentes e dentro da base`)
  })

  await diag.etapa('recursos-e-404', async () => {
    const indice = readFileSync(join(PASTA, 'index.html'), 'utf8')
    const bundle = /src="([^"]+\.js)"/.exec(indice)[1], estilo = /href="([^"]+assets\/[^"]+\.css)"/.exec(indice)[1]
    const fonte = /url\(([^)]+\.woff2)\)/.exec(readFileSync(join(PASTA, 'fontes/fontes-site.css'), 'utf8'))[1]
    const RECURSOS = [
      ['', 'text/html'], ['ra-apresentacao.html', 'text/html'], ['casa/index.html', 'text/html'], [bundle.slice(BASE.length), 'text/javascript'],
      [estilo.slice(BASE.length), 'text/css'], ['ra-apresentacao.js', 'text/javascript'], ['ra-leitor.js', 'text/javascript'],
      ['caminhos.js', 'text/javascript'], ['qr-tracker.js', 'text/javascript'], ['vendor/three.module.min.js', 'text/javascript'],
      ['vendor/jsQR.js', 'text/javascript'], ['vendor/addons/loaders/GLTFLoader.js', 'text/javascript'], ['modelos/bau.glb', 'model/gltf-binary'],
      ['fontes/fontes-site.css', 'text/css'], [`fontes/${fonte}`, 'font/woff2'], ['lendas-ra.json', 'application/json'], ['raridades.json', 'application/json'],
      ['casa/js/main.js', 'text/javascript'], ['casa/css/estilo.css', 'text/css'], ['casa/img/cartas/loira-320.webp', 'image/webp'],
      ['casa/img/verso-boitata.svg', 'image/svg+xml'], ['entrada/entrada-1280.webp', 'image/webp'],
    ]
    for (const [caminho, tipo] of RECURSOS) {
      const r = await fetch(site + caminho)
      const corpo = Buffer.from(await r.arrayBuffer())
      assert.equal(r.status, 200, `${caminho}: status ${r.status}`)
      assert.ok(r.headers.get('content-type').startsWith(tipo), `${caminho}: tipo ${r.headers.get('content-type')}`)
      if (tipo !== 'text/html') assert.ok(!/^\s*<!doctype html/i.test(corpo.subarray(0, 64).toString()), `${caminho}: HTML no lugar do recurso`)
    }
    verifica('404 real, sem index.html no lugar; base sem barra → 301; nada fora da base')
    for (const caminho of [`${BASE}nao-existe.js`, `${BASE}casa/js/nao-existe.js`, '/index.html', '/ra-apresentacao.html', BASE.replace(/\/$/, '')]) provocados.add(caminho)
    for (const caminho of [`${BASE}nao-existe.js`, `${BASE}casa/js/nao-existe.js`]) {
      const r = await fetch(origem + caminho)
      assert.equal(r.status, 404, caminho); assert.ok(!/<html/i.test(await r.text()), `${caminho}: 404 com HTML`)
    }
    for (const caminho of ['/index.html', '/ra-apresentacao.html']) assert.equal((await fetch(origem + caminho)).status, 404, `${caminho} fora da base`)
    const r = await fetch(origem + BASE.replace(/\/$/, ''), { redirect: 'manual' })
    assert.equal(r.status, 301); assert.equal(r.headers.get('location'), BASE)
    ok(`${RECURSOS.length} recursos obrigatórios com 200, tipo MIME certo e sem HTML disfarçado; 404 real no que falta; fora da base, 404; "${BASE.replace(/\/$/, '')}" → 301`)
  })

  const ctx = await diag.contexto(browser, 'pages', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  await ctx.route('**/api/**', rota => { apiPedidos.push(rota.request().url()); return rota.abort() })
  await ctx.addInitScript(cameraSimulada, { qrs: QRS })
  await ctx.addInitScript(observarContador)
  const page = await ctx.newPage()
  page.on('pageerror', e => erros.push(e.message))

  await diag.etapa('entrada', async () => {
    acao('abrir a apresentação na subpasta')
    await page.goto(site)
    await dispensarAviso(page)
    assert.equal(await topo(page), 0)
    assert.match(await page.title(), /Modo de apresentação/)
    await page.waitForFunction(() => document.fonts.status === 'loaded')
    assert.ok(servidor.registro.some(r => r.url.startsWith(`${BASE}entrada/`) && r.status === 200), 'imagem da entrada servida da base')
    assert.ok(servidor.registro.some(r => r.url.startsWith(`${BASE}fontes/`) && r.url.endsWith('.woff2') && r.status === 200), 'fonte servida da base')
    ok('entrada: aviso de modo de testes, 0/60, imagens da entrada e fontes servidas da subpasta')
  })

  await diag.etapa('casa', async () => {
    acao('Entrar na casa')
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    let casa = await esperarCasa(page)
    assert.ok(new URL(await page.locator('.casa-moldura').getAttribute('src'), site).pathname.startsWith(`${BASE}casa/index.html`))
    await casa.evaluate(() => Bau.corredor.entrar())
    await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 60000 })
    await casa.evaluate(() => Bau.corredor.irPara(3))
    await casa.waitForFunction(() => Bau.corredor.estado.i === 3 && document.querySelector('.carta.foco'))
    assert.equal(await casa.evaluate(() => Bau.ROTAS.ra), `${BASE}ra.html`)
    acao('quadro em foco → Álbum → Fechar → casa de novo')
    const nome = await casa.evaluate(() => Bau.lendas[3].nome)
    await casa.evaluate(() => Bau.abrirDossie(3))
    await page.locator('.grimorio-fechar').waitFor()
    await page.getByText(new RegExp(`${nome} ainda não está na coleção`)).waitFor()
    await page.locator('.grimorio-fechar').click()
    casa = await esperarCasa(page)
    assert.ok(new URL(page.url()).pathname.startsWith(BASE), `página fora da base: ${page.url()}`)
    ok('casa: iframe dentro da base, catálogo e corredor carregados; quadro → Álbum → casa de volta, sem sair da subpasta')
  })

  await diag.etapa('camera', async () => {
    const frame = await abrirCameraIniciada(page)
    await frame.waitForFunction(() => document.documentElement.dataset.bau === 'glb', null, { timeout: 20000 })
    for (let n = 1; n <= 3; n++) {
      acao(`baú ${n}`)
      await frame.locator('#openChest').waitFor({ state: 'visible', timeout: 15000 })
      await frame.locator('#openChest').click()
      await frame.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 15000 })
      assert.equal(await frame.evaluate(() => document.documentElement.dataset.brilho), 'apagado')
      const antes = await frame.locator('#flipLabel').textContent()
      await frame.locator('#cardStage .carta2').click()
      await frame.waitForFunction(t => document.querySelector('#flipLabel').textContent !== t, antes)
      const img = frame.locator('#cardStage .carta2-arte')
      if (await img.count()) assert.ok(new URL(await img.getAttribute('src'), site).pathname.startsWith(BASE), 'arte da carta servida da base')
      await frame.locator('#rescanButton').click()                    // NOVO BAÚ (o painel da carta cobre a câmera)
      await frame.locator('#rewardOverlay').waitFor({ state: 'hidden' })
    }
    assert.equal(await topo(page), 3)
    for (const f of ['vendor/jsQR.js', 'vendor/three.module.min.js', 'vendor/addons/loaders/GLTFLoader.js', 'modelos/bau.glb', 'ra-leitor.js'])
      assert.ok(servidor.registro.some(r => r.url === BASE + f && r.status === 200), `${f} carregado da base`)
    await fecharCamera(page, frame)
    assert.ok(await page.evaluate(() => (window.__trilhas || []).length > 0 && window.__trilhas.every(t => t.readyState === 'ended')), 'trilhas da câmera encerradas')
    ok('câmera: iframe na subpasta, QR impresso lido, baú GLB, 3 baús com carta virando e luz apagada ao fim; jsQR, Three.js, GLTFLoader e bau.glb da base; trilhas encerradas ao sair')
  })

  await diag.etapa('album', async () => {
    await page.evaluate(() => { window.__contadores = [] })
    await menu(page).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio').waitFor()
    assert.equal((await page.evaluate(() => window.__contadores.filter(Boolean)))[0], '3/60', 'primeiro contador ao montar')
    await page.getByRole('button', { name: 'Próxima folha' }).click()
    assert.equal(await page.locator('.posicao.revelada').count(), 3)
    await page.locator('.grimorio-fechar').click()
    ok('Álbum: já monta com 3/60 (sem "—/60") e 3 posições reveladas; coleção preservada entre Câmera, Álbum e casa')
  })

  await diag.etapa('colecao-completa', async () => {
    const frame = await abrirCameraIniciada(page)
    acao('57 pedidos pelo protocolo da câmera (completa as 60)')
    await frame.evaluate(async ({ origem }) => {
      const rodada = Number(document.documentElement.dataset.rodada)
      await new Promise((fim, falha) => {
        let n = 0
        setTimeout(() => falha(Error(`só ${n} de 57 respostas de sorteio em 20 s`)), 20000)
        addEventListener('message', ev => { if (ev.source === parent && ev.data?.tipo === 'sorteio' && ++n === 57) fim() })
        // Chaves no formato aceito pela página (8 a 64 caracteres); fora dele, o pedido é ignorado.
        for (let i = 0; i < 57; i++) parent.postMessage({ bau: true, tipo: 'sortear', chave: `pages-${String(i).padStart(4, '0')}`, rodada }, origem)
      })
    }, { origem })
    assert.equal(await topo(page), 60)
    await fecharCamera(page, frame)
    await page.evaluate(() => { window.__contadores = [] })
    await menu(page).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio').waitFor()
    assert.equal((await page.evaluate(() => window.__contadores.filter(Boolean)))[0], '60/60', 'primeiro contador ao montar')
    acao('carta ilustrada 011: arte servida da base; clique na arte = uma face')
    await page.getByRole('button', { name: 'Próxima folha' }).click()
    await page.locator('.posicao[data-posicao="11"]').click()
    await page.locator('.inspecao-carta').waitFor()
    const arte = page.locator('.inspecao-carta .carta2-arte')
    await page.waitForFunction(() => { const i = document.querySelector('.inspecao-carta .carta2-arte'); return i && i.complete && i.naturalWidth > 0 })
    assert.ok(new URL(await arte.getAttribute('src'), site).pathname.startsWith(`${BASE}casa/img/`))
    const face = async () => ({ Frente: 1, Verso: 2 })[/(Frente|Verso)\s*$/.exec(await page.locator('.inspecao-topo small').textContent())?.[1]]
    assert.equal(await face(), 1)
    await arte.click()
    assert.equal(await face(), 2)
    await page.waitForTimeout(900)       // janela da animação de virar (0,7 s) + margem: nenhuma segunda virada
    assert.equal(await face(), 2)
    await page.keyboard.press('Escape')
    await page.locator('.inspecao-carta').waitFor({ state: 'detached' })
    ok('coleção completa: 60/60 já na montagem do Álbum; arte da carta 011 carregada da base; clique na arte avança uma face, sem segunda virada')
  })

  await diag.etapa('recarregar-e-acesso-direto', async () => {
    acao('recarregar')
    await page.reload()
    await dispensarAviso(page)
    assert.equal(await topo(page), 0)
    acao('?album=1')
    await page.goto(`${site}?album=1`)
    await dispensarAviso(page)
    await page.locator('.grimorio').waitFor()
    for (const [caminho, rotulo] of [['casa/index.html', 'casa aberta sozinha'], ['ra.html', 'câmera do site normal']]) {
      acao(`acesso direto: ${caminho}`)
      await page.goto(site + caminho)
      await page.waitForURL(u => new URL(u).pathname === BASE, { timeout: 15000 })
      await dispensarAviso(page)
      ok(`acesso direto a ${BASE}${caminho} (${rotulo}) volta ao início dentro da base`)
    }
    acao('acesso direto: ra-apresentacao.html')
    await page.goto(`${site}ra-apresentacao.html`)
    await page.locator('#isolada').waitFor({ state: 'visible' })
    const link = await page.locator('#isolada a').getAttribute('href')
    assert.equal(new URL(link, page.url()).pathname, BASE)
  })
  ok('recarregar começa do zero; ?album=1 abre o Álbum; a câmera da apresentação aberta sozinha não liga e oferece o início dentro da base')

  await diag.etapa('pedidos', async () => {
    verifica('nenhum pedido fora da base, nenhum 404 não provocado, nenhum pedido à API, nenhum pageerror')
    const fora = servidor.registro.filter(r => !r.url.startsWith(BASE) && !provocados.has(r.url))
    const quebrados = servidor.registro.filter(r => r.status >= 400 && !provocados.has(r.url))
    assert.deepEqual(fora, []); assert.deepEqual(quebrados, []); assert.deepEqual(apiPedidos, []); assert.deepEqual(erros, [])
    diag.log(`pedidos ao servidor: ${servidor.registro.length}`)
  })
  ok(`${servidor.registro.length} pedidos ao servidor: todos dentro de ${BASE}, nenhum 404 além dos provocados, nenhum pedido à API, nenhum erro de página`)
  await diag.fechar(ctx)
} catch (erro) { falha = erro }

await diag.finalizar(falha)
await browser.close().catch(() => {})
await servidor.fechar()
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações da hospedagem em subpasta passaram. Registro: ${diag.pasta}`)
