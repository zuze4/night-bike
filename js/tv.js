// The end of the ride: an old television stands on the terrace, switched on, showing nothing but snow.
// The rider stops, gets off, walks up to it (js/walk.js) and turns the knob until the picture comes in. js/story.js has the words.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GOAL_Z, smooth, view, DAY } from './config.js';
import { scene, camera, body, U } from './core.js';
import { BEND, BEND_GLSL, bent } from './route.js';
import { bike, input } from './bike.js';
import { getOff, walk, walker } from './walk.js';
import { clearer, thin, halo, mood } from './dread.js';
import { flicker, walkAt, lightUp } from './stranger.js';
import { street, spill, head } from './night.js';
import { place, play, shout } from './sound.js';
import { rockTop } from './viewpoint.js';
import { picture, rnd, FONT } from './paint.js';
import { TV } from './story.js';
import { aged } from './age.js';
import { get } from './sculpted.js';

// ---------- config ----------
const ROCK = 0;                           // it stands on this one of the BOULDERS in js/viewpoint.js: the big one beside the carved stone
const BOX = { w: 1.0, h: 0.61, d: 0.46 }, SCREEN = { w: 0.62, h: 0.48, x: -0.1, y: 0 }, FOOT = 0.065;
const TOP = rockTop(ROCK, BOX.w * 0.8, BOX.d, 0.15, BOX.d / 2);
const AT = { x: TOP.x, z: TOP.z, turn: TOP.turn, base: TOP.y + FOOT - 0.012 }; // the middle of its front (road space), which way it faces, height of its lower edge
const REACH = { front: 2.3, side: 1.6, time: 2.2, hint: 7, lost: 28 }; // how near the walker must come (metres in front of the set and to its side) before the hands go to the knob, seconds that takes; how long the first hint stays, and when the next comes
const FALL = { time: 0.95, away: 3.1, side: 0.2, high: 0.42, roll: 0.4, fov: 50, gaze: 0.55, read: [0.4, 0.82], still: 0.12 }; // seconds to hit the ground; where the head lies then (metres in front of the set, to its right, above the ground), how far it is tilted, how the sight narrows, how far it sinks to the ground when the lamp comes on (metres); then, for the last words, the share of the picture's width the screen fills (on a wide and on an upright picture), and how far the head is still tilted
const TUNE = { from: 0.06, station: [0.42, 0.86], wide: 0.17, sharp: 0.045, hold: 1.1, key: 0.26, drag: 0.85 }; // the knob goes from 0 to 1: where it starts, where the station may lie, how far off it is sensed, how exact it must be, seconds to hold it, speed with keys, share of the range for a drag across the screen
const AFTER = { run: 2.4, fall: 4.6, black: 2.7, off: 0.55, lamp: 4.6, walk: 7.1, words: 17.4, again: 22.2, bell: 11 }; // seconds after the picture is clear: somebody running up from behind, the scream and the fall; then seconds from the start of the fall until the snow that has come back goes out, how long that takes (the picture falls into a line, flares and is gone), until the lamp behind comes on, until somebody walks up (js/stranger.js), until the words come up on the screen, and until the button
const OLD = { // how the years have treated the set (js/age.js)
  wood: { size: 0.3, dirt: 0.75, streaks: 0.6, dust: 0.75, peel: 0.55, under: [0.2, 0.135, 0.085] }, metal: { size: 0.16, dirt: 0.7, streaks: 0.45, dust: 0.5, rust: 0.75 },
  plastic: { size: 0.2, dirt: 0.75, streaks: 0.6, dust: 0.5, rust: 0.25 }, black: { size: 0.2, dirt: 0.3, streaks: 0, dust: 0.7 },
};
const made = await get('tv', !DAY), TONE = 0.7; // from Blender (design/blender/view.py): the set, its two dials
const COLD = new THREE.Color(0.62, 0.82, 1.0);

const group = new THREE.Group(), knob = new THREE.Group();
const u = { ...BEND, uTime: U.uTime, uSignal: { value: 0 }, uClear: { value: 0 }, uWords: { value: 0 }, uBlack: { value: 0 }, uOff: { value: 0 }, uCall: { value: 1 }, uRoll: { value: 0 }, uMap: { value: null }, uCallMap: { value: null } };
let glow = null;

