// Every sound is computed in code when the page loads, except the breathing, a real, frightened man (assets/breath.mp3), the animals (assets/animals.mp3, elephant.mp3, wolf.mp3, crow.mp3 and hornbill.mp3), the birds of the morning (assets/birds.mp3), the running steps (assets/steps.mp3), the steps on the paving (assets/concrete.mp3) what is on the radios (assets/radio.mp3), the falling tree (assets/tree.mp3), the tyres (assets/tyre.mp3), the bicycle hitting the road (assets/crash.mp3), the rider's cry as it goes (assets/yell.mp3) and the scream (assets/scream.mp3).
// js/dread.js says in `place` how afraid the rider is; updateSound() turns that and the bicycle into sound.
import { DAY, MOBILE, MAX_SPEED, rand, smooth } from './config.js';
import { bike } from './bike.js';
import { getFile } from './load.js';
import { FOREST, DAWN, HOME, CALLS, CALMS } from './story.js';

// ---------- config ----------
const RATE = 32000;                      // samples per second for the computed sounds
const VOLUME = 0.9;
const LEVEL = { air: 0.01, tyre: 0.026, wet: 0.018, chain: 0.03, click: 0.16, leaves: 0.015, cricket: 0.06, dread: 0.2, howl: 0.008, ranat: 0.16, rumble: 0.34, hum: 0.035 }; // loops at their loudest
const RADIO = { scare: 0.62, hiss: 0.1, laugh: 0.55, music: 0.09, drown: 1.9, muffle: [700, 1700], starts: { laugh: 26, music: 44 }, again: [4, 8],
  clips: { laugh: [[0.3, 4.4], [5, 4.3], [9.6, 3], [12.9, 4.75], [17.95, 3.05]], music: [[21.3, 14], [35.6, 14], [49.9, 14]] } }; // how loud the tune on the television swells when the rider screams; loudness of the static and of what comes through it; how much louder the static is over the music, and how dull the music gets (Hz) as the signal comes and goes; metres before the radio at which that begins; seconds before a laugh returns; where the recordings lie in assets/radio.mp3: [start, length] in seconds
const ENGINE = { far: 0.012, close: 0.62, dull: [260, 4200], rate: [0.94, 1.07, 0.84], side: [0.15, 0.8, 0.05] }; // the motorcycle: loudness and dullness (Hz) far off and beside the rider; how high the engine sounds coming, beside the rider and going away; how far to the right it is far behind, beside and far ahead
const SCREAM = { gain: 0.7, echo: 0.45, clips: [[0, 2.85], [3, 2.8]] }; // assets/scream.mp3: loudness, how much comes back from the valley, and where each cry lies: [start, length] in seconds
const EVERY = { drip: [0.5, 2.2], snap: [7, 19], behind: [22, 48], whisper: [26, 60], crack: [17, 38], creak: [9, 21], rustle: [10, 24] }; // seconds between single sounds

// Real animals far off in the forest (assets/animals.mp3, elephant.mp3, wolf.mp3 and crow.mp3), one at a time; FOREST in js/story.js says where each is heard. Here: how loud,
// how much of the high end reaches the rider (Hz), how many calls in a row at most, and where the recordings lie: [start, length] in seconds.
const WILD = {
  screech: { gain: 0.3, dull: 6500, calls: 3, clips: [[0.3, 0.85], [1.45, 0.85], [2.6, 0.85], [3.75, 0.85], [4.9, 0.85], [6.05, 0.85]] },
  monkey: { gain: 0.3, dull: 2600, calls: 1, clips: [[7.2, 5.2], [12.7, 5.6], [18.6, 5.2]] },
  cow: { gain: 0.26, dull: 2600, calls: 1, clips: [[24.1, 1.65], [26.05, 2.2]] },
  tiger: { gain: 0.6, dull: 3600, calls: 1, clips: [[28.55, 1.9]] },
  crow: { file: 'crow', gain: 0.27, dull: 4200, calls: 1, clips: [[0, 2.45], [7, 3.4], [2.8, 1.6], [10.8, 2.3], [4.8, 1.8]] },
  wolf: { file: 'wolf', gain: 0.34, dull: 2200, calls: 1, clips: [[0, 6.8]] },
  hornbill: { file: 'hornbill', gain: 0.2, dull: 2600, calls: 1, clips: [[1.1, 11.3], [13.4, 9.2]] },
  elephant: { file: 'elephant', gain: 0.3, dull: 2400, calls: 1, clips: [[0.2, 2.1], [2.8, 5.1], [8.4, 1.7]] },
};
const BIRDS = { loud: 0.13, least: 0.45, slow: 0.13, slower: 0.047, over: 0.34, clip: [13.4, 9.2] }; // the birds of the morning on the way back: how loud; they swell and sink, how far and how fast (radians a second); a pair of hornbills flying over: how loud, and which part of assets/hornbill.mp3
const GUST = { least: 0.06, slow: 0.2, slower: 0.077 }; // the wind comes in gusts and dies in between: how much is left then, and how fast it comes and goes, in radians a second
const HUSH = 5; // seconds the insects and animals keep still after the ghost has been seen: the only sign that she was there

// Breaths in assets/breath.mp3, in seconds: where the air goes in, where it comes out, where it ends.
const TIRED = [[10.40, 10.82, 11.36], [11.36, 11.78, 12.40], [13.16, 13.80, 14.38], [14.98, 15.52, 16.02], [16.02, 16.36, 16.88], [16.88, 17.30, 17.82], [17.82, 18.24, 18.70], [18.70, 19.18, 19.66], [19.66, 20.04, 20.62], [24.46, 25.00, 25.50], [26.58, 27.02, 27.52], [27.52, 28.00, 28.50]];
const PANIC = [[22.36, 22.66, 23.04], [23.72, 24.04, 24.46], [29.28, 29.62, 29.98], [29.98, 30.24, 30.64], [30.64, 30.94, 31.30], [31.30, 31.56, 31.92], [31.92, 32.24, 32.58], [32.58, 32.86, 33.24], [33.24, 33.54, 33.90], [33.90, 34.24, 34.68]];
const BREATH = { gain: 0.5, scared: 0.45, fresh: [0.7, 4.5] }; // fresh: km of the real road at which the rider starts to be heard, and at which they are out of breath; // loudness of the rider's breath, and the fear at which it turns to panic

const STEPS = { count: 20, first: 0.2, every: 0.52, len: 0.32, pace: 3.4, far: 0.07, close: 0.6, caught: 0.6 }; // assets/steps.mp3: how many steps, where the first lies, and from one to the next, in seconds. Then: running steps a second, their loudness far off and right behind, and how far the head must turn (radians) to make them stop

const RUSTLE = [[10.8, 3], [14, 3], [17.2, 3]]; // the same file: somebody wading through dry leaves, [start, length] in seconds; heard wherever 'rustle' is played (the computed one only if the file is missing)
const SCURRY = { burst: 0.95, twig: 0.4, paws: 0.16, away: 0.5 }; // the squirrel: loudness as it bursts out of the leaves, of the twig it breaks, of its paws on the road, and as it dives in on the other side

export const place = {
  fear: 0, hush: 0,                      // 0 to 1; seconds for which everything alive in the forest keeps still
  along: 0,                              // 0 to 1: how much of the ride is done
  glance: 0,                             // 0 to 1: how far the rider looks towards the shrine
  shrine: 0,                             // 0 to 1: how near the music at the shrine is
  look: 0,                               // how far the head is turned, in radians; right is positive
  dawn: false,                           // the morning at the viewpoint: DAWN in js/story.js is heard
  birds: 0,                              // 0 to 1: the birds of the morning, on the way back; then HOME.sound in js/story.js is heard instead of DAWN
  down: false,                           // the bicycle lies on the road: its wheel is not heard
  held: false,                           // the rider holds their breath
  hum: 0,                                // 0 to 1: the old lamp in the car park
  owl: { hush: 0, low: 0 },              // the scene with the owl: how far the forest has gone quiet, and the deep rumble (0 to 1)
  chase: { left: 0, length: 1, side: 1, near: 0 }, // steps running after the rider: seconds left, how long in all, which side, and how close (0 to 1)
  radio: { near: 0, side: 1, ahead: 99, sound: 'laugh', id: 0 }, // the nearest dropped radio: how loud (0 to 1), its side, metres still to go, what is on it
  lorry: { k: 0, pan: 0, rate: 1 },      // the pickup of the morning: how near (0 to 1), its side, how high its engine sounds
  engine: 0, passed: 0,                  // the motorcycle: 0 not there, up to 1 right beside the rider; then passed goes from 0 to 1 as it dies away ahead
  tv: { near: 0, signal: 0, scare: false, snow: 0 }, // the television at the end: how close, how clear, and whether the rider has cried out; snow: 1 when the station is lost again
  ring: null,                            // called when the bicycle bell rings
};

