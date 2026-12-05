// Validação do link de redefinição usada por tests/contas-browser.mjs, com a origem padrão (5175) e
// com uma origem alternativa (5185), sem depender de uma porta fixa.
import test from 'node:test'
import assert from 'node:assert/strict'
import { linkDeRedefinicao } from './link-redefinicao.mjs'

const TOKEN = 'A'.repeat(20) + '-_' + 'b9'.repeat(10) + 'z'          // 43 caracteres
const email = origem => `pessoa@example.com\n\nPara criar uma nova senha, abra:\n\n${origem}/?redefinir#token=${TOKEN}\n\nO link vale 30 minutos.\n`

for (const origem of ['http://localhost:5175', 'http://localhost:5185', 'https://bau.exemplo.test']) {
  test(`aceita o link da origem configurada: ${origem}`, () => {
    assert.deepEqual(linkDeRedefinicao(email(origem), origem), { link: `${origem}/?redefinir#token=${TOKEN}`, token: TOKEN })
    assert.deepEqual(linkDeRedefinicao(email(origem), `${origem}/`).token, TOKEN, 'barra final na origem não importa')
  })
}

test('recusa link de outra origem (porta, host ou esquema diferente)', () => {
  for (const [no, esperada] of [['http://localhost:5175', 'http://localhost:5185'], ['http://localhost:5185', 'http://localhost:5175'],
    ['http://atacante.example', 'http://localhost:5185'], ['https://localhost:5185', 'http://localhost:5185'], ['http://127.0.0.1:5185', 'http://localhost:5185']]) {
    assert.throws(() => linkDeRedefinicao(email(no), esperada), /origem .* esperada/, `${no} vs ${esperada}`)
  }
})

test('recusa caminho, busca ou token fora do formato', () => {
  const o = 'http://localhost:5185'
  for (const linha of [`${o}/conta?redefinir#token=${TOKEN}`, `${o}/?redefinir=1#token=${TOKEN}`, `${o}/?redefinir#token=curto`,
    `${o}/?redefinir#token=${TOKEN}x`, `http://u:p@localhost:5185/?redefinir#token=${TOKEN}`]) {
    assert.throws(() => linkDeRedefinicao(`texto\n${linha}\n`, o), Error, linha)
  }
  assert.throws(() => linkDeRedefinicao('sem link nenhum', o), /encontrados 0/)
})
