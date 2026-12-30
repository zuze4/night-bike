// Photographed surfaces and scanned plants for the night road (assets, all CC0), and the shapes built around them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOBILE, FOREST, WOODS } from './config.js';
import { renderer } from './core.js';
import { getFile, getPicture } from './load.js';
import { boneLines } from './hand.js';

const loader = new THREE.TextureLoader();
const load = async (name, colour = true) => {
  const at = await getPicture(name + '.webp'), t = await loader.loadAsync(at);
  URL.revokeObjectURL(at);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = MOBILE ? 2 : 8;
  return t;
};
const PICTURES = ['asphalt', 'cedar', 'bark', 'litter', 'leather', 'fern', 'shrub', 'sorrel', 'weed'];
const PLANTS = FOREST || WOODS ? 'plants-day' : 'plants'; // with fewer triangles (design/blender/plants.py)
export const tex = {};
const [bin, list] = await Promise.all([
  getFile(PLANTS + '.bin'), getFile(PLANTS + '.json').then(b => JSON.parse(new TextDecoder().decode(b))),
  ...PICTURES.flatMap(n => [load(n).then(t => { tex[n] = t; }), load(n + '_n', false).then(t => { tex[n + '_n'] = t; })]),
  ...['leaves', 'fallen'].map(n => load(n).then(t => { tex[n] = t; })),
]);

// scanned plants: { fern: [geometry, ...], shrub, sorrel, weed }, feet at 0, real size in metres
export const plants = {};
for (const k in list) plants[k] = list[k].map(e => {
  const p = new Int16Array(bin, e.p, e.n * 3), m = new Int8Array(bin, e.m, e.n * 3), u = new Uint16Array(bin, e.u, e.n * 2), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, v => v / 32767 * e.s), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(m, v => v / 127), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(u, (v, i) => i % 2 ? 1 - v / 65535 : v / 65535), 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, e.x, e.i), 1));
  return g;
});

// pictures drawn in Blender (js/forest.js): the colour, and the outline from a second picture; put together by hand, as a canvas forgets the colour of what cannot be seen
const pixels = async (name, W, H) => { const at = await getPicture(name + '.webp'), im = await new THREE.ImageLoader().loadAsync(at), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); URL.revokeObjectURL(at); return g.getImageData(0, 0, W, H).data; };
async function cutout(name, W, H, outline = true) {
  const [a, b] = await Promise.all([pixels(name, W, H), outline ? pixels(name + '-a', W, H) : null]); if (b) for (let i = 0; i < a.length; i += 4) a[i + 3] = b[i];
  const t = new THREE.DataTexture(new Uint8Array(a.buffer), W, H); t.flipY = true; t.wrapS = outline ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export const cutouts = {};
if (FOREST) { const k = MOBILE ? 2 : 1; [cutouts.spray, cutouts.trees, cutouts.wall] = await Promise.all([cutout('forest-spray', 1024 / k, 1024 / k), cutout('forest-trees', 2048 / k, 2048 / k), cutout('forest-wall', 2048 / k, 1024 / k, false).catch(() => null)]); }
if (WOODS) { const k = MOBILE ? 2 : 1; [cutouts.spray, cutouts.trees] = await Promise.all([cutout('forest-spray', 1024 / k, 1024 / k), cutout('forest-trees', 2048 / k, 2048 / k)]); }

// a leafy branch composed from the photographed single leaves
export const branchTex = cutouts.spray ?? (() => {
  const S = MOBILE ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }), im = tex.leaves.image, k = S / 1024, cell = im.width / 3;
  let seed = 5; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  g.scale(k, k); g.lineCap = 'round';
  const twigs = [];
  for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * 0.27, L = rnd(330, 470) * (1 - Math.abs(i - 5) * 0.035); twigs.push([512, 830 - Math.abs(i - 5) * 12, a, L]); }
  for (const [x, y, a, L] of twigs) { g.strokeStyle = '#3a2d1f'; g.lineWidth = 7; g.beginPath(); g.moveTo(512, 1010); g.quadraticCurveTo(x, y - 60, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  const leaves = [];
  for (const [x, y, a, L] of twigs) for (let j = 0; j < 15; j++) { const t = 0.15 + j / 15 * 0.95, s = j % 2 ? 1 : -1; leaves.push([x + Math.cos(a) * L * t, y + Math.sin(a) * L * t, a + s * rnd(0.5, 1.2)]); }
  leaves.sort(() => rnd(-1, 1));
  leaves.forEach(([x, y, a], i) => {
    const w = rnd(62, 92), q = i % 9;
    g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.scale(rnd(0.55, 1), 1);
    g.filter = `brightness(${(0.45 + 0.6 * i / leaves.length + rnd(-0.08, 0.08)).toFixed(2)})`;
    g.drawImage(im, (q % 3) * cell, Math.floor(q / 3) * cell, cell, cell, -w / 2, -w, w, w); // the stalk end sits on the twig
    g.restore();
  });
  const d = g.getImageData(0, 0, S, S), px = d.data;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 8) { px[i] = 38; px[i + 1] = 58; px[i + 2] = 22; } // no dark fringe
  const t = new THREE.DataTexture(new Uint8Array(px.buffer), S, S);
  t.flipY = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
})();

