-- =============================================================================
-- Baú das Lendas · 04_contas_privacidade.sql
-- Atualização para a revisão Alembic 0002 (recuperação de senha).
-- Equivalente à migration backend/alembic/versions/0002_contas_privacidade.py.
--
-- ONDE EXECUTAR: no Query Tool do pgAdmin, CONECTADO AO BANCO bau_das_lendas,
-- depois de 01_estrutura.sql (instalação nova) — ou direto, num banco que já
-- está na revisão 0001 (atualização). FAÇA UM BACKUP ANTES de atualizar um
-- banco com dados (pgAdmin: botão direito no banco › Backup…).
--
-- O que este script faz, numa única transação:
--   1. confere que o banco está na revisão 0001 (ou já na 0002);
--   2. cria a tabela password_resets (pedidos de recuperação: só o RESUMO do
--      token, validade e momento de uso), sua chave estrangeira para users,
--      a unicidade do resumo e o índice por usuário — se ainda não existirem;
--   3. COMPARA a estrutura de password_resets com a da migration 0002
--      (colunas, tipos, nulabilidade, constraints e índices, com os nomes);
--   4. somente se tudo for equivalente, muda alembic_version de 0001 para 0002;
--   5. se a role do aplicativo (bau_app) existir, transfere a ela a posse da
--      nova tabela (como 01_estrutura.sql faz com as demais).
-- Qualquer divergência aborta a transação inteira (nada é gravado).
--
-- NÃO altera users, legends, user_cards, draw_requests nem auth_sessions:
-- contas, senhas, cartas, sorteios e sessões ficam exatamente como estão.
-- Pode ser executado de novo com segurança: num banco já na 0002, não muda nada.
-- Não usa DROP, TRUNCATE nem comandos exclusivos do psql.
-- =============================================================================

BEGIN;

DO $pre$
DECLARE
    versoes text[];
BEGIN
    IF to_regclass(format('%I.alembic_version', current_schema())) IS NULL
       OR to_regclass(format('%I.users', current_schema())) IS NULL THEN
        RAISE EXCEPTION 'Estrutura base não encontrada neste banco. Nada foi gravado.'
            USING HINT = 'Confira se o Query Tool está conectado ao banco bau_das_lendas e execute 01_estrutura.sql antes deste arquivo.';
    END IF;
    SELECT array_agg(version_num ORDER BY version_num) INTO versoes FROM alembic_version;
    IF versoes IS NULL OR NOT (versoes = ARRAY['0001'] OR versoes = ARRAY['0002']) THEN
        RAISE EXCEPTION 'alembic_version contém %, mas este arquivo atualiza somente da revisão 0001 para a 0002. Nada foi gravado.', coalesce(versoes::text, 'nenhuma revisão')
            USING HINT = 'Sem revisão: execute 01_estrutura.sql primeiro. Revisão mais nova: atualize pelo backend (alembic upgrade head).';
    END IF;
END
$pre$;

CREATE TABLE IF NOT EXISTS password_resets (
    id         character varying(36) NOT NULL,
    user_id    character varying(36) NOT NULL,
    token_hash character varying(64) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    used_at    timestamp with time zone,
    CONSTRAINT password_resets_pkey PRIMARY KEY (id),
    CONSTRAINT password_resets_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT password_resets_token_hash_key UNIQUE (token_hash)
);
CREATE INDEX IF NOT EXISTS ix_password_resets_user_id ON password_resets USING btree (user_id);

-- Verificação de equivalência e registro da revisão --------------------------
DO $verificacao$
DECLARE
    esperado_colunas constant text :=
        'password_resets.created_at timestamp with time zone NOT NULL | '
        'password_resets.expires_at timestamp with time zone NOT NULL | '
        'password_resets.id character varying(36) NOT NULL | '
        'password_resets.token_hash character varying(64) NOT NULL | '
        'password_resets.used_at timestamp with time zone | '
        'password_resets.user_id character varying(36) NOT NULL';
    esperado_constraints constant text :=
        'password_resets password_resets_pkey PRIMARY KEY (id) | '
        'password_resets password_resets_token_hash_key UNIQUE (token_hash) | '
        'password_resets password_resets_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id)';
    esperado_indices constant text :=
        'ix_password_resets_user_id CREATE INDEX ix_password_resets_user_id ON password_resets USING btree (user_id)';
    atual_colunas text;
    atual_constraints text;
    atual_indices text;
    versoes text[];
    dono constant text := 'bau_app';  -- role do aplicativo criada em 00_criar_usuario.sql (opcional)
