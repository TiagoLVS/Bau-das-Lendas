// Arquivos de IMPRESSAO/ decodificados de verdade (não basta o gerador ter rodado):
//  - PNG e SVG renderizados pelo Chromium (decodificador de imagem e renderizador SVG do navegador) e lidos com jsQR;
//  - PDF rasterizado por pdftoppm e por Ghostscript (os que estiverem instalados) e lido com jsQR;
//  - tamanho físico: PDF A4 com símbolo de 8 × 8 cm; SVG com 102,07 mm; PNG com densidade de 14,5 px/mm;
//  - margem branca de pelo menos 4 módulos; preto sobre branco;
//  - regenerar numa pasta temporária produz os mesmos arquivos (o QR não muda).
// Uso: npm run gerar:qr-apresentacao && npm run test:qr-apresentacao
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { ARQUIVOS, PASTA, MARGEM, SIMBOLO_MM, A4, gerar, lerPng, lerPgm, decodificar, caixaEscura } from '../scripts/gerar-qr-apresentacao.mjs'
import { QR_APRESENTACAO } from '../public/qr-apresentacao.js'

const require = createRequire(import.meta.url)
const results = [], indisponiveis = []
const ok = m => { results.push(m); console.log('ok -', m) }
const arquivo = nome => join(PASTA, nome)

// ------------------------------------------------------------------ 1. Chromium: PNG e SVG renderizados
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage()
  await page.setContent('<!doctype html><body style="margin:0;background:#fff"></body>')
  await page.addScriptTag({ content: readFileSync(require.resolve('jsqr/dist/jsQR.js'), 'utf8') })
  const ler = (src, lado) => page.evaluate(async ({ src, lado }) => {
    const image = new Image(); image.src = src; await image.decode()
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = lado
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, lado, lado)
    ctx.drawImage(image, 0, 0, lado, lado)
    const { data } = ctx.getImageData(0, 0, lado, lado)
    // Margem branca: as bordas (4 de 37 módulos ≈ 10,8% do lado) não têm pixel escuro.
    const borda = Math.floor(lado * 4 / 37) - 2
    let escuroNaMargem = 0, cinza = 0
    for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
      const v = data[(y * lado + x) * 4]
      if (v > 8 && v < 247) cinza++
      if ((x < borda || y < borda || x >= lado - borda || y >= lado - borda) && v < 128) escuroNaMargem++
    }
    return { texto: globalThis.jsQR(data, lado, lado)?.data ?? null, escuroNaMargem, natural: [image.naturalWidth, image.naturalHeight], cinza }
  }, { src, lado })

  const png = readFileSync(arquivo(ARQUIVOS.png))
  const rPng = await ler(`data:image/png;base64,${png.toString('base64')}`, 1480)
  assert.equal(rPng.texto, QR_APRESENTACAO)
  assert.deepEqual(rPng.natural, [1480, 1480])
  assert.equal(rPng.escuroNaMargem, 0)
  assert.equal(rPng.cinza, 0, 'PNG só com preto e branco (módulos nítidos, sem suavização)')
  const { pxPorMetro } = lerPng(arquivo(ARQUIVOS.png))
  assert.deepEqual(pxPorMetro, [14500, 14500])
  ok(`PNG renderizado no Chromium (1480 × 1480 px, só preto e branco, 14,5 px/mm → símbolo de 80 mm a 100%) → ${rPng.texto}`)

  const svg = readFileSync(arquivo(ARQUIVOS.svg), 'utf8')
  assert.match(svg, /width="102\.069mm" height="102\.069mm" viewBox="0 0 37 37"/)
  assert.doesNotMatch(svg, /<image|<text|opacity|gradient|filter/i, 'sem elementos decorativos sobre o símbolo')
  for (const lado of [370, 740]) {
    const rSvg = await ler(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, lado)
    assert.equal(rSvg.texto, QR_APRESENTACAO, `SVG em ${lado} px`)
    assert.equal(rSvg.escuroNaMargem, 0)
  }
  ok(`SVG renderizado pelo Chromium em 370 e 740 px (102,07 mm com a margem, sem decoração) → ${QR_APRESENTACAO}`)

  // Leitura como a câmera do site faz: o PNG impresso exibido pequeno e inclinado num quadro de vídeo.
  const rCamera = await page.evaluate(async src => {
    const image = new Image(); image.src = src; await image.decode()
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#7d7d7d'; ctx.fillRect(0, 0, 1280, 720)
    ctx.translate(640, 360); ctx.rotate(0.35); ctx.drawImage(image, -170, -170, 340, 340)
    const { data } = ctx.getImageData(0, 0, 1280, 720)
    return globalThis.jsQR(data, 1280, 720, { inversionAttempts: 'dontInvert' })?.data ?? null
  }, `data:image/png;base64,${png.toString('base64')}`)
  assert.equal(rCamera, QR_APRESENTACAO)
  ok('PNG pequeno e girado 20° num quadro 1280 × 720 (como a câmera vê) também é lido')
} finally { await browser.close() }

