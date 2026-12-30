// The meadow road after dark and after rain: wet asphalt that mirrors every light, a tall forest, road signs that
// shine back at the lamp, drifting leaves, and blur that grows with speed.
import * as THREE from 'three';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MORNING, MOBILE, MAX_SPEED, ROAD_HALF, START_Z, GOAL_Z, GATE_Z, SEEN, GLSL, rand, hill, smooth, DAY, SLAB_AT, BACK, HOMING, HAZE, NOISE, LEAFY, FOREST, NIGHT } from './config.js';
import { scene, camera, body, renderer, composer, soft, shot, bloom, quality, hemi, sun, U, dummy, strip, showNear } from './core.js';
import { MIST, thin, halo, mood, updateDread, GAZE, gazeTree } from './dread.js';
import { GAZES, FIGURES } from './story.js';
import { place } from './sound.js';
import { BEND, BEND_GLSL, bent, turnAt, mirrored as mirrorRoad } from './route.js';
import { picture, FONT } from './paint.js';
import { bike, cockpit } from './bike.js';
import { streetLamp } from './streetlamp.js';
import { get } from './sculpted.js';
import { tex, plants, branchTex, clump, fernCards, bole, fallenLeaves, covered, skeletonGlove, nightGlow } from './assets.js';

// ---------- config ----------
export const NO_MIRROR = 2;               // layer for things left out of the wet road's reflection
export const ONLY_MIRROR = 3;             // layer for soft glows that strengthen a small light's streak on the road
const COCKPIT = 1;                        // layer for the bicycle, drawn after the blur so it stays sharp
const TAPS = 6;            // samples along each streak of light
const BLUR_TAPS = MOBILE ? 6 : 8;
const SHADE = DAY ? DAY.shade : NIGHT.shade;                 // how dark the top and the bottom of the picture get, as on the title screen
const BLUR = 0.075;                       // how far the edges smear at full speed, as a share of the screen
const LAMP = { power: DAY ? 190 : NIGHT.lamp, angle: DAY ? 0.62 : 0.72, decay: 1.25, reach: DAY ? 36 : NIGHT.reach, color: 0xfff4e4 }; // reach: metres; past it the night is black
const SPILL = { power: DAY ? 3 : NIGHT.spill, reach: DAY ? 15 : 22 };     // the faint light to the sides, and how many metres it goes
const PATCH = 100, AHEAD = 88;             // the forest repeats every PATCH metres; AHEAD of them lie in front of the rider
const GROW = [0.55, 48];                  // the farthest trees stand at this share of their size, and reach full size after so many metres
const LEAF_PATCH = 60;
const NEAR_PATCH = MOBILE ? 30 : 42;     // scanned plants stand only this close
const N = MOBILE ? { tree: 130, young: 50, fern: 170, bush: 60, wall: DAY ? 110 : 90, over: 30, lying: 160, falling: 40, fernNear: 12, shrubNear: 9, weedNear: 8, sorrelNear: 0 }
  : { tree: 240, young: 90, fern: 340, bush: 120, wall: DAY ? 230 : 190, over: 60, lying: 320, falling: 64, fernNear: 26, shrubNear: 18, weedNear: 18, sorrelNear: 22 };
const WAYSIDE = await get('wayside'), SIDE_TONE = DAY ? 0.95 : 0.9; // from Blender (design/blender/wayside.py): guide post, sign, and what js/viewpoint.js takes
const POST_GAP = 22, SHARP = 1 / 120, LAMP_GAP = 420; // SHARP: turns harder than this get arrow boards

// ---------- shared uniforms ----------
export const R = {
  uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() },
  uEyeZ: { value: START_Z },
  uLampPos: { value: new THREE.Vector3() }, uLampDir: { value: new THREE.Vector2(0, -1) },
  uPow: { value: 1 }, uStreetOn: { value: 1 },
  uFriends: { value: [new THREE.Vector3(0, 1e4, 0), new THREE.Vector3(0, 1e4, 0)] }, // for each friend: x, z, how red the road is under the tail light
  uStreet: { value: new THREE.Vector3(0, 0, -1e4) },
};
const LAMP_GLSL = `
  uniform vec3 uLampPos; uniform vec2 uLampDir; uniform float uPow;
  float lamp(vec3 w){ vec2 v = w.xz - uLampPos.xz; float r = length(v) + 0.001, c = dot(v / r, uLampDir);
    return uPow * (smoothstep(0.80, 0.995, c) * 0.80 + 0.08 * smoothstep(0.5, 0.95, c)) * smoothstep(0.6, 6.0, r) * smoothstep(${LAMP.reach.toFixed(1)}, ${(LAMP.reach * 0.35).toFixed(1)}, r) / (1.0 + pow(r / 13.0, 2.4)) + uPow * ${DAY ? 0.035 : 0.09} * smoothstep(${SPILL.reach.toFixed(1)}, 3.0, r); }
`;

