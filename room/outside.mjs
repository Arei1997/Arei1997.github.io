// The street the room stands in: terraces, roofs, a garden and a road, drawn with the room's own renderer on the room's own pixel grid.
// It is stored once, as a number for every pixel. Each sky is a table of colours for those numbers, so a change of sky costs one pass.
import { Scene, render, basis, rz, hex, hash, norm } from './engine.mjs';

export const OUT = { W: 896, H: 640, ox: 500, oy: 300 };
export const SKY = ['day', 'dusk', 'night', 'rain'];
const G = -84, F = Math.floor, HOR = -66; // the ground, and the height on screen of the far edge of the town
const SUN = norm([-0.64, 0.36, 0.66]);
export const ROAD = { x0: 240, x1: 340, lanes: { down: 291, up: 259 } }; // cars keep to the left

const MAT = {
  brick: '#a5604c', brick2: '#96594a', brick3: '#ad7259', buff: '#b89a76', render: '#c9c3b6', own: '#9c5442', stone: '#bdb5a5', trim: '#dedbd2', sill: '#cfc9bc',
  slate: '#65707c', slate2: '#707680', tile: '#86594e', lead: '#59616b', pot: '#b0704f', road: '#6a6d73', mark: '#b9b8b0', pave: '#a5a39c', kerb: '#c2bfb6', path: '#b3a893',
  grass: '#75925f', grass2: '#698757', hedge: '#4f7150', leaf: '#5c8355', leaf2: '#517850', trunk: '#6b5546', soil: '#7d6450', fence: '#94795c', shed: '#8a7560', iron: '#3f444d',
  door0: '#7f3436', door1: '#35506f', door2: '#3d6152', door3: '#4a4650', door4: '#c0a04f', car: '#8f979f', carb: '#50708a', glassc: '#44505c', tyre: '#2c2e34', far1: '#8f9ba3', far2: '#7f8c94',
};
const pick = (list, q) => list[F(q * list.length) % list.length];

// ---------- things in the street ----------
/** One window in a wall: u across from its middle, v up from its foot. Returns nothing outside it. */
function pane(u, v, w, h, win) {
  const a = Math.abs(u); if (a > w / 2 + 1.5 || v < -2.5 || v > h + 4) return null;
  if (v > h) return { c: 'stone', v: 0 }; if (v < 0) return { c: 'sill', v: 0.08 }; if (a > w / 2) return null;
  if (a > w / 2 - 1.4 || v < 1.2 || v > h - 1.2 || Math.abs(v - h * 0.52) < 0.9 || (w > 17 && a < 0.8)) return { c: 'trim' };
  return { c: 'glass|' + win };
}
let wins = 0;
const bricks = (c, a, z) => ({ c, v: F(z) % 5 === 0 ? -0.035 : hash(F(a / 6), F(z / 5), 3) > 0.86 ? -0.07 : 0 });

