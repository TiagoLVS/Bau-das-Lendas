// Etapa 16 — celular SEM casa: entrada direta (Câmera, Álbum, progresso e última carta) e nenhuma parte do
// cenário (jardim/corredor) criada ou baixada. Roda contra o artefato do Pages (apresentação sob
// /Bau-das-Lendas/, servidor estático sem fallback e sem API).
//
// Durante TODO o percurso, registra: pedidos de rede (por caminho), iframes criados (MutationObserver
// desde o primeiro script da página) e trilhas de câmera abertas/encerradas. Exige:
//  - zero iframe da casa (…/casa/index.html) e zero pedido a recursos EXCLUSIVOS do cenário: tudo em /casa/
//    exceto /casa/img/cartas/ (ilustrações das cartas, compartilhadas com o Álbum e a recompensa);
//  - zero pedido à API.
// Percurso (celular 390 × 844, toque): entrada → 30 s em repouso → Álbum → carta → fechar → Início →
// Câmera (QR impresso, câmera simulada) → abrir baú → virar → VER NO ÁLBUM → Início, 3 vezes (a última carta
// muda para a mais recente e o contador sobe junto) → Reiniciar → girar → segundo plano → recarregar.
// Também: tamanhos de celular (sem rolagem lateral, ações alcançáveis, sem sobreposição), teclado/Escape,
// diagnóstico de versão, computador com mouse (inclusive janela estreita) recebendo a casa, e Firefox
// (opcional) com e sem ponteiro grosso.
// Uso: npm run build:pages && node tests/movel-sem-casa-browser.mjs
// new-implements: o build do Pages não existe nesta branch; o equivalente para o site NORMAL (conta, API, cota)
//   é tests/movel-sem-casa-normal-browser.mjs (migração de 16/12/2026). Este arquivo fica como referência da origem.
//   BAU_PAGES_SAIDA=<pasta>  BAU_TEST_PORTA_MOVEL=5198  BAU_TEST_FIREFOX=/snap/bin/firefox
//   BAU_TEST_VIDEO=<pasta>   grava um vídeo curto do percurso móvel completo
import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { existsSync, readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { servirEstatico } from './servidor-estatico.mjs'

const PASTA = process.env.BAU_PAGES_SAIDA || 'dist-pages'
const BASE = '/Bau-das-Lendas/'
const PORTA = Number(process.env.BAU_TEST_PORTA_MOVEL || 5198)
const FIREFOX = process.env.BAU_TEST_FIREFOX || ''
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
if (!existsSync(join(PASTA, 'index.html'))) { console.error('Compile antes: npm run build:pages (ou BAU_PAGES_SAIDA=<pasta>)'); process.exit(1) }

const servidor = await servirEstatico({ pasta: PASTA, porta: PORTA, base: BASE })
const site = servidor.origem + BASE
const diag = await criarDiagnostico({ suite: 'movel-sem-casa', origem: site, build: { pasta: PASTA, base: BASE },
  navegador: { motor: FIREFOX ? 'chromium + firefox' : 'chromium', headless: true, args: gpu } })
const capturas = join(diag.pasta, 'capturas'); mkdirSync(capturas, { recursive: true })
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }
const QR = `data:image/png;base64,${readFileSync('IMPRESSAO/QR-APRESENTACAO.png').toString('base64')}`

// Recurso exclusivo do cenário: qualquer coisa em <base>casa/ exceto as ilustrações das cartas.
const exclusivoDaCasa = caminho => caminho.startsWith(`${BASE}casa/`) && !caminho.startsWith(`${BASE}casa/img/cartas/`)

// Em todos os quadros: iframes criados (desde o 1º script) e trilhas de câmera (registradas no topo).
function sondas(src) {
  const topo = (() => { try { return window.top } catch { return window } })()
  if (window === topo) {
    window.__iframes = []
    new MutationObserver(lista => lista.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType === 1) [n, ...n.querySelectorAll?.('iframe') ?? []].filter(x => x.tagName === 'IFRAME').forEach(f => window.__iframes.push(f.getAttribute('src') || ''))
    }))).observe(document, { childList: true, subtree: true })
    window.__trilhas = []
  }
  if (!navigator.mediaDevices) return
  navigator.mediaDevices.getUserMedia = async () => {
    const i = new Image(); i.src = src; await i.decode()
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d')
    const pintar = () => { x.fillStyle = '#7d7d7d'; x.fillRect(0, 0, 1280, 720); x.imageSmoothingEnabled = false; x.drawImage(i, 390, 110, 500, 500) }
    pintar(); setInterval(pintar, 60)
    const fluxo = c.captureStream(15)
    try { topo.__trilhas.push(...fluxo.getTracks()) } catch { /* sem acesso ao topo */ }
    return fluxo
  }
}

