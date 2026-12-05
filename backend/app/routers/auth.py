import logging

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.rate_limit import mensagem_espera
from app.core.security import COOKIE_NAME, DUMMY_HASH, issue_token, new_id, passwords
from app.db.session import get_db, sessao_avulsa
from app.models import AuthSession, User
from app.routers.deps import current_session, current_user
from app.schemas import ChangePassword, ForgotPassword, Login, Register, ResetPassword, UserOut
from app.services import contas
from app.services.email import FalhaNoEnvio, criar_enviador

router = APIRouter(prefix='/api/auth', tags=['conta'])
log = logging.getLogger(__name__)

RESPOSTA_PEDIDO = ('Se houver uma conta com esse e-mail, enviaremos um link para criar uma nova senha. '
                   'Confira a caixa de entrada e o spam. O link vale por pouco tempo.')
RECUPERACAO_INDISPONIVEL = ('A recuperação de senha por e-mail ainda não está disponível neste site. '
                            'Tente mais tarde.')
LINK_INVALIDO = 'Este link de recuperação é inválido, expirou ou já foi usado. Peça um novo link.'


def _cookie(response, token=None):
    """Cria ou apaga o cookie de sessão SEMPRE com os mesmos atributos (caminho /api)."""
    settings = get_settings()
    opcoes = dict(path='/api', secure=settings.cookie_secure, httponly=True, samesite='lax')
    if token is None:
        response.delete_cookie(COOKIE_NAME, **opcoes)
    else:
        response.set_cookie(COOKIE_NAME, token, max_age=settings.session_minutes * 60, **opcoes)


def start_session(db, user, response):
    session_id = new_id()
    token, expires = issue_token(user.id, session_id)
    db.add(AuthSession(id=session_id, user_id=user.id, expires_at=expires))
    db.commit()
    _cookie(response, token)
    return user


def _barrar(*esperas):
    """429 com Retry-After quando algum limite estourou (antes de qualquer hash de senha)."""
    espera = max((e for e in esperas if e), default=None)
    if espera:
        raise HTTPException(429, mensagem_espera(espera), headers={'Retry-After': str(espera)})


def conferir_senha_atual(request, user, senha):
    """Confirmação de ação sensível: limite por conta + verificação Argon2id da senha atual."""
    _barrar(request.app.state.limites.acao_sensivel.registrar(user.id))
    if not contas.senha_confere(user, senha):
        raise HTTPException(400, 'Senha atual incorreta.')


@router.post('/register', response_model=UserOut, status_code=201)
def register(data: Register, request: Request, response: Response, db: Session = Depends(get_db)):
    limites = request.app.state.limites
    _barrar(limites.cadastro_ip.registrar(limites.ip_do_cliente(request)))
    user = User(username=data.username, email=str(data.email), password_hash=passwords.hash(data.password))
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, 'E-mail já cadastrado.')
    return start_session(db, user, response)


@router.post('/login', response_model=UserOut)
def login(data: Login, request: Request, response: Response, db: Session = Depends(get_db)):
    # Por IP e por e-mail normalizado (exista ou não a conta): trocar só um dos dois não contorna.
    limites = request.app.state.limites
    _barrar(limites.login_ip.registrar(limites.ip_do_cliente(request)),
            limites.login_email.registrar(str(data.email)))
    user = db.scalar(select(User).where(User.email == str(data.email)))
    verificado = user.password_hash if user else DUMMY_HASH
    valid = passwords.verify(data.password, verificado)
    if not user or not valid:
        raise HTTPException(401, 'E-mail ou senha inválidos.')
    # Corrida com troca/recuperação de senha ou exclusão: trava a conta e confere se a senha
    # verificada ainda é a atual. Uma sessão nunca nasce de uma credencial já substituída.
    atual = contas.travar_conta(db, user.id)
    if not atual or atual.password_hash != verificado:
        db.rollback()
        raise HTTPException(401, 'E-mail ou senha inválidos.')
    return start_session(db, atual, response)


@router.post('/logout', status_code=204)
def logout(response: Response, session: AuthSession = Depends(current_session), db: Session = Depends(get_db)):
    db.execute(delete(AuthSession).where(AuthSession.id == session.id))
    db.commit()
    _cookie(response)


