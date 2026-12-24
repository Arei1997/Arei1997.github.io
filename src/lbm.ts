/**
 * A small D2Q9 lattice Boltzmann solver for 2D incompressible flow past a cylinder with a rigid tail
 * hinged at its rear stagnation point, after the set-up of my undergraduate thesis (Re = 150, tail
 * length L = D, torsional spring k = 0.5, ρs/ρf = 2). Lattice Boltzmann recovers the incompressible
 * Navier–Stokes equations at low Mach number; the thesis itself used a projection method with an
 * immersed boundary, which is far too heavy to run live in a browser.
 *
 * Everything the outside world reads is non-dimensionalised by D, U∞ and ρ.
 * No DOM access, so it can be tested in Node.
 */

// Lattice velocities, weights and opposites.
const CX = [0, 1, 0, -1, 0, 1, -1, -1, 1];
const CY = [0, 0, 1, 0, -1, 1, 1, -1, -1];
const W = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
const OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6];
const W0 = 4 / 9, W1 = 1 / 9, W2 = 1 / 36;

const FLUID = 0, CYLINDER = 1, TAIL = 2;

export interface FlowOptions {
  /** Cylinder diameter in lattice cells. */
  d?: number;
  /** Domain size in diameters. */
  lengthD?: number;
  heightD?: number;
  /** Cylinder centre, in diameters from the inlet. */
  centreD?: number;
  re?: number;
  /** Inflow speed in lattice units (sets the Mach number). */
  uLattice?: number;
  initialAngle?: number;
  kSpring?: number;
  rhoRatio?: number;
}

/** Everything needed to carry a flow on somewhere else, e.g. in a worker. */
export interface FlowState {
  f: Float32Array;
  re: number;
  t: number;
  angle: number;
  angleDot: number;
  cd: number;
  cl: number;
  torque: number;
}

export class TailedCylinderFlow {
  readonly nx: number;
  readonly ny: number;
  readonly d: number;
  readonly cx: number;
  readonly cy: number;
  re: number;
  /** Non-dimensional time per lattice step (U∞ Δt / D). */
  readonly dt: number;

  /** Velocity field in lattice units, for drawing. */
  readonly ux: Float32Array;
  readonly uy: Float32Array;
  /** 0 fluid, 1 cylinder, 2 tail. */
  readonly solid: Uint8Array;

  t = 0;
  steps = 0;
  /** Tail angle (rad, positive = tip towards +y) and its rate (per unit non-dimensional time). */
  angle: number;
  angleDot = 0;
  /** null: the tail swings freely on its spring. A number: the tail is driven towards that angle. */
  target: number | null = null;
  /** Drag and lift coefficients and hinge torque, lightly low-passed (time constant 0.05 D/U). */
  cd = 0;
  cl = 0;
  torque = 0;

  private f: Float32Array;
  private g: Float32Array;
  /** 1 where a cell has a solid neighbour, so it needs the bounce-back path. */
  private readonly nearWall: Uint8Array;
  private readonly u0: number;
  private omega: number;
  private readonly k: number;
  private readonly inertia: number;
  private readonly hx: number;
  private readonly hy: number;
  private readonly tailLen: number;
  private readonly halfThick = 1.0;
  private rasterAngle: number;

