// Medição rápida no SEU navegador (Firefox, Chrome, celular com depuração remota).
// Como usar: abra o site, vá até a tela que quer medir (início, jardim, corredor, Álbum),
// abra o console (F12 → Console) e cole este arquivo inteiro. Em 10 s ele mostra uma tabela.
// Não altera a página, não grava nada e não envia nada a lugar nenhum.
// GPU e memória do processo não são acessíveis pela página: anote-as à parte (ver
// docs/DESEMPENHO.md, "Medir no Firefox e no celular").
(async () => {
  const JANELA = 10000
  const casaJanela = document.querySelector('.casa-moldura')?.contentWindow || null
  const quadros = alvo => new Promise(resolve => {
    if (!alvo) return resolve(null)
    let n = 0, pior = 0, antes = alvo.performance.now()
    const fim = antes + JANELA
    const passo = agora => {
      n++; pior = Math.max(pior, agora - antes); antes = agora
      if (agora < fim) alvo.requestAnimationFrame(passo); else resolve({ fps: Math.round(n / (JANELA / 1000)), piorQuadroMs: Math.round(pior) })
    }
    alvo.requestAnimationFrame(passo)
  })
  console.log('Medindo por 10 s… (não troque de aba)')
  const [site, casa] = await Promise.all([quadros(window), quadros(casaJanela)])
  const B = casaJanela?.Bau
  const tr = B?.trechos?.ativos?.() || null
  const animacoes = doc => doc ? doc.getAnimations().filter(a => a.effect?.getTiming().iterations === Infinity) : []
  const memoria = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 2 ** 20) + ' MB (só Chromium)' : 'não disponível neste navegador'
  const linha = {
    navegador: navigator.userAgent.replace(/^.*\) /, '').slice(0, 60),
    tela: `${innerWidth}×${innerHeight} @${devicePixelRatio}x`,
    'quadros/s do site': site?.fps, 'pior quadro do site (ms)': site?.piorQuadroMs,
    'casa aberta': Boolean(casaJanela),
    'quadros/s da casa (laço ~30/s)': casa?.fps ?? '—', 'pior quadro da casa (ms)': casa?.piorQuadroMs ?? '—',
    'onde na casa': B ? (B.corredor?.estado?.dentro ? `corredor, registro ${B.corredor.estado.i + 1}` : 'jardim/portão') : '—',
    'nós DOM (site)': document.getElementsByTagName('*').length,
    'nós DOM (casa)': casaJanela ? casaJanela.document.getElementsByTagName('*').length : '—',
    'trechos montados/total': tr ? `${tr.montados}/${tr.total} (cache ${tr.emCache}/${tr.limiteCache})` : '—',
    'animações infinitas (casa)': casaJanela ? `${animacoes(casaJanela.document).length} (andando: ${tr?.animando ?? '—'})` : '—',
    'iframes / áudio / vídeo / canvas': ['iframe', 'audio', 'video', 'canvas'].map(t => document.getElementsByTagName(t).length).join(' / '),
    'heap JS': memoria,
  }
  console.table(linha)
  return linha
})()
