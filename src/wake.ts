/**
 * Figure 1: the cylinder-and-tail set-up from my undergraduate thesis, solved live, with an agent
 * learning to turn the tail. Top: vorticity, in the thesis's red–blue map, and the angles the agent
 * is trying. Below: this flow's drag against time, and the drag at each step of the learning.
 */
import { ACTION_SCALE, DECISION_T, gauss, mean, observe } from './agent';
import { TailedCylinderFlow } from './lbm';
import { prefersReducedMotion, visibleLoop } from './lib/dom';
import { FIRST_GUESS, Trainer } from './trainer';

const VMAX = 6; // vorticity colour range, ±6 as in the thesis plots
const VIEW_X0 = 1.5; // visible window, in diameters from the inlet
const VIEW_X1 = 12.5;
const VIEW_TRIM = 0.3; // diameters cropped from the top and bottom, where the far-field boundary sits
const TRACE_SPAN = 40; // time units shown in the drag trace
const THESIS_CD = 1.65;
/**
 * The lowest mean drag of any fixed tail angle, by Reynolds number, measured with this solver by
 * holding the tail at 0, 6, 12, 18, 24° (and 30, 36° from Re 200) and averaging over t = 22 to 44 or more.
 * Best angles: 0, 18, 18, 24, 24°. An agent can beat these, because it reacts to the wake.
 */
const BEST_FIXED: Record<number, number> = { 50: 1.957, 100: 1.587, 150: 1.468, 200: 1.4, 250: 1.354 };
const FRAME_BUDGET_MS = 7;
/** The solver is fast-forwarded past the impulsive start before playing in real time. */
const WARM_T = 12;

type RGB = [number, number, number];

const hex = (h: string): RGB => {
  const m = h.trim().match(/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [128, 128, 128];
};
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A 256-entry diverging map from −VMAX to +VMAX whose centre is the page colour. */
function buildLut(paper: RGB, dark: boolean): Uint8ClampedArray {
  // RdBu_r, as matplotlib draws it; on a dark page the darkest ends would vanish, so use the bright half.
  const blue = dark ? ['#4393c3', '#92c5de', '#d1e5f0'] : ['#92c5de', '#4393c3', '#2166ac', '#053061'];
  const red = dark ? ['#d6604d', '#f4a582', '#fddbc7'] : ['#f4a582', '#d6604d', '#b2182b', '#67001f'];
  const ramp = (stops: string[], t: number): RGB => {
    const pts: RGB[] = [paper, ...stops.map(hex)];
    const x = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(x));
    return mix(pts[i], pts[i + 1], x - i);
  };
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const v = (i / 255) * 2 - 1;
    const c = v < 0 ? ramp(blue, -v) : ramp(red, v);
    lut.set(c, i * 3);
  }
  return lut;
}

type Mode = 'agent' | 'free' | 'fixed';

