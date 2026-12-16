// Navegação principal, casa, Álbum e conta em navegador real (Playwright/Chromium).
// Requer o site em BAU_TEST_ORIGIN (padrão http://localhost:5175; use o build de `npm start`)
// e a API ligada a um banco de TESTES: o teste cria contas descartáveis (@example.com).
// Uso: node tests/navegacao-browser.mjs
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const destination = 'tests/artifacts/navegacao'
await mkdir(destination, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.EDITOR_TEST_BROWSER || undefined,
  headless: true,
  // A casa (CSS 3D, ~7 mil nós) precisa de GPU para rodar em tempo real; sem GPU (SwiftShader) cai
  // para 2–3 fps e os testes expiram. BAU_TEST_SOFTWARE=1 força a renderização por software.
  args: process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist'],
})
// Espera as animações de entrada (livro, painéis) terminarem antes de medir posições.
const settled = page => page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity), null, { timeout: 20000 })
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const sizes = [[1440, 900], [1024, 768], [390, 844], [360, 640], [320, 568], [844, 390], [667, 375], [568, 320]]
const results = []
const ok = message => { results.push(message); console.log('ok -', message) }
const intersects = (a, b) => a.x < b.x + b.width - 1 && a.x + a.width > b.x + 1 && a.y < b.y + b.height - 1 && a.y + a.height > b.y + 1
const nav = page => page.locator('.menu-principal')
const casa = page => page.frame({ url: /\/casa\/index\.html/ })

// `!!`: devolver um objeto da casa criaria um handle que mantém o iframe vivo depois de removido.
async function waitHouse(page) {
  await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit, null, { timeout: 30000 })
  await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 30000 })
  return casa(page)
}
async function enterHouse(page) {
  await page.getByRole('button', { name: 'Entrar na casa' }).click()
  return waitHouse(page)
}
// Tela inicial leve: entrada com velas, sem iframe, áudio, vídeo nem canvas; as únicas
// animações contínuas permitidas são as duas chamas das velas (e nenhuma com movimento reduzido).
// Etapa 16: no computador a ação principal é "Entrar na casa"; no celular (experiência direta) é "Abrir câmera".
const ACAO = '.limiar .botao-entrar, .limiar .botao-principal'
async function lightHome(page, label) {
  await page.locator(ACAO).first().waitFor()
  const state = await page.evaluate(() => {
    const infinitas = document.getAnimations().filter(a => a.effect?.getTiming().iterations === Infinity && a.playState === 'running')
    return {
      pesados: document.querySelectorAll('iframe, audio, video, canvas').length,
      velas: document.querySelectorAll('.entrada-cena .lanterna .vela-chama').length,
      outrasAnimacoes: infinitas.filter(a => !a.effect.target?.classList?.contains('vela-chama')).length,
      reduzido: matchMedia('(prefers-reduced-motion: reduce)').matches, chamasAnimadas: infinitas.length,
    }
  })
  assert.deepEqual([state.pesados, state.velas, state.outrasAnimacoes], [0, 2, 0], `${label}: tela inicial deve ser leve e ter as duas velas ${JSON.stringify(state)}`)
  if (state.reduzido) assert.equal(state.chamasAnimadas, 0, `${label}: com movimento reduzido as chamas ficam paradas`)
  else assert.ok(state.chamasAnimadas <= 2, `${label}: no máximo as duas chamas animadas`)
  // As velas ficam dentro da tela (laterais), sem cobrir o título nem o botão.
  const [velas, entrar, vw, vh] = await page.evaluate(sel => [[...document.querySelectorAll('.lanterna')].map(el => el.getBoundingClientRect().toJSON()), document.querySelector(sel).getBoundingClientRect().toJSON(), innerWidth, innerHeight], ACAO)
  for (const v of velas) {
    assert.ok(v.left >= -2 && v.right <= vw + 2 && v.top >= 0 && v.bottom <= vh, `${label}: vela fora da tela ${JSON.stringify(v)}`)
    assert.ok(!intersects(v, entrar), `${label}: vela cobre "Entrar na casa"`)
  }
}

