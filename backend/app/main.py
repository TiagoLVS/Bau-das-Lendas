import logging

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.rate_limit import LimitesDeAutenticacao
from app.db.session import get_db
from app.routers import auth, conta, game
from app.services.collection import LimiteDiario
from app.services.raridade import carregar_raridades

# Cabeçalhos das respostas da API (JSON). As páginas HTML recebem os seus no servidor do site
# (vite.config.ts no uso local; servidor web/proxy na hospedagem). Ver docs/SEGURANCA.md.
# Revisão Alembic que este código exige (/api/health confere; ver database/README.md).
REVISAO_DO_BANCO = '0002'

CABECALHOS_API = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
}


class CorpoGrandeDemais(Exception):
    pass


class LimiteDeCorpo:
    """Recusa (413) corpos acima de `limite` bytes sem lê-los inteiros: confere Content-Length
    quando existe e conta os bytes recebidos em partes (chunked ou sem tamanho declarado)."""

    def __init__(self, app, limite):
        self.app, self.limite = app, limite

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http':
            return await self.app(scope, receive, send)
        declarado = dict(scope.get('headers') or []).get(b'content-length')
        if declarado is not None:
            try:
                tamanho = int(declarado)
            except ValueError:
                return await _responder(send, 400, 'Requisição inválida.')
            if tamanho > self.limite:
                return await _responder(send, 413, 'Requisição grande demais.')
        estado = {'recebidos': 0, 'excedeu': False, 'iniciada': False, 'substituida': False}

        async def receber():
            mensagem = await receive()
            if mensagem['type'] == 'http.request':
                estado['recebidos'] += len(mensagem.get('body', b''))
                if estado['recebidos'] > self.limite:
                    # Para de ler aqui; a aplicação recebe um erro e a resposta vira 413.
                    estado['excedeu'] = True
                    raise CorpoGrandeDemais()
            return mensagem

        async def enviar(mensagem):
            if estado['excedeu']:
                # O FastAPI transforma o erro de leitura em 400; troca pela resposta 413.
                if not estado['substituida'] and not estado['iniciada']:
                    estado['substituida'] = True
                    await _responder(send, 413, 'Requisição grande demais.')
                return
            if mensagem['type'] == 'http.response.start':
                estado['iniciada'] = True
            await send(mensagem)

        try:
            await self.app(scope, receber, enviar)
        except CorpoGrandeDemais:
            if not estado['substituida'] and not estado['iniciada']:
                await _responder(send, 413, 'Requisição grande demais.')


async def _responder(send, status, detalhe):
    response = JSONResponse({'detail': detalhe}, status_code=status, headers=CABECALHOS_API)
    await response({'type': 'http'}, None, send)


def create_app():
    settings = get_settings()
    # Valida raridades/pesos antes de servir (erro claro se o arquivo estiver incoerente).
    carregar_raridades(settings.rarities_path, settings.catalog_path)
    producao = settings.is_production
    # Documentação automática só fora de produção (reduz exposição; não substitui autenticação).
    app = FastAPI(title='Baú das Lendas', version='1.1.0',
                  docs_url=None if producao else '/api/docs',
                  redoc_url=None if producao else '/api/redoc',
                  openapi_url=None if producao else '/api/openapi.json')
    app.state.limites = LimitesDeAutenticacao(settings)

    @app.middleware('http')
    async def csrf_and_headers(request: Request, call_next):
        # Header não simples + origem explícita: bloqueia submissões CSRF, inclusive login.
        if request.method in {'POST', 'PUT', 'PATCH', 'DELETE'}:
            if (request.headers.get('origin') not in settings.allowed_origins or
                    request.headers.get('x-bau-request') != '1'):
                return JSONResponse({'detail': 'Origem ou proteção CSRF inválida.'}, status_code=403,
                                    headers=CABECALHOS_API)
        response = await call_next(request)
        for nome, valor in CABECALHOS_API.items():
            # A página de documentação (só fora de produção) precisa carregar seus scripts.
            if nome == 'Content-Security-Policy' and request.url.path in ('/api/docs', '/api/redoc'):
                continue
            response.headers.setdefault(nome, valor)
        return response

    @app.exception_handler(SQLAlchemyError)
    async def database_error(request, exc):
        logging.getLogger(__name__).error('Falha no banco: %s', type(exc).__name__)
        return JSONResponse({'detail': 'Banco indisponível. Tente novamente com a mesma chave.'}, status_code=503)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request, exc):
        # O erro padrão inclui o input rejeitado, inclusive senhas. Não o devolva.
        return JSONResponse({'detail': 'Confira os dados informados.'}, status_code=422)

    @app.exception_handler(LimiteDiario)
    async def daily_limit(request, exc):
        return JSONResponse({'detail': exc.mensagem, 'code': 'daily_draw_limit',
                             'next_draw_at': exc.proxima.isoformat()}, status_code=409)

    @app.get('/api/health')
    def health(db: Session = Depends(get_db)):
        # A revisão do banco precisa ser a que este código espera (ex.: tabela de recuperação de senha).
        versoes = sorted(db.scalars(text('SELECT version_num FROM alembic_version')))
        if versoes != [REVISAO_DO_BANCO]:
            logging.getLogger(__name__).error('Banco na revisão %s; esperada %s.', versoes, REVISAO_DO_BANCO)
            return JSONResponse({'detail': f'Banco desatualizado: aplique a atualização {REVISAO_DO_BANCO} '
                                           '(database/04_contas_privacidade.sql no pgAdmin ou alembic upgrade head).'},
                                status_code=503)
        return {'status': 'ok'}

    app.include_router(auth.router)
    app.include_router(conta.router)
    app.include_router(game.router)
    app.add_middleware(CORSMiddleware, allow_origins=settings.allowed_origins, allow_credentials=True,
                       allow_methods=['GET', 'POST'],
                       allow_headers=['Content-Type', 'Idempotency-Key', 'X-Bau-Request', 'X-Bau-Qr'])
    # Mais externo: recusa corpos grandes antes de qualquer outro trabalho.
    app.add_middleware(LimiteDeCorpo, limite=settings.max_body_bytes)
    return app


app = create_app()
