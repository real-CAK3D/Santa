// Shapes and materials shared by Santa's room and the workshop.
import * as T from './vendor/three.js';

export const C = { coat: 0xa5121f, fur: 0xfffaf0, skin: 0xf0b890, gold: 0xd9a441, pine: 0x1d5a3a, wood: 0x7a4a2a, ink: 0x1a1210 };
export const R = (a, b) => a + Math.random() * (b - a);
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const mat = (color, rough = .8, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
export const velvet = color => new T.MeshPhysicalMaterial({ color, roughness: .85, sheen: 1, sheenRoughness: .45, sheenColor: new T.Color(color).lerp(new T.Color(0xffffff), .45) });
export function mesh(geo, m, x = 0, y = 0, z = 0, parent) {
  const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent?.add(o); return o;
}
export const ball = (r, m, x, y, z, p) => mesh(new T.SphereGeometry(r, 28, 20), m, x, y, z, p);
export const box = (w, h, d, m, x, y, z, p) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z, p);

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = () => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; }; t.redraw(); return t;
}

// Fluffy fur: hundreds of soft little tufts in one draw call.
export const tuft = new T.IcosahedronGeometry(1, 1);
export function fluff(points, size, m, parent) {
  const im = new T.InstancedMesh(tuft, m, points.length), d = new T.Object3D();
  points.forEach((p, i) => {
    d.position.copy(p); d.rotation.set(R(0, 6), R(0, 6), R(0, 6));
    const s = size * R(.7, 1.25); d.scale.set(s, s * R(.8, 1.3), s); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
  });
  im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}
export function ring(rx, rz, y, n, jitter = .03) {
  return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return new T.Vector3(Math.cos(a) * rx + R(-jitter, jitter), y + R(-jitter, jitter) * 1.6, Math.sin(a) * rz + R(-jitter, jitter)); });
}

export const gold = mat(0xf0b84e, .25, { metalness: .8, envMapIntensity: 3.5 });
export const blush = new T.MeshStandardMaterial({ color: 0xe8806c, roughness: .6, transparent: true, opacity: .55 });

export const toys = [p => { const b = mat(0x9a6234, 1); ball(.17, b, 0, .16, 0, p); ball(.13, b, 0, .4, 0, p); for (const x of [-.1, .1]) { ball(.05, b, x, .51, 0, p); ball(.06, b, x * 1.5, .22, .08, p); ball(.018, mat(0x100806, .2), x * .45, .43, .115, p); } ball(.045, mat(0xd9ab7c, 1), 0, .37, .11, p); },
    p => { const m = mesh(new T.CapsuleGeometry(.11, .24, 6, 18), mat(0xf2f2f2, .3), 0, .32, 0, p); mesh(new T.ConeGeometry(.115, .2, 20), mat(0xc21f35, .3), 0, .6, 0, p); for (let i = 0; i < 3; i++) { const f = box(.03, .16, .14, mat(0x2f7fc0, .4), Math.sin(i * 2.09) * .13, .16, Math.cos(i * 2.09) * .13, p); f.rotation.y = i * 2.09; } ball(.045, mat(0x62c3e8, .1), 0, .38, .1, p); },
    p => { ball(.2, new T.MeshPhysicalMaterial({ roughness: .25, clearcoat: 1, map: canvasTex(256, 64, g => ['#c21f35', '#fff3d6', '#2f7fc0', '#ffc861', '#2f9c5c', '#fff3d6'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 43, 0, 43, 64); })) }), 0, .22, 0, p); }];

