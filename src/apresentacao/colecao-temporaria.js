// Coleção temporária do MODO DE APRESENTAÇÃO. Vive só na memória de UMA instância da página principal:
// nada vai para localStorage, sessionStorage, IndexedDB, cookies, Cache Storage, arquivos ou API.
// Atualizar/fechar a aba descarta tudo naturalmente; outra aba começa vazia.
//
// Sorteio igual ao do servidor (backend/app/services/raridade.py, docs/SORTEIO-E-RARIDADES.md):
// categoria sorteada entre as que ainda têm cartas faltando (pesos 75/20/5 de public/raridades.json,
// normalizados entre as restantes) e, dentro dela, uma carta uniforme; sem repetir até as 60.
// Diferenças da apresentação: sem conta e sem limite diário.

export const CATEGORIAS = ['comum', 'rara', 'lendaria'];
const CHAVE = /^[A-Za-z0-9-]{8,64}$/;

// Inteiro uniforme em [0, n) com crypto.getRandomValues (rejeição para não enviesar).
export function randbelowSeguro(n) {
  if (!Number.isInteger(n) || n <= 0 || n > 2 ** 32) throw RangeError('n inválido');
  const limite = Math.floor(2 ** 32 / n) * n;
  const caixa = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(caixa);
    if (caixa[0] < limite) return caixa[0] % n;
  }
}

export function validarRaridades(dados, ids) {
  const { pesos, classificacao } = dados ?? {};
  if (!pesos || CATEGORIAS.some(c => !Number.isInteger(pesos[c]) || pesos[c] <= 0) || Object.keys(pesos).length !== 3)
    throw Error('raridades.json: pesos inválidos.');
  if (!classificacao || Object.keys(classificacao).length !== ids.length || ids.some(id => !CATEGORIAS.includes(classificacao[id])))
    throw Error('raridades.json: classificação precisa cobrir exatamente o catálogo.');
  return { pesos: { ...pesos }, classificacao: { ...classificacao } };
}

// Mesmo algoritmo de raridade.escolher (servidor). randbelow(n) → inteiro em [0, n).
export function escolher(candidatos, raridades, randbelow) {
  const grupos = { comum: [], rara: [], lendaria: [] };
  for (const lenda of candidatos) grupos[raridades.classificacao[lenda.id] || 'comum'].push(lenda);
  const ativas = CATEGORIAS.filter(c => grupos[c].length);
  if (!ativas.length) return [null, null];
  const total = ativas.reduce((soma, c) => soma + raridades.pesos[c], 0);
  let sorteio = randbelow(total), categoria = ativas[0];
  for (const c of ativas) {
    categoria = c;
    if (sorteio < raridades.pesos[c]) break;
    sorteio -= raridades.pesos[c];
  }
  const grupo = grupos[categoria];
  return [grupo[randbelow(grupo.length)], categoria];
}

// Probabilidade atual de cada categoria (para testes e documentação).
export function chances(candidatos, raridades) {
  const presentes = new Set(candidatos.map(l => raridades.classificacao[l.id] || 'comum'));
  const total = CATEGORIAS.reduce((s, c) => s + (presentes.has(c) ? raridades.pesos[c] : 0), 0);
  return Object.fromEntries(CATEGORIAS.map(c => [c, presentes.has(c) ? raridades.pesos[c] / total : 0]));
}

// { lendas: catálogo (60), raridades: conteúdo de public/raridades.json, randbelow?: só nos testes }
export function criarColecaoTemporaria({ lendas, raridades, randbelow = randbelowSeguro }) {
  const catalogo = [...lendas].sort((a, b) => a.numero - b.numero);
  const regras = validarRaridades(raridades, catalogo.map(l => l.id));
  const total = catalogo.length;
  let rodada = 1;
  let cartas = new Map();                        // id → carta (com raridade), na ordem de chegada
  let aberturas = new Map();                     // chave do toque → resultado (um sorteio por chave)
  const ouvintes = new Set();
  const avisar = evento => ouvintes.forEach(fn => fn(evento));

  const progresso = () => ({ total, obtained: cartas.size, remaining: total - cartas.size, complete: cartas.size >= total });

  return {
    get rodada() { return rodada; },
    progresso,
    tem: id => cartas.has(id),
    // Cartas na ordem do catálogo (posição 1 a 60).
    cartas: () => catalogo.filter(l => cartas.has(l.id)).map(l => cartas.get(l.id)),
    // Última carta recebida de verdade (ordem de chegada do Map), não a de maior número; null sem cartas.
    ultima: () => { let u = null; for (const c of cartas.values()) u = c; return u; },
    // Uma abertura (um toque válido). Repetir a mesma chave devolve o mesmo resultado, sem carta extra.
    // Chave de outra rodada (antes de reiniciar) → null: nada é sorteado.
    sortear(chave, rodadaDoPedido) {
      if (typeof chave !== 'string' || !CHAVE.test(chave) || rodadaDoPedido !== rodada) return null;
      const anterior = aberturas.get(chave);
      if (anterior) return anterior;
      const [lenda, categoria] = escolher(catalogo.filter(l => !cartas.has(l.id)), regras, randbelow);
      let resultado;
      if (!lenda) resultado = { legend: null, progress: progresso(), complete: true };
      else {
        const carta = { ...lenda, raridade: categoria };
        cartas.set(lenda.id, carta);
        const atual = progresso();
        resultado = { legend: carta, progress: atual, complete: atual.complete };
      }
      aberturas.set(chave, resultado);
      avisar('carta');
      return resultado;
    },
    // Reiniciar apresentação: tudo descartado; respostas da rodada anterior deixam de valer.
    reiniciar() {
      rodada += 1; cartas = new Map(); aberturas = new Map();
      avisar('reinicio');
    },
    assinar(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); },
  };
}
