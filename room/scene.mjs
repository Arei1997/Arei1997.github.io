import { Scene, rz, ry, rx, basis, compose, hash, rng, norm } from './engine.mjs';
import { frame } from './flow.mjs';
import { fightPixel } from './fight.js';

// The car is a Toyota Supra Mk5. The yellow is a free choice: change it here.
export const SUPRA_COLOUR = '#e8b62c';

export const RW = 224, RD = 204, RH = 126, TH = 8; // room size and wall thickness
export const VIEW = { W: 460, H: 376, ox: 222, oy: 143 };
export const WINDOW = { y0: 58, y1: 112, z0: 68, z1: 112 };
/** The two live screens: the plane they lie in and their extent. */
export const SCREENS = {
  monitor: { axis: 'x', at: 15, a0: 47, a1: 103, z0: 37, z1: 61 }, // u runs from a1 to a0 (left to right as seen)
  tv: { axis: 'y', at: 25, a0: 116, a1: 150, z0: 27, z1: 53 },
};
export const ID = { monitor: 1, papers: 2, laptop: 3, drawers: 4, whiteboard: 5, bookshelf: 6, piano: 7, console: 8, records: 9, guitars: 10, car: 11, lego: 12, pokemon: 13, prints: 14, cat: 15 };

const P = {
  wall: '#e4e2de', wallR: '#e9e7e3', panel: '#55555c', panelD: '#3f3f46', cut: '#1f1f23', cutTop: '#35353b', cutSide: '#33333a', chair: '#5a5a63',
  oak: ['#c98d4f', '#c08446', '#d0965a', '#b97c42', '#c78a50'],
  walnut: '#7a4a30', walnutD: '#5f3724', pine: '#d3a469', white: '#f3efe2', black: '#2d2c33', steel: '#8f959c',
  brick: '#b0442c', buff: '#dcbc86', cream: '#f0e5c8', leaf: '#4f8f4c', leaf2: '#3b7544', terra: '#c06a42', navy: '#35506f', teal: '#3b8187',
};
const F = Math.floor;

// ---------- small textures ----------
const FONT = { T: '722222', E: '746447', S: '743117', C: '744447', O: '755557', D: '655556' };
/** Is pixel (u, v) of a 3x6 string lit? v runs down. */
const text = (s, u, v) => {
  if (u < 0 || v < 0 || v >= 6) return false;
  const k = F(u / 4), i = F(u) % 4;
  return k < s.length && i < 3 && !!((parseInt(FONT[s[k]][F(v)], 16) >> (2 - i)) & 1);
};
const grain = (a, b, s = 1) => (hash(F(a * s), F(b / 9), 3) - 0.5) * 0.06;
const wood = (c, along = 0) => (l) => ({ c, v: grain(l[(along + 1) % 3] + (along === 2 ? 0 : l[2]), l[along]) });

export function herringbone(x, y) {
  const w = 7, n = 4, i = F(x / w), j = F(y / w), fx = x - i * w, fy = y - j * w;
  const m = (((i - j) % (2 * n)) + 2 * n) % (2 * n);
  let id, gap;
  if (m < n) { id = hash(i - m, j, 1); gap = fy < 1 || (m === 0 && fx < 1); }
  else { const q = m - n; id = hash(i, j + q, 2); gap = fx < 1 || (q === n - 1 && fy < 1); }
  return { c: P.oak[F(id * 5)], v: (gap ? -0.2 : 0) + (hash(F(id * 999), 7) - 0.5) * 0.09 };
}

const vort = frame();
/** The computed flow, red one way and blue the other, as in the thesis plots. */
export function flowColour(u, v) {
  const x = Math.min(vort.nx - 1, Math.max(0, F(u))), y = Math.min(vort.ny - 1, Math.max(0, F(v))), q = vort.w[y * vort.nx + x];
  return q === 99 ? '#3a3d42' : q < -2 ? '#2f62a8' : q < -0.6 ? '#7fa8cf' : q < 0.6 ? '#f4f1e6' : q < 2 ? '#e09a7f' : '#b2392a';
}

