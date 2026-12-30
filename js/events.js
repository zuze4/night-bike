// What happens on the way back so that no two rides are the same (Day Bike): each time the road is begun from one of its ends, some of these are drawn by lot, and where.
// A pickup that comes the other way and throws water; elephants that cross; monkeys on the road, one of which takes a picture from whoever stops too long, and drops it by the road; and, once in a game, a message that arrives a night too late.
// Words: EVENTS in js/story.js. The animals: js/beasts.js; the pickup and the water: js/truck.js.
import * as THREE from 'three';
import { BACK, FLIP, HOMING, rand, smooth, hill, onMap } from './config.js';
import { scene } from './core.js';
import { turnAt } from './route.js';
import { bike } from './bike.js';
import { place, play, near, thud, scurry } from './sound.js';
import { spots } from './clues.js';
import { photo, speak, showPrint, lose, regain } from './photo.js';
import { glanceBack, buildPack, moveOne, moveGuide } from './friend.js';
import { hints, pause } from './guide.js';
import { buildElephant, moveElephant, buildMonkey, moveMonkey, buildFowl, buildChick, moveFowl } from './beasts.js';
import { buildTruck, spin, splash } from './truck.js';
import { EVENTS } from './story.js';

// ---------- config (metres, seconds) ----------
const LOTS = { first: 220, last: 260, hint: 110, clue: 45, bend: 0.014, first4: 4, later: [3, 4] }; // metres from the ends of the leg, from what the man shows, from a clue; how hard the road may turn there; how many on the first leg and on those after it
const LORRY = { from: 150, speed: 13, lane: 2.15, room: 2.35, edge: 5.1, sure: 26, shift: 3.2, brake: 9, behind: 45, horn: 42 }; // how much farther on than its place it comes into being, its speed and lane; how much room it leaves the rider, and how near it makes up its mind; how fast it swerves; from where it sounds its horn
const HERD = { go: 70, side: 9.6, speed: 1.45, rest: 2.4, bell: 4.2, stop: 7.5, brake: 6, guide: 11, calf: 3.3, small: 0.5 }; // elephants: they set off when the rider is so near; how far from the middle they come out; seconds she stands and looks, and when somebody rings; how near the rider can get, and how hard they brake; where the man stops; how far the little one is behind, and its size
const TROOP = { off: 5, fast: 2.2, near: 11, patient: 2.6, long: 26, run: 5.2, flee: 6.8, drop: [13, 3.7], guide: 5, pick: [2, 2.6] }; // monkeys: they bolt from a bicycle nearer than off and faster than fast; how near one must stand, and how long, until one dares; how long they stay; how fast they run; where the picture is dropped: metres ahead, to the side; how near one must ride to pick it up
const VAN = { ...LORRY, speed: 10.5, hide: [48, 14] };           // the one with the sheet over its load: from how far off, and until how far past him, the man turns his face away
const FOWL = { go: 66, side: 6.4, speed: 0.8, chicks: 7, gap: 0.31, behind: 1.3, stay: 2.4, off: 7.5, fast: 3.2, near: 2.4, dash: 4.6, guide: 8 }; // they set off when the rider is so near; where they come out; how far apart; the last one is so much farther behind, and stops in the middle; they scatter before a bicycle nearer than off and faster than fast, or nearer than near
const PACK = { speed: 7.2, from: 150, hail: 38, room: 1.25, edge: 4.1, seats: [[1.75, 0], [2.95, 1.5], [1.9, 3.5], [3.05, 5.2], [2.0, 7.6]], kits: [[0x7a7d78, 0x1c1d1f, 0xb9bab5], [0x2f4a3b, 0x6b1a15, 0x17181a], [0x8a6a24, 0x2a2c2e, 0x7b7f7e], [0x23262b, 0x8b8f90, 0x5a1512], [0x5e2320, 0x25436c, 0x1c1d1f]] }; // riders coming up: their places across the road and behind the first; jersey, frame, helmet
const NEWS = { from: 0.52, to: 0.8, time: 9 };                  // the message: between which parts of the way down, and how long it stays

