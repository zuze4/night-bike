// The park officer at the gate (js/report.js): the same sculpted figure as the man of js/cyclist.js, in a green uniform with a cap, a cloth over nose and mouth against the mist, and pilot's glasses.
// In his left hand a board with the report on it, in his right a pen, and later the radio from his belt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { smooth } from './config.js';
import { rod, ball, paint } from './friend.js';
import { buildCyclist, pose, standard } from './cyclist.js';
import { picture } from './paint.js';

// ---------- config (metres, in his own space: x to his right, y up, he faces -z) ----------
const TONE = { skin: 0x7a5641, red: 0x7d5140, hair: 0x15110e, tights: 0x37382c, seam: 0x2b2b22, scarf: 0x3c3c32, sleeve: 0x4a4936, sock: 0x14120f, shoe: 0x1a1714, sole: 0x0e0d0c };
const SHIRT = { cloth: 0x4a4936, dark: 0x2e2e24, belt: 0x17150f, brass: 0x9c8443, name: 0xc9c4a8, patch: 0x8a6d22 };
const BOARD = { at: [0.0, 1.12, -0.34], tilt: 0.75, w: 0.23, h: 0.32 }; // held in front of him, its top away from him
const LEFT = { x: -0.145, y: -0.1, under: 0.031, turn: 0.67 };   // the left wrist, seen on the board: metres from its middle, how far below it, and how far the fingers point to its top (radians): they lie under it, the thumb over its edge
const WRITE = { x: 0.03, y: 0.0, over: 0.086, turn: 1.1, reach: 0.12 }; // where the pen touches the paper, how high the right wrist is over it, how the hand points, and metres from the wrist to the pen
const TALK = [0.075, 1.475, -0.2];                              // the right wrist with the radio at his mouth
const LENS = { x: 0.0345, y: 0.1335, w: 0.0285, h: 0.0245, z: -0.1085, curve: 6.2 };

const W = new THREE.Vector3(), AXIS = new THREE.Vector3(), THUMB = new THREE.Vector3(), A = new THREE.Vector3(); // the writing hand: where, its forearm and its thumb

