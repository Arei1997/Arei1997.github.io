/** The six scenes, one for each section, in menu order. */
import { curve, dark, FW, H, hash, isNight, light, Q, scene, setUp, smooth, W, type Pen, type Scene } from './pen.ts';

const { exp, sin, hypot, abs, round, floor, sqrt, min, max, PI } = Math;
const g2 = (dx: number, dy: number) => exp(-(dx * dx + dy * dy));
const bands = (x: number, y: number, t: number, seed: number, reach = 60, more = 0) => t < ((smooth(x / 38 + seed, y / 4.5 + seed) * .8 + smooth(x / 15 + seed, y / 1.9) * .2) * (1 - y / reach) - .27 + more) * 1.15;
/** Whether the ground has thinned out to bare paper here. */
const bare = (x: number, y: number, t: number, top: number) => { const k = min(1, max(0, (y - top) / (H - top))); return t > .97 * (1 - k) ** 1.5 * (.75 + .4 * smooth(x / 16, y / 5)); };
const birds = (p: Pen, tick: number, from: number, n = 6) => { for (let i = 0; i < n; i++) { const x = (W * from + i * 7.5 + (i % 2) * 3 + tick * .12) % (W + 20) - 5, y = 4 + (i * 5) % 8, up = 1.1 * sin(tick / 2.6 + i * 2); p.line(x, y, x - 2, y - up, 'bird', .5); p.line(x, y, x + 2, y - up, 'bird', .5); p.line(x - 2, y - up, x - 3, y - up * .5, 'bird'); p.line(x + 2, y - up, x + 3, y - up * .5, 'bird'); } };
const stars = (p: Pen, depth: number, n: number, ok: (x: number, y: number) => boolean = () => true) => { for (let i = 0; i < n; i++) { const x = hash(i, 1) * W, y = hash(i, 2) * depth, s = hash(i, 3); if (ok(x, y)) p.dot(x, y, s < .2 ? 'glow2' : 'star', s > .85 ? .9 : 1 / Q, s > .85 ? .9 : 1 / Q); } };
/** Short grass standing up from a line of ground. */
const grass = (p: Pen, line: (x: number) => number, keys: string[], tall = 1.8, thick = .5) => { for (let i = 0; i < FW; i++) if (hash(i, 90) < thick) { const x = i / Q, h = hash(i, 91) * tall * (.5 + smooth(x / 6, 4)); p.dot(x, line(x) - h, keys[floor(hash(i, 92) * keys.length)], 1 / Q, h + .5); } };
const pine = (p: Pen, x: number, y: number, h: number, a = 'ground2', b = 'ground4', c = 'ground', snowy = false) => {
  p.dot(x - .4, y - 1, 'bark', .8, 2);
  p.shape(x - h * .4, y - h, x + h * .4, y, (px, py, t, r) => { const k = (py - y + h) / h, tier = (k * h / 2.3) % 1, w = h * (.05 + .2 * k + .13 * tier * (.4 + k)), u = (px - x) / w; if (abs(u) > 1 || (abs(u) > .8 && r < .4)) return null; if (snowy && tier < .34 && r < .3 + .35 * u) return u > .1 ? 'snow' : 'snow2'; return u + (t - .5) * .8 > .35 ? c : tier > .65 ? a : t < .5 ? b : a; });
};

/** The reader and their cat, with their feet on y. */
export function drawWho(p: Pen, x: number, y: number, sits: boolean, walking: boolean, left: boolean, tick: number) {
  const s = left ? -1 : 1, step = walking ? sin(tick * 1.1) : 0; y += 1;
  if (sits) {
    p.dot(x + .4, y - 1.3, 'navy', 5, 1.3); p.dot(x + 4.6, y - 1.6, 'bark', 1, 1.6);
    p.disc(x + 1.5, y - 2.9, 1.5, 1.9, (u, _v, t) => (u < -.3 && t < .7 ? 'leaf3' : 'leaf')); p.dot(x + 2, y - 3.1, 'leaf2', 1.8, .7);
    p.disc(x + 1.9, y - 5.4, 1.15, 1.2, 'skin'); p.disc(x + 1.5, y - 5.9, 1.3, 1, 'bark'); p.dot(x + 3.3, y - 3.7, 'bar', 1.7, 1.1); p.dot(x + 4.1, y - 3.7, 'stone2', 1 / Q, 1.1);
  } else {
    const c = x + 2; for (const n of [-1, 1]) { p.line(c, y - 3, c + n * (walking ? step * 1.3 : .65), y - .3, 'navy', .9); p.dot(c + n * (walking ? step * 1.3 : .65) - .5, y - .5, 'bark', 1.2, .5); }
    p.disc(c, y - 4.5, 1.3, 2, (u, _v, t) => (u * s < -.2 && t < .7 ? 'leaf3' : 'leaf')); p.line(c + .3 * s, y - 5.4, c + (walking ? step * -1.4 : 1.2 * s), y - 3.4, 'leaf2', .6);
    p.disc(c + .2 * s, y - 7.1, 1.1, 1.2, 'skin'); p.disc(c - .2 * s, y - 7.7, 1.3, .95, 'bark'); p.dot(c - 1.1, y - 6.2, 'sun', 2.2, .6);
  }
  const cx = x + (left ? 9 : -5.5), f = -s * (sits ? -1 : -1), gait = walking ? step : 0;
  for (const [a, b] of [[-1.5, 1], [-.9, -1], [1.2, -1], [1.8, 1]]) p.line(cx + a * f, y - 1.5, cx + a * f + gait * b * .6, y - .1, b > 0 ? 'cat' : 'cat2', .5);
  p.disc(cx, y - 2.1, 2.5, 1.1, (u, v, t) => (v > .3 ? 'cat3' : sin(u * 9) > .55 && t < .8 ? 'cat2' : 'cat'));
  p.line(cx - 2.1 * f, y - 2.4, cx - 3.4 * f, y - 4 + .5 * sin(tick / 5), 'cat', .6); p.dot(cx - 3.4 * f - .3, y - 4.4 + .5 * sin(tick / 5), 'cat2', .6, .6);
  p.disc(cx + 2.5 * f, y - 3, 1.25, 1.05, 'cat'); p.line(cx + 1.8 * f, y - 4.4, cx + 1.9 * f, y - 3.4, 'cat2', .5); p.line(cx + 3 * f, y - 4.4, cx + 2.9 * f, y - 3.4, 'cat2', .5); p.dot(cx + 2.8 * f, y - 3.2, 'bark', 1 / Q, 1 / Q);
}

