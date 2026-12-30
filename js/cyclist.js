// The cyclist who finds the rider at the viewpoint on the morning after (js/wake.js): a man who stands, bends down and holds out a hand, seen from an arm's length.
// Sculpted in code like the friend (js/friend.js), but finer. His face stays half hidden: dark glasses, and a scarf over nose and mouth. The right hand has no glove.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOBILE, smooth } from './config.js';
import { cone, dist, melt, trace } from './melt.js';
import { covered, skeletonGlove } from './assets.js';
import { rod, ball, paint, limb } from './friend.js';
import { NEW, dressMan } from './rider-baked.js';

// ---------- config (metres; x to his right, y up, he faces -z) ----------
const FINE = MOBILE ? 1.4 : 1;                                 // how coarse the skin is
const OWN = { skin: 0x84624e, red: 0x855746, nail: 0xa58674, hair: 0x14100d, dark: 0x1b1d20, tights: 0x26292d, seam: 0x15171a, scarf: 0x24282c, glove: 0x1d1e20, sleeve: 0x1f2124, sock: 0x17181a, stripe: 0xb9bab6, shoe: 0xc4c5c1, sole: 0x2b2c2d, shell: 0x1d1f22, lens: 0x0c0f11, glare: 0x8397a6 };
let TONE = OWN, wide = 0; // what is being sculpted now: his own colours, or another man's (buildCyclist(other)), and how loose the clothes are
const KIT = { blue: 0x25436c, deep: 0x111b2e, white: 0xb6babc }; // the jersey: one half blue, the other white, turned about below the dark band
const LEG = { hip: [0.092, -0.03, 0], thigh: 0.43, shin: 0.425, ankle: 0.098 }, ARM = { at: [0.171, 0.376, 0.005], upper: 0.29, fore: 0.262 }, NECK = [0, 0.475, -0.012];
const POSE = { // the middle of the hips, how far the back leans, where the hands hang; bent: down over the rider, the left hand on the knee
  stand: { y: 0.945, z: 0, lean: 0.03, right: [0.262, 0.885, -0.05], left: [-0.262, 0.885, -0.045] },
  bent: { y: 0.77, z: 0.2, lean: 0.84, right: [0.3, 0.5, -0.4], left: [-0.17, 0.6, -0.2] },
};
const FEET = [[0.135, -0.13], [-0.135, 0.13]];                  // right, left: metres to the side and back

