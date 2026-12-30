// The road through the forest, and the ride along it to the viewpoint at km 30.
import * as THREE from 'three';
import { DAY, PARAMS, MAX_SPEED, EASY, ROAD_HALF, STEER_RATE, GOAL_Z, START_Z, MORNING, BACK, FIELD_AHEAD, ROUTE_LEN, SHOWN_LEN } from './config.js';
import { scene, camera, body, U, lookClose, updateDust, updateSky, addGrass } from './core.js';
import { BEND, setEye, bent, turnAt, slopeAt, headingAt } from './route.js';
import { bike, input, ride, steerWish, lookWish, bikeMotion } from './bike.js';
import { balance, updateBalance, fallMotion, isDown, steersHome } from './balance.js';
import { LINES } from './story.js';
import { NO_MIRROR, wetGround, drawMirror, update as updateNight } from './night.js';
import { buildGate, updateGate } from './gate.js';
import { place } from './sound.js';
import { buildShrine, updateShrine } from './shrine.js';
import { buildRadios, updateRadios } from './radio.js';
import { buildCrossers, updateCrossers } from './crossers.js';
import { buildOwl, updateOwl } from './owl.js';
import { buildRabbit, updateRabbit } from './rabbit.js';
import { buildBehind, updateBehind } from './behind.js';
import { updateFriend } from './friend.js';
import { buildTv, updateTv, filmTv } from './tv.js';
import { buildStranger } from './stranger.js';
import { buildViewpoint, updateViewpoint } from './viewpoint.js';
import { buildGiants, updateGiants } from './giants.js';
import { buildJungle } from './jungle.js';
import { buildForest, updateForest } from './forest.js';
import { buildShades, updateShades } from './shades.js';
import { buildClues, updateClues } from './clues.js';
import { buildHurdles, updateHurdles } from './hurdles.js';
import { updateNavi } from './navi.js';
import { buildWake, filmWake, skipWake, film, EYE_Z } from './wake.js';
import { report, skipReport } from './report.js';
import { home, canTurn, turnRound, rideRound, buildHome, startHome, updateHome, mist, arrive } from './home.js';
import { photo, brake, updatePhoto } from './photo.js';

// ---------- config ----------
const EDGE = ROAD_HALF + 0.75;            // how far off the road the bicycle can go
const LOOK = 0.15, LOOK_END = 1.9;        // height the rider looks at while riding, and on arrival
const LOOK_AHEAD = 20;                    // metres; the eyes follow the road into turns and over crests
const GLANCE = 3, GLANCE_NARROW = 5.6;                       // metres to the right, twenty metres ahead: how far the rider looks round at the shrine, and on an upright phone, where its name board would be off the screen
const TURN = 1.2, TURN_SPEED = 5;         // how far the rider can look round, in radians, and how quickly the head follows
const BEND_OUT = { pull: 1.1, alone: 0.15 }; // a turn carries the bicycle towards its outer side unless it is steered: how strongly; and what is left of that when the finger that both pedals and steers is off the screen
const YAW = 0.4;                          // how far the view swings the way the bicycle is really heading: 0 always along the road, 1 all of it
const NOD = 0.4;                          // how far the head follows a slope: 0 looks level, so hills loom; 1 looks along the road
const LEAN = 0.04;                        // how far the rider leans into a turn
const GROUND = { behind: 24, ahead: 236, step: 2 };

