// Segurança no navegador, contra o build servido (npm start / vite preview):
//  - cabeçalhos realmente presentes nas páginas, na casa, na câmera e na API;
//  - nenhuma violação de CSP no percurso entrada → casa (iframe) → Álbum → câmera;
//  - o site não pode ser embutido por outra origem (a casa, da mesma origem, continua);
//  - 429 de login: mensagem com horário, sem repetição automática; falha de login sem eco;
//  - catálogo malicioso vindo da API não executa nada nos quadros da casa.
// Requer API ligada a banco de TESTES; BAU_TEST_DATABASE_URL + BAU_PYTHON para o helper de cartas.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const python = process.env.BAU_PYTHON || ['backend/.venv/bin/python', 'backend/.venv/Scripts/python.exe'].find(existsSync)
if (!python || !process.env.BAU_TEST_DATABASE_URL) { console.error('Defina BAU_PYTHON e BAU_TEST_DATABASE_URL (banco de testes).'); process.exit(2) }
const helper = (...args) => execFileSync(python, ['conta_teste.py', ...args], { cwd: 'backend', env: process.env, encoding: 'utf8' })
const results = []
const ok = message => { results.push(message); console.log('ok -', message) }
const browser = await chromium.launch({ headless: true, executablePath: process.env.EDITOR_TEST_BROWSER || undefined,
  args: process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist',
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })

// Coleta violações de CSP (evento do documento e mensagens do console) em todos os frames.
function vigiarCsp(page) {
  const violacoes = []
  page.on('console', m => { if (/Content Security Policy|Refused to (load|execute|apply|frame)/i.test(m.text())) violacoes.push(m.text()) })
  return violacoes
}
const cspScript = () => document.addEventListener('securitypolicyviolation', e => {
  (window.top.__csp = window.top.__csp || []).push(`${e.violatedDirective} ${e.blockedURI}`)
})

