// The false scare at km 12: two red eyes blink in the dark beside the road, and nothing else can be seen. Ten metres away they shut, and there is
// nothing but the dark; then they are open again right in front of the lamp, for a moment only the eyes, and belong to a barn owl. js/story.js says where (OWL). The owl is made in code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rand, smooth } from './config.js';
import { scene } from './core.js';
import { cone, dist, melt, trace } from './melt.js';
import { clearer, mood } from './dread.js';
import { BEND, BEND_GLSL } from './route.js';
import { owlCall, place, play } from './sound.js';
import { upset } from './balance.js';
import { OWL } from './story.js';
import { wild } from './wild.js';

// ---------- config ----------
const BEAT = { first: 75, low: 45, come: 10 };     // metres still to go when the eyes open, when the rumble begins, and when they shut and it sets off, unseen
const EYES = { x: [5.8, 3.7], y: 2.3, gap: 0.17, near: 0.054, size: 1.5, bright: [0.8, 1.5] }; // metres from the centre line, far off and close by (they shift while nobody can say how), and above the road; half the distance between them far off and in the owl's face; size with the glow; how bright far off and close by
const LIDS = [[0, 0], [0.12, 1], [1.25, 1], [1.37, 0], [1.6, 0], [1.72, 1], [2.3, 1], [2.42, 0], [3.3, 0], [3.45, 1], [4.6, 1], [4.72, 0], [4.95, 0], [5.07, 1], [5.9, 1], [6.05, 0], [7.2, 0]]; // open (1) and shut (0), in seconds, over and over; from `stare` metres on they stay open
const COME = { stare: 17, shut: 0.14, dark: 1.2, eyes: 0.5, show: 0.35, wait: 4.3, to: 3.3, gap: 0.15, high: 1.72, side: -0.25 }; // metres from which on they stay open; seconds the lids take to shut, that nothing is seen, that there are only the red eyes right before the rider, and that the owl is seen before it sweeps up; metres to the rider while the eyes are there and at the end of that; half the distance between the eyes there; how high above the road and how far beside the rider's eyes they are
const PASS = { time: 0.9, up: 2.3, across: 1.7 }; // the owl sweeps up over the rider's shoulder: seconds, metres up and to the other side
const SIZE = 2.1, PALE = 0.042, WINGS = 3.2;         // larger than life; how much of its white is kept for every metre it is away, or the lamp would burn it out; wing beats a second
const QUIET = { snap: 2, end: 3.6 };               // seconds after it is gone: a twig breaks behind the rider, and the forest comes back
const FEAR = { come: 0.4, seen: 0.6 };

