// Five more games: snowballs, matching pictures, Christmas bells, the snowy slide and dressing up Santa. Nobody can lose.
import * as T from './vendor/three.js';
import { C, R, mat, velvet, mesh, ball, box, canvasTex, fluff, ring, gold, blush, makeElf, snowMat } from './kit.js';
import { place, lamp, snowfall, nightSky } from './games.js';

const pick = a => a[Math.random() * a.length | 0], another = (a, was) => pick(a.filter(v => v !== was));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = T.MathUtils.clamp, ease = u => 1 - (1 - clamp(u, 0, 1)) ** 3, glow = color => new T.MeshBasicMaterial({ color, toneMapped: false });
const LIGHTS = [0xffc861, 0xff4d4d, 0x5fd0ff, 0x7dff9a];

function fir(parent, x, z, h) {
  const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
  for (let k = 0; k < 3; k++) { const r = (1 - k * .25) * h * .32, y = h * (.35 + k * .25); mesh(new T.ConeGeometry(r, h * .45, 12), mat(0x1c4c3a, 1), 0, y, 0, g); mesh(new T.ConeGeometry(r * .5, h * .22, 12), mat(0xf2f7ff, 1), 0, y + h * .125, 0, g); }
  return g;
}
function makePenguin() {
  const g = new T.Group(), dark = mat(0x26303f, .6), white = mat(0xf8fbff, .7), beak = mat(0xf39a2b, .5);
  ball(.34, dark, 0, .46, 0, g).scale.set(1, 1.2, .92); ball(.28, white, 0, .42, .1, g).scale.set(.95, 1.15, .85);
  for (const k of [-1, 1]) ball(.11, beak, k * .15, .06, .12, g).scale.set(1, .45, 1.5);
  const hd = new T.Group(); hd.position.y = 1; g.add(hd); ball(.25, dark, 0, 0, 0, hd); ball(.15, white, -.08, -.02, .12, hd); ball(.15, white, .08, -.02, .12, hd);
  for (const k of [-1, 1]) { ball(.034, mat(0x0e0906, .1), k * .085, .04, .26, hd); ball(.011, glow(0xffffff), k * .085 + .01, .055, .292, hd); ball(.04, blush, k * .16, -.06, .2, hd).scale.z = .5; }
  const b = mesh(new T.ConeGeometry(.055, .14, 14), beak, 0, -.04, .31, hd); b.rotation.x = Math.PI / 2;
  const scarf = mesh(new T.TorusGeometry(.2, .06, 10, 26), velvet(0xc21f35), 0, .8, .02, g); scarf.rotation.x = Math.PI / 2;
  const arms = [-1, 1].map(k => { const a = new T.Group(); a.position.set(k * .3, .7, 0); a.rotation.z = k * .4; g.add(a); ball(.1, dark, 0, -.17, 0, a).scale.set(.55, 1.9, 1.1); return a; });
  return { g, hd, arms };
}
// White puffs of snow.
function puffs(scene, ticks) {
  const N = 120, p = new Float32Array(N * 3).fill(-99), v = Array.from({ length: N }, () => [0, 0, 0]), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const s = new T.Points(g, snowMat(.15, { fog: false })); s.frustumCulled = false; scene.add(s); let at = 0;
  ticks.push((t, dt) => { for (let i = 0; i < N; i++) if (p[i * 3 + 1] > -50) { v[i][1] -= 6 * dt; for (let k = 0; k < 3; k++) p[i * 3 + k] += v[i][k] * dt; if (p[i * 3 + 1] < -.2) p[i * 3 + 1] = -99; } g.attributes.position.needsUpdate = true; });
  return (x, y, z, n = 26, push = 1.7) => { for (let i = 0; i < n; i++) { at = (at + 1) % N; p.set([x, y, z], at * 3); v[at] = [R(-push, push), R(.4, 1.6) * push, R(-.5, 1) * push]; } };
}
// A row of little lamps: one lights up for each step toward the next gold star.
function lamps(scene, ticks, n, x, y, z, gap = .2, r = .07) {
  const all = Array.from({ length: n }, (_, i) => { const m = mesh(new T.SphereGeometry(r, 14, 10), new T.MeshStandardMaterial({ color: 0x5b6f8c, emissive: 0xffb833, emissiveIntensity: 0, roughness: .3 }), x + (i - (n - 1) / 2) * gap, y, z, scene); m.castShadow = false; return m; }); let lit = 0;
  ticks.push((t, dt) => all.forEach((m, i) => { const on = i < lit; m.material.emissiveIntensity += ((on ? 1.5 : 0) - m.material.emissiveIntensity) * Math.min(1, dt * 8); m.scale.setScalar(on ? 1.2 + Math.sin(t * 4 + i) * .12 : 1); }));
  return k => lit = k;
}
function room(scene, paint, floor = 0x8a5430) {
  const w = canvasTex(256, 256, paint); w.wrapS = w.wrapT = T.RepeatWrapping; w.repeat.set(9, 4);
  mesh(new T.PlaneGeometry(22, 9), new T.MeshStandardMaterial({ map: w, roughness: .95 }), 0, 4.5, -2.4, scene); mesh(new T.PlaneGeometry(22, 12), mat(floor, .6), 0, 0, 3, scene).rotation.x = -Math.PI / 2;
}
function garland(scene, ticks, x0, x1, y, z, size = .11) {
  const n = Math.round((x1 - x0) * 14), pts = Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return new T.Vector3(x0 + u * (x1 - x0), y - Math.abs(Math.sin(u * (x1 - x0) * .9)) * .22, z + R(-.04, .04)); }); fluff(pts, size, mat(0x1d5a3a, 1), scene).castShadow = false;
  for (let i = 4; i < n; i += 8) { const b = new T.Mesh(new T.SphereGeometry(.055, 10, 8), glow(LIGHTS[(i / 8 | 0) % 4])); b.position.copy(pts[i]); b.position.z += size + .03; scene.add(b); ticks.push(t => b.scale.setScalar(1 + Math.sin(t * 3 + i) * .25)); }
}

