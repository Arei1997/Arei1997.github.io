import './styles/site.css';
import { isOut, moveCat, stepCat } from './lib/cat.ts';
import { advance, build } from './lib/landscape.ts';

// The page itself is rendered at build time (see vite.config.ts); this only adds behaviour.
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const isNight = () => root.classList.contains('night');

// Sections open one at a time, chosen by the address (#work).
const links = [...document.querySelectorAll<HTMLAnchorElement>('nav a')];
const views = [...document.querySelectorAll<HTMLElement>('.view')];
// The browser would keep scrolling to an element whose id is in the address, so script drops the ids.
views.forEach((v) => v.removeAttribute('id'));
/** Addresses from the previous design. */
const OLD: Record<string, string> = { about: 'intro', contact: 'intro', experience: 'work' };
let current = 'intro';

function show(walk: boolean) {
  const hash = location.hash.slice(1);
  const id = OLD[hash] ?? hash;
  if (views.some((v) => v.dataset.view === id)) current = id;
  else if (!hash) current = 'intro';
  else if (walk) return; // another target on the page, such as the skip link's
  views.forEach((v) => v.classList.toggle('on', v.dataset.view === current));
  links.forEach((l) => (l.hash === `#${current}` ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current')));
  scrollTo(0, 0);
  sit(walk);
}
const sit = (walk: boolean) => moveCat(links.find((l) => l.hash === `#${current}`)!, walk);
addEventListener('hashchange', () => show(true));

// The cat walks to a link that is pointed at or focused, then back to the open section.
const nav = document.querySelector<HTMLElement>('nav')!;
const textLinks = [...document.querySelectorAll<HTMLAnchorElement>('main a')];
[...links, ...textLinks].forEach((l) => {
  l.addEventListener('pointerenter', () => moveCat(l, true));
  l.addEventListener('focus', () => moveCat(l, true));
});
[nav, ...textLinks].forEach((el) => {
  el.addEventListener('pointerleave', () => sit(true));
  el.addEventListener('focusout', (e) => {
    if (!(e.relatedTarget as Element | null)?.closest('main a, nav')) sit(true);
  });
});
addEventListener('scroll', () => isOut() && sit(true), { passive: true });

const clock = document.querySelector<HTMLElement>('#clock')!;
const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
const setClock = () => (clock.textContent = time.format(new Date()).replace('+0', ''));
setClock();
setInterval(setClock, 5000);

// Match the fade baked into the start of each loop.
const fadeSeconds = 15;
const audio = document.querySelector('audio')!;
const music = document.querySelector<HTMLButtonElement>('#music')!;
// Fade back in from the paused position where the browser supports volume changes.
let fadeTimer: number | undefined;
audio.addEventListener('pause', () => {
  window.clearInterval(fadeTimer);
  // Avoid stacking a second fade on the quiet intro.
  audio.volume = audio.currentTime < fadeSeconds ? 1 : 0.35;
});
audio.addEventListener('play', () => {
  if (audio.volume === 1) return;
  const start = audio.currentTime;
  fadeTimer = window.setInterval(() => {
    const elapsed = audio.currentTime - start;
    // If the track loops during the fade, let the recorded fade take over.
    audio.volume = elapsed < 0 ? 1 : Math.min(1, 0.35 + 0.65 * elapsed / fadeSeconds);
    if (audio.volume === 1) window.clearInterval(fadeTimer);
  }, 40);
});

function updateMusic() {
  music.classList.toggle('playing', !audio.paused);
  music.title = audio.paused ? 'Play background music' : 'Pause background music';
  music.setAttribute('aria-label', music.title);
}
audio.addEventListener('play', updateMusic);
audio.addEventListener('pause', updateMusic);

const startMusic = () => audio.play().catch(() => updateMusic());
music.addEventListener('click', () => {
  if (audio.paused) startMusic();
  else audio.pause();
});

// The same player stays mounted across section changes. Only retry until
// playback begins, so navigation never overrides an intentional pause.
updateMusic();
if (audio.paused) {
  const gestures = new AbortController();
  const retry = (event: Event) => {
    if (audio.paused && !event.composedPath().includes(music)) startMusic();
  };
  for (const type of ['pointerdown', 'pointerup', 'keydown', 'click']) {
    document.addEventListener(type, retry, { capture: true, signal: gestures.signal });
  }
  audio.addEventListener('play', () => gestures.abort(), { once: true });
  startMusic();
}

const mode = document.querySelector<HTMLButtonElement>('#mode')!;
mode.setAttribute('aria-pressed', String(isNight()));
mode.addEventListener('click', () => {
  const night = root.classList.toggle('night');
  mode.setAttribute('aria-pressed', String(night));
  try {
    localStorage.setItem('night', night ? '1' : '0');
  } catch {
    // Storage is blocked: the choice lasts for this visit only.
  }
  build(night);
});

let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === width) return;
  width = innerWidth;
  build(isNight());
  sit(false);
});

build(isNight());
show(false);
document.fonts.ready.then(() => sit(false));

let last = 0;
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop);
  if (now - last < 70) return;
  last = now;
  stepCat();
  if (!still.matches) advance();
});
