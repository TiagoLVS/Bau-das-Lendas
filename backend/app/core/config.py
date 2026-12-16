import ipaddress
from functools import lru_cache
from pathlib import Path
from typing import Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

RAIZ = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env', extra='ignore', hide_input_in_errors=True)

    database_url: str
    # Padrão "production" (seguro). O atalho local (scripts/iniciar-local.*) define
    # APP_ENV=development quando o .env não declara APP_ENV; uvicorn direto deve declará-lo.
    app_env: Literal['production', 'development', 'test'] = 'production'
    jwt_secret: str = Field(min_length=32)
    session_minutes: int = Field(default=120, ge=1, le=10080)
    cookie_secure: bool = True
    allowed_origins: list[str] = ['http://localhost:5175', 'http://127.0.0.1:5175']
    catalog_path: Path = RAIZ / 'public/lendas-ra.json'
    rarities_path: Path = RAIZ / 'public/raridades.json'

    # Limite de tentativas de autenticação (janela fixa, memória do processo; ver docs/SEGURANCA.md).
    auth_window_seconds: int = Field(default=900, ge=10, le=86400)
    login_ip_limit: int = Field(default=30, ge=1, le=100000)
    login_email_limit: int = Field(default=10, ge=1, le=100000)
    register_window_seconds: int = Field(default=3600, ge=10, le=86400)
    register_ip_limit: int = Field(default=20, ge=1, le=100000)
    rate_limit_max_keys: int = Field(default=10000, ge=100, le=1_000_000)
    # IPs/redes de proxies cujo X-Forwarded-For é aceito. Vazio = nunca confiar no cabeçalho.
    trusted_proxies: list[str] = []

    # Tamanho máximo do corpo das requisições à API (bytes).
    max_body_bytes: int = Field(default=16384, ge=1024, le=10_000_000)
    # Dia de calendário da cota "uma carta por dia" (vira à meia-noite deste fuso).
    draw_timezone: str = 'America/Sao_Paulo'

    # --- Contas e privacidade (docs/CONTAS-E-PRIVACIDADE.md) ---
    # Origem pública do site usada nos links enviados por e-mail (nunca derivada de Host/cabeçalhos).
    # Precisa estar em ALLOWED_ORIGINS; em produção, https://. Fora de produção, se omitida, usa a
    # primeira de ALLOWED_ORIGINS. Em produção, sem ela a recuperação de senha fica indisponível.
    public_origin: str | None = None
    password_reset_minutes: int = Field(default=30, ge=5, le=120)
    # Limites próprios (janela fixa, memória do processo, como os do login).
    reset_window_seconds: int = Field(default=3600, ge=10, le=86400)
    reset_request_ip_limit: int = Field(default=10, ge=1, le=100000)      # pedidos por IP
    reset_request_email_limit: int = Field(default=3, ge=1, le=100000)    # pedidos por e-mail (exista ou não)
    reset_confirm_ip_limit: int = Field(default=20, ge=1, le=100000)      # tentativas de usar um link, por IP
    sensitive_window_seconds: int = Field(default=900, ge=10, le=86400)
    sensitive_action_limit: int = Field(default=5, ge=1, le=100000)       # confirmações de senha por conta

    # Envio de e-mail: "local" = caixa de saída em arquivos (só desenvolvimento/testes);
    # "smtp" = servidor SMTP com TLS; "none" = desligado (recuperação indisponível).
    # Omitido: "local" fora de produção e "none" em produção.
    email_backend: Literal['none', 'local', 'smtp'] | None = None
    email_outbox_dir: Path = RAIZ / 'backend/var/caixa-de-saida'
    email_from: str | None = None
    smtp_host: str | None = None
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_security: Literal['starttls', 'tls'] = 'starttls'   # nunca texto puro
    smtp_username: str | None = None
    smtp_password: SecretStr | None = None
    smtp_timeout_seconds: float = Field(default=10, ge=1, le=60)
    # Opcional: CA adicional (ex.: servidor interno). A verificação de certificado nunca é desligada.
    smtp_ca_file: Path | None = None

    @model_validator(mode='after')
    def validate_settings(self):
        if 'SUBSTITUA' in self.jwt_secret.upper():
            raise ValueError('Substitua JWT_SECRET por um segredo aleatório.')
        if not self.allowed_origins or any(o == '*' or o.endswith('/') for o in self.allowed_origins):
            raise ValueError('Defina origens explícitas, sem barra final.')
        try:
            ZoneInfo(self.draw_timezone)
        except (ZoneInfoNotFoundError, ValueError):
            raise ValueError('DRAW_TIMEZONE inválido (use um nome IANA, ex.: America/Sao_Paulo).')
        for proxy in self.trusted_proxies:
            try:
                rede = ipaddress.ip_network(proxy, strict=False)
            except ValueError:
                raise ValueError('TRUSTED_PROXIES deve conter apenas IPs ou redes (ex.: ["127.0.0.1"]).')
            if rede.prefixlen == 0:   # 0.0.0.0/0 ou ::/0 = confiar em qualquer um
                raise ValueError('TRUSTED_PROXIES não aceita confiança irrestrita (0.0.0.0/0, ::/0); '
                                 'liste só o(s) proxy(s) de entrada.')
        if self.public_origin is not None:
            if self.public_origin not in self.allowed_origins:
                raise ValueError('PUBLIC_ORIGIN precisa ser uma das ALLOWED_ORIGINS (origem exata, sem barra final).')
            if not self.public_origin.startswith(('https://', 'http://')) or '/' in self.public_origin.split('://', 1)[1]:
                raise ValueError('PUBLIC_ORIGIN deve ser só a origem (esquema + domínio [+ porta]), sem caminho.')
        saida = self.email_outbox_dir.resolve()
        for publica in (RAIZ / 'public', RAIZ / 'dist'):
            if saida == publica.resolve() or publica.resolve() in saida.parents:
                raise ValueError('EMAIL_OUTBOX_DIR não pode ficar dentro de public/ ou dist/ (seria servido pelo site).')
        if self.email_backend == 'smtp':
            if not self.smtp_host or not self.email_from:
                raise ValueError('EMAIL_BACKEND=smtp exige SMTP_HOST e EMAIL_FROM.')
            if bool(self.smtp_username) != bool(self.smtp_password):
                raise ValueError('Informe SMTP_USERNAME e SMTP_PASSWORD juntos (transporte autenticado).')
        if self.app_env == 'production':
            if self.email_backend == 'local':
                raise ValueError('EMAIL_BACKEND=local (caixa de saída em arquivos) não pode ser usado em produção. '
                                 'Configure SMTP ou deixe a recuperação de senha desligada (EMAIL_BACKEND=none).')
            if self.public_origin is not None and not self.public_origin.startswith('https://'):
                raise ValueError('APP_ENV=production exige PUBLIC_ORIGIN com https://.')
            if self.email_backend == 'smtp' and not self.smtp_username:
                raise ValueError('Em produção, o SMTP deve ser autenticado (SMTP_USERNAME/SMTP_PASSWORD).')
            # Produção exige HTTPS de verdade: cookie Secure e origens https://.
            if not self.cookie_secure:
                raise ValueError('APP_ENV=production exige COOKIE_SECURE=true e o site servido por HTTPS. '
                                 'Para uso local por HTTP, defina APP_ENV=development.')
            if any(not o.startswith('https://') for o in self.allowed_origins):
                raise ValueError('APP_ENV=production exige ALLOWED_ORIGINS somente com https://. '
                                 'Para uso local por HTTP, defina APP_ENV=development.')
        return self

    @property
    def is_production(self):
        return self.app_env == 'production'

    @property
    def email_mode(self):
        if self.email_backend is not None:
            return self.email_backend
        return 'none' if self.is_production else 'local'

    @property
    def link_origin(self):
        """Origem dos links de e-mail, ou None (recuperação indisponível)."""
        if self.public_origin:
            return self.public_origin
        return None if self.is_production else self.allowed_origins[0]


@lru_cache
def get_settings():
    return Settings()
