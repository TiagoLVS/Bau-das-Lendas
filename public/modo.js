// Modo do site para os arquivos estáticos de public/ (casa, câmera), que o Vite apenas COPIA, sem
// substituir variáveis de build. Decidido na compilação, nunca por endereço (?demo=1), armazenamento
// do navegador ou cabeçalho:
//  - este arquivo (false) vale para o site normal (npm run build / npm start) e o desenvolvimento;
//  - o build da apresentação (npm run build:apresentacao) grava em dist-apresentacao/modo.js a
//    versão com `true` (plugin em vite.config.ts; conferido por tests/apresentacao.test.mjs).
export const APRESENTACAO = false;
