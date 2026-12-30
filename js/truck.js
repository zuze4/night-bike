// The pickup that comes the other way on the way back (js/events.js): an old one with a rail round its bed and crates of cabbages on it, lamps lit in the mist, mud on its sides and spray behind its wheels. It faces +z. And the water it throws at the rider.
// The body is one skin drawn round its outline (seen from above) from the sill to the shoulder; lamps, grille, stripes and gaps between the doors are laid on that skin.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { renderer } from './core.js';
import { thin, halo } from './dread.js';
import { paint, rod, ball } from './friend.js';
import { rnd, picture, FONT } from './paint.js';
import { shadow } from './beasts.js';

// ---------- config (metres) ----------
const TONES = [0x12305a, 0x8d9395, 0x5e0f0d, 0x14382b, 0xc4c3ba], MUD = 'vec3(0.105, 0.078, 0.052)', WHEEL = 0.36, AXLE = [1.52, -1.42]; // colours to choose from
const X = 0.83, BACK_END = -2.47, NOSE = [2.04, 0.38], ARCH = { y: 0.38, r: 0.41 }, SILL = 0.4, BELT = 1.06, ROLL = 0.05; // half its width; where its nose begins to round, and how long that is; the holes for the wheels; heights of the lower edge and the shoulder
const CAB = { y: 1.02, high: 0.62, roll: 0.09 }, PLATE = ['บฉ 0030', 'นครนายก'];
const SPRAY = { n: 12, long: 5.5, strong: 0.34 };             // the water behind it

const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, clamp = v => Math.min(1, Math.max(0, v));
const join = l => mergeGeometries(l.map(g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); return n; }));
const box = (x, y, z, w, h, d, tone) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), tone);
function sheet(rows, uv) { // rows of points, joined into a smooth surface; its outside is where the first row runs to the left seen with the second above it
  const n = rows[0].length, at = [], t = [], ix = []; rows.forEach((r, j) => r.forEach((p, i) => { at.push(p.x, p.y, p.z); t.push(i / (n - 1), j / (rows.length - 1)); }));
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const other = g => { const m = g.clone().scale(-1, 1, 1); if (m.index) { const a = m.index.array; for (let i = 0; i < a.length; i += 3) { const k = a[i]; a[i] = a[i + 1]; a[i + 1] = k; } } m.computeVertexNormals(); return m; }; // the same on the other side
const both = g => [g, other(g)], tube = (points, r, tone, n = 5) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.1), points.length * 2, r, n), tone);

// ---------- the outline, from the middle of the tail round one side to the middle of the nose, by its length ----------
const line = []; { const add = (x, z) => { const q = line.at(-1); line.push({ x, z, l: q ? q.l + Math.hypot(x - q.x, z - q.z) : 0 }); }, r = 0.07;
  for (let i = 0; i <= 40; i++) add((X - r) * i / 40, BACK_END); for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI / 2; add(X - r + r * Math.sin(a), BACK_END + r - r * Math.cos(a)); }
  for (let i = 1; i <= 220; i++) add(X, mix(BACK_END + r, NOSE[0], i / 220)); for (let i = 1; i <= 300; i++) { const a = i / 300 * Math.PI / 2; add(X * Math.max(0, Math.cos(a)) ** 0.62, NOSE[0] + NOSE[1] * Math.sin(a) ** 0.62); } line.at(-1).x = 0; }
const LONG = line.at(-1).l, spot = l => { l = Math.min(LONG, Math.max(0, l)); let a = 0, b = line.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (line[m].l <= l) a = m; else b = m; } const k = (l - line[a].l) / (line[b].l - line[a].l || 1); return [mix(line[a].x, line[b].x, k), mix(line[a].z, line[b].z, k)]; };
const alongZ = z => line.find(p => p.x > X - 0.02 && p.z >= z).l, alongX = x => line.find(p => p.z > NOSE[0] + 0.02 && p.x <= x).l; // where on it the side reaches z, or the nose x
const top = z => z < 1 ? BELT : BELT - 0.13 * ((z - 1) / 1.42) ** 1.5;
const foot = z => { for (const a of AXLE) if (Math.abs(z - a) < ARCH.r) return ARCH.y + Math.sqrt(ARCH.r ** 2 - (z - a) ** 2); return z > NOSE[0] ? 0.55 : z < BACK_END + 0.05 ? 0.5 : SILL; };
function skin(l, y, out = 0) { // a point of the body at this height, and as far off it as out
  const [x, z] = spot(l), p = spot(l - 0.012), q = spot(l + 0.012), n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let nx = (q[1] - p[1]) / n, nz = -(q[0] - p[0]) / n; if (l > LONG - 0.012 || l < 0.012) { nx = 0; nz = l < 1 ? -1 : 1; }
  let f = out - 0.055 * clamp((0.62 - y) / 0.22) ** 2 - 0.03 * clamp((y - 0.88) / 0.18) ** 1.3 - 0.007 * Math.exp(-(((y - 0.86) / 0.012) ** 2)); // tucked in below, a crease along the shoulder
  if (l > 0.9 && z < NOSE[0]) for (const a of AXLE) { const r = Math.hypot(z - a, y - ARCH.y); f += 0.034 * Math.exp(-(((r - ARCH.r) / 0.055) ** 2)); } // lips round the wheels
  return V(x + nx * f, y, z + nz * f);
}
const laid = (l0, l1, y0, y1, out = 0.005, n = 24) => { const rows = []; for (let j = 0; j <= 8; j++) { const r = []; for (let i = 0; i <= n; i++) r.push(skin(mix(l0, l1, i / n), mix(y0, y1, j / 8), out)); rows.push(r); } return sheet(rows, true); }; // a picture laid on it

