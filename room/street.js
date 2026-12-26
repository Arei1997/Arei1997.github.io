// The street round the room (drawn by outside.mjs). Every pixel is a number and each sky is a table of colours, so the whole picture
// is coloured once per sky. After that only small rectangles are redrawn: a car, a cloud, smoke, a window. Uses D, room, moving and u32 from page.html.
const O = D.out, OW = O.W, OH = O.H, OX = O.ox - D.ox, OY = O.oy - D.oy; // where the room's picture lies within this one
const SKYS = ['day', 'dusk', 'night', 'rain'], DYES = O.pal.map((s) => Uint32Array.from({ length: 256 }, (_, i) => u32('#' + (s.substr(i * 6, 6) || '000000')))), OID = O.id;
const ocls = (() => { const of = new Map(); DYES[2].forEach((c, i) => { if (i * 6 < O.pal[2].length) of.set(c, i); }); const p = new Uint32Array(street.data.buffer), a = new Uint8Array(p.length); let last = 0, n = 0; for (let i = 0; i < a.length; i++) { if (p[i] !== last) { last = p[i]; n = of.get(last) ?? 0; } a[i] = n; } return a; })();
const AIR = new Uint8Array(256), ROADS = new Uint8Array(256); for (const c of O.air) AIR[c] = 1; for (const c of O.road) ROADS[c] = 1;
const nearer = new Uint8Array(OW * OH), deep = new Uint8Array(OW * OH), panes = O.state.map((v) => ({ v, on: v > 0, px: [], x0: 1e9, y0: 1e9, x1: 0, y1: 0 })), wagons = [0, 1, 2, 3].map(() => new Uint8Array(O.CW * O.CH));
for (let i = 0; i < OW * OH; i++) {
  const w = yard.data[i * 4], x = i % OW, y = i / OW | 0; nearer[i] = yard.data[i * 4 + 1] >> 7; deep[i] = yard.data[i * 4 + 1] & 127; if (y < O.CH && x < O.CW * 4) wagons[x / O.CW | 0][y * O.CW + x % O.CW] = yard.data[i * 4 + 2];
  if (w) { const p = panes[w - 1]; p.px.push(i); p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x); p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y); }
}
const ocv = document.createElement('canvas'), oart = document.createElement('canvas'), og = ocv.getContext('2d'), oag = oart.getContext('2d'), rainy = document.createElement('div'), flurry = document.createElement('div');
ocv.id = 'out'; ocv.ariaHidden = 'true'; rainy.className = 'rain'; flurry.className = 'rain few on'; room.append(ocv, flurry, rainy);
const lane = { x: 0, y: 0, w: 1, h: 1, k: 1, cols: null, rows: null, img: null, px: null }, odye = new Uint32Array(256);
let osky = '', ofade = null;

