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
//   BAU_TEST_QUADROS_SO_FIREFOX=1   (tarefa 7C.1) roda só o ramo Firefox, sem abrir o Chromium
//   BAU_TEST_QUADROS_DIAG_FOCO=1    (tarefa 7C.1) reprodução diagnóstica do ramo Firefox: mesma sequência de vistas,
//                                   avaliadas aos 700 ms como antes, SEM asserções; registra por posicionamento a
//                                   linha do tempo (callbacks da casa, ciclos efetivos, carta/foco) até 5 s
import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { spawn } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { dispensarAvisoSeHouver } from './alvo-teste.mjs'

const DIST = process.env.BAU_DIST_APRESENTACAO || 'dist-apresentacao'
const PORTA = Number(process.env.BAU_TEST_PORTA_CASA || 5189)
const FIREFOX = process.env.BAU_TEST_FIREFOX || ''
const SO_FIREFOX = process.env.BAU_TEST_QUADROS_SO_FIREFOX === '1'
const DIAG_FOCO = process.env.BAU_TEST_QUADROS_DIAG_FOCO === '1'
if ((SO_FIREFOX || DIAG_FOCO) && !FIREFOX) { console.error('BAU_TEST_QUADROS_SO_FIREFOX/DIAG_FOCO exigem BAU_TEST_FIREFOX'); process.exit(1) }
// BAU_TEST_SITE=http://localhost:5175/ → site NORMAL já em execução (build normal + API de testes), sem servidor próprio
// (migração 16/12/2026). Sem a variável: build da apresentação servido aqui, como na origem.
const NORMAL = !!process.env.BAU_TEST_SITE
const origin = NORMAL ? new URL(process.env.BAU_TEST_SITE).origin : `http://localhost:${PORTA}`
const alvoAviso = { normal: NORMAL }
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
if (!NORMAL && !existsSync(join(DIST, 'index.html'))) { console.error(`Compile antes: npm run build:apresentacao (ou BAU_DIST_APRESENTACAO=<pasta>)`); process.exit(1) }
const diag = await criarDiagnostico({ suite: 'casa-quadros', origem: origin, build: { pasta: NORMAL ? 'site normal' : DIST },
  navegador: { motor: SO_FIREFOX ? 'firefox' : FIREFOX ? 'chromium + firefox' : 'chromium', headless: true, args: SO_FIREFOX ? [] : gpu } })
const capturas = join(diag.pasta, 'capturas')
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }

