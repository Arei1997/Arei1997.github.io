// The street the room stands in: terraces, roofs, a garden and a road, drawn with the room's own renderer on the room's own pixel grid.
// It is stored once, as a number for every pixel. Each sky is a table of colours for those numbers, so a change of sky costs one pass.
import { Scene, render, basis, rz, hex, hash, norm } from './engine.mjs';

export const OUT = { W: 896, H: 640, ox: 500, oy: 300 };
export const SKY = ['day', 'dusk', 'night', 'rain'];
let WINTER = true; // the street has two seasons: snow, and the green rest of the year
const G = -70, F = Math.floor, HOR = -66; // the ground, and the height on screen of the far edge of the town
const SUN = norm([-0.64, 0.36, 0.66]);
export const ROAD = { x0: 248, x1: 340, lanes: { down: 293, up: 264 } }; // cars keep to the left

const MAT = {
  brick: '#c0664a', brick2: '#b25a49', brick3: '#cc8058', buff: '#dcb36c', render: '#efe4cc', own: '#bd5f47', stone: '#d8cbae', trim: '#f6f1e2', sill: '#ebe1ca',
  slate: '#5f7590', slate2: '#6d7698', tile: '#b8604a', lead: '#5d6c80', pot: '#d27a4a', road: '#6f7484', mark: '#e6e0c8', pave: '#c2b9a6', kerb: '#dcd3bf', path: '#d9bf90',
  grass: '#86b84a', grass2: '#74a942', hedge: '#4a8a45', leaf: '#5fa644', leaf2: '#4b9550', trunk: '#7c583f', soil: '#7d6450', fence: '#c08f55', shed: '#4f93a0', iron: '#3f444d',
  snow: '#e4edfb', slush: '#aeb6cc', fir: '#2f7a52', fir2: '#3b8c58', carrot: '#ff8a2a', coal: '#2b2733', berry: '#e02c2c', scarf: '#e23f3f',
  pink: '#ea9a96', blue: '#7fb8dc', mint: '#93cfae', lemon: '#f0cd74', lilac: '#b9a6dc', bloom: '#f2a3c0', bloom2: '#f7c3d2', post: '#d8261f', f0: '#f0453a', f1: '#ffc931', f2: '#b45fd0', f3: '#ff8db3', f4: '#fbf6ea', cloth0: '#e8453c', cloth1: '#2f7fd0', cloth2: '#ffc83a', cloth3: '#f8f4ea', cloth4: '#33a78a',
  door0: '#c5322f', door1: '#2766a8', door2: '#2f8a5c', door3: '#6b4a9c', door4: '#eab22e', car: '#2f9aa6', carb: '#d8483a', glassc: '#44505c', tyre: '#2c2e34', far1: '#8f9ba3', far2: '#7f8c94',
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
const PLAIN = new Set(['pink', 'blue', 'lemon', 'mint', 'render', 'lilac']);
const bricks = (c, a, z) => (PLAIN.has(c) ? { c, v: hash(F(a / 9), F(z / 7), 6) > 0.9 ? -0.04 : 0 } : { c, v: F(z) % 5 === 0 ? -0.035 : hash(F(a / 6), F(z / 5), 3) > 0.86 ? -0.07 : 0 });

/** A terraced house: its front faces local +x at x = 0 and it is w wide along y. */
function house(s, name, w, q, { tall = 0, end = false } = {}) {
  const D = 70, S = 51, E = S * 2 + tall, R = 40, wall = pick(['brick', 'pink', 'brick2', 'blue', 'lemon', 'brick3', 'mint', 'render', 'brick', 'lilac'], q(1)), roof = pick(['slate', 'tile', 'slate2', 'slate', 'tile'], q(2)), door = 'door' + F(q(3) * 5), id = (wins += 8), flip = q(4) > 0.5;
  s.obj(name, 0, () => {
    s.box(-D, 0, 0, 0, w, E, (l, n) => {
      if (n[0] < 0.5) return bricks(wall, n[1] > 0.5 ? l[0] : l[1], l[2]);
      const y = flip ? w - l[1] : l[1], z = l[2] - tall, base = z < S ? 0 : 1;
      let p = null;
      if (base) p = pane(y - w * 0.27, z - S - 11, 13, 27, id) ?? pane(y - w * 0.73, z - S - 11, 13, 27, id + 1);
      else {
        const u = y - w * 0.24; p = pane(y - w * 0.68, z - 12, 21, 28, id + 2);
        if (Math.abs(u) < 9 && z < 46) p = Math.abs(u) > 7 || z > 44 ? { c: 'trim' } : z > 38 ? { c: 'glass|' + (id + 3) } : { c: door, v: Math.abs(Math.abs(u) - 3.4) < 0.6 ? -0.12 : 0 };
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
    const x = -D / 2 + (q(5) - 0.5) * 16; s.box(x - 9, w - 5, E + 14, x + 9, w + 5, E + R + 21, (l, n) => bricks(PLAIN.has(wall) ? 'brick2' : wall, l[0] + l[1], l[2])); s.box(x - 10.5, w - 6.5, E + R + 21, x + 10.5, w + 6.5, E + R + 24, 'stone');
    for (const k of [-6, 0, 6]) if (hash(id, k) > 0.2) s.cyl(x + k, w, E + R + 24, 2.3, 1.9, 8, 'pot', { pot: true });
  });
}
const LIGHTS = ['light0', 'light1', 'light2', 'light3'];
function fir(s, x, y, h, r, k, lights = false) {
  s.obj('fir' + (k % 7), 0, () => {
    s.rod([x, y, G], [x, y, G + 14], 2.4, 'trunk');
    for (let i = 0; i < 4; i++) s.cyl(x, y, G + 9 + i * h * 0.2, r * (1 - i * 0.2), r * (0.36 - i * 0.1), h * 0.31, (l, n, w) => {
      const a = Math.atan2(l[1], l[0]), g = l[2] - h * 0.06 - 2.5 * Math.sin(a * 3 + i * 2); if (lights && Math.abs(g - 3) < 1.5 && ((a * (5 - i) + 40) % 1) < 0.34) return LIGHTS[F(((a * (5 - i) + 40) % 4))];
      return { c: k % 2 ? 'fir' : 'fir2', v: (hash(F(w[0] / 2), F(w[1] / 2), F(w[2] / 3)) - 0.6) * 0.24 };
    });
    if (lights) s.ell(x, y, G + h + 2, 3, 3, 3.4, 'light1');
  });
}
function tree(s, x, y, h, r, k) {
  if (WINTER && k % 3 !== 1) return fir(s, x, y, h * 1.05, r * 0.95, k);
  s.obj('tree' + (k % 7), 0, () => {
    s.rod([x, y, G], [x, y, G + h * 0.6], 2.2, 'trunk', { r1: 1.6 });
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + k, d = i ? r * 0.55 : 0, rr = r * (i ? 0.52 + hash(i, k) * 0.2 : 0.8); s.ell(x + d * Math.cos(a), y + d * Math.sin(a), G + h - r * 0.8 + (i ? (hash(k, i) - 0.45) * r * 0.9 : r * 0.1), rr, rr, rr * 0.86, (l, n, w) => ({ c: !WINTER && k % 5 === 3 ? (hash(F(w[0] / 2), F(w[1] / 2), F(w[2] / 2)) > 0.6 ? 'bloom2' : 'bloom') : k % 2 ? 'leaf' : 'leaf2', v: (hash(F(w[0] / 3), F(w[1] / 3), F(w[2] / 3)) - 0.6) * 0.2 })); }
  });
}
const LAMPS = [];
const petals = (l, n, w) => { const q = hash(F(w[0] / 2), F(w[1] / 2), F(w[2] / 2)); return WINTER ? (q > 0.7 ? { c: 'berry' } : { c: 'hedge', v: q * 0.2 - 0.1 }) : q > 0.55 ? { c: 'f' + F(hash(F(w[0] / 6), F(w[1] / 6), 7) * 5) } : { c: 'hedge', v: q * 0.2 - 0.1 }; };
/** What makes the garden and the pavement look lived in: flowers, washing on a line, a post box. */
function garden(s) {
  s.obj('flowers', 0, () => { for (let x = 52; x < 196; x += 9) s.ell(x, 319, G + 4, 6, 6, 7, petals); for (let y = 232; y < 300; y += 9) s.ell(3, y, G + 4, 5, 6, 7, petals); for (let y = 222; y < 322; y += 10) s.ell(220, y, G + 22, 5, 7, 6, petals); });
  s.obj('boxes', 0, () => { for (const m of [24, 66, 172]) { s.box(224, m - 13, G + 9, 229, m + 13, G + 13, 'fence'); for (let k = -10; k <= 10; k += 5) s.ell(227, m + k, G + 15, 3, 3.4, 3.6, petals); } for (const m of [99, 137]) { s.cyl(228, m, G, 3.4, 4, 7, 'pot'); s.ell(228, m, G + 11, 4.4, 4.4, 5.5, petals); } });
  if (!WINTER) s.obj('line', 0, () => {
    for (const x of [18, 150]) s.rod([x, 228, G], [x, 228, G + 40], 1, 'trim'); s.rod([18, 228, G + 39], [150, 228, G + 39], 0.4, 'trim');
    [[24, 13, 17, 0], [42, 18, 24, 3], [64, 12, 15, 1], [80, 9, 21, 2], [93, 13, 16, 4], [111, 20, 23, 3], [135, 11, 16, 0]].forEach(([x, w, h, c], n) => s.box(x, 227.4, G + 39 - h, x + w, 228.6, G + 39, (l) => ({ c: 'cloth' + c, v: n % 3 === 1 && F(l[2]) % 6 < 2 ? -0.1 : 0 })));
  });
  else s.obj('snowman', 0, () => {
    const [x, y] = [92, 262]; s.ell(x, y, G + 8, 10.5, 10.5, 9.5, 'snow'); s.ell(x, y, G + 21, 7.6, 7.6, 7, 'snow'); s.ell(x, y, G + 32, 5.8, 5.8, 5.6, 'snow');
    s.cyl(x, y, G + 25.6, 6.4, 6, 2.6, 'scarf'); s.rod([x + 5, y + 4, G + 26], [x + 7, y + 6, G + 18], 1.5, 'scarf'); s.rod([x + 3.6, y + 3.6, G + 32], [x + 8, y + 8, G + 31.4], 1.1, 'carrot', { r1: 0.5 });
    for (const [u, v] of [[5.4, 1.2], [1.2, 5.4]]) s.ell(x + u, y + v, G + 34, 1, 1, 1, 'coal'); for (const z of [18, 22]) s.ell(x + 5.2, y + 5.2, G + z, 1, 1, 1, 'coal');
    s.rod([x + 6, y - 5, G + 22], [x + 14, y - 13, G + 29], 0.8, 'trunk'); s.rod([x - 5, y + 6, G + 22], [x - 13, y + 14, G + 28], 0.8, 'trunk'); s.cyl(x, y, G + 36, 6.4, 6.4, 1.2, 'coal'); s.cyl(x, y, G + 37, 4.4, 4.2, 6, (l) => ({ c: l[2] < 1.8 ? 'scarf' : 'coal' }));
  });
  s.obj('post', 0, () => { s.cyl(241, 62, G, 4.6, 4.6, 3, 'iron'); s.cyl(241, 62, G + 3, 4.2, 4.2, 21, (l) => (l[2] > 15 && l[2] < 17 && l[0] > 2 ? { c: 'iron' } : { c: 'post' })); s.ell(241, 62, G + 24, 5.2, 5.2, 3, 'post'); });
}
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
    for (const y of [-23, 23]) for (const x of [-15.5, 11.5]) s.prism([x, y, 6.5], side, Array.from({ length: 12 }, (_, i) => [6.6 * Math.cos(i / 6 * Math.PI), 6.6 * Math.sin(i / 6 * Math.PI)]), 4, (l, n) => (Math.hypot(l[0], l[1]) < 3.2 ? { c: 'stone' } : { c: 'tyre' }));
  });
}