async function layout(page, width, height, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  assert.ok(overflow <= 0, `${label}: rolagem horizontal de ${overflow}px`)
  const texts = (await nav(page).locator('> *').allInnerTexts()).map(t => t.trim().toLocaleLowerCase('pt-BR'))
  assert.deepEqual(texts, ['início', 'álbum', 'câmera'], `${label}: ordem do menu`)
  assert.equal(await page.locator('.menu-movimento').count(), 0, `${label}: botão de ondas não deve existir`)
  const items = ['.marca', '.menu-principal > :nth-child(1)', '.menu-principal > :nth-child(2)',
    '.menu-principal > :nth-child(3)', '.menu-conta > :first-child', '.menu-conta > :last-child']
  const boxes = []
  for (const selector of items) {
    const box = await page.locator(selector).boundingBox()
    assert.ok(box, `${label}: ${selector} ausente`)
    assert.ok(box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1,
      `${label}: ${selector} fora da tela ${JSON.stringify(box)}`)
    assert.ok(box.height >= 32, `${label}: ${selector} com área de toque pequena (${box.height}px)`)
    boxes.push([selector, box])
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    assert.ok(!intersects(boxes[i][1], boxes[j][1]), `${label}: ${boxes[i][0]} sobrepõe ${boxes[j][0]}`)
  }
  // Álbum no centro exato da página; Início à esquerda e Câmera à direita, encostados nele.
  const [inicio, album, camera] = [boxes[1][1], boxes[2][1], boxes[3][1]]
  const center = album.x + album.width / 2
  assert.ok(Math.abs(center - width / 2) <= 2, `${label}: Álbum fora do centro (${center} vs ${width / 2})`)
  assert.ok(inicio.x + inicio.width <= album.x && camera.x >= album.x + album.width, `${label}: ordem visual`)
  assert.ok(album.x - (inicio.x + inicio.width) < width * 0.12 && camera.x - (album.x + album.width) < width * 0.12,
    `${label}: Início/Câmera devem ficar próximos do Álbum`)
  // Conta à direita: o último item da conta termina no lado direito da tela.
  assert.ok(boxes[5][1].x + boxes[5][1].width > width * 0.75, `${label}: conta não está à direita`)
}

// Capa do livro legível: título inteiro dentro da página da capa, sem cortes.
async function coverReadable(page, label) {
  const result = await page.evaluate(() => {
    const capa = document.querySelector('.capa')
    const title = capa?.querySelector('h3')
    if (!capa || !title) return null
    const c = capa.getBoundingClientRect(), t = title.getBoundingClientRect()
    const range = document.createRange(); range.selectNodeContents(title)
    const lines = [...range.getClientRects()]
    return { capa: [c.left, c.right, c.top, c.bottom], titulo: [t.left, t.right, t.top, t.bottom],
      linhas: lines.map(r => [Math.round(r.left), Math.round(r.right)]), fonte: parseFloat(getComputedStyle(title).fontSize),
      transbordo: title.scrollWidth - title.clientWidth,
      // Linhas ocupadas por cada palavra (texto entre <br>): 1 = palavra inteira numa linha.
      palavras: [...title.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => {
        const r = document.createRange(); r.selectNodeContents(n)
        return new Set([...r.getClientRects()].map(rect => Math.round(rect.top))).size }) }
  })
  assert.ok(result, `${label}: capa ausente`)
  const [cl, cr, ct, cb] = result.capa
  assert.ok(result.transbordo <= 1, `${label}: título transborda ${result.transbordo}px`)
  // Nenhuma palavra partida ao meio: o texto renderizado tem as mesmas 3 palavras do título.
  assert.deepEqual(result.palavras, [1, 1, 1], `${label}: palavra partida em mais de uma linha no título (${result.palavras})`)
  for (const [l, r] of result.linhas) assert.ok(l >= cl - 1 && r <= cr + 1, `${label}: linha do título cortada ${l}-${r} fora de ${cl}-${cr}`)
  assert.ok(result.titulo[2] >= ct - 1 && result.titulo[3] <= cb + 1, `${label}: título cortado na vertical`)
  assert.ok(result.fonte >= 12, `${label}: título ilegível (${result.fonte}px)`)
  return result
}

