"""Ensaio da atualização do catálogo de 15/12/2026 num PostgreSQL DESCARTÁVEL.

Reproduz, num banco vazio criado só para isto, o caminho de um banco ANTIGO (catálogo com a
Kasa-obake, numeração anterior) até o catálogo atual (Saci Pererê nº 02, organização por país):

  1. instala o banco antigo pelos arquivos SQL do commit antigo (01, 02 antigo, 04, 03);
  2. cria contas fictícias pela própria API (cadastro, sessão, QR e um sorteio real) e acrescenta, por
     SQL, cartas e sorteios fictícios da Kasa-obake e uma conta com 59 cartas;
  3. confere que o 02 novo RECUSA rodar enquanto a Kasa-obake existe, sem alterar nada;
  4. aplica 05_remover_kasa_obake.sql, 02_catalogo.sql e 03_validacao.sql atuais;
  5. confere: 60 IDs, números 1–60 únicos, Saci nº 02, contas/sessões/demais cartas intactas,
     sorteios preservados (Kasa desligada, resposta guardada igual), Saci sorteável, cota;
  6. repete 05 e 02 (devem ser inofensivos).

Travas: só aceita PostgreSQL em 127.0.0.1/localhost/::1 e banco SEM tabelas no início. Nunca lê
backend/.env (a configuração vai toda por variável de ambiente, e o diretório de trabalho do
processo da API é uma pasta temporária). NÃO execute contra o banco real.

Uso (pasta raiz do projeto):
  BAU_ENSAIO_DATABASE_URL=postgresql+psycopg://usuario:senha@127.0.0.1:PORTA/banco_vazio \\
  PYTHONDONTWRITEBYTECODE=1 /caminho/absoluto/python backend/ensaio_atualizacao_catalogo.py [saida.json]
Variáveis opcionais: BAU_ENSAIO_COMMIT_ANTIGO (padrão de69037, último commit com o catálogo antigo),
BAU_PSQL (padrão: psql do PATH).
"""
import json
import os
import subprocess
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import uuid4

RAIZ = Path(__file__).resolve().parents[1]
BACKEND = RAIZ / 'backend'
ANTIGO = os.environ.get('BAU_ENSAIO_COMMIT_ANTIGO', 'de69037')
PSQL = os.environ.get('BAU_PSQL', 'psql')
HEADERS = {'Origin': 'http://localhost:5175', 'X-Bau-Request': '1'}
SENHA = 'senha-ficticia-123'


def falhar(msg):
    raise SystemExit(f'ENSAIO FALHOU: {msg}')


def confere(cond, msg, relatorio):
    relatorio['conferencias'].append({'ok': bool(cond), 'item': msg})
    print(('OK   ' if cond else 'FALHA') + ' ' + msg, flush=True)
    if not cond:
        falhar(msg)


def url_libpq(url):
    return url.replace('postgresql+psycopg://', 'postgresql://', 1)


def psql(url, arquivo=None, sql=None, aceitar_erro=False):
    args = [PSQL, url_libpq(url), '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-At']
    args += ['-f', str(arquivo)] if arquivo else ['-c', sql]
    r = subprocess.run(args, capture_output=True, text=True, env={**os.environ, 'PGOPTIONS': '-c client_min_messages=notice'})
    if r.returncode and not aceitar_erro:
        falhar(f'psql {arquivo or sql!r} saiu com {r.returncode}: {r.stderr.strip()}')
    return r


def git_show(caminho, destino):
    conteudo = subprocess.run(['git', '-C', str(RAIZ), 'show', f'{ANTIGO}:{caminho}'], capture_output=True, check=True).stdout
    destino.write_bytes(conteudo)
    return destino


# ------------------------------------------------------------------ fases que usam a API (processo próprio)
def ambiente_api(url, catalogo, raridades, segredo):
    return {**{k: v for k, v in os.environ.items() if k not in ('DATABASE_URL', 'TEST_DATABASE_URL')},
            'DATABASE_URL': url, 'JWT_SECRET': segredo, 'APP_ENV': 'test', 'COOKIE_SECURE': 'false',
            'EMAIL_BACKEND': 'none', 'CATALOG_PATH': str(catalogo), 'RARITIES_PATH': str(raridades),
            'PYTHONDONTWRITEBYTECODE': '1'}


