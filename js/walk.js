// On foot: at the end the rider gets off the bicycle, leaves it standing on the road with its lamp on, and walks about the viewpoint.
import * as THREE from 'three';
import { hill, smooth } from './config.js';
import { scene, camera, body } from './core.js';
import { bent } from './route.js';
import { bike, input, cockpit, steerWish, lookWish } from './bike.js';
import { footfall } from './sound.js';
import { spill } from './night.js';
import { parked } from './friend.js';
import { BLOCKS } from './viewpoint.js';

// ---------- config ----------
const EYES = 1.62;                        // metres above the ground
const PACE = { on: 1.75, back: 0.9, gain: 5, turn: 1.55, ease: 7 }; // metres a second forwards and backwards, how quickly that is reached; radians a second when turning, and how quickly the turning starts
const STEP = { long: 0.74, bob: 0.028, sway: 0.016, loud: 0.2 }; // metres between footfalls, how far the head goes up and down and from side to side, how loud they are
const OFF = { time: 1.3, side: 0.95, back: 0.25, swap: 0.45 }; // getting off: seconds, metres to the left of the bicycle and back, and when the handlebar in the rider's hands becomes the whole bicycle
const BIKE = { back: 0.12, lean: 0.11 };  // where it is left, metres behind the rider's eyes, and how far it leans on its stand
const ROOM = { wide: 1.9, body: 0.32 };   // one can look round everywhere but walk only from the bicycle over the terrace to the television: metres to either side of that line; half the width of the walker

export const walker = { x: 0, z: 0, yaw: 0, gone: 0, off: 0, pos: new THREE.Vector3(), quat: new THREE.Quaternion() }; // yaw: radians to the right; gone: metres walked; off: 0 in the saddle, 1 standing beside the bicycle
const start = new THREE.Vector3(), first = new THREE.Quaternion(), way = new THREE.Vector3(), tilt = new THREE.Euler(0, 0, 0, 'YXZ'), stand = parked();
const from = { x: 0, z: 0 }, to = { x: 0, z: 0 };
let pace = 0, turning = 0, trod = 0, foot = 1;
scene.add(stand);

export function getOff(x, z) { // call once, with the camera where the rider's head is. x, z: the place in front of the television
  camera.updateMatrixWorld(); camera.getWorldDirection(way); start.copy(camera.position); first.copy(camera.quaternion);
  walker.yaw = Math.atan2(way.x, -way.z); walker.x = start.x; walker.z = start.z; walker.off = walker.gone = pace = turning = trod = 0;
  from.x = start.x - Math.cos(walker.yaw) * OFF.side; from.z = start.z - Math.sin(walker.yaw) * OFF.side; to.x = x; to.z = z;
  scene.attach(body); scene.add(spill); // the bicycle and its lamp stay behind
  stand.position.set(start.x - Math.sin(walker.yaw) * BIKE.back, 0, start.z + Math.cos(walker.yaw) * BIKE.back); stand.rotation.set(0, -walker.yaw, BIKE.lean);
  BLOCKS.push({ x: stand.position.x, z: stand.position.z, a: 0.35, c: 0.9, turn: -walker.yaw });
}
export function walk(dt) { // every frame, until the television takes over
  const k = input.keys, was = smooth(0, 1, walker.off); walker.off = Math.min(1, walker.off + dt / OFF.time);
  const on = smooth(0, 1, walker.off), free = walker.off === 1, sin = Math.sin(walker.yaw), cos = Math.cos(walker.yaw);
  const wish = !free ? 0 : k.ArrowUp || k.KeyW || k.Space || input.touching ? PACE.on : k.ArrowDown || k.KeyS ? -PACE.back : 0;
  pace += (wish - pace) * Math.min(1, dt * PACE.gain);
  turning += ((free ? THREE.MathUtils.clamp(steerWish() + lookWish(), -1, 1) : 0) - turning) * Math.min(1, dt * PACE.ease); walker.yaw += turning * PACE.turn * dt;
  const x0 = walker.x, z0 = walker.z, side = (on - was) * OFF.side, back = (on - was) * OFF.back;
  walker.x += sin * pace * dt - cos * side - sin * back; walker.z += -cos * pace * dt - sin * side + cos * back;
  if (free) keepOut();
  const went = free ? Math.hypot(walker.x - x0, walker.z - z0) : 0; walker.gone += went; // against a wall there are no steps
  const beat = walker.gone / STEP.long, busy = Math.min(1, dt > 0 ? went / dt : 0);
  if (Math.floor(beat) > trod) { trod = Math.floor(beat); foot = -foot; footfall(STEP.loud * (0.85 + 0.3 * Math.random()), foot * 0.16, 0.78 + 0.08 * Math.random()); }
  if (free ? false : was < 0.6 && on >= 0.6) footfall(STEP.loud, -0.3, 0.7); // the foot comes down
  bent(walker.x, hill(walker.x, walker.z), walker.z, walker.pos);
  walker.pos.y += THREE.MathUtils.lerp(start.y, EYES, on) + busy * STEP.bob * -Math.cos(beat * Math.PI * 2) + 0.004 * Math.sin(walker.off * 9);
  const sway = busy * STEP.sway * Math.sin(beat * Math.PI); walker.pos.x += cos * sway; walker.pos.z += sin * sway;
  tilt.set(-0.05, -walker.yaw, -turning * 0.012 - sway * 0.25); walker.quat.setFromEuler(tilt); if (!free) walker.quat.slerpQuaternions(first, walker.quat, on);
  const left = walker.off > OFF.swap; cockpit.visible = !left; stand.visible = left;
}
function keepOut() { // on the way to the television, and out of the stones
  const lx = to.x - from.x, lz = to.z - from.z, k = THREE.MathUtils.clamp(((walker.x - from.x) * lx + (walker.z - from.z) * lz) / (lx * lx + lz * lz), 0, 1), px = from.x + lx * k, pz = from.z + lz * k, away = Math.hypot(walker.x - px, walker.z - pz);
  if (away > ROOM.wide) { walker.x = px + (walker.x - px) * ROOM.wide / away; walker.z = pz + (walker.z - pz) * ROOM.wide / away; } // one slides along the border
  for (let i = 0; i < BLOCKS.length; i++) {
    const b = BLOCKS[i], c = Math.cos(b.turn), s = Math.sin(b.turn), dx = walker.x - b.x, dz = walker.z - b.z, u = dx * c - dz * s, v = dx * s + dz * c, d = Math.hypot(u / (b.a + ROOM.body), v / (b.c + ROOM.body));
    if (d >= 1 || d < 0.001) continue;
    const p = u / d, q = v / d; walker.x = b.x + p * c + q * s; walker.z = b.z - p * s + q * c; // to the nearest place on the ring round it; one slides along
  }
}
