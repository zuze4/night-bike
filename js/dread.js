// What makes the night road frightening: thick drifting fog lit by the lamp, walls of fog that hide things, eyes among the trees,
// a pale figure that sinks back into the dark, and the rider's own breath.
import * as THREE from 'three';
import { MOBILE, MAX_SPEED, FOG, FOG_DRIFT, START_Z, GOAL_Z, rand, smooth, hill, DAY, MORNING } from './config.js';
import { scene, camera, body, U, GLOW, BEAM_GLSL, DAWN_GLOW } from './core.js';
import { BEND, BEND_GLSL, bent } from './route.js';
import { ghostShape, crouchShape, ghostCloth, NAMES, ROAD, PHONE } from './ghost.js';
import { place, nextBreath, glimpsed } from './sound.js';
import { FIGURES, CHASES, GAZES, HURDLES } from './story.js';

// ---------- config ----------
const EYES = MOBILE ? 46 : 86, FIRST_EYES = 1667, WISPS = MOBILE ? 16 : 30, WISP_PATCH = 46; // FIRST_EYES: metres ridden before any eyes are seen, km 10 of the real road
const BANK = { thick: 3.4, glow: 1.1, every: 230, some: 0.55 }; // walls of fog: how much thicker, how much brighter, one every so many metres and how dense those are (1 hides everything)

const GLIMPSE = { from: 30, time: 2, come: 0.5, go: 1.2, clear: 45, off: [-9.6, -8.4, -7.2, -6.4, 6.4, 7.2, 8.4, 9.6], view: 0.55, back: 0.7, out: 1.2 }; // she is seen from this many metres, for so many seconds and no longer, of which so many to come out of the dark and so many to sink back into it; no wall of fog stands before her for so many metres ahead of that; where she may stand, in metres from the road centre: the darkest of these is taken, but never farther out than this share of the picture; she draws back before the rider at this share of their speed, and outwards by so many metres as she fades
const GHOST = { fog: 0.05, drift: 1, sway: 0.05, glare: 0.7, reach: [36, 24] }; // she gives no light of her own: only the bicycle's lamp, the road lamps and the sky fall on her. How much of the fog lies over her (1 as over the trees), how much hair and cloth drift, how far she rocks, and how bright her eyes throw the lamp back, from this many metres to this many, where they are brightest
const NIGHT = 0.30;                        // how much of the lamp the fog gives back: 1 is a pale night, 0.2 nearly black
export const GAZE = { off: 8.2, gap: 0.2, size: 1.05, from: 52, shut: 6, // yellow eyes that throw the lamp back: metres from the road centre, half the distance between them, size with the glow, and how far off they open and close
  blink: 0.55, hide: [27, 14], trunk: 0.44 }; // blinks a second; between these distances the tree in front hides them from a rider in the lane; how thick that tree is
export const gazeTree = side => { const across = GAZE.off + 1.9 * side, ahead = 2 * GAZE.trunk / (across * (1 / GAZE.hide[1] - 1 / GAZE.hide[0])); return [side * (GAZE.off - across * ahead * (1 / GAZE.hide[1] + 1 / GAZE.hide[0]) / 2), ahead]; }; // where it stands: x, and metres in front of the eyes
const MELT = [16, 74];                     // metres: from here things take on the colour of the sky behind them, and from here they cannot be told from it

