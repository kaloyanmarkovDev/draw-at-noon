/* Gunslingers, their clothes and their revolvers */
import * as T from '../vendor/three.module.min.js';
import { mix, clamp, C, fbm, noise, at, cyl, ball, pill, join, turn, canvasTex, ease } from './shapes.js';

/* a single action revolver; barrel along -z, up is +y, held at the origin */
export function gunGeo() {
  const S = '#4a4d55', D = '#2b2d33', W = '#5e2f1a', B = '#b08a45', X = Math.PI / 2, p = [];
  p.push([cyl(.0095, .0105, .2, 20), S, at(0, .052, -.195, X)], [cyl(.005, .005, .15, 12), S, at(.011, .036, -.165, X)], [new T.BoxGeometry(.004, .012, .012), D, at(0, .066, -.288)], [cyl(.0062, .0062, .003, 14), '#08080a', at(0, .052, -.2958, X)]);
  p.push([cyl(.0245, .0245, .05, 28), S, at(0, .043, -.062, X)]); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .5; p.push([pill(.0052, .022), D, at(Math.cos(a) * .0235, .043 + Math.sin(a) * .0235, -.074, X)]); }
  p.push([new T.BoxGeometry(.017, .009, .075), S, at(0, .072, -.062)], [new T.BoxGeometry(.018, .02, .078), S, at(0, .017, -.06)], [new T.BoxGeometry(.02, .056, .026), S, at(0, .042, -.024)], [new T.BoxGeometry(.018, .044, .012), S, at(0, .044, -.094)]);
  p.push([new T.TorusGeometry(.017, .0024, 8, 24), B, at(0, -.004, -.045, 0, X)], [new T.BoxGeometry(.004, .018, .004), D, at(0, 0, -.043, .3)], [new T.BoxGeometry(.006, .026, .009), D, at(0, .078, -.008, .55)], [new T.BoxGeometry(.008, .005, .014), D, at(0, .088, .004, .3)]);
  p.push([pill(.0155, .05).scale(.85, 1, 1.05), W, at(0, -.008, .012, -.42)], [pill(.0175, .026).scale(.85, 1, 1.15), W, at(0, -.05, .03, -.7)]);
  return join(p);
}
let folds, hide; const texs = () => {
  folds ||= canvasTex(128, 128, (q, w) => { const im = q.createImageData(w, w); for (let i = 0; i < w * w; i++) { const x = i % w, y = i / w | 0, v = 255 * clamp(Math.abs(fbm(x / 24, y / 12, 2, 3) - .43) * 3 + noise(x / 1.5, y / 1.5) * .16, 0, 1); im.data.set([v, v, v, 255], i * 4); } q.putImageData(im, 0, 0); }, false);
  hide ||= canvasTex(128, 128, (q, w) => { const im = q.createImageData(w, w); for (let i = 0; i < w * w; i++) { const x = i % w, y = i / w | 0, v = 255 * clamp(fbm(x / 9, y / 9, 5, 4), 0, 1); im.data.set([v, v, v, 255], i * 4); } q.putImageData(im, 0, 0); }, false);
  for (const t of [folds, hide]) t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
};
const std = (color, roughness = .85, o = {}) => new T.MeshStandardMaterial({ color, roughness, ...o });
const cloth = c => std(c, .92, { bumpMap: folds, bumpScale: 1.6 }), leather = c => std(c, .55, { bumpMap: hide, bumpScale: 1.1 });
export const steel = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .65 });

