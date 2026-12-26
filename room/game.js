// The fight on the television, playable: two rounds to win against the computer. All of it is drawn here.
// `newFight`, `stepFight` and `drawFight` know nothing about the page. One step is a sixtieth of a second.
export const GW = 160, GH = 92, FLOOR = 80;
const MOVES = { // frames before it lands, while it lands and after; how far it reaches and how much it takes
  punch: { up: 5, hit: 4, down: 9, reach: 25, hurt: 8, stun: 15, push: 1.5 },
  kick: { up: 12, hit: 4, down: 22, reach: 30, hurt: 13, stun: 20, push: 2.4 },
};
const fighter = (x, face) => ({ x, face, hp: 100, act: 'idle', t: 0, v: 0, done: false, wins: 0, hold: 0, walk: 0 });
export function newFight(rnd = Math.random) { return { rnd, me: fighter(48, 1), them: fighter(112, -1), round: 1, state: 'ready', t: 0, clock: 40 * 60, flash: 0, plan: { go: 0, block: false, left: 0 } }; }
export function startFight(g) { g.me = fighter(48, 1); g.them = fighter(112, -1); g.round = 1; g.state = 'intro'; g.t = 0; g.clock = 40 * 60; }

function act(f, inp) {
  f.t++;
  const m = MOVES[f.act];
  if (m) { if (f.t >= m.up + m.hit + m.down) { f.act = 'idle'; f.t = 0; } }
  else if (f.act === 'hit') { if (f.t >= f.hold) { f.act = 'idle'; f.t = 0; } }
  else if (inp.punch || inp.kick) { f.act = inp.punch ? 'punch' : 'kick'; f.t = 0; f.done = false; }
  else if (inp.block) { f.act = 'block'; f.t = 0; }
  else { f.act = 'idle'; f.walk = inp.go; f.x += inp.go * (inp.go === f.face ? 0.95 : 0.75); }
  if (f.act !== 'idle') f.walk = 0;
  f.x += f.v; f.v *= 0.82; f.x = Math.max(14, Math.min(GW - 14, f.x));
}
function strike(g, a, b) {
  const m = MOVES[a.act]; if (!m || a.done || a.t < m.up || a.t >= m.up + m.hit || Math.abs(a.x - b.x) > m.reach) return;
  a.done = true; const held = b.act === 'block';
  b.hp = Math.max(0, b.hp - (held ? 1 : m.hurt)); b.v = a.face * m.push * (held ? 0.35 : 1); g.flash = held ? -5 : 6; g.at = [b.x - a.face * 6, a.act === 'kick' ? 24 : 32];
  if (!held) { b.act = 'hit'; b.t = 0; b.hold = m.stun; }
}
function think(g) { // the computer: it looks up a few times a second and is not always paying attention
  const p = g.plan, a = g.them, b = g.me, d = Math.abs(a.x - b.x), r = g.rnd();
  const out = { go: p.go, block: p.block, punch: false, kick: false };
  if (MOVES[b.act] && b.t === 1) { p.same = p.last === b.act ? p.same + 1 : 0; p.last = b.act; } // the same move again and again is easy to read
  if (MOVES[b.act] && b.t === 3 && d < 36 && r < 0.18 + g.round * 0.04 + Math.min(0.68, (p.same || 0) * 0.2)) { p.block = true; p.go = 0; p.left = 20; return { ...out, block: true, go: 0 }; }
  if (MOVES[b.act] && b.t === MOVES[b.act].up + MOVES[b.act].hit + 1 && d < 32 && r < 0.26 + Math.min(0.55, (p.same || 0) * 0.2)) { p.block = false; p.left = 10; return { go: 0, block: false, punch: d < 26, kick: d >= 26 && d < 31, go: d >= 31 ? a.face : 0 }; }
  if (--p.left > 0) return out;
  p.block = false; p.go = 0; p.left = 12 + Math.floor(g.rnd() * 20);
  if (d > 31) p.go = r < 0.8 ? a.face : 0;
  else if (r < 0.3) out.punch = d < 26; else if (r < 0.52) out.kick = true; else if (r < 0.7) p.go = -a.face; else if (r < 0.8) p.block = true;
  return { ...out, go: p.go, block: p.block };
}
export function stepFight(g, inp) {
  g.t++; if (g.flash) g.flash -= Math.sign(g.flash);
  const none = { go: 0 };
  if (g.state === 'intro') { if (g.t > 70) { g.state = 'fight'; g.t = 0; } return; }
  if (g.state === 'down') {
    for (const f of [g.me, g.them]) { const e = f.act === 'down' ? 26 : 14; f.t++; f.x = Math.max(e, Math.min(GW - e, f.x + f.v)); f.v *= 0.9; }
    if (g.t < 110) return;
    if (g.me.wins === 2 || g.them.wins === 2) { g.state = 'over'; g.t = 0; return; }
    const w = [g.me.wins, g.them.wins]; g.me = fighter(48, 1); g.them = fighter(112, -1); [g.me.wins, g.them.wins] = w; g.round++; g.state = 'intro'; g.t = 0; g.clock = 40 * 60; g.plan.left = 0; return;
  }
  if (g.state !== 'fight') { g.me.t++; g.them.t++; return; }
  g.clock--; const ai = think(g); act(g.me, inp ?? none); act(g.them, ai);
  if (g.me.x > g.them.x - 15) { const c = (g.me.x + g.them.x) / 2; g.me.x = c - 7.5; g.them.x = c + 7.5; } // they cannot pass through each other
  for (const f of [g.me, g.them]) f.x = Math.max(14, Math.min(GW - 14, f.x));
  strike(g, g.me, g.them); strike(g, g.them, g.me);
  if (!g.me.hp || !g.them.hp || g.clock <= 0) {
    const won = g.me.hp === g.them.hp ? null : g.me.hp > g.them.hp ? g.me : g.them; g.last = won === g.me ? 'me' : won ? 'them' : 'draw';
    if (won) { won.wins++; const l = won === g.me ? g.them : g.me; won.act = 'win'; won.t = 0; l.act = l.hp ? 'idle' : 'down'; l.t = 0; } else { g.me.act = g.them.act = 'idle'; }
    g.state = 'down'; g.t = 0;
  }
}

