/** Drawing tools for the finer scenes. Everything is placed in the original 66-row units; Q is how many fine pixels make one unit. */
const DAY: Record<string, string> = { sky:'#eda596', sky2:'#f4c3ae', sky3:'#f9dccb', glow:'#f3b45c', glow2:'#f7cf8d', glow3:'#fae3b8', sun:'#ee9a26', sun2:'#e07b1f', sun3:'#f7b548', bar:'#f9f3e4', far:'#8f9fa3', far2:'#e6a08a', far3:'#b4bdba', mid:'#3f6f86', mid2:'#d9a648', ground:'#5d7f45', ground2:'#25344a', ground3:'#8aa35c', ground4:'#3f5f43', ground5:'#b3bf74',
  leaf:'#c2402f', leaf2:'#dd7a69', leaf3:'#8e2b27', leaf4:'#efa594', leaf5:'#64202a', bark:'#1f2536', bark2:'#a5352b', bark3:'#5a2a30', bird:'#1f2a3a', skin:'#e8b58f', teal:'#5f8f93', teal2:'#9dbcb8', teal3:'#c6d8d0', navy:'#25344a', navy2:'#3b5468', stone:'#c9b79c', stone2:'#97856f', stone3:'#e4d8c0', star:'#f3efe4', cat:'#e8932a', cat2:'#c0661b', cat3:'#f8d9a6', snow:'#dfe6e4', snow2:'#bccfd2', lit:'#f7cf5d', pink:'#eab0a8', plum:'#7d6377' };
const NIGHT: Record<string, string> = { ...DAY, sky:'#3a4274', sky2:'#2b3260', sky3:'#20264a', glow:'#5a639b', glow2:'#444d85', glow3:'#2e366a', sun:'#f1e7c8', sun2:'#d9cba4', sun3:'#fbf5e0', bar:'#c9c6d2', far:'#525d8c', far2:'#6a4f7d', far3:'#3d4674', mid:'#3c6687', mid2:'#7d8fc0', ground:'#3f6a58', ground2:'#2b3d63', ground3:'#6b8f77', ground4:'#2f4f58', ground5:'#8fae98',
  leaf:'#c94d45', leaf2:'#e58a80', leaf3:'#8a2f3c', leaf4:'#f2b0a6', leaf5:'#5a2338', bark:'#0b0e1a', bark2:'#7c3038', bark3:'#3c2036', bird:'#8d95bd', teal:'#3d6280', teal2:'#2d4468', teal3:'#263a60', navy:'#26305c', navy2:'#36457a', stone:'#7f7d99', stone2:'#555676', stone3:'#a3a1b8', snow:'#aab6d4', snow2:'#7d8bb5', pink:'#6a5a8a', plum:'#463f6a' };
/** A colour's shaded and lit partners. */
const DARK: Record<string, string> = { leaf:'leaf3', leaf2:'leaf', leaf3:'leaf5', bar:'stone', mid:'navy', glow:'sun', sun:'sun2', ground:'ground4', teal:'mid', mid2:'sun2', navy:'bark', stone:'stone2', teal2:'teal' };
const LIGHT: Record<string, string> = { leaf:'leaf2', leaf2:'leaf4', leaf3:'leaf', mid:'teal', glow:'glow2', sun:'sun3', ground:'ground3', teal:'teal2', mid2:'glow', navy:'navy2', bar:'star', stone:'stone3', teal2:'teal3' };
export const dark = (k: string) => DARK[k] ?? k, light = (k: string) => LIGHT[k] ?? k;

export let W = 0, Q = 1, FW = 0, FH = 0, isNight = false;
export const H = 66;
let P = DAY;
export function setUp(width: number, scale: number, night: boolean) { FW = width; Q = scale; W = width / scale; FH = Math.round(H * scale); isNight = night; P = night ? NIGHT : DAY; }