// An elf whose arms turn at the shoulder, so it can wave, paint and hammer.
const HATS = [[0x2f8a4e, 0xc21f35], [0xc21f35, 0x2f8a4e], [0xd9a441, 0x2c5f94], [0x2c5f94, 0xd9a441], [0x7a3f98, 0x2f8a4e]], SKINS = [0xf2c19c, 0xa86f4a, 0xe0a47c, 0x7a4a30, 0xf6d3b4];
// Which elf is speaking. Nobody in particular means they all say it together.
export const chatter = { who: null, level: () => 0 }; const talkM = new T.MeshBasicMaterial({ color: 0x3a0c0c });
export function makeElf(i) {
  const e = new T.Group(), [c1, c2] = HATS[i % 5], v = velvet(c1), v2 = velvet(c2), sk = mat(SKINS[i % 5], .6), fur = mat(C.fur, 1, { emissive: 0x3a332c });
  mesh(new T.ConeGeometry(.36, .78, 28), v, 0, .62, 0, e); fluff(ring(.33, .33, .27, 34, .015), .05, fur, e);
  for (const k of [-.14, .14]) { mesh(new T.CylinderGeometry(.055, .055, .24, 10), mat(0xf6efe0, .9), k, .16, 0, e); const sh = ball(.1, v2, k, .06, .08, e); sh.scale.set(.85, .65, 1.6); ball(.035, gold, k, .12, .25, e); }
  const hd = new T.Group(); hd.position.y = 1.16; e.add(hd); ball(.27, sk, 0, 0, 0, hd); const arms = [], open = []; let shut = null;
  for (const k of [-1, 1]) { const ear = mesh(new T.ConeGeometry(.075, .3, 14), sk, k * .33, .03, -.02, hd); ear.rotation.z = -k * 1.25; ear.scale.z = .5; open.push(ball(.042, mat(0x1b0f0a, .1), k * .095, .035, .245, hd), ball(.012, new T.MeshBasicMaterial({ color: 0xffffff }), k * .095 + .012, .052, .283, hd)); const ch = ball(.05, blush, k * .155, -.055, .2, hd); ch.scale.z = .5;
    const arm = new T.Group(); arm.position.set(k * .14, .9, .08); arm.rotation.z = k * .75; e.add(arm); mesh(new T.CapsuleGeometry(.065, .24, 4, 12), v, 0, -.16, 0, arm); ball(.07, sk, 0, -.36, 0, arm); arms.push(arm); }
  ball(.04, sk, 0, -.02, .275, hd); const sm = mesh(new T.TorusGeometry(.075, .012, 8, 18, Math.PI), mat(0x7a2420, .6), 0, -.075, .248, hd); sm.rotation.z = Math.PI; const say = ball(.05, talkM, 0, -.115, .243, hd); say.castShadow = false; say.scale.set(1, .01, .3); say.onBeforeRender = () => { const l = chatter.who && chatter.who !== e ? 0 : chatter.level('elf'); say.scale.y = Math.max(.01, say.scale.y + (l * 1.1 - say.scale.y) * .5); }; e.userData.elf = true; const ht = mesh(new T.ConeGeometry(.27, .62, 28), v2, 0, .42, -.03, hd); ht.rotation.z = i % 2 ? -.16 : .16; fluff(ring(.265, .265, .15, 34, .012), .045, fur, hd); ball(.06, gold, i % 2 ? .06 : -.06, .74, -.03, hd);
  // Closed eyes are two soft curves with lashes.
  const sleep = on => { shut ??= [-1, 1].map(k => { const l = new T.Group(); l.position.set(k * .1, .045, .252); l.rotation.y = k * .35; hd.add(l); const m = mat(0x1b0f0a, .6), c = mesh(new T.TorusGeometry(.05, .011, 8, 18, Math.PI), m, 0, 0, 0, l); c.rotation.z = Math.PI; for (const a of [-.9, 0, .9]) { const s = mesh(new T.CylinderGeometry(.005, .007, .035, 6), m, Math.sin(a) * .062, -Math.cos(a) * .062, .004, l); s.rotation.z = a; } return l; }); open.forEach(o => o.visible = !on); shut.forEach(o => o.visible = on); };
  return { g: e, hd, arms, sleep };
}

// A gold frame for one of her drawings. Call the result with a picture to change it.
export function pictureFrame({ scene, tap, ticks }, x, y, z, size, tilt = -.03) {
  const g = new T.Group(); g.position.set(x, y, z); g.visible = false; scene.add(g); box(size * 1.26, size * 1.26, .07, gold, 0, 0, 0, g); box(size * 1.11, size * 1.11, .02, mat(0xfff7e8, .9), 0, 0, .035, g);
  const art = mesh(new T.PlaneGeometry(size, size), new T.MeshStandardMaterial({ roughness: .9 }), 0, 0, .05, g); art.castShadow = false; let hop = 0, map = null; ticks.push((t, dt) => { hop = Math.max(0, hop - dt); g.rotation.z = tilt + Math.sin(t * 9) * hop * .12; }); tap(g, 'art', () => { hop = 1; });
  return url => { const pic = new Image(); pic.onload = () => { map?.dispose(); art.material.map = map = canvasTex(448, 448, c => c.drawImage(pic, 0, 0, 448, 448)); art.material.needsUpdate = true; g.visible = true; hop = 1; }; pic.src = url; };
}

