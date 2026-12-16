"""Contas e privacidade: troca e recuperação de senha, sessões, exportação, exclusão e limpeza.

Roda em SQLite e, com TEST_DATABASE_URL, em PostgreSQL real. Os testes de concorrência
(transações simultâneas, travas) só fazem sentido — e só rodam — em PostgreSQL.
"""
import email
import email.policy
import json
import re
import threading
import time
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select, text, update
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import COOKIE_NAME, passwords
from app.db.session import get_db
from app.models import AuthSession, DrawRequest, Legend, PasswordReset, User, UserCard
from conftest import HEADERS, qr, register
from test_seguranca import limitar

SENHA = 'senha-de-teste-123'
NOVA = 'outra-senha-forte-456'


# ---------------------------------------------------------------- utilitários

@pytest.fixture
def ajustar(monkeypatch):
    """Muda a configuração lida pelas rotas (variáveis de ambiente + cache limpo)."""
    def aplicar(**env):
        for chave, valor in env.items():
            monkeypatch.setenv(chave.upper(), valor)
        get_settings.cache_clear()
    yield aplicar
    get_settings.cache_clear()


@pytest.fixture
def caixa(ajustar, tmp_path):
    pasta = tmp_path / 'caixa'
    ajustar(email_outbox_dir=str(pasta), email_backend='local')
    return pasta


def mensagens(pasta):
    if not pasta.exists():
        return []
    return [email.message_from_bytes(p.read_bytes(), policy=email.policy.default) for p in sorted(pasta.glob('*.eml'))]


def corpo(msg):
    return msg.get_content()


def token_do(msg):
    return re.search(r'#token=([A-Za-z0-9_-]+)', corpo(msg)).group(1)


def novo_cliente(app):
    return TestClient(app, headers=HEADERS)


def entrar(cliente, email_, senha=SENHA):
    return cliente.post('/api/auth/login', json={'email': email_, 'password': senha})


def troca(cliente, atual=SENHA, nova=NOVA, confirmacao=None):
    return cliente.post('/api/auth/password/change', json={
        'current_password': atual, 'new_password': nova, 'new_password_confirm': nova if confirmacao is None else confirmacao})


def redefinir(cliente, token, nova=NOVA, confirmacao=None):
    return cliente.post('/api/auth/password/reset', json={
        'token': token, 'new_password': nova, 'new_password_confirm': nova if confirmacao is None else confirmacao})


def abrir_bau(cliente, chave):
    return cliente.post('/api/draws', headers={**qr(cliente), 'Idempotency-Key': chave})


def cookie_de(cliente):
    return cliente.cookies.get(COOKIE_NAME)


def com_cookie(app, valor):
    """Outro cliente usando uma CÓPIA do cookie (ex.: roubado ou de outro aparelho)."""
    c = novo_cliente(app)
    c.cookies.set(COOKIE_NAME, valor, path='/api')
    return c


def contar(engine, modelo, user_id):
    with Session(engine) as db:
        return db.scalar(select(func.count()).select_from(modelo).where(modelo.user_id == user_id))


def so_postgres(engine):
    if engine.dialect.name != 'postgresql':
        pytest.skip('Concorrência real só é comprovada em PostgreSQL (defina TEST_DATABASE_URL).')


# ---------------------------------------------------------------- troca de senha e sessões

def test_troca_de_senha_valida_revoga_todas_as_sessoes_e_preserva_colecao(app, client, relogio, engine):
    conta = register(client, 'troca@example.com')
    assert abrir_bau(client, 'dia-1').status_code == 200
    outro = novo_cliente(app)                       # segundo aparelho da mesma conta
    assert entrar(outro, 'troca@example.com').status_code == 200
    copia_antiga = cookie_de(client)

    # Erros: senha atual errada, nova inválida, confirmação diferente, nova igual à atual.
    assert troca(client, atual='nao-e-a-senha-1').status_code == 400
    assert troca(client, nova='curta').status_code == 422
    assert troca(client, confirmacao='outra-coisa-qualquer').status_code == 422
    assert troca(client, nova=SENHA).status_code == 400
    assert client.get('/api/auth/me').status_code == 200    # nada mudou com os erros

    r = troca(client)
    assert r.status_code == 204
    apagado = r.headers['set-cookie']
    assert f'{COOKIE_NAME}=""' in apagado and 'Path=/api' in apagado and 'HttpOnly' in apagado
    # Todas as sessões revogadas no servidor, inclusive a atual e cópias do cookie.
    assert client.get('/api/auth/me').status_code == 401
    assert outro.get('/api/auth/me').status_code == 401
    assert com_cookie(app, copia_antiga).get('/api/auth/me').status_code == 401
    assert contar(engine, AuthSession, conta['id']) == 0
    # Senha antiga recusada, nova aceita; coleção e cota do dia intactas (não renova a cota).
    assert entrar(client, 'troca@example.com').status_code == 401
    assert entrar(client, 'troca@example.com', NOVA).status_code == 200
    assert client.get('/api/album/progress').json()['obtained'] == 1
    assert client.get('/api/draws/status').json()['received_today'] is True
    assert abrir_bau(client, 'dia-1-de-novo').status_code == 409


