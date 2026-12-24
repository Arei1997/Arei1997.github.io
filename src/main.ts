import './styles/site.css';

import { mountReaders } from './reader';
import { mountWake } from './wake';
import { observeSections, onSectionChange } from './lib/sections';

// The page itself is rendered at build time (see vite.config.ts); this only adds behaviour.

const ids = [...document.querySelectorAll<HTMLElement>('main .section')].map((s) => s.id);
observeSections(ids);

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


// The last section can be too short to reach the middle of a tall screen, so at the bottom of
// the page it is marked current directly; a click in the nav marks its target straight away.
const last = ids[ids.length - 1];
const atBottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
onSectionChange(({ id }) => markCurrent(last && atBottom() ? last : id));
// The pass carries the name; the top bar takes over once the pass has scrolled away.
const pass = document.querySelector('.pass');
if (pass) {
  new IntersectionObserver(([e]) => document.documentElement.classList.toggle('pass-in-view', e.isIntersecting), {
    rootMargin: '-60px 0px 0px 0px',
  }).observe(pass);
}
addEventListener('scroll', () => { if (last && atBottom()) markCurrent(last); }, { passive: true });
document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) =>
  a.addEventListener('click', () => markCurrent(a.dataset.nav!)),
);

const figure = document.querySelector<HTMLElement>('.figure');
if (figure) mountWake(figure);

mountReaders();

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
