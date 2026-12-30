// The real road from the gate to the km 30 viewpoint, traced from the park map: its turns, its climbs and dips.
// The game itself works in "road space": x is metres to the right of the centre line, y is height above the road, and
// -z is metres ridden. Only when something is drawn does roadBend() lay it along the real curve, as seen by the rider.
import * as THREE from 'three';
import { ROUTE_LEN } from './config.js';

// ---------- config ----------
// Points along the yellow line on the map (map pixels, y down); the whole line is scaled to ROUTE_LEN metres.
const MAP = [[75, 100], [120, 82], [180, 55], [235, 95], [310, 165], [370, 178], [480, 140], [590, 120], [635, 145], [600, 185], [540, 192], [537, 240], [595, 285], [650, 275], [715, 215], [860, 170], [912, 165], [905, 213], [830, 247], [765, 310]];
const TIGHTEST = 1 / 48;                  // sharpest turn, one over metres of radius
const SOFTEN = 16;                        // metres over which a turn begins and ends
const WEAVE = 1 / 150;                    // small turns between the big ones, too small for the map
const LONG = [[1180, 1900], [3480, 4080]]; // except on the long straights over the hills
const STRAIGHT = [110, 130];              // kept straight at the gate and before the viewpoint
// [metres ridden, height]: a mountain road that keeps dropping into dips and climbing out steeper
const HEIGHTS = [[0, 0], [90, 0], [300, 7], [480, 0], [760, 12], [1000, 8], [1230, 22], [1390, 4], [1600, 31], [1760, 20], [1950, 34], [2250, 46], [2450, 40], [2750, 58], [3000, 52], [3250, 66], [3490, 72], [3660, 53], [3870, 80], [4050, 70], [4300, 88], [4550, 83], [4800, 98], [4890, 100], [9999, 100]];
// Short crests and dips on top of that: [metres ridden, metres up (or down), metres to each side]. The road drops out of sight behind a crest, and so does whatever stands there.
const ROLLS = [[395, 3.2, 34], [700, -3, 30], [905, 4, 34], [1095, -3.5, 30], [1185, 3.6, 28], [1500, -3.4, 30], [1850, 4.4, 34], [2100, -4, 32], [2180, 4.2, 30], [2360, -3.6, 30], [2560, 4, 32], [2830, -4.6, 34], [2915, 4.2, 30], [3120, -3.6, 30], [3330, 3.8, 32], [3560, -3.2, 28], [4000, 3.6, 34], [4170, -4.4, 32], [4245, 3.8, 28], [4470, -3.4, 30], [4640, 4, 32]];
const BEFORE = 260, AFTER = 260, WIDE = 1024; // metres of straight road added at both ends; width of the table

// ---------- the table: one entry a metre ----------
const N = ROUTE_LEN + BEFORE + AFTER, turn = new Float32Array(N);
{
  const curve = new THREE.CatmullRomCurve3(MAP.map(([x, y]) => new THREE.Vector3(x, 0, y)), false, 'centripetal');
  curve.arcLengthDivisions = 2000;
  const a = new THREE.Vector3(), raw = new Float32Array(ROUTE_LEN);
  let last = null;
  for (let i = 0; i < ROUTE_LEN; i++) {
    curve.getTangentAt(i / (ROUTE_LEN - 1), a);
    const h = Math.atan2(a.x, -a.z);
    if (last !== null) raw[i] = Math.atan2(Math.sin(h - last), Math.cos(h - last));
    last = h;
  }
  for (let i = 0; i < ROUTE_LEN; i++) {
    let sum = 0, w = 0;
    for (let j = -SOFTEN * 2; j <= SOFTEN * 2; j++) { const g = Math.exp(-((j / SOFTEN) ** 2) * 2); sum += g * (raw[i + j] || 0); w += g; }
    const ends = THREE.MathUtils.smoothstep(i, STRAIGHT[0], STRAIGHT[0] + 50) * THREE.MathUtils.smoothstep(ROUTE_LEN - i, STRAIGHT[1], STRAIGHT[1] + 50);
    const calm = LONG.reduce((v, [a, b]) => v * (1 - THREE.MathUtils.smoothstep(i, a, a + 60) * (1 - THREE.MathUtils.smoothstep(i, b - 60, b))), 1);
    sum += w * WEAVE * calm * (Math.sin(i * 0.031) * 0.65 + Math.sin(i * 0.0173 + 1) * 0.5);
    turn[i + BEFORE] = TIGHTEST * Math.tanh(sum / w * ends / TIGHTEST);
  }
}
const heightAt = s => {
  let i = 0; while (i < HEIGHTS.length - 2 && s > HEIGHTS[i + 1][0]) i++;
  const [a, ha] = HEIGHTS[i], [b, hb] = HEIGHTS[i + 1], t = THREE.MathUtils.clamp((s - a) / (b - a), 0, 1);
  let y = ha + (hb - ha) * (0.5 - 0.5 * Math.cos(Math.PI * t)); for (const [at, up, w] of ROLLS) { const k = (s - at) / w; if (k > -3 && k < 3) y += 0.8 * up * Math.exp(-k * k); }
  return y;
};
const rows = Math.ceil(N / WIDE), table = new Float32Array(WIDE * rows * 4); // x, z, heading, height
for (let i = 0, x = 0, z = BEFORE, h = 0; i < N; i++) {
  table.set([x, z, h, heightAt(i - BEFORE)], i * 4);
  h += turn[i]; x += Math.sin(h); z -= Math.cos(h);
}

