// The beauty of the forest on the way back (Day Bike): shafts of sun through the mist, drops of mist that catch the light, wild flowers on the verge, butterflies over the wet road,
// hornbills that fly across and deer that graze by the road. Where the birds and the deer are: HOME in js/story.js. Everything here stands in the road space of the way back.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOBILE, SEEN, BACK, rand, smooth, hill, onMap } from './config.js';
import { scene, U } from './core.js';
import { BEND, BEND_GLSL } from './route.js';
import { thin } from './dread.js';
import { NO_MIRROR, wrapped } from './night.js';
import { paint, rod, ball } from './friend.js';
import { stagShape } from './shades.js';
import { wild } from './wild.js';
import { play, hornbills } from './sound.js';
import { HOME } from './story.js';

// ---------- config (metres, seconds) ----------
const SHAFT = { count: MOBILE ? 14 : 26, patch: 84, long: 19, wide: [0.5, 1.7], off: [2.5, 13], strong: 0.3, near: [5, 16], far: [80, 52] }; // sunbeams: how many in so many metres, their length and half width, how far from the middle of the road, how bright, and where they come and go
const MOTE = { count: MOBILE ? 50 : 120, patch: 24, size: 0.011, bright: 0.85 };                             // drops of mist
const FLOWER = { count: MOBILE ? 60 : 150, from: 5.25, to: 7.9 };
const FLY = { count: MOBILE ? 16 : 34 };                                                                     // butterflies in 100 metres
const BIRD = { ahead: [-8, 92], across: [6, -5], high: [5.2, 15], time: 8.5, behind: 0.9, beat: 7.2, size: 1.25 };  // hornbills: they come from behind, low over the rider, and fly on down the road: metres ahead, to the side and up, first and last
const DEER = { shown: 170, off: 6.7, shy: 15, time: 2.6, away: 15 };

const TONE = { hornbill: 1.5, butterfly: 1 }; let plumage = null;                                                  // how bright they are

// ---------- light ----------
const eyeZ = { value: 0 }, gold = { value: 0 }, soft = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
function shafts() {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 1, 1, 6).translate(0, 0.5, 0)), a = new Float32Array(SHAFT.count * 4);
  for (let i = 0; i < SHAFT.count; i++) a.set([(i % 2 ? 1 : -1) * rand(...SHAFT.off), (i + Math.random()) / SHAFT.count, rand(...SHAFT.wide), Math.random()], i * 4);
  g.setAttribute('aPlace', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = SHAFT.count;
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ ...soft, side: THREE.DoubleSide, uniforms: { ...BEND, uEyeZ: eyeZ, uGold: gold, uTime: U.uTime, uSun: U.uSunDir, uCol: U.uSunCol },
    vertexShader: BEND_GLSL + `attribute vec4 aPlace; uniform float uEyeZ, uTime; uniform vec3 uSun; varying vec2 vUv; varying float vA, vId;
      void main(){ float z0 = uEyeZ - ${SHAFT.patch.toFixed(1)}, z = z0 + mod(aPlace.y * ${SHAFT.patch.toFixed(1)} - z0, ${SHAFT.patch.toFixed(1)});
        vec3 foot = roadBend(vec3(aPlace.x, 0.0, z)), p = foot + uSun * position.y * ${SHAFT.long.toFixed(1)} / max(uSun.y, 0.35) * 0.6, view = normalize(p - cameraPosition), side = normalize(cross(uSun, view));
        p += side * position.x * aPlace.z * (1.0 - 0.35 * position.y); vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z;
        vA = smoothstep(${SHAFT.near[0].toFixed(1)}, ${SHAFT.near[1].toFixed(1)}, d) * smoothstep(${SHAFT.far[0].toFixed(1)}, ${SHAFT.far[1].toFixed(1)}, d) * (0.22 + 0.95 * pow(max(dot(view, uSun), 0.0), 2.0)) * (0.7 + 0.3 * sin(uTime * 0.23 + aPlace.w * 40.0));
        vUv = vec2(position.x, position.y); vId = aPlace.w * 50.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uGold, uTime; uniform vec3 uCol; varying vec2 vUv; varying float vA, vId;
      void main(){ float x = vUv.x, rays = 0.62 + 0.38 * sin(x * 7.0 + vId) * sin(x * 13.0 - vId * 1.7 + uTime * 0.15), a = exp(-x * x * 3.6) * smoothstep(1.0, 0.8, abs(x)) * rays * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
        gl_FragColor = vec4(uCol * vec3(1.0, 0.96, 0.88) * a * vA * uGold * ${SHAFT.strong.toFixed(3)}, 1.0); }` }));
}
function motes() {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)), a = new Float32Array(MOTE.count * 4);
  for (let i = 0; i < MOTE.count; i++) a.set([rand(-7, 7), Math.random(), rand(0.3, 4), Math.random()], i * 4);
  g.setAttribute('aPlace', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = MOTE.count;
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ ...soft, uniforms: { ...BEND, uEyeZ: eyeZ, uGold: gold, uTime: U.uTime, uSun: U.uSunDir, uCol: U.uSunCol },
    vertexShader: BEND_GLSL + `attribute vec4 aPlace; uniform float uEyeZ, uTime; uniform vec3 uSun; varying vec2 vUv; varying float vA;
      void main(){ float s = aPlace.w * 60.0, z0 = uEyeZ - ${MOTE.patch.toFixed(1)}, z = z0 + mod(aPlace.y * ${MOTE.patch.toFixed(1)} + 0.3 * sin(uTime * 0.3 + s) - z0, ${MOTE.patch.toFixed(1)});
        vec3 p = roadBend(vec3(aPlace.x + 0.6 * sin(uTime * 0.21 + s), aPlace.z + 0.4 * sin(uTime * 0.33 + s * 1.7), z)); vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z;
        vA = smoothstep(1.2, 3.0, d) * smoothstep(${MOTE.patch.toFixed(1)}, 12.0, d) * (0.15 + pow(max(dot(normalize(p - cameraPosition), uSun), 0.0), 3.0)) * (0.55 + 0.45 * sin(uTime * 1.1 + s));
        vUv = position.xy; mv.xy += position.xy * ${MOTE.size.toFixed(4)} * (0.7 + 0.8 * aPlace.w) * (1.0 + 0.06 * d); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uGold; uniform vec3 uCol; varying vec2 vUv; varying float vA; void main(){ gl_FragColor = vec4(uCol * exp(-dot(vUv, vUv) * 3.5) * smoothstep(1.0, 0.7, length(vUv)) * vA * uGold * ${MOTE.bright.toFixed(2)}, 1.0); }` }));
}