  constructor(o: FlowOptions = {}) {
    this.d = o.d ?? 20;
    this.nx = Math.round((o.lengthD ?? 16) * this.d);
    this.ny = Math.round((o.heightD ?? 6) * this.d);
    this.cx = (o.centreD ?? 3) * this.d;
    this.cy = this.ny / 2 - 0.5;
    this.re = o.re ?? 150;
    this.u0 = o.uLattice ?? 0.08;
    const nu = (this.u0 * this.d) / this.re;
    this.omega = 1 / (3 * nu + 0.5);
    this.dt = this.u0 / this.d;
    this.angle = o.initialAngle ?? 0;
    this.rasterAngle = this.angle;
    this.k = o.kSpring ?? 0.5;
    // I = (ρs/ρf − 1) L³ / 3 for a rod of length L = D hinged at one end, as in the thesis.
    this.inertia = ((o.rhoRatio ?? 2) - 1) / 3;
    this.hx = this.cx + this.d / 2;
    this.hy = this.cy;
    this.tailLen = this.d;

    const n = this.nx * this.ny;
    this.f = new Float32Array(n * 9);
    this.g = new Float32Array(n * 9);
    this.ux = new Float32Array(n);
    this.uy = new Float32Array(n);
    this.solid = new Uint8Array(n);
    this.nearWall = new Uint8Array(n);

    const r2 = (this.d / 2) ** 2;
    for (let y = 0; y < this.ny; y++) {
      for (let x = 0; x < this.nx; x++) {
        if ((x - this.cx) ** 2 + (y - this.cy) ** 2 <= r2) this.solid[y * this.nx + x] = CYLINDER;
      }
    }

    // Impulsive start: uniform stream, with a slight transverse nudge so shedding begins sooner.
    for (let y = 0; y < this.ny; y++) {
      for (let x = 0; x < this.nx; x++) {
        const c = y * this.nx + x;
        if (this.solid[c]) continue;
        const vy = 0.03 * this.u0 * Math.sin((Math.PI * x) / this.nx);
        this.setEquilibrium(this.f, c, 1, this.u0, vy);
        this.ux[c] = this.u0;
      }
    }
    this.markTail();
    this.updateNearWall(0, this.nx - 1, 0, this.ny - 1);
  }

  /** Changes the Reynolds number (through the viscosity) without disturbing the flow. */
  setReynolds(re: number) {
    this.re = re;
    this.omega = 1 / ((3 * this.u0 * this.d) / re + 0.5);
  }

  save(): FlowState {
    const { re, t, angle, angleDot, cd, cl, torque } = this;
    return { f: this.f.slice(), re, t, angle, angleDot, cd, cl, torque };
  }

  /** Carries on from a state saved by a flow of the same size. */
  load(s: FlowState) {
    this.f.set(s.f);
    this.t = s.t;
    this.angle = this.rasterAngle = s.angle;
    this.angleDot = s.angleDot;
    this.cd = s.cd;
    this.cl = s.cl;
    this.torque = s.torque;
    this.setReynolds(s.re);
    this.markTail();
  }

  get hinge(): [number, number] {
    return [this.hx, this.hy];
  }

  /** Tail tip position, in lattice cells. */
  tailTip(): [number, number] {
    return [this.hx + this.tailLen * Math.cos(this.angle), this.hy + this.tailLen * Math.sin(this.angle)];
  }

  /** Vorticity ∂v/∂x − ∂u/∂y at an interior cell, non-dimensionalised by U∞/D. */
  vorticity(x: number, y: number): number {
    const { nx, ux, uy } = this;
    const c = y * nx + x;
    const dvdx = (uy[c + 1] - uy[c - 1]) * 0.5;
    const dudy = (ux[c + nx] - ux[c - nx]) * 0.5;
    return ((dvdx - dudy) * this.d) / this.u0;
  }

  private setEquilibrium(arr: Float32Array, c: number, rho: number, ux: number, uy: number) {
    const usq = 1.5 * (ux * ux + uy * uy);
    const b = c * 9;
    for (let i = 0; i < 9; i++) {
      const cu = 3 * (CX[i] * ux + CY[i] * uy);
      arr[b + i] = W[i] * rho * (1 + cu + 0.5 * cu * cu - usq);
    }
  }

  private updateNearWall(x0: number, x1: number, y0: number, y1: number) {
    const { nx, ny, solid, nearWall } = this;
    for (let y = Math.max(1, y0); y <= Math.min(ny - 2, y1); y++) {
      for (let x = Math.max(1, x0); x <= Math.min(nx - 2, x1); x++) {
        const c = y * nx + x;
        nearWall[c] =
          solid[c - 1] | solid[c + 1] | solid[c - nx] | solid[c + nx] |
          solid[c - nx - 1] | solid[c - nx + 1] | solid[c + nx - 1] | solid[c + nx + 1]
            ? 1
            : 0;
      }
    }
  }

