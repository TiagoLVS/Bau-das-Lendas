"""Uma carta por dia (America/Sao_Paulo) e sorteio ponderado por raridade, sem repetidas.

Relógio e gerador controlados só nos testes (fixtures); nada disso existe como modo da aplicação.
"""
import json
import random
from collections import Counter
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import DrawRequest, Legend, UserCard
from app.services import raridade as R
from conftest import HEADERS, qr, register


def abrir(client, key):
    return client.post('/api/draws', headers={**qr(client), 'Idempotency-Key': key})


def contar(engine, modelo):
    with Session(engine) as db:
        return db.scalar(select(func.count()).select_from(modelo))


# ---------------------------------------------------------------- cota diária

def test_uma_carta_por_dia_com_virada_a_meia_noite_de_brasilia(client, engine, relogio):
    register(client)
    # 23:59 de 30/11 em Brasília = 02:59 UTC de 01/12.
    relogio.agora = datetime(2026, 12, 1, 2, 59, tzinfo=timezone.utc)
    assert client.get('/api/draws/status').json()['available'] is True
    primeira = abrir(client, 'dia-1')
    assert primeira.status_code == 200
    assert primeira.json()['next_draw_at'] == '2026-12-01T00:00:00-03:00'
    # Outra chave no mesmo dia: 409 documentado, sem gravar a recusa.
    recusa = abrir(client, 'dia-1-de-novo')
    assert recusa.status_code == 409
    corpo = recusa.json()
    assert corpo['code'] == 'daily_draw_limit' and corpo['next_draw_at'] == '2026-12-01T00:00:00-03:00'
    assert 'carta de hoje' in corpo['detail']
    assert contar(engine, DrawRequest) == 1 and contar(engine, UserCard) == 1
    status = client.get('/api/draws/status').json()
    assert status == {**status, 'available': False, 'received_today': True,
                      'next_draw_at': '2026-12-01T00:00:00-03:00', 'timezone': 'America/Sao_Paulo'}
    # 00:00 de 01/12 em Brasília (03:00 UTC): nova oportunidade.
    relogio.agora = datetime(2026, 12, 1, 3, 0, tzinfo=timezone.utc)
    # Replay da chave antiga depois da virada: mesma carta, não consome o dia novo.
    assert abrir(client, 'dia-1').json() == primeira.json()
    assert client.get('/api/draws/status').json()['available'] is True
    segunda = abrir(client, 'dia-2')
    assert segunda.status_code == 200 and segunda.json()['legend']['id'] != primeira.json()['legend']['id']
    assert abrir(client, 'dia-2-outra').status_code == 409
    assert contar(engine, UserCard) == 2


def test_erros_e_acoes_sem_concessao_nao_consomem_o_dia(client, engine, relogio, monkeypatch):
    register(client)
    for _ in range(3):
        client.get('/api/album'); client.get('/api/qr'); client.get('/api/draws/status')
    assert client.post('/api/draws', headers={'Idempotency-Key': 'sem-qr'}).status_code == 403
    assert client.post('/api/draws', headers={'Idempotency-Key': 'x', 'X-Bau-Qr': 'A' * 22}).status_code == 403
    from sqlalchemy.exc import OperationalError
    def falha(*args):
        raise OperationalError('simulado', {}, Exception('fora do ar'))
    with monkeypatch.context() as patch:
        patch.setattr('app.services.collection.progress', falha)
        assert abrir(client, 'com-erro').status_code == 503
    assert contar(engine, UserCard) == 0 and contar(engine, DrawRequest) == 0
    assert client.get('/api/draws/status').json()['available'] is True
    assert abrir(client, 'com-erro').status_code == 200   # mesma chave, agora concedida


