// The street round the room (drawn by outside.mjs). Every pixel is a number and each sky is a table of colours, so the whole picture
// is coloured once per sky. After that only small rectangles are redrawn: a car, a cloud, smoke, a window. Uses D, room, moving and u32 from page.html.
const O = D.out, OW = O.W, OH = O.H, OX = O.ox - D.ox, OY = O.oy - D.oy; // where the room's picture lies within this one
const SKYS = ['day', 'dusk', 'night', 'rain'], DYES = O.pal.map((s) => Uint32Array.from({ length: 256 }, (_, i) => u32('#' + (s.substr(i * 6, 6) || '000000')))), OID = O.id;
const ocls = (() => { const of = new Map(); DYES[2].forEach((c, i) => { if (i * 6 < O.pal[2].length) of.set(c, i); }); const p = new Uint32Array(street.data.buffer), a = new Uint8Array(p.length); let last = 0, n = 0; for (let i = 0; i < a.length; i++) { if (p[i] !== last) { last = p[i]; n = of.get(last) ?? 0; } a[i] = n; } return a; })();
const AIR = new Uint8Array(256), ROADS = new Uint8Array(256); for (const c of O.air) AIR[c] = 1; for (const c of O.road) ROADS[c] = 1;
const nearer = new Uint8Array(OW * OH), panes = O.state.map((v) => ({ v, on: v > 0, px: [], x0: 1e9, y0: 1e9, x1: 0, y1: 0 })), wagons = [0, 1, 2, 3].map(() => new Uint8Array(O.CW * O.CH));
for (let i = 0; i < OW * OH; i++) {
  const w = yard.data[i * 4], x = i % OW, y = i / OW | 0; nearer[i] = yard.data[i * 4 + 1]; if (y < O.CH && x < O.CW * 4) wagons[x / O.CW | 0][y * O.CW + x % O.CW] = yard.data[i * 4 + 2];
  if (w) { const p = panes[w - 1]; p.px.push(i); p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x); p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y); }
}
const ocv = document.createElement('canvas'), oart = document.createElement('canvas'), og = ocv.getContext('2d'), oag = oart.getContext('2d'), rainy = document.createElement('div');
ocv.id = 'out'; ocv.ariaHidden = 'true'; rainy.className = 'rain'; room.append(ocv, rainy);
const lane = { x: 0, y: 0, w: 1, h: 1, k: 1, cols: null, rows: null, img: null, px: null }, odye = new Uint32Array(256);
let osky = '', ofade = null;