/** A terraced house: its front faces local +x at x = 0 and it is w wide along y. */
function house(s, name, w, q, { tall = 0, end = false } = {}) {
  const D = 70, S = 58, E = S * 2 + tall, R = 40, wall = pick(['brick', 'brick', 'brick2', 'brick3', 'brick2', 'buff', 'render'], q(1)), roof = pick(['slate', 'slate', 'slate2', 'slate', 'tile'], q(2)), door = 'door' + F(q(3) * 5), id = (wins += 8), flip = q(4) > 0.5;
  s.obj(name, 0, () => {
    s.box(-D, 0, 0, 0, w, E, (l, n) => {
      if (n[0] < 0.5) return bricks(wall, n[1] > 0.5 ? l[0] : l[1], l[2]);
      const y = flip ? w - l[1] : l[1], z = l[2] - tall, base = z < S ? 0 : 1;
      let p = null;
      if (base) p = pane(y - w * 0.27, z - S - 12, 13, 27, id) ?? pane(y - w * 0.73, z - S - 12, 13, 27, id + 1);
      else {
        const u = y - w * 0.24; p = pane(y - w * 0.68, z - 13, 21, 29, id + 2);
        if (Math.abs(u) < 9 && z < 49) p = Math.abs(u) > 7 || z > 47 ? { c: 'trim' } : z > 40 ? { c: 'glass|' + (id + 3) } : { c: door, v: Math.abs(Math.abs(u) - 3.4) < 0.6 ? -0.12 : 0 };
      }
      if (p) return p; if (l[2] > E - 4) return { c: 'trim', v: -0.12 }; if (Math.abs(z - S) < 1.5) return { c: 'stone', v: -0.05 };
      return bricks(wall, l[1], l[2]);
    });
    // The roof, a raised party wall at one side, and the chimney on it.
    const gable = basis([1, 0, 0], [0, 0, 1], [0, -1, 0]);
    s.prism([0, w, 0], gable, [[-D - 4, E - 2], [4, E - 2], [-D / 2, E + R]], w, (l, n) => (Math.abs(n[2]) > 0.5 ? bricks(wall, l[0], l[1]) : { c: roof, v: F(l[1]) % 6 === 0 ? -0.085 : hash(F(l[2] / 7), F(l[1] / 6), 5) > 0.9 ? -0.05 : 0 }));
    s.prism([0, w + 1.5, 0], gable, [[-D - 5, E - 1], [5, E - 1], [-D / 2, E + R + 3]], 3, 'stone');
    if (end) s.prism([0, 1.5, 0], gable, [[-D - 5, E - 1], [5, E - 1], [-D / 2, E + R + 3]], 3, 'stone');
    if (q(6) > 0.42) { // a dormer, or a skylight
      const m = w * (0.4 + q(7) * 0.2);
      s.box(-27, m - 11, E + 6, -5, m + 11, E + 27, (l, n) => (n[0] > 0.5 ? pane(l[1] - m, l[2] - E - 9, 15, 14, id + 4) ?? { c: 'lead' } : { c: 'lead' })); s.box(-28, m - 13, E + 27, -3, m + 13, E + 29, 'lead');
    }
  });
  s.obj(name + 'c', 0, () => {
    const x = -D / 2 + (q(5) - 0.5) * 16; s.box(x - 9, w - 5, E + 14, x + 9, w + 5, E + R + 21, (l, n) => bricks(wall === 'render' ? 'brick2' : wall, l[0] + l[1], l[2])); s.box(x - 10.5, w - 6.5, E + R + 21, x + 10.5, w + 6.5, E + R + 24, 'stone');
    for (const k of [-6, 0, 6]) if (hash(id, k) > 0.2) s.cyl(x + k, w, E + R + 24, 2.3, 1.9, 8, 'pot', { pot: true });
  });
}
function tree(s, x, y, h, r, k) {
  s.obj('tree' + (k % 7), 0, () => {
    s.rod([x, y, G], [x, y, G + h * 0.6], 2.2, 'trunk', { r1: 1.6 });
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + k, d = i ? r * 0.55 : 0, rr = r * (i ? 0.52 + hash(i, k) * 0.2 : 0.8); s.ell(x + d * Math.cos(a), y + d * Math.sin(a), G + h - r * 0.8 + (i ? (hash(k, i) - 0.45) * r * 0.9 : r * 0.1), rr, rr, rr * 0.86, (l, n, w) => ({ c: k % 2 ? 'leaf' : 'leaf2', v: (hash(F(w[0] / 3), F(w[1] / 3), F(w[2] / 3)) - 0.6) * 0.2 })); }
  });
}
const LAMPS = [];
function lamp(s, x, y, dx = 0) {
  LAMPS.push([x + dx * 11, y, G + 66]);
  s.obj('lamp', 0, () => { s.cyl(x, y, G, 3, 2.4, 9, 'iron'); s.rod([x, y, G], [x, y, G + 72], 1.1, 'iron'); if (dx) s.rod([x, y, G + 71], [x + dx * 11, y, G + 74], 0.9, 'iron'); s.box(x + dx * 11 - 5, y - 3, G + 68, x + dx * 11 + 5, y + 3, G + 70.4, 'bulb'); s.box(x + dx * 11 - 6, y - 3.6, G + 70.4, x + dx * 11 + 6, y + 3.6, G + 73, 'iron'); });
}
/** A plain hatchback, 74 long, pointing along local +y. */
function car(s, name, paint, lit = false) { // parked cars have their lights off
  s.obj(name, 0, () => {
    const side = basis([0, 1, 0], [0, 0, 1], [1, 0, 0]);
    s.prism([-15, 0, 0], side, [[-36, 6], [36, 6], [37, 15], [33, 19], [15, 21], [-35, 21], [-37, 14]], 30, (l, n) => {
      if (n[0] > 0.5 && Math.abs(l[1] - 37) < 9 && l[1] < 0) return 'x';
      const x = l[2] - 15, y = l[0], z = l[1]; // the prism's own axes: along, up, across
      if (Math.abs(n[2]) > 0.5) return { c: paint, v: Math.abs(z - 17) < 0.6 ? 0.1 : z < 8 ? -0.25 : Math.abs(y - 2) < 0.5 ? -0.12 : 0 };
      if (y > 33 && z < 19) return Math.abs(x) > 8.5 && z > 11 ? { c: lit ? 'headlamp' : 'sill' } : z < 10 ? { c: 'tyre' } : Math.abs(x) < 5 && z < 14 ? { c: 'mark' } : { c: paint };
      if (y < -35) return Math.abs(x) > 9.5 && z > 12 ? { c: lit ? 'taillamp' : 'door0' } : z < 10 ? { c: 'tyre' } : Math.abs(x) < 5 && z < 15 ? { c: 'mark' } : { c: paint };
      return { c: paint };
    });
    s.prism([-13, 0, 0], side, [[-34, 21], [17, 21], [5, 33], [-28, 33]], 26, (l, n) => {
      if (Math.abs(n[2]) > 0.5) return l[1] > 31 || l[1] < 22.4 || Math.abs(l[0] + 9) < 1.2 || l[0] < -26 - (31 - l[1]) * 0.3 || l[0] > 13 - (l[1] - 22) * 0.95 ? { c: paint } : { c: 'glassc' };
      if (n[1] > 0.95) return { c: paint, v: 0.04 }; return Math.abs(l[2] - 13) > 11 || l[1] > 31.6 ? { c: paint } : { c: 'glassc' };
    });
    for (const y of [-23, 23]) for (const x of [-15.5, 11.5]) s.prism([x, y, 6.5], side, Array.from({ length: 12 }, (_, i) => [6.6 * Math.cos(i / 6 * Math.PI), 6.6 * Math.sin(i / 6 * Math.PI)]), 4, (l, n) => (Math.hypot(l[0], l[1]) < 3.2 ? { c: 'car' } : { c: 'tyre' }));
  });
}

