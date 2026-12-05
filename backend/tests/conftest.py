import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

# Configuração exclusiva dos testes, nunca uma credencial de implantação.
os.environ['DATABASE_URL'] = 'sqlite://'
os.environ['JWT_SECRET'] = 'test-only-' + 'x' * 48
os.environ['COOKIE_SECURE'] = 'false'
os.environ['APP_ENV'] = 'test'   # testes declaram o próprio ambiente (o padrão da API é produção)
# Caixa de saída de e-mails dos testes: diretório temporário, nunca backend/var do repositório.
import atexit, shutil, tempfile
_CAIXA = tempfile.mkdtemp(prefix='bau-caixa-teste-')
atexit.register(shutil.rmtree, _CAIXA, True)
os.environ['EMAIL_OUTBOX_DIR'] = _CAIXA

from app.db.session import get_db
from app.main import create_app
from app.services.catalog import seed_catalog

HEADERS = {'Origin': 'http://localhost:5175', 'X-Bau-Request': '1'}
ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture(params=['sqlite', 'postgresql'])
def engine(request, tmp_path):
    admin = None
    if request.param == 'postgresql':
        url = os.environ.get('TEST_DATABASE_URL')
        if not url:
            pytest.skip('Defina TEST_DATABASE_URL para testar PostgreSQL real.')
        if not url.startswith('postgresql'):
            pytest.fail('TEST_DATABASE_URL deve apontar para PostgreSQL.')
        schema = 'test_bau_' + uuid4().hex
        admin = create_engine(url)
        with admin.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA {schema}'))
        db_engine = create_engine(url, connect_args={'options': f'-csearch_path={schema}'})
    else:
        db_engine = create_engine(f'sqlite:///{tmp_path / "test.db"}', connect_args={'check_same_thread': False})
    config = Config(str(ROOT / 'alembic.ini'))
    config.set_main_option('script_location', str(ROOT / 'alembic'))
    with db_engine.begin() as conn:
        config.attributes['connection'] = conn
        command.upgrade(config, 'head')
    with Session(db_engine) as db, db.begin():
        seed_catalog(db)
    yield db_engine
    db_engine.dispose()
    if admin:
        with admin.begin() as conn:
            conn.execute(text(f'DROP SCHEMA {schema} CASCADE'))
        admin.dispose()


@pytest.fixture
def app(engine):
    application = create_app()
    def override():
        with Session(engine, expire_on_commit=False) as db:
            yield db
    application.dependency_overrides[get_db] = override
    return application


@pytest.fixture
def client(app):
    with TestClient(app, headers=HEADERS) as client:
        yield client


def register(client, email='jogador@example.com'):
    result = client.post('/api/auth/register', json={
        'username': 'Jogador', 'email': email, 'password': 'senha-de-teste-123'})
    assert result.status_code == 201, result.text
    return result.json()


def qr(client):
    """Cabeçalho com o código do QR da conta logada (o sorteio exige o QR da própria conta)."""
    response = client.get('/api/qr')
    return {'X-Bau-Qr': response.json()['token']} if response.status_code == 200 else {}


class Relogio:
    """Relógio controlável do sorteio (só nos testes): simula dias sem esperar."""
    def __init__(self, inicio):
        self.agora = inicio

    def __call__(self):
        return self.agora

    def avancar(self, **delta):
        from datetime import timedelta
        self.agora += timedelta(**delta)
        return self.agora


@pytest.fixture
def relogio(monkeypatch):
    from datetime import datetime, timezone
    # 01/12/2026 12:00 em Brasília (15:00 UTC).
    fake = Relogio(datetime(2026, 12, 1, 15, 0, tzinfo=timezone.utc))
    monkeypatch.setattr('app.services.collection.relogio', fake)
    return fake
