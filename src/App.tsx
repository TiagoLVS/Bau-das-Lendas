import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import Conta, { capturarTokenDeRedefinicao, type ModoConta } from './Conta'
import { api, notifyAuth, type AlbumResult, type User } from './api'
import { CAMINHO_RA } from './urls'
import ControlesApresentacao from './apresentacao/ControlesApresentacao'
import AvisoApresentacao from './apresentacao/AvisoApresentacao'
import type { ColecaoTemporaria } from './apresentacao/colecao-temporaria.js'
import { recurso } from './caminhos'
import { EXPERIENCIA } from './experiencia'
import { DiagnosticoVersao, ResumoDaColecao, type ResumoColecao } from './EntradaDireta'

// Etapa 16: no celular (experiência 'direta', src/experiencia.ts) a casa não existe — nem o botão, nem o
// iframe, nem seus recursos. Decidido uma vez, antes de qualquer cena.
const SEM_CASA = EXPERIENCIA === 'direta'

// Modo de apresentação: decidido NA COMPILAÇÃO (vite build --mode apresentacao → dist-apresentacao/).
// O Vite troca import.meta.env.MODE por um texto fixo; no build normal esta constante vira `false`
// e os ramos da apresentação (câmera em iframe, coleção temporária) nem entram no pacote. Nada no
// endereço (?demo=1), no armazenamento do navegador ou em cabeçalhos muda isso. Fica definida aqui
// (e não num módulo à parte) para o empacotador conseguir removê-los. Estáticos: public/modo.js.
const APRESENTACAO = import.meta.env.MODE === 'apresentacao'

// O livro e os marcadores só carregam quando forem abertos.
const Album = lazy(() => import('./Album'))
const Portais = lazy(() => import('./Portais'))
// Câmera da apresentação: pacote próprio, só no build da apresentação.
const CameraApresentacao = APRESENTACAO ? lazy(() => import('./apresentacao/CameraApresentacao')) : null

const Laboratorio =
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get('assombracoes') === '1'
    ? lazy(() => import('./experience/hauntings/HauntingPanel'))
    : null

type Painel = 'album' | 'portais' | 'conta' | 'camera' | null

// Preferência salva pelo antigo botão de ondas (modo econômico). O botão foi removido e
// esse estado herdado não pode mais esconder a casa nem desligar efeitos: é descartado.
const CHAVE_LEGADA_MOVIMENTO = 'bau-das-lendas-movimento-reduzido'

class Contencao extends Component<
  { children: ReactNode; aoFalhar: () => void },
  { falhou: boolean }
> {
  state = { falhou: false }

  static getDerivedStateFromError() {
    return { falhou: true }
  }

  componentDidCatch() {
    this.props.aoFalhar()
  }

  render() {
    return this.state.falhou ? null : this.props.children
  }
}

