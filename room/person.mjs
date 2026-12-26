// The walking figure: a hand-placed pixel sprite, drawn for eight headings. Pixels store a material and a
// light level, not a colour, so the page can recolour it and dim it in the evening.
import { HEADS, PIX } from './head.mjs';
export const MATS = ['', 'skin', 'hair', 'facialHair', 'jacket', 'lining', 'tee', 'trousers', 'shoes', 'sole', 'eyes', 'white', 'mouth', 'outline', 'hairLit'];
export const FW = 56, FH = 80, FOX = 28, FOY = 70; // frame size and where the feet stand in it
const HIP = 17, SHOULDER = 33;

// one frame, always drawn facing left; `v` is the view (2 towards us, 1, 0 side on, -1, -2 away)
// `hands` raises each hand by a pixel or two; `reach` is 'low' (at a desk), 'high' (at a wall), 'wave' or 'read'
function frame(v, { phase = null, sit = false, breath = 0, hands = [0, 0], reach = '' }) {
  const f = new Map(), dx = [0, -0.8, -1, -0.8, 0][2 - v], dy = v / 2; // the way it faces, on screen
  let nearer = 0; // how far in front of the hips a part is, so a chair hides only what is behind it
  const put = (x, h, m, l, z = h) => f.set(x + ',' + h, [MATS.indexOf(m), l, z + nearer]);
  const box = (x0, x1, h0, h1, m, l) => { for (let h = h0; h <= h1; h++) for (let x = x0; x <= x1; x++) put(x, h, m, typeof l === 'function' ? l(x, h) : l); };
  // a limb: stepped rows between two points, lit on the left, with a dark right edge
  const limb = (x0, h0, x1, h1, w, m, l, z0 = h0, z1 = h1) => {
    const n = Math.max(1, Math.abs(h1 - h0), Math.abs(x1 - x0));
    for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(x0 + (x1 - x0) * t - w / 2), h = Math.round(h0 + (h1 - h0) * t), z = z0 + (z1 - z0) * t; for (let j = 0; j < w; j++) put(x + j, h, m, j === w - 1 ? l - 2 : l, z);
      if (Math.abs(x1 - x0) > Math.abs(h1 - h0)) for (let j = 0; j < w; j++) for (let e = 1; e < w - 1; e++) put(x + j, h - e, m, e === w - 2 ? l - 1 : l, z); } // a level limb is as thick as an upright one
  };
  const s = phase === null ? 0 : Math.sin(phase), c = phase === null ? 0 : Math.cos(phase);
  const lift = (sit ? 3 : 0) + (phase === null ? (breath ? -1 : 0) : Math.abs(s) > 0.8 ? -1 : 0);
  const apart = [4.5, 3.5, 0.5, 3.5, 4.5][2 - v], wide = [10.5, 8.5, 0, 8.5, 10.5][2 - v];
  const leg = (k) => { // k: +1 right on screen (the near one side on), -1 left
    const q = s * k, near = k > 0, l = near || !dx ? 5 : 4, hx = apart * k;
    if (sit) {
      const kx = hx + dx * 9, kh = HIP + 2 - dy * 6, fh = Math.max(1, kh - 13);
      const out = v > 0 ? 18 : v < 0 ? 0 : 8;
      nearer = out; limb(kx, kh, kx, fh + 3, 6, 'trousers', l); shoe(kx, fh, l);
      nearer = 0; limb(hx, HIP + 3, kx, kh, 7, 'trousers', l, HIP + 13, kh + Math.max(6, out)); return;
    }
    const up = Math.max(0, c * k) * (phase === null ? 0 : 3.5), fx = hx + dx * (v ? 10 : 7) * q, fh = Math.round(Math.max(0, up - dy * (dx ? 5 : 3.5) * q)), kx = (hx + fx) / 2 + dx * (1 + up * 0.7);
    limb(hx, HIP + 1, kx, (HIP + fh) / 2 + 1, 7, 'trousers', l); limb(kx, (HIP + fh) / 2 + 1, fx, fh + 4, 6, 'trousers', l); // tapered jeans
    box(Math.round(fx - 3), Math.round(fx - 3) + 5, fh + 4, fh + 4, 'trousers', l + 2); // turn-up
    shoe(fx, fh, l);
  };
  const shoe = (x, h, l) => {
    const x0 = Math.round(x - 3 + (dx < 0 && v >= 0 ? -2 : 0)), x1 = Math.round(x + 2);
    h = Math.round(h); box(x0, x1, h + 1, h + 3, 'shoes', l + 1); if (dx) put(x0, h + 3, 'shoes', 3); box(x0, x1, h, h, 'sole', l + 1);
    if (v > 0) box(Math.round((x0 + x1) / 2) - 1, Math.round((x0 + x1) / 2), h + 2, h + 2, 'sole', 5);
  };
  const arm = (k, l) => {
    const q = -s * k, sx = wide * k + (v === 0 ? 1 : 0), top = SHOULDER + lift - 1;
    if ((reach === 'high' && k < 0) || (reach === 'wave' && k > 0)) { // up past the shoulder
      const j = hands[0], ex = sx + k * 3.5, eh = top + (reach === 'wave' ? 0 : 3), hx = ex + (reach === 'wave' ? 1 + j * 2 : dx * 4 - j), hh = top + 11 + (reach === 'wave' ? 0 : j * 2);
      limb(sx, top, ex, eh, 5, 'jacket', l); limb(ex, eh, hx, hh, 4, 'jacket', l + 1); box(Math.round(hx) - 2, Math.round(hx) + 1, Math.round(hh) + 1, Math.round(hh) + 4, 'skin', 6); return;
    }
    if (sit || reach === 'low') {
      const up = hands[k > 0 ? 1 : 0], ex = sx + dx * 2, eh = top - 9 + (reach === 'read' ? 2 : 0), hx = ex + dx * 9, hh = eh - dy * 5 + 1 + up + (reach === 'read' ? 3 : 0);
      limb(sx, top, ex, eh, 5, 'jacket', l); limb(ex, eh, hx, hh, 4, 'jacket', l); box(Math.round(hx - 2 + dx * 2), Math.round(hx + dx * 2) + 1, Math.round(hh) - 2, Math.round(hh) + 1, 'skin', 6); return;
    }
    const hx = sx + dx * 7 * q + (dx ? 0 : k * 0.5), hh = 17 + lift - dy * 3 * q + Math.abs(dx * q) * 2;
    limb(sx, top, (sx + hx) / 2 - dx * -0.8, (top + hh) / 2, 5, 'jacket', l); limb((sx + hx) / 2 - dx * -0.8, (top + hh) / 2, hx, hh + 2, 5, 'jacket', l);
    const x0 = Math.round(hx - 2.5), h0 = Math.round(hh); box(x0, x0 + 4, h0 + 1, h0 + 2, 'jacket', 3); box(x0 + (k > 0 ? 0 : 1), x0 + (k > 0 ? 3 : 4), h0 - 2, h0, 'skin', l > 4 ? 6 : 5);
  };
  // far limbs, body, near limbs
  if (v > 0 && s > 0) { leg(1); leg(-1); } else { leg(-1); leg(1); }
  if (dx) arm(-1, 4);
  const hidden = (sit || reach === 'low') && v < 0; if (hidden) arm(1, 5); // hands on the keys are in front of the body
  const [a, b] = [[-9, 8], [-8, 7], [-6, 5], [-8, 7], [-9, 8]][2 - v], h0 = HIP - 1 + lift, h1 = SHOULDER + lift;
  box(a, b, h0, h1, 'jacket', (x) => (x < a + 5 ? 6 : x < b - 4 ? 5 : 4));
  box(a, b, h0, h0 + 1, 'jacket', 3); // hem
  for (const x of [a, b]) f.delete(x + ',' + h1); // stepped shoulders
  if (v > 0) { // open jacket over a T-shirt
    const t = v === 2 ? -2 : -6, w = 4;
    box(t, t + w - 1, h0, h1, 'tee', (x) => (x < t + 2 ? 6 : 5)); box(t - 1, t - 1, h0, h1, 'jacket', 3); box(t + w, t + w, h0, h1, 'jacket', 3);
    if (v === 2) { box(-7, -5, h0 + 5, h0 + 5, 'jacket', 3); box(4, 6, h0 + 5, h0 + 5, 'jacket', 3); } else box(1, 3, h0 + 5, h0 + 5, 'jacket', 3); // pockets
  } else if (v < 0) box(a + 3, b - 3, h1 - 6, h1 - 6, 'jacket', 3); // seam across the back
  if (hidden) ; else if (dx) arm(1, 5); else { arm(-1, 6); arm(1, 4); if (!sit) for (const x of [a, b]) box(x, x, h0 + 2, h1 - 3, 'jacket', 2); }
  // the thick collar
  const ca = [-8, -8, -6, -7, -8][2 - v], cb = [7, 6, 6, 7, 7][2 - v];
  box(ca, cb, h1 - 1, h1 + 3, 'lining', (x, h) => (h > h1 + 1 ? 6 : 5)); for (const x of [ca, cb]) f.delete(x + ',' + (h1 + 3));
  if (v > 0) { const t = v === 2 ? -2 : -6; box(t, t + 3, h1 - 1, h1 + 3, 'skin', 4); box(t, t + 3, h1 - 1, h1 - 1, 'tee', 6); }
  // head
  HEADS[v].forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return; let [m, l] = PIX[ch]; if (i > 18 && 'SHF'.includes(ch)) l -= 1;
    put(i - 12, h1 + 26 - j, m, l, 58);
  }));
  if (reach === 'read' && v >= 0) { // the paper, held up in both hands
    const c = Math.round(dx * 11), q = 20 + lift, z = nearer; nearer = 0;
    for (let h = q; h < q + 10; h++) for (let x = c - 7; x <= c + 6; x++) put(x, h, 'white', (h - q) % 2 && h < q + 8 && x > c - 6 && x < c + (h % 3 ? 5 : 2) ? 3 : 6, 60);
    nearer = z; for (const x of [c - 8, c + 6]) box(x, x + 1, q + 1, q + 3, 'skin', 6);
  }
  // one dark pixel all the way round, as on the furniture
  for (const [q, [, , z]] of [...f]) { const [x, h] = q.split(',').map(Number); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!f.has(x + i + ',' + (h + j))) put(x + i, h + j, 'outline', 5, z); }
  return f;
}

