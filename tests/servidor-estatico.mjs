// Servidor estático que se comporta como o GitHub Pages para uma pasta publicada numa subpasta (etapa 11):
//  - só serve dentro da base (padrão /Bau-das-Lendas/); fora dela, 404;
//  - "<base>" sem a barra final → 301 para "<base>/"; pasta → index.html dela (ou 404);
//  - arquivo inexistente → 404 de verdade, em texto: NUNCA devolve o index.html no lugar (um fallback
//    assim esconderia recursos quebrados, e o Pages não faz isso);
//  - tipos MIME de arquivos estáticos; nenhum cabeçalho de segurança (o Pages não envia os do preview).
// Uso direto: node tests/servidor-estatico.mjs [pasta=dist-pages] [porta=5190] [base=/Bau-das-Lendas/]
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm',
}

export function servirEstatico({ pasta = 'dist-pages', porta = 5190, base = '/Bau-das-Lendas/' } = {}) {
  const raiz = resolve(pasta)
  const registro = []                               // { url, status, tipo }
  const nao = (res, req, status, texto) => {
    registro.push({ url: req.url, status, tipo: 'text/plain' })
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(texto)
  }
  const servidor = createServer((req, res) => {
    const url = new URL(req.url, 'http://local')
    let caminho
    try { caminho = decodeURIComponent(url.pathname) } catch { return nao(res, req, 400, 'URL inválida') }
    if (caminho === base.replace(/\/$/, '')) {
      registro.push({ url: req.url, status: 301, tipo: '' })
      res.writeHead(301, { Location: base + url.search }); return res.end()
    }
    if (!caminho.startsWith(base)) return nao(res, req, 404, `404: fora de ${base}`)
    let arquivo = normalize(join(raiz, caminho.slice(base.length)))
    if (arquivo !== raiz && !arquivo.startsWith(raiz + sep)) return nao(res, req, 404, '404')
    if (existsSync(arquivo) && statSync(arquivo).isDirectory()) {
      if (!caminho.endsWith('/')) { registro.push({ url: req.url, status: 301, tipo: '' }); res.writeHead(301, { Location: caminho + '/' + url.search }); return res.end() }
      arquivo = join(arquivo, 'index.html')
    }
    if (!existsSync(arquivo) || !statSync(arquivo).isFile()) return nao(res, req, 404, '404: arquivo não encontrado')
    const tipo = TIPOS[extname(arquivo).toLowerCase()] || 'application/octet-stream'
    registro.push({ url: req.url, status: 200, tipo })
    res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-store' })
    createReadStream(arquivo).pipe(res)
  })
  return new Promise((ok, falha) => {
    servidor.once('error', falha)
    servidor.listen(porta, 'localhost', () => ok({ registro, origem: `http://localhost:${porta}`, base, fechar: () => new Promise(r => servidor.close(r)) }))
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [pasta = 'dist-pages', porta = '5190', base = '/Bau-das-Lendas/'] = process.argv.slice(2)
  const s = await servirEstatico({ pasta, porta: Number(porta), base })
  console.log(`Servindo ${pasta}/ em ${s.origem}${base} (como o GitHub Pages: sem fallback; Ctrl+C encerra)`)
}
