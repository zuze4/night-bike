// Three things near the end that have no face: a motorcycle that comes up from behind and goes by, though nothing is there to see, and a moment when the bicycle nearly goes over for no reason, and a tree that comes down ahead.
// js/story.js says where (PURSUIT, STUMBLE, TIMBER); js/sound.js makes the engine from place.engine and place.passed.
import { START_Z, smooth } from './config.js';
import { place, play } from './sound.js';
import { mood } from './dread.js';
import { bike } from './bike.js';
import { upset } from './balance.js';
import { PURSUIT, STUMBLE, TIMBER } from './story.js';

// ---------- config ----------
const CHASE = { time: 8.5, away: 7.5, still: 2.2, fear: 0.75 }; // seconds from the first far sound until it is beside the rider; seconds until it has died away ahead; seconds of dead silence after that; how much it frightens
const LURCH = { side: 1, fear: 0.6, skid: 0.4 };     // which way the bar is wrenched, how much it frightens, how loud the tyres are

const FELL = { gain: 1.75, pan: 0.08, echo: 0.6, hush: 7, hit: 4.4, fear: 0.7 }; // the tree: loudness, side, echo, seconds of silence it leaves, seconds from the first crack until it hits the ground, how much that frightens

let cracked = -START_Z > TIMBER, falling = 0;
let engine = -START_Z > PURSUIT ? 2 : 0, t = engine ? CHASE.still : 0, stumbled = -START_Z > STUMBLE; // engine: 0 not yet, 1 coming, 2 gone, 3 going away ahead
export const behind = { get engine() { return engine; }, get stumbled() { return stumbled; }, get cracked() { return cracked; } }; // for trying things out
export function updateBehind(dt, z) {
  if (engine === 0 && -z >= PURSUIT) { engine = 1; t = 0; }
  if (engine === 1) {
    t += dt; const k = Math.min(1, t / CHASE.time); place.engine = k; mood.fear = Math.max(mood.fear, CHASE.fear * smooth(0.45, 1, k));
    if (k === 1) { engine = 3; t = 0; }
  } else if (engine === 3) {
    t += dt; place.passed = Math.min(1, t / CHASE.away);
    if (place.passed === 1) { engine = 2; t = 0; place.engine = place.passed = 0; place.owl.hush = 1; } // not a sound
  } else if (engine === 2 && t < CHASE.still) { t += dt; if (t >= CHASE.still) place.owl.hush = 0; }
  if (!cracked && -z >= TIMBER) { cracked = true; falling = FELL.hit; place.hush = Math.max(place.hush, FELL.hush); play('timber', FELL.gain, FELL.pan, 1, FELL.echo); mood.fear = Math.max(mood.fear, 0.35); }
  if (falling > 0) { falling -= dt; if (falling <= 0) mood.fear = Math.max(mood.fear, FELL.fear); }
  if (!stumbled && -z >= STUMBLE) { stumbled = true; if (bike.speed > 1) { upset(LURCH.side); play('skid', LURCH.skid * Math.min(1, bike.speed / 6), 0, 0.92, 0.1); mood.fear = Math.max(mood.fear, LURCH.fear); } }
}
