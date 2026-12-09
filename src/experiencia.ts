// Etapa 16 — qual experiência o site oferece neste aparelho (uma política só, decidida uma vez).
//
//  - 'direta' (celular/tablet usado por toque): entrada estática + Álbum + Câmera. A casa (jardim e
//    corredor em CSS 3D, public/casa/) NÃO existe nesta experiência: nenhum iframe, script, textura ou som
//    do cenário é pedido.
//  - 'casa' (computador com mouse): a mesma entrada com o botão para explorar a casa, carregada só
//    depois desse pedido explícito.
//
// Regra: o ponteiro PRINCIPAL é grosso (dedo) e não há passar o mouse por cima — (hover: none) and
// (pointer: coarse). Não é a largura da janela (um computador com mouse numa janela estreita continua com a
// casa), nem User-Agent, nem maxTouchPoints sozinho (notebooks com tela de toque têm maxTouchPoints > 0 e
// ponteiro principal fino). Calculada UMA vez, ao carregar o módulo, antes de qualquer cena: girar a tela,
// mostrar/ocultar a barra do navegador ou ligar um mouse depois não troca a experiência nem recria nada.
// Não há estado "desconhecido": a consulta é síncrona.
export type Experiencia = 'direta' | 'casa'

export type Consultas = Record<string, boolean | number | null>

function consultar(): Consultas {
  const mq = (q: string) => { try { return window.matchMedia(q).matches } catch { return null } }
  return {
    'hover: none': mq('(hover: none)'),
    'pointer: coarse': mq('(pointer: coarse)'),
    'any-pointer: fine': mq('(any-pointer: fine)'),
    'any-hover: hover': mq('(any-hover: hover)'),
    maxTouchPoints: typeof navigator === 'undefined' ? null : navigator.maxTouchPoints ?? 0,
  }
}

export function classificar(c: Consultas): Experiencia {
  return c['hover: none'] === true && c['pointer: coarse'] === true ? 'direta' : 'casa'
}

export const CONSULTAS_EXPERIENCIA: Consultas = consultar()
export const EXPERIENCIA: Experiencia = classificar(CONSULTAS_EXPERIENCIA)
// Para estilos e testes: <html data-experiencia="direta|casa">.
if (typeof document !== 'undefined') document.documentElement.dataset.experiencia = EXPERIENCIA
