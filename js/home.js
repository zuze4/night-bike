// The way back (Day Bike), km 30 down to the gate. The road is ridden the other way, yet nothing in js/road.js knows it: the table of the real road is turned round (turnRoad() in js/route.js),
// and everything that stands somewhere is turned half round with it, so that -z is still metres ridden. What has to move along with the rider carries userData.rides and stays as it is.
// js/morning.js is what makes it beautiful; words and places: HOME in js/story.js; numbers: HOME_SKY and HAZE in js/config.js.
import * as THREE from 'three';
import { BACK, FLIP, HAZE, SHRINE_Z, GATE_Z, ROUTE_LEN, smooth, onMap } from './config.js';
import { scene, camera, body, U } from './core.js';
import { BEND, turnRoad, dipAt } from './route.js';
import { bike } from './bike.js';
import { rich } from './night.js';
import { place } from './sound.js';
import { mood } from './dread.js';
import { updateGate } from './gate.js';
import { updateShrine } from './shrine.js';
import { updateViewpoint } from './viewpoint.js';
import { updateGiants, turnGiants } from './giants.js';
import { updateClues } from './clues.js';
import { updateNavi } from './navi.js';
import { buildGuide, moveGuide } from './friend.js';
import { buildMorning, showMorning, updateMorning } from './morning.js';
import { cast } from './wake.js';
import { HOME } from './story.js';

// ---------- config ----------
export const HOME_Z = 32 - FLIP - GATE_Z;   // where the rider stops, inside the gate
const START = 11, OPEN = 2.6, END = { wait: 2.2, shut: 2.4 }; // z of the bicycle as the ride begins; seconds until the eyes are open; and at the end: standing, and until they are shut

export const home = { on: false, t: 0, over: 0, z: START };
export function buildHome() { buildMorning(); buildGuide(); }
export function startHome(hud) {
  const from = Math.max(0, Number(new URLSearchParams(location.search).get('back')) || 0); home.z = from ? -from : START; home.on = true; home.t = 0; BACK.value = 1; turnRoad();
  const turned = new THREE.Group(); turned.rotation.y = Math.PI; turned.position.z = -FLIP;
  for (const o of [...scene.children]) { if (o.userData.dark) o.visible = false; if (!o.userData.rides) turned.add(o); }
  scene.add(turned); turned.updateMatrixWorld(true);
  cast.man.group.visible = cast.mine.visible = false; for (const b of cast.bikes) b.visible = false; for (const s of cast.shades) s.visible = false;
  turnGiants(); showMorning(); rich.value = HAZE.colour; body.visible = true; bike.speed = bike.tired = 0;
  camera.fov = 70; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); hud.homeward();
}
export function updateHome(dt, t, x, z, hud) { // instead of everything that belongs to the night
  home.t += dt; const m = onMap(z), done = Math.min(1, Math.max(0, -z / ROUTE_LEN));
  updateGate(dt, t, -x, m, 0); updateShrine(dt, t, 2 * SHRINE_Z - m); updateViewpoint(m, -1); updateGiants(dt, t, m); updateClues(m, -1); updateNavi(dt, z, x);
  const sunny = smooth(HAZE.sun[0], HAZE.sun[1], done); updateMorning(dt, t, z, sunny); place.birds = Math.max(0.01, smooth(0, 5, home.t) * (HOME.song[0] + (HOME.song[1] - HOME.song[0]) * sunny)); moveGuide(dt, t, z, HOME.guide);
  if (!home.over && home.t < OPEN + 0.5) hud.lids(1.6 * smooth(0.2, OPEN, home.t));
}
export function mist(z) { // after js/dread.js has had its say: the mist lies in the dips, and thins as the sun climbs
  const done = Math.min(1, Math.max(0, -z / ROUTE_LEN)), dip = smooth(HAZE.dip[0], HAZE.dip[1], dipAt(z)); mood.fear = place.fear = 0;
  BEND.uBeam.value.z = HAZE.from + (HAZE.to - HAZE.from) * smooth(0, 0.35, done) + HAZE.pocket * dip * (1 - 0.4 * done);
  BEND.uDawn.value.set(U.uSunDir.value.x, U.uSunDir.value.y, U.uSunDir.value.z, HAZE.glow * smooth(-0.02, 0.12, done));
}
export function arrive(dt, hud) { // the rider has stopped before the gate
  if (bike.speed > 0.2 && !home.over) return; home.over += dt; const k = home.over - END.wait; if (k > 0) hud.lids(1.6 * (1 - smooth(0, END.shut, k)));
  if (k > END.shut + 0.4 && !home.done) { home.done = true; hud.card(HOME.card); hud.over(); }
}
