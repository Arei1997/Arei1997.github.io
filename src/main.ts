import './styles/site.css';
import { isOut, moveCat, stepCat } from './lib/cat.ts';
import { advance, build, isPlaying, play, relight, show } from './lib/landscape.ts';

// The page itself is rendered at build time (see vite.config.ts); this only adds behaviour.
const root = document.documentElement;
const isNight = () => root.classList.contains('night');

// The sections follow one another down the page, and the picture changes with the one being read.
const main = document.querySelector<HTMLElement>('main')!;
const links = [...document.querySelectorAll<HTMLAnchorElement>('nav a')];
const views = [...document.querySelectorAll<HTMLElement>('.view')];
// The browser would scroll by itself to an element whose id is in the address, so script drops the ids.
views.forEach((v) => v.removeAttribute('id'));
history.scrollRestoration = 'manual';
/** Addresses from the previous design. */
const OLD: Record<string, string> = { about: 'intro', contact: 'intro', experience: 'work' };
/** The section named in the address, or -1 for another target on the page, such as the skip link's. */
function wanted() {
  const hash = location.hash.slice(1);
  return hash ? views.findIndex((v) => v.dataset.view === (OLD[hash] ?? hash)) : 0;
}

let current = 0;
const sit = (walk: boolean) => moveCat(links[current], walk);
function mark(i: number, walk: boolean) {
  current = i;
  links.forEach((l, n) => (n === i ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current')));
  sit(walk);
}

/** How far down the window a section starts once it has been opened. */
const rest = () => parseFloat(getComputedStyle(main).paddingTop);
const place = (i: number) => scrollTo(0, i ? views[i].getBoundingClientRect().top + scrollY - rest() : 0);
/** Goes straight to a section, as when the page loads. */
function jump(i: number) {
  place(i);
  show(i);
  mark(i, false);
}
/** Opens a section chosen from the menu or a link. */
function open(i: number) {
  if (i < 0) return;
  place(i);
  if (i !== current) {
    views.forEach((v) => v.classList.remove('arrive'));
    void views[i].offsetWidth; // restarts the animation
    views[i].classList.add('arrive');
  }
  play(i);
  mark(i, true);
}
views.forEach((v) => v.addEventListener('animationend', () => v.classList.remove('arrive')));
addEventListener('hashchange', () => open(wanted()));
// Choosing the section already in the address goes back to its start.
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (link && link.hash === location.hash) open(wanted());
});

/** How far down the page we are, in sections: 1.5 is halfway through the change from the second to the third. */
function reading() {
  const vh = innerHeight, done = vh * .74, tops = views.map((v) => v.getBoundingClientRect().top);
  let at = 0;
  for (let i = 1; i < views.length; i++) {
    // The change starts while the last of the section above is still going by, but never before a short one has been read.
    const start = Math.max(done + vh * .3, Math.min(vh * 1.65, tops[i] - tops[i - 1] + rest() - vh * .1));
    if (tops[i] < start) at = i - 1 + Math.min(1, (start - tops[i]) / (start - done));
  }
  return at;
}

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
  relight(night);
});

let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === width) return;
  width = innerWidth;
  build(isNight());
  jump(current);
});

build(isNight());
jump(Math.max(0, wanted()));
// The text takes up a different height once its font has loaded, so line the section up again, unless the visitor has already moved on.
let touched = false;
for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, () => (touched = true), { once: true, passive: true });
document.fonts.ready.then(() => (touched ? sit(false) : jump(current)));

let last = 0;
let beat = 0;
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop);
  const onBeat = now - beat >= 70;
  if (onBeat) {
    beat = now;
    stepCat();
  }
  const at = reading();
  advance(at, Math.min(60, now - last), onBeat);
  last = now;
  const near = Math.round(at);
  if (near !== current && !isPlaying()) {
    mark(near, true);
    // Scrolling keeps the address up to date without filling the browser's history.
    history.replaceState(null, '', near ? `#${views[near].dataset.view}` : location.pathname + location.search);
  }
});
