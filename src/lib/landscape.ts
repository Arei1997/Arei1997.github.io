/** The pixel landscape across the top of the page: one scene for each section, and the changes between them. */
import { rearrange, softSand, type Morph } from './morph.ts';
import { compose, dither, hash, plot, type Scene } from './pen.ts';
import { drawWho, paintAll } from './scenes.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const cover = document.querySelector<HTMLElement>('#cover')!;
const ctx = canvas.getContext('2d')!;
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** W and H count pixels; Q is how many make one unit of the drawing. */
let W = 0, H = 0, Q = 1;
let scenes: Scene[] = [];
let image: ImageData;
/** The pixels on the canvas, and a spare set to draw on. */
let shown: Uint32Array, spare: Uint32Array;
let tick = 0;
/** The scene on show, or the one being changed to. */
let now = 0;
/** The scene the page is scrolled to: 1.5 is halfway from the second to the third. */
let pos = 0;
/** Where the reader is. */
let who = { x: 0, y: 0 };
/** A change under way. One with a length in ms plays by itself; the others follow the scrolling. */
let change: { from: number; to: number; morph: Morph; t: number; ms: number; start: { x: number; y: number } } | null = null;
let stale = true;
const pairs = new Map<string, Morph>();

/** Fits the canvas to the window and prepares the scenes for day or night. */
export function build(night: boolean) {
  const dpr = devicePixelRatio || 1;
  const unit = innerWidth < 640 ? 2 : Math.min(7, Math.max(3, Math.round(innerWidth / 420)));
  // Half a unit, but always a whole number of screen pixels, so that the picture stays crisp.
  const px = Math.max(1, Math.round(unit * .5 * dpr)) / dpr;
  W = Math.ceil(innerWidth / px); Q = unit / px; H = Math.round(66 * Q);
  canvas.width = W; canvas.height = H;
  canvas.style.width = W * px + 'px'; canvas.style.height = H * px + 'px';
  image = ctx.createImageData(W, H);
  shown = new Uint32Array(image.data.buffer); spare = new Uint32Array(W * H);

  // The text scrolls away under the cover, whose edge is a strip of dots: solid at the top and gone at the bottom.
  const rows = Math.round(9 * unit / px), dot = Math.max(1, Math.round(px * dpr)), edge = document.createElement('canvas');
  edge.width = 128 * dot; edge.height = rows * dot;
  const c = edge.getContext('2d')!;
  for (let y = 0; y < rows; y++) for (let x = 0; x < 128; x++) if (dither(x, y) < 1 - y / rows) c.fillRect(x * dot, y * dot, dot, dot);
  cover.style.height = 58 * unit + 'px';
  root.style.setProperty('--top', H * px + 'px');
  root.style.setProperty('--fade', 9 * unit + 'px');
  root.style.setProperty('--edge-mask', `url(${edge.toDataURL()})`);
  root.style.setProperty('--edge-wide', 128 * px + 'px');

  scenes = paintAll(W, Q, night);
  pairs.clear(); change = null; stale = true;
}

const flat = (i: number) => { const out = new Uint32Array(W * H); compose(scenes[i], out, null); return out; };
/** The change between two neighbouring scenes, worked out once. */
function between(a: number, b: number) {
  const key = `${a}-${b}`;
  let morph = pairs.get(key);
  if (!morph) pairs.set(key, (morph = softSand(flat(a), flat(b), W, H, Q)));
  return morph;
}

function paint() {
  stale = false;
  if (change) {
    const { from, to, morph, t, start } = change, a = scenes[from], b = scenes[to];
    morph(t, shown);
    // The birds, petals and boats thin out at the start and return at the end.
    const some = (s: Scene, share: number) => {
      if (share <= 0) return;
      spare.fill(0); s.live(plot(spare), tick);
      for (let i = 0; i < spare.length; i++) if (spare[i] && hash(i, 6) < share) shown[i] = spare[i];
    };
    some(a, 1 - t * 3); some(b, t * 3 - 2);
    const e = t * t * (3 - 2 * t), end = b.who, walking = t > .02 && t < .98;
    who = { x: start.x + (end.x - start.x) * e, y: start.y + (end.y - start.y) * e };
    drawWho(plot(shown), who.x, who.y, !walking && !!(t < .5 ? a : b).who.sits, walking, end.x < start.x, tick);
  } else {
    const s = scenes[now];
    compose(s, shown, still.matches ? null : tick);
    s.live(plot(shown), tick);
    who = { x: s.who.x, y: s.who.y };
    drawWho(plot(shown), who.x, who.y, !!s.who.sits, false, false, tick);
  }
  ctx.putImageData(image, 0, 0);
}

/** Shows scene i at once. */
export function show(i: number) {
  change = null; now = pos = i;
  paint();
}

/** Plays the change to scene i from whatever is on the canvas. A chosen section spreads from the reader; a long scroll falls from the middle. */
export function play(i: number, chosen = true) {
  if (still.matches) return show(i);
  if (!change && i === now) return;
  const old = change ? shown.slice() : flat(now), start = { ...who };
  const morph = chosen ? rearrange(old, flat(i), W, H, Q, { x: start.x * Q, y: start.y * Q }) : softSand(old, flat(i), W, H, Q);
  change = { from: now, to: i, morph, t: 0, ms: 1500, start };
  now = pos = i;
}

/** Whether a change is playing by itself, rather than following the scrolling. */
export const isPlaying = () => !!change?.ms;

/** Switches between day and night, spreading from the reader. */
export function relight(night: boolean) {
  const before = shown.slice(), start = { ...who };
  build(night);
  if (still.matches) return show(now);
  change = { from: now, to: now, morph: rearrange(before, flat(now), W, H, Q, { x: start.x * Q, y: start.y * Q }), t: 0, ms: 1100, start };
}

/** Moves the picture towards the scene the page has been scrolled to. */
function follow(goal: number, dt: number) {
  if (Math.abs(goal - pos) > 1.6) return play(Math.round(goal), false);
  pos += (goal - pos) * Math.min(1, dt / 110);
  if (Math.abs(goal - pos) < .002) pos = goal;
  if (still.matches) pos = Math.round(goal);
  const a = Math.floor(pos), t = pos - a;
  if (t) {
    change = { from: a, to: a + 1, morph: between(a, a + 1), t, ms: 0, start: scenes[a].who };
    now = t < .5 ? a : a + 1;
  } else {
    if (change || now !== a) stale = true;
    change = null; now = a;
  }
}

/** Draws the next frame if anything has moved. On a beat, the wind, water and birds move too. */
export function advance(goal: number, dt: number, beat: boolean) {
  if (beat && !still.matches) tick++;
  if (change?.ms) {
    change.t = Math.min(1, change.t + dt / change.ms);
    if (change.t === 1) change = null;
    return paint();
  }
  follow(goal, dt);
  if (change || stale || (beat && !still.matches)) return paint();
  // Between beats, get the changes on either side ready, one at a time.
  for (const a of [now, now - 1]) if (a >= 0 && a + 1 < scenes.length && !pairs.has(`${a}-${a + 1}`)) return void between(a, a + 1);
}