// ---------- the town ----------
const inRoad = (x) => x > ROAD.x0 && x < ROAD.x1;
function ground(x, y) {
  const lane = x > -62 && x < -18; // the lane beside the garden
  if (inRoad(x)) return { c: 'road', v: Math.abs(x - 279) < 1.2 && ((y % 30) + 30) % 30 < 15 ? 9 : hash(F(x / 2), F(y / 2), 1) > 0.93 ? -0.05 : 0 };
  if (x > ROAD.x0 - 4 && x < ROAD.x1 + 4) return { c: 'kerb' };
  if (x > 224 && x < ROAD.x1 + 32) return slab(x, y);
  if (y > -78 && y < -8 && x > -80) return y > -28 || y < -60 ? slab(x, y) : { c: 'road' };
  if (y < -8 && x > -80) return { c: 'grass', v: (hash(F(x / 5), F(y / 5)) - 0.5) * 0.06 };
  if (lane) return { c: 'road', v: hash(F(x / 2), F(y / 2), 1) > 0.93 ? -0.05 : 0 };
  if (x > -80 && x < -8) return Math.abs(x + 62) < 2 || Math.abs(x + 18) < 2 ? { c: 'kerb' } : slab(x, y);
  if (x >= -8 && x < 224 && y < 330) { // the garden: a lawn, a path down to the shed, and beds along the fence
    if (y > 204 && y < 222) return slab(x, y); if (Math.abs(x - 176) < 8) return { c: 'path', v: F(y) % 13 === 0 ? -0.12 : 0 };
    if (y > 310 || x < 6) return { c: 'soil', v: (hash(F(x / 3), F(y / 3)) - 0.5) * 0.1 }; return !WINTER ? { c: F((x + 400) / 14) % 2 ? 'grass' : 'grass2' } : { c: 'grass', v: y > 238 && y < 258 && x > 30 && hash(F(x / 3), F(y / 3), 8) > 0.74 ? -0.3 : 0 };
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
      const ice = 54 - z; if (WINTER && ice < 7 && hash(F(a / 2), 4) > 0.45 && ice < hash(F(a / 2), 9) * 6.5) return 'snow';
      const u8 = ((a % 56) + 56) % 56, hang = 47.5 - 6.5 * (1 - ((u8 - 28) / 28) ** 2), b8 = ((a % 8) + 8) % 8; if (WINTER && Math.abs(b8 - 4) < 1.5 && Math.abs(z - hang + 1) < 1.7) return LIGHTS[F((a + 800) / 8) % 4]; if (WINTER && Math.abs(z - hang) < 0.55) return 'coal';
      const spots = front ? [[24, 2], [66, 2], [172, 2]] : [[30, 2], [92, 2], [154, 2], [200, 2]]; let k = 0;
      for (const [m] of spots) { const p = pane(a - m, z - 13, 24, 32, (front ? 2 : 6) + 7000 + k++); if (p) return p; }
      if (front) { const u = a - 118; if (Math.abs(u) < 14 && z < 51) return Math.abs(u) > 11 ? { c: 'stone', v: 0.05 } : z > 49 ? { c: 'stone' } : z > 42 ? (Math.abs(u) > 9.5 ? { c: 'trim' } : { c: 'glass|7100' }) : Math.abs(u) > 9.5 ? { c: 'trim' } : { c: 'door0', v: (Math.abs(Math.abs(u) - 4.5) < 2.6 && ((z > 8 && z < 20) || (z > 25 && z < 38)) ? -0.08 : 0) + (Math.abs(u) < 2 && z > 21 && z < 23 ? 0.6 : 0) }; }
      if (z < 7) return { c: 'stone', v: -0.08 }; return bricks('own', a, z);
    });
    s.box(-10, -10, -16, 227, 207, -11, 'stone');
    s.box(224, 104, G, 228, 132, G + 4, 'stone'); 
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
  if (WINTER) { fir(s, 24, 306, 94, 27, 3, true); fir(s, 204, 322, 58, 16, 4); } else { tree(s, 24, 306, 96, 25, 3); tree(s, 200, 320, 62, 16, 4); } garden(s);
  for (const [x, y, h, r] of [[-38 - 36, 0, 0, 0], [396, 40, 88, 26], [418, 132, 98, 28], [394, 214, 84, 24], [450, 80, 92, 27], [440, 190, 90, 26], [416, -52, 86, 24], [470, -20, 90, 26], [420, 290, 94, 27], [500, 90, 90, 28], [-168, 150, 74, 20], [-172, 292, 80, 22], [-176, 420, 74, 20], [-330, 260, 78, 22], [-328, 400, 74, 20], [10, 400, 90, 26], [90, 420, 86, 25], [-40, 470, 84, 24], [180, 410, 92, 26], [240, -176, 74, 20], [430, -170, 76, 21], [-172, 30, 70, 18], [150, -170, 70, 18]]) if (h) tree(s, x, y, h, r, F(x * 3 + y * 7 + 9000));
  for (let i = 0; i < 190; i++) { const u = hash(i, 1) * 860 - 480, v = -52 + hash(i, 2) ** 1.4 * 190, x = v + u / 2 + G, y = v - u / 2 + G; if (x < -190 || y < -190) tree(s, x, y, 44 + hash(i, 4) * 26, 13 + hash(i, 5) * 9, i + 40); }
  s.obj('parkrail', 0, () => { for (let y = -60; y < 420; y += 7) s.rod([374, y, G], [374, y, G + 15], 0.5, 'iron'); s.box(373.4, -60, G + 13, 374.6, 420, G + 14.4, 'iron'); });
  lamp(s, 242, 28, 1); lamp(s, 242, 196, 1); lamp(s, 242, -128, 1); lamp(s, 347, 140, -1); lamp(s, 347, 290, -1); lamp(s, -14, 252, -1); lamp(s, -14, 392, -1); lamp(s, -64, 330, 1); lamp(s, 100, -18, 0); lamp(s, 470, -70, 0);
  s.at([323, 92, G], null, () => car(s, 'parked', 'lemon')); s.at([323, 196, G], null, () => car(s, 'parked2', 'car')); s.at([-54, 262, G], null, () => car(s, 'parked3', 'blue'));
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
    const face = 0.7 + 0.1 * n[2] + 0.06 * n[1]; return { v: 1, ch: [face * open + 0.52 * k * sun, (0.72 + 0.16 * n[2] + 0.08 * n[1]) * open, Math.min(1, warm), n[2]] };
  };
  f.channels = 4; return f;
}

