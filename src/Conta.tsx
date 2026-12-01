import { useState, type FormEvent } from 'react'
import { api, type User } from './api'
import { CAMINHO_RA } from './urls'

export type ModoConta = 'entrar' | 'inscrever'

type Props = {
  user: User | null
  carregando: boolean
  erroSessao: string
  modo: ModoConta
  aoTrocarModo: (modo: ModoConta) => void
  aoAutenticar: (user: User) => void
  aoSair: () => Promise<string | null>
  aoAbrirColecao: () => void
  aoAbrirQr: () => void
}

// Para onde voltar depois do login (links da RA, das cartas e da coleção).
function destinoRetorno() {
  const retorno = new URLSearchParams(window.location.search).get('retorno')
  return retorno === 'ritual' || retorno === 'cartas' || retorno === 'album' ? retorno : null
}

export default function Conta({ user, carregando, erroSessao, modo, aoTrocarModo, aoAutenticar, aoSair,
  aoAbrirColecao, aoAbrirQr }: Props) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const register = modo === 'inscrever'
  const retorno = destinoRetorno()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const body = { email: data.get('email'), password: data.get('password'),
      ...(register ? { username: data.get('username') } : {}) }
    setBusy(true); setMessage('')
    try {
      const autenticado = await api<User>(`/auth/${register ? 'register' : 'login'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      aoAutenticar(autenticado)
      if (retorno === 'ritual') window.location.assign(CAMINHO_RA)
      else if (retorno === 'cartas') window.location.assign('/casa/cartas.html')
      else if (retorno === 'album') aoAbrirColecao()
    } catch (error) {
      // 429: mostra quando tentar de novo (Retry-After); nada é reenviado automaticamente.
      const { message, status, retryAfter } = error as Error & { status?: number; retryAfter?: number | null }
      const quando = status === 429 && retryAfter
        ? ` Liberado por volta das ${new Date(Date.now() + retryAfter * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`
        : ''
      setMessage(message + quando)
    }
    finally { setBusy(false) }
  }

  async function logout() {
    setBusy(true); setMessage('')
    setMessage((await aoSair()) ?? '')
    setBusy(false)
  }

  if (carregando) return <div className="conta-texto"><p role="status">Consultando sua sessão…</p></div>

  return <div className="conta-texto">
    {user ? <>
      <p>Bem-vindo, {user.username}. Sua coleção está salva na sua conta.</p>
      <p><button type="button" className="botao-ritual" onClick={aoAbrirColecao}>Abrir minha coleção →</button></p>
      <p><button type="button" className="botao-discreto" onClick={aoAbrirQr}>Meu QR do baú →</button></p>
      <p><a className="botao-discreto" href={CAMINHO_RA}>Abrir a câmera e o baú →</a></p>
      <button type="button" className="botao-discreto" disabled={busy} onClick={logout}>Sair da conta</button>
    </> : <form onSubmit={submit} key={modo}>
      {retorno === 'ritual' && <p className="conta-retorno">Entre ou inscreva-se para abrir o baú. Depois, você volta para a câmera.</p>}
      {erroSessao && <p className="conta-retorno" role="status">{erroSessao}</p>}
      {register && <p><label>Nome<br /><input name="username" autoComplete="nickname" minLength={2} maxLength={80} required autoFocus /></label></p>}
      <p><label>E-mail<br /><input name="email" type="email" autoComplete="email" maxLength={254} required autoFocus={!register} /></label></p>
      <p><label>Senha (10 a 128 caracteres)<br /><input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={10} maxLength={128} required /></label></p>
      <button className="botao-ritual" disabled={busy}>{busy ? 'Aguarde…' : register ? 'Criar conta' : 'Entrar'}</button>
      <p><button type="button" className="botao-discreto" disabled={busy} onClick={() => { aoTrocarModo(register ? 'entrar' : 'inscrever'); setMessage('') }}>
        {register ? 'Já tenho conta' : 'Criar uma conta'}
      </button></p>
    </form>}
    <p role="status" aria-live="polite">{message}</p>
  </div>
}
