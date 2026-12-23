import { World } from './world.js';
import { FOES, KEY, PLAYERS, stranger } from './foes.js';
import { Hands, read, pair, judge } from './hands.js';
import { Tracker } from './tracker.js';
import { store, save, mine, log, clearAll } from './store.js';
import * as snd from './sound.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sec = ms => ms == null ? '–' : (ms / 1000).toFixed(3) + ' s', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* a webcam shows the world a little late; this much is taken off camera times */
const LAG = 50, STAR = c => `<svg viewBox="0 0 24 24" class="${c ? 'y' : ''}"><path d="M12 1.800l3.100 6.600 7.200.9-5.300 5 1.400 7.100L12 17.900l-6.400 3.500L7 14.300l-5.300-5 7.200-.9z"/></svg>`;
await Promise.race([document.fonts?.load('40px Rye').catch(() => { }), new Promise(r => setTimeout(r, 1500))]);
const world = new World($('gl')), cam = new Tracker(), H = [new Hands(), new Hands()];
let G = null, state = 'menu', time = 0, now = 0, upFor = 0, clock = () => performance.now(); const useCam = () => store.set.input === 'camera';
const S = { mode: 'menu', foe: 0, foeFall: 0, foeKick: 0, nerve: 0, my: 0, myFall: 0, myKick: 0, bell: 0, close: 0 };

/* ===================== screens ===================== */
function show(id) { for (const s of ['menu', 'wanted', 'rec', 'setup', 'card']) $(s).hidden = s !== id; }
function home() {
  state = 'menu'; G = null; show('menu'); $('hud').hidden = $('quit').hidden = $('cam').hidden = true; $('flash').style.opacity = $('dark').style.opacity = 0; cam.stop(); Object.assign(S, { mode: 'menu', foe: 0, foeFall: 0, my: 0, myFall: 0, bell: 0, nerve: 0 }); const m = mine();
  world.setTime(0); world.cast(FOES[Math.min(m.beaten, 9)].look);
  $('mLead').textContent = useCam() ? 'Hands at your sides. Wait for the bell. Then raise your hand like a gun, faster than the other one.' : 'Wait for the bell. Then press Space or tap the screen, faster than the other one.';
  $('mBeat').textContent = `${m.beaten} of 10 caught`; $('mStreak').textContent = m.streak ? 'Best: ' + m.streak : ''; $('mTwo').textContent = useCam() ? 'one camera' : 'A against L'; $('mBest').textContent = m.total ? 'Fastest ' + sec(m.total) : ''; $('iCam').setAttribute('aria-pressed', useCam()); $('iKey').setAttribute('aria-pressed', !useCam()); $('bSound').textContent = store.set.sound ? 'Sound on' : 'Sound off';
}
const faces = {}; function wanted() {
  state = 'wanted'; show('wanted'); const m = mine(); $('posters').innerHTML = FOES.map((f, i) => { const open = i <= m.beaten; faces[i] ||= world.portrait(f.look); return `<button data-f="${i}" ${open ? '' : 'disabled'}><b>Wanted</b><img alt="" src="${faces[i]}"><span>${open ? f.name : 'Unknown'}</span><small>$${f.pay.toLocaleString('en')}${open ? `, needs ${sec(f.ms * (useCam() ? 1 : KEY)).replace(/0 s/, ' s')}` : ''}</small>${i < m.beaten ? '<i>Caught</i>' : ''}</button>`; }).join('');
}
function records() {
  state = 'rec'; show('rec'); $('bYes').hidden = true; const m = mine(), c = useCam(), a = m.shots.slice(-10), av = a.length ? a.reduce((s, q) => s + q[1], 0) / a.length : null;
  $('nums').innerHTML = [[sec(m.reflex), 'fastest reflex'], ...(c ? [[sec(m.draw), 'fastest draw']] : []), [sec(m.total), c ? 'fastest shot, both together' : 'fastest shot'], [sec(av), 'average of your last 10'], [sec(m.test), 'best speed test'], [m.beaten + ' of 10', 'gunslingers caught'], [m.streak, 'last one standing']].map(([n, t]) => `<div><span class="n">${n}</span>${t}</div>`).join('');
  const s = m.shots.slice(-24), mx = Math.max(1, ...s.map(q => q[1])); $('bars').hidden = !s.length; $('bars').innerHTML = s.map(([r, t]) => `<div title="${sec(t)}"><s style="height:${(t - r) / mx * 100}%"></s><u style="height:${r / mx * 100}%"></u></div>`).join('');
  $('barN').innerHTML = s.length ? (c ? 'Your last shots, newest on the right. Lower is faster.<span class="key" style="background:#ffcf73"></span>reflex<span class="key" style="background:#c8492f"></span>draw' : 'Your last shots, newest on the right. Lower is faster.') : `No shots with the ${c ? 'camera' : 'key'} yet. Try the speed test.`;
}
$('posters').onclick = e => { const b = e.target.closest('[data-f]'); if (b) begin({ kind: 'wanted', i: +b.dataset.f }); }; $('bWanted').onclick = wanted; $('bRec').onclick = records; $('bTest').onclick = () => begin({ kind: 'test' }); $('bLast').onclick = () => begin({ kind: 'last' }); $('bTwo').onclick = () => begin({ kind: 'two' }); $('quit').onclick = home; for (const b of document.querySelectorAll('[data-home]')) b.onclick = home;
$('iCam').onclick = () => { store.set.input = 'camera'; save(); home(); }; $('iKey').onclick = () => { store.set.input = 'key'; save(); home(); }; $('bSound').onclick = () => { store.set.sound = !store.set.sound; snd.mute(!store.set.sound); save(); $('bSound').textContent = store.set.sound ? 'Sound on' : 'Sound off'; }; snd.mute(!store.set.sound); $('bClear').onclick = () => $('bYes').hidden = !$('bYes').hidden; $('bYes').onclick = () => { clearAll(); records(); };
function card(t, body, go, f, alt, g) { state = 'card'; show('card'); $('cT').textContent = t; $('cB').innerHTML = body; $('cGo').textContent = go; $('cGo').onclick = f; $('cAlt').textContent = alt; $('cAlt').onclick = g; $('cH').textContent = useCam() ? 'Or hold both hands above your head.' : ''; $('hud').hidden = $('quit').hidden = true; upFor = -.8; $('cGo').focus(); }

