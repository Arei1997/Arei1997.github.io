import './styles/site.css';

import { mountBackground } from './background';
import { mountReaders } from './reader';
import { mountWake } from './wake';
import { observeSections, onSectionChange } from './lib/sections';

// The page itself is rendered at build time (see vite.config.ts); this only adds behaviour.
const ids = [...document.querySelectorAll<HTMLElement>('main .section')].map((s) => s.id);
observeSections(ids);

onSectionChange(({ id }) => {
  document.querySelectorAll<HTMLElement>('[data-nav]').forEach((a) => {
    if (a.dataset.nav === id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
});

const figure = document.querySelector<HTMLElement>('.figure');
if (figure) mountWake(figure);

mountBackground();
mountReaders();
