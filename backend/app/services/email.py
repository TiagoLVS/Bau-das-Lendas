"""Envio de e-mails (recuperação de senha e avisos de segurança) — docs/CONTAS-E-PRIVACIDADE.md.

Dois adaptadores atrás da mesma interface `enviar(para, assunto, texto)`:
- CaixaLocal: grava cada mensagem como arquivo .eml num diretório privado (desenvolvimento/testes).
  Recusada em produção pela configuração. Nada é entregue a ninguém.
- Smtp: servidor SMTP com TLS obrigatório (STARTTLS ou TLS direto), certificado verificado,
  timeout e autenticação. Sem SMTP configurado (EMAIL_BACKEND=none) não há enviador: a
  recuperação fica indisponível — nunca se finge que a mensagem foi entregue.

O conteúdo das mensagens (links com token) nunca vai para o log; falhas registram só o tipo do erro.
"""
import logging
import os
import smtplib
import ssl
import time
from datetime import datetime, timezone
from email.message import EmailMessage
from email.utils import make_msgid
from pathlib import Path
from uuid import uuid4

log = logging.getLogger(__name__)


class FalhaNoEnvio(Exception):
    pass


def _mensagem(remetente, para, assunto, texto):
    msg = EmailMessage()
    msg['From'] = remetente
    msg['To'] = para
    msg['Subject'] = assunto
    msg['Date'] = datetime.now(timezone.utc).strftime('%a, %d %b %Y %H:%M:%S +0000')
    msg['Message-ID'] = make_msgid(domain='bau-das-lendas.local')
    msg['Auto-Submitted'] = 'auto-generated'
    msg.set_content(texto, charset='utf-8')
    return msg


class CaixaLocal:
    """Caixa de saída local: um arquivo .eml por mensagem, diretório 0700 e arquivos 0600."""
    tipo = 'local'

    def __init__(self, diretorio: Path, remetente: str):
        self.diretorio, self.remetente = Path(diretorio), remetente

    def enviar(self, para, assunto, texto):
        try:
            self.diretorio.mkdir(mode=0o700, parents=True, exist_ok=True)
            os.chmod(self.diretorio, 0o700)
            # Nome ordenável pela hora de criação (ns) + sufixo aleatório.
            nome = f"{time.time_ns():020d}-{uuid4().hex[:8]}.eml"
            caminho = self.diretorio / nome
            # O_EXCL + 0600: criado já privado, nunca sobrescreve outro arquivo.
            fd = os.open(caminho, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            with os.fdopen(fd, 'wb') as arquivo:
                arquivo.write(_mensagem(self.remetente, para, assunto, texto).as_bytes())
        except OSError as erro:
            raise FalhaNoEnvio(type(erro).__name__) from None


class Smtp:
    tipo = 'smtp'

    def __init__(self, settings):
        self.s = settings

    def _contexto(self):
        contexto = ssl.create_default_context(cafile=str(self.s.smtp_ca_file) if self.s.smtp_ca_file else None)
        contexto.minimum_version = ssl.TLSVersion.TLSv1_2
        return contexto   # check_hostname=True e CERT_REQUIRED (padrão): nunca desligados

    def enviar(self, para, assunto, texto):
        s = self.s
        contexto = self._contexto()
        try:
            if s.smtp_security == 'tls':
                cliente = smtplib.SMTP_SSL(s.smtp_host, s.smtp_port, timeout=s.smtp_timeout_seconds, context=contexto)
            else:
                cliente = smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=s.smtp_timeout_seconds)
            with cliente:
                cliente.ehlo()
                if s.smtp_security == 'starttls':
                    # Sem suporte a STARTTLS = erro (SMTPNotSupportedError): nunca envia em texto puro.
                    cliente.starttls(context=contexto)
                    cliente.ehlo()
                if s.smtp_username:
                    cliente.login(s.smtp_username, s.smtp_password.get_secret_value())
                cliente.send_message(_mensagem(s.email_from, para, assunto, texto))
        except (OSError, smtplib.SMTPException, ssl.SSLError) as erro:
            raise FalhaNoEnvio(type(erro).__name__) from None


def criar_enviador(settings):
    """Enviador configurado, ou None quando o envio está desligado (recuperação indisponível)."""
    modo = settings.email_mode
    if modo == 'local':
        return CaixaLocal(settings.email_outbox_dir, settings.email_from or 'Baú das Lendas <nao-responda@localhost>')
    if modo == 'smtp':
        return Smtp(settings)
    return None
