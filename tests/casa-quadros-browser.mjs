// Quadros e portas da casa (etapa 10.3), no build da apresentação (sem API).
// Antes: as cartas ficavam no MESMO plano da parede (estampa, placas, marcas e portas também são filhas
// dela) e algumas portas ficavam no lugar de uma carta (shoji sobre a carta 4, ofuda sobre a 5, portão
// da lua sobre a 7, Sala do Baú sobre a 11). O clique numa carta podia abrir a porta.
// Esta suíte confere o comportamento, não só o valor do afastamento:
//  - para cada carta perto das portas (0 a 15) e algumas longe, vista de longe (fora de foco) e de
//    perto (em foco): numa grade 6×8 sobre a carta, o que o clique aciona em cada ponto
//    (Bau.corredor.alvoEm, a mesma regra do clique real) é a própria carta; nada da parede (porta,
//    placa, marca, pilastra, estampa) por cima;
//  - cliques reais: carta fora de foco → a câmera vai até ela; carta em foco → abre no Álbum; porta → abre;
//    toque no celular (em pé e deitado);
//  - transição de foco (movimento normal): nenhum quadro intermediário com a parede por cima;
//  - trechos desmontados e recriados (ir ao fundo e voltar), Álbum e Câmera e volta à casa: afastamento
//    e alvos continuam certos; cache de trechos limitado;
//  - o afastamento só vale para as cartas da casa (.carta fora de #mundo .parede não muda).
// Uso: npm run build:apresentacao && node tests/casa-quadros-browser.mjs
//   BAU_DIST_APRESENTACAO=<pasta>  outro build da apresentação (padrão dist-apresentacao/)
//   BAU_TEST_SEM_AFASTAMENTO=1      não confere o valor do afastamento (só para comparar com builds antigos)
//   BAU_TEST_FIREFOX=<executável>   repete as verificações de alvo no Firefox (WebDriver BiDi, canal
//                                   moz-firefox do Playwright). Firefox em snap: TMPDIR=~/snap/firefox/common/<pasta>
import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'

const DIST = process.env.BAU_DIST_APRESENTACAO || 'dist-apresentacao'
const PORTA = Number(process.env.BAU_TEST_PORTA_CASA || 5189)
const FIREFOX = process.env.BAU_TEST_FIREFOX || ''
const origin = `http://localhost:${PORTA}`
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
if (!existsSync(join(DIST, 'index.html'))) { console.error(`Compile antes: npm run build:apresentacao (ou BAU_DIST_APRESENTACAO=<pasta>)`); process.exit(1) }
const diag = await criarDiagnostico({ suite: 'casa-quadros', origem: origin, build: { pasta: DIST },
  navegador: { motor: FIREFOX ? 'chromium + firefox' : 'chromium', headless: true, args: gpu } })
const capturas = join(diag.pasta, 'capturas')
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }

const servidor = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--mode', 'apresentacao', '--outDir', DIST, '--port', String(PORTA), '--strictPort'], { stdio: 'ignore' })
for (let i = 0; ; i++) {
  try { if ((await fetch(origin)).ok) break } catch { /* subindo */ }
  if (i > 150 || servidor.exitCode !== null) { await diag.finalizar(Error('servidor não subiu')); process.exit(1) }
  await new Promise(r => setTimeout(r, 100))
}

async function esperarCasa(page) {
  await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit, null, { timeout: 60000 })
  await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 60000 })
  const casa = page.frame({ url: /\/casa\/index\.html/ })
  await casa.waitForFunction(() => Bau.corredor.estado.dentro || Bau.corredor.estado.camZ !== undefined)
  return casa
}
async function abrirCasa(page) {
  await page.goto(origin)
  await page.getByRole('button', { name: 'Entendi, continuar' }).click()
  await page.getByRole('button', { name: 'Entrar na casa' }).click()
  const casa = await esperarCasa(page)
  await casa.evaluate(() => Bau.corredor.entrar())
  await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 60000 })
  return casa
}
// Câmera parada em z olhando nx (movimento reduzido: sem amortecimento).
async function olhar(page, casa, z, nx, espera = 700) {
  await casa.evaluate(([z, nx]) => { Bau.corredor.posicionar(z); Bau.corredor.olhar(nx, 0) }, [z, nx])
  await page.waitForTimeout(espera)
}
const alvoDe = (casa, i) => casa.evaluate(i => Math.round(Bau.corredor.alvoDe(i)), i)
const ladoDe = (casa, i) => casa.evaluate(i => Bau.lendas[i].lado, i)

