/** The cat that sits on the menu, above the open section. */
const cat = document.querySelector<HTMLCanvasElement>('#cat')!;
const cc = cat.getContext('2d')!;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const CAT: Record<string, string> = { o:'#e8932a', d:'#c0661b', k:'#3a2414', w:'#f8d9a6' };
const SIT = ['.................','.o..o............','.oooo..oodoo.....','oooooooodoodoo...','okokooooooooodoo.','ooooooooooooooood','wwoooooooooooodd.','.wwoowwooooddddd.'];
const WALK = [['.o..o..........d.','.oooo..........od','.kokoooodoodoo.o.','.oooooooodoodooo.','..ooooooooooooo..','...oowwwwwwooo...','...o.o.....o.o...','..o...o...o...o..'],
              ['.o..o.........d..','.oooo.........od.','.kokoooodoodoo.o.','.oooooooodoodooo.','..ooooooooooooo..','...oowwwwwwooo...','....oo......oo...','....oo......oo...']];
const drawCat = (rows: string[]) => { cc.clearRect(0, 0, 17, 8); rows.forEach((r, y) => [...r].forEach((k, x) => { if (CAT[k]) { cc.fillStyle = CAT[k]; cc.fillRect(x, y, 1, 1); } })); };
let catX = 0, walkUntil = 0;
/** Puts the cat above a link, walking there if asked to. */
export function moveCat(link: HTMLElement, walk: boolean) {
  const x = Math.max(0, Math.min(link.offsetLeft, link.parentElement!.clientWidth - cat.clientWidth)), flip = x > catX;
  if (walk && x !== catX && !still.matches) walkUntil = performance.now() + 700; else drawCat(SIT);
  if (!walk) cat.style.transition = 'none';
  cat.style.translate = `${x}px`;
  cat.style.scale = walkUntil > performance.now() && flip ? '-1 1' : ''; // turns at once: only translate is animated
  catX = x;
  if (!walk) { cat.offsetWidth; cat.style.transition = ''; }
}

/** Moves the walking legs on by one frame, and sits the cat down once it arrives. */
let frame = 0;
export function stepCat() {
  if (!walkUntil) return;
  if (performance.now() < walkUntil) return drawCat(WALK[(frame++ >> 1) % 2]);
  walkUntil = 0;
  cat.style.scale = '';
  drawCat(SIT);
}
