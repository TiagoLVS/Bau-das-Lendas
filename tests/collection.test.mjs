import test from 'node:test'
import assert from 'node:assert/strict'
import { OfficialCollection } from '../public/casa/js/colecao.js'
import { houseCatalog } from '../public/casa/js/house-catalog.js'
import { readFile } from 'node:fs/promises'

test('trocar de conta limpa cartas imediatamente e respostas antigas não recuperam outra coleção', async () => {
  let user = 'a', delay = false, release
  const store = new OfficialCollection(async path => {
    if (path === '/auth/me') return { id: user }
    if (delay) await new Promise(resolve => { release = resolve })
    return { positions: user === 'a' ? [{ unlocked: true, legend: { id: 'loira-do-banheiro' } }] : [] }
  })
  await store.refresh(); assert.ok(store.has('loira-do-banheiro'))
  delay = true
  const stale = store.refresh()
  assert.equal(store.cards.size, 0)
  await new Promise(resolve => setImmediate(resolve))
  delay = false; user = 'b'; await store.refresh(); release(); await stale
  assert.equal(store.cards.size, 0)
  assert.equal(store.user.id, 'b')
})

test('catálogo da casa conserva os 60 IDs/números e usa somente metadados visuais legados', async () => {
  const catalog = JSON.parse(await readFile('public/lendas-ra.json', 'utf8'))
  const house = houseCatalog(catalog, [{ id: 'kayako-saeki', numero: 13, nome: 'Kayako antiga', zona: 'japao' }, { id: 'saci-perere' }])
  assert.deepEqual(house.map(l => [l.id,l.numero]), catalog.map(l => [l.id,l.numero]))
  // Kayako: o catálogo manda em número/nome/história; o metadado legado só dá a zona.
  const k = catalog.findIndex(l => l.id === 'a-maldicao-de-kayako-saeki')
  assert.equal(house[k].num, String(catalog[k].numero).padStart(2, '0'))
  assert.equal(house[k].nome, catalog[k].nome)
  assert.equal(house[k].historia, catalog[k].historia)
  assert.equal(house[k].zona, 'japao')
  // O Saci vem do catálogo (nº 02 desde 15/12/2026); os metadados legados só decoram.
  assert.equal(house.filter(l => l.id === 'saci-perere').length, 1)
  assert.throws(() => houseCatalog(catalog.slice(1), []), /inválido/)
})
