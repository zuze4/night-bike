// What the rider has to get round on the road at night: broken branches (ride into them and one goes down), a log in a heap of leaves, holes full of water, wild pigs in a line, and a stag that bursts out of the dark beside the rider and stops dead three metres in front of the wheel.
// Where: HURDLES in js/story.js (the stags by lot, DASHES). Something comes every three kilometres once the first five are over; the first two are why the friend gets away. js/friend.js asks clearLine() where to ride, so whoever watches her light learns the way through.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DAY, START_Z, hill, smooth, rand } from './config.js';
import { scene, camera, dummy } from './core.js';
import { redEyes } from './owl.js';
import { bike } from './bike.js';
import { topple, upset, isDown, balance } from './balance.js';
import { tex, branchTex, clump } from './assets.js';
import { thin, mood } from './dread.js';
import { pale } from './giants.js';
import { stagShape, form } from './shades.js';
import { place, play, footfall, scurry } from './sound.js';
import { HURDLES } from './story.js';
import { wild } from './wild.js';
import { get } from './sculpted.js';

// ---------- config ----------
const WOOD = { shown: DAY ? 170 : 75, bark: [0.78, 0.69, 0.58], leaf: 0x59634a, slow: 2.6 }; // metres ahead from which branches are drawn, their colours, and the speed (metres a second) below which the wheel only bumps over them
const RUN = { from: 6.8, start: [7.5, 10], stop: 3, time: 0.7, late: 90, stay: 1.6, away: 10, half: 0.95, deep: 0.7, lane: 2.6, stride: 21, slow: 4, turn: 0.6, stand: 0.22 }; // the stag: metres from the middle of the road where it breaks out, metres ahead of the rider there (wide screen, tall screen) and where it stops, seconds in between; for how many metres it waits for a rider who is slow or staggering; seconds it stands, metres a second as it leaves, half its length and depth for the wheel, how far from the middle it may stop, how fast the legs go, the speed under which it does not come, how far it is turned up the road while it runs and when it stands (radians)
const PIGS = { n: 5, speed: 5.6, warn: 2.5, near: 14, far: 31, step: 1.5, gap: 2.15, aside: 2, lane: 2.7, half: 0.72, deep: 0.55, shown: 11.5, stride: 24, before: 2 }; // the pigs: how many, metres a second, as above, metres from one to the next, from the middle of the gap to the pigs on each side of it, how far to the side of the rider the gap will be and how far from the middle at most, half the length and depth of one for the wheel, metres from the middle where they come out of the dark, how fast the legs go, how many run before the gap
const FACE = [-0.8, 1.76, 0.3]; // where its eyes are
const NIGH = [0.045, 2, 17]; // so close to the lamp everything would be white: the share of its colour that is left at so many metres, and all of it from so many on
const dimmed = `diffuseColor.rgb *= mix(${NIGH[0].toFixed(2)}, 1.0, smoothstep(${NIGH[1].toFixed(1)}, ${NIGH[2].toFixed(1)}, length(vFogV)));`;
const dim = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + dimmed); }; m.customProgramCacheKey = () => 'dimmed'; return m; };

