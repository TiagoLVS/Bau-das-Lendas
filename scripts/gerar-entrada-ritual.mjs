// Gera as camadas estáticas da entrada: pentagrama gasto no piso e sangue antigo nas paredes,
// alinhados à perspectiva das imagens de public/entrada/ (mesma câmera da cena original).
//   node scripts/gerar-entrada-ritual.mjs   → public/entrada/ritual-paisagem.svg e ritual-retrato.svg
// Determinístico (gerador pseudoaleatório com semente fixa): regenerar produz os mesmos arquivos.
// Câmera estimada a partir das próprias imagens (linhas das paredes e dos trilhos do piso):
//   paisagem 1920×1080: horizonte y≈530, centro x=960, distância focal ≈1150 px;
//   retrato 860×1864: horizonte y≈934, centro x=430, distância focal ≈1985 px (mesmo campo vertical).
// Unidades no chão = altura da câmera. Paredes laterais em X = ±2,9 (só visíveis na paisagem).
// Traços desenhados como polígonos no plano do chão/parede e projetados: a espessura também segue a
// perspectiva. Desgaste por falhas e variação de opacidade, sem filtros SVG (custo zero ao repintar).
import { writeFileSync } from 'node:fs'

const COR = '#4d1a18'          // vermelho escuro dessaturado (tinta antiga)
const SANGUE = '#3a1110', SANGUE_SECO = '#260a0a'

function semente(s) {
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const f1 = n => Math.round(n * 10) / 10
const caminho = pts => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L') + 'Z'

function camera({ cx, y0, f }) {
  return {
    chao: (X, Z) => [cx + f * X / Z, y0 + f / Z],                       // ponto do piso (altura 0)
    parede: (X, Z, Y) => [cx + f * X / Z, y0 + f * (1 - Y) / Z],         // ponto numa parede vertical em X
  }
}

// Fita (traço com largura real) entre dois pontos do chão, em pedaços com falhas.
function fitaGasta(rnd, cam, [ax, az], [bx, bz], largura, pecas) {
  const dx = bx - ax, dz = bz - az, comp = Math.hypot(dx, dz), nx = -dz / comp * largura / 2, nz = dx / comp * largura / 2
  const saida = []
  for (let i = 0; i < pecas; i++) {
    if (rnd() < 0.07) continue                                    // falha
    const t0 = i / pecas + (rnd() < 0.4 ? rnd() * 0.05 : 0), t1 = (i + 1) / pecas - (rnd() < 0.3 ? rnd() * 0.08 : 0)
    const p = t => [ax + dx * t, az + dz * t]
    const [x0, z0] = p(t0), [x1, z1] = p(t1), e = 0.6 + rnd() * 0.5          // espessura irregular
    saida.push({ d: caminho([cam.chao(x0 + nx * e, z0 + nz * e), cam.chao(x1 + nx * e, z1 + nz * e), cam.chao(x1 - nx * e, z1 - nz * e), cam.chao(x0 - nx * e, z0 - nz * e)]), o: 0.45 + rnd() * 0.5 })
  }
  return saida
}
function anelGasto(rnd, cam, cz, raio, largura, pecas) {
  const saida = []
  for (let i = 0; i < pecas; i++) {
    if (rnd() < 0.08) continue
    const a0 = (i + (rnd() < 0.35 ? rnd() * 0.3 : 0)) / pecas * Math.PI * 2, a1 = (i + 1 - (rnd() < 0.3 ? rnd() * 0.4 : 0)) / pecas * Math.PI * 2
    const pts = [], passos = 4
    for (let k = 0; k <= passos; k++) { const a = a0 + (a1 - a0) * k / passos; pts.push(cam.chao(Math.cos(a) * (raio + largura / 2), cz + Math.sin(a) * (raio + largura / 2))) }
    for (let k = passos; k >= 0; k--) { const a = a0 + (a1 - a0) * k / passos; pts.push(cam.chao(Math.cos(a) * (raio - largura / 2), cz + Math.sin(a) * (raio - largura / 2))) }
    saida.push({ d: caminho(pts), o: 0.4 + rnd() * 0.55 })
  }
  return saida
}
function pentagrama(rnd, cam, cz, raio) {
  const pecas = [...anelGasto(rnd, cam, cz, raio, 0.035, 22), ...anelGasto(rnd, cam, cz, raio * 0.86, 0.02, 18)]
  // Uma ponta voltada para quem olha (para baixo na tela), como marca ritual invertida.
  const v = [0, 1, 2, 3, 4].map(k => { const a = Math.PI / 2 + k * 2 * Math.PI / 5; return [Math.cos(a) * raio * 0.86, cz - Math.sin(a) * raio * 0.86] })
  for (let k = 0; k < 5; k++) pecas.push(...fitaGasta(rnd, cam, v[k], v[(k + 2) % 5], 0.03, 5))
  return pecas
}

// Mancha irregular + escorridos, desenhados no plano da parede (X fixo) e projetados.
function mancha(rnd, cam, X, Z, Y, raio, escorridos) {
  const saida = [], lados = 14
  const borda = []
  for (let i = 0; i < lados; i++) {
    const a = i / lados * Math.PI * 2, r = raio * (0.55 + rnd() * 0.6)
    borda.push(cam.parede(X, Z + Math.cos(a) * r, Y + Math.sin(a) * r * 1.1))
  }
  saida.push({ d: caminho(borda), cor: SANGUE, o: 0.55 + rnd() * 0.15 })
  for (let i = 0; i < escorridos; i++) {
    const z = Z + (rnd() - 0.5) * raio * 1.2, comp = 0.18 + rnd() * 0.55, larg = 0.012 + rnd() * 0.016
    const topo = Y - raio * 0.3, fim = topo - comp
    const pts = [cam.parede(X, z - larg, topo), cam.parede(X, z + larg, topo), cam.parede(X, z + larg * 0.55, fim), cam.parede(X, z - larg * 0.55, fim)]
    saida.push({ d: caminho(pts), cor: SANGUE, o: 0.5 + rnd() * 0.2 })
    // Gota seca no fim do escorrido.
    const gota = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; gota.push(cam.parede(X, z + Math.cos(a) * larg * 1.1, fim + Math.sin(a) * larg * 1.3)) }
    saida.push({ d: caminho(gota), cor: SANGUE_SECO, o: 0.6 })
  }
  for (let i = 0; i < 6; i++) {                                     // respingos pequenos em volta
    const a = rnd() * Math.PI * 2, d = raio * (1.2 + rnd() * 1.4), r = 0.006 + rnd() * 0.014
    const gota = []; for (let k = 0; k < 7; k++) { const b = k / 7 * Math.PI * 2; gota.push(cam.parede(X, Z + Math.cos(a) * d + Math.cos(b) * r, Y + Math.sin(a) * d + Math.sin(b) * r)) }
    saida.push({ d: caminho(gota), cor: SANGUE, o: 0.4 + rnd() * 0.3 })
  }
  return saida
}

