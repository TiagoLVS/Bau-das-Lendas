// Contas e privacidade no navegador, contra o build servido (npm start / vite preview):
//  - fontes locais (nenhuma requisição a outra origem) na entrada, casa, câmera e aviso de privacidade;
//  - aviso de privacidade acessível no login, no cadastro e na conta;
//  - troca de senha só pelo teclado, em tela pequena; o outro aparelho perde a sessão e a tela limpa
//    os dados da conta (Álbum e câmera); cópia do cookie antigo recusada;
//  - "esqueci minha senha" → caixa de saída LOCAL → link com o token no fragmento, removido do
//    endereço na hora → nova senha;
//  - baixar meus dados (arquivo JSON sem segredos) e excluir a conta.
// Requer a API ligada a um banco de TESTES com EMAIL_BACKEND=local e EMAIL_OUTBOX_DIR=BAU_TEST_CAIXA,
// e o site de teste em BAU_TEST_ORIGIN (padrão http://localhost:5175). A API de teste precisa de
// PUBLIC_ORIGIN = BAU_TEST_ORIGIN e dessa origem em ALLOWED_ORIGINS (o link de redefinição usa PUBLIC_ORIGIN).
//   BAU_TEST_ORIGIN=http://localhost:5185 BAU_TEST_CAIXA=/caminho/da/caixa BAU_PYTHON=... node tests/contas-browser.mjs
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { linkDeRedefinicao } from './link-redefinicao.mjs'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const caixa = process.env.BAU_TEST_CAIXA
const python = process.env.BAU_PYTHON || ['backend/.venv/bin/python'].find(existsSync)
if (!caixa || !python) { console.error('Defina BAU_TEST_CAIXA (EMAIL_OUTBOX_DIR da API de teste) e BAU_PYTHON.'); process.exit(2) }
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const results = []
const ok = message => { results.push(message); console.log('ok -', message) }
const browser = await chromium.launch({ headless: true, executablePath: process.env.EDITOR_TEST_BROWSER || undefined,
  args: process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist',
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })
const SENHA = 'senha-de-teste-123', NOVA = 'nova-senha-forte-456', TERCEIRA = 'terceira-senha-789'

// Último e-mail da caixa local, decodificado pelo próprio Python (quoted-printable/base64).
function ultimoEmail() {
  const arquivos = readdirSync(caixa).filter(n => n.endsWith('.eml')).sort()
  assert.ok(arquivos.length, 'nenhum e-mail na caixa local')
  return execFileSync(python, ['-I', '-c', 'import email,email.policy,sys;m=email.message_from_binary_file(open(sys.argv[1],"rb"),policy=email.policy.default);print(m["To"]);print(m.get_content())',
    join(caixa, arquivos.at(-1))], { encoding: 'utf8' })
}
const quantosEmails = () => existsSync(caixa) ? readdirSync(caixa).filter(n => n.endsWith('.eml')).length : 0

function externas(page) {
  const lista = []
  page.on('request', r => { const u = new URL(r.url()); if (['http:', 'https:'].includes(u.protocol) && u.origin !== origin) lista.push(r.url()) })
  return lista
}

async function semRolagemHorizontal(page, onde) {
  const { largura, janela } = await page.evaluate(() => ({ largura: document.documentElement.scrollWidth, janela: window.innerWidth }))
  assert.ok(largura <= janela, `${onde}: rolagem horizontal (${largura} > ${janela})`)
}

