// The great trees that stand close to the road, one every so often: some are only old and huge, and some look like somebody. The same few shapes come back, so that one learns that they are trees;
// and then one of them is not (NOT_A_TREE in js/story.js). Each shape is made once and moved on to its next place.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOBILE, DAY, hill, smooth } from './config.js';
import { scene, U } from './core.js';
import { BEND, BEND_GLSL } from './route.js';
import { tex, bole, branchTex, clump } from './assets.js';
import { cone, dist, melt, trace } from './melt.js';
import { play } from './sound.js';
import { mood, thin, MIST } from './dread.js';
import { GIANTS, NOT_A_TREE } from './story.js';
import { get, grained } from './sculpted.js';

// ---------- config (metres; x to the right, y up, + z towards the rider who is coming; the arm reaches to +x and is turned to the road) ----------
const SHOWN = DAY ? 232 : 88;                                              // metres ahead from which they are drawn
const NEAR = { wakes: 33, there: 7, turn: 0.55, lean: 0.085, out: 1.35, creak: 27 }; // the one that is no tree: metres before it at which it begins to turn after the rider, and at which it has turned; how far it turns, leans and comes out to the road; where it creaks
const PALE = { she: 1, mouth: 0.9, hand: 1.15, old: 0.45, away: 3.2, color: [0.05, 0.062, 0.066], from: 62, to: 34 }; // the mist behind them holds a little sky light, so that they stand out black: how much, metres behind the tree, and from how far off it is seen
const TONE = 0x9a958c, LEAF = DAY ? 0xb4cc7c : 0x6d7a5c;