// ---------- flowers and butterflies ----------
function bunch(petal, heart, petals, r) { // a few stems with an open flower on each
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, d = 0.05 + 0.035 * i, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.36 + 0.2 * ((i * 5 % 7) / 7), top = [x * 1.7, h, z * 1.7], head = [];
    parts.push(rod([x, -0.05, z], top, 0.004, 0x3c5a26, 0.003, 4));
    for (let k = 0; k < petals; k++) head.push(paint(new THREE.CircleGeometry(r * 0.5, 5).scale(0.62, 1, 1).translate(0, r * 0.62, 0).rotateX(-0.25).rotateZ(k / petals * Math.PI * 2), petal));
    head.push(paint(new THREE.SphereGeometry(r * 0.26, 6, 4), heart));
    for (const q of head) parts.push(q.rotateX(-1.0 + 0.5 * Math.sin(i * 3)).rotateY(i * 1.9).translate(...top));
  }
  return mergeGeometries(parts.map(q => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; }));
}
function wings() { // both lie flat, along x; the shader folds them
  const parts = [];
  for (const s of [-1, 1]) {
    for (const [x, z, rx, rz, turn] of [[0.052, -0.024, 0.052, 0.034, 0.5], [0.04, 0.034, 0.038, 0.032, -0.5]]) {
      parts.push(paint(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(rx, 1, rz).rotateY(turn * s).translate(x * s, 0, z), (px, py, pz) => Math.hypot((px - x * s) / rx, (pz - z) / rz) > 0.9 ? 0x4a3a20 : 0xffffff));
    }
  }
  parts.push(rod([0, 0, -0.04], [0, 0, 0.05], 0.005, 0x1c1814, 0.003, 5));
  return mergeGeometries(parts.map(q => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; }));
}
const FLUTTER = `
  float id = aPlace.z * 9.0, go = uTime * (0.5 + 0.3 * fract(id)) + id * 3.0, open = 0.15 + 1.2 * abs(sin(uTime * (8.0 + 4.0 * fract(id * 1.7)) + id * 5.0));
  vec3 q = vec3(position.x * cos(open), abs(position.x) * sin(open) + position.y, position.z); float face = go * 0.9 + 1.5 * sin(go * 0.7), cf = cos(face), sf = sin(face);
  transformed = vec3(cf * q.x + sf * q.z, q.y, cf * q.z - sf * q.x) * aPlace.w * smoothstep(1.2, 3.0, uEyeZ - zz) * smoothstep(60.0, 45.0, uEyeZ - zz);
  root.y += 0.45 + 0.9 * fract(id * 3.3) + 0.35 * sin(go * 2.3) + 0.12 * sin(uTime * 6.0 + id); root.xz += vec2(1.1 * sin(go), 1.1 * cos(go * 0.8));`;