// ---------- ground: one strip that moves along with the rider; js/night.js shapes and paints it ----------
const ground = (() => {
  const xs = [-75, -56, -47, -41, -36, -32, -28.5, -25.5, -23, -21, -19.5, -18.2, -17, -15.8, -14.5, -11, -8.5, -6.8, -5.6, -4.7, -3.2, -1.6, 0, 1.6, 3.2, 4.7, 5.6, 6.8, 8.5, 11, 14.5, 19, 25, 32, 42, 56, 75];
  const n = (GROUND.behind + GROUND.ahead) / GROUND.step, g = new THREE.PlaneGeometry(1, GROUND.behind + GROUND.ahead, xs.length - 1, n).rotateX(-Math.PI / 2).translate(0, 0, (GROUND.behind - GROUND.ahead) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, xs[i % xs.length]);
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = wetGround;
  const m = new THREE.Mesh(g, mat);
  m.layers.set(NO_MIRROR); // it reads the reflection, so it cannot be in it
  m.frustumCulled = false; m.renderOrder = 0.5; // after what stands on it: its shader is the dearest, and need not run where it is hidden
  scene.add(m); m.userData.rides = true;
  return m;
})();
addGrass({ cover: 'smoothstep(ROAD_HALF - 0.35, ROAD_HALF + 0.3, abs(root.x) - 0.55) * mix(0.62, 1.0, smoothstep(6.5, 8.5, abs(root.x))) * (1.0 - bare(here.x, here.y)) * (1.0 - opened(here.x, here.y)) * (1.0 - shrined(here.x, here.y)) * (1.0 - 0.8 * hiding(here.x, here.y))', lift: 'hill(here)' }).layers.set(NO_MIRROR);
buildJungle();
buildForest();
buildGate();
buildShrine();
buildRadios();
buildCrossers();
buildOwl();
buildRabbit();
buildStranger();
buildGiants();
buildShades();
buildHurdles();
buildBehind();
buildClues();
buildViewpoint();
buildTv();
if (MORNING) { buildWake(); buildHome(); }

// ---------- the ride ----------
const state = { lateral: -1.9, z: START_Z, finished: false, lookUp: LOOK, lean: 0, turn: 0, yaw: 0 };
let nextLine = 1;
while (nextLine < LINES.length && -START_Z >= LINES[nextLine][0]) nextLine++;
const motion = { x: 0, y: 0, roll: 0, pitch: 0 }, aim = new THREE.Vector3();

