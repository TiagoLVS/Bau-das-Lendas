// Etapa 18 (16/12/2026): painel Fontes no Firefox de COMPUTADOR (canal moz-firefox do Playwright), câmera
// SINTÉTICA (PNG de IMPRESSAO/), links externos interceptados (nenhum site de fonte é aberto de verdade).
// Fluxo real: revelar na câmera → painel no verso → VER NO ÁLBUM → painel na mesma carta no Álbum, em 1366 × 768
// (NOVO BAÚ até sair carta com 2+ fontes, no máximo 12 aberturas) e 568 × 320. Em cada um: Enter abre Fontes
// dentro da carta, último link alcançável, clique/seleção na nota e link não viram, summary fecha, Escape fecha a carta.
// Não usa o atalho de 59 sorteios da suíte de cartas: no Firefox (BiDi) ele não respondeu.
// Uso (servir um dist-apresentacao ATUAL; não sobrescreva o servido — na etapa 18 rodou numa cópia do projeto com
// dist-apresentacao próprio, com o cwd nessa cópia):
//   BAU_TEST_FIREFOX=/usr/bin/firefox TMPDIR=~/snap/firefox/common/<pasta> node tests/fontes-firefox-browser.mjs
//   BAU_TEST_PORTA_FONTES (padrão 5197) · BAU_TEST_EVID (padrão tests/artifacts/etapa18-fontes-firefox)
// Não equivale a Firefox Android nem a celular físico.
import assert from 'node:assert/strict'
import { firefox } from '@playwright/test'
import { spawn } from 'node:child_process'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const FIREFOX = process.env.BAU_TEST_FIREFOX
if (!FIREFOX) { console.error('Defina BAU_TEST_FIREFOX=<executável do Firefox>'); process.exit(1) }
const PORTA = Number(process.env.BAU_TEST_PORTA_FONTES || 5197), origin = `http://localhost:${PORTA}`
const EVID = process.env.BAU_TEST_EVID || 'tests/artifacts/etapa18-fontes-firefox'; mkdirSync(EVID, { recursive: true })
const CAT = JSON.parse(readFileSync('public/lendas-ra.json', 'utf8'))
const pos = id => String(CAT.find(l => l.id === id).numero)
const QR = `data:image/png;base64,${readFileSync('IMPRESSAO/QR-APRESENTACAO.png').toString('base64')}`
const ok = m => console.log('ok -', m)

function cameraSimulada(src) {
  if (!navigator.mediaDevices) return
  navigator.mediaDevices.getUserMedia = async () => {
    const i = new Image(); i.src = src; await i.decode()
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d')
    const pintar = () => { x.fillStyle = '#7d7d7d'; x.fillRect(0, 0, 1280, 720); x.imageSmoothingEnabled = false; x.drawImage(i, 390, 110, 500, 500) }
    pintar(); setInterval(pintar, 60)
    return c.captureStream(15)
  }
}

const servidor = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--mode', 'apresentacao', '--port', String(PORTA), '--strictPort'], { stdio: 'ignore' })
for (let i = 0; ; i++) {
  try { if ((await fetch(origin)).ok) break } catch { }
  if (i > 100) throw Error('servidor não subiu')
  await new Promise(r => setTimeout(r, 100))
}

const externos = []
const ff = await firefox.launch({ channel: 'moz-firefox', executablePath: FIREFOX, headless: true, timeout: 90000 })
async function contexto(viewport) {
  const ctx = await ff.newContext({ viewport })
  await ctx.addInitScript(cameraSimulada, QR)
  await ctx.route(u => !u.href.startsWith(origin) && /^https?:/.test(u.href), r => {
    externos.push(r.request().url())
    r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>destino interceptado</title><p>ok</p>' })
  })
  return ctx
}
const menu = p => p.getByRole('navigation', { name: 'Principal' })
async function abrirSite(p) { await p.goto(origin); await p.getByRole('button', { name: 'Entendi, continuar' }).click() }
async function revelar(p) {
  await menu(p).getByRole('button', { name: 'Câmera' }).click()
  const fr = await (await p.locator('iframe.camera-moldura').elementHandle()).contentFrame()
  await fr.waitForFunction(() => Number(document.documentElement.dataset.rodada) > 0)
  await fr.locator('#start').click()
  await fr.locator('#openChest').waitFor({ state: 'visible', timeout: 30000 })
  await fr.locator('#openChest').click()
  await fr.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 20000 })
  await fr.locator('#cardStage .carta2').waitFor()
  return fr
}
const faceAlbum = async p => /(Frente|Verso)\s*$/.exec(await p.locator('.inspecao-topo small').textContent())?.[1]
const caixaEm = async (loc, deslocamento = { l: 0, t: 0 }) => {
  const q = await loc.evaluate(e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom } })
  return { l: q.l + deslocamento.l, t: q.t + deslocamento.t, r: q.r + deslocamento.l, b: q.b + deslocamento.t }
}
const contem = (a, b) => b.l >= a.l - 1 && b.t >= a.t - 1 && b.r <= a.r + 1 && b.b <= a.b + 1