const v = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1), quat = new THREE.Quaternion();
export function clump(cards, size) { // branches pointing out of a ball about 1 unit in radius
  const parts = [];
  for (let i = 0; i < cards; i++) {
    const y = 1 - 1.75 * (i + 0.5) / cards, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y));
    const g = new THREE.PlaneGeometry(size, size, 1, 2).translate(0, size * 0.42, 0), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) p.setZ(j, -0.14 * p.getY(j) ** 2); // the tips droop
    g.rotateX(-0.9 + (i % 3) * 0.35).rotateZ((i % 5 - 2) * 0.25);
    g.applyQuaternion(quat.setFromAxisAngle(v.set(0, 1, 0), a)).rotateX(0).translate(Math.sin(a) * r * 0.25, y * 0.55, Math.cos(a) * r * 0.25);
    const n = g.attributes.normal;
    for (let j = 0; j < p.count; j++) { v.set(p.getX(j), p.getY(j) + 0.3, p.getZ(j)).normalize(); n.setXYZ(j, v.x, v.y, v.z); }
    parts.push(g);
  }
  return mergeGeometries(parts);
}
const FROND = [[0.08, 0.27, 0.1, 0.92], [0.31, 0.47, 0.03, 0.77], [0.68, 0.86, 0.1, 0.84]]; // where the fern photo holds whole fronds: left, right, top, bottom
export function fernCards(n) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const [l, r, t, b] = FROND[i % 3], g = new THREE.PlaneGeometry(0.34, 1.15, 1, 4).translate(0, 0.575, 0), p = g.attributes.position, uv = g.attributes.uv;
    for (let j = 0; j < p.count; j++) { uv.setXY(j, l + uv.getX(j) * (r - l), 1 - (b + uv.getY(j) * (t - b))); const y = p.getY(j); p.setZ(j, 0.5 * y * y); p.setY(j, y - 0.28 * y * y); }
    g.rotateX(0.25 + (i % 4) * 0.13).rotateY(i * 2.39996);
    parts.push(g);
  }
  const g = mergeGeometries(parts), n2 = g.attributes.normal, p = g.attributes.position;
  for (let j = 0; j < p.count; j++) { v.set(p.getX(j), p.getY(j) + 0.35, p.getZ(j)).normalize(); n2.setXYZ(j, v.x, v.y, v.z); }
  return g;
}
export function bole(height, foot, top, around, rows, branches = 0) { // a trunk with flared roots, and limbs near the crown
  const parts = [], tube = (len, r, seg, n, lean) => {
    const g = new THREE.CylinderGeometry(1, 1, len, seg, n, true).translate(0, len / 2 - 0.35, 0), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = r(y, a);
      p.setXYZ(i, Math.cos(a) * k + lean * Math.sin(y * 0.23), y, Math.sin(a) * k + lean * 0.7 * Math.sin(y * 0.31 + 1));
      uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(foot * 6)), y / 2.4);
    }
    g.computeVertexNormals();
    return g;
  };
  parts.push(tube(height, (y, a) => { const f = Math.exp(-Math.max(0, y) * 1.7); return THREE.MathUtils.lerp(foot, top, Math.max(0, y) / height) * (1 + 0.05 * Math.sin(a * 3 + y)) + foot * f * (0.45 + 0.4 * Math.max(0, Math.sin(a * 5 + 1))); }, around, rows, 0.22));
  for (let i = 0; i < branches; i++) {
    const g = tube(2.9, y => THREE.MathUtils.lerp(0.085, 0.02, Math.max(0, y) / 2.9), 5, 3, 0.1);
    parts.push(g.rotateX(0.95).rotateY(i * 2.4 + 0.6).translate(0, height * (0.55 + i * 0.075), 0));
  }
  return mergeGeometries(parts);
}
export function fallenLeaves() { // eight different leaves, gently curled, one geometry each
  return Array.from({ length: 8 }, (_, i) => {
    const x = (i % 4) / 4, y = i < 4 ? 0 : 0.5, g = new THREE.PlaneGeometry(0.17, 0.17 * 1.15, 2, 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let j = 0; j < p.count; j++) { uv.setXY(j, x + 0.005 + uv.getX(j) * 0.2, 1 - (y + 0.3 - uv.getY(j) * 0.3)); p.setZ(j, 1.7 * p.getX(j) ** 2 + 1.1 * p.getY(j) ** 2); }
    g.rotateX(-Math.PI / 2);
    g.attributes.normal.array.fill(0); for (let j = 0; j < p.count; j++) g.attributes.normal.setY(j, 1);
    return g;
  });
}