export default {
  draw: drawMirror, state, // state: for trying things out
  hello: LINES[0]?.[0] === 0 ? LINES[0][1] : '', // said as the ride begins
  film: MORNING, skip: () => home.on ? skipReport() : skipWake(), turnRound: () => { if (!state.finished && !photo.on && balance.state === 'up') turnRound(); },
  update(dt, t, hud) {
    if (MORNING && !home.on) { if (input.enabled && (film.done || PARAMS.has('back'))) { startHome(hud); state.z = home.z; } else return morning(dt, t, hud); }
    const back = home.on, round = back && home.round > 0; if (back) bike.tired = Math.min(bike.tired, 0.6); // nobody wears out on the way down
    const nudge = updateBalance(dt, state.lateral, hud, state.finished), down = isDown();
    ride(dt, down || photo.on || round ? 0 : steerWish(), state.finished || down || photo.on || round ? false : null, slopeAt(state.z)); if (back) brake(dt); if (round) rideRound(dt, state, hud);
    const sp = bike.speed / MAX_SPEED;
    const pull = EASY || down || round || state.finished || steersHome() ? 0 : -turnAt(state.z) * bike.speed * bike.speed * BEND_OUT.pull * (input.byFinger && !input.touching ? BEND_OUT.alone : 1);
    const across = bike.steer * STEER_RATE * Math.min(1, sp * 2.2) + pull + bike.push;
    state.lateral += (across + nudge) * dt;
    state.lateral = THREE.MathUtils.clamp(state.lateral, -EDGE, EDGE);
    if (state.finished) state.lateral += (-2.7 - state.lateral) * Math.min(1, dt * 0.12 * bike.speed); // rolls to a stop beside the terrace
    state.z -= bike.speed * dt * Math.cos(home.yaw);
    const end = back ? home.end : GOAL_Z;
    if (!state.finished && !round && state.z <= end) { state.finished = true; hud.finish(); }

    place.along = BACK.value ? 1 - THREE.MathUtils.clamp(state.z / GOAL_Z, 0, 1) : state.z / GOAL_Z; place.look = state.turn;
    setEye(state.z);
    bikeMotion(motion);
    fallMotion(motion);
    const x = state.lateral;
    camera.position.set(x + motion.x, motion.y, state.z);
    state.lookUp += ((state.finished ? LOOK_END : LOOK) - state.lookUp) * Math.min(1, dt * 1.2);
    bent(x * 0.6 + (camera.aspect < 1 ? GLANCE_NARROW : GLANCE) * place.glance * (BACK.value ? -1 : 1), 0, state.z - LOOK_AHEAD, aim);
    aim.y = aim.y * NOD + state.lookUp;
    camera.lookAt(aim);
    state.lean += (turnAt(state.z - 4) * bike.speed * bike.speed * LEAN - state.lean) * Math.min(1, dt * 3);
    camera.rotateZ(motion.roll - state.lean); if (motion.pitch) camera.rotateX(motion.pitch);
    state.turn += ((photo.on ? 0 : lookWish()) * TURN - state.turn) * Math.min(1, dt * TURN_SPEED);
    camera.rotateY(-state.turn); if (body.parent === camera) body.rotation.y = state.turn; // the head turns, the bicycle does not
    state.yaw += ((state.finished || down ? 0 : Math.atan2(across, Math.max(bike.speed, 4)) * YAW) - state.yaw) * Math.min(1, dt * 3.5);
    camera.rotateY(-state.yaw - home.yaw);
    if (back) updatePhoto(dt, hud, !state.finished && !round && balance.state === 'up' && home.t > 0.5); if (back) hud.canTurn(canTurn() && !state.finished && !photo.on && balance.state === 'up');
    hud.tired(bike.tired);
    if (state.finished && !isDown()) if (back) arrive(dt, t, hud, state); else filmTv(dt, t, hud);

    hud.distance(Math.max(0, Math.round((state.z - end) * SHOWN_LEN / ROUTE_LEN)));
    if (!back && nextLine < LINES.length && -state.z >= LINES[nextLine][0]) hud.say(LINES[nextLine++][1]);

    ground.position.z = Math.round(state.z / GROUND.step) * GROUND.step;
    U.uOrigin.value.set(x, state.z - FIELD_AHEAD);
    updateSky(back ? home.day : THREE.MathUtils.clamp(state.z / GOAL_Z, 0, 1), headingAt(state.z));
    updateDust(dt, x, state.z - 2.4, 0, -1, bike.speed, sp * 0.25);
    if (back) { lookClose(photo.on || report.on); updateHome(dt, t, x, state.z, hud); updateNight(dt, t, state.z); updateForest(state.z); mist(state.z); return; }
    updateGate(dt, t, x, state.z - 1.2, bike.speed);
    updateShrine(dt, t, state.z);
    updateRadios(t, state.z);
    updateCrossers(dt, x, state.z);
    updateOwl(dt, x, state.z);
    updateRabbit(dt, x, state.z);
    updateBehind(dt, state.z, x);
    updateFriend(dt, t, state.z);
    updateViewpoint(state.z);
    updateGiants(dt, t, state.z); if (!state.finished) { updateShades(dt, t, x, state.z); updateHurdles(dt, t, x, state.z); } updateClues(state.z); updateNavi(dt, state.z, x);
    updateNight(dt, t, state.z); updateForest(state.z);
    updateTv(dt, t, state.z);
  },
};
function morning(dt, t, hud) { // the film at the viewpoint: nobody rides
  const x = -6, z = EYE_Z; place.along = z / GOAL_Z; setEye(z);
  lookClose(true); filmWake(dt, t, hud); BEND.uBeam.value.z = DAY.film;
  ground.position.z = Math.round(z / GROUND.step) * GROUND.step; U.uOrigin.value.set(x, z - FIELD_AHEAD);
  updateSky(1, headingAt(z)); updateDust(dt, x, GOAL_Z - 20, 0, -1, 0, 0);
  updateViewpoint(z); updateNight(dt, t, z); updateForest(z);
}
