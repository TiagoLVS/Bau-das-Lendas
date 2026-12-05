import secrets
from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import func, select

from app.core.config import get_settings
from app.core.security import new_id
from app.models import DrawRequest, Legend, User, UserCard
from app.services.catalog import legend_data
from app.services.raridade import carregar_raridades, escolher

# Pontos de injeção EXCLUSIVOS dos testes (relógio controlado e gerador determinístico).
# Na aplicação: hora do servidor e secrets.randbelow. Nada disso vem do cliente.
def relogio():
    return datetime.now(timezone.utc)


sortear = secrets.randbelow


class LimiteDiario(Exception):
    def __init__(self, proxima):
        self.proxima = proxima
        self.mensagem = 'Você já recebeu a carta de hoje. A próxima abertura fica disponível à meia-noite.'


def _utc(valor):
    return valor.replace(tzinfo=timezone.utc) if valor.tzinfo is None else valor.astimezone(timezone.utc)


def dia_de(instante):
    """(início do dia, início do dia seguinte) no fuso da cota, para o instante dado."""
    fuso = ZoneInfo(get_settings().draw_timezone)
    data = instante.astimezone(fuso).date()
    inicio = datetime.combine(data, time(0), tzinfo=fuso)
    return inicio, datetime.combine(data + timedelta(days=1), time(0), tzinfo=fuso)


def progress(db, user_id):
    total = db.scalar(select(func.count()).select_from(Legend))
    if total != 60:
        raise HTTPException(503, 'Catálogo indisponível: execute o seed das 60 lendas.')
    obtained = db.scalar(select(func.count()).select_from(UserCard).where(UserCard.user_id == user_id))
    return {'total': total, 'obtained': obtained, 'remaining': total - obtained,
            'complete': total == 60 and obtained == total}


def _recebeu_hoje(db, user_id, instante):
    inicio, fim = dia_de(instante)
    datas = db.scalars(select(UserCard.collected_at).where(UserCard.user_id == user_id))
    # Concessões antigas (inclusive várias no mesmo dia) contam como a carta daquele dia.
    return any(inicio <= _utc(d) < fim for d in datas if d is not None), fim


def daily_status(db, user_id):
    instante = relogio()
    state = progress(db, user_id)
    recebeu, fim = _recebeu_hoje(db, user_id, instante)
    disponivel = not state['complete'] and not recebeu
    return {'available': disponivel, 'complete': state['complete'], 'received_today': recebeu,
            'next_draw_at': None if disponivel or state['complete'] else fim.isoformat(),
            'timezone': get_settings().draw_timezone, 'server_time': instante.isoformat()}


def draw(db, user_id, key):
    # Autenticação já iniciou a transação. O commit na rota libera o lock.
    # PostgreSQL READ COMMITTED: consultas seguintes veem o commit do lock anterior.
    if db.scalar(select(User).where(User.id == user_id).with_for_update()) is None:
        # Conta excluída entre a autenticação e a trava: nada é gravado (sem cartas órfãs).
        raise HTTPException(401, 'Sessão encerrada ou expirada.')
    # 1. Mesma chave: devolve a resposta original (mesmo após virar o dia ou reiniciar).
    previous = db.scalar(select(DrawRequest).where(
        DrawRequest.user_id == user_id, DrawRequest.idempotency_key == key))
    if previous:
        return previous.result
    if db.scalar(select(func.count()).select_from(Legend)) != 60:
        raise HTTPException(503, 'Catálogo indisponível: execute o seed das 60 lendas.')
    instante = relogio()   # instante único da concessão, obtido sob a trava da conta
    owned = select(UserCard.legend_id).where(UserCard.user_id == user_id)
    candidates = list(db.scalars(select(Legend).where(Legend.id.not_in(owned)).order_by(Legend.numero)))
    # 2. Coleção completa: informa a conclusão sem gravar registros vazios para chaves novas.
    if not candidates:
        state = progress(db, user_id)
        return {'id': None, 'legend': None, 'rarity': None, 'progress': state,
                'remaining': state['remaining'], 'complete': state['complete'], 'next_draw_at': None}
    # 3. Uma carta por dia de calendário (fuso da cota). Recusa não grava nada.
    recebeu, fim = _recebeu_hoje(db, user_id, instante)
    if recebeu:
        raise LimiteDiario(fim)
    settings = get_settings()
    raridades = carregar_raridades(settings.rarities_path, settings.catalog_path)
    legend, categoria = escolher(candidates, raridades, sortear)
    draw_id = new_id()
    db.add(UserCard(user_id=user_id, legend_id=legend.id, collected_at=instante))
    db.flush()
    state = progress(db, user_id)
    # A categoria fica no snapshot: repetições devolvem a original mesmo se a tabela mudar.
    result = {'id': draw_id, 'legend': {**legend_data(legend), 'raridade': categoria}, 'rarity': categoria,
              'progress': state, 'remaining': state['remaining'], 'complete': state['complete'],
              'drawn_at': instante.isoformat(), 'next_draw_at': None if state['complete'] else fim.isoformat()}
    db.add(DrawRequest(id=draw_id, user_id=user_id, idempotency_key=key,
                       legend_id=legend.id, result=result, created_at=instante))
    db.flush()
    return result
