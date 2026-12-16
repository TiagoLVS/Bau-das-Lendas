"""Limite de tentativas, ambiente de produção, tamanho do corpo, documentação e cabeçalhos."""
import threading
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.rate_limit import JanelaFixa, LimitesDeAutenticacao
from conftest import HEADERS, register

SEGREDO = 'segredo-de-teste-' + 'y' * 40


class Relogio:
    def __init__(self):
        self.t = 1000.0

    def __call__(self):
        return self.t


def config(**extra):
    base = dict(auth_window_seconds=900, login_ip_limit=1000, login_email_limit=1000, register_window_seconds=3600,
                register_ip_limit=1000, rate_limit_max_keys=10000, trusted_proxies=[],
                reset_window_seconds=3600, reset_request_ip_limit=1000, reset_request_email_limit=1000,
                reset_confirm_ip_limit=1000, sensitive_window_seconds=900, sensitive_action_limit=1000)
    return SimpleNamespace(**{**base, **extra})


def limitar(app, **extra):
    relogio = Relogio()
    app.state.limites = LimitesDeAutenticacao(config(**extra), relogio=relogio)
    return relogio


def login(client, email, senha='senha-errada-123'):
    return client.post('/api/auth/login', json={'email': email, 'password': senha})


# ---------------------------------------------------------------- janela fixa

def test_janela_limita_expira_e_informa_espera():
    relogio = Relogio()
    janela = JanelaFixa(3, 60, relogio=relogio)
    assert [janela.registrar('a') for _ in range(3)] == [None, None, None]
    assert janela.registrar('a') == 60
    relogio.t += 45
    assert janela.registrar('a') == 15
    assert janela.registrar('b') is None, 'outra chave não é afetada'
    relogio.t += 15
    assert janela.registrar('a') is None, 'janela expirou'


def test_memoria_limitada_com_muitas_chaves_diferentes():
    relogio = Relogio()
    janela = JanelaFixa(5, 60, max_chaves=100, relogio=relogio)
    for i in range(50000):
        janela.registrar(f'email-{i}@example.com')
    assert len(janela) <= 100
    relogio.t += 61
    janela.registrar('nova')
    assert len(janela) <= 100


def test_concorrencia_respeita_o_limite_exato():
    janela = JanelaFixa(25, 60)
    permitidas, trava = [], threading.Lock()
    def tentar():
        for _ in range(20):
            if janela.registrar('alvo') is None:
                with trava:
                    permitidas.append(1)
    threads = [threading.Thread(target=tentar) for _ in range(10)]
    for t in threads: t.start()
    for t in threads: t.join()
    assert len(permitidas) == 25


# ---------------------------------------------------------------- rotas

def test_login_429_por_email_igual_para_conta_existente_e_inexistente(client, app, monkeypatch):
    register(client, 'existe@example.com')
    client.post('/api/auth/logout')
    limitar(app, login_email_limit=3)
    chamadas = []
    from app.routers import auth
    original = auth.passwords.verify
    monkeypatch.setattr(auth.passwords, 'verify', lambda *a: chamadas.append(1) or original(*a))
    respostas = {}
    for email in ('existe@example.com', 'nao-existe@example.com'):
        r = [login(client, email) for _ in range(4)]
        respostas[email] = [(x.status_code, x.json()['detail'], x.headers.get('retry-after')) for x in r]
    assert respostas['existe@example.com'] == respostas['nao-existe@example.com'], 'mesmo tratamento'
    codigos = [c for c, _, _ in respostas['existe@example.com']]
    assert codigos == [401, 401, 401, 429]
    status, detalhe, espera = respostas['existe@example.com'][3]
    assert espera == '900' and 'tente novamente em 15 minutos' in detalhe
    assert len(chamadas) == 6, 'bloqueado antes de calcular o hash da senha'
    # E-mail normalizado: maiúsculas não contornam o limite.
    assert login(client, 'EXISTE@Example.com').status_code == 429


def test_login_429_por_ip_mesmo_alternando_emails(client, app):
    limitar(app, login_ip_limit=5)
    codigos = [login(client, f'alvo{i}@example.com').status_code for i in range(7)]
    assert codigos == [401] * 5 + [429] * 2