def test_limite_vale_por_conta_em_outro_aparelho_e_apos_reinicio(client, app, engine, relogio):
    register(client, 'leitora@example.com')
    assert abrir(client, 'celular').status_code == 200
    with TestClient(app, headers=HEADERS) as notebook:        # outra sessão (outro aparelho)
        notebook.post('/api/auth/login', json={'email': 'leitora@example.com', 'password': 'senha-de-teste-123'})
        assert abrir(notebook, 'notebook').status_code == 409
    from app.main import create_app
    from app.db.session import get_db
    reiniciada = create_app()                                  # "reinício" da API: regra vem do banco
    reiniciada.dependency_overrides[get_db] = app.dependency_overrides[get_db]
    with TestClient(reiniciada, headers=HEADERS) as depois:
        depois.post('/api/auth/login', json={'email': 'leitora@example.com', 'password': 'senha-de-teste-123'})
        assert abrir(depois, 'apos-reinicio').status_code == 409
    assert contar(engine, UserCard) == 1


def test_concessoes_legadas_do_dia_contam_e_ficam_intactas(client, engine, relogio):
    user = register(client)
    hoje = relogio.agora - timedelta(hours=2)
    with Session(engine) as db, db.begin():
        ids = list(db.scalars(select(Legend.id).order_by(Legend.numero).limit(3)))
        for legend_id in ids:   # várias concessões antigas no mesmo dia (regra anterior)
            db.add(UserCard(user_id=user['id'], legend_id=legend_id, collected_at=hoje))
    assert abrir(client, 'apos-atualizacao').status_code == 409
    with Session(engine) as db:
        assert sorted(db.scalars(select(UserCard.legend_id))) == sorted(ids)
    relogio.avancar(days=1)
    nova = abrir(client, 'dia-seguinte').json()
    assert nova['legend']['id'] not in ids and nova['progress']['obtained'] == 4


def test_colecao_completa_responde_conclusao_sem_registros_vazios(client, engine, relogio):
    user = register(client)
    ontem = relogio.agora - timedelta(days=1)
    with Session(engine) as db, db.begin():
        for legend_id in db.scalars(select(Legend.id)):
            db.add(UserCard(user_id=user['id'], legend_id=legend_id, collected_at=ontem))
    for i in range(5):
        corpo = abrir(client, f'completa-{i}').json()
        assert corpo['complete'] and corpo['legend'] is None
    assert contar(engine, DrawRequest) == 0
    status = client.get('/api/draws/status').json()
    assert status['complete'] and status['available'] is False and status['next_draw_at'] is None


def test_raridade_fica_no_snapshot_mesmo_se_a_tabela_mudar(client, relogio, monkeypatch):
    register(client)
    original = abrir(client, 'snapshot').json()
    settings = get_settings()
    atual = R.carregar_raridades(settings.rarities_path, settings.catalog_path)
    trocada = R.Raridades(atual.pesos, {k: ('lendaria' if v != 'lendaria' else 'comum') for k, v in atual.classificacao.items()})
    monkeypatch.setattr('app.services.collection.carregar_raridades', lambda *a: trocada)
    repeticao = abrir(client, 'snapshot').json()
    assert repeticao == original and repeticao['rarity'] == original['legend']['raridade']


# ---------------------------------------------------------------- raridade

def lendas(ids):
    return [SimpleNamespace(id=i) for i in ids]


RAR = R.Raridades({'comum': 75, 'rara': 20, 'lendaria': 5},
                  {**{f'c{i}': 'comum' for i in range(4)}, **{f'r{i}': 'rara' for i in range(3)}, 'l0': 'lendaria', 'l1': 'lendaria'})


def distribuicao_exata(candidatos):
    """Enumera todos os valores do gerador: probabilidades exatas, sem aleatoriedade instável."""
    contagem, total = Counter(), sum(RAR.pesos.values())
    for r in range(total):
        valores = iter([r])
        def gerador(n):
            v = next(valores, None)
            return v if v is not None and v < n else 0
        _, categoria = R.escolher(candidatos, RAR, gerador)
        contagem[categoria] += 1
    return contagem