/* ===================== input ===================== */
/* key play: a press is both the reflex and the shot */
function press(who, t) { if (!G || useCam()) return; const h = H[who]; if (h.leftAt === null) { h.leftAt = h.upAt = t; } }
addEventListener('keydown', e => { if (e.code === 'Escape' && state !== 'menu') return home(); if (e.repeat || state !== 'duel' || useCam()) return; const two = G.kind === 'two', w = two ? (e.code === 'KeyA' ? 0 : e.code === 'KeyL' ? 1 : -1) : e.code === 'Space' || e.code === 'Enter' ? 0 : -1; if (w >= 0) { e.preventDefault(); press(w, e.timeStamp || clock()); } });
addEventListener('pointerdown', e => { if (state === 'duel' && !useCam() && !e.target.closest('button')) press(G.kind === 'two' && e.clientX > innerWidth / 2 ? 1 : 0, e.timeStamp || clock()); });
cam.onpose = (list, t, A) => {
  const b = (list || []).map(l => read(l, A)).filter(Boolean); cam.bodies = b; const two = G ? G.kind === 'two' : false;
  if (two) { const [p, q] = pair(b, H[0], H[1]); H[0].update(p, t); H[1].update(q, t); } else if (b.length) { const x = H[0].x; H[0].update(b.sort((p, q) => x === null || t - H[0].seenAt > 1500 ? q.sw - p.sw : Math.abs(p.x - x) - Math.abs(q.x - x))[0], t); }
  cam.last = t;
};