// ---------- the town ----------
const inRoad = (x) => x > ROAD.x0 && x < ROAD.x1;
function ground(x, y) {
  const lane = x > -62 && x < -18; // the lane beside the garden
  if (inRoad(x)) return { c: 'road', v: Math.abs(x - 275) < 1.2 && ((y % 30) + 30) % 30 < 15 ? 9 : hash(F(x / 2), F(y / 2), 1) > 0.93 ? -0.05 : 0 };
  if (x > ROAD.x0 - 4 && x < ROAD.x1 + 4) return { c: 'kerb' };
  if (x > 224 && x < ROAD.x1 + 32) return slab(x, y);
  if (y > -78 && y < -8 && x > -80) return y > -28 || y < -60 ? slab(x, y) : { c: 'road' };
  if (y < -8 && x > -80) return { c: 'grass', v: (hash(F(x / 5), F(y / 5)) - 0.5) * 0.06 };
  if (lane) return { c: 'road', v: hash(F(x / 2), F(y / 2), 1) > 0.93 ? -0.05 : 0 };
  if (x > -80 && x < -8) return Math.abs(x + 62) < 2 || Math.abs(x + 18) < 2 ? { c: 'kerb' } : slab(x, y);
  if (x >= -8 && x < 224 && y < 330) { // the garden: a lawn, a path down to the shed, and beds along the fence
    if (y > 204 && y < 222) return slab(x, y); if (Math.abs(x - 168) < 8) return { c: 'path', v: F(y) % 13 === 0 ? -0.12 : 0 };
    if (y > 314 || x < 4) return { c: 'soil', v: (hash(F(x / 3), F(y / 3)) - 0.5) * 0.1 }; return { c: F((x + 400) / 14) % 2 ? 'grass' : 'grass2' };
  }
  if (y > 336 && y < 352) return { c: 'path' };
  return { c: hash(F(x / 9), F(y / 9), 4) > 0.8 ? 'grass2' : 'grass', v: (hash(F(x / 4), F(y / 4)) - 0.5) * 0.05 };
}
const slab = (x, y) => ({ c: 'pave', v: ((F(x) % 14) + 14) % 14 === 0 || ((F(y) + (F(x / 14) % 2) * 9) % 18 + 18) % 18 === 0 ? -0.08 : 0 });

