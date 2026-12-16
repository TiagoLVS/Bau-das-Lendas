// Modo de apresentação: coleção temporária (sorteio, raridades, reinício), separação dos builds e QR.
// A aleatoriedade é controlada SÓ aqui (randbelow injetado); a aplicação usa crypto.getRandomValues.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarColecaoTemporaria, escolher, chances, randbelowSeguro, validarRaridades } from '../src/apresentacao/colecao-temporaria.js'
import { QR_APRESENTACAO } from '../public/qr-apresentacao.js'
import { APRESENTACAO } from '../public/modo.js'

const lendas = JSON.parse(readFileSync('public/lendas-ra.json', 'utf8'))
const raridades = JSON.parse(readFileSync('public/raridades.json', 'utf8'))
const regras = validarRaridades(raridades, lendas.map(l => l.id))
const porCategoria = c => lendas.filter(l => raridades.classificacao[l.id] === c)
let n = 0
const chave = () => `teste-${String(++n).padStart(6, '0')}`

// Gerador determinístico (mulberry32) para estatística reproduzível.
function semente(s) {
  return k => {
    s |= 0; s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * k)
  }
}

test('categoria pelos pesos 75/20/5 (limites exatos) e carta uniforme dentro dela', () => {
  const sequencia = valores => { const fila = [...valores]; return () => fila.shift() }
  // Primeiro sorteio: total 100. 0..74 → comum, 75..94 → rara, 95..99 → lendária.
  for (const [valor, esperada] of [[0, 'comum'], [74, 'comum'], [75, 'rara'], [94, 'rara'], [95, 'lendaria'], [99, 'lendaria']]) {
    const [, categoria] = escolher(lendas, regras, sequencia([valor, 0]))
    assert.equal(categoria, esperada, `valor ${valor}`)
  }
  // Dentro da categoria: o segundo número escolhe a posição na lista (uniforme).
  const raras = porCategoria('rara')
  const [lenda] = escolher(lendas, regras, sequencia([80, raras.length - 1]))
  assert.equal(lenda.id, raras.at(-1).id)
})

test('categorias esgotadas saem do sorteio e os pesos restantes são normalizados (igual ao servidor)', () => {
  const semLendarias = lendas.filter(l => raridades.classificacao[l.id] !== 'lendaria')
  assert.deepEqual(chances(semLendarias, regras), { comum: 75 / 95, rara: 20 / 95, lendaria: 0 })
  const soRaras = porCategoria('rara')
  assert.deepEqual(chances(soRaras, regras), { comum: 0, rara: 1, lendaria: 0 })
  // Só lendárias restando: qualquer número cai nelas (total 5).
  const [, categoria] = escolher(porCategoria('lendaria'), regras, () => 4)
  assert.equal(categoria, 'lendaria')
  assert.deepEqual(escolher([], regras, () => 0), [null, null])
})

test('frequência das categorias no primeiro sorteio ≈ 75/20/5 (gerador controlado)', () => {
  const r = semente(20261205), conta = { comum: 0, rara: 0, lendaria: 0 }
  const N = 40000
  for (let i = 0; i < N; i++) conta[escolher(lendas, regras, r)[1]]++
  assert.ok(Math.abs(conta.comum / N - 0.75) < 0.01, JSON.stringify(conta))
  assert.ok(Math.abs(conta.rara / N - 0.20) < 0.01, JSON.stringify(conta))
  assert.ok(Math.abs(conta.lendaria / N - 0.05) < 0.006, JSON.stringify(conta))
})

test('coleção completa: 60 cartas sem repetir, raridade de raridades.json; depois nada é sorteado', () => {
  for (const s of [1, 2, 3]) {
    const colecao = criarColecaoTemporaria({ lendas, raridades, randbelow: semente(s) })
    const vistas = new Set()
    for (let i = 0; i < 60; i++) {
      const r = colecao.sortear(chave(), colecao.rodada)
      assert.ok(r.legend, `sorteio ${i + 1}`)
      assert.ok(!vistas.has(r.legend.id), 'sem repetir')
      vistas.add(r.legend.id)
      assert.equal(r.legend.raridade, raridades.classificacao[r.legend.id])
      assert.equal(r.progress.obtained, i + 1)
    }
    assert.deepEqual(colecao.progresso(), { total: 60, obtained: 60, remaining: 0, complete: true })
    assert.deepEqual(colecao.cartas().map(c => c.numero), lendas.map(l => l.numero).sort((a, b) => a - b))
    const depois = colecao.sortear(chave(), colecao.rodada)
    assert.equal(depois.legend, null)
    assert.equal(depois.complete, true)
    assert.equal(colecao.cartas().length, 60)
  }
})

