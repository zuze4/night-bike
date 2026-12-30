// What the night puts into the rider's head, on top of the ghost: somebody who lies dark in the mist on the road and turns out to be a heap of leaves, a shadow under a road lamp with nobody to throw it,
// bats, a stag, and the same stag standing up like a man, a bell that answers. Where and when: SHADES, LAMP_SHADOWS, BATS, STAGS, VOID in js/story.js.
// How it works on the mind: (1) teach a pattern, then break it; (2) what is feared turns out to be nothing, so that the next time one does not know; (3) uneven gaps, so that nothing can be counted on; (4) silence first, and once the silence comes and nothing else does; (5) seen for less time than it takes to be sure; (6) nothing is ever explained.
import * as THREE from 'three';
import { DAY, MOBILE, START_Z, ROAD_HALF, hill, smooth, rand } from './config.js';
import { scene, dummy, U } from './core.js';
import { BEND, BEND_GLSL } from './route.js';
import { bike } from './bike.js';
import { cone, dist, melt, trace } from './melt.js';
import { thin, mood, MIST } from './dread.js';
import { pale } from './giants.js';
import { redEyes } from './owl.js';
import { roadLamps, NO_MIRROR } from './night.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tex, fallenLeaves } from './assets.js';
import { get, loose } from './sculpted.js';
import { place, play, footfall } from './sound.js';
import { SHADES, LAMP_SHADOWS, BATS, STAGS, VOID } from './story.js';
import { wild } from './wild.js';

// ---------- config ----------
const HUSH = 1.2;                                              // the forest falls silent this many seconds before
const UNDER = { before: 4, from: 62, off: 2.5, high: 2.7, bright: [0.34, 0.17, 0.062] };                  // the shadow under a lamp: metres before the lamp where its owner would stand, from how far off it lies there, how near the rider comes before it is gone, how high the light is taken to hang (lower throws a longer shadow), and the colour of the light on the road round it
const FLOCK = { n: MOBILE ? 14 : 26, from: 27, fast: 15, tone: 0.55 };      // bats: how many, metres ahead where they burst out, metres a second towards the rider, how much of their colour is left
const LAID = { from: 34, full: 22, glow: [0.115, 0.135, 0.14], wide: 11, long: 15, past: 6, size: 1.18, dark: 0.012, black: 11.5, plain: 6, lit: [0.035, 0.24], leaves: MOBILE ? 600 : 900, loose: MOBILE ? 110 : 170 }; // the mist on the road and who lies in it: metres before it from which it gathers and is whole; the colour of the mist, its size in metres, how far behind the rider it is let go; how much bigger than a person; how dark the heap is from afar, from how many metres on it is that dark, and at how many it is plainly leaves; the share of the lamp that they take under the wheel and there; how many leaves on it and round it
const LURK = { from: 48, off: 6.3, wake: [15, 27], eye: 0.5, mist: 0.42 }; // the one in the dark: metres from which it is there, from the middle of the road, how near the rider is when its eyes open (by lot), their size with the glow, how pale the mist behind it is
const STAG = { from: 46, off: 6.1, leaves: 15, bolt: 7 };       // metres before it from which it stands there, from the middle of the road, how near it lets the rider come, metres a second as it goes
const ANSWER = { from: 1400, chance: 0.6, after: [2.4, 4.2] };  // the bell that answers: from how many metres on, how often, after how many seconds