/** `book` slides a book out of the shelves and `drawer` pulls a drawer open. */
export function buildRoom({ night = false, cat = {}, book: pulled = false, drawer = false } = {}) {
  const s = new Scene();
  const shell = { shell: true };

  // ---------- shell ----------
  s.obj('floor', 0, () => {
    s.box(0, 0, -11, RW, RD, 0, (l, n) => (n[2] > 0.5 ? herringbone(l[0], l[1]) : { c: n[0] > 0.5 ? P.cutSide : P.cut, v: l[2] > -2 ? 0.25 : 0 }), { ...shell, kind: (l, n) => (n[2] > 0.5 ? 1 : 0) });
  });
  const panel = (a, z, c, lift) => {
    if (z < 6) return { c: P.panel, v: z > 5 ? 0.14 : 0.03 };
    if (z < 33) return { c: P.panel, v: ((a % 9) + 9) % 9 < 1 ? -0.16 : 0 };
    if (z < 36) return { c: P.panel, v: z > 35 ? 0.2 : 0.06 };
    return { c, v: lift + (z < 37 ? -0.1 : 0) };
  };
  s.obj('walls', 0, () => {
    // Left wall, with a real hole for the window.
    const mat = (l, n) => (n[0] > 0.5 ? panel(l[1], l[2], P.wall, 0.23) : { c: n[2] > 0.5 ? P.cutTop : P.cut, v: n[2] > 0.5 ? 0 : 0.05 });
    const { y0, y1, z0, z1 } = WINDOW;
    s.box(-TH, -TH, -11, 0, RD, z0, mat, shell);
    s.box(-TH, -TH, z1, 0, RD, RH, mat, shell);
    s.box(-TH, -TH, z0, 0, y0, z1, mat, shell);
    s.box(-TH, y1, z0, 0, RD, z1, mat, shell);
    s.box(0, -TH, -11, RW, 0, RH, (l, n) => (n[1] > 0.5 ? panel(l[0], l[2], P.wallR, 0.17) : { c: n[2] > 0.5 ? P.cutTop : P.cutSide, v: 0.05 }), shell);
  });
  s.obj('window', 0, () => {
    const { y0, y1, z0, z1 } = WINDOW, my = (y0 + y1) / 2, mz = z0 + 27;
    s.box(-7.5, y0, z0, -7, y1, z1, (l) => {
      const h = (l[2] - z0) / (z1 - z0), hill = 0.28 + 0.1 * Math.sin(l[1] / 9) + 0.05 * Math.sin(l[1] / 3.1);
      if (night) return h < hill ? { c: '#1b2b3b', e: 0.8 } : { c: hash(F(l[1]), F(l[2])) > 0.985 ? '#e8e6cf' : h < 0.55 ? '#33507a' : '#263d63', e: 1 };
      return h < hill ? { c: h < hill - 0.12 ? '#6d9a76' : '#8fb594', e: 1 } : { c: h > 0.72 ? '#bfdde6' : '#dcebe6', e: 1 };
    }, { solid: false, kind: 6 }); // the page draws the view: see life.js
    const part = { kind: 26 }, fr = (a, b, c, d) => s.box(-6, a, b, 1.5, c, d, P.white, part); // 26: the rest of the window, which can be pressed too
    fr(y0, z0, y0 + 3, z1); fr(y1 - 3, z0, y1, z1); fr(y0, z1 - 3, y1, z1); fr(y0, z0, y1, z0 + 3);
    s.box(-5, my - 1, z0, 0, my + 1, z1, P.white, part); s.box(-5, y0, mz, 0, y1, mz + 2, P.white, part);
    s.box(0, y0 - 3, z0 - 2, 6, y1 + 3, z0, P.white, part);
    // Rolled blind and its cord.
    s.box(0, y0 - 2, z1 - 6, 4, y1 + 2, z1 + 3, (l) => ({ c: P.buff, v: F(l[2]) % 3 ? 0 : -0.08 }), part);
    s.rod([3, y1 - 5, z1 - 5], [3, y1 - 5, z1 - 17], 0.5, P.white);
  });

  // ---------- rug ----------
  s.obj('rug', 0, () => {
    const x0 = 66, x1 = 172, y0 = 66, y1 = 160;
    s.box(x0, y0, 0, x1, y1, 1, (l, n) => {
      if (n[2] < 0.5) return '#2f2f35';
      const u = l[0] - x0, v = l[1] - y0, e = Math.min(u, x1 - x0 - u, v, y1 - y0 - v);
      if (e < 2) return '#1c1c20';
      if (e < 4) return P.cream;
      if (e < 10) return { c: F((u + v) / 4) % 2 ? '#a3262c' : '#26262b' };
      if (e < 12) return P.cream;
      const a = Math.abs(u - 53), b = Math.abs(v - 47), d = a + b * 1.05; // a medallion, with a small star in each corner
      const star = Math.abs(a - 32) + Math.abs(b - 27);
      const c = d < 5 ? P.cream : d < 11 ? '#a3262c' : d < 13 ? P.cream : d < 24 ? '#1c1c20' : d < 26 ? P.cream : d < 34 ? '#a3262c' : d < 36 ? '#cfcac0' : star < 2 ? P.cream : star < 6 ? '#a3262c' : star < 7.5 ? '#cfcac0' : '#2f2f35';
      return { c, v: (hash(F(u), F(v)) - 0.5) * 0.05 };
    }, { kind: 1, solid: false });
    for (let v = y0; v < y1; v += 3) { s.box(x0 - 3, v, 0, x0, v + 1, 0.5, P.cream, { kind: 1, solid: false }); s.box(x1, v, 0, x1 + 3, v + 1, 0.5, P.cream, { kind: 1, solid: false }); }
  });

  // ---------- desk with the big monitor and the laptop ----------
  const book = (x, y, z, w, d, h, c, band) => s.box(x, y, z, x + w, y + d, z + h, (l) => {
    const v = l[2] - z; return { c: band && (F(v) === F(h - 4) || F(v) === 2) ? P.cream : c };
  });
  s.obj('desk', 0, () => {
    s.box(2, 38, 27, 37, 130, 30, wood(P.pine, 1));
    for (const [x, y] of [[4, 40], [33, 40]]) s.box(x, y, 0, x + 2, y + 2, 27, P.black);
    s.box(4, 108, 0, 34, 127, 27, (l, n) => {
      const z = l[2]; if (n[0] < 0.5) return P.walnut;
      if (F(z) % 9 === 0) return { c: P.walnutD, v: -0.2 };
      return { c: P.walnut, v: Math.abs(l[1] - 117.5) < 3 && F(z) % 9 === 6 ? 0.5 : 0 };
    });
    s.rod([5, 42, 6], [5, 106, 6], 0.8, P.black);
  });
  const sc = SCREENS.monitor;
  s.obj('monitor', ID.monitor, () => {
    s.cyl(12, 75, 30, 8, 7, 1, P.black); s.box(9, 73, 31, 12, 77, 40, P.black);
    const on = (l, n) => n[0] > 0.5 && l[1] > sc.a0 && l[1] < sc.a1 && l[2] > sc.z0 && l[2] < sc.z1;
    s.box(12, sc.a0 - 2, sc.z0 - 3, sc.at, sc.a1 + 2, sc.z1 + 2, (l, n) => {
      if (n[0] < 0.5) return P.black;
      if (on(l, n)) return { c: flowColour(14 + ((sc.a1 - l[1]) / (sc.a1 - sc.a0)) * 196, ((sc.z1 - l[2]) / (sc.z1 - sc.z0)) * 84), e: 1 };
      return { c: P.black, v: l[2] < sc.z0 - 1 && Math.abs(l[1] - 75) < 1 ? 0.6 : 0.08 };
    }, { kind: (l, n) => (on(l, n) ? 2 : 0) });
  });
  s.obj('keyboard', 0, () => {
    s.box(21, 60, 30, 30, 87, 31.5, (l, n) => (n[2] > 0.5 ? { c: '#d9d5c8', v: F(l[0]) % 3 === 2 || F(l[1]) % 3 === 2 ? -0.22 : 0.08 } : '#d9d5c8'));
    s.ell(26, 53, 31, 3, 2, 1.6, '#d9d5c8');
  });
  s.obj('laptop', ID.laptop, () => s.at([24, 113, 30], null, () => {
    s.box(-9, -11, 0, 6, 11, 1.4, (l, n) => (n[2] > 0.5 && l[0] < 0 && Math.abs(l[1]) < 9.5 ? { c: '#4a4c55', v: (F(l[0]) + F(l[1])) % 2 ? 0.1 : -0.12 } : '#b8bcc0'));
    s.at([-9, 0, 1], ry(-0.22), () => s.box(-1.2, -11, 0, 0, 11, 15, (l, n) => {
      if (n[0] < 0.5 || Math.abs(l[1]) > 10 || l[2] < 1.2 || l[2] > 14) return '#9da2a8';
      const r = F((14 - l[2]) / 2), u = 10 - l[1], ind = [0, 2, 2, 4, 4, 2, 0][r] ?? 0, len = [9, 12, 7, 11, 6, 9, 5][r] ?? 0;
      const on = F(14 - l[2]) % 2 === 0 && u > 1 + ind && u < 1 + ind + len;
      return { c: on ? ['#e2b45c', '#8fc7a4', '#e58a6c', '#c9d4d8'][(r * 3 + F(u / 4)) % 4] : '#1f2a2c', e: 1 };
    }));
  }));
  s.obj('mug', 0, () => {
    s.cyl(31, 97, 30, 2.6, 2.6, 5, (l, n) => (n[2] > 0.5 && Math.hypot(l[0], l[1]) < 1.9 ? '#4a2c1c' : P.brick));
    s.ell(31, 100, 32.5, 0.8, 1.6, 1.7, P.brick);
  });
  s.obj('desklamp', 0, () => {
    s.cyl(9, 124, 30, 4, 4, 1.5, P.panelD);
    s.rod([9, 124, 31], [6, 127, 50], 0.8, P.panelD, { ends: 1 }); s.rod([6, 127, 50], [15, 120, 67], 0.8, P.panelD, { ends: 1 });
    s.cyl(17, 118, 60, 5.5, 2.2, 7, (l, n) => (n[2] < -0.5 ? { c: '#ffe9ac', e: 1.1 } : { c: P.panelD, v: night ? 0.35 : 0.1 }), { kind: (l, n) => (n[2] < -0.5 ? 7 : 5) });
  });
  s.obj('chair', 0, () => {
    const cx = 57, cy = 79;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.5; s.rod([cx, cy, 4], [cx + 9 * Math.cos(a), cy + 9 * Math.sin(a), 2], 1, P.black); s.ell(cx + 9.5 * Math.cos(a), cy + 9.5 * Math.sin(a), 1.5, 1.6, 1.6, 1.6, '#1f1f25'); }
    s.cyl(cx, cy, 4, 1.2, 1.2, 12, P.steel);
    s.box(cx - 10, cy - 10, 16, cx + 9, cy + 10, 20, P.chair);
    s.at([cx + 8, cy, 18], ry(0.14), () => { s.box(0, -1.5, 0, 1.5, 1.5, 10, P.black); s.box(0, -9, 8, 3, 9, 29, (l, n) => ({ c: P.chair, v: n[0] > 0.5 && (Math.abs(l[1]) > 7.5 || l[2] < 10 || l[2] > 27) ? -0.09 : 0 })); });
  });

  // ---------- piano ----------
  const py0 = 140, py1 = 194;
  s.obj('piano', ID.piano, () => {
    const w = '#6b3b2a', wd = '#54301f';
    s.box(3, py0, 0, 20, py1, 46, (l, n) => {
      if (n[0] < 0.5) return { c: w, v: grain(l[0], l[2]) };
      const y = l[1] - py0, z = l[2], W = py1 - py0;
      const pan = (a, b, c, d) => y > a && y < b && z > c && z < d;
      const rim = (a, b, c, d) => pan(a, b, c, d) && !pan(a + 1, b - 1, c + 1, d - 1);
      if (rim(4, W - 4, 4, 19) || rim(3, 17, 33, 43) || rim(W - 17, W - 3, 33, 43) || rim(18, W - 18, 33, 43)) return { c: wd, v: -0.08 };
      return { c: w, v: grain(z * 0.7, y) };
    });
    s.box(2, py0 - 1, 46, 22, py1 + 1, 48.5, wood(w, 1));
    // Keybed, cheeks, fallboard and legs.
    s.box(20, py0, 20, 34, py1, 24, w);
    s.box(20, py0, 24, 34, py0 + 3, 28, w); s.box(20, py1 - 3, 24, 34, py1, 28, w);
    s.box(20, py0 + 3, 24, 22, py1 - 3, 31, wd);
    s.box(30, py0 + 1, 0, 33, py0 + 4, 20, w); s.box(30, py1 - 4, 0, 33, py1 - 1, 20, w);
    s.box(22, py0 + 3, 24, 33, py1 - 3, 25.6, (l, n) => (n[2] > 0.5 ? { c: '#f6f1e2', v: F(l[1] - py0 - 3) % 3 === 2 ? -0.3 : 0.02 } : { c: '#e9e2cf', v: F(l[1] - py0 - 3) % 3 === 2 ? -0.2 : 0 }),
      { kind: (l) => (F(l[1] - py0 - 3) % 3 === 2 ? 0 : 10 + 15 - F((l[1] - py0 - 3) / 3)) });
    for (let k = 0; k < 15; k++) if (![2, 6].includes(k % 7)) { const y = py1 - 3 - 3 * (k + 1); s.box(22, y - 0.5, 25.6, 28, y + 1.5, 27, '#26252b'); }
    // Sheet music on the desk.
    s.at([20.2, 167, 32], ry(-0.12), () => {
      for (const o of [-11, 0.6]) s.box(0, o, 0, 0.8, o + 10.4, 13, (l, n) => {
        if (n[0] < 0.5) return P.white;
        const v = 13 - l[2], u = l[1] - o, r = F(v) % 5;
        const note = r === 1 + (F(u * 1.3) % 2) && hash(F(u / 2), F(v / 5), o) > 0.45 && u > 1 && u < 9.5;
        return { c: note ? '#35333a' : P.white, v: !note && v > 1 && r < 3 && r % 2 === 0 && u > 1 && u < 9.5 ? -0.16 : 0.12 };
      });
    });
    for (const y of [163, 167, 171]) s.box(20, y - 1, 2, 24, y, 3, '#d8a94c');
  });
  s.obj('metronome', 0, () => s.prism([10, 184, 48.5], basis([0, 1, 0], [0, 0, 1], [1, 0, 0]), [[-4, 0], [4, 0], [2, 12], [-2, 12]], 5, (l, n) => (n[2] > 0.5 && Math.abs(l[0] - (l[1] - 1) * 0.12) < 0.6 && l[1] > 1 ? '#e8d9a8' : P.walnutD)));
  s.obj('stool', 0, () => {
    for (const [x, y] of [[42, 158], [53, 158], [42, 174], [53, 174]]) s.box(x, y, 0, x + 2, y + 2, 15, P.walnutD);
    s.box(41, 157, 15, 56, 177, 17, P.walnutD); s.box(41.5, 157.5, 17, 55.5, 176.5, 20, (l, n) => ({ c: P.panelD, v: n[2] > 0.5 && (Math.abs(l[1] - 162) < 0.6 || Math.abs(l[1] - 172) < 0.6) ? -0.1 : 0.05 }));
  });

  const r = rng(11);
  const mut = ['#a5452f', '#35506f', '#3c6650', '#d2a55a', '#7c5a7a', '#c9c0a8', '#56707a', '#8a3c3c', '#d8cba6', '#4a4650'];
  const leafy = (x, y, z, n, R, len, up, seed, cs = [P.leaf, P.leaf2, '#67a356']) => {
    const q = rng(seed);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + q() * 0.6, e = up + (q() - 0.5) * 0.7, L = len * (0.7 + q() * 0.5);
      const d = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)], c = [x + d[0] * R, y + d[1] * R, z + d[2] * R];
      s.rod([x, y, z], c, 0.45, '#5b7a3e', { solid: false });
      const X = norm(d), Y = norm([-Math.sin(a), Math.cos(a), 0]), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
      s.ell(c[0] + d[0] * L * 0.6, c[1] + d[1] * L * 0.6, c[2] + d[2] * L * 0.6, L, L * 0.45, L * 0.16, (l) => ({ c: cs[i % cs.length], v: Math.abs(l[1]) < 0.35 ? 0.1 : 0 }), { m: basis(X, Y, Z) });
    }
  };

  // ---------- framed prints: three compositions made for this room, bold and abstract ----------
  const print = (name, axis, a0, a1, z0, z1, fr, tex, mat = 2) => s.obj(name, ID.prints, () => {
    const W = a1 - a0, H = z1 - z0;
    const f = (l, n) => {
      if (n[axis === 'x' ? 0 : 1] < 0.5) return fr;
      const u = axis === 'x' ? a1 - l[1] : l[0] - a0, v = z1 - l[2];
      if (u < 1.5 || v < 1.5 || u > W - 1.5 || v > H - 1.5) return fr;
      const m = 1.5 + mat;
      if (u < m || v < m || u > W - m || v > H - m) return { c: '#f7f3e6', v: 0.05 };
      return tex(u - m, v - m, W - 2 * m, H - 2 * m);
    };
    axis === 'x' ? s.box(0, a0, z0, 2, a1, z1, f) : s.box(a0, 0, z0, a1, 2, z1, f);
  });
  const lift = 0.2; // the left wall is in shade, so its prints get a little help
  print('print1', 'x', 138, 165, 62, 106, P.black, (u, v, W, H) => { // ribbons folding down the sheet
    const q = u + 5 * Math.sin(v / 5.2) + 2 * Math.sin(v / 2.9 + 1);
    return { c: ['#ef7f5a', '#f6c7c0', '#2c4fa3', '#f3b63f', '#1f7a6b', '#f6c7c0'][((F(q / 4) % 6) + 6) % 6], v: lift };
  });
  print('print2', 'x', 170, 197, 62, 106, P.black, (u, v, W, H) => { // stacked half-discs
    const h = H / 4, k = F(v / h), y = v - k * h, d = Math.hypot(u - (k % 2 ? W : 0) - (k % 2 ? -W / 2 : W / 2), k % 2 ? y : h - y);
    const c = [['#e4572e', '#f7d6c4'], ['#f2c14e', '#2f3e78'], ['#6fb1a0', '#f3e9d2'], ['#e98aa0', '#7a2e4d']][k % 4];
    return { c: d < h * 0.52 ? c[1] : d < h * 0.98 ? c[0] : k % 2 ? '#f3e9d2' : '#22305f', v: lift };
  });
  print('print3', 'y', 182, 216, 60, 106, P.walnutD, (u, v, W, H) => { // a sheet of checks pulled by a lens
    const x = u - W * 0.52, y = v - H * 0.45, d = Math.hypot(x, y), k = d < 13 ? 0.45 + (0.55 * d) / 13 : 1;
    const a = F((x * k) / 4 + 50) + F((y * k) / 4 + 50);
    if (d < 13) return a % 2 ? '#e8503a' : '#f7c9b8';
    return a % 2 ? '#243a6b' : '#f3ead6';
  });

  // ---------- the guitars and an amplifier, near the corner ----------
  const face = basis([0, 1, 0], [0, 0, 1], [1, 0, 0]);
  s.obj('amp', ID.guitars, () => {
    s.box(3, 14, 1, 15, 34, 22, (l, n) => {
      if (n[0] < 0.5) return { c: '#3a3433' };
      const u = (l[1] - 14) * 0.9, z = l[2];
      if (z > 17) return { c: '#c9b687', v: F(u) % 3 === 1 && F(z) === 19 && u > 2 && u < 16 ? -0.5 : 0 };
      if (u < 1.5 || u > 16.5 || z < 3) return '#3a3433';
      return { c: '#8d7a5c', v: (F(u) + F(z)) % 2 ? 0.05 : -0.1 };
    });
    s.rod([9, 20, 22], [9, 28, 22], 0.9, '#3a3433');
  });
  s.obj('acoustic', ID.guitars, () => {
    const half = [[0, 0], [0.4, 4], [2, 6.8], [5, 8], [8, 7.2], [11, 5.4], [13, 5], [15.5, 5.9], [18, 5.8], [20, 4], [20.8, 1.5]];
    const poly = [...half.map(([v, w]) => [w, v]), ...half.slice(1).reverse().map(([v, w]) => [-w, v])];
    s.at([1.5, 43, 55], null, () => {
      s.prism([0, 0, 0], face, poly, 3.6, (l, n) => {
        if (n[2] < 0.5) return '#7c4528';
        const [u, v] = l, q = Math.hypot(u, v - 13.6);
        if (q < 2.4) return '#2b1a14'; if (q < 3.3) return '#7c4528';
        if (Math.abs(v - 5.4) < 0.9 && Math.abs(u) < 3.2) return '#4b2a1c';
        if (v > 5.4 && Math.abs(u) < 1.4 && F(u + 9) % 2 === 0) return { c: '#e0a75a', v: 0.24 };
        return { c: '#dda255', v: Math.abs(u) > 6.4 ? 0.02 : 0.12 };
      });
      s.box(3, -1.3, 17, 4.6, 1.3, 40, (l, n) => ({ c: '#4b2a1c', v: n[0] > 0.5 && F(l[2]) % 3 === 0 ? 0.4 : 0 }));
      s.prism([2.4, 0, 40], face, [[-1.6, 0], [1.6, 0], [2.3, 7], [-2.3, 7]], 1.6, '#7c4528');
      for (const z of [42, 44, 46]) for (const y of [-2.8, 2.8]) s.box(2.6, y - 0.7, z - 0.5, 3.8, y + 0.7, z + 0.6, '#d9d5c8');
      s.box(-1, -2.8, 38.4, 3, 2.8, 40, P.black);
    });
  });
  s.obj('electric', ID.guitars, () => {
    // Hung on the wall: an asymmetric solid body with two horns, scratchplate, pickups and a slim neck.
    const poly = [[0, 0], [4.6, 0.6], [7, 3], [7, 6.4], [5, 9.6], [5.2, 12], [7.4, 15.6], [6, 16.8], [3, 14.4], [0, 13.6], [-2.6, 14.6], [-5.6, 19], [-7.4, 18], [-6.4, 13], [-5.2, 9.6], [-6.8, 6], [-6.4, 2.4], [-4, 0.4]];
    s.at([2, 23, 56], null, () => {
      s.prism([0, 0, 0], face, poly, 2.6, (l, n) => {
        if (n[2] < 0.5) return '#7a2418';
        const [u, v] = l;
        if (Math.abs(u) < 2.6 && (F(v) === 5 || F(v) === 9)) return { c: '#26252b', v: 0.05 };
        if (Math.abs(u) < 2.4 && F(v) === 2) return { c: '#cfd3d6', v: 0.2 };
        if (u > -3.4 && u < 4.6 && v > 3.4 && v < 12.4 && u + v * 0.3 < 6.4) return { c: P.white, v: 0.1 };
        return { c: '#cc3f2a', v: 0.16 };
      });
      s.box(2, -1.2, 13, 3.8, 1.2, 38, (l, n) => ({ c: '#8a5a34', v: n[0] > 0.5 && F(l[2]) % 3 === 0 ? 0.45 : 0.1 }));
      s.prism([1.6, 0, 38], face, [[-1.4, 0], [1.4, 0], [3.2, 4], [2.6, 8], [-1.2, 7]], 1.4, { c: '#d3a469', v: 0.1 } && '#d3a469');
      for (const z of [40, 42, 44]) s.box(2, -2.6, z, 3, -1.2, z + 1, '#d9d5c8');
      s.box(0, -2.6, 36.6, 2, 2.6, 38.2, P.black);
    });
  });

  // ---------- bookshelf ----------
  s.obj('bookshelf', ID.bookshelf, () => {
    const x0 = 8, x1 = 48, d = 16, H = 102, c = '#8a5636';
    s.box(x0, 0, 0, x1, 1, H, '#5c3724');
    s.box(x0, 1, 0, x0 + 2, d, H, wood(c, 2)); s.box(x1 - 2, 1, 0, x1, d, H, wood(c, 2)); s.box(x0, 1, H - 2, x1, d + 1, H, wood(c, 0)); s.box(x0, 1, 0, x1, d, 4, c);
    const zs = [4, 25, 45, 64, 83];
    zs.slice(1).forEach((z) => s.box(x0 + 2, 1, z - 2, x1 - 2, d - 1, z, wood(c, 0)));
    const q = rng(29);
    const run = (z, a, b, hi) => { let x = a; while (x < b - 1.5) { const t = Math.min(b - x, 2 + F(q() * 2.6)), h = Math.min(hi, hi - 5 + F(q() * 5)), k = mut[F(q() * 10)]; book(x, 2, z, t, 10 + F(q() * 3), h, k, q() > 0.55); x += t; } };
    run(4, 10, 39, 17); run(25, 10, 30, 16); run(45, 19, 46, 16); run(64, 10, 34, 15); run(83, 24, 46, 15);
    if (pulled) s.box(26, 9, 64, 29.5, 24, 78, (l) => ({ c: l[2] > 74 || l[2] < 67 ? P.cream : P.brick, v: 0.1 }));
    s.box(39, 3, 4, 46, 13, 7, mut[2]); s.box(39, 4, 7, 45, 13, 9.5, mut[3]); s.box(40, 4, 9.5, 46, 12, 12, mut[0]);
    s.box(33, 3, 25, 46, 12, 27.5, mut[8]); s.box(33, 3, 27.5, 45, 11, 30.5, mut[7]); s.ell(39, 7, 33.5, 3, 3, 3.2, P.buff);
    s.cyl(14, 8, 45, 2.4, 3.6, 6, P.terra); s.ell(14, 8, 54, 4, 4, 4.5, P.leaf2);
    s.box(36, 4, 64, 46, 5.5, 75, (l, n) => (n[1] > 0.5 && l[0] > 37.4 && l[0] < 44.6 && l[2] > 65.4 && l[2] < 73.6 ? { c: l[2] < 68 + (l[0] - 38) * 0.4 ? P.panelD : '#dfe6da' } : P.pine));
    s.cyl(17, 8, 83, 3, 2, 1.5, P.walnutD); s.ell(17, 8, 90, 4.6, 4.6, 5.4, (l) => ({ c: Math.sin(l[0] * 1.1 + 1) + Math.sin(l[2] * 0.9) + Math.sin((l[1] + l[0]) * 0.7) > 0.6 ? '#7fa35e' : '#4f86a3' }));
  });
  s.obj('shelftop', 0, () => s.box(12, 3, 102, 30, 13, 110, (l, n) => ({ c: '#b98a55', v: n[1] > 0.5 && Math.abs(l[0] - 21) < 3 && l[2] > 105 && l[2] < 107.5 ? -0.4 : 0 })));
  s.obj('topplant', 0, () => { s.cyl(41, 8, 102, 3.6, 4.8, 7, P.terra); leafy(41, 8, 108, 16, 5, 5, 0.55, 8); });

  // ---------- drawers with nine labels, whiteboard above ----------
  s.obj('drawers', ID.drawers, () => s.at([-5, 0, 0], null, () => {
    const x0 = 58, x1 = 110, d = 20;
    for (const x of [x0 + 1, x1 - 4]) for (const y of [2, d - 4]) s.box(x, y, 0, x + 3, y + 3, 4, P.black);
    s.box(x0, 1, 4, x1, d, 33, (l, n) => {
      if (n[1] < 0.5) return { c: '#a86f42', v: grain(l[1], l[2]) };
      const u = (l[0] - x0 - 0.5) % 17, v = (l[2] - 4.5) % 9.5;
      if (u < 1 || v < 1 || l[0] < x0 + 1 || l[0] > x1 - 1.5) return { c: '#6f4326', v: -0.05 };
      if (u > 5 && u < 13 && v > 5 && v < 8) return { c: P.white, v: F(v) === 6 && u > 6 && u < 12 ? -0.45 : 0.25 };
      if (u > 7 && u < 11 && v > 2.4 && v < 4) return '#4a4c55';
      return { c: '#bd8250', v: grain(l[2], l[0]) + (v > 8.5 ? 0.12 : 0) };
    });
    s.box(x0 - 1, 0, 33, x1 + 1, d + 1, 35, wood('#a86f42', 0));
    if (drawer) s.at([34, 0, 0], null, () => { // the top one on the right, with papers in it
      s.box(x0 + 1.5, d, 24, x0 + 16.5, d + 10, 31, (l, n) => (n[2] > 0.5 ? { c: l[0] > x0 + 2.6 && l[0] < x0 + 15.4 && l[1] < d + 8.8 ? (F(l[1]) % 3 ? P.white : '#c9c0a8') : '#6f4326' } : n[1] > 0.5 ? { c: l[0] > x0 + 6 && l[0] < x0 + 12 && l[2] > 27.4 && l[2] < 29.4 ? P.white : '#bd8250' } : '#a86f42'));
    });
  }));
  s.obj('drawertop', 0, () => s.at([-5, 0, 0], null, () => {
    s.box(62, 4, 35, 80, 16, 38, mut[1]); s.box(63, 5, 38, 79, 15, 40.5, mut[8]); s.at([71, 10, 40.5], rz(0.15), () => s.box(-7, -4.5, 0, 7, 4.5, 2.4, mut[0]));
    s.cyl(86, 9, 35, 2.4, 2.4, 6, P.teal); for (const [a, b, c] of [[-1, 0, '#d2a55a'], [1, 1, P.brick], [0.4, -1, P.navy]]) s.rod([86 + a * 0.4, 9 + b * 0.4, 37], [86 + a * 2, 9 + b * 2, 46], 0.5, c);
  }));
  s.obj('pot2', 0, () => s.at([-5, 0, 0], null, () => { s.cyl(101, 10, 35, 3.6, 4.4, 6, P.navy); leafy(101, 10, 40, 11, 3.4, 4, 0.8, 21); }));
  s.obj('whiteboard', ID.whiteboard, () => s.at([-5, 0, 0], null, () => {
    const x0 = 56, x1 = 112, z0 = 58, z1 = 98;
    s.box(x0, 0, z0, x1, 2, z1, (l, n) => {
      if (n[1] < 0.5) return P.steel;
      const u = l[0] - x0 - 1.5, v = z1 - 1.5 - l[2];
      if (u < 0 || v < 0 || u > 53 || v > 37) return { c: '#a9aeb3' };
      const ink = '#2c3a44', red = '#c23a26', gr = '#2f8a55', soft = '#8b979c';
      if (text('TESTS', u - 3, v - 3) || text('CODE', u - 34, v - 3)) return ink;
      if (F(v) === 10 && ((u > 2 && u < 22) || (u > 33 && u < 50))) return '#9fb0b5';
      for (let i = 0; i < 3; i++) { // two ticks and a cross, each beside its test
        const a = F(u - 3), b = F(v - 13 - i * 8);
        const tick = [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1]], x = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [4, 0], [3, 1], [1, 3], [0, 4]];
        if ((i < 2 ? tick : x).some(([p, q]) => p === a && q === b)) return i < 2 ? gr : red;
        if (b === 2 && a > 7 && a < 18 - i * 3) return ink;
        if (b === 4 && a > 7 && a < 13 + i * 2) return soft;
      }
      const ax = F(u) - 24, ay = Math.abs(F(v) - 22); // the arrow from tests to code
      if (ax >= 0 && ax < 8 && (ay === 0 || (ay <= 2 && ax === 7 - ay))) return red;
      const L = [[0, 12], [2, 11], [4, 9], [4, 6], [2, 8], [0, 5]], k = F((v - 13) / 4);
      if (v > 13 && L[k] && F(v - 13) % 4 === 1 && u > 34 + L[k][0] && u < 34 + L[k][0] + L[k][1]) return k === 5 ? soft : ink;
      return { c: '#fbfaf4', v: 0.3 };
    });
    s.box(x0 + 8, 2, z0 - 1.5, x1 - 8, 5, z0, P.steel);
    s.box(x0 + 14, 2.5, z0, x0 + 20, 4, z0 + 1.4, P.brick); s.box(x0 + 23, 2.5, z0, x0 + 29, 4, z0 + 1.4, P.navy); s.box(x0 + 36, 2.2, z0, x0 + 43, 4.6, z0 + 2.4, P.walnutD);
  }));
  // ---------- CRT, PS1 and NES ----------
  const tv = SCREENS.tv, C = ID.console;
  s.obj('tvunit', 0, () => s.at([-7, 0, 0], null, () => {
    const x0 = 116, x1 = 180, d = 27;
    s.box(x0, 1, 0, x1, 2, 18, '#5c3724'); s.box(x0, 1, 17, x1, d, 20, wood(P.pine, 0)); s.box(x0, 1, 0, x1, d, 2, P.pine);
    for (const x of [x0, x0 + 31, x1 - 2]) s.box(x, 1, 2, x + 2, d - 1, 17, P.pine);
    const q = rng(77);
    for (let x = x0 + 3; x < x0 + 26; x += 2) book(x, 8, 2, 2, 15, 11 + F(q() * 2), ['#35506f', '#a5452f', '#3c6650', '#d2a55a', '#4a4650', '#c9c0a8'][F(q() * 6)], false);
    for (let i = 0; i < 4; i++) s.box(x0 + 36, 8, 2 + i * 3, x0 + 55 - i, 23, 4.6 + i * 3, ['#8f8f98', '#6d6d78', '#9a9aa2', '#55555f'][i]);
  }));
  s.obj('tv', C, () => s.at([-7, 0, 0], null, () => {
    const on = (l, n) => { // rounded corners, like a tube
      const u = Math.abs(l[0] - 140), v = Math.abs(l[2] - (tv.z0 + tv.z1) / 2);
      return n[1] > 0.5 && u < 17 && v < 13 && u + v < 28.5;
    };
    s.at([140, 4, 22], null, () => s.prism([-15, 0, 0], basis([0, 1, 0], [0, 0, 1], [1, 0, 0]), [[0, 5], [12, 0], [12, 32], [0, 25]], 30, '#3a3a42'));
    s.box(119, 15, 20, 161, 25, 58, (l, n) => {
      if (n[1] < 0.5) return { c: '#4b4b54', v: n[2] > 0.5 && F(l[1]) % 2 && l[1] < 22 && Math.abs(l[0] - 140) < 14 ? -0.14 : 0 };
      if (on(l, n)) return { c: fightPixel(F(l[0] - 123), F(tv.z1 - l[2]), 3), e: 1 };
      if (l[2] < 25) return l[0] > 150 && l[0] < 158 && F(l[0]) % 3 === 0 && l[2] > 21.6 && l[2] < 23.6 ? { c: '#cfd3d6' } : { c: '#4b4b54', v: l[0] > 122 && l[0] < 136 && F(l[2]) % 2 ? -0.2 : 0 };
      const u = Math.abs(l[0] - 140), v = Math.abs(l[2] - 40);
      return { c: u < 19 && v < 15 ? '#26262c' : '#4b4b54' };
    }, { kind: (l, n) => (on(l, n) ? 3 : 0) });
    s.rod([137, 12, 57], [128, 8, 72], 0.5, P.steel, { solid: false }); s.rod([142, 12, 57], [152, 8, 71], 0.5, P.steel, { solid: false });
  }));
  s.obj('ps1', C, () => s.at([-7, 0, 0], null, () => { // a flat grey console with a round lid and two round buttons
    s.box(163, 8, 20, 179, 24, 24, (l, n) => {
      const g = '#b9bac0';
      if (n[1] > 0.5) return { c: g, v: (l[0] > 164.5 && l[0] < 169.5) || (l[0] > 172 && l[0] < 177) ? (l[2] > 21 && l[2] < 23 ? -0.45 : 0) : 0 };
      if (n[2] < 0.5) return { c: g, v: F(l[2]) === 21 ? -0.15 : 0 };
      const d = Math.hypot(l[0] - 171, l[1] - 14.5);
      return { c: g, v: d > 5.4 && d < 6.4 ? -0.24 : d < 1.4 ? -0.2 : d < 5.4 ? 0.06 : 0 };
    });
    s.cyl(166, 21.6, 24, 1.5, 1.5, 0.6, '#8c8d95'); s.cyl(176, 21.6, 24, 1.5, 1.5, 0.6, '#8c8d95');
  }));
  s.obj('nes', C, () => s.at([6, 0, 0], null, () => { // a two-tone front-loading box: pale lid, dark band, red-lettered flap
    s.box(120, 32, 0, 142, 47, 4, (l, n) => (n[1] > 0.5 && l[0] < 131 && l[0] > 122 ? (F(l[0]) % 4 < 2 && l[2] > 1 && l[2] < 3 ? P.brick : '#77777f') : '#77777f'));
    s.box(120, 32, 4, 142, 47, 9, (l, n) => {
      if (n[2] > 0.5) return { c: '#dcdad4', v: l[0] > 135 && l[0] < 141 && F(l[0]) % 2 === 0 ? -0.3 : 0 };
      if (n[1] > 0.5) return l[0] < 135 ? { c: '#4a4a52', v: l[2] > 8 ? 0.1 : 0 } : '#dcdad4';
      return '#dcdad4';
    });
  }));
  s.obj('pads', C, () => s.at([-7, 0, 0], null, () => {
    // NES: a flat block with a cross and two red buttons. PS1: two grips, a cross and four coloured buttons.
    s.at([106, 50, 0], rz(-0.25), () => s.box(-6, -2.8, 0, 6, 2.8, 1.8, (l, n) => {
      if (n[2] < 0.5) return '#d5d2ca';
      if (Math.abs(l[1]) > 2 || Math.abs(l[0]) > 5.2) return '#d5d2ca';
      if (l[0] > 1.6 && l[0] < 4.8 && l[1] > -0.4 && l[1] < 1.4 && Math.abs(l[0] - 3.2) > 0.3) return '#cc3a2a';
      return { c: '#3a3a42', v: Math.abs(l[0] + 3.2) < 0.7 || (Math.abs(l[1] - 0.3) < 0.7 && Math.abs(l[0] + 3.2) < 1.8) ? 0.4 : 0 };
    }));
    s.at([128, 61, 0], rz(0.5), () => {
      const g = '#b9bac0'; s.box(-4, -2.4, 0.6, 4, 2, 2.6, g);
      for (const k of [-1, 1]) { s.ell(4 * k, 0, 1.6, 2.6, 2.8, 1.7, g); s.rod([4.4 * k, 1, 1.4], [5.8 * k, 5, 1], 1.4, g); }
      s.box(-5.2, -0.5, 3, -2.8, 0.5, 3.7, '#4a4a52'); s.box(-4.5, -1.3, 3, -3.5, 1.3, 3.7, '#4a4a52');
      for (const [a, b, c] of [[4, -1.3, '#3f9f7a'], [4, 1.3, '#4a7fc0'], [2.8, 0, '#d982a8'], [5.2, 0, '#d2503c']]) s.box(a - 0.6, b - 0.6, 3, a + 0.6, b + 0.6, 3.9, c);
    });
    const cord = (pts, c) => { for (let i = 1; i < pts.length; i++) s.rod([...pts[i - 1], 0.5], [...pts[i], 0.5], 0.5, c, { solid: false }); };
    cord([[108, 47], [112, 45], [118, 50], [130, 52], [138, 47]], '#3a3a42'); cord([[129, 59], [134, 53], [144, 51], [150, 40], [160, 34], [166, 28]], '#3a3a42');
  }));
  // ---------- high shelf: a red-and-white ball, a card binder, books ----------
  s.obj('highshelf', 0, () => s.at([-7, 0, 0], null, () => {
    s.box(118, 0, 82, 174, 13, 84, wood(P.pine, 0)); s.box(124, 0, 78, 126, 10, 82, P.black); s.box(166, 0, 78, 168, 10, 82, P.black);
    let x = 154; const q = rng(63); for (let i = 0; i < 6; i++) { const t = 2 + F(q() * 2), h = 10 + F(q() * 5); book(x, 2, 84, t, 8, h, mut[F(q() * 10)], q() > 0.5); x += t; }
  }));
  s.obj('pokemon', ID.pokemon, () => s.at([-7, 0, 0], null, () => {
    s.cyl(127, 6.5, 84, 3.4, 2.6, 1.4, P.walnutD);
    const f = norm([0.45, 1, 0.12]);
    s.ell(127, 6.5, 91, 5.6, 5.6, 6.8, (l, n, w) => {
      const p = norm([l[0] / 5.6, l[1] / 5.6, l[2] / 6.8]), d = Math.acos(p[0] * f[0] + p[1] * f[1] + p[2] * f[2]);
      if (d < 0.24) return { c: '#ffffff', v: 0.15 }; if (d < 0.44) return '#26252b';
      if (Math.abs(p[2] - 0.05) < 0.13) return '#26252b';
      return p[2] > 0 ? '#d8392b' : { c: '#f7f4ea', v: 0.05 };
    });
    // card binder: a spine with rings, and a sleeve of nine plain cards standing open beside it
    s.box(136, 2, 84, 139, 12, 98, (l, n) => ({ c: '#2f5a9a', v: n[1] > 0.5 && l[2] > 92 && l[2] < 96 ? 0.6 : 0 }));
    s.box(140, 1, 84, 152, 2.6, 99, (l, n) => {
      if (n[1] < 0.5) return '#2f5a9a';
      const u = l[0] - 140.5, v = 98.5 - l[2], a = u % 3.8, b = v % 5; if (a < 0.8 || b < 0.9 || u > 11.5) return { c: '#dfe3e6' };
      return ['#e8b84a', '#d9563f', '#5fa06a', '#5b8fc7', '#a779b5', '#e8b84a', '#7d8a90', '#d9563f', '#5fa06a'][(F(u / 3.8) + 3 * F(v / 5)) % 9];
    });
  }));
  // ---------- the Supra, a scale model on its own cabinet ----------
  s.obj('carstand', ID.car, () => {
    const x0 = 176, x1 = 222, d = 28;
    s.box(x0, 2, 3, x1, d, 28, (l, n) => {
      if (n[1] < 0.5) return { c: P.walnut, v: grain(l[1], l[2]) };
      const a = Math.abs(l[0] - 199), z = l[2]; return a < 0.6 || z > 27 || z < 4 ? { c: P.walnutD, v: -0.1 } : { c: P.walnut, v: a > 1.4 && a < 3 && z > 14 && z < 18 ? 0.6 : grain(l[0], z) };
    });
    s.box(x0 + 2, 4, 0, x1 - 2, d - 2, 3, P.black); s.box(x0 - 1, 1, 28, x1 + 1, d + 1, 30, wood(P.walnut, 0));
    s.box(x0, 3, 30, x1, d - 1, 31.4, (l, n) => ({ c: '#e6e1d2', v: n[2] > 0.5 && (F(l[0]) % 6 === 0 || F(l[1]) % 6 === 0) ? -0.12 : 0 }));
  });
  s.obj('car', ID.car, () => supra(s, 178, 6, 31.4));
  // ---------- reading corner: armchair, lamp, table with the paper ----------
  s.obj('armchair', 0, () => {
    const x0 = 162, x1 = 200, y0 = 88, y1 = 124, c = '#a3262c', c2 = '#b5353a';
    for (const x of [x0 + 2, x1 - 5]) for (const y of [y0 + 2, y1 - 5]) s.box(x, y, 0, x + 3, y + 3, 4, P.walnutD);
    s.box(x0 + 1, y0 + 2, 4, x1 - 1, y1, 14, c);
    s.box(x0 + 7, y0 + 9, 14, x1 - 7, y1 + 1.5, 20, (l, n) => ({ c: c2, v: n[2] > 0.5 ? 0.04 : F(l[2]) === 14 ? -0.15 : 0 }));
    s.at([0, y0 + 1, 12], rx(0.1), () => { s.box(x0 + 2, 0, 0, x1 - 2, 9, 27, (l, n) => ({ c, v: n[1] > 0.5 && F(l[2]) === 15 && F(l[0]) % 8 === 3 ? -0.25 : 0 })); s.rod([x0 + 5, 4.5, 26], [x1 - 5, 4.5, 26], 4.5, c); });
    for (const x of [x0 + 3.6, x1 - 3.6]) { s.box(x - 3.6, y0 + 3, 4, x + 3.6, y1, 23, c); s.rod([x, y0 + 5, 23], [x, y1 - 1, 23], 3.9, c); }
    s.ell(183, y0 + 14, 25.5, 7.6, 3.4, 6.6, (l) => ({ c: P.buff, v: F(l[0] + l[2] + 40) % 5 === 0 ? -0.18 : 0 }), { m: compose(rx(0.25), ry(0.3)) });
  });
  s.obj('sidetable', ID.papers, () => {
    s.cyl(144, 112, 0, 6, 5, 1.6, P.walnutD); s.cyl(144, 112, 1.6, 1.3, 1.3, 20, P.walnutD); s.cyl(144, 112, 21, 13, 13, 2, wood(P.walnut, 0));
  });
  s.obj('papers', ID.papers, () => s.at([143, 113, 23], rz(0.22), () => {
    s.box(-6.5, -8, 0, 6.5, 8, 1, '#ddd5bd');
    s.at([0.4, 0.3, 1], rz(-0.1), () => s.box(-6.5, -8, 0, 6.5, 8, 1.2, (l, n) => {
      if (n[2] < 0.5) return P.white;
      const u = l[0] + 6.5, v = l[1] + 8;
      if (v > 1.5 && v < 3 && u > 2.5 && u < 10.5) return '#35333a';
      if (v > 4 && v < 14.5 && u > 1.6 && u < 11.4 && F(v) % 2 === 0) return { c: v > 8 && v < 11 && u > 3 && u < 9 ? P.brick : '#8d8f8f' };
      return { c: '#fdfbf2', v: 0.1 };
    }));
    s.rod([8.6, -6, 0.8], [8.2, 3, 0.8], 0.6, P.navy);
  }));
  s.obj('mug2', 0, () => s.cyl(135, 106, 23, 2.4, 2.4, 4.6, (l, n) => (n[2] > 0.5 && Math.hypot(l[0], l[1]) < 1.7 ? '#4a2c1c' : P.white)));
  s.obj('floorlamp', 0, () => {
    s.cyl(206, 84, 0, 6, 5.4, 2, P.black); s.cyl(206, 84, 2, 0.9, 0.9, 62, '#b98d45');
    s.cyl(206, 84, 58, 10, 6, 15, (l, n) => (n[2] > 0.5 ? { c: '#fff0bd', e: night ? 1.2 : 1 } : { c: '#f1d79a', ...(night ? { e: 1.05 + (l[2] < 5 ? 0.1 : 0) } : { v: 0.12 }) }), { kind: (l, n) => (n[2] > 0.5 ? 8 : 4) });
  });
  s.obj('bigplant', 0, () => {
    s.cyl(211, 58, 0, 5, 7, 12, (l, n) => (n[2] > 0.5 && Math.hypot(l[0], l[1]) < 5.8 ? '#4a3425' : { c: P.terra, v: F(l[2]) === 9 ? -0.14 : 0 }));
    leafy(211, 58, 12, 18, 12, 8, 1.05, 34); leafy(211, 58, 12, 8, 19, 7, 1.3, 35);
  });
  s.obj('floorbooks', 0, () => { s.box(194, 131, 0, 207, 141, 3, mut[1]); s.at([200, 136, 3], rz(0.2), () => s.box(-6, -4.5, 0, 6, 4.5, 2.6, mut[3])); s.at([200, 136, 5.6], rz(-0.15), () => s.box(-5.4, -4, 0, 5.4, 4, 2.4, mut[0])); });

  // ---------- record player on its cabinet of records ----------
  s.obj('records', ID.records, () => { // the page turns the record while music plays: see VINYL in page.html
    const x0 = 190, x1 = 220, y0 = 156, y1 = 190;
    s.box(x0, y0, 0, x1, y1, 2, P.pine); s.box(x0, y0, 21, x1, y1, 23, wood(P.pine, 1));
    s.box(x0, y0, 2, x0 + 2, y1, 21, P.pine); s.box(x0, y0, 2, x1, y0 + 2, 21, P.pine); s.box(x0, y1 - 2, 2, x1, y1, 21, wood(P.pine, 0)); s.box(x0, 172, 2, x1, 174, 21, P.pine);
    const q = rng(5);
    for (const [a, b] of [[y0 + 2, 172], [174, y1 - 2]]) for (let y = a; y < b - 0.5; y += 1) s.box(x0 + 3, y, 2, x1 - 2 - F(q() * 2), y + 1, 18 + F(q() * 2), [...mut, '#e98aa0', '#f2c14e', '#26252b'][F(q() * 13)]);
    s.box(x0 + 3, y0 + 4, 23, x1 - 3, y1 - 4, 27, (l, n) => (n[2] > 0.5 ? P.walnut : P.walnutD));
    s.cyl(204, 171, 27, 9, 9, 1, (l, n) => { const d = Math.hypot(l[0], l[1]); return d < 0.7 ? P.white : d < 2.8 ? P.brick : { c: '#26252b', v: F(d) % 2 ? 0.16 : Math.abs(l[0] - l[1]) < 1 ? 0.3 : 0.02 }; });
    s.cyl(214, 162, 27, 1.8, 1.8, 2, P.steel); s.rod([214, 162, 29.4], [212, 176, 29.4], 0.6, '#d9dcdf'); s.box(210.6, 175, 28, 213, 178, 30, '#d9dcdf');
    s.cyl(213, 183, 27, 1.3, 1.3, 1.2, P.steel);
  });
  s.obj('sleeve', ID.records, () => s.at([188.6, 176, 0], ry(0.16), () => s.box(-1, -9, 0, 0, 9, 18, '#e98aa0')));

  // ---------- LEGO: a baseplate with a half-built wall, and loose bricks ----------
  s.obj('lego', ID.lego, () => {
    const col = ['#d5342a', '#f0bb2b', '#2a62b8', '#f3efe2', '#2f8f4a'];
    const brick = (x, y, z, nx, ny, c, h = 5) => { // one module is 4 units, one brick 5 high
      s.box(x + 0.05, y + 0.05, z, x + nx * 4 - 0.05, y + ny * 4 - 0.05, z + h, c);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) s.cyl(x + i * 4 + 2, y + j * 4 + 2, z + h, 1.3, 1.3, 0.9, c);
    };
    const X = 84, Y = 172;
    brick(X, Y, 0, 7, 5, '#4a9c54', 1.4);
    brick(X, Y, 1.4, 3, 1, col[0]); brick(X + 12, Y, 1.4, 2, 1, col[3]); brick(X + 20, Y, 1.4, 2, 1, col[0]); brick(X, Y + 4, 1.4, 1, 4, col[2]);
    brick(X, Y, 6.4, 2, 1, col[1]); brick(X + 8, Y, 6.4, 3, 1, col[0]); brick(X + 20, Y, 6.4, 2, 1, col[2]); brick(X, Y + 4, 6.4, 1, 3, col[3]);
    brick(X, Y, 11.4, 3, 1, col[2]); brick(X + 12, Y, 11.4, 1, 1, col[1]); brick(X, Y + 4, 11.4, 1, 1, col[0]); brick(X, Y, 16.4, 1, 1, col[1]);
    brick(X + 16, Y + 12, 1.4, 2, 1, col[1]);
    s.at([122, 178, 0], rz(0.5), () => brick(-4, -4, 0, 2, 2, col[0])); s.at([118, 192, 0], rz(-0.4), () => brick(-6, -2, 0, 3, 1, col[2])); s.at([133, 189, 0], rz(0.9), () => brick(-4, -2, 0, 2, 1, col[1]));
    s.at([76, 190, 0], rz(0.3), () => brick(-2, -4, 0, 1, 2, col[4]));
  });
  if (cat) s.obj('cat', ID.cat, () => tabby(s, 104, 136, 1, cat));
  return s;
}

