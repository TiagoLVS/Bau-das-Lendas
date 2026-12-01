-- =============================================================================
-- Baú das Lendas · 00_criar_usuario.sql  (recomendado; executar após 00_criar_banco.sql)
--
-- Cria a role de login usada pelo backend (bau_app) e a torna dona do banco
-- bau_das_lendas. Assim a API não precisa do superusuário "postgres".
--
-- ONDE EXECUTAR: Query Tool sobre o banco de manutenção "postgres", conectado
-- como superusuário (ou role com CREATEROLE).
--
-- ANTES DE EXECUTAR: troque o texto TROQUE_POR_UMA_SENHA_FORTE abaixo por uma
-- senha só sua (12+ caracteres). O script recusa a senha de exemplo. Depois,
-- use a mesma senha em DATABASE_URL no arquivo backend/.env. Não salve este
-- arquivo com a senha preenchida e não o envie ao Git.
--
-- Pode ser repetido: se a role já existir, a senha NÃO é alterada.
-- =============================================================================

DO $usuario$
DECLARE
    nome_role  constant text := 'bau_app';
    nome_banco constant text := 'bau_das_lendas';
    senha      constant text := 'TROQUE_POR_UMA_SENHA_FORTE';
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = nome_banco) THEN
        RAISE EXCEPTION 'O banco % não existe. Execute 00_criar_banco.sql primeiro.', nome_banco;
    END IF;

    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = nome_role) THEN
        RAISE NOTICE 'A role % já existe; a senha foi mantida.', nome_role;
    ELSE
        IF senha = 'TROQUE_POR_UMA_SENHA_FORTE' OR length(senha) < 12 THEN
            RAISE EXCEPTION 'Defina uma senha própria com pelo menos 12 caracteres na variável "senha" deste script.';
        END IF;
        EXECUTE format('CREATE ROLE %I LOGIN PASSWORD %L', nome_role, senha);
        RAISE NOTICE 'Role % criada.', nome_role;
    END IF;

    EXECUTE format('ALTER DATABASE %I OWNER TO %I', nome_banco, nome_role);
    RAISE NOTICE 'Banco % agora pertence a %.', nome_banco, nome_role;
END
$usuario$;