// ---------- colour: how each sky sees a material ----------
const lerp = (a, b, q) => a.map((v, i) => v + (b[i] - v) * q);
const GRADE = {
  day: { haze: hex('#bfe0ee'), near: 0.12, far: 0.56, grey: 0.02, mul: [0.8, 0.92, 1.14], sun: [1.03, 1, 0.96] },
  dusk: { haze: hex('#b0628a'), near: 0.16, far: 0.62, grey: 0.02, mul: [0.6, 0.45, 0.66], sun: [1.02, 0.66, 0.5] },
  night: { haze: hex('#1f3566'), near: 0.14, far: 0.72, grey: 0.12, mul: [0.27, 0.35, 0.6], sun: [0, 0, 0] },
  rain: { haze: hex('#28405a'), near: 0.16, far: 0.76, grey: 0.16, mul: [0.27, 0.36, 0.52], sun: [0, 0, 0] },
};
const LIGHT = { // what each season changes: the shade and the sun, and the smoke against the sky
  winter: { day: { mul: [0.8, 0.92, 1.14], sun: [1.03, 1, 0.96] }, night: { mul: [0.27, 0.35, 0.6] }, rain: { mul: [0.27, 0.36, 0.52] } },
  green: { day: { mul: [0.9, 0.95, 1.08], sun: [1.06, 1, 0.9] }, night: { mul: [0.23, 0.29, 0.5] }, rain: { mul: [0.23, 0.3, 0.42] } },
};
const LAMPLIGHT = [0.8, 0.52, 0.22];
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
  glass: cols('#8cc0dc', '#7a5282', '#1a2850', '#1d2c42'), lit1: cols('#a4d0e2', '#ffbd62', '#f0a848', '#e6a44c'), lit2: cols('#98c8de', '#ea9560', '#c07838', '#b4743c'), lit3: cols('#b0d6e4', '#cf9fb0', '#5f8cc4', '#6490b4'),
  bulb: cols('#e4e2d8', '#ffe2a2', '#ffe3a0', '#ffe3a8'), headlamp: cols('#eef0ea', '#fff0c4', '#fff2c8', '#fff2cc'), taillamp: cols('#b04a44', '#e2503f', '#e0433a', '#e0433a'), pool: cols('#000000', '#b38a80', '#77705f', '#7c7768'),
  light0: cols('#f0453a', '#ff5a48', '#ff5a48', '#ff5a48'), light1: cols('#ffc931', '#ffe07a', '#ffe07a', '#ffe07a'), light2: cols('#2f9fe0', '#5cc4ff', '#5cc4ff', '#5cc4ff'), light3: cols('#3cba6a', '#6cf09a', '#6cf09a', '#6cf09a'),
  star: null, moon: null, cloud: cols('#ffffff', '#ffa48c', '#2c3f60', '#2c3745'), cloud2: cols('#e0f0f8', '#c8689a', '#253656', '#27313f'), smoke: cols('#f4f8fc', '#b07f92', '#2f4266', '#343f4e'),
};
const BANDS = [-215, -188, -166, -147, -130, -115, -101, -88, -76]; // where one shade of sky gives way to the next, on screen
const STOPS = { day: ['#4fa8e6', '#6fbcee', '#94d0f2', '#b9e2f4', '#dcf1f0'], dusk: ['#423f8c', '#70509a', '#b0589a', '#e66d7c', '#fb9a62', '#ffc774'], night: ['#0f1a3c', '#152550', '#1d3266', '#28427c', '#345490'], rain: ['#161d28', '#1b2431', '#212c3a', '#283443', '#2f3c4c'] };
const band = (n) => SKY.flatMap((k) => { const s = STOPS[k].map(hex), q = n / BANDS.length * (s.length - 1), i = Math.min(s.length - 2, F(q)); return lerp(s[i], s[i + 1], q - i).map(Math.round); });
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const step = (v, dz, by) => Math.round(v / by + dz) * by;