/* look: { coat, shirt, pants, hat, skin, hair, mous, beard, bandana, long, vest, poncho, w } */
export class Gunslinger {
  constructor(look) {
    texs(); const k = look, coat = cloth(k.coat), shirt = cloth(k.shirt), pants = cloth(k.pants), hat = leather(k.hat), skin = std(k.skin, .62, { bumpMap: hide, bumpScale: .35 }), hair = std(k.hair, .95), boot = leather('#3a2417'), belt = leather('#4a2c18'), brass = std('#c79a45', .3, { metalness: .85 }), dark = std('#15100d', .4);
    const mesh = (g, m, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; }, X = Math.PI / 2, wide = k.w || 1;
    this.g = new T.Group(); this.root = grp(this.g); this.hips = grp(this.root, 0, .93, 0);
    this.legs = [-1, 1].map(d => {
      const h = grp(this.hips, d * .1, -.02, 0); mesh(turn([[0, -.47], [.068, -.46], [.075, -.36], [.093, -.18], [.108, -.02], [.09, .06], [0, .1]]), pants, h);
      const n = grp(h, 0, -.44, 0); mesh(turn([[0, -.2], [.082, -.19], [.074, -.08], [.07, .02], [0, .06]]), pants, n); mesh(turn([[0, -.455], [.052, -.45], [.056, -.36], [.074, -.22], [.084, -.1], [.078, -.095], [0, -.12]]), boot, n);
      const f = grp(n, 0, -.44, 0); mesh(pill(.045, .16).scale(.95, 1, .8), boot, f, 0, .005, -.075, X); mesh(new T.BoxGeometry(.07, .05, .07), boot, f, 0, -.02, .02); mesh(new T.TorusGeometry(.055, .005, 8, 24), brass, f, 0, .05, 0, X); mesh(cyl(.02, .02, .006, 10), brass, f, 0, .05, .085, 0, 0, X); f.rotation.y = -d * .3; return { h, n, f, d };
    });
    const t = this.torso = grp(this.hips, 0, 0, 0); t.scale.x = wide;
    mesh(turn([[0, -.1], [.14, -.09], [.158, 0], [.15, .1], [.162, .25], [.19, .38], [.178, .47], [.1, .54], [.06, .57], [0, .58]]), shirt, t).scale.z = .68;
    for (let i = 0; i < 4; i++) mesh(ball(.007, 10), dark, t, 0, .14 + i * .075, -.103 - i * .008);
    /* waistcoat or long coat, open at the front */
    const open = k.vest ? .34 : .5, a0 = Math.PI + open, len = Math.PI * 2 - open * 2, wrap = (pts, m) => { const s = new T.SplineCurve(pts.map(a => new T.Vector2(...a))).getPoints(24); m.side = T.DoubleSide; const o = mesh(new T.LatheGeometry(s, 40, a0, len), m, t); o.scale.z = .74; return o; };
    if (k.poncho) { const g = turn([[.33, .02], [.31, .12], [.26, .3], [.2, .45], [.1, .54], [.07, .56]], 48), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + .05 * Math.sin(a * 9) * clamp((.45 - y) * 3, 0, 1); p.setXYZ(i, p.getX(i) * f, y - .06 * Math.abs(Math.cos(a)) * clamp((.4 - y) * 3, 0, 1), p.getZ(i) * f * .72); } g.computeVertexNormals(); const m = std('#ffffff', .95, { side: T.DoubleSide, map: canvasTex(64, 256, (q, w, h) => { q.fillStyle = k.coat; q.fillRect(0, 0, w, h); q.fillStyle = k.poncho; for (const [y, s] of [[22, 12], [44, 4], [90, 18], [118, 4], [170, 8]]) q.fillRect(0, h - y - s, w, s); }), bumpMap: folds, bumpScale: 1 }); mesh(g, m, t); }
    else if (k.vest) wrap([[.172, -.06], [.17, .06], [.17, .2], [.2, .38], [.19, .47], [.115, .545]], coat);
    else { wrap([[.31, -.62], [.27, -.4], [.21, -.12], [.18, .04], [.182, .2], [.215, .38], [.2, .48], [.11, .56]], coat); for (const d of [-1, 1]) mesh(pill(.016, .24).scale(1.5, 1, .6), coat, t, d * .085, .4, -.128, .22, 0, d * .28); }
    mesh(turn([[0, -.085], [.168, -.08], [.168, -.035], [0, -.03]]), belt, t).scale.z = .76; mesh(new T.BoxGeometry(.05, .04, .008), brass, t, 0, -.058, -.13); for (let i = -7; i < 8; i++) { const a = i * .24; if (Math.abs(i) > 1) mesh(pill(.0055, .022), brass, t, Math.sin(a) * .171, -.056, -Math.cos(a) * .131); }
    if (k.star) mesh(new T.CylinderGeometry(.034, .034, .006, 5), std('#d9c27a', .25, { metalness: .9 }), t, -.1, .36, -.135, X, 0, .25);
    /* neck and head */
    mesh(cyl(.052, .062, .14, 20), skin, t, 0, .59, .0); if (k.bandana) { mesh(new T.TorusGeometry(.06, .024, 12, 32), cloth(k.bandana), t, 0, .555, -.004, X); mesh(new T.ConeGeometry(.055, .13, 4), cloth(k.bandana), t, 0, .5, -.095, Math.PI - .15).scale.z = .35; }
    const H = this.head = grp(t, 0, .66, 0); H.scale.x = 1 / wide; mesh(turn([[0, -.035], [.045, -.03], [.062, .005], [.073, .06], [.079, .11], [.076, .165], [.05, .205], [0, .218]]), skin, H).scale.z = 1.18;
    mesh(new T.ConeGeometry(.0165, .052, 14), skin, H, 0, .09, -.097, -.16).scale.z = 1.25; mesh(ball(.0135, 14), skin, H, 0, .073, -.105); for (const d of [-1, 1]) {
      mesh(ball(.018, 14), skin, H, d * .079, .092, .005).scale.set(.5, 1.25, .8); mesh(ball(.0112, 16), std('#efe8dc', .3), H, d * .03, .116, -.079); mesh(ball(.0056, 12), dark, H, d * .03, .1155, -.0886); mesh(pill(.0125, .012).scale(1, .42, .8), skin, H, d * .03, .1225, -.081, 0, 0, X * 0 + d * .12);
      mesh(pill(.0058, .026), hair, H, d * .031, .137, -.0865, 0, d * -.28, X + d * -.22); mesh(ball(.02, 14), skin, H, d * .044, .078, -.066); mesh(pill(.012, .05), hair, H, d * .072, .115, .012);
      if (k.mous) mesh(pill(.0085, .034), hair, H, d * .021, .053, -.093, 0, d * -.35, X + d * -.38); if (k.mous === 2) mesh(pill(.0065, .034), hair, H, d * .043, .03, -.078, 0, 0, d * .12);
    }
    mesh(pill(.0048, .026), std('#8d4a3c', .6), H, 0, .038, -.0845, 0, 0, X); if (k.beard) mesh(turn([[0, -.11 * k.beard], [.034, -.085 * k.beard], [.06, -.01], [.071, .035], [.0, .04]]), hair, H, 0, .005, -.014).scale.z = 1.22;
    mesh(turn([[0, .06], [.077, .06], [.083, .12], [.078, .19], [0, .222]]), hair, H, 0, 0, .012).scale.z = 1.1; if (k.long) mesh(turn([[0, -.17], [.05, -.16], [.074, -.04], [.082, .1], [0, .15]]), hair, H, 0, 0, .035).scale.z = .75;
    /* hat: a pinched crown and a brim that curls up at the sides */
    const hg = this.hat = grp(H, 0, .158, .002); hg.rotation.x = .07; const b = new T.RingGeometry(.07, .185, 56, 8), bp = b.attributes.position; b.rotateX(-X); for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i), r = Math.hypot(x, z), e = clamp((r - .08) / .105, 0, 1), s = Math.abs(x) / r; bp.setY(i, e * e * (s * s * .062 - (1 - s) * .02)); bp.setX(i, x * (1 - .1 * e * s)); } b.computeVertexNormals(); hat.side = T.DoubleSide; mesh(b, hat, hg);
    const cr = turn([[.088, -.004], [.089, .03], [.084, .075], [.075, .108], [.045, .122], [0, .112]], 40), cp = cr.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), f = clamp((y - .05) / .07, 0, 1); cp.setXYZ(i, x * (1 - .24 * f * clamp(-z / .08 + .35, 0, 1)), y - f * .026 * Math.exp(-x * x / .0005), z * 1.17); } cr.computeVertexNormals(); mesh(cr, hat, hg); mesh(turn([[.0895, .004], [.0915, .008], [.0905, .026], [.0885, .029]], 40), std(k.band || '#1c120c', .6), hg).scale.z = 1.17;
    /* arms */
    this.arms = [-1, 1].map(d => {
      const sh = grp(t, d * .2, .435, 0); mesh(turn([[0, -.33], [.052, -.32], [.058, -.22], [.069, -.08], [.076, .0], [.055, .05], [0, .066]]), k.vest || k.poncho ? shirt : coat, sh);
      const el = grp(sh, 0, -.29, 0); mesh(turn([[0, -.255], [.043, -.25], [.046, -.2], [.053, -.08], [.055, .0], [0, .05]]), k.vest || k.poncho ? shirt : coat, el); mesh(cyl(.046, .044, .05, 20), k.glove ? leather(k.glove) : shirt, el, 0, -.245);
      const h = grp(el, 0, -.285, 0), hm = k.glove ? leather(k.glove) : skin; mesh(ball(.036, 18), hm, h, 0, -.02).scale.set(.62, 1.2, 1); const f = grp(h, 0, -.05, 0); for (let i = 0; i < 4; i++) { mesh(pill(.0082, .032), hm, f, 0, -.022, -.024 + i * .0165); mesh(pill(.0075, .022), hm, f, -d * .008, -.05, -.024 + i * .0165, 0, 0, -d * .45); } mesh(pill(.009, .035), hm, h, -d * .012, -.03, -.036, .5);
      return { sh, el, h, f, d };
    });
    /* holster low on the right leg, gun in it or in the hand */
    const hol = this.hol = grp(this.legs[1].h, .118 * wide, -.06, 0); mesh(turn([[.0, -.2], [.024, -.19], [.036, -.08], [.045, .0], [.047, .01]]), belt, hol, 0, 0, -.004).scale.x = .62; mesh(new T.TorusGeometry(.105, .008, 8, 36), belt, this.legs[1].h, 0, -.2, 0, X);
    const gm = steel(), gg = gunGeo(); this.gunIn = mesh(gg, gm, hol, 0, .035, .0, -X); this.gunOut = mesh(gg, gm, this.arms[1].h, 0, -.055, -.005, -X); this.gunOut.scale.setScalar(1.12); this.gunIn.scale.setScalar(1.12);
    this.seed = Math.abs(C(k.coat).getHex() % 97); this.pose(0, 0, 0, 0);
  }
  /* a: 0 hand at the holster, 1 gun aimed. fall: 0 to 1. kick: recoil. nerve: twitch before the draw */
  pose(a, fall, time, kick = 0, nerve = 0) {
    const e = ease(clamp(a, 0, 1)), b = Math.sin(time * 1.7 + this.seed), up = Math.sin(e * Math.PI), f = ease(clamp(fall * 1.6, 0, 1)), g = ease(clamp(fall * 1.5 - .5, 0, 1));
    this.gunOut.visible = a > .14; this.gunIn.visible = !this.gunOut.visible;
    const R = this.arms[1], L = this.arms[0], tw = nerve * Math.sin(time * 34) * .05;
    R.sh.rotation.set(mix(-.16, 1.42, e) - up * .25 + kick * .28 + f * .5 + tw, 0, mix(.3, -.12, e) + f * .9); R.el.rotation.x = mix(.42, .1, e) + up * 1.05 + kick * .35; R.h.rotation.x = kick * .4; R.f.rotation.z = Math.sin(time * 5.5 + this.seed) * .16 * (1 - e) + (a > .14 ? -1.1 : 0);
    L.sh.rotation.set(-.12 - e * .2 + f * .8, 0, -.27 - e * .1 - f * .9); L.el.rotation.x = .42 + e * .1; L.f.rotation.z = -Math.sin(time * 4.3 + this.seed) * .12;
    for (const l of this.legs) { l.h.rotation.set(f * .95 * (1 - g * .7), 0, l.d * .15); l.n.rotation.x = -f * 1.9 * (1 - g * .75); l.f.rotation.x = f * .9 * (1 - g); }
    this.root.position.set(0, -.012 - f * .4 * (1 - g) + b * .002, g * .35); this.root.rotation.x = g * 1.45; if (g > 0) this.root.position.y = mix(this.root.position.y, .14, g);
    this.torso.rotation.set(-.03 + e * .02 + kick * -.03 + f * (1 - g) * -.35, -e * .16, b * .008); this.torso.scale.y = 1 + b * .006; this.head.rotation.set(-.05 + f * -.3 * (1 - g), e * .14 + Math.sin(time * .5 + this.seed) * .03, 0);
    const h = ease(clamp(fall * 1.3, 0, 1)); this.hat.position.set(h * .25, .158 + Math.sin(h * Math.PI * .8) * .6, .002 + h * .55); this.hat.rotation.set(.07 + h * 3.5, h * 4, h * 1.2);
  }
}
