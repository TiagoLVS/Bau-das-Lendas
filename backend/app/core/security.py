import base64
import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import jwt
from pwdlib import PasswordHash

from app.core.config import get_settings

passwords = PasswordHash.recommended()
DUMMY_HASH = passwords.hash('timing-only-invalid-password')
COOKIE_NAME = 'bau_session'


def issue_token(user_id: str, session_id: str):
    settings = get_settings()
    expires = datetime.now(timezone.utc) + timedelta(minutes=settings.session_minutes)
    token = jwt.encode(
        {'sub': user_id, 'jti': session_id, 'exp': expires,
         'iat': datetime.now(timezone.utc), 'iss': 'bau-das-lendas', 'aud': 'bau-web'},
        settings.jwt_secret, algorithm='HS256',
    )
    return token, expires


def new_id():
    return str(uuid4())


def qr_token(user_id: str) -> str:
    """Código do QR do baú desta conta (opaco: não revela id, nome nem e-mail).

    Derivado por HMAC do JWT_SECRET com separação de domínio: não precisa de coluna no banco e
    é sempre o mesmo para a conta. Trocar o JWT_SECRET troca o QR de todas as contas.
    O código sozinho não autoriza nada: o sorteio exige também a sessão da própria conta.
    """
    digest = hmac.new(get_settings().jwt_secret.encode(), f'bau-qr-v1:{user_id}'.encode(), hashlib.sha256).digest()
    return base64.urlsafe_b64encode(digest[:16]).rstrip(b'=').decode()


def qr_token_valid(user_id: str, value: str | None) -> bool:
    return bool(value) and hmac.compare_digest(value.encode(), qr_token(user_id).encode())
