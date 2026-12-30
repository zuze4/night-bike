// The end of the ride: the viewpoint at km 30 of the real road. On the left a paved terrace with the carved sandstone slab, and behind it
// the valley full of fog; on the right a gravel car park; and a tree has come down across the road ahead. Also the kilometre stones along the way.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GOAL_Z, ROAD_HALF, GLSL, PARK, hill, rim, DAY, MOBILE, SLAB_AT } from './config.js';
import { scene, U } from './core.js';
import { BEND, BEND_GLSL } from './route.js';
import { tex, branchTex, clump, bole } from './assets.js';
import { clearer, thin } from './dread.js';
import { picture, rnd, emblem, onArc, FONT } from './paint.js';
import { STONE, KM } from './story.js';
import { get, grained } from './sculpted.js';

// ---------- config ----------
const SLAB = { ...SLAB_AT, w: 2.15, h: 3.9, d: 0.6 };
const BOULDERS = [ // beside the slab, seen from the front: metres to its right, metres in front of it, half sizes. The first one carries the television
  [3.0, 0.1, 1.2, 0.72, 0.86], [-3.5, 1.5, 2.1, 0.42, 0.75], [5.1, 1.0, 0.95, 0.4, 0.65], [-1.9, -1.0, 0.6, 0.4, 0.5], [7.9, -1.6, 0.9, 0.55, 0.8],
];
const TREE = { x: 8.4, z: GOAL_Z - 24, long: 14.5, thick: 0.55, turn: 0.1 }; // where its roots are, how long and thick, and how far from square it lies across the road
const SIDE = await get('wayside'); // posts of the terrace and kilometre stones, from Blender (design/blender/wayside.py)
const POSTS = [2, -4, -10, -20.5, -27].map(z => [-(ROAD_HALF + 1.1), GOAL_Z + z]); // low concrete posts along the terrace, white and red in turn
const FOG = { turn: 1.0, x: -7, z: GOAL_Z - 16, banks: [[15, 70, 13, 0.8], [24, 100, 17, 0.9], [38, 150, 24, 1], [62, 230, 36, 1]] }; // which way the valley lies (radians to the left), from where it is measured, and the banks: metres away, width, height, how dense
const RIDGES = [[430, 10, 26, DAY ? 0x8fa0a6 : 0x18232a, 5], [250, -8, 18, DAY ? 0x62757a : 0x0e161a, 9]]; // the far hills: metres away, height of the crest, how uneven, colour, seed
const SLOPE = { tufts: MOBILE ? 3200 : 7000, wide: 15, long: 58, near: 8, tall: [0.28, 0.62], blades: 8 }; // the grass behind the terrace: how many tufts, how far down it goes, along how many metres, how far before the goal it begins, metres high, blades in one
const MISTY = DAY ? DAY.valley : 0x3a4a50;

// from Blender (design/blender/view.py): the slab without its words, the boulders each on its own middle, the tree with its stump and boughs
const TONE = DAY ? { slab: 1, rocks: 1, fallen: 1 } : { slab: 1, rocks: 0.8, fallen: 0.8 }, [slabMade, rocksMade, fallenMade] = await Promise.all([get('slab'), get('rocks'), get('fallen')]);

export const BLOCKS = []; // what a walker cannot go through, as ovals: middle (road space), half sizes across and along, turn

