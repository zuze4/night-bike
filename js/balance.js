// Keeping one's balance: something makes the bicycle stagger and a button comes up. Press it in time and the rider catches it; too late, and they go down,
// lie on the road for a moment, get up and ride on. What sets it off: a snake under the wheel, the wet verge, legs that are worn out, and the frights (upset() is called where they happen).
import { ROAD_HALF, EASY, smooth, rand } from './config.js';
import { body } from './core.js';
import { bike, input, stagger, settle, worsen, leaning, gloves } from './bike.js';
import { play, footfall } from './sound.js';
import { mood } from './dread.js';

// ---------- config ----------
const CATCH = { first: 2, time: 1.35, least: 2.2, safe: 1.5, between: 0.15 };   // seconds to press the button, the first time and after that; slower than this (metres a second) the bicycle just stops wobbling; seconds after a catch in which the next jolt only shakes it; seconds between one catch and the next jolt when two come together
const VERGE = { off: 0.2, time: 0.4, least: 3.5, force: 0.9, rest: 4, back: 2.2 }; // metres outside the edge of the road where it gets slippery, for how long one may ride there, how fast one must go for it to matter, how hard it throws the bicycle, seconds before it can happen again, how quickly one comes back to the road
const WORN = { from: 0.88, first: 2.5, again: [7, 12], time: 1.1, slow: 1.7, force: 0.8 }; // pedalling on with the legs this tired (bike.tired) makes the bicycle stagger: seconds until the first time and between the next ones, seconds to catch it, the same when it is the first catch of the ride, how hard it swings
const CRY = { yell: 0.95, crash: 0.8, late: 0.07 }; // loudness of the rider's cry and of the bicycle on the road; seconds of quiet at the start of that recording
const DOWN = { fall: 0.7, lie: 1.9, rise: 1.7, head: 0.36, side: 0.95, roll: 1.2, drag: 1.6, fear: 0.9 }; // seconds to hit the road, to lie there and to get up; where the head lies (metres above the road, to the side), how far it is tilted (radians), how quickly the slide ends, how much it frightens
const SLID = { ahead: 0.5, low: 0.12, turn: 0.5 };    // where the bicycle ends up, seen from the rider: metres farther on and lower, and how far round

export const balance = { state: 'up', t: 0, falls: 0, caught: 0 }; // up, wobble, fall, lie, rise
let left = 0, side = 1, pressed = false, outside = 0, wait = 0, home = 0, met = false, faint = WORN.first;
const after = { way: 0, force: 0, time: 0, wait: 0 }; // the next jolt, when one follows close on another
export const steersHome = () => home !== 0; // the rider is bringing it back to the road by themself
export const isDown = () => balance.state === 'fall' || balance.state === 'lie' || balance.state === 'rise';
const enter = s => { balance.state = s; balance.t = 0; };
const press = () => { if (balance.state === 'wobble') pressed = true; };
addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat) press(); });