/** Toyota Supra Mk5, nose to +x: long bonnet, short cabin set well back, double-bubble roof, wide hips, ducktail. */
function supra(s, X, Y, Z) {
  const c = SUPRA_COLOUR, dark = '#26252b', glass = '#35424c', W = 18;
  s.at([X, Y, Z], null, () => {
    const face = basis([1, 0, 0], [0, 0, 1], [0, 1, 0]);
    const body = [[1.4, 1.8], [40, 1.2], [42, 2.4], [42.2, 3.8], [40.6, 5], [36, 6.6], [30, 7.6], [24, 8.2], [14, 8.4], [7, 8.8], [3, 9.2], [0, 10], [0.2, 8.6], [1.2, 5]];
    const wheels = [8.6, 33.4], R = 3.3, mid = (W - 1.6) / 2;
    const lampAt = (l, n) => l[0] > 36.4 && l[0] < 40.8 && n[1] > 0.3 && n[2] < 0.5 && Math.abs(l[2] - mid) > 5 && Math.abs(l[2] - mid) < 7.4 && l[0] - 36.4 > (7.4 - Math.abs(l[2] - mid)) * 0.9;
    s.prism([0, 0.8, 0], face, body, W - 1.6, (l, n) => {
      const [x, z] = l;
      if (n[2] > 0.5) {
        if (wheels.some((w) => Math.hypot(x - w, z - R) < R + 0.9)) return dark;
        if (z < 2.4) return { c: dark, v: 0.1 };
        if ((F(x) === 14 || F(x) === 24) && z > 3 && z < 8) return { c, v: -0.25 }; // the door
        if (x > 25.5 && x < 28 && z > 4.4 && z < 6) return dark; // vent behind the front wheel
        return { c, v: z < 4 && x > 13 && x < 27 ? -0.18 : z > 7.4 ? 0.08 : 0 };
      }
      const a = Math.abs(l[2] - mid); // distance from the centre line
      if (n[0] > 0.4 && x > 40.5 && z < 4.2) return a < 3 || (a > 4.4 && a < 7) ? dark : c; // three intakes
      if (x > 36.4 && x < 40.8 && n[1] > 0.3 && a > 5 && a < 7.4 && x - 36.4 > (7.4 - a) * 0.9) return { c: '#fffbe6', v: 0.3 }; // swept lamps
      return { c, v: a > 3.2 && a < 4.2 && x > 26 && x < 38 ? -0.12 : 0 }; // bonnet creases
    }, { kind: (l, n) => (lampAt(l, n) ? 9 : 0) });
    for (const y of [2.6, W - 2.6]) { // hips over the rear wheels, and the front wings
      s.ell(8.4, y, 6.2, 7, 2.9, 3.5, (l) => (Math.hypot(l[0] - 0.2, l[2] + 2.9) < R + 0.9 ? dark : c));
      s.ell(33.4, y, 5.4, 5.6, 2.4, 2.7, (l) => (Math.hypot(l[0], l[2] + 2.1) < R + 0.9 ? dark : c));
    }
    const cab = [[4, 8.8], [24.6, 8], [19, 12.2], [15.4, 13.4], [11.4, 13], [8, 11.4]], cw = W - 6, cm = cw / 2;
    s.prism([0, 3, 0], face, cab, cw, (l, n) => {
      const [x, z] = l, a = Math.abs(l[2] - cm);
      if (n[2] > 0.5) return z > 12.2 - Math.max(0, 11 - x) * 0.45 - Math.max(0, x - 18) * 0.75 || x < 8.4 || z < 8.8 ? c : F(x) === 14 ? dark : { c: glass, v: 0.08 };
      if (x > 19) return { c: '#46606e', v: a > cm - 0.9 ? -0.3 : 0.12 }; // windscreen
      if (x < 11) return a > cm - 1.4 ? c : { c: glass }; // rear glass
      return { c, v: a < 1.2 ? -0.18 : 0.05 }; // the dip between the two bubbles
    });
    for (const y of [1.4, W - 1.4]) s.box(20.4, y - 1.2, 9, 22, y + 1.2, 10.4, c); // mirrors
    const disc = Array.from({ length: 18 }, (_, i) => [R * Math.cos(i * 0.349), R * Math.sin(i * 0.349)]);
    for (const x of wheels) for (const y of [0, W - 2]) s.prism([x, y, R], face, disc, 2, (l, n) => { const d = Math.hypot(l[0], l[1]); return n[2] > 0.5 && d < 2.4 ? { c: '#aeb3b8', v: d < 0.8 || Math.abs(Math.sin(Math.atan2(l[1], l[0]) * 2.5)) < 0.35 ? -0.4 : 0.05 } : dark; });
  });
}

