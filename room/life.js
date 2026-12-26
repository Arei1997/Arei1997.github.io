// What goes on in the room by itself: the lights coming on, the day the figure has, the cat, the view and the small things.
// Every bit of it stops when motion is off, and the figure's own plans stop as soon as the visitor does something.

// ---------- the view from the window ----------
const PANE = []; for (let i = 0; i < W * H; i++) if (kind[i] === 6 && (EDGE[i] & 3) < 2) { const sx = i % W + 0.5 - ox, sy = Math.floor(i / W) + 0.5 - oy, y = -7 - sx, z = -7 - sy - sx / 2; PANE.push([i, Math.floor(D.WINDOW.y1 - y), Math.floor(D.WINDOW.z1 - z)]); }
const noise = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const VIEWS = {
  day: { sky: ['#8fc4dd', '#a9d3e2', '#c6e2e6', '#deebe4'], far: '#c4d8ea', near: '#eef4fb', cloud: '#ffffff' },
  dusk: { sky: ['#4b4a7e', '#84578a', '#cf6f70', '#efa062', '#f7cd86'], far: '#9a6a98', near: '#c98db0', cloud: '#e98f7c' },
  night: { sky: ['#17243f', '#1f3154', '#2b4469', '#38567f'], far: '#31476e', near: '#4a648f', cloud: '#2d4263' },
  rain: { sky: ['#1a222f', '#222c3b', '#2b3747', '#354253'], far: '#33455c', near: '#4c6078', cloud: '#2a3545' },
};
if (!SNOW) for (const [k, far, near] of [['day', '#8fb594', '#6d9a76'], ['dusk', '#5a4a6e', '#3a3452'], ['night', '#1c2c40', '#141f2e'], ['rain', '#1a2430', '#121a24']]) Object.assign(VIEWS[k], { far, near }); // green hills
const viewNow = new Uint32Array(PANE.length); let viewAt = -1, viewSky = '';
function drawView(t) {
  const n = moving ? Math.floor(t / 90) : 40; if (n === viewAt && viewSky === want.sky) return; viewAt = n; viewSky = want.sky;
  const V = VIEWS[want.sky], sky = V.sky.map(u32), far = u32(V.far), near = u32(V.near), cloud = u32(V.cloud), wet = want.sky === 'rain', dark = wet || want.sky === 'night', s = n * 0.09;
  const plane = n % 620, px0 = plane * 0.32 - 6, py0 = 9 - plane * 0.02;
  PANE.forEach(([, u, v], k) => {
    const h1 = 31 + 3.2 * Math.sin(u / 9 + 2) + 1.4 * Math.sin(u / 3.3), h2 = 37 + 2.4 * Math.sin(u / 7) + Math.sin(u / 2.3); let c;
    if (v > h2) c = dark && v > h2 + 1 && noise(u, v) > 0.975 && noise(u + (n >> 6), v * 3) > 0.25 ? 0xff6fc4f2 : near;
    else if (v > h1) c = dark && noise(u * 3, v) > 0.985 ? 0xff5aa8d8 : far;
    else {
      const g = (v / 32) * sky.length + ((u + v) % 2 ? 0.25 : -0.25); c = sky[Math.max(0, Math.min(sky.length - 1, Math.floor(g)))];
      if (want.sky === 'dusk') { const d = Math.hypot(u - 34, v - 27); if (d < 5.5) c = 0xff9fe6ff; else if (d < 7.5 && (u + v) % 2) c = 0xff8cc4f8; }
      if (want.sky === 'night') { const d = Math.hypot(u - 41, v - 9), q = noise(u * 7, v * 13); if (d < 4.4) c = Math.hypot(u - 43, v - 8) < 3.7 ? c : 0xffcfeaf2; else if (q > 0.976) c = noise(u, (n >> 3) + v) > 0.18 ? (q > 0.99 ? 0xffe6f2f6 : 0xffb09a86) : c; }
      for (const [x0, y0, r, q] of [[8, 9, 5, 0.6], [44, 15, 4, 0.42], [70, 6, 6, 0.75]]) { const x = ((x0 + s * q) % 84) - 14, a = (u - x) / (r * 1.9), b = (v - y0) / (r * 0.55); if (a * a + b * b < 1 || ((u - x - r) / r) ** 2 + ((v - y0 + r * 0.35) / (r * 0.62)) ** 2 < 1) c = v > y0 + r * 0.2 && (u + v) % 2 ? sky[Math.min(sky.length - 1, 2)] : cloud; }
      if (want.sky === 'night' && Math.abs(v - Math.round(py0)) < 1 && Math.abs(u - Math.round(px0)) < 1) c = (n >> 3) % 2 ? 0xff5a62ff : 0xffe8e8e8;
    }
    if (wet && !SNOW) { const q = noise(u, 5), y = (n * (2.4 + q * 1.4) + q * 90) % 60; if (q > 0.45 && v > y - 4 && v < y) c = 0xff9a8672; else if (noise(u * 2, v * 5) > 0.985) c = 0xffa8927c; }
    else if (wet) { const q = noise(u + Math.round(Math.sin(n * 0.05 + v * 0.2)), 5), y = (n * (0.5 + q * 0.5) + q * 190) % 60; if (q > 0.4 && Math.abs(v - Math.round(y)) < 1) c = 0xfffaf2e8; }
    viewNow[k] = c >>> 0;
  });
}