/** Rows: 8 headings (45 degrees apart). Columns: 2 standing, 8 walking, 2 sitting, then pairs: typing, reading, reaching up, reaching down, waving. RGB = material, level, height + 40. */
export function sheet() {
  const cols = 22, W = FW * cols, HH = FH * 8, d = new Uint8Array(W * HH * 3);
  const poses = [{}, { breath: 1 }, ...Array.from({ length: 8 }, (_, i) => ({ phase: (i / 8) * 2 * Math.PI })), { sit: true }, { sit: true, breath: 1 },
    { sit: true, hands: [2, 0] }, { sit: true, hands: [0, 2] }, { sit: true, reach: 'read' }, { sit: true, reach: 'read', breath: 1 }, { reach: 'high' }, { reach: 'high', hands: [1, 0] }, { reach: 'low', hands: [2, 0] }, { reach: 'low', hands: [0, 2] }, { reach: 'wave', hands: [-1, 0] }, { reach: 'wave', hands: [1, 0] }];
  for (let dir = 0; dir < 8; dir++) {
    const th = (dir * Math.PI) / 4, wx = -Math.sin(th), wy = Math.cos(th), sx = wx - wy, sy = wx + wy, v = Math.round(Math.atan2(sy, Math.abs(sx)) / (Math.PI / 4)), flip = sx > 0.01 && Math.abs(v) < 2;
    poses.forEach((p, c) => {
      for (const [q, [m, l, z]] of frame(v, p)) {
        const [x0, h] = q.split(',').map(Number), x = FOX + (flip ? -1 - x0 : x0), y = FOY - h;
        if (x < 0 || y < 0 || x >= FW || y >= FH) throw new Error(`frame too small: ${dir} ${c} ${x} ${y}`);
        d.set([m, Math.max(0, Math.min(8, l)), Math.max(0, Math.round(z + 40))], ((dir * FH + y) * W + c * FW + x) * 3);
      }
    });
  }
  return { W, H: HH, d, cols };
}