// Entrada leve: o corredor e o portal da cena 3D original da main (World3D), renderizados uma
// vez em imagem (public/entrada/), com uma camada estática por cima (pentagrama gasto no piso e
// sangue antigo nas paredes, alinhados à perspectiva: scripts/gerar-entrada-ritual.mjs) e duas
// lanternas de parede em SVG/CSS. Nada de WebGL, iframe, áudio ou laço da casa nesta tela; as
// únicas animações são as duas chamas (paradas com movimento reduzido).
function Lanterna({ lado }: { lado: 'esquerda' | 'direita' }) {
  const bronze = `lanterna-bronze-${lado}`, vidro = `lanterna-vidro-${lado}`, cera = `lanterna-cera-${lado}`
  return (
    <div className={`lanterna lanterna-${lado}`}>
      <span className="lanterna-halo" />
      <svg viewBox="0 0 100 220" className="lanterna-peca" focusable="false">
        <defs>
          <linearGradient id={bronze} x1="0" x2="1">
            <stop offset="0" stopColor="#21170f" /><stop offset=".45" stopColor="#7a5a33" /><stop offset=".6" stopColor="#5b4126" /><stop offset="1" stopColor="#1b130c" />
          </linearGradient>
          <radialGradient id={vidro} cx=".5" cy=".62" r=".6">
            <stop offset="0" stopColor="#ffcf8a" stopOpacity=".38" /><stop offset=".6" stopColor="#b9773a" stopOpacity=".14" /><stop offset="1" stopColor="#3a2a1a" stopOpacity=".1" />
          </radialGradient>
          <linearGradient id={cera} x1="0" x2="1">
            <stop offset="0" stopColor="#8a7b63" /><stop offset=".5" stopColor="#efe2c5" /><stop offset="1" stopColor="#7d6e58" />
          </linearGradient>
        </defs>
        {/* espelho preso à parede e braço curvo */}
        <path d="M3 146 Q2 140 8 138 L13 138 Q17 140 17 146 L17 196 Q17 202 13 203 L8 203 Q2 202 3 196 Z" fill={`url(#${bronze})`} />
        <ellipse cx="10" cy="171" rx="3.2" ry="5" fill="#140e09" opacity=".7" />
        <path d="M16 172 C34 172 47 180 54 168" stroke={`url(#${bronze})`} strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M22 176 C30 186 40 186 46 178" stroke="#2a1d12" strokeWidth="2.2" fill="none" />
        {/* base, gaiola com vidro, vela e ornamentos */}
        <path d="M44 176 L56 194 L68 176 Z" fill={`url(#${bronze})`} />
        <path d="M36 150 L76 150 L70 166 L42 166 Z" fill={`url(#${bronze})`} />
        <rect x="35" y="84" width="42" height="66" fill={`url(#${vidro})`} />
        <rect x="52" y="122" width="8" height="28" rx="1.5" fill={`url(#${cera})`} />
        <g stroke={`url(#${bronze})`} fill="none">
          <path d="M35 84 V150 M77 84 V150" strokeWidth="3.4" />
          <path d="M46 84 V150 M56 84 V150 M66 84 V150" strokeWidth="1.6" />
          <path d="M35 141 Q40.5 132 46 141 Q51 132 56 141 Q61 132 66 141 Q71.5 132 77 141" strokeWidth="1.8" />
          <path d="M35 93 Q40.5 99 46 93 Q51 99 56 93 Q61 99 66 93 Q71.5 99 77 93" strokeWidth="1.4" />
        </g>
        <rect x="33" y="146" width="46" height="5" fill={`url(#${bronze})`} />
        <rect x="33" y="80" width="46" height="5" fill={`url(#${bronze})`} />
        {/* cobertura, capitel e ponta */}
        <path d="M27 81 L85 81 L74 60 L38 60 Z" fill={`url(#${bronze})`} />
        <path d="M38 60 L56 81 M74 60 L56 81" stroke="#1a120b" strokeWidth="1" opacity=".6" />
        <rect x="47" y="52" width="18" height="9" rx="2" fill={`url(#${bronze})`} />
        <circle cx="56" cy="46" r="4" fill={`url(#${bronze})`} />
        <path d="M56 18 L60 40 L56 43 L52 40 Z" fill={`url(#${bronze})`} />
      </svg>
      <span className="vela-chama" />
    </div>
  )
}

function EntradaComVelas() {
  return (
    <div className="entrada-cena" aria-hidden="true">
      <div className="entrada-quadro">
        <Lanterna lado="esquerda" />
        <Lanterna lado="direita" />
      </div>
    </div>
  )
}

// Link de recuperação de senha (/?redefinir#token=…): lido uma única vez, ao carregar o
// módulo, e removido do endereço na hora (ver Conta.tsx). O token fica só nesta variável.
const tokenRedefinicao = APRESENTACAO ? null : capturarTokenDeRedefinicao()

function estadoInicial(): { painel: Painel; modo: ModoConta; carta: string | null } {
  const query = new URLSearchParams(window.location.search)
  const pedido = query.get('modo')
  const modo: ModoConta = pedido === 'inscrever' || pedido === 'esqueci' || pedido === 'redefinir' ? pedido : 'entrar'
  const carta = query.get('carta')
  // Apresentação: sem conta e sem QR pessoal; só o Álbum pode ser pedido pelo endereço.
  if (APRESENTACAO) return { painel: query.has('album') ? 'album' : null, modo, carta }
  if (query.has('conta')) return { painel: 'conta', modo, carta }
  // ?lendas era o dossiê independente, removido: o destino compatível é o próprio livro.
  if (query.has('album') || query.has('lendas')) return { painel: 'album', modo, carta }
  // QR do baú (um por conta + QR de teste); ?portais é o endereço antigo da mesma área.
  if (query.has('qr') || query.has('portais')) return { painel: 'portais', modo, carta }
  return { painel: null, modo, carta }
}

function useSessao() {
  const [estado, setEstado] = useState<{ user: User | null; carregando: boolean; erro: string }>(
    { user: null, carregando: !APRESENTACAO, erro: '' })

  const carregar = useCallback(async () => {
    if (APRESENTACAO) return    // apresentação: nenhuma consulta à conta (nem com cookie de sessão)
    try {
      const user = await api<User>('/auth/me')
      setEstado({ user, carregando: false, erro: '' })
    } catch (error) {
      const status = (error as { status?: number }).status
      setEstado({ user: null, carregando: false, erro: status === 401 ? '' : (error as Error).message })
    }
  }, [])

  useEffect(() => {
    if (APRESENTACAO) return
    void carregar()
    const aoMudar = () => void carregar()
    const aoVoltar = (evento: PageTransitionEvent) => { if (evento.persisted) void carregar() }
    // Sessão revogada em outro aparelho (troca de senha, "sair de todos", exclusão): revalida ao
    // voltar para a aba/janela, no máximo a cada 30 s — sem polling contínuo. Uma resposta 401 de
    // qualquer rota autenticada também revalida na hora (evento disparado por public/api.js).
    let ultima = Date.now()
    const aoVoltarParaAba = () => {
      if (document.visibilityState !== 'visible' || Date.now() - ultima < 30000) return
      ultima = Date.now()
      void carregar()
    }
    window.addEventListener('bau-auth-change', aoMudar)
    window.addEventListener('bau-sessao-perdida', aoMudar)
    window.addEventListener('pageshow', aoVoltar)
    window.addEventListener('focus', aoVoltarParaAba)
    document.addEventListener('visibilitychange', aoVoltarParaAba)
    return () => {
      window.removeEventListener('bau-auth-change', aoMudar)
      window.removeEventListener('bau-sessao-perdida', aoMudar)
      window.removeEventListener('pageshow', aoVoltar)
      window.removeEventListener('focus', aoVoltarParaAba)
      document.removeEventListener('visibilitychange', aoVoltarParaAba)
    }
  }, [carregar])

  const definir = useCallback((user: User | null) => setEstado({ user, carregando: false, erro: '' }), [])
  return { ...estado, definir }
}

