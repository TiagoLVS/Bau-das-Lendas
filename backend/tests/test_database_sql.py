"""Instalação por SQL (pasta database/) comparada à migration Alembic real.

Executa somente em PostgreSQL (TEST_DATABASE_URL), cada caso em schemas
temporários próprios. Cada arquivo é enviado como um único texto, do mesmo
modo que o Query Tool do pgAdmin envia o script.
"""
import os
from pathlib import Path
from uuid import uuid4

import psycopg
import pytest
from alembic import command
from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.main import create_app
from app.services.catalog import seed_catalog
from conftest import qr

ROOT = Path(__file__).resolve().parents[1]
DATABASE = ROOT.parent / 'database'
HEADERS = {'Origin': 'http://localhost:5175', 'X-Bau-Request': '1'}
TABLES = "('users','legends','user_cards','draw_requests','auth_sessions','alembic_version')"
SIGNATURE = {
    'columns': f"""SELECT string_agg(format('%s.%s %s%s%s', c.relname, a.attname, format_type(a.atttypid, a.atttypmod),
        CASE WHEN a.attnotnull THEN ' NOT NULL' ELSE '' END, CASE WHEN a.atthasdef THEN ' DEFAULT' ELSE '' END),
        ' | ' ORDER BY c.relname, a.attname) FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid
        WHERE c.relnamespace = current_schema()::regnamespace AND c.relkind = 'r' AND c.relname IN {TABLES}
        AND a.attnum > 0 AND NOT a.attisdropped""",
    'constraints': f"""SELECT string_agg(format('%s %s %s', c.relname, k.conname, pg_get_constraintdef(k.oid)),
        ' | ' ORDER BY c.relname, k.conname) FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid
        WHERE c.relnamespace = current_schema()::regnamespace AND c.relname IN {TABLES}""",
    'indexes': f"""SELECT string_agg(format('%s %s', ic.relname, regexp_replace(pg_get_indexdef(i.indexrelid),
        ' ON [^ ]+ USING ', ' ON ' || tc.relname || ' USING ')), ' | ' ORDER BY ic.relname)
        FROM pg_index i JOIN pg_class ic ON ic.oid = i.indexrelid JOIN pg_class tc ON tc.oid = i.indrelid
        WHERE tc.relnamespace = current_schema()::regnamespace AND tc.relname IN {TABLES}""",
    'owners_and_defaults': f"""SELECT string_agg(format('%s %s', relname, relpersistence), ',' ORDER BY relname)
        FROM pg_class WHERE relnamespace = current_schema()::regnamespace AND relname IN {TABLES}""",
}
LEGENDS = """SELECT id, numero, nome, origem, historia, imagem, attributes::jsonb FROM legends ORDER BY numero"""


def sql(name):
    return (DATABASE / name).read_text(encoding='utf-8')


@pytest.fixture
def pg():
    url = os.environ.get('TEST_DATABASE_URL')
    if not url:
        pytest.skip('Defina TEST_DATABASE_URL para validar a instalação SQL em PostgreSQL real.')
    if not url.startswith('postgresql'):
        pytest.fail('TEST_DATABASE_URL deve apontar para PostgreSQL.')
    created, engines = [], []
    admin = create_engine(url)
    raw = make_url(url).set(drivername='postgresql').render_as_string(hide_password=False)

    class Helper:
        def schema(self):
            name = 'test_sql_' + uuid4().hex
            with admin.begin() as conn:
                conn.execute(text(f'CREATE SCHEMA {name}'))
            created.append(name)
            return name

        def run(self, schema, script):
            # autocommit: o próprio arquivo controla BEGIN/COMMIT, como no Query Tool.
            with psycopg.connect(raw, autocommit=True, options=f'-csearch_path={schema}') as conn:
                cursor = conn.execute(script)
                return cursor.fetchall() if cursor.description else None

        def engine(self, schema):
            engine = create_engine(url, connect_args={'options': f'-csearch_path={schema}'})
            engines.append(engine)
            return engine

        def alembic(self, engine):
            config = Config(str(ROOT / 'alembic.ini'))
            config.set_main_option('script_location', str(ROOT / 'alembic'))
            with engine.begin() as conn:
                config.attributes['connection'] = conn
                command.upgrade(config, 'head')
            with engine.connect() as conn:
                return MigrationContext.configure(conn).get_current_heads()

        def signature(self, engine):
            with engine.connect() as conn:
                return {key: conn.execute(text(query)).scalar() for key, query in SIGNATURE.items()}

        def legends(self, engine):
            with engine.connect() as conn:
                return [tuple(row) for row in conn.execute(text(LEGENDS))]

    yield Helper()
    for engine in engines:
        engine.dispose()
    with admin.begin() as conn:
        for name in created:
            conn.execute(text(f'DROP SCHEMA {name} CASCADE'))
    admin.dispose()


def client_for(engine):
    app = create_app()

    def override():
        with Session(engine, expire_on_commit=False) as db:
            yield db
    app.dependency_overrides[get_db] = override
    return TestClient(app, headers=HEADERS)


