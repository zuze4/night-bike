// The morning after (Day Bike): the rider wakes on the terrace where they fell, a stranger stands over them, holds out a hand and pulls them up; then the two talk.
// Words and their order: WAKE in js/story.js. The man: js/cyclist.js. A tap, Space or Enter goes on to the next words.
import * as THREE from 'three';
import { GOAL_Z, MORNING, smooth } from './config.js';
import { scene, camera, body } from './core.js';
import { bent } from './route.js';
import { input } from './bike.js';
import { covered, skeletonGlove } from './assets.js';
import { buildCyclist, pose, shoulder, gloved, standard, turnHand, pickGrip, shade, GRIPS } from './cyclist.js';
import { parked } from './friend.js';
import { inFront } from './tv.js';
import { place, play, footfall } from './sound.js';
import { WAKE } from './story.js';

// ---------- config: places are [metres in front of the boulder where the television stood, metres to its right, metres up] ----------
export const EYE_Z = GOAL_Z + 24;                               // from where along the road the forest is drawn
const LIE = [3.1, 0.2, 0.3], SIT = [2.95, 0.05, 0.85], STAND = [2.8, -0.12, 1.6]; // the rider's eyes: on the ground, half way up, on their feet
const MAN = { first: [1.5, 0.2], over: [2.16, 0.5], back: [1.72, 0.66], dark: 0.3 }; // where he stands when the eyes open, with the sun behind him and no more than this much light on him; bent over the rider; and after he has pulled them up
const GRIP = { away: 0.5, high: 0.62, up: 1.08 };               // where the hands meet: metres from the rider's eyes and above the ground; and how high they are when both stand
const TIME = { dark: 4, stir: 4, steps: 3.4, see: 4.6, bend: 2.3, grab: 1.15, pull: 2.7, let: 1.2, bikes: 3.4, out: 2.2 }; // seconds
const STEPS = [0.25, 1.0, 1.75, 2.6];                           // his steps, heard with the eyes shut
const TILT = 0.24;                                             // how far he leans his head while he looks: as the shadow did last night
const FOV = { lie: 68, talk: 46, bikes: 50 };
const BIKES = [{ x: -3.1, z: GOAL_Z - 15.4, turn: 0.1, frame: 0 }, { x: -5.9, z: GOAL_Z - 15.4, turn: 2.3, frame: 0x4d5046 }]; // the rider's own, as it was left; and his
const SLEEVE = [[0.029, 0.022], [0.0345, 0.024], [0.036, 0.032], [0.0375, 0.045], [0.042, 0.075], [0.045, 0.11], [0.049, 0.16], [0.055, 0.23], [0.063, 0.31], [0.074, 0.42], [0.082, 0.52]]; // the rider's: radius, metres from the wrist

// ---------- build ----------
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), mix = THREE.MathUtils.lerp;
let man = null, mine = null, gloves = [], bikes = [];
export function buildWake() {
  man = buildCyclist(); scene.add(man.group); man.group.rotation.order = 'YXZ';
  mine = new THREE.Group(); gloves = GRIPS.map(g => { const { geometry, bones } = gloved(g), m = new THREE.Mesh(geometry, skeletonGlove(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 18, specular: 0x222222 }), bones)); mine.add(m); return m; });
  const sleeve = new THREE.LatheGeometry(SLEEVE.map(p => new THREE.Vector2(...p)), 40), p = sleeve.attributes.position, tone = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + smooth(0.045, 0.1, y) * (0.045 * Math.sin(a * 3 - y * 46) + 0.03 * Math.sin(a * 5 + y * 71)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); c.setHex(y < 0.04 ? 0x1d1d1f : 0x26282c).toArray(tone, i * 3); }
  sleeve.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); sleeve.computeVertexNormals(); mine.add(new THREE.Mesh(sleeve, covered(standard(0.85, { side: THREE.DoubleSide }), 'cloth')));
  mine.traverse(o => { o.frustumCulled = false; }); mine.visible = false; scene.add(mine);
  const dark = shade();
  bikes = BIKES.map(b => { const g = parked(b.frame); g.position.set(b.x, 0, b.z); g.rotation.set(0, b.turn, 0.11); g.visible = true; const s = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 2).rotateX(-Math.PI / 2), dark); s.position.set(b.x, 0.012, b.z); s.rotation.y = b.turn; s.renderOrder = 1; s.frustumCulled = false; scene.add(g, s); return g; });
}

