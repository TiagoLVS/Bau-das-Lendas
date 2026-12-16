
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

// Porta da API FastAPI local (uvicorn). O site continua em localhost:5175 (origem de cookies e CSRF).
//
// Este proxy é o de ENTRADA no uso local: descarta os cabeçalhos de encaminhamento que o cliente
// mandou (ele poderia escolher o próprio "IP") e grava X-Forwarded-For com o endereço real da
// conexão. A API só lê esse valor se TRUSTED_PROXIES incluir este proxy (padrão: não inclui, e o
// limite por IP usa o endereço da conexão: 127.0.0.1/::1). Ver docs/SEGURANCA.md, "Origem do IP".
const CABECALHOS_DE_ENCAMINHAMENTO = ['forwarded', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto',
  'x-forwarded-port', 'x-forwarded-prefix', 'x-real-ip', 'x-client-ip', 'x-cluster-client-ip', 'true-client-ip',
  'cf-connecting-ip', 'fastly-client-ip', 'forwarded-for', 'x-originating-ip']
const api = {
  target: `http://127.0.0.1:${process.env.BAU_API_PORT || 8000}`,
  changeOrigin: false,
  configure(proxy: { on(evento: 'proxyReq', fn: (proxyReq: { removeHeader(n: string): void; setHeader(n: string, v: string): void },
    req: { socket: { remoteAddress?: string } }) => void): void }) {
    proxy.on('proxyReq', (proxyReq, req) => {
      for (const nome of CABECALHOS_DE_ENCAMINHAMENTO) proxyReq.removeHeader(nome)
      if (req.socket.remoteAddress) proxyReq.setHeader('X-Forwarded-For', req.socket.remoteAddress)
    })
  },
}

