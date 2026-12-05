"""Envio de e-mail por SMTP contra um servidor FALSO local (nenhuma mensagem sai deste computador).

O servidor de teste fala o mínimo de SMTP (EHLO, STARTTLS, AUTH PLAIN, MAIL, RCPT, DATA, QUIT)
com um certificado autoassinado gerado na hora pelo openssl. Confere: TLS obrigatório com
certificado verificado, autenticação, timeout e a recuperação de senha de ponta a ponta.
"""
import base64
import email
import email.policy
import re
import shutil
import socket
import ssl
import subprocess
import threading
import time
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from app.core.config import RAIZ, Settings
from app.services.email import FalhaNoEnvio, Smtp, criar_enviador
from conftest import register
from test_contas import NOVA, ajustar, entrar, novo_cliente, redefinir  # noqa: F401 (fixture)

USUARIO, SENHA_SMTP = 'remetente-teste', 'senha-smtp-ficticia'


@pytest.fixture(scope='module')
def certificado(tmp_path_factory):
    if not shutil.which('openssl'):
        pytest.skip('openssl indisponível para gerar o certificado de teste.')
    pasta = tmp_path_factory.mktemp('tls')
    subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
                    '-keyout', str(pasta / 'chave.pem'), '-out', str(pasta / 'cert.pem'),
                    '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1'],
                   check=True, capture_output=True)
    return pasta / 'cert.pem', pasta / 'chave.pem'


class SmtpFalso:
    """modo: 'starttls' (padrão), 'texto' (sem STARTTLS), 'tls' (TLS direto) ou 'mudo' (não responde)."""

    def __init__(self, certificado, modo='starttls'):
        self.cert, self.chave = certificado
        self.modo = modo
        self.mensagens, self.comandos = [], []
        self.servidor = socket.socket()
        self.servidor.bind(('127.0.0.1', 0))
        self.servidor.listen(5)
        self.porta = self.servidor.getsockname()[1]
        self.ativo = True
        threading.Thread(target=self._aceitar, daemon=True).start()

    def _contexto(self):
        ctx = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
        ctx.load_cert_chain(self.cert, self.chave)
        return ctx

    def _aceitar(self):
        while self.ativo:
            try:
                conexao, _ = self.servidor.accept()
            except OSError:
                return
            threading.Thread(target=self._atender, args=(conexao,), daemon=True).start()

    def _atender(self, conexao):
        try:
            if self.modo == 'mudo':
                time.sleep(5)
                return
            if self.modo == 'tls':
                conexao = self._contexto().wrap_socket(conexao, server_side=True)
            seguro = self.modo == 'tls'
            arquivo = conexao.makefile('rb')
            enviar = lambda texto: conexao.sendall(texto.encode() + b'\r\n')
            enviar('220 smtp-falso ESMTP')
            autenticado = False
            while True:
                linha = arquivo.readline().decode().rstrip('\r\n')
                if not linha:
                    return
                self.comandos.append(linha.split(' ')[0].upper())
                cmd = linha.upper()
                if cmd.startswith(('EHLO', 'HELO')):
                    extras = []
                    if not seguro and self.modo == 'starttls':
                        extras.append('STARTTLS')
                    if seguro:
                        extras.append('AUTH PLAIN')
                    linhas = ['smtp-falso', *extras]
                    for i, item in enumerate(linhas):
                        enviar(('250 ' if i == len(linhas) - 1 else '250-') + item)
                elif cmd == 'STARTTLS':
                    enviar('220 pronto')
                    conexao = self._contexto().wrap_socket(conexao, server_side=True)
                    arquivo = conexao.makefile('rb')
                    enviar = lambda texto, c=conexao: c.sendall(texto.encode() + b'\r\n')
                    seguro = True
                elif cmd.startswith('AUTH PLAIN'):
                    _, usuario, senha = base64.b64decode(linha.split(' ', 2)[2]).decode().split('\0')
                    autenticado = (usuario, senha) == (USUARIO, SENHA_SMTP)
                    enviar('235 ok' if autenticado else '535 credenciais inválidas')
                elif cmd.startswith(('MAIL', 'RCPT')):
                    enviar('250 ok' if autenticado else '530 autentique-se')
                elif cmd == 'DATA':
                    enviar('354 envie')
                    dados = b''
                    while not dados.endswith(b'\r\n.\r\n'):
                        dados += arquivo.readline()
                    self.mensagens.append(email.message_from_bytes(dados[:-5], policy=email.policy.default))
                    enviar('250 aceita')
                elif cmd == 'QUIT':
                    enviar('221 tchau')
                    return
                else:
                    enviar('502 ?')
        except (OSError, ssl.SSLError, ValueError):
            return
        finally:
            conexao.close()

    def fechar(self):
        self.ativo = False
        self.servidor.close()


@pytest.fixture
def smtp_falso(certificado):
    servidores = []

    def criar(modo='starttls'):
        servidor = SmtpFalso(certificado, modo)
        servidores.append(servidor)
        return servidor
    yield criar
    for servidor in servidores:
        servidor.fechar()


def config(servidor, certificado, **extra):
    base = dict(smtp_host='127.0.0.1', smtp_port=servidor.porta, smtp_security='starttls',
                smtp_timeout_seconds=2, smtp_ca_file=certificado[0], smtp_username=USUARIO,
                smtp_password=SimpleNamespace(get_secret_value=lambda: SENHA_SMTP),
                email_from='Baú das Lendas <nao-responda@bau.example>')
    return SimpleNamespace(**{**base, **extra})


