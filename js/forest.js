// A forest that looks photographed, on the way by day (?forest=old shows the one before). Three depths, all grown in Blender from the photographed leaves and bark (design/blender/forest.py):
// beside the road real plants with finer boughs (js/night.js, `branchTex` in js/assets.js) and mossy stones; behind them whole trees that are pictures turned towards the rider, one behind the other, so that they slide past each other; at the back one picture of forest (js/jungle.js).
// And sunlight in patches, as it falls through leaves, on whatever is lit.
import * as THREE from 'three';
import { MOBILE, THICK, FOREST, WOODS, FOREST_LIT, BACK, FLIP, GOAL_Z, GATE_Z, GLSL, NOISE, LEAFY, rand, smooth } from './config.js';
import { scene, strip, sun, renderer } from './core.js';
import { BEND } from './route.js';
import { R, wrapped, NO_MIRROR } from './night.js';
import { cutouts, tex } from './assets.js';

// ---------- config (metres) ----------
const STAND = { n: MOBILE ? 130 : 250, patch: 240, from: 11.5, to: 34, near: 8.6, ahead: THICK ? 150 : 226, size: [0.72, 1.12], come: THICK ? [20, 40] : [32, 58] }; // the trees that are pictures: how many in how many metres, how far from the middle of the road; every third stands from `near` on, and shows only as far off as the real plants are not drawn (come)
const DEEP = { from: 12.5, dark: 0.012, lamp: 0.95, far: [8, 58] }; // by night: they stand only behind the real trees, so that nothing in front of those is hidden; how bright they are without the lamp and in it, and between which distances it dies away
const TALL = 22, BELOW = 0.35;             // one picture is so many metres high (half as wide), and its foot stands so deep in the ground
const LIT = 1.5;                           // how bright the pictures are in full sun
export const DAPPLE = { size: 0.34, share: 0.5, sun: 2.7, shade: 0.06, sky: 0.55, far: [45, 120], open: [70, 25] }; // patches of sun: how many to a metre, how much of the ground they cover, how bright in them and between them, how much of the light of the sky comes through the leaves, between which distances they run together, and how far from the gate and the viewpoint they begin
const STONES = { n: MOBILE ? 26 : 54, from: 5.7, to: 11, size: [0.16, 0.75] };

// ---------- sun through leaves: in every lit material, where the light of the sun is worked out ----------
if (FOREST) {
  const C = THREE.ShaderChunk, call = 'getDirectionalLightInfo( directionalLight, directLight );', sky = 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', f = v => v.toFixed(3), D = DAPPLE;
  if (!C.lights_fragment_begin.includes(call) || !C.lights_fragment_begin.includes(sky)) console.warn('three.js has changed: no patches of sun');
  C.fog_pars_fragment += `\n#if defined(USE_FOG) && !defined(NO_BEND)
    uniform vec2 uDapple;
    float dapHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float dapNoise(vec2 p){ vec2 i = floor(p), k = fract(p); k = k * k * (3.0 - 2.0 * k); return mix(mix(dapHash(i), dapHash(i + vec2(1,0)), k.x), mix(dapHash(i + vec2(0,1)), dapHash(i + vec2(1,1)), k.x), k.y); }
    float dapKept = -1.0;
    float dapple(){ if (dapKept >= 0.0) return dapKept; vec2 p = vFogW.xz + uDawn.xz / max(uDawn.y, 0.3) * -vFogW.y; p = mix(p, vec2(-p.x, ${f(-FLIP)} - p.y), uDapple.y);
      float big = dapNoise(p * ${f(D.size)}), small = dapNoise(p * ${f(D.size * 3.7)} + 7.0), lit = smoothstep(0.46, 0.60, big * 0.62 + small * 0.38 + ${f(D.share - 0.5)});
      return dapKept = mix(1.0, mix(mix(${f(D.shade)}, ${f(D.sun)}, lit), 0.8, smoothstep(${f(D.far[0])}, ${f(D.far[1])}, length(vFogV))), uDapple.x); }
  #endif`;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(call, call + '\n#if defined(USE_FOG) && !defined(NO_BEND)\n directLight.color *= dapple();\n#endif').replace(sky, `irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )\n#if defined(USE_FOG) && !defined(NO_BEND)\n * mix(1.0, ${f(D.sky)}, uDapple.x)\n#endif\n;`);
}

