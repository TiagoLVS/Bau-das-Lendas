// Gera e confere a pasta IMPRESSAO/ com o QR do modo de apresentação (um único QR reutilizável).
//
//   npm run gerar:qr-apresentacao            gera (só regrava o que mudou) e confere
//   node scripts/gerar-qr-apresentacao.mjs --verificar   só confere; falha se faltar ou divergir
//
// Conteúdo: public/qr-apresentacao.js (fonte única, a mesma que a câmera lê). Codificação pela
// biblioteca qrcode.react (já dependência do site; usa o qrcodegen), nível de correção Q e margem de
// 4 módulos. O símbolo vira três arquivos sem redimensionar nada (módulos inteiros, preto no branco):
//   QR-APRESENTACAO.svg     vetorial, em milímetros (símbolo 8 × 8 cm)
//   QR-APRESENTACAO.png     40 px por módulo, com densidade gravada (14,5 px/mm → 8 cm impresso a 100%)
//   QR-APRESENTACAO-A4.pdf  uma página A4, símbolo vetorial de 8 × 8 cm e instruções fora da margem
//   LEIA-ME.md              como imprimir, usar e regenerar
// Conferência: o PNG e o SVG lidos do disco são decodificados com jsQR; o PDF é rasterizado
// (pdftoppm ou Ghostscript, se instalados) e decodificado, e o tamanho impresso do símbolo é medido.
// Os arquivos não têm data nem nada aleatório: regenerar produz o mesmo QR.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync, inflateSync } from 'node:zlib'
import { QR_APRESENTACAO } from '../public/qr-apresentacao.js'

const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { QRCodeSVG } = require('qrcode.react')
const jsQR = require('jsqr')

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const PASTA = join(RAIZ, 'IMPRESSAO')
export const ARQUIVOS = {
  svg: 'QR-APRESENTACAO.svg', png: 'QR-APRESENTACAO.png', pdf: 'QR-APRESENTACAO-A4.pdf', leia: 'LEIA-ME.md',
}
export const MARGEM = 4                 // módulos brancos em cada lado (mínimo da norma)
export const SIMBOLO_MM = 80            // lado do símbolo (sem a margem) no PDF, no SVG e no PNG a 100%
export const PX_POR_MODULO = 40
const NIVEL = 'Q'                       // ~25% de recuperação, ainda na versão 3 (29 × 29)

// ------------------------------------------------------------------ matriz (biblioteca de QR)
export function matrizDoQr(conteudo = QR_APRESENTACAO) {
  const svg = renderToStaticMarkup(React.createElement(QRCodeSVG, {
    value: conteudo, level: NIVEL, marginSize: MARGEM, size: 1, fgColor: '#000000', bgColor: '#FFFFFF',
  }))
  const total = Number(/viewBox="0 0 (\d+) \1"/.exec(svg)?.[1])
  const caminho = /<path fill="#000000" d="([^"]+)"/.exec(svg)?.[1]
  if (!total || !caminho) throw Error('Formato inesperado do qrcode.react.')
  const m = Array.from({ length: total }, () => Array(total).fill(false))
  const trecho = /M(\d+)[ ,](\d+)\s*h(\d+)v1H\d+z/g
  let achou, lidos = 0
  while ((achou = trecho.exec(caminho))) {
    const [x, y, w] = achou.slice(1, 4).map(Number)
    for (let i = 0; i < w; i++) m[y][x + i] = true
    lidos += achou[0].length
  }
  if (lidos !== caminho.length) throw Error('Caminho do QR com comandos não reconhecidos.')
  return m
}