def test_bloqueio_temporario_e_a_senha_certa_volta_a_entrar(client, app):
    register(client, 'dona@example.com')
    client.post('/api/auth/logout')
    relogio = limitar(app, login_email_limit=2)
    login(client, 'dona@example.com'); login(client, 'dona@example.com')
    assert login(client, 'dona@example.com', 'senha-de-teste-123').status_code == 429
    relogio.t += 900
    assert login(client, 'dona@example.com', 'senha-de-teste-123').status_code == 200


def test_cadastro_429_por_ip(client, app):
    limitar(app, register_ip_limit=2)
    codigos = [client.post('/api/auth/register', json={'username': 'Pessoa', 'email': f'p{i}@example.com',
               'password': 'senha-de-teste-123'}).status_code for i in range(3)]
    assert codigos == [201, 201, 429]


def test_x_forwarded_for_so_vale_de_proxy_confiavel(client, app):
    limitar(app, login_ip_limit=2)
    for i in range(2):   # atacante tenta parecer outro IP a cada tentativa
        login(client, f'a{i}@example.com')
    falsificado = client.post('/api/auth/login', json={'email': 'b@example.com', 'password': 'senha-errada-123'},
                              headers={'X-Forwarded-For': '203.0.113.9'})
    assert falsificado.status_code == 429, 'X-Forwarded-For de cliente comum é ignorado'
    limites = LimitesDeAutenticacao(config(trusted_proxies=['10.0.0.0/8']))
    pedido = lambda direto, xff: SimpleNamespace(client=SimpleNamespace(host=direto), headers={'x-forwarded-for': xff})
    assert limites.ip_do_cliente(pedido('198.51.100.7', '203.0.113.9')) == '198.51.100.7'
    assert limites.ip_do_cliente(pedido('10.0.0.2', '1.2.3.4, 203.0.113.9, 10.0.0.5')) == '203.0.113.9'
    assert limites.ip_do_cliente(pedido('10.0.0.2', 'lixo')) == '10.0.0.2'


def test_origem_do_ip_normaliza_e_nao_deixa_o_cliente_escolher(caplog):
    """Complementa tests/proxy-ip-http.mjs (HTTP real). Aqui: formatos e casos de borda."""
    from starlette.datastructures import Headers
    from app.core import rate_limit
    from app.core.rate_limit import normalizar_ip
    # Formas equivalentes viram a mesma chave; inválidos viram None.
    assert {normalizar_ip(v) for v in ('2001:db8::1', '2001:0DB8:0:0:0:0:0:1', '[2001:db8::1]', '[2001:db8::1]:443')} == {'2001:db8::1'}
    assert {normalizar_ip(v) for v in ('198.51.100.7', '::ffff:198.51.100.7', '198.51.100.7:8080', ' "198.51.100.7" ')} == {'198.51.100.7'}
    assert normalizar_ip('fe80::1%eth0') == 'fe80::1'
    for invalido in ('lixo', '', '300.1.1.1', 'unknown', '[2001:db8::1', 'a' * 500, None, '1.2.3.4.5'):
        assert normalizar_ip(invalido) is None, invalido

    def pedido(direto, *xff):
        brutos = [(b'x-forwarded-for', v.encode()) for v in xff]
        return SimpleNamespace(client=SimpleNamespace(host=direto), headers=Headers(raw=brutos))
    confiavel = LimitesDeAutenticacao(config(trusted_proxies=['127.0.0.1', '::1']))
    # Cabeçalho repetido = uma cadeia, na ordem; IPv4 mapeado na conexão é normalizado.
    assert confiavel.ip_do_cliente(pedido('::ffff:127.0.0.1', '6.6.6.6', '198.51.100.20')) == '198.51.100.20'
    # Cadeia enorme: valem as entradas da direita (as do proxy), não as 64 primeiras.
    longa = ', '.join(['6.6.6.6'] * 200 + ['198.51.100.21'])
    assert confiavel.ip_do_cliente(pedido('127.0.0.1', longa)) == '198.51.100.21'
    # Só proxies confiáveis na cadeia → a própria conexão; malformado à direita → a própria conexão.
    assert confiavel.ip_do_cliente(pedido('127.0.0.1', '127.0.0.1, ::1')) == '127.0.0.1'
    assert confiavel.ip_do_cliente(pedido('127.0.0.1', '198.51.100.22, lixo')) == '127.0.0.1'
    assert confiavel.ip_do_cliente(pedido('::1', '')) == '::1'
    # Sem proxies confiáveis: nunca lê o cabeçalho.
    nenhum = LimitesDeAutenticacao(config())
    assert nenhum.ip_do_cliente(pedido('198.51.100.30', '203.0.113.1')) == '198.51.100.30'
    assert nenhum.ip_do_cliente(SimpleNamespace(client=None, headers=Headers(raw=[]))) == 'desconhecido'
    # Sinal de IP já reescrito por um servidor à frente (uvicorn sem --no-proxy-headers): avisa 1 vez.
    rate_limit._avisado = False
    with caplog.at_level('WARNING'):
        nenhum.ip_do_cliente(pedido('203.0.113.77', '203.0.113.77'))
        nenhum.ip_do_cliente(pedido('203.0.113.78', '203.0.113.78'))
    avisos = [r for r in caplog.records if 'app.servidor' in r.getMessage()]
    assert len(avisos) == 1
    rate_limit._avisado = False


