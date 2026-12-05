-- =============================================================================
-- Baú das Lendas · 01_estrutura.sql
-- Estrutura completa usada pelo backend (equivalente à migration Alembic 0001).
--
-- ONDE EXECUTAR: no Query Tool do pgAdmin, CONECTADO AO BANCO bau_das_lendas
-- (não no banco "postgres"). Abra/cole o arquivo inteiro e execute (F5).
--
-- O que este script faz, numa única transação:
--   1. cria as tabelas, PKs, FKs, unicidades e índices que ainda não existem;
--   2. COMPARA a estrutura encontrada com a estrutura esperada pelo backend
--      (tipos, nulabilidade, defaults, constraints e índices, com os mesmos
--      nomes gerados pela migration 0001);
--   3. somente se tudo for equivalente, registra a revisão '0001' em
--      alembic_version, para que futuras migrations não tentem recriar tabelas
--      (num banco já atualizado para a 0002 por 04_contas_privacidade.sql, a
--      revisão é mantida);
--   4. se a role do aplicativo (bau_app) existir, transfere a ela a posse das
--      tabelas, permitindo que o backend aplique futuras migrations.
-- Qualquer divergência aborta a transação inteira (nada é gravado) e a
-- mensagem de erro mostra o que difere. Nenhum dado é apagado.
--
-- Pode ser executado de novo com segurança: em um banco já correto, não altera
-- nada. Não usa DROP, TRUNCATE nem comandos exclusivos do psql.
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS users (
    id            character varying(36)  NOT NULL,
    username      character varying(80)  NOT NULL,
    email         character varying(254) NOT NULL,
    password_hash text                   NOT NULL,
    created_at    timestamp with time zone NOT NULL,
    CONSTRAINT users_pkey PRIMARY KEY (id),
    CONSTRAINT users_email_key UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS legends (
    id         character varying(120) NOT NULL,
    numero     integer NOT NULL,
    nome       text    NOT NULL,
    origem     text    NOT NULL,
    historia   text    NOT NULL,
    imagem     text    NOT NULL,
    attributes json    NOT NULL,
    CONSTRAINT legends_pkey PRIMARY KEY (id),
    CONSTRAINT legends_numero_key UNIQUE (numero)
);

CREATE TABLE IF NOT EXISTS user_cards (
    id           character varying(36)  NOT NULL,
    user_id      character varying(36)  NOT NULL,
    legend_id    character varying(120) NOT NULL,
    collected_at timestamp with time zone NOT NULL,
    CONSTRAINT user_cards_pkey PRIMARY KEY (id),
    CONSTRAINT user_cards_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT user_cards_legend_id_fkey FOREIGN KEY (legend_id) REFERENCES legends (id),
    CONSTRAINT uq_user_legend UNIQUE (user_id, legend_id)
);
CREATE INDEX IF NOT EXISTS ix_user_cards_user_id ON user_cards USING btree (user_id);

CREATE TABLE IF NOT EXISTS draw_requests (
    id              character varying(36)  NOT NULL,
    user_id         character varying(36)  NOT NULL,
    idempotency_key character varying(128) NOT NULL,
    legend_id       character varying(120),
    result          json NOT NULL,
    created_at      timestamp with time zone NOT NULL,
    CONSTRAINT draw_requests_pkey PRIMARY KEY (id),
    CONSTRAINT draw_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT draw_requests_legend_id_fkey FOREIGN KEY (legend_id) REFERENCES legends (id),
    CONSTRAINT uq_user_draw_key UNIQUE (user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS ix_draw_requests_user_id ON draw_requests USING btree (user_id);

CREATE TABLE IF NOT EXISTS auth_sessions (
    id         character varying(36) NOT NULL,
    user_id    character varying(36) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    CONSTRAINT auth_sessions_pkey PRIMARY KEY (id),
    CONSTRAINT auth_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id)
);
CREATE INDEX IF NOT EXISTS ix_auth_sessions_user_id ON auth_sessions USING btree (user_id);

-- Tabela de controle do Alembic (mesmo formato criado pelo próprio Alembic).
CREATE TABLE IF NOT EXISTS alembic_version (
    version_num character varying(32) NOT NULL,
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

-- Verificação de equivalência e registro da revisão --------------------------
DO $verificacao$
DECLARE
    tabelas constant text[] := ARRAY['users', 'legends', 'user_cards', 'draw_requests',
                                     'auth_sessions', 'alembic_version'];
    esperado_colunas constant text :=
        'alembic_version.version_num character varying(32) NOT NULL | '
        'auth_sessions.expires_at timestamp with time zone NOT NULL | '
        'auth_sessions.id character varying(36) NOT NULL | '
        'auth_sessions.user_id character varying(36) NOT NULL | '
        'draw_requests.created_at timestamp with time zone NOT NULL | '
        'draw_requests.id character varying(36) NOT NULL | '
        'draw_requests.idempotency_key character varying(128) NOT NULL | '
        'draw_requests.legend_id character varying(120) | '
        'draw_requests.result json NOT NULL | '
        'draw_requests.user_id character varying(36) NOT NULL | '
        'legends.attributes json NOT NULL | '
        'legends.historia text NOT NULL | '
        'legends.id character varying(120) NOT NULL | '
        'legends.imagem text NOT NULL | '
        'legends.nome text NOT NULL | '
        'legends.numero integer NOT NULL | '
        'legends.origem text NOT NULL | '
        'user_cards.collected_at timestamp with time zone NOT NULL | '
        'user_cards.id character varying(36) NOT NULL | '
        'user_cards.legend_id character varying(120) NOT NULL | '
        'user_cards.user_id character varying(36) NOT NULL | '
        'users.created_at timestamp with time zone NOT NULL | '
        'users.email character varying(254) NOT NULL | '
        'users.id character varying(36) NOT NULL | '
        'users.password_hash text NOT NULL | '
        'users.username character varying(80) NOT NULL';
    esperado_constraints constant text :=
        'alembic_version alembic_version_pkc PRIMARY KEY (version_num) | '
        'auth_sessions auth_sessions_pkey PRIMARY KEY (id) | '
        'auth_sessions auth_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) | '
        'draw_requests draw_requests_legend_id_fkey FOREIGN KEY (legend_id) REFERENCES legends(id) | '
        'draw_requests draw_requests_pkey PRIMARY KEY (id) | '
        'draw_requests draw_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) | '
        'draw_requests uq_user_draw_key UNIQUE (user_id, idempotency_key) | '
        'legends legends_numero_key UNIQUE (numero) | '
        'legends legends_pkey PRIMARY KEY (id) | '
        'user_cards uq_user_legend UNIQUE (user_id, legend_id) | '
        'user_cards user_cards_legend_id_fkey FOREIGN KEY (legend_id) REFERENCES legends(id) | '
        'user_cards user_cards_pkey PRIMARY KEY (id) | '
        'user_cards user_cards_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) | '
        'users users_email_key UNIQUE (email) | '
        'users users_pkey PRIMARY KEY (id)';
    esperado_indices constant text :=
        'ix_auth_sessions_user_id CREATE INDEX ix_auth_sessions_user_id ON auth_sessions USING btree (user_id) | '
        'ix_draw_requests_user_id CREATE INDEX ix_draw_requests_user_id ON draw_requests USING btree (user_id) | '
        'ix_user_cards_user_id CREATE INDEX ix_user_cards_user_id ON user_cards USING btree (user_id)';
    atual_colunas text;
    atual_constraints text;
    atual_indices text;
    versoes text[];
    dono constant text := 'bau_app';  -- role do aplicativo criada em 00_criar_usuario.sql (opcional)
    tabela text;
BEGIN
    SELECT string_agg(format('%s.%s %s%s%s', c.relname, a.attname, format_type(a.atttypid, a.atttypmod),
                             CASE WHEN a.attnotnull THEN ' NOT NULL' ELSE '' END,
                             CASE WHEN a.atthasdef THEN ' DEFAULT' ELSE '' END),
                      ' | ' ORDER BY c.relname, a.attname)
      INTO atual_colunas
      FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid
     WHERE c.relnamespace = current_schema()::regnamespace AND c.relkind = 'r'
       AND c.relname = ANY (tabelas) AND a.attnum > 0 AND NOT a.attisdropped;

    -- NOT NULL já está nas colunas; contype 'n' só existe a partir do PostgreSQL 18.
    SELECT string_agg(format('%s %s %s', c.relname, k.conname, pg_get_constraintdef(k.oid)),
                      ' | ' ORDER BY c.relname, k.conname)
      INTO atual_constraints
      FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid
     WHERE c.relnamespace = current_schema()::regnamespace AND c.relname = ANY (tabelas)
       AND k.contype <> 'n';

    SELECT string_agg(format('%s %s', ic.relname,
                             regexp_replace(pg_get_indexdef(i.indexrelid), ' ON [^ ]+ USING ',
                                            ' ON ' || tc.relname || ' USING ')),
                      ' | ' ORDER BY ic.relname)
      INTO atual_indices
      FROM pg_index i
      JOIN pg_class ic ON ic.oid = i.indexrelid
      JOIN pg_class tc ON tc.oid = i.indrelid
     WHERE tc.relnamespace = current_schema()::regnamespace AND tc.relname = ANY (tabelas)
       AND NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conindid = i.indexrelid);

    IF atual_colunas IS DISTINCT FROM esperado_colunas THEN
        RAISE EXCEPTION 'Estrutura incompatível nas colunas. Nada foi gravado.'
            USING DETAIL = format(E'Esperado:\n%s\n\nEncontrado:\n%s', esperado_colunas, atual_colunas),
                  HINT = 'Use um banco novo ou ajuste a estrutura manualmente. Não use alembic stamp para encobrir diferenças.';
    END IF;
    IF atual_constraints IS DISTINCT FROM esperado_constraints THEN
        RAISE EXCEPTION 'Estrutura incompatível nas constraints. Nada foi gravado.'
            USING DETAIL = format(E'Esperado:\n%s\n\nEncontrado:\n%s', esperado_constraints, atual_constraints);
    END IF;
    IF atual_indices IS DISTINCT FROM esperado_indices THEN
        RAISE EXCEPTION 'Estrutura incompatível nos índices. Nada foi gravado.'
            USING DETAIL = format(E'Esperado:\n%s\n\nEncontrado:\n%s', esperado_indices, atual_indices);
    END IF;

    -- Estrutura comprovadamente equivalente à revisão 0001.
    SELECT array_agg(version_num ORDER BY version_num) INTO versoes FROM alembic_version;
    IF versoes IS NULL THEN
        INSERT INTO alembic_version (version_num) VALUES ('0001');
        RAISE NOTICE 'Estrutura verificada. Revisão Alembic 0001 registrada.';
    ELSIF versoes = ARRAY['0001'] THEN
        RAISE NOTICE 'Estrutura verificada. O banco já estava na revisão 0001; nada mudou.';
    ELSIF versoes = ARRAY['0002'] THEN
        -- 0002 só acrescenta password_resets (04_contas_privacidade.sql); as tabelas acima são as mesmas.
        RAISE NOTICE 'Estrutura verificada. O banco já está na revisão 0002 (04_contas_privacidade.sql); nada mudou.';
    ELSE
        RAISE EXCEPTION 'alembic_version contém %, diferente da revisão 0001 descrita por este arquivo.', versoes
            USING HINT = 'Este banco foi atualizado por migrations mais novas. Atualize-o pelo backend (alembic upgrade head).';
    END IF;

    -- Posse das tabelas para a role do aplicativo, se ela existir.
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = dono) THEN
        IF NOT has_schema_privilege(dono, current_schema(), 'USAGE') THEN
            RAISE NOTICE 'A role % não tem acesso ao schema %; a posse das tabelas não foi alterada. Execute 00_criar_usuario.sql (torna % dona do banco).', dono, current_schema(), dono;
        ELSIF pg_has_role(current_user, dono, 'MEMBER') THEN
            FOREACH tabela IN ARRAY tabelas LOOP
                IF (SELECT pg_get_userbyid(relowner) FROM pg_class
                     WHERE relnamespace = current_schema()::regnamespace AND relname = tabela) <> dono THEN
                    EXECUTE format('ALTER TABLE %I OWNER TO %I', tabela, dono);
                END IF;
            END LOOP;
            RAISE NOTICE 'Tabelas pertencem à role %.', dono;
        ELSE
            RAISE NOTICE 'O usuário % não pode transferir as tabelas para %. Execute este arquivo como superusuário (postgres) ou como %.', current_user, dono, dono;
        END IF;
    ELSE
        RAISE NOTICE 'Role % não encontrada; as tabelas pertencem a %. Configure DATABASE_URL com esse usuário ou crie a role.', dono, current_user;
    END IF;
END
$verificacao$;

COMMIT;