// ---------- wet asphalt ----------
export function wetGround(s) {
  Object.assign(s.uniforms, R, { uBack: BACK,  tTar: { value: tex.asphalt }, tTarN: { value: tex.asphalt_n }, tLitter: { value: tex.litter }, tLitterN: { value: tex.litter_n } });
  s.vertexShader = 'varying vec3 vW, vB; varying vec4 vMir; uniform mat4 uMirrorM;\n' + GLSL + s.vertexShader
    .replace('#include <beginnormal_vertex>', `vec3 gp = (modelMatrix * vec4(position, 1.0)).xyz; gp.y = hill(onMap(gp.xz));
      vec3 objectNormal = normalize(vec3(hill(onMap(gp.xz - vec2(0.5, 0.0))) - hill(onMap(gp.xz + vec2(0.5, 0.0))), 1.0, hill(onMap(gp.xz - vec2(0.0, 0.5))) - hill(onMap(gp.xz + vec2(0.0, 0.5)))));`)
    .replace('#include <begin_vertex>', 'vec3 transformed = gp - modelMatrix[3].xyz; vW = gp;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvB = bentPos; vMir = uMirrorM * vec4(bentPos.x, 2.0 * gp.y - bentPos.y, bentPos.z, 1.0);'); // vW: in road space, vB: where it is drawn
  s.fragmentShader = `varying vec3 vW, vB; varying vec4 vMir; uniform sampler2D uMirror; uniform vec3 uFriends[2]; uniform vec3 uStreet; uniform float uStreetOn; uniform sampler2D tTar, tTarN, tLitter, tLitterN;
  float underFriends(vec2 p){ float s = 0.0; for (int i = 0; i < 2; i++) { vec2 f = (p - uFriends[i].xy) / vec2(0.26, 0.8); s += exp(-dot(f, f)); } return min(1.0, s); }
  vec3 friendLight(vec2 p){ vec3 s = vec3(0.0); for (int i = 0; i < 2; i++) { vec2 f = p - uFriends[i].xy; float a = (f.y + 6.5) / 3.2, b = f.x / (0.9 + 0.12 * abs(f.y)), c = f.y - 0.9; s += vec3(1.0, 0.95, 0.86) * 0.8 * exp(-a * a - b * b) * step(f.y, 0.0) + vec3(1.0, 0.05, 0.03) * 0.55 * uFriends[i].z * exp(-(f.x * f.x + c * c) / 1.6); } return s; } // their lamps ahead of them, and red under the tail lights
` + GLSL + LAMP_GLSL + s.fragmentShader
    .replace('#include <color_fragment>', `
      vec2 p = onMap(vW.xz);
      float side = p.x, d = abs(side), far = distance(cameraPosition, vW), near = 1.0 - smoothstep(12.0, 55.0, far);
      float n1 = gnoise(p * 0.7), n3 = gnoise(p * 9.0), n4 = mix(0.5, gnoise(p * 47.0), 1.0 - smoothstep(4.0, 18.0, far));
      float edge = ROAD_HALF + 0.12 + (n1 - 0.5) * 0.35, road = 1.0 - smoothstep(edge - 0.06, edge + 0.12, d);
      vec2 ua = p * 0.36, ub = vec2(0.8 * p.x + 0.6 * p.y, 0.8 * p.y - 0.6 * p.x) * 0.31 + 0.37; // two turned copies, so the pattern never repeats
      float swap = smoothstep(0.42, 0.58, gnoise(p * 0.33 + 5.0));
      vec3 tar = mix(texture2D(tTar, ua).rgb, texture2D(tTar, ub).rgb, swap), bump = mix(texture2D(tTarN, ua).xyz, texture2D(tTarN, ub).xyz, swap) * 2.0 - 1.0;
      float stone = dot(tar, vec3(0.333));
      float puddle = smoothstep(0.50, 0.66, gnoise(p * vec2(0.42, 0.16) + 31.0) + 0.14 * smoothstep(0.7, 0.0, abs(d - 2.9)) - (stone - 0.13) * 1.1 + (n3 - 0.5) * 0.06);
      tar *= mix(0.36, 0.13, puddle);
      bump *= mix(1.0, 0.12, puddle);
      float px = max(0.012, far * 0.0016), worn = 0.72 + 0.28 * smoothstep(0.25, 0.6, gnoise(p * 5.0));
      float white = (1.0 - smoothstep(0.055, 0.055 + px, abs(d - ROAD_HALF + 0.38))) * worn;
      float dash = (1.0 - smoothstep(0.065, 0.065 + px, abs(side + 0.012 * sin(p.y * 0.7)))) * worn; // one long yellow line
      vec3 paint = mix(vec3(0.62, 0.64, 0.66), vec3(0.75, 0.47, 0.06), step(d, 1.0));
      float along = p.y - ${(GATE_Z + 24).toFixed(1)}; // raised bars across the road before the gate
      float bars = step(0.0, along) * step(along, 5.5) * smoothstep(0.0, 0.03, fract(along / 1.1)) * (1.0 - smoothstep(0.13, 0.16, fract(along / 1.1))) * (1.0 - step(ROAD_HALF - 0.6, d)) * worn;
      paint = mix(paint, vec3(0.5, 0.51, 0.52), bars);
      float line = max(max(white, dash), bars * 0.5);
      vec2 ul = p * 0.62, um = vec2(0.6 * p.x - 0.8 * p.y, 0.6 * p.y + 0.8 * p.x) * 0.5;
      float swap2 = smoothstep(0.4, 0.6, gnoise(p * 0.5 + 17.0));
      vec3 mud = mix(texture2D(tLitter, ul).rgb, texture2D(tLitter, um).rgb, swap2) * 0.8, mudN = mix(texture2D(tLitterN, ul).xyz, texture2D(tLitterN, um).xyz, swap2) * 2.0 - 1.0;
      float verge = smoothstep(edge, edge + 0.5, d) * (1.0 - smoothstep(6.9, 8.4, d + n1)); // mown grass between the road and the forest
      mud = mix(mud, vec3(0.050, 0.078, 0.020) * (0.45 + 1.0 * n3) * (0.7 + 0.6 * n4), verge * (0.55 + 0.35 * smoothstep(0.35, 0.6, gnoise(p * 1.3))));
      float drift = smoothstep(0.62, 0.74, gnoise(p * vec2(1.1, 0.5) + 3.0) * 0.55 + dot(mud, vec3(1.6)) + smoothstep(2.9, 4.7, d) * 0.42 - 0.12); // leaves washed to the edge
      road *= 1.0 - drift * smoothstep(2.6, 3.6, d);
      if (p.y < ${(GOAL_Z + 12).toFixed(1)}) { // flagstones on the terrace, gravel in the car park
        vec2 fp = (p + 0.35 * vec2(gnoise(p * 1.7), gnoise(p * 1.7 + 9.0))) * vec2(1.25, 1.05), fc = floor(fp); float f1 = 9.0, f2 = 9.0, id = 0.0;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 g = fc + vec2(i, j), o = g + 0.15 + 0.7 * vec2(hash2(g), hash2(g + 7.7)) - fp; float q = length(o); if (q < f1) { f2 = f1; f1 = q; id = hash2(g + 3.1); } else if (q < f2) f2 = q; }
        float pave = terrace(side, p.y) * (1.0 - smoothstep(rim(p.y) - 2.3, rim(p.y) - 1.9, d + 0.7 * n1)), slabs = pave * smoothstep(6.0, 6.5, d + 0.9 * n1), joint = smoothstep(0.02, 0.09, f2 - f1 + 0.05 * (n3 - 0.5));
        vec3 cement = vec3(0.27, 0.255, 0.225) * (0.45 + 3.2 * stone) * (0.75 + 0.5 * n1), flag = mix(vec3(0.24, 0.215, 0.18), vec3(0.33, 0.29, 0.23), fract(id * 7.0)); flag = mix(flag, vec3(0.30, 0.17, 0.115), step(0.84, id)) * (0.3 + 3.6 * stone) * (0.7 + 0.6 * fract(id * 23.0));
        mud = mix(mud, mix(cement, mix(cement * 1.15, flag, joint), slabs), pave * 0.97) * (1.0 + 2.4 * uBulb.w * pave); // the lamp at the end lies low over the stones: they take more of it, so that a shadow shows
        float lawn = step(side, 0.0) * valley(p.y) * smoothstep(rim(p.y) - 2.4, rim(p.y) - 1.9, d + 0.7 * n1); vec2 sl = p - vec2(${SLAB_AT.x.toFixed(2)}, ${SLAB_AT.z.toFixed(2)}); lawn = max(lawn, step(side, 0.0) * valley(p.y) * smoothstep(0.9, 1.3, -dot(sl, vec2(${Math.sin(SLAB_AT.turn).toFixed(4)}, ${Math.cos(SLAB_AT.turn).toFixed(4)})) + 0.5 * n1 - 0.2) * smoothstep(8.2, 9.0, d + 0.8 * n1)); mud = mix(mud, vec3(0.062, 0.088, 0.026) * (0.45 + 1.0 * n3) * (0.7 + 0.6 * n4) * (0.75 + 0.6 * n1), lawn * 0.94); // the grass that falls away behind the slab
        float lot = park(side, p.y) * (1.0 - 0.75 * smoothstep(0.58, 0.72, gnoise(p * 0.45 + 40.0))); mud = mix(mud, vec3(0.20, 0.195, 0.18) * (0.25 + 3.4 * stone) * (0.6 + 0.8 * n4), lot * 0.9);
      }
      line *= road;
      bump = mix(mudN, bump, road);
      vec3 toLamp = normalize(uLampPos - vB + vec3(0.0, 1.2, 0.0)), Nw = normalize(vec3(bump.x, bump.z * 0.7, -bump.y)); // rough ground seen at a low angle catches the light on its facing sides
      float facet = clamp(0.35 + 1.5 * dot(Nw, toLamp), 0.0, 2.2) * 0.8;      diffuseColor.rgb = mix(mud, mix(tar, paint, line), road) * (1.0 - 0.75 * underFriends(vW.xz)); // shade under the friends`)
    .replace('#include <emissivemap_fragment>', `
      vec3 beam = vec3(1.0, 0.95, 0.86) * lamp(vB) * 3.6 * facet;
      beam += friendLight(vW.xz) * min(1.0, uPow * 1.05);
      beam += vec3(1.0, 0.68, 0.34) * 1.8 * uStreetOn / (1.0 + pow(distance(p, uStreet.xz) / 5.5, 3.5));
      totalEmissiveRadiance += diffuseColor.rgb * beam * (1.0 + line * road * 0.9);
      totalEmissiveRadiance += vec3(1.0, 0.96, 0.88) * lamp(vB) * pow(max(0.0, dot(Nw, normalize(toLamp + normalize(cameraPosition - vB)))), 24.0) * 0.10 * near; // glints on wet stones and leaves
      if (road > 0.01) { // the world upside down, drawn out into streaks by the rough surface
        vec2 q = vMir.xy / vMir.w + (vec2(gnoise(p * vec2(7.0, 2.0)), gnoise(p * 5.0 + 9.0)) - 0.5) * vec2(0.012, 0.03) * mix(1.0, 0.25, puddle) + bump.xy * vec2(0.006, 0.022) * (0.3 + 0.7 * near);
        float rough = mix(0.16, 0.022, puddle) * (0.75 + 0.5 * n4), jit = hash2(gl_FragCoord.xy), sum = 0.0;
        vec3 wet = vec3(0.0);
        for (int i = 0; i < ${TAPS}; i++) {
          float t = (float(i) + jit) / ${TAPS.toFixed(1)} * 2.0 - 1.0, w = 1.0 - abs(t) * 0.85;
          wet += min(textureLod(uMirror, q + vec2(0.0, t * rough), mix(1.6, 0.4, puddle)).rgb, vec3(14.0)) * w; sum += w;
        }
        float look = clamp((cameraPosition.y - vB.y) / far, 0.0, 1.0), fres = 0.08 + 0.92 * pow(1.0 - look, 3.0);
        totalEmissiveRadiance += wet / sum * fres * mix(0.75, 1.0, puddle) * road * (1.0 - 0.5 * line);
      }`);
}

