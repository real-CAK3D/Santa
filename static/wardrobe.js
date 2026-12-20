// Everything Santa can wear. The dressing table and Santa's own room share this, so he keeps his new clothes on
// until the app is closed.
import * as T from './vendor/three.js';
import { C, mat, velvet, mesh, ball, box, canvasTex, fluff, ring, gold } from './kit.js';

const glow = color => new T.MeshBasicMaterial({ color, toneMapped: false }), LIGHTS = [0xffc861, 0xff4d4d, 0x5fd0ff, 0x7dff9a];
export const COATS = [['#b3141f'], ['#1f7a48'], ['#2563a8'], ['#7a3f98'], ['#e66a9c'], ['#d89a1e'],
  ['#b3141f', (g, i) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(i % 8 * 64 + (i / 8 & 1) * 32, (i / 8 | 0) * 42 + 20, 11, 0, 7); g.fill(); }],
  ['#1f7a48', (g, i) => { if (i < 16) { g.fillStyle = i % 2 ? '#fff3d6' : '#c21f35'; g.fillRect(i * 32, 0, 14, 256); } }],
  ['#24407a', (g, i) => { g.fillStyle = '#ffd36a'; g.font = '40px sans-serif'; g.fillText('★', i % 8 * 64 + (i / 8 & 1) * 32, (i / 8 | 0) * 44 + 34); }],
  ['#f4d9e4', (g, i) => { g.fillStyle = '#e0364a'; g.font = '40px sans-serif'; g.fillText('♥', i % 8 * 64 + (i / 8 & 1) * 32, (i / 8 | 0) * 44 + 34); }],
  ['#ffffff', (g, i) => { if (i < 7) { g.fillStyle = ['#e0364a', '#ee7d24', '#f2c230', '#58b04a', '#27a3a3', '#3d78d6', '#8552c4'][i]; g.fillRect(0, i * 37, 512, 38); } }]];
export const BEARDS = [0xfffaf0, 0xff9ccb, 0x7cc4ff, 0x8be08b, 0xc79bff, 0xffc25a, 'rainbow'], RAIN = [0xff6b78, 0xffa64d, 0xffe066, 0x7fdc8a, 0x70b8ff, 0xb78bff];
export const PLAIN = { hat: 0, eyes: 1, neck: 0, coat: 0, beard: 0 }, outfit = { ...PLAIN };

export function makeCoat() {
  let coat = COATS[0]; const cloth = canvasTex(512, 256, (g, w, h) => { g.fillStyle = coat[0]; g.fillRect(0, 0, w, h); if (coat[1]) for (let i = 0; i < 48; i++) coat[1](g, i); });
  return { coatM: new T.MeshPhysicalMaterial({ map: cloth, roughness: .85, sheen: .6, sheenRoughness: .5, sheenColor: new T.Color(0xffd9d0) }), setCoat: i => { coat = COATS[i]; cloth.redraw(); } };
}
const tint = new T.Color();
export function paintHair(list, i) { const c = BEARDS[i]; for (const im of list) { for (let n = 0; n < im.count; n++) im.setColorAt(n, tint.set(c === 'rainbow' ? RAIN[n % 6] : c)); im.instanceColor.needsUpdate = true; } }

