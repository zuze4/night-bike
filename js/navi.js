// The navigator: a small map at the side that can be switched on and off (button or M). It shows the road ahead, the places on it, and where the friend is said to be.
// It never lies, and that is the trouble with it: compare it with what is on the road after km 22.
import { GOAL_Z, SHRINE_Z, START_Z, DAY, BACK, FLIP } from './config.js';
import { mapAt } from './route.js';
import { friends } from './friend.js';
import { NAVI, CLUES, KM, CHASES } from './story.js';

// ---------- config ----------
const VIEW = { ahead: 300, back: 95, step: 9, every: 0.16 };    // metres of road shown ahead and behind, metres between points of the line, seconds between drawings
const REAL = 30000 / -GOAL_Z / 1000;                           // km of the real road for each metre ridden
const INK = { road: '#8fa0a4', edge: '#1b2427', back: 'rgba(12,18,20,.82)', me: '#f1f5f4', her: '#ff5a48', old: '#8b6a64', text: '#cfd8d8' };

const box = document.createElement('div'), c = document.createElement('canvas'), b = document.createElement('button'), g = c.getContext('2d'); box.id = 'navi'; box.className = b.className = 'hud'; b.id = 'navibtn'; b.classList.add('round');
b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/></svg>'; box.append(c); document.body.append(box, b);
let on = false; try { on = localStorage.getItem('navi') === 'on'; } catch { /* storage may be blocked */ }
const show = () => { box.hidden = !on; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'ปิดแผนที่' : 'เปิดแผนที่'); wait = 0; }; let wait = 0;
const flip = () => { on = !on; show(); try { localStorage.setItem('navi', on ? 'on' : 'off'); } catch { /* storage may be blocked */ } }; show();
b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', () => { b.blur(); flip(); }); addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey) flip(); });

const PLACES = [[0, NAVI.gate], [-SHRINE_Z, NAVI.shrine], [-GOAL_Z, NAVI.view]], her = { d: 0, live: true }, me = { x: 0, z: 0, h: 0 }, p = { x: 0, z: 0, h: 0 };
let run = 0;
function follow(d) { // where her telephone is: with her to km 8, then by the road where she was lost; for a moment close behind the rider at km 10; and there it stays
  const [at, time] = CHASES[0], lost = CLUES.lost.at;
  if (d < lost && friends[0]?.name === 'woman' && friends[0].group.visible) { her.d = -friends[0].z; her.live = true; }
  else if (d < lost) { her.d = d + 8; her.live = true; }
  else if (d >= at && d < at + time * 11) { run = Math.min(1, (d - at) / (time * 9)); her.d = d - 58 + 50 * run; her.live = true; }
  else { her.d = d < at ? lost + 8 : at + time * 9; her.live = false; }
}
export function updateNavi(dt, z, x) {
  if (!on || (wait -= dt) > 0 || !box.offsetWidth) return; wait = VIEW.every;
  const W = box.clientWidth, H = box.clientHeight, dots = Math.min(2, devicePixelRatio || 1), d = -z; if (c.width !== Math.round(W * dots)) { c.width = Math.round(W * dots); c.height = Math.round(H * dots); }
  g.setTransform(dots, 0, 0, dots, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = INK.back; g.fillRect(0, 0, W, H);
  const foot = 40, scale = (H - foot) / (VIEW.ahead + VIEW.back), ox = W / 2, oy = 6 + VIEW.ahead * scale; mapAt(d, me); const cos = Math.cos(me.h), sin = Math.sin(me.h), to = s => { mapAt(s, p); const dx = p.x - me.x, dz = p.z - me.z; p.u = ox + (dx * cos + dz * sin) * scale; p.v = oy + (dz * cos - dx * sin) * scale; return p; };
  g.save(); g.beginPath(); g.rect(0, 0, W, H - foot); g.clip(); g.lineJoin = g.lineCap = 'round';
  for (const [w, colour] of [[8, INK.edge], [4, INK.road]]) { g.beginPath(); for (let s = Math.max(0, d - VIEW.back - 20); s <= Math.min(-GOAL_Z + 40, d + VIEW.ahead + 60); s += VIEW.step) { to(s); g.lineTo(p.u, p.v); } g.lineWidth = w; g.strokeStyle = colour; g.stroke(); }
  g.font = '600 11px system-ui,sans-serif'; g.textBaseline = 'middle';
  for (const [far, name] of PLACES) { const s = BACK.value ? FLIP - far : far; if (s > d - VIEW.back && s < d + VIEW.ahead + 20) { to(s); g.fillStyle = INK.text; g.fillRect(p.u - 3, p.v - 3, 6, 6); const right = p.u < W / 2; g.textAlign = right ? 'left' : 'right'; g.lineWidth = 3; g.strokeStyle = '#0c1214'; g.strokeText(name, p.u + (right ? 9 : -9), p.v); g.fillText(name, p.u + (right ? 9 : -9), p.v); } }
  follow(d);
  const far = her.d - d; if (!DAY && far > -VIEW.back && far < VIEW.ahead) { to(her.d); g.beginPath(); g.arc(p.u, p.v, 4.5, 0, 7); g.lineWidth = 2; if (her.live) { g.fillStyle = INK.her; g.fill(); } else { g.strokeStyle = INK.old; g.stroke(); } }
  g.fillStyle = INK.me; g.beginPath(); g.moveTo(ox, oy - 8); g.lineTo(ox + 6, oy + 6); g.lineTo(ox, oy + 3); g.lineTo(ox - 6, oy + 6); g.fill(); g.restore();
  g.fillStyle = INK.text; g.textAlign = 'left'; g.fillText(`${NAVI.km}${((BACK.value ? Math.max(0, Math.min(FLIP, FLIP - d)) : d) * REAL).toFixed(1)}`, 8, H - 28);
  if (!DAY) { g.fillStyle = her.live ? INK.her : INK.old; const off = Math.abs(far) * REAL; g.fillText(`${NAVI.friend} ${off < 1 ? Math.round(off * 100) * 10 + NAVI.m : off.toFixed(1) + NAVI.far}`, 8, H - 12); }
}
