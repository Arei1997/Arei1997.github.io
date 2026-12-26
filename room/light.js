// Mixes the room's lights. Each pixel knows its colour and how much of every light reaches it, so a lamp can be
// switched, the television can flicker and the sun can set. Uses D, W, H, ramp, base, lamps, rest and dirty from page.html.
const SKIES = { // sky and sun, how bright the four lamps are (floor, desk, monitor, television), and the colour of shade and of light
  day: { a: 1, s: 1, on: [0, 0, 0.2, 0.2], cool: [1, 1, 1], warm: [1, 1, 1], body: 1 },
  dusk: { a: 0.86, s: 0.7, on: [0.7, 0.6, 0.6, 0.6], cool: [0.93, 0.84, 0.95], warm: [1.1, 0.93, 0.74], body: 0.9 },
  night: { a: 0.8, s: 0, on: [1, 1, 1, 1], cool: [0.74, 0.8, 0.98], warm: [1.08, 0.97, 0.76], body: 0.78 },
  rain: { a: 0.68, s: 0, on: [1, 1, 1, 1], cool: [0.68, 0.79, 0.98], warm: [1.08, 0.97, 0.76], body: 0.74 },
};
const N = W * H, NN = base.width * base.height, ch = (img, k) => { const a = new Uint8Array(NN); for (let i = 0; i < NN; i++) a[i] = img.data[i * 4 + k]; return a; };
const COLOUR = ch(base, 0), AMB = ch(base, 1), OFF = ch(base, 2), SUNLIT = ch(rest, 1), EDGE = ch(rest, 2), LAMP = [ch(lamps, 0), ch(lamps, 1), ch(lamps, 2), ch(rest, 0)];
const from = new Int32Array(N).map((_, i) => i); // where each pixel is read from: a pulled-out book points into its patch
const lit = new Uint32Array(N), SOLID = [], TVLIT = []; for (let i = 0; i < N; i++) if (COLOUR[i]) { SOLID.push(i); if (LAMP[3][i] > 7) TVLIT.push(i); }
const mix = { a: 1, s: 1, on: [0, 0, 0, 0], cool: [1, 1, 1], warm: [1, 1, 1], body: 1 };
const LV = LEVELS, STEP = new Float32Array(1024).map((_, i) => { const v = i / 256; if (v <= LV[0]) return 0; for (let k = 1; k < LV.length; k++) if (v <= LV[k]) return k - 1 + (v - LV[k - 1]) / (LV[k] - LV[k - 1]); return LV.length - 1; });
const DITHER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (v) => ((v + 0.5) / 16 - 0.5) * 0.34);
const inks = new Uint32Array(256 * 9 * 11), pack = (r, g, b) => (0xff000000 | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
const clean = () => { inks.fill(0); dyes.clear(); }; // after the colour of the light changes
const ink = (c, l, w) => { // w: 0 all shade to 9 all lamplight; 10 glows by itself
  const k = (c * 9 + l) * 11 + w; if (inks[k]) return inks[k];
  const v = ramp(D.PAL[c], l), q = w / 9; return (inks[k] = w === 10 ? pack(...v) : pack(...v.map((p, i) => Math.round(p * (mix.cool[i] + (mix.warm[i] - mix.cool[i]) * q)))));
};
function light(list) {
  const { a, s, on: [p, q, m, t] } = mix, [L0, L1, L2, L3] = LAMP, glow = p > 0.3;
  for (let n = 0; n < list.length; n++) {
    const i = list[n], f = from[i], c = COLOUR[f], e = EDGE[f], line = e & 3, k = GMETA[f * 4 + 2]; let off = (OFF[f] - 100) / 50;
    if (e & 4 || (k === 4 && glow) || (k === 8 && glow) || (k === 7 && q > 0.3)) { // things that shine: screens, the view, a lit shade
      if ((k === 7 && q <= 0.3) || (k === 8 && !glow)) off = 0.62; else if (k === 4) off = 1.1;
      const l = Math.round(STEP[Math.max(0, Math.min(1023, off * 256 | 0))]) - (line > 1 ? line : 0); lit[i] = ink(c, l < 0 ? 0 : l, 10); continue;
    }
    if (k === 5) off += q * 0.25;
    const lamp = (L0[f] * p + L1[f] * q + L2[f] * m + L3[f] * t) / 160, warm = (L0[f] * p + L1[f] * q + L2[f] * m * 0.15 + L3[f] * t * 0.45) / 160;
    const v = AMB[f] * a / 160 + SUNLIT[f] * s / 160 + lamp + off, l = Math.round(STEP[v <= 0 ? 0 : v > 3.99 ? 1023 : v * 256 | 0] + DITHER[(Math.floor(i / W) & 3) * 4 + (i % W & 3)]) - line;
    lit[i] = ink(c, l < 0 ? 0 : l > 8 ? 8 : l, Math.min(9, Math.round(Math.min(1, warm * 1.5 + SUNLIT[f] * s / 110) * 9)));
  }
}
/** The light on something standing at (x, y): how bright, and how warm. Null where the floor there is hidden. */
function lightAt(x, y) {
  let v = 0, w = 0, n = 0; const X = Math.round(x - y + D.ox), Y = Math.round((x + y) / 2 + D.oy);
  for (const [i, j] of [[0, 0], [5, 2], [-5, 2], [0, 5], [9, 0], [-9, 0]]) { const q = (Y + j) * W + X + i; if (kind[q] !== 1 || T[q] > 2) continue; n++; const [p, d, m, t] = mix.on, warm = (LAMP[0][q] * p + LAMP[1][q] * d + LAMP[3][q] * t * 0.5) / 160; w += warm + SUNLIT[q] * mix.s / 200; v += warm + LAMP[2][q] * m / 200 + SUNLIT[q] * mix.s / 500; }
  return n ? [mix.body + (1.06 - mix.body) * Math.min(1, v / n / 0.8), Math.min(1, w / n * 1.5)] : null;
}
const lerp = (a, b, q) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * q) : a + (b - a) * q);
const want = { sky: 'day', lamp: [null, null] }; // a lamp follows the sky until somebody touches it
const goal = () => { const g = { ...SKIES[want.sky] }; g.on = g.on.map((v, i) => (want.lamp[i] == null ? v : want.lamp[i] ? Math.max(0.65, SKIES[want.sky].on[i]) : 0)); return g; };
let fade = null;
function relight(ms = 420) { // moves to the lights wanted now, in a few steps
  outTo(want.sky, ms);
  if (ms && moving) { fade = { from: { ...mix, on: [...mix.on] }, to: goal(), t: now, ms, done: 0 }; return; }
  fade = null; Object.assign(mix, goal()); clean(); light(SOLID); dirty = true;
}
function patch(name, on) { // the book or the drawer, out or back in
  const p = D.patches[name]; if (p.on === on) return; p.on = on; const list = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = (p.y + y) * W + p.x + x; from[i] = on ? (H + y) * W + p.at + x : i; setMeta(i, from[i]); if (COLOUR[from[i]]) list.push(i); }
  light(list); dirty = true;
}