function town() {
  const s = new Scene(); wins = 0; LAMPS.length = 0;
  s.obj('ground', 0, () => s.box(-1100, -1100, G - 5, 1100, 1100, G, (l) => { const g = ground(l[0], l[1]); return g.v === 9 ? { c: 'mark' } : g; }));

  // The house itself: the storey below the room, so that the room is a floor of it with the walls cut away.
  s.obj('own', 0, () => {
    s.box(-8, -8, G, 224, 204, -16, (l, n) => {
      const front = n[0] > 0.5, a = front ? l[1] : l[0], z = l[2] - G; if (n[2] > 0.5) return 'stone';
      const spots = front ? [[24, 2], [66, 2], [172, 2]] : [[30, 2], [92, 2], [154, 2], [200, 2]]; let k = 0;
      for (const [m] of spots) { const p = pane(a - m, z - 17, 24, 36, (front ? 2 : 6) + 7000 + k++); if (p) return p; }
      if (front) { const u = a - 118; if (Math.abs(u) < 14 && z < 60) return Math.abs(u) > 11 ? { c: 'stone', v: 0.05 } : z > 57 ? { c: 'stone' } : z > 48 ? (Math.abs(u) > 9.5 ? { c: 'trim' } : { c: 'glass|7100' }) : Math.abs(u) > 9.5 ? { c: 'trim' } : { c: 'door0', v: (Math.abs(Math.abs(u) - 4.5) < 2.6 && ((z > 8 && z < 20) || (z > 25 && z < 42)) ? -0.08 : 0) + (Math.abs(u) < 2 && z > 21 && z < 23 ? 0.6 : 0) }; }
      if (z < 7) return { c: 'stone', v: -0.08 }; return bricks('own', a, z);
    });
    s.box(-10, -10, -16, 227, 207, -11, 'stone');
    s.box(224, 104, G, 233, 132, G + 4, 'stone'); s.box(224, 106, G + 4, 229, 130, G + 8, 'stone');
    s.rod([224.5, 201, G], [224.5, 201, -16], 1.3, 'iron');
  });

  // Rows of terraces in two arms round the house, one behind another, as far as the horizon.
  const top = (x, y, z) => (x + y) / 2 - z, seen = (x, y) => x - y > -600 && x - y < 480 && (x + y) / 2 - G > -330 && (x + y) / 2 - 90 < 420;
  for (let k = 0; k < 7; k++) for (const arm of [0, 1]) {
    const f = -80 - k * 158; let a = f - 70, n = 0;
    while (a < 620) {
      const w = 56 + F(hash(k, n, arm) * 5) * 2, m = a + w / 2, q = (i) => hash(k * 31 + n, i + 3, arm + 5), tall = k === 0 && n > 1 && q(8) > 0.84 ? 14 : 0; n++;
      const [x, y] = arm ? [m, f - 35] : [f - 35, m], gap = arm && m > 204 && m < 370, high = top(x, y, G + 156) < HOR - 22 + q(9) * 14; a += w;
      if (gap || !seen(x, y) || (k && high)) continue;
      if (arm && n === 1 && !k) continue; // the corner belongs to the other arm
      s.at(arm ? [a, f, G] : [f, a - w, G], arm ? rz(Math.PI / 2) : null, () => house(s, `h${arm}${k}${n % 9}`, w, q, { tall, end: n === 1 || (arm && a - w < 400 && a - w > 335) }));
    }
  }
  // Garden: fences, a tree, a shed; then the street's own trees and lamps.
  const boards = (l, n) => ({ c: 'fence', v: F(n[0] > 0.5 ? l[1] : l[0]) % 6 === 0 ? -0.14 : 0 });
  s.obj('fence', 0, () => { s.box(-12, 206, G, -9, 332, G + 34, boards); s.box(-12, 330, G, 222, 333, G + 34, boards); });
  s.obj('gwall', 0, () => { s.box(224, 214, G, 229, 330, G + 20, (l, n) => bricks('own', l[1], l[2])); s.box(223, 213, G + 20, 230, 331, G + 23, 'stone'); });
  s.obj('shed', 0, () => { s.box(34, 292, G, 80, 326, G + 34, (l, n) => ({ c: 'shed', v: F(n[0] > 0.5 ? l[1] : l[0]) % 5 === 0 ? -0.1 : 0 })); s.prism([32, 0, 0], basis([0, 1, 0], [0, 0, 1], [1, 0, 0]), [[288, G + 33], [330, G + 33], [309, G + 50]], 50, 'lead'); });
  s.obj('hedge', 0, () => { for (let y = 218; y < 326; y += 11) s.ell(214, y, G + 12, 8, 8, 13, (l, n, w) => ({ c: 'hedge', v: (hash(F(w[0] / 3), F(w[1] / 3), F(w[2] / 3)) - 0.6) * 0.2 })); });
  s.obj('bush', 0, () => { for (const [x, y, r] of [[2, 226, 8], [4, 244, 6], [20, 322, 8], [104, 322, 7], [120, 321, 9]]) s.ell(x, y, G + r * 0.7, r, r, r, (l, n, w) => ({ c: 'hedge', v: (hash(F(w[0] / 3), F(w[1] / 3), F(w[2] / 3)) - 0.6) * 0.22 })); });
  tree(s, 70, 262, 92, 25, 3); tree(s, 128, 292, 66, 17, 4);
  for (const [x, y, h, r] of [[-38 - 36, 0, 0, 0], [396, 40, 88, 26], [418, 132, 98, 28], [394, 214, 84, 24], [450, 80, 92, 27], [440, 190, 90, 26], [416, -52, 86, 24], [470, -20, 90, 26], [420, 290, 94, 27], [500, 90, 90, 28], [-168, 150, 74, 20], [-172, 292, 80, 22], [-176, 420, 74, 20], [-330, 260, 78, 22], [-328, 400, 74, 20], [10, 400, 90, 26], [90, 420, 86, 25], [-40, 470, 84, 24], [180, 410, 92, 26], [240, -176, 74, 20], [430, -170, 76, 21], [-172, 30, 70, 18], [150, -170, 70, 18]]) if (h) tree(s, x, y, h, r, F(x * 3 + y * 7 + 9000));
  for (let i = 0; i < 190; i++) { const u = hash(i, 1) * 860 - 480, v = -52 + hash(i, 2) ** 1.4 * 190, x = v + u / 2 + G, y = v - u / 2 + G; if (x < -190 || y < -190) tree(s, x, y, 44 + hash(i, 4) * 26, 13 + hash(i, 5) * 9, i + 40); }
  s.obj('parkrail', 0, () => { for (let y = -60; y < 420; y += 7) s.rod([374, y, G], [374, y, G + 15], 0.5, 'iron'); s.box(373.4, -60, G + 13, 374.6, 420, G + 14.4, 'iron'); });
  lamp(s, 233, 36, 1); lamp(s, 233, 196, 1); lamp(s, 233, -128, 1); lamp(s, 347, 140, -1); lamp(s, 347, 290, -1); lamp(s, -14, 252, -1); lamp(s, -14, 392, -1); lamp(s, -68, 330, 1); lamp(s, 100, -18, 0); lamp(s, 470, -70, 0);
  s.at([323, 92, G], null, () => car(s, 'parked', 'render')); s.at([323, 196, G], null, () => car(s, 'parked2', 'car')); s.at([-54, 262, G], null, () => car(s, 'parked3', 'carb'));
  return s;
}

