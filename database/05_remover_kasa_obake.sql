-- =============================================================================
-- Baú das Lendas · 05_remover_kasa_obake.sql (etapa de 15/12/2026)
--
-- ONDE EXECUTAR: Query Tool CONECTADO AO BANCO bau_das_lendas que JÁ EXISTE.
-- Banco novo não precisa deste arquivo: o 02_catalogo.sql atual já não tem a Kasa-obake.
-- Execute o arquivo inteiro (F5) e, LOGO DEPOIS, o 02_catalogo.sql (que
-- acrescenta o Saci Pererê e renumera as 60 lendas por país) e o 03_validacao.sql.
--
-- O que faz, numa única transação:
--   1. apaga a carta "kasa-obake" das coleções (user_cards);
--   2. desliga os sorteios antigos dessa carta da tabela legends
--      (draw_requests.legend_id = NULL); o registro do sorteio e a resposta
--      guardada continuam, então a mesma chave de sorteio devolve a mesma resposta;
--   3. apaga a lenda "kasa-obake" de legends.
-- Contas, sessões e as outras cartas não mudam. Rodar de novo não muda nada.
-- Faça um BACKUP antes (pgAdmin › botão direito no banco › Backup…).
-- =============================================================================

BEGIN;

DO $remocao$
DECLARE
    cartas integer;
    sorteios integer;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM legends WHERE id = 'kasa-obake') THEN
        RAISE NOTICE 'Kasa-obake já não está no banco. Nada a fazer; execute o 02_catalogo.sql.';
        RETURN;
    END IF;
    IF (SELECT numero FROM legends WHERE id = 'kasa-obake') <> 59 THEN
        RAISE EXCEPTION 'Kasa-obake não está na posição 59. Nada foi alterado.';
    END IF;

    DELETE FROM user_cards WHERE legend_id = 'kasa-obake';
    GET DIAGNOSTICS cartas = ROW_COUNT;
    UPDATE draw_requests SET legend_id = NULL WHERE legend_id = 'kasa-obake';
    GET DIAGNOSTICS sorteios = ROW_COUNT;
    DELETE FROM legends WHERE id = 'kasa-obake';

    RAISE NOTICE 'Kasa-obake removida: % carta(s) retirada(s) de coleções, % sorteio(s) desligado(s). Agora execute o 02_catalogo.sql.',
        cartas, sorteios;
END
$remocao$;

COMMIT;
