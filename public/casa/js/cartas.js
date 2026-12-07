/* =========================================================
   CARTAS COLECIONÁVEIS
   A arte é surpresa: no corredor a carta aparece LACRADA.
   Só o QR code do baú revela a arte (na RA / no Grimório).
   Cada ala tem uma padronagem tradicional na janela lacrada:
     Brasil → grafismo inspirado na cerâmica marajoara
     Japão  → asanoha (folha de cânhamo)
     China  → greca (huiwen)
     Índia  → jali (treliça)
     Filipinas → banig (trançado)
   ========================================================= */
window.Bau = window.Bau || {};

Bau.cartas = (function () {
  // Campos do catálogo (vindos da API) entram como TEXTO: escapados para HTML (o quadro é montado
  // como string porque o corredor guarda trechos como receitas HTML; ver corredor.js).
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Escapar não torna uma URL segura: a arte só é aceita no formato real do catálogo
  // (/casa/img/cartas/<nome>.jpg|png|webp), sem esquemas (javascript:, data:, http:) nem "..".
  const caminho = v => (typeof v === 'string' && /^\/casa\/img\/cartas\/[a-z0-9][a-z0-9-]*\.(jpg|png|webp)$/.test(v) ? v : '');
  const NATIVO = { 'BRASIL': 'BRASIL', 'JAPÃO': '日本', 'CHINA': '中国', 'ÍNDIA': 'भारत', 'FILIPINAS': 'PILIPINAS' };

  function pais(l) {
    const p = l.local.split(',').pop().trim();
    return p === 'INTERIOR DO JAPÃO' ? 'JAPÃO' : p;
  }

  // padronagens tradicionais (desenhadas como <pattern> SVG)
  function padrao(l, uid) {
    const ala = l.ala;
    if (ala.includes('BRASIL')) {
      return `<pattern id="${uid}" width="28" height="28" patternUnits="userSpaceOnUse">
        <path d="M0 14 h7 v-7 h14 v14 h-7 v-7 M14 28 v-4 h-10 v-10 M28 14 h-3 v10 h-11" fill="none" stroke="currentColor" stroke-width="1.3"/></pattern>`;
    }
    if (ala.includes('JAPÃO')) {
      return `<pattern id="${uid}" width="30" height="52" patternUnits="userSpaceOnUse">
        <path d="M15 0 L15 17 M15 17 L0 26 M15 17 L30 26 M0 0 L15 17 L30 0 M0 26 L15 35 L30 26 M15 35 L15 52 M0 52 L15 35 L30 52 M0 26 L0 0 M30 26 L30 0 M0 52 L0 26 M30 52 L30 26" fill="none" stroke="currentColor" stroke-width=".9"/></pattern>`;
    }
    if (ala.includes('CHINA')) {
      return `<pattern id="${uid}" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M2 30 V2 H30 V24 H10 V10 H22 V18 H16" fill="none" stroke="currentColor" stroke-width="1.3"/></pattern>`;
    }
    if (ala.includes('FILIPINAS')) {
      return `<pattern id="${uid}" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M0 3 H8 M0 6 H8 M8 8 V16 M11 8 V16 M14 8 V16 M8 0 V8 M11 0 V8 M14 0 V8 M0 11 H8 M0 14 H8" fill="none" stroke="currentColor" stroke-width="1"/></pattern>`;
    }
    return `<pattern id="${uid}" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="11" cy="11" r="11" fill="none" stroke="currentColor" stroke-width="1"/>
      <circle cx="0" cy="0" r="11" fill="none" stroke="currentColor" stroke-width="1"/>
      <circle cx="22" cy="22" r="11" fill="none" stroke="currentColor" stroke-width="1"/>
      <circle cx="11" cy="11" r="2" fill="currentColor"/></pattern>`;
  }

  // número de série + "QR" de enfeite gerados a partir do id (sempre iguais)
  function hash(txt) {
    let h = 2166136261;
    for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function matriz(h) {
    let rects = '';
    let bits = h;
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const canto = (x < 2 && y < 2) || (x > 4 && y < 2) || (x < 2 && y > 4);
        if (canto || (bits & 1)) rects += `<rect x="${x * 3}" y="${y * 3}" width="3" height="3"/>`;
        bits = (bits >>> 1) | ((bits & 1) << 31);
        if (x === 3) bits = Math.imul(bits ^ y, 2654435761) >>> 0;
      }
    }
    return `<svg class="matriz" width="21" height="21" viewBox="0 0 21 21" fill="currentColor" aria-hidden="true">${rects}</svg>`;
  }

  let contador = 0;
  function html(l, opcoes) {
    const o = opcoes || {};
    const uid = 'pad-' + String(l.id).replace(/[^\w-]/g, '') + '-' + (contador++);
    const h = hash(l.id);
    const serie = h.toString(16).toUpperCase().slice(0, 4).padStart(4, '0');
    const p = pais(l);
    const nativo = NATIVO[p] || p;
    const intensidade = Math.max(0, Math.min(5, Math.round(Number(l.intensidade) || 0)));
    const dots = '●'.repeat(intensidade) + '○'.repeat(5 - intensidade);
    const imagem = (Bau.recurso || (c => c))(caminho(l.imagem));   // dentro da base do site (etapa 11)
    const coletada = o.coletada ? '<div class="abs carta-coletada">NO GRIMÓRIO</div>' : '';
    // Quadro da parede: miniatura de 320 px (≈1/6 dos pixels decodificados) em telas comuns; a
    // arte original só em telas de alta densidade. O livro e a mesa continuam com a arte original.
    const mini = /\.jpg$/.test(imagem) ? imagem.replace(/\.jpg$/, '-320.webp') : '';
    // Perfil leve (toque, etapa 14): só a miniatura, mesmo em telas de alta densidade (o srcset pediria a
    // original de 768 px para todos os quadros). A arte maior é pedida só para o quadro em foco
    // (corredor.js, arteDoQuadro), pelos atributos data-mini/data-grande.
    const leve = Bau.leve === true && mini;          // inclui a peça de exposição (nunca fica em foco)
    const fonte = leve ? ` src="${mini}" data-mini="${mini}" data-grande="${imagem}"`
      : ` src="${mini || imagem}"${mini ? ` srcset="${mini} 320w, ${imagem} 768w" sizes="220px"` : ''}`;
    const arte = imagem && (o.coletada || o.exposicao) ? `<img class="carta-arte-ilustrada"${fonte} alt="Carta ilustrada de ${esc(l.nome)}" loading="lazy" decoding="async">` : '';
    return `
      <div class="abs carta-detecta">◉ REGISTRO DETECTADO · ${esc(l.num)}</div>
      <div class="abs carta-cantos"><i></i><i></i><i></i><i></i></div>
      <div class="carta-in">
        <div class="carta-topo"><span>${o.exposicao ? 'EXPOSIÇÃO · EXTRA' : `REG. ${esc(l.num)}/${Bau.TOTAL_REGISTROS}`}</span><span class="carta-nativo">${esc(nativo)}</span></div>
        <div class="carta-janela">
          <svg class="abs carta-padrao" width="100%" height="100%" aria-hidden="true"><defs>${padrao(l, uid)}</defs><rect width="100%" height="100%" fill="url(#${uid})"/></svg>
          ${arte}
          ${arte ? '' : `<div class="abs carta-vidro"></div>
          <div class="abs carta-lacre">
            <svg class="abs lacre-anel" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 5"/></svg>
            <svg class="abs lacre-chave" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="15" r="6" fill="currentColor"/><path d="M16 18 L14 32 H26 L24 18Z" fill="currentColor"/></svg>
          </div>
          <div class="abs carta-lacrada">ARTE LACRADA · USE O QR</div>
          <div class="abs carta-scan"></div>`}
        </div>
        <div class="carta-nome">${esc(l.nome)}</div>
        <div class="carta-local">${esc(l.local)}</div>
        <div class="carta-rodape">
          <span class="carta-dots" aria-label="Intensidade ${intensidade} de 5">${dots}</span>
          <span class="carta-serie">LOTE 001 · ${serie}</span>
          ${matriz(h)}
        </div>
      </div>
      <div class="abs carta-holo"></div>
      ${coletada}`;
  }

  return { html };
})();