/* 1. Intro */
function intro(): Scene {
  const sun = { x: W * (W < 260 ? .77 : .63), y: 19, r: 13 }, tx = round(W * (W < 260 ? .27 : .36));
  const near = curve((x) => { const u = x - tx; return 45 - 2.4*sin(u/57+1.3) - sin(u/21); }), mid = curve((x) => { const u = x - tx; return 40 - 3.2*sin(u/43+2.4) - 1.5*sin(u/17); }), far = curve((x) => { const u = x - tx; return 34 - 6*sin(u/31+.6) - 3*sin(u/13+2) - (1.4 * smooth(x / 4, 7)); });
  return scene((e) => {
    e.fill((x, y, t, r) => {
      const n = near(x), m = mid(x), f = far(x), dx = x - sun.x, dy = y - sun.y;
      if (y >= n) { const k = (y - n) / (H - n), lit = exp(-((dx / 34) ** 2)); if (bare(x, y, t, n)) return null; if (r < lit * .5) return r < .2 ? 'glow' : 'sun'; return r > .8 - .25 * (1 - k) ? 'ground2' : r > .62 ? 'ground4' : r > .34 ? 'ground' : r > .12 ? 'ground3' : 'ground5'; }
      if (y >= m) return t < .86 - (y - m) * .05 ? (r < .16 + .3 * exp(-((dx / 40) ** 2)) ? 'mid2' : r < .5 ? 'mid' : r > .8 ? 'ground4' : 'ground2') : null;
      if (y >= f) { const warm = .3 + .4 * exp(-((dx / 50) ** 2)); return t < .82 - (y - f) * .035 ? (r < warm ? 'far2' : r > .78 ? 'far3' : 'far') : t < .93 ? 'sky3' : null; }
      const d = hypot(dx, dy);
      if (d < sun.r) { const v = dy / sun.r + (dx / sun.r) * .2 + (t - .5) * .5; return v > .6 ? 'sun2' : 'sun'; }
      const g = 1.05 * g2(dx / 46, dy / 21);
      if (t < g) return d < 15 + t * 3 ? 'glow2' : r < g * .8 ? 'glow' : r < .8 ? 'glow2' : 'glow3';
      return bands(x, y, t, 0) ? (r < .5 ? 'sky' : r > .8 ? 'sky3' : 'sky2') : null;
    });
    if (isNight) stars(e, 26, W / 3, (x, y) => hypot(x - sun.x, y - sun.y) > sun.r + 2);
    for (let i = 0; i < W / 7; i++) { const x = hash(i, 80) * W, y = mid(x) + .5; e.disc(x, y - 1, 1.2 + hash(i, 81), 1.1 + hash(i, 82), (_u, v, t) => (v + (t - .5) < 0 ? 'ground' : 'ground2')); }
    grass(e, near, ['ground', 'ground3', 'ground2', 'ground4'], 2.2, .6);
    for (let i = 0; i < W / 5; i++) { const x = hash(i, 83) * W, y = near(x) + hash(i, 84) * 8; e.dot(x, y, ['leaf2', 'bar', 'glow', 'leaf'][i % 4], .6, .6); }
    const grow = (x0: number, s: number) => {
      const gy = near(x0) + .8, top = gy - 21 * s;
      const sway = (late: number) => (y: number, tick: number): [number, number] => { const up = max(0, gy - y) / (37 * s), t = tick / 14 - x0 / 40 - up * 1.5 - late; return [up * (.4 + .7 * sin(t) + .35 * sin(t * 2.3)), 0]; };
      const blobs = [[-26,1,17,5],[-12,-6,18,7],[6,-9,20,7],[23,-3,17,6],[33,4,13,4],[-2,0,20,5]];
      const extra = [[-33,-1,9,4],[-20,-6,10,5],[-3,-12,13,5],[15,-9,12,5],[29,-1,10,5]];
      const leaves = (p: Pen, front: boolean) => { for (const [bx, by, bw, bh] of [...blobs, ...extra]) p.shape(x0 + (bx - bw * 1.2) * s, top + (by - bh * 1.2) * s, x0 + (bx + bw * 1.2) * s, top + (by + bh * 1.2) * s, (x, y, t) => {
        const u = ((x - x0) / s - bx) / bw, v = ((y - top) / s - by) / bh, clump = smooth(x / (s * 3) + 50, y / (s * 1.7)), e2 = u * u + v * v + (clump - .5) * .9 + ((smooth(x / 1.1, y / .8) - .5) * .5);
        if (e2 > 1 || (front && (clump < .62)) || (!front && e2 > .75 && t < .35)) return null;
        const l = v * .75 - u * .22 + (clump - .5) * -1.5 + (smooth(x / 1.5 + 9, y) - .5) * .9 + (t - .5) * .5; return l < -.95 ? 'leaf4' : l < -.3 ? 'leaf2' : l < .42 ? 'leaf' : l < .95 ? 'leaf3' : 'leaf5'; }); };
      e.layer(sway(0), (p) => {
        const limb = (ax: number, ay: number, bx: number, by: number, w0: number, w1: number) => { const n = Math.ceil(hypot(bx-ax, by-ay) * Q); for (let i = 0; i <= n; i++) { const k = i/n, w = max(1.2 / Q, w0 + (w1-w0)*k), x = ax + (bx-ax)*k + sin(k*3.1)*1.2*s + ((smooth(k * 5, ax) - .5) * w * .6), y = ay + (by-ay)*k; p.dot(x - w/2, y, 'bark', w, 1.5 / Q); if (w > .8) { p.dot(x, y, 'bark2', w * .5, 1.5 / Q); p.dot(x - w * .12, y, 'bark3', w * .3, 1.5 / Q); if (hash(i, 3) < .3) p.dot(x + w * .28, y, 'leaf2', 1 / Q, 1 / Q); } } };
        leaves(p, false);
        limb(x0, gy, x0 + 2*s, top + 6*s, 5*s, 3.6*s);
        limb(x0 + 2*s, top + 8*s, x0 - 15*s, top - s, 2.6*s, .5); limb(x0 + 2*s, top + 7*s, x0 + 20*s, top - s, 2.6*s, .5); limb(x0 + 2*s, top + 7*s, x0 + 4*s, top - 9*s, 2.6*s, .5);
        limb(x0 - 6*s, top + 3.6*s, x0 - 12*s, top - 7*s, 1.2*s, .4); limb(x0 + 10*s, top + 3.4*s, x0 + 14*s, top - 8*s, 1.2*s, .4); limb(x0 - 8*s, top + 2.6*s, x0 - 27*s, top + 1*s, 1*s, .4); limb(x0 + 13*s, top + 2*s, x0 + 32*s, top + 3*s, 1*s, .4);
        for (const [a, b] of [[-9,2],[-5,1],[6,1],[11,2]]) limb(x0, gy - 1, x0 + a*s, gy + b*s, 1.8*s, .4);
      });
      e.layer(sway(.7), (p) => leaves(p, true));
      return top;
    };
    const top = grow(tx, 1);
    if (W > 260) grow(round(W * .03), .5);
    // The petals drift straight across the sun or moon. Their height wanders slowly, so they spread out without jittering.
    const spawn = () => ({ x: tx - 5 + Math.random() * 40, y: top - 12 + Math.random() * 19, v: .28 + Math.random() * .3, life: 150 + Math.random() * W * 2.6, c: Math.random(), wander: 0 });
    const petals = Array.from({ length: round(W * 1.3) }, spawn);
    const step = () => petals.forEach((p, i) => { p.x += p.v + .015; p.wander = p.wander * .96 + (Math.random() - .5) * .028; p.y += p.wander + .003; if (--p.life < 0 || p.x > W || p.y < -4 || p.y > near(max(0, p.x)) + 6) petals[i] = spawn(); });
    for (let n = 0; n < 600; n++) step();
    let seen = 0;
    return { who: { x: tx + 20, y: near(tx + 21) - .4, sits: true }, live: (p, tick) => {
      if (tick !== seen) { seen = tick; step(); }
      if (!isNight) ([[-6,-7,17],[-19,-2,12],[3,2,16]] as const).forEach(([x, y, w], i) => { const X = sun.x + x + 3 * sin(tick / 50 + i * 2); p.dot(X, sun.y + y, 'bar', w, .8); p.dot(X + 2, sun.y + y + .8, 'glow3', w - 5, .5); });
      birds(p, tick, .2);
      for (const q of petals) { const big = q.c < .18, turn = sin(q.x * .7 + q.c * 9) > 0; p.dot(q.x, q.y, q.c < .3 ? 'leaf2' : q.c < .5 ? 'leaf4' : q.c < .85 ? 'leaf' : 'leaf3', big ? (turn ? 1 : 1.6) : .9, big && turn ? 1.2 : .7); }
    } };
  });
}

