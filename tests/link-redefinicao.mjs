// Link de "esqueci minha senha" no e-mail da caixa local: <PUBLIC_ORIGIN>/?redefinir#token=<43 caracteres>.
// A origem esperada é a do site de teste (BAU_TEST_ORIGIN) e precisa ser IGUAL à PUBLIC_ORIGIN da API de
// teste: o servidor monta o link com a origem configurada, nunca com Host ou cabeçalhos do cliente.
// Devolve { link, token } ou lança um erro que explica o que divergiu.
export function linkDeRedefinicao(mensagem, origemEsperada) {
  const esperada = new URL(origemEsperada).origin
  const candidatos = String(mensagem).split(/\r?\n/).map(l => l.trim()).filter(l => /^https?:\/\/\S+#token=/.test(l))
  if (candidatos.length !== 1) throw Error(`esperado um link de redefinição no e-mail, encontrados ${candidatos.length}`)
  const link = candidatos[0]
  const url = new URL(link)
  if (url.origin !== esperada) {
    throw Error(`link com a origem ${url.origin}, esperada ${esperada} (BAU_TEST_ORIGIN). Configure PUBLIC_ORIGIN da API de teste com a mesma origem do site de teste.`)
  }
  if (url.username || url.password) throw Error('link com credenciais na URL')
  if (url.pathname !== '/' || url.search !== '?redefinir') throw Error(`caminho inesperado: ${url.pathname}${url.search}`)
  const token = /^#token=([A-Za-z0-9_-]{43})$/.exec(url.hash)?.[1]
  if (!token) throw Error('token ausente ou em formato inesperado no fragmento')
  return { link, token }
}