// ---------- bumps from a height worked out in the shader ----------
export const BUMP = `
  vec3 bumped(vec3 N, vec3 P, float h, float k){ vec3 a = dFdx(P), b = dFdy(P), r1 = cross(b, N), r2 = cross(N, a); float det = dot(a, r1);
    return normalize(abs(det) * N - k * sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }
`;
// leather or cloth over a shape that has no texture coordinates
export function covered(mat, kind) {
  mat.onBeforeCompile = s => {
    s.uniforms.tLeather = { value: tex.leather };
    s.vertexShader = 'varying vec3 vO, vON;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vON = normal;');
    s.fragmentShader = 'varying vec3 vO, vON; uniform sampler2D tLeather;\n' + BUMP + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 w3 = pow(abs(normalize(vON)), vec3(4.0)); w3 /= w3.x + w3.y + w3.z;
        ` + (kind === 'leather' ? `vec3 q3 = vO * 9.0;
        vec3 lea = texture2D(tLeather, q3.zy).rgb * w3.x + texture2D(tLeather, q3.xz).rgb * w3.y + texture2D(tLeather, q3.xy).rgb * w3.z;
        float hgt = dot(lea, vec3(0.333)); float grey = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
        diffuseColor.rgb = mix(vec3(grey), diffuseColor.rgb, 0.8) * clamp(hgt / 0.085, 0.25, 1.9);` : `vec3 q3 = vO * 900.0;
        float hgt = (sin(q3.x) * sin(q3.y) + sin(q3.y + q3.z) * sin(q3.z - q3.x)) * 0.25 + 0.5;
        diffuseColor.rgb *= 0.72 + 0.45 * hgt;`))
      .replace('#include <normal_fragment_maps>', `normal = bumped(normal, -vViewPosition, hgt, ${kind === 'leather' ? '0.006' : '0.0004'});`);
  };
  mat.customProgramCacheKey = () => kind;
  return mat;
}
// The black riding glove: soft leather that creases at the joints, with a red bone printed along every bone of the hand.
export function skeletonGlove(mat, bones = boneLines()) { // bones: [from, to, middle] on the skin of the glove
  const n = bones.length;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tLeather: { value: tex.leather }, uA: { value: bones.map(b => b[0]) }, uB: { value: bones.map(b => b[1]) }, uM: { value: bones.map(b => b[2]) } });
    s.vertexShader = 'varying vec3 vO, vON;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vON = normal;');
    s.fragmentShader = `varying vec3 vO, vON; uniform sampler2D tLeather; uniform vec3 uA[${n}], uB[${n}], uM[${n}];\n` + BUMP + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 n3 = normalize(vON), w3 = pow(abs(n3), vec3(4.0)); w3 /= w3.x + w3.y + w3.z;
        vec3 q3 = vO * 11.0, lea = texture2D(tLeather, q3.zy).rgb * w3.x + texture2D(tLeather, q3.xz).rgb * w3.y + texture2D(tLeather, q3.xy).rgb * w3.z;
        float fine = dot(lea, vec3(0.333)) / 0.085, bone = 0.0, raised = 0.0, crease = 0.0;
        for (int i = 0; i < ${n}; i++) {
          for (int j = 0; j < 2; j++) { // each bone bends once to follow the hand
            vec3 a = j == 0 ? uA[i] : uM[i], ab = (j == 0 ? uM[i] : uB[i]) - a, v = vO - a; float L = length(ab), t = dot(v, ab) / (L * L), k = clamp(t, 0.0, 1.0), along = (k + float(j)) * 0.5;
            vec3 off = v - ab * k; float deep = length(off); off -= n3 * dot(off, n3); // measured along the skin
            float wide = mix(0.0025, 0.0043, pow(abs(along * 2.0 - 1.0), 5.0)), d = length(off);
            float outer = j == 0 ? -t : t - 1.0, cut = 0.0018 * smoothstep(0.0014, 0.0, length(off - ab / L * dot(off, ab / L))) * step(0.0, outer); // the end of a bone has two lobes
            if (deep < 0.0085) { float e = d + cut - wide; bone = max(bone, smoothstep(0.0003, -0.0003, e)); raised = max(raised, smoothstep(0.0009, -0.0009, e)); }
            float past = max(outer, 0.0) * L;
            crease += (1.0 - smoothstep(0.0, 0.0055, past)) * step(0.0001, past) * smoothstep(0.013, 0.005, length(v - ab * t)) * sin(past * 2400.0);
          }
        }
        float worn = smoothstep(0.35, 0.75, fine);
        diffuseColor.rgb *= clamp(fine, 0.35, 1.8);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.58, 0.014, 0.012) * (0.75 + 0.25 * fine), bone * (0.86 + 0.14 * worn));
        float small = 1.0 - smoothstep(0.00025, 0.0011, length(fwidth(vO))); // too fine to see from the saddle: leave it out, or it glitters
        float hgt = fine * 0.085 * small + crease * 0.02 * small + raised * 0.05 * (0.15 + 0.85 * small);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor * (0.8 + 0.25 * fine), 0.34, bone);')
      .replace('#include <normal_fragment_maps>', 'normal = bumped(normal, -vViewPosition, hgt, 0.006);');
  };
  mat.customProgramCacheKey = () => 'skeleton' + n;
  return mat;
}
// what metal and lacquer mirror: dark sky, a pool of lamplight ahead
export function nightGlow() {
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; void main(){ vec3 n = normalize(d);
      vec3 c = mix(vec3(0.010, 0.011, 0.012), vec3(0.030, 0.045, 0.075), smoothstep(-0.1, 0.8, n.y));
      c += vec3(1.5, 1.3, 1.05) * exp(-pow(length(vec2(n.x * 1.1, n.y + 0.12)) / 0.42, 2.0)) * step(n.z, 0.0);
      c += vec3(0.25, 0.32, 0.45) * smoothstep(0.93, 0.98, dot(n, normalize(vec3(0.3, 0.75, -0.5))));
      gl_FragColor = vec4(c, 1.0); }` });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
  const gen = new THREE.PMREMGenerator(renderer), t = gen.fromScene(s, 0.02).texture;
  gen.dispose();
  return t;
}