def test_pesos_por_categoria_75_20_5_quando_todas_tem_cartas():
    todos = lendas(RAR.classificacao)
    probs = R.chances(todos, RAR)
    assert probs == {'comum': .75, 'rara': .20, 'lendaria': .05}
    # Enumeração do primeiro sorteio (0..99) com a soma real de pesos.
    contagem = Counter()
    for r in range(100):
        sequencia = iter([r, 0])
        contagem[R.escolher(todos, RAR, lambda n: next(sequencia))[1]] += 1
    assert contagem == {'comum': 75, 'rara': 20, 'lendaria': 5}


def test_categoria_esgotada_sai_e_pesos_sao_normalizados():
    sem_comuns = lendas(['r0', 'r1', 'l0'])
    assert R.chances(sem_comuns, RAR) == {'comum': 0.0, 'rara': .8, 'lendaria': .2}
    contagem = Counter()
    for r in range(25):   # 20 + 5
        sequencia = iter([r, 0])
        contagem[R.escolher(sem_comuns, RAR, lambda n: next(sequencia))[1]] += 1
    assert contagem == {'rara': 20, 'lendaria': 5}
    so_lendaria = lendas(['l1'])
    assert R.escolher(so_lendaria, RAR, lambda n: n - 1) == (so_lendaria[0], 'lendaria')  # última carta sai
    assert R.escolher([], RAR, lambda n: 0) == (None, None)


def test_uniforme_dentro_da_categoria():
    raras = lendas(['r0', 'r1', 'r2'])
    escolhidas = []
    for i in range(3):
        sequencia = iter([0, i])   # 0 → única categoria presente; depois o índice
        escolhidas.append(R.escolher(raras, RAR, lambda n: next(sequencia))[0].id)
    assert escolhidas == ['r0', 'r1', 'r2']


def test_simulacao_reprodutivel_confere_proporcoes():
    gerador = random.Random(20261201)
    contagem = Counter(R.escolher(lendas(RAR.classificacao), RAR, gerador.randrange)[1] for _ in range(20000))
    assert abs(contagem['comum'] / 20000 - .75) < .015
    assert abs(contagem['rara'] / 20000 - .20) < .015
    assert abs(contagem['lendaria'] / 20000 - .05) < .008


def test_arquivo_de_raridades_e_validado():
    settings = get_settings()
    real = json.loads(settings.rarities_path.read_text(encoding='utf-8'))
    ids = [e['id'] for e in json.loads(settings.catalog_path.read_text(encoding='utf-8'))]
    tabela = R.validar(real, ids)
    assert Counter(tabela.classificacao.values()) == {'comum': 36, 'rara': 18, 'lendaria': 6}
    assert tabela.pesos == {'comum': 75, 'rara': 20, 'lendaria': 5}
    for estragado in ({**real, 'pesos': {'comum': 75, 'rara': 20}},
                      {**real, 'pesos': {'comum': 75, 'rara': 0, 'lendaria': 5}},
                      {**real, 'pesos': {'comum': 75.5, 'rara': 20, 'lendaria': 5}},
                      {**real, 'classificacao': {k: v for k, v in list(real['classificacao'].items())[:59]}},
                      {**real, 'classificacao': {**real['classificacao'], ids[0]: 'mitica'}},
                      {**real, 'classificacao': {k: 'comum' for k in real['classificacao']}}):
        with pytest.raises(ValueError):
            R.validar(estragado, ids)


def test_sessenta_dias_sem_repetidas_e_a_ultima_carta_sempre_sai(client, relogio):
    register(client)
    vistas, categorias = set(), Counter()
    for dia in range(60):
        corpo = abrir(client, f'dia-{dia}').json()
        assert corpo['legend']['id'] not in vistas
        vistas.add(corpo['legend']['id']); categorias[corpo['rarity']] += 1
        relogio.avancar(days=1)
    assert len(vistas) == 60 and categorias == {'comum': 36, 'rara': 18, 'lendaria': 6}
