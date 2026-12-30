// The guardian's shrine, up the steps on the right after the first turns, laid out like the real one: a low wall and a
// hedge along the road, a paved slope with benches under tall trees, a hanging name board, steps with red posts, broad steps
// straight up the middle, and at the top a terrace with a small white shrine under the mountain (peak() in js/config.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOBILE, SHRINE_Z, smooth, hill, DAY } from './config.js';
import { scene, dummy } from './core.js';
import { tex, bole, branchTex, clump } from './assets.js';
import { clearer, thin } from './dread.js';
import { addLamp } from './night.js';
import { place } from './sound.js';
import { picture, rnd, boards, tiles, words, grime } from './paint.js';
import { beam, face, moved } from './gate.js';
import { SHRINE } from './story.js';
import { aged } from './age.js';
import { get } from './sculpted.js';

// ---------- config (metres; x from the road centre, z from SHRINE_Z, + z is towards the rider who is coming) ----------
const GLOOM = DAY ? DAY.shrine : 0.22, CANDLE = 0.14, FADED = DAY ? [0.60, 0.68, 0.76].map(v => v * DAY.shrine) : GLOOM; // FADED: what was made in Blender, a cooler and paler red by day
                        // how much of its colour the place keeps, and how strong the candle light is (a road lamp is 1)
const GLOW = 7.5, DOOR = 5, FLAME = 1.5;    // candle light on the shrine itself and on nothing around it, how bright the inside is, and the size of the flames
const OLD = { // how the years have treated the place (js/age.js)
  wall: { size: 1.1, dirt: 0.85, streaks: 1, moss: 0.65, peel: 0.6, under: [0.2, 0.17, 0.14] }, paint: { size: 0.7, dirt: 0.75, streaks: 0.7, moss: 0.25, peel: 0.55, under: [0.13, 0.105, 0.085] }, wood: { size: 0.8, dirt: 0.75, streaks: 0.9, moss: 0.35, peel: 0.65, under: [0.15, 0.125, 0.1] },
  gilt: { size: 0.5, dirt: 0.85, streaks: 0.7, moss: 0.2, peel: 0.5, under: [0.12, 0.05, 0.035] }, roof: { size: 1.6, dirt: 0.85, streaks: 0.7, moss: 0.85 }, stone: { size: 1.3, dirt: 0.85, streaks: 0.9, moss: 0.8 }, iron: { size: 0.4, dirt: 0.5, streaks: 0.5, rust: 0.95 }, plain: { size: 0.7, dirt: 0.8, streaks: 0.8, moss: 0.5 },
};
const TOP = 3.0, FAR = -18;               // height of the terrace, and where the place ends
const WALL_X = 7.4, EDGE_X = 13.4;        // the wall by the road, and the front of the terrace
const STEPS = { x: 7.0, z: 12.1, turn: -0.8, n: 15, deep: 0.6, wide: 3 }; // the foot of the railed steps; they climb away from the rider
const MIDDLE = { z: -1.4, wide: 2.6, flights: [[6.0, 0, 7.5, 0.85, 5], [8.9, 0.85, 9.95, 1.5, 3], [11.1, 1.5, 12.15, 2.1, 3], [12.4, 2.1, 13.7, TOP, 5]] }; // the steps straight up to the shrine: from x, height, to x, height, how many
const HOUSE = { x: 19.2, z: -4.2, turn: -1.15 };
const SIGN = { x: 9.6, z: -7.4, turn: -0.7, w: 4.4, h: 1.25 };
const BULBS = { at: [-1.15, 1.15], up: 0.86, out: 0.5, glow: 14, color: [1.0, 0.62, 0.27] }; // two old bulbs over the name board: metres from its middle, above it and in front of it, and how brightly they light it
const TREES = [[8.6, -13, 0.24], [11.4, -10.5, 0.3], [8.7, 3.4, 0.2], [14.6, -11, 0.3], [14.8, -15, 0.34], [21.8, 3.2, 0.36]]; // x, z, thickness

