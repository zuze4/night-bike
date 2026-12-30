// The things beside the road as Blender made them (design/blender/view.py, holy.py, woods.py, wayside.py): one skin and one set of pictures for each. Where they stand and what they do is in the files that use them. ?things=old: the ones drawn in code.
import * as THREE from 'three';
import { DAY, PARAMS } from './config.js';
import { form, picture } from './rider-baked.js';

export const THINGS = PARAMS.get('things') !== 'old';
export const get = async (name, wanted = true) => { // { parts, geo, material(tone, dress): dress lays the mist or the like on it }
  if (!THINGS || !wanted) return null;
  const [f, map, normalMap, m] = await Promise.all([form(name), picture(name + '-c', true), picture(name + '-n'), picture(name + '-m')]);
  return { parts: f.parts, geo: Object.values(f.parts)[0], map, material: (tone = 1, dress = q => q) => { const q = dress(new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: m, aoMap: m, metalnessMap: m, roughness: 1, metalness: 1 })); q.color.setRGB(...[].concat(tone, tone, tone).slice(0, 3)); return q; } };
};
export function loose(g) { // a part with its own numbers, so that it can be moved and joined with others
  const o = new THREE.BufferGeometry(), id = g.index, n = id.count; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = g.attributes[k], v = new Float32Array(n * s); for (let i = 0; i < n; i++) { const j = id.getX(i); v[i * s] = a.getX(j); v[i * s + 1] = a.getY(j); if (s === 3) v[i * s + 2] = a.getZ(j); } o.setAttribute(k, new THREE.BufferAttribute(v, s)); } return o;
}
// fine grain from a picture that repeats, for what is larger than its own picture can show sharply. per: metres; round: it runs round something that stands (bark), else it follows the picture
export function grained(m, t, n, { per = 0.6, much = 0.6, bumps = 0.8, mean = 0.1, way = 'uv', cut = false } = {}) { // cut: a sawn end has no bark
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(), at = { uv: `vMapUv * ${(1 / per).toFixed(3)}`, y: `vec2(atan(vGrain.x, vGrain.z) * 0.6, vGrain.y) * ${(1 / per).toFixed(3)}`, x: `vec2(atan(vGrain.y - 0.9, vGrain.z) * 0.5, vGrain.x) * ${(1 / per).toFixed(3)}` }[way];
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); s.uniforms.tGrain = { value: t }; s.uniforms.tGrainN = { value: n };
    s.vertexShader = `varying vec3 vGrain; varying float vCut;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvGrain = position; vCut = ${cut ? 'smoothstep(0.9, 0.98, max(normal.x, normal.y * step(1.0, position.x)))' : '0.0'};`);
    s.fragmentShader = 'varying vec3 vGrain; varying float vCut; uniform sampler2D tGrain, tGrainN;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\nvec2 grainAt = ${at}; float grain = dot(texture2D(tGrain, grainAt).rgb, vec3(0.333)); diffuseColor.rgb *= mix(1.0, min(grain * ${(1 / mean).toFixed(2)}, 2.2), ${much.toFixed(2)} * (1.0 - vCut));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal = normalize(normal + tbn * vec3((texture2D(tGrainN, grainAt).xy * 2.0 - 1.0) * ${bumps.toFixed(2)} * (1.0 - vCut), 0.0));`);
  };
  m.customProgramCacheKey = () => key + 'grained' + way + per + much + bumps + cut; return m;
}
