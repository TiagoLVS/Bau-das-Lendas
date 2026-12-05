import { memo, useCallback, useEffect, useLayoutEffect, type ComponentProps, type Ref, useMemo, useRef, useState } from 'react'
import HTMLFlipBook, { type BookSnapshot, type FlipBookHandle } from '@gullabs/react-flipbook'
import { lendas, type Lenda } from './data/lendas'
import './album.css'
import { api, type AlbumResult, type User } from './api'
import LegendImage from './LegendImage'
import IllustratedCard from './IllustratedCard'
import { recurso } from './caminhos'
// @ts-expect-error módulo público compartilhado com as páginas estáticas e a RA
import { anexarInclinacao } from '../public/card-tilt.js'
// @ts-expect-error módulo público compartilhado com a carta revelada na câmera
import { toqueParaVirar } from '../public/toque-carta.js'

const RARIDADES: Record<string, string> = { comum: 'Comum', rara: 'Rara', lendaria: 'Lendária' }

const POR_FOLHA = 6
const FOLHAS = Math.ceil(lendas.length / POR_FOLHA)

const tres = (n: number) => String(n).padStart(3, '0')

type FolhaProps = {
  indice: number
  grupo: Lenda[]
  coletadas: Set<string>
  aoAbrir: (lenda: Lenda) => void
}

// O motor do livro controla a raiz de cada folha; todo o conteúdo fica nos wrappers internos.
const Folha = memo(function Folha({ indice, grupo, coletadas, aoAbrir, ref }: FolhaProps & { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref}>
      <div className="folha">
        <div className="folha-moldura">
          <div className="folha-cabecalho">
            <span>Registros esquecidos</span>
            <span>{String(indice + 1).padStart(2, '0')}</span>
          </div>

          <div className="folha-posicoes">
            {grupo.map(lenda => {
              const encontrada = coletadas.has(lenda.id)
              return (
                <Posicao
                  type="button"
                  key={lenda.id}
                  className={`posicao ${encontrada ? 'revelada' : 'selada'}`}
                  data-posicao={lenda.numero}
                  encontrada={encontrada}
                  onClick={() => aoAbrir(lenda)}
                  aria-label={encontrada ? `Abrir carta ${lenda.nome}` : `Posição ${lenda.numero} ainda selada`}
                >
                  {encontrada ? (
                    <>
                      {lenda.imagem ? (
                        <LegendImage id={lenda.id} src={lenda.imagem} alt={`Ilustração de ${lenda.nome}`} sizes="(max-width: 600px) 30vw, 180px" draggable={false} />
                      ) : (
                        <span className="posicao-sigilo">✧</span>
                      )}
                      <strong>{lenda.nome}</strong>
                    </>
                  ) : (
                    <>
                      <span className="posicao-sigilo">◈</span>
                      <small>{tres(lenda.numero)}</small>
                    </>
                  )}
                </Posicao>
              )
            })}
          </div>

          <div className="folha-rodape">Baú das Lendas · MMXXVI</div>
        </div>
      </div>
    </div>
  )
})

function Posicao({ encontrada, children, ...props }: ComponentProps<'button'> & { encontrada: boolean; 'data-posicao': number }) {
  // Posições seladas são papel: o gesto pode começar nelas sem ser bloqueado como botão.
  return encontrada ? <button {...props}>{children}</button>
    : <div className={props.className} data-posicao={props['data-posicao']} aria-label={props['aria-label']} aria-disabled="true">{children}</div>
}

type AlbumProps = {
  aoFechar: () => void
  usuario?: User | null
  // Carta pedida pela casa (quadro ou "VER NO ÁLBUM"): abre a leitura se já foi conquistada.
  carta?: string | null
  aoEntrar?: (modo: 'entrar' | 'inscrever') => void
  // Modo de apresentação: coleção da aba (memória da página principal), sem API nem conta.
  temporaria?: { cartas: Lenda[]; progresso: AlbumResult['progress'] }
}

const AVISO_APRESENTACAO_VAZIA = 'Nenhuma carta nesta apresentação ainda. Abra a Câmera, aponte para o QR da apresentação e toque em ABRIR BAÚ.'

