// A gloved hand closed round the handlebar with the elbow held out, modelled in code as one smooth surface.
// Bones are rounded cones that melt into each other (a distance field); the glove is then traced over them.
// Right hand: x runs along the bar towards its end, y up, z towards the rider, the bar through 0.
import * as THREE from 'three';
import { cone, dist, melt, trace } from './melt.js';
import { DAY } from './config.js';

// ---------- config ----------
const CELL = DAY ? 0.0032 : 0.0023;                       // metres between surface points
const LOW = [-0.108, -0.078, -0.068], HIGH = [0.128, 0.078, 0.142];
const GLOVE = 0.0016;                      // thickness of the cloth
const WRIST = [0.05, 0.01, 0.066];
const ARM = new THREE.Vector3(0.62, -0.5, 0.6).normalize(); // from the wrist to the elbow: outwards, down and back
const TONE = { glove: 0x2b2b2d, palm: 0x232325, cuff: 0x1d1d1f, cloth: 0x26282c, panel: 0x303339 }; // plain black; the red bones are drawn by js/assets.js

const round = (x, deg, r) => { const a = deg * Math.PI / 180; return [x, Math.cos(a) * r, -Math.sin(a) * r]; }; // round the bar, 0 on top, 90 in front
const FINGERS = [ // x at the knuckle, thickness, knuckle [angle, distance], reach; the fingers cross the bar at a slant
  { x: -0.036, r: 0.0112, k: [-12, 0.0475], l: 0.96 },
  { x: -0.0125, r: 0.0116, k: [-2, 0.0515], l: 1.02 },
  { x: 0.0115, r: 0.0110, k: [6, 0.0500], l: 1 },
  { x: 0.0335, r: 0.0098, k: [10, 0.0455], l: 0.9 },
];
const SLANT = 0.02, ACROSS = [0.84, 0.1, -0.5];
const palm = [], fingers = [], bumps = [], K = [];
const along = d => [WRIST[0] + ARM.x * d, WRIST[1] + ARM.y * d, WRIST[2] + ARM.z * d];
FINGERS.forEach((f, i) => {
  const m = round(f.x, ...f.k), p = round(f.x - SLANT * 0.45, 74 * f.l, 0.0425), d = round(f.x - SLANT * 0.8, 128 * f.l, 0.0362), t = round(f.x - SLANT, 178 * f.l, 0.0338), o = (i - 1.5) * 0.0085;
  K.push(m);
  fingers.push([cone(m, p, f.r, f.r * 0.93), cone(p, d, f.r * 0.95, f.r * 0.86), cone(d, t, f.r * 0.88, f.r * 0.78)]);
  palm.push(cone(m, [WRIST[0] + ACROSS[0] * o, WRIST[1] + ACROSS[1] * o + 0.003, WRIST[2] + ACROSS[2] * o], f.r, 0.0138));
  bumps.push(cone([m[0], m[1] + 0.002, m[2]], [m[0], m[1] + 0.0015, m[2] + 0.005], f.r * 0.9, f.r * 0.7), cone([p[0], p[1], p[2] - 0.0014], [p[0], p[1] - 0.002, p[2] - 0.0014], f.r * 0.92, f.r * 0.88));
});
palm.push(cone([-0.004, 0.012, 0.044], [0.03, 0.012, 0.05], 0.018, 0.019)); // heel of the hand
for (const s of [-1, 1]) {
  const o = s * 0.012, a = along(-0.004), b = along(0.06);
  palm.push(cone([a[0] + ACROSS[0] * o, a[1], a[2] + ACROSS[2] * o], [b[0] + ACROSS[0] * o, b[1], b[2] + ACROSS[2] * o], 0.0195, 0.022));
}
const strap = cone(along(0.008), along(0.022), 0.0315, 0.0315);
const thumb = [cone([0.012, 0.0, 0.056], [-0.03, -0.004, 0.046], 0.0175, 0.0142), cone([-0.03, -0.004, 0.046], [-0.06, -0.015, 0.037], 0.0138, 0.0122), cone([-0.06, -0.015, 0.037], [-0.081, -0.026, 0.024], 0.0122, 0.0098)];

