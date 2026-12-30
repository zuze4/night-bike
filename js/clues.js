// Small things by the road at night that mean something only to who has played part 2: nothing lights them up and nothing points to them. Where: CLUES in js/story.js; the plan is in PLAN.md.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DAY, MORNING, START_Z, ROAD_HALF, SHRINE_Z, LAIR, hill } from './config.js';
import { scene } from './core.js';
import { NO_MIRROR } from './night.js';
import { helmet, parked } from './friend.js';
import { gloved, standard } from './cyclist.js';
import { dressRail, silkRail, SILKEN } from './dresses.js';
import { picture } from './paint.js';
import { tex, plants, branchTex, clump } from './assets.js';
import { play } from './sound.js';
import { roadLamps } from './night.js';
import { halo } from './dread.js';
import { PAINT } from './rider-baked.js';
import { evidence, herBicycle, shadow, showEvidence } from './evidence.js';
import { buildDecoys } from './decoys.js';
import { CLUES, EVIDENCE_AT, FAKES, RADIOS } from './story.js';

const RAIL = { x: 6.2, y: 0.02, z: SHRINE_Z - 5, turn: MORNING ? -2.0 : -1.05 }; // where the dresses hang at the shrine, their fronts to whoever comes
const all = [], UP = new THREE.Vector3(0, 1, 0); let fallen, seenFrom = -1;
export const spots = {}; // where what can be photographed lies (js/photo.js), as on the way up
export function buildClues() {
  const add = (m, z) => { m.traverse(o => { o.frustumCulled = false; }); m.visible = false; scene.add(m); all.push([m, z]); return m; }, L = CLUES.lost;
  // where she fell: her helmet, somebody's glove, and the mark of a tyre that was held
  const made = evidence('helmet'), hat = add(made ?? new THREE.Mesh(helmet(0x8a2a1e), standard(0.4, { side: THREE.DoubleSide })), -L.at - 12); hat.position.set(-(ROAD_HALF - 0.55), made ? 0.012 : 0.1, -L.at - 12); if (made) hat.rotation.y = -1.5; else hat.rotation.set(2.5, 0.7, 0.35);
  const his = evidence('glove'), glove = add(his ?? new THREE.Mesh(gloved(0.5, true), standard(0.7, { color: new THREE.Color(2.6, 2.6, 2.7) })), -L.at - 16.5); glove.position.set(-(ROAD_HALF - 1.2), his ? 0.012 : 0.028, -L.at - 16.5); if (his) { glove.rotation.y = 2.5; glove.scale.setScalar(1.15); } else glove.rotation.set(-1.5, 0.1, 2.2); fallen = glove;
  const wet = (w, h, draw) => new THREE.MeshBasicMaterial({ map: picture(w, h, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const flat = (geo, mat, z) => { const m = add(new THREE.Mesh(geo, mat), z); m.layers.set(NO_MIRROR); m.renderOrder = 1; return m; };
  const skid = new THREE.PlaneGeometry(1, 1, 1, 24), p = skid.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i), x = -1.15 - 2.9 * k * k + 0.12 * Math.sin(k * 9) * k; p.setXYZ(i, x + p.getX(i) * (0.05 + 0.03 * k), 0.012, -L.at - 11 * k); } skid.computeVertexNormals();
  flat(skid, Object.assign(wet(16, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.25, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,.9)'); g.fillStyle = q; g.fillRect(3, 0, 10, h); }), { side: THREE.DoubleSide }), -L.at);
  // where she ran after the rider: muddy soles that come out of the ditch, follow, and stop
  const sole = new THREE[MORNING ? 'MeshBasicMaterial' : 'MeshLambertMaterial']({ color: MORNING ? new THREE.Color(0.075, 0.045, 0.022) : new THREE.Color(2.4, 2.4, 2.4), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: picture(32, 80, (g, w, h) => { g.fillStyle = MORNING ? 'rgba(255,255,255,.95)' : 'rgba(150,126,92,.8)'; g.beginPath(); g.ellipse(16, 24, 11, 22, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(16, 64, 9, 13, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; for (let y = 6; y < 78; y += 8) g.fillRect(4, y, 24, MORNING ? 1.4 : 2.5); }) }), prints = [];
  const big = MORNING ? 1.7 : 1; for (let i = 0; i < CLUES.prints.n; i++) { const k = i / CLUES.prints.n, s = i % 2 ? 1 : -1, x = -(ROAD_HALF - 0.6) + 2.6 * Math.sqrt(k); prints.push(new THREE.PlaneGeometry(0.115 * big, 0.29 * big).rotateX(-Math.PI / 2).rotateY(-0.35 * (1 - k)).translate(x + s * 0.09, 0.011, -CLUES.prints.at - i * 1.05)); }
  flat(mergeGeometries(prints), sole, -CLUES.prints.at);
  // the dresses given to the guardian, and a hanger with nothing on it
  const light = 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.055, 0.032, 0.014);', { geometry, map } = SILKEN ? {} : dressRail(CLUES.empty), silk = SILKEN ? {} : new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, color: new THREE.Color().setScalar(DAY ? 0.62 : 4) });
  if (!DAY) { silk.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.055, 0.032, 0.014);'); }; silk.customProgramCacheKey = () => 'offered'; } // a little of the bulbs over the name board falls on them
  if (MORNING) byDay(add, flat, wet);
  const rail = add(SILKEN ? silkRail(CLUES.empty, DAY ? 0.62 : 1.3, DAY ? '' : light) : new THREE.Mesh(geometry, silk), RAIL.z); rail.position.set(RAIL.x, RAIL.y, RAIL.z); rail.rotation.y = RAIL.turn;
}
const BUSH = [ // what hides it: metres across and along from where it lies, how large, which way turned
  [-0.34, 0.16, 0.52, 0.4], [0.2, 0.3, 0.6, 1.9], [0.62, 0.1, 0.56, 3.3], [-0.42, 0.72, 0.56, 2.6], [0.28, 0.9, 0.66, 5.1], [0.85, 0.75, 0.62, 0.9], [0.78, -0.02, 0.44, 4.2], [1.2, -0.05, 0.46, 2.9], [1.2, 0.05, 0.52, 0.7], [0.4, -0.42, 0.34, 5.6], [-0.02, -0.26, 0.38, 1.2]];
function thicket(add, x, z) {
  const put = (g, s, turn, u, w, y = 0) => { const q = g.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q.rotateY(turn).scale(s, s, s).translate(u, y, w); }, cut = { alphaTest: 0.45, side: THREE.DoubleSide }, ball = clump(12, 1.3).translate(0, 0.55, 0), leaf = [], small = [];
  BUSH.forEach(([u, w, s, turn], i) => { leaf.push(put(ball, s, turn, u, w)); for (let j = 0; j < 2; j++) small.push(put(plants.shrub[(i + j) % plants.shrub.length], 1.7 + 0.5 * ((i * 3 + j) % 3), turn + j * 2.2, u - 0.2 + 0.34 * j, w - 0.12 + 0.3 * j)); });
  const g = new THREE.Group(), a = new THREE.Mesh(mergeGeometries(leaf), new THREE.MeshLambertMaterial({ map: branchTex, color: 0x7d8464, ...cut })), b = new THREE.Mesh(mergeGeometries(small), new THREE.MeshStandardMaterial({ map: tex.shrub, normalMap: tex.shrub_n, roughness: 0.5, ...cut })), under = shadow(2.1, 2.9); under.position.set(0.15, 0.004, 0.2);
  for (const m of [a, b]) m.layers.set(NO_MIRROR); g.add(a, b, under); g.position.set(x, hill(x, z) + 0.012, z); add(g, z);
}
function tailLight(b) { // on the seat post: the lamp, a ribbed red reflector under it and a strip of red tape; and red strips on the rim of the back wheel
  const box = (w, h, d, y, z) => new THREE.BoxGeometry(w, h, d).rotateX(-0.12).translate(0, y, z).toNonIndexed(), glow = (r, g, k, parts) => { const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, k), fog: false })); b.add(m); return m; };
  const arcs = []; for (let i = 0; i < 6; i++) for (const s of [1, -1]) arcs.push(new THREE.RingGeometry(0.293, 0.303, 10, 1, i * Math.PI / 3 + 0.15, 0.62).rotateY(s * Math.PI / 2).translate(s * 0.0165, 0.355, 0.47).toNonIndexed());
  const shell = new THREE.Mesh(mergeGeometries([box(0.062, 0.042, 0.03, 0.85, 0.238), box(0.092, 0.036, 0.012, 0.795, 0.238)]), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.5 })); b.add(shell);
  glow(2.6, 0.1, 0.05, [box(0.05, 0.03, 0.01, 0.85, 0.256)]);
  const ribs = []; for (let i = 0; i < 9; i++) ribs.push(box(0.0078, 0.027, 0.006, 0.795, 0.246).translate((i - 4) * 0.0092, 0, 0)); glow(1.15, 0.03, 0.02, ribs);
  glow(0.55, 0.016, 0.012, [...arcs, new THREE.CylinderGeometry(0.019, 0.019, 0.03, 14, 1, true).rotateX(0.12).translate(0, 0.9, 0.196).toNonIndexed()]);
  const h = halo([0.5, 0.02, 0.01], 0.8); h.position.set(0, 0.85, 0.28); b.add(h);
}
function byDay(add, flat, wet) { // only the morning shows these
  const V = (x, y, z) => new THREE.Vector3(x, y, z), L = CLUES.lost, e = ROAD_HALF, { at, off } = LAIR;
  // her bicycle, thrown down behind a bush where the other one left it: only the back wheel, the saddle and the tail light show, the lamp still on and its red strips catching the light
  const b = add(herBicycle(PAINT.hers, hill(off, -at)) ?? parked(PAINT.hers), -at); b.position.set(off, hill(off, -at) + 0.02, -at - 0.12); b.rotation.order = 'YXZ'; b.rotation.set(0, Math.PI + 0.4, 0.98); thicket(add, off, -at);
  tailLight(b);
  // two ruts of mud that leave the road and go in under the trees
  const T = -EVIDENCE_AT.tracks, long = 15, tyre = new THREE.PlaneGeometry(1, 1, 1, 40), p = tyre.attributes.position, uv = tyre.attributes.uv;
  for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i), x = 1.4 + 9.5 * k * k, z = T - long * k * (1 - 0.25 * k), w = 0.17, a = Math.atan2(19 * k, long * (1 - 0.5 * k)); p.setXYZ(i, x + p.getX(i) * w * Math.cos(a), Math.max(0, hill(x, z)) + 0.014 + 0.05 * Math.max(0, Math.min(1, (x - e) * 2)), z + p.getX(i) * w * Math.sin(a)); uv.setXY(i, uv.getX(i), k * long * 1.6); }
  const mud = wet(32, 64, (g, w, h) => { g.fillStyle = 'rgba(92,70,44,.82)'; g.fillRect(2, 0, w - 4, h); g.fillStyle = 'rgba(38,28,18,.85)'; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(3, y); g.lineTo(16, y + 7); g.lineTo(29, y); g.lineTo(29, y + 6); g.lineTo(16, y + 13); g.lineTo(3, y + 6); g.fill(); } });
  mud.map.wrapT = THREE.RepeatWrapping; mud.side = THREE.DoubleSide; flat(tyre, mud, T - 5);
  Object.assign(spots, { bike: [V(off + 0.05, 0.24, -at - 0.52)], tracks: [V(2.4, 0, T - 5), V(4.6, 0, T - 8)], prints: [V(-3, 0, -CLUES.prints.at - 2), V(-2.1, 0, -CLUES.prints.at - 6)], glove: [V(-(e - 1.2), 0, -L.at - 16.5)], helmet: [V(-(e - 0.55), 0.1, -L.at - 12)], dress: [V(RAIL.x, 1.1, RAIL.z)], radio: RADIOS.map(([n]) => { const q = roadLamps[n - 1]; return V(Math.sign(q.x) * (e + 0.55), 0.08, q.z + 0.3); }) });
  buildDecoys(FAKES, add, spots);
}
const heard = { skid: -START_Z > CLUES.lost.at, bell: -START_Z > CLUES.prints.at - 30 };
export function updateClues(z, way = 1, held = false) { // way: -1 on the way back; held: the telephone is held up
  if (MORNING && way !== seenFrom) { seenFrom = way; fallen.rotateOnWorldAxis(UP, Math.PI); } // its fingers always towards the rider
  for (let i = 0; i < all.length; i++) { const d = (z - all[i][1]) * way; all[i][0].visible = d > -14 && d < (MORNING ? 120 : 70); }
  if (MORNING) showEvidence(z, held);
  if (DAY) return;
  if (!heard.skid && -z >= CLUES.lost.at - 25) { heard.skid = true; play('skid', 0.07, -0.12, 0.94, 1); play('knock', 0.05, -0.15, 0.6, 1, 0.8); } // far ahead in the fog
  if (!heard.bell && -z >= CLUES.prints.at - 30) { heard.bell = true; play('bell', 0.035, -0.7, 0.95, 1); }
}
