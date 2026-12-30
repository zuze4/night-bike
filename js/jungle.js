// By day the jungle is always there: green walls of painted trees on both sides of the road, as far as the eye reaches, and one across the end of the view.
// The real plants of js/night.js stand in front of them; far ahead, where those are not drawn, the walls take their place, and the two dissolve into each other, so that nothing grows or pops up. After Thanarat road near km 30: hardly any sky, dense green down to the verge.
import * as THREE from 'three';
import { MOBILE, THICK, DAY, BACK, GLSL, NOISE, LEAFY, FOREST, FOREST_LIT } from './config.js';
import { scene } from './core.js';
import { branchTex, cutouts } from './assets.js';
import { R } from './night.js';

// ---------- config (metres) ----------
const TILE = [36, 18];                     // how much forest one picture holds: wide, high
const STEP = 4;                            // length of one piece of wall
const NEAR = { x: 10.6, wave: 1.5, tall: [1.1, 1.4], from: -20, to: 232, tint: 1.0, come: THICK ? [20, 40] : FOREST ? [32, 58] : [46, 82] };    // the wall in front: how far from the middle of the road, how much it winds, its height as a share of the picture, where it runs; between which distances it takes over from the real plants
const DEEP = { x: 18.5, wave: 2.2, tall: [1.45, 1.8], from: -72, to: 200, tint: 0.5 };                    // the dark inside of the forest, behind the real plants
const END = { at: 229, wide: 72, tall: 1.75, tint: 0.95 };                                                // the wall across the end of the view
const WIDER = [FOREST ? 1.7 : 2.6, 1.7, FOREST ? 1.4 : 1.75];            // how much the picture is drawn out along the wall in front, the deep one and the one across: the first is only seen from far off and at a slant, which squeezes it, and trees would look like cypresses
const CLEAR = 27;                          // round the shrine, the gate and the car park they stand back this far
const LEAN = [[0, 0], [0.16, 0.2], [0.36, 1.1], [0.58, 2.5], [0.8, 3.0], [1, 2.2]];                      // the wall leans out over the verge: share of the height, metres towards the road

// the tops of the trees against the sky: domes of different height, one in every five metres; worked out here, as a picture would lose them far away
const TOPS = `float tops(float z, float who){ float y = 0.0, c = floor(z / 5.0); for (float i = -1.0; i < 1.5; i++) { float k = c + i, a = hash2(vec2(k, who)), b = hash2(vec2(who + 5.0, k)), d = (z - (k + 0.25 + 0.5 * a) * 5.0) / (3.2 + 1.6 * b); y = max(y, (0.62 + 0.2 * b) + 0.17 * sqrt(max(1.0 - d * d, 0.0)) - 0.25 * step(1.0, abs(d))); } return y; }\n`;

