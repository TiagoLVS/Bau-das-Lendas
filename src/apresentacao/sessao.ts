// Carregado sob demanda (só no build da apresentação): catálogo oficial + raridades já existentes.
import { lendas } from '../data/lendas'
import raridades from '../../public/raridades.json'
import { criarColecaoTemporaria, type ColecaoTemporaria } from './colecao-temporaria.js'

export function criarColecaoDaApresentacao(): ColecaoTemporaria {
  return criarColecaoTemporaria({ lendas, raridades })
}
