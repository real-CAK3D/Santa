// The cozy things around Santa: his big chair, the cookies she decorated, milk, hot cocoa, the five candles
// that count down to Christmas, and the surprise that sits on his lap on Christmas morning.
import * as T from './vendor/three.js';
import { C, R, mat, velvet, mesh, ball, box, fluff, gold } from './kit.js';
import { makeCookie } from './cookies.js';

export function bigChair(scene) {
  const g = new T.Group(); scene.add(g); const green = velvet(0x1c5a3c), dark = velvet(0x174a32), wood = mat(0x5a2e16, .45);
  const s = new T.Shape(); s.moveTo(-1.26, .3); s.lineTo(-1.26, 2.75); s.bezierCurveTo(-1.26, 3.1, -1, 3.16, -.82, 3.12); s.bezierCurveTo(-.5, 3.1, -.45, 3.5, 0, 3.5); s.bezierCurveTo(.45, 3.5, .5, 3.1, .82, 3.12); s.bezierCurveTo(1, 3.16, 1.26, 3.1, 1.26, 2.75); s.lineTo(1.26, .3);
  const back = mesh(new T.ExtrudeGeometry(s, { depth: .22, bevelSize: .07, bevelThickness: .07, bevelSegments: 4, curveSegments: 18 }), green, 0, 0, -1.16, g); back.receiveShadow = true;
  const edge = s.getPoints(18).slice(1, -1); const trim = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge.map(p => new T.Vector3(p.x * 1.05, p.y + (p.y > 2 ? .06 : 0), 0))), 90, .05, 8), wood, 0, 0, -.9, g); trim.castShadow = false;
  const studs = new T.InstancedMesh(new T.SphereGeometry(.026, 10, 8), gold, 46), d = new T.Object3D(), line = new T.CatmullRomCurve3(edge.map(p => new T.Vector3(p.x * .94, p.y - .07, 0))); for (let i = 0; i < 46; i++) { d.position.copy(line.getPointAt(i / 45)); d.position.z = -.86; d.updateMatrix(); studs.setMatrixAt(i, d.matrix); } g.add(studs);
  for (const x of [-.95, .95]) for (const y of [2.2, 2.75]) ball(.035, gold, x, y, -.87, g);
  box(2.5, .5, 1.75, dark, 0, .42, -.2, g); const pad = mesh(new T.CapsuleGeometry(.17, 1.9, 8, 18), green, 0, .62, .62, g); pad.rotation.z = Math.PI / 2; box(2.56, .1, 1.8, wood, 0, .17, -.2, g); for (const x of [-1.12, 1.12]) for (const z of [-.95, .58]) ball(.11, wood, x, .08, z, g);
  for (const k of [-1, 1]) { box(.34, .62, 1.7, green, k * 1.3, .5, -.18, g); const top = mesh(new T.CapsuleGeometry(.2, 1.4, 8, 20), green, k * 1.32, .82, -.16, g); top.rotation.x = Math.PI / 2; const cap = mesh(new T.CylinderGeometry(.15, .15, .05, 26), wood, k * 1.32, .82, .75, g); cap.rotation.x = Math.PI / 2; ball(.05, gold, k * 1.32, .82, .78, g); const wing = box(.16, 1.5, .5, dark, k * 1.27, 2.02, -.72, g); wing.rotation.y = k * .12; }
  return g;
}