// ------------------------------------------------------------------ SVG
function corridas(m) {          // retângulos horizontais de módulos pretos: [x, y, largura]
  const r = []
  m.forEach((linha, y) => {
    for (let x = 0; x < linha.length; x++) {
      if (!linha[x]) continue
      const inicio = x
      while (x < linha.length && linha[x]) x++
      r.push([inicio, y, x - inicio])
    }
  })
  return r
}
export function gerarSvg(m) {
  const n = m.length, modulo = SIMBOLO_MM / (n - 2 * MARGEM), lado = +(n * modulo).toFixed(3)
  const d = corridas(m).map(([x, y, w]) => `M${x} ${y}h${w}v1h-${w}z`).join('')
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${lado}mm" height="${lado}mm" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">
<title>Baú das Lendas — QR do modo de apresentação (${QR_APRESENTACAO})</title>
<rect width="${n}" height="${n}" fill="#FFFFFF"/>
<path fill="#000000" d="${d}"/>
</svg>
`
}

// ------------------------------------------------------------------ PNG (sem redimensionar: módulos inteiros)
const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = bytes => { let c = 0xffffffff; for (const b of bytes) c = TABELA_CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function bloco(tipo, dados) {
  const corpo = Buffer.concat([Buffer.from(tipo, 'latin1'), dados])
  const tamanho = Buffer.alloc(4); tamanho.writeUInt32BE(dados.length)
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(corpo))
  return Buffer.concat([tamanho, corpo, crc])
}
export function gerarPng(m) {
  const n = m.length, lado = n * PX_POR_MODULO
  const linhas = Buffer.alloc(lado * (lado + 1))
  for (let y = 0; y < lado; y++) {
    const base = y * (lado + 1); linhas[base] = 0                        // filtro "nenhum"
    const linha = m[Math.floor(y / PX_POR_MODULO)]
    for (let x = 0; x < lado; x++) linhas[base + 1 + x] = linha[Math.floor(x / PX_POR_MODULO)] ? 0 : 255
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(lado, 0); ihdr.writeUInt32BE(lado, 4); ihdr[8] = 8; ihdr[9] = 0   // 8 bits, tons de cinza
  // Densidade: 40 px por módulo de 80/29 mm → 14 500 px/m. Impresso "em tamanho real", o símbolo mede 8 cm.
  const pxPorMetro = Math.round(PX_POR_MODULO / (SIMBOLO_MM / (n - 2 * MARGEM)) * 1000)
  const phys = Buffer.alloc(9); phys.writeUInt32BE(pxPorMetro, 0); phys.writeUInt32BE(pxPorMetro, 4); phys[8] = 1
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr), bloco('pHYs', phys), bloco('IDAT', deflateSync(linhas, { level: 9 })), bloco('IEND', Buffer.alloc(0)),
  ])
}

// Leitor de PNG (tons de cinza ou RGB/RGBA de 8 bits, sem entrelaçamento) para a conferência.
export function lerPng(arquivoOuBytes) {
  const buf = Buffer.isBuffer(arquivoOuBytes) ? arquivoOuBytes : readFileSync(arquivoOuBytes)
  let p = 8, largura = 0, altura = 0, tipoCor = 0, profundidade = 0, entrelacado = 0, pxPorMetro = null
  const idat = []
  while (p < buf.length) {
    const tamanho = buf.readUInt32BE(p), tipo = buf.toString('latin1', p + 4, p + 8), dados = buf.subarray(p + 8, p + 8 + tamanho)
    if (tipo === 'IHDR') { largura = dados.readUInt32BE(0); altura = dados.readUInt32BE(4); profundidade = dados[8]; tipoCor = dados[9]; entrelacado = dados[12] }
    if (tipo === 'pHYs' && dados[8] === 1) pxPorMetro = [dados.readUInt32BE(0), dados.readUInt32BE(4)]
    if (tipo === 'IDAT') idat.push(dados)
    p += 12 + tamanho
  }
  const canais = { 0: 1, 2: 3, 6: 4 }[tipoCor]
  if (profundidade !== 8 || !canais || entrelacado) throw Error('PNG em formato não suportado pela conferência.')
  const cru = inflateSync(Buffer.concat(idat)), passo = largura * canais
  const rgba = new Uint8ClampedArray(largura * altura * 4), anterior = Buffer.alloc(passo), atual = Buffer.alloc(passo)
  for (let y = 0; y < altura; y++) {
    const filtro = cru[y * (passo + 1)], linha = cru.subarray(y * (passo + 1) + 1, (y + 1) * (passo + 1))
    for (let i = 0; i < passo; i++) {
      const a = i >= canais ? atual[i - canais] : 0, b = anterior[i], c = i >= canais ? anterior[i - canais] : 0
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c)
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filtro]
      atual[i] = (linha[i] + pred) & 0xff
    }
    for (let x = 0; x < largura; x++) {
      const o = (y * largura + x) * 4
      if (canais === 1) rgba[o] = rgba[o + 1] = rgba[o + 2] = atual[x]
      else { rgba[o] = atual[x * canais]; rgba[o + 1] = atual[x * canais + 1]; rgba[o + 2] = atual[x * canais + 2] }
      rgba[o + 3] = 255
    }
    atual.copy(anterior)
  }
  return { largura, altura, rgba, pxPorMetro }
}

// ------------------------------------------------------------------ PDF (A4, vetorial, sem data)
const WIN_ANSI = (() => {
  const mapa = new Map(), dec = new TextDecoder('windows-1252')
  for (let b = 0x80; b <= 0xff; b++) mapa.set(dec.decode(Uint8Array.of(b)), b)
  return mapa
})()
function textoPdf(texto) {
  const bytes = []
  for (const ch of texto) {
    const c = ch.codePointAt(0)
    const b = c < 0x80 ? c : WIN_ANSI.get(ch)
    if (b === undefined) throw Error(`Caractere fora do WinAnsi no PDF: ${ch}`)
    if (b === 0x28 || b === 0x29 || b === 0x5c) bytes.push(0x5c)
    bytes.push(b)
  }
  return `(${Buffer.from(bytes).toString('latin1')})`
}
const PT_POR_MM = 72 / 25.4
const f3 = n => (Math.round(n * 1000) / 1000).toFixed(3).replace(/\.?0+$/, '')
export const A4 = { largura: 595.276, altura: 841.89 }

export function gerarPdf(m) {
  const n = m.length, modulo = SIMBOLO_MM * PT_POR_MM / (n - 2 * MARGEM), lado = n * modulo
  const x0 = (A4.largura - lado) / 2, topo = 718, y0 = topo - lado          // canto inferior esquerdo do bloco
  const esquerda = 20 * PT_POR_MM
  const conteudo = []
  const texto = (fonte, tamanho, x, y, s) => conteudo.push(`BT /${fonte} ${tamanho} Tf ${f3(x)} ${f3(y)} Td ${textoPdf(s)} Tj ET`)
  texto('F2', 18, esquerda, 780, 'Baú das Lendas — QR do modo de apresentação')
  texto('F1', 10.5, esquerda, 760, 'Marcador único e reutilizável: abre baús na apresentação, sem conta, login ou dados pessoais.')
  // Margem branca explícita (4 módulos) e o símbolo; nada é desenhado por cima.
  conteudo.push('1 g', `${f3(x0)} ${f3(y0)} ${f3(lado)} ${f3(lado)} re f`, '0 g')
  for (const [x, y, w] of corridas(m)) {
    conteudo.push(`${f3(x0 + x * modulo)} ${f3(y0 + (n - y - 1) * modulo)} ${f3(w * modulo)} ${f3(modulo)} re`)
  }
  conteudo.push('f')
  let y = y0 - 24
  const linha = (s, fonte = 'F1', tamanho = 10.5, passo = 15) => { texto(fonte, tamanho, esquerda, y, s); y -= passo }
  linha(`Conteúdo: ${QR_APRESENTACAO} · QR versão 3, correção Q · símbolo de 8 × 8 cm`, 'F3', 8.5, 30)
  linha('Como usar', 'F2', 12, 18)
  linha('1. No computador da apresentação: npm run apresentar  e abra  http://localhost:5176')
  linha('2. Toque em Câmera, depois em INICIAR CÂMERA, e permita o uso da câmera.')
  linha('3. Aponte para este QR inteiro, com boa luz. Toque em ABRIR BAÚ; para outra carta, NOVO BAÚ.')
  linha('4. As cartas aparecem no Álbum desta aba. Atualizar ou fechar a página começa do zero.')
  linha('Use a câmera do próprio site: a câmera comum do celular só mostra o texto acima.', 'F1', 10.5, 28)
  linha('Impressão', 'F2', 12, 18)
  linha('Imprima em A4, em tamanho real (100%, sem “ajustar à página”). O símbolo deve medir 8 × 8 cm.')
  linha('Não corte, dobre nem cubra a margem branca em volta do símbolo. Prefira papel fosco.')
  linha('Celular: a câmera exige endereço HTTPS. Detalhes em IMPRESSAO/LEIA-ME.md.')
  const fluxo = conteudo.join('\n') + '\n'
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.largura} ${A4.altura}] /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${Buffer.byteLength(fluxo, 'latin1')} >>\nstream\n${fluxo}endstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>',
    `<< /Title ${textoPdf('Baú das Lendas — QR do modo de apresentação')} /Producer (scripts/gerar-qr-apresentacao.mjs) >>`,
  ]
  let pdf = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'
  const posicoes = []
  objetos.forEach((corpo, i) => { posicoes.push(Buffer.byteLength(pdf, 'latin1')); pdf += `${i + 1} 0 obj\n${corpo}\nendobj\n` })
  const xref = Buffer.byteLength(pdf, 'latin1')
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${posicoes.map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info ${objetos.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}

// ------------------------------------------------------------------ LEIA-ME
export function gerarLeiaMe(m) {
  const n = m.length, comMargemMm = (SIMBOLO_MM * n / (n - 2 * MARGEM)).toFixed(1).replace('.', ',')
  const lado = n * PX_POR_MODULO
  return `# QR do modo de apresentação — pronto para imprimir

Pasta gerada por \`npm run gerar:qr-apresentacao\` (também executado por \`npm run apresentar\`).
Não edite os arquivos à mão: regenere.

| Arquivo | Para quê |
|---|---|
| **QR-APRESENTACAO-A4.pdf** | **Imprima este.** Uma página A4, símbolo vetorial de 8 × 8 cm e instruções curtas fora da margem branca. |
| QR-APRESENTACAO.png | Imagem de ${lado} × ${lado} px, ${PX_POR_MODULO} px por módulo, sem suavização. Densidade gravada no arquivo: impressa em tamanho real, o símbolo mede 8 cm (${comMargemMm} cm com a margem). |
| QR-APRESENTACAO.svg | Versão vetorial (${comMargemMm} mm × ${comMargemMm} mm com a margem), para outros tamanhos ou materiais. |

## O que o QR contém

\`\`\`
${QR_APRESENTACAO}
\`\`\`

- Texto fixo e versionado (fonte única: \`public/qr-apresentacao.js\`). Não tem endereço do site, ID de usuário,
  token, senha, chave nem dado pessoal: mudar de \`localhost\` para um endereço HTTPS não exige reimprimir.
- QR versão 3 (${n - 2 * MARGEM} × ${n - 2 * MARGEM} módulos), correção de erros nível Q, preto sobre branco, margem branca de ${MARGEM} módulos em todos os lados.
- É lido **pela câmera do próprio site**, no modo de apresentação. A câmera comum do celular só mostra o texto.
- No site normal (com contas) este QR é reconhecido, mas **não abre o baú nem concede cartas**.

## Imprimir

1. Abra \`QR-APRESENTACAO-A4.pdf\` e imprima em **A4, tamanho real** (100% / "tamanho real"; desmarque "ajustar à página").
2. Confira com uma régua: o quadrado do símbolo (de uma borda preta à outra) deve medir **8 cm**.
3. Prefira papel branco fosco: plástico brilhante reflete a luz e atrapalha a leitura. Não corte nem cubra a margem branca.

Nada é enviado à impressora automaticamente.

## Usar na apresentação

1. No computador: \`npm run apresentar\` e abra **http://localhost:5176** (sem conta, login, banco ou API).
2. Toque em **Câmera** → **INICIAR CÂMERA** e permita o uso da câmera.
3. Aponte para o QR impresso (inteiro, com boa luz). Toque em **ABRIR BAÚ**. Para outra carta, **NOVO BAÚ**
   (o QR pode continuar enquadrado; cada carta exige um novo toque).
4. As cartas ficam no **Álbum** desta aba. Atualizar ou fechar a página começa uma apresentação nova.

No celular, a câmera exige endereço **HTTPS** (um endereço HTTP da rede local não basta). Veja
\`docs/MODO-APRESENTACAO.md\`.

## Regenerar e conferir

\`\`\`
npm run gerar:qr-apresentacao                       # gera (só regrava o que mudou) e confere
node scripts/gerar-qr-apresentacao.mjs --verificar  # só confere
npm run test:qr-apresentacao                        # decodifica PNG, SVG e PDF renderizados no Chromium
\`\`\`

O QR não muda ao regenerar, reiniciar ou abrir em outro aparelho: o conteúdo é fixo e os arquivos não têm
data nem nada aleatório. A conferência decodifica o PNG e o SVG lidos do disco e uma rasterização do PDF
(\`pdftoppm\` ou Ghostscript, se instalados).
`
}

