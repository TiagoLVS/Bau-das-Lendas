import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { api, type User } from './api'
import { CAMINHO_RA } from './urls'

export type ModoConta = 'entrar' | 'inscrever' | 'esqueci' | 'redefinir'

type Props = {
  user: User | null
  carregando: boolean
  erroSessao: string
  modo: ModoConta
  tokenRedefinicao: string | null
  aoTrocarModo: (modo: ModoConta) => void
  aoAutenticar: (user: User) => void
  aoSair: () => Promise<string | null>
  aoSessaoEncerrada: () => void
  aoAbrirColecao: () => void
  aoAbrirQr: () => void
}

export const CAMINHO_PRIVACIDADE = '/privacidade.html'

// Link de recuperação: /?redefinir#token=… O token fica só em memória (estado do React): é
// lido do fragmento — que o navegador nunca envia ao servidor nem no Referer — e o endereço é
// trocado na hora (sem o token) no histórico. Nada vai para localStorage/sessionStorage.
export function capturarTokenDeRedefinicao(): string | null {
  const query = new URLSearchParams(window.location.search)
  if (!query.has('redefinir')) return null
  const token = new URLSearchParams(window.location.hash.slice(1)).get('token')
  window.history.replaceState(null, '', '/?conta&modo=redefinir')
  return token && /^[A-Za-z0-9_-]{20,128}$/.test(token) ? token : null
}

// Para onde voltar depois do login (links da RA, das cartas e da coleção).
function destinoRetorno() {
  const retorno = new URLSearchParams(window.location.search).get('retorno')
  return retorno === 'ritual' || retorno === 'cartas' || retorno === 'album' ? retorno : null
}

type Erro = Error & { status?: number; retryAfter?: number | null }

// 429: mostra quando tentar de novo (Retry-After); nada é reenviado automaticamente.
function mensagemDeErro(error: unknown) {
  const { message, status, retryAfter } = error as Erro
  const quando = status === 429 && retryAfter
    ? ` Liberado por volta das ${new Date(Date.now() + retryAfter * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`
    : ''
  return message + quando
}

const json = (body: unknown): RequestInit => ({
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
})

function Privacidade() {
  return <p className="conta-nota"><a href={CAMINHO_PRIVACIDADE} target="_blank" rel="noopener">Aviso de privacidade</a>: que dados guardamos, por quanto tempo e como exportar ou excluir.</p>
}

function CampoSenha({ nome, rotulo, nova = false, autoFocus = false }: { nome: string; rotulo: string; nova?: boolean; autoFocus?: boolean }) {
  return <p><label>{rotulo}<br />
    <input name={nome} type="password" autoComplete={nova ? 'new-password' : 'current-password'}
      minLength={nova ? 10 : 1} maxLength={128} required autoFocus={autoFocus} />
  </label></p>
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <details className="conta-secao"><summary>{titulo}</summary>{children}</details>
}

