// The ghost: a long-haired woman in old Thai dress, her face in the dark. Four looks, sculpted in code; js/dread.js places them on the road,
// js/tv.js puts one on the television, and design/ghost.html shows them side by side.
import * as THREE from 'three';
import { cone, dist, melt, trace } from './melt.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
let seed = 1; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
const n3 = (x, y, z) => (Math.sin(x * 1.7 + y * 2.3 + 1) * Math.sin(y * 1.9 - z * 2.1 + 2) + Math.sin(z * 3.1 + x * 2.7) * Math.sin(y * 4.3 + 0.5) * 0.6) / 1.6;

// ---------- the four designs: joints in metres, she looks towards +z ----------
export const NAMES = ['A ตามล่า', 'B ก้มหน้า', 'C รำค้าง', 'D ลอยมา'];
const arm = (s, el, wr, tip, curl) => ({ s, el, wr, tip, curl });
const DESIGNS = [
  { wrap: 'kraben', head: [0, 1.555, 0.035], nod: 0.16, tilt: 0.05, eyes: 1, hair: { long: 0.62, blow: 0.1, veil: 0.35, n: 340 },
    arms: [arm(-1, [-0.27, 1.1, -0.02], [-0.35, 0.88, 0.1], [-0.4, 0.72, 0.17], 0.5), arm(1, [0.27, 1.1, 0], [0.32, 0.87, 0.12], [0.35, 0.71, 0.2], 0.5)],
    legs: [[-0.085, 0.49, 0.0, -0.075, 0.13, -0.17], [0.08, 0.53, 0.16, 0.065, 0.1, 0.17]], stream: 1 },
  { wrap: 'skirt', head: [0.0, 1.5, 0.085], nod: 0.62, tilt: 0.1, eyes: 0.45, hair: { long: 0.95, blow: 0.02, veil: 1, n: 380 },
    arms: [arm(-1, [-0.21, 1.07, 0.0], [-0.205, 0.77, 0.05], [-0.195, 0.53, 0.075], 0.08), arm(1, [0.21, 1.07, 0.0], [0.205, 0.77, 0.05], [0.195, 0.53, 0.075], 0.08)],
    legs: [[-0.06, 0.5, 0, -0.06, 0.08, 0], [0.06, 0.5, 0, 0.06, 0.08, 0.0]], stream: 0.15 },
  { wrap: 'kraben', head: [-0.045, 1.545, 0.03], nod: 0.1, tilt: 0.52, eyes: 1, hair: { long: 0.72, blow: 0.03, veil: 0.5, n: 320 },
    arms: [arm(-1, [-0.4, 1.27, 0.05], [-0.49, 1.52, 0.12], [-0.66, 1.6, 0.13], -0.75), arm(1, [0.32, 1.12, 0.06], [0.45, 0.95, 0.2], [0.62, 0.99, 0.25], -0.75)],
    legs: [[-0.15, 0.53, 0.12, -0.1, 0.1, 0.0], [0.14, 0.52, 0.12, 0.13, 0.08, 0.06]], stream: 0.3 },
  { wrap: 'skirt', head: [0.0, 1.55, 0.06], nod: 0.26, tilt: -0.12, eyes: 1, hair: { long: 0.75, blow: 0.3, veil: 0.3, n: 360 },
    arms: [arm(-1, [-0.25, 1.13, 0.08], [-0.27, 0.96, 0.28], [-0.27, 0.82, 0.42], 0.35), arm(1, [0.25, 1.12, 0.05], [0.28, 0.93, 0.23], [0.3, 0.79, 0.35], 0.35)],
    legs: null, stream: 1.5, up: 0.22 },
];