const drift = (x, y) => Math.sin(x * 0.11 + 2 * Math.sin(y * 0.07)) + Math.sin(y * 0.13 + x * 0.05) + (hash(F(x / 2), F(y / 2), 12) - 0.5) * 0.5;
/** What a surface looks like once it has snowed: `up` is how far it faces the sky. */
function snowed(m, up, x, y, z) {
  if (!WINTER || /^(glass|light|bulb|pool|headlamp|taillamp|coal|carrot|scarf|snow|x$)/.test(m)) return m;
  if (m === 'road' || m === 'mark') { const lane = [x - ROAD.lanes.down, x - ROAD.lanes.up].some((d) => Math.abs(Math.abs(d) - 8) < 5), main = x > ROAD.x0; return main ? (lane || drift(x, y * 0.4) < 0.5 ? m : drift(x, y) > 1.2 ? 'snow' : 'slush') : Math.abs(Math.abs(x + 40) - 9) < 4 || drift(x, y) < -0.6 ? m : drift(x, y) > 0.7 ? 'snow' : 'slush'; }
  if (m === 'pave' || m === 'path') return up > 0.9 && drift(x * 1.4, y * 1.4) > -0.2 ? 'snow' : hash(F(x / 2), F(y / 2), 5) > 0.55 ? 'slush' : m;
  if (/^(leaf|hedge|berry|fir)/.test(m)) return up > 0.34 + hash(F(x / 3), F(y / 3), F(z / 3)) * 0.42 ? 'snow' : m;
  if (/^(slate|tile)/.test(m)) return up > 0.5 && drift(x, y + z) < 1.25 ? 'snow' : m;
  return up > 0.6 ? 'snow' : m;
}