export default function Conta({ user, carregando, erroSessao, modo, tokenRedefinicao, aoTrocarModo, aoAutenticar, aoSair,
  aoSessaoEncerrada, aoAbrirColecao, aoAbrirQr }: Props) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [recuperacao, setRecuperacao] = useState<{ available: boolean; minutes: number } | null>(null)
  const register = modo === 'inscrever'
  const retorno = destinoRetorno()

  // Disponibilidade da recuperação por e-mail (igual para todos; não envolve conta).
  useEffect(() => {
    if (user || recuperacao) return
    api<{ available: boolean; minutes: number }>('/auth/password/recovery').then(setRecuperacao).catch(() => {})
  }, [user, recuperacao])

  async function executar(acao: () => Promise<void>) {
    setBusy(true); setMessage('')
    try { await acao() } catch (error) {
      // Sessão já revogada (outro aparelho trocou a senha, por exemplo): limpa a conta da tela.
      if ((error as Erro).status === 401 && user) { aoSessaoEncerrada(); setMessage('Sua sessão foi encerrada. Entre novamente.') }
      else setMessage(mensagemDeErro(error))
    }
    finally { setBusy(false) }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const body = { email: data.get('email'), password: data.get('password'),
      ...(register ? { username: data.get('username') } : {}) }
    void executar(async () => {
      const autenticado = await api<User>(`/auth/${register ? 'register' : 'login'}`, json(body))
      aoAutenticar(autenticado)
      if (retorno === 'ritual') window.location.assign(CAMINHO_RA)
      else if (retorno === 'cartas') window.location.assign('/casa/cartas.html')
      else if (retorno === 'album') aoAbrirColecao()
    })
  }

  function pedirRecuperacao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email')
    void executar(async () => {
      const resposta = await api<{ detail: string }>('/auth/password/forgot', json({ email }))
      setMessage(resposta.detail)
    })
  }

  function redefinir(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void executar(async () => {
      await api('/auth/password/reset', json({ token: tokenRedefinicao, new_password: data.get('new_password'),
        new_password_confirm: data.get('new_password_confirm') }))
      aoTrocarModo('entrar')
      setMessage('Senha alterada. Todas as sessões foram encerradas: entre com a nova senha.')
    })
  }

  function trocarSenha(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    void executar(async () => {
      await api('/auth/password/change', json({ current_password: data.get('current_password'),
        new_password: data.get('new_password'), new_password_confirm: data.get('new_password_confirm') }))
      form.reset()
      aoSessaoEncerrada()
      setMessage('Senha alterada. Por segurança, todas as sessões foram encerradas: entre com a nova senha.')
    })
  }

  function sairDeTodos() {
    void executar(async () => {
      await api('/auth/logout-all', { method: 'POST' })
      aoSessaoEncerrada()
      setMessage('Você saiu de todos os aparelhos, inclusive deste.')
    })
  }

  function baixarDados(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const senha = new FormData(form).get('password')
    void executar(async () => {
      // Download direto da resposta (sem guardar arquivo no servidor nem no navegador).
      const resposta = await fetch('/api/account/export', { ...json({ password: senha }), credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Bau-Request': '1' } })
      if (!resposta.ok) {
        const corpo = await resposta.json().catch(() => null)
        const erro = new Error(typeof corpo?.detail === 'string' ? corpo.detail : 'Não foi possível exportar agora.') as Erro
        erro.status = resposta.status
        erro.retryAfter = Number(resposta.headers.get('Retry-After')) || null
        throw erro
      }
      const nome = /filename="([^"]+)"/.exec(resposta.headers.get('Content-Disposition') ?? '')?.[1] ?? 'meus-dados.json'
      const url = URL.createObjectURL(await resposta.blob())
      const link = Object.assign(document.createElement('a'), { href: url, download: nome })
      document.body.append(link); link.click(); link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      form.reset()
      setMessage(`Arquivo ${nome} gerado. Guarde-o em local seguro: ele contém seu nome e e-mail.`)
    })
  }

  function excluir(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void executar(async () => {
      await api('/account/delete', json({ password: data.get('password'), confirm_loss: data.get('confirm_loss') === 'sim' }))
      aoSessaoEncerrada()
      setMessage('Sua conta e sua coleção foram excluídas. Obrigado por ter jogado.')
    })
  }

  async function logout() {
    setBusy(true); setMessage('')
    setMessage((await aoSair()) ?? '')
    setBusy(false)
  }

  if (carregando) return <div className="conta-texto"><p role="status">Consultando sua sessão…</p></div>

  const status = <p role="status" aria-live="polite">{message}</p>

  if (user) return <div className="conta-texto">
    <p>Bem-vindo, {user.username}. Sua coleção está salva na sua conta.</p>
    <p><button type="button" className="botao-ritual" onClick={aoAbrirColecao}>Abrir minha coleção →</button></p>
    <p><button type="button" className="botao-discreto" onClick={aoAbrirQr}>Meu QR do baú →</button></p>
    <p><a className="botao-discreto" href={CAMINHO_RA}>Abrir a câmera e o baú →</a></p>
    <button type="button" className="botao-discreto" disabled={busy} onClick={logout}>Sair da conta</button>
    {status}

    <Secao titulo="Alterar senha">
      <form onSubmit={trocarSenha}>
        <p className="conta-nota">Depois da troca, todas as sessões (inclusive esta) são encerradas e você entra de novo. Suas cartas continuam salvas.</p>
        <CampoSenha nome="current_password" rotulo="Senha atual" />
        <CampoSenha nome="new_password" rotulo="Nova senha (10 a 128 caracteres)" nova />
        <CampoSenha nome="new_password_confirm" rotulo="Confirme a nova senha" nova />
        <button className="botao-ritual" disabled={busy}>Alterar senha</button>
      </form>
    </Secao>

    <Secao titulo="Sair de todos os aparelhos">
      <p className="conta-nota">Encerra a sua conta em todos os navegadores e celulares onde ela estiver aberta, inclusive neste. Use se perdeu um aparelho ou entrou num computador de outra pessoa.</p>
      <button type="button" className="botao-ritual" disabled={busy} onClick={sairDeTodos}>Sair de todos os aparelhos</button>
    </Secao>

    <Secao titulo="Baixar meus dados">
      <form onSubmit={baixarDados}>
        <p className="conta-nota">Um arquivo (JSON) com seu nome, e-mail, data de cadastro, as cartas conquistadas com as datas, o histórico de aberturas do baú e as sessões ativas. Senha, cookies e códigos de acesso não vão no arquivo.</p>
        <CampoSenha nome="password" rotulo="Confirme sua senha" />
        <button className="botao-ritual" disabled={busy}>Baixar meus dados</button>
      </form>
    </Secao>

    <Secao titulo="Excluir minha conta">
      <form onSubmit={excluir}>
        <p className="conta-nota"><strong>Isto não pode ser desfeito.</strong> A conta, todas as cartas conquistadas, o histórico do baú e as sessões são apagados. Se quiser guardar uma cópia, use “Baixar meus dados” antes.</p>
        <p><label className="conta-check"><input type="checkbox" name="confirm_loss" value="sim" required /> Entendo que vou perder minha coleção e não poderei recuperá-la.</label></p>
        <CampoSenha nome="password" rotulo="Confirme sua senha" />
        <button className="botao-ritual botao-perigo" disabled={busy}>Excluir minha conta definitivamente</button>
      </form>
    </Secao>
    <Privacidade />
  </div>

  if (modo === 'esqueci') return <div className="conta-texto">
    <form onSubmit={pedirRecuperacao}>
      {recuperacao && !recuperacao.available
        ? <p className="conta-retorno">A recuperação de senha por e-mail ainda não está disponível neste site.</p>
        : <p className="conta-nota">Informe o e-mail da conta. Se ela existir, enviaremos um link para criar uma nova senha{recuperacao ? `, válido por ${recuperacao.minutes} minutos` : ''}. Sua senha atual continua valendo até você usar o link.</p>}
      <p><label>E-mail<br /><input name="email" type="email" autoComplete="email" maxLength={254} required autoFocus /></label></p>
      <button className="botao-ritual" disabled={busy || recuperacao?.available === false}>Enviar link</button>
      <p><button type="button" className="botao-discreto" onClick={() => { aoTrocarModo('entrar'); setMessage('') }}>Voltar para entrar</button></p>
    </form>
    {status}
    <Privacidade />
  </div>

  if (modo === 'redefinir') return <div className="conta-texto">
    {tokenRedefinicao ? <form onSubmit={redefinir}>
      <p className="conta-nota">Crie a nova senha. Ao concluir, todas as sessões abertas são encerradas e você entra com a nova senha. O link funciona uma única vez.</p>
      <CampoSenha nome="new_password" rotulo="Nova senha (10 a 128 caracteres)" nova autoFocus />
      <CampoSenha nome="new_password_confirm" rotulo="Confirme a nova senha" nova />
      <button className="botao-ritual" disabled={busy}>Salvar nova senha</button>
    </form> : <p className="conta-retorno">Este endereço não traz um link de recuperação válido. Abra de novo o link do e-mail ou peça outro.</p>}
    <p><button type="button" className="botao-discreto" onClick={() => { aoTrocarModo('esqueci'); setMessage('') }}>Pedir um novo link</button></p>
    {status}
  </div>

  return <div className="conta-texto">
    <form onSubmit={submit} key={modo}>
      {retorno === 'ritual' && <p className="conta-retorno">Entre ou inscreva-se para abrir o baú. Depois, você volta para a câmera.</p>}
      {erroSessao && <p className="conta-retorno" role="status">{erroSessao}</p>}
      {register && <p><label>Nome<br /><input name="username" autoComplete="nickname" minLength={2} maxLength={80} required autoFocus /></label></p>}
      <p><label>E-mail<br /><input name="email" type="email" autoComplete="email" maxLength={254} required autoFocus={!register} /></label></p>
      <p><label>Senha (10 a 128 caracteres)<br /><input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={10} maxLength={128} required /></label></p>
      <button className="botao-ritual" disabled={busy}>{busy ? 'Aguarde…' : register ? 'Criar conta' : 'Entrar'}</button>
      <p><button type="button" className="botao-discreto" disabled={busy} onClick={() => { aoTrocarModo(register ? 'entrar' : 'inscrever'); setMessage('') }}>
        {register ? 'Já tenho conta' : 'Criar uma conta'}
      </button>
      {!register && <> · <button type="button" className="botao-discreto" disabled={busy} onClick={() => { aoTrocarModo('esqueci'); setMessage('') }}>Esqueci minha senha</button></>}</p>
    </form>
    {status}
    <Privacidade />
  </div>
}