const Z = -OWL.at, S = SIZE;
const tint = (g, paint) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { paint(c, p.getX(i), p.getY(i), p.getZ(i)); c.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const bare = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
const skin = (cones, low, high, cell, k) => { const { pos, index } = trace((x, y, z) => { let d = 9; for (const c of cones) d = melt(d, dist(c, x, y, z), k); return d; }, low, high, cell), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g; };

// ---------- the owl; it faces +z, towards the rider, and its middle is at the origin ----------
const owl = new THREE.Group(), trunk = new THREE.Group(), head = new THREE.Group(), folded = new THREE.Group(), wings = [new THREE.Group(), new THREE.Group()], tips = [new THREE.Group(), new THREE.Group()];
let plumage;
// a pair of eyes that throw the lamp back, red; size: with the glow, in metres. gap: half the distance between them; at: where, in road space
export function redEyes(size) {
  const open = { value: 0 }, bright = { value: 0 }, gap = { value: 0.1 }, at = { value: new THREE.Vector3() }, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); g.setAttribute('aSide', new THREE.InstancedBufferAttribute(new Float32Array([-1, 1]), 1)); g.instanceCount = 2;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...BEND, uOpen: open, uBright: bright, uGap: gap, uAt: at },
    vertexShader: BEND_GLSL + `attribute float aSide; uniform vec3 uAt; uniform float uGap; varying vec2 vUv; void main(){ vec4 mv = viewMatrix * vec4(roadBend(uAt), 1.0); float far = clamp(-mv.z / 40.0, 1.0, 1.7);
      mv.x += aSide * uGap * far; mv.xy += position.xy * ${size.toFixed(2)} * far; vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uOpen, uBright; varying vec2 vUv; void main(){ float r = length(vUv), lid = smoothstep(0.0, 0.07, 0.2 * uOpen - abs(vUv.y)); // the lids close from above and below
      gl_FragColor = vec4(vec3(3.4, 0.16, 0.08) * uBright * (lid * exp(-r * r * 55.0) * 1.7 + 0.12 * exp(-r * 4.5) * uOpen) * smoothstep(1.0, 0.7, r), 1.0); }` }));
  mesh.renderOrder = 4; return { mesh, open, bright, gap, at };
}
const { mesh: eyes, open: uOpen, bright: uBright, gap: uGap, at: uAt } = redEyes(EYES.size);
if (wild.owl) { // made whole: each piece is moved back to its own joint
  const p = wild.owl.parts, piece = (n, x, y, z) => { const m = new THREE.Mesh(p[n], plumage); m.position.set(-x, -y, -z); return m; }; plumage = clearer(wild.owl.coat(1));
  head.add(piece('head', 0, 0.155, 0.012)); head.position.set(0, 0.155, 0.012); trunk.add(piece('chest', 0, 0, 0), head);
  [-1, 1].forEach((s, i) => { wings[i].add(piece('wing' + i, s * 0.04, 0.03, 0.03), tips[i]); tips[i].position.x = s * 0.19; tips[i].add(piece('tip' + i, s * 0.23, 0.03, 0.03)); wings[i].position.set(s * 0.04, 0.03, 0.03); });
  owl.add(trunk, ...wings); owl.scale.setScalar(S);
} else {
  const WHITE = new THREE.Color(0x9c958a), GOLD = new THREE.Color(0x5b4128), GREY = new THREE.Color(0x3a3431), RIM = new THREE.Color(0x3b2616), BLACK = new THREE.Color(0x030303), HORN = new THREE.Color(0x80705c);
  const fleck = (x, y, z) => Math.sin(x * 210 + y * 60) * Math.sin(y * 260 - z * 90) * Math.sin(z * 190 + x * 70);
  plumage = clearer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  const back = (c, x, y, z) => c.copy(GOLD).lerp(GREY, 0.5 + 0.5 * Math.sin(y * 90 + Math.sin(x * 60))).lerp(WHITE, fleck(x, y, z) > 0.55 ? 0.5 : 0);
  const chest = tint(skin([cone([0, -0.09, 0], [0, 0.06, 0.004], 0.05, 0.072), cone([0, 0.06, 0.004], [0, 0.105, 0.004], 0.07, 0.045), cone([0, -0.09, -0.03], [0, -0.22, -0.062], 0.036, 0.022), cone([0.024, -0.12, 0.02], [0.02, -0.175, 0.022], 0.023, 0.011), cone([-0.024, -0.12, 0.02], [-0.02, -0.175, 0.022], 0.023, 0.011)], [-0.1, -0.26, -0.1], [0.1, 0.17, 0.1], 0.008, 0.03),
    (c, x, y, z) => { back(c, x, y, z).lerp(WHITE, smooth(-0.01, 0.02, z)); if (z > 0.02 && fleck(x, y, z) > 0.72) c.lerp(RIM, 0.7); });
  const sides = tint(mergeGeometries([-1, 1].map(s => skin([cone([s * 0.062, 0.075, 0.006], [s * 0.066, -0.05, -0.012], 0.024, 0.026), cone([s * 0.066, -0.05, -0.012], [s * 0.022, -0.205, -0.05], 0.026, 0.008)], [s * 0.05 - 0.075, -0.24, -0.09], [s * 0.05 + 0.075, 0.12, 0.05], 0.008, 0.02))), back);
  // the face: a pale heart with a dark rim, two black eyes and a narrow bill
  const heart = (x, y) => { const ax = Math.abs(x), a = Math.hypot(ax - 0.026, y - 0.012) - 0.034, k = Math.min(1, Math.max(0, (0.012 - y) / 0.062)); return Math.min(a, y < 0.02 ? ax - 0.056 * Math.sqrt(1 - k) : 9, 9) + (y < -0.05 ? 0.02 : 0); };
  const face = tint(skin([cone([-0.012, 0.004, -0.006], [0.012, 0.004, -0.006], 0.06, 0.06), cone([0, -0.03, 0.006], [0, 0.02, 0.012], 0.044, 0.056)], [-0.09, -0.09, -0.085], [0.09, 0.09, 0.085], 0.0045, 0.03),
    (c, x, y, z) => { back(c, x, y, z); if (z < 0) return; const d = heart(x, y); if (d < 0) c.copy(WHITE).multiplyScalar(1.25).lerp(RIM, 0.75 * smooth(0.026, 0.01, Math.hypot((Math.abs(x) - 0.019) * 1.1, (y - 0.002) * 0.7)) * smooth(0.03, -0.01, y)); if (Math.abs(d) < 0.005) c.lerp(RIM, 0.85); });
  const parts = [face]; for (const s of [-1, 1]) parts.push(tint(bare(new THREE.SphereGeometry(0.0125, 10, 8).scale(1, 1.05, 0.7).translate(s * 0.025, 0.008, 0.058)), c => c.copy(BLACK)));
  parts.push(tint(bare(new THREE.ConeGeometry(0.006, 0.04, 6).rotateX(Math.PI).translate(0, -0.012, 0.067)), c => c.copy(HORN)));
  head.add(new THREE.Mesh(mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)), plumage)); head.position.set(0, 0.155, 0.012);
  trunk.add(new THREE.Mesh(chest, plumage), folded, head); folded.add(new THREE.Mesh(sides, plumage));
  // the open wings: an inner and an outer half each, the outer one with fingers
  const half = (s, outer) => {
    const NX = outer ? 16 : 6, L = outer ? 0.3 : 0.19, pos = [], index = [];
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= 4; j++) { const u = i / NX, w = j / 4, chord = outer ? 0.165 * Math.sqrt(Math.max(0.02, 1 - u ** 2.6)) : 0.15 + 0.015 * u, cut = outer && u > 0.35 && i % 2 ? 0.86 : 1, lead = outer ? 0.02 - 0.05 * u * u : 0.02 * u; pos.push(s * u * L, 0.014 * Math.sin(Math.PI * w) * (1 - 0.6 * u), 0.05 + lead - w * chord * cut); }
    for (let i = 0; i < NX; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; index.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
    return tint(g, (c, x, y, z) => { c.copy(WHITE).lerp(GOLD, 0.3 + 0.35 * smooth(0.02, 0.07, z)); if (Math.sin(z * 170) > 0.62) c.lerp(GREY, 0.55); });
  };
  [-1, 1].forEach((s, i) => { wings[i].add(new THREE.Mesh(half(s, false), plumage), tips[i]); tips[i].position.x = s * 0.19; tips[i].add(new THREE.Mesh(half(s, true), plumage)); wings[i].position.set(s * 0.04, 0.03, 0.03); });
  owl.add(trunk, ...wings); owl.scale.setScalar(S);

}
export function buildOwl() {
  for (const o of [owl, eyes]) { o.visible = false; o.traverse(m => { m.frustumCulled = false; }); scene.add(o); }
  folded.visible = false; // it is only ever seen in flight
}

