// Pictures drawn in code: boards, roof tiles, painted and carved words, and grime.
import * as THREE from 'three';

export const FONT = '"Noto Sans Thai", "Leelawadee UI", Thonburi, Tahoma, system-ui, sans-serif';

// ---------- pictures ----------
export const picture = (w, h, draw, colour = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
// boards side by side with grain, knots and rain stains; bump draws the same thing as heights
export const boards = (n, base, bump) => (g, w, h) => {
  for (let i = 0; i < n; i++) {
    const x = i * w / n, bw = w / n, k = 0.72 + 0.5 * rnd(i, 1);
    g.fillStyle = bump ? '#b0b0b0' : `rgb(${base.map(v => v * k | 0)})`; g.fillRect(x, 0, bw, h);
    for (let j = 0; j < 26; j++) { g.fillStyle = `rgba(${rnd(j, i) > 0.4 ? '0,0,0' : '255,225,190'},${0.05 + 0.13 * rnd(j, i + 9)})`; g.fillRect(x + rnd(j, i + 3) * bw, 0, 1 + rnd(j, i + 5) * 2.5, h); }
    if (n > 1) { g.fillStyle = '#050302'; g.fillRect(x, 0, 3, h); g.fillRect(x, h * rnd(i, 7), bw, 3); }
  }
  if (!bump) for (let j = 0; j < 14; j++) { g.fillStyle = `rgba(0,0,0,${0.06 + 0.14 * rnd(j, 21)})`; g.fillRect(rnd(j, 22) * w, 0, 6 + 34 * rnd(j, 23), h); }
};
// overlapping roof tiles: dark red clay with moss
export const tiles = bump => (g, w, h) => {
  const nx = 8, ny = 8, tw = w / nx, th = h / ny;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const px = x * tw, py = y * th, k = 0.6 + 0.6 * rnd(x + y * 13, 2), moss = rnd(x + y * 7, 4) > 0.8, c = moss ? [52, 50, 30] : [128, 30, 22];
    const l = g.createLinearGradient(0, py, 0, py + th);
    l.addColorStop(0, bump ? '#303030' : `rgb(${c.map(v => v * k * 0.45 | 0)})`); l.addColorStop(1, bump ? '#e8e8e8' : `rgb(${c.map(v => v * k | 0)})`);
    g.fillStyle = l; g.fillRect(px, py, tw, th);
    g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(px, py, 2.5, th); g.fillRect(px, py + th - 2.5, tw, 2.5);
  }
};
// our own mark: a tall forest tree under a moon, in a ring
export function mark(g, x, y, r, colour) {
  g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = colour;
  g.lineWidth = r * 0.1; g.beginPath(); g.arc(0, 0, r * 0.94, 0, 7); g.stroke();
  g.lineWidth = r * 0.03; g.beginPath(); g.arc(0, 0, r * 0.8, 0, 7); g.stroke();
  g.fillRect(-r * 0.05, -r * 0.1, r * 0.1, r * 0.72);
  for (const [a, b, s] of [[0, -0.28, 0.27], [-0.25, -0.08, 0.2], [0.25, -0.08, 0.2], [-0.13, 0.12, 0.16], [0.15, 0.13, 0.16]]) { g.beginPath(); g.ellipse(a * r, b * r, s * r, s * r * 0.7, 0, 0, 7); g.fill(); }
  g.fillRect(-r * 0.5, r * 0.56, r, r * 0.05);
  g.restore();
}
export function emblem(g, x, y, r) { // a square standing on its corner inside a ring, in one line, as it is cut into the real stone
  g.save(); g.translate(x, y); g.lineWidth = r * 0.15; g.lineJoin = 'miter'; const R = r * 0.92, gap = 0.13, e = Math.asin(gap);
  g.beginPath(); g.arc(0, 0, R, Math.PI / 2 + e, Math.PI / 2 - e + Math.PI * 2); g.lineTo(R * gap, r * 0.3); g.lineTo(r * 0.55, -r * 0.18); g.lineTo(0, -r * 0.7); g.lineTo(-r * 0.55, -r * 0.18); g.lineTo(-R * gap, r * 0.3); g.closePath(); g.stroke(); g.restore();
}
export function onArc(g, text, x, y, r, middle, way, spread = 1) { // letters round a ring; way: 1 runs clockwise with their heads outwards, -1 the other way with their heads inwards
  const list = [...text], w = list.map(t => g.measureText(t).width * spread / r); let a = middle - way * w.reduce((s, v) => s + v, 0) / 2;
  list.forEach((t, i) => { a += way * w[i] / 2; g.save(); g.translate(x + r * Math.cos(a), y + r * Math.sin(a)); g.rotate(a + way * Math.PI / 2); g.fillText(t, 0, 0); g.restore(); a += way * w[i] / 2; });
}
export function words(g, text, x, y, size, max, colour, weight = 700) { // cut into the board: a dark edge below and to the right
  g.font = `${weight} ${size}px ${FONT}`; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillText(text, x + size * 0.05, y + size * 0.06, max);
  g.fillStyle = colour; g.fillText(text, x, y, max);
}
export const grime = (g, w, h, n = 30) => { for (let i = 0; i < n; i++) { const l = g.createLinearGradient(0, 0, 0, h * (0.3 + 0.7 * rnd(i, 31))); l.addColorStop(0, `rgba(6,8,4,${0.15 + 0.35 * rnd(i, 32)})`); l.addColorStop(1, 'rgba(6,8,4,0)'); g.fillStyle = l; g.fillRect(rnd(i, 33) * w, 0, 4 + 26 * rnd(i, 34), h); } };
