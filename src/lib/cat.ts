/** The cat that sits on the menu, above the open section, and walks to any link that is pointed at. */
const cat = document.querySelector<HTMLCanvasElement>('#cat')!;
const cc = cat.getContext('2d')!;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const CAT: Record<string, string> = { o:'#e8932a', d:'#c0661b', k:'#3a2414', w:'#f8d9a6' };
const SIT = ['.................','.o..o............','.oooo..oodoo.....','oooooooodoodoo...','okokooooooooodoo.','ooooooooooooooood','wwoooooooooooodd.','.wwoowwooooddddd.'];
const WALK = [['.o..o..........d.','.oooo..........od','.kokoooodoodoo.o.','.oooooooodoodooo.','..ooooooooooooo..','...oowwwwwwooo...','...o.o.....o.o...','..o...o...o...o..'],
              ['.o..o.........d..','.oooo.........od.','.kokoooodoodoo.o.','.oooooooodoodooo.','..ooooooooooooo..','...oowwwwwwooo...','....oo......oo...','....oo......oo...']];
const drawCat = (rows: string[]) => { cc.clearRect(0, 0, 17, 8); rows.forEach((r, y) => [...r].forEach((k, x) => { if (CAT[k]) { cc.fillStyle = CAT[k]; cc.fillRect(x, y, 1, 1); } })); };
let catX = 0;
let catY = 0;
let walkUntil = 0;

/** Where the cat sits for a link, measured from its resting place at the left of the menu. */
function spot(link: HTMLElement): [x: number, y: number] {
  const menu = cat.parentElement!;
  if (menu.contains(link)) return [Math.max(0, Math.min(link.offsetLeft, menu.clientWidth - cat.clientWidth)), 0];
  // A link in the text: up out of the menu, on top of its first word.
  const m = menu.getBoundingClientRect();
  const r = link.getClientRects()[0] ?? link.getBoundingClientRect();
  const x = Math.max(-m.left, Math.min(r.left - m.left, innerWidth - m.left - cat.offsetWidth));
  const y = r.top + parseFloat(getComputedStyle(link).fontSize) * 0.1 - (m.top + cat.offsetTop + cat.offsetHeight);
  return [Math.round(x), Math.round(y)];
}

/** Puts the cat on a link, walking there if asked to. */
export function moveCat(link: HTMLElement, walk: boolean) {
  const [x, y] = spot(link);
  const distance = Math.hypot(x - catX, y - catY);
  if (walk && !distance) return;
  const right = x > catX;
  catX = x;
  catY = y;
  if (walk && !still.matches) {
    const seconds = Math.min(1.8, Math.max(0.7, distance / 420));
    cat.style.transition = `translate ${seconds}s steps(${Math.round(seconds * 20)})`;
    cat.style.scale = right ? '-1 1' : ''; // turns at once: only translate is animated
    walkUntil = performance.now() + seconds * 1000;
  } else sit();
  cat.style.translate = `${x}px ${y}px`;
}

function sit() {
  walkUntil = 0;
  cat.style.transition = 'none';
  cat.style.scale = '';
  drawCat(SIT);
}

/** Whether the cat is up in the text rather than on the menu. */
export const isOut = () => catY !== 0;

/** Moves the walking legs on by one frame, and sits the cat down once it arrives. */
let frame = 0;
export function stepCat() {
  if (!walkUntil) return;
  if (performance.now() < walkUntil) drawCat(WALK[(frame++ >> 1) % 2]);
  else sit();
}