const servidor = NORMAL ? { kill() {}, exitCode: null } : spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--mode', 'apresentacao', '--outDir', DIST, '--port', String(PORTA), '--strictPort'], { stdio: 'ignore' })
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
  await dispensarAvisoSeHouver(page, alvoAviso)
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
// (7C.1) Uma vista da varredura: carta i, parada `parada`, foco esperado. Fora do modo diagnóstico do Firefox é
// exatamente o `olhar` acima. No modo diagnóstico, posiciona pela mesma API dentro da página e grava, a cada 50 ms
// (setInterval; sem rAF próprio), callbacks `quadro` da casa, ciclos efetivos (chamadas de Bau.decor.atualizar, feita
// uma vez por ciclo processado), camZ, carta ativa, montagem e classe `foco` da carta, agenda, pausa e visibilidade;
// a vista é avaliada aos 700 ms, como antes, e a observação segue passiva até o estado esperado ou 5 s.
const diagFoco = []
// (7C.1, correção de sincronização só no ramo Firefox) Diagnóstico: no Firefox headless o 1º ciclo da casa depois
// de `posicionar` chegou entre 52 e 1 112 ms (38 vistas); em 6 delas nenhum ciclo tinha rodado aos 700 ms e o estado
// lido era o anterior. O foco certo apareceu sempre no 1º ciclo efetivo. Em vez da pausa fixa, espera (até 5 s) que
// pelo menos um ciclo efetivo tenha processado o posicionamento (camZ = z e carta ativa = parada solicitada); a
// expectativa de foco (verdadeiro ou falso) e os demais critérios são avaliados depois, como antes.
const TETO_VISTA_FIREFOX_MS = 5000
async function olharVista(page, casa, z, nx, motor, i, focoEsperado, parada) {
  if (motor.startsWith('firefox') && !DIAG_FOCO) {
    const f0 = await casa.evaluate(([z, nx]) => { const f = window.__efetivos; Bau.corredor.posicionar(z); Bau.corredor.olhar(nx, 0); return f }, [z, nx])
    await casa.waitForFunction(([z, f0, parada]) => window.__efetivos > f0 && Bau.corredor.estado.camZ === z && Bau.corredor.estado.i === parada,
      [z, f0, parada], { timeout: TETO_VISTA_FIREFOX_MS, polling: 50 })
    return
  }
  if (!(DIAG_FOCO && motor.startsWith('firefox'))) return olhar(page, casa, z, nx)
  await casa.evaluate(([z, nx, i, esperado]) => {
    const S = window.__sp, id = Bau.lendas[i].id, t0 = performance.now(), e0 = S.execs, f0 = S.efetivos
    const est = () => { const e = Bau.corredor.estado, el = document.querySelector(`#mundo .carta[data-legend-id="${CSS.escape(id)}"]`)
      return { t: Math.round(performance.now() - t0), camZ: e.camZ, i: e.i, yaw: +e.yaw.toFixed(2), mx: e.mx, montada: !!el, foco: el ? el.classList.contains('foco') : null,
        callbacks: S.execs - e0, efetivos: S.efetivos - f0, pendentes: S.pendentes.size, agenda: Bau.corredor.agenda, pausado: !!Bau.pausado, oculta: document.hidden } }
    const reg = window.__vista = { z, nx, carta: i, esperado, pedidoEm: Math.round(t0), antes: est(), linha: [], em700: null, estadoEsperadoEm: null, fim: false }
    Bau.corredor.posicionar(z); Bau.corredor.olhar(nx, 0)
    reg.linha.push(est())
    const iv = window.__sondaSI(() => { const s = est(); reg.linha.push(s)
      if (reg.estadoEsperadoEm === null && s.efetivos > 0 && s.camZ === z && s.foco === esperado) reg.estadoEsperadoEm = s.t
      if (!reg.em700 && s.t >= 700) reg.em700 = s
      if ((s.t >= 700 && reg.estadoEsperadoEm !== null) || s.t >= 5000) { window.__sondaCI(iv); reg.fim = true } }, 50)
  }, [z, nx, i, focoEsperado])
  await page.waitForTimeout(700)
}
async function fecharVista(page, casa, grade700) {
  if (!DIAG_FOCO) return
  await casa.waitForFunction(() => window.__vista?.fim, null, { timeout: 8000, polling: 100 })
  const v = await casa.evaluate(() => window.__vista)
  v.grade700 = grade700 && { foco: grade700.foco, validos: grade700.validos, daParede: grade700.daParede, tz: grade700.tz }
  diagFoco.push(v)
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
  for (const i of indices) {
    const lado = await ladoDe(casa, i), nx = lado === 'E' ? -0.5 : 0.5
    // De longe (duas paradas antes): fora de foco, vista oblíqua.
    if (i >= 2) {
      await olharVista(page, casa, await alvoDe(casa, i - 2), nx, motor, i, false, i - 2)
      const g = await grade(casa, i)
      await fecharVista(page, casa, g)
      // Em telas baixas, o painel da casa pode cobrir a carta vista de longe: sem pontos, a vista é pulada
      // (registrada); a vista em foco, abaixo, é sempre exigida.
      if (g.montada && g.validos < 12 && !Object.keys(g.daParede).length) relatorio.push([i, 'longe: coberta pelo painel', g.validos])
      else { if (!DIAG_FOCO) conferirGrade(`${motor} carta ${i} de longe`, g, { foco: false }); relatorio.push([i, 'longe', g.daCarta, g.validos, g.tz]) }
    }
    // Da própria parada: em foco (170 px + giro).
    // Olhar para o lado da carta; em telas baixas, um olhar mais central a deixa visível.
    let g
    for (const forca of [0.75, 0.45, 0.2]) {
      await olharVista(page, casa, await alvoDe(casa, i), lado === 'E' ? -forca : forca, motor, i, true, i)
      g = await grade(casa, i)
      await fecharVista(page, casa, g)
      if (!g.montada || g.validos >= 12) break
    }
    if (!DIAG_FOCO) conferirGrade(`${motor} carta ${i} em foco`, g, { foco: true })
    relatorio.push([i, 'foco', g.daCarta, g.validos, g.tz])
  }
  diag.log(`${motor}: ${JSON.stringify(relatorio)}`)
  return relatorio
}

