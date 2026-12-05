// Confere a coleta de evidências com uma FALHA CONTROLADA (não é falha do site): roda a suíte real da
// apresentação com BAU_TEST_FALHA_CONTROLADA=abertura e exige
//  - código de saída diferente de zero;
//  - relatorio.json com resultado "falha controlada", a etapa certa e as etapas anteriores "ok";
//  - trace do Playwright, captura de tela e estado da página do contexto aberto na falha;
//  - uma pasta nova para esta rodada (nenhuma evidência anterior sobrescrita).
// A injeção existe só nesta execução (variável de ambiente); as rodadas normais não a usam.
// Uso: npm run build:apresentacao && node tests/diagnostico-falha-controlada.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const RAIZ = 'tests/artifacts/diagnostico/apresentacao'
const antes = existsSync(RAIZ) ? new Set(readdirSync(RAIZ)) : new Set()
const rodada = `falha-controlada-${Date.now()}`
const r = spawnSync(process.execPath, ['tests/apresentacao-browser.mjs'], {
  env: { ...process.env, BAU_TEST_FALHA_CONTROLADA: 'abertura', BAU_TEST_RODADA: rodada }, encoding: 'utf8', timeout: 600000,
})
assert.notEqual(r.status, 0, 'a suíte precisa devolver erro na falha controlada')
assert.match(r.stderr, /Falha controlada \(BAU_TEST_FALHA_CONTROLADA=abertura\)/)
const novas = readdirSync(RAIZ).filter(d => !antes.has(d) && d.includes(`-r${rodada}-`))
assert.equal(novas.length, 1, 'uma pasta nova para esta rodada')
const pasta = join(RAIZ, novas[0])
const relatorio = JSON.parse(readFileSync(join(pasta, 'relatorio.json'), 'utf8'))
assert.equal(relatorio.resultado, 'falha controlada')
assert.equal(relatorio.erro.etapa, 'abertura')
assert.equal(relatorio.falhaControlada, 'abertura')
const etapas = Object.fromEntries(relatorio.etapas.map(e => [e.nome, e.resultado]))
assert.deepEqual(etapas, { 'aviso-inicial': 'ok', 'aviso-telas-pequenas': 'ok', 'entrada-visual': 'ok', 'toque-carta-componente': 'ok', abertura: 'falha controlada' })
assert.ok(relatorio.etapas.every(e => e.inicio && e.fim && Number.isInteger(e.ms)), 'início, fim e duração de cada etapa')
assert.ok(relatorio.ultimaAcao?.descricao && relatorio.ultimaVerificacao?.descricao, 'última ação e verificação registradas')
for (const arquivo of ['trace-principal.zip', 'principal-pagina1.png', 'principal-pagina1-estado.json', 'execucao.log']) {
  assert.ok(existsSync(join(pasta, arquivo)) && statSync(join(pasta, arquivo)).size > 0, arquivo)
}
assert.ok(relatorio.cargaNaFalha && relatorio.cargaInicial, 'carga do sistema registrada')
console.log(`ok - falha controlada: saída ${r.status}, relatório "${relatorio.resultado}" na etapa ${relatorio.erro.etapa}, trace, captura e estado em ${pasta}`)