async function contexto(browser, nome, opcoes, registro) {
  const ctx = await diag.contexto(browser, nome, opcoes)
  await ctx.addInitScript(sondas, QR)
  ctx.on('request', r => registro.push(new URL(r.url()).pathname))
  return ctx
}
async function dispensarAviso(page) {
  const dlg = page.getByRole('dialog', { name: 'Modo de testes do Baú das Lendas' })
  await dlg.waitFor()
  await dlg.getByRole('button', { name: 'Entendi, continuar' }).click()
  await dlg.waitFor({ state: 'detached' })
}
const menu = page => page.getByRole('navigation', { name: 'Principal' })
const resumo = page => page.evaluate(() => ({
  progresso: document.querySelector('.resumo-progresso')?.textContent.replace(/\s+/g, ' ').trim() ?? null,
  ultima: document.querySelector('.resumo-ultima-nome')?.textContent ?? null,
  vazio: Boolean(document.querySelector('.resumo-vazio')),
  cabecalho: document.querySelector('.selo-apresentacao small')?.textContent.match(/(\d+)\s*\/\s*60/)?.[1] ?? null,
}))
async function revelar(page) {
  await menu(page).getByRole('button', { name: 'Câmera' }).click()
  const fr = await (await page.locator('iframe.camera-moldura').elementHandle()).contentFrame()
  await fr.waitForFunction(() => Number(document.documentElement.dataset.rodada) > 0)
  await fr.locator('#start').click()
  await fr.locator('#openChest').waitFor({ state: 'visible', timeout: 30000 })
  await fr.locator('#openChest').click()
  await fr.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 20000 })
  await fr.locator('#cardStage .carta2').waitFor()
  return fr
}
function conferirSemCasa(rotulo, pedidos, page) {
  const casa = pedidos.filter(exclusivoDaCasa)
  assert.deepEqual(casa, [], `${rotulo}: pedidos a recursos exclusivos da casa: ${casa.slice(0, 5)}`)
  return page.evaluate(() => window.__iframes.slice()).then(ifr => {
    const daCasa = ifr.filter(s => /casa\/index\.html/.test(s))
    assert.deepEqual(daCasa, [], `${rotulo}: iframe da casa criado`)
    assert.equal(pedidos.filter(p => p.startsWith(`${BASE}api/`) || p.startsWith('/api/')).length, 0, `${rotulo}: pedido à API`)
    return ifr
  })
}

