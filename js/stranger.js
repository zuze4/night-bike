// The very end: the rider lies in front of the television, and the broken lamp in the car park behind them comes on. Somebody walks up and stops beside them.
// Nobody is ever drawn: only a blurred shadow that the lamp throws past the rider, over the stones, the boulder and the set. It is worked out for every lit point in the shader.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GOAL_Z, hill, smooth } from './config.js';
import { scene } from './core.js';
import { BEND, bent } from './route.js';
import { street, addLamp } from './night.js';
import { streetLamp } from './streetlamp.js';
import { clearer, thin } from './dread.js';
import { place, play, hardStep, besideYou } from './sound.js';

// ---------- config ----------
const LAMP = { x: 9.2, z: GOAL_Z - 13.2, high: 5.4, arm: 1.7, turn: 3.3, power: 620, reach: 60, color: new THREE.Color(0xffa850), bulb: new THREE.Color(9, 5.2, 2.1) }; // the pole in the car park, like the ones along the road; turn: where its arm points
// How bright the broken lamp is: [seconds, 0 to 1], over and over from the moment it comes in sight; and after the fall, once: it catches, and fails twice while somebody is walking up. It stumbles less than three times a second.
const BROKEN = [[0, 0], [0.1, 0.7], [0.4, 0.6], [0.5, 0.04], [1, 0.06], [1.1, 1], [2.7, 0.92], [2.8, 0.2], [3.25, 0.25], [3.35, 0.9], [3.9, 0.8], [4, 0], [5.9, 0], [6, 0.45], [6.35, 0.4], [6.45, 0], [7.2, 0], [7.3, 1], [9.4, 0.9], [9.5, 0.1], [10, 0.12], [10.1, 0.75], [10.5, 0.6], [10.6, 0], [12.2, 0]];
const CATCH = [[0, 0], [0.12, 0.5], [0.32, 0.45], [0.45, 0.05], [0.95, 0.05], [1.08, 0.8], [1.45, 0.72], [1.62, 0.28], [1.95, 0.32], [2.3, 1], [4.6, 0.95], [4.7, 0.06], [5.3, 0.06], [5.4, 1], [7.1, 0.95], [7.2, 0.05], [7.9, 0.05], [8, 1], [12.4, 0.95], [12.5, 0.25], [12.9, 0.3], [13, 1]];
const MAN = { from: [10.5, 4.6], to: [2.6, 0.62], steps: 8, every: 0.74, sway: 0.07 }; // where they come from and where they stop (metres in front of the set, metres to its right); number of steps, seconds each; how far the body rocks
const BLUR = { soft: 0.15, more: 0.015, dark: 0.96 }; // the shadow: how blurred it is in metres, how much more with every metre it falls, and how dark
const BREATHS = { after: 0.7, every: 2.8, count: 7 }; // when they have stopped they are heard breathing
const TILT = { after: 1.3, time: 2.6, most: 0.3 }; // then the head leans slowly to one side: seconds after they stop, how long it takes, radians

// ---------- the shadow in every lit material ----------
THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace('#if NUM_POINT_LIGHTS > 0', `#if NUM_POINT_LIGHTS > 0
  uniform vec4 uMan, uManWay; // the feet as drawn and how dark; which way is their right (x, z), the step (-1 to 1), the lean of the head
  float limbOf(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 d = b - a, q = p - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(ra, rb, h); }
  float bothOf(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
  float manShade(vec3 at, vec3 light){
    if (uMan.w <= 0.0) return 1.0;
    mat3 view = mat3(viewMatrix); vec3 p = (at - viewMatrix[3].xyz) * view - uMan.xyz, l = (light - viewMatrix[3].xyz) * view - uMan.xyz, r = vec3(uManWay.x, 0.0, uManWay.y), n = vec3(-r.z, 0.0, r.x);
    float a = dot(p, n), b = dot(l, n); if (a * b >= 0.0) return 1.0;
    vec3 m = mix(p, l, a / (a - b)); vec2 q = vec2(dot(m, r), m.y); if (abs(q.x) > 1.2 || q.y > 2.5) return 1.0;
    float s = uManWay.z, soft = ${BLUR.soft.toFixed(3)} + ${BLUR.more.toFixed(3)} * distance(p, m);
    vec2 c = q; c.x -= ${MAN.sway.toFixed(3)} * s * smoothstep(0.0, 1.0, q.y); // the body rocks from one foot to the other
    float d = bothOf(limbOf(c, vec2(0.0, 0.1), vec2(0.0, 0.75), 0.24, 0.27), limbOf(c, vec2(0.0, 0.75), vec2(0.0, 1.16), 0.27, 0.2), 0.12); // one heavy shape, no arms or legs to be made out
    vec2 h = c - vec2(0.0, 1.3); float t = uManWay.w, ct = cos(t), st = sin(t); h = vec2(h.x * ct - h.y * st, h.x * st + h.y * ct); // the head leans over
    d = bothOf(d, limbOf(h, vec2(0.0, 0.0), vec2(0.0, 0.26), 0.11, 0.135), 0.1);
    return mix(1.0, smoothstep(-soft, soft, d), uMan.w * ${BLUR.dark.toFixed(2)});
  }`);
{
  const k = 'light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );', s = THREE.ShaderChunk.lights_pars_begin;
  if (!s.includes(k)) console.warn('three.js has changed: no shadow at the end'); THREE.ShaderChunk.lights_pars_begin = s.replace(k, k + ' light.color *= manShade( geometryPosition, pointLight.position );');
}