// ------------------------------------------------------------------ conferência
export function decodificar(rgba, largura, altura) {
  return jsQR(rgba, largura, altura, { inversionAttempts: 'dontInvert' })?.data ?? null
}
function rasterizarMatriz(m, px = 8) {
  const lado = m.length * px, rgba = new Uint8ClampedArray(lado * lado * 4).fill(255)
  m.forEach((linha, y) => linha.forEach((preto, x) => {
    if (!preto) return
    for (let yy = 0; yy < px; yy++) for (let xx = 0; xx < px; xx++) {
      const o = ((y * px + yy) * lado + x * px + xx) * 4; rgba[o] = rgba[o + 1] = rgba[o + 2] = 0
    }
  }))
  return { rgba, lado }
}
// Matriz a partir do SVG gravado (retângulos do caminho).
export function matrizDoSvg(texto) {
  const n = Number(/viewBox="0 0 (\d+) \1"/.exec(texto)?.[1])
  const d = /<path fill="#000000" d="([^"]+)"/.exec(texto)?.[1]
  if (!n || !d) throw Error('SVG sem o símbolo esperado.')
  const m = Array.from({ length: n }, () => Array(n).fill(false))
  for (const [, x, y, w] of d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let i = 0; i < +w; i++) m[+y][+x + i] = true
  return m
}
const margemLivre = m => m.every((linha, y) => linha.every((preto, x) =>
  !preto || (x >= MARGEM && y >= MARGEM && x < m.length - MARGEM && y < m.length - MARGEM)))

