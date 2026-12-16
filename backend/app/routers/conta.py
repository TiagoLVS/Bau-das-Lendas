"""Dados da própria conta: exportação (download JSON) e exclusão. A identidade vem SEMPRE da
sessão validada; nenhuma rota aceita user_id do navegador."""
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import User
from app.routers.auth import _cookie, conferir_senha_atual
from app.routers.deps import current_user
from app.schemas import ConfirmPassword, DeleteAccount
from app.services import contas

router = APIRouter(prefix='/api/account', tags=['conta'])


@router.post('/export')
def export_data(data: ConfirmPassword, request: Request, user: User = Depends(current_user),
                db: Session = Depends(get_db)):
    conferir_senha_atual(request, user, data.password)
    dados = contas.exportar(db, user)
    nome = f"bau-das-lendas-meus-dados-{datetime.now(timezone.utc):%Y-%m-%d}.json"
    # Gerado em memória e entregue direto: nenhum arquivo pessoal fica no servidor.
    return Response(json.dumps(dados, ensure_ascii=False, indent=2).encode('utf-8'),
                    media_type='application/json; charset=utf-8',
                    headers={'Content-Disposition': f'attachment; filename="{nome}"', 'Cache-Control': 'no-store'})


@router.post('/delete', status_code=204)
def delete_account(data: DeleteAccount, request: Request, response: Response, user: User = Depends(current_user),
                   db: Session = Depends(get_db)):
    conferido = user.password_hash
    conferir_senha_atual(request, user, data.password)
    if not contas.excluir_conta(db, user.id, conferido):
        db.rollback()   # a conta mudou de senha ou já foi excluída enquanto isso
        raise HTTPException(401, 'Sessão encerrada ou expirada.')
    db.commit()
    _cookie(response)
