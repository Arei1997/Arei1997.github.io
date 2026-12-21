/**
 * Figure 1: the cylinder-and-tail set-up from my undergraduate thesis, solved live.
 * Top panel: vorticity, in the thesis's red–blue map. Bottom panel: C_D recorded against time.
 */
import { TailedCylinderFlow } from './lbm';
import { prefersReducedMotion, visibleLoop } from './lib/dom';

const VMAX = 6; // vorticity colour range, ±6 as in the thesis plots
const VIEW_X0 = 1.5; // visible window, in diameters from the inlet
const VIEW_X1 = 12.5;
const VIEW_TRIM = 0.3; // diameters cropped from the top and bottom, where the far-field boundary sits
const TRACE_SPAN = 40; // time units shown in the drag trace
const THESIS_CD = 1.65;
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

export function mountWake(root: HTMLElement): () => void {
  const fieldCanvas = root.querySelector<HTMLCanvasElement>('canvas.field')!;
  const traceCanvas = root.querySelector<HTMLCanvasElement>('canvas.trace')!;
  const fctx = fieldCanvas.getContext('2d')!;
  const tctx = traceCanvas.getContext('2d')!;
  const out = {
    t: root.querySelector<HTMLElement>('[data-t]'),
    theta: root.querySelector<HTMLElement>('[data-theta]'),
    cd: root.querySelector<HTMLElement>('[data-cd]'),
  };
  const playBtn = root.querySelector<HTMLButtonElement>('[data-play]');
  const restartBtn = root.querySelector<HTMLButtonElement>('[data-restart]');
  const modeInputs = [...root.querySelectorAll<HTMLInputElement>('[data-mode]')];
  const angleInput = root.querySelector<HTMLInputElement>('[data-angle]');
  const angleOut = root.querySelector<HTMLElement>('[data-angle-out]');

  let sim = new TailedCylinderFlow({ initialAngle: Math.PI / 6 });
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
    fctx.beginPath();
    fctx.moveTo(X(hx), Y(hy));
    fctx.lineTo(X(tx), Y(ty));
    fctx.strokeStyle = colours.ink;
    fctx.lineWidth = Math.max(2, 0.1 * d * s);
    fctx.lineCap = 'round';
    fctx.stroke();
  }

  function drawTrace() {
    const W = traceCanvas.width, H = traceCanvas.height;
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = W / dpr, h = H / dpr;
    tctx.clearRect(0, 0, w, h);
    const padL = 36, padR = 10, padT = 30, padB = 20;

    const t1 = Math.max(TRACE_SPAN, sim.t);
    const t0 = t1 - TRACE_SPAN;
    // A fixed scale on round numbers, widened (never narrowed) to fit the recorded drag,
    // so tick labels never land beside the thesis line with a different value.
    let lo = 1.4, hi = 1.9;
    for (let i = 0; i < history.length; i += 2) {
      // The impulsive start (before the warm-up ends) would stretch the scale over a spike.
      if (history[i] < t0 || history[i] < WARM_T - 2) continue;
      lo = Math.min(lo, Math.floor(history[i + 1] * 10) / 10);
      hi = Math.max(hi, Math.ceil(history[i + 1] * 10) / 10);
    }
    const X = (t: number) => padL + ((t - t0) / TRACE_SPAN) * (w - padL - padR);
    const Y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * (h - padT - padB);

    tctx.font = `11px ${getComputedStyle(root).getPropertyValue('--mono')}`;
    tctx.fillStyle = colours.muted;
    tctx.strokeStyle = colours.rule;
    tctx.lineWidth = 1;

    // Axes and ticks.
    tctx.beginPath();
    tctx.moveTo(padL, padT);
    tctx.lineTo(padL, h - padB);
    tctx.lineTo(w - padR, h - padB);
    tctx.stroke();
    tctx.textAlign = 'right';
    tctx.textBaseline = 'middle';
    const step = hi - lo > 0.8 ? 0.4 : 0.2;
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) tctx.fillText(v.toFixed(1), padL - 6, Y(v));
    tctx.textAlign = 'center';
    tctx.textBaseline = 'top';
    for (let t = Math.ceil(t0 / 10) * 10; t <= t1; t += 10) {
      if (X(t) < w - padR - 22) tctx.fillText(String(t), X(t), h - padB + 5);
    }
    tctx.textAlign = 'right';
    tctx.fillText('t', w - padR, h - padB + 5);

    // The thesis's mean drag, for reference.
    tctx.save();
    tctx.setLineDash([3, 4]);
    tctx.beginPath();
    tctx.moveTo(padL, Y(THESIS_CD));
    tctx.lineTo(w - padR, Y(THESIS_CD));
    tctx.stroke();
    tctx.restore();

    // The recorded drag.
    tctx.save();
    tctx.beginPath();
    tctx.rect(padL + 1, 0, w - padL - padR, h - padB);
    tctx.clip();
    tctx.beginPath();
    let started = false;
    for (let i = 0; i < history.length; i += 2) {
      if (history[i] < t0 - 1 || history[i] < 1.5) continue;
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

  const signed = (deg: number, digits: number) =>
    `${deg > 0 ? '+' : deg < 0 ? '−' : ''}${Math.abs(deg).toFixed(digits)}°`;

  function updateReadouts() {
    const deg = (sim.angle * 180) / Math.PI;
    if (out.t) out.t.textContent = sim.t.toFixed(1);
    if (out.theta) out.theta.textContent = signed(deg, 1);
    if (out.cd) out.cd.textContent = sim.t > 3 ? sim.cd.toFixed(2) : '—';
    // While the tail is free, the slider follows it, so the two never disagree.
    if (sim.target === null && angleInput) {
      const rounded = Math.round(deg);
      if (Number(angleInput.value) !== rounded) angleInput.value = String(rounded);
      if (angleOut) angleOut.textContent = signed(rounded, 0);
    }
  }

  function draw() {
    drawField();
    drawTrace();
    updateReadouts();
  }

  function advance(n: number) {
    for (let i = 0; i < n; i++) {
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

  // Controls: pause, a free or fixed tail (as the RL agent chose an angle), and restart.
  const setPlaying = (on: boolean) => {
    playing = on;
    if (playBtn) playBtn.textContent = on ? 'Pause' : 'Play';
  };
  playBtn?.addEventListener('click', () => setPlaying(!playing));

  const fixed = () => modeInputs.some((i) => i.checked && i.value === 'fixed');
  const applyMode = () => {
    if (angleInput) angleInput.disabled = !fixed();
    sim.target = fixed() ? (Number(angleInput?.value ?? 0) * Math.PI) / 180 : null;
    updateReadouts();
  };
  modeInputs.forEach((i) => i.addEventListener('change', applyMode));
  angleInput?.addEventListener('input', () => {
    const deg = Number(angleInput.value);
    if (angleOut) angleOut.textContent = signed(deg, 0);
    if (fixed()) sim.target = (deg * Math.PI) / 180;
  });

  // Restart begins again from rest and goes through the same warm-up as the first load.
  restartBtn?.addEventListener('click', () => {
    if (warming) return;
    const resume = playing;
    sim = new TailedCylinderFlow({ initialAngle: Math.PI / 6 });
    history = [];
    cdTrace = 0;
    applyMode();
    warmUp(resume);
  });

  readColours();
  resize();
  setPlaying(playing);
  applyMode();

  const ro = new ResizeObserver(() => {
    resize();
    draw();
  });
  ro.observe(fieldCanvas);
  ro.observe(traceCanvas);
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
  let warming = false;
  function warmUp(resume: boolean) {
    warming = true;
    playing = false;
    if (playBtn) {
      playBtn.disabled = true;
      playBtn.textContent = 'Starting…';
    }
    restartBtn?.setAttribute('disabled', '');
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
      if (playBtn) playBtn.disabled = false;
      restartBtn?.removeAttribute('disabled');
      setPlaying(resume);
      draw();
    };
    step();
  }
  warmUp(playing);

  // Watch the panels, not the <figure>: on wide screens the figure is display: contents (its
  // parts sit in the hero grid), so it has no box of its own and would never count as on screen.
  const stopLoop = visibleLoop(root.querySelector('.figure-frame') ?? root, () => {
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
    scheme.removeEventListener('change', onScheme);
  };
}
