/** One training flow: a copy of Figure 1's solver that the agent practises on, away from the page. */
import { rollout, type Policy } from './agent.ts';
import { TailedCylinderFlow, type FlowState } from './lbm.ts';

export type ToWorker = { type: 'load'; state: FlowState } | { type: 'act'; id: number; policy: Policy; re: number; n: number };

const sim = new TailedCylinderFlow();

onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if (data.type === 'load') {
    sim.load(data.state);
    return;
  }
  if (sim.re !== data.re) sim.setReynolds(data.re);
  postMessage({ id: data.id, roll: rollout(sim, data.policy, data.n) });
};