// Coleção temporária da apresentação: criada uma vez por instância desta página e mantida só em
// memória (src/apresentacao/). Navegar entre Início, casa, Câmera e Álbum não a recria;
// atualizar ou fechar a aba a descarta. `versao` muda a cada carta/reinício.
function useColecaoDaApresentacao() {
  const [colecao, setColecao] = useState<ColecaoTemporaria | null>(null)
  const [versao, setVersao] = useState(0)
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    if (!APRESENTACAO) return
    let vivo = true
    import('./apresentacao/sessao')
      .then(m => { if (vivo) setColecao(atual => atual ?? m.criarColecaoDaApresentacao()) })
      .catch(() => { if (vivo) setFalhou(true) })
    return () => { vivo = false }
  }, [])
  useEffect(() => {
    if (!colecao) return
    const sair = colecao.assinar(() => setVersao(v => v + 1))
    return () => { sair() }
  }, [colecao])
  return { colecao, versao, falhou }
}

const PROGRESSO_VAZIO = { total: 60, obtained: 0, remaining: 60, complete: false }
const TEMPORARIA_VAZIA = { cartas: [], progresso: PROGRESSO_VAZIO }

// Endereço da casa da main (public/casa/), em modo embutido: o cabeçalho é o deste app.
// z: posição da câmera virtual a retomar (estado leve guardado ao abrir o Álbum/conta).
function enderecoCasa(z: number | null) {
  const query = new URLSearchParams(window.location.search)
  const destino = new URLSearchParams({ embutido: '1' })
  const brilho = query.get('brilho') // modo projetor da casa
  if (brilho) destino.set('brilho', brilho)
  if (z !== null) destino.set('z', String(z))
  return recurso(`/casa/index.html?${destino}`)
}

type EstadoCasa = 'carregando' | 'pronta' | 'erro'
type ErroCasa = { codigo?: string; fase?: string; detalhe?: string } | null
const LIMITE_CARGA_MS = 25000

function textoFaseCasa(fase: string) {
  if (fase === 'catalogo') return 'Carregando os registros da casa…'
  if (fase === 'montagem-inicial') return 'Preparando o jardim e a entrada…'
  if (fase === 'primeiro-ciclo') return 'Iniciando a cena…'
  return 'Abrindo a casa…'
}