// ---------- what happens ----------
const along = (list, t) => { let k = list.length - 1; while (k > 0 && list[k][0] > t) k--; const a = list[k], b = list[k + 1]; return b ? a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) : a[1]; };
let beat = 0, t = 0, flap = 0, snapped = false, fromX = 0; // beat: 0 not yet, 1 eyes in the dark, 2 they float nearer, 3 the owl sweeps past, 4 gone, 5 over
export const owlScene = { owl, get eyes() { return eyes; }, uOpen, uAt, get beat() { return beat; }, get time() { return t; } }; // for trying things out
function pose(lean, spread, gap) { // wings beating, the face held up towards the rider
  const up = Math.sin(flap), late = Math.sin(flap - 0.9); plumage.color.setScalar(PALE * Math.max(1.2, gap)); trunk.rotation.x = lean; head.rotation.x = -lean * 0.9;
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; wings[i].rotation.x = -spread; wings[i].rotation.z = s * (0.2 + 0.6 * up); tips[i].rotation.z = s * 0.5 * late; }
}
const EYE = { y: 0.23, z: 0.38 }; // where the eyes lie from the middle of the owl as it flies, in metres
export function updateOwl(dt, x, z) { // x, z: where the rider is
  if (beat === 5) return;
  const d = z - Z, at = uAt.value;
  if (beat === 0) { if (d > BEAT.first) return; if (d < BEAT.low) { beat = 5; return; } beat = 1; t = 0; eyes.visible = true; }
  t += dt;
  if (beat === 1) {
    const near = smooth(BEAT.first, BEAT.come, d);
    at.set(OWL.side * THREE.MathUtils.lerp(EYES.x[0], EYES.x[1], smooth(42, 12, d)), EYES.y, Z); uGap.value = EYES.gap;
    uOpen.value = Math.max(along(LIDS, t % LIDS[LIDS.length - 1][0]), smooth(COME.stare, COME.stare - 2, d)); uBright.value = THREE.MathUtils.lerp(EYES.bright[0], EYES.bright[1], near);
    place.owl.hush = 0.55 + 0.35 * near; place.owl.low = 0.75 * smooth(BEAT.low, BEAT.come + 4, d);
    if (d < BEAT.come) { beat = 2; t = 0; fromX = at.x; mood.fear = Math.max(mood.fear, FEAR.come); }
  } else if (beat === 2) { // the distance to the rider is what counts, so that it is the same at any speed
    const open = t - COME.dark, k = (open - COME.eyes) / COME.show, gap = THREE.MathUtils.lerp(COME.wait, COME.to, smooth(0, 1, k));
    if (open < 0) { uOpen.value = 1 - smooth(0, COME.shut, t); at.set(fromX, EYES.y, Z); } // shut where they were; nothing is seen to come nearer
    else { at.set(x + COME.side, COME.high, z - gap); uOpen.value = smooth(0, 0.09, open); uGap.value = THREE.MathUtils.lerp(COME.gap, EYES.near, smooth(0, 0.35, k)); uBright.value = EYES.bright[1] * (1 - smooth(0.2, 1, k)); }
    place.owl.low = Math.min(1, 0.75 + 0.2 * t);
    if (k >= 0) {
      if (!owl.visible) { owl.visible = true; flap = 0.6; place.owl.hush = 1; mood.fear = Math.max(mood.fear, FEAR.seen); upset(-OWL.side, 0.8); owlCall(OWL.side * 0.15); play('rustle', 0.22, 0, 1.25, 0.1); }
      place.owl.low = 0; flap += dt * WINGS * Math.PI * 2; owl.position.set(at.x, at.y - EYE.y, at.z - EYE.z); owl.rotation.set(0, 0, 0); pose(0.75, 0.95, gap);
    }
    if (k >= 1) { beat = 3; t = 0; eyes.visible = false; }
  } else if (beat === 3) {
    const k = t / PASS.time, go = k * k; flap += dt * WINGS * Math.PI * 2;
    owl.position.set(x + COME.side - OWL.side * PASS.across * go, COME.high - EYE.y + PASS.up * go, z - COME.to * (1 - 1.25 * k) - EYE.z); owl.rotation.z = -OWL.side * -0.5 * go; pose(0.75 - 0.5 * go, 0.95 - 0.5 * go, COME.to * (1 - k));
    if (k >= 1) { beat = 4; t = 0; snapped = false; owl.visible = false; }
  } else {
    if (!snapped && t > QUIET.snap) { snapped = true; play('snap', 0.26, -OWL.side * rand(0.5, 0.8), 0.85, 0.35); }
    if (t > QUIET.end) { beat = 5; place.owl.hush = 0; }
  }
}
