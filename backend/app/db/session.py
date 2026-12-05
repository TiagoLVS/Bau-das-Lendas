from contextlib import contextmanager
from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.config import get_settings


@lru_cache
def get_engine():
    url = get_settings().database_url
    options = {'connect_args': {'connect_timeout': 5}} if url.startswith('postgresql') else {}
    return create_engine(url, pool_pre_ping=True, **options)


def get_db():
    with Session(get_engine(), expire_on_commit=False) as session:
        yield session


@contextmanager
def sessao_avulsa(app):
    """Sessão de banco fora de uma requisição (tarefas após a resposta), pela mesma fábrica
    que as rotas usam (inclusive a substituída nos testes)."""
    fabrica = app.dependency_overrides.get(get_db, get_db)
    gerador = fabrica()
    db = next(gerador)
    try:
        yield db
    finally:
        gerador.close()
