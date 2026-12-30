// The mountain gate where the ride begins: a steep timber gable over the road, an empty ticket booth, the park's long
// name board, a barrier pushed aside, flags and traffic cones. Closed for the night, with one old lamp still on.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GATE_Z, hill, DAY, PARAMS } from './config.js';
import { scene, dummy } from './core.js';
import { branchTex, clump } from './assets.js';
import { thin, clearer } from './dread.js';
import { addLamp, bulbs } from './night.js';
import { play } from './sound.js';
import { GATE } from './story.js';
import { picture, rnd, boards, tiles, mark, emblem, shield, words, grime } from './paint.js';

// ---------- config (metres; x from the road centre, z from the gate, + towards the rider) ----------
const ROOF = { half: 7.9, eave: 5.4, top: 11.8, deep: 3.7 };
const POST_X = 6.15, TIE = 5.9;                       // posts stand outside the furthest the bicycle can go
const BOOTH = { x: -11, z: 1.5, w: 2.5, d: 1.9, wall: 2.75, over: 1.05, top: 5.1 }; // w and d are half sizes
const BOARD = { x: 13, z: 1.2, w: 9, h: 2.5, turn: -0.2 };
const NOTICES = [[-6.8, 8.4], [-14.9, 4.8]];           // clear of the booth's lit window
const BARRIER = { x: -8, z: 14, w: 4.3, turn: 0.1 };
const CONES = { left: -4.35, right: 1.3, from: 14, gap: 3.1, rows: 6, fallen: 7, reach: 0.42 };
const GOLD = '#d9a93c';
const BAKED = PARAMS.get('gate') !== 'old'; // the gate made in Blender (js/gate-baked.js); ?gate=old: the one before
const INSIDE = { face: -3.2, flags: [[-6.3, -9], [-6.3, -13.5], [-6.3, -18]], pole: 6.4, cloth: [1.7, 1.13], kerb: [-10, -27], edge: 4.85 }; // by day, on the side towards the park: where the signs hang; the three flags beside the road, as [x, z]; the red and white kerb, from and to and how far from the middle

// ---------- shapes ----------
const E = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
export const moved = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE));
// a box whose texture is in metres, with the grain running along its longest side
export function beam(w, h, d, x, y, z, rx, ry, rz) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, long = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
  for (let i = 0; i < p.count; i++) {
    const flat = Math.abs(n.getX(i)) > 0.5 ? 0 : Math.abs(n.getY(i)) > 0.5 ? 1 : 2, two = [0, 1, 2].filter(a => a !== flat), v = two.includes(long) ? long : two[1], u = two.find(a => a !== v);
    uv.setXY(i, p.getComponent(i, u) + x, p.getComponent(i, v) + z * 0.37);
  }
  return moved(g, x, y, z, rx, ry, rz);
}
// a flat roof face: a and b along the eave, c and d along the ridge (above b and a)
export function face(a, b, c, d) {
  const A = new THREE.Vector3(...a), along = new THREE.Vector3(...b).sub(A).normalize(), up = new THREE.Vector3(...d).sub(A); up.addScaledVector(along, -up.dot(along)).normalize();
  const pos = [], uv = [], q = new THREE.Vector3();
  for (const v of [a, b, c, a, c, d]) { pos.push(...v); q.set(...v).sub(A); uv.push(q.dot(along), q.dot(up)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
const tube = (r, len, x, y, z, rx, ry, rz) => moved(new THREE.CylinderGeometry(r, r, len, 8).toNonIndexed(), x, y, z, rx, ry, rz);
const board = (w, h, map, glow = 0.05) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), thin(new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow })));

// ---------- the gate ----------
const SHOWN = 320;                         // metres; farther off it would only be drawn behind the forest
const cones = { mesh: null, list: [] }, root = new THREE.Group(), flags = [];