/* ---------- snowball fight ---------- */
export function createSnow({ environment, onEvent }) {
  const P = place(0x16305a, environment), { scene, ticks, sparkle } = P; P.still = true; nightSky(scene); snowfall(scene, ticks, 220); const puff = puffs(scene, ticks), snow = mat(0xf2f7ff, 1), ice = mat(0xd5e6fb, .7);
  scene.add(new T.HemisphereLight(0xbcd4ff, 0x4a5a80, 1)); lamp(scene, 0xffe6c0, 115, 2, 7.5, 7); mesh(new T.PlaneGeometry(34, 22), snow, 0, 0, 0, scene).rotation.x = -Math.PI / 2;
  for (const [x, z, h] of [[-5.6, -3, 2.8], [-4.2, -4, 2.2], [-3.1, -3.4, 3], [3.1, -3.4, 2.7], [4.3, -4, 3.2], [5.8, -3, 2.4], [-2, -5, 2], [1.9, -5, 2.2]]) fir(scene, x, z, h);
  // two forts made of snow blocks
  function fort(w, rows, z) {
    const cols = Math.round(w / .62), spots = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols + r % 2; c++) spots.push([(c - (cols - 1 + r % 2) / 2) * .62, .15 + r * .32]);
    for (const [m, odd] of [[snow, 0], [ice, 1]]) { const list = spots.filter((_, i) => i % 2 === odd), im = new T.InstancedMesh(new T.BoxGeometry(.6, .3, .5), m, list.length), o = new T.Object3D(); list.forEach(([x, y], i) => { o.position.set(x, y, z + R(-.03, .03)); o.rotation.y = R(-.05, .05); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = im.receiveShadow = true; scene.add(im); }
    fluff(Array.from({ length: w * 26 | 0 }, () => new T.Vector3(R(-w / 2, w / 2), rows * .32 + R(-.02, .04), z + R(-.2, .2))), .1, snow, scene);
  }
  fort(5, 6, -1.6); fort(4.4, 3, .5);
  for (const x of [-1.9, 1.3]) { mesh(new T.CylinderGeometry(.035, .035, 1.3, 8), mat(0x7a4326, .8), x, 2.5, -1.6, scene); const f = mesh(new T.PlaneGeometry(.6, .36, 8, 1), new T.MeshStandardMaterial({ color: x < 0 ? 0xc21f35 : 0x2f8a4e, side: T.DoubleSide, roughness: .8 }), x + .32, 2.95, -1.6, scene); ticks.push(t => f.rotation.y = Math.sin(t * 2 + x) * .35); }
  const setLamps = lamps(scene, ticks, 8, 0, .5, .8, .3, .075);

  const SPOTS = [[-1.1, 0, -.85, .22], [0, 0, -.85, .22], [1.1, 0, -.85, .22], [-.62, -2.1, .15, 1.25], [.62, -2.1, .15, 1.25]];
  const gang = [...[0, 1, 3, 4].map(i => makeElf(i)), makePenguin()].map((c, i) => { c.g.scale.setScalar(i === 4 ? 1.05 : .82); c.g.position.y = -9; scene.add(c.g); return { ...c, i, u: 0, wait: i * .5, spot: null, up: false, hit: 0, wind: 0, mid: new T.Vector3() }; });
  let hits = 0, sneaky = R(7, 10); const balls = [];
  const toss = (a, b, dur, arc, r, done) => { const o = ball(r, snow, a.x, a.y, a.z, scene); balls.push({ o, a, b, dur, arc, u: 0, done }); };
  ticks.push((t, dt) => {
    for (const c of gang) {
      c.hit = Math.max(0, c.hit - dt); c.wind = Math.max(0, c.wind - dt); c.wait -= dt;
      if (!c.spot) { if (c.wait < 0) { const free = SPOTS.filter(s => !gang.some(o => o.spot === s)); if (free.length) { c.spot = pick(free); c.up = true; c.wait = R(2.3, 3.6); } } continue; }
      if (c.up && c.wait < 0 && !c.aimed) c.up = false;
      c.u = clamp(c.u + (c.up ? dt * 4 : -dt * 3.2), 0, 1); const [x, z, low, high] = c.spot, e = ease(c.u);
      c.g.position.set(x + (c.hit ? Math.sin(t * 40) * .05 : 0), low + (high - low) * e + (c.u === 1 ? Math.abs(Math.sin(t * 5 + c.i)) * .07 : 0), z); c.g.rotation.y = c.hit ? c.hit * 9 : Math.sin(t * 1.5 + c.i) * .25; c.hd.rotation.z = Math.sin(t * 3 + c.i) * .1;
      c.arms.forEach((a, k) => { const s = k ? 1 : -1; a.rotation.z = s * (c.wind && k ? 2.9 : c.hit ? 2.4 : .9 + Math.abs(Math.sin(t * 5 + c.i)) * 1.2); }); c.mid.set(x, c.g.position.y + (c.i === 4 ? .9 : .95), z);
      if (!c.up && c.u === 0) { c.spot = null; c.g.position.y = -9; c.wait = R(.3, 1.5); }
    }
    for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; b.u = Math.min(1, b.u + dt / b.dur); b.o.position.lerpVectors(b.a, b.b, b.u); b.o.position.y += Math.sin(b.u * Math.PI) * b.arc; if (b.u === 1) { scene.remove(b.o); b.o.geometry.dispose(); balls.splice(i, 1); b.done(); } }
    // Now and then somebody throws one back, and it splats on the screen.
    if ((sneaky -= dt) < 0) { const c = gang.find(c => c.u === 1 && c.up && !c.hit && !c.aimed); if (c) { sneaky = R(8, 13); c.wind = .5; c.wait = 1.4; toss(c.mid.clone(), new T.Vector3(R(-.1, .1), 2.2, 8), .85, .5, .1, () => { mess.position.set(R(-.12, .12), 2.2 + R(-.15, .2), 7.6); mess.material.rotation = R(0, 6); wet = 2.6; onEvent('splat'); }); } }
    wet = Math.max(0, wet - dt); mess.visible = wet > 0; mess.material.opacity = Math.min(1, wet); if (wet < 2) mess.position.y -= dt * .06;
  });
  let wet = 0; const mess = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, fog: false, map: canvasTex(256, 256, g => { g.fillStyle = '#fff'; g.shadowColor = '#bcd6f5'; g.shadowBlur = 10; g.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2, r = i % 2 ? 62 : R(84, 112); g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); for (let i = 0; i < 12; i++) { const a = R(0, 7), r = R(92, 118); g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, R(3, 9), 0, 7); g.fill(); } }) })); mess.scale.setScalar(.62); mess.renderOrder = 9; mess.visible = false; scene.add(mess);
  // A tap throws at whoever is closest to her finger, so near misses still count.
  P.anywhere = ray => {
    if (balls.length > 4) return; onEvent('swish');
    const c = gang.filter(c => c.up && c.u > .4 && !c.hit && !c.aimed).map(c => [ray.distanceToPoint(c.mid), c]).sort((a, b) => a[0] - b[0])[0], from = new T.Vector3(R(-.3, .3), .2, 6.4);
    if (c && c[0] < .62) { const o = c[1]; o.aimed = true; toss(from, o.mid.clone().setZ(o.mid.z + .25), .34, .5, .12, () => { o.aimed = false; o.hit = .8; o.wait = .75; puff(o.mid.x, o.mid.y, o.mid.z + .35); setLamps(++hits % 8 || 8); onEvent('snowhit'); if (hits % 8 === 0) { sparkle(0, 2.4, 1); setTimeout(() => { onEvent('star'); setLamps(0); }, 900); } }); return; }
    const to = ray.at((-1.3 - ray.origin.z) / ray.direction.z, new T.Vector3()); to.y = Math.max(.1, to.y); toss(from, to, .45, .5, .12, () => puff(to.x, to.y, to.z + .1, 16, 1.1));
  };
  return P;
}

