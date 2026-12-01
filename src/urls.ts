// Endereços públicos usados nos QR Codes. Mantidos fora de Portais.tsx para que o
// gerador de QR só seja carregado quando a área de QR for aberta.
// Em desenvolvimento, VITE_PUBLIC_URL pode apontar para um túnel HTTPS (somente URL pública,
// nunca credenciais). Em produção, usa a própria origem.
const configurada = (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.trim()

export const BASE_PUBLICA = (configurada || window.location.origin).replace(/\/+$/, '')

// QR do baú: um por conta. O código (gerado pelo servidor, opaco) vai depois do "#", então não
// é enviado ao servidor quando o celular abre o link. Ler o QR não basta: abrir o baú exige
// também a sessão da mesma conta (o servidor confere o código no sorteio).
export const urlQrDaConta = (codigo: string) => `${BASE_PUBLICA}/ra.html#bau=${encodeURIComponent(codigo)}`
// QR de teste: igual para todos; a câmera confirma a leitura e nunca abre o baú.
export const URL_QR_TESTE = `${BASE_PUBLICA}/ra.html#teste-leitura`

// Navegação interna sempre relativa: mantém cookies e sessão na mesma origem.
export const CAMINHO_RA = '/ra.html'