def test_sql_install_is_equivalent_to_alembic_and_seed(pg):
    by_sql, by_alembic = pg.schema(), pg.schema()
    pg.run(by_sql, sql('01_estrutura.sql'))
    pg.run(by_sql, sql('02_catalogo.sql'))
    sql_engine, alembic_engine = pg.engine(by_sql), pg.engine(by_alembic)

    assert pg.alembic(alembic_engine) == ('0001',)
    with Session(alembic_engine) as db, db.begin():
        seed_catalog(db)

    assert pg.signature(sql_engine) == pg.signature(alembic_engine)
    assert pg.legends(sql_engine) == pg.legends(alembic_engine)
    assert len(pg.legends(sql_engine)) == 60
    # A revisão registrada pelo SQL é aceita pelo Alembic: nada é recriado.
    assert pg.alembic(sql_engine) == ('0001',)
    assert pg.signature(sql_engine) == pg.signature(alembic_engine)
    # O seed Python sobre o banco do SQL não muda nenhuma lenda.
    with Session(sql_engine) as db, db.begin():
        seed_catalog(db)
    assert pg.legends(sql_engine) == pg.legends(alembic_engine)


def test_sql_rerun_preserves_accounts_cards_and_validation_passes(pg):
    schema = pg.schema()
    pg.run(schema, sql('01_estrutura.sql'))
    pg.run(schema, sql('02_catalogo.sql'))
    engine = pg.engine(schema)
    with client_for(engine) as client:
        user = client.post('/api/auth/register', json={'username': 'Jogador', 'email': 'sql@example.com',
                                                       'password': 'senha-de-teste-123'})
        assert user.status_code == 201
        card = client.post('/api/draws', headers={**qr(client), 'Idempotency-Key': 'sql-1'}).json()['legend']['id']

    def snapshot():
        with engine.connect() as conn:
            return (conn.execute(text('SELECT id, email, password_hash FROM users')).all(),
                    conn.execute(text('SELECT id, user_id, legend_id, collected_at FROM user_cards')).all(),
                    conn.execute(text('SELECT id, idempotency_key, result::text FROM draw_requests')).all())

    before = snapshot()
    for _ in range(2):
        pg.run(schema, sql('01_estrutura.sql'))
        pg.run(schema, sql('02_catalogo.sql'))
    assert snapshot() == before
    assert before[1][0][2] == card

    rows = pg.run(schema, sql('03_validacao.sql'))
    assert [r for r in rows if r[2] not in ('OK', 'INFO')] == []
    # A validação não expõe dados pessoais.
    joined = repr(rows)
    assert 'sql@example.com' not in joined and 'Jogador' not in joined and '$argon2' not in joined

    with client_for(engine) as client:
        client.post('/api/auth/login', json={'email': 'sql@example.com', 'password': 'senha-de-teste-123'})
        assert client.get('/api/album/progress').json()['obtained'] == 1
        # Mesma chave após reinstalação: mesmo snapshot.
        assert client.post('/api/draws', headers={**qr(client), 'Idempotency-Key': 'sql-1'}).json()['legend']['id'] == card


def test_sql_updates_existing_alembic_database_without_data_loss(pg):
    schema = pg.schema()
    engine = pg.engine(schema)
    pg.alembic(engine)
    with Session(engine) as db, db.begin():
        seed_catalog(db)
    with client_for(engine) as client:
        client.post('/api/auth/register', json={'username': 'Antiga', 'email': 'antiga@example.com',
                                                'password': 'senha-de-teste-123'})
        client.post('/api/draws', headers={**qr(client), 'Idempotency-Key': 'antiga'})
    with engine.begin() as conn:
        conn.execute(text("UPDATE legends SET historia = 'texto antigo' WHERE numero = 5"))
    pg.run(schema, sql('01_estrutura.sql'))
    pg.run(schema, sql('02_catalogo.sql'))
    with engine.connect() as conn:
        assert conn.execute(text('SELECT count(*) FROM user_cards')).scalar() == 1
        assert conn.execute(text('SELECT count(*) FROM users')).scalar() == 1
        assert conn.execute(text("SELECT historia FROM legends WHERE numero = 5")).scalar() != 'texto antigo'
        assert conn.execute(text('SELECT version_num FROM alembic_version')).all() == [('0001',)]


def test_incompatible_structure_is_rejected_and_not_stamped(pg):
    schema = pg.schema()
    pg.run(schema, 'CREATE TABLE users (id varchar(36) PRIMARY KEY, email varchar(100) NOT NULL)')
    with pytest.raises(psycopg.errors.RaiseException, match='incompatível'):
        pg.run(schema, sql('01_estrutura.sql'))
    engine = pg.engine(schema)
    with engine.connect() as conn:
        tables = set(conn.execute(text(
            "SELECT tablename FROM pg_tables WHERE schemaname = current_schema()")).scalars())
    assert tables == {'users'}  # transação desfeita: nada criado, nenhuma revisão registrada


def test_catalog_refuses_unknown_legend_ids_without_changes(pg):
    schema = pg.schema()
    pg.run(schema, sql('01_estrutura.sql'))
    pg.run(schema, "INSERT INTO legends VALUES ('lenda-extra', 99, 'Extra', 'Teste', 'Texto', '', '{}')")
    with pytest.raises(psycopg.errors.RaiseException, match='fora do catálogo'):
        pg.run(schema, sql('02_catalogo.sql'))
    engine = pg.engine(schema)
    with engine.connect() as conn:
        assert conn.execute(text('SELECT count(*) FROM legends')).scalar() == 1
