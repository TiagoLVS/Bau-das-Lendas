// Correspondências explícitas fornecidas pela usuária. Sem numeração paralela.
export const officialArtFiles = {
  'a-maldicao-de-kayako-saeki': 'kayako.jpg',
  'kisaragi-station': 'kisaragi.jpg',
  'meng-jiangnu': 'meng-jiangnu.jpg',
  kuldhara: 'kuldhara.jpg',
  'tamamo-no-mae': 'tamamo.jpg',
  'loira-do-banheiro': 'loira.jpg',
  kiyohime: 'kiyohime.jpg',
  hachishakusama: 'hachishakusama.jpg',
  // Vinculadas em 30/11/2026 a partir das artes fornecidas (uma por lenda, nome impresso na carta).
  bakunawa: 'bakunawa.jpg',
  boitata: 'boitata.jpg',
  'a-dama-pe-de-cabra': 'dama-pe-de-cabra.jpg',
  'o-flautista-de-hamelin': 'flautista-de-hamelin.jpg',
  licaao: 'licaao.jpg',
  'o-holandes-voador': 'holandes-voador.jpg',
  'ana-jansen': 'ana-jansen.jpg',
  // Escolhidas pela equipe em 30/11/2026 entre versões alternativas.
  'negrinho-do-pastoreio': 'negrinho-do-pastoreio.jpg',
  'barba-azul': 'barba-azul.jpg',
  // Acrescentadas em 10/12/2026 a partir de ~/Imagens/Baú das Lendas (nome impresso na carta).
  'el-hombre-caiman': 'el-hombre-caiman.jpg',
  'a-ilha-das-bonecas': 'ilha-das-bonecas.jpg',
}
export const exhibitCards = [{ id: 'saci-perere', nome: 'Saci Pererê',
  imagem: '/casa/img/cartas/saci.jpg', extra: true }]
export const canonicalCardId = id => id === 'kayako-saeki' ? 'a-maldicao-de-kayako-saeki' : id
export const cardBack = id => ['kuldhara', 'meng-jiangnu', 'kisaragi-station', 'loira-do-banheiro'].includes(id) ? 'vitral' : 'boitata'
