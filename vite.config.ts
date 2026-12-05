
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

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
const importmap = /<script type="importmap">([\s\S]*?)<\/script>/.exec(readFileSync('public/ra.html', 'utf8'))?.[1] ?? ''
const hashImportmap = `'sha256-${createHash('sha256').update(importmap).digest('base64')}'`
export const CSP = [
  "default-src 'self'",
  `script-src 'self' ${hashImportmap}`,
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

export default defineConfig({
  plugins: [react()],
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
  preview: {
    host: 'localhost',
    port: 5175,
    strictPort: true,
    proxy: { '^/api/': api },
    headers: { ...CABECALHOS, 'Content-Security-Policy': CSP },
  },
})
