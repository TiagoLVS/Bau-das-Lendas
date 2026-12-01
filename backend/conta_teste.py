"""Dados mínimos para testes de navegador, SOMENTE em banco de testes separado.

Uso (pasta backend, venv do projeto):
    BAU_TEST_DATABASE_URL=postgresql+psycopg://...banco_de_testes... \\
        python conta_teste.py conceder --email conta@example.com --ids id1,id2
    BAU_TEST_DATABASE_URL=... python conta_teste.py remover --email a@example.com --email b@example.com

- A conta precisa ter sido criada pela API (cadastro real, senha em hash, sessão e CSRF
  intactos). Este script não cria contas nem senhas.
- `conceder` grava cartas diretamente no banco de TESTES para montar um cenário conhecido
  (ex.: as 8 cartas ilustradas), algo impossível pelo sorteio aleatório. Não existe rota ou
  atalho de produção equivalente.
- `remover` apaga apenas as contas informadas (e suas cartas, sorteios e sessões).
- Travas: exige BAU_TEST_DATABASE_URL; recusa o mesmo servidor/porta/banco de DATABASE_URL
  (backend/.env ou ambiente); só aceita e-mails @example.com. Nada de URL ou senha é impresso.
"""
import argparse
from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
import sys

from dotenv import dotenv_values
from sqlalchemy import create_engine, delete, select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.models import AuthSession, DrawRequest, Legend, User, UserCard

ROOT = Path(__file__).resolve().parent
DOMINIO = '@example.com'


def banco_de_testes():
    url = os.environ.get('BAU_TEST_DATABASE_URL')
    if not url:
        raise SystemExit('Defina BAU_TEST_DATABASE_URL com um banco PostgreSQL de TESTES.')
    teste = make_url(url)
    uso = os.environ.get('DATABASE_URL') or dotenv_values(ROOT / '.env').get('DATABASE_URL')
    if uso:
        atual = make_url(uso)
        if (teste.host, teste.port, teste.database) == (atual.host, atual.port, atual.database):
            raise SystemExit('Recusado: BAU_TEST_DATABASE_URL aponta para o banco de uso.')
    return create_engine(teste, connect_args={'connect_timeout': 5})


def conferir(emails):
    for email in emails:
        if not email.endswith(DOMINIO):
            raise SystemExit(f'Recusado: só contas de teste {DOMINIO}.')


def conceder(engine, email, ids):
    with Session(engine) as db, db.begin():
        user = db.scalar(select(User).where(User.email == email).with_for_update())
        if not user:
            raise SystemExit('Conta não encontrada neste banco: a API não está usando o banco de testes informado.')
        existentes = set(db.scalars(select(Legend.id).where(Legend.id.in_(ids))))
        if existentes != set(ids):
            raise SystemExit('IDs fora do catálogo do banco de testes.')
        obtidas = set(db.scalars(select(UserCard.legend_id).where(UserCard.user_id == user.id)))
        # Datadas de dois dias atrás: montam o cenário sem consumir a carta de hoje (cota diária),
        # para o teste ainda poder fazer um sorteio real pela API.
        antes = datetime.now(timezone.utc) - timedelta(days=2)
        for legend_id in ids:
            if legend_id not in obtidas:
                db.add(UserCard(user_id=user.id, legend_id=legend_id, collected_at=antes))
    print(f'Cartas de teste concedidas: {len(set(ids) - obtidas)}.')


def remover(engine, emails):
    with Session(engine) as db, db.begin():
        ids = list(db.scalars(select(User.id).where(User.email.in_(emails))))
        for model in (UserCard, DrawRequest, AuthSession):
            db.execute(delete(model).where(model.user_id.in_(ids)))
        db.execute(delete(User).where(User.id.in_(ids)))
    print(f'Contas de teste removidas: {len(ids)}.')


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('acao', choices=['conceder', 'remover'])
    parser.add_argument('--email', action='append', required=True)
    parser.add_argument('--ids', default='')
    args = parser.parse_args()
    conferir(args.email)
    engine = banco_de_testes()
    try:
        if args.acao == 'conceder':
            if len(args.email) != 1 or not args.ids:
                raise SystemExit('conceder exige um --email e --ids.')
            conceder(engine, args.email[0], [i for i in args.ids.split(',') if i])
        else:
            remover(engine, args.email)
    finally:
        engine.dispose()


if __name__ == '__main__':
    os.chdir(ROOT)
    try:
        main()
    except SystemExit:
        raise
    except Exception as error:  # erros de driver podem conter a URL: não imprimir o conteúdo
        sys.exit(f'Falha ao acessar o banco de testes ({type(error).__name__}).')
