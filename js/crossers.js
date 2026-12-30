// Small animals that cross the road in front of the rider: a squirrel that darts over, and a snake that slides past the front wheel.
// js/story.js says where (CROSSINGS). One at a time; both come from js/wild.js, and the ones sculpted here are shown without it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rand, smooth } from './config.js';
import { scene } from './core.js';
import { cone, dist, melt, trace } from './melt.js';
import { clearer, mood } from './dread.js';
import { play, scurry } from './sound.js';
import { bike } from './bike.js';
import { upset } from './balance.js';
import { CROSSINGS } from './story.js';
import { wild } from './wild.js';

// ---------- config ----------
const SQUIRREL = { size: 2, speed: 6.5, from: 6.4, ahead: 8, stride: 0.8, hop: 0.035, fear: 0.5 }; // larger than life, or it would be missed; metres a second; metres from the road centre where it starts; metres before the wheel when it crosses the rider's line; length of a bound, and how far the feet leave the road in it; how much it frightens
const SNAKE = { long: 2.1, thick: 0.046, seen: 32, speed: 1.7, least: 0.8, most: 4, clear: -0.8, aim: 11, wave: 0.19, every: 0.95, fear: 0.55 }; // metres from nose to tail as it lies; metres before it when it sets off; its speed, and between what it may change so that it lies across the rider's way when they get there, with so much of its tail still to come (steer to the side it came from, or stop); how far off it stops minding where the rider is; how wide and how long its bends are

const TONE = { squirrel: 0.5, snake: 0.34 }; // how much of their colour is left
const tint = (g, paint) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { paint(c, p.getX(i), p.getY(i), p.getZ(i)); c.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const mix = (c, a, b, k) => c.copy(a).lerp(b, k);

// ---------- the squirrel; it faces +x ----------
let shade;
const squirrel = new THREE.Group(), trunk = new THREE.Group(), tail = new THREE.Group(), front = new THREE.Group(), hind = new THREE.Group();
if (wild.squirrel) { const p = wild.squirrel.parts, fur = clearer(wild.squirrel.coat(TONE.squirrel)); trunk.add(new THREE.Mesh(p.body, fur)); tail.add(new THREE.Mesh(p.tail, fur)); front.add(new THREE.Mesh(p.front, fur)); hind.add(new THREE.Mesh(p.hind, fur)); }
else {
  const BACK = new THREE.Color(0x2e231b), BELLY = new THREE.Color(0x5a4d3e), TIP = new THREE.Color(0x120d0a), DARK = new THREE.Color(0x060505), fuzz = (x, y, z) => 0.0016 * (Math.sin(x * 900 + y * 400) * Math.sin(y * 700 - z * 500) + Math.sin(z * 800 + x * 300));
  const skin = (cones, low, high, cell, k, rough) => { const f = (x, y, z) => { let d = 9; for (const c of cones) d = melt(d, dist(c, x, y, z), k); return d + fuzz(x, y, z) * rough; }, { pos, index } = trace(f, low, high, cell), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g; };
  const fur = clearer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const bodyShape = tint(skin([cone([-0.065, 0.068, 0], [0.05, 0.072, 0], 0.041, 0.029), cone([0.05, 0.076, 0], [0.095, 0.1, 0], 0.024, 0.022), cone([0.095, 0.1, 0], [0.126, 0.092, 0], 0.021, 0.009), cone([-0.06, 0.056, 0.022], [-0.035, 0.042, 0.03], 0.027, 0.014), cone([-0.06, 0.056, -0.022], [-0.035, 0.042, -0.03], 0.027, 0.014),
    cone([0.084, 0.118, 0.013], [0.079, 0.136, 0.017], 0.008, 0.003), cone([0.084, 0.118, -0.013], [0.079, 0.136, -0.017], 0.008, 0.003)], [-0.13, 0, -0.075], [0.15, 0.15, 0.075], 0.0055, 0.018, 1), (c, x, y) => mix(c, BELLY, BACK, smooth(0.045, 0.072, y)));
  const eyes = [-1, 1].map(s => tint(new THREE.SphereGeometry(0.0048, 8, 6).translate(0.106, 0.106, s * 0.0165), c => c.copy(DARK)));
  const tailShape = tint(skin([cone([0, 0, 0], [-0.07, 0.022, 0], 0.014, 0.03), cone([-0.07, 0.022, 0], [-0.16, 0.026, 0], 0.03, 0.033), cone([-0.16, 0.026, 0], [-0.24, 0.05, 0], 0.033, 0.009)], [-0.27, -0.05, -0.05], [0.03, 0.09, 0.05], 0.0065, 0.02, 3), (c, x) => mix(c, BACK, TIP, smooth(-0.08, -0.22, x)));
  const legs = (a, b, c2, r) => { const parts = [-1, 1].map(s => skin([cone([0, 0, s * 0.024], [a, b, s * 0.027], r, r * 0.55), cone([a, b, s * 0.027], [c2, b - 0.012, s * 0.027], r * 0.55, r * 0.4)], [-0.04, -0.08, -0.05], [0.05, 0.02, 0.05], 0.0055, 0.008, 0.4)); return tint(mergeGeometries(parts), c => c.copy(BACK)); };
  const bare = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
  trunk.add(new THREE.Mesh(mergeGeometries([bodyShape, ...eyes.map(bare)]), fur)); tail.add(new THREE.Mesh(tailShape, fur)); front.add(new THREE.Mesh(legs(0.006, -0.044, 0.02, 0.012), fur)); hind.add(new THREE.Mesh(legs(-0.012, -0.046, 0.016, 0.014), fur));
}
{
  tail.position.set(-0.082, 0.078, 0); front.position.set(0.045, 0.06, 0); hind.position.set(-0.055, 0.052, 0); trunk.add(tail, front, hind);
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const soft = g.createRadialGradient(32, 32, 2, 32, 32, 31); soft.addColorStop(0, 'rgba(0,0,0,0.95)'); soft.addColorStop(0.45, 'rgba(0,0,0,0.6)'); soft.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = soft; g.fillRect(0, 0, 64, 64);
  shade = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2).rotateX(-Math.PI / 2), clearer(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }))); shade.position.set(-0.05, 0.007, 0); shade.renderOrder = 1; // it darkens the road under it, or it would seem to fly
  squirrel.add(trunk, shade); squirrel.scale.setScalar(SQUIRREL.size);
}

