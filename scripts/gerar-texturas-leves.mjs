// Gera as texturas do corredor para o perfil leve da casa (celular): public/casa/img/texturas/*-leve.webp.
// Etapa 15: geradas a partir do DESENHO ORIGINAL (o mesmo procedimento de public/casa/js/texturas.js que
// scripts/gerar-jardim-estatico.mjs usa para as texturas do computador), não recomprimindo os WebP prontos.
//  - Resolução reduzida (FATOR, padrão 0.5 por lado = 1/4 dos pixels a decodificar e guardar). O CSS do
//    perfil leve exibe cada textura no MESMO tamanho da original (background-size em estilo.css), então o
//    desenho e a repetição continuam iguais; só a densidade de pixels muda.
//  - A claridade do filtro do #palco do computador (brilho 1,3 e contraste 1,05), que não existe no perfil
//    leve, é aplicada aqui, uma vez.
// As texturas do computador (chao.webp, lambri.webp, estampa-*.webp) não são tocadas.
// Uso: node scripts/gerar-texturas-leves.mjs [--fator 0.5] [--saida public/casa/img/texturas]
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const arg = (nome, padrao) => { const i = process.argv.indexOf(nome); return i > 0 ? process.argv[i + 1] : padrao }
const FATOR = Number(arg('--fator', '0.5'))
const SAIDA = arg('--saida', 'public/casa/img/texturas')
const BRILHO = 1.3, CONTRASTE = 1.05, QUALIDADE = 0.82        // = #palco em estilo.css
export const ESTAMPAS = ['saguao', 'brasil', 'japao', 'china', 'india', 'filipinas']
mkdirSync(SAIDA, { recursive: true })

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
await page.setContent('<!doctype html><meta charset="utf-8"><body></body>')
await page.addScriptTag({ content: readFileSync('public/casa/js/texturas.js', 'utf8') })
const lista = await page.evaluate(([fator, brilho, contraste, qualidade, estampas]) => {
  const P = window.Bau.texturas.procedural
  const fontes = [['chao', P.chao('canvas')], ['lambri', P.lambri('canvas')], ...estampas.map(z => [`estampa-${z}`, P.estampa(z, 'canvas')])]
  return fontes.map(([nome, origem]) => {
    const c = document.createElement('canvas')
    c.width = Math.round(origem.width * fator); c.height = Math.round(origem.height * fator)
    const ctx = c.getContext('2d')
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
    ctx.filter = `brightness(${brilho}) contrast(${contraste})`
    ctx.drawImage(origem, 0, 0, c.width, c.height)
    return { nome, w: c.width, h: c.height, de: [origem.width, origem.height], data: c.toDataURL('image/webp', qualidade) }
  })
}, [FATOR, BRILHO, CONTRASTE, QUALIDADE, ESTAMPAS])
await browser.close()
let total = 0
for (const t of lista) {
  const bytes = Buffer.from(t.data.split(',')[1], 'base64')
  writeFileSync(join(SAIDA, `${t.nome}-leve.webp`), bytes)
  total += bytes.length
  console.log(`${t.nome}-leve.webp  ${t.w}×${t.h} (desenho ${t.de.join('×')})  ${(bytes.length / 1024).toFixed(1)} kB  ${(t.w * t.h * 4 / 1e6).toFixed(1)} MB decodificada`)
}
console.log(`${lista.length} texturas leves (fator ${FATOR}, ${(total / 1024).toFixed(1)} kB) em ${SAIDA}/`)
