// Downloads the files in assets/ and counts how much has arrived, for the bar on the title screen.
import { DAY, FOREST, WOODS } from './config.js';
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

if (FOREST) { delete KB['plants.bin']; delete KB['plants.json']; Object.assign(KB, { 'plants-day.bin': 145, 'plants-day.json': 1, 'forest-spray.webp': 124, 'forest-spray-a.webp': 90, 'forest-trees.webp': 478, 'forest-trees-a.webp': 240, 'forest-wall.webp': 491 }); }
if (DAY && new URLSearchParams(location.search).get('man') !== 'old') Object.assign(KB, { 'bicycle-light.bin.gz': 146, 'bicycle-light.json': 1, 'bicycle.bin.gz': 382, 'bicycle.json': 1, 'man-kit-c.webp': 133, 'man-kit-light.bin.gz': 106, 'man-kit-light.json': 1, 'man-kit-m.webp': 178, 'man-kit-n.webp': 215, 'man-kit.bin.gz': 376, 'man-kit.json': 1, 'man-ride-c.webp': 61, 'man-ride-m.webp': 55, 'man-ride-n.webp': 112, 'man-ride.bin.gz': 135, 'man-ride.json': 1, 'man-stand-c.webp': 55, 'man-stand-m.webp': 34, 'man-stand-n.webp': 88, 'man-stand.bin.gz': 194, 'man-stand.json': 1 });
if (DAY && !new URLSearchParams(location.search).has('start') && new URLSearchParams(location.search).get('evidence') !== 'old') Object.assign(KB, { 'clue-helmet-light.bin.gz': 20, 'clue-helmet-light.json': 1, 'clue-helmet-light.webp': 9, 'clue-radio-light.bin.gz': 13, 'clue-radio-light.json': 1, 'clue-radio-light.webp': 5, 'clue-glove-light.bin.gz': 10, 'clue-glove-light.json': 1, 'clue-glove-light.webp': 3 }); // the fine ones come later, while riding
if (new URLSearchParams(location.search).get('lamp') !== 'old') Object.assign(KB, { 'lamp-c.webp': 110, 'lamp-n.webp': 28, 'lamp-m.webp': 29, 'lamp.bin.gz': 23, 'lamp.json': 1 });
if (new URLSearchParams(location.search).get('animals') !== 'old') { Object.assign(KB, { 'stag-c.webp': 71, 'stag-n.webp': 80, 'stag-m.webp': 19, 'stag.bin.gz': 78, 'stag.json': 1 }); if (!DAY) Object.assign(KB, { 'hare-c.webp': 48, 'hare-n.webp': 31, 'hare-m.webp': 10, 'hare.bin.gz': 38, 'hare.json': 1, 'stagman-c.webp': 32, 'stagman-n.webp': 27, 'stagman-m.webp': 9, 'stagman.bin.gz': 74, 'stagman.json': 1, 'owl-c.webp': 44, 'owl-n.webp': 56, 'owl-m.webp': 13, 'owl.bin.gz': 74, 'owl.json': 1, 'boar-c.webp': 35, 'boar-n.webp': 39, 'boar-m.webp': 10, 'boar.bin.gz': 54, 'boar.json': 1 }); }
if (new URLSearchParams(location.search).get('animals') !== 'old') Object.assign(KB, DAY ? { 'elephant-c.webp': 78, 'elephant-n.webp': 233, 'elephant-m.webp': 10, 'elephant.bin.gz': 94, 'elephant.json': 1, 'monkey-c.webp': 54, 'monkey-n.webp': 40, 'monkey-m.webp': 10, 'monkey.bin.gz': 81, 'monkey.json': 1, 'fowl-c.webp': 45, 'fowl-n.webp': 51, 'fowl-m.webp': 18, 'fowl.bin.gz': 108, 'fowl.json': 1, 'hornbill-c.webp': 42, 'hornbill-n.webp': 36, 'hornbill-m.webp': 11, 'hornbill.bin.gz': 63, 'hornbill.json': 1, 'butterfly-c.webp': 7, 'butterfly-n.webp': 1, 'butterfly-m.webp': 1, 'butterfly.bin.gz': 4, 'butterfly.json': 1 } : { 'squirrel-c.webp': 57, 'squirrel-n.webp': 54, 'squirrel-m.webp': 14, 'squirrel.bin.gz': 77, 'squirrel.json': 1, 'snake-c.webp': 160, 'snake-n.webp': 75, 'snake-m.webp': 47, 'snake.bin.gz': 33, 'snake.json': 1, 'bat-c.webp': 14, 'bat-n.webp': 26, 'bat-m.webp': 7, 'bat.bin.gz': 16, 'bat.json': 1 });
if (WOODS) { delete KB['plants.bin']; delete KB['plants.json']; }
if (WOODS) Object.assign(KB, { 'plants-day.bin': 145, 'plants-day.json': 1, 'forest-spray.webp': 124, 'forest-spray-a.webp': 90, 'forest-trees.webp': 478, 'forest-trees-a.webp': 240 });
if (!DAY) { // by night only the light ones
  const q = new URLSearchParams(location.search), man = q.get('man') !== 'old', clues = q.get('evidence') !== 'old';
  if (man) Object.assign(KB, { 'bicycle-light.bin.gz': 146, 'bicycle-light.json': 1, 'other-ride-c.webp': 92, 'other-ride-m.webp': 80, 'other-ride-n.webp': 92, 'other-ride.bin.gz': 136, 'other-ride.json': 1, 'her-head-c.webp': 28, 'her-head-m.webp': 14, 'her-head-n.webp': 38, 'her-head.bin.gz': 71, 'her-head.json': 1, 'her-ride-c.webp': 96, 'her-ride-m.webp': 78, 'her-ride-n.webp': 93, 'her-ride.bin.gz': 135, 'her-ride.json': 1 });
  if (clues) Object.assign(KB, { 'clue-helmet-light.bin.gz': 20, 'clue-helmet-light.json': 1, 'clue-helmet-light.webp': 9, 'clue-radio-light.bin.gz': 13, 'clue-radio-light.json': 1, 'clue-radio-light.webp': 5, 'clue-glove-light.bin.gz': 10, 'clue-glove-light.json': 1, 'clue-glove-light.webp': 3 });
}
if (!DAY) for (const k of ['birds.mp3', 'hornbill.mp3']) delete KB[k]; // only heard by day
if (new URLSearchParams(location.search).get('bar') !== 'old') Object.assign(KB, { 'bars-c.webp': 83, 'bars-n.webp': 78, 'bars-m.webp': 90, 'bars.bin.gz': 206, 'bars.json': 1, 'hand-c.webp': 41, 'hand-n.webp': 121, 'hand-m.webp': 23, 'hand.bin.gz': 80, 'hand.json': 1, 'sleeve-c.webp': 7, 'sleeve-n.webp': 38, 'sleeve-m.webp': 6, 'sleeve.bin.gz': 30, 'sleeve.json': 1 });
if (new URLSearchParams(location.search).get('things') !== 'old') { Object.assign(KB, { 'slab-c.webp': 23, 'slab-n.webp': 24, 'slab-m.webp': 2, 'slab.bin.gz': 33, 'slab.json': 1, 'rocks-c.webp': 46, 'rocks-n.webp': 43, 'rocks-m.webp': 3, 'rocks.bin.gz': 41, 'rocks.json': 1, 'fallen-c.webp': 67, 'fallen-n.webp': 49, 'fallen-m.webp': 11, 'fallen.bin.gz': 56, 'fallen.json': 1, 'tree-she-c.webp': 54, 'tree-she-n.webp': 48, 'tree-she-m.webp': 10, 'tree-she.bin.gz': 81, 'tree-she.json': 1, 'tree-mouth-c.webp': 51, 'tree-mouth-n.webp': 33, 'tree-mouth-m.webp': 6, 'tree-mouth.bin.gz': 47, 'tree-mouth.json': 1, 'tree-hand-c.webp': 37, 'tree-hand-n.webp': 36, 'tree-hand-m.webp': 7, 'tree-hand.bin.gz': 46, 'tree-hand.json': 1, 'tree-old-c.webp': 51, 'tree-old-n.webp': 37, 'tree-old-m.webp': 8, 'tree-old.bin.gz': 12, 'tree-old.json': 1, 'house-c.webp': 178, 'house-n.webp': 56, 'house-m.webp': 17, 'house.bin.gz': 148, 'house.json': 1, 'yard-c.webp': 129, 'yard-n.webp': 44, 'yard-m.webp': 10, 'yard.bin.gz': 41, 'yard.json': 1, 'dress-c.webp': 83, 'dress-n.webp': 56, 'dress-m.webp': 19, 'dress.bin.gz': 29, 'dress.json': 1, 'wayside-c.webp': 80, 'wayside-n.webp': 83, 'wayside-m.webp': 22, 'wayside.bin.gz': 10, 'wayside.json': 1 }); if (!DAY) Object.assign(KB, { 'tv-c.webp': 146, 'tv-n.webp': 107, 'tv-m.webp': 44, 'tv.bin.gz': 84, 'tv.json': 1, 'boughs-c.webp': 62, 'boughs-n.webp': 35, 'boughs-m.webp': 17, 'boughs.bin.gz': 67, 'boughs.json': 1, 'leaf-c.webp': 28, 'leaf-n.webp': 46, 'leaf-m.webp': 10, 'leaf.bin.gz': 2, 'leaf.json': 1 }); } // js/sculpted.js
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
