// Alvo das suítes de navegador que nasceram no build do GitHub Pages / da apresentação (modo-teste) e foram
// trazidas para a new-implements na migração de 16/12/2026.
//  - Sem BAU_TEST_SITE: comportamento original — serve a pasta indicada como o Pages (tests/servidor-estatico.mjs).
//  - Com BAU_TEST_SITE=http://localhost:5175/ : usa o SITE NORMAL já em execução (build normal + `vite preview` com
//    proxy para a API e um banco de TESTES). Nada é servido aqui; as respostas de cada contexto criado no navegador
//    observado entram em `registro` (mesmo formato do servidor estático: { url, status, metodo }), para as auditorias
//    de pedidos continuarem valendo. No normal NÃO há aviso da apresentação, e a API responde de verdade.
import { servirEstatico } from './servidor-estatico.mjs'

export async function alvoDoTeste({ pasta, porta, base }) {
  const site = process.env.BAU_TEST_SITE
  if (!site) {
    const s = await servirEstatico({ pasta, porta, base })
    return { ...s, normal: false, site: s.origem + base, observarNavegador() {} }
  }
  const url = new URL(site)
  const baseNormal = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`
  const registro = []
  const observar = contexto => contexto.on('response', resposta => {
    const u = new URL(resposta.url())
    if (u.origin !== url.origin) return
    registro.push({ url: u.pathname + u.search, status: resposta.status(), metodo: resposta.request().method() })
  })
  return {
    normal: true, origem: url.origin, base: baseNormal, site: url.origin + baseNormal, registro,
    // Liga o registro a todo contexto criado neste navegador (inclusive pelos helpers de diagnóstico).
    observarNavegador(browser) {
      const criar = browser.newContext.bind(browser)
      browser.newContext = async (...args) => { const contexto = await criar(...args); observar(contexto); return contexto }
    },
    fechar: async () => {},
  }
}

// Aviso inicial: só existe no build da apresentação. No normal, confere que NÃO aparece.
export async function dispensarAvisoSeHouver(page, alvo) {
  if (alvo.normal) {
    await page.locator('.limiar').waitFor()
    if (await page.locator('dialog.aviso-apresentacao').count()) throw new Error('site normal mostrou o aviso da apresentação')
    return
  }
  const dlg = page.getByRole('dialog', { name: 'Modo de testes do Baú das Lendas' })
  await dlg.waitFor()
  await dlg.getByRole('button', { name: 'Entendi, continuar' }).click()
  await dlg.waitFor({ state: 'detached' })
}
