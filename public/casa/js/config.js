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

/* ---------- modo toque e perfil leve (etapa 14) ----------
   Regra única, pela forma de interação do navegador (não por User-Agent nem largura):
   o ponteiro principal é grosso (dedo) E não há passar o mouse por cima → celular/tablet.
   Um computador com mouse continua no modo de computador mesmo numa janela estreita; um notebook com
   tela de toque e mouse também (o ponteiro principal dele é fino). Decidida uma vez, ao montar a casa:
   girar o aparelho não muda o modo nem duplica ouvintes.
   No modo toque a câmera virtual fica fixa em cada parada (setas anterior/próxima) e a casa usa o
   perfil leve: menos efeitos de tela inteira, menos trechos montados e o laço parado quando nada mexe. */
// Etapa 15: as consultas ficam registradas para o diagnóstico da Ajuda, e a Ajuda permite escolher o
// modo explicitamente (?modo=toque|computador, posto pelo site só nesta aba; nada é gravado).
Bau.consultas = (function () {
  const mq = function (q) { try { return window.matchMedia(q).matches; } catch (e) { return null; } };
  return {
    'hover: none': mq('(hover: none)'), 'pointer: coarse': mq('(pointer: coarse)'),
    'any-pointer: fine': mq('(any-pointer: fine)'), 'any-hover: hover': mq('(any-hover: hover)'),
    maxTouchPoints: navigator.maxTouchPoints || 0
  };
})();
Bau.modoOrigem = 'automático';
Bau.modoToque = (function () {
  const escolha = new URLSearchParams(location.search).get('modo');
  if (Bau.embutida && (escolha === 'toque' || escolha === 'computador')) { Bau.modoOrigem = 'escolhido na Ajuda'; return escolha === 'toque'; }
  return Bau.consultas['hover: none'] === true && Bau.consultas['pointer: coarse'] === true;
})();
Bau.leve = Bau.modoToque;
if (Bau.modoToque) document.documentElement.classList.add('casa-toque', 'casa-leve');
// Perfil leve: o ruído procedural de tela inteira (feTurbulence + mistura) nem existe na página.
if (Bau.leve) { const grao = document.getElementById('grao'); if (grao) grao.remove(); }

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
  // Perfil leve: animações em degraus (steps(), ex.: velas e lâmpadas piscando) só mudam de aparência
  // na virada de um degrau; o tempo delas é escrito no máximo a cada DEGRAU_MS (a virada atrasa até isso,
  // imperceptível), em vez de a cada quadro. As contínuas seguem o ritmo da casa.
  const DEGRAU_MS = 150;
  function infinita(a) { return a.effect && a.effect.getTiming().iterations === Infinity && typeof a.animationName === 'string'; }
  function emDegraus(a) {
    try { return a.effect.getKeyframes().some(function (k) { return /^step/.test(k.easing || ''); }); } catch (e) { return false; }
  }
  // Perfil leve (etapa 15): o OVNI pairando, o feixe e a vaca animam só transform/opacity de peças
  // inteiras; ficam com o navegador (fora do processo principal) para o laço do jardim poder parar.
  const NATIVAS_LEVE = new Set(['j-paira', 'j-feixe', 'j-vaca']);
  function revisar() {
    desdeRevisao = 0;
    document.getAnimations().forEach(function (a) {
      if (geridas.has(a) || !infinita(a)) return;
      if (Bau.leve === true && NATIVAS_LEVE.has(a.animationName)) return;
      a.pause(); geridas.set(a, { degraus: Bau.leve === true && emDegraus(a), acum: 0 });
    });
  }
  let ativas = 0;
  // congelar = true (perfil leve, dentro da casa): só adota e pausa as animações novas; não avança o
  // tempo de nenhuma. As ambientes ficam paradas no primeiro quadro e não pedem desenho.
  function avancar(dt, congelar) {
    desdeRevisao += dt;
    if (desdeRevisao > 1500) revisar();          // pega elementos novos (aparições, jardim)
    ativas = 0;
    if (congelar) return;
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