export function buildGate() {
  root.position.z = GATE_Z;
  scene.add(root);
  root.updateMatrixWorld();
  const ground = (x, z) => { P.set(x, 0, z).applyMatrix4(root.matrixWorld); return hill(P.x, P.z); };
  const finish = (draw, w, h, repeat, bump, o) => {
    const map = picture(w, h, draw(false)), b = picture(w, h, draw(true), false);
    map.repeat.set(...repeat); b.repeat.set(...repeat);
    return clearer(new THREE.MeshStandardMaterial({ map, bumpMap: b, bumpScale: bump, side: THREE.DoubleSide, ...o }));
  };
  const planks = finish(b => boards(6, [104, 56, 34], b), 384, 512, [0.8, 0.4], 3, { roughness: 0.55 });
  const timber = finish(b => boards(1, [70, 40, 27], b), 128, 512, [2.4, 0.4], 2, { roughness: 0.5 });
  const tile = finish(tiles, 512, 512, [0.42, 0.42], 5, { roughness: 0.38 });
  const plain = o => clearer(new THREE.MeshStandardMaterial(o));
  const stone = plain({ color: 0x77736a, roughness: 0.75 }), paint = plain({ color: 0xc2c4bf, roughness: 0.4 }), dark = plain({ color: 0x16181a, roughness: 0.5 });
  const parts = new Map([planks, timber, tile, stone, paint, dark].map(m => [m, []])), own = new Map(), add = (m, ...g) => { const to = house ? own : parts; if (!to.has(m)) to.set(m, []); to.get(m).push(...g); }; let house = true; // house: what the gate from Blender takes the place of
  const hang = (mesh, x, y, z, ry = 0, rz = 0) => { mesh.position.set(x, y, z); mesh.rotation.set(0, ry, rz); root.add(mesh); return mesh; };

  // roof: tiles above, boards below, with heavy barge boards along the edges
  const R = ROOF, slope = Math.hypot(R.half, R.top - R.eave), lean = Math.atan2(R.top - R.eave, R.half);
  for (const s of [-1, 1]) {
    add(tile, face([s * R.half, R.eave, R.deep], [s * R.half, R.eave, -R.deep], [0, R.top, -R.deep], [0, R.top, R.deep]));
    add(planks, face([s * R.half, R.eave - 0.16, R.deep], [s * R.half, R.eave - 0.16, -R.deep], [0, R.top - 0.16, -R.deep], [0, R.top - 0.16, R.deep]));
    for (const z of [-1, 1]) add(timber, beam(slope + 0.5, 0.42, 0.13, s * R.half / 2, (R.eave + R.top) / 2 - 0.06, z * (R.deep + 0.06), 0, 0, -s * lean));
    add(timber, beam(0.12, 0.3, R.deep * 2, s * R.half, R.eave - 0.1, 0));
    for (const z of [-2.9, 0, 2.9]) {
      add(timber, beam(0.46, 6.7, 0.46, s * POST_X, 3.35, z), beam(0.2, 2.5, 0.2, s * (POST_X - 0.95), 5.0, z, 0, 0, s * 0.85)); // post and brace
      add(stone, beam(0.95, 1.1, 0.95, s * POST_X, 0.45, z), beam(1.12, 0.14, 1.12, s * POST_X, 1.02, z));
    }
    add(planks, beam(0.08, 1.0, 5.4, s * POST_X, 1.7, 0));
    add(timber, beam(0.26, 0.4, 7.2, s * POST_X, 6.55, 0));
  }
  add(timber, beam(0.34, 0.34, R.deep * 2 + 0.5, 0, R.top + 0.06, 0));
  const edge = R.half * (R.top - TIE) / (R.top - R.eave) - 0.2;
  for (const z of [-2.9, 2.9]) {
    add(planks, moved(new THREE.ShapeGeometry(new THREE.Shape([[-edge, TIE], [edge, TIE], [0, R.top - 0.2]].map(v => new THREE.Vector2(...v)))).toNonIndexed(), 0, 0, z));
    add(timber, beam(edge * 2 + 0.6, 0.5, 0.34, 0, TIE, z + Math.sign(z) * 0.05), beam(0.26, R.top - TIE - 0.4, 0.2, 0, (R.top + TIE) / 2, z + Math.sign(z) * 0.08));
    for (const s of [-1, 1]) add(timber, beam(0.2, 2.6, 0.18, s * 3.4, 7.35, z + Math.sign(z) * 0.07));
  }
  add(timber, beam(12.3, 0.3, 0.3, 0, TIE, 0));

  house = false;
  // the mark and the name on the gable
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.98, 40), thin(new THREE.MeshStandardMaterial({ map: picture(256, 256, g => { g.fillStyle = '#132417'; g.fillRect(0, 0, 256, 256); mark(g, 128, 128, 124, '#cdb26a'); grime(g, 256, 256, 14); }), roughness: 0.45 })));
  seal.material.emissive.set(0xffffff); seal.material.emissiveMap = seal.material.map; seal.material.emissiveIntensity = 0.06;
  hang(seal, 0, 8.75, 3.13);
  hang(board(5.6, 0.95, picture(1024, 174, (g, w, h) => {
    g.fillStyle = '#2a130a'; g.fillRect(0, 0, w, h); g.strokeStyle = GOLD; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18);
    g.textAlign = 'center'; words(g, GATE.name, w / 2, h * 0.53, 92, w * 0.9, '#f0c050'); grime(g, w, h);
  }), 0.1), 0, 7.05, 3.2);

  if (DAY) buildInside(add, hang, ground, plain, paint, stone, R, slope, lean, parts);

  // the lamp under the tie beam: night.js makes it light the road, the timbers and the fog, and lets it falter
  const tubeLight = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 1.1, 4, 8).rotateZ(Math.PI / 2), bulbs);
  hang(tubeLight, 0, 5.28, 1.2);
  add(dark, beam(1.4, 0.09, 0.22, 0, 5.4, 1.2), beam(0.03, 0.4, 0.03, -0.5, 5.6, 1.2), beam(0.03, 0.4, 0.03, 0.5, 5.6, 1.2));
  addLamp(new THREE.Vector3(0, 5.1, 1.2).applyMatrix4(root.matrixWorld));

  // ticket booth: somebody left the light on
  const B = BOOTH, by = (house = true, ground(B.x, B.z) + 0.2), bt = by + B.wall, ow = B.w + B.over, od = B.d + B.over, rw = ow - od;
  add(stone, beam(B.w * 2 + 1, 1.2, B.d * 2 + 1, B.x, by - 0.6, B.z));
  for (const [x, z, w, d] of [[0, B.d, B.w * 2, 0.1], [0, -B.d, B.w * 2, 0.1], [B.w, 0, 0.1, B.d * 2], [-B.w, 0, 0.1, B.d * 2]]) {
    const g = new THREE.PlaneGeometry(Math.max(w, d), 1.05).toNonIndexed(), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d), uv.getY(i) * 1.05);
    add(planks, moved(g, B.x + x, by + 0.52, B.z + z, 0, w > d ? 0 : Math.PI / 2));
    add(timber, beam(w + 0.12, 0.1, d + 0.12, B.x + x, by + 1.08, B.z + z), beam(w + 0.1, 0.24, d + 0.1, B.x + x, bt - 0.1, B.z + z));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(timber, beam(0.2, B.wall, 0.2, B.x + sx * B.w, by + B.wall / 2, B.z + sz * B.d));
  for (const [low, m] of [[0, tile], [-0.12, planks]]) {
    const c = [[-ow, od], [ow, od], [ow, -od], [-ow, -od]].map(([x, z]) => [B.x + x, bt - 0.15 + low, B.z + z]), r = [[-rw, 0], [rw, 0]].map(([x, z]) => [B.x + x, B.top + by + low, B.z + z]);
    add(m, face(c[0], c[1], r[1], r[0]), face(c[2], c[3], r[0], r[1]), face(c[1], c[2], r[1], r[1]), face(c[3], c[0], r[0], r[0]));
  }
  for (const s of [-1, 1]) add(timber, beam(ow * 2, 0.2, 0.08, B.x, bt - 0.2, B.z + s * od), beam(0.08, 0.2, od * 2, B.x + s * ow, bt - 0.2, B.z));
  house = false;
  const room = side => picture(384, 128, (g, w, h) => {
    const l = g.createRadialGradient(w * 0.62, 6, 4, w * 0.62, 30, 230); l.addColorStop(0, '#fff0c4'); l.addColorStop(0.25, '#b98a48'); l.addColorStop(1, '#1e1208'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0d0805';
    if (side) { g.fillRect(40, 30, 74, 98); g.fillRect(230, 84, 110, 44); } // cupboard and shelf
    else {
      g.fillRect(0, 100, w, 28); g.fillRect(150, 62, 44, 40); g.fillRect(168, 40, 8, 24); // desk, screen
      g.fillRect(262, 58, 40, 50); g.beginPath(); g.arc(282, 58, 20, Math.PI, 0); g.fill(); // an empty chair
      g.fillStyle = '#8d7a56'; g.fillRect(62, 28, 34, 42); g.fillStyle = '#3a1a12'; g.fillRect(62, 28, 34, 10); // calendar
    }
    g.fillStyle = '#080504'; for (const x of [0, 126, 252, 378]) g.fillRect(x, 0, 7, h); g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
    grime(g, w, h, 24);
  });
  const lit = map => thin(new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.5, 1.25, 0.95) })), front = lit(room(false)), side = lit(room(true)), wy = by + 1.13 + (B.wall - 1.35) / 2;
  hang(new THREE.Mesh(new THREE.PlaneGeometry(B.w * 2 - 0.1, B.wall - 1.35), front), B.x, wy, B.z + B.d - 0.03);
  hang(new THREE.Mesh(new THREE.PlaneGeometry(B.d * 2 - 0.1, B.wall - 1.35), side), B.x + B.w - 0.03, wy, B.z, Math.PI / 2);

  // two notice boards in front of the booth
  const notice = lines => picture(320, 384, (g, w, h) => {
    g.fillStyle = '#14110c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7d5f22'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.textAlign = 'center'; lines.forEach((t, i) => words(g, t, w / 2, 66 + i * 64, i ? 34 : 46, w - 50, i ? '#c9a24a' : '#e8bd52')); grime(g, w, h, 16);
  });
  GATE.notices.forEach((lines, i) => {
    const [x, z] = NOTICES[i], y = ground(x, z);
    hang(board(1.35, 1.62, notice(lines), 0.07), x, y + 1.75, z + 0.05, 0.12);
    for (const s of [-1, 1]) add(timber, beam(0.11, 2.7, 0.11, x + s * 0.7, y + 1.3, z - s * 0.08));
    add(timber, beam(1.4, 1.66, 0.05, x, y + 1.75, z, 0, 0.12), beam(1.75, 0.1, 0.4, x, y + 2.7, z, 0, 0.12));
  });

  // the long name board on its stone foot
  const S = BOARD, sy = ground(S.x, S.z), at = (g, x, y, z) => { g.translate(x, y, z); return moved(g, S.x, sy, S.z, 0, S.turn); };
  add(stone, at(beam(S.w + 0.8, 0.9, 1.0, 0, 0, 0), 0, 0.25, 0)); add(timber, at(beam(S.w + 0.3, S.h + 0.2, 0.26, 0, 0, 0), 0, 0.75 + S.h / 2, -0.16));
  hang(board(S.w, S.h, picture(2048, 568, (g, w, h) => {
    g.save(); g.translate(0, h); g.rotate(-Math.PI / 2); boards(5, [92, 47, 27], false)(g, h, w); g.restore();
    mark(g, 250, h / 2, 205, GOLD);
    g.textAlign = 'left'; words(g, GATE.name, 520, h * 0.36, 178, 1440, '#eebb4a'); words(g, GATE.english, 522, h * 0.74, 112, 1436, '#dba63a', 800);
    grime(g, w, h, 45);
  }), 0.24), S.x + 0.0, sy + 0.75 + S.h / 2, S.z + 0.0, S.turn);

  // the barrier on wheels, pushed to the side with its board hanging crooked
  const G = new THREE.Group(), bars = [], half = BARRIER.w / 2; hang(G, BARRIER.x, ground(BARRIER.x, BARRIER.z), BARRIER.z, BARRIER.turn);
  for (const y of [0.32, 1.32]) bars.push(tube(0.03, BARRIER.w, 0, y, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i <= 14; i++) bars.push(tube(i % 14 ? 0.014 : 0.03, 1.0, -half + i / 14 * BARRIER.w, 0.82, 0));
  for (const s of [-1, 1]) bars.push(tube(0.025, 1.0, s * half, 0.22, 0, Math.PI / 2, 0, 0), tube(0.02, 0.22, s * half, 0.22, 0.42), tube(0.02, 0.22, s * half, 0.22, -0.42));
  G.add(new THREE.Mesh(mergeGeometries(bars), paint));
  G.add(new THREE.Mesh(mergeGeometries([-1, 1].flatMap(s => [-1, 1].map(q => moved(new THREE.TorusGeometry(0.09, 0.03, 6, 14), s * half, 0.11, q * 0.45, 0, Math.PI / 2, 0)))), dark));
  const hours = board(2.1, 0.9, picture(1024, 440, (g, w, h) => {
    g.fillStyle = '#0e0d0b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e0b32e'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.textAlign = 'center'; words(g, GATE.name, w / 2, h * 0.34, 118, w * 0.88, '#f2c233'); words(g, GATE.hours, w / 2, h * 0.72, 76, w * 0.88, '#f2c233'); grime(g, w, h, 26);
  }), 0.1); hours.position.set(0.25, 0.86, 0.05); hours.rotation.z = -0.045; G.add(hours);

  // three flags, hanging still and wet
  GATE.flags.forEach((colour, i) => {
    const x = 6.75 + i * 0.75, z = 6 - i * 0.35, y = ground(x, z), g = new THREE.PlaneGeometry(0.75, 1.35, 14, 10).translate(0.375, -0.675, 0), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = p.getX(k) / 0.75, v = -p.getY(k) / 1.35; p.setXYZ(k, u * 0.34 * (1 - 0.25 * v), p.getY(k) - u * 0.42, 0.075 * Math.sin(u * 15 + v * 2) * (0.35 + v)); }
    g.computeVertexNormals();
    const cloth = new THREE.Mesh(g, clearer(new THREE.MeshStandardMaterial({ color: colour, roughness: 0.7, side: THREE.DoubleSide })));
    hang(cloth, x + 0.03, y + 5.0, z); flags.push(cloth);
    add(paint, tube(0.032, 5.2, x, y + 2.6, z)); add(stone, beam(0.4, 0.3, 0.4, x, y + 0.1, z));
  });

  const old = new THREE.Group(); root.add(old); for (const [m, list] of own) old.add(new THREE.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g)), m));
  if (BAKED) import('./gate-baked.js').then(b => b.loadBaked(root)).then(() => { old.visible = false; }).catch(e => console.error(e)); // the old one stays until the new one is there
  for (const [m, list] of parts) if (list.length) root.add(new THREE.Mesh(mergeGeometries(list.map(g => { const o = g.index ? g.toNonIndexed() : g; return o; })), m));

  // the forest is taking it back: creepers over the eaves
  const vines = [];
  for (let i = 0; i < 26; i++) {
    const s = i < 17 ? 1 : -1, k = rnd(i, 41), x = s * (R.half - k * k * 3.4), size = 0.55 + 0.45 * rnd(i, 42);
    const o = clump(8, 1.2).scale(size, size * (i % 3 ? 0.8 : 1.5), size).translate(x, R.eave + (R.half - Math.abs(x)) * (R.top - R.eave) / R.half + (i % 3 ? 0.1 : -0.55), (i % 2 ? 1 : rnd(i, 43) * 2 - 1) * R.deep); vines.push(o);
  }
  for (let i = 0; i < 5; i++) vines.push(clump(5, 1.1).scale(0.6, 0.5, 0.6).translate(B.x - ow + rnd(i, 51) * 1.6, bt + rnd(i, 52) * 0.7, B.z - od + rnd(i, 53) * od * 1.8));
  for (let i = 0; i < 15; i++) vines.push(clump(10, 1.2).scale(0.62, 0.45, 0.62).translate(S.x - 4.6 + i * 0.66, sy + 0.18 + 0.2 * rnd(i, 61), S.z - 0.1 + i * 0.13 + 0.3 * rnd(i, 62))); // the hedge under the board
  const leaves = thin(new THREE.MeshLambertMaterial({ map: branchTex, color: 0xa3ad86, alphaTest: 0.36, side: THREE.DoubleSide }));
  leaves.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize(normal * 0.6 + vec3(0.0, 0.0, 0.8));').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.06;'); }; // leaves let light through, so they lean towards the lamp
  leaves.customProgramCacheKey = () => 'creeper';
  root.add(new THREE.Mesh(mergeGeometries(vines), leaves));

  // traffic cones
  const tint = (g, r, gr, b) => { g = g.index ? g.toNonIndexed() : g; const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = r; c[i + 1] = gr; c[i + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const ring = (y0, y1, ...c) => { const r = y => 0.155 - 0.125 * y / 0.74; return tint(new THREE.CylinderGeometry(r(y1), r(y0), y1 - y0, 18, 1, true).translate(0, (y0 + y1) / 2 + 0.04, 0), ...c); };
  const RED = [0.72, 0.055, 0.02], WHITE = [0.8, 0.8, 0.76];
  const cone = mergeGeometries([tint(new THREE.BoxGeometry(0.42, 0.045, 0.42).translate(0, 0.022, 0), 0.03, 0.03, 0.03), ring(0, 0.27, ...RED), ring(0.27, 0.4, ...WHITE), ring(0.4, 0.52, ...RED), ring(0.52, 0.6, ...WHITE), ring(0.6, 0.74, ...RED)]);
  const n = CONES.rows * 2;
  cones.mesh = new THREE.InstancedMesh(cone, clearer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide })), n);
  cones.mesh.frustumCulled = false; scene.add(cones.mesh);
  for (let i = 0; i < n; i++) {
    const row = i % CONES.rows; P.set((i < CONES.rows ? CONES.left : CONES.right) + (rnd(i, 71) - 0.5) * 0.25, 0, CONES.from - row * CONES.gap + (rnd(i, 72) - 0.5) * 0.5).applyMatrix4(root.matrixWorld);
    const c = { x: P.x, z: P.z, turn: rnd(i, 73) * 6, fall: 0, slide: 0, hit: false, way: 0 }; cones.list.push(c);
    if (i === CONES.fallen) { c.hit = true; c.fall = 1; c.way = 0.35; }
    setCone(i);
  }
}
// what the rider sees coming down from the park in the morning, after the real gate: the two emblems and the farewell on the gable, pale edges, flags, a painted kerb
function buildInside(add, hang, ground, plain, paint, stone, R, slope, lean, parts) {
  const I = INSIDE, sign = (g, map, clear) => { const m = new THREE.Mesh(g, thin(new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.1, alphaTest: clear ? 0.5 : 0 }))); return m; };
  hang(sign(new THREE.PlaneGeometry(1.45, 1.62), picture(448, 512, (g, w, h) => shield(g, w, h, GATE.badge)), true), 0, 10.08, I.face, Math.PI);
  hang(sign(new THREE.CircleGeometry(0.68, 48), picture(512, 512, (g, w, h) => {
    g.fillStyle = '#4a3322'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b1b10'; g.lineWidth = 16; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 8, 0, 7); g.stroke();
    g.strokeStyle = '#e2bd54'; emblem(g, w / 2, h / 2, w * 0.35); grime(g, w, h, 8);
  })), 0, 8.52, I.face, Math.PI);
  hang(sign(new THREE.PlaneGeometry(8.6, 1.6), picture(1536, 286, (g, w, h) => {
    g.fillStyle = '#3f2116'; g.fillRect(0, 0, w, h); g.textAlign = 'center';
    words(g, GATE.leaving[0], w / 2, h * 0.27, 100, w * 0.9, '#f3bf3f'); words(g, GATE.leaving[1], w / 2, h * 0.73, 100, w * 0.94, '#f3bf3f'); grime(g, w, h, 10);
  })), 0, 6.96, I.face - 0.06, Math.PI);
  if (!BAKED) for (const s of [-1, 1]) add(paint, beam(slope + 0.5, 0.13, 0.05, s * R.half / 2, (R.eave + R.top) / 2 + 0.02, -R.deep - 0.15, 0, 0, -s * lean));

  const red = plain({ color: 0xa81712, roughness: 0.6 }); parts.set(red, []);
  for (let z = I.kerb[0], i = 0; z > I.kerb[1]; z--, i++) for (const s of [-1, 1]) add(i % 2 ? paint : red, beam(0.2, 0.3, 0.98, s * I.edge, 0.02, z));

  const stripes = picture(16, 192, (g, w, h) => { let y = 0; for (const [c, n] of [['#a4182b', 1], ['#ecebe6', 1], ['#28265a', 2], ['#ecebe6', 1], ['#a4182b', 1]]) { g.fillStyle = c; g.fillRect(0, y, w, n * h / 6 + 1); y += n * h / 6; } });
  const pole = plain({ color: 0x7d807c, roughness: 0.6 }); parts.set(pole, []);
  I.flags.forEach(([x, z], i) => {
    const [w, h] = I.cloth, y = ground(x, z), g = new THREE.PlaneGeometry(w, h, 22, 8), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = Math.max(0, p.getX(k) / w + 0.5), v = 0.5 - p.getY(k) / h; p.setXYZ(k, u * w * 0.8, -v * h - 0.42 * u ** 1.4, 0.13 * Math.sin(u * 8 + v * 1.6 + i * 1.7) * Math.min(1, u * 2.5)); } // a light wind from the valley
    g.computeVertexNormals(); const cloth = new THREE.Mesh(g, clearer(new THREE.MeshStandardMaterial({ ...(i === 1 ? { map: stripes } : { color: 0xe0a50e }), roughness: 0.75, side: THREE.DoubleSide })));
    hang(cloth, x + 0.04, y + I.pole - 0.08, z); flags.push(cloth); add(pole, tube(0.04, I.pole, x, y + I.pole / 2, z)); add(stone, tube(0.24, 0.3, x, y + 0.12, z));
  });
}
function setCone(i) { // tips over sideways and comes to rest on the edge of its foot
  const c = cones.list[i];
  dummy.position.set(c.x, 0.2 * c.fall, c.z); dummy.scale.setScalar(1);
  dummy.rotation.set(0, c.fall > 0 ? c.way : c.turn, -1.42 * c.fall);
  dummy.updateMatrix(); cones.mesh.setMatrixAt(i, dummy.matrix); cones.mesh.instanceMatrix.needsUpdate = true;
}

