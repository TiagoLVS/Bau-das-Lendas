import type { Lenda } from '../data/lendas'

export type Raridade = 'comum' | 'rara' | 'lendaria'
export type CartaTemporaria = Lenda & { raridade: Raridade }
export type Progresso = { total: number; obtained: number; remaining: number; complete: boolean }
export type ResultadoSorteio = { legend: CartaTemporaria | null; progress: Progresso; complete: boolean }
export type RegrasRaridade = { pesos: Record<Raridade, number>; classificacao: Record<string, Raridade> }

export type ColecaoTemporaria = {
  readonly rodada: number
  progresso(): Progresso
  tem(id: string): boolean
  cartas(): CartaTemporaria[]
  ultima(): CartaTemporaria | null
  sortear(chave: string, rodada: number): ResultadoSorteio | null
  reiniciar(): void
  assinar(fn: (evento: 'carta' | 'reinicio') => void): () => void
}

export const CATEGORIAS: Raridade[]
export function randbelowSeguro(n: number): number
export function validarRaridades(dados: unknown, ids: string[]): RegrasRaridade
export function escolher(candidatos: Lenda[], raridades: RegrasRaridade, randbelow: (n: number) => number): [Lenda | null, Raridade | null]
export function chances(candidatos: Lenda[], raridades: RegrasRaridade): Record<Raridade, number>
export function criarColecaoTemporaria(opcoes: {
  lendas: Lenda[]
  raridades: unknown
  randbelow?: (n: number) => number
}): ColecaoTemporaria
