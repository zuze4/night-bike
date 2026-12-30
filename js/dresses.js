// The Thai dresses offered at the shrine, on a rail (js/clues.js): each with a pleated shawl over one shoulder, a wrapped bodice, a gold belt, and a long silk skirt with folds down its front and a gold border at its foot. One hanger is empty.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { smooth } from './config.js';
import { picture } from './paint.js';
import { get } from './sculpted.js';

// ---------- config (metres; the rail runs along x, the dresses face +z) ----------
export const RACK = { long: 3.1, high: 1.72, step: 0.5 };
const SILK = [ // skirt and bodice, shawl
  ['#7a0f1c', '#b8791f'], ['#0d5038', '#a83250'], ['#8a1f4a', '#1f6b5c'], ['#a8660f', '#7a1220'], ['#2c2070', '#c08a28'],
];
const TALL = { bust: 0.21, waist: 0.47, hem: 1.52 };            // metres below the rail
const COLS = 6, W = 320, ROWS = [640, 256];                     // the picture: a column for each dress and one for plain things; the skirt and bodice above, the shawl below
const GOLD = '#c79b45', DEEP = '#7a5718';

// ---------- the silk ----------
function silk(g, x, w, h, base) { // from the bust (top) to the hem, once round the body; the front is in the middle
  g.save(); g.beginPath(); g.rect(x, 0, w, h); g.clip(); g.fillStyle = base; g.fillRect(x, 0, w, h);
  const flower = (cx, cy, r) => { g.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a - 0.6) * r * 0.8, cy + Math.sin(a - 0.6) * r * 0.8, cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.quadraticCurveTo(cx + Math.cos(a + 0.6) * r * 0.8, cy + Math.sin(a + 0.6) * r * 0.8, cx, cy); } g.fill(); };
  const waist = h * (TALL.waist - TALL.bust) / (TALL.hem - TALL.bust), hem = h * 0.84;
  g.strokeStyle = GOLD; g.fillStyle = GOLD; g.globalAlpha = 0.5; g.lineWidth = 1; // a net of diamonds with a flower in each
  for (let r = 0, y = waist + 14; y < hem; y += 13, r++) for (let i = 0; i < 14; i++) { const cx = x + (i + (r % 2) / 2 + 0.25) * w / 14; g.globalAlpha = 0.42; flower(cx, y, 4.4); g.globalAlpha = 0.18; g.beginPath(); g.moveTo(cx, y - 13); g.lineTo(cx + w / 28, y); g.lineTo(cx, y + 13); g.lineTo(cx - w / 28, y); g.closePath(); g.stroke(); }
  g.globalAlpha = 0.5; for (let r = 0, y = 16; y < waist - 6; y += 11, r++) for (let i = 0; i < 16; i++) flower(x + (i + (r % 2) / 2) * w / 16, y, 3.4);
  g.globalAlpha = 1; g.fillStyle = GOLD; g.fillRect(x, 0, w, 7); g.fillStyle = DEEP; g.fillRect(x, 3, w, 1.5);
  g.fillStyle = base; g.fillRect(x, hem, w, h - hem); g.fillStyle = GOLD; // the border: rows of pointed lotus buds between bands
  g.fillRect(x, hem, w, 4); g.fillRect(x, hem + 26, w, 3); g.fillRect(x, h - 14, w, 14); g.fillStyle = DEEP; g.fillRect(x, h - 9, w, 2);
  for (let i = 0; i < 20; i++) { const cx = x + (i + 0.5) * w / 20; g.fillStyle = GOLD; flower(cx, hem + 15, 7); const y = h - 16; g.beginPath(); g.moveTo(cx - 7, y); g.quadraticCurveTo(cx - 6, y - 24, cx, y - 48); g.quadraticCurveTo(cx + 6, y - 24, cx + 7, y); g.fill(); g.fillStyle = base; g.beginPath(); g.moveTo(cx - 3.4, y); g.quadraticCurveTo(cx - 3, y - 14, cx, y - 30); g.quadraticCurveTo(cx + 3, y - 14, cx + 3.4, y); g.fill(); }
  const m = x + w / 2, half = w * 0.062; // the folds down the front, edged with gold
  for (let k = -5; k <= 5; k++) { const px = m + k / 5 * half; g.fillStyle = k % 2 ? 'rgba(0,0,0,.34)' : 'rgba(255,240,210,.07)'; g.fillRect(px - half / 10, waist, half / 5, h - waist); }
  g.fillStyle = GOLD; for (const s of [-1, 1]) g.fillRect(m + s * half - 2.5, waist, 5, h - waist);
  const shade = g.createLinearGradient(0, 0, 0, h); shade.addColorStop(0, 'rgba(0,0,0,.05)'); shade.addColorStop(waist / h, 'rgba(0,0,0,.4)'); shade.addColorStop(waist / h + 0.08, 'rgba(0,0,0,.05)'); shade.addColorStop(1, 'rgba(0,0,0,.12)'); g.fillStyle = shade; g.fillRect(x, 0, w, h); g.restore();
}
function shawl(g, x, y, w, h, base) { // fine pleats along it, a gold edge on both sides
  g.fillStyle = base; g.fillRect(x, y, w, h); for (let i = 0; i < 26; i++) { const px = x + i * w / 26, q = g.createLinearGradient(px, 0, px + w / 26, 0); q.addColorStop(0, 'rgba(0,0,0,.42)'); q.addColorStop(0.45, 'rgba(255,245,220,.08)'); q.addColorStop(1, 'rgba(0,0,0,.1)'); g.fillStyle = q; g.fillRect(px, y, w / 26 + 0.5, h); }
  g.fillStyle = GOLD; g.fillRect(x, y, w * 0.07, h); g.fillRect(x + w * 0.93, y, w * 0.07, h);
}
const map = () => picture(COLS * W, ROWS[0] + ROWS[1], g => {
  SILK.forEach(([a, b], i) => { silk(g, i * W, W, ROWS[0], a); shawl(g, i * W, ROWS[0], W, ROWS[1], b); }); g.fillStyle = '#fff'; g.fillRect(5 * W, 0, W, ROWS[0] + ROWS[1]);
});
const H = ROWS[0] + ROWS[1], uvSilk = (i, u, k) => [(i + 0.004 + 0.992 * u) / COLS, 1 - (2 + (ROWS[0] - 4) * k) / H], uvShawl = (i, u, k) => [(i + 0.01 + 0.98 * u) / COLS, 1 - (ROWS[0] + 3 + (ROWS[1] - 6) * k) / H], PLAIN = [5.5 / COLS, 0.5];

