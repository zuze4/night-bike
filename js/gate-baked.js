// The gate as Blender made it: every tile and board, with light and shadow worked out beforehand (design/blender/gate.py), so nothing of it has to be lit while riding.
// Only by day (?gate=old shows the one before); the gate drawn in code (js/gate.js) hides its own timber, tiles and stone then.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DAY, GATE_Z, hill } from './config.js';
import { thin } from './dread.js';
import { NO_MIRROR } from './night.js';
import { getFile, getPicture } from './load.js';

const NIGHT = { wood: 1.15, stone: 0.8, clay: 0.9, sky: 0.035 }; // by night the lamps light it instead: how bright its own colours are, and how much of the light worked out for the day stays, so that it is not all black
const LIGHT = 4, TILES = 2;              // how far gate.py has turned the light down to fit it into the files (LIGHT_MOST, and half for the tiles)
const SHADE = { x: [-22, 14], z: [-14, 14], up: 0.025, most: 0.92 }; // the shadow on the ground, as `ground` in gate.py

export async function loadBaked(root) {
  const pic = async (name, colour) => { const at = await getPicture(name + '.webp'), t = await new THREE.TextureLoader().loadAsync(at); URL.revokeObjectURL(at); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.anisotropy = 8; return t; };
  const [file, wood, stone, light, shade] = await Promise.all([getFile('gate.glb'), pic('gate-wood', true), pic('gate-stone', true), pic('gate-light', true), pic('gate-shade', false)]);
  const { scene } = await new GLTFLoader().parseAsync(file, ''); wood.wrapS = wood.wrapT = stone.wrapS = stone.wrapT = THREE.MirroredRepeatWrapping; light.channel = 1; light.generateMipmaps = false; light.minFilter = THREE.LinearFilter;
  if (!DAY) for (const o of scene.children) { delete o.geometry.attributes.normal; }
  const dim = (name, o) => thin(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.75, side: THREE.DoubleSide, color: new THREE.Color().setScalar(NIGHT[name]), ...(name !== 'clay' && { emissive: 0xffffff, emissiveMap: light, emissiveIntensity: NIGHT.sky }), ...o }));
  const lit = o => thin(new THREE.MeshBasicMaterial({ vertexColors: true, lightMap: light, lightMapIntensity: LIGHT * Math.PI, ...o })), mats = !DAY ? { wood: dim('wood', { map: wood }), stone: dim('stone', { map: stone }), clay: dim('clay') } : { wood: lit({ map: wood }), stone: lit({ map: stone }), clay: thin(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(TILES, TILES, TILES) })) };
  const group = new THREE.Group(); for (const o of [...scene.children]) { o.material = mats[o.name]; group.add(o); }
  if (!DAY) { root.add(group); return group; }
  const { x, z } = SHADE, g = new THREE.PlaneGeometry(x[1] - x[0], z[1] - z[0], 36, 14).rotateX(-Math.PI / 2).translate((x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, hill(p.getX(i), GATE_Z + p.getZ(i))) + SHADE.up);
  const m = thin(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, alphaMap: shade, opacity: SHADE.most }));
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.a *= 1.0 - texture2D(alphaMap, vAlphaMapUv).g;'); }; m.customProgramCacheKey = () => 'shade'; // the picture is light: dark where the shadow is
  const ground = new THREE.Mesh(g, m); ground.layers.set(NO_MIRROR); group.add(ground); root.add(group); return group;
}
