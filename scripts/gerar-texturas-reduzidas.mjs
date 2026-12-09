// Gera variantes de textura do corredor com resolução reduzida, a partir do DESENHO ORIGINAL (o mesmo
// procedimento de public/casa/js/texturas.js que scripts/gerar-jardim-estatico.mjs usa para as texturas
// originais), sem recomprimir os WebP prontos. As originais não são tocadas.
//
// Etapa 16 (computador): só o CHÃO usa a variante — `chao-meia.webp`, metade da resolução por lado
// (1440 × 2048 → 720 × 1024: 1/4 dos pixels a decodificar e guardar). Ele aparece quase sempre em escorço;
// comparado em 1920 × 1080 e 1366 × 768, a 50% fica igual ao original. As estampas e o lambri, vistos de
// perto, perdiam o grão do papel já a 75% e continuam nas originais. O CSS exibe o chão no mesmo tamanho
// (`.chao-pedaco { background-size: 1440px 2048px }`), então o desenho e a repetição não mudam.
// (Etapas 14–15: o antigo perfil leve do celular usava todas a 50% e mais claras; a casa saiu do celular.)
//
// Uso: node scripts/gerar-texturas-reduzidas.mjs
//   [--fator 0.5] [--sufixo -meia] [--texturas chao] [--saida public/casa/img/texturas]
//   --texturas aceita uma lista separada por vírgula: chao, lambri, estampa-<ala> (para comparar variantes)
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const arg = (nome, padrao) => { const i = process.argv.indexOf(nome); return i > 0 ? process.argv[i + 1] : padrao }
const FATOR = Number(arg('--fator', '0.5'))
const SUFIXO = arg('--sufixo', '-meia')
const SAIDA = arg('--saida', 'public/casa/img/texturas')
const PEDIDAS = arg('--texturas', 'chao').split(',').map(t => t.trim()).filter(Boolean)
const QUALIDADE = 0.82
mkdirSync(SAIDA, { recursive: true })

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
await page.setContent('<!doctype html><meta charset="utf-8"><body></body>')
await page.addScriptTag({ content: readFileSync('public/casa/js/texturas.js', 'utf8') })
const lista = await page.evaluate(([fator, qualidade, pedidas]) => {
  const P = window.Bau.texturas.procedural
  const desenho = nome => nome === 'chao' ? P.chao('canvas') : nome === 'lambri' ? P.lambri('canvas') : P.estampa(nome.replace(/^estampa-/, ''), 'canvas')
  return pedidas.map(nome => {
    const origem = desenho(nome)
    const c = document.createElement('canvas')
    c.width = Math.round(origem.width * fator); c.height = Math.round(origem.height * fator)
    const ctx = c.getContext('2d')
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(origem, 0, 0, c.width, c.height)
    return { nome, w: c.width, h: c.height, de: [origem.width, origem.height], data: c.toDataURL('image/webp', qualidade) }
  })
}, [FATOR, QUALIDADE, PEDIDAS])
await browser.close()
for (const t of lista) {
  const bytes = Buffer.from(t.data.split(',')[1], 'base64')
  writeFileSync(join(SAIDA, `${t.nome}${SUFIXO}.webp`), bytes)
  console.log(`${t.nome}${SUFIXO}.webp  ${t.w}×${t.h} (desenho ${t.de.join('×')})  ${(bytes.length / 1024).toFixed(1)} kB  ${(t.w * t.h * 4 / 1e6).toFixed(1)} MB decodificada`)
}
