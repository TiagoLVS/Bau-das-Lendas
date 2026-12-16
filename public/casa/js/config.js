window.Bau = window.Bau || {};
// Base do site (etapa 11): "/" no uso local; "/Bau-das-Lendas/" no GitHub Pages. As páginas da casa
// ficam em <base>casa/. Mesma regra de public/caminhos.js (este arquivo não é módulo).
Bau.BASE = location.pathname.replace(/(?:casa\/)?[^/]*$/, '');
// Caminho interno absoluto dos dados ("/casa/img/…") → dentro da base; o resto volta igual.
Bau.recurso = function (c) { return typeof c === 'string' && c.charAt(0) === '/' && c.charAt(1) !== '/' ? Bau.BASE + c.slice(1) : c; };
Bau.ROTAS = {
  inicio: Bau.BASE,
  explorar: Bau.BASE,
  lendas: Bau.BASE + '?album=1',
  grimorio: Bau.BASE + '?album=1',
  cartas: Bau.BASE + 'casa/cartas.html',
  conta: Bau.BASE + '?conta=1',
  portais: Bau.BASE + '?qr=1',   // QR do baú da conta + QR de teste
  ra: Bau.BASE + 'ra.html'
};

/* ---------- casa como página inicial do site ----------
   O site (/) mostra esta casa embutida, sob o cabeçalho Início · Álbum · Câmera.
   Aberta diretamente, ela leva ao site para não duplicar o cabeçalho e a conta. */
(function () {
  const query = new URLSearchParams(location.search);
  const embutida = query.get('embutido') === '1' && window.parent !== window;
  if (!embutida) {
    const destino = new URLSearchParams();
    if (query.get('brilho')) destino.set('brilho', query.get('brilho'));
    location.replace(Bau.BASE + (destino.toString() ? '?' + destino : ''));
    return;
  }
  Bau.embutida = true;
  document.documentElement.classList.add('embutida');
  // Links da casa (RA, conta, cartas) abrem na janela do site, não dentro do quadro.
  document.querySelectorAll('a[href]').forEach(function (a) { a.target = '_top'; });
})();

/* Etapa 16: a casa só é carregada no computador (o site decide em src/experiencia.ts; no celular ela não
   existe). O antigo modo toque/perfil leve da casa (etapas 14–15) foi retirado. */

// Pausa pedida pelo site (álbum/conta abertos por cima) ou aba em segundo plano.
Bau.pausado = false;
Bau.livre = function () { return !Bau.pausado && !document.hidden; };
// Laços que pararam por pausa/aba oculta se registram aqui para voltar.
Bau.aoRetomar = [];
Bau.retomar = function () { if (Bau.livre()) { Bau.animacoes?.retomar?.(); Bau.aoRetomar.forEach(function (f) { f(); }); } };
// Ao parar (aba oculta), pausa também as animações recém-criadas que o laço ainda não adotou.
document.addEventListener('visibilitychange', function () { if (!Bau.livre()) { Bau.suspenderCasa?.(); if (Bau.animacoes) Bau.animacoes.revisar(); } Bau.retomar(); });
// Movimento reduzido do sistema: respeitado em toda a casa.
Bau.movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- animações ambientes no ritmo da casa ----------
   Medido: as animações CSS infinitas (lâmpadas piscando, pêndulos, olhos, scanner…) faziam o
   navegador recompor a cena 3D inteira a 60 quadros/s mesmo com a câmera parada (GPU ~99%).
   Aqui elas são pausadas e avançadas pelo laço da casa (~30 Hz, corredor.js). Continuam se
   mexendo do mesmo jeito; param quando a casa está pausada (Álbum/conta) ou a aba oculta.
   Animações finitas (aparições, portas, transições) não são tocadas. */
