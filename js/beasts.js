// The elephants, the monkeys and the junglefowl met on the way back (js/events.js), moved joint by joint. Their shapes come from js/wild.js; the ones modelled in code here are shown without it. All face +z, feet at y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { smooth } from './config.js';
import { form } from './shades.js';
import { paint, rod, ball } from './friend.js';
import { picture, rnd } from './paint.js';
import { wild } from './wild.js';

const TONE = { elephant: 1.1, monkey: 1, fowl: 0.78 }; // how bright their coats are
const coats = {}, coat = name => coats[name] ??= wild[name].coat(TONE[name]);

const both = l => l.flatMap(([a, b, r, q]) => [[a, b, r, q], [[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], r, q]]);
const join = l => mergeGeometries(l.map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); return n; }));
const at = (parent, x, y, z, ...kids) => { const g = new THREE.Group(); g.position.set(x, y, z); for (const k of kids) g.add(k); parent.add(g); return g; };
let blob = null;
export function shadow(wide, long, dark = 0.5) { // it darkens the road under it, or it would seem to float
  blob ??= picture(64, 64, g => { const s = g.createRadialGradient(32, 32, 2, 32, 32, 31); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(0.5, 'rgba(0,0,0,.6)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, long, 1, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: dark, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.position.y = 0.015; m.renderOrder = 1; return m;
}

// ---------- the elephant, 2.5 m at the back ----------
const HIP = 1.2, KNEE = 0.6, TRUNK = { rings: 26, round: 14, long: 1.5, r: [0.165, 0.05] };
const GREY = new THREE.Color(0x5c5a59), PALE = new THREE.Color(0x877872), MUD = new THREE.Color(0x64574a), C = new THREE.Color();
function hide(g, axis, pale, floor = 0) { // colour and creases: uv runs round the limb (axis y) or round the trunk of the body (axis z)
  const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), patch = Math.sin(x * 7 + z * 3) * Math.sin(y * 6 - z * 5) * 0.5 + 0.5 * Math.sin(x * 19 + y * 17) * Math.sin(z * 21);
    if (axis === 'z') uv.set([Math.atan2(x, y - 1.5) / 6.283 * 5, z * 0.8 + 0.12 * Math.sin(y * 5)], i * 2); else uv.set([Math.atan2(x, z) / 6.283 * 2, y * 1.6], i * 2);
    C.copy(GREY).lerp(PALE, Math.max(0, pale(x, y, z) * (0.7 + 0.5 * patch))).lerp(MUD, 0.6 * smooth(0.75, 0.05, y + floor)).multiplyScalar(0.9 + 0.12 * patch); C.toArray(c, i * 3);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const creases = () => picture(256, 256, (g, w, h) => {
  g.fillStyle = '#999'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const y = rnd(i, 1) * h, x = rnd(i, 2) * w, l = 20 + rnd(i, 3) * 90; for (const [d, s] of [[0, 'rgba(20,20,20,.5)'], [1.6, 'rgba(230,230,230,.22)']]) { g.strokeStyle = s; g.lineWidth = 0.7 + rnd(i, 4) * 1.3; g.beginPath(); for (const ox of [-w, 0, w]) { g.moveTo(x + ox, y + d); g.quadraticCurveTo(x + ox + l / 2, y + d + (rnd(i, 5) - 0.5) * 14, x + ox + l, y + d + (rnd(i, 6) - 0.5) * 8); } g.stroke(); } }
  for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(30,30,30,.3)'; g.lineWidth = 0.8; const x = rnd(i, 7) * w, y = rnd(i, 8) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd(i, 9) - 0.5) * 10, y + 8 + rnd(i, 10) * 16); g.stroke(); }
}, false);
let shapes = null;
function carve() {
  const none = () => 0, skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, bumpMap: creases(), bumpScale: 0.9, side: THREE.DoubleSide });
  const body = hide(form([[[0, 1.5, -0.7], [0, 1.6, 0.5], 0.6, 0.56], [[0, 1.78, -0.35], [0, 1.8, 0.25], 0.5, 0.48], [[0, 1.3, -0.35], [0, 1.32, 0.35], 0.58, 0.54], [[0, 1.5, -1.0], [0, 1.3, -1.08], 0.42, 0.36], [[0, 1.7, 0.6], [0, 1.8, 1.05], 0.5, 0.38], ...both([[[0.33, 1.45, 0.62], [0.36, 1.1, 0.64], 0.3, 0.23], [[0.32, 1.45, -0.82], [0.36, 1.1, -0.85], 0.36, 0.25]])], [-0.85, 0.6, -1.65], [0.85, 2.45, 1.6], 0.045, 0.22), 'z', none);
  const head = hide(form([[[0, -0.05, -0.1], [0, 0.02, 0.34], 0.36, 0.37], ...both([[[0.13, 0.26, 0.24], [0.12, 0.22, 0.38], 0.19, 0.18], [[0.17, -0.12, 0.5], [0.12, -0.36, 0.62], 0.13, 0.09]]), [[0, -0.02, 0.5], [0, -0.42, 0.66], 0.26, 0.17], [[0, -0.32, 0.3], [0, -0.56, 0.5], 0.17, 0.07]], [-0.6, -0.72, -0.55], [0.6, 0.62, 0.95], 0.032, 0.11), 'y', (x, y, z) => 0.55 * smooth(0.35, 0.8, z) * smooth(0.35, -0.2, y), 1.8);
  const thigh = hide(form([[[0, 0.02, 0], [0, -KNEE, 0], 0.235, 0.175]], [-0.3, -0.85, -0.3], [0.3, 0.32, 0.3], 0.035, 0.05), 'y', none, HIP);
  const shin = form([[[0, 0, 0], [0, -0.42, 0], 0.175, 0.155], [[0, -0.47, 0.01], [0, -0.56, 0.03], 0.17, 0.2]], [-0.27, -0.72, -0.27], [0.27, 0.22, 0.3], 0.032, 0.06); { const p = shin.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < KNEE - HIP) p.setY(i, KNEE - HIP); shin.computeVertexNormals(); hide(shin, 'y', none, HIP - KNEE); }
  const nails = join([-0.55, -0.18, 0.18, 0.55].map(a => ball(Math.sin(a) * 0.205, -0.555, 0.03 + Math.cos(a) * 0.2, 0.034, 0xa3927c, 1, 1.05, 0.5)));
  // an ear: a fan with a folded top edge, hanging from its front
  const N = 12, M = 10, pos = [], ids = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / M, back = 0.5 * Math.sin(Math.PI * Math.min(1, 0.22 + v * 0.8)) ** 0.7 * (1 - 0.35 * v), y = 0.2 - v * 0.72 + 0.1 * u * (1 - v); pos.push(0.03 + 0.05 * Math.sin(u * 3) + 0.035 * Math.sin(u * 5 + v * 7) * u + 0.07 * u * smooth(0.25, 0, v), y, -u * back); if (i < N && j < M) { const a = j * (N + 1) + i, b = a + N + 1; ids.push(a, b, a + 1, b, b + 1, a + 1); } }
  const ear = new THREE.BufferGeometry(); ear.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ear.setIndex(ids); ear.computeVertexNormals(); hide(ear, 'y', (x, y, z) => 0.75 * smooth(-0.18, -0.45, z), 1.9); const other = ear.clone().scale(-1, 1, 1); other.computeVertexNormals();
  const tail = join([rod([0, 0, 0], [0, -0.45, -0.1], 0.045, 0x5a534d, 0.025), rod([0, -0.45, -0.1], [0, -0.85, -0.08], 0.025, 0x5a534d, 0.016), ball(0, -0.95, -0.08, 0.045, 0x1c1815, 0.8, 2.6, 0.8)]);
  const extras = join([...[-1, 1].flatMap(s => [ball(s * 0.285, -0.02, 0.53, 0.026, 0x120c08), rod([s * 0.12, -0.38, 0.68], [s * 0.15, -0.56, 0.82], 0.036, 0xd9cfb4, 0.03), rod([s * 0.15, -0.56, 0.82], [s * 0.14, -0.62, 1.0], 0.03, 0xd9cfb4, 0.012)])]);
  const eyes = join([-1, 1].map(s => ball(s * 0.285, -0.02, 0.53, 0.026, 0x120c08)));
  return shapes = { eyes, body, head, thigh, shin, nails, ears: [other, ear], tail, extras, skin, plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }) };
}
export function buildElephant(size = 1) {
  if (wild.elephant) return wildElephant(size);
  const s = shapes ?? carve(), g = new THREE.Group(), all = at(g, 0, 0, 0), mesh = (q, m = s.skin) => new THREE.Mesh(q, m), e = { group: g, all, legs: [], ears: [], alarm: 0, raise: 0, yaw: 0, stride: 0, go: 0, size };
  all.add(mesh(s.body)); e.head = at(all, 0, 1.86, 1.12, mesh(s.head), mesh(size < 0.8 ? s.eyes : s.extras, s.plain)); e.tail = at(all, 0, 1.68, -1.38, mesh(s.tail, s.plain));
  for (const i of [0, 1]) e.ears.push(at(e.head, i ? 0.32 : -0.32, 0.1, 0.16, mesh(s.ears[i])));
  for (const [x, z, late] of [[-0.35, -0.85, 0], [-0.36, 0.64, 0.25], [0.35, -0.85, 0.5], [0.36, 0.64, 0.75]]) { const hip = at(all, x, HIP, z, mesh(s.thigh)), knee = at(hip, 0, -KNEE, 0, mesh(s.shin), mesh(s.nails, s.plain)); e.legs.push({ hip, knee, late, hind: z < 0 }); }
  const n = (TRUNK.rings + 1) * (TRUNK.round + 1), t = new THREE.BufferGeometry(), uv = new Float32Array(n * 2), c = new Float32Array(n * 3), ids = [];
  for (let j = 0, i = 0; j <= TRUNK.rings; j++) for (let k = 0; k <= TRUNK.round; k++, i++) { uv.set([k / TRUNK.round * 0.6, j / TRUNK.rings * 3.2], i * 2); C.copy(GREY).lerp(PALE, 0.5 + 0.25 * Math.sin(j * 1.3 + k)).toArray(c, i * 3); if (j < TRUNK.rings && k < TRUNK.round) { const b = i + TRUNK.round + 1; ids.push(i, b, i + 1, b, b + 1, i + 1); } }
  for (const [k, v, w] of [['position', new Float32Array(n * 3), 3], ['normal', new Float32Array(n * 3), 3], ['uv', uv, 2], ['color', c, 3]]) t.setAttribute(k, new THREE.BufferAttribute(v, w)); t.setIndex(ids); e.trunk = t; e.head.add(mesh(t));
  g.add(shadow(2.2, 4, 0.55)); g.scale.setScalar(size); g.traverse(o => { o.frustumCulled = false; }); return e;
}
function wildElephant(size) { // its trunk hangs straight in the file: every point of it is told how far down it is, and laid along the bent line each frame
  const p = wild.elephant.parts, skin = coat('elephant'), g = new THREE.Group(), all = at(g, 0, 0, 0), mesh = q => new THREE.Mesh(q, skin), e = { group: g, all, legs: [], ears: [], alarm: 0, raise: 0, yaw: 0, stride: 0, go: 0, size };
  all.add(mesh(p.body)); e.head = at(all, 0, 1.86, 1.12, mesh(p.head)); if (size >= 0.8) e.head.add(mesh(p.tusk)); e.tail = at(all, 0, 1.68, -1.38, mesh(p.tail));
  for (const i of [0, 1]) e.ears.push(at(e.head, i ? 0.32 : -0.32, 0.1, 0.16, mesh(p['ear' + i])));
  for (const [x, z, late] of [[-0.35, -0.85, 0], [-0.36, 0.64, 0.25], [0.35, -0.85, 0.5], [0.36, 0.64, 0.75]]) { const k = z < 0 ? 0 : 1, hip = at(all, x, HIP, z, mesh(p['thigh' + k])), knee = at(hip, 0, -KNEE, 0, mesh(p['shin' + k])); e.legs.push({ hip, knee, late, hind: z < 0 }); }
  const from = p.trunk, seen = new Map(), ids = [...from.index.array].map(i => { if (!seen.has(i)) seen.set(i, seen.size); return seen.get(i); }), n = seen.size, t = new THREE.BufferGeometry(), uv = new Float32Array(n * 2), still = e.still = new Float32Array(n * 6), P = from.attributes.position, N = from.attributes.normal, W = from.attributes.uv; let j = 0;
  for (const i of seen.keys()) { still.set([P.getX(i), -P.getY(i) / TRUNK.long * TRUNK.rings, P.getZ(i), N.getX(i), -N.getY(i), N.getZ(i)], j * 6); uv.set([W.getX(i), W.getY(i)], j * 2); j++; }
  t.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); t.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); t.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); t.setIndex(ids); e.trunk = t; e.bent = new Float32Array((TRUNK.rings + 1) * 5); e.head.add(mesh(t));
  g.add(shadow(2.2, 4, 0.55)); g.scale.setScalar(size); g.traverse(o => { o.frustumCulled = false; }); return e;
}
export function moveElephant(e, dt, t, speed) { // speed: metres a second; e.alarm: ears out, e.raise: the trunk up, e.yaw: where it looks
  const v = speed / e.size; e.go += ((v > 0.05 ? 1 : 0) - e.go) * Math.min(1, dt * 2.5); e.stride += dt * v / 1.75;
  for (const l of e.legs) { const a = (e.stride + l.late) % 1, lift = a < 0.3 ? Math.sin(a / 0.3 * Math.PI) : 0, swing = a < 0.3 ? -Math.cos(a / 0.3 * Math.PI) : 1 - 2 * (a - 0.3) / 0.7; l.hip.rotation.x = e.go * (-0.27 * swing - 0.12 * lift); l.knee.rotation.x = e.go * 0.55 * lift * (l.hind ? 1 : 1.15); }
  const beat = e.stride * Math.PI * 4; e.all.position.y = 0.014 * Math.sin(beat) * e.go; e.all.rotation.z = 0.018 * Math.sin(beat / 2) * e.go;
  e.head.rotation.set(0.05 + 0.04 * Math.sin(beat + 1) * e.go + 0.03 * Math.sin(t * 0.8) - 0.34 * e.raise, e.yaw, 0.02 * Math.sin(t * 0.6)); e.tail.rotation.z = 0.3 * Math.sin(t * 1.9); e.tail.rotation.x = 0.06 * Math.sin(t * 1.3);
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, flap = (1 - e.alarm) * (0.22 + 0.2 * Math.max(0, Math.sin(t * 1.7 + i * 0.4))); e.ears[i].rotation.y = -s * (0.2 + flap + 1.05 * e.alarm + 0.05 * Math.sin(t * 9) * e.alarm); }
  // the trunk: it hangs, swings, and is thrown up when it calls
  const p = e.trunk.attributes.position, q = e.trunk.attributes.normal, step = TRUNK.long / TRUNK.rings; let y = -0.42, z = 0.68, a = 0.22, x = 0;
  for (let j = 0, i = 0; j <= TRUNK.rings; j++) {
    const k = j / TRUNK.rings, r = TRUNK.r[0] + (TRUNK.r[1] - TRUNK.r[0]) * k ** 0.8 + 0.004 * Math.sin(j * 2.4), ca = Math.cos(a), sa = Math.sin(a);
    if (e.bent) { const o = j * 5; e.bent[o] = x; e.bent[o + 1] = y; e.bent[o + 2] = z; e.bent[o + 3] = ca; e.bent[o + 4] = sa; } else for (let m = 0; m <= TRUNK.round; m++, i++) { const b = m / TRUNK.round * Math.PI * 2, u = Math.sin(b), w = Math.cos(b); p.setXYZ(i, x + u * r, y + w * r * sa, z + w * r * ca); q.setXYZ(i, u, w * sa, w * ca); }
    x += step * (0.1 + 0.25 * k) * Math.sin(t * 0.9 - k * 2) * (1 - e.raise); y -= step * ca; z += step * sa;
    a += (1 - e.raise) * (k < 0.35 ? -0.035 : 0.02 + 0.075 * smooth(0.6, 1, k) * (1 + 0.6 * Math.sin(t * 0.7))) + e.raise * (0.16 - 0.1 * k);
  }
  if (e.bent) for (let i = 0, k = 0, b = e.bent, s = e.still; i < p.count; i++, k += 6) {
    const d = s[k + 1], j = Math.max(0, Math.min(TRUNK.rings - 1, Math.floor(d))), f = Math.max(0, Math.min(1, d - j)), h = 1 - f, over = (d - j - f) * step, o = j * 5, r = o + 5, ca = b[o + 3] * h + b[r + 3] * f, sa = b[o + 4] * h + b[r + 4] * f;
    p.setXYZ(i, b[o] * h + b[r] * f + s[k], b[o + 1] * h + b[r + 1] * f + s[k + 2] * sa - over * ca, b[o + 2] * h + b[r + 2] * f + s[k + 2] * ca + over * sa); q.setXYZ(i, s[k + 3], s[k + 5] * sa - s[k + 4] * ca, s[k + 5] * ca + s[k + 4] * sa);
  }
  p.needsUpdate = q.needsUpdate = true;
}

