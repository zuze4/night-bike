// The man of the morning and the bicycles as Blender made them (design/blender/man.py, man_body.py, man_kit.py, bicycle.py): one skin over his bones, folds that the cloth found by itself, and paint. By night: the friend (`her-ride`, `her-head`) and whoever rides her bicycle later (`other-ride`), light ones only.
// The bones are the parts that js/friend.js and js/cyclist.js have always moved; here they only get another body. ?man=old: the ones drawn in code.
import * as THREE from 'three';
import { DAY, PARAMS } from './config.js';
import { getFile, getPicture } from './load.js';

export const NEW = PARAMS.get('man') !== 'old';                                                   // by night (?night) the light bicycle, the friend, and whoever rides hers
export const DARK = { woman: 0.3, face: 0.3, other: 0.42 };                                                                                 // by night their clothes are so much darker: the lamp is strong close by
const FINISH = [[0.3, 0.05], [0.88, 0], [0.45, 0.15], [0.26, 0.35], [0.5, 0], [0.58, 0]];       // of the bicycle: paint, rubber, dull metal, bright metal, plastic, leather: how rough, how metallic
export const PAINT = { sage: 0x64745f, red: 0x9c150f, hers: 0xd2480e };                            // his bicycle, the rider's, the friend's: orange, and black in the middle (twoTone)

// ---------- files ----------
const json = async n => JSON.parse(new TextDecoder().decode(await getFile(n)));
export async function picture(name, colour) { const at = await getPicture(name + '.webp'), t = await new THREE.TextureLoader().loadAsync(at); URL.revokeObjectURL(at); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
async function unpacked(name) { // the numbers of a .bin.gz
  const b = await getFile(name); if (typeof DecompressionStream !== 'undefined') return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { gunzipSync } = await import('three/addons/libs/fflate.module.js'); return gunzipSync(new Uint8Array(b)).slice().buffer; // older telephones
}
const places = (b, at, { n, lo, size }) => { const q = new Uint16Array(b, at, n * 3), p = new Float32Array(n * 3); for (let i = 0; i < q.length; i++) p[i] = lo[i % 3] + size[i % 3] * q[i] / 65535; return new THREE.BufferAttribute(p, 3); }; // kept as shares of the box they stand in
const slopes = (b, at, n) => { const q = new Int8Array(b, at, n * 3), a = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) a[i * 4 + k] = q[i * 3 + k]; return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), 3, 0, true); };
export async function form(name) { // { parts: { name: geometry }, bones, joints }
  const [head, b] = await Promise.all([json(name + '.json'), unpacked(name + '.bin.gz')]), { n, t } = head, all = { position: places(b, 0, head), uv: new THREE.BufferAttribute(new Uint16Array(b, n * 6, n * 2), 2, true) }, index = new Uint16Array(b, n * 10, t), parts = {}; let at = n * 10 + t * 2;
  all.normal = slopes(b, at, n); at += n * 3; if (head.bones.length) { all.skinIndex = new THREE.BufferAttribute(new Uint8Array(b, at, n * 4), 4); all.skinWeight = new THREE.BufferAttribute(new Uint8Array(b, at + n * 4, n * 4), 4, true); }
  for (const [k, from, count] of head.parts) { const p = parts[k] = new THREE.BufferGeometry(); for (const a in all) p.setAttribute(a, all[a]); p.setIndex(new THREE.BufferAttribute(index.subarray(from, from + count), 1)); }
  return { ...head, parts };
}
async function shape(name, whose = 'man-') { const q = whose + name, [s, c, n, m] = await Promise.all([form(q), picture(q + '-c', true), picture(q + '-n'), picture(q + '-m')]); return { ...s, look: { map: c, normalMap: n, roughnessMap: m, aoMap: m, roughness: 1, metalness: 0 } }; }
async function machine(name) {
  const [head, b] = await Promise.all([json(name + '.json'), unpacked(name + '.bin.gz')]), out = {};
  for (const k in head) {
    const { n, t, at } = head[k], g = out[k] = new THREE.BufferGeometry(), raw = new Uint8Array(b, at + n * 9 + t * 2, n * 4), col = new Uint16Array(n * 4), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) col[i * 4 + j] = Math.round((raw[i * 4 + j] / 255) ** 2 * 65535); uv[i * 2] = (raw[i * 4 + 3] + 0.5) / 8; uv[i * 2 + 1] = 0.5; }
    g.setAttribute('position', places(b, at, head[k])); g.setAttribute('normal', slopes(b, at + n * 6 + t * 2, n)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(col, 4), 3, 0, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, at + n * 6, t), 1));
  }
  return out;
}
function finish() { const px = new Uint8Array(32); FINISH.forEach(([r, m], i) => px.set([0, r * 255, m * 255, 255], i * 4)); const f = new THREE.DataTexture(px, 8, 1); f.needsUpdate = true; return f; }
// Two sets: the light one while he rides, always some metres away; the fine one where one stands before him or his bicycle (js/wake.js, js/report.js).
const files = !NEW ? null : DAY ? await Promise.all([shape('kit'), form('man-kit-light'), shape('ride'), shape('stand'), machine('bicycle'), machine('bicycle-light')]).then(([kit, small, ride, stand, fine, light]) => ({ kit, small, ride, stand, fine, light, finish: finish() }))
  : await Promise.all([shape('ride', 'other-'), shape('ride', 'her-'), shape('head', 'her-'), machine('bicycle-light')]).then(([ride, her, face, light]) => ({ ride, her, face, light, finish: finish() }));