def test_inicializacao_suportada_desliga_proxy_headers_do_uvicorn(monkeypatch):
    """`python -m app.servidor` (usado pelos inicializadores) roda o uvicorn sem interpretar proxy."""
    chamadas = []
    monkeypatch.setattr('uvicorn.run', lambda *a, **k: chamadas.append((a, k)))
    from app import servidor
    servidor.main(['--port', '8123'])
    (alvo,), opcoes = chamadas[0]
    assert alvo == 'app.main:app' and opcoes['proxy_headers'] is False and opcoes['forwarded_allow_ips'] == ''
    assert opcoes['host'] == '127.0.0.1' and opcoes['port'] == 8123


# ---------------------------------------------------------------- corpo

def test_limite_de_corpo(client):
    limite = get_settings().max_body_bytes
    grande = b'{"email":"' + b'a' * limite + b'"}'
    r = client.post('/api/auth/login', content=grande, headers={'Content-Type': 'application/json'})
    assert r.status_code == 413 and r.json() == {'detail': 'Requisição grande demais.'}
    def em_partes():   # sem Content-Length (Transfer-Encoding: chunked)
        for _ in range(limite // 1000 + 2):
            yield b'x' * 1000
    r = client.post('/api/auth/login', content=em_partes(), headers={'Content-Type': 'application/json'})
    assert r.status_code == 413
    no_limite = b'{"x":"' + b'a' * (limite - 8) + b'"}'
    assert len(no_limite) == limite
    assert client.post('/api/auth/login', content=no_limite, headers={'Content-Type': 'application/json'}).status_code == 422
    acima = no_limite + b' '
    assert client.post('/api/auth/login', content=acima, headers={'Content-Type': 'application/json'}).status_code == 413
    assert login(client, 'normal@example.com').status_code == 401, 'requisições legítimas seguem normais'


# ---------------------------------------------------------------- ambiente, docs, cookie, cabeçalhos

def test_producao_rejeita_cookie_inseguro_e_origem_http():
    base = dict(_env_file=None, database_url='sqlite://', jwt_secret=SEGREDO)
    with pytest.raises(ValidationError, match='COOKIE_SECURE=true'):
        Settings(**base, app_env='production', cookie_secure=False, allowed_origins=['https://bau.example'])
    with pytest.raises(ValidationError, match='somente com https'):
        Settings(**base, app_env='production', cookie_secure=True, allowed_origins=['http://localhost:5175'])
    try:
        Settings(**base, app_env='production', cookie_secure=False, allowed_origins=['https://bau.example'])
    except ValidationError as erro:
        assert SEGREDO not in str(erro), 'mensagem sem segredos'
    assert Settings(**base, app_env='production', cookie_secure=True, allowed_origins=['https://bau.example']).is_production
    assert Settings(**base, app_env='development', cookie_secure=False).app_env == 'development'
    with pytest.raises(ValidationError, match='TRUSTED_PROXIES'):
        Settings(**base, app_env='development', cookie_secure=False, trusted_proxies=['qualquer'])
    for irrestrito in (['*'], ['0.0.0.0/0'], ['::/0'], ['127.0.0.1', '0.0.0.0/0']):
        with pytest.raises(ValidationError, match='TRUSTED_PROXIES'):
            Settings(**base, app_env='development', cookie_secure=False, trusted_proxies=irrestrito)
    assert Settings(**base, app_env='development', cookie_secure=False, trusted_proxies=['127.0.0.1', '::1']).trusted_proxies
    with pytest.raises(ValidationError, match='DRAW_TIMEZONE'):
        Settings(**base, app_env='development', cookie_secure=False, draw_timezone='Lua/Base')


@pytest.fixture
def producao(monkeypatch, engine):
    monkeypatch.setenv('APP_ENV', 'production')
    monkeypatch.setenv('COOKIE_SECURE', 'true')
    monkeypatch.setenv('ALLOWED_ORIGINS', '["https://bau.example"]')
    get_settings.cache_clear()
    from sqlalchemy.orm import Session
    from app.db.session import get_db
    from app.main import create_app
    app = create_app()
    def override():
        with Session(engine, expire_on_commit=False) as db:
            yield db
    app.dependency_overrides[get_db] = override
    yield app
    get_settings.cache_clear()


def test_documentacao_so_fora_de_producao(client, producao):
    for caminho in ('/api/docs', '/api/redoc', '/api/openapi.json', '/docs', '/redoc', '/openapi.json'):
        with TestClient(producao, base_url='https://bau.example') as prod:
            assert prod.get(caminho).status_code == 404, caminho
    assert client.get('/api/openapi.json').status_code == 200
    assert client.get('/api/docs').status_code == 200


def test_cookie_em_producao_e_revogacao(producao):
    headers = {'Origin': 'https://bau.example', 'X-Bau-Request': '1'}
    with TestClient(producao, base_url='https://bau.example', headers=headers) as prod:
        r = prod.post('/api/auth/register', json={'username': 'Prod', 'email': 'prod@example.com', 'password': 'senha-de-teste-123'})
        cookie = r.headers['set-cookie'].lower()
        for parte in ('httponly', 'secure', 'samesite=lax', 'path=/api', 'max-age='):
            assert parte in cookie
        assert prod.get('/api/auth/me').status_code == 200
        antigo = prod.cookies.get('bau_session')
        assert prod.post('/api/auth/logout').status_code == 204
        prod.cookies.set('bau_session', antigo)
        assert prod.get('/api/auth/me').status_code == 401, 'sessão revogada no banco'


def test_cookie_local_por_http_em_desenvolvimento(client):
    r = client.post('/api/auth/register', json={'username': 'Local', 'email': 'local@example.com', 'password': 'senha-de-teste-123'})
    cookie = r.headers['set-cookie'].lower()
    assert 'httponly' in cookie and 'secure' not in cookie and 'path=/api' in cookie
    assert client.get('/api/auth/me').status_code == 200


def test_cabecalhos_e_erros_sem_vazamento(client):
    r = client.get('/api/health')
    assert r.headers['x-frame-options'] == 'DENY'
    assert r.headers['x-content-type-options'] == 'nosniff'
    assert r.headers['referrer-policy'] == 'no-referrer'
    assert "frame-ancestors 'none'" in r.headers['content-security-policy']
    csrf = client.post('/api/auth/login', headers={'Origin': 'https://evil.example'}, json={})
    assert csrf.status_code == 403 and csrf.headers['x-frame-options'] == 'DENY'
    invalido = client.post('/api/auth/register', json={'username': 'x', 'email': 'nao-email', 'password': 'senha-secreta-xyz'})
    assert invalido.status_code == 422 and 'senha-secreta-xyz' not in invalido.text and 'nao-email' not in invalido.text