// ---------- light: one value for the sun, one for the night, and how much of a street lamp ----------
function heights(s) { // how high the town stands at every other step, for the sun's shadows
  const N = 860, o = -700, h = new Float32Array(N * N).fill(G);
  for (const p of s.prims) {
    if (p.bb[0][1] - p.bb[0][0] > 900) continue; const d = [p.im[2], p.im[5], p.im[8]], c = (v) => Math.max(0, Math.min(N - 1, F((v - o) / 2)));
    for (let j = c(p.bb[1][0]); j <= c(p.bb[1][1]); j++) for (let i = c(p.bb[0][0]); i <= c(p.bb[0][1]); i++) {
      const v = [i * 2 + o + 1 - p.p[0], j * 2 + o + 1 - p.p[1], -p.p[2]], m = p.im, hit = p.shape.hit([m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]], d);
      if (hit && hit[0] > h[j * N + i]) h[j * N + i] = hit[0];
    }
  }
  return (x, y) => { const i = F((x - o) / 2), j = F((y - o) / 2); return i < 0 || j < 0 || i >= N || j >= N ? G : h[j * N + i]; };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function lights(high) {
  const f = ({ w, n }) => {
    const k = Math.max(0, dot(n, SUN)); let sun = k > 0.03 && w[2] < 95 ? 1 : k > 0.03 ? 1 : 0;
    if (sun && high) for (let s = 4; s < 210; s += 2) { const z = w[2] + n[2] + SUN[2] * s; if (z > 96) break; if (high(w[0] + n[0] * 2 + SUN[0] * s, w[1] + n[1] * 2 + SUN[1] * s) > z + 1) { sun = 0; break; } }
    let open = 1; if (high && n[2] > 0.9) { let q = 0; for (const [i, j] of [[5, 0], [-5, 0], [0, 5], [0, -5], [10, 0], [-10, 0], [0, 10], [0, -10]]) q += high(w[0] + i, w[1] + j) > w[2] + 6 ? 1 : 0; open = 1 - q * 0.05; } // darker close to a wall
    let warm = 0; if (high) for (const L of LAMPS) { const d = L.map((v, i) => v - w[i]), r = Math.hypot(...d); if (r < 116) warm += (Math.max(0, dot(n, d) / r) * 0.8 + 0.2) * (1 - r / 116) ** 1.1 * 1.5; }
    const face = 0.7 + 0.1 * n[2] + 0.06 * n[1]; return { v: 1, ch: [face * open + 0.52 * k * sun, (0.72 + 0.16 * n[2] + 0.08 * n[1]) * open, Math.min(1, warm)] };
  };
  f.channels = 3; return f;
}

