// The same trick again, and now something does come out: red eyes low beside the road, seen late, then a hare leaps across right in
// front of the wheel and the bicycle nearly goes down (upset() in js/balance.js). One of them at km 18. At km 22 four pairs of eyes: two leap,
// left and right at once; the third is a hare that stays; the fourth is no hare, and the edge of the lamp shows what it is for an instant.
// js/story.js says where (RABBITS).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hill, smooth } from './config.js';
import { scene } from './core.js';
import { cone, dist, melt, trace } from './melt.js';
import { clearer, crouch, mood } from './dread.js';
import { redEyes } from './owl.js';
import { glimpsed, place, play, scurry } from './sound.js';
import { bike } from './bike.js';
import { upset } from './balance.js';
import { RABBITS } from './story.js';
import { wild } from './wild.js';

// ---------- config ----------
const SEEN = 37, SHOWN = 3.5;              // metres still to go when the eyes open: half as far as at the owl; how many metres before its leap the lamp finds the body
const LEAP = { from: 4.9, ahead: 4.2, long: 2.7, high: 0.62, gone: 8.5 }; // metres from the centre line where it sits; metres before the wheel when it crosses the rider's line; length and height of a bound; where the dark has it
const SLOWED = 0.88;                       // share of the speed the rider keeps on average once the first has made the bicycle stagger
const SHE = { off: 4.2, from: 13.5, to: 3.6, clear: 0.42, size: 1.12, catch: [[0, 0], [0.12, 1], [0.27, 1], [0.37, 0.12], [0.46, 0.12], [0.58, 1], [0.72, 1], [1.05, 0]], gap: 0.05 }; // the fourth: metres from the centre line, near enough to stay in the picture of an upright phone; seen between these metres, how clear, how large, how the edge of the lamp catches her twice (seconds, share), half the distance between her eyes once she is near
const SIZE = 1.75, FEAR = 0.7, STILL = 1.6;  // larger than life; how much it frightens; seconds of silence after it
const LIDS = [[0, 0], [0.12, 1], [0.95, 1], [1.06, 0], [1.3, 0], [1.42, 1], [2.6, 1], [2.72, 0], [3.5, 0]]; // eyes open (1) and shut (0), in seconds, over and over