// ---------- the reflection: the scene seen from under the road ----------
const mirrorCam = new THREE.PerspectiveCamera();
mirrorCam.layers.enable(ONLY_MIRROR);
const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
R.uMirror.value = target.texture;
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const look = new THREE.Vector3();
let skipped = false;
export function drawMirror() { // call after everything has moved, before the main picture
  if (quality.calm && (skipped = !skipped)) return;
  const w = Math.max(2, Math.round(composer._width * composer._pixelRatio * quality.mirror)), h = Math.max(2, Math.round(composer._height * composer._pixelRatio * quality.mirror));
  if (target.width !== w || target.height !== h) target.setSize(w, h);
  camera.updateMatrixWorld();
  const e = camera.matrixWorld.elements;
  mirrorCam.position.set(e[12], -e[13], e[14]);
  mirrorCam.up.set(e[4], -e[5], e[6]);
  mirrorCam.lookAt(look.set(e[12] - e[8], -e[13] + e[9], e[14] - e[10]));
  mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
  mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  mirrorCam.updateMatrixWorld();
  R.uMirrorM.value.copy(BIAS).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  renderer.setRenderTarget(target);
  renderer.clear();
  mirrorRoad(true);
  renderer.render(scene, mirrorCam);
  mirrorRoad(false);
  renderer.setRenderTarget(null);
}