const packed: Record<string, number> = {};
/** A palette name as a little-endian RGBA number, for writing straight into image data. */
export const ink = (k: string) => { const h = P[k]; return (packed[h] ??= (0xff000000 | (parseInt(h.slice(5, 7), 16) << 16) | (parseInt(h.slice(3, 5), 16) << 8) | parseInt(h.slice(1, 3), 16)) >>> 0); };
export function hash(x: number, y: number) { let h = Math.imul(Math.floor(x) ^ 0x5bd1e995, 0x27d4eb2d) + Math.imul(Math.floor(y) + 0x3c6ef372, 0x165667b1) | 0; h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export const smooth = (x: number, y: number) => { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f*f*(3-2*f), v = g*g*(3-2*g);
  return (hash(X,Y)*(1-u) + hash(X+1,Y)*u)*(1-v) + (hash(X,Y+1)*(1-u) + hash(X+1,Y+1)*u)*v; };
const B = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const bayer = (i: number, j: number) => (B[(j & 3) * 4 + (i & 3)] + .5) / 16;
/** Decides whether a fine pixel is inked at all. */
export const dither = (i: number, j: number) => bayer(i, j) * .6 + hash(i, j) * .4;
/** Decides which of several colours a pixel gets. They gather in brush-like patches. */
const tone = (i: number, j: number) => {  const x = i / Q, y = j / Q; return Math.min(.999, Math.max(0, ((smooth(x / 4.5 + 70, y / 1.7) * .7 + smooth(x / 1.7, y / .8 + 40) * .3) - .5) * 1.75 + .5 + (dither(i + 1, j + 2) - .5) * .42)); };

type Paint = (x: number, y: number, t: number, r: number) => string | null | undefined | false;
export interface Pen {
  dot: (x: number, y: number, key: string, w?: number, h?: number) => void;
  shape: (x0: number, y0: number, x1: number, y1: number, f: Paint) => void;
  /** An ellipse. The painter gets its position from -1 to 1. */
  disc: (cx: number, cy: number, rx: number, ry: number, f: string | Paint) => void;
  line: (x0: number, y0: number, x1: number, y1: number, key: string, w?: number) => void;
}
export function pen(set: (i: number, c: number) => void): Pen {
  const dot: Pen['dot'] = (x, y, k, w = 1, h = 1) => { const c = ink(k), x0 = Math.round(x * Q), y0 = Math.round(y * Q), x1 = Math.max(x0 + 1, Math.round((x + w) * Q)), y1 = Math.max(y0 + 1, Math.round((y + h) * Q)); for (let j = Math.max(0, y0); j < Math.min(FH, y1); j++) for (let i = Math.max(0, x0); i < Math.min(FW, x1); i++) set(j * FW + i, c); };
  const shape: Pen['shape'] = (x0, y0, x1, y1, f) => { for (let j = Math.max(0, Math.floor(y0 * Q)); j < Math.min(FH, Math.ceil(y1 * Q)); j++) for (let i = Math.max(0, Math.floor(x0 * Q)); i < Math.min(FW, Math.ceil(x1 * Q)); i++) { const k = f((i + .5) / Q, (j + .5) / Q, dither(i, j), tone(i, j)); if (k) set(j * FW + i, ink(k)); } };
  return {
    dot, shape,
    disc: (cx, cy, rx, ry, f) => shape(cx - rx, cy - ry, cx + rx, cy + ry, (x, y, t, r) => { const nx = (x - cx) / rx, ny = (y - cy) / ry; return nx * nx + ny * ny > 1 ? null : typeof f === 'string' ? f : f(nx, ny, t, r); }),
    line: (x0, y0, x1, y1, k, w = 1 / Q) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * Q)); for (let i = 0; i <= n; i++) dot(x0 + (x1 - x0) * i / n - w / 2, y0 + (y1 - y0) * i / n - w / 2, k, w, w); },
  };
}
export const plot = (into: Uint32Array) => pen((i, c) => { into[i] = c; });

/** Pixels that move together, shifted by whole pixels. The sway is given in units. */
interface Layer { i: number[]; c: number[]; sway: (y: number, tick: number) => [number, number] }
export interface Scene { base: Uint32Array; layers: Layer[]; live: (p: Pen, tick: number) => void; who: { x: number; y: number; sits?: boolean } }
export type Easel = Pen & {
  fill: (f: Paint) => void;
  layer: (sway: Layer['sway'], paint: (p: Pen) => void) => void;
  /** Reflects what stands above a waterline into the water, breaking up as it goes down. */
  mirror: (waterline: number, depth: number, strength: number) => void;
};
export function scene(paint: (e: Easel) => Pick<Scene, 'live' | 'who'>): Scene {
  const base = new Uint32Array(FW * FH), layers: Layer[] = [], p = plot(base);
  const extra = paint({
    ...p,
    fill: (f) => p.shape(0, 0, W, H, f),
    layer: (sway, draw) => { const at = new Map<number, number>(); draw(pen((i, c) => at.set(i, c))); layers.push({ i: [...at.keys()], c: [...at.values()], sway }); },
    mirror: (line, depth, strength) => { const top = Math.round(line * Q); for (let j = 0; j < depth * Q && top + j < FH; j++) for (let i = 0; i < FW; i++) { const k = j / (depth * Q); if (dither(i, top + j) > strength * (1 - k)) continue; const y = top - 1 - Math.round(j * 1.25), x = i + Math.round((smooth(i / Q / 5, j / 2) - .5) * k * 9 * Q); if (y >= 0 && x >= 0 && x < FW && base[y * FW + x]) base[(top + j) * FW + i] = base[y * FW + x]; } },
  });
  return { base, layers, ...extra };
}
/** The scene without its moving bits. With tick null, the layers stand exactly where they were drawn. */
export function compose(s: Scene, out: Uint32Array, tick: number | null) {
  out.set(s.base);
  for (const l of s.layers) { let row = -1, dx = 0, dy = 0; for (let n = 0; n < l.i.length; n++) {
    const i = l.i[n], y = Math.floor(i / FW), x = i - y * FW;
    if (tick !== null && y !== row) { row = y; const [a, b] = l.sway(y / Q, tick); dx = Math.round(a * Q); dy = Math.round(b * Q); }
    if (x + dx >= 0 && x + dx < FW && y + dy >= 0 && y + dy < FH) out[(y + dy) * FW + x + dx] = l.c[n];
  } }
}
/** Works a curve out once for each fine column. */
export function curve(f: (x: number) => number) { const memo = new Map<number, number>(); return (x: number) => { const k = Math.floor(x * Q); let v = memo.get(k); if (v === undefined) memo.set(k, (v = f(k / Q))); return v; }; }
