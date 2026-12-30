// The way back (Day Bike), km 30 down to the gate. The road is ridden the other way, yet nothing in js/road.js knows it: the table of the real road is turned round (turnRoad() in js/route.js),
// and everything that stands somewhere is turned half round with it, so that -z is still metres ridden. What has to move along with the rider carries userData.rides and stays as it is.
// The rider can turn round anywhere (turnRound(), the button or R) and ride up again; at the gate the officer waits (js/report.js), and sends the rider back up for what is missing. What the man ahead does: js/guide.js.
// js/morning.js is what makes it beautiful; words and places: HOME in js/story.js; numbers: HOME_SKY and HAZE in js/config.js.
import * as THREE from 'three';
import { BACK, HOMING, FLIP, HAZE, SHRINE_Z, GATE_Z, GOAL_Z, ROUTE_LEN, smooth, onMap } from './config.js';
import { scene, camera, body, U } from './core.js';
import { BEND, turnRoad, dipAt } from './route.js';
import { bike } from './bike.js';
import { rich, tone } from './night.js';
import { place } from './sound.js';
import { mood } from './dread.js';
import { updateGate } from './gate.js';
import { updateShrine } from './shrine.js';
import { updateViewpoint } from './viewpoint.js';
import { updateGiants, turnGiants } from './giants.js';
import { updateClues } from './clues.js';
import { updateRadios } from './radio.js';
import { photo, speak } from './photo.js';
import { updateNavi } from './navi.js';
import { buildGuide } from './friend.js';
import { guideRider, drawLots, turnHints, partWays, staysThere } from './guide.js';
import { buildMorning, showMorning, updateMorning, turnMorning } from './morning.js';
import { buildEvents, drawEvents, turnEvents, updateEvents } from './events.js';
import { cast } from './wake.js';
import { report, filmReport, leaveReport, officerRadio } from './report.js';
import { HOME } from './story.js';

// ---------- config ----------
export const HOME_Z = 25 - FLIP - GATE_Z;   // where the rider stops, inside the gate
const START = 11, OPEN = 2.6, END = { wait: 2.2, shut: 2.4 }; // z of the bicycle as the ride begins; seconds until the eyes are open; and at the end: standing, and until they are shut

const ROUND = { slow: 7, at: 4, speed: 2.7, turn: 1.3, first: 1.15, then: 1.35, wait: 1.4 }; // turning round: how hard one brakes for it and down to what speed; how fast the turn is ridden; how far the view swings before the eyes close and after (radians), seconds for each half; seconds of standing at an end before he speaks

