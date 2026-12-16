import { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { api, type User } from './api'
import { BASE_PUBLICA, CAMINHO_RA, URL_QR_TESTE, urlQrDaConta } from './urls'

// Painel "QR do baú" (/?qr=1; o antigo /?portais=1 também chega aqui).
// Os dois QR fixos (site e câmera) foram substituídos por um QR por conta + um QR de teste.
const aviso =
  import.meta.env.DEV && !/^https:\/\//.test(BASE_PUBLICA)
    ? 'QR provisório: defina VITE_PUBLIC_URL com o endereço HTTPS público antes de ler pelo celular.'
    : ''

type Props = { user: User | null; carregando: boolean; aoFechar: () => void; aoEntrar: () => void }

function Selo({ valor, titulo, rotulo }: { valor: string; titulo: string; rotulo: string }) {
  return (
    <div className="portal-qr">
      <QRCodeSVG value={valor} size={208} level="M" marginSize={3} fgColor="#000000" bgColor="#FFFFFF" title={titulo} aria-label={rotulo} />
    </div>
  )
}

export default function Portais({ user, carregando, aoFechar, aoEntrar }: Props) {
  const fechar = useRef<HTMLButtonElement>(null)
  const [codigo, setCodigo] = useState<{ dono: string; valor: string } | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    fechar.current?.focus()
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(e.target as Element | null)?.closest?.('dialog')) aoFechar() }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  // O código vem do servidor e é sempre o mesmo para a conta; nada fica salvo no navegador.
  useEffect(() => {
    if (!user) return
    let ativo = true
    setErro('')
    api<{ token: string }>('/qr')
      .then(r => { if (ativo) setCodigo({ dono: user.id, valor: r.token }) })
      .catch(e => { if (ativo) setErro((e as Error).message) })
    return () => { ativo = false }
  }, [user])
  const meu = user && codigo?.dono === user.id ? codigo.valor : null

  return (
    <section className="painel portais" role="dialog" aria-modal="true" aria-label="QR do baú">
      <div className="painel-interno portais-folha">
        <header className="painel-topo">
          <div>
            <p className="painel-sobre">Um QR por conta</p>
            <h2>QR do baú</h2>
          </div>
          <button ref={fechar} type="button" className="botao-discreto" onClick={aoFechar}>
            Fechar <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="portais-selos">
          <article className="portal-selo portal-conta">
            <span className="portal-numero">Seu QR</span>
            {carregando ? <p role="status">Consultando sua sessão…</p>
              : !user ? <>
                <h3>Entre para ver o seu</h3>
                <p>Cada conta tem o próprio QR do baú. É ele que a câmera precisa ler para abrir o seu baú.</p>
                <button type="button" className="botao-ritual" onClick={aoEntrar}>Entrar ou inscrever-se</button>
              </>
              : meu ? <>
                <Selo valor={urlQrDaConta(meu)} titulo={`QR do baú de ${user.username}`} rotulo="QR do baú da sua conta" />
                <h3>Baú de {user.username}</h3>
                <p>Imprima ou deixe este QR em outra tela e aponte a câmera para ele, logado nesta conta. Ele só abre o baú desta conta.</p>
                <a className="botao-ritual" href={CAMINHO_RA}>Abrir a câmera <span aria-hidden="true">↗</span></a>
              </>
              : <p role="status">{erro || 'Gerando o seu QR…'}</p>}
          </article>

          <article className="portal-selo portal-teste">
            <span className="portal-numero">QR de teste</span>
            <Selo valor={URL_QR_TESTE} titulo="QR de teste de leitura" rotulo="QR de teste de leitura" />
            <h3>Teste de leitura</h3>
            <p>Serve só para conferir se a câmera está lendo bem (luz, distância, foco). Nunca abre o baú nem entrega carta.</p>
          </article>
        </div>

        <p className="portais-nota">
          Guarde o seu QR como guarda a senha de um cadeado: sem entrar na conta ele não abre nada,
          mas é só seu. Se alguém usar o QR de outra conta, a câmera avisa e o servidor recusa.
        </p>
        {aviso && <p className="portais-nota portais-dev">{aviso}</p>}

        <button type="button" className="botao-discreto portais-imprimir" onClick={() => window.print()}>
          Imprimir
        </button>
      </div>
    </section>
  )
}