function svg(largura, altura, pecasChao, pecasParede) {
  const p = (x, cor) => `<path d="${x.d}" fill="${cor || x.cor}" fill-opacity="${x.o.toFixed(2)}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} ${altura}" preserveAspectRatio="none">
<!-- Gerado por scripts/gerar-entrada-ritual.mjs: pentagrama no piso e sangue antigo nas paredes. Decorativo. -->
<g opacity=".55">${pecasChao.map(x => p(x, COR)).join('')}</g>
<g opacity=".7">${pecasParede.map(x => p(x)).join('')}</g>
</svg>
`
}

export function gerar() {
  // Paisagem: pentagrama no primeiro plano (parte sai pela borda de baixo); sangue nas duas paredes,
  // longe das lanternas (parede esquerda em Z≈5,2–5,7 e espelhada).
  const rndP = semente(1931), camP = camera({ cx: 960, y0: 530, f: 1150 })
  const chaoP = pentagrama(rndP, camP, 2.25, 0.82)
  const paredeP = [
    ...mancha(rndP, camP, -2.9, 4.75, 1.9, 0.13, 3), ...mancha(rndP, camP, -2.9, 6.3, 0.8, 0.08, 2),
    ...mancha(rndP, camP, 2.9, 4.95, 1.75, 0.15, 2), ...mancha(rndP, camP, 2.9, 6.05, 1.1, 0.07, 1),
  ]
  // Retrato: as paredes laterais ficam fora do quadro; as marcas vão na parede do fundo, ao lado do portal.
  const rndR = semente(1931), camR = camera({ cx: 430, y0: 934, f: 1985 })
  const chaoR = pentagrama(rndR, camR, 2.55, 0.62)
  const fundo = (X, Y, raio, esc) => mancha(rndR, { parede: (_x, z, y) => camR.parede(z, 8.8, y) }, 0, X, Y, raio, esc)
  const paredeR = [...fundo(-1.72, 1.15, 0.06, 2), ...fundo(1.74, 0.85, 0.05, 1)]
  return {
    'public/entrada/ritual-paisagem.svg': svg(1920, 1080, chaoP, paredeP),
    'public/entrada/ritual-retrato.svg': svg(860, 1864, chaoR, paredeR),
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  for (const [arquivo, conteudo] of Object.entries(gerar())) { writeFileSync(arquivo, conteudo); console.log(`${arquivo}: ${(Buffer.byteLength(conteudo) / 1024).toFixed(1)} kB`) }
}
