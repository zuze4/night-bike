// Sculpting with a distance field: rounded cones that melt into each other, then a smooth skin traced over them.
export const cone = (a, b, ra, rb) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; return { ax: a[0], ay: a[1], az: a[2], x, y, z, q: 1 / (x * x + y * y + z * z), ra, rr: rb - ra }; };
export function dist(c, x, y, z) {
  let px = x - c.ax, py = y - c.ay, pz = z - c.az, h = (px * c.x + py * c.y + pz * c.z) * c.q;
  h = h < 0 ? 0 : h > 1 ? 1 : h;
  px -= c.x * h; py -= c.y * h; pz -= c.z * h;
  return Math.sqrt(px * px + py * py + pz * pz) - c.ra - c.rr * h;
}
export const melt = (a, b, k) => { const g = a < b ? b - a : a - b, m = a < b ? a : b; if (g >= k) return m; const h = (k - g) / k; return m - h * h * k * 0.25; };
export function trace(field, LOW, HIGH, CELL) { // surface nets between two corners: one point per crossed cell, joined into quads
  const N = LOW.map((v, i) => Math.ceil((HIGH[i] - v) / CELL) + 1), [nx, ny, nz] = N, sx = 1, sy = nx, sz = nx * ny, B = 4;
  const val = new Float32Array(nx * ny * nz), reach = CELL * (B * 0.87 + 1.8);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { // skip blocks far from the skin
    const mid = field(LOW[0] + (i + 1.5) * CELL, LOW[1] + (j + 1.5) * CELL, LOW[2] + (k + 1.5) * CELL), far = Math.abs(mid) > reach;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) val[a + b * sy + c * sz] = far ? mid : field(LOW[0] + a * CELL, LOW[1] + b * CELL, LOW[2] + c * CELL);
  }
  const id = new Int32Array(val.length).fill(-1), pos = [], index = [], corner = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * sy + k * sz;
    let inside = 0;
    for (const c of corner) if (val[o + c] < 0) inside++;
    if (!inside || inside === 8) continue;
    let X = 0, Y = 0, Z = 0, n = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      if (a & bit) continue;
      const u = val[o + corner[a]], v = val[o + corner[a | bit]];
      if ((u < 0) === (v < 0)) continue;
      const t = u / (u - v);
      X += (a & 1) + (bit === 1 ? t : 0); Y += (a >> 1 & 1) + (bit === 2 ? t : 0); Z += (a >> 2) + (bit === 4 ? t : 0); n++;
    }
    id[o] = pos.length / 3;
    pos.push(LOW[0] + (i + X / n) * CELL, LOW[1] + (j + Y / n) * CELL, LOW[2] + (k + Z / n) * CELL);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + j * sy + k * sz, a = val[o] < 0;
    for (const [e, u, v] of [[sx, sy, sz], [sy, sz, sx], [sz, sx, sy]]) {
      if (a === (val[o + e] < 0)) continue;
      const q = [id[o - u - v], id[o - v], id[o], id[o - u]];
      if (a) index.push(q[0], q[1], q[2], q[0], q[2], q[3]); else index.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos: new Float32Array(pos), index };
}