/** Every pixel's number, the colours of each number in each sky, and which pixels are a window or stand in front of the road. */
export function drawOutside(season) {
  WINTER = season === 'winter'; for (const k in LIGHT[season]) Object.assign(GRADE[k], LIGHT[season][k]);
  const { W, H, ox, oy } = OUT, s = town(), high = heights(s), r = render(s, { W, H, ox, oy, light: lights(high), ao: false });
  const N = W * H, keys = new Array(N), win = new Uint8Array(N), front = new Uint8Array(N), count = new Map(), winPx = new Map(), D = (i) => BAYER[(F(i / W) % 4) * 4 + (i % W) % 4];
  const table = new Map(), put = (i, k, c) => { keys[i] = k; if (!table.has(k)) table.set(k, c); count.set(k, (count.get(k) ?? 0) + 1); };
  const shadeOf = (r, i, W, far, dz) => { const m = r.base[i], o = (m === 'snow' ? 0.45 : 1) * r.off[i] + r.edge[i] * 0.6, e = [1, 0.97, 0.9, 0.78][r.line[i]]; let d = r.ch[i * 4] * e + o, n = r.ch[i * 4 + 1] * e + o * 0.8; const sun = r.ch[i * 4] > 0.95; d = Math.max(0.35, step(d, dz * 0.5, 0.09)); n = Math.max(0.35, step(n, dz * 0.4, 0.1)); const w = Math.max(0, step(r.ch[i * 4 + 2] * e, dz * 0.9, 0.16)); return [`${m}/${d.toFixed(2)}/${+sun}/${n.toFixed(2)}/${w.toFixed(2)}/${far}`, () => seen4(m, d, sun, n, w, far)]; };
  // the far edge of the town, flat against the sky
  const roofs = (x, a, seed) => { const w = 15 + seed * 5, k = F(x / w), u = x / w - k, h = hash(k, seed); return a + h * 7 + (h > 0.35 ? 5 * (1 - Math.abs(u - 0.5) * 2) : 0) + (hash(k, seed, 9) > 0.45 && u > 0.7 && u < 0.86 ? 8 : 0); };
  for (let i = 0; i < N; i++) {
    const x = i % W - ox, y = F(i / W) - oy, t = r.T[i], wx = y + x / 2 + t, wy = y - x / 2 + t, dz = D(i);
    const sky = y < HOR && (r.hitP[i] < 0 || r.base[i] && s.groups[s.prims[r.hitP[i]].g] === 'ground' || false);
    if (sky || r.hitP[i] < 0) {
      const f1 = HOR - roofs(x + 3, 8, 1), hill = HOR - 16 - 9 * Math.sin(x / 74 + 1.1) - 4 * Math.sin(x / 31), f2 = Math.min(hill, HOR - roofs(x + 900, 16, 2));
      if (y > f1) put(i, `far1/${hash(F(x / 3), F(y / 4), 8) > 0.965 && y > f1 + 3 ? 'w' : ''}`, () => (keys[i].endsWith('w') ? cols('#b4cfd8', '#ffb070', '#c08c48', '#9c7c4c') : WINTER ? cols('#a9c3da', '#96609a', '#213466', '#2b3f5c') : cols('#9cbccb', '#8f5688', '#1b2b56', '#22344a')));
      else if (y > f2) put(i, 'far2', () => (WINTER ? cols('#d3e4f3', '#d987a8', '#36508c', '#42587a') : cols('#a8cfc0', '#b86a8a', '#25386a', '#2a3d54')));
      else { let n = 0; while (n < BANDS.length && y + dz * 13 > BANDS[n]) n++; const q = hash(x, y, 2); put(i, n < 7 && q > 0.9955 ? `star${n}` : `sky${n}`, () => { const c = band(n); return keys[i][1] === 't' ? [...c.slice(0, 6), ...lerp(c.slice(6, 9), [226, 232, 238], q > 0.998 ? 0.85 : 0.5).map(Math.round), ...c.slice(9)] : c; }); }
      continue;
    }
    r.base[i] = snowed(r.base[i], r.ch[i * 4 + 3], wx, wy, t);
    const m = r.base[i], far = Math.max(0, Math.min(1, step((-(wx + wy) - 60) / 640, dz * 0.4, 0.125)));
    if (t > G + 2) front[i] = Math.max(1, Math.min(127, F((wx + wy + 100) / 8))) + (wx > 308 ? 128 : 0);
    if (m.startsWith('glass|')) { winPx.set(m, [...(winPx.get(m) ?? []), i]); put(i, 'glass', () => OWN.glass); continue; }
    if (OWN[m]) { put(i, m, () => OWN[m]); continue; }
    const [k, c] = shadeOf(r, i, W, far, dz); put(i, k, c);
  }
  // the moon: only the night can see it
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) for (const cx of [236]) { const x = cx + i, y = -119 + j, q = (y + oy) * W + x + ox, d = Math.hypot(i, j); if (d < 7.4 && Math.hypot(i - 3.4, j + 2) > 6.2 && /^s(ky|tar)/.test(keys[q])) { const n = +/\d/.exec(keys[q])[0], c = band(n); count.set(keys[q], count.get(keys[q]) - 1); put(q, 'moon' + n, () => [...c.slice(0, 6), 222, 230, 226, ...c.slice(9)]); } }
  // the cars that pass, drawn on their own: one coming towards us, one going away
  const CW = 96, CH = 82, cars = [0, 1, 2, 3].map((n) => { const q = new Scene(); q.at([0, 0, 0], n % 2 ? rz(Math.PI) : null, () => car(q, 'car', n < 2 ? 'cloth1' : 'carb', true)); return render(q, { W: CW, H: CH, ox: 48, oy: 50, light: lights(null), ao: false }); });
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
  return { folk: folk(), grade: structuredClone(GRADE), cls, win, front, pal, state, cars: { CW, CH, ox: 48, oy: 50, px: carKeys.map((a) => Uint8Array.from(a, (k) => (k ? to.get(k) + 1 : 0))) }, id: Object.fromEntries(fixed.map((k) => [k, to.get(k)])), road: [...new Set(roadish)], air: [...new Set(air)], tol, stacks: stacks(s, r) };
}
/** Chimneys whose tops are in plain sight, for a little smoke. */
function stacks(s, r) {
  const { W, H, ox, oy } = OUT, list = []; let n = 0;
  for (const p of s.prims) { if (!p.pot) continue; const x = Math.round((p.sx[0] + p.sx[1]) / 2 + ox), y = Math.round(p.sy[0] + oy); if (x < 8 || y < 30 || x > W - 8 || y > 300) continue; if (r.hitP[(y + 3) * W + x] === p.n && n++ % 2 === 0) list.push([x, y - 1]); }
  return list;
}