const wave = (x, y, z, s) => Math.sin(x * 2.1 + s) * Math.sin(y * 1.7 + s * 2.3) * 0.5 + Math.sin(x * 4.7 + y * 3.1 + z * 3.9 + s * 5) * 0.3 + Math.sin(y * 9.1 - z * 7.3 + x * 6.1 + s) * 0.14;
// rough natural stone: a box with its corners worn off and its faces weathered. flat: keeps the front nearly plane
function rock(hx, hy, hz, seed, flat = false, fine = [16, 20, 10]) {
  const g = new THREE.BoxGeometry(2, 2, 2, ...fine), p = g.attributes.position, uv = g.attributes.uv, n = flat ? 7 : 3.2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, -1 / n); x *= k; y *= k; z *= k;
    const w = wave(x * hx * 1.6, y * hy * 1.1, z * hz * 1.6, seed), front = flat && z > 0.75 ? 0.15 : 1;
    const taper = flat ? 1 - 0.09 * y + 0.05 * Math.sin(y * 3 + seed) : 1;
    x = x * hx * taper * (1 + 0.09 * w) ; y = y * hy * (1 + (flat ? 0.035 : 0.12) * wave(x, 0.4, z, seed + 3)); z = z * hz + front * 0.11 * w * Math.sign(z) * Math.min(hz, 0.6);
    p.setXYZ(i, x, y, z); uv.setXY(i, (x + z * 0.35) * 0.21 + 0.31 + seed * 0.13, (y - z) * 0.21 + seed * 0.29); // runs on over the edge, so the top is not smeared
  }
  g.computeVertexNormals();
  return g;
}

const beside = (x, z, out = {}) => { const c = Math.cos(SLAB.turn), s = Math.sin(SLAB.turn); out.x = SLAB.x + x * c + z * s; out.z = SLAB.z - x * s + z * c; return out; }; // from the front of the slab to road space
const boulder = i => { const [x, z, a, b, c] = BOULDERS[i]; return rock(a, b, c, i * 3.7 + 1).rotateY((rnd(i, 50) - 0.5) * 0.7).translate(x, b * 0.62, z); };
export function rockTop(i, wide, deep, forward, front) { // where something this large can stand on a boulder, that far forward of its middle: its front edge, the height, and which way it faces
  const p = boulder(i).attributes.position, [bx, bz] = BOULDERS[i]; let sum = 0, n = 0;
  for (let k = 0; k < p.count; k++) if (p.getY(k) > BOULDERS[i][3] * 0.62 && Math.abs(p.getX(k) - bx) < wide / 2 && Math.abs(p.getZ(k) - bz - forward) < deep / 2) { sum += p.getY(k); n++; }
  return beside(bx, bz + forward + front, { y: sum / n, turn: SLAB.turn + 0.05 });
}

for (const [x, z, a, , c] of [...BOULDERS, [0, 0, SLAB.w / 2, 0, SLAB.d / 2]]) BLOCKS.push({ ...beside(x, z), a, c, turn: SLAB.turn });
for (const [x, z] of POSTS) BLOCKS.push({ x, z, a: 0.12, c: 0.12, turn: 0 });
BLOCKS.push({ x: TREE.x - TREE.long / 2 * Math.cos(TREE.turn), z: TREE.z - TREE.long / 2 * Math.sin(TREE.turn), a: TREE.long / 2 + 0.9, c: 1.5, turn: -TREE.turn });