@router.post('/logout-all', status_code=204)
def logout_all(response: Response, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Sair de todos os aparelhos: apaga todas as sessões da conta (inclusive a atual).
    Só reduz acesso, por isso não pede a senha (quem perdeu o aparelho precisa agir rápido)."""
    # Conta primeiro (ordem única de travas): não cruza com uma troca de senha apagando as mesmas sessões.
    if contas.travar_conta(db, user.id) is None:
        db.rollback()
        raise HTTPException(401, 'Sessão encerrada ou expirada.')
    contas.revogar_sessoes(db, user.id)
    db.commit()
    _cookie(response)


@router.get('/me', response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user


# ---------------------------------------------------------------- senha
def _avisar_troca(app, email, nome):
    """Aviso de segurança após a troca (sem senha nem link reutilizável). Falha só vai ao log."""
    settings = get_settings()
    enviador = criar_enviador(settings)
    if not enviador:
        return
    origem = settings.link_origin
    texto = (f'Olá, {nome}.\n\nA senha da sua conta no Baú das Lendas acabou de ser alterada, e todas as '
             'sessões abertas foram encerradas.\n\nSe foi você, nada mais precisa ser feito.\n'
             'Se não foi você, use "Esqueci minha senha" na tela de entrada'
             + (f' ({origem}/?conta)' if origem else '') + ' para criar uma nova senha.\n')
    try:
        enviador.enviar(email, 'Sua senha do Baú das Lendas foi alterada', texto)
    except FalhaNoEnvio as erro:
        log.warning('Aviso de troca de senha não enviado (%s).', erro)


@router.post('/password/change', status_code=204)
def change_password(data: ChangePassword, request: Request, response: Response, tarefas: BackgroundTasks,
                    user: User = Depends(current_user), db: Session = Depends(get_db)):
    conferido = user.password_hash   # antes da trava (que relê a mesma instância)
    conferir_senha_atual(request, user, data.current_password)
    if contas.senha_confere(user, data.new_password):
        raise HTTPException(400, 'A nova senha precisa ser diferente da atual.')
    novo_hash = passwords.hash(data.new_password)
    atual = contas.travar_conta(db, user.id)
    if not atual or atual.password_hash != conferido:
        db.rollback()   # outra troca/recuperação terminou antes: esta sessão já foi revogada
        raise HTTPException(401, 'Sessão encerrada ou expirada.')
    contas.definir_senha(db, atual, novo_hash)
    db.commit()
    _cookie(response)
    tarefas.add_task(_avisar_troca, request.app, atual.email, atual.username)


@router.get('/password/recovery')
def recovery_status():
    """Se a recuperação por e-mail está configurada (igual para todos; não envolve conta)."""
    settings = get_settings()
    return {'available': bool(criar_enviador(settings) and settings.link_origin),
            'minutes': settings.password_reset_minutes}


def _processar_pedido(app, email):
    """Depois da resposta: o tempo de resposta não depende de a conta existir."""
    settings = get_settings()
    enviador, origem = criar_enviador(settings), settings.link_origin
    try:
        with sessao_avulsa(app) as db:
            emitido = contas.emitir_recuperacao(db, email)
            if not emitido:
                db.rollback()
                return
            user, token = emitido
            db.commit()
            minutos = settings.password_reset_minutes
            texto = (f'Olá, {user.username}.\n\nRecebemos um pedido para criar uma nova senha no Baú das Lendas.\n'
                     f'Abra o link abaixo em até {minutos} minutos (ele só funciona uma vez):\n\n'
                     f'{origem}/?redefinir#token={token}\n\n'
                     'Se você não pediu, ignore esta mensagem: sua senha continua a mesma.\n')
            try:
                enviador.enviar(user.email, 'Criar uma nova senha no Baú das Lendas', texto)
            except FalhaNoEnvio as erro:
                contas.descartar_recuperacao(db, token)
                db.commit()
                log.warning('E-mail de recuperação não enviado (%s); o pedido foi invalidado.', erro)
    except Exception as erro:   # banco indisponível etc.: nada a responder (a resposta já foi)
        log.error('Falha ao processar pedido de recuperação (%s).', type(erro).__name__)


@router.post('/password/forgot', status_code=202)
def forgot_password(data: ForgotPassword, request: Request, tarefas: BackgroundTasks):
    limites = request.app.state.limites
    _barrar(limites.recuperacao_ip.registrar(limites.ip_do_cliente(request)),
            limites.recuperacao_email.registrar(str(data.email)))
    settings = get_settings()
    # Indisponibilidade decidida só pela configuração: mesma resposta exista ou não a conta.
    if not criar_enviador(settings) or not settings.link_origin:
        raise HTTPException(503, RECUPERACAO_INDISPONIVEL)
    tarefas.add_task(_processar_pedido, request.app, str(data.email))
    return {'detail': RESPOSTA_PEDIDO}


@router.post('/password/reset', status_code=204)
def reset_password(data: ResetPassword, request: Request, response: Response, tarefas: BackgroundTasks,
                   db: Session = Depends(get_db)):
    limites = request.app.state.limites
    _barrar(limites.redefinicao_ip.registrar(limites.ip_do_cliente(request)))
    novo_hash = passwords.hash(data.new_password)
    try:
        user = contas.concluir_recuperacao(db, data.token, novo_hash)
    except contas.RecuperacaoInvalida:
        db.rollback()
        raise HTTPException(400, LINK_INVALIDO)
    db.commit()
    _cookie(response)   # entrar de novo, normalmente, com a nova senha
    tarefas.add_task(_avisar_troca, request.app, user.email, user.username)
