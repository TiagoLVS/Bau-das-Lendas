import { api } from '../../api.js'
import { APRESENTACAO } from '../../modo.js'

// Estado transitório em memória. Nenhuma carta é lida ou gravada no localStorage.
// Modo de apresentação (build próprio, ../../modo.js): a coleção é a da aba, guardada pela página
// principal; a casa só a recebe por mensagem (nenhuma consulta a /api, nem com cookie de sessão).
export class OfficialCollection extends EventTarget {
  constructor(request = api) { super(); this.request = request; this.cards = new Map(); this.user = null; this.error = ''; this.version = 0 }
  has(id) { return this.cards.has(id) }
  async refresh() {
    if (APRESENTACAO) { pedirColecaoDaApresentacao(); return }
    const version = ++this.version
    this.cards = new Map(); this.user = null; this.error = ''
    this.dispatchEvent(new Event('change'))
    try {
      const user = await this.request('/auth/me')
      const album = await this.request('/album')
      const verified = await this.request('/auth/me')
      if (version !== this.version) return
      if (verified.id !== user.id) throw Error('A conta mudou. Atualize a coleção.')
      this.user = user
      this.cards = new Map(album.positions.filter(p => p.unlocked && p.legend).map(p => [p.legend.id, p.legend]))
    } catch (error) {
      if (version !== this.version) return
      this.error = error.status === 401 ? 'Entre na sua conta para consultar a coleção.' : error.message
    }
    this.dispatchEvent(new Event('change'))
  }
  // Apresentação: coleção enviada pela página principal (substitui a anterior, inclusive no reinício).
  definir(cartas) {
    this.version++; this.user = null; this.error = ''
    this.cards = new Map(cartas.filter(c => c && typeof c.id === 'string').map(c => [c.id, c]))
    this.dispatchEvent(new Event('change'))
  }
}
export const collection = new OfficialCollection()

function pedirColecaoDaApresentacao() {
  if (window.parent !== window) window.parent.postMessage({ bau: true, tipo: 'pedir-colecao' }, location.origin)
}

if (typeof window !== 'undefined') {
  window.Bau = window.Bau || {}; window.Bau.colecao = collection
  if (APRESENTACAO) {
    window.addEventListener('message', event => {
      if (event.origin !== location.origin || event.source !== window.parent || window.parent === window) return
      if (event.data?.bau !== true || event.data.tipo !== 'colecao' || !Array.isArray(event.data.cartas)) return
      collection.definir(event.data.cartas)
    })
    pedirColecaoDaApresentacao()
  } else {
    window.addEventListener('focus', () => collection.refresh())
    window.addEventListener('pageshow', () => collection.refresh())
    document.addEventListener('visibilitychange', () => { if (!document.hidden) collection.refresh() })
    window.addEventListener('bau-auth-change', () => collection.refresh())
    collection.refresh()
  }
}
