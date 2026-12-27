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

// The current section is the last one whose top has passed a marker a fifth of the way down the window.
// Over the last screen the marker slides to the bottom, so the short sections at the end get their turn.
function update() {
  if (aimed) return;
  const left = document.documentElement.scrollHeight - innerHeight - scrollY;
  const marker = innerHeight * (1 - 0.8 * Math.min(1, Math.max(0, left) / innerHeight));
  const passed = sections.filter((s) => s.getBoundingClientRect().top <= marker + 1);
  const id = (passed.at(-1) ?? sections[0]).id;
  if (id !== current) markCurrent((current = id));
}
let current = '';
let queued = false;
const queue = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    update();
  });
};
update();
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);

// A click in the nav marks its target straight away, and that holds until the reader scrolls for themselves.
document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) =>
  a.addEventListener('click', () => {
    aimed = true;
    markCurrent((current = a.dataset.nav!));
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
