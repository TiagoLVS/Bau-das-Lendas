"""Gestão da conta: troca/recuperação de senha, revogação de sessões, exportação e exclusão.

Regras (docs/CONTAS-E-PRIVACIDADE.md):
- Toda operação que muda a credencial trava a linha da conta (SELECT ... FOR UPDATE), como o
  sorteio e o login: troca de senha, login e exclusão ficam serializados por conta.
- ORDEM ÚNICA DE TRAVAS: primeiro a conta (users), só depois sessões e pedidos de recuperação.
  Nenhuma operação pode modificar auth_sessions/password_resets de uma conta e depois esperar a
  trava dessa conta — a ordem invertida causava impasse (deadlock 40P01) entre "concluir a
  recuperação" e "trocar a senha". Leituras simples (sem FOR UPDATE) não travam e podem vir antes.
- Revogar = apagar as linhas de auth_sessions: o cookie antigo deixa de valer na hora, porque
  toda requisição autenticada confere a sessão no banco.
- Nada aqui toca cartas ou sorteios, exceto a exclusão da própria conta.
"""
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select, update

from app.core.config import get_settings
from app.core.security import passwords
from app.models import AuthSession, DrawRequest, Legend, PasswordReset, User, UserCard

FORMATO_EXPORTACAO = 'bau-das-lendas/meus-dados@1'


def agora():
    return datetime.now(timezone.utc)


def resumo_do_token(token: str) -> str:
    # Token aleatório de 256 bits: SHA-256 simples basta (não é senha escolhida por pessoa).
    return hashlib.sha256(token.encode()).hexdigest()


def travar_conta(db, user_id):
    """Relê a conta com trava de escrita (populate_existing: ignora a cópia em memória)."""
    return db.scalar(select(User).where(User.id == user_id).with_for_update()
                     .execution_options(populate_existing=True))


def revogar_sessoes(db, user_id):
    return db.execute(delete(AuthSession).where(AuthSession.user_id == user_id)).rowcount


def invalidar_recuperacoes(db, user_id, instante=None):
    return db.execute(update(PasswordReset)
                      .where(PasswordReset.user_id == user_id, PasswordReset.used_at.is_(None))
                      .values(used_at=instante or agora())).rowcount


def definir_senha(db, user, novo_hash):
    """Grava a nova senha, revoga TODAS as sessões e invalida recuperações pendentes (mesma transação).
    `user` precisa ter sido obtido por travar_conta. Cartas e sorteios não são tocados."""
    user.password_hash = novo_hash
    revogar_sessoes(db, user.id)
    invalidar_recuperacoes(db, user.id)
    db.flush()


class RecuperacaoInvalida(Exception):
    pass


def emitir_recuperacao(db, email):
    """Cria um pedido para a conta do e-mail (se existir). Devolve (conta, token) ou None.
    Pedidos anteriores ainda válidos são invalidados: só o link mais recente funciona."""
    user = db.scalar(select(User).where(User.email == email))
    if not user:
        return None
    user = travar_conta(db, user.id)
    if not user:
        return None
    instante = agora()
    invalidar_recuperacoes(db, user.id, instante)
    token = secrets.token_urlsafe(32)
    db.add(PasswordReset(user_id=user.id, token_hash=resumo_do_token(token), created_at=instante,
                         expires_at=instante + timedelta(minutes=get_settings().password_reset_minutes)))
    db.flush()
    return user, token


def descartar_recuperacao(db, token):
    """Invalida o pedido cujo e-mail não pôde ser enviado (o link nunca chegou a ninguém).
    Transação própria com UMA única linha e nenhuma outra trava: não espera nada, não forma ciclo."""
    db.execute(update(PasswordReset).where(PasswordReset.token_hash == resumo_do_token(token),
                                           PasswordReset.used_at.is_(None)).values(used_at=agora()))


