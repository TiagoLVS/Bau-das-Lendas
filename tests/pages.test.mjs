// GitHub Pages (etapa 11), sem navegador: regra da base, QR numa base e o artefato de `npm run build:pages`.
// O artefato é conferido quando existe; com BAU_EXIGIR_PAGES=1 (workflow), a falta dele é falha.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { lerQrDoBau } from '../public/qr-pose.js'
import { verificarArtefato, BASE_PADRAO, SAIDA_PADRAO } from '../scripts/pages.mjs'
import { servirEstatico } from './servidor-estatico.mjs'

test('base do site a partir da página (public/caminhos.js): raiz e subpasta, páginas da raiz e da casa', async () => {
  const casos = [
    ['/', '/'], ['/index.html', '/'], ['/ra-apresentacao.html', '/'], ['/casa/index.html', '/'], ['/casa/cartas.html', '/'],
    ['/Bau-das-Lendas/', '/Bau-das-Lendas/'], ['/Bau-das-Lendas/index.html', '/Bau-das-Lendas/'],
    ['/Bau-das-Lendas/ra-apresentacao.html', '/Bau-das-Lendas/'], ['/Bau-das-Lendas/casa/index.html', '/Bau-das-Lendas/'],
    ['/Bau-das-Lendas/casa/', '/Bau-das-Lendas/'],
  ]
  let n = 0
  for (const [pathname, base] of casos) {
    globalThis.location = { pathname }
    const m = await import(`../public/caminhos.js?caso=${n++}`)
    assert.equal(m.BASE, base, pathname)
    if (base === '/Bau-das-Lendas/') {
      assert.equal(m.recurso('/casa/img/cartas/loira.jpg'), '/Bau-das-Lendas/casa/img/cartas/loira.jpg')
      assert.equal(m.recursoSrcSet('/a-320.webp 320w, /a.jpg 768w'), '/Bau-das-Lendas/a-320.webp 320w, /Bau-das-Lendas/a.jpg 768w')
      for (const intacto of ['casa/x.png', 'https://example.com/x', '//cdn/x', 'data:image/png;base64,AA', '', undefined])
        assert.equal(m.recurso(intacto), intacto, String(intacto))
    }
  }
  delete globalThis.location
})

test('QR de teste e da conta numa base: só <origem><base>ra.html; o marcador da apresentação não depende de endereço', () => {
  const o = 'https://tiagolvs.github.io'
  assert.deepEqual(lerQrDoBau(`${o}/Bau-das-Lendas/ra.html#teste-leitura`, o, '/Bau-das-Lendas/'), { tipo: 'teste' })
  assert.equal(lerQrDoBau(`${o}/ra.html#teste-leitura`, o, '/Bau-das-Lendas/'), null)
  assert.equal(lerQrDoBau(`${o}/Bau-das-Lendas/ra.html#teste-leitura`, o), null, 'sem base: continua exigindo /ra.html')
  assert.deepEqual(lerQrDoBau('BAU_DAS_LENDAS:APRESENTACAO:V1', o, '/Bau-das-Lendas/'), { tipo: 'apresentacao' })
})

const PASTA = process.env.BAU_PAGES_SAIDA || SAIDA_PADRAO, BASE = process.env.BAU_PAGES_BASE || BASE_PADRAO
const temPages = existsSync(join(PASTA, 'index.html'))
const pular = !temPages && process.env.BAU_EXIGIR_PAGES !== '1' && 'rode npm run build:pages'

test(`artefato do Pages (${PASTA}, base ${BASE}): apresentação, referências dentro da base e existentes`, { skip: pular }, () => {
  assert.ok(temPages, `falta ${PASTA}/index.html (npm run build:pages)`)
  const { problemas, conferidas } = verificarArtefato(PASTA, BASE)
  assert.deepEqual(problemas, [])
  assert.ok(conferidas > 100, `poucas referências conferidas (${conferidas})`)
  assert.match(readFileSync(join(PASTA, 'index.html'), 'utf8'), new RegExp(`src="${BASE}assets/`))
  assert.match(readFileSync(join(PASTA, 'index.html'), 'utf8'), /Modo de apresentação/)
})

test('servidor estático como o Pages: MIME, 404 real (sem index.html no lugar), 301 da base e nada fora dela', { skip: pular }, async () => {
  const s = await servirEstatico({ pasta: PASTA, porta: 5199, base: BASE })
  try {
    for (const [caminho, tipo] of [['', 'text/html'], ['ra-leitor.js', 'text/javascript'], ['modelos/bau.glb', 'model/gltf-binary'], ['lendas-ra.json', 'application/json']]) {
      const r = await fetch(s.origem + BASE + caminho)
      assert.equal(r.status, 200, caminho); assert.ok(r.headers.get('content-type').startsWith(tipo), caminho)
    }
    const falta = await fetch(`${s.origem}${BASE}nao-existe.js`)
    assert.equal(falta.status, 404); assert.doesNotMatch(await falta.text(), /<html/i)
    assert.equal((await fetch(`${s.origem}/index.html`)).status, 404)
    const r = await fetch(s.origem + BASE.replace(/\/$/, ''), { redirect: 'manual' })
    assert.equal(r.status, 301); assert.equal(r.headers.get('location'), BASE)
  } finally { await s.fechar() }
})