// ---------- the picture: trees behind trees, hung with climbers, bushes before them ----------
function paint() {
  const W = MOBILE ? 1024 : 2048, H = W / 2, M = W / TILE[0], c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  let seed = 11; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  // branches in several depths of shade
  const im = branchTex.image, raw = document.createElement('canvas'); raw.width = im.width; raw.height = im.height; raw.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(im.data), im.width, im.height), 0, 0);
  const SHADES = 7, size = MOBILE ? 128 : 256, twig = Array.from({ length: SHADES * 2 }, (_, i) => { const k = document.createElement('canvas'); k.width = k.height = size; const q = k.getContext('2d'), s = i % SHADES / (SHADES - 1), warm = i >= SHADES; q.filter = `brightness(${(0.2 + 0.98 * s).toFixed(2)}) saturate(${(0.9 + 0.2 * s).toFixed(2)})${warm ? ' hue-rotate(-14deg)' : ''}`; q.drawImage(raw, 0, 0, size, size); return k; });
  const put = (x, y, s, a, light) => { const t = twig[Math.round(Math.min(1, Math.max(0, light)) * (SHADES - 1)) + (rnd() < 0.3 ? SHADES : 0)]; for (const o of x < s ? [0, W] : x > W - s ? [0, -W] : [0]) { g.save(); g.translate(x + o, y); g.rotate(a); g.drawImage(t, -s / 2, -s * 0.85, s, s); g.restore(); } };
  const mass = (x, y, rx, ry, n, dark, light, s) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = Math.sqrt(rnd()) * (1 - 0.35 * i / n), dx = Math.cos(a) * r, up = Math.sin(a) * r; put(((x + dx * rx) * M + W) % W, H - (y + up * ry) * M, s * rnd(0.75, 1.25) * M, dx * 1.0 + rnd(-0.5, 0.5), dark + (light - dark) * (0.5 + 0.5 * up) * (0.55 + 0.45 * i / n) + rnd(-0.08, 0.08)); } }; // from the outside in, lit from above
  const trunk = (x, h, w, l) => { const v = g.createLinearGradient((x - w) * M, 0, (x + w) * M, 0); v.addColorStop(0, `rgb(${20 * l},${19 * l},${15 * l})`); v.addColorStop(0.45, `rgb(${70 * l},${66 * l},${54 * l})`); v.addColorStop(1, `rgb(${16 * l},${16 * l},${13 * l})`); g.strokeStyle = v; g.lineWidth = w * M; g.beginPath(); g.moveTo(x * M, H); g.quadraticCurveTo((x + rnd(-0.5, 0.5)) * M, H - h * 0.5 * M, (x + rnd(-0.6, 0.6)) * M, H - h * M); g.stroke(); };
  // the dark behind everything
  g.fillStyle = '#0c130a'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, 0); g.lineTo(W, H); g.fill();
  for (let i = 0; i < 13; i++) mass((i + rnd(0.1, 0.9)) / 13 * TILE[0], rnd(9.2, 13.4), rnd(2.0, 3.2), rnd(1.6, 2.4), 46, 0.1, 0.55, 2.0);
  for (let i = 0; i < 16; i++) mass((i + rnd(0.1, 0.9)) / 16 * TILE[0], rnd(13.5, 17.5), rnd(2.0, 3.0), rnd(1.6, 2.4), 40, 0.2, 0.7, 1.9);
  for (let i = 0; i < 15; i++) trunk((i + rnd(0.2, 0.8)) / 15 * TILE[0], rnd(9, 13), rnd(0.22, 0.5), rnd(0.55, 1.1));
  for (let i = 0; i < 9; i++) mass((i + rnd(0.1, 0.9)) / 9 * TILE[0], rnd(10.4, 14.6), rnd(2.0, 3.1), rnd(1.5, 2.2), 48, 0.18, 0.86, 1.8);
  for (let i = 0; i < 16; i++) mass((i + rnd(0.1, 0.9)) / 16 * TILE[0], rnd(5.4, 8.6), rnd(1.5, 2.6), rnd(1.6, 2.6), 36, 0.08, 0.7, 1.6);
  for (let i = 0; i < 12; i++) { const x = (i + rnd()) / 12 * TILE[0], top = rnd(8, 12.5), w = rnd(0.5, 1.0); for (let y = top; y > rnd(1, 3); y -= 0.42) put((x + rnd(-w, w)) * M, H - y * M, rnd(1.0, 1.5) * M, Math.PI + rnd(-0.7, 0.7), 0.3 + 0.4 * y / top + rnd(-0.12, 0.12)); } // climbers hang down like curtains
  for (let i = 0; i < 20; i++) mass((i + rnd(0.1, 0.9)) / 20 * TILE[0], rnd(1.4, 3.8), rnd(1.3, 2.2), rnd(1.2, 1.9), 30, 0.1, 0.92, 1.35);
  for (let i = 0; i < 26; i++) mass((i + rnd(0.1, 0.9)) / 26 * TILE[0], rnd(0.1, 0.9), rnd(0.9, 1.6), rnd(0.6, 1.1), 14, 0.2, 1, 0.95);
  const d = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4); // upside down, as textures are
  for (let y = 0; y < H; y++) for (let x = 0, i = (H - 1 - y) * W * 4, j = y * W * 4; x < W; x++, i += 4, j += 4) { const a = d[i + 3]; out[j] = d[i]; out[j + 1] = d[i + 1]; out[j + 2] = d[i + 2]; out[j + 3] = 255; }
  const t = new THREE.DataTexture(out, W, H); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// ---------- the walls: pieces that stay where they are in the world and are handed on ahead as the rider goes ----------
