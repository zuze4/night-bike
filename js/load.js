// Downloads the files in assets/ and counts how much has arrived, for the bar on the title screen.
import { DAY } from './config.js';
// ---------- config ----------
// Sizes in kilobytes, only used to draw the bar; a file that is not listed still loads.
const KB = {
  'animals.mp3': 302,
  'asphalt.webp': 374,
  'asphalt_n.webp': 354,
  'bark.webp': 237,
  'bark_n.webp': 220,
  'birds.mp3': 436,
  'breath.mp3': 355,
  'cedar.webp': 96,
  'cedar_n.webp': 206,
  'elephant.mp3': 106,
  'concrete.mp3': 72,
  'crash.mp3': 37,
  'crow.mp3': 106,
  'fallen.webp': 121,
  'fern.webp': 99,
  'fern_n.webp': 15,
  'hornbill.mp3': 172,
  'leather.webp': 33,
  'leather_n.webp': 48,
  'leaves.webp': 96,
  'litter.webp': 213,
  'litter_n.webp': 109,
  'plants.bin': 319,
  'plants.json': 2,
  'radio.mp3': 440,
  'scream.mp3': 48,
  'shrub.webp': 97,
  'shrub_n.webp': 29,
  'sorrel.webp': 76,
  'sorrel_n.webp': 17,
  'wolf.mp3': 61,
  'steps.mp3': 202,
  'tree.mp3': 130,
  'tyre.mp3': 103,
  'yell.mp3': 18,
  'weed.webp': 163,
  'weed_n.webp': 30,
};

if (!DAY) for (const k of ['birds.mp3', 'hornbill.mp3']) delete KB[k]; // only heard by day
const total = Object.values(KB).reduce((a, b) => a + b, 0), got = {};
export const progress = { done: 0, mb: 0, totalMb: total / 1024, changed: null }; // done: 0 to 1; changed: called whenever more has arrived
function count(name, kb) {
  got[name] = Math.min(kb, KB[name] ?? 0);
  let sum = 0; for (const k in got) sum += got[k];
  progress.mb = sum / 1024; progress.done = sum / total; progress.changed?.();
}
async function once(name) {
  const r = await fetch(new URL('../assets/' + name, import.meta.url));
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  if (!r.body) return r.arrayBuffer();
  const reader = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; count(name, n / 1024); }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
  return all.buffer;
}
export async function getFile(name) { // one more try before giving up: phones lose the network for a moment
  let b;
  try { b = await once(name); } catch { await new Promise(r => setTimeout(r, 800)); b = await once(name); }
  count(name, Infinity);
  return b;
}
export async function getPicture(name) { // an address the browser can read the picture from
  return URL.createObjectURL(new Blob([await getFile(name)], { type: 'image/webp' }));
}