// ---------- making sounds ----------
const TAU = Math.PI * 2, noise = () => Math.random() * 2 - 1;
const blank = s => new Float32Array(Math.floor(s * RATE));
function level(a, peak) { let m = 1e-6; for (const v of a) m = Math.max(m, Math.abs(v)); for (let i = 0; i < a.length; i++) a[i] *= peak / m; return a; }
function seamless(a, fade) { // fold the end into the start so it can loop
  const n = Math.floor(fade * RATE), out = a.slice(0, a.length - n);
  for (let i = 0; i < n; i++) { const k = i / n; out[i] = out[i] * Math.sqrt(k) + a[a.length - n + i] * Math.sqrt(1 - k); }
  return out;
}
function band(a, f, q) { // resonant band-pass
  const w = TAU * f / RATE, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0, out = new Float32Array(a.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < a.length; i++) { const y = b0 * (a[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = a[i]; y2 = y1; y1 = y; out[i] = y; }
  return out;
}
function soft(s) { // brown-ish noise for wind and tyres
  const a = blank(s); let v = 0, w = 0;
  for (let i = 0; i < a.length; i++) { v = v * 0.985 + noise() * 0.1; w = w * 0.7 + v * 0.3; a[i] = w + noise() * 0.012; }
  return a;
}
function strike(a, at, tones, gain = 1) { // struck metal: tones of [Hz, loudness, seconds to fade]
  const s0 = Math.floor(at * RATE);
  for (const [f, g, t] of tones) {
    const n = Math.min(a.length - s0, Math.floor(t * 5 * RATE)), ph = Math.random() * TAU;
    for (let i = 0; i < n; i++) a[s0 + i] += gain * g * Math.sin(ph + TAU * f * i / RATE) * Math.exp(-i / RATE / t) * Math.min(1, i / 24);
  }
  return a;
}
function whistle(a, at, dur, hz, gain = 1, rough = 0) { // a call that follows hz(k), k from 0 to 1
  const s0 = Math.floor(at * RATE), n = Math.min(a.length - s0, Math.floor(dur * RATE)); let ph = 0;
  for (let i = 0; i < n; i++) { const k = i / n; ph += TAU * hz(k) / RATE; a[s0 + i] += gain * Math.sin(Math.PI * k) ** 0.7 * (Math.sin(ph) + 0.18 * Math.sin(ph * 2) + rough * Math.sin(ph * 3)); }
  return a;
}

const rubber = getFile('tyre.mp3'); rubber.catch(() => 0); // waited for below
const RECIPES = {
  air: () => level(seamless(soft(5), 1), 0.8),
  tyre: async () => { // a real bicycle being ridden (assets/tyre.mp3)
    try { const b = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await rubber); return level(seamless(b.getChannelData(0).slice(), 0.4), 0.8); } catch (e) { console.warn('no tyres', e); }
    // without it: knobs of rubber drumming on asphalt, and grit under them
    const n = Math.round(4 * RATE), a = new Float32Array(n), put = (at, len, g, f, fade) => { const ph = Math.random() * TAU; for (let i = 0; i < len; i++) a[(at + i) % n] += g * (0.6 * Math.sin(ph + TAU * f * i / RATE) + 0.5 * noise()) * Math.exp(-i / fade) * Math.min(1, i / 6); };
    const knobs = 440, turns = 20; for (let k = 0; k < knobs; k++) { const wheel = 0.55 + 0.45 * Math.sin(TAU * k * turns / knobs) ** 2; put(Math.floor((k + rand(-0.35, 0.35) + 1) / knobs * n) % n, 260, wheel * rand(0.7, 1.1), rand(150, 210), 55); }
    for (let k = 0; k < 70; k++) put(Math.floor(Math.random() * n), 160, rand(0.4, 1.3), rand(900, 2100), rand(12, 30));
    return level(a, 0.8); },
  leaves: () => { const a = blank(8); for (let i = 0; i < a.length; i++) a[i] = noise() * (0.45 + 0.35 * Math.sin(i / RATE * 1.57) + 0.2 * Math.sin(i / RATE * 4.1)); return level(seamless(band(a, 2300, 0.6), 1.5), 0.6); },
  chain: () => { const a = blank(1); for (let k = 0; k < 24; k++) { const s0 = Math.floor(k / 24 * RATE); for (let i = 0; i < 260; i++) a[s0 + i] += noise() * Math.exp(-i / 60) * (0.7 + 0.3 * (k % 2)); } return level(band(a, 2600, 1.4), 0.7); },
  click: () => { const a = blank(1); for (let k = 0; k < 14; k++) strike(a, k / 14, [[3100, 1, 0.004], [5200, 0.7, 0.003], [1500, 0.4, 0.005]]); return level(a, 0.8); },
  bell: () => { // kring-kring
    const a = blank(1.9);
    for (const t of [0, 0.42]) for (let k = 0; k < 8; k++) strike(a, t + k * 0.034, [[2310, 1, 0.24], [2342, 0.7, 0.22], [4710, 0.5, 0.12], [7050, 0.22, 0.05]], 0.6 + 0.4 * Math.sin(k / 7 * Math.PI));
    return level(a, 0.8);
  },
  cricket: () => { // three insects, each with its own pitch and beat
    const a = blank(6);
    for (const [f, beat, g] of [[4350, 2.5, 1], [3900, 1.75, 0.6], [5100, 3.25, 0.4]]) for (let i = 0; i < a.length; i++) {
      const t = i / RATE, k = (t * beat) % 1;
      if (k < 0.45) a[i] += g * Math.sin(TAU * f * t) * Math.sin(Math.PI * k / 0.45) * (0.5 + 0.5 * Math.sin(TAU * 34 * t));
    }
    return level(seamless(a, 0.5), 0.6);
  },
  wet: () => { // drops torn off the road and flung from the tyre: separate little ticks, not a hiss
    const n = Math.round(4 * RATE), a = new Float32Array(n); for (let k = 0; k < 340; k++) { const at = Math.floor(Math.random() * n), g = rand(0.15, 1) ** 2, f = rand(1700, 5200), fade = rand(14, 60), ph = Math.random() * TAU; for (let i = 0; i < 320; i++) a[(at + i) % n] += g * (0.7 * Math.sin(ph + TAU * f * (1 + i / 1400) * i / RATE) + 0.4 * noise()) * Math.exp(-i / fade) * Math.min(1, i / 5); }
    return level(a, 0.7); },
  hum: () => { const a = blank(3); for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] = (Math.sin(TAU * 100 * t) + 0.7 * Math.sin(TAU * 200 * t + 0.4) + 0.45 * Math.sin(TAU * 300 * t) + 0.3 * Math.sin(TAU * 500 * t) + 0.16 * Math.sin(TAU * 1100 * t)) * (0.93 + 0.07 * Math.sin(TAU * 2 * t / 3)) + 0.12 * noise(); } return level(a, 0.7); },
  ranat: () => { // a wooden xylophone and small cymbals, slow and far off; seven even steps to the octave, as Thai instruments are tuned
    const a = blank(16), hz = n => 440 * 2 ** (n / 7), tune = [0, 2, 3, 5, 3, 2, 0, -2, 0, 2, 5, 7, 5, 3, 2, 0, -2, 0, 2, 3, 2, 0, -2, -4, -2, 0, 3, 2, 0, -2, -4, -7];
    tune.forEach((n, i) => { const at = i * 0.5, f = hz(n); for (const [d, g] of i % 4 === 3 ? [[0, 0.8], [0.11, 0.5], [0.22, 0.6], [0.33, 0.4]] : [[0, 0.8]]) strike(a, at + d, [[f, 1, 0.22], [f * 2, 0.18, 0.1], [f / 2, 0.5, 0.26], [f * 3.9, 0.12, 0.03]], g); });
    for (let i = 0; i < 8; i++) strike(a, i * 2, [[2790, 1, i % 2 ? 0.05 : 0.8], [2812, 0.8, i % 2 ? 0.05 : 0.7], [5600, 0.3, 0.2]], 0.16);
    return level(a, 0.7);
  },
  engine: () => { // a small motorcycle with one cylinder, working hard: a bang every other turn, rounded by the exhaust, with the chain and the valves on top
    const n = 144, step = Math.round(RATE / 48), a = new Float32Array(n * step), ring = [[96, 0.028, 1], [143, 0.022, 0.8], [287, 0.012, 0.55], [610, 0.006, 0.3], [1240, 0.003, 0.18]];
    for (let j = 0; j < n; j++) { const g = rand(0.82, 1.08), late = Math.floor(rand(0, 9)), s0 = j * step + late; for (let i = 0; i < step * 5; i++) { const q = i / RATE; let v = 0; for (const [f, fade, h] of ring) v += h * Math.sin(TAU * f * q) * Math.exp(-q / fade); v += 0.55 * noise() * Math.exp(-q / 0.0035); a[(s0 + i) % a.length] += g * v; } } // what rings past the end goes on at the start, so it loops
    const top = band(a.map((v, i) => noise() * (0.35 + 0.65 * Math.exp(-(i % (step / 2)) / 90))), 2700, 0.8); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * 0.9) + 0.22 * top[i];
    return level(a, 0.8);
  },
  skid: () => { const a = blank(0.95); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / RATE, k = t / 0.95, grip = 0.55 + 0.45 * Math.sin(TAU * (21 - 9 * k) * t); ph += TAU * (690 - 210 * k + 40 * Math.sin(t * 47)) / RATE; a[i] = (noise() * 0.8 + 0.22 * Math.sin(ph)) * grip * Math.min(1, t * 40) * (1 - k) ** 1.4; } const b = band(a, 1150, 0.9), c = band(a, 420, 0.8); for (let i = 0; i < a.length; i++) a[i] = b[i] + 0.8 * c[i]; return level(a, 0.8); }, // tyres losing hold of a wet road
  rumble: () => { // something very low that shakes; the higher tones let small loudspeakers carry it too
    const a = blank(5), air = band(soft(5), 95, 1.1); let top = 1e-6; for (const v of air) top = Math.max(top, Math.abs(v));
    for (let i = 0; i < a.length; i++) { const t = i / RATE, shake = 0.7 + 0.3 * Math.sin(TAU * 5.2 * t + Math.sin(t * 2.1)); a[i] = shake * (Math.sin(TAU * 41 * t) + 0.75 * Math.sin(TAU * 62.4 * t) + 0.45 * Math.sin(TAU * 124 * t + 0.8 * Math.sin(TAU * 3.1 * t)) + 0.28 * Math.sin(TAU * 187 * t)) + 0.9 * air[i] / top; }
    return level(seamless(a, 1), 0.8);
  },
  dread: () => { // a low chord that never settles
    const L = 12, a = blank(L), tones = [[41, 1], [43.6, 0.8], [61.5, 0.55], [87.2, 0.4], [92.6, 0.32], [174.6, 0.09], [185, 0.08]];
    for (const [f, g] of tones) { const ph = Math.random() * TAU, slow = rand(0.07, 0.19); for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] += g * Math.sin(TAU * f * t + ph + 0.6 * Math.sin(t * 0.9 + ph)) * (0.6 + 0.4 * Math.sin(TAU * slow * t + ph)); } }
    return level(seamless(a, 2.5), 0.8);
  },
  howl: () => { // wind that almost sings between the trunks
    const a = blank(11), n = soft(11); let y1 = 0, y2 = 0;
    for (let i = 0; i < a.length; i++) { const t = i / RATE, f = 430 + 170 * Math.sin(t * 0.55) + 70 * Math.sin(t * 1.7 + 1), r = 0.9975, y = n[i] + 2 * r * Math.cos(TAU * f / RATE) * y1 - r * r * y2; y2 = y1; y1 = y; a[i] = y * (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.57 + 0.4)) ** 2); }
    return level(seamless(a, 2), 0.7);
  },
  snap: () => { const a = blank(0.5); for (const [t, g] of [[0, 1], [0.045, 0.5], [0.13, 0.35], [0.21, 0.18]]) { const s0 = Math.floor((t + rand(0, 0.015)) * RATE); for (let i = 0; i < 1400; i++) a[s0 + i] += g * noise() * Math.exp(-i / 160); } const b = band(a, 1500, 0.8), c = band(a, 380, 1.2); for (let i = 0; i < a.length; i++) a[i] = b[i] + c[i]; return level(a, 0.8); },
  crack: () => { // a thick branch gives way: fibres part faster and faster, it breaks, and falls through the leaves
    const a = blank(3), fall = band(blank(3).map((_, i) => { const t = i / RATE - 0.95; return t < 0 ? 0 : noise() * Math.exp(-t * 2.6) * Math.min(1, t * 9) * (0.4 + 0.6 * Math.abs(Math.sin(t * 17 + Math.sin(t * 31)))); }), 2700, 0.6);
    const hit = (t, g, fade) => { const s0 = Math.floor(t * RATE); for (let i = 0; i < fade * 8 && s0 + i < a.length; i++) a[s0 + i] += g * noise() * Math.exp(-i / fade); };
    for (let t = 0.02, gap = 0.16; t < 0.8; t += gap * rand(0.6, 1.3), gap *= 0.86) hit(t, rand(0.1, 0.3) * (0.4 + t), 60);
    for (const [t, g] of [[0.86, 1], [0.885, 0.8], [0.94, 0.45], [1.03, 0.25]]) hit(t, g, 210);
    const b = band(a, 1300, 0.7), c = band(a, 330, 1.1), d = band(a, 2900, 0.9); for (let i = 0; i < a.length; i++) a[i] = b[i] + c[i] * 1.3 + d[i] * 0.4 + fall[i] * 0.22;
    strike(a, 0.86, [[92, 0.5, 0.07], [168, 0.3, 0.05]], 0.6); strike(a, 1.62, [[74, 0.35, 0.08]], 0.6); return level(a, 0.85);
  },
  creak: () => { // two trunks leaning on each other: the wood grips and slips
    const a = blank(4.4); for (const [t, d, f, g] of [[0, 1.7, 34, 1], [2.1, 2.1, 26, 0.75]]) {
      const src = blank(d); let ph = 0; for (let i = 0; i < src.length; i++) { const k = i / src.length; ph += f * (1 + 1.5 * Math.sin(Math.PI * k) ** 2 + 0.25 * Math.sin(k * 23)) * (1 + 0.25 * noise()) / RATE; if (ph >= 1) { ph -= 1; src[i] = rand(0.5, 1); } src[i] *= Math.sin(Math.PI * k) ** 0.8; src[i] += noise() * 0.006 * Math.sin(Math.PI * k); }
      const s0 = Math.floor(t * RATE); for (const [hz, q, v] of [[410, 9, 1], [830, 11, 0.8], [1370, 12, 0.5], [2250, 9, 0.22]]) { const b = band(src, hz, q); for (let i = 0; i < b.length; i++) a[s0 + i] += b[i] * v * g; }
    } return level(a, 0.7);
  },
  rustle: () => { // something pushes through the undergrowth: twigs and wet leaves drag against it, step by step
    const a = blank(3.2), n = blank(3.2); let e = 0; for (let i = 0; i < n.length; i++) { const t = i / RATE, step = Math.max(0, Math.sin(TAU * t / 0.78)) ** 1.6, all = Math.sin(Math.PI * t / 3.2); if (Math.random() < 0.004 * step) e = rand(0.4, 1); e *= 0.9975; n[i] = noise() * (step * 0.28 + e) * all; }
    const b = band(n, 3300, 0.6), c = band(n, 1250, 0.9), d = band(n, 5600, 0.9); for (let i = 0; i < a.length; i++) a[i] = b[i] + c[i] * 0.7 + d[i] * 0.4; return level(a, 0.7);
  },
  hiss: () => { // an open radio channel: rushing static that swells, breaks up and crackles
    const a = blank(7); let g = 1, to = 1; for (let i = 0; i < a.length; i++) { if (Math.random() < 0.00022) to = Math.random() < 0.3 ? 0.08 : rand(0.5, 1); g += (to - g) * 0.004; a[i] = noise() * g + (Math.random() < 0.0009 ? noise() * 3 : 0); }
    return level(seamless(a, 0.4), 0.8);
  },
  whisper: () => { // breathy syllables with no words in them
    const a = blank(2.6); let t = 0.05;
    while (t < 2.1) { const d = rand(0.1, 0.24), src = blank(d), hiss = Math.random() < 0.4; for (let i = 0; i < src.length; i++) src[i] = noise() * Math.sin(Math.PI * i / src.length); const b = band(src, hiss ? 5200 : rand(500, 900), hiss ? 1 : 4), c = band(src, hiss ? 6800 : rand(1200, 2300), hiss ? 1 : 6), s0 = Math.floor(t * RATE); for (let i = 0; i < src.length && s0 + i < a.length; i++) a[s0 + i] += b[i] + c[i] * 0.8; t += d + rand(0.01, 0.12); }
    return level(a, 0.6);
  },
  heart: () => { const a = blank(0.6); for (const [t, g] of [[0, 1], [0.24, 0.7]]) { const s0 = Math.floor(t * RATE); for (let i = 0; i < 0.2 * RATE; i++) { const q = i / RATE; a[s0 + i] += g * Math.sin(TAU * (74 * q - 90 * q * q)) * Math.exp(-q * 21) * Math.min(1, q * 160); } } return level(a, 0.9); },
  drip: () => { const f = 900; return level(whistle(blank(0.3), 0, 0.07, q => f * (1 + 0.9 * q)), 0.6); },
  knock: () => { // a hollow plastic cone hit and rolling
    const a = blank(0.9); for (const [t, g] of [[0, 1], [0.21, 0.5], [0.36, 0.3], [0.47, 0.16]]) { strike(a, t, [[190, 1, 0.05], [310, 0.6, 0.035], [720, 0.25, 0.015]], g); const s0 = Math.floor(t * RATE); for (let i = 0; i < 900; i++) a[s0 + i] += g * 0.4 * noise() * Math.exp(-i / 110); } return level(a, 0.8);
  },
};
if (DAY) Object.assign(RECIPES, {
  diesel: () => { // an old diesel with four cylinders, and its tyres on the wet road
    const beats = 160, step = Math.round(RATE / 62), a = new Float32Array(beats * step), n = a.length; for (let j = 0; j < beats; j++) { const g = [1, 0.8, 0.94, 0.74][j % 4] * rand(0.92, 1.08); for (let i = 0; i < step * 5; i++) { const q = i / RATE; a[(j * step + i) % n] += g * (Math.sin(TAU * 62 * q) * Math.exp(-q / 0.03) + 0.6 * Math.sin(TAU * 124 * q + 1) * Math.exp(-q / 0.02) + 0.35 * Math.sin(TAU * 410 * q) * Math.exp(-q / 0.006) + 0.3 * noise() * Math.exp(-q / 0.003)); } }
    const hiss = band(Float32Array.from({ length: n }, noise), 1500, 0.5); for (let i = 0; i < n; i++) a[i] = Math.tanh(a[i] * 0.7) + 0.5 * hiss[i]; return level(a, 0.8); },
  horn: () => { const a = blank(0.3); for (let i = 0; i < a.length; i++) { const t = i / RATE; let v = 0; for (const f of [415, 498]) for (let k = 1; k < 9; k++) v += Math.sin(TAU * f * k * t + k) / k ** 0.8 * (k > 2 && k < 6 ? 1.3 : 0.8); a[i] = Math.tanh(v * 0.5) * Math.min(1, t * 90) * Math.min(1, (0.3 - t) * 28); } return level(a, 0.6); },
  spray: () => { const a = blank(1.5); for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] = noise() * Math.min(1, t * 16) * Math.exp(-t * 3.4); } const b = band(a, 1300, 0.5), c = band(a, 4200, 0.7); for (let i = 0; i < a.length; i++) a[i] = b[i] + 0.6 * c[i]; for (let k = 0; k < 26; k++) strike(a, rand(0.25, 1.2), [[rand(1200, 3800), 1, 0.006]], rand(0.02, 0.08)); return level(a, 0.8); },
  flap: () => { const a = blank(0.12); for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] = noise() * Math.sin(Math.min(1, t / 0.12) * Math.PI) ** 2; } return level(band(a, 520, 0.6), 0.8); },
  buzz: () => { const a = blank(0.4); for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] = (Math.sin(TAU * 172 * t) + 0.5 * Math.sin(TAU * 344 * t) + 0.28 * Math.sin(TAU * 860 * t)) * (0.8 + 0.2 * Math.sin(TAU * 31 * t)) * Math.min(1, t * 60) * Math.min(1, (0.4 - t) * 40); } return level(a, 0.7); },
});
const rest = () => new Promise(r => setTimeout(r, 0));
const bank = {};
let ctx = null, out, wet, valley, on = true, ready = false;
try { on = localStorage.getItem('sound') !== 'off'; } catch { /* storage may be blocked */ }
const made = (async () => { // one at a time, so the picture never stops for long
  for (const k in RECIPES) { const a = await RECIPES[k](), b = new AudioBuffer({ length: a.length, sampleRate: RATE }); b.copyToChannel(a, 0); bank[k] = b; await rest(); }
  ready = true;
  if (ctx) startLoops();
})();

