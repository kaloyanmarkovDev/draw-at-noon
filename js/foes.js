/* The wanted list. ms: how long they need from the signal to the shot (for hands; keys and taps are faster, see KEY).
   fake: how often they try to trick you into drawing early */
export const KEY = .5;
export const FOES = [
  { name: 'Sleepy Pete', line: 'Can we do this after my nap?', pay: 50, ms: 1350, time: 0, look: { coat: '#8a7350', shirt: '#b9a886', pants: '#5a5148', hat: '#8d7146', skin: '#c99a78', hair: '#8a7a68', mous: 2, beard: 1, vest: 1, w: 1.08 } },
  { name: 'Molasses Mae', line: 'Slow and steady, sugar.', pay: 100, ms: 1180, time: 0, look: { coat: '#6b2f3d', shirt: '#e4d5bd', pants: '#3e3330', hat: '#4e2d22', skin: '#8f5c41', hair: '#1d1310', long: 1, vest: 1, bandana: '#c9a24a', w: .93 } },
  { name: 'Dusty Bill', line: 'I ate sand for breakfast.', pay: 200, ms: 1050, time: 0, look: { coat: '#7d6544', shirt: '#8c4a35', pants: '#4b4137', hat: '#6b5334', skin: '#c08a64', hair: '#5a3a22', mous: 1, bandana: '#a32b22' } },
  { name: 'Two-Step Tess', line: 'Watch my hands. Or do not.', pay: 350, ms: 950, fake: .5, time: 1, look: { coat: '#2f5a5c', shirt: '#d9c8a6', pants: '#33302f', hat: '#c0a678', skin: '#d7a583', hair: '#8c3b1c', long: 1, bandana: '#d8842c', w: .92 } },
  { name: 'Preacher Crow', line: 'The bell tolls for one of us.', pay: 500, ms: 860, fake: .3, time: 1, look: { coat: '#1a191c', shirt: '#e8e2d6', pants: '#1f1d20', hat: '#17161a', skin: '#d2a88a', hair: '#8f8a84', beard: 1.5, mous: 1 } },
  { name: 'Rattle Jack', line: 'You will hear it too late.', pay: 800, ms: 780, fake: .7, time: 0, look: { coat: '#c9b48a', poncho: '#8d2f22', shirt: '#7a6a4e', pants: '#43392e', hat: '#5e4a33', skin: '#a9744f', hair: '#15100d', mous: 2 } },
  { name: 'Silver Nell', line: 'Nothing personal. Just faster.', pay: 1200, ms: 715, time: 2, look: { coat: '#5d6672', shirt: '#20232b', pants: '#262932', hat: '#8d949e', band: '#d5d9df', skin: '#e0b498', hair: '#d9d4c8', long: 1, w: .92, glove: '#23252c' } },
  { name: 'Judge Harlan', line: 'I find you slow.', pay: 2000, ms: 655, fake: .4, time: 1, look: { coat: '#4a1f22', shirt: '#efe8da', pants: '#2b2524', hat: '#2a1a18', skin: '#d4a182', hair: '#e8e2d8', mous: 2, vest: 1, star: 1, w: 1.12 } },
  { name: 'Black-Hat Boone', line: 'Pick a nice spot to lie down.', pay: 3500, ms: 600, fake: .5, time: 2, look: { coat: '#141316', shirt: '#5d1518', pants: '#19181b', hat: '#0e0d10', band: '#8e1b1d', skin: '#bb8562', hair: '#0f0b0a', mous: 1, beard: .8, glove: '#17140f' } },
  { name: 'The Quiet Stranger', line: '...', pay: 10000, ms: 545, fake: .3, time: 0, look: { coat: '#6a5c40', poncho: '#d8cfb4', shirt: '#4a4134', pants: '#38322a', hat: '#4d3b28', skin: '#b98a68', hair: '#4a3524', beard: .75, mous: 1 } },
];
const pick = (a, r) => a[Math.floor(r * a.length)];
/* endless mode: a new face every time, each a little faster */
export function stranger(n) {
  const r = Math.random, first = ['Lefty', 'Slim', 'Mad', 'Lucky', 'Red', 'Doc', 'One-Boot', 'Whistling', 'Cactus', 'Snake-Eye', 'Tall', 'Grumpy'], last = ['Hank', 'Rosa', 'Eli', 'Clem', 'Ida', 'Wade', 'Cole', 'Ruth', 'Amos', 'Dolly', 'Zeke', 'Belle'], k = Math.floor(r() * 12), lady = k % 2 === 1 && k !== 7 && k !== 5 || k === 7;
  const hair = pick(['#1d1310', '#5a3a22', '#8c3b1c', '#8f8a84', '#c9a05c'], r()), poncho = r() < .22;
  return { name: pick(first, r()) + ' ' + last[k], line: pick(['Your boots look my size.', 'This town is too small.', 'Say when.', 'I skipped lunch for this.', 'Sun in your eyes?', 'My horse is waiting.'], r()), ms: Math.max(480, 1200 * .93 ** n), fake: Math.min(.7, n * .07), time: Math.floor(n / 4) % 3, look: { coat: pick(['#5b4632', '#2e3a4a', '#6b2f2a', '#3c4a34', '#7c6a4c', '#232126'], r()), shirt: pick(['#d9c8a6', '#8c4a35', '#4a5a6a', '#e8e2d6'], r()), pants: pick(['#3b332c', '#2b2d36', '#4b4137'], r()), hat: pick(['#5e4a33', '#241a16', '#8d7146', '#6d6a66'], r()), skin: pick(['#d7a583', '#c08a64', '#8f5c41', '#6a4330', '#e0b498'], r()), hair, long: lady ? 1 : 0, mous: lady ? 0 : Math.floor(r() * 3), beard: lady || r() < .5 ? 0 : .8 + r() * .6, vest: r() < .4, poncho: poncho ? pick(['#a5482c', '#d8c39a', '#2f5a5c'], r()) : null, bandana: r() < .5 ? pick(['#a32b22', '#c9a24a', '#2f4a6a'], r()) : null, w: lady ? .92 : .95 + r() * .17 } };
}
export const PLAYERS = [{ coat: '#1f3f6b', shirt: '#e4d5bd', pants: '#3e342b', hat: '#c0a678', skin: '#c99a78', hair: '#5a3a22', vest: 1, bandana: '#2f62a8' }, { coat: '#8c2a22', shirt: '#e4d5bd', pants: '#2c2a2c', hat: '#3a241a', skin: '#c08a64', hair: '#1d1310', vest: 1, bandana: '#c23a2c' }];
