// Two-way radios dropped at the foot of the orange road lamps. Somebody is still talking on them.
// js/story.js says at which lamps they lie and what is heard; js/sound.js makes the sound from place.radio.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DAY, MORNING, ROAD_HALF, smooth } from './config.js';
import { scene, dummy } from './core.js';
import { clearer, thin, halo } from './dread.js';
import { roadLamps } from './night.js';
import { evidence } from './evidence.js';
import { picture } from './paint.js';
import { place } from './sound.js';
import { RADIOS } from './story.js';

// ---------- config ----------
const NOW = 1.7;                          // and the one made in Blender, by day (js/evidence.js)
const SIZE = 2.1;                         // larger than life, so it can be seen from a bicycle
const HEAR = { from: 48, to: 28 };        // metres before and after the radio in which it can be heard
const OFF = 0.55;                         // metres from the edge of the road
const LED = new THREE.Color(5, 0.12, 0.05);

const radios = [], led = { mesh: null, halo: null, color: new THREE.Color() };
export function buildRadios() {
  for (const [lamp, sound] of RADIOS) { const p = roadLamps[lamp - 1], side = Math.sign(p.x); radios.push({ x: side * (ROAD_HALF + OFF), z: p.z + 0.5, side, sound }); }
  const made = radios.map(() => evidence('radio')); if (made[0]) { layDown(made); return; }
  const parts = [], col = new THREE.Color(), part = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); col.setHex(c); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); };
  const box = (w, h, d, x, y, z, c) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), tube = (r0, r1, h, x, y, z, c) => part(new THREE.CylinderGeometry(r0, r1, h, 12).translate(x, y, z), c);
  // standing up, face towards +z, metres
  box(0.062, 0.125, 0.034, 0, 0.0625, 0, 0x2b2d2c); box(0.066, 0.05, 0.03, 0, 0.03, -0.004, 0x1c1d1d); // case and battery
  box(0.052, 0.012, 0.03, 0, 0.13, 0, 0x202221);
  for (let i = 0; i < 6; i++) box(0.042, 0.0035, 0.003, 0, 0.066 + i * 0.0075, 0.0175, 0x090909); // speaker slots
  for (let i = 0; i < 6; i++) box(0.011, 0.007, 0.004, (i % 3 - 1) * 0.015, 0.018 + Math.floor(i / 3) * 0.012, 0.0175, 0x6c706d); // keys
  box(0.005, 0.034, 0.016, -0.033, 0.085, 0, 0xa03a12); // the button to talk
  tube(0.0055, 0.008, 0.13, 0.021, 0.2, 0, 0x0d0d0d); tube(0.009, 0.009, 0.014, -0.012, 0.143, 0, 0x3a3c3b); tube(0.007, 0.007, 0.012, -0.03 + 0.036, 0.142, 0, 0x3a3c3b);
  const shell = new THREE.InstancedMesh(mergeGeometries(parts), clearer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })), radios.length);
  const screen = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.04, 0.017).translate(0, 0.049, 0.0176), thin(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.72, 0.16) })), radios.length);
  led.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0055, 10, 8).translate(0.002, 0.139, 0.012), thin(new THREE.MeshBasicMaterial()), radios.length);
  radios.forEach((r, i) => { // fallen on its back, the head propped on the kerb of leaves, facing the rider
    dummy.position.set(r.x, MORNING ? 0.045 : 0.05, r.z); dummy.rotation.set(MORNING ? -1.5 : -0.95, -r.side * 0.45, MORNING ? 0 : r.side * 0.3, 'YXZ'); /* by day it lies flat */ dummy.scale.setScalar(SIZE); dummy.updateMatrix();
    for (const m of [shell, screen, led.mesh]) m.setMatrixAt(i, dummy.matrix);
  });
  dummy.rotation.order = 'XYZ';
  led.halo = halo([1.5, 0.05, 0.02], 1.5);
  for (const m of [shell, screen, led.mesh]) m.frustumCulled = false;
  scene.add(shell, screen, led.mesh, led.halo);
}

function layDown(made) { // flat on its back; what is lit on it is drawn here
  const screen = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.0395, 0.0168).translate(0, 0.049, 0.0169), thin(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 0.66, 0.17), map: picture(160, 68, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1c0c'; g.font = 'bold 34px monospace'; g.fillText('CH 07', 10, 44); g.fillRect(122, 14, 26, 13); g.fillRect(148, 17, 3, 7); g.fillStyle = '#fff'; g.fillRect(129, 17, 16, 7); g.fillStyle = '#2a1c0c'; for (let i = 0; i < 5; i++) g.fillRect(124 + i * 6, 56 - i * 4, 4, 4 + i * 4); }) })), radios.length);
  led.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0017, 10, 8).translate(0.0185, 0.111, 0.0175), thin(new THREE.MeshBasicMaterial()), radios.length); led.halo = halo([1.5, 0.05, 0.02], DAY ? 0.4 : 1.5);
  const lamp = new THREE.Vector3(), flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 0.0185, 0), m = new THREE.Matrix4();
  radios.forEach((r, i) => { const g = made[i]; g.position.set(r.x, 0.014, r.z); g.rotation.y = -r.side * 0.45; g.scale.setScalar(DAY ? NOW : SIZE); const b = g.userData.body; b.rotation.z = r.side * 0.6; b.position.y = 0.016; g.updateMatrixWorld(); /* it leans on the leaves, its face to the road */ g.traverse(o => { o.frustumCulled = false; }); r.g = g; scene.add(g); m.multiplyMatrices(b.matrixWorld, flat); r.lamp = lamp.set(0.0185, 0.111, 0.02).applyMatrix4(m).clone(); screen.setMatrixAt(i, m); led.mesh.setMatrixAt(i, m); });
  screen.frustumCulled = led.mesh.frustumCulled = false; scene.add(screen, led.mesh, led.halo);
}

let now = 0;
export function updateRadios(t, z, way = 1) { // way: -1 on the way back; by day only the static is left on them
  if (MORNING) { now = 0; for (let i = 1; i < radios.length; i++) if (Math.abs(z - radios[i].z) < Math.abs(z - radios[now].z)) now = i; } else while (now < radios.length - 1 && z < radios[now].z - HEAR.to) now++;
  const r = radios[now], d = (z - r.z) * way, near = d > 0 ? smooth(HEAR.from, 3, d) : smooth(-HEAR.to, -3, d), p = place.radio;
  p.near = MORNING ? 0.4 * near : near; p.side = r.side * way; p.sound = MORNING ? 'still' : r.sound; p.ahead = d; p.id = now;
  if (r.g) for (const q of radios) q.g.visible = Math.abs(z - q.z) < 110;
  const beat = 0.35 + 0.65 * smooth(-0.2, 0.5, Math.sin(t * 5.2)) * (0.75 + 0.25 * Math.sin(t * 1.3)); // the light on top, a little under once a second
  led.mesh.material.color.copy(LED).multiplyScalar(beat);
  if (r.lamp) led.halo.position.copy(r.lamp); else led.halo.position.set(r.x, MORNING ? 0.12 : 0.3, r.z); led.halo.material.uniforms.uOn.value = beat * smooth(60, 30, Math.abs(d));
}