// ---------- playing ----------
const loops = {};
function start() { // browsers allow sound only after a tap or a key
  if (ctx) { if (on && !document.hidden && ctx.state !== 'running') ctx.resume(); return; }
  if (!on) return;
  ctx = new AudioContext({ latencyHint: 'interactive' });
  out = new GainNode(ctx, { gain: VOLUME });
  out.connect(new DynamicsCompressorNode(ctx, { threshold: -14, knee: 12, ratio: 5, attack: 0.004, release: 0.2 })).connect(ctx.destination);
  const n = Math.floor(ctx.sampleRate * (MOBILE ? 1.1 : 2.2)), ir = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: ctx.sampleRate });
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { v += (noise() - v) * 0.45; d[i] = v * Math.exp(-i / n * 5.5); } }
  wet = new ConvolverNode(ctx, { buffer: ir });
  wet.connect(new GainNode(ctx, { gain: 0.5 })).connect(out);
  // the valley: a call comes back duller each time from the other side
  valley = new GainNode(ctx, { gain: 1 });
  const far = new DelayNode(ctx, { delayTime: 0.47 }), dull = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1500 }), back = new GainNode(ctx, { gain: 0.5 });
  valley.connect(wet); valley.connect(far).connect(dull).connect(back).connect(far); dull.connect(new GainNode(ctx, { gain: 0.45 })).connect(out); dull.connect(wet);
  if (ready) startLoops();
}
function startLoops() {
  for (const k in LEVEL) {
    const gain = new GainNode(ctx, { gain: 0 }), wide = k !== 'click' && k !== 'chain', srcs = [];
    gain.connect(out);
    for (const pan of wide ? [-0.75, 0.75] : [0]) { // the same loop from two places sounds wide
      const s = new AudioBufferSourceNode(ctx, { buffer: bank[k], loop: true });
      s.connect(new StereoPannerNode(ctx, { pan })).connect(gain);
      s.start(0, pan > 0 ? bank[k].duration * (k === 'tyre' ? 0.5 : 0.47) : 0); // the tyres: half the beats of the pedals later, so both sides keep time
      srcs.push(s);
    }
    loops[k] = { gain: gain.gain, srcs };
  }
}
export function play(name, gain, pan = 0, rate = 1, echo = 0, later = 0) {
  if (!ctx || !ready || !on || ctx.state !== 'running') return;
  const real = name === 'rustle' && feet, s = new AudioBufferSourceNode(ctx, { buffer: real ? feet : bank[name], playbackRate: rate }), g = new GainNode(ctx, { gain }), p = new StereoPannerNode(ctx, { pan: Math.max(-1, Math.min(1, pan)) });
  s.connect(g).connect(p).connect(out);
  if (echo) p.connect(new GainNode(ctx, { gain: echo })).connect(wet);
  if (real) { waded = (waded + 1 + Math.floor(Math.random() * (RUSTLE.length - 1))) % RUSTLE.length; s.start(ctx.currentTime + later, ...RUSTLE[waded]); } else s.start(ctx.currentTime + later);
  if (name === 'rustle') { leaves.add(g.gain); s.onended = () => leaves.delete(g.gain); }
}
let waded = 0;
const leaves = new Set(); // the rustling that can be heard now
export function leavesStill() { for (const g of leaves) g.setTargetAtTime(0, ctx.currentTime, 0.2); } // the rider lies on the road: it must not go on while they get up