function slope() { // long grass on the steep ground behind the slab, thickest at the edge, stirred a little by the wind
  const pos = [], tone = [], index = [], n = SLOPE.blades;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, lean = 0.12 + 0.34 * rnd(i, 21), h = 0.6 + 0.4 * rnd(i, 22), x0 = 0.11 * Math.cos(a * 1.7) * rnd(i, 23), z0 = 0.11 * Math.sin(a * 1.7) * rnd(i, 24), w = 0.011 + 0.006 * rnd(i, 25), base = pos.length / 3;
    for (let j = 0; j <= 3; j++) { const k = j / 3, out = lean * k * k, wide = w * (1 - k * k * 0.96), light = 0.38 + 0.62 * k; for (const s of [-1, 1]) { pos.push(x0 + Math.cos(a) * out - Math.sin(a) * wide * s, h * k * (1 - 0.18 * k), z0 + Math.sin(a) * out + Math.cos(a) * wide * s); tone.push(light, light, light * (1 - 0.15 * k)); } if (j) { const o = base + j * 2; index.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(index); // lit like the ground it stands on
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'slope';
  m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 at = instanceMatrix[3].xyz; transformed.xz += vec2(0.09, 0.05) * position.y * position.y * (sin(uTime * 1.25 + at.x * 0.6 + at.z * 0.45) + 0.4 * sin(uTime * 2.9 + at.z * 1.9)); }'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  const o = new THREE.InstancedMesh(g, m, SLOPE.tufts), put = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < SLOPE.tufts; i++) {
    let z = GOAL_Z + SLOPE.near - SLOPE.long * rnd(i, 31), deep = SLOPE.wide * rnd(i, 32) ** 1.6 - 2.3, x = -rim(z) - deep; if (i % 5 === 0) { ({ x, z } = beside(-5 + 13.5 * rnd(i, 31), -1.15 - 3 * rnd(i, 32) ** 1.4)); deep = 0.6; } // every fifth stands right behind the stones
    const size = SLOPE.tall[0] + (SLOPE.tall[1] - SLOPE.tall[0]) * rnd(i, 33) * Math.min(1, Math.max(0.3, 0.75 + deep * 0.25));
    put.position.set(x, hill(x, z) - 0.03, z); put.rotation.set(0, rnd(i, 34) * 6.28, 0); put.scale.set(size * 1.5, size, size * 1.5); put.updateMatrix(); o.setMatrixAt(i, put.matrix);
    const dry = rnd(i, 35); o.setColorAt(i, dry > 0.86 ? c.setHex(0x8b8552) : c.setHex(0x4e6a2c).lerp(new THREE.Color(0x75854a), rnd(i, 36)));
  }
  return o;
}