// ---------- hornbills ----------
function hornbill() {
  if (wild.hornbill) { const p = wild.hornbill.parts, coat = plumage ??= thin(wild.hornbill.coat(TONE.hornbill, true)), g = new THREE.Group(); g.add(new THREE.Mesh(p.body, coat)); g.wings = [p.wing0, p.wing1].map(q => { const m = new THREE.Mesh(q, coat); g.add(m); return m; }); g.rotation.order = 'YXZ'; g.scale.setScalar(BIRD.size); return g; }
  const BLACK = 0x15161a, WHITE = 0xd8d4c4, GOLD = 0xe0a52c, g = new THREE.Group(), mat = thin(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const flat = list => mergeGeometries(list.map(q => { const n = q.index ? q.toNonIndexed() : q; if (n.attributes.uv) n.deleteAttribute('uv'); return n; }));
  g.add(new THREE.Mesh(flat([
    ball(0, 0, 0, 0.12, BLACK, 0.9, 0.85, 2.1), rod([0, 0.02, -0.2], [0, 0.05, -0.5], 0.065, GOLD, 0.05), ball(0, 0.06, -0.54, 0.068, BLACK, 0.9, 1, 1.15),
    rod([0, 0.05, -0.58], [0, -0.03, -0.86], 0.042, GOLD, 0.008), rod([0, 0.115, -0.52], [0, 0.1, -0.7], 0.034, GOLD, 0.02), // the bill, and the casque on top of it
    paint(new THREE.BoxGeometry(0.22, 0.012, 0.46).translate(0, 0, 0.42), (x, y, z) => z > 0.3 ? WHITE : BLACK), paint(new THREE.BoxGeometry(0.225, 0.014, 0.09).translate(0, 0, 0.48), BLACK),
  ]), mat));
  const wing = s => {
    const w = new THREE.PlaneGeometry(0.86, 0.36, 14, 8).rotateX(-Math.PI / 2).translate(0.43, 0, 0), p = w.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = x / 0.86, z = p.getZ(i); p.setXYZ(i, s * (x + 0.05), 0.05 * Math.sin(k * 3), z * (1 - 0.35 * k * k) + 0.1 * k * k + (z > 0.12 ? 0.03 * Math.abs(Math.sin(k * 22)) : 0)); }
    return paint(w, (x, y, z) => { const k = Math.abs(x) / 0.9; return z > 0.13 - 0.02 * k ? WHITE : k < 0.86 && z > -0.02 && z < 0.055 ? GOLD : BLACK; });
  };
  g.wings = [-1, 1].map(s => { const m = new THREE.Mesh(wing(s), mat); m.geometry.computeVertexNormals(); g.add(m); return m; });
  g.rotation.order = 'YXZ'; g.scale.setScalar(BIRD.size); return g;
}