export function makeDeer() {
  const deer = new T.Group(); const hide = mat(0x8a5a36, .95), pale = mat(0xd9b48a, .95), horn = mat(0x5b3c22, .7); const bod = mesh(new T.CapsuleGeometry(.42, .85, 8, 22), hide, 0, 1.15, -.2, deer); bod.rotation.x = Math.PI / 2; for (const [x, z] of [[-.22, .25], [.22, .25], [-.22, -.7], [.22, -.7]]) { mesh(new T.CylinderGeometry(.09, .065, .85, 12), hide, x, .48, z, deer); mesh(new T.CylinderGeometry(.075, .085, .13, 12), mat(0x21150e, .5), x, .065, z, deer); }
  const neck = mesh(new T.CapsuleGeometry(.2, .5, 6, 16), hide, 0, 1.62, .42, deer); neck.rotation.x = .5; const dh = new T.Group(); dh.position.set(0, 2.02, .62); deer.add(dh); const sk3 = ball(.27, hide, 0, 0, 0, dh); sk3.scale.set(.9, 1, 1.05); const mz = ball(.19, pale, 0, -.1, .26, dh); mz.scale.set(.95, .85, 1.2); const nose = ball(.095, new T.MeshStandardMaterial({ color: 0xd01008, emissive: 0xe00800, emissiveIntensity: .6, roughness: .2 }), 0, -.02, .48, dh); const nl = new T.PointLight(0xff3010, 2, 2.6); nl.position.set(0, 0, .65); dh.add(nl);
  for (const k of [-1, 1]) { ball(.048, mat(0x120805, .08), k * .155, .07, .205, dh); const er = ball(.11, hide, k * .3, .13, -.05, dh); er.scale.set(1.35, .6, .45); er.rotation.z = k * .35; const seg = (a, b, r) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = mesh(new T.CylinderGeometry(r * .7, r, A.distanceTo(B), 8), horn, 0, 0, 0, dh); m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); }; seg([k * .1, .2, 0], [k * .28, .55, -.04], .04); seg([k * .28, .55, -.04], [k * .4, .95, 0], .034); seg([k * .22, .42, -.03], [k * .46, .56, .08], .028); seg([k * .33, .7, -.02], [k * .58, .85, .06], .026); seg([k * .33, .72, -.02], [k * .18, .98, .02], .024); }
  const collar = mesh(new T.TorusGeometry(.235, .05, 10, 28), velvet(C.coat), 0, 1.5, .37, deer); collar.rotation.x = Math.PI / 2 + .5; for (const a of [-.7, 0, .7]) ball(.055, gold, Math.sin(a) * .25, 1.4, .37 + Math.cos(a) * .23, deer);
  return { g: deer, head: dh, nose, light: nl };
}

// A round, soft dot for snow (plain points are square).
export const flake = canvasTex(32, 32, g => { const a = g.createRadialGradient(16, 16, 2, 16, 16, 15); a.addColorStop(0, '#fff'); a.addColorStop(.6, 'rgba(255,255,255,.85)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 32, 32); });
export const snowMat = (size, extra = {}) => new T.PointsMaterial({ color: 0xffffff, map: flake, size, transparent: true, depthWrite: false, ...extra });

export function makeSparkle(scene, ticks) {
  const PN = 70, pg = new T.BufferGeometry(), pp = new Float32Array(PN * 3).fill(-99), pv = []; pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const pmtl = new T.PointsMaterial({ color: 0xffe08a, size: .09, transparent: true, depthWrite: false, blending: T.AdditiveBlending }); const pts = new T.Points(pg, pmtl); pts.frustumCulled = false; scene.add(pts); let life = 0;
  function sparkle(x, y, z) { life = 1.2; for (let i = 0; i < PN; i++) { pp.set([x, y, z], i * 3); pv[i] = [R(-1.4, 1.4), R(1, 3.6), R(-1, 1.4)]; } }
  ticks.push((t, dt) => { if (life <= 0) return; life -= dt; pmtl.opacity = Math.max(0, life); for (let i = 0; i < PN; i++) { pv[i][1] -= dt * 5; for (let k = 0; k < 3; k++) pp[i * 3 + k] += pv[i][k] * dt; } pg.attributes.position.needsUpdate = true; });
  return sparkle;
}

export function makeTrain(colors = [0xc21f35, 0x2f8a4e, 0x2c5f94]) {
  const cars = [], dark = mat(0x1b1512, .5), wheel = new T.CylinderGeometry(.055, .055, .04, 16); wheel.rotateX(Math.PI / 2);
  colors.forEach((c, i) => {
    const g = new T.Group(), paint = mat(c, .35), wheels = []; box(.36, .05, .2, dark, 0, .09, 0, g);
    for (const x of [-.11, .11]) for (const z of [-.11, .11]) { const w = mesh(wheel, gold, x, .055, z, g); w.castShadow = false; wheels.push(w); }
    if (!i) { const b = mesh(new T.CylinderGeometry(.085, .085, .24, 18), paint, .05, .2, 0, g); b.rotation.z = Math.PI / 2; box(.13, .24, .2, paint, -.12, .23, 0, g); box(.17, .03, .24, gold, -.12, .36, 0, g); mesh(new T.CylinderGeometry(.04, .025, .12, 12), dark, .11, .32, 0, g); ball(.03, new T.MeshBasicMaterial({ color: 0xfff0b0 }), .18, .2, 0, g); }
    else { box(.34, .13, .19, paint, 0, .18, 0, g); [[-.09, 0xe3b04b], [.09, 0xf4ece0]].forEach(([x, k]) => { box(.12, .11, .12, mat(k, .5), x, .29, 0, g); box(.125, .115, .025, paint, x, .29, 0, g); }); }
    cars.push({ g, wheels });
  });
  return cars;
}


// Santa's sleigh with Rudolph in front.
export function makeSleigh() {
  const sled = new T.Group(), red = mat(0xb3202c, .4), dark = mat(0x33211a, .7);
  const prof = new T.Shape(); prof.moveTo(-.95, .42); prof.lineTo(.62, .42); prof.bezierCurveTo(.95, .45, 1.02, .75, .9, 1.02); prof.bezierCurveTo(.8, .8, .62, .78, .35, .78); prof.lineTo(-.3, .78); prof.bezierCurveTo(-.55, .8, -.7, 1.1, -1.02, 1.38); prof.bezierCurveTo(-1.2, 1.1, -1.12, .6, -.95, .42);
  for (const z of [-.46, .4]) mesh(new T.ExtrudeGeometry(prof, { depth: .06, bevelSize: .025, bevelThickness: .025 }), new T.MeshPhysicalMaterial({ color: 0xb3121f, roughness: .25, clearcoat: 1 }), 0, 0, z, sled); box(1.5, .07, .84, red, -.15, .46, 0, sled); box(.07, .5, .84, red, -.95, .85, 0, sled);
  for (const z of [-.4, .43]) { const c = new T.CatmullRomCurve3([[-1.1, .14], [-.4, .1], [.6, .1], [1.1, .16], [1.3, .42], [1.14, .56]].map(p => new T.Vector3(p[0], p[1], z))); mesh(new T.TubeGeometry(c, 36, .032, 8), gold, 0, 0, 0, sled); for (const x of [-.6, .3]) box(.05, .34, .05, gold, x, .27, z, sled); }
  for (let i = 0; i < 5; i++) ball(.045, gold, -.5 + i * .25, .66, .5, sled);
  const deer = makeDeer(), dg = deer.g; dg.scale.setScalar(.7); dg.position.set(1.85, 0, .2); dg.rotation.y = Math.PI / 2 - .85; sled.add(dg);
  const rein = mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.85, .95, .3], [1.4, .95, .35], [1.9, 1.02, .5]].map(p => new T.Vector3(...p))), 16, .014, 6), dark, 0, 0, 0, sled); rein.castShadow = false;
  return { g: sled, deer };
}