/* ---------- matching pictures ---------- */
const FACES = ['🦌', '🎄', '⛄', '🍪', '🎁', '🧸', '🔔', '🚂', '🧦', '🎅', '🤶', '🐧', '🍭', '🕯️', '⭐', '🦉', '🐻‍❄️', '🧤'];
export function createMatch({ environment, onEvent }) {
  const P = place(0x2a1a12, environment), { scene, ticks, sparkle } = P; P.still = true; scene.add(new T.HemisphereLight(0xffe8c8, 0x3a1c10, 1.2)); lamp(scene, 0xffe2b8, 105, 1, 6.5, 7.4);
  room(scene, (g, w, h) => { g.fillStyle = '#24506b'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b5c7a'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 32, h); });
  box(3.4, 3.62, .12, mat(0x6d3b1e, .7), 0, 1.75, -.22, scene); box(3.16, 3.38, .04, mat(0x1d5a3a, .95), 0, 1.75, -.14, scene); garland(scene, ticks, -1.72, 1.72, 3.66, -.1, .09); for (const x of [-1.45, 1.45]) box(.14, 1, .14, mat(0x4a2716, .8), x, .2, -.3, scene);
  const el = makeElf(1); el.g.position.set(.75, 3.5, -.32); el.g.scale.setScalar(.72); scene.add(el.g); let glad = 0; ticks.push((t, dt) => { glad = Math.max(0, glad - dt); el.g.position.y = 3.5 + (glad ? Math.abs(Math.sin(t * 9)) * .2 : 0); el.hd.rotation.y = Math.sin(t * .9) * .3; el.arms.forEach((a, k) => a.rotation.z = (k ? 1 : -1) * (glad ? 2.6 + Math.sin(t * 13) * .25 : .8)); });
  for (const [x, z, h, c] of [[-3, -.9, .8, 0xc21f35], [-2.5, -.2, .5, 0xe3b04b], [2.7, -.8, .9, 0x2f8a4e], [3.3, -.2, .55, 0x7a3f98]]) { box(h, h, h, mat(c, .4), x, h / 2, z, scene); box(h * .16, h + .01, h + .01, mat(0xfff3d6, .5), x, h / 2, z, scene); box(h + .01, h + .01, h * .16, mat(0xfff3d6, .5), x, h / 2, z, scene); }

  const W = .94, H = .76, edge = mat(0xfff7e8, .6), wraps = [['#c21f35', '#ffd36a'], ['#7a3f98', '#ffe3f0'], ['#2c5f94', '#ffd36a']]; let style = wraps[0];
  const back = canvasTex(256, 208, (g, w, h) => { g.fillStyle = style[0]; g.fillRect(0, 0, w, h); g.fillStyle = style[1]; g.globalAlpha = .35; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc((i % 6) * 48 + (i / 6 & 1) * 24, (i / 6 | 0) * 60 + 14, 7, 0, 7); g.fill(); } g.globalAlpha = 1; g.fillRect(112, 0, 32, h); g.fillRect(0, 90, w, 30); g.lineWidth = 12; g.strokeStyle = style[1]; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(128 + k * 30, 80, 28, 17, k * .5, 0, 7); g.stroke(); } }), backM = new T.MeshStandardMaterial({ map: back, roughness: .6 });
  const geo = new T.BoxGeometry(W, H, .05), cards = Array.from({ length: 12 }, () => {
    const c = { k: 0, u: 0, open: false, done: false, bump: 0, live: false, home: new T.Vector3() }; c.tex = canvasTex(256, 208, (g, w, h) => { g.fillStyle = c.done ? '#ffe9a8' : '#fff7e8'; g.fillRect(0, 0, w, h); if (c.k) { g.font = '138px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a1712'; g.fillText(c.k, w / 2, h / 2 + 10); } });
    c.m = mesh(geo, [edge, edge, edge, edge, new T.MeshBasicMaterial({ map: c.tex, toneMapped: false }), backM], 0, 0, 0, scene); P.tap(c.m, 'card', () => { flip(c); return false; }); return c;
  });
  let round = 0, first = null, pair = null, hold = 0, next = 0, peek = 0;
  function deal() {
    const [cols, rows, size] = [[3, 2, 1.02], [2, 4, 1.02], [3, 4, 1]][Math.min(round, 2)], n = cols * rows, faces = shuffle(FACES).slice(0, n / 2), hand = shuffle([...faces, ...faces]); style = wraps[round % 3]; back.redraw(); round++; first = pair = null; peek = 1.9; onEvent('flip');
    cards.forEach((c, i) => { c.live = i < n; c.m.visible = c.live; c.m.position.y = -50; c.done = false; c.open = true; c.u = 0; if (!c.live) return; c.k = hand[i]; c.tex.redraw(); c.size = size; c.home.set((i % cols - (cols - 1) / 2) * 1.04 * size, 1.75 + ((rows - 1) / 2 - (i / cols | 0)) * .84 * size, 0); });
  }
  function flip(c) {
    if (c.open || c.done || pair || peek > 0 || next > 0) return; c.open = true; onEvent('flip'); if (!first) { first = c; return; }
    pair = [first, c]; first = null; hold = .75;
  }
  ticks.push((t, dt) => {
    if (peek > 0 && (peek -= dt) <= 0) { cards.forEach(c => c.open = false); onEvent('flip'); }
    if (pair && (hold -= dt) <= 0) { const [a, b] = pair; pair = null; if (a.k === b.k) { for (const c of [a, b]) { c.done = true; c.bump = 1; c.tex.redraw(); sparkle(c.home.x, c.home.y, .4); } glad = 1.5; if (cards.every(c => !c.live || c.done)) { next = 3.6; glad = 3; setTimeout(() => onEvent('star'), 800); onEvent('chime'); } else onEvent('matched'); } else a.open = b.open = false; }
    if (next > 0 && (next -= dt) <= 0) deal();
    cards.forEach((c, i) => { if (!c.live) return; c.u += ((c.open || c.done ? 1 : 0) - c.u) * Math.min(1, dt * 9); c.bump = Math.max(0, c.bump - dt * 1.6); c.m.rotation.y = (1 - c.u) * Math.PI; c.m.position.copy(c.home); c.m.position.z = Math.sin(c.u * Math.PI) * .45 + Math.sin(c.bump * Math.PI) * .4; c.m.scale.setScalar(c.size * (1 + Math.sin(c.bump * Math.PI) * .12)); c.m.rotation.z = c.done ? Math.sin(t * 2 + i) * .03 : 0; });
  }); deal();
  return P;
}