def rodar_fase(fase, estado_path, env):
    with tempfile.TemporaryDirectory(prefix='bau-ensaio-') as pasta:   # cwd sem .env
        r = subprocess.run([sys.executable, str(Path(__file__).resolve()), f'--fase={fase}', str(estado_path)],
                           cwd=pasta, env=env, text=True, capture_output=True)
    sys.stdout.write(r.stdout)
    if r.returncode:
        sys.stderr.write(r.stderr)
        falhar(f'fase {fase} saiu com {r.returncode}')


def _cliente():
    sys.path.insert(0, str(BACKEND))
    from fastapi.testclient import TestClient
    from app.main import create_app
    from app.core.security import COOKIE_NAME
    return TestClient(create_app(), headers=HEADERS), COOKIE_NAME


def fase_antes(estado_path):
    """API sobre o banco antigo: três contas com sessão; A recebe uma carta real hoje."""
    estado = json.loads(Path(estado_path).read_text())
    contas = {}
    for nome in ('a', 'b', 'c'):
        cliente, cookie = _cliente()
        with cliente:
            email = f'ensaio-{nome}-{uuid4().hex[:8]}@example.com'
            r = cliente.post('/api/auth/register', json={'username': f'Ensaio {nome.upper()}', 'email': email, 'password': SENHA})
            assert r.status_code == 201, r.text
            contas[nome] = {'id': r.json()['id'], 'email': email, 'token': cliente.cookies.get(cookie)}
            assert contas[nome]['token'], 'cadastro sem cookie de sessão'
            if nome == 'a':
                qr = cliente.get('/api/qr').json()['token']
                r = cliente.post('/api/draws', headers={'X-Bau-Qr': qr, 'Idempotency-Key': 'ensaio-a-hoje'})
                assert r.status_code == 200, r.text
                contas['a']['sorteio_hoje'] = r.json()
                contas['a']['qr'] = qr
    estado['contas'] = contas
    estado['cookie'] = cookie
    Path(estado_path).write_text(json.dumps(estado, ensure_ascii=False, indent=2))
    print(f"API antiga: 3 contas criadas; A recebeu {contas['a']['sorteio_hoje']['legend']['id']} hoje", flush=True)


def fase_depois(estado_path):
    """API sobre o banco atualizado, reutilizando as sessões criadas antes da atualização."""
    estado = json.loads(Path(estado_path).read_text())
    contas, cookie, saida = estado['contas'], estado['cookie'], {}
    for nome, conta in contas.items():
        cliente, _ = _cliente()
        with cliente:
            h = {'Cookie': f'{cookie}={conta["token"]}'}
            me = cliente.get('/api/auth/me', headers=h)
            album = cliente.get('/api/album', headers=h)
            status = cliente.get('/api/draws/status', headers=h)
            qr = cliente.get('/api/qr', headers=h)
            res = {'me': me.status_code, 'me_id': me.json().get('id') if me.status_code == 200 else None,
                   'album': album.status_code, 'status': status.json() if status.status_code == 200 else status.status_code}
            if album.status_code == 200:
                corpo = album.json()
                itens = corpo if isinstance(corpo, list) else corpo.get('legends') or corpo.get('positions') or corpo.get('cards') or []
                res['album_chaves'] = sorted(corpo.keys()) if isinstance(corpo, dict) else 'lista'
                res['obtidas'] = sorted(i['legend']['id'] if 'legend' in i else i.get('id') for i in itens if i.get('unlocked', True) and (i.get('legend') or i.get('id')))
            hq = {**h, 'X-Bau-Qr': qr.json()['token']}
            if nome == 'a':
                rep = cliente.post('/api/draws', headers={**hq, 'Idempotency-Key': 'ensaio-a-hoje'})
                res['repeticao_hoje'] = rep.json()
                nova = cliente.post('/api/draws', headers={**hq, 'Idempotency-Key': 'ensaio-a-outra'})
                res['nova_chave_hoje'] = {'status': nova.status_code, 'corpo': nova.json()}
                rep = cliente.post('/api/draws', headers={**hq, 'Idempotency-Key': 'ensaio-a-kasa'})
                res['repeticao_kasa'] = rep.json()
            if nome == 'b':
                rep = cliente.post('/api/draws', headers={**hq, 'Idempotency-Key': 'ensaio-b-kasa-hoje'})
                res['repeticao_kasa_hoje'] = rep.json()
                nova = cliente.post('/api/draws', headers={**hq, 'Idempotency-Key': 'ensaio-b-depois'})
                res['nova_chave_hoje'] = {'status': nova.status_code, 'corpo': nova.json()}
            if nome == 'c':
                nova = cliente.post('/api/draws', headers={**hq, 'Idempotency-Key': 'ensaio-c-saci'})
                res['sorteio'] = {'status': nova.status_code, 'corpo': nova.json()}
                rep = cliente.post('/api/draws', headers={**hq, 'Idempotency-Key': 'ensaio-c-saci'})
                res['repeticao'] = rep.json()
            saida[nome] = res
    estado['depois'] = saida
    Path(estado_path).write_text(json.dumps(estado, ensure_ascii=False, indent=2))


