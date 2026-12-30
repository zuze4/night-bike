// The old street lamp as Blender made it (`lamp` in design/blender/clue.py): concrete pole, rusted pipe, enamel shade. Only the shape and its paint; where they stand and how they shine is in js/night.js and js/stranger.js. ?lamp=old: the one drawn in code.
import * as THREE from 'three';
import { DAY, PARAMS } from './config.js';
import { form, picture } from './rider-baked.js';

const TONE = DAY ? 1 : 0.6; // by night the rider's own lamp passes close by: a little darker, so that it does not burn out
export const streetLamp = PARAMS.get('lamp') === 'old' ? null : await Promise.all([form('lamp'), picture('lamp-c', true), picture('lamp-n'), picture('lamp-m')]).then(([f, map, normalMap, m]) => ({ geo: f.parts.all, material: () => { const q = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: m, aoMap: m, roughness: 1, metalness: 0 }); q.color.setScalar(TONE); return q; } }));