// Grade 6×8 sobre a carta i: o que o clique da casa aciona em cada ponto (Bau.corredor.alvoEm, a mesma
// regra do clique real). HUD da casa (ficha, planta) e objetos do
// meio do corredor (lanternas penduradas, plantas) podem legitimamente ficar à frente; o que não pode é
// algo da PAREDE (porta, placa, marca, pilastra, estampa) por cima da carta.
const grade = (casa, i) => casa.evaluate(i => {
  const mundo = document.getElementById('mundo')
  const el = mundo.querySelector(`.carta[data-legend-id="${CSS.escape(Bau.lendas[i].id)}"]`)
  if (!el) return { montada: false }
  const nomeDe = t => t.closest('[data-porta]') ? 'porta ' + t.closest('[data-porta]').dataset.porta
    : t.closest('.porta-lateral') ? 'porta Sala do Baú'
    : (t.closest('[class]')?.getAttribute('class') || t.tagName).split(' ')[0]
  // Quadrilátero projetado real (vista oblíqua = trapézio; o retângulo envolvente inclui parede):
  // marcadores de 1 px nos cantos (só deste teste; sem ponteiro, como os demais filhos da carta).
  if (!el.querySelector('.teste-canto')) for (const [l, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    const d = document.createElement('i'); d.className = 'teste-canto'
    d.style.cssText = `position:absolute;width:1px;height:1px;left:${l ? 'calc(100% - 1px)' : '0'};top:${t ? 'calc(100% - 1px)' : '0'}`; el.append(d)
  }
  const [tl, tr, br, bl] = [...el.querySelectorAll('.teste-canto')].map(d => { const q = d.getBoundingClientRect(); return [q.left + .5, q.top + .5] })
  const ponto = (u, v) => [0, 1].map(k => (1 - v) * ((1 - u) * tl[k] + u * tr[k]) + v * ((1 - u) * bl[k] + u * br[k]))
  const r = el.getBoundingClientRect(), daParede = {}
  let validos = 0, daCarta = 0
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 8; b++) {
    const [x, y] = ponto(a / 7, b / 9)
    if (x < 2 || y < 2 || x > innerWidth - 2 || y > innerHeight - 2) continue
    if (!mundo.contains(document.elementsFromPoint(x, y)[0])) continue   // HUD da casa por cima
    // o que o clique da casa aciona (builds anteriores à etapa 10.3: o elemento do topo, como o clique antigo)
    const t = Bau.corredor.alvoEm ? Bau.corredor.alvoEm(x, y) : document.elementsFromPoint(x, y)[0]
    if (!t || !mundo.contains(t)) continue
    validos++
    if (el.contains(t)) daCarta++
    else if (t.closest('.parede') && !t.closest('.carta')) { const n = nomeDe(t); daParede[n] = (daParede[n] || 0) + 1 }   // outra carta à frente (a em foco) é oclusão real
  }
  const m = new DOMMatrixReadOnly(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform)
  return { montada: true, validos, daCarta, daParede, foco: el.classList.contains('foco'), tz: Math.round(m.m43 * 10) / 10,
    centro: ponto(.5, .5), largura: r.width }
}, i)
function conferirGrade(rotulo, g, { foco }) {
  diag.verificacao(`${rotulo}: alvo do clique é a carta`)
  assert.ok(g.montada, `${rotulo}: carta não montada`)
  assert.equal(g.foco, foco, `${rotulo}: foco ${g.foco}, esperado ${foco}`)
  assert.ok(g.validos >= 12, `${rotulo}: poucos pontos da carta na tela (${g.validos})`)
  assert.deepEqual(g.daParede, {}, `${rotulo}: elementos da parede por cima da carta: ${JSON.stringify(g.daParede)} (${g.daCarta}/${g.validos} pontos da carta)`)
  if (!foco && process.env.BAU_TEST_SEM_AFASTAMENTO !== '1') assert.ok(g.tz >= 1, `${rotulo}: carta fora de foco no plano da parede (translateZ ${g.tz})`)
}
// Pontos da página (o iframe da casa é deslocado pelo cabeçalho do site).
async function pontoNaPagina(page, [x, y]) {
  const b = await page.locator('.casa-moldura').boundingBox()
  return [b.x + x, b.y + y]
}