let lungs = null; // the recording, once it has loaded
const even = new Map(); // how much louder or softer each breath must be played to match the others
const lungsIn = (async () => {
  try {
    const b = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await getFile('breath.mp3')), a = b.getChannelData(0);
    for (const c of [...TIRED, ...PANIC]) { let top = 0; for (let i = Math.floor(c[0] * RATE); i < c[2] * RATE - 640; i += 640) { let s = 0; for (let j = 0; j < 640; j++) s += a[i + j] ** 2; top = Math.max(top, Math.sqrt(s / 640)); } even.set(c, Math.min(2, Math.max(0.6, 0.15 / top))); }
    lungs = b;
  } catch (e) { console.warn('no breathing sound', e); }
})();
function breathe(c, gain, pan, rate, echo, later = 0) {
  if (!lungs || !ctx || !on || ctx.state !== 'running') return;
  const t = ctx.currentTime + later, len = (c[2] - c[0]) / rate, s = new AudioBufferSourceNode(ctx, { buffer: lungs, playbackRate: rate }), g = new GainNode(ctx, { gain: 0 }), p = new StereoPannerNode(ctx, { pan });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * even.get(c), t + 0.04); g.gain.setValueAtTime(gain * even.get(c), t + len - 0.07); g.gain.linearRampToValueAtTime(0, t + len);
  s.connect(g).connect(p).connect(out);
  if (echo) p.connect(new GainNode(ctx, { gain: echo })).connect(wet);
  s.start(t, c[0], c[2] - c[0]);
}
let last = null;
const pick = list => { let c; do c = list[Math.floor(Math.random() * list.length)]; while (c === last); return last = c; }; // never the same breath twice running
export function shout() { // the rider cries out, and the valley answers
  if (!cry || !ctx || !on || ctx.state !== 'running') return;
  const [from, len] = SCREAM.clips[Math.floor(Math.random() * SCREAM.clips.length)], s = new AudioBufferSourceNode(ctx, { buffer: cry, playbackRate: rand(0.96, 1) }), g = new GainNode(ctx, { gain: SCREAM.gain });
  s.connect(g).connect(out); g.connect(new GainNode(ctx, { gain: SCREAM.echo })).connect(valley); s.start(0, from, len);
}
const breath = { out: 0, len: 0, rest: 0 }; // rest: 1 fresh, 0 out of breath
export function nextBreath(fear, effort, tired = 0) { // one breath of the rider; answers when the air comes out and when it is over, in seconds
  if (place.held) { breath.rest = 0; breath.out = 0; breath.len = 1; return breath; }
  const wild = fear > BREATH.scared, c = pick(wild ? PANIC : TIRED), rate = (0.94 + 0.12 * fear) * rand(0.96, 1.04), gain = BREATH.gain * (0.55 + 0.55 * Math.max(fear, effort * 0.6)), worn = Math.max(smooth(BREATH.fresh[0], BREATH.fresh[1], place.along * 30) * (0.6 + 0.4 * tired), smooth(0.3, 0.85, tired), Math.min(1, fear * 2)); // heard more the more tired, and calmer after a rest
  breathe(c, gain * worn ** 1.3, rand(-0.05, 0.05), rate * (0.84 + 0.16 * worn), 0.06 + 0.3 * fear);
  if (wild) breathe(c, gain * 0.4 * fear, Math.random() < 0.5 ? -0.8 : 0.8, rate * 0.8, 0.5, 0.13); // the same breath again, lower and beside the ear: is that you?
  breath.rest = 1 - worn; breath.out = (c[1] - c[0]) / rate; breath.len = (c[2] - c[0]) / rate;
  return breath;
}
export function besideYou(k) { breathe(pick(TIRED), 0.42 + 0.3 * k, 0.75, rand(0.6, 0.68), 0.3); } // somebody else, slow and close to the right ear
const more = {}; // recordings of one animal each, by name
let zoo = null, feet = null, tape = null, cry = null;
const tapeIn = (async () => {
  try { tape = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await getFile('radio.mp3')); } catch (e) { console.warn('nothing on the radios', e); }
})();
const feetIn = (async () => {
  try { feet = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await getFile('steps.mp3')); } catch (e) { console.warn('no running steps', e); }
})();
const zooIn = (async () => {
  try { zoo = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await getFile('animals.mp3')); } catch (e) { console.warn('no animal sounds', e); }
  for (const k of ['elephant', 'wolf', 'crow', ...(DAY ? ['hornbill', 'birds'] : [])]) try { more[k] = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await getFile(k + '.mp3')); } catch (e) { console.warn('no sound of', k, e); }
})();
const cryIn = (async () => {
  try { cry = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await getFile('scream.mp3')); } catch (e) { console.warn('no scream', e); }
  for (const k of ['crash', 'yell', 'concrete']) try { bank[k] = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await getFile(k + '.mp3')); } catch (e) { console.warn('no sound of', k, e); }
  try { bank.timber = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await getFile('tree.mp3')); } catch (e) { console.warn('no falling tree', e); }
})();
export const soundsReady = Promise.allSettled([made, cryIn, lungsIn, tapeIn, feetIn, zooIn]);
let blown = 0; // seconds of wind so far
let still = 0; // 0 to 1: how far the wind has died
let zone = null, called = '', first = [], booked = -1; const mix = { wind: 1, insects: 0, wood: 0, low: 0 }, turn = {};
function listen(dt) { // which part of the road this is, and the forest changing slowly from one to the next
  let now = FOREST[0]; if (place.dawn) now = place.birds ? HOME.sound : DAWN; else for (const f of FOREST) if (place.along * 30 >= f.km) now = f;
  if (now !== zone) { zone = now; first = [...now.first]; wait.wild = rand(3, 6); }
  if (booked < 0) { booked = 0; while (booked < CALLS.length && place.along * 30 > CALLS[booked][0] + 0.1) booked++; }
  if (!place.dawn && booked < CALLS.length && place.along * 30 >= CALLS[booked][0] && place.hush <= 0) { voice(CALLS[booked++][1]); wait.wild = Math.max(wait.wild, 8); } // the others let it finish
  const k = Math.min(1, dt / 3); for (const m in mix) mix[m] += (now[m] - mix[m]) * k;
  const km = place.along * 30; let calm = 0; if (!place.birds) for (const c of CALMS) if (km >= c[0] && km < c[1]) calm = 1;
  calm = Math.max(calm, place.owl.hush);
  still += (calm - still) * Math.min(1, dt / (calm ? 0.9 : 2.2)); // it drops quickly and comes back slowly
  place.hush = Math.max(0, place.hush - dt);
}
function callOut() { // one animal somewhere in the forest, more echo than voice
  const wild = zone.wild, others = Object.keys(wild).length > 1; let sum = 0;
  if (first.length) called = first.shift();
  else {
    for (const k in wild) if (k !== called || !others) sum += wild[k];
    if (!sum) return;
    let v = Math.random() * sum; for (const k in wild) if ((k !== called || !others) && (v -= wild[k]) <= 0) { called = k; break; }
  }
  voice(called);
}
function voice(name) {
  const w = WILD[name], from = w.file ? more[w.file] : zoo; if (!from) return;
  calls.push([+(place.along * 30).toFixed(1), name]); if (calls.length > 200) calls.shift();
  const g = new GainNode(ctx, { gain: w.gain * rand(0.6, 1) * (name === 'tiger' ? 0.55 + 0.45 * smooth(0.7, 0.97, place.along) : 1) }), air = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: w.dull }), playbackRate = rand(0.88, 1.02);
  air.connect(g).connect(new StereoPannerNode(ctx, { pan: rand(0.35, 0.95) * (Math.random() < 0.5 ? -1 : 1) })).connect(valley);
  g.connect(new GainNode(ctx, { gain: 0.35 })).connect(out);
  let at = ctx.currentTime;
  for (let n = 1 + Math.floor(Math.random() * w.calls); n > 0; n--) { const s = new AudioBufferSourceNode(ctx, { buffer: from, playbackRate }), i = turn[name] = (turn[name] ?? Math.floor(Math.random() * w.clips.length)) + 1, [start, len] = w.clips[i % w.clips.length]; s.connect(air); s.start(at, start, len); at += rand(2.4, 3.4); } // every recording in turn
}
export function owlCall(pan) { // the owl at km 12, close by: one of the recorded barn owls
  if (!zoo || !ctx || !on || ctx.state !== 'running') return;
  const [start, len] = WILD.screech.clips[1], s = new AudioBufferSourceNode(ctx, { buffer: zoo, playbackRate: 0.96 }), p = new StereoPannerNode(ctx, { pan });
  s.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 9000 })).connect(new GainNode(ctx, { gain: 0.42 })).connect(p).connect(out); p.connect(new GainNode(ctx, { gain: 0.35 })).connect(valley); s.start(0, start, len);
}
export function near(name, i, gain, pan, rate = 1) { // one of the animals of WILD close by
  const w = WILD[name], from = w.file ? more[w.file] : zoo; if (!from || !ctx || !on || ctx.state !== 'running') return;
  const [start, len] = w.clips[i % w.clips.length], s = new AudioBufferSourceNode(ctx, { buffer: from, playbackRate: rate }), g = new GainNode(ctx, { gain }), p = new StereoPannerNode(ctx, { pan }), long = Math.min(len, 3.2), t = ctx.currentTime;
  g.gain.setValueAtTime(gain, t + long * 0.7); g.gain.linearRampToValueAtTime(0, t + long); s.connect(g).connect(p).connect(out); p.connect(new GainNode(ctx, { gain: 0.35 })).connect(valley); s.start(t, start, long);
}
export const thud = (gain, pan) => { if (gain > 0.01) play('knock', gain, pan, 0.3, 0.1); }; // the foot of something heavy
let diesel = null;
function pickup() { // the engine of the lorry: louder and clearer as it comes
  const { k, pan, rate } = place.lorry; if (!diesel) { if (!k) return; const s = new AudioBufferSourceNode(ctx, { buffer: bank.diesel, loop: true }), dull = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 300 }), g = new GainNode(ctx, { gain: 0 }), p = new StereoPannerNode(ctx, { pan: 0 }); s.connect(dull).connect(g).connect(p).connect(out); p.connect(new GainNode(ctx, { gain: 0.25 })).connect(wet); s.start(); diesel = { s, dull: dull.frequency, g: g.gain, p: p.pan }; }
  set2(diesel.g, 0.5 * k, 0.07); set2(diesel.dull, 260 + 4600 * k); set2(diesel.p, pan, 0.08); set2(diesel.s.playbackRate, rate, 0.1); if (!k) { diesel.s.stop(ctx.currentTime + 1.5); diesel = null; }
}
export function ringBell() { start(); play('bell', 0.34, -0.15, rand(0.99, 1.01), 0.12); place.ring?.(); }

