/* The town: street, houses, church bell, desert, light. And the camera work of a duel */
import * as T from '../vendor/three.module.min.js';
import { mix, clamp, C, hash, noise, fbm, at, cyl, ball, box, join, turn, canvasTex, planks, ease } from './shapes.js';
import { Gunslinger, gunGeo, steel } from './people.js';

const TIMES = [
  { sky: '#3f7fc4', low: '#ead9b8', sun: '#fff0d4', glow: '#fff3d8', si: 4, el: 52, az: 2.55, amb: .75, lamp: 0 },
  { sky: '#4a5a94', low: '#f7b070', sun: '#ffb068', glow: '#ff9a4c', si: 4, el: 15, az: 2.35, amb: .62, lamp: .7 },
  { sky: '#060c20', low: '#263a5e', sun: '#a9c2ff', glow: '#7f9fdc', si: 1.7, el: 38, az: 2.3, amb: .5, lamp: 1 },
].map(t => ({ ...t, ...Object.fromEntries(['sky', 'low', 'sun', 'glow'].map(k => [k, C(t[k])])) }));
const GLSL = `float hh(vec2 p){p=mod(p,2039.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.3)*.15+vn(p*8.3)*.08;}\n`;

const GAP = 6; /* metres between the two in a two-player duel */
export class World {
  constructor(canvas) {
    const R = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; this.ratio = Math.min(devicePixelRatio || 1, 1.5);
    const S = this.scene = new T.Scene(); S.fog = new T.Fog(0xffffff, 40, 420); this.cam = new T.PerspectiveCamera(38, 1, .05, 1500); S.add(this.cam);
    this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); Object.assign(sc.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 }); sc.bias = -.0004; sc.normalBias = .02; S.add(this.sun, this.sun.target); this.dir = new T.Vector3();
    this.skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C('#fff') }, b: { value: C('#fff') }, g: { value: C('#fff') }, l: { value: this.dir }, n: { value: 0 }, t: { value: 0 }, env: { value: 0 } },
      vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: GLSL + `varying vec3 p;uniform vec3 a,b,g,l;uniform float n,t,env;void main(){vec3 d=normalize(p);float h=d.y,s=max(dot(d,normalize(l)),0.);vec3 c=mix(b,a,pow(smoothstep(-.02,.6,h),.6));c=mix(c,g,.5*pow(s,6.)*(1.-smoothstep(0.,.5,h))*(1.-n));
        if(h>.01){vec2 q=d.xz/(h+.14)*.9+vec2(t*.005,0.);float f=fb(q*vec2(1.,2.2)+fb(q*1.7)*.7);float k=smoothstep(.55,.95,f)*smoothstep(.02,.2,h);c=mix(c,mix(b,vec3(1.),.45)*(1.-n*.75),k*.6);}
        vec3 st=floor(d*240.);float r=fract(sin(dot(st,vec3(12.9,78.2,37.7)))*43758.5);c+=n*step(.998,r)*fract(r*7919.)*smoothstep(.05,.3,h);
        if(env<.5){c+=g*(pow(s,700.)*.9+pow(s,60.)*.25)*(1.-n*.5);c=mix(c,vec3(1.,.98,.92),smoothstep(.9996,.9998,s));}else{c=mix(vec3(dot(c,vec3(.3,.5,.2)))*1.05,c,.6);c=mix(mix(b,vec3(.62,.46,.32),.65)*(.7-n*.5),c,smoothstep(-.1,.03,h));}
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` });
    const dome = new T.Mesh(new T.SphereGeometry(1300, 40, 28), this.skyM); dome.renderOrder = -2; S.add(dome); this.pm = new T.PMREMGenerator(R); this.envS = new T.Scene(); this.envS.add(new T.Mesh(new T.SphereGeometry(50, 32, 24), this.skyM));
    this.std = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...o }); const add = (g, m, sh = true) => { const o = new T.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; S.add(o); return o; };

    /* sand with ruts, hoof marks and stones */
    const gm = new T.MeshStandardMaterial({ color: '#c79c6c', roughness: 1 }); gm.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = 'varying vec3 vW;\n' + GLSL + `float ht(vec2 q){float r=0.;for(int i=0;i<4;i++){float x=q.x-(float(i)*1.5-2.4+sin(q.y*.13+float(i)*1.9)*.5);r+=smoothstep(.13,.03,abs(x))*(.5+.5*vn(q*vec2(2.,.6)+float(i)*9.));}return fb(q*.8)*.12+fb(q*4.)*.035+vn(q*22.)*.007-r*.022+smoothstep(.8,.95,vn(q*7.))*.02;}\n` + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>\nfloat ds=length(vViewPosition);vec2 q=vW.xz;float f=fb(q*.45),f2=fb(q*3.);diffuseColor.rgb*=.72+.38*f+.2*(f2-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.24,.12),smoothstep(30.,160.,length(q))*.45);diffuseColor.rgb*=1.-.35*smoothstep(.9,.97,vn(q*17.))*(1.-smoothstep(6.,16.,ds));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{float e=mix(.012,.2,smoothstep(3.,40.,ds));float a=ht(q),b=ht(q+vec2(e,0.)),c=ht(q+vec2(0.,e));normal=normalize(normal-(viewMatrix*vec4((b-a)/e,0.,(c-a)/e,0.)).xyz*(1.-.6*smoothstep(20.,120.,ds)));}`);
    }; const gg = new T.PlaneGeometry(1400, 1400, 1, 1); gg.rotateX(-Math.PI / 2); add(gg, gm, false);

    this.town(add); this.desert(add); this.live(add);
    /* your own arm and gun, seen from your eyes */
    this.mine = new T.Group(); this.cam.add(this.mine); const gun = new T.Mesh(gunGeo(), steel()); gun.scale.setScalar(1.15); this.mine.add(gun); const skin = new T.MeshStandardMaterial({ color: '#c08a64', roughness: .6 }), slv = new T.MeshStandardMaterial({ color: '#6d3a24', roughness: .9 }), arm = new T.Group(); this.mine.add(arm); const put = (g, m, x, y, z, rx = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); arm.add(o); return o; };
    put(ball(.04, 20), skin, .004, -.03, .042).scale.set(.75, 1.1, .95); for (let i = 0; i < 3; i++) put(new T.CapsuleGeometry(.0105, .034, 6, 12), skin, -.004, -.018 - i * .021, -.004 + i * .009, 0, 1.4); put(new T.CapsuleGeometry(.0095, .04, 6, 12), skin, .019, .006, -.028, 1.5); put(new T.CapsuleGeometry(.011, .038, 6, 12), skin, -.018, .022, .008, 1.1); put(turn([[0, -.02], [.031, -.01], [.033, .06], [.036, .1]]), skin, .006, -.045, .062, 1.45); put(turn([[.043, 0], [.045, .02], [.05, .15], [.062, .42], [.06, .5]]), slv, .008, -.052, .13, 1.45);
    this.flashes = [0, 1].map(() => { const g = new T.Group(), t = canvasTex(128, 128, q => { const r = q.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, '#fffbe8'); r.addColorStop(.25, '#ffd673'); r.addColorStop(.55, '#ff8a2a88'); r.addColorStop(1, '#ff5a0000'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); }); for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.PlaneGeometry(.5, i ? .13 : .3), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false })); m.rotation.z = i * 1.05 + .4; g.add(m); } const l = new T.PointLight('#ffb050', 0, 12); g.add(l); g.l = l; g.visible = false; S.add(g); return g; });
    this.foe = null; this.me = null; this.time = 0; this.camP = new T.Vector3(0, 1.6, 0); this.look = new T.Vector3(0, 1.3, -7.5); this.setTime(0); this.size();
  }

  town(add) {
    const wood = planks(); wood.wrapS = wood.wrapT = T.RepeatWrapping; const W = this.std({ map: wood, bumpMap: wood, bumpScale: 1.2 }), parts = [], glow = []; const P = (g, c, m) => parts.push([g, c, m]);
    const NAMES = [['SALOON', '#8c3b2a', '#f2d9a0', 9, 6.4], ['GENERAL STORE', '#5f7467', '#f3e6c4', 8, 5.6], ['BANK', '#a9834f', '#2c1b10', 7, 6], ['HOTEL', '#6d7f94', '#f4e8cf', 9, 7.4], ['UNDERTAKER', '#3f3732', '#d8c7a4', 6.5, 5.2], ['SHERIFF', '#9a7a58', '#241710', 7, 5], ['BLACKSMITH', '#6b4a35', '#ecd3a0', 8, 5.4], ['BARBER', '#b9a88a', '#7b2018', 6, 5.4], ['STABLES', '#7c4b32', '#efd9ae', 9.5, 6.2], ['ASSAY OFFICE', '#7d8a6b', '#2b1c10', 6.5, 5]];
    this.signs = []; for (const side of [-1, 1]) {
      let z = 9; for (let i = 0; i < 5; i++) {
        const [name, col, ink, w, h] = NAMES[(side > 0 ? 5 : 0) + i], x0 = side * 7.4, zc = z - w / 2, D = 8, dk = '#' + C(col).multiplyScalar(.55).getHexString(), tr = '#' + C(col).lerp(C('#f3e2c2'), .55).getHexString(), at2 = (dx, y, dz, rx = 0, ry = 0, rz = 0) => at(x0 + side * dx, y, zc + dz, rx, ry, rz); z -= w + (i === 2 ? 3 : .9);
        P(box(D, h - 1.2, w), dk, at2(D / 2 + .1, (h - 1.2) / 2, 0)); P(box(.24, h, w + .1), col, at2(0, h / 2, 0)); for (const [y, s, o] of [[h, .3, .5], [h - .28, .16, .34], [3.15, .14, .16]]) P(box(o, s, w + .1 + o * .5), tr, at2(-.1, y, 0)); if (i % 2 === 0) P(box(.26, .9, w * .45), col, at2(0, h + .45, 0)), P(box(.5, .16, w * .5), tr, at2(-.1, h + .95, 0)); for (const d of [-1, 1]) P(box(.16, h, .2), tr, at2(-.14, h / 2, d * (w / 2 - .06)));
        /* boardwalk with a roof on posts */
        P(box(2, .24, w), '#8d6f52', at2(-1.05, .12, 0)); P(box(2.3, .09, w + .3), '#6c5240', at2(-1.05, 2.98, 0, 0, 0, side * .09)); const n = Math.round(w / 2.4); for (let k = 0; k <= n; k++) { const zz = -w / 2 + .15 + k * (w - .3) / n; P(box(.13, 2.72, .13), tr, at2(-1.95, 1.5, zz)); P(box(.5, .07, .07), tr, at2(-1.75, 2.62, zz, 0, 0, side * -.75)); } for (let k = 0; k < n; k++) if (k !== n >> 1) P(box(.07, .07, (w - .3) / n), tr, at2(-1.95, 1.12, -w / 2 + .15 + (k + .5) * (w - .3) / n));
        /* door and windows */
        P(box(.1, 2.3, 1.25), tr, at2(-.13, 1.35, 0)); if (name === 'SALOON') { P(box(.08, 2.1, 1.05), '#120b08', at2(-.16, 1.3, 0)); for (const d of [-1, 1]) P(box(.05, 1.1, .5), '#a5643a', at2(-.22, 1.35, d * .27, 0, d * .25)); } else { P(box(.08, 2.1, 1.05), '#4d2f1e', at2(-.16, 1.3, 0)); P(ball(.04, 10), '#c9a050', at2(-.24, 1.25, .4)); }
        const win = (y, dz, ww, hh) => { P(box(.12, hh + .24, ww + .24), tr, at2(-.12, y, dz)); glow.push([box(.05, hh, ww), '#ffffff', at2(-.17, y, dz)]); P(box(.05, hh, .05), tr, at2(-.2, y, dz)); P(box(.05, .05, ww), tr, at2(-.2, y, dz)); P(box(.22, .07, ww + .36), tr, at2(-.2, y - hh / 2 - .14, dz)); }; for (const d of [-1, 1]) win(1.6, d * w * .31, 1.25, 1.25); if (h > 5.8) for (const d of [-1, 0, 1]) win(h > 7 ? 4.3 : 4.05, d * w * .3, .85, 1.1);
        const st = canvasTex(1024, 160, (q, a, b) => { const pale = C(ink).getHSL({}).l > .5; q.fillStyle = pale ? dk : tr; q.fillRect(0, 0, a, b); q.strokeStyle = ink; q.lineWidth = 7; q.strokeRect(13, 13, a - 26, b - 26); q.fillStyle = ink; q.font = '110px Rye,"Rockwell Extra Bold",Rockwell,serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(name, a / 2, b / 2 + 8, a - 90); q.globalAlpha = .16; q.fillStyle = '#3a2412'; for (let k = 0; k < 500; k++) q.fillRect(hash(k, i) * a, hash(k, 7) * b, hash(k, 9) * 60, 1.5); }); const sg = add(new T.PlaneGeometry(w * .74, w * .74 * .156), new T.MeshStandardMaterial({ map: st, roughness: .9 })); sg.position.set(x0 - side * .2, h > 5.8 ? h - .85 : 3.95, zc); sg.rotation.y = -side * Math.PI / 2;
        /* things on the boardwalk */
        const rz = hash(i, side + 3); if (rz > .35) { const bz = w * .42; P(turn([[0, .24], [.27, .245], [.34, .62], [.27, 1.03], [.24, 1.03], [0, 1.0]]), '#8a5c36', at2(-.75, 0, bz)); for (const y of [.42, .86]) P(new T.TorusGeometry(.325, .016, 8, 32), '#4b4a4c', at2(-.75, y, bz, Math.PI / 2)); } if (rz < .7) { P(box(.6, .5, .6), '#a07a50', at2(-.7, .5, -w * .42)); P(box(.42, .36, .42), '#8c6a46', at2(-.72, .93, -w * .42, 0, .4)); }
        if (i % 2) { for (const d of [-1, 1]) P(cyl(.055, .065, 1.15, 10), '#6d5038', at(side * 4.6, .55, zc + d * 1.3)); P(cyl(.045, .045, 3, 10), '#7b5c42', at(side * 4.6, 1.03, zc, Math.PI / 2)); }
      }
    }
    /* church at the end of the street */
    const cz = -52, w = '#e6dcc8', tr = '#cfc2a8'; P(box(9, 6, 13), w, at(0, 3, cz - 7)); const rf = new T.CylinderGeometry(.01, 5.6, 3.2, 4, 1); rf.rotateY(Math.PI / 4); rf.scale(1.18, 1, 1.72); P(rf, '#5d4a40', at(0, 7.6, cz - 7)); P(box(3.4, 9.5, 3.4), w, at(0, 4.75, cz)); for (const y of [6.2, 9.5]) P(box(3.8, .26, 3.8), tr, at(0, y, cz)); for (const a of [-1, 1]) for (const b of [-1, 1]) P(box(.42, 2.4, .42), w, at(a * 1.35, 10.8, cz + b * 1.35)); P(box(3.8, .26, 3.8), tr, at(0, 12, cz)); const sp = new T.ConeGeometry(2.5, 5, 4); sp.rotateY(Math.PI / 4); P(sp, '#5d4a40', at(0, 14.6, cz)); P(box(.14, 1.5, .14), '#4a3b32', at(0, 17.7, cz)); P(box(.8, .14, .14), '#4a3b32', at(0, 17.9, cz)); P(box(1.7, 3, .1), '#5a3a28', at(0, 1.5, cz + 1.72)); for (const y of [4.7, 7.9]) P(box(.9, 1.4, .1), '#2b3440', at(0, y, cz + 1.72));
    this.bell = new T.Group(); this.bell.position.set(0, 11.8, cz); this.scene.add(this.bell); const be = new T.Mesh(turn([[.72, -1.55], [.66, -1.45], [.5, -1.1], [.42, -.6], [.3, -.32], [0, -.25]]), new T.MeshStandardMaterial({ color: '#b98d3e', metalness: .85, roughness: .35, side: T.DoubleSide })); this.bell.add(be);
    /* water tower */
    for (const a of [-1, 1]) for (const b of [-1, 1]) P(cyl(.12, .16, 7.4, 8), '#6d5038', at(15 + a * 1.5, 3.7, -40 + b * 1.5, b * .05, 0, -a * .05)); P(cyl(2.3, 2.3, 3, 28), '#8f6a48', at(15, 8.8, -40)); P(new T.ConeGeometry(2.7, 1.3, 28), '#5b4436', at(15, 10.9, -40)); for (const y of [7.7, 8.8, 9.9]) P(new T.TorusGeometry(2.32, .035, 6, 48), '#3f3d3d', at(15, y, -40, Math.PI / 2));
    add(join(parts), W); this.glass = new T.MeshStandardMaterial({ color: '#2a3138', roughness: .12, metalness: .3, emissive: '#ffae4d', emissiveIntensity: 0 }); const gl = join(glow); gl.deleteAttribute('color'); add(gl, this.glass, false);
    this.lamps = [[-5.35, 2.5, 1.2], [5.35, 2.5, -3.5], [-5.35, 2.5, -12]].map(p => { const l = new T.PointLight('#ff9d45', 0, 13, 1.6); l.position.set(...p); this.scene.add(l); const m = new T.Mesh(turn([[0, -.13], [.06, -.12], [.075, 0], [.05, .1], [0, .15]]), new T.MeshStandardMaterial({ color: '#7a6040', emissive: '#ffb050', emissiveIntensity: 0, roughness: .4 })); m.position.copy(l.position); this.scene.add(m); l.m = m; return l; });
  }
  desert(add) {
    /* mesas in layers of red rock */
    const parts = []; for (let i = 0; i < 26; i++) {
      const a = -2.6 + i * .205 + hash(i, 1) * .12, r = 190 + hash(i, 2) * 260, w = 22 + hash(i, 3) * 46, h = 20 + hash(i, 4) * 44; if (Math.abs(a) < .1) continue; const g = new T.CylinderGeometry(w * .72, w * 1.5, h, 72, 30, false), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h + .5, an = Math.atan2(p.getZ(k), p.getX(k)), n = fbm(Math.cos(an) * 2.4 + i * 9, Math.sin(an) * 2.4, y * .8, 4), rr = Math.hypot(p.getX(k), p.getZ(k)); if (rr < .01) continue; const cliff = y > .45 ? w * .8 : mix(w * 1.7, w * .86, Math.pow(clamp(y / .45, 0, 1), .6)), led = .05 * Math.sin(y * 34 + n * 3), f = (cliff * (.68 + n * .72 + led * (y > .45 ? 1 : .2))) / rr; if (rr > w * .1 || y < .99) { p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); } }
      g.computeVertexNormals(); parts.push([g, v => { const y = v.y / h + noise(v.x * .06, v.z * .06) * .05, b = noise(0, y * 26, i); return C('#a5512f').lerp(C(b > .55 ? '#d08a58' : '#7a3522'), .25 + .5 * Math.abs(b - .5) * 2).lerp(C('#b98a5c'), y < .42 ? .55 : 0); }, at(Math.sin(a) * r, h / 2 - 2, -Math.cos(a) * r)]);
    } add(join(parts), this.std({ roughness: 1 }), false);
    const c = [], tube = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 24, r, 14), green = v => C('#56713f').lerp(C('#33482a'), .5 + .5 * Math.sin(Math.atan2(v.z, v.x) * 12)); for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = s * (20 + hash(i, 5) * 60), z = 10 - hash(i, 6) * 150, k = .7 + hash(i, 7) * .9, m = at(x, 0, z, 0, hash(i, 8) * 6, 0, k); if (hash(i, 9) > .5) c.push([new T.CapsuleGeometry(.24, 3, 8, 16).translate(0, 1.6, 0), green, m], [tube([[0, 1.4, 0], [.6, 1.45, 0], [.78, 1.9, 0], [.8, 2.7, 0]], .15), green, m], [tube([[0, 1.9, 0], [-.55, 1.95, 0], [-.7, 2.3, 0], [-.7, 2.9, 0]], .13), green, m]); else c.push([ball(.6, 12).scale(1.2, .6, 1), '#77734a', m]); } add(join(c), this.std());
  }
  live() {
    /* tumbleweed, dust in the air, gun smoke */
    const p = []; for (let i = 0; i < 46; i++) { const a = hash(i, 1) * 6.28, b = hash(i, 2) * 3.14, r = .3 + hash(i, 3) * .1; p.push([new T.TorusGeometry(r, .006, 5, 26, 2 + hash(i, 4) * 4), hash(i, 5) > .5 ? '#9b7a4c' : '#6f5533', at((hash(i, 6) - .5) * .12, (hash(i, 7) - .5) * .12, 0, a, b, hash(i, 8) * 6)]); } this.weed = new T.Mesh(join(p), this.std()); this.weed.castShadow = true; this.scene.add(this.weed);
    const t = canvasTex(64, 64, q => { const g = q.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, '#ffffffcc'); g.addColorStop(.5, '#ffffff55'); g.addColorStop(1, '#fff0'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); }), pts = (n, s, o, c) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(-999), 3)); const m = new T.Points(g, new T.PointsMaterial({ map: t, size: s, color: c, transparent: true, opacity: o, depthWrite: false })); m.frustumCulled = false; this.scene.add(m); return m; };
    this.dust = pts(220, .035, .5, '#ffe9c4'); this.smoke = pts(90, .42, .28, '#d9d2c8'); this.sm = Array.from({ length: 90 }, () => ({ l: 0 })); this.smi = 0;
  }
  setTime(i) {
    const t = this.t = TIMES[i], e = t.el * Math.PI / 180; this.night = i === 2 ? 1 : 0; this.dir.set(Math.sin(t.az) * Math.cos(e), Math.sin(e), -Math.cos(t.az) * Math.cos(e)); const u = this.skyM.uniforms; u.a.value.copy(t.sky); u.b.value.copy(t.low); u.g.value.copy(t.glow); u.n.value = this.night; this.scene.fog.color.copy(t.low); this.scene.fog.near = 30; this.scene.fog.far = 620; this.sun.color.copy(t.sun); this.sun.intensity = t.si; this.sun.target.position.set(0, 0, -5); this.sun.position.copy(this.sun.target.position).addScaledVector(this.dir, 45); this.scene.environmentIntensity = t.amb;
    this.glass.emissiveIntensity = t.lamp * 1.1; for (const l of this.lamps) { l.intensity = t.lamp * 16; l.m.material.emissiveIntensity = t.lamp * 4; } u.env.value = 1; const old = this.envT; this.envT = this.pm.fromScene(this.envS, .02, 1, 100); u.env.value = 0; this.scene.environment = this.envT.texture; old?.dispose();
  }
  size() { this.r.setPixelRatio(this.ratio); this.r.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  /* foe stands at the end of the street; me only in two-player duels, seen from the side */
  cast(foe, me) {
    const drop = g => { if (!g) return; this.scene.remove(g.g); g.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }; drop(this.foe); drop(this.me); this.foe = new Gunslinger(foe); this.foe.g.rotation.y = Math.PI; this.foe.g.position.set(0, 0, me ? -GAP : -7.5); this.scene.add(this.foe.g); this.me = me ? new Gunslinger(me) : null; if (me) this.scene.add(this.me.g); this.cut = true;
  }
  /* picture of a face for the wanted posters */
  portrait(look, w = 300, h = 300) {
    const g = new Gunslinger(look), S = new T.Scene(), c = new T.PerspectiveCamera(17, w / h, .1, 20), k = new T.DirectionalLight('#fff', 2.1); g.g.rotation.y = Math.PI + .3; S.add(g.g, k); k.position.set(-2, 2.6, 3); S.environment = this.envT.texture; S.environmentIntensity = .5; c.position.set(0, 1.62, 2.75); c.lookAt(0, 1.56, 0); g.pose(0, 0, 1);
    const rt = new T.WebGLRenderTarget(w, h, { samples: 4, colorSpace: T.SRGBColorSpace }), buf = new Uint8Array(w * h * 4), R = this.r, cc = R.getClearColor(new T.Color()), ca = R.getClearAlpha(); R.setClearColor('#000', 0); R.setRenderTarget(rt); R.clear(); R.render(S, c); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); R.setRenderTarget(null); R.setClearColor(cc, ca); rt.dispose(); g.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); });
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const q = cv.getContext('2d'), im = q.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = ((h - 1 - y) * w + x) * 4, b = (y * w + x) * 4; const f = v => 255 * Math.pow(v / 255, .8); im.data[b] = f(buf[a]); im.data[b + 1] = f(buf[a + 1]); im.data[b + 2] = f(buf[a + 2]); im.data[b + 3] = buf[a + 3]; } q.putImageData(im, 0, 0); return cv.toDataURL();
  }
  fire(who, from, dir) { const f = this.flashes[who]; f.position.copy(from); f.lookAt(this.cam.position); f.rotateZ(Math.random() * 6); f.life = .07; f.visible = true; f.l.intensity = 26; for (let i = 0; i < 16; i++) { const s = this.sm[this.smi], a = this.smoke.geometry.attributes.position.array, j = this.smi * 3; this.smi = (this.smi + 1) % 90; a[j] = from.x; a[j + 1] = from.y; a[j + 2] = from.z; const v = Math.random() * 1.8; s.l = .9 + Math.random() * 1.1; s.v = [dir.x * v + (Math.random() - .5) * .35, .16 + Math.random() * .3, dir.z * v + (Math.random() - .5) * .35]; } }
  muzzle(g, out = new T.Vector3()) { return g.gunOut.localToWorld(out.set(0, .05, -.33)); }

  /* s: { mode: menu|duel|side|pic, foe, foeFall, foeKick, nerve, my, myFall, myKick, bell, close } */
  draw(dt, time, s, calm) {
    this.time = time; this.skyM.uniforms.t.value = time; this.foe?.pose(s.foe, s.foeFall, time, s.foeKick, s.nerve); this.me?.pose(s.my, s.myFall, time + 2, s.myKick);
    let p, l, fov = 38; const port = this.cam.aspect < 1; const near = s.mode === 'side' ? 3.35 : .05; if (this.cam.near !== near) this.cam.near = near; if (s.mode === 'menu') { const a = Math.sin(time * .07) * .35; p = [-1.5 + a, 1.2, -3.9]; l = port ? [0, 1.6, -7.5] : [-1.05, 1.35, -7.5]; fov = port ? 55 : 36; }
    else if (s.mode === 'side') { p = [port ? 12 : 7.7, 1.45, -GAP / 2 + Math.sin(time * .1) * .3]; l = [0, 1.25, -GAP / 2]; fov = port ? 60 : 37; }
    else { const k = ease(clamp(s.close, 0, 1)); /* starts low behind the holster, then your own eyes */ p = [mix(.62, 0, k), mix(.72, 1.62, k), mix(.35, 0, k)]; l = [mix(-.1, 0, k), mix(1.15, 1.28, k), -7.5]; fov = port ? 40 : mix(32, 27, k); }
    const q = this.cut ? 1 : 1 - Math.exp(-dt * 6); this.cut = false; const V = this.camP, L = this.look; V.x += (p[0] - V.x) * q; V.y += (p[1] - V.y) * q; V.z += (p[2] - V.z) * q; L.x += (l[0] - L.x) * q; L.y += (l[1] - L.y) * q; L.z += (l[2] - L.z) * q; this.cam.fov += (fov - this.cam.fov) * q; this.cam.updateProjectionMatrix();
    this.cam.position.copy(V); if (!calm) { this.cam.position.x += Math.sin(time * .9) * .006; this.cam.position.y += Math.sin(time * 1.3) * .006; } this.cam.lookAt(L);
    const fp = s.mode === 'duel'; if (fp && s.myFall > 0) { const f = ease(clamp(s.myFall, 0, 1)); this.cam.position.y -= f * 1.15; this.cam.rotateX(f * 1.05); this.cam.rotateZ(f * .3); }
    /* your hand: down at the hip or up and aimed */
    this.mine.visible = fp && s.close > .6 && s.myFall < .5; if (this.mine.visible) { const k = ease(clamp(s.my, 0, 1)), x = port ? .55 : 1, sc = Math.tan(this.cam.fov * Math.PI / 360) / .24; this.mine.position.set(mix(.26, .115, k) * x * sc, (mix(-.5, -.118, k) + Math.sin(time * 1.3) * .002) * sc, -.62 + s.myKick * .05); this.mine.rotation.set(mix(-1.25, .03, k) + s.myKick * .38, mix(.1, .1, k), 0); }
    for (const f of this.flashes) if (f.visible) { f.life -= dt; if (f.life <= 0) { f.visible = false; f.l.intensity = 0; } }
    const a = this.smoke.geometry.attributes.position; for (let i = 0; i < 90; i++) { const m = this.sm[i]; if (m.l <= 0) continue; m.l -= dt; const d = Math.exp(-dt * 2.4); m.v[0] = m.v[0] * d + dt * .12; m.v[2] *= d; for (let j = 0; j < 3; j++) a.array[i * 3 + j] += m.v[j] * dt; if (m.l <= 0) a.array[i * 3 + 1] = -999; } a.needsUpdate = true;
    const u = this.dust.geometry.attributes.position; for (let i = 0; i < 220; i++) { const w = (v, m) => ((v % m) + m) % m; u.array[i * 3] = w(hash(i, 1) * 12 + time * (.25 + hash(i, 4) * .3), 12) - 6; u.array[i * 3 + 1] = .1 + hash(i, 2) * 2.8 + Math.sin(time * .6 + i) * .1; u.array[i * 3 + 2] = -hash(i, 3) * 11 - .8; } u.needsUpdate = true;
    const wt = (time * .55) % 14 - 7, W = this.weed; W.position.set(wt * 1.1, .34 + Math.abs(Math.sin(time * 2.1)) * .16, -12.5 + Math.sin(time * .3) * 1.5); W.rotation.set(0, .3, -time * 1.6); this.bell.rotation.x = Math.sin(time * 5) * .5 * s.bell; this.r.render(this.scene, this.cam);
  }
}
