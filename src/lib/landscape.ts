/** The pixel landscape across the top: a tree, hills and a sun, dithered onto a small canvas that CSS scales up. */
const scene = document.querySelector<HTMLCanvasElement>('#scene')!;
const ctx = scene.getContext('2d')!;
/** Rows of pixels in the picture. */
const H = 66;
const DAY = { sky:'#eda596', sky2:'#f4c3ae', glow:'#f3b45c', glow2:'#f7cf8d', sun:'#ee9a26', sun2:'#e07b1f', bar:'#f9f3e4', far:'#8f9fa3', far2:'#e6a08a', mid:'#3f6f86', mid2:'#d9a648', ground:'#5d7f45', ground2:'#25344a', ground3:'#8aa35c', leaf:'#c2402f', leaf2:'#dd7a69', leaf3:'#8e2b27', bark:'#1f2536', bark2:'#a5352b', bird:'#1f2a3a', skin:'#e8b58f' };
const NIGHT = { ...DAY, sky:'#3a4274', sky2:'#2b3260', glow:'#5a639b', glow2:'#444d85', sun:'#f1e7c8', sun2:'#d9cba4', bar:'#14182a', far:'#525d8c', far2:'#6a4f7d', mid:'#3c6687', mid2:'#7d8fc0', ground:'#3f6a58', ground2:'#2b3d63', ground3:'#6b8f77', leaf:'#c94d45', leaf2:'#e58a80', leaf3:'#8a2f3c', bark:'#0b0e1a', bark2:'#7c3038', bird:'#8d95bd' };

interface Petal {
  x: number;
  y: number;
  v: number;
  life: number;
  c: number;
}

let P = DAY;
let W = 0;
let base: HTMLCanvasElement;
let sun = { x: 0, y: 0, r: 0 };
let tree = { x: 0, top: 0 };
let petals: Petal[] = [];

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (x: number, y: number) => { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f*f*(3-2*f), v = g*g*(3-2*g);
  return (hash(X,Y)*(1-u) + hash(X+1,Y)*u)*(1-v) + (hash(X,Y+1)*(1-u) + hash(X+1,Y+1)*u)*v; };
const B = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const dither = (x: number, y: number) => ((B[(y & 3) * 4 + (x & 3)] + .5) / 16) * .6 + hash(x, y) * .4;
const ridge = { far: (u: number) => 34 - 6*Math.sin(u/31+.6) - 3*Math.sin(u/13+2), mid: (u: number) => 40 - 3.2*Math.sin(u/43+2.4) - 1.5*Math.sin(u/17), near: (u: number) => 45 - 2.4*Math.sin(u/57+1.3) - 1*Math.sin(u/21) };

function colour(x: number, y: number) {
  const t = dither(x, y), r = hash(y + 9, x + 4), u = x - tree.x;
  const near = ridge.near(u), mid = ridge.mid(u), far = ridge.far(u);
  const dx = x - sun.x, dy = y - sun.y, d = Math.hypot(dx, dy);
  if (y >= near) {
    const k = (y - near) / (H - near), lit = Math.exp(-((dx / 34) ** 2));
    if (t > .97 * (1 - k) ** 1.5 * (.75 + .4 * smooth(x / 16, y / 5))) return null;
    if (r < lit * .62) return r < .2 ? P.glow : P.sun;
    return r > .74 - .3 * (1 - k) ? P.ground2 : r > .3 ? P.ground : P.ground3;
  }
  if (y >= mid) return t < .8 - (y - mid) * .05 ? (r < .16 ? P.mid2 : r < .5 ? P.mid : P.ground2) : null;
  if (y >= far) return t < .74 - (y - far) * .035 ? (r < .3 + .4 * Math.exp(-((dx / 50) ** 2)) ? P.far2 : P.far) : null;
  if (d < sun.r) return y > sun.y + 2 && t < (y - sun.y) / sun.r ? P.sun2 : P.sun;
  const g = 1.05 * Math.exp(-((dx / 46) ** 2 + (dy / 21) ** 2));
  if (t < g) return r < g ? P.glow : P.glow2;
  const band = smooth(x / 38, y / 4.5) * (1 - y / 60);
  return t < (band - .27) * 1.15 ? (r < .55 ? P.sky : P.sky2) : null;
}

