import './styles/site.css';

// The page itself is rendered at build time (see vite.config.ts); this only adds behaviour.
const sections = [...document.querySelectorAll<HTMLElement>('main section')];

let aimed = false;

function markCurrent(id: string) {
  document.querySelectorAll<HTMLElement>('[data-nav]').forEach((a) => {
    if (a.dataset.nav === id) {
      a.setAttribute('aria-current', 'true');
      // On narrow screens the nav scrolls sideways; keep the current section in view.
      const nav = a.parentElement;
      if (nav && nav.scrollWidth > nav.clientWidth) {
        nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
      }
    } else a.removeAttribute('aria-current');
  });
}

// The section crossing the upper part of the window is the current one.
const spy = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && !aimed && !atBottom() && markCurrent(e.target.id)),
  { rootMargin: '-20% 0px -79% 0px' },
);
markCurrent(sections[0].id);
sections.forEach((s) => spy.observe(s));

// The last section can be too short to reach the middle of a tall screen, so at the bottom of
// the page it is marked current directly; a click in the nav marks its
// target straight away, and that holds until the reader scrolls for themselves.
const atBottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
addEventListener('scroll', () => { if (atBottom() && !aimed) markCurrent(sections[sections.length - 1].id); }, { passive: true });
document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) =>
  a.addEventListener('click', () => {
    aimed = true;
    markCurrent(a.dataset.nav!);
  }),
);
['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((type) => addEventListener(type, () => (aimed = false), { passive: true }));

// "Copy address" for anyone without a mail program set up.
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
  if (!navigator.clipboard) return;
  const status = btn.parentElement?.querySelector<HTMLElement>('[data-copy-status]');
  let timer = 0;
  btn.hidden = false;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy ?? '');
      if (status) status.textContent = 'Copied';
    } catch {
      if (status) status.textContent = 'Couldn’t copy. Select the address instead.';
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => status && (status.textContent = ''), 3000);
  });
});
