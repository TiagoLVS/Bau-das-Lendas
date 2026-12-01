import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { officialArtFiles, exhibitCards } from '../public/card-art.js'

const catalog = JSON.parse(readFileSync('public/lendas-ra.json', 'utf8'))
if (catalog.length !== 60 || new Set(catalog.map(l => l.id)).size !== 60) throw Error('Catálogo oficial inválido.')
for (const id of Object.keys(officialArtFiles)) if (!catalog.some(l => l.id === id)) throw Error(`ID não encontrado: ${id}`)
for (const l of catalog) if (officialArtFiles[l.id]) l.imagem = `/casa/img/cartas/${officialArtFiles[l.id]}`
const manifest = catalog.map(l => {
  const source = l.imagem ? `public${l.imagem}` : ''
  if (source && !existsSync(source)) throw Error(`Imagem ausente: ${source}`)
  // Variante de 320 px (scripts/preparar-imagens.py) para miniaturas; o JPG original segue para telas maiores.
  const small = source ? source.replace(/\.jpg$/, '-320.webp') : ''
  const srcSet = small && existsSync(small) ? `${l.imagem.replace(/\.jpg$/, '-320.webp')} 320w, ${l.imagem} 768w` : ''
  return { id: l.id, numero: l.numero, nome: l.nome, alt: `Carta ilustrada de ${l.nome}`, src: l.imagem,
    srcSet, ...(source ? { source, sourceSha256: createHash('sha256').update(readFileSync(source)).digest('hex'), crop: null } : {}) }
})
for (const extra of exhibitCards) if (!existsSync(`public${extra.imagem}`)) throw Error('Imagem de exposição ausente.')
writeFileSync('public/lendas-ra.json', JSON.stringify(catalog, null, 2) + '\n')
writeFileSync('public/lendas/manifest.json', JSON.stringify(manifest, null, 2) + '\n')
writeFileSync('public/legend-images.js', '// Gerado por scripts/sincronizar-imagens.mjs.\nexport const legendImages = ' + JSON.stringify(manifest, null, 2) + ';\n')
// Reutiliza os dois versos SVG originais, sem redesenhar seus símbolos.
const html = readFileSync('public/casa/cartas.html', 'utf8')
for (const type of ['boitata', 'vitral']) {
  const match = html.match(new RegExp(`<symbol id="costas-${type}"[^>]*>([\\s\\S]*?)</symbol>`))
  if (!match) throw Error(`Verso original ausente: ${type}`)
  writeFileSync(`public/casa/img/verso-${type}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 500">${match[1]}</svg>\n`)
}
const missing = catalog.filter(l => !l.imagem)
writeFileSync('docs/IMAGENS.md', `# Imagens das lendas\n\n${Object.keys(officialArtFiles).length} cartas oficiais com arte e Saci Pererê em exposição (fora dos 60 registros). As artes são usadas inteiras, sem recorte ou distorção; o desenho do verso não representa desbloqueio. Artes ausentes não usam imagem de outra lenda; o caminho esperado de cada uma é public/casa/img/cartas/<arquivo>.jpg, registrado em public/card-art.js.\n\n` +
  `Faltam imagens de ${missing.length} lendas oficiais. Para vincular uma arte: salve-a (2:3, sem recorte) no caminho indicado, registre o arquivo em public/card-art.js e rode python scripts/preparar-imagens.py. Versões alternativas que aguardam escolha estão em docs/CORRECOES-E-VALIDACAO-LOCAL.md.\n\n| Número | ID | Lenda | Caminho esperado |\n| --- | --- | --- | --- |\n` + missing.map(l => `| ${l.numero} | \`${l.id}\` | ${l.nome} | \`public/casa/img/cartas/${l.id}.jpg\` |`).join('\n') + '\n')
console.log(`Imagens vinculadas: ${Object.keys(officialArtFiles).length} oficiais + Saci em exposição. Catálogo: 60 IDs preservados.`)
