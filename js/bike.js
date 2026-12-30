// The bicycle: a mountain bike seen from the saddle, input, pedalling and speed.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DAY, PARAMS, MAX_SPEED, EASY, PEDAL_ACCEL, COAST_DRAG, BRAKE, WHEEL_R, view } from './config.js';
import { camera, body, dummy } from './core.js';
import { makeHand } from './hand.js';
import { form, picture } from './rider-baked.js';

// ---------- config (metres, measured from the middle of the handlebar) ----------
const SEAT = { y: -0.5, z: -0.6 };        // the handlebar, measured from the eyes
const TILT = 0.165;                       // the whole bicycle is leaned up into view, as a wide helmet camera would show it
const HUB = { y: -0.6, z: -0.5 };         // front axle
const STEER_TOP = [0, -0.012, 0.05];      // top of the steering tube, just behind the bar
const WORDS = DAY ? 'DAY BIKE' : 'NIGHT BIKE';

// As Blender made them (`design/blender/cockpit.py`): stem, caps, crown, lamp, bell and frame; grip, brake and hoses of the right side (the left is its mirror image); the hand and the sleeve. ?bar=old: the ones drawn in code. The printed bar, the wheel and the lower fork are drawn here either way.
const TONE = DAY ? { bars: 1, hand: 1, sleeve: 1.1 } : { bars: 1, hand: 1, sleeve: 1.5 };
const baked = PARAMS.get('bar') === 'old' ? null : Object.fromEntries(await Promise.all(['bars', 'hand', 'sleeve'].map(async n => { const [f, map, normalMap, m] = await Promise.all([form(n), picture(n + '-c', true), picture(n + '-n'), picture(n + '-m')]), mat = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: m, aoMap: m, metalnessMap: m, roughness: 1, metalness: 1 }); mat.color.setScalar(TONE[n]); mat.userData.baked = true; return [n, { parts: f.parts, mat }]; })));