function drawTree(c: CanvasRenderingContext2D, tx: number, s: number) {
  const gy = Math.round(ridge.near(tx - tree.x)) + 1, dot = (x: number, y: number, f: string, w = 1, h = 1) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const limb = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number) => { const n = Math.ceil(Math.hypot(x1-x0, y1-y0)) * 2; for (let i = 0; i <= n; i++) { const k = i/n, w = Math.max(1, Math.round(w0 + (w1-w0)*k)), x = x0 + (x1-x0)*k + Math.sin(k*3.1)*1.2*s, y = y0 + (y1-y0)*k; dot(x - w/2, y, P.bark, w); if (w > 1) dot(x - w/2 + Math.ceil(w/2), y, P.bark2, Math.floor(w/2)); } };
  const top = gy - 21*s;
  const blobs = [[-26,1,17,5],[-12,-6,18,7],[6,-9,20,7],[23,-3,17,6],[33,4,13,4],[-2,0,20,5]];
  const leaves = (front: boolean) => { for (const [bx, by, bw, bh] of blobs) for (let y = -bh; y <= bh; y++) for (let x = -bw; x <= bw; x++) {
    const X = Math.round(tx + (bx + x) * s), Y = Math.round(top + (by + y) * s), e = (x/bw)**2 + (y/bh)**2 + (smooth(X/3 + 50, Y/2) - .5) * .9;
    if (e > 1 || (front && hash(X, Y + 77) > .3) || (!front && e > .75 && hash(X + 3, Y) < .4)) continue;
    const l = y / bh + (hash(X, Y) - .5) * 1.3; dot(X, Y, l < -.3 ? P.leaf2 : l < .5 ? P.leaf : P.leaf3); } };
  leaves(false);
  limb(tx, gy, tx + 2*s, top + 6*s, 5*s, 4*s);
  limb(tx + 2*s, top + 8*s, tx - 15*s, top - 1*s, 3*s, 1); limb(tx + 2*s, top + 7*s, tx + 20*s, top - 1*s, 3*s, 1); limb(tx + 2*s, top + 7*s, tx + 4*s, top - 9*s, 3*s, 1);
  leaves(true);
  for (const [a, b] of [[-9,2],[-5,1],[6,1],[11,2]]) limb(tx, gy - 1, tx + a*s, gy + b*s, 2*s, 1);
  return top;
}

/** Draws the picture for the current width and for day or night. */
export function build(night: boolean) {
  P = night ? NIGHT : DAY;
  const px = innerWidth < 640 ? 2 : Math.min(7, Math.max(3, Math.round(innerWidth / 420)));
  W = Math.ceil(innerWidth / px);
  scene.width = W; scene.height = H; scene.style.height = H * px + 'px'; scene.style.width = W * px + 'px';
  sun = { x: Math.round(W * (W < 260 ? .77 : .63)), y: 19, r: 13 };
  tree = { x: Math.round(W * (W < 260 ? .27 : .36)), top: 0 };
  base = document.createElement('canvas'); base.width = W; base.height = H;
  const c = base.getContext('2d')!, dot = (x: number, y: number, f: string, w = 1, h = 1) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const f = colour(x, y); if (f) dot(x, y, f); }
  if (P === NIGHT) for (let i = 0; i < W / 5; i++) { const x = Math.floor(hash(i, 1) * W), y = Math.floor(hash(i, 2) * 26); if (Math.hypot(x - sun.x, y - sun.y) > sun.r + 2) dot(x, y, '#f3efe4'); }
  tree.top = drawTree(c, tree.x, 1);
  if (W > 260) drawTree(c, Math.round(W * .03), .5);
  // someone reading under the tree
  const sx = tree.x + 21, sy = Math.round(ridge.near(21)) - 5;
  const reader: Record<string, string> = { n: P.bark, s: P.skin, r: P.leaf, w: P.bar };
  ['.nn..','.ns..','rrr.w','rrrww','nnnnn'].forEach((row, y) => [...row].forEach((k, x) => k !== '.' && dot(sx + x, sy + y, reader[k])));
  petals = Array.from({ length: Math.round(W * .9) }, () => spawn({ x: 0, y: 0, v: 0, life: 0, c: 0 }));
  for (let n = 0; n < 700; n++) petals.forEach(step);
  paint();
}

/* The petals follow the ideal flow around a cylinder, with the sun as the cylinder. */
function spawn(p: Petal) { p.x = tree.x - 5 + Math.random() * 40; p.y = tree.top - 12 + Math.random() * 19; p.v = .28 + Math.random() * .3; p.life = 150 + Math.random() * W * 2.6; p.c = Math.random(); return p; }
function step(p: Petal) {
  let x = p.x - sun.x, y = p.y - sun.y, r2 = x*x + y*y; const R = sun.r + 1.5;
  if (r2 < R*R) { const k = R / Math.sqrt(r2 || 1); x *= k; y *= k; r2 = R*R; }
  const q = R*R / (r2*r2);
  p.x = sun.x + x + p.v * (1 - q * (x*x - y*y)) + .015;
  p.y = sun.y + y - p.v * 2 * q * x * y + (Math.random() - .485) * .22;
  if (--p.life < 0 || p.x > W || p.y < -4 || p.y > ridge.near(p.x - tree.x) + 6) spawn(p);
}
let tick = 0;
function paint() {
  ctx.clearRect(0, 0, W, H); ctx.drawImage(base, 0, 0);
  ctx.fillStyle = P.bar;
  if (P === DAY) [[-6,-7,17],[-19,-2,12],[3,2,16]].forEach(([x, y, w], i) => ctx.fillRect(Math.round(sun.x + x + 3 * Math.sin(tick / 50 + i * 2)), sun.y + y, w, 1));
  ctx.fillStyle = P.bird;
  for (let i = 0; i < 3; i++) { const x = Math.round((W * .2 + i * 9 + tick * .12) % (W + 20)) - 5, y = 4 + (i * 5) % 7, up = (tick + i * 5) % 16 < 8; ctx.fillRect(x, y, 2, 1); ctx.fillRect(x - 2, y + (up ? -1 : 1), 2, 1); ctx.fillRect(x + 2, y + (up ? -1 : 1), 2, 1); }
  for (const p of petals) { ctx.fillStyle = p.c < .5 ? P.leaf2 : p.c < .85 ? P.leaf : P.sun; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.c < .18 ? 2 : 1, 1); }
}


/** Moves the picture on by one frame. */
export function advance() {
  if (scrollY > scene.clientHeight) return;
  tick++;
  petals.forEach(step);
  paint();
}