// ---------- shapes ----------
function sheet(nu, nv, at, uvAt, dark = () => 1) { // a grid of points
  const pos = [], uv = [], col = [], ids = []; for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { pos.push(...at(u / nu, v / nv)); uv.push(...uvAt(u / nu, v / nv)); const d = dark(u / nu, v / nv); col.push(d, d, d); }
  for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = v * (nu + 1) + u, b = a + nu + 1; ids.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ids); g.computeVertexNormals(); return g.toNonIndexed();
}
const C = new THREE.Color(), plain = (g, tone) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3), uv = new Float32Array(n * 2); C.setHex(tone); for (let i = 0; i < n; i++) { C.toArray(c, i * 3); uv.set(PLAIN, i * 2); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
const DOWN = new THREE.Vector3(0, 1, 0), bar = (a, b, r, tone, n = 7) => { const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(u), l = v.length(); return plain(new THREE.CylinderGeometry(r, r, l, n).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(DOWN, v.normalize())).translate(...a), tone); };

// how wide and how deep the dress hangs, y metres below the rail
const wide = y => y < TALL.waist ? 0.172 - 0.05 * smooth(TALL.bust, TALL.waist, y) : 0.122 + 0.052 * smooth(TALL.waist, TALL.waist + 0.26, y) + 0.014 * smooth(0.9, TALL.hem, y);
const deep = y => y < TALL.waist ? 0.085 - 0.022 * smooth(TALL.bust, TALL.waist, y) : 0.063 + 0.03 * smooth(TALL.waist, TALL.waist + 0.3, y);
function dress(i, x) {
  const parts = [], sway = 0.02 * Math.sin(i * 2.3), y0 = RACK.high, at = (a, y, out = 0) => { // a: 0 at the back, round to the front in the middle
    const s = Math.sin(a - Math.PI), c = Math.cos(a - Math.PI), low = smooth(TALL.waist, TALL.hem, y), front = Math.exp(-((s / 0.3) ** 2)) * (c > 0 ? 1 : 0), fold = 1 + low * 0.075 * Math.sin(a * 9 + i * 1.7) * (1 - front) + 0.012 * Math.sin(a * 23 + y * 8) * (1 - low);
    return [x + s * (wide(y) * fold + out) + sway * low, y0 - y, c * (deep(y) * fold + out) + front * low * 0.03];
  };
  parts.push(sheet(72, 40, (u, v) => at(u * Math.PI * 2, TALL.bust + v * (TALL.hem - TALL.bust)), (u, v) => uvSilk(i, u, v), (u, v) => 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(u * Math.PI * 18 + i * 1.7)) + (Math.abs(u - 0.5) < 0.07 ? 0.2 : 0)));
  // the shawl: over his left shoulder, across the breast to the other side of the waist, and a long end hanging behind that shoulder
  const top = [0.105, 0.085], low = [-0.115, TALL.waist - 0.03], len = Math.hypot(low[0] - top[0], low[1] - top[1]), nx = (low[1] - top[1]) / len, ny = -(low[0] - top[0]) / len;
  for (const face of [1, -1]) parts.push(sheet(26, 16, (u, v) => { const w = (u - 0.5) * (0.115 + 0.035 * Math.sin(Math.PI * v)), px = top[0] + (low[0] - top[0]) * v + nx * w, py = top[1] + (low[1] - top[1]) * v + ny * w, yy = Math.max(TALL.bust, py), k = Math.min(1, Math.abs(px) / (wide(yy) + 0.012)), z = (deep(yy) + 0.012) * Math.sqrt(1 - k * k) * smooth(-0.02, 0.32, v + 0.08) + 0.012; return [x + px, y0 - py, face * (z + 0.0035 * Math.sin(u * 82))]; }, (u, v) => uvShawl(i, u, v)));
  parts.push(sheet(26, 24, (u, v) => { const w = (u - 0.5) * (0.12 + 0.05 * v), y = top[1] + v * 0.98; return [x + top[0] + 0.03 + 0.055 * smooth(0, 0.5, v) + w + sway * v, y0 - y, -0.015 - 0.115 * smooth(0, 0.3, v) + 0.008 * Math.sin(u * 40 + v * 3) + 0.012 * Math.sin(v * 7 + i)]; }, (u, v) => uvShawl(i, u, v)));
  // belt with its buckle, the hanger, and the threads that hold up the other side
  const belt = new THREE.TorusGeometry(1, 0.11, 8, 48).rotateX(Math.PI / 2), p = belt.attributes.position; for (let j = 0; j < p.count; j++) { const a = Math.atan2(p.getZ(j), p.getX(j)), r = Math.hypot(p.getX(j), p.getZ(j)) - 1; p.setXYZ(j, x + Math.cos(a) * (wide(TALL.waist) + 0.006 + r * 0.05), y0 - TALL.waist + p.getY(j) * 0.17, Math.sin(a) * (deep(TALL.waist) + 0.006 + r * 0.05)); } belt.computeVertexNormals();
  parts.push(plain(belt, 0xb58a3a)); for (const s of [1, -1]) parts.push(plain(new THREE.SphereGeometry(1, 18, 12).scale(0.034, 0.027, 0.012).translate(x, y0 - TALL.waist, s * (deep(TALL.waist) + 0.012)), 0xcaa04c));
  parts.push(...hanger(x), bar([x - 0.13, y0 - 0.105, 0], [x - 0.125, y0 - TALL.bust, 0.03], 0.0022, 0xc9bfa8, 4)); return parts;
}
function hanger(x) { const y = RACK.high, h = [bar([x - 0.185, y - 0.115, 0], [x, y - 0.055, 0], 0.008, 0x6b4d33), bar([x, y - 0.055, 0], [x + 0.185, y - 0.115, 0], 0.008, 0x6b4d33), bar([x - 0.18, y - 0.117, 0], [x + 0.18, y - 0.117, 0], 0.006, 0x6b4d33)]; h.push(plain(new THREE.TorusGeometry(0.022, 0.003, 6, 14, Math.PI * 1.35).rotateZ(-0.6).translate(x, y + 0.002, 0), 0x9a9a94), bar([x, y - 0.055, 0], [x, y - 0.018, 0], 0.003, 0x9a9a94)); return h; }

