// The end of Day Bike: at the gate the rider tells the park officer what happened. He asks, and the player answers each question with one of their own pictures. What he asks is drawn by lot once for each game.
// A question the player has no picture for is left open: he says roughly where to look, and sends the rider back up. Answered ones are not asked again. Only when all are answered does the film go on to its end.
// Words and which picture answers what: REPORT in js/story.js. The officer: js/officer.js; the man who rode along: cast.man in js/wake.js. A tap, Space or Enter goes on; pictures with a tap, the arrows and Enter, or the keys 1 to 9.
import * as THREE from 'three';
import { FLIP, GATE_Z, smooth } from './config.js';
import { scene, camera, body } from './core.js';
import { bent } from './route.js';
import { pose, shade } from './cyclist.js';
import { buildOfficer, moveOfficer } from './officer.js';
import { cast } from './wake.js';
import { photo, showPrint } from './photo.js';
import { place, hardStep } from './sound.js';
import { REPORT, FAKES } from './story.js';

// ---------- config: places are [metres from the middle of the road, metres before the gate] on the way down ----------
const EYES = [2.55, 8.7, 1.6], OFFICER = [4.35, 6.75], MAN = [-0.55, 5.6], BIKES = [[0.75, 3.5, -0.5], [-2.35, 4.7, 0.3]]; // the rider's eyes; the two men; the rider's bicycle and his, and which way they stand
const LOOK = { officer: [0, 1.5], road: [-1.3, 0.95] };          // what the rider looks at: beside the officer, metres up; where the other man stood
const FOV = { near: 36, wide: 50, tall: 16 };                     // tall: so much more on a narrow screen
const TIME = { dark: 1.1, open: 2, turn: 1.7, print: 0.5, call: 1.3, gone: 4.2, out: 2.6, back: 1.3 }; // seconds

// ---------- the pictures to choose from ----------
const strip = document.createElement('div'); strip.id = 'proof'; strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', REPORT.choose); document.body.append(strip);
const other = { ...REPORT.other, ...Object.fromEntries(FAKES.map(f => [f.id, f.reply])) }; // what he says of pictures that answer nothing
const NONE = {}; let chosen = null; // NONE: the player has no such picture
function lay() {
  const none = document.createElement('button'); none.className = 'none'; none.textContent = REPORT.lack; none.onclick = () => { none.blur(); if (asking) chosen = NONE; };
  strip.replaceChildren(...photo.found.map((p, i) => {
    const b = document.createElement('button'), m = document.createElement('img'), n = document.createElement('b'); m.src = p.src; m.alt = p.note; n.textContent = i < 9 ? i + 1 : ''; n.hidden = i > 8; b.append(m, n);
    b.addEventListener('mousedown', e => e.preventDefault()); b.onclick = () => { b.blur(); if (asking) chosen = p; }; return b;
  }), none);
  strip.classList.toggle('many', photo.found.length > 7); document.body.classList.add('proof'); document.body.style.setProperty('--proof', strip.offsetHeight + 'px');
}
const clear = () => document.body.classList.remove('proof');
addEventListener('resize', () => { if (asking) document.body.style.setProperty('--proof', strip.offsetHeight + 'px'); });