// ---------- the cat ----------
const CAT = { sit: 0, blink: 4, sleep: 9, bow: 11, wash: 13, purr: 15, walk: 16 }, CS = D.cat;
const REST = { rug: [104, 136], lamp: [188, 66], piano: [70, 178], desk: [58, 104], chair: [181, 112, 20] };
const cat = { x: 104, y: 136, z: 0, dir: 0, at: 'rug', state: 'sit', path: [], next: 9000, twitch: 2000, look: 0, purr: 0, step: 0, lit: null };
const catFree = (x, y) => free(x, y) && Math.hypot(x - me.x, y - me.y) > 15;
function catTo(name, spot = REST[name]) {
  if (cat.z) { cat.hop = { x0: cat.x, y0: cat.y, z0: cat.z, x1: 181, y1: 134, z1: 0, t: now, then: () => catTo(name, spot) }; cat.dir = 0; return; }
  const front = name === 'chair' ? [181, 134] : spot; cat.path = route(cat.x, cat.y, front[0], front[1]); cat.at = name; cat.state = 'walk';
}
const settle = (stay) => { cat.state = cat.at === 'chair' || (cat.at === 'lamp' && Math.random() < 0.6) ? 'sleep' : 'sit'; cat.next = now + (stay ?? 9000 + Math.random() * 12000) * (cat.state === 'sleep' ? 1.8 : 1); };
const sitsThere = () => me.goal === 2 || (me.seat && me.seatOf === 2);
function catStep(dt) {
  if (!moving) return;
  if (cat.hop) { const h = cat.hop, q = Math.min(1, (now - h.t) / 380); cat.x = h.x0 + (h.x1 - h.x0) * q; cat.y = h.y0 + (h.y1 - h.y0) * q; cat.z = h.z0 + (h.z1 - h.z0) * q + Math.sin(q * Math.PI) * 9; cat.step = 1; if (q === 1) { cat.z = h.z1; cat.hop = null; h.then(); } return; }
  if (cat.path.length) {
    let left = (cat.hurry ? 92 : 44) * dt; cat.step += left / 13;
    while (left > 0 && cat.path.length) { const [x, y] = cat.path[0], d = Math.hypot(x - cat.x, y - cat.y); if (d <= left) { cat.x = x; cat.y = y; left -= d; cat.path.shift(); } else { cat.dir = heading(x - cat.x, y - cat.y); cat.x += (x - cat.x) / d * left; cat.y += (y - cat.y) / d * left; left = 0; } }
    if (!cat.path.length) { cat.hurry = false; if (cat.at === 'chair') { if (sitsThere()) { cat.at = 'floor'; settle(); } else { cat.dir = 4; cat.hop = { x0: cat.x, y0: cat.y, z0: 0, x1: 181, y1: 112, z1: 20, t: now, then: () => settle(24000) }; } } else settle(); }
    return;
  }
  if (cat.at === 'chair' && sitsThere()) { catTo('rug'); return; } // gives up the armchair
  if (!cat.z && me.walking && cat.purr < now && Math.hypot(cat.x - me.x, cat.y - me.y) < 15) { // gets out from under somebody's feet
    const far = ['rug', 'lamp', 'piano', 'desk'].filter((k) => Math.hypot(REST[k][0] - me.x, REST[k][1] - me.y) > 34).sort((a, b) => Math.hypot(REST[a][0] - cat.x, REST[a][1] - cat.y) - Math.hypot(REST[b][0] - cat.x, REST[b][1] - cat.y))[0]; cat.hurry = true; catTo(far ?? 'rug'); return;
  }
  if (now < cat.next || cat.purr > now) return;
  if (cat.state === 'sleep') { cat.state = 'bow'; cat.next = now + 1500; return; } // a stretch before anything else
  if (cat.state === 'sit' && Math.random() < 0.3) { cat.state = 'wash'; cat.next = now + 3400; return; }
  if (cat.state === 'wash') { settle(4000); return; }
  if (!me.walking && !me.seat && Math.random() < 0.4) { const spots = [[20, 8], [8, 20], [-18, 10], [10, -18], [22, -4], [-4, 22]].map(([a, b]) => [me.x + a, me.y + b]).filter(([x, y]) => free(x, y)); if (spots.length) { catTo('friend', spots[Math.floor(Math.random() * spots.length)]); return; } }
  const to = Object.keys(REST).filter((k) => k !== cat.at && !(k === 'chair' && sitsThere()) && (k === 'chair' || catFree(...REST[k]))); catTo(to[Math.floor(Math.random() * to.length)] ?? 'rug');
}
function catFrame(t) {
  if (cat.hop) return CAT.walk + cat.dir * 4 + 1;
  if (cat.path.length) return CAT.walk + cat.dir * 4 + (Math.floor(cat.step * 4) & 3);
  if (cat.purr > t) return cat.state === 'sleep' ? CAT.sleep + (Math.floor(t / 260) & 1) : Math.floor(t / 300) & 1 ? CAT.purr : CAT.blink;
  if (cat.state === 'sleep') return CAT.sleep + (moving ? Math.floor(t / 1500) & 1 : 0);
  if (cat.state === 'bow') return CAT.bow + (cat.next - t < 1050 && cat.next - t > 350 ? 1 : 0);
  if (cat.state === 'wash') return CAT.wash + (Math.floor(t / 330) & 1);
  if (!moving) return 0;
  if (t > cat.twitch) { const r = Math.random(); cat.act = r < 0.35 ? 'blink' : r < 0.7 ? 'tail' : r < 0.82 ? 'left' : r < 0.94 ? 'right' : 'ear'; cat.t0 = t; cat.twitch = t + 1800 + Math.random() * 3600; }
  const q = t - (cat.t0 ?? -1e9);
  if (cat.act === 'blink' && q < 170) return 4; if (cat.act === 'tail' && q < 1300) return [2, 3, 2, 0, 2, 3, 3, 2][Math.floor(q / 165)] ?? 0;
  if (cat.act === 'left' && q < 1700) return 5; if (cat.act === 'right' && q < 1700) return 6; if (cat.act === 'ear' && q < 420) return Math.floor(q / 105) % 2 ? 0 : 8;
  return Math.floor(t / 1100) % 2;
}
function stroke() { cat.purr = now + 2600; cat.next = Math.max(cat.next, now + 4000); if (cat.path.length && !cat.hop) { cat.path = []; cat.at = 'floor'; cat.state = 'sit'; cat.hurry = false; } for (let i = 0; i < 3; i++) spark('heart', cat.x - cat.y + (i - 1) * 5, (cat.x + cat.y) / 2 - cat.z - 24, i * 420); dirty = true; }

