// Her own Christmas tree: drag ornaments on, wind lights round it, choose the topper. It stays the way she left it.
import * as T from './vendor/three.js';
import { R, mat, velvet, mesh, ball, box, canvasTex, fluff, gold, makeElf, hidePickle, carry } from './kit.js';
import { place, lamp, snowfall, nightSky } from './games.js';

const BASE = .55, TOP = 4.2, Z = -.7, MAX = 60, KEY = 'santa-bigtree', tau = Math.PI * 2;
const radius = y => 1.5 * (1 - (y - BASE) / (TOP - BASE + .12)) * (.85 + .15 * (1 - ((y * 1.7) % 1)));
const starShape = (a, b, n = 5) => { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const q = i * Math.PI / n + Math.PI / 2, r = i % 2 ? b : a; s[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); } return s; };
const solid = (shape, depth) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 16 }); g.translate(0, 0, -depth / 2); return g; };
const snowflake = (g, size, m) => { for (let i = 0; i < 3; i++) { const b = box(size * 2, size * .13, size * .13, m, 0, 0, 0, g); b.rotation.z = i * Math.PI / 3; } for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const a = i * Math.PI / 3, t = box(size * .36, size * .1, size * .1, m, Math.cos(a) * size * .68 + Math.cos(a + k * .9) * size * .16, Math.sin(a) * size * .68 + Math.sin(a + k * .9) * size * .16, 0, g); t.rotation.z = a + k * .9; } };