// ---------- shapes ----------
export function form(parts, low, high, cell, soft) { const s = parts.map(p => cone(...p)), { pos, index } = trace((x, y, z) => { let d = 9; for (const c of s) d = melt(d, dist(c, x, y, z), soft); return d; }, low, high, cell), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g; }
const both = list => list.flatMap(([a, b, r, q]) => [[a, b, r, q], [[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], r, q]]);
// people lying down, as they were left: along x, head at -x; 'back' on the back with the arms out, 'curled' on the side, 'reach' face down with one arm towards the rider (+z)
const LYING = {
  back: [[[-0.15, 0.13, 0], [-0.52, 0.15, 0], 0.13, 0.17], [[-0.8, 0.13, 0.02], [-0.86, 0.14, 0.02], 0.1, 0.105], [[0.02, 0.12, 0.08], [0.5, 0.13, 0.17], 0.095, 0.07], [[0.5, 0.13, 0.17], [0.92, 0.07, 0.2], 0.065, 0.045], [[0.02, 0.12, -0.08], [0.48, 0.12, -0.12], 0.095, 0.07], [[0.48, 0.12, -0.12], [0.9, 0.07, -0.28], 0.065, 0.045], [[-0.5, 0.12, 0.17], [-0.4, 0.07, 0.48], 0.055, 0.045], [[-0.4, 0.07, 0.48], [-0.62, 0.06, 0.7], 0.042, 0.035], [[-0.5, 0.12, -0.17], [-0.28, 0.07, -0.46], 0.055, 0.04]],
  curled: [[[0.05, 0.18, -0.05], [-0.45, 0.2, -0.02], 0.15, 0.17], [[-0.7, 0.14, 0.12], [-0.75, 0.14, 0.15], 0.1, 0.105], [[0.08, 0.17, 0], [0.1, 0.2, 0.42], 0.11, 0.08], [[0.1, 0.2, 0.42], [0.5, 0.1, 0.3], 0.07, 0.045], [[0.06, 0.1, 0], [0.0, 0.09, 0.44], 0.1, 0.075], [[0.0, 0.09, 0.44], [0.42, 0.06, 0.36], 0.065, 0.04], [[-0.45, 0.24, 0.12], [-0.3, 0.15, 0.4], 0.055, 0.042], [[-0.3, 0.15, 0.4], [-0.6, 0.09, 0.38], 0.04, 0.035]],
  reach: [[[-0.1, 0.13, 0], [-0.5, 0.15, 0.03], 0.14, 0.17], [[-0.76, 0.16, 0.12], [-0.8, 0.17, 0.16], 0.1, 0.105], [[0.05, 0.11, 0.08], [0.95, 0.06, 0.13], 0.1, 0.045], [[0.05, 0.11, -0.08], [0.46, 0.11, -0.3], 0.1, 0.07], [[0.46, 0.11, -0.3], [0.85, 0.06, -0.14], 0.065, 0.042], [[-0.55, 0.13, 0.17], [-0.72, 0.09, 0.52], 0.058, 0.045], [[-0.72, 0.09, 0.52], [-0.7, 0.08, 0.92], 0.042, 0.036], [[-0.45, 0.1, -0.18], [-0.15, 0.06, -0.38], 0.055, 0.04]],
};
const lying = name => form(LYING[name], [-1.05, -0.03, -0.62], [1.05, 0.42, 1.05], 0.03, 0.06);
const horns = (y, z) => both([[[0.05, y, z], [0.2, y + 0.3, z - 0.1], 0.02, 0.018], [[0.2, y + 0.3, z - 0.1], [0.3, y + 0.62, z - 0.02], 0.018, 0.008], [[0.08, y + 0.08, z], [0.13, y + 0.26, z + 0.1], 0.016, 0.007], [[0.2, y + 0.3, z - 0.1], [0.36, y + 0.42, z + 0.02], 0.016, 0.007], [[0.06, y - 0.06, z - 0.02], [0.2, y - 0.02, z - 0.03], 0.03, 0.016]]);
export const stagShape = up => up
  ? form([[[0, 1.02, 0], [0, 1.72, 0.03], 0.19, 0.24], [[0, 1.85, 0.04], [0, 2.28, 0.1], 0.13, 0.085], [[0, 2.36, 0.1], [0, 2.27, 0.38], 0.085, 0.042], ...both([[[0.13, 1.02, 0.02], [0.17, 0.62, 0.14], 0.12, 0.065], [[0.17, 0.62, 0.14], [0.16, 0.3, -0.06], 0.05, 0.032], [[0.16, 0.3, -0.06], [0.16, 0.0, 0.02], 0.03, 0.035], [[0.17, 1.72, 0.1], [0.23, 1.32, 0.2], 0.07, 0.042], [[0.23, 1.32, 0.2], [0.2, 0.92, 0.12], 0.034, 0.024]]), ...horns(2.42, 0.09)], [-0.48, -0.04, -0.3], [0.48, 3.1, 0.5], 0.03, 0.05)
  : form([[[0.52, 1.1, 0], [-0.42, 1.12, 0], 0.23, 0.25], [[-0.5, 1.22, 0.02], [-0.78, 1.66, 0.06], 0.15, 0.09], [[-0.8, 1.76, 0.06], [-0.8, 1.66, 0.34], 0.085, 0.042], [[0.7, 1.2, 0], [0.8, 1.0, 0], 0.05, 0.03], ...[[-0.42, 0.13], [-0.5, -0.12], [0.55, 0.12], [0.48, -0.13]].flatMap(([x, z]) => [[[x, 1.0, z], [x + (x > 0 ? 0.08 : 0), 0.55, z], 0.085, 0.045], [[x + (x > 0 ? 0.08 : 0), 0.55, z], [x, 0, z], 0.034, 0.032]]), ...horns(1.83, 0.05).map(([a, b, r, q]) => [[a[0] - 0.8, a[1], a[2]], [b[0] - 0.8, b[1], b[2]], r, q])], [-1.3, -0.04, -0.3], [0.9, 2.56, 0.5], 0.032, 0.06);

