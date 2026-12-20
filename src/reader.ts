/**
 * Keeps each paper reader's "Page n of N" counter in step with the page in view, and makes the
 * reader a Tab stop only while it is actually a scroll box (on phones it shows one page in the page flow).
 */
export function mountReaders(): void {
  document.querySelectorAll<HTMLElement>('[data-reader]').forEach((reader) => {
    const scroller = reader.querySelector<HTMLElement>('.reader-scroll');
    const out = reader.querySelector<HTMLElement>('[data-reader-page]');
    if (!scroller) return;

    const syncFocusable = () => {
      if (scroller.scrollHeight > scroller.clientHeight + 1) scroller.setAttribute('tabindex', '0');
      else scroller.removeAttribute('tabindex');
    };
    syncFocusable();
    new ResizeObserver(syncFocusable).observe(scroller);

    if (!out) return;
    const visible = new Map<number, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const n = Number((e.target as HTMLElement).dataset.page);
          if (e.isIntersecting) visible.set(n, e.intersectionRatio);
          else visible.delete(n);
        }
        let best = 0, ratio = -1;
        for (const [n, r] of visible) if (r > ratio) (best = n), (ratio = r);
        if (best) out.textContent = String(best);
      },
      { root: scroller, threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    scroller.querySelectorAll('img[data-page]').forEach((img) => io.observe(img));
  });
}