const FAR = { elephants: 140, monkeys: 140 };                   // from how far off each is there already, where it is not 78: nothing may pop up before the rider, who sees 230 metres of road

export const events = { list: [], now: null, told: false, knew: false, legs: 0 }; // list: { what, z } still to come on this leg
let last = [], lorry = null, van = null, birds = null, pack = null, big = null, small = null, troop = null, card = null;
const own = g => { g.userData.rides = true; g.visible = false; scene.add(g); return g; }, high = (x, z) => Math.max(0, hill(BACK.value ? -x : x, onMap(z)));

export function buildEvents() {
  lorry = buildTruck(); own(lorry.group); van = buildTruck(true); own(van.group); pack = buildPack(PACK.kits); birds = [buildFowl(true, 1.45), buildFowl(false, 1.3), ...Array.from({ length: FOWL.chicks }, (_, i) => buildChick(i))]; for (const b of birds) own(b.group); big = buildElephant(1); small = buildElephant(HERD.small); own(big.group); own(small.group); troop = [1.35, 1.2, 1.05].map(buildMonkey); for (const m of troop) own(m.group);
  const c = document.createElement('canvas'); c.width = 256; c.height = 224; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  card = { c, t, photo: null, z: 0, x: 0, carried: false, mesh: new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.385), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.5 })) }; card.mesh.frustumCulled = false; card.mesh.rotation.order = 'YXZ'; own(card.mesh);
  place.ring = () => { if (HOMING.value) events.now?.ring?.(); };
}

// ---------- which, and where ----------
export function drawEvents(z) { // at the beginning of a leg, after the man's own lots
  events.now?.stop(); events.now = null; events.list.length = 0; const n = events.legs++ ? LOTS.later[Math.floor(Math.random() * LOTS.later.length)] : LOTS.first4, kinds = [];
  for (const [k] of Object.keys(KINDS).map(k => [k, Math.random() + (last.includes(k) ? 0.75 : 0)]).sort((a, b) => a[1] - b[1])) if (kinds.length < n && !(k === 'truck' && kinds.includes('covered')) && !(k === 'covered' && kinds.includes('truck'))) kinds.push(k); // what came on the last leg comes less often
  last = kinds.slice(); kinds.sort(() => Math.random() - 0.5);
  const from = z - LOTS.first, to = -FLIP + LOTS.last, part = (from - to) / kinds.length; if (part < 120) return;
  kinds.forEach((what, i) => { let at = 0; for (let k = 0; k < 40; k++) { at = from - part * (i + rand(0.12, 0.88)); if (free(at, what)) break; } events.list.push({ what, z: at }); });
}
function free(z, what) {
  if (Math.abs(turnAt(z)) > LOTS.bend || hints.some(h => Math.abs(h.z - z) < LOTS.hint)) return false; const m = onMap(z);
  for (const id in spots) for (const s of spots[id]) if (Math.abs(s.z - m) < LOTS.clue) return false;
  return what !== 'elephants' || high(8, z) < 0.6 && high(-8, z) < 0.6;
}
export function turnEvents() { events.now?.stop(); events.now = null; for (const e of events.list) e.z = -FLIP - e.z; if (card.photo && !card.carried) { card.x = -card.x; card.z = -FLIP - card.z; lay(); } } // the rider has turned round

