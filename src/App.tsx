import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import Conta, { capturarTokenDeRedefinicao, type ModoConta } from './Conta'
import { api, notifyAuth, type User } from './api'
import { CAMINHO_RA } from './urls'

// O livro e os marcadores só carregam quando forem abertos.
const Album = lazy(() => import('./Album'))
const Portais = lazy(() => import('./Portais'))

const Laboratorio =
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get('assombracoes') === '1'
    ? lazy(() => import('./experience/hauntings/HauntingPanel'))
    : null

type Painel = 'album' | 'portais' | 'conta' | null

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
// vez em imagem (public/entrada/), e dois castiçais com velas nas laterais em CSS/SVG.
// Nada de WebGL, iframe, áudio ou laço da casa nesta tela.
function Castical({ lado }: { lado: 'esquerda' | 'direita' }) {
  return (
    <div className={`castical castical-${lado}`}>
      <span className="castical-halo" />
      <span className="vela-chama" />
      <svg viewBox="0 0 60 160" className="castical-peca" focusable="false">
        <defs>
          <linearGradient id={`cera-${lado}`} x1="0" x2="1">
            <stop offset="0" stopColor="#7d6f5c" /><stop offset=".45" stopColor="#e9dcc0" /><stop offset="1" stopColor="#5e5244" />
          </linearGradient>
          <linearGradient id={`bronze-${lado}`} x1="0" x2="1">
            <stop offset="0" stopColor="#2c2016" /><stop offset=".5" stopColor="#8a6a3f" /><stop offset="1" stopColor="#24190f" />
          </linearGradient>
        </defs>
        <path d="M30 18 v-5" stroke="#1d1712" strokeWidth="1.4" />
        <path d="M23 20 Q30 16 37 20 V70 H23 Z" fill={`url(#cera-${lado})`} />
        <path d="M35 21 q2 9 0 14 q-2 3 -1 7" stroke="#f2e7cf" strokeWidth="2" fill="none" opacity=".7" />
        <ellipse cx="30" cy="72" rx="17" ry="4.5" fill={`url(#bronze-${lado})`} />
        <path d="M27 75 h6 l2 48 h-10 z" fill={`url(#bronze-${lado})`} />
        <ellipse cx="30" cy="98" rx="6" ry="3" fill={`url(#bronze-${lado})`} />
        <path d="M14 152 Q30 126 46 152 Z" fill={`url(#bronze-${lado})`} />
        <ellipse cx="30" cy="152" rx="17" ry="4" fill="#1a130d" />
      </svg>
    </div>
  )
}

function EntradaComVelas() {
  return (
    <div className="entrada-cena" aria-hidden="true">
      <div className="entrada-quadro">
        <Castical lado="esquerda" />
        <Castical lado="direita" />
      </div>
    </div>
  )
}

// Link de recuperação de senha (/?redefinir#token=…): lido uma única vez, ao carregar o
// módulo, e removido do endereço na hora (ver Conta.tsx). O token fica só nesta variável.
const tokenRedefinicao = capturarTokenDeRedefinicao()

function estadoInicial(): { painel: Painel; modo: ModoConta; carta: string | null } {
  const query = new URLSearchParams(window.location.search)
  const pedido = query.get('modo')
  const modo: ModoConta = pedido === 'inscrever' || pedido === 'esqueci' || pedido === 'redefinir' ? pedido : 'entrar'
  const carta = query.get('carta')
  if (query.has('conta')) return { painel: 'conta', modo, carta }
  // ?lendas era o dossiê independente, removido: o destino compatível é o próprio livro.
  if (query.has('album') || query.has('lendas')) return { painel: 'album', modo, carta }
  // QR do baú (um por conta + QR de teste); ?portais é o endereço antigo da mesma área.
  if (query.has('qr') || query.has('portais')) return { painel: 'portais', modo, carta }
  return { painel: null, modo, carta }
}

