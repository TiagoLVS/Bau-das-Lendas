
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Porta da API FastAPI local (uvicorn). O site continua em localhost:5175 (origem de cookies e CSRF).
const api = { target: `http://127.0.0.1:${process.env.BAU_API_PORT || 8000}`, changeOrigin: false }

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
  },
  // Uso local da versão compilada (npm start): mesma origem do desenvolvimento, para
  // ALLOWED_ORIGINS, cookies e CSRF continuarem válidos. Porta ocupada = erro, nunca outra porta.
  preview: {
    host: 'localhost',
    port: 5175,
    strictPort: true,
    proxy: { '^/api/': api },
  },
})
