// The friend who sets off with the rider: a person on a bicycle, sculpted in code, who pedals, sways and looks back, and little by little rides away until
// the red tail light is lost in the fog; much later a red light floats out of the trees, and it is the friend again for a while. Two people are made here: a woman and a man. Where, and who: FRIEND in js/story.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DAY, START_Z, MOBILE, ROAD_HALF, smooth, hill } from './config.js';
import { scene } from './core.js';
import { turnAt } from './route.js';
import { halo, misty, clearing } from './dread.js';
import { R, ONLY_MIRROR } from './night.js';
import { covered } from './assets.js';
import { cone, dist, melt, trace } from './melt.js';
import { bike } from './bike.js';
import { FRIEND } from './story.js';
import { clearLine } from './hurdles.js';
import { NEW, PAINT, newBicycle, dressRider } from './rider-baked.js';
import { worn } from './evidence.js';

// ---------- config (metres; x to the right, y up, the friend faces -z) ----------
const RIDE = { gap: 6.2, far: 80, bend: 5, top: 17, eager: 0.5 }; // metres ahead at the gate and when the lights are lost, how late most of that opens up, fastest speed, how keenly the gap is kept
const FLEE = { from: 1100, pace: 9, most: 85 }; // by night, from the first branches on (metres ridden), she no longer waits: whatever the rider loses below this speed (metres a second) she is farther ahead, up to so many metres
const FLOAT = { gap: 46, off: 7.5, high: 1.7, burn: 2.2, clear: 0.16, shown: 25, out: [40, 112], close: [60, 140], stay: 40, away: 54, late: 1.5, roam: [0.9, 0.35] }; // the light that comes out of the trees. Metres: ahead of the rider, from its place on the road, above it; how much brighter it burns there, and how little mist is left round the friend when it turns out who it is; then metres ridden: until it burns, from and to where it drifts onto the road, from and to where it comes near, how long it stays there; how much further it gets before it is lost, how late; how far it wanders sideways and up
const LIGHT = { near: 4, far: 14, mist: [0.3, 5], wide: 4, out: 90 };  // how bright the tail light burns close by and far off, the same for the fog round it, how much wider it spreads far off, and how many metres before the end it starts to sink into the fog
// STAND: how they wait: how far the bicycle leans, how much lower they sit, and where the ankle is
const BODY = { hip: [0.088, 1.02, 0.17], thigh: 0.405, shin: 0.4, neck: [0, 1.51, -0.13] };
const STAND = { lean: 0.13, drop: 0.03, side: 0.035, high: 0.185, z: 0.11, tip: 0.85 }, CRANK = { y: 0.33, z: 0.03, r: 0.168, side: 0.115 }, TYRE = 0.355, AXLES = [0.47, -0.6];
const ELBOW = [0.258, 1.225, -0.222], ARM = new THREE.Vector3(0.05, -0.6, -0.8).normalize(); // about which the guide's arm turns, and which way it lies on the bar
const LOOK = { turn: 1.15, time: 1.9 };                        // how far the head turns, and for how long
const SEAT = { guide: [-1.15, 0, 0], other: [-1.15, 0, 0.7], woman: [-0.95, 0, 0], man: [-2.75, 2.6, 2.1] };    // where on the road each rides, how many metres further on, and how far apart their legs and swaying are in time
const SKIN = 0x8a5f46, SHORTS = 0x17181a, GLOVE = 0x1a1a1b, METAL = 0x4a4d50, RUBBER = 0x121212, SOCK = 0x8d8d88;
let FACE = SKIN, GUIDE = false, OTHER = false, WOMAN, JERSEY, HAIR, SHELL, FRAME, THIN; // THIN: how thick the thigh and the lower leg are
const dress = who => { OTHER = who === 'other'; GUIDE = who === 'guide'; WOMAN = who === 'woman'; FACE = WOMAN && NEW ? 0xb48d77 : SKIN; [JERSEY, HAIR, SHELL, FRAME, THIN] = WOMAN ? [0x686a65, 0x17100d, 0x6b1a15, 0x3a4044, [0.92, 0.84]] : [0x4d5a5e, 0x0d0b0a, 0x7b7f7e, 0x55100c, [1, 1]]; if (OTHER) { JERSEY = 0x686a65; FRAME = 0x3a4044; } if (GUIDE) [JERSEY, HAIR, SHELL, FRAME] = [KITS.blue, 0x0d0b0a, 0x17181a, 0x4d5046]; }; // a woman with long hair, a man with short hair
const KITS = { blue: 0x25436c, white: 0xb6babc, sleeve: 0x18191c, tights: 0x141518 }; // the man of the morning, as in js/cyclist.js
const DIM = 0.5;                                               // everything on the friend is this much darker than its own colour: the lamp is strong close by
const GLARE = [0.1, 1, 8.5];                                    // by night: how much of their colour is left right before the lamp, and between how many metres it comes back, so that nobody turns white in it
const SHINE = [1.5, 1.55, 1.5];                                // cloth strips that throw the lamp back

const LONG = { locks: 260, steps: 12, wide: 0.0095, lift: [0.15, 0.07], flutter: [0.004, 0.03], fast: 12 }; // long hair: how many locks, points along each, half their width; how far the wind of the ride carries the ends back and up, how much they flutter standing and riding, and the speed that does it (m/s)
const FALL = [[0, 1.625, -0.075, 0.066], [0, 1.555, -0.052, 0.07], [0, 1.48, -0.012, 0.078], [0, 1.4, 0.052, 0.09], [0, 1.31, 0.112, 0.09], [0, 1.22, 0.172, 0.082], [0, 1.13, 0.225, 0.066], [0, 1.05, 0.262, 0.05]]; // the way the hair takes over the back: x, y, z, and how far it spreads to each side

// ---------- shapes ----------
const col = new THREE.Color(), V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), DOWN = V(0, -1, 0);
export const paint = (g, tone) => { // one colour for a whole shape, or tone(x, y, z)
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = typeof tone === 'function' ? tone(p.getX(i), p.getY(i), p.getZ(i)) : tone; (Array.isArray(t) ? col.setRGB(...t) : col.setHex(t)).toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
};
export const rod = (a, b, r0, tone, r1 = r0, n = 10) => { const p = V(...a), q = V(...b), len = p.distanceTo(q); return paint(new THREE.CylinderGeometry(r1, r0, len, n).translate(0, len / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, q.sub(p).normalize())).translate(...a), tone); };
export const ball = (x, y, z, r, tone, sx = 1, sy = 1, sz = 1) => paint(new THREE.SphereGeometry(r, 16, 12).scale(sx, sy, sz).translate(x, y, z), tone);
const painted = (roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(DIM, DIM, DIM), vertexColors: true, roughness, metalness });