// ---------- the figure's day ----------
SPOTS[16] = [43, 99, -1, 0]; // at the desk, looking out
const DOES = { 1: 'type', 2: 'read', 3: 'low', 4: 'low', 5: 'high', 6: 'high', 7: 'type', 9: 'low' }, POSE = { type: 12, read: 14, high: 16, low: 18, wave: 20 };
const plan = { last: performance.now(), wait: 4200, until: 0, list: [], on: false, since: 0, wave: 0 }; // the first plan comes soon after the wave
const busy = () => { plan.last = now; plan.wait = 11000; if (plan.on) { plan.on = false; if (me.path.length || me.goal) { me.path = []; me.goal = 0; } } };
addEventListener('pointerdown', busy, true); addEventListener('keydown', busy, true);
function planStep() {
  const at = me.seat ? me.seatOf : !me.walking && !me.goal ? me.stood : 0; // where something is being done, if anywhere
  if (at !== plan.at) { plan.at = at; plan.since = now; if (at === 5) board = false; }
  patch('book', at === 6); patch('drawer', at === 4); if (at === 5 && now - plan.since > 1900) board = true;
  if (!moving || opened || bout.on || keys.size || me.goal || me.path.length || playing) return;
  if (now - plan.last < plan.wait || (plan.on && now < plan.until)) return;
  if (!plan.list.length) plan.list = [1, 7, 2, 5, 6, 16, 4, 3].map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  const t = plan.list.shift(); if (t === at) return; plan.on = true; led = false; walkTo(t, true); plan.until = Infinity;
}
function poseOf(t) {
  if (plan.wave > t && !me.walking) return POSE.wave + (Math.floor(t / 190) & 1);
  const does = DOES[plan.at], k = t - plan.since;
  if (does === 'read') return moving && Math.floor(t / 1100) % 2 ? 15 : 14;
  if (does && moving && !me.walking && !me.goal && k > 250 && (k % 3400 < 2300)) return POSE[does] + (Math.floor(t / (does === 'high' ? 240 : 150)) & 1);
  if (does && does !== 'type' && !me.walking && !me.goal) return POSE[does];
  return me.seat ? (moving && Math.floor(t / 900) % 2 ? 11 : 10) : me.walking && !reduce.matches ? 2 + (Math.floor(me.phase) % 8) : moving && Math.floor(t / 1000) % 2 ? 1 : 0;
}

