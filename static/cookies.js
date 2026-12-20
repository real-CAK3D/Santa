// Cookies she decorates: the shapes, the frostings and the sprinkles. A finished cookie is saved as a few small numbers,
// { s: shape, f: frosting or -1, t: [[kind, x, y, turn], ...] }, so Santa's plate can show exactly what she made.
import * as T from './vendor/three.js';
import { mat, mesh } from './kit.js';

export const SHAPES = { star: s => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .105 : .215; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }, tree: s => [[0, .23], [.11, .08], [.06, .08], [.17, -.08], [.04, -.08], [.04, -.19], [-.04, -.19], [-.04, -.08], [-.17, -.08], [-.06, .08], [-.11, .08]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)), round: s => s.absarc(0, 0, .185, 0, Math.PI * 2), heart: s => { s.moveTo(0, -.2); s.bezierCurveTo(-.34, .04, -.17, .3, 0, .12); s.bezierCurveTo(.17, .3, .34, .04, 0, -.2); }, bell: s => { s.moveTo(-.19, -.12); s.bezierCurveTo(-.11, -.06, -.14, .2, 0, .21); s.bezierCurveTo(.14, .2, .11, -.06, .19, -.12); s.closePath(); } };
export const FROST = [0xf06292, 0x58bf8a, 0x5aaee8, 0xfffaf2, 0xb80d1c], TOPS = ['rainbow', 'stars', 'hearts', 'chocolate', 'gumdrops'], MOST = 36;
const RAINBOW = [0xe0303c, 0xffc22e, 0x2f9c5c, 0x3f7fd0, 0xff8fc0, 0xffffff], flat = (draw, depth) => { const s = new T.Shape(); draw(s); return new T.ExtrudeGeometry(s, { depth, bevelSize: .003, bevelThickness: .003, bevelSegments: 1, curveSegments: 8 }); };
const rod = new T.CapsuleGeometry(.0075, .024, 3, 8), gum = new T.SphereGeometry(.026, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); gum.rotateX(Math.PI / 2); const chip = new T.ConeGeometry(.021, .03, 14); chip.rotateX(Math.PI / 2);
const GEO = [rod, flat(s => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .012 : .027; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }, .008), flat(s => { s.moveTo(0, -.022); s.bezierCurveTo(-.04, .006, -.02, .034, 0, .014); s.bezierCurveTo(.02, .034, .04, .006, 0, -.022); }, .008), chip, gum];
const TOP_M = [mat(0xffffff, .35), mat(0xffc22e, .25, { metalness: .35, emissive: 0x6a4200 }), mat(0xffffff, .35), mat(0x3a1a0c, .45), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .25, clearcoat: .7 })];
const color = (kind, n) => kind === 2 ? [0xe0303c, 0xff8fc0][n % 2] : kind === 0 || kind === 4 ? RAINBOW[n % (kind ? 5 : 6)] : 0xffffff;
const dough = mat(0xc98f4e, .95), outline = {};
// Is this point on the frosted part?
export function inside(shape, x, y, k = .74) { const p = outline[shape] ??= (() => { const s = new T.Shape(); SHAPES[shape](s); return s.getPoints(16); })(); let on = false; x /= k; y /= k; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].y > y) !== (p[j].y > y) && x < (p[j].x - p[i].x) * (y - p[i].y) / (p[j].y - p[i].y) + p[i].x) on = !on; return on; }

export function makeCookie(data, parent) {
  const g = new T.Group(), s = new T.Shape(); SHAPES[data.s](s); parent.add(g); const geo = d => new T.ExtrudeGeometry(s, { depth: d, bevelSize: .014, bevelThickness: .014, bevelSegments: 3, curveSegments: 18 });
  mesh(geo(.035), dough, 0, 0, 0, g); const im = mat(FROST[Math.max(0, data.f)], .28), ice = mesh(geo(.018), im, 0, 0, .05, g); ice.scale.set(.82, .82, 1); ice.visible = data.f >= 0;
  const sets = GEO.map(() => null), d = new T.Object3D(), tint = new T.Color(), falling = []; let spread = 1;
  function put(i, up = 0) { const [kind, x, y, r] = data.t[i], set = sets[kind] ??= (() => { const m = new T.InstancedMesh(GEO[kind], TOP_M[kind], MOST); m.count = 0; m.frustumCulled = false; g.add(m); m.userData.at = new Map(); return m; })(), at = set.userData.at; if (!at.has(i)) { at.set(i, set.count++); set.setColorAt(at.get(i), tint.set(color(kind, i))); set.instanceColor.needsUpdate = true; } d.position.set(x, y, (data.f >= 0 ? .086 : .056) + up); d.rotation.set(0, 0, r); d.updateMatrix(); set.setMatrixAt(at.get(i), d.matrix); set.instanceMatrix.needsUpdate = true; }
  data.t.forEach((_, i) => put(i));
  return { g, data,
    frost(i) { if (data.f === i) return false; data.f = i; im.color.set(FROST[i]); ice.visible = true; spread = 0; data.t.forEach((_, n) => put(n)); return true; },
    top(kind, x, y) { if (data.t.length >= MOST || !inside(data.s, x, y)) return false; data.t.push([kind, +x.toFixed(3), +y.toFixed(3), +(Math.random() * 6.28).toFixed(2)]); falling.push({ i: data.t.length - 1, up: .3 }); put(data.t.length - 1, .3); return true; },
    tick(dt) { if (spread < 1) { spread = Math.min(1, spread + dt * 2.6); const k = .82 * (1 - (1 - spread) ** 3); ice.scale.set(k, k, 1); } for (let n = falling.length; n--;) { const f = falling[n]; f.up = Math.max(0, f.up - dt * 1.5); put(f.i, f.up); if (!f.up) falling.splice(n, 1); } } };
}
