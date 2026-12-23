/* Records, kept in this browser only. Camera and key times are not comparable, so they are kept apart */
const KEY = 'draw-at-noon-v1', side = () => ({ reflex: null, draw: null, total: null, shots: [], beaten: 0, streak: 0, test: null }), fresh = () => ({ cam: side(), key: side(), set: { input: 'camera', sound: true } });
export const store = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k of ['cam', 'key', 'set']) Object.assign(store[k], s[k]); } catch { }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { } };
export const mine = () => store.set.input === 'camera' ? store.cam : store.key;
/* returns which records fell */
export function log(react, total) {
  const m = mine(), draw = total - react, r = []; for (const [k, v] of [['reflex', react], ['draw', draw], ['total', total]]) { if (k === 'draw' && store.set.input !== 'camera') continue; if (m[k] === null || v < m[k]) { if (m[k] !== null) r.push(k); m[k] = Math.round(v); } }
  m.shots.push([Math.round(react), Math.round(total)]); m.shots = m.shots.slice(-60); save(); return r;
}
export function clearAll() { const { set } = store; Object.assign(store, fresh(), { set }); save(); }
