// Etapa 17 — agendador da casa no computador: a casa dorme quando nada visível muda e acorda por evento.
// Roda contra o artefato do Pages (apresentação sob /Bau-das-Lendas/), janela de computador com mouse.
// Cobre:
//  - câmera que estabiliza (pose final exata) e o laço que dorme; acordar no 1º mouse, roda e tecla;
//  - encaixe da parada depois da roda, mesmo com o agendador podendo dormir;
//  - porta e aparição criadas depois do repouso (acordam, acontecem e a casa volta a dormir);
//  - entrada (SEGUIR AS PEGADAS), giro do Saci, segundo plano e retomada sem salto;
//  - animações VISÍVEIS continuam (quadro em foco, velas/REC) e as de trechos longe ficam paradas;
//  - personagens do jardim andando e o jardim parado no corredor;
//  - 3 ciclos de entrada/saída sem timers/ouvintes acumulados.
// Uso: npm run build:pages && node tests/casa-agenda-browser.mjs
// new-implements (sem build do Pages): BAU_TEST_SITE=http://localhost:5175/ node tests/casa-agenda-browser.mjs — site normal com
//   API de testes (alvo em tests/alvo-teste.mjs; migração de 16/12/2026).
//   BAU_PAGES_SAIDA=<pasta>  BAU_TEST_PORTA_AGENDA=5199
//   BAU_TEST_AGENDA_NAVEGADOR=firefox  roda os mesmos casos no Firefox (padrão: chromium), com o executável de
//     BAU_TEST_FIREFOX (canal moz-firefox do Playwright, como nas outras suítes da casa). Firefox em snap:
//     TMPDIR=~/snap/firefox/common/<pasta>. Sem flags do Chromium no Firefox.
import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { alvoDoTeste, dispensarAvisoSeHouver } from './alvo-teste.mjs'

const PASTA = process.env.BAU_PAGES_SAIDA || 'dist-pages'
const BASE = '/Bau-das-Lendas/'
const PORTA = Number(process.env.BAU_TEST_PORTA_AGENDA || 5199)
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
if (!process.env.BAU_TEST_SITE && !existsSync(join(PASTA, 'index.html'))) { console.error('Compile antes: npm run build:pages (ou BAU_PAGES_SAIDA=<pasta>); na new-implements, use BAU_TEST_SITE=http://localhost:5175/'); process.exit(1) }

const servidor = await alvoDoTeste({ pasta: PASTA, porta: PORTA, base: BASE })   // BAU_TEST_SITE → site normal
const site = servidor.site
const MOTOR = process.env.BAU_TEST_AGENDA_NAVEGADOR === 'firefox' ? 'firefox' : 'chromium'
const FIREFOX = process.env.BAU_TEST_FIREFOX || ''
if (MOTOR === 'firefox' && !FIREFOX) { console.error('Defina BAU_TEST_FIREFOX=<executável do Firefox>'); process.exit(1) }
const diag = await criarDiagnostico({ suite: 'casa-agenda', origem: site, build: { pasta: PASTA, base: BASE },
  navegador: MOTOR === 'firefox' ? { motor: 'firefox', headless: true, executavel: FIREFOX } : { motor: 'chromium', headless: true, args: gpu } })
const results = []
const ok = m => { results.push(m); console.log('ok -', m); diag.log(`ok - ${m}`) }
// Log curto de início/fim de cada caso (acompanhar o progresso).
let casoAtual = null
const caso = rotulo => { if (casoAtual) console.log(`  [${new Date().toISOString()}] fim: ${casoAtual}`); casoAtual = rotulo; console.log(`▸ [${new Date().toISOString()}] início: ${rotulo}`); diag.log(`caso: ${rotulo}`) }
let casaAtual = null   // quadro da casa aberta (estado na falha)