const ME = { hair: '#2b2935', lit: '#4b4c69', skin: '#a06c48', beard: '#332a2e', top: '#a33b32', shade: '#74272a', inner: '#9a9ea6', leg: '#3f5068', dark: '#2d3a4d', shoe: '#ebe6da' };
const THEM = { hair: '#dfe3dc', lit: '#ffffff', skin: '#c98f63', beard: null, top: '#2f7f96', shade: '#205a70', inner: '#e2b45c', leg: '#e9e4d6', dark: '#b9b3a6', shoe: '#26252b' };
function body(f, still) { // rectangles from the feet up: [across, up, width, height, colour], facing right
  const o = [], r = (x, y, w, h, c) => o.push([x, y, w, h, c]), t = f.t, bob = still ? 0 : Math.floor(t / 14) % 2, m = MOVES[f.act], out = m && t >= m.up - 1 && t < m.up + m.hit + 3;
  const step = f.walk && !still ? Math.floor(t / 7) % 2 : 0;
  if (f.act === 'down' && t > 10) { // on the floor
    r(-20, 0, 9, 9, 'skin'); r(-23, 1, 5, 10, 'hair'); r(-16, 0, 5, 3, 'beard'); r(-11, 0, 15, 9, 'top'); r(-11, 0, 15, 3, 'shade'); r(4, 0, 15, 7, 'leg'); r(19, 0, 4, 7, 'shoe'); return o;
  }
  const lean = f.act === 'hit' || f.act === 'down' ? -4 : f.act === 'punch' && out ? 3 : f.act === 'kick' && out ? -3 : 0, y = f.act === 'win' ? 0 : -bob;
  if (f.act === 'kick' && out) { r(-5, 3, 6, 13, 'dark'); r(-5, 0, 9, 3, 'shoe'); r(1, 13, 20, 6, 'leg'); r(20, 11, 5, 9, 'shoe'); }
  else { r(-8 - step * 2, 3, 6, 13, 'dark'); r(-9 - step * 2, 0, 9, 3, 'shoe'); r(2 + step * 2, 3, 6, 13, 'leg'); r(2 + step * 2, 0, 9, 3, 'shoe'); }
  const by = 15 + y; if (f.act !== 'punch' || !out) { if (f.act !== 'block' && f.act !== 'win') { r(6 + lean, by + 8, 7, 4, 'shade'); r(11 + lean, by + 9, 5, 5, 'skin'); } }
  r(-6 + lean, by, 13, 16, 'top'); r(-6 + lean, by, 4, 16, 'shade'); r(3 + lean, by + 1, 3, 13, 'inner');
  const hx = lean * 1.4 - 6 | 0, hy = by + 16;
  r(hx, hy, 14, 12, 'skin'); r(hx - 1, hy + 9, 15, 6, 'hair'); r(hx - 2, hy + 3, 6, 9, 'hair'); r(hx + 2, hy + 15, 3, 2, 'hair'); r(hx + 8, hy + 15, 3, 2, 'hair'); r(hx + 3, hy + 11, 3, 2, 'lit'); r(hx + 8, hy + 12, 3, 1, 'lit');
  r(hx + 5, hy, 9, 4, 'beard'); r(hx + 9, hy + 1, 4, 1, 'mouth');
  if (f.act === 'hit' || f.act === 'down') r(hx + 8, hy + 6, 4, 1, 'ink'); else { r(hx + 7, hy + 5, 2, 3, 'white'); r(hx + 9, hy + 5, 2, 3, 'ink'); r(hx + 12, hy + 5, 1, 3, 'ink'); }
  if (f.act === 'punch' && out) { r(2 + lean, by + 9, 15, 5, 'top'); r(16 + lean, by + 8, 6, 7, 'skin'); }
  else if (f.act === 'block') { r(6, by + 5, 5, 8, 'top'); r(8, by + 11, 5, 10, 'top'); r(8, by + 20, 5, 5, 'skin'); }
  else if (f.act === 'win') { r(-10, by + 12, 5, 12, 'shade'); r(-10, by + 24, 5, 5, 'skin'); r(8, by + 12, 5, 12, 'top'); r(8, by + 24, 5, 5, 'skin'); }
  else { const w = f.act === 'punch' && t < 5 ? -4 : 0; r(-3 + lean + w, by + 7, 9, 5, 'top'); r(5 + lean + w, by + 8, 5, 6, 'skin'); }
  return o;
}
function paintFighter(c, f, kit, still) {
  const look = { ...kit, ink: '#1d1a20', white: '#f4efe6', mouth: '#8a4f42' }, o = body(f, still).filter((q) => q[4] !== 'beard' || kit.beard).map(([x, y, w, h, k]) => [Math.round(f.x) + (f.face > 0 ? x : -x - w), FLOOR - y - h, w, h, look[k]]);
  c.fillStyle = '#1d1a20'; for (const [x, y, w, h] of o) { c.fillRect(x - 1, y, w + 2, h); c.fillRect(x, y - 1, w, h + 2); }
  for (const [x, y, w, h, k] of o) { c.fillStyle = k; c.fillRect(x, y, w, h); }
}
export function drawFight(c, g, still = false) {
  const b = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
  ['#2f2a5a', '#4a3470', '#6d3f74', '#a14f6a', '#c9604f'].forEach((k, i) => b(0, i * 13, GW, 14, k));
  for (let y = -20; y <= 20; y++) { const w = Math.round(Math.sqrt(400 - y * y)); if (y < 4 || y % 4) b(80 - w, 42 + y, w * 2, 1, '#f0a35c'); }
  for (let x = 0; x < GW; x += 4) { const h = Math.round(13 + 6 * Math.sin(x / 17) + 3 * Math.sin(x / 5)); b(x, FLOOR - 12 - h, 4, h, '#43375f'); }
  b(0, FLOOR - 12, GW, 24, '#7a5a80'); b(0, FLOOR - 12, GW, 1, '#a57fa0'); for (let i = 0; i < 3; i++) b(0, FLOOR - 7 + i * 6, GW, 1, '#6a4c72');
  for (const f of [g.me, g.them]) b(Math.round(f.x) - 11, FLOOR, 22, 2, '#5a4066');
  const order = MOVES[g.them.act] ? [[g.me, ME], [g.them, THEM]] : [[g.them, THEM], [g.me, ME]]; for (const [f, k] of order) paintFighter(c, f, k, still);
  if (g.flash && g.at) { const n = Math.abs(g.flash), k = g.flash > 0 ? '#fff3c4' : '#8fd0e0', x = Math.round(g.at[0]), y = FLOOR - g.at[1]; b(x - n, y - 1, n * 2 + 1, 3, k); b(x - 1, y - n, 3, n * 2 + 1, k); }
  // health, rounds won and the clock
  b(5, 5, 64, 7, '#1d1a20'); b(91, 5, 64, 7, '#1d1a20'); b(6, 6, 62, 5, '#7a2a22'); b(92, 6, 62, 5, '#7a2a22');
  const m = Math.ceil(g.me.hp * 0.62), t = Math.ceil(g.them.hp * 0.62); b(68 - m, 6, m, 5, '#f4d35e'); b(68 - m, 9, m, 2, '#e09a3a'); b(92, 6, t, 5, '#f4d35e'); b(92, 9, t, 2, '#e09a3a');
  for (let i = 0; i < 2; i++) { b(62 - i * 8, 14, 6, 4, '#1d1a20'); b(63 - i * 8, 15, 4, 2, g.me.wins > i ? '#f4d35e' : '#5a4066'); b(92 + i * 8, 14, 6, 4, '#1d1a20'); b(93 + i * 8, 15, 4, 2, g.them.wins > i ? '#f4d35e' : '#5a4066'); }
  const ROWS = [[7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1], [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 1, 1, 1], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7]];
  [...String(Math.max(0, Math.ceil(g.clock / 60))).padStart(2, '0')].forEach((d, i) => ROWS[+d].forEach((bits, y) => { for (let x = 0; x < 3; x++) if (bits & (4 >> x)) b(73 + i * 8 + x * 2, 4 + y * 2, 2, 2, '#f4efe6'); }));
}