// ---------- what it shows: the viewpoint seen from behind, just now ----------
function paintShow() {
  const W = 1024, H = 768, layer = draw => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); draw(g); return g.getImageData(0, 0, W, H).data; };
  const blob = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const seen = g => {
    const sky = g.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, W * 0.62); sky.addColorStop(0, '#a4a4a4'); sky.addColorStop(0.35, '#6a6a6a'); sky.addColorStop(1, '#141414'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.filter = 'blur(5px)';
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = W / 2 + s * (190 + 330 * rnd(i, 1)), w = 7 + 20 * rnd(i, 2), k = Math.abs(x - W / 2) / 520; g.fillStyle = `rgba(8,8,8,${0.25 + 0.6 * k})`; g.fillRect(x, 0, w, H * (0.6 + 0.12 * k)); blob(g, x, H * 0.12 * rnd(i, 3), 70, 50, `rgba(10,10,10,${0.5 * k})`); }
    const ground = g.createLinearGradient(0, H * 0.58, 0, H); ground.addColorStop(0, 'rgba(60,60,60,0)'); ground.addColorStop(0.2, '#3c3c3c'); ground.addColorStop(1, '#0b0b0b'); g.fillStyle = ground; g.fillRect(0, H * 0.58, W, H);
    // the television, and light falling from it
    const l = g.createRadialGradient(W * 0.5, H * 0.56, 5, W * 0.5, H * 0.56, 210); l.addColorStop(0, 'rgba(255,255,255,0.85)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    g.filter = 'blur(2px)'; g.fillStyle = '#0c0c0c'; g.fillRect(W * 0.55 - 74, H * 0.5 - 14, 148, 112); blob(g, W * 0.55, H * 0.72, 130, 62, '#0c0c0c'); g.fillStyle = '#f2f2f2'; g.fillRect(W * 0.55 - 60, H * 0.5, 100, 78);
    // the rider, stooping towards it, one hand on the knob
    const rx = W * 0.44; g.fillStyle = g.strokeStyle = '#070707'; blob(g, rx + 8, H * 0.445, 25, 31, '#070707');
    g.beginPath(); g.moveTo(rx - 44, H * 0.9); g.bezierCurveTo(rx - 50, H * 0.74, rx - 74, H * 0.56, rx - 16, H * 0.492); g.lineTo(rx + 26, H * 0.492); g.bezierCurveTo(rx + 66, H * 0.54, rx + 46, H * 0.74, rx + 44, H * 0.9); g.fill();
    g.lineCap = 'round'; g.lineWidth = 19; g.beginPath(); g.moveTo(rx + 40, H * 0.54); g.quadraticCurveTo(rx + 70, H * 0.62, rx + 104, H * 0.575); g.stroke();
    g.filter = 'none'; g.resetTransform();
  };
  const a = layer(seen), c = layer(g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `200px Title, ${FONT}`; const size = Math.min(290, 200 * W * 0.84 / Math.max(...TV.end.map(s => g.measureText(s).width))); g.font = `${size}px Title, ${FONT}`; g.lineWidth = size * 0.022; g.strokeStyle = '#fff'; TV.end.forEach((s, i) => { const y = H * 0.5 + (i - (TV.end.length - 1) / 2) * size * 1.12; g.fillText(s, W / 2, y); g.strokeText(s, W / 2, y); }); }); // as large as the screen allows: it is read from the ground, metres away
  const out = new Uint8Array(W * H * 4); for (let i = 0; i < out.length; i += 4) { out[i] = a[i]; out[i + 2] = c[i + 3]; out[i + 3] = 255; }
  const t = new THREE.DataTexture(out, W, H); t.flipY = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ---------- the set ----------