const own = (look, name) => { const m = new THREE.MeshStandardMaterial(look); m.userData.kind = name; return m; };

// ---------- bicycle ----------
const toned = new Map(), BLACK = 0.02; // of the friend's bicycle: how much of the colour is left where it is black
function twoTone(geo) { // black frame; the fork, the seat post's end and the stays behind are orange
  if (toned.has(geo)) return toned.get(geo); const g = new THREE.BufferGeometry().copy(geo), p = geo.attributes.position, c = geo.attributes.color, out = new Float32Array(p.count * 3), s = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), k = Math.max(s(-0.405, -0.415, z), s(0.115, 0.125, z), s(-0.07, -0.06, z) * s(-0.05, -0.06, z)), q = BLACK + (1 - BLACK) * k; for (let j = 0; j < 3; j++) out[i * 3 + j] = (j === 0 ? c.getX(i) : j === 1 ? c.getY(i) : c.getZ(i)) * (k > 0.5 ? q : q * (j === 0 ? 0.55 : j === 1 ? 1.9 : 6)); } // the black is grey, not brown
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); toned.set(geo, g); return g;
}
export function newBicycle(g, colour, light = false) { // as bicycle() in js/friend.js
  const b = light || !files.fine ? files.light : files.fine, look = { vertexColors: true, roughnessMap: files.finish, metalnessMap: files.finish, roughness: 1, metalness: 1 }, m = own(look, 'bicycle'), paint = own({ ...look, color: colour }, 'bicycle'), add = (to, geo, mat = m) => { const o = new THREE.Mesh(geo, mat); to.add(o); return o; }; paint.userData.paint = true;
  add(g, colour === PAINT.hers ? twoTone(b.paint) : b.paint, paint); add(g, b.parts); const cranks = new THREE.Group(); cranks.position.set(0, 0.33, 0.03); g.add(cranks); add(cranks, b.cranks);
  const wheels = [add(g, b.wheelR), add(g, b.wheelF)]; wheels[0].position.set(0, 0.355, 0.47); wheels[1].position.set(0, 0.355, -0.6); return { cranks, wheels, pedal: b.pedal, metal: m };
}