def test_sair_de_todos_os_aparelhos_isola_outras_contas(app, client, engine):
    a = register(client, 'a@example.com')
    a2 = novo_cliente(app)
    entrar(a2, 'a@example.com')
    b = novo_cliente(app)
    register(b, 'b@example.com')
    copia = cookie_de(a2)

    r = client.post('/api/auth/logout-all')
    assert r.status_code == 204 and 'Path=/api' in r.headers['set-cookie']
    assert client.get('/api/auth/me').status_code == 401
    assert a2.get('/api/auth/me').status_code == 401
    assert com_cookie(app, copia).get('/api/album').status_code == 401
    assert contar(engine, AuthSession, a['id']) == 0
    assert b.get('/api/auth/me').json()['email'] == 'b@example.com'   # outra conta segue logada
    # O logout comum continua encerrando só a sessão atual.
    entrar(client, 'a@example.com'); entrar(a2, 'a@example.com')
    assert client.post('/api/auth/logout').status_code == 204
    assert client.get('/api/auth/me').status_code == 401 and a2.get('/api/auth/me').status_code == 200


def test_rotas_da_conta_exigem_sessao_e_protecao_csrf(app, client):
    anonimo = novo_cliente(app)
    for rota, corpo_ in [('/api/auth/logout-all', None),
                         ('/api/auth/password/change', {'current_password': SENHA, 'new_password': NOVA, 'new_password_confirm': NOVA}),
                         ('/api/account/export', {'password': SENHA}),
                         ('/api/account/delete', {'password': SENHA, 'confirm_loss': True})]:
        assert anonimo.post(rota, json=corpo_).status_code == 401, rota
    register(client, 'csrf@example.com')
    sem_protecao = {'Origin': 'http://localhost:5175', 'X-Bau-Request': ''}
    outra_origem = {'Origin': 'https://ataque.example', 'X-Bau-Request': '1'}
    for rota, corpo_ in [('/api/auth/logout-all', None), ('/api/account/delete', {'password': SENHA, 'confirm_loss': True}),
                         ('/api/auth/password/forgot', {'email': 'csrf@example.com'}),
                         ('/api/auth/password/reset', {'token': 'x' * 43, 'new_password': NOVA, 'new_password_confirm': NOVA})]:
        assert client.post(rota, json=corpo_, headers=sem_protecao).status_code == 403, rota
        assert client.post(rota, json=corpo_, headers=outra_origem).status_code == 403, rota
    assert client.get('/api/auth/me').status_code == 200       # nada foi revogado/excluído
    # Exportação não existe por GET (senha nunca na URL) e não aceita user_id do navegador.
    assert client.get('/api/account/export').status_code == 405
    assert client.post('/api/account/export', json={'password': SENHA, 'user_id': 'outro'}).status_code == 422


# ---------------------------------------------------------------- recuperação de senha

def test_recuperacao_completa_resposta_generica_e_link_de_uso_unico(app, client, caixa, relogio, engine):
    conta = register(client, 'rec@example.com')
    assert abrir_bau(client, 'r-1').status_code == 200
    outro = novo_cliente(app)
    entrar(outro, 'rec@example.com')

    existe = client.post('/api/auth/password/forgot', json={'email': 'REC@example.com'})
    nao_existe = client.post('/api/auth/password/forgot', json={'email': 'ninguem@example.com'})
    assert existe.status_code == nao_existe.status_code == 202
    assert existe.json() == nao_existe.json()
    assert set(existe.headers) == set(nao_existe.headers)
    enviados = mensagens(caixa)
    assert len(enviados) == 1 and enviados[0]['To'] == 'rec@example.com'
    token = token_do(enviados[0])
    assert f'http://localhost:5175/?redefinir#token={token}' in corpo(enviados[0])
    # O banco guarda só o resumo do token.
    with Session(engine) as db:
        pedido = db.scalar(select(PasswordReset).where(PasswordReset.user_id == conta['id']))
        assert pedido.token_hash != token and len(pedido.token_hash) == 64 and pedido.used_at is None

    # Pedir não troca a senha nem encerra sessões.
    assert outro.get('/api/auth/me').status_code == 200
    assert entrar(novo_cliente(app), 'rec@example.com').status_code == 200

    assert redefinir(client, token, confirmacao='nao-confere-123').status_code == 422
    assert redefinir(client, token, nova='curta').status_code == 422
    r = redefinir(novo_cliente(app), token)
    assert r.status_code == 204 and 'Path=/api' in r.headers['set-cookie']
    assert outro.get('/api/auth/me').status_code == 401 and client.get('/api/auth/me').status_code == 401
    assert entrar(client, 'rec@example.com').status_code == 401
    assert entrar(client, 'rec@example.com', NOVA).status_code == 200
    assert client.get('/api/album/progress').json()['obtained'] == 1
    assert client.get('/api/draws/status').json()['received_today'] is True   # cota não renovada
    # Reutilizar o mesmo link: recusado com mensagem genérica (sem dizer de quem é).
    de_novo = redefinir(novo_cliente(app), token, nova='terceira-senha-789')
    assert de_novo.status_code == 400 and 'rec@example.com' not in de_novo.text
    # Aviso de troca enviado, sem token nem senha.
    aviso = mensagens(caixa)[-1]
    assert 'alterada' in aviso['Subject'] and token not in corpo(aviso) and NOVA not in corpo(aviso)
    assert '#token=' not in corpo(aviso)