const PERTO_DAS_PORTAS = Array.from({ length: 16 }, (_, i) => i)   // saguão, colonial e as primeiras cartas
// Cartas vizinhas de cada porta das alas, DERIVADAS do catálogo em uso (migração 16/12/2026): com a organização por
// país (15/12), shoji, ofuda, lua, jharokha e capiz saíram de perto das cartas 2–11. Para cada porta, a carta da
// MESMA parede imediatamente antes e a imediatamente depois dela (as que uma folha aberta poderia cobrir).
async function vizinhasDasPortas(casa) {
  return casa.evaluate(() => {
    const cartas = Bau.lendas.map((l, i) => ({ i, lado: l.lado, prof: l.prof })).filter(c => c.lado && Number.isFinite(c.prof))
    const r = {}
    for (const p of Bau.decor.PORTAS) {
      if (!p.ala || p.ausente || !Number.isFinite(p.prof)) continue
      const mesma = cartas.filter(c => c.lado === p.lado).sort((a, b) => a.prof - b.prof)
      const antes = mesma.filter(c => c.prof < p.prof).pop(), depois = mesma.find(c => c.prof > p.prof)
      r[p.id] = [antes?.i, depois?.i].filter(i => i !== undefined)
    }
    return r
  })
}
const LONGE = [24, 37, 59]
let falha = null
let resumoPortas = {}
const browser = SO_FIREFOX ? null : await chromium.launch({ headless: true, args: gpu })
let ff = null, casaFF = null
try {
  if (!SO_FIREFOX) {
  // 1. Alvos em todas as cartas perto das portas e em algumas longe (computador).
  await diag.etapa('alvos-computador', async () => {
    const ctx = await diag.contexto(browser, 'computador', { viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    const casa = await abrirCasa(page)
    const vizinhas = await vizinhasDasPortas(casa)
    diag.log(`vizinhas das portas: ${JSON.stringify(vizinhas)}`)
    assert.ok(Object.keys(vizinhas).length >= 5, `portas das alas presentes: ${JSON.stringify(vizinhas)}`)
    const PERTO = [...new Set([...PERTO_DAS_PORTAS, ...Object.values(vizinhas).flat()])].sort((a, b) => a - b)
    const r = await varrerCartas(page, casa, 'chromium', [...new Set([...PERTO, ...LONGE])])
    await page.screenshot({ path: join(capturas, 'computador-ultima-carta.png') }).catch(() => {})
    ok(`computador 1366 × 768: ${r.length} vistas (cartas 0–15, vizinhas das portas ${JSON.stringify(vizinhas)} e ${LONGE.join(', ')}, de longe e em foco) — nenhum elemento da parede por cima; fora de foco, carta à frente da parede`)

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
    // Site normal, visitante: o Álbum mostra a posição e convida a entrar (não concede nem revela a carta).
    await page.getByText(NORMAL ? new RegExp(`${nome5}: posição \\d{3}\\. Entre na sua conta`) : new RegExp(`${nome5} ainda não está na coleção`)).waitFor({ timeout: 15000 })
    assert.equal(await page.locator('.casa-moldura').count(), 0, 'Álbum descarrega a casa')
    await page.locator('.grimorio-fechar').click()
    const casa2 = await esperarCasa(page)
    await casa2.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 30000 })
    await olhar(page, casa2, await alvoDe(casa2, 3), 0.5)
    conferirGrade('volta do Álbum: carta 5 de longe', await grade(casa2, 5), { foco: false })
    // Porta das alas: a ofuda, parada na carta vizinha anterior a ela (pela posição atual do catálogo).
    const vizOfuda = (await vizinhasDasPortas(casa2)).ofuda
    assert.ok(vizOfuda?.length, 'ofuda com cartas vizinhas')
    diag.acao(`clique na porta ofuda (parada na carta ${vizOfuda[0]})`)
    const ladoOfuda = await casa2.evaluate(() => Bau.decor.PORTAS.find(p => p.id === 'ofuda').lado)
    await olhar(page, casa2, await alvoDe(casa2, vizOfuda[0]), ladoOfuda === 'esq' || ladoOfuda === 'E' ? -0.5 : 0.5)
    const porta = await casa2.evaluate(() => { const r = document.querySelector('[data-porta="ofuda"]')?.getBoundingClientRect(); return r && r.width > 0 && [r.left + r.width / 2, r.top + r.height / 2] })
    assert.ok(porta, 'porta ofuda montada e visível')
    await page.mouse.click(...await pontoNaPagina(page, porta))
    await casa2.waitForFunction(() => Bau.decor.portas.find(p => p.cfg.id === 'ofuda').aberta, null, { timeout: 5000 })
    ok(`cliques reais: carta fora de foco leva até ela (sem abrir porta); carta em foco abre no Álbum; voltar do Álbum recria a casa com os alvos certos; porta ofuda (perto da carta ${vizOfuda[0]}) abre`)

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
    if (NORMAL) {
      // Site normal: a Câmera é a página ra.html (link do cabeçalho); ← INÍCIO volta ao site.
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Câmera' }).click()
      await page.waitForURL(/\/ra\.html/)
      await page.locator('#home').click()
      await page.waitForURL(u => new URL(u).pathname === '/')
    } else {
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Câmera' }).click()
    const cam = await (await page.locator('iframe.camera-moldura').elementHandle()).contentFrame()
    await cam.locator('#home').click()
    await page.locator('iframe.camera-moldura').waitFor({ state: 'detached', timeout: 15000 })
    }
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
    const VIZINHAS = await vizinhasDasPortas(casa)   // antes fixas em { shoji: [2, 4], ofuda: [3, 5], … }
    const conferidas = {}
    for (const [porta, cartas] of Object.entries(VIZINHAS)) {
      conferidas[porta] = 0
      for (const i of cartas) {
        const nx = (await ladoDe(casa, i)) === 'E' ? -0.5 : 0.5
        for (const [vista, parada] of [['de longe', Math.max(0, i - 2)], ['em foco', i]]) {
          await olhar(page, casa, await alvoDe(casa, parada), vista === 'em foco' ? nx * 1.5 : nx)
          diag.acao(`abrir ${porta} e conferir a carta ${i} ${vista}`)
          await casa.evaluate(id => { const p = Bau.decor.portas.find(x => x.cfg.id === id); p.aberta = false; p.ate = 0; Bau.decor.clicarPorta(id) }, porta)
          await page.waitForTimeout(porta === 'shoji' ? 1900 : 400)   // shoji: a sombra passa antes de abrir
          if (!(await casa.evaluate(id => !!document.querySelector(`[data-porta="${id}"].aberta`), porta))) continue   // porta fora dos trechos montados
          const g = await grade(casa, i)
          if (g.montada && g.validos >= 12) { conferirGrade(`porta ${porta} aberta, carta ${i} ${vista}`, g, { foco: vista === 'em foco' }); conferidas[porta]++ }
        }
      }
    }
    diag.log(`portas abertas: vistas conferidas por porta ${JSON.stringify(conferidas)}`)
    for (const [porta, n] of Object.entries(conferidas)) assert.ok(n >= 1, `porta ${porta}: nenhuma vista conferida com a folha aberta (${JSON.stringify(VIZINHAS[porta])})`)
    resumoPortas = conferidas
    await diag.fechar(ctx)
  })
  ok(`portas abertas (vistas conferidas por porta: ${JSON.stringify(resumoPortas)}): a folha aberta não toma o clique das cartas vizinhas, de longe e em foco`)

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

  // 7. Janela estreita COM MOUSE, em pé e deitada (etapa 16: a casa só existe no computador; o celular com
  //    toque recebe a entrada direta, sem casa — tests/movel-sem-casa-browser.mjs).
  for (const [w, h] of [[390, 844], [844, 390]]) {
    await diag.etapa(`janela-estreita-${w}x${h}`, async () => {
      const ctx = await diag.contexto(browser, `estreita-${w}x${h}`, { viewport: { width: w, height: h }, reducedMotion: 'reduce' })
      const page = await ctx.newPage()
      const casa = await abrirCasa(page)
      await varrerCartas(page, casa, `janela ${w}×${h}`, [3, 4, 5, 7, 11])
      await olhar(page, casa, await alvoDe(casa, 3), 0.5)
      const g = await grade(casa, 5)
      diag.acao('clique na carta 5 fora de foco')
      await page.mouse.click(...await pontoNaPagina(page, g.centro))
      await casa.waitForFunction(() => Bau.corredor.estado.i === 5, null, { timeout: 5000 })
      await page.screenshot({ path: join(capturas, `estreita-${w}x${h}.png`) }).catch(() => {})
      await diag.fechar(ctx)
    })
    ok(`janela estreita ${w} × ${h} com mouse: cartas 4, 5, 6, 8 e 12 de longe e em foco sem nada da parede por cima; clique na carta 6 fora de foco leva até ela`)
  }

  }
  // 8. Firefox (opcional): mesmas verificações de alvo. (7C.1) Contexto pelo diagnóstico compartilhado (captura e
  // estado na falha); o navegador só fecha depois de diag.finalizar. Sem o Chromium aberto quando SO_FIREFOX.
  if (FIREFOX) {
    await diag.etapa('firefox', async () => {
      ff = await firefox.launch({ channel: 'moz-firefox', executablePath: FIREFOX, headless: true, timeout: 90000 })
      const ctxFF = await diag.contexto(ff, 'firefox', { viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
      if (DIAG_FOCO) await ctxFF.addInitScript(() => {
        window.__sondaSI = window.setInterval.bind(window); window.__sondaCI = window.clearInterval.bind(window)
        const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window)
        const S = window.__sp = { execs: 0, efetivos: 0, pendentes: new Set() }
        window.requestAnimationFrame = cb => { if (cb && cb.name === 'quadro') { let id; id = raf(t => { S.pendentes.delete(id); S.execs++; cb(t) }); S.pendentes.add(id); return id } return raf(cb) }
        window.cancelAnimationFrame = id => { S.pendentes.delete(id); return caf(id) }
      })
      const page = await ctxFF.newPage()
      const casa = casaFF = await abrirCasa(page)
      // Ciclos efetivos da casa: Bau.decor.atualizar é chamado uma vez por ciclo processado (corredor.js:624); o
      // invólucro só conta e repassa.
      await casa.evaluate(diag => { window.__efetivos = 0; const f = Bau.decor.atualizar
        Bau.decor.atualizar = function (...a) { window.__efetivos++; if (diag) window.__sp.efetivos++; return f.apply(this, a) } }, DIAG_FOCO)
      const r = await varrerCartas(page, casa, `firefox ${ff.version()}`, [...PERTO_DAS_PORTAS, ...LONGE])
      if (DIAG_FOCO) { await page.screenshot({ path: join(diag.pasta, 'firefox-diag-final.png') }).catch(() => {}); console.log(`diagnóstico: ${diagFoco.length} vistas registradas (sem asserções)`); await diag.fechar(ctxFF); return }
      await olharVista(page, casa, await alvoDe(casa, 3), 0.5, `firefox ${ff.version()}`, 5, false, 3)
      // (migração 16/12/2026) O clique chega depois da leitura da grade; no Firefox headless o olhar leva ~21 ciclos
      // para assentar (~1–2 ciclos/s aqui). Espera o giro parar (mesmo yaw em duas leituras, com ciclo efetivo entre
      // elas) para a grade e o clique valerem para a mesma vista.
      await casa.waitForFunction(() => { const y = Bau.corredor.estado.yaw, e = window.__efetivos
        const parado = window.__yawAnt !== undefined && Math.abs(y - window.__yawAnt) < 0.01 && e > window.__efAnt
        window.__yawAnt = y; window.__efAnt = e; return parado }, null, { timeout: 60000, polling: 1000 })
      const g = await grade(casa, 5)
      await page.mouse.click(...await pontoNaPagina(page, g.centro))
      // (migração 16/12/2026) O clique define o alvo na hora; a chegada depende dos callbacks do laço, que no
      // Firefox headless desta máquina ficaram em ~1/s: espera por estado com o mesmo teto das vistas Firefox.
      await casa.waitForFunction(() => Math.abs(Bau.corredor.estado.alvoZ - Bau.corredor.alvoDe(5)) < 1, null, { timeout: 5000, polling: 50 })
      await casa.waitForFunction(() => Bau.corredor.estado.i === 5, null, { timeout: TETO_VISTA_FIREFOX_MS, polling: 50 })
      await page.screenshot({ path: join(capturas, 'firefox-final.png') }).catch(() => {})
      ok(`Firefox ${ff.version()}: ${r.length} vistas sem nada da parede por cima; clique na carta 5 leva até ela`)
      await diag.fechar(ctxFF)
    })
  }
} catch (erro) {
  falha = erro
  try {
    const estado = await casaFF?.evaluate(() => { const C = Bau.corredor, e = C.estado
      return { camZ: e.camZ, alvoZ: e.alvoZ, i: e.i, yaw: e.yaw, mx: e.mx, dentro: e.dentro, agenda: C.agenda, pausado: !!Bau.pausado, oculta: document.hidden,
        foco: [...document.querySelectorAll('#mundo .carta.foco')].map(c => c.dataset.legendId), trechos: Bau.trechos?.ativos?.() } })
    if (estado) writeFileSync(join(diag.pasta, 'estado-casa-firefox-na-falha.json'), JSON.stringify(estado, null, 2))
  } catch (e) { diag.log(`aviso: estado da casa (Firefox) não lido: ${e.message}`) }
}
if (DIAG_FOCO) writeFileSync(join(diag.pasta, 'firefox-foco-linha-do-tempo.json'), JSON.stringify(diagFoco, null, 1))
await diag.finalizar(falha)
await ff?.close().catch(() => {})
await browser?.close().catch(e => console.error('aviso: fechar o navegador falhou:', e.message))
servidor.kill()
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações da casa passaram. Registro: ${diag.pasta}`)