// from Blender (design/blender/holy.py): the silk is white there and takes its colour here; the gold in it stays gold
const made = await get('dress');
export function silkRail(empty, tone, light = '') { // light: what falls on them from elsewhere
  const m = made.material(1), at = new THREE.Matrix4(), c = new THREE.Color(), g = new THREE.Group(), order = [0, 1, 2, 3, 4, 5].filter(i => i !== empty); m.side = THREE.DoubleSide;
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#ifdef USE_COLOR\ndiffuseColor.rgb *= mix(vColor, vec3(0.6), smoothstep(0.12, 0.6, texture2D(metalnessMap, vMetalnessMapUv).b));\n#endif').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + light); }; m.customProgramCacheKey = () => 'silk'; m.color.setScalar(tone);
  const row = (name, which, tint) => { const o = new THREE.InstancedMesh(made.parts[name], m, which.length); which.forEach((i, n) => { o.setMatrixAt(n, at.makeRotationY(0.10 * Math.sin(i * 2.7)).setPosition((i - 2.5) * RACK.step, RACK.high, 0)); o.setColorAt(n, tint ? c.set(SILK[n][tint - 1]).multiplyScalar(1.25) : c.set(0xffffff)); }); g.add(o); };
  row('skirt', order, 1); row('shawl', order, 2); row('hanger', [0, 1, 2, 3, 4, 5], 0); const rail = new THREE.InstancedMesh(made.parts.rail, m, 1); rail.setMatrixAt(0, at.makeTranslation(0, RACK.high, 0)); rail.setColorAt(0, c.set(0xffffff)); g.add(rail); return g;
}
export const SILKEN = !!made;
export function dressRail(empty) { // empty: which hanger has nothing on it
  const L = RACK.long / 2, y = RACK.high, parts = [bar([-L, y, 0], [L, y, 0], 0.014, 0x6a6a64)]; let n = 0;
  for (const s of [-L, L]) parts.push(bar([s, 0, -0.24], [s, y, 0], 0.013, 0x6a6a64), bar([s, 0, 0.24], [s, y, 0], 0.013, 0x6a6a64), bar([s, 0.35, -0.19], [s, 0.35, 0.19], 0.01, 0x6a6a64));
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * RACK.step; if (i === empty) parts.push(...hanger(x)); else parts.push(...dress(n++, x)); }
  return { geometry: mergeGeometries(parts), map: map() };
}