export function upset(way, force = 1, time = 0) { // the bar is wrenched this way first (-1 left, 1 right); from now on the rider has to catch it. time: seconds to do so, if not as long as usual; then every jolt must be caught, one after the other
  if (isDown() || bike.speed < 0.5) return;
  if (time && balance.state === 'wobble') { after.way = way; after.force = force; after.time = time; return; } // its turn comes when this one is caught
  const safe = !time && balance.state === 'up' && balance.caught > 0 && balance.t < CATCH.safe; stagger(way, safe ? force * 0.5 : force); if (safe || bike.speed < CATCH.least) return;
  side = way; pressed = false; left = time || (met ? CATCH.time : CATCH.first); met = true; enter('wobble'); balance.fresh = true;
}
let thrown = 0;
export function topple(way) { if (!isDown()) thrown = way; } // over they go, with nothing to catch: the wheel has hit something
export function updateBalance(dt, x, hud, over) { // every frame, before the ride; answers how many metres a second the rider is moved sideways. over: the ride has ended
  const b = balance; b.t += dt; wait = Math.max(0, wait - dt); let push = 0;
  if (b.state === 'up' || b.state === 'wobble') {
    const off = Math.abs(x) - ROAD_HALF - VERGE.off, s = Math.sign(x);
    if (!over && off > 0 && bike.speed > VERGE.least && wait === 0) {
      if (outside === 0) play('rustle', 0.3, s * 0.4, 1.1, 0.05); // grass and gravel under the tyre: a warning
      outside += dt;
      if (outside > VERGE.time) { outside = 0; wait = VERGE.rest; home = s; upset(s, VERGE.force); play('skid', 0.3, s * 0.2, 0.8, 0.1); mood.fear = Math.max(mood.fear, 0.4); }
    } else if (off <= 0) outside = 0;
  }
  if (thrown) { const s = thrown; thrown = 0; if (EASY || over) upset(s); else if (!isDown()) { hud.steady(0); after.time = 0; b.falls++; side = s; home = Math.abs(x) > ROAD_HALF - 1 ? Math.sign(x) : 0; settle(); enter('fall'); tumble(); mood.fear = 1; } }
  if (bike.tired < WORN.from) faint = WORN.first; // rested in time
  else if (!over && b.state === 'up' && bike.pedalling && (faint -= dt) <= 0) { faint = rand(...WORN.again); upset(Math.random() < 0.5 ? -1 : 1, WORN.force, met ? WORN.time : WORN.slow); }
  if (b.state === 'wobble') {
    if (b.fresh) { b.fresh = false; hud.steady(left, press, !input.touching ? 0 : input.dragX < innerWidth / 2 ? 1 : -1); }
    if (over || bike.speed < 0.8) { hud.steady(0); enter('up'); }
    else if (pressed) { hud.steady(0); settle(true); b.caught++; enter('up'); play('click', 0.2, 0, 1); after.wait = CATCH.between; }
    else if (b.t > left) { hud.steady(0); after.time = 0; b.falls++; if (Math.abs(leaning()) > 0.03) side = Math.sign(leaning()); home = Math.abs(x) > ROAD_HALF - 1 ? Math.sign(x) : 0; settle(); enter('fall'); tumble(); mood.fear = 1; }
    else worsen(dt);
  }
  if (b.state === 'up' && after.time && (after.wait -= dt) <= 0) { const time = after.time; after.time = 0; if (!over) upset(after.way, after.force, time); }
  if (b.state === 'up' && home) { if (Math.abs(x) < ROAD_HALF - 0.4) home = 0; else push = -home * VERGE.back; } // the rider steers back to the road
  if (b.state === 'fall') {
    bike.speed *= Math.exp(-DOWN.drag * dt);
    if (b.t >= DOWN.fall) { enter('lie'); play('knock', 0.35, side * 0.2, 0.42, 0.12); play('rustle', 0.45, side * 0.3, 0.75, 0.1); play('click', 0.4, 0, 0.6, 0.1, 0.12); }
  } else if (b.state === 'lie') {
    bike.speed *= Math.exp(-DOWN.drag * 2 * dt); mood.fear = 1;
    if (b.t >= DOWN.lie) { bike.speed = 0; enter('rise'); footfall(0.22, side * 0.3, rand(0.7, 0.8)); }
  } else if (b.state === 'rise') {
    if (home) { if (Math.abs(x) > ROAD_HALF - 1.2) push = -home * VERGE.back; }
    if (b.t >= DOWN.rise) { home = 0; wait = VERGE.rest; enter('up'); footfall(0.18, -side * 0.2, 0.8); play('click', 0.2); }
  }
  return push;
}
export function fallMotion(out) { // call after bikeMotion(): lays the rider and the bicycle down
  const b = balance; let k = 0, jolt = 0, t = 0;
  if (b.state === 'fall') k = (b.t / DOWN.fall) ** 2; // faster and faster
  else if (b.state === 'lie') { k = 1; t = b.t; jolt = Math.exp(-t * 6) * Math.sin(t * 17); }
  else if (b.state === 'rise') k = 1 - smooth(0, 1, b.t / DOWN.rise);
  out.pitch = 0;
  if (k > 0 || body.position.x) {
    out.x += side * DOWN.side * Math.sin(k * Math.PI / 2); out.y += (DOWN.head - out.y) * (1 - Math.cos(k * Math.PI / 2)) + 0.07 * Math.abs(jolt) + (b.state === 'lie' ? 0.008 * Math.sin(t * 5) : 0);
    out.roll -= side * (DOWN.roll * k + 0.12 * jolt); out.pitch = 0.1 * jolt + (b.state === 'rise' ? -0.22 * Math.sin(k * Math.PI) : 0.12 * k); // looks down at the bicycle while getting up
    const gone = b.state === 'fall' ? smooth(0.5, 1, k) : k; body.position.set(-side * 0.25 * gone, -SLID.low * gone, -SLID.ahead * gone); body.rotation.z = -side * SLID.turn * 0.4 * gone; body.rotation.x = -0.12 * gone;
    if (k === 0) { body.position.set(0, 0, 0); body.rotation.x = body.rotation.z = 0; }
    for (const g of gloves) g.visible = !(b.state === 'lie' || (b.state === 'rise' && k > 0.35)); // the hands have let go
  }
}
if (EASY) setInterval(press, 60);
function tumble() { // the cry comes first, then the bicycle hits the road just as the head does
  play('skid', 0.45, side * 0.2, 0.85, 0.12); play('yell', CRY.yell, 0, 0.94 + 0.1 * Math.random(), 0.25); play('crash', CRY.crash, side * 0.2, 0.94 + 0.1 * Math.random(), 0.15, DOWN.fall - CRY.late);
}
