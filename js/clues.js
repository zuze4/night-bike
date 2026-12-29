// Small things by the road at night that mean something only to who has played part 2: nothing lights them up and nothing points to them. Where: CLUES in js/story.js; the plan is in PLAN.md.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DAY, START_Z, ROAD_HALF, SHRINE_Z, hill } from './config.js';
import { scene } from './core.js';
import { NO_MIRROR } from './night.js';
import { helmet, paint } from './friend.js';
import { gloved, standard } from './cyclist.js';
import { covered } from './assets.js';
import { picture } from './paint.js';
import { play } from './sound.js';
import { CLUES } from './story.js';

const RAIL = { x: 6.75, y: 0.02, z: SHRINE_Z - 5, long: 2.5, high: 1.65, turn: -0.35 }; // where the dresses hang at the shrine
const all = [];
export function buildClues() {
  const add = (m, z) => { m.traverse(o => { o.frustumCulled = false; }); m.visible = false; scene.add(m); all.push([m, z]); return m; }, L = CLUES.lost;
  // where she fell: her helmet, somebody's glove, and the mark of a tyre that was held
  const hat = add(new THREE.Mesh(helmet(0x8a2a1e), standard(0.4, { side: THREE.DoubleSide })), -L.at - 12); hat.position.set(-(ROAD_HALF - 0.55), 0.1, -L.at - 12); hat.rotation.set(2.5, 0.7, 0.35);
  const glove = add(new THREE.Mesh(gloved(0.5, true), standard(0.7, { color: new THREE.Color(2.6, 2.6, 2.7) })), -L.at - 16.5); glove.position.set(-(ROAD_HALF - 1.2), 0.028, -L.at - 16.5); glove.rotation.set(-1.5, 0.1, 2.2);
  const wet = (w, h, draw) => new THREE.MeshBasicMaterial({ map: picture(w, h, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const flat = (geo, mat, z) => { const m = add(new THREE.Mesh(geo, mat), z); m.layers.set(NO_MIRROR); m.renderOrder = 1; return m; };
  const skid = new THREE.PlaneGeometry(1, 1, 1, 24), p = skid.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i), x = -1.15 - 2.9 * k * k + 0.12 * Math.sin(k * 9) * k; p.setXYZ(i, x + p.getX(i) * (0.05 + 0.03 * k), 0.012, -L.at - 11 * k); } skid.computeVertexNormals();
  flat(skid, Object.assign(wet(16, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.25, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,.9)'); g.fillStyle = q; g.fillRect(3, 0, 10, h); }), { side: THREE.DoubleSide }), -L.at);
  // where she ran after the rider: muddy soles that come out of the ditch, follow, and stop
  const sole = new THREE.MeshLambertMaterial({ color: new THREE.Color(2.4, 2.4, 2.4), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: picture(32, 80, (g, w, h) => { g.fillStyle = 'rgba(150,126,92,.8)'; g.beginPath(); g.ellipse(16, 24, 11, 22, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(16, 64, 9, 13, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; for (let y = 6; y < 78; y += 8) g.fillRect(4, y, 24, 2.5); }) }), prints = [];
  for (let i = 0; i < CLUES.prints.n; i++) { const k = i / CLUES.prints.n, s = i % 2 ? 1 : -1, x = -(ROAD_HALF - 0.6) + 2.6 * Math.sqrt(k); prints.push(new THREE.PlaneGeometry(0.115, 0.29).rotateX(-Math.PI / 2).rotateY(-0.35 * (1 - k)).translate(x + s * 0.09, 0.011, -CLUES.prints.at - i * 1.05)); }
  flat(mergeGeometries(prints), sole, -CLUES.prints.at);
  // the dresses given to the guardian, and a hanger with nothing on it
  const parts = [], TONES = [0x5d5642, 0x4a2f2b, 0x45503f, 0x5a4b2c, 0x3b4148], bar = (a, b, r, c) => { const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(u), l = v.length(); parts.push(paint(new THREE.CylinderGeometry(r, r, l, 6).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(...a), c)); }, W = RAIL.long / 2, H = RAIL.high;
  bar([-W, H, 0], [W, H, 0], 0.014, 0x4a4a46); for (const s of [-W, W]) { bar([s, 0, -0.22], [s, H, 0], 0.013, 0x4a4a46); bar([s, 0, 0.22], [s, H, 0], 0.013, 0x4a4a46); }
  for (let i = 0; i < 6; i++) { const x = -W + 0.28 + i * 0.39; bar([x - 0.17, H - 0.1, 0], [x, H - 0.03, 0], 0.007, 0x5a5146); bar([x, H - 0.03, 0], [x + 0.17, H - 0.1, 0], 0.007, 0x5a5146); bar([x - 0.17, H - 0.1, 0], [x + 0.17, H - 0.1, 0], 0.006, 0x5a5146); if (i === CLUES.empty) continue;
    const g = new THREE.CylinderGeometry(1, 1, 1.15, 20, 14, true), q = g.attributes.position, c = TONES[i % 5]; for (let j = 0; j < q.count; j++) { const k = 0.5 - q.getY(j) / 1.15, a = Math.atan2(q.getZ(j), q.getX(j)), r = 1 + 0.12 * k * Math.sin(a * 6 + i), w = k < 0.4 ? 0.17 - 0.07 * k / 0.4 : 0.1 + 0.09 * (k - 0.4) / 0.6; q.setXYZ(j, x + Math.cos(a) * w * r, H - 0.1 - k * 1.15, Math.sin(a) * 0.05 * (1 + k) * r); } g.computeVertexNormals(); parts.push(paint(g, (px, py) => py < H - 0.52 ? [0.05 + i * 0.006, 0.028, 0.02] : c)); }
  const cloth = covered(standard(0.85, { side: THREE.DoubleSide, color: new THREE.Color().setScalar(DAY ? 1 : 14) }), 'cloth'), was = cloth.onBeforeCompile; if (!DAY) { cloth.onBeforeCompile = (q, w) => { was.call(cloth, q, w); q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.055, 0.032, 0.014);'); }; cloth.customProgramCacheKey = () => 'offered'; } // a little of the bulbs over the name board falls on them
  const rail = add(new THREE.Mesh(mergeGeometries(parts), cloth), RAIL.z); rail.position.set(RAIL.x, RAIL.y, RAIL.z); rail.rotation.y = RAIL.turn;
}
const heard = { skid: -START_Z > CLUES.lost.at, bell: -START_Z > CLUES.prints.at - 30 };
export function updateClues(z, way = 1) { // way: -1 on the way back
  for (let i = 0; i < all.length; i++) { const d = (z - all[i][1]) * way; all[i][0].visible = d > -14 && d < 70; }
  if (DAY) return;
  if (!heard.skid && -z >= CLUES.lost.at - 25) { heard.skid = true; play('skid', 0.07, -0.12, 0.94, 1); play('knock', 0.05, -0.15, 0.6, 1, 0.8); } // far ahead in the fog
  if (!heard.bell && -z >= CLUES.prints.at - 30) { heard.bell = true; play('bell', 0.035, -0.7, 0.95, 1); }
}