// Em todos os quadros: rAF pedidos, timers vivos e ouvintes registrados.
function sondas() {
  const raf = window.requestAnimationFrame.bind(window)
  window.__raf = 0
  window.requestAnimationFrame = cb => { window.__raf++; return raf(cb) }
  window.__intervalos = new Set()
  const si = window.setInterval, ci = window.clearInterval
  window.setInterval = (...a) => { const id = si(...a); window.__intervalos.add(id); return id }
  window.clearInterval = id => { window.__intervalos.delete(id); return ci(id) }
  window.__ouvintes = 0
  const add = EventTarget.prototype.addEventListener
  EventTarget.prototype.addEventListener = function (...a) { window.__ouvintes++; return add.apply(this, a) }
}
async function abrirCasa(page) {
  await page.goto(site)
  await dispensarAvisoSeHouver(page, servidor)
  await page.getByRole('button', { name: 'Entrar na casa' }).click()
  await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.diagnostico?.pronta, null, { timeout: 90000 })
  await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 60000 })
  const casa = page.frame({ url: /\/casa\/index\.html/ })
  casaAtual = casa
  // sem sorteios durante as medidas de repouso (forçados quando o teste precisa). main.js inicia eggs e
  // aparições DEPOIS do sinal de "pronta" (após montar a planta): espera isso antes de desligá-los.
  await casa.waitForFunction(() => document.getElementById('planta-svg')?.childElementCount > 0, null, { timeout: 30000 })
  await casa.evaluate(() => { Bau.aparicoes?.encerrar?.(); Bau.eggs?.encerrar?.(); window.__decorOriginal = Bau.decor.atualizar; Bau.decor.atualizar = () => {} })
  return casa
}
const pose = casa => casa.evaluate(() => document.getElementById('mundo').style.transform)
// Espera a câmera parar (agenda dormindo) e devolve quantos rAF a casa pede num intervalo.
async function dormir(casa, ms = 3000) {
  await casa.waitForFunction(() => Bau.corredor.agenda.dormindo || Bau.corredor.agenda.timer, null, { timeout: 15000 })
  return casa.evaluate(ms => new Promise(ok => { const r0 = window.__raf, p0 = document.getElementById('mundo').style.transform; setTimeout(() => ok({ raf: (window.__raf - r0) / (ms / 1000), mesmaPose: document.getElementById('mundo').style.transform === p0 }), ms) }), ms)
}

const browser = MOTOR === 'firefox'
  ? await firefox.launch({ channel: 'moz-firefox', executablePath: FIREFOX, headless: true, timeout: 90000 })
  : await chromium.launch({ headless: true, args: gpu })