// ---------- cockpit (attached to camera) ----------
export const cockpit = new THREE.Group();
body.add(cockpit);
cockpit.rotation.x = TILT;
export const handle = new THREE.Group(), gloves = []; // gloves: the two hands, which let go when the rider falls
handle.position.set(0, SEAT.y, SEAT.z);
cockpit.add(handle);
const wheel = new THREE.Group();
{
  // js/night.js gives each of these its finish by name
  const phong = (name, color, extra) => new THREE.MeshPhongMaterial({ name, color, ...extra });
  const black = phong('alloy', 0x1b1c1f), metal = phong('steel', 0x8b9097), red = phong('lacquer', 0x9c140d), blue = phong('anodised', 0x1b5f9e), rubber = phong('rubber', 0x1a1a1b), plastic = phong('plastic', 0x101113), ring = phong('anodised', 0xa8160e);
  const glove = phong('glove', 0xffffff, { vertexColors: true }), sleeve = phong('sleeve', 0xffffff, { vertexColors: true, side: THREE.DoubleSide });
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), quat = new THREE.Quaternion(), way = V(0, 0, 0);
  // parts are gathered by group and material, then joined, so the whole bicycle is only a few draws
  let skip = false; const heap = new Map(), put = (parent, geo, mat) => { // skip: Blender has made this part
    if (skip) return;
    const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv');
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) { g.computeVertexNormals(); break; } // a turned edge that doubles back has none, and would black out the bloom
    if (!heap.has(parent)) heap.set(parent, new Map());
    const m = heap.get(parent); if (!m.has(mat)) m.set(mat, []);
    m.get(mat).push(g);
  };
  const along = (g, a, b) => g.applyQuaternion(quat.setFromUnitVectors(UP, way.copy(b).sub(a).normalize())).translate(a.x, a.y, a.z); // stands a shape on a, pointing at b
  const rod = (parent, mat, a, b, r0, r1 = r0, seg = 18) => { const L = a.distanceTo(b); put(parent, along(new THREE.CylinderGeometry(r1, r0, L, seg).translate(0, L / 2, 0), a, b), mat); };
  const turned = (parent, mat, a, b, prof, seg = 24) => put(parent, along(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), seg), a, b), mat);
  const box = (parent, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => put(parent, new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), mat);
  const cable = (parent, mat, pts, r, n = 40) => put(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 8), mat);
  const top = V(...STEER_TOP), axle = V(0, HUB.y, HUB.z), down = axle.clone().sub(top).normalize(), on = (k, x = 0) => top.clone().addScaledVector(down, k).setX(x);

  // ----- handlebar: wide, rising and swept back, with the name printed along it -----
  const FACING = 14, print = document.createElement('canvas'); print.width = 2048; print.height = 128;
  {
    const g = print.getContext('2d');
    g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, 2048, 128);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const y of baked ? [FACING] : [16, 48, 80, 112]) { // on the side that faces the rider
      g.fillStyle = '#c9ccd0'; g.font = 'italic 800 27px system-ui, sans-serif'; g.fillText(WORDS, 640, y); g.font = '700 22px system-ui, sans-serif'; g.fillText('Ø35 / 800', 1400, y);
      g.fillStyle = '#b3170f'; g.fillRect(520, y - 12, 9, 24); g.fillRect(752, y - 12, 9, 24); g.fillRect(1310, y - 12, 9, 24);
      g.fillStyle = '#9a9da2'; for (let i = 0; i < 6; i++) { g.fillRect(890 + i * 9, y - 8, 2, 16); g.fillRect(1112 + i * 9, y - 8, 2, 16); } // marks for centring the stem
    }
  }
  const map = new THREE.CanvasTexture(print); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bar = new THREE.CatmullRomCurve3([[-0.41, 0.036, 0.078], [-0.33, 0.032, 0.054], [-0.24, 0.026, 0.027], [-0.14, 0.009, 0.005], [-0.06, 0, 0], [0.06, 0, 0], [0.14, 0.009, 0.005], [0.24, 0.026, 0.027], [0.33, 0.032, 0.054], [0.41, 0.036, 0.078]].map(p => V(...p)));
  const tube = new THREE.TubeGeometry(bar, 120, 0.0165, 20), pos = tube.attributes.position, c = V(0, 0, 0), p = V(0, 0, 0);
  for (let i = 0; i <= 120; i++) { // fatter where the stem holds it
    bar.getPointAt(i / 120, c); const k = 1.12 - 0.3 * THREE.MathUtils.smoothstep(Math.abs(c.x), 0.1, 0.23);
    for (let j = 0; j <= 20; j++) { const v = i * 21 + j; p.fromBufferAttribute(pos, v).sub(c).multiplyScalar(k).add(c); pos.setXYZ(v, p.x, p.y, p.z); }
  }
  tube.computeVertexNormals();
  handle.add(new THREE.Mesh(tube, phong('alloy', 0xffffff, { map })));

  // ----- stem, top cap and headset -----
  skip = !!baked;
  const face = V(0, 0, 0);
  rod(handle, black, V(-0.03, 0, 0), V(0.03, 0, 0), 0.0265, 0.0265, 28);
  box(handle, black, 0.042, 0.026, 0.034, 0, -0.008, 0.026, 0.1);
  for (const x of [-0.021, 0.021]) for (const a of [0.75, -0.75]) { face.set(x, Math.sin(a + 0.5) * 0.026, -Math.cos(a + 0.5) * 0.026); rod(handle, metal, face, face.clone().multiplyScalar(1.22).setX(x), 0.0042, 0.0042, 8); } // face plate bolts
  turned(handle, black, on(0.043), on(-0.02), [[0.001, 0], [0.023, 0], [0.023, 0.062], [0.0205, 0.068], [0.001, 0.069]]);
  turned(handle, ring, on(-0.008), on(-0.05), [[0.0235, 0.004], [0.0245, 0.006], [0.0245, 0.01], [0.0235, 0.012]]);
  turned(handle, metal, on(-0.025), on(-0.05), [[0.001, 0.003], [0.0065, 0.003], [0.0065, 0], [0.007, 0]], 6);

  // ----- double-crown fork with a dial on each leg -----
  for (const s of [-1, 1]) {
    const x = s * 0.078, a = on(0.03, x), mid = on(0.36, x), foot = axle.clone().setX(s * 0.066);
    rod(handle, metal, a, mid, 0.0175); skip = false; rod(handle, black, on(0.3, x), foot, 0.0265, 0.021); skip = !!baked;
    turned(handle, black, on(0.045, x), on(-0.1, x), [[0.001, 0], [0.0235, 0], [0.0235, 0.03], [0.021, 0.034], [0.001, 0.035]]);
    const dial = []; for (let i = 0; i <= 5; i++) dial.push([0.0185 - (i === 5 ? 0.003 : 0), i * 0.0026]);
    turned(handle, s > 0 ? blue : plastic, on(0.01, x), on(-0.1, x), [[0.001, 0], ...dial, [0.009, 0.014], [0.008, 0.0125], [0.001, 0.0125]], 14);
    rod(handle, metal, on(-0.0025, x), on(-0.006, x), 0.0045, 0.0045, 6);
    for (const k of [0.07, 0.2]) { skip = !!baked && k < 0.1; rod(handle, black, on(k, 0), on(k, x), 0.018, 0.021, 14); } // crowns
    rod(handle, metal, axle, foot.clone().setX(s * 0.095), 0.009); skip = !!baked;
  }
  skip = false; rod(handle, black, on(0.4, -0.078), on(0.4, 0.078), 0.012);

  // ----- frame: red lacquer -----
  skip = !!baked;
  const F = (k, x = 0) => on(k, x).add(handle.position);
  rod(cockpit, red, F(0.082), F(0.19), 0.031, 0.029, 24);
  turned(cockpit, black, F(0.078), F(0.3), [[0.02, 0], [0.032, 0.001], [0.032, 0.008], [0.02, 0.009]]);
  const flat = (pts, r, sx, sy) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 20), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) * sx); g.computeVertexNormals(); put(cockpit, g, red); return sy; };
  flat([F(0.115), F(0.12).add(V(0, -0.025, 0.12)), F(0.12).add(V(0, -0.07, 0.3)), F(0.12).add(V(0, -0.13, 0.56))], 0.026, 1.12);
  flat([F(0.165), F(0.2).add(V(0, -0.09, 0.09)), F(0.2).add(V(0, -0.3, 0.3))], 0.033, 1.15);

  // ----- grips, brake levers, shifter, hoses -----
  const held = baked ? null : makeHand();
  for (const s of [-1, 1]) {
    const at = x => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (bar.getPointAt(m).x < s * x) lo = m; else hi = m; } return bar.getPointAt(lo); };
    const ribs = []; for (let i = 0; i <= 44; i++) ribs.push([0.0205 + (i % 2) * 0.0016, i / 44 * 0.128]);
    turned(handle, rubber, at(0.272), at(0.405), ribs, 20);
    for (const x of [0.268, 0.4]) rod(handle, ring, at(x), at(x + 0.01), 0.0228, 0.0228, 24);
    rod(handle, plastic, at(0.409), at(0.409).add(V(s * 0.004, 0.0003, 0.0012)), 0.0215, 0.018); // end plug
    const hold = at(0.222), k = hold.clone().add(V(0, 0.004, -0.024));
    rod(handle, plastic, at(0.215), at(0.229), 0.0235, 0.0235, 20);
    rod(handle, plastic, k.clone().add(V(s * 0.022, 0.003, 0)), k.clone().add(V(-s * 0.062, 0.006, -0.018)), 0.0125, 0.0095); // fluid reservoir
    box(handle, metal, 0.034, 0.002, 0.014, k.x - s * 0.01, k.y + 0.0135, k.z - 0.003, 0, s * 0.2);
    cable(handle, metal, [[k.x + s * 0.018, k.y - 0.004, k.z - 0.012], [k.x + s * 0.05, k.y - 0.008, k.z - 0.03], [k.x + s * 0.1, k.y - 0.006, k.z - 0.014], [k.x + s * 0.128, k.y - 0.005, k.z - 0.02]], 0.0048, 16);
    if (s > 0) { box(handle, plastic, 0.034, 0.02, 0.034, hold.x - 0.022, hold.y - 0.022, hold.z + 0.006); box(handle, plastic, 0.012, 0.006, 0.034, hold.x - 0.012, hold.y - 0.022, hold.z + 0.034, 0, 0.4); }
    // hoses arch out in front of the bar and cross to the frame and the fork
    const e = [k.x - s * 0.06, k.y + 0.006, k.z - 0.018];
    cable(handle, rubber, [e, [s * 0.1, 0.05, -0.085], [s * 0.01, 0.052, -0.115], [-s * 0.062, 0.0, -0.1], [-s * 0.052, -0.1, -0.06], [-s * 0.03, -0.17, -0.03]], 0.0027);
    cable(handle, rubber, [[k.x - s * 0.02, k.y - 0.024, k.z], [s * 0.13, 0.006, -0.08], [s * 0.04, 0.022, -0.105], [-s * 0.03, -0.02, -0.095], [-s * 0.035, -0.12, -0.05]], 0.0022);
    const hand = new THREE.Group();
    hand.position.copy(at(0.337));
    hand.rotation.set(0, -s * 0.29, s * 0.05);
    hand.scale.set(s, 1, 1); // the left hand is the mirror image
    handle.add(hand); gloves.push(hand);
    if (held) hand.add(new THREE.Mesh(held.glove, glove), new THREE.Mesh(held.sleeve, sleeve)); else { hand.add(new THREE.Mesh(baked.hand.parts.hand, baked.hand.mat), new THREE.Mesh(baked.sleeve.parts.sleeve, baked.sleeve.mat)); const side = new THREE.Mesh(baked.bars.parts.side, baked.bars.mat); side.scale.x = s; handle.add(side); }
  }
  // a small black headlamp on the left of the stem, and a bell on the right
  box(handle, plastic, 0.034, 0.024, 0.062, -0.062, 0.034, -0.022); rod(handle, plastic, V(-0.071, 0, 0), V(-0.053, 0, 0), 0.0225);
  turned(handle, metal, V(0.085, 0.02, -0.004), V(0.085, 0.1, -0.004), [[0.017, 0], [0.0165, 0.006], [0.012, 0.012], [0.005, 0.0145], [0.001, 0.015]]);

  skip = false; if (baked) { handle.add(new THREE.Mesh(baked.bars.parts.bars, baked.bars.mat)); const frame = new THREE.Mesh(baked.bars.parts.frame, baked.bars.mat); frame.position.copy(handle.position); cockpit.add(frame); }
  // ----- wheel: knobbly tyre, black rim, steel spokes -----
  handle.add(wheel);
  wheel.position.copy(axle);
  const TYRE = 0.029, R = WHEEL_R - TYRE - 0.004;
  put(wheel, new THREE.TorusGeometry(R, TYRE, 14, 64).rotateY(Math.PI / 2), rubber);
  put(wheel, new THREE.TorusGeometry(R - 0.03, 0.013, 8, 56).scale(1, 1, 1.2).rotateY(Math.PI / 2), black);
  rod(wheel, black, V(-0.04, 0, 0), V(0.04, 0, 0), 0.022); rod(wheel, metal, V(-0.047, 0, 0), V(-0.044, 0, 0), 0.09, 0.09, 32); // hub and brake disc
  const spokes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0013, 0.0013, R - 0.03, 5).translate(0, (R - 0.03) / 2, 0), metal, 28);
  const ROWS = 46, knobs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0115, 0.009, 0.02), rubber, ROWS * 4);
  dummy.position.set(0, 0, 0); dummy.scale.setScalar(1);
  for (let i = 0; i < 28; i++) { dummy.rotation.set(i / 28 * Math.PI * 2, 0, i % 2 ? 0.08 : -0.08); dummy.updateMatrix(); spokes.setMatrixAt(i, dummy.matrix); }
  dummy.rotation.order = 'XYZ';
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < 4; j++) { // two rows on the crown, one on each shoulder, set half a step apart
    const lean = [-0.92, -0.27, 0.27, 0.92][j], a = (i + (j === 1 || j === 2 ? 0 : 0.5) + (j > 1 ? 0.12 : 0)) / ROWS * Math.PI * 2, r = R + Math.cos(lean) * (TYRE + 0.003);
    dummy.position.set(Math.sin(lean) * (TYRE + 0.003), Math.cos(a) * r, Math.sin(a) * r);
    dummy.rotation.set(a, 0, -lean);
    dummy.updateMatrix(); knobs.setMatrixAt(i * 4 + j, dummy.matrix);
  }
  dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0);
  wheel.add(spokes, knobs);
  for (const [parent, mats] of heap) for (const [mat, list] of mats) parent.add(new THREE.Mesh(mergeGeometries(list), mat));
}