// ---------- shared with every shader ----------
const shared = o => { o.clone = () => o; return o; }; // three.js copies uniforms for each material; these must stay one and the same
const path = shared(new THREE.DataTexture(table, WIDE, rows, THREE.RGBAFormat, THREE.FloatType));
path.needsUpdate = true;
const eye = shared(new THREE.Vector4(0, 0, 0, 0)), rise = shared(new THREE.Vector2(0, 1)), beam = shared(new THREE.Vector3(0, -1, 1)), bulb = shared(new THREE.Vector4(0, 0, 0, 0)), man = shared(new THREE.Vector4(0, 0, 0, 0)), manWay = shared(new THREE.Vector4(1, 0, 0, 0)), dawn = shared(new THREE.Vector4(0, 1, 0, 0)), dawnCol = shared(new THREE.Vector3(1, 0.62, 0.26));
const DRIFT = 32, drift = new THREE.Data3DTexture(Uint8Array.from({ length: DRIFT ** 3 }, () => Math.random() * 256), DRIFT, DRIFT, DRIFT); // chance numbers for the drifts of the fog (mistNoise() in js/dread.js): looked up, as working them out for every dot of every leaf took a quarter of the time
drift.format = THREE.RedFormat; drift.minFilter = drift.magFilter = THREE.LinearFilter; drift.wrapS = drift.wrapT = drift.wrapR = THREE.RepeatWrapping; drift.unpackAlignment = 1; drift.needsUpdate = true;
export const BEND = { uDrift: { value: drift }, uPath: { value: path }, uEye: { value: eye }, uRise: { value: rise }, uBeam: { value: beam }, uBulb: { value: bulb }, uMan: { value: man }, uManWay: { value: manWay }, uDawn: { value: dawn }, uDawnCol: { value: dawnCol }, uDapple: { value: shared(new THREE.Vector2(0, 0)) } }; // uDawn: where the sun is and how golden the mist is before it (js/home.js)
// uMan, uManWay: whose shadow falls at the end (js/stranger.js); uBeam: which way the bicycle's lamp points, seen from above, and how thick the fog is just now; uBulb: where the nearest standing lamp is drawn, and its strength; eye: x, z, heading, height; rise.y is -1 while the reflection is drawn
export const BEND_GLSL = `
  uniform highp sampler2D uPath; uniform vec4 uEye; uniform vec2 uRise;
  float roadTurn;
  vec3 roadBend(vec3 p){
    float f = clamp(-p.z + ${BEFORE.toFixed(1)}, 0.0, ${(N - 2).toFixed(1)}); int i = int(f), j = i + 1;
    vec4 a = texelFetch(uPath, ivec2(i % ${WIDE}, i / ${WIDE}), 0), b = texelFetch(uPath, ivec2(j % ${WIDE}, j / ${WIDE}), 0), m = mix(a, b, f - float(i));
    float k = b.z - a.z, x = p.x; if (k * x > 0.9) x = 0.9 / k; // never past the middle of a turn
    vec2 d = m.xy + vec2(cos(m.z), sin(m.z)) * x - uEye.xy; float c = cos(uEye.z), s = sin(uEye.z);
    roadTurn = m.z - uEye.z;
    return vec3(d.x * c + d.y * s, p.y + (m.w - uEye.w) * uRise.y, d.y * c - d.x * s + uRise.x);
  }
`;
// every built-in material is laid along the road, unless it defines NO_BEND (the bicycle under the rider)
Object.assign(THREE.ShaderChunk, {
  fog_pars_vertex: '#ifndef NO_BEND\n' + BEND_GLSL + '#endif\n' + THREE.ShaderChunk.fog_pars_vertex,
  project_vertex: `
    vec4 mvPosition = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition;
    #endif
    vec4 roadPos = modelMatrix * mvPosition;
    #ifdef NO_BEND
      mvPosition = viewMatrix * roadPos;
    #else
      vec3 bentPos = roadBend(roadPos.xyz);
      mvPosition = viewMatrix * vec4(bentPos, 1.0);
      #if (defined(LAMBERT) || defined(PHONG) || defined(STANDARD)) && !defined(FLAT_SHADED)
        vec3 rn = vNormal * mat3(viewMatrix); float rc = cos(roadTurn), rs = sin(roadTurn);
        vNormal = mat3(viewMatrix) * vec3(rn.x * rc - rn.z * rs, rn.y, rn.x * rs + rn.z * rc);
      #endif
    #endif
    gl_Position = projectionMatrix * mvPosition;`,
});
for (const k of ['basic', 'lambert', 'phong', 'standard', 'physical']) Object.assign(THREE.ShaderLib[k].uniforms, BEND);