const set2 = (p, v, slow = 0.1) => p.setTargetAtTime(v, ctx.currentTime, slow);
let box = null; // the little loudspeaker: everything goes through a narrow, overdriven band
function makeBox() {
  const low = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 420, Q: 0.9 }), high = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3000, Q: 0.8 }), curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i - 128) / 128 * 3.2);
  const bite = new WaveShaperNode(ctx, { curve }), loud = new GainNode(ctx, { gain: 0 }), pan = new StereoPannerNode(ctx), hiss = new GainNode(ctx, { gain: 0 }), voice = new GainNode(ctx, { gain: 0 }), murk = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 6000, Q: 0.5 }), s = new AudioBufferSourceNode(ctx, { buffer: bank.hiss, loop: true });
  s.connect(hiss).connect(low); murk.connect(voice).connect(low); low.connect(high).connect(bite).connect(loud).connect(pan).connect(out); pan.connect(new GainNode(ctx, { gain: 0.25 })).connect(wet); s.start();
  return { loud: loud.gain, pan: pan.pan, hiss: hiss.gain, voice, murk, src: null, id: -1, next: 0, until: 0, turn: { laugh: 0, music: 0 } };
}
function hush() { if (box.src) { box.src.stop(ctx.currentTime + 0.3); box.src = null; } }
function onScreen(tv) { // the television at the end: snow, and the tune comes in with the picture
  box ??= makeBox();
  if (box.id !== 'tv') { hush(); box.id = 'tv'; box.until = 0; }
  const now = ctx.currentTime, s = tv.signal;
  set2(box.loud, tv.near); set2(box.pan, 0.1 * (1 - tv.near)); set2(box.hiss, RADIO.hiss * (0.12 + 1.5 * (1 - s) ** 1.3 + 2.2 * tv.snow), 0.03);
  set2(box.voice.gain, (tv.scare ? RADIO.scare : 0.3) * s * s, tv.scare ? 0.04 : 0.1); set2(box.murk.frequency, 600 + (tv.scare ? 5400 : 3400) * s);
  if (!tape || now < box.until) return;
  const list = RADIO.clips.music, [from, len] = list[box.turn.music++ % list.length];
  hush(); box.src = new AudioBufferSourceNode(ctx, { buffer: tape, playbackRate: 0.93 }); box.src.connect(box.murk); box.src.start(now + 0.3, from, len); box.until = now + 0.3 + len / 0.93;
}
function onAir() {
  if (place.tv.near > 0) return onScreen(place.tv);
  const r = place.radio;
  if (r.near <= 0) { if (box?.src) hush(); if (box) set2(box.loud, 0); return; }
  box ??= makeBox();
  if (box.id !== r.id) { hush(); box.id = r.id; box.next = box.until = 0; }
  const now = ctx.currentTime, talks = now < box.until;
  set2(box.loud, r.near ** 1.4); set2(box.pan, r.side * (0.35 + 0.55 * r.near));
  if (r.sound === 'music') { // a station that will not come in: the tune drifts up out of the static and sinks again
    const tuned = smooth(-0.9, 1.3, Math.sin(now * 0.83) + 0.6 * Math.sin(now * 2.17 + 1) + 0.35 * Math.sin(now * 5.3));
    set2(box.voice.gain, RADIO.music * (0.12 + 0.88 * tuned), 0.12); set2(box.murk.frequency, RADIO.muffle[0] + (RADIO.muffle[1] - RADIO.muffle[0]) * tuned, 0.12);
    set2(box.hiss, RADIO.hiss * RADIO.drown * (1.15 - 0.5 * tuned), 0.12);
    if (box.src) set2(box.src.detune, 45 * Math.sin(now * 1.9) + 20 * Math.sin(now * 4.7), 0.1);
  } else if (r.sound === 'bell') { set2(box.hiss, RADIO.hiss * 1.5, 0.05); set2(box.voice.gain, 0.22); set2(box.murk.frequency, 2600); }
  else set2(box.hiss, RADIO.hiss * (talks ? 0.35 : 1.6), 0.05);
  if (r.sound === 'bell') { if (now > box.next && r.ahead < 32) { hush(); box.src = new AudioBufferSourceNode(ctx, { buffer: bank.bell, playbackRate: 0.95 }); box.src.connect(box.murk); box.src.start(now); box.next = now + 5.5; } return; }
  if (r.sound === 'still') return; // nobody talks on it any more
  if (!tape || talks || r.ahead > RADIO.starts[r.sound] || now < box.next) return;
  const list = RADIO.clips[r.sound], [from, len] = list[box.turn[r.sound]++ % list.length], playbackRate = r.sound === 'music' ? 0.93 : rand(0.92, 1); // the music runs a little slow, like a tired tape
  hush(); box.src = new AudioBufferSourceNode(ctx, { buffer: tape, playbackRate }); if (r.sound !== 'music') { box.voice.gain.cancelScheduledValues(0); box.voice.gain.value = RADIO.laugh; box.murk.frequency.cancelScheduledValues(0); box.murk.frequency.value = 6000; } box.src.connect(box.murk); box.src.start(r.sound === 'music' ? now + 0.5 : 0, from, len);
  box.until = now + len / playbackRate; box.next = box.until + (r.sound === 'music' ? 0.6 : rand(RADIO.again[0], RADIO.again[1]));
}
let flock = null;
function birdsong() { // the morning wakes: one long recording, round and round
  if (!flock) {
    if (!place.birds || !more.birds) return;
    const a = seamless(more.birds.getChannelData(0).slice(), 2.5), b = ctx.createBuffer(1, a.length, RATE); b.copyToChannel(a, 0);
    const g = new GainNode(ctx, { gain: 0 }); g.connect(out); g.connect(new GainNode(ctx, { gain: 0.3 })).connect(valley); flock = g.gain;
    for (const pan of [-0.7, 0.7]) { const s = new AudioBufferSourceNode(ctx, { buffer: b, loop: true }); s.connect(new StereoPannerNode(ctx, { pan })).connect(g); s.start(0, pan > 0 ? b.duration * 0.43 : 0); } // different birds on each side
  }
  const t = ctx.currentTime, swell = 0.5 + 0.3 * Math.sin(t * BIRDS.slow) + 0.2 * Math.sin(t * BIRDS.slower + 1);
  set2(flock, BIRDS.loud * place.birds * (BIRDS.least + (1 - BIRDS.least) * swell), 1.2);
}
export function hornbills(side) { // a pair of them, calling as they come over the rider and away down the road
  if (!more.hornbill || !ctx || !on || ctx.state !== 'running') return;
  const t = ctx.currentTime, [from, len] = BIRDS.clip, s = new AudioBufferSourceNode(ctx, { buffer: more.hornbill }), g = new GainNode(ctx, { gain: BIRDS.over }), p = new StereoPannerNode(ctx, { pan: 0.7 * side });
  g.gain.setValueAtTime(BIRDS.over, t + 3); g.gain.linearRampToValueAtTime(BIRDS.over * 0.4, t + len); p.pan.linearRampToValueAtTime(-0.25 * side, t + len);
  s.connect(g).connect(p).connect(out); p.connect(new GainNode(ctx, { gain: 0.5 })).connect(valley); s.start(0, from, len); wait.wild = Math.max(wait.wild, len + 6); calls.push([+(place.along * 30).toFixed(1), 'hornbills']);
}
let motor = null;
function fromBehind() {
  const k = place.engine;
  if (!motor) {
    if (!k) return;
    const s = new AudioBufferSourceNode(ctx, { buffer: bank.engine, loop: true, playbackRate: ENGINE.rate[0] }), loud = new GainNode(ctx, { gain: 0 }), dull = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: ENGINE.dull[0] }), pan = new StereoPannerNode(ctx, { pan: 0 }), echo = new GainNode(ctx, { gain: 0.7 });
    s.connect(dull).connect(loud).connect(pan).connect(out); pan.connect(echo).connect(wet); s.start(); motor = { s, loud: loud.gain, dull: dull.frequency, pan: pan.pan, echo: echo.gain };
  }
  const n = ctx.currentTime, gone = place.passed;
  if (!k) { set2(motor.loud, 0, 0.3); motor.s.stop(n + 2); motor = null; return; }
  const near = gone ? (1 - gone) ** 2.8 : k ** 2.6, clear = gone ? (1 - gone) ** 1.3 : k, wind = 1 + 0.14 * Math.sin(n * 1.7) * (1 - near), [r0, r1, r2] = ENGINE.rate, [s0, s1, s2] = ENGINE.side;
  set2(motor.loud, (ENGINE.far * (gone ? 1 - gone : 1) + (ENGINE.close - ENGINE.far) * near) * wind, 0.06); set2(motor.dull, ENGINE.dull[0] * (ENGINE.dull[1] / ENGINE.dull[0]) ** clear); set2(motor.echo, 0.75 - 0.6 * near);
  set2(motor.pan, gone ? s2 + (s1 - s2) * (1 - gone) ** 5 : s0 + (s1 - s0) * k ** 7); // it swings past at the side
  set2(motor.s.playbackRate, (gone ? r2 + (r1 - r2) * (1 - smooth(0, 0.13, gone)) : r0 + (r1 - r0) * k) + 0.01 * Math.sin(n * 2.3)); // the note falls as it goes by
}
let stepIn = 0, foot = 1, trod = 0;
function tread(gain, pan, rate, echo, later = 0) { // one real running step on dry leaves, never the same twice in a row
  if (!feet) return;
  trod = (trod + 1 + Math.floor(Math.random() * (STEPS.count - 1))) % STEPS.count;
  const s = new AudioBufferSourceNode(ctx, { buffer: feet, playbackRate: rate }), p = new StereoPannerNode(ctx, { pan: Math.max(-1, Math.min(1, pan)) });
  s.connect(new GainNode(ctx, { gain })).connect(p).connect(out); p.connect(new GainNode(ctx, { gain: echo })).connect(wet);
  s.start(ctx.currentTime + later, STEPS.first + trod * STEPS.every, STEPS.len);
}
const HARD = { count: 12, first: 0.1, every: 0.5, len: 0.4 }; // assets/concrete.mp3: steps in soft shoes on concrete, laid out like the ones on leaves
let hard = -1;
export function hardStep(gain, pan, rate) { // one step on the paving
  if (!bank.concrete || !ctx || !on || ctx.state !== 'running') return;
  hard = (hard + 1 + Math.floor(Math.random() * (HARD.count - 1))) % HARD.count;
  const s = new AudioBufferSourceNode(ctx, { buffer: bank.concrete, playbackRate: rate }), p = new StereoPannerNode(ctx, { pan: Math.max(-1, Math.min(1, pan)) });
  s.connect(new GainNode(ctx, { gain })).connect(p).connect(out); p.connect(new GainNode(ctx, { gain: 0.12 })).connect(wet); s.start(0, HARD.first + hard * HARD.every, HARD.len);
}
export function footfall(gain, pan, rate) { if (ctx && on && ctx.state === 'running') tread(gain, pan, rate, 0.35); } // one slow step of somebody walking
export function scurry(what, pan) { // something small and quick, made of the recorded steps on leaves played fast: 'burst', 'paws' or 'away'
  if (!ctx || !on || ctx.state !== 'running') return;
  if (what === 'paws') return tread(SCURRY.paws * rand(0.7, 1), pan, rand(2.3, 2.8), 0.15);
  const out = what === 'burst', n = out ? 5 : 4;
  for (let i = 0; i < n; i++) tread((out ? SCURRY.burst : SCURRY.away) * (1 - 0.6 * i / n), pan, rand(1.35, 1.8), 0.3, i * rand(0.05, 0.075));
  if (out) play('snap', SCURRY.twig, pan, rand(1.15, 1.35), 0.4, 0.03);
}
function runAfter(dt) { // it gains on the rider, less if they ride hard; a look over the shoulder, and there is nothing there
  const c = place.chase;
  if (Math.abs(place.look) > STEPS.caught) { c.left = 0; stepIn = 0; return; }
  c.left -= dt; c.near = Math.min(1, c.near + dt / c.length * (1.35 - 0.6 * bike.speed / MAX_SPEED));
  if (c.left <= 0) { stepIn = 0; breathe(pick(TIRED), 0.42, c.side * 0.9, 0.7, 0.3, 0.35); return; } // it has caught up: one breath at the ear
  if ((stepIn -= dt) > 0) return;
  stepIn = rand(0.9, 1.1) / (STEPS.pace * (0.9 + 0.2 * c.near)); foot = -foot;
  const k = c.near * c.near;
  tread((STEPS.far + (STEPS.close - STEPS.far) * k) * rand(0.75, 1), c.side * (0.55 + 0.3 * c.near) + foot * 0.08, rand(0.88, 1.12), 0.55 - 0.4 * k);
}
const wait = { wild: 7, drip: 1, snap: 6, behind: 20, whisper: 30, crack: 14, creak: 4, rustle: 8 };
let beat = 0;
const due = (k, dt) => { if ((wait[k] -= dt) > 0) return false; const e = k === 'wild' ? zone.every : EVERY[k]; wait[k] = rand(e[0], e[1]); return true; };
const calls = []; // what has called, and at which km: for checking
let tick = 0;
const set = (k, v) => loops[k].gain.setTargetAtTime(v * LEVEL[k], ctx.currentTime, 0.12);
export function updateSound(dt) {
  if (!ctx || !ready || !on || ctx.state !== 'running') return;
  const { fear } = place, sp = bike.speed / MAX_SPEED, wood = mix.wood * (1 - still);
  listen(dt); blown += dt; const wind = mix.wind * (1 - still) * (GUST.least + (1 - GUST.least) * smooth(-0.05, 0.85, 0.6 * Math.sin(blown * GUST.slow) + 0.4 * Math.sin(blown * GUST.slower + 0.6)));
  if ((tick += dt) > 0.07) {
    tick = 0;
    set('air', (0.1 + 0.9 * sp * sp) * wind);
    set('tyre', Math.min(1, sp * 1.3));
    set('wet', Math.min(1, sp * 1.2) * sp);
    set('chain', bike.effort * Math.min(1, bike.speed / 3));
    set('click', bike.speed > 0.4 && !place.down ? (1 - bike.effort) * (0.5 + 0.5 * sp) : 0);
    set('leaves', wind);
    set('cricket', mix.insects * (1 - 0.92 * still) * (1 - 0.45 * sp) * (1 - 0.95 * smooth(0.15, 0.6, fear)) * (place.hush > 0 ? 0 : 1)); // the insects stop when it is near
    set('dread', mix.low * (0.35 + 0.65 * fear));
    set('hum', place.hum);
    loops.rumble.gain.setTargetAtTime(place.owl.low * LEVEL.rumble, ctx.currentTime, place.owl.low ? 0.12 : 0.03); // it stops at once
    set('howl', (0.6 + 0.4 * sp) * wind);
    set('ranat', place.shrine); // the first music of the game, a wooden xylophone far off at the shrine
    fromBehind(); if (DAY) pickup();
    onAir();
    if (place.dawn) birdsong();
    const t = ctx.currentTime;
    loops.click.srcs[0].playbackRate.setTargetAtTime(0.35 + sp * 1.5, t, 0.1);
    loops.chain.srcs[0].playbackRate.setTargetAtTime(0.4 + sp * 0.9, t, 0.1);
    for (const s of loops.tyre.srcs) s.playbackRate.setTargetAtTime(0.82 + sp * 0.26, t, 0.15);
  }
  if (zone.behind && !place.owl.hush && due('behind', dt)) { const p = Math.random() < 0.5 ? -0.95 : 0.95; const slow = rand(0.62, 0.72); let at = 0; for (let k = 0; k < 2; k++) { const c = pick(TIRED); breathe(c, 0.34, p, slow, 0.4, at); at += (c[2] - c[0]) / slow + 0.25; } } // somebody close behind, and it is not you
  if (place.hush <= 0 && still < 0.3 && due('wild', dt)) callOut();
  if (place.chase.left > 0) runAfter(dt);
  if (zone.behind && !place.owl.hush && due('whisper', dt)) play('whisper', 0.12 + 0.08 * fear, Math.random() < 0.5 ? -0.9 : 0.9, rand(0.85, 1), 0.5);
  if (fear > 0.12 && (beat -= dt) < 0) { beat = 1.05 - 0.5 * fear; play('heart', 0.55 * fear, 0, 1, 0); }
  if (wood < 0.05) return;
  if (due('snap', dt)) play('snap', wood * rand(0.05, 0.16), rand(-0.95, 0.95), rand(0.75, 1.15), 0.4);
  if (due('crack', dt)) play('crack', wood * rand(0.12, 0.3), rand(0.4, 0.95) * (Math.random() < 0.5 ? -1 : 1), rand(0.75, 1.1), 0.6);
  if (due('creak', dt)) play('creak', wood * rand(0.05, 0.13), rand(-0.95, 0.95), rand(0.7, 1.15), 0.5);
  if (!place.down && due('rustle', dt)) { const p = rand(0.5, 1) * (Math.random() < 0.5 ? -1 : 1); play('rustle', wood * rand(0.07, 0.16), p, rand(0.85, 1.1), 0.25); if (Math.random() < 0.45) play('snap', wood * rand(0.1, 0.2), p, rand(0.8, 1.1), 0.4, rand(0.8, 2.4)); } // it treads on a twig
  if (due('drip', dt)) play('drip', rand(0.015, 0.05), rand(-0.9, 0.9), rand(0.7, 1.5), 0.25);
}

