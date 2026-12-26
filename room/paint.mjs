import fs from 'node:fs';
import { render, pngRGB, pngPal, norm } from './engine.mjs';
import { buildRoom, VIEW, WINDOW } from './scene.mjs';
const S0 = [-0.64, 0.36, 0.66], SUN = norm(S0);
const jit = [[0, 0, 0], [0.09, 0.05, 0], [-0.09, 0.05, 0.03], [0.04, -0.1, 0.02], [-0.05, -0.07, -0.05], [0, 0.1, -0.04]].map((j) => norm(SUN.map((v, i) => v + j[i])));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function day({ w, n, open, clear }) {
  const k = Math.max(0, dot(n, SUN));
  let lit = 0;
  if (k > 0) for (const d of jit) lit += clear(w, d, 90) ? 0 : 1 / jit.length;
  let v = (0.63 + 0.02 * n[2] + 0.1 * Math.max(0, n[0]) + 0.02 * n[1]) * (0.45 + 0.55 * open) + 0.5 * k * lit;
  // Sunlight that really comes through the panes.
  const s = w[0] / -SUN[0], y = w[1] + SUN[1] * s, z = w[2] + SUN[2] * s;
  const { y0, y1, z0, z1 } = WINDOW, my = (y0 + y1) / 2;
  if (k > 0 && w[0] > 0.5 && y > y0 + 3 && y < y1 - 3 && z > z0 + 3 && z < z1 - 9 && Math.abs(y - my) > 1 && Math.abs(z - z0 - 28) > 1 && !clear(w, SUN, s - 3)) v += 0.42 * k + 0.05;
  return { v };
}

// ---------- night: a dim cool room, and four lights that really cast shadows ----------
const LAMPS = [
  { p: [206, 84, 64], r: 190, k: 1.25, warm: 1, skip: 17 }, { p: [18, 117, 58], r: 60, k: 0.95, warm: 1, skip: 5 },
  { p: [26, 75, 49], r: 52, k: 0.5, warm: 0.15, skip: 8 }, { p: [133, 38, 40], r: 62, k: 0.55, warm: 0.45, skip: 9 },
];
export function night({ w, n, open, clear }) {
  let v = (0.5 + 0.05 * Math.max(0, n[0]) + 0.04 * n[2]) * (0.45 + 0.55 * open), warm = 0;
  for (const L of LAMPS) {
    const d = L.p.map((q, i) => q - w[i]), D = Math.hypot(...d);
    if (D > L.r) continue;
    const u = d.map((q) => q / D), k = Math.max(0, dot(n, u)) * 0.85 + 0.15;
    if (D > L.skip && clear(w, u, D - L.skip)) continue;
    const a = L.k * k * (1 - D / L.r) ** 1.4; v += a; warm += a * L.warm;
  }
  return { v, warm: Math.min(1, warm * 1.5) };
}
const COOL = [0.74, 0.8, 0.98], WARM = [1.08, 0.97, 0.76];
night.tint = (c, w) => { const q = Math.round(w * 9) / 9; return c.map((v, i) => Math.min(255, Math.round(v * (COOL[i] + (WARM[i] - COOL[i]) * q)))); };
// ---------- each light on its own: sky, sun, floor lamp, desk lamp, monitor, television. The page mixes them. ----------
export function parts({ w, n, open, clear }) {
  const all = day({ w, n, open, clear }).v, amb = (0.63 + 0.02 * n[2] + 0.1 * Math.max(0, n[0]) + 0.02 * n[1]) * (0.45 + 0.55 * open), ch = [amb, all - amb];
  for (const L of LAMPS) {
    const d = L.p.map((q, i) => q - w[i]), D = Math.hypot(...d), u = d.map((q) => q / D);
    ch.push(D > L.r || (D > L.skip && clear(w, u, D - L.skip)) ? 0 : L.k * (Math.max(0, dot(n, u)) * 0.85 + 0.15) * (1 - D / L.r) ** 1.4);
  }
  return { v: all, ch };
}
parts.channels = 6;
/** A plain light for things that move about: the page adds the room's own light where they stand. */
export const loose = ({ n, open }) => ({ v: (0.72 + 0.12 * Math.max(0, n[0])) * (0.5 + 0.5 * open) + 0.3 * Math.max(0, n[2]) });
export { SUN };
if (process.argv[1].endsWith('paint.mjs')) {
  for (const [name, light] of [['day', day], ['night', night]]) {
    const r = render(buildRoom({ night: name === 'night' }), { ...VIEW, light });
    const { png } = pngPal(r.W, r.H, r.rgb);
    fs.writeFileSync(new URL(`./${name}.png`, import.meta.url), png);
    console.log(name, png.length);
  }
}