// ---------- the cab above the shoulder: v is 0 at the shoulder, 1 below the roof ----------
const wide = v => 0.772 - 0.125 * v ** 1.15, front = v => 1.07 - 0.62 * v + 0.05 * Math.sin(v * Math.PI), rear = v => -0.42 + 0.08 * v, bow = (x, w) => 0.055 * (1 - (x / w) ** 2);
function ring(v, d, y) { // half the outline of the cab, d inside itself
  const w = wide(v) - d, f = front(v) - d, b = rear(v) + d, r = 0.1, k = 0.07, p = []; for (let i = 0; i < 6; i++) p.push(V((w - k) * i / 6, y, b)); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push(V(w - k + k * Math.sin(a), y, b + k - k * Math.cos(a))); }
  for (let i = 1; i < 14; i++) p.push(V(w, y, mix(b + k, f - r, i / 14))); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2, x = w - r + r * Math.cos(a); p.push(V(x, y, f - r + r * Math.sin(a) + bow(x, w) * Math.sin(a))); } for (let i = 1; i <= 8; i++) { const x = (w - r) * (1 - i / 8); p.push(V(x, y, f + bow(x, w))); } return p;
}
const lid = (edge, crown) => sheet(edge.map(p => { const r = []; for (let i = 0; i <= 20; i++) { const t = 1 - i / 10; r.push(V(p.x * t, p.y + crown(t, p) * (1 - t * t), p.z)); } return r; })); // closes an outline from above

