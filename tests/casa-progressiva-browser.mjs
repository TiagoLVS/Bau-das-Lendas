// Regressões do carregamento progressivo real, recuperação de falhas e diagnóstico da casa (etapa 12).
// Roda contra o artefato do Pages (dist-pages/ sob /Bau-das-Lendas/, servidor estático sem fallback)
// para validar também a subpasta publicada.
// Uso: npm run build:pages && node tests/casa-progressiva-browser.mjs
// new-implements (sem build do Pages): BAU_TEST_SITE=http://localhost:5175/ node tests/casa-progressiva-browser.mjs — site normal com
//   API de testes (alvo em tests/alvo-teste.mjs; migração de 16/12/2026).
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { criarDiagnostico } from './diagnostico.mjs'
import { alvoDoTeste, dispensarAvisoSeHouver } from './alvo-teste.mjs'

const PASTA = process.env.BAU_PAGES_SAIDA || 'dist-pages'
const BASE = process.env.BAU_TEST_BASE || '/Bau-das-Lendas/'
const PORTA = Number(process.env.BAU_TEST_PORTA_PROGRESSIVA || 5195)
const gpu = process.env.BAU_TEST_SOFTWARE === '1'
  ? ['--enable-unsafe-swiftshader']
  : ['--use-angle=gl-egl', '--ignore-gpu-blocklist']

if (!process.env.BAU_TEST_SITE && !existsSync(join(PASTA, 'index.html'))) {
  console.error('Compile antes: npm run build:pages; na new-implements, use BAU_TEST_SITE=http://localhost:5175/')
  process.exit(1)
}

const servidor = await alvoDoTeste({ pasta: PASTA, porta: PORTA, base: BASE })   // BAU_TEST_SITE → site normal
const site = servidor.site
const RAIZ = servidor.base                        // '/Bau-das-Lendas/' no Pages; '/' no site normal
const diag = await criarDiagnostico({
  suite: 'casa-progressiva',
  origem: site,
  build: { pasta: PASTA, base: BASE },
  navegador: { motor: 'chromium', headless: true, args: gpu },
})
const results = []
const ok = m => { results.push(m); console.log('ok -', m) }

const dispensarAviso = page => dispensarAvisoSeHouver(page, servidor)

async function esperarCasa(page) {
  await page.waitForFunction(() => !!document.querySelector('.casa-moldura')?.contentWindow?.Bau?.corredor?.kit, null, { timeout: 60000 })
  await page.locator('.casa-aviso').waitFor({ state: 'detached', timeout: 60000 })
  const casa = page.frame({ url: u => new URL(u).pathname === `${RAIZ}casa/index.html` })
  await casa.waitForFunction(() => !!window.Bau?.diagnostico?.pronta, null, { timeout: 30000 })
  return casa
}

