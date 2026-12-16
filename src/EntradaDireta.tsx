// Etapa 16 — peças da entrada: resumo da coleção (progresso + última carta recebida) e diagnóstico
// discreto da versão publicada. Nada aqui carrega a casa (public/casa/): a única imagem é a ilustração da
// carta, nos caminhos compartilhados com o Álbum (/casa/img/cartas/).
import { useEffect, useRef, useState } from 'react'
import LegendImage from './LegendImage'
import { recurso } from './caminhos'
import { CONSULTAS_EXPERIENCIA, EXPERIENCIA } from './experiencia'

export type CartaResumo = { id: string; nome: string; numero: number; imagem?: string | null; origem?: string }
export type ResumoColecao = { obtidas: number; total: number; ultima: CartaResumo | null }

const doisDigitos = (n: number) => String(n).padStart(2, '0')

// Estados: visitante (semConta) · ainda não sabemos (resumo null, sem erro: conta ou consulta carregando →
// nada é mostrado, para não piscar um vazio falso) · erro (aviso + "Tentar novamente"; se havia um resumo
// válido da mesma conta, ele continua visível com o aviso) · sucesso (contador e última carta ou "nenhuma").
export function ResumoDaColecao({ resumo, semConta, erro, consultando, aoTentarDeNovo, aoAbrirCarta, aoEntrar, inerte }: {
  resumo: ResumoColecao | null
  semConta?: boolean
  erro?: boolean
  consultando?: boolean
  aoTentarDeNovo?: () => void
  aoAbrirCarta: (id: string) => void
  aoEntrar?: () => void
  inerte?: boolean
}) {
  const tab = inerte ? -1 : undefined
  if (semConta) {
    return (
      <section className="resumo-colecao" aria-label="Sua coleção">
        <p className="resumo-vazio">Entre na sua conta para guardar as cartas que o baú revelar.</p>
        {aoEntrar && <button type="button" className="botao-discreto resumo-entrar" onClick={aoEntrar} tabIndex={tab}>Entrar</button>}
      </section>
    )
  }
  const aviso = erro ? (
    <div className="resumo-erro" role="alert">
      <p>Não foi possível carregar sua coleção.</p>
      {aoTentarDeNovo && (
        <button type="button" className="botao-discreto resumo-tentar" onClick={aoTentarDeNovo} tabIndex={tab}
          disabled={consultando} aria-busy={consultando || undefined}>
          {consultando ? 'Tentando…' : 'Tentar novamente'}
        </button>
      )}
    </div>
  ) : null
  if (!resumo) {
    if (aviso) return <section className="resumo-colecao" aria-label="Sua coleção" aria-busy={consultando || undefined}>{aviso}</section>
    return <section className="resumo-colecao resumo-carregando" aria-label="Sua coleção" aria-busy="true" />
  }
  const { obtidas, total, ultima } = resumo
  return (
    <section className="resumo-colecao" aria-label="Sua coleção" aria-busy={consultando || undefined}>
      {aviso}
      <p className="resumo-progresso">
        <strong>{obtidas}</strong><span>/{total}</span> <small>{obtidas === 1 ? 'carta na coleção' : 'cartas na coleção'}</small>
      </p>
      {ultima ? (
        <button type="button" className="resumo-ultima" onClick={() => aoAbrirCarta(ultima.id)} tabIndex={tab}
          aria-label={`Última carta recebida: ${ultima.nome}, registro ${doisDigitos(ultima.numero)}. Abrir no Álbum`}>
          <span className="resumo-ultima-arte" aria-hidden="true">
            {ultima.imagem
              ? <LegendImage id={ultima.id} src={ultima.imagem} alt="" sizes="64px" draggable={false} />
              : <span className="resumo-ultima-sigilo">✦</span>}
          </span>
          <span className="resumo-ultima-texto">
            <small>Última carta · {doisDigitos(ultima.numero)}/60</small>
            <span className="resumo-ultima-nome">{ultima.nome}</span>
          </span>
          <span className="resumo-ultima-seta" aria-hidden="true">→</span>
        </button>
      ) : (
        <p className="resumo-vazio">Nenhuma carta ainda. Abra a câmera, aponte para o QR do baú e toque para abrir: a primeira lenda aparece aqui.</p>
      )}
    </section>
  )
}

// Diagnóstico discreto: confirma QUAL versão está publicada (versao.json, gravado pelo build) e qual
// experiência o aparelho recebeu. versao.json só é pedido quando o diálogo abre. Nada é gravado nem enviado.
type Versao = { commit: string; alteracoesLocais: boolean; gerado: string; modo: string }
export function DiagnosticoVersao({ inerte }: { inerte?: boolean }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [versao, setVersao] = useState<Versao | 'erro' | null>(null)
  const [aberto, setAberto] = useState(false)
  useEffect(() => {
    if (!aberto || versao) return
    let vivo = true
    fetch(recurso('/versao.json'), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(Error(String(r.status)))))
      .then(v => { if (vivo) setVersao(v as Versao) })
      .catch(() => { if (vivo) setVersao('erro') })
    return () => { vivo = false }
  }, [aberto, versao])
  const abrir = () => { setAberto(true); dialogo.current?.showModal() }
  const linhas: [string, string][] = [
    ['Versão', versao === null ? 'consultando…' : versao === 'erro' ? 'sem versao.json (servidor de desenvolvimento?)'
      : `${versao.commit}${versao.alteracoesLocais ? ' + alterações locais' : ''} · ${String(versao.gerado).replace('T', ' ').slice(0, 16)} UTC · ${versao.modo}`],
    ['Experiência', EXPERIENCIA === 'direta' ? 'direta (toque: entrada, Álbum e Câmera, sem casa)' : 'computador (casa disponível)'],
    ...Object.entries(CONSULTAS_EXPERIENCIA).map(([k, v]) => [k, String(v)] as [string, string]),
    ['Tela', `${window.innerWidth}×${window.innerHeight} · DPR ${window.devicePixelRatio}`],
  ]
  return (
    <>
      <button type="button" className="diagnostico-botao" onClick={abrir} tabIndex={inerte ? -1 : undefined}
        aria-haspopup="dialog">Versão</button>
      <dialog ref={dialogo} className="diagnostico-dialogo" aria-labelledby="diagnostico-titulo"
        onClose={() => setAberto(false)} onClick={ev => { if (ev.target === dialogo.current) dialogo.current?.close() }}>
        <h2 id="diagnostico-titulo">Diagnóstico</h2>
        <dl>
          {linhas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <form method="dialog"><button type="submit" className="botao-ritual" autoFocus>Fechar</button></form>
      </dialog>
    </>
  )
}