// ---------- the snake: its body follows the line its head has drawn ----------
const uHead = { value: 0 };
let snake;
{
  const N = wild.snake ? -1 : 210, M = 14, L = SNAKE.long, pos = [], nor = [], col = [], index = [], c = new THREE.Color(), NET = new THREE.Color(0x0b0a08), SADDLE = new THREE.Color(0x2b251b), SIDE = new THREE.Color(0x54482f), BELLY = new THREE.Color(0x5e5745);
  for (let i = 0; i <= N; i++) {
    const s = L * (i / N) ** 1.15, r = SNAKE.thick * (s < 0.14 ? 0.72 * Math.sqrt(smooth(0, 0.05, s)) * (1 - 0.34 * smooth(0.075, 0.14, s)) : 0.475 + 0.525 * smooth(0.14, 0.7, s) * (1 - 0.98 * smooth(L * 0.55, L, s)) - 0.47 * smooth(L * 0.8, L, s)), flat = s < 0.14 ? 0.62 : 0.86;
    for (let j = 0; j <= M; j++) {
      const a = j / M * Math.PI * 2, up = Math.cos(a), out = Math.sin(a), round = Math.abs(a > Math.PI ? 2 * Math.PI - a : a) / Math.PI, d = 0.12 + 0.42 * Math.abs((s / 0.17) % 1 - 0.5) * 2, line = Math.abs(round - d);
      pos.push(-s, r * flat * (1 + up) + 0.03 * smooth(0.22, 0.03, s) + 0.004, r * out); nor.push(0, up, out);
      if (s < 0.13) mix(c, SIDE, NET, Math.max(smooth(0.09, 0.03, round), smooth(0.07, 0.03, Math.abs(round - 0.42))) * 0.9); else if (round > 0.76) c.copy(BELLY); else mix(c, round < d ? SADDLE : SIDE, NET, smooth(0.1, 0.045, line));
      col.push(c.r, c.g, c.b);
      if (i && j) { const q = i * (M + 1) + j, p = q - M - 1; index.push(p - 1, q - 1, p, p, q - 1, q); }
    }
  }
  const g = wild.snake ? wild.snake.geo : new THREE.BufferGeometry(); if (!wild.snake) for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); if (!wild.snake) g.setIndex(index);
  const m = clearer(wild.snake ? wild.snake.coat(TONE.snake) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide })), base = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    base(s); s.uniforms.uHead = uHead;
    const k = (Math.PI * 2 / SNAKE.every).toFixed(3), A = SNAKE.wave.toFixed(3);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uHead;')
      .replace('#include <beginnormal_vertex>', `float along = uHead + position.x, loose = ${A} * (0.35 + 0.65 * smoothstep(0.0, 0.4, -position.x)); vec2 way = normalize(vec2(1.0, loose * ${k} * cos(along * ${k}))), across = vec2(-way.y, way.x);\nvec3 objectNormal = vec3(across.x * normal.z, normal.y, across.y * normal.z);`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(along + across.x * position.z, position.y, loose * sin(along * ${k}) + across.y * position.z);`);
  };
  m.customProgramCacheKey = () => 'snake';
  snake = new THREE.Mesh(g, m);
}
export function buildCrossers() {
  for (const o of [squirrel, snake]) { o.visible = false; o.traverse(m => { m.frustumCulled = false; }); scene.add(o); }
}

// ---------- crossing ----------
let next = 0, going = false, at = 0, ran = 0, shy = false, line = 0, passed = false;
export const crossers = { squirrel, snake, get next() { return next; }, get going() { return going; } }; // for trying things out
export const headAt = () => uHead.value;
const done = () => { going = false; next++; squirrel.visible = snake.visible = false; };
export function updateCrossers(dt, x, z) { // x, z: where the rider is
  while (!going && next < CROSSINGS.length && -z > CROSSINGS[next][0]) next++;
  if (next >= CROSSINGS.length) return;
  const [metres, what, side] = CROSSINGS[next], d = z + metres, v = bike.speed;
  if (what === 'squirrel') {
    if (!going) {
      if (d > SQUIRREL.ahead + v * Math.abs(side * SQUIRREL.from - x) / SQUIRREL.speed) return;
      going = squirrel.visible = true; at = side * SQUIRREL.from; ran = 0; shy = false; squirrel.rotation.y = side > 0 ? Math.PI : 0; scurry('burst', side * 0.65);
    }
    at -= side * SQUIRREL.speed * dt; ran += SQUIRREL.speed * dt;
    if (Math.floor(ran / SQUIRREL.stride * 2) > Math.floor((ran - SQUIRREL.speed * dt) / SQUIRREL.stride * 2) && Math.abs(at) < 5) scurry('paws', at * 0.1);
    const leap = ran / SQUIRREL.stride * Math.PI * 2, gather = Math.sin(leap), air = Math.max(0, Math.cos(leap)); // gather: 1 all four feet drawn together under the arched back, -1 stretched out; it is off the road only for a moment in between
    squirrel.position.set(at, 0, -metres); trunk.position.y = SQUIRREL.hop * air / SQUIRREL.size - 0.004; trunk.rotation.z = 0.1 * Math.cos(leap); trunk.scale.set(1 - 0.1 * gather, 1 + 0.06 * gather, 1);
    front.rotation.z = 0.25 - 0.75 * gather; hind.rotation.z = -0.25 + 0.75 * gather; tail.rotation.z = 0.1 - 0.16 * Math.cos(leap - 0.8);
    shade.material.opacity = 1 - 0.3 * air;
    if (!shy && side * (at - x) < 1.6) { shy = true; mood.fear = Math.max(mood.fear, SQUIRREL.fear); }
    if (side * at < -SQUIRREL.from - 1.2) { scurry('away', -side * 0.7); done(); }
    return;
  }
  const dir = -side, wheel = dir * (d > SNAKE.aim ? (line = x) : line) + SNAKE.clear + SNAKE.long, left = d / Math.max(v, 0.5); // left: seconds until the wheel is there
  if (!going) {
    if (d > SNAKE.seen) return;
    going = snake.visible = true; shy = passed = false; uHead.value = wheel - SNAKE.speed * Math.min(left, 4); snake.position.set(0, 0, -metres); snake.rotation.y = dir < 0 ? Math.PI : 0;
  }
  uHead.value += dt * (d > 0 ? Math.min(SNAKE.most, Math.max(SNAKE.least, (wheel - uHead.value) / Math.max(left, 0.15))) : SNAKE.speed);
  if (!shy && d < 9) { shy = true; mood.fear = Math.max(mood.fear, SNAKE.fear); play('rustle', 0.34, side * 0.35, 0.62, 0.05); }
  if (!passed && d < 0.6) { // the front wheel is there
    passed = true; const at = dir * x; if (at < uHead.value + 0.06 && at > uHead.value - SNAKE.long - 0.06) { upset(dir, 1); play('skid', 0.3, 0, 1.1, 0.05); play('rustle', 0.4, 0, 0.5, 0.05); mood.fear = Math.max(mood.fear, 0.8); }
  }
  if (d < -5) done();
}