const browser = await chromium.launch({ headless: true, args: gpu })
servidor.observarNavegador(browser)
let falha = null
try {
  // 1. Entrada inicial: apenas jardim essencial, 0 trechos do corredor montados, sem armazenamento local
  await diag.etapa('entrada-progressiva', async () => {
    const ctx = await diag.contexto(browser, 'entrada', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
    const apiPedidos = []
    // Pages/apresentação: sem API (pedido abortado e proibido). Site normal: a API responde de verdade; a casa
    // de um visitante só pode CONSULTAR (GET) — nunca sortear (POST /api/draws) nem gravar.
    await ctx.route('**/api/**', rota => { apiPedidos.push(`${rota.request().method()} ${new URL(rota.request().url()).pathname}`); return servidor.normal ? rota.continue() : rota.abort() })
    await ctx.addInitScript(() => {
      window.__escritas = []
      const setItem = Storage.prototype.setItem
      Storage.prototype.setItem = function (...args) { window.__escritas.push(this === localStorage ? 'localStorage' : 'sessionStorage'); return setItem.apply(this, args) }
      const d = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')
      Object.defineProperty(document, 'cookie', { configurable: true, get() { return d.get.call(document) }, set(v) { window.__escritas.push('cookie'); d.set.call(document, v) } })
    })
    const page = await ctx.newPage()
    const erros = []
    page.on('pageerror', e => erros.push(e.message))

    await page.goto(site)
    await dispensarAviso(page)
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    const casa = await esperarCasa(page)

    const estadoInicial = await casa.evaluate(() => ({
      nosCasa: document.querySelectorAll('*').length,
      trechos: Bau.trechos.ativos(),
      quadrosTotal: Bau.trechos.quadros().length,
      diag: Bau.diagnostico.relatorio(),
      jardimMontado: Bau.jardim.montado,
      chapeuVisivel: Boolean(document.querySelector('.j-ator')),
      atoresQtd: document.querySelectorAll('.j-ator').length,
    }))

    assert.equal(estadoInicial.trechos.total, 27, '27 trechos registrados por receitas leves')
    assert.equal(estadoInicial.trechos.montados, 0, '0 trechos do corredor montados no portão')
    assert.equal(estadoInicial.trechos.elementosMontados, 0, '0 nós do corredor montados no portão')
    assert.equal(estadoInicial.quadrosTotal, 60, '60 quadros oficiais nas receitas (sem exposição)')
    assert.ok(estadoInicial.nosCasa < 950, `entrada enxuta (${estadoInicial.nosCasa} nós na casa)`)
    assert.equal(estadoInicial.jardimMontado, true)
    assert.equal(estadoInicial.atoresQtd, 2, 'Chapeuzinho e lobo presentes no jardim')
    assert.equal(estadoInicial.diag.primeiroCicloOk, true)
    assert.ok(estadoInicial.diag.ciclos >= 1)
    assert.deepEqual(await page.evaluate(() => window.__escritas), [])
    assert.deepEqual(await casa.evaluate(() => window.__escritas), [])
    if (servidor.normal) assert.deepEqual(apiPedidos.filter(p => !p.startsWith('GET ')), [], `só consultas à API: ${apiPedidos.join(', ')}`)
    else assert.deepEqual(apiPedidos, [])
    assert.deepEqual(erros, [])
    ok(`entrada progressiva: ${estadoInicial.nosCasa} nós, 0/27 trechos montados, 61 receitas de quadros, 1º ciclo validado`)
    await diag.fechar(ctx)
  })

  // 2. Caminhada, salto ao fundo, volta, toque, recriação de trechos e ciclos repetidos sem acúmulo
  await diag.etapa('caminhada-cache-ciclos', async () => {
    // Etapa 16: a casa só existe no computador; janela estreita com mouse (o toque sintético abaixo representa
    // um computador com tela de toque).
    const ctx = await diag.contexto(browser, 'caminhada', { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    const erros = []
    page.on('pageerror', e => erros.push(e.message))
    await page.goto(site)
    await dispensarAviso(page)

    const medicoesCiclo = []
    for (let ciclo = 1; ciclo <= 3; ciclo++) {
      await page.getByRole('button', { name: 'Entrar na casa' }).click()
      let casa = await esperarCasa(page)

      // Gesto por toque no jardim (arrastar para cima anda para frente)
      const box = await page.locator('.casa-moldura').boundingBox()
      const zAntesToque = await casa.evaluate(() => Bau.corredor.estado.alvoZ)
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)   // etapa 16: contexto sem hasTouch (com ele, seria celular)
      await casa.evaluate(() => {
        window.dispatchEvent(new TouchEvent('touchstart', { touches: [new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: 500 })] }))
        window.dispatchEvent(new TouchEvent('touchend', { changedTouches: [new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: 320 })] }))
      })
      await casa.waitForFunction(z0 => Bau.corredor.estado.alvoZ > z0 + 200, zAntesToque, { timeout: 5000 })

      // Entrar no corredor, ir ao fundo (59) e voltar à carta 2
      await casa.evaluate(() => Bau.corredor.entrar())
      await casa.waitForFunction(() => Bau.corredor.estado.dentro, null, { timeout: 30000 })
      await casa.evaluate(() => Bau.corredor.posicionar(Bau.corredor.alvoDe(59)))
      await casa.waitForFunction(() => Bau.trechos.ativos().emCache <= 4 && Bau.corredor.estado.camZ > 18000)

      await casa.evaluate(() => Bau.corredor.posicionar(Bau.corredor.alvoDe(2)))
      await casa.waitForFunction(() => !!document.querySelector('.carta[data-legend-id]') && document.querySelectorAll('[data-porta]').length >= 1)

      // Porta e quadro continuam funcionando depois de recriados
      // Porta montada NESTE trecho (desde a organização por país de 15/12/2026, a shoji fica perto da carta 50;
      // perto da carta 2 estão saguão e colonial) — migração 16/12/2026.
      const porta = await casa.evaluate(() => document.querySelector('[data-porta]').dataset.porta)
      await casa.evaluate(id => Bau.decor.clicarPorta(id), porta)
      await casa.waitForFunction(id => Bau.decor.portas.find(p => p.cfg.id === id)?.aberta, porta, { timeout: 5000 })

      // Casa -> Álbum -> Casa preserva posição
      const zSalvo = await casa.evaluate(() => Math.round(Bau.corredor.estado.camZ))
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Álbum' }).click()
      await page.locator('.grimorio-fechar').waitFor()
      assert.equal(await page.locator('.casa-moldura').count(), 0, 'Álbum descarrega a casa')
      await page.locator('.grimorio-fechar').click()
      casa = await esperarCasa(page)
      // Jardim é adiado ao retomar direto no corredor
      const retomada = await casa.evaluate(() => ({
        camZ: Math.round(Bau.corredor.estado.camZ),
        jardimMontado: Bau.jardim.montado,
        trechos: Bau.trechos.ativos(),
      }))
      assert.ok(Math.abs(retomada.camZ - zSalvo) < 60, `posição preservada: ${retomada.camZ} vs ${zSalvo}`)
      assert.equal(retomada.jardimMontado, false, 'retomada dentro do corredor adia montagem do jardim')

      // Voltar ao portão (sair): jardim, Chapeuzinho e lobo reaparecem
      await casa.evaluate(() => Bau.corredor.sair())
      await casa.waitForFunction(() => Bau.jardim.montado && document.querySelectorAll('.j-palco').length === 5 && document.querySelectorAll('.j-ator').length === 2, null, { timeout: 10000 })

      medicoesCiclo.push(await casa.evaluate(() => ({ nos: document.querySelectorAll('*').length, ativos: Bau.trechos.ativos() })))

      // Voltar ao início
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Início' }).click()
      await page.getByRole('button', { name: 'Entrar na casa' }).waitFor()
      assert.equal(await page.locator('.casa-moldura').count(), 0)
    }

    for (const m of medicoesCiclo) {
      assert.ok(m.ativos.emCache <= m.ativos.limiteCache, `cache limitado: ${JSON.stringify(m.ativos)}`)
      assert.ok(m.nos < 950, `nós limitados ao voltar ao portão: ${m.nos}`)
    }
    assert.ok(medicoesCiclo[2].nos <= medicoesCiclo[0].nos + 20, `sem acúmulo entre ciclos: ${JSON.stringify(medicoesCiclo)}`)
    assert.deepEqual(erros, [])
    ok(`3 ciclos completos sem acúmulo (${medicoesCiclo.map(m => m.nos).join(' → ')} nós), toque, portas, retomada com jardim adiado e retorno ao jardim`)
    await diag.fechar(ctx)
  })

  // 3. Falhas controladas (catálogo, script ausente, erro no primeiro ciclo) -> recuperação sem esconder erro
  await diag.etapa('falha-controlada-e-recuperacao', async () => {
    // 3a. Falha de catálogo -> aviso + detalhe técnico + Tentar novamente recupera
    const ctx = await diag.contexto(browser, 'falha-catalogo', { viewport: { width: 1280, height: 800 } })
    let bloquearCatalogo = true
    // Site normal: o catálogo vem de /api/legends, com lendas-ra.json de reserva; a falha bloqueia as duas fontes.
    await ctx.route(/\/api\/legends$|\/lendas-ra\.json$/, rota => bloquearCatalogo ? rota.abort() : rota.continue())
    const page = await ctx.newPage()
    await page.goto(site)
    await dispensarAviso(page)
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    await page.locator('.casa-aviso[data-estado-casa="erro"]').waitFor({ timeout: 15000 })
    await page.locator('.casa-aviso').getByText(/Não foi possível abrir a casa/).waitFor()
    await page.locator('.casa-aviso-detalhe').getByText('catalogo-indisponivel').waitFor()
    bloquearCatalogo = false
    await page.getByRole('button', { name: 'Tentar novamente' }).click()
    await esperarCasa(page)
    await diag.fechar(ctx)

    // 3b. Falha ao carregar módulo/script essencial -> aviso imediato + Voltar ao início funciona
    const ctx2 = await diag.contexto(browser, 'falha-script', { viewport: { width: 1280, height: 800 } })
    await ctx2.route('**/casa/js/corredor.js', rota => rota.abort())
    const page2 = await ctx2.newPage()
    await page2.goto(site)
    await dispensarAviso(page2)
    await page2.getByRole('button', { name: 'Entrar na casa' }).click()
    await page2.locator('.casa-aviso[data-estado-casa="erro"]').waitFor({ timeout: 10000 })
    await page2.locator('.casa-aviso-detalhe').getByText('recurso-ausente').waitFor()
    await page2.getByRole('button', { name: 'Voltar ao início', exact: true }).click()
    await page2.getByRole('button', { name: 'Entrar na casa' }).waitFor()
    await diag.fechar(ctx2)

    // 3c. Erro no primeiro ciclo de animação -> nunca envia "pronta" e mostra recuperação
    const ctx3 = await diag.contexto(browser, 'falha-ciclo', { viewport: { width: 1280, height: 800 } })
    await ctx3.addInitScript(() => {
      if (!location.pathname.endsWith('/casa/index.html')) return
      const origRaf = window.requestAnimationFrame
      let disparos = 0
      window.requestAnimationFrame = function (cb) {
        return origRaf.call(window, function (ts) {
          // Força falha dentro do ciclo de quadro() depois da montagem inicial
          if (window.Bau?.diagnostico?.fase === 'primeiro-ciclo' && ++disparos === 1) {
            window.Bau.lendas = null
          }
          return cb(ts)
        })
      }
    })
    const page3 = await ctx3.newPage()
    await page3.goto(site)
    await dispensarAviso(page3)
    await page3.getByRole('button', { name: 'Entrar na casa' }).click()
    await page3.locator('.casa-aviso[data-estado-casa="erro"]').waitFor({ timeout: 15000 })
    await page3.locator('.casa-aviso-detalhe').getByText('erro-ciclo').waitFor()
    await diag.fechar(ctx3)

    ok('falhas controladas (catálogo, script ausente e erro no 1º ciclo) oferecem recuperação com Tentar novamente e Voltar ao início sem liberar tela vazia')
  })

  // 4. Cancelamento durante a inicialização -> sair/entrar não duplica trabalho ou listeners
  await diag.etapa('cancelamento-durante-carga', async () => {
    const ctx = await diag.contexto(browser, 'cancelamento', { viewport: { width: 1280, height: 800 } })
    let atrasarCatalogo = true
    await ctx.route(/\/api\/legends$|\/lendas-ra\.json$/, async rota => {   // normal: catálogo pela API (16/12/2026)
      if (atrasarCatalogo) await new Promise(r => setTimeout(r, 600))
      return rota.continue()
    })
    const page = await ctx.newPage()
    const mensagensPronta = []
    await page.exposeFunction('__registrarPronta', () => mensagensPronta.push(Date.now()))
    await page.addInitScript(() => {
      window.addEventListener('message', ev => { if (ev.data?.bau && ev.data.tipo === 'pronta') window.__registrarPronta?.() })
    })
    await page.goto(site)
    await dispensarAviso(page)

    // Entra e cancela antes de o catálogo responder
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    await page.waitForTimeout(120)
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: 'Início' }).click()
    await page.getByRole('button', { name: 'Entrar na casa' }).waitFor()
    await page.waitForTimeout(700)
    assert.equal(mensagensPronta.length, 0, 'carga cancelada não envia pronta atrasada')

    // Entra de novo e conclui normalmente uma única vez
    atrasarCatalogo = false
    await page.getByRole('button', { name: 'Entrar na casa' }).click()
    const casa = await esperarCasa(page)
    await page.waitForTimeout(300)
    assert.equal(mensagensPronta.length, 1, 'nova entrada envia pronta exatamente uma vez')
    assert.equal(await casa.evaluate(() => document.querySelectorAll('.j-palco').length), 5, 'sem palcos duplicados')
    await diag.fechar(ctx)
    ok('cancelamento durante a carga aborta a instância anterior e a reentrada inicia limpa sem duplicação')
  })

  // 5. Auditoria de pedidos do servidor estático na subpasta
  await diag.etapa('subpasta-sem-vazamento', async () => {
    // Site normal: /api é esperado (GET) e 401 de visitante em rotas da conta é a resposta correta.
    const apiNormal = r => servidor.normal && /^\/api(\/|$)/.test(r.url) && (r.metodo ?? 'GET') === 'GET'
    const errosRequisicao = servidor.registro.filter(r =>
      !r.url.startsWith(RAIZ) ||
      (/^\/api(\/|$)/.test(r.url) && !apiNormal(r)) ||
      (r.status >= 400 && !(apiNormal(r) && r.status === 401) && !r.url.endsWith('lendas-ra.json') && !r.url.endsWith('corredor.js'))
    )
    assert.deepEqual(errosRequisicao, [], `pedidos inválidos: ${JSON.stringify(errosRequisicao)}`)
    assert.ok(servidor.registro.length > 0, 'pedidos registrados')
    ok(`${servidor.normal ? 'site normal' : 'subpasta'} ${RAIZ}: ${servidor.registro.length} pedidos sem saída da base, ${servidor.normal ? 'API só com consultas' : 'sem /api'} e sem 404 inesperado`)
  })
} catch (erro) {
  falha = erro
} finally {
  await diag.finalizar(falha)
  await browser.close()
  await servidor.fechar()
}

if (falha) {
  console.error('\nFALHOU:', falha)
  process.exit(1)
}
console.log(`\n${results.length} verificações do carregamento progressivo passaram.`)