// ---------- cloth in shreds ----------
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const TONES = 4;
export const ghostCloth = () => paint(1024, 1024, (sheet, W) => { sheet.fillStyle = '#fff'; sheet.fillRect(768, 0, 256, W); [1, 2, 3].forEach(k => {
  const g = { createImageData: (w, h) => sheet.createImageData(w, h), putImageData: im => sheet.putImageData(im, (k - 1) * 256, 0) }, w = 256, h = 1024;
  seed = 77 * k; const im = g.createImageData(w, h), cut = Array.from({ length: 9 }, () => [R(0, 1), R(0.012, 0.05), R(0.35, 0.8)]), end = Array.from({ length: 17 }, () => R(0.72, 1)), holes = Array.from({ length: 12 }, () => [R(), R(0.35, 0.95), R(0.02, 0.07)]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, i = (y * w + x) * 4, wob = 0.02 * Math.sin(v * 23 + k) + 0.008 * Math.sin(v * 91), e = u * 16, a = Math.floor(e), top = end[a] + (end[a + 1] - end[a]) * (e - a) + 0.012 * Math.sin(u * 160);
    let on = v < top && u > 0.03 + 0.05 * v * Math.abs(Math.sin(v * 31)) + 0.01 * Math.sin(v * 140) && u < 0.97 - 0.05 * v * Math.abs(Math.sin(v * 27 + 1)) - 0.01 * Math.sin(v * 120);
    for (const [c, r, from] of cut) if (v > from && Math.abs(u - c - wob) < r * (v - from) / (1 - from) * 1.6) on = false;
    for (const [hx, hy, r] of holes) if (Math.hypot(u - hx + 0.01 * Math.sin(v * 200), (v - hy) * 2.2) < r * (0.75 + 0.25 * Math.sin(u * 90 + v * 70))) on = false;
    const thread = 0.94 + 0.06 * Math.sin(x * 1.9) * Math.sin(y * 1.7), dirt = clamp(0.92 - 0.55 * v + 0.22 * n3(u * 5, v * 9, k)), band = v > 0.035 && v < 0.085 ? 0.55 + 0.25 * Math.sin(u * 80) * Math.sin(v * 380) : 1;
    im.data.set([176 * thread * dirt * band, 170 * thread * dirt * band, 152 * thread * dirt * band, on ? 255 : 0], i);
  }
  g.putImageData(im, 0, 0);
}); });

// ---------- shapes ----------
class Soup { constructor() { this.p = []; this.u = []; this.i = []; }
  grid(rows, cols, f, uv) { const o = this.p.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { this.p.push(...f(j / rows, i / cols)); this.u.push(i / cols, 1 - j / rows); if (j && i) { const a = o + j * (cols + 1) + i, b = a - cols - 1; this.i.push(b - 1, a - 1, b, b, a - 1, a); } } }
  into(all, color, cell = 3, loose = 0) { // cell: which part of the picture; loose: how far the end of it drifts
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setIndex(this.i); g.computeVertexNormals();
    all.push({ pos: this.p, nor: g.attributes.normal.array, index: this.i, color, uv: this.u.map((v, i) => i % 2 ? v : (cell + (cell === 3 ? 0.5 : 0.01 + 0.98 * v)) / TONES), loose: this.p.reduce((l, _, i) => { if (i % 3 === 0) l.push(loose * (1 - this.u[i / 3 * 2 + 1]) ** 1.6); return l; }, []) }); } }
const X = V(1, 0, 0), t1 = V(), t2 = V(), t3 = V();
function tube(soup, pts, ra, rb, rows, sides = 5, flat = 1) {
  const c = new THREE.CatmullRomCurve3(pts), q = c.getPoints(rows);
  soup.grid(rows, sides, (v, u) => { const j = Math.round(v * rows), a = q[j]; t1.subVectors(q[Math.min(rows, j + 1)], q[Math.max(0, j - 1)]).normalize(); t2.crossVectors(t1, Math.abs(t1.x) > 0.9 ? V(0, 0, 1) : X).normalize(); t3.crossVectors(t1, t2); const r = ra + (rb - ra) * v ** 1.4, w = -u * Math.PI * 2; return [a.x + (t2.x * Math.cos(w) * flat + t3.x * Math.sin(w)) * r, a.y + (t2.y * Math.cos(w) * flat + t3.y * Math.sin(w)) * r, a.z + (t2.z * Math.cos(w) * flat + t3.z * Math.sin(w)) * r]; });
}
function rag(all, rows, k, pts, side, wide, fold = 0.012) { // a strip of cloth along a path; side = the direction of its width
  const s = new Soup(), c = new THREE.CatmullRomCurve3(pts), q = c.getPoints(rows), a = R(0, 6), n = V();
  s.grid(rows, Math.round(rows / 4), (v, u) => { const p = q[Math.round(v * rows)], w = (u - 0.5) * (wide[0] + (wide[1] - wide[0]) * v); n.subVectors(q[Math.min(rows, Math.round(v * rows) + 1)], q[Math.max(0, Math.round(v * rows) - 1)]).cross(side).normalize(); const f = fold * (0.4 + v) * (Math.sin(u * 15 + a + v * 3) + 0.5 * Math.sin(u * 31 + v * 5)) + 0.02 * v * Math.sin(v * 9 + a); return [p.x + side.x * w + n.x * f, p.y + side.y * w + n.y * f, p.z + side.z * w + n.z * f]; });
  s.into(all, [1, 1, 1], k % 3, 1);
}

