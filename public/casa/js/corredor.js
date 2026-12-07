/* =========================================================
   CORREDOR 3D (CSS 3D, sem biblioteca)
   - O mundo é montado com <div>s: paredes, chão, teto e fundo.
   - A câmera fica parada; quem anda é o mundo (translateZ).
   - Olhar com o mouse = girar o mundo em volta da câmera.
   - Carregamento progressivo real: cada trecho guarda apenas
     receitas leves em JS e só gera nós, HTML, SVG e texturas
     quando entra na janela próxima da câmera.
   A decoração (portas, luzes, objetos) fica em js/decor.js.
   ========================================================= */
window.Bau = window.Bau || {};

Bau.corredor = (function () {
  // Modo toque (config.js): câmera fixa por parada + perfil leve. O computador mantém os valores atuais.
  const TOQUE = Bau.modoToque === true;
  const W = 1440, H = 900;                // largura e altura do corredor
  const PRIMEIRO = 600, PASSO = 320;      // onde fica a 1ª carta e a distância entre elas
  // A câmera para RECUO px antes da carta. No toque ela chega mais perto e vira para a carta da vez.
  const RECUO = TOQUE ? 470 : 650;
  const ATRAS = 1000;                     // quanto o corredor continua atrás da entrada
  const FOCO = 760;                       // = perspective do #cena
  const OLHAR_X = 75, OLHAR_Y = 18;       // até quantos graus a cabeça vira com o mouse
  const VIES = 20;                        // a câmera "puxa" o olhar para a carta da vez
  // Pose fixa do toque: mira o centro da carta em foco (afastada 170 px da parede, ver estilo.css),
  // a W/2 − 170 px de lado e RECUO px à frente → ≈ 49,5°; o quadro fica quase de frente (gira 34°).
  const YAW_TOQUE = Math.atan2(W / 2 - 170, RECUO) * 180 / Math.PI;
  // O centro da carta (y 370) fica 26 px acima do olho (perspective-origin 44% = 396): ≈ 2° acima.
  const ACIMA_TOQUE = Math.atan2(396 - 370, Math.hypot(W / 2 - 170, RECUO)) * 180 / Math.PI;
  // Em pé: altura da ficha + rodapé embaixo (css, modo toque); em telas em pé baixas a ficha é compacta.
  const RESERVA_FICHA = 224, RESERVA_FICHA_COMPACTA = 170;
  const FICHA_COMPACTA = '(orientation: portrait) and (max-height: 620px)';   // mesma regra do estilo.css
  const PEDACO = 800;                     // tamanho de cada pedaço (alinhado aos trechos)
  // Recorte por display (fundo do corredor). No toque a névoa fecha antes (abaixo).
  const VER_ATRAS = TOQUE ? 600 : 1100, VER_FRENTE = TOQUE ? 1900 : 5600;
  // Janela de trechos montados (px de profundidade) e cache. Ajustáveis.
  // Toque: a parada atual, a anterior (−320) e a próxima (+320) com margem; a névoa opaca em 1700 esconde
  // a borda da montagem (CARREGAR_FRENTE). Desmontar só bem fora da janela evita montar/desmontar o
  // mesmo trecho a cada toque; o cache guarda 2 trechos desmontados (o computador guarda 4).
  const TRECHO = 800;
  const CARREGAR_ATRAS = TOQUE ? 450 : 900, CARREGAR_FRENTE = TOQUE ? 1700 : 2800;
  const DESCARREGAR_ATRAS = TOQUE ? 1000 : 1700, DESCARREGAR_FRENTE = TOQUE ? 2400 : 3600;
  const ANIMAR_ATRAS = 600, ANIMAR_FRENTE = 2400;  // animações ambientes só andam nesta faixa
  const CACHE_TRECHOS = TOQUE ? 2 : 4;
  const NEBLINAS = TOQUE ? [[1000, 0.25], [1350, 0.5], [CARREGAR_FRENTE, 1]] : [[1800, 0.22], [2300, 0.45], [CARREGAR_FRENTE, 1]];
  const QUADRO_MS = 1000 / 30;            // ritmo econômico da casa: ~30 atualizações por segundo
  const VELOCIDADE = 0.12;                // quanto a câmera anda por quadro (0 a 1): maior = mais rápido
  const VIGIA_MS = 700;                   // toque, câmera parada: portas, aparições novas e planta

  const ALAS = {
    saguao:    { nome: 'SAGUÃO',        nativo: '' },
    brasil:    { nome: 'ALA BRASIL',    nativo: 'BRASIL' },
    japao:     { nome: 'ALA JAPÃO',     nativo: '日本' },
    china:     { nome: 'ALA CHINA',     nativo: '中国' },
    india:     { nome: 'ALA ÍNDIA',     nativo: 'भारत' },
    filipinas: { nome: 'ALA FILIPINAS', nativo: 'PILIPINAS' }
  };

  let D = 4600;                           // profundidade total (recalculada pelas lendas)
  let ZONAS = [];

  const mundo = document.getElementById('mundo');
  const cena = document.getElementById('cena');
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const J = Bau.jardim;                           // jardim e fachada (js/jardim.js)
  const NASCE = J ? J.INICIO : -900;              // a câmera nasce no portão do jardim
  const e = {
    i: 0, camZ: NASCE, alvoZ: NASCE, camX: 0,     // camZ = profundidade da câmera
    yaw: 0, pitch: 0, mx: 0, my: 0,
    giro: 0, giroInicio: 0,
    dentro: false, kisaragi: false, longe: false,
    andado: 0, ultimoZ: NASCE,
    rolouEm: 0, auto: null
  };
  const cartas = [];                              // ids das lendas, na ordem do corredor
  const pedacos = [];                             // { el, a, b, vis } para o recorte por distância
  const neblinas = [];
  let aoMudar = function () {};
  const avisos = { dentro: function () {}, saiu: function () {} };

  /* ---------- helpers ---------- */
  function criar(tag, classe, estilo, pai, html) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (estilo) el.setAttribute('style', estilo);
    if (html) el.innerHTML = html;
    (pai || mundo).appendChild(el);
    return el;
  }
  function svg(w, h, vb, conteudo, classe, estilo, pai) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', w); s.setAttribute('height', h);
    s.setAttribute('viewBox', vb);
    if (classe) s.setAttribute('class', classe);
    if (estilo) s.setAttribute('style', estilo);
    s.innerHTML = conteudo;
    (pai || mundo).appendChild(s);
    return s;
  }
  // posição ao longo de cada superfície a partir da profundidade
  const naEsq = (prof, larg) => prof + ATRAS - larg / 2;
  const naDir = (prof, larg) => D - prof - larg / 2;
  const noChao = (prof, alt) => D - prof - alt / 2;
  const noTeto = (prof, alt) => prof + ATRAS - alt / 2;
  const recortar = (el, a, b) => { pedacos.push({ el: el, a: a, b: b, vis: true }); return el; };

  const kit = { criar, svg, naEsq, naDir, noChao, noTeto, W, H, ATRAS, estado: e };

  /* ---------- alas a partir das lendas ---------- */
  function calcularAlas(lendas) {
    D = PRIMEIRO + (lendas.length - 1) * PASSO + 900;
    ZONAS = [{ id: 'saguao', de: -ATRAS, ate: PRIMEIRO - PASSO / 2 }];
    lendas.forEach(function (l, i) {
      l.prof = PRIMEIRO + i * PASSO;
      l.lado = i % 2 === 0 ? 'E' : 'D';
      const z = l.zona || 'brasil';
      const ultima = ZONAS[ZONAS.length - 1];
      if (ultima.id !== z) {
        ultima.ate = l.prof - PASSO / 2;
        ZONAS.push({ id: z, de: l.prof - PASSO / 2, ate: D });
      }
    });
    ZONAS[ZONAS.length - 1].ate = D;
    ZONAS.forEach(function (z) { Object.assign(z, ALAS[z.id] || { nome: z.id.toUpperCase(), nativo: '' }); });
    Object.assign(kit, { D: D, ZONAS: ZONAS });
  }

  /* =========================================================
     TRECHOS PROGRESSIVOS — receitas leves em JS, sem pré-construir nós
     ========================================================= */
  const trechos = new Map();                      // id -> { id, a, b, itens, nos, montado }
  const cacheTrechos = [];                        // ids desmontados com nós ainda guardados (LRU)
  const pais = {};
  let ultimaChecagemTrechos = NaN;
  let focoAplicado = -1;
  let ordemSeq = 0;
  let fundoMontado = false;
  let acControlador = null;
  let rafId = 0;
  let primeiroCicloFeito = false;

  function addReceita(pai, a, b, criarFn, meta) {
    const id = Math.floor(((a + b) / 2 + ATRAS) / TRECHO);
    let t = trechos.get(id);
    if (!t) trechos.set(id, t = { id, a: Infinity, b: -Infinity, itens: [], nos: null, montado: false });
    t.a = Math.min(t.a, a);
    t.b = Math.max(t.b, b);
    t.itens.push({
      pai,
      ordem: ++ordemSeq,
      za: Math.round(a),
      zb: Math.round(b),
      criar: criarFn,
      legendId: meta?.legendId || null,
      exhibitId: meta?.exhibitId || null
    });
  }

  function prepararEstrutura(lendas) {
    calcularAlas(lendas);
    const L = D + ATRAS;
    const esq = criar('div', 'parede esq', `width:${L}px`);
    const dir = criar('div', 'parede dir', `width:${L}px;left:${W - L}px`);
    const chao = criar('div', 'chao', `top:${H - L}px;height:${L}px`);
    const teto = criar('div', 'teto', `height:${L}px`);
    const fundo = criar('div', 'fundo', `transform:translateZ(-${D}px);display:none`);
    Object.assign(kit, { esq, dir, chao, teto, fundo, mundo });
    pedacos.push({ el: fundo, a: D, b: D, vis: false });
    Object.assign(pais, { esq, dir, chao, teto, mundo });

    // Neblina acompanha a câmera; a última esconde a fronteira de montagem.
    neblinas.length = 0;
    NEBLINAS.forEach(function (n) {
      const el = criar('div', 'neblina', `opacity:${n[1]}`);
      neblinas.push({ dist: n[0], el: el });
    });
  }

  function garantirFundo() {
    if (fundoMontado || !kit.fundo) return;
    fundoMontado = true;
    const fundo = kit.fundo;
    criar('div', '', 'left:560px;top:250px;width:320px;height:650px;border-radius:160px 160px 0 0;background:#050404;border:14px solid #3a2a1a;box-sizing:border-box;box-shadow:inset 0 0 120px rgba(217,162,74,.18)', fundo);
    criar('div', 'placa', 'left:620px;top:190px;width:200px;font-size:16px;letter-spacing:.3em', fundo, 'GRIMÓRIO');
    criar('div', 'olhos-fundo', 'left:650px;top:560px', fundo, Bau.olho({ larg: 60, cor: 'ambar' }) + Bau.olho({ larg: 60, cor: 'ambar' }));
    const kis = criar('div', 'kisaragi', 'left:170px;top:300px;width:260px;padding:16px 0;background:#f1ece2;color:#0b0a09;text-align:center;opacity:0;transition:opacity 2s;box-shadow:0 0 80px rgba(241,236,226,.25)', fundo,
      '<div style="position:static;font:44px/1 var(--serif)">きさらぎ</div><div style="position:static;font:12px var(--mono);letter-spacing:.3em;margin-top:6px">KISARAGI</div>');
    e.placaKisaragi = kis;
  }

  function gerarReceitasTrechos(lendas) {
    trechos.clear();
    cacheTrechos.length = 0;
    cartas.length = 0;
    ordemSeq = 0;

    // Paredes: estampa de cada ala (textura gerada sob demanda ao montar o trecho)
    ['esq', 'dir'].forEach(function (chave) {
      ZONAS.forEach(function (z) {
        for (let a = z.de; a < z.ate; a += PEDACO) {
          const b = Math.min(z.ate, a + PEDACO);
          const x = chave === 'esq' ? a + ATRAS : D - b;
          const zonaId = z.id;
          addReceita(chave, a, b, function (pai) {
            const tex = Bau.texturas.estampa(zonaId);
            return criar('div', 'estampa pedaco', `left:${x}px;width:${b - a}px;background-image:url(${tex});background-position:${-x}px 0`, pai);
          });
        }
      });
      for (let a = -ATRAS; a < D; a += PEDACO) {
        const b = Math.min(D, a + PEDACO);
        const x = chave === 'esq' ? a + ATRAS : D - b;
        addReceita(chave, a, b, pai => criar('div', 'rodateto pedaco', `left:${x}px;width:${b - a}px`, pai));
        addReceita(chave, a, b, function (pai) {
          const tex = Bau.texturas.lambri();
          return criar('div', 'lambri pedaco', `left:${x}px;width:${b - a}px;background-image:url(${tex});background-position:${-x}px 0`, pai);
        });
      }
    });

    // Chão e teto em pedaços
    for (let a = -ATRAS; a < D; a += PEDACO) {
      const b = Math.min(D, a + PEDACO);
      addReceita('chao', a, b, function (pai) {
        const tex = Bau.texturas.chao();
        return criar('div', 'chao-pedaco pedaco', `top:${D - b}px;height:${b - a}px;background-image:url(${tex});background-position:0 ${-(D - b)}px`, pai);
      });
      addReceita('teto', a, b, pai => criar('div', 'teto-pedaco pedaco', `top:${a + ATRAS}px;height:${b - a}px;background-position:0 ${-(a + ATRAS)}px`, pai));
    }

    // Pilastras, soleiras e placas de troca de ala
    ZONAS.slice(1).forEach(function (z) {
      addReceita('esq', z.de, z.de, pai => criar('div', 'pilastra pedaco', `left:${naEsq(z.de, 46)}px`, pai));
      addReceita('dir', z.de, z.de, pai => criar('div', 'pilastra pedaco', `left:${naDir(z.de, 46)}px`, pai));
      addReceita('chao', z.de, z.de, pai => criar('div', 'soleira pedaco', `top:${noChao(z.de, 26)}px`, pai));
      const placa = `<span class="placa-nativo">${z.nativo}</span><span class="placa-pt">${z.nome}</span>`;
      addReceita('esq', z.de, z.de + 200, pai => criar('div', 'placa-ala pedaco', `left:${naEsq(z.de + 110, 160)}px`, pai, placa));
      addReceita('dir', z.de, z.de + 200, pai => criar('div', 'placa-ala pedaco', `left:${naDir(z.de + 110, 160)}px`, pai, placa));
    });

    // Cartas colecionáveis (apenas os dados leves; HTML/SVG gerado só quando o trecho monta)
    lendas.forEach(function (l) {
      cartas.push(l.id);
      const chave = l.lado === 'E' ? 'esq' : 'dir';
      const x = l.lado === 'E' ? naEsq(l.prof, 240) : naDir(l.prof, 240);
      addReceita(chave, l.prof - 200, l.prof + 200, function (pai) {
        const c = criar('div', 'carta pedaco ' + (l.lado === 'E' ? 'lado-esq' : 'lado-dir'), `left:${x}px`, pai,
          Bau.cartas.html(l, { coletada: Bau.colecao?.has(l.id) }));
        c.dataset.legendId = l.id;
        c.setAttribute('title', l.nome);
        return c;
      }, { legendId: l.id });
    });

    // Peça extra de exposição
    (Bau.exposicao || []).forEach(function (l) {
      addReceita('dir', 60, 460, function (pai) {
        const extra = criar('div', 'carta pedaco lado-dir carta-exposicao', `left:${naDir(260, 240)}px`, pai,
          Bau.cartas.html({ ...l, num: 'EXTRA', local: 'EXPOSIÇÃO', intensidade: 0, ala: 'ALA BRASIL' }, { coletada: false, exposicao: true }));
        extra.dataset.exhibitId = l.id;
        extra.title = l.nome + ' · Exposição';
        return extra;
      }, { exhibitId: l.id });
    });

    // Portas, luzes e marcas (receitas leves sem criar DOM)
    if (Bau.decor?.receitas) {
      Bau.decor.receitas(kit).forEach(r => addReceita(r.pai, r.a, r.b, r.criar));
    }
    if (Bau.gore?.receitas) {
      Bau.gore.receitas(kit).forEach(r => addReceita(r.pai, r.a, r.b, r.criar));
    }
  }

  function inserirOrdenado(pai, no, ordem) {
    for (const irmao of pai.children) {
      if (irmao === no) continue;
      if (irmao.dataset.ordem && Number(irmao.dataset.ordem) > ordem) { pai.insertBefore(no, irmao); return; }
    }
    if (no.parentNode !== pai) pai.appendChild(no);
  }

  function montarTrecho(t) {
    const novos = !t.nos;
    if (novos) {
      t.nos = t.itens.map(function (item) {
        const pai = pais[item.pai];
        const no = item.criar(pai);
        no.dataset.ordem = String(item.ordem);
        no.dataset.za = String(item.za);
        no.dataset.zb = String(item.zb);
        inserirOrdenado(pai, no, item.ordem);
        return no;
      });
    } else {
      t.nos.forEach((no, n) => inserirOrdenado(pais[t.itens[n].pai], no, t.itens[n].ordem));
    }
    t.montado = true;
    const c = cacheTrechos.indexOf(t.id); if (c >= 0) cacheTrechos.splice(c, 1);
    // Sincroniza coleção e estado de porta em nós recém-montados ou vindos do cache.
    t.nos.forEach(function (no) {
      if (no.matches('.carta[data-legend-id]')) {
        if (!novos) {
          const l = Bau.lendas.find(x => x.id === no.dataset.legendId);
          if (l) no.innerHTML = Bau.cartas.html(l, { coletada: Bau.colecao?.has(l.id) });
        }
      } else if (no.dataset.porta && Bau.decor?.portas) {
        const estadoPorta = Bau.decor.portas.find(p => String(p.cfg.id) === no.dataset.porta);
        if (estadoPorta) no.classList.toggle('aberta', Boolean(estadoPorta.aberta));
      }
    });
    aplicarFoco();
  }

  function desmontarTrecho(t) {
    t.nos.forEach(no => no.remove());
    t.montado = false;
    cacheTrechos.push(t.id);
    while (cacheTrechos.length > CACHE_TRECHOS) {
      const velho = trechos.get(cacheTrechos.shift());
      if (velho && !velho.montado) velho.nos = null; // volta a ser só receita leve
    }
  }

  const naJanela = (t, z) => t.b >= z - CARREGAR_ATRAS && t.a <= z + CARREGAR_FRENTE;
  const foraDaJanela = (t, z) => t.b < z - DESCARREGAR_ATRAS || t.a > z + DESCARREGAR_FRENTE;
  // Toque: enquanto o jardim está na tela, os trechos da 1ª parada podem ficar montados (ocultos: o
  // #mundo está invisível no jardim) para o corte da entrada não criar tudo de uma vez (prepararEntrada).
  let entradaPreparada = false;
  function atualizarTrechos(z, forcar) {
    if (!forcar && Math.abs(z - ultimaChecagemTrechos) < 40) return;
    ultimaChecagemTrechos = z;
    const zEntrada = entradaPreparada && z < -1000 ? alvoDe(0) : null;
    let mudou = false;
    trechos.forEach(function (t) {
      if (!t.montado && naJanela(t, z)) { montarTrecho(t); mudou = true; }
      else if (t.montado && foraDaJanela(t, z) && (zEntrada === null || foraDaJanela(t, zEntrada))) { desmontarTrecho(t); mudou = true; }
    });
    if (!fundoMontado && z >= D - VER_FRENTE - 1200) garantirFundo();
    if (mudou) { holos = null; ultimoHolo = ''; ultimaCam = ''; Bau.animacoes?.revisar(); }
  }

  // Um trecho por vez, em tempo ocioso, depois que o jardim já está pronto e parado na tela.
  let timerEntrada = 0;
  function prepararEntrada() {
    if (!TOQUE || entradaPreparada || timerEntrada) return;
    const ocioso = window.requestIdleCallback ? (f => window.requestIdleCallback(f, { timeout: 1500 })) : (f => setTimeout(f, 120));
    timerEntrada = setTimeout(function passo() {
      timerEntrada = 0;
      if (acControlador?.signal.aborted || e.camZ > -1000) return;
      entradaPreparada = true;
      let falta = null;
      trechos.forEach(t => { if (!falta && !t.montado && naJanela(t, alvoDe(0))) falta = t; });
      if (!falta) return;
      montarTrecho(falta);
      Bau.animacoes?.revisar();
      ocioso(function () { timerEntrada = setTimeout(passo, 0); });
    }, 1200);
  }

  function quadroDe(i) {
    const id = cartas[i];
    return id ? mundo.querySelector(`.carta[data-legend-id="${CSS.escape(id)}"]`) : null;
  }
  function aplicarFoco() {
    mundo.querySelectorAll('.carta.foco').forEach(function (q) { q.classList.remove('foco'); arteDoQuadro(q, false); });
    const q = quadroDe(e.i);
    if (q) { q.classList.add('foco'); arteDoQuadro(q, true); }
    focoAplicado = q ? e.i : -1;
  }
  // Perfil leve (cartas.js): os quadros da parede usam só a miniatura de 320 px; a arte maior é pedida
  // apenas para o quadro em foco, e ele volta à miniatura quando deixa o foco.
  function arteDoQuadro(q, grande) {
    const img = q.querySelector('img.carta-arte-ilustrada[data-grande]');
    if (!img) return;
    const alvo = grande ? img.dataset.grande : img.dataset.mini;
    if (alvo && img.getAttribute('src') !== alvo) img.setAttribute('src', alvo);
  }

  function alvoEm(x, y, alvo) {
    const pilha = document.elementsFromPoint(x, y);
    const foco = mundo.querySelector('.carta.foco');
    if (foco && pilha.some(el => foco.contains(el))) return foco;
    if (!alvo?.closest?.('.carta, .porta3d, .gorro-saci, .porta-lateral') && pilha[0] && mundo.contains(pilha[0])) return pilha[0];
    return alvo || pilha[0] || null;
  }

  function aoClicarMundo(ev) {
    const alvo = alvoEm(ev.clientX, ev.clientY, ev.target);
    if (!alvo) return;
    const quadro = alvo.closest?.('.carta[data-legend-id]');
    if (quadro) {
      const i = cartas.indexOf(quadro.dataset.legendId);
      if (i >= 0) { if (e.i !== i) irPara(i); else if (Bau.abrirDossie) Bau.abrirDossie(i); }
      return;
    }
    const extra = alvo.closest?.('.carta-exposicao');
    if (extra) { Bau.abrirExposicao?.(extra.dataset.exhibitId); return; }
    if (alvo.closest?.('.gorro-saci')) { Bau.eggs?.saci(ev); return; }
    if (alvo.closest?.('.porta-lateral')) {
      if (Bau.abrirCamera) Bau.abrirCamera();
      else window.top.location.href = (Bau.ROTAS && Bau.ROTAS.ra) || '/ra.html';
      return;
    }
    const porta = alvo.closest?.('[data-porta]');
    if (porta) Bau.decor?.clicarPorta(porta.dataset.porta);
  }
  mundo.addEventListener('click', aoClicarMundo);

  Bau.trechos = {
    ativos() {
      let montados = 0, nos = 0, emCache = 0;
      trechos.forEach(t => { if (t.montado) { montados++; nos += t.nos.length; } else if (t.nos) emCache++; });
      return { total: trechos.size, montados, emCache, elementosMontados: nos, limiteCache: CACHE_TRECHOS,
        animando: Bau.animacoes ? Bau.animacoes.ativas : null };
    },
    quadros() {
      const ids = [];
      trechos.forEach(t => t.itens.forEach(function (item) {
        if (item.legendId) ids.push(item.legendId);
        else if (item.exhibitId) ids.push('exposicao:' + item.exhibitId);
      }));
      return ids;
    },
    animaEm(za, zb) { return zb >= e.camZ - ANIMAR_ATRAS && za <= e.camZ + ANIMAR_FRENTE; },
    get limites() {
      return { TRECHO, CARREGAR_ATRAS, CARREGAR_FRENTE, DESCARREGAR_ATRAS, DESCARREGAR_FRENTE, CACHE_TRECHOS, ANIMAR_ATRAS, ANIMAR_FRENTE, QUADRO_MS,
        VER_ATRAS, VER_FRENTE, NEBLINAS: NEBLINAS.map(n => n.slice()), modoToque: TOQUE, VIGIA_MS };
    },
  };

  /* ---------- palco escalado para cobrir a tela ---------- */
  // Toque: onde a carta em foco deve aparecer na tela, conforme a orientação. Em pé, centrada acima da
  // ficha; deitado, à direita (a ficha fica à esquerda), na altura do meio. Vira um ajuste fixo de
  // ângulo (não é olhar livre: muda só ao girar/redimensionar a tela, nunca por sensor ou dedo).
  // Jardim (etapa 15): a câmera fixa mira a casa — o ponto da fachada acima da porta (y ALVO_JARDIM_Y) —
  // centrada em pé (o texto da entrada fica embaixo) e à direita deitada (o texto fica à esquerda).
  const ALVO_JARDIM_Y = 250;
  const poseToque = { dYaw: 0, pitch: 0, dYawJardim: 0, pitchJardim: 0 };
  function ajusteDaTela(iw, ih, s, tx, ty) {
    const X = W / 2 + (tx - iw / 2) / s, Y = H / 2 + (ty - ih / 2) / s;
    return [-Math.atan2(X - W / 2, FOCO) * 180 / Math.PI, Math.atan2(Y - 396, FOCO) * 180 / Math.PI];
  }
  function calcularPoseToque(iw, ih, s) {
    const deitado = iw > ih;
    const reserva = window.matchMedia(FICHA_COMPACTA).matches ? RESERVA_FICHA_COMPACTA : RESERVA_FICHA;
    const [dYaw, dPitch] = ajusteDaTela(iw, ih, s, deitado ? iw * 0.64 : iw / 2, deitado ? ih / 2 : Math.max(ih * 0.3, (ih - reserva) / 2));
    poseToque.dYaw = dYaw; poseToque.pitch = dPitch + ACIMA_TOQUE;
    const [dYawJ, dPitchJ] = ajusteDaTela(iw, ih, s, deitado ? iw * 0.66 : iw / 2, deitado ? ih * 0.42 : ih * 0.4);
    poseToque.dYawJardim = dYawJ; poseToque.pitchJardim = dPitchJ;
  }
  // Pose do jardim para a posição atual (no toque a câmera só fica no portão: NASCE).
  function poseJardim() {
    const fachada = J ? J.FACHADA : -1012, dist = Math.max(500, fachada - e.camZ);
    const yaw0 = Math.atan2(-e.camX, dist) * 180 / Math.PI;                 // a casa está em x = 720 do mundo
    const acima = Math.atan2(396 - ALVO_JARDIM_Y, dist) * 180 / Math.PI;
    return [yaw0 + poseToque.dYawJardim, poseToque.pitchJardim + acima];
  }

  // Toque: a barra do navegador que aparece/some muda só a altura (poucos %). Isso NÃO reenquadra: a
  // escala e a pose usam a altura de referência desta largura/orientação. Largura, orientação ou uma
  // mudança grande de altura (> 25%) reenquadram uma vez.
  let telaRef = null, ultimaEscala = '';
  function ajustar() {
    const w = window.innerWidth;
    let h = window.innerHeight;
    if (TOQUE) {
      const deitado = w > h;
      // Referência fixa até mudar largura/orientação ou a altura mudar mais de 25%. Se a barra some e a
      // altura cresce um pouco, a borda que sobra é o fundo escuro do palco (sob a vinheta).
      if (!telaRef || telaRef.w !== w || telaRef.deitado !== deitado || h > telaRef.h * 1.25 || h < telaRef.h * 0.75) telaRef = { w, deitado, h };
      h = telaRef.h;
    }
    const s = Math.max(w / W, h / H);
    const escala = `translate(-50%,-50%) scale(${s})`;
    if (escala === ultimaEscala) return;
    ultimaEscala = escala;
    cena.style.transform = escala;
    if (TOQUE) calcularPoseToque(w, h, s);
    // Girar a tela só reenquadra; a pose (parada) continua a mesma. Acorda o laço por um ciclo.
    if (TOQUE) acordar();
  }

  /* ---------- navegação ---------- */
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  function alvoDe(i) { return PRIMEIRO + i * PASSO - RECUO; }
  function fimZ() { return D - 900; }

  function andar(delta) {
    // Toque: não há caminhada livre (sem roda nem arraste); só as paradas, por irPara.
    if (TOQUE) return;
    e.auto = null;
    if (delta > 0 && e.alvoZ >= fimZ() - 1 && !e.kisaragi) {
      e.kisaragi = true; garantirFundo(); if (Bau.eggs) Bau.eggs.kisaragi();
    }
    if (delta < 0 && e.kisaragi && e.alvoZ < fimZ() - 400) e.kisaragi = false;
    e.alvoZ = lim(e.alvoZ + delta, NASCE, fimZ());
    e.rolouEm = performance.now();
  }

  function irPara(i) {
    const n = Bau.lendas.length;
    if (TOQUE) {
      // Uma parada por pedido, sem contornar a lista: fora do intervalo não faz nada.
      if (!(i >= 0 && i < n)) return false;
      i = Math.floor(i);
      if (e.dentro && i === e.i && Math.abs(e.camZ - alvoDe(i)) < 0.5) return false;
      cortarPara(alvoDe(i));
      marcar(i);
      return true;
    }
    if (i >= n) { andar(PASSO); return; }
    i = Math.max(0, i);
    e.auto = null;
    e.rolouEm = 0;
    e.alvoZ = alvoDe(i);
    marcar(i);
  }

  /* ---------- toque: corte curto entre enquadramentos ----------
     A câmera vai direto ao destino (sem passeio contínuo pela cena) e um véu escuro de ~200 ms some por
     cima do novo enquadramento. Com movimento reduzido, corte seco. Toques seguidos reiniciam o véu: o
     índice e a interface já mostram a parada nova, sem fila de animações. */
  let veu = null, animVeu = null;
  function cortarPara(z) {
    e.auto = null; e.rolouEm = 0; e.giroInicio = 0; e.giro = 0;
    e.camZ = e.alvoZ = e.ultimoZ = lim(z, NASCE, fimZ());
    if (!reduzido) {
      if (!veu) {
        veu = document.createElement('div');
        veu.id = 'corte';
        veu.setAttribute('aria-hidden', 'true');
        document.body.appendChild(veu);
      }
      if (animVeu) animVeu.cancel();
      animVeu = veu.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'none' });
    }
    if (Bau.som?.ligado) Bau.som.passo();
    acordar();
  }

  let fichaAvisada = -1;
  function marcar(i) {
    if (i !== e.i || focoAplicado !== i) { e.i = i; aplicarFoco(); }
    if (fichaAvisada !== i) { fichaAvisada = i; aoMudar(i); }
  }

  function seguir(ate, velocidade) {
    // Toque: em vez da caminhada automática pelo jardim, corte direto para a parada de destino.
    if (TOQUE) {
      const i = lim(Math.round((ate + RECUO - PRIMEIRO) / PASSO), 0, cartas.length - 1);
      cortarPara(alvoDe(i)); marcar(i); return;
    }
    e.auto = { ate: ate, vel: velocidade || 900 };
  }

  function entrar() {
    if (TOQUE) { seguir(alvoDe(0)); return; }
    if (e.camZ < -1500) e.camZ = e.alvoZ = e.ultimoZ = -1500;
    seguir(alvoDe(0), 1200);
  }

  function sair() {
    e.kisaragi = false; e.auto = null;
    e.camZ = e.alvoZ = e.ultimoZ = NASCE;
    acordar();
  }

  function zonaEm(prof) {
    for (let k = ZONAS.length - 1; k >= 0; k--) if (prof >= ZONAS[k].de) return ZONAS[k];
    return ZONAS[0];
  }

  // Toque: o olhar e o giro da câmera não existem (nenhum sensor, arraste ou ponteiro mexe na visão).
  function olhar(nx, ny) { if (TOQUE) return; e.mx = nx; e.my = ny; }
  function girar() { if (TOQUE) return; e.giroInicio = performance.now(); }

  /* ---------- loop de animação ---------- */
  let antes = performance.now();
  let ultimaCam = '', ultimaZNeblina = NaN, ultimoHolo = '', palcos = null, holos = null;
  let laçoParado = false;

  // Devolve true se a pose da câmera mudou neste quadro.
  function aplicarTransformCena(agora, vel) {
    // Toque: sem balanço de caminhada (a câmera não anda; corta entre paradas).
    const bob = reduzido || TOQUE ? 0 : Math.sin(agora * 0.009) * Math.min(vel / 300, 1) * 5;
    const cam = `translateY(${bob.toFixed(2)}px) rotateX(${e.pitch.toFixed(3)}deg) rotateY(${(e.yaw + e.giro).toFixed(3)}deg) translateZ(${(e.camZ + FOCO).toFixed(1)}px) translateX(${(-e.camX).toFixed(1)}px)`;
    let mudou = false;
    if (cam !== ultimaCam) {
      mudou = true;
      ultimaCam = cam;
      mundo.style.transform = cam;
      if (J?.montado && (!palcos || !palcos.length)) palcos = Array.from(cena.querySelectorAll(':scope > .j-palco'));
      if (palcos) for (let n = 0; n < palcos.length; n++) palcos[n].style.transform = cam;
      const holo = (50 + e.yaw * 1.2).toFixed(1) + '%';
      // Perfil leve: o reflexo holográfico (mistura de camadas) fica oculto; nada a atualizar.
      if (!TOQUE && holo !== ultimoHolo) {
        ultimoHolo = holo;
        if (!holos?.length) holos = Array.from(mundo.querySelectorAll('.carta-holo'));
        for (let n = 0; n < holos.length; n++) holos[n].style.setProperty('--holo', holo);
      }
    }
    const zNeblina = Math.round(e.camZ);
    if (zNeblina !== ultimaZNeblina) {
      ultimaZNeblina = zNeblina;
      neblinas.forEach(function (n) {
        n.el.style.transform = `translateZ(${(-Math.max(n.dist - 1000, e.camZ + n.dist)).toFixed(0)}px)`;
      });
    }
    return mudou;
  }

  /* ---------- toque: laço parado quando a câmera está parada ----------
     Na parada, nada da câmera muda; o laço de ~30 Hz deixa de pedir quadros. Uma vigia leve (VIGIA_MS)
     cuida do que ainda depende do tempo: sorteio das portas, pausa de animações novas (aparições) e a
     planta. Qualquer seta, toque em quadro, giro da tela ou retomada acorda o laço. */
  let ocioso = false, vigia = 0;
  function pararVigia() { if (vigia) { clearInterval(vigia); vigia = 0; } }
  function tiqueVigia() {
    if (acControlador?.signal.aborted) { pararVigia(); return; }
    if (!Bau.livre()) { pararVigia(); ocioso = false; e.ocioso = false; laçoParado = true; return; }   // Bau.retomar acorda
    Bau.animacoes?.revisar();
    if (Bau.decor) Bau.decor.atualizar(e, performance.now());
    Bau.planta?.tique?.();
  }
  function acordar() {
    if (!TOQUE || !acControlador || acControlador.signal.aborted) return;
    pararVigia();
    ocioso = false; e.ocioso = false;
    if (rafId || laçoParado) return;
    antes = performance.now() - QUADRO_MS;
    rafId = requestAnimationFrame(quadro);
  }

  function quadro(agora) {
    rafId = 0;
    if (acControlador?.signal.aborted) { laçoParado = true; return; }
    try {
      if (!Bau.livre()) { laçoParado = true; return; }
      const primeiro = !primeiroCicloFeito;
      if (!primeiro && agora - antes < QUADRO_MS - 2) {
        rafId = requestAnimationFrame(quadro);
        return;
      }
      const dt = Math.min(80, Math.max(1, agora - antes));
      antes = agora;
      // Perfil leve dentro da casa: animações ambientes congeladas (só adotadas e pausadas).
      if (Bau.animacoes) Bau.animacoes.avancar(dt, TOQUE && e.dentro);

      if (e.auto) {
        e.alvoZ = Math.min(e.auto.ate, e.alvoZ + e.auto.vel * dt / 1000);
        if (e.alvoZ >= e.auto.ate) e.auto = null;
      }
      if (e.dentro && e.rolouEm && agora - e.rolouEm > 380 && e.alvoZ > alvoDe(0) - 200 && e.alvoZ < fimZ() - 10) {
        e.rolouEm = 0;
        e.alvoZ = alvoDe(lim(Math.round((e.alvoZ + RECUO - PRIMEIRO) / PASSO), 0, cartas.length - 1));
      }

      const k = reduzido ? 1 : 1 - Math.pow(1 - VELOCIDADE, dt / 16.7);
      e.camZ += (e.alvoZ - e.camZ) * k;
      const vel = Math.abs(e.alvoZ - e.camZ);

      e.andado += Math.abs(e.camZ - e.ultimoZ);
      e.ultimoZ = e.camZ;
      if (e.andado > 230 && vel > 20) { e.andado = 0; Bau.som.passo(); }

      const dentro = e.camZ > -1000;
      if (dentro !== e.dentro) { e.dentro = dentro; avisos.dentro(dentro); }
      const longe = e.camZ > NASCE + 120;
      if (longe !== e.longe) { e.longe = longe; avisos.saiu(longe); }

      if (e.dentro) marcar(lim(Math.round((e.camZ + RECUO - PRIMEIRO) / PASSO), 0, cartas.length - 1));

      e.camX = J && e.camZ < -1000 ? J.caminhoX(e.camZ) - 720 : 0;

      const l = Bau.lendas[e.i];
      if (TOQUE) {
        // Pose fixa da parada: vira para a carta da vez (parede esquerda ou direita); no jardim, de frente.
        e.mx = e.my = 0;
        if (e.dentro) {
          e.yaw = l ? (l.lado === 'E' ? -YAW_TOQUE : YAW_TOQUE) + poseToque.dYaw : 0;
          e.pitch = poseToque.pitch;
        } else {
          [e.yaw, e.pitch] = poseJardim();
        }
      } else {
        const forca = Math.abs(e.mx);
        const perto = 1 - Math.min(1, Math.abs(e.camZ - alvoDe(e.i)) / 220);
        const vies = e.dentro && !e.kisaragi && l ? (l.lado === 'E' ? -VIES : VIES) * (1 - forca) * perto : 0;
        const alvoYaw = Math.sign(e.mx) * Math.pow(forca, 1.35) * OLHAR_X + vies;
        const alvoPitch = -e.my * OLHAR_Y + (J && !e.dentro ? 5 : 0);
        const kc = reduzido ? 1 : 1 - Math.pow(0.93, dt / 16.7);
        e.yaw += (alvoYaw - e.yaw) * kc;
        e.pitch += (alvoPitch - e.pitch) * kc;
      }

      let giro = 0;
      if (e.giroInicio) {
        const p = Math.min(1, (agora - e.giroInicio) / 1700);
        giro = 360 * (1 - Math.pow(1 - p, 3));
        if (p >= 1) e.giroInicio = 0;
      }
      e.giro = giro;

      // Atualiza jardim primeiro para garantir que palcos existam ao aplicar a câmera
      if (J) J.atualizar(e, agora);
      const camMudou = aplicarTransformCena(agora, vel);
      atualizarTrechos(e.camZ, false);

      const de = e.camZ - VER_ATRAS, ate = e.camZ + VER_FRENTE;
      for (let n = 0; n < pedacos.length; n++) {
        const p = pedacos[n], vis = p.b >= de && p.a <= ate;
        if (vis !== p.vis) { p.vis = vis; p.el.style.display = vis ? '' : 'none'; }
      }

      if (Bau.decor) Bau.decor.atualizar(e, agora);

      if (primeiro) {
        primeiroCicloFeito = true;
        Bau.diagnostico?.registrarCiclo({
          transformAplicada: Boolean(ultimaCam),
          camZ: Math.round(e.camZ),
          dentro: e.dentro
        });
      } else {
        Bau.diagnostico?.registrarCiclo({ camZ: Math.round(e.camZ), dentro: e.dentro });
      }

      if (TOQUE) {
        Bau.planta?.tique?.();
        if (!e.dentro && primeiroCicloFeito) prepararEntrada();
        // Pose igual à do quadro anterior: o laço para; a vigia assume. Vale também no jardim (etapa 15):
        // lá os personagens andam com animações do navegador (jardim.js, atoresNativos).
        if (!camMudou && !e.auto && e.camZ === e.alvoZ && (e.dentro || J?.montado)) {
          ocioso = true; e.ocioso = true;
          if (!vigia) vigia = setInterval(tiqueVigia, VIGIA_MS);
          return;
        }
      }
      rafId = requestAnimationFrame(quadro);
    } catch (err) {
      laçoParado = true;
      Bau.diagnostico?.falhar('primeiro-ciclo', err, 'erro-ciclo');
    }
  }

  Bau.aoRetomar.push(function () {
    if (!laçoParado || acControlador?.signal.aborted) return;
    laçoParado = false;
    antes = performance.now();
    if (!rafId) rafId = requestAnimationFrame(quadro);
  });

  function ceder(signal) {
    return new Promise(function (resolve, reject) {
      if (signal?.aborted) { reject(new DOMException('Cancelado', 'AbortError')); return; }
      const concluir = () => {
        if (signal?.aborted) reject(new DOMException('Cancelado', 'AbortError'));
        else resolve();
      };
      if (document.hidden) setTimeout(concluir, 0);
      else requestAnimationFrame(concluir);
    });
  }

  function destruir() {
    if (acControlador && !acControlador.signal.aborted) acControlador.abort();
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    pararVigia();
    if (timerEntrada) { clearTimeout(timerEntrada); timerEntrada = 0; }
    if (animVeu) { animVeu.cancel(); animVeu = null; }
    window.removeEventListener('resize', ajustar);
    mundo.removeEventListener('click', aoClicarMundo);
    trechos.forEach(t => { if (t.nos) t.nos.forEach(no => no.remove()); t.nos = null; t.montado = false; });
    cacheTrechos.length = 0;
  }

  async function iniciar(lendas, callback, ganchos, opcoes) {
    const opts = opcoes || {};
    acControlador = new AbortController();
    const signal = acControlador.signal;
    if (opts.signal) {
      if (opts.signal.aborted) { destruir(); return; }
      opts.signal.addEventListener('abort', destruir, { once: true });
    }

    aoMudar = callback || aoMudar;
    Object.assign(avisos, ganchos || {});
    primeiroCicloFeito = false;

    Bau.diagnostico?.iniciarFase('montagem-inicial');
    prepararEstrutura(lendas);
    gerarReceitasTrechos(lendas);
    if (opts.zInicial !== undefined && opts.zInicial !== null && opts.zInicial !== '') {
      let zIni = lim(Number(opts.zInicial) || NASCE, NASCE, fimZ());
      if (TOQUE && zIni > -1000) zIni = alvoDe(lim(Math.round((zIni + RECUO - PRIMEIRO) / PASSO), 0, lendas.length - 1));   // sempre numa parada
      e.camZ = e.alvoZ = e.ultimoZ = zIni;
    }
    if (J) J.preparar(kit);
    await ceder(signal);

    if (J && e.camZ < -850) {
      J.montarEssencial(kit);
      await ceder(signal);
      J.montarDistante(kit);
      await ceder(signal);
    }
    Bau.diagnostico?.fimFase('montagem-inicial');

    Bau.diagnostico?.iniciarFase('primeiro-ciclo');
    ajustar();
    atualizarTrechos(e.camZ, true);
    window.addEventListener('resize', ajustar, { signal });
    antes = performance.now();
    if (!rafId) rafId = requestAnimationFrame(quadro);
  }

  return {
    atualizarColecao() {
      mundo.querySelectorAll('.carta[data-legend-id]').forEach(function (card) {
        const l = Bau.lendas.find(x => x.id === card.dataset.legendId);
        if (l) card.innerHTML = Bau.cartas.html(l, { coletada: Bau.colecao?.has(l.id) });
      });
      holos = null; ultimoHolo = ''; ultimaCam = '';
      aplicarFoco();      // quadro em foco recriado: volta a pedir a arte maior (perfil leve)
      acordar();
    },
    posicionar(z) {
      let zz = lim(Number(z) || NASCE, NASCE, fimZ());
      // Toque: dentro da casa a câmera só existe nas paradas.
      if (TOQUE && zz > -1000) { const i = lim(Math.round((zz + RECUO - PRIMEIRO) / PASSO), 0, cartas.length - 1); zz = alvoDe(i); }
      e.camZ = e.alvoZ = e.ultimoZ = zz;
      e.auto = null; e.rolouEm = 0;
      atualizarTrechos(e.camZ, true);
      acordar();
    },
    alvoEm(x, y) { return alvoEm(x, y, document.elementsFromPoint(x, y)[0]); },
    iniciar, destruir, garantirFundo, irPara, andar, seguir, entrar, sair, olhar, girar, ajustar, zonaEm, alvoDe,
    get estado() { return e; },
    get modoToque() { return TOQUE; },
    // Profundidade da câmera para a MESMA carta em outro modo (a câmera do toque para mais perto: RECUO
    // 470 × 650). Usada ao trocar o modo pela Ajuda, para a casa recriada abrir na mesma carta.
    zDaCartaNoModo(i, toque) { return PRIMEIRO + i * PASSO - (toque ? 470 : 650); },
    get ocioso() { return ocioso; },
    get pose() { return { yaw: e.yaw, pitch: e.pitch, camZ: e.camZ, transform: ultimaCam }; },
    get kit() { return kit; },
    get D() { return D; },
    get ZONAS() { return ZONAS; },
    adicionar: criar, W, H, PRIMEIRO, PASSO
  };
})();