/* 2. Work */
function port(): Scene {
  const deck = 31, a = W * .36, b = W * .74, quay = W * .24, sunX = W * .55, box = ['leaf', 'mid', 'sun', 'ground', 'teal', 'mid2'];
  const crate = (p: Pen, x: number, y: number, k: string) => { p.dot(x, y, k, 5.7, 2.8); p.dot(x, y, light(k), 5.7, .5); p.dot(x, y + 2.3, dark(k), 5.7, .5); for (let i = .8; i < 5.4; i += 1.2) p.dot(x + i, y + .6, dark(k), 1 / Q, 1.7); };
  return scene((e) => {
    const far = curve((x) => 36 - 4 * smooth(x / 26, 3) - 3 * smooth(x / 9, 8)), far0 = curve((x) => 31 - 7 * smooth(x / 33 + 5, 1) - 2 * smooth(x / 7, 4));
    e.fill((x, y, t, r) => {
      const dx = x - sunX;
      if (x < quay + (y - 45) * .4 && y >= 45) { if (bare(x, y, t, 49)) return null; return y < 46 ? 'stone' : y < 46.7 ? 'stone2' : (floor((y - 46.7) / 2) * 3 + x) % 6 < .5 || (y - 46.7) % 2 < .35 ? 'bark' : r < .45 ? 'navy' : r < .8 ? 'navy2' : 'stone2'; return r < .5 ? 'navy' : r < .8 ? 'navy2' : 'stone2'; }
      if (y >= 43) {
        const k = (y - 43) / (H - 43), wave = smooth(x / 7, y * 1.3 + 40); if (bare(x, y, t, 45)) return null;
        const path = exp(-((dx / (9 + k * 26)) ** 2));
        { const w2 = smooth(x / (3 + k * 7), y * (2.2 - k)); if (w2 > .72 - path * .25) return path > .3 ? (r < .5 ? 'glow2' : 'sun3') : k < .4 ? 'bar' : 'teal3'; if (r < path * .55) return r < .3 ? 'glow' : 'sun'; return wave > .62 ? 'teal2' : wave < .3 ? 'mid' : r < .6 ? 'teal' : 'mid'; }
        if (r < .8 * path) return r < .4 ? 'glow' : 'sun';
        return wave > .68 ? 'teal2' : wave > .56 && k < .5 ? 'bar' : r < .6 ? 'teal' : 'mid';
      }
      if (y >= far(x)) return r < .3 ? 'mid' : r < .62 ? 'teal' : r < .85 ? 'far' : 'navy2';
      if (y >= far0(x)) return t < .9 ? (r < .3 + .5 * exp(-((dx / 40) ** 2)) ? 'far2' : r < .8 ? 'far3' : 'far') : 'sky3';
      const d = hypot(dx, y - 34); if (d < 9) return y < 30 + t * 2 ? 'sun3' : 'sun';
      const g = .95 * g2(dx / 60, (y - 34) / 12);
      if (t < g) return r < .4 ? 'glow' : r < .8 ? 'glow2' : 'glow3';
      if (y > 20 && t < (y - 18) * .03) return r < .5 ? 'sky2' : r > .8 ? 'sky3' : 'sky';
      return bands(x, y, t, 7.3, 52, .06) ? (r < .5 ? 'teal2' : r > .75 ? 'teal3' : 'teal') : null;
    });
    if (isNight) stars(e, 24, W / 5);
    // the bridge
    const s = b - a, cable = (x: number) => { const u = x < a ? (a - x) / (s * .62) : x > b ? (x - b) / (s * .62) : 1 - abs((x - (a + b) / 2) / (s / 2)); return x < a || x > b ? 8 + 22 * min(1, u) ** 1.1 : 8 + 20 * (1 - (1 - u) ** 2); };
    for (let x = 1; x < W; x += 2.5) { const c = cable(x); if (c < deck - 1) e.dot(x, c, floor(x / 2.5) % 2 ? 'leaf2' : 'leaf', 1 / Q, deck - c); }
    for (let i = 0; i < FW; i++) { const x = i / Q; e.dot(x, cable(x) - .3, 'leaf3', 1 / Q, .7); }
    e.dot(0, deck, 'leaf', W, 1); e.dot(0, deck + 1, 'leaf3', W, .8);
    e.dot(0, deck, 'leaf2', W, 1 / Q); for (let x = 0; x < W; x += 3) { e.line(x, deck + 1.6, x + 1.5, deck + 3.4, 'leaf3'); e.line(x + 1.5, deck + 3.4, x + 3, deck + 1.6, 'leaf3'); } e.dot(0, deck + 3.4, 'leaf5', W, .5); for (let x = 6; x < W; x += 14) { e.dot(x, deck - 5, 'bark', 1 / Q, 5); e.dot(x - .4, deck - 5.4, 'lit', 1, .6); }
    for (const x of [a, b]) {
      e.dot(x - 2, 6, 'leaf', 1.9, 41); e.dot(x + 2, 6, 'leaf3', 1.9, 41); e.dot(x - 2, 6, 'leaf2', .5, 41); e.dot(x + 3.5, 6, 'leaf5', .5, 41); e.dot(x - 2.5, 5.2, 'leaf2', 7, .8); e.dot(x + .7, 2.4, 'bark', 1 / Q, 3); e.dot(x + .4, 2, 'lit', .8, .8);
      for (const y of [9, 16, 23, 36]) { e.dot(x - .1, y, 'leaf', 2.2, 1.6); e.dot(x - .1, y + 1.1, 'leaf3', 2.2, .5); }
      e.dot(x - 4, 46, 'navy', 10, 2.6); e.dot(x - 4, 46, 'stone2', 10, .6); e.dot(x - 5, 48.5, 'bar', 12, .4);
    }
    // the quay
    e.dot(0, 36, 'navy2', quay * .28, 9); e.shape(0, 33, quay * .28 + 1, 36, (x, y) => (y > 33.5 + abs((x % 6) - 3) * .7 ? 'bark2' : null)); for (let x = 1.5; x < quay * .28 - 2; x += 4) e.dot(x, 38.5, 'lit', 1.6, 1.4);
    for (let i = round(quay * .32); i < quay - 14; i += 6.4) for (let j = 0; j < 1 + floor(hash(i, 5) * 3.4); j++) crate(e, i, 42.2 - j * 2.9, box[floor(hash(i, j + 7) * 6)]);
    for (const x of W < 260 ? [18] : [round(quay * .42), round(quay * .78)]) {
      const w = .7; e.dot(x, 22, 'navy', w, 23); e.dot(x + 8, 22, 'navy', w, 23); e.dot(x - 7, 22, 'sun2', 30, 1.6); e.dot(x + 4, 14.6, 'navy', w, 8); e.line(x + 4, 14.8, x + 22, 22, 'navy', .5); e.line(x + 4, 14.8, x - 6, 22, 'navy', .5); e.dot(x, 34, 'navy', 9, .8);
      e.dot(x - 7, 22, 'sun3', 30, .4); for (let i = -7; i < 22; i += 2.4) { e.line(x + i, 23.4, x + i + 1.2, 25, 'sun2'); e.line(x + i + 1.2, 25, x + i + 2.4, 23.4, 'sun2'); } e.dot(x - 7, 25, 'sun2', 30, .4); for (const y of [26, 35]) { e.line(x + .4, y, x + 8.4, y + 8, 'navy'); e.line(x + 8.4, y, x + .4, y + 8, 'navy'); } e.dot(x + 11, 23.6, 'bar', 2.4, 1.8); e.dot(x - 1, 44.4, 'bark', 3, .8); e.dot(x + 7, 44.4, 'bark', 3, .8);
      e.dot(x + 15, 24, 'navy', 1 / Q, 6); e.dot(x + 18.5, 24, 'navy', 1 / Q, 6); crate(e, x + 14, 30, 'leaf');
    }
    // the ship
    const sx = round(W * (W < 260 ? .48 : .5));
    e.layer((_, tick) => [0, .5 + .5 * sin(tick / 16)], (p) => {
      p.shape(sx, 45.6, sx + 64, 52, (x, y, t) => { const v = (y - 47) / 5, right = sx + 60 - v * 5 + ((1 - v) ** 3 * 2.5), sheer = 47 - max(0, (x - sx - 52) / 8) * 1.2; if (y < sheer || x < sx + max(0, v) * 4 || x > right) return null; return y < sheer + .8 ? 'bar' : v > .74 ? 'leaf3' : v > .66 ? 'bar' : t < .35 - v * .3 ? 'navy2' : 'navy'; });
      p.dot(sx + 2, 38, 'bar', 8, 9); p.dot(sx + 1, 38, 'stone', 10, .9); for (let i = 0; i < 3; i++) p.dot(sx + 3 + i * 2, 40, 'navy', 1.2, 1); p.dot(sx + 5, 34, 'sun2', 3, 4);
      p.dot(sx + 8.6, 38.9, 'stone', 1.4, 8); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) p.dot(sx + 2.8 + i * 1.6, 42.4 + j * 2, 'navy2', .8, .8); p.dot(sx + 5, 34.8, 'bar', 3, .8); p.dot(sx + 2.2, 34, 'bark', 1 / Q, 4); p.dot(sx + 1.2, 35, 'bark', 2, 1 / Q); for (let x = 11; x < 60; x += 2) p.dot(sx + x, 46, 'bar', 1 / Q, 1); p.dot(sx + 57, 41, 'bark', .5, 5);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2 + (hash(i, 9) > .4 ? 1 : 0); j++) crate(p, sx + 13 + i * 6.6, 44.1 - j * 2.9, box[floor(hash(i + 3, j + 2) * 6)]);
      for (let i = 0; i < 30; i++) p.dot(sx - 4 + hash(i, 6) * 66, 51.6 + hash(i, 7) * 1.4, i % 3 ? 'bar' : 'teal3', 2.4, .4);
    });
    return { who: { x: quay - 6, y: 44 }, live: (p, tick) => {
      for (let i = 0; i < Math.ceil(W / 55); i++) { const right = i % 2, span = W + 30, x = right ? (tick * .5 + i * 55) % span - 15 : span - 15 - ((tick * .38 + i * 55) % span), k = box[i % 6], cab = right ? x + 7.2 : x - 2.2; p.dot(x, deck - 4, k, 7, 3); p.dot(cab, deck - 3, 'bar', 2, 2.2); p.dot(x, deck - 4, light(k), 7, .5); p.dot(x, deck - 1.5, dark(k), 7, .5); p.dot(right ? cab + 1.1 : cab, deck - 2.7, 'mid', .9, .9); for (const w of [.8, 5, right ? 8 : -1.4]) p.disc(x + w + .5, deck - .6, .75, .75, 'bark'); }
      birds(p, tick, .5);
      for (let i = 0; i < (9); i++) { const n = (tick * .25 + i * 2.7) % 24, r = .5 + n * .07; p.disc(sx + 6 - n * .5 + sin(n / 3), 33 - n * .7, r, r * .8, (_u, _v, t) => (t < 1.05 - n * .03 ? (n > 14 ? 'far3' : 'far') : null)); }
      for (let i = 0; i < W / 10; i++) if (sin(tick / 8 + i * 2.1) > .6) { const u = hash(i, 55) - .5; p.dot(sunX + u * 40, 45 + hash(i, 56) * 12, 'glow3', 2.2, .4); }
    } };
  });
}