// ---------- input ----------
const LOOK_ZONE = 0.45;                   // touches in this top part of the screen turn the head instead of riding
export const input = { enabled: true, keys: {}, touching: false, byFinger: false, finger: 0, startX: 0, dragX: 0, eye: null, eyeX: 0, eyeDrag: 0 }; // finger: rides and steers; eye: the finger (or right mouse button) that turns the head
addEventListener('keydown', e => {
  if (input.enabled) { input.keys[e.code] = true; input.byFinger = false; }
  if (e.code === 'Space' && !e.target.closest?.('button')) e.preventDefault();
});
addEventListener('keyup', e => { input.keys[e.code] = false; });
addEventListener('pointerdown', e => {
  if (!input.enabled || e.target.closest('button, .panel')) return;
  if (input.touching || e.button === 2 || (e.pointerType !== 'mouse' && e.clientY - view.top < view.high * LOOK_ZONE)) { // a second finger, or one high on the screen, looks round
    if (input.eye === null) { input.eye = e.pointerId; input.eyeX = input.eyeDrag = e.clientX; }
    return;
  }
  input.finger = e.pointerId;
  input.touching = input.byFinger = true;
  input.startX = input.dragX = e.clientX;
});
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointermove', e => { if (e.pointerId === input.eye) input.eyeDrag = e.clientX; if (input.touching && e.pointerId === input.finger) input.dragX = e.clientX; });
const release = e => { if (e.pointerId === input.eye) input.eye = null; if (e.pointerId === input.finger) input.touching = false; };
addEventListener('pointerup', release);
addEventListener('pointercancel', release);

