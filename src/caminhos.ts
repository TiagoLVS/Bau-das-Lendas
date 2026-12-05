// Caminho base do site no código do React (etapa 11): o Vite define BASE_URL pelo `base` do build
// ("/" no uso local; "/Bau-das-Lendas/" no GitHub Pages). Mesma regra de public/caminhos.js, que
// atende os arquivos estáticos (lá não há import.meta.env).
export const BASE: string = import.meta.env.BASE_URL

// Caminho interno absoluto ("/ra-apresentacao.html", "/casa/img/…") → dentro da base. Outros valores
// (relativos, externos, "//host", data:, vazios) voltam iguais.
export function recurso<T extends string | undefined>(caminho: T): T {
  return (typeof caminho === 'string' && caminho.startsWith('/') && !caminho.startsWith('//')
    ? BASE + caminho.slice(1) : caminho) as T
}

export function recursoSrcSet<T extends string | undefined>(srcset: T): T {
  if (typeof srcset !== 'string' || !srcset) return srcset
  return srcset.split(',').map(c => { const [url, ...resto] = c.trim().split(/\s+/); return [recurso(url), ...resto].join(' ') }).join(', ') as T
}