// ---------- the people ----------
// Each is drawn in four strides and four headings with numbers for skin, hair, coat and so on; the page dyes them.
const SLOT = ['skin', 'hair', 'top', 'legs', 'shoes', 'bag', 'white', 'line'];
export const FOLK = {
  CW: 52, CH: 56, ox: 26, oy: 48, y0: 84, wide: 17, kinds: { short: 0, long: 16, child: 32, dog: 48, bike: 64, umbrella: 72 }, grade: GRADE, lamp: LAMPLIGHT, g: -G, bikeLane: ROAD.lanes,
  // skin, hair, top, legs, shoes, bag
  cast: [ // way: +1 or -1 along y at x, or along x at y; `from` and `to` are where they come in and leave
    { kind: 'short', look: ['#8d5a3c', '#241a18', '#ffb31f', '#2c4a86', '#f4f1e8', '#d8382e'], x: 232, way: 1, from: -176, to: 320, at: 6, skies: 'dnkr' },
    { kind: 'long', look: ['#f0c09a', '#b5482a', '#e23f5e', '#2b2c4a', '#7a3a2a', '#3a9fb8'], x: 236, way: -1, from: 320, to: -176, at: 128, skies: 'dnkr' },
    { kind: 'dog', look: ['#241a18', '#8a5a34', '#d9a05c', '#c98c48', '#f4e4c8', '#d8382e'], x: 239, way: -1, from: 300, to: -196, at: 108, skies: 'dnkr', lead: 1 },
    { kind: 'short', look: ['#e8b48c', '#5a3a22', '#18a08c', '#3c3f4c', '#e8432e', '#f2c230'], x: 233, way: -1, from: 320, to: -176, at: -30, skies: 'dk', run: true },
    { kind: 'long', look: ['#5e3a28', '#1c1618', '#8a4fd0', '#f0e6d0', '#1f2230', '#ffb31f'], x: 235, way: 1, from: -176, to: 320, at: -90, skies: 'dnkr' },
    { kind: 'short', look: ['#c98d62', '#d8d4cc', '#2f7fd0', '#8a6a4a', '#33302e', '#5a4632'], x: -71, way: 1, from: -60, to: 520, at: 250, skies: 'dnkr' },
    { kind: 'long', look: ['#a86c48', '#2a1c1a', '#ff7a3c', '#2f6a5c', '#f4f1e8', '#e23f5e'], x: -74, way: -1, from: 520, to: -60, at: 330, skies: 'dkr' },
    { kind: 'short', look: ['#f0c09a', '#2a2422', '#d8382e', '#2c4a86', '#f4f1e8', '#ffb31f'], x: 360, way: 1, from: -60, to: 200, at: 20, skies: 'dkr' },
    { kind: 'child', look: ['#8d5a3c', '#241a18', '#ffd23a', '#2f7fd0', '#e8432e', '#18a08c'], y: 246, way: 1, from: 44, to: 158, at: 96, skies: 'dk', back: true },
    { kind: 'dog', look: ['#1c1618', '#f4f1e8', '#f8f4ea', '#e8dcc4', '#3a3230', '#2f7fd0'], y: 254, way: 1, from: 26, to: 140, at: 66, skies: 'dk', back: true },
    { kind: 'long', look: ['#e8b48c', '#d8d4cc', '#33a78a', '#4a4f7a', '#33302e', '#ffd23a'], y: 236, way: -1, from: 196, to: 196, at: 196, skies: 'dk', still: true },
    { kind: 'bike', look: ['#a86c48', '#ffd23a', '#e23f5e', '#2b2c4a', '#f4f1e8', '#22b0c8'], x: 264, way: -1, from: 340, to: -200, at: 9999, skies: 'dnk', bike: true },
  ],
};
/** Somebody on foot, facing local +y. `p` is the stride: 0 and 2 legs together, 1 and 3 apart. */
function walker(s, kind, p) {
  const child = kind === 'child', k = child ? 0.66 : 1, long = kind === 'long', q = [0, 1, 0, -1][p], up = q ? 0 : 0.8, at = (x, y, z) => [x * k, y * k, (z + up) * k];
  s.obj('who', 0, () => {
    for (const e of [-1, 1]) {
      const f = e * q * 5.2, lift = !q && (p === 0) === (e > 0) ? 2.2 : 0; s.rod(at(e * 2.5, 0, 16), at(e * 2.5, f * 0.55 + (lift ? 1.2 : 0), 9), 2.5 * k, 'legs'); s.rod(at(e * 2.5, f * 0.55 + (lift ? 1.2 : 0), 9), at(e * 2.5, f, 2.6 + lift), 2.1 * k, 'legs'); s.ell(e * 2.5 * k, (f + 1.4) * k, (1.5 + lift) * k, 2.2 * k, 3.4 * k, 1.7 * k, 'shoes');
      const g = -f * 0.95; s.rod(at(e * 5.7, 0, 25.4), at(e * 6.6, g * 0.6, 20), 1.9 * k, 'top'); s.rod(at(e * 6.6, g * 0.6, 20), at(e * 6.4, g + 1, 16), 1.7 * k, 'top'); s.ell(...at(e * 6.4, g + 1.3, 14.6), 1.7 * k, 1.7 * k, 1.7 * k, 'skin');
    }
    s.ell(...at(0, 0, 21.4), 5.6 * k, 3.9 * k, 7.6 * k, 'top'); if (long) s.cyl(0, 0, (10 + up) * k, 6.4 * k, 5 * k, 10 * k, 'top');
    if (!WINTER) { if (!child) s.box(-3.4, -6.6, 18 + up, 3.4, -3, 26 + up, 'bag'); } else { s.cyl(0, 0, (25.4 + up) * k, 5.4 * k, 5 * k, 3.4 * k, 'bag'); s.rod(at(2.4, 4, 26), at(3, 5, 19), 1.4 * k, 'bag'); }
    const h = child ? 6 : 5.6, z = (child ? 33 : 33) * k + up; s.ell(0, 0.3, z, h, h, h, (l, n) => (n[2] > 0.42 || n[1] < -0.1 || (Math.abs(n[0]) > 0.82 && n[2] > -0.2) ? { c: 'hair' } : { c: 'skin' }));
    s.ell(0, -0.9, z + (WINTER ? 0.6 : 1.6), h + 0.4, h, h * 0.86, 'hair'); if (WINTER) s.ell(0, -0.4, z + 2.6, h + 0.9, h + 0.7, h * 0.86, (l) => (l[2] < 0 ? 'x' : { c: 'bag', v: l[2] < 1.8 ? 0.16 : F(Math.atan2(l[1], l[0]) * 4 + 40) % 2 ? -0.08 : 0 })); if (WINTER) s.ell(0, -0.6, z + h + 3, 2.2, 2.2, 2, 'white'); if (long) s.ell(0, -3.6, z - 4, 5, 3, 7, 'hair');
  });
}
function dog(s, p) {
  s.obj('dog', 0, () => {
    const q = [0, 1, 0, -1][p]; s.ell(0, 0, 8.4, 3, 6.6, 3.2, (l, n) => ({ c: WINTER && Math.abs(l[1]) < 4.4 && l[2] > -2 ? 'bag' : n[1] < -0.5 ? 'hair' : 'top' })); for (const [x, y, e] of [[-1.8, 4.6, 1], [1.8, 4.6, -1], [-1.8, -4.6, -1], [1.8, -4.6, 1]]) s.rod([x, y, 7], [x, y + q * e * 2.6, 0.8], 1.2, 'legs');
    s.cyl(0, 5.4, 9, 2.4, 2.2, 3.2, 'bag'); s.ell(0, 7.6, 13.4, 3.1, 3.4, 3, 'top'); s.ell(0, 10.6, 12.4, 1.6, 2.2, 1.5, 'shoes'); s.ell(0, 12.4, 13, 0.9, 0.8, 0.8, 'skin'); for (const e of [-1, 1]) s.ell(e * 2.8, 6.8, 13.6, 1.1, 1.6, 2.8, 'hair'); s.rod([0, -6, 9.6], [q * 1.4, -9.6, 14], 0.9, 'hair');
  });
}
function bike(s, p) {
  const a = p / 2 * Math.PI, side = basis([0, 1, 0], [0, 0, 1], [1, 0, 0]);
  s.obj('bike', 0, () => {
    for (const y of [-13, 13]) s.prism([-0.8, y, 8.5], side, Array.from({ length: 16 }, (_, i) => [8.5 * Math.cos(i / 8 * Math.PI), 8.5 * Math.sin(i / 8 * Math.PI)]), 1.6, (l) => { const d = Math.hypot(l[0], l[1]); return d > 6.6 ? { c: 'line' } : d < 1.6 ? { c: 'white' } : 'x'; });
    for (const [b, c] of [[[0, -13, 8.5], [0, -5, 20]], [[0, -13, 8.5], [0, -1, 8]], [[0, -1, 8], [0, -5, 21]], [[0, -5, 19], [0, 9, 20]], [[0, -1, 8], [0, 9, 19]], [[0, 13, 8.5], [0, 9, 24]]]) s.rod(b, c, 1.1, 'bag'); s.rod([-5, 9.5, 24.5], [5, 9.5, 24.5], 0.9, 'line'); s.ell(0, -5.6, 22, 2, 4, 1.2, 'line');
    for (const e of [-1, 1]) { const f = [e * 3, -1 + Math.cos(a) * 3.4 * e, 8 + Math.sin(a) * 3.4 * e]; s.rod([e * 2.4, -4.4, 24], [e * 3, 4, 17 + Math.sin(a) * 1.8 * e], 2.3, 'legs'); s.rod([e * 3, 4, 17 + Math.sin(a) * 1.8 * e], f, 1.9, 'legs'); s.ell(f[0], f[1] + 1, f[2], 1.8, 3, 1.5, 'shoes'); s.rod([e * 4.6, 1.6, 35], [e * 4.8, 8.8, 25.6], 1.7, 'top'); s.ell(e * 4.8, 9.4, 25.2, 1.6, 1.6, 1.6, 'skin'); }
    s.rod([0, -4, 26], [0, 1, 34], 4.4, 'top'); s.ell(0, 3.4, 42, 5.2, 5.2, 5.4, 'skin'); s.ell(0, 2.4, 44.6, 5.8, 6.6, 4.2, 'hair');
  });
}
function folk() {
  const { CW, CH, ox, oy } = FOLK, light = lights(null), cells = [], turns = [null, rz(Math.PI), rz(-Math.PI / 2), rz(Math.PI / 2)];
  const shot = (turn, draw) => {
    const s = new Scene(); s.at([0, 0, 0], turn, () => draw(s)); const r = render(s, { W: CW, H: CH, ox, oy, light, ao: false }), out = new Uint8Array(CW * CH);
    for (let i = 0; i < out.length; i++) if (r.hitP[i] >= 0 && SLOT.includes(r.base[i])) { const v = r.ch[i * 4] * [1, 1, 0.96, 0.9][r.line[i]] + r.off[i]; out[i] = 1 + SLOT.indexOf(r.base[i]) * 8 + Math.max(0, Math.min(5, Math.round((v - 0.62) / 0.12))); }
    const edge = []; for (let i = CW; i < out.length - CW; i++) if (!out[i] && [i - 1, i + 1, i - CW, i + CW].some((j) => out[j] && out[j] < 57)) edge.push(i); for (const i of edge) out[i] = 1 + 7 * 8; return out;
  };
  for (const kind of ['short', 'long', 'child']) for (const t of turns) for (let p = 0; p < 4; p++) cells.push(shot(t, (s) => walker(s, kind, p)));
  for (const t of turns) for (let p = 0; p < 4; p++) cells.push(shot(t, (s) => dog(s, p)));
  for (const t of turns.slice(0, 2)) for (let p = 0; p < 4; p++) cells.push(shot(t, (s) => bike(s, p)));
  cells.push(shot(null, (s) => s.obj('u', 0, () => { s.rod([4, 2, 18], [4, 2, 42], 0.7, 'line'); s.ell(4, 2, 36, 13, 13, 9, (l, n) => (l[2] < 0.5 ? 'x' : { c: 'bag', v: Math.floor((Math.atan2(l[1], l[0]) / Math.PI + 1) * 4) % 2 ? -0.1 : 0.06 })); })));
  return cells;
}