// Pickle the elf plays hide and seek in every place: he peeks out, and finding him earns one star a visit.
export function hidePickle({ scene, tap, ticks }, x, y, z, onEvent) {
  const { g, hd, arms } = makeElf(4); g.position.set(x, y, z); g.scale.setScalar(.8); scene.add(g); let hop = 0, found = false; const side = x > 0 ? -1 : 1;
  ticks.push((t, dt) => { hop = Math.max(0, hop - dt); const peek = Math.max(0, Math.sin(t * .8)) ** .5; g.position.y = y + (hop ? Math.abs(Math.sin(t * 9)) * .5 : 0); g.position.x = x + side * (hop ? .45 : peek * .3 - .1); g.rotation.z = -side * (hop ? 0 : peek * .18); hd.rotation.y = hop ? 0 : side * .35; arms.forEach((a, k) => a.rotation.z = (k ? 1 : -1) * (hop ? 2.5 + Math.sin(t * 13) * .25 : .6)); });
  tap(g, 'pickle', () => { hop = 2.4; if (!found) { found = true; setTimeout(() => onEvent('star'), 900); } });
}

// Moves a thing she can pick up: fly somewhere, fly home, or hop on the spot.
export function carry(o, ticks) {
  const c = { home: o.position.clone(), busy: false, to(v, { dur = .5, arc = .4, size = 1 } = {}, done) { f = { a: o.position.clone(), b: v, u: 0, dur, arc, size, done }; c.busy = true; }, reset() { f = null; c.busy = false; o.position.copy(c.home); pop = 1; }, hop() { if (!c.busy) c.to(c.home, { dur: .35, arc: .3 }); } }; let f = null, pop = 0;
  ticks.push((t, dt) => { if (f) { f.u = Math.min(1, f.u + dt / f.dur); o.position.lerpVectors(f.a, f.b, f.u); o.position.y += Math.sin(f.u * Math.PI) * f.arc; o.scale.setScalar(1 + (f.size - 1) * f.u); if (f.u === 1) { const d = f.done; f = null; c.busy = false; d?.(); } } else if (pop > 0) { pop = Math.max(0, pop - dt * 3); o.scale.setScalar(1 - pop * pop); } });
  return c;
}