// ---------- the trees that are pictures ----------
function trees() {
  const { n, patch } = STAND, ahead = WOODS ? 78 : STAND.ahead, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(TALL / 2, TALL).translate(0, TALL / 2 - BELOW, 0)), a = new Float32Array(n * 4), c = new Float32Array(n * 3), f = v => v.toFixed(2);
  for (let i = 0; i < n; i++) {
    const close = !WOODS && i % 3 === 0, side = Math.random() < 0.5 ? -1 : 1, x = close ? rand(STAND.near, STAND.from) : (WOODS ? DEEP.from : STAND.from) + (STAND.to - STAND.from) * Math.random() ** 1.25;
    a.set([side * x, (i + Math.random()) / n, (close || x < 17 && Math.random() < 0.55 ? Math.floor(rand(4, 8)) : Math.floor(rand(0, 7))) + (Math.random() < 0.5 ? 0 : 8), rand(...STAND.size)], i * 4); // place, which of the eight (8 more: the other way round), size
    const warm = Math.random(), k = rand(0.78, 1.12); c.set([k * (0.9 + 0.22 * warm), k * (0.96 + 0.06 * warm), k * (0.95 - 0.2 * warm)], i * 3);
  }
  const spot = new THREE.InstancedBufferAttribute(a, 4), tone = new THREE.InstancedBufferAttribute(c, 3); g.setAttribute('aPlace', spot); g.setAttribute('aTint', tone); strip(g, spot, tone, patch, 0, ahead);
  const mat = new THREE.MeshBasicMaterial({ map: cutouts.trees, alphaTest: 0.4, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uEyeZ: R.uEyeZ, uBack: BACK, uLit: FOREST_LIT });
    s.vertexShader = 'uniform float uEyeZ; attribute vec4 aPlace; attribute vec3 aTint; varying vec3 vTint; varying float vThere; varying vec2 vSpray;\n' + GLSL + s.vertexShader
      .replace('#include <uv_vertex>', '')
      .replace('#include <begin_vertex>', `
        float z0 = uEyeZ - ${f(ahead)}, zz = z0 + mod(aPlace.y * ${f(patch)} - z0, ${f(patch)}), far = uEyeZ - zz, x = aPlace.x, kind = mod(aPlace.z, 8.0), other = step(7.5, aPlace.z);
        vec2 here = onMap(vec2(x, zz)); float reach = ${f(TALL / 4)} * 0.7;
        float clear = (1.0 - hiding(here.x, here.y)) * (1.0 - max(shrined(here.x, here.y), shrined(here.x - reach, here.y))) * (1.0 - opened(here.x, here.y)) * (1.0 - yard(here.x, here.y)) * (1.0 - step(here.x, 0.0) * smoothstep(0.0, 0.25, valley(here.y))) * step(-6.0, far);
        vThere = smoothstep(${f(ahead)}, ${f(ahead - 30)}, far) * mix(smoothstep(${f(STAND.come[0])}, ${f(STAND.come[1])}, far), 1.0, step(${f(STAND.from)}, abs(x)));
        vec2 to = normalize(vec2(-x, max(far, 0.0) + 7.0)); // it turns to the rider, but never quite edge on to the road
        vec3 transformed = vec3(to.y * position.x, position.y, -to.x * position.x) * aPlace.w * clear + vec3(x, hill(here), zz);
        vMapUv = (vec2(mod(kind, 4.0) + mix(uv.x, 1.0 - uv.x, other) * 0.99 + 0.005, 1.0 - floor(kind / 4.0) + uv.y * 0.995 + 0.002)) * vec2(0.25, 0.5);
        vSpray = position.xy * aPlace.w + aPlace.z * 3.7; vTint = aTint;`);
    s.fragmentShader = 'uniform float uLit; varying vec3 vTint; varying float vThere; varying vec2 vSpray;\n' + NOISE + LEAFY + s.fragmentShader
      .replace('#include <map_fragment>', `if (vThere < 0.02 || vThere < 0.98 && vThere <= 0.12 + 0.76 * leafy(vSpray * 0.35)) discard;
        #include <map_fragment>
        vec2 dots = vMapUv * vec2(textureSize(map, 0)); float level = max(0.0, 0.5 * log2(max(dot(dFdx(dots), dFdx(dots)), dot(dFdy(dots), dFdy(dots))))); diffuseColor.a *= 1.0 + 0.22 * level; // small and far the leaves would thin out
        diffuseColor.rgb *= vTint * ${WOODS ? `(${DEEP.dark.toFixed(3)} + ${DEEP.lamp.toFixed(2)} * fogFar * mistBeam(vFogV) * smoothstep(${DEEP.far[1].toFixed(1)}, ${DEEP.far[0].toFixed(1)}, length(vFogV)))` : `uLit * ${LIT.toFixed(2)}`};`);
  };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.rides = true; m.renderOrder = 0.3; scene.add(m); return m; // after the real plants and before the wall
}