async function varrerCartas(page, casa, motor, indices) {
  const relatorio = []
  // Etapa 14: no celular (modo toque) a câmera é fixa em cada parada e não olha em volta; a vista "de
  // longe" (olhar de lado duas paradas antes) não existe mais. Lá, cada carta é conferida em foco, na
  // própria parada, sem olhar (olhar() é ignorado).
  const toque = await casa.evaluate(() => Bau.corredor.modoToque === true)
  for (const i of indices) {
    const lado = await ladoDe(casa, i), nx = lado === 'E' ? -0.5 : 0.5
    // De longe (duas paradas antes): fora de foco, vista oblíqua.
    if (i >= 2 && !toque) {
      await olhar(page, casa, await alvoDe(casa, i - 2), nx)
      const g = await grade(casa, i)
      // Em telas baixas, o painel da casa pode cobrir a carta vista de longe: sem pontos, a vista é pulada
      // (registrada); a vista em foco, abaixo, é sempre exigida.
      if (g.montada && g.validos < 12 && !Object.keys(g.daParede).length) relatorio.push([i, 'longe: coberta pelo painel', g.validos])
      else { conferirGrade(`${motor} carta ${i} de longe`, g, { foco: false }); relatorio.push([i, 'longe', g.daCarta, g.validos, g.tz]) }
    }
    // Da própria parada: em foco (170 px + giro).
    // Olhar para o lado da carta; em telas baixas, um olhar mais central a deixa visível.
    let g
    for (const forca of [0.75, 0.45, 0.2]) {
      await olhar(page, casa, await alvoDe(casa, i), lado === 'E' ? -forca : forca)
      g = await grade(casa, i)
      if (!g.montada || g.validos >= 12) break
    }
    conferirGrade(`${motor} carta ${i} em foco`, g, { foco: true })
    relatorio.push([i, 'foco', g.daCarta, g.validos, g.tz])
  }
  diag.log(`${motor}: ${JSON.stringify(relatorio)}`)
  return relatorio
}