function join(all) { // the parts as one geometry
  const total = all.reduce((n, p) => n + p.pos.length / 3, 0), out = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3), color: new Float32Array(total * 3), uv: new Float32Array(total * 2), aLoose: new Float32Array(total) }, joined = new Uint32Array(all.reduce((n, p) => n + p.index.length, 0)); let v = 0, n0 = 0;
  for (const p of all) {
    const count = p.pos.length / 3; out.position.set(p.pos, v * 3); out.normal.set(p.nor, v * 3); out.uv.set(p.uv, v * 2); out.aLoose.set(p.loose, v);
    if (p.color.length > 3) out.color.set(p.color, v * 3); else for (let i = 0; i < count; i++) out.color.set(p.color, (v + i) * 3);
    for (let i = 0; i < p.index.length; i++) joined[n0 + i] = p.index[i] + v; n0 += p.index.length; v += count;
  }
  const done = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(out)) done.setAttribute(name, new THREE.BufferAttribute(a, a.length / total)); done.setIndex(new THREE.BufferAttribute(joined, 1));
  return done;
}

// ---------- the sculptor ----------
export function ghostShape(which, { cell, locks: share, thick, rows, sides, cloth }) { // one geometry, and where the eyes are
  const D = DESIGNS[which], all = [];
  seed = 4242; const SKIN = 0, CLOTH = 1, WRAP = 2, HAIR = 3, FACE = 4, L = [[], [], [], [], []], add = (k, a, b, ra, rb) => L[k].push(cone(a, b, ra, rb));
  const H = V(...D.head), turn = new THREE.Euler(D.nod, 0, D.tilt, 'ZXY'), at = (x, y, z) => V(x, y, z).applyEuler(turn).add(H), A = v => [v.x, v.y, v.z];
  // body (depth is squeezed below, so these are as seen from the front)
  const torso = [cone([0, 1.31, 0], [0, 1.17, 0], 0.112, 0.105), cone([0, 1.17, 0], [0, 1.03, 0], 0.103, 0.088), cone([0, 1.03, 0], [0, 0.93, 0], 0.09, 0.128)];
  for (const s of [-1, 1]) { torso.push(cone([s * 0.03, 1.385, -0.012], [s * 0.15, 1.355, -0.01], 0.042, 0.047)); torso.push(cone([s * 0.05, 1.245, 0.06], [s * 0.052, 1.235, 0.07], 0.052, 0.045)); }
  add(SKIN, [0, 1.37, -0.01], A(at(0, -0.07, -0.02)), 0.046, 0.041);
  for (const s of [-1, 1]) add(SKIN, [s * 0.035, 1.375, 0.045], [s * 0.15, 1.39, 0.01], 0.009, 0.01); // collar bones
  for (const a of D.arms) { add(SKIN, [a.s * 0.162, 1.35, -0.01], a.el, 0.043, 0.031); add(SKIN, a.el, a.wr, 0.032, 0.019); }
  // head: the face is there, but almost no light comes back from it
  add(FACE, A(at(0, 0.02, -0.015)), A(at(0, 0.025, 0.012)), 0.088, 0.084); add(FACE, A(at(0, -0.035, 0.03)), A(at(0, -0.085, 0.048)), 0.06, 0.026); add(FACE, A(at(0, 0.005, 0.088)), A(at(0, -0.03, 0.106)), 0.007, 0.011);
  for (const s of [-1, 1]) { add(FACE, A(at(s * 0.012, 0.024, 0.09)), A(at(s * 0.05, 0.022, 0.074)), 0.011, 0.012); add(FACE, A(at(s * 0.043, -0.022, 0.07)), A(at(s * 0.05, -0.02, 0.055)), 0.017, 0.018); }
  add(HAIR, A(at(0, 0.045, -0.03)), A(at(0, 0.03, -0.045)), 0.099, 0.1); add(HAIR, A(at(0, 0.0, -0.055)), [D.head[0] * 0.6, 1.2, -0.115], 0.088, 0.075);
  if (D.hair.veil > 0.9) { add(HAIR, A(at(0, 0.07, 0.03)), A(at(0, -0.03, 0.075)), 0.055, 0.045); add(HAIR, A(at(0, -0.03, 0.085)), [0, 1.1, 0.14], 0.05, 0.05); add(HAIR, [0, 1.1, 0.14], [0.01, 0.72, 0.145], 0.05, 0.012); for (const s of [-1, 1]) { add(HAIR, [s * 0.05, 1.42, 0.1], [s * 0.085, 1.05, 0.11], 0.045, 0.032); add(HAIR, [s * 0.085, 1.05, 0.11], [s * 0.075, 0.66, 0.12], 0.032, 0.006); }; }
  // the cloth round the hips
  const kraben = D.wrap === 'kraben';
  if (kraben) for (const [kx, ky, kz] of D.legs) { const s = Math.sign(kx); add(WRAP, [s * 0.045, 0.93, 0], [s * 0.095 + kx * 0.15, 0.74, kz * 0.55], 0.115, 0.122); add(WRAP, [s * 0.095 + kx * 0.15, 0.74, kz * 0.55], [kx, ky - 0.05, kz], 0.122, 0.098); add(WRAP, [kx, ky - 0.05, kz], [kx, ky - 0.13, kz - 0.01], 0.098, 0.08); }
  else { add(WRAP, [0, 0.95, 0], [0, 0.6, 0.005], 0.13, 0.135); add(WRAP, [0, 0.6, 0.005], [0, 0.1, -0.02], 0.135, D.legs ? 0.165 : 0.215); }
  add(WRAP, [-0.02, 1.0, 0], [0.02, 1.0, 0], 0.108, 0.108);
  if (D.legs) for (const [kx, ky, kz, ax, ay, az] of D.legs) { add(SKIN, [kx, ky, kz], [ax, ay, az], 0.05, 0.028); add(SKIN, [ax, ay - 0.02, az - 0.01], [ax * 1.15, ay - 0.055, az + 0.13], 0.029, 0.018); }
  const every = (l, x, y, z, k) => { let d = 9; for (const c of l) d = melt(d, dist(c, x, y, z), k); return d; };
  const parts = (x, y, z, o) => {
    const zz = z * 1.32, body = every(torso, x, y, zz, 0.05) * 0.86;
    // breast cloth and sash: over her left shoulder, under the right arm
    const slope = y - 0.72 * x, top = 1.33 - slope, low = y - 1.105 - 0.16 * x - 0.012 * Math.sin(x * 60 + z * 40), f = (0.0065 * Math.sin(slope * 150 + 1.3 * Math.sin(x * 13 + y * 6) + z * 10) + 0.003 * Math.sin(slope * 290 + x * 25)) * smooth(1.05, 1.15, y);
    o[CLOTH] = Math.max(body - 0.016 - f, -top * 0.8, -low * 0.9);
    o[SKIN] = melt(body, every(L[SKIN], x, y, z, 0.025), 0.03);
    // folds: they start at the knot and open out, as gathered cloth does
    let w = every(L[WRAP], x, y, kraben ? z * 1.08 : z * 1.22, kraben ? 0.035 : 0.05) * 0.88; const ay = 0.99 - y;
    if (kraben) { const fan = Math.atan2(Math.abs(x) + 0.02, ay + 0.05), r = Math.hypot(x, ay); const side = Math.atan2(z, Math.abs(x)); w += smooth(0.02, 0.2, r) * (0.0085 * Math.sin(fan * 26 + 1.2 * Math.sin(r * 9 + z * 6) + side * 5 + (x > 0 ? 0.8 : 0)) + 0.0045 * Math.sin(fan * 57 + r * 16 + side * 9)); w = Math.max(w, 0.365 + 0.02 * Math.sin(x * 70 + z * 30) - y); }
    else { const a = Math.atan2(z, x); w += (0.004 + 0.022 * ay) * Math.sin(a * 11 + Math.sin(ay * 5) * 0.9) * 0.8 + 0.006 * ay * Math.sin(a * 27 + ay * 9); w = Math.max(w, 0.1 + 0.06 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 13) + (D.legs ? 0 : 0.1) - y); }
    o[WRAP] = Math.max(w, y - 1.03 - 0.008 * Math.sin(x * 40));
    const ha = Math.atan2(z - D.head[2], x - D.head[0]); o[HAIR] = every(L[HAIR], x, y, z, 0.05) + 0.004 * Math.sin(ha * 34 + y * 9); o[FACE] = every(L[FACE], x, y, z, 0.018);
    for (const s of [-1, 1]) { eye.copy(eyes[s < 0 ? 0 : 1]); o[FACE] = Math.max(o[FACE], 0.0165 - Math.hypot(x - eye.x, y - eye.y, z - eye.z)); } // sockets
    return o;
  };
  const eyes = [-1, 1].map(s => at(s * 0.032, 0.002, 0.093)), eye = V(), o = [0, 0, 0, 0, 0], field = (x, y, z) => { parts(x, y, z, o); return Math.min(o[0], o[1], o[2], o[3], o[4]); };
  const { pos, index } = trace(field, [-0.6, -0.0, -0.32], [0.6, 1.72, 0.42], cell), col = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]; parts(x, y, z, o); let k = 0; for (let j = 1; j < 5; j++) if (o[j] < o[k]) k = j;
    const spots = clamp(0.8 + 0.4 * n3(x * 9, y * 8, z * 9) + 0.16 * n3(x * 34, y * 29, z * 31), 0.25, 1.1), mud = 0.3 + 0.7 * smooth(0.12, 0.95, y);
    const edge = 1.33 - (y - 0.72 * x), hem2 = edge > 0.008 && edge < 0.036 ? 0.4 + 0.25 * Math.sin((x + y) * 330) : 1; const c = k === CLOTH ? [0.47, 0.455, 0.40].map(v => v * spots * hem2 * (0.75 + 0.35 * Math.sin((y - 0.72 * x) * 150 + 1.3 * Math.sin(x * 13 + y * 6) + z * 10))) : k === WRAP ? [0.43, 0.415, 0.36].map(v => v * spots * mud * (y > 0.975 ? 0.5 : 1)) : k === HAIR ? [0.004, 0.004, 0.005] : k === FACE ? [0.022, 0.021, 0.02] : [0.135, 0.131, 0.116].map(v => v * (0.72 + 0.32 * spots) * (y > 1.36 ? 0.55 : 1) * (y < 0.4 ? 0.45 : 1));
    col.set(c, i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); const many = pos.length / 3;
  all.push({ pos, nor: g.attributes.normal.array, index, color: col, uv: new Float32Array(many * 2).fill((3.5) / TONES), loose: new Float32Array(many) });

  // hands: long thin fingers; a negative curl bends them back, as a dancer's are
  const skin = new Soup(), nails = new Soup();
  for (const a of D.arms) {
    const w = V(...a.wr), dir = V(...a.tip).sub(w), len = dir.length(); dir.normalize(); const across = Math.abs(dir.y) > 0.6 ? V(0.45 * -a.s, 0, 1).normalize() : V(0, 0.25, 1).normalize(); across.addScaledVector(dir, -across.dot(dir)).normalize(); const palm = V().crossVectors(across, dir).normalize().multiplyScalar(a.s);
    if (Math.abs(dir.y) < 0.6) palm.set(0, a.curl < 0 ? -1 : 1, 0); const curl = a.curl, k = w.clone().addScaledVector(dir, len * 0.4); tube(skin, [w.clone().lerp(V(...a.el), 0.3), w.clone().lerp(V(...a.el), 0.08), w.clone().lerp(k, 0.5), k, k.clone().addScaledVector(dir, 0.014)], 0.0185, 0.017, 20, 10, 1.25);
    for (let f = 0; f < 5; f++) { const o2 = (f - 1.6) / 2.4, thumb = f === 4, L2 = len * (thumb ? 0.45 : [0.62, 0.72, 0.7, 0.58][f]), base = (thumb ? w.clone().lerp(k, 0.35) : k.clone()).addScaledVector(across, thumb ? 0.02 : o2 * 0.03 - 0.004), d = dir.clone().addScaledVector(across, thumb ? 0.75 : o2 * (curl < 0 ? 0.42 : 0.2)).normalize(), q = [base.clone().addScaledVector(d, -0.012)]; let p = base; for (let j = 0; j < 4; j++) { q.push(p); d.addScaledVector(palm, curl * (thumb ? 0.2 : 0.42) * (0.8 + 0.12 * f)).normalize(); p = p.clone().addScaledVector(d, L2 * [0.42, 0.33, 0.25, 0.1][j]); } q.push(p);
      tube(skin, q, 0.0098, 0.0052, 18, 7); const e = q[q.length - 1]; tube(nails, [q[q.length - 2], e, e.clone().addScaledVector(d, curl < 0 ? 0.075 : 0.028).addScaledVector(palm, curl * 0.02)], 0.0056, 0.0012, 8, 5); }
  }
  skin.into(all, [0.125, 0.122, 0.108]); nails.into(all, [0.008, 0.006, 0.005]);

  // hair, lock by lock
  const locks = new Soup(), { long, blow, veil } = D.hair, n = Math.round(D.hair.n * share), full = thick;
  for (let i = 0; i < n; i++) {
    const az = R(0, Math.PI * 2), fx = Math.sin(az), fz = Math.cos(az), front = fz > 0.45; if (front && R() > veil) { if (Math.abs(fx) < 0.62) continue; }
    const r = R(0.1, 0.113), len = long * R(0.55, 1.12), s1 = R(0, 6), s2 = R(0, 6), wild = R() < 0.25 ? 2 : 1, q = [at(fx * 0.02 + R(-0.01, 0.01), 0.142 + R(-0.004, 0.006), -0.012 + fz * 0.03), at(fx * r * 0.72, 0.105, fz * r * 0.74 - 0.01), at(fx * r * (front ? 0.96 : 1.02), 0.03, fz * r * (front ? 1.02 : 1.1) - 0.012)], from = q[2].clone(), out = front ? 0.35 : 1, steps = 7;
    for (let j = 1; j <= steps; j++) { const v = j / steps, y = from.y - len * v * (1 - blow * 0.55 * v), over = smooth(1.46, 1.3, y), g1 = 0.022 * wild * v, px = from.x + fx * (0.03 + 0.07 * out) * over + fx * blow * v * (front ? 0.3 : 0.75 + 0.55 * Math.sin(s1)) * wild + g1 * Math.sin(v * 8 + s1) + 0.45 * blow * v * Math.sin(v * 5.5 + s2), pz = from.z + (fz > 0 ? 0.075 * over * (0.4 + fz) : -0.05 * over) - blow * v * v * 0.35 * (front ? 0.3 : 1) + g1 * Math.sin(v * 9 + s2);
      q.push(V(px, y + blow * v * (0.55 * Math.sin(v * 6 + s1) + (blow > 0.2 ? 0.5 * v * Math.sin(s2) : 0)), pz)); }
    tube(locks, q, R(0.0055, 0.0105) * full, 0.0008, rows, sides, 1.5);
  }
  locks.into(all, [0.004, 0.004, 0.005], 3, 0.8);

  // loose cloth
  const S = D.stream, down = V(0, -1, 0);
  rag(all, cloth, 0, [V(0.13, 1.4, 0.03), V(0.165, 1.4, -0.06), V(0.2, 1.22, -0.13), V(0.23 + 0.1 * S, 0.92, -0.16 - 0.06 * S), V(0.25 + 0.24 * S, 0.62 + 0.04 * S, -0.18 - 0.12 * S), V(0.24 + 0.4 * S, 0.36 + 0.15 * S, -0.16 - 0.2 * S)], V(0.75, 0.05, 0.6).normalize(), [0.15, 0.28]);
  rag(all, cloth, 1, [V(0.0, 1.0, 0.1), V(-0.005, 0.93, 0.15), V(-0.015 - 0.02 * S, 0.76, 0.18), V(-0.03 - 0.08 * S, 0.55, 0.2 - 0.02 * S), V(-0.04 - 0.19 * S, 0.34 + 0.02 * S, 0.17)], V(1, 0.1, 0).normalize(), [0.085, 0.15], 0.007);
  for (let i = 0; i < (kraben ? 5 : 9); i++) { const a = kraben ? R(2.6, 6.8) : i / 9 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), y = kraben ? R(0.46, 0.56) : D.legs ? 0.24 : 0.36, r0 = kraben ? 0.15 : 0.17, d = 0.3 + 0.12 * S; rag(all, cloth, i, [V(c * (r0 - 0.075), y + 0.09, s * (r0 - 0.075) * 0.8), V(c * (r0 + 0.02), y - d * 0.4, s * (r0 + 0.01) * 0.85 - 0.03 * S), V(c * (r0 + 0.03 + 0.09 * S), y - d * (0.85 - 0.1 * S), s * r0 - 0.1 * S), V(c * (r0 + 0.02 + 0.2 * S), y - d * (1.15 - 0.2 * S), s * r0 - 0.2 * S)], V(-s, 0, c), [0.13, 0.17], 0.01); }

  // one chain across the breast, and a band on the arm
  const beads = [], gold = [0.13, 0.09, 0.035], ray = (x, y) => { let z = 0.32; for (let i = 0; i < 40; i++) { parts(x, y, z, o); const d = Math.min(o[0], o[1], o[2]); if (d < 0.002) break; z -= d * 0.8; } return z; };
  for (let i = 0; i <= 44; i++) { const v = i / 44, x = 0.105 - 0.225 * v, y = 1.385 - 0.4 * v - 0.02 * Math.sin(v * Math.PI); beads.push([x, y, ray(x, y) + 0.003, i === 14 ? 0.015 : i % 4 ? 0.0042 : 0.0065]); }
  const chain = new Soup(); for (const [i, [x, y, z, r]] of beads.entries()) chain.grid(4, 6, (v, u) => { const a = -u * Math.PI * 2, b = v * Math.PI; return [x + r * Math.sin(b) * Math.cos(a), y + r * (i === 14 ? 1.35 : 1) * Math.cos(b), z + r * 0.6 * Math.sin(b) * Math.sin(a)]; }); chain.into(all, gold);
  for (const a of D.arms) { const p = V(a.s * 0.162, 1.35, -0.01), e = V(...a.el), m = p.clone().lerp(e, 0.55), d = e.clone().sub(p).setLength(0.015), b = new Soup(); tube(b, [m.clone().sub(d), m, m.clone().add(d)], 0.0425, 0.041, 4, 18); b.into(all, gold); }

  return { geometry: join(all), eyes: eyes.map(e => e.add(V(0, 0, 0.012).applyEuler(turn))), glow: D.eyes, up: D.up || 0 };
}