try {
  // 1. Layout, tela inicial leve, Álbum direto, casa sob demanda e capa legível em várias telas, sem sessão.
  const covers = []
  for (const [width, height] of sizes) {
    const label = `${width}x${height}`
    const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 760, hasTouch: width < 760 })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(origin)
    await page.locator('.menu-inscrever').waitFor()
    await lightHome(page, label)
    const celular = width < 760                       // contexto com toque: experiência direta, sem casa
    assert.equal(await page.evaluate(() => document.documentElement.dataset.experiencia), celular ? 'direta' : 'casa')
    const entrar = await page.locator(ACAO).first().boundingBox()
    assert.ok(entrar.y >= 0 && entrar.y + entrar.height <= height && entrar.height >= 32, `${label}: ação principal visível e tocável`)
    if (celular) assert.equal(await page.getByRole('button', { name: /Entrar na casa/ }).count(), 0, `${label}: sem "Entrar na casa" no celular`)
    await layout(page, width, height, label)
    await page.screenshot({ path: `${destination}/inicio-${label}.png` })
    await nav(page).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio').waitFor()
    assert.equal(await page.locator('.dossie-abas, .indice-lendas').count(), 0, `${label}: sem abas nem catálogo paralelo`)
    await page.locator('.grimorio-aviso').getByRole('button', { name: 'Inscrever-se' }).waitFor()
    await page.locator('.capa h3').waitFor()
    await settled(page)
    await layout(page, width, height, `${label} com Álbum`)
    const top = (await page.locator('.grimorio').boundingBox()).y
    const menuBottom = await page.locator('.menu').evaluate(el => el.getBoundingClientRect().bottom)
    assert.ok(top >= menuBottom - 1, `${label}: livro coberto pelo cabeçalho (${top} < ${menuBottom})`)
    const fechar = await page.locator('.grimorio-fechar').boundingBox()
    assert.ok(fechar && fechar.y >= menuBottom - 1 && fechar.y + fechar.height <= height, `${label}: Fechar inacessível`)
    covers.push(`${label}: título ${(await coverReadable(page, label)).fonte.toFixed(1)}px`)
    await page.screenshot({ path: `${destination}/album-${label}.png` })
    assert.equal(await page.locator('.casa-moldura').count(), 0, `${label}: o Álbum não carrega a casa`)
    await nav(page).getByRole('button', { name: 'Início' }).click()
    await page.locator('.grimorio').waitFor({ state: 'detached' })
    await lightHome(page, `${label} depois do Álbum`)
    if (celular) {
      // Celular: nada de casa. Ver álbum e Abrir câmera à mão, e nenhum iframe criado.
      assert.ok(await page.getByRole('button', { name: /Ver álbum/ }).isVisible())
      assert.equal(await page.getByRole('link', { name: /Abrir câmera/ }).getAttribute('href'), '/ra.html')
      assert.equal(await page.locator('iframe').count(), 0)
      assert.deepEqual(errors, [], `${label}: erros de página`)
      await context.close()
      continue
    }
    // Entrar na casa: o iframe só existe a partir daqui.
    const house = await enterHouse(page)
    assert.equal(await house.locator('#limiar').isVisible(), true, `${label}: apresentação da casa`)
    assert.equal(await house.evaluate(() => getComputedStyle(document.getElementById('topo')).display), 'none')
    await layout(page, width, height, `${label} na casa`)
    await page.screenshot({ path: `${destination}/casa-${label}.png` })
    await nav(page).getByRole('button', { name: 'Início' }).click()
    await page.locator('.casa-moldura').waitFor({ state: 'detached' })
    await lightHome(page, `${label} depois da casa`)
    assert.deepEqual(errors, [], `${label}: erros de página`)
    await context.close()
  }
  ok(`menu Início · Álbum · Câmera com Álbum centralizado, sem botão de ondas, sem sobreposição nem rolagem lateral em ${sizes.map(s => s.join('x')).join(', ')}`)
  ok(`tela inicial leve (sem iframe, áudio, canvas nem laços) em todas as telas; no computador "Entrar na casa" abre a casa e Início a descarrega; no celular (toque) a entrada é direta — Abrir câmera e Ver álbum, sem "Entrar na casa" nem iframe; Álbum abre o livro sem carregar a casa`)
  ok(`capa do livro sem cortes (${covers.join('; ')})`)

  // 2. Zoom de texto: fonte raiz 150% no livro em 320×568.
  {
    const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true })
    const page = await context.newPage()
    await page.goto(`${origin}/?album=1`)
    await page.addStyleTag({ content: 'html { font-size: 150% !important; } body { zoom: 1.25; }' })
    await page.locator('.capa h3').waitFor()
    await settled(page)
    await coverReadable(page, '320x568 com zoom 125%')
    const fechar = page.locator('.grimorio-fechar')
    await fechar.scrollIntoViewIfNeeded()
    assert.ok(await fechar.isVisible())
    await page.screenshot({ path: `${destination}/album-zoom-320x568.png` })
    ok('com zoom de 125% em 320×568: capa legível e Fechar alcançável')
    await context.close()
  }

  // 3. URLs: ?album e ?lendas (antigo dossiê) abrem o livro; /casa/index.html leva ao site.
  {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 } })
    const page = await context.newPage()
    for (const path of ['/?album=1', '/?lendas=1']) {
      await page.goto(`${origin}${path}`)
      await page.locator('.grimorio').waitFor()
      assert.equal(await page.locator('.dossie-abas, .indice-lendas, .dossie').count(), 0)
      assert.equal(await page.locator('iframe').count(), 0, `${path}: o livro abre sem carregar a casa`)
    }
    await page.locator('.grimorio-fechar').click()
    await lightHome(page, 'fechar o livro aberto por URL')
    await page.goto(`${origin}/casa/index.html`)
    await page.waitForURL(url => new URL(url).pathname === '/')
    await lightHome(page, '/casa/index.html sozinho')
    ok('?album e ?lendas abrem o livro sem a casa; fechar leva à tela inicial; /casa/index.html aberto sozinho leva ao site')
    await context.close()
  }

  // 4. Conta: inscrição, sessão, coleção real, leitura da carta no livro, retorno à câmera, sair.
  //    Etapa 16: janela estreita COM MOUSE (a casa só existe no computador); o celular é o bloco 4b.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    const email = `nav-${Date.now()}@example.com`
    await page.goto(origin)
    await page.locator('.menu-inscrever').click()
    await page.getByLabel('Nome').fill('Leitora')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel(/Senha/).fill('senha-de-teste-123')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await page.locator('.menu-usuario').waitFor()
    await page.reload()
    await page.locator('.menu-usuario').waitFor()
    // Recarregar mostra a tela inicial; navegar na casa e abrir o álbum não conquistam cartas.
    await lightHome(page, 'recarga com sessão')
    let house = await enterHouse(page)
    // Entrada direta da própria casa (a caminhada do jardim é lenta sem GPU).
    await house.evaluate(() => Bau.corredor.entrar())
    await house.waitForFunction(() => Bau.corredor.estado.dentro && getComputedStyle(document.getElementById('ficha')).opacity === '1', null, { timeout: 60000 })
    await house.locator('#btn-dossie').click()
    await page.locator('.grimorio').waitFor()
    await page.locator('.grimorio-aviso', { hasText: 'ainda não está na sua coleção' }).waitFor()
    assert.equal((await (await context.request.get(`${origin}/api/album/progress`)).json()).obtained, 0)
    assert.equal(await page.locator('.posicao.revelada').count(), 0)
    ok('"VER NO ÁLBUM" na casa abre o livro na posição lacrada, sem conceder carta (0/60)')
    // Uma carta real pelo sorteio da API; o livro lê a coleção verdadeira.
    const qrHeader = { 'X-Bau-Qr': (await (await context.request.get(`${origin}/api/qr`)).json()).token }
    const draw = await (await context.request.post(`${origin}/api/draws`, { headers: { ...headers, ...qrHeader, 'Idempotency-Key': `nav-${Date.now()}` } })).json()
    await nav(page).getByRole('button', { name: 'Início' }).click()
    await lightHome(page, 'Início a partir do livro')
    house = await enterHouse(page)
    await house.evaluate(id => Bau.abrirDossie(Bau.lendas.findIndex(l => l.id === id)), draw.legend.id)
    await page.locator('.inspecao-carta').waitFor()
    assert.match(await page.locator('.inspecao-carta').getAttribute('aria-label'), new RegExp(draw.legend.nome))
    await page.getByRole('button', { name: /na carta para virar/ }).click()
    await page.locator('.inspecao-carta .carta2[data-face="verso"]').waitFor()
    assert.ok((await page.locator('.inspecao-carta .carta2-resumo').innerText()).length > 80, 'relato resumido legível no verso')
    ok(`carta conquistada (${draw.legend.nome}) aberta da casa direto na leitura do livro; relato legível`)
    await page.keyboard.press('Escape')
    await page.locator('.inspecao').waitFor({ state: 'detached' })
    await page.keyboard.press('Escape')
    await page.locator('.grimorio').waitFor({ state: 'detached' })
    await waitHouse(page) // fechar o livro aberto pela casa devolve a casa
    await page.locator('.menu-sair').click()
    await page.locator('.menu-inscrever').waitFor()
    await page.goto(`${origin}/?conta=1&retorno=ritual`)
    await page.getByText('Depois, você volta para a câmera').waitFor()
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel(/Senha/).fill('senha-de-teste-123')
    await page.locator('.conta-texto').getByRole('button', { name: 'Entrar', exact: true }).click()
    await page.waitForURL(/\/ra\.html$/)
    ok('inscrição, sessão após recarga, sair e login com retorno=ritual voltando a /ra.html')
    await page.goto(origin)
    assert.equal(await nav(page).getByRole('link', { name: 'Câmera' }).getAttribute('href'), '/ra.html')
    // Teclado: Tab chega ao Álbum, Enter abre, Escape fecha e devolve o foco.
    const albumButton = nav(page).getByRole('button', { name: 'Álbum' })
    await albumButton.focus()
    await page.keyboard.press('Enter')
    await page.locator('.grimorio').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.grimorio').waitFor({ state: 'detached' })
    await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Álbum', null, { timeout: 2000 })
    ok('teclado: Enter abre o Álbum, Escape fecha e devolve o foco ao botão')
    await context.close()
  }

  // 4b. Celular com conta (etapa 16): entrada direta; sem conta, convite para entrar; com conta, o resumo vem do
  //     GET /album (contador e última carta pela data registrada no servidor), sem casa.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const pedidos = []; context.on('request', r => pedidos.push(new URL(r.url()).pathname))
    const page = await context.newPage()
    await page.goto(origin)
    await page.locator('.resumo-vazio', { hasText: 'Entre na sua conta' }).waitFor()
    const email = `movel-${Date.now()}@example.com`
    await context.request.post(`${origin}/api/auth/register`, { headers, data: { username: 'Leitora Móvel', email, password: 'senha-de-teste-123' } })
    await page.reload()
    await page.locator('.menu-usuario').waitFor()
    await page.waitForFunction(() => /^\s*0\/60/.test(document.querySelector('.resumo-progresso')?.textContent ?? ''))
    assert.ok(await page.locator('.resumo-vazio').isVisible(), 'conta sem cartas: estado vazio')
    const qrHeader = { 'X-Bau-Qr': (await (await context.request.get(`${origin}/api/qr`)).json()).token }
    const draw = await (await context.request.post(`${origin}/api/draws`, { headers: { ...headers, ...qrHeader, 'Idempotency-Key': `movel-${Date.now()}` } })).json()
    await nav(page).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio').waitFor()
    await nav(page).getByRole('button', { name: 'Início' }).click()
    await page.waitForFunction(() => /^\s*1\/60/.test(document.querySelector('.resumo-progresso')?.textContent ?? ''))
    assert.equal(await page.locator('.resumo-ultima-nome').textContent(), draw.legend.nome)
    await page.locator('.resumo-ultima').click()
    await page.locator('.inspecao-carta').waitFor()
    assert.match(await page.locator('.inspecao-carta').getAttribute('aria-label'), new RegExp(draw.legend.nome))
    assert.deepEqual(pedidos.filter(p => p.startsWith('/casa/') && !p.startsWith('/casa/img/cartas/')), [], 'nenhum recurso da casa no celular')
    assert.equal(await page.locator('iframe').count(), 0)
    ok(`celular com conta: sem conta, convite para entrar; com conta, 0/60 e estado vazio; depois do sorteio, 1/60 e última carta "${draw.legend.nome}" (aberta no Álbum pelo destaque); nenhum recurso da casa`)
    await context.close()
  }

  // 5. Com sessão e nome longo: conta à direita sem sobrepor o menu.
  for (const [width, height] of [[320, 568], [390, 844], [568, 320], [667, 375], [1024, 768]]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 760, hasTouch: width < 760 })
    await context.request.post(`${origin}/api/auth/register`, { headers,
      data: { username: 'Maria Aparecida dos Santos Oliveira', email: `longo-${width}-${Date.now()}@example.com`, password: 'senha-de-teste-123' } })
    const page = await context.newPage()
    await page.goto(origin)
    await page.locator('.menu-usuario').waitFor()
    await layout(page, width, height, `${width}x${height} com sessão`)
    await context.close()
  }
  ok('com sessão e nome longo: Minha conta e Sair sem sobreposição em retrato e paisagem')

  // 6. Movimento reduzido do sistema continua respeitado (sem botão no cabeçalho).
  {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' })
    await context.addInitScript(() => { if (window === window.top) localStorage.setItem('bau-das-lendas-movimento-reduzido', 'true') })
    const page = await context.newPage()
    await page.goto(origin)
    await lightHome(page, 'movimento reduzido')
    const house = await enterHouse(page)
    assert.equal(await house.evaluate(() => Bau.movimentoReduzido), true)
    assert.equal(await page.evaluate(() => localStorage.getItem('bau-das-lendas-movimento-reduzido')), null, 'preferência herdada do botão removido é descartada')
    assert.equal(await house.locator('#limiar').isVisible(), true, 'a casa abre mesmo com a preferência antiga salva')
    ok('prefers-reduced-motion chega à casa; preferência herdada do antigo botão não esconde a casa')
    await context.close()
  }

  // 7. Ciclo de vida da casa: carregamento, falha e nova tentativa, Álbum (descarrega e volta no
  //    mesmo ponto), aba oculta (laços param) e Início/recarga (descarrega).
  {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(origin)
    // Teclado: o foco chega a "Entrar na casa"; Enter abre a casa e o foco passa para ela.
    await page.locator('.limiar .botao-entrar').focus()
    await page.keyboard.press('Enter')
    let house = await waitHouse(page)
    await page.waitForFunction(() => document.activeElement?.classList.contains('casa-moldura'))
    // Falha: catálogo indisponível → aviso com "Tentar novamente"; ao voltar, a casa abre.
    await nav(page).getByRole('button', { name: 'Início' }).click()
    await context.route(/\/api\/legends$|\/lendas-ra\.json$/, route => route.abort())
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    await page.locator('.casa-aviso').getByText('Não foi possível abrir a casa').waitFor({ timeout: 30000 })
    await context.unroute(/\/api\/legends$|\/lendas-ra\.json$/)
    await page.getByRole('button', { name: 'Tentar novamente' }).click()
    house = await waitHouse(page)
    errors.length = 0 // o erro do catálogo derrubado de propósito
    ok('carregando → falha do catálogo mostra "Tentar novamente"; a nova tentativa abre a casa')
    // Álbum descarrega a casa; Fechar recria no mesmo ponto do corredor.
    await house.evaluate(() => Bau.corredor.entrar())
    await house.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 60000 })
    await house.evaluate(() => Bau.corredor.irPara(25))
    await house.waitForFunction(() => Math.abs(Bau.corredor.estado.camZ - Bau.corredor.estado.alvoZ) < 3 && Bau.corredor.estado.i === 25, null, { timeout: 60000 })
    const trechos = await house.evaluate(() => Bau.trechos.ativos())
    assert.ok(trechos.montados <= 10 && trechos.emCache <= trechos.limiteCache, `trechos limitados: ${JSON.stringify(trechos)}`)
    const z = await house.evaluate(() => Bau.corredor.estado.camZ)
    await page.waitForTimeout(900) // a casa informa a posição a cada 700 ms
    await nav(page).getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.grimorio').waitFor()
    assert.equal(await page.locator('.casa-moldura').count(), 0, 'sob o Álbum a casa é descarregada')
    await page.locator('.grimorio-fechar').click()
    house = await waitHouse(page)
    await house.waitForFunction(() => Bau.corredor.estado.dentro && Bau.corredor.estado.i === 25, null, { timeout: 30000 })
    assert.ok(Math.abs(await house.evaluate(() => Bau.corredor.estado.camZ) - z) < 40, 'volta no mesmo ponto do corredor')
    ok(`trechos limitados no corredor (${trechos.montados}/${trechos.total} montados, ${trechos.emCache} em cache); Álbum descarrega a casa e Fechar volta à carta 25`)
    // Aba oculta: animações pausadas e laços parados; ao voltar, retomam.
    // Desde a etapa 17 a agenda da casa avança só as animações VISÍVEIS (as distantes ficam paradas de
    // propósito); a 1ª animação infinita do documento pode ser um lacre distante. Por isso a conferência usa
    // o conjunto de todas: nenhuma avança com a aba oculta, e alguma avança ao voltar (migração 16/12/2026).
    const tempo = () => house.evaluate(() => JSON.stringify(document.getAnimations().filter(a => a.effect?.getTiming().iterations === Infinity).map(a => a.currentTime ?? null)))
    await house.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
    await page.waitForTimeout(300)
    const t0 = await tempo(); await page.waitForTimeout(800)
    assert.notEqual(t0, '[]', 'há animações infinitas na casa')
    assert.equal(await tempo(), t0, 'com a aba oculta as animações ficam paradas')
    assert.equal(await house.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length), 0)
    await house.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')) })
    await page.waitForTimeout(800)
    assert.notEqual(await tempo(), t0, 'ao voltar, as animações retomam')
    ok('aba oculta: animações e laços parados; retomam ao voltar')
    // Recarregar na casa volta à tela inicial; Início descarrega a casa e devolve o foco.
    await page.reload()
    await lightHome(page, 'recarga na casa')
    await enterHouse(page)
    await nav(page).getByRole('button', { name: 'Início' }).click()
    await page.locator('.casa-moldura').waitFor({ state: 'detached' })
    await lightHome(page, 'Início')
    await page.waitForFunction(() => document.activeElement?.classList.contains('botao-entrar'))
    // Entrar e sair de novo não acumula listeners na página do site.
    const listeners = []
    for (let i = 0; i < 3; i++) {
      await enterHouse(page)
      await nav(page).getByRole('button', { name: 'Início' }).click()
      await page.locator('.casa-moldura').waitFor({ state: 'detached' })
      const cdp = await context.newCDPSession(page); await cdp.send('HeapProfiler.collectGarbage')
      await cdp.send('Performance.enable'); listeners.push((await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'JSEventListeners').value); await cdp.detach()
    }
    assert.equal(new Set(listeners).size, 1, `listeners estáveis entre entradas: ${listeners}`)
    assert.deepEqual(errors, [])
    ok(`recarga e Início voltam à tela inicial (foco em "Entrar na casa"); 3 entradas/saídas com listeners estáveis (${listeners.join(', ')})`)
    await context.close()
  }
} finally {
  await browser.close()
}
console.log(`\n${results.length} verificações de navegação aprovadas.`)
