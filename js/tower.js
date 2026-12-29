// Not in the game at the moment: the ride now ends at the km 30 viewpoint (js/viewpoint.js). Call buildTower() from js/road.js to bring it back.
// The smoking tower as it looks on the night road: weathered stone blocks, arched windows, a slate roof and a lamplit door.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GOAL_Z, GLSL } from './config.js';
import { scene, dummy } from './core.js';
import { tex, BUMP } from './assets.js';
import { thin, halo, clearer } from './dread.js';
import { LIT } from './story.js';

// ---------- config (metres; the chimney top stays where the smoke starts) ----------
const HIGH = 96, FOOT = 21.6, HEAD = 15.4;           // the round body
const ROWS = [31, 57.5, 81.5], PER_ROW = 10;         // windows: heights and number round the tower
const WIN = { w: 2.7, h: 6 };
const STONE = [1.9, 0.95], BRICK = [0.95, 0.36], SLATE = [0.8, 0.62]; // block length and height
const radius = y => FOOT + (HEAD - FOOT) * y / HIGH + 1.6 * Math.exp(-y / 3.5);

// kind: 0 stone, 1 brick, 2 slate
function masonry(kind, size) {
  const m = new THREE.MeshStandardMaterial({ roughness: kind === 2 ? 0.42 : 0.72, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.tGrain = { value: tex.asphalt };
    s.vertexShader = 'attribute vec2 aWall; varying vec2 vWall; varying vec3 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = aWall; vT = position;');
    s.fragmentShader = 'varying vec2 vWall; varying vec3 vT; uniform sampler2D tGrain;\n' + GLSL + BUMP + s.fragmentShader
      .replace('#include <color_fragment>', `
        vec2 S = vec2(${size[0].toFixed(3)}, ${size[1].toFixed(3)}), q = vWall / S;
        float row = floor(q.y); q.x += 0.5 * mod(row, 2.0) + 0.22 * (hash2(vec2(row, 3.0)) - 0.5);
        vec2 f = fract(q), e2 = min(f, 1.0 - f) * S; float id = hash2(vec2(floor(q.x), row)), rough = gnoise(vWall * 3.1);
        vec3 g0 = mix(texture2D(tGrain, vWall * 0.31).rgb, texture2D(tGrain, vWall.yx * 0.83).rgb, 0.5); float grain = dot(g0, vec3(0.333)) / 0.13;
        float joint = smoothstep(0.012, ${(size[1] * 0.085).toFixed(3)}, min(e2.x, e2.y) - 0.03 * (rough - 0.4));
        float hgt = ${kind === 2 ? '(1.0 - f.y) * 0.10 + id * 0.02 + joint * 0.02' : 'joint * 0.07 + id * 0.05 + 0.035 * rough'} + grain * 0.012;
        vec3 body = ${['mix(vec3(0.23, 0.205, 0.175), vec3(0.40, 0.36, 0.30), id)', 'mix(vec3(0.20, 0.085, 0.055), vec3(0.33, 0.155, 0.095), id)', 'mix(vec3(0.055, 0.062, 0.075), vec3(0.115, 0.12, 0.13), id)'][kind]};
        body *= (0.45 + 0.55 * grain) * mix(0.32, 1.0, joint);
        float streak = gnoise(vec2(vWall.x * 0.85, vWall.y * 0.05)) * 0.6 + gnoise(vec2(vWall.x * 2.7, vWall.y * 0.11)) * 0.4;
        body *= mix(1.0, 0.42, smoothstep(0.45, 0.8, streak)); // rain has run down here for centuries
        float moss = smoothstep(0.55, 0.85, gnoise(vWall * 0.33) * 0.7 + gnoise(vWall * 1.9) * 0.3 + 0.35 * exp(-vT.y / 9.0));
        body = mix(body, vec3(0.055, 0.075, 0.022) * (0.5 + 0.6 * grain), moss * ${kind === 2 ? '0.35' : '0.75'});
        diffuseColor.rgb = body;`)
      .replace('#include <normal_fragment_maps>', 'normal = bumped(normal, -vViewPosition, hgt, 0.8);')
      .replace('#include <emissivemap_fragment>', `
        float ang = atan(vT.z, vT.x) - 1.5708, R = length(vT.xz), gap = 6.28319 / ${PER_ROW.toFixed(1)}, da = (mod(ang + gap * 0.5, gap) - gap * 0.5) * R, spill = 0.0;
        int at = int(mod(floor(ang / gap + 0.5), ${PER_ROW.toFixed(1)}));
        ${ROWS.map((y, r) => `{ float dy = vT.y - ${y.toFixed(1)}, L[10] = float[10](${LIT.slice(r * PER_ROW, (r + 1) * PER_ROW).map(v => v.toFixed(2)).join(', ')}); spill += L[at] * exp(-da * da / 9.0 - dy * dy / (dy < 0.0 ? 34.0 : 16.0)); }`).join('\n')}
        float door = 1.0 / (1.0 + pow(distance(vT, vec3(0.0, 5.0, ${(FOOT + 3.5).toFixed(1)})) / 6.0, 2.6));
        totalEmissiveRadiance += diffuseColor.rgb * (vec3(1.0, 0.36, 0.14) * spill * 1.5 + vec3(1.0, 0.66, 0.34) * door * 2.4) * (0.55 + 0.45 * joint) + diffuseColor.rgb * vec3(0.05, 0.06, 0.065) * (0.7 + 0.6 * clamp((viewMatrix * vec4(0.35, 0.8, 0.5, 0.0)).xyz * normal, 0.0, 1.0).y); // moonlit sky`);
  };
  m.customProgramCacheKey = () => 'masonry' + kind + size;
  return thin(m);
}
// give a turned shape its running metres: round the wall and up it
function walled(g, r, size) {
  const uv = g.attributes.uv, p = g.attributes.position, a = new Float32Array(uv.count * 2), round = Math.max(3, Math.round(2 * Math.PI * r / size[0])) * size[0];
  for (let i = 0; i < uv.count; i++) { a[i * 2] = uv.getX(i) * round; a[i * 2 + 1] = p.getY(i); }
  g.setAttribute('aWall', new THREE.BufferAttribute(a, 2));
  return g;
}
const turned = (pts, r, size, seg = 72) => walled(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg, Math.PI), r, size);
function arch(w, h) { // outline with a round top, standing on 0
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI); s.lineTo(-r, 0);
  return s;
}
function archRing(w, h, thick, deep) {
  const s = arch(w + thick * 2, h + thick); s.holes.push(arch(w, h));
  return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 14 });
}
const fit = (g, w, h) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); return g; };
const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export function buildTower() {
  const tower = new THREE.Group();
  tower.position.set(0, 0, GOAL_Z - 95);
  const put = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); tower.add(o); return o; };
  const tint = new THREE.Color(), many = (g, m, n, set, shade) => { const o = new THREE.InstancedMesh(g, m, n); for (let i = 0; i < n; i++) { dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); set(i); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); if (shade) o.setColorAt(i, shade(i)); } o.frustumCulled = false; tower.add(o); };
  const stone = masonry(0, STONE), brick = masonry(1, BRICK), slate = masonry(2, SLATE), trim = new THREE.MeshStandardMaterial({ color: 0x6d6457, roughness: 0.7, map: tex.asphalt, normalMap: tex.asphalt_n });
  trim.color.setRGB(1.3, 1.15, 0.95); clearer(trim);

  // body, moulded courses, and the overhanging head with its parapet
  const wall = []; for (let i = 0; i <= 26; i++) { const y = i / 26 * HIGH; wall.push([radius(y), y]); }
  put(turned(wall, 19, STONE, 96), stone);
  for (const y of [19.5, 44.5, 70]) { const r = radius(y); put(turned([[r - 0.1, y - 0.9], [r + 0.35, y - 0.7], [r + 0.75, y - 0.15], [r + 0.75, y + 0.3], [r - 0.1, y + 0.8]], r, STONE), stone); }
  put(turned([[15.3, 91], [16.6, 93], [20.4, 96.5], [23.2, 97.4], [23.2, 102.4], [22.3, 102.6], [22.3, 100.6], [15, 100.4]], 22, STONE, 96), stone);
  many(new THREE.BoxGeometry(1.0, 3.2, 3.8), trim, 36, i => { const a = i / 36 * Math.PI * 2; dummy.position.set(Math.cos(a) * 19.4, 94.6, Math.sin(a) * 19.4); dummy.rotation.y = Math.PI / 2 - a; }); // brackets
  many(new THREE.BoxGeometry(2.5, 2.3, 1.1), trim, 28, i => { const a = i / 28 * Math.PI * 2; dummy.position.set(Math.cos(a) * 22.7, 103.6, Math.sin(a) * 22.7); dummy.rotation.y = Math.PI / 2 - a; }); // battlements
  put(turned([[20.4, 101.6], [18.5, 104.4], [9.5, 116.5], [0.01, 125]], 13, SLATE, 48), slate);
  // chimney, where the smoke comes out
  put(turned([[5.9, 104], [4.5, 146], [5.5, 147.2], [5.5, 149.4], [4.3, 150.6], [3.6, 151], [3.4, 147]], 5, BRICK, 40), brick, 9.6, 0, 0);
  // buttresses between the door and the sides
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, g = turned([[4.4, -0.5], [4.1, 6], [3.3, 7], [2.9, 18], [0.01, 25]], 3.6, STONE, 24);
    put(g, stone, Math.cos(a) * 21.6, 0, Math.sin(a) * 21.6);
  }

  // windows: leaded glass with rooms behind it, set in stone arches
  const glass = picture(128, 256, g => {
    const l = g.createRadialGradient(64, 165, 8, 64, 150, 150); l.addColorStop(0, '#fff0c0'); l.addColorStop(0.45, '#ffb552'); l.addColorStop(1, '#8a3a0e');
    g.fillStyle = l; g.fillRect(0, 0, 128, 256);
    g.fillStyle = 'rgba(70,24,6,0.55)'; g.fillRect(0, 0, 22, 256); g.fillRect(106, 0, 22, 256); // curtains
    for (let y = 0; y < 256; y += 21) for (let x = 0; x < 128; x += 21) { g.fillStyle = `rgba(60,20,0,${(Math.sin(x * 12.9 + y * 78.2) * 0.5 + 0.5) * 0.3})`; g.fillRect(x, y, 21, 21); }
    g.strokeStyle = '#140a04'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= 128; x += 21.3) { g.moveTo(x, 0); g.lineTo(x, 256); } for (let y = 0; y <= 256; y += 21.3) { g.moveTo(0, y); g.lineTo(128, y); } g.stroke();
    g.lineWidth = 10; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 256); g.moveTo(0, 150); g.lineTo(128, 150); g.stroke();
  });
  const n = ROWS.length * PER_ROW, ring = archRing(WIN.w, WIN.h, 0.55, 0.9), sill = new THREE.BoxGeometry(WIN.w + 1.8, 0.5, 1.5).translate(0, -0.25, 0.4).toNonIndexed();
  const seat = out => i => { const y = ROWS[Math.floor(i / PER_ROW)], a = (i % PER_ROW) / PER_ROW * Math.PI * 2 + Math.PI / 2, r = radius(y) + out; dummy.position.set(Math.cos(a) * r, y - WIN.h / 2, Math.sin(a) * r); dummy.rotation.y = Math.PI / 2 - a; };
  many(mergeGeometries([ring, sill]), trim, n, seat(-0.35));
  many(fit(new THREE.ShapeGeometry(arch(WIN.w, WIN.h), 14), WIN.w, WIN.h), thin(new THREE.MeshBasicMaterial({ map: glass })), n, seat(0.22), i => tint.setRGB(4.2, 2.3, 1.5).multiplyScalar(LIT[i]).addScalar(0.006));

  // the door, with a lantern on each side
  const wood = new THREE.MeshStandardMaterial({ map: tex.cedar, normalMap: tex.cedar_n, roughness: 0.6 }), iron = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.45, metalness: 0.7 });
  wood.emissive.setRGB(2.6, 1.7, 0.85); wood.emissiveMap = tex.cedar;
  clearer(wood); clearer(iron);
  const front = radius(2) + 0.3;
  put(fit(new THREE.ShapeGeometry(arch(5, 8.2), 20), 2.5, 4), wood, 0, 0, front + 0.35);
  const surround = put(archRing(5, 8.2, 1.1, 1.9), trim, 0, 0, front - 0.6);
  surround.material = clearer(trim.clone()); surround.material.emissive.setRGB(1.0, 0.66, 0.33); surround.material.emissiveMap = tex.asphalt;
  for (const y of [1.6, 4.4]) put(new THREE.BoxGeometry(4.9, 0.3, 0.12), iron, 0, y, front + 0.42);
  put(new THREE.BoxGeometry(0.1, 8, 0.1), iron, 0, 4, front + 0.4);
  for (let i = 0; i < 3; i++) put(new THREE.BoxGeometry(9.5 - i * 1.2, 0.35, 5 - i * 1.3), surround.material, 0, 0.1 + i * 0.3, front + 1.4);
  const flame = thin(new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 3.2, 1.0) }));
  for (const s of [-1, 1]) {
    put(new THREE.SphereGeometry(0.34, 14, 10), flame, s * 4.9, 5.4, front + 1.2);
    const h = halo([0.5, 0.24, 0.08], 9); h.position.set(s * 4.9, 5.4, front + 1.6); tower.add(h);
    put(new THREE.ConeGeometry(0.62, 0.6, 6), iron, s * 4.9, 6.05, front + 1.2);
    put(new THREE.CylinderGeometry(0.4, 0.28, 0.16, 6), iron, s * 4.9, 4.98, front + 1.2);
    put(new THREE.BoxGeometry(0.12, 0.12, 1.6), iron, s * 4.9, 6.4, front + 0.5);
  }
  for (const m of tower.children) m.renderOrder = 1; // after the forest, so what the trees hide costs nothing
  scene.add(tower);
}
