// The man of the morning rides along once, down to the gate and no other way. If the rider turns round he does not wait: he goes on down at his own pace, and shows things again only if he is caught up with before he gets there (`along`). On that one way he shows the rider a few of the clues: two or three are drawn by lot, and with them about three things that mean nothing (FAKES). He pulls over beside one, looks at it and points. The rest the rider has to see alone.
// Words: POINT in js/story.js. The clues: EVIDENCE there and `spots` in js/clues.js. He himself: js/friend.js.
import { BACK, FLIP, GATE_Z, smooth } from './config.js';
import { spots } from './clues.js';
import { photo, speak } from './photo.js';
import { moveGuide, sendGuide } from './friend.js';
import { EVIDENCE, FAKES, HOME, POINT } from './story.js';

// ---------- config (metres, seconds) ----------
const SHOW = { least: 2, most: 3, false: 3, apart: 75, soon: 60, call: 46, past: 1.2, off: 3.4, room: 1.5, lane: -1.9, clear: 1.2, by: 9, wait: 40, raise: 0.7 }; // how many he shows, and how many things that mean nothing besides, not nearer to one another than this; from how far off he heads for it and from how far he calls; how far beyond it he stops, how far to the side, how far from what lies on the road; the lane that is kept free for the rider; how far the rider is past before he gives up, how long he waits; how long his arm takes

const ALONE = { pace: 6.6, seen: 225, joins: 24, gate: -FLIP - GATE_Z + 12 }; // by himself: metres a second; from how far off he can be seen; how near the rider has to come; where his way ends
export const along = { state: 'with', z: 0 }; // 'with' the rider, 'ahead' by himself, 'gone' once he is at the gate; z: where he is then, on the way down
export const hints = []; // { id, x, z } still to be shown on this leg
export const pause = { z: null, hide: false }; // where he has to stop for something on the road (js/events.js); hide: he does not want to be seen
const plan = { hide: 0, halt: null, line: null, point: 0, dx: 0, dz: 0 };
let now = null, called = false, waited = 0, last = ''; try { last = localStorage.getItem('pointed') ?? ''; } catch { /* storage may be blocked */ }
const known = id => photo.refused.has(id) || photo.found.some(p => p.id === id) || photo.given.some(p => p.id === id);
const turned = s => BACK.value ? { x: -s.x, z: -FLIP - s.z } : { x: s.x, z: s.z };
const pick = list => list[Math.floor(Math.random() * list.length)];
export function drawLots(z) { // at the beginning of a leg; not the same ones as the last time
  const left = EVIDENCE.filter(e => !known(e.id) && spots[e.id]?.some(s => turned(s).z < z - SHOW.soon)).map(e => e.id), n = Math.min(SHOW.least + Math.floor(Math.random() * (SHOW.most - SHOW.least + 1)), Math.max(1, left.length - 1));
  let ids = []; for (let i = 0; i < 9 && (!i || ids.join() === last); i++) ids = left.slice().sort(() => Math.random() - 0.5).slice(0, n).sort();
  last = ids.join(); try { localStorage.setItem('pointed', last); } catch { /* storage may be blocked */ }
  hints.length = 0; now = null;
  for (const id of ids) { const list = spots[id].map(turned).filter(s => s.z < z - SHOW.soon), s = id === 'radio' ? pick(list) : list[list.length - 1]; hints.push({ id, x: s.x, z: s.z }); }
  for (const f of FAKES.slice().sort(() => Math.random() - 0.5)) { const s = turned(spots[f.id][0]); if (hints.length >= ids.length + SHOW.false) break; if (!known(f.id) && s.z < z - SHOW.soon && hints.every(h => Math.abs(h.z - s.z) > SHOW.apart)) hints.push({ id: f.id, x: s.x, z: s.z }); }
}
export function partWays() { if (!BACK.value && along.state === 'with') { along.state = 'ahead'; along.z = moveGuide.where().z; } photo.alone = along.state !== 'with'; if (along.state !== 'with') sendGuide(along.state === 'gone' ? 1e5 : along.z, false); } // the rider has turned round
export function staysThere() { along.state = 'gone'; photo.alone = true; hints.length = 0; sendGuide(1e5, false); } // he has been at the gate
function byHimself(dt, t, z, x) {
  if (along.state === 'gone') return; const gap = z - along.z, seen = BACK.value && gap < ALONE.seen;
  if (along.z < ALONE.gate) return staysThere();
  if (!seen) { along.z -= ALONE.pace * dt; sendGuide(along.z, false); return; }
  if (gap < ALONE.joins) { along.state = 'with'; photo.alone = false; plan.pace = null; sendGuide(along.z, true); return; }
  sendGuide(along.z, true); plan.pace = ALONE.pace; plan.halt = null; plan.hide = 0; moveGuide(dt, t, z, HOME.guide, plan, 0, x); along.z = moveGuide.where().z;
}
export function turnHints() { now = null; plan.point = 0; plan.halt = plan.line = null; for (const h of hints) { h.x = -h.x; h.z = -FLIP - h.z; } } // the rider has turned round: they are still where they were
function place(h) { // where he stands: a little beyond it, out of the rider's lane and not on top of it
  let x = Math.sign(h.x) * Math.min(SHOW.off, Math.abs(h.x) - SHOW.room); if (Math.abs(x - SHOW.lane) < SHOW.clear) x = 0.2; return x;
}
export function guideRider(dt, t, z, x, hud) {
  if (along.state !== 'with') return byHimself(dt, t, z, x);
  if (!now) { for (const h of hints) if (z - h.z < SHOW.soon && z - h.z > 12) { now = h; called = false; waited = 0; plan.halt = h.z - SHOW.past; plan.line = place(h); } }
  let there = false;
  if (now) {
    const gap = z - now.z, seen = known(now.id); if (!called && gap < SHOW.call && !seen) { called = true; speak(hud, [POINT.who, pick(POINT.lines)], POINT.time); }
    const g = moveGuide.where(); there = g.speed < 1.5 && Math.abs(g.z - plan.halt) < 2; if (there) waited += dt; plan.dx = now.x - g.x; plan.dz = now.z - g.z;
    if ((seen && !photo.k) || gap < -SHOW.by || waited > SHOW.wait) { hints.splice(hints.indexOf(now), 1); now = null; plan.halt = null; there = false; }
  }
  const held = pause.z !== null && moveGuide.where().z > pause.z - 3; if (held) { plan.halt = pause.z; plan.line = -3.1; } else if (!now) plan.halt = null;
  plan.hide += ((pause.hide ? 1 : 0) - plan.hide) * Math.min(1, dt * 3); if (plan.hide < 0.01) plan.hide = 0;
  plan.point = Math.min(1, Math.max(0, plan.point + (there ? dt : -dt) / SHOW.raise));
  moveGuide(dt, t, z, HOME.guide, plan, smooth(0, 1, plan.point), x);
}
