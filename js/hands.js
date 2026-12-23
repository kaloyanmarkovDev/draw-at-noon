/* When exactly did the hand leave the holster, and when was the gun up? No DOM here, so it can be tested.
   h is the height of a hand: 0 = at the shoulder, 1 = at the hip. Times are camera times, worked out between frames. */
const SH = [11, 12], WR = [15, 16], HIP = [23, 24];
const mid = (l, [a, b], k) => (l[a][k] + l[b][k]) / 2;

export function read(l, A) {
  if (!l || l.length < 25 || l[11][2] < .5 || l[12][2] < .5) return null;
  const sw = Math.hypot((l[11][0] - l[12][0]) * A, l[11][1] - l[12][1]), sy = mid(l, SH, 1), hips = l[23][2] > .5 && l[24][2] > .5;
  const torso = hips ? Math.max(mid(l, HIP, 1) - sy, sw * .9) : sw * 1.45;
  return {
    x: 1 - mid(l, SH, 0), sw, torso, hips,
    /* [player's left hand, right hand]; a hand out of the picture counts as hanging down */
    h: WR.map((w, i) => l[w][2] > .2 && l[w][1] < 1.05 ? (l[w][1] - l[SH[i]][1]) / torso : 1.1),
    up: WR.every(w => l[w][2] > .4 && l[w][1] < l[0][1] - .1 * sw)
  };
}

export class Hands {
  constructor() { this.reset(); }
  reset() { this.x = null; this.rest = null; this.hold = []; this.last = null; this.seenAt = -1e9; this.h = 1; this.torso = 0; this.arm(); }
  /* forget the last draw */
  arm() { this.leftAt = null; this.upAt = null; this.hand = null; }

  /* body: result of read(). t: time of the camera frame */
  update(body, t) {
    if (!body) return;
    /* the torso does not change size in a duel; a slow average keeps the measure calm */
    this.torso = this.torso && t - this.seenAt < 1000 ? this.torso + (body.torso - this.torso) * .06 : body.torso;
    const k = body.torso / this.torso, h = body.h.map(v => v * k), old = this.last; this.seenAt = t; this.x = body.x; this.up = body.up;
    if (this.rest && old && !this.upAt) {
      for (const i of [0, 1]) {
        const cross = lim => old.h[i] <= lim ? old.t : old.t + (t - old.t) * (old.h[i] - lim) / (old.h[i] - h[i]);
        const out = this.rest[i] - .19, gun = Math.min(.35, this.rest[i] - .4);
        if (h[i] < out && this.leftAt === null) { this.leftAt = cross(out); this.hand = i; }
        if (h[i] < gun && this.upAt === null) { this.upAt = Math.max(cross(gun), this.leftAt ?? 0); this.hand = i; }
      }
      /* only a twitch: the hand went straight back */
      if (this.leftAt !== null && !this.upAt && h.every((v, i) => v > this.rest[i] - .1)) this.leftAt = null;
    }
    this.last = { t, h }; this.h = Math.min(...h);
  }
  /* Hands low and still for 0.7 s. Returns progress 0 to 1 */
  settle(t) {
    const q = this.last; if (!q || t - q.t > 400) { this.hold = []; return 0; }
    if (q.h.some(v => v < .68)) { this.hold = []; return 0; }
    this.hold.push({ t: q.t, h: q.h }); while (this.hold.length && q.t - this.hold[0].t > 900) this.hold.shift();
    const f = this.hold; if (f.some(a => a.h.some((v, i) => Math.abs(v - q.h[i]) > .14))) { this.hold = [f[f.length - 1]]; return 0; }
    const p = Math.min(1, (q.t - f[0].t) / 700); if (p >= 1) { this.rest = [0, 1].map(i => f.reduce((s, a) => s + a.h[i], 0) / f.length); this.arm(); } return p;
  }
}

/* Two players: who is who? Sort by place the first time, then follow the nearest */
export function pair(bodies, a, b) {
  const s = bodies.filter(Boolean).sort((p, q) => p.x - q.x);
  if (a.x === null || b.x === null) return s.length > 1 ? [s[0], s[s.length - 1]] : [s[0]?.x < .5 ? s[0] : null, s[0]?.x >= .5 ? s[0] : null];
  if (s.length > 1) return [s[0], s[s.length - 1]];
  if (!s.length) return [null, null];
  return Math.abs(s[0].x - a.x) < Math.abs(s[0].x - b.x) ? [s[0], null] : [null, s[0]];
}

/* One round. signal, shots: camera or key times in ms. Times below `human` are guesses, not reactions */
export function judge({ signal, lag = 0, leftAt, upAt, human = 90 }) {
  const go = leftAt == null ? null : leftAt - signal - lag, shot = upAt == null ? null : upAt - signal - lag;
  return { react: go, shot, foul: go !== null && go < human };
}
