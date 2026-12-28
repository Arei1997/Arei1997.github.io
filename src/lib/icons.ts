/** The small tiles beside links. */
// Pixel icons: one character per pixel, letters pick a colour.
const ink: Record<string, string> = { r: '#c2402f', d: '#7f2320', n: '#1f2a3a', b: '#2f7fb5', o: '#e8932a', g: '#4f7a45', w: '#fff', k: '#444' };
const pix = (rows: string[]) => {
  const h = rows.length, w = rows[0].length;
  let r = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') r += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${ink[c]}"/>`; }));
  return `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
};
export const icons = {
  pin: pix(['.rrrrr.', 'rrrrrrr', 'rrwwwrr', 'rrwwwrr', 'rrrrrrr', '.rrrrd.', '..rrd..', '...d...']),
  mail: pix(['kkkkkkkkk', 'kwkkkkkwk', 'kkwkkkwkk', 'kkkwkwkkk', 'kkkkwkkkk', 'kkkkkkkkk', 'kkkkkkkkk']),
  crown: pix(['o...o...o', 'oo.ooo.oo', 'ooooooooo', 'ororororo', 'ooooooooo', '.........', 'ooooooooo']),
  cap: pix(['....n....', '..nnnnn..', 'nnnnnnnnn', '..nnnnn.o', '..nnnnn.o', '..nnnnn.o']),
  spark: pix(['...b...', '...b...', '..bbb..', 'bbbbbbb', '..bbb..', '...b...', '...b...']),
  page: pix(['nnnnn..', 'nwwwnn.', 'nwwwwwn', 'nwrrrwn', 'nwwwwwn', 'nwrrrwn', 'nwwwwwn', 'nnnnnnn']),
  linkedin: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" rx="2" fill="#2563b0"/><path fill="#fff" d="M3 6.2h2.1V13H3zM4.05 2.8a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4zM6.6 6.2h2v.95c.4-.65 1.1-1.1 2.1-1.1 1.8 0 2.4 1.1 2.4 2.9V13H11V9.3c0-.9-.2-1.5-1-1.5s-1.3.6-1.3 1.5V13H6.6z"/></svg>',
  github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#1c1c1c" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
};

export type Icon = keyof typeof icons;
