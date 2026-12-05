// Caminho base do site (etapa 11): "/" no uso local; "/Bau-das-Lendas/" no GitHub Pages.
// Os arquivos de public/ são copiados sem nenhuma substituição, então a base vem do endereço da página
// atual. As páginas do site ficam na raiz (index.html, ra.html, ra-apresentacao.html…) ou em casa/.
// Não usa import.meta: este módulo também entra no bundle do React (via card-view.js e card-art.js).
export const BASE = location.pathname.replace(/(?:casa\/)?[^/]*$/, '')

// Caminho interno absoluto dos dados ("/casa/img/cartas/x.jpg") → dentro da base. Qualquer outro valor
// (relativo, externo, "//host", data:, vazio) volta igual: links externos e dados não são tocados.
export function recurso(caminho) {
  return typeof caminho === 'string' && caminho.startsWith('/') && !caminho.startsWith('//')
    ? BASE + caminho.slice(1) : caminho
}

// srcset: recurso() em cada candidato ("a-320.webp 320w, a.jpg 768w").
export function recursoSrcSet(srcset) {
  if (typeof srcset !== 'string' || !srcset) return srcset
  return srcset.split(',').map(c => { const [url, ...resto] = c.trim().split(/\s+/); return [recurso(url), ...resto].join(' ') }).join(', ')
}