// ---------- fog ----------
// Every built-in material uses these. fogNear carries the time and fogFar the strength of the lamp.
export const MIST = BEAM_GLSL + `${DAY ? '\n  uniform vec4 uDawn; uniform vec3 uDawnCol;' : ''}
  uniform highp sampler3D uDrift;
  float mistNoise(vec3 p){ vec3 i = floor(p), f = fract(p); return texture(uDrift, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 32.0).r; }
  float mistBeam(vec3 v){ return lampBeam(normalize(v) * mat3(viewMatrix)); }
  vec3 inMist(vec3 c, vec3 fogCol, vec3 w, vec3 v, float time, float lampOn, float thin){
    time *= ${FOG_DRIFT.toFixed(3)}; float d = length(v), ${DAY ? 'n = 0.5 + 0.2 * sin(w.x * 0.21 + time * 0.3 + 1.7 * sin(w.z * 0.13)) * sin(w.z * 0.17 - time * 0.2 + w.y * 0.4); // by day the drifts are hardly seen, and this is worked out for every dot' : `n = mistNoise(vec3(w.x * 0.11 + time * 0.16, w.y * 0.22 - time * 0.03, w.z * 0.11 + time * 0.1)) * 0.65 + mistNoise(w * 0.31 + vec3(-time * 0.2, 0.0, time * 0.12)) * 0.35;`}
    n = mix(n, 0.5, smoothstep(45.0, 140.0, d)); // far away the drifts even out, so the tower melts into the sky
    float deep = uBeam.z * d * ${FOG.toFixed(4)} * thin * (0.45 + 1.1 * n) * (0.75 + ${(DAY ? DAY.low : 1.25).toFixed(2)} * exp(-max(w.y, 0.0) * 0.36));${DAY ? ` float most = ${DAY.most.toFixed(2)} * max(uBeam.z, 1.0); deep = most * (1.0 - exp(-deep / most));` : ''}
    float t = exp(-deep), y = max(dot(v, viewMatrix[1].xyz) / d, 0.0), beam = ${MORNING ? '0.0' : 'lampOn * mistBeam(v)'};
    vec3 near = fogCol * (0.75 + 0.5 * n) + ${GLOW} * beam * (1.0 - exp(-d * 0.06 * uBeam.z)) * (0.55 + 0.9 * n);
    vec3 sky = fogCol * mix(${(DAY ? DAY.back : 0.38).toFixed(2)}, 1.0, exp(-y * 2.4)) + ${GLOW} * beam; // the same as the dome in js/core.js, so far things melt into it and nothing pops up
    ${DAY ? `vec3 to = normalize(v) * mat3(viewMatrix), gold = ${DAWN_GLOW('to')}; near += gold * 0.7; sky += gold;` : ''}
    return c * t + mix(near, sky, smoothstep(${MELT[0].toFixed(1)}, ${MELT[1].toFixed(1)}, d)) * (1.0 - t)${MORNING ? '' : ' + aura(normalize(v) * mat3(viewMatrix), d)'}; }
`;
Object.assign(THREE.ShaderChunk, {
  fog_pars_vertex: THREE.ShaderChunk.fog_pars_vertex.replace(/#ifdef USE_FOG[\s\S]*$/, '') + '#ifdef USE_FOG\n varying vec3 vFogV, vFogW;\n#endif',
  fog_vertex: '#ifdef USE_FOG\n vFogV = mvPosition.xyz; vFogW = roadPos.xyz;\n#endif',
  fog_pars_fragment: '#ifdef USE_FOG\n uniform float uMisty; uniform vec3 fogColor; varying vec3 vFogV, vFogW; uniform float fogNear, fogFar;\n' + MIST + '#endif',
  fog_fragment: `#ifdef USE_FOG
    #ifdef FOG_THIN
      gl_FragColor.rgb = inMist(gl_FragColor.rgb, fogColor, vFogW, vFogV, fogNear, fogFar, 0.33);
    #elif defined(FOG_SOME)
      gl_FragColor.rgb = inMist(gl_FragColor.rgb, fogColor, vFogW, vFogV, fogNear, fogFar, uMisty);
    #else
      gl_FragColor.rgb = inMist(gl_FragColor.rgb, fogColor, vFogW, vFogV, fogNear, fogFar, 1.0);
    #endif
  #endif`,
});
export const thin = m => { m.defines = { ...m.defines, FOG_THIN: '' }; return m; }; // for lights and buildings, which show through
export const clearer = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.012, 0.014, 0.015);'); }; m.customProgramCacheKey = () => 'clearer'; return thin(m); }; // and a touch of sky on them

export const misty = (m, how, name) => { const was = m.onBeforeCompile; m.defines = { ...m.defines, FOG_SOME: '' }; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uMisty = how; }; m.customProgramCacheKey = () => 'misty' + name; return m; }; // how: { value: 1 in the full mist, 0 out of it }

