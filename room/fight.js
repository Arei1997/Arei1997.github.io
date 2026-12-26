// A two-player fight for the CRT, 34 x 26 pixels: two fighters invented for this room, not copied from any game.
const FIGHTERS = {
  idle: ['..hhh.....', '..hss.....', '..sss.....', '...s......', '.vvvv.....', '.vvvvss...', '.vvv.ss...', '.vvv......', '.bbb......', '.www......', '.wwww.....', '.ww.ww....', '.w...w....', '.w...w....', '.kk..kk...'],
  bob: ['..........', '..hhh.....', '..hss.....', '..sss.....', '.vvvv.....', '.vvvvss...', '.vvvvss...', '.vvv......', '.bbb......', '.www......', '.wwwww....', '.ww..ww...', '.w....w...', '.w....w...', '.kk...kk..'],
  punch: ['...hhh....', '...hss....', '...sss....', '....s.....', '..vvvvssss', '..vvvvsss.', '..vvv.....', '..vvv.....', '..bbb.....', '..www.....', '.wwwww....', '.ww..ww...', '.w....w...', 'ww....w...', 'kk....kk..'],
  kick: ['.hhh......', '.hss......', '.sss......', '..s.......', 'vvvv......', 'vvvvss....', '.vvv...kk.', '.vvv.wwwk.', '.bbbwww...', '.wwwww....', '.www......', '.ww.......', '.ww.......', '.ww.......', '.kk.......'],
  hit: ['hhh.......', 'hss.......', 'sss.......', '.s........', 'svvv......', 'ssvvv.....', '.svvv.....', '..vvv.....', '..bbb.....', '..www.....', '..wwww....', '..ww.ww...', '..w...w...', '..w...w...', '..kk..kk..'],
};
const KIT = [
  { h: '#3a2a22', s: '#c98f63', v: '#d7452f', b: '#2b2a31', w: '#f0ead8', k: '#7a2f22' },
  { h: '#d8dde0', s: '#8a5a3e', v: '#2f7f96', b: '#e2b45c', w: '#283a55', k: '#1b222c' },
];
// [pose of left, pose of right, left x, right x, left health, right health]
const ROUND = [
  ['idle', 'bob', 4, 20, 13, 13], ['bob', 'idle', 5, 20, 13, 13], ['idle', 'bob', 6, 19, 13, 13], ['punch', 'hit', 8, 20, 13, 11], ['bob', 'hit', 7, 21, 13, 11], ['idle', 'idle', 6, 20, 13, 11],
  ['idle', 'bob', 6, 18, 13, 11], ['hit', 'kick', 5, 16, 10, 11], ['hit', 'bob', 4, 17, 10, 11], ['bob', 'idle', 4, 18, 10, 11], ['idle', 'bob', 5, 19, 10, 11], ['kick', 'hit', 9, 20, 10, 7], ['bob', 'hit', 7, 22, 10, 7], ['idle', 'bob', 5, 21, 10, 7],
];
export const FIGHT_FRAMES = ROUND.length;
export function fightPixel(x, y, f) {
  const [pa, pb, xa, xb, ha, hb] = ROUND[f % ROUND.length];
  if (y === 1 || y === 2) { // health bars, draining towards the middle
    if (x >= 2 && x < 15) return 14 - x < ha ? (y === 1 ? '#f4d35e' : '#e09a3a') : '#7a2a22';
    if (x >= 19 && x < 32) return x - 19 < hb ? (y === 1 ? '#f4d35e' : '#e09a3a') : '#7a2a22';
    if (x > 15 && x < 18) return '#f3efe2';
  }
  for (const [i, pose, px] of [[0, pa, xa], [1, pb, xb]]) {
    const c = FIGHTERS[pose][y - 8]?.[i ? 9 - (x - px) : x - px];
    if (c && c !== '.') return KIT[i][c];
  }
  if (y > 22) return y === 23 && x % 2 ? '#8d6a86' : '#5f4a72';
  if (y > 20) return '#7a5a80';
  const sun = Math.hypot(x - 17, y - 15);
  if (sun < 6.4) return y % 3 === 2 && y > 13 ? '#c9604f' : '#f0a35c';
  const ridge = 17 + 2 * Math.sin(x / 3) + Math.sin(x * 1.3);
  return y > ridge ? '#43375f' : y > 13 ? '#a14f6a' : y > 8 ? '#6d3f74' : '#3d3266';
}
