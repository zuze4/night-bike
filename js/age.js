// Makes a surface old: rain streaks, dirt in patches, dust on what faces up, moss, peeled paint and rust.
// It is worked out from where a point lies on the object, so it needs no pictures and has no seams.

const NOISE = `
  varying vec3 vOld, vOldN;
  float oldHash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float oldNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(oldHash(i), oldHash(i + vec3(1, 0, 0)), f.x), mix(oldHash(i + vec3(0, 1, 0)), oldHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(oldHash(i + vec3(0, 0, 1)), oldHash(i + vec3(1, 0, 1)), f.x), mix(oldHash(i + vec3(0, 1, 1)), oldHash(i + vec3(1)), f.x), f.y), f.z); }
`;
const v3 = a => `vec3(${a.map(v => v.toFixed(4)).join(', ')})`, f = v => v.toFixed(3);
// size: how large the patches are, in metres; the rest from 0 (none) to 1. under: the colour below the paint. shade: how much of its colour the place keeps (for dust, moss and rust)
export function aged(m, { size = 1, dirt = 0.6, streaks = 0.5, dust = 0, moss = 0, peel = 0, rust = 0, under = [0.2, 0.18, 0.15], shade = 1 } = {}) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(), own = JSON.stringify([size, dirt, streaks, dust, moss, peel, rust, under, shade]);
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.vertexShader = 'varying vec3 vOld, vOldN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOld = position; vOldN = normal;');
    s.fragmentShader = NOISE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 op = vOld * ${f(1 / size)} + 17.3; float up = normalize(vOldN).y, o1 = oldNoise(op * 2.3), o2 = oldNoise(op * 7.9), o3 = oldNoise(op * 31.0), patchy = o1 * 0.55 + o2 * 0.3 + o3 * 0.15, worn = 0.0;
      float bare = ${f(peel)} > 0.0 ? smoothstep(-0.012, 0.012, patchy - ${f(0.68 - 0.24 * peel)}) : 0.0, lip = bare * (1.0 - smoothstep(0.012, 0.05, patchy - ${f(0.68 - 0.24 * peel)}));
      diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(under)} * (0.7 + 0.6 * o3), bare * 0.92) * (1.0 - 0.55 * lip); // the paint has come off; its edge throws a small shadow
      float run = oldNoise(vec3(op.x * 11.0, op.y * 0.8, op.z * 11.0)) * 0.7 + oldNoise(vec3(op.x * 27.0, op.y * 1.7, op.z * 27.0)) * 0.3; // what rain has washed down
      diffuseColor.rgb *= 1.0 - ${f(streaks * 0.85)} * smoothstep(0.45, 0.75, run) * (1.0 - abs(up));
      diffuseColor.rgb *= 1.0 - ${f(dirt * 0.8)} * smoothstep(0.62, 0.3, patchy); diffuseColor.rgb *= 1.0 - ${f(dirt * 0.35)} * smoothstep(0.55, 0.8, o3);
      float red = ${f(rust)} * smoothstep(0.5, 0.64, o1 * 0.35 + o2 * 0.4 + o3 * 0.25 + 0.12 * (run - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.085, 0.03, 0.012), vec3(0.2, 0.078, 0.026), o3) * ${f(shade)}, red);
      float green = ${f(moss)} * smoothstep(0.42, 0.68, o1 * 0.5 + o2 * 0.5 + 0.22 * max(up, 0.0)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.018, 0.026, 0.01), vec3(0.055, 0.075, 0.024), o3) * ${f(shade)}, green);
      float grey = ${f(dust)} * smoothstep(0.35, 0.95, up + 0.5 * (o2 - 0.5)) * (0.55 + 0.45 * o2) + ${f(dust * 0.16)} * smoothstep(0.35, 0.75, o2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.18, 0.15) * ${f(shade)}, grey);
      worn = max(max(bare, red), max(green, grey));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(max(roughnessFactor, 0.55), 0.95, worn);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - worn;');
  };
  m.customProgramCacheKey = () => key + own;
  return m;
}