// ---------- colour: how each sky sees a material ----------
const lerp = (a, b, q) => a.map((v, i) => v + (b[i] - v) * q);
const GRADE = {
  day: { haze: hex('#c6d2d4'), near: 0.4, far: 0.76, grey: 0.3, mul: [1, 1, 1.01], sun: [1.03, 1, 0.94] },
  dusk: { haze: hex('#8f6077'), near: 0.32, far: 0.74, grey: 0.25, mul: [0.52, 0.42, 0.53], sun: [0.84, 0.57, 0.47] },
  night: { haze: hex('#20304d'), near: 0.24, far: 0.8, grey: 0.45, mul: [0.19, 0.24, 0.38], sun: [0, 0, 0] },
  rain: { haze: hex('#27323f'), near: 0.24, far: 0.82, grey: 0.5, mul: [0.18, 0.225, 0.29], sun: [0, 0, 0] },
};
const LAMPLIGHT = [0.62, 0.42, 0.2];
function seen4(m, day, sunlit, night, warm, far) {
  const b = hex(MAT[m]), y = b[0] * 0.3 + b[1] * 0.55 + b[2] * 0.15;
  return SKY.flatMap((sky) => {
    const g = GRADE[sky], c = lerp(b, [y, y, y], g.grey), lit = sky === 'day' || sky === 'dusk'; let v;
    if (lit) v = c.map((p, i) => p * day * (sunlit ? g.sun[i] : g.mul[i])); else v = c.map((p, i) => p * night * (g.mul[i] + LAMPLIGHT[i] * warm * (sky === 'rain' && m === 'road' ? 1.25 : 0.85)));
    if (sky === 'dusk') v = v.map((p, i) => p + b[i] * LAMPLIGHT[i] * warm * 0.4);
    v = lerp(v, g.haze, (g.near + (g.far - g.near) * far) * (lit ? 1 : 1 - warm * 0.6)); return v.map((p) => Math.max(0, Math.min(255, Math.round(p))));
  });
}
const cols = (...c) => c.flatMap(hex);
/** Things with a colour of their own in each sky: day, dusk, night, rain. */
const OWN = {
  glass: cols('#98aab3', '#6d4f6b', '#18233a', '#1b2430'), lit1: cols('#a3b3b9', '#e2a868', '#c08c4a', '#b98a4e'), lit2: cols('#9cadb5', '#c78a66', '#8f653c', '#886440'), lit3: cols('#a9b8bd', '#b3959a', '#54708f', '#5a7389'),
  bulb: cols('#e4e2d8', '#ffe2a2', '#ffe3a0', '#ffe3a8'), headlamp: cols('#eef0ea', '#fff0c4', '#fff2c8', '#fff2cc'), taillamp: cols('#b04a44', '#e2503f', '#e0433a', '#e0433a'), pool: cols('#000000', '#b38a80', '#77705f', '#7c7768'),
  star: null, moon: null, cloud: cols('#f1f4ef', '#d98d86', '#2c3f60', '#2c3745'), cloud2: cols('#dde8e8', '#a9688a', '#253656', '#27313f'), smoke: cols('#dfe8e8', '#b07f92', '#2f4266', '#343f4e'),
};
const BANDS = [-215, -188, -166, -147, -130, -115, -101, -88, -76]; // where one shade of sky gives way to the next, on screen
const STOPS = { day: ['#86b9d2', '#9dc9da', '#b8d8e0', '#cfe2e2', '#dde8e2'], dusk: ['#3f4274', '#66507f', '#9a5c86', '#cc7274', '#e99b69', '#f2bf80'], night: ['#101a30', '#152340', '#1b2d4e', '#24395d', '#2d456c'], rain: ['#161d28', '#1b2431', '#212c3a', '#283443', '#2f3c4c'] };
const band = (n) => SKY.flatMap((k) => { const s = STOPS[k].map(hex), q = n / BANDS.length * (s.length - 1), i = Math.min(s.length - 2, F(q)); return lerp(s[i], s[i + 1], q - i).map(Math.round); });
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const step = (v, dz, by) => Math.round(v / by + dz) * by;