// ---------- the lamp ----------
const bulb = thin(new THREE.MeshBasicMaterial({ color: 0x050403 })), DARK = new THREE.Color(0x050403), hung = new THREE.Vector3(LAMP.x + LAMP.arm * Math.cos(LAMP.turn), LAMP.high, LAMP.z - LAMP.arm * Math.sin(LAMP.turn));
export function buildStranger() {
  const wood = clearer(new THREE.MeshLambertMaterial({ color: 0x5a4636, side: THREE.DoubleSide })), y = hill(LAMP.x, LAMP.z);
  const pole = streetLamp ? new THREE.Mesh(streetLamp.geo, clearer(streetLamp.material())) : new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(0.08, 0.13, LAMP.high + 0.62, 8).translate(0, LAMP.high / 2 + 0.31, 0), new THREE.CylinderGeometry(0.035, 0.035, 1.8, 6).rotateZ(Math.PI / 2).translate(0.9, LAMP.high + 0.27, 0), new THREE.ConeGeometry(0.3, 0.2, 16, 1, true).translate(LAMP.arm, LAMP.high + 0.12, 0)]), wood), globe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10).translate(LAMP.arm, LAMP.high, 0), bulb);
  hung.y += y; addLamp(hung); hung.strength = 0; for (const o of [pole, globe]) { o.position.set(LAMP.x, y, LAMP.z); o.rotation.y = LAMP.turn; o.frustumCulled = false; scene.add(o); }
}

// ---------- what happens ----------
export const LASTS = MAN.steps * MAN.every; // seconds from the first step until they stand still
export const stranger = { lit: 0, walked: -1, stood: 0 };
const feet = new THREE.Vector3(), lamp = new THREE.Vector3();
let trod = 0, breaths = 0;
const along = (list, t) => { let k = list.length - 1; while (k > 0 && list[k][0] > t) k--; const a = list[k], b = list[k + 1]; return b ? a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) : a[1]; };
export function flicker(t, fallen, near) { // t: seconds; fallen: seconds since the lamp began to come on after the fall, or null before it; near: 0 far off to 1 beside it
  const was = stranger.lit;
  stranger.lit = fallen === null ? along(BROKEN, t % BROKEN[BROKEN.length - 1][0]) : fallen < 0 ? Math.max(0, was - 0.05) : along(CATCH, fallen);
  if (was < 0.4 && stranger.lit >= 0.4) play('knock', 0.1 * near, 0.35, 2.4, 0.5);
  place.hum = stranger.lit * near; hung.strength = stranger.lit;
}
export function walkAt(t, spot) { // t: seconds since the first step; spot: from metres in front of the set and to its right to road space
  if (t < 0) return;
  const n = Math.min(MAN.steps, t / MAN.every), k = n / MAN.steps, whole = Math.floor(n), part = n - whole, go = k + (Math.sin(part * Math.PI * 2 - Math.PI / 2) + 1) * 0.004; // the pace is a little uneven, as walking is
  const away = THREE.MathUtils.lerp(MAN.from[0], MAN.to[0], go), side = THREE.MathUtils.lerp(MAN.from[1], MAN.to[1], go), [x, , z] = spot(away, side, 0);
  bent(x, hill(x, z), z, feet); bent(hung.x, hung.y, hung.z, lamp);
  const dx = feet.x - lamp.x, dz = feet.z - lamp.z, l = Math.hypot(dx, dz), still = Math.max(0, t - LASTS), slow = 0.35 * Math.sin(still * 1.1) * smooth(0, 1, still) * 0.3;
  BEND.uMan.value.set(feet.x, feet.y, feet.z, smooth(0, 0.6, t)); BEND.uManWay.value.set(-dz / l, dx / l, still ? slow : (whole % 2 ? -1 : 1) * Math.sin(part * Math.PI), TILT.most * smooth(TILT.after, TILT.after + TILT.time, still));
  if (whole > trod) { trod = whole; hardStep(0.12 + 0.5 * k * k, 0.75 - 0.15 * k, trod === MAN.steps ? 0.88 : 0.95); }
  if (t > LASTS - 0.8) place.held = true; // the rider holds their breath
  if (still > BREATHS.after + breaths * BREATHS.every && breaths < BREATHS.count) besideYou(breaths++ / BREATHS.count);
}
export function lightUp(near) { // call after everything else has set the lights: the road lamps' light is lent to this one. near: 0 to 1, as it comes in sight
  const k = stranger.lit * near; bulb.color.copy(DARK).lerp(LAMP.bulb, k); if (k < 0.02) return false;
  bent(hung.x, hung.y, hung.z, street.position); street.color.copy(LAMP.color); street.distance = LAMP.reach; street.intensity = LAMP.power * k;
  BEND.uBulb.value.set(street.position.x, street.position.y, street.position.z, k);
  return true;
}
