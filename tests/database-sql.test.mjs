import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gerarSqlCatalogo } from '../scripts/catalogo-sql.mjs'

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8')

test('02_catalogo.sql corresponde exatamente ao JSON oficial', async () => {
  const catalog = JSON.parse(await read('public/lendas-ra.json'))
  assert.equal(await read('database/02_catalogo.sql'), gerarSqlCatalogo(catalog),
    'Rode node scripts/sincronizar-catalogo.mjs para regenerar o SQL.')
})

test('arquivos SQL usam apenas SQL do PostgreSQL executável no Query Tool', async () => {
  for (const file of ['00_criar_banco.sql', '00_criar_usuario.sql', '01_estrutura.sql', '02_catalogo.sql', '03_validacao.sql', '04_contas_privacidade.sql']) {
    const sql = await read(`database/${file}`)
    const code = sql.split('\n').filter(line => !line.trim().startsWith('--')).join('\n')
    assert.doesNotMatch(code, /^\s*\\[a-z]/m, `${file}: comando de psql`)
    assert.doesNotMatch(code, /\bCOPY\b|\bpg_read_file\b|\blo_import\b/i, `${file}: depende de arquivo no servidor`)
    assert.doesNotMatch(code, /\bDROP\s+(DATABASE|SCHEMA|TABLE)\b|\bTRUNCATE\b/i, `${file}: comando destrutivo`)
  }
  const create = (await read('database/00_criar_banco.sql')).split('\n').filter(l => !l.trim().startsWith('--')).join('\n')
  assert.doesNotMatch(create, /\bBEGIN\b|\bDO\b|\bCOMMIT\b/i, 'CREATE DATABASE deve ficar fora de transação')
  assert.match(await read('database/00_criar_usuario.sql'), /TROQUE_POR_UMA_SENHA_FORTE/, 'sem senha fixa real')
})

test('catálogo SQL tem 60 lendas, IDs únicos e preserva atributos do JSON', async () => {
  const catalog = JSON.parse(await read('public/lendas-ra.json'))
  const sql = await read('database/02_catalogo.sql')
  const rows = sql.match(/^ {4}\('/gm) ?? []
  assert.equal(rows.length, 60)
  for (const legend of catalog) {
    assert.ok(sql.includes(`('${legend.id.replaceAll("'", "''")}', ${legend.numero}, `), legend.id)
  }
})
