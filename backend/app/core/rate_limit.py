"""Limite de tentativas de autenticação (janela fixa por chave, em memória do processo).

- Contadores expiram sozinhos (verificação preguiçosa a cada acesso; sem tarefa de limpeza).
- Número de chaves limitado (LRU): muitos e-mails/IPs diferentes não fazem a memória crescer.
- Seguro com requisições concorrentes (rotas síncronas do FastAPI rodam em threads).
- Reiniciar a API zera os contadores, e processos/réplicas diferentes NÃO compartilham estado:
  para vários trabalhadores em produção use um armazenamento compartilhado (ver docs/SEGURANCA.md).
"""
import ipaddress
import math
import threading
import time
from collections import OrderedDict


class JanelaFixa:
    def __init__(self, limite, janela, max_chaves=10000, relogio=time.monotonic):
        self.limite, self.janela, self.max_chaves, self.relogio = limite, janela, max_chaves, relogio
        self._contagens = OrderedDict()   # chave -> (início da janela, tentativas)
        self._trava = threading.Lock()

    def registrar(self, chave):
        """Conta uma tentativa. Devolve None se permitida, ou os segundos até liberar."""
        agora = self.relogio()
        with self._trava:
            inicio, tentativas = self._contagens.get(chave, (agora, 0))
            if agora - inicio >= self.janela:
                inicio, tentativas = agora, 0
            tentativas += 1
            self._contagens[chave] = (inicio, tentativas)
            self._contagens.move_to_end(chave)
            # Expiração preguiçosa das chaves menos usadas + teto de memória.
            while self._contagens:
                antiga, (inicio_antiga, _) = next(iter(self._contagens.items()))
                if antiga != chave and (agora - inicio_antiga >= self.janela or len(self._contagens) > self.max_chaves):
                    self._contagens.popitem(last=False)
                else:
                    break
            if tentativas > self.limite:
                return max(1, math.ceil(inicio + self.janela - agora))
            return None

    def __len__(self):
        return len(self._contagens)


class LimitesDeAutenticacao:
    def __init__(self, settings, relogio=time.monotonic):
        chaves = settings.rate_limit_max_keys
        self.login_ip = JanelaFixa(settings.login_ip_limit, settings.auth_window_seconds, chaves, relogio)
        self.login_email = JanelaFixa(settings.login_email_limit, settings.auth_window_seconds, chaves, relogio)
        self.cadastro_ip = JanelaFixa(settings.register_ip_limit, settings.register_window_seconds, chaves, relogio)
        self.proxies = [ipaddress.ip_network(p, strict=False) for p in settings.trusted_proxies]

    def _confiavel(self, endereco):
        try:
            ip = ipaddress.ip_address(endereco)
        except ValueError:
            return False
        return any(ip in rede for rede in self.proxies)

    def ip_do_cliente(self, request):
        """IP de quem conectou. X-Forwarded-For só vale se a conexão vier de um proxy confiável;
        nesse caso usa o último endereço da cadeia que não for de proxy confiável."""
        direto = request.client.host if request.client else 'desconhecido'
        if not self.proxies or not self._confiavel(direto):
            return direto
        cadeia = [p.strip() for p in request.headers.get('x-forwarded-for', '').split(',') if p.strip()]
        for endereco in reversed(cadeia):
            if not self._confiavel(endereco):
                return endereco if _valido(endereco) else direto
        return direto


def _valido(endereco):
    try:
        ipaddress.ip_address(endereco)
        return True
    except ValueError:
        return False


def mensagem_espera(segundos):
    minutos = max(1, math.ceil(segundos / 60))
    quando = f'{minutos} minuto' + ('s' if minutos > 1 else '')
    return f'Muitas tentativas seguidas. Por segurança, tente novamente em {quando}.'
