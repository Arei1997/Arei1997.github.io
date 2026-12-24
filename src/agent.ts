/**
 * A small PPO agent that learns to turn the tail so as to reduce drag, after the actor-critic in my
 * undergraduate thesis. One hidden layer each for the actor and the critic, trained with Adam.
 * Everything is plain arrays, so an update takes a few milliseconds. No DOM access.
 */
import type { TailedCylinderFlow } from './lbm.ts';

export const OBS = 4;
const HIDDEN = 16;
/** The agent chooses a new angle this often, in non-dimensional time. */
export const DECISION_T = 0.5;
/** An action of 1 is the hard stop, 60°. */
export const ACTION_SCALE = Math.PI / 3;
const GAMMA = 0.9;
const LAMBDA = 0.9;
const CLIP = 0.2;
const EPOCHS = 8;
const MIN_SPREAD = 0.02;

// Parameter layout: hidden weights, hidden biases, output weights, output bias.
const SIZE = OBS * HIDDEN + HIDDEN + HIDDEN + 1;
const BH = OBS * HIDDEN, WO = BH + HIDDEN, BO = WO + HIDDEN;

export interface Policy {
  /** Actor weights. */
  w: Float64Array;
  /** Standard deviation of the exploration noise, in actions. */
  spread: number;
}

/** What a flow reports after acting for a while: one entry per decision, plus the final observation. */
export interface Rollout {
  obs: Float64Array;
  act: Float64Array;
  logp: Float64Array;
  /** Mean drag coefficient over each decision. */
  drag: Float64Array;
  last: Float64Array;
}

/** What the agent feels: the tail's angle and turning rate, and the lift and drag. */
export const observe = (s: TailedCylinderFlow): number[] => [s.angle / ACTION_SCALE, s.angleDot, s.cl * 0.5, s.cd - 1.6];

function forward(w: Float64Array, x: ArrayLike<number>, h: Float64Array, at = 0): number {
  let y = w[BO];
  for (let j = 0; j < HIDDEN; j++) {
    let z = w[BH + j];
    for (let i = 0; i < OBS; i++) z += w[j * OBS + i] * x[at + i];
    h[j] = Math.tanh(z);
    y += w[WO + j] * h[j];
  }
  return y;
}

function backward(w: Float64Array, x: ArrayLike<number>, at: number, h: Float64Array, dy: number, g: Float64Array) {
  g[BO] += dy;
  for (let j = 0; j < HIDDEN; j++) {
    g[WO + j] += dy * h[j];
    const dz = dy * w[WO + j] * (1 - h[j] * h[j]);
    g[BH + j] += dz;
    for (let i = 0; i < OBS; i++) g[j * OBS + i] += dz * x[at + i];
  }
}

const scratch = new Float64Array(HIDDEN);
/** The policy's preferred action for an observation. */
export const mean = (p: Policy, obs: ArrayLike<number>) => forward(p.w, obs, scratch);