// a patch of mist that is a little paler than the dark; whatever stands before it becomes a shape
export function pale(wide, high) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...BEND, uTime: U.uTime, uC: { value: new THREE.Color(...PALE.color) }, uOn: { value: 0 } },
    vertexShader: BEND_GLSL + 'varying vec2 vUv, vP; void main(){ vec4 mv = viewMatrix * vec4(roadBend(modelMatrix[3].xyz), 1.0); mv.xy += position.xy; vUv = uv * 2.0 - 1.0; vP = position.xy; gl_Position = projectionMatrix * mv; }',
    fragmentShader: MIST + 'uniform vec3 uC; uniform float uOn, uTime; varying vec2 vUv, vP; void main(){ float n = mistNoise(vec3(vP * 0.35 + vec2(uTime * 0.05, 0.0), uTime * 0.04)) * 0.65 + mistNoise(vec3(vP * 0.9 - vec2(uTime * 0.07, 0.0), 3.0)) * 0.35; float r = length(vUv); gl_FragColor = vec4(uC * uOn * (0.55 + 0.9 * n) * exp(-r * r * 2.6) * smoothstep(1.0, 0.6, r), 1.0); }' }));
  m.renderOrder = 1; m.frustumCulled = false; m.visible = false; return m;
}
const wave = (x, y, z) => 0.05 * Math.sin(Math.atan2(z, x) * 7 + y * 0.7) + 0.035 * Math.sin(y * 3.1 + x * 4) * Math.sin(z * 3.3 + y);
const made = Object.fromEntries(await Promise.all(['she', 'mouth', 'hand', 'old'].map(async k => [k, await get('tree-' + k)]))), WOODEN = DAY ? 1 : 0.8; // from Blender (design/blender/woods.py), in the outlines given below; how bright
let ready = false;                                                         // so the outlines need not be traced again
function grown(solid, hollow, low, high, extra = [], soft = 0.28) { // one skin of bark; hollow: where it is eaten away
  if (ready) return null; const s = solid.map(c => cone(...c)), h = hollow.map(c => cone(...c)), field = (x, y, z) => { let d = 9; for (const c of s) d = melt(d, dist(c, x, y, z), soft); d += d < 0.3 ? wave(x, y, z) : 0; for (const c of h) d = -melt(-d, dist(c, x, y, z), 0.1); return d; };
  const { pos, index } = trace(field, low, high, MOBILE ? 0.1 : 0.072), uv = new Float32Array(pos.length / 3 * 2);
  for (let i = 0; i < pos.length / 3; i++) { const x = pos[i * 3], z = pos[i * 3 + 2]; uv[i * 2] = Math.atan2(x, z) * 0.6; uv[i * 2 + 1] = pos[i * 3 + 1] / 2.4 + 0.12 * Math.abs(x); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  return mergeGeometries([g, ...extra].map(q => { const n = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; }));
}
const vine = (pts, r = 0.018) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 9, r, 5);
const crown = (list, cards = 9) => mergeGeometries(list.map(([x, y, z, s]) => clump(cards, 1.5).scale(s, s * 0.75, s).rotateY(x * 3 + y).translate(x, y, z)));
const roots = (r, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + turn; return [[Math.cos(a) * r * 0.5, 0.75, Math.sin(a) * r * 0.5], [Math.cos(a) * r * 1.9, -0.15, Math.sin(a) * r * 1.9], r * 0.38, 0.1]; });
const SHAPES = {
  // a bent woman with her hair down and one arm held out: a stem that broke off long ago, with a burr where the head would be
  she: () => { const hair = []; for (let i = 0; i < 17; i++) { const a = -0.6 + i / 16 * 4.4, x = 0.1 + Math.cos(a) * 0.36, z = 0.16 - Math.sin(a) * 0.3 + (i % 3) * 0.05, l = 1.3 + 1.1 * ((i * 0.618) % 1); hair.push(vine([[x * 0.6, 4.35, z * 0.6], [x * 1.1, 4.1, z * 1.1], [x * 1.25, 4.1 - l * 0.5, z * 1.2 + 0.05], [x * 1.15, 4.1 - l, z * 1.15 + 0.04]], 0.024)); }
    return { wood: grown([[[0, -0.3, 0], [-0.08, 1.7, 0], 0.5, 0.34], [[-0.08, 1.7, 0], [0.0, 2.9, 0.02], 0.34, 0.4], [[-0.38, 3.1, 0], [0.4, 3.12, 0.02], 0.2, 0.19], [[0.02, 3.2, 0.03], [0.08, 3.75, 0.1], 0.17, 0.14], [[0.08, 3.95, 0.14], [0.12, 4.12, 0.17], 0.27, 0.27],
      [[0.42, 3.1, 0.02], [1.15, 2.7, 0.3], 0.14, 0.1], [[1.15, 2.7, 0.3], [1.95, 3.0, 0.45], 0.1, 0.07], [[1.95, 3.0, 0.45], [2.4, 2.75, 0.5], 0.05, 0.03], [[1.95, 3.0, 0.45], [2.45, 3.05, 0.42], 0.05, 0.03], [[1.95, 3.0, 0.45], [2.3, 3.3, 0.5], 0.05, 0.028], [[1.95, 3.0, 0.45], [2.1, 2.6, 0.6], 0.05, 0.03],
      [[-0.45, 3.05, 0], [-0.68, 2.1, 0.12], 0.13, 0.1], [[-0.68, 2.1, 0.12], [-0.6, 1.2, 0.25], 0.1, 0.05], [[-0.3, 2.9, -0.2], [-0.9, 6.5, -0.7], 0.24, 0.16], ...roots(0.42, 5)], [[[0.02, 4.1, 0.46], [0.0, 4.07, 0.36], 0.05, 0.05], [[0.23, 4.12, 0.47], [0.24, 4.09, 0.38], 0.05, 0.05], [[0.12, 3.9, 0.46], [0.12, 3.83, 0.4], 0.045, 0.06]], [-1.15, -0.3, -0.95], [2.65, 6.4, 0.95], hair, 0.2), leaf: crown([[-1.2, 7.2, -0.8, 1.7], [0.3, 7.7, -0.6, 1.9], [-0.4, 8.7, -0.9, 1.8], [1.6, 7.0, 0.1, 1.4]]) }; },
  // a trunk as wide as a car, with a hollow like a mouth that never closes
  mouth: () => ({ wood: grown([[[0, -0.4, 0], [0.05, 3.2, 0], 1.12, 0.92], [[0.05, 3.2, 0], [-0.1, 8, -0.2], 0.92, 0.7], [[0.4, 4.6, 0.1], [2.6, 6.6, 0.5], 0.4, 0.2], ...roots(1.0, 8, 0.3)], [[[0.02, 1.35, 1.25], [0.0, 2.05, 1.05], 0.27, 0.2], [[-0.42, 2.95, 1.05], [-0.36, 2.86, 0.8], 0.15, 0.12], [[0.4, 3.02, 1.05], [0.36, 2.94, 0.8], 0.13, 0.12]], [-2.3, -0.4, -2.2], [3.0, 7.9, 2.2], [vine([[2.3, 6.4, 0.5], [2.35, 5, 0.55], [2.3, 3.9, 0.5]], 0.03), vine([[1.7, 5.8, 0.4], [1.75, 4.6, 0.5], [1.68, 3.2, 0.45]], 0.028)]), leaf: crown([[0, 9.2, 0, 2.6], [2.6, 7.7, 0.5, 2.0], [-1.8, 8.6, -0.4, 2.0], [0.8, 10.8, -0.4, 2.3]]) }),
  // dead, bare, all fingers
  hand: () => { const p = [[[0, -0.3, 0], [0.1, 2.1, 0], 0.5, 0.36], [[0.1, 2.1, 0], [0.15, 2.9, 0.05], 0.36, 0.42], ...roots(0.42, 5, 0.6)]; [[-0.75, 4.2, -1.0, 5.6, -0.7, 6.8], [-0.2, 4.8, -0.25, 6.6, 0.15, 8.1], [0.45, 4.9, 0.75, 6.6, 1.25, 7.9], [0.95, 4.3, 1.6, 5.6, 2.3, 6.4], [1.0, 3.3, 1.9, 3.6, 2.5, 4.5]].forEach(([a, b, c, d, e, f], i) => { const r = i === 4 ? 0.21 : 0.17; p.push([[0.15 + (i - 2) * 0.13, 2.9, 0.04], [a, b, 0.1], r, r * 0.8], [[a, b, 0.1], [c, d, 0.32], r * 0.8, r * 0.55], [[c, d, 0.32], [e, f, 0.75], r * 0.5, 0.03]); }); return { wood: grown(p, [], [-1.35, -0.3, -0.95], [2.8, 8.2, 1.05], [], 0.18), leaf: null }; },
  // only old and huge
  old: () => ({ wood: ready ? null : mergeGeometries([bole(21, 0.95, 0.5, MOBILE ? 14 : 22, 16, 0)]), leaf: crown([[0, 10, 0, 2.8], [2.6, 9, 0.6, 2.3], [-2.4, 11, 0, 2.6], [0.5, 13, -0.5, 2.8], [2.2, 12, -1, 2.2]]) }),
};
const trees = {};
export function buildGiants() {
  const bark = thin(new THREE.MeshStandardMaterial({ map: tex.bark, normalMap: tex.bark_n, normalScale: new THREE.Vector2(1.8, 1.8), roughness: 0.75, color: TONE })), leaf = thin(new THREE.MeshLambertMaterial({ map: branchTex, color: LEAF, alphaTest: 0.36, side: THREE.DoubleSide }));
  for (const name in SHAPES) {
    ready = !!made[name]; const g = new THREE.Group(), { wood, leaf: crownOf } = SHAPES[name](); g.add(ready ? new THREE.Mesh(made[name].geo, grained(made[name].material(WOODEN, thin), tex.bark, tex.bark_n, { per: 1.3, much: 0.55, bumps: 0.9, way: 'y' })) : new THREE.Mesh(wood, bark)); if (crownOf) g.add(new THREE.Mesh(crownOf, leaf));
    g.rotation.order = 'YXZ'; g.traverse(o => { o.frustumCulled = false; }); g.visible = false; scene.add(g); const back = DAY ? null : pale(15, 13); if (back) scene.add(back);
    trees[name] = { group: g, back, next: 0, at: GIANTS.filter(q => q[2] === name).concat(!DAY && name === 'she' ? [[...NOT_A_TREE, 'she', true]] : []).sort((a, b) => a[0] - b[0]), creaked: false };
  }
}
let way = 1; // -1 on the way back: they come in the other order
export function turnGiants(w) { if (w === way) return; way = w; for (const name in trees) { trees[name].at.reverse(); trees[name].next = 0; } }
export function updateGiants(dt, t, z) {
  for (const name in trees) {
    const q = trees[name]; while (q.next < q.at.length && (z + q.at[q.next][0]) * way < -8) q.next++;
    const here = q.at[q.next], gap = here ? (z + here[0]) * way : 1e4; q.group.visible = gap < SHOWN; if (q.back) q.back.visible = gap < PALE.from; if (!q.group.visible) continue;
    const [at, x, , awake] = here, side = Math.sign(x), k = awake ? smooth(NEAR.wakes, NEAR.there, gap) : 0, g = q.group, px = x - side * NEAR.out * k; g.position.set(px, hill(px, -at), -at);
    if (q.back) { q.back.position.set(px * 1.06, hill(px, -at) + 4, -at - PALE.away); q.back.material.uniforms.uOn.value = PALE[name] * smooth(PALE.from, PALE.to, gap); }
    g.scale.set(-side, 1, 1); g.rotation.set(0, -side * (0.12 + NEAR.turn * k), side * NEAR.lean * k * (1 + 0.15 * Math.sin(t * 0.9)));
    if (awake && !q.creaked && gap < NEAR.creak) { q.creaked = true; play('creak', 0.34, side * 0.6, 0.72, 0.4); }
    if (awake) mood.fear = Math.max(mood.fear, 0.5 * k);
  }
}