// Verificações comuns ao painel, com `raiz` = escopo da carta e `face()` = face atual.
async function conferirPainel({ p, raiz, face, rotulo, desl = { l: 0, t: 0 }, esperadoFontes }) {
  const det = raiz.locator('.carta2-fontes'), sum = det.locator('summary'), ul = det.locator('ul')
  const carta = await caixaEm(raiz.locator('.carta2').first(), desl)
  // abrir pelo teclado
  await sum.focus(); await p.keyboard.press('Enter')
  assert.equal(await det.getAttribute('open'), '', `${rotulo}: Enter no summary abre`)
  assert.equal(await face(), 'Verso', `${rotulo}: abrir não vira`)
  const painel = await caixaEm(ul, desl)
  assert.ok(contem(carta, painel), `${rotulo}: painel dentro da carta ${JSON.stringify({ carta, painel })}`)
  assert.equal(await det.locator('li').count(), esperadoFontes, `${rotulo}: número de fontes`)
  // rolagem interna: o último link fica alcançável dentro do painel
  const rol = await ul.evaluate(e => ({ sh: e.scrollHeight, ch: e.clientHeight, ov: getComputedStyle(e).overflowY }))
  const ultimo = det.locator('li a').last()
  await ultimo.evaluate(e => e.scrollIntoView({ block: 'nearest' }))
  const rUlt = await caixaEm(ultimo, desl), rUl = await caixaEm(ul, desl)
  assert.ok(rUlt.t >= rUl.t - 1 && rUlt.t < rUl.b, `${rotulo}: último link visível no painel ${JSON.stringify({ rUlt, rUl })}`)
  const docRolou = await p.evaluate(() => document.scrollingElement.scrollTop)
  await p.screenshot({ path: join(EVID, `${rotulo}-fontes.png`) })
  // clique e seleção na nota
  const nota = det.locator('.carta2-fonte-nota').last()
  await nota.click()
  assert.equal(await face(), 'Verso', `${rotulo}: clique na nota não vira`)
  const rn = await caixaEm(nota, desl)
  await p.mouse.move(rn.l + 2, rn.t + 4); await p.mouse.down(); await p.mouse.move(rn.r - 4, rn.b - 3, { steps: 8 }); await p.mouse.up()
  const sel = await raiz.locator('.carta2').first().evaluate(() => String(getSelection()))
  assert.ok(sel.length > 10, `${rotulo}: texto da nota selecionado (${sel.length})`)
  assert.equal(await face(), 'Verso', `${rotulo}: selecionar não vira`)
  await raiz.locator('.carta2').first().evaluate(() => getSelection().removeAllRanges())
  // link: abre o destino esperado em outra aba, sem virar
  const href = await ultimo.getAttribute('href')
  assert.equal(await ultimo.getAttribute('target'), '_blank')
  const aba = p.context().waitForEvent('page', { timeout: 10000 })
  await ultimo.click()
  const nova = await aba; await nova.waitForLoadState()
  assert.equal(nova.url(), href, `${rotulo}: destino do link`)
  assert.equal(await nova.title(), 'destino interceptado')
  await nova.close()
  assert.equal(await face(), 'Verso', `${rotulo}: link não vira`)
  // fechar o painel pelo summary (clique)
  await sum.click()
  assert.equal(await det.getAttribute('open'), null, `${rotulo}: clique no summary fecha`)
  assert.equal(await face(), 'Verso', `${rotulo}: fechar não vira`)
  return { rol, docRolou, href }
}