/* 3. Projects */
function balloons(): Scene {
  return scene((e) => {
    const far = curve((x) => 40 - 5 * smooth(x / 40, 1) - 3 * smooth(x / 14, 6)), far0 = curve((x) => 35 - 6 * smooth(x / 50 + 3, 9) - 2 * smooth(x / 11, 3)), mid = curve((x) => 45 - 3 * sin(x / 38 + 1) - 1.4 * sin(x / 13)), near = curve((x) => 51 - 3 * sin(x / 61 + 3.6) - sin(x / 19));
    e.fill((x, y, t, r) => {
      const n = near(x), m = mid(x), f = far(x);
      if (y >= n) { if (bare(x, y, t, n)) return null; const v = y - n, row = sin((x + v * 2.4) / (3.2 + (v * .12))); if (v < .7) return 'ground4'; return row > .3 ? (r < .6 ? 'mid2' : r > .85 ? 'glow2' : 'sun') : row > .12 ? 'ground2' : r < .5 ? 'ground' : r < .8 ? 'ground3' : 'ground4'; }
      if (y >= m) { const v = y - m, q = (x + v * 1.2) / 19, id = floor(q), at = q - id, field = hash(id, 4); if (v < .8 || (at < .05)) return r < .5 ? 'ground4' : 'ground2'; if (t > .95) return null;
        const furrow = sin((at * 19 + v * (hash(id, 6) - .5) * 5) * 2.3) > .45; return field < .3 ? (furrow ? 'mid2' : r < .7 ? 'glow' : 'glow2') : field < .6 ? (furrow ? 'ground' : r < .7 ? 'ground3' : 'ground5') : field < .8 ? (furrow ? 'leaf2' : r < .6 ? 'far2' : 'pink') : furrow ? 'ground4' : r < .7 ? 'ground' : 'ground3'; }
      if (y >= f) return t < .97 ? (r < .5 ? 'far' : r < .8 ? 'teal2' : 'teal') : null;
      if (y >= far0(x)) return t < .85 ? (r < .5 ? 'far3' : r < .8 ? 'pink' : 'teal3') : 'glow3';
      if (y > 24 && t < (y - 22) * .05) return r < .6 ? 'glow2' : r > .8 ? 'glow3' : 'sky2';
      return bands(x, y, t, 3.1, 58, .02) ? (r < .5 ? 'sky2' : r > .72 ? 'sky3' : 'glow2') : null;
    });
    if (isNight) stars(e, 30, W / 5);
    const tree = (x: number, y: number, k: string, s = 1) => { e.dot(x - .3, y - 1.5, 'bark', .6, 2); e.disc(x, y - 2.8 * s, 1.7 * s, 1.9 * s, (u, v, t) => { const l = v - u * .6 + (t - .5); return l < -.5 ? light(k) : l > .5 ? dark(k) : k; }); };
    for (let i = 0; i < W / 6; i++) { const x = hash(i, 21) * W; tree(x, mid(x) + 1, ['leaf', 'sun', 'ground', 'leaf2'][floor(hash(i, 22) * 4)], .8 + hash(i, 23) * .5); }
    grass(e, near, ['ground', 'ground3', 'mid2'], 1.4, .35);
    // a farmhouse
    const hx = round(W * .8), hy = near(hx + 6) + 1; e.dot(hx, hy - 7, 'bar', 13, 7); e.shape(hx - 1, hy - 11.5, hx + 14, hy - 6.6, (x, y, t) => { const v = (y - hy + 11.5) / 4.9; return abs(x - hx - 6.5) < 3.4 + v * 4.1 ? ((y * 1.5) % 1 < .3 ? 'leaf3' : t < .15 ? 'leaf2' : 'leaf') : null; });
    for (const w of [2, 9]) { e.dot(hx + w, hy - 5, isNight ? 'lit' : 'mid', 2, 2); e.dot(hx + w + .9, hy - 5, 'bar', 1 / Q, 2); e.dot(hx + w - .3, hy - 3, 'stone2', 2.6, .4); } e.dot(hx + 5.5, hy - 4, 'bark2', 2, 4);
    e.dot(hx, hy - 6.6, 'stone', 13, .6); e.dot(hx + 9.6, hy - 13, 'stone2', 1.6, 3.4); e.dot(hx + 13, hy - 5, 'stone', 1, 5); for (const [x, s] of [[-7, .9], [19, 1], [24, .8]]) { const X = hx + x, Y = near(X) + 1.6; e.disc(X, Y - 1, 2 * s, 1.4 * s, (u, v, t) => (v - u * .5 + t * .4 > .4 ? 'mid2' : 'glow')); } for (let i = 0; i < 6; i++) { const X = hx - 40 + i * 4 + hash(i, 5) * 2, Y = near(X) + 2 + hash(i, 6) * 3; e.disc(X, Y, 1.1, .8, 'bar'); e.dot(X + .8, Y - .7, 'bark', .7, .7); e.dot(X - .5, Y + .6, 'bark', 1 / Q, .8); e.dot(X + .4, Y + .6, 'bark', 1 / Q, .8); } for (let x = hx + 28; x < hx + 60; x += 3) e.dot(x, near(x) - 1, 'stone2', .5, 2.2);
    const stripes = [['leaf','bar'],['mid','glow'],['sun','leaf'],['ground','bar'],['leaf2','leaf3'],['teal','bar'],['mid2','navy'],['sun','bar']];
    ([[.1,20,7],[.24,10,5],[.37,22,9],[.51,9,6],[.6,25,5],[.69,13,10],[.84,20,6],[.94,9,5]] as const).forEach(([fx, cy, size], n) => {
      const R = W < 260 ? max(3, size * .7) : size, cx = W * fx, [c1, c2] = stripes[n], end = cy + R * 1.35;
      e.layer((_, tick) => [1.3 * sin(tick / 41 + n * 2), 1.6 * sin(tick / 23 + n)], (p) => {
        p.shape(cx - R - 1, cy - R, cx + R + 1, end, (x, y, t) => { const v = y - cy, w = v < R * .3 ? sqrt(max(0, R * R - v * v)) : R * .954 * (1 - ((v - R * .3) / (R * 1.05)) ** 1.15 * .84), u = (x - cx) / w; if (abs(u) > 1) return null; const gore = (Math.asin(u) / PI + .5) * (R > 5 ? 9 : 7), k = floor(gore) % 2 ? c1 : c2;
           if (abs(v / R - .02) < .075 && R > 5) return u > .45 ? dark(c1) : c1; const l = u * .8 + v / R * .35 + (t - .5) * .55; return l > .5 ? dark(k) : l < -.62 ? light(k) : k; });
        const bw = R * .16 + .5; p.dot(cx - R * .17, end - .3, dark(c1), R * .34, .6); for (const s of [-1, 1]) p.line(cx + s * R * .16, end, cx + s * bw * .8, end + 2.4, 'bark'); p.dot(cx - bw, end + 2.4, 'stone2', bw * 2, 1.9); p.dot(cx - bw, end + 2.4, 'stone', bw * 2, .5); if (R > 5) p.dot(cx - .3, end + .4, 'lit', .6, 1);
      });
    });
    const wx = round(W * .45); return { who: { x: wx, y: near(wx) - .4 }, live: (p, tick) => { birds(p, tick, .75); for (let i = 0; i < 6; i++) { const n = (tick * .16 + i * 3) % 18; p.disc(hx + 10.4 + n * .4, hy - 13 - n * .6, .4 + n * .06, .4 + n * .05, 'far3'); } } };
  });
}