// ---------- what it mirrors: a bright sky between dark trees, and the wet road ----------
let mirror = null;
function mirrored() {
  if (mirror) return mirror;
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; void main(){ vec3 n = normalize(d); float a = atan(n.x, n.z), trees = 0.42 - 0.34 * pow(abs(cos(a)), 6.0) + 0.05 * sin(a * 9.0) + 0.04 * sin(a * 23.0 + 1.0) + 0.02 * sin(a * 57.0);
      vec3 sky = mix(vec3(1.05, 1.08, 1.02), vec3(0.42, 0.58, 0.74), smoothstep(0.1, 0.95, n.y)), wood = mix(vec3(0.30, 0.34, 0.27), vec3(0.05, 0.09, 0.035), smoothstep(0.0, 0.3, n.y)) * (0.75 + 0.35 * sin(a * 41.0));
      vec3 c = mix(wood, sky, smoothstep(trees - 0.03, trees + 0.05, n.y)); c = mix(c, vec3(0.13, 0.14, 0.135) + 0.16 * pow(1.0 + min(n.y, 0.0), 6.0), smoothstep(0.01, -0.03, n.y)); gl_FragColor = vec4(c, 1.0); }` });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m)); const gen = new THREE.PMREMGenerator(renderer), t = gen.fromScene(s, 0.008).texture; gen.dispose(); return mirror = t;
}

// ---------- pictures ----------
const cut = (g, w, h, r, inside) => { g.clearRect(0, 0, w, h); g.fillStyle = '#0b0c0d'; g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, r); g.fill(); g.save(); g.beginPath(); g.roundRect(11, 11, w - 22, h - 22, r - 8); g.clip(); inside(); g.restore(); }; // a pane in its rubber
const dusk = (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#0c1011'); l.addColorStop(0.5, '#1b2324'); l.addColorStop(1, '#0d1010'); g.fillStyle = l; g.fillRect(0, 0, w, h); };
const seat = (g, x, y, k) => { g.fillStyle = '#080a0a'; g.beginPath(); g.roundRect(x - 34 * k, y - 62 * k, 68 * k, 46 * k, 14 * k); g.roundRect(x - 60 * k, y - 10 * k, 120 * k, 200 * k, 30 * k); g.fill(); };
const driver = (g, x, y, k, look = 0) => { g.fillStyle = '#171c20'; g.beginPath(); g.ellipse(x, y + 112 * k, 74 * k, 76 * k, 0, 0, 7); g.fill(); g.fillStyle = '#2a1c14'; g.fillRect(x - 14 * k, y + 22 * k, 28 * k, 30 * k); g.beginPath(); g.ellipse(x + look * 5 * k, y, 27 * k, 35 * k, 0, 0, 7); g.fill(); g.fillStyle = '#0d0f11'; g.beginPath(); g.ellipse(x, y - 14 * k, 31 * k, 27 * k, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(x + look * 22 * k, y - 14 * k, 34 * k, 6 * k, 0, 0, 7); g.fill(); };
const wiped = (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(18,34,38,.75)'); l.addColorStop(0.16, 'rgba(18,34,38,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); };
const screen = () => picture(768, 320, (g, w, h) => cut(g, w, h, 34, () => { dusk(g, w, h); seat(g, 555, 128, 1.05); seat(g, 215, 128, 1.05); driver(g, 215, 112, 1.05); g.strokeStyle = '#050606'; g.lineWidth = 11; g.beginPath(); g.ellipse(215, 282, 84, 62, 0, 0, 7); g.stroke(); g.fillStyle = '#2a1c14'; for (const x of [148, 282]) { g.beginPath(); g.ellipse(x, 246, 15, 12, 0, 0, 7); g.fill(); } g.fillStyle = '#060707'; g.beginPath(); g.ellipse(w / 2, h + 12, w * 0.55, 54, 0, 0, 7); g.fill(); g.fillRect(w / 2 - 42, 22, 84, 26); g.fillStyle = '#c9a13b'; g.fillRect(w / 2 - 3, 48, 6, 18); g.beginPath(); g.arc(w / 2, 74, 9, 0, 7); g.fill(); wiped(g, w, h); })); // a garland hangs from the mirror
const sideGlass = who => picture(512, 256, (g, w, h) => cut(g, w, h, 26, () => { dusk(g, w, h); seat(g, 150, 120, 1.1); if (who) driver(g, 214, 98, 1.12, 1); g.fillStyle = '#08090a'; g.fillRect(382, 0, 9, h); wiped(g, w, h); }));
const lens = () => picture(320, 160, (g, w, h) => { g.fillStyle = '#15171a'; g.beginPath(); g.roundRect(0, 0, w, h, 26); g.fill(); g.save(); g.beginPath(); g.roundRect(7, 7, w - 14, h - 14, 20); g.clip(); const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#dfe5e6'); l.addColorStop(0.45, '#7f8a8d'); l.addColorStop(0.55, '#c9d0d1'); l.addColorStop(1, '#5d676a'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c26a1c'; g.fillRect(0, 0, 88, h); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(10,16,18,.16)'; g.fillRect(i * 8, 0, 4, h); } g.fillStyle = '#23282a'; g.fillRect(86, 0, 6, h); for (const [r, c] of [[62, '#59636633'], [58, '#eef3f3'], [44, '#98a3a6'], [24, '#fff8e6']]) { g.fillStyle = c; g.beginPath(); g.arc(205, h / 2, r, 0, 7); g.fill(); } g.restore(); });
const stripe = () => picture(1024, 64, (g, w, h) => { g.clearRect(0, 0, w, h); const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(215,218,216,.9)'); l.addColorStop(1, 'rgba(120,126,128,.75)'); g.fillStyle = l; g.beginPath(); g.moveTo(0, 8); g.lineTo(w - 90, 8); g.lineTo(w, 30); g.lineTo(0, 30); g.fill(); g.fillStyle = 'rgba(150,40,30,.85)'; g.fillRect(0, 40, w - 160, 9); for (let i = 0; i < 260; i++) { g.clearRect(rnd(i, 50) * w, rnd(i, 51) * h, 1 + 7 * rnd(i, 52) ** 4, 2); } });
const plate = hidden => picture(340, 150, (g, w, h) => { g.fillStyle = '#dcdcd4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b2b22'; g.lineWidth = 5; g.beginPath(); g.roundRect(7, 7, w - 14, h - 14, 12); g.stroke(); g.fillStyle = '#17261d'; g.textAlign = 'center'; g.font = `700 74px ${FONT}`; g.fillText(hidden ? 'ผห 0071' : PLATE[0], w / 2, 88); g.font = `600 32px ${FONT}`; g.fillText(PLATE[1], w / 2, 128); g.fillStyle = 'rgba(82,64,44,.28)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(rnd(i, 60) * w, h - rnd(i, 61) ** 2 * h, 1 + 5 * rnd(i, 62), 0, 7); g.fill(); } if (hidden) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(70,55,38,${0.25 + 0.5 * rnd(i, 63)})`; g.beginPath(); g.ellipse(w * (0.25 + 0.7 * rnd(i, 64)), h * rnd(i, 65), 8 + 34 * rnd(i, 66), 6 + 15 * rnd(i, 67), rnd(i, 68), 0, 7); g.fill(); } });
const cloud = () => picture(128, 128, g => { for (let i = 0; i < 46; i++) { const a = rnd(i, 70) * 7, d = rnd(i, 71) * 34, r = 10 + 18 * rnd(i, 72), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, 'rgba(255,255,255,.17)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 128, 128); } });

// ---------- the other one: a sheet tied over its load, and something that sticks out under the edge ----------
const COVER = { tone: [0.05, 0.068, 0.05], paint: 0x3b3f40, side: 0.85, from: -2.5, to: -0.48, drop: 0.26, ropes: [-2.2, -1.72, -1.2, -0.75] };
const lump = (x, z, a, b, w, d) => Math.exp(-(((x - a) / w) ** 2) - ((z - b) / d) ** 2), heap = (x, z) => { const e = Math.min(1, (1 - Math.abs(x) / COVER.side) * 5, (z - COVER.from) * 5, (COVER.to - z) * 5); return 1.075 + Math.max(0, e) ** 0.7 * (0.1 + 0.42 * lump(x, z, 0.08, -1.55, 0.42, 0.62) + 0.25 * lump(x, z, -0.42, -0.95, 0.24, 0.3) + 0.22 * lump(x, z, 0.38, -0.85, 0.2, 0.22) + 0.2 * lump(x, z, -0.35, -2.1, 0.25, 0.24)) + 0.012 * Math.sin(x * 21 + z * 9 + 2 * Math.sin(z * 7)) + 0.008 * Math.sin(z * 33 - x * 14); };
function covering() {
  const out = [], n = 56, rows = []; for (let j = 0; j <= n; j++) { const r = []; for (let i = 0; i <= n; i++) { const a = mix(1.16, -1.16, i / n), b = mix(-1.16, 1.16, j / n), ca = Math.max(-1, Math.min(1, a)), cb = Math.max(-1, Math.min(1, b)), x = ca * COVER.side, z = mix(COVER.from, COVER.to, (cb + 1) / 2), over = Math.max(0, Math.abs(a) - 1, Math.abs(b) - 1) / 0.16, wave = Math.sin((Math.abs(a) > Math.abs(b) ? z : x) * 19) * 0.014 * over; r.push(V(x + Math.sign(a) * (Math.abs(a) > 1 ? 0.012 + wave : 0), heap(x, z) - over * COVER.drop * (1 + 0.12 * Math.sin(x * 9 + z * 11)), z + (b < -1 ? -0.012 - wave : 0))); } rows.push(r); }
  out.push(paint(sheet(rows), (x, y, z) => { const k = 0.8 + 0.3 * Math.sin(x * 21 + z * 9 + 2 * Math.sin(z * 7)) * 0.5 + 0.35 * clamp(y - 1.1) - 0.3 * clamp((1.0 - y) * 4); return COVER.tone.map(c => c * k); }));
  for (const z of COVER.ropes) { const p = []; for (let i = 0; i <= 24; i++) { const x = mix(-COVER.side - 0.012, COVER.side + 0.012, i / 24); p.push(V(x, heap(Math.max(-COVER.side, Math.min(COVER.side, x)), z) + 0.012, z)); } out.push(tube([V(-0.875, 0.72, z), V(-0.875, 0.95, z), ...p, V(0.875, 0.95, z), V(0.875, 0.72, z)], 0.008, 0x8a7f63, 6)); }
  const horn = [[-0.7, 1.08, -1.42], [-0.9, 1.1, -1.45], [-1.06, 1.2, -1.42], [-1.13, 1.36, -1.34], [-1.12, 1.52, -1.24]].map(p => V(...p)), BONE = 0x6b5a44; out.push(tube(horn, 0.019, BONE, 8), rod([-0.94, 1.12, -1.45], [-1.09, 1.12, -1.6], 0.014, BONE, 0.004), rod([-1.08, 1.23, -1.41], [-1.24, 1.32, -1.5], 0.013, BONE, 0.004), rod([-1.12, 1.52, -1.24], [-1.07, 1.63, -1.17], 0.018, BONE, 0.004)); return out;
}

export function buildTruck(covered = false) {
  const g = new THREE.Group(), env = mirrored(), S = o => new THREE.MeshStandardMaterial({ envMap: env, ...o });
  const lacquer = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.07, envMap: env, envMapIntensity: 0.7, side: THREE.DoubleSide }); // vertex colour: red how clean it is, green how much light gets there
  lacquer.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb = mix(${MUD}, diffuseColor.rgb, vColor.r) * vColor.g;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.95, roughnessFactor, vColor.r);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= vColor.r * vColor.r * vColor.g;'); }; lacquer.customProgramCacheKey = () => 'lacquer';
  const plastic = S({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.22, side: THREE.DoubleSide }), metal = S({ vertexColors: true, roughness: 0.24, metalness: 0.9, envMapIntensity: 1.1 }), rough = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const glassy = (map, more) => S({ map, roughness: 0.06, metalness: 0, envMapIntensity: 1.5, alphaTest: 0.5, side: THREE.DoubleSide, ...more }), add = (geo, m) => { const o = new THREE.Mesh(geo, m); g.add(o); return o; };
  const clean = (x, y, z) => { let m = 0.9 * clamp((0.66 - y) / 0.26) + 0.07; for (const a of AXLE) { const d = a - z; if (d > 0 && d < 1.0) m += 0.6 * clamp(1 - d / 1.0) * clamp((0.92 - y) / 0.4); } if (z < -2.3) m += 0.35 * clamp((1.0 - y) / 0.5); m *= 0.62 + 0.5 * Math.abs(Math.sin(z * 31 + y * 17) * Math.sin(z * 13 - y * 43 + x)); return [1 - clamp(m), 1, 1]; };

  // the skin, its shoulder and the bonnet
  const cols = new Set([0, LONG]); for (let l = 0; l < LONG; l += 0.045) cols.add(l); for (const a of AXLE) for (let i = 0; i <= 22; i++) cols.add(alongZ(BACK_END + 0.08) + a - ARCH.r * Math.cos(i / 22 * Math.PI) * 0.9999 - (BACK_END + 0.08)); const at = [...cols].sort((a, b) => a - b), rows = [], edge = [];
  for (let j = 0; j <= 18; j++) rows.push(at.map(l => { const z = spot(l)[1]; return skin(l, mix(foot(z), top(z) - ROLL, j / 18)); }));
  for (let j = 1; j <= 5; j++) { const a = j / 5 * Math.PI / 2; rows.push(at.map(l => { const z = spot(l)[1], q = skin(l, top(z) - ROLL, -ROLL * (1 - Math.cos(a))); q.x = Math.max(0, q.x); q.y += ROLL * Math.sin(a); return q; })); }
  at.forEach((l, i) => { if (spot(l)[1] >= 0.98) edge.push(rows.at(-1)[i]); }); const bonnet = lid(edge, (t, p) => 0.055 * Math.min(1, p.x / 0.5) + 0.012 * (Math.abs(t) < 0.62 ? 1 : 0) * Math.min(1, p.x / 0.6));
  const shut = []; for (let j = 0; j <= 10; j++) shut.push(ring(j / 10, 0, CAB.y + CAB.high * j / 10)); for (let j = 1; j <= 6; j++) { const a = j / 6 * Math.PI / 2; shut.push(ring(1, CAB.roll * (1 - Math.cos(a)), CAB.y + CAB.high + 0.075 * Math.sin(a))); }
  const inner = [-1, 1].map(s => box(s * 0.75, 0.84, -1.45, 0.03, 0.4, 1.94, 0xffffff)); add(join([...both(sheet(rows)), bonnet, ...both(sheet(shut)), lid(shut.at(-1), () => 0.025)].map(q => paint(q, clean)).concat(inner, box(0, 0.86, -0.49, 1.5, 0.44, 0.04, 0xffffff), box(0, 0.84, -2.41, 1.5, 0.4, 0.03, 0xffffff))), lacquer);

  // glass
  const pane = (f, n = 14) => { const r = []; for (let j = 0; j <= 8; j++) { const q = []; for (let i = 0; i <= n; i++) q.push(f(i / n, mix(0.06, 0.95, j / 8))); r.push(q); } return sheet(r, true); }, up = v => CAB.y + CAB.high * v;
  add(pane((u, v) => { const w = wide(v), x = mix(-1, 1, u) * (w - 0.075); return V(x, up(v), front(v) + bow(x, w) + 0.009); }), glassy(screen())); add(pane((u, v) => V(mix(1, -1, u) * (wide(v) - 0.12), up(mix(0.2, 0.9, v)), rear(mix(0.2, 0.9, v)) - 0.007)), glassy(sideGlass(false)));
  for (const s of [-1, 1]) add(pane((u, v) => V(s * (wide(v) + 0.006), up(v), mix(rear(v) + 0.1, front(v) - 0.1, u))), glassy(sideGlass(s < 0))); // whoever drives sits on the right

  // the nose: lamps, grille, bumper; stripes, gaps, tail lamps
  const L = [alongX(0.815), alongX(0.565)], ly = [0.665, 0.835], lamp = glassy(lens(), { envMapIntensity: 0.9 }); for (const q of both(laid(...L, ...ly, 0.006))) add(q, lamp); const strip = glassy(stripe(), { transparent: true, alphaTest: 0.05, roughness: 0.4, envMapIntensity: 0.6, depthWrite: false }); for (const q of both(laid(alongZ(-2.36), alongZ(0.98), 0.885, 0.945, 0.004, 60))) add(q, strip).renderOrder = 1;
  const dark = [], shiny = [], half = (l0, l1, y, out, n = 14) => { const p = []; for (let i = 0; i <= n; i++) p.push(skin(mix(l0, l1, i / n), y, out)); return p; }, across = (x, y, out) => { const p = half(alongX(x), LONG, y, out); return [...p, ...p.slice(0, -1).reverse().map(q => V(-q.x, q.y, q.z))]; };
  dark.push(...both(paint(laid(alongX(0.545), LONG, 0.66, 0.84, 0.004), 0x08090a))); for (let i = 0; i < 4; i++) shiny.push(tube(across(0.535, 0.685 + i * 0.04, 0.012), 0.0065, 0x8d9496)); shiny.push(tube(across(0.55, 0.842, 0.01), 0.013, 0xc9cfd0), tube(across(0.55, 0.658, 0.01), 0.01, 0xc9cfd0));
  const beam = []; for (let j = 0; j <= 14; j++) { const a = j / 14, q = []; for (let i = 0; i <= 44; i++) q.push(skin(mix(alongZ(1.96), LONG, i / 44), 0.62, 0.035 + 0.045 * Math.sin(a * Math.PI) ** 0.35).setY(mix(0.31, 0.605, a))); beam.push(q); } const muddy = (x, y) => y < 0.4 + 0.05 * Math.sin(x * 23) ? 0x3a3127 : 0x202326; dark.push(...both(paint(sheet(beam), muddy)));
  dark.push(...both(paint((() => { const r = []; for (let j = 0; j <= 2; j++) { const q = []; for (let i = 0; i <= 14; i++) q.push(skin(mix(alongX(0.42), LONG, i / 14), 0.62, 0.0845).setY(mix(0.355, 0.42, j / 2))); r.push(q); } return sheet(r); })(), 0x050606)));
  for (const s of [-1, 1]) { shiny.push(ball(s * 0.55, 0.405, 2.4, 0.052, 0xb9c2c4, 1, 1, 0.35)); dark.push(ball(s * 0.55, 0.405, 2.385, 0.066, 0x0a0b0b, 1, 1, 0.3)); }
  const number = glassy(plate(covered), { roughness: 0.5, envMapIntensity: 0.4 }), n1 = add(new THREE.PlaneGeometry(0.34, 0.15), number), n2 = add(new THREE.PlaneGeometry(0.34, 0.15), number); n1.position.set(0, 0.505, 2.512); n2.position.set(0, 0.63, -2.485); n2.rotation.y = Math.PI;
  const gap = p => dark.push(...both(tube(p, 0.0045, 0x050606))), upright = (z, y0, y1) => { const p = []; for (let i = 0; i <= 10; i++) p.push(skin(alongZ(z), mix(y0, y1, i / 10), 0.0005)); return p; };
  gap([...upright(-0.3, 1.04, 0.47), ...half(alongZ(-0.24), alongZ(0.92), 0.455, 0.0005), ...upright(0.97, 0.47, 1.0)]); dark.push(...both(tube(upright(-0.45, SILL, BELT - 0.03), 0.011, 0x050606))); gap(edge.map(p => V(p.x * 0.93, p.y + (0.055 * Math.min(1, p.x / 0.5)) * (1 - 0.93 ** 2), p.z - 0.01)));
  gap([0.52, 0.7, 0.85, 1.0].map(y => skin(0.7, y, 0.0005))); gap(half(0, 0.7, 0.53, 0.0005, 6));
  for (const s of [-1, 1]) {
    dark.push(rod([s * 0.845, 0.96, -0.12], [s * 0.845, 0.96, -0.26], 0.013, 0x0c0d0e), rod([s * 0.74, 1.1, 0.9], [s * 0.93, 1.14, 0.93], 0.016, 0x0c0d0e), ball(s * 0.985, 1.2, 0.94, 0.1, 0x101213, 0.92, 1.12, 0.5)); shiny.push(ball(s * 0.985, 1.2, 0.912, 0.086, 0xaab4b8, 0.92, 1.12, 0.3));
    dark.push(rod([s * 0.1 - 0.3, 1.075, 1.14], [s * 0.1 - 0.02 - 0.3 + 0.42, 1.12, 1.06], 0.007, 0x070808)); // wipers
    shiny.push(...[0].map(() => box(s * 0.62, 0.53, -2.55, 0.34, 0.1, 0.1, 0x9fa5a7))); for (const [y, c] of [[0.93, 0x7a0f0c], [0.83, 0xb4611c], [0.75, 0xb9bdba]]) dark.push(box(s * 0.755, y, -2.465, 0.12, 0.085, 0.045, c)); dark.push(box(s * 0.72, 0.28, -1.93, 0.25, 0.3, 0.012, 0x0b0b0c), box(s * 0.72, 0.3, 1.02, 0.2, 0.22, 0.012, 0x0b0b0c));
    for (const a of AXLE) dark.push(paint(new THREE.CylinderGeometry(ARCH.r + 0.005, ARCH.r + 0.005, 0.42, 26, 1, true, -Math.PI / 2 - 0.25, Math.PI + 0.5).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(s * 0.6, ARCH.y, a), 0x070707), box(s * 0.4, 0.6, a, 0.02, 0.5, 0.84, 0x060606));
  }
  shiny.push(box(0, 0.5, -2.54, 0.92, 0.06, 0.09, 0x9fa5a7), rod([-0.5, 0.26, -1.9], [-0.5, 0.25, -2.5], 0.024, 0x5b5852)); dark.push(box(0, 0.36, 0, 0.96, 0.2, 4.5, 0x080808), box(0, 0.6, 1.6, 0.8, 0.5, 1.4, 0x080808), rod([0.7, 1.05, 1.02], [0.72, 1.85, 0.8], 0.004, 0x0a0a0a, 0.0025), box(0, 0.655, -1.45, 1.48, 0.02, 1.92, 0x1d1c1a));

  // the rail and the load: crates with cabbages
  if (covered) { dark.push(...covering()); lacquer.color.setHex(COVER.paint); } else {
  const load = [], RAIL = 0x3d4244, high = 1.86, bars = 6; for (const s of [-1, 1]) { for (let i = 0; i < bars; i++) { const z = mix(-2.41, -0.53, i / (bars - 1)); dark.push(rod([s * 0.775, 1.04, z], [s * 0.775, high, z], 0.017, RAIL)); } for (const y of [1.22, 1.43, 1.64, high]) dark.push(rod([s * 0.775, y, -2.41], [s * 0.775, y, -0.53], y === high ? 0.021 : 0.014, RAIL)); }
  for (const z of [-2.41, -0.53]) { for (const y of [1.22, 1.43, 1.64, high]) dark.push(rod([-0.775, y, z], [0.775, y, z], y === high ? 0.021 : 0.014, RAIL)); for (const x of [-0.26, 0.26]) dark.push(rod([x, 1.04, z], [x, high, z], 0.014, RAIL)); }
  const crate = (x, y, z, c) => { const w = 0.46, h = 0.29, d = 0.43; for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const v = y + 0.03 + i * 0.075; load.push(box(x, v, z + s * d / 2, w, 0.045, 0.014, c), box(x + s * w / 2, v, z, 0.014, 0.045, d, c)); } for (const q of [-1, 1]) load.push(box(x + s * w / 2, y + h / 2, z + q * d / 2, 0.03, h, 0.03, c)); load.push(box(x + s * w / 2, y + h - 0.01, z, 0.03, 0.022, d, c), box(x, y + h - 0.01, z + s * d / 2, w, 0.022, 0.03, c)); } load.push(box(x, y + 0.1, z, w - 0.03, 0.2, d - 0.03, 0x1c2414)); };
  const leaf = new THREE.Color(), cabbage = (x, y, z, r, i) => { const s = new THREE.IcosahedronGeometry(r, 3), p = s.attributes.position, turn = rnd(i, 5) * 7; for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)) + turn, u = p.getY(k) / r, f = 1 + 0.05 * Math.sin(a * 3 + u * 4) + 0.03 * Math.sin(a * 8 - u * 6); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 0.84, p.getZ(k) * f); } s.computeVertexNormals(); const pale = rnd(i, 6); paint(s, (px, py, pz) => { const a = Math.atan2(pz, px) + turn, vein = Math.abs(Math.sin(a * 5 + py * 9)) ** 14; leaf.setRGB(0.2 + 0.13 * pale, 0.34 + 0.1 * pale, 0.09 + 0.07 * pale).multiplyScalar(0.7 + 0.35 * (py / r + 1) / 2 + 0.3 * vein + 0.12 * Math.sin(a * 3 + py / r * 4)); return [leaf.r, leaf.g, leaf.b]; }); return s.translate(x, y, z); };
  const CRATES = [0x17324a, 0x1f3f28, 0x6a5828, 0x25394a, 0x4d231d]; let k = 0; for (let iz = 0; iz < 4; iz++) for (let ix = 0; ix < 3; ix++) for (let iy = 0; iy < 3; iy++) { if (iy === 2 && (iz === 3 || (iz * 3 + ix) % 5 === 4)) continue; const x = (ix - 1) * 0.49, z = -2.17 + iz * 0.47, y = 0.67 + iy * 0.3; if (ix !== 1 || iy > 0) crate(x + 0.012 * (rnd(++k, 7) - 0.5), y, z, CRATES[Math.floor(rnd(k, 8) * 5)]); const open = iy === 2 || iy === 1 && (iz === 3 || (iz * 3 + ix) % 5 === 4); if (open) for (let c = 0; c < 5; c++) load.push(cabbage(x + (c < 4 ? (c % 2 - 0.5) * 0.21 : 0), y + (c < 4 ? 0.27 : 0.4) + 0.02 * rnd(k * 5 + c, 9), z + (c < 4 ? (Math.floor(c / 2) - 0.5) * 0.2 : 0), 0.105 + 0.015 * rnd(k * 5 + c, 10), k * 5 + c)); }
  add(join(load), rough); }
  add(join(dark), plastic); add(join(shiny), metal);

  // wheels
  const turned = (p, n, tone) => paint(new THREE.LatheGeometry(p.map(([r, x]) => new THREE.Vector2(r, x)), n).rotateZ(-Math.PI / 2), tone), W = WHEEL, tyre = join([turned([[0.215, 0.09], [0.24, 0.108], [0.3, 0.113], [W - 0.03, 0.105], [W - 0.008, 0.09], [W, 0.07], [W, 0.036], [W - 0.012, 0.033], [W - 0.012, 0.022], [W, 0.019], [W, -0.019], [W - 0.012, -0.022], [W - 0.012, -0.033], [W, -0.036], [W, -0.07], [W - 0.03, -0.105], [0.22, -0.1]].reverse(), 44, (x, y, z) => Math.hypot(y, z) > W - 0.05 ? 0x1b1916 : 0x0e0e0f), ...Array.from({ length: 34 }, (_, i) => { const a = i / 34 * Math.PI * 2; return paint(new THREE.BoxGeometry(0.045, 0.012, 0.012).translate(0.085, W - 0.004, 0).rotateX(a), 0x050505); }), ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return paint(new THREE.CylinderGeometry(0.023, 0.023, 0.004, 12).rotateZ(Math.PI / 2).translate(0.057, Math.cos(a) * 0.143, Math.sin(a) * 0.143), 0x050505); })]);
  const rim = join([turned([[0.222, 0.1], [0.214, 0.106], [0.205, 0.1], [0.196, 0.062], [0.18, 0.046], [0.15, 0.055], [0.12, 0.057], [0.095, 0.066], [0.066, 0.07], [0.058, 0.098], [0.045, 0.108], [0, 0.111]].reverse(), 40, (x, y, z) => { const r = Math.hypot(y, z); return r > 0.17 && r < 0.2 ? 0x4c4841 : 0x7f8482; }), ...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2; return paint(new THREE.CylinderGeometry(0.01, 0.01, 0.022, 6).rotateZ(Math.PI / 2).translate(0.076, Math.cos(a) * 0.083, Math.sin(a) * 0.083), 0x6b6d6d); })]), steel = S({ vertexColors: true, roughness: 0.42, metalness: 0.75, side: THREE.DoubleSide }), wheels = [];
  for (const z of AXLE) for (const s of [-1, 1]) { const w = new THREE.Group(), a = new THREE.Mesh(tyre, rough), b = new THREE.Mesh(rim, steel); if (s < 0) a.rotation.y = b.rotation.y = Math.PI; w.add(a, b); w.position.set(s * 0.72, WHEEL, z); g.add(w); wheels.push(w); }

  // light, and the water behind it
  const bright = thin(new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.5, 3.5) })), lamps = [-1, 1].map(s => { const p = skin(mix(L[0], L[1], 0.64), 0.75, 0.004), m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10).scale(1, 1, 0.35), bright), h = halo([1.0, 0.86, 0.6], 2.6); m.position.set(s * p.x, p.y, p.z); m.rotation.y = s * 0.35; h.position.set(s * p.x, p.y, p.z + 0.1); g.add(m, h); return h; });
  const soft = cloud(), puffs = Array.from({ length: SPRAY.n }, (_, i) => { const m = add(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, color: 0xd9dfde, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide })); m.position.x = (i % 2 ? 1 : -1) * (0.72 + 0.12 * rnd(i, 80)); m.renderOrder = 4; m.userData.at = i / SPRAY.n; return m; });
  g.add(shadow(2.7, 6.2, 0.75)); g.traverse(o => { o.frustumCulled = false; }); return { group: g, wheels, lamps, puffs, wet: 0, gone: 0, dress: () => covered || lacquer.color.setHex(TONES[Math.floor(Math.random() * TONES.length)]) };
}
export function spin(truck, metres) { // it has rolled so far since the last frame
  for (const w of truck.wheels) w.rotation.x += metres / WHEEL; truck.gone += metres * 0.45; truck.wet += ((metres > 0.04 ? 1 : 0) - truck.wet) * 0.06;
  for (const p of truck.puffs) { const k = (p.userData.at + truck.gone / SPRAY.long) % 1, s = 0.45 + 1.5 * k; p.position.z = AXLE[1] - 0.35 - k * SPRAY.long; p.position.y = 0.12 + s * 0.36; p.scale.set(s * 1.15, s, 1); p.material.opacity = SPRAY.strong * truck.wet * Math.min(1, k * 9) * (1 - k) ** 1.4; }
}