/* ===================== getting ready ===================== */
async function begin(o) {
  snd.wake(); G = { ...o, n: 0, win: [0, 0], shots: [], lives: 3, streak: 0, rounds: 0 }; for (const h of H) h.reset(); if (!useCam()) return nextFoe();
  state = 'setup'; show('setup'); $('cam').hidden = false; $('cam').className = 'large'; $('sB').replaceChildren(btn('Back', home)); say('Starting the camera', 'The video stays on this computer.'); cam.people(G.kind === 'two' ? 2 : 1); await cam.start(); if (state !== 'setup' && !G) cam.stop();
}
const btn = (t, f) => Object.assign(document.createElement('button'), { textContent: t, onclick: f }); function say(t, p) { if ($('sT').textContent !== t) $('sT').textContent = t; if ($('sP').textContent !== p) $('sP').textContent = p; }
function setupTick() {
  if (cam.err) { say('Camera trouble', cam.err); if ($('sB').childElementCount < 3) $('sB').replaceChildren(btn('Try again', () => begin(G)), btn('Play with a key', () => { store.set.input = 'key'; save(); begin(G); }), btn('Back', home)); return; } if (!cam.on) return; if (!cam.ready) return say('Loading body tracking', 'This takes a few seconds the first time.');
  const two = G.kind === 'two', b = cam.bodies || [], fresh = now - (cam.last || 0) < 600; if (!fresh || !b.length) return say('Step into the picture', 'Stand 2 to 3 metres back, so the camera sees you from your head to your hips.'); if (two && b.length < 2) return say('One more', 'Both players side by side, with a bit of room between you.');
  if (b.some(q => q.sw > .55)) return say('Take a step back', 'I need to see your hands at your hips.'); if (!b[0].hips) say('Tilt the camera down', 'I cannot see your hips well. Step back or tilt the camera, or just carry on.'); else say('Hands at your sides', 'Let your arms hang loose and stand still.');
  const p = H.slice(0, two ? 2 : 1).map(h => h.settle(now)); if (p.every(v => v >= 1)) { snd.fx('cock'); $('cam').className = ''; nextFoe(); }
}
/* the next opponent steps into the street */
function nextFoe() {
  show(null); $('hud').hidden = $('quit').hidden = false; const f = G.foe = G.kind === 'wanted' ? FOES[G.i] : G.kind === 'last' ? stranger(G.streak) : G.kind === 'test' ? { name: 'Speed test', line: 'Five shots. Only the clock is against you.', ms: 1e9, time: 0, look: FOES[2].look } : { name: 'Player 2', line: 'First to three.', time: Math.floor(Math.random() * 2), look: PLAYERS[1] };
  G.win = [0, 0]; world.setTime(f.time); world.cast(f.look, G.kind === 'two' ? PLAYERS[0] : null); S.mode = G.kind === 'two' ? 'side' : 'duel'; S.close = 0; round(true);
}
function pips(n, of) { return `<div class="pip">${Array.from({ length: of }, (_, i) => STAR(i < n)).join('')}</div>`; }
function names() { const k = G.kind; $('nameL').innerHTML = (k === 'two' ? 'Player 1' : 'You') + (k === 'test' ? '' : k === 'last' ? pips(G.lives, 3) : pips(G.win[0], k === 'two' ? 3 : 2)); $('nameR').textContent = k === 'test' ? `Shot ${Math.min(5, G.shots.length + 1)} of 5` : k === 'last' ? `Standing: ${G.streak}` : G.foe.name; if (k === 'two' || k === 'wanted') $('nameR').insertAdjacentHTML('beforeend', pips(G.win[1], k === 'two' ? 3 : 2)); }
function big(t, s = '', cls = '') { const b = $('big'); b.className = cls; b.textContent = t; if (s) { const e = document.createElement('small'); e.textContent = s; b.append(e); } }