// ---------- buttons and keys ----------
const $sound = document.createElement('button'), $bell = document.createElement('button');
$sound.id = 'sound'; $bell.id = 'bell';
$sound.className = $bell.className = 'round';
$bell.textContent = '🔔'; $bell.setAttribute('aria-label', 'กดกระดิ่งจักรยาน');
const show = () => { $sound.textContent = on ? '🔊' : '🔇'; $sound.setAttribute('aria-label', on ? 'ปิดเสียง' : 'เปิดเสียง'); $sound.setAttribute('aria-pressed', String(on)); };
show();
document.body.append($sound, $bell);
export function setSound(v) {
  on = v;
  show();
  try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch { /* storage may be blocked */ }
  if (on) start(); else ctx?.suspend();
}
$sound.addEventListener('click', () => setSound(!on));
$bell.addEventListener('pointerdown', e => { e.preventDefault(); ringBell(); });
$bell.addEventListener('click', e => { if (e.detail === 0) ringBell(); }); // keyboard or screen reader
for (const b of [$sound, $bell]) b.addEventListener('mousedown', e => e.preventDefault()); // leave Space for pedalling
addEventListener('keydown', e => { start(); if (e.code === 'KeyB' && !e.repeat) ringBell(); });
addEventListener('pointerup', start);
addEventListener('click', start);
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });
export const glimpsed = () => { place.hush = HUSH; };
export const soundTest = { get still() { return still; }, breath, loops, calls, mix, get zone() { return zone; }, more, onAir, get box() { return box; }, bank, WILD, callOut, get tape() { return tape; }, get cry() { return cry; }, get feet() { return feet; }, get zoo() { return zoo; }, get valley() { return valley; }, loops, get ctx() { return ctx; }, get out() { return out; }, get ready() { return ready; }, play }; // handy when checking from the console