const browser = await chromium.launch({ headless: true, args: gpu })
let falha = null
try {
  // 1. Percurso móvel completo (com vídeo opcional).
  await diag.etapa('percurso-movel', async () => {
    const pedidos = []
    const video = process.env.BAU_TEST_VIDEO ? { recordVideo: { dir: process.env.BAU_TEST_VIDEO, size: { width: 390, height: 844 } } } : {}
    const ctx = await contexto(browser, 'movel-390x844', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference', ...video }, pedidos)
    const page = await ctx.newPage()
    const erros = []; page.on('pageerror', e => erros.push(e.message))
    await page.goto(site)
    await dispensarAviso(page)
    assert.equal(await page.evaluate(() => document.documentElement.dataset.experiencia), 'direta')
    assert.equal(await page.getByRole('button', { name: /Entrar na casa/ }).count(), 0, 'sem "Entrar na casa" no celular')
    const abrir = page.getByRole('button', { name: /Abrir câmera/ }), album = page.getByRole('button', { name: /Ver álbum/ })
    for (const b of [abrir, album]) {
      const r = await b.boundingBox()
      assert.ok(r && r.height >= 44 && r.y >= 0 && r.y + r.height <= 844, `ação visível e tocável: ${JSON.stringify(r)}`)
    }
    const r0 = await resumo(page)
    assert.match(r0.progresso, /^0\/60/); assert.ok(r0.vazio, 'estado vazio antes da 1ª carta'); assert.equal(r0.ultima, null)
    await page.screenshot({ path: join(capturas, 'entrada-390x844-vazia.png') })

    // 30 s em repouso: nada da casa, nenhum laço pedindo quadros além das duas chamas em CSS.
    await page.waitForTimeout(30000)
    await conferirSemCasa('repouso de 30 s', pedidos, page)

    // Álbum → carta → fechar → Início
    await album.click()
    await page.locator('.grimorio-fechar').waitFor({ timeout: 15000 })
    await page.locator('.grimorio-fechar').click()
    await menu(page).getByRole('button', { name: 'Início' }).click()
    await conferirSemCasa('Álbum e volta', pedidos, page)

    // 3 ciclos: Câmera → baú → virar → VER NO ÁLBUM → fechar → Início; última carta = a mais recente.
    const recebidas = []
    for (let k = 1; k <= 3; k++) {
      const fr = await revelar(page)
      const id = await fr.locator('#cardStage .carta2').getAttribute('data-legend-id')
      recebidas.push(id)
      await fr.locator('#cardStage .carta2').tap()
      await fr.locator('#verNoAlbum').click()
      await page.locator('.inspecao-carta .carta2').waitFor({ timeout: 15000 })
      assert.equal(await page.locator('.inspecao-carta .carta2').getAttribute('data-legend-id'), id)
      await page.keyboard.press('Escape')                       // fecha a carta
      await page.locator('.grimorio-fechar').click()
      if (await page.locator('.limiar').count() === 0 || await page.getByRole('button', { name: /Abrir câmera/ }).count() === 0) await menu(page).getByRole('button', { name: 'Início' }).click()
      await page.getByRole('button', { name: /Abrir câmera/ }).waitFor()
      const r = await resumo(page)
      assert.match(r.progresso, new RegExp(`^${k}/60`), `ciclo ${k}: ${r.progresso}`)
      assert.equal(r.cabecalho, String(k), 'contador do cabeçalho igual ao da entrada')
      const esperado = await page.evaluate(i => document.querySelector('.resumo-ultima')?.getAttribute('aria-label') ?? '', id)
      assert.ok(r.ultima && esperado.includes(r.ultima), `ciclo ${k}: última carta mostrada`)
      // a última é a mais recente recebida (não a de maior número): confere pelo id aberto pelo destaque
      await page.locator('.resumo-ultima').click()
      await page.locator('.inspecao-carta .carta2').waitFor({ timeout: 15000 })
      assert.equal(await page.locator('.inspecao-carta .carta2').getAttribute('data-legend-id'), id, `ciclo ${k}: destaque abre a carta mais recente`)
      await page.keyboard.press('Escape'); await page.locator('.grimorio-fechar').click()
      await page.getByRole('button', { name: /Abrir câmera/ }).waitFor()
      await conferirSemCasa(`ciclo ${k}`, pedidos, page)
    }
    await page.screenshot({ path: join(capturas, 'entrada-390x844-com-cartas.png') })
    // câmera fechada: nenhuma trilha viva e nenhum iframe da câmera
    assert.equal(await page.locator('iframe.camera-moldura').count(), 0)
    const vivas = await page.evaluate(() => window.__trilhas.filter(t => t.readyState !== 'ended').length)
    assert.equal(vivas, 0, `trilhas de câmera ainda vivas: ${vivas}`)

    // Reiniciar: contador e destaque voltam juntos ao vazio, sem quadro intermediário incoerente.
    await page.evaluate(() => {
      window.__incoerente = 0
      new MutationObserver(() => {
        const p = document.querySelector('.resumo-progresso')?.textContent.match(/^\s*(\d+)/)?.[1]
        const temUltima = Boolean(document.querySelector('.resumo-ultima'))
        if (p !== undefined && (p === '0') === temUltima) window.__incoerente++
      }).observe(document.body, { childList: true, subtree: true, characterData: true })
    })
    await page.locator('.menu-reiniciar').click()
    await page.locator('.menu-reiniciar-sim').click()
    await page.waitForFunction(() => /^\s*0\/60/.test(document.querySelector('.resumo-progresso')?.textContent ?? ''))
    const rr = await resumo(page)
    assert.ok(rr.vazio && rr.ultima === null, 'reinício: estado vazio e sem última carta')
    assert.equal(await page.evaluate(() => window.__incoerente), 0, 'contador e destaque nunca divergiram')

    // Girar e segundo plano: continua sem casa.
    for (const [w, h] of [[844, 390], [390, 844]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400) }
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
    await page.waitForTimeout(500)
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')) })
    await page.waitForTimeout(500)
    assert.equal(await page.evaluate(() => document.documentElement.dataset.experiencia), 'direta')
    await conferirSemCasa('giro e segundo plano', pedidos, page)

    // Recarregar: começa do zero, com o aviso.
    await page.reload(); await dispensarAviso(page)
    assert.match((await resumo(page)).progresso, /^0\/60/)
    await conferirSemCasa('recarga', pedidos, page)
    assert.deepEqual(erros, [])
    const compartilhadas = pedidos.filter(p => p.startsWith(`${BASE}casa/img/cartas/`)).length
    await diag.fechar(ctx)
    ok(`celular 390×844: entrada direta (Abrir câmera e Ver álbum ≥ 44 px, sem "Entrar na casa"); 30 s em repouso; Álbum; 3 ciclos Câmera → baú → virar → VER NO ÁLBUM → Início com contador e última carta (a mais recente, aberta pelo destaque) juntos; câmera fechada sem trilhas vivas; Reiniciar sem estado incoerente; giro, segundo plano e recarga — ${pedidos.length} pedidos, 0 da casa (${compartilhadas} ilustrações de cartas em /casa/img/cartas/), 0 iframe da casa, 0 à API`)
  })

  // 2. Tamanhos: sem rolagem lateral; ações alcançáveis (rolando, se preciso); sem sobreposição.
  await diag.etapa('tamanhos', async () => {
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [412, 915], [568, 320], [844, 390]]) {
      const pedidos = []
      const ctx = await contexto(browser, `tam-${w}x${h}`, { viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, pedidos)
      const page = await ctx.newPage()
      await page.goto(site); await dispensarAviso(page)
      const m = await page.evaluate(() => {
        const r = s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, h: q.height } }
        const menu = document.querySelector('header.menu').getBoundingClientRect()
        return { sw: document.documentElement.scrollWidth, w: innerWidth, h: innerHeight, menuB: menu.bottom,
          abrir: r('.botao-principal'), album: r('.botao-secundario'), resumo: r('.resumo-colecao'), versao: r('.diagnostico-botao') }
      })
      assert.ok(m.sw <= m.w, `${w}×${h}: rolagem lateral (${m.sw})`)
      for (const k of ['abrir', 'album']) {
        const b = m[k]
        assert.ok(b && b.h >= 44 && b.l >= 0 && b.r <= m.w && b.t >= m.menuB - 1 && b.b <= m.h + 1, `${w}×${h} ${k}: ${JSON.stringify(b)} (menu até ${m.menuB})`)
      }
      assert.ok(!(m.abrir.l < m.album.r && m.abrir.r > m.album.l && m.abrir.t < m.album.b && m.abrir.b > m.album.t), `${w}×${h}: ações sobrepostas`)
      await page.screenshot({ path: join(capturas, `entrada-${w}x${h}.png`) })
      await conferirSemCasa(`${w}×${h}`, pedidos, page)
      await diag.fechar(ctx)
    }
    ok('320×568, 360×640, 390×844, 412×915, 568×320 e 844×390: sem rolagem lateral; Abrir câmera e Ver álbum ≥ 44 px, abaixo do cabeçalho e dentro da tela (rolando, se preciso), sem sobreposição; nada da casa')
  })

  // 3. Teclado, foco, Escape, diagnóstico e movimento reduzido.
  await diag.etapa('teclado-e-diagnostico', async () => {
    const pedidos = []
    const ctx = await contexto(browser, 'teclado', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, pedidos)
    const page = await ctx.newPage()
    await page.goto(site); await dispensarAviso(page)
    assert.match(await page.evaluate(() => document.activeElement?.textContent ?? ''), /Abrir câmera/, 'foco inicial em Abrir câmera')
    const chamas = await page.evaluate(() => [...document.querySelectorAll('.vela-chama')].map(e => getComputedStyle(e).animationName + '|' + getComputedStyle(e).animationPlayState + '|' + getComputedStyle(e).animationDuration))
    await page.getByRole('button', { name: 'Versão' }).click()
    const dlg = page.locator('dialog.diagnostico-dialogo')
    await page.waitForFunction(() => !/consultando/.test(document.querySelector('dialog.diagnostico-dialogo')?.textContent ?? 'consultando'))
    const texto = await dlg.textContent()
    assert.match(texto, /Versão[0-9a-f]{12}/); assert.match(texto, /direta/); assert.match(texto, /hover: nonetrue/)
    await page.keyboard.press('Escape')
    assert.equal(await dlg.evaluate(d => d.open), false, 'Escape fecha o diagnóstico')
    await page.getByRole('button', { name: /Ver álbum/ }).focus(); await page.keyboard.press('Enter')
    await page.locator('.grimorio-fechar').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /Abrir câmera/ }).waitFor()
    await conferirSemCasa('teclado', pedidos, page)
    await diag.fechar(ctx)
    ok(`teclado e diagnóstico: foco inicial em Abrir câmera; "Versão" mostra commit, experiência direta e consultas, e fecha com Escape; Ver álbum por Enter e Escape volta à entrada; chamas com movimento reduzido: ${chamas.join(', ')}`)
  })

  // 4. Computador com mouse (largo e estreito): a casa continua, só depois do pedido.
  await diag.etapa('computador', async () => {
    for (const [w, h] of [[1366, 768], [390, 844]]) {
      const pedidos = []
      const ctx = await contexto(browser, `pc-${w}x${h}`, { viewport: { width: w, height: h }, reducedMotion: 'reduce' }, pedidos)
      const page = await ctx.newPage()
      await page.goto(site); await dispensarAviso(page)
      assert.equal(await page.evaluate(() => document.documentElement.dataset.experiencia), 'casa', `${w}×${h} com mouse: computador`)
      await page.waitForTimeout(1500)
      assert.deepEqual(pedidos.filter(exclusivoDaCasa), [], 'a casa não é carregada antes do pedido')
      await page.getByRole('button', { name: /Entrar na casa/ }).click()
      await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.diagnostico?.pronta, null, { timeout: 60000 })
      assert.ok(pedidos.some(exclusivoDaCasa), 'depois do pedido, a casa é carregada')
      await diag.fechar(ctx)
    }
    ok('computador 1366×768 e janela estreita 390×844 com mouse: experiência "casa"; nada do cenário antes do pedido; "Entrar na casa" carrega a casa')
  })

  // 5. Firefox (opcional): ponteiro grosso sem hover → direta, sem casa; mouse → casa.
  if (FIREFOX) {
    await diag.etapa('firefox', async () => {
      for (const [rotulo, prefs, esperado] of [['ponteiro grosso sem hover', { 'ui.primaryPointerCapabilities': 1, 'ui.allPointerCapabilities': 1 }, 'direta'], ['mouse', {}, 'casa']]) {
        const ff = await firefox.launch({ channel: 'moz-firefox', executablePath: FIREFOX, headless: true, timeout: 90000, firefoxUserPrefs: prefs })
        try {
          const ctx = await ff.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
          const pedidos = []; ctx.on('request', r => pedidos.push(new URL(r.url()).pathname))
          await ctx.addInitScript(sondas, QR)
          const page = await ctx.newPage()
          await page.goto(site); await dispensarAviso(page)
          assert.equal(await page.evaluate(() => document.documentElement.dataset.experiencia), esperado)
          if (esperado === 'direta') {
            await page.getByRole('button', { name: /Ver álbum/ }).click(); await page.locator('.grimorio-fechar').click()
            await page.waitForTimeout(800)
            await conferirSemCasa('Firefox', pedidos, page)
            await page.screenshot({ path: join(capturas, 'firefox-entrada-390x844.png') })
          }
          await ctx.close()
          ok(`Firefox ${ff.version()} (${rotulo}): experiência ${esperado}${esperado === 'direta' ? ', sem pedidos nem iframe da casa' : ''}`)
        } finally { await ff.close() }
      }
    })
  }
} catch (erro) { falha = erro }

await diag.finalizar(falha)
await browser.close().catch(() => {})
await servidor.fechar()
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações do celular sem casa passaram. Registro: ${diag.pasta}`)
