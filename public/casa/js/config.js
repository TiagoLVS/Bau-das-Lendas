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
Bau.retomar = function () { if (Bau.livre()) Bau.aoRetomar.forEach(function (f) { f(); }); };
// Ao parar (aba oculta), pausa também as animações recém-criadas que o laço ainda não adotou.
document.addEventListener('visibilitychange', function () { if (!Bau.livre() && Bau.animacoes) Bau.animacoes.revisar(); Bau.retomar(); });
// Movimento reduzido do sistema: respeitado em toda a casa.
Bau.movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- animações ambientes no ritmo da casa ----------
   Medido: as animações CSS infinitas (lâmpadas piscando, pêndulos, olhos, scanner…) faziam o
   navegador recompor a cena 3D inteira a 60 quadros/s mesmo com a câmera parada (GPU ~99%).
   Aqui elas são pausadas e avançadas pelo laço da casa (~30 Hz, corredor.js). Continuam se
   mexendo do mesmo jeito; param quando a casa está pausada (Álbum/conta) ou a aba oculta.
   Animações finitas (aparições, portas, transições) não são tocadas. */
Bau.animacoes = (function () {
  const geridas = new Map();                     // animação → { degraus, acum }
  let desdeRevisao = 0;
  // Animações em degraus (steps(), ex.: velas e lâmpadas piscando) só mudam de aparência na virada de um
  // degrau; o tempo delas é escrito no máximo a cada DEGRAU_MS (a virada atrasa até isso, imperceptível),
  // em vez de a cada quadro (etapa 15 no celular; etapa 16 no computador). As contínuas seguem a casa.
  const DEGRAU_MS = 150;
  function infinita(a) { return a.effect && a.effect.getTiming().iterations === Infinity && typeof a.animationName === 'string'; }
  function emDegraus(a) {
    try { return a.effect.getKeyframes().some(function (k) { return /^step/.test(k.easing || ''); }); } catch (e) { return false; }
  }
  function revisar() {
    desdeRevisao = 0;
    document.getAnimations().forEach(function (a) {
      if (geridas.has(a) || !infinita(a)) return;
      a.pause(); geridas.set(a, { degraus: emDegraus(a), acum: 0 });
    });
  }
  let ativas = 0;
  function avancar(dt) {
    desdeRevisao += dt;
    if (desdeRevisao > 1500) revisar();          // pega elementos novos (aparições, jardim)
    ativas = 0;
    geridas.forEach(function (info, a) {
      const alvo = a.effect && a.effect.target;
      if (!alvo || !alvo.isConnected || a.playState === 'idle') { geridas.delete(a); return; }
      // Elementos de trechos já na névoa (longe da câmera) ficam parados até a câmera chegar.
      const trecho = alvo.closest && alvo.closest('[data-za]');
      if (trecho && Bau.trechos && !Bau.trechos.animaEm(Number(trecho.dataset.za), Number(trecho.dataset.zb))) return;
      ativas++;
      let passo = dt;
      if (info.degraus) {
        info.acum += dt;
        if (info.acum < DEGRAU_MS) return;
        passo = info.acum; info.acum = 0;
      }
      a.currentTime = (a.currentTime || 0) + passo;
    });
  }
  return { revisar, avancar, get quantidade() { return geridas.size; }, get ativas() { return ativas; } };
})();