// Each ornament is built once and then copied, so a full tree stays smooth on a phone.
const COLORS = [0xc21f35, 0xe3b04b, 0x2f7fc0, 0xd7dee8, 0x8f3fa8, 0x2f9c5c];
const shiny = c => new T.MeshPhysicalMaterial({ color: c, metalness: .7, roughness: .15, clearcoat: 1, envMapIntensity: 3 });
const cap = g => mesh(new T.CylinderGeometry(.03, .035, .05, 10), gold, 0, .165, 0, g);
function ornaments() {
  const make = f => { const g = new T.Group(); f(g); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g; };
  const bauble = make(g => { cap(g); ball(.15, shiny(0xffffff), 0, 0, 0, g); }), paints = COLORS.map(shiny);
  const balls = paints.map(p => { const g = bauble.clone(); g.children[1].material = p; return g; });
  const others = [
    make(g => mesh(solid(starShape(.19, .085), .05), mat(0xffd050, .25, { metalness: .6, emissive: 0x7a4a00, emissiveIntensity: .5 }), 0, 0, 0, g)),
    make(g => { const curve = new T.CatmullRomCurve3([[0, -.2], [0, 0], [0, .1], [.04, .18], [.11, .2], [.17, .15], [.175, .08]].map(p => new T.Vector3(p[0] - .06, p[1], 0))), stripes = canvasTex(128, 16, c => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff8f0' : '#cf1f30'; c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16 + 16, 0); c.lineTo(i * 16 + 24, 16); c.lineTo(i * 16 + 8, 16); c.fill(); } }); mesh(new T.TubeGeometry(curve, 30, .036, 10), new T.MeshStandardMaterial({ map: stripes, roughness: .25 }), 0, 0, 0, g); }),
    make(g => { mesh(new T.LatheGeometry([[.015, .15], [.07, .13], [.1, .02], [.12, -.08], [.17, -.13], [.15, -.135], [.02, -.1]].map(p => new T.Vector2(...p)), 24), gold, 0, 0, 0, g); ball(.04, mat(0x7a4a14, .5), 0, -.14, 0, g); }),
    make(g => { const c = mat(0xb06a30, .9), w = mat(0xfff7ee, .5); ball(.09, c, 0, .11, 0, g).scale.z = .45; ball(.1, c, 0, -.04, 0, g).scale.set(.9, 1.1, .45); for (const k of [-1, 1]) { const a = mesh(new T.CapsuleGeometry(.036, .1, 4, 10), c, k * .11, .02, 0, g); a.rotation.z = -k * 1.15; mesh(new T.CapsuleGeometry(.04, .08, 4, 10), c, k * .055, -.17, 0, g); ball(.014, w, k * .032, .13, .038, g); } for (const y of [0, -.07]) ball(.016, mat(0xc21f35, .4), 0, y, .046, g); }),
    make(g => snowflake(g, .19, mat(0xe8f6ff, .2, { emissive: 0x6fb4e0, emissiveIntensity: .45 })))];
  return [balls, ...others.map(o => [o])];
}

const load = () => { // Anything odd in the saved copy is simply left out.
  let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* start with a bare tree */ }
  const n = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
  return { o: (Array.isArray(d.o) ? d.o : []).filter(o => Array.isArray(o) && o.length === 4 && o.every(Number.isFinite) && o[0] >= 0 && o[0] < 6 && o[2] >= BASE && o[2] <= TOP).slice(-MAX), s: n(d.s, 5), m: n(d.m, 3), t: n(d.t, 4) };
};

// Ornaments she hung on the old tree in Santa's room move over to her own tree, once.
{ const old = localStorage.getItem('santa-tree'); if (old) { try { const d = load(), more = JSON.parse(old).filter(o => Array.isArray(o) && o.length === 4 && o.every(Number.isFinite)).map(([x, y, z, c]) => [0, +Math.atan2(z, x).toFixed(3), T.MathUtils.clamp(y, .75, 3.85), Math.abs(c | 0) % 6]); localStorage.setItem(KEY, JSON.stringify({ ...d, o: [...more, ...d.o].slice(-MAX) })); } catch { /* nothing to move */ } localStorage.removeItem('santa-tree'); } }

const HUES = [0xffc861, 0xff4d4d, 0x5fb8ff, 0x7dff9a, 0xff8ad0];
// The same tree, as it stands in Santa's room. refresh() copies whatever she did to it last.
export function roomTree({ tree, radius: r, ticks, onEvent, plain }) {
  const all = new T.Group(), d = new T.Object3D(), tint = new T.Color(), kinds = ornaments(), bulb = new T.SphereGeometry(.045, 8, 6); tree.add(all); let hung = [], strings = [], state = null, was = '', last = 0;
  const put = ([kind, a, y, c], fresh) => { const g = new T.Group(), q = r(y) * 1.03 + .05; g.add(kinds[kind][Math.abs(c | 0) % kinds[kind].length].clone()); g.position.set(Math.cos(a) * q, y - .08, Math.sin(a) * q); g.rotation.y = Math.PI / 2 - a; const h = { g, pop: fresh ? 0 : 1, sw: fresh ? 1 : 0, ph: R(0, 6) }; g.userData.tap = { name: 'orb', fn: () => { h.sw = 1; } }; all.add(g); hung.push(h); };
  function refresh() {
    const now = localStorage.getItem(KEY) || ''; if (now === was) return false; const first = !state; was = now; state = load(); strings.forEach(s => s.dispose()); all.clear(); hung = []; state.o.filter(o => Math.sin(o[1]) > -.35).forEach(o => put(o));
    strings = HUES.slice(0, state.s).map((c, k) => { const im = new T.InstancedMesh(bulb, new T.MeshBasicMaterial({ toneMapped: false }), 40); for (let i = 0; i < 40; i++) { const y = .75 + i / 40 * 3.2, a = i / 40 * tau * 4.2 + k * tau / 5, q = r(y) * 1.02; d.position.set(Math.cos(a) * q, y, Math.sin(a) * q); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, tint.set(c)); } im.frustumCulled = false; all.add(im); return im; });
    if (state.t) { const top = toppers[state.t - 1](); top.position.y = TOP - .02; all.add(top); } plain(!state.s, !state.t); return !first && state.o.length > 0;
  }
  ticks.push((t, dt) => { hung.forEach(h => { h.pop = Math.min(1, h.pop + dt * 3.2); h.sw = Math.max(0, h.sw - dt * .7); h.g.scale.setScalar(h.pop < 1 ? Math.max(.01, Math.sin(h.pop * 2.2) * 1.2) : 1); h.g.rotation.z = Math.sin(t * 9 + h.ph) * h.sw * .5; });
    if (t - last < .12) return; last = t; strings.forEach((s, k) => { for (let i = 0; i < 40; i++) { if (state.m === 2) tint.setHSL((i / 40 + k / 5 + t * .15) % 1, 1, .6); else tint.set(HUES[k]).multiplyScalar(state.m === 1 ? ((i - t * 9 | 0) % 4 === 0 ? 1.4 : .3) : .4 + .9 * Math.max(0, Math.sin(t * 2.4 + i * 1.9 + k))); s.setColorAt(i, tint); } s.instanceColor.needsUpdate = true; }); });
  const add = (a, y) => { const o = [Math.random() * kinds.length | 0, +a.toFixed(3), +T.MathUtils.clamp(y, .75, 3.85).toFixed(3), Math.random() * 6 | 0]; state.o.push(o); if (state.o.length > MAX) state.o.shift(); localStorage.setItem(KEY, was = JSON.stringify(state)); put(o, true); };
  refresh(); return { refresh, add };
}

const toppers = [g => mesh(solid(starShape(.42, .18), .09), new T.MeshStandardMaterial({ color: 0xffd36a, metalness: .7, roughness: .25, emissive: 0xffa928, emissiveIntensity: .8 }), 0, .32, 0, g),
  g => { const white = mat(0xfffaf0, .7), wing = mat(0xffe9a8, .4, { emissive: 0x8a5a10, emissiveIntensity: .4, side: T.DoubleSide }); mesh(new T.ConeGeometry(.24, .5, 24), white, 0, .22, 0, g); ball(.12, mat(0xf0b890, .6), 0, .56, 0, g); ball(.125, mat(0x7a4a24, .9), 0, .6, -.03, g); for (const k of [-1, 1]) { const w = mesh(new T.CircleGeometry(.24, 20), wing, k * .25, .4, -.08, g); w.scale.set(.75, 1.15, 1); w.rotation.z = -k * .55; ball(.014, mat(0x150c08, .2), k * .04, .57, .115, g); } const h = mesh(new T.TorusGeometry(.12, .016, 8, 28), gold, 0, .76, 0, g); h.rotation.x = 1.35; },
  g => { const r = velvet(0xc21f35); for (const k of [-1, 1]) { const l = mesh(new T.TorusGeometry(.2, .065, 12, 28), r, k * .22, .3, 0, g); l.scale.set(1.1, .8, 1); l.rotation.z = k * .3; const q = box(.1, .5, .03, r, k * .12, -.02, .08, g); q.rotation.z = k * .3; } ball(.1, r, 0, .28, .04, g); },
  g => snowflake(g, .42, mat(0xe8f6ff, .2, { emissive: 0x6fb4e0, emissiveIntensity: .9 }))].map((f, i) => () => { const g = new T.Group(); f(g); if (i === 3) g.children.forEach(c => c.position.y += .38); return g; });

export function createTree({ environment, onEvent }) {
  const P = place(0x16305a, environment), { scene, ticks, tap, sparkle } = P, state = load(), save = () => localStorage.setItem(KEY, JSON.stringify({ ...state, o: hung.filter(h => !h.off).map(h => h.data) }));
  P.still = true; // the whole tree fits, so a missed ornament never swings the view away
  nightSky(scene); snowfall(scene, ticks, 220); scene.add(new T.HemisphereLight(0xbcd4ff, 0x4a5a80, .8)); lamp(scene, 0xffe6c0, 95, 2.4, 7, 7);
  const snow = mat(0xf2f7ff, 1), wood = mat(0x7a4326, .75), dark = mat(0x4a2716, .9), ground = mesh(new T.PlaneGeometry(34, 22), snow, 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2;

  // ---------- the village around it ----------
  const lit = new T.MeshBasicMaterial({ color: 0xffc062, toneMapped: false }); [[-5.6, 0xa84a42], [-3.5, 0x4f7d9c], [3.4, 0xc79a4a], [5.6, 0x5f9070]].forEach(([x, c], i) => {
    const g = new T.Group(); g.position.set(x, 0, -4.2 + (i % 2) * .5); g.rotation.y = -x * .05; scene.add(g); box(1.8, 1.7, 1.5, mat(c, .85), 0, .85, 0, g); const s = new T.Shape(); s.moveTo(-1.1, 0); s.lineTo(0, 1); s.lineTo(1.1, 0); mesh(new T.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: false }), snow, 0, 1.65, -.85, g);
    for (const k of [-.5, .5]) { box(.42, .5, .04, lit, k, 1, .76, g).castShadow = false; box(.05, .52, .06, dark, k, 1, .77, g); box(.44, .05, .06, dark, k, 1, .77, g); } box(.36, .72, .06, dark, 0, .36, .76, g); });
  [[-2.45, .2, 3], [2.45, .2, 4]].forEach(([x, z, n]) => { const { g, hd, arms } = makeElf(n === 4 ? 3 : 1); g.position.set(x, 0, z); g.rotation.y = -x * .14; scene.add(g); let hop = 0; ticks.push((t, dt) => { hop = Math.max(0, hop - dt); g.position.y = hop ? Math.abs(Math.sin(t * 9)) * .4 : 0; hd.rotation.z = Math.sin(t * 2.2 + n) * .12; arms.forEach((a, k) => a.rotation.z = (k ? 1 : -1) * (hop ? 2.5 + Math.sin(t * 13) * .2 : .8 + Math.sin(t * 2.2 + n) * .2)); }); tap(g, 'elf', () => { hop = 1.1; }); });
  hidePickle(P, 1.3, 0, -1.9, onEvent);

  // ---------- the tree ----------
  const tree = new T.Group(); tree.position.z = Z; scene.add(tree); mesh(new T.CylinderGeometry(.2, .26, .8, 14), dark, 0, .4, 0, tree); mesh(new T.CylinderGeometry(.5, .4, .36, 26), velvet(0xa5121f), 0, .18, 0, tree);
  const d = new T.Object3D(), tint = new T.Color(); mesh(new T.ConeGeometry(1.3, TOP - BASE, 30), mat(0x0e3323, 1), 0, (TOP + BASE) / 2, 0, tree);
  const catcher = mesh(new T.ConeGeometry(1.95, TOP - BASE + .7, 24), new T.MeshBasicMaterial({ visible: false }), 0, (TOP + BASE) / 2, Z, scene); catcher.castShadow = false; // near enough counts
  const needle = new T.ConeGeometry(.06, .5, 5); needle.translate(0, .2, 0); const N = 1900, nd = new T.InstancedMesh(needle, mat(0xffffff, .85), N);
  for (let i = 0; i < N; i++) { const y = BASE + (1 - Math.sqrt(1 - Math.random())) * (TOP - BASE), a = R(0, tau), r = radius(y) * R(.72, 1) * .88; d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); d.rotation.set(0, -a, -1.95 + R(-.25, .25), 'YXZ'); d.scale.setScalar(R(.7, 1.25)); d.updateMatrix(); nd.setMatrixAt(i, d.matrix); nd.setColorAt(i, Math.random() < .07 ? tint.set(0xdfeaf5) : tint.setHSL(.39 + R(-.02, .02), .6, R(.05, .12))); }
  nd.castShadow = nd.receiveShadow = true; tree.add(nd);

  // ---------- five strings of lights, one colour each ----------
  const LN = 46, hues = [0xffc861, 0xff4d4d, 0x5fb8ff, 0x7dff9a, 0xff8ad0], bulb = new T.SphereGeometry(.05, 10, 8); d.rotation.set(0, 0, 0); d.scale.setScalar(1);
  const strings = hues.map((c, k) => { const im = new T.InstancedMesh(bulb, new T.MeshBasicMaterial({ toneMapped: false }), LN); for (let i = 0; i < LN; i++) { const y = .75 + i / LN * 3.2, a = i / LN * tau * 4.2 + k * tau / 5, r = radius(y) * 1.02; d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, tint.set(c)); } im.frustumCulled = false; im.count = k < state.s ? LN : 0; im.visible = im.count > 0; im.userData.n = im.count; tree.add(im); return im; });
  const glow = new T.PointLight(0xffd08a, 0, 7); glow.position.set(0, 2.2, 1.6); scene.add(glow); let last = 0;
  ticks.push((t, dt) => { glow.intensity += (state.s * 3 - glow.intensity) * Math.min(1, dt * 2); strings.forEach((im, k) => { if (k < state.s && im.userData.n < LN) { im.userData.n = Math.min(LN, im.userData.n + dt * 34); im.count = im.userData.n | 0; im.visible = im.count > 0; } });
    if (t - last < .09) return; last = t; for (let k = 0; k < state.s; k++) { for (let i = 0; i < LN; i++) { // twinkle, chase, rainbow, gentle glow
      if (state.m === 2) tint.setHSL((i / LN + k / 5 + t * .15) % 1, 1, .6); else tint.set(hues[k]).multiplyScalar(state.m === 0 ? .4 + .9 * Math.max(0, Math.sin(t * 2.4 + i * 1.9 + k)) : state.m === 1 ? ((i - t * 9 | 0) % 4 === 0 ? 1.4 : .3) : .85 + .3 * Math.sin(t * 1.3)); strings[k].setColorAt(i, tint); } strings[k].instanceColor.needsUpdate = true; } });

  // ---------- toppers ----------
  const perch = new T.Group(); perch.position.y = TOP - .12; tree.add(perch); let pop = 1; const crown = () => { perch.clear(); if (state.t) perch.add(toppers[state.t - 1]()); }; crown();
  ticks.push((t, dt) => { pop = Math.min(1, pop + dt * 2.2); perch.scale.setScalar(pop < 1 ? Math.max(.01, Math.sin(pop * 2.2) * 1.2) : 1); perch.rotation.y = Math.sin(t * .7) * .4; });

  // ---------- hanging ornaments ----------
  const kinds = ornaments(), hung = []; let turnOf = state.o.length;
  const onTree = (ray, hit = ray?.intersectObject(catcher)[0]) => { if (!hit) return null; const p = tree.worldToLocal(hit.point.clone()); return [Math.atan2(p.z, p.x), T.MathUtils.clamp(p.y, .75, 3.85)]; };
  const spotFor = ([a, y], o) => { const r = radius(y) * 1.03 + .05; o.position.set(Math.cos(a) * r, y - .08, Z + Math.sin(a) * r); o.rotation.y = Math.PI / 2 - a; };
  const remove = h => { const i = hung.indexOf(h); if (i >= 0) hung.splice(i, 1); P.drags.splice(P.drags.indexOf(h.g), 1); scene.remove(h.g); };
  function hang(kind, a, y, c, fresh) {
    const g = new T.Group(), v = kinds[kind][c % kinds[kind].length].clone(); g.add(v); scene.add(g); const h = { g, data: [kind, +a.toFixed(3), +y.toFixed(3), c], pop: fresh ? 0 : 1, sw: fresh ? 1 : 0, ph: R(0, 6) }; spotFor([a, y], g); h.v = v; hung.push(h);
    // She can swing it, move it somewhere else, or pull it off the tree.
    let held = false; g.userData.drag = { z: g.position.z + .2, start: () => h.pop === 1 && !h.off, move: p => { held = true; g.position.copy(p); }, tap: () => { h.sw = 1; onEvent('orb'); }, drop: (p, ray) => { const at = onTree(ray); if (at) { h.data[1] = +at[0].toFixed(3); h.data[2] = +at[1].toFixed(3); h.sw = 1; onEvent('orb'); spotFor(at, g); g.userData.drag.z = g.position.z + .2; } else if (ray && held) { h.off = 1; } else spotFor([h.data[1], h.data[2]], g); held = false; save(); } };
    P.drags.push(g); if (hung.length > MAX) remove(hung[0]); return h;
  }
  ticks.push((t, dt) => { for (let i = hung.length - 1; i >= 0; i--) { const h = hung[i]; if (h.off) { h.off -= dt * 2.5; if (h.off < 1) h.g.position.y -= dt * 3; h.g.scale.setScalar(T.MathUtils.clamp(h.off, .01, 1)); if (h.off <= 0) { remove(h); save(); } continue; } h.pop = Math.min(1, h.pop + dt * 3.2); h.sw = Math.max(0, h.sw - dt * .7); h.g.scale.setScalar(h.pop < 1 ? Math.max(.01, Math.sin(h.pop * 2.2) * 1.2) : 1); h.v.rotation.z = Math.sin(t * 9 + h.ph) * h.sw * .5; } });
  state.o.forEach(o => hang(...o)); let done = false, saved = localStorage.getItem(KEY);
  // She may have hung something on the tree in Santa's room since she was last here.
  P.enter = () => { if (localStorage.getItem(KEY) === saved) return; while (hung.length) remove(hung[0]); load().o.forEach(o => hang(...o)); }; P.leave = () => { saved = localStorage.getItem(KEY); }; const finished = () => state.s === 5 && state.t > 0 && hung.length >= 10; done = finished();
  function check() { save(); if (done || !finished()) return; done = true; setTimeout(() => { for (const [x, y] of [[0, 4.1], [-.8, 2.2], [.8, 1.6]]) sparkle(x, y, .8); onEvent('treedone'); setTimeout(() => onEvent('star'), 900); }, 1300); }
  const add = (kind, at) => { hang(kind, ...at, turnOf++ % COLORS.length, true); onEvent('tree'); check(); };
  // For a tap: the emptiest of a few random places on the front of the tree.
  const gap = () => { let best, far = -1; for (let i = 0; i < 14; i++) { const y = .8 + (1 - Math.sqrt(Math.random())) * 2.9, a = R(.18, .82) * Math.PI, r = radius(y), p = new T.Vector3(Math.cos(a) * r, y, Z + Math.sin(a) * r), m = Math.min(9, ...hung.map(h => h.g.position.distanceTo(p))); if (m > far) { far = m; best = [a, y]; } } return best; };
  tap(tree, 'bough', hit => { add(turnOf % kinds.length, onTree(null, hit)); });

  // ---------- the bench of ornaments ----------
  box(2.75, .09, .6, wood, 0, .82, 2, scene); for (const x of [-1.2, 1.2]) box(.12, .8, .5, dark, x, .4, 2, scene); fluff(Array.from({ length: 60 }, () => new T.Vector3(R(-1.35, 1.35), .79, 2.3)), .045, snow, scene);
  kinds.forEach((set, k) => { const g = new T.Group(); let v = null; const dress = () => { g.clear(); v = set[turnOf % set.length].clone(); v.scale.setScalar(1.2); g.add(v); const pad = mesh(new T.SphereGeometry(.23, 8, 6), new T.MeshBasicMaterial({ visible: false }), 0, 0, 0, g); pad.castShadow = false; }; dress(); g.position.set(-1.1 + k * .44, 1.13, 2); scene.add(g); const c = carry(g, ticks); ticks.push(t => v.rotation.y = Math.sin(t * 1.3 + k) * .4);
    const put = at => { add(k, at); c.reset(); dress(); };
    g.userData.drag = { z: 2, start: () => !c.busy, move: p => g.position.copy(p), drop: (p, ray) => { const at = onTree(ray); at ? put(at) : c.to(c.home, { dur: .35 }); }, tap: () => { const at = gap(), o = new T.Object3D(); spotFor(at, o); c.to(o.position, { dur: .5, arc: .6, size: .85 }, () => put(at)); } }; P.drags.push(g); });

  // ---------- the light reel and the topper box ----------
  // Both stand on candy-striped posts, up where the ornaments can't hide them.
  const candy = canvasTex(64, 64, c => { c.fillStyle = '#fff8f0'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#cf1f30'; for (const k of [-64, 0, 64]) { c.beginPath(); c.moveTo(k, 64); c.lineTo(k + 32, 64); c.lineTo(k + 96, 0); c.lineTo(k + 64, 0); c.fill(); } }); candy.wrapS = candy.wrapT = T.RepeatWrapping; candy.repeat.set(1, 5);
  const post = x => { const g = new T.Group(); g.position.set(x, 0, .95); scene.add(g); mesh(new T.CylinderGeometry(.07, .07, 1.7, 16), new T.MeshStandardMaterial({ map: candy, roughness: .35 }), 0, .85, 0, g); mesh(new T.CylinderGeometry(.27, .22, .07, 26), wood, 0, 1.72, 0, g); return g; };
  const reel = post(-1.2), drum = new T.Group(); drum.position.set(0, 2.05, 0); reel.add(drum); const hub = mesh(new T.CylinderGeometry(.16, .16, .3, 20), mat(0x1d5a3a, .7), 0, 0, 0, drum); hub.rotation.x = Math.PI / 2; for (const z of [-.17, .17]) { const w = mesh(new T.TorusGeometry(.27, .035, 8, 28), mat(0xc21f35, .4), 0, 0, z, drum); w.castShadow = false; } for (let i = 0; i < 20; i++) { const a = i / 20 * tau; ball(.042, new T.MeshBasicMaterial({ color: hues[i % 5], toneMapped: false }), Math.cos(a) * .2, Math.sin(a) * .2, -.1 + (i % 3) * .1, drum).castShadow = false; }
  let spin = 0; ticks.push((t, dt) => { spin = Math.max(0, spin - dt); drum.rotation.z += dt * (spin ? 9 : .25); }); tap(reel, 'reel', () => { spin = 1.3; if (state.s < 5) state.s++; else state.m = (state.m + 1) % 4; check(); });
  const stand = post(1.2), next = new T.Group(); next.position.set(0, 1.8, 0); stand.add(next); const offer = () => { next.clear(); const g = toppers[state.t % 4](); g.scale.setScalar(.72); next.add(g); }; offer(); ticks.push(t => { next.rotation.y = Math.sin(t) * .5; next.position.y = 1.82 + Math.sin(t * 2) * .03; });
  tap(stand, 'topper', () => { state.t = state.t % 4 + 1; crown(); pop = 0; offer(); sparkle(0, TOP, Z + .4); check(); });
  // Starting over: everything drops off, from the top down, and the tree is bare again.
  P.dressed = () => state.s > 0 || state.t > 0 || hung.some(h => !h.off);
  P.startOver = () => { hung.forEach(h => { h.pop = 1; h.off = 1 + (TOP - h.data[2]) * .35; }); state.s = state.m = state.t = 0; strings.forEach(im => { im.userData.n = im.count = 0; im.visible = false; }); crown(); offer(); done = false; sparkle(0, 2.6, Z + 1.2); save(); };
  return P;
}