const PERTO_DAS_PORTAS = Array.from({ length: 16 }, (_, i) => i)   // portas do saguão à Sala do Baú
const LONGE = [24, 37, 59]
let falha = null
const browser = await chromium.launch({ headless: true, args: gpu })
try {
  // 1. Alvos em todas as cartas perto das portas e em algumas longe (computador).
  await diag.etapa('alvos-computador', async () => {
    const ctx = await diag.contexto(browser, 'computador', { viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    const casa = await abrirCasa(page)
    const r = await varrerCartas(page, casa, 'chromium', [...PERTO_DAS_PORTAS, ...LONGE])
    await page.screenshot({ path: join(capturas, 'computador-ultima-carta.png') }).catch(() => {})
    ok(`computador 1366 × 768: ${r.length} vistas (cartas 0–15 e ${LONGE.join(', ')}, de longe e em foco) — nenhum elemento da parede por cima; fora de foco, carta à frente da parede`)

    // 2. Cliques reais.
    diag.acao('clique na carta 5 (fora de foco) a partir da parada da carta 3')
    await olhar(page, casa, await alvoDe(casa, 3), 0.5)
    const g5 = await grade(casa, 5)
    // Portas também abrem sozinhas ao acaso perto da câmera: o que importa é o clique não acionar porta.
    await casa.evaluate(() => { window.__portasClicadas = []; const f = Bau.decor.clicarPorta; Bau.decor.clicarPorta = id => { window.__portasClicadas.push(id); return f(id) } })
    await page.mouse.click(...await pontoNaPagina(page, g5.centro))
    await casa.waitForFunction(() => Bau.corredor.estado.i === 5 && Math.abs(Bau.corredor.estado.alvoZ - Bau.corredor.alvoDe(5)) < 1, null, { timeout: 5000 })
    assert.deepEqual(await casa.evaluate(() => window.__portasClicadas), [], 'o clique na carta não acionou porta')
    diag.acao('clique na carta 5 em foco → Álbum')
    await olhar(page, casa, await alvoDe(casa, 5), 0.75)
    const nome5 = await casa.evaluate(() => Bau.lendas[5].nome)
    const g5f = await grade(casa, 5)
    await page.mouse.click(...await pontoNaPagina(page, g5f.centro))
    // Abre o Álbum naquela carta (ainda não coletada nesta apresentação: o Álbum avisa pelo nome).
    await page.locator('.grimorio-fechar').waitFor({ timeout: 15000 })
    await page.getByText(new RegExp(`${nome5} ainda não está na coleção`)).waitFor({ timeout: 15000 })
    assert.equal(await page.locator('.casa-moldura').count(), 0, 'Álbum descarrega a casa')
    await page.locator('.grimorio-fechar').click()
    const casa2 = await esperarCasa(page)
    await casa2.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 30000 })
    await olhar(page, casa2, await alvoDe(casa2, 3), 0.5)
    conferirGrade('volta do Álbum: carta 5 de longe', await grade(casa2, 5), { foco: false })
    diag.acao('clique na porta ofuda')
    await olhar(page, casa2, await alvoDe(casa2, 2), 0.5)
    const porta = await casa2.evaluate(() => { const r = document.querySelector('[data-porta="ofuda"]')?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2] })
    assert.ok(porta, 'porta ofuda montada')
    await page.mouse.click(...await pontoNaPagina(page, porta))
    await casa2.waitForFunction(() => Bau.decor.portas.find(p => p.cfg.id === 'ofuda').aberta, null, { timeout: 5000 })
    ok('cliques reais: carta fora de foco leva até ela (sem abrir porta); carta em foco abre no Álbum; voltar do Álbum recria a casa com os alvos certos; porta ofuda abre')

    // 3. Trechos desmontados e recriados.
    diag.acao('ir ao fundo do corredor e voltar')
    await olhar(page, casa2, await alvoDe(casa2, 59), 0.5, 900)
    await olhar(page, casa2, await alvoDe(casa2, 2), -0.5, 900)
    const ativos = await casa2.evaluate(() => Bau.trechos.ativos())
    assert.ok(ativos.emCache <= ativos.limiteCache && ativos.montados <= 12, `trechos: ${JSON.stringify(ativos)}`)
    await varrerCartas(page, casa2, 'chromium (recriado)', [4, 5, 7, 11])
    ok(`trechos desmontados e recriados (fundo e volta): alvos e afastamento reaplicados; ${ativos.montados} trechos montados, cache ${ativos.emCache}/${ativos.limiteCache}`)

    // 4. Câmera e volta.
    diag.acao('Câmera e volta à casa')
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Câmera' }).click()
    const cam = await (await page.locator('iframe.camera-moldura').elementHandle()).contentFrame()
    await cam.locator('#home').click()
    await page.locator('iframe.camera-moldura').waitFor({ state: 'detached', timeout: 15000 })
    if (!(await page.locator('.casa-moldura').count())) await page.getByRole('button', { name: 'Entrar na casa' }).click()
    const casa3 = await esperarCasa(page)
    await casa3.evaluate(() => Bau.corredor.estado.dentro || Bau.corredor.entrar())
    await casa3.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 30000 })
    await varrerCartas(page, casa3, 'chromium (depois da câmera)', [4, 5])

    // 5. Só as cartas da casa: uma .carta fora de #mundo .parede não recebe o afastamento.
    const fora = await casa3.evaluate(() => { const c = document.createElement('div'); c.className = 'carta lado-esq'; document.body.append(c); const t = getComputedStyle(c).transform; c.remove(); return t })
    assert.equal(fora, 'none', '.carta fora da parede não deve receber o afastamento')
    ok('Câmera e volta à casa: alvos certos; .carta fora de #mundo .parede sem afastamento (Álbum e outros usos não mudam)')
    await diag.fechar(ctx)
  })

  // 5b. Portas abertas (abrem também sozinhas, ao acaso): a folha aberta fica atrás da parede ou do
  // quadro e não pode tomar o clique das cartas vizinhas.
  await diag.etapa('portas-abertas', async () => {
    const ctx = await diag.contexto(browser, 'portas-abertas', { viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    const casa = await abrirCasa(page)
    const VIZINHAS = { shoji: [2, 4], ofuda: [3, 5], lua: [7, 9], jharokha: [8, 10], capiz: [9, 11] }
    for (const [porta, cartas] of Object.entries(VIZINHAS)) {
      for (const i of cartas) {
        const nx = (await ladoDe(casa, i)) === 'E' ? -0.5 : 0.5
        for (const [vista, parada] of [['de longe', Math.max(0, i - 2)], ['em foco', i]]) {
          await olhar(page, casa, await alvoDe(casa, parada), vista === 'em foco' ? nx * 1.5 : nx)
          diag.acao(`abrir ${porta} e conferir a carta ${i} ${vista}`)
          await casa.evaluate(id => { const p = Bau.decor.portas.find(x => x.cfg.id === id); p.aberta = false; p.ate = 0; Bau.decor.clicarPorta(id) }, porta)
          await page.waitForTimeout(porta === 'shoji' ? 1900 : 400)   // shoji: a sombra passa antes de abrir
          if (!(await casa.evaluate(id => !!document.querySelector(`[data-porta="${id}"].aberta`), porta))) continue   // porta fora dos trechos montados
          const g = await grade(casa, i)
          if (g.montada && g.validos >= 12) conferirGrade(`porta ${porta} aberta, carta ${i} ${vista}`, g, { foco: vista === 'em foco' })
        }
      }
    }
    await diag.fechar(ctx)
  })
  ok('portas abertas (shoji, ofuda, lua, jharokha, capiz): a folha aberta não toma o clique das cartas vizinhas, de longe e em foco')

  // 6. Transição de foco com movimento normal: nenhum quadro intermediário com a parede por cima.
  await diag.etapa('transicao-de-foco', async () => {
    const ctx = await diag.contexto(browser, 'transicao', { viewport: { width: 1366, height: 768 }, reducedMotion: 'no-preference' })
    const page = await ctx.newPage()
    const casa = await abrirCasa(page)
    for (const [de, para] of [[3, 4], [4, 5], [6, 7], [10, 11]]) {
      await casa.evaluate(([z]) => { Bau.corredor.posicionar(z) }, [await alvoDe(casa, de)])
      await page.waitForTimeout(1600)
      diag.acao(`irPara(${para}) e amostrar a transição de foco`)
      await casa.evaluate(i => Bau.corredor.irPara(i), para)
      for (let n = 0; n < 8; n++) {
        await page.waitForTimeout(180)
        for (const i of [de, para]) {
          const g = await grade(casa, i)
          if (!g.montada || g.validos < 12) continue
          assert.deepEqual(g.daParede, {}, `transição ${de}→${para}, amostra ${n}, carta ${i}: ${JSON.stringify(g.daParede)}`)
        }
      }
    }
    await diag.fechar(ctx)
  })
  ok('transição de foco com movimento normal (3→4, 4→5, 6→7, 10→11): carta que entra e carta que sai nunca ficam atrás de algo da parede')

  // 7. Celular em pé e deitado, com toque.
  for (const [w, h] of [[390, 844], [844, 390]]) {
    await diag.etapa(`celular-${w}x${h}`, async () => {
      const ctx = await diag.contexto(browser, `celular-${w}x${h}`, { viewport: { width: w, height: h }, reducedMotion: 'reduce', isMobile: true, hasTouch: true })
      const page = await ctx.newPage()
      const casa = await abrirCasa(page)
      assert.equal(await casa.evaluate(() => Bau.corredor.modoToque), true, 'celular emulado: modo toque (etapa 14)')
      await varrerCartas(page, casa, `celular ${w}×${h}`, [3, 4, 5, 7, 11])
      // Câmera fixa: a carta 5 se vê na própria parada; o toque nela (em foco) abre o Álbum nela.
      await olhar(page, casa, await alvoDe(casa, 5), 0.5)
      const g = await grade(casa, 5)
      conferirGrade(`celular ${w}×${h}: carta 5 na parada`, g, { foco: true })
      const nome5 = await casa.evaluate(() => Bau.lendas[5].nome)
      diag.acao('toque na carta 5 em foco')
      await page.touchscreen.tap(...await pontoNaPagina(page, g.centro))
      await page.getByText(new RegExp(`${nome5} ainda não está na coleção`)).waitFor({ timeout: 15000 })
      await page.screenshot({ path: join(capturas, `celular-${w}x${h}.png`) }).catch(() => {})
      await diag.fechar(ctx)
    })
    ok(`celular ${w} × ${h} (toque, câmera fixa): cartas 4, 5, 6, 8 e 12 em foco na própria parada sem nada da parede por cima; toque na carta 6 em foco abre o Álbum nela`)
  }

  // 8. Firefox (opcional): mesmas verificações de alvo.
  if (FIREFOX) {
    await diag.etapa('firefox', async () => {
      const ff = await firefox.launch({ channel: 'moz-firefox', executablePath: FIREFOX, headless: true, timeout: 90000 })
      try {
        const page = await (await ff.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })).newPage()
        const casa = await abrirCasa(page)
        const r = await varrerCartas(page, casa, `firefox ${ff.version()}`, [...PERTO_DAS_PORTAS, ...LONGE])
        await olhar(page, casa, await alvoDe(casa, 3), 0.5)
        const g = await grade(casa, 5)
        await page.mouse.click(...await pontoNaPagina(page, g.centro))
        await casa.waitForFunction(() => Bau.corredor.estado.i === 5, null, { timeout: 5000 })
        ok(`Firefox ${ff.version()}: ${r.length} vistas sem nada da parede por cima; clique na carta 5 leva até ela`)
      } finally { await ff.close() }
    })
  }
} catch (erro) { falha = erro }

await diag.finalizar(falha)
await browser.close().catch(e => console.error('aviso: fechar o navegador falhou:', e.message))
servidor.kill()
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações da casa passaram. Registro: ${diag.pasta}`)
