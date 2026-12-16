import { createHash } from 'node:crypto'

// Mesmas colunas de backend/app/services/catalog.py; o restante vai para "attributes".
const COLUNAS = ['id', 'numero', 'nome', 'origem', 'historia', 'imagem']

const texto = valor => `'${String(valor).replaceAll("'", "''")}'`

export function validarCatalogo(catalogo) {
  const ids = catalogo.map(item => item.id)
  if (catalogo.length !== 60 || new Set(ids).size !== 60 || ids.some(id => typeof id !== 'string' || !id)) {
    throw new Error('O catálogo precisa ter 60 lendas com IDs diferentes.')
  }
  const numeros = catalogo.map(item => item.numero).sort((a, b) => a - b)
  if (numeros.some((numero, i) => numero !== i + 1)) throw new Error('O catálogo precisa ter posições de 1 a 60.')
  // Organização por país (15/12/2026): todo registro tem "pais", e cada país ocupa posições seguidas.
  const porNumero = [...catalogo].sort((a, b) => a.numero - b.numero)
  const vistos = new Set()
  porNumero.forEach((item, i) => {
    if (typeof item.pais !== 'string' || !item.pais.trim()) throw new Error(`Campo pais ausente em ${item.id}.`)
    if (i > 0 && porNumero[i - 1].pais !== item.pais) {
      if (vistos.has(item.pais)) throw new Error(`O país ${item.pais} aparece separado em ${item.id}: agrupe as lendas por país.`)
    }
    vistos.add(item.pais)
  })
  for (const item of catalogo) {
    for (const coluna of COLUNAS) {
      if (item[coluna] === undefined || item[coluna] === null) throw new Error(`Campo ${coluna} ausente em ${item.id}.`)
    }
  }
}

export function atributos(item) {
  return Object.fromEntries(Object.entries(item).filter(([chave]) => !COLUNAS.includes(chave)))
}

// SQL PostgreSQL puro, pronto para o Query Tool do pgAdmin (sem COPY, \i ou caminhos de arquivo).
export function gerarSqlCatalogo(catalogo, fonte = 'public/lendas-ra.json') {
  validarCatalogo(catalogo)
  const json = JSON.stringify(catalogo)
  const hash = createHash('sha256').update(json).digest('hex')
  const linhas = catalogo.map(item => `    (${[
    texto(item.id), String(Number(item.numero)), texto(item.nome), texto(item.origem),
    texto(item.historia), texto(item.imagem), `${texto(JSON.stringify(atributos(item)))}::json`,
  ].join(', ')})`)
  const ids = catalogo.map(item => texto(item.id)).join(', ')
  return `-- =============================================================================
-- Baú das Lendas · 02_catalogo.sql
-- GERADO AUTOMATICAMENTE por scripts/sincronizar-catalogo.mjs a partir de
-- ${fonte} (fonte oficial). Não edite histórias aqui: edite o JSON e rode
-- "node scripts/sincronizar-catalogo.mjs" (ou npm run build).
-- Conteúdo do catálogo (sha256 do JSON normalizado): ${hash}
--
-- ONDE EXECUTAR: Query Tool CONECTADO AO BANCO bau_das_lendas, depois de
-- 01_estrutura.sql. Execute o arquivo inteiro (F5).
--
-- O que faz: insere ou atualiza (UPSERT por id) as 60 lendas com textos,
-- imagens, atributos e posição (a numeração pode mudar). Não apaga nada: contas, cartas conquistadas e sorteios
-- são preservados e os IDs não mudam. Pode ser repetido quantas vezes quiser.
-- Se o banco tiver lendas com IDs fora deste catálogo, ou se o resultado não
-- tiver exatamente as posições 1 a 60, a transação inteira é desfeita.
-- =============================================================================

BEGIN;
SET LOCAL standard_conforming_strings = on;

-- Libera as posições atuais antes de gravar as novas: "numero" é UNIQUE e a ordem do
-- catálogo pode mudar (reorganização por país em 15/12/2026). Lendas fora do catálogo
-- ficam negativas e a conferência abaixo desfaz tudo.
UPDATE legends SET numero = -numero WHERE numero > 0;

INSERT INTO legends (id, numero, nome, origem, historia, imagem, attributes) VALUES
${linhas.join(',\n')}
ON CONFLICT (id) DO UPDATE SET
    numero = EXCLUDED.numero,
    nome = EXCLUDED.nome,
    origem = EXCLUDED.origem,
    historia = EXCLUDED.historia,
    imagem = EXCLUDED.imagem,
    attributes = EXCLUDED.attributes;

DO $conferencia$
DECLARE
    oficiais constant text[] := ARRAY[${ids}];
    extras integer;
BEGIN
    SELECT count(*) INTO extras FROM legends WHERE NOT (id = ANY (oficiais));
    IF extras > 0 THEN
        RAISE EXCEPTION 'O banco tem % lenda(s) com ID fora do catálogo oficial. Nada foi alterado.', extras
            USING HINT = 'Nenhuma carta é removida automaticamente. Revise a tabela legends manualmente.';
    END IF;
    IF (SELECT count(*) FROM legends) <> 60
       OR (SELECT count(DISTINCT numero) FROM legends) <> 60
       OR (SELECT min(numero) FROM legends) <> 1
       OR (SELECT max(numero) FROM legends) <> 60 THEN
        RAISE EXCEPTION 'O catálogo resultante não tem exatamente as posições 1 a 60. Nada foi alterado.';
    END IF;
    RAISE NOTICE 'Catálogo sincronizado: 60 lendas.';
END
$conferencia$;

COMMIT;
`
}
