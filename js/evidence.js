// The evidence as Blender made it (design/blender/clue.py), in two sets (by night only the light one): a light one that lies by the road, and a fine one that is only shown through the telephone's camera (js/photo.js).
// The fine ones are no part of what is waited for at the start: each is fetched as the rider comes near. ?evidence=old: the things drawn in code.
import * as THREE from 'three';
import { DAY, MORNING, PARAMS } from './config.js';
import { renderer, camera, scene } from './core.js';
import { form, picture, newBicycle, NEW as MAN } from './rider-baked.js';
import { picture as drawing } from './paint.js';
import { NO_MIRROR } from './night.js';

// ---------- config ----------
const MADE = ['helmet', 'radio', 'glove'];                  // those there are so far: assets/clue-NAME*
const ROUGH = { glove: 0.95 };
const LAMPLIT = { helmet: 0.8, radio: 1.5, glove: 2.4 }; // by night (only the light ones then): how much brighter, so that the lamp finds them
const FETCH = 260, SHOW = 26;             // metres before it that the fine one is fetched; and nearer than this it is seen through the camera

const NEW = (MORNING || !DAY) && PARAMS.get('evidence') !== 'old', light = {}, all = [];
if (NEW) await Promise.all(MADE.map(async n => { const [f, map] = await Promise.all([form(`clue-${n}-light`), picture(`clue-${n}-light`, true)]); light[n] = new THREE.Mesh(f.parts.all, new THREE.MeshStandardMaterial({ map, roughness: ROUGH[n] ?? 0.6 })); if (!DAY) light[n].material.color.setScalar(LAMPLIT[n]); }));
let shade; const dark = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: drawing(64, 64, (c, w, h) => { const q = c.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(0.45, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }) }); // the dark under what lies there
export function shadow(wide, long) { const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), shade ??= dark()); m.layers.set(NO_MIRROR); m.renderOrder = 1; return m; }
export function evidence(name) { // the thing, lying on y = 0; null if it is not made yet
  if (!light[name]) return null; const g = new THREE.Group(), b = light[name].geometry.boundingBox ?? (light[name].geometry.computeBoundingBox(), light[name].geometry.boundingBox), under = new THREE.Mesh(new THREE.PlaneGeometry((b.max.x - b.min.x) * 1.25, (b.max.z - b.min.z) * 1.25).rotateX(-Math.PI / 2).translate((b.min.x + b.max.x) / 2, 0.001, (b.min.z + b.max.z) / 2), shade ??= dark()); under.layers.set(NO_MIRROR); under.renderOrder = 1; const l = light[name].clone(), body = g.userData.body = new THREE.Group(); body.add(l); g.add(body, under); all.push({ name, g, body, under, light: l, fine: null, asked: false }); return g;
}
export function worn() { // her helmet as she still has it on; null: draw the old one
  if (!light.helmet) return null; const g = new THREE.Group(), m = light.helmet.clone(); m.material = m.material.clone(); m.material.color.setScalar(0.34); m.quaternion.setFromRotationMatrix(FALLEN).invert(); const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()); m.position.sub(c); g.add(m); g.userData.worn = true; g.position.set(0, 0.132, -0.012); return g;
}
const FALLEN = new THREE.Matrix4().makeRotationY(0.5).multiply(new THREE.Matrix4().makeRotationZ(-1.95)).multiply(new THREE.Matrix4().makeRotationX(0.18)); // how it was laid down in design/blender/clue.py
const mud = { value: 0 }; // the height of the ground under her bicycle
export function herBicycle(frame, ground) { // the light and the fine one of js/rider-baked.js, both with the mud of the forest on them; null: draw the old one
  if (!NEW || !MAN) return null; const g = new THREE.Group(), sets = [true, false].map(l => { const s = new THREE.Group(); newBicycle(s, frame, l); s.traverse(o => { o.frustumCulled = false; if (o.material && !o.material.userData.mud) { o.material.userData.mud = true; muddy(o.material); } }); g.add(s); return s; });
  mud.value = ground; g.rotation.order = 'YXZ'; sets[1].visible = false; all.push({ name: 'bike', g, light: sets[0], fine: sets[1], asked: true }); return g;
}
function muddy(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uGround = mud; s.vertexShader = 'uniform float uGround; varying vec4 vMud;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMud = vec4(position, (modelMatrix * vec4(position, 1.0)).y - uGround);');
    s.fragmentShader = 'varying vec4 vMud; float mudHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float mudAt(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(mudHash(i), mudHash(i + e.yxx), f.x), mix(mudHash(i + e.xyx), mudHash(i + e.yyx), f.x), f.y), mix(mix(mudHash(i + e.xxy), mudHash(i + e.yxy), f.x), mix(mudHash(i + e.xyy), mudHash(i + e.yyy), f.x), f.y), f.z); }\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat mudK = smoothstep(0.38, 0.82, mudAt(vMud.xyz * 24.0) * 0.55 + mudAt(vMud.xyz * 95.0) * 0.45 + 0.3 * smoothstep(0.75, 0.0, vMud.w) - 0.12); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.105, 0.066) * (0.7 + 0.6 * mudAt(vMud.xyz * 210.0)), mudK * 0.8);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (diffuseColor.rgb * 0.45 + 0.008) * vec3(1.0, 0.93, 0.78);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, mudK); metalnessFactor *= 1.0 - mudK;');
  }; m.customProgramCacheKey = () => 'mud';
}
const got = {}; // one shape for all of a kind
async function fetchFine(e) {
  const f = await (got[e.name] ??= fetched(e.name).catch(q => { got[e.name] = null; throw q; })); e.fine = f.clone(); e.fine.visible = false; e.body.add(e.fine);
}
async function fetched(name) {
  const n = `clue-${name}`, [f, map, normalMap, m] = await Promise.all([form(n), picture(n + '-c', true), picture(n + '-n'), picture(n + '-m')]), o = new THREE.Mesh(f.parts.all, new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: m, aoMap: m, roughness: 1 }));
  for (const t of [map, normalMap, m]) { t.anisotropy = 8; renderer.initTexture(t); await new Promise(r => setTimeout(r, 120)); } // one after the other, so that no single frame has to wait for all of them
  o.frustumCulled = false; await renderer.compileAsync(o, camera, scene); return o;
}
export function showEvidence(z, up) { // each frame. up: the telephone is held up
  for (const e of all) {
    const d = Math.abs(z - e.g.position.z); if (e.under) e.under.visible = d < 40; if (!e.asked && d < FETCH) { e.asked = true; fetchFine(e).catch(() => setTimeout(() => { e.asked = false; }, 5000)); } // no network just now: the light one does, and it is tried again
    if (e.fine) { e.fine.visible = up && d < SHOW; e.light.visible = !e.fine.visible; }
  }
}