const tint = (g, paint) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { paint(c, p.getX(i), p.getY(i), p.getZ(i)); c.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const skin = (cones, low, high, cell, k) => { const { pos, index } = trace((x, y, z) => { let d = 9; for (const c of cones) d = melt(d, dist(c, x, y, z), k); return d + 0.0016 * Math.sin(x * 420 + y * 190) * Math.sin(y * 350 - z * 260); }, low, high, cell), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g; };

// ---------- the hare; it faces +x, its feet at 0 ----------
const shapes = {}, TONE = wild.hare ? 0.62 : 1; let fur, shadow; // the parts are made once and shared by all of them
if (wild.hare) { Object.assign(shapes, wild.hare.parts); fur = clearer(wild.hare.coat(1)); } // made whole: each piece is moved back to its own joint in makeHare()
else {
  const BACK = new THREE.Color(0x4a3a2a), DUSK = new THREE.Color(0x2a2019), PALE = new THREE.Color(0x877a68), INNER = new THREE.Color(0x6a4a3e), BLACK = new THREE.Color(0x040303); fur = clearer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  const coat = (c, x, y, z) => c.copy(BACK).lerp(DUSK, 0.25 + 0.5 * smooth(0.14, 0.24, y) + 0.22 * Math.abs(Math.sin(x * 6131 + y * 9173 + z * 7919))); // darker along the back, flecked
  const body = tint(skin([cone([-0.13, 0.15, 0], [0.02, 0.165, 0], 0.092, 0.075), cone([0.02, 0.165, 0], [0.12, 0.17, 0], 0.075, 0.056), cone([-0.13, 0.12, 0.05], [-0.06, 0.09, 0.066], 0.062, 0.034), cone([-0.13, 0.12, -0.05], [-0.06, 0.09, -0.066], 0.062, 0.034), cone([-0.215, 0.19, 0], [-0.24, 0.215, 0], 0.03, 0.022)], [-0.29, 0.02, -0.13], [0.2, 0.27, 0.13], 0.0095, 0.03),
    (c, x, y, z) => { coat(c, x, y, z).lerp(PALE, smooth(0.12, 0.08, y)); if (x < -0.215) c.copy(PALE); });
  const skull = skin([cone([-0.01, 0, 0], [0.045, 0.004, 0], 0.045, 0.036), cone([0.045, 0.002, 0], [0.085, -0.01, 0], 0.034, 0.022), cone([-0.05, -0.03, 0], [0, 0, 0], 0.04, 0.04)], [-0.11, -0.09, -0.06], [0.12, 0.06, 0.06], 0.006, 0.018);
  const ears = [-1, 1].map(s => skin([cone([-0.012, 0.03, s * 0.018], [-0.03, 0.1, s * 0.03], 0.011, 0.017), cone([-0.03, 0.1, s * 0.03], [-0.052, 0.185, s * 0.036], 0.017, 0.005)], [-0.08, 0.005, s * 0.03 - 0.035], [0.02, 0.2, s * 0.03 + 0.035], 0.005, 0.012));
  const face = tint(mergeGeometries([skull, ...ears]), (c, x, y, z) => { coat(c, x, y, z).lerp(PALE, smooth(-0.005, -0.03, y)); if (y > 0.05) c.lerp(x > -0.01 - (y - 0.03) * 0.25 ? INNER : DUSK, 0.6); if (y > 0.16) c.copy(BLACK); });
  const beads = [-1, 1].map(s => { const g = new THREE.SphereGeometry(0.0085, 8, 6).translate(0.04, 0.014, s * 0.034); g.deleteAttribute('uv'); return tint(g, c => c.copy(BLACK)); });
  const leg = (pts, r) => tint(mergeGeometries([-1, 1].map(s => skin(pts.slice(1).map((p, i) => cone([...pts[i], s * r[3]], [...p, s * r[3]], r[i], r[i + 1])), [-0.17, -0.2, s * r[3] - 0.05], [0.17, 0.05, s * r[3] + 0.05], 0.0075, 0.012))), coat);
  shapes.body = body; shapes.head = mergeGeometries([face, ...beads]);
  shapes.front = (leg([[0, 0], [0.02, -0.08], [0.045, -0.135]], [0.026, 0.016, 0.013, 0.032]));
  shapes.hind = (leg([[0, 0], [-0.045, -0.075], [0.06, -0.105]], [0.044, 0.022, 0.015, 0.055]));
}
{
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const soft = g.createRadialGradient(32, 32, 2, 32, 32, 31); soft.addColorStop(0, 'rgba(0,0,0,0.95)'); soft.addColorStop(0.45, 'rgba(0,0,0,0.6)'); soft.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = soft; g.fillRect(0, 0, 64, 64);
  shadow = new THREE.CanvasTexture(c); shapes.shade = new THREE.PlaneGeometry(0.6, 0.32).rotateX(-Math.PI / 2);
}
function makeHare() {
  const all = new THREE.Group(), trunk = new THREE.Group(), part = (g, x, y) => { const o = new THREE.Group(); const m = new THREE.Mesh(g, fur); if (wild.hare) m.position.set(-x, -y, 0); o.add(m); o.position.set(x, y, 0); trunk.add(o); return o; }, eyes = redEyes(0.95);
  trunk.add(new THREE.Mesh(shapes.body, fur)); part(shapes.head, 0.155, 0.235); const front = part(shapes.front, 0.1, 0.145), hind = part(shapes.hind, -0.13, 0.12);
  const shade = new THREE.Mesh(shapes.shade, clearer(new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }))); shade.renderOrder = 1; // it stays on the road while the hare is in the air
  all.add(trunk); all.scale.setScalar(SIZE); shade.scale.setScalar(SIZE); eyes.gap.value = 0.085;
  for (const o of [all, shade, eyes.mesh]) { o.visible = false; o.traverse(m => { m.frustumCulled = false; }); scene.add(o); }
  return { all, trunk, front, hind, shade, eyes, side: 1, z: 0, beat: 0, ran: 0, near: false }; // beat: 0 it sits in the dark, 1 it leaps, 2 gone
}
const hares = [];
export function buildRabbit() { const most = Math.max(...RABBITS.map(p => p.sit.length)); while (hares.length < most) hares.push(makeHare()); }