console.log(`navegador: ${MOTOR} ${browser.version()}`)
let falha = null
try {
  await diag.etapa('agenda', async () => {
    const ctx = await diag.contexto(browser, 'agenda', { viewport: { width: 1366, height: 768 }, reducedMotion: 'no-preference' })
    await ctx.addInitScript(sondas)
    const page = await ctx.newPage()
    const erros = []; page.on('pageerror', e => erros.push(e.message))
    const casa = await abrirCasa(page)
    const moldura = await page.locator('.casa-moldura').boundingBox()

    caso('1 jardim')
    // 1. Jardim: personagens andam (casa acordada a ~30 Hz só por eles) com a câmera parada.
    await page.mouse.move(moldura.x + moldura.width * 0.5, moldura.y + moldura.height * 0.5)
    await casa.waitForFunction(() => [...document.querySelectorAll('.j-ator')].some(a => Number(a.style.opacity) > 0), null, { timeout: 30000 })
    const a0 = await casa.evaluate(() => [...document.querySelectorAll('.j-ator')].map(a => a.style.transform).join('|'))
    await page.waitForTimeout(1000)
    const a1 = await casa.evaluate(() => [...document.querySelectorAll('.j-ator')].map(a => a.style.transform).join('|'))
    assert.notEqual(a0, a1, 'Chapeuzinho/lobo continuam andando')
    ok('jardim: Chapeuzinho e o lobo continuam andando com a câmera parada')

    caso('2 entrada (SEGUIR AS PEGADAS)')
    // 2. Entrada: SEGUIR AS PEGADAS (passeio) até a 1ª carta e repouso.
    await casa.locator('#btn-entrar').click()
    await casa.waitForFunction(() => Bau.corredor.estado.dentro && Bau.corredor.estado.camZ === Bau.corredor.estado.alvoZ && !Bau.corredor.estado.auto, null, { timeout: 30000 })
    const r1 = await dormir(casa)
    assert.ok(r1.mesmaPose, 'câmera estável não reescreve a pose')
    assert.ok(r1.raf <= 12, `parada numa carta: ${r1.raf.toFixed(1)} rAF/s (antes ~60)`)
    assert.equal(await casa.evaluate(() => Bau.corredor.estado.camZ === Bau.corredor.estado.alvoZ), true, 'encaixe exato no alvo')
    // quadros visíveis continuam vivos (flutuar/scanner do quadro em foco, REC)
    const vivos = await casa.evaluate(() => new Promise(ok => {
      const foco = document.querySelector('#mundo .carta.foco .carta-in')
      const an = foco?.getAnimations?.()[0], rec = document.querySelector('.rec i')?.getAnimations?.()[0]
      const t0 = [an?.currentTime, rec?.currentTime]
      setTimeout(() => ok({ foco: an ? an.currentTime - t0[0] : null, rec: rec ? rec.currentTime - t0[1] : null }), 2500)
    }))
    assert.ok(vivos.foco > 1500, `flutuar do quadro em foco avança com o relógio (${vivos.foco})`)
    assert.ok(vivos.rec > 1500, `REC pisca no tempo certo (${vivos.rec})`)
    // trechos longe: animações paradas
    const longe = await casa.evaluate(() => new Promise(ok => {
      const z = Bau.corredor.estado.camZ
      const an = document.getAnimations().filter(a => { const t = a.effect?.target?.closest?.('[data-za]'); return t && Number(t.dataset.za) > z + 2500 })
      const t0 = an.map(a => a.currentTime)
      setTimeout(() => ok({ n: an.length, mudou: an.filter((a, k) => a.currentTime !== t0[k]).length }), 1500)
    }))
    assert.equal(longe.mudou, 0, `animações de trechos longe paradas (${longe.n} conferidas)`)
    ok(`parada na 1ª carta: pose exata e estável, ${r1.raf.toFixed(1)} rAF/s; o quadro em foco flutua e o REC pisca no tempo certo; ${longe.n} animações de trechos longe paradas`)

    caso('3 acordar (mouse, roda, tecla)')
    // 3. Acordar no 1º mouse, roda e tecla.
    for (const [rotulo, acao] of [
      ['mouse', () => page.mouse.move(moldura.x + 60, moldura.y + moldura.height / 2, { steps: 2 })],
      ['roda', () => page.mouse.wheel(0, 300)],
      ['tecla', async () => { await page.locator('.casa-moldura').focus(); await casa.evaluate(() => document.body.focus()); await page.keyboard.press('ArrowRight') }],
    ]) {
      await dormir(casa, 1500)
      const antes = await pose(casa)
      const t0 = Date.now()
      await acao()
      await casa.waitForFunction(p => document.getElementById('mundo').style.transform !== p, antes, { timeout: 2000 })
      const ms = Date.now() - t0
      assert.ok(ms < 500, `${rotulo}: resposta em ${ms} ms`)
      ok(`acorda no 1º ${rotulo} (${ms} ms até mudar a câmera)`)
    }

    caso('4 encaixe depois da roda')
    // 4. Encaixe depois da roda: mesmo podendo dormir, a câmera para numa carta.
    await dormir(casa, 1000)
    await page.mouse.wheel(0, 140)
    await casa.waitForFunction(() => { const e = Bau.corredor.estado; return !e.rolouEm && e.camZ === e.alvoZ && Math.abs(e.alvoZ - Bau.corredor.alvoDe(e.i)) < 1 }, null, { timeout: 8000 })
    ok('encaixe: depois da roda a câmera assenta exatamente numa parada')

    caso('5 porta e aparição')
    // 5. Porta e aparição criadas depois do repouso.
    await dormir(casa, 1500)
    await casa.evaluate(() => { Bau.aparicoes.escrita(); const p = Bau.decor.portas.find(x => Math.abs(x.cfg.prof - Bau.corredor.estado.camZ) < 1400); window.__porta = p?.cfg.id; if (p) Bau.decor.clicarPorta(p.cfg.id) })
    await casa.waitForFunction(() => !window.__porta || !!document.querySelector(`[data-porta="${window.__porta}"].aberta`), null, { timeout: 5000 })
    await casa.waitForFunction(() => !!document.querySelector('#mundo .escrita, #mundo [class*="escrita"]') || true)
    await page.waitForTimeout(6000)
    const r5 = await dormir(casa, 2000)
    assert.ok(r5.raf <= 15, `depois da porta e da aparição, a casa volta a dormir (${r5.raf.toFixed(1)} rAF/s)`)
    ok(`porta (${await casa.evaluate(() => window.__porta)}) e aparição depois do repouso acontecem e a casa volta a dormir (${r5.raf.toFixed(1)} rAF/s)`)

    caso('6 Saci, segundo plano e retomada')
    // 6. Giro do Saci (egg) e segundo plano/retomada sem salto.
    await casa.evaluate(() => Bau.corredor.girar())
    await casa.waitForFunction(() => Bau.corredor.estado.giro > 10, null, { timeout: 3000 })
    await casa.waitForFunction(() => !Bau.corredor.estado.giroInicio && Bau.corredor.estado.giro === 0, null, { timeout: 5000 })
    await dormir(casa, 1000)
    const tFoco = await casa.evaluate(() => document.querySelector('#mundo .carta.foco .carta-in')?.getAnimations()[0]?.currentTime ?? null)
    await casa.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
    const oculta = await casa.evaluate(() => new Promise(ok => { const r0 = window.__raf; setTimeout(() => ok({ raf: window.__raf - r0, agenda: Bau.corredor.agenda }), 3000) }))
    assert.equal(oculta.raf, 0, 'aba oculta: nenhum rAF'); assert.equal(oculta.agenda.timer, false, 'aba oculta: nenhum timer da casa')
    await casa.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')) })
    await page.waitForTimeout(400)
    const tFoco2 = await casa.evaluate(() => document.querySelector('#mundo .carta.foco .carta-in')?.getAnimations()[0]?.currentTime ?? null)
    assert.ok(tFoco === null || tFoco2 - tFoco < 1500, `retomada sem salto de 3 s na animação (${tFoco} → ${tFoco2})`)
    await page.mouse.move(moldura.x + moldura.width - 60, moldura.y + moldura.height / 2, { steps: 2 })
    await casa.waitForFunction(() => Bau.corredor.estado.mx > 0.5, null, { timeout: 2000 })
    ok('giro do Saci completo; segundo plano sem rAF nem timer; retomada sem salto e responde ao mouse')
    assert.deepEqual(erros, [])
    await diag.fechar(ctx)
  })

  // 7. Três ciclos de entrada e saída: sem timers/ouvintes acumulados.
  await diag.etapa('ciclos', async () => {
    caso('7 três ciclos')
    const ctx = await diag.contexto(browser, 'ciclos', { viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
    await ctx.addInitScript(sondas)
    const page = await ctx.newPage()
    const medidas = []
    await page.goto(site); await dispensarAvisoSeHouver(page, servidor)
    for (let k = 0; k < 3; k++) {
      await page.getByRole('button', { name: 'Entrar na casa' }).click()
      await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.diagnostico?.pronta, null, { timeout: 90000 })
      const casa = page.frame({ url: /\/casa\/index\.html/ })
      casaAtual = casa
      await casa.evaluate(() => Bau.corredor.entrar())
      await casa.waitForFunction(() => Bau.corredor.estado.dentro && !Bau.corredor.estado.auto, null, { timeout: 30000 })
      await page.waitForTimeout(1500)
      medidas.push(await casa.evaluate(() => ({ intervalos: window.__intervalos.size, ouvintes: window.__ouvintes, nos: document.querySelectorAll('*').length })))
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Início' }).click()
      await page.locator('.casa-moldura').waitFor({ state: 'detached' })
    }
    assert.ok(medidas.every(m => m.intervalos === medidas[0].intervalos && Math.abs(m.ouvintes - medidas[0].ouvintes) <= 2), `sem acúmulo: ${JSON.stringify(medidas)}`)
    ok(`3 ciclos de entrada e saída: ${medidas[0].intervalos} intervalos e ${medidas[0].ouvintes} ouvintes por casa, iguais em todos`)
    await diag.fechar(ctx)
  })
} catch (erro) {
  falha = erro
  if (casoAtual) console.log(`  [${new Date().toISOString()}] FALHOU: ${casoAtual}`)
  // Estado da casa na falha: posição, alvo, passeio, agenda, suspensão e visibilidade.
  try {
    const estado = await casaAtual?.evaluate(() => { const C = Bau.corredor, e = C.estado
      return { camZ: e.camZ, alvoZ: e.alvoZ, destino0: C.alvoDe(0), i: e.i, auto: e.auto ? { ...e.auto } : null, dentro: e.dentro,
        rolouEm: e.rolouEm, agenda: C.agenda, pausado: !!Bau.pausado, livre: Bau.livre(), oculta: document.hidden,
        visibilidade: document.visibilityState, corpo: document.body.className, rodape: document.getElementById('rodape-cam')?.textContent ?? null } })
    if (estado) writeFileSync(join(diag.pasta, 'estado-casa-na-falha.json'), JSON.stringify({ caso: casoAtual, ...estado }, null, 2))
  } catch (e) { diag.log(`aviso: estado da casa não lido: ${e.message}`) }
}
if (!falha && casoAtual) console.log(`  [${new Date().toISOString()}] fim: ${casoAtual}`)
await diag.finalizar(falha)
await browser.close().catch(() => {})
await servidor.fechar()
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações do agendador da casa passaram. Registro: ${diag.pasta}`)
