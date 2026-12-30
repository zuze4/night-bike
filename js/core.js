// Renderer, sky, light, particles and grass.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BEND, BEND_GLSL, END_HEADING } from './route.js';
import { DAY, QUALITY, PACE, BLOOM, EXPOSURE, SKY_KEYS, HOME_SKY, HAZE, BACK, HOMING, MOON, FIELD, FIELD_AHEAD, ROAD_HALF, GRASS_N, SEEN, DUST_N, GLSL, rand, smooth, view } from './config.js';

// ---------- renderer / scene ----------
export const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setSize(view.wide, view.high);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = EXPOSURE;
document.body.prepend(renderer.domElement);

export const scene = new THREE.Scene();
scene.fog = new THREE.Fog(SKY_KEYS[0].horizon, 0, 1); // drawn by js/dread.js, which gives near and far another meaning
export const camera = new THREE.PerspectiveCamera(70, view.wide / view.high, 0.1, 2000);
scene.add(camera); camera.userData.rides = true; // stays with the rider when the road is turned round (js/home.js)
export const body = new THREE.Group(); // the rider's shoulders: carries the bicycle, and stays facing the road when the head turns
camera.add(body);

// How a picture is made: the scene into `soft`, with smoothed edges; the bicycle over it (js/night.js), into `soft` again; its glow; and one last pass that puts them together on the screen.
// Smoothing edges is the dearest of all, so nothing else is drawn with it.
export const soft = new THREE.WebGLRenderTarget(view.wide, view.high, { type: THREE.HalfFloatType, samples: 2 });
export const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false })); // its own pictures are never drawn to
export const shot = { map: soft.texture };  // where the picture is just now
class ScenePass extends Pass {
  constructor() { super(); this.needsSwap = false; }
  setSize(w, h) { soft.setSize(w, h); }
  render(r) { const auto = r.autoClear; r.autoClear = false; r.setRenderTarget(soft); r.clear(); r.render(scene, camera); r.autoClear = auto; shot.map = soft.texture; }
}
class Glow extends UnrealBloomPass { // the same as in three.js, but the glow is kept apart, for the last pass to add
  constructor(...a) { super(...a); this.needsSwap = false; }
  render(r) {
    const auto = r.autoClear, q = this.fsQuad, draw = (material, target) => { q.material = material; r.setRenderTarget(target); q.render(r); }; r.autoClear = false;
    this.highPassUniforms.tDiffuse.value = shot.map; this.highPassUniforms.luminosityThreshold.value = this.threshold; draw(this.materialHighPassFilter, this.renderTargetBright);
    let from = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) { const m = this.separableBlurMaterials[i], u = m.uniforms; u.colorTexture.value = from.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; draw(m, this.renderTargetsHorizontal[i]); u.colorTexture.value = this.renderTargetsHorizontal[i].texture; u.direction.value = UnrealBloomPass.BlurDirectionY; draw(m, from = this.renderTargetsVertical[i]); }
    const u = this.compositeMaterial.uniforms; u.bloomStrength.value = this.strength; u.bloomRadius.value = this.radius; u.bloomTintColors.value = this.bloomTintColors; draw(this.compositeMaterial, this.renderTargetsHorizontal[0]); r.autoClear = auto;
  }
}
export const bloom = new Glow(new THREE.Vector2(view.wide, view.high), BLOOM.strength, BLOOM.radius, BLOOM.threshold);
const finish = new THREE.ShaderMaterial({ // picture and glow, as bright as a film would show them; and brings out edges that are there, but leaves the grain of the fog alone
  uniforms: { tDiffuse: { value: null }, tGlow: { value: null }, uDot: { value: new THREE.Vector2() }, uHow: { value: 0 } }, defines: {}, depthTest: false, depthWrite: false, toneMapped: true,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse, tGlow; uniform vec2 uDot; uniform float uHow; varying vec2 vUv;
    vec3 shown(vec2 at, vec3 glow){ return sRGBTransferOETF(vec4(ACESFilmicToneMapping(texture2D(tDiffuse, at).rgb + glow), 1.0)).rgb; }
    void main(){ vec3 glow = texture2D(tGlow, vUv).rgb, c = shown(vUv, glow);
      #ifdef SHARP
        vec3 a = shown(vUv + vec2(uDot.x, 0.0), glow), b = shown(vUv - vec2(uDot.x, 0.0), glow), d = shown(vUv + vec2(0.0, uDot.y), glow), e = shown(vUv - vec2(0.0, uDot.y), glow);
        vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e))); float edge = dot(hi - lo, vec3(0.333));
        vec3 room = (hi - lo) * 0.25; c = clamp(c + (c * 4.0 - a - b - d - e) * 0.42 * uHow * smoothstep(0.02, 0.08, edge), max(lo - room, 0.0), hi + room); // no bright rims
      #endif
      gl_FragColor = vec4(c, 1.0); }`,
});
class LastPass extends Pass {
  constructor() { super(); this.needsSwap = false; this.quad = new FullScreenQuad(finish); }
  render(r) { finish.uniforms.tDiffuse.value = shot.map; finish.uniforms.tGlow.value = bloom.renderTargetsHorizontal[0].texture; r.setRenderTarget(null); this.quad.render(r); }
}
for (const p of [new ScenePass(), bloom, new LastPass()]) composer.addPass(p);

// ---------- picture quality ----------
export const quality = { name: 'standard', ratio: 1, share: 1, ...QUALITY.standard };
export function setQuality(name) {
  Object.assign(quality, QUALITY[name] ?? QUALITY.standard, { name: QUALITY[name] ? name : 'standard', share: 1, eased: false }); seen = took = worst = next = calm = rose = tried = 0; back = null; top = 1; raised = held = 0; patience = 6; settled = false;
  finish.uniforms.uHow.value = quality.sharpen; if (quality.sharpen > 0) finish.defines.SHARP = ''; else delete finish.defines.SHARP; finish.needsUpdate = true;
  soft.samples = quality.samples; soft.dispose();
  shownAt = 1e9; // the grass is sorted out anew
  resizeView();
}
const KEEN = 1500; let keen = false;      // dots along the longer side while a picture of a clue is taken
export function keenly(on) { if (keen !== on) { keen = on; resizeView(); } } // for that one picture, whatever the computer can do
const closeUp = { on: false };
export function lookClose(on) { // in the films, before the officer and through the telephone everything is shown at its best again, however slow the computer
  if (on === closeUp.on) return; closeUp.on = on; if (!quality.eased) return;
  soft.samples = on ? quality.samples : 0; soft.dispose(); quality.calm = !on || QUALITY[quality.name].calm; seen = took = worst = next = 0;
}
let shownAt = 1e9, seen = 0, took = 0, tried = 0, was = 1, settled = false, worst = 0, next = 0, calm = 0, rose = 0, top = 1, raised = 0, held = 0, patience = 6, back = null; // tried: seconds a frame took before the last cut, was: the share before it
export function keepPace(dt) { // call every frame with the real time since the last: a slow computer gets fewer dots, not fewer frames, and gets them back when it has time again. A cut that does not help is taken back, as it would only blur. Answers true when this quality can do no more and is still slow
  if (dt > 0.4) { seen = took = worst = next = 0; return false; } // the page was hidden
  if (seen++ > 4) { took += dt; if (dt > worst) { next = worst; worst = dt; } else if (dt > next) next = dt; } // the first frames after a change do not count
  if (seen < PACE.watch) return false;
  const each = (took - worst - next) / (seen - 7); seen = took = worst = next = 0; // nor do the two slowest: a single hitch is no reason
  if (each < PACE.good) {
    tried = 0; if (quality.share >= top) return false;
    if (++calm >= PACE.calm && raised < PACE.raises) { raised++; calm = 0; rose = quality.share; quality.share = Math.min(top, rose * PACE.back); resizeView(); }
    return false;
  }
  calm = 0;
  if (!quality.eased && !closeUp.on && quality.share <= PACE.least + 0.06) { quality.eased = quality.calm = true; soft.samples = 0; soft.dispose(); tried = rose = 0; back = null; return false; } // before anything is felt: edges are no longer smoothed and the wet road shows every second picture
  if (each < PACE.slow) { tried = rose = 0; return false; }
  if (rose) { top = quality.share = rose; rose = 0; resizeView(); return false; } // that was too much; not again
  if (back) { const [cut, before] = back; back = null; if (each > before * 1.12) { quality.share = cut; resizeView(); } return each > PACE.poor; } // the cut had helped after all: a screen shows only whole steps of time, which hid it
  if (settled) { if (++held >= patience) { settled = false; held = 0; patience *= 2; } return each > PACE.poor; } // something else may have kept the computer busy: tried again later, and ever more rarely
  if (tried && each > tried * 0.97) { back = [quality.share, each]; quality.share = was; settled = true; tried = 0; resizeView(); return each > PACE.poor; }
  if (quality.share <= PACE.least) return each > PACE.poor;
  tried = each; was = quality.share;
  quality.share = Math.max(PACE.least, quality.share * Math.max(0.7, Math.sqrt(PACE.aim / each)));
  resizeView(); return false;
}

export const dummy = new THREE.Object3D();

// uniforms shared by every custom shader
export const U = {
  uTime: { value: 0 },
  uOrigin: { value: new THREE.Vector2() },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: new THREE.Color() },
  uTop: { value: new THREE.Color() },
  uHorizon: { value: new THREE.Color() },
  uGlow: { value: 0 },
  uMist: { value: 1 },                     // how strongly the lamp lights the fog
  uPointScale: { value: 1 },
};

// ---------- the bicycle's lamp in the fog ----------
// The only light on the road. Fog glows inside this cone and is black outside it, wherever the rider looks.
const BEAM = { side: 11, up: 9, spill: 0.07 }; // how fast the lit fog fades to the sides, and up and down; larger is narrower. spill: the little that strays to the sides
const AURA = 'vec3(0.105, 0.063, 0.027)';  // the ball of lit fog round a standing lamp
export const GLOW = 'vec3(0.285, 0.325, 0.330)'; // fog lit by the lamp
export const BEAM_GLSL = `
  uniform vec3 uBeam; uniform vec4 uBulb;
  float lampBeam(vec3 n){ float a = dot(n.xz, uBeam.xy), s = n.x * uBeam.y - n.z * uBeam.x; return exp(-s * s * ${BEAM.side.toFixed(1)} - n.y * n.y * ${BEAM.up.toFixed(1)}) * smoothstep(0.0, 0.5, a) + ${BEAM.spill.toFixed(3)} * smoothstep(-0.7, 0.8, a) * exp(-abs(n.y) * 2.2); }
  vec3 aura(vec3 n, float d){ // light from the lamp gathered by the fog along the line of sight, as far as d metres
    vec3 l = uBulb.xyz - cameraPosition; float b = dot(l, n), h = sqrt(max(dot(l, l) - b * b, 0.0)) + 0.3;
    return ${AURA} * uBulb.w * (atan((d - b) / h) + atan(b / h)) / h * exp(-h * 0.10 - length(l) * 0.022); }