function outFit(S, css) { // cut out the part of the picture that the window shows
  const st = $('.stage').getBoundingClientRect(), r = room.getBoundingClientRect(), x = Math.floor((st.left - r.left) / css) + OX - 1, y = Math.floor((st.top - r.top) / css) + OY - 1;
  lane.x = x; lane.y = y; lane.w = Math.ceil(st.width / css) + 3; lane.h = Math.ceil(st.height / css) + 3; lane.k = Number.isInteger(S) ? 1 : Math.ceil(S);
  const turn = (v, n) => { const m = ((v % (2 * n)) + 2 * n) % (2 * n); return m < n ? m : 2 * n - 1 - m; }; // past its sides the street carries on, mirrored
  lane.cols = Int32Array.from({ length: lane.w }, (_, i) => turn(x + i, OW)); lane.rows = Int32Array.from({ length: lane.h }, (_, j) => { const v = y + j; return v < 0 ? ((v % 4) + 4) % 4 : v < OH ? v : OH - 1 - (v - OH) % 24; });
  oart.width = lane.w; oart.height = lane.h; ocv.width = lane.w * lane.k; ocv.height = lane.h * lane.k; og.imageSmoothingEnabled = false; lane.img = oag.createImageData(lane.w, lane.h); lane.px = new Uint32Array(lane.img.data.buffer);
  Object.assign(ocv.style, { left: (x - OX) * css + 'px', top: (y - OY) * css + 'px', width: lane.w * css + 'px', height: lane.h * css + 'px', imageRendering: lane.k === 1 ? 'pixelated' : 'auto' });
  Object.assign(rainy.style, { left: (x - OX) * css + 'px', top: (y - OY - 64) * css + 'px', width: lane.w * css + 'px', height: (lane.h + 64) * css + 'px', backgroundSize: 64 * css + 'px' }); rainy.style.setProperty('--fall', 64 * css + 'px');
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
const carBox = () => { const x = (auto.way > 0 ? O.lanes.down : O.lanes.up), sx = x - auto.y + O.ox, sy = Math.floor((x + auto.y) / 2) + 84 + O.oy; return { x: sx - 120, y: sy - 62, w: 230, h: 126, sx, sy, lx: x }; };
function drawAuto(q) {
  const b = carBox(), sx = b.sx, sy = b.sy, dim = osky !== 'day';
  if (dim) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { // the light it throws on the road ahead
    const X = b.x + i, Y = b.y + j; if (X < 0 || Y < 0 || X >= OW || Y >= OH) continue; const c = Y * OW + X; if (!ROADS[ocls[c]] || nearer[c]) continue;
    const u = X - O.ox + 0.5, v = Y - O.oy - 84 + 0.5, wx = v + u / 2 - b.lx, wy = (v - u / 2 - auto.y) * auto.way - 38; if (wy < 0 || wy > 62 || Math.abs(wx) > 9 + wy * 0.16) continue;
    if (1 - wy / 62 > ((X & 1) * 2 + ((X ^ Y) & 1) + 0.5) / 4) plot(X, Y, odye[OID.pool], q);
  }
  const a = wagons[auto.art + (auto.way > 0 ? 0 : 1)]; for (let j = 0; j < O.CH; j++) for (let i = 0; i < O.CW; i++) { const c = a[j * O.CW + i]; if (!c) continue; const X = sx - 48 + i, Y = sy - 50 + j; if (X < 0 || Y < 0 || X >= OW || Y >= OH || nearer[Y * OW + X]) continue; plot(X, Y, odye[c - 1], q); }
}
function drawCloud(c, q) { const X0 = Math.round(c.x) - 160; for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) { const m = c.m[j * c.w + i], X = X0 + i, Y = c.y + j; if (!m || X < 0 || X >= OW || !AIR[ocls[Y * OW + X]]) continue; plot(X, Y, odye[m === 2 ? OID.cloud : OID.cloud2], q); } }
function drawSmoke(s, q) { if (osky === 'rain') return; const t = lane.t / 1000 + s.n * 7.3; for (let k = 0; k < 7; k++) { const a = ((t * 0.16 + k / 7) % 1), r = a > 0.75 ? 3.4 - (a - 0.75) * 11 : 1 + a * 3.2, X = Math.round(s.x + a * a * 15 + Math.sin(a * 9 + s.n) * 1.4), Y = Math.round(s.y - a * 26); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= r * r) plot(X + i, Y + j, odye[OID.smoke], q); } }
const smokeBox = (s) => ({ x: s.x - 6, y: s.y - 32, w: 30, h: 36 });
const cross = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
function outPart(b) { // one rectangle, given in the picture's own pixels
  const x = Math.max(0, Math.floor(b.x - lane.x)), y = Math.max(0, Math.floor(b.y - lane.y)), w = Math.min(lane.w, Math.ceil(b.x + b.w - lane.x)) - x, h = Math.min(lane.h, Math.ceil(b.y + b.h - lane.y)) - y; if (w <= 0 || h <= 0) return;
  const q = { x, y, w, h }, wide = { x: x + lane.x, y: y + lane.y, w, h };
  for (let j = y; j < y + h; j++) { const r = lane.rows[j] * OW; for (let i = x, o = j * lane.w + x; i < x + w; i++, o++) lane.px[o] = odye[ocls[r + lane.cols[i]]]; }
  for (const c of clouds) if (cross(wide, { x: c.x - 160, y: c.y, w: c.w, h: c.h })) drawCloud(c, q);
  for (const s of smokes) if (cross(wide, smokeBox(s))) drawSmoke(s, q);
  if (auto.on && cross(wide, carBox())) drawAuto(q);
  oag.putImageData(lane.img, 0, 0, x, y, w, h); og.drawImage(oart, x, y, w, h, x * lane.k, y * lane.k, w * lane.k, h * lane.k);
}
const outAll = () => outPart({ x: lane.x, y: lane.y, w: lane.w, h: lane.h });
function outTo(sky, ms) { // the street goes over to another sky together with the room
  if (sky === osky) return; root.dataset.sky = sky; const to = DYES[SKYS.indexOf(sky)]; osky = sky; rainy.classList.toggle('on', sky === 'rain');
  if (ms && moving) { ofade = { from: odye.slice(), to, t: now, ms, done: 0 }; return; } ofade = null; odye.set(to); if (lane.px) outAll();
}
const mixed = (a, b, q) => { let v = 0xff000000; for (const s of [0, 8, 16]) { const p = a >>> s & 255; v |= Math.round(p + ((b >>> s & 255) - p) * q) << s; } return v >>> 0; };
const beat = { cloud: 0, smoke: 0, car: 0, pane: 4000 };
function streetStep(t) {
  if (ofade) { const q = Math.min(1, (t - ofade.t) / ofade.ms), k = Math.floor(q * 9); if (k !== ofade.done) { ofade.done = k; for (let i = 0; i < 256; i++) odye[i] = mixed(ofade.from[i], ofade.to[i], k / 9); outAll(); } if (q === 1) ofade = null; return; }
  if (!moving || opening || (narrow() && scrollY > $('.stage').offsetHeight)) return; lane.t = t;
  if (t - beat.cloud > 420) { beat.cloud = t; for (const c of clouds) { const was = Math.round(c.x); c.x += c.v * 0.5; if (c.x > OW + 170) c.x = 0; const is = Math.round(c.x); if (is !== was) outPart({ x: Math.min(is, was) - 160, y: c.y, w: c.w + Math.abs(is - was), h: c.h }); } }
  if (t - beat.smoke > 170) { beat.smoke = t; if (osky !== 'rain') for (const s of smokes) outPart(smokeBox(s)); }
  if (t > beat.pane) { // somebody goes upstairs: one light at a time
    beat.pane = t + 1400 + Math.random() * 3600; const p = osky !== 'day' && panes[Math.floor(Math.random() * panes.length)];
    if (p) { p.on = !p.on; const c = p.on ? OID['lit' + (p.v || 1 + (p.px.length & 1))] : OID.glass; for (const i of p.px) ocls[i] = c; outPart({ x: p.x0, y: p.y0, w: p.x1 - p.x0 + 1, h: p.y1 - p.y0 + 1 }); }
  }
  if (!auto.on) { if (t > auto.next) { auto.on = true; auto.way = Math.random() < 0.45 ? 1 : -1; auto.art = Math.random() < 0.5 ? 0 : 2; auto.y = auto.way > 0 ? -420 : 560; auto.t = t; } }
  else if (t - beat.car > 32) { const was = carBox(), n = Math.min(4, Math.round((t - Math.max(auto.t, beat.car)) * 0.07 / 2)) * 2 || 2; beat.car = t; auto.y += n * auto.way; const is = carBox(), end = auto.way > 0 ? auto.y > 560 : auto.y < -420; if (end) { auto.on = false; auto.next = t + 5000 + Math.random() * 9000; }
    outPart({ x: Math.min(is.x, was.x), y: Math.min(is.y, was.y), w: is.w + Math.abs(is.sx - was.sx), h: is.h + Math.abs(is.sy - was.sy) }); }
}
{ // a tile of rain, which slides down for ever without any help from here
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; for (let i = 0; i < 26; i++) { const x = noise(i, 2) * 64 | 0, y = noise(i, 7) * 64 | 0, n = 3 + noise(i, 4) * 4 | 0; g.fillStyle = `rgba(150,176,204,${0.16 + noise(i, 5) * 0.22})`; for (let k = 0; k < n; k++) g.fillRect(x, (y + k) % 64, 1, 1); } rainy.style.backgroundImage = `url(${c.toDataURL()})`;
}