// ---------- riding ----------
export const bike = { speed: 0, steer: 0, pedal: 0, effort: 0, travelled: 0, pedalling: false, push: 0, tired: 0 }; // push: metres a second that a stagger throws it sideways
const STAGGER = { roll: 0.27, bar: 0.42, push: 2.3, dip: 0.13, slow: 0.5, beat: 0.95, fade: 0.8, time: 3.4 }; // nearly falling: how far it leans (radians), how far the bar is thrown round, metres a second sideways, metres the rider sinks, share of the speed that is lost, swings a second, how fast they die away, seconds in all
const CAUGHT = { force: 0.55, keep: 0.65, beat: 1.05, fade: 1.2 }; // after a catch the bicycle still swings a little before it runs straight: how much at least, share of the swing that is left, swings a second, how fast they die away
// Getting tired. bike.tired goes from 0 (fresh) to 1 (worn out). last: seconds of riding flat out on the level until worn out; easy: metres a second that can be kept up for ever; from: how tired the legs are when they begin to slow down;
// slow: the top speed when worn out; rest, stand: seconds to recover while rolling and while standing still; climb: how much more a slope costs; roll: how much a slope brakes or carries a bicycle that rolls
const LEGS = { last: 64, easy: 7, from: 0.7, slow: 6.9, rest: 34, stand: 24, climb: 4, roll: 5 };
const tumble = { t: 99, soft: false, side: 1, force: 0, now: 0, rest: 0 }; // rest: what was left of the last one when the next began
export function stagger(side, how = 1) { tumble.rest = tumble.now; tumble.t = 0; tumble.soft = false; tumble.side = side; tumble.force = how * Math.min(1, bike.speed / 6); } // the rider wrenches the bar towards this side first (-1 left, 1 right); steering still works all the while

