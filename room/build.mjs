// node build.mjs : draws the room, reads the copy from src/content.ts and writes ../public/index.html, the home page (one file, no dependencies).
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import v8 from 'node:v8'; import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import { Scene, render, pngRGB, pngPal, ramp, LEVELS } from './engine.mjs';
import { buildRoom, tabby, tabbyWalk, tabbySleep, VIEW, WINDOW, SCREENS, ID, RW, RD } from './scene.mjs';
import { day, night, parts, loose, SUN } from './paint.mjs';
import { sheet, FW, FH, FOX, FOY, MATS } from './person.mjs';
import { OPT, frame } from './flow.mjs';
import { drawOutside, OUT, SKY, ROAD, FOLK } from './outside.mjs';
import { articles, intro, header, head, PLAYLIST } from './copy.mjs';

const uri = (b, t = 'image/png') => `data:${t};base64,${b.toString('base64')}`;
const file = (n) => fs.readFileSync(new URL(n, import.meta.url));
const { W, H } = VIEW;

// The cat, drawn on its own so that it can go where it likes: sitting (nine ways), asleep, stretching, washing and walking.
const CW = 44, CH = 40, CX = 22, CY = 32, CAT = [
  ...[{}, { breath: 1 }, { tail: 0.5 }, { tail: 1 }, { blink: true }, { turn: 0.6 }, { turn: -0.6 }, { tilt: 0.45, turn: 0.15 }, { ear: 1 }].map((p) => [tabby, p]),
  [tabbySleep, {}], [tabbySleep, { breath: 1 }], [tabbyWalk, { dir: 7, stretch: 0.6 }], [tabbyWalk, { dir: 7, stretch: 1 }], [tabby, { turn: 0.5, tilt: -0.4, blink: true }], [tabby, { turn: 0.6, tilt: -0.7, blink: true }], [tabby, { blink: true, tail: 1 }],
  ...Array.from({ length: 32 }, (_, i) => [tabbyWalk, { dir: i >> 2, phase: (i % 4) / 4 }]),
];
// Drawing takes a while, so it is kept until one of the files that draw it changes.
let kept = {};
const key = createHash('sha1').update(JSON.stringify(CAT.map((c) => [c[0].name, c[1]]))); for (const f of ['engine.mjs', 'scene.mjs', 'paint.mjs', 'flow.mjs', 'fight.js', '../src/lbm.ts']) key.update(file(f));
const store = path.join(os.tmpdir(), `room-${key.digest('hex')}.bin`);
if (fs.existsSync(store)) kept = v8.deserialize(fs.readFileSync(store));
else {
  const slim = ({ rgb, meta, T, base, lvl, flat, off, edge, line, ch, hitP }) => ({ rgb, meta, T, base: base.map((c) => c ?? ''), lvl, flat, off, edge, line, ch, hit: Uint8Array.from(hitP, (p) => +(p >= 0)) });
  const room = (o, light) => slim(render(buildRoom(o), { ...VIEW, light }));
  kept.still = { day: room({}, day).rgb, night: room({ night: true }, night).rgb }; // shown until the script is ready
  kept.lit = [{}, { book: true }, { drawer: true }].map((o) => room({ ...o, cat: null }, parts));
  kept.cat = CAT.map(([draw, pose]) => { const s = new Scene(); s.obj('cat', 1, () => draw(s, 40, 40, 0, pose)); return slim(render(s, { W: CW, H: CH, ox: CX, oy: CY - 40, light: loose })); });
  fs.writeFileSync(store, v8.serialize(kept));
}