const made = await get('boughs', !DAY), BOUGH = 0.9; // three broken boughs, 2 m long, and the log, from Blender (design/blender/woods.py); how bright
const wood = [], runs = [], holes = [], herds = [], leg = { uRun: { value: 0 }, uLeg: { value: 0 } }, trot = { uRun: { value: 1 }, uLeg: { value: 0 } };
let pigs = null, veil = null, stag = null, eyes = null, back = null;
export const hurdles = { get stag() { return stag; }, get pigs() { return pigs; }, runs, wood, holes, herds }; // for trying things out
export function buildHurdles() {
  if (DAY) return;
  const bark = dim(thin(new THREE.MeshStandardMaterial({ map: tex.bark, normalMap: tex.bark_n, roughness: 0.9, color: new THREE.Color(...WOOD.bark) }))), leaf = dim(thin(new THREE.MeshLambertMaterial({ map: branchTex, color: WOOD.leaf, alphaTest: 0.36, side: THREE.DoubleSide })));
  const UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion();
  const stick = (from, to, r0, r1) => { a.set(...from); b.set(...to).sub(a); const len = b.length(); return new THREE.CylinderGeometry(r1, r0, len, 7, 2).translate(0, len / 2, 0).applyQuaternion(q.setFromUnitVectors(UP, b.normalize())).translate(a.x, a.y, a.z).toNonIndexed(); };
  const rough = made?.material(BOUGH, q => dim(thin(q)));
  for (const [at, what, how] of HURDLES) {
    if (what === 'stag') { runs.push({ at, side: how, state: -START_Z > at ? 'gone' : 'wait', t: 0, x: 0, z: 0 }); continue; }
    if (what === 'pigs') { herds.push({ at, side: how, state: -START_Z > at ? 'gone' : 'wait', x: 0, z: 0, t: 0 }); continue; }
    if (what === 'hole') { holes.push(hole(at, how)); continue; }
    const sticks = [], leaves = [], solid = [], { spans } = how, put = (name, x, z, scale, turn) => { const o = new THREE.Mesh(made.parts[name], rough); o.position.set(x, 0, z); o.scale.copy(scale); o.rotation.y = turn; solid.push(o); };
    if (what === 'log') { const [[x0, x1]] = spans; if (made) put('log', (x0 + x1) / 2, 0, new THREE.Vector3((x1 - x0) / 2.5, 1, 1), 0); else sticks.push(stick([x0, 0.17, 0.12], [x1, 0.15, -0.14], 0.15, 0.12), stick([x1 - 0.5, 0.2, -0.1], [x1 - 0.2, 0.52, 0.1], 0.045, 0.02)); leaves.push(clump(4, 1).scale(0.2, 0.14, 0.2).translate(x1 - 0.3, 0.3, 0.1)); } // only its ends show
    else {
    for (const [x0, x1] of spans) { // one long bough across the span, with side branches that stand up, and leaves still on it
      const wide = x1 - x0, inside = x => Math.min(x1, Math.max(x0, x)), n = Math.max(1, Math.round(wide / 1.7));
      for (let i = 0; i < n; i++) { // each bough lies its own way, bent twice, thick at one end
        const mid = x0 + wide * (i + 0.5) / n, way = Math.random() < 0.5 ? 1 : -1, long = Math.min(wide, rand(1.9, 2.9)) / 2, slant = rand(-0.75, 0.75), r = rand(0.055, 0.1), pts = [];
        if (made) { // it fills the same width, turned as it fell; a second, smaller one across it
          const turn = Math.atan2(-slant, long) * 0.8, k = long / Math.cos(turn), s = 0.75 + r * 4; put('bough' + (i + Math.floor(at)) % 3, Math.min(x1 - long, Math.max(x0 + long, mid)), 0, new THREE.Vector3(k, s, s), turn + (way < 0 ? Math.PI : 0));
          const l = long * 0.62; put('bough' + (i + 1 + Math.floor(at)) % 3, Math.min(x1 - l, Math.max(x0 + l, mid + rand(-0.4, 0.4))), rand(-0.3, 0.3), new THREE.Vector3(l * 1.1, 0.7, 0.7), rand(-0.45, 0.45) + (way > 0 ? Math.PI : 0));
          for (let k = 0; k < 9; k++) { const z = rand(0.24, 0.4); leaves.push(clump(5, 1).scale(z, z * 0.7, z).rotateY(rand(0, 6)).translate(inside(mid + rand(-1, 1) * long), rand(0.1, 0.4), rand(-0.6, 0.6))); }
          continue;
        }
        for (let k = 0; k < 5; k++) { const u = k / 4 * 2 - 1; pts.push([inside(mid + way * u * long), r + 0.05 + 0.16 * Math.sin(k * 1.9 + i) ** 2, u * slant + rand(-0.13, 0.13)]); }
        for (let k = 0; k < 4; k++) {
          const p = pts[k], e = pts[k + 1], q0 = 1 - k * 0.2; sticks.push(stick(p, e, r * q0, r * (q0 - 0.2)));
          for (let m = 0; m < 3; m++) { const h = rand(0, 1), c = [p[0] + (e[0] - p[0]) * h, p[1] + (e[1] - p[1]) * h, p[2] + (e[2] - p[2]) * h], d = [inside(c[0] + way * rand(0.1, 0.55)), rand(0.06, 0.6), c[2] + rand(-0.6, 0.6)], tip = [inside(d[0] + way * rand(0.05, 0.3)), Math.max(0.03, d[1] + rand(-0.12, 0.2)), d[2] + rand(-0.25, 0.25)];
            sticks.push(stick(c, d, 0.026, 0.014), stick(d, tip, 0.013, 0.005)); if (k > 0 && m < 2) { const z = rand(0.24, 0.4); leaves.push(clump(5, 1).scale(z, z * 0.7, z).rotateY(rand(0, 6)).translate(tip[0], Math.max(0.1, tip[1]), tip[2])); } }
        }
      }
    }
    }
    for (let i = 0; i < 8; i++) { const x = rand(-4.4, 4.4), z = rand(-2.5, 2.5), t = rand(0, 6.28), l = rand(0.12, 0.3); sticks.push(stick([x, 0.012, z], [x + Math.cos(t) * l, 0.015, z + Math.sin(t) * l], 0.01, 0.006)); } // crumbs that hurt nobody
    const g = new THREE.Group(); g.add(new THREE.Mesh(mergeGeometries(sticks), bark), new THREE.Mesh(mergeGeometries(leaves), leaf), ...solid); g.position.z = -at; g.visible = false; g.traverse(o => { o.frustumCulled = false; }); scene.add(g);
    wood.push({ group: g, at, spans, gap: how.gap, done: -START_Z > at });
  }
  const furry = (color, leg, tall, made) => { // tall: how high the legs reach
  const hide = thin(made ?? new THREE.MeshLambertMaterial({ color })), T = tall.toFixed(2);
  hide.onBeforeCompile = s => { Object.assign(s.uniforms, leg); s.vertexShader = 'uniform float uRun, uLeg; varying vec3 vHide;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vHide = position / ${T};
    float low = ${T} * clamp(1.0 - position.y / ${T}, 0.0, 1.0), hind = ${made ? 'smoothstep(-0.22, 0.22, position.x)' : 'step(0.0, position.x)'}, step0 = uLeg + hind * 2.7 + ${made ? 'smoothstep(-0.07, 0.07, position.z)' : 'step(0.0, position.z)'} * 0.6; transformed.x += uRun * low * 0.62 * sin(step0); transformed.y += uRun * low * 0.2 * max(0.0, cos(step0));`);
    s.fragmentShader = 'varying vec3 vHide; float hairs(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9, 78.2, 37.7))) * 43758.5); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
${made ? '' : `    float grain = hairs(vHide * vec3(22.0, 90.0, 60.0)) * 0.5 + hairs(vHide * vec3(9.0, 34.0, 24.0)) * 0.5, up = smoothstep(0.8, 1.35, vHide.y);
    diffuseColor.rgb *= (0.6 + 0.6 * grain) * mix(0.42, 1.0, smoothstep(0.1, 0.95, vHide.y)) * mix(1.15, 0.6, up * step(-0.45, vHide.x));`}
    ${dimmed}`); }; // coarse wet hair, dark legs and a dark back
  hide.customProgramCacheKey = () => 'running' + T + !!made; return hide; }; // the legs swing in pairs
  stag = wild.stag ? new THREE.Mesh(wild.stag.geo, furry(0, leg, 1, wild.stag.coat(0.6, true))) : new THREE.Mesh(stagShape(false), furry(0x3a291c, leg, 1));
  const four = [[-0.3, 0.11], [-0.36, -0.1], [0.36, 0.1], [0.3, -0.11]].map(([x, z]) => [[x, 0.42, z], [x, 0.0, z], 0.085, 0.035]);
  pigs = wild.boar ? new THREE.InstancedMesh(wild.boar.geo, furry(0, trot, 0.45, wild.boar.coat(1, true)), PIGS.n) : new THREE.InstancedMesh(form([[[0.34, 0.52, 0], [-0.3, 0.6, 0], 0.2, 0.27], [[-0.42, 0.57, 0], [-0.72, 0.44, 0], 0.2, 0.12], [[-0.72, 0.43, 0], [-0.95, 0.35, 0], 0.1, 0.055], [[-0.5, 0.74, 0.1], [-0.54, 0.88, 0.14], 0.045, 0.015], [[-0.5, 0.74, -0.1], [-0.54, 0.88, -0.14], 0.045, 0.015], [[0.5, 0.6, 0], [0.64, 0.42, 0.02], 0.025, 0.014], ...four], [-1.05, -0.04, -0.36], [0.72, 0.95, 0.36], 0.03, 0.05), furry(0x4a3a2e, trot, 0.45), PIGS.n); pigs.visible = pigs.frustumCulled = false; scene.add(pigs);
  veil = pale(15, 5); scene.add(veil); stag.rotation.order = 'YXZ'; eyes = redEyes(0.5); eyes.gap.value = 0.055; back = pale(7, 5);
  for (const o of [stag, eyes.mesh, back]) { o.visible = o.frustumCulled = false; scene.add(o); }
}
function hole(at, { x, half, gap }) { // broken tar round black water
  const g = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), p = g.attributes.position, edge = a => 1 + 0.1 * Math.sin(a * 3 + at) + 0.07 * Math.sin(a * 7) + 0.04 * Math.sin(a * 13 + 1); for (let i = 1; i < p.count; i++) { const e = edge(Math.atan2(p.getZ(i), p.getX(i))); p.setX(i, p.getX(i) * e * half); p.setZ(i, p.getZ(i) * e * half * 1.25); }
  const bits = []; for (let i = 0; i < 70; i++) { const a = rand(0, 6.28), e = edge(a) * rand(0.96, 1.16), k = rand(0.03, 0.085); bits.push(new THREE.DodecahedronGeometry(k, 0).scale(1, 0.45, 1).rotateY(rand(0, 6)).translate(Math.cos(a) * e * half, k * 0.15, Math.sin(a) * e * half * 1.25)); }
  const group = new THREE.Group(), pit = new THREE.Mesh(g, thin(new THREE.MeshStandardMaterial({ color: 0x020202, roughness: 0.12, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))), rim = new THREE.Mesh(mergeGeometries(bits), dim(thin(new THREE.MeshLambertMaterial({ color: 0x4a4844 })))); pit.position.y = 0.012; pit.frustumCulled = rim.frustumCulled = false; group.add(pit, rim); group.position.set(x, 0, -at); group.visible = false; scene.add(group);
  return { group, at, x, half, gap, done: -START_Z > at };
}
export function clearLine(z) { // where somebody who sees well would ride here: metres from the middle of the road, and how much it matters (0 to 1), or nothing
  for (const list of [wood, holes]) for (const w of list) { const d = z + w.at; if (d > -7 && d < 20) { line.x = w.gap; line.k = smooth(20, 6, d) * smooth(-7, -2, d); return line; } }
  return null;
}
const line = { x: 0, k: 0 };