try {
  // 1. Fontes locais e aviso de privacidade.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await context.newPage()
    const fora = externas(page)
    const fontes = []
    page.on('response', r => { if (r.url().includes('/fontes/') && r.url().endsWith('.woff2')) fontes.push(r.status()) })
    await page.goto(origin)
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.evaluate(() => document.fonts.check('400 16px "DM Sans"') && document.fonts.check('500 32px "Cormorant Garamond"')))
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit, null, { timeout: 30000 })
    const casa = page.frame({ url: /\/casa\/index\.html/ })
    await casa.evaluate(() => document.fonts.ready)
    assert.ok(await casa.evaluate(() => [...document.fonts].some(f => f.family.includes('Newsreader') && f.status === 'loaded')), 'Newsreader local na casa')
    await page.goto(`${origin}/ra.html`); await page.evaluate(() => document.fonts.ready)
    await page.goto(`${origin}/casa/cartas.html`); await page.evaluate(() => document.fonts.ready)
    await page.goto(`${origin}/privacidade.html`); await page.evaluate(() => document.fonts.ready)
    assert.match(await page.locator('h1').innerText(), /Aviso de privacidade/)
    assert.match(await page.locator('main').innerText(), /não são enviadas ao servidor/)
    assert.ok(await page.locator('.pendente').count() >= 3, 'campos administrativos marcados como pendentes')
    assert.deepEqual(fora, [], 'nenhuma requisição a outra origem (fontes, scripts, estilos)')
    assert.ok(fontes.length >= 4 && fontes.every(s => s === 200 || s === 304), `fontes WOFF2 locais carregadas (304 = cache revalidado): ${fontes}`)
    const licenca = await context.request.get(`${origin}/fontes/licencas/dm-sans-OFL.txt`)
    assert.equal(licenca.status(), 200)
    // A caixa de saída local não é servida pelo site.
    for (const caminho of ['/backend/var/caixa-de-saida/', '/var/caixa-de-saida/x.eml', '/backend/.env']) {
      const r = await context.request.get(`${origin}${caminho}`)
      assert.ok(!(await r.text()).includes('Subject:'), caminho)
    }
    ok(`fontes locais (${fontes.length} WOFF2, 200/304) na entrada, casa, cartas, câmera e privacidade; nenhuma requisição externa; licenças servidas; caixa de saída não exposta`)
    await context.close()
  }

  // 2. Duas sessões da mesma conta (celular pequeno + outro aparelho); troca de senha pelo teclado.
  const email = `conta-${randomUUID().slice(0, 8)}@example.com`
  const celular = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, permissions: ['camera'] })
  const outro = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['camera'] })
  const p1 = await celular.newPage(), p2 = await outro.newPage()
  const erros = []
  for (const p of [p1, p2]) { p.on('pageerror', e => erros.push(e.message)) }
  {
    await p1.goto(`${origin}/?conta&modo=inscrever`)
    await p1.getByRole('link', { name: 'Aviso de privacidade' }).waitFor()
    await p1.getByLabel('Nome').fill('Pessoa Teste')
    await p1.getByLabel('E-mail').fill(email)
    await p1.getByLabel('Senha (10 a 128 caracteres)').fill(SENHA)
    await p1.keyboard.press('Enter')
    await p1.getByText('Bem-vindo, Pessoa Teste').waitFor()
    await p1.getByRole('link', { name: 'Aviso de privacidade' }).waitFor()
    await semRolagemHorizontal(p1, 'conta no celular')

    await p2.goto(`${origin}/?conta`)
    await p2.getByRole('link', { name: 'Aviso de privacidade' }).waitFor()      // também no login
    await p2.getByLabel('E-mail').fill(email)
    await p2.getByLabel('Senha (10 a 128 caracteres)').fill(SENHA)
    await p2.locator('.botao-ritual', { hasText: /^Entrar$/ }).click()
    await p2.getByText('Bem-vindo, Pessoa Teste').waitFor()
    const cookieAntigo = (await outro.cookies()).find(c => c.name === 'bau_session')
    assert.equal(cookieAntigo.path, '/api'); assert.ok(cookieAntigo.httpOnly)

    // Câmera aberta no outro aparelho, com a sessão ativa.
    const cam = await outro.newPage()
    await cam.goto(`${origin}/ra.html`)
    await cam.waitForFunction(() => document.documentElement.dataset.sessao === 'conta', null, { timeout: 15000 })

    // Teclado: abre "Alterar senha", preenche e envia sem mouse.
    const resumo = p1.locator('summary', { hasText: 'Alterar senha' })
    await resumo.focus(); await p1.keyboard.press('Enter')
    await p1.getByLabel('Senha atual').focus()
    await p1.keyboard.type('senha-errada-000')
    await p1.keyboard.press('Tab'); await p1.keyboard.type(NOVA)
    await p1.keyboard.press('Tab'); await p1.keyboard.type(NOVA)
    await p1.keyboard.press('Enter')
    await p1.getByText('Senha atual incorreta.').waitFor()
    await p1.getByLabel('Senha atual').fill(SENHA)
    await p1.getByLabel('Senha atual').press('Enter')
    await p1.getByText(/Senha alterada\. Por segurança/).waitFor()
    await p1.locator('.menu-entrar').waitFor()
    await semRolagemHorizontal(p1, 'mensagem após troca')

    // O outro aparelho: cookie copiado recusado; a tela limpa a conta ao perceber o 401.
    const copia = await browser.newContext()
    await copia.addCookies([{ ...cookieAntigo }])
    assert.equal((await copia.request.get(`${origin}/api/auth/me`)).status(), 401)
    await copia.close()
    await p2.getByRole('button', { name: 'Abrir minha coleção →' }).click()
    await p2.locator('.menu-entrar').waitFor({ timeout: 10000 })
    assert.equal(await p2.locator('.menu-usuario').count(), 0, 'nome da conta some do menu')
    await p2.waitForTimeout(4200)             // intervalo mínimo da câmera entre verificações
    await cam.bringToFront(); await cam.evaluate(() => window.dispatchEvent(new Event('focus')))
    await cam.waitForFunction(() => document.documentElement.dataset.sessao === 'visitante', null, { timeout: 10000 })
    assert.notEqual(await cam.evaluate(() => document.documentElement.dataset.leitura), 'ativa')
    await cam.close()

    // Login com a senha antiga recusado; com a nova, aceito.
    assert.equal((await celular.request.post(`${origin}/api/auth/login`, { headers, data: { email, password: SENHA } })).status(), 401)
    await p1.goto(`${origin}/?conta`)
    await p1.getByLabel('E-mail').fill(email); await p1.getByLabel('Senha (10 a 128 caracteres)').fill(NOVA)
    await p1.locator('.botao-ritual', { hasText: /^Entrar$/ }).click()
    await p1.getByText('Bem-vindo, Pessoa Teste').waitFor()
    ok('troca de senha pelo teclado em 360 px; todas as sessões revogadas: cookie copiado 401, outro aparelho limpa menu/Álbum e a câmera para a leitura (visitante); senha antiga recusada')
  }

  // 3. Sair de todos os aparelhos.
  {
    await p2.goto(`${origin}/?conta`)
    await p2.getByLabel('E-mail').fill(email); await p2.getByLabel('Senha (10 a 128 caracteres)').fill(NOVA)
    await p2.locator('.botao-ritual', { hasText: /^Entrar$/ }).click()
    await p2.getByText('Bem-vindo, Pessoa Teste').waitFor()
    await p1.locator('summary', { hasText: 'Sair de todos os aparelhos' }).click()
    await p1.getByRole('button', { name: 'Sair de todos os aparelhos' }).click()
    await p1.getByText('Você saiu de todos os aparelhos').waitFor()
    assert.equal((await outro.request.get(`${origin}/api/auth/me`)).status(), 401)
    ok('"sair de todos os aparelhos" encerra este e o outro aparelho')
  }

  // 4. Esqueci minha senha → caixa local → link (token no fragmento, removido do endereço).
  {
    const antes = quantosEmails()
    await p1.goto(`${origin}/?conta`)
    await p1.getByRole('button', { name: 'Esqueci minha senha' }).click()
    await p1.getByLabel('E-mail').fill(email.toUpperCase())
    await p1.getByRole('button', { name: 'Enviar link' }).click()
    const generica = await p1.getByText(/Se houver uma conta com esse e-mail/).innerText()
    await p1.getByLabel('E-mail').fill('ninguem-aqui@example.com')
    await p1.getByRole('button', { name: 'Enviar link' }).click()
    await p1.waitForTimeout(300)
    assert.equal(await p1.getByText(/Se houver uma conta com esse e-mail/).innerText(), generica)
    assert.equal(quantosEmails(), antes + 1, 'só a conta existente recebe e-mail')
    const mensagem = ultimoEmail()
    assert.ok(mensagem.startsWith(email + '\n'))
    // Origem do link = origem do site de teste (BAU_TEST_ORIGIN), que deve ser a PUBLIC_ORIGIN da API de teste.
    const { link } = linkDeRedefinicao(mensagem, origin)

    const pedidos = []
    p1.on('request', r => pedidos.push(r.url() + ' ' + (r.headers().referer || '')))
    await p1.goto(link)
    await p1.getByRole('heading', { name: 'Nova senha' }).waitFor()
    assert.equal(new URL(p1.url()).hash, '', 'token removido do endereço')
    assert.ok(!p1.url().includes('token'))
    assert.equal(await p1.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage })).then(s => s.includes(link.split('token=')[1])), false)
    await p1.getByLabel('Nova senha (10 a 128 caracteres)').fill(TERCEIRA)
    await p1.getByLabel('Confirme a nova senha').fill(TERCEIRA)
    await p1.getByRole('button', { name: 'Salvar nova senha' }).click()
    await p1.getByText(/Senha alterada\. Todas as sessões/).waitFor()
    const token = link.split('token=')[1]
    assert.ok(pedidos.length && pedidos.every(p => !p.includes(token)), 'token nunca em URL de requisição nem em Referer')
    // Reabrir o mesmo link: recusado.
    await p1.goto(link)
    await p1.getByLabel('Nova senha (10 a 128 caracteres)').fill('mais-uma-senha-000')
    await p1.getByLabel('Confirme a nova senha').fill('mais-uma-senha-000')
    await p1.getByRole('button', { name: 'Salvar nova senha' }).click()
    await p1.getByText(/inválido, expirou ou já foi usado/).waitFor()
    assert.match(ultimoEmail(), /acabou de ser alterada/)
    ok('recuperação: resposta genérica igual para conta inexistente, e-mail só na caixa local, token fora do endereço/armazenamento/Referer, link de uso único, aviso de troca enviado')
  }

  // 5. Baixar meus dados e excluir a conta.
  {
    await p1.goto(`${origin}/?conta`)
    await p1.getByLabel('E-mail').fill(email); await p1.getByLabel('Senha (10 a 128 caracteres)').fill(TERCEIRA)
    await p1.locator('.botao-ritual', { hasText: /^Entrar$/ }).click()
    await p1.getByText('Bem-vindo, Pessoa Teste').waitFor()
    await p1.locator('summary', { hasText: 'Baixar meus dados' }).click()
    await p1.locator('details[open]').getByLabel('Confirme sua senha').fill(TERCEIRA)
    const [download] = await Promise.all([p1.waitForEvent('download'), p1.getByRole('button', { name: 'Baixar meus dados' }).click()])
    assert.match(download.suggestedFilename(), /^bau-das-lendas-meus-dados-\d{4}-\d{2}-\d{2}\.json$/)
    const texto = readFileSync(await download.path(), 'utf8')
    const dados = JSON.parse(texto)
    assert.equal(dados.formato, 'bau-das-lendas/meus-dados@1'); assert.equal(dados.conta.email, email)
    assert.ok(!/argon2|password|bau_session|token_hash/.test(texto))
    await semRolagemHorizontal(p1, 'exportação')

    await p1.locator('summary', { hasText: 'Excluir minha conta' }).click()
    const excluir = p1.locator('details[open]').filter({ hasText: 'Isto não pode ser desfeito' })
    await excluir.getByLabel('Confirme sua senha').fill(TERCEIRA)
    await excluir.getByRole('button', { name: 'Excluir minha conta definitivamente' }).click()
    assert.equal(await excluir.locator('input[type=checkbox]').evaluate(c => c.validity.valueMissing), true, 'sem marcar a perda, o formulário não envia')
    assert.equal((await celular.request.get(`${origin}/api/auth/me`)).status(), 200)
    await excluir.getByRole('checkbox').check()
    await excluir.getByRole('button', { name: 'Excluir minha conta definitivamente' }).click()
    await p1.getByText('Sua conta e sua coleção foram excluídas').waitFor()
    await p1.locator('.menu-entrar').waitFor()
    assert.equal((await celular.request.post(`${origin}/api/auth/login`, { headers, data: { email, password: TERCEIRA } })).status(), 401)
    ok('baixar meus dados (download JSON com a própria conta, sem segredos) e excluir conta (confirmação obrigatória, acesso revogado)')
  }
  assert.deepEqual(erros, [], 'sem erros de JavaScript')
  await celular.close(); await outro.close()
} finally {
  await browser.close()
}
console.log(`${results.length} ok`)
