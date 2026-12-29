// NOT IN THE GAME at the moment: two flat shadows of Thai dancers that move very slowly and thin away when the rider comes near.
// To bring them back: call buildDancers() once and updateDancers(dt, z) every frame from js/shrine.js, and set DANCERS below.
import * as THREE from 'three';
import { SHRINE_Z, smooth, hill } from './config.js';
import { scene, U } from './core.js';
import { BEND, BEND_GLSL } from './route.js';

const DANCERS = [[8.4, 14.5], [10.6, 13.6]]; // x from the road centre, z from the shrine
const PACE = 0.3, FADE = [12, 22], SEEN = 85; // speed; gone at the first distance, whole at the second, and first seen at SEEN
const dance = { value: 0 }, shown = { value: 0 };

// ---------- the dancers: flat shadows that always face the rider, drawn from bones that move ----------
let dancers;
export function buildDancers() {
  const n = DANCERS.length, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1.9, 2.5).translate(0, 1.18, 0)), a = new Float32Array(n * 4);
  DANCERS.forEach(([x, z], i) => a.set([x, hill(x, SHRINE_Z + z), SHRINE_Z + z, i], i * 4));
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  dancers = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...BEND, uDance: dance, uShown: shown, uTime: U.uTime },
    vertexShader: BEND_GLSL + `attribute vec4 aAt; uniform float uDance; varying vec2 vP; varying float vFar, vId;
      varying vec4 vHead, vElbow, vHand, vTip; varying vec3 vHip; // left in xy, right in zw
      void main(){ vec4 mv = viewMatrix * vec4(roadBend(aAt.xyz), 1.0); mv.xy += position.xy; vP = position.xy; vFar = -mv.z; vId = aAt.w;
        float t = uDance * 0.62 - aAt.w * 0.09, k = smoothstep(-0.55, 0.55, sin(t)), sway = 0.055 * sin(t), dip = 0.045 * (0.5 - 0.5 * cos(t * 2.0));
        vHip = vec3(sway, 0.90 - dip, dip);
        vec2 neck = vec2(-sway * 0.4, 1.36 - dip); vHead = vec4(neck, neck + vec2(-0.045 * sin(t), 0.155));
        // one arm is raised with the hand turned out by the brow, the other low before the waist; then they change over
        vec2 eU = vec2(0.40, 1.26), hU = vec2(0.52, 1.55), tU = vec2(0.70, 1.68), eL = vec2(0.33, 1.07), hL = vec2(0.50, 0.94), tL = vec2(0.66, 1.05);
        vec2 off = vec2(0.0, -dip); float w = 0.018 * sin(uDance * 1.24);
        vec2 el = mix(eU, eL, k), er = mix(eL, eU, k), hl = mix(hU, hL, k), hr = mix(hL, hU, k), tl = mix(tU, tL, k), tr = mix(tL, tU, k);
        vElbow = vec4(-el.x, el.y, er.x, er.y) + off.xyxy; vHand = vec4(-hl.x, hl.y + w, hr.x, hr.y - w) + off.xyxy; vTip = vec4(-tl.x, tl.y + w * 2.0, tr.x, tr.y - w * 2.0) + off.xyxy;
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uShown, uTime; varying vec2 vP; varying float vFar, vId; varying vec4 vHead, vElbow, vHand, vTip; varying vec3 vHip;
      float bone(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 v = p - a, d = b - a; float h = clamp(dot(v, d) / dot(d, d), 0.0, 1.0); return length(v - d * h) - mix(ra, rb, h); }
      float join(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
      float arm(vec2 p, vec2 s, vec2 e, vec2 h, vec2 t){ float d = join(bone(p, s, e, 0.040, 0.030), bone(p, e, h, 0.030, 0.018), 0.03);
        vec2 f = t - h, q = vec2(-f.y, f.x) * sign(t.x); // long nails, bent back and spread
        d = min(d, bone(p, h, h + f * 0.42, 0.021, 0.018));
        for (int i = 0; i < 4; i++) { float a = (float(i) - 1.2) * 0.26; vec2 m = h + f * 0.40, n = m + f * 0.42 + q * a, o = n + f * 0.42 + q * (a * 1.3 + 0.30); d = min(d, min(bone(p, m, n, 0.008, 0.006), bone(p, n, o, 0.006, 0.0015))); }
        return d - 0.0; }
      void main(){ vec2 p = vP; float wob = 0.006 * sin(p.y * 21.0 + uTime * 0.9 + vId * 2.0); p.x += wob;
        vec2 hip = vHip.xy, neck = vHead.xy, head = vHead.zw, chest = mix(hip, neck, 0.62);
        float d = join(bone(p, hip, chest, 0.115, 0.100), bone(p, chest, neck + vec2(0.0, -0.05), 0.118, 0.060), 0.06);
        d = join(d, bone(p, chest + vec2(-0.115, 0.08), chest + vec2(0.115, 0.08), 0.055, 0.055), 0.05);
        d = join(d, bone(p, neck + vec2(0.0, -0.06), head, 0.034, 0.034), 0.03);
        // the long tight skirt, with its pleats standing out at the hem
        vec2 knee = vec2(hip.x * 0.2 + vHip.z * 1.2, 0.50), hem = vec2(0.0, 0.06);
        d = join(d, bone(p, hip, knee, 0.150, 0.118), 0.05); d = join(d, bone(p, knee, hem, 0.118, 0.150), 0.05);
        d = min(d, bone(p, hem + vec2(0.05, 0.10), hem + vec2(0.25, 0.0), 0.06, 0.012));
        d = min(d, bone(p, chest + vec2(-0.10, 0.10), vec2(hip.x - 0.26, 0.34), 0.030, 0.052)); // sash over the shoulder
        d = min(d, min(bone(p, chest + vec2(0.13, 0.12), chest + vec2(0.205, 0.17), 0.035, 0.004), bone(p, chest + vec2(-0.13, 0.12), chest + vec2(-0.205, 0.17), 0.035, 0.004))); // winged shoulders
        // face and the tall tiered crown
        vec2 up = normalize(head - neck), side = vec2(up.y, -up.x); d = min(d, bone(p, head, head + up * 0.05, 0.072, 0.078));
        d = min(d, bone(p, head + up * 0.07, head + up * 0.17, 0.094, 0.066)); d = min(d, bone(p, head + up * 0.17, head + up * 0.28, 0.056, 0.030)); d = min(d, bone(p, head + up * 0.26, head + up * 0.56, 0.024, 0.002));
        d = min(d, bone(p, head + up * 0.095 - side * 0.1, head + up * 0.095 + side * 0.1, 0.013, 0.013)); d = min(d, bone(p, head + up * 0.185 - side * 0.068, head + up * 0.185 + side * 0.068, 0.010, 0.010));
        for (int s = -1; s <= 1; s += 2) d = min(d, bone(p, head + side * 0.085 * float(s) + up * 0.02, head + side * 0.125 * float(s) + up * 0.17, 0.018, 0.002));
        d = min(d, arm(p, chest + vec2(-0.125, 0.085), vElbow.xy, vHand.xy, vTip.xy)); d = min(d, arm(p, chest + vec2(0.125, 0.085), vElbow.zw, vHand.zw, vTip.zw));
        float soft = 0.010 + vFar * 0.0004, body = smoothstep(soft, -soft, d), aura = exp(-max(d, 0.0) * 16.0) * 0.20;
        float feet = smoothstep(-0.05, 0.55, vP.y), a = (body * 0.86 + aura * (1.0 - body)) * mix(0.25, 1.0, feet) * uShown * exp(-max(0.0, vFar - 26.0) * 0.022);
        if (a < 0.004) discard;
        float rim = smoothstep(-0.022, 0.0, d) * body;
        gl_FragColor = vec4(vec3(0.004, 0.005, 0.006) + vec3(0.09, 0.055, 0.025) * rim, a); }` }));
  dancers.frustumCulled = false; dancers.visible = false; dancers.renderOrder = 7;
  scene.add(dancers);
}

export function updateDancers(dt, z) {
  const d = z - SHRINE_Z, near = d - DANCERS[0][1];
  dancers.visible = d > 0 && d < SEEN + 20;
  shown.value = smooth(FADE[0], FADE[1], near) * smooth(SEEN, SEEN - 25, near);
  dance.value += dt * PACE * smooth(FADE[1] - 4, FADE[1] + 10, near); // they stop, and look, before they go
}
