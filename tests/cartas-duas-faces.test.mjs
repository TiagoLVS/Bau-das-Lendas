// Etapa 13: carta de duas faces. Contrato dos dados (sem navegador):
//  - um resumo por ID estável do catálogo (as 60, nem mais nem menos), na camada própria
//    public/resumos-cartas.js; o catálogo (lendas-ra.json) continua com o relato completo;
//  - resumo curto o bastante para a menor carta real (≈ 197 × 296 px a 14 px) e nunca um corte do
//    relato: sem reticências, sem ser começo literal da "historia";
//  - estilos do verso sem truncamento (line-clamp, text-overflow, reticências);
//  - um único ponto de troca da arte do verso (ARTE_VERSO), vazio ou um caminho na base.
// A medida real (scrollHeight ≤ clientHeight nas 60 cartas, em cada tamanho) está em
// tests/cartas-duas-faces-browser.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const catalogo = JSON.parse(readFileSync('public/lendas-ra.json', 'utf8'))
const { resumos } = await import('../public/resumos-cartas.js')
const palavras = t => t.trim().split(/\s+/).length

test('um resumo por ID do catálogo, nada além', () => {
  assert.equal(catalogo.length, 60)
  assert.deepEqual(Object.keys(resumos).sort(), catalogo.map(l => l.id).sort())
})

test('resumos curtos, completos e escritos (não cortados do relato)', () => {
  for (const lenda of catalogo) {
    const r = resumos[lenda.id]
    assert.equal(typeof r, 'string', lenda.id)
    assert.ok(r.length <= 240, `${lenda.id}: ${r.length} caracteres (máx. 240 para caber na menor carta)`)
    assert.ok(palavras(r) >= 20 && palavras(r) <= 50, `${lenda.id}: ${palavras(r)} palavras`)
    assert.doesNotMatch(r, /…|\.\.\./, `${lenda.id}: sem reticências`)
    assert.match(r, /[.!?]$/, `${lenda.id}: termina numa frase completa`)
    assert.doesNotMatch(r, /<|>/, `${lenda.id}: texto puro`)
    if (lenda.provisoria) { assert.match(r, /^Relato em preparação\./, `${lenda.id}: provisória`); continue }
    assert.ok(lenda.historia.length > r.length, `${lenda.id}: o catálogo segue com o relato completo`)
    assert.ok(!lenda.historia.startsWith(r.slice(0, 60)), `${lenda.id}: não é o começo literal do relato`)
  }
})

test('verso sem truncamento visual e arte do verso num ponto só', async () => {
  const css = readFileSync('public/carta-duas-faces.css', 'utf8')
  assert.doesNotMatch(css, /line-clamp|text-overflow|ellipsis/)
  assert.match(css, /\.carta2-resumo \{[^}]*clamp\(0\.875rem/, 'resumo com piso de 14 px')
  const js = readFileSync('public/carta-duas-faces.js', 'utf8')
  assert.equal(js.match(/export const ARTE_VERSO = /g)?.length, 1)
  assert.doesNotMatch(js, /historia/, 'o verso nunca lê o relato completo para cortar')
  const valor = /export const ARTE_VERSO = (.+)$/m.exec(js)[1].trim()
  assert.ok(valor === 'null' || /^'\/[^']+\.(webp|png|jpg)'$/.test(valor), `ARTE_VERSO: ${valor}`)
})

test('Álbum e câmera usam o mesmo módulo da carta', () => {
  assert.match(readFileSync('src/Album.tsx', 'utf8'), /from '\.\.\/public\/carta-duas-faces\.js'/)
  assert.match(readFileSync('public/ra-leitor.js', 'utf8'), /from '\.\/carta-duas-faces\.js'/)
  for (const html of ['public/ra.html', 'apresentacao/estatico/ra-apresentacao.html']) {
    const fonte = readFileSync(html, 'utf8')
    assert.match(fonte, /carta-duas-faces\.css/, html)
    assert.doesNotMatch(fonte, /GIRAR CARTA|FACE 1 DE 3/, `${html}: sem o botão grande e sem terceira face`)
    assert.match(fonte, /Toque na carta para virar/, html)
  }
})