// ---------- the macaque, about 60 cm sitting ----------
const FUR = 0x6d5a48, LIGHT = 0x9c8d7a, FACE = 0xc48f7c, DARK = 0x2a211b;
let ape = null;
function shape() {
  const fur = (g, belly = () => 0) => paint(g, (x, y, z) => { const k = belly(x, y, z), n = 0.74 + 0.42 * Math.abs(Math.sin(x * 210 + y * 170) * Math.sin(z * 190 - y * 90)); C.setHex(FUR).lerp(LIGHT_C, k).multiplyScalar(n); return [C.r, C.g, C.b]; });
  const LIGHT_C = new THREE.Color(LIGHT);
  const torso = fur(form([[[0, 0.03, 0], [0, 0.16, 0.01], 0.088, 0.078], [[0, 0.16, 0.01], [0, 0.29, 0.01], 0.078, 0.08], ...both([[[0.05, 0.3, 0], [0.075, 0.27, 0.01], 0.05, 0.042]]), [[0, 0.32, 0], [0, 0.38, 0.02], 0.055, 0.045]], [-0.16, -0.1, -0.14], [0.16, 0.46, 0.14], 0.012, 0.04), (x, y, z) => smooth(0.03, 0.08, z));
  const head = join([fur(form([[[0, 0.03, -0.01], [0, 0.045, 0.015], 0.068, 0.062], ...both([[[0.035, 0.0, 0.02], [0.04, -0.01, 0.0], 0.038, 0.034]])], [-0.1, -0.08, -0.1], [0.1, 0.13, 0.1], 0.01, 0.03), (x, y, z) => smooth(-0.02, 0.03, z) * smooth(0.05, -0.02, y)),
    ball(0, 0.028, 0.04, 0.045, FACE, 0.95, 0.92, 0.8), ball(0, 0.001, 0.062, 0.032, FACE, 1, 0.76, 0.85), rod([-0.017, -0.009, 0.0855], [0.017, -0.009, 0.0855], 0.0018, 0x4a2a22), ball(0, 0.06, 0.056, 0.023, FUR, 1.8, 0.5, 0.8),
    ...[-1, 1].flatMap(s => [ball(s * 0.019, 0.038, 0.078, 0.0078, 0x1c0f07), ball(s * 0.0175, 0.041, 0.0852, 0.0019, 0xfff8e8), ball(s * 0.068, 0.036, -0.004, 0.02, FACE, 0.4, 1, 0.8), ball(s * 0.007, 0.012, 0.0885, 0.003, 0x3a2019)])]);
  const limb = (r0, r1, r2, long, end) => [join([fur(form([[[0, 0, 0], [0, -long, 0], r0, r1]], [-0.06, -long - 0.05, -0.06], [0.06, 0.06, 0.06], 0.011, 0.01))]), join([fur(form([[[0, 0, 0], [0, -long, 0], r1, r2]], [-0.05, -long - 0.04, -0.05], [0.05, 0.05, 0.05], 0.0095, 0.01)), ball(0, -long - 0.012, end * 0.5, 0.021, DARK, 0.85, 0.5, 1 + end * 14), ...[-1, 0, 1].map(k => rod([k * 0.01, -long - 0.014, end], [k * 0.015, -long - 0.02, end + 0.032], 0.0055, DARK, 0.004, 5))])];
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.02, -0.12], [0, 0.0, -0.26], [0, 0.07, -0.42]].map(p => new THREE.Vector3(...p)));
  return ape = { torso, head, arm: limb(0.034, 0.025, 0.018, 0.155, 0.012), leg: limb(0.046, 0.03, 0.02, 0.15, 0.03), tail: join([fur(new THREE.TubeGeometry(curve, 20, 0.013, 7))]), coat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }) };
}
export function buildMonkey(size = 1.3) {
  const w = wild.monkey?.parts, s = w ? { torso: w.torso, head: w.head, tail: w.tail, arm: [w.arm0, w.arm1], leg: [w.leg0, w.leg1], coat: coat('monkey') } : ape ?? shape(), g = new THREE.Group(), mesh = q => new THREE.Mesh(q, s.coat), m = { group: g, run: 0, stride: 0, arms: [], legs: [], look: 0, held: null, size };
  m.hips = at(g, 0, 0.08, 0); m.torso = at(m.hips, 0, 0, 0, mesh(s.torso)); m.head = at(m.torso, 0, 0.4, 0.025, mesh(s.head)); m.tail = at(m.hips, 0, 0.02, -0.07, mesh(s.tail));
  for (const x of [-1, 1]) { const a = at(m.torso, x * 0.085, 0.29, 0.01, mesh(s.arm[0])), b = at(a, 0, -0.155, 0, mesh(s.arm[1])), c = at(m.hips, x * 0.062, 0.015, 0, mesh(s.leg[0])), d = at(c, 0, -0.15, 0, mesh(s.leg[1])); m.arms.push([a, b]); m.legs.push([c, d]); }
  m.paw = at(m.arms[1][1], 0, -0.18, 0.03); m.shade = shadow(0.45, 0.65, 0.5); g.add(m.shade); g.scale.setScalar(size); g.traverse(o => { o.frustumCulled = false; }); return m;
}
const mix = THREE.MathUtils.lerp;
export function moveMonkey(m, dt, t, speed, seed = 0) { // sits, or gallops on all fours when it moves
  m.run += ((speed > 0.2 ? 1 : 0) - m.run) * Math.min(1, dt * 9); m.stride += dt * speed / (0.95 * m.size); const r = m.run, w = m.stride * Math.PI * 2, s = Math.sin(w), c = Math.cos(w), scratch = r < 0.1 ? smooth(0.55, 0.75, Math.sin(t * 0.43 + seed * 2.1)) : 0;
  m.hips.position.y = mix(0.085, 0.3 + 0.035 * c, r); m.torso.rotation.x = mix(0.16 + 0.03 * Math.sin(t * 1.6 + seed), 1.38 + 0.2 * s, r); m.shade.position.set(0, 0.015 - m.group.position.y * 0, 0.1 * r);
  m.head.rotation.set(mix(-0.05 + 0.1 * Math.sin(t * 0.7 + seed * 3), -1.25 - 0.12 * s, r), mix(m.look + 0.3 * Math.sin(t * 0.53 + seed) * (1 - Math.abs(m.look)), 0, r), 0.08 * Math.sin(t * 0.9 + seed) * (1 - r)); m.tail.rotation.set(mix(0.1, 0.55 + 0.2 * s, r), 0.3 * Math.sin(t * 1.1 + seed) * (1 - r), 0);
  for (let i = 0; i < 2; i++) {
    const late = (i ? 0.35 : -0.35), f = Math.sin(w + late), b = Math.sin(w + Math.PI + late * 0.7), itch = i ? scratch : 0, [a0, a1] = m.arms[i], [l0, l1] = m.legs[i], side = i ? 1 : -1;
    a0.rotation.set(mix(-0.75 - 1.1 * itch, -1.38 - 0.85 * f, r), 0, mix(side * (0.12 - 0.1 * itch), 0, r)); a1.rotation.x = mix(-0.25 - 1.5 * itch + 0.18 * itch * Math.sin(t * 17), -0.35 * Math.max(0, f) - 0.1, r);
    l0.rotation.set(mix(-2.0, -0.2 + 0.85 * b, r), 0, mix(side * 0.62, 0, r)); l1.rotation.x = mix(2.1, 0.35 + 0.6 * Math.max(0, -b), r);
  }
}