// ---------- each of them: every frame until it answers true ----------
function drive(e, truck, how) { // a pickup that comes the other way
  let z = 0, x = how.lane, v = how.speed, want = x, set = false, horn = false, wet = false; const g = truck.group; z = e.z - how.from; truck.dress(); g.visible = true;
  return {
    step(dt, t, me, mx) {
      const gap = me - z; if (!set && gap < 60) { want = mx > how.lane - how.room ? mx + how.room <= how.edge ? mx + how.room : mx - how.room : how.lane; if (gap < how.sure) set = true; } else if (gap < -8) want = how.lane; // it goes round whoever is in its way
      const go = Math.sign(want - x) * Math.min(Math.abs(want - x), how.shift * dt); x += go; const tight = gap > 0 && gap < 22 && Math.abs(x - mx) < 1.6; v += ((tight ? 0 : how.speed) - v) * Math.min(1, dt * (tight ? 4 : 1.2)); if (tight && gap < 5) v = 0; z += v * dt;
      g.position.set(x, 0, z); g.rotation.set(0.004 * Math.sin(t * 13), Math.atan2(go / Math.max(dt, 0.001), Math.max(v, 4)) * 0.8, 0.006 * Math.sin(t * 9.7)); spin(truck, v * dt); for (const l of truck.lamps) l.visible = gap > 2;
      if (!horn && !how.hide && gap < how.horn) { horn = true; play('horn', 0.4, 0.3, 1, 0.35); play('horn', want === how.lane ? 0.34 : 0.5, 0.45, 1, 0.35, 0.36); }
      const beside = me - z; if (!wet && beside < 0.6) { wet = true; const close = smooth(6.5, 2.2, Math.abs(x - mx)); play('spray', 0.25 + 0.4 * close, 0.55, rand(0.9, 1.05), 0.05); if (close > 0.1 && v > 5) splash(close); }
      if (how.hide) { const from = moveGuide.where().z - z; pause.hide = from < how.hide[0] && from > -how.hide[1]; } const far = Math.abs(beside); place.lorry.k = Math.max(0, 1 - far / 85) ** 2.2; place.lorry.pan = (x > mx ? 1 : -1) * Math.min(0.85, 2.4 / Math.max(2.4, far) + 0.12); place.lorry.rate = (beside > 0 ? 1.06 : 0.9) * (0.7 + 0.3 * v / how.speed); return beside < -how.behind;
    },
    stop() { g.visible = false; pause.hide = false; place.lorry.k = 0; },
  };
}
const KINDS = {
  truck: e => drive(e, lorry, LORRY), covered: e => drive(e, van, VAN),
  elephants(e) {
    const from = Math.random() < 0.5 ? -1 : 1, calf = Math.random() < 0.6, herd = calf ? [big, small] : [big], she = { x: from * HERD.side, wait: 0, looked: false, rung: 0, called: -9, step: 0, going: false }; let speed = 0;
    herd.forEach((m, i) => { m.alarm = m.raise = m.yaw = 0; m.group.visible = true; m.group.position.set(from * (HERD.side + i * HERD.calf), 0, e.z + i * 0.7); m.group.rotation.y = -from * Math.PI / 2; });
    return {
      step(dt, t, me, mx) {
        const gap = me - e.z, on = Math.abs(she.x) < 5.8 || calf && Math.abs(she.x + from * HERD.calf) < 5.6;
        if (!she.going && gap < HERD.go) { she.going = true; if (gap > 0) { pause.z = e.z + HERD.guide; speak(me.hud, EVENTS.elephants, EVENTS.time); near('elephant', 1, 0.16, from * 0.5, 0.9); } }
        if (she.going && !she.looked && Math.sign(she.x) !== from && gap < 40) { she.looked = true; she.wait = HERD.rest; }
        she.wait = Math.max(0, she.wait - dt); const wish = she.going && !she.wait ? HERD.speed : 0; speed += (wish - speed) * Math.min(1, dt * 2); she.x -= from * speed * dt;
        const k = Math.min(1, dt * 2.6), look = she.wait > 0 || gap < 16 && on, side = from * 0.95; big.yaw += ((look ? Math.max(-0.95, Math.min(0.95, side)) : 0) - big.yaw) * k; const angry = t - she.called < 3.2 ? 1 : 0; big.alarm += ((angry ? 1 : she.wait ? 0.35 : 0) - big.alarm) * k; big.raise += ((t - she.called < 1.9 && angry ? 1 : 0) - big.raise) * Math.min(1, dt * 4);
        big.group.position.x = she.x; moveElephant(big, dt, t, speed); if (calf) { small.group.position.x = she.x + from * HERD.calf; small.yaw = from * 0.5 * smooth(0.3, 0.8, Math.sin(t * 0.7)); small.alarm = big.alarm * 0.7; moveElephant(small, dt, t + 3, speed); }
        for (const m of herd) m.group.position.y = high(m.group.position.x, e.z);
        if (speed > 0.4 && (she.step += dt * speed) > 0.55) { she.step = 0; thud(0.5 * smooth(45, 4, Math.abs(gap)), -she.x * -0.08); }
        if (on && gap > 0) bike.speed = Math.min(bike.speed, Math.sqrt(2 * HERD.brake * Math.max(0, gap - HERD.stop))); // nobody rides under an elephant
        if (!on && she.going && Math.sign(she.x) !== from) pause.z = null;
        this.t = t; this.gap = gap; return gap < -30 || Math.abs(she.x) > HERD.side + 6 && Math.sign(she.x) !== from;
      },
      ring() { if (Math.abs(this.gap) < 45 && this.t - she.called > 4) { she.called = this.t; she.wait = Math.max(she.wait, HERD.bell); near('elephant', she.rung++ % 2 ? 2 : 0, 0.5, 0.1, 1); } }, // it does not like that
      stop() { for (const m of herd) m.group.visible = false; pause.z = null; },
    };
  },
  monkeys(e) {
    const seat = [[-0.45, 0], [-5.2, -1.6], [5.1, 1.2]], state = troop.map((m, i) => ({ m, x: seat[i][0], z: e.z + seat[i][1], vx: 0, vz: 0, v: 0, y: 0, face: 0 })), thief = state[0]; let mode = 'sit', stood = 0, stayed = 0, time = 0, spoke = false, taken = null, called = 0;
    const flee = () => { mode = 'gone'; time = 0; pause.z = null; near('monkey', 0, 0.42, 0.2, 1.25); state.forEach((s, i) => { s.to = [(i === 2 || (i === 0 && s.x > 0.5) ? 1 : -1) * 15, s.z - 5 - i]; s.v = TROOP.flee; }); };
    for (const s of state) { s.m.group.visible = true; s.m.held = null; }
    const head = (s, dt, x, z, v) => { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), k = Math.min(d, v * dt); if (d > 0.01) { s.x += dx / d * k; s.z += dz / d * k; s.face = Math.atan2(dx, dz); } s.v = d > 0.05 ? v : 0; return d < 0.12; };
    return {
      step(dt, t, me, mx) {
        const gap = me - e.z; time += dt;
        if (!spoke && gap < 40) { spoke = true; pause.z = e.z + TROOP.guide; speak(me.hud, EVENTS.monkeys, EVENTS.time); near('monkey', 1, 0.2, -0.4, 1.15); }
        if (mode === 'sit') {
          if (gap < TROOP.near + 3) stayed += dt; if (gap < TROOP.near && bike.speed < 0.6) stood += dt; else stood = Math.max(0, stood - dt);
          if (gap < TROOP.off && bike.speed > TROOP.fast || gap < 1.8 || stayed > TROOP.long) flee(); // too near and too fast, or tired of it
          else if (stood > TROOP.patient && photo.found.length && !document.querySelector('#album').classList.contains('show')) { mode = 'steal'; time = 0; }
        } else if (mode === 'steal') {
          if (head(thief, dt, mx + 0.42, me - 1.15, TROOP.run)) { taken = lose(); if (!taken) return flee(); mode = 'away'; time = 0; carry(taken); speak(me.hud, EVENTS.stolen, EVENTS.time); near('monkey', 2, 0.5, 0.2, 1.3); play('knock', 0.3, 0.1, 1.5); pause.z = null; const side = mx > 0 ? -1 : 1; card.x = side * TROOP.drop[1]; card.z = me - TROOP.drop[0]; thief.to = [card.x, card.z]; }
          thief.y = 0.75 * smooth(1.1, 0.1, Math.hypot(thief.x - mx - 0.42, thief.z - me + 1.15));
        } else if (mode === 'away') {
          thief.y = Math.max(0, thief.y - dt * 2.4); if (head(thief, dt, ...thief.to, TROOP.run)) { drop(); flee(); }
        } else { let left = 0; for (const s of state) if (!head(s, dt, ...s.to, TROOP.flee)) left++; thief.y = Math.max(0, thief.y - dt * 2.4); if (!left || time > 6) return true; }
        for (let i = 0; i < 3; i++) {
          const s = state[i]; if (mode === 'sit' || (i && mode !== 'gone')) { s.v = 0; const w = Math.atan2(mx - s.x, me - s.z); s.face = i ? w * 0.75 : w * 0.9; s.m.look = 0; }
          s.m.group.position.set(s.x, high(s.x, s.z) + s.y, s.z); const turn = Math.atan2(Math.sin(s.face - s.m.group.rotation.y), Math.cos(s.face - s.m.group.rotation.y)); s.m.group.rotation.y += turn * Math.min(1, dt * 10); moveMonkey(s.m, dt, t, s.v, i * 1.7); s.m.shade.visible = s.y < 0.1;
        }
        if (card.carried) { thief.m.group.updateMatrixWorld(true); thief.m.paw.getWorldPosition(card.mesh.position); card.mesh.position.y += 0.12; card.mesh.rotation.set(-0.5, thief.m.group.rotation.y + 0.5, 0.3); }
        if (mode === 'sit' && gap < 25 && (called -= dt) < 0) { called = rand(4, 8); near('monkey', Math.floor(rand(0, 3)), 0.14, rand(-0.6, 0.6), 1.2); }
        return gap < -40;
      },
      stop() { if (card.carried) drop(); for (const m of troop) m.group.visible = false; pause.z = null; },
    };
  },
  fowl(e) { // the cock first, then the hen, then her chicks in a row; the last one stops in the middle of the road
    const from = Math.random() < 0.5 ? -1 : 1, state = birds.map((b, i) => ({ b, x: from * (FOWL.side + (i < 2 ? i * 0.75 : 1.05 + (i - 1) * FOWL.gap + (i === birds.length - 1 ? FOWL.behind : 0))), z: e.z + (i ? 0.16 * Math.sin(i * 2.4) : -0.3), v: 0, y: 0, to: null })), late = state[state.length - 1]; let mode = 'wait', time = 0, spoke = false, stay = FOWL.stay, paws = 0;
    for (const s of state) { s.b.group.visible = true; s.b.group.rotation.y = -from * Math.PI / 2; }
    return {
      step(dt, t, me, mx) {
        const gap = me - e.z; time += dt; if (!spoke && gap < 38) { spoke = true; pause.z = e.z + FOWL.guide; speak(me.hud, EVENTS.fowl, EVENTS.time); } if (mode === 'wait' && gap < FOWL.go) mode = 'walk';
        if (mode === 'walk' && (gap < FOWL.off && gap > -1 && bike.speed > FOWL.fast || gap < FOWL.near && gap > -1)) { mode = 'gone'; time = 0; scurry('burst', 0.1); scurry('away', from * 0.4); for (const s of state) { const d = Math.abs(s.x - mx) < 0.5 ? (Math.abs(s.x) < 4.5 ? -from : Math.sign(s.x)) : Math.sign(s.x - mx); s.to = d * rand(8.5, 10); s.v = FOWL.dash * rand(0.75, 1.1); s.turn = rand(-1.2, -0.2); } }
        let left = 0;
        state.forEach((s, i) => {
          let v = 0, flap = 0; if (mode === 'walk') { const hold = s === late && stay > 0 && s.x * from < 0.9; if (hold) { if (state[1].x * from < -4) stay -= dt; } else v = s === late && stay <= 0 ? FOWL.speed * 2.6 : FOWL.speed * (i < 2 ? 1 : 1 + 0.35 * Math.max(0, Math.sin(t * 2.3 + i * 1.9))); s.x -= from * v * dt; if (s.x * from > -7) left++; }
          else if (mode === 'gone') { const d = Math.sign(s.to - s.x), k = i < 2 ? Math.max(0, Math.sin(Math.min(1, time / 1.7) * Math.PI)) : 0; v = s.v; s.x += d * Math.min(Math.abs(s.to - s.x), v * dt); s.z += s.turn * v * 0.3 * dt; s.y = k * (i ? 0.8 : 1.5); flap = Math.min(1, k * 3); if (Math.abs(s.to - s.x) > 0.1) left++; const w = Math.atan2(d, s.turn * 0.3), g = s.b.group.rotation; g.y += Math.atan2(Math.sin(w - g.y), Math.cos(w - g.y)) * Math.min(1, dt * 14); }
          s.b.group.position.set(s.x, high(s.x, s.z) + s.y, s.z); moveFowl(s.b, dt, t + i, v, flap);
        });
        if (mode === 'walk' && !left) pause.z = null; if (mode === 'walk' && gap < 12 && (paws -= dt) < 0) { paws = rand(0.5, 1.2); scurry('paws', -late.x * 0.1); } if (mode === 'gone' && time > 0.12 && time < 1.2 && (paws -= dt) < 0) { paws = 0.13; play('flap', 0.3, state[0].x * 0.12, rand(0.95, 1.1), 0.1); }
        if (gap < -4) pause.z = null; return gap < -25 || mode !== 'wait' && !left && gap < -4 || mode === 'walk' && !left;
      },
      stop() { for (const b of birds) b.group.visible = false; pause.z = null; },
    };
  },
  pack() { // riders on their way up: they greet, and the last of them knows the man
    let z = null, rung = 0, spoke = false, asked = null; const xs = PACK.seats.map(s => s[0]);
    return {
      step(dt, t, me, mx) {
        if (z === null) { z = me - 74 - PACK.from; for (const r of pack) r.group.visible = true; } z += PACK.speed * dt; const gap = me - z, man = moveGuide.where(); let left = 0;
        if (gap < PACK.hail && !spoke) { spoke = true; this.ring(); speak(me.hud, EVENTS.pack, 1.9); }
        pack.forEach((r, i) => {
          const s = PACK.seats[i], rz = z - s[1] - 0.25 * Math.sin(t * 0.5 + i * 2), d = me - rz; let want = s[0] + 0.1 * Math.sin(t * 0.6 + i); if (d < 26 && d > -2 && Math.abs(want - mx) < PACK.room) want = mx + PACK.room < PACK.edge ? mx + PACK.room : mx - PACK.room; const go = (want - xs[i]) * Math.min(1, dt * 2.4); xs[i] += go;
          const last = i === pack.length - 1; if (last && !events.knew && BACK.value && man.z - rz < 7 && man.z - rz > -1 && Math.abs(me - man.z) < 30) { events.knew = true; asked = t; speak(me.hud, EVENTS.knew, 4.6); }
          const at = last && asked !== null ? Math.max(-1.3, Math.min(1.3, Math.atan2(xs[i] - man.x, man.z - rz + 0.01))) : d < 12 && d > 0 ? Math.min(0.8, Math.atan2(xs[i] - mx, d)) : 0, k = r.look = (r.look ?? 0) + (at - (r.look ?? 0)) * Math.min(1, dt * 6);
          r.group.position.set(xs[i], 0, rz); r.group.rotation.set(0, Math.PI + go / Math.max(dt, 0.001) / PACK.speed * 0.8, Math.atan(turnAt(rz) * PACK.speed ** 2 / 9.8) + 0.02 * Math.sin(r.pedal)); moveOne(r, dt, t, PACK.speed, k, smooth(14, 9, d) * smooth(3, 7, d) * (i % 2 ? 0.4 : 1)); if (d > -14) left++;
        });
        if (asked !== null) pause.hide = t - asked > 0.7 && t - asked < 6; this.gap = gap; if (rung && t > rung) { rung = 0; play('bell', 0.12, 0.35, 1.12, 0.25); } this.t = t; return !left && (asked === null || t - asked > 6);
      },
      ring() { if (this.gap < 45 && this.gap > -8) { play('bell', 0.16, 0.3, 1.07, 0.25, 0.25); rung = this.t + 0.8; } }, // a bell for a bell
      stop() { for (const r of pack) r.group.visible = false; pause.hide = false; },
    };
  },
};

