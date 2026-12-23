import test from 'node:test';
import assert from 'node:assert/strict';
import { Hands, read, pair, judge } from '../js/hands.js';
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
/* r: right hand height above the hip as part of the torso (0 hip, 1 shoulder) */
function pose({ cx = .5, r = 0, l = 0, s = .22, hips = true } = {}) {
  const A = 4 / 3, lm = Array.from({ length: 33 }, () => [cx, .5, 0]), put = (i, x, y, v = .95) => { lm[i] = [1 - (cx + x * s / A) + rnd() * .004, .35 + y * s + rnd() * .004, v]; };
  put(0, 0, -.6); put(11, -.36, 0); put(12, .36, 0); put(23, -.25, 1.4, hips ? .9 : .1); put(24, .25, 1.4, hips ? .9 : .1); put(15, -.5, 1.4 * (1 - l)); put(16, .5, 1.4 * (1 - r)); return lm;
}
const A = 4 / 3;
function ready(o) { const h = new Hands(); let t = 0; for (let i = 0; i < 60 && !h.rest; i++) { h.update(read(pose(o), A), t += 33); h.settle(t); } assert.ok(h.rest, 'settles'); return { h, t }; }
for (const [name, o] of [['normal', {}], ['far away', { s: .13 }], ['hips hidden', { hips: false }]]) {
  test('draw time is right to within 15 ms: ' + name, () => {
    for (let k = 0; k < 25; k++) {
      const { h, t: t0 } = ready(o), go = t0 + 700 + k * 3.7, len = 260; let t = t0;
      while (t < go + 600) { t += 33; h.update(read(pose({ ...o, r: Math.min(1, Math.max(0, (t - go) / len)) }), A), t); }
      /* the gun counts as up when the hand reaches the chest */
      const lim = Math.min(.35, h.rest[1] - .4), want = go + len * (h.rest[1] - lim) / h.rest[1];
      assert.ok(Math.abs(h.upAt - want) < 15, `${(h.upAt - want).toFixed(1)} ms off`); assert.ok(h.leftAt < h.upAt && h.leftAt > go); assert.equal(h.hand, 1);
    }
  });
  test('waiting with small movements is not a draw: ' + name, () => {
    const { h, t: t0 } = ready(o); for (let t = t0; t < t0 + 8000; t += 33) { h.update(read(pose({ ...o, r: .06 + .06 * Math.sin(t / 300), l: .05 }), A), t); assert.equal(h.leftAt, null); }
  });
}
test('hands that are up do not settle', () => { const h = new Hands(); for (let t = 0; t < 3000; t += 33) { h.update(read(pose({ r: .8 }), A), t); assert.equal(h.settle(t), 0); } });
test('two players keep their side when one is lost for a moment', () => {
  const a = new Hands(), b = new Hands(), L = read(pose({ cx: .3 }), A), R = read(pose({ cx: .7 }), A);
  let [p, q] = pair([R, L], a, b); assert.ok(p.x < q.x); a.update(p, 0); b.update(q, 0); [p, q] = pair([R], a, b); assert.equal(p, null); assert.ok(q.x > .5);
});
test('judge: early hands are a foul, camera delay is taken off', () => {
  assert.ok(judge({ signal: 1000, leftAt: 990, upAt: 1100 }).foul); assert.ok(judge({ signal: 1000, leftAt: 1050, upAt: 1200 }).foul);
  const r = judge({ signal: 1000, lag: 50, leftAt: 1300, upAt: 1550 }); assert.equal(r.shot, 500); assert.equal(r.foul, false);
});