# ------------------------------------------------------------------ roteiro principal
def instantaneo(url):
    q = lambda sql: psql(url, sql=sql).stdout.strip().splitlines()
    return {
        'users': q("SELECT id||'|'||email||'|'||password_hash||'|'||created_at FROM users ORDER BY id"),
        'sessions': q("SELECT id||'|'||user_id||'|'||expires_at FROM auth_sessions ORDER BY id"),
        'cards': q("SELECT id||'|'||user_id||'|'||legend_id||'|'||collected_at FROM user_cards ORDER BY id"),
        'draws': q("SELECT id||'|'||user_id||'|'||idempotency_key||'|'||coalesce(legend_id,'∅')||'|'||md5(result::text)||'|'||created_at FROM draw_requests ORDER BY id"),
        'legends': q('SELECT id||\'|\'||numero FROM legends ORDER BY numero'),
    }


def main():
    url = os.environ.get('BAU_ENSAIO_DATABASE_URL', '')
    saida = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / 'tests/artifacts/ensaio-atualizacao-catalogo.json'
    from sqlalchemy.engine import make_url
    try:
        u = make_url(url)
    except Exception:
        falhar('defina BAU_ENSAIO_DATABASE_URL (postgresql+psycopg://…@127.0.0.1:PORTA/banco_vazio)')
    if not u.drivername.startswith('postgresql') or u.host not in ('127.0.0.1', 'localhost', '::1'):
        falhar('só PostgreSQL em loopback é aceito')
    tabelas = psql(url, sql="SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'").stdout.strip()
    if tabelas != '0':
        falhar(f'o banco {u.database} não está vazio ({tabelas} tabelas). Use um banco novo, criado só para o ensaio.')

    relatorio = {'quando': datetime.now(timezone.utc).isoformat(), 'banco': f'{u.host}:{u.port}/{u.database}',
                 'commit_antigo': ANTIGO, 'conferencias': [], 'saidas_sql': {}}
    with tempfile.TemporaryDirectory(prefix='bau-ensaio-antigo-') as tmp:
        tmp = Path(tmp)
        antigo02 = git_show('database/02_catalogo.sql', tmp / '02_antigo.sql')
        antigo_json = git_show('public/lendas-ra.json', tmp / 'lendas-antigo.json')
        antigo_rar = git_show('public/raridades.json', tmp / 'raridades-antigo.json')
        db = RAIZ / 'database'

        # 1. banco antigo
        for nome, arq in (('01', db / '01_estrutura.sql'), ('02-antigo', antigo02), ('04', db / '04_contas_privacidade.sql'), ('03-antigo', db / '03_validacao.sql')):
            relatorio['saidas_sql'][nome] = (r := psql(url, arquivo=arq)).stdout + r.stderr
        confere('FALHA' not in relatorio['saidas_sql']['03-antigo'], 'banco antigo instalado e validado (03 sem FALHA)', relatorio)
        kasa_num = psql(url, sql="SELECT numero FROM legends WHERE id = 'kasa-obake'").stdout.strip()
        confere(kasa_num == '59', f'catálogo antigo tem a Kasa-obake na posição 59 (encontrado: {kasa_num})', relatorio)

        # 2. contas pela API (catálogo e raridades ANTIGOS, como a API daquela versão)
        segredo = 'ensaio-' + uuid4().hex + uuid4().hex
        estado_path = tmp / 'estado.json'
        estado_path.write_text('{}')
        rodar_fase('antes', estado_path, ambiente_api(url, antigo_json, antigo_rar, segredo))
        contas = json.loads(estado_path.read_text())['contas']
        a, b, c = contas['a'], contas['b'], contas['c']
        carta_a = a['sorteio_hoje']['legend']['id']
        agora = datetime.now(timezone.utc)
        ontem, dias3 = agora - timedelta(days=1, hours=1), agora - timedelta(days=3)
        modelo = a['sorteio_hoje']
        kasa = json.loads(psql(url, sql="SELECT row_to_json(l) FROM legends l WHERE id = 'kasa-obake'").stdout)

        def resposta_kasa(quando):
            r = json.loads(json.dumps(modelo))
            r['id'] = str(uuid4())
            r['legend'] = {**r['legend'], 'id': 'kasa-obake', 'numero': kasa['numero'], 'nome': kasa['nome']}
            r['drawn_at'] = quando.isoformat()
            return r

        ra, rb = resposta_kasa(dias3), resposta_kasa(agora)
        ids_antigos = psql(url, sql="SELECT id FROM legends WHERE id <> 'kasa-obake' ORDER BY numero").stdout.split()
        outras_b = [x for x in ids_antigos if x != carta_a][:2]
        sql = ["BEGIN;"]
        sql.append(f"INSERT INTO user_cards VALUES ('{uuid4()}', '{a['id']}', 'kasa-obake', '{dias3.isoformat()}');")
        sql.append(f"INSERT INTO draw_requests VALUES ('{ra['id']}', '{a['id']}', 'ensaio-a-kasa', 'kasa-obake', '{json.dumps(ra)}'::json, '{dias3.isoformat()}');")
        sql.append(f"INSERT INTO user_cards VALUES ('{uuid4()}', '{b['id']}', 'kasa-obake', '{agora.isoformat()}');")
        sql.append(f"INSERT INTO draw_requests VALUES ('{rb['id']}', '{b['id']}', 'ensaio-b-kasa-hoje', 'kasa-obake', '{json.dumps(rb)}'::json, '{agora.isoformat()}');")
        for x in outras_b:
            sql.append(f"INSERT INTO user_cards VALUES ('{uuid4()}', '{b['id']}', '{x}', '{dias3.isoformat()}');")
        for x in ids_antigos:   # C: as 59 que continuam no catálogo novo (todas menos a Kasa); falta só o Saci
            sql.append(f"INSERT INTO user_cards VALUES ('{uuid4()}', '{c['id']}', '{x}', '{ontem.isoformat()}');")
        sql.append('COMMIT;')
        (tmp / 'dados.sql').write_text('\n'.join(sql))
        psql(url, arquivo=tmp / 'dados.sql')
        confere(len(ids_antigos) == 59 and 'saci-perere' not in ids_antigos, 'catálogo antigo sem o Saci (59 + Kasa)', relatorio)
        antes = instantaneo(url)
        relatorio['antes'] = {k: len(v) for k, v in antes.items()}

        # 3. 02 novo recusa enquanto a Kasa-obake existe
        r = psql(url, arquivo=db / '02_catalogo.sql', aceitar_erro=True)
        relatorio['saidas_sql']['02-antes-do-05'] = r.stdout + r.stderr
        confere(r.returncode != 0, '02 novo recusa rodar antes do 05 (Kasa-obake ainda no banco)', relatorio)
        confere(instantaneo(url) == antes, 'a recusa do 02 não alterou nada (lendas, contas, sessões, cartas, sorteios)', relatorio)

        # 4. atualização
        for nome, arq in (('05', db / '05_remover_kasa_obake.sql'), ('02', db / '02_catalogo.sql'), ('03', db / '03_validacao.sql')):
            r = psql(url, arquivo=arq)
            relatorio['saidas_sql'][nome] = r.stdout + r.stderr
        confere('Kasa-obake removida: 2 carta(s)' in relatorio['saidas_sql']['05'] and '2 sorteio(s) desligado(s)' in relatorio['saidas_sql']['05'],
                '05 informou 2 cartas retiradas e 2 sorteios desligados', relatorio)
        confere('Catálogo sincronizado: 60 lendas' in relatorio['saidas_sql']['02'], '02 sincronizou 60 lendas', relatorio)
        confere('FALHA' not in relatorio['saidas_sql']['03'] and relatorio['saidas_sql']['03'].count('|OK|') >= 9, '03 sem FALHA', relatorio)
        depois = instantaneo(url)

        # 5. conferências do banco
        novo = json.loads((RAIZ / 'public/lendas-ra.json').read_text())
        novo = novo if isinstance(novo, list) else novo['lendas']
        esperado = sorted(f"{x['id']}|{x['numero']}" for x in novo)
        confere(sorted(depois['legends']) == esperado, 'legends = catálogo atual: 60 IDs e números do JSON', relatorio)
        nums = [int(x.split('|')[1]) for x in depois['legends']]
        confere(sorted(nums) == list(range(1, 61)), 'números 1–60 únicos', relatorio)
        confere('saci-perere|2' in depois['legends'] and not any(x.startswith('kasa-obake|') for x in depois['legends']), 'Saci nº 02; Kasa-obake fora', relatorio)
        confere(depois['users'] == antes['users'], 'contas idênticas (id, e-mail, hash, criação)', relatorio)
        confere(depois['sessions'] == antes['sessions'], 'sessões idênticas', relatorio)
        sem_kasa = [x for x in antes['cards'] if '|kasa-obake|' not in x]
        confere(depois['cards'] == sem_kasa and len(antes['cards']) - len(sem_kasa) == 2,
                'demais cartas idênticas (id, conta, lenda, data); só as 2 da Kasa-obake saíram', relatorio)
        desligados = [x.replace('|kasa-obake|', '|∅|') for x in antes['draws']]
        confere(depois['draws'] == desligados, 'sorteios preservados com a mesma resposta guardada; os da Kasa só perderam o vínculo', relatorio)

        # 6. API nova sobre o banco atualizado (catálogo e raridades atuais), com as sessões de antes
        rodar_fase('depois', estado_path, ambiente_api(url, RAIZ / 'public/lendas-ra.json', RAIZ / 'public/raridades.json', segredo))
        d = json.loads(estado_path.read_text())['depois']
        relatorio['api_depois'] = d
        confere(all(d[n]['me'] == 200 and d[n]['me_id'] == contas[n]['id'] for n in 'abc'), 'sessões criadas antes continuam válidas (/api/auth/me)', relatorio)
        confere(d['a']['repeticao_hoje'] == a['sorteio_hoje'], 'A: mesma chave de hoje devolve a mesma resposta', relatorio)
        confere(d['a']['nova_chave_hoje']['status'] == 429 or d['a']['nova_chave_hoje']['status'] >= 400, f"A: segunda carta hoje recusada (HTTP {d['a']['nova_chave_hoje']['status']})", relatorio)
        confere(d['a']['repeticao_kasa']['legend']['id'] == 'kasa-obake', 'A: chave antiga da Kasa devolve a resposta guardada (idempotência preservada)', relatorio)
        confere(d['a']['status']['received_today'] is True, 'A: cota de hoje continua consumida', relatorio)
        confere(d['b']['repeticao_kasa_hoje']['legend']['id'] == 'kasa-obake', 'B: chave da Kasa de hoje devolve a resposta guardada', relatorio)
        confere(d['b']['nova_chave_hoje']['status'] == 200 and d['b']['nova_chave_hoje']['corpo']['legend']['id'] not in ('kasa-obake',),
                'B: Kasa recebida hoje removida → a cota é contada pelas cartas e B pode receber outra hoje (efeito documentado)', relatorio)
        confere(d['c']['sorteio']['status'] == 200 and d['c']['sorteio']['corpo']['legend']['id'] == 'saci-perere', 'C: o Saci é sorteável (única carta que faltava)', relatorio)
        confere(d['c']['repeticao'] == d['c']['sorteio']['corpo'], 'C: repetição do sorteio do Saci idempotente', relatorio)
        confere(d['c']['sorteio']['corpo']['complete'] is True and d['c']['sorteio']['corpo']['progress']['obtained'] == 60, 'C: coleção completa 60/60', relatorio)

        # 7. repetir 05 e 02
        r5 = psql(url, arquivo=db / '05_remover_kasa_obake.sql')
        antes_rep = instantaneo(url)
        r2 = psql(url, arquivo=db / '02_catalogo.sql')
        r3 = psql(url, arquivo=db / '03_validacao.sql')
        relatorio['saidas_sql'].update({'05-repetido': r5.stdout + r5.stderr, '02-repetido': r2.stdout + r2.stderr, '03-final': r3.stdout + r3.stderr})
        confere('já não está no banco' in r5.stdout + r5.stderr, '05 repetido não faz nada', relatorio)
        confere(instantaneo(url) == antes_rep and 'FALHA' not in r3.stdout, '02 repetido não muda dados; 03 final sem FALHA', relatorio)

    saida.parent.mkdir(parents=True, exist_ok=True)
    saida.write_text(json.dumps(relatorio, ensure_ascii=False, indent=2))
    print(f'Ensaio aprovado: {len(relatorio["conferencias"])} conferências. Relatório: {saida}')


if __name__ == '__main__':
    fase = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--fase=')), None)
    if fase:
        os.chdir(tempfile.gettempdir())
        (fase_antes if fase == 'antes' else fase_depois)(sys.argv[-1])
    else:
        main()
