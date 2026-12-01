import ipaddress
from functools import lru_cache
from pathlib import Path
from typing import Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import Field, model_validator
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
                ipaddress.ip_network(proxy, strict=False)
            except ValueError:
                raise ValueError('TRUSTED_PROXIES deve conter apenas IPs ou redes (ex.: ["127.0.0.1"]).')
        if self.app_env == 'production':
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


@lru_cache
def get_settings():
    return Settings()