function walls() {
  const pos = [], kind = [], ids = [], rows = LEAN.length; // position: side or place across, share of the height, metres ahead; kind: 0 front, 1 deep, 2 across the end
  const strip = (n, at, k) => { const base = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j < rows; j++) { pos.push(...at(i, LEAN[j][0])); kind.push(k, LEAN[j][1]); } for (let i = 0; i < n; i++) for (let j = 0; j < rows - 1; j++) { const a = base + i * rows + j, b = a + rows; ids.push(a, b, a + 1, b, b + 1, a + 1); } };
  for (const s of [-1, 1]) for (const [w, k] of [[NEAR, 0], [DEEP, 1]]) strip((w.to - w.from) / STEP, (i, y) => [s, y, -(w.from + i * STEP)], k);
  strip(Math.round(END.wide * 2 / STEP), (i, y) => [i * STEP - END.wide, y, -END.at], 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(ids); return g;
}
export function buildJungle() {
  if (!DAY) return;
  const map = cutouts.wall ?? paint(), mat = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }), f = v => v.toFixed(3);
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uEyeZ: R.uEyeZ, uBack: BACK, uLit: FOREST_LIT });
    s.vertexShader = 'uniform float uEyeZ; attribute vec2 aKind; varying vec3 vTint, vAt; varying float vThere, vHigh; varying vec2 vTurned;\n' + GLSL + 'float stands(float side, float z){ vec2 w = onMap(vec2(side * 9.0, z)); return max(max(shrined(w.x, w.y), yard(w.x, w.y)), opened(w.x, w.y)); }\n' + s.vertexShader
      .replace('#include <uv_vertex>', '')
      .replace('#include <beginnormal_vertex>', `
        float across = step(1.5, aKind.x), deep = step(0.5, aKind.x) - across, wider = mix(mix(${f(WIDER[0])}, ${f(WIDER[1])}, deep), ${f(WIDER[2])}, across), side = sign(position.x + 0.001);
        float zz = mix(floor(uEyeZ / ${f(STEP)}) * ${f(STEP)}, uEyeZ, across) + position.z;
        float winds = gnoise(vec2(zz * 0.055, side * 7.0 + deep * 31.0)) * 2.0 - 1.0, rises = gnoise(vec2(zz * 0.09 + 50.0, side * 3.0 + deep * 17.0));
        float off = mix(${f(NEAR.x)} + ${f(NEAR.wave)} * winds, ${f(DEEP.x)} + ${f(DEEP.wave)} * winds, deep);
        float open = stands(side, zz);
        off = mix(off, max(off, ${f(CLEAR)} + 2.0 * winds), open);
        vec3 root = vec3(mix(side * off, position.x, across), 0.0, zz); vec2 here = onMap(root.xz); root.y = hill(here) - 0.3;
        float tall = ${f(TILE[1])} * mix(mix(mix(${f(NEAR.tall[0])}, ${f(NEAR.tall[1])}, rises), mix(${f(DEEP.tall[0])}, ${f(DEEP.tall[1])}, rises), deep), ${f(END.tall)}, across);
        vec3 objectNormal = normalize(vec3(-side * 0.55 * (1.0 - across), 0.75, 0.45));`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = root + vec3(-side * aKind.y * (1.0 - across), position.y * tall, 0.0);
        vMapUv = vec2((mix(zz * side, position.x, across) / wider + deep * 13.0) / ${f(TILE[0])}, position.y * 0.985 + 0.004);
        vTurned = vec2(root.x / wider / ${f(TILE[0])}, (1.0 - across) * smoothstep(0.5, 1.3, abs(stands(side, zz + 3.0) - stands(side, zz - 3.0)) * ${f(CLEAR - NEAR.x)} / 6.0)); // where the wall turns off sideways the picture runs along that way, or it would be drawn out into streaks
        float hue = gnoise(vec2(root.z * 0.045 + side * 9.0, root.x * 0.05 + deep * 5.0));
        vTint = mix(vec3(0.78, 0.92, 0.62), vec3(1.12, 1.1, 0.72), hue) * (0.85 + 0.35 * gnoise(vec2(zz * 0.13, side * 11.0))) * mix(mix(${f(NEAR.tint)}, ${f(DEEP.tint)}, deep), ${f(END.tint)}, across);
        vAt = vec3(mix(zz, position.x + 300.0, across) / wider, position.y, aKind.x * 7.0 + side * 3.0 + 20.0);
        vThere = mix(smoothstep(${f(NEAR.come[0])}, ${f(NEAR.come[1])}, uEyeZ - zz), 1.0, max(max(deep, across), open));
        vHigh = 1.0 - step(here.x, 0.0) * smoothstep(0.0, 0.25, ${FOREST ? 'max(valley(here.y), max(valley(here.y - 34.0), valley(here.y + 34.0)))' : 'valley(here.y)'}); // the view is open at km 30; with js/forest.js trees hide where the wall ends`);
    s.fragmentShader = 'uniform float uLit; varying vec3 vTint, vAt; varying float vThere, vHigh; varying vec2 vTurned;\n' + NOISE + LEAFY + TOPS + s.fragmentShader
      .replace('#include <map_fragment>', `float leaf = leafy(vec2(vAt.x, vAt.y * ${f(TILE[1])}) + vAt.z); if (vThere < 0.02 || vThere < 0.98 && vThere < 0.12 + leaf * 0.76 || vAt.y > tops(vAt.x, vAt.z) * mix(0.4, 1.0, vThere) * vHigh + (leaf - 0.5) * 0.14 * vHigh || vHigh < 0.03) discard;\ndiffuseColor *= mix(texture2D(map, vMapUv), texture2D(map, vec2(vTurned.x, vMapUv.y)), vTurned.y);\ndiffuseColor.rgb *= vTint * uLit;`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.5, 1.65, 0.7) * uDawn.w * (0.3 + 1.6 * pow(max(dot(normalize(vFogV) * mat3(viewMatrix), uDawn.xyz), 0.0), 2.0));');
  };
  const m = new THREE.Mesh(walls(), mat); m.frustumCulled = false; m.userData.rides = true; m.renderOrder = 0.4; scene.add(m); // after the plants, which hide much of it
}