// ---------- water on the screen ----------
const pane = document.createElement('canvas'); pane.id = 'splash'; pane.setAttribute('aria-hidden', 'true'); document.body.append(pane);
export function splash(much) { // much: 0 to 1
  const w = pane.width = 640, h = pane.height = Math.max(200, Math.round(640 * innerHeight / Math.max(1, innerWidth))), g = pane.getContext('2d'), n = Math.round(60 + 130 * much);
  for (let i = 0; i < n; i++) { // each drop shows the picture upside down: dark above, light below, with an uneven edge
    const r = 1.2 + 9 * Math.random() ** 3.2 * (0.6 + much), x = w * (0.2 + 0.8 * Math.random() ** 0.7), y = h * Math.random(), a = Math.random() * 7, edge = b => r * (1 + 0.16 * Math.sin(b * 2 + a) + 0.1 * Math.sin(b * 3 - a * 2)); 
    if (r > 4.5) { const long = r * (4 + 8 * Math.random()), t = g.createLinearGradient(0, y - long, 0, y); t.addColorStop(0, 'rgba(225,236,240,0)'); t.addColorStop(1, 'rgba(225,236,240,.26)'); g.fillStyle = t; g.beginPath(); g.moveTo(x - r * 0.2, y - long); g.lineTo(x + r * 0.2, y - long); g.lineTo(x + r * 0.7, y); g.lineTo(x - r * 0.7, y); g.fill(); }
    const s = g.createLinearGradient(0, y - r, 0, y + r * 1.2); s.addColorStop(0, 'rgba(38,52,50,.42)'); s.addColorStop(0.45, 'rgba(120,140,138,.24)'); s.addColorStop(1, 'rgba(240,248,250,.62)'); g.fillStyle = s;
    g.beginPath(); for (let k = 0; k <= 18; k++) { const b = k / 18 * Math.PI * 2, e = edge(b); g.lineTo(x + Math.sin(b) * e, y - Math.cos(b) * e * 1.15); } g.fill(); if (r > 2.5) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.45, r * 0.2, r * 0.12, -0.6, 0, 7); g.fill(); }
  }
  pane.classList.remove('run'); void pane.offsetWidth; pane.classList.add('run');
}