def concluir_recuperacao(db, token, novo_hash):
    """Consome o token (uma única vez, atomicamente) e troca a senha. Devolve a conta.

    Ordem das travas igual à da troca de senha, da exclusão e da emissão de link: CONTA PRIMEIRO.
    1. Leitura simples (sem trava) só para descobrir de que conta é o pedido.
    2. Trava a conta (espera qualquer troca/exclusão/emissão em andamento terminar).
    3. Já com a conta travada, consome o pedido com UPDATE ... WHERE used_at IS NULL AND
       expires_at > agora AND user_id = conta RETURNING — reconferindo validade, dono e uso
       DEPOIS da espera (o que foi lido no passo 1 pode ter mudado). Em duas conclusões
       simultâneas, a segunda só chega aqui depois da primeira confirmar e não acha a linha."""
    resumo = resumo_do_token(token)
    user_id = db.scalar(select(PasswordReset.user_id).where(PasswordReset.token_hash == resumo))
    if user_id is None:
        raise RecuperacaoInvalida()
    user = travar_conta(db, user_id)
    if not user:
        raise RecuperacaoInvalida()
    instante = agora()
    consumido = db.execute(update(PasswordReset)
                           .where(PasswordReset.token_hash == resumo, PasswordReset.user_id == user.id,
                                  PasswordReset.used_at.is_(None), PasswordReset.expires_at > instante)
                           .values(used_at=instante).returning(PasswordReset.id)).first()
    if not consumido:
        raise RecuperacaoInvalida()
    definir_senha(db, user, novo_hash)
    return user


def _utc(valor):
    return valor.replace(tzinfo=timezone.utc) if valor.tzinfo is None else valor.astimezone(timezone.utc)


def _iso(valor):
    return None if valor is None else _utc(valor).isoformat()


def exportar(db, user):
    """Dados da própria conta, com seleção EXPLÍCITA de campos (nunca o modelo inteiro).
    Ficam de fora: hash da senha, cookies/JWT, ids de sessão, tokens e resumos de recuperação,
    o código do QR (credencial de sorteio) e as chaves de idempotência dos sorteios."""
    instante = agora()
    cartas = db.execute(select(UserCard.collected_at, Legend.numero, Legend.id, Legend.nome)
                        .join(Legend, Legend.id == UserCard.legend_id)
                        .where(UserCard.user_id == user.id).order_by(UserCard.collected_at, Legend.numero)).all()
    sorteios = db.scalars(select(DrawRequest).where(DrawRequest.user_id == user.id)
                          .order_by(DrawRequest.created_at)).all()
    sessoes = db.scalars(select(AuthSession.expires_at).where(AuthSession.user_id == user.id)
                         .order_by(AuthSession.expires_at)).all()
    pedidos = db.scalars(select(PasswordReset).where(PasswordReset.user_id == user.id)
                         .order_by(PasswordReset.created_at)).all()

    def sorteio(registro):
        resultado = registro.result if isinstance(registro.result, dict) else {}
        lenda = resultado.get('legend') if isinstance(resultado.get('legend'), dict) else {}
        return {'data': _iso(registro.created_at), 'lenda_id': registro.legend_id,
                'lenda_nome': lenda.get('nome'), 'lenda_numero': lenda.get('numero'),
                'raridade': resultado.get('rarity')}

    return {
        'formato': FORMATO_EXPORTACAO,
        'exportado_em': instante.isoformat(),
        'observacao': ('Dados da sua conta no Baú das Lendas. Senha, cookies, tokens e códigos de acesso '
                       'não são incluídos por segurança.'),
        'conta': {'id_interno': user.id, 'nome': user.username, 'email': user.email,
                  'criada_em': _iso(user.created_at)},
        'cartas': [{'numero': c.numero, 'lenda_id': c.id, 'nome': c.nome, 'conquistada_em': _iso(c.collected_at)}
                   for c in cartas],
        'sorteios': [sorteio(r) for r in sorteios],
        'sessoes_ativas': [{'expira_em': _iso(e)} for e in sessoes if _utc(e) > instante],
        'pedidos_de_recuperacao_de_senha': [
            {'criado_em': _iso(p.created_at), 'expira_em': _iso(p.expires_at), 'usado_ou_invalidado_em': _iso(p.used_at)}
            for p in pedidos],
    }


def excluir_conta(db, user_id, hash_conferido=None):
    """Apaga a conta e tudo que é dela, filhos antes do pai (FKs sem cascata), na transação atual.
    A trava da conta serializa com sorteio, login e troca de senha: nada novo é criado depois."""
    user = travar_conta(db, user_id)
    if not user or (hash_conferido is not None and user.password_hash != hash_conferido):
        return False
    for modelo in (PasswordReset, AuthSession, DrawRequest, UserCard):
        db.execute(delete(modelo).where(modelo.user_id == user_id))
    db.execute(delete(User).where(User.id == user_id))
    db.flush()
    return True


def senha_confere(user, senha):
    return passwords.verify(senha, user.password_hash)
