// Celular SEM casa no SITE NORMAL (contas, API e PostgreSQL) — migração da etapa 16 para a new-implements
// (16/12/2026). Equivalente normal de tests/movel-sem-casa-browser.mjs, que roda na apresentação (Pages).
//
// Durante o percurso registra pedidos de rede, iframes criados (MutationObserver desde o 1º script) e trilhas de
// câmera. Exige: zero iframe da casa e zero pedido a recursos EXCLUSIVOS do cenário (tudo em /casa/ exceto
// /casa/img/cartas/, ilustrações compartilhadas). A API é usada de verdade: sorteio só no toque em ABRIR BAÚ.
//
//  1. Visitante: convite para entrar (sem "0/60" falso); conta nova: 0/60 e estado vazio.
//  2. Três ciclos, com a conta e o QR DELA: Abrir câmera (ra.html) → INICIAR CÂMERA → ABRIR BAÚ → virar →
//     Abrir meu grimório (Álbum com a carta) → Início: contador k/60 e a última carta = a recebida, aberta pelo
//     destaque. Câmera encerrada ao sair (nenhuma trilha viva depois dos encerramentos da própria página).
//     Cota diária respeitada: entre os ciclos, as cartas da conta recuam UM DIA no banco de TESTES ("dias
//     fictícios"); sem isso, a 2ª abertura do dia é recusada (conferido no 1º intervalo).
//  3. Giro, segundo plano e recarga: mesma experiência e mesmo resumo (vindo do servidor).
//  4. Troca de conta e saída: o resumo da conta anterior nunca aparece para a seguinte, nem por resposta
//     atrasada (GET /api/album da conta A segurado 2 s enquanto a conta B entra); sair volta ao convite.
//  5. Tamanhos 320×568, 360×640, 390×844, 412×915, 568×320, 844×390 (sem rolagem lateral, ações ≥ 44 px).
//  6. Teclado, diagnóstico Versão (commit do build normal) e movimento reduzido; computador com mouse → casa.
//  7. Firefox (opcional, BAU_TEST_FIREFOX): ponteiro grosso → direta, sem casa; mouse → casa.
// Requer: site normal em BAU_TEST_SITE (padrão http://localhost:5175/) com API de TESTES; BAU_TEST_DATABASE_URL
// (banco de testes em loopback; usado só para recuar a data das cartas das contas criadas aqui) e BAU_PYTHON +
// DATABASE_URL sentinela para remover as contas no fim (backend/conta_teste.py).
import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { gerarPng, matrizDoQr } from '../scripts/gerar-qr-apresentacao.mjs'

const site = process.env.BAU_TEST_SITE || 'http://localhost:5175/'
const origin = new URL(site).origin
const FIREFOX = process.env.BAU_TEST_FIREFOX || ''
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const BANCO = process.env.BAU_TEST_DATABASE_URL || ''
const python = process.env.BAU_PYTHON || ['backend/.venv/bin/python'].find(existsSync)
{
  const u = BANCO ? new URL(BANCO.replace(/^postgresql\+psycopg:/, 'postgresql:')) : null
  if (!u || !['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname)) { console.error('Defina BAU_TEST_DATABASE_URL (banco de TESTES em loopback).'); process.exit(2) }
  if (!python) { console.error('Defina BAU_PYTHON (para remover as contas de teste).'); process.exit(2) }
}
const psql = sql => execFileSync(process.env.BAU_PSQL || 'psql', [BANCO.replace(/^postgresql\+psycopg:/, 'postgresql:'), '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], { encoding: 'utf8' })
const removerContas = emails => emails.length && execFileSync(python, ['conta_teste.py', 'remover', ...emails.flatMap(e => ['--email', e])], { cwd: 'backend', env: process.env, encoding: 'utf8' })

const diag = await criarDiagnostico({ suite: 'movel-sem-casa-normal', origem: site, build: { pasta: 'site normal' },
  navegador: { motor: FIREFOX ? 'chromium + firefox' : 'chromium', headless: true, args: gpu } })
const capturas = join(diag.pasta, 'capturas'); mkdirSync(capturas, { recursive: true })
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }
const criadas = []

const exclusivoDaCasa = caminho => caminho.startsWith('/casa/') && !caminho.startsWith('/casa/img/cartas/')

// Iframes criados (desde o 1º script) e trilhas de câmera; a câmera simulada mostra o QR da conta.
function sondas(src) {
  window.__iframes = []
  new MutationObserver(lista => lista.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType === 1) [n, ...n.querySelectorAll?.('iframe') ?? []].filter(x => x.tagName === 'IFRAME').forEach(f => window.__iframes.push(f.getAttribute('src') || ''))
  }))).observe(document, { childList: true, subtree: true })
  window.__trilhas = []
  if (!navigator.mediaDevices || !src) return
  navigator.mediaDevices.getUserMedia = async () => {
    const i = new Image(); i.src = src; await i.decode()
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d')
    const pintar = () => { x.fillStyle = '#7d7d7d'; x.fillRect(0, 0, 1280, 720); x.imageSmoothingEnabled = false; x.drawImage(i, 390, 110, 500, 500) }
    pintar(); const t = setInterval(pintar, 60); addEventListener('pagehide', () => clearInterval(t), { once: true })
    const fluxo = c.captureStream(15)
    window.__trilhas.push(...fluxo.getTracks())
    return fluxo
  }
}