// ---------- shapes ----------
const FRAME = 0x8d8a80, bare = g => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k); return o; };
const c = new THREE.Color(), rgb = hex => { c.setHex(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
function uniform(mat) { // drawn for every dot, as the jersey is; vO: metres, y from the waist up
  const cloth = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => { cloth(s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float e = max(0.0012, fwidth(vO.y)), ax = abs(vO.x), front = step(vO.z, 0.0);
      vec3 dye = ${rgb(SHIRT.cloth)};
      vec2 p = vec2(ax - 0.083, vO.y - 0.262), q = abs(p) - vec2(0.044, 0.05); float box = max(q.x, q.y), flap = abs(vO.y - 0.292 + 0.12 * abs(p.x));
      dye = mix(dye, ${rgb(SHIRT.dark)}, front * max(smoothstep(0.003 + e, 0.003, abs(box)), smoothstep(0.003 + e, 0.003, flap) * step(box, 0.0)));
      dye = mix(dye, ${rgb(SHIRT.dark)}, front * smoothstep(0.0022 + e, 0.0022, abs(ax - 0.016)) * 0.8);
      float knob = length(vec2(vO.x, mod(vO.y + 0.01, 0.075) - 0.0375)); dye = mix(dye, ${rgb(SHIRT.dark)}, front * smoothstep(0.0065, 0.005, knob));
      vec2 tag = abs(vec2(vO.x - 0.083, vO.y - 0.327)) - vec2(0.04, 0.0095); dye = mix(dye, ${rgb(SHIRT.name)}, front * smoothstep(e, -e, max(tag.x, tag.y)));
      dye = mix(dye, ${rgb(SHIRT.dark)}, front * smoothstep(e, -e, max(tag.x + 0.006, abs(vO.y - 0.327) - 0.003)) * step(0.35, fract(vO.x * 90.0)));
      dye = mix(dye, ${rgb(SHIRT.patch)}, front * smoothstep(0.02 + e, 0.02, length(vec2(vO.x + 0.083, vO.y - 0.332))));
      float belt = smoothstep(e, -e, abs(vO.y + 0.052) - 0.021); dye = mix(dye, ${rgb(SHIRT.belt)}, belt);
      dye = mix(dye, ${rgb(SHIRT.brass)}, front * belt * smoothstep(e, -e, ax - 0.026));
      diffuseColor.rgb *= dye; }`); };
  mat.customProgramCacheKey = () => 'uniform'; return mat;
}
function cap() { // a soft dome and a long, curved peak
  const dome = new THREE.SphereGeometry(0.1, 48, 20, 0, Math.PI * 2, 0, 1.86), p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), top = smooth(0.05, 0.1, y); p.setXYZ(i, x * 1.03, y * (0.98 - 0.1 * top) + 0.004 * Math.sin(Math.atan2(z, x) * 6) * top, z * 1.25); }
  const peak = new THREE.PlaneGeometry(2, 1, 28, 8), q = peak.attributes.position;
  for (let i = 0; i < q.count; i++) { const a = q.getX(i) * 1.12, k = q.getY(i) + 0.5, r = 1 + k * 0.72 * Math.sqrt(Math.max(0, Math.cos(a * 1.3))), x = Math.sin(a) * 0.102 * r; q.setXYZ(i, x, 0.004 - 0.018 * k - 2.6 * x * x, -Math.cos(a) * 0.125 * r); }
  for (const g of [dome, peak]) g.computeVertexNormals();
  return mergeGeometries([paint(dome, SHIRT.dark), paint(peak, SHIRT.dark), ball(0, 0.092, 0, 0.007, SHIRT.dark), paint(new THREE.CylinderGeometry(0.021, 0.021, 0.004, 24).rotateX(Math.PI / 2).translate(0, 0.045, -0.114), SHIRT.patch)].map(g => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k); return o; }));
}
function glasses() { // pilot's glasses: two dark drops in a thin frame, the pale sky in their upper half
  const parts = [], edge = (s, a, k) => { const u = Math.cos(a), v = Math.sin(a), low = v < 0 ? 1 + 0.16 * v * (1 + s * u * 0.0) : 1, x = s * LENS.x + u * LENS.w * k * low + (v < 0 ? s * 0.004 * -v * k : 0), y = LENS.y + v * LENS.h * k * (v < 0 ? 1.12 : 0.86); return [x, y, LENS.z + LENS.curve * x * x]; };
  const dark = new THREE.Color(0x0a0c0d), sky = new THREE.Color(0x6d7c86);
  for (const s of [-1, 1]) {
    const pos = [], col = [], ids = [], R = 5, N = 36; for (let r = 0; r <= R; r++) for (let i = 0; i <= N; i++) { const p = edge(s, i / N * Math.PI * 2, r / R); pos.push(...p); c.copy(dark).lerp(sky, 0.5 * smooth(-0.004, 0.02, p[1] - LENS.y + 0.12 * p[0])); col.push(c.r, c.g, c.b); }
    for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i, b = a + N + 1; ids.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ids); g.computeVertexNormals(); parts.push(g);
    for (let i = 0; i < 24; i++) parts.push(rod(edge(s, i / 24 * Math.PI * 2, 1), edge(s, (i + 1) / 24 * Math.PI * 2, 1), 0.0012, FRAME, 0.0012, 5));
    const hinge = edge(s, s > 0 ? 0.35 : Math.PI - 0.35, 1); parts.push(rod(hinge, [s * 0.083, 0.14, -0.062], 0.0014, FRAME, 0.0014, 6), rod([s * 0.083, 0.14, -0.062], [s * 0.088, 0.137, 0.008], 0.0014, FRAME, 0.0014, 6));
  }
  parts.push(rod([-0.0085, 0.1385, LENS.z], [0.0085, 0.1385, LENS.z], 0.0013, FRAME, 0.0013, 6), rod([-0.014, 0.1475, LENS.z + 0.001], [0.014, 0.1475, LENS.z + 0.001], 0.0012, FRAME, 0.0012, 6));
  return mergeGeometries(parts.map(bare));
}
function paper() {
  return picture(256, 360, (g, w, h) => {
    g.fillStyle = '#d8d4c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#23262a'; g.textAlign = 'center'; g.font = '700 24px sans-serif'; g.fillText('บันทึกรับแจ้งเหตุ', w / 2, 44);
    g.strokeStyle = '#8d8a80'; g.lineWidth = 1.5; for (let y = 78; y < h - 18; y += 24) { g.beginPath(); g.moveTo(20, y); g.lineTo(w - 20, y); g.stroke(); }
    g.strokeStyle = '#27365e'; g.lineWidth = 2; for (let l = 0; l < 6; l++) { g.beginPath(); for (let x = 24; x < w - 30 - 30 * (l % 3); x += 3) g.lineTo(x, 72 + l * 24 - 5 * Math.abs(Math.sin(x * 0.31 + l * 2)) * (0.5 + 0.5 * Math.sin(x * 0.13 + l))); g.stroke(); }
  });
}

// ---------- build ----------
const TOP = Math.sin(BOARD.tilt), OUT = Math.cos(BOARD.tilt);       // the board: its top runs up and away from him, its face looks up and at him
const along = (x, y, out) => out.set(x, y * TOP, -y * OUT), on = (x, y, off, out) => along(x, y, out).add(A.set(BOARD.at[0], BOARD.at[1] + off * OUT, BOARD.at[2] + off * TOP)); // from metres on the board to his own space
export function buildOfficer() {
  const man = buildCyclist({ tone: TONE, wide: 0.012, shirt: uniform, hat(skull, add) {
    const hat = add(skull, cap(), standard(0.9, { side: THREE.DoubleSide })); hat.position.set(0, 0.182, 0.008); hat.rotation.x = -0.06;
    add(skull, glasses(), standard(0.14, { metalness: 0.15, side: THREE.DoubleSide }));
  } });
  const put = (g, mat) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; man.group.add(m); return m; };
  const board = new THREE.Group(); man.group.add(board); board.position.set(...BOARD.at); board.rotation.x = -Math.PI / 2 + BOARD.tilt; // its top is away from him
  const wood = new THREE.Mesh(mergeGeometries([paint(new THREE.BoxGeometry(BOARD.w, BOARD.h, 0.005).toNonIndexed(), 0x4a3321), paint(new THREE.BoxGeometry(0.09, 0.022, 0.014).translate(0, BOARD.h / 2 - 0.014, 0.006).toNonIndexed(), 0x8b8e90)]), standard(0.5));
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w - 0.02, BOARD.h - 0.035), new THREE.MeshStandardMaterial({ map: paper(), color: 0x8f8f88, roughness: 0.95 })); sheet.position.set(0, -0.012, 0.0032); board.add(wood, sheet); for (const m of [wood, sheet]) m.frustumCulled = false;
  const hand = man.arms[0].wrist, pen = new THREE.Mesh(rod([0.05, -0.045, 0.004], [0.036, -0.15, -0.084], 0.0042, 0x1a2340, 0.0018, 8), standard(0.35)); hand.add(pen); pen.frustumCulled = false;
  const radio = new THREE.Mesh(mergeGeometries([paint(new THREE.BoxGeometry(0.056, 0.125, 0.034).translate(0, 0, 0).toNonIndexed(), 0x141618), paint(new THREE.BoxGeometry(0.04, 0.035, 0.004).translate(0, -0.02, -0.018).toNonIndexed(), 0x26292c), rod([0.018, 0.06, 0], [0.018, 0.2, 0], 0.005, 0x0c0d0e, 0.004, 8).toNonIndexed()].map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; })), standard(0.5));
  man.group.add(radio); radio.frustumCulled = false;
  Object.assign(man, { pen, radio, board, writing: 1, call: 0 });
  man.leftReach = 1; on(LEFT.x, LEFT.y, -LEFT.under, man.left); along(-Math.cos(LEFT.turn), -Math.sin(LEFT.turn), man.leftAxis); along(Math.sin(LEFT.turn), -Math.cos(LEFT.turn), man.leftThumb);
  on(WRITE.x + Math.sin(WRITE.turn) * WRITE.reach, WRITE.y - Math.cos(WRITE.turn) * WRITE.reach, WRITE.over, W); along(Math.sin(WRITE.turn), -Math.cos(WRITE.turn), AXIS); along(-Math.cos(WRITE.turn), -Math.sin(WRITE.turn), THUMB); return man;
}

// ---------- each frame ----------
const T = new THREE.Vector3(...TALK), BELT = new THREE.Vector3(0.175, 0.98, -0.03), B = new THREE.Vector3();
export function moveOfficer(man, t) { // writing: 1 while the pen moves; call: 0 to 1, the radio is raised to his mouth
  const k = smooth(0, 1, man.call), lift = Math.sin(Math.PI * k);
  man.hand.copy(W); man.hand.x += man.writing * (0.014 * Math.sin(t * 1.1) + 0.0035 * Math.sin(t * 13)); man.hand.z += man.writing * 0.003 * Math.sin(t * 17 + 1);
  A.copy(BELT); if (k < 0.5) man.hand.lerp(A, smooth(0, 0.5, k)); else man.hand.copy(A).lerp(T, smooth(0.5, 1, k)); man.hand.z -= 0.05 * lift;
  man.reach = 1; man.hold = 1; man.grip = k > 0.45 ? 1 : 0.5; man.pen.visible = k < 0.4;
  man.axis.copy(AXIS).lerp(B.set(0.35, -0.92, 0.1), k).normalize(); man.thumb.copy(THUMB).lerp(B.set(-0.2, 0.1, 0.95), k).normalize();
  pose(man, t);
  if (k > 0.5) { const w = man.arms[0].wrist; man.radio.position.set(0.012, -0.078, -0.042).applyQuaternion(w.quaternion).add(w.position); man.radio.quaternion.identity(); man.radio.rotation.set(0.25, 0.35, 0.12); } else { man.radio.position.set(0.178, 0.93, -0.03); man.radio.rotation.set(0, Math.PI / 2, 0); }
}