// PGM binário (P5) gerado pelo pdftoppm/gs.
export function lerPgm(arquivo) {
  const buf = readFileSync(arquivo)
  const cab = []; let p = 0
  while (cab.length < 4) {
    while (/\s/.test(String.fromCharCode(buf[p]))) p++
    if (buf[p] === 0x23) { while (buf[p] !== 0x0a) p++; continue }
    let t = ''; while (!/\s/.test(String.fromCharCode(buf[p]))) t += String.fromCharCode(buf[p++])
    cab.push(t)
  }
  p++
  const [tipo, largura, altura] = [cab[0], +cab[1], +cab[2]]
  if (tipo !== 'P5') throw Error('Rasterização em formato inesperado.')
  const cinza = buf.subarray(p, p + largura * altura), rgba = new Uint8ClampedArray(largura * altura * 4)
  for (let i = 0; i < cinza.length; i++) { rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = cinza[i]; rgba[i * 4 + 3] = 255 }
  return { largura, altura, rgba, cinza }
}
function existe(programa) {
  try { execFileSync(programa, ['-v'], { stdio: 'ignore' }); return true }
  catch (error) { return error.code !== 'ENOENT' }
}
// Rasteriza a página do PDF em tons de cinza (dpi) e devolve o PGM lido, ou null sem ferramenta.
export function rasterizarPdf(arquivo, dpi = 150) {
  const tmp = mkdtempSync(join(tmpdir(), 'bau-qr-'))
  try {
    let saida = null, ferramenta = null
    if (existe('pdftoppm')) {
      execFileSync('pdftoppm', ['-r', String(dpi), '-gray', '-singlefile', arquivo, join(tmp, 'pagina')], { stdio: 'ignore' })
      saida = join(tmp, 'pagina.pgm'); ferramenta = 'pdftoppm'
    } else if (existe('gs')) {
      saida = join(tmp, 'pagina.pgm'); ferramenta = 'Ghostscript'
      execFileSync('gs', ['-q', '-dSAFER', '-dBATCH', '-dNOPAUSE', '-sDEVICE=pgmraw', `-r${dpi}`, `-sOutputFile=${saida}`, arquivo], { stdio: 'ignore' })
    }
    if (!saida) return null
    return { ...lerPgm(saida), ferramenta, dpi }
  } finally { rmSync(tmp, { recursive: true, force: true }) }
}
// Caixa dos pixels escuros da região do símbolo (ignora o texto acima e abaixo).
export function caixaEscura(cinza, largura, altura, faixa) {
  let x0 = largura, y0 = altura, x1 = -1, y1 = -1
  for (let y = faixa[0]; y < faixa[1]; y++) for (let x = 0; x < largura; x++) {
    if (cinza[y * largura + x] < 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  }
  return { x0, y0, x1, y1 }
}

export function conferir({ pasta = PASTA, matriz = matrizDoQr(), log = console.log } = {}) {
  const problemas = []
  const caminho = nome => join(pasta, nome)
  for (const nome of Object.values(ARQUIVOS)) if (!existsSync(caminho(nome))) problemas.push(`falta ${nome}`)
  if (problemas.length) return { ok: false, problemas }

  // PNG lido do disco.
  const png = lerPng(caminho(ARQUIVOS.png))
  const lidoPng = decodificar(png.rgba, png.largura, png.altura)
  if (lidoPng !== QR_APRESENTACAO) problemas.push(`PNG decodificado como ${JSON.stringify(lidoPng)}`)
  const pngEsperado = lerPng(gerarPng(matriz))
  if (png.largura !== pngEsperado.largura || Buffer.compare(Buffer.from(png.rgba), Buffer.from(pngEsperado.rgba)) !== 0)
    problemas.push('PNG diferente do QR gerado agora (regenere)')
  const densidade = png.pxPorMetro?.[0]
  if (!densidade || Math.abs(png.largura / densidade * 1000 - SIMBOLO_MM * matriz.length / (matriz.length - 2 * MARGEM)) > 0.5)
    problemas.push('PNG sem a densidade de impressão esperada')
  else log(`ok - PNG ${png.largura}×${png.altura} px decodificado: ${lidoPng} (impresso a 100%: símbolo ${(png.largura / densidade * 1000 * (matriz.length - 2 * MARGEM) / matriz.length).toFixed(1)} mm)`)

  // SVG lido do disco: mesma matriz, margem livre e decodificação da rasterização.
  const svg = readFileSync(caminho(ARQUIVOS.svg), 'utf8')
  const mSvg = matrizDoSvg(svg)
  if (JSON.stringify(mSvg) !== JSON.stringify(matriz)) problemas.push('SVG com módulos diferentes do QR gerado agora (regenere)')
  if (!margemLivre(mSvg)) problemas.push('SVG sem a margem branca de 4 módulos')
  const r = rasterizarMatriz(mSvg)
  const lidoSvg = decodificar(r.rgba, r.lado, r.lado)
  if (lidoSvg !== QR_APRESENTACAO) problemas.push(`SVG decodificado como ${JSON.stringify(lidoSvg)}`)
  else log(`ok - SVG (${mSvg.length}×${mSvg.length} módulos com a margem) decodificado: ${lidoSvg}`)

  // Arquivos determinísticos: SVG, PDF e LEIA-ME iguais byte a byte ao que seria gerado agora.
  if (svg !== gerarSvg(matriz)) problemas.push('SVG diferente do gerado agora (regenere)')
  const pdf = readFileSync(caminho(ARQUIVOS.pdf))
  if (Buffer.compare(pdf, gerarPdf(matriz)) !== 0) problemas.push('PDF diferente do gerado agora (regenere)')
  if (readFileSync(caminho(ARQUIVOS.leia), 'utf8') !== gerarLeiaMe(matriz)) problemas.push('LEIA-ME.md diferente do gerado agora (regenere)')

  // PDF rasterizado: decodifica e mede o símbolo impresso.
  let pdfRasterizado = false
  const pagina = rasterizarPdf(caminho(ARQUIVOS.pdf))
  if (!pagina) log('aviso - PDF não rasterizado: instale poppler-utils (pdftoppm) ou Ghostscript. O teste npm run test:qr-apresentacao também confere o PDF.')
  else {
    pdfRasterizado = true
    const lidoPdf = decodificar(pagina.rgba, pagina.largura, pagina.altura)
    const mmPorPx = 25.4 / pagina.dpi
    const larguraA4 = pagina.largura * mmPorPx, alturaA4 = pagina.altura * mmPorPx
    // Região do símbolo: entre o subtítulo e a legenda (topo em 718 pt, 289 pt de altura com a margem).
    const faixa = [Math.floor((A4.altura - 718) / 72 * pagina.dpi) - 2, Math.ceil((A4.altura - 718 + 289.4) / 72 * pagina.dpi) + 2]
    const caixa = caixaEscura(pagina.cinza, pagina.largura, pagina.altura, faixa)
    const ladoMm = ((caixa.x1 - caixa.x0 + 1) * mmPorPx), alturaMm = ((caixa.y1 - caixa.y0 + 1) * mmPorPx)
    if (lidoPdf !== QR_APRESENTACAO) problemas.push(`PDF rasterizado decodificado como ${JSON.stringify(lidoPdf)}`)
    if (Math.abs(larguraA4 - 210) > 1 || Math.abs(alturaA4 - 297) > 1) problemas.push(`PDF não é A4 (${larguraA4.toFixed(1)} × ${alturaA4.toFixed(1)} mm)`)
    if (Math.abs(ladoMm - SIMBOLO_MM) > 1 || Math.abs(alturaMm - SIMBOLO_MM) > 1) problemas.push(`símbolo do PDF mede ${ladoMm.toFixed(1)} × ${alturaMm.toFixed(1)} mm (esperado 80 × 80)`)
    if (lidoPdf === QR_APRESENTACAO) log(`ok - PDF rasterizado (${pagina.ferramenta}, ${pagina.dpi} dpi, A4 ${larguraA4.toFixed(0)} × ${alturaA4.toFixed(0)} mm) decodificado: ${lidoPdf}; símbolo ${ladoMm.toFixed(1)} × ${alturaMm.toFixed(1)} mm`)
  }
  return { ok: problemas.length === 0, problemas, pdfRasterizado }
}

export function gerar({ pasta = PASTA, matriz = matrizDoQr(), log = console.log } = {}) {
  mkdirSync(pasta, { recursive: true })
  const conteudos = {
    [ARQUIVOS.svg]: Buffer.from(gerarSvg(matriz), 'utf8'),
    [ARQUIVOS.png]: gerarPng(matriz),
    [ARQUIVOS.pdf]: gerarPdf(matriz),
    [ARQUIVOS.leia]: Buffer.from(gerarLeiaMe(matriz), 'utf8'),
  }
  for (const [nome, dados] of Object.entries(conteudos)) {
    const arquivo = join(pasta, nome)
    if (existsSync(arquivo) && Buffer.compare(readFileSync(arquivo), dados) === 0) { log(`igual - ${nome}`); continue }
    writeFileSync(arquivo, dados); log(`gravado - ${nome}`)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const soConferir = process.argv.includes('--verificar')
  const matriz = matrizDoQr()
  if (!margemLivre(matriz)) throw Error('Matriz sem a margem de 4 módulos.')
  const direto = rasterizarMatriz(matriz)
  if (decodificar(direto.rgba, direto.lado, direto.lado) !== QR_APRESENTACAO) throw Error('A biblioteca de QR não produziu um símbolo legível.')
  console.log(`QR do modo de apresentação: ${QR_APRESENTACAO} (versão 3, ${matriz.length - 2 * MARGEM}×${matriz.length - 2 * MARGEM} módulos, correção ${NIVEL}, margem ${MARGEM})`)
  if (!soConferir) gerar({ matriz })
  const { ok, problemas } = conferir({ matriz })
  if (!ok) {
    console.error(`\nIMPRESSAO/ com problema:\n- ${problemas.join('\n- ')}`)
    if (soConferir) console.error('Regenere com: npm run gerar:qr-apresentacao')
    process.exit(1)
  }
  console.log(`Pasta pronta para imprimir: ${PASTA}`)
}