def test_recuperacao_invalida_expirada_e_pedido_novo_invalida_o_anterior(app, client, caixa, engine):
    conta = register(client, 'exp@example.com')
    client.post('/api/auth/password/forgot', json={'email': 'exp@example.com'})
    client.post('/api/auth/password/forgot', json={'email': 'exp@example.com'})
    primeiro, segundo = (token_do(m) for m in mensagens(caixa))
    assert redefinir(client, primeiro).status_code == 400          # substituído pelo pedido mais novo
    assert redefinir(client, 'A' * 43).status_code == 400           # token inexistente
    assert redefinir(client, 'tem espaço e % inválido').status_code == 422
    with Session(engine) as db, db.begin():                          # vence o prazo do segundo
        db.execute(update(PasswordReset).where(PasswordReset.user_id == conta['id'])
                   .values(expires_at=datetime.now(timezone.utc) - timedelta(seconds=1)))
    assert redefinir(client, segundo).status_code == 400
    assert entrar(novo_cliente(app), 'exp@example.com').status_code == 200   # senha intacta


def test_troca_de_senha_invalida_recuperacoes_pendentes(client, caixa):
    register(client, 'pend@example.com')
    client.post('/api/auth/password/forgot', json={'email': 'pend@example.com'})
    token = token_do(mensagens(caixa)[0])
    assert troca(client).status_code == 204
    assert redefinir(client, token, nova='mais-uma-senha-000').status_code == 400


def test_link_usa_origem_configurada_e_ignora_host_e_cabecalhos(app, client, caixa, ajustar):
    ajustar(public_origin='http://127.0.0.1:5175')
    register(client, 'host@example.com')
    client.post('/api/auth/password/forgot', json={'email': 'host@example.com'},
                headers={'Host': 'malicioso.example', 'X-Forwarded-Host': 'malicioso.example',
                         'X-Forwarded-Proto': 'https', 'Forwarded': 'host=malicioso.example'})
    texto = corpo(mensagens(caixa)[0])
    assert 'malicioso' not in texto
    assert re.search(r'^http://127\.0\.0\.1:5175/\?redefinir#token=[A-Za-z0-9_-]{43}$', texto, re.M)


def test_recuperacao_indisponivel_e_uniforme_sem_envio_configurado(client, ajustar):
    register(client, 'semmail@example.com')
    ajustar(email_backend='none')
    assert client.get('/api/auth/password/recovery').json()['available'] is False
    existe = client.post('/api/auth/password/forgot', json={'email': 'semmail@example.com'})
    nao = client.post('/api/auth/password/forgot', json={'email': 'nao@example.com'})
    assert existe.status_code == nao.status_code == 503 and existe.json() == nao.json()
    assert 'não está disponível' in existe.json()['detail']


def test_falha_no_envio_invalida_o_pedido_sem_vazar_dados(client, caixa, engine, monkeypatch, caplog):
    from app.services import email as modulo
    conta = register(client, 'falha@example.com')

    def quebrar(self, para, assunto, texto):
        raise modulo.FalhaNoEnvio('ConnectionRefusedError')
    monkeypatch.setattr(modulo.CaixaLocal, 'enviar', quebrar)
    with caplog.at_level('WARNING'):
        r = client.post('/api/auth/password/forgot', json={'email': 'falha@example.com'})
    assert r.status_code == 202      # mesma resposta: não revela a conta nem finge entrega
    with Session(engine) as db:
        pedido = db.scalar(select(PasswordReset).where(PasswordReset.user_id == conta['id']))
        assert pedido.used_at is not None                     # link nunca enviado = inutilizado
    assert 'falha@example.com' not in caplog.text and 'token' not in caplog.text.lower().replace('token)', '')


def test_limites_de_recuperacao_iguais_para_conta_existente_ou_nao(app, client, caixa):
    register(client, 'lim@example.com')
    limitar(app, reset_request_email_limit=2, reset_confirm_ip_limit=3)
    for email_ in ('lim@example.com', 'naoexiste@example.com'):
        codigos = [client.post('/api/auth/password/forgot', json={'email': email_}).status_code for _ in range(3)]
        assert codigos == [202, 202, 429]
    bloqueado = client.post('/api/auth/password/forgot', json={'email': 'naoexiste@example.com'})
    assert int(bloqueado.headers['Retry-After']) > 0
    assert [redefinir(client, 'B' * 43).status_code for _ in range(4)] == [400, 400, 400, 429]

    limitar(app, reset_request_ip_limit=2)
    codigos = [client.post('/api/auth/password/forgot', json={'email': f'ip{i}@example.com'}).status_code for i in range(3)]
    assert codigos == [202, 202, 429]