// ---------- the stolen picture ----------
function carry(p) {
  if (card.photo && card.photo.id !== p.id && !photo.found.some(q => q.id === card.photo.id)) card.photo = null; // an older one has blown away
  card.photo = p; card.carried = true; card.mesh.visible = true; const g = card.c.getContext('2d'); g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, 256, 224); g.fillStyle = '#556'; g.fillRect(12, 12, 232, 166); const i = new Image(); i.onload = () => { g.drawImage(i, 12, 12, 232, 166); card.t.needsUpdate = true; }; i.src = p.src; card.t.needsUpdate = true;
}
const lay = () => { card.mesh.position.set(card.x, high(card.x, card.z) + 0.17, card.z); card.mesh.rotation.set(-0.95, card.x > 0 ? -0.35 : 0.35, 0.12); };
function drop() { card.carried = false; lay(); }
function pickUp(z, x) { // it lies by the road until somebody rides up to it; a new picture of the same thing makes it worthless
  if (!card.photo || card.carried) return; if ([...photo.found, ...photo.given].some(p => p.id === card.photo.id)) { card.photo = null; card.mesh.visible = false; return; }
  card.mesh.visible = Math.abs(z - card.z) < 90; if (photo.on || Math.abs(z - card.z) > TROOP.pick[0] || Math.abs(x - card.x) > TROOP.pick[1]) return;
  if (regain(card.photo)) { showPrint(card.photo, 2.4); play('click', 0.3, 0, 0.8); card.photo = null; card.mesh.visible = false; }
}