// ---------- wisps of mist that cross the road, and halos round lamps ----------
const SMOKY = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const solid = { value: 0 }, eyeZ = { value: 0 }, lampOn = { value: 1 };
export const clearing = { value: 0 }; // 1 where the mist opens for a moment and lets something be seen
{
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), a = new Float32Array(WISPS * 4);
  for (let i = 0; i < WISPS; i++) a.set([rand(-1, 1), (i + Math.random()) / WISPS, Math.random(), rand(0.7, 1.4)], i * 4);
  g.setAttribute('aPlace', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = WISPS;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...SMOKY, uniforms: { ...BEND, uTime: U.uTime, uEyeZ: eyeZ, uLamp: lampOn, uOpen: clearing },
    vertexShader: BEND_GLSL + `attribute vec4 aPlace; uniform float uTime, uEyeZ; varying vec2 vUv; varying vec3 vV, vS; varying float vD, vH;
      void main(){ float z0 = uEyeZ - ${(WISP_PATCH - 1).toFixed(1)}, z = z0 + mod(aPlace.y * ${WISP_PATCH.toFixed(1)} + uTime * 0.05 - z0, ${WISP_PATCH.toFixed(1)});
        float side = (fract(aPlace.x * 0.5 + 0.5 + uTime * (0.003 + 0.004 * aPlace.z)) * 2.0 - 1.0);
        vec4 mv = viewMatrix * vec4(roadBend(vec3(side * 13.0, 0.9 + aPlace.z * 0.9, z)), 1.0);
        vH = 0.9 + aPlace.z * 0.9 + position.y * 3.4 * aPlace.w; mv.xy += position.xy * vec2(11.0, 3.4) * aPlace.w; vV = mv.xyz; vUv = uv; vS = vec3(aPlace.z * 37.0, uTime * 0.025, side * 3.0);
        vD = smoothstep(2.5, 9.0, -mv.z) * smoothstep(34.0, 9.0, -mv.z) * smoothstep(1.0, 0.7, abs(side));
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: MIST + `uniform float uLamp, uOpen; varying vec2 vUv; varying vec3 vV, vS; varying float vD, vH;
      void main(){ vec2 q = vUv * 2.0 - 1.0; float n = mistNoise(vec3(vUv * vec2(5.0, 2.0) + vS.xy, vS.z)) * 0.6 + mistNoise(vec3(vUv * vec2(12.0, 5.0) - vS.yx, vS.z + 4.0)) * 0.4;
        float a = smoothstep(1.0, 0.1, length(q)) * smoothstep(0.32, 0.85, n) * vD * smoothstep(0.0, 0.9, vH) * (1.0 - 0.85 * uOpen); // no hard edge where it meets the road
        gl_FragColor = vec4((vec3(0.0008, 0.001, 0.001) + ${GLOW} * 0.75 * uLamp * mistBeam(vV)) * a, 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.userData.rides = true;
  scene.add(m);
  m.layers.set(2);
}
export function halo(color, size) { // light caught in the fog round a lamp
  const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ ...SMOKY, uniforms: { ...BEND, uC: { value: new THREE.Color(...color) }, uOn: { value: 1 } },
    vertexShader: BEND_GLSL + 'varying vec2 vUv; varying float vD; void main(){ vec4 mv = viewMatrix * vec4(roadBend(modelMatrix[3].xyz), 1.0); vD = exp(mv.z * 0.018); mv.xy += position.xy; vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uC; uniform float uOn; varying vec2 vUv; varying float vD; void main(){ float r = length(vUv); gl_FragColor = vec4(uC * uOn * vD * (0.25 * exp(-r * 3.2) + 0.9 * exp(-r * r * 60.0)) * smoothstep(1.0, 0.6, r), 1.0); }' }));
  h.renderOrder = 6; h.frustumCulled = false;
  return h;
}

