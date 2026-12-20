// The cookie table: a warm tray from Mrs. Claus's oven, five frostings and five kinds of sprinkles.
// Pick something, then touch or rub the cookies. There is no wrong way to do it.
import * as T from './vendor/three.js';
import { C, R, mat, mesh, ball, box, canvasTex, gold } from './kit.js';
import { place, lamp } from './games.js';
import { SHAPES, FROST, TOPS, makeCookie } from './cookies.js';

export function createBake({ environment, onEvent }) {
  const P = place(0x3a2018, environment), { scene, ticks, sparkle } = P; P.still = true; scene.add(new T.HemisphereLight(0xfff0d8, 0x4a281a, 1.15)); lamp(scene, 0xffe8c0, 110, 1.6, 7, 7.4);
  const wood = mat(0x8a5430, .55), cream = mat(0xf3e4c8, .5), red = mat(0xb3202c, .4), white = mat(0xfffaf0, .5), steel = mat(0xb9bfc6, .32, { metalness: .7 });
  const check = canvasTex(256, 256, g => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#f3e2c2' : (x % 2 || y % 2) ? '#c9484a' : '#b3323a'; g.fillRect(x * 64, y * 64, 64, 64); } }); check.wrapS = check.wrapT = T.RepeatWrapping; check.repeat.set(7, 5); mesh(new T.PlaneGeometry(22, 14), new T.MeshStandardMaterial({ map: check, roughness: .95 }), 0, 2.5, -.75, scene);

  // the tray, leaning toward her
  const tray = new T.Group(); tray.position.set(0, 2.42, 0); tray.rotation.x = -.16; scene.add(tray); box(3.3, 1.98, .07, steel, 0, 0, -.05, tray); for (const [w, h, x, y] of [[3.36, .07, 0, 1], [3.36, .07, 0, -1], [.07, 2.06, 1.66, 0], [.07, 2.06, -1.66, 0]]) box(w, h, .16, steel, x, y, 0, tray); mesh(new T.PlaneGeometry(3.12, 1.8), mat(0xf7ecd6, .95), 0, 0, -.01, tray);
  const SIZE = 2.15, AT = [[-1.06, .46], [0, .5], [1.06, .46], [-.56, -.47], [.56, -.47]]; let cookies = [];
  function fresh() { cookies.forEach(c => tray.remove(c.g)); cookies = Object.keys(SHAPES).map((s, i) => { const c = makeCookie({ s, f: -1, t: [] }, tray); c.g.position.set(AT[i][0], AT[i][1], .03); c.home = c.g.position.clone(); c.pop = 1; c.fly = 0; c.g.traverse(o => o.userData.cookie = c); return c; }); }
  ticks.push((t, dt) => cookies.forEach((c, i) => { c.tick(dt); c.pop = Math.max(0, c.pop - dt * 2.6); c.g.scale.setScalar(SIZE * (1 + Math.sin(c.pop * Math.PI) * .1)); c.g.rotation.z = Math.sin(t * 1.2 + i) * .02 + Math.sin(c.pop * 12) * c.pop * .08; }));

  // steam from the warm cookies
  const steam = Array.from({ length: 10 }, () => { const p = ball(.1, new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 1, depthWrite: false }), 0, -9, .5, scene); p.castShadow = false; p.userData.u = Math.random(); return p; }); let warm = 1; ticks.push((t, dt) => { warm = Math.max(0, warm - dt / 14); steam.forEach(p => { p.userData.u += dt * .5; if (p.userData.u > 1) { p.userData.u = 0; p.position.set(R(-1.4, 1.4), R(2, 3), .4); } p.position.y += dt * .5; p.scale.setScalar(.6 + p.userData.u * 1.8); p.material.opacity = .22 * Math.sin(p.userData.u * Math.PI) * warm; }); });

  // two shelves: frosting in bowls, sprinkles in jars
  for (const y of [.96, .02]) { box(3.6, .09, .7, wood, 0, y, .45, scene); box(3.64, .07, .05, red, 0, y - .01, .82, scene); for (let i = 0; i < 12; i++) ball(.022, gold, -1.6 + i * .291, y, .85, scene); }
  const tools = []; let chosen = null;
  function tool(kind, i, y, build) { const g = new T.Group(); g.position.set((i - 2) * .66, y, .5); scene.add(g); build(g); const halo = mesh(new T.TorusGeometry(.275, .035, 10, 40), new T.MeshBasicMaterial({ color: 0xffd36a, toneMapped: false }), 0, .24, -.08, g); halo.castShadow = false; const hit = new T.Mesh(new T.PlaneGeometry(.66, .86), new T.MeshBasicMaterial({ visible: false })); hit.position.set(0, .28, .25); g.add(hit); const o = { kind, i, g, hit, hop: 0 }; hit.userData.tool = o; tools.push(o); ticks.push((t, dt) => { o.hop = Math.max(0, o.hop - dt * 2.4); const on = chosen === o; halo.visible = on; halo.scale.setScalar(1 + Math.sin(t * 5) * .05); g.position.y = y + Math.sin(o.hop * Math.PI) * .16 + (on ? .03 : 0); g.rotation.z = Math.sin(o.hop * 14) * o.hop * .12; g.scale.setScalar(on ? 1.1 : 1); }); }
  FROST.forEach((c, i) => tool('frost', i, 1.01, g => { mesh(new T.LatheGeometry([[.02, 0], [.12, 0], [.21, .1], [.25, .24], [.225, .24], [.18, .11], [.02, .04]].map(p => new T.Vector2(...p)), 34), white, 0, 0, 0, g); const m = mat(c, .25); mesh(new T.CylinderGeometry(.222, .2, .05, 30), m, 0, .215, 0, g); [[.15, .25], [.11, .31], [.06, .36]].forEach(([r, y]) => ball(r, m, 0, y, 0, g).scale.y = .42); ball(.03, m, .02, .405, 0, g); const s = mesh(new T.CylinderGeometry(.018, .018, .42, 10), wood, .16, .42, -.03, g); s.rotation.z = -.5; }));
  TOPS.forEach((_, i) => tool('top', i, .07, g => { const jar = mesh(new T.CylinderGeometry(.19, .19, .4, 26), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .2, roughness: .05 }), 0, .2, 0, g); jar.castShadow = false; const lid = mesh(new T.CylinderGeometry(.2, .2, .07, 26), red, 0, .43, 0, g); lid.castShadow = false;
    // a jar full of the real thing
    const fill = makeCookie({ s: 'round', f: -1, t: Array.from({ length: 34 }, () => [i, R(-.125, .125), R(-.125, .125), R(0, 6)]) }, g); fill.g.children.slice(0, 2).forEach(o => o.visible = false); fill.g.position.set(0, .19, .06); fill.g.scale.set(1.15, 1.3, 1.6); const back = mesh(new T.CylinderGeometry(.165, .165, .34, 22), mat([0xfff3e0, 0xffe08a, 0xffc4d6, 0x6a3a1e, 0xd8f0dc][i], .9), 0, .19, -.02, g); back.castShadow = false; }));

  const p = new T.Vector3(); let last = null, done = 0;
  // Called when her finger touches the screen and again each time it moves.
  P.paint = (r, start) => {
    if (start) { last = null; const h = r.intersectObjects(tools.map(o => o.hit))[0]; if (h) { chosen = h.object.userData.tool; chosen.hop = 1; onEvent('note', chosen.kind === 'frost' ? 620 + chosen.i * 90 : 1040 + chosen.i * 90); return; } }
    const h = r.intersectObjects(cookies.map(c => c.g), true).find(o => o.object.userData.cookie); if (!h) return; const c = h.object.userData.cookie; c.g.worldToLocal(p.copy(h.point));
    if (chosen.kind === 'frost') { if (last === c) return; last = c; if (c.frost(chosen.i)) { c.pop = 1; onEvent('spread'); changed(); } return; }
    if (last?.c === c && Math.hypot(p.x - last.x, p.y - last.y) < .03) return; last = { c, x: p.x, y: p.y }; let n = 0; for (let i = 0; i < 3; i++) n += c.top(chosen.i, p.x + R(-.035, .035), p.y + R(-.035, .035)) ? 1 : 0; if (n) { onEvent('sprinkle'); if (++done % 14 === 0) onEvent('sprinkles'); changed(); }
  };
  const changed = () => onEvent('decorated', cookies.filter(c => c.data.f >= 0 || c.data.t.length).length);
  // Everything she decorated, for Santa's plate. A new warm tray is ready next time.
  P.take = () => { const all = cookies.map(c => c.data).filter(d => d.f >= 0 || d.t.length); sparkle(0, 2.5, .8); return all; };
  P.enter = () => { if (!cookies.length || P.sent) { fresh(); warm = 1; P.sent = false; } chosen ??= tools[0]; changed(); };
  fresh(); return P;
}