  /** Re-rasterise the tail. Cells it uncovers take the density and velocity of their fluid neighbours. */
  private markTail() {
    const { nx, ny, solid } = this;
    const ex = Math.cos(this.angle), ey = Math.sin(this.angle);
    const reach = this.tailLen + 3;
    const x0 = Math.max(1, Math.floor(this.hx - reach)), x1 = Math.min(nx - 2, Math.ceil(this.hx + reach));
    const y0 = Math.max(1, Math.floor(this.hy - reach)), y1 = Math.min(ny - 2, Math.ceil(this.hy + reach));
    const freed: number[] = [];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const c = y * nx + x;
        if (solid[c] === CYLINDER) continue;
        const px = x - this.hx, py = y - this.hy;
        const along = px * ex + py * ey;
        const across = Math.abs(-px * ey + py * ex);
        const inTail = along >= -1 && along <= this.tailLen && across <= this.halfThick;
        if (inTail) solid[c] = TAIL;
        else if (solid[c] === TAIL) freed.push(c);
      }
    }
    for (const c of freed) solid[c] = FLUID;
    for (const c of freed) {
      let rho = 0, mx = 0, my = 0, count = 0;
      for (let i = 1; i < 9; i++) {
        const s = c + CX[i] + CY[i] * nx;
        if (solid[s] || freed.includes(s)) continue;
        const b = s * 9;
        let r = 0, u = 0, v = 0;
        for (let j = 0; j < 9; j++) {
          r += this.f[b + j];
          u += CX[j] * this.f[b + j];
          v += CY[j] * this.f[b + j];
        }
        rho += r;
        mx += u;
        my += v;
        count++;
      }
      if (count) this.setEquilibrium(this.f, c, rho / count, mx / rho, my / rho);
      else this.setEquilibrium(this.f, c, 1, ...this.wallVelocity(c % nx, Math.floor(c / nx)));
    }
    this.updateNearWall(x0 - 1, x1 + 1, y0 - 1, y1 + 1);
  }

  /** Velocity of the tail surface at (x, y), lattice units. */
  private wallVelocity(x: number, y: number): [number, number] {
    const w = this.angleDot * this.dt; // rad per lattice step
    return [-w * (y - this.hy), w * (x - this.hx)];
  }

  step() {
    const { nx, ny, solid, nearWall, ux, uy, omega, u0 } = this;
    const f = this.f, g = this.g;
    const N9 = nx * 9;
    let fx = 0, fy = 0, tq = 0;
    const wdt = this.angleDot * this.dt;

    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const c = y * nx + x;
        if (solid[c]) continue;
        const b = c * 9;
        let f0, f1, f2, f3, f4, f5, f6, f7, f8;

        if (!nearWall[c]) {
          // Pull streaming, unrolled: f_i(x) = f_i(x − c_i).
          f0 = f[b];
          f1 = f[b - 8];
          f2 = f[b - N9 + 2];
          f3 = f[b + 12];
          f4 = f[b + N9 + 4];
          f5 = f[b - N9 - 4];
          f6 = f[b - N9 + 15];
          f7 = f[b + N9 + 16];
          f8 = f[b + N9 - 1];
        } else {
          // Half-way bounce-back; the momentum exchanged on each wall link is the force on the body.
          const v = [f[b], 0, 0, 0, 0, 0, 0, 0, 0];
          for (let i = 1; i < 9; i++) {
            const s = c - CX[i] - CY[i] * nx;
            const kind = solid[s];
            if (kind === FLUID) {
              v[i] = f[s * 9 + i];
              continue;
            }
            const back = f[b + OPP[i]];
            const rx = x - CX[i] * 0.5 - this.hx, ry = y - CY[i] * 0.5 - this.hy;
            let val = back;
            if (kind === TAIL && wdt !== 0) val += 6 * W[i] * (CX[i] * -wdt * ry + CY[i] * wdt * rx);
            v[i] = val;
            const px = -CX[i] * (back + val), py = -CY[i] * (back + val);
            fx += px;
            fy += py;
            if (kind === TAIL) tq += rx * py - ry * px;
          }
          [f0, f1, f2, f3, f4, f5, f6, f7, f8] = v;
        }

        const rho = f0 + f1 + f2 + f3 + f4 + f5 + f6 + f7 + f8;
        const vx = (f1 - f3 + f5 - f6 - f7 + f8) / rho;
        const vy = (f2 - f4 + f5 + f6 - f7 - f8) / rho;
        ux[c] = vx;
        uy[c] = vy;

        // BGK collision, unrolled.
        const usq = 1.5 * (vx * vx + vy * vy);
        const r0 = W0 * rho, r1 = W1 * rho, r2 = W2 * rho;
        const a = vx + vy, d = vy - vx;
        g[b] = f0 + omega * (r0 * (1 - usq) - f0);
        g[b + 1] = f1 + omega * (r1 * (1 + 3 * vx + 4.5 * vx * vx - usq) - f1);
        g[b + 2] = f2 + omega * (r1 * (1 + 3 * vy + 4.5 * vy * vy - usq) - f2);
        g[b + 3] = f3 + omega * (r1 * (1 - 3 * vx + 4.5 * vx * vx - usq) - f3);
        g[b + 4] = f4 + omega * (r1 * (1 - 3 * vy + 4.5 * vy * vy - usq) - f4);
        g[b + 5] = f5 + omega * (r2 * (1 + 3 * a + 4.5 * a * a - usq) - f5);
        g[b + 6] = f6 + omega * (r2 * (1 + 3 * d + 4.5 * d * d - usq) - f6);
        g[b + 7] = f7 + omega * (r2 * (1 - 3 * a + 4.5 * a * a - usq) - f7);
        g[b + 8] = f8 + omega * (r2 * (1 - 3 * d + 4.5 * d * d - usq) - f8);
      }
    }

    // Far field: inlet, top and bottom held at the free stream. Outlet: zero-gradient.
    for (let y = 0; y < ny; y++) {
      this.setEquilibrium(g, y * nx, 1, u0, 0);
      ux[y * nx] = u0;
      uy[y * nx] = 0;
    }
    for (let x = 1; x < nx; x++) {
      for (const c of [x, (ny - 1) * nx + x]) {
        this.setEquilibrium(g, c, 1, u0, 0);
        ux[c] = u0;
        uy[c] = 0;
      }
    }
    for (let y = 1; y < ny - 1; y++) {
      const c = y * nx + nx - 1, p = c - 1;
      g.copyWithin(c * 9, p * 9, p * 9 + 9);
      ux[c] = ux[p];
      uy[c] = uy[p];
    }

    this.f = g;
    this.g = f;

    // Coefficients: force / (½ ρ U² D); torque / (ρ U² D²). Low-passed against staircase noise.
    const ref = 0.5 * u0 * u0 * this.d;
    const k = 1 - Math.exp(-this.dt / 0.05);
    this.cd += (fx / ref - this.cd) * k;
    this.cl += (fy / ref - this.cl) * k;
    this.torque += (tq / (u0 * u0 * this.d * this.d) - this.torque) * k;

    this.advanceTail();
    this.t += this.dt;
    this.steps++;
  }

  private advanceTail() {
    const dt = this.dt;
    let acc: number;
    if (this.target === null) {
      // I θ'' = −k θ + T_fluid: the thesis's free tail.
      acc = (-this.k * this.angle + this.torque) / this.inertia;
    } else {
      // Driven, as the RL agent did: a critically damped approach to the target, turning rate capped.
      const wn = 2.5;
      acc = wn * wn * (this.target - this.angle) - 2 * wn * this.angleDot;
    }
    this.angleDot += acc * dt;
    if (this.target !== null) this.angleDot = Math.max(-1, Math.min(1, this.angleDot));
    this.angle += this.angleDot * dt;
    const limit = Math.PI / 3;
    if (Math.abs(this.angle) > limit) {
      this.angle = Math.sign(this.angle) * limit;
      this.angleDot = 0;
    }
    // Re-rasterise only once the tip has moved a useful fraction of a cell.
    if (Math.abs(this.angle - this.rasterAngle) * this.tailLen > 0.3) {
      this.markTail();
      this.rasterAngle = this.angle;
    }
  }
}
