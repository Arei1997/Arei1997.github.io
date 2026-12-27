/**
 * Ideal flow around a cylinder, drawn from its stream function psi = y(1 - a^2 / r^2).
 * Units are sixteenths of a rem, with the cylinder at the origin. The page's vertical line leaves
 * the bottom of the cylinder, so the stylesheet places the origin on that line.
 */
const RADIUS = 32;
const SPACING = 9.6;
const LINES = 5; // on each side
const [LEFT, RIGHT] = [-320, 1600];
const HALF = 80;

/** Height of the streamline psi = c at x, by bisection: psi rises with y outside the cylinder. */
function height(x: number, c: number) {
  let lo = c;
  let hi = c + RADIUS + 1;
  for (let i = 0; i < 40; i++) {
    const y = (lo + hi) / 2;
    const r2 = x * x + y * y;
    if (r2 <= RADIUS ** 2 || y * (1 - RADIUS ** 2 / r2) < c) lo = y;
    else hi = y;
  }
  return (lo + hi) / 2;
}

export function flow() {
  const xs: number[] = [];
  for (let x = LEFT; x <= RIGHT; x += Math.abs(x) < 110 ? 4 : 20) xs.push(x);
  const lines = Array.from({ length: LINES }, (_, i) => (i + 1) * SPACING)
    .flatMap((c) => [1, -1].map((side) => `<path d="M${xs.map((x) => `${x} ${(side * height(x, c)).toFixed(1)}`).join('L')}"/>`))
    .join('');
  return `<div class="flow" aria-hidden="true"><svg viewBox="0 ${-HALF} 1600 ${2 * HALF}">${lines}<path d="M${LEFT} 0H${-RADIUS}M${RADIUS} 0H${RIGHT}"/><circle r="${RADIUS}"/></svg></div>`;
}
