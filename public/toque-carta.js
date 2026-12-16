// Virar a carta tocando/clicando nela (Álbum e carta revelada na câmera). Só um toque INTENCIONAL que
// começou na própria carta vira UMA face. Não viram:
//  - o toque que abriu a carta (começou fora dela) e cliques repetidos sem um novo pressionar;
//  - arrastar (> 8 px), rolar o relato (toque que rola é cancelado pelo navegador; rolagem conferida),
//    selecionar texto dentro da carta;
//  - links e controles dentro da carta (a, button, input, summary…) e o painel aberto de "Fontes".
// Teclado/leitor de tela: a página oferece um botão próprio para virar (Enter/Espaço).
// Devolve uma função que remove os ouvintes (ou use { signal }).
const CONTROLES = 'a, button, input, select, textarea, summary, label, [role=button], [contenteditable=""], [contenteditable=true], .carta2-fontes'
const LIMIAR_PX = 8

function rolagens(no) {
  let estado = ''
  for (let n = no; n && n.nodeType === 1; n = n.parentElement) if (n.scrollTop || n.scrollLeft) estado += `${n.scrollTop}:${n.scrollLeft},`
  return estado
}

export function toqueParaVirar(alvo, virar, { signal } = {}) {
  const sinal = signal ? null : new AbortController()
  const opcoes = { signal: signal || sinal.signal }
  let inicio = null
  alvo.addEventListener('pointerdown', evento => {
    inicio = null
    if (!evento.isPrimary || (evento.pointerType === 'mouse' && evento.button !== 0)) return
    if (evento.target.closest?.(CONTROLES)) return
    inicio = { x: evento.clientX, y: evento.clientY, rolagem: rolagens(evento.target), moveu: false }
  }, opcoes)
  alvo.addEventListener('pointermove', evento => {
    if (inicio && Math.hypot(evento.clientX - inicio.x, evento.clientY - inicio.y) > LIMIAR_PX) inicio.moveu = true
  }, opcoes)
  alvo.addEventListener('pointercancel', () => { inicio = null }, opcoes)
  alvo.addEventListener('click', evento => {
    const toque = inicio
    inicio = null
    if (!toque || toque.moveu) return
    if (evento.target.closest?.(CONTROLES)) return
    const selecao = globalThis.getSelection?.()
    if (selecao && String(selecao).length && alvo.contains(selecao.anchorNode)) return
    if (rolagens(evento.target) !== toque.rolagem) return
    virar()
  }, opcoes)
  return () => sinal?.abort()
}