export function createCozy({ scene, hearth, tap, ticks, santa, mood, mouth, sparkle, onEvent }) {
  const wood = mat(0x8a5430, .5), china = new T.MeshPhysicalMaterial({ color: 0xf8f6f0, roughness: .15, clearcoat: 1 }), glass = new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .28, roughness: .05 }), hidden = new T.MeshBasicMaterial({ visible: false });
  const table = x => { const g = new T.Group(); g.position.set(x, 0, 2.05); g.scale.setScalar(.66); scene.add(g); mesh(new T.CylinderGeometry(.62, .58, .09, 40), wood, 0, .74, 0, g); mesh(new T.TorusGeometry(.6, .025, 8, 44), gold, 0, .74, 0, g).rotation.x = Math.PI / 2; mesh(new T.CylinderGeometry(.08, .12, .7, 14), wood, 0, .36, 0, g); mesh(new T.CylinderGeometry(.3, .34, .06, 26), wood, 0, .03, 0, g); return g; };
  const right = table(.97), left = table(-.97);

  // ---------- his cookie plate ----------
  const stand = new T.Group(); stand.position.set(0, .78, 0); right.add(stand); mesh(new T.CylinderGeometry(.54, .4, .05, 40), china, 0, .03, 0, stand); box(1, .05, .06, wood, 0, .34, -.22, stand); for (const x of [-.42, .42]) box(.05, .34, .05, wood, x, .18, -.24, stand);
  // Standing up, so she can see the pictures on them from where she is.
  const SEAT = [[-.36, .56, -.14], [.36, .56, -.14], [0, .6, -.14], [-.2, .27, .2], [.21, .27, .2]], plain = [0, 1, 2, 3, 4].map(i => ({ s: ['round', 'star', 'round', 'heart', 'round'][i], f: -1, t: i % 2 ? [] : [[3, .05, .06, 0], [3, -.07, .02, 0], [3, .02, -.06, 0], [3, .08, -.03, 0], [3, -.03, .09, 0], [3, -.06, -.08, 0]] }));
  let hers = [], shown = [], eating = null;
  function lay() { shown.forEach(c => stand.remove(c.g)); shown = (hers.length ? hers : plain).slice(0, 5).map((data, i) => { const c = makeCookie({ ...data, t: [...data.t] }, stand); c.from = data; c.g.position.set(...SEAT[i]); c.g.rotation.x = -.25; c.g.scale.setScalar(1.2); return c; }); }
  const crumbs = Array.from({ length: 14 }, () => { const b = ball(.018, mat(0xc98f4e, .95), 0, -9, 0, scene); b.castShadow = false; b.userData.v = new T.Vector3(); return b; });
  const at = new T.Vector3(), to = new T.Vector3(), front = (o, y = 0, z = .34) => { mouth.getWorldPosition(to); to.y += y; to.z += z; return o.parent.worldToLocal(to); };
  ticks.push((t, dt) => {
    crumbs.forEach(b => { if (b.position.y < 0) return; b.userData.v.y -= dt * 5; b.position.addScaledVector(b.userData.v, dt); if (b.position.y < .02) b.position.y = -9; });
    if (!eating) return; const e = eating, was = e.u; e.u += dt; mood.right = Math.min(1, e.u * 2.4) * Math.min(1, Math.max(0, (3 - e.u) * 2)); const k = Math.min(1, e.u / .85), s = k * k * (3 - 2 * k); at.copy(e.home).lerp(front(e.c.g), s); at.y += Math.sin(s * Math.PI) * .35; e.c.g.position.copy(at); e.c.g.rotation.x = -.25 * (1 - s);
    for (const [i, when] of [.95, 1.5, 2.05].entries()) if (was < when && e.u >= when) { e.c.g.scale.setScalar(1.2 * [.8, .52, .01][i]); mood.chew = i === 2 ? 1.3 : .45; mouth.getWorldPosition(to); crumbs.slice(i * 4, i * 4 + 5).forEach(b => { b.position.copy(to).add(new T.Vector3(R(-.1, .1), -.05, .3)); b.userData.v.set(R(-.7, .7), R(.2, 1.1), R(.1, .8)); }); onEvent('munch'); }
    if (e.u > 3) { mood.right = 0; e.c.g.visible = false; shown = shown.filter(c => c !== e.c); eating = null; const mine = hers.includes(e.c.from); if (mine) { hers = hers.filter(h => h !== e.c.from); onEvent('plate', hers); } onEvent(mine ? 'hercookie' : 'cookie'); if (!shown.length) setTimeout(() => { lay(); sparkle(right.position.x, 1, 2.2); }, 2200); }
  });
  const hitbox = (parent, w, h, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, .3), hidden); b.position.set(x, y, z); parent.add(b); };
  hitbox(right, 1.3, 1.2, 0, .9, .3); tap(right, 'munching', () => { if (eating || drinking || !shown.length) return false; const c = shown.at(-1); eating = { c, home: c.g.position.clone(), u: 0 }; });

  // ---------- a glass of milk and a mug of cocoa ----------
  let drinking = null; const cups = {};
  function cup(name, x, build) { const g = new T.Group(); g.position.set(x, .79, .06); left.add(g); const o = cups[name] = { name, g, home: g.position.clone(), left: 4, ...build(g) }; hitbox(g, .58, .8, 0, .25, .2); o.fill = () => { o.left = 4; o.level(1); }; tap(g, name, () => { if (eating || drinking) return false; if (!o.left) { onEvent(name + '_gone'); if (name === 'milk') setTimeout(() => { o.fill(); sparkle(left.position.x, .9, 2.2); }, 1500); return false; } drinking = { o, u: 0 }; return false; }); return o; }
  cup('milk', -.27, g => { const body = mesh(new T.CylinderGeometry(.165, .13, .5, 28, 1, true), glass, 0, .25, 0, g); body.castShadow = false; const milk = mesh(new T.CylinderGeometry(.15, .122, .42, 28), china, 0, .22, 0, g), straw = mesh(new T.CylinderGeometry(.02, .02, .62, 10), mat(0xe0303c, .4), .06, .42, 0, g); straw.rotation.z = -.2; return { level: k => { milk.scale.y = Math.max(.03, k); milk.position.y = .02 + .21 * k; } }; });
  cup('cocoa', .25, g => { const m = velvet(0xc21f35); m.roughness = .35; mesh(new T.CylinderGeometry(.22, .18, .42, 30, 1, true), Object.assign(m, { side: T.DoubleSide }), 0, .21, 0, g); mesh(new T.CylinderGeometry(.18, .18, .03, 30), m, 0, .015, 0, g); const h = mesh(new T.TorusGeometry(.12, .032, 10, 24), m, .25, .21, 0, g); h.scale.x = .8; for (let i = 0; i < 6; i++) { const a = -.95 + i * .38; ball(.024, china, Math.sin(a) * .212, .22 + (i % 2) * .07, Math.cos(a) * .212, g); }
    const top = new T.Group(); g.add(top); mesh(new T.CylinderGeometry(.2, .18, .02, 30), mat(0x4a2410, .35), 0, 0, 0, top); const puff = mat(0xfffaf4, .8); for (const [x, z, r] of [[-.08, .06, .3], [.07, .08, -.2], [0, -.05, .7], [.1, -.05, .1], [-.1, -.06, .4]]) { const p = mesh(new T.CylinderGeometry(.052, .052, .075, 14), puff, x, .03, z, top); p.rotation.set(R(-.4, .4), r, R(-.4, .4)); }
    const steam = Array.from({ length: 5 }, (_, i) => { const p = ball(.05, new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 1, depthWrite: false }), 0, .5, 0, g); p.castShadow = false; p.userData.u = i / 5; return p; }); ticks.push((t, dt) => steam.forEach((p, i) => { p.userData.u = (p.userData.u + dt * .35) % 1; const u = p.userData.u; p.position.set(Math.sin(t * 1.5 + i * 2) * .05, .42 + u * .55, 0); p.scale.setScalar(.6 + u * 1.6); p.material.opacity = cups.cocoa?.left ? .3 * Math.sin(u * Math.PI) : 0; }));
    return { level: k => { top.position.y = .05 + .33 * k; top.visible = k > .02; } }; });
  Object.values(cups).forEach(o => o.fill());
  ticks.push((t, dt) => { if (!drinking) return; const { o } = drinking, was = drinking.u; drinking.u += dt; const u = drinking.u, up = T.MathUtils.smoothstep(u, 0, .7) * (1 - T.MathUtils.smoothstep(u, 2, 2.8)), tip = T.MathUtils.smoothstep(u, .7, 1.05) * (1 - T.MathUtils.smoothstep(u, 1.75, 2.05)); mood.left = up; mood.tip = tip; at.copy(o.home).lerp(front(o.g, -.22, .44), up); at.y += Math.sin(up * Math.PI) * .12; o.g.position.copy(at); o.g.rotation.x = -tip * .75;
    if (was < 1.05 && u >= 1.05) onEvent('sip'); if (was < 1.7 && u >= 1.7) { o.left--; o.level(o.left / 4); } if (u >= 2.8) { mood.left = mood.tip = 0; o.g.position.copy(o.home); o.g.rotation.x = 0; drinking = null; onEvent(o.name); } });

  // ---------- one candle for every countdown day she finished ----------
  const flames = [-1.27, -1.02, -.77, -.52, -.27].map((x, i) => { const g = new T.Group(); g.position.set(x, 2.64, .3); hearth.add(g); mesh(new T.CylinderGeometry(.1, .075, .05, 20), gold, 0, .025, 0, g); mesh(new T.CylinderGeometry(.05, .055, .3 + i * .045, 18), mat(i % 2 ? 0xfff3dc : 0xc21f35, .5), 0, .2 + i * .022, 0, g); const f = ball(.04, new T.MeshBasicMaterial({ color: 0xffd070, toneMapped: false }), 0, .42 + i * .045, 0, g); f.castShadow = false; f.scale.y = 1.9; f.visible = false; const halo = ball(.1, new T.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: .22, toneMapped: false, depthWrite: false }), 0, .43 + i * .045, 0, g); halo.castShadow = false; halo.visible = false; const ph = i * 1.7; ticks.push(t => { f.scale.set(1 + Math.sin(t * 13 + ph) * .1, 1.9 + Math.sin(t * 9 + ph) * .25, 1); halo.scale.setScalar(1 + Math.sin(t * 7 + ph) * .12); }); return { f, halo }; });

  // ---------- Christmas morning ----------
  const gift = new T.Group(); gift.position.set(0, .98, 1.02); gift.scale.setScalar(.95); gift.visible = false; santa.add(gift); const paper = mat(0x1d5a3a, .4), bow = new T.MeshPhysicalMaterial({ color: 0xf0b84e, roughness: .25, metalness: .4, clearcoat: .6 }); box(.74, .5, .56, paper, 0, .25, 0, gift); box(.13, .51, .57, bow, 0, .25, 0, gift);
  const lid = new T.Group(); lid.position.set(0, .5, -.3); gift.add(lid); box(.82, .12, .64, paper, 0, .06, .3, lid); box(.14, .13, .65, bow, 0, .06, .3, lid); for (const k of [-1, 1]) { const l = mesh(new T.TorusGeometry(.12, .04, 10, 24), bow, k * .13, .2, .3, lid); l.rotation.z = k * .5; l.scale.y = .75; }
  const bell = new T.Group(); ball(.17, bow, 0, 0, 0, bell); box(.26, .03, .36, mat(0x4a2c08, .6), 0, -.06, 0, bell); ball(.045, mat(0x4a2c08, .6), 0, -.1, .13, bell); mesh(new T.TorusGeometry(.06, .022, 8, 18), bow, 0, .2, 0, bell); bell.visible = false; scene.add(bell);
  let opened = 0, ring = 0; ticks.push((t, dt) => { ring = Math.max(0, ring - dt); bell.rotation.z = Math.sin(t * 22) * ring * .4; if (gift.visible) { gift.rotation.z = opened ? 0 : Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.3)) * .05; if (opened) { opened = Math.min(1, opened + dt * .55); lid.rotation.x = -Math.min(1, opened * 2.5) * 1.9; bell.visible = true; gift.getWorldPosition(at); bell.position.set(at.x, at.y + .1 + Math.min(1, opened * 1.4) * 1.05, at.z + .25); bell.scale.setScalar(.7 + opened * .9); bell.rotation.y = t * 2; } } });
  tap(gift, 'bigbox', () => { if (opened) return false; opened = .01; sparkle(0, 1.8, 1.6); sparkle(.3, 2.2, 1.6); }); tap(bell, 'goldbell', () => { ring = 1; });
  function keepBell() { gift.visible = false; opened = 0; bell.visible = true; bell.rotation.y = 0; bell.scale.setScalar(.75); bell.position.set(left.position.x - .02, .75, 2.36); }

  lay();
  return { refill: () => cups.cocoa.fill(), plate: list => { hers = list; if (!eating) lay(); }, candles: n => flames.forEach(({ f, halo }, i) => f.visible = halo.visible = i < n), gift: () => { if (!opened) { bell.visible = false; gift.visible = true; } }, keepBell };
}