def test_confirmacao_de_senha_em_acoes_sensiveis_tem_limite_por_conta(app, client):
    register(client, 'sens@example.com')
    limitar(app, sensitive_action_limit=3)
    erradas = [client.post('/api/account/export', json={'password': 'errada-errada'}).status_code for _ in range(3)]
    assert erradas == [400, 400, 400]
    bloqueada = client.post('/api/account/export', json={'password': SENHA})   # até a certa espera
    assert bloqueada.status_code == 429 and bloqueada.headers['Retry-After']


# ---------------------------------------------------------------- exportação

def test_exportacao_traz_so_a_propria_conta_sem_segredos(app, client, relogio, caixa, engine):
    a = register(client, 'export-a@example.com')
    carta_a = abrir_bau(client, 'chave-secreta-a').json()['legend']
    qr_a = qr(client)['X-Bau-Qr']
    client.post('/api/auth/password/forgot', json={'email': 'export-a@example.com'})
    token = token_do(mensagens(caixa)[0])
    b = novo_cliente(app)
    register(b, 'export-b@example.com')
    abrir_bau(b, 'chave-b')

    assert client.post('/api/account/export', json={'password': 'senha-errada-x'}).status_code == 400
    r = client.post('/api/account/export', json={'password': SENHA})
    assert r.status_code == 200
    assert r.headers['content-type'].startswith('application/json')
    assert r.headers['cache-control'] == 'no-store'
    assert re.match(r'attachment; filename="bau-das-lendas-meus-dados-\d{4}-\d{2}-\d{2}\.json"', r.headers['content-disposition'])
    dados = json.loads(r.content.decode('utf-8'))
    assert dados['formato'] == 'bau-das-lendas/meus-dados@1' and dados['exportado_em']
    assert dados['conta'] == {'id_interno': a['id'], 'nome': 'Jogador', 'email': 'export-a@example.com',
                              'criada_em': dados['conta']['criada_em']}
    assert [c['lenda_id'] for c in dados['cartas']] == [carta_a['id']]
    assert dados['cartas'][0]['conquistada_em']
    assert [s['lenda_id'] for s in dados['sorteios']] == [carta_a['id']] and dados['sorteios'][0]['raridade']
    assert len(dados['sessoes_ativas']) == 1 and set(dados['sessoes_ativas'][0]) == {'expira_em'}
    assert len(dados['pedidos_de_recuperacao_de_senha']) == 1

    bruto = r.text
    with Session(engine) as db:
        hash_senha = db.get(User, a['id']).password_hash
        resumo = db.scalar(select(PasswordReset.token_hash))
        sessoes = list(db.scalars(select(AuthSession.id).where(AuthSession.user_id == a['id'])))
    for segredo in [hash_senha, '$argon2', resumo, token, qr_a, cookie_de(client), 'chave-secreta-a',
                    'export-b@example.com', *sessoes]:
        assert segredo not in bruto
    assert 'password' not in bruto and 'token' not in bruto.replace('Senha, cookies, tokens', '')


# ---------------------------------------------------------------- exclusão

def test_exclusao_remove_tudo_da_conta_e_preserva_as_outras(app, client, relogio, caixa, engine):
    a = register(client, 'del-a@example.com')
    abrir_bau(client, 'a-1')
    outro_aparelho = novo_cliente(app)
    entrar(outro_aparelho, 'del-a@example.com')
    copia = cookie_de(client)
    client.post('/api/auth/password/forgot', json={'email': 'del-a@example.com'})
    token_antigo = token_do(mensagens(caixa)[0])
    b = novo_cliente(app)
    conta_b = register(b, 'del-b@example.com')
    carta_b = abrir_bau(b, 'b-1').json()['legend']['id']

    assert client.post('/api/account/delete', json={'password': SENHA}).status_code == 422          # sem confirmar a perda
    assert client.post('/api/account/delete', json={'password': SENHA, 'confirm_loss': False}).status_code == 422
    assert client.post('/api/account/delete', json={'password': 'errada-errada', 'confirm_loss': True}).status_code == 400
    assert contar(engine, UserCard, a['id']) == 1                 # nada apagado pelos erros

    r = client.post('/api/account/delete', json={'password': SENHA, 'confirm_loss': True})
    assert r.status_code == 204 and 'Path=/api' in r.headers['set-cookie']
    for modelo in (User, UserCard, DrawRequest, AuthSession, PasswordReset):
        coluna = User.id if modelo is User else modelo.user_id
        with Session(engine) as db:
            assert db.scalar(select(func.count()).select_from(modelo).where(coluna == a['id'])) == 0, modelo
    # Cookies antigos, login e link de recuperação antigo não autenticam mais nada.
    assert client.get('/api/auth/me').status_code == 401
    assert outro_aparelho.get('/api/album').status_code == 401
    assert com_cookie(app, copia).get('/api/auth/me').status_code == 401
    assert entrar(novo_cliente(app), 'del-a@example.com').status_code == 401
    assert redefinir(novo_cliente(app), token_antigo).status_code == 400
    antes = len(mensagens(caixa))
    client.post('/api/auth/password/forgot', json={'email': 'del-a@example.com'})
    assert len(mensagens(caixa)) == antes                         # conta inexistente: nenhum e-mail
    # Outra conta e catálogo intactos.
    assert b.get('/api/auth/me').json()['id'] == conta_b['id']
    assert [p['legend']['id'] for p in b.get('/api/album').json()['positions'] if p['unlocked']] == [carta_b]
    with Session(engine) as db:
        assert db.scalar(select(func.count()).select_from(Legend)) == 60
    # O e-mail fica livre para um cadastro novo (do zero).
    assert novo_cliente(app).post('/api/auth/register', json={
        'username': 'Nova', 'email': 'del-a@example.com', 'password': SENHA}).status_code == 201


