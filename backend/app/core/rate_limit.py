"""Limite de tentativas de autenticação (janela fixa por chave, em memória do processo).

- Contadores expiram sozinhos (verificação preguiçosa a cada acesso; sem tarefa de limpeza).
- Número de chaves limitado (LRU): muitos e-mails/IPs diferentes não fazem a memória crescer.
- Seguro com requisições concorrentes (rotas síncronas do FastAPI rodam em threads).
- Reiniciar a API zera os contadores, e processos/réplicas diferentes NÃO compartilham estado:
  para vários trabalhadores em produção use um armazenamento compartilhado (ver docs/SEGURANCA.md).
"""
import ipaddress
import logging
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
        # Recuperação de senha: pedidos por IP e por e-mail (exista ou não a conta) e uso do link por IP.
        self.recuperacao_ip = JanelaFixa(settings.reset_request_ip_limit, settings.reset_window_seconds, chaves, relogio)
        self.recuperacao_email = JanelaFixa(settings.reset_request_email_limit, settings.reset_window_seconds, chaves, relogio)
        self.redefinicao_ip = JanelaFixa(settings.reset_confirm_ip_limit, settings.reset_window_seconds, chaves, relogio)
        # Confirmações de senha em ações sensíveis (troca, exportação, exclusão), por conta.
        self.acao_sensivel = JanelaFixa(settings.sensitive_action_limit, settings.sensitive_window_seconds, chaves, relogio)
        self.proxies = [ipaddress.ip_network(p, strict=False) for p in settings.trusted_proxies]

    def _confiavel(self, ip):
        return ip is not None and any(ipaddress.ip_address(ip) in rede for rede in self.proxies)

    def ip_do_cliente(self, request):
        """IP usado nos limites. Política (docs/SEGURANCA.md, "Origem do IP"):
        - o Uvicorn NÃO interpreta cabeçalhos (python -m app.servidor): request.client é a conexão TCP;
        - X-Forwarded-For só é lido se essa conexão vier de um proxy em TRUSTED_PROXIES; então vale o
          último endereço da cadeia que não é proxy confiável (valores à esquerda, escritos pelo
          cliente, são ignorados). Valor malformado → usa a própria conexão (o cliente não escolhe a chave)."""
        direto = normalizar_ip(request.client.host) if request.client else None
        direto = direto or 'desconhecido'
        cadeia = _cadeia(request.headers)
        if not self.proxies or not self._confiavel(direto if direto != 'desconhecido' else None):
            _avisar_se_reescrito(direto, cadeia)
            return direto
        for item in reversed(cadeia):
            ip = normalizar_ip(item)
            if ip is None:
                return direto
            if not self._confiavel(ip):
                return ip
        return direto


def normalizar_ip(valor):
    """Forma canônica de um endereço (ou None se inválido): IPv4 mapeado em IPv6 vira IPv4,
    IPv6 em forma curta minúscula, sem colchetes, porta nem zona."""
    if not isinstance(valor, str):
        return None
    v = valor.strip().strip('"')
    if v.startswith('['):
        v = v[1:v.find(']')] if ']' in v else ''
    elif v.count(':') == 1 and '.' in v:
        v = v.split(':', 1)[0]                     # IPv4:porta
    v = v.split('%', 1)[0]                          # zona IPv6 (fe80::1%eth0)
    if not v or len(v) > 45:
        return None
    try:
        ip = ipaddress.ip_address(v)
    except ValueError:
        return None
    if ip.version == 6 and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return str(ip)


def _cadeia(headers):
    """X-Forwarded-For como uma cadeia só (cabeçalhos repetidos unidos na ordem), sem vazios."""
    valores = headers.getlist('x-forwarded-for') if hasattr(headers, 'getlist') else [headers.get('x-forwarded-for', '')]
    return [p.strip() for v in valores if v for p in v.split(',') if p.strip()][-64:]   # as da direita (escritas pelos proxies)


_avisado = False


def _avisar_se_reescrito(direto, cadeia):
    """Sinal de que um servidor ASGI à frente já reescreveu o IP a partir do X-Forwarded-For
    (ex.: `uvicorn app.main:app` sem --no-proxy-headers). Avisa uma vez no log; não muda a resposta."""
    global _avisado
    if _avisado or not cadeia or normalizar_ip(cadeia[-1]) != direto:
        return
    _avisado = True
    logging.getLogger(__name__).warning(
        'O IP da conexão coincide com o X-Forwarded-For: o servidor parece estar reescrevendo o IP do '
        'cliente, o que permite contornar o limite por IP. Inicie a API com `python -m app.servidor` '
        '(ou uvicorn com --no-proxy-headers). Ver docs/SEGURANCA.md.')


def mensagem_espera(segundos):
    minutos = max(1, math.ceil(segundos / 60))
    quando = f'{minutos} minuto' + ('s' if minutos > 1 else '')
    return f'Muitas tentativas seguidas. Por segurança, tente novamente em {quando}.'