/* 4. Research */
function observatory(): Scene {
  return scene((e) => {
    const hx = round(W * .7), hill = curve((x) => 47 - 11 * exp(-(((x - hx) / 48) ** 2)) - 2 * sin(x / 27)), far = curve((x) => 43 - 6 * smooth(x / 30, 2) - 2 * smooth(x / 8, 5)), far0 = curve((x) => 38 - 8 * smooth(x / 44 + 2, 6) - 2 * smooth(x / 9, 1)), moon = { x: W * .12, y: 13 };
    e.fill((x, y, t, r) => {
      const h = hill(x);
      if (y >= h) { if (bare(x, y, t, h)) return null; const glow = g2((x - hx) / 9, (y - h) / 5); return t < glow * .8 ? 'mid2' : y < h + .6 ? 'ground' : r < .45 ? 'navy' : r < .7 ? 'ground4' : r < .9 ? 'mid' : 'ground'; return r < .5 ? 'navy' : r < .75 ? 'mid' : r < .93 ? 'ground' : 'ground3'; }
      if (y >= far(x)) return r < .45 ? 'navy2' : r < .8 ? 'mid' : 'navy';
      if (y >= far0(x)) return r < .55 ? 'teal' : r < .8 ? 'mid' : 'plum';
      const mx = x - moon.x, my = y - moon.y;
      if (hypot(mx, my) < 8 && hypot(mx - 4, my + 2) > 7) return hypot(mx + 5.4, my - 2) < 1 || hypot(mx + 1.5, my - 6) < .8 ? (isNight ? 'sun2' : 'glow') : isNight ? (t < .4 ? 'sun3' : 'sun') : mx * .4 + my * .3 + t * 2 > 1.5 ? 'glow' : r < .3 ? 'glow3' : 'glow2';
      const halo = g2(mx / 15, my / 11); if (t < halo * .9 && t > .1) return halo > .55 ? 'teal' : 'mid'; if (t < .5 * halo) return 'mid';
      { const c = 16 + (x - W * .4) * -.09, wide = 7, band = exp(-(((y - c) / wide) ** 2)), cloud = smooth(x / 11 + 4, y / 3.4) * .6 + smooth(x / 4, y / 1.6) * .4, v = band * cloud; if (y > 24 && t < (y - 21) * .05) return r < .6 ? 'teal' : y > 32 ? 'teal2' : 'mid'; if (v + (t - .5) * .24 > .6) return 'teal2'; if (v + (t - .5) * .3 > .46) return r < .3 ? 'plum' : 'teal'; if (v + (t - .5) * .35 > .3) return 'mid'; return r < .62 + y * .004 ? 'navy' : 'navy2'; }
      const milk = smooth(x / 30 + 9, (y + x * .12) / 7); return t < .97 - y * .006 ? (y > 25 && t < (y - 22) * .035 ? 'teal' : milk > .6 && r < .5 ? 'mid' : r < .72 ? 'navy' : 'navy2') : y > 30 ? 'teal2' : 'navy2';
    });
    stars(e, 31, W / 1.4, (x, y) => hypot(x - moon.x, y - moon.y) > 9);
    // the constellation
    const cx = W * .4, cw = min(62, W * .17), bell = (u: number) => 29 - 22 * exp(-u * u * 3.4);
    for (let i = -5; i < 5; i++) e.line(cx + i / 5 * cw, bell(i / 5), cx + (i + 1) / 5 * cw, bell((i + 1) / 5), 'far');
    for (let i = -5; i <= 5; i++) { const x = cx + (i / 5) * cw, y = bell(i / 5); e.disc(x, y, 1.6, 1.6, (u, v, t) => (abs(u) + abs(v) < .5 ? 'star' : t < .3 ? 'teal3' : null)); e.line(x - 1.5, y, x + 1.5, y, 'star', .4); e.line(x, y - 1.5, x, y + 1.5, 'star', .4); }
    for (let y = 4; y < 31; y += 1.8) e.dot(cx + cw * .3, y, 'sun', .6, .9);
    for (let i = 0; i < W / 7; i++) { const x = hash(i, 31) * W; if (abs(x - hx) > 17 && abs(x - hx + 28) > 9) pine(e, x, hill(x) + 1, 5 + hash(i, 32) * 7, 'bark', 'navy', 'ground4'); }
    grass(e, hill, ['navy', 'ground4', 'ground'], 1.6, .4);
    // the observatory
    const by = hill(hx) + 1; e.dot(hx - 9, by - 8, 'bar', 19, 9); e.dot(hx + 4, by - 8, 'stone', 6, 9);
    e.shape(hx - 9, by - 8, hx + 10, by + 1, (x, y, t) => { const u = (x - hx) / 9.5; return u + (t - .5) * .4 > .62 ? 'stone2' : u + (t - .5) * .4 > .25 ? 'stone' : (y - by + 8) % 2.2 < .3 ? 'stone3' : null; }); for (const x of [-6.6, 6]) { e.dot(hx + x, by - 5.6, 'bark', 2.2, 2.6); e.dot(hx + x + .3, by - 5.3, 'lit', 1.6, 2); }
    e.dot(hx - 2, by - 4.6, 'bark', 4, 5.6); e.dot(hx - 1.6, by - 4.2, 'lit', 3.2, 5.2); e.dot(hx - 1.6, by - 4.2, 'glow3', 1.4, 5.2);
    e.disc(hx, by - 8.5, 10.6, 10.6, (u, v, t) => { if (v > 0) return null; if (u > -.42 + v * .3 && u < -.12 + v * .3 && v < -.12) return 'bark'; { const rib = abs(sin(Math.asin(max(-1, min(1, u / sqrt(1 - v * v + .001)))) * 6)) < .12; const l = u * .75 + v * .35 + (t - .5) * .4; return l > .32 ? (rib ? 'navy2' : 'far') : l > .02 ? (rib ? 'far' : 'stone') : rib ? 'stone' : l < -.6 ? 'star' : 'bar'; } return u > .4 ? 'far' : u > 0 && t < .4 ? 'stone' : 'bar'; });
    e.dot(hx - 11, by - 9, 'mid', 22.5, 1); e.dot(hx - 11, by - 9, 'teal2', 14, .4);
    const tel = (w: number, k: string, a0: number, a1: number) => e.line(hx - 2 - 10 * a0, by - 11 - 9.4 * a0, hx - 2 - 10 * a1, by - 11 - 9.4 * a1, k, w); tel(2.6, 'bark', 0, .85); tel(3.2, 'sun', .85, 1.02); tel(.6, 'navy2', .1, .8); tel(3, 'mid2', .45, .52);
    const wx = hx - 34, tx = wx + 7, ty = hill(tx) + .4; for (const d of [-1.8, 0, 1.8]) e.line(tx, ty - 4.4, tx + d, ty, 'bark', .5); e.line(tx - 2.6, ty - 3.6, tx + 2.8, ty - 6.6, 'sun2', 1.4); e.line(tx - 2.4, ty - 4, tx + 2.6, ty - 6.8, 'sun3', .4); e.line(tx + 2.2, ty - 6.3, tx + 3.2, ty - 6.8, 'bar', 1.6);
    return { who: { x: wx, y: hill(wx + 2) - .4 }, live: (p, tick) => {
      for (let i = 0; i < W / 12; i++) { const s = sin(tick / 9 + i * 2.4); if (s > .7) { const x = hash(i, 1) * W, y = hash(i, 2) * 28, r = s > .88 ? 1.7 : 1; p.line(x - r, y, x + r, y, 'star', .4); p.line(x, y - r, x, y + r, 'star', .4); } }
      const n = tick % 170; if (n < 18) for (let i = 0; i < 22; i++) p.dot(W * .5 + n * 5 - i * .9, 3 + n * 1.1 - i * .2, i < 5 ? 'star' : i < 12 ? 'teal2' : 'far', 1, max(1 / Q, .8 - i * .03));
    } };
  });
}