/** Every pixel's number, the colours of each number in each sky, and which pixels are a window or stand in front of the road. */
export function drawOutside() {
  const { W, H, ox, oy } = OUT, s = town(), high = heights(s), r = render(s, { W, H, ox, oy, light: lights(high), ao: false });
  const N = W * H, keys = new Array(N), win = new Uint8Array(N), front = new Uint8Array(N), count = new Map(), winPx = new Map(), D = (i) => BAYER[(F(i / W) % 4) * 4 + (i % W) % 4];
  const table = new Map(), put = (i, k, c) => { keys[i] = k; if (!table.has(k)) table.set(k, c); count.set(k, (count.get(k) ?? 0) + 1); };
  const shadeOf = (r, i, W, far, dz) => { const m = r.base[i], o = r.off[i] + r.edge[i] * 0.6, e = [1, 0.97, 0.9, 0.78][r.line[i]]; let d = r.ch[i * 3] * e + o, n = r.ch[i * 3 + 1] * e + o * 0.8; const sun = r.ch[i * 3] > 0.95; d = Math.max(0.35, step(d, dz * 0.5, 0.09)); n = Math.max(0.35, step(n, dz * 0.4, 0.1)); const w = Math.max(0, step(r.ch[i * 3 + 2] * e, dz * 0.9, 0.16)); return [`${m}/${d.toFixed(2)}/${+sun}/${n.toFixed(2)}/${w.toFixed(2)}/${far}`, () => seen4(m, d, sun, n, w, far)]; };
  // the far edge of the town, flat against the sky
  const roofs = (x, a, seed) => { const w = 15 + seed * 5, k = F(x / w), u = x / w - k, h = hash(k, seed); return a + h * 7 + (h > 0.35 ? 5 * (1 - Math.abs(u - 0.5) * 2) : 0) + (hash(k, seed, 9) > 0.45 && u > 0.7 && u < 0.86 ? 8 : 0); };
  for (let i = 0; i < N; i++) {
    const x = i % W - ox, y = F(i / W) - oy, t = r.T[i], wx = y + x / 2 + t, wy = y - x / 2 + t, dz = D(i);
    const sky = y < HOR && (r.hitP[i] < 0 || r.base[i] && s.groups[s.prims[r.hitP[i]].g] === 'ground' || false);
    if (sky || r.hitP[i] < 0) {
      const f1 = HOR - roofs(x + 3, 8, 1), hill = HOR - 16 - 9 * Math.sin(x / 74 + 1.1) - 4 * Math.sin(x / 31), f2 = Math.min(hill, HOR - roofs(x + 900, 16, 2));
      if (y > f1) put(i, `far1/${hash(F(x / 3), F(y / 4), 8) > 0.965 && y > f1 + 3 ? 'w' : ''}`, () => (keys[i].endsWith('w') ? cols('#a9b5b9', '#e2a077', '#8d7350', '#7c6a50') : cols('#a3b1b6', '#7d5674', '#1a2740', '#1f2935')));
      else if (y > f2) put(i, 'far2', () => cols('#b3c0c3', '#9a6478', '#22314e', '#263140'));
      else { let n = 0; while (n < BANDS.length && y + dz * 13 > BANDS[n]) n++; const q = hash(x, y, 2); put(i, n < 7 && q > 0.9955 ? `star${n}` : `sky${n}`, () => { const c = band(n); return keys[i][1] === 't' ? [...c.slice(0, 6), ...lerp(c.slice(6, 9), [226, 232, 238], q > 0.998 ? 0.85 : 0.5).map(Math.round), ...c.slice(9)] : c; }); }
      continue;
    }
    const m = r.base[i], far = Math.max(0, Math.min(1, step((-(wx + wy) - 60) / 640, dz * 0.4, 0.125)));
    if (wx > 308 && t > G + 2) front[i] = 1;
    if (m.startsWith('glass|')) { winPx.set(m, [...(winPx.get(m) ?? []), i]); put(i, 'glass', () => OWN.glass); continue; }
    if (OWN[m]) { put(i, m, () => OWN[m]); continue; }
    const [k, c] = shadeOf(r, i, W, far, dz); put(i, k, c);
  }
  // the moon: only the night can see it
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) for (const cx of [236]) { const x = cx + i, y = -119 + j, q = (y + oy) * W + x + ox, d = Math.hypot(i, j); if (d < 7.4 && Math.hypot(i - 3.4, j + 2) > 6.2 && /^s(ky|tar)/.test(keys[q])) { const n = +/\d/.exec(keys[q])[0], c = band(n); count.set(keys[q], count.get(keys[q]) - 1); put(q, 'moon' + n, () => [...c.slice(0, 6), 222, 230, 226, ...c.slice(9)]); } }
  // the cars that pass, drawn on their own: one coming towards us, one going away
  const CW = 96, CH = 82, cars = [0, 1, 2, 3].map((n) => { const q = new Scene(); q.at([0, 0, 0], n % 2 ? rz(Math.PI) : null, () => car(q, 'car', n < 2 ? 'render' : 'carb', true)); return render(q, { W: CW, H: CH, ox: 48, oy: 50, light: lights(null), ao: false }); });
  const carKeys = cars.map((r) => Array.from({ length: CW * CH }, (_, i) => { if (r.hitP[i] < 0) return ''; const m = r.base[i]; let k = m, c = () => OWN[m]; if (!OWN[m]) [k, c] = shadeOf(r, i, CW, 0, D(i) * 0); if (!table.has(k)) table.set(k, c); count.set(k, (count.get(k) ?? 0) + 6); return k; }));

  // Few enough numbers for one byte: near colours are joined, except those the page changes by itself.
  const fixed = Object.keys(OWN).filter((k) => OWN[k]), all = new Map([...count].filter(([, n]) => n > 0).map(([k, n]) => { const c = table.get(k); return [k, { n, c: typeof c === 'function' ? c() : c }]; }));
  // a thunk above looks at its own pixel, so every key was resolved with the pixel that made it
  const keep = [], to = new Map(), held = (k) => fixed.includes(k) || /^(sky|star|moon)/.test(k); for (const k of fixed) { to.set(k, keep.push(OWN[k]) - 1); }
  const order = [...all].filter(([k]) => !to.has(k)).sort((a, b) => held(b[0]) - held(a[0]) || b[1].n - a[1].n), hold = keep.length;
  let tol = 0; for (;; tol += 0.5) { keep.length = hold; for (const [k] of order) to.delete(k); const from = hold; for (const [k, { c }] of order) { let bi = -1, bd = 1e9; if (!held(k)) for (let j = from; j < keep.length; j++) { let d = 0; for (let v = 0; v < 12; v++) d += (keep[j][v] - c[v]) ** 2; for (const v of [0, 3]) { const k = keep[j]; d += 1.5 * ((k[v] - k[v + 1] - c[v] + c[v + 1]) ** 2 + (k[v + 1] - k[v + 2] - c[v + 1] + c[v + 2]) ** 2); } if (d < bd) { bd = d; bi = j; } } if (bi < 0 || Math.sqrt(bd / 4) > tol) bi = keep.push(c) - 1; to.set(k, bi); if (keep.length > 250) break; } if (keep.length <= 250) break; }
  const cls = Uint8Array.from(keys, (k) => to.get(k));
  // windows that can be lit: the ones with most to show, but never the same few pixels twice
  const lit = [...winPx].filter(([, p]) => p.length > 24).sort((a, b) => b[1].length - a[1].length).slice(0, 250), state = [];
  lit.forEach(([k, p], n) => { const q = hash(+k.slice(6), 5), v = +k.slice(6) >= 7000 ? +(k === 'glass|7007' || k === 'glass|7004') * 2 : q < 0.5 ? 0 : q < 0.72 ? 1 : q < 0.9 ? 2 : 3; state.push(v); for (const i of p) { win[i] = n + 1; if (v) cls[i] = to.get('lit' + v); } });
  const pal = SKY.map((_, k) => keep.map((c) => c.slice(k * 3, k * 3 + 3)));
  const roadish = [...to].filter(([k]) => /^(road|mark)/.test(k)).map(([, v]) => v), air = [...to].filter(([k]) => /^(sky|star|moon)/.test(k)).map(([, v]) => v);
  return { cls, win, front, pal, state, cars: { CW, CH, ox: 48, oy: 50, px: carKeys.map((a) => Uint8Array.from(a, (k) => (k ? to.get(k) + 1 : 0))) }, id: Object.fromEntries(fixed.map((k) => [k, to.get(k)])), road: [...new Set(roadish)], air: [...new Set(air)], tol, stacks: stacks(s, r) };
}
/** Chimneys whose tops are in plain sight, for a little smoke. */
function stacks(s, r) {
  const { W, H, ox, oy } = OUT, list = []; let n = 0;
  for (const p of s.prims) { if (!p.pot) continue; const x = Math.round((p.sx[0] + p.sx[1]) / 2 + ox), y = Math.round(p.sy[0] + oy); if (x < 8 || y < 30 || x > W - 8 || y > 300) continue; if (r.hitP[(y + 3) * W + x] === p.n && n++ % 2 === 0) list.push([x, y - 1]); }
  return list;
}