// ---------- the film ----------
export const film = { stage: 'dark', time: 0, line: 0, done: false }; // stages: dark, stir, steps, see, bend, offer, grab, pull, talk, bikes, out
let tap = false, trod = 0, shown = null, rise = 0, hold = 0, away = 0, toBikes = 0, seen = 0, narrow = 0, said = 0;
const on = e => { if (input.enabled && !film.done && !e.target.closest?.('button')) tap = true; };
if (MORNING) { addEventListener('pointerdown', on); addEventListener('keydown', e => { if (!e.repeat && ['Space', 'Enter', 'ArrowUp', 'KeyW', 'ArrowRight'].includes(e.code)) on(e); }); }
const next = name => { film.stage = name; film.time = 0; tap = false; trod = 0; };
const spot = (away, side, y, out) => out.set(...inFront(away, side, y));
const eye = V(), aim = V(), head = V(), his = V(), my = V(), axis = V(), side = V(), grip = V(), rest = V(), wrist = V(), a = V(), b = V(), old = V(), look = new THREE.Matrix4(), q = new THREE.Quaternion(), LOCAL = new THREE.Quaternion();

function words(hud, list) { // shows list[film.line]; answers true when all of it has been read
  const l = list[film.line]; if (l !== shown) { shown = l; said = film.time; tap = false; hud.talk(l[0], l[1]); }
  if (tap && film.time - said > 0.45) { tap = false; film.line++; if (film.line >= list.length) { film.line = 0; shown = null; hud.talk(''); return true; } }
  tap = false; return false;
}
export function skipWake() { if (film.stage !== 'out') next('out'); }
export function filmWake(dt, t, hud) { // every frame, instead of the ride
  if (!input.enabled) { hud.lids(0); man.group.visible = false; body.visible = false; camera.position.set(0, 1, EYE_Z); return; }
  film.time += dt; const s = film.stage, T = film.time; let lids = 1.6;
  if (s === 'dark') { lids = 0; if (T > TIME.dark) next('stir'); }
  else if (s === 'stir') { lids = 0.62 * smooth(0.2, 1.5, T) * (1 - smooth(2.2, 3.1, T)); if (T > TIME.stir) next('steps'); }
  else if (s === 'steps') { lids = 0; if (trod < STEPS.length && T > STEPS[trod]) { footfall(0.2 + 0.09 * trod, 0.75 - 0.12 * trod, trod === 3 ? 0.7 : 0.82); trod++; } if (T > TIME.steps) { man.group.visible = true; next('see'); } }
  else if (s === 'see') { lids = 1.6 * smooth(0.1, 1.9, T); if (T > TIME.see && words(hud, WAKE.call)) next('bend'); }
  else if (s === 'bend') { if (trod < 2 && T > 0.35 + 0.5 * trod) footfall(0.3, 0.1, 0.75 + 0.06 * trod++); if (T - dt < 1.2 && T >= 1.2) play('rustle', 0.2, 0.1, 0.85, 0.1); if (T > TIME.bend) next('offer'); }
  else if (s === 'offer') { if (!shown) { shown = WAKE.hand; hud.talk(...shown); hud.offer(WAKE.grab, () => { tap = true; }); } if (tap && T > 0.5) { shown = null; hud.offer(''); hud.talk(''); next('grab'); } tap = false; }
  else if (s === 'grab') { if (T - dt < 0.75 && T >= 0.75) play('rustle', 0.34, 0, 1.1, 0.05); if (T > TIME.grab) next('pull'); }
  else if (s === 'pull') { if (trod < 2 && T > 1.1 + 0.6 * trod) footfall(0.3, trod ? 0.15 : -0.2, 0.72 + 0.05 * trod++); if (T > TIME.pull) next('let'); }
  else if (s === 'let') { if (T > TIME.let) next('talk'); }
  else if (s === 'talk') { if (words(hud, WAKE.talk)) next('bikes'); }
  else if (s === 'bikes') { if (T > TIME.bikes || (tap && T > 1)) next('out'); }
  else if (s === 'out') { lids = 1.6 * (1 - smooth(0, TIME.out, T)); hud.offer(''); hud.talk(''); if (T > TIME.out + 0.4 && !film.done) { film.done = true; hud.card(WAKE.card); hud.over(); } }
  hud.lids(lids);

  // ----- him -----
  const pulling = s === 'pull' ? smooth(0, TIME.pull, T) : ['let', 'talk', 'bikes', 'out'].includes(s) && film.stage !== 'see' ? 1 : 0, act = s === 'talk' ? WAKE.talk[Math.min(film.line, WAKE.talk.length - 1)][2] : '';
  rise = Math.max(rise, pulling); const bow = s === 'bend' ? smooth(0, TIME.bend * 0.9, T) : s === 'offer' || s === 'grab' ? 1 : 1 - smooth(0.05, 0.85, rise), down = rise > 0 || ['bend', 'offer', 'grab'].includes(s) ? bow : 0;
  const ease = Math.min(1, dt * 2.6), going = smooth(0.3, 0.95, rise); man.k = down;
  away += ((act === 'away' ? 1 : 0) - away) * ease; toBikes += ((act === 'bikes' || s === 'bikes' || (s === 'out' && toBikes > 0.5) ? 1 : 0) - toBikes) * Math.min(1, dt * 1.7);
  const near = s === 'see' ? 0 : s === 'bend' ? smooth(0, 1.1, T) : 1, x = i => mix(mix(MAN.first[i], MAN.over[i], near), MAN.back[i], going), walks = s === 'bend' ? near : going; spot(x(0), x(1), 0, man.group.position); man.step = Math.sin(Math.PI * walks); man.stride = walks * Math.PI * 2;
  const lit = mix(MAN.dark, 1, near); for (const m of man.mats) m.color.setScalar(lit);
  rider(rise, t); a.copy(eye).sub(man.group.position); man.group.rotation.y = Math.atan2(-a.x, -a.z); LOCAL.setFromAxisAngle(UP, -man.group.rotation.y);
  const over = rise > 0 ? 0 : 1 - down; man.look.pitch = -0.5 * over - 0.04 * rise; man.look.tilt = TILT * smooth(1.6, 4, s === 'see' ? T : rise > 0 || s === 'bend' ? 0 : 0) * (s === 'see' ? 1 : 0) + (s === 'bend' ? TILT * (1 - smooth(0, 1.2, T)) : 0); man.look.yaw = 0.95 * away - 1.25 * toBikes * (1 - away);

  // ----- the two hands -----
  const mid = smooth(0, 1, rise), before = s === 'bend' ? smooth(TIME.bend * 0.45, TIME.bend, T) : ['offer', 'grab', 'pull'].includes(s) ? 1 : s === 'let' ? 1 - smooth(0.25, TIME.let, T) : 0;
  shoulder(man, 0, his).applyAxisAngle(UP, man.group.rotation.y).add(man.group.position);
  camera.updateMatrixWorld(); side.setFromMatrixColumn(camera.matrixWorld, 0); b.setFromMatrixColumn(camera.matrixWorld, 1); my.copy(eye).addScaledVector(side, 0.17).addScaledVector(b, -0.24); // the rider's right shoulder
  a.copy(his).sub(eye).setY(0).normalize(); grip.copy(eye).addScaledVector(a, GRIP.away); grip.y = GRIP.high + 0.006 * Math.sin(t * 1.9); b.copy(my).lerp(his, 0.5); b.y = GRIP.up; grip.lerp(b, mid);
  axis.copy(his).sub(my).normalize(); side.copy(UP).addScaledVector(axis, -axis.y).normalize(); b.crossVectors(side, axis); // side: to the thumbs; b: from his palm to the back of his hand
  man.hand.copy(grip).addScaledVector(axis, 0.0475).addScaledVector(b, 0.0225).sub(man.group.position).applyQuaternion(LOCAL); man.axis.copy(axis).applyQuaternion(LOCAL); man.thumb.copy(side).applyQuaternion(LOCAL); man.reach = before; man.hold = before;
  const come = s === 'grab' ? smooth(0, 0.75, T) : s === 'pull' ? 1 : s === 'let' ? 1 - smooth(0.2, 0.9, T) : 0; hold = s === 'grab' ? smooth(0.6, 0.95, T) : s === 'pull' ? 1 : s === 'let' ? 1 - smooth(0, 0.35, T) : 0; man.grip = hold;
  mine.visible = come > 0; if (come > 0) { rest.copy(my).addScaledVector(axis, 0.12); rest.y -= 0.34; wrist.copy(grip).addScaledVector(axis, -0.0475).addScaledVector(b, -0.0225); mine.position.lerpVectors(rest, wrist, come); a.copy(my).sub(mine.position); a.y -= 0.1; if (come === 1) a.normalize().addScaledVector(axis, -1.2); turnHand(mine, a, side); pickGrip(gloves, hold); }
  pose(man, t);
  camera.position.copy(bent(eye.x, eye.y, eye.z, old));
}
function rider(k, t) { // where the rider's eyes are and what they look at. k: 0 on the ground, 1 standing
  const u = 1 - k; for (let i = 0; i < 3; i++) old.setComponent(i, u * u * LIE[i] + 2 * u * k * SIT[i] + k * k * STAND[i]); spot(old.x, old.y, old.z, eye);
  eye.y += 0.006 * Math.sin(t * 1.7) + 0.05 * Math.sin(k * Math.PI * 2) * u;
  const s = film.stage; seen += ((s === 'dark' || s === 'stir' || s === 'steps' ? 0 : 1) - seen) * (s === 'see' ? 0.06 : 1);
  a.set(0, 0.12, -0.05).add(man.skull.position).applyQuaternion(man.trunk.quaternion).add(man.trunk.position).add(man.pelvis.position).applyAxisAngle(UP, man.group.rotation.y).add(man.group.position); // his face
  if (k < 1) a.y -= 0.16 * (1 - k); else a.y -= 0.05;
  spot(1.9, 0.1, 4.2, aim); aim.lerp(a, seen); b.set((BIKES[0].x + BIKES[1].x) / 2, 0.75, (BIKES[0].z + BIKES[1].z) / 2);
  bent(eye.x, eye.y, eye.z, camera.position); old.copy(aim); bent(old.x, old.y, old.z, aim); look.lookAt(camera.position, aim, UP); camera.quaternion.setFromRotationMatrix(look);
  if (toBikes > 0.001) { old.copy(b); bent(old.x, old.y, old.z, aim); look.lookAt(camera.position, aim, UP); q.setFromRotationMatrix(look); camera.quaternion.slerp(q, smooth(0, 1, toBikes)); }
  camera.rotateZ((1 - k) * (0.14 + 0.02 * Math.sin(t * 0.8)) + 0.09 * Math.sin(k * Math.PI)); camera.rotateX(0.004 * Math.sin(t * 1.3));
  narrow = camera.aspect < 1 ? 14 : 0; const fov = mix(mix(FOV.lie, FOV.talk + narrow, smooth(0.5, 1, k)), FOV.bikes + narrow, toBikes); if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
export const cast = { get man() { return man; }, get mine() { return mine; }, get bikes() { return bikes; } }; // for the menu picture and for trying things out
if (MORNING) place.dawn = true;