async function novaConta(ctx, nome) {
  const email = `movel-normal-${randomUUID()}@example.com`, senha = randomUUID()
  const r = await ctx.request.post(`${origin}/api/auth/register`, { headers, data: { username: nome, email, password: senha } })
  assert.equal(r.status(), 201, await r.text())
  criadas.push(email)
  const token = (await (await ctx.request.get(`${origin}/api/qr`)).json()).token
  const qr = `data:image/png;base64,${Buffer.from(gerarPng(matrizDoQr(`${origin}/ra.html#bau=${token}`))).toString('base64')}`
  return { email, senha, qr }
}
async function contexto(browser, nome, opcoes, pedidos, qr = '') {
  const ctx = await diag.contexto(browser, nome, opcoes)
  await ctx.addInitScript(sondas, qr)
  ctx.on('request', r => { const u = new URL(r.url()); if (u.origin === origin) pedidos.push(`${r.method()} ${u.pathname}`) })
  return ctx
}
const caminhos = pedidos => pedidos.map(p => p.split(' ')[1])
const resumo = page => page.evaluate(() => ({
  progresso: document.querySelector('.resumo-progresso')?.textContent.replace(/\s+/g, ' ').trim() ?? null,
  ultima: document.querySelector('.resumo-ultima-nome')?.textContent ?? null,
  vazio: document.querySelector('.resumo-vazio')?.textContent ?? null,
  carregando: Boolean(document.querySelector('.resumo-carregando')),
  convite: Boolean(document.querySelector('.resumo-entrar')),
}))
async function conferirSemCasa(rotulo, pedidos, page) {
  const casa = caminhos(pedidos).filter(exclusivoDaCasa)
  assert.deepEqual(casa, [], `${rotulo}: pedidos a recursos exclusivos da casa: ${casa.slice(0, 5)}`)
  const ifr = await page.evaluate(() => window.__iframes.slice())
  assert.deepEqual(ifr.filter(s => /casa\/index\.html/.test(s)), [], `${rotulo}: iframe da casa criado`)
}
async function entradaPronta(page) {
  await page.getByRole('link', { name: /Abrir câmera/ }).waitFor()
  await page.waitForFunction(() => !document.querySelector('.resumo-carregando') && (document.querySelector('.resumo-progresso') || document.querySelector('.resumo-entrar')))
}

