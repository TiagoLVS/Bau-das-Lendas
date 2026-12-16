import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ColecaoTemporaria } from './colecao-temporaria.js'
import { recurso } from '../caminhos'

// Câmera do modo de apresentação DENTRO da página principal: um iframe da mesma origem com
// /ra-apresentacao.html. Assim a página que guarda a coleção (memória da aba) continua viva ao
// abrir e fechar a câmera. Ao sair, o iframe é removido e libera câmera, leitor e cena 3D.
// Protocolo (postMessage, sempre { bau: true, tipo }):
//   câmera → página: camera-pronta · sortear { chave, rodada } · abrir-album { carta } · fechar · reiniciar
//                    · recompensa { aberta } (etapa 13.1)
//   página → câmera: estado { rodada, progresso } · sorteio { chave, rodada, resultado } · reiniciada { rodada, progresso }
const CHAVE = /^[A-Za-z0-9-]{8,64}$/

type Mensagem = { bau?: unknown; tipo?: unknown; chave?: unknown; rodada?: unknown; carta?: unknown; aberta?: unknown }
type Props = {
  colecao: ColecaoTemporaria
  aoAbrirAlbum: (carta: string | null) => void
  aoFechar: () => void
  aoSobrepor?: (sobreposta: boolean) => void
}
// Paisagem baixa (a mesma condição do layout em duas colunas de public/ra.css).
const PAISAGEM_BAIXA = '(orientation: landscape) and (max-height: 560px)'

export default function CameraApresentacao({ colecao, aoAbrirAlbum, aoFechar, aoSobrepor }: Props) {
  const ref = useRef<HTMLIFrameElement>(null)
  // Etapa 13.1: com a carta revelada aberta em paisagem baixa, o iframe cobre também o cabeçalho
  // (como a carta do Álbum, que é sobreposta à página). Ao fechar a carta, girar o aparelho ou sair,
  // o cabeçalho volta. Sem isso, em 568 × 320 a carta da câmera ficava com 171 × 256 px.
  const [recompensa, setRecompensa] = useState(false)
  const [paisagemBaixa, setPaisagemBaixa] = useState(() => window.matchMedia?.(PAISAGEM_BAIXA).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(PAISAGEM_BAIXA)
    if (!mq) return
    const mudar = () => setPaisagemBaixa(mq.matches)
    mq.addEventListener('change', mudar); mudar()
    return () => mq.removeEventListener('change', mudar)
  }, [])
  const sobreposta = recompensa && paisagemBaixa
  const sobrepor = useRef(aoSobrepor)
  useEffect(() => { sobrepor.current = aoSobrepor })
  useEffect(() => { sobrepor.current?.(sobreposta) }, [sobreposta])
  useEffect(() => () => sobrepor.current?.(false), [])
  const acoes = useRef({ aoAbrirAlbum, aoFechar })
  useEffect(() => { acoes.current = { aoAbrirAlbum, aoFechar } })

  useEffect(() => {
    const origem = window.location.origin
    const enviar = (tipo: string, dados: object = {}) =>
      ref.current?.contentWindow?.postMessage({ bau: true, tipo, ...dados }, origem)
    const estado = () => ({ rodada: colecao.rodada, progresso: colecao.progresso() })

    const aoReceber = (evento: MessageEvent) => {
      // Só a câmera desta página (mesma origem e a janela do próprio iframe).
      if (evento.origin !== origem || !ref.current || evento.source !== ref.current.contentWindow) return
      const dados = evento.data as Mensagem | null
      if (!dados || dados.bau !== true || typeof dados.tipo !== 'string') return
      if (dados.tipo === 'camera-pronta') enviar('estado', estado())
      else if (dados.tipo === 'sortear') {
        if (typeof dados.chave !== 'string' || !CHAVE.test(dados.chave) || !Number.isInteger(dados.rodada)) return
        const resultado = colecao.sortear(dados.chave, dados.rodada as number)
        // Pedido de uma rodada anterior (resposta atrasada a um reinício): nada é sorteado.
        if (resultado) enviar('sorteio', { chave: dados.chave, rodada: dados.rodada, resultado })
        else enviar('reiniciada', estado())
      } else if (dados.tipo === 'abrir-album') acoes.current.aoAbrirAlbum(typeof dados.carta === 'string' ? dados.carta : null)
      else if (dados.tipo === 'fechar') acoes.current.aoFechar()
      else if (dados.tipo === 'recompensa' && typeof dados.aberta === 'boolean') setRecompensa(dados.aberta)
      // O botão da câmera só aparece com a coleção completa (sem confirmação nesse caso).
      else if (dados.tipo === 'reiniciar' && colecao.progresso().complete) colecao.reiniciar()
    }
    window.addEventListener('message', aoReceber)
    const sair = colecao.assinar(evento => { if (evento === 'reinicio') enviar('reiniciada', estado()) })
    return () => { window.removeEventListener('message', aoReceber); sair() }
  }, [colecao])

  // Antes de o iframe sair da página: stream, leitor e cena 3D liberados na hora (sem depender
  // do descarregamento do documento).
  useLayoutEffect(() => {
    const iframe = ref.current
    return () => {
      try {
        const janela = iframe?.contentWindow as (Window & typeof globalThis) | null
        janela?.dispatchEvent(new janela.Event('bau-encerrar'))
      } catch { /* câmera já descarregada */ }
    }
  }, [])

  return (
    <iframe
      ref={ref}
      className={sobreposta ? 'camera-moldura sobreposta' : 'camera-moldura'}
      src={recurso('/ra-apresentacao.html')}
      title="Câmera do modo de apresentação"
      allow="camera; accelerometer; gyroscope"
    />
  )
}