let before = START_Z;
export function updateHurdles(dt, t, x, z) {
  if (DAY) return;
  for (const w of wood) {
    const d = z + w.at; w.group.visible = d < WOOD.shown && d > -10;
    if (w.done || d > 0) continue;
    w.done = true; if (before + w.at < -1 || isDown()) continue; const span = w.spans.find(([a, b]) => x > a - 0.12 && x < b + 0.12); if (!span) continue;
    play('snap', 0.7, 0, 0.8, 0.12); play('crack', 0.4, 0, 1.25, 0.12); play('rustle', 0.4, 0, 1.3, 0.05);
    if (bike.speed > WOOD.slow) topple(x < (span[0] + span[1]) / 2 ? -1 : 1); else upset(1, 0.5);
  }
  for (const h of holes) {
    const d = z + h.at; h.group.visible = d < WOOD.shown && d > -8; if (h.done || d > 0.3) continue;
    h.done = true; if (before + h.at < -1 || isDown() || Math.abs(x - h.x) > h.half) continue;
    play('knock', 0.8, 0, 0.6, 0.05); play('drip', 0.6, -0.1, 0.5, 0.1); play('drip', 0.5, 0.15, 0.7, 0.1, 0.07); play('skid', 0.3, 0, 0.8, 0.05); mood.fear = Math.max(mood.fear, 0.8); upset(x < h.x ? -1 : 1, 1);
  }
  herd(dt, x, z); before = z;
  let r = null; for (const q of runs) if (q.state !== 'gone') { r = q; break; }
  const on = r && r.state !== 'wait'; stag.visible = eyes.mesh.visible = back.visible = !!on; if (!r) return;
  if (r.state === 'wait') {
    const over = -z - r.at; if (over < 0) return; if (over > RUN.late) { r.state = 'gone'; return; }
    if (bike.speed < RUN.slow || balance.state !== 'up') return;
    r.state = 'run'; r.t = 0; r.stop = Math.max(-RUN.lane, Math.min(RUN.lane, x)); r.first = RUN.start[camera.aspect < 1 ? 1 : 0]; mood.fear = 1; // where the rider is now: whoever moves at once gets past
    scurry('burst', r.side * 0.85); play('rustle', 1, r.side * 0.85, 1.4, 0.1); play('crack', 0.6, r.side * 0.8, 1.4, 0.15); for (let i = 0; i < 3; i++) footfall(0.6, r.side * (0.7 - i * 0.2), 0.7);
  }
  r.t += dt; let run = 1, tip = 0, turn = RUN.turn; const s = r.side;
  if (r.state === 'run') { // slanting across in front of the rider, and all the while it is ahead of the wheel
    const k = Math.min(1, r.t / RUN.time), e = k < 0.7 ? k * 1.16 : 0.812 + 0.188 * (1 - ((1 - k) / 0.3) ** 2); r.x = s * RUN.from + (r.stop - s * RUN.from) * e; r.z = z - (r.first + (RUN.stop - r.first) * Math.min(1, e * 1.05)); run = 1 - smooth(0.8, 1, k); tip = 0.2 * smooth(0.68, 0.88, k) * (1 - smooth(0.94, 1, k)); turn += (RUN.stand - RUN.turn) * smooth(0.7, 1, k);
    if (k === 1) { r.state = 'stand'; r.t = 0; play('skid', 0.2, 0, 0.7, 0.1); footfall(0.6, 0.1 * s, 0.75); }
  } else if (r.state === 'stand') { // it looks into the lamp and does not know where to go
    run = 0; turn = RUN.stand; const gap = z - r.z, hit = Math.abs(gap) < RUN.deep && Math.abs(x - r.x) < RUN.half;
    if (hit && !isDown()) { if (bike.speed > 1.5) { play('knock', 0.8, 0, 0.5, 0.1); play('rustle', 0.5, 0, 0.8, 0.1); topple(x < r.x ? -1 : 1); } else upset(1, 0.5); }
    if (hit || gap < -1 || r.t > RUN.stay) { r.state = 'leave'; r.t = 0; scurry('away', -s * 0.5); }
  } else { r.x -= s * RUN.away * Math.min(1, r.t * 2.5) * dt; r.z -= 4 * dt; if (Math.abs(r.x) > 15 || z - r.z < -12) { r.state = 'gone'; stag.visible = eyes.mesh.visible = back.visible = false; return; } }
  leg.uRun.value = run; leg.uLeg.value = (r.t * RUN.stride) % 6.283; const beat = Math.sin(r.t * RUN.stride / 2), y = hill(r.x, r.z) + run * 0.24 * Math.abs(beat); // it faces the way it runs
  stag.position.set(r.x, y, r.z); stag.scale.set(s, 1, 1); stag.rotation.set(0, -s * turn, -s * (tip + run * 0.08 * beat));
  stag.updateMatrix(); eyes.at.value.set(FACE[0], FACE[1], FACE[2]).applyMatrix4(stag.matrix); eyes.open.value = 1; eyes.bright.value = 0.8 * smooth(9, 6.5, Math.abs(r.x));
  back.position.set(r.x, y + 1.3, r.z - 3); back.material.uniforms.uOn.value = 0.5 * smooth(8, 4, Math.abs(r.x));
}