const [HOLY, YARD] = await Promise.all([get('house'), get('yard')]); // from Blender (design/blender/holy.py): the house with its altars, and what stands in the yard, each on its own middle
const CANDLES = [[-2.9, 1.2, 4.6], [-2.45, 1.26, 4.72], [2.2, 1.2, 4.6]]; // in the shrine's own space: two on one altar, one on the other
const group = new THREE.Group(), flames = { mesh: null, at: [] };
const flicker = { value: 1 }, signLit = { value: 1 };
const candlelit = m => { // the same material, but lit by the candles before the door, brighter the nearer
  const c = m.userData.old ? aged(clearer(m.clone()), m.userData.old) : clearer(m.clone()), before = c.onBeforeCompile, spots = [...CANDLES.map(p => [p[0], p[1] + 0.15, p[2], 0.7]), [0, 1.3, 3.6, 1]];
  c.onBeforeCompile = s => {
    before(s); s.uniforms.uFlicker = flicker;
    s.vertexShader = 'varying vec3 vSpot, vSide;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position; vSide = normal;');
    s.fragmentShader = 'varying vec3 vSpot, vSide; uniform float uFlicker;\nfloat candle(vec3 p, float k){ vec3 d = p - vSpot; float l = length(d); return k * (0.12 + 0.88 * max(0.0, dot(normalize(vSide), d / l))) / (1.0 + 0.7 * l * l + 0.12 * l * l * l * l); }\n'
      + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.36, 0.085) * uFlicker * ' + GLOW.toFixed(2) + ' * (' + spots.map(p => `candle(vec3(${p.slice(0, 3).map(v => v.toFixed(2))}), ${p[3].toFixed(2)})`).join(' + ') + ');');
  };
  c.customProgramCacheKey = () => 'candlelit'; return c;
};
const slope = x => 0.85 + 0.65 * smooth(9, 9.9, x) + 0.6 * smooth(11.2, 12.1, x); // height of the paving: broad treads, each a little higher

