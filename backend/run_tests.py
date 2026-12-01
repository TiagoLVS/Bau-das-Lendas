"""Executa a suíte Pytest em um banco PostgreSQL de TESTES, separado do banco de uso.

Ordem de escolha do banco de testes:
1. TEST_DATABASE_URL, se definida no ambiente;
2. senão, o mesmo servidor de DATABASE_URL (backend/.env) com o nome do banco
   acrescido de "_test" (ex.: bau_das_lendas -> bau_das_lendas_test). Crie esse
   banco antes (ver database/README.md). O banco de uso nunca é aceito.

Cada teste cria e remove apenas os próprios schemas temporários.
"""
import os
from pathlib import Path

from dotenv import dotenv_values
from sqlalchemy.engine import make_url

if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parent)
    configured = dotenv_values('.env').get('DATABASE_URL') or os.environ.get('DATABASE_URL')
    test_url = os.environ.get('TEST_DATABASE_URL')
    if not test_url:
        if not configured:
            raise SystemExit('Defina TEST_DATABASE_URL ou DATABASE_URL (backend/.env).')
        url = make_url(configured)
        test_url = url.set(database=f'{url.database}_test').render_as_string(hide_password=False)
    if configured and make_url(test_url).database == make_url(configured).database \
            and make_url(test_url).host == make_url(configured).host:
        raise SystemExit('Recusado: o banco de testes não pode ser o mesmo banco de uso.')
    if not test_url.startswith('postgresql'):
        raise SystemExit('TEST_DATABASE_URL deve apontar para PostgreSQL.')
    os.environ['TEST_DATABASE_URL'] = test_url
    import pytest
    raise SystemExit(pytest.main(['-q', '--tb=short']))