try {
  // 1. Cabeçalhos efetivamente servidos.
  {
    const context = await browser.newContext()
    for (const caminho of ['/', '/casa/index.html?embutido=1', '/ra.html', '/?album=1']) {
      const r = await context.request.get(`${origin}${caminho}`)
      const h = r.headers()
      assert.match(h['content-security-policy'] || '', /frame-ancestors 'self'/, caminho)
      assert.match(h['content-security-policy'], /script-src 'self' 'sha256-[A-Za-z0-9+/=]+'/)
      assert.equal(h['x-frame-options'], 'SAMEORIGIN', caminho)
      assert.equal(h['x-content-type-options'], 'nosniff')
      assert.equal(h['referrer-policy'], 'strict-origin-when-cross-origin')
      assert.match(h['permissions-policy'], /camera=\(self\)/); assert.match(h['permissions-policy'], /microphone=\(\)/)
      assert.equal(h['strict-transport-security'], undefined, 'sem HSTS no HTTP local')
    }
    const api = (await context.request.get(`${origin}/api/health`)).headers()
    assert.equal(api['x-frame-options'], 'DENY'); assert.match(api['content-security-policy'], /default-src 'none'/)
    assert.equal((await context.request.get(`${origin}/api/docs`)).status(), 200, 'docs só fora de produção (aqui: desenvolvimento)')
    ok('cabeçalhos presentes nas páginas (CSP com frame-ancestors \'self\', SAMEORIGIN, nosniff, Referrer-Policy, câmera só da origem, microfone desligado, sem HSTS local) e na API (DENY, CSP default-src \'none\')')
    await context.close()
  }

  // 2. Percurso completo sem violações de CSP; a casa funciona no iframe.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['camera'] })
    await context.addInitScript(cspScript)
    const page = await context.newPage()
    const violacoes = vigiarCsp(page), erros = []
    page.on('pageerror', e => erros.push(e.message))
    await page.goto(origin)
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit, null, { timeout: 30000 })
    await page.locator('.casa-aviso').waitFor({ state: 'detached' })
    const casa = page.frame({ url: /\/casa\/index\.html/ })
    await casa.evaluate(() => Bau.corredor.entrar())
    await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 30000 })
    await page.waitForTimeout(1500)
    await page.locator('.menu-principal').getByRole('button', { name: 'Álbum' }).click()
    await page.locator('.capa h3').waitFor()
    await page.goto(`${origin}/?qr=1`); await page.locator('.portal-teste svg').waitFor()
    await page.goto(`${origin}/ra.html`)
    await page.locator('#start').click()
    await page.waitForFunction(() => document.documentElement.dataset.camera === 'ativa', null, { timeout: 15000 })
    await page.goto(`${origin}/casa/cartas.html`); await page.locator('#mesa .carta-x').first().waitFor()
    const eventos = await page.evaluate(() => window.__csp || [])
    assert.deepEqual([...violacoes, ...eventos], [], 'nenhuma violação de CSP')
    assert.deepEqual(erros, [])
    ok('percurso entrada → casa (iframe, corredor) → Álbum → QR do baú → câmera → mesa de cartas sem nenhuma violação de CSP nem erro')
    await context.close()
  }

  // 3. Outra origem não consegue embutir o site; a casa (mesma origem) continua embutida.
  {
    const page = await browser.newPage()
    const bloqueios = vigiarCsp(page)
    await page.setContent(`<iframe id="f" src="${origin}/" width="400" height="300"></iframe>`)
    await page.waitForTimeout(2500)
    const embutido = page.frames().find(f => f !== page.mainFrame())
    const conteudo = await embutido.evaluate(() => document.querySelector('.menu-principal') ? 'site' : 'bloqueado').catch(() => 'bloqueado')
    assert.equal(conteudo, 'bloqueado', 'frame-ancestors/X-Frame-Options impedem o embutimento por outra origem')
    assert.ok(bloqueios.some(t => /frame-ancestors|X-Frame-Options/i.test(t)), bloqueios.join('\n'))
    ok('página de outra origem não consegue embutir o site (frame-ancestors \'self\' / SAMEORIGIN)')
    await page.close()
  }

  // 4. Login: falha uniforme sem eco; 429 com horário e sem repetição automática.
  {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.goto(`${origin}/?conta=1`)
    const email = `nao-existe-${randomUUID()}@example.com`
    await page.getByLabel('E-mail', { exact: true }).fill(email)
    await page.getByLabel(/Senha/).fill('senha-errada-123')
    await page.locator('.conta-texto').getByRole('button', { name: 'Entrar', exact: true }).click()
    await page.getByText('E-mail ou senha inválidos.').waitFor()
    assert.ok(!(await page.locator('.conta-texto').innerText()).includes(email), 'mensagem não repete o e-mail')
    let pedidos = 0
    await page.route('**/api/auth/login', route => { pedidos++; return route.fulfill({ status: 429, headers: { 'Retry-After': '600' },
      contentType: 'application/json', body: JSON.stringify({ detail: 'Muitas tentativas seguidas. Por segurança, tente novamente em 10 minutos.' }) }) })
    await page.locator('.conta-texto').getByRole('button', { name: 'Entrar', exact: true }).click()
    const aviso = page.getByText(/tente novamente em 10 minutos\. Liberado por volta das \d{2}:\d{2}\./)
    await aviso.waitFor()
    await page.waitForTimeout(2500)
    assert.equal(pedidos, 1, 'nenhuma repetição automática')
    ok('falha de login com mensagem única e sem eco do e-mail; 429 mostra "tente novamente em 10 minutos" + horário, sem reenviar sozinho')
    await context.close()
  }

  // 5. Catálogo malicioso (via API simulada) não executa nada nos quadros da casa.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const email = `xss-${randomUUID()}@example.com`
    assert.equal((await context.request.post(`${origin}/api/auth/register`, { headers, data: { username: 'Teste XSS', email, password: 'senha-de-teste-123' } })).status(), 201)
    helper('conceder', '--email', email, '--ids', 'loira-do-banheiro,a-maldicao-de-kayako-saeki')   // cartas com arte: caminho de imagem exercitado
    await context.route('**/api/legends', async route => {
      const original = await (await route.fetch()).json()
      original[0] = { ...original[0], nome: '<img src=x onerror="window.top.__xss=1">Loira', origem: '<b onmouseover="window.top.__xss=2">Guará</b>, Brasil',
        imagem: 'javascript:window.top.__xss=3' }
      original[1] = { ...original[1], imagem: '/casa/img/cartas/../../../api/health' }
      await route.fulfill({ json: original })
    })
    const page = await context.newPage()
    const dialogos = []; page.on('dialog', d => { dialogos.push(d.message()); d.dismiss() })
    await page.goto(origin)
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit, null, { timeout: 30000 })
    const casa = page.frame({ url: /\/casa\/index\.html/ })
    await casa.evaluate(() => Bau.corredor.entrar())
    await casa.waitForFunction(() => Bau.corredor.estado.dentro && document.querySelector('#mundo .carta[data-legend-id="loira-do-banheiro"] .carta-nome'), null, { timeout: 30000 })
    await page.waitForTimeout(1200)
    const quadro = await casa.evaluate(() => {
      const c = document.querySelector('#mundo .carta[data-legend-id="loira-do-banheiro"]')
      const k = document.querySelector('#mundo .carta[data-legend-id="a-maldicao-de-kayako-saeki"]')
      return { nome: c.querySelector('.carta-nome').textContent, local: c.querySelector('.carta-local').textContent,
        imgsInjetadas: c.querySelectorAll('.carta-nome img, .carta-local b').length,
        srcs: [...document.querySelectorAll('#mundo .carta img')].map(i => i.getAttribute('src')), kayako: k?.querySelector('img')?.getAttribute('src') ?? null }
    })
    assert.equal(quadro.nome, '<img src=x onerror="window.top.__xss=1">Loira', 'nome exibido como texto')
    assert.match(quadro.local, /^<b onmouseover=/)
    assert.equal(quadro.imgsInjetadas, 0)
    assert.ok(quadro.srcs.every(s => /^\/casa\/img\/cartas\/[a-z0-9-]+(-320\.webp|\.(jpg|png|webp))$/.test(s)), quadro.srcs.join(', '))
    assert.equal(quadro.kayako, null, 'caminho com ".." recusado')
    const ficha = await casa.evaluate(() => document.getElementById('ficha-nome').textContent)
    assert.equal(await page.evaluate(() => window.__xss ?? null), null)
    assert.deepEqual(dialogos, [])
    ok(`catálogo malicioso da API → quadros da casa: nome/local como texto, imagem "javascript:" e caminho com ".." recusados, nada executado (ficha: "${ficha.slice(0, 30)}…")`)
    await context.close()
  }
} finally {
  await browser.close()
}
console.log(`\n${results.length} verificações de segurança no navegador aprovadas (Chromium headless; não é teste de invasão).`)