def test_smtp_starttls_com_certificado_verificado_e_autenticacao(smtp_falso, certificado):
    servidor = smtp_falso()
    Smtp(config(servidor, certificado)).enviar('pessoa@example.com', 'Assunto com acentuação', 'Olá, corpo ✓')
    assert len(servidor.mensagens) == 1
    msg = servidor.mensagens[0]
    assert msg['To'] == 'pessoa@example.com' and msg['Subject'] == 'Assunto com acentuação'
    assert msg.get_content().strip() == 'Olá, corpo ✓'
    # A ordem prova que nada (nem a senha) trafegou antes do TLS.
    assert servidor.comandos.index('STARTTLS') < servidor.comandos.index('AUTH')


def test_smtp_tls_direto(smtp_falso, certificado):
    servidor = smtp_falso('tls')
    Smtp(config(servidor, certificado, smtp_security='tls')).enviar('p@example.com', 'x', 'y')
    assert len(servidor.mensagens) == 1


def test_smtp_recusa_certificado_nao_confiavel(smtp_falso, certificado):
    servidor = smtp_falso()
    with pytest.raises(FalhaNoEnvio):
        Smtp(config(servidor, certificado, smtp_ca_file=None)).enviar('p@example.com', 'x', 'y')
    assert servidor.mensagens == [] and 'AUTH' not in servidor.comandos


def test_smtp_sem_starttls_nunca_envia_em_texto_puro(smtp_falso, certificado):
    servidor = smtp_falso('texto')
    with pytest.raises(FalhaNoEnvio):
        Smtp(config(servidor, certificado)).enviar('p@example.com', 'x', 'y')
    assert 'AUTH' not in servidor.comandos and 'MAIL' not in servidor.comandos


def test_smtp_credencial_errada_e_timeout_viram_falha(smtp_falso, certificado):
    servidor = smtp_falso()
    with pytest.raises(FalhaNoEnvio):
        Smtp(config(servidor, certificado, smtp_password=SimpleNamespace(get_secret_value=lambda: 'errada'))
             ).enviar('p@example.com', 'x', 'y')
    mudo = smtp_falso('mudo')
    inicio = time.monotonic()
    with pytest.raises(FalhaNoEnvio):
        Smtp(config(mudo, certificado, smtp_timeout_seconds=1)).enviar('p@example.com', 'x', 'y')
    assert time.monotonic() - inicio < 4


def test_recuperacao_de_ponta_a_ponta_pelo_smtp_falso(app, client, ajustar, smtp_falso, certificado):
    servidor = smtp_falso()
    register(client, 'smtp@example.com')
    ajustar(email_backend='smtp', smtp_host='127.0.0.1', smtp_port=str(servidor.porta), smtp_ca_file=str(certificado[0]),
            smtp_username=USUARIO, smtp_password=SENHA_SMTP, email_from='nao-responda@bau.example',
            smtp_timeout_seconds='2')
    assert client.get('/api/auth/password/recovery').json()['available'] is True
    assert client.post('/api/auth/password/forgot', json={'email': 'smtp@example.com'}).status_code == 202
    assert len(servidor.mensagens) == 1
    token = re.search(r'#token=([A-Za-z0-9_-]+)', servidor.mensagens[0].get_content()).group(1)
    assert redefinir(novo_cliente(app), token).status_code == 204
    assert entrar(novo_cliente(app), 'smtp@example.com', NOVA).status_code == 200
    assert len(servidor.mensagens) == 2 and 'alterada' in servidor.mensagens[1]['Subject']


# ---------------------------------------------------------------- configuração

BASE = dict(_env_file=None, database_url='sqlite://', jwt_secret='x' * 40)
PROD = dict(BASE, app_env='production', cookie_secure=True, allowed_origins=['https://bau.example'])
DEV = dict(BASE, app_env='development', cookie_secure=False)


def test_configuracao_de_email_e_origem_publica():
    # Padrões: caixa local fora de produção; nada em produção (recuperação indisponível).
    assert Settings(**DEV).email_mode == 'local' and Settings(**DEV).link_origin == 'http://localhost:5175'
    assert Settings(**PROD).email_mode == 'none' and Settings(**PROD).link_origin is None
    assert criar_enviador(Settings(**PROD)) is None
    with pytest.raises(ValidationError, match='não pode ser usado em produção'):
        Settings(**PROD, email_backend='local')
    with pytest.raises(ValidationError, match='SMTP_HOST e EMAIL_FROM'):
        Settings(**DEV, email_backend='smtp')
    with pytest.raises(ValidationError, match='juntos'):
        Settings(**DEV, email_backend='smtp', smtp_host='smtp.example', email_from='a@example', smtp_username='u')
    with pytest.raises(ValidationError, match='autenticado'):
        Settings(**PROD, email_backend='smtp', smtp_host='smtp.example', email_from='a@example')
    ok = Settings(**PROD, email_backend='smtp', smtp_host='smtp.example', email_from='a@example',
                  smtp_username='u', smtp_password='p', public_origin='https://bau.example')
    assert ok.link_origin == 'https://bau.example' and 'p' not in repr(ok.smtp_password)
    # Origem pública: precisa ser uma das origens permitidas, sem caminho; https em produção.
    with pytest.raises(ValidationError, match='ALLOWED_ORIGINS'):
        Settings(**DEV, public_origin='https://outro.example')
    with pytest.raises(ValidationError, match='sem caminho'):
        Settings(**dict(DEV, allowed_origins=['http://localhost:5175/x']), public_origin='http://localhost:5175/x')
    with pytest.raises(ValidationError, match='https'):
        Settings(**dict(PROD, allowed_origins=['https://bau.example', 'http://bau.example']), public_origin='http://bau.example')
    # Caixa de saída nunca dentro do que o site serve.
    for publica in (RAIZ / 'public' / 'caixa', RAIZ / 'dist'):
        with pytest.raises(ValidationError, match='public/ ou dist/'):
            Settings(**DEV, email_outbox_dir=publica)