export function buildShrine() {
  group.position.set(0, 0, SHRINE_Z); group.visible = false;
  const std = o => { const m = clearer(new THREE.MeshStandardMaterial(o)); m.color.multiplyScalar(GLOOM); m.emissive.multiplyScalar(GLOOM); return m; };
  const old = (o, how) => { const m = std(o), h = { ...how, shade: GLOOM * 1.6, under: (how.under || [0.2, 0.18, 0.15]).map(v => v * GLOOM * 1.3) }; m.userData.old = h; return aged(m, h); };
  const pic = (w, h, draw, repeat) => { const t = picture(w, h, draw); t.repeat.set(...repeat); return t; };
  // crazy paving: every pixel belongs to its nearest stone, with moss in the joints; it repeats without a seam
  const paving = pic(256, 256, (g, w, h) => {
    const im = g.createImageData(w, h), n = 7;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w * n, v = y / h * n, cx = Math.floor(u), cy = Math.floor(v); let a = 9, b = 9, id = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = (cx + i + n) % n + (cy + j + n) % n * n, d = Math.hypot(cx + i + 0.1 + 0.8 * rnd(k, 1) - u, cy + j + 0.1 + 0.8 * rnd(k, 2) - v); if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d; }
      const joint = Math.min(1, (b - a) * 7), s = (0.6 + 0.5 * rnd(id, 3)) * (0.9 + 0.2 * rnd(x + y * w, 5)), q = (y * w + x) * 4;
      im.data[q] = 34 * (1 - joint) + 92 * s * joint; im.data[q + 1] = 42 * (1 - joint) + 97 * s * joint; im.data[q + 2] = 20 * (1 - joint) + 96 * s * joint; im.data[q + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, [0.26, 0.26]);
  const stained = base => (g, w, h) => { g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${rnd(i, 1) > 0.5 ? '20,14,8' : '190,150,90'},${0.03 + 0.09 * rnd(i, 2)})`; g.fillRect(rnd(i, 3) * w, rnd(i, 4) * h, 20 + 90 * rnd(i, 5), 2 + 12 * rnd(i, 6)); } grime(g, w, h, 26); };
  const paved = std({ map: paving, roughness: 0.42, side: THREE.DoubleSide }), ochre = old({ map: pic(256, 128, stained([134, 78, 44]), [0.25, 1]), roughness: 0.6 }, OLD.wall), stone = old({ map: pic(256, 128, stained([112, 104, 88]), [0.4, 0.5]), roughness: 0.7 }, OLD.stone);
  const white = old({ map: pic(256, 256, stained([196, 190, 174]), [0.3, 0.34]), roughness: 0.6, side: THREE.DoubleSide }, OLD.wall), red = old({ color: 0x8a2a1c, roughness: 0.5 }, OLD.paint), wood = old({ map: pic(128, 512, boards(1, [96, 26, 18], false), [2.4, 0.4]), roughness: 0.95, side: THREE.DoubleSide }, OLD.wood);
  const roof = old({ map: pic(512, 512, tiles(false), [0.75, 0.75]), roughness: 0.6, side: THREE.DoubleSide }, OLD.roof), gold = old({ color: 0xa87a2c, roughness: 0.5, metalness: 0.3, emissive: 0x0c0701 }, OLD.gilt), steel = old({ color: 0x8c8f8d, roughness: 0.5, metalness: 0.3 }, OLD.iron);
  const dark = old({ color: 0x1b1512, roughness: 0.75 }, { ...OLD.plain, moss: 0.12 }), grey = old({ color: 0x77766f, roughness: 0.85 }, OLD.plain), bark = clearer(new THREE.MeshStandardMaterial({ map: tex.bark, normalMap: tex.bark_n, roughness: 0.85, color: 0xb4b0a4 }));
  const site = new Map(), house = new Map();
  const into = set => (m, ...g) => { if (!set.has(m)) set.set(m, []); set.get(m).push(...g.map(v => (v === HOLY?.geo ? v : v.index ? v.toNonIndexed() : v))); };
  const add = into(site), put = into(house); // put: in the shrine's own space, + z its front
  const UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion();
  const rod = (a, b, r) => { A.set(...a); B.set(...b).sub(A); const len = B.length(); return new THREE.CylinderGeometry(r, r, len, 7).translate(0, len / 2, 0).applyQuaternion(Q.setFromUnitVectors(UP, B.normalize())).translate(A.x, A.y, A.z); };
  const tube = (pts, r0, r1, n = 14) => { // a curved horn, thinning to a point
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, 7), p = g.attributes.position, o = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); for (let j = 0; j <= 7; j++) { const k = i * 8 + j; v.fromBufferAttribute(p, k).sub(o).multiplyScalar(r0 + (r1 - r0) * i / n).add(o); p.setXYZ(k, v.x, v.y, v.z); } }
    g.computeVertexNormals(); return g;
  };
  const ball = (x, y, z, r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z);

  // the paved slope; its near edge runs along the steps. Long things are cut into short ones, because the road bends them
  const near = x => STEPS.z - 1.1 - (x - STEPS.x + 0.8) * 0.97, NX = 26, NZ = 30, pos = [], uv = [], idx = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = WALL_X + (EDGE_X + 0.1 - WALL_X) * i / NX, z = near(x) + (FAR - near(x)) * j / NZ;
    pos.push(x, slope(x) + 0.09 * Math.sin(x * 2.3 + z * 0.9) * Math.sin(z * 0.7) - (i ? 0 : 0.05), z); uv.push(x, z);
    if (i < NX && j < NZ) { const k = j * (NX + 1) + i; idx.push(k, k + 1, k + NX + 2, k, k + NX + 2, k + NX + 1); }
  }
  const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sheet.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sheet.setIndex(idx); sheet.computeVertexNormals();
  add(paved, sheet);
  const skin = YARD?.material(FADED, clearer), set = (name, list) => { const o = new THREE.InstancedMesh(YARD.parts[name], skin, list.length); list.forEach(([x, y, z, turn = 0], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, turn, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); }); group.add(o); return o; };
  if (YARD) {
    const wall = [], front = []; for (let z = 10.4, i = 0; z > FAR; z -= 2, i++) wall.push([WALL_X - 0.1, 0, z - 1, i % 2 * Math.PI]); set('wall', wall);
    for (let z = 7.4, i = 0; z > FAR; z -= 2, i++) front.push([EDGE_X + 0.2, TOP / 2 - 0.2, z - 1, i % 2 * Math.PI]); for (let x = 14.4, i = 0; x < 24; x += 2, i++) front.push([x + 1, TOP / 2 - 0.2, 7.9, Math.PI * (0.5 + i % 2)]); set('front', front);
  } else {
  for (let z = 10.4; z > FAR; z -= 2) { add(ochre, beam(0.28, 1.5, 2.02, WALL_X - 0.1, 0, z - 1)); add(stone, beam(0.36, 0.07, 2.02, WALL_X - 0.1, 0.78, z - 1)); }
  for (let z = 7.4; z > FAR; z -= 2) add(stone, beam(0.4, TOP + 0.6, 2.02, EDGE_X + 0.2, TOP / 2 - 0.2, z - 1)); // front of the terrace
  for (let x = 14.4; x < 24; x += 2) add(stone, beam(2.02, TOP + 0.6, 0.4, x + 1, TOP / 2 - 0.2, 7.9)); // its near end
  }
  for (let z = 7.9; z > FAR; z -= 2) add(paved, beam(12, 0.1, 2.02, EDGE_X + 6, TOP + 0.02, z - 1));

  // the steps
  const ax = Math.sin(-STEPS.turn), az = -Math.cos(STEPS.turn), rise = TOP / STEPS.n, onSteps = (k, side) => [STEPS.x + ax * STEPS.deep * k - az * side, rise * k, STEPS.z + az * STEPS.deep * k + ax * side];
  const treads = [], rails = [];
  for (let i = 0; i < STEPS.n; i++) {
    const [x, , z] = onSteps(i + 0.5, 0), y = rise * (i + 1); if (YARD) { treads.push([x, y, z, STEPS.turn + Math.PI]); add(stone, beam(STEPS.wide - 0.06, y, STEPS.deep + 0.02, x, y / 2 - 0.5, z, 0, STEPS.turn)); continue; }
    add(stone, beam(STEPS.wide, y + 0.5, STEPS.deep + 0.02, x, y / 2 - 0.25, z, 0, STEPS.turn), beam(STEPS.wide + 0.04, 0.06, STEPS.deep + 0.08, x - ax * 0.03, y - 0.02, z - az * 0.03, 0, STEPS.turn));
  }
  for (const s of [-1, 1]) {
    let prev = null;
    for (let k = 0; k <= STEPS.n; k += STEPS.n / 4) {
      const [x, y, z] = onSteps(k, s * (STEPS.wide / 2 + 0.05));
      if (YARD) rails.push([x, y, z, STEPS.turn]); else add(red, beam(0.2, 1.5, 0.2, x, y + 0.35, z, 0, STEPS.turn)); if (!YARD) add(stone, beam(0.26, 0.07, 0.26, x, y + 1.12, z, 0, STEPS.turn));
      if (prev) {
        for (const h of [0.9, 0.62, 0.34]) add(steel, rod([prev[0], prev[1] + h, prev[2]], [x, y + h, z], h > 0.8 ? 0.032 : 0.018));
        for (let i = 1; i < 6; i++) { const u = i / 6, p = [0, 1, 2].map(c => prev[c] + ([x, y, z][c] - prev[c]) * u); add(steel, rod([p[0], p[1] + 0.34, p[2]], [p[0], p[1] + 0.9, p[2]], 0.012)); }
      }
      prev = [x, y, z];
    }
  }

  if (YARD) { set('step', treads); set('post', rails); }

  // the broad steps straight up to the shrine
  for (const [x0, y0, x1, y1, n] of MIDDLE.flights) for (let i = 0; i < n; i++) {
    const deep = (x1 - x0) / n, y = y0 + (y1 - y0) * (i + 1) / n, x = x0 + deep * (i + 0.5);
    add(paved, beam(deep + 0.02, 0.9, MIDDLE.wide, x, y - 0.45, MIDDLE.z)); add(stone, beam(0.09, 0.07, MIDDLE.wide + 0.02, x - deep / 2, y - 0.02, MIDDLE.z));
  }
  for (const s of [-1, 1]) { add(ochre, beam(1.7, 1.5, 0.26, 6.65, 0.2, MIDDLE.z + s * (MIDDLE.wide / 2 + 0.13))); add(stone, beam(1.76, 0.07, 0.34, 6.65, 0.98, MIDDLE.z + s * (MIDDLE.wide / 2 + 0.13))); }

  // the hanging name board
  const sx = Math.cos(SIGN.turn), sz = -Math.sin(SIGN.turn), sy = slope(SIGN.x), half = SIGN.w / 2 + 0.45, fx = Math.sin(SIGN.turn), fz = Math.cos(SIGN.turn);
  if (YARD) set('mast', [-1, 1].map(s => [SIGN.x + s * half * sx, sy, SIGN.z + s * half * sz])); else for (const s of [-1, 1]) add(dark, new THREE.CylinderGeometry(0.15, 0.18, 4.0, 10).translate(SIGN.x + s * half * sx, sy + 1.5, SIGN.z + s * half * sz));
  const barY = sy + 3.15, end = s => [SIGN.x + s * (half + 0.45) * sx, barY, SIGN.z + s * (half + 0.45) * sz];
  if (YARD) { set('bar', [[SIGN.x, barY, SIGN.z, SIGN.turn]]); set('board', [[SIGN.x, barY - 0.35 - SIGN.h / 2, SIGN.z, SIGN.turn]]); } else add(dark, rod(end(-1), end(1), 0.065)); if (!YARD) for (const s of [-1, 1]) add(gold, ball(...end(s), 0.11, 1, 0.8, 1));
  for (const s of [-1, 1]) add(steel, rod([SIGN.x + s * 1.5 * sx, barY, SIGN.z + s * 1.5 * sz], [SIGN.x + s * 1.5 * sx, barY - 0.4, SIGN.z + s * 1.5 * sz], 0.015));
  if (!YARD) add(wood, beam(SIGN.w, SIGN.h, 0.08, SIGN.x, barY - 0.35 - SIGN.h / 2, SIGN.z, 0, SIGN.turn));
  const plate = (w, h, text, size) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), aged(thin(new THREE.MeshStandardMaterial({ color: 0x565656, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.03, map: picture(1024, Math.round(1024 * h / w), (g, W, H) => { boards(1, [92, 24, 18], false)(g, W, H); g.textAlign = 'center'; words(g, text, W / 2, H * 0.52, size, W * 0.9, '#d9a840'); grime(g, W, H, 18); }) })), { ...OLD.wood, size: 0.5, dirt: 0.6, moss: 0.15, peel: 0.2, shade: 0.12, under: [0.016, 0.012, 0.009] })); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 0.02; return m; };
  const name = plate(SIGN.w - 0.06, SIGN.h - 0.06, SHRINE.sign, 164); name.position.set(SIGN.x + fx * 0.05, barY - 0.35 - SIGN.h / 2, SIGN.z + fz * 0.05); name.rotation.y = SIGN.turn; group.add(name);
  { // the bulbs, each under a tin shade at the end of a bent pipe; they light the board and nothing else
    const m = name.material, before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, q) => { before.call(m, s, q); s.uniforms.uSignLit = signLit; s.fragmentShader = s.fragmentShader.replace('varying vec3 vOld, vOldN;', 'varying vec3 vOld, vOldN; uniform float uSignLit;\nfloat bulb(float x){ vec3 d = vec3(x, ' + BULBS.up.toFixed(2) + ', ' + BULBS.out.toFixed(2) + ') - vOld; float l = dot(d, d); return (0.35 + 0.65 * d.z / sqrt(l)) / (0.35 + l); }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 paint = texture2D(map, vMapUv).rgb; float gilt = smoothstep(0.06, 0.26, paint.g); totalEmissiveRadiance += mix(diffuseColor.rgb * 0.3, paint * 0.16 + diffuseColor.rgb * 0.6, gilt) * vec3(' + BULBS.color.map(v => v.toFixed(2)).join(', ') + ') * uSignLit * ' + BULBS.glow.toFixed(2) + ' * (' + BULBS.at.map(x => 'bulb(' + x.toFixed(2) + ')').join(' + ') + ');'); };
    m.customProgramCacheKey = () => key + 'lit';
    const midY = barY - 0.35 - SIGN.h / 2, spot = (x, y, z) => [SIGN.x + x * sx + z * fx, midY + y, SIGN.z + x * sz + z * fz], glass = [];
    for (const x of BULBS.at) {
      add(steel, rod(spot(x, BULBS.up + 0.13, 0), spot(x, BULBS.up + 0.24, BULBS.out * 0.6), 0.016), rod(spot(x, BULBS.up + 0.24, BULBS.out * 0.6), spot(x, BULBS.up + 0.14, BULBS.out), 0.016));
      const p = spot(x, BULBS.up, BULBS.out); add(dark, new THREE.CylinderGeometry(0.03, 0.17, 0.12, 14, 1, true).translate(p[0], p[1] + 0.08, p[2])); glass.push(new THREE.SphereGeometry(0.045, 10, 8).translate(...p));
    }
    group.add(new THREE.Mesh(mergeGeometries(glass), thin(new THREE.MeshBasicMaterial({ color: new THREE.Color(...BULBS.color).multiplyScalar(2.2) }))));
  }

  // benches, boulders by the steps, pebbles behind the wall
  const benches = [[9.6, 4.2, 0.2], [10.9, 0.4, -0.3], [9.6, -12, 0.1]]; if (YARD) set('bench', benches.map(([x, z, a]) => [x, slope(x), z, a])); else for (const [x, z, a] of benches) { const y = slope(x); add(grey, beam(0.5, 0.1, 1.5, x, y + 0.46, z, 0, a), beam(0.4, 0.5, 0.14, x + Math.sin(a) * 0.5, y + 0.2, z + 0.5 * Math.cos(a), 0, a), beam(0.4, 0.5, 0.14, x - Math.sin(a) * 0.5, y + 0.2, z - 0.5 * Math.cos(a), 0, a)); }
  const pebbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 1), grey, MOBILE ? 90 : 170);
  for (let i = 0; i < pebbles.count; i++) {
    const bank = i % 3 === 0, k = rnd(i, 41) * STEPS.n, p = bank ? onSteps(k, STEPS.wide / 2 + 0.3 + 0.9 * rnd(i, 42)) : [WALL_X + 0.25 + 0.5 * rnd(i, 43), 0.78, 10 - 28 * rnd(i, 44)];
    dummy.position.set(p[0], bank ? Math.max(0.05, p[1] - 0.35 - 0.3 * rnd(i, 45)) : p[1], p[2]); dummy.rotation.set(rnd(i, 46) * 3, rnd(i, 47) * 3, 0); const s = bank ? 1.6 + 2.2 * rnd(i, 48) : 0.6 + 0.8 * rnd(i, 48); dummy.scale.set(s, s * 0.7, s * 1.1); dummy.updateMatrix(); pebbles.setMatrixAt(i, dummy.matrix);
  }
  group.add(pebbles);

  // the shrine: white walls with chequered corner stones, a long tiled roof, and two steep gables one inside the other
  if (HOLY) put(HOLY.material(FADED), HOLY.geo); else {
  const barge = (half, eave, rise, z, h) => { for (const s of [-1, 1]) { const len = Math.hypot(half, rise) + 0.12, a = -s * Math.atan2(rise, half); put(gold, beam(len, h, 0.12, s * half / 2, eave + rise / 2, z, 0, 0, a)); put(red, beam(len, 0.07, 0.16, s * half / 2, eave + rise / 2 + h * 0.62, z, 0, 0, a)); } };
  const gable = (half, eave, rise, front, back, wall) => {
    for (const s of [-1, 1]) put(roof, face([s * half, eave, front], [s * half, eave, back], [0, eave + rise, back], [0, eave + rise, front]));
    put(white, face([-half * 0.9, eave - 0.05, wall], [half * 0.9, eave - 0.05, wall], [0, eave + rise * 0.88, wall], [0, eave + rise * 0.88, wall]));
    barge(half, eave, rise, front, 0.26);
  };
  put(stone, beam(7.6, 0.5, 6.4, 0, 0.05, 0.1), beam(3.6, 0.2, 0.5, 0, 0.05, 3.5));
  put(white, beam(6.2, 2.7, 0.14, 0, 1.5, -2.4), beam(0.14, 2.7, 3.6, -3.1, 1.5, -0.6), beam(0.14, 2.7, 3.6, 3.1, 1.5, -0.6), beam(6.2, 2.7, 0.14, 0, 1.5, 1.2));
  for (const x of [-3.1, 3.1]) put(white, face([x, 2.8, -2.4], [x, 2.8, 1.2], [x, 4.3, -0.6], [x, 4.3, -0.6]));
  put(roof, face([-3.8, 2.65, 1.75], [3.8, 2.65, 1.75], [3.8, 4.55, -0.6], [-3.8, 4.55, -0.6]), face([3.8, 2.65, -2.95], [-3.8, 2.65, -2.95], [-3.8, 4.55, -0.6], [3.8, 4.55, -0.6]));
  put(red, rod([-3.85, 4.58, -0.6], [3.85, 4.58, -0.6], 0.09)); for (const x of [-3.8, 3.8]) put(gold, rod([x, 2.65, 1.75], [x, 4.6, -0.6], 0.07), rod([x, 2.65, -2.95], [x, 4.6, -0.6], 0.07));
  for (const x of [-1.8, 1.8]) for (let i = 0; i < 9; i++) put(i % 2 ? dark : white, beam(i % 2 ? 0.5 : 0.56, 0.3, i % 2 ? 0.5 : 0.56, x, 0.42 + i * 0.3, 2.35)); // corner stones
  put(white, beam(0.6, 2.7, 0.14, -1.25, 1.5, 2.4), beam(0.6, 2.7, 0.14, 1.25, 1.5, 2.4), beam(2.0, 0.5, 0.14, 0, 2.65, 2.4), beam(0.12, 2.7, 1.2, -1.9, 1.5, 1.8), beam(0.12, 2.7, 1.2, 1.9, 1.5, 1.8));
  for (const x of [-0.98, 0.98]) put(grey, beam(0.12, 2.2, 0.2, x, 1.3, 2.44)); put(grey, beam(2.08, 0.12, 0.2, 0, 2.4, 2.44));
  gable(2.45, 2.95, 2.75, 2.95, -0.6, 2.4); gable(1.7, 2.85, 1.75, 3.35, 2.4, 2.5);
  }
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 2.2), thin(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.12, 0.1).multiplyScalar(DOOR), map: picture(96, 144, (g, w, h) => { // somebody sits in there, or it is only the statue
    const l = g.createRadialGradient(w / 2, h * 0.8, 3, w / 2, h * 0.7, h * 0.62); l.addColorStop(0, '#8a2a0c'); l.addColorStop(0.4, '#3a0c05'); l.addColorStop(1, '#040202'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.fillStyle = '#020101'; g.beginPath(); g.arc(w / 2, h * 0.48, 9, 0, 7); g.fill(); g.beginPath(); g.moveTo(w / 2, h * 0.3); g.lineTo(w / 2 - 6, h * 0.45); g.lineTo(w / 2 + 6, h * 0.45); g.fill(); g.beginPath(); g.ellipse(w / 2, h * 0.72, 21, 27, 0, 0, 7); g.fill(); g.fillRect(w * 0.18, h * 0.84, w * 0.64, h * 0.16);
  }) }))); inside.position.set(0, 1.28, 2.38);
  const over = plate(1.9, 0.42, SHRINE.name, 118); over.position.set(0, 2.7, 2.6);

  // altars in front, with cloth, offerings and garlands
  if (!HOLY) for (const [x, z, w] of [[-2.3, 4.5, 2.2], [2.3, 4.5, 2.2]]) {
    put(grey, beam(w, 0.1, 0.8, x, 0.95, z), beam(0.14, 0.9, 0.7, x - w * 0.4, 0.45, z), beam(0.14, 0.9, 0.7, x + w * 0.4, 0.45, z)); put(red, beam(w * 0.98, 0.42, 0.03, x, 0.8, z + 0.41), beam(w * 0.98, 0.02, 0.8, x, 1.01, z));
    for (let i = 0; i < 4; i++) put(i % 2 ? gold : grey, ball(x + (i - 1.5) * w * 0.22, 1.12, z - 0.12, 0.11, 1, 0.75, 1));
  }
  if (!HOLY) put(grey, new THREE.CylinderGeometry(0.3, 0.22, 0.6, 18).translate(0, 0.35, 4.6)); for (let i = 0; i < 11 && !HOLY; i++) put(red, beam(0.012, 0.45, 0.012, (rnd(i, 1) - 0.5) * 0.34, 0.82, 4.6 + (rnd(i, 2) - 0.5) * 0.34, (rnd(i, 3) - 0.5) * 0.4, 0, (rnd(i, 4) - 0.5) * 0.4));
  const beads = [], hangs = (a, b, drop) => { for (let i = 0; i <= 22; i++) { const k = i / 22; beads.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - drop * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]); } };
  for (const s of [-1, 1]) { hangs([s * 1.6, 2.45, 2.68], [0, 2.45, 2.68], 0.2); hangs([s * 1.3, 0.96, 4.94], [s * 3.3, 0.96, 4.94], 0.22); }
  const garland = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 1), std({ color: 0xc8700c, roughness: 0.8, emissive: 0x1c0c00 }), beads.length);
  dummy.rotation.set(0, 0, 0); beads.forEach((p, i) => { dummy.position.set(...p); dummy.scale.setScalar(0.8 + 0.4 * rnd(i, 8)); dummy.updateMatrix(); garland.setMatrixAt(i, dummy.matrix); });

  // the gilded elephant at the head of the steps
  if (YARD) set('elephant', [[16.0, TOP, 6.2, -0.75]]); else {
  const e = [ball(0, 0.72, 0, 0.36, 0.82, 0.9, 1.25), ball(0, 0.95, 0.48, 0.24, 0.9, 1.05, 0.95), tube([[0, 0.9, 0.66], [0, 0.62, 0.84], [0, 0.3, 0.82], [0, 0.2, 0.94]], 0.1, 0.045)];
  for (const x of [-0.17, 0.17]) { for (const z of [-0.26, 0.26]) e.push(new THREE.CylinderGeometry(0.095, 0.11, 0.6, 10).translate(x, 0.3, z)); e.push(ball(x * 1.55, 0.95, 0.38, 0.2, 0.22, 1.1, 0.85), tube([[x * 0.6, 0.78, 0.68], [x * 0.75, 0.66, 0.88], [x * 0.7, 0.72, 1.02]], 0.03, 0.008)); }
  const bronze = old({ color: 0x7d6230, roughness: 0.62, metalness: 0.25 }, OLD.gilt);
  for (const g of e) add(bronze, moved(g.scale(1.6, 1.6, 1.6), 16.0, TOP + 0.45, 6.2, 0, -0.75)); add(stone, beam(1.3, 0.5, 2.2, 16.0, TOP + 0.22, 6.2, 0, -0.75));
  }

  // tall pale trees all through it, one of them tied with cloth, and a hedge behind the wall
  const leaves = [], trunks = TREES.map(([x, z, r], i) => {
    const h = 13 + 5 * rnd(i, 51), y = x > EDGE_X && z < 8 ? TOP : z > 9 ? hill(x, SHRINE_Z + z) : slope(x);
    for (let j = 0; j < 4; j++) { const a = j * 2.2 + i, s = 1.5 + rnd(j, i) * 0.9; leaves.push(clump(MOBILE ? 4 : 6, 1.5).scale(s, s * 0.7, s).translate(x + Math.cos(a) * 1.7, y + h * (0.68 + 0.1 * j), z + Math.sin(a) * 1.7)); }
    return bole(h, r, r * 0.5, 11, 9, 4).rotateY(i * 1.7).rotateZ(0.05 * (rnd(i, 52) - 0.5) * 2).translate(x, y, z);
  });
  group.add(new THREE.Mesh(mergeGeometries(trunks), bark));
  [[1.5, 0x8a1810], [1.68, 0xb98a1c], [1.86, 0xb9b6ac]].forEach(([y, c]) => { const [x, z, r] = TREES[3], t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.13, 0.07, 8, 28).rotateX(Math.PI / 2).translate(x, TOP + y, z), std({ color: c, roughness: 0.75 })); group.add(t); });
  for (let z = 9.6; z > FAR; z -= 1.25) { const s = 0.5 + 0.22 * rnd(z, 61); leaves.push(clump(MOBILE ? 4 : 6, 1.1).scale(s, s * 0.8, s * 1.3).translate(WALL_X + 0.5, 0.95, z)); }
  for (let i = 0; i < 5; i++) leaves.push(clump(4, 1).scale(0.42, 0.3, 0.42).translate(SIGN.x + (i - 2) * 0.8 * sx, barY - 0.3, SIGN.z + (i - 2) * 0.8 * sz)); // ferns along the top of the board
  group.add(new THREE.Mesh(mergeGeometries(leaves), new THREE.MeshLambertMaterial({ map: branchTex, color: 0x6f8752, alphaTest: 0.36, side: THREE.DoubleSide })));

  // candles
  for (const c of CANDLES) { const s = Math.sin(HOUSE.turn), k = Math.cos(HOUSE.turn); flames.at.push([HOUSE.x + c[0] * k + c[2] * s, TOP + c[1], HOUSE.z - c[0] * s + c[2] * k]); }
  const n = flames.at.length, wax = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.028, 0.2, 8).translate(0, -0.1, 0), std({ color: 0xc9b98a, emissive: 0x3a2208 }), n);
  flames.at.forEach((p, i) => { dummy.position.set(...p); dummy.scale.setScalar(1); dummy.updateMatrix(); wax.setMatrixAt(i, dummy.matrix); });
  flames.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 8, 8).scale(1, 2.4, 1).translate(0, 0.06, 0), thin(new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.4, 0.36) })), n);
  group.add(wax, flames.mesh);

  const home = new THREE.Group(); home.position.set(HOUSE.x, TOP, HOUSE.z); home.rotation.y = HOUSE.turn; home.add(inside, over, garland); group.add(home);
  for (const [set, to] of [[site, group], [house, home]]) for (const [m, list] of set) to.add(new THREE.Mesh(list[0] === HOLY?.geo ? list[0] : mergeGeometries(list), to === home ? candlelit(m) : m));
  group.traverse(o => { o.frustumCulled = false; }); // the road moves it somewhere else
  scene.add(group);
  addLamp(Object.assign(new THREE.Vector3(14.6, TOP + 1.7, SHRINE_Z - 2.1), { strength: CANDLE })); // candle glow, by way of the road lamps in js/night.js
}

export function updateShrine(dt, t, z) {
  const d = z - SHRINE_Z, on = d > -22 && d < (DAY ? 232 : 130);
  group.visible = on;
  place.shrine = smooth(110, 30, d) * smooth(-30, 8, d); // how loud the far-off music is
  place.glance = smooth(62, 34, d) * smooth(-3, 9, d); // long enough to read the name board
  if (!on) return;
  flicker.value = 0.9 + 0.07 * Math.sin(t * 2.1) + 0.05 * Math.sin(t * 5.1 + 1); // slow and slight, like a flame in still air
  signLit.value = 0.93 + 0.05 * Math.sin(t * 1.3) + 0.04 * Math.sin(t * 3.7 + 2); // weak current
  for (let i = 0; i < flames.at.length; i++) {
    const p = flames.at[i]; dummy.position.set(p[0], p[1], p[2]); dummy.rotation.set(0.12 * Math.sin(t * 2.3 + i), 0, 0.14 * Math.sin(t * 1.9 + i * 1.7)); dummy.scale.setScalar(FLAME * (0.85 + 0.2 * Math.sin(t * 5.1 + i * 2.3))); dummy.updateMatrix(); flames.mesh.setMatrixAt(i, dummy.matrix);
  }
  flames.mesh.instanceMatrix.needsUpdate = true;
}
