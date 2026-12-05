"""Limpeza administrativa de registros de acesso vencidos — uso: na pasta backend,

    .venv/bin/python -m app.limpeza            # apaga e mostra quantos
    .venv/bin/python -m app.limpeza --simular  # só conta, não apaga

Política (docs/CONTAS-E-PRIVACIDADE.md, "Limpeza"):
- auth_sessions: apaga só sessões com expires_at já passado (não autenticam mais). Sessões
  válidas ficam. Sessões revogadas (logout, sair de todos, troca de senha, exclusão) já são
  apagadas na hora da revogação.
- password_resets: apaga pedidos usados/invalidados ou expirados há mais de --reter-horas
  (padrão 24 h; servem só para conferência recente). Pedidos ainda válidos ficam.
- NUNCA toca contas, cartas (user_cards) nem sorteios (draw_requests): a cota diária e a
  idempotência dependem deles.
- Nunca espera travas: linhas em uso por outra transação (troca de senha, exclusão…) são
  puladas (FOR UPDATE SKIP LOCKED) e ficam para a próxima execução. Sem espera, a limpeza não
  forma ciclo de travas com as operações da conta.
Não existe rota HTTP para isto: rode no servidor (ex.: agendado uma vez por dia).
Só imprime contagens (nenhum e-mail, id ou token).
"""
import argparse
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.models import AuthSession, PasswordReset


def limpar(db, agora=None, reter_horas=24, simular=False):
    agora = agora or datetime.now(timezone.utc)
    limite = agora - timedelta(hours=reter_horas)
    sessoes = AuthSession.expires_at <= agora
    pedidos = or_(PasswordReset.used_at <= limite, PasswordReset.expires_at <= limite)
    if simular:
        return {'sessoes_expiradas': db.scalar(select(func.count()).select_from(AuthSession).where(sessoes)),
                'recuperacoes_encerradas': db.scalar(select(func.count()).select_from(PasswordReset).where(pedidos))}
    livres = lambda modelo, condicao: (select(modelo.id).where(condicao)
                                       .with_for_update(skip_locked=True).scalar_subquery())
    return {'sessoes_expiradas': db.execute(delete(AuthSession).where(
                AuthSession.id.in_(livres(AuthSession, sessoes)))).rowcount,
            'recuperacoes_encerradas': db.execute(delete(PasswordReset).where(
                PasswordReset.id.in_(livres(PasswordReset, pedidos)))).rowcount}


def main(argv=None):
    parser = argparse.ArgumentParser(prog='python -m app.limpeza', description='Remove sessões expiradas e '
                                     'pedidos de recuperação de senha encerrados. Não toca cartas nem sorteios.')
    parser.add_argument('--simular', action='store_true', help='só conta o que seria apagado')
    parser.add_argument('--reter-horas', type=int, default=24, choices=range(0, 24 * 30 + 1), metavar='0..720',
                        help='manter pedidos de recuperação encerrados por N horas (padrão 24)')
    args = parser.parse_args(argv)
    from app.db.session import get_engine
    with Session(get_engine()) as db, db.begin():
        resultado = limpar(db, reter_horas=args.reter_horas, simular=args.simular)
    acao = 'Seriam apagados' if args.simular else 'Apagados'
    print(f"{acao}: {resultado['sessoes_expiradas']} sessão(ões) expirada(s), "
          f"{resultado['recuperacoes_encerradas']} pedido(s) de recuperação encerrado(s).")
    return resultado


if __name__ == '__main__':
    main()