// ---------- small things that float: hearts, notes, steam and dust ----------
const GLYPH = { heart: ['.#.#.', '#####', '#####', '.###.', '..#..'], note: ['..##.', '..#.#', '..#..', '###..', '###..'] }, TINT = { heart: '#e5484d', note: '#f3efdf' }, sparks = [];
const spark = (g, x, y, wait = 0, c = TINT[g]) => { if (sparks.length < 24) sparks.push({ g, x: x + ox, y: y + oy, t: now + wait, c: u32(c) }); };
const glow = (i, r, g, b) => { const v = px[i]; px[i] = (0xff000000 | (Math.min(255, (v >> 16 & 255) + b) << 16) | (Math.min(255, (v >> 8 & 255) + g) << 8) | Math.min(255, (v & 255) + r)) >>> 0; };
const MOTES = Array.from({ length: 16 }, (_, i) => [noise(i, 1), noise(i, 2), noise(i, 3), noise(i, 4)]);
const at3 = (x, y, z) => { const i = Math.round((x + y) / 2 - z + oy) * W + Math.round(x - y + ox); return i >= 0 && i < W * H && dT[i] < z ? i : -1; };
function floating(t) {
  if (moving) {
    for (const [x, y, z] of [[31, 97, 36], [135, 106, 29]]) for (let k = 0; k < 9; k++) { const h = (t * 0.005 + k * 1.7) % 15, i = at3(x + 1.6 * Math.sin(h * 0.55 + t * 0.0011 + y), y - 1.6 * Math.sin(h * 0.55 + t * 0.0011 + y), z + h), v = 46 * (1 - h / 15); if (i >= 0) { glow(i, v, v, v); if (h < 8) glow(i + 1, v * 0.5, v * 0.5, v * 0.5); } }
    const lamp = mix.on[0], sun = mix.s, [sx, sy, sz] = D.SUN;
    MOTES.forEach(([a, b, c, d], n) => {
      const u = (c + t * 0.000012 * (1 + d)) % 1, w = 0.5 + 0.5 * Math.sin(t * 0.0013 * (1 + a) + n); let i = -1;
      if (lamp > 0.3 && !(sun > 0.5 && n % 2)) { const r = 9 + 30 * Math.sqrt(a), g = b * 6.283 + t * 0.00007; i = at3(206 + r * Math.cos(g), 84 + r * Math.sin(g), 14 + u * 60); if (i >= 0) glow(i, 58 * w * lamp, 48 * w * lamp, 24 * w * lamp); }
      else if (sun > 0.3) { const s = 14 + u * 86; i = at3(-sx * s, 62 + a * 44 - sy * s, 72 + b * 32 - sz * s); if (i >= 0) glow(i, 60 * w * sun, 52 * w * sun, 32 * w * sun); }
    });
  }
  for (let k = sparks.length - 1; k >= 0; k--) {
    const s = sparks[k], q = (t - s.t) / 1500; if (q < 0) continue; if (q >= 1) { sparks.splice(k, 1); continue; }
    const X = Math.round(s.x + 2 * Math.sin(q * 7 + k)), Y = Math.round(s.y - q * 20);
    GLYPH[s.g].forEach((r, j) => { for (let i = 0; i < 5; i++) { const o = (Y + j) * W + X + i; if (r[i] !== '#' || o < 0 || o >= W * H || (q > 0.7 && (i + j) % 2)) continue; px[o] = s.c; } });
  }
}

