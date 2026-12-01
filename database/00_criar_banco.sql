-- =============================================================================
-- Baú das Lendas · 00_criar_banco.sql
--
-- ONDE EXECUTAR: no pgAdmin, abra o Query Tool sobre o banco de manutenção
-- "postgres" (clique com o botão direito em Databases > postgres > Query Tool).
--
-- COMO EXECUTAR: este arquivo tem um único comando. Execute-o SOZINHO (F5),
-- com Auto commit ligado (padrão do Query Tool; confira em "Execute options"
-- no botão ▼ ao lado de Execute). CREATE DATABASE não funciona dentro de
-- BEGIN/COMMIT nem de blocos DO, por isso não há transação aqui.
--
-- Se o banco já existir, o PostgreSQL responde "database ... already exists"
-- e nada é alterado: pule para o próximo arquivo.
--
-- DEPOIS: um script não consegue trocar a conexão do Query Tool. Execute
-- 00_criar_usuario.sql (ainda no banco postgres) e, em seguida, abra um NOVO
-- Query Tool sobre o banco bau_das_lendas para os arquivos 01, 02 e 03.
-- =============================================================================

CREATE DATABASE bau_das_lendas
    WITH ENCODING 'UTF8'
         TEMPLATE template0;
