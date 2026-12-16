// Regressão D-01 (auditoria geral, 16/12/2026): o resumo da entrada (contador e última carta) tem estado de
// ERRO explícito com "Tentar novamente", em vez de ficar em "carregando" para sempre quando GET /api/album falha.
// Chromium, celular 390×844 (entrada direta), site normal com API e banco de TESTES:
//  1. 503 no primeiro carregamento: aviso "Não foi possível carregar sua coleção." + botão; nenhum 0/60 falso;
//     cabeçalho e ações continuam operáveis; Enter no botão (teclado) consulta de novo e mostra 3/60 e a última carta.
//  2. Requisição interrompida com um resumo válido já na tela: o resumo da MESMA conta fica com o aviso; vários
//     toques durante a nova tentativa geram UMA requisição; a API volta → aviso some.
//  3. Coleção realmente vazia (conta nova): "Nenhuma carta ainda", sem aviso de erro.
//  4. Troca de conta durante uma nova tentativa que falha devagar (A: GET /api/album segurado 2 s e 503): nem o
//     resumo nem o erro de A aparecem para B; B termina em 0/60 sem aviso.
// Requer: BAU_TEST_SITE (padrão http://localhost:5175/) e BAU_TEST_PG_URI = banco de TESTES da API em loopback
// (só para dar cartas antigas à conta A criada aqui). Opcional: BAU_TEST_PSQL.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const site = process.env.BAU_TEST_SITE || 'http://localhost:5175/'
const origin = new URL(site).origin
const pgUri = process.env.BAU_TEST_PG_URI || ''
const shots = process.env.BAU_TEST_SHOTS || 'tests/artifacts/resumo-entrada-erro'
{
  const u = pgUri ? new URL(pgUri) : null
  if (!u || !['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname)) { console.error('Defina BAU_TEST_PG_URI (banco de TESTES em loopback).'); process.exit(2) }
}
await mkdir(shots, { recursive: true })
const psql = sql => execFileSync(process.env.BAU_TEST_PSQL || 'psql', [pgUri, '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], { encoding: 'utf8' })
const headers = { Origin: origin, 'X-Bau-Request': '1' }
const ok = m => console.log('ok -', m)
const AVISO = 'Não foi possível carregar sua coleção.'

async function novaConta(request, nome) {
  const email = `resumo-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`, senha = 'senha-de-teste-123'
  const r = await request.post(`${origin}/api/auth/register`, { headers, data: { username: nome, email, password: senha } })
  assert.equal(r.status(), 201)
  return { email, senha, id: (await (await request.get(`${origin}/api/auth/me`)).json()).id }
}
const progresso = page => page.evaluate(() => document.querySelector('.resumo-progresso')?.textContent.trim() ?? null)
const temAviso = page => page.getByRole('alert').filter({ hasText: AVISO }).count()

const browser = await chromium.launch({ headless: true })
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const a = await novaConta(ctx.request, 'Conta A')
  const ids = psql('SELECT id FROM legends ORDER BY numero LIMIT 3').trim().split('\n')
  psql(`INSERT INTO user_cards (id, user_id, legend_id, collected_at) SELECT gen_random_uuid()::text, '${a.id}', l, now() - interval '2 days' FROM unnest(ARRAY['${ids.join("','")}']) AS l`)
  const page = await ctx.newPage()
  const erros = [], pedidosAlbum = []
  page.on('pageerror', e => erros.push(e.message))
  page.on('request', r => { if (new URL(r.url()).pathname === '/api/album') pedidosAlbum.push(Date.now()) })

  // 1. 503 no primeiro carregamento.
  await ctx.route('**/api/album', rota => rota.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ detail: 'Banco indisponível.' }) }))
  await page.goto(site)
  await page.getByRole('alert').filter({ hasText: AVISO }).waitFor({ timeout: 15000 })
  const tentar = page.getByRole('button', { name: 'Tentar novamente' })
  assert.ok(await tentar.isVisible())
  assert.equal(await progresso(page), null, 'sem 0/60 falso durante o erro')
  assert.equal(await page.locator('.resumo-carregando').count(), 0, 'erro não fica como "carregando"')
  assert.doesNotMatch(await page.locator('.resumo-colecao').innerText(), /Banco indisponível|Error|at /, 'sem mensagem técnica')
  assert.ok(await page.getByRole('link', { name: /Abrir câmera/ }).or(page.getByRole('button', { name: /Abrir câmera/ })).first().isVisible())
  assert.ok(await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Álbum' }).isEnabled())
  await page.screenshot({ path: `${shots}/1-erro-503.png` })
  await ctx.unroute('**/api/album')
  await tentar.focus(); await page.keyboard.press('Enter')
  await page.waitForFunction(() => /^3\/60/.test(document.querySelector('.resumo-progresso')?.textContent.trim() ?? ''), null, { timeout: 15000 })
  assert.equal(await temAviso(page), 0, 'aviso some quando a API volta')
  assert.ok(await page.locator('.resumo-ultima').isVisible(), 'última carta de volta')
  ok('503 no carregamento: aviso + "Tentar novamente", sem 0/60 falso nem texto técnico, ações e menu operáveis; Enter no botão recupera 3/60 e a última carta sem recarregar a página')

  // 2. Interrompida com resumo válido na tela; vários toques = uma requisição.
  await ctx.route('**/api/album', rota => rota.abort('connectionreset'))
  await page.getByRole('button', { name: /Ver álbum/ }).click(); await page.locator('.grimorio-fechar').click()
  await page.getByRole('alert').filter({ hasText: AVISO }).waitFor({ timeout: 15000 })
  assert.match(await progresso(page), /^3\/60/, 'o resumo válido da mesma conta continua com o aviso')
  await page.screenshot({ path: `${shots}/2-erro-com-resumo-anterior.png` })
  await ctx.unroute('**/api/album')
  await ctx.route('**/api/album', async rota => { await new Promise(r => setTimeout(r, 1000)); return rota.continue() })
  const antes = pedidosAlbum.length
  await page.evaluate(() => { const b = [...document.querySelectorAll('.resumo-tentar')][0]; b.click(); b.click(); b.click() })
  await page.waitForFunction(() => !document.querySelector('.resumo-erro'), null, { timeout: 15000 })
  await page.waitForTimeout(1500)
  assert.equal(pedidosAlbum.length - antes, 1, 'três toques durante a consulta → uma requisição')
  await ctx.unroute('**/api/album')
  ok('requisição interrompida: resumo 3/60 da mesma conta mantido com o aviso; 3 toques em "Tentar novamente" → 1 GET /api/album; aviso some quando a API responde')

  // 3. Coleção realmente vazia (B) e 4. troca de conta durante uma nova tentativa que falha devagar.
  const b = await (async () => { const c = await browser.newContext(); const r = await novaConta(c.request, 'Conta B'); await c.close(); return r })()
  await ctx.route('**/api/album', rota => rota.fulfill({ status: 503, contentType: 'application/json', body: '{"detail":"x"}' }))
  await page.getByRole('button', { name: /Ver álbum/ }).click(); await page.locator('.grimorio-fechar').click()
  await page.getByRole('alert').filter({ hasText: AVISO }).waitFor({ timeout: 15000 })
  await ctx.unroute('**/api/album')
  let segurar = true
  await ctx.route('**/api/album', async rota => {
    if (!segurar) return rota.continue()
    segurar = false
    await new Promise(r => setTimeout(r, 2000))
    return rota.fulfill({ status: 503, contentType: 'application/json', body: '{"detail":"x"}' })
  })
  await page.evaluate(() => {
    window.__linha = []; window.__trocou = false
    const anotar = () => window.__linha.push({ trocou: window.__trocou, p: document.querySelector('.resumo-progresso')?.textContent.trim() ?? null, erro: !!document.querySelector('.resumo-erro') })
    new MutationObserver(anotar).observe(document.body, { childList: true, subtree: true, characterData: true })
  })
  await page.getByRole('button', { name: 'Tentar novamente' }).click()          // A: segurado 2 s e depois 503
  await page.waitForTimeout(150)
  await page.evaluate(async ({ email, senha }) => {
    const h = { 'Content-Type': 'application/json', 'X-Bau-Request': '1' }
    await fetch('/api/auth/logout', { method: 'POST', headers: h })
    const r = await fetch('/api/auth/login', { method: 'POST', headers: h, body: JSON.stringify({ email, password: senha }) })
    if (!r.ok) throw Error(`login B ${r.status}`)
    window.__trocou = true
    window.dispatchEvent(new Event('bau-auth-change'))
  }, { email: b.email, senha: b.senha })
  await page.waitForFunction(() => /^0\/60/.test(document.querySelector('.resumo-progresso')?.textContent.trim() ?? ''), null, { timeout: 15000 })
  await page.waitForTimeout(2500)                                                // a falha segurada de A chega depois disto
  const linha = await page.evaluate(() => window.__linha)
  const vazou = linha.filter(e => e.trocou && ((e.p && !/^0\/60/.test(e.p)) || e.erro))
  assert.deepEqual(vazou, [], `resumo/erro de A apareceu para B: ${JSON.stringify(vazou.slice(0, 3))}`)
  assert.match(await progresso(page), /^0\/60/)
  assert.equal(await temAviso(page), 0, 'B sem aviso de erro')
  assert.match(await page.locator('.resumo-colecao').innerText(), /Nenhuma carta ainda/, 'coleção vazia de verdade: estado vazio')
  await page.screenshot({ path: `${shots}/3-troca-para-conta-vazia.png` })
  assert.deepEqual(erros, [])
  ok(`troca de conta durante a nova tentativa de A (2 s e 503): ${linha.filter(e => e.trocou).length} mudanças depois da troca, nenhuma com resumo ou erro de A; B (vazia) mostra 0/60 e "Nenhuma carta ainda", sem aviso`)
  await ctx.close()
} finally { await browser.close() }
