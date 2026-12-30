// The telephone's camera on the way back (Day Bike): a button or C. The rider stops, holds it up, looks round and takes pictures of whatever they like.
// A picture with one of the clues in it is kept with a note; nothing on the road says where they are. Which they are: EVIDENCE in js/story.js; where they lie: `spots` in js/clues.js.
import * as THREE from 'three';
import { BACK, FLIP, smooth, view } from './config.js';
import { camera, body, renderer, keenly } from './core.js';
import { bent } from './route.js';
import { bike, input } from './bike.js';
import { spots } from './clues.js';
import { glanceBack } from './friend.js';
import { EVIDENCE, FAKES, CAMERA, POINT } from './story.js';

const ALL = [...EVIDENCE, ...FAKES]; // what is kept with a note; the player is not told that some of it means nothing. Only CAMERA.most of them can be kept at a time

// ---------- config ----------
const UP = { time: 0.55, brake: 8 };      // seconds to raise the telephone; how hard the rider brakes for it, metres a second each second
const FOV = { wide: 40, tall: 50 };       // how much it sees, in degrees
const TURN = { most: 1.75, up: 0.5, down: 0.75, keys: 0.9, ease: 9 }; // how far one can turn (radians: to either side, up, down), how fast with the keys, how closely the view follows
const FRAME = { x: 0.8, y: 0.84 };        // a clue counts inside this share of the picture
const PRINT = { wide: 760, fine: 1080, shape: 1.5, tall: 1.25, clue: 3.4, other: 1.3 }; // dots across a kept picture, and across one of a clue; how wide it may be for its height, and how high for its width; seconds a picture is shown
const KEEP = 12;                          // ordinary pictures that are kept

export const photo = { on: false, k: 0, found: [], given: [], refused: new Set(), others: [] }; // found: { id, note, src }; given: those the officer has taken as an answer; refused: ids of what he has said means nothing
const make = (html, id, cls) => { const d = document.createElement('div'); d.innerHTML = html; const e = d.firstElementChild; e.id = id; if (cls) e.className = cls; return e; };
const button = make(`<button aria-label="${CAMERA.open}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.2h4l1.6-2.7h6.8L17 8.2h4V19H3z"/><circle cx="12" cy="13.2" r="3.6"/></svg></button>`, 'cam', 'round hud');
const finder = make(`<div><i></i><i></i><i></i><i></i><button class="shoot" aria-label="${CAMERA.shoot}"></button><button class="shut">${CAMERA.close}</button><button class="book" hidden><img alt=""><b></b></button></div>`, 'finder');
const print = make('<button><img alt=""><span></span></button>', 'print');
const album = make(`<div role="dialog" aria-label="${CAMERA.album}"><h2></h2><div class="fresh" hidden></div><div class="found"></div><h3 class="g">${CAMERA.given}</h3><div class="given"></div><h3 class="o">${CAMERA.others}</h3><div class="others"></div><button class="shut">${CAMERA.close}</button></div>`, 'album');
document.body.append(button, finder, print, album);
const shootB = finder.querySelector('.shoot'), bookB = finder.querySelector('.book');