def test_falha_no_meio_da_exclusao_desfaz_tudo(app, client, relogio, engine, monkeypatch):
    from app.services import contas
    a = register(client, 'rollback@example.com')
    abrir_bau(client, 'rb-1')
    original = contas.delete

    def delete_que_falha(modelo):
        if modelo is User:      # filhos já apagados nesta transação; a conta falha
            raise OperationalError('DELETE users', {}, Exception('falha simulada'))
        return original(modelo)
    monkeypatch.setattr(contas, 'delete', delete_que_falha)
    r = client.post('/api/account/delete', json={'password': SENHA, 'confirm_loss': True})
    assert r.status_code == 503 and 'falha simulada' not in r.text
    monkeypatch.setattr(contas, 'delete', original)
    assert contar(engine, UserCard, a['id']) == 1 and contar(engine, DrawRequest, a['id']) == 1
    assert contar(engine, AuthSession, a['id']) == 1
    assert client.get('/api/auth/me').status_code == 200


# ---------------------------------------------------------------- limpeza

def test_limpeza_remove_so_sessoes_expiradas_e_pedidos_encerrados(client, relogio, caixa, engine):
    from app.limpeza import limpar
    conta = register(client, 'limpa@example.com')
    abrir_bau(client, 'l-1')
    client.post('/api/auth/password/forgot', json={'email': 'limpa@example.com'})
    agora = datetime.now(timezone.utc)
    with Session(engine) as db, db.begin():
        db.add(AuthSession(id='expirada', user_id=conta['id'], expires_at=agora - timedelta(minutes=1)))
        db.add(PasswordReset(user_id=conta['id'], token_hash='a' * 64, created_at=agora - timedelta(days=3),
                             expires_at=agora - timedelta(days=3), used_at=agora - timedelta(days=3)))
        db.add(PasswordReset(user_id=conta['id'], token_hash='b' * 64, created_at=agora - timedelta(days=2),
                             expires_at=agora - timedelta(days=2)))
        db.add(PasswordReset(user_id=conta['id'], token_hash='c' * 64, created_at=agora - timedelta(hours=1),
                             expires_at=agora - timedelta(minutes=30)))          # encerrado há pouco: fica 24 h
    with Session(engine) as db, db.begin():
        assert limpar(db, simular=True) == {'sessoes_expiradas': 1, 'recuperacoes_encerradas': 2}
    assert contar(engine, AuthSession, conta['id']) == 2
    with Session(engine) as db, db.begin():
        assert limpar(db) == {'sessoes_expiradas': 1, 'recuperacoes_encerradas': 2}
    with Session(engine) as db:
        assert db.scalar(select(func.count()).select_from(AuthSession)) == 1           # a válida ficou
        restantes = set(db.scalars(select(PasswordReset.token_hash)))
        assert 'c' * 64 in restantes and len(restantes) == 2                            # + o pedido válido
    assert client.get('/api/auth/me').status_code == 200
    assert contar(engine, UserCard, conta['id']) == 1 and contar(engine, DrawRequest, conta['id']) == 1
    assert abrir_bau(client, 'l-1').json()['legend']        # idempotência preservada
    assert abrir_bau(client, 'l-2').status_code == 409      # cota diária preservada


# ---------------------------------------------------------------- falhas de infraestrutura

def test_banco_indisponivel_responde_erro_seguro(app, client):
    register(client, 'banco@example.com')

    def banco_fora():
        raise OperationalError('SELECT', {}, Exception('conexão recusada em 10.0.0.9'))
        yield  # pragma: no cover
    app.dependency_overrides[get_db] = banco_fora
    for rota, corpo_ in [('/api/auth/password/change', {'current_password': SENHA, 'new_password': NOVA, 'new_password_confirm': NOVA}),
                         ('/api/account/export', {'password': SENHA}),
                         ('/api/auth/password/reset', {'token': 'C' * 43, 'new_password': NOVA, 'new_password_confirm': NOVA})]:
        r = client.post(rota, json=corpo_)
        assert r.status_code == 503 and '10.0.0.9' not in r.text, rota
    # O pedido de recuperação responde igual (o trabalho acontece depois e só registra o tipo do erro).
    assert client.post('/api/auth/password/forgot', json={'email': 'banco@example.com'}).status_code == 202


def test_health_recusa_banco_em_revisao_antiga(client, engine):
    with engine.begin() as conn:
        conn.execute(text("UPDATE alembic_version SET version_num = '0001'"))
    r = client.get('/api/health')
    assert r.status_code == 503 and '04_contas_privacidade.sql' in r.json()['detail']