// The room without its light. For every pixel: which colour, how much of each light reaches it, and how its outline darkens it.
// The page mixes these, so a lamp can be switched off or the sun can set. The two moving pieces of furniture are patches beneath.
const [full, ...moved] = kept.lit, patches = moved.map((r) => {
  let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let i = 0; i < W * H; i++) if (Math.abs(r.T[i] - full.T[i]) > 0.01 || r.base[i] !== full.base[i]) { x0 = Math.min(x0, i % W); x1 = Math.max(x1, i % W); y0 = Math.min(y0, Math.floor(i / W)); y1 = Math.max(y1, Math.floor(i / W)); }
  return { r, x: x0 - 3, y: y0 - 3, w: x1 - x0 + 7, h: y1 - y0 + 7 };
});
let at = 0; for (const p of patches) { p.at = at; at += p.w; } if (at > W) throw new Error('patches too wide');
const HH = H + Math.max(...patches.map((p) => p.h)), PAL = [''], idx = (c) => { let i = PAL.indexOf(c); if (i < 0) i = PAL.push(c) - 1; if (i > 255) throw new Error('more than 255 colours'); return i; };
const buf = { base: new Uint8Array(W * HH * 3), lamps: new Uint8Array(W * HH * 3), rest: new Uint8Array(W * HH * 3), meta: new Uint8Array(W * HH * 3) };
const put = (r, a, b) => {
  if (!r.hit[a]) return; const q = (v) => Math.max(0, Math.min(63, Math.round(v * 40))) * 4, c = a * 6; // sixty-four steps are plenty under the dither
  buf.base.set([idx(r.base[a]), q(r.ch[c]), Math.max(0, Math.min(255, Math.round((r.off[a] + (r.flat[a] ? 0 : r.edge[a])) * 50) + 100))], b * 3);
  buf.lamps.set([q(r.ch[c + 2]), q(r.ch[c + 3]), q(r.ch[c + 4])], b * 3); buf.rest.set([q(r.ch[c + 5]), q(r.ch[c + 1]), r.line[a] + (r.flat[a] ? 4 : 0)], b * 3);
  for (let k = 0; k < 3; k++) buf.meta[b * 3 + k] = r.meta[a * 3 + k];
};
for (let i = 0; i < W * H; i++) put(full, i, i);
for (const p of patches) for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) put(p.r, (p.y + y) * W + p.x + x, (H + y) * W + p.at + x);
// the cat's sheet: colour, level, height
const COLS = 12, CR = Math.ceil(CAT.length / COLS), cats = new Uint8Array(CW * COLS * CH * CR * 3);
kept.cat.forEach((r, n) => { for (let i = 0; i < CW * CH; i++) if (r.hit[i]) cats.set([idx(r.base[i]), r.lvl[i], Math.round(r.T[i]) + 20], ((Math.floor(n / COLS) * CH + Math.floor(i / CW)) * CW * COLS + (n % COLS) * CW + i % CW) * 3); });

