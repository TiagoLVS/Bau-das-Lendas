// Carta de DUAS faces (etapa 13), a mesma no Álbum (src/Album.tsx) e na câmera (public/ra-leitor.js):
//  - frente: a arte oficial inteira, em 2:3, como a própria carta (sem moldura ou janela em volta).
//    Sem arte (ou se a imagem falhar): carta 2:3 com o nome legível e "Ilustração pendente/indisponível";
//  - verso: o mesmo retângulo, com nome, origem, o RESUMO do relato (public/resumos-cartas.js),
//    ameaça/encontro e, se houver, as fontes num controle discreto "Fontes".
// A carta só vira quando alguém chama virar(): os ouvintes de toque/clique ficam com quem a usa
// (public/toque-carta.js), para não haver dois controles de virada na mesma carta. A face escondida
// fica `inert` e aria-hidden (nenhum link invisível no Tab). Estilos: public/carta-duas-faces.css.
import { legendImages } from './legend-images.js'
import { resumos } from './resumos-cartas.js'
import { recurso, recursoSrcSet } from './caminhos.js'

// ---- Arte comum do verso: PONTO ÚNICO DE TROCA ----
// null = fundo provisório em CSS (papel). Para usar uma imagem: coloque-a em public/ (ex.:
// public/casa/img/verso-relato.webp, 2:3, recomendado 1024 × 1536) e aponte aqui, a partir da raiz
// do site: '/casa/img/verso-relato.webp'. O texto continua em HTML por cima, na área segura (ver
// docs/MODO-APRESENTACAO.md, "Verso das cartas"). Se o arquivo faltar ou falhar, o fundo provisório
// continua, com uma única tentativa por página (sem 404 repetido).
export const ARTE_VERSO = null

let arteVerso = null                                  // Promise<string|null>: URL pronta ou null
function prepararArteVerso() {
  if (!ARTE_VERSO) return null
  arteVerso ||= new Promise(fim => {
    const url = recurso(ARTE_VERSO), img = new Image()
    img.onload = () => fim(url); img.onerror = () => fim(null); img.src = url
  })
  return arteVerso
}

const RARIDADES = { comum: 'Carta comum', rara: 'Carta rara', lendaria: 'Carta lendária' }
export const nomeRaridade = r => RARIDADES[r] || ''
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const origemLimpa = l => String(l.origem || '').replace(/\s*·\s*$/, '').trim()
const tres = n => String(n).padStart(3, '0')

// Resumo do verso: sempre o da camada de resumos (nunca um corte do relato completo).
export const resumoDe = lenda => resumos[lenda?.id] || ''

// Arte da carta pelo ID: as versões responsivas geradas (legend-images.js) ou o caminho do catálogo.
export function arteDe(lenda) {
  const gerada = legendImages.find(a => a.id === lenda.id && a.src)
  if (gerada) return { src: recurso(gerada.src), srcSet: recursoSrcSet(gerada.srcSet || '') }
  if (/^\/casa\/img\/cartas\/[\w.-]+\.(jpg|png|webp)$/.test(lenda.imagem || '')) return { src: recurso(lenda.imagem), srcSet: '' }
  return null
}

function frentePendente(lenda, aviso) {
  return `<div class="carta2-pendente">
      <span class="carta2-pendente-sigilo" aria-hidden="true">✦</span>
      <p class="carta2-pendente-numero">Registro ${tres(lenda.numero)}</p>
      <p class="carta2-pendente-nome">${esc(lenda.nome)}</p>
      <p class="carta2-pendente-aviso">${esc(aviso)}</p>
      <p class="carta2-pendente-dica">O relato está no verso</p>
    </div>`
}

function dados(lenda) {
  const partes = []
  if (lenda.ameaca != null) partes.push(`Ameaça ${Number(lenda.ameaca)}/100`)
  if (lenda.encontro != null) partes.push(`Encontro ${Number(lenda.encontro)}/10`)
  return partes.join(' · ')
}

