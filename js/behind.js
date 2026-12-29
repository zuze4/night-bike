// Three things near the end that have no face: a motorcycle that comes up from behind, its yellow lamp throwing the rider's shadow far up the road, and the moment it is alongside the light dies and only the sound goes by, and a moment when the bicycle nearly goes over for no reason, and a tree that comes down ahead.
// js/story.js says where (PURSUIT, STUMBLE, TIMBER); js/sound.js makes the engine from place.engine and place.passed.
import * as THREE from 'three';
import { DAY, START_Z, smooth } from './config.js';
import { scene } from './core.js';
import { BEND, BEND_GLSL } from './route.js';
import { chaser, NO_MIRROR } from './night.js';
import { place, play } from './sound.js';
import { mood, MIST } from './dread.js';
import { bike } from './bike.js';
import { upset } from './balance.js';
import { PURSUIT, STUMBLE, TIMBER } from './story.js';

// ---------- config ----------
const CHASE = { time: 8.5, away: 7.5, still: 2.2, fear: 0.75 }; // seconds from the first far sound until it is beside the rider; seconds until it has died away ahead; seconds of dead silence after that; how much it frightens
const LURCH = { side: 1, fear: 0.6, skid: 0.4 };     // which way the bar is wrenched, how much it frightens, how loud the tyres are

const FELL = { gain: 1.75, pan: 0.08, echo: 0.6, hush: 7, hit: 4.4, fear: 0.7 }; // the tree: loudness, side, echo, seconds of silence it leaves, seconds from the first crack until it hits the ground, how much that frightens
const BEAM = { color: [0.52, 0.25, 0.035], from: 0.25, full: 0.86, dies: 0.9, far: 62, side: [0.08, 1.7], long: 46 }; // the lamp behind: its colour on the road, how far into CHASE.time it is first seen, is brightest and begins to die (it is out when the machine is alongside), metres behind at first, metres to the right far off and alongside, how much of the road ahead it lies on
let beam = null;
export function buildBehind() {
  if (DAY) return;
  beam = new THREE.Mesh(new THREE.PlaneGeometry(13, BEAM.long, 10, 44).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { ...BEND, uC: { value: new THREE.Color(...BEAM.color) }, uOn: { value: 0 }, uL: { value: new THREE.Vector3() }, uMe: { value: new THREE.Vector3() } }, // uL: the lamp, uMe: the rider (x, z) and the pedals
    vertexShader: BEND_GLSL + 'varying vec2 vP; varying float vD; void main(){ vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; vP = w.xz; vec4 mv = viewMatrix * vec4(roadBend(w), 1.0); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: MIST + `uniform vec3 uC, uL, uMe; uniform float uOn; varying vec2 vP; varying float vD;
      float bone(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 d = b - a, q = p - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(ra, rb, h); }
      void main(){ vec2 v = vP - uL.xz; float a = -v.y, far = uL.z - uMe.y, r = length(v), k = far / max(a, 0.1), s = 0.12 * sin(uMe.z);
        vec2 c = vec2(v.x * k - (uMe.x - uL.x), uL.y * (1.0 - k)); // where the ray to this spot passed the rider: across, and how high
        float d = min(bone(c, vec2(0.0, 0.0), vec2(0.0, 0.7), 0.03, 0.03), min(bone(c, vec2(0.12, 0.3 + s), vec2(0.1, 0.95), 0.06, 0.1), bone(c, vec2(-0.12, 0.3 - s), vec2(-0.1, 0.95), 0.06, 0.1)));
        d = min(d, min(bone(c, vec2(0.0, 0.95), vec2(0.0, 1.4), 0.18, 0.2), bone(c, vec2(-0.36, 1.0), vec2(0.36, 1.0), 0.035, 0.035)));
        float lit = smoothstep(-0.03, 0.05 + 0.004 * a, d) * step(0.0, a - far), g = 0.5 + 0.9 * mistNoise(vec3(vP * vec2(5.0, 3.0), 1.0)) * mistNoise(vec3(vP * 0.7, 2.0));
        gl_FragColor = vec4(uC * uOn * lit * g * smoothstep(0.86, 0.985, a / r) * smoothstep(6.4, 4.6, abs(vP.x)) / (1.0 + pow(r / 26.0, 2.0)) * smoothstep(${BEAM.long.toFixed(1)}, 18.0, a - far) * exp(-vD * 0.02), 1.0); }` }));
  beam.renderOrder = 1; beam.layers.set(NO_MIRROR); beam.frustumCulled = beam.visible = false; scene.add(beam);
}
function shineOn(k, x, z) { // k: how far the machine has come, 0 to 1
  const on = smooth(BEAM.from, BEAM.full, k) ** 1.6 * (1 - smooth(BEAM.dies, 1, k)) * (0.96 + 0.04 * Math.sin(t * 13) * Math.sin(t * 4.1)); chaser.on = on; beam.visible = on > 0; if (!on) return;
  chaser.x = x + BEAM.side[0] + (BEAM.side[1] - BEAM.side[0]) * k ** 12 + 0.06 * Math.sin(t * 1.3); chaser.z = z + 1.4 + BEAM.far * (1 - k) ** 1.15;
  const u = beam.material.uniforms; u.uOn.value = on; u.uL.value.set(chaser.x, chaser.y, chaser.z); u.uMe.value.set(x, z - 0.2, bike.pedal); beam.position.set(0, 0.016, z - BEAM.long / 2 - 0.5);
}

let cracked = -START_Z > TIMBER, falling = 0;
let engine = -START_Z > PURSUIT ? 2 : 0, t = engine ? CHASE.still : 0, stumbled = -START_Z > STUMBLE; // engine: 0 not yet, 1 coming, 2 gone, 3 going away ahead
export const behind = { get engine() { return engine; }, get stumbled() { return stumbled; }, get cracked() { return cracked; } }; // for trying things out
export function updateBehind(dt, z, x = 0) {
  if (engine === 0 && -z >= PURSUIT) { engine = 1; t = 0; }
  if (engine === 1) {
    t += dt; const k = Math.min(1, t / CHASE.time); place.engine = k; mood.fear = Math.max(mood.fear, CHASE.fear * smooth(0.45, 1, k));
    if (beam) shineOn(k, x, z); if (k === 1) { engine = 3; t = 0; }
  } else if (engine === 3) {
    t += dt; place.passed = Math.min(1, t / CHASE.away);
    if (place.passed === 1) { engine = 2; t = 0; place.engine = place.passed = 0; place.owl.hush = 1; } // not a sound
  } else if (engine === 2 && t < CHASE.still) { t += dt; if (t >= CHASE.still) place.owl.hush = 0; }
  if (!cracked && -z >= TIMBER) { cracked = true; falling = FELL.hit; place.hush = Math.max(place.hush, FELL.hush); play('timber', FELL.gain, FELL.pan, 1, FELL.echo); mood.fear = Math.max(mood.fear, 0.35); }
  if (falling > 0) { falling -= dt; if (falling <= 0) mood.fear = Math.max(mood.fear, FELL.fear); }
  if (!stumbled && -z >= STUMBLE) { stumbled = true; if (bike.speed > 1) { upset(LURCH.side); play('skid', LURCH.skid * Math.min(1, bike.speed / 6), 0, 0.92, 0.1); mood.fear = Math.max(mood.fear, LURCH.fear); } }
}