// ---------- junglefowl: the cock, the hen and her chicks ----------
const HACKLE = [0.42, 0.13, 0.022], RUST = [0.2, 0.035, 0.012], INK = [0.012, 0.024, 0.02], HEN = [0.13, 0.075, 0.036], COMB = [0.36, 0.022, 0.016], HORN = [0.16, 0.12, 0.08];
function plume(points, wide, tone) { // one long feather along these points
  const at = [], c = [], put = (p, s, w) => { at.push(p[0] + s * w, p[1] - 0.25 * w, p[2]); }; for (let i = 0; i < points.length - 1; i++) { const n = points.length - 1, w = k => wide * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * k)) ** 0.7 + 0.002, a = points[i], b = points[i + 1], u = w(i / n), v = w((i + 1) / n); put(a, -1, u); put(a, 1, u); put(b, 1, v); put(a, -1, u); put(b, 1, v); put(b, -1, v); }
  for (let i = 0; i < at.length / 3; i++) c.push(...tone); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const arc = (x, up, back, fall, n = 9) => { const p = []; for (let i = 0; i <= n; i++) { const k = i / n; p.push([x * k, 0.27 + up * Math.sin(k * 2.3) - fall * k * k, -0.1 - back * Math.sin(k * 1.7)]); } return p; };