// She sits hunched beside the road, no higher than a hare: knees drawn up, hands on the ground, hair down to it. Only for the glimpse at km 22 (js/rabbit.js).
export function crouchShape({ cell, locks: share, thick, rows, sides, cloth }) {
  seed = 919; const all = [], SKIN = 0, CLOTH = 1, HAIR = 2, FACE = 3, L = [[], [], [], []], add = (k, a, b, ra, rb) => L[k].push(cone(a, b, ra, rb));
  add(CLOTH, [0, 0.16, -0.2], [0, 0.36, -0.18], 0.155, 0.14); add(CLOTH, [0, 0.36, -0.18], [0, 0.49, -0.03], 0.135, 0.1);
  add(HAIR, [0, 0.5, 0.1], [0, 0.49, 0.06], 0.1, 0.105); add(HAIR, [0, 0.48, 0.03], [0, 0.3, -0.16], 0.1, 0.1); add(FACE, [0, 0.475, 0.135], [0, 0.4, 0.175], 0.082, 0.032);
  for (const s of [-1, 1]) {
    add(CLOTH, [s * 0.05, 0.47, -0.04], [s * 0.16, 0.45, 0], 0.07, 0.055); add(CLOTH, [s * 0.1, 0.13, -0.14], [s * 0.14, 0.27, 0.15], 0.12, 0.08); add(CLOTH, [s * 0.14, 0.26, 0.14], [s * 0.13, 0.1, 0.13], 0.08, 0.1); // back, and the skirt over the thighs
    add(SKIN, [s * 0.14, 0.27, 0.165], [s * 0.14, 0.07, 0.2], 0.053, 0.032); add(SKIN, [s * 0.14, 0.05, 0.19], [s * 0.15, 0.022, 0.32], 0.034, 0.02); // shins and feet
    add(SKIN, [s * 0.17, 0.43, 0], [s * 0.27, 0.25, 0.1], 0.04, 0.029); add(SKIN, [s * 0.27, 0.25, 0.1], [s * 0.27, 0.05, 0.33], 0.029, 0.018); add(SKIN, [s * 0.29, 0.045, 0.33], [s * 0.275, 0.022, 0.39], 0.021, 0.024); // arms
  }
  const o = [0, 0, 0, 0], parts = (x, y, z) => { for (let k = 0; k < 4; k++) { let d = 9; for (const c of L[k]) d = melt(d, dist(c, x, y, z), k === CLOTH ? 0.06 : 0.025); o[k] = d; } o[CLOTH] += 0.007 * Math.sin(x * 60 + y * 22 + 2 * Math.sin(z * 14)) + 0.004 * Math.sin(y * 90 - z * 40); return Math.min(o[0], o[1], o[2], o[3]); };
  const { pos, index } = trace(parts, [-0.44, -0.01, -0.42], [0.44, 0.66, 0.46], cell * 0.85), col = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]; parts(x, y, z); let k = 0; for (let j = 1; j < 4; j++) if (o[j] < o[k]) k = j; const spots = clamp(0.8 + 0.4 * n3(x * 13, y * 12, z * 13) + 0.16 * n3(x * 34, y * 29, z * 31), 0.25, 1.1);
    col.set(k === CLOTH ? [0.17, 0.165, 0.148].map(v => v * spots * (0.35 + 0.65 * smooth(0, 0.35, y))) : k === HAIR ? [0.004, 0.004, 0.005] : k === FACE ? [0.03, 0.029, 0.027] : [0.105, 0.102, 0.09].map(v => v * (0.5 + 0.5 * spots) * (0.45 + 0.55 * smooth(0.02, 0.3, y))), i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); const many = pos.length / 3;
  all.push({ pos, nor: g.attributes.normal.array, index, color: col, uv: new Float32Array(many * 2).fill(3.5 / TONES), loose: new Float32Array(many) });
  const fingers = new Soup(); for (const s of [-1, 1]) for (let f = 0; f < 5; f++) { const a = (f - 2) * 0.3 - s * 0.12, x = s * 0.275 + (f - 2) * 0.011, l = [0.075, 0.095, 0.105, 0.095, 0.07][f]; tube(fingers, [V(x, 0.025, 0.385), V(x + Math.sin(a) * l * 0.45, 0.042, 0.39 + Math.cos(a) * l * 0.45), V(x + Math.sin(a) * l, 0.008, 0.39 + Math.cos(a) * l)], 0.0095, 0.004, 8, 6); } fingers.into(all, [0.075, 0.073, 0.064]);
  const locks = new Soup(), n = Math.round(420 * share);
  for (let i = 0; i < n; i++) {
    const az = R(0, Math.PI * 2), fx = Math.sin(az), fz = Math.cos(az); if (fz > 0.5 && Math.abs(fx) < 0.6 && R() > 0.3) continue; // the face shows between them
    const e = R(0.9, 1.25), end = R(0.01, 0.16), a = R(0, 6), k = R(0.01, 0.03);
    tube(locks, [V(fx * 0.015, 0.607, 0.08 + fz * 0.02), V(fx * 0.075, 0.585, 0.09 + fz * 0.075), V(fx * 0.112, 0.49, 0.085 + fz * 0.112), V(fx * 0.15 * e + k * Math.sin(a), 0.33, 0.06 + fz * 0.16 * e), V(fx * 0.19 * e + k * Math.sin(a + 2), 0.17 + end * 0.5, 0.05 + fz * 0.2 * e), V(fx * 0.23 * e + k * Math.sin(a + 4), end, 0.05 + fz * 0.25 * e)], R(0.0055, 0.0105) * thick, 0.0008, rows, sides, 1.5);
  }
  locks.into(all, [0.004, 0.004, 0.005], 3, 0.35);
  for (let i = 0; i < 5; i++) { const a = 2.4 + i * 0.95, c = Math.cos(a), s = Math.sin(a); rag(all, cloth, i, [V(c * 0.12, 0.2, -0.16 - Math.abs(s) * 0.05), V(c * 0.2, 0.1, -0.17 + s * 0.14), V(c * 0.27, 0.02, -0.17 + s * 0.2), V(c * 0.36, 0.008, -0.17 + s * 0.27)], V(-s, 0, c), [0.14, 0.19], 0.008); }
  return { geometry: join(all), eyes: V(0, 0.45, 0.25) };
}

// How finely they are made; thick: how much stouter the locks of hair are, so that they still show from afar. On a phone they are lighter; from the road nobody is nearer than eight metres.
export const FINE = { cell: 0.0098, locks: 1, thick: 1, rows: 30, sides: 4, cloth: 56 }, ROAD = { cell: 0.0118, locks: 0.8, thick: 1.7, rows: 18, sides: 4, cloth: 32 }, PHONE = { cell: 0.0145, locks: 0.55, thick: 2.1, rows: 13, sides: 3, cloth: 24 };
