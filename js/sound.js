/* All sound is made in the browser: wind, bell, crow, steps, gunshots */
let ac, out, on = true, wg; const now = () => ac.currentTime; let nb;
const nz = (t, len, f, q, vol, type = 'bandpass', to) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len); b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len); };
const tn = (t, f, len, type, vol, to) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); };
export function wake() {
  try {
    if (!ac) { ac = new AudioContext({ latencyHint: 'interactive' }); out = ac.createDynamicsCompressor(); const m = ac.createGain(); out.connect(m).connect(ac.destination); out.m = m; m.gain.value = on ? .9 : 0; nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(); wg = ac.createGain(); s.buffer = nb; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.6; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .13; lg.gain.value = 190; l.connect(lg).connect(f.frequency); l.start(); wg.gain.value = .05; s.connect(f).connect(wg).connect(out); s.start(); }
    if (ac.state === 'suspended') ac.resume();
  } catch { }
}
export function mute(m) { on = !m; if (ac) out.m.gain.setTargetAtTime(on ? .9 : 0, now(), .05); }
const FX = {
  bell(t) { for (const [f, v, l] of [[523, .4, 2.6], [1046, .22, 1.8], [1258, .2, 1.5], [1570, .13, 1], [2090, .1, .7]]) tn(t, f, l, 'sine', v); nz(t, .04, 3000, 1, .4); },
  shot(t) { nz(t, .09, 2600, .4, 1.1, 'lowpass', 500); nz(t, .5, 900, .5, .6, 'lowpass', 120); tn(t, 150, .2, 'sine', .8, 38); nz(t + .16, .9, 500, .8, .12, 'lowpass', 150); },
  ricochet(t) { tn(t + .06, 2600, .35, 'sine', .1, 900); }, cock(t) { nz(t, .025, 3800, 3, .4); nz(t + .07, .03, 2500, 3, .45); },
  crow(t) { for (const k of [0, .34]) { tn(t + k, 760, .2, 'sawtooth', .09, 480); nz(t + k, .2, 1300, 4, .16); } }, door(t) { tn(t, 240, .5, 'sawtooth', .035, 420); tn(t + .5, 420, .5, 'sawtooth', .03, 210); }, twig(t) { nz(t, .05, 1700, 2, .5); },
  step(t) { nz(t, .09, 260, 1, .5, 'lowpass'); tn(t + .02, 3900, .1, 'triangle', .04); }, tick(t) { nz(t, .02, 2200, 6, .3); }, beat(t) { tn(t, 62, .16, 'sine', .5, 42); tn(t + .2, 56, .16, 'sine', .35, 38); },
  win(t) { [392, 523, 659, 784].forEach((f, i) => tn(t + i * .11, f, .35, 'triangle', .16)); }, lose(t) { [330, 294, 233].forEach((f, i) => tn(t + i * .2, f, .5, 'triangle', .15)); }, foul(t) { tn(t, 160, .45, 'sawtooth', .12, 90); },
};
export function fx(n) { if (ac && on) try { FX[n](now()); } catch { } }