def test_caixa_local_e_privada(client, caixa):
    import stat
    register(client, 'perm@example.com')
    client.post('/api/auth/password/forgot', json={'email': 'perm@example.com'})
    assert stat.S_IMODE(caixa.stat().st_mode) == 0o700
    assert [stat.S_IMODE(p.stat().st_mode) for p in caixa.glob('*.eml')] == [0o600]


# ---------------------------------------------------------------- concorrência (PostgreSQL)

def _em_paralelo(*funcoes):
    resultados = [None] * len(funcoes)

    def rodar(i, f):
        resultados[i] = f()
    threads = [threading.Thread(target=rodar, args=(i, f)) for i, f in enumerate(funcoes)]
    for t in threads:
        t.start()
    for t in threads:
        t.join(30)
    return resultados


def test_duas_conclusoes_simultaneas_do_mesmo_link_so_uma_vence(app, client, caixa, engine):
    so_postgres(engine)
    register(client, 'duplo@example.com')
    client.post('/api/auth/password/forgot', json={'email': 'duplo@example.com'})
    token = token_do(mensagens(caixa)[0])
    for _ in range(3):   # repete para não depender de um único entrelaçamento
        c1, c2 = novo_cliente(app), novo_cliente(app)
        barreira = threading.Barrier(2)

        def concluir(c, senha):
            barreira.wait()
            return redefinir(c, token, nova=senha).status_code
        codigos = _em_paralelo(lambda: concluir(c1, 'vencedora-111111'), lambda: concluir(c2, 'vencedora-222222'))
        if _ == 0:
            assert sorted(codigos) == [204, 400]
            vencedora = 'vencedora-111111' if codigos[0] == 204 else 'vencedora-222222'
        else:
            assert codigos == [400, 400]
    assert entrar(novo_cliente(app), 'duplo@example.com', vencedora).status_code == 200


def _segurar_conta(engine, user_id, acao):
    """Abre outra transação que trava a conta e executa `acao(db)` sem confirmar ainda."""
    db = Session(engine)
    db.begin()
    db.execute(text('SELECT 1 FROM users WHERE id = :id FOR UPDATE'), {'id': user_id})
    acao(db)
    return db


def _esperar_bloqueio(engine, minimo=1, limite=10):
    """Espera até haver `minimo` transações aguardando trava (garante a ordem da corrida)."""
    fim = time.time() + limite
    while time.time() < fim:
        with engine.connect() as conn:
            n = conn.execute(text("SELECT count(*) FROM pg_stat_activity WHERE wait_event_type = 'Lock' "
                                  "AND datname = current_database()")).scalar()
        if n >= minimo:
            return
        time.sleep(0.02)
    raise AssertionError('a requisição não chegou a esperar a trava')


def test_login_concorrente_com_troca_de_senha_nao_cria_sessao_com_credencial_revogada(app, client, engine):
    so_postgres(engine)
    conta = register(client, 'corrida@example.com')
    client.post('/api/auth/logout')
    # A troca de senha (outra transação) trava a conta e ainda não confirmou...
    novo_hash = passwords.hash(NOVA)

    def trocar(db):
        db.execute(text('UPDATE users SET password_hash = :h WHERE id = :id'), {'h': novo_hash, 'id': conta['id']})
        db.execute(text('DELETE FROM auth_sessions WHERE user_id = :id'), {'id': conta['id']})
    segurando = _segurar_conta(engine, conta['id'], trocar)
    # ...o login com a senha antiga verifica o hash antigo e fica esperando a trava.
    resultado = {}
    t = threading.Thread(target=lambda: resultado.update(r=entrar(novo_cliente(app), 'corrida@example.com')))
    t.start()
    _esperar_bloqueio(engine)
    segurando.commit(); segurando.close()
    t.join(30)
    assert resultado['r'].status_code == 401
    assert contar(engine, AuthSession, conta['id']) == 0


def test_exclusao_concorrente_com_sorteio_e_login_nao_deixa_orfaos(app, client, relogio, engine):
    so_postgres(engine)
    from app.services import contas
    conta = register(client, 'orfa@example.com')
    cabecalho_qr = qr(client)
    login_paralelo = novo_cliente(app)
    # A exclusão trava a conta e apaga tudo, mas ainda não confirmou...
    segurando = _segurar_conta(engine, conta['id'], lambda db: contas.excluir_conta(db, conta['id']))
    # ...enquanto o baú é aberto e um novo login acontece com a senha correta.
    resultados = {}
    t1 = threading.Thread(target=lambda: resultados.update(
        bau=client.post('/api/draws', headers={**cabecalho_qr, 'Idempotency-Key': 'corrida'})))
    t2 = threading.Thread(target=lambda: resultados.update(login=entrar(login_paralelo, 'orfa@example.com')))
    t1.start(); t2.start()
    _esperar_bloqueio(engine, minimo=2)
    segurando.commit(); segurando.close()
    t1.join(30); t2.join(30)
    assert resultados['bau'].status_code == 401
    assert resultados['login'].status_code == 401
    with engine.connect() as conn:
        for tabela in ('user_cards', 'draw_requests', 'auth_sessions', 'password_resets'):
            orfas = conn.execute(text(f'SELECT count(*) FROM {tabela} t WHERE NOT EXISTS '
                                      '(SELECT 1 FROM users u WHERE u.id = t.user_id)')).scalar()
            assert orfas == 0, tabela
    assert contar(engine, UserCard, conta['id']) == 0


