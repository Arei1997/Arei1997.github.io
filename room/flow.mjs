// A real computed frame of the flow: the still picture shows it (no JavaScript, first paint), and the live
// solver carries on from it, so slow phones need not wait for the wake to form.
import { TailedCylinderFlow } from '../src/lbm.ts';
import fs from 'node:fs';
export const OPT = { d: 14, lengthD: 16, heightD: 6 };
const cache = new URL('./.flow.json', import.meta.url);
export function frame() {
  if (fs.existsSync(cache)) return JSON.parse(fs.readFileSync(cache));
  const f = new TailedCylinderFlow(OPT);
  while (f.t < 62) f.step();
  const w = [];
  for (let y = 0; y < f.ny; y++) for (let x = 0; x < f.nx; x++) w.push(x && y && x < f.nx - 1 && y < f.ny - 1 && !f.solid[y * f.nx + x] ? +f.vorticity(x, y).toFixed(2) : f.solid[y * f.nx + x] ? 99 : 0);
  // Velocity and density, one byte each, as the red, green and blue of a small picture.
  const s = [], b = (v, lo, hi) => Math.max(0, Math.min(255, Math.round(((v - lo) / (hi - lo)) * 255)));
  for (let c = 0; c < f.nx * f.ny; c++) { let rho = 0; for (let i = 0; i < 9; i++) rho += f.f[c * 9 + i]; s.push(b(f.ux[c], -0.1, 0.2), b(f.uy[c], -0.15, 0.15), f.solid[c] ? 128 : b(rho, 0.94, 1.06)); }
  const out = { nx: f.nx, ny: f.ny, w, s, state: { t: f.t, angle: f.angle, angleDot: f.angleDot, cd: f.cd, cl: f.cl, torque: f.torque } };
  fs.writeFileSync(cache, JSON.stringify(out));
  return out;
}
