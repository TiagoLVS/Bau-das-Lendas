import { readFileSync, writeFileSync } from 'node:fs'
import { gerarSqlCatalogo, validarCatalogo } from './catalogo-sql.mjs'

const catalogo = JSON.parse(
  readFileSync('public/lendas-ra.json', 'utf8')
)

validarCatalogo(catalogo)

const codigo = `// Gerado automaticamente. Edite public/lendas-ra.json.
export type Fonte = { titulo: string; url?: string; nota?: string }

export type Lenda = {
  id: string
  numero: number
  nome: string
  subtitulo: string
  origem: string
  pais: string
  historia: string
  ameaca: number | null
  encontro: number | null
  notaEncontro: string
  categoria: string
  imagem: string
  provisoria?: boolean
  fontes?: Fonte[]
}

export const lendas: Lenda[] = ${JSON.stringify(catalogo, null, 2)}
`

writeFileSync('src/data/lendas.ts', codigo, 'utf8')
// Mesmo JSON, expandido em SQL para o pgAdmin (database/README.md).
writeFileSync('database/02_catalogo.sql', gerarSqlCatalogo(catalogo), 'utf8')

console.log(`Catálogo sincronizado: ${catalogo.length} lendas (TypeScript e database/02_catalogo.sql).`)
