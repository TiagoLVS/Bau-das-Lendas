/* =========================================================
   JARDIM 3D + FACHADA (preto com traço branco, desenho à mão)
   - Recursos estáticos pré-renderizados em public/casa/img/jardim/*.webp
     (geração reproduzível: scripts/gerar-jardim-estatico.mjs).
   - Montagem progressiva em etapas (essencial primeiro, cenário distante
     em seguida, e adiada se a câmera já retomar dentro do corredor).
   - A fachada fica exatamente na boca do corredor (prof. -1000):
     a porta é um buraco de verdade, então você entra andando.
   ========================================================= */
window.Bau = window.Bau || {};

Bau.jardim = (function () {
  const TINTA = '#efe6d2', BREU = '#0b0a09', LUZ = '#f4ecd8', CAPUZ = '#b3261e';
  const FACHADA = -1012;           // fachada: 12px antes da boca do corredor (evita brigar com as paredes)
  const INICIO = -5600;            // onde a câmera nasce
  const PORTAO = -4500;            // profundidade do portão

  const el = {};                   // elementos que mexem
  let essencialMontado = false;
  let distanteMontado = false;

  /* ---------- sorteio com semente (o desenho sai sempre igual) ---------- */
  let semente = 11;
  function rnd() { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; }
  const r = (a, b) => a + rnd() * (b - a);
  const q = (n) => Math.round(n);
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));

  function recurso(caminho) {
    return (window.Bau && window.Bau.recurso ? window.Bau.recurso(caminho) : caminho);
  }

  /* ---------- caminho de pedras: o x do caminho em cada profundidade ---------- */
  function caminhoX(prof) {
    const t = lim((prof - INICIO) / (-2500 - INICIO), 0, 1);
    const s = t * t * (3 - 2 * t);
    return 720 - 1100 * (1 - s);
  }

  /* ---------- traço à mão (usado nas peças vivas/animadas: varanda, portas, atores, OVNI) ---------- */
  function seg(x1, y1, x2, y2, a) {
    a = a == null ? 3 : a;
    const ex = x2 - x1, ey = y2 - y1, L = Math.hypot(ex, ey) || 1;
    const o = r(1, Math.min(12, L * 0.06)) / L;
    const ax = x1 - ex * o + r(-a, a) * 0.4, ay = y1 - ey * o + r(-a, a) * 0.4;
    const bx = x2 + ex * o + r(-a, a) * 0.4, by = y2 + ey * o + r(-a, a) * 0.4;
    const nx = -ey / L, ny = ex / L, b = r(-a, a);
    return `M${q(ax)} ${q(ay)}Q${q((ax + bx) / 2 + nx * b)} ${q((ay + by) / 2 + ny * b)} ${q(bx)} ${q(by)}`;
  }
  function arcoPts(cx, cy, rx, ry, a0, a1, n) {
    const p = [];
    for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
    return p;
  }
  function Camada() {
    const c = { f: '', a: '', b: '', h: '', extra: '' };
    c.linha = function (x1, y1, x2, y2, a) { c.a += seg(x1, y1, x2, y2, a); c.b += seg(x1, y1, x2, y2, a); return c; };
    c.fina = function (x1, y1, x2, y2, a) { c.b += seg(x1, y1, x2, y2, a); return c; };
    c.hach = function (x1, y1, x2, y2, a) { c.h += seg(x1, y1, x2, y2, a == null ? 1.5 : a); return c; };
    c.poli = function (pts, fechar, a, so) {
      for (let i = 0; i < pts.length - 1; i++) (so === 'fina' ? c.fina : c.linha)(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], a);
      if (fechar) (so === 'fina' ? c.fina : c.linha)(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1], a);
      return c;
    };
    c.ret = function (x, y, w, h, a) { return c.poli([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, a); };
    c.encher = function (pts) { c.f += 'M' + pts.map((p) => q(p[0]) + ' ' + q(p[1])).join('L') + 'Z'; return c; };
    c.svg = function (lw) {
      lw = lw || 5;
      return (c.f ? `<path d="${c.f}" fill="${BREU}"/>` : '') +
        `<g fill="none" stroke="${TINTA}" stroke-linecap="round" stroke-linejoin="round">` +
        (c.h ? `<path d="${c.h}" stroke-width="${lw * 0.4}" stroke-opacity=".5"/>` : '') +
        (c.b ? `<path d="${c.b}" stroke-width="${lw * 0.45}" stroke-opacity=".6"/>` : '') +
        (c.a ? `<path d="${c.a}" stroke-width="${lw}"/>` : '') +
        '</g>' + c.extra;
    };
    return c;
  }

  let K;
  const P = {};
  const comProf = [];

  function svgTxt(w, h, conteudo, extra) {
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible;${extra || ''}">${conteudo}</svg>`;
  }

  function cartaz(x, prof, w, h, conteudo, opts) {
    opts = opts || {};
    const base = opts.base == null ? 900 : opts.base;
    const d = K.criar('div', 'j-cartaz ' + (opts.classe || ''),
      `left:${q(x - w / 2)}px;top:${q(base - h)}px;width:${w}px;height:${h}px;transform:translateZ(${q(-prof)}px)`, prof < PORTAO ? P.perto : P.longe);
    comProf.push({ el: d, prof: prof });
    d.innerHTML = svgTxt(w, h, conteudo, opts.svgEstilo);
    if (opts.anima) d.firstChild.setAttribute('class', opts.anima);
    if (opts.atraso) d.firstChild.style.animationDelay = opts.atraso;
    return d;
  }

  function imagemCartaz(x, prof, w, h, arquivo, opts) {
    opts = opts || {};
    const base = opts.base == null ? 900 : opts.base;
    const img = document.createElement('img');
    img.className = 'j-cartaz j-img ' + (opts.classe || '');
    img.setAttribute('style', `left:${q(x - w / 2)}px;top:${q(base - h)}px;width:${w}px;height:${h}px;transform:translateZ(${q(-prof)}px)`);
    img.src = recurso('/casa/img/jardim/' + arquivo);
    img.alt = '';
    img.draggable = false;
    img.decoding = 'async';
    if (opts.lazy) img.loading = 'lazy';
    if (opts.opcional) img.dataset.opcional = '1';
    (prof < PORTAO ? P.perto : P.longe).appendChild(img);
    comProf.push({ el: img, prof: prof });
    return img;
  }

  function criarPalcos() {
    if (P.chao) return;
    const cena = document.getElementById('cena'), mundo = document.getElementById('mundo');
    ['chao', 'folhas', 'longe', 'portao', 'perto'].forEach(function (nome) {
      const d = document.createElement('div');
      d.className = 'j-palco j-palco-' + nome;
      if (nome === 'chao') cena.insertBefore(d, mundo); else cena.appendChild(d);
      P[nome] = d;
    });
    el.mundo = mundo;
  }

  /* =========================================================
     CHÃO DO JARDIM (3 faixas WebP de 2000 px cada)
     ========================================================= */
  function chao() {
    el.chaoFaixas = [];
    for (let k = 0; k < 3; k++) {
      const profFim = -3000 - k * 2000;
      const img = document.createElement('img');
      img.className = 'j-chao';
      img.setAttribute('style',
        `left:-2780px;top:-1100px;width:7000px;height:2000px;transform-origin:50% 100%;transform:translateZ(${-profFim}px) rotateX(90deg)`);
      img.src = recurso(`/casa/img/jardim/chao-${k}.webp`);
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      P.chao.appendChild(img);
      el.chaoFaixas.push({ el: img, prof0: -1000 - k * 2000, prof1: profFim, vis: true });
    }
  }

  /* =========================================================
     FACHADA (9 pedaços WebP + janelas acesas leves + portas vivas)
     ========================================================= */
  function hera(c, x, y, alt, dir) {
    let px = x, py = y;
    for (let i = 0; i < alt / 50; i++) {
      const nx = px + r(-26, 26) + dir * 6, ny = py - r(40, 60);
      c.fina(px, py, nx, ny, 4);
      if (rnd() < 0.7) {
        const lx = nx + (rnd() < 0.5 ? -1 : 1) * r(16, 30), ly = ny + r(-10, 10);
        c.poli([[nx, ny], [lx, ly - 12], [lx + (lx > nx ? 14 : -14), ly], [lx, ly + 12]], true, 1, 'fina');
      }
      px = nx; py = ny;
    }
  }

  function janelaAcesaOverlay(x, y, w, h, o) {
    const OX = 1080, OY = 2400;
    const m = 16;
    const dentro = o.arco
      ? [[m, h - m], [m, w / 2]].concat(arcoPts(w / 2, w / 2, w / 2 - m, w / 2 - m, Math.PI, Math.PI * 2, 10), [[w - m, h - m]])
      : [[m, m], [w - m, m], [w - m, h - m], [m, h - m]];
    let inner = `<path class="j-vela" style="animation-delay:${o.atraso}s;--a:${o.acesa}" d="M${dentro.map(p => q(p[0]) + ' ' + q(p[1])).join('L')}Z" fill="${LUZ}" fill-opacity="${o.acesa}"/>`;
    if (o.loira) {
      inner += `<g class="j-loira"><path d="M110 100 C70 100 58 140 62 180 C50 230 40 300 32 365 L188 365 C180 300 170 230 158 180 C162 140 150 100 110 100Z" fill="${BREU}"/>` +
        `<path d="M70 160 C62 230 50 300 44 360 M150 160 C158 230 170 300 176 360" stroke="${LUZ}" stroke-width="3" stroke-opacity=".5" style="--s:.5" fill="none"/></g>`;
    }
    const cruz = new Camada();
    cruz.linha(w / 2, o.arco ? 10 : 0, w / 2, h, 1.5).linha(0, h * 0.48, w, h * 0.48, 1.5);
    inner += `<g>${cruz.svg(7).replace(TINTA, BREU)}</g>`;
    const d = K.criar('div', 'j-janela-acesa',
      `left:${x - OX}px;top:${y - OY}px;width:${w}px;height:${h}px;transform:translateZ(${-FACHADA + 1}px)`, P.longe);
    d.innerHTML = svgTxt(w, h, inner);
    return d;
  }

  function fachada() {
    const W = 3600, H = 3300, OX = 1080, OY = 2400;
    const CO = 3, LI = 3, tw = W / CO, th = H / LI;
    el.fachada = [];
    for (let li = 0; li < LI; li++) for (let co = 0; co < CO; co++) {
      const img = document.createElement('img');
      img.className = 'j-fachada';
      img.setAttribute('style',
        `left:${-OX + co * tw}px;top:${-OY + li * th}px;width:${tw}px;height:${th}px;transform:translateZ(${-FACHADA}px)`);
      img.src = recurso(`/casa/img/jardim/fachada-${li}-${co}.webp`);
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      P.longe.appendChild(img);
      el.fachada.push(img);
    }

    // Janela redonda do sótão + 5 janelas acesas (apenas os elementos que piscam/mexem)
    const sotao = K.criar('div', 'j-janela-acesa',
      `left:${1800 - 125 - OX}px;top:${1080 - 125 - OY}px;width:250px;height:250px;transform:translateZ(${-FACHADA + 1}px)`, P.longe);
    sotao.innerHTML = svgTxt(250, 250,
      `<circle class="j-vela2" style="--a:.8" cx="125" cy="125" r="118" fill="${LUZ}" fill-opacity=".8"/>` +
      `<path d="M125 7 V243 M7 125 H243" stroke="${BREU}" stroke-width="12"/>`);

    janelaAcesaOverlay(200, 1250, 180, 380, { arco: true, acesa: 0.9, atraso: -1.4 });
    janelaAcesaOverlay(520, 2420, 280, 480, { acesa: 0.85, atraso: -3.2 });
    janelaAcesaOverlay(2800, 2420, 280, 480, { acesa: 0.7, atraso: -4.7 });
    janelaAcesaOverlay(1690, 1600, 220, 380, { acesa: 0.95, atraso: -2.1, loira: true });
    janelaAcesaOverlay(2840, 1600, 220, 380, { acesa: 0.75, atraso: -0.8 });

    // folhas da porta (abrem para dentro)
    function folha(lado) {
      const c = new Camada();
      const forma = lado === 'esq'
        ? [[0, 820]].concat(arcoPts(260, 260, 260, 260, Math.PI, Math.PI * 1.5, 8), [[260, 820]])
        : [[0, 820], [0, 0]].concat(arcoPts(0, 260, 260, 260, Math.PI * 1.5, Math.PI * 2, 8), [[260, 820]]);
      c.encher(forma).poli(forma, true, 2);
      const x0 = lado === 'esq' ? 40 : 30;
      c.ret(x0, 330, 190, 220, 2).ret(x0, 600, 190, 180, 2);
      for (let y = 300; y < 800; y += 40) c.hach(x0 + 10, y, x0 + 180, y, 1);
      if (lado === 'dir') {
        c.poli(arcoPts(70, 470, 26, 26, 0, Math.PI * 2, 10), true, 1).linha(70, 430, 70, 444, 1);
        c.extra += `<circle cx="40" cy="520" r="7" fill="${TINTA}"/>`;
      }
      const f = K.criar('div', 'j-folha j-folha-' + lado,
        `left:${lado === 'esq' ? 460 : 720}px;top:80px;width:260px;height:820px;transform-origin:${lado === 'esq' ? '0' : '100%'} 50%`, P.folhas);
      f.innerHTML = svgTxt(260, 820, c.svg(5));
      return f;
    }
    el.brilho = K.criar('div', 'j-brilho', 'left:440px;top:60px;width:560px;height:840px;transform:translateZ(990px)', P.folhas);
    el.folhaE = folha('esq');
    el.folhaD = folha('dir');

    // varanda: colunas e telhadinho
    const pv = -1190;
    [250, 1190].forEach(function (x, i) {
      const c = new Camada();
      c.encher([[30, 0], [90, 0], [90, 1150], [30, 1150]]).ret(30, 40, 60, 1060, 2).ret(10, 0, 100, 40, 2).ret(14, 1100, 92, 50, 2);
      for (let y = 80; y < 1100; y += 30) c.hach(40, y, 80, y + 6, 1);
      if (i === 0) hera(c, 40, 1150, 900, 1);
      el['coluna' + i] = cartaz(x, pv, 120, 1150, c.svg(5), { classe: 'j-varanda' });
    });
    const tv = new Camada();
    const tri = [[0, 330], [600, 20], [1200, 330]];
    tv.encher(tri.concat([[1200, 360], [0, 360]])).poli(tri, true, 2).linha(0, 360, 1200, 360, 2);
    for (let y = 80; y < 320; y += 40) { const t = (y - 20) / 310; tv.hach(600 - t * 580 + 20, y, 600 + t * 580 - 20, y, 1.5); }
    for (let x = 40; x < 1180; x += 60) tv.poli(arcoPts(x + 30, 360, 30, 22, 0, Math.PI, 5), false, 1, 'fina');
    [180, 1020].forEach(function (x) {
      tv.linha(x, 360, x, 470, 1).poli([[x - 32, 470], [x + 32, 470], [x + 26, 580], [x - 26, 580]], true, 1.5).linha(x - 40, 470, x + 40, 470, 1);
      tv.extra += `<g class="j-vela" style="animation-delay:-${x / 400}s"><circle style="--a:.1" cx="${x}" cy="525" r="90" fill="${LUZ}" fill-opacity=".1"/><path style="--a:.9" d="M${x - 22} 480 H${x + 22} L${x + 18} 572 H${x - 18}Z" fill="${LUZ}" fill-opacity=".9"/></g>`;
    });
    el.telhado = cartaz(720, pv, 1200, 640, tv.svg(5), { base: 80, classe: 'j-varanda' });
  }

  /* =========================================================
     ÁRVORES E LAMPIÕES
     ========================================================= */
  function lampiao() {
    const c = new Camada();
    c.linha(60, 900, 60, 140, 2).linha(50, 900, 50, 150, 1).linha(20, 900, 100, 900, 1);
    c.linha(60, 160, 110, 120, 1).poli([[28, 60], [92, 60], [84, 150], [36, 150]], true, 1.5).poli([[20, 60], [60, 22], [100, 60]], true, 1.5);
    c.extra += `<g class="j-vela"><path style="--a:.9" d="M38 66 H82 L76 144 H44Z" fill="${LUZ}" fill-opacity=".9"/></g>`;
    return c.svg(5);
  }

  function vegetacaoEssencial() {
    semente = 77;
    imagemCartaz(caminhoX(-3900) - 1500, -3900, 1500, 2200, 'arvore-esq.webp');
    imagemCartaz(caminhoX(-3000) + 1450, -3000, 1500, 2100, 'arvore-dir.webp');
    cartaz(caminhoX(-3800) + 330, -3800, 120, 900, lampiao());
    cartaz(caminhoX(-2500) - 330, -2500, 120, 900, lampiao());
  }

  function vegetacaoDistante() {
    for (let k = 0; k < 4; k++) {
      imagemCartaz(-1900 - k * 700, -900 - k * 30, 1100, 1700, `mata-e-${k}.webp`, { lazy: true, opcional: true });
      imagemCartaz(3350 + k * 700, -900 - k * 30, 1100, 1700, `mata-d-${k}.webp`, { lazy: true, opcional: true });
    }
  }

  /* =========================================================
     CÉU: lua, estrelas e o OVNI (com abdução de vaca)
     ========================================================= */
  function ceu() {
    const elLua = document.createElement('img');
    elLua.className = 'j-cartaz j-img';
    elLua.setAttribute('style', `left:${6200 - 840}px;top:${-3900 - 840}px;width:2600px;height:2600px;transform:translateZ(-6000px) scale(.646);transform-origin:0 0`);
    elLua.src = recurso('/casa/img/jardim/lua.webp');
    elLua.alt = '';
    elLua.draggable = false;
    elLua.decoding = 'async';
    elLua.dataset.opcional = '1';
    P.longe.appendChild(elLua);
    el.lua = elLua;

    // Estrelas: 2 camadas compactas em vez de 6 SVGs de 4000x2200
    for (let k = 0; k < 2; k++) {
      let p = '';
      for (let s = 0; s < 55; s++) p += `<circle cx="${q(r(0, 2400))}" cy="${q(r(0, 1200))}" r="${q(r(3, 8))}"/>`;
      K.criar('div', 'j-cartaz', `left:${-6200 + k * 7200}px;top:-6100px;width:6800px;height:3600px;transform:translateZ(-6500px)`, P.longe,
        svgTxt(2400, 1200, `<g fill="${TINTA}" fill-opacity=".5">${p}</g>`));
    }

    // OVNI
    const o = new Camada(), w = 760, h = 300;
    const disco = arcoPts(380, 170, 370, 70, 0, Math.PI * 2, 24);
    o.encher(disco).poli(disco, true, 2);
    const cup = arcoPts(380, 150, 170, 120, Math.PI, Math.PI * 2, 12);
    o.encher(cup.concat([[550, 150]])).poli(cup, false, 2);
    o.linha(30, 170, 730, 170, 1.5);
    for (let x = 60; x < 700; x += 26) o.hach(x, 182, x + 8, 228, 1);
    o.extra += `<g class="j-luzes">` + [110, 230, 380, 530, 650].map((x) => `<circle cx="${x}" cy="200" r="11" fill="${LUZ}"/>`).join('') + '</g>';
    el.ovni = cartaz(2650, -1700, w, h, o.svg(5), { base: -1300, anima: 'j-paira' });

    // feixe + vaca subindo
    const feixe = K.criar('div', 'j-feixe', `left:${2650 - 520}px;top:-1360px;width:1040px;height:2260px;transform:translateZ(1700px)`, P.longe);
    const vc = new Camada();
    const corpo = [[30, 80], [60, 40], [240, 40], [270, 70], [300, 50], [330, 70], [320, 110], [280, 110], [260, 150], [250, 210], [230, 210], [225, 160], [90, 160], [85, 210], [65, 210], [55, 150], [30, 120]];
    vc.encher(corpo).poli(corpo, true, 2);
    vc.poli(arcoPts(120, 90, 34, 26, 0, Math.PI * 2, 10), true, 1, 'fina').poli(arcoPts(200, 120, 26, 20, 0, Math.PI * 2, 10), true, 1, 'fina');
    vc.linha(30, 80, 4, 110, 1);
    K.criar('div', 'j-vaca', 'left:350px;top:2020px;width:340px;height:220px', feixe, svgTxt(340, 220, vc.svg(5)));
  }

  /* =========================================================
     CHAPEUZINHO E O LOBO (andam pelo caminho e entram na casa)
     ========================================================= */
  function personagens() {
    const ch = new Camada();
    ch.f = '';
    ch.extra = `<path d="M70 20 C40 20 30 60 32 90 L12 280 L128 280 L108 90 C110 60 100 20 70 20Z" fill="${CAPUZ}"/>`;
    ch.poli([[70, 20], [42, 40], [32, 90], [12, 280], [128, 280], [108, 90], [98, 40]], true, 2);
    ch.hach(50, 120, 34, 270, 2).hach(70, 110, 70, 272, 2).hach(92, 120, 110, 270, 2);
    ch.linha(52, 280, 50, 330, 1).linha(88, 280, 90, 330, 1);
    ch.encher([[118, 170], [168, 176], [160, 216], [124, 214]]).poli([[118, 170], [168, 176], [160, 216], [124, 214]], true, 1).poli(arcoPts(142, 176, 22, 24, Math.PI, Math.PI * 2, 6), false, 1);
    el.chapeu = K.criar('div', 'j-ator', 'left:0;top:570px;width:180px;height:330px', P.longe, svgTxt(180, 330, `<g class="j-passo">${ch.svg(4)}</g>`));

    const lo = new Camada();
    const corpo = [[20, 170], [60, 110], [150, 90], [260, 100], [320, 70], [340, 20], [356, 64], [372, 30], [378, 80], [410, 104], [404, 130], [360, 140], [330, 170], [320, 220], [328, 300], [304, 300], [296, 220], [130, 200], [120, 300], [96, 300], [90, 200], [40, 210], [0, 250], [10, 200]];
    lo.encher(corpo).poli(corpo, true, 2);
    for (let k = 0; k < 14; k++) { const x = r(90, 300); lo.hach(x, r(110, 130), x - r(10, 30), r(150, 190), 2); }
    lo.extra += `<ellipse cx="382" cy="92" rx="8" ry="5" fill="#e8b450"/>`;
    el.lobo = K.criar('div', 'j-ator', 'left:0;top:600px;width:420px;height:300px', P.longe, svgTxt(420, 300, `<g class="j-passo">${lo.svg(5)}</g>`));
  }

  /* ---------- montagem progressiva ---------- */
  function montarEssencial(kit) {
    if (essencialMontado) return;
    K = kit;
    criarPalcos();
    chao();
    semente = 31; fachada();
    vegetacaoEssencial();
    semente = 5; personagens();
    abrirPorta(false);
    essencialMontado = true;
  }

  function montarDistante(kit) {
    if (distanteMontado) return;
    if (!essencialMontado) montarEssencial(kit);
    K = kit || K;
    vegetacaoDistante();
    semente = 91; ceu();
    distanteMontado = true;
  }

  function montar(kit) {
    montarEssencial(kit);
    montarDistante(kit);
  }

  /* ---------- a porta abre sozinha quando você chega perto ---------- */
  function abrirPorta(abrir) {
    if (!essencialMontado || abrir === el.portaAberta) return;
    el.portaAberta = abrir;
    el.folhaE.classList.toggle('aberta', abrir);
    el.folhaD.classList.toggle('aberta', abrir);
    if (abrir && Bau.som && Bau.som.ligado) Bau.som.rangido();
  }

  /* ---------- a cada quadro ---------- */
  const CICLO = 46000;
  function atualizar(e, agora) {
    if (!essencialMontado) {
      if (e.camZ < -850 && K) montar(K);
      else return;
    }
    const fora = e.camZ < FACHADA - 30;
    if (fora !== el.fora) {
      el.fora = fora;
      const cena = el.mundo.parentNode;
      Object.keys(P).forEach(function (k) {
        if (fora && !P[k].isConnected) { if (k === 'chao') cena.insertBefore(P[k], el.mundo); else cena.appendChild(P[k]); }
        else if (!fora && P[k].isConnected) P[k].remove();
      });
      // Personagens (timer do modo toque): param junto com o jardim fora da tela.
      if (!fora) encerrar();
      Bau.animacoes?.revisar();
    }
    const verCorredor = e.camZ > -2600;
    if (verCorredor !== el.verCorredor) {
      el.verCorredor = verCorredor;
      el.mundo.style.visibility = verCorredor ? '' : 'hidden';
      el.brilho.style.display = verCorredor ? 'none' : '';
    }
    abrirPorta(e.camZ > -2500);
    if (!fora) return;

    // Faixa traseira do chão sai de exibição quando já ficou atrás da câmera
    if (el.chaoFaixas) {
      el.chaoFaixas.forEach(function (f) {
        const vis = f.prof0 >= e.camZ - 400;
        if (vis !== f.vis) { f.vis = vis; f.el.style.display = vis ? '' : 'none'; }
      });
    }

    comProf.forEach(function (c) {
      const atras = c.prof < e.camZ + 80;
      if (atras !== c.atras) { c.atras = atras; c.el.style.display = atras ? 'none' : ''; }
    });
    const passouVaranda = e.camZ > -1230;
    ['coluna0', 'coluna1', 'telhado'].forEach(function (k) { el[k].style.visibility = passouVaranda ? 'hidden' : ''; });

    // Toque (etapa 15): câmera fixa no portão → o laço da casa para e só os personagens andam, por um
    // timer leve (atoresLeves). Medido: como animação do navegador (WAAPI) eles custavam quase nada de
    // processamento, mas dobravam a memória de camadas (rasterizadas na maior escala do trajeto).
    if (Bau.modoToque) { atoresLeves(e); return; }
    moverAtores(e, agora);
  }

  function moverAtores(e, agora) {
    [[el.chapeu, 0, 180], [el.lobo, 9000, 420]].forEach(function (a) {
      const t = ((agora + CICLO - a[1]) % CICLO) / CICLO;
      const ida = Math.min(1, t / 0.62);
      const prof = -4300 + ida * (FACHADA - 60 + 4300);
      const x = caminhoX(prof) + (a[0] === el.lobo ? 60 : -40);
      const visivel = t < 0.62 && prof > e.camZ + 700;
      const op = visivel ? (prof > -1250 ? lim((FACHADA - 60 - prof) / 190, 0, 1) : 1) : 0;
      const tr = `translate3d(${q(x - a[2] / 2)}px,0,${q(-prof)}px)`;
      // só escreve o que mudou
      if (a[0]._op !== op) { a[0]._op = op; a[0].style.opacity = op; }
      if (a[0]._tr !== tr) { a[0]._tr = tr; a[0].style.transform = tr; }
    });
  }

  // Toque: os personagens andam a ~15 atualizações/s enquanto o jardim está na tela e a aba livre; o
  // resto do jardim (câmera, fachada, chão, cenário) fica parado. Para sozinho fora do jardim.
  const ATORES_MS = 66;
  let timerAtores = 0, estadoAtores = null;
  function atoresLeves(e) {
    estadoAtores = e;
    if (timerAtores) return;
    timerAtores = setInterval(function () {
      if (!el.fora || !estadoAtores || !document.contains(el.chapeu)) { clearInterval(timerAtores); timerAtores = 0; return; }
      if (!Bau.livre()) { clearInterval(timerAtores); timerAtores = 0; return; }   // Bau.retomar volta
      moverAtores(estadoAtores, performance.now());
    }, ATORES_MS);
    moverAtores(e, performance.now());
  }
  function encerrar() { if (timerAtores) { clearInterval(timerAtores); timerAtores = 0; } }
  if (Bau.aoRetomar) Bau.aoRetomar.push(function () { if (Bau.modoToque && el.fora && estadoAtores && !timerAtores) atoresLeves(estadoAtores); });

  function preparar(kit) { K = kit; }

  return {
    preparar, montar, montarEssencial, montarDistante, atualizar, encerrar, caminhoX, INICIO, FACHADA,
    get timerAtores() { return timerAtores !== 0; },
    get montado() { return essencialMontado; },
    get distanteMontado() { return distanteMontado; }
  };
})();