BEGIN
    SELECT string_agg(format('%s.%s %s%s%s', c.relname, a.attname, format_type(a.atttypid, a.atttypmod),
                             CASE WHEN a.attnotnull THEN ' NOT NULL' ELSE '' END,
                             CASE WHEN a.atthasdef THEN ' DEFAULT' ELSE '' END),
                      ' | ' ORDER BY c.relname, a.attname)
      INTO atual_colunas
      FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid
     WHERE c.relnamespace = current_schema()::regnamespace AND c.relkind = 'r'
       AND c.relname = 'password_resets' AND a.attnum > 0 AND NOT a.attisdropped;

    SELECT string_agg(format('%s %s %s', c.relname, k.conname, pg_get_constraintdef(k.oid)),
                      ' | ' ORDER BY c.relname, k.conname)
      INTO atual_constraints
      FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid
     WHERE c.relnamespace = current_schema()::regnamespace AND c.relname = 'password_resets'
       AND k.contype <> 'n';

    SELECT string_agg(format('%s %s', ic.relname,
                             regexp_replace(pg_get_indexdef(i.indexrelid), ' ON [^ ]+ USING ',
                                            ' ON ' || tc.relname || ' USING ')),
                      ' | ' ORDER BY ic.relname)
      INTO atual_indices
      FROM pg_index i
      JOIN pg_class ic ON ic.oid = i.indexrelid
      JOIN pg_class tc ON tc.oid = i.indrelid
     WHERE tc.relnamespace = current_schema()::regnamespace AND tc.relname = 'password_resets'
       AND NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conindid = i.indexrelid);

    IF atual_colunas IS DISTINCT FROM esperado_colunas THEN
        RAISE EXCEPTION 'Estrutura incompatível nas colunas de password_resets. Nada foi gravado.'
            USING DETAIL = format(E'Esperado:\n%s\n\nEncontrado:\n%s', esperado_colunas, atual_colunas),
                  HINT = 'Não use alembic stamp para encobrir diferenças. Restaure o backup ou ajuste a tabela manualmente.';
    END IF;
    IF atual_constraints IS DISTINCT FROM esperado_constraints THEN
        RAISE EXCEPTION 'Estrutura incompatível nas constraints de password_resets. Nada foi gravado.'
            USING DETAIL = format(E'Esperado:\n%s\n\nEncontrado:\n%s', esperado_constraints, atual_constraints);
    END IF;
    IF atual_indices IS DISTINCT FROM esperado_indices THEN
        RAISE EXCEPTION 'Estrutura incompatível nos índices de password_resets. Nada foi gravado.'
            USING DETAIL = format(E'Esperado:\n%s\n\nEncontrado:\n%s', esperado_indices, atual_indices);
    END IF;

    SELECT array_agg(version_num ORDER BY version_num) INTO versoes FROM alembic_version;
    IF versoes = ARRAY['0001'] THEN
        UPDATE alembic_version SET version_num = '0002' WHERE version_num = '0001';
        RAISE NOTICE 'Estrutura verificada. Banco atualizado da revisão 0001 para a 0002.';
    ELSE
        RAISE NOTICE 'Estrutura verificada. O banco já estava na revisão 0002; nada mudou.';
    END IF;

    -- Posse da nova tabela para a role do aplicativo, se ela existir.
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = dono) THEN
        IF NOT has_schema_privilege(dono, current_schema(), 'USAGE') THEN
            RAISE NOTICE 'A role % não tem acesso ao schema %; a posse de password_resets não foi alterada.', dono, current_schema();
        ELSIF pg_has_role(current_user, dono, 'MEMBER') THEN
            IF (SELECT pg_get_userbyid(relowner) FROM pg_class
                 WHERE relnamespace = current_schema()::regnamespace AND relname = 'password_resets') <> dono THEN
                EXECUTE format('ALTER TABLE password_resets OWNER TO %I', dono);
            END IF;
            RAISE NOTICE 'password_resets pertence à role %.', dono;
        ELSE
            RAISE NOTICE 'O usuário % não pode transferir password_resets para %. Execute como superusuário (postgres) ou como %.', current_user, dono, dono;
        END IF;
    ELSE
        RAISE NOTICE 'Role % não encontrada; password_resets pertence a %.', dono, current_user;
    END IF;
END
$verificacao$;

COMMIT;