`;

export const DAWN_GLOW = n => `uDawnCol * uDawn.w * (0.42 * pow(max(dot(${n}, uDawn.xyz), 0.0), 4.0) + 0.5 * pow(max(dot(${n}, uDawn.xyz), 0.0), 24.0))`; // mist lit from behind by the low sun
// ---------- sky (follows the camera) ----------
export const backdrop = new THREE.Group();
scene.add(backdrop); backdrop.userData.rides = true;
const dome = new THREE.Mesh(
  new THREE.SphereGeometry(1700, 32, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...U, uBeam: BEND.uBeam, uBulb: BEND.uBulb, uDawn: BEND.uDawn, uDawnCol: BEND.uDawnCol },
    vertexShader: `varying vec3 vP;
      void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: BEAM_GLSL + `uniform vec3 uTop, uHorizon, uSunCol, uSunDir; uniform float uMist; uniform vec4 uDawn; uniform vec3 uDawnCol; varying vec3 vP; // nothing but fog, with the moon somewhere behind it; js/dread.js repeats the lit part
      void main(){ vec3 d = normalize(vP); float s = max(dot(d, uSunDir), 0.0), low = exp(-max(d.y, 0.0) * 2.4);
        gl_FragColor = vec4(mix(uTop, uHorizon, low) + uSunCol * (pow(s, 26.0) * 0.30 + pow(s, 420.0) * 0.9) + ${GLOW} * uMist * lampBeam(d) + aura(d, 1000.0) + ${DAWN_GLOW('d')}, 1.0); }`,
  })
);
dome.renderOrder = 1; // drawn after everything solid, so that no time goes into fog that is hidden
backdrop.add(dome);
// ---------- lights ----------
export const hemi = new THREE.HemisphereLight();
export const sun = new THREE.DirectionalLight();
scene.add(hemi, sun, sun.target); for (const o of [hemi, sun, sun.target]) o.userData.rides = true;