// ---------- the message ----------
const phone = document.createElement('div'); phone.id = 'news'; phone.setAttribute('role', 'status'); document.body.append(phone); let shown = 0;
function news(dt, z) {
  if (shown) { if (!photo.on) shown = Math.max(0, shown - dt); if (!shown) phone.classList.remove('show'); return; }
  const k = -z / FLIP; if (events.told || !BACK.value || k < NEWS.from || k > NEWS.to || photo.on || events.now || bike.speed < 2) return; if (k < events.at) return;
  events.told = true; shown = NEWS.time; const line = (c, s) => { const d = document.createElement(c); d.textContent = s; return d; }, { who, sent, lines } = EVENTS.news; phone.replaceChildren(line('b', who), line('i', sent), ...lines.map(l => line('p', l))); phone.classList.add('show'); play('buzz', 0.4, 0, 1); play('buzz', 0.4, 0, 1, 0, 0.55); glanceBack();
}
events.at = rand(NEWS.from, NEWS.to - 0.08);

// ---------- each frame ----------
const me = { hud: null, valueOf() { return this.z; }, z: 0 }; // where the rider is, with the voice of whoever speaks
export function updateEvents(dt, t, z, x, hud, still) { // still: the rider is with the officer, or turning round
  if (still) { if (events.now) { events.now.stop(); events.now = null; } return; }
  me.z = z; me.hud = hud; news(dt, z); pickUp(z, x);
  if (!events.now) { for (const e of events.list) { const gap = z - e.z; if (gap < (FAR[e.what] ?? 78) && gap > 20) { events.now = KINDS[e.what](e); events.now.what = e.what; events.list.splice(events.list.indexOf(e), 1); break; } } }
  if (events.now && events.now.step(dt, t, me, x)) { events.now.stop(); events.now = null; }
}