export default function App() {
  const inicial = useRef(estadoInicial()).current
  const [painel, setPainel] = useState<Painel>(inicial.painel)
  // Etapa 13.1: carta da câmera aberta em paisagem baixa cobre o cabeçalho (fica inerte enquanto isso).
  const [cameraSobreposta, setCameraSobreposta] = useState(false)
  const [modoConta, setModoConta] = useState<ModoConta>(inicial.modo)
  const [cartaAlbum, setCartaAlbum] = useState<string | null>(inicial.carta)
  const [aviso, setAviso] = useState('')
  const sessao = useSessao()
  const { colecao, versao, falhou: falhaApresentacao } = useColecaoDaApresentacao()
  // Aviso inicial da apresentação: só em memória (nenhum cookie ou armazenamento). Atualizar ou abrir
  // outra aba mostra de novo; navegar entre Início, casa, Câmera e Álbum ou reiniciar a coleção, não.
  const [avisoAberto, setAvisoAberto] = useState(APRESENTACAO)
  const progressoApresentacao = colecao?.progresso() ?? PROGRESSO_VAZIO
  // Recalculado só quando a coleção muda (versao).
  const temporaria = useMemo(() => colecao ? { cartas: colecao.cartas(), progresso: colecao.progresso() } : null, [colecao, versao])

  const menuRef = useRef<HTMLElement>(null)
  const siteRef = useRef<HTMLElement>(null)
  const casaRef = useRef<HTMLIFrameElement>(null)
  const entrarRef = useRef<HTMLButtonElement>(null)
  const retornoFoco = useRef<HTMLElement | null>(null)
  // A casa só existe depois de "Entrar na casa". Com um painel aberto ela é descarregada
  // (iframe removido) e volta, ao fechar, na mesma posição da câmera (zCasa).
  const [casaAberta, setCasaAberta] = useState(false)
  const [estadoCasa, setEstadoCasa] = useState<EstadoCasa>('carregando')
  const [faseCasa, setFaseCasa] = useState<string>('recursos')
  const [erroCasa, setErroCasa] = useState<ErroCasa>(null)
  const [tentativaCasa, setTentativaCasa] = useState(0)
  const zCasa = useRef<number | null>(null)
  const faseCasaRef = useRef('recursos')
  const diagnosticoCasaRef = useRef<unknown>(null)
  const verificaCargaRef = useRef<number | null>(null)
  const casaMontada = !SEM_CASA && casaAberta && painel === null

  useEffect(() => {
    try { localStorage.removeItem(CHAVE_LEGADA_MOVIMENTO) } catch { /* armazenamento indisponível */ }
    delete document.documentElement.dataset.reduzir
  }, [])

  // Painéis e livro começam abaixo do cabeçalho, que continua sempre utilizável.
  useLayoutEffect(() => {
    const menu = menuRef.current
    const site = siteRef.current
    if (!menu || !site) return
    const medir = () => site.style.setProperty('--altura-menu', `${Math.ceil(menu.getBoundingClientRect().height)}px`)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(menu)
    return () => observador.disconnect()
  }, [])

  // Carregando a casa: indicador e, se nada responder a tempo, opção de tentar de novo.
  useEffect(() => {
    if (!casaMontada) {
      if (verificaCargaRef.current !== null) {
        window.clearTimeout(verificaCargaRef.current)
        verificaCargaRef.current = null
      }
      return
    }
    setEstadoCasa('carregando')
    setFaseCasa('recursos')
    faseCasaRef.current = 'recursos'
    setErroCasa(null)
    diagnosticoCasaRef.current = null
    const limite = window.setTimeout(() => {
      setEstadoCasa(atual => {
        if (atual !== 'carregando') return atual
        setErroCasa({
          codigo: 'tempo-esgotado',
          fase: faseCasaRef.current,
          detalhe: 'A casa não concluiu o primeiro ciclo dentro do limite de espera.',
        })
        return 'erro'
      })
    }, LIMITE_CARGA_MS)
    return () => {
      window.clearTimeout(limite)
      if (verificaCargaRef.current !== null) {
        window.clearTimeout(verificaCargaRef.current)
        verificaCargaRef.current = null
      }
    }
  }, [casaMontada, tentativaCasa])

  // A casa tem a própria coleção (selos "no Grimório"); avisa quando a conta muda.
  useEffect(() => {
    const repassar = () => {
      try { casaRef.current?.contentWindow?.dispatchEvent(new Event('bau-auth-change')) } catch { /* casa indisponível */ }
    }
    window.addEventListener('bau-auth-change', repassar)
    return () => window.removeEventListener('bau-auth-change', repassar)
  }, [])

  // Posição da casa no instante em que ela vai ser descarregada (o aviso periódico de 700 ms
  // pode estar atrasado). Com a câmera em movimento, guarda o destino do movimento.
  const lembrarCasa = () => {
    try {
      const estado = (casaRef.current?.contentWindow as { Bau?: { corredor?: { estado?: { camZ?: number; alvoZ?: number } } } } | null)
        ?.Bau?.corredor?.estado
      const z = typeof estado?.alvoZ === 'number' ? estado.alvoZ : estado?.camZ
      if (typeof z === 'number' && Number.isFinite(z)) zCasa.current = z
    } catch { /* casa ainda carregando */ }
  }

  const lembrarFoco = () => {
    const ativo = document.activeElement
    retornoFoco.current = ativo instanceof HTMLElement && ativo !== document.body ? ativo : null
  }

  const fecharPainel = useCallback(() => {
    setPainel(null)
    const alvo = retornoFoco.current
    retornoFoco.current = null
    window.requestAnimationFrame(() => {
      if (alvo && alvo.isConnected) alvo.focus()
      else (casaRef.current ?? entrarRef.current)?.focus()
    })
  }, [])

  const entrarNaCasa = () => {
    if (SEM_CASA) return            // experiência direta: a casa não é carregada em hipótese alguma
    zCasa.current = null
    setTentativaCasa(n => n + 1)
    setCasaAberta(true)
  }
  const tentarCasaDeNovo = () => setTentativaCasa(n => n + 1)

  const abrirAlbum = useCallback((carta: string | null = null) => {
    if (painel === null) { lembrarFoco(); lembrarCasa() }
    setCartaAlbum(carta)
    setPainel('album')
  }, [painel])

  const abrirConta = useCallback((modo?: ModoConta) => {
    if (APRESENTACAO) return   // apresentação: sem conta
    if (painel === null) { lembrarFoco(); lembrarCasa() }
    if (modo) setModoConta(modo)
    setPainel('conta')
  }, [painel])

  // Apresentação: a câmera abre dentro desta página (a coleção da aba continua viva).
  const abrirCamera = useCallback(() => {
    if (painel === null) { lembrarFoco(); lembrarCasa() }
    setPainel('camera')
  }, [painel])

  // Início: fecha painéis, descarrega a casa e volta à abertura leve.
  const inicio = () => {
    setPainel(null)
    setCasaAberta(false)
    zCasa.current = null
    retornoFoco.current = null
    window.requestAnimationFrame(() => entrarRef.current?.focus())
  }

  const enviarColecaoParaCasa = useCallback(() => {
    if (!temporaria) return
    try {
      casaRef.current?.contentWindow?.postMessage({ bau: true, tipo: 'colecao', cartas: temporaria.cartas }, window.location.origin)
    } catch { /* casa ainda carregando */ }
  }, [temporaria])

  // Pedidos vindos da casa (mesma origem): abrir o livro numa carta, a conta ou a câmera.
  useEffect(() => {
    const aoReceber = (evento: MessageEvent) => {
      if (evento.origin !== window.location.origin || evento.source !== casaRef.current?.contentWindow) return
      const dados = evento.data as {
        bau?: boolean; tipo?: string; carta?: string; camZ?: number;
        fase?: string; codigo?: string; detalhe?: string; diagnostico?: unknown;
      } | null
      if (!dados?.bau) return
      if (dados.tipo === 'estado' && typeof dados.camZ === 'number') zCasa.current = dados.camZ
      if (dados.tipo === 'fase' && typeof dados.fase === 'string') {
        faseCasaRef.current = dados.fase
        setFaseCasa(dados.fase)
      }
      if (dados.tipo === 'pronta') {
        if (verificaCargaRef.current !== null) {
          window.clearTimeout(verificaCargaRef.current)
          verificaCargaRef.current = null
        }
        diagnosticoCasaRef.current = dados.diagnostico ?? null
        setErroCasa(null)
        setEstadoCasa('pronta')
        window.requestAnimationFrame(() => casaRef.current?.focus())
      }
      if (dados.tipo === 'erro') {
        if (verificaCargaRef.current !== null) {
          window.clearTimeout(verificaCargaRef.current)
          verificaCargaRef.current = null
        }
        diagnosticoCasaRef.current = dados.diagnostico ?? null
        setErroCasa({
          codigo: typeof dados.codigo === 'string' ? dados.codigo : 'erro-casa',
          fase: typeof dados.fase === 'string' ? dados.fase : faseCasaRef.current,
          detalhe: typeof dados.detalhe === 'string' ? dados.detalhe : undefined,
        })
        setEstadoCasa('erro')
      }
      if (dados.tipo === 'abrir-album') abrirAlbum(typeof dados.carta === 'string' ? dados.carta : null)
      if (dados.tipo === 'abrir-conta') abrirConta('entrar')
      // Apresentação: a casa pede a coleção da aba (selos "no Grimório") e a câmera desta página.
      if (APRESENTACAO && dados.tipo === 'pedir-colecao') enviarColecaoParaCasa()
      if (APRESENTACAO && dados.tipo === 'abrir-camera') abrirCamera()
    }
    window.addEventListener('message', aoReceber)
    return () => window.removeEventListener('message', aoReceber)
  }, [abrirAlbum, abrirConta, abrirCamera, enviarColecaoParaCasa])

  // Apresentação: a casa recebe a coleção ao carregar e a cada carta ou reinício.
  useEffect(() => { if (APRESENTACAO) enviarColecaoParaCasa() }, [enviarColecaoParaCasa])

  const sair = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' })
      sessao.definir(null)
      notifyAuth()
      setAviso('')
      return null
    } catch (error) {
      const mensagem = (error as Error).message
      setAviso(mensagem)
      return mensagem
    }
  }, [sessao])

  const autenticar = useCallback((user: User) => {
    sessao.definir(user)
    notifyAuth()
  }, [sessao])

  // Troca de senha, "sair de todos" ou exclusão: o servidor já revogou; limpa a conta da tela.
  const sessaoEncerrada = useCallback(() => {
    sessao.definir(null)
    setModoConta('entrar')
    notifyAuth()
  }, [sessao])

  const naInicio = painel === null && !casaAberta

  // Resumo da coleção na entrada (etapa 16), derivado da MESMA fonte do Álbum:
  // - apresentação: a coleção temporária da aba (progresso e a última carta pela ordem de chegada);
  //   o reinício e cada sorteio avisam (versao) e o resumo muda junto com o contador do cabeçalho;
  // - versão normal: GET /album da conta (posições e collected_at), pedido ao mostrar a entrada.
  // O resumo da conta guarda o DONO (id da conta que o pediu): ao sair ou trocar de conta, o resumo
  // anterior deixa de ser mostrado na hora (vira "carregando" até a resposta da conta atual), e uma
  // resposta atrasada da conta anterior é descartada (vivo = false na limpeza do efeito).
  // Resumo SEMPRE vinculado ao dono: resumo e erro de uma conta nunca aparecem para outra. `erro` = a última
  // consulta falhou (mantém o resumo válido anterior da mesma conta, se houver, com o aviso).
  const [resumoConta, setResumoConta] = useState<{ dono: string; resumo: ResumoColecao | null; erro: boolean } | null>(null)
  const resumoApresentacao = useMemo<ResumoColecao | null>(() => {
    if (!APRESENTACAO) return null
    const p = colecao?.progresso() ?? PROGRESSO_VAZIO
    return { obtidas: p.obtained, total: p.total, ultima: colecao?.ultima() ?? null }
  }, [colecao, versao])
  const usuarioId = sessao.user?.id ?? null
  const estadoResumoAtual = resumoConta && resumoConta.dono === usuarioId ? resumoConta : null
  const resumoDaContaAtual = estadoResumoAtual?.resumo ?? null
  const erroResumo = Boolean(estadoResumoAtual?.erro)
  const [consultandoResumo, setConsultandoResumo] = useState(false)
  // Volta pelo histórico (bfcache) depois de um sorteio na câmera (ra.html): a página é restaurada sem
  // recarregar; pede o resumo de novo, mantendo o atual na tela até a resposta (sem piscar vazio).
  const [revisaoResumo, setRevisaoResumo] = useState(0)
  useEffect(() => {
    if (APRESENTACAO) return
    const aoVoltar = (evento: PageTransitionEvent) => { if (evento.persisted) setRevisaoResumo(n => n + 1) }
    window.addEventListener('pageshow', aoVoltar)
    return () => window.removeEventListener('pageshow', aoVoltar)
  }, [])
  useEffect(() => {
    if (APRESENTACAO || !naInicio || usuarioId === null) return
    let vivo = true
    setConsultandoResumo(true)
    api<AlbumResult>('/album').then(album => {
      if (!vivo) return
      const obtidas = album.positions.filter(p => p.unlocked && p.legend)
      // a conquista mais recente pela data registrada no servidor (não o maior número do catálogo)
      const ultima = obtidas.filter(p => p.collected_at).sort((a, b) => Date.parse(b.collected_at!) - Date.parse(a.collected_at!))[0]
      setResumoConta({ dono: usuarioId, resumo: { obtidas: obtidas.length, total: album.positions.length, ultima: ultima?.legend ?? null }, erro: false })
    }).catch(() => {
      // Falha (API fora, 503, rede): estado de erro explícito; não vira falso 0/60 nem "carregando" eterno.
      // Resposta obsoleta/desmontagem (vivo = false) não mostra erro nenhum.
      if (vivo) setResumoConta(atual => ({ dono: usuarioId, resumo: atual?.dono === usuarioId ? atual.resumo : null, erro: true }))
    }).finally(() => { if (vivo) setConsultandoResumo(false) })
    return () => { vivo = false; setConsultandoResumo(false) }
  }, [naInicio, usuarioId, revisaoResumo])

  const fecharAviso = useCallback(() => {
    setAvisoAberto(false)
    // Foco num ponto útil da página: "Entrar na casa" na abertura; senão, o primeiro item do menu.
    window.requestAnimationFrame(() =>
      (entrarRef.current ?? document.querySelector<HTMLElement>('.grimorio-fechar, .menu-principal button'))?.focus())
  }, [])

  return (
    <main
      ref={siteRef}
      className={`site${painel ? ' com-painel' : ''}`}
    >
      {APRESENTACAO && avisoAberto && <AvisoApresentacao aoFechar={fecharAviso} />}

      {Laboratorio && (
        <Suspense fallback={null}>
          <Laboratorio />
        </Suspense>
      )}

      {/* Abertura leve: fundo estático em CSS, sem casa, personagens, áudio ou laços. */}
      {!casaAberta && (
        <>
          <EntradaComVelas />
          <section className="limiar" aria-hidden={painel ? true : undefined}>
            <p className="rotulo">A casa das lendas · sessenta registros</p>
            <h1>Esta casa guarda histórias que não querem ser encontradas.</h1>
            {SEM_CASA ? (
              <>
                {/* Experiência direta (celular): sem casa. Câmera e Álbum à mão, progresso e última carta. */}
                <p className="limiar-texto">Aponte a câmera para o QR do baú e revele uma lenda.</p>
                <div className="limiar-acoes">
                  {APRESENTACAO ? (
                    <button type="button" ref={entrarRef} className="botao-ritual botao-principal" onClick={abrirCamera} tabIndex={painel ? -1 : undefined}>
                      Abrir câmera <span aria-hidden="true">↗</span>
                    </button>
                  ) : (
                    <a className="botao-ritual botao-principal" href={CAMINHO_RA} tabIndex={painel ? -1 : undefined}>
                      Abrir câmera <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  <button type="button" className="botao-ritual botao-secundario" onClick={() => abrirAlbum()} tabIndex={painel ? -1 : undefined}>
                    Ver álbum <span aria-hidden="true">→</span>
                  </button>
                </div>
                <ResumoDaColecao
                  resumo={APRESENTACAO ? resumoApresentacao : resumoDaContaAtual}
                  semConta={!APRESENTACAO && !sessao.carregando && !sessao.user}
                  erro={!APRESENTACAO && erroResumo}
                  consultando={!APRESENTACAO && consultandoResumo}
                  aoTentarDeNovo={APRESENTACAO ? undefined : () => { if (!consultandoResumo) setRevisaoResumo(n => n + 1) }}
                  aoEntrar={APRESENTACAO ? undefined : () => abrirConta('entrar')}
                  aoAbrirCarta={id => abrirAlbum(id)}
                  inerte={Boolean(painel)}
                />
                <DiagnosticoVersao inerte={Boolean(painel)} />
              </>
            ) : (
            <>
            <p className="limiar-texto">Entre devagar. A casa se lembra de quem passa.</p>
            <button
              type="button"
              ref={entrarRef}
              className="botao-ritual botao-entrar"
              onClick={entrarNaCasa}
              tabIndex={painel ? -1 : undefined}
            >
              Entrar na casa <span aria-hidden="true">→</span>
            </button>
            {APRESENTACAO ? (
              <button type="button" className="limiar-camera" onClick={abrirCamera} tabIndex={painel ? -1 : undefined}>
                Abrir o baú pela câmera <span aria-hidden="true">↗</span>
              </button>
            ) : (
              <a className="limiar-camera" href={CAMINHO_RA} tabIndex={painel ? -1 : undefined}>
                Abrir o baú pela câmera <span aria-hidden="true">↗</span>
              </a>
            )}
            <DiagnosticoVersao inerte={Boolean(painel)} />
            </>
            )}
          </section>
        </>
      )}

      {/* A casa da main: criada só depois de "Entrar na casa" e descarregada sob painéis. */}
      {casaMontada && (
        <iframe
          key={tentativaCasa}
          ref={casaRef}
          className="casa-moldura"
          src={enderecoCasa(zCasa.current)}
          title="Casa das lendas: jardim e corredor interativos"
          onError={() => {
            setErroCasa({ codigo: 'iframe-erro', fase: 'recursos', detalhe: 'O navegador não conseguiu abrir a página da casa.' })
            setEstadoCasa('erro')
          }}
          onLoad={() => {
            if (verificaCargaRef.current !== null) window.clearTimeout(verificaCargaRef.current)
            verificaCargaRef.current = window.setTimeout(() => {
              verificaCargaRef.current = null
              try {
                const win = casaRef.current?.contentWindow as { Bau?: { diagnostico?: unknown } } | null
                if (!win?.Bau?.diagnostico) {
                  setErroCasa({ codigo: 'documento-invalido', fase: 'recursos', detalhe: 'Os scripts da casa não iniciaram.' })
                  setEstadoCasa('erro')
                }
              } catch {
                setErroCasa({ codigo: 'iframe-inacessivel', fase: 'recursos', detalhe: 'A janela da casa ficou inacessível.' })
                setEstadoCasa('erro')
              }
            }, 1500)
          }}
        />
      )}
      {casaMontada && estadoCasa !== 'pronta' && (
        <div className="casa-aviso" role="status" aria-live="polite" data-estado-casa={estadoCasa} data-fase-casa={faseCasa}>
          {estadoCasa === 'carregando' ? (
            <p>{textoFaseCasa(faseCasa)}</p>
          ) : (
            <>
              <p>Não foi possível abrir a casa. Confira a conexão ou tente novamente.</p>
              <p>
                <button type="button" className="botao-ritual" onClick={tentarCasaDeNovo}>Tentar novamente</button>{' '}
                <button type="button" className="botao-discreto" onClick={inicio}>Voltar ao início</button>
              </p>
              {erroCasa && (
                <p className="casa-aviso-detalhe">
                  Diagnóstico: etapa <code>{erroCasa.fase || 'desconhecida'}</code> · código <code>{erroCasa.codigo || 'erro'}</code>
                  {erroCasa.detalhe ? ` — ${erroCasa.detalhe}` : ''}
                </p>
              )}
            </>
          )}
        </div>
      )}

      <header className={APRESENTACAO ? 'menu menu-modo-apresentacao' : 'menu'} ref={menuRef} inert={cameraSobreposta && painel === 'camera'}>
        <button
          type="button"
          className="marca"
          onClick={inicio}
          aria-label="Baú das Lendas — voltar ao início"
        >
          Baú das Lendas
        </button>

        <nav className="menu-principal" aria-label="Principal">
          <button
            type="button"
            aria-current={naInicio ? 'page' : undefined}
            onClick={inicio}
          >
            Início
          </button>
          <button
            type="button"
            aria-current={painel === 'album' ? 'page' : undefined}
            onClick={() => abrirAlbum()}
          >
            Álbum
          </button>
          {APRESENTACAO ? (
            <button type="button" aria-current={painel === 'camera' ? 'page' : undefined} onClick={abrirCamera}>
              Câmera
            </button>
          ) : (
            <a href={CAMINHO_RA}>Câmera</a>
          )}
        </nav>

        {APRESENTACAO ? (
          <ControlesApresentacao progresso={progressoApresentacao} aoReiniciar={() => colecao?.reiniciar()} />
        ) : (
        <div className="menu-conta">
          {sessao.carregando ? (
            <span className="menu-conta-carregando" aria-hidden="true">···</span>
          ) : sessao.user ? (
            <>
              <button
                type="button"
                className="menu-usuario"
                aria-current={painel === 'conta' ? 'page' : undefined}
                onClick={() => abrirConta()}
                title={`Minha conta · ${sessao.user.username}`}
              >
                <span className="menu-usuario-nome">{sessao.user.username}</span>
                <small>Minha conta</small>
              </button>
              <button type="button" className="menu-sair" onClick={() => void sair()}>
                Sair
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="menu-entrar"
                aria-current={painel === 'conta' && modoConta === 'entrar' ? 'page' : undefined}
                onClick={() => abrirConta('entrar')}
              >
                Entrar
              </button>
              <button
                type="button"
                className="menu-inscrever"
                aria-current={painel === 'conta' && modoConta === 'inscrever' ? 'page' : undefined}
                onClick={() => abrirConta('inscrever')}
              >
                Inscrever-se
              </button>
            </>
          )}
        </div>
        )}
        {aviso && <p className="menu-aviso" role="status">{aviso}</p>}
      </header>

      {painel === 'camera' && CameraApresentacao && (
        colecao ? (
          <Contencao aoFalhar={fecharPainel}>
            <Suspense fallback={<p className="carregando-painel" role="status">Abrindo a câmera…</p>}>
              <CameraApresentacao colecao={colecao} aoAbrirAlbum={abrirAlbum} aoFechar={fecharPainel} aoSobrepor={setCameraSobreposta} />
            </Suspense>
          </Contencao>
        ) : (
          <p className="carregando-painel" role="status">
            {falhaApresentacao ? 'Não foi possível preparar a apresentação. Confira se o servidor continua aberto e atualize a página.' : 'Abrindo a câmera…'}
          </p>
        )
      )}

      {painel === 'portais' && (
        <Contencao aoFalhar={fecharPainel}>
          <Suspense fallback={<p className="carregando-painel" role="status">Abrindo o QR do baú…</p>}>
            <Portais user={sessao.user} carregando={sessao.carregando} aoFechar={fecharPainel} aoEntrar={() => abrirConta('entrar')} />
          </Suspense>
        </Contencao>
      )}

      {painel === 'conta' && (
        <section
          className="painel"
          role="region"
          aria-label="Conta"
        >
          <PainelTeclado aoFechar={fecharPainel} />

          <div className="painel-interno painel-estreito">
            <header className="painel-topo">
              <div>
                <p className="painel-sobre">
                  Identidade
                </p>
                <h2>{sessao.user ? 'Minha conta' : modoConta === 'inscrever' ? 'Inscrever-se'
                  : modoConta === 'esqueci' ? 'Esqueci minha senha' : modoConta === 'redefinir' ? 'Nova senha' : 'Entrar'}</h2>
              </div>

              <button
                type="button"
                className="botao-discreto"
                onClick={fecharPainel}
              >
                Fechar <span aria-hidden="true">×</span>
              </button>
            </header>

            <Conta
              user={sessao.user}
              carregando={sessao.carregando}
              erroSessao={sessao.erro}
              modo={modoConta}
              tokenRedefinicao={tokenRedefinicao}
              aoTrocarModo={setModoConta}
              aoAutenticar={autenticar}
              aoSair={sair}
              aoSessaoEncerrada={sessaoEncerrada}
              aoAbrirColecao={() => abrirAlbum()}
              aoAbrirQr={() => setPainel('portais')}
            />
          </div>
        </section>
      )}

      {painel === 'album' && (
        <Contencao aoFalhar={fecharPainel}>
          <Suspense fallback={<p className="carregando-painel" role="status">Abrindo o álbum…</p>}>
            <Album
              aoFechar={fecharPainel}
              usuario={sessao.user}
              carta={cartaAlbum}
              aoEntrar={APRESENTACAO ? undefined : (modo) => abrirConta(modo)}
              temporaria={APRESENTACAO ? temporaria ?? TEMPORARIA_VAZIA : undefined}
            />
          </Suspense>
        </Contencao>
      )}
    </main>
  )
}

function PainelTeclado({ aoFechar }: { aoFechar: () => void }) {
  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape' && !(evento.target as Element | null)?.closest?.('dialog')) aoFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  return null
}