// ---------- what happens ----------
const along = (list, t) => { let k = list.length - 1; while (k > 0 && list[k][0] > t) k--; const a = list[k], b = list[k + 1]; return b ? a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) : a[1]; };
let next = 0, beat = 0, t = 0, leapt = 0, shown = 0; // next: which of the places; beat: 0 not yet, 1 eyes in the dark, 2 they leap, 3 gone; leapt: how many so far
export const rabbitScene = { hares, get beat() { return beat; }, get next() { return next; }, get leapt() { return leapt; } }; // for trying things out
function put(h, x, air, gather) { // air: 0 on the ground to 1 at the top of a bound; gather: 1 drawn together, -1 stretched out
  const y = hill(x, h.z); h.all.position.set(x, y + LEAP.high * air, h.z); h.shade.position.set(x, y + 0.012, h.z); h.shade.material.opacity = 1 - 0.6 * air; h.all.visible = h.shade.visible = true;
  h.front.rotation.z = 0.2 - 0.92 * gather + 0.4 * air; h.hind.rotation.z = -0.1 + 0.95 * gather - 0.5 * air; h.trunk.scale.set(1 - 0.12 * gather, 1 + 0.1 * gather, 1);
}
export function updateRabbit(dt, x, z) { // x, z: where the rider is
  if (next >= RABBITS.length) return;
  const place0 = RABBITS[next], { sit, speed, gap } = place0, d = z + place0.at, v = bike.speed;
  if (beat === 0) {
    if (d > SEEN) return;
    if (d < SEEN * 0.6) { next++; return; }
    beat = 1; t = leapt = shown = 0;
    for (let i = 0; i < sit.length; i++) { const h = hares[i]; h.side = sit[i][1]; h.z = -place0.at - sit[i][0]; h.beat = 0; h.ran = 0; h.near = false; h.eyes.gap.value = 0.085; h.eyes.mesh.visible = true; h.all.rotation.y = h.side > 0 ? Math.PI : 0; h.trunk.rotation.z = 0; }
  }
  t += dt;
  let go = 0; let last = 0; for (let i = 0; i < sit.length; i++) if (!sit[i][2]) { last = i; go = Math.max(go, LEAP.ahead - sit[i][0] + v * (i ? SLOWED : 1) * (i * gap + Math.abs(sit[i][1] * LEAP.from - x) / speed)); } // so far off that every one of them passes in front of the wheel
  if (beat === 1) { place.owl.hush = 0.8; place.owl.low = (sit.length > 1 ? 1 : 0.7) * smooth(SEEN, go, d); if (d < go) { beat = 2; t = 0; place.owl.low = 0; } }
  let left = 0, close = 99;
  for (let i = 0; i < sit.length; i++) {
    const h = hares[i], s = h.side, far = z - h.z, e = h.eyes, kind = sit[i][2]; if (kind && h.beat < 2 && far < -3) { h.beat = 2; e.mesh.visible = h.all.visible = h.shade.visible = crouch.mesh.visible = false; }
    if (h.beat < 2) { left++; if (far > 0) close = Math.min(close, far); }
    if (h.beat === 0) {
      e.at.value.set(s * LEAP.from, hill(s * LEAP.from, h.z) + 0.255 * SIZE, h.z + 0.1); const wide = smooth(go + 8, go + 5, d), out = smooth(go, go + SHOWN, far);
      e.open.value = Math.max(along(LIDS, (t + i * 0.83 + (beat > 1 ? 1.5 : 0)) % LIDS[LIDS.length - 1][0]), wide); e.bright.value = 1.1 * (0.35 + 0.65 * out); // they do not blink together
      if (kind === 'ghost') {
        const near = smooth(17, 9, far), y = hill(s * SHE.off, h.z), way = Math.atan2(x - s * SHE.off, Math.max(far, 0.5)) * near; e.at.value.set(s * SHE.off + 0.32 * Math.sin(way), y + THREE.MathUtils.lerp(0.255 * SIZE, crouch.eyes.y * SHE.size, near), h.z + 0.32 * Math.cos(way)); e.gap.value = 0.085 + (SHE.gap - 0.085) * near; e.bright.value *= 1 - 0.72 * near; e.open.value *= smooth(1.5, 4, far); if (beat > 1) e.open.value = smooth(1.5, 4, far); // now it does not blink any more
        if (leapt > last && far < SHE.from) {
          if (!shown) { glimpsed(); crouch.mesh.visible = true; crouch.mesh.scale.setScalar(SHE.size); }
          shown += dt; crouch.clear.value = SHE.clear * along(SHE.catch, shown) * smooth(SHE.to, SHE.to + 2, far); crouch.mesh.position.set(s * SHE.off, y, h.z); crouch.mesh.rotation.y = way; // she turns after the rider
        }
      } else if (far < go + SHOWN) put(h, s * LEAP.from, 0, 0.75);
      if (!kind && beat === 2 && t >= i * gap) { h.beat = 1; leapt++; e.mesh.visible = false; scurry('burst', s * 0.6); }
    } else if (h.beat === 1) {
      const before = Math.floor(h.ran / LEAP.long); h.ran += speed * dt; const at = s * (LEAP.from - h.ran), k = h.ran / LEAP.long % 1, air = 4 * k * (1 - k);
      put(h, at, air, 1 - 2 * smooth(0, 0.3, k) + 1.7 * smooth(0.6, 1, k)); h.trunk.rotation.z = 0.42 * Math.cos(k * Math.PI) * Math.min(1, air * 4);
      if (Math.floor(h.ran / LEAP.long) > before && Math.abs(at) < 5.5) scurry('paws', at * 0.12);
      if (!h.near && s * (at - x) < 1.4) {
        h.near = true; mood.fear = Math.max(mood.fear, FEAR);
        if (i === 0 || i === last) { upset(s, i ? 1 : last ? 0.75 : 1, place0.press); play('skid', 0.34 * Math.min(1, v / 6), 0, i ? 0.9 : 1, 0.1); } // the first and the last of them nearly bring the rider down
      }
      if (s * at < -LEAP.gone) { scurry('away', -s * 0.7); h.all.visible = h.shade.visible = false; h.beat = 2; }
    }
  }
  fur.color.setScalar(THREE.MathUtils.clamp(close * (0.03 + 0.007 * close), 0.16, 1.2) * TONE); // or the lamp would burn them out so close
  if (beat === 2 && !left) { beat = 3; t = 0; }
  if (beat === 3 && t > STILL) { place.owl.hush = 0; beat = 0; next++; }
}