export default function Album({ aoFechar, usuario, carta = null, aoEntrar, temporaria }: AlbumProps) {
  // Apresentação (etapa 10.4): a coleção da aba já está pronta ao abrir o Álbum, então o primeiro quadro
  // já a mostra. Antes, o estado começava vazio e só era preenchido num efeito depois da pintura: por
  // um instante aparecia "—/60 · Nenhum registro descoberto" com a coleção completa. No site normal
  // (sem `temporaria`), os valores iniciais continuam os de carregamento até a API responder.
  const [coletadas, setColetadas] = useState<Set<string>>(() => new Set(temporaria?.cartas.map(c => c.id)))
  const [descobertas, setDescobertas] = useState<Map<string, Lenda>>(() => new Map(temporaria?.cartas.map(c => [c.id, c] as const)))
  const [mensagem, setMensagem] = useState(() => temporaria ? (temporaria.cartas.length ? '' : AVISO_APRESENTACAO_VAZIA) : 'Consultando sua coleção…')
  const [semSessao, setSemSessao] = useState(false)
  const [progresso, setProgresso] = useState<AlbumResult['progress'] | null>(() => temporaria?.progresso ?? null)
  const [selecionada, setSelecionada] = useState<Lenda | null>(null)
  const [face, setFace] = useState(0)
  const [visiveis, setVisiveis] = useState<number[]>([0])
  const fecharRef = useRef<HTMLButtonElement>(null)
  const mesaRef = useRef<HTMLDivElement>(null)
  const [larguraMinima, setLarguraMinima] = useState(230)
  const selecionadaRef = useRef<Lenda | null>(null)
  selecionadaRef.current = selecionada
  const inclinacaoRef = useRef<HTMLDivElement>(null)
  const controleInclinacaoRef = useRef<HTMLDivElement>(null)
  const idSelecionada = selecionada?.id
  const livroRef = useRef<FlipBookHandle | null>(null)
  const [livroPronto, setLivroPronto] = useState(false)
  const [avisoCarta, setAvisoCarta] = useState('')
  const cartaAplicada = useRef<string | null>(null)

  // Inclinação só na carta em foco; listeners removidos ao fechar ou trocar de carta.
  useEffect(() => {
    if (!idSelecionada || !inclinacaoRef.current || !controleInclinacaoRef.current) return
    const inclinacao = anexarInclinacao(inclinacaoRef.current, controleInclinacaoRef.current)
    return () => inclinacao.destruir()
  }, [idSelecionada])

  // Tocar/clicar na carta vira uma face (o toque que abriu a carta, arrastar, rolar o relato,
  // selecionar texto e links não viram: public/toque-carta.js). Teclado: botão "… para virar".
  // Instalado antes da pintura (etapa 10.4): com useEffect, a carta aparecia ~13 ms antes de responder.
  const virarCarta = useCallback(() => setFace(f => (f + 1) % 3), [])
  useLayoutEffect(() => {
    if (!idSelecionada || !inclinacaoRef.current) return
    return toqueParaVirar(inclinacaoRef.current, virarCarta)
  }, [idSelecionada, virarCarta])

  useEffect(() => {
    const mesa = mesaRef.current
    if (!mesa) return
    const medir = () => setLarguraMinima(Math.min(230, Math.max(100, Math.floor((mesa.clientHeight - 64) * 360 / 520))))
    medir()
    const observer = new ResizeObserver(medir)
    observer.observe(mesa)
    return () => observer.disconnect()
  }, [])

  // Apresentação: a coleção chega pronta (e muda ao reiniciar); nenhuma consulta à API.
  const modoTemporario = Boolean(temporaria)
  useEffect(() => {
    if (!temporaria) return
    const ids = new Set(temporaria.cartas.map(c => c.id))
    setColetadas(ids)
    setDescobertas(new Map(temporaria.cartas.map(c => [c.id, c])))
    setProgresso(temporaria.progresso)
    setSelecionada(atual => (atual && ids.has(atual.id) ? atual : null))
    setSemSessao(false)
    setMensagem(temporaria.cartas.length ? '' : AVISO_APRESENTACAO_VAZIA)
  }, [temporaria])

  useEffect(() => {
    if (modoTemporario) return
    let active = true
    let version = 0
    const atualizar = async () => {
      const current = ++version
      setSelecionada(null); setColetadas(new Set()); setDescobertas(new Map()); setProgresso(null)
      setMensagem('Consultando sua coleção…')
      try {
        const album = await api<AlbumResult>('/album')
        if (!active || current !== version) return
        const cards = album.positions.flatMap(p => p.unlocked && p.legend ? [p.legend] : [])
        setColetadas(new Set(cards.map(c => c.id)))
        setDescobertas(new Map(cards.map(c => [c.id, c])))
        setProgresso(album.progress)
        setMensagem(''); setSemSessao(false)
      } catch (error) {
        if (!active || current !== version) return
        setColetadas(new Set()); setDescobertas(new Map()); setSelecionada(null)
        setProgresso(null)
        setSemSessao((error as { status?: number }).status === 401)
        setMensagem((error as Error).message)
      }
    }
    void atualizar()
    window.addEventListener('focus', atualizar)
    window.addEventListener('bau-auth-change', atualizar)
    const aoVisivel = () => { if (document.visibilityState === 'visible') void atualizar() }
    document.addEventListener('visibilitychange', aoVisivel)
    return () => {
      active = false
      window.removeEventListener('focus', atualizar)
      window.removeEventListener('bau-auth-change', atualizar)
      document.removeEventListener('visibilitychange', aoVisivel)
    }
  }, [modoTemporario])

  useEffect(() => {
    fecharRef.current?.focus()
    const aoTeclar = (e: KeyboardEvent) => {
      // Escape dentro de um <dialog> nativo (ex.: aviso da apresentação) é dele: não fecha o livro junto.
      if (e.key !== 'Escape' || (e.target as Element | null)?.closest?.('dialog')) return
      e.stopPropagation()
      if (selecionadaRef.current) setSelecionada(null)
      else aoFechar()
    }
    window.addEventListener('keydown', aoTeclar, true)
    return () => window.removeEventListener('keydown', aoTeclar, true)
  }, [aoFechar])

  const abrirCarta = useMemo(
    () => (lenda: Lenda) => {
      setSelecionada(descobertas.get(lenda.id) ?? null)
      setFace(0)
    },
    [descobertas],
  )

  // Elementos estáveis: reconstruí-los durante o giro desmontaria o livro.
  const folhas = useMemo(
    () =>
      Array.from({ length: FOLHAS }, (_, i) => (
        <Folha
          key={i}
          indice={i}
          grupo={lendas.slice(i * POR_FOLHA, (i + 1) * POR_FOLHA).map(l => descobertas.get(l.id) ?? l)}
          coletadas={coletadas}
          aoAbrir={abrirCarta}
        />
      )),
    [coletadas, descobertas, abrirCarta],
  )

  // Inclua AS CAPAS no memo: onLoaded causa render; recriar children aqui
  // recarregaria as folhas durante a dobra e poderia disparar outro onLoaded.
  const paginas = useMemo(() => [
    <div key="capa"><div className="capa">
      <span className="lombada" aria-hidden="true" />
      <div className="capa-corpo">
        <span className="capa-ornamento" aria-hidden="true">✦</span>
        <small>Archivum Umbrarum</small>
        <h3>Grimório<br />dos<br />Esquecidos</h3>
        <span className="capa-selo" aria-hidden="true">◈</span><p>Baú das Lendas</p>
      </div>
    </div></div>,
    ...folhas,
    <div key="contracapa"><div className="capa contracapa">
      <span className="lombada lombada-direita" aria-hidden="true" />
      <div className="capa-corpo"><span className="capa-selo" aria-hidden="true">◈</span>
        <p>O esquecimento é a última morte</p></div>
    </div></div>,
  ], [folhas])
  const sincronizar = useCallback((s: BookSnapshot) => setVisiveis(s.visiblePages), [])
  const aoCarregar = useCallback((s: BookSnapshot) => { setVisiveis(s.visiblePages); setLivroPronto(true) }, [])

  // Carta vinda da casa: conquistada → leitura no livro; ainda não → folha da posição lacrada.
  // Nunca concede carta: apenas consulta a coleção já carregada da API.
  useEffect(() => {
    if (!carta || !livroPronto || (!progresso && !semSessao) || cartaAplicada.current === carta) return
    const lenda = lendas.find(l => l.id === carta)
    cartaAplicada.current = carta
    if (!lenda) return
    livroRef.current?.turnToPage(Math.floor((lenda.numero - 1) / POR_FOLHA) + 1)
    if (!progresso) {
      setAvisoCarta(`${lenda.nome}: posição ${tres(lenda.numero)}. Entre na sua conta para ver se esta carta já está na sua coleção.`)
      return
    }
    const obtida = descobertas.get(lenda.id)
    if (obtida) { setSelecionada(obtida); setFace(0); setAvisoCarta('') }
    else setAvisoCarta(`${lenda.nome} ainda não está na ${modoTemporario ? 'coleção desta apresentação' : 'sua coleção'}: a posição ${tres(lenda.numero)} continua lacrada. Abra o baú pela câmera para descobrir cartas.`)
  }, [carta, livroPronto, progresso, semSessao, descobertas, modoTemporario])
  const ultima = FOLHAS + 1
  const onde = visiveis.includes(0)
    ? 'Capa'
    : visiveis.includes(ultima)
      ? 'Contracapa'
      : `Folhas ${visiveis.join(' e ')} de ${FOLHAS}`

  const total = progresso?.obtained ?? 0
  const tamanho = progresso?.total ?? lendas.length

  return (
    <section className="grimorio" role="dialog" aria-modal="true" aria-label="Grimório dos Esquecidos">
      <div className="grimorio-vinheta" aria-hidden="true" />

      <header className="grimorio-topo">
        <div>
          <p className="grimorio-sobretitulo">{modoTemporario ? 'Coleção desta apresentação · temporária' : 'Coleção particular'}</p>
          <h2>Grimório dos Esquecidos</h2>
        </div>
        <button ref={fecharRef} type="button" className="grimorio-fechar" onClick={aoFechar}>
          Fechar <span aria-hidden="true">×</span>
        </button>
      </header>

      <div className="grimorio-progresso" aria-live="polite">
        <strong>
          {progresso ? `${total}/${tamanho}` : '—/60'}
        </strong>
        <span className="grimorio-trilho" aria-hidden="true">
          <i style={{ width: `${(total / tamanho) * 100}%` }} />
        </span>
        <span>{total === 0 ? 'Nenhum registro descoberto' : `${total === 1 ? 'registro descoberto' : 'registros descobertos'}`}</span>
      </div>
      {mensagem && (
        <p className="grimorio-aviso" role="status">
          {semSessao && !usuario ? 'Entre na sua conta para ver as cartas que você conquistou.' : mensagem}{' '}
          {semSessao && aoEntrar ? (
            <>
              <button type="button" className="grimorio-acao" onClick={() => aoEntrar('entrar')}>Entrar</button>
              {' · '}
              <button type="button" className="grimorio-acao" onClick={() => aoEntrar('inscrever')}>Inscrever-se</button>
            </>
          ) : semSessao ? (
            <a href={recurso('/?conta=1&retorno=album')}>Entrar</a>
          ) : !modoTemporario && mensagem !== 'Consultando sua coleção…' ? (
            <button type="button" className="grimorio-acao" onClick={() => window.dispatchEvent(new Event('bau-auth-change'))}>Tentar novamente</button>
          ) : null}
        </p>
      )}

      {avisoCarta && <p className="grimorio-aviso" role="status">{avisoCarta}</p>}

      <div className="grimorio-mesa" ref={mesaRef}>
        <div className="grimorio-livro">
          <HTMLFlipBook
            ref={livroRef}
            width={360}
            height={520}
            sizing="responsive"
            minWidth={larguraMinima}
            maxWidth={420}
            minHeight={Math.round(larguraMinima * 520 / 360)}
            maxHeight={600}
            hardCovers
            drawShadow
            maxShadowOpacity={0.6}
            flippingTime={1000}
            pageBackground="#b9a888"
            flipOnClick="corners"
            foldCornerOnHover
            respectInteractiveContent
            allowTouchScroll={false}
            controls="visible"
            controlLabels={{ previous: 'Folha anterior', next: 'Próxima folha' }}
            aria-label="Grimório dos Esquecidos"
            roleDescription="livro"
            onLoaded={aoCarregar}
            onPageChange={sincronizar}
          >
            {paginas}
          </HTMLFlipBook>
        </div>
      </div>

      <p className="grimorio-indicacao">
        {onde} · Arraste o canto da folha ou use as setas
        {' · '}
        {/* Na apresentação, em outra aba: trocar de página aqui descartaria a coleção da aba. */}
        <a href={recurso('/casa/cartas.html?carta=saci-perere')} {...(modoTemporario ? { target: '_blank', rel: 'noopener' } : {})}>
          Saci Pererê em exposição
        </a>
      </p>

      {selecionada && (
        <div className="inspecao" onClick={() => setSelecionada(null)}>
          <div
            className="inspecao-carta"
            role="dialog"
            aria-modal="true"
            aria-label={`Carta ${selecionada.nome}`}
            onClick={e => e.stopPropagation()}
          >
            <div className="inspecao-topo">
              <small>
                Registro {tres(selecionada.numero)} · Face {face + 1} de 3
              </small>
              <button type="button" className="inspecao-fechar" onClick={() => setSelecionada(null)} autoFocus>
                Fechar <span aria-hidden="true">×</span>
              </button>
            </div>

            <div className="inspecao-inclinacao" ref={inclinacaoRef}>
            <div className="inspecao-face" key={`${selecionada.id}-${face}`}>
              {face === 0 && (
                <>
                  <h3>{selecionada.nome}</h3>
                  <div className="inspecao-arte">
                    {selecionada.imagem ? (
                      <IllustratedCard legend={selecionada} />
                    ) : (
                      <span aria-hidden="true">✧</span>
                    )}
                  </div>
                  <p className="inspecao-origem">{selecionada.origem}</p>
                  <dl className="inspecao-atributos">
                    <div>
                      <dt>Ameaça</dt>
                      <dd>{selecionada.ameaca ?? '—'}{selecionada.ameaca !== null && <small>/100</small>}</dd>
                    </div>
                    <div>
                      <dt>Encontro</dt>
                      <dd>{selecionada.encontro ?? '—'}{selecionada.encontro !== null && <small>/10</small>}</dd>
                    </div>
                    {/* Raridade do jogo (texto fora da arte; vem da API, public/raridades.json). */}
                    {RARIDADES[(selecionada as { raridade?: string }).raridade ?? ''] && (
                      <div className="inspecao-raridade">
                        <dt>Raridade</dt>
                        <dd>{RARIDADES[(selecionada as { raridade?: string }).raridade ?? '']}</dd>
                      </div>
                    )}
                  </dl>
                </>
              )}

              {face === 1 && (
                <>
                  <h3>O relato</h3>
                  <div className="inspecao-historia">
                    {selecionada.historia.split(/\n\n+/).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    {selecionada.fontes && selecionada.fontes.length > 0 && (
                      <div className="inspecao-fontes">
                        <span>Fontes</span>
                        <ul>
                          {selecionada.fontes.map((fonte, i) => (
                            <li key={i}>
                              {fonte.url ? <a href={fonte.url} target="_blank" rel="noreferrer">{fonte.titulo}</a> : fonte.titulo}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </>
              )}

              {face === 2 && (
                <div className="inspecao-verso">
                  <span aria-hidden="true">◈</span>
                  <h3>
                    Baú
                    <br />
                    das Lendas
                  </h3>
                  <p>O esquecimento é a última morte.</p>
                </div>
              )}
            </div>
            </div>

            <div className="inspecao-controles">
              <div className="inspecao-pontos" role="group" aria-label="Faces da carta">
                {[0, 1, 2].map(n => (
                  <button
                    type="button"
                    key={n}
                    className={n === face ? 'ativo' : ''}
                    aria-label={`Face ${n + 1}`}
                    aria-pressed={n === face}
                    onClick={() => setFace(n)}
                  />
                ))}
              </div>
              <button
                type="button"
                className="inspecao-virar-legenda"
                onClick={virarCarta}
              >
                <span className="legenda-toque">Toque na carta para virar</span>
                <span className="legenda-clique">Clique na carta para virar</span>
              </button>
            </div>
            <div className="inspecao-movimento" ref={controleInclinacaoRef} />
          </div>
        </div>
      )}
    </section>
  )
}