# ---------------------------------------------------------------- ordem das travas (PostgreSQL)
#
# Regressão da revisão de 04/12 (commit de7c839): concluir a recuperação travava o pedido e depois
# a conta, enquanto a troca de senha travava a conta e depois os pedidos → impasse (40P01) e 503.
# Agora todas as operações travam a CONTA primeiro. Coordenação determinística: um gancho de
# evento do SQLAlchemy (só observa; não troca funções nem consultas do projeto) segura a primeira
# operação logo depois de ela travar a conta; o teste confirma que a segunda está esperando a
# trava no PostgreSQL e então libera a primeira. Cada cenário roda nas duas ordens.

class PausaAposTravarConta:
    """Pausa a PRIMEIRA consulta `SELECT … FROM users … FOR UPDATE` executada depois de armada."""

    def __init__(self, engine):
        from sqlalchemy import event
        self.engine, self.event = engine, event
        self.armada, self.chegou, self.liberar = False, threading.Event(), threading.Event()
        event.listen(engine, 'after_cursor_execute', self._depois)

    def _depois(self, conn, cursor, statement, params, context, executemany):
        if self.armada and 'FOR UPDATE' in statement and 'FROM users' in statement:
            self.armada = False
            self.chegou.set()
            self.liberar.wait(30)

    def armar(self):
        self.chegou.clear(); self.liberar.clear(); self.armada = True

    def remover(self):
        self.liberar.set()
        self.event.remove(self.engine, 'after_cursor_execute', self._depois)


@pytest.fixture
def pausa(engine):
    so_postgres(engine)
    p = PausaAposTravarConta(engine)
    yield p
    p.remover()


def _corrida(pausa, engine, primeira, segunda):
    """`primeira` trava a conta e fica parada; `segunda` começa e precisa ESPERAR a trava;
    então a primeira segue. Devolve (resposta da primeira, resposta da segunda)."""
    r = {}
    pausa.armar()
    t1 = threading.Thread(target=lambda: r.update(a=primeira()))
    t1.start()
    assert pausa.chegou.wait(20), 'a primeira operação não travou a conta'
    t2 = threading.Thread(target=lambda: r.update(b=segunda()))
    t2.start()
    _esperar_bloqueio(engine)            # a segunda está parada na trava (não passou à frente)
    pausa.liberar.set()
    t1.join(30); t2.join(30)
    assert not t1.is_alive() and not t2.is_alive(), 'impasse: alguma operação não terminou'
    return r['a'], r['b']


def _conta_com_link(app, client, caixa, email_):
    conta = register(client, email_)
    client.post('/api/auth/password/forgot', json={'email': email_})
    return conta, token_do(mensagens(caixa)[-1])


def _senha_vale(app, email_, senha):
    return entrar(novo_cliente(app), email_, senha).status_code == 200


def test_troca_de_senha_trava_antes_e_recuperacao_espera_sem_impasse(app, client, caixa, engine, pausa):
    """Interleaving reproduzido na revisão: a troca segura a conta; a recuperação chega depois."""
    _, token = _conta_com_link(app, client, caixa, 'ordem1@example.com')
    troca_r, recuperacao_r = _corrida(pausa, engine, lambda: troca(client),
                                      lambda: redefinir(novo_cliente(app), token, nova='senha-do-link-111'))
    assert (troca_r.status_code, recuperacao_r.status_code) == (204, 400), (troca_r.text, recuperacao_r.text)
    # A troca invalidou o link pendente; vale a senha da troca, e o link não serve mais.
    assert _senha_vale(app, 'ordem1@example.com', NOVA)
    assert redefinir(novo_cliente(app), token, nova='senha-do-link-222').status_code == 400


def test_recuperacao_trava_antes_e_troca_de_senha_espera_sem_impasse(app, client, caixa, engine, pausa):
    _, token = _conta_com_link(app, client, caixa, 'ordem2@example.com')
    recuperacao_r, troca_r = _corrida(pausa, engine, lambda: redefinir(novo_cliente(app), token, nova='senha-do-link-111'),
                                      lambda: troca(client))
    # A recuperação venceu e revogou as sessões: a troca (com a sessão antiga) recebe 401, não 503.
    assert (recuperacao_r.status_code, troca_r.status_code) == (204, 401), (recuperacao_r.text, troca_r.text)
    assert _senha_vale(app, 'ordem2@example.com', 'senha-do-link-111')
    assert not _senha_vale(app, 'ordem2@example.com', NOVA)