Bau.animacoes = (function () {
  /* Etapa 17 — animações ambientes por necessidade, não a cada quadro.
     Cada animação infinita (CSS) é pausada e avançada aqui pelo TEMPO REAL decorrido desde a última escrita
     (a fase e a duração narrativa não mudam; só o número de escritas). Para cada uma:
       - ciclo curto (até 1,2 s: balanço da Chapeuzinho/lobo que atravessam o corredor, pulsos rápidos):
         ~30 escritas/s, num relógio comum de 33 ms;
       - os demais efeitos secundários (flutuar do quadro, scanner, pêndulos, pálpebras, gosma) e as
         animações em degraus (velas, lâmpadas, REC): um relógio comum de 100 ms. As em degraus só são
         escritas quando o instante exato da próxima virada (calculado dos keyframes) cai no tique; a virada
         atrasa no máximo 100 ms (antes: até 150 ms). Medido: com cadências e fases independentes, a casa
         parada acordava ~30 vezes/s; com o relógio comum, no máximo 10.
     avancar(agora) devolve em quantos ms alguma animação VISÍVEL precisa mudar de novo; o laço da casa
     dorme até lá. Fora da janela de animação (trechos longe/atrás da câmera) nada é escrito.
     A lista é revisada quando o DOM da cena muda (marcarSuja), não por varredura periódica. */
  const geridas = new Map();
  let suja = true, ativas = 0;
  const RAPIDO = 1000 / 30, GRADE = 100;
  // O rAF que aplica a escrita chega até meio quadro antes do tique: dentro dessa folga, já é o tique.
  const FOLGA = 8;
  const CADENCIA = [[1200, RAPIDO], [Infinity, GRADE]];
  function infinita(a) { return a.effect && a.effect.getTiming().iterations === Infinity && typeof a.animationName === 'string'; }
  // Instantes (fração do ciclo, 0..1) em que uma animação em degraus muda de aparência; null se não for
  // em degraus ou se a direção não for normal (aí cai na cadência contínua, sempre correta).
  function viradas(a) {
    try {
      const t = a.effect.getComputedTiming();
      if (t.direction && t.direction !== 'normal') return null;
      const kf = a.effect.getKeyframes();
      if (!kf.some(k => /^step/.test(k.easing || ''))) return null;
      const pontos = new Set();
      for (let n = 0; n < kf.length - 1; n++) {
        const o0 = kf[n].computedOffset, o1 = kf[n + 1].computedOffset;
        const m = /^steps\((\d+)/.exec(kf[n].easing || '');
        const passos = m ? Number(m[1]) : (/^step-/.test(kf[n].easing || '') ? 1 : 0);
        if (!passos) return null;                      // trecho contínuo no meio: trata como contínua
        for (let k = 0; k <= passos; k++) pontos.add(+(o0 + (o1 - o0) * k / passos).toFixed(6));
      }
      return [...pontos].filter(p => p > 0 && p < 1).sort((x, y) => x - y).concat([1]);
    } catch (e) { return null; }
  }
  function adotar(a, agora) {
    a.pause();
    const alvo = a.effect.target;
    const trecho = alvo && alvo.closest && alvo.closest('[data-za]');
    const dur = Number(a.effect.getTiming().duration) || 1000;
    const pts = viradas(a);
    geridas.set(a, {
      dur, viradas: pts, cad: CADENCIA.find(c => dur <= c[0])[1], ultimo: agora,
      za: trecho ? Number(trecho.dataset.za) : null, zb: trecho ? Number(trecho.dataset.zb) : null,
    });
  }
  function revisar() {
    suja = false;
    const agora = performance.now();
    document.getAnimations().forEach(function (a) { if (!geridas.has(a) && infinita(a)) adotar(a, agora); });
  }
  // Tempo (ms) da posição atual até a próxima virada de degrau.
  function ateVirada(a, info) {
    const tempo = (a.currentTime || 0) - (Number(a.effect.getTiming().delay) || 0);
    const local = ((tempo % info.dur) + info.dur) % info.dur, frac = local / info.dur;
    for (const p of info.viradas) if (p > frac + 1e-6) return (p - frac) * info.dur;
    return info.dur - local;
  }
  function avancar(agora) {
    if (suja) revisar();
    ativas = 0;
    let proximo = Infinity;
    geridas.forEach(function (info, a) {
      const alvo = a.effect && a.effect.target;
      if (!alvo || !alvo.isConnected || a.playState === 'idle') { geridas.delete(a); return; }
      // Fora da janela de animação (longe ou atrás da câmera): nada a escrever; a fase segue o relógio
      // quando ela voltar à vista (o tempo parado é somado na próxima escrita).
      if (info.za !== null && Bau.trechos && !Bau.trechos.animaEm(info.za, info.zb)) return;
      ativas++;
      const passou = agora - info.ultimo;
      if (info.viradas) {
        const falta = ateVirada(a, info);
        if (passou + FOLGA >= falta) { a.currentTime = (a.currentTime || 0) + passou; info.ultimo = agora; }
        // próxima virada arredondada para o próximo tique da grade comum (todas acordam juntas)
        const virada = agora + (info.ultimo === agora ? ateVirada(a, info) : falta - passou);
        proximo = Math.min(proximo, Math.max(Math.ceil(virada / GRADE) * GRADE, Math.floor((agora + FOLGA) / GRADE) * GRADE + GRADE) - agora);
      } else {
        // Contínuas: um relógio comum por cadência (todas as de 100 ms são escritas JUNTAS, no mesmo
        // instante da grade). Medido: com fases independentes, 10 animações de 100 ms acordavam a casa a
        // cada ~30 ms; alinhadas, 10 vezes por segundo.
        if (Math.floor((agora + FOLGA) / info.cad) > Math.floor((info.ultimo + FOLGA) / info.cad)) { a.currentTime = (a.currentTime || 0) + passou; info.ultimo = agora; }
        proximo = Math.min(proximo, (Math.floor((agora + FOLGA) / info.cad) + 1) * info.cad - agora);
      }
    });
    return proximo;
  }
  // Depois de uma pausa real (aba oculta, casa pausada), o tempo parado não conta: sem saltos.
  function retomar() { const agora = performance.now(); geridas.forEach(function (info) { info.ultimo = agora; }); }
  function marcarSuja() { suja = true; }
  return { revisar, avancar, retomar, marcarSuja, get quantidade() { return geridas.size; }, get ativas() { return ativas; } };
})();