// ---------------------------------------------------------------- cabeçalhos das páginas
// Quem serve HTML e arquivos estáticos no uso local é o Vite (preview = build; server = dev).
// A API tem os próprios cabeçalhos (backend/app/main.py). Na hospedagem pública, configure os
// MESMOS valores no servidor web/proxy (ver docs/SEGURANCA.md): este arquivo não vale lá.
//
// O único script inline do site é o importmap da câmera (public/ra.html): liberado pelo hash,
// recalculado a cada início. Estilos inline (atributos style= da casa/React e o <style> da câmera)
// exigem 'unsafe-inline' em style-src. Fontes: locais (public/fontes/), nenhuma origem externa.
// A câmera do modo de apresentação (apresentacao/estatico/ra-apresentacao.html) usa o mesmo importmap.
const PAGINAS_COM_IMPORTMAP = ['public/ra.html', 'apresentacao/estatico/ra-apresentacao.html']
const hashesImportmap = [...new Set(PAGINAS_COM_IMPORTMAP.map(arquivo => {
  const importmap = /<script type="importmap">([\s\S]*?)<\/script>/.exec(readFileSync(arquivo, 'utf8'))?.[1] ?? ''
  return `'sha256-${createHash('sha256').update(importmap).digest('base64')}'`
}))].join(' ')
export const CSP = [
  "default-src 'self'",
  `script-src 'self' ${hashesImportmap}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",                 // fontes hospedadas em public/fontes/ (sem Google Fonts)
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "frame-src 'self'",           // a casa é um iframe da própria origem
  "frame-ancestors 'self'",     // o site não pode ser embutido por outras origens
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')
const CABECALHOS = {
  'X-Frame-Options': 'SAMEORIGIN',     // compatível com o iframe da casa (mesma origem)
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // Câmera e sensores de movimento só da própria origem; microfone e o resto, desligados.
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(self), gyroscope=(self), magnetometer=(self)',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

// ---------------------------------------------------------------- modo de apresentação
// Build próprio e explícito: `vite build --mode apresentacao` → dist-apresentacao/ (npm run apresentar).
// - src/: import.meta.env.MODE vira o texto 'apresentacao' (src/modo.ts) e os ramos somem do build normal.
// - public/: o Vite só COPIA os arquivos estáticos, sem substituir variáveis. Por isso este plugin grava,
//   DEPOIS da cópia, dist-apresentacao/modo.js com APRESENTACAO = true e acrescenta a câmera da
//   apresentação (apresentacao/estatico/). O build normal não recebe nenhum dos dois.
// - preview: sem proxy para a API; qualquer /api responde 404 (a apresentação não usa conta nem banco).
// Conferido por tests/apresentacao.test.mjs (os dois builds) e tests/apresentacao-browser.mjs.
export const MODO_APRESENTACAO = 'apresentacao'
export const PASTA_APRESENTACAO = 'dist-apresentacao'
export const PORTA_APRESENTACAO = Number(process.env.BAU_APRESENTACAO_PORTA || 5176)
const MODO_JS_APRESENTACAO = `// Gerado pelo build da apresentação (vite.config.ts). Ver public/modo.js.
export const APRESENTACAO = true;
`
function montarApresentacao(): Plugin {
  let saida = ''
  return {
    name: 'bau-apresentacao-build',
    apply: 'build',
    enforce: 'post',
    configResolved(config) { saida = resolve(config.root, config.build.outDir) },
    transformIndexHtml(html) {
      return html.replace('<title>Baú das Lendas</title>', '<title>Baú das Lendas · Modo de apresentação</title>')
    },
    writeBundle() {
      writeFileSync(join(saida, 'modo.js'), MODO_JS_APRESENTACAO)
      cpSync('apresentacao/estatico', saida, { recursive: true })
    },
  }
}
// ---------------------------------------------------------------- versão do build (etapa 15)
// Grava <saída>/versao.json: commit, se havia alterações não commitadas no momento do build, data e modo.
// A Ajuda da casa mostra esses dados (pedido só quando a Ajuda abre), para conferir no aparelho QUAL
// versão está sendo servida. No GitHub Actions o checkout é limpo: o commit é exatamente o publicado.
function git(...args: string[]) {
  try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return '' }
}
function versaoDoBuild(modo: string): Plugin {
  let saida = ''
  return {
    name: 'bau-versao-do-build',
    apply: 'build',
    configResolved(config) { saida = resolve(config.root, config.build.outDir) },
    writeBundle() {
      const commit = process.env.GITHUB_SHA || git('rev-parse', 'HEAD')
      const versao = {
        commit: commit ? commit.slice(0, 12) : 'desconhecido',
        alteracoesLocais: process.env.GITHUB_SHA ? false : git('status', '--porcelain', '--untracked-files=no') !== '',
        gerado: new Date().toISOString(),
        modo,
      }
      writeFileSync(join(saida, 'versao.json'), JSON.stringify(versao, null, 2) + '\n')
    },
  }
}
function semApiNaApresentacao(): Plugin {
  return {
    name: 'bau-apresentacao-sem-api',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!/^\/api(\/|$|\?)/.test(req.url || '')) return next()
        res.statusCode = 404
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        res.end('{"detail":"O modo de apresentação não usa a API."}')
      })
    },
  }
}

export default defineConfig(({ mode, command, isPreview }) => {
  const apresentacao = mode === MODO_APRESENTACAO
  if (apresentacao && command === 'serve' && !isPreview) {
    throw new Error('O modo de apresentação não roda no servidor de desenvolvimento. Use: npm run apresentar')
  }
  return {
  plugins: apresentacao ? [react(), montarApresentacao(), semApiNaApresentacao(), versaoDoBuild(mode)] : [react(), versaoDoBuild(mode)],
  ...(apresentacao ? { build: { outDir: PASTA_APRESENTACAO } } : {}),
  // Dependências de módulos carregados sob demanda (Portais, Grimório, casa 3D) entram na
  // pré-otimização inicial; sem isso o Vite as descobre tarde e pode duplicar o React no dev.
  optimizeDeps: {
    entries: ['index.html'],
    include: ['react', 'react-dom', 'react-dom/client', 'qrcode.react', '@gullabs/react-flipbook', 'three'],
  },

  // Desenvolvimento: só neste computador (localhost). Para testar no celular por rede local ou
  // túnel HTTPS, rode com BAU_DEV_EXPOR=1 (escuta em todas as interfaces e aceita outro Host).
  server: {
    port: 5175,
    host: process.env.BAU_DEV_EXPOR === '1' ? true : 'localhost',
    allowedHosts: process.env.BAU_DEV_EXPOR === '1' ? true : undefined,
    strictPort: true,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/backend/**', '**/.demo-account.local.json'] },
    proxy: { '^/api/': api },
    // Sem CSP no desenvolvimento: o Vite injeta scripts inline de recarga (HMR).
    headers: CABECALHOS,
  },
  // Uso local da versão compilada (npm start): mesma origem do desenvolvimento, para
  // ALLOWED_ORIGINS, cookies e CSRF continuarem válidos. Porta ocupada = erro, nunca outra porta.
  // Apresentação: outra porta (padrão 5176) e nenhum proxy para a API. Escuta só em localhost.
  // Celular por HTTPS: um proxy HTTPS NESTE computador encaminha para http://localhost:5176 e o nome
  // dele é liberado em BAU_APRESENTACAO_HOSTS (ex.: bau.exemplo.com); ver docs/MODO-APRESENTACAO.md.
  preview: apresentacao ? {
    host: 'localhost',
    port: PORTA_APRESENTACAO,
    strictPort: true,
    allowedHosts: (process.env.BAU_APRESENTACAO_HOSTS || '').split(',').map(h => h.trim()).filter(Boolean),
    headers: { ...CABECALHOS, 'Content-Security-Policy': CSP },
  } : {
    host: 'localhost',
    port: 5175,
    strictPort: true,
    proxy: { '^/api/': api },
    headers: { ...CABECALHOS, 'Content-Security-Policy': CSP },
  },
  }
})