const FUR = '#a98a63', STRIPE = '#5b4633', PALE = '#eadcc0';
const coat = (k, f = 1) => (l) => ({ c: Math.sin((l[2] * 1.25 + Math.abs(l[0]) * 0.55) * f + k) > 0.35 ? STRIPE : FUR });
const bands = (k) => (l) => ({ c: Math.sin(l[1] * 1.5 + k + Math.abs(l[0]) * 0.3) > 0.35 && l[2] > -1.6 ? STRIPE : l[2] < -2.2 ? PALE : FUR });
function catHead(s, p, m, { blink = false, ear = 0 } = {}) {
  s.at(p, m, () => {
    s.ell(0, 0, 0, 4.5, 4, 4.5, (l) => {
      const [x, y, z] = l;
      if (y > 1.4) {
        if (!blink && Math.abs(Math.abs(x) - 1.9) < 0.95 && z > -0.3 && z < 1.3) return { c: Math.abs(Math.abs(x) - 1.7) < 0.42 ? '#1f1b18' : '#c9d25a', v: 0.15 };
        if (blink && Math.abs(Math.abs(x) - 1.9) < 1 && z > 0 && z < 0.8) return '#3a2c20';
        if (Math.abs(x) < 0.7 && z < -0.6 && z > -1.6) return '#c77e74';
        if (z < -0.8 && Math.abs(x) < 2.4) return PALE;
        if (z > 1.8 && (Math.abs(x) < 0.5 || Math.abs(Math.abs(x) - 1.9) < 0.5)) return STRIPE; // brow marks
      }
      return { c: Math.abs(z + Math.abs(x) * 0.2) % 2.4 < 0.8 && Math.abs(x) > 2.6 ? STRIPE : z > 2.6 && F(x + 20) % 2 ? STRIPE : FUR };
    });
    for (const k of [-1, 1]) s.at([2.9 * k, -0.6, 2.4], ry(k * (0.22 + (k > 0 ? ear * 0.5 : 0))), () => s.prism([0, 1, 0], basis([1, 0, 0], [0, 0, 1], [0, -1, 0]), [[-1.9, 0], [1.9, 0], [0.4 * k, 4.6]], 1.4, (l, n) => (n[2] < -0.5 && Math.abs(l[0]) < 0.9 && l[1] < 2.6 ? '#d39a88' : FUR)));
  });
}
const tailOf = (s, pts) => pts.slice(1).forEach((p, i) => s.rod(pts[i], p, 1.5, i % 2 ? STRIPE : FUR));