function herd(dt, x, z) { // one pig after another across the road, and one gap to slip through
  let h = null; for (const q of herds) if (q.state !== 'gone') { h = q; break; }
  const on = h && h.state === 'run'; pigs.visible = veil.visible = !!on; if (!h) return;
  const gap = z + h.at, dir = -h.side;
  if (!on) {
    if (gap < 0) { h.state = 'gone'; return; } if (bike.speed < 3 || isDown() || gap > Math.min(PIGS.far, Math.max(PIGS.near, bike.speed * PIGS.warn))) return;
    h.state = 'run'; h.t = 0; h.z = -h.at; h.x = Math.max(-PIGS.lane, Math.min(PIGS.lane, x + (x > 0 ? -1 : 1) * PIGS.aside)) - dir * PIGS.speed * gap / bike.speed; // where the gap is now, so that it is there when the rider is
    scurry('burst', h.side * 0.8); play('rustle', 0.9, h.side * 0.8, 0.8, 0.15); play('crack', 0.45, h.side * 0.85, 1.2, 0.2); mood.fear = Math.max(mood.fear, 0.85);
  }
  h.t += dt; h.x += dir * PIGS.speed * dt; trot.uLeg.value = (h.t * PIGS.stride) % 6.283; let near = 0;
  if (Math.floor(h.t * 9) !== Math.floor((h.t - dt) * 9)) footfall(0.4, Math.max(-0.9, Math.min(0.9, h.x * 0.08)), 1.25);
  for (let i = 0; i < PIGS.n; i++) {
    const j = i < PIGS.before ? PIGS.gap + PIGS.step * i : -PIGS.gap - PIGS.step * (i - PIGS.before), px = h.x + dir * j, pz = h.z + 0.28 * Math.sin(i * 2.4), size = i === PIGS.n - 1 ? 0.62 : 1 - 0.09 * (i % 3), seen = Math.abs(px) < PIGS.shown; if (seen) near++;
    dummy.position.set(px, hill(px, pz) + 0.07 * Math.abs(Math.sin(h.t * PIGS.stride / 2 + i * 1.3)), pz); dummy.rotation.set(0, dir < 0 ? 0 : Math.PI, 0.06 * Math.sin(h.t * PIGS.stride / 2 + i * 1.3)); dummy.scale.setScalar(seen ? size : 0.0001); dummy.updateMatrix(); pigs.setMatrixAt(i, dummy.matrix);
    if (!isDown() && seen && Math.abs(z - pz) < PIGS.deep && Math.abs(x - px) < PIGS.half * size) { play('knock', 0.7, 0, 0.55, 0.1); play('rustle', 0.6, 0, 0.7, 0.1); if (bike.speed > 1.5) topple(dir); else upset(dir, 0.5); }
  }
  pigs.instanceMatrix.needsUpdate = true; veil.position.set(0, 1, h.z - 3); veil.material.uniforms.uOn.value = 1.15 * smooth(0, 0.6, h.t);
  if (!near && h.t > 2 && h.x * dir > 0) { h.state = 'gone'; pigs.visible = veil.visible = false; scurry('away', dir * 0.7); }
}