/* ===================== a round ===================== */
function round(first) {
  state = 'duel'; G.phase = first ? 'intro' : 'ready'; G.at = now; G.signal = null; G.done = false; G.shotFoe = false; G.trick = null; for (const h of H) { h.arm(); if (!useCam()) h.rest = null; else { h.rest = null; h.hold = []; } } Object.assign(S, { foe: 0, foeFall: 0, foeKick: 0, my: 0, myFall: 0, myKick: 0, bell: 0, nerve: 0 }); S.fallFoe = S.fallMe = false; $('times').hidden = true; $('dark').style.opacity = 0; names(); if (first) big(G.foe.name, G.foe.line); else big('');
}
function wait() { G.phase = 'wait'; G.at = now; G.signal = now + 1900 + Math.random() * 4200; big('Steady...'); snd.fx('cock'); const f = G.foe.fake || 0; if (Math.random() < f) G.trick = { at: now + 900 + Math.random() * Math.max(200, G.signal - now - 1700), k: ['crow', 'door', 'twig', 'twitch'][Math.floor(Math.random() * 4)] }; for (const h of H) h.arm(); }
const total = r => r.shot; function duelTick(dt) {
  const el = now - G.at, two = G.kind === 'two', P = H.slice(0, two ? 2 : 1), c = useCam();
  if (c && G.phase !== 'end' && cam.err) return home(); S.close = clamp(S.close + dt * (G.phase === 'intro' ? .0 : 1.1), 0, 1);
  if (G.phase === 'intro') { if (Math.floor(el / 620) !== G.st && el < 2300) { G.st = Math.floor(el / 620); snd.fx('step'); } if (el > 2700) { G.phase = 'ready'; G.at = now; big(''); } }
  else if (G.phase === 'ready') {
    if (!c) { if (el > 900) wait(); return; } if (P.some(h => now - h.seenAt > 700)) return big('Where are you?', 'Step back into the picture.'); const p = P.map(h => h.settle(now)); if (p.every(v => v >= 1) && el > 500) return wait(); big('Hands at your sides', two ? 'Both of you.' : 'Stand still.');
  } else if (G.phase === 'wait') {
    S.nerve = G.trick?.k === 'twitch' && now > G.trick.at && now < G.trick.at + 350 ? 6 : 0; if (G.trick && !G.trick.on && now > G.trick.at) { G.trick.on = 1; snd.fx(G.trick.k); } const beat = Math.floor(el / 1000); if (beat !== G.beat) { G.beat = beat; snd.fx('beat'); } $('dark').style.opacity = clamp(el / 3000, 0, .55);
    const f = P.findIndex(h => h.leftAt !== null); if (f >= 0) return foul(f); if (c && P.some(h => now - h.seenAt > 900)) { G.phase = 'ready'; G.at = now; return; }
    if (now >= G.signal) { G.phase = 'draw'; G.signal = clock(); G.at = now; S.bell = 1; big('Draw!', '', 'draw'); snd.fx('bell'); if (!calm) { $('flash').style.transition = 'none'; $('flash').style.opacity = .35; } $('dark').style.opacity = 0; G.npc = G.foe.ms ? G.foe.ms * (c ? 1 : KEY) * (.93 + Math.random() * .14) : 1e9; if (two) G.npc = 1e9; }
  } else if (G.phase === 'draw') {
    const L = c ? LAG : 0, J = P.map(h => judge({ signal: G.signal, lag: L, leftAt: h.leftAt, upAt: h.upAt, human: c ? 90 : 100 })), t = now - G.signal; $('flash').style.transition = 'opacity .4s'; $('flash').style.opacity = 0;
    const f = J.findIndex(j => j.foul); if (f >= 0) return foul(f);
    if (!two) S.foe = clamp((t - G.npc * .5) / (G.npc * .5), 0, 1);
    /* the camera is a little behind, so wait until it has shown the moment in question */
    const seen = lim => !c || (cam.last || 0) >= G.signal + lim + L || t > lim + 420, [a, b] = J;
    if (two) { if (a.shot !== null || b.shot !== null) { const m = Math.min(a.shot ?? 1e9, b.shot ?? 1e9); if (seen(m)) end((a.shot ?? 1e9) <= (b.shot ?? 1e9) ? 0 : 1, J); } else if (t > 6000) again('Nobody drew', 'Raise your hand to your chest.'); }
    else if (a.shot !== null && a.shot <= G.npc) end(0, J); else if (t > G.npc && (a.shot !== null || seen(G.npc))) end(1, J); else if (G.kind === 'test' && t > 5000) again('No shot seen', 'Raise your hand to your chest, like holding a gun.');
  } else if (G.phase === 'end' && two && G.late && el < 1200) {
    /* the slower hand still gets its time */
    const h = H[G.late - 1]; if (h.upAt !== null) { $('times').children[G.late - 1].firstChild.textContent = sec(judge({ signal: G.signal, lag: c ? LAG : 0, leftAt: h.leftAt, upAt: h.upAt }).shot); G.late = 0; }
  } else if (G.phase === 'end' && el > (G.kind === 'test' ? 2300 : 3300)) after();
}
function again(t, s) { G.phase = 'end'; G.at = now; G.redo = true; big(t, s); }
function foul(who) { G.phase = 'end'; G.at = now; snd.fx('foul'); G.over = who === 0 ? 1 : 0; const k = G.kind; G.fouled = true; if (k === 'test') { G.redo = true; big('Too soon!', 'Wait for the bell. This one does not count.'); } else { score(G.over); big('Too soon!', k === 'two' ? `Player ${who + 1} drew before the bell and loses the round.` : 'You drew before the bell. The round goes to ' + G.foe.name + '.'); } $('dark').style.opacity = 0; }
function score(w) { G.win[w]++; if (G.kind === 'last') { if (w === 0) G.streak++; else G.lives--; } names(); }
function end(w, J) {
  G.phase = 'end'; G.at = now; const k = G.kind, two = k === 'two', [a, b] = J; S.bell = .4; let rec = [];
  if (a.shot !== null && a.shot < 6000 && !two) rec = log(a.react, a.shot);
  if (w === 0) { shoot(0); S.fallFoe = k !== 'test'; } else { shoot(1); S.fallMe = true; } if (k === 'test') G.shots.push(a); else score(w);
  const both = !two && w === 0 && G.npc < 1e8 && G.npc - a.shot < 60, name = two ? `Player ${w + 1} wins it` : k === 'test' ? sec(a.shot) : w === 0 ? (both ? 'By a hair!' : 'You got him first') : 'Too slow'; const lady = !two && G.foe.look.long; big(name.replace('him', lady ? 'her' : 'them').replace('them', lady ? 'her' : 'him'), rec.length ? 'New record: ' + rec.map(r => r === 'total' ? 'fastest shot' : 'fastest ' + r).join(', ') + '!' : '');
  const cell = (n, t) => `<div><span class="n">${n}</span><span>${t}</span></div>`; $('times').hidden = false; $('times').innerHTML = two ? cell(sec(a.shot), 'Player 1') + cell(sec(b.shot), 'Player 2') : (useCam() ? cell(sec(a.react), 'your reflex') + cell(sec(a.shot === null ? null : a.shot - a.react), 'your draw') : '') + (k === 'test' ? '' : cell(sec(a.shot), useCam() ? 'together' : 'you') + cell(sec(G.npc), G.foe.name)); if (k === 'test' && !useCam()) $('times').hidden = true; G.late = two && (a.shot === null || b.shot === null) ? (a.shot === null ? 1 : 2) : 0;
  setTimeout(() => snd.fx(w === 0 || two ? 'win' : 'lose'), 650);
}
function shoot(who) {
  snd.fx('shot'); const two = G.kind === 'two', V = world.look.clone(); if (who === 0) { S.my = 1; S.myKick = 1; if (two) { world.me.pose(1, 0, time); world.me.g.updateMatrixWorld(true); world.muzzle(world.me, V); world.fire(0, V, { x: 0, z: -1 }); } else { S.close = 1; V.set(.07, -.03, -.98).applyMatrix4(world.cam.matrixWorld); world.fire(0, V, { x: 0, z: -1 }); } }
  else { S.foe = 1; S.foeKick = 1; world.foe.pose(1, 0, time); world.foe.g.updateMatrixWorld(true); world.muzzle(world.foe, V); world.fire(1, V, { x: 0, z: 1 }); snd.fx('ricochet'); }
}
function after() {
  const k = G.kind, m = mine(); if (G.redo) { G.redo = false; return round(); }
  if (k === 'test') { if (G.shots.length < 5) return round(); const av = f => G.shots.reduce((s, q) => s + f(q), 0) / 5, t = av(q => q.shot), best = m.test === null || t < m.test, old = m.test; if (best) { m.test = Math.round(t); save(); } const c = useCam(), rank = c ? [[480, 'Lightning'], [580, 'Gunslinger'], [700, 'Deputy'], [900, 'Ranch hand'], [1e9, 'Tenderfoot']] : [[210, 'Lightning'], [250, 'Gunslinger'], [300, 'Deputy'], [380, 'Ranch hand'], [1e9, 'Tenderfoot']]; const fast = FOES.filter(f => f.ms * (c ? 1 : KEY) > t).length; return card(rank.find(r => t < r[0])[1], `<div class="nums">${c ? `<div><span class="n">${sec(av(q => q.react))}</span>reflex</div><div><span class="n">${sec(av(q => q.shot - q.react))}</span>draw</div>` : ''}<div><span class="n">${sec(t)}</span>${c ? 'together' : 'average'}</div></div><p>Average of five shots. ${best && old !== null ? 'Your best test so far!' : old !== null ? `Your best is ${sec(old)}.` : ''} Fast enough for ${fast} of the 10 on the wanted list.</p>`, 'Again', () => rerun({ kind: 'test' }), 'Home', home); }
  if (k === 'last') { if (G.lives <= 0) { const best = G.streak > m.streak; m.streak = Math.max(m.streak, G.streak); save(); return card(best ? 'New record!' : 'You are down', `<div class="nums"><div><span class="n">${G.streak}</span>beaten</div><div><span class="n">${m.streak}</span>your best</div><div><span class="n">${sec(m.total)}</span>fastest shot</div></div>`, 'Again', () => rerun({ kind: 'last' }), 'Home', home); } return G.over === 1 || G.win[1] ? round() || (G.win = [0, 0]) : nextFoe(); }
  const need = k === 'two' ? 3 : 2, w = G.win.findIndex(v => v >= need); if (w < 0) return round();
  if (k === 'two') return card(`Player ${w + 1} wins`, `<p>${G.win[0]} to ${G.win[1]}. The street is yours.</p>`, 'Rematch', () => rerun({ kind: 'two' }), 'Home', home);
  const i = G.i; if (w === 0) { const fresh = i === m.beaten; m.beaten = Math.max(m.beaten, i + 1); save(); return card(i === 9 && fresh ? 'Fastest hand in the West' : 'Caught!', `<p>${G.foe.name} is off the wall, and $${G.foe.pay.toLocaleString('en')} is yours.${i < 9 ? ` Next up: ${FOES[i + 1].name}.` : ''}</p>`, i < 9 ? 'Next duel' : 'Again', () => rerun({ kind: 'wanted', i: Math.min(9, i + 1) }), 'Wanted list', () => { home(); wanted(); }); }
  card(`${G.foe.name} wins`, `<p>${G.fouled ? 'Do not fall for tricks. Only the bell counts.' : `You need less than ${sec(G.foe.ms * (useCam() ? 1 : KEY))}. Keep your hand loose near your hip.`}</p>`, 'Try again', () => rerun({ kind: 'wanted', i }), 'Wanted list', () => { home(); wanted(); });
}
/* go again without setting up the camera */
function rerun(o) { if (useCam() && !cam.on) return begin(o); G = { ...o, win: [0, 0], shots: [], lives: 3, streak: 0 }; for (const h of H) h.arm(); nextFoe(); }