export function mountWake(root: HTMLElement): () => void {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const fieldCanvas = $<HTMLCanvasElement>('canvas.field');
  const traceCanvas = $<HTMLCanvasElement>('canvas.trace');
  const learnCanvas = $<HTMLCanvasElement>('canvas.learn');
  const fctx = fieldCanvas.getContext('2d')!;
  const tctx = traceCanvas.getContext('2d')!;
  const lctx = learnCanvas.getContext('2d')!;
  const out = {
    re: $('[data-re]'), t: $('[data-t]'), theta: $('[data-theta]'), cd: $('[data-cd]'), ref: $('[data-ref]'),
    learn: $('[data-learn]'), angle: $('[data-angle-out]'), reynolds: $('[data-reynolds-out]'),
    rate: $('[data-rate-out]'), spread: $('[data-spread-out]'),
  };
  const playBtn = $<HTMLButtonElement>('[data-play]');
  const restartBtn = $<HTMLButtonElement>('[data-restart]');
  const modeInputs = [...root.querySelectorAll<HTMLInputElement>('[data-mode]')];
  const angleInput = $<HTMLInputElement>('[data-angle]');
  const reInput = $<HTMLInputElement>('[data-reynolds]');
  const rateInput = $<HTMLInputElement>('[data-rate]');
  const spreadInput = $<HTMLInputElement>('[data-spread]');

  const sim = new TailedCylinderFlow({ initialAngle: FIRST_GUESS * ACTION_SCALE });
  const { nx, ny, d } = sim;
  const vx0 = Math.round(VIEW_X0 * d), vx1 = Math.round(VIEW_X1 * d);
  const vw = vx1 - vx0;
  const vy0 = Math.round(VIEW_TRIM * d), vy1 = ny - vy0; // visible rows [vy0, vy1)
  const vh = vy1 - vy0;
  fieldCanvas.style.aspectRatio = `${vw} / ${vh}`;

  // The field is painted at lattice resolution, then scaled up smoothly.
  const buffer = document.createElement('canvas');
  buffer.width = vw;
  buffer.height = vh;
  const bctx = buffer.getContext('2d')!;
  const image = bctx.createImageData(vw, vh);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;

  let lut: Uint8ClampedArray = new Uint8ClampedArray(768);
  let colours = { ink: '#1b1a17', muted: '#67635a', rule: '#ccc', accent: '#2340b8', paper: '#f4f1ea' };
  let history: number[] = []; // t, C_D pairs
  let mode: Mode = 'agent';
  let nextDecision = 0;
  let fanAngle = FIRST_GUESS * ACTION_SCALE; // where the agent would point the tail, eased for drawing
  let cdTrace = 0; // C_D smoothed over a fraction of a shedding cycle, for the recorded trace
  let dpr = 1;
  let msPerStep = 1;
  let playing = !prefersReducedMotion();
  let frameCount = 0;

  const readColours = () => {
    const cs = getComputedStyle(root);
    const v = (n: string) => cs.getPropertyValue(n).trim();
    colours = { ink: v('--ink'), muted: v('--muted'), rule: v('--rule-strong'), accent: v('--accent'), paper: v('--paper') };
    lut = buildLut(hex(colours.paper), matchMedia('(prefers-color-scheme: dark)').matches);
  };

  const sizeCanvas = (c: HTMLCanvasElement) => {
    const r = c.getBoundingClientRect();
    c.width = Math.max(1, Math.round(r.width * dpr));
    c.height = Math.max(1, Math.round(r.height * dpr));
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    sizeCanvas(fieldCanvas);
    sizeCanvas(traceCanvas);
    sizeCanvas(learnCanvas);
  };

  function drawField() {
    const px = image.data;
    let p = 0;
    // Image rows run top-down; lattice y runs bottom-up.
    for (let y = vy1 - 1; y >= vy0; y--) {
      for (let x = vx0; x < vx1; x++, p += 4) {
        const c = y * nx + x;
        let k = 127.5;
        if (!sim.solid[c]) {
          const w = sim.vorticity(x, y);
          k = Math.max(0, Math.min(255, (w / VMAX + 1) * 127.5));
        }
        const li = (k | 0) * 3;
        px[p] = lut[li];
        px[p + 1] = lut[li + 1];
        px[p + 2] = lut[li + 2];
      }
    }
    bctx.putImageData(image, 0, 0);

    const W = fieldCanvas.width, H = fieldCanvas.height;
    const s = W / vw; // device pixels per lattice cell
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'high';
    fctx.drawImage(buffer, 0, 0, W, H);

    const X = (x: number) => (x - vx0 + 0.5) * s;
    const Y = (y: number) => (vy1 - 1 - y + 0.5) * (H / vh);
    // Cylinder, filled like the thesis plots; tail as a heavy black line.
    fctx.beginPath();
    fctx.ellipse(X(sim.cx), Y(sim.cy), (d / 2) * s, (d / 2) * (H / vh), 0, 0, Math.PI * 2);
    fctx.fillStyle = colours.ink;
    fctx.globalAlpha = 0.85;
    fctx.fill();
    fctx.globalAlpha = 1;
    const [hx, hy] = sim.hinge;
    const [tx, ty] = sim.tailTip();
    if (mode === 'agent') {
      // The angles the agent is choosing between: its preferred angle, two standard deviations either way.
      const r = 1.75 * d * s, half = 2 * trainer.agent.policy.spread * ACTION_SCALE;
      const lim = (a: number) => Math.max(-ACTION_SCALE, Math.min(ACTION_SCALE, a));
      fctx.beginPath();
      fctx.moveTo(X(hx), Y(hy));
      fctx.arc(X(hx), Y(hy), r, -lim(fanAngle + half), -lim(fanAngle - half));
      fctx.closePath();
      fctx.fillStyle = colours.ink;
      fctx.globalAlpha = 0.13;
      fctx.fill();
      fctx.globalAlpha = 0.55;
      fctx.strokeStyle = colours.ink;
      fctx.lineWidth = dpr;
      fctx.stroke();
      fctx.globalAlpha = 1;
    }
    fctx.beginPath();
    fctx.moveTo(X(hx), Y(hy));
    fctx.lineTo(X(tx), Y(ty));
    fctx.strokeStyle = colours.ink;
    fctx.lineWidth = Math.max(2, 0.1 * d * s);
    fctx.lineCap = 'round';
    fctx.stroke();
  }

  /** The frame the two charts share: axes, C_D ticks and a clip for the data. Returns the scales. */
  function chart(ctx: CanvasRenderingContext2D, x0: number, x1: number, lo: number, hi: number, xTicks: number[], xName: string) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = ctx.canvas.width / dpr, h = ctx.canvas.height / dpr;
    ctx.clearRect(0, 0, w, h);
    const padL = 36, padR = 10, padT = 30, padB = 20;
    const X = (v: number) => padL + ((v - x0) / (x1 - x0)) * (w - padL - padR);
    const Y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * (h - padT - padB);
    ctx.font = `11px ${getComputedStyle(root).getPropertyValue('--mono')}`;
    ctx.fillStyle = colours.muted;
    ctx.strokeStyle = colours.rule;
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, h - padB);
    ctx.lineTo(w - padR, h - padB);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const step = hi - lo > 1.3 ? 0.8 : hi - lo > 0.8 ? 0.4 : 0.2;
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) ctx.fillText(v.toFixed(1), padL - 6, Y(v));
    ctx.textBaseline = 'top';
    ctx.fillText(xName, w - padR, h - padB + 5);
    const room = w - padR - ctx.measureText(xName).width - 14;
    ctx.textAlign = 'center';
    for (const v of xTicks) if (X(v) < room) ctx.fillText(String(v), X(v), h - padB + 5);
    return { X, Y, left: padL, right: w - padR, top: padT, bottom: h - padB };
  }

  /** The level the drag is compared with: the thesis's free tail where it applies, else the best fixed angle. */
  const reference = () => (mode === 'free' && sim.re === 150 ? THESIS_CD : BEST_FIXED[sim.re]);

  function drawTrace() {
    const t1 = Math.max(TRACE_SPAN, sim.t);
    const t0 = t1 - TRACE_SPAN;
    // A scale on round numbers, widened to fit the recorded drag.
    let lo = 1.2, hi = 2;
    for (let i = 0; i < history.length; i += 2) {
      // The impulsive start (before the warm-up ends) would stretch the scale over a spike.
      if (history[i] < t0 || history[i] < WARM_T - 2) continue;
      lo = Math.min(lo, Math.floor(history[i + 1] * 5) / 5);
      hi = Math.max(hi, Math.ceil(history[i + 1] * 5) / 5);
    }
    const ticks: number[] = [];
    for (let t = Math.ceil(t0 / 10) * 10; t <= t1; t += 10) ticks.push(t);
    const { X, Y, left, right, top, bottom } = chart(tctx, t0, t1, lo, hi, ticks, 't');

    tctx.setLineDash([3, 4]);
    tctx.strokeStyle = colours.muted;
    tctx.beginPath();
    tctx.moveTo(left, Y(reference()));
    tctx.lineTo(right, Y(reference()));
    tctx.stroke();
    tctx.setLineDash([]);

    tctx.save();
    tctx.beginPath();
    tctx.rect(left + 1, top - 4, right - left, bottom - top + 4);
    tctx.clip();
    tctx.beginPath();
    let started = false;
    for (let i = 0; i < history.length; i += 2) {
      if (history[i] < t0 - 1 || history[i] < WARM_T - 2) continue;
      const x = X(history[i]), y = Y(history[i + 1]);
      if (!started) {
        tctx.moveTo(x, y);
        started = true;
      } else tctx.lineTo(x, y);
    }
    tctx.strokeStyle = colours.accent;
    tctx.lineWidth = 1.25;
    tctx.stroke();
    tctx.restore();
  }

  /** The learning curve: mean drag over the training flows at each update, against the best fixed angle. */
  function drawLearning() {
    const pts = trainer.history;
    const n = Math.max(30, pts.length + 1);
    let lo = 1.2, hi = 2.4;
    for (const p of pts) {
      lo = Math.min(lo, Math.floor(p.drag * 5) / 5);
      hi = Math.max(hi, Math.ceil(p.drag * 5) / 5);
    }
    const every = n > 120 ? 50 : n > 45 ? 20 : 10;
    const ticks: number[] = [];
    for (let k = every; k <= n; k += every) ticks.push(k);
    const { X, Y, left, right, top, bottom } = chart(lctx, 0.5, n, lo, hi, ticks, 'updates');

    // The target steps, and a labelled rule marks the place, wherever the Reynolds number changed.
    lctx.strokeStyle = colours.muted;
    lctx.textAlign = 'left';
    lctx.textBaseline = 'top';
    for (let k = 0; k <= pts.length; ) {
      const re = pts[k]?.re ?? trainer.re;
      let e = k;
      while (e < pts.length && pts[e].re === re) e++;
      const last = e >= pts.length && re === trainer.re;
      const xa = k ? X(k + 0.5) : left, xb = last ? right : X(e + 0.5);
      lctx.setLineDash([3, 4]);
      lctx.beginPath();
      lctx.moveTo(xa, Y(BEST_FIXED[re]));
      lctx.lineTo(xb, Y(BEST_FIXED[re]));
      lctx.stroke();
      lctx.setLineDash([]);
      if (k) {
        lctx.beginPath();
        lctx.moveTo(xa, top);
        lctx.lineTo(xa, bottom);
        lctx.stroke();
        if (xa < right - 44) lctx.fillText(`Re ${re}`, xa + 5, top);
      }
      if (last) break;
      k = e;
    }

    lctx.strokeStyle = lctx.fillStyle = colours.accent;
    lctx.lineWidth = 1.25;
    lctx.beginPath();
    pts.forEach((p, k) => lctx[k ? 'lineTo' : 'moveTo'](X(k + 1), Y(p.drag)));
    lctx.stroke();
    const r = pts.length > 60 ? 1.5 : 2.5;
    for (let k = 0; k < pts.length; k++) {
      lctx.beginPath();
      lctx.arc(X(k + 1), Y(pts[k].drag), r, 0, Math.PI * 2);
      lctx.fill();
    }
  }

  const signed = (deg: number, digits: number) =>
    `${deg > 0 ? '+' : deg < 0 ? '−' : ''}${Math.abs(deg).toFixed(digits)}°`;
  /** Exploration as shown, on the slider and as the fan: two standard deviations, in degrees. */
  const exploring = () => (2 * trainer.agent.policy.spread * ACTION_SCALE * 180) / Math.PI;

  function learningStatus() {
    if (trainer.failed) return 'can’t run in this browser';
    const k = trainer.history.length;
    if (!k) return mode === 'agent' && playing ? 'first tries' : 'not started';
    const state = trainer.resting ? ', settled' : mode === 'agent' && playing ? '' : ', paused';
    return `${trainer.history[k - 1].drag.toFixed(2)} at update ${k}${state}`;
  }

  function updateReadouts() {
    const deg = (sim.angle * 180) / Math.PI;
    out.re.textContent = String(sim.re);
    out.t.textContent = sim.t.toFixed(1);
    out.theta.textContent = signed(deg, 1);
    out.cd.textContent = sim.t > 3 ? cdTrace.toFixed(2) : '—';
    out.ref.textContent = `${reference() === THESIS_CD ? 'thesis mean' : 'best fixed angle'} ${reference().toFixed(2)}`;
    out.learn.textContent = learningStatus();
    // Until it is taken over by hand, the angle slider follows the tail.
    if (mode !== 'fixed') {
      const rounded = Math.round(deg);
      if (Number(angleInput.value) !== rounded) angleInput.value = String(rounded);
      out.angle.textContent = signed(rounded, 0);
    }
  }

  function draw() {
    drawField();
    drawTrace();
    drawLearning();
    updateReadouts();
  }

  function advance(n: number) {
    for (let i = 0; i < n; i++) {
      // The agent flies this flow too, with the same trial and error as in the training flows.
      if (mode === 'agent' && sim.t >= nextDecision) {
        nextDecision = sim.t + DECISION_T;
        const { policy } = trainer.agent;
        const a = mean(policy, observe(sim));
        sim.target = Math.max(-1, Math.min(1, a + policy.spread * gauss())) * ACTION_SCALE;
        fanAngle += (Math.max(-1, Math.min(1, a)) * ACTION_SCALE - fanAngle) * 0.35;
      }
      sim.step();
      cdTrace += (sim.cd - cdTrace) * (1 - Math.exp(-sim.dt / 0.25));
      if (sim.steps % 5 === 0) history.push(sim.t, cdTrace);
    }
    // Keep a little more than the visible window.
    const cutoff = sim.t - TRACE_SPAN - 2;
    let drop = 0;
    while (drop < history.length && history[drop] < cutoff) drop += 2;
    if (drop) history.splice(0, drop);
  }

  // Learning runs while the figure is playing, on screen and under the agent's control.
  let inView = false;
  const trainer: Trainer = new Trainer(() => {
    showSettings();
    if (!playing) draw();
  });
  const syncTraining = () => trainer.run(playing && inView && !warming && !document.hidden && mode === 'agent', () => sim.save());

  const setPlaying = (on: boolean) => {
    playing = on;
    playBtn.textContent = on ? 'Pause' : 'Play';
    syncTraining();
  };
  playBtn.addEventListener('click', () => setPlaying(!playing));

  /** Sliders show what the agent is using; its exploration shrinks by itself as it grows surer. */
  let spreadHeld = 0;
  function showSettings() {
    const deg = Math.round(exploring());
    if (performance.now() > spreadHeld) spreadInput.value = String(deg);
    out.spread.textContent = `±${deg}°`;
    out.rate.textContent = String(Number(trainer.agent.learningRate.toPrecision(1)));
    out.reynolds.textContent = String(sim.re);
  }

  const applyMode = () => {
    mode = (modeInputs.find((i) => i.checked)?.value ?? 'agent') as Mode;
    root.dataset.tail = mode;
    if (mode === 'free') sim.target = null;
    else if (mode === 'fixed') sim.target = (Number(angleInput.value) * Math.PI) / 180;
    else nextDecision = 0;
    syncTraining();
    updateReadouts();
  };
  modeInputs.forEach((i) => i.addEventListener('change', applyMode));
  angleInput.addEventListener('input', () => {
    const deg = Number(angleInput.value);
    out.angle.textContent = signed(deg, 0);
    if (mode === 'fixed') sim.target = (deg * Math.PI) / 180;
  });
  reInput.addEventListener('input', () => {
    trainer.re = Number(reInput.value);
    sim.setReynolds(trainer.re);
    trainer.touch();
    showSettings();
    draw();
  });
  rateInput.addEventListener('input', () => {
    trainer.agent.learningRate = 10 ** Number(rateInput.value);
    trainer.touch();
    showSettings();
  });
  spreadInput.addEventListener('input', () => {
    spreadHeld = performance.now() + 1500;
    trainer.agent.setSpread(((Number(spreadInput.value) / 180) * Math.PI) / ACTION_SCALE / 2);
    trainer.touch();
    showSettings();
  });
  // Forget everything: a new agent, back at its first poor guess.
  restartBtn.addEventListener('click', () => {
    trainer.restart();
    nextDecision = 0;
    showSettings();
    draw();
  });

  let warming = false;
  readColours();
  resize();
  // The browser may have kept slider positions from an earlier visit; start from the markup's.
  for (const i of [angleInput, reInput, rateInput, spreadInput]) i.value = i.defaultValue;
  applyMode();
  setPlaying(playing);
  showSettings();

  const ro = new ResizeObserver(() => {
    resize();
    draw();
  });
  ro.observe(fieldCanvas);
  ro.observe(traceCanvas);
  ro.observe(learnCanvas);
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const onScheme = () => {
    readColours();
    draw();
  };
  scheme.addEventListener('change', onScheme);

  // Fast-forward past the impulsive start, drawing as it goes, so the first thing anyone
  // sees settle is the developed wake. The trace then records from the end of the warm-up.
  // With reduced motion the figure stays paused on that developed frame.
  let warmTimer = 0;
  function warmUp(resume: boolean) {
    warming = true;
    playing = false;
    playBtn.disabled = restartBtn.disabled = true;
    playBtn.textContent = 'Starting…';
    const step = () => {
      const start = performance.now();
      while (performance.now() - start < 28 && sim.t < WARM_T) advance(5);
      draw();
      if (sim.t < WARM_T) {
        warmTimer = window.setTimeout(step, 0);
        return;
      }
      warming = false;
      history = history.filter((_, i) => history[i - (i % 2)] >= WARM_T - 2);
      playBtn.disabled = restartBtn.disabled = false;
      setPlaying(resume);
      draw();
    };
    step();
  }
  warmUp(playing);

  // Wait until the figure is properly in view, so nobody misses the start of the learning.
  const seen = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    syncTraining();
  }, { threshold: 0.4 });
  seen.observe($('.figure-frame'));
  document.addEventListener('visibilitychange', syncTraining);

  const stopLoop = visibleLoop(root, () => {
    if (warming) return;
    if (playing) {
      const n = Math.max(1, Math.min(24, Math.round(FRAME_BUDGET_MS / msPerStep)));
      const start = performance.now();
      advance(n);
      msPerStep += ((performance.now() - start) / n - msPerStep) * 0.2;
      draw();
    } else if (++frameCount % 10 === 0) {
      draw();
    }
  });

  return () => {
    stopLoop();
    clearTimeout(warmTimer);
    ro.disconnect();
    seen.disconnect();
    document.removeEventListener('visibilitychange', syncTraining);
    trainer.run(false, () => sim.save());
    scheme.removeEventListener('change', onScheme);
  };
}