/** A sitting tabby. pose: { tail, turn, tilt, blink, ear, breath } */
export function tabby(s, X, Y, Z, { tail = 0, turn = 0, tilt = 0, blink = false, ear = 0, breath = 0 }) {
  s.at([X, Y, Z], rz(-0.35), () => { // faces +y, a little towards the viewer
    s.ell(0, -2.4, 5, 5.2, 5.6, 5.4, coat(0.4)); // haunches
    s.ell(0, -0.4, 9 + breath * 0.3, 3.9, 4, 7, (l, n) => (n[1] > 0.6 && Math.abs(l[0]) < 1.8 ? PALE : coat(1.2)(l))); // chest
    for (const x of [-2, 2]) { s.rod([x, 2, 9], [x, 3.6, 1.2], 1.35, coat(0, 1.4)); s.ell(x, 4.5, 1.1, 1.5, 2, 1.2, PALE); s.ell(x * 2, 2.2, 1.6, 1.9, 3.2, 1.7, coat(2)); }
    // tail: round the side, tip lifting
    tailOf(s, [[-4, -5, 1.6], [-7.6, -3.6, 1.6], [-9, 0, 1.7 + tail * 0.4], [-8.4, 3.4, 1.9 + tail * 2], [-6.6 - tail * 0.8, 5.6 + tail * 0.4, 2.2 + tail * 4.4]]);
    catHead(s, [0, 1.2, 17.2 + breath * 0.4], compose(rz(turn), rx(tilt)), { blink, ear });
  });
}
/** The same tabby on its feet, facing +y turned by `dir` eighths. phase runs 0 to 1 through a step; `stretch` bows it. */
export function tabbyWalk(s, X, Y, Z, { dir = 0, phase = 0, stretch = 0 }) {
  s.at([X, Y, Z], rz(dir * Math.PI / 4), () => {
    const q = phase * 2 * Math.PI, low = stretch * 4.6, bob = stretch ? 0 : 0.35 * Math.cos(q * 2);
    s.ell(0, -4.2, 9.4 + bob, 3.6, 3.9, 3.9, bands(0)); s.ell(0, 0, 9.2 + bob - low * 0.45, 3.4, 6, 3.5, bands(1)); s.ell(0, 4.4 + stretch, 9.4 + bob - low, 3.3, 3.6, 3.8, bands(2));
    [[-1.9, 5, 0], [1.9, 5, Math.PI], [-2, -5, Math.PI], [2, -5, 0]].forEach(([x, y, o], i) => {
      const a = stretch ? (i < 2 ? 5.5 : 0) : 2.6 * Math.sin(q + o), up = stretch ? 0 : Math.max(0, 1.5 * Math.cos(q + o));
      s.rod([x, y, 7.5 - (i < 2 ? low : 0)], [x, y + a, 1.3 + up], 1.25, coat(0, 1.4)); s.ell(x, y + a + 0.8, 1 + up, 1.35, 1.8, 1.1, PALE);
    });
    const w = Math.sin(q) * 1.3; tailOf(s, [[0, -7.4, 10.6], [w * 0.4, -10.4, 12.6], [w, -11.6, 16.4], [w * 1.6, -10.8, 20]]);
    catHead(s, [0, 9 + stretch * 2, 14.6 + bob - low * 1.1], rx(stretch * 0.3), { blink: !!stretch });
  });
}
/** Curled up asleep. */
export function tabbySleep(s, X, Y, Z, { breath = 0 }) {
  s.at([X, Y, Z], rz(-0.5), () => {
    s.ell(0, -0.6, 3.6 + breath * 0.25, 7.2, 5.8, 3.9 + breath * 0.3, (l) => ({ c: Math.sin(l[0] * 1.35 + Math.abs(l[1]) * 0.35) > 0.35 ? STRIPE : FUR }));
    tailOf(s, [[-6.4, -1, 1.8], [-6.6, 3, 1.7], [-3.4, 5.6, 1.7], [0.6, 6, 1.8]]);
    s.ell(1.6, 5.2, 1.2, 1.9, 1.5, 1.2, PALE);
    catHead(s, [2.6, 5.2, 6.4 + breath * 0.15], compose(rz(0.15), rx(-0.15)), { blink: true });
  });
}