const browser = await chromium.launch({ headless: true, args: gpu })
let falha = null
try {
  // 1–3. Percurso móvel completo com conta real.
  await diag.etapa('percurso-movel-normal', async () => {
    const pedidos = []
    // Visitante primeiro: convite, sem falso "0/60".
    const ctxV = await contexto(browser, 'visitante-390x844', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, pedidos)
    const pv = await ctxV.newPage()
    await pv.goto(site); await entradaPronta(pv)
    const rv = await resumo(pv)
    assert.ok(rv.convite && rv.progresso === null, `visitante: convite para entrar (${JSON.stringify(rv)})`)
    assert.equal(await pv.locator('dialog.aviso-apresentacao, .selo-apresentacao, .menu-reiniciar').count(), 0, 'nada da apresentação no normal')
    await conferirSemCasa('visitante', pedidos, pv)
    await diag.fechar(ctxV)

    const ctxTmp = await browser.newContext()
    const conta = await novaConta(ctxTmp, 'Celular normal')
    const cookies = await ctxTmp.cookies(); await ctxTmp.close()
    const ctx = await contexto(browser, 'movel-390x844', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' }, pedidos, conta.qr)
    await ctx.addCookies(cookies)
    const page = await ctx.newPage()
    const erros = []; page.on('pageerror', e => erros.push(e.message))
    await page.goto(site); await entradaPronta(page)
    assert.equal(await page.evaluate(() => document.documentElement.dataset.experiencia), 'direta')
    assert.equal(await page.getByRole('button', { name: /Entrar na casa/ }).count(), 0, 'sem "Entrar na casa" no celular')
    const r0 = await resumo(page)
    assert.match(r0.progresso, /^0\/60/); assert.ok(r0.vazio && !r0.convite, 'conta nova: estado vazio'); assert.equal(r0.ultima, null)
    await page.screenshot({ path: join(capturas, 'entrada-390x844-conta-vazia.png') })

    const recebidas = []
    let sorteios = 0
    page.on('request', r => { if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/draws') sorteios++ })
    for (let k = 1; k <= 3; k++) {
      if (k > 1) {
        // Cota: a 2ª abertura do mesmo dia é recusada (conferido uma vez); depois as cartas recuam um dia.
        if (k === 2) {
          const st = await (await ctx.request.get(`${origin}/api/draws/status`)).json()
          assert.equal(st.available, false, 'cota diária: depois da 1ª carta, nada disponível hoje')
        }
        psql(`UPDATE user_cards SET collected_at = collected_at - interval '1 day' WHERE user_id = (SELECT id FROM users WHERE email = '${conta.email}')`)
      }
      const resposta = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/draws')
      await page.getByRole('link', { name: /Abrir câmera/ }).click()
      await page.waitForURL(u => new URL(u).pathname === '/ra.html')
      await page.getByRole('button', { name: 'INICIAR CÂMERA' }).click()
      await page.locator('#openChest:not([hidden])').waitFor({ timeout: 30000 })
      assert.equal(sorteios, k - 1, 'ler o QR não sorteia')
      await page.locator('#openChest').click()
      const sorteio = await (await resposta).json()
      const id = sorteio.legend.id
      recebidas.push(id)
      await page.locator('#rewardOverlay:not([hidden])').waitFor({ timeout: 20000 })
      await page.locator('#cardStage .carta2').waitFor()
      assert.equal(await page.locator('#flipLabel').textContent(), 'Frente')
      await page.locator('#cardStage .carta2').tap()
      await page.waitForFunction(() => document.querySelector('#flipLabel')?.textContent === 'Verso')
      // Encerramento da câmera ao sair: um ouvinte registrado DEPOIS dos da página conta as trilhas vivas.
      await page.evaluate(() => addEventListener('pagehide', () => sessionStorage.setItem('__trilhasVivas', String(window.__trilhas.filter(t => t.readyState !== 'ended').length))))
      await page.getByRole('link', { name: 'Abrir meu grimório' }).click()
      await page.locator('.grimorio-fechar').waitFor({ timeout: 15000 })
      assert.equal(await page.evaluate(() => sessionStorage.getItem('__trilhasVivas')), '0', `ciclo ${k}: câmera encerrada ao sair da ra.html`)
      await page.getByText(`${k}/60`, { exact: true }).waitFor()
      await page.locator('.grimorio-fechar').click()
      await entradaPronta(page)
      await page.waitForFunction(n => new RegExp(`^\\s*${n}/60`).test(document.querySelector('.resumo-progresso')?.textContent ?? ''), k)
      const r = await resumo(page)
      assert.ok(r.ultima, `ciclo ${k}: última carta mostrada`)
      await page.locator('.resumo-ultima').click()
      await page.locator('.inspecao-carta .carta2').waitFor({ timeout: 15000 })
      assert.equal(await page.locator('.inspecao-carta .carta2').getAttribute('data-legend-id'), id, `ciclo ${k}: destaque abre a carta mais recente (${id})`)
      await page.keyboard.press('Escape'); await page.locator('.grimorio-fechar').click()
      await entradaPronta(page)
      await conferirSemCasa(`ciclo ${k}`, pedidos, page)
    }
    assert.equal(sorteios, 3, 'exatamente 3 sorteios')
    const album = await (await ctx.request.get(`${origin}/api/album`)).json()
    assert.deepEqual(album.positions.filter(p => p.unlocked).map(p => p.legend.id).sort(), [...recebidas].sort(), 'coleção no servidor = cartas recebidas')
    await page.screenshot({ path: join(capturas, 'entrada-390x844-com-cartas.png') })

    // Giro, segundo plano e recarga: mesma experiência; resumo igual (do servidor).
    const antes = await resumo(page)
    for (const [w, h] of [[844, 390], [390, 844]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400) }
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
    await page.waitForTimeout(500)
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')) })
    await page.waitForTimeout(500)
    assert.equal(await page.evaluate(() => document.documentElement.dataset.experiencia), 'direta')
    assert.deepEqual(await resumo(page), antes, 'giro e segundo plano não mudam o resumo')
    // A URL ainda é /?album=1 (veio de "Abrir meu grimório"): recarregar reabriria o Álbum, como sempre fez.
    // A recarga da ENTRADA é conferida no endereço inicial.
    await page.goto(site); await page.reload(); await entradaPronta(page)
    assert.deepEqual(await resumo(page), antes, 'recarga: o mesmo resumo, vindo do servidor')
    await conferirSemCasa('giro, segundo plano e recarga', pedidos, page)
    assert.deepEqual(erros, [])
    const compartilhadas = caminhos(pedidos).filter(p => p.startsWith('/casa/img/cartas/')).length
    const api = pedidos.filter(p => p.includes(' /api/'))
    await diag.fechar(ctx)
    ok(`celular 390×844 no normal: visitante com convite; conta nova 0/60; 3 ciclos Abrir câmera → ra.html → QR da conta → ABRIR BAÚ → virar → Abrir meu grimório → Início com ${recebidas.join(', ')} (contador e última carta pela data do servidor, destaque abre a mais recente); câmera encerrada ao sair (0 trilhas vivas); cota diária conferida; giro, segundo plano e recarga — ${pedidos.length} pedidos, 0 da casa (${compartilhadas} ilustrações em /casa/img/cartas/), 0 iframe da casa, ${api.length} à API (${pedidos.filter(p => p === 'POST /api/draws').length} sorteios)`)
  })

  // 4. Troca de conta e saída sem resumo de outra pessoa (inclusive resposta atrasada).
  await diag.etapa('troca-de-conta', async () => {
    const pedidos = []
    const ctxA = await browser.newContext(); const a = await novaConta(ctxA, 'Conta A')
    const contaA = (await (await ctxA.request.get(`${origin}/api/auth/me`)).json()).id
    const ids = psql("SELECT id FROM legends ORDER BY numero LIMIT 3").trim().split('\n')
    psql(`INSERT INTO user_cards (id, user_id, legend_id, collected_at) SELECT gen_random_uuid()::text, '${contaA}', l, now() - interval '2 days' FROM unnest(ARRAY['${ids.join("','")}']) AS l`)
    const cookiesA = await ctxA.cookies(); await ctxA.close()
    const ctxB = await browser.newContext(); const b = await novaConta(ctxB, 'Conta B'); await ctxB.close()

    const ctx = await contexto(browser, 'troca-390x844', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, pedidos)
    await ctx.addCookies(cookiesA)
    const page = await ctx.newPage()
    await page.goto(site); await entradaPronta(page)
    await page.waitForFunction(() => /^\s*3\/60/.test(document.querySelector('.resumo-progresso')?.textContent ?? ''))
    // Linha do tempo do resumo, com a marca da troca.
    await page.evaluate(() => {
      window.__linha = []; window.__trocou = false
      const anotar = () => window.__linha.push({ trocou: window.__trocou, p: document.querySelector('.resumo-progresso')?.textContent.trim() ?? null, carregando: !!document.querySelector('.resumo-carregando') })
      new MutationObserver(anotar).observe(document.body, { childList: true, subtree: true, characterData: true })
    })
    // A: Álbum e volta ao Início → novo GET /api/album da conta A, SEGURADO 2 s; enquanto isso, B entra.
    let segurar = true
    await ctx.route('**/api/album', async rota => { if (segurar) { segurar = false; await new Promise(r => setTimeout(r, 2000)) } return rota.continue() })
    await page.getByRole('button', { name: /Ver álbum/ }).click(); await page.locator('.grimorio-fechar').click()
    await page.waitForTimeout(150)
    await page.evaluate(async ({ email, senha }) => {
      const h = { 'Content-Type': 'application/json', 'X-Bau-Request': '1' }
      await fetch('/api/auth/logout', { method: 'POST', headers: h })
      const r = await fetch('/api/auth/login', { method: 'POST', headers: h, body: JSON.stringify({ email, password: senha }) })
      if (!r.ok) throw Error(`login B ${r.status}`)
      window.__trocou = true
      window.dispatchEvent(new Event('bau-auth-change'))
    }, { email: b.email, senha: b.senha })
    await page.waitForFunction(() => /^\s*0\/60/.test(document.querySelector('.resumo-progresso')?.textContent ?? ''), null, { timeout: 15000 })
    await page.waitForTimeout(2500)   // a resposta segurada da conta A chega depois disto
    const linha = await page.evaluate(() => window.__linha)
    const vazou = linha.filter(e => e.trocou && e.p && !/^0\/60/.test(e.p))
    assert.deepEqual(vazou, [], `depois da troca, o resumo da conta A apareceu para B: ${JSON.stringify(vazou.slice(0, 3))}`)
    assert.match((await resumo(page)).progresso, /^0\/60/, 'B termina com o próprio resumo')
    // Sair: convite, sem números.
    await page.evaluate(async () => { await fetch('/api/auth/logout', { method: 'POST', headers: { 'X-Bau-Request': '1' } }); window.dispatchEvent(new Event('bau-auth-change')) })
    await page.waitForFunction(() => !!document.querySelector('.resumo-entrar'))
    assert.equal((await resumo(page)).progresso, null, 'depois de sair: convite, sem contador')
    await conferirSemCasa('troca de conta', pedidos, page)
    await diag.fechar(ctx)
    ok(`troca de conta A (3/60) → B (0/60) com o GET /api/album de A segurado 2 s: ${linha.filter(e => e.trocou).length} mudanças observadas depois da troca, nenhuma com o resumo de A; sair volta ao convite`)
  })

  // 5. Tamanhos.
  await diag.etapa('tamanhos', async () => {
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [412, 915], [568, 320], [844, 390]]) {
      const pedidos = []
      const ctx = await contexto(browser, `tam-${w}x${h}`, { viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, pedidos)
      const page = await ctx.newPage()
      await page.goto(site); await entradaPronta(page)
      const m = await page.evaluate(() => {
        const r = s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, h: q.height } }
        const menu = document.querySelector('header.menu').getBoundingClientRect()
        return { sw: document.documentElement.scrollWidth, w: innerWidth, h: innerHeight, menuB: menu.bottom, abrir: r('.botao-principal'), album: r('.botao-secundario') }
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
    ok('320×568, 360×640, 390×844, 412×915, 568×320 e 844×390 (visitante): sem rolagem lateral; Abrir câmera e Ver álbum ≥ 44 px, abaixo do cabeçalho e alcançáveis, sem sobreposição; nada da casa')
  })

  // 6. Teclado, diagnóstico e computador.
  await diag.etapa('teclado-diagnostico-computador', async () => {
    const pedidos = []
    const ctx = await contexto(browser, 'teclado', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, pedidos)
    const page = await ctx.newPage()
    await page.goto(site); await entradaPronta(page)
    assert.match(await page.evaluate(() => document.activeElement?.textContent ?? ''), /Abrir câmera/, 'foco inicial em Abrir câmera')
    const chamas = await page.evaluate(() => [...document.querySelectorAll('.vela-chama')].map(e => getComputedStyle(e).animationName + '|' + getComputedStyle(e).animationPlayState))
    await page.getByRole('button', { name: 'Versão' }).click()
    await page.waitForFunction(() => !/consultando/.test(document.querySelector('dialog.diagnostico-dialogo')?.textContent ?? 'consultando'))
    const texto = await page.locator('dialog.diagnostico-dialogo').textContent()
    const versao = await (await ctx.request.get(`${origin}/versao.json`)).json()
    assert.ok(texto.includes(versao.commit), `Versão mostra o commit do build (${versao.commit})`)
    assert.equal(/alterações locais/.test(texto), versao.alteracoesLocais, 'Versão indica alterações locais como o versao.json')
    assert.match(texto, /direta/)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('dialog.diagnostico-dialogo').evaluate(d => d.open), false, 'Escape fecha o diagnóstico')
    await page.getByRole('button', { name: /Ver álbum/ }).focus(); await page.keyboard.press('Enter')
    await page.locator('.grimorio-fechar').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('link', { name: /Abrir câmera/ }).waitFor()
    await conferirSemCasa('teclado', pedidos, page)
    await diag.fechar(ctx)
    for (const [w, h] of [[1366, 768], [390, 844]]) {
      const ped = []
      const c = await contexto(browser, `pc-${w}x${h}`, { viewport: { width: w, height: h }, reducedMotion: 'reduce' }, ped)
      const p = await c.newPage()
      await p.goto(site)
      assert.equal(await p.evaluate(() => document.documentElement.dataset.experiencia), 'casa', `${w}×${h} com mouse: computador`)
      await p.waitForTimeout(1500)
      assert.deepEqual(caminhos(ped).filter(exclusivoDaCasa), [], 'a casa não é carregada antes do pedido')
      await p.getByRole('button', { name: /Entrar na casa/ }).click()
      await p.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.diagnostico?.pronta, null, { timeout: 60000 })
      assert.ok(caminhos(ped).some(exclusivoDaCasa), 'depois do pedido, a casa é carregada')
      await diag.fechar(c)
    }
    ok(`teclado e diagnóstico: foco inicial em Abrir câmera; "Versão" = ${'versao.json'} do build normal e fecha com Escape; Enter/Escape no Álbum; chamas paradas com movimento reduzido (${chamas.join(', ')}); computador 1366×768 e janela 390×844 com mouse: casa só depois de "Entrar na casa"`)
  })

  // 7. Firefox (opcional).
  if (FIREFOX) {
    await diag.etapa('firefox', async () => {
      for (const [rotulo, prefs, esperado] of [['ponteiro grosso sem hover', { 'ui.primaryPointerCapabilities': 1, 'ui.allPointerCapabilities': 1 }, 'direta'], ['mouse', {}, 'casa']]) {
        const ff = await firefox.launch({ channel: 'moz-firefox', executablePath: FIREFOX, headless: true, timeout: 90000, firefoxUserPrefs: prefs })
        try {
          const ctx = await ff.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
          const pedidos = []; ctx.on('request', r => { const u = new URL(r.url()); if (u.origin === origin) pedidos.push(`${r.method()} ${u.pathname}`) })
          const page = await ctx.newPage()
          await page.goto(site)
          assert.equal(await page.evaluate(() => document.documentElement.dataset.experiencia), esperado)
          if (esperado === 'direta') {
            await entradaPronta(page)
            await page.getByRole('button', { name: /Ver álbum/ }).click(); await page.locator('.grimorio-fechar').click()
            await page.waitForTimeout(800)
            assert.deepEqual(caminhos(pedidos).filter(exclusivoDaCasa), [], 'Firefox: nada da casa')
            assert.equal(await page.locator('iframe.casa-moldura').count(), 0)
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
try { const saida = removerContas(criadas); if (saida) console.log(saida.trim()) } catch (e) { console.error('aviso: contas de teste não removidas:', e.message) }
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações do celular sem casa (site normal) passaram. Registro: ${diag.pasta}`)