let able = false, yaw = 0, pitch = 0, toYaw = 0, toPitch = 0, finger = null, lastX = 0, lastY = 0, fov = 0, base = 70, shown = 0, remark = null, speaking = 0, busy = false, closer = null;
const M = new THREE.Matrix4(), TOP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3();
const held = new Set(), TURNS = ['ArrowRight', 'KeyD', 'KeyE', 'ArrowLeft', 'KeyA', 'KeyQ', 'ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'], down = c => input.keys[c] && !held.has(c) ? 1 : 0; // held: still down from riding, no use here until let go
const reading = () => album.classList.contains('show');
function open() {
  if (!able || photo.on) return;
  photo.on = true; toYaw = toPitch = yaw = pitch = 0; finger = null; held.clear(); for (const c of TURNS) if (input.keys[c]) held.add(c); if (!photo.k) base = camera.fov;
  document.body.classList.add('photo');
}
function close() { if (!photo.on) return; photo.on = false; finger = null; input.touching = false; hidePrint(); closeAlbum(); document.body.classList.remove('photo'); }
const hidePrint = () => { shown = 0; print.classList.remove('show'); };
let extra = null; // a clue just photographed that there is no room for
const closeAlbum = () => { album.classList.remove('show'); extra = null; };
export function showPrint(p, seconds) { print.querySelector('img').src = p.src; print.querySelector('span').textContent = p.note ?? ''; print.classList.toggle('clue', !!p.note); print.classList.add('show'); shown = seconds; }
showPrint.hide = hidePrint;
function openAlbum() {
  const box = (p, list) => { const b = document.createElement('button'); if (p) { const i = document.createElement('img'), s = document.createElement('span'); i.src = p.src; i.alt = p.note ?? ''; s.textContent = p.note ?? ''; b.append(i, s); b.onclick = () => showPrint(p, 1e9); } else b.disabled = true; list.append(b); };
  const part = c => { const e = album.querySelector('.' + c); e.replaceChildren(); return e; }, a = part('found'), b = part('others'), given = part('given'), fresh = part('fresh');
  album.querySelector('h2').textContent = extra ? CAMERA.full : tally(); fresh.hidden = !extra; if (extra) { box(extra, fresh); fresh.firstChild.querySelector('span').textContent = `${CAMERA.fresh}: ${extra.note}`; }
  for (const p of photo.found) { // each with a button to throw it away: a second tap means it
    box(p, a); const f = document.createElement('div'), d = document.createElement('button'); f.append(a.lastChild, d); a.append(f); d.className = 'drop'; d.textContent = CAMERA.drop; d.setAttribute('aria-label', `${CAMERA.drop} ${p.note}`);
    d.onclick = () => { if (!extra && !d.classList.contains('sure')) { d.classList.add('sure'); d.textContent = CAMERA.sure; return; } photo.found.splice(photo.found.indexOf(p), 1); if (extra) { keep(extra); closeAlbum(); } else openAlbum(); count(); };
  }
  for (const p of photo.given) box(p, given); for (const p of photo.others) box(p, b); album.querySelector('.g').hidden = !photo.given.length; album.querySelector('.o').hidden = !photo.others.length || !!extra; b.hidden = !!extra;
  hidePrint(); album.classList.add('show');
}
function keep(p) { photo.found.push(p); const e = ALL.find(e => e.id === p.id); if (e.said) remark = e.said; }
const count = () => { bookB.querySelector('b').textContent = photo.found.length ? `${photo.found.length}/${CAMERA.most}` : ''; };
export function lose() { if (!photo.found.length) return null; const [p] = photo.found.splice(Math.floor(Math.random() * photo.found.length), 1); count(); return p; } // a picture is taken from the rider
export function regain(p) { if (photo.found.length >= CAMERA.most) return false; photo.found.push(p); count(); return true; }
export function speak(hud, line, seconds) { if (photo.alone && line[0] === POINT.who) return; hud.talk(...line); speaking = seconds; } // the man says something
export const tally = () => `${CAMERA.clues} ${photo.found.length}/${CAMERA.most}`;

// Which clue is in the picture: the nearest to the middle of those close enough. Clues are placed as on the way up; road space has been turned round since.
const drawn = s => bent(BACK.value ? -s.x : s.x, s.y, BACK.value ? -FLIP - s.z : s.z, P);
export function inPicture() {
  let best = null, least = 9;
  for (const e of ALL) for (const s of spots[e.id] ?? []) {
    if (drawn(s).distanceTo(camera.position) > e.reach) continue;
    P.project(camera); const off = Math.max(Math.abs(P.x) / FRAME.x, Math.abs(P.y) / FRAME.y);
    if (P.z < 1 && off < 1 && off < least) { least = off; best = { e, s }; }
  }
  return best;
}
function shoot() {
  if (!photo.on || busy || photo.k < 0.95 || reading()) return;
  if (shown) { hidePrint(); return; }
  busy = true; const hit = inPicture(); closer = hit; if (hit) keenly(true); finder.classList.remove('blink'); void finder.offsetWidth; finder.classList.add('blink'); // while the picture is dark, one frame is drawn close up if there is a clue in it
  let frames = hit ? 2 : 1; requestAnimationFrame(function take() { // after a frame has been drawn, before it is gone
    if (--frames) { requestAnimationFrame(take); return; }
    busy = false; closer = null; const c = renderer.domElement, old = hit && [...photo.found, ...photo.given].find(p => p.id === hit.e.id), o = document.createElement('canvas');
    const w = Math.min(c.width, c.height * PRINT.shape), h = Math.min(c.height, w * PRINT.tall), x = (c.width - w) / 2, y = (c.height - h) / 2;
    o.width = Math.min(hit ? PRINT.fine : PRINT.wide, w); o.height = Math.round(o.width * h / w); o.getContext('2d').drawImage(c, x, y, w, h, 0, 0, o.width, o.height); if (hit) keenly(false);
    const p = { src: o.toDataURL('image/jpeg', 0.85) }; let full = false;
    if (hit && !photo.refused.has(hit.e.id)) { p.id = hit.e.id; p.note = hit.e.note; if (old) old.src = p.src; else if (photo.found.length >= CAMERA.most) full = true; else keep(p); }
    else { photo.others.unshift(p); photo.others.length = Math.min(KEEP, photo.others.length); }
    bookB.hidden = false; bookB.querySelector('img').src = p.src; count(); bookB.setAttribute('aria-label', CAMERA.album);
    if (full) { if (photo.on) { extra = p; openAlbum(); } } else if (photo.on) showPrint(p, hit ? PRINT.clue : PRINT.other); // not if the telephone was put away meanwhile
  });
}