let erro = null
// Fluxo real: revela na câmera (sintética), confere o painel no verso da câmera, depois VER NO ÁLBUM abre a
// MESMA carta e o painel é conferido no Álbum, com Escape fechando a carta. Em 1366 × 768, NOVO BAÚ até sair
// uma carta com 2+ fontes (o sorteio não é controlável; o atalho de 59 sorteios não respondeu no Firefox).
async function cenario(vp, querVarias) {
  const ctx = await contexto(vp), p = await ctx.newPage(), nome = `${vp.width}x${vp.height}`
  await abrirSite(p)
  let fr = await revelar(p), id, l, tentativas = 1
  for (;;) {
    await p.waitForTimeout(1200)
    id = await fr.locator('#cardStage .carta2').getAttribute('data-legend-id'); l = CAT.find(x => x.id === id)
    if (!querVarias || l.fontes.length >= 2 || tentativas >= 12) break
    await fr.locator('#rescanButton').click(); tentativas++
    await fr.locator('#openChest').waitFor({ state: 'visible', timeout: 30000 })
    await fr.locator('#openChest').click()
    await fr.locator('#rewardOverlay').waitFor({ state: 'visible', timeout: 20000 })
  }
  const desc = `${id} (${l.fontes.length} fonte(s)${!l.ameaca && !l.encontro ? ', sem ameaça/encontro' : ', com ameaça/encontro'}; ${tentativas} abertura(s))`
  // câmera
  await fr.locator('#flipButton').click(); assert.equal(await fr.locator('#flipLabel').textContent(), 'Verso')
  await p.waitForTimeout(800)
  const desl = await p.locator('iframe.camera-moldura').evaluate(e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top } })
  const rc = await conferirPainel({ p, raiz: fr.locator('#cardStage'), face: () => fr.locator('#flipLabel').textContent(), rotulo: `camera-${nome}`, desl, esperadoFontes: l.fontes.length })
  ok(`Firefox câmera sintética ${nome}, ${desc}: Enter abre Fontes dentro da carta; lista ${rc.rol.sh}/${rc.rol.ch}px ` +
    `(${rc.rol.sh > rc.rol.ch + 1 ? 'rola por dentro' : 'cabe sem rolar'}), último link alcançável; clique e seleção na nota não viram; ` +
    `link abre ${new URL(rc.href).host} (interceptado) em outra aba sem virar; clique no summary fecha`)
  // Álbum: mesma carta
  await fr.locator('#verNoAlbum').click()
  await p.locator('.inspecao-carta').waitFor({ timeout: 15000 })
  assert.equal(await p.locator('.inspecao-carta .carta2').getAttribute('data-legend-id'), id, 'VER NO ÁLBUM abre a mesma carta')
  if (await faceAlbum(p) !== 'Verso') { await p.locator('.inspecao-virar-legenda').focus(); await p.keyboard.press('Enter') }
  assert.equal(await faceAlbum(p), 'Verso')
  const ra = await conferirPainel({ p, raiz: p.locator('.inspecao-carta'), face: () => faceAlbum(p), rotulo: `album-${nome}`, esperadoFontes: l.fontes.length })
  await p.locator('.inspecao-carta .carta2-fontes summary').click()
  assert.equal(await p.locator('.inspecao-carta .carta2-fontes').getAttribute('open'), '')
  await p.keyboard.press('Escape')
  await p.locator('.inspecao-carta').waitFor({ state: 'detached' })
  assert.equal(await p.locator('.grimorio').count(), 1, 'só a carta fechou')
  ok(`Firefox Álbum ${nome}, mesma carta: Fontes dentro da carta, lista ${ra.rol.sh}/${ra.rol.ch}px, nota e link não viram; ` +
    `Escape com Fontes aberto fecha a carta e o Álbum continua`)
  await ctx.close()
}
try {
  await cenario({ width: 1366, height: 768 }, true)
  await cenario({ width: 568, height: 320 }, false)
  console.log('Firefox', ff.version(), '— links interceptados:', externos.length)
} catch (e) { erro = e }
await ff.close(); servidor.kill()
if (erro) { console.error('FALHOU:', erro.message); process.exit(1) }