const made = await get('leaf', !DAY), dryLeaves = () => Object.values(made.parts).map(g => loose(g).translate(0, -0.5, 0).rotateX(-Math.PI / 2).scale(0.2, 0.2, 0.2)); // four dry leaves, each curled in its own way, from Blender (design/blender/woods.py)
const TINT = [0xffffff, 0xc99a66, 0xe8c48c, 0x9a6a48];
function heap(body, under, dry, strewn) { // leaves blown together over a shape: near enough to somebody from afar
  const kinds = made ? dryLeaves() : fallenLeaves(), p = body.attributes.position, n = body.attributes.normal, list = [], N = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), e = new THREE.Euler(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), at = new THREE.Vector3(), big = new THREE.Vector3();
  const drop = (x, y, z, lean, size = 1) => { const g = kinds[Math.floor(Math.random() * kinds.length)].clone(), k = rand(0.75, 1.35) * size; q.setFromUnitVectors(UP, N.lerp(UP, lean).normalize()).multiply(new THREE.Quaternion().setFromEuler(e.set(rand(-0.5, 0.5), rand(0, 6.28), rand(-0.5, 0.5)))); g.applyMatrix4(m.compose(at.set(x, y, z), q, big.setScalar(k)));
    c.set(TINT[Math.floor(Math.random() * 4)]).multiplyScalar(rand(0.45, 0.9)); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) c.toArray(a, i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g); };
  for (let i = 0; i < LAID.leaves;) { const j = Math.floor(Math.random() * p.count); if (n.getY(j) < -0.1) continue; i++; N.fromBufferAttribute(n, j); drop(p.getX(j) + rand(-0.025, 0.025), Math.max(0.02, p.getY(j) + rand(0, 0.02)), p.getZ(j) + rand(-0.025, 0.025), 0.2, 0.62); }
  const top = new THREE.Mesh(mergeGeometries(list), dry); list.length = 0;
  for (let i = 0; i < LAID.loose; i++) { const a = rand(0, 6.28), r = Math.sqrt(-2 * Math.log(1 - Math.random() * 0.95)) * 0.55; N.copy(UP); drop(Math.cos(a) * r * 1.7, 0.015 + 0.07 * Math.exp(-r * r) * Math.random(), 0.1 + Math.sin(a) * r, 0.8); } // the rest lies round about
  const g = new THREE.Group(), core = new THREE.Mesh(body, under), round = new THREE.Mesh(mergeGeometries(list), strewn); g.scale.setScalar(LAID.size); core.scale.set(0.97, 0.9, 0.95); g.add(core, top, round); for (const o of [core, top, round]) { o.frustumCulled = false; o.layers.set(NO_MIRROR); } return g;
}