function useSessao() {
  const [estado, setEstado] = useState<{ user: User | null; carregando: boolean; erro: string }>(
    { user: null, carregando: true, erro: '' })

  const carregar = useCallback(async () => {
    try {
      const user = await api<User>('/auth/me')
      setEstado({ user, carregando: false, erro: '' })
    } catch (error) {
      const status = (error as { status?: number }).status
      setEstado({ user: null, carregando: false, erro: status === 401 ? '' : (error as Error).message })
    }
  }, [])

  useEffect(() => {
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

// Endereço da casa da main (public/casa/), em modo embutido: o cabeçalho é o deste app.
// z: posição da câmera virtual a retomar (estado leve guardado ao abrir o Álbum/conta).
function enderecoCasa(z: number | null) {
  const query = new URLSearchParams(window.location.search)
  const destino = new URLSearchParams({ embutido: '1' })
  const brilho = query.get('brilho') // modo projetor da casa
  if (brilho) destino.set('brilho', brilho)
  if (z !== null) destino.set('z', String(z))
  return `/casa/index.html?${destino}`
}

type EstadoCasa = 'carregando' | 'pronta' | 'erro'
const LIMITE_CARGA_MS = 25000

export default function App() {
  const inicial = useRef(estadoInicial()).current
  const [painel, setPainel] = useState<Painel>(inicial.painel)
  const [modoConta, setModoConta] = useState<ModoConta>(inicial.modo)
  const [cartaAlbum, setCartaAlbum] = useState<string | null>(inicial.carta)
  const [aviso, setAviso] = useState('')
  const sessao = useSessao()

  const menuRef = useRef<HTMLElement>(null)
  const siteRef = useRef<HTMLElement>(null)
  const casaRef = useRef<HTMLIFrameElement>(null)
  const entrarRef = useRef<HTMLButtonElement>(null)
  const retornoFoco = useRef<HTMLElement | null>(null)
  // A casa só existe depois de "Entrar na casa". Com um painel aberto ela é descarregada
  // (iframe removido) e volta, ao fechar, na mesma posição da câmera (zCasa).
  const [casaAberta, setCasaAberta] = useState(false)
  const [estadoCasa, setEstadoCasa] = useState<EstadoCasa>('carregando')
  const [tentativaCasa, setTentativaCasa] = useState(0)
  const zCasa = useRef<number | null>(null)
  const casaMontada = casaAberta && painel === null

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
    if (!casaMontada) return
    setEstadoCasa('carregando')
    const limite = window.setTimeout(() => setEstadoCasa(atual => (atual === 'carregando' ? 'erro' : atual)), LIMITE_CARGA_MS)
    return () => window.clearTimeout(limite)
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
    if (painel === null) { lembrarFoco(); lembrarCasa() }
    if (modo) setModoConta(modo)
    setPainel('conta')
  }, [painel])

  // Início: fecha painéis, descarrega a casa e volta à abertura leve.
  const inicio = () => {
    setPainel(null)
    setCasaAberta(false)
    zCasa.current = null
    retornoFoco.current = null
    window.requestAnimationFrame(() => entrarRef.current?.focus())
  }

  // Pedidos vindos da casa (mesma origem): abrir o livro numa carta, a conta ou a câmera.
  useEffect(() => {
    const aoReceber = (evento: MessageEvent) => {
      if (evento.origin !== window.location.origin || evento.source !== casaRef.current?.contentWindow) return
      const dados = evento.data as { bau?: boolean; tipo?: string; carta?: string; camZ?: number } | null
      if (!dados?.bau) return
      if (dados.tipo === 'estado' && typeof dados.camZ === 'number') zCasa.current = dados.camZ
      if (dados.tipo === 'pronta') { setEstadoCasa('pronta'); window.requestAnimationFrame(() => casaRef.current?.focus()) }
      if (dados.tipo === 'erro') setEstadoCasa('erro')
      if (dados.tipo === 'abrir-album') abrirAlbum(typeof dados.carta === 'string' ? dados.carta : null)
      if (dados.tipo === 'abrir-conta') abrirConta('entrar')
    }
    window.addEventListener('message', aoReceber)
    return () => window.removeEventListener('message', aoReceber)
  }, [abrirAlbum, abrirConta])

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

  return (
    <main
      ref={siteRef}
      className={`site${painel ? ' com-painel' : ''}`}
    >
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
            <a className="limiar-camera" href={CAMINHO_RA} tabIndex={painel ? -1 : undefined}>
              Abrir o baú pela câmera <span aria-hidden="true">↗</span>
            </a>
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
        />
      )}
      {casaMontada && estadoCasa !== 'pronta' && (
        <div className="casa-aviso" role="status" aria-live="polite">
          {estadoCasa === 'carregando' ? (
            <p>Abrindo a casa…</p>
          ) : (
            <>
              <p>Não foi possível abrir a casa. Confira a conexão e tente de novo.</p>
              <p>
                <button type="button" className="botao-ritual" onClick={tentarCasaDeNovo}>Tentar novamente</button>{' '}
                <button type="button" className="botao-discreto" onClick={inicio}>Voltar ao início</button>
              </p>
            </>
          )}
        </div>
      )}

      <header className="menu" ref={menuRef}>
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
          <a href={CAMINHO_RA}>Câmera</a>
        </nav>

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
        {aviso && <p className="menu-aviso" role="status">{aviso}</p>}
      </header>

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
              aoEntrar={(modo) => abrirConta(modo)}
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
      if (evento.key === 'Escape') aoFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  return null
}