/* ---------- play the bells ---------- */
// Old carols that belong to everyone. Numbers point into that song's own eight notes.
const major = (root, steps) => steps.map(s => root * 2 ** (s / 12)), DO = major(523.25, [0, 2, 4, 5, 7, 9, 11, 12]), SOL = major(587.33, [0, 2, 4, 5, 7, 9, 10, 12]);
const SONGS = [
  ['Jingle Bells', DO, '2222222401233333222211214'],
  ['We Wish You a Merry Christmas', SOL, '033432111445432005565431001423'],
  ['Joy to the World', DO, '76543210455667'],
  ['Deck the Halls', major(493.88, [0, 1, 3, 5, 6, 8, 10, 12]), '54321231234232101'],
  ['O Christmas Tree', SOL, '033345555456243'],
  ['Twinkle, Twinkle, Little Star', DO, '00445543322110'],
];
export function createBells({ environment, onEvent }) {
  const P = place(0x1d1430, environment), { scene, ticks, sparkle } = P; P.still = true; scene.add(new T.HemisphereLight(0xffe6d0, 0x3a2a50, 1.1)); lamp(scene, 0xffe2b8, 110, -1.5, 7, 7);
  room(scene, (g, w, h) => { g.fillStyle = '#4a2f63'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,220,150,.45)'; for (const [x, y] of [[50, 60], [178, 190]]) { g.font = '44px serif'; g.fillText('♪', x, y); } }, 0x7a4a2a);
  const wood = mat(0x7a4326, .6), post = mat(0x4a2716, .8); for (const y of [3.72, 2.42]) { const b = mesh(new T.CylinderGeometry(.07, .07, 3.7, 16), wood, 0, y, 0, scene); b.rotation.z = Math.PI / 2; for (const x of [-1.85, 1.85]) ball(.11, gold, x, y, 0, scene); } for (const x of [-1.72, 1.72]) box(.14, 3.8, .14, post, x, 1.9, -.1, scene); garland(scene, ticks, -1.75, 1.75, 3.86, .05, .08);
  let song = null, at = 0, rest = 0, hop = 0; const sign = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#fff7e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9a441'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); if (!song) return; g.fillStyle = '#a5121f'; let s = 46; do g.font = `800 ${s--}px Grandstander, sans-serif`; while (g.measureText(song[0]).width > w - 50); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(song[0], w / 2, h / 2 + 4); });
  const board = mesh(new T.PlaneGeometry(2.1, .52), new T.MeshStandardMaterial({ map: sign, roughness: .7 }), .42, 4.4, .1, scene); board.castShadow = false;
  const HUES = [0xd8283a, 0xee7d24, 0xf2c230, 0x58b04a, 0x27a3a3, 0x3d78d6, 0x8552c4, 0xe06aa6], shape = new T.LatheGeometry([[.02, 0], [.12, -.02], [.18, -.12], [.21, -.34], [.31, -.5], [.29, -.52], [.03, -.44]].map(p => new T.Vector2(...p)), 32);
  const bells = HUES.map((h, i) => {
    const g = new T.Group(), top = i > 3; g.position.set((i % 4 - 1.5) * .84, top ? 3.64 : 2.34, .02); scene.add(g); mesh(new T.CylinderGeometry(.02, .02, .22, 8), post, 0, -.1, 0, g); const m = new T.MeshPhysicalMaterial({ color: h, metalness: .35, roughness: .22, clearcoat: 1, emissive: h, emissiveIntensity: 0, side: T.DoubleSide }); mesh(shape, m, 0, -.18, 0, g); ball(.075, gold, 0, -.69, 0, g); ball(.035, gold, 0, -.17, 0, g);
    const hit = new T.Mesh(new T.PlaneGeometry(.84, 1.15), new T.MeshBasicMaterial({ visible: false })); hit.position.set(0, -.42, .35); g.add(hit); const b = { g, m, swing: 0, i }; P.tap(g, 'bell', () => { strike(b); return false; }); return b;
  });
  const arrow = mesh(new T.ConeGeometry(.12, .2, 4), glow(0xffe08a), 0, 0, .3, scene); arrow.castShadow = false;
  const choir = [0, 3, 2].map((e, i) => { const c = makeElf(e); c.g.position.set((i - 1) * 1.05, 0, -.5); c.g.scale.setScalar(.68); scene.add(c.g); ticks.push(t => { c.g.position.y = hop > 0 ? Math.abs(Math.sin(t * 8 + i)) * .22 : 0; c.hd.rotation.z = Math.sin(t * 2 + i) * .14; c.arms.forEach((a, k) => a.rotation.z = (k ? 1 : -1) * (hop > 0 ? 2.5 + Math.sin(t * 12 + i) * .2 : .9)); }); return c; });
  const setLamps = lamps(scene, ticks, 10, 0, 1.24, .1, .3, .055); box(3.3, .07, .12, wood, 0, 1.15, .02, scene);
  function begin() { song = another(SONGS, song); at = 0; setLamps(0); sign.redraw(); }
  function strike(b) {
    b.swing = 1; onEvent('note', song[1][b.i]); if (rest > 0 || b.i !== +song[2][at]) return; at++; hop = .5; sparkle(b.g.position.x, b.g.position.y - .5, .5); setLamps(Math.floor(at / song[2].length * 10));
    if (at === song[2].length) { rest = 4.2; hop = 3.5; bells.forEach((o, i) => setTimeout(() => o.swing = 1, i * 90)); setTimeout(() => onEvent('song'), 500); setTimeout(() => onEvent('star'), 900); }
  }
  ticks.push((t, dt) => { hop = Math.max(0, hop - dt); if (rest > 0 && (rest -= dt) <= 0) begin(); const goal = rest > 0 ? -1 : +song[2][at]; bells.forEach((b, i) => { b.swing = Math.max(0, b.swing - dt * .9); b.g.rotation.z = Math.sin(t * 11) * b.swing * .4; const on = i === goal; b.m.emissiveIntensity = on ? .55 + Math.sin(t * 6) * .3 : .04; b.g.scale.setScalar(on ? 1.06 + Math.sin(t * 6) * .05 : 1); if (on) arrow.position.set(b.g.position.x, b.g.position.y - .86 - Math.abs(Math.sin(t * 5)) * .08, .3); }); arrow.visible = goal >= 0; arrow.rotation.y = t * 2; });
  document.fonts?.ready.then(() => sign.redraw()); begin(); return P;
}

/* ---------- the snowy slide ---------- */
export function createSlide({ environment, onEvent }) {
  const P = place(0x27487c, environment, [10, 30]), { scene, ticks, sparkle } = P; P.still = true; const sky = nightSky(scene, -27); sky.scale.setScalar(2.7); sky.position.y = 15; snowfall(scene, ticks, 240); const puff = puffs(scene, ticks);
  scene.add(new T.HemisphereLight(0xcfe0ff, 0x5a6a94, 1.15)); lamp(scene, 0xffe6c0, 125, 2, 8, 7);
  const tex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f1f6ff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(150,185,230,${R(.12, .35)})`; g.beginPath(); g.ellipse(R(10, w - 10), R(24, h - 24), R(2, 5), R(8, 22), 0, 0, 7); g.fill(); } }); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(16, 16);
  mesh(new T.PlaneGeometry(48, 48), new T.MeshStandardMaterial({ map: tex, roughness: 1 }), 0, 0, -14, scene).rotation.x = -Math.PI / 2;
  const trees = Array.from({ length: 22 }, (_, i) => { const s = i % 2 ? 1 : -1, g = fir(scene, s * R(2.3, 5.5), -28 + i * 1.75, R(1.6, 3)); return g; }), V = 6.2; let speed = 1;
  // the sled and whoever is riding it
  const sled = new T.Group(); sled.position.set(0, 0, -1.2); scene.add(sled); const red = new T.MeshPhysicalMaterial({ color: 0xc21f35, roughness: .3, clearcoat: 1 }); box(.62, .07, 1.05, red, 0, .2, 0, sled); box(.5, .03, .9, mat(0xffd36a, .5), 0, .245, 0, sled); for (const k of [-1, 1]) { const c = new T.CatmullRomCurve3([[k * .25, .04, .55], [k * .25, .03, -.4], [k * .25, .12, -.68], [k * .25, .32, -.66]].map(p => new T.Vector3(...p))); mesh(new T.TubeGeometry(c, 20, .03, 8), gold, 0, 0, 0, sled); }
  const riders = [makePenguin(), makeElf(0), makeElf(3), makeElf(4)].map((r, i) => { r.g.position.set(0, i ? .12 : .22, .1); r.g.scale.setScalar(i ? .72 : .85); r.g.rotation.y = Math.PI; sled.add(r.g); return r; }); let who = null; const swap = () => { who = another(riders, who); riders.forEach(r => r.g.visible = r === who); }; swap();
  // things on the hill
  const stripes = canvasTex(128, 16, c => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff8f0' : '#cf1f30'; c.fillRect(i * 16, 0, 16, 16); } }), cane = new T.TubeGeometry(new T.CatmullRomCurve3([[0, -.3], [0, 0], [0, .16], [.06, .28], [.17, .3], [.25, .22], [.26, .12]].map(p => new T.Vector3(p[0] - .08, p[1], 0))), 30, .055, 10), starS = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .13 : .28; starS[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const starG = new T.ExtrudeGeometry(starS, { depth: .07, bevelSize: .015, bevelThickness: .015 });
  const N = 12, GAP = 2.6; let k = 0, score = 0, jump = 0, vy = 0, spin = 0, goal = 0, x = 0;
  const path = i => Math.sin(i * .55) * .85 + Math.sin(i * .23) * .25;
  const items = Array.from({ length: N }, (_, i) => {
    const g = new T.Group(); scene.add(g); const kinds = { treat: [], pile: null, ramp: null }, sub = f => { const s = new T.Group(); f(s); g.add(s); return s; };
    kinds.treat = [sub(s => mesh(cane, new T.MeshStandardMaterial({ map: stripes, roughness: .3 }), 0, .62, 0, s)), sub(s => mesh(starG, mat(0xffd050, .25, { emissive: 0xa86a00, emissiveIntensity: .7 }), 0, .62, 0, s)), sub(s => { box(.36, .34, .36, mat(pick([0x2f8a4e, 0x7a3f98, 0x2c6fb4]), .4), 0, .58, 0, s); box(.08, .35, .37, mat(0xffd36a, .4), 0, .58, 0, s); box(.37, .35, .08, mat(0xffd36a, .4), 0, .58, 0, s); })];
    kinds.pile = sub(s => { ball(.42, mat(0xffffff, 1), 0, .08, 0, s).scale.y = .8; ball(.28, mat(0xffffff, 1), .3, .06, .1, s); ball(.24, mat(0xffffff, 1), -.3, .05, .08, s); for (const q of [-1, 1]) ball(.03, mat(0x15100e, .5), q * .1, .28, .34, s); const n = mesh(new T.ConeGeometry(.04, .2, 10), mat(0xf07a1e, .6), 0, .19, .48, s); n.rotation.x = Math.PI / 2; });
    kinds.ramp = sub(s => { const w = new T.Shape(); w.moveTo(-.6, 0); w.lineTo(.6, 0); w.lineTo(.6, .42); const m = mesh(new T.ExtrudeGeometry(w, { depth: 1.1, bevelEnabled: false }), mat(0x8fc4f2, .25), 0, 0, 0, s); m.rotation.y = Math.PI / 2; m.position.x = -.55; for (const q of [.1, .42]) { const a = box(.5, .03, .1, glow(0xffc861), 0, .24 + (q - .25) * .35, .15 - q, s); a.rotation.x = .34; } });
    const o = { g, kinds, what: 'treat', gone: 0 }; fill(o, -6 - i * GAP); return o;
  });
  function fill(o, z) { const r = Math.random(); o.what = k < 3 || r < .7 ? 'treat' : r < .85 ? 'pile' : 'ramp'; o.gone = 0; o.g.scale.setScalar(1); o.g.position.set(o.what === 'pile' ? -path(k) : path(k), 0, z); k++; const t = pick(o.kinds.treat); for (const s of [...o.kinds.treat, o.kinds.pile, o.kinds.ramp]) s.visible = o.what === 'treat' ? s === t : s === o.kinds[o.what]; }
  const setLamps = lamps(scene, ticks, 10, .35, 4.05, 0, .25, .08); P.steer = to => goal = clamp(to, -1.25, 1.25); // her finger, or the mouse, steers
  ticks.push((t, dt) => {
    speed += (1 - speed) * Math.min(1, dt * 1.5); const go = V * speed * dt; tex.offset.y += go / 3; for (const f of trees) { f.position.z += go; if (f.position.z > 8.5) f.position.z -= 38.5; }
    const was = x; x += (goal - x) * Math.min(1, dt * 6); const lean = clamp((x - was) / Math.max(dt, .001) * .12, -.4, .4); if (jump || vy) { vy -= 9 * dt; jump = Math.max(0, jump + vy * dt); if (!jump) { vy = 0; puff(x, .1, -.9, 20, 1.2); } } spin = Math.max(0, spin - dt * 1.4);
    sled.position.set(x, jump + Math.abs(Math.sin(t * 13)) * .025, -1.2); sled.rotation.set(vy * .07, -lean * .9 + ease(1 - spin) * Math.PI * 2 * (spin ? 1 : 0), -lean * .6); who.arms.forEach((a, q) => a.rotation.z = (q ? 1 : -1) * (jump || spin ? 2.6 : 1.1 + Math.sin(t * 6 + q) * .15)); who.hd.rotation.z = lean * .5; if (!jump && Math.random() < dt * 14) puff(x + pick([-.25, .25]), .06, -.6, 2, .6);
    for (const o of items) {
      const p = o.g.position; p.z += go; if (o.what === 'treat') { o.g.rotation.y = t * 2; if (o.gone) { o.gone += dt * 3; p.y += dt * 3.5; o.g.scale.setScalar(Math.max(.01, 1 - o.gone)); } else p.y = Math.sin(t * 4 + p.z) * .05; } else o.g.rotation.y = 0;
      if (!o.gone && p.z > -1.65 && p.z < -.6 && Math.abs(p.x - x) < (o.what === 'treat' ? .62 : .55)) {
        if (o.what === 'treat') { if (jump > .9) continue; o.gone = .01; score++; sparkle(p.x, .8, -1.2); setLamps(score % 10 || 10); onEvent('plink', score); if (score % 10 === 0) setTimeout(() => { onEvent('star'); setLamps(0); swap(); }, 500); else if (score % 4 === 1) onEvent('candy'); }
        else if (o.what === 'pile') { if (jump > .25) continue; o.gone = 1; o.g.scale.setScalar(.01); puff(p.x, .3, -1.1, 40, 2); spin = 1; speed = .35; onEvent('poof'); }
        else if (!jump) { o.gone = 1; vy = 4.4; jump = .01; onEvent('whee'); }
      }
      if (p.z > 7.5) fill(o, p.z - N * GAP);
    }
  });
  return P;
}

/* ---------- dress up Santa ---------- */
const COATS = [['#b3141f'], ['#1f7a48'], ['#2563a8'], ['#7a3f98'], ['#e66a9c'], ['#d89a1e'],
  ['#b3141f', (g, i) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(i % 8 * 64 + (i / 8 & 1) * 32, (i / 8 | 0) * 42 + 20, 11, 0, 7); g.fill(); }],
  ['#1f7a48', (g, i) => { if (i < 16) { g.fillStyle = i % 2 ? '#fff3d6' : '#c21f35'; g.fillRect(i * 32, 0, 14, 256); } }],
  ['#24407a', (g, i) => { g.fillStyle = '#ffd36a'; g.font = '40px sans-serif'; g.fillText('★', i % 8 * 64 + (i / 8 & 1) * 32, (i / 8 | 0) * 44 + 34); }],
  ['#f4d9e4', (g, i) => { g.fillStyle = '#e0364a'; g.font = '40px sans-serif'; g.fillText('♥', i % 8 * 64 + (i / 8 & 1) * 32, (i / 8 | 0) * 44 + 34); }],
  ['#ffffff', (g, i) => { if (i < 7) { g.fillStyle = ['#e0364a', '#ee7d24', '#f2c230', '#58b04a', '#27a3a3', '#3d78d6', '#8552c4'][i]; g.fillRect(0, i * 37, 512, 38); } }]];
const BEARDS = [0xfffaf0, 0xff9ccb, 0x7cc4ff, 0x8be08b, 0xc79bff, 0xffc25a, 'rainbow'], RAIN = [0xff6b78, 0xffa64d, 0xffe066, 0x7fdc8a, 0x70b8ff, 0xb78bff];
export function createDress({ environment, onEvent }) {
  const P = place(0x10252e, environment), { scene, ticks, tap, sparkle } = P; P.still = true; scene.add(new T.HemisphereLight(0xfff0dc, 0x1c3038, 1.1)); lamp(scene, 0xffe8c8, 120, 1.5, 7, 7.4);
  // a little stage
  const curtain = velvet(0x1d6472); for (let i = 0; i < 34; i++) mesh(new T.CylinderGeometry(.2, .24, 6.6, 12), curtain, -5.6 + i * .34, 3.3, -2 + (i % 2) * .12, scene); mesh(new T.PlaneGeometry(22, 12), mat(0x8a5430, .5), 0, 0, 3, scene).rotation.x = -Math.PI / 2; mesh(new T.CylinderGeometry(1.5, 1.62, .3, 48), mat(0xfff3d6, .5), 0, .15, -.3, scene); mesh(new T.TorusGeometry(1.56, .05, 10, 60), gold, 0, .3, -.3, scene).rotation.x = Math.PI / 2;
  for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20, b = new T.Mesh(new T.SphereGeometry(.085, 12, 10), glow(0xffe2a0)); b.position.set(Math.cos(a) * 1.72, 2.1 + Math.sin(a) * 2.35, -1.5); scene.add(b); ticks.push(t => b.material.color.setHex((i + (t * 3 | 0)) % 3 ? 0xffe2a0 : 0xff9c3c)); }

  // Santa
  const S = new T.Group(); S.position.set(0, .3, -.3); S.scale.setScalar(1.08); scene.add(S); const fur = mat(C.fur, 1, { emissive: 0x3a332c }), skin = mat(C.skin, .6), black = mat(0x15100e, .35), glove = velvet(0x1c4a34), options = {}, now = {};
  let coat = COATS[0]; const cloth = canvasTex(512, 256, (g, w, h) => { g.fillStyle = coat[0]; g.fillRect(0, 0, w, h); if (coat[1]) for (let i = 0; i < 48; i++) coat[1](g, i); }), coatM = new T.MeshPhysicalMaterial({ map: cloth, roughness: .85, sheen: .6, sheenRoughness: .5, sheenColor: new T.Color(0xffd9d0) });
  for (const k of [-1, 1]) { mesh(new T.CapsuleGeometry(.2, .2, 8, 18), coatM, k * .3, .42, 0, S); ball(.24, black, k * .32, .17, .12, S).scale.set(.95, .75, 1.35); fluff(ring(.2, .2, .34, 22, .015).map(p => p.setX(p.x + k * .3)), .065, fur, S); }
  ball(.82, coatM, 0, 1.12, 0, S).scale.set(1, 1, .86); ball(.6, coatM, 0, 1.6, 0, S).scale.set(1, .85, .85); const belt = mesh(new T.TorusGeometry(.8, .075, 12, 48), black, 0, 1.02, 0, S); belt.rotation.x = Math.PI / 2; belt.scale.set(1.02, .89, 1.5); for (const [w, h, x, y] of [[.32, .06, 0, .11], [.32, .06, 0, -.11], [.06, .28, .13, 0], [.06, .28, -.13, 0]]) box(w, h, .06, gold, x, 1.02 + y, .77, S); fluff(Array.from({ length: 34 }, (_, i) => { const y = 1.16 + i / 34 * .55; return new T.Vector3(R(-.05, .05), y, Math.sqrt(Math.max(.1, .68 - (y - 1.12) ** 2)) * .86 + .03); }), .06, fur, S);
  const arms = [-1, 1].map(k => { const a = new T.Group(); a.position.set(k * .56, 1.78, .02); S.add(a); mesh(new T.CapsuleGeometry(.165, .5, 8, 18), coatM, 0, -.32, 0, a); fluff(ring(.16, .16, -.62, 20, .015), .065, fur, a); ball(.17, glove, 0, -.78, 0, a); ball(.07, glove, -k * .14, -.72, .05, a); return a; });
  const hd = new T.Group(); hd.position.set(0, 2.3, .04); S.add(hd); ball(.42, skin, 0, 0, 0, hd); ball(.1, mat(0xe99a80, .5), 0, -.03, .43, hd); for (const k of [-1, 1]) { ball(.085, skin, k * .42, -.02, 0, hd); ball(.062, mat(0xffffff, .3), k * .15, .09, .37, hd); ball(.036, mat(0x2a5f9e, .2), k * .15, .09, .41, hd); ball(.018, mat(0x0c0604, .1), k * .15, .09, .436, hd); ball(.085, blush, k * .25, -.08, .33, hd).scale.z = .5; fluff([-.07, -.02, .03, .08].map(q => new T.Vector3(k * (.15 + q), .2 + Math.abs(q) * -.2, .38)), .04, fur, hd); }
  const smile = mesh(new T.TorusGeometry(.085, .02, 8, 20, Math.PI), mat(0x8c2622, .6), 0, -.19, .455, hd); smile.rotation.z = Math.PI;
  const bp = []; for (let i = 0; i < 260; i++) { const a = R(-1.75, 1.75), v = Math.random(), front = Math.cos(a) > .7 && v < .2; if (front) continue; bp.push(new T.Vector3(Math.sin(a) * .42 * (1 - v * .5), -.1 - v * .56, Math.cos(a) * .38 * (1 - v * .15) + .04)); } for (let i = 0; i < 18; i++) { const q = i / 17 * 2 - 1; bp.push(new T.Vector3(q * .24, -.1 - q * q * .05, .43 - q * q * .08)); } const beard = fluff(bp, .075, mat(0xffffff, 1, { emissive: 0x2a2420 }), hd), hair = fluff(ring(.4, .36, .02, 44, .05).filter(p => p.z < .12), .085, mat(0xffffff, 1, { emissive: 0x2a2420 }), hd), tint = new T.Color();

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

  let spin = 0, glad = 0, changes = 0;
  const show = (key, i) => { now[key] = i; if (key === 'coat') { coat = COATS[i]; cloth.redraw(); } else if (key === 'beard') { for (const im of [beard, hair]) { for (let n = 0; n < im.count; n++) { const c = BEARDS[i]; im.setColorAt(n, tint.set(c === 'rainbow' ? RAIN[n % 6] : c)); } im.instanceColor.needsUpdate = true; } } else options[key].forEach((g, n) => g.visible = n === i); };
  const size = key => key === 'coat' ? COATS.length : key === 'beard' ? BEARDS.length : options[key].length, change = key => show(key, another(Array.from({ length: size(key) }, (_, i) => i), now[key]));
  for (const [key, i] of [['hat', 0], ['eyes', 1], ['neck', 0], ['coat', 0], ['beard', 0]]) show(key, i);
  const did = () => { glad = 1; onEvent('poof2'); if (++changes % 7 === 0) { spin = 1; setTimeout(() => onEvent('star'), 900); } };
  ticks.push((t, dt) => { spin = Math.max(0, spin - dt * .8); glad = Math.max(0, glad - dt); S.rotation.y = Math.sin(t * .7) * .12 + (spin ? ease(1 - spin) * Math.PI * 2 : 0); S.position.y = .3 + (glad || spin ? Math.abs(Math.sin(t * 8)) * .12 : 0); hd.rotation.z = Math.sin(t * 1.3) * .06; hd.rotation.x = Math.sin(t * .9) * .04; arms.forEach((a, k) => { const s = k ? 1 : -1; a.rotation.z = s * (glad || spin ? 2.4 + Math.sin(t * 11) * .2 : .5 + Math.sin(t * 1.4 + k) * .06); }); });
  const everything = () => { ['hat', 'eyes', 'neck', 'coat', 'beard'].forEach(change); spin = 1; did(); }; tap(S, 'dressed', everything);

  // the dressing table: each thing on it changes one part of Santa
  box(3.1, .09, .75, mat(0x7a4326, .6), 0, .72, 2, scene); box(3.16, .5, .06, mat(0xc21f35, .8), 0, .46, 2.36, scene); for (let i = 0; i < 11; i++) ball(.05, gold, -1.45 + i * .29, .68, 2.4, scene); for (const x of [-1.4, 1.4]) box(.12, .7, .6, mat(0x4a2716, .8), x, .35, 2, scene);
  const things = [['hat', g => { mesh(new T.ConeGeometry(.15, .34, 24), velvet(0x2f8a4e), 0, .24, 0, g); fluff(ring(.15, .15, .07, 22, .01), .042, fur, g); ball(.05, gold, 0, .42, 0, g); }],
    ['eyes', g => { for (const k of [-1, 1]) mesh(new T.TorusGeometry(.085, .022, 8, 24), gold, k * .105, .2, 0, g); box(.05, .025, .025, gold, 0, .21, 0, g); }],
    ['beard', g => { fluff(Array.from({ length: 60 }, () => { const v = Math.random(), a = R(0, 6.3), r = (1 - v) * .15 * Math.sqrt(Math.random()); return new T.Vector3(Math.cos(a) * r, .34 - v * .3, Math.sin(a) * r); }), .05, mat(0xff9ccb, 1), g); }],
    ['coat', g => { const m = mat(0x2563a8, .7); box(.22, .3, .12, m, 0, .2, 0, g); for (const k of [-1, 1]) { const a = mesh(new T.CapsuleGeometry(.05, .16, 6, 10), m, k * .15, .24, 0, g); a.rotation.z = k * .7; } for (const y of [.12, .2, .28]) ball(.022, gold, 0, y, .07, g); }],
    ['neck', g => { const m = mat(0xc21f35, .5); for (const k of [-1, 1]) { const c = mesh(new T.ConeGeometry(.1, .18, 18), m, k * .1, .2, 0, g); c.rotation.z = k * Math.PI / 2; } ball(.055, gold, 0, .2, .02, g); }]];
  things.forEach(([key, build], i) => { const g = new T.Group(); g.position.set((i - 2) * .53, .77, 2); build(g); const hit = new T.Mesh(new T.PlaneGeometry(.53, .6), new T.MeshBasicMaterial({ visible: false })); hit.position.set(0, .24, .18); g.add(hit); scene.add(g); let hop = 0; ticks.push((t, dt) => { hop = Math.max(0, hop - dt * 2.2); g.position.y = .77 + Math.sin(hop * Math.PI) * .25; g.rotation.y = Math.sin(t * 1.2 + i) * .3 + hop * 6; }); tap(g, 'dressed', () => { hop = 1; change(key); did(); sparkle(0, key === 'hat' ? 3.3 : key === 'eyes' ? 2.9 : 2.2, .8); }); });
  return P;
}