const img = { dayStill: uri(pngPal(W, H, kept.still.day).png), nightStill: uri(pngPal(W, H, kept.still.night).png), cat: uri(pngRGB(CW * COLS, CH * CR, cats)) };
for (const k in buf) img[k] = uri(pngRGB(W, HH, buf[k]));
// The street round the room: one number a pixel, kept as a picture in its night colours, and beside it the windows, what stands before the road, and the cars.
const outKey = path.join(os.tmpdir(), `street-${createHash('sha1').update(file('engine.mjs')).update(file('outside.mjs')).digest('hex')}.bin`);
const seasons = fs.existsSync(outKey) ? v8.deserialize(fs.readFileSync(outKey)) : { winter: drawOutside('winter'), green: drawOutside('green') }; if (!fs.existsSync(outKey)) fs.writeFileSync(outKey, v8.serialize(seasons));
const streets = {}, folder = new URL('../public/street/', import.meta.url); fs.mkdirSync(folder, { recursive: true });
for (const [season, o] of Object.entries(seasons)) { // a file for each season, so that a visitor fetches only one
const own = new Set(); for (const c of o.pal[2]) { while (own.has(c.join())) c[2] = (c[2] + 1) % 256; own.add(c.join()); } // no two numbers may share a night colour, or the page couldn't tell them apart
const seenAs = new Uint8Array(OUT.W * OUT.H * 4), yard = new Uint8Array(OUT.W * OUT.H * 3); o.cls.forEach((c, i) => { seenAs.set([...o.pal[2][c], 255], i * 4); yard[i * 3] = o.win[i]; yard[i * 3 + 1] = o.front[i]; });
o.cars.px.forEach((a, n) => a.forEach((c, i) => { yard[(Math.floor(i / o.cars.CW) * OUT.W + n * o.cars.CW + i % o.cars.CW) * 3 + 2] = c; }));
o.folk.forEach((a, n) => a.forEach((c, i) => { const x = n % FOLK.wide * FOLK.CW + i % FOLK.CW, y = FOLK.y0 + Math.floor(n / FOLK.wide) * FOLK.CH + Math.floor(i / FOLK.CW); yard[(y * OUT.W + x) * 3 + 2] = c; }));
const street = pngPal(OUT.W, OUT.H, seenAs); if (street.colours !== street.total) throw new Error('the street lost colours'); 
const outData = { ...OUT, folk: { ...FOLK, grade: o.grade }, lanes: ROAD.lanes, CW: o.cars.CW, CH: o.cars.CH, pal: o.pal.map((s) => s.map((c) => c.map((v) => v.toString(16).padStart(2, '0')).join('')).join('')), id: o.id, air: o.air, road: o.road, state: o.state, stacks: o.stacks.slice(0, 9) };
const js = `window.STREET=${JSON.stringify({ season, img: uri(street.png), yard: uri(pngRGB(OUT.W, OUT.H, yard)), out: outData })}`;
fs.writeFileSync(new URL(season + '.js', folder), js); if (season === 'green') fs.writeFileSync(new URL('green.png', folder), street.png); streets[season] = createHash('sha1').update(js).digest('hex').slice(0, 8);
}
const sh = sheet();
const strip = (f) => stripTypeScriptTypes(fs.readFileSync(new URL(f, import.meta.url), 'utf8')).replace(/^export /gm, '').replace(/^\s*\/\/# source.*$/gm, '');
const data = { W, H, ox: VIEW.ox, oy: VIEW.oy, RW, RD, SCREENS, WINDOW, SUN, ID, OPT, PAL, patches: Object.fromEntries(['book', 'drawer'].map((n, i) => [n, (({ x, y, w, h, at }) => ({ x, y, w, h, at }))(patches[i])])), cat: { CW, CH, CX, CY, COLS }, person: { FW, FH, FOX, FOY, MATS }, LEVELS, flow: frame().state, playlist: PLAYLIST.id };
const out = fs.readFileSync(new URL('./page.html', import.meta.url), 'utf8')
  .replace(/\{\{(\w+)\}\}/g, (_, k) => ({
    sans: uri(file('sans.woff2'), 'font/woff2'), mono: uri(file('mono.woff2'), 'font/woff2'),
    ...img, sheet: uri(pngRGB(sh.W, sh.H, sh.d)), wake: uri(pngRGB(frame().nx, frame().ny, new Uint8Array(frame().s))),
    ...head, header, intro, articles, data: JSON.stringify(data), lbm: 'const TailedCylinderFlow = (() => {\n' + strip('../src/lbm.ts') + '\nreturn TailedCylinderFlow;\n})();', fight: strip('./fight.js'), light: strip('./light.js'), street_js: strip('./street.js'), outW: (OUT.W / W * 100).toFixed(4), outX: (-(OUT.ox - VIEW.ox) / W * 100).toFixed(4), outY: (-(OUT.oy - VIEW.oy) / H * 100).toFixed(4), life: strip('./life.js'), game: 'const RING = (() => {\n' + strip('./game.js') + '\nreturn { GW, GH, newFight, startFight, stepFight, drawFight };\n})();', ramp: 'const ramps = new Map();\nconst hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));\n' + ramp.toString(),
    W, H, streets: JSON.stringify(streets),
  })[k] ?? (() => { throw new Error('no value for ' + k); })());
fs.writeFileSync(new URL('../public/index.html', import.meta.url), out);
console.log('public/index.html', (out.length / 1024).toFixed(0) + ' KB', PAL.length + ' colours', Object.entries(img).map(([k, v]) => k + ' ' + (v.length / 1024).toFixed(0)).join(', '), JSON.stringify(data.patches));