// x and z: where the front wheel is
export function updateGate(dt, t, x, z, speed) {
  root.visible = Math.abs(z - GATE_Z) < SHOWN;
  if (z < GATE_Z - (DAY ? 110 : 30)) return;
  for (let i = 0; i < flags.length; i++) flags[i].rotation.y = 0.35 + 0.16 * Math.sin(t * 0.7 + i * 1.3) + 0.06 * Math.sin(t * 1.9 + i);
  for (let i = 0; i < cones.list.length; i++) {
    const c = cones.list[i];
    if (!c.hit && speed > 0.4 && Math.abs(c.x - x) < CONES.reach && Math.abs(c.z - z) < 0.5) {
      c.hit = true; c.way = c.x > x ? 0.5 : Math.PI - 0.5; c.slide = speed * 0.55;
      play('knock', 0.3, c.x > x ? 0.25 : -0.25, 0.9 + 0.2 * rnd(i, 81), 0.2);
    }
    if (c.hit && (c.fall < 1 || c.slide > 0)) {
      c.fall = Math.min(1, c.fall + dt * 4.5);
      c.x += Math.cos(c.way) * c.slide * dt; c.z -= Math.abs(Math.sin(c.way)) * c.slide * dt;
      c.slide = Math.max(0, c.slide - dt * 6);
      setCone(i);
    }
  }
}