export function buildFowl(cock, size = 1) {
  if (wild.fowl) {
    const p = wild.fowl.parts, k = cock ? 'c' : 'h', skin = coat('fowl'), mesh = q => new THREE.Mesh(q, skin), g = new THREE.Group(), body = at(g, 0, 0, 0, mesh(p[cock ? 'cock' : 'hen'])), wings = [-1, 1].map((s, i) => at(body, s * 0.066, 0.255, 0.05, mesh(p[k + 'wing' + i]))), head = at(body, 0, 0.355, 0.115, mesh(p[k + 'head'])), legs = [-1, 1].map(s => at(g, s * 0.04, 0.135, 0.005, mesh(p[k + 'leg']))), shade = shadow(0.3, 0.42, 0.55);
    g.add(shade); g.scale.setScalar(size); g.traverse(o => { o.frustumCulled = false; }); return { group: g, body, wings, head, legs, shade, step: 0 };
  }
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: cock ? 0.5 : 0.8, side: THREE.DoubleSide }), mesh = (...l) => new THREE.Mesh(join(l), m), fleck = (x, y, z) => 0.8 + 0.3 * Math.sin(z * 190 + Math.sin(y * 150) * 1.5) * Math.sin(y * 170 + x * 60);
  const trunk = form([[[0, 0.215, -0.07], [0, 0.225, 0.06], 0.07, 0.074], [[0, 0.25, -0.09], [0, 0.29, -0.16], 0.05, 0.022], [[0, 0.25, 0.08], [0, 0.35, 0.115], 0.056, 0.03], [[0.045, 0.17, 0], [0.04, 0.12, 0.005], 0.04, 0.018], [[-0.045, 0.17, 0], [-0.04, 0.12, 0.005], 0.04, 0.018]], [-0.12, 0.08, -0.21], [0.12, 0.4, 0.17], 0.011, 0.035);
  const feathers = paint(trunk, (x, y, z) => { const f = fleck(x, y, z), k = cock ? (y + 0.012 * Math.sin(x * 160 + z * 90) > 0.272 && z > 0.03 ? HACKLE : y + 0.01 * Math.sin(z * 130 + x * 80) > 0.252 ? RUST : INK) : y > 0.29 && z > 0.04 ? [0.24, 0.15, 0.05] : HEN; return k.map(v => v * f); }), body = at(g, 0, 0, 0, mesh(feathers)), tail = [];
  if (cock) { for (let i = 0; i < 9; i++) { const s = i - 4, a = 1 - Math.abs(s) / 6; tail.push(plume(arc(s * 0.028, 0.2 * a + 0.03, 0.2 + 0.09 * a, 0.17 - 0.02 * a), 0.017, s % 2 ? [0.01, 0.035, 0.024] : [0.014, 0.02, 0.03])); } for (let i = 0; i < 14; i++) { const x = (i % 7 - 3) * 0.011; tail.push(plume([[x, 0.355, 0.092], [x * 1.45, 0.318, 0.058], [x * 1.75, 0.296, 0.02 - 0.03 * (i > 6)]], 0.009, HACKLE.map(v => v * (0.75 + 0.5 * rnd(i, 3))))); } }
  else for (let i = 0; i < 5; i++) tail.push(plume([[0, 0.26, -0.12], [(i - 2) * 0.014, 0.31, -0.18], [(i - 2) * 0.024, 0.335, -0.235]], 0.017, HEN.map(v => v * 0.7))); body.add(mesh(...tail));
  const wings = [-1, 1].map(s => at(body, s * 0.066, 0.255, 0.05, mesh(paint(new THREE.SphereGeometry(0.1, 16, 12).scale(0.16, 0.5, 1).translate(s * 0.008, -0.02, -0.07), (x, y, z) => { const f = fleck(x, y, z); return (cock ? z < -0.09 ? [0.21, 0.09, 0.03] : y > -0.01 ? RUST : INK : HEN).map(v => v * f * 0.9); }))));
  const face = cock ? [0.3, 0.03, 0.02] : [0.26, 0.09, 0.06], head = at(body, 0, 0.355, 0.115, mesh(ball(0, 0.012, 0.006, 0.027, cock ? HACKLE : [0.17, 0.09, 0.035], 0.85, 1, 1.05), ball(0, 0.01, 0.018, 0.02, face, 1.02, 0.8, 0.8), rod([0, 0.01, 0.03], [0, 0.003, 0.058], 0.0075, HORN, 0.0015), ...[-1, 1].map(s => ball(s * 0.0215, 0.016, 0.018, 0.0042, [0.01, 0.006, 0.004])), ...(cock ? [0, 1, 2, 3, 4].map(i => ball(0, 0.043 + 0.012 * Math.sin((i + 0.6) * 0.75), 0.03 - i * 0.012, 0.011, COMB, 0.3, 1.25, 0.8)).concat([-1, 1].map(s => ball(s * 0.009, -0.02, 0.024, 0.011, COMB, 0.4, 1.4, 0.8))) : [ball(0, 0.04, 0.015, 0.007, COMB, 0.3, 0.8, 1.6)])));
  const legs = [-1, 1].map(s => at(g, s * 0.04, 0.135, 0.005, mesh(rod([0, 0, 0], [0, -0.127, 0.004], 0.0065, HORN, 0.005), ...[-0.5, 0, 0.5, Math.PI].map(a => rod([0, -0.126, 0.004], [Math.sin(a) * 0.042, -0.131, 0.004 + Math.cos(a) * (a > 2 ? 0.02 : 0.045)], 0.0045, HORN, 0.002)))));
  const shade = shadow(0.3, 0.42, 0.55); g.add(shade); g.scale.setScalar(size); g.traverse(o => { o.frustumCulled = false; }); return { group: g, body, wings, head, legs, shade, step: 0 };
}
export function buildChick(i) { if (wild.fowl) { const p = wild.fowl.parts, skin = coat('fowl'), g = new THREE.Group(), body = at(g, 0, 0, 0, new THREE.Mesh(p.chick, skin)), legs = [-1, 1].map(s => at(g, s * 0.012, 0.03, 0, new THREE.Mesh(p.kleg, skin))), shade = shadow(0.1, 0.13, 0.5); g.add(shade); g.scale.setScalar(1.7); g.traverse(o => { o.frustumCulled = false; }); return { group: g, body, legs, shade, step: rnd(i, 9) * 6, chick: true }; }
  const g = new THREE.Group(), DOWN = [0.34, 0.22, 0.09], DARK = [0.075, 0.035, 0.016], tone = (x, y, z) => Math.abs(x) < 0.007 || Math.abs(Math.abs(x) - 0.016) < 0.0035 && y > 0.05 ? DARK : DOWN.map(v => v * (0.85 + 0.25 * rnd(i, 8))), body = at(g, 0, 0, 0, new THREE.Mesh(join([ball(0, 0.05, 0, 0.029, tone, 0.9, 0.9, 1.2), ball(0, 0.082, 0.027, 0.0185, tone), rod([0, 0.08, 0.044], [0, 0.077, 0.056], 0.004, HORN, 0.001), ...[-1, 1].map(s => ball(s * 0.0155, 0.086, 0.034, 0.003, [0.01, 0.006, 0.004]))]), chickSkin ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))), legs = [-1, 1].map(s => at(g, s * 0.012, 0.03, 0, new THREE.Mesh(join([rod([0, 0, 0], [0, -0.028, 0], 0.0025, HORN), rod([0, -0.028, -0.004], [0, -0.029, 0.015], 0.0025, HORN)]), chickSkin))), shade = shadow(0.1, 0.13, 0.5); g.add(shade); g.scale.setScalar(1.7); g.traverse(o => { o.frustumCulled = false; }); return { group: g, body, legs, shade, step: rnd(i, 9) * 6, chick: true }; }
