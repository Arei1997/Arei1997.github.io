/**
 * The page background: faint contour lines of a smooth scalar field, like a contour plot behind the
 * page. Every fifth contour is an index line, as on a map. Static; drawn once, and again only when
 * the viewport width changes or the colour scheme flips.
 */

/** 2D Perlin gradient noise with a quintic fade, so contours stay smooth (no grid-aligned kinks). */
function makePerlin(seed: number) {
  const perm = new Uint8Array(512);
  const p = Array.from({ length: 256 }, (_, i) => i);
  let s = seed;
  for (let i = 255; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (h: number, x: number, y: number) => {
    const a = (h & 7) * (Math.PI / 4);
    return Math.cos(a) * x + Math.sin(a) * y;
  };
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const u = fade(xf), v = fade(yf);
    const aa = perm[perm[X] + Y], ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y], bb = perm[perm[X + 1] + Y + 1];
    const x1 = grad(aa, xf, yf) + (grad(ba, xf - 1, yf) - grad(aa, xf, yf)) * u;
    const x2 = grad(ab, xf, yf - 1) + (grad(bb, xf - 1, yf - 1) - grad(ab, xf, yf - 1)) * u;
    return x1 + (x2 - x1) * v; // roughly −0.7…0.7
  };
}

function drawContours(ctx: CanvasRenderingContext2D, w: number, h: number, ink: string) {
  const perlin = makePerlin(20260419);
  const field = (x: number, y: number) => perlin(x, y) * 0.75 + perlin(x * 2.03 + 11.3, y * 2.03 - 7.1) * 0.25;

  const cell = 8;
  const cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
  const scale = 1 / 460; // feature size in CSS px
  const values = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) values[j * cols + i] = field(i * cell * scale, j * cell * scale);
  }

  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  const step = 0.055;
  for (let n = -12; n <= 12; n++) {
    const iso = n * step + 0.0275;
    const index = n % 5 === 0;
    ctx.globalAlpha = index ? 0.15 : 0.075;
    ctx.lineWidth = index ? 1.1 : 0.8;
    ctx.beginPath();
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const a = values[j * cols + i], b = values[j * cols + i + 1];
        const c = values[(j + 1) * cols + i + 1], d = values[(j + 1) * cols + i];
        const x = i * cell, y = j * cell;
        // Marching squares: where the iso-line crosses each cell edge, linearly interpolated.
        let n0 = 0;
        const px = [0, 0, 0, 0], py = [0, 0, 0, 0];
        if (a < iso !== b < iso) (px[n0] = x + ((iso - a) / (b - a)) * cell), (py[n0++] = y);
        if (b < iso !== c < iso) (px[n0] = x + cell), (py[n0++] = y + ((iso - b) / (c - b)) * cell);
        if (d < iso !== c < iso) (px[n0] = x + ((iso - d) / (c - d)) * cell), (py[n0++] = y + cell);
        if (a < iso !== d < iso) (px[n0] = x), (py[n0++] = y + ((iso - a) / (d - a)) * cell);
        for (let k = 0; k + 1 < n0; k += 2) {
          ctx.moveTo(px[k], py[k]);
          ctx.lineTo(px[k + 1], py[k + 1]);
        }
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function mountBackground(): () => void {
  const canvas = document.createElement('canvas');
  canvas.className = 'page-bg';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d')!;
  let drawnWidth = 0;

  const draw = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = document.documentElement.clientWidth;
    // Cover the tallest the viewport gets, so mobile browser bars sliding in and out never force a redraw.
    const h = Math.max(window.innerHeight, window.screen?.height ?? 0);
    canvas.style.height = `${h}px`;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawContours(ctx, w, h, getComputedStyle(document.documentElement).getPropertyValue('--ink').trim());
    drawnWidth = w;
  };

  let raf = 0;
  const onResize = () => {
    if (document.documentElement.clientWidth === drawnWidth) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  };
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  draw();
  window.addEventListener('resize', onResize);
  scheme.addEventListener('change', draw);
  return () => {
    window.removeEventListener('resize', onResize);
    scheme.removeEventListener('change', draw);
    canvas.remove();
  };
}
