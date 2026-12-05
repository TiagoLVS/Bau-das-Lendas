"""Inicialização suportada da API: `python -m app.servidor [--host H] [--port P] [--reload]`.

Fixa a política de IP do cliente (ver docs/SEGURANCA.md, "Origem do IP"):
- o Uvicorn NÃO interpreta cabeçalhos encaminhados (proxy_headers=False): `request.client` é
  sempre o endereço real da conexão TCP;
- a APLICAÇÃO é a única camada que interpreta X-Forwarded-For, e só quando a conexão vem de um
  proxy listado em TRUSTED_PROXIES (padrão: nenhum).

Rodar `uvicorn app.main:app` sem `--no-proxy-headers` reabre a falha corrigida em 04/12/2026:
o Uvicorn 0.54 confia por padrão em 127.0.0.1/::1 (onde o proxy local conecta) e reescreve o
IP com o valor que o cliente mandou, contornando o limite por IP.
"""
import argparse

import uvicorn


def main(argv=None):
    parser = argparse.ArgumentParser(description='API do Baú das Lendas (sem interpretação de proxy no Uvicorn).')
    parser.add_argument('--host', default='127.0.0.1', help='endereço de escuta (padrão: só este computador)')
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--reload', action='store_true', help='recarrega ao editar o código (desenvolvimento)')
    args = parser.parse_args(argv)
    uvicorn.run('app.main:app', host=args.host, port=args.port, reload=args.reload,
                proxy_headers=False, forwarded_allow_ips='', server_header=False)


if __name__ == '__main__':
    main()