/* 5. Education */
function city(): Scene {
  return scene((e) => {
    const water = 45, at = (f: number) => round(W * f);
    e.fill((x, y, t, r) => {
      if (y >= water) { if (bare(x, y, t, water)) return null; const k = (y - water) / 21, w = smooth(x / (4 + k * 8), y * (1.8 - k * .6)); return w > .7 ? 'glow2' : w > .6 ? 'sky2' : w > .52 ? 'far2' : r < .45 ? 'mid' : r < .7 ? 'plum' : 'navy2'; return w > .66 ? 'glow' : w > .55 ? 'sky2' : r < .5 ? 'mid' : r < .75 ? 'far2' : 'navy2'; }
      const g = (y - 8) * .024 + (smooth(x / 34, y / 4) - .5) * .5;
      if (t < g) return r < .25 ? 'glow' : r < .45 ? 'glow2' : r < .75 ? 'sky' : 'sky2';
      if (t < g + .3 && y > 14) return 'sky3';
      return bands(x, y, t, 5.7, 60, .05) ? (r < .5 ? 'far2' : r > .75 ? 'pink' : 'far') : null;
    });
    if (isNight) stars(e, 22, W / 5);
    for (let x = 0; x < W;) { const w = 4 + hash(x, 141) * 7, h = 10 + hash(x, 142) * 13; e.shape(x, water - h, x + w, water, (_x, _y, t) => (t < .72 ? 'far3' : null)); x += floor(w) + 1; }
    for (let x = 0; x < W;) { const w = 5 + floor(hash(x, 41) * 9), h = 6 + floor(hash(x, 42) * 13), x0 = x, roof = hash(x, 43); e.shape(x, water - h - 2, x + w, water, (px, py, _t, r) => { if (py < water - h && !(roof < .35 && py > water - h - 2 + abs(px - x0 - w / 2) * 4 / w)) return null; return (px - x0) % 1.6 < .55 && (py - water + h) % 2 > 1.2 && py > water - h + 1 ? (hash(floor(px / 1.6), floor(py / 2)) < .2 ? 'glow2' : 'far3') : px > x0 + w - 1 ? 'navy2' : r < .8 ? 'far' : 'plum'; }); if (roof > .8) e.dot(x + w / 2, water - h - 4, 'far', .4, 4); x += w + 1; }
    const block = (x: number, w: number, h: number, k: string, dk: string) => { e.dot(x, water - h, k, w, h); e.dot(x + w * .76, water - h, dk, w * .24, h); e.dot(x - .4, water - h, light(k), w + .8, .7); e.dot(x + w * .2, water - h - 2.4, 'bark2', 1.4, 2.4); e.dot(x + w * .6, water - h - 1.6, 'navy', 2.2, 1.6); for (let j = 2; j < h - 2; j += 2.2) for (let i = 1; i < w - 1; i += 1.7) { const on = hash(x + i * 3, j * 5) < .5; e.dot(x + i, water - h + j, on ? 'lit' : 'bark', .9, 1.2); } };
    for (let x = 2; x < W; x += 17) if (hash(x, 44) < .8) block(x + floor(hash(x, 45) * 6), 8 + floor(hash(x, 46) * 5), 6 + floor(hash(x, 47) * 7), hash(x, 48) < .5 ? 'leaf3' : 'navy2', 'navy');
    const spire = (x: number, y: number, w: number, h: number, k = 'navy') => e.shape(x - w, y - h, x + w, y, (px, py, t) => { const v = (py - y + h) / h; return abs(px - x) < w * v ? (px < x && t < .6 ? 'navy2' : k) : null; });
    // Manchester's town hall
    const m = at(.16); block(m - 15, 30, 13, 'stone2', 'navy2'); e.dot(m - 15, 32, 'stone', 30, .7); e.shape(m - 15, 29.6, m + 15, 32, (x, y) => (y > 29.8 + abs(((x - m + 15) % 5) - 2.5) * .9 ? 'navy' : null)); for (let i = -14; i < 14; i += 2.5) { e.dot(m + i, 36, 'bark', 1.2, 3); e.dot(m + i, 41, 'lit', 1.2, 2.5); }
    e.dot(m - 4, 14, 'stone', 8, 31); e.dot(m + 2, 14, 'stone2', 2, 31); spire(m, 14, 4.4, 10); e.dot(m - 4, 14, 'stone3', .6, 31); for (const y of [13.6, 22, 28, 34]) e.dot(m - 4.6, y, 'stone3', 9.2, .7); for (const s of [-4, 4]) spire(m + s, 14.4, .9, 4.5); e.dot(m - .2, 1.6, 'sun', .4, 2.6); for (const y of [23.6, 29.6, 35.6]) for (const x of [-2.4, .4]) { e.dot(m + x, y, 'navy', 1.1, 3.4); e.dot(m + x + .3, y - .5, 'navy', .5, .6); } e.disc(m - .3, 18.2, 2.5, 2.5, 'stone2'); e.disc(m - .3, 18.2, 2, 2, 'lit'); e.line(m - .3, 18.2, m - .3, 16.7, 'bark'); e.line(m - .3, 18.2, m + .7, 18.6, 'bark');
    for (const s of [-14, -8, 8, 14]) spire(m + s, 32, 1.6, 5);
    // UCL
    const u = at(.47); e.dot(u - 24, 34, 'stone', 48, 11); e.dot(u - 24.5, 33.4, 'bar', 49, 1); for (let x = -22; x < 23; x += 2.8) if (abs(x + .8) > 13.4) { e.dot(u + x, 36.6, 'navy2', 1.5, 3.2); e.dot(u + x - .2, 36, 'stone3', 1.9, .5); e.dot(u + x, 41, hash(x, 2) < .5 ? 'lit' : 'navy2', 1.5, 2.6); } e.dot(u - 24, 40, 'stone2', 48, .5);
    e.shape(u - 14, 27.5, u + 14, 33, (x, y, t) => (abs(x - u) < (y - 27.4) * 2.5 ? (y > 29.3 && abs(x - u) < (y - 28.9) * 2.1 && y < 32.2 ? (t < .3 ? 'stone2' : 'stone') : 'bar') : null)); e.dot(u - 13, 33, 'navy2', 26, 12);
    for (let i = 0; i < (10); i++) { const x = u - 12.6 + i * 2.65; e.dot(x, 33, 'bar', 1.4, 10); e.dot(x + 1, 33.6, 'stone', .5, 9.4); e.dot(x - .3, 33, 'star', 2, .6); } e.dot(u - 13, 43, 'stone3', 26, 2); e.dot(u - 14.5, 44, 'stone', 29, 1); e.dot(u - 13, 43.6, 'stone2', 26, 1 / Q);
    e.disc(u + .4, 25.5, 8.6, 8.8, (a, v, t) => { if (v > 0) return null; const rib = abs(sin(Math.asin(max(-1, min(1, a / sqrt(1.001 - v * v)))) * 5)) < .13, l = a * .8 + v * .3 + (t - .5) * .4; return l > .4 ? (rib ? 'navy2' : 'mid') : l > .02 ? (rib ? 'mid' : 'teal') : rib ? 'teal' : l < -.65 ? 'teal3' : 'teal2'; }); e.dot(u - 7.5, 25.5, 'stone', 16, 3); e.dot(u - 8, 25.3, 'bar', 17, .6); for (let x = -6.5; x < 7.4; x += 2) e.dot(u + x, 26.4, 'navy2', .8, 1.6); e.dot(u - 1, 14, 'stone', 2.8, 3); e.disc(u + .4, 14, 1.5, 1.6, 'teal'); e.dot(u + .2, 10.4, 'sun', .5, 2.6);
    // London
    const c = at(.8); e.shape(c - 15, 3, c + 15, water, (x, y, t) => { const v = y - 4, w = v * .33, a = (x - c) / w; if (v < 0 || abs(a) > 1) return null; const face = a < -.45 ? 0 : a < .25 ? 1 : 2, floorLine = v % 1.5 < .4; if (v < 6 && floor(a * 3) % 2) return null; if (hash(floor(x / 1.2), floor(v / 1.5)) < .06 && v > 9) return 'lit'; return face === 0 ? (floorLine ? 'teal2' : 'teal3') : face === 1 ? (floorLine || t < .15 ? 'teal' : 'teal2') : floorLine ? 'navy2' : 'mid'; });
    const g = at(.9); e.shape(g - 7, 17, g + 7, water, (x, y, t) => { const v = y - 17.5, w = 6.6 * sin(min(1, (v + .8) / 17) * 1.57) * (v > 20 ? 1 - (v - 20) * .012 : 1), a = (x - g) / w; if (v < 0 || abs(a) > 1) return null; const s = Math.asin(a) * 6; const l1 = (s + v * 1.1 + 60) % 5, l2 = (s - v * 1.1 + 90) % 5; return l1 < 1.5 ? (a > .4 ? 'bark' : 'navy') : l2 < .5 ? 'bar' : a + (t - .5) * .4 > .45 ? 'navy2' : a < -.55 ? 'teal2' : a > .1 ? 'mid' : 'teal'; });
    // the bridge
    const s = at(.6), n = min(74, round(W * .2)); e.shape(s, 41, s + n, 48.5, (x, y, t) => { const q = ((x - s) / n * 4) % 1 - .5, arch = y > 43 && ((q / .39) ** 2 + ((48.5 - y) / 5.4) ** 2) < 1; if (arch) return y > 46 && t < .4 ? 'mid' : 'navy'; if (y < 41.8) return 'bar'; { const rim = y > 42.6 && ((q / .43) ** 2 + ((48.5 - y) / 6.1) ** 2) < 1; if (rim) return 'stone3'; const row = floor((y - 41.8) / 1.3); return (y - 41.8) % 1.3 < .25 || (x + row * 1.4) % 2.8 < .25 ? 'stone2' : 'stone'; } return 'stone'; });
    e.dot(s, 40, 'stone', n, .4); for (let x = s; x < s + n; x += 1.2) e.dot(x, 40, 'stone', .4, 1.2); for (let i = 0; i <= 4; i++) { const x = s + n * i / 4; e.dot(x - .2, 36.6, 'bark', .5, 4); e.disc(x, 36.4, .9, .9, 'lit'); }
    e.mirror(48.6, 11, .5);
    // the embankment
    const o = at(.31); e.shape(o - 24, 48, o + 24, 54, (x, y, t) => (t < 1.3 - abs(x - o) / 26 - (y - 48) * .1 ? (y < 48.8 ? 'stone' : (y - 48.8) % 1.6 < .3 || (x + floor((y - 48.8) / 1.6) * 1.5) % 3 < .3 ? 'bark' : 'stone2') : null));
    for (const x of [o - 16, o + 14]) { e.disc(x + .3, 38, 4.5, 4, (a, v, t) => (t < .55 * (1 - hypot(a, v)) ? 'glow3' : null)); e.dot(x, 39, 'bark', .7, 9); e.dot(x - .6, 37, 'lit', 1.9, 2); e.dot(x - .9, 36.5, 'bark', 2.5, .5); e.dot(x - .5, 46.6, 'bark', 1.7, 1.4); }
    { const tr = (x: number) => { e.dot(x - .4, 43, 'bark', .8, 5); e.disc(x, 41, 3.4, 3, (a, v, t, r) => (hypot(a, v) + (r - .5) * .7 > 1 ? null : v - a * .5 + (t - .5) > .3 ? 'ground2' : t < .3 ? 'ground3' : 'ground')); }; tr(o + 21); tr(o - 22); e.dot(o + 6, 46, 'bark2', 5, .6); e.dot(o + 6, 44.6, 'bark2', 5, .5); e.dot(o + 6.4, 46, 'bark', .4, 2); e.dot(o + 10.2, 46, 'bark', .4, 2); }
    e.layer((_, tick) => [5 * sin(tick / 60), .3 * sin(tick / 9)], (p) => { const x = at(W < 260 ? .82 : .66); p.shape(x, 54, x + 14, 56.4, (px, py) => { const v = (py - 54) / 2.4; return abs(px - x - 7) < 7 - v * v * 2.4 ? (v < .35 ? 'leaf' : 'leaf3') : null; }); for (const [i, k] of [[4, 'bar'], [8, 'mid']] as const) { p.dot(x + i, 51.6, k, 2, 2.6); p.disc(x + i + 1, 50.7, 1, 1, 'skin'); p.dot(x + i, 49.8, 'bark', 2, .7); } p.line(x + 5, 52.6, x + 1, 56.6, 'stone2', .4); p.line(x + 9, 52.6, x + 14, 56.6, 'stone2', .4); });
    return { who: { x: o, y: 47 }, live: (p, tick) => {
      const x = (tick * .45 + W * .3) % (W + 90) - 20, y = 9 - x / W * 4; for (let i = 0; i < 44; i += 1 / Q) if (hash(floor((x - i) * Q), 3) > i / 50) p.dot(x - 4 - i, y + i * 4 / W + .2, 'bar', 1 / Q, .4 + i * .01); p.line(x - 3.5, y + .3, x + 4, y - .1, 'bird', 1); p.line(x + .8, y, x - 1.6, y - 2, 'bird', .6); p.line(x + .8, y + .3, x - 1.8, y + 2.4, 'bird', .7); p.line(x - 3.2, y, x - 4.2, y - 1.8, 'leaf', .7); p.dot(x - 2.4, y - .1, 'bar', 5, 1 / Q);
      for (let i = 0; i < W / 9; i++) if (sin(tick / 11 + i * 1.7) > .5) p.dot(hash(i, 51) * W, 47 + hash(i, 52) * 11, i % 3 ? 'glow2' : 'bar', 2.4, .4);
      birds(p, tick, .6, 4);
    } };
  });
}

