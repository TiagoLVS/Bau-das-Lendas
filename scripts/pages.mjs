// Build da apresentação para o GitHub Pages (etapa 11): npm run build:pages
//  - mesmo build da apresentação (vite build --mode apresentacao: modo.js com APRESENTACAO = true e a
//    câmera de apresentacao/estatico/), com outra BASE (padrão /Bau-das-Lendas/) e outra pasta de saída
//    (dist-pages/). O dist-apresentacao/ do `npm run apresentar` (base "/") nunca recebe o prefixo.
//  - depois do build, confere o artefato (verificarArtefato): index.html na raiz, câmera da apresentação,
//    toda referência que o navegador resolve direto (HTML, CSS, importmap, import/import()) existindo no
//    artefato e dentro da base, e nada de backend, testes, segredos ou mapas de código.
// Variáveis: BAU_PAGES_BASE (padrão /Bau-das-Lendas/), BAU_PAGES_SAIDA (padrão dist-pages).
// Só verificar um artefato já gerado: node scripts/pages.mjs --verificar [pasta] [base]
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const BASE_PADRAO = '/Bau-das-Lendas/'
export const SAIDA_PADRAO = 'dist-pages'

function arquivos(pasta) {
  const lista = []
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome)
    if (statSync(caminho).isDirectory()) lista.push(...arquivos(caminho)); else lista.push(caminho)
  }
  return lista
}

// Referências que o navegador resolve sem passar pelo código (o que não existir dá 404 no Pages).
function referencias(texto, tipo) {
  const refs = []
  const add = (url, origem) => { if (url) refs.push({ url: url.trim(), origem }) }
  if (tipo === '.html') {
    for (const m of texto.matchAll(/\s(?:href|src)\s*=\s*"([^"]*)"/g)) add(m[1], 'atributo')
    for (const m of texto.matchAll(/content="\d+;\s*url=([^"]*)"/gi)) add(m[1], 'refresh')
    const mapa = /<script type="importmap">([\s\S]*?)<\/script>/.exec(texto)
    if (mapa) for (const url of Object.values(JSON.parse(mapa[1]).imports || {})) add(url, 'importmap')
    for (const m of texto.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) refs.push(...referencias(m[1], '.js'))
  }
  if (tipo === '.css') for (const m of texto.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) add(m[1], 'url()')
  if (tipo === '.js') {
    for (const m of texto.matchAll(/(?:^|[\s;}])import\s*(?:[\w*{}\s,$]+from\s*)?['"]([^'"]+)['"]/g)) add(m[1], 'import')
    for (const m of texto.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) add(m[1], 'import()')
    for (const m of texto.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) add(m[1], 'import')
  }
  return refs
}

export function verificarArtefato(pasta = SAIDA_PADRAO, base = BASE_PADRAO) {
  const problemas = []
  const exige = (cond, msg) => { if (!cond) problemas.push(msg) }
  exige(/^\/(?:[\w.-]+\/)*$/.test(base), `base inválida: ${base}`)
  exige(existsSync(join(pasta, 'index.html')), 'index.html não está na raiz do artefato')
  const nomeBase = base.split('/').filter(Boolean).at(-1)
  if (nomeBase) exige(!existsSync(join(pasta, nomeBase)), `pasta "${nomeBase}/" duplicada dentro do artefato`)
  exige(/APRESENTACAO = true/.test(readFileSync(join(pasta, 'modo.js'), 'utf8')), 'modo.js não é o da apresentação')
  for (const f of ['ra-apresentacao.html', 'ra-apresentacao.js', 'casa/index.html', 'lendas-ra.json', 'raridades.json', 'modelos/bau.glb', 'vendor/jsQR.js', 'vendor/three.module.min.js'])
    exige(existsSync(join(pasta, f)), `falta ${f}`)
  const todos = arquivos(pasta)
  for (const f of todos) {
    const r = relative(pasta, f).split('\\').join('/')
    exige(!/(^|\/)(backend|tests|\.git|node_modules|\.venv)(\/|$)|\.env($|\.)|\.map$|\.(zip|py|sql|pem|key)$/.test(r), `arquivo indevido no artefato: ${r}`)
  }
  let conferidas = 0
  for (const f of todos) {
    const tipo = extname(f)
    if (!['.html', '.css', '.js'].includes(tipo)) continue
    const r = relative(pasta, f).split('\\').join('/')
    const urlDoArquivo = new URL(base + r, 'https://pages.invalid')
    for (const { url, origem } of referencias(readFileSync(f, 'utf8'), tipo)) {
      if (!url || /^(#|%23|data:|blob:|mailto:|javascript:|https?:|\/\/)/i.test(url)) continue   // %23 = "#" (SVG embutido)
      if (tipo === '.js' && !/^[./]/.test(url)) continue                       // especificador nu (importmap: three)
      if (/^three\/addons\//.test(url)) continue
      const alvo = new URL(url, urlDoArquivo)
      conferidas++
      if (!alvo.pathname.startsWith(base)) { problemas.push(`${r}: ${origem} "${url}" sai da base ${base}`); continue }
      let destino = decodeURIComponent(alvo.pathname.slice(base.length))
      if (origem === 'importmap' && url.endsWith('/')) {                       // prefixo de pasta (three/addons/)
        if (!existsSync(join(pasta, destino)) || !statSync(join(pasta, destino)).isDirectory()) problemas.push(`${r}: importmap "${url}" → pasta inexistente`)
        continue
      }
      if (destino === '' || destino.endsWith('/')) destino += 'index.html'
      if (!existsSync(join(pasta, destino))) problemas.push(`${r}: ${origem} "${url}" → ${alvo.pathname} não existe no artefato`)
    }
  }
  return { problemas, conferidas, arquivos: todos.length }
}

function rodar(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: 'inherit' })
  if (r.status !== 0) { console.error(`falhou: ${cmd} ${args.join(' ')}`); process.exit(r.status || 1) }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
  process.chdir(raiz)
  const soVerificar = process.argv[2] === '--verificar'
  const pasta = (soVerificar && process.argv[3]) || process.env.BAU_PAGES_SAIDA || SAIDA_PADRAO
  const base = (soVerificar && process.argv[4]) || process.env.BAU_PAGES_BASE || BASE_PADRAO
  if (!soVerificar) {
    if (!/^\/(?:[\w.-]+\/)*$/.test(base)) { console.error(`BAU_PAGES_BASE precisa começar e terminar com "/": ${base}`); process.exit(1) }
    rodar(process.execPath, ['node_modules/typescript/bin/tsc'])
    rodar(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'apresentacao', '--base', base, '--outDir', pasta, '--emptyOutDir'])
  }
  const { problemas, conferidas, arquivos: total } = verificarArtefato(pasta, base)
  if (problemas.length) {
    console.error(`\nArtefato do Pages com problemas (${pasta}, base ${base}):\n - ${problemas.join('\n - ')}`)
    process.exit(1)
  }
  console.log(`\nArtefato do Pages pronto: ${pasta}/ (base ${base}); ${total} arquivos; ${conferidas} referências conferidas, todas dentro da base e existentes.`)
}