export function gauss(): number {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

const logProb = (a: number, mu: number, sd: number) => -0.5 * ((a - mu) / sd) ** 2 - Math.log(sd);

/** Lets the policy act on a flow for `n` decisions and records what happened. */
export function rollout(sim: TailedCylinderFlow, p: Policy, n: number): Rollout {
  const r: Rollout = {
    obs: new Float64Array(n * OBS), act: new Float64Array(n), logp: new Float64Array(n), drag: new Float64Array(n), last: new Float64Array(OBS),
  };
  const steps = Math.round(DECISION_T / sim.dt);
  for (let k = 0; k < n; k++) {
    const o = observe(sim);
    r.obs.set(o, k * OBS);
    const mu = mean(p, o);
    const a = mu + p.spread * gauss();
    r.act[k] = a;
    r.logp[k] = logProb(a, mu, p.spread);
    sim.target = Math.max(-1, Math.min(1, a)) * ACTION_SCALE;
    let cd = 0;
    for (let i = 0; i < steps; i++) {
      sim.step();
      cd += sim.cd;
    }
    r.drag[k] = cd / steps;
  }
  r.last.set(observe(sim));
  return r;
}

class Adam {
  private m: Float64Array;
  private v: Float64Array;
  private n = 0;
  constructor(size: number) {
    this.m = new Float64Array(size);
    this.v = new Float64Array(size);
  }
  step(w: Float64Array, g: Float64Array, lr: number) {
    this.n++;
    const c1 = 1 - 0.9 ** this.n, c2 = 1 - 0.999 ** this.n;
    for (let i = 0; i < w.length; i++) {
      this.m[i] += 0.1 * (g[i] - this.m[i]);
      this.v[i] += 0.001 * (g[i] * g[i] - this.v[i]);
      w[i] -= (lr * (this.m[i] / c1)) / (Math.sqrt(this.v[i] / c2) + 1e-8);
    }
  }
}

export class Agent {
  readonly policy: Policy;
  learningRate = 0.005;
  updates = 0;
  private critic = new Float64Array(SIZE);
  private logSpread: Float64Array;
  private actorOpt = new Adam(SIZE);
  private criticOpt = new Adam(SIZE);
  private spreadOpt = new Adam(1);

  /** Starts from a constant guess, `start` (an action), whatever it observes. */
  constructor(start: number, spread: number) {
    const w = new Float64Array(SIZE);
    for (const net of [w, this.critic]) for (let i = 0; i < BH; i++) net[i] = gauss() / Math.sqrt(OBS);
    for (let j = 0; j < HIDDEN; j++) w[WO + j] = 0.01 * gauss();
    w[BO] = start;
    this.policy = { w, spread };
    this.logSpread = Float64Array.of(Math.log(spread));
  }

  /** Exploration can be set by hand; learning then carries on from there. */
  setSpread(spread: number) {
    this.logSpread[0] = Math.log(spread);
    this.policy.spread = spread;
  }

  /** One PPO update from the latest rollouts. Returns their mean drag. */
  learn(rolls: Rollout[]): number {
    const n = rolls.reduce((s, r) => s + r.act.length, 0);
    const obs = new Float64Array(n * OBS), act = new Float64Array(n), logp = new Float64Array(n);
    const adv = new Float64Array(n), ret = new Float64Array(n);
    const h = new Float64Array(HIDDEN);
    let at = 0, drag = 0;
    for (const r of rolls) {
      const m = r.act.length;
      obs.set(r.obs, at * OBS);
      act.set(r.act, at);
      logp.set(r.logp, at);
      // Generalised advantage estimation; the reward is the drag saved.
      let next = forward(this.critic, r.last, h), g = 0;
      for (let k = m - 1; k >= 0; k--) {
        const v = forward(this.critic, r.obs, h, k * OBS);
        g = 1.6 - r.drag[k] + GAMMA * next - v + GAMMA * LAMBDA * g;
        adv[at + k] = g;
        ret[at + k] = g + v;
        next = v;
        drag += r.drag[k];
      }
      at += m;
    }
    let mu = 0, sd = 0;
    for (const a of adv) mu += a / n;
    for (const a of adv) sd += (a - mu) ** 2 / n;
    sd = Math.sqrt(sd) + 1e-6;

    const p = this.policy;
    const ga = new Float64Array(SIZE), gc = new Float64Array(SIZE), gs = new Float64Array(1);
    for (let e = 0; e < EPOCHS; e++) {
      ga.fill(0);
      gc.fill(0);
      gs[0] = 0;
      const s = p.spread;
      for (let k = 0; k < n; k++) {
        const m = forward(p.w, obs, h, k * OBS);
        const A = (adv[k] - mu) / sd;
        const ratio = Math.exp(logProb(act[k], m, s) - logp[k]);
        // Clipped objective: no gradient once the policy has moved far enough on this sample.
        if (!(A > 0 ? ratio > 1 + CLIP : ratio < 1 - CLIP)) {
          const z = (act[k] - m) / s;
          backward(p.w, obs, k * OBS, h, (-A * ratio * z) / s / n, ga);
          gs[0] += (-A * ratio * (z * z - 1)) / n;
        }
        const v = forward(this.critic, obs, h, k * OBS);
        backward(this.critic, obs, k * OBS, h, (v - ret[k]) / n, gc);
      }
      this.actorOpt.step(p.w, ga, this.learningRate);
      this.criticOpt.step(this.critic, gc, this.learningRate * 3);
      this.spreadOpt.step(this.logSpread, gs, this.learningRate * 3);
      p.spread = Math.max(MIN_SPREAD, Math.min(0.5, Math.exp(this.logSpread[0])));
      this.logSpread[0] = Math.log(p.spread);
    }
    this.updates++;
    return drag / n;
  }
}
