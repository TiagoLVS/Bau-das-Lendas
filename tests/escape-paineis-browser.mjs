// Escape nos painéis do SITE NORMAL (Álbum, conta e QR do baú), depois da mudança da etapa 9.1:
//  - Escape fecha o painel aberto;
//  - com um <dialog> nativo aberto por cima, Escape fecha só o diálogo; o painel continua; o próximo
//    Escape fecha o painel (cada camada no seu tempo).
// Não precisa de conta: roda como visitante (a API pode estar desligada; os painéis abrem assim mesmo).
// Uso: BAU_TEST_ORIGIN=http://localhost:5185 node tests/escape-paineis-browser.mjs
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { criarDiagnostico } from './diagnostico.mjs'

const origin = process.env.BAU_TEST_ORIGIN || 'http://localhost:5175'
const gpu = process.env.BAU_TEST_SOFTWARE === '1' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']
const diag = await criarDiagnostico({ suite: 'escape-paineis', origem: origin, navegador: { motor: 'chromium', headless: true, args: gpu } })
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }
const PAINEIS = [
  { nome: 'Álbum', caminho: '/?album=1', seletor: '.grimorio' },
  { nome: 'conta', caminho: '/?conta=1', seletor: '.painel[aria-label="Conta"]' },
  { nome: 'QR do baú', caminho: '/?qr=1', seletor: '.painel.portais' },
]

const browser = await chromium.launch({ headless: true, args: gpu })
let falha = null
try {
  const ctx = await diag.contexto(browser, 'paineis', { viewport: { width: 1280, height: 800 } })
  const page = await ctx.newPage()
  for (const painel of PAINEIS) {
    await diag.etapa(`escape-${painel.nome}`, async () => {
      diag.acao(`abrir ${painel.caminho}`)
      await page.goto(`${origin}${painel.caminho}`)
      await page.locator(painel.seletor).waitFor()
      // Desde a etapa 16 a entrada tem o <dialog> FECHADO do diagnóstico "Versão"; por isso a conferência é
      // específica: nenhum aviso da apresentação e nenhum diálogo aberto (migração 16/12/2026).
      assert.equal(await page.locator('dialog.aviso-apresentacao').count(), 0, 'site normal sem o aviso da apresentação')
      assert.equal(await page.locator('dialog[open]').count(), 0, 'nenhum diálogo aberto ao abrir o painel')
      diag.verificacao(`${painel.nome}: Escape dentro de um <dialog> fecha só o diálogo`)
      await page.evaluate(() => {
        const d = document.createElement('dialog')
        d.id = 'dialogo-teste'; d.innerHTML = '<p>diálogo de teste</p><button>ok</button>'
        document.body.append(d); d.showModal(); d.querySelector('button').focus()
      })
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => !document.querySelector('#dialogo-teste')?.open)
      assert.equal(await page.locator(painel.seletor).count(), 1, `${painel.nome} continua aberto`)
      await page.evaluate(() => document.querySelector('#dialogo-teste')?.remove())
      diag.verificacao(`${painel.nome}: Escape fecha o painel`)
      await page.locator(painel.seletor).focus().catch(() => {})
      await page.keyboard.press('Escape')
      await page.locator(painel.seletor).waitFor({ state: 'detached' })
      assert.equal(await page.locator('.limiar .botao-entrar').count(), 1, 'volta à abertura')
    })
    ok(`${painel.nome}: Escape num <dialog> por cima fecha só o diálogo; Escape seguinte fecha o painel`)
  }
} catch (erro) { falha = erro }
await diag.finalizar(falha)
await browser.close().catch(e => console.error('aviso: fechar o navegador falhou:', e.message))
if (falha) { console.error('\nFALHOU:', falha); process.exit(1) }
console.log(`\n${results.length} verificações de Escape no site normal passaram. Registro: ${diag.pasta}`)