/* ===================== drawing ===================== */
const cx = $('cam').getContext('2d'), BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24]];
function drawCam() {
  const v = cam.video, W = 640, h = Math.round(640 / cam.aspect); if ($('cam').height !== h) $('cam').height = h; if (!cam.on || v.readyState < 2) { cx.fillStyle = '#2a1509'; return cx.fillRect(0, 0, W, h); } cx.save(); cx.translate(W, 0); cx.scale(-1, 1); cx.drawImage(v, 0, 0, W, h); cx.restore(); cx.lineCap = 'round'; cx.lineWidth = 8; cx.strokeStyle = '#ffcf73'; cx.beginPath();
  for (const l of cam.lm || []) for (const [a, b] of BONES) if (l[a][2] > .4 && l[b][2] > .4) { cx.moveTo((1 - l[a][0]) * W, l[a][1] * h); cx.lineTo((1 - l[b][0]) * W, l[b][1] * h); } cx.stroke();
}
function tick(dt) {
  time += dt; now = clock(); if (state === 'setup') setupTick(); if (state === 'duel' && G) duelTick(dt);
  if (state === 'card' && useCam() && cam.on) { const up = now - H[0].seenAt < 500 && H[0].up; upFor = up ? upFor + dt : Math.min(0, upFor + dt); if (upFor > .9) { upFor = -1; $('cGo').click(); } }
  const go = (k, v, r) => S[k] += clamp(v - S[k], -r * dt, r * dt), live = G && (state === 'duel' || state === 'card'); if (S.fallFoe) go('foeFall', 1, 1.05); if (S.fallMe) go('myFall', 1, 1.25); go('foeKick', 0, 5); go('myKick', 0, 5); if (S.bell > 0 && G?.phase !== 'draw') go('bell', 0, .3);
  if (live && state === 'duel') { const up = i => { if (!useCam()) return H[i].upAt !== null && G.phase !== 'ready' ? 1 : 0; const h = H[i], r = h.rest ? h.rest[h.hand ?? 1] : 1; return clamp((r - .08 - h.h) / Math.max(.2, r - .6), 0, 1); }; const k = 1 - Math.exp(-dt * 28); S.my += (up(0) - S.my) * k; if (G.kind === 'two') S.foe += (up(1) - S.foe) * k; }
}
function draw(dt) { if (state !== 'wanted' && state !== 'rec') world.draw(dt, time, S, calm); if (!$('cam').hidden) { drawCam(); $('cam').style.visibility = state === 'duel' && G?.phase === 'end' ? 'hidden' : ''; } }
let then = 0, slow = 0, fr = 0; function loop(t) { requestAnimationFrame(loop); const raw = (t - then) / 1000, dt = clamp(raw, 0, .06); then = t; tick(dt); draw(dt); if (state === 'duel' && raw < .5) { slow += raw; if (++fr === 60) { if (slow / 60 > .024) { if (world.ratio > .8) { world.ratio = Math.max(.75, world.ratio * .75); world.size(); } else world.sun.castShadow = false; } slow = fr = 0; } } }
addEventListener('resize', () => world.size()); home(); if (!window.__manual) requestAnimationFrame(t => { then = t; loop(t); });
window.__duel = { tick, draw, world, cam, S, H, begin, home, press, store, set clock(f) { clock = f; }, get G() { return G; }, get state() { return state; }, get now() { return now; } };
