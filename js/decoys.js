// Things by the road in the morning that look as if they meant something and do not: photographed they are kept like the real clues, and only the officer at the gate says what they are.
// Which, where and what is said of them: FAKES in js/story.js. Here is only what they look like. Drawn and hidden with the clues (js/clues.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hill } from './config.js';
import { rod, ball, paint } from './friend.js';
import { covered } from './assets.js';
import { cone, dist, melt, trace } from './melt.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), bare = g => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k); return o; };
const mat = (roughness, o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, ...o }), join = list => mergeGeometries(list.map(bare));
const tube = (points, r, tone, n = 40, round = 8, closed = false) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => V(...p)), closed), n, r, round, closed), tone);
const mesh = (g, m) => new THREE.Mesh(g, m);

const make = {
  sandal() { // a rubber sandal, sole up on one side
    const s = new THREE.Shape(); s.moveTo(0, -0.14); s.bezierCurveTo(0.05, -0.14, 0.042, -0.05, 0.04, 0); s.bezierCurveTo(0.042, 0.06, 0.062, 0.13, 0.012, 0.145); s.bezierCurveTo(-0.05, 0.15, -0.052, 0.07, -0.04, 0); s.bezierCurveTo(-0.036, -0.06, -0.05, -0.14, 0, -0.14);
    const sole = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2);
    const g = mesh(join([paint(sole, (x, y) => y > 0.012 ? 0xb9b7a8 : 0x274a86), tube([[-0.043, 0.014, 0.01], [-0.035, 0.05, -0.035], [0.002, 0.03, -0.09], [0.002, 0.012, -0.095]], 0.0065, 0x274a86), tube([[0.043, 0.014, 0.01], [0.038, 0.05, -0.035], [0.002, 0.03, -0.09], [0.002, 0.012, -0.095]], 0.0065, 0x274a86)]), mat(0.6));
    g.rotation.set(0.05, 0.9, 0.16); g.scale.setScalar(1.15); return [g, 0.03];
  },
  bottle() { // a plastic bottle on its side, with some water left in it
    const line = [[0, 0], [0.03, 0.001], [0.033, 0.01], [0.033, 0.05], [0.031, 0.056], [0.033, 0.062], [0.033, 0.12], [0.031, 0.126], [0.033, 0.132], [0.032, 0.16], [0.02, 0.195], [0.0125, 0.205], [0.0125, 0.215]].map(p => new THREE.Vector2(...p));
    const g = new THREE.Group(), clear = mesh(new THREE.LatheGeometry(line, 28), new THREE.MeshStandardMaterial({ color: 0xcfe0e4, roughness: 0.08, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
    g.add(clear, mesh(join([paint(new THREE.CylinderGeometry(0.0145, 0.0145, 0.018, 20).translate(0, 0.219, 0), 0x2a62a8), paint(new THREE.CylinderGeometry(0.0336, 0.0336, 0.05, 28, 1, true).translate(0, 0.092, 0), 0x3e78b4)]), mat(0.5, { side: THREE.DoubleSide })));
    g.rotation.set(Math.PI / 2, 0, 0.7); g.scale.setScalar(1.35); return [g, 0.045];
  },
  umbrella() { // blown inside out on one side, two ribs bare
    const N = 8, R = 0.52, parts = [], pos = [], edge = i => { const a = i / N * Math.PI * 2, up = i % N === 2 || i % N === 3 ? 0.16 : -0.2; return [Math.cos(a) * R, up, Math.sin(a) * R]; };
    for (let i = 0; i < N; i++) { if (i === 5) continue; const a = edge(i), b = edge(i + 1), S = 6; const at = (u, w) => { const sag = 0.05 * Math.sin(Math.PI * w) * u, k = u * u; return [(a[0] + (b[0] - a[0]) * w) * u * (1 - 0.06 * Math.sin(Math.PI * w)), k * (a[1] + (b[1] - a[1]) * w) - sag * 0.6, (a[2] + (b[2] - a[2]) * w) * u * (1 - 0.06 * Math.sin(Math.PI * w))]; };
      for (let r = 0; r < S; r++) for (let w = 0; w < S; w++) { const q = [at(r / S, w / S), at((r + 1) / S, w / S), at((r + 1) / S, (w + 1) / S), at(r / S, (w + 1) / S)]; pos.push(...q[0], ...q[2], ...q[1], ...q[0], ...q[3], ...q[2]); } }
    const skin = new THREE.BufferGeometry(); skin.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); skin.computeVertexNormals(); parts.push(paint(skin, 0x1d2536));
    for (let i = 0; i < N; i++) { const e = edge(i), m = [e[0] * 0.5, e[1] * 0.25 - 0.008, e[2] * 0.5]; parts.push(rod([0, 0, 0], m, 0.003, 0x8a8c8d, 0.003, 5), rod(m, i === 6 ? [e[0] * 0.8, -0.32, e[2] * 0.95] : e, 0.003, 0x8a8c8d, 0.003, 5)); }
    parts.push(rod([0, 0.05, 0], [0, -0.62, 0], 0.006, 0x77797a), tube([[0, -0.6, 0], [0, -0.7, 0], [0.03, -0.74, 0], [0.06, -0.7, 0]], 0.012, 0x2a1c14));
    const g = mesh(join(parts), mat(0.7, { side: THREE.DoubleSide })); g.rotation.set(1.25, 0.5, 0.35, 'YXZ'); return [g, 0.42];
  },
  rope() { // a coil of thick rope, one end thrown out
    const p = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2 * 5, r = 0.21 + 0.035 * Math.sin(i * 0.9) + 0.02 * Math.sin(i * 0.31); p.push([Math.cos(a) * r, 0.018 + 0.085 * i / 90 + 0.012 * Math.sin(i * 1.3), Math.sin(a) * r]); } p.push([0.33, 0.06, 0.09], [0.45, 0.02, 0.2], [0.62, 0.018, 0.17], [0.78, 0.018, 0.3]);
    const g = tube(p, 0.0165, 0x9a7d4c, 620, 8), q = g.attributes.color, uv = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = 0.62 + 0.38 * Math.abs(Math.sin(Math.floor(i / 9) * 1.1 + (i % 9) * 0.7)); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } void uv;
    return [mesh(bare(g), mat(0.95)), 0];
  },
  bag() { // a rucksack that has lain in the rain
    const body = [cone([0, 0.13, 0], [0, 0.34, 0.01], 0.125, 0.1), cone([-0.09, 0.1, 0], [-0.075, 0.33, 0], 0.075, 0.06), cone([0.09, 0.1, 0], [0.075, 0.33, 0], 0.075, 0.06)], pocket = [cone([-0.055, 0.12, -0.11], [0.055, 0.12, -0.11], 0.065, 0.065)];
    const field = (x, y, z) => { let d = 9, p = 9; for (const c of body) d = melt(d, dist(c, x, y, z), 0.06); for (const c of pocket) p = Math.min(p, dist(c, x, y, z)); d = melt(d, p, 0.012); return Math.max(d + 0.004 * Math.sin(y * 60 + x * 25) * Math.sin(x * 38 + z * 20), -y); };
    const { pos, index } = trace(field, [-0.2, -0.02, -0.22], [0.2, 0.5, 0.18], 0.011), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
    const zip = (x, y, z) => z < -0.08 && Math.abs(y - 0.165) < 0.007 ? 0x1a1a18 : y < 0.045 ? 0x2b2822 : Math.abs(y - 0.335 + 0.4 * x * x) < 0.008 && z < 0.03 ? 0x1a1a18 : 0x6a4a2c;
    const m = mesh(join([paint(g, zip), tube([[-0.06, 0.4, 0.08], [-0.09, 0.3, 0.17], [-0.1, 0.14, 0.16], [-0.09, 0.05, 0.1]], 0.013, 0x33291d), tube([[0.06, 0.4, 0.08], [0.12, 0.26, 0.2], [0.17, 0.08, 0.2], [0.1, 0.03, 0.1]], 0.013, 0x33291d), tube([[-0.03, 0.42, 0.02], [0, 0.475, 0.02], [0.03, 0.42, 0.02]], 0.008, 0x33291d)]), covered(mat(0.9), 'cloth'));
    m.rotation.set(-0.35, 0.5, 0.12, 'YXZ'); return [m, 0.01];
  },
  cloth() { // a red cloth knotted round a stake, its ends hanging
    const parts = [rod([0, -0.25, 0], [0.03, 1.12, 0.01], 0.036, 0x4e3d2c, 0.03, 9)], pos = [], R = 0.05; for (let k = 0; k < 3; k++) parts.push(paint(new THREE.TorusGeometry(0.04, 0.017, 8, 20).rotateX(Math.PI / 2 + 0.12 * (k - 1)).translate(0.022, 0.86 + k * 0.024, 0.007), 0x8e1a14)); parts.push(ball(0.02, 0.885, -0.055, 0.03, 0x8e1a14, 1.1, 0.8, 0.8));
    for (const s of [-1, 1]) { const n = 12, at = (u, w) => { const y = 0.88 - u * (s > 0 ? 0.42 : 0.33), out = 0.06 * Math.sin(u * 2.4), x = 0.02 + s * (0.02 + 0.07 * u) + (w - 0.5) * (0.03 + 0.09 * u), z = -R - 0.02 - out - 0.014 * Math.sin(w * 9 + u * 5 + s); return [x, y, z]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const q = [at(i / n, j / 6), at((i + 1) / n, j / 6), at((i + 1) / n, (j + 1) / 6), at(i / n, (j + 1) / 6)]; pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); } }
    const ends = new THREE.BufferGeometry(); ends.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ends.computeVertexNormals(); parts.push(paint(ends, 0x8e1a14));
    return [mesh(join(parts), mat(0.85, { side: THREE.DoubleSide })), 0];
  },
  antler() { // shed by a stag, as every year
    const bone = (x, y, z) => { const k = Math.min(1, Math.hypot(x, z) / 0.6); return [0.24 + 0.3 * k, 0.17 + 0.25 * k, 0.1 + 0.19 * k]; }, B = (a, b, r0, r1) => rod(a, b, r0, bone, r1, 9), main = [[0, 0.03, 0], [0.1, 0.06, -0.04], [0.23, 0.09, -0.02], [0.37, 0.1, 0.07], [0.48, 0.08, 0.2], [0.53, 0.05, 0.33]], parts = [ball(0, 0.03, 0, 0.032, 0x5b4633, 0.6, 1, 1)];
    main.forEach((p, i) => { if (i) { const r = k => 0.021 - 0.0032 * k; parts.push(B(main[i - 1], p, r(i - 1), r(i)), ball(...p, r(i), i < 4 ? 0x7f6a4e : 0x9b8767)); } });
    parts.push(B([0.05, 0.045, -0.02], [0.05, 0.13, -0.16], 0.014, 0.007), B([0.05, 0.13, -0.16], [0.08, 0.17, -0.25], 0.007, 0.001), B([0.37, 0.1, 0.07], [0.52, 0.14, 0.04], 0.012, 0.006), B([0.52, 0.14, 0.04], [0.61, 0.13, 0.06], 0.006, 0.001), B([0.53, 0.05, 0.33], [0.53, 0.03, 0.42], 0.006, 0.001));
    const g = mesh(join(parts), mat(0.7)); g.rotation.y = 0.5; g.scale.setScalar(1.15); return [g, 0];
  },
};
export function buildDecoys(list, add, spots) { // add(mesh, z): as in js/clues.js; places are those of the way up
  for (const { id, at: [metres, x], high = 0.1 } of list) {
    const [m, y] = make[id](), o = new THREE.Group(), ground = Math.max(0, hill(x, -metres)); o.add(m); m.position.y = y; o.position.set(x, ground + 0.012, -metres); add(o, -metres); spots[id] = [V(x, ground + high, -metres)];
  }
}
