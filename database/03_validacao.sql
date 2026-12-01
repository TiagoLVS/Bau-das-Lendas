-- =============================================================================
-- Baú das Lendas · 03_validacao.sql
--
-- ONDE EXECUTAR: Query Tool CONECTADO AO BANCO bau_das_lendas, depois de
-- 01_estrutura.sql e 02_catalogo.sql. Somente leitura: não altera nada.
--
-- Resultado: uma única tabela (o pgAdmin mostra só o último resultado de um
-- script) com uma linha por verificação. "situacao" deve ser OK em todas as
-- linhas obrigatórias; linhas INFO são apenas contagens. Nenhuma senha, hash,
-- e-mail ou nome de usuário é exibido.
-- =============================================================================

WITH
tabelas AS (
    SELECT count(*) AS n FROM pg_class
     WHERE relnamespace = current_schema()::regnamespace AND relkind = 'r'
       AND relname IN ('users', 'legends', 'user_cards', 'draw_requests', 'auth_sessions', 'alembic_version')
),
fks AS (
    SELECT count(*) AS n FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid
     WHERE c.relnamespace = current_schema()::regnamespace AND k.contype = 'f'
       AND k.conname IN ('user_cards_user_id_fkey', 'user_cards_legend_id_fkey', 'draw_requests_user_id_fkey',
                         'draw_requests_legend_id_fkey', 'auth_sessions_user_id_fkey')
),
unicas AS (
    SELECT count(*) AS n FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid
     WHERE c.relnamespace = current_schema()::regnamespace AND k.contype = 'u'
       AND k.conname IN ('users_email_key', 'legends_numero_key', 'uq_user_legend', 'uq_user_draw_key')
),
indices AS (
    SELECT count(*) AS n FROM pg_indexes
     WHERE schemaname = current_schema()
       AND indexname IN ('ix_user_cards_user_id', 'ix_draw_requests_user_id', 'ix_auth_sessions_user_id')
),
lendas AS (
    SELECT count(*) AS total, count(DISTINCT id) AS ids, count(DISTINCT numero) AS numeros,
           min(numero) AS menor, max(numero) AS maior,
           count(*) FILTER (WHERE btrim(nome) = '' OR btrim(historia) = '' OR btrim(origem) = '') AS vazias,
           count(*) FILTER (WHERE imagem <> '') AS com_arte,
           count(*) FILTER (WHERE json_typeof(attributes) <> 'object') AS atributos_invalidos
      FROM legends
)
SELECT ordem, verificacao, situacao, detalhe FROM (
    SELECT 1 AS ordem, 'Tabelas do backend (6 com alembic_version)' AS verificacao,
           CASE WHEN n = 6 THEN 'OK' ELSE 'FALHA' END AS situacao, n || ' de 6' AS detalhe FROM tabelas
    UNION ALL
    SELECT 2, 'Revisão Alembic registrada',
           CASE WHEN (SELECT array_agg(version_num) FROM alembic_version) = ARRAY['0001']::varchar[] THEN 'OK' ELSE 'FALHA' END,
           coalesce((SELECT string_agg(version_num, ', ') FROM alembic_version), 'nenhuma')
    UNION ALL
    SELECT 3, 'Chaves estrangeiras (5)', CASE WHEN n = 5 THEN 'OK' ELSE 'FALHA' END, n || ' de 5' FROM fks
    UNION ALL
    SELECT 4, 'Unicidades (e-mail, número, usuário/carta, usuário/chave)', CASE WHEN n = 4 THEN 'OK' ELSE 'FALHA' END, n || ' de 4' FROM unicas
    UNION ALL
    SELECT 5, 'Índices por usuário (3)', CASE WHEN n = 3 THEN 'OK' ELSE 'FALHA' END, n || ' de 3' FROM indices
    UNION ALL
    SELECT 6, 'Catálogo com 60 lendas', CASE WHEN total = 60 THEN 'OK' ELSE 'FALHA' END, total || ' lendas' FROM lendas
    UNION ALL
    SELECT 7, '60 IDs distintos', CASE WHEN ids = 60 THEN 'OK' ELSE 'FALHA' END, ids || ' IDs' FROM lendas
    UNION ALL
    SELECT 8, 'Numeração 1 a 60 sem repetição',
           CASE WHEN numeros = 60 AND menor = 1 AND maior = 60 THEN 'OK' ELSE 'FALHA' END,
           format('%s números, de %s a %s', numeros, menor, maior) FROM lendas
    UNION ALL
    SELECT 9, 'Nome, origem e história preenchidos', CASE WHEN vazias = 0 THEN 'OK' ELSE 'FALHA' END, vazias || ' incompletas' FROM lendas
    UNION ALL
    SELECT 10, 'Atributos em JSON de objeto', CASE WHEN atributos_invalidos = 0 THEN 'OK' ELSE 'FALHA' END, atributos_invalidos || ' inválidos' FROM lendas
    UNION ALL
    SELECT 11, 'Cartas sem conta ou lenda válida', CASE WHEN n = 0 THEN 'OK' ELSE 'FALHA' END, n || ' órfãs'
      FROM (SELECT count(*) AS n FROM user_cards uc
             WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id = uc.user_id)
                OR NOT EXISTS (SELECT 1 FROM legends l WHERE l.id = uc.legend_id)) x
    UNION ALL
    SELECT 12, 'Carta repetida na mesma conta', CASE WHEN n = 0 THEN 'OK' ELSE 'FALHA' END, n || ' repetições'
      FROM (SELECT count(*) AS n FROM (SELECT 1 FROM user_cards GROUP BY user_id, legend_id HAVING count(*) > 1) d) x
    UNION ALL
    SELECT 13, 'Conta com mais de 60 cartas', CASE WHEN n = 0 THEN 'OK' ELSE 'FALHA' END, n || ' contas'
      FROM (SELECT count(*) AS n FROM (SELECT 1 FROM user_cards GROUP BY user_id HAVING count(*) > 60) d) x
    UNION ALL
    SELECT 14, 'Sorteios ligados a contas existentes', CASE WHEN n = 0 THEN 'OK' ELSE 'FALHA' END, n || ' órfãos'
      FROM (SELECT count(*) AS n FROM draw_requests d WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id = d.user_id)) x
    UNION ALL
    SELECT 20, 'Lendas com arte vinculada', 'INFO', com_arte || ' de ' || total FROM lendas
    UNION ALL
    SELECT 21, 'Contas cadastradas', 'INFO', (SELECT count(*) FROM users)::text
    UNION ALL
    SELECT 22, 'Cartas conquistadas (todas as contas)', 'INFO', (SELECT count(*) FROM user_cards)::text
    UNION ALL
    SELECT 23, 'Sorteios registrados', 'INFO', (SELECT count(*) FROM draw_requests)::text
    UNION ALL
    SELECT 24, 'Sessões ativas / expiradas', 'INFO',
           (SELECT count(*) FILTER (WHERE expires_at > now()) || ' / ' || count(*) FILTER (WHERE expires_at <= now()) FROM auth_sessions)
) resultado
ORDER BY ordem;
