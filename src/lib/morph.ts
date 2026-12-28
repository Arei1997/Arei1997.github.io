/** Turns one picture into another by moving its pixels. W and H are in pixels; Q is how many pixels make one unit of the drawing. */
import { dither, hash, smooth } from './pen.ts';

/** Draws the change at time t: exactly the old picture at 0, and exactly the new one at 1. */
export type Morph = (t: number, out: Uint32Array) => void;
const REACH = 6, clamp = (x: number) => Math.min(1, Math.max(0, x));

/** Each old pixel travels to a nearby place in the new picture that wants its colour, spreading out from the given point. */
export function rearrange(a: Uint32Array, b: Uint32Array, W: number, H: number, Q: number, origin: { x: number; y: number }): Morph {
  const tile = 8 * Q, cols = Math.ceil(W / tile), rows = Math.ceil(H / tile), left = new Uint8Array(W * H), done = new Uint8Array(W * H);
  const kept: number[] = [], from: number[] = [], to: number[] = [];
  const colours = new Map<number, number>();
  for (const buf of [a, b]) for (const c of buf) if (!colours.has(c)) colours.set(c, colours.size);
  const tiles: number[][] = Array.from({ length: colours.size * rows * cols }, () => []);
  const tileOf = (i: number) => Math.floor(Math.floor(i / W) / tile) * cols + Math.floor((i % W) / tile);
  for (let i = 0; i < a.length; i++) {
    if (a[i] && a[i] === b[i]) { kept.push(i); done[i] = 1; continue; }
    if (a[i]) { left[i] = 1; tiles[colours.get(a[i])! * rows * cols + tileOf(i)].push(i); }
  }
  let open: number[] = []; for (let i = 0; i < b.length; i++) if (b[i] && !done[i]) open.push(i);
  for (let ring = 0; ring <= REACH; ring++) {
    const still: number[] = [];
    next: for (const i of open) {
      const at = tileOf(i), col = at % cols, row = Math.floor(at / cols), base = colours.get(b[i])! * rows * cols;
      for (let r = Math.max(0, row - ring); r <= Math.min(rows - 1, row + ring); r++) for (let c = col - ring; c <= col + ring; c += Math.abs(r - row) === ring ? 1 : Math.max(1, ring * 2)) {
        if (c < 0 || c >= cols) continue;
        const s = tiles[base + r * cols + c].pop();
        if (s !== undefined) { from.push(s); to.push(i); left[s] = 0; done[i] = 1; continue next; }
      }
      still.push(i);
    }
    open = still;
  }
  // Whatever is left over changes colour in place, or comes and goes.
  for (let i = 0; i < a.length; i++) if (left[i] || (b[i] && !done[i])) { from.push(left[i] ? i : -1); to.push(b[i] && !done[i] ? i : -1); }
  const n = from.length, span = .44, F = Int32Array.from(from), G = Int32Array.from(to), stay = Int32Array.from(kept);
  const f32 = () => new Float32Array(n), delay = f32(), rnd = f32(), x0 = f32(), y0 = f32(), dx = f32(), dy = f32(), bx = f32(), by = f32();
  for (let j = 0; j < n; j++) {
    const i = F[j] < 0 ? G[j] : F[j], x = i % W, y = Math.floor(i / W); rnd[j] = hash(j, 3);
    delay[j] = clamp(Math.hypot(x - origin.x, (y - origin.y) * 1.2) / Math.max(origin.x, W - origin.x) * .82 + hash(i, 5) * .18) * .56;
    if (F[j] < 0 || G[j] < 0) continue;
    const u = (G[j] % W) - x, v = Math.floor(G[j] / W) - y, d = Math.min(14 * Q, Math.hypot(u, v) * .45);
    x0[j] = x; y0[j] = y; dx[j] = u; dy[j] = v; bx[j] = (rnd[j] - .5) * d; by[j] = d * (.25 + hash(j, 8) * .75);
  }
  return (t, out) => {
    out.fill(0);
    for (let j = 0; j < stay.length; j++) out[stay[j]] = a[stay[j]];
    for (let j = 0; j < n; j++) {
      const f = F[j], g = G[j], k = clamp((t - delay[j]) / span), r = rnd[j];
      if (f < 0) { if (k > r) out[g] = b[g]; continue; }
      if (g < 0) { if (k <= r) out[f] = a[f]; continue; }
      if (f === g) { out[f] = k > r ? b[g] : a[f]; continue; }
      if (k === 0) { out[f] = b[g]; continue; }
      if (k === 1) { out[g] = b[g]; continue; }
      const e = k * k * (3 - 2 * k), lift = 4 * k * (1 - k), x = Math.round(x0[j] + dx[j] * e + bx[j] * lift), y = Math.round(y0[j] + dy[j] * e - by[j] * lift);
      if (x >= 0 && x < W && y >= 0 && y < H) out[y * W + x] = b[g];
    }
  };
}

/** How late a column falls: level in the middle, then steadily later towards the edges. */
const bowl = (x: number, W: number) => (Math.hypot((x - W / 2) / (W / 2), .2) - .2) / (Math.hypot(1, .2) - .2);

/** Where a falling picture is hidden: it thins out to bare page before the bottom edge, along a wavy line. */
function thinning(W: number, H: number, Q: number) {
  return Uint8Array.from({ length: W * H }, (_, i) => {
    const x = i % W, y = Math.floor(i / W), k = clamp((y / H - .5 - (smooth(x / Q / 13, 60) - .5) * .16) / .44);
    // 1 where a falling piece is hidden.
    return dither(x, y) < (1 - k) ** 1.7 ? 0 : 1;
  });
}

/** The old picture falls away like soft sand and the new one settles in its place, from the middle outwards. */
export function softSand(a: Uint32Array, b: Uint32Array, W: number, H: number, Q: number): Morph {
  const late = Float32Array.from({ length: W }, (_, x) => bowl(x, W) * .5);
  // Clumps have wavy edges, so that they don't look like tiles.
  const clump = Float32Array.from({ length: W * H }, (_, i) => { const x = i % W / Q, y = Math.floor(i / W) / Q; return hash((x + smooth(x / 3, y / 2) * 5) / 6, (y + smooth(x / 3 + 40, y / 2) * 4) / 4 + 200); });
  // Each pixel is a touch early or late, which feathers the edges of the clumps.
  const soft = Float32Array.from({ length: W * H }, (_, i) => dither(i % W, Math.floor(i / W)) * .022);
  const loose = Float32Array.from({ length: W * H }, (_, i) => (hash(i, 21) < .05 ? hash(i, 22) * .05 : 0));
  const thin = thinning(W, H, Q);
  return (t, out) => {
    out.fill(0);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const up = 1 - y / H, lag = late[x] + up * .09 + clump[i] * .022 + soft[i] + loose[i];
      // Pieces only thin out once they are moving, and fill in again as they settle, so nothing blinks at either end.
      if (a[i]) { const k = (t - lag) / .24; if (k <= 0) out[i] = a[i]; else { const Y = Math.round(y + k * k * H * 1.1), n = Y * W + x; if (Y < H && (!thin[n] || hash(i, 23) > k * 5)) out[n] = a[i]; } }
      if (b[i]) { const k = clamp((t - .06 - lag) / .24); if (k === 1) out[i] = b[i]; else if (k > 0) { const Y = Math.round(y - (1 - k) ** 1.6 * (y + 8 * Q)), n = Y * W + x; if (Y >= 0 && (!thin[n] || hash(i, 24) < (k - .7) / .3)) out[n] = b[i]; } }
    }
  };
}
