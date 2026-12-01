"""Raridades e pesos do sorteio (fonte única: public/raridades.json).

Pesos por CATEGORIA: sorteia-se a categoria entre as que ainda têm cartas elegíveis (pesos das
restantes normalizados) e, dentro dela, uma carta de forma uniforme. Ver docs/SORTEIO-E-RARIDADES.md.
"""
import json
from functools import lru_cache
from pathlib import Path

CATEGORIAS = ('comum', 'rara', 'lendaria')


class Raridades:
    def __init__(self, pesos, classificacao):
        self.pesos, self.classificacao = pesos, classificacao

    def de(self, legend_id):
        return self.classificacao.get(legend_id)


def validar(dados, ids_catalogo):
    pesos, classificacao = dados.get('pesos'), dados.get('classificacao')
    if not isinstance(pesos, dict) or set(pesos) != set(CATEGORIAS):
        raise ValueError('raridades.json: "pesos" precisa ter exatamente comum, rara e lendaria.')
    if any(not isinstance(v, int) or isinstance(v, bool) or v <= 0 for v in pesos.values()):
        raise ValueError('raridades.json: pesos precisam ser inteiros positivos.')
    if not isinstance(classificacao, dict) or set(classificacao) != set(ids_catalogo):
        raise ValueError('raridades.json: "classificacao" precisa ter exatamente os 60 IDs do catálogo.')
    if any(v not in CATEGORIAS for v in classificacao.values()):
        raise ValueError('raridades.json: categoria inválida (use comum, rara ou lendaria).')
    if set(classificacao.values()) != set(CATEGORIAS):
        raise ValueError('raridades.json: cada categoria precisa de ao menos uma lenda.')
    return Raridades(dict(pesos), dict(classificacao))


@lru_cache
def carregar_raridades(caminho: Path, catalogo: Path):
    ids = [e['id'] for e in json.loads(Path(catalogo).read_text(encoding='utf-8'))]
    return validar(json.loads(Path(caminho).read_text(encoding='utf-8')), ids)


def escolher(candidatos, raridades, randbelow):
    """Escolhe (lenda, categoria) entre `candidatos` (lendas que a conta ainda não tem).

    `randbelow(n)` → inteiro uniforme em [0, n): secrets.randbelow na aplicação; um gerador
    controlado só nos testes. Categorias sem candidatos saem do sorteio (nunca falha)."""
    grupos = {c: [] for c in CATEGORIAS}
    for legend in candidatos:
        grupos[raridades.de(legend.id) or 'comum'].append(legend)
    ativas = [c for c in CATEGORIAS if grupos[c]]
    if not ativas:
        return None, None
    total = sum(raridades.pesos[c] for c in ativas)
    sorteio = randbelow(total)
    for categoria in ativas:
        if sorteio < raridades.pesos[categoria]:
            break
        sorteio -= raridades.pesos[categoria]
    grupo = grupos[categoria]
    return grupo[randbelow(len(grupo))], categoria


def chances(candidatos, raridades):
    """Probabilidade atual de cada categoria (para documentação e testes)."""
    presentes = {raridades.de(l.id) or 'comum' for l in candidatos}
    total = sum(raridades.pesos[c] for c in CATEGORIAS if c in presentes)
    return {c: (raridades.pesos[c] / total if c in presentes else 0.0) for c in CATEGORIAS}