// Hats, glasses and scarves for a Santa whose head is .42 wide. Returns the choices for each; show one by making it visible.
export function wardrobe({ hd, S, ticks }) {
  const options = {}, fur = mat(C.fur, 1, { emissive: 0x3a332c }), black = mat(0x15100e, .35);
  const set = (key, builds, parent) => options[key] = builds.map(f => { const g = new T.Group(); f?.(g); g.visible = false; parent.add(g); return g; });
  set('hat', [
    g => { const c = mesh(new T.ConeGeometry(.4, .85, 30), velvet(C.coat), .06, .66, -.03, g); c.rotation.z = -.22; fluff(ring(.4, .4, .28, 46, .015), .09, fur, g); ball(.12, fur, .17, 1.1, -.03, g); },
    g => { mesh(new T.CylinderGeometry(.6, .6, .05, 36), black, 0, .3, 0, g); mesh(new T.CylinderGeometry(.4, .37, .6, 36), black, 0, .6, 0, g); mesh(new T.CylinderGeometry(.385, .38, .12, 36), mat(0xc21f35, .6), 0, .4, 0, g); },
    g => { mesh(new T.CylinderGeometry(.42, .38, .2, 36, 1, true), new T.MeshStandardMaterial({ color: 0xf0b84e, metalness: .7, roughness: .25, side: T.DoubleSide }), 0, .36, 0, g); for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9, p = mesh(new T.ConeGeometry(.1, .28, 4), gold, Math.sin(a) * .41, .56, Math.cos(a) * .41, g); p.rotation.y = a; ball(.045, mat([0xd8283a, 0x3d78d6, 0x58b04a][i % 3], .1), Math.sin(a) * .42, .37, Math.cos(a) * .42, g); } },
    g => { const horn = mat(0x7a4f2c, .7); mesh(new T.TorusGeometry(.43, .035, 8, 36, Math.PI), mat(0xc21f35, .5), 0, .02, 0, g); for (const k of [-1, 1]) for (const [x, y, r, l] of [[.28, .6, .35, .5], [.46, .78, .9, .26], [.28, .86, -.3, .26]]) { const b = mesh(new T.CapsuleGeometry(.045, l, 6, 10), horn, k * x, y, 0, g); b.rotation.z = -k * r; } },
    g => { const m = canvasTex(128, 64, c => ['#e0364a', '#ffd36a', '#3d78d6', '#58b04a'].forEach((q, i) => { c.fillStyle = q; c.fillRect(i * 32, 0, 32, 64); })); mesh(new T.ConeGeometry(.32, .8, 30), new T.MeshStandardMaterial({ map: m, roughness: .5 }), 0, .72, 0, g); ball(.11, mat(0xffffff, .9), 0, 1.14, 0, g); },
    g => { const w = mat(0xffffff, .8); mesh(new T.CylinderGeometry(.37, .36, .3, 30), w, 0, .42, 0, g); for (let i = 0; i < 7; i++) ball(.22, w, Math.sin(i * .9) * .24, .68, Math.cos(i * .9) * .24, g); ball(.28, w, 0, .78, 0, g); },
    g => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ball(.1, mat([0xff8fb8, 0xffd36a, 0xffffff, 0xc79bff][i % 4], .7), Math.sin(a) * .4, .24, Math.cos(a) * .4, g); ball(.05, mat(0xf2a52e, .7), Math.sin(a) * .49, .25, Math.cos(a) * .49, g); } },
  ], hd);
  const specs = (g, shape, rim, lens) => { for (const k of [-1, 1]) { const m = mesh(new T.ExtrudeGeometry(shape, { depth: .03, bevelSize: .012, bevelThickness: .01, curveSegments: 20 }), lens, k * .17, .08, .47, g); m.castShadow = false; } box(.1, .03, .03, rim, 0, .1, .49, g); for (const k of [-1, 1]) box(.02, .03, .5, rim, k * .38, .1, .24, g); };
  const heart = new T.Shape(); heart.moveTo(0, -.15); heart.bezierCurveTo(-.24, .02, -.13, .2, 0, .08); heart.bezierCurveTo(.13, .2, .24, .02, 0, -.15); const star5 = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .085 : .18; star5[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const disc = new T.Shape(); disc.absarc(0, 0, .14, 0, 7);
  const glass = c => new T.MeshPhysicalMaterial({ color: c, roughness: .08, transparent: true, opacity: .78, clearcoat: 1 });
  set('eyes', [null, g => { for (const k of [-1, 1]) mesh(new T.TorusGeometry(.125, .016, 8, 30), gold, k * .16, .08, .47, g); box(.07, .02, .02, gold, 0, .09, .49, g); for (const k of [-1, 1]) box(.015, .02, .46, gold, k * .31, .1, .25, g); }, g => specs(g, star5, mat(0xffc22e, .3), glass(0xffc22e)), g => specs(g, heart, mat(0xe0364a, .3), glass(0xff5c86)), g => specs(g, disc, black, glass(0x1a2238)), g => { ball(.17, new T.MeshStandardMaterial({ color: 0xe0141e, emissive: 0xc00810, emissiveIntensity: .6, roughness: .2 }), 0, -.03, .5, g); }], hd);
  set('neck', [null, g => { const v = velvet(0x2f8a4e), s = mesh(new T.TorusGeometry(.46, .11, 12, 36), v, 0, 1.98, .02, g); s.rotation.x = Math.PI / 2; box(.2, .62, .08, v, .4, 1.6, .55, g).rotation.x = -.18; for (let i = 0; i < 3; i++) box(.205, .06, .085, mat(0xfff3d6, .8), .4, 1.42 + i * .14, .59 - i * .024, g).rotation.x = -.18; }, g => { const v = mat(0x3d78d6, .5); for (const k of [-1, 1]) { const c = mesh(new T.ConeGeometry(.17, .3, 20), v, k * .16, 1.62, .72, g); c.rotation.z = k * Math.PI / 2; } ball(.08, mat(0xffd36a, .4), 0, 1.62, .76, g); }, g => { for (let i = 0; i < 11; i++) { const a = (i - 5) * .24; ball(.075, gold, Math.sin(a) * .56, 1.72 - Math.cos(a) * .12, Math.cos(a) * .54 + .16, g); } }, g => { for (let i = 0; i < 13; i++) { const a = (i - 6) * .22, b = new T.Mesh(new T.SphereGeometry(.07, 12, 10), glow(LIGHTS[i % 4])); b.position.set(Math.sin(a) * .58, 1.74 - Math.cos(a) * .16 + (i % 2) * .05, Math.cos(a) * .55 + .16); g.add(b); ticks.push(t => b.scale.setScalar(1 + Math.sin(t * 5 + i * 2) * .3)); } }], S);
  return options;
}