// ---------- things to touch. None of these is a section: they only do something small in the room ----------
let ac = null; const audio = () => { ac ??= new (window.AudioContext ?? window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; };
const wave = (secs, fn) => { const c = audio(), b = c.createBuffer(1, Math.ceil(c.sampleRate * secs), c.sampleRate); fn(b.getChannelData(0), c.sampleRate); return b; };
const sound = (b, at = 0, gain = 0.2) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = gain; s.connect(g).connect(ac.destination); s.start(ac.currentTime + at); };
const string = (f, hot) => wave(1.8, (d, sr) => { // a plucked string: a burst of noise going round and round, losing its edge
  const n = Math.round(sr / f), ring = new Float32Array(n).map(() => Math.random() * 2 - 1); for (let k = 0; k < (hot ? 1 : 3); k++) for (let i = 0; i < n; i++) ring[i] = (ring[i] + ring[(i + 1) % n]) / 2;
  for (let i = 0, p = 0; i < d.length; i++) { const q = (p + 1) % n, v = ring[p]; ring[p] = (v + ring[q]) * 0.4985; p = q; d[i] = (hot ? Math.tanh(v * 5) * 0.42 : v) * Math.min(1, (d.length - i) / 4000); }
});
const quiet = (fn) => { try { fn(); } catch {} }; // no sound is no reason to stop
function strum(electric) { const a = electric ? -21 : -41; for (let i = 0; i < 3; i++) spark('note', a + (i - 1) * 6, -56, i * 170); quiet(() => { audio(); (electric ? [82.4, 123.5, 164.8, 207.7] : [98, 123.5, 146.8, 196, 246.9, 392]).forEach((f, i) => sound(string(f, electric), i * (electric ? 0.012 : 0.034), 0.17)); }); }
const pressed = {};
function pianoKey(q) { pressed[q] = now + 260; spark('note', 28 - 191 + q * 3, 84); dirty = true; quiet(() => { const f = 261.63 * 2 ** (([0, 2, 4, 5, 7, 9, 11][q % 7] + 12 * Math.floor(q / 7)) / 12); sound(wave(1.6, (d, sr) => { for (let i = 0; i < d.length; i++) { const t = i / sr; let v = 0; for (let h = 1; h < 6; h++) v += Math.sin(6.2832 * f * h * t) * Math.exp(-t * (2.2 + h * 1.4)) / h ** 1.5; d[i] = v * Math.min(1, t * 300) * Math.min(1, (d.length - i) / 2000); } }), 0, 0.16); }); }
const beams = []; for (let i = 0; i < W * H; i++) if (kind[i] === 9) beams.push(i); let flash = -1e9;
function headlights(t) { // pop, pop, then a slow fade
  const q = t - flash; if (q > 2300) return; const v = q < 160 ? 1 : q < 320 ? 0 : q < 480 ? 1 : q < 620 ? 0.1 : Math.max(0, 1 - (q - 1500) / 800); if (!v) return;
  const near = new Map(); for (const b of beams) for (let j = -9; j <= 11; j++) for (let i = -9; i <= 14; i++) { const d = Math.hypot(i * 0.8, j) / 11; if (d < 1) near.set(b + j * W + i, Math.max(near.get(b + j * W + i) ?? 0, (1 - d) ** 1.6)); }
  for (const [i, k] of near) glow(i, 190 * k * Math.min(1, v), 170 * k * Math.min(1, v), 100 * k * Math.min(1, v)); for (const b of beams) px[b] = 0xffe8fcff;
}
const NEXT = { day: 'dusk', dusk: 'night', night: 'rain', rain: 'day' };
const touch = {
  sky() { want.sky = NEXT[want.sky]; want.lamp = [null, null]; relight(600); say({ day: 'Morning light', dusk: 'Sunset', night: 'Night', rain: SNOW ? 'A snowy night' : 'A rainy night' }[want.sky]); },
  floor() { want.lamp[0] = !(goal().on[0] > 0.3); relight(140); }, desk() { want.lamp[1] = !(goal().on[1] > 0.3); relight(140); },
  car() { flash = now; dirty = true; }, acoustic() { strum(false); }, electric() { strum(true); }, cat: stroke,
};
/** The white key under the pointer, or right beside it; -1 for none. */
const keyAt = (x, y) => { for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]]) { const k = kind[(y + j) * W + x + i]; if (k >= 10 && k < 26) return k - 10; } return -1; };
/** What small thing is under the pointer, within R pixels. */
function toyAt(x, y, R) {
  if (catBox && x >= catBox[0] - R && x <= catBox[2] + R && y >= catBox[1] - R && y <= catBox[3] + R && !(!cat.z && idAt(x, y, 0) && 2 * (y - oy + T[y * W + x]) > cat.x + cat.y + 4)) return 'cat'; // but not through something that stands in front of it
  for (let r = 0; r <= R; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= W || b >= H) continue; const q = b * W + a, k = kind[q];
    if (k === 6 || k === 26) return 'sky'; if (k === 4 || k === 8) return 'floor'; if (k === 5 || k === 7) return 'desk'; if (rawId[q] === D.ID.car) return 'car'; if (rawId[q] === D.ID.guitars) return a - ox < -31 ? 'acoustic' : 'electric';
  }
  return '';
}