// ---------- mossy stones on the verge ----------
function stones() {
  const kinds = MOBILE ? 2 : 3;
  for (let k = 0; k < kinds; k++) {
    const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), w = [1.3 + 0.5 * k, 2.1, 3.7 - k * 0.4];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const s = v.dot({ x: Math.sin(k * 3 + 1), y: 0.5, z: Math.cos(k * 3) });
      const h = 1 + 0.16 * Math.sin(v.x * w[0] * 2 + k) * Math.sin(v.z * w[1] * 1.6 + 2 * k) + 0.09 * Math.sin(v.y * 5 + v.x * w[2] * 1.7) + 0.05 * Math.sin(v.z * 11 + v.x * 9 + k) - 0.24 * Math.max(0, s - 0.55); // lumps, and one side split off
      p.setXYZ(i, v.x * h * 1.25, Math.max(-0.3, v.y * h * 0.62) + 0.12, v.z * h); uv.setXY(i, (v.x + v.y * 0.4) * 0.55, (v.z - v.y * 0.7) * 0.55);
    }
    g.computeVertexNormals(); const q = g.attributes.normal; // not indexed: round it off by the place of each corner
    const sum = new Map(), key = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; for (let i = 0; i < p.count; i++) { const n = sum.get(key(i)) ?? new THREE.Vector3(); n.x += q.getX(i); n.y += q.getY(i); n.z += q.getZ(i); sum.set(key(i), n); }
    for (let i = 0; i < p.count; i++) { const n = v.copy(sum.get(key(i))).normalize(); q.setXYZ(i, n.x, n.y, n.z); const m = smooth(0.35, 0.8, n.y + 0.25 * Math.sin(p.getX(i) * 7 + k) * Math.sin(p.getZ(i) * 6)), low = smooth(0.25, -0.1, p.getY(i)); col.set([(1 - 0.62 * m) * (1 - 0.5 * low), (1 - 0.38 * m) * (1 - 0.55 * low), (0.92 - 0.74 * m) * (1 - 0.65 * low)], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const n = Math.round(STONES.n / kinds), mat = new THREE.MeshStandardMaterial({ map: tex.asphalt, normalMap: tex.asphalt_n, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 0.9, vertexColors: true }); mat.color.setScalar(2.1);
    wrapped(g, n, 100, 84, mat, i => [(Math.random() < 0.5 ? -1 : 1) * rand(STONES.from, STONES.to), (i + Math.random()) / n, rand(0, 6.28), STONES.size[0] + (STONES.size[1] - STONES.size[0]) * Math.random() ** 2.2], i => [0xffffff, 0xd8d2c4, 0xb9bcb4][i % 3], '', 0).layers.set(NO_MIRROR);
  }
}

export function buildForest() { if (!FOREST && !WOODS) return; trees(); if (FOREST) stones(); for (const k in cutouts) if (cutouts[k]) renderer.initTexture(cutouts[k]); } // the pictures go to the graphics chip while the game loads, not in the first seconds of the ride
export function updateForest(z) { // the patches of sun begin with the sun, and end where the trees do
  if (!FOREST) return;
  const m = BACK.value ? -FLIP - z : z, open = Math.min(smooth(DAPPLE.open[1], DAPPLE.open[0], m - GOAL_Z), smooth(DAPPLE.open[1], DAPPLE.open[0], GATE_Z - m));
  BEND.uDapple.value.set(open * smooth(3.4, 6.5, sun.intensity), BACK.value); FOREST_LIT.value = 0.24 + 0.76 * smooth(3.2, 7.2, sun.intensity);
}
