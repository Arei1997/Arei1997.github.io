export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs `frame` on every animation frame, but only while `el` is on screen and the tab is visible.
 * `dt` is in seconds and clamped so a long pause never produces a huge physics step.
 */
export function visibleLoop(el: Element, frame: (dt: number, now: number) => void): () => void {
  let raf = 0;
  let last = 0;
  let inView = false;

  const tick = (now: number) => {
    // The first rAF timestamp can predate the performance.now() taken in sync(), so clamp at 0:
    // a negative step would wind animation clocks backwards (and index sprite frames at -1).
    const dt = Math.min(Math.max((now - last) / 1000, 0), 1 / 20);
    last = now;
    frame(dt, now);
    raf = requestAnimationFrame(tick);
  };

  const sync = () => {
    const shouldRun = inView && !document.hidden;
    if (shouldRun && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!shouldRun && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  io.observe(el);
  document.addEventListener('visibilitychange', sync);

  return () => {
    io.disconnect();
    document.removeEventListener('visibilitychange', sync);
    cancelAnimationFrame(raf);
    raf = 0;
  };
}
