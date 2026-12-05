import { useEffect, useRef } from 'react'

// Aviso ao abrir a apresentação (só no build da apresentação). Diálogo modal nativo (<dialog> +
// showModal): o resto da página fica inerte enquanto ele está aberto, o foco fica dentro dele e Escape
// fecha como o botão. Dispensado, não volta enquanto a página estiver aberta; o estado fica só na
// memória da página (App.tsx), então atualizar ou abrir outra aba mostra o aviso de novo.
// Fechar o aviso não liga a câmera nem sorteia nada.
export default function AvisoApresentacao({ aoFechar }: { aoFechar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const botao = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const d = dialogo.current
    if (d && !d.open) d.showModal()
    botao.current?.focus()
  }, [])

  return (
    <dialog
      ref={dialogo}
      className="aviso-apresentacao"
      aria-labelledby="aviso-apresentacao-titulo"
      aria-describedby="aviso-apresentacao-texto"
      onCancel={evento => { evento.preventDefault(); aoFechar() }}
    >
      <p className="aviso-apresentacao-sobre" aria-hidden="true">Apresentação · progresso temporário</p>
      <h2 id="aviso-apresentacao-titulo">Modo de testes do Baú das Lendas</h2>
      <div id="aviso-apresentacao-texto">
        <p>
          Esta é uma versão de demonstração do site para apresentação. Não é necessário criar conta
          e você pode abrir vários baús.
        </p>
        <p>
          Seu progresso é temporário: as cartas serão apagadas ao atualizar a página ou fechar esta aba.
        </p>
      </div>
      <button ref={botao} type="button" className="botao-ritual aviso-apresentacao-botao" onClick={aoFechar}>
        Entendi, continuar
      </button>
    </dialog>
  )
}
