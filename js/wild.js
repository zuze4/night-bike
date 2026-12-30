// The animals as Blender made them (`design/blender/beasts.py`): the hare in its four pieces, the sambar stag, the one that stands up like a man, the barn owl (its wings and head turn) and the wild pig; the squirrel, the snake and the bat (`beasts2.py`); by day the elephant, the macaque, the junglefowl, the hornbill and the butterfly (`beasts3.py`). Only shapes and coats; where they are and how they move is in js/rabbit.js, js/shades.js, js/hurdles.js, js/owl.js, js/crossers.js, js/beasts.js and js/morning.js. ?animals=old: the ones drawn in code.
import * as THREE from 'three';
import { DAY, PARAMS } from './config.js';
import { form, picture } from './rider-baked.js';

const get = name => Promise.all([form(name), picture(name + '-c', true), picture(name + '-n'), picture(name + '-m')]).then(([f, map, normalMap, m]) => ({ parts: f.parts, geo: f.parts.all,
  coat: (tone, plain) => { const q = plain ? new THREE.MeshLambertMaterial({ map, normalMap }) : new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: m, aoMap: m, roughness: 1, metalness: 0 }); q.color.setScalar(tone); return q; } })); // tone: how much of its colour is left; plain: cheaper, matt
export const wild = PARAMS.get('animals') === 'old' ? {} : Object.fromEntries(await Promise.all((DAY ? ['stag', 'elephant', 'monkey', 'fowl', 'hornbill', 'butterfly'] : ['hare', 'stag', 'stagman', 'owl', 'boar', 'squirrel', 'snake', 'bat']).map(async n => [n, await get(n)]))); // only those that are met