let chickSkin = null;
export function moveFowl(f, dt, t, speed, flap = 0) { // flap: 0 to 1, it is in the air
  const go = Math.min(1, speed / 0.25); f.step += dt * (f.chick ? 9 + 34 * speed : 4 + 13 * speed) * go; const s = Math.sin(f.step); f.legs.forEach((l, i) => { l.rotation.x = (i ? s : -s) * 0.65 * go * (1 - flap) + 0.9 * flap; });
  if (f.chick) { f.body.position.y = 0.006 * Math.abs(s) * go; f.body.rotation.z = 0.12 * s * go; return; }
  f.body.rotation.x = -0.28 * flap; const peck = go < 0.2 ? Math.max(0, Math.sin(t * 1.3 + f.step)) ** 6 : 0; f.head.position.z = 0.115 + 0.02 * Math.sin(f.step * 2) * go; f.head.position.y = 0.355 - 0.012 * go; f.head.rotation.set(0.5 * peck, go < 0.2 ? 0.7 * Math.sign(Math.sin(t * 0.9)) * Math.min(1, Math.abs(Math.sin(t * 0.9)) * 4) * (1 - peck) : 0, 0);
  f.wings.forEach((w, i) => { const d = i ? 1 : -1; w.rotation.z = d * flap * (0.9 + 0.8 * Math.sin(t * 44)); w.scale.set(1, 1 + 0.7 * flap, 1 + 0.35 * flap); }); f.shade.visible = flap < 0.05;
}
