/* Small tools for building things in code */
import * as T from '../vendor/three.module.min.js';
export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), C = h => new T.Color(h), ease = t => t * t * (3 - 2 * t);
export const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z = 0) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = ease(x - X), v = ease(y - Y), w = ease(z - Z), h = (a, b, c) => hash(X + a, Y + b, Z + c); return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w); }
export const fbm = (x, y, z = 0, n = 4) => { let s = 0, a = .5; while (n-- > 0) { s += a * noise(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z *= 2.03; a *= .5; } return s; };
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
export const cyl = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n), ball = (r, d = 24) => new T.SphereGeometry(r, d, Math.round(d * .7)), pill = (r, l) => new T.CapsuleGeometry(r, l, 6, 16);
/* a box whose texture keeps its real size; grain runs along the longest side */
export function box(x, y, z) { const g = new T.BoxGeometry(x, y, z), u = g.attributes.uv, f = [[z, y], [z, y], [x, z], [x, z], [x, y], [x, y]]; const o = Math.abs(x * 3.7 + y * 5.1 + z * 7.3) % 1; for (let i = 0; i < 24; i++) { const [a, b] = f[i >> 2], p = u.getX(i) * a, q = u.getY(i) * b; if (b > a) u.setXY(i, q / 2 + o, p / 2 + o); else u.setXY(i, p / 2 + o, q / 2 + o); } return g; }
export function join(parts) {
  const P = [], N = [], K = [], I = [], U = [], v = new T.Vector3(), n = new T.Vector3();
  for (const [geo, color, m] of parts) {
    const g = geo.clone(); if (m) g.applyMatrix4(m); const b = P.length / 3, p = g.attributes.position, q = g.attributes.normal, uv = g.attributes.uv, fixed = typeof color === 'function' ? null : C(color);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n.fromBufferAttribute(q, i); const c = fixed || color(v, n); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); K.push(c.r, c.g, c.b); U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); }
    for (let i = 0; i < (g.index ? g.index.count : p.count); i++) I.push(b + (g.index ? g.index.getX(i) : i));
  }
  const o = new T.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ['uv', U, 2]]) o.setAttribute(k, new T.Float32BufferAttribute(a, s)); o.setIndex(I); return o;
}
/* turned on a lathe through [radius, height] points */
export const turn = (pts, n = 28) => { const s = new T.SplineCurve(pts.map(a => new T.Vector2(...a))).getPoints(28); for (const v of s) v.x = Math.max(0, v.x); return new T.LatheGeometry(s, n); };
export function canvasTex(w, h, paint, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
export function planks() {
  return canvasTex(512, 512, (q, w) => {
    const im = q.createImageData(w, w), rows = 8, r = w / rows;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const k = Math.floor(y / r), e = Math.min(y % r, r - y % r), g = fbm(x / 90 + k * 13, y / 5.5, k, 3), f = noise(x / 7, y / 1.6, k + 40); let v = 165 + hash(k, 3) * 45 + (g - .45) * 130 + (f - .5) * 34; if (e < 2.2) v *= .32 + e * .22; im.data.set([v, v, v, 255], (y * w + x) * 4); } q.putImageData(im, 0, 0);
    for (let k = 0; k < rows; k++) for (const x of [14, 270]) for (const y of [16, 48]) { q.fillStyle = '#2a2320'; q.beginPath(); q.arc(x, k * r + y, 2.6, 0, 7); q.fill(); }
  });
}
