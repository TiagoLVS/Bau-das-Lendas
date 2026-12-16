// Gera os recursos estáticos pré-renderizados do jardim (public/casa/img/jardim/*.webp)
// a partir do mesmo desenho determinístico de public/casa/js/jardim.js.
// Mantém o traço à mão, as proporções, a perspectiva e o recorte aberto da porta.
// Uso: node scripts/gerar-jardim-estatico.mjs
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const OUT = 'public/casa/img/jardim'
const OUT_TEX = 'public/casa/img/texturas'
mkdirSync(OUT, { recursive: true })
mkdirSync(OUT_TEX, { recursive: true })

const geradorNoNavegador = () => {
  const TINTA = '#efe6d2', BREU = '#0b0a09'
  let semente = 11
  function rnd() { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646 }
  const r = (a, b) => a + rnd() * (b - a)
  const q = n => Math.round(n)
  const lim = (v, a, b) => Math.max(a, Math.min(b, v))

  const INICIO = -5600
  function caminhoX(prof) {
    const t = lim((prof - INICIO) / (-2500 - INICIO), 0, 1)
    const s = t * t * (3 - 2 * t)
    return 720 - 1100 * (1 - s)
  }

  function seg(x1, y1, x2, y2, a) {
    a = a == null ? 3 : a
    const ex = x2 - x1, ey = y2 - y1, L = Math.hypot(ex, ey) || 1
    const o = r(1, Math.min(12, L * 0.06)) / L
    const ax = x1 - ex * o + r(-a, a) * 0.4, ay = y1 - ey * o + r(-a, a) * 0.4
    const bx = x2 + ex * o + r(-a, a) * 0.4, by = y2 + ey * o + r(-a, a) * 0.4
    const nx = -ey / L, ny = ex / L, b = r(-a, a)
    return `M${q(ax)} ${q(ay)}Q${q((ax + bx) / 2 + nx * b)} ${q((ay + by) / 2 + ny * b)} ${q(bx)} ${q(by)}`
  }
  function arcoPts(cx, cy, rx, ry, a0, a1, n) {
    const p = []
    for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]) }
    return p
  }
  function Camada() {
    const c = { f: '', a: '', b: '', h: '', extra: '' }
    c.linha = function (x1, y1, x2, y2, a) { c.a += seg(x1, y1, x2, y2, a); c.b += seg(x1, y1, x2, y2, a); return c }
    c.fina = function (x1, y1, x2, y2, a) { c.b += seg(x1, y1, x2, y2, a); return c }
    c.hach = function (x1, y1, x2, y2, a) { c.h += seg(x1, y1, x2, y2, a == null ? 1.5 : a); return c }
    c.poli = function (pts, fechar, a, so) {
      for (let i = 0; i < pts.length - 1; i++) (so === 'fina' ? c.fina : c.linha)(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], a)
      if (fechar) (so === 'fina' ? c.fina : c.linha)(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1], a)
      return c
    }
    c.ret = function (x, y, w, h, a) { return c.poli([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, a) }
    c.encher = function (pts) { c.f += 'M' + pts.map(p => q(p[0]) + ' ' + q(p[1])).join('L') + 'Z'; return c }
    c.svg = function (lw) {
      lw = lw || 5
      return (c.f ? `<path d="${c.f}" fill="${BREU}"/>` : '') +
        `<g fill="none" stroke="${TINTA}" stroke-linecap="round" stroke-linejoin="round">` +
        (c.h ? `<path d="${c.h}" stroke-width="${lw * 0.4}" stroke-opacity=".5"/>` : '') +
        (c.b ? `<path d="${c.b}" stroke-width="${lw * 0.45}" stroke-opacity=".6"/>` : '') +
        (c.a ? `<path d="${c.a}" stroke-width="${lw}"/>` : '') +
        '</g>' + c.extra
    }
    return c
  }

  // ---- 1. CHÃO (3 faixas de profundidade, 2000 px cada; largura 7000 px -> 1750x500 px)
  function gerarChao() {
    semente = 11
    const CH = { x0: -2780, w: 7000, prof0: -1000, prof1: -7000, esc: 2.5 }
    const cw = q(CH.w / CH.esc), chh = q((CH.prof0 - CH.prof1) / CH.esc)
    const cv = document.createElement('canvas')
    cv.width = cw; cv.height = chh
    const g = cv.getContext('2d')
    const X = x => (x - CH.x0) / CH.esc
    const Y = prof => (CH.prof0 - prof) / CH.esc
    g.fillStyle = BREU; g.fillRect(0, 0, cw, chh)
    g.lineCap = 'round'

    for (let i = 0; i < 5000; i++) {
      const prof = r(CH.prof1, CH.prof0 - 60)
      const cx = caminhoX(prof)
      let dx = r(-3200, 3200)
      if (rnd() < 0.45) dx = (rnd() < 0.5 ? -1 : 1) * r(250, 700)
      const x = cx + dx
      if (Math.abs(dx) < 240) continue
      const px = X(x), py = Y(prof)
      g.strokeStyle = `rgba(239,230,210,${r(0.07, 0.3).toFixed(2)})`
      g.lineWidth = r(0.8, 1.6)
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + r(-3, 3), py + r(-6, -2), px + r(-4, 4), py - r(6, 16)); g.stroke()
    }
    g.strokeStyle = 'rgba(239,230,210,.5)'; g.lineWidth = 1.6
    ;[-245, 245].forEach(lado => {
      for (let prof = CH.prof1; prof < -1180; prof += r(40, 90)) {
        const p2 = prof + r(30, 70)
        g.beginPath(); g.moveTo(X(caminhoX(prof) + lado + r(-12, 12)), Y(prof)); g.lineTo(X(caminhoX(p2) + lado + r(-12, 12)), Y(p2)); g.stroke()
      }
    })
    for (let prof = CH.prof1 + 60; prof < -1220; prof += r(95, 130)) {
      const n = rnd() < 0.5 ? 2 : 3
      for (let j = 0; j < n; j++) {
        const cx = caminhoX(prof) + (j - (n - 1) / 2) * r(130, 160) + r(-20, 20)
        const raio = r(45, 66), lados = 9
        g.beginPath()
        for (let s = 0; s <= lados; s++) {
          const t = (s / lados) * Math.PI * 2 + r(-0.2, 0.2), rr = raio * (s === lados ? 1 : r(0.6, 1.1))
          const px = X(cx + Math.cos(t) * rr * 1.25), py = Y(prof + Math.sin(t) * rr * 0.8)
          if (s === 0) g.moveTo(px, py); else g.lineTo(px, py)
        }
        g.fillStyle = '#16130f'; g.fill()
        g.strokeStyle = `rgba(239,230,210,${r(0.55, 0.85).toFixed(2)})`; g.lineWidth = r(1.4, 2.2); g.stroke()
        if (rnd() < 0.4) {
          g.lineWidth = 1; g.beginPath(); g.moveTo(X(cx - 20), Y(prof)); g.lineTo(X(cx + r(-5, 5)), Y(prof + 10)); g.lineTo(X(cx + 18), Y(prof - 6)); g.stroke()
        }
      }
    }
    g.strokeStyle = 'rgba(239,230,210,.6)'; g.lineWidth = 1.6
    for (let prof = -1000; prof > -1230; prof -= 38) {
      g.beginPath(); g.moveTo(X(170 + r(-8, 8)), Y(prof)); g.lineTo(X(1270 + r(-8, 8)), Y(prof + r(-3, 3))); g.stroke()
    }
    g.lineWidth = 2.4; g.strokeRect(X(170), Y(-1000), 1100 / CH.esc, 230 / CH.esc)
    for (let i = 0; i < 22; i++) {
      const t = i / 21
      const prof = -1500 - t * 2600, x = 260 - t * 1900 + (i % 2 ? 46 : -46)
      const px = X(x), py = Y(prof)
      g.save(); g.translate(px, py); g.rotate((i % 2 ? 0.25 : -0.25) - 0.5)
      g.strokeStyle = 'rgba(239,230,210,.6)'; g.lineWidth = 1.3
      g.beginPath(); g.ellipse(0, 0, 9, 17, 0, 0, Math.PI * 2); g.stroke()
      for (let d = 0; d < 5; d++) { g.beginPath(); g.arc(-8 + d * 4, 21 + Math.abs(d - 2) * -1.5, 2.2 - d * 0.15, 0, Math.PI * 2); g.stroke() }
      g.restore()
    }
    for (let i = 0; i < 70; i++) {
      const prof = r(CH.prof1, -1300), x = caminhoX(prof) + r(-1600, 1600)
      g.save(); g.translate(X(x), Y(prof)); g.rotate(r(0, 6.28))
      g.strokeStyle = `rgba(239,230,210,${r(0.15, 0.4).toFixed(2)})`; g.lineWidth = 1
      g.beginPath(); g.ellipse(0, 0, r(3, 6), r(1.5, 3), 0, 0, Math.PI * 2); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke()
      g.restore()
    }
    // Exporta 3 faixas: 0=casa (-1000..-3000, y=0..800), 1=meio (-3000..-5000, y=800..1600), 2=portao (-5000..-7000, y=1600..2400)
    const faixas = []
    for (let k = 0; k < 3; k++) {
      const f = document.createElement('canvas')
      f.width = 1750; f.height = 500
      f.getContext('2d').drawImage(cv, 0, k * 800, cw, 800, 0, 0, 1750, 500)
      faixas.push({ nome: `chao-${k}.webp`, data: f.toDataURL('image/webp', 0.84), w: 1750, h: 500 })
    }
    return faixas
  }

  // ---- 2. FACHADA ESTÁTICA (9 pedaços em 3x3; janelas acesas/Loira ficam num SVG minúsculo por cima)
  function janela(c, x, y, w, h, o) {
    o = o || {}
    if (o.persianas !== false) {
      const pw = w * 0.42
      ;[[x - pw - 14, 0], [x + w + 14, 1]].forEach((p, i) => {
        if (o.semPersiana === i) return
        const torta = o.torta === i ? 40 : 0
        const px = p[0], pts = [[px, y + torta * 0.3], [px + pw, y], [px + pw, y + h], [px + torta * 0.5, y + h + torta]]
        c.encher(pts).poli(pts, true, 2)
        for (let k = y + 30; k < y + h - 20; k += 34) c.hach(px + 10 + torta * 0.2, k + torta * 0.2, px + pw - 10, k, 1)
      })
    }
    const caixa = o.arco
      ? [[x, y + h]].concat([[x, y + w / 2]], arcoPts(x + w / 2, y + w / 2, w / 2, w / 2, Math.PI, Math.PI * 2, 10), [[x + w, y + h]])
      : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
    c.encher(caixa)
    if (o.acesa) {
      // Consome exatamente os mesmos r() da janela original para manter a semente alinhada
      r(-6, 0)
    }
    c.poli(caixa, true, 2.5)
    c.linha(x - 26, y + h + 8, x + w + 26, y + h + 8, 2).linha(x - 20, y + h + 26, x + w + 20, y + h + 26, 2)
    if (!o.arco) c.linha(x - 20, y - 18, x + w + 20, y - 18, 2)
    const cruz = new Camada()
    cruz.linha(x + w / 2, y + (o.arco ? 10 : 0), x + w / 2, y + h, 1.5).linha(x, y + h * 0.48, x + w, y + h * 0.48, 1.5)
    if (o.quebrada) {
      const cx = x + w * 0.3, cy = y + h * 0.3
      for (let k = 0; k < 6; k++) { const t = r(0, 6.28); cruz.fina(cx, cy, cx + Math.cos(t) * r(30, 80), cy + Math.sin(t) * r(30, 80), 3) }
    }
    // Janelas acesas desenham a cruz por cima da chama no SVG animado; as apagadas vão aqui.
    if (!o.acesa) c.extra += `<g>${cruz.svg(5)}</g>`
  }
  function hera(c, x, y, alt, dir) {
    let px = x, py = y
    for (let i = 0; i < alt / 50; i++) {
      const nx = px + r(-26, 26) + dir * 6, ny = py - r(40, 60)
      c.fina(px, py, nx, ny, 4)
      if (rnd() < 0.7) {
        const lx = nx + (rnd() < 0.5 ? -1 : 1) * r(16, 30), ly = ny + r(-10, 10)
        c.poli([[nx, ny], [lx, ly - 12], [lx + (lx > nx ? 14 : -14), ly], [lx, ly + 12]], true, 1, 'fina')
      }
      px = nx; py = ny
    }
  }
  function fachadaSvg() {
    semente = 31
    const W = 3600, H = 3300
    const ch = new Camada(), te = new Camada(), to = new Camada(), pa = new Camada(), ja = new Camada(), fr = new Camada()
    ch.encher([[2690, 640], [2870, 640], [2870, 1100], [2690, 1100]]).ret(2690, 640, 180, 460, 2).ret(2670, 610, 220, 40, 2)
    for (let y = 680; y < 1000; y += 44) ch.hach(2700, y, 2860, y, 1)

    const tl = [[130, 1380], [1800, 470], [3470, 1380]]
    te.encher(tl).poli(tl, true, 3).linha(150, 1410, 3450, 1410, 3)
    for (let y = 560; y < 1370; y += 64) {
      const t = (y - 470) / 910, x0 = 1800 - t * 1670 + 20, x1 = 1800 + t * 1670 - 20
      te.fina(x0, y, x1, y, 2)
      for (let x = x0 + r(0, 50); x < x1 - 20; x += r(48, 70)) te.hach(x, y, x + r(-4, 4), y + 54, 1)
    }
    te.encher(arcoPts(1800, 1080, 140, 140, 0, Math.PI * 2, 24))
    te.poli(arcoPts(1800, 1080, 140, 140, 0, Math.PI * 2, 18), true, 2).poli(arcoPts(1800, 1080, 160, 160, 0, Math.PI * 2, 18), true, 3)

    const torre = [[40, 900], [540, 900], [540, 3300], [40, 3300]]
    to.encher(torre).poli(torre, true, 3)
    const cone = [[0, 930], [290, 70], [580, 930]]
    to.encher(cone).poli(cone, true, 3)
    for (let y = 160; y < 920; y += 52) { const t = (y - 70) / 860; to.hach(290 - t * 290 + 14, y, 290 + t * 290 - 14, y, 1.5) }
    to.linha(290, 70, 290, -10, 1).linha(250, 20, 330, 20, 1).poli([[290, -10], [270, 10], [310, 10]], true, 1)
    for (let y = 980; y < 3280; y += 62) for (let x = 60; x < 520; x += r(70, 140)) to.hach(x, y, x + r(30, 90), y, 1.5)
    janela(to, 200, 1250, 180, 380, { arco: true, acesa: 0.9, persianas: false })
    janela(to, 200, 2280, 180, 380, { arco: true, persianas: false, quebrada: true })
    hera(to, 520, 3300, 1500, -1)
    hera(to, 70, 3300, 900, 1)

    const parede = [[300, 1380], [3300, 1380], [3300, 3300], [300, 3300]]
    pa.encher(parede).poli(parede, true, 3)
    for (let y = 1450; y < 3290; y += 64) {
      if (y > 2120 && y < 2190) continue
      let x = 310 + r(0, 60)
      while (x < 3260) { const L = r(240, 700); pa.hach(x, y + r(-2, 2), Math.min(3290, x + L), y + r(-3, 3), 2); x += L + r(20, 120) }
    }
    for (let x = 340; x < 3280; x += r(26, 40)) pa.hach(x, 1420, x - 60, 1560, 1)
    pa.linha(300, 2140, 3300, 2140, 3).linha(300, 2172, 3300, 2172, 3)
    pa.linha(300, 3260, 3300, 3260, 2)
    ;[[820, 1500], [3050, 2300], [1350, 2700]].forEach(p => {
      let x = p[0], y = p[1]
      for (let k = 0; k < 6; k++) { const nx = x + r(-30, 30), ny = y + r(30, 60); pa.fina(x, y, nx, ny, 2); x = nx; y = ny }
    })
    hera(pa, 330, 3300, 1300, 1)
    hera(pa, 3270, 3300, 1100, -1)

    janela(ja, 520, 2420, 280, 480, { acesa: 0.85, torta: 0 })
    janela(ja, 1000, 2420, 280, 480, { quebrada: true, semPersiana: 1 })
    janela(ja, 2320, 2420, 280, 480, { semPersiana: 0 })
    janela(ja, 2800, 2420, 280, 480, { acesa: 0.7, torta: 1 })
    janela(ja, 540, 1600, 220, 380, {})
    janela(ja, 1110, 1600, 220, 380, { quebrada: true })
    janela(ja, 1690, 1600, 220, 380, { acesa: 0.95, persianas: false })
    janela(ja, 2270, 1600, 220, 380, { torta: 0 })
    janela(ja, 2840, 1600, 220, 380, { acesa: 0.75 })

    const portaArco = arcoPts(1800, 2740, 290, 290, Math.PI, Math.PI * 2, 14)
    fr.poli([[1510, 3300], [1510, 2740]].concat(portaArco.slice(1, -1), [[2090, 2740], [2090, 3300]]), false, 2)
    fr.poli(arcoPts(1800, 2740, 330, 330, Math.PI, Math.PI * 2, 14), false, 2)
    fr.linha(1470, 2740, 1470, 3300, 2).linha(2130, 2740, 2130, 3300, 2)
    fr.ret(1770, 2398, 60, 52, 1)

    const recorte = `M0 0H${W}V${H}H0Z M1540 ${H}V2740A260 260 0 0 1 2060 2740V${H}Z`
    const desenho = ch.svg(6) + te.svg(6) + pa.svg(6) + to.svg(6) + ja.svg(6) + fr.svg(6)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><clipPath id="c"><path clip-rule="evenodd" d="${recorte}"/></clipPath><g clip-path="url(#c)">${desenho}</g></svg>`
  }

  // ---- 3. ÁRVORES E LUA
  function arvoreSvg(w, h, balanco) {
    const c = new Camada()
    const galho = (x, y, ang, comp, larg, nivel) => {
      const ex = x + Math.cos(ang) * comp, ey = y + Math.sin(ang) * comp
      const nx = -Math.sin(ang) * larg / 2, ny = Math.cos(ang) * larg / 2
      const quad = [[x + nx, y + ny], [ex + nx * 0.6, ey + ny * 0.6], [ex - nx * 0.6, ey - ny * 0.6], [x - nx, y - ny]]
      c.encher(quad)
      if (larg > 14) { c.linha(quad[0][0], quad[0][1], quad[1][0], quad[1][1], 4); c.linha(quad[3][0], quad[3][1], quad[2][0], quad[2][1], 4) }
      else c.linha(x, y, ex, ey, 4)
      if (nivel <= 0) return
      const n = nivel > 3 ? 2 : 2 + q(r(0, 1))
      for (let k = 0; k < n; k++) galho(ex, ey, ang + r(-0.7, 0.7) + (k - (n - 1) / 2) * 0.5, comp * r(0.6, 0.78), larg * 0.62, nivel - 1)
    }
    const tr = [[w / 2 - 70, h], [w / 2 - 34, h * 0.55], [w / 2 + 30, h * 0.55], [w / 2 + 80, h]]
    c.encher(tr).poli(tr, false, 4)
    for (let y = h * 0.6; y < h - 10; y += 26) c.hach(w / 2 - 30 + r(-10, 10), y, w / 2 + r(0, 30), y + r(10, 30), 2)
    galho(w / 2, h * 0.56, -Math.PI / 2 - 0.35, h * 0.25, 60, 5)
    galho(w / 2, h * 0.58, -Math.PI / 2 + 0.45, h * 0.24, 54, 5)
    if (balanco) galho(w / 2 - 10, h * 0.62, Math.PI + 0.12, w * 0.4, 46, 0)
    for (let k = 0; k < 3; k++) {
      const x = r(w * 0.2, w * 0.8), y = r(h * 0.15, h * 0.4)
      c.encher([[x - 20, y], [x, y - 22], [x + 24, y - 10], [x + 26, y + 8], [x - 10, y + 10]]).poli([[x - 20, y], [x, y - 22], [x + 24, y - 10], [x + 26, y + 8], [x - 10, y + 10]], true, 1)
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible">${c.svg(5)}</svg>`
  }
  function luaSvg() {
    semente = 91
    const lu = new Camada()
    lu.extra = `<circle cx="1300" cy="1300" r="1100" fill="#f4ecd8"/>`
    const lua = new Camada()
    lua.poli(arcoPts(1300, 1300, 1100, 1100, 0, Math.PI * 2, 30), true, 8)
    ;[[900, 900, 180], [1600, 1000, 120], [1200, 1700, 220], [1750, 1600, 90], [700, 1500, 110]].forEach(k => {
      lua.poli(arcoPts(k[0], k[1], k[2], k[2] * 0.85, 0, Math.PI * 2, 12), true, 10)
    })
    for (let k = 0; k < 40; k++) { const x = r(500, 2100), y = r(500, 2100); if (Math.hypot(x - 1300, y - 1300) < 1000) lua.hach(x, y, x + r(30, 90), y + r(-20, 20), 6) }
    const svgLua = lu.extra + lua.svg(26).replace(new RegExp(TINTA, 'g'), BREU)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="2600" height="2600" viewBox="0 0 2600 2600">${svgLua}</svg>`
  }

  async function rasterizarSvg(svgStr, sx, sy, sw, sh, outW, outH, qlt = 0.86) {
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr)
    await img.decode()
    const cv = document.createElement('canvas')
    cv.width = outW; cv.height = outH
    cv.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH)
    return cv.toDataURL('image/webp', qlt)
  }

  return (async () => {
    const saida = []
    // Chão
    for (const f of gerarChao()) saida.push(f)

    // Fachada 3x3
    const fSvg = fachadaSvg()
    for (let li = 0; li < 3; li++) for (let co = 0; co < 3; co++) {
      // Centro inferior (porta) com resolução mais alta (900x825); demais em 600x550
      const esc = (li === 2 && co === 1) ? 0.75 : 0.5
      const outW = Math.round(1200 * esc), outH = Math.round(1100 * esc)
      const data = await rasterizarSvg(fSvg, co * 1200, li * 1100, 1200, 1100, outW, outH, 0.88)
      saida.push({ nome: `fachada-${li}-${co}.webp`, data, w: outW, h: outH })
    }

    // Vegetação (mesma sequência de semente = 77)
    semente = 77
    saida.push({ nome: 'arvore-esq.webp', data: await rasterizarSvg(arvoreSvg(1500, 2200, false), 0, 0, 1500, 2200, 750, 1100, 0.85), w: 750, h: 1100 })
    saida.push({ nome: 'arvore-dir.webp', data: await rasterizarSvg(arvoreSvg(1500, 2100, false), 0, 0, 1500, 2100, 750, 1050, 0.85), w: 750, h: 1050 })
    for (let k = 0; k < 4; k++) {
      saida.push({ nome: `mata-e-${k}.webp`, data: await rasterizarSvg(arvoreSvg(1100, 1700, false), 0, 0, 1100, 1700, 440, 680, 0.82), w: 440, h: 680 })
      saida.push({ nome: `mata-d-${k}.webp`, data: await rasterizarSvg(arvoreSvg(1100, 1700, false), 0, 0, 1100, 1700, 440, 680, 0.82), w: 440, h: 680 })
    }

    // Lua
    saida.push({ nome: 'lua.webp', data: await rasterizarSvg(luaSvg(), 0, 0, 2600, 2600, 780, 780, 0.86), w: 780, h: 780 })

    return saida
  })()
}

const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage()
  const arquivos = await page.evaluate(geradorNoNavegador)
  let totalBytes = 0
  for (const a of arquivos) {
    const buf = Buffer.from(a.data.split(',')[1], 'base64')
    totalBytes += buf.length
    writeFileSync(join(OUT, a.nome), buf)
    console.log(`${a.nome}: ${a.w}x${a.h} · ${(buf.length / 1024).toFixed(1)} kB`)
  }
  console.log(`Total jardim (${arquivos.length} arquivos em ${OUT}/): ${(totalBytes / 1024).toFixed(1)} kB`)

  // Gera também as texturas do corredor a partir de public/casa/js/texturas.js
  await page.addScriptTag({ content: readFileSync('public/casa/js/texturas.js', 'utf8') })
  const texArquivos = await page.evaluate(() => {
    const P = window.Bau.texturas.procedural
    const lista = []
    const conv = (nome, cv, qlt) => lista.push({ nome, w: cv.width, h: cv.height, data: cv.toDataURL('image/webp', qlt) })
    conv('chao.webp', P.chao('canvas'), 0.84)
    conv('lambri.webp', P.lambri('canvas'), 0.86)
    for (const z of ['saguao', 'brasil', 'japao', 'china', 'india', 'filipinas']) {
      conv(`estampa-${z}.webp`, P.estampa(z, 'canvas'), 0.85)
    }
    return lista
  })
  let totalTex = 0
  for (const t of texArquivos) {
    const buf = Buffer.from(t.data.split(',')[1], 'base64')
    totalTex += buf.length
    writeFileSync(join(OUT_TEX, t.nome), buf)
    console.log(`${t.nome}: ${t.w}x${t.h} · ${(buf.length / 1024).toFixed(1)} kB`)
  }
  console.log(`Total texturas (${texArquivos.length} arquivos em ${OUT_TEX}/): ${(totalTex / 1024).toFixed(1)} kB`)
} finally {
  await browser.close()
}
