// A small software renderer for 2:1 isometric pixel art. Every shape is solved exactly per pixel, so
// depth order, shadows and outlines all come from one model and one light.
//
// World axes: x runs right-down on screen, y runs left-down, z up. One unit = one pixel across.
//   screen x = x - y,  screen y = (x + y) / 2 - z
// A pixel's ray is (x0 + t, y0 + t, t), so t is simply the height of whatever it hits, and among
// things under the same pixel the highest t is nearest.
import zlib from 'node:zlib';

export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const hash = (a, b = 0, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------- transforms: { m: 3x3 row-major, p: translation } ----------
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mul = (a, b) => {
  const r = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return r;
};
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
function inv(m) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / D);
}
export const rz = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
export const ry = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
export const rx = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
export const scale = (x, y, z) => [x, 0, 0, 0, y, 0, 0, 0, z];
/** Columns: where the local x, y and z axes point. */
export const basis = (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
export const compose = (...ms) => ms.reduce(mul);

// ---------- shapes in local space: hit(o, d) -> [t, nx, ny, nz] nearest the viewer, inside(p) ----------
const EPS = 1e-7;
const Box = (x0, y0, z0, x1, y1, z1) => ({
  corners: [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]],
  hit(o, d) {
    // The viewer is at t = +infinity, so the visible hit is the largest t inside every slab.
    let lo = -1e9, hi = 1e9, ax = 0, s = 1;
    const mn = [x0, y0, z0], mx = [x1, y1, z1];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < EPS) { if (o[i] < mn[i] || o[i] > mx[i]) return null; continue; }
      let a = (mn[i] - o[i]) / d[i], b = (mx[i] - o[i]) / d[i], sg = 1;
      if (a > b) { [a, b] = [b, a]; sg = -1; }
      if (a > lo) lo = a;
      if (b < hi) { hi = b; ax = i; s = sg; }
    }
    if (lo > hi) return null;
    const n = [0, 0, 0]; n[ax] = s;
    return [hi, ...n];
  },
  inside: (p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && p[2] >= z0 && p[2] <= z1,
});
const Ell = (a, b, c) => ({
  corners: [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [-1, 1].map((k) => [i * a, j * b, k * c]))),
  hit(o, d) {
    const O = [o[0] / a, o[1] / b, o[2] / c], D = [d[0] / a, d[1] / b, d[2] / c];
    const A = D[0] ** 2 + D[1] ** 2 + D[2] ** 2, B = O[0] * D[0] + O[1] * D[1] + O[2] * D[2], C = O[0] ** 2 + O[1] ** 2 + O[2] ** 2 - 1;
    const q = B * B - A * C;
    if (q < 0) return null;
    const t = (-B + Math.sqrt(q)) / A;
    return [t, (o[0] + t * d[0]) / a / a, (o[1] + t * d[1]) / b / b, (o[2] + t * d[2]) / c / c];
  },
  inside: (p) => (p[0] / a) ** 2 + (p[1] / b) ** 2 + (p[2] / c) ** 2 <= 1,
});
const Cone = (r0, r1, h) => { // frustum on local z, r0 at 0, r1 at h
  const R = Math.max(r0, r1), k = (r1 - r0) / h;
  return {
    corners: [-R, R].flatMap((i) => [-R, R].flatMap((j) => [0, h].map((z) => [i, j, z]))),
    hit(o, d) {
      let best = null;
      const put = (t, n) => { if (!best || t > best[0]) best = [t, ...n]; };
      if (Math.abs(d[2]) > EPS) for (const [z, r, s] of [[0, r0, -1], [h, r1, 1]]) {
        const t = (z - o[2]) / d[2], x = o[0] + t * d[0], y = o[1] + t * d[1];
        if (x * x + y * y <= r * r) put(t, [0, 0, s]);
      }
      const q = r0 + k * o[2], A = d[0] ** 2 + d[1] ** 2 - (k * d[2]) ** 2, B = o[0] * d[0] + o[1] * d[1] - q * k * d[2], C = o[0] ** 2 + o[1] ** 2 - q * q;
      const D = B * B - A * C;
      if (D >= 0 && Math.abs(A) > EPS) for (const s of [1, -1]) {
        const t = (-B + s * Math.sqrt(D)) / A, z = o[2] + t * d[2];
        if (z >= 0 && z <= h && r0 + k * z >= 0) { const x = o[0] + t * d[0], y = o[1] + t * d[1]; put(t, [x, y, -k * (r0 + k * z)]); }
      }
      return best;
    },
    inside: (p) => p[2] >= 0 && p[2] <= h && Math.hypot(p[0], p[1]) <= r0 + k * p[2],
  };
};
const inPoly = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const Prism = (P, h) => { // polygon in local xy (counter-clockwise), extruded 0..h on local z
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const bx = [Math.min(...xs), Math.max(...xs)], by = [Math.min(...ys), Math.max(...ys)];
  return {
    corners: bx.flatMap((x) => by.flatMap((y) => [0, h].map((z) => [x, y, z]))),
    hit(o, d) {
      let best = null;
      const put = (t, n) => { if (!best || t > best[0]) best = [t, ...n]; };
      if (Math.abs(d[2]) > EPS) for (const [z, s] of [[0, -1], [h, 1]]) {
        const t = (z - o[2]) / d[2];
        if (inPoly(P, o[0] + t * d[0], o[1] + t * d[1])) put(t, [0, 0, s]);
      }
      for (let i = 0; i < P.length; i++) {
        const [ax, ay] = P[i], [cx, cy] = P[(i + 1) % P.length], ex = cx - ax, ey = cy - ay;
        const nx = ey, ny = -ex, den = nx * d[0] + ny * d[1];
        if (Math.abs(den) < EPS) continue;
        const t = (nx * (ax - o[0]) + ny * (ay - o[1])) / den;
        const u = ((o[0] + t * d[0] - ax) * ex + (o[1] + t * d[1] - ay) * ey) / (ex * ex + ey * ey), z = o[2] + t * d[2];
        if (u >= 0 && u <= 1 && z >= 0 && z <= h) put(t, [nx, ny, 0]);
      }
      return best;
    },
    inside: (p) => p[2] >= 0 && p[2] <= h && inPoly(P, p[0], p[1]),
  };
};