// ---------- blur by speed, then the sharp bicycle on top ----------
export const tone = { value: new THREE.Vector3(1, 1, 1) }; // laid over the whole picture (js/home.js)
export const rich = { value: DAY ? DAY.colour : 0.58 }; // how much of the colour is kept
const blur = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
  uniforms: { tDiffuse: { value: null }, uRich: rich, uTone: tone, uAmount: { value: 0 }, uAspect: { value: 1 }, uFear: { value: 0 }, uTime: U.uTime },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uRich, uAmount, uAspect, uFear, uTime; uniform vec3 uTone; varying vec2 vUv;
    float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main(){
      vec2 v = vUv - vec2(0.5, 0.52); float r = length(v * vec2(min(uAspect, 1.6), 1.0)), j = h2(gl_FragCoord.xy + fract(uTime) * 61.0);
      vec2 s = v * uAmount * smoothstep(0.10, 0.75, r) * 2.0; vec3 c = vec3(0.0);
      if (dot(s, s) < 1e-6) c = min(texture2D(tDiffuse, vUv).rgb, vec3(12.0)); // nothing to blur here
      else { for (int i = 0; i < ${BLUR_TAPS}; i++) c += min(texture2D(tDiffuse, vUv - s * (float(i) + j) / ${BLUR_TAPS.toFixed(1)}).rgb, vec3(12.0));
      c /= ${BLUR_TAPS.toFixed(1)}; }
      c *= 1.0 - ${(DAY ? DAY.edges : NIGHT.edges).toFixed(2)} * smoothstep(0.29, 0.93, r);
      c *= pow((1.0 - ${SHADE[0].toFixed(2)} * clamp((vUv.y - 0.68) / 0.32, 0.0, 1.0)) * (1.0 - ${SHADE[1].toFixed(2)} * clamp((0.48 - vUv.y) / 0.48, 0.0, 1.0)), 2.2); // night from above and below
      float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(g), c, max(uRich - 0.25 * uFear, smoothstep(0.02, 0.4, c.r - max(c.g, c.b)) )) * mix(vec3(0.88, 1.02, 1.02), vec3(1.02, 1.0, 0.94), smoothstep(0.0, 0.3, g)); // drained of colour, except red
      gl_FragColor = vec4(c * uTone * (1.0 + ${(DAY ? DAY.grain : 0.16).toFixed(2)} * (j - 0.5)) + 0.0006 * (j - 0.5), 1.0); // fine grain hides steps in the dark
    }`,
});
// drawn in one go with the bicycle, as its background: each picture with smoothed edges costs a lot to finish
const behind = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur); behind.frustumCulled = false; behind.renderOrder = -1e6; behind.layers.set(COCKPIT); behind.userData.rides = true; scene.add(behind);
const plain = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType }); // without smoothed edges one picture cannot be read and drawn at once
class CockpitPass extends Pass {
  constructor() { super(); this.needsSwap = false; }
  setSize(w, h) { plain.setSize(w, h); }
  render(r) {
    const auto = r.autoClear, mask = camera.layers.mask, to = soft.samples > 0 ? soft : plain;
    blur.uniforms.tDiffuse.value = shot.map; r.autoClear = false; r.setRenderTarget(to); r.clearDepth();
    camera.layers.set(COCKPIT); r.render(scene, camera); camera.layers.mask = mask;
    r.autoClear = auto; shot.map = to.texture;
  }
}
composer.insertPass(new CockpitPass(), 1);
Object.assign(bloom, { strength: 0.34, radius: 0.8 });
camera.layers.enable(NO_MIRROR);

// ---------- light ----------
hemi.layers.enable(COCKPIT); if (DAY) sun.layers.enable(COCKPIT);
export const head = new THREE.SpotLight(LAMP.color, LAMP.power, LAMP.reach, LAMP.angle, 1, LAMP.decay);
head.position.set(0, -0.35, -0.7);
head.target.position.set(0, 0.3, -20);
body.add(head, head.target); // on the handlebars: it shines where the bicycle points, and a turned head sees the dark
export const spill = new THREE.PointLight(0xeaf0f0, SPILL.power, SPILL.reach, 0.5); // what strays from the lamp: the nearest trunks and grass can just be made out
spill.position.set(0, 0.5, -0.8);
body.add(spill); if (DAY) spill.intensity = 0;
export const street = new THREE.PointLight(0xffa850, 90, 34, 1.5), STREET = new THREE.Color(0xffa850);
export const chaser = { on: 0, x: 0, y: 1.1, z: 0, color: new THREE.Color(0xffa31a) }; // the lamp of what comes from behind (js/behind.js): no road lamp stands near there, so it borrows that light
scene.add(street); street.userData.rides = true;
if (MORNING) head.visible = spill.visible = street.visible = false; // the lamps of the night are off, but each would still be worked out for every dot of the picture
const rim = new THREE.DirectionalLight(0xffecd6, 1.5); // a little lamplight on the hands and bars
rim.layers.set(COCKPIT);
rim.position.set(0.15, 0.9, -0.75);
rim.target.position.set(0, -0.4, -0.6);
body.add(rim, rim.target);
const glow = nightGlow(), FINISH = { glove: [0.5, 0], sleeve: [0.95, 0], alloy: [0.42, 0.35], steel: [0.28, 0.9], lacquer: [0.2, 0.15], anodised: [0.3, 0.75], rubber: [0.78, 0], plastic: [0.5, 0] }, made = new Map();
cockpit.traverse(o => { // the bicycle in real finishes: black alloy, red lacquer, rubber, leather
  if (!o.isLight) o.layers.set(COCKPIT);
  const m = o.material;
  if (m?.userData.baked && !m.envMap) { m.envMap = glow; m.envMapIntensity = 1; m.defines = { ...m.defines, NO_BEND: '' }; m.needsUpdate = true; } // js/bike.js
  if (!m?.isMeshPhongMaterial) return;
  if (!made.has(m)) {
    const [roughness, metalness] = FINISH[m.name] ?? [0.6, 0], n = new THREE.MeshStandardMaterial({ color: m.color, map: m.map, vertexColors: m.vertexColors, side: m.side, roughness, metalness, envMap: glow, envMapIntensity: 1 });
    if (m.name === 'glove') skeletonGlove(n); else if (m.name === 'sleeve') { n.color.setRGB(1.7, 1.7, 1.75); covered(n, 'cloth'); }
    n.defines = { ...n.defines, NO_BEND: '' };
    made.set(m, n);
  }
  o.material = made.get(m);
});

// ---------- plants and leaves that wrap round the rider ----------
// place(i) gives [metres from the road centre, 0-1 along the patch, turn, size]; body: GLSL that may move `transformed` and `root`
// In front of the yellow eyes the random growth stays low and no random tree stands, or they could be hidden all the way; the tree meant to hide them is planted below.
const GAZED = `float gazed(float x, float z){ float k = 0.0; ${GAZES.map(([at, side]) => `k = max(k, step(0.0, x * ${side.toFixed(1)}) * step(abs(x), ${(GAZE.off + 1.5).toFixed(1)}) * step(${(-at - 1.5).toFixed(1)}, z) * step(z, ${(-at + 17).toFixed(1)}));`).join(' ')} ${FIGURES.map(([at]) => `k = max(k, step(abs(x), 10.8) * step(${(-at - 14).toFixed(1)}, z) * step(z, ${(-at + 10).toFixed(1)}));`).join(' ')} return k; }\n`; // no tree in front of the yellow eyes, nor where the ghost may stand
export function wrapped(geo, count, patch, ahead, mat, place, tint, body = '', facing = 0.6, fades = false) { // facing: how far surfaces lean towards the lamp, as leaves let light through
  const g = new THREE.InstancedBufferGeometry().copy(geo), a = new Float32Array(count * 4), c = new Float32Array(count * 3), col = new THREE.Color();
  for (let i = 0; i < count; i++) { a.set(place(i), i * 4); col.setHex(tint(i)).toArray(c, i * 3); }
  let some = 0; for (let i = 0; i < count; i++) if (Math.abs(a[i * 4]) < SEEN.side) { a.copyWithin(some * 4, i * 4, i * 4 + 4); c.copyWithin(some * 3, i * 3, i * 3 + 3); some++; }
  const spot = new THREE.InstancedBufferAttribute(a.slice(0, some * 4), 4), tone = new THREE.InstancedBufferAttribute(c.slice(0, some * 3), 3);
  g.setAttribute('aPlace', spot); g.setAttribute('aTint', tone); strip(g, spot, tone, patch, 0, Math.min(SEEN.ahead, ahead));
  geo.computeBoundingBox(); const low = geo.boundingBox.max.y < 9; // not the tall trees
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.uTime, uEyeZ: R.uEyeZ, uBack: BACK });
    s.vertexShader = 'uniform float uTime, uEyeZ; attribute vec4 aPlace; attribute vec3 aTint; varying vec3 vTint;' + (DAY && patch === PATCH ? ' varying float vThere; varying vec2 vSpray;' : '') + '\n' + GLSL + GAZED + s.vertexShader
      .replace('#include <beginnormal_vertex>', `float ca = cos(aPlace.z), sa = sin(aPlace.z); mat3 turn = mat3(ca, 0.0, -sa, 0.0, 1.0, 0.0, sa, 0.0, ca); vec3 objectNormal = turn * normal; vTint = aTint;`)
      .replace('#include <begin_vertex>', `
        float z0 = uEyeZ - ${ahead.toFixed(1)}, zz = z0 + mod(aPlace.y * ${patch.toFixed(1)} - z0, ${patch.toFixed(1)});
        vec3 root = vec3(aPlace.x, 0.0, zz); vec2 here = onMap(root.xz); root.y = hill(here);
        float clear = (1.0 - shrined(here.x, here.y)) * (1.0 - hiding(here.x, here.y)) * (1.0 - opened(here.x, here.y) * step(5.0, abs(aPlace.x))) * (1.0 - yard(here.x, here.y) * step(5.8, abs(aPlace.x)));
        clear *= 1.0 - ${low ? '0.7' : '1.0'} * gazed(here.x, here.y);
        ${DAY && patch === PATCH ? `clear *= step(uEyeZ - zz, ${SEEN.ahead.toFixed(1)}); vThere = smoothstep(${SEEN.ahead.toFixed(1)}, ${(SEEN.ahead - 24).toFixed(1)}, uEyeZ - zz); vSpray = vec2(position.x + position.z, position.y) * aPlace.w + aPlace.z;` : `clear *= smoothstep(${SEEN.ahead.toFixed(1)}, ${(SEEN.ahead - 5).toFixed(1)}, uEyeZ - zz);`} // nor what the dark hides anyway; by day they come out of the painted walls of js/jungle.js without growing
        vec3 transformed = turn * position * aPlace.w * clear * step(zz, uEyeZ + 9.0); // nothing far behind the rider
        ${fades ? `transformed *= smoothstep(0.0, 7.0, zz - z0);` : patch === PATCH ? DAY ? '' : `transformed *= mix(${GROW[0].toFixed(2)}, 1.0, smoothstep(0.0, ${GROW[1].toFixed(1)}, zz - z0));` : `transformed *= smoothstep(0.0, 16.0, zz - z0);`}
        ${body}
        ${DAY ? '' : 'vTint *= mix(0.3, 1.0, smoothstep(1.0, 13.0, distance(root.z, uEyeZ)));'} // the lamp must not burn out what is right beside it
        transformed += root;`);
    s.fragmentShader = 'varying vec3 vTint;' + (DAY && patch === PATCH ? ' varying float vThere; varying vec2 vSpray;\n' + NOISE + LEAFY : '') + '\n' + s.fragmentShader
      .replace('#include <map_fragment>', (DAY && patch === PATCH ? 'if (vThere < 0.98 && vThere <= 0.12 + 0.76 * leafy(vSpray * 0.35)) discard;\n' : '') + '#include <map_fragment>')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal * 0.75 + vec3(0.0, 0.0, ' + facing.toFixed(2) + '));');
    if (DAY && facing > 0) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.5, 1.65, 0.7) * uDawn.w * ${FOREST ? '0.55 * dapple() * ' : ''}(0.45 + 2.4 * pow(max(dot(normalize(vFogV) * mat3(viewMatrix), uDawn.xyz), 0.0), 2.0));`); // on the way back the sun shines through the leaves
  };
  mat.customProgramCacheKey = () => body + patch + facing + fades + low;
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false; m.userData.rides = true;
  scene.add(m);
  return m;
}
const matt = (name, o) => new THREE.MeshLambertMaterial({ map: tex[name], ...o }); // no shine and no small bumps: leaves lie over each other in many layers, and each layer is worked out in full
const std = (name, o) => new THREE.MeshStandardMaterial({ map: tex[name], normalMap: tex[name + '_n'], metalness: 0, roughness: 0.62, ...o });
const cutout = { alphaTest: FOREST ? 0.45 : 0.36, side: THREE.DoubleSide };
{
  const spread = (from, to, pow) => (Math.random() < 0.5 ? -1 : 1) * (from + (to - from) * Math.pow(Math.random(), pow));
  const place = (n, from, to, pow, s0, s1) => i => [spread(from, to, pow), (i + Math.random()) / n, rand(0, 6.28), rand(s0, s1)];
  const pick = list => i => list[i % list.length];
  const BARKS = [0xc9c6c0, 0xa8a49c, 0x8e8a84, 0xb8b2a8], GREENS = FOREST ? [0x7d7f70, 0x6c7266, 0x8c846c, 0x61685c, 0x857a62] : [0x8f9a7c, 0x7a8870, 0xa19c7c, 0x6e7c64, 0x978868];
  const sway = 'transformed.xz += position.y * position.y * 0.05 * vec2(sin(uTime * 1.3 + zz), cos(uTime * 1.1 + zz * 0.7));';
  const branches = () => new THREE.MeshLambertMaterial({ map: branchTex, ...cutout });
  const crownOf = (n, y0, step, size, cards) => mergeGeometries(Array.from({ length: n }, (_, k) => { const a = k * 2.4 + 0.6, r = k ? 1.9 : 0.3, s = size * (1 - k * 0.05); return clump(cards, 1.55).scale(s, s * 0.8, s).translate(Math.sin(a) * r, y0 + k * step, Math.cos(a) * r); }));
  // tall trees in two kinds of bark
  const tall = bole(19, 0.3, 0.12, MOBILE ? 9 : 14, 12, 4), high = crownOf(5, 11, 1.9, 2.5, 8);
  for (const name of ['cedar', 'bark']) {
    const n = Math.round(N.tree / (FOREST ? 6 : DAY ? 2.6 : 2)), spots = Array.from({ length: n }, (_, i) => place(n, 7.7, FOREST ? 11.5 : DAY ? 22 : 38, 1.25, 0.72, 1.35)(i));
    wrapped(tall, n, PATCH, AHEAD, std(name, { roughness: 0.78, normalScale: new THREE.Vector2(1.5, 1.5) }), i => spots[i], pick(BARKS), '', 0);
    wrapped(high, Math.round(n * (DAY ? 1 : name === 'bark' ? 0.4 : 0.8)), PATCH, AHEAD, branches(), i => spots[DAY ? i : (i * 7) % n], pick(GREENS)); // the rest stand bare
  }
  // one more trunk in front of each pair of yellow eyes
  const stand = (geo, y = 0) => mergeGeometries(GAZES.map(([at, side], i) => { const [x, ahead] = gazeTree(side); return geo.clone().rotateY(i * 1.9).translate(x, hill(x, ahead - at) + y, ahead - at); }));
  for (const m of [new THREE.Mesh(stand(bole(19, GAZE.trunk * 1.08, 0.16, 14, 12, 4)), std('bark', { roughness: 0.8, color: 0x8e8a84 })), new THREE.Mesh(stand(high), new THREE.MeshLambertMaterial({ map: branchTex, ...cutout, color: 0x7a8870 }))]) { m.frustumCulled = false; scene.add(m); }
  // young trees below them
  const nY = N.young, young = Array.from({ length: nY }, (_, i) => place(nY, 7.4, 26, 1.1, 0.7, 1.25)(i));
  wrapped(bole(5.4, 0.06, 0.025, 6, 6), nY, PATCH, AHEAD, std('bark', { roughness: 0.8 }), i => young[i], pick(BARKS), '', 0);
  wrapped(crownOf(4, 2.2, 0.95, 1.05, 7), nY, PATCH, AHEAD, branches(), i => young[i], pick(GREENS));
  // undergrowth: photographed fronds and branches everywhere, scanned plants close to the rider
  wrapped(fernCards(FOREST ? 8 : 11), Math.round(N.fern * (FOREST ? 0.6 : 1)), PATCH, AHEAD, matt('fern', cutout), // by day a plain matt surface: they lie over each other in many layers, and with shine and small bumps they alone took a quarter of the time
     place(N.fern, 6.5, FOREST ? 15 : 24, 1.5, 0.75, 1.7), pick(GREENS), sway).layers.set(DAY ? NO_MIRROR : 0);
  wrapped(clump(9, 1.25).translate(0, 0.5, 0), N.bush, PATCH, AHEAD, branches(), place(N.bush, 7.2, 32, 1.2, 0.6, 1.5), pick(GREENS), sway);
  // the jungle closes in: a wall of leaves behind the mown verge, and crowns that lean out over the road
  const LUSH = FOREST ? [0x83866c, 0x70785e, 0x958c6c, 0x646c56, 0x8c805e] : [0xa3bd74, 0x86a55e, 0xb8c47c, 0x769354, 0xa8a868];
  wrapped(clump(12, 1.3).translate(0, 0.75, 0), N.wall, PATCH, AHEAD, branches(), FOREST ? place(N.wall, 7.9, 12.5, 1.3, 0.7, 1.55) : place(N.wall, 8.3, 16, 1.3, 1.5, 3.0), pick(LUSH), sway).layers.set(FOREST ? NO_MIRROR : 0);
  if (DAY && !FOREST) wrapped(clump(11, 1.4).scale(1, 1.25, 1), MOBILE ? 60 : 130, PATCH, AHEAD, branches(), place(MOBILE ? 60 : 130, 8.6, 14, 1.2, 1.7, 2.9), pick(LUSH), 'root.y += 2.6 + 6.5 * fract(aPlace.z * 5.3); ' + sway); // by day climbers and lower branches hide most of the trunks
  wrapped(clump(12, 1.45).scale(1.25, 0.7, 1.25), N.over, PATCH, AHEAD, branches(), place(N.over, FOREST ? 6.8 : 6.2, 11.5, 1, FOREST ? 1.5 : 2.0, FOREST ? 2.4 : 3.3), pick(LUSH), 'root.y += 6.6 + 3.2 * fract(aPlace.z * 3.7); transformed.xz += 0.12 * vec2(sin(uTime * 0.7 + zz), cos(uTime * 0.6 + zz));');
  const first = m => { m.renderOrder = -0.2; return m; }; // what stands nearest is drawn first, so that what it hides costs nothing
  const CLOSE = { fern: [6.1, 11, 1.4, 2.4], shrub: [6.2, 10, 1.9, 3.4], weed: [5.35, 7.6, 1.8, 3.2], sorrel: [5.1, 6.6, 2.4, 4.4] };
  for (const k in CLOSE) plants[k].forEach((g, j) => {
    const n = Math.round(N[k + 'Near'] * (FOREST && !MOBILE ? 0.6 : 1)), [a, b, s0, s1] = CLOSE[k];
    if (n && !(MOBILE && j > 1)) first(wrapped(g, n, NEAR_PATCH, NEAR_PATCH - 5, DAY ? std(k, { ...cutout, roughness: 0.42 }) : matt(k, cutout), place(n, a, b, 1.2, s0, s1), () => 0xffffff, sway, 0.35, true)).layers.set(NO_MIRROR);
  });
  // fallen leaves on the road and in the air
  const dry = () => new THREE.MeshStandardMaterial({ map: tex.fallen, roughness: 0.38, ...cutout }), WET = [0xffffff, 0xc99a66, 0xe8c48c, 0x9a6a48];
  fallenLeaves().forEach((g, j) => {
    const n = Math.round(N.lying / 8), m = Math.round(N.falling / 8);
    wrapped(g, n, LEAF_PATCH, LEAF_PATCH - 3, dry(), i => [Math.random() < 0.4 ? rand(-4.6, 4.6) : spread(3.4, 5.3, 1), Math.random(), rand(0, 6.28), rand(0.75, 1.5)], i => WET[(i + j) % 4], 'root.y = 0.008;').layers.set(NO_MIRROR);
    wrapped(g, m, LEAF_PATCH, LEAF_PATCH - 3, dry(), () => [rand(-7, 7), Math.random(), rand(0, 6.28), rand(0.7, 1.1)], i => WET[(i + j) % 4], `
      float id = aPlace.z * 7.0, sp = uTime * (1.6 + fract(id) * 1.4) + id;
      float c1 = cos(sp), s1 = sin(sp); transformed.yz = mat2(c1, s1, -s1, c1) * transformed.yz;
      root.y = mod(id * 3.1 - uTime * (0.45 + 0.3 * fract(id * 3.0)), 6.0);
      root.xz += vec2(sin(sp * 0.7), cos(sp * 0.5)) * 0.5;
      transformed *= smoothstep(3.0, 7.0, uEyeZ - zz); // none right in front of the eyes`);
  });
}