// ---------- eyes ----------
{
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), a = new Float32Array(EYES * 8), b = new Float32Array(EYES * 2);
  for (let i = 0; i < EYES; i++) {
    const z = -FIRST_EYES - (i + Math.random()) / EYES * (-GOAL_Z - 20 - FIRST_EYES), x = (Math.random() < 0.5 ? -1 : 1) * rand(8.5, 15), tall = Math.random() < 0.3, y = hill(x, z) + (tall ? rand(1.7, 2.3) : rand(0.35, 0.8)), gap = tall ? 0.075 : 0.045, seed = Math.random();
    for (const s of [0, 1]) { a.set([x + (s * 2 - 1) * gap, y, z, seed], (i * 2 + s) * 4); b[i * 2 + s] = tall ? 1.25 : 0.9; }
  }
  g.setAttribute('aEye', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aBig', new THREE.InstancedBufferAttribute(b, 1));
  g.instanceCount = EYES * 2;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...SMOKY, uniforms: { ...BEND, uTime: U.uTime, uLamp: lampOn },
    vertexShader: BEND_GLSL + `attribute vec4 aEye; attribute float aBig; uniform float uTime, uLamp; varying vec2 vUv; varying float vA;
      void main(){ vec4 mv = viewMatrix * vec4(roadBend(aEye.xyz), 1.0); float d = -mv.z, c = fract(uTime * (0.10 + 0.07 * aEye.w) + aEye.w * 9.0), lid = smoothstep(0.0, 0.02, c) * smoothstep(0.86, 0.83, c);
        vA = lid * smoothstep(9.0, 15.0, d) * exp(-max(0.0, d - 15.0) * 0.05) * uLamp;
        mv.xy += position.xy * vec2(0.10, 0.10 * max(lid, 0.05)) * aBig; vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying vec2 vUv; varying float vA; void main(){ float r = length(vUv); gl_FragColor = vec4(vec3(2.2, 1.65, 0.75) * vA * (exp(-r * r * 9.0) * 2.0 + 0.10 * exp(-r * 2.0)) * smoothstep(1.0, 0.7, r), 1.0); }' }));
  m.frustumCulled = false; m.renderOrder = 4; m.userData.dark = true; // not there by day
  scene.add(m);
}

// ---------- yellow eyes: of what, nobody can say; behind a tree (planted in js/night.js), blinking; trunks and leaves can hide them ----------
{
  const n = GAZES.length * 2, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), a = new Float32Array(n * 4);
  GAZES.forEach(([at, side, high], i) => { const x = side * GAZE.off; for (const s of [0, 1]) a.set([x, hill(x, -at) + high, -at, s * 2 - 1], (i * 2 + s) * 4); });
  g.setAttribute('aEye', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...SMOKY, uniforms: { ...BEND, uTime: U.uTime },
    vertexShader: BEND_GLSL + `attribute vec4 aEye; uniform float uTime; varying vec2 vUv; varying float vA, vLid;
      void main(){ vec4 mv = viewMatrix * vec4(roadBend(aEye.xyz), 1.0); float d = -mv.z, c = fract(uTime * ${GAZE.blink.toFixed(2)} + 0.2 * sin(uTime * 0.9) + aEye.z * 0.37);
        vLid = smoothstep(${GAZE.from.toFixed(1)}, ${(GAZE.from - 9).toFixed(1)}, d) * smoothstep(${GAZE.shut.toFixed(1)}, ${(GAZE.shut + 2.5).toFixed(1)}, d) * (1.0 - smoothstep(0.82, 0.88, c) * smoothstep(1.0, 0.92, c));
        vA = exp(-max(0.0, d - 10.0) * 0.035);
        float far = clamp(d / 24.0, 1.0, 1.7); mv.x += aEye.w * ${GAZE.gap.toFixed(3)} * far; mv.xy += position.xy * ${GAZE.size.toFixed(2)} * far; // a little larger far off, or they would be two dots
        vUv = uv * 2.0 - 1.0; vUv.x *= aEye.w; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying float vA, vLid; void main(){ vec2 p = vUv * 4.0; p.y -= p.x * 0.1; float r = length(vUv); // slanted a little towards the nose
      float open = (0.62 - 0.55 * p.x * p.x) * vLid, eye = smoothstep(0.0, 0.16, open - abs(p.y)) * step(abs(p.x), 1.06), iris = exp(-dot(p, p) * 2.2), slit = smoothstep(0.05, 0.13, abs(p.x) + 0.12 * abs(p.y));
      gl_FragColor = vec4((vec3(3.6, 2.35, 0.42) * eye * (0.25 + 1.6 * iris * slit) + vec3(0.10, 0.064, 0.012) * exp(-r * 3.4) * vLid) * vA * smoothstep(1.0, 0.7, r), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.userData.dark = true; // not there by day
  scene.add(m);
}

// ---------- the ghost: four looks of the same woman (js/ghost.js), one of them each time ----------
export const looks = NAMES.map((_, i) => ghostShape(i, MOBILE ? PHONE : ROAD)), cloth = ghostCloth();
const opened = { value: 0 }, drift = s => { // hair and cloth drift as if under water; the feet are lost in the mist
  s.uniforms.uTime = U.uTime;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLoose; uniform float uTime; varying float vUp;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>\nvUp = position.y; transformed += aLoose * ${GHOST.drift.toFixed(2)} * vec3(0.045 * sin(uTime * 0.8 + position.y * 4.0 + position.x * 7.0), 0.02 * sin(uTime * 0.6 + position.x * 6.0), 0.04 * cos(uTime * 0.7 + position.y * 3.0));`);
};
const ghostMat = thin(new THREE.MeshStandardMaterial({ vertexColors: true, map: cloth, alphaTest: 0.5, side: THREE.DoubleSide, forceSinglePass: true, transparent: true, roughness: 0.9 }));
ghostMat.onBeforeCompile = s => {
  drift(s); s.uniforms.uSolid = solid;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uSolid;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.45, 0.92, smoothstep(0.006, 0.05, vColor.g)); // wet hair') // the hair shines a little
    .replace('#include <fog_fragment>', `gl_FragColor.rgb = inMist(gl_FragColor.rgb, fogColor, vFogW, vFogV, fogNear, fogFar, ${GHOST.fog.toFixed(3)});`)
    .replace('#include <opaque_fragment>', 'diffuseColor.a = uSolid * mix(0.2, 1.0, smoothstep(0.0, 0.5, vUp));\n#include <opaque_fragment>');
};
const firstMat = new THREE.MeshBasicMaterial({ map: cloth, alphaTest: 0.5, side: THREE.DoubleSide, forceSinglePass: true, transparent: true, colorWrite: false }); firstMat.onBeforeCompile = drift; // depth first, so nothing inside shows through
const ghosts = looks.map(({ geometry, eyes, glow }) => {
  const m = new THREE.Mesh(geometry, ghostMat), first = new THREE.Mesh(geometry, firstMat), g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  g.setAttribute('aEye', new THREE.InstancedBufferAttribute(new Float32Array(eyes.flatMap(e => [e.x, e.y, e.z])), 3)); g.instanceCount = 2;
  const e = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...SMOKY, uniforms: { ...BEND, uTime: U.uTime, uOpen: opened },
    vertexShader: BEND_GLSL + `attribute vec3 aEye; varying vec2 vUv; varying float vA; void main(){ vec4 mv = viewMatrix * vec4(roadBend((modelMatrix * vec4(aEye, 1.0)).xyz), 1.0); float d = -mv.z, far = clamp(d / 10.0, 1.0, 2.2);
      mv.z += 0.03; mv.x += sign(position.z + float(gl_InstanceID) - 0.5) * 0.03 * (far - 1.0); mv.xy += position.xy * 0.24 * far; vA = exp(-max(0.0, d - 8.0) * 0.03); vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uOpen, uTime; varying vec2 vUv; varying float vA; void main(){ float r = length(vUv), k = length(vUv * vec2(6.5, 6.5 / max(uOpen, 0.05)));
      gl_FragColor = vec4((vec3(2.8, 0.1, 0.03) * exp(-k * k) + vec3(0.07, 0.002, 0.001) * exp(-r * 4.2) * (0.9 + 0.1 * sin(uTime * 1.3))) * uOpen * vA * ${glow.toFixed(2)} * smoothstep(1.0, 0.6, r), 1.0); }` }));
  first.renderOrder = 2; m.renderOrder = 3; e.renderOrder = 4; m.add(first, e); m.visible = m.frustumCulled = first.frustumCulled = e.frustumCulled = false; scene.add(m);
  return m;
});
// the one that sits among the hares at km 22 (js/rabbit.js moves it); it shares the clearness with the others, which are never there at the same time
export const crouch = (() => { const { geometry, eyes } = crouchShape(MOBILE ? PHONE : ROAD), m = new THREE.Mesh(geometry, ghostMat), first = new THREE.Mesh(geometry, firstMat); first.renderOrder = 2; m.renderOrder = 3; m.add(first); m.visible = m.frustumCulled = first.frustumCulled = false; scene.add(m); return { mesh: m, eyes, clear: solid }; })();
const spot = new THREE.Vector3();
function darkest(z) { // the place farthest from where the lamp points that can still be seen on this screen
  const b = BEND.uBeam.value, lamp = Math.atan2(b.x, -b.y), view = camera.getWorldDirection(spot), ahead = Math.atan2(view.x, -view.z), most = GLIMPSE.view * Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect); let best = GLIMPSE.off[3], far = -1;
  for (const x of GLIMPSE.off) { bent(x, 0, z, spot); const a = Math.atan2(spot.x - camera.position.x, camera.position.z - spot.z); if (Math.abs(a - ahead) < most && Math.abs(a - lamp) > far) { far = Math.abs(a - lamp); best = x; } }
  return best;
}
const bag = []; let look = Math.floor(Math.random() * ghosts.length), figure = ghosts[look];
const change = () => { // all four come before one comes again, and never the same twice running
  figure.visible = false;
  if (!bag.length) { bag.push(...ghosts.keys()); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[bag.length - 1] === look) bag.reverse(); }
  look = bag.pop(); figure = ghosts[look];
};
change();
export const seen = { get look() { return look; }, set look(i) { figure.visible = false; look = i; figure = ghosts[i]; }, get at() { return next; }, get figure() { return figure; }, get time() { return glimpse; }, set time(v) { glimpse = v; } }; // for trying things out
let next = 0;
while (next < FIGURES.length && FIGURES[next][0] < -START_Z + 20) next++;

// ---------- breath ----------
const puff = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.ShaderMaterial({ ...SMOKY, depthTest: false, uniforms: { uAge: { value: 2 }, uTime: U.uTime },
  vertexShader: 'uniform float uAge; varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; vec3 p = position * (0.35 + uAge * 0.95); p.y += uAge * 0.05; p.z -= uAge * 0.12; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
  fragmentShader: MIST + 'uniform float uAge, uTime; varying vec2 vUv; void main(){ float n = mistNoise(vec3(vUv * 2.6, uTime * 0.7)) * 0.6 + mistNoise(vec3(vUv * 6.0, uTime + 7.0)) * 0.4; float a = smoothstep(1.0, 0.0, length(vUv)) * smoothstep(0.25, 0.8, n) * smoothstep(0.0, 0.2, uAge) * smoothstep(1.6, 0.4, uAge); gl_FragColor = vec4(vec3(0.075, 0.083, 0.088) * a, 1.0); }' }));
puff.position.set(0, -0.33, -0.85); puff.layers.set(1); puff.renderOrder = 9; puff.frustumCulled = false;
body.add(puff);

// ---------- each frame ----------
export const mood = { fear: 0, lamp: 1, glow: 1, bank: 0 }; // bank: 0 clear, 1 inside a wall of fog
let nextChase = 0;
while (nextChase < CHASES.length && CHASES[nextChase][0] < -START_Z) nextChase++;
let glimpse = 0, retreat = 0, stand = 0, breathIn = 1, puffIn = 0;
export function updateDread(dt, t, z, speed, tired = 0) {
  // the lamp never goes out; walls of fog drift over the road instead
  mood.lamp = DAY ? 0 : 1 - 0.02 * Math.sin(t * 2.3) * Math.sin(t * 1.1);
  const part = ((START_Z - z) / BANK.every + 0.6) % 1;
  let wall = BANK.some * smooth(0, 0.12, part) * (1 - smooth(0.2, 0.34, part)) * smooth(GOAL_Z + 60, GOAL_Z + 160, z);
  wall *= (1 - clearing.value) * (DAY ? DAY.walls : 1);
  if (!DAY) for (const [at] of HURDLES) if (z + at > -2 && z + at < 60) wall = 0; // what must be got round is never behind a wall of fog
  // the figure
  let near = 0;
  if (next < FIGURES.length) {
    const [at, clear] = FIGURES[next], d = z + at;
    if (d < GLIMPSE.from + GLIMPSE.clear && glimpse <= 0) wall = 0;
    if (d < GLIMPSE.from) { if (glimpse === 0) stand = darkest(-at); glimpse += dt; }
    figure.visible = glimpse > 0;
    if (figure.visible) {
      const gone = smooth(GLIMPSE.time - GLIMPSE.go, GLIMPSE.time, glimpse), off = stand + Math.sign(stand) * GLIMPSE.out * gone, fz = -at - (retreat += GLIMPSE.back * speed * dt);
      figure.position.set(off, hill(off, fz) + looks[look].up + (looks[look].up ? 0.06 : 0.02) * Math.sin(t * 0.9), fz);
      figure.rotation.set(0, Math.atan2(camera.position.x - figure.position.x, camera.position.z - fz), GHOST.sway * Math.sin(t * 0.6));
      const there = smooth(0, GLIMPSE.come, glimpse) * (1 - gone);
      near = 0.13 * there; solid.value = clear * there; opened.value = GHOST.glare * mood.lamp * smooth(GHOST.reach[0], GHOST.reach[1], z - fz) * there * clear / 0.4 * smooth(0.2, 0.7, glimpse);
      wall = 0;
    }
    if (glimpse > GLIMPSE.time) { change(); glimpse = retreat = 0; next++; glimpsed(); }
  } else figure.visible = false;
  mood.bank += (wall - mood.bank) * Math.min(1, dt * (wall > mood.bank ? 4 : 0.7));
  BEND.uBeam.value.z = 1 + BANK.thick * mood.bank;
  if (nextChase < CHASES.length && -z >= CHASES[nextChase][0]) { const [, length, side] = CHASES[nextChase++]; place.chase.left = place.chase.length = length; place.chase.side = side; place.chase.near = 0; }
  mood.fear = Math.max(near * 0.9, place.chase.left > 0 ? 0.2 + 0.45 * place.chase.near : 0, place.radio.sound === 'laugh' ? 0.5 * place.radio.near : 0, mood.fear - dt * 0.07);
  place.fear = mood.fear;
  // breathing: heavy at rest, short and quick when afraid; the cloud leaves the mouth as the air comes out
  const pace = Math.max(mood.fear, 0.45 * speed / MAX_SPEED, 0.85 * tired);
  if ((breathIn -= dt) < 0) { const b = nextBreath(mood.fear, Math.max(speed / MAX_SPEED, 1.5 * tired), tired); breathIn = b.len + rand(0.75, 1.25) * (1.1 * (1 - pace) ** 1.6 + 1.6 * b.rest); puffIn = b.out; }
  if (puffIn > 0 && (puffIn -= dt) <= 0) puff.material.uniforms.uAge.value = 0;
  puff.material.uniforms.uAge.value += dt;
  puff.visible = puff.material.uniforms.uAge.value < 1.6;
  scene.fog.near = t % 5000;
  lampOn.value = mood.lamp * (1 + BANK.glow * mood.bank);
  mood.glow = (NIGHT - 0.05 * smooth(GOAL_Z + 70, GOAL_Z, z)) * (1 + BANK.glow * mood.bank); // less haze where there is a view
  scene.fog.far = U.uMist.value = mood.lamp * mood.glow;
  eyeZ.value = z;
}