// ---------- scene ----------
export class Scene {
  prims = [];
  groups = ['none'];
  stack = [{ m: I, p: [0, 0, 0] }];
  group = 'none';
  id = 0;
  /** Everything built inside fn belongs to one object: it gets its own outline and, with an id, can be inspected. */
  obj(name, id, fn) {
    const g = this.group, i = this.id;
    this.group = name; this.id = id; fn(); this.group = g; this.id = i;
  }
  at(p, m, fn) {
    const c = this.stack.at(-1);
    this.stack.push({ m: mul(c.m, m ?? I), p: app(c.m, p).map((v, i) => v + c.p[i]) });
    fn(); this.stack.pop();
  }
  add(shape, mat, o = {}) {
    const { m, p } = this.stack.at(-1), im = inv(m);
    let g = this.groups.indexOf(this.group);
    if (g < 0) g = this.groups.push(this.group) - 1;
    const c = shape.corners.map((v) => app(m, v).map((q, i) => q + p[i]));
    const mm = (f) => { const v = c.map(f); return [Math.min(...v), Math.max(...v)]; };
    this.prims.push({
      shape, m, im, p, g, id: this.id, mat: typeof mat === 'string' ? () => mat : mat, kind: 0, solid: true, ...o,
      sx: mm((v) => v[0] - v[1]), sy: mm((v) => (v[0] + v[1]) / 2 - v[2]), bb: [0, 1, 2].map((i) => mm((v) => v[i])),
      n: this.prims.length,
    });
  }
  box(x0, y0, z0, x1, y1, z1, mat, o) { this.add(Box(x0, y0, z0, x1, y1, z1), mat, o); }
  cyl(x, y, z, r0, r1, h, mat, o) { this.at([x, y, z], I, () => this.add(Cone(r0, r1, h), mat, o)); }
  ell(x, y, z, a, b, c, mat, o) { this.at([x, y, z], o?.m ?? I, () => this.add(Ell(a, b, c), mat, o)); }
  prism(p, m, poly, h, mat, o) { this.at(p, m, () => this.add(Prism(poly, h), mat, o)); }
  rod(a, b, r, mat, o) { // a round bar between two points, with rounded ends
    const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d), z = d.map((v) => v / L);
    const t = Math.abs(z[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const x = norm(cross(t, z)), y = cross(z, x);
    const r1 = o?.r1 ?? r;
    this.at(a, basis(x, y, z), () => this.add(Cone(r, r1, L), mat, o));
    if (r > 0.9 || o?.ends) { this.ell(...a, r, r, r, mat, o && { ...o, m: undefined }); this.ell(...b, r1, r1, r1, mat, o && { ...o, m: undefined }); }
  }
}
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };

// ---------- colour: each material is a short ramp, cool in shade and warm in light ----------
export const LEVELS = [0.26, 0.38, 0.5, 0.62, 0.74, 0.86, 1, 1.14, 1.3];
const ramps = new Map();
export function ramp(c, i) {
  i = Math.max(0, Math.min(LEVELS.length - 1, i));
  const key = c + i;
  if (ramps.has(key)) return ramps.get(key);
  const L = LEVELS[i], b = hex(c);
  let v;
  if (L <= 1) {
    const k = 1 - L, tint = [1 - 0.05 * k, 1 - 0.1 * k, 1 + 0.12 * k];
    v = b.map((q, j) => q * L * tint[j] + [10, 10, 20][j] * k * 0.8);
  } else v = b.map((q, j) => q + ([255, 246, 214][j] - q) * (L - 1) * 1.35);
  v = v.map((q) => Math.max(0, Math.min(255, Math.round(q))));
  ramps.set(key, v);
  return v;
}
const toLevel = (v) => {
  if (v <= LEVELS[0]) return 0;
  for (let i = 1; i < LEVELS.length; i++) if (v <= LEVELS[i]) return i - 1 + (v - LEVELS[i - 1]) / (LEVELS[i] - LEVELS[i - 1]);
  return LEVELS.length - 1;
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

// ---------- render ----------
/**
 * opts: W, H, ox, oy (pixel of world origin), light {sun: dir to the light, ...}, shade(ctx) -> {v, tint}
 */
export function render(scene, { W, H, ox, oy, light, dither = 0.34, outline = true, ao = true }) {
  const N = W * H, T = new Float32Array(N).fill(-1e9), hitP = new Int32Array(N).fill(-1), nor = new Float32Array(N * 3);
  for (const pr of scene.prims) {
    const x0 = Math.max(0, Math.floor(pr.sx[0] + ox)), x1 = Math.min(W - 1, Math.ceil(pr.sx[1] + ox));
    const y0 = Math.max(0, Math.floor(pr.sy[0] + oy)), y1 = Math.min(H - 1, Math.ceil(pr.sy[1] + oy));
    const d = app(pr.im, [1, 1, 1]);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const sx = i + 0.5 - ox, sy = j + 0.5 - oy;
      const o = app(pr.im, [sy + sx / 2 - pr.p[0], sy - sx / 2 - pr.p[1], -pr.p[2]]);
      const h = pr.shape.hit(o, d);
      const c = j * W + i;
      if (!h || h[0] <= T[c] + 1e-4) continue;
      if (pr.cut && pr.cut([sy + sx / 2 + h[0], sy - sx / 2 + h[0], h[0]])) continue;
      T[c] = h[0]; hitP[c] = pr.n;
      const im = pr.im, n = norm([im[0] * h[1] + im[3] * h[2] + im[6] * h[3], im[1] * h[1] + im[4] * h[2] + im[7] * h[3], im[2] * h[1] + im[5] * h[2] + im[8] * h[3]]);
      nor.set(n, c * 3);
    }
  }

  // Occupancy grid for shadows and contact shade. 1 = furniture, 2 = walls and floor.
  const V = { x: 246, y: 230, z: 150, o: 12 };
  const vox = new Uint8Array(V.x * V.y * V.z);
  if (ao) for (const pr of scene.prims) {
    if (!pr.solid) continue;
    const r = pr.bb.map(([a, b], i) => [Math.max(0, Math.floor(a + V.o)), Math.min([V.x, V.y, V.z][i] - 1, Math.ceil(b + V.o))]);
    for (let z = r[2][0]; z <= r[2][1]; z++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let x = r[0][0]; x <= r[0][1]; x++) {
      const w = [x + 0.5 - V.o - pr.p[0], y + 0.5 - V.o - pr.p[1], z + 0.5 - V.o - pr.p[2]];
      if (pr.shape.inside(app(pr.im, w))) vox[(z * V.y + y) * V.x + x] = pr.shell ? 2 : vox[(z * V.y + y) * V.x + x] || 1;
    }
  }
  const at = (x, y, z) => {
    x = Math.floor(x + V.o); y = Math.floor(y + V.o); z = Math.floor(z + V.o);
    return x < 0 || y < 0 || z < 0 || x >= V.x || y >= V.y || z >= V.z ? 0 : vox[(z * V.y + y) * V.x + x];
  };
  /** Fraction of light reaching p along direction d, over distance len. */
  const clear = (p, d, len, mask = 1, start = 1.6) => {
    for (let s = start; s < len; s += 1) { const v = at(p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s); if (v && v & mask) return s; }
    return 0;
  };
  const dirs = [];
  for (let i = 0; i < 40; i++) { const z = 1 - (i + 0.5) / 20, a = i * 2.39996, r = Math.sqrt(1 - z * z); dirs.push([r * Math.cos(a), r * Math.sin(a), z]); }

  const val = new Float32Array(N), warm = new Float32Array(N), base = new Array(N), flat = new Uint8Array(N), off = new Float32Array(N), ch = light.channels ? new Float32Array(N * light.channels) : null, kind = new Uint8Array(N), grp = new Uint8Array(N), id = new Uint8Array(N);
  for (let c = 0; c < N; c++) {
    if (hitP[c] < 0) continue;
    const pr = scene.prims[hitP[c]], sx = (c % W) + 0.5 - ox, sy = Math.floor(c / W) + 0.5 - oy, t = T[c];
    const w = [sy + sx / 2 + t, sy - sx / 2 + t, t], n = [nor[c * 3], nor[c * 3 + 1], nor[c * 3 + 2]];
    const l = app(pr.im, w.map((v, i) => v - pr.p[i])), ln = app(pr.im, n);
    let m = pr.mat(l, ln, w, n);
    if (typeof m === 'string') m = { c: m };
    base[c] = m.c; grp[c] = pr.g; id[c] = pr.id;
    kind[c] = typeof pr.kind === 'function' ? pr.kind(l, ln, w, n) : pr.kind;
    if (m.e !== undefined) { val[c] = off[c] = m.e; flat[c] = 1; continue; }
    let occ = 0, tot = 0;
    if (ao && !pr.noao) for (const d of dirs) {
      const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
      if (k < 0.12) continue;
      tot += k;
      const s = clear(w, d, 20, 3);
      if (s) occ += k * (1 - s / 20);
    }
    const open = tot ? 1 - occ / tot : 1;
    const r = light({ w, n, open, clear, at });
    val[c] = r.v + (m.v ?? 0); warm[c] = r.warm ?? 0; off[c] = m.v ?? 0;
    if (ch) ch.set(r.ch, c * light.channels); // each light on its own, for the page to mix
  }

  // Lines. A silhouette pixel is darkened on the nearer side; top edges that turn a corner catch light.
  const line = new Int8Array(N), edge = new Float32Array(N);
  if (outline) for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    const c = j * W + i;
    if (hitP[c] < 0) continue;
    let k = 0;
    for (const q of [c - 1, c + 1, c - W, c + W]) {
      const gap = hitP[q] < 0 ? 99 : T[c] - T[q];
      if (grp[q] !== grp[c]) { if (gap > 2.2) k = Math.max(k, 3); else if (gap > -1 && q === c + W) k = Math.max(k, 1); }
      else if (gap > 5) k = Math.max(k, 2);
    }
    line[c] = k;
    const b = c + W, nz = nor[c * 3 + 2], n2 = nor[b * 3 + 2];
    if (!k && hitP[b] === hitP[c] && nz > 0.95 && n2 < 0.1 && Math.abs(T[b] - T[c]) < 2.5) edge[c] = 0.12;
    const r = c + 1;
    if (!k && hitP[r] === hitP[c] && nor[c * 3 + 1] > 0.95 && nor[r * 3] > 0.95) edge[c] = 0.07;
  }

  const lvl = new Uint8Array(N);
  const rgb = new Uint8ClampedArray(N * 4), meta = new Uint8Array(N * 3);
  for (let c = 0; c < N; c++) {
    if (hitP[c] < 0) continue;
    const i = c % W, j = Math.floor(c / W);
    const dz = flat[c] ? 0 : BAYER[(j % 4) * 4 + (i % 4)] * dither;
    let L = Math.round(toLevel(val[c] + edge[c]) + dz);
    if (!flat[c] || line[c] > 1) L -= [0, 1, 2, 3][line[c]];
    lvl[c] = Math.max(0, Math.min(LEVELS.length - 1, L));
    let v = ramp(base[c], L);
    if (light.tint && !flat[c]) v = light.tint(v, warm[c]);
    rgb[c * 4] = v[0]; rgb[c * 4 + 1] = v[1]; rgb[c * 4 + 2] = v[2]; rgb[c * 4 + 3] = 255;
    meta[c * 3] = Math.max(0, Math.min(255, Math.round(T[c] + 20))); meta[c * 3 + 1] = id[c]; meta[c * 3 + 2] = kind[c];
  }
  return { W, H, rgb, meta, T, base, lvl, hitP, flat, off, edge, line, ch };
}

