/**
 * Runs the learning: the agent acts on several copies of the flow at once, each in its own worker,
 * then updates its policy from what they report, over and over while it is switched on.
 */
import { Agent, type Rollout } from './agent.ts';
import type { FlowState } from './lbm.ts';
import type { ToWorker } from './train.worker.ts';

/** Decisions gathered for each update, shared between the training flows. */
const BATCH = 32;
/** With nothing changed for this many updates there is little left to learn, so stop using the processor. */
const REST_AFTER = 60;
export const FIRST_GUESS = 0.75; // 45°, a poor angle on purpose
export const FIRST_SPREAD = 0.25; // ±15°

export interface Point {
  drag: number;
  re: number;
}

export class Trainer {
  agent = new Agent(FIRST_GUESS, FIRST_SPREAD);
  history: Point[] = [];
  re = 150;
  /** How many flows it trains on: a few, leaving processor cores for the page. */
  readonly flows = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2));
  failed = false;
  private workers: Worker[] = [];
  private on = false;
  private busy = false;
  private round = 0;
  private sinceChange = 0;

  constructor(private readonly onUpdate: () => void) {}

  get resting() {
    return this.sinceChange >= REST_AFTER;
  }

  /** Learning runs only while this is on. The first call copies `state` into the training flows. */
  run(on: boolean, state: () => FlowState) {
    this.on = on;
    if (!on || this.failed) return;
    if (!this.workers.length) {
      const s = state();
      this.workers = Array.from({ length: this.flows }, () => {
        const w = new Worker(new URL('./train.worker.ts', import.meta.url), { type: 'module' });
        w.onerror = () => {
          this.failed = true;
          this.onUpdate();
        };
        w.postMessage({ type: 'load', state: s } satisfies ToWorker);
        return w;
      });
    }
    void this.next();
  }

  /** A setting changed, so there is something to learn again. */
  touch() {
    this.sinceChange = 0;
    void this.next();
  }

  /** A new agent that knows nothing, on the same flows. */
  restart() {
    const { learningRate } = this.agent;
    this.agent = new Agent(FIRST_GUESS, FIRST_SPREAD);
    this.agent.learningRate = learningRate;
    this.history = [];
    this.touch();
  }

  private async next() {
    if (this.busy || !this.on || this.resting || this.failed || !this.workers.length) return;
    this.busy = true;
    const { agent, re } = this;
    const id = ++this.round;
    const n = Math.ceil(BATCH / this.flows);
    const rolls = await Promise.all(
      this.workers.map(
        (w) =>
          new Promise<Rollout>((resolve) => {
            w.onmessage = ({ data }: MessageEvent<{ id: number; roll: Rollout }>) => {
              if (data.id === id) resolve(data.roll);
            };
            w.postMessage({ type: 'act', id, policy: agent.policy, re, n } satisfies ToWorker);
          }),
      ),
    );
    this.busy = false;
    // If the agent was replaced while the flows were running, their report is about the old one.
    if (agent === this.agent) {
      this.history.push({ drag: agent.learn(rolls), re });
      this.sinceChange++;
      this.onUpdate();
    }
    void this.next();
  }
}