export function settle(caught = false) { // caught: the rider throws the weight the other way, too far at first, and it swings out; otherwise what is left dies away at once
  tumble.rest = tumble.now; tumble.t = 0; tumble.soft = caught; tumble.side = tumble.now > 0 ? -1 : 1; tumble.force = caught ? Math.max(CAUGHT.force, Math.abs(tumble.now) * CAUGHT.keep) : 0;
}
export const leaning = () => tumble.now; // which way it is going over: under 0 left, over 0 right
export function worsen(dt) { tumble.force *= Math.exp(dt * (STAGGER.fade + 0.35)); } // not caught yet: the swings grow instead of dying away

// Steering wish from keys or a sideways drag, -1 (left) to 1 (right).
export function lookWish() { // -1 far left, 1 far right, 0 back to the road
  const k = input.keys;
  let s = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);
  if (input.eye !== null) s += (input.eyeDrag - input.eyeX) / Math.min(view.wide * 0.36, 320);
  return THREE.MathUtils.clamp(s, -1, 1);
}
export function steerWish() {
  const k = input.keys;
  let s = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
  if (input.touching) s += THREE.MathUtils.clamp((input.dragX - input.startX) / (view.wide * 0.2), -1, 1);
  return THREE.MathUtils.clamp(s, -1, 1);
}

