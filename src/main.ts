import './styles/site.css';

import { mountReaders } from './reader';
import { mountWake } from './wake';
import { observeSections, onSectionChange } from './lib/sections';

// The page itself is rendered at build time (see vite.config.ts); this only adds behaviour.
// Sections are hidden for their entrance only once this module is running, so if it ever
// fails to load, the page still reads in full.
document.documentElement.classList.add('reveal-ready');

const ids = [...document.querySelectorAll<HTMLElement>('main .section')].map((s) => s.id);
observeSections(ids);

onSectionChange(({ id }) => {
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
});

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