def test_emissao_de_outro_link_trava_antes_e_recuperacao_espera(app, client, caixa, engine, pausa):
    _, antigo = _conta_com_link(app, client, caixa, 'emite1@example.com')
    pedido_r, recuperacao_r = _corrida(pausa, engine,
                                       lambda: novo_cliente(app).post('/api/auth/password/forgot', json={'email': 'emite1@example.com'}),
                                       lambda: redefinir(novo_cliente(app), antigo, nova='senha-do-link-111'))
    assert (pedido_r.status_code, recuperacao_r.status_code) == (202, 400)   # o link novo substituiu o antigo
    novo = token_do(mensagens(caixa)[-1])
    assert novo != antigo and redefinir(novo_cliente(app), novo, nova='senha-do-link-222').status_code == 204
    assert _senha_vale(app, 'emite1@example.com', 'senha-do-link-222')


def test_recuperacao_trava_antes_e_emissao_de_outro_link_espera(app, client, caixa, engine, pausa):
    _, antigo = _conta_com_link(app, client, caixa, 'emite2@example.com')
    recuperacao_r, pedido_r = _corrida(pausa, engine, lambda: redefinir(novo_cliente(app), antigo, nova='senha-do-link-111'),
                                       lambda: novo_cliente(app).post('/api/auth/password/forgot', json={'email': 'emite2@example.com'}))
    assert (recuperacao_r.status_code, pedido_r.status_code) == (204, 202)
    # O link emitido depois da recuperação é válido (criado já com a senha nova em vigor).
    novo = [token_do(m) for m in mensagens(caixa) if '#token=' in corpo(m)][-1]
    assert novo != antigo and redefinir(novo_cliente(app), novo, nova='senha-do-link-222').status_code == 204


def test_exclusao_trava_antes_e_recuperacao_espera_sem_orfaos(app, client, caixa, engine, pausa):
    conta, token = _conta_com_link(app, client, caixa, 'excl1@example.com')
    exclusao_r, recuperacao_r = _corrida(pausa, engine,
                                         lambda: client.post('/api/account/delete', json={'password': SENHA, 'confirm_loss': True}),
                                         lambda: redefinir(novo_cliente(app), token, nova='senha-do-link-111'))
    assert (exclusao_r.status_code, recuperacao_r.status_code) == (204, 400)
    for modelo in (AuthSession, PasswordReset, UserCard, DrawRequest):
        assert contar(engine, modelo, conta['id']) == 0, modelo
    assert not _senha_vale(app, 'excl1@example.com', 'senha-do-link-111')


def test_recuperacao_trava_antes_e_exclusao_espera(app, client, caixa, engine, pausa):
    conta, token = _conta_com_link(app, client, caixa, 'excl2@example.com')
    recuperacao_r, exclusao_r = _corrida(pausa, engine, lambda: redefinir(novo_cliente(app), token, nova='senha-do-link-111'),
                                         lambda: client.post('/api/account/delete', json={'password': SENHA, 'confirm_loss': True}))
    # A senha mudou enquanto a exclusão esperava: a confirmação feita com a senha antiga não vale.
    assert (recuperacao_r.status_code, exclusao_r.status_code) == (204, 401)
    assert _senha_vale(app, 'excl2@example.com', 'senha-do-link-111')


def test_duas_conclusoes_coordenadas_do_mesmo_link_so_uma_vence(app, client, caixa, engine, pausa):
    _, token = _conta_com_link(app, client, caixa, 'duplo2@example.com')
    a, b = _corrida(pausa, engine, lambda: redefinir(novo_cliente(app), token, nova='primeira-senha-11'),
                    lambda: redefinir(novo_cliente(app), token, nova='segunda-senha-22'))
    assert (a.status_code, b.status_code) == (204, 400)
    assert _senha_vale(app, 'duplo2@example.com', 'primeira-senha-11')


def test_limpeza_nao_espera_travas_e_pula_linhas_em_uso(client, engine):
    so_postgres(engine)
    from app.limpeza import limpar
    conta = register(client, 'limpa-trava@example.com')
    agora = datetime.now(timezone.utc)
    with Session(engine) as db, db.begin():
        for i in (1, 2):
            db.add(AuthSession(id=f'vencida-{i}', user_id=conta['id'], expires_at=agora - timedelta(minutes=5)))
    segurando = Session(engine)           # outra transação usando a sessão vencida 1 (ex.: uma troca de senha)
    segurando.begin()
    segurando.execute(text("SELECT 1 FROM auth_sessions WHERE id = 'vencida-1' FOR UPDATE"))
    resultado = {}
    t = threading.Thread(target=lambda: resultado.update(r=_limpar(engine, limpar)), daemon=True)
    try:
        t.start(); t.join(10)
        assert not t.is_alive(), 'a limpeza esperou uma trava'
    finally:
        segurando.rollback(); segurando.close()   # libera mesmo se falhar (não trava o teardown)
        t.join(10)
    assert resultado['r'] == {'sessoes_expiradas': 1, 'recuperacoes_encerradas': 0}
    with Session(engine) as db:
        assert set(db.scalars(select(AuthSession.id).where(AuthSession.id.like('vencida-%')))) == {'vencida-1'}
    assert client.get('/api/auth/me').status_code == 200


def _limpar(engine, limpar):
    with Session(engine) as db, db.begin():
        return limpar(db)