test('um toque = uma carta: a mesma chave repetida devolve o mesmo resultado, sem carta extra', () => {
  const colecao = criarColecaoTemporaria({ lendas, raridades, randbelow: semente(7) })
  const k = chave()
  const primeira = colecao.sortear(k, colecao.rodada)
  for (let i = 0; i < 10; i++) assert.equal(colecao.sortear(k, colecao.rodada), primeira)
  assert.equal(colecao.progresso().obtained, 1)
  // Chaves inválidas não sorteiam.
  for (const ruim of ['', 'curta', 'com espaço aqui', 'x'.repeat(65), null, 42]) assert.equal(colecao.sortear(ruim, colecao.rodada), null)
  assert.equal(colecao.progresso().obtained, 1)
})

test('reiniciar limpa tudo e descarta pedidos atrasados da rodada anterior', () => {
  const colecao = criarColecaoTemporaria({ lendas, raridades, randbelow: semente(9) })
  const eventos = []
  colecao.assinar(e => eventos.push(e))
  const antiga = colecao.rodada
  const k = chave()
  colecao.sortear(k, antiga); colecao.sortear(chave(), antiga)
  colecao.reiniciar()
  assert.equal(colecao.rodada, antiga + 1)
  assert.deepEqual(colecao.progresso(), { total: 60, obtained: 0, remaining: 60, complete: false })
  assert.deepEqual(colecao.cartas(), [])
  // Mensagem atrasada (rodada antiga), mesmo com uma chave já usada: nada volta.
  assert.equal(colecao.sortear(chave(), antiga), null)
  assert.equal(colecao.sortear(k, antiga), null)
  assert.equal(colecao.progresso().obtained, 0)
  // A mesma chave na rodada nova é uma abertura nova.
  assert.ok(colecao.sortear(k, colecao.rodada).legend)
  assert.deepEqual(eventos, ['carta', 'carta', 'reinicio', 'carta'])
})

test('duas coleções (duas abas) são independentes', () => {
  const a = criarColecaoTemporaria({ lendas, raridades }), b = criarColecaoTemporaria({ lendas, raridades })
  a.sortear(chave(), a.rodada); a.sortear(chave(), a.rodada)
  assert.equal(a.progresso().obtained, 2)
  assert.equal(b.progresso().obtained, 0)
})

test('randbelowSeguro: inteiros no intervalo, todos os valores aparecem', () => {
  const vistos = new Set()
  for (let i = 0; i < 2000; i++) { const v = randbelowSeguro(7); assert.ok(Number.isInteger(v) && v >= 0 && v < 7); vistos.add(v) }
  assert.equal(vistos.size, 7)
  assert.throws(() => randbelowSeguro(0))
})

test('raridades: a coleção recusa um arquivo que não cobre o catálogo', () => {
  assert.throws(() => criarColecaoTemporaria({ lendas, raridades: { ...raridades, classificacao: {} } }))
  assert.throws(() => criarColecaoTemporaria({ lendas, raridades: { ...raridades, pesos: { comum: 75, rara: 20 } } }))
})

test('modo é decidido no build: public/modo.js é falso (site normal e desenvolvimento)', () => {
  assert.equal(APRESENTACAO, false)
  // Nenhuma leitura de endereço, armazenamento ou cabeçalho decide o modo.
  for (const arquivo of ['public/modo.js', 'apresentacao/estatico/ra-apresentacao.js', 'public/casa/js/colecao.js']) {
    const fonte = readFileSync(arquivo, 'utf8').replace(/\/\/.*$/gm, '')    // sem comentários
    assert.doesNotMatch(fonte, /location\.search|localStorage|sessionStorage|URLSearchParams/, arquivo)
  }
  assert.match(readFileSync('src/App.tsx', 'utf8'), /const APRESENTACAO = import\.meta\.env\.MODE === 'apresentacao'/)
})

test('CSP: o hash do importmap vale para a câmera normal e para a da apresentação', () => {
  const mapa = arquivo => /<script type="importmap">([\s\S]*?)<\/script>/.exec(readFileSync(arquivo, 'utf8'))[1]
  const normal = mapa('public/ra.html'), demo = mapa('apresentacao/estatico/ra-apresentacao.html')
  assert.equal(demo, normal, 'importmaps idênticos (mesmo hash)')
  const hash = `'sha256-${createHash('sha256').update(normal).digest('base64')}'`
  assert.ok(readFileSync('vite.config.ts', 'utf8').includes("'apresentacao/estatico/ra-apresentacao.html'"))
  assert.ok(hash.length > 20)
})