// ------------------------------------------------------------------ 2. PDF rasterizado
function existe(programa) { try { execFileSync(programa, ['-v'], { stdio: 'ignore' }); return true } catch (e) { return e.code !== 'ENOENT' } }
const pgm = lerPgm   // trata comentários no cabeçalho (o Ghostscript grava um)
const pdf = readFileSync(arquivo(ARQUIVOS.pdf), 'latin1')
assert.match(pdf, /\/MediaBox \[0 0 595\.276 841\.89\]/)
assert.equal((pdf.match(/\/Type \/Page\b/g) || []).length, 1, 'uma página')
assert.doesNotMatch(pdf, /CreationDate|ModDate/, 'sem data: regenerar produz o mesmo arquivo')
for (const [nome, rasterizar] of [
  ['pdftoppm', (saida, dpi) => { execFileSync('pdftoppm', ['-r', String(dpi), '-gray', '-singlefile', arquivo(ARQUIVOS.pdf), saida]); return `${saida}.pgm` }],
  ['gs', (saida, dpi) => { execFileSync('gs', ['-q', '-dSAFER', '-dBATCH', '-dNOPAUSE', '-sDEVICE=pgmraw', `-r${dpi}`, `-sOutputFile=${saida}.pgm`, arquivo(ARQUIVOS.pdf)]); return `${saida}.pgm` }],
]) {
  if (!existe(nome)) { indisponiveis.push(`${nome} não instalado`); continue }
  for (const dpi of [100, 300]) {
    const tmp = mkdtempSync(join(tmpdir(), 'bau-qr-pdf-'))
    try {
      const r = pgm(rasterizar(join(tmp, 'pagina'), dpi))
      assert.equal(decodificar(r.rgba, r.largura, r.altura), QR_APRESENTACAO, `${nome} ${dpi} dpi`)
      const mmPorPx = 25.4 / dpi
      assert.ok(Math.abs(r.largura * mmPorPx - 210) < 1 && Math.abs(r.altura * mmPorPx - 297) < 1, 'A4')
      const faixa = [Math.floor((A4.altura - 718) / 72 * dpi) - 2, Math.ceil((A4.altura - 718 + 289.4) / 72 * dpi) + 2]
      const c = caixaEscura(r.cinza, r.largura, r.altura, faixa)
      const lado = (c.x1 - c.x0 + 1) * mmPorPx, alto = (c.y1 - c.y0 + 1) * mmPorPx
      assert.ok(Math.abs(lado - SIMBOLO_MM) < 1 && Math.abs(alto - SIMBOLO_MM) < 1, `símbolo ${lado.toFixed(1)} × ${alto.toFixed(1)} mm`)
      // Margem de 4 módulos (11,03 mm) sem nada escuro, inclusive o texto.
      const margemPx = Math.floor(MARGEM * (SIMBOLO_MM / 29) / mmPorPx) - 2
      let escuro = 0
      for (let y = c.y0 - margemPx; y < c.y1 + margemPx; y++) for (let x = c.x0 - margemPx; x < c.x1 + margemPx; x++) {
        const dentro = x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1
        if (!dentro && r.cinza[y * r.largura + x] < 128) escuro++
      }
      assert.equal(escuro, 0, 'margem branca livre no PDF')
      ok(`PDF rasterizado por ${nome} a ${dpi} dpi: A4, símbolo ${lado.toFixed(1)} × ${alto.toFixed(1)} mm, margem livre → ${QR_APRESENTACAO}`)
    } finally { rmSync(tmp, { recursive: true, force: true }) }
  }
}
assert.ok(results.some(r => r.startsWith('PDF rasterizado')), 'nenhuma ferramenta para rasterizar o PDF (instale poppler-utils ou Ghostscript)')

// ------------------------------------------------------------------ 3. regenerar = mesmos arquivos
const tmp = mkdtempSync(join(tmpdir(), 'bau-qr-regera-'))
try {
  gerar({ pasta: tmp, log: () => {} })
  gerar({ pasta: tmp, log: () => {} })
  for (const nome of Object.values(ARQUIVOS)) {
    assert.equal(Buffer.compare(readFileSync(join(tmp, nome)), readFileSync(arquivo(nome))), 0, `${nome} igual ao de IMPRESSAO/`)
  }
  ok('regenerar (duas vezes, em outra pasta) produz arquivos idênticos byte a byte aos de IMPRESSAO/')
} finally { rmSync(tmp, { recursive: true, force: true }) }

console.log(`\n${results.length} verificações dos arquivos de impressão passaram.${indisponiveis.length ? ` Indisponível: ${indisponiveis.join('; ')}.` : ''}`)