/* 6. Skills */
function mountains(): Scene {
  return scene((e) => {
    const range = (n: number, seed: number, low: number, tall: number, slope: number) => { const peaks = Array.from({ length: n }, (_, i) => ({ x: (i + .2 + hash(i, seed) * .6) / n * (W + 40) - 20, y: low - tall * (.45 + .55 * hash(i, seed + 1)) })); const rough = (x: number) => (smooth(x / 5, seed) - .5) * 4 + (smooth(x / 1.8, seed + 3) - .5) * 1.6; const owner = (x: number) => peaks.reduce((a, b) => (b.y + abs(x - b.x) * slope < a.y + abs(x - a.x) * slope ? b : a)); return { top: curve((x) => { const p = owner(x); return p.y + abs(x - p.x) * slope + rough(x) * min(1, .3 + abs(x - p.x) / 9); }), side: (x: number, y: number) => { const p = owner(x); return x - p.x - (smooth(y / 3.2, p.x) - .5) * 9 - (y - p.y) * .12 + (smooth(x / 3, y / 4) - .5) * 7; } }; };
    const back = range(max(3, round(W / 62)), 61, 40, 33, .62), front = range(max(4, round(W / 44)), 67, 47, 19, .55), snow = curve((x) => 48 - 2 * sin(x / 45) - sin(x / 15));
    const rock = (x: number, y: number, t: number, r: number, m: typeof back, cap: number, ks: string[]) => { const deep = y - m.top(x), side = m.side(x, y), gully = smooth(x / 2.6 + y * .16, y / 6), line = cap * (.6 + .9 * smooth(x / 4, 5)) + (gully - .5) * cap * 1.5; const [lit, shade, mid] = ks; if (side < 0) return deep < line ? (t < .12 ? 'snow2' : 'snow') : gully > .66 && deep < line * 2.2 ? 'snow' : r < .7 ? lit : mid; return deep < line ? (t < .75 ? 'snow2' : 'teal2') : gully > .7 && deep < line * 2 ? 'snow2' : r < .75 ? shade : mid; };
    e.fill((x, y, t, r) => {
      const n = snow(x);
      if (y >= n) { if (bare(x, y, t * 1.5, n)) return null; return y < n + .7 ? 'snow' : r < .4 ? 'snow2' : r < .8 ? 'snow' : 'teal2'; }
      if (y >= front.top(x)) return rock(x, y, t, r, front, 4, ['mid', 'navy', 'navy2']);
      if (y >= back.top(x)) return rock(x, y, t, r, back, 8, ['far', 'mid', 'teal']);
      const veil = sin(x / 26 + sin(x / 11) * .8) * 5 + 12, a = exp(-(((y - veil) / (y < veil ? 9 : 4)) ** 2)) * (.45 + .55 * smooth(x / 2.2, 4));
      if (t < a) return y > veil + 1 ? (r < .6 ? 'ground3' : 'ground5') : y > veil - 4 ? (r < .5 ? 'ground5' : 'teal2') : r < .6 ? 'teal2' : 'pink';
      return bands(x, y, t, 2.2, 60, .12) ? (r < .5 ? 'teal2' : r < .8 ? 'teal3' : 'teal') : null;
    });
    if (isNight) stars(e, 20, W / 3, (x, y) => y < back.top(x) - 1);
    const cx = round(W * .38), cy = snow(cx + 10) + 1;
    for (let i = 0; i < W / 4; i++) { const x = hash(i, 61) * W, h = 6 + hash(i, 62) * 10, y = snow(x) + .8 + hash(i, 63) * 2; if (x > cx - 8 && x < cx + 46) continue; pine(e, x, y, h, 'navy', 'ground2', 'ground4', true); }
    for (const [x, h] of [[-13, 15], [-19, 10], [25, 9]]) pine(e, cx + x, snow(cx + x) + 1, h, 'navy', 'ground2', 'ground4', true);
    // the cabin
    e.shape(cx, cy - 9, cx + 20, cy, (_x, y, t) => { const v = (y - cy + 9) % 1.8; return v < .35 ? 'leaf3' : v < .8 ? 'leaf' : t < .1 ? 'bark3' : 'bark2'; }); for (let y = 0; y < 9; y += 1.8) for (const x of [-.6, 19.4]) e.disc(cx + x + .6, cy - 9 + y + 1, .9, .8, 'sun2'); e.dot(cx, cy - .7, 'stone2', 20, .7);
    e.dot(cx + 14, cy - 19, 'stone2', 3, 7); for (let y = 0; y < 6; y += 1.2) e.dot(cx + 14 + (y % 2.4 ? .3 : 1.4), cy - 18.6 + y, 'stone', 1.2, .7); e.dot(cx + 13.6, cy - 19.6, 'snow', 3.8, .9);
    e.shape(cx - 3, cy - 16.4, cx + 23, cy - 9, (x, y, t) => { const v = (y - cy + 16.4) / 7.4, w = 3 + v * 10; if (abs(x - cx - 10) > w) return null; return v > .86 ? 'bark' : v > .74 ? (sin(x * 2.3) > 0 ? 'snow2' : 'bark') : x > cx + 10 + t * 5 ? 'snow2' : 'snow'; }); for (let i = 0; i < 9; i++) e.dot(cx - 1.6 + i * 2.7, cy - 9, 'snow', 1 / Q, .6 + hash(i, 4) * 1.3);
    e.dot(cx + 3, cy - 7, 'lit', 4, 4); e.dot(cx + 4.8, cy - 7, 'bark', .5, 4); e.dot(cx + 3, cy - 5.2, 'bark', 4, .5); e.dot(cx + 12, cy - 7, 'lit', 4, 7); e.dot(cx + 2.6, cy - 7.4, 'bark', 4.8, .5); e.dot(cx + 2.4, cy - 3, 'snow', 5.2, .7); e.dot(cx + 12, cy - 7, 'sun', .7, 7); e.dot(cx + 15.3, cy - 7, 'sun', .7, 7); e.dot(cx + 11.6, cy - 7.5, 'bark', 4.8, .5); e.disc(cx + 9.4, cy - 5.5, .8, .8, 'ground'); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) e.disc(cx - 5 + i * .9 + (j % 2) * .4, cy - .6 - j * .9, .5, .5, i % 2 ? 'sun2' : 'stone2');
    e.shape(cx - 4, cy, cx + 32, cy + 9, (x, y, t) => { const v = (y - cy) / 9, pool = max(g2((x - cx - 14 - v * 3) / (4 + v * 5), v), .7 * g2((x - cx - 5 - v) / (3 + v * 4), v)); return t < pool * .9 ? (isNight ? (t < pool * .35 ? 'lit' : 'mid2') : t < pool * .35 ? 'glow2' : 'glow3') : null; });
    for (let i = 0; i < 14; i++) e.dot(cx + 15 + i * 1.5, cy + 2 + sin(i / 2) * .6 + (i % 2) * .6, 'teal2', .8, .4);
    return { who: { x: cx + 30, y: cy }, live: (p, tick) => {
      for (let i = 0; i < (12); i++) { const n = (tick * .22 + i * 2.35) % 28, r = .6 + n * .07; p.disc(cx + 15.5 + n * .5 + sin(n / 3) * 1.4, cy - 20 - n * .8, r, r * .8, (_u, _v, t) => (t < 1 - n * .028 ? (n < 12 ? 'far' : 'far3') : null)); }
      for (let i = 0; i < W / 2.2; i++) { const s = i % 5 === 0 ? 1.1 : .7; p.dot((hash(i, 71) * W + tick * .1 + 3 * sin(tick / 20 + i)) % W, (hash(i, 72) * H + tick * (.12 + hash(i, 73) * .14)) % 58, i % 3 ? ('star') : 'teal2', s, s); }
      if (tick % 7 < 3) p.dot(cx + 3.6, cy - 6.4, 'sun3', 1, 1);
    } };
  });
}

/** Sets the size, level and time of day. Each scene is painted the first time it is needed. */
/** Prepares every scene for this width. Each is painted when it is first needed. */
export function paintAll(width: number, scale: number, night: boolean): Scene[] {
  setUp(width, scale, night);
  const list: Scene[] = [];
  [intro, port, balloons, observatory, city, mountains].forEach((f, i) => { let s: Scene | undefined; Object.defineProperty(list, i, { get: () => (s ??= f()), enumerable: true }); });
  return list;
}