test('o código da apresentação não usa a API nem armazenamento do navegador', () => {
  const arquivos = ['apresentacao/estatico/ra-apresentacao.js', 'src/apresentacao/colecao-temporaria.js',
    'src/apresentacao/CameraApresentacao.tsx', 'src/apresentacao/ControlesApresentacao.tsx', 'src/apresentacao/sessao.ts']
  for (const arquivo of arquivos) {
    const fonte = readFileSync(arquivo, 'utf8').replace(/\/\/.*$/gm, '')
    assert.doesNotMatch(fonte, /\/api\b|api\(|fetch\(|localStorage|sessionStorage|indexedDB|caches\.|document\.cookie|serviceWorker/, arquivo)
  }
})

// Os builds são conferidos quando existem (npm run build e npm run build:apresentacao).
// BAU_DIST_NORMAL: outra pasta do build normal (ex.: um build temporário, quando dist/ está sendo
// servido por um npm start aberto e não deve ser substituído).
const DIST = process.env.BAU_DIST_NORMAL || 'dist'
const temNormal = existsSync(join(DIST, 'index.html')), temDemo = existsSync('dist-apresentacao/index.html')
test(`build normal (${DIST}): sem a câmera, a coleção nem o aviso da apresentação; modo.js falso`, { skip: !temNormal && 'rode npm run build' }, () => {
  assert.match(readFileSync(join(DIST, 'modo.js'), 'utf8'), /APRESENTACAO = false/)
  assert.equal(existsSync(join(DIST, 'ra-apresentacao.html')), false)
  assert.equal(existsSync(join(DIST, 'ra-apresentacao.js')), false)
  for (const arquivo of readdirSync(join(DIST, 'assets')).filter(a => a.endsWith('.js'))) {
    const fonte = readFileSync(join(DIST, 'assets', arquivo), 'utf8')
    assert.doesNotMatch(fonte, /ra-apresentacao|pedir-colecao|abrir-camera|Modo de apresenta|Modo de testes do Baú/, arquivo)
  }
})
test('build da apresentação: modo.js verdadeiro e câmera própria; outra pasta', { skip: !temDemo && 'rode npm run build:apresentacao' }, () => {
  assert.match(readFileSync('dist-apresentacao/modo.js', 'utf8'), /APRESENTACAO = true/)
  assert.ok(existsSync('dist-apresentacao/ra-apresentacao.html'))
  assert.ok(existsSync('dist-apresentacao/ra-apresentacao.js'))
  assert.match(readFileSync('dist-apresentacao/index.html', 'utf8'), /Modo de apresentação/)
  const js = readdirSync('dist-apresentacao/assets').filter(a => a.endsWith('.js')).map(a => readFileSync(join('dist-apresentacao/assets', a), 'utf8')).join('\n')
  assert.match(js, /ra-apresentacao\.html/)
  assert.match(js, /Modo de testes do Baú das Lendas/, 'aviso inicial só neste build')
})

test('QR de impressão: a biblioteca gera um símbolo legível com o conteúdo central', async () => {
  const { matrizDoQr, decodificar, MARGEM } = await import('../scripts/gerar-qr-apresentacao.mjs')
  const m = matrizDoQr()
  assert.equal(m.length, 29 + 2 * MARGEM)
  const px = 6, lado = m.length * px, rgba = new Uint8ClampedArray(lado * lado * 4).fill(255)
  m.forEach((linha, y) => linha.forEach((preto, x) => {
    if (preto) for (let yy = 0; yy < px; yy++) for (let xx = 0; xx < px; xx++) { const o = ((y * px + yy) * lado + x * px + xx) * 4; rgba[o] = rgba[o + 1] = rgba[o + 2] = 0 }
  }))
  assert.equal(decodificar(rgba, lado, lado), QR_APRESENTACAO)
  assert.deepEqual(matrizDoQr(), m, 'mesmo QR a cada geração')
})

test('pasta IMPRESSAO/ confere (PNG, SVG, PDF e LEIA-ME iguais ao gerado agora)', { skip: !existsSync('IMPRESSAO') && 'rode npm run gerar:qr-apresentacao' }, async () => {
  const { conferir } = await import('../scripts/gerar-qr-apresentacao.mjs')
  const r = conferir({ log: () => {} })
  assert.deepEqual(r.problemas, [])
})

test('entrada: camadas rituais geradas são reproduzíveis e decorativas', async () => {
  const { gerar } = await import('../scripts/gerar-entrada-ritual.mjs')
  for (const [arquivo, conteudo] of Object.entries(gerar())) {
    assert.equal(readFileSync(arquivo, 'utf8'), conteudo, `${arquivo} igual ao gerado agora`)
    assert.doesNotMatch(conteudo, /<(script|filter|animate|image|a)\b|on\w+=/i, `${arquivo}: sem script, filtro, animação, imagem ou link`)
    assert.ok(Buffer.byteLength(conteudo) < 30000, `${arquivo}: pequeno`)
  }
})