// ---------- build ----------
const birds = [], herd = [], only = [];
let flight = 0, air = -1, side = 1;
export function buildMorning() {
  const own = (o, layer) => { o.traverse(q => { q.frustumCulled = false; if (layer) q.layers.set(layer); }); o.userData.rides = true; o.visible = false; scene.add(o); only.push(o); return o; };
  const rays = own(shafts(), NO_MIRROR), drops = own(motes(), NO_MIRROR); rays.renderOrder = drops.renderOrder = 6;
  const petals = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), sway = 'transformed.xz += position.y * position.y * 0.16 * vec2(sin(uTime * 1.6 + zz * 1.3), cos(uTime * 1.2 + zz));';
  const kinds = [[bunch(0xf4f1e6, 0xe2a01e, 6, 0.034), [0xffffff, 0xfff6e0]], [bunch(0x9a6fc4, 0xf0d060, 5, 0.03), [0xffffff, 0xe6d0ff, 0xffd0f0]], [bunch(0xf0c22a, 0xb8701a, 7, 0.026), [0xffffff, 0xffe4b0]]];
  for (const [geo, tones] of kinds) {
    const n = Math.round(FLOWER.count / 3); let x = 6, y = 0; // they grow in patches of five
    const m = wrapped(geo, n, 100, 88, petals(), i => { if (i % 5 === 0) { x = (Math.random() < 0.5 ? -1 : 1) * rand(FLOWER.from, FLOWER.to); y = (i + Math.random() * 5) / n; } return [x + rand(-0.45, 0.45), (y + rand(-0.008, 0.008) + 1) % 1, rand(0, 6.28), rand(1.1, 1.8)]; }, i => tones[i % tones.length], sway, 0.5);
    m.layers.set(NO_MIRROR);
  }
  const TONES = [0xf6e27a, 0xfaf6e4, 0xf2c54a, 0xf6e27a, 0xe58a3a, 0xb9d8e8];
  only.push(wrapped(wild.butterfly ? wild.butterfly.geo : wings(), FLY.count, 100, 88, wild.butterfly ? Object.assign(wild.butterfly.coat(TONE.butterfly, true), { normalMap: null, side: THREE.DoubleSide }) : petals(), i => [(i % 3 ? 1 : 0.45) * rand(-6.5, 6.5), (Math.floor(i / 4) * 4 + rand(0, 1.6)) / FLY.count % 1, rand(0, 6.28), rand(0.9, 1.5)], i => TONES[i % TONES.length], FLUTTER, 0.5)); only[only.length - 1].visible = false;
  for (let i = 0; i < 2; i++) { const b = hornbill(); own(b); birds.push(b); }
  const hide = wild.stag ? wild.stag.coat(2.2, true) : new THREE.MeshLambertMaterial({ color: 0x6e4c30 }), shape = wild.stag ? wild.stag.geo : stagShape(false);
  for (const [at, s, big, on] of HOME.deer) { const m = own(new THREE.Mesh(shape, hide)); m.scale.setScalar(big); herd.push({ m, at, s, on, t: 0 }); }
}
export { birds }; export const flies = () => only.find(o => o.isMesh && wild.butterfly && o.geometry.attributes.aPlace && o.material.map); // for trying things out
export function showMorning() { for (const o of only) if (!birds.includes(o) && !herd.some(h => h.m === o)) o.visible = true; }

export function turnMorning(z) { // the road is ridden the other way now: birds and deer of that way
  flight = 0; while (flight < HOME.birds.length && HOME.birds[flight][0] < -z + 20) flight++;
  for (const h of herd) h.t = z + h.at > DEER.shown ? 0 : DEER.time;
}

// ---------- each frame ----------
const mixed = THREE.MathUtils.lerp;
export function updateMorning(dt, t, z, sunny) { // sunny: 0 to 1, how much of the sun comes through
  eyeZ.value = z; gold.value = sunny;
  if (air < 0 && flight < HOME.birds.length && -z >= HOME.birds[flight][0]) { air = 0; side = HOME.birds[flight++][1]; hornbills(side); }
  if (air >= 0) {
    air += dt; let any = false;
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i], k = (air - i * BIRD.behind) / BIRD.time, on = k > 0 && k < 1; b.visible = on; if (k < 1) any = true; if (!on) continue;
      const x0 = side * BIRD.across[0], x1 = side * BIRD.across[1], x = mixed(x0, x1, k), w = Math.sin(air * BIRD.beat + i * 1.4), beats = 0.35 + 0.65 * smooth(-0.3, 0.4, Math.sin(air * 1.15 + i)); // a few beats, then they glide
      b.position.set(x, mixed(...BIRD.high, k) + 0.12 * w * beats + i * 0.9, z - mixed(...BIRD.ahead, k) - i * 2.5);
      b.rotation.set(0.05, Math.atan2(x0 - x1, BIRD.ahead[1] - BIRD.ahead[0]), side * 0.08); for (const m of b.wings) m.rotation.z = (m === b.wings[0] ? -1 : 1) * (0.12 + 0.55 * w * beats);
    }
    if (!any) air = -1;
  }
  for (let i = 0; i < herd.length; i++) {
    const h = herd[i], gap = z + h.at, m = h.m; m.visible = gap < DEER.shown && gap > -6 && h.t < DEER.time; if (!m.visible) continue;
    if (gap < DEER.shy + h.on * 3) { if (h.t === 0) play('rustle', 0.3, h.s * 0.6, 0.95, 0.15); h.t += dt; }
    const k = h.t / DEER.time, turn = smooth(0, 0.22, k), x = h.s * (DEER.off + h.on + DEER.away * k * k), hop = Math.abs(Math.sin(h.t * 7)) * smooth(0.1, 0.3, k); // looks up, turns and is gone among the trees
    m.position.set(x, hill(BACK.value ? -x : x, onMap(-h.at)) + 0.28 * hop, -h.at); m.rotation.set(0, (h.s > 0 ? 0 : Math.PI) + h.s * (0.7 + 2.3 * turn) + 0.03 * Math.sin(t * 0.7 + i), 0);
  }
}
