// Inclinação da carta em foco pelo movimento do aparelho (DeviceOrientationEvent).
// Compartilhado por React (Grimório), páginas estáticas (cartas) e RA, sem dependências.
//
// - Escreve somente --rx/--ry no elemento-alvo, no máximo uma vez por quadro
//   (requestAnimationFrame), sem renderizar React a cada evento do sensor.
// - O alvo deve ser um wrapper SEPARADO do que vira a carta (frente/verso), para
//   que um transform não sobrescreva o outro.
// - Só liga por gesto do usuário ("Ativar movimento"); no iOS chama
//   DeviceOrientationEvent.requestPermission() diretamente nesse gesto.
// - Desligado quando o sistema pede movimento reduzido (prefers-reduced-motion).

const LIMITE = 10 // graus máximos de inclinação da carta
const GANHO = 0.45 // 20° de giro do aparelho ≈ 9° na carta
const SUAVIZACAO = 0.16 // fração do caminho percorrida por quadro
const ESPERA_SENSOR = 1500 // ms sem leitura válida = sensor indisponível

const limitar = valor => Math.max(-LIMITE, Math.min(LIMITE, valor))
const diferencaAngular = (a, b) => ((a - b + 540) % 360) - 180

export function movimentoBloqueado() {
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'Movimento reduzido está ativo neste aparelho.'
  } catch { /* matchMedia indisponível */ }
  return ''
}

// Só oferece o controle onde faz sentido: tela de toque e API presente.
export function inclinacaoDisponivel() {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return false
  try { return matchMedia('(pointer: coarse)').matches } catch { return false }
}

function anguloTela() {
  const angulo = screen.orientation?.angle ?? window.orientation ?? 0
  return ((Number(angulo) % 360) + 360) % 360
}

// Converte beta/gamma do aparelho para eixos da tela, considerando retrato/paisagem.
function eixosDaTela(beta, gamma) {
  switch (anguloTela()) {
    case 90: return [-gamma, beta]
    case 180: return [-beta, -gamma]
    case 270: return [gamma, -beta]
    default: return [beta, gamma]
  }
}

/**
 * Liga o controle "Ativar movimento" para uma carta em foco.
 * @param {HTMLElement} alvo wrapper de inclinação (recebe --rx/--ry e a classe .inclinando)
 * @param {HTMLElement} recipiente onde o botão e a mensagem são inseridos
 * @returns {{ destruir: () => void, desativar: () => void }}
 */
export function anexarInclinacao(alvo, recipiente) {
  const bloco = document.createElement('div')
  bloco.className = 'inclinacao-controle'
  const botao = document.createElement('button')
  botao.type = 'button'
  botao.className = 'inclinacao-botao'
  const aviso = document.createElement('span')
  aviso.className = 'inclinacao-aviso'
  aviso.setAttribute('role', 'status')
  aviso.setAttribute('aria-live', 'polite')
  bloco.append(botao, aviso)

  let ativo = false
  let base = null
  let alvoX = 0, alvoY = 0, atualX = 0, atualY = 0
  let quadro = 0, espera = 0, destruido = false
  let movimento = null

  const escrever = (x, y) => {
    alvo.style.setProperty('--rx', `${x.toFixed(2)}deg`)
    alvo.style.setProperty('--ry', `${y.toFixed(2)}deg`)
  }

  const passo = () => {
    quadro = 0
    if (!ativo) return
    atualX += (alvoX - atualX) * SUAVIZACAO
    atualY += (alvoY - atualY) * SUAVIZACAO
    escrever(atualX, atualY)
    if (Math.abs(alvoX - atualX) > 0.02 || Math.abs(alvoY - atualY) > 0.02) quadro = requestAnimationFrame(passo)
  }
  const agendar = () => { if (!quadro && !document.hidden) quadro = requestAnimationFrame(passo) }

  const aoOrientar = evento => {
    if (evento.beta == null || evento.gamma == null) return
    clearTimeout(espera)
    const [x, y] = eixosDaTela(evento.beta, evento.gamma)
    if (!base) { base = [x, y]; return } // calibração: a posição atual vira a neutra
    alvoX = limitar(-diferencaAngular(x, base[0]) * GANHO)
    alvoY = limitar(diferencaAngular(y, base[1]) * GANHO)
    agendar()
  }
  const recalibrar = () => { base = null }
  const aoOcultar = () => { if (document.hidden) { cancelAnimationFrame(quadro); quadro = 0 } }

  function atualizarBotao() {
    botao.textContent = ativo ? 'Desativar movimento' : 'Ativar movimento'
    botao.setAttribute('aria-pressed', String(ativo))
  }

  function desativar(mensagem = '') {
    ativo = false
    window.removeEventListener('deviceorientation', aoOrientar)
    window.removeEventListener('orientationchange', recalibrar)
    screen.orientation?.removeEventListener?.('change', recalibrar)
    document.removeEventListener('visibilitychange', aoOcultar)
    cancelAnimationFrame(quadro); quadro = 0
    clearTimeout(espera)
    base = null; alvoX = alvoY = atualX = atualY = 0
    alvo.classList.remove('inclinando')
    escrever(0, 0)
    if (!destruido) { atualizarBotao(); aviso.textContent = mensagem }
  }

  function iniciar() {
    ativo = true
    base = null
    alvo.classList.add('inclinando')
    window.addEventListener('deviceorientation', aoOrientar)
    window.addEventListener('orientationchange', recalibrar)
    screen.orientation?.addEventListener?.('change', recalibrar)
    document.addEventListener('visibilitychange', aoOcultar)
    espera = setTimeout(() => {
      if (ativo && !base) desativar('Nenhum sensor de movimento respondeu. A carta continua funcionando normalmente.')
    }, ESPERA_SENSOR)
    atualizarBotao()
    aviso.textContent = 'Movimento ativo. Segure o aparelho na posição inicial e incline devagar.'
  }

  botao.addEventListener('click', async () => {
    if (ativo) { desativar(''); return }
    const bloqueio = movimentoBloqueado()
    if (bloqueio) { aviso.textContent = `${bloqueio} A inclinação fica desligada.`; return }
    const API = window.DeviceOrientationEvent
    if (!API) { aviso.textContent = 'Este navegador não informa a orientação do aparelho.'; return }
    if (typeof API.requestPermission === 'function') {
      // Precisa ser chamado diretamente no gesto (iOS/Safari).
      let resposta = 'denied'
      try { resposta = await API.requestPermission() } catch { resposta = 'denied' }
      if (destruido) return
      if (resposta !== 'granted') {
        aviso.textContent = 'Permissão de movimento recusada. A carta continua funcionando normalmente.'
        return
      }
    }
    iniciar()
  })

  // Preferências mudando com a carta aberta.
  const aoMudarPreferencia = () => { if (movimento?.matches && ativo) desativar('Movimento reduzido foi ativado.') }
  try {
    movimento = matchMedia('(prefers-reduced-motion: reduce)')
    movimento.addEventListener?.('change', aoMudarPreferencia)
  } catch { movimento = null }

  atualizarBotao()
  if (!inclinacaoDisponivel()) bloco.hidden = true
  recipiente.append(bloco)

  return {
    desativar: () => desativar(''),
    destruir() {
      destruido = true
      desativar('')
      movimento?.removeEventListener?.('change', aoMudarPreferencia)
      bloco.remove()
    },
  }
}