export const home = { on: false, t: 0, over: 0, z: START, day: 0, end: HOME_Z, yaw: 0, round: 0, k: 0 }; // day: how far the morning has come, 0 to 1; end: z where this way ends; round: 1 slowing down to turn, 2 turning, 3 the other way already; yaw: how far the view is swung
const turned = new THREE.Group();
export function buildHome() { buildMorning(); buildGuide(); buildEvents(); }
function face(back) { // back: 1 down to the gate, 0 up to the viewpoint
  BACK.value = back; turned.rotation.y = back ? Math.PI : 0; turned.position.z = back ? -FLIP : 0; turned.updateMatrixWorld(true); turnGiants(back ? -1 : 1); home.end = back ? HOME_Z : GOAL_Z;
}
export function startHome(hud) {
  const from = Math.max(0, Number(new URLSearchParams(location.search).get('back')) || 0); home.z = from ? -from : START; home.on = true; home.t = 0; HOMING.value = 1;
  for (const o of [...scene.children]) { if (o.userData.dark) o.visible = false; if (!o.userData.rides) turned.add(o); }
  scene.add(turned); turned.userData.rides = true; turnRoad(); face(1); drawLots(home.z); drawEvents(home.z);
  cast.man.group.visible = cast.mine.visible = false; for (const b of cast.bikes) b.visible = false; for (const s of cast.shades) s.visible = false;
  showMorning(); rich.value = HAZE.colour; tone.value.set(...HAZE.cool); body.visible = true; bike.speed = bike.tired = 0;
  camera.fov = 70; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); hud.homeward(HOME.gate[0]);
}
export const canTurn = () => home.on && !home.round && home.t > 2;
export function turnRound() { if (canTurn()) { home.round = 1; home.k = 0; } }
export function rideRound(dt, state, hud) { // instead of steering, while the bicycle is being turned: to the right, across the road
  if (home.round === 1) { bike.speed = Math.max(ROUND.speed, bike.speed - ROUND.slow * dt); if (bike.speed <= ROUND.at) home.round = 2; return; }
  bike.speed += (ROUND.speed - bike.speed) * Math.min(1, dt * 3); home.k = Math.min(1, home.k + dt / (home.round === 2 ? ROUND.first : ROUND.then));
  if (home.round === 2) {
    home.yaw = ROUND.turn * home.k * home.k; hud.lids(1.6 * smooth(1, 0.62, home.k)); state.lateral += bike.speed * Math.sin(home.yaw) * dt;
    if (home.k < 1) return;
    home.round = 3; home.k = 0; home.yaw = -ROUND.turn; state.lateral = -state.lateral; state.z = -FLIP - state.z; state.lean = state.yaw = 0; // with shut eyes: the same place, seen from the other end of the road
    turnRoad(); face(1 - BACK.value); turnMorning(state.z); partWays(); turnHints(); turnEvents(); hud.toward(HOME.gate[BACK.value ? 0 : 1]);
    if (home.anew) { home.anew = false; drawEvents(state.z); }
  } else {
    home.yaw = -ROUND.turn * (1 - home.k) ** 2; hud.lids(1.6 * smooth(0, 0.4, home.k)); state.lateral += (bike.speed * Math.sin(home.yaw) + (home.k > 0.5 ? (-1.9 - state.lateral) * 1.5 : 0)) * dt;
    if (home.k >= 1) { home.round = 0; home.yaw = 0; }
  }
}
export function updateHome(dt, t, x, z, hud) { // instead of everything that belongs to the night
  home.t += dt; const back = BACK.value, way = back ? -1 : 1, m = onMap(z); home.day = Math.min(1, Math.max(home.day + bike.speed * dt / ROUTE_LEN, back ? -z / ROUTE_LEN : 0));
  updateGate(dt, t, back ? -x : x, m, 0); updateShrine(dt, t, back ? 2 * SHRINE_Z - m : m); updateViewpoint(m, way); updateGiants(dt, t, m); updateClues(m, way, photo.k > 0.35); updateRadios(t, m, way); officerRadio(); updateNavi(dt, z, x);
  const sunny = smooth(HAZE.sun[0], HAZE.sun[1], home.day); updateMorning(dt, t, z, sunny); place.birds = Math.max(0.01, smooth(0, 5, home.t) * (HOME.song[0] + (HOME.song[1] - HOME.song[0]) * sunny)); updateEvents(dt, t, z, x, hud, report.on || home.round > 1 || home.over > 0); if (report.on) staysThere(); else guideRider(dt, t, z, x, hud);
  if (!home.over && !home.round && home.t < OPEN + 0.5) hud.lids(1.6 * smooth(0.2, OPEN, home.t));
}
export function mist(z) { // after js/dread.js has had its say: the mist lies in the dips, and thins as the sun climbs
  const done = home.day, dip = smooth(HAZE.dip[0], HAZE.dip[1], dipAt(z)); mood.fear = place.fear = 0;
  BEND.uBeam.value.z = HAZE.from + (HAZE.to - HAZE.from) * smooth(0, 0.35, done) + HAZE.pocket * dip * (1 - 0.4 * done);
  BEND.uDawn.value.set(U.uSunDir.value.x, U.uSunDir.value.y, U.uSunDir.value.z, HAZE.glow * smooth(-0.02, 0.12, done));
}
export function arrive(dt, t, hud, state) { // the rider has stopped at one of the ends
  if (home.round || bike.speed > 0.2 && !home.over) return; home.over += dt;
  if (!BACK.value) { // at the top there is only the way back
    if (home.over > ROUND.wait && !home.asked) {
      home.asked = true; speak(hud, HOME.again, 1e9);
      hud.offer(HOME.back, () => { hud.offer(''); speak(hud, [''], 0); hud.resume(); state.finished = false; home.over = 0; home.asked = false; home.anew = true; home.round = 1; home.k = 0; });
    }
    return;
  }
  const k = home.over - END.wait; if (k > 0 && !report.on) hud.lids(1.6 * (1 - smooth(0, END.shut, k)));
  if (k <= END.shut + 0.4) return; filmReport(dt, t, hud);
  if (report.back) { // sent back: the eyes open again on the bicycle, already facing uphill
    leaveReport(); hud.homeward(HOME.gate[1]); hud.resume(); body.visible = true; camera.fov = 70; camera.updateProjectionMatrix(); state.finished = false; state.lateral = -1.9; home.over = 0; home.anew = true; home.round = 2; home.k = 0.999; bike.speed = 1;
  }
}
