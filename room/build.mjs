// node build.mjs : draws the room, reads the copy from src/content.ts and writes ../public/index.html, the home page (one file, no dependencies).
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import v8 from 'node:v8'; import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import { render, pngRGB, pngPal, ramp, LEVELS } from './engine.mjs';
import { buildRoom, VIEW, SCREENS, ID, RW, RD } from './scene.mjs';
import { day, night } from './paint.mjs';
import { sheet, FW, FH, FOX, FOY, MATS } from './person.mjs';
import { OPT, frame } from './flow.mjs';
import { articles, index, intro, header, head, PLAYLIST } from './copy.mjs';

const uri = (b, t = 'image/png') => `data:${t};base64,${b.toString('base64')}`;
const file = (n) => fs.readFileSync(new URL(n, import.meta.url));
const { W, H } = VIEW;

// The room, by day and in the evening, and the cat's poses as small patches over it.
const POSES = [{}, { breath: 1 }, { tail: 0.5 }, { tail: 1 }, { blink: true }, { turn: 0.6 }, { turn: -0.6 }, { tilt: 0.45, turn: 0.15 }, { ear: 1 }];
// The room takes a while to draw, so it is kept until one of the files that draw it changes.
let rooms = {};
const key = createHash('sha1').update(JSON.stringify(POSES)); for (const f of ['engine.mjs', 'scene.mjs', 'paint.mjs', 'flow.mjs', 'fight.js', '../src/lbm.ts']) key.update(file(f));
const kept = path.join(os.tmpdir(), `room-${key.digest('hex')}.bin`);
if (fs.existsSync(kept)) rooms = v8.deserialize(fs.readFileSync(kept));
else {
  for (const [name, light] of [['day', day], ['night', night]]) rooms[name] = POSES.map((cat) => { const { rgb, meta } = render(buildRoom({ night: name === 'night', cat }), { ...VIEW, light }); return { rgb, meta }; });
  fs.writeFileSync(kept, v8.serialize(rooms));
}
let x0 = W, x1 = 0, y0 = H, y1 = 0;
for (const set of Object.values(rooms)) for (const r of set.slice(1)) for (let i = 0; i < W * H; i++) if (r.meta[i * 3 + 1] === ID.cat || r.meta[i * 3 + 1] !== set[0].meta[i * 3 + 1]) { x0 = Math.min(x0, i % W); x1 = Math.max(x1, i % W); y0 = Math.min(y0, Math.floor(i / W)); y1 = Math.max(y1, Math.floor(i / W)); }
x0 -= 2; y0 -= 2; x1 += 3; y1 += 3;
const cw = x1 - x0, ch = y1 - y0, img = {};
for (const [name, set] of Object.entries(rooms)) {
  // one tall picture: the room, then a strip of cat patches beneath it, sharing a palette
  const rgba = new Uint8ClampedArray(W * (H + ch) * 4); rgba.set(set[0].rgb);
  const meta = new Uint8Array(W * (H + ch) * 3); meta.set(set[0].meta);
  set.forEach((r, k) => { for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const a = (y0 + y) * W + x0 + x, b = (H + y) * W + k * cw + x; for (let c = 0; c < 4; c++) rgba[b * 4 + c] = r.rgb[a * 4 + c]; for (let c = 0; c < 3; c++) meta[b * 3 + c] = r.meta[a * 3 + c]; } });
  img[name] = uri(pngPal(W, H + ch, rgba).png);
  img[name + 'Still'] = uri(pngPal(W, H, set[0].rgb).png);
  if (name === 'day') img.meta = uri(pngRGB(W, H + ch, meta));
}
if (cw * POSES.length > W) throw new Error('cat strip too wide');
const sh = sheet();
const strip = (f) => stripTypeScriptTypes(fs.readFileSync(new URL(f, import.meta.url), 'utf8')).replace(/^export /gm, '').replace(/^\s*\/\/# source.*$/gm, '');
const data = { W, H, ox: VIEW.ox, oy: VIEW.oy, RW, RD, SCREENS, ID, OPT, cat: { x: x0, y: y0, w: cw, h: ch }, person: { FW, FH, FOX, FOY, MATS }, LEVELS, flow: frame().state, playlist: PLAYLIST.id };
const out = fs.readFileSync(new URL('./page.html', import.meta.url), 'utf8')
  .replace(/\{\{(\w+)\}\}/g, (_, k) => ({
    news: uri(file('news.woff2'), 'font/woff2'), newsi: uri(file('newsi.woff2'), 'font/woff2'), mono: uri(file('mono.woff2'), 'font/woff2'),
    day: img.day, night: img.night, dayStill: img.dayStill, nightStill: img.nightStill, meta: img.meta, sheet: uri(pngRGB(sh.W, sh.H, sh.d)), wake: uri(pngRGB(frame().nx, frame().ny, new Uint8Array(frame().s))),
    ...head, header, index, intro, articles, data: JSON.stringify(data), lbm: 'const TailedCylinderFlow = (() => {\n' + strip('../src/lbm.ts') + '\nreturn TailedCylinderFlow;\n})();', fight: strip('./fight.js'), game: 'const RING = (() => {\n' + strip('./game.js') + '\nreturn { GW, GH, newFight, startFight, stepFight, drawFight };\n})();', ramp: 'const ramps = new Map();\nconst hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));\n' + ramp.toString(),
    W, H,
  })[k] ?? (() => { throw new Error('no value for ' + k); })());
fs.writeFileSync(new URL('../public/index.html', import.meta.url), out);
console.log('public/index.html', (out.length / 1024).toFixed(0) + ' KB', 'cat', x0, y0, cw, ch, Object.entries(img).map(([k, v]) => k + ' ' + (v.length / 1024).toFixed(0)).join(', '));