// ---------- things beside the road ----------
const at = (m, i, z, off, y, turn = 0) => {
  dummy.position.set(off, y, z);
  dummy.rotation.set(0, turn, 0);
  dummy.scale.setScalar(1);
  dummy.updateMatrix();
  m.setMatrixAt(i, dummy.matrix);
};
// a surface that throws the lamp's light straight back
function reflective(map, color, power) {
  return new THREE.ShaderMaterial({
    uniforms: { ...BEND, uMap: { value: map }, uColor: { value: new THREE.Color(color) }, uPower: { value: power }, uLampPos: R.uLampPos, uLampDir: R.uLampDir, uPow: R.uPow, uFog: { value: scene.fog.color } },
    vertexShader: BEND_GLSL + `varying vec2 vUv; varying vec3 vW, vV, vB;
      void main(){ vUv = uv; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; vB = roadBend(vW); vV = (viewMatrix * vec4(vB, 1.0)).xyz; gl_Position = projectionMatrix * vec4(vV, 1.0); }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uColor, uFog; uniform float uPower; ` + LAMP_GLSL.trim() + MIST + ` varying vec2 vUv; varying vec3 vW, vV, vB;
      void main(){ vec2 v = vB.xz - uLampPos.xz; float r = length(v), c = dot(v / (r + 0.001), uLampDir);
        float back = uPow * uPower * smoothstep(0.78, 0.97, c) / (1.0 + pow(r / 45.0, 3.0));
        gl_FragColor = vec4(inMist(texture2D(uMap, vUv).rgb * uColor * (back + ${(DAY ? DAY.signs : 0.02).toFixed(2)}), uFog, vW, vV, 0.0, uPow, 0.3), 1.0); }`,
  });
}
const addAll = (geo, mat, list, put) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => put(m, i, q)); m.frustumCulled = false; scene.add(m); return m; };
{
  const posts = [], signs = [];
  for (let z = 0; z > GOAL_Z; z -= POST_GAP) for (const s of [-1, 1]) posts.push([z, s]);
  for (let z = -11; z > GOAL_Z; z -= POST_GAP) if (Math.abs(turnAt(z)) > SHARP) signs.push(z);
  const white = new THREE.MeshLambertMaterial({ color: 0xb9bcc0 }), black = new THREE.MeshLambertMaterial({ color: 0x15171a }), steel = new THREE.MeshPhongMaterial({ color: 0x7d858e, shininess: 40, specular: 0x99a4b0 });
  const plain = picture(4, 4, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); });
  const off = ROAD_HALF + 1.25;
  const made = WAYSIDE?.material(SIDE_TONE); if (made) addAll(WAYSIDE.parts.guide, made, posts, (m, i, [z, s]) => at(m, i, z, s * off, 0)); else {
  addAll(new THREE.CylinderGeometry(0.055, 0.065, 0.95, 10).translate(0, 0.45, 0), white, posts, (m, i, [z, s]) => at(m, i, z, s * off, 0));
  addAll(new THREE.CylinderGeometry(0.058, 0.06, 0.24, 10).translate(0, 0.78, 0), black, posts, (m, i, [z, s]) => at(m, i, z, s * off, 0));
  }
  addAll(new THREE.PlaneGeometry(0.1, 0.18).translate(0, 0.78, 0.064), reflective(plain, 0xf4f8ff, 16), posts, (m, i, [z, s]) => at(m, i, z, s * off, 0));
  const out = z => -Math.sign(turnAt(z)) * (ROAD_HALF + 1.2); // the outside of the turn
  // yellow boards with an arrow into the bend
  const arrow = picture(128, 160, g => { g.fillStyle = '#ffb21a'; g.fillRect(0, 0, 128, 160); g.strokeStyle = '#120d04'; g.lineWidth = 5; g.strokeRect(6, 6, 116, 148); g.lineWidth = 30; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(38, 24); g.lineTo(84, 80); g.lineTo(38, 136); g.stroke(); });
  const board = new THREE.PlaneGeometry(0.72, 0.9).translate(0, 1.65, 0.05), mirrored = board.clone(), uv = mirrored.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const yellow = reflective(arrow, 0xffffff, 3.2), place = (m, i, z) => at(m, i, z, out(z) + Math.sign(out(z)) * 0.75, 0);
  addAll(board, yellow, signs.filter(z => turnAt(z) > 0), place);
  addAll(mirrored, yellow, signs.filter(z => turnAt(z) < 0), place);
  if (DAY) { // the same for whoever comes down: the turns are the other way round
    addAll(new THREE.PlaneGeometry(0.1, 0.18).translate(0, 0.78, 0.064), reflective(plain, 0xf4f8ff, 16), posts, (m, i, [z, s]) => at(m, i, z, s * off, 0, Math.PI));
    const down = (m, i, z) => at(m, i, z, out(z) + Math.sign(out(z)) * 0.75, 0, Math.PI); addAll(mirrored, yellow, signs.filter(z => turnAt(z) > 0), down); addAll(board, yellow, signs.filter(z => turnAt(z) < 0), down);
  }
  if (made) addAll(WAYSIDE.parts.sign, made, signs, place); else addAll(new THREE.BoxGeometry(0.07, 1.9, 0.05).translate(0, 0.95, 0), steel, signs, place);
}
export const bulbs = thin(new THREE.MeshBasicMaterial()), BULB = new THREE.Color(9, 5.2, 2.1), streetHalo = halo([0.3, 0.18, 0.075], 8);
scene.add(streetHalo); streetHalo.userData.rides = true;
const lamps = []; // a few old street lamps, each a warm pool on the wet road
for (let z = -95; z > GOAL_Z + 200; z -= LAMP_GAP) lamps.push(new THREE.Vector3((ROAD_HALF + 1.5) * (lamps.length % 2 ? 1 : -1), 5.3, z));
{
  const wood = new THREE.MeshLambertMaterial({ color: 0x5a4636 }), glow = bulbs;
  const arm = new THREE.CylinderGeometry(0.035, 0.035, 1.8, 6).rotateZ(Math.PI / 2).translate(0.9, 5.65, 0), hood = new THREE.ConeGeometry(0.3, 0.2, 16, 1, true).translate(1.7, 5.5, 0);
  const strip = g => { g = g.toNonIndexed(); g.deleteAttribute('uv'); return g; };
  const pole = mergeGeometries([strip(new THREE.CylinderGeometry(0.08, 0.12, 6, 8).translate(0, 3, 0)), strip(arm), strip(hood)]);
  wood.side = THREE.DoubleSide;
  const put = (m, i, v) => { dummy.position.set(v.x, 0, v.z); dummy.rotation.set(0, v.x > 0 ? Math.PI : 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  if (streetLamp) addAll(streetLamp.geo, streetLamp.material(), lamps, put); else addAll(pole, wood, lamps, put);
  addAll(new THREE.SphereGeometry(0.13, 14, 10).translate(1.7, 5.38, 0), glow, lamps, put);
  for (const v of lamps) v.x += v.x > 0 ? -1.7 : 1.7; // from here on: where the light hangs
}

export const roadLamps = lamps.slice();     // only the orange ones along the road
export const addLamp = v => { lamps.push(v); }; // v.strength dims it (1 is a road lamp). v: where the light hangs. The nearest lamp ahead is the one that shines

// ---------- each frame ----------
const fwd = new THREE.Vector3();
export function update(dt, t, z) {
  R.uEyeZ.value = z; showNear(z);
  head.target.position.x = bike.steer * 3.5;
  camera.updateMatrixWorld();
  head.getWorldPosition(R.uLampPos.value);
  head.target.getWorldPosition(fwd).sub(R.uLampPos.value);
  R.uLampDir.value.set(fwd.x, fwd.z).normalize();
  BEND.uBeam.value.x = R.uLampDir.value.x; BEND.uBeam.value.y = R.uLampDir.value.y;
  let best = lamps[0], bd = 1e9;
  for (let i = 0; i < lamps.length; i++) { const d = Math.abs(lamps[i].z - z + 25); if (d < bd) { bd = d; best = lamps[i]; } }
  updateDread(dt, t, z, bike.speed, bike.tired);
  R.uPow.value = mood.lamp; head.intensity = LAMP.power * mood.lamp;
  const on = DAY ? 0 : 1 - 0.05 * (1 + Math.sin(t * 1.7) * Math.sin(t * 2.9)); // an old bulb, never quite steady
  const lit = on * (best.strength ?? 1) * (1 - smooth(60, 95, bd)); R.uStreetOn.value = lit; street.intensity = 70 * lit; streetHalo.position.copy(best); streetHalo.material.uniforms.uOn.value = lit; bulbs.color.copy(BULB).multiplyScalar(DAY ? 0.06 : on);
  blur.uniforms.uFear.value = mood.fear;
  bent(best.x, best.y, best.z, street.position);
  BEND.uBulb.value.set(street.position.x, street.position.y, street.position.z, lit);
  R.uStreet.value.copy(best);
  street.color.copy(STREET); street.distance = 34; rim.color.set(0xffecd6); rim.intensity = 1.5;
  if (chaser.on > 0) { const k = chaser.on; bent(chaser.x, chaser.y, chaser.z, street.position); street.color.copy(chaser.color); street.distance = 70; street.intensity = 150 * k; BEND.uBulb.value.set(street.position.x, street.position.y, street.position.z, 1.1 * k); rim.color.lerp(chaser.color, Math.min(1, k * 1.4)); rim.intensity = 1.5 + 5 * k; }
  const sp = bike.speed / MAX_SPEED;
  blur.uniforms.uAmount.value = BLUR * sp * sp * (0.6 + 0.4 * sp) * smooth(GOAL_Z + 45, GOAL_Z + 85, z) * (1 - 0.9 * place.glance) * (HOMING.value ? HAZE.blur : 1); // none at the viewpoint: it would draw out the lit poles there into walls; and little while the rider looks at the shrine, so that its name can be read
  blur.uniforms.uAspect.value = camera.aspect;
}