export function buildTv() {
  if (DAY) return; // in the morning it is gone
  const { w, h, d } = BOX, y = AT.base + h / 2, set = new Map(), put = (m, ...g) => { if (!set.has(m)) set.set(m, []); set.get(m).push(...g); };
  const std = o => clearer(new THREE.MeshStandardMaterial(o)), box = (a, b, c, px, py, pz) => new THREE.BoxGeometry(a, b, c).translate(px, py, pz), disc = (r, t, px, py, pz) => new THREE.CylinderGeometry(r, r, t, 40).rotateX(Math.PI / 2).translate(px, py, pz);
  const sx = SCREEN.x, sy = y + SCREEN.y;
  if (made) { const m = made.material(TONE, clearer); for (const [k, py] of [['set', 0], ['knob', 0.146], ['dial', 0.022]]) { const o = new THREE.Mesh(made.parts[k], m); if (k === 'knob') { knob.position.set(0.393, y + py, -0.002); knob.add(o); group.add(knob); } else { o.position.set(k === 'set' ? 0 : 0.393, y + py, k === 'set' ? 0 : -0.002); if (k === 'dial') o.rotation.z = 0.7; group.add(o); } } }
  else {
  const walnut = aged(std({ roughness: 0.5, map: picture(512, 256, (g, a, b) => { // grain runs along the set
    g.fillStyle = '#4a2a15'; g.fillRect(0, 0, a, b);
    for (let i = 0; i < 260; i++) { const yy = rnd(i, 1) * b, lift = 5 * rnd(i, 4); g.strokeStyle = rnd(i, 2) > 0.45 ? `rgba(18,8,3,${0.12 + 0.35 * rnd(i, 3)})` : `rgba(150,92,50,${0.08 + 0.2 * rnd(i, 3)})`; g.lineWidth = 0.6 + 1.8 * rnd(i, 5); const x0 = rnd(i, 6) * a * 0.6; g.beginPath(); g.moveTo(x0, yy); g.bezierCurveTo(x0 + 90, yy + lift, x0 + 180, yy - lift, x0 + 150 + 300 * rnd(i, 7), yy); g.stroke(); }
  }) }), OLD.wood);
  const silver = aged(std({ color: 0x6d665b, roughness: 0.42, metalness: 0.45 }), OLD.metal), pale = aged(std({ color: 0x7a7360, roughness: 0.6 }), OLD.plastic), black = aged(std({ color: 0x08080a, roughness: 0.45 }), OLD.black), chrome = aged(std({ color: 0xa3a19a, roughness: 0.3, metalness: 0.7 }), { ...OLD.metal, size: 0.05 });
  // cabinet, and the foot under it
  put(walnut, box(w, 0.036, d, 0, y + h / 2 - 0.018, -d / 2), box(w, 0.036, d, 0, y - h / 2 + 0.018, -d / 2), box(0.036, h - 0.072, d, -w / 2 + 0.018, y, -d / 2), box(0.036, h - 0.072, d, w / 2 - 0.018, y, -d / 2), box(w * 0.83, 0.042, d * 0.8, 0, y - h / 2 - 0.036, -d * 0.46));
  put(black, box(w * 0.78, 0.018, d * 0.74, 0, y - h / 2 - 0.008, -d * 0.46), box(0.05, 0.01, 0.05, -0.34, y - h / 2 - 0.061, -0.08), box(0.05, 0.01, 0.05, 0.34, y - h / 2 - 0.061, -0.08));
  put(black, box(w - 0.07, h - 0.07, d - 0.1, 0, y, -d / 2 - 0.05)); // everything behind the front
  // the silver mask: a frame that slopes in to the glass
  const ring = (a, b, n, z) => Array.from({ length: 97 }, (_, i) => { const t = i / 96 * Math.PI * 2, c = Math.round(Math.cos(t) * 1e6) / 1e6, s = Math.round(Math.sin(t) * 1e6) / 1e6; return [sx + a * Math.sign(c) * Math.abs(c) ** (2 / n), sy + b * Math.sign(s) * Math.abs(s) ** (2 / n), z]; });
  const rings = [ring(0.361, 0.269, 40, -0.012), ring(0.352, 0.26, 24, -0.004), ring(0.343, 0.251, 14, -0.008), ring(0.306, 0.234, 7, -0.058), ring(0.299, 0.227, 6, -0.064), ring(0.297, 0.225, 6, -0.1)], pos = [], uv = [], index = [];
  rings.forEach((l, j) => l.forEach((p, i) => { pos.push(...p); uv.push(i / 96, j / 5); if (j && i) { const a = j * 97 + i, b = a - 97; index.push(b - 1, b, a - 1, b, a, a - 1); } }));
  const mask = new THREE.BufferGeometry(); mask.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mask.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); mask.setIndex(index); mask.computeVertexNormals(); const mn = mask.attributes.normal; for (let j = 0; j < rings.length; j++) { const a = j * 97, b = a + 96, n = new THREE.Vector3().fromBufferAttribute(mn, a).add(new THREE.Vector3().fromBufferAttribute(mn, b)).normalize(); mn.setXYZ(a, n.x, n.y, n.z); mn.setXYZ(b, n.x, n.y, n.z); } // no seam where the ring closes silver.side = THREE.DoubleSide; put(silver, mask);
  // the right side: a dark strip of small switches, the panel with two dials, and the loudspeaker
  put(black, box(0.056, 0.268, 0.02, 0.292, y + 0.068, -0.024)); put(pale, box(0.056, 0.064, 0.022, 0.292, y + 0.238, -0.016), box(0.142, 0.336, 0.02, 0.393, y + 0.102, -0.02)); put(black, box(0.122, 0.316, 0.012, 0.393, y + 0.106, -0.012));
  const small = picture(64, 300, (g, a, b) => { g.fillStyle = '#060607'; g.fillRect(0, 0, a, b); g.textAlign = 'center'; g.font = '700 9px sans-serif'; ['VOLUME', 'BRIGHT', 'COLOR', 'TINT', 'VERT'].forEach((s, i) => { g.fillStyle = '#8f8f8a'; g.fillText(s, a / 2, 62 + i * 38); g.fillStyle = '#1c1c1e'; g.beginPath(); g.arc(a / 2, 76 + i * 38, 6, 0, 7); g.fill(); }); g.fillStyle = '#1d4a63'; g.beginPath(); g.arc(a / 2, 284, 11, 0, 7); g.fill(); });
  const face = (map, a, b, px, py, pz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(a, b).translate(px, py, pz), aged(std({ map, roughness: 0.6 }), OLD.plastic)); group.add(m); };
  face(small, 0.054, 0.262, 0.292, y + 0.068, -0.0135);
  put(pale, box(0.028, 0.016, 0.012, 0.366, y + 0.222, -0.002)); put(chrome, disc(0.011, 0.014, 0.424, y + 0.222, -0.002)); put(black, box(0.108, 0.018, 0.004, 0.393, y + 0.25, -0.005));
  face(picture(420, 460, (g, a, b) => { g.fillStyle = '#8b8a84'; g.fillRect(0, 0, a, b); for (let i = 0; i < 17; i++) for (const [x0, len] of [[18, 96], [132, 270]]) { const yy = 20 + i * 25.5; g.fillStyle = '#0b0b0b'; g.fillRect(x0, yy, len, 11); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x0, yy + 11, len, 3); } }), 0.2, 0.2, 0.364, y - 0.171, -0.008); put(pale, box(0.206, 0.206, 0.016, 0.364, y - 0.171, -0.0165));
  // two dials: the upper one finds the station
  const dial = (n, first, step) => picture(256, 256, (g, a) => { g.fillStyle = '#0a0a0b'; g.fillRect(0, 0, a, a); g.translate(a / 2, a / 2); g.fillStyle = g.strokeStyle = '#c9c8c0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${n > 14 ? 17 : 27}px sans-serif`; for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * Math.PI * 2); g.fillText(first + i * step, 0, -a * 0.395); g.restore(); } g.lineWidth = 2; g.beginPath(); g.arc(0, 0, a * 0.3, 0, 7); g.stroke(); });
  const wheel = (to, map) => { const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.056, 0.014, 48).rotateX(Math.PI / 2), black), front = new THREE.Mesh(new THREE.CircleGeometry(0.052, 48).translate(0, 0, 0.0075), aged(std({ map, roughness: 0.5 }), OLD.black)), hub = new THREE.Mesh(mergeGeometries([disc(0.029, 0.018, 0, 0, 0.014), box(0.015, 0.056, 0.026, 0, 0, 0.03)]), chrome); to.add(rim, front, hub); };
  knob.position.set(0.393, y + 0.146, -0.002); wheel(knob, dial(12, 2, 1)); const second = new THREE.Group(); second.position.set(0.393, y + 0.022, -0.002); second.rotation.z = 0.7; wheel(second, dial(18, 14, 4)); group.add(knob, second);
  for (const [m, list] of set) group.add(new THREE.Mesh(mergeGeometries(list), m));
  }
  // the glass
  const glass = new THREE.PlaneGeometry(SCREEN.w, SCREEN.h, 16, 12), p = glass.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.028 * (1 - (p.getX(i) / SCREEN.w * 2) ** 2) * (1 - (p.getY(i) / SCREEN.h * 2) ** 2));
  u.uMap.value = paintShow();
  u.uCallMap.value = picture(512, 384, (g, a, b) => { g.fillStyle = '#000'; g.fillRect(0, 0, a, b); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; TV.call.forEach((s, i) => { g.font = `800 66px ${FONT}`; g.fillText(s, a / 2, b / 2 + (i - (TV.call.length - 1) / 2) * 92, a * 0.86); }); }, false);
  const show = new THREE.Mesh(glass, new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: BEND_GLSL + 'varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 mv = viewMatrix * vec4(roadBend((modelMatrix * vec4(position, 1.0)).xyz), 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uSignal, uClear, uWords, uBlack, uOff, uCall, uRoll; uniform sampler2D uMap, uCallMap; varying vec2 vUv; varying float vD;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main(){
        vec2 p = vUv * 2.0 - 1.0; float edge = smoothstep(1.0, 0.95, pow(pow(abs(p.x), 9.0) + pow(abs(p.y), 9.0), 1.0 / 9.0));
        p *= 0.95 + 0.05 * dot(p, p); vec2 q = p * 0.5 + 0.5; float tick = mod(floor(uTime * 20.0), 977.0), line = floor(q.y * 240.0), bad = 1.0 - uSignal;
        float grain = h(floor(q * vec2(300.0, 240.0)) + tick * vec2(7.0, 3.0)), snow = 0.03 + 0.62 * grain * grain * (0.75 + 0.5 * h(vec2(line * 0.13, tick)));
        vec2 s = q; s.x += bad * (0.10 * (h(vec2(line, tick)) - 0.5) + 0.05 * sin(q.y * 11.0 + uTime * 2.3)); s.y = fract(s.y + uRoll); // the lines tear and the picture rolls
        float pic = pow(texture2D(uMap, s).r, 2.0) * 1.15 * (1.0 - uBlack);
        float words = texture2D(uMap, vec2(q.x + 0.004 * (h(vec2(line, tick)) - 0.5), q.y)).b * uWords; pic = mix(pic, 1.25, words);
        float c = mix(snow, pic, smoothstep(0.1, 0.92, uSignal)) + (grain - 0.5) * 0.05;
        float call = texture2D(uCallMap, vec2(q.x + 0.025 * (h(vec2(line, tick)) - 0.5), q.y)).r * step(0.25, h(vec2(line * 0.7, tick + 3.0))); c = mix(c, 0.95, call * uCall * (0.62 + 0.25 * sin(uTime * 1.7)));
        c *= (0.80 + 0.20 * sin(vUv.y * 1508.0 * 0.5)) * (1.0 - 0.45 * dot(p, p) * 0.5) * (0.92 + 0.08 * smoothstep(0.0, 0.1, abs(fract(vUv.y - uTime * 0.11) - 0.5))); // scan lines, dark corners, a slow band
        if (uOff > 0.0) { float shut = smoothstep(0.0, 0.32, uOff), thin = smoothstep(0.42, 1.0, uOff), hy = mix(1.1, 0.012, shut), hx = mix(1.1, 0.0, thin); c = (c * (1.0 - shut) + 1.5 * shut * (1.0 - 0.6 * thin)) * smoothstep(hy + 0.02, hy, abs(p.y)) * smoothstep(hx + 0.05, hx, abs(p.x)) + 0.1 * shut * (1.0 - thin) * exp(-abs(p.y) * 5.0); } // it falls into a bright line, the line into a point
        vec2 g = vUv * vec2(6.0, 4.6); vec2 gi = floor(g), gf = fract(g); gf *= gf * (3.0 - 2.0 * gf); float film = mix(mix(h(gi), h(gi + vec2(1, 0)), gf.x), mix(h(gi + vec2(0, 1)), h(gi + vec2(1, 1)), gf.x), gf.y), rimmed = smoothstep(0.55, 1.05, length(p * vec2(0.9, 0.95)) + 0.35 * (film - 0.5)), speck = step(0.985, h(floor(vUv * vec2(210.0, 160.0)))); c *= 1.0 - 0.6 * rimmed - 0.16 * film - 0.4 * speck; // dust on the glass, thicker in the corners
        gl_FragColor = vec4(max(c, 0.0) * edge * vec3(${COLD.toArray().map(v => (0.35 + 0.65 * v).toFixed(2))}) * 1.15 * exp(-vD * 0.02) + vec3(0.002), 1.0); }` }));
  show.position.set(sx, sy, -0.082); group.add(show);
  group.position.set(AT.x, 0, AT.z); group.rotation.y = AT.turn; group.visible = false; group.traverse(o => { o.frustumCulled = false; });
  glow = halo([0.075, 0.1, 0.12], 4.2); glow.position.set(...inFront(0.25, sx, sy)); glow.visible = false;
  scene.add(group, glow);
}
const point = new THREE.Vector3(); // from the front of the set to road space
export function inFront(away, x, y) { const c = Math.cos(AT.turn), s = Math.sin(AT.turn); return point.set(AT.x + x * c + away * s, y, AT.z - x * s + away * c).toArray(); }

// ---------- getting there, tuning, and what comes in ----------
export const tv = { stage: 'off', time: 0, dial: TUNE.from, station: TUNE.station[0] + Math.random() * (TUNE.station[1] - TUNE.station[0]), signal: 0 }; // stages: off, call, walk, near, tune, clear, fall, over
let rang = false, go = false, told = '', turned = 0, finger = null, lastX = 0, held = 0, seen = 0, near = 0, close = 0, down = 0, fallen = 0, found = 0; // found: 0 to 1, how near the walker is
addEventListener('keydown', e => { if (!e.repeat && ['Space', 'Enter'].includes(e.code)) go = true; });
addEventListener('pointerdown', e => { if (tv.stage === 'off' || e.target.closest?.('button')) return; finger = e.pointerId; lastX = e.clientX; });
addEventListener('pointermove', e => { if (e.pointerId !== finger) return; turned += (e.clientX - lastX) / view.wide; lastX = e.clientX; });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === finger) finger = null; });

const stage = name => { tv.stage = name; tv.time = 0; go = false; turned = 0; };
const from = new THREE.Vector3(), to = new THREE.Vector3(), aim = new THREE.Vector3(), way = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), lean = new THREE.Vector3(), SIGHT = camera.fov;
const midY = AT.base + BOX.h / 2;
export function filmTv(dt, t, hud) { // call every frame after the ride has ended, once the camera is where the rider's head is
  if (DAY) { if (bike.speed < 0.2 && tv.stage === 'off') { stage('over'); hud.over(); } return; }
  tv.time += dt;
  if (tv.stage === 'off') { if (bike.speed > 0.2) return; stage('call'); hud.offer(TV.off, () => { go = true; }); }
  if (tv.stage === 'over' && !rang && tv.time > AFTER.bell) { rang = true; play('bell', 0.06, -0.7, 0.93, 0.9); } // when one thinks it is over
  if (tv.stage === 'walk') {
    walk(dt); const dx = walker.x - AT.x, dz = walker.z - AT.z, s = Math.sin(AT.turn), c = Math.cos(AT.turn), front = dx * s + dz * c, side = dx * c - dz * s; found = smooth(18, 2, Math.hypot(dx, dz));
    const tell = tv.time < 1 ? '' : tv.time < REACH.hint ? TV.walk : tv.time > REACH.lost ? TV.lost : ''; if (tell !== told) hud.hint(told = tell);
    if (front > 0 && front < REACH.front && Math.abs(side) < REACH.side) { stage('near'); hud.hint(''); }
  }
  if (tv.stage === 'near' && tv.time > REACH.time) { stage('tune'); hud.hint(TV.tune); }
  const afoot = tv.stage !== 'call'; if (afoot) { camera.position.copy(walker.pos); camera.quaternion.copy(walker.quat); }
  if (tv.stage === 'tune') tune(dt, hud);
  if (tv.stage === 'clear') {
    if (tv.time > AFTER.run && tv.time - dt <= AFTER.run) { place.chase.left = place.chase.length = AFTER.fall - AFTER.run - 0.1; place.chase.side = 1; place.chase.near = 0.25; } // nothing to see yet: only heard
    if (tv.time > AFTER.fall) { stage('fall'); shout(); mood.fear = 1; place.tv.scare = true; }
  }
  if (tv.stage === 'fall') { mood.fear = 1; goOut(dt); u.uWords.value = smooth(AFTER.words, AFTER.words + 1.4, tv.time); if (down < FALL.time && down + dt >= FALL.time) { play('knock', 0.55, 0, 0.42, 0.1); play('rustle', 0.4, 0.2, 0.8, 0.1); } if (tv.time > AFTER.again) { stage('over'); hud.over(); } }
  // the eyes find it, then the feet
  seen = Math.min(1, seen + dt / 2.6); if (afoot && tv.stage !== 'walk') near = Math.min(1, near + dt / REACH.time); if (tv.stage === 'clear' || tv.stage === 'fall' || tv.stage === 'over') close = Math.min(1, close + dt / 5);
  const k = smooth(0, 1, near), c = smooth(0, 1, close), half = Math.tan(SIGHT * Math.PI / 360), fit = w => Math.max(w / 2 / (half * camera.aspect), w * 0.42 / half), away = THREE.MathUtils.lerp(Math.max(0.95, fit(BOX.w * 1.14)), fit(SCREEN.w * 1.2), c), cx = SCREEN.x * c;
  from.copy(camera.position); bent(...inFront(away, cx, midY + 0.05 * (1 - c)), to); bent(...inFront(0, cx - 2.1 * (1 - k), midY + 0.5 * (1 - k)), aim); // at first the eyes rest between the slab and the set
  camera.position.lerpVectors(from, to, k); camera.position.y = THREE.MathUtils.lerp(from.y, to.y, k * k);
  way.setFromRotationMatrix(M.lookAt(camera.position, aim, UP)); camera.quaternion.slerp(way, afoot ? k : 0.8 * smooth(0, 1, seen));
  if (tv.stage === 'call' && go) { if (tv.time > 0.6) { inFront(1.2, 0, 0); getOff(point.x, point.z); stage('walk'); hud.offer(''); } else go = false; } // now that the camera is where the rider looks
  if (tv.stage === 'fall' || tv.stage === 'over') lieDown(dt, t);
  if (tv.stage === 'fall' || tv.stage === 'over') { fallen += dt; walkAt(fallen - AFTER.walk, inFront); }
  place.tv.near = Math.max(0.3 * seen, afoot ? 0.3 + 0.4 * found : 0, k) * (1 - 0.85 * smooth(AFTER.lamp - 1.2, AFTER.lamp, fallen)); // the tune dies away before the lamp comes on
}
function goOut(dt) { // the station is lost again: snow, then the tube dies
  const k = (tv.time - AFTER.black) / AFTER.off;
  if (k < 1) { tv.signal = 0; u.uOff.value = Math.max(0, k); place.tv.snow = k < 0.3 ? smooth(0, 0.3, tv.time) : 0; if (k >= 0 && tv.time - dt < AFTER.black) { play('knock', 0.3, 0, 0.7, 0.1); play('snap', 0.12, 0, 1.5); } }
  else { tv.signal = u.uSignal.value = u.uBlack.value = 1; u.uOff.value = place.tv.snow = 0; }
}
function lieDown(dt, t) { // backwards, down onto the stones; from there the set stands high up on its rock
  down += dt;
  const f = Math.min(1, down / FALL.time), k = smooth(0, 1, f), after = Math.max(0, down - FALL.time), jolt = after > 0 ? Math.exp(-after * 5) * Math.sin(after * 15) : 0;
  bent(...inFront(FALL.away + 0.8 * smooth(1.2, 0.6, camera.aspect), FALL.side, FALL.high), to); // a little farther off on a tall screen
  from.copy(camera.position);
  camera.position.lerpVectors(from, to, k); camera.position.y = THREE.MathUtils.lerp(from.y, to.y, f * f) + 0.05 * Math.abs(jolt) + 0.008 * Math.sin(t * 2.4) * smooth(0, 1, after); // chest heaving
  const read = smooth(AFTER.words - 2.6, AFTER.words + 1.2, fallen); // the eyes go back to the screen and see nothing else
  bent(...inFront(0, SCREEN.x * (0.4 + 0.6 * read), midY - (0.06 + FALL.gaze * smooth(AFTER.lamp, AFTER.lamp + 3, fallen)) * (1 - read)), aim);
  const roll = THREE.MathUtils.lerp(FALL.roll, FALL.still, read) * smooth(0.15, 1, f) + 0.1 * jolt + 0.015 * Math.sin(t * 0.9); lean.set(aim.z - camera.position.z, 0, camera.position.x - aim.x).normalize().multiplyScalar(Math.sin(roll)).addScaledVector(UP, Math.cos(roll));
  camera.quaternion.setFromRotationMatrix(M.lookAt(camera.position, aim, lean)); camera.rotateX(0.55 * Math.sin(Math.PI * f) * (1 - 0.3 * f) + 0.05 * jolt); // the eyes are thrown up to the sky on the way
  const share = THREE.MathUtils.lerp(FALL.read[1], FALL.read[0], smooth(0.7, 1.4, camera.aspect)), tight = 360 / Math.PI * Math.atan(SCREEN.w / 2 / share / camera.position.distanceTo(aim) / camera.aspect);
  const fov = THREE.MathUtils.lerp(SIGHT + (FALL.fov - SIGHT) * smooth(0.4, 3.5, after), tight, read); if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
function tune(dt, hud) {
  const keys = input.keys, by = ((keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0)) * TUNE.key * dt + turned * TUNE.drag; turned = 0;
  tv.dial = THREE.MathUtils.clamp(tv.dial + by, 0, 1);
  const off = tv.dial - tv.station; tv.signal = 0.38 * Math.exp(-((off / TUNE.wide) ** 2)) + 0.62 * Math.exp(-((off / TUNE.sharp) ** 2));
  if (tv.signal > 0.6 && Math.abs(by) < 0.0008) tv.dial -= off * Math.min(1, dt * 3); // the knob falls into place
  held = tv.signal > 0.72 ? held + dt : 0;
  if (held > TUNE.hold) { stage('clear'); tv.signal = 1; hud.hint(''); }
}
export function updateTv(dt, t, z) { // call last: it borrows the light of the road lamps, all of them far behind by now
  if (DAY) return;
  const left = z - AT.z; group.visible = glow.visible = left < 110;
  if (!group.visible) return;
  u.uSignal.value += (tv.signal - u.uSignal.value) * Math.min(1, dt * 6);
  const bad = 1 - u.uSignal.value; u.uRoll.value = tv.signal === 1 || tv.stage === 'fall' ? u.uRoll.value * Math.exp(-dt * 5) : bad > 0.3 ? (u.uRoll.value + dt * 0.45 * bad) % 1 : u.uRoll.value * Math.exp(-dt * 4);
  u.uCall.value = tv.stage === 'off' || tv.stage === 'call' || tv.stage === 'walk' || tv.stage === 'near' ? 1 : Math.max(0, u.uCall.value - dt * 0.7);
  knob.rotation.z = -tv.dial * 4.9 + 2.45;
  const pulse = 0.88 + 0.07 * Math.sin(t * 5.3) + 0.05 * Math.sin(t * 8.1 + 1); // a tired tube, well under three beats a second
  glow.material.uniforms.uOn.value = pulse * (1 - 0.85 * smooth(0, 1, near));
  const by = smooth(105, 65, left), away = tv.stage !== 'off' && tv.stage !== 'call'; flicker(t, down > 0 ? fallen - AFTER.lamp : null, smooth(100, 15, left));
  if (!lightUp(by) || away) { const l = away ? spill : street; l.color.copy(COLD); l.distance = 34; l.decay = 1.5; l.intensity = 2.6 * pulse * (1 - 0.8 * Math.max(u.uBlack.value, smooth(0.5, 1, u.uOff.value))); bent(...inFront(0.75, SCREEN.x, midY + 0.1), l.position); } // once the rider has left the bicycle, the light of its handlebars belongs to the screen; until then the two take turns
  head.intensity *= 1 - 0.86 * smooth(0, 1, near); // the dark closes in; only the screen is left
  place.tv.signal = tv.stage === 'fall' ? 1 : u.uSignal.value; // the tune goes on behind the snow
}