// ---------- the lights come on ----------
let opening = null, screens = [1, 1]; // the monitor and the television, off until their turn
function enter() {
  const g = goal(); outTo(want.sky, 0); opening = { t: now, g, done: -1 }; Object.assign(mix, g, { a: g.a * 0.5, s: 0, on: [0, 0, 0, 0] }); screens = [0, 0]; clean(); light(SOLID); me.dir = 3; plan.wave = 0;
}
function openStep() {
  const q = now - opening.t, n = Math.floor(q / 45); if (n === opening.done) return; opening.done = n; const g = opening.g, up = (t0, ms) => Math.max(0, Math.min(1, (q - t0) / ms)), tube = (t0) => (q < t0 ? 0 : q < t0 + 60 ? 0.7 : q < t0 + 120 ? 0.15 : 1);
  screens = [q > 160 ? 1 : 0, q > 330 ? 1 : 0]; mix.on = [g.on[0] * tube(820), g.on[1] * tube(560), g.on[2] * screens[0], g.on[3] * screens[1]]; mix.a = g.a * (0.5 + 0.5 * up(150, 850)); mix.s = g.s * up(300, 750);
  light(SOLID); dirty = true;
  if (q > 700 && me.dir !== 7 && !me.path.length && !me.goal && !opened) me.dir = Math.min(7, 3 + Math.floor((q - 700) / 75));
  if (q > 1150) { opening = null; screens = [1, 1]; relight(0); if (!opened && !me.goal && !me.path.length) { me.dir = 7; plan.wave = now + 2100; } plan.last = now; }
}
const TUBE = [1, 0.8, 1, 1.25, 1, 0.85, 0.95, 1.3, 1.05, 0.8, 1, 1.25, 0.95, 0.85]; let tubeAt = -1;
function lifeStep(dt) {
  if (opening) { if (moving) openStep(); else { opening = null; screens = [1, 1]; relight(0); me.dir = 7; } }
  else if (fade) { const n = Math.min(1, (now - fade.t) / fade.ms), k = Math.floor(n * 9); if (k !== fade.done) { fade.done = k; for (const p in mix) mix[p] = lerp(fade.from[p], fade.to[p], k / 9); clean(); light(SOLID); dirty = true; } if (n === 1) fade = null; }
  else if (moving && !bout.on && tv !== tubeAt) { tubeAt = tv; const was = mix.on[3]; mix.on[3] = was * TUBE[tv]; light(TVLIT); mix.on[3] = was; } // the television plays on the floor
  catStep(dt); planStep(); streetStep(now);
  if (plan.at === 7 && moving && now > (plan.note ?? 0)) { plan.note = now + 1300; spark('note', 26 - 168 + (Math.random() - 0.5) * 26, 70); }
}
