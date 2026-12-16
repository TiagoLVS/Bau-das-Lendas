import { useEffect, useState } from 'react'
import type { Progresso } from './colecao-temporaria.js'

// Lado direito do cabeçalho na apresentação (no lugar de Entrar/Inscrever-se): aviso discreto do
// modo e do progresso temporário, e "Reiniciar" com confirmação. Com a coleção completa, reinicia
// direto ("Reiniciar apresentação").
export default function ControlesApresentacao({ progresso, aoReiniciar }: { progresso: Progresso; aoReiniciar: () => void }) {
  const [confirmando, setConfirmando] = useState(false)
  const vazia = progresso.obtained === 0
  useEffect(() => { if (vazia) setConfirmando(false) }, [vazia])

  return (
    <div className="menu-conta menu-apresentacao">
      {confirmando ? (
        <>
          <span className="selo-apresentacao" role="status">
            <span className="selo-apresentacao-modo">Apagar as {progresso.obtained} cartas desta aba?</span>
          </span>
          <button type="button" className="menu-reiniciar menu-reiniciar-sim" onClick={() => { setConfirmando(false); aoReiniciar() }}>
            Reiniciar
          </button>
          <button type="button" className="menu-reiniciar-cancelar" onClick={() => setConfirmando(false)} autoFocus>
            Cancelar
          </button>
        </>
      ) : (
        <>
          <span className="selo-apresentacao" title="As cartas ficam só nesta aba: atualizar ou fechar a página começa do zero.">
            <span className="selo-apresentacao-modo">Modo de apresentação</span>
            <small aria-live="polite">Progresso temporário · {progresso.obtained}/{progresso.total}</small>
          </span>
          <button
            type="button"
            className="menu-reiniciar"
            disabled={vazia}
            onClick={() => (progresso.complete ? aoReiniciar() : setConfirmando(true))}
          >
            {progresso.complete ? 'Reiniciar apresentação' : 'Reiniciar'}
          </button>
        </>
      )}
    </div>
  )
}