// ---------- the same in JavaScript ----------
const at = { x: 0, z: 0, h: 0, y: 0, k: 0 };
function look(z) {
  const f = THREE.MathUtils.clamp(-z + BEFORE, 0, N - 2), i = Math.floor(f), t = f - i, a = i * 4, b = a + 4;
  at.x = table[a] + (table[b] - table[a]) * t; at.z = table[a + 1] + (table[b + 1] - table[a + 1]) * t;
  at.h = table[a + 2] + (table[b + 2] - table[a + 2]) * t; at.y = table[a + 3] + (table[b + 3] - table[a + 3]) * t; at.k = turn[i];
  return at;
}
export const turnAt = z => look(z).k;       // how hard the road turns: positive to the right, one over metres of radius
export const slopeAt = z => { look(z - 2); const y = at.y; look(z + 2); return (y - at.y) / 4; }; // metres up for each metre ahead
export function mapAt(s, out) { look(-s); out.x = at.x; out.z = at.z; out.h = at.h; return out; } // the road as seen from above, after s metres
export const headingAt = z => look(z).h;
export function setEye(z) { look(z); eye.set(at.x, at.z, at.h, at.y); rise.x = z; } // call before anything is placed
export const mirrored = on => { rise.y = on ? -1 : 1; };
export function bent(x, y, z, out) { // where a point in road space is drawn
  look(z);
  const dx = at.x + Math.cos(at.h) * x - eye.x, dz = at.z + Math.sin(at.h) * x - eye.y, c = Math.cos(eye.z), s = Math.sin(eye.z);
  return out.set(dx * c + dz * s, y + at.y - eye.w, dz * c - dx * s + rise.x);
}
export function turnRoad() { // the same road from its other end
  const t = table.slice(), k = turn.slice(); for (let i = 0; i < N; i++) { const o = (N - 1 - i) * 4; table[i * 4] = t[o]; table[i * 4 + 1] = t[o + 1]; table[i * 4 + 2] = t[o + 2] + Math.PI; table[i * 4 + 3] = t[o + 3]; turn[i] = -k[N - 1 - i]; }
  path.needsUpdate = true;
}
export const dipAt = z => { look(z + 70); let y = at.y; look(z - 70); y += at.y; look(z - 12); return y / 2 - at.y; }; // how many metres the road just ahead lies below the road around it
export const END_HEADING = table[(N - 1) * 4 + 2];