// ---------- the skin and its bones ----------
const DOWN = new THREE.Vector3(0, -1, 0), a = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), still = new THREE.Quaternion(), v = p => new THREE.Vector3(...p);
const placed = (p, q = still) => new THREE.Matrix4().compose(p, q, one), limb = (from, to) => placed(v(from), new THREE.Quaternion().setFromUnitVectors(DOWN, a.copy(v(to)).sub(v(from)).normalize()));
function skinned(s, group, bones, binds, mat) { const m = new THREE.SkinnedMesh(s.parts.all, mat); group.add(m); m.bind(new THREE.Skeleton(bones, binds.map(b => b.invert())), new THREE.Matrix4()); m.frustumCulled = false; return m; }
export function dressRider(friend) { // friend: { group, body, head, legs: [left, right], arms }, whose parts are bare bones
  const { kit, small } = files, ride = friend.name === 'woman' ? files.her : files.ride, J = ride.joints, cloth = own(ride.look, 'man'), hard = kit && own(kit.look, 'man'), bones = {}, binds = {}, O = V3(0, 0.98, 0.18);
  bones.body = friend.body; binds.body = placed(O); const up = [], fore = [];
  ['R', 'L'].forEach((k, i) => {
    const s = i ? -1 : 1, l = friend.legs.find(q => q.s === s), [hip, knee, foot] = J.legs[i], [sh, el, hand] = J.arms[i]; bones['thigh' + k] = l.thigh; binds['thigh' + k] = limb(hip, knee); bones['shin' + k] = l.shin; binds['shin' + k] = limb(knee, foot);
    const u = new THREE.Group(), f = new THREE.Group(); u.position.copy(v(sh)).sub(O); f.position.copy(v(el)).sub(v(sh)); u.add(f); friend.body.add(u); bones['upper' + k] = u; bones['fore' + k] = f; binds['upper' + k] = placed(v(sh)); binds['fore' + k] = placed(v(el)); up[i] = v(el).sub(v(sh)).normalize(); fore[i] = v(hand).sub(v(el)).normalize();
    if (small) { const shoe = new THREE.Mesh(small.parts.shoe, hard); shoe.scale.x = s; shoe.position.y = -0.004; l.shoe.add(shoe); }
  });
  if (!DAY) byNight(cloth, friend.name); if (files.face && friend.name === 'woman') friend.head.add(new THREE.Mesh(files.face.parts.head, byNight(own(files.face.look, 'face'), 'face')));
  skinned(ride, friend.group, ride.bones.map(b => bones[b]), ride.bones.map(b => binds[b]), cloth); if (small) friend.head.add(new THREE.Mesh(small.parts.head, hard));
  const q = new THREE.Quaternion(), p = new THREE.Quaternion(), to = new THREE.Vector3();
  friend.raise = (s, reach, k) => { const i = s > 0 ? 0 : 1, n = i ? 'L' : 'R'; to.copy(reach).multiplyScalar(0.8); to.y -= 0.42; q.setFromUnitVectors(up[i], to.normalize()); bones['upper' + n].quaternion.slerpQuaternions(still, q, k); q.setFromUnitVectors(fore[i], reach); p.slerpQuaternions(still, q, k); bones['fore' + n].quaternion.copy(bones['upper' + n].quaternion).invert().multiply(p); }; // the arm goes up from the shoulder; reach: which way, in the measure of his back
}
export function byNight(m, name) {
  m.color.setScalar(DARK[name]); m.userData.kind = name; return m;
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function dressMan(man, hands) { // as he stands in js/cyclist.js; hands: how many grips the right one has
  const { stand, kit } = files, J = stand.joints, cloth = own(stand.look, 'man'), hard = own(kit.look, 'man'), lean = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -0.03), bones = { body: man.trunk, pelvis: man.pelvis }, binds = { body: placed(V3(0, 1, 0), lean), pelvis: placed(V3(0, 0.945, 0)) }, add = (to, geo) => { const m = new THREE.Mesh(geo, hard); m.frustumCulled = false; to.add(m); return m; };
  ['R', 'L'].forEach((k, i) => { const l = man.legs[i], r = man.arms[i], [hip, knee, foot] = J.legs[i], [sh, el, hand] = J.arms[i]; bones['thigh' + k] = l.thigh; bones['shin' + k] = l.shin; bones['upper' + k] = r.upper; bones['fore' + k] = r.fore; binds['thigh' + k] = limb(hip, knee); binds['shin' + k] = limb(knee, foot); binds['upper' + k] = limb(sh, el); binds['fore' + k] = limb(el, hand); add(l.shoe, kit.parts.shoe).scale.x = l.s; r.hands = i ? [add(r.wrist, kit.parts.glove)] : Array.from({ length: hands }, (_, j) => add(r.wrist, kit.parts['hand' + j])); });
  skinned(stand, man.group, stand.bones.map(b => bones[b]), stand.bones.map(b => binds[b]), cloth); add(man.skull, kit.parts.head); man.mats = [cloth, hard];
}