// Speed and pedalling for one frame. go: null reads the player, true or false overrides (the finish).
export function ride(dt, steer, go = null, slope = 0) { // slope: metres up for each metre ahead
  const k = input.keys, down = k.ArrowDown || k.KeyS;
  const up = go === null ? k.ArrowUp || k.KeyW || k.Space || input.touching : go;
  const top = THREE.MathUtils.lerp(MAX_SPEED, LEGS.slow, THREE.MathUtils.smoothstep(bike.tired, LEGS.from, 1));
  if (up && bike.speed <= top) bike.speed = Math.min(top, bike.speed + PEDAL_ACCEL * (1.15 - bike.speed / top) * dt); // harder to gain the last few km/h
  else bike.speed -= (go === false ? BRAKE * 0.6 : THREE.MathUtils.clamp(COAST_DRAG + LEGS.roll * slope, 0.2, 1.7)) * dt;
  if (!EASY) {
    const hard = (Math.max(bike.speed, up ? 3 : 0) / MAX_SPEED) ** 2, easy = (LEGS.easy / MAX_SPEED) ** 2;
    bike.tired += up ? (hard - easy) / (1 - easy) / LEGS.last * (hard > easy ? THREE.MathUtils.clamp(1 + LEGS.climb * slope, 0.35, 1.6) : 1) * dt : -dt / (bike.speed < 0.5 ? LEGS.stand : LEGS.rest);
    bike.tired = THREE.MathUtils.clamp(bike.tired, 0, 1);
  }
  if (down) bike.speed -= BRAKE * dt;
  bike.speed = THREE.MathUtils.clamp(bike.speed, 0, MAX_SPEED);
  bike.steer += (steer - bike.steer) * Math.min(1, dt * 8);
  bike.pedalling = !!up;
  bike.effort += ((up ? 1 : 0) - bike.effort) * Math.min(1, dt * 4);
  if (up) bike.pedal = (bike.pedal + dt * (4 + bike.speed / MAX_SPEED * 5) * (1 - 0.2 * bike.tired)) % (Math.PI * 2); // crank angle; stops when coasting
  bike.travelled += bike.speed * dt;
  const u = tumble, S = STAGGER; bike.push = u.now = 0;
  if (u.t < S.time) {
    u.t += dt; u.now = u.side * u.force * Math.sin(u.t * (u.soft ? CAUGHT.beat : S.beat) * Math.PI * 2) * Math.exp(-u.t * (u.soft ? CAUGHT.fade : S.fade)) * THREE.MathUtils.smoothstep(S.time - u.t, 0, 0.5) + u.rest * Math.exp(-u.t * (u.soft ? 4 : 6));
    bike.push = u.now * S.push; if (u.t < 0.8 && !u.soft) bike.speed *= Math.exp(Math.log(1 - S.slow) / 0.8 * dt * u.force);
  }
}

// Body and handlebar motion. Fills out.x (sideways), out.y (up) and out.roll for the camera.
export function bikeMotion(out) {
  const sp = bike.speed / MAX_SPEED, sway = Math.sin(bike.pedal) * bike.effort, d = bike.travelled;
  const bump = Math.sin(d * 2.1) * Math.sin(d * 0.73) * 0.012 * sp; // rough road
  out.x = sway * 0.025;
  out.y = 1.5 + Math.cos(bike.pedal * 2) * 0.014 * bike.effort + bump;
  out.roll = -bike.steer * 0.07 * sp - sway * 0.007;
  handle.rotation.y = -bike.steer * 0.2 - sway * 0.015;
  handle.rotation.z = sway * 0.03;
  if (tumble.t < STAGGER.time) { // it all but goes over
    const n = tumble.now, deep = tumble.force * Math.exp(-tumble.t * STAGGER.fade) * Math.min(1, tumble.t * 6), rattle = deep * Math.sin(tumble.t * 38);
    out.roll -= n * STAGGER.roll * 1.5; out.x += n * 0.12; out.y -= deep * STAGGER.dip - rattle * 0.008; handle.rotation.y -= n * STAGGER.bar * 1.4 - rattle * 0.025; handle.rotation.z -= n * 0.1;
  }
  wheel.rotation.x = -(d / WHEEL_R) % (Math.PI * 2);
}

export function resizeBike() {
  // narrow screens: push the bars away so both hands stay in view
  const narrow = Math.max(0, 1.25 - camera.aspect);
  cockpit.position.set(0, -narrow * 0.42, -narrow * 0.9);
}
