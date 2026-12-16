// Etapa 16: celular sem casa, computador com casa. Contrato estático e da coleção, sem navegador.
// O comportamento real (zero pedidos/iframe da casa no celular, entrada direta, última carta) está em
// tests/movel-sem-casa-browser.mjs; a casa no computador, nas suítes casa-* e em tests/casa-medida.mjs.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { classificar } from '../src/experiencia.ts'
import { criarColecaoTemporaria } from '../src/apresentacao/colecao-temporaria.js'

const ler = c => readFileSync(c, 'utf8')

test('experiência: toque principal sem hover → direta; mouse (mesmo estreito ou com tela de toque) → casa', () => {
  const c = (h, p, extra = {}) => ({ 'hover: none': h, 'pointer: coarse': p, 'any-pointer: fine': !p, 'any-hover: hover': !h, maxTouchPoints: 0, ...extra })
  assert.equal(classificar(c(true, true, { maxTouchPoints: 5 })), 'direta', 'celular/tablet')
  assert.equal(classificar(c(false, false)), 'casa', 'computador com mouse')
  assert.equal(classificar(c(false, false, { maxTouchPoints: 10, 'any-pointer: fine': true })), 'casa', 'notebook com tela de toque: ponteiro principal fino')
  assert.equal(classificar(c(true, false)), 'casa', 'sem hover mas ponteiro fino (caneta): computador')
  assert.equal(classificar(c(null, null)), 'casa', 'consulta indisponível: não chuta celular')
  const fonte = ler('src/experiencia.ts')
  assert.doesNotMatch(fonte, /userAgent|innerWidth\s*[<>]/, 'não decide por User-Agent nem largura')
})

test('App: no celular a casa não monta nem por um instante; sem a antiga escolha de modo da casa', () => {
  const app = ler('src/App.tsx')
  assert.match(app, /const SEM_CASA = EXPERIENCIA === 'direta'/)
  assert.match(app, /const casaMontada = !SEM_CASA && casaAberta && painel === null/)
  assert.match(app, /if \(SEM_CASA\) return/)
  assert.doesNotMatch(app, /modo-casa|ModoCasa|modoCasa/)
  assert.doesNotMatch(app, /localStorage\.setItem|sessionStorage\.setItem/)
  // nenhum preload/prefetch da casa
  assert.doesNotMatch(ler('index.html'), /casa\/(index\.html|js|css)/)
})

test('última carta = a mais recente recebida, não a de maior número; reiniciar zera junto', () => {
  const lendas = Array.from({ length: 60 }, (_, i) => ({ id: `l${i + 1}`, numero: i + 1, nome: `Lenda ${i + 1}` }))
  const raridades = { pesos: { comum: 75, rara: 20, lendaria: 5 }, classificacao: Object.fromEntries(lendas.map(l => [l.id, 'comum'])) }
  // sorteio determinístico: categoria (sempre comum) e depois a posição pedida entre as que faltam
  const posicoes = [50, 2, 30]
  let categoria = false                                   // 1ª chamada: categoria (75); 2ª: posição
  const col = criarColecaoTemporaria({ lendas, raridades, randbelow: n => { categoria = !categoria; return categoria ? 0 : Math.min(n - 1, posicoes.shift()) } })
  assert.equal(col.ultima(), null)
  const ids = []
  for (let k = 0; k < 3; k++) ids.push(col.sortear(`chave-teste-${k}-abc`, col.rodada).legend.id)
  assert.equal(col.ultima().id, ids[2], 'a última sorteada')
  // o cenário sorteado tem a última recebida diferente da de maior número; a resposta segue a chegada
  const maior = col.cartas().at(-1)
  assert.notEqual(maior.id, ids[2], `cenário do teste: a de maior número (${maior.numero}) não pode ser a última recebida`)
  assert.notEqual(col.ultima().id, maior.id)
  assert.equal(col.progresso().obtained, 3)
  col.reiniciar()
  assert.equal(col.ultima(), null); assert.equal(col.progresso().obtained, 0)
})

test('casa: sem o antigo modo toque/perfil leve nem a Ajuda de câmera fixa/livre', () => {
  for (const f of ['config.js', 'corredor.js', 'main.js', 'jardim.js', 'planta.js', 'easter-eggs.js', 'texturas.js', 'cartas.js']) {
    assert.doesNotMatch(ler(`public/casa/js/${f}`), /modoToque|Bau\.leve\b|casa-toque|zDaCartaNoModo|modo-casa/, f)
  }
  assert.doesNotMatch(ler('public/casa/index.html'), /id="ajuda"|btn-ajuda/)
  assert.doesNotMatch(ler('public/casa/css/estilo.css'), /casa-toque|casa-leve|#btn-ajuda/)
  // quadros da parede: só a miniatura; arte maior só no quadro em foco
  assert.match(ler('public/casa/js/cartas.js'), /data-mini="\$\{mini\}" data-grande="\$\{imagem\}"/)
  assert.match(ler('public/casa/js/corredor.js'), /function arteDoQuadro\(q, grande\)/)
})

test('texturas do computador: só o chão em metade da resolução, gerado do desenho; originais preservadas', () => {
  const dim = arq => { const b = readFileSync(arq); const t = b.toString('ascii', 12, 16)
    if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
    if (t === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1] }
    return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] }
  assert.deepEqual(dim('public/casa/img/texturas/chao.webp'), [1440, 2048], 'original preservada')
  assert.deepEqual(dim('public/casa/img/texturas/chao-meia.webp'), [720, 1024])
  const tex = ler('public/casa/js/texturas.js')
  assert.match(tex, /chao: \(\) => recurso\('\/casa\/img\/texturas\/chao-meia\.webp'\)/)
  assert.match(tex, /lambri: \(\) => recurso\('\/casa\/img\/texturas\/lambri\.webp'\)/)
  assert.match(ler('public/casa/css/estilo.css'), /\.chao-pedaco \{[^}]*background-size: 1440px 2048px/)
  assert.match(ler('scripts/gerar-texturas-reduzidas.mjs'), /procedural/)
  assert.ok(!existsSync('public/casa/img/texturas/chao-leve.webp'), 'variantes do antigo perfil leve removidas')
  assert.match(ler('public/casa/css/estilo.css'), /\.chao > \.chao-pedaco, \.teto > \.teto-pedaco \{ transform: translateZ\(-1px\); \}/)
})

test('versão do build gravada no artefato e diagnóstico acessível na entrada', () => {
  const vite = ler('vite.config.ts')
  assert.match(vite, /writeFileSync\(join\(saida, 'versao\.json'\)/)
  assert.match(ler('src/EntradaDireta.tsx'), /fetch\(recurso\('\/versao\.json'\)/)
  assert.ok(existsSync('src/experiencia.ts'))
})