const far = [], stones = [], seen = { value: 0 };
export function buildViewpoint() {
  const own = o => { o.traverse(q => { q.frustumCulled = false; }); o.visible = false; scene.add(o); far.push(o); return o; };
  const add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return own(o); };
  const facing = o => { o.position.set(SLAB.x, 0, SLAB.z); o.rotation.y = SLAB.turn; return o; };
  const grit = o => clearer(new THREE.MeshStandardMaterial({ map: tex.asphalt, normalMap: tex.asphalt_n, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 0.62, ...o }));
  const sand = grit(); sand.color.setRGB(2.3, 1.45, 0.82);

  // ---------- the slab: pale at the top, ochre below, black where the rain runs off it ----------
  const S = SLAB; if (slabMade) own(facing(new THREE.Mesh(slabMade.geo, grained(slabMade.material(TONE.slab, clearer), tex.asphalt, tex.asphalt_n, { per: 0.09, much: 0.5, bumps: 0.5 })))); else {
  const slab = rock(S.w / 2, S.h / 2, S.d / 2, 2.4, true, [26, 40, 8]), p = slab.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), PALE = new THREE.Color(2.7, 1.85, 1.1), OCHRE = new THREE.Color(2.7, 1.3, 0.42), DARK = new THREE.Color(0.35, 0.2, 0.13), step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (S.w / 2), y = p.getY(i), h = (y + S.h / 2) / S.h, n = wave(x * 1.7, y * 1.3, 0, 4);
    p.setY(i, y - step(0.55, 1, h) * (0.3 * x * x + 0.1 * Math.max(0, -x) ** 3)); // rounded shoulders
    c.copy(OCHRE).lerp(PALE, step(0.3, 0.62, h + 0.13 * n)).lerp(DARK, Math.min(0.92, step(0.9, 1.0, h + 0.05 * n + 0.05 * x * x) + 0.75 * step(0.86, 1.06, Math.abs(x) + 0.12 * n) + 0.35 * step(0.55, 0.95, wave(x * 4.5, y * 0.5, 0, 9)) * step(0.6, 0.95, h))); c.toArray(col, i * 3);
  }
  slab.setAttribute('color', new THREE.BufferAttribute(col, 3)); slab.computeVertexNormals();
  own(facing(new THREE.Mesh(slab.translate(0, S.h / 2 - 0.2, 0), grit({ vertexColors: true }))));
  }
  const wide = S.w * 0.92, carved = thin(new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: picture(1024, 1536, (g, W) => {
    const ink = '#241013'; g.fillStyle = g.strokeStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    emblem(g, W / 2, 470, 268); g.font = `700 72px ${FONT}`; onArc(g, STONE.above, W / 2, 470, 336, -Math.PI / 2, 1, 1.03);
    g.font = '700 60px Arial, sans-serif'; onArc(g, STONE.round[0], W / 2, 470, 332, 2.68, -1, 1.06); onArc(g, STONE.round[1], W / 2, 470, 332, 0.5, -1, 1.0);
    for (const a of [3.93, 5.5, Math.PI / 2 + 0.02]) { g.beginPath(); g.arc(W / 2 + 332 * Math.cos(a), 470 + 332 * Math.sin(a), 8, 0, 7); g.fill(); }
    STONE.lines.forEach((t, i) => { g.font = i ? '700 74px Arial, sans-serif' : `700 84px ${FONT}`; g.fillText(t, W / 2, 945 + i * 106, W * 0.94); });
  }) }));
  const face = new THREE.Group(), cut = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide * 1.5), carved); cut.position.set(0, S.h * 0.525, S.d / 2 + 0.045); cut.renderOrder = 1; face.add(cut); own(facing(face));
  const rocky = rocksMade && grained(rocksMade.material(TONE.rocks, clearer), tex.asphalt, tex.asphalt_n, { per: 0.12, much: 0.5, bumps: 0.6 });
  if (rocksMade) { const g = new THREE.Group(); BOULDERS.forEach(([x, z], i) => { const o = new THREE.Mesh(rocksMade.parts['rock' + i], rocky); o.position.set(x, 0, z); g.add(o); }); own(facing(g)); } else own(facing(new THREE.Mesh(mergeGeometries(BOULDERS.map((_, i) => boulder(i))), sand)));

  // ---------- round the terrace: posts, and green that grows up from below its edge ----------
  const post = new THREE.CylinderGeometry(0.105, 0.12, 0.62, 14).translate(0, 0.3, 0);
  const side = SIDE, sideSkin = side?.material(DAY ? 0.95 : 0.85, clearer);
  if (side) ['pale', 'red'].forEach((name, k) => { const list = POSTS.filter((_, i) => i % 2 === k), o = new THREE.InstancedMesh(side.parts[name], sideSkin, list.length), M = new THREE.Matrix4(); list.forEach(([x, z], i) => o.setMatrixAt(i, M.makeRotationZ((rnd(i, k) - 0.5) * 0.12).setPosition(x, 0, z))); own(o); }); else [0xa9a8a0, 0x7c1712].forEach((colour, k) => add(mergeGeometries(POSTS.filter((_, i) => i % 2 === k).map(([x, z], i) => post.clone().rotateZ((rnd(i, k) - 0.5) * 0.12).translate(x, 0, z))), grit({ color: new THREE.Color(colour).multiplyScalar(4) })));
  const green = []; for (let i = 0; i < 90; i++) { const z = GOAL_Z + 6 - 54 * (i + rnd(i, 1)) / 90, deep = 4.5 + 7 * rnd(i, 2), x = -rim(z) - deep, s = 0.9 + 1.0 * rnd(i, 3); green.push(clump(9, 1.25).scale(s, s * 0.9, s).rotateY(i).translate(x, hill(x, z) + 0.2 * s, z)); }
  own(slope());
  add(mergeGeometries(green), thin(new THREE.MeshLambertMaterial({ map: branchTex, color: 0x74855c, alphaTest: 0.36, side: THREE.DoubleSide })));

  // ---------- the fallen tree ----------
  const bark = clearer(new THREE.MeshStandardMaterial({ map: tex.bark, normalMap: tex.bark_n, normalScale: new THREE.Vector2(1.5, 1.5), roughness: 0.7, color: new THREE.Color(1.9, 1.75, 1.55) })), T = TREE, wood = [], leaves = [], limb = (from, to, r0, r1) => { const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), l = a.distanceTo(b); return new THREE.CylinderGeometry(r1, r0, l, 7, 3, true).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate(...from); };
  if (!fallenMade) wood.push(bole(T.long, T.thick, 0.17, 18, 18, 0).rotateZ(Math.PI / 2 + 0.035).translate(0, 0.95, 0));
  const sawn = fallenMade ? null : [new THREE.CylinderGeometry(T.thick * 0.98, T.thick * 0.98, 0.05, 22).rotateZ(Math.PI / 2 + 0.035).translate(0.36, 0.94, 0), new THREE.CylinderGeometry(0.6, 0.6, 0.05, 22).rotateX(0.07).translate(1.75, 0.52, 0.25)]; if (!fallenMade) wood.push(new THREE.CylinderGeometry(0.6, 0.86, 0.75, 18, 3, true).translate(1.75, 0.13, 0.25)); // no roots torn up: a stump, and both ends of the cut are flat. Nobody says so
  for (let i = 0; i < 15; i++) { const k = 0.42 + 0.56 * i / 14, x = -k * T.long, y = 0.95 - 0.035 * k * T.long, a = i * 2.1 + 0.4, l = 1.2 + 1.7 * rnd(i, 63), to = [x - 0.7 - 0.8 * rnd(i, 64), Math.max(0.08, y + Math.sin(a) * l * 0.95), Math.cos(a) * l]; wood.push(limb([x, y, 0], to, 0.075, 0.018)); if (i > 3) for (let j = 0; j < 2; j++) { const s = 0.75 + 0.55 * rnd(i, 65 + j); leaves.push(clump(8, 1.3).scale(s, s * 0.8, s).rotateY(i + j).translate(to[0] - j * 0.5, Math.max(0.25, to[1] - j * 0.35), to[2] * (1 - 0.4 * j))); } }
  for (let i = 0; i < 9; i++) { const x = -2 - 9 * rnd(i, 71), z = 1.2 + 2.6 * rnd(i, 72), a = rnd(i, 73) * 6, l = 0.3 + 0.7 * rnd(i, 74); wood.push(limb([x, 0.03, z], [x + Math.cos(a) * l, 0.04 + 0.08 * rnd(i, 75), z + Math.sin(a) * l], 0.022, 0.01)); } // broken twigs on the road
  for (const o of [...(fallenMade ? [new THREE.Mesh(fallenMade.geo, grained(fallenMade.material(TONE.fallen, clearer), tex.bark, tex.bark_n, { per: 1.1, much: 0.55, bumps: 0.7, way: 'x', cut: true }))] : [new THREE.Mesh(mergeGeometries(sawn), clearer(new THREE.MeshStandardMaterial({ color: DAY ? 0xb59a6c : 0x7d6a4a, roughness: 0.85 }))), new THREE.Mesh(mergeGeometries(wood), bark)]), new THREE.Mesh(mergeGeometries(leaves), thin(new THREE.MeshLambertMaterial({ map: branchTex, color: 0xc4d69a, alphaTest: 0.36, side: THREE.DoubleSide })))]) { o.position.set(T.x, 0, T.z); o.rotation.y = -T.turn; own(o); }

  // ---------- the car park: a row of boulders, a pole and a hut, all of it nearly lost in the dark ----------
  const row = [], put = new THREE.Object3D(), line = rocksMade && new THREE.InstancedMesh(rocksMade.parts.rock3, rocky, 7); for (let i = 0; i < 7; i++) { const z = GOAL_Z + PARK.before - 3 - i * 4.4, a = 0.5 + 0.25 * rnd(i, 81), b = 0.32 + 0.14 * rnd(i, 82); if (line) { const [, , p, q, r] = BOULDERS[3]; put.position.set(PARK.from + 0.2 + 0.3 * rnd(i, 84), 0, z); put.rotation.y = 1.2 + rnd(i, 83) + (i % 2) * Math.PI; put.scale.set(a / p, b / q, 0.42 / r); put.updateMatrix(); line.setMatrixAt(i, put.matrix); } else row.push(rock(a, b, 0.42, i * 2.3 + 5, false, [9, 7, 7]).rotateY(1.2 + rnd(i, 83)).translate(PARK.from + 0.2 + 0.3 * rnd(i, 84), b * 0.7, z)); }
  if (line) own(line); else add(mergeGeometries(row), sand);
  add(mergeGeometries([new THREE.CylinderGeometry(0.11, 0.16, 9, 12).translate(0, 4.5, 0), new THREE.BoxGeometry(1.5, 0.1, 0.1).translate(0, 8.4, 0)]), grit({ color: new THREE.Color(1.7, 1.7, 1.6) }), PARK.from + 0.9, 0, GOAL_Z - 18.5);
  const plank = clearer(new THREE.MeshStandardMaterial({ map: tex.bark, color: 0x5a4a3c, roughness: 0.85 }));
  add(mergeGeometries([new THREE.BoxGeometry(2.4, 2.9, 2.2).translate(0, 1.45, -3), new THREE.BoxGeometry(2.6, 0.12, 5.4).rotateZ(0.06).translate(-0.4, 2.45, 0.8), new THREE.BoxGeometry(0.9, 1.0, 4.2).translate(0, 0.5, 0.8), ...[-1.3, 3.2].map(z => new THREE.BoxGeometry(0.1, 2.4, 0.1).translate(-1.5, 1.2, z))]), plank, 20.8, hill(20.8, GOAL_Z - 11), GOAL_Z - 11);

  // ---------- the valley: two faint ridges, and banks of fog that roll slowly through it ----------
  const out = away => [FOG.x - Math.sin(FOG.turn) * away, FOG.z - Math.cos(FOG.turn) * away];
  RIDGES.forEach(([away, top, uneven, colour, seed], i) => {
    const W = away * 2.6, g = new THREE.PlaneGeometry(W, 1, 120, 1), q = g.attributes.position, up = new Float32Array(q.count);
    for (let k = 0; k < q.count; k++) { const u = q.getX(k) / away, crest = q.getY(k) > 0; q.setY(k, crest ? top + uneven * (0.55 * Math.sin(u * 2.3 + seed) + 0.3 * Math.sin(u * 5.9 + seed * 2) + 0.1 * Math.sin(u * 17 + seed) + 0.035 * Math.sin(u * 61 + seed * 3)) : -95); up[k] = u / 1.3; }
    g.setAttribute('aSide', new THREE.BufferAttribute(up, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color(colour) }, uM: { value: new THREE.Color(MISTY) }, uOn: seen },
      vertexShader: 'attribute float aSide; varying float vS, vY; void main(){ vS = aSide; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uC, uM; uniform float uOn; varying float vS, vY; void main(){ gl_FragColor = vec4(mix(uC, uM, 0.8 * exp(-max(0.0, vY + 30.0) * 0.05)), uOn * 0.75 * smoothstep(1.0, 0.6, abs(vS))); }` });
    const [x, z] = out(away), o = add(g, m, x, 0, z); o.rotation.y = FOG.turn; o.renderOrder = -0.9 + i * 0.05;
  });
  FOG.banks.forEach(([away, W, H, dense], i) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...BEND, uM: { value: new THREE.Color(MISTY) }, uOn: seen, uTime: U.uTime },
      vertexShader: BEND_GLSL + 'varying vec2 vP, vQ; void main(){ vP = position.xy; vQ = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * vec4(roadBend((modelMatrix * vec4(position, 1.0)).xyz), 1.0); }',
      fragmentShader: GLSL + `uniform vec3 uM; uniform float uOn, uTime; varying vec2 vP, vQ;
        void main(){ vec2 p = vP * ${(2.2 / H).toFixed(4)} + vec2(uTime * ${(i % 2 ? -0.012 : 0.016).toFixed(3)}, ${(i * 7.3).toFixed(1)}); float n = gnoise(p) * 0.5 + gnoise(p * 2.1 + vec2(uTime * 0.02, 3.0)) * 0.3 + gnoise(p * 4.7 - vec2(uTime * 0.03, 0.0)) * 0.2;
          float body = smoothstep(1.0, -0.35, vQ.y + 1.1 * (0.5 - n)), a = ${dense.toFixed(2)} * uOn * body * (0.45 + 0.75 * n) * smoothstep(1.0, 0.55, abs(vQ.x)) * smoothstep(1.0, 0.35, vQ.y);
          gl_FragColor = vec4(uM * (0.5 + 1.0 * n) * ${(1.05 - i * 0.06).toFixed(2)}, min(a, 0.96)); }` });
    const [x, z] = out(away), o = add(new THREE.PlaneGeometry(W, H, 40, 1), m, x, H * 0.5 - 7 - i * 2, z); o.rotation.y = FOG.turn; o.renderOrder = -0.55 - i * 0.05;
  });

  // kilometre stones
  const white = clearer(new THREE.MeshStandardMaterial({ color: 0xb9bab4, roughness: 0.6 }));
  const body = mergeGeometries([new THREE.BoxGeometry(0.5, 0.7, 0.24).translate(0, 0.35, 0), new THREE.CylinderGeometry(0.25, 0.25, 0.24, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(0, 0.7, 0)]);
  for (let i = 1; i < 5; i++) {
    const g = new THREE.Group(), z = -i * 1000, x = -(ROAD_HALF + 1.7);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.8), clearer(new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: !!side, polygonOffset: !!side, polygonOffsetFactor: -1, map: picture(184, 320, (c, w, h) => { if (!side) { c.fillStyle = '#c9c9c2'; c.fillRect(0, 0, w, h); } c.textAlign = 'center'; c.fillStyle = '#15120f'; c.textBaseline = 'middle'; c.font = `700 62px ${FONT}`; c.fillText('กม.', w / 2, 100); c.font = `800 120px ${FONT}`; c.fillText(KM.first + i, w / 2, 210); if (side) { c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 260; k++) { c.fillStyle = `rgba(0,0,0,${0.3 + 0.7 * rnd(k, i + 3)})`; c.beginPath(); c.arc(rnd(k, i + 11) * w, rnd(k, i + 12) * h, 0.5 + 2.6 * rnd(k, i + 13) ** 3, 0, 7); c.fill(); } } else for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(20,24,10,${0.1 + 0.2 * rnd(k, i)})`; c.fillRect(rnd(k, 5) * w, h * rnd(k, 6), 5 + 30 * rnd(k, 7), h); } }) })));
    face.position.set(0, 0.42, 0.125); g.add(side ? new THREE.Mesh(side.parts.stone, sideSkin) : new THREE.Mesh(body, white), face); if (DAY) { const f = face.clone(); f.position.z = -0.125; f.rotation.y = Math.PI; g.add(f); }
    g.position.set(x, -0.04, z); g.rotation.set(0, 0.12, (rnd(i, 9) - 0.5) * 0.12); g.traverse(o => { o.frustumCulled = false; }); g.visible = false; scene.add(g); stones.push(g);
  }
}
export function updateViewpoint(z, way = 1) { // way: -1 on the way back
  const left = z - GOAL_Z, near = left < (DAY ? 236 : 190);
  for (let i = 0; i < far.length; i++) far[i].visible = near;
  seen.value = Math.min(1, Math.max(0, (75 - left) / 60));
  for (let i = 0; i < stones.length; i++) { const d = (z - stones[i].position.z) * way; stones[i].visible = d > -5 && d < (DAY ? 232 : 120); }
}