// ---------- build ----------
let pool = null, back = null, laid = null, low = null, red = null, wake = 0, looks = {}, stags = [], eyes = null, bats = null, beats = null, wings = [];
const flapping = m => { m.side = THREE.DoubleSide; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBeat;').replace('#include <beginnormal_vertex>', 'float wing = mix(1.0, aBeat, smoothstep(0.014, 0.05, abs(position.x))); vec3 objectNormal = normalize(vec3(normal.x * wing, normal.y, normal.z * wing) + 1e-4);').replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, position.y * wing, position.z);'); }; m.customProgramCacheKey = () => 'bat'; return m; }; // the wings beat, the body does not
const first = list => { let i = 0; while (i < list.length && list[i][0] < -START_Z) i++; return i; };
const at = { shade: first(SHADES), lamp: 0, bats: first(BATS), stag: first(STAGS), nothing: -START_Z > VOID[0] };
export function buildShades() {
  if (DAY) { at.shade = SHADES.length; return; }
  for (const [, , look] of SHADES) looks[look] ??= lying(look);
  const there = { value: 0 }, reveal = (m, loose) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float off = length(vFogV); diffuseColor.rgb *= mix(${LAID.lit[0].toFixed(3)}, ${LAID.lit[1].toFixed(3)}, smoothstep(1.5, ${LAID.plain.toFixed(1)}, off))${loose ? '' : ` * mix(1.0, ${LAID.dark.toFixed(3)}, smoothstep(${LAID.plain.toFixed(1)}, ${LAID.black.toFixed(1)}, off))`};`); }; m.customProgramCacheKey = () => 'reveal' + !!loose; return thin(m); };
  const under = reveal(new THREE.MeshLambertMaterial({ color: 0x1c120a })), leaf = () => new THREE.MeshLambertMaterial({ map: made ? made.map : tex.fallen, vertexColors: true, alphaTest: made ? 0 : 0.5, side: THREE.DoubleSide }), dry = reveal(leaf()), strewn = reveal(leaf(), true);
  laid = new THREE.Group(); laid.visible = false; scene.add(laid); for (const look in looks) { looks[look] = heap(looks[look], under, dry, strewn); laid.add(looks[look]); }
  low = new THREE.Mesh(new THREE.PlaneGeometry(LAID.wide, LAID.long, 8, 16).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { ...BEND, uTime: U.uTime, uC: { value: new THREE.Color(...LAID.glow) }, uOn: there, uAt: { value: new THREE.Vector3() } }, // uAt: x, z and turn of whoever is missing
    vertexShader: BEND_GLSL + 'varying vec2 vP, vQ; varying float vD; void main(){ vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; vP = w.xz; vQ = uv * 2.0 - 1.0; vec4 mv = viewMatrix * vec4(roadBend(w), 1.0); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: MIST + `uniform vec3 uC, uAt; uniform float uTime, uOn; varying vec2 vP, vQ; varying float vD; void main(){
      float n = mistNoise(vec3(vP.x * 0.55 + uTime * 0.12, vP.y * 0.4, uTime * 0.09)) * 0.6 + mistNoise(vec3(vP.x * 1.7 - uTime * 0.16, vP.y * 1.1, uTime * 0.14 + 7.0)) * 0.4, r = length(vQ + 0.5 * (n - 0.5));
      vec2 q = vP - uAt.xy; float c = cos(uAt.z), s = sin(uAt.z); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c) / vec2(1.25, 0.62); float hole = 1.0 - 0.85 * exp(-pow(dot(q, q), 1.6));
      gl_FragColor = vec4(uC * uOn * hole * (0.35 + 1.5 * n * n + 0.4 * n) * smoothstep(1.0, 0.25, r) * exp(-vD * 0.012) * smoothstep(1.0, 5.0, vD), 1.0); }` })); low.renderOrder = 2; low.layers.set(NO_MIRROR);
  back = pale(8, 6); scene.add(back); const hide = thin(new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.85 })); stags = wild.stagman ? [new THREE.Mesh(wild.stag.geo, thin(wild.stag.coat(0.1))), new THREE.Mesh(wild.stagman.geo, thin(wild.stagman.coat(1.3)))] : [new THREE.Mesh(stagShape(false), thin(new THREE.MeshStandardMaterial({ color: 0x0c0907, roughness: 1 }))), new THREE.Mesh(stagShape(true), hide)]; red = redEyes(LURK.eye); red.gap.value = 0.078; red.mesh.visible = red.mesh.frustumCulled = false; scene.add(red.mesh);
  eyes = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6).translate(-0.052, 0, 0), thin(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.1, 1.1) }))); eyes.add(new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6).translate(0.052, 0, 0), eyes.material));
  const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.07, 0, 0, 0.09, 0.16, 0.1, -0.05, 0.16, 0.1, -0.05, 0, 0, 0.09, 0.34, 0.03, 0.05, 0, 0, -0.07, -0.16, 0.1, -0.05, 0, 0, 0.09, -0.16, 0.1, -0.05, -0.34, 0.03, 0.05, 0, 0, 0.09], 3));
  bats = wild.bat ? new THREE.InstancedMesh(wild.bat.geo, flapping(thin(wild.bat.coat(FLOCK.tone, true))), FLOCK.n) : new THREE.InstancedMesh(w, thin(new THREE.MeshBasicMaterial({ color: 0x040404, side: THREE.DoubleSide })), FLOCK.n); if (wild.bat) { beats = new THREE.InstancedBufferAttribute(new Float32Array(FLOCK.n), 1); beats.setUsage(THREE.DynamicDrawUsage); wild.bat.geo.setAttribute('aBeat', beats); } for (let i = 0; i < FLOCK.n; i++) wings.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, beat: 0, late: 0 });
  // the lamp's light lying on the wet road, with somebody's shape missing from it
  pool = new THREE.Mesh(new THREE.PlaneGeometry(13, 26, 10, 26).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { ...BEND, uTime: U.uTime, uC: { value: new THREE.Color(...UNDER.bright) }, uOn: { value: 0 }, uL: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector4() }, uH: { value: new THREE.Vector2() } },
    vertexShader: BEND_GLSL + 'varying vec2 vP; varying float vD; void main(){ vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; vP = w.xz; vec4 mv = viewMatrix * vec4(roadBend(w), 1.0); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: MIST + `uniform vec3 uC, uL; uniform vec4 uF; uniform vec2 uH; uniform float uOn; varying vec2 vP; varying float vD; // uL: the light, uF: the feet (x, z), the step, how dark; uH: the lean of the head
      float bone(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 d = b - a, q = p - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(ra, rb, h); }
      void main(){ vec2 l = uL.xz, n = normalize(uF.xy - l), r = vec2(-n.y, n.x), v = vP - l; float far = length(uF.xy - l), a = dot(v, n), lit = 1.0;
        if (a > far) { float k = far / a, y = uL.y * (1.0 - k), x = dot(v, r) * k; float s = uF.z; vec2 c = vec2(x - 0.06 * s, y);
          float d = min(bone(c, vec2(0.0, 0.85), vec2(0.0, 1.32), 0.15, 0.19), min(bone(c, vec2(0.07, 0.8), vec2(0.09 + 0.16 * s, 0.0), 0.085, 0.06), bone(c, vec2(-0.07, 0.8), vec2(-0.09 - 0.16 * s, 0.0), 0.085, 0.06)));
          d = min(d, min(bone(c, vec2(0.2, 1.36), vec2(0.27, 0.62), 0.05, 0.035), bone(c, vec2(-0.2, 1.36), vec2(-0.27, 0.62), 0.05, 0.035))); vec2 h = c - vec2(0.0, 1.45); float ct = cos(uH.x), st = sin(uH.x); h = vec2(h.x * ct - h.y * st, h.x * st + h.y * ct); d = min(d, bone(h, vec2(0.0), vec2(0.0, 0.3), 0.05, 0.12));
          lit = 1.0 - uF.w * (1.0 - smoothstep(-0.02, 0.05 + 0.02 * (a - far), d)); }
        float g = 0.6 + 0.8 * mistNoise(vec3(vP * vec2(5.0, 3.0), 1.0)) * mistNoise(vec3(vP * 0.7, 2.0)), e = length(v * vec2(1.0, 0.62)), edge = smoothstep(6.4, 4.4, abs(vP.x)); 
        gl_FragColor = vec4(uC * uOn * g * lit * edge * smoothstep(8.0, 1.0, e) * exp(-vD * 0.028), 1.0); }` })); pool.renderOrder = 1; pool.layers.set(NO_MIRROR);
  for (const o of [pool, low, ...stags, eyes, bats]) { o.frustumCulled = false; o.visible = false; scene.add(o); } eyes.children[0].frustumCulled = false;
  place.ring = () => { if (told > ANSWER.from && Math.random() < ANSWER.chance) play('bell', 0.045, Math.random() < 0.5 ? -0.75 : 0.75, 0.93, 0.9, rand(...ANSWER.after)); };
}

// ---------- each frame ----------
let told = 0, seen = 0, flown = -1, shy = 0, hushed = 0, quiet = false;
export const shades = { get at() { return at; }, get laid() { return laid; }, get low() { return low; }, get red() { return red; }, get stags() { return stags; }, get bats() { return bats; }, get pool() { return pool; } }; // for trying things out
export function updateShades(dt, t, x, z) {
  if (DAY) return; told = -z; let still = false;
  // ----- somebody lying on the road, who is a heap of leaves -----
  if (at.shade < SHADES.length) {
    const [where, px, look, turn] = SHADES[at.shade], gap = where - told;
    if (gap < LAID.from + HUSH * Math.max(2, bike.speed) && gap > LAID.plain) still = true;
    if (gap < LAID.from + 12) {
      for (const k in looks) looks[k].visible = k === look; laid.visible = low.visible = true; laid.position.set(px, 0, -where); laid.rotation.y = turn; low.position.set(0, 0.03, -where - 1.5);
      const u = low.material.uniforms; u.uAt.value.set(px, -where, turn); u.uOn.value = smooth(LAID.from + 12, LAID.full, gap) * (0.25 + 0.75 * smooth(4, 12, gap));
      if (gap > LAID.plain) mood.fear = Math.max(mood.fear, 0.65 * smooth(LAID.from, 10, gap));
      if (!seen && gap < 0.6) { seen = 1; if (Math.abs(x - px) < 1.15 && bike.speed > 1) { play('rustle', 0.8, 0, 1.2, 0.05); play('rustle', 0.6, 0, 1.7, 0.05, 0.12); } }
      if (gap < -LAID.past) { laid.visible = low.visible = false; seen = 0; at.shade++; }
    }
  }
  // ----- the silence that nothing follows -----
  if (!at.nothing && told >= VOID[0]) { still = true; hushed += dt; mood.fear = Math.max(mood.fear, 0.55 * smooth(0, 2, hushed)); if (hushed > VOID[1]) at.nothing = true; }
  if (still) { place.owl.hush = 1; quiet = true; } else if (quiet) { place.owl.hush = 0; quiet = false; }
  // ----- a shadow without anybody -----
  while (at.lamp < LAMP_SHADOWS.length && z < roadLamps[LAMP_SHADOWS[at.lamp][0] - 1].z - 6) { at.lamp++; pool.visible = false; }
  if (at.lamp < LAMP_SHADOWS.length) {
    const [n, how] = LAMP_SHADOWS[at.lamp], l = roadLamps[n - 1], gap = z - l.z - UNDER.before;
    if (gap < UNDER.from) {
      const side = -Math.sign(l.x), k = smooth(UNDER.from, 30, gap), u = pool.material.uniforms, there = smooth(UNDER.off, UNDER.off + 3, gap), go = how === 'comes' ? 4 * smooth(30, 8, gap) : 0;
      pool.visible = true; pool.position.set(0, 0.014, l.z + 5); u.uOn.value = k; u.uL.value.set(l.x, UNDER.high, l.z);
      u.uF.value.set(l.x + side * (how === 'crosses' ? 3.4 - 3.6 * smooth(26, 3, gap) : 1.1), l.z + UNDER.before + go * 0.6, how === 'stands' ? 0.06 * Math.sin(t * 0.9) : Math.sin(gap * 1.5), there); u.uH.value.x = how === 'stands' ? 0.5 * smooth(26, 10, gap) : 0;
      mood.fear = Math.max(mood.fear, 0.35 * smooth(34, 12, gap) * there);
    }
  }
  // ----- bats -----
  if (flown < 0 && at.bats < BATS.length && told >= BATS[at.bats][0]) { flown = 0; at.bats++; bats.visible = true; for (let i = 0; i < wings.length; i++) Object.assign(wings[i], { x: rand(-5.5, 5.5), y: rand(2.6, 6), z: z - FLOCK.from - rand(0, 6), vx: rand(-1.5, 1.5), vy: rand(-1.3, -0.2), beat: rand(0, 6), late: rand(0, 0.5) }); play('rustle', 0.4, 0.2, 2.3, 0.2); play('rustle', 0.3, -0.3, 2.9, 0.2, 0.35); }
  if (flown >= 0) {
    flown += dt; let near = false;
    for (let i = 0; i < wings.length; i++) { const b = wings[i]; if (flown > b.late) { b.z += FLOCK.fast * dt; b.x += (b.vx + 1.6 * Math.sin(flown * 5 + b.beat)) * dt; b.y = Math.max(1.75, b.y + b.vy * dt); } near ||= b.z < z + 4; dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0.2, 0.4 * Math.sin(flown * 3 + b.beat), 0.5 * Math.sin(flown * 4 + b.beat)); const beat = 2.2 * Math.sin(flown * 34 + b.beat); if (beats) beats.setX(i, beat / 1.15); dummy.scale.set(1.15, beats ? 1.15 : beat, 1.15); dummy.updateMatrix(); bats.setMatrixAt(i, dummy.matrix); }
    bats.instanceMatrix.needsUpdate = true; if (beats) beats.needsUpdate = true; mood.fear = Math.max(mood.fear, 0.45); if (!near || flown > 5) { flown = -1; bats.visible = false; }
  }
  // ----- the stag -----
  if (at.stag < STAGS.length && STAGS[at.stag][2] === 'dark') { // it only stands there and looks
    const [from, side] = STAGS[at.stag], gap = z + from, m = stags[0], on = gap < LURK.from && gap > -5, px = side * LURK.off, y = hill(px, -from); m.visible = back.visible = red.mesh.visible = on;
    if (on) {
      if (!wake) wake = rand(...LURK.wake); if (gap < wake) { if (!shy) { play('whisper', 0.12, side * 0.7, 0.6, 0.4); play('rustle', 0.35, side * 0.75, 0.9, 0.2); } shy += dt; mood.fear = Math.max(mood.fear, 0.8 * (1 - smooth(0.4, 2.5, shy))); }
      m.position.set(px, y, -from); m.scale.x = side; m.rotation.y = 0.35 * side; // the head towards the road
      back.position.set(px * 1.08, y + 1.5, -from - 2.6); back.material.uniforms.uOn.value = LURK.mist * smooth(LURK.from, 30, gap); 
      m.updateMatrix(); red.at.value.set(-0.8, 1.76, 0.3).applyMatrix4(m.matrix); red.open.value = smooth(0, 0.12, shy) * (1 - smooth(0.9, 0.98, shy) * (1 - smooth(1.06, 1.16, shy))); red.bright.value = 1.25;
    } else if (gap < 0) { shy = wake = 0; at.stag++; }
  } else if (at.stag < STAGS.length) {
    const [from, side, how] = STAGS[at.stag], gap = z + from, up = how === 'upright', m = stags[up ? 1 : 0], on = gap < STAG.from; m.visible = eyes.visible = back.visible = on;
    if (on) {
      if (gap < STAG.leaves) { if (!shy) { play('rustle', 0.4, side * 0.7, up ? 0.75 : 1.4, 0.2); if (up) for (let i = 0; i < 3; i++) footfall(0.4, side * 0.6, 0.62); } shy += dt; } // on two feet
      const px = side * (STAG.off + (up ? 2.2 : STAG.bolt) * shy + (up ? 0 : 3 * shy * shy)), y = hill(px, -from) + (up ? 0 : 0.35 * Math.abs(Math.sin(shy * 7))); m.position.set(px, y, -from); m.rotation.y = up ? 0 : (side < 0 ? 0 : Math.PI * 0) + 0.15 * side; m.scale.x = up ? 1 : side < 0 ? 1 : -1;
      back.position.set(px * 1.05, y + 1.6, -from - 2.2); back.material.uniforms.uOn.value = 1.1 * smooth(STAG.from, 28, gap) * (1 - smooth(0, 1.1, shy));
      eyes.position.set(px + (up ? 0 : -0.8 * m.scale.x), y + (up ? 2.37 : 1.77), -from + 0.17); if (up) mood.fear = Math.max(mood.fear, 0.6 * smooth(34, 14, gap));
      if (shy > (up ? 1.6 : 1.1) || gap < -6) { m.visible = eyes.visible = back.visible = false; shy = 0; at.stag++; }
    }
  }
}