// ---------- fingers and keys ----------
const click = (b, f) => { b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', () => { b.blur(); f(); }); };
click(button, open); click(shootB, shoot); click(finder.querySelector('.shut'), close); click(bookB, openAlbum); click(album.querySelector('.shut'), closeAlbum); click(print, hidePrint);
finder.addEventListener('pointerdown', e => { if (e.target.closest('button') || finger !== null) return; finger = e.pointerId; lastX = e.clientX; lastY = e.clientY; });
addEventListener('pointermove', e => {
  if (e.pointerId !== finger) return; const a = camera.fov * Math.PI / 180 / view.high;
  toYaw -= (e.clientX - lastX) * a; toPitch += (e.clientY - lastY) * a; lastX = e.clientX; lastY = e.clientY; // the picture is dragged along
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === finger) finger = null; });
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey) return;
  if (e.code === 'KeyC') photo.on ? close() : open();
  else if (!photo.on) return;
  else if (e.code === 'Escape') { if (shown) hidePrint(); else if (reading()) closeAlbum(); else close(); }
  else if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest?.('button')) shoot();
});

// ---------- each frame ----------
export function brake(dt) { if (photo.on) bike.speed = Math.max(0, bike.speed - UP.brake * dt); }
export function updatePhoto(dt, hud, free) { // after the camera is where the rider's head is. free: riding, neither lying on the road nor staggering
  able = free; if (!free && photo.on) close();
  if (shown && shown < 1e8 && (shown -= dt) <= 0) hidePrint();
  if (photo.alone) remark = null; // nobody is there to say anything
  if (remark && !photo.on && !photo.k) { hud.talk(...remark); glanceBack(); remark = null; speaking = CAMERA.talk; }
  if (speaking && (speaking = Math.max(0, speaking - dt)) === 0) hud.talk('');
  const was = photo.k; photo.k = Math.min(1, Math.max(0, photo.k + (photo.on ? dt : -dt) / UP.time)); if (!photo.k && !was) return;
  const k = smooth(0, 1, photo.k), ease = Math.min(1, dt * TURN.ease);
  for (const c of held) if (!input.keys[c]) held.delete(c);
  if (photo.on && !reading()) { toYaw += ((down('ArrowRight') || down('KeyD') || down('KeyE')) - (down('ArrowLeft') || down('KeyA') || down('KeyQ'))) * TURN.keys * dt; toPitch += ((down('ArrowUp') || down('KeyW')) - (down('ArrowDown') || down('KeyS'))) * TURN.keys * 0.7 * dt; }
  toYaw = Math.min(TURN.most, Math.max(-TURN.most, toYaw)); toPitch = Math.min(TURN.up, Math.max(-TURN.down, toPitch));
  yaw += (toYaw - yaw) * ease; pitch += (toPitch - pitch) * ease;
  camera.quaternion.slerp(Q.setFromEuler(E.set(pitch, -yaw, 0)), k);
  body.visible = k < 0.55; let f = base + ((camera.aspect < 1 ? FOV.tall : FOV.wide) - base) * k;
  if (closer) { camera.quaternion.setFromRotationMatrix(M.lookAt(camera.position, drawn(closer.s), TOP)); f = Math.min(f, 360 / Math.PI * Math.atan(closer.e.size * Math.max(1, 1.25 / camera.aspect) / 2 / P.distanceTo(camera.position))); }
  if (f !== fov) { camera.fov = fov = f; camera.updateProjectionMatrix(); }
}