function fontes(lenda) {
  const lista = (lenda.fontes || []).filter(f => f && f.titulo)
  if (!lista.length) return ''
  // A nota diz o que a fonte sustenta e o nível da consulta (resumo, trecho, fonte contextual).
  const itens = lista.map(f => `<li>${/^https?:\/\//.test(f.url || '') ? `<a href="${esc(f.url)}" target="_blank" rel="noreferrer">${esc(f.titulo)}</a>` : esc(f.titulo)}${f.nota ? `<span class="carta2-fonte-nota">${esc(f.nota)}</span>` : ''}</li>`).join('')
  return `<details class="carta2-fontes"><summary>Fontes</summary><ul>${itens}</ul></details>`
}

// criarCarta(lenda, { aoVirar(face) }) → { el, virar(), face (0 = frente, 1 = verso), destruir() }
export function criarCarta(lenda, { aoVirar } = {}) {
  const el = document.createElement('div')
  el.className = 'carta2'
  el.dataset.legendId = lenda.id
  const arte = arteDe(lenda)
  const origem = origemLimpa(lenda)
  const dadosTexto = dados(lenda)
  el.innerHTML = `<div class="carta2-rotor">
    <section class="carta2-face carta2-frente" aria-label="Frente da carta ${esc(lenda.nome)}">
      ${arte
        ? `<img class="carta2-arte" src="${esc(arte.src)}"${arte.srcSet ? ` srcset="${esc(arte.srcSet)}" sizes="(max-width: 700px) 90vw, 520px"` : ''} alt="Ilustração de ${esc(lenda.nome)}" decoding="async" draggable="false" />
           <p class="carta2-oculto">${esc(lenda.nome)}${origem ? ` — ${esc(origem)}` : ''}</p>`
        : frentePendente(lenda, 'Ilustração pendente')}
    </section>
    <section class="carta2-face carta2-verso" aria-label="Verso da carta ${esc(lenda.nome)}: relato">
      <div class="carta2-verso-texto">
        <h3 class="carta2-titulo">${esc(lenda.nome)}</h3>
        ${origem ? `<p class="carta2-origem">${esc(origem)}</p>` : ''}
        <p class="carta2-resumo">${esc(resumoDe(lenda))}</p>
        ${dadosTexto || (lenda.fontes || []).length ? `<div class="carta2-rodape">${dadosTexto ? `<span class="carta2-dados">${esc(dadosTexto)}</span>` : ''}${fontes(lenda)}</div>` : ''}
      </div>
    </section>
  </div>`
  el.dataset.arte = arte ? 'sim' : 'pendente'
  const rotor = el.querySelector('.carta2-rotor')
  const frente = el.querySelector('.carta2-frente'), verso = el.querySelector('.carta2-verso')
  // Falha da imagem: a frente vira a carta sem arte, com o nome (sem imagem de outra lenda).
  el.querySelector('.carta2-arte')?.addEventListener('error', () => {
    frente.innerHTML = frentePendente(lenda, 'Ilustração indisponível')
    el.dataset.arte = 'falhou'
  }, { once: true })
  prepararArteVerso()?.then(url => { if (url && el.isConnected !== false) { verso.style.setProperty('--carta2-verso-arte', `url("${url}")`); verso.classList.add('com-arte') } })

  let voltas = 0
  function aplicar() {
    const mostrandoVerso = voltas % 2 === 1
    rotor.style.transform = `rotateY(${voltas * 180}deg)`
    frente.inert = mostrandoVerso; verso.inert = !mostrandoVerso
    frente.setAttribute('aria-hidden', String(mostrandoVerso)); verso.setAttribute('aria-hidden', String(!mostrandoVerso))
    el.dataset.face = mostrandoVerso ? 'verso' : 'frente'
    if (!mostrandoVerso) verso.querySelector('details[open]')?.removeAttribute('open')
  }
  aplicar()
  return {
    el,
    get face() { return voltas % 2 },
    virar() { voltas++; aplicar(); aoVirar?.(voltas % 2) },
    destruir() { el.remove() },
  }
}
