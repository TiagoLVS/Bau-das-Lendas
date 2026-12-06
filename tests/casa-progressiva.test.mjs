import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

test('casa progressiva: diagnóstico carregado cedo, sem armazenamento local nem postMessage "*"', () => {
  const html = readFileSync('public/casa/index.html', 'utf8')
  const posDiag = html.indexOf('js/diagnostico.js')
  const posConfig = html.indexOf('js/config.js')
  assert.ok(posDiag > 0 && posDiag < posConfig, 'diagnostico.js deve carregar antes de config.js')
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?\S/i.test(html), 'casa/index.html sem script inline (CSP)')

  for (const arq of ['public/casa/js/diagnostico.js', 'public/casa/js/corredor.js', 'public/casa/js/jardim.js', 'public/casa/js/main.js', 'public/casa/js/decor.js', 'public/casa/js/gore.js', 'public/casa/js/texturas.js']) {
    const txt = readFileSync(arq, 'utf8')
    assert.ok(!/\b(localStorage|sessionStorage|indexedDB)\b/.test(txt), `${arq}: não deve usar armazenamento persistente`)
    assert.ok(!/postMessage\([^)]*,\s*['"]\*['"]\s*\)/.test(txt), `${arq}: não usar postMessage com "*"`)
  }
})

test('recursos estáticos pré-gerados do jardim e texturas existem e respeitam limites', () => {
  const jardim = [
    'chao-0.webp', 'chao-1.webp', 'chao-2.webp',
    'fachada-0-0.webp', 'fachada-0-1.webp', 'fachada-0-2.webp',
    'fachada-1-0.webp', 'fachada-1-1.webp', 'fachada-1-2.webp',
    'fachada-2-0.webp', 'fachada-2-1.webp', 'fachada-2-2.webp',
    'arvore-esq.webp', 'arvore-dir.webp', 'lua.webp',
    'mata-e-0.webp', 'mata-e-1.webp', 'mata-e-2.webp', 'mata-e-3.webp',
    'mata-d-0.webp', 'mata-d-1.webp', 'mata-d-2.webp', 'mata-d-3.webp',
  ]
  for (const f of jardim) {
    const p = join('public/casa/img/jardim', f)
    assert.ok(existsSync(p), `falta ${p}`)
    assert.ok(statSync(p).size > 500, `${p} vazio`)
  }
  const texturas = ['chao.webp', 'lambri.webp', 'estampa-saguao.webp', 'estampa-brasil.webp', 'estampa-japao.webp', 'estampa-china.webp', 'estampa-india.webp', 'estampa-filipinas.webp']
  for (const f of texturas) {
    const p = join('public/casa/img/texturas', f)
    assert.ok(existsSync(p), `falta ${p}`)
    assert.ok(statSync(p).size > 500, `${p} vazio`)
  }
})