// ---------- PNG ----------
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => {
  const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(t, 4, 'latin1'); d.copy(o, 8);
  o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o;
};
const pack = (W, H, bpp, type, data, extra = []) => {
  const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = type;
  let best = null;
  for (const f of [0, 2]) { // filter none or up, whichever packs smaller
    const raw = Buffer.alloc(H * (W * bpp + 1));
    for (let y = 0; y < H; y++) { const r = y * (W * bpp + 1); raw[r] = f; for (let x = 0; x < W * bpp; x++) { const v = data[y * W * bpp + x]; raw[r + 1 + x] = f && y ? v - data[(y - 1) * W * bpp + x] : v; } }
    const z = zlib.deflateSync(raw, { level: 9 });
    if (!best || z.length < best.length) best = z;
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), ...extra, chunk('IDAT', best), chunk('IEND', Buffer.alloc(0))]);
};
export const pngRGB = (W, H, d) => pack(W, H, 3, 2, d);
/** Palette PNG. Colours beyond 255 are merged into their nearest common neighbour. */
export function pngPal(W, H, rgba) {
  const count = new Map();
  for (let i = 0; i < W * H; i++) { if (!rgba[i * 4 + 3]) continue; const k = (rgba[i * 4] << 16) | (rgba[i * 4 + 1] << 8) | rgba[i * 4 + 2]; count.set(k, (count.get(k) ?? 0) + 1); }
  let cols = [...count].sort((a, b) => b[1] - a[1]).map((v) => v[0]);
  const rgbOf = (k) => [k >> 16, (k >> 8) & 255, k & 255];
  const total = cols.length;
  // Greedy: keep a colour only if it is not close to one already kept; loosen until it fits.
  let keep, map;
  for (let tol = 0; ; tol += 1.5) {
    keep = []; map = new Map();
    for (const k of cols) {
      const a = rgbOf(k); let bi = -1, bd = 1e9;
      keep.forEach((q, i) => { const b = rgbOf(q), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < bd) { bd = d; bi = i; } });
      if (bi < 0 || bd > tol) { bi = keep.push(k) - 1; }
      map.set(k, bi);
    }
    if (keep.length <= 255) break;
  }
  const plte = Buffer.alloc((keep.length + 1) * 3), trns = Buffer.from([0]);
  keep.forEach((k, i) => plte.set(rgbOf(k), (i + 1) * 3));
  const idx = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (rgba[i * 4 + 3]) idx[i] = map.get((rgba[i * 4] << 16) | (rgba[i * 4 + 1] << 8) | rgba[i * 4 + 2]) + 1;
  return { png: pack(W, H, 1, 3, idx, [chunk('PLTE', plte), chunk('tRNS', trns)]), colours: keep.length, total };
}