function thumbField(x, y, z) { let t = 1; for (const c of thumb) t = melt(t, dist(c, x, y, z), 0.006); return t; }
function field(x, y, z) {
  let p = 1, f = 1;
  for (const c of palm) p = melt(p, dist(c, x, y, z), 0.013);
  for (const g of fingers) f = melt(f, melt(melt(dist(g[0], x, y, z), dist(g[1], x, y, z), 0.004), dist(g[2], x, y, z), 0.004), 0.0018);
  let d = melt(p, f, 0.007);
  for (const c of bumps) d = melt(d, dist(c, x, y, z) + 0.0012, 0.008); // thick leather rounds the knuckles off
  d = melt(d, thumbField(x, y, z), 0.009);
  const s = (x - WRIST[0]) * ARM.x + (y - WRIST[1]) * ARM.y + (z - WRIST[2]) * ARM.z; // the cuff stands a little proud
  return melt(d, Math.max(dist(strap, x, y, z), Math.abs(s - 0.015) - 0.011), 0.003) - GLOVE;
}
const E = 0.0012, slope = (x, y, z, out) => out.set(field(x + E, y, z) - field(x - E, y, z), field(x, y + E, z) - field(x, y - E, z), field(x, y, z + E) - field(x, y, z - E)).normalize();

// The bones as lines lying on the skin of the glove: [from, to, middle], for the red stripes.
export function boneLines() {
  const out = [], n = new THREE.Vector3(), skin = (p, dir) => { const q = new THREE.Vector3(...p); n.set(...dir).normalize(); for (let i = 0; i < 24; i++) q.addScaledVector(n, -field(q.x, q.y, q.z) * 0.8); return q; };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), line = (a, b, dir, s, e) => { const p = mix(a, b, s), q = mix(a, b, e), m = mix(p, q, 0.5); out.push([skin(p, dir(p)), skin(q, dir(q)), skin(m, dir(m))]); };
  const offBar = p => [0, p[1], p[2]], up = () => [0, 1, 0.12], over = () => [0, 0.75, 0.66];
  FINGERS.forEach((f, i) => {
    const g = fingers[i].map(c => [[c.ax, c.ay, c.az], [c.ax + c.x, c.ay + c.y, c.az + c.z]]), o = (i - 1.5) * 0.0085, wrist = [WRIST[0] + ACROSS[0] * o, WRIST[1] + ACROSS[1] * o + 0.003, WRIST[2] + ACROSS[2] * o];
    line(g[0][0], wrist, up, 0.17, 0.8);
    line(...g[0], offBar, 0.15, 0.88); // the rest of the finger is round the far side of the bar, out of the rider's sight
  });
  for (const c of thumb) line([c.ax, c.ay, c.az], [c.ax + c.x, c.ay + c.y, c.az + c.z], over, 0.16, 0.86);
  return out;
}

export function makeHand() {
  const skin = trace(field, LOW, HIGH, CELL), pos = Array.from(skin.pos), index = skin.index, nor = [], col = [], c = new THREE.Color(), T = {};
  for (const k in TONE) T[k] = new THREE.Color(TONE[k]);
  const N = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    slope(x, y, z, N);
    nor.push(N.x, N.y, N.z);
    const s = (x - WRIST[0]) * ARM.x + (y - WRIST[1]) * ARM.y + (z - WRIST[2]) * ARM.z, open = Math.max(0, Math.min(1, field(x + N.x * 0.006, y + N.y * 0.006, z + N.z * 0.006) / 0.006));
    const th = thumbField(x, y, z) - GLOVE < 0.002;
    c.copy(s > 0.003 ? T.cuff : N.y < -0.25 || (th && N.y < 0.55) ? T.palm : T.glove).multiplyScalar(0.45 + 0.55 * open).toArray(col, i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return { glove: g, sleeve: makeSleeve(T) };
}

function makeSleeve(T) { // jacket sleeve along the forearm: charcoal with a lighter panel on the rider's side, with soft folds
  const prof = [[0.031, 0.034], [0.036, 0.026], [0.0395, 0.024], [0.0415, 0.027], [0.042, 0.038], [0.0415, 0.044], [0.044, 0.047], [0.046, 0.065], [0.048, 0.085], [0.05, 0.11], [0.053, 0.14], [0.057, 0.18], [0.062, 0.23], [0.068, 0.3], [0.078, 0.42], [0.09, 0.56]];
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), 48), p = g.attributes.position, col = [], q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ARM), v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const y = v.y, a = Math.atan2(v.z, v.x), k = 1 + Math.min(1, Math.max(0, (y - 0.046) / 0.05)) * (0.04 * Math.sin(a * 3 - y * 46) + 0.03 * Math.sin(a * 5 + y * 71));
    v.x *= k; v.z *= k;
    v.applyQuaternion(q);
    c.copy(y < 0.0455 ? T.cuff : (v.x - ARM.x * y) * -0.6 + (v.y - ARM.y * y) * -0.35 + (v.z - ARM.z * y) * 0.6 < 0.012 ? T.cloth : T.panel);
    col.push(c.r, c.g, c.b);
    p.setXYZ(i, v.x + WRIST[0], v.y + WRIST[1], v.z + WRIST[2]);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