function outFit(S, css) { // cut out the part of the picture that the window shows
  const st = $('.stage').getBoundingClientRect(), r = room.getBoundingClientRect(), x = Math.floor((st.left - r.left) / css) + OX - 1, y = Math.floor((st.top - r.top) / css) + OY - 1;
  lane.x = x; lane.y = y; lane.w = Math.ceil(st.width / css) + 3; lane.h = Math.ceil(st.height / css) + 3; lane.k = Number.isInteger(S) ? 1 : Math.ceil(S);
  const turn = (v, n) => { const m = ((v % (2 * n)) + 2 * n) % (2 * n); return m < n ? m : 2 * n - 1 - m; }; // past its sides the street carries on, mirrored
  lane.cols = Int32Array.from({ length: lane.w }, (_, i) => turn(x + i, OW)); lane.rows = Int32Array.from({ length: lane.h }, (_, j) => { const v = y + j; return v < 0 ? ((v % 4) + 4) % 4 : v < OH ? v : OH - 1 - (v - OH) % 24; });
  oart.width = lane.w; oart.height = lane.h; ocv.width = lane.w * lane.k; ocv.height = lane.h * lane.k; og.imageSmoothingEnabled = false; lane.img = oag.createImageData(lane.w, lane.h); lane.px = new Uint32Array(lane.img.data.buffer);
  Object.assign(ocv.style, { left: (x - OX) * css + 'px', top: (y - OY) * css + 'px', width: lane.w * css + 'px', height: lane.h * css + 'px', imageRendering: lane.k === 1 ? 'pixelated' : 'auto' });
for (const el of [rainy, flurry]) { Object.assign(el.style, { left: (x - OX - 160) * css + 'px', top: (y - OY - 160) * css + 'px', width: (lane.w + 160) * css + 'px', height: (lane.h + 160) * css + 'px', backgroundSize: 160 * css + 'px' }); el.style.setProperty('--fall', 160 * css + 'px'); }
  outAll();
}
// ---------- what moves ----------
const clouds = [[70, 104, 118, 1], [330, 78, 150, 0.7], [600, 128, 104, 1.2], [770, 60, 130, 0.8]].map(([x, y, w, v], n) => { // flat-bottomed heaps
  const h = Math.round(w * 0.24), m = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let k = 0; k < 6; k++) { const c = w * (0.16 + 0.136 * k), rr = h * (0.42 + 0.5 * Math.sin((k + 0.5) / 6 * Math.PI) * (0.7 + 0.3 * noise(k, n))), d = Math.hypot((i - c) / 1.35, j - h + 2); if (d < rr && j < h - 1 - (Math.abs(i - w / 2) > w * 0.42 ? 2 : 0)) m[j * w + i] = Math.max(m[j * w + i], (j > h * 0.62 && (i + j) % 2) || j > h * 0.8 ? 1 : 2); }
  return { x, y, w, h, v, m };
});
const auto = { on: false, next: 3500, y: 0, way: 1, art: 0 }, smokes = O.stacks.map(([x, y], n) => ({ x, y, n }));
const plot = (x, y, c, q) => { const i = x - lane.x, j = y - lane.y; if (i >= q.x && i < q.x + q.w && j >= q.y && j < q.y + q.h) lane.px[j * lane.w + i] = c; };
const carBox = () => { const x = (auto.way > 0 ? O.lanes.down : O.lanes.up), sx = x - auto.y + O.ox, sy = Math.floor((x + auto.y) / 2) + O.folk.g + O.oy; return { x: sx - 120, y: sy - 62, w: 230, h: 126, sx, sy, lx: x }; };
function drawAuto(q) {
  const b = carBox(), sx = b.sx, sy = b.sy, dim = osky !== 'day';
  if (dim) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { // the light it throws on the road ahead
    const X = b.x + i, Y = b.y + j; if (X < 0 || Y < 0 || X >= OW || Y >= OH) continue; const c = Y * OW + X; if (!ROADS[ocls[c]] || nearer[c]) continue;
    const u = X - O.ox + 0.5, v = Y - O.oy - O.folk.g + 0.5, wx = v + u / 2 - b.lx, wy = (v - u / 2 - auto.y) * auto.way - 38; if (wy < 0 || wy > 62 || Math.abs(wx) > 9 + wy * 0.16) continue;
    if (1 - wy / 62 > ((X & 1) * 2 + ((X ^ Y) & 1) + 0.5) / 4) plot(X, Y, odye[OID.pool], q);
  }
  const a = wagons[auto.art + (auto.way > 0 ? 0 : 1)]; for (let j = 0; j < O.CH; j++) for (let i = 0; i < O.CW; i++) { const c = a[j * O.CW + i]; if (!c) continue; const X = sx - 48 + i, Y = sy - 50 + j; if (X < 0 || Y < 0 || X >= OW || Y >= OH || nearer[Y * OW + X]) continue; plot(X, Y, odye[c - 1], q); }
}
function drawCloud(c, q) { const X0 = Math.round(c.x) - 160; for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) { const m = c.m[j * c.w + i], X = X0 + i, Y = c.y + j; if (!m || X < 0 || X >= OW || !AIR[ocls[Y * OW + X]]) continue; plot(X, Y, odye[m === 2 ? OID.cloud : OID.cloud2], q); } }
function drawSmoke(s, q) { if (osky === 'rain') return; const t = lane.t / 1000 + s.n * 7.3; for (let k = 0; k < 7; k++) { const a = ((t * 0.16 + k / 7) % 1), r = a > 0.75 ? 3.4 - (a - 0.75) * 11 : 1 + a * 3.2, X = Math.round(s.x + a * a * 15 + Math.sin(a * 9 + s.n) * 1.4), Y = Math.round(s.y - a * 26); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= r * r) plot(X + i, Y + j, odye[OID.smoke], q); } }
// ---------- the people ----------
const FK = O.folk, crowd = FK.cast.map((c, n) => { // everybody in their own clothes, in the light of each sky
  const rgb = [...c.look, '#f6f1e6', '#2b2733'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const dyes = SKYS.map((sky) => { const g = FK.grade[sky], t = new Uint32Array(65); for (let m = 0; m < 8; m++) for (let l = 0; l < 6; l++) { const lit = l > 2, by = 0.66 + l * 0.115, v = rgb[m].map((p, i) => { const q = p * by * (sky === 'day' ? (lit ? g.sun[i] : g.mul[i]) : sky === 'dusk' ? (lit ? g.sun[i] : g.mul[i]) + 0.08 : g.mul[i] + FK.lamp[i] * 0.42), z = q + (g.haze[i] - q) * g.near * 0.5; return Math.max(0, Math.min(255, Math.round(z))); }); t[1 + m * 8 + l] = u32('#' + v.map((p) => p.toString(16).padStart(2, '0')).join('')); } return t; });
  return { ...c, n, dyes, dye: new Uint32Array(65), pos: c.at, gone: 0, face: c.way, on: !c.bike, t: 0, gap: c.run ? 46 : c.bike ? 34 : 88, base: FK.kinds[c.kind] };
});
const here = (p) => { const x = p.x ?? p.pos, y = p.y ?? p.pos; return { x, y, sx: Math.round(x - y) + O.ox, sy: Math.floor((x + y) / 2) + FK.g + O.oy }; };
const out = (p) => p.on && p.skies.includes({ day: 'd', dusk: 'k', night: 'n', rain: 'r' }[osky]);
const folkBox = (p) => { const h = here(p), e = p.lead === undefined ? 0 : 26; return { x: h.sx - FK.ox - e, y: h.sy - FK.oy - e, w: FK.CW + 2 * e, h: FK.CH + 2 * e }; };
function drawCell(n, h, dye, q, near) {
  const X0 = n % FK.wide * FK.CW, Y0 = FK.y0 + Math.floor(n / FK.wide) * FK.CH;
  for (let j = 0; j < FK.CH; j++) for (let i = 0; i < FK.CW; i++) { const c = yard.data[((Y0 + j) * OW + X0 + i) * 4 + 2]; if (!c) continue; const X = h.sx - FK.ox + i, Y = h.sy - FK.oy + j; if (X < 0 || Y < 0 || X >= OW || Y >= OH || deep[Y * OW + X] > near) continue; plot(X, Y, dye[c], q); }
}
function drawFolk(p, q) {
  const h = here(p), near = (h.x + h.y + 108) / 8, w = p.kind === 'dog' ? 7 : p.bike ? 15 : p.kind === 'child' ? 6 : 8;
  for (let j = -4; j <= 4; j++) for (let i = -w; i <= w; i++) { const X = h.sx + i + 2, Y = h.sy + j; if ((i / w) ** 2 + (j / 4) ** 2 > 1 || X < 0 || Y < 0 || X >= OW || Y >= OH || deep[Y * OW + X]) continue; plot(X, Y, mixed(odye[ocls[Y * OW + X]], 0xff201820, 0.34), q); }
  const still = p.still || !moving, turn = (p.y === undefined ? 0 : 2) + (p.face > 0 ? 0 : 1), step = still ? 0 : Math.floor(p.gone / (p.bike ? 9 : p.kind === 'dog' ? 4 : 6)) % 4;
  drawCell(p.base + turn * 4 + step, h, p.dye, q, near);
  if (osky === 'rain' && (p.kind === 'short' || p.kind === 'long')) drawCell(FK.kinds.umbrella, h, p.dye, q, near);
  if (p.lead !== undefined) { const o = here(crowd[p.lead]), x0 = o.sx - 5, y0 = o.sy - 17, x1 = h.sx + 3, y1 = h.sy - 12, n = Math.max(1, Math.abs(x1 - x0)); for (let i = 0; i <= n; i++) plot(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n + Math.sin(i / n * Math.PI) * 3), p.dye[41], q); }
}
function folkStep(t) {
  for (const p of crowd) {
    if (!p.on || p.still || t - p.t < p.gap * 0.9) continue; const was = folkBox(p), seen = out(p), far = p.t ? Math.max(1, Math.min(3, Math.round((t - p.t) / p.gap))) : 1; p.t = t; p.pos += 2 * far * p.face; p.gone += 2 * far;
    if ((p.to - p.pos) * p.face <= 0) { if (p.back) { p.face = -p.face; [p.from, p.to] = [p.to, p.from]; } else if (p.bike) p.on = false; else p.pos = p.from; }
    if (seen) { const is = folkBox(p); if (Math.abs(is.x - was.x) < 60) { const x = Math.min(is.x, was.x), y = Math.min(is.y, was.y); outPart({ x, y, w: is.w + Math.abs(is.x - was.x), h: is.h + Math.abs(is.y - was.y) }); } else { outPart(was); outPart(is); } }
  }
}
const smokeBox = (s) => ({ x: s.x - 6, y: s.y - 32, w: 30, h: 36 });
const cross = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
function outPart(b) { // one rectangle, given in the picture's own pixels
  const x = Math.max(0, Math.floor(b.x - lane.x)), y = Math.max(0, Math.floor(b.y - lane.y)), w = Math.min(lane.w, Math.ceil(b.x + b.w - lane.x)) - x, h = Math.min(lane.h, Math.ceil(b.y + b.h - lane.y)) - y; if (w <= 0 || h <= 0) return;
  const q = { x, y, w, h }, wide = { x: x + lane.x, y: y + lane.y, w, h };
  for (let j = y; j < y + h; j++) { const r = lane.rows[j] * OW; for (let i = x, o = j * lane.w + x; i < x + w; i++, o++) lane.px[o] = odye[ocls[r + lane.cols[i]]]; }
  for (const c of clouds) if (cross(wide, { x: c.x - 160, y: c.y, w: c.w, h: c.h })) drawCloud(c, q);
  for (const s of smokes) if (cross(wide, smokeBox(s))) drawSmoke(s, q);
  const near = crowd.filter((p) => out(p) && cross(wide, folkBox(p))).sort((a, b) => (a.x ?? a.pos) + (a.y ?? a.pos) - (b.x ?? b.pos) - (b.y ?? b.pos)), away = (p) => (p.x ?? 0) < 300;
  for (const p of near) if (away(p)) drawFolk(p, q);
  if (auto.on && cross(wide, carBox())) drawAuto(q);
  for (const p of near) if (!away(p)) drawFolk(p, q);
  oag.putImageData(lane.img, 0, 0, x, y, w, h); og.drawImage(oart, x, y, w, h, x * lane.k, y * lane.k, w * lane.k, h * lane.k);
}
const outAll = () => outPart({ x: lane.x, y: lane.y, w: lane.w, h: lane.h });
function outTo(sky, ms) { // the street goes over to another sky together with the room
  if (sky === osky) return; root.dataset.sky = sky; const to = DYES[SKYS.indexOf(sky)]; osky = sky; rainy.classList.toggle('on', sky === 'rain');
  if (ms && moving) { ofade = { from: odye.slice(), to, t: now, ms, done: 0 }; for (const p of crowd) p.was = p.dye.slice(); return; } ofade = null; odye.set(to); for (const p of crowd) p.dye.set(p.dyes[SKYS.indexOf(sky)]); if (lane.px) outAll();
}
const mixed = (a, b, q) => { let v = 0xff000000; for (const s of [0, 8, 16]) { const p = a >>> s & 255; v |= Math.round(p + ((b >>> s & 255) - p) * q) << s; } return v >>> 0; };
const beat = { cloud: 0, smoke: 0, car: 0, pane: 4000 };
function streetStep(t) {
  if (ofade) { const q = Math.min(1, (t - ofade.t) / ofade.ms), k = Math.floor(q * 9); if (k !== ofade.done) { ofade.done = k; for (let i = 0; i < 256; i++) odye[i] = mixed(ofade.from[i], ofade.to[i], k / 9); for (const p of crowd) { const to = p.dyes[SKYS.indexOf(osky)]; for (let i = 1; i < 65; i++) p.dye[i] = mixed(p.was[i], to[i], k / 9); } outAll(); } if (q === 1) ofade = null; return; }
  if (!due || !moving || opening || (narrow() && scrollY > $('.stage').offsetHeight)) return; lane.t = t;
  if (t - beat.cloud > 420) { beat.cloud = t; for (const c of clouds) { const was = Math.round(c.x); c.x += c.v * 0.5; if (c.x > OW + 170) c.x = 0; const is = Math.round(c.x); if (is !== was) outPart({ x: Math.min(is, was) - 160, y: c.y, w: c.w + Math.abs(is - was), h: c.h }); } }
  if (t - beat.smoke > 170) { beat.smoke = t; if (osky !== 'rain') for (const s of smokes) outPart(smokeBox(s)); }
  if (t > beat.pane) { // somebody goes upstairs: one light at a time
    beat.pane = t + 1400 + Math.random() * 3600; const p = osky !== 'day' && panes[Math.floor(Math.random() * panes.length)];
    if (p) { p.on = !p.on; const c = p.on ? OID['lit' + (p.v || 1 + (p.px.length & 1))] : OID.glass; for (const i of p.px) ocls[i] = c; outPart({ x: p.x0, y: p.y0, w: p.x1 - p.x0 + 1, h: p.y1 - p.y0 + 1 }); }
  }
  folkStep(t); const bike = crowd.find((p) => p.bike);
  if (!auto.on) { if (t > auto.next && bike.on) auto.next = t + 2500; else if (t > auto.next && osky !== 'rain' && Math.random() < 0.4) { Object.assign(bike, { on: true, pos: bike.from, t, gone: 0 }); auto.next = t + 9000; } else if (t > auto.next) { auto.on = true; auto.way = Math.random() < 0.45 ? 1 : -1; auto.art = Math.random() < 0.5 ? 0 : 2; auto.y = auto.way > 0 ? -420 : 560; auto.t = t; } }
  else if (t - beat.car > 32) { const was = carBox(), n = Math.min(8, Math.round((t - Math.max(auto.t, beat.car)) * 0.07 / 2)) * 2 || 2; beat.car = t; auto.y += n * auto.way; const is = carBox(), end = auto.way > 0 ? auto.y > 560 : auto.y < -420; if (end) { auto.on = false; auto.next = t + 5000 + Math.random() * 9000; }
    outPart({ x: Math.min(is.x, was.x), y: Math.min(is.y, was.y), w: is.w + Math.abs(is.sx - was.sx), h: is.h + Math.abs(is.sy - was.sy) }); }
}
if (!SNOW) { // a tile of rain
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 160; for (let i = 0; i < 150; i++) { const x = noise(i, 2) * 160 | 0, y = noise(i, 7) * 160 | 0, n = 3 + noise(i, 4) * 4 | 0; g.fillStyle = `rgba(150,190,230,${0.18 + noise(i, 5) * 0.24})`; for (let k = 0; k < n; k++) g.fillRect(x, (y + k) % 160, 1, 1); } rainy.style.backgroundImage = `url(${c.toDataURL()})`;
} else for (const [el, count, seed] of [[rainy, 130, 2], [flurry, 26, 40]]) { // tiles of snow, which slide down for ever without any help from here
  const c = document.createElement('canvas'), g = c.getContext('2d'), n = 160; c.width = c.height = n;
  for (let i = 0; i < count; i++) { const x = noise(i, seed) * n | 0, y = noise(i, seed + 5) * n | 0, big = noise(i, seed + 9) > 0.62; g.fillStyle = `rgba(250,252,255,${0.55 + noise(i, seed + 3) * 0.4})`; g.fillRect(x, y, big ? 2 : 1, big ? 2 : 1); }
  el.style.backgroundImage = `url(${c.toDataURL()})`;
}
