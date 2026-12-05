import { QR_APRESENTACAO } from './qr-apresentacao.js';

// Pose planar aproximada: QR com largura 1, câmera pinhole sem calibração de lente.
// O referencial retornado é o do Three.js (câmera olha para -Z).
function solve(rows) {
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let row = col + 1; row < 8; row++) if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) pivot = row;
    if (Math.abs(rows[pivot][col]) < 1e-10) return null;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    const divisor = rows[col][col];
    for (let j = col; j < 9; j++) rows[col][j] /= divisor;
    for (let row = 0; row < 8; row++) {
      if (row === col) continue;
      const factor = rows[row][col];
      for (let j = col; j < 9; j++) rows[row][j] -= factor * rows[col][j];
    }
  }
  return rows.map(row => row[8]);
}
const norm = v => Math.hypot(...v);
const dot = (a, b) => a.reduce((s, n, i) => s + n * b[i], 0);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];

export function estimateQrPose(corners, width, height, fov = 60) {
  if (corners.length !== 4 || width <= 0 || height <= 0 || corners.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const focal = height / (2 * Math.tan(fov * Math.PI / 360));
  const plane = [[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]];
  const rows = [];
  plane.forEach(([x,y], i) => {
    const u = (corners[i].x - width/2) / focal, v = (corners[i].y - height/2) / focal;
    rows.push([x,y,1,0,0,0,-u*x,-u*y,u], [0,0,0,x,y,1,-v*x,-v*y,v]);
  });
  const h = solve(rows);
  if (!h) return null;
  let a = [h[0],h[3],h[6]], b = [h[1],h[4],h[7]];
  const na = norm(a), nb = norm(b);
  if (na < 1e-8 || nb < 1e-8 || Math.max(na,nb)/Math.min(na,nb) > 1.5 || Math.abs(dot(a,b)/(na*nb)) > .4) return null;
  const scale = 2/(na+nb);
  a = a.map(n => n/na);
  const ab = dot(a,b);
  b = b.map((n,i) => n-ab*a[i]);
  const lengthB = norm(b);
  b = b.map(n => n/lengthB);
  const c = cross(a,b), t = [h[2]*scale,h[5]*scale,scale];
  if (t[2] < .3 || t[2] > 100) return null;
  return [a[0],-a[1],-a[2],0, b[0],-b[1],-b[2],0,
          c[0],-c[1],-c[2],0, t[0],-t[1],-t[2],1];
}

// QR do baú: `<origem>/ra.html#bau=<código da conta>` (um por conta, gerado pelo servidor) ou o
// QR de teste `<origem>/ra.html#teste-leitura`. Os antigos QR fixos (site e /ra.html sem código)
// não são mais aceitos. O QR do modo de apresentação é um texto fixo (qr-apresentacao.js), comparado
// por igualdade exata. Devolve { tipo: 'conta', codigo } | { tipo: 'teste' } | { tipo: 'apresentacao' } | null.
export const QR_TESTE = 'teste-leitura';
// base: caminho do site (etapa 11; "/" no uso local, "/Bau-das-Lendas/" no GitHub Pages). O QR de teste
// e o da conta apontam para <origem><base>ra.html; o QR da apresentação é um marcador, sem endereço.
export function lerQrDoBau(value, origin, base = '/') {
  if (value === QR_APRESENTACAO) return { tipo: 'apresentacao' };
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.origin !== new URL(origin).origin || url.pathname !== `${base}ra.html` || url.search) return null;
  const hash = url.hash.replace(/^#/, '');
  if (hash === QR_TESTE) return { tipo: 'teste' };
  const conta = /^bau=([A-Za-z0-9_-]{16,64})$/.exec(hash);
  return conta ? { tipo: 'conta', codigo: conta[1] } : null;
}