// one skin over many rounded cones: parts are [cone, tone]; crease(x, y, z) folds what is cloth
function sculpt(parts, LOW, HIGH, CELL, soft, tone, crease) {
  const cloth = [], bare = [];
  for (const [c, t] of parts) (t === JERSEY || t === SHORTS ? cloth : bare).push([c, t]);
  const field = (x, y, z) => {
    let a = 9, b = 9;
    for (const [c] of cloth) a = melt(a, dist(c, x, y, z), soft);
    for (const [c] of bare) b = melt(b, dist(c, x, y, z), soft * 0.6);
    return Math.min(a + (crease && a < 0.05 ? crease(x, y, z) : 0), b);
  };
  const { pos, index } = trace(field, LOW, HIGH, CELL), c = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    let best = 9, k = 0; const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    for (const [p, t] of parts) { const d = dist(p, x, y, z); if (d < best) { best = d; k = t; } }
    const t = tone(k, x, y, z); (Array.isArray(t) ? col.setRGB(...t) : col.setHex(t)).toArray(c, i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
function torso() { // hips, back, shoulders, arms and hands on the bar
  const p = [], add = (t, a, b, ra, rb = ra) => p.push([cone(a, b, ra, rb), t]);
  if (WOMAN) for (const s of [-1, 1]) {
    add(SHORTS, [s * 0.076, 1.012, 0.2], [s * 0.088, 1.0, 0.11], 0.101, 0.088);
    add(JERSEY, [s * 0.058, 1.09, 0.165], [s * 0.04, 1.205, 0.1], 0.094, 0.078);
    add(JERSEY, [s * 0.04, 1.205, 0.1], [s * 0.06, 1.37, -0.03], 0.078, 0.085);
    add(JERSEY, [s * 0.05, 1.3, -0.075], [s * 0.052, 1.335, -0.09], 0.062, 0.058);
    add(JERSEY, [s * 0.06, 1.41, -0.075], [s * 0.14, 1.402, -0.115], 0.064, 0.053);
    add(JERSEY, [s * 0.15, 1.395, -0.12], [s * 0.212, 1.285, -0.185], 0.047, 0.042);
    add(SKIN, [s * 0.212, 1.285, -0.185], [s * 0.246, 1.215, -0.225], 0.033, 0.03);
    add(SKIN, [s * 0.246, 1.215, -0.225], [s * 0.262, 1.14, -0.34], 0.032, 0.027);
    add(SKIN, [s * 0.262, 1.14, -0.34], [s * 0.27, 1.09, -0.405], 0.026, 0.02);
    add(GLOVE, [s * 0.27, 1.088, -0.41], [s * 0.272, 1.072, -0.45], 0.024, 0.029);
    add(GLOVE, [s * 0.244, 1.06, -0.47], [s * 0.306, 1.06, -0.462], 0.023, 0.021);
    add(GLOVE, [s * 0.245, 1.045, -0.445], [s * 0.224, 1.042, -0.465], 0.012, 0.01);
  } else for (const s of [-1, 1]) {
    add(SHORTS, [s * 0.072, 1.015, 0.205], [s * 0.088, 1.0, 0.11], 0.1, 0.092);
    add(JERSEY, [s * 0.052, 1.09, 0.165], [s * 0.05, 1.2, 0.1], 0.1, 0.095);
    add(JERSEY, [s * 0.05, 1.2, 0.1], [s * 0.078, 1.37, -0.03], 0.095, 0.1);
    add(JERSEY, [s * 0.075, 1.415, -0.075], [s * 0.168, 1.412, -0.115], 0.074, 0.066);
    add(JERSEY, [s * 0.178, 1.405, -0.12], [s * 0.232, 1.29, -0.185], 0.058, 0.051);
    if (GUIDE) continue; // his arms can be lifted: guideArm()
    const arm = SKIN;
    add(arm, [s * 0.232, 1.29, -0.185], [s * 0.262, 1.22, -0.225], 0.041, 0.037);
    add(arm, [s * 0.262, 1.22, -0.225], [s * 0.27, 1.14, -0.34], 0.04, 0.034);
    add(arm, [s * 0.27, 1.14, -0.34], [s * 0.272, 1.09, -0.405], 0.032, 0.025);
    const hand = OTHER && s > 0 ? SKIN : GLOVE;
    add(hand, [s * 0.272, 1.088, -0.41], [s * 0.274, 1.072, -0.45], 0.029, 0.034);
    add(hand, [s * 0.242, 1.062, -0.47], [s * 0.312, 1.062, -0.462], 0.026, 0.024);
    add(hand, [s * 0.245, 1.045, -0.445], [s * 0.222, 1.042, -0.465], 0.014, 0.012);
  }
  add(JERSEY, [0, 1.42, -0.065], [0, 1.475, -0.105], WOMAN ? 0.064 : 0.075, WOMAN ? 0.05 : 0.06);
  add(SKIN, [0, 1.48, -0.105], [0, 1.57, -0.155], WOMAN ? 0.045 : 0.054, WOMAN ? 0.043 : 0.052);
  for (const x of [-0.065, 0, 0.065]) add(JERSEY, [x, 1.125, 0.243], [x, 1.18, 0.205], 0.034, 0.03); // the pockets at the back
  return sculpt(p, [-0.36, 0.85, -0.52], [0.36, 1.66, 0.34], MOBILE ? 0.016 : 0.0125, 0.05,
    (k, x, y, z) => k !== JERSEY ? k : GUIDE ? (Math.abs(y - 1.235 + 0.25 * z) < 0.012 ? 0x111b2e : (x > 0) === (y + 0.25 * z > 1.235) ? KITS.white : KITS.blue) : Math.abs(y - 0.35 * z - 1.33) < 0.012 && Math.abs(x) < 0.15 || y > 1.2 && Math.abs(Math.abs(x) - (WOMAN ? 0.203 : 0.222)) < 0.007 && y < 1.32 ? SHINE : Math.abs(x) < 0.008 && y > 1.2 ? 0x2b3335 : JERSEY,
    (x, y, z) => 0.0045 * Math.sin(y * 58 + Math.sin(x * 19) * 2.2 + z * 22) * Math.sin(x * 15 - y * 9 + 1.3) + 0.0022 * Math.sin(y * 105 - z * 60 + x * 35));
}
function guideArm(s) { // from the elbow on, one finger along the brake; it turns about the elbow
  const p = [], add = (t, a, b, ra, rb = ra) => p.push([cone(a, b, ra, rb), t]), arm = KITS.sleeve;
  add(arm, [s * 0.232, 1.29, -0.185], [s * 0.262, 1.22, -0.225], 0.041, 0.037); add(arm, [s * 0.262, 1.22, -0.225], [s * 0.27, 1.14, -0.34], 0.04, 0.034); add(arm, [s * 0.27, 1.14, -0.34], [s * 0.272, 1.09, -0.405], 0.032, 0.025);
  add(GLOVE, [s * 0.272, 1.088, -0.41], [s * 0.274, 1.072, -0.45], 0.029, 0.034); add(GLOVE, [s * 0.242, 1.062, -0.47], [s * 0.312, 1.062, -0.462], 0.026, 0.024); add(GLOVE, [s * 0.245, 1.045, -0.445], [s * 0.222, 1.042, -0.465], 0.014, 0.012);
  add(GLOVE, [s * 0.272, 1.062, -0.47], [s * 0.274, 0.995, -0.55], 0.013, 0.01);
  const g = sculpt(p, [s > 0 ? 0.16 : -0.36, 0.95, -0.6], [s > 0 ? 0.36 : -0.16, 1.36, -0.1], MOBILE ? 0.012 : 0.009, 0.03, k => k); return g.translate(-s * ELBOW[0], -ELBOW[1], -ELBOW[2]);
}
function skull() { // from the top of the neck
  const p = [], add = (t, a, b, ra, rb = ra) => p.push([cone(a, b, ra, rb), t]);
  add(FACE, [0, 0.0, 0.0], [0, 0.07, -0.03], 0.05, 0.056); if (OTHER && NEW) add(FACE, [0, -0.09, 0.055], [0, 0, 0.005], 0.052);
  add(FACE, [0, 0.135, -0.055], [0, 0.125, -0.025], 0.074, 0.078); add(FACE, [0, 0.055, -0.085], [0, 0.04, -0.105], 0.05, 0.032);
  add(FACE, [0, 0.105, -0.13], [0, 0.082, -0.146], 0.012, 0.014);
  for (const s of [-1, 1]) { add(FACE, [s * 0.078, 0.1, -0.035], [s * 0.081, 0.075, -0.043], 0.015, 0.01); add(FACE, [s * 0.05, 0.075, -0.055], [s * 0.02, 0.035, -0.1], 0.03, 0.026); add(GLOVE, [s * 0.082, 0.14, -0.055], [s * 0.058, 0.03, -0.07], 0.005); add(GLOVE, [s * 0.058, 0.03, -0.07], [0, 0.0, -0.09], 0.005); }
  add(HAIR, [0, 0.14, 0.0], [0, 0.075, 0.018], 0.082, 0.056); add(HAIR, [0, 0.07, 0.02], [0, 0.035, 0.022], 0.05, 0.036);
  if (OTHER) { add(HAIR, [0, 0.158, 0.0], [0, 0.156, -0.042], 0.086, 0.078); for (const s of [-1, 1]) add(HAIR, [s * 0.05, 0.13, 0.0], [s * 0.045, 0.15, -0.05], 0.044, 0.04); }
  if (WOMAN) for (const s of [-1, 1]) { add(HAIR, [s * 0.072, 0.135, -0.03], [s * 0.066, 0.04, 0.0], 0.022, 0.024); add(HAIR, [s * 0.03, 0.09, 0.03], [s * 0.034, 0.0, 0.05], 0.045, 0.034); }
  return sculpt(p, [-0.12, OTHER && NEW ? -0.16 : -0.07, -0.19], [0.12, 0.26, 0.12], MOBILE ? 0.01 : 0.0075, 0.022, k => k);
}
export function helmet(shell = SHELL) { // a mountain bike helmet: deep at the back, long slots, a small peak
  const g = new THREE.SphereGeometry(0.112, 44, 30, 0, Math.PI * 2, 0, 1.78), p = g.attributes.position, slot = (x, y, z) => y < 0.02 ? 0 : smooth(0.3, 0.8, Math.cos(x * 92)) * smooth(0.95, 0.72, Math.abs(z) / 0.112) * smooth(0.02, 0.05, y);
  const dark = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = slot(x, y, z); dark.push(k); p.setXYZ(i, x * 0.95, y * (1.02 - 0.12 * k) - (z > 0 ? 0.25 * z : 0), z * 1.2); }
  g.computeVertexNormals(); const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) col.setHex(shell).multiplyScalar(1 - 0.93 * dark[i]).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return mergeGeometries([paint(new THREE.SphereGeometry(0.1, 20, 6, Math.PI, Math.PI, 1.2, 0.35).scale(1.0, 0.7, 1.75).translate(0, 0.02, 0), 0x202224), (() => { const h = g.toNonIndexed(); h.deleteAttribute('uv'); return h; })()]);
}
// long hair: many flat locks laid over the back, each its own length and shade; the shader lets the head pull the top and the wind the ends
const blow = { uWind: { value: 0 }, uTurn: { value: 0 }, uT: { value: 0 } };
function longHair(high) { // high: the back of the body from Blender is higher
  const pos = [], tone = [], at = [], out = [], index = [], path = new THREE.CatmullRomCurve3(FALL.map((f, i) => V(f[0], f[1] + (high ? 0.012 * Math.min(i, 3) : 0), f[2] + (high ? 0.012 * Math.min(i, 4) : 0)))), p = V(0, 0, 0), M = 5, rnd = Math.random;
  for (let i = 0; i < LONG.locks; i++) {
    const under = i % 5 === 0, u = Math.max(-1, Math.min(1, ((i * 0.618034) % 1) * 2 - 1)), layer = under ? 0 : rnd(), end = 0.8 + 0.2 * rnd() - 0.12 * u * u, seed = rnd(), wave = 0.004 + 0.006 * rnd(), shade = under ? 0.85 : 0.88 + 0.32 * rnd() ** 2, base = pos.length / 3;
    for (let j = 0; j <= LONG.steps; j++) {
      const k = j / LONG.steps, q = k * end; path.getPoint(q, p); const py = p.y, pz = p.z;
      const f = q * (FALL.length - 1), n = Math.min(FALL.length - 2, Math.floor(f)), spread = mixed(FALL[n][3], FALL[n + 1][3], f - n), across = u * spread, round = 1 - Math.sqrt(Math.max(0, 1 - u * u * 0.8)); // it follows the round of head and back
      const cx = across + wave * Math.sin(k * 9 + seed * 6.28), cy = py - 0.012 * round, cz = pz - 0.075 * round * (1 - 0.45 * q) + 0.018 * layer * (0.4 + 0.6 * k) + 0.004, wide = LONG.wide * (1 - 0.86 * k ** 3) * (0.6 + 0.6 * seed) * (under ? 2.6 : 1);
      for (let m = 0; m < M; m++) { const a = m / M * 6.2832; pos.push(cx + Math.cos(a) * wide, cy - 0.98 + Math.sin(a) * wide * 0.12, cz - 0.18 + Math.sin(a) * wide * 0.2); at.push(q, seed); p.set(u * 0.9 + Math.cos(a) * 0.22, 0.35, 0.8 + (seed - 0.5) * 0.3).normalize(); out.push(p.x, p.y, p.z); col.setHex(HAIR).multiplyScalar(shade * (0.95 + 0.1 * Math.sin(a)) * (1 + 0.5 * k)); tone.push(col.r, col.g, col.b); }
      if (j) for (let m = 0; m < M; m++) { const o = base + (j - 1) * M, e = (m + 1) % M; index.push(o + m, o + e, o + M + m, o + e, o + M + e, o + M + m); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); g.setAttribute('aHair', new THREE.Float32BufferAttribute(at, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out, 3)); g.setIndex(index); // lit as one mass, not lock by lock
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, blow); s.vertexShader = 'attribute vec2 aHair; uniform float uWind, uTurn, uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float hk = aHair.x, free = hk * hk, held = 1.0 - smoothstep(0.02, 0.34, hk), ht = uTurn * held, hx = transformed.x, hz = transformed.z + ${(0.18 - BODY.neck[2]).toFixed(3)};
    transformed.x = hx * cos(ht) + hz * sin(ht); transformed.z = -hx * sin(ht) + hz * cos(ht) - ${(0.18 - BODY.neck[2]).toFixed(3)};
    float gust = 0.75 + 0.25 * sin(uT * 1.7 + aHair.y * 2.0), shake = sin(uT * (2.0 + 6.0 * uWind) + aHair.y * 1.6 + position.x * 14.0 - hk * 6.0);
    transformed.z += free * uWind * gust * ${LONG.lift[0].toFixed(3)} * (0.8 + 0.4 * aHair.y); transformed.y += free * uWind * gust * ${LONG.lift[1].toFixed(3)} * (0.5 + aHair.y);
    transformed.x += free * mix(${LONG.flutter[0].toFixed(3)}, ${LONG.flutter[1].toFixed(3)}, uWind) * (shake + 0.8 * sin(uT * 2.3 + hk * 2.0)); transformed.y += free * uWind * 0.012 * shake;`); };
  m.customProgramCacheKey = () => 'longhair';
  return new THREE.Mesh(g, m);
}
// a leg from the joint down along -y: ring(k) gives [radius, how far the muscle stands out behind, tone]
export function limb(len, ring) {
  const n = 30, m = 18, g = new THREE.CylinderGeometry(1, 1, 1, m, n, true), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = 0.5 - p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), [r, back, tone, fold = 0] = ring(k), q = r + fold * Math.sin(k * 44 + a * 2), out = Math.max(0, Math.sin(a));
    p.setXYZ(i, Math.cos(a) * q, -k * len, Math.sin(a) * q + back * out * out); (Array.isArray(tone) ? col.setRGB(...tone) : col.setHex(tone)).toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const h = g.toNonIndexed(); h.deleteAttribute('uv'); return h;
}
const mixed = (a, b, k) => a + (b - a) * k, bump = (k, at, w) => Math.exp(-(((k - at) / w) ** 2));

// ---------- build ----------
const wanted = new URLSearchParams(location.search).get('friend') ?? FRIEND.who, who = !FRIEND.rides ? [] : wanted === 'both' ? ['woman', 'man'] : [wanted === 'man' ? 'man' : 'woman'];
let part = FRIEND.parts.findIndex(p => -START_Z < p.to); if (part < 0) part = FRIEND.parts.length;
export const friends = part < FRIEND.parts.length ? [...(FRIEND.parts.slice(part).some(p => !p.who) || who.length > 1 ? who : []), ...(!DAY && who.length === 1 && who[0] === 'woman' && FRIEND.parts.some(p => p.who) ? ['other'] : [])].map(build) : []; const mine = p => friends.filter(f => (f.name === 'other') === (!!p.who && friends.some(q => q.name === 'other'))); // read from outside only for trying things out
export function parked(frame = 0) { // the rider's own bicycle, left standing on the road at the end; or another of this colour
  const g = new THREE.Group(); dress('man'); if (frame) FRAME = frame; if (NEW) newBicycle(g, !frame ? PAINT.red : frame === 0x4d5046 ? PAINT.sage : frame); else bicycle(g);
  g.add(new THREE.Mesh(rod([-0.04, CRANK.y - 0.03, -0.02], [-0.2, 0.03, 0.06], 0.008, METAL), painted(0.4, 0.5))); // its stand
  g.traverse(o => { o.frustumCulled = false; }); g.rotation.order = 'YXZ'; g.visible = false; return g;
}
function bicycle(g) {
  const parts = [], [back, front] = AXLES;
  for (const s of [-1, 1]) {
    parts.push(rod([s * 0.06, TYRE, back], [s * 0.035, CRANK.y, 0.08], 0.011, FRAME), rod([s * 0.06, TYRE, back], [s * 0.022, 0.8, 0.2], 0.009, FRAME));
    parts.push(rod([s * 0.055, TYRE, front], [s * 0.055, 0.72, -0.475], 0.017, METAL), rod([s * 0.055, 0.72, -0.475], [0, 0.8, -0.45], 0.016, RUBBER));
    parts.push(rod([s * 0.2, 1.045, -0.458], [s * 0.35, 1.045, -0.445], 0.017, RUBBER), rod([s * 0.2, 1.045, -0.47], [s * 0.3, 1.03, -0.515], 0.005, METAL));
  }
  parts.push(rod([0, CRANK.y, CRANK.z], [0, 0.8, 0.19], 0.018, FRAME), rod([0, CRANK.y, CRANK.z], [0, 0.82, -0.43], 0.024, FRAME), rod([0, 0.78, 0.18], [0, 0.88, -0.42], 0.019, FRAME), rod([0, 0.79, -0.445], [0, 1.02, -0.4], 0.022, FRAME));
  parts.push(rod([0, 0.79, 0.19], [0, 0.9, 0.215], 0.014, METAL), rod([0, 1.0, -0.405], [0, 1.045, -0.46], 0.018, METAL), rod([-0.21, 1.045, -0.46], [0.21, 1.045, -0.46], 0.015, METAL));
  parts.push(ball(0, 0.918, 0.27, 0.07, RUBBER, 1.05, 0.3, 1.1), ball(0, 0.922, 0.14, 0.035, RUBBER, 0.8, 0.5, 3.2)); // the saddle
  parts.push(rod([0.034, TYRE, back], [0.048, TYRE, back], 0.052, METAL, 0.03, 18), rod([0.062, 0.3, back - 0.01], [0.062, 0.21, back - 0.05], 0.022, RUBBER)); // sprockets and the arm of the gears
  g.add(new THREE.Mesh(mergeGeometries(parts), painted(0.4, 0.2)));
  const cranks = new THREE.Group(), arm = []; cranks.position.set(0, CRANK.y, CRANK.z); g.add(cranks); // turned by the feet
  arm.push(rod([0.045, 0, 0], [0.05, 0, 0], 0.085, METAL, 0.085, 24)); for (const s of [-1, 1]) arm.push(rod([s * 0.065, 0, 0], [s * 0.07, -s * CRANK.r, 0], 0.014, METAL, 0.011));
  cranks.add(new THREE.Mesh(mergeGeometries(arm), painted(0.35, 0.5)));

  const wheels = [], tyre = [paint(new THREE.TorusGeometry(TYRE - 0.028, 0.028, 10, 44).rotateY(Math.PI / 2), RUBBER), paint(new THREE.TorusGeometry(TYRE - 0.062, 0.011, 6, 40).rotateY(Math.PI / 2), METAL), rod([-0.045, 0, 0], [0.045, 0, 0], 0.02, METAL), rod([-0.03, 0, 0], [-0.027, 0, 0], 0.08, METAL, 0.08, 24)];
  for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; tyre.push(rod([(i % 2 ? 1 : -1) * 0.025, 0, 0], [0, Math.cos(a) * 0.295, Math.sin(a) * 0.295], 0.0016, METAL, 0.0016, 3)); }
  tyre.push(paint(new THREE.BoxGeometry(0.012, 0.03, 0.055).translate(0.01, 0.2, 0), [1.6, 1.2, 0.7])); // a reflector between the spokes
  const wheel = mergeGeometries(tyre), wm = painted(0.6, 0.2);
  for (const z of AXLES) { const w = new THREE.Mesh(wheel, wm); w.position.set(0, TYRE, z); g.add(w); wheels.push(w); }
  return { cranks, wheels };
}
function dull(m, k) { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uGloss = k; s.fragmentShader = 'uniform float uGloss;\n' + s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= uGloss;'); }; } // and the shine on them
function build(name) {
  dress(name);
  const friend = { name, z: 0, speed: 0, pedal: 0.6 + SEAT[name][2], rest: 1, real: true, looked: FRIEND.looks[name].filter(d => d < -START_Z).length - 1, look: 0, group: new THREE.Group(), legs: [], wheels: [], seat: who.length > 1 ? SEAT[name] : [-1.15, 0, 0], side: name === 'man' && who.length > 1 ? -1 : 1 }; // side: over which shoulder
  const g = friend.group; if (GUIDE && NEW) return buildNew(friend); const baked = !DAY && NEW && (OTHER || WOMAN); const b = baked ? newBicycle(g, PAINT.hers, true) : bicycle(g); friend.cranks = b.cranks; friend.wheels = b.wheels; if (baked) b.metal.color.setScalar(0.42);

  const cloth = covered(painted(0.72), 'cloth'), body = friend.body = new THREE.Group(), head = friend.head = new THREE.Group();
  body.position.set(0, 0.98, 0.18); if (!baked) body.add(new THREE.Mesh(torso().translate(0, -0.98, -0.18), cloth)); g.add(body); if (GUIDE) friend.arms = [-1, 1].map(s => { const m = new THREE.Mesh(guideArm(s), cloth); m.position.set(s * ELBOW[0], ELBOW[1] - 0.98, ELBOW[2] - 0.18); body.add(m); return m; });
  head.position.set(BODY.neck[0], BODY.neck[1] - 0.98, BODY.neck[2] - 0.18); head.rotation.order = 'YXZ'; body.add(head);
  const hat = baked && WOMAN && worn() || new THREE.Mesh(helmet(), painted(0.35)); if (!hat.userData.worn) { hat.material.side = THREE.DoubleSide; hat.position.set(0, 0.145, -0.03); hat.rotation.x = -0.06; }
  if (!baked || !WOMAN) head.add(new THREE.Mesh(skull(), painted(0.6))); if (!OTHER) head.add(hat); if (WOMAN) { head.scale.setScalar(0.95); const hair = longHair(baked); if (baked) hair.material.color.setScalar(0.3); body.add(hair); }

  const LEG = GUIDE ? KITS.tights : SKIN, SHOE = GUIDE ? 0xc4c6c6 : RUBBER, thigh = mergeGeometries([limb(BODY.thigh, k => k < 0.76 ? [mixed(0.1, 0.073, k / 0.76) + 0.006 * smooth(0.6, 0.76, k), 0, k > 0.735 && !GUIDE ? 0x2a2c2e : SHORTS, 0.0022] : [mixed(0.063, 0.053, (k - 0.76) / 0.24), 0, LEG]), ball(0, -BODY.thigh, -0.006, 0.053, LEG)]);
  const shin = mergeGeometries([limb(BODY.shin, k => { const sock = k > 0.66; return [mixed(0.05, 0.032, smooth(0.1, 0.8, k)) + (sock ? 0.003 : 0) + 0.004 * bump(k, 0.98, 0.1), 0.032 * bump(k, 0.29, 0.2), sock && !GUIDE ? (Math.abs(k - 0.72) < 0.02 ? 0x1c1c1c : SOCK) : LEG]; }), ball(0, -BODY.shin, 0, 0.034, GUIDE ? LEG : SOCK)]);
  const shoe = mergeGeometries([ball(0, -0.045, 0.012, 0.042, SHOE, 0.86, 1.05, 1.05), ball(0, -0.058, -0.075, 0.05, SHOE, 0.92, 0.66, 1.6), ball(0, -0.028, -0.03, 0.038, SHOE, 0.85, 0.8, 1.4), paint(new THREE.BoxGeometry(0.078, 0.014, 0.225).translate(0, -0.092, -0.055), METAL), paint(new THREE.BoxGeometry(0.03, 0.032, 0.008).translate(0, -0.045, 0.055), SHINE)]);
  const pedal = mergeGeometries([paint(new THREE.BoxGeometry(0.095, 0.018, 0.085), RUBBER), paint(new THREE.BoxGeometry(0.06, 0.014, 0.004).translate(0, 0, 0.045), [1.7, 1.0, 0.3])]), skin = painted(0.62), leather = painted(0.5);
  thigh.scale(THIN[0], 1, THIN[0]); shin.scale(THIN[1], 1, THIN[1]); if (WOMAN) shoe.scale(0.92, 0.98, 0.93);
  for (const s of [-1, 1]) {
    const l = baked ? { s, thigh: new THREE.Group(), shin: new THREE.Group(), shoe: new THREE.Mesh(shoe, leather), pedal: new THREE.Mesh(b.pedal, b.metal) } : { s, thigh: new THREE.Mesh(thigh, skin), shin: new THREE.Mesh(shin, skin), shoe: new THREE.Mesh(shoe, leather), pedal: new THREE.Mesh(pedal, leather) };
    g.add(l.thigh, l.shin, l.shoe, l.pedal); friend.legs.push(l);
  }

  if (baked) { dressRider(friend); const m = new Set(); g.traverse(o => { if (o.material?.isMeshStandardMaterial) m.add(o.material); }); friend.tones = [...m].map(q => [q.color, q.color.clone()]); friend.gloss = { value: 1 }; for (const q of m) dull(q, friend.gloss); } return lights(friend, cloth);
}
function lights(friend, cloth) { // and into the mist
  const g = friend.group; friend.red = new THREE.MeshBasicMaterial({ fog: false }); friend.streak = new THREE.MeshBasicMaterial({ fog: false });
  const tail = friend.tail = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10).scale(1.2, 1, 0.6), friend.red), streak = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), friend.streak); tail.position.set(0, 0.845, 0.235); streak.position.copy(tail.position); streak.layers.set(ONLY_MIRROR);
  friend.halo = halo([0.75, 0.03, 0.015], 2.4); friend.halo.position.set(0, 0.845, 0.3); friend.lamp = new THREE.Group(); friend.lamp.add(tail, streak, friend.halo); g.add(friend.lamp);
  friend.misty = { value: 1 }; g.traverse(o => { o.frustumCulled = false; if (o.material?.isMeshStandardMaterial && !o.material.defines?.FOG_SOME) misty(o.material, friend.misty, o.material.userData.kind ? o.material.userData.kind : o.material === cloth ? 'cloth' : o.material.customProgramCacheKey() === 'longhair' ? 'hair' : 'plain'); }); g.rotation.order = 'YXZ'; g.visible = false; scene.add(g); // the road moves it somewhere else
  return friend;
}

function buildNew(friend) { // the same bones, in the body from Blender (js/rider-baked.js)
  const g = friend.group, b = newBicycle(g, PAINT.sage, true), bare = to => { const o = new THREE.Group(); to.add(o); return o; }; friend.cranks = b.cranks; friend.wheels = b.wheels; friend.body = bare(g); friend.body.position.set(0, 0.98, 0.18); friend.head = bare(friend.body); friend.head.position.set(BODY.neck[0], BODY.neck[1] - 0.98, BODY.neck[2] - 0.18); friend.head.rotation.order = 'YXZ';
  for (const s of [-1, 1]) { const pedal = new THREE.Mesh(b.pedal, b.metal); g.add(pedal); friend.legs.push({ s, thigh: bare(g), shin: bare(g), shoe: bare(g), pedal }); }
  dressRider(friend); return lights(friend, null);
}

// ---------- each frame ----------
const hip = V(0, 0, 0), knee = V(0, 0, 0), foot = V(0, 0, 0), way = V(0, 0, 0), RED = new THREE.Color(1, 0.035, 0.02);
const bone = (m, from, to) => { m.position.copy(from); m.quaternion.setFromUnitVectors(DOWN, way.copy(to).sub(from).normalize()); };
// how far ahead they mean to be after d metres, and how much of their lights is left
const ahead = (p, d) => p.side ? mixed(FLOAT.gap, p.near, smooth(p.from + FLOAT.close[0], p.from + FLOAT.close[1], d)) + FLOAT.away * Math.max(0, (d - p.from - FLOAT.close[1] - FLOAT.stay) / (p.to - p.from - FLOAT.close[1] - FLOAT.stay)) ** FLOAT.late : RIDE.gap + (RIDE.far - RIDE.gap) * Math.min(1, Math.max(0, (d - p.from) / (p.to - p.from))) ** RIDE.bend;
const shine = (p, d) => (p.side ? smooth(p.from, p.from + FLOAT.shown, d) * (1 - smooth(p.to - 40, p.to, d)) : 1 - smooth(p.to - LIGHT.out, p.to, d));
let here = false, riding = [], lost = 0;
export function updateFriend(dt, t, z) {
  if (part >= FRIEND.parts.length) return;
  const p = FRIEND.parts[part], d = -z;
  if (d < p.from) return;
  if (!here) { here = true; riding = mine(p); for (let i = 0; i < riding.length; i++) { const f = riding[i]; f.z = z - ahead(p, d) - f.seat[1]; f.speed = bike.speed; f.group.visible = true; } }
  if (d >= p.to) { here = false; clearing.value = 0; part++; for (let i = 0; i < riding.length; i++) { riding[i].group.visible = false; R.uFriends.value[i].set(0, 1e4, 0); } return; }
  if (!DAY && !p.side && d > FLEE.from) lost += Math.max(0, FLEE.pace - bike.speed) * dt;
  const far = Math.max(ahead(p, d), Math.min(FLEE.most, ahead(p, d) + lost)), on = shine(p, d), adrift = p.side ? 1 - smooth(p.from + FLOAT.out[0], p.from + FLOAT.out[1], d) : 0;
  for (let i = 0; i < riding.length; i++) moveFriend(riding[i], R.uFriends.value[i], dt, t + friends[i].seat[2] * 3, z, far, on, adrift * (p.side ?? 0), !!p.side);
}
function turnCranks(friend, a, sway) {
  friend.cranks.rotation.x = -a;
  for (const l of friend.legs) { // the knee follows from hip and ankle
    const c = a + (l.s > 0 ? Math.PI : 0), py = CRANK.y + Math.cos(c) * CRANK.r, pz = CRANK.z - Math.sin(c) * CRANK.r, down = l.s < 0 ? friend.rest : 0, tip = (0.12 + 0.22 * Math.sin(c + 0.6)) * (1 - down) + STAND.tip * down; // standing, on the tips of the toes: the saddle is high
    l.pedal.position.set(l.s * CRANK.side, py, pz);
    foot.set(l.s * (CRANK.side + STAND.side * down), (py + 0.112 + 0.03 * tip) * (1 - down) + STAND.high * down, (pz + 0.055) * (1 - down) + STAND.z * down);
    hip.set(l.s * BODY.hip[0] - 0.012 * sway, BODY.hip[1] - l.s * 0.012 * sway - STAND.drop * friend.rest, BODY.hip[2]);
    const far = Math.min(BODY.thigh + BODY.shin - 0.002, hip.distanceTo(foot)), k = (BODY.thigh ** 2 - BODY.shin ** 2 + far * far) / (2 * far), h = Math.sqrt(Math.max(0, BODY.thigh ** 2 - k * k));
    way.copy(foot).sub(hip).normalize(); foot.copy(hip).addScaledVector(way, far); knee.copy(hip).addScaledVector(way, k); knee.y -= way.z * h; knee.z += way.y * h; knee.x += l.s * 0.018;
    bone(l.thigh, hip, knee); bone(l.shin, knee, foot); l.shoe.position.copy(foot); l.shoe.rotation.x = -tip;
  }
}
function moveFriend(friend, mark, dt, t, z, wanted, on, adrift, later) { // adrift: 0 on the road, up to 1 (right) or -1 (left) out among the trees
  const f = friend.group, gap = z - friend.z; let wish = friend.pace ?? bike.speed + (wanted + friend.seat[1] + 0.7 * Math.sin(t * 0.21) - gap) * RIDE.eager; if (friend.halt != null) wish = Math.min(friend.z > friend.halt ? Math.max(wish, 4) : 0, Math.sqrt(5 * Math.max(0, friend.z - friend.halt))); // the guide pulls over there
  friend.speed += ((friend.pace == null && bike.speed < 0.3 && wish < 1.2 && friend.halt == null ? 0 : Math.min(RIDE.top, Math.max(0, wish))) - friend.speed) * Math.min(1, dt * 2.6);
  if (friend.speed < 0.05) friend.speed = 0;
  friend.z -= friend.speed * dt; friend.pedal += dt * friend.speed * 0.62 * smooth(0.2, 1.5, friend.speed);
  friend.rest += ((friend.speed < 0.7 ? 1 : 0) - friend.rest) * Math.min(1, dt * 4); // standing: the left foot is on the road
  const go = 1 - friend.rest, a = friend.pedal, sway = Math.sin(a) * go, d = -z, looks = FRIEND.looks[friend.name];
  const way0 = friend.name === 'guide' ? null : clearLine(friend.z), want = way0 ? (way0.x - friend.seat[0]) * way0.k : friend.aside ?? 0; friend.dodge = (friend.dodge ?? 0) + (want - (friend.dodge ?? 0)) * Math.min(1, dt * (friend.name === 'guide' ? 1.6 * smooth(0, 2, friend.speed) : 4));
  f.position.set(friend.seat[0] + friend.dodge + 0.22 * Math.sin(t * 0.37) * go, 0, friend.z);
  const loose = Math.abs(adrift); if (loose) { const x = f.position.x += adrift * FLOAT.off + loose * FLOAT.roam[0] * Math.sin(t * 0.8); f.position.y = Math.max(0, hill(x, friend.z)); }
  friend.lamp.position.y = loose * (FLOAT.high + FLOAT.roam[1] * Math.sin(t * 1.3)); on *= 1 - 0.35 * loose * (0.5 + 0.5 * Math.sin(t * 2.1)); // the light hangs too high, and breathes
  const real = Math.abs(f.position.x) < ROAD_HALF + 0.6; if (real !== friend.real) { friend.real = real; for (const o of f.children) if (o !== friend.lamp) o.visible = real; } // nobody is under it until it is on the road
  f.rotation.set(0, 0.02 * Math.cos(t * 0.37) * go, -Math.atan(turnAt(friend.z) * friend.speed * friend.speed / 9.8) + sway * 0.022 + STAND.lean * friend.rest);
  friend.body.rotation.set(0.008 * Math.sin(t * 2.1), 0.03 * sway, -0.035 * sway - 0.03 * friend.rest); friend.body.position.x = -0.012 * sway; friend.body.position.y = 0.98 - STAND.drop * friend.rest;
  if (friend.looked + 1 < looks.length && d >= looks[friend.looked + 1]) { friend.looked++; friend.look = LOOK.time; }
  friend.look = Math.max(0, friend.look - dt); const turn = smooth(0, 0.55, friend.look) * smooth(LOOK.time, LOOK.time - 0.5, friend.look);
  friend.head.rotation.set(0.1 + 0.025 * Math.sin(a * 2) * go + 0.05 * Math.sin(t * 0.5) - 0.12 * turn, friend.side * LOOK.turn * turn + 0.09 * Math.sin(t * 0.31), 0.02 * sway);
  if (friend.name === 'woman') { blow.uWind.value += (Math.min(1, friend.speed / LONG.fast) - blow.uWind.value) * Math.min(1, dt * 1.5); blow.uTurn.value = friend.head.rotation.y; blow.uT.value = t % 1000; }
  for (const w of friend.wheels) w.rotation.x -= friend.speed * dt / TYRE;
  turnCranks(friend, a, sway);
  clearing.value = later ? smooth(47, 36, gap) : 0; friend.misty.value = mixed(1, FLOAT.clear, clearing.value);
  if (friend.tones) { const k = mixed(GLARE[0], 1, smooth(GLARE[1], GLARE[2], gap)); for (const [c, own] of friend.tones) c.copy(own).multiplyScalar(k); friend.gloss.value = k * k; }
  const far = smooth(9, 55, gap), burn = mixed(LIGHT.near, LIGHT.far, far) * on * (1 + loose * (FLOAT.burn - 1));
  friend.red.color.copy(RED).multiplyScalar(burn); friend.streak.color.copy(RED).multiplyScalar(burn * 0.5); friend.halo.material.uniforms.uOn.value = mixed(...LIGHT.mist, far) * on * (1 + loose * (FLOAT.burn - 1)) * (1 - 0.55 * clearing.value); friend.tail.scale.setScalar(mixed(1, LIGHT.wide, far));
  mark.set(f.position.x, real ? friend.z : 1e4, on * (1 - 0.6 * far));
}

// The man of the morning rides ahead on the way back (js/home.js).
let guide = null;
export function buildGuide() { guide = build('guide'); guide.group.userData.rides = true; guide.looked = -1; guide.group.traverse(o => { if (o.material?.isMeshStandardMaterial && !o.material.userData.paint) o.material.color.setScalar(1); }); }
export const glanceBack = () => { if (guide) guide.look = LOOK.time; };
const reach = V(0, 0, 0), raised = new THREE.Quaternion(), REST = new THREE.Quaternion(), side = V(0, 0, 0);
const passing = { near: 4.5, room: 1.3, past: 2.6 }; // metres: he keeps to his side of the road until he is so far ahead of the rider; how close he may come, and how wide he goes round
export function moveGuide(dt, t, z, how, plan, k, x) { // how: HOME.guide; plan: where he pulls over and what he points at (js/guide.js), k: how far his arm is up; x: where the rider is
  guide.pace = plan.pace; if (plan.pace == null && (!guide.group.visible || Math.abs(z - guide.z) > 60)) { guide.group.visible = true; guide.z = z - how.near - 3; guide.speed = bike.speed; guide.dodge = 0; FRIEND.looks.guide = how.looks; guide.looked = -1; while (guide.looked + 1 < how.looks.length && how.looks[guide.looked + 1] < -z) guide.looked++; }
  const ahead = z - guide.z, own = guide.seat[0]; guide.halt = plan.halt;
  if (plan.halt != null) guide.aside = z - plan.halt < 45 || ahead > passing.near ? (plan.line - own) * smooth(34, 14, guide.z - plan.halt) : 0;
  else if (ahead > passing.near) guide.aside = 0;
  else { const line = own + (guide.aside ?? 0); if (Math.abs(line - x) < passing.room) guide.aside = (x < 0 ? x + passing.past : x - passing.past) - own; }
  moveFriend(guide, R.uFriends.value[0], dt, t, z, how.near + 5 * smooth(3, 11, bike.speed) + (plan.halt != null ? 9 : 0), 0.12, 0, false);
  for (let i = 0; i < 2; i++) { // the arm on the side of what he shows
    const s = i ? 1 : -1, on = k > 0 && Math.sign(plan.dx) === s ? k : 0; side.set(s * ARM.x, ARM.y, ARM.z); reach.set(plan.dx, -0.1, plan.dz); if (reach.z > Math.abs(reach.x)) reach.z = Math.abs(reach.x); reach.normalize(); reach.y = 0.02 + 0.03 * Math.sin(t * 2.3); reach.normalize();
    if (guide.raise) guide.raise(s, reach, on); else guide.arms[i].quaternion.slerpQuaternions(REST, raised.setFromUnitVectors(side, reach), on);
  }
  if (plan.hide > 0) { guide.head.rotation.y += (1.15 - guide.head.rotation.y) * plan.hide; guide.head.rotation.x -= 0.34 * plan.hide; } // his face to the trees
  if (k > 0) { const yaw = Math.max(-1.25, Math.min(1.25, Math.atan2(-plan.dx, -plan.dz))), back = 0.5 + 0.5 * Math.sin(t * 0.9); guide.head.rotation.y += (yaw * (0.72 + 0.28 * back) - guide.head.rotation.y) * k; guide.head.rotation.x += 0.12 * k; }
}
const spot = { x: 0, z: 0, speed: 0 };
moveGuide.where = () => { if (guide) { spot.x = guide.group.position.x; spot.z = guide.z; spot.speed = guide.speed; } return spot; };
export const hideGuide = () => { guide.group.visible = false; R.uFriends.value[0].set(0, 1e4, 0); };
export const sendGuide = (z, shown) => { guide.z = z; if (shown) guide.group.visible = true; else hideGuide(); }; // where he is while he rides by himself

// A group of riders, all made from one man in other colours (js/events.js).
export function buildPack(kits) { // kits: [jersey, frame, helmet] for each
  const one = build('man'), worn = [JERSEY, FRAME, SHELL].map(c => new THREE.Color(c)), nodes = []; one.lamp.visible = false; one.group.traverse(o => { nodes.push(o); if (o.material?.isMeshStandardMaterial) o.material.color.setScalar(1); });
  return kits.map(kit => {
    const group = one.group.clone(true), copy = [], c = new THREE.Color(); group.traverse(o => { copy.push(o); }); const as = o => copy[nodes.indexOf(o)]; group.rotation.order = 'YXZ'; group.userData.rides = true;
    for (const o of copy) { const was = o.geometry?.attributes.color; if (!was || o.material.uniforms) continue; let g = null; for (let i = 0; i < was.count; i++) for (let k = 0; k < 3; k++) if (Math.abs(was.getX(i) - worn[k].r) + Math.abs(was.getY(i) - worn[k].g) + Math.abs(was.getZ(i) - worn[k].b) < 1e-4) { if (!g) { g = new THREE.BufferGeometry(); for (const n in o.geometry.attributes) g.setAttribute(n, o.geometry.attributes[n]); g.setIndex(o.geometry.index); g.setAttribute('color', was.clone()); } c.setHex(kit[k]).toArray(g.attributes.color.array, i * 3); } if (g) o.geometry = g; }
    const lamp = halo([1, 0.92, 0.78], 1.1); lamp.position.set(0, 1.03, -0.56); group.add(lamp, new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8).translate(0, 1.03, -0.53), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.4) })));
    group.traverse(o => { o.frustumCulled = false; }); group.visible = false; scene.add(group); return { group, cranks: as(one.cranks), wheels: one.wheels.map(as), body: as(one.body), head: as(one.head), legs: one.legs.map(l => ({ s: l.s, thigh: as(l.thigh), shin: as(l.shin), shoe: as(l.shoe), pedal: as(l.pedal) })), rest: 0, pedal: Math.random() * 6 };
  });
}
export function moveOne(r, dt, t, speed, look, nod) { // look: how far his head is turned; nod: 0 to 1
  r.pedal += dt * speed * 0.62; const a = r.pedal, sway = Math.sin(a); r.body.rotation.set(0.008 * Math.sin(t * 2.1), 0.03 * sway, -0.035 * sway); r.body.position.x = -0.012 * sway;
  r.head.rotation.set(0.1 + 0.025 * Math.sin(a * 2) - 0.3 * nod, look + 0.06 * Math.sin(t * 0.7 + r.pedal * 0.1), 0.02 * sway); for (const w of r.wheels) w.rotation.x -= speed * dt / TYRE; turnCranks(r, a, sway);
}