// ---------- shapes ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z), DOWN = V(0, -1, 0), c = new THREE.Color(), n = V(0, 0, 0), mix = (a, b, k) => a + (b - a) * k;
function skin(field, low, high, cell, tone, hollow = 0.012) { // a smooth surface over a distance field, darker where it is hollow. tone(x, y, z, normal) answers with a colour
  const { pos, index } = trace(field, low, high, cell), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), e = cell * 0.5;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2]; n.set(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize().toArray(nor, i);
    const open = Math.min(1, Math.max(0, field(x + n.x * hollow, y + n.y * hollow, z + n.z * hollow) / hollow)); c.setHex(tone(x, y, z, n)).multiplyScalar(0.42 + 0.58 * open).toArray(col, i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(index); return g;
}
const folds = (x, y, z) => 0.0045 * Math.sin(y * 52 + Math.sin(x * 19) * 2.2 + z * 22) * Math.sin(x * 15 - y * 9 + 1.3) + 0.0016 * Math.sin(y * 105 - z * 60 + x * 35);

function torso() { // from the waist (0) to the collar
  const p = []; for (const s of [-1, 1]) p.push(
    cone([s * 0.074, -0.13, 0.008], [s * 0.06, 0.12, -0.004], 0.121, 0.101), cone([s * 0.06, 0.12, -0.002], [s * 0.075, 0.31, 0.004], 0.101, 0.103), cone([s * 0.05, 0.27, -0.034], [s * 0.066, 0.32, -0.03], 0.072, 0.07),
    cone([s * 0.07, 0.388, 0.008], [s * 0.152, 0.377, 0.006], 0.066, 0.058), cone([s * 0.156, 0.374, 0.005], [s * 0.188, 0.315, 0.004], 0.058, 0.054));
  p.push(cone([0, 0.4, 0.012], [0, 0.462, -0.004], 0.075, 0.058)); for (const x of [-0.06, 0, 0.06]) p.push(cone([x, 0.02, 0.1], [x, 0.085, 0.098], 0.03, 0.027)); // the collar, and the pockets at the back
  const field = (x, y, z) => { let d = 9; for (const q of p) d = melt(d, dist(q, x, y, z), 0.055); d -= wide; return Math.max(d < 0.05 ? d + 0.55 * folds(x, y, z) : d, -0.085 - y + 0.012 * Math.min(1, Math.abs(x) / 0.12)); }; // cut off straight at the hem
  return skin(field, [-0.29, -0.18, -0.17], [0.29, 0.54, 0.17], 0.0095 * FINE, () => 0xffffff, 0.022); // its colours: jersey()
}
function jersey(mat) { // the colours are drawn for every dot of the screen, so that their edges stay sharp; vO: metres, as in torso()
  const cloth = mat.onBeforeCompile, tint = k => { const c = new THREE.Color(KIT[k]); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  mat.onBeforeCompile = (s, r) => { cloth(s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float e = max(0.0012, fwidth(vO.y)), ax = abs(vO.x), side = smoothstep(-e, e, vO.x), front = step(vO.z, 0.0);
      float low = smoothstep(e, -e, vO.y - 0.225 - vO.x * 0.1), white = mix(1.0 - side, side, low) * smoothstep(0.158 + e, 0.158 - e, ax + 0.1 * max(0.0, 0.1 - vO.y));
      vec3 dye = mix(mix(${tint('blue')}, ${tint('deep')}, smoothstep(0.1, -0.06, vO.y)), ${tint('white')} * (0.8 + 0.2 * smoothstep(-0.06, 0.16, vO.y)), white);
      dye = mix(dye, ${tint('deep')}, smoothstep(e, -e, abs(vO.y - 0.225 - vO.x * 0.1) - 0.011) * smoothstep(0.158 + e, 0.158 - e, ax));
      dye = mix(dye, ${tint('deep')}, max(smoothstep(-e, e, vO.y - 0.446), max(smoothstep(e, -e, ax - 0.0028) * front, smoothstep(e, -e, vO.y + 0.058))));
      diffuseColor.rgb *= dye; }`); };
  mat.customProgramCacheKey = () => 'jersey'; return mat;
}
function roadHelmet() { // smooth and black, with five rows of long openings
  const g = new THREE.SphereGeometry(0.11, MOBILE ? 96 : 144, MOBILE ? 48 : 72, 0, Math.PI * 2, 0, 1.74), p = g.attributes.position, tone = new Float32Array(p.count * 3), hole = new THREE.Color(0x030303);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), row = Math.round(x / 0.033), off = Math.abs(x - row * 0.033), reach = Math.abs(row) > 2 ? 0 : 1, rib = Math.abs(z + 0.012 * Math.abs(row) - 0.012);
    const k = reach * smooth(0.0098, 0.006, off) * smooth(0.1, 0.086, Math.abs(z)) * smooth(0.005, 0.011, rib) * smooth(0.026, 0.04, y); // open
    p.setXYZ(i, x * 0.96 * (1 - 0.1 * k), y * (0.97 - 0.14 * k) - (z > 0 ? 0.22 * z : 0), z * 1.24 * (1 - 0.06 * k)); c.setHex(y < 0.004 ? TONE.dark : TONE.shell).lerp(hole, k).toArray(tone, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); g.computeVertexNormals(); return g;
}
function shoeForm() { // from the ankle; the toes point to -z
  const p = [cone([0, 0.004, 0.006], [0, -0.05, 0.02], 0.037, 0.037), cone([0, -0.012, -0.004], [0, -0.05, -0.075], 0.036, 0.034), cone([0, -0.062, 0.022], [0, -0.066, -0.08], 0.034, 0.044), cone([0.004, -0.066, -0.08], [-0.004, -0.07, -0.135], 0.043, 0.03)];
  return skin((x, y, z) => { let d = 9; for (const q of p) d = melt(d, dist(q, x, y, z), 0.022); const over = 0.0018 * smooth(0.004, 0.002, Math.abs(((z * 0.8 - y * 0.6 + 1) % 0.03) - 0.015)) * (z < -0.02 && z > -0.1 && y > -0.06 ? 1 : 0); return Math.max(d - over, -0.092 - y); }, [-0.07, -0.1, -0.19], [0.07, 0.05, 0.08], 0.0055 * FINE, (x, y, z) => y < -0.079 ? TONE.sole : y > 0.012 ? TONE.sock : TONE.shoe, 0.012);
}
function hips() { // from the waist down into the legs
  const p = []; for (const s of [-1, 1]) p.push(cone([s * 0.055, 0.03, 0.006], [s * 0.07, -0.02, 0.016], 0.094, 0.1), cone([s * 0.082, -0.03, 0.01], [s * 0.095, -0.12, -0.004], 0.092, 0.084));
  return skin((x, y, z) => { let d = 9; for (const q of p) d = melt(d, dist(q, x, y, z), 0.035); d -= wide * 0.7; return d + 0.5 * folds(x, y, z); }, [-0.2, -0.22, -0.13], [0.2, 0.14, 0.14], 0.01 * FINE, () => TONE.tights, 0.03);
}
function head() { // from the bottom of the neck
  const bare = [], hair = [], scarf = [], both = (list, a, b, ra, rb) => { for (const s of [-1, 1]) list.push(cone([s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], ra, rb)); };
  bare.push(cone([0, 0.185, 0.03], [0, 0.18, -0.02], 0.082, 0.078), cone([0, 0.128, -0.101], [0, 0.094, -0.113], 0.008, 0.0105));
  both(bare, [0.03, 0.175, -0.05], [0.026, 0.19, -0.045], 0.048, 0.046); both(bare, [0.043, 0.112, -0.06], [0.052, 0.12, -0.03], 0.029, 0.03); both(bare, [0.009, 0.09, -0.108], [0.01, 0.092, -0.1], 0.0075, 0.008);
  both(bare, [0.03, 0.147, -0.092], [0.046, 0.146, -0.078], 0.0105, 0.01); both(bare, [0.079, 0.125, 0.006], [0.077, 0.088, -0.002], 0.0125, 0.0085); both(bare, [0.052, 0.06, -0.035], [0.02, 0.035, -0.075], 0.028, 0.024);
  hair.push(cone([0, 0.175, 0.045], [0, 0.1, 0.045], 0.076, 0.054)); both(hair, [0.068, 0.15, 0.0], [0.069, 0.125, 0.006], 0.014, 0.011);
  scarf.push(cone([0, 0.118, -0.102], [0, 0.092, -0.113], 0.011, 0.0145), cone([0, 0.082, -0.098], [0, 0.03, -0.072], 0.028, 0.03), cone([0, -0.03, 0.006], [0, 0.07, -0.008], 0.062, 0.062)); both(scarf, [0.056, 0.082, -0.028], [0.02, 0.05, -0.078], 0.032, 0.03); both(scarf, [0.053, 0.056, -0.03], [0.021, 0.034, -0.077], 0.0345, 0.031); both(scarf, [0.05, 0.075, 0.0], [0.045, 0.02, 0.005], 0.034, 0.034);
  const near = (list, k, x, y, z) => { let d = 9; for (const q of list) d = melt(d, dist(q, x, y, z), k); return d; }, cloth = (x, y, z) => { const top = y - 0.104 + 0.16 * Math.max(0, z + 0.06) - 0.35 * Math.max(0, -z - 0.095); return Math.max(near(scarf, 0.03, x, y, z) - 0.001 + 0.001 * Math.sin(y * 190 + x * 40 * Math.sin(y * 30) + z * 60), top); }; // the scarf ends on the ridge of the nose
  const field = (x, y, z) => Math.min(melt(near(bare, 0.016, x, y, z), near(hair, 0.02, x, y, z) + 0.0012 * Math.sin(x * 420) * Math.sin(y * 390 + z * 300), 0.004), cloth(x, y, z));
  return skin(field, [-0.11, -0.1, -0.155], [0.11, 0.285, 0.14], 0.0046 * FINE, (x, y, z) => { const f = near(bare, 0.016, x, y, z), h = near(hair, 0.02, x, y, z), s = cloth(x, y, z); return s < Math.min(f, h) + 0.0006 ? TONE.scarf : h < f + 0.001 ? TONE.hair : y > 0.15 && y < 0.164 && z < -0.06 && Math.abs(x) > 0.016 && Math.abs(x) < 0.058 ? TONE.hair : Math.abs(x) > 0.078 ? TONE.red : TONE.skin; });
}
function glasses() { // one wide dark lens; the pale sky lies on its upper half
  const g = new THREE.CylinderGeometry(0.0845, 0.08, 0.058, 40, 8, true, Math.PI - 1.02, 2.04), p = g.attributes.position, sky = new THREE.Color(TONE.glare), col = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.abs(x) / 0.07, low = y < 0 ? smooth(0.32, 0.02, a) * 0.016 : 0; c.setHex(TONE.lens).lerp(sky, 0.62 * smooth(-0.006, 0.024, y + 0.006 * Math.sin(x * 55)) * (1 - 0.5 * a)); col.push(c.r, c.g, c.b); p.setXYZ(i, x * 0.97, 0.13 + y * (1 - 0.35 * a * a) + low, p.getZ(i) * 1.12 - 0.026); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const lens = g.toNonIndexed(); lens.deleteAttribute('uv');
  const parts = [lens]; for (const s of [-1, 1]) parts.push(rod([s * 0.068, 0.142, -0.075], [s * 0.082, 0.136, 0.01], 0.0032, TONE.dark, 0.0026, 6)); parts.push(rod([-0.05, 0.154, -0.103], [0.05, 0.154, -0.103], 0.0028, TONE.dark, 0.0028, 6));
  return mergeGeometries(parts);
}

// A right hand. The forearm comes down along y to the wrist at 0, the fingers point to -y, the palm looks to -z and the thumb to x. grip: 0 held out open, 1 closed round a wrist.
const FINGER = [[0.031, 0.0092, [0.043, 0.027, 0.022]], [0.0105, 0.0095, [0.047, 0.03, 0.023]], [-0.0105, 0.009, [0.044, 0.028, 0.022]], [-0.03, 0.008, [0.035, 0.022, 0.019]]];
function handForm(grip) {
  const fingers = [], palm = [], tips = [], lines = [];
  FINGER.forEach(([x, r, long], i) => {
    let at = [x, -0.094 + 0.006 * Math.abs(i - 1.2), 0.002]; const spread = (1.4 - i) * 0.075 * (1 - grip), bends = [mix(0.16, 1.0, grip) + 0.05 * i, mix(0.24, 1.0, grip), mix(0.2, 0.62, grip)]; let a = 0; const f = [];
    palm.push(cone([x * 0.62, -0.008, 0], at, 0.0135, r + 0.0022)); const wrist = [x * 0.62, -0.012, 0.0125], first = [at[0], at[1], at[2] + r + 0.002]; lines.push([wrist, first]);
    long.forEach((l, j) => { a += bends[j]; const to = [at[0] + spread * l, at[1] - Math.cos(a) * l, at[2] - Math.sin(a) * l]; f.push(cone(at, to, r * (1 - 0.07 * j), r * (0.93 - 0.08 * j))); const out = r * (0.97 - 0.07 * j), up = p => [p[0], p[1] - Math.sin(a) * out, p[2] + Math.cos(a) * out]; lines.push([up(at), up(to)]); at = to; });
    tips.push([at[0], at[1] - Math.sin(a) * r * 0.75 + Math.cos(a) * 0.001, at[2] + Math.cos(a) * r * 0.75, r]); fingers.push(f);
  });
  const T = [[0.02, -0.022, -0.012], [mix(0.05, 0.04, grip), mix(-0.054, -0.056, grip), mix(-0.03, -0.045, grip)], [mix(0.066, 0.034, grip), mix(-0.083, -0.076, grip), mix(-0.041, -0.074, grip)], [mix(0.073, 0.014, grip), mix(-0.107, -0.084, grip), mix(-0.049, -0.094, grip)]], thumb = [cone(T[0], T[1], 0.0165, 0.0125), cone(T[1], T[2], 0.0118, 0.0105), cone(T[2], T[3], 0.0105, 0.0085)];
  for (let j = 0; j < 3; j++) lines.push([T[j], T[j + 1]].map(p => [p[0] + 0.010, p[1] + 0.003, p[2] + 0.004]));
  tips.push([T[3][0] + 0.007, T[3][1], T[3][2] + 0.003, 0.009]);
  palm.push(cone([0.021, -0.028, -0.01], [0.03, -0.055, -0.016], 0.0165, 0.0165), cone([-0.022, -0.03, -0.008], [-0.027, -0.068, -0.009], 0.0155, 0.014)); for (const s of [-1, 1]) palm.push(cone([s * 0.0125, wide ? 0.012 : 0.055, 0], [s * 0.0125, -0.006, 0], 0.0212, 0.0195));
  const field = (x, y, z) => { let p = 9, f = 9; for (const q of palm) p = melt(p, dist(q, x, y, z), 0.012); for (const g of fingers) { let d = 9; for (const q of g) d = melt(d, dist(q, x, y, z), 0.003); f = melt(f, d, 0.0012); } let t = 9; for (const q of thumb) t = melt(t, dist(q, x, y, z), 0.005); return melt(melt(p, f, 0.008), t, 0.011); };
  return { field, tips, lines };
}
const LOW = [-0.062, -0.232, -0.142], HIGH = [0.096, 0.075, 0.034];
function bareHand(grip) {
  const { field, tips } = handForm(grip);
  return skin((x, y, z) => field(x, y, z) + (z > 0 ? 0.0006 * Math.sin(x * 210) * Math.sin(y * 60 + 1) : 0), LOW, HIGH, 0.0031 * FINE, (x, y, z, m) => { for (const t of tips) if (Math.hypot(x - t[0], y - t[1], z - t[2]) < t[3] * 0.62) return TONE.nail; return m.z < -0.35 || y < -0.13 ? TONE.red : TONE.skin; }, 0.007);
}
export function gloved(grip, plain = false) { // the same hand in a riding glove; plain: his own, otherwise the rider's, with the red bones on it
  const { field, lines } = handForm(grip), f = (x, y, z) => field(x, y, z) - 0.0018 - (y > 0.018 && y < 0.05 ? 0.0032 : 0);
  const g = skin(f, LOW, HIGH, 0.0031 * FINE, (x, y) => y > 0.018 ? 0x151517 : plain ? TONE.glove : 0x2b2b2d, 0.007); if (plain) return g;
  const at = p => V(...p), bones = lines.map(([a, b]) => { const p = at(a).lerp(at(b), 0.13), q = at(a).lerp(at(b), 0.87), m = p.clone().lerp(q, 0.5); for (const w of [p, q, m]) for (let i = 0; i < 3; i++) { const e = 0.0008, d = f(w.x, w.y, w.z); n.set(f(w.x + e, w.y, w.z) - f(w.x - e, w.y, w.z), f(w.x, w.y + e, w.z) - f(w.x, w.y - e, w.z), f(w.x, w.y, w.z + e) - f(w.x, w.y, w.z - e)).normalize(); w.addScaledVector(n, -d); } return [p, q, m]; });
  return { geometry: g, bones };
}
export const standard = (roughness, o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, ...o });

// ---------- build ----------
export const GRIPS = [0, 0.5, 1];                              // the hand is made three times, from open to closed
export const pickGrip = (hands, grip) => { const k = Math.round(grip * (hands.length - 1)); for (let i = 0; i < hands.length; i++) hands[i].visible = i === k; };
export const shade = () => { const w = 64, k = document.createElement('canvas'); k.width = k.height = w; const g = k.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.5, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, opacity: 0.55 }); }; // the soft dark under what stands on the ground
const FRESH = () => ({ legs: [], arms: [], k: 0, reach: 0, grip: 0, look: { yaw: 0, pitch: 0, tilt: 0 }, hand: V(0, 0, 0), axis: V(0, 1, 0), thumb: V(0, 1, 0), hold: 0, step: 0, left: V(0, 0, 0), leftReach: 0, leftAxis: V(0, 1, 0), leftThumb: V(1, 0, 0) });
export function buildCyclist(other = null) { // other: { tone, wide, shirt(material), hat(skull, add), eyes }: another man of the same build, see js/officer.js
  if (NEW && !other) return buildNew(); TONE = other ? { ...OWN, ...other.tone } : OWN; wide = other?.wide ?? 0; const plain = !!other;
  const g = new THREE.Group(), trunk = new THREE.Group(), pelvis = new THREE.Group(), skull = new THREE.Group(), cloth = covered(standard(0.85), 'cloth'), flesh = standard(0.55), dull = standard(0.6), add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  g.rotation.order = skull.rotation.order = 'YXZ'; g.add(pelvis); pelvis.add(trunk); trunk.position.y = 0.055;
  add(pelvis, hips(), cloth); add(trunk, torso(), (other?.shirt ?? jersey)(covered(standard(0.8), 'cloth'))); trunk.add(skull); skull.position.set(...NECK); add(skull, head(), flesh); if (plain) other.hat(skull, add); else {
  add(skull, glasses(), standard(0.12, { metalness: 0.1, side: THREE.DoubleSide }));
  const hat = add(skull, roadHelmet(), standard(0.32, { side: THREE.DoubleSide })); hat.position.set(0, 0.192, -0.004); hat.rotation.x = -0.05; hat.scale.setScalar(1.0);
  const strap = add(skull, mergeGeometries([-1, 1].flatMap(s => [rod([s * 0.09, 0.19, -0.03], [s * 0.079, 0.075, -0.018], 0.004, TONE.dark), rod([s * 0.09, 0.19, 0.05], [s * 0.079, 0.075, -0.018], 0.004, TONE.dark), rod([s * 0.079, 0.075, -0.018], [s * 0.035, 0.012, -0.058], 0.004, TONE.dark)])), dull); strap.name = 'strap';
  }
  const thigh = mergeGeometries([limb(LEG.thigh, k => [mix(0.091, 0.054, k) + wide * k * 1.4, 0, TONE.tights, 0.001 + 0.0012 * smooth(0.8, 1, k) + wide * 0.12]), ball(0, -LEG.thigh, -0.001, 0.0542 + wide * 1.4, TONE.tights)]); // long tights
  const shin = mergeGeometries([limb(LEG.shin, k => { const sock = k > (plain ? 0.62 : 0.86); if (plain) return sock ? [mix(0.056, 0.044, smooth(0.62, 0.95, k)), 0.008, TONE.sock, 0.0008] : [0.0535 + wide * 1.4 + 0.012 * smooth(0.3, 0.55, k) - 0.02 * smooth(0.56, 0.62, k), 0.008, TONE.tights, 0.003]; return [mix(0.0535, 0.033, smooth(0.1, 0.8, k)) + 0.009 * Math.exp(-(((k - 0.27) / 0.16) ** 2)) + (sock ? 0.0025 : 0), 0.02 * Math.exp(-(((k - 0.27) / 0.18) ** 2)), k > 0.845 ? sock ? TONE.sock : TONE.seam : TONE.tights, sock ? 0 : 0.0009]; }), ...(plain ? [] : [0.9]).map(k => paint(new THREE.CylinderGeometry(0.0375, 0.0372, 0.007, 24, 1, true).translate(0, -LEG.shin * k, 0), TONE.stripe)), ball(0, -LEG.shin, 0, 0.037, TONE.sock)]);
  const shoe = shoeForm();
  const upper = limb(ARM.upper, k => plain ? [mix(0.057, 0.047, k) + wide * 0.8, 0, TONE.sleeve, 0.0028] : k < 0.66 ? [mix(0.057, 0.05, k / 0.66) + 0.003 * smooth(0.5, 0.66, k), 0, k > 0.6 ? KIT.white : KIT.blue, 0.0015] : [mix(0.043, 0.039, (k - 0.66) / 0.34), 0, TONE.sleeve]), fore = mergeGeometries([ball(0, 0, 0, 0.0393 + (plain ? 0.0077 + wide * 0.8 : 0), TONE.sleeve), limb(ARM.fore, k => plain ? k < 0.9 ? [mix(0.047, 0.036, k) + wide * 0.8, 0, TONE.sleeve, 0.0024] : [0.0385 + wide * 0.4, 0, TONE.seam] : [mix(0.039, 0.0285, smooth(0.15, 1, k)) + 0.004 * Math.exp(-(((k - 0.2) / 0.16) ** 2)), 0, TONE.sleeve, 0.0009])]); // sun sleeves on arms and legs
  const man = { ...FRESH(), group: g, pelvis, trunk, skull }; 
  for (const s of [1, -1]) {
    man.legs.push({ s, thigh: add(g, thigh, cloth), shin: add(g, shin, cloth), shoe: add(g, shoe, dull) });
    const wrist = new THREE.Group(); g.add(wrist); if (plain) add(wrist, ball(0, 0.02, 0, 0.0345, TONE.seam, 1, 1, 0.95), dull); const hands = s > 0 ? GRIPS.map(k => add(wrist, bareHand(k), flesh)) : [plain ? add(wrist, bareHand(-0.18), flesh) : add(wrist, gloved(0.42, true), standard(0.7))]; if (s < 0) wrist.scale.x = -1;
    man.arms.push({ s, upper: add(g, upper, cloth), fore: add(g, fore, flesh), wrist, hands });
  }
  const dark = shade(), under = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0).rotateX(-Math.PI / 2), dark); under.position.y = 0.012; under.renderOrder = 1; g.add(under);
  const mats = new Set(); g.traverse(o => { o.frustumCulled = false; if (o.material && o.material !== dark) mats.add(o.material); }); man.mats = [...mats]; g.visible = false; pose(man, 0); return man; // mats: to stand in the light or against it
}

function buildNew() { // the same bones, in the body from Blender (js/rider-baked.js)
  const g = new THREE.Group(), bare = to => { const o = new THREE.Group(); to.add(o); return o; }, pelvis = bare(g), trunk = bare(pelvis), skull = bare(trunk); g.rotation.order = skull.rotation.order = 'YXZ'; trunk.position.y = 0.055; skull.position.set(...NECK);
  const man = { ...FRESH(), group: g, pelvis, trunk, skull }; for (const s of [1, -1]) { man.legs.push({ s, thigh: bare(g), shin: bare(g), shoe: bare(g) }); const wrist = bare(g); if (s < 0) wrist.scale.x = -1; man.arms.push({ s, upper: bare(g), fore: bare(g), wrist, hands: [] }); }
  dressMan(man, GRIPS.length); const under = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0).rotateX(-Math.PI / 2), shade()); under.position.y = 0.012; under.renderOrder = 1; under.frustumCulled = false; g.add(under); g.visible = false; pose(man, 0); return man;
}

// ---------- pose ----------
const a = V(0, 0, 0), b = V(0, 0, 0), mid = V(0, 0, 0), way = V(0, 0, 0), pole = V(0, 0, 0), M = new THREE.Matrix4(), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), S = V(0, 0, 0), q = new THREE.Quaternion();
const bone = (m, from, to) => { m.position.copy(from); m.quaternion.setFromUnitVectors(DOWN, way.copy(to).sub(from).normalize()); };
function bend(from, to, la, lb, out) { // the knee or elbow between two joints, on the side of `out`; pulls `to` in when it is out of reach
  way.copy(to).sub(from); const far = Math.min(la + lb - 0.004, way.length()); way.normalize(); to.copy(from).addScaledVector(way, far);
  const k = (la * la - lb * lb + far * far) / (2 * far), h = Math.sqrt(Math.max(0, la * la - k * k)); pole.copy(out).addScaledVector(way, -out.dot(way)).normalize();
  return mid.copy(from).addScaledVector(way, k).addScaledVector(pole, h);
}
export const turnHand = (o, y, thumb) => { Y.copy(y).normalize(); X.copy(thumb).addScaledVector(Y, -thumb.dot(Y)).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); o.quaternion.setFromRotationMatrix(M); }; // y: from the wrist to the elbow
const KNEE = V(0, 0, 0), HANG = V(0, 0, 0);
export function shoulder(man, i, out) { const s = man.arms[i].s; out.set(s * ARM.at[0], ARM.at[1], ARM.at[2]).applyQuaternion(man.trunk.quaternion).add(man.trunk.position); return out.add(man.pelvis.position); } // in his own space
export function pose(man, t) { // k: 0 upright, 1 bent down; reach: how far the right hand has gone from where it hangs to `hand` (his own space); hold: how far it is turned to `axis` and `thumb`
  const k = man.k, A = POSE.stand, B = POSE.bent, breath = Math.sin(t * 1.5), sway = 0.006 * Math.sin(t * 0.7);
  man.pelvis.position.set(sway, mix(A.y, B.y, k), mix(A.z, B.z, k)); man.trunk.rotation.set(-mix(A.lean, B.lean, k) - 0.006 * breath, man.look.yaw * 0.18, -sway * 1.5); man.pelvis.rotation.x = 0;
  man.skull.rotation.set(man.look.pitch + mix(0, 0.22, k) + 0.012 * Math.sin(t * 0.9), man.look.yaw * 0.82 + 0.02 * Math.sin(t * 0.43), man.look.tilt);
  man.legs.forEach((l, i) => {
    const lift = man.step * (i ? Math.max(0, Math.sin(man.stride)) : Math.max(0, -Math.sin(man.stride))) || 0; a.set(l.s * LEG.hip[0], LEG.hip[1], LEG.hip[2]).add(man.pelvis.position); b.set(FEET[i][0], LEG.ankle + 0.07 * lift, FEET[i][1] + 0.05 * lift);
    bend(a, b, LEG.thigh, LEG.shin, KNEE.set(l.s * 0.25, 0.1, -1)); bone(l.thigh, a, mid); bone(l.shin, mid, b); l.shoe.position.copy(b); l.shoe.rotation.set(-0.3 * lift, -l.s * 0.2, 0);
  });
  man.arms.forEach((l, i) => {
    const hang = i ? A.left : A.right, down = i ? B.left : B.right; shoulder(man, i, S); b.set(mix(hang[0], down[0], k), mix(hang[1], down[1], k) + 0.004 * breath, mix(hang[2], down[2], k)); if (!i) b.lerp(man.hand, man.reach); else if (man.leftReach) b.lerp(man.left, man.leftReach);
    bend(S, b, ARM.upper, ARM.fore, i && man.leftReach ? HANG.set(-0.3, -1, 0.2) : HANG.set(l.s * 0.5, -0.5, 0.75)); bone(l.upper, S, mid); bone(l.fore, mid, b);
    l.wrist.position.copy(b); way.copy(mid).sub(b).normalize(); turnHand(l.wrist, way, HANG.set(-l.s * (1 - man.reach * (i ? 0 : 1)) * 0.6, i ? 0 : man.reach * 0.9, -1)); if (l.s < 0) { if (man.leftReach) turnHand(l.wrist, man.leftAxis, man.leftThumb); else l.wrist.rotateY(Math.PI); }
    if (!i && man.hold > 0) { q.copy(l.wrist.quaternion); turnHand(l.wrist, man.axis, man.thumb); l.wrist.quaternion.slerp(q, 1 - man.hold); }
  });
  pickGrip(man.arms[0].hands, man.grip);
}