// ---------- things that repeat along the road: only those near enough to be seen are drawn, the nearest first, so that they hide the rest from the graphics chip ----------
const strips = [];
// place: the geometry's instanced attribute whose y is the share of `patch` metres where each stands (shift: metres to add); also: a second attribute kept in step; ahead: metres; thins: follows the picture quality
export function strip(geo, place, also, patch, shift, ahead, thins = false) {
  const n = place.count, order = Array.from({ length: n }, (_, i) => i).sort((a, b) => place.getY(a) - place.getY(b));
  const sorted = a => { const k = a.itemSize, out = new Float32Array(n * k); order.forEach((from, i) => { for (let j = 0; j < k; j++) out[i * k + j] = a.array[from * k + j]; }); return { a, k, all: out, range: { start: 0, count: 0 } }; };
  const parts = (also ? [place, also] : [place]).map(sorted), all = parts[0].all, along = new Float32Array(n), rank = new Float32Array(n);
  for (let i = 0; i < n; i++) { along[i] = ((all[i * 4 + 1] * patch + shift) % patch + patch) % patch; rank[i] = (i * 0.618034) % 1; }
  let first = 0; for (let i = 1; i < n; i++) if (along[i] < along[i - 1]) first = i; // where the shifted order begins
  for (const p of parts) p.a.setUsage(THREE.DynamicDrawUsage);
  strips.push({ geo, parts, along, rank, first, n, patch, thins, far: Math.min(ahead, patch - SEEN.behind) + SEEN.step });
}
export function showNear(z) { // z of the rider; call every frame
  if (Math.abs(z - shownAt) < SEEN.step) return;
  shownAt = z;
  for (const s of strips) {
    const m = (((z + SEEN.behind) % s.patch) + s.patch) % s.patch, limit = s.far + SEEN.behind;
    let from = s.n - 1; while (from >= 0 && s.along[(s.first + from) % s.n] > m) from--;
    let put = 0;
    for (let c = 0; c < s.n; c++) { // from just behind the rider and on into the dark
      const i = (((from - c) % s.n) + s.n + s.first) % s.n; let d = m - s.along[i]; if (d < 0) d += s.patch;
      if (d > limit) break;
      if (s.thins && s.rank[i] > quality.grass) continue;
      for (const p of s.parts) for (let j = 0; j < p.k; j++) p.a.array[put * p.k + j] = p.all[i * p.k + j];
      put++;
    }
    s.geo.instanceCount = put;
    for (const p of s.parts) if (put) { p.range.count = put * p.k; p.a.updateRanges.length = 0; p.a.updateRanges.push(p.range); p.a.needsUpdate = true; }
  }
}
// ---------- grass: a strip of instances that moves along with the rider ----------
// opts.cover: GLSL for how much grows at `root` (0..1); opts.lift: GLSL ground height there
function addField(base, count, opts) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(base.pos, 3));
  g.setAttribute('aHead', new THREE.Float32BufferAttribute(base.head, 1));
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  let some = 0; for (let i = 0; i < count; i++) if (Math.abs(seed[i * 4] - 0.5) * 32 > ROAD_HALF + 0.2) { seed.copyWithin(some * 4, i * 4, i * 4 + 4); some++; } // none on the road
  const sown = new THREE.InstancedBufferAttribute(seed.slice(0, some * 4), 4); g.setAttribute('aSeed', sown);
  strip(g, sown, null, FIELD, -FIELD / 2, SEEN.grass, true);
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.uTime, uOrigin: U.uOrigin, uSunCol: U.uSunCol, uGlow: U.uGlow, uBack: BACK }, opts.uniforms);
    s.vertexShader = `uniform float uTime; uniform vec2 uOrigin; attribute vec4 aSeed; attribute float aHead;
      varying vec3 vTint; varying float vTip; varying float vSide;\n` + (opts.head || '') + GLSL + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', `
        const float S = ${FIELD.toFixed(1)};
        vec2 off = vec2(0.0, mod(aSeed.y * S - uOrigin.y, S) - 0.5 * S);
        vec2 root = vec2((aSeed.x - 0.5) * 32.0, off.y + uOrigin.y); // a strip along the road
        vec2 here = onMap(root); float size = (${opts.cover}) * (1.0 - smoothstep(0.36 * S, 0.5 * S, abs(off.y))) * smoothstep(${(FIELD_AHEAD - SEEN.grass).toFixed(1)}, ${(FIELD_AHEAD - SEEN.grass + 6).toFixed(1)}, off.y);
        float patchy = gnoise(root * 0.11);
        size *= (0.6 + 0.85 * aSeed.w * aSeed.w) * smoothstep(0.12, 0.42, gnoise(root * 0.6 + 3.0));
        float tall = 0.45 + 0.6 * patchy;
        float an = aSeed.z * 6.2832, ca = cos(an), sa = sin(an), h = position.y;
        vec3 transformed = vec3(ca * position.x + sa * position.z, h * tall, ca * position.z - sa * position.x) * size;
        float gust = gnoise(root * 0.07 + uTime * vec2(-0.55, 0.3));
        float bend = (gust * 0.55 + 0.07 * sin(uTime * 4.0 + aSeed.z * 30.0)) * h * h * size * tall;
        transformed.x += bend; transformed.z += bend * 0.45; transformed.y -= bend * 0.3;
        transformed += vec3(root.x, ${opts.lift} - 0.04, root.y);
        vTip = h;
        vSide = aHead; float dry = smoothstep(0.55, 1.0, fract(aSeed.w * 7.3 + aSeed.z * 3.1));
          vTint = mix(vec3(0.050, 0.085, 0.020), vec3(0.105, 0.135, 0.034), aSeed.z) * (0.35 + 0.95 * smoothstep(0.0, 0.6, h));
          vTint = mix(vTint, vec3(0.21, 0.155, 0.075) * (0.5 + 0.5 * h), max(dry * 0.85, 0.55 * smoothstep(0.75, 1.0, h)));`);
    s.fragmentShader = 'varying vec3 vTint; varying float vTip; varying float vSide; uniform vec3 uSunCol; uniform float uGlow;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vTint * (0.8 + 0.55 * smoothstep(0.22, 0.0, abs(vSide)) - 0.25 * smoothstep(0.7, 1.0, abs(vSide)));')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal * 0.45 + vec3(vSide * 0.7, 0.0, 0.8));') // the blades face the lamp
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vTint * uSunCol * vTip * vTip * (0.12 + 0.55 * uGlow);'); // sun through the blades
  };
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false; m.userData.rides = true;
  scene.add(m);
  return m;
}
export function addGrass(opts) { // thin blades that arch over; head carries -1 to 1 across the blade
  const pos = [], head = [];
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + 0.3, c = Math.cos(a), s = Math.sin(a), r = 0.02 + 0.05 * (i % 3), H = 0.45 + 0.55 * ((i * 5 % 8) / 7), w = 0.0065 + 0.004 * (i % 3), lean = 0.12 + 0.3 * ((i * 3 % 8) / 7), tw = a + 1.1 + 0.8 * Math.sin(i * 9);
    const at = (side, y) => { const k = w * (1 - y * y) * side, out = r + lean * y * y; return [c * out + Math.cos(tw) * k, (y - 0.32 * lean * y * y * y) * H, s * out + Math.sin(tw) * k]; };
    const ys = DAY ? [0, 0.52, 1] : [0, 0.38, 0.74, 1], last = ys.length - 2;
    for (let j = 0; j <= last; j++) {
      pos.push(...at(-1, ys[j]), ...at(1, ys[j]), ...at(-1, ys[j + 1])); head.push(-1, 1, -1);
      if (j < last) { pos.push(...at(1, ys[j]), ...at(1, ys[j + 1]), ...at(-1, ys[j + 1])); head.push(1, 1, -1); }
    }
  }
  return addField({ pos, head }, GRASS_N, opts);
}
// ---------- soft particles (smoke and wheel spray) ----------
export function makeParticles(n, color) {
  const g = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  const data = new THREE.BufferAttribute(new Float32Array(n * 2), 2); // size, alpha
  g.setAttribute('position', pos);
  g.setAttribute('aData', data);
  const uColor = { value: new THREE.Color(color) };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ...BEND, uColor, uPointScale: U.uPointScale },
    vertexShader: BEND_GLSL + `attribute vec2 aData; uniform float uPointScale; varying float vA;
      void main(){ vec4 mv = viewMatrix * vec4(roadBend(position), 1.0); gl_Position = projectionMatrix * mv;
        vA = aData.y * smoothstep(0.8, 2.6, -mv.z);
        gl_PointSize = aData.x * uPointScale * projectionMatrix[1][1] / max(0.1, -mv.z); }`,
    fragmentShader: `uniform vec3 uColor; varying float vA;
      void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = 1.0 - smoothstep(0.1, 1.0, r);
        gl_FragColor = vec4(uColor * (1.08 - 0.25 * gl_PointCoord.y), a * vA); }`,
  }));
  pts.frustumCulled = false; pts.userData.rides = true;
  scene.add(pts);
  return { pos, data, color: uColor.value };
}

const dust = makeParticles(DUST_N, 0xffffff);
const DUST_COLOR = new THREE.Color(0x39424e); // spray from the wet road
const motes = Array.from({ length: DUST_N }, () => ({ age: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
let dustNext = 0, dustDebt = 0;
// (x, z) is the front wheel, (dx, dz) the direction of travel
export function updateDust(dt, x, z, dx, dz, speed, power) {
  dustDebt = Math.min(4, dustDebt + power * 28 * dt);
  while (dustDebt >= 1) { // kicked out sideways by the front wheel and carried along for a moment
    dustDebt -= 1;
    const m = motes[dustNext], side = dustNext % 2 ? 1 : -1;
    dustNext = (dustNext + 1) % DUST_N;
    m.age = 0; m.life = rand(0.7, 1.4);
    const out = side * rand(0.05, 0.25), kick = side * rand(0.4, 1.3), carry = speed * rand(0.8, 0.95), back = rand(0, 0.8);
    m.x = x - dz * out + dx * back; m.y = 0.06; m.z = z + dx * out + dz * back;
    m.vx = dx * carry - dz * kick; m.vy = rand(0.2, 0.7); m.vz = dz * carry + dx * kick;
  }
  const p = dust.pos.array, q = dust.data.array;
  for (let i = 0; i < DUST_N; i++) {
    const m = motes[i], a = Math.min(1, (m.age += dt) / m.life);
    m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt;
    m.vx *= 1 - 0.9 * dt; m.vz *= 1 - 0.9 * dt;
    p[i * 3] = m.x; p[i * 3 + 1] = m.y; p[i * 3 + 2] = m.z;
    q[i * 2] = 0.2 + a * 1.1;
    q[i * 2 + 1] = 0.3 * (1 - a) * smooth(0, 0.12, a);
  }
  dust.pos.needsUpdate = dust.data.needsUpdate = true;
}

// ---------- time of day ----------
const mixing = list => list.map(k => ({ ...k, top: new THREE.Color(k.top), horizon: new THREE.Color(k.horizon), sun: new THREE.Color(k.sun), hemiS: new THREE.Color(k.hemiS), hemiG: new THREE.Color(k.hemiG) })), upward = mixing(SKY_KEYS), homeward = mixing(HOME_SKY);
export function updateSky(progress, heading) { // heading: which way the rider faces, so the moon stays where it is
  const keys = HOMING.value ? homeward : upward; let i = 0;
  while (i < keys.length - 2 && progress > keys[i + 1].at) i++;
  const a = keys[i], b = keys[i + 1], t = THREE.MathUtils.clamp((progress - a.at) / (b.at - a.at), 0, 1);
  const mix = THREE.MathUtils.lerp;
  U.uTop.value.lerpColors(a.top, b.top, t);
  U.uHorizon.value.lerpColors(a.horizon, b.horizon, t);
  U.uSunCol.value.lerpColors(a.sun, b.sun, t);
  U.uGlow.value = mix(a.glow, b.glow, t);
  scene.fog.color.copy(U.uHorizon.value);
  hemi.color.lerpColors(a.hemiS, b.hemiS, t);
  hemi.groundColor.lerpColors(a.hemiG, b.hemiG, t);
  hemi.intensity = mix(a.hemiI, b.hemiI, t);
  sun.color.copy(U.uSunCol.value);
  sun.intensity = mix(a.sunI, b.sunI, t);
  const az = END_HEADING + MOON - heading + HOMING.value * HAZE.sun_at;
  const el = THREE.MathUtils.degToRad(mix(a.elev, b.elev, t));
  U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const le = Math.max(el, 0.24); // the light stays a little higher than the disc so the ground is still lit
  sun.target.position.set(camera.position.x, 0, camera.position.z - 75);
  sun.position.set(Math.sin(az) * Math.cos(le), Math.sin(le), -Math.cos(az) * Math.cos(le))
    .multiplyScalar(300).add(sun.target.position);
  dust.color.lerpColors(DUST_COLOR, U.uHorizon.value, 0.25);
}


export function resizeView() {
  camera.aspect = view.wide / view.high;
  camera.updateProjectionMatrix();
  let ratio = quality.ratio = Math.min(devicePixelRatio * quality.pixels, quality.most) * quality.share * Math.min(1, Math.sqrt(view.dots / (view.wide * view.high)));
  const look = renderer.domElement.style; look.width = view.wide + 'px'; look.height = view.high + 'px';
  if (keen) ratio = Math.max(ratio, Math.min(2, KEEN / Math.max(view.wide, view.high)));
  renderer.setDrawingBufferSize(view.wide, view.high, ratio); composer._pixelRatio = ratio; composer.setSize(view.wide, view.high); // everything once: each change of size holds up a frame
  finish.uniforms.uDot.value.set(1 / (view.wide * ratio), 1 / (view.high * ratio));
  U.uPointScale.value = view.high * ratio / 2;
}