// ---------- the film ----------
export const report = { on: false, stage: 'dark', time: 0, asks: null, now: null, line: 0, visits: 0, back: false, done: false }; // stages: dark, first (or again), turn, open, ask, answer, then short, back, or sum, call, last, gone, out. asks: this game's questions, with .done and, while he is asked, .passed; now: the one being asked; back: the rider is to be sent up again
function draw() { const l = REPORT.asks.filter(q => !q.always).sort(() => Math.random() - 0.5).slice(0, REPORT.more); report.asks = REPORT.asks.filter(q => q.always || l.includes(q)).map(q => ({ ...q, done: false, passed: false })); }
const onward = () => { report.now = report.asks.find(q => !q.done && !q.passed); next(report.now ? 'ask' : report.asks.every(q => q.done) ? 'sum' : 'short'); };
let officer = null, asking = false, tap = false, shown = null, said = 0, list = null, wrong = 0, look = 1, heard = 0, trod = 0, own = 0;
const next = name => { report.stage = name; report.time = 0; report.line = 0; tap = false; shown = null; trod = 0; };
addEventListener('pointerdown', e => { if (report.on && !e.target.closest?.('button')) tap = true; });
addEventListener('keydown', e => {
  if (!report.on || e.repeat || e.ctrlKey || e.metaKey) return; const all = [...strip.children].filter(b => !b.disabled), on = all.indexOf(document.activeElement);
  if (asking) {
    if (/^Digit[1-9]$/.test(e.code)) { const b = strip.children[e.code.slice(5) - 1]; if (b && b !== strip.lastChild) b.click(); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') all[(on + 1) % all.length]?.focus();
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') all[(on < 0 ? 0 : on - 1 + all.length) % all.length]?.focus();
  } else if (['Space', 'Enter', 'ArrowUp', 'KeyW', 'ArrowRight'].includes(e.code) && !e.target.closest?.('button')) tap = true;
});
export function skipReport() { // past what is only told, never past a question
  if (!report.on) return; const s = report.stage; if (['first', 'again', 'turn', 'open'].includes(s)) onward(); else if (s === 'short') next('back'); else if (['sum', 'call', 'last', 'gone'].includes(s)) next('out');
}

function words(hud, l) { // shows l[report.line]; answers true when all of it has been read
  const w = l[report.line]; if (w !== shown) { shown = w; said = report.time; tap = false; hud.talk(w[0], w[1]); }
  if (tap && report.time - said > 0.45) { tap = false; report.line++; if (report.line >= l.length) { report.line = 0; shown = null; hud.talk(''); return true; } }
  tap = false; return false;
}
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), eye = V(), aim = V(), a = V(), b = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), gateZ = -FLIP - GATE_Z;
const put = (p, x, before, y = 0) => p.set(x, y, gateZ + before);
export function startReport() {
  report.on = true; report.visits++; if (!report.asks) draw(); for (const q of report.asks) q.passed = false; if (!officer) { officer = buildOfficer(); scene.add(officer.group); } const { man, bikes, shades } = cast;
  put(officer.group.position, ...OFFICER); officer.group.visible = true; put(eye, EYES[0], EYES[1], EYES[2]);
  scene.add(man.group); put(man.group.position, ...MAN); man.group.visible = report.visits === 1; man.k = man.reach = man.hold = man.grip = man.step = 0; for (const m of man.mats) m.color.setScalar(1); // both stand on the road as it is ridden now, not on the one turned round
  bikes.forEach((g, i) => { const [x, z, turn] = BIKES[i], s = shades[i]; scene.add(g, s); put(g.position, x, z); g.rotation.set(0, turn, 0.11); g.visible = s.visible = !i || report.visits === 1; put(s.position, x, z, 0.012); s.rotation.y = turn; });
}
export function leaveReport() { // back on the bicycle
  report.on = report.back = false; next('dark'); heard = 0; officer.group.visible = false; const { man, bikes, shades } = cast; man.group.visible = false; for (const o of [...bikes, ...shades]) o.visible = false; document.body.classList.remove('asked');
}
const facing = (g, x, z) => { g.rotation.y = Math.atan2(g.position.x - x, g.position.z - z); };
export function filmReport(dt, t, hud) { // every frame, once the rider stands at the gate with shut eyes
  report.time += dt; const s = report.stage, T = report.time, { man, bikes, shades } = cast; let lids = 1.6, to = 0, call = 0;
  if (s === 'dark') { lids = 0; look = 1; if (!report.on) { document.body.classList.add('film'); startReport(); } if (trod < 2 && T > 0.25 + 0.5 * trod) hardStep(0.3, 0.1, 0.95 + 0.05 * trod++); if (T > TIME.dark) next(report.visits > 1 ? 'again' : 'first'); }
  else if (s === 'again') { lids = 1.6 * smooth(0, TIME.open * 0.8, T); look = 0; if (T > TIME.open * 0.6 && words(hud, REPORT.again)) onward(); }
  else if (s === 'first') { lids = 1.6 * smooth(0, TIME.open * 0.8, T); to = 1; if (T > TIME.open * 0.6 && words(hud, REPORT.first)) next('turn'); }
  else if (s === 'turn') { if (T > TIME.turn) next('open'); }
  else if (s === 'open') { if (words(hud, REPORT.open)) onward(); }
  else if (s === 'ask') {
    const q = report.now; if (!shown) { shown = q; hud.talk(REPORT.officer, q.ask); chosen = null; asking = true; lay(); }
    if (chosen) {
      asking = false; clear(); const p = chosen, right = p.id === q.id, drop = () => photo.found.splice(photo.found.indexOf(p), 1);
      if (p === NONE) { q.passed = true; list = [[REPORT.officer, q.where]]; }
      else if (right) { q.done = true; wrong = 0; photo.given.push(p); drop(); list = q.then; showPrint(p, 1e9); }
      else { const why = report.asks.some(a => a.id === p.id) ? null : other[p.id]; if (why) { photo.refused.add(p.id); drop(); } list = [[REPORT.officer, why ?? REPORT.no[wrong++ % REPORT.no.length]]]; showPrint(p, 2.2); } // what means nothing takes up no more room
      next('answer'); report.right = right;
    }
  }
  else if (s === 'answer') { if (T > TIME.print && words(hud, list)) { showPrint.hide(); onward(); } else if (report.line > 0) showPrint.hide(); }
  else if (s === 'short') { if (words(hud, REPORT.short)) next('back'); }
  else if (s === 'back') { lids = 1.6 * (1 - smooth(0, TIME.back, T)); hud.talk(''); if (T > TIME.back + 0.3) report.back = true; }
  else if (s === 'sum') { if (words(hud, REPORT.sum)) next('call'); }
  else if (s === 'call') { call = 1; if (T > TIME.call && words(hud, REPORT.call)) next('last'); }
  else if (s === 'last') { if (words(hud, REPORT.last)) next('gone'); }
  else if (s === 'gone') { to = 1; if (T > TIME.gone || (tap && T > 2.4)) next('out'); }
  else if (s === 'out') { to = look > 0.5 ? 1 : 0; lids = 1.6 * (1 - smooth(0.2, TIME.out, T)); hud.talk(''); showPrint.hide(); if (T > TIME.out + 0.3 && !report.done) { report.done = true; hud.card(REPORT.end, photo.given); hud.over(); } }
  document.body.classList.toggle('asked', s === 'ask' || s === 'answer'); hud.lids(lids); body.visible = false; if (!officer) return;

  // ----- the rider -----
  look += (to - look) * Math.min(1, dt * 2.4); const k = smooth(0, 1, look), sway = 0.005 * Math.sin(t * 1.4);
  bent(eye.x, eye.y + sway, eye.z, camera.position); const o = officer.group.position, m = man.group.position;
  bent(o.x + LOOK.officer[0], LOOK.officer[1] - (asking ? 0.1 : 0), o.z, aim); camera.quaternion.setFromRotationMatrix(M.lookAt(camera.position, aim, UP));
  bent(m.x + LOOK.road[0], LOOK.road[1], m.z - 0.8, aim); Q.setFromRotationMatrix(M.lookAt(camera.position, aim, UP)); camera.quaternion.slerp(Q, k); camera.rotateZ(0.004 * Math.sin(t * 0.6));
  const fov = FOV.near + (FOV.wide - FOV.near) * k + (camera.aspect < 1 ? FOV.tall : 0); if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

  // ----- the two men: he slips away while the rider is busy with the officer -----
  const here = !['sum', 'call', 'last', 'gone', 'out'].includes(s); if (man.group.visible && !here && look < 0.02) { man.group.visible = bikes[1].visible = shades[1].visible = false; }
  if (man.group.visible) { facing(man.group, eye.x, eye.z); man.look.yaw = -0.5 * (1 - look); man.look.pitch = -0.05; man.look.tilt = 0; pose(man, t); }
  const writes = s === 'answer' && report.right ? 1 : s === 'open' || s === 'ask' ? 0.25 : 0; officer.writing += (writes - officer.writing) * Math.min(1, dt * 3); officer.call = Math.min(1, Math.max(0, officer.call + (call ? dt : -dt) / TIME.call));
  facing(officer.group, eye.x, eye.z); officer.group.rotation.y += 0.16; const down = officer.writing > 0.6 ? 1 : 0, off = s === 'last' || s === 'gone' ? 1 : call ? -0.6 : 0, e = Math.min(1, dt * 4);
  officer.look.pitch += (-0.08 - 0.34 * down - officer.look.pitch) * e; officer.look.yaw += (-0.16 + 0.75 * off - officer.look.yaw) * e;
  moveOfficer(officer, t);
  heard += ((call && T > TIME.call * 0.7 ? 1 : 0) - heard) * Math.min(1, dt * 8);
}
export function officerRadio() { if (!report.on) return; const r = place.radio; r.near = 0.55 * heard; r.side = 0.1; r.sound = 'still'; r.ahead = 0; r.id = 99; } // after js/radio.js: static from his radio
export const troupe = { get officer() { return officer; }, eye, look: LOOK }; // for trying things out
