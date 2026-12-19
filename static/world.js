// Santa's room in 3D. Everything is built from shapes here: no downloaded models.
import * as T from './vendor/three.js';

const C = { coat: 0xa5121f, fur: 0xfffaf0, skin: 0xf0b890, gold: 0xd9a441, pine: 0x1d5a3a, wood: 0x7a4a2a, ink: 0x1a1210 };
const R = (a, b) => a + Math.random() * (b - a);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const mat = (color, rough = .8, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
const velvet = color => new T.MeshPhysicalMaterial({ color, roughness: .85, sheen: 1, sheenRoughness: .45, sheenColor: new T.Color(color).lerp(new T.Color(0xffffff), .45) });
function mesh(geo, m, x = 0, y = 0, z = 0, parent) {
  const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent?.add(o); return o;
}
const ball = (r, m, x, y, z, p) => mesh(new T.SphereGeometry(r, 28, 20), m, x, y, z, p);
const box = (w, h, d, m, x, y, z, p) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z, p);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = () => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; }; t.redraw(); return t;
}

// Fluffy fur: hundreds of soft little tufts in one draw call.
const tuft = new T.IcosahedronGeometry(1, 1);
function fluff(points, size, m, parent) {
  const im = new T.InstancedMesh(tuft, m, points.length), d = new T.Object3D();
  points.forEach((p, i) => {
    d.position.copy(p); d.rotation.set(R(0, 6), R(0, 6), R(0, 6));
    const s = size * R(.7, 1.25); d.scale.set(s, s * R(.8, 1.3), s); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
  });
  im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}
function ring(rx, rz, y, n, jitter = .03) {
  return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return new T.Vector3(Math.cos(a) * rx + R(-jitter, jitter), y + R(-jitter, jitter) * 1.6, Math.sin(a) * rz + R(-jitter, jitter)); });
}

export function createWorld(canvas, { onTap, level }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new T.Scene(); scene.background = new T.Color(0x140c0a); scene.fog = new T.Fog(0x140c0a, 14, 26);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = .28;
  const cam = new T.PerspectiveCamera(38, 1, .1, 60);
  const ticks = [], tappable = [];
  const tap = (o, name, fn) => { o.userData.tap = { name, fn }; tappable.push(o); return o; };

  // ---------- light ----------
  scene.add(new T.HemisphereLight(0xffdcb0, 0x2a1a22, .55));
  const key = new T.SpotLight(0xffe2b8, 95, 22, .85, .7); key.position.set(2.2, 6.6, 6.5); key.target.position.set(0, 1.3, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .03; scene.add(key, key.target);
  const moon = new T.DirectionalLight(0x86b4ff, .5); moon.position.set(-7, 5, 2); scene.add(moon);

  // ---------- room ----------
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${22 + R(-3, 3)} 45% ${R(22, 30)}%)`; g.fillRect(0, i * 64, w, 63);
      g.strokeStyle = 'rgba(20,8,2,.22)'; for (let k = 0; k < 9; k++) { g.beginPath(); const y = i * 64 + R(4, 60); g.moveTo(0, y); g.bezierCurveTo(170, y + R(-6, 6), 340, y + R(-6, 6), w, y); g.stroke(); }
      g.fillStyle = '#150a05'; g.fillRect(0, i * 64 + 62, w, 2); g.fillRect(R(60, 450), i * 64, 2, 64); } });
  floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping; floorTex.repeat.set(3, 3);
  const floor = mesh(new T.PlaneGeometry(22, 16), new T.MeshStandardMaterial({ map: floorTex, roughness: .55 }), 0, 0, 3, scene); floor.rotation.x = -Math.PI / 2;
  const wallTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1f4a3c'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,225,160,.11)';
    for (const [x, y] of [[64, 64], [192, 192]]) { for (let a = 0; a < 6; a++) { g.save(); g.translate(x, y); g.rotate(a * Math.PI / 3); g.fillRect(-2, 0, 4, 34); g.fillRect(-9, 20, 18, 4); g.restore(); } } });
  wallTex.wrapS = wallTex.wrapT = T.RepeatWrapping; wallTex.repeat.set(10, 4);
  mesh(new T.PlaneGeometry(22, 9), new T.MeshStandardMaterial({ map: wallTex, roughness: .95 }), 0, 4.5, -2.6, scene);
  box(22, 1.1, .12, mat(0x5b3018, .6), 0, .55, -2.55, scene); box(22, .1, .22, mat(0x6d3b1e, .5), 0, 1.12, -2.52, scene);
  const rug = mesh(new T.CircleGeometry(2.3, 48), new T.MeshStandardMaterial({ roughness: 1, map: canvasTex(512, 512, (g) => {
    ['#7d1420', '#f0dfc0', '#7d1420', '#1d5a3a', '#f0dfc0', '#8d1826'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(256, 256, 256 - i * 22, 0, 7); g.fill(); });
    g.fillStyle = '#f0dfc0'; for (let a = 0; a < 8; a++) { g.save(); g.translate(256, 256); g.rotate(a * Math.PI / 4); g.fillRect(-5, 20, 10, 95); g.fillRect(-24, 70, 48, 9); g.restore(); } }) }), 0, .012, .7, scene);
  rug.rotation.x = -Math.PI / 2;

  // ---------- fireplace, behind Santa ----------
  const hearth = new T.Group(); hearth.position.set(-1.9, 0, -2.1); scene.add(hearth);
  const brick = new T.MeshStandardMaterial({ roughness: .9, map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3b2a24'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { g.fillStyle = `hsl(${R(8, 16)} 42% ${R(27, 37)}%)`; g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } }) });
  box(.5, 2, .8, brick, -.95, 1, 0, hearth); box(.5, 2, .8, brick, .95, 1, 0, hearth); box(2.4, .6, .8, brick, 0, 2.2, 0, hearth); box(1.5, 3.6, .5, brick, 0, 4.2, -.1, hearth);
  box(1.5, 2.4, .05, mat(0x0d0706, 1), 0, 1.1, -.34, hearth); box(2.8, .16, 1.05, mat(0x5a2e16, .5), 0, 2.56, .08, hearth);
  for (const [x, z, r] of [[-.2, .05, .2], [.2, .1, -.25], [0, .2, .05]]) { const l = mesh(new T.CylinderGeometry(.09, .1, .9, 10), mat(0x3a2012, 1), x, .14, z, hearth); l.rotation.set(0, r, Math.PI / 2); }
  const fireMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, p: { value: 1 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float t,p;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float b(vec2 q){return n(q)*.55+n(q*2.1)*.28+n(q*4.3)*.17;}
      void main(){vec2 u=v;float x=(u.x-.5)*2.;float k=b(vec2(u.x*3.5,u.y*2.6-t*1.7));float s=(1.-x*x)*(1.12*p)-u.y*1.25;float f=smoothstep(.12,.62,s*.95+k*.62-.28);
      vec3 c=mix(vec3(.85,.12,.02),vec3(1.,.55,.1),f);c=mix(c,vec3(1.,.93,.6),smoothstep(.6,1.,f*(1.15-u.y)));gl_FragColor=vec4(c*f*1.5,f);}` });
  const fire = new T.Mesh(new T.PlaneGeometry(1.35, 1.35), fireMat); fire.position.set(0, .8, .22); hearth.add(fire);
  const fireLight = new T.PointLight(0xff7a2a, 16, 8, 1.7); fireLight.position.set(-1.9, 1, -1.2); scene.add(fireLight);
  let roar = 0; ticks.push((t, dt) => { fireMat.uniforms.t.value = t; roar = Math.max(0, roar - dt * .5); fireMat.uniforms.p.value = 1 + roar * .5; fireLight.intensity = 15 + Math.sin(t * 11) * 1.6 + Math.sin(t * 23.7) * 1.4 + roar * 16; });
  tap(hearth, 'fire', () => { roar = 1; });
  [[-.85, 0xa5121f], [0, 0x1d5a3a], [.85, 0xd8d2c4]].forEach(([x, col]) => { const s = new T.Group(); s.position.set(x, 2.46, .62); hearth.add(s);
    mesh(new T.CapsuleGeometry(.12, .36, 4, 12), velvet(col), 0, -.3, 0, s); const toe = mesh(new T.CapsuleGeometry(.11, .16, 4, 12), velvet(col), .1, -.52, .02, s); toe.rotation.z = 1.2;
    fluff(ring(.13, .11, -.08, 26, .02), .045, mat(C.fur, 1), s); const ph = R(0, 6); ticks.push(t => s.rotation.z = Math.sin(t * 1.2 + ph) * .04); });

  // ---------- window with the night sky ----------
  const win = new T.Group(); win.position.set(-5, 2.75, -2.5); scene.add(win);
  const sky = mesh(new T.PlaneGeometry(2.5, 2.5), new T.MeshBasicMaterial({ map: canvasTex(512, 512, (g, w, h) => {
    const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#081838'); a.addColorStop(1, '#3c5f93'); g.fillStyle = a; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${R(.3, 1)})`; g.fillRect(R(0, w), R(0, 330), R(1, 3), R(1, 3)); }
    g.shadowColor = '#fff6d0'; g.shadowBlur = 50; g.fillStyle = '#fff8dc'; g.beginPath(); g.arc(390, 110, 46, 0, 7); g.fill(); g.shadowBlur = 0;
    g.fillStyle = '#dce9f7'; g.beginPath(); g.moveTo(0, 420); g.bezierCurveTo(150, 360, 260, 450, 512, 385); g.lineTo(512, 512); g.lineTo(0, 512); g.fill();
    for (const [x, y, s] of [[70, 420, 70], [130, 435, 50], [440, 420, 80]]) { g.fillStyle = '#16382f'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y - s * 1.7 + k * s * .4); g.lineTo(x - s * (.3 + k * .13), y - s * .9 + k * s * .45); g.lineTo(x + s * (.3 + k * .13), y - s * .9 + k * s * .45); g.fill(); } } }), toneMapped: false }), 0, 0, 0, win); sky.castShadow = false;
  const frame = mat(0xe9dfca, .5); for (const [w, h, x, y] of [[2.8, .16, 0, 1.3], [3, .2, 0, -1.32], [.16, 2.7, -1.32, 0], [.16, 2.7, 1.32, 0], [.08, 2.6, 0, 0], [2.6, .08, 0, 0]]) box(w, h, .16, frame, x, y, .08, win);
  fluff(Array.from({ length: 90 }, () => new T.Vector3(R(-1.35, 1.35), -1.2 + R(-.02, .05), R(.1, .24))), .08, mat(0xffffff, 1), win);
  const snowN = 90, snowG = new T.BufferGeometry(), sp = new Float32Array(snowN * 3); for (let i = 0; i < snowN; i++) sp.set([R(-1.2, 1.2), R(-1.2, 1.2), .03], i * 3);
  snowG.setAttribute('position', new T.BufferAttribute(sp, 3)); win.add(new T.Points(snowG, new T.PointsMaterial({ color: 0xffffff, size: .045 })));
  ticks.push((t, dt) => { for (let i = 0; i < snowN; i++) { sp[i * 3 + 1] -= dt * (.22 + (i % 5) * .05); sp[i * 3] += Math.sin(t + i) * dt * .06; if (sp[i * 3 + 1] < -1.2) sp[i * 3 + 1] = 1.2; } snowG.attributes.position.needsUpdate = true; });
  const sleighTex = canvasTex(512, 128, (g) => { g.clearRect(0, 0, 512, 128); g.fillStyle = g.strokeStyle = '#0a0f1f'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(20, 60); g.quadraticCurveTo(24, 98, 60, 98); g.lineTo(125, 98); g.quadraticCurveTo(140, 78, 132, 62); g.lineTo(96, 80); g.quadraticCurveTo(60, 84, 46, 52); g.fill(); g.beginPath(); g.moveTo(22, 110); g.lineTo(132, 110); g.quadraticCurveTo(152, 108, 148, 92); g.stroke();
    g.beginPath(); g.arc(84, 52, 18, 0, 7); g.arc(84, 28, 10, 0, 7); g.fill(); g.beginPath(); g.arc(44, 46, 20, 0, 7); g.fill();
    for (let i = 0; i < 4; i++) { const x = 190 + i * 78, y = 66 - i * 6; g.beginPath(); g.ellipse(x, y, 25, 11, -.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 31, y - 20, 11, 7, .3, 0, 7); g.fill();
      for (const [a, b, c, d] of [[18, -5, 28, -18], [-18, 8, -34, 26], [-12, 8, -20, 30], [14, 8, 32, 20], [18, 6, 24, 28], [27, -25, 22, -44], [27, -34, 34, -44], [23, -38, 14, -42]]) { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + c, y + d); g.stroke(); }
      g.lineWidth = 2; g.beginPath(); g.moveTo(x - 24, y - 2); g.lineTo(x - 62, y + 4); g.stroke(); g.lineWidth = 4; } });
  const sleigh = new T.Mesh(new T.PlaneGeometry(1.5, .375), new T.MeshBasicMaterial({ map: sleighTex, transparent: true, toneMapped: false })); sleigh.visible = false; win.add(sleigh);
  let fly = -1; ticks.push((t, dt) => { if (fly < 0) return; fly += dt * .3; const u = fly; sleigh.visible = u < 1; if (u >= 1) { fly = -1; return; } sleigh.position.set(-.55 + u * 1.1, -.3 + Math.sin(u * 3) * .8, .045); sleigh.rotation.z = .25 - u * .4; sleigh.scale.setScalar(.55 + Math.sin(u * Math.PI) * .35); });
  tap(win, 'trip', () => { fly = 0; });

  // ---------- clock ----------
  const clock = new T.Group(); clock.position.set(1.25, 4.15, -2.5); scene.add(clock);
  const clockTex = canvasTex(256, 256, (g) => { const now = new Date(); g.fillStyle = '#fff7e3'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.fillStyle = '#5a1a1a'; g.font = '700 30px Grandstander, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; g.fillText(i, Math.sin(a) * 94, -Math.cos(a) * 94 + 2); }
    const hand = (a, l, w, c) => { g.save(); g.rotate(a); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -l); g.stroke(); g.restore(); };
    hand((now.getHours() % 12 + now.getMinutes() / 60) * Math.PI / 6, 48, 11, '#1d5a3a'); hand(now.getMinutes() * Math.PI / 30, 74, 7, '#a5121f'); g.fillStyle = '#d9a441'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0); });
  setInterval(() => clockTex.redraw(), 15000); document.fonts?.ready.then(() => clockTex.redraw());
  mesh(new T.CircleGeometry(.5, 40), new T.MeshStandardMaterial({ map: clockTex, roughness: .5 }), 0, 0, .07, clock); mesh(new T.TorusGeometry(.53, .07, 14, 44), mat(C.gold, .3, { metalness: .85 }), 0, 0, .06, clock);
  for (const x of [-.3, .3]) ball(.15, mat(C.gold, .25, { metalness: .9 }), x, .62, .05, clock);
  let ringing = 0; ticks.push((t, dt) => { ringing = Math.max(0, ringing - dt); clock.rotation.z = ringing ? Math.sin(t * 45) * .06 : 0; }); tap(clock, 'clock', () => { ringing = 1; });

  // ---------- Santa ----------
  const santa = new T.Group(); santa.position.set(0, 0, .15); scene.add(santa);
  const red = velvet(C.coat), fur = mat(C.fur, 1, { emissive: 0x3a332c }), skin = new T.MeshPhysicalMaterial({ color: C.skin, roughness: .55, sheen: .5, sheenColor: new T.Color(0xff9a80), sheenRoughness: .6 });
  const coat = mesh(new T.LatheGeometry([[.02, .1], [.95, .1], [1.08, .5], [1.1, .95], [1.0, 1.4], [.78, 1.85], [.5, 2.15], [.02, 2.25]].map(p => new T.Vector2(...p)), 44), red, 0, 0, 0, santa); coat.scale.z = .88;
  fluff([...ring(.98, .87, .16, 110, .04), ...ring(.98, .87, .27, 100, .04)], .085, fur, santa);
  fluff(Array.from({ length: 90 }, (_, i) => { const y = .3 + i / 90 * 1.5, r = y < .95 ? 1.1 : 1.1 - (y - .95) * .36; return new T.Vector3(R(-.08, .08), y, r * .88 + R(-.02, .04)); }), .07, fur, santa);
  const belt = mesh(new T.CylinderGeometry(1.1, 1.12, .24, 44, 1, true), new T.MeshPhysicalMaterial({ color: 0x17100c, roughness: .35, clearcoat: .6, side: T.DoubleSide }), 0, .9, 0, santa); belt.scale.z = .9;
  const gold = mat(0xf0b84e, .25, { metalness: .8, envMapIntensity: 3.5 }); for (const [w, h, x, y] of [[.5, .07, 0, .17], [.5, .07, 0, -.17], [.07, .4, -.22, 0], [.07, .4, .22, 0]]) box(w, h, .07, gold, x, .9 + y, 1.06, santa);
  const boot = new T.MeshPhysicalMaterial({ color: 0x120d0b, roughness: .3, clearcoat: .7 }); for (const x of [-.45, .45]) { const b = ball(.34, boot, x, .2, .75, santa); b.scale.set(.95, .68, 1.45); }

  const head = new T.Group(); head.position.set(0, 2.55, .12); santa.add(head);
  const face = ball(.56, skin, 0, 0, 0, head); face.scale.set(1, 1.04, .94);
  const blush = new T.MeshStandardMaterial({ color: 0xe8806c, roughness: .6, transparent: true, opacity: .55 }); for (const x of [-.31, .31]) { const c = ball(.15, blush, x, -.07, .4, head); c.scale.z = .55; c.castShadow = false; }
  ball(.125, new T.MeshPhysicalMaterial({ color: 0xe58a70, roughness: .45, sheen: .5 }), 0, -.02, .57, head);
  for (const x of [-.56, .56]) ball(.12, skin, x, -.02, 0, head);
  const eyes = [], lids = []; for (const x of [-.2, .2]) { const e = new T.Group(); e.position.set(x, .13, .435); head.add(e); ball(.098, new T.MeshPhysicalMaterial({ color: 0xfffdf8, roughness: .12, clearcoat: 1 }), 0, 0, 0, e);
    const look = new T.Group(); e.add(look); const iris = mesh(new T.CircleGeometry(.054, 28), mat(0x3f7fb5, .3), 0, 0, .096, look); const pupil = mesh(new T.CircleGeometry(.028, 22), new T.MeshBasicMaterial({ color: 0x050505 }), 0, 0, .1, look); const glint = mesh(new T.CircleGeometry(.012, 12), new T.MeshBasicMaterial({ color: 0xffffff }), .018, .02, .103, look); [iris, pupil, glint].forEach(o => o.castShadow = false); eyes.push(look);
    const lid = mesh(new T.SphereGeometry(.108, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin, 0, 0, 0, e); lid.rotation.x = -.55; lid.castShadow = false; lids.push(lid);
    const brow = Array.from({ length: 22 }, (_, i) => new T.Vector3(x + (i / 21 - .5) * .26, .275 + Math.sin(i / 21 * Math.PI) * .075 + R(-.01, .01), .525 - Math.abs(x + (i / 21 - .5) * .26) * .28)); fluff(brow, .036, fur, head); }
  const wire = mat(C.gold, .2, { metalness: 1 }); for (const x of [-.2, .2]) { const g = mesh(new T.TorusGeometry(.135, .011, 8, 36), wire, x, .07, .58, head); g.scale.y = .8; } mesh(new T.TorusGeometry(.065, .01, 6, 16, Math.PI), wire, 0, .075, .6, head);
  // beard: rows of curls hanging from cheek to cheek
  const beard = new T.Group(); head.add(beard); const curls = [];
  for (let r = 0; r < 11; r++) { const v = r / 10, w = .56 * Math.cos(v * 1.28) + .03, n = Math.round(34 - v * 20); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2.75 * (1 - v * .12); if (r < 3 && Math.abs(a) < .62) continue; curls.push(new T.Vector3(Math.sin(a) * w + R(-.02, .02), -.14 - v * .86 + R(-.03, .03), Math.cos(a) * (.5 - v * .04) + .05 + v * .08 + R(-.02, .03))); } }
  fluff(curls, .083, fur, beard); const core = ball(.46, fur, 0, -.5, .1, beard); core.scale.set(.95, .95, .78);
  const mouth = new T.Group(); mouth.position.set(0, -.285, .545); head.add(mouth);
  const smile = mesh(new T.TorusGeometry(.13, .02, 8, 24, Math.PI * .8), mat(0x9c3a36, .5), 0, .1, .03, mouth); smile.rotation.z = Math.PI * 1.1; const lips = ball(.125, mat(0xb04a44, .5), 0, 0, 0, mouth); lips.scale.set(1.05, .42, .35); const hole = ball(.105, new T.MeshBasicMaterial({ color: 0x2a0808 }), 0, 0, .022, mouth); hole.scale.set(1, .2, .3); const tongue = ball(.06, mat(0xd0655f, .4), 0, -.015, .045, mouth); tongue.scale.set(1, .1, .25);
  const tache = new T.Group(); tache.position.set(0, -.16, .56); head.add(tache);
  for (const s of [-1, 1]) fluff(Array.from({ length: 46 }, (_, i) => { const u = i / 45; return new T.Vector3(s * (.03 + u * .36), -.005 - Math.sin(u * 2.6) * .06 + u * .03 + R(-.03, .03) * (1 - u * .6), .03 - u * u * .2 + R(-.02, .02)); }), .052, fur, tache);
  // hat that flops to one side
  const hat = new T.Group(); hat.position.y = .43; hat.rotation.x = -.24; head.add(hat);
  const hg = new T.CylinderGeometry(.05, .58, 1.25, 36, 14, true); hg.translate(0, .62, 0); const hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i) / 1.25, k = y * y; hp.setX(i, hp.getX(i) + k * .72); hp.setY(i, hp.getY(i) - k * k * .68); } hg.computeVertexNormals(); const hc = mesh(hg, velvet(C.coat), 0, 0, 0, hat); hc.material.side = T.DoubleSide;
  fluff([...ring(.57, .54, .02, 80, .03), ...ring(.58, .55, .11, 80, .03)], .085, fur, hat);
  const pom = new T.Group(); pom.position.set(.76, .5, 0); hat.add(pom); fluff(Array.from({ length: 70 }, () => new T.Vector3().randomDirection().multiplyScalar(.1)), .07, fur, pom);
  const arms = []; for (const s of [-1, 1]) { const a = new T.Group(); a.position.set(s * .78, 1.82, .1); santa.add(a); const up = mesh(new T.CapsuleGeometry(.25, .72, 6, 18), red, 0, -.42, 0, a); up.castShadow = true;
    fluff([...ring(.25, .25, -.88, 40, .02), ...ring(.25, .25, -.96, 40, .02)], .065, fur, a); const m = ball(.23, velvet(0x1c4a34), 0, -1.12, 0, a); m.scale.set(.9, 1.1, .8); const th = ball(.1, velvet(0x1c4a34), -s * .18, -1.06, .06, a); th.scale.y = 1.4; a.rotation.set(-.55, 0, s * .28); arms.push(a); }
  let wave = 0, jolly = 0, nod = 0, sq = 0, blinkAt = 2; const gaze = new T.Vector2(), aim = new T.Vector2();
  ticks.push((t, dt) => {
    const l = level(); sq += (l - sq) * Math.min(1, dt * 22); wave = Math.max(0, wave - dt); jolly = Math.max(0, jolly - dt); nod = Math.max(0, nod - dt);
    hole.scale.y = .2 + sq * .95; lips.scale.y = .42 + sq * .72; tongue.scale.y = .1 + sq * .35; mouth.position.y = -.285 - sq * .035; tache.position.y = -.16 + sq * .014; beard.position.y = -sq * .045; beard.rotation.x = sq * .05;
    const laugh = jolly > 0 ? Math.sin(t * 17) * .02 : 0; coat.scale.y = 1 + Math.sin(t * 1.5) * .008 + laugh; head.position.y = 2.55 + Math.sin(t * 1.5) * .012 + laugh * 1.6;
    gaze.lerp(aim, Math.min(1, dt * 5)); head.rotation.y = gaze.x * .38 + Math.sin(t * .6) * .035; head.rotation.x = -gaze.y * .16 + sq * -.05 + (nod > 0 ? Math.sin(t * 9) * .09 : 0); head.rotation.z = Math.sin(t * .8) * .025; eyes.forEach(e => e.rotation.set(-gaze.y * .25, gaze.x * .4, 0));
    blinkAt -= dt; if (blinkAt < -.14) blinkAt = R(1.8, 5); const shut = blinkAt < 0 ? Math.sin(-blinkAt / .14 * Math.PI) : 0; lids.forEach(o => o.rotation.x = -.55 + shut * 1.35);
    pom.rotation.z = Math.sin(t * 2) * .1 + laugh * 4; const w = Math.min(1, wave * 2); arms[1].rotation.z += ((w ? 2.45 + Math.sin(t * 9) * .25 : .28) - arms[1].rotation.z) * Math.min(1, dt * 7); arms[0].rotation.x += (-.55 - sq * .3 - arms[0].rotation.x) * Math.min(1, dt * 6);
  });
  tap(santa, 'santa', () => { jolly = 1.7; wave = 1.7; });

  // ---------- tree ----------
  const tree = new T.Group(); tree.position.set(3, 0, -1.1); scene.add(tree); mesh(new T.CylinderGeometry(.16, .22, .6, 12), mat(0x4a2b17, 1), 0, .3, 0, tree);
  const needle = new T.ConeGeometry(.055, .46, 5); needle.translate(0, .2, 0); const N = 1500, nd = new T.InstancedMesh(needle, mat(0xffffff, .85), N), d = new T.Object3D(), tint = new T.Color();
  const treeR = y => (1.28 * (1 - (y - .45) / 3.75)) * (.84 + .16 * (1 - ((y * 1.9) % 1)));
  for (let i = 0; i < N; i++) { const u = 1 - Math.sqrt(1 - Math.random()), y = .45 + u * 3.6, a = R(0, 6.283), r = treeR(y) * R(.72, 1); d.position.set(Math.cos(a) * r * .86, y, Math.sin(a) * r * .86); d.rotation.set(0, -a, -1.95 + R(-.25, .25), 'YXZ'); d.scale.setScalar(R(.7, 1.25)); d.updateMatrix(); nd.setMatrixAt(i, d.matrix); nd.setColorAt(i, tint.setHSL(.39 + R(-.02, .02), .62, R(.035, .1))); } nd.castShadow = nd.receiveShadow = true; tree.add(nd);
  const skin2 = mesh(new T.ConeGeometry(1.08, 3.7, 28), mat(0x0e3323, 1), 0, 2.2, 0, tree);
  const LN = 80, lg = new T.InstancedMesh(new T.SphereGeometry(.042, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), LN), hues = [0xffc861, 0xff4d4d, 0x5fd0ff, 0x7dff9a]; for (let i = 0; i < LN; i++) { const u = i / LN, y = .65 + u * 3.2, a = u * 34, r = treeR(y) * .99; d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix(); lg.setMatrixAt(i, d.matrix); lg.setColorAt(i, tint.set(hues[i % 4])); } tree.add(lg);
  const treeGlow = new T.PointLight(0xffd08a, 5, 5); treeGlow.position.set(2.4, 2.2, .6); scene.add(treeGlow); let tw = 0; ticks.push((t) => { if (t - tw < .12) return; tw = t; for (let i = 0; i < LN; i++) lg.setColorAt(i, tint.set(hues[i % 4]).multiplyScalar(.35 + .95 * Math.max(0, Math.sin(t * 2.2 + (i % 4) * 1.57)))); lg.instanceColor.needsUpdate = true; });
  const starShape = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .13 : .31; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const star = mesh(new T.ExtrudeGeometry(starShape, { depth: .07, bevelSize: .02, bevelThickness: .03 }), new T.MeshStandardMaterial({ color: 0xffd36a, metalness: .7, roughness: .25, emissive: 0xffa928, emissiveIntensity: .7 }), 0, 4.35, 0, tree); ticks.push(t => star.rotation.y = Math.sin(t * .7) * .5);
  const orbCols = [0xc21f35, 0xe3b04b, 0x2f7fc0, 0xd7dee8, 0x8f3fa8, 0x2f9c5c], orbs = []; let saved = []; try { saved = JSON.parse(localStorage.getItem('santa-tree') || '[]'); } catch { saved = []; }
  function hang(x, y, z, c, pop) { const g = new T.Group(); g.position.set(x, y, z); tree.add(g); ball(.125, new T.MeshPhysicalMaterial({ color: orbCols[c], metalness: .75, roughness: .14, clearcoat: 1, envMapIntensity: 3 }), 0, 0, 0, g); mesh(new T.CylinderGeometry(.03, .035, .05, 10), gold, 0, .135, 0, g); g.userData = { pop: pop ? .001 : 1, sw: 0, ph: R(0, 6) }; tap(g, 'orb', () => { g.userData.sw = 1; }); orbs.push(g); if (orbs.length > 46) { const o = orbs.shift(); saved.shift(); tree.remove(o); tappable.splice(tappable.indexOf(o), 1); } }
  for (const o of saved) if (Array.isArray(o) && o.length === 4 && o.every(Number.isFinite) && orbCols[o[3]]) hang(...o);
  ticks.push((t, dt) => orbs.forEach(o => { const u = o.userData; u.pop = Math.min(1, u.pop + dt * 3.2); u.sw = Math.max(0, u.sw - dt * .7); o.scale.setScalar(u.pop < 1 ? Math.sin(u.pop * 2.2) * 1.2 : 1); o.rotation.z = Math.sin(t * 9 + u.ph) * u.sw * .5; }));
  let nextCol = 0; tap(tree, 'tree', hit => { const p = tree.worldToLocal(hit.point.clone()); p.y = T.MathUtils.clamp(p.y, .6, 3.9); const r = treeR(p.y) * 1.04, a = Math.atan2(p.z, p.x); const o = [Math.cos(a) * r, p.y, Math.sin(a) * r, nextCol++ % orbCols.length].map(n => +n.toFixed(3)); saved.push(o); hang(...o, true); localStorage.setItem('santa-tree', JSON.stringify(saved)); });

  // ---------- presents ----------
  const toys = [p => { const b = mat(0x9a6234, 1); ball(.17, b, 0, .16, 0, p); ball(.13, b, 0, .4, 0, p); for (const x of [-.1, .1]) { ball(.05, b, x, .51, 0, p); ball(.06, b, x * 1.5, .22, .08, p); ball(.018, mat(0x100806, .2), x * .45, .43, .115, p); } ball(.045, mat(0xd9ab7c, 1), 0, .37, .11, p); },
    p => { const m = mesh(new T.CapsuleGeometry(.11, .24, 6, 18), mat(0xf2f2f2, .3), 0, .32, 0, p); mesh(new T.ConeGeometry(.115, .2, 20), mat(0xc21f35, .3), 0, .6, 0, p); for (let i = 0; i < 3; i++) { const f = box(.03, .16, .14, mat(0x2f7fc0, .4), Math.sin(i * 2.09) * .13, .16, Math.cos(i * 2.09) * .13, p); f.rotation.y = i * 2.09; } ball(.045, mat(0x62c3e8, .1), 0, .38, .1, p); },
    p => { ball(.2, new T.MeshPhysicalMaterial({ roughness: .25, clearcoat: 1, map: canvasTex(256, 64, g => ['#c21f35', '#fff3d6', '#2f7fc0', '#ffc861', '#2f9c5c', '#fff3d6'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 43, 0, 43, 64); })) }), 0, .22, 0, p); }];
  [[2.05, .35, .62, 0xc21f35, 0xf4dfae, .2], [3.1, .55, .74, 0x1d5a3a, 0xd23b47, -.25], [4.05, .25, .56, 0x2c5f94, 0xf1f1f1, .4]].forEach(([x, z, s, a, b, ry], i) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const pa = mat(a, .42), rib = new T.MeshPhysicalMaterial({ color: b, roughness: .3, sheen: 1 });
    box(s, s * .8, s, pa, 0, s * .4, 0, g); box(s * .16, s * .81, s * 1.01, rib, 0, s * .4, 0, g); box(s * 1.01, s * .81, s * .16, rib, 0, s * .4, 0, g); const toy = new T.Group(); toy.visible = false; g.add(toy); toys[i](toy);
    const lid = new T.Group(); lid.position.set(0, s * .8, -s * .5); g.add(lid); box(s * 1.1, s * .18, s * 1.1, pa, 0, s * .09, s * .5, lid); box(s * .17, s * .19, s * 1.11, rib, 0, s * .09, s * .5, lid); box(s * 1.11, s * .19, s * .17, rib, 0, s * .09, s * .5, lid); for (const k of [-1, 1]) { const l = mesh(new T.TorusGeometry(s * .13, s * .045, 10, 22), rib, k * s * .13, s * .27, s * .5, lid); l.rotation.y = k * .5; l.scale.y = .75; }
    let open = 0, want = 0; ticks.push((t, dt) => { open += (want - open) * Math.min(1, dt * 6); lid.rotation.x = -open * 1.9; toy.visible = open > .08; toy.position.y = s * .25 + open * s * .75 + Math.sin(t * 3) * .03 * open; toy.rotation.y = t * 1.2; toy.scale.setScalar(.35 + open * .85); }); tap(g, 'present', () => { want = want ? 0 : 1; if (want) sparkle(g.position.x, s * 1.3, z); return !!want; }); });

  // ---------- elves ----------
  const hatCols = [[0x2f8a4e, 0xc21f35], [0xc21f35, 0x2f8a4e], [0xd9a441, 0x2c5f94]];
  [[-1.55, 1.25, .82], [1.45, 1.4, .76], [-3.1, .5, .88]].forEach(([x, z, s], i) => { const e = new T.Group(); e.position.set(x, 0, z); e.scale.setScalar(s); e.rotation.y = -x * .16; scene.add(e); const [c1, c2] = hatCols[i], v = velvet(c1), v2 = velvet(c2), sk = mat([0xf2c19c, 0xa86f4a, 0xe0a47c][i], .6);
    mesh(new T.ConeGeometry(.36, .78, 28), v, 0, .62, 0, e); fluff(ring(.33, .33, .27, 34, .015), .05, fur, e); for (const k of [-.14, .14]) { mesh(new T.CylinderGeometry(.055, .055, .24, 10), mat(0xf6efe0, .9), k, .16, 0, e); const sh = ball(.1, v2, k, .06, .08, e); sh.scale.set(.85, .65, 1.6); ball(.035, gold, k, .12, .25, e); }
    const hd = new T.Group(); hd.position.y = 1.16; e.add(hd); ball(.27, sk, 0, 0, 0, hd); for (const k of [-1, 1]) { const ear = mesh(new T.ConeGeometry(.075, .3, 14), sk, k * .33, .03, -.02, hd); ear.rotation.z = -k * 1.25; ear.scale.z = .5; ball(.042, mat(0x1b0f0a, .1), k * .095, .035, .245, hd); ball(.012, new T.MeshBasicMaterial({ color: 0xffffff }), k * .095 + .012, .052, .283, hd); const ch = ball(.05, blush, k * .155, -.055, .2, hd); ch.scale.z = .5; const arm = mesh(new T.CapsuleGeometry(.065, .28, 4, 12), v, k * .25, .78, .08, e); arm.rotation.z = k * .75; ball(.07, sk, k * .38, .62, .1, e); }
    ball(.04, sk, 0, -.02, .275, hd); const sm = mesh(new T.TorusGeometry(.075, .012, 8, 18, Math.PI), mat(0x7a2420, .6), 0, -.075, .248, hd); sm.rotation.z = Math.PI; const ht = mesh(new T.ConeGeometry(.27, .62, 28), v2, 0, .42, -.03, hd); ht.rotation.z = i % 2 ? -.16 : .16; fluff(ring(.265, .265, .15, 34, .012), .045, fur, hd); ball(.06, gold, i % 2 ? .06 : -.06, .74, -.03, hd);
    let hop = 0; const ph = R(0, 6); ticks.push((t, dt) => { hop = Math.max(0, hop - dt); const u = 1 - hop / .9; e.position.y = hop ? Math.abs(Math.sin(u * Math.PI * 2)) * .55 * (1.2 - u) : 0; e.rotation.y = -x * .16 + (hop ? u * Math.PI * 2 : 0); hd.rotation.z = Math.sin(t * 1.6 + ph) * .07; hd.rotation.y = Math.sin(t * .7 + ph) * .25; }); tap(e, 'elf', () => { hop = .9; }); });

  // ---------- Rudolph ----------
  const deer = new T.Group(); deer.position.set(-4.7, 0, -.5); deer.rotation.y = .75; scene.add(deer); const hide = mat(0x8a5a36, .95), pale = mat(0xd9b48a, .95), horn = mat(0x5b3c22, .7); const bod = mesh(new T.CapsuleGeometry(.42, .85, 8, 22), hide, 0, 1.15, -.2, deer); bod.rotation.x = Math.PI / 2; for (const [x, z] of [[-.22, .25], [.22, .25], [-.22, -.7], [.22, -.7]]) { mesh(new T.CylinderGeometry(.09, .065, .85, 12), hide, x, .48, z, deer); mesh(new T.CylinderGeometry(.075, .085, .13, 12), mat(0x21150e, .5), x, .065, z, deer); }
  const neck = mesh(new T.CapsuleGeometry(.2, .5, 6, 16), hide, 0, 1.62, .42, deer); neck.rotation.x = .5; const dh = new T.Group(); dh.position.set(0, 2.02, .62); deer.add(dh); const sk3 = ball(.27, hide, 0, 0, 0, dh); sk3.scale.set(.9, 1, 1.05); const mz = ball(.19, pale, 0, -.1, .26, dh); mz.scale.set(.95, .85, 1.2); const nose = ball(.095, new T.MeshStandardMaterial({ color: 0xd01008, emissive: 0xe00800, emissiveIntensity: .6, roughness: .2 }), 0, -.02, .48, dh); const nl = new T.PointLight(0xff3010, 2, 2.6); nl.position.set(0, 0, .65); dh.add(nl);
  for (const k of [-1, 1]) { ball(.048, mat(0x120805, .08), k * .155, .07, .205, dh); const er = ball(.11, hide, k * .3, .13, -.05, dh); er.scale.set(1.35, .6, .45); er.rotation.z = k * .35; const seg = (a, b, r) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = mesh(new T.CylinderGeometry(r * .7, r, A.distanceTo(B), 8), horn, 0, 0, 0, dh); m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); }; seg([k * .1, .2, 0], [k * .28, .55, -.04], .04); seg([k * .28, .55, -.04], [k * .4, .95, 0], .034); seg([k * .22, .42, -.03], [k * .46, .56, .08], .028); seg([k * .33, .7, -.02], [k * .58, .85, .06], .026); seg([k * .33, .72, -.02], [k * .18, .98, .02], .024); }
  const collar = mesh(new T.TorusGeometry(.235, .05, 10, 28), velvet(C.coat), 0, 1.5, .37, deer); collar.rotation.x = Math.PI / 2 + .5; for (const a of [-.7, 0, .7]) ball(.055, gold, Math.sin(a) * .25, 1.4, .37 + Math.cos(a) * .23, deer);
  let glow = 0; ticks.push((t, dt) => { glow = Math.max(0, glow - dt * .6); const g = .6 + Math.sin(t * 2) * .2 + glow * 1.6; nose.material.emissiveIntensity = g; nl.intensity = g * 1.1; dh.rotation.x = Math.sin(t * .9) * .06 + (glow > 0 ? Math.sin(t * 10) * .12 : 0); dh.rotation.y = Math.sin(t * .5) * .2; }); tap(deer, 'reindeer', () => { glow = 1; });

  // ---------- cookies and milk ----------
  const tbl = new T.Group(); tbl.position.set(.98, 0, 2.05); tbl.scale.setScalar(.62); scene.add(tbl); mesh(new T.CylinderGeometry(.55, .5, .1, 36), mat(C.wood, .5), 0, .72, 0, tbl); mesh(new T.CylinderGeometry(.09, .16, .7, 14), mat(C.wood, .6), 0, .36, 0, tbl); mesh(new T.CylinderGeometry(.33, .25, .045, 36), new T.MeshPhysicalMaterial({ color: 0xf8f6f0, roughness: .15, clearcoat: 1 }), -.1, .8, .05, tbl);
  mesh(new T.CylinderGeometry(.11, .09, .32, 24), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .12, clearcoat: 1 }), .34, .93, -.1, tbl); const cookies = [[-.22, 0], [.02, .02], [-.1, .16], [-.1, .04]].map(([x, z], i) => { const c = new T.Group(); c.position.set(x, .85 + (i === 3 ? .05 : 0), z); tbl.add(c); mesh(new T.CylinderGeometry(.125, .13, .045, 22), mat(0xc58a4c, .95), 0, 0, 0, c); for (let k = 0; k < 6; k++) ball(.02, mat(0x2c140a, .5), R(-.08, .08), .026, R(-.08, .08), c); return c; });
  let eaten = null, bite = 0; ticks.push((t, dt) => { if (!eaten) return; bite += dt * 1.1; const u = Math.min(1, bite); eaten.position.lerpVectors(eaten.userData.from, eaten.userData.to, u); eaten.position.y += Math.sin(u * Math.PI) * .5; eaten.scale.setScalar(1 - u * .75); if (u === 1) { eaten.visible = false; eaten = null; nod = 1.1; if (cookies.every(c => !c.visible)) setTimeout(() => cookies.forEach(c => { c.visible = true; c.scale.setScalar(1); c.position.copy(c.userData.home); }), 1800); } }); cookies.forEach(c => c.userData.home = c.position.clone());
  tap(tbl, 'cookie', () => { if (eaten) return false; eaten = cookies.filter(c => c.visible).pop(); if (!eaten) return false; bite = 0; eaten.userData.from = eaten.position.clone(); eaten.userData.to = tbl.worldToLocal(mouth.getWorldPosition(new T.Vector3())); return true; });

  // ---------- garland, lights over the room ----------
  const gp = []; for (let i = 0; i <= 260; i++) { const u = i / 260, x = -8 + u * 16; gp.push(new T.Vector3(x, 5.15 - Math.abs(Math.sin(u * Math.PI * 6)) * .42 + R(-.05, .05), -2.4 + R(-.05, .06))); } fluff(gp, .12, mat(0x1d5a3a, 1), scene); for (let i = 6; i < 260; i += 11) { const b = new T.Mesh(new T.SphereGeometry(.06, 10, 8), new T.MeshBasicMaterial({ color: hues[(i / 11 | 0) % 4], toneMapped: false })); b.position.copy(gp[i]); b.position.z += .13; scene.add(b); }

  // ---------- sparkles ----------
  const PN = 70, pg = new T.BufferGeometry(), pp = new Float32Array(PN * 3).fill(-99), pv = []; pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const pmtl = new T.PointsMaterial({ color: 0xffe08a, size: .09, transparent: true, depthWrite: false, blending: T.AdditiveBlending }); const pts = new T.Points(pg, pmtl); pts.frustumCulled = false; scene.add(pts); let life = 0;
  function sparkle(x, y, z) { life = 1.2; for (let i = 0; i < PN; i++) { pp.set([x, y, z], i * 3); pv[i] = [R(-1.4, 1.4), R(1, 3.6), R(-1, 1.4)]; } }
  ticks.push((t, dt) => { if (life <= 0) return; life -= dt; pmtl.opacity = Math.max(0, life); for (let i = 0; i < PN; i++) { pv[i][1] -= dt * 5; for (let k = 0; k < 3; k++) pp[i * 3 + k] += pv[i][k] * dt; } pg.attributes.position.needsUpdate = true; });

  // ---------- camera: swipe to look around ----------
  let pan = still ? 0 : -4.2, panTo = 0, intro = still ? 0 : 1, lim = 4, camZ = 9, vel = 0;
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false); cam.aspect = w / h; const tall = cam.aspect < .8; cam.fov = tall ? 44 : 36; camZ = tall ? 9.4 : 10.2; cam.updateProjectionMatrix(); const half = Math.tan(cam.fov * Math.PI / 360) * (camZ + 1) * cam.aspect; lim = Math.max(.4, 6.1 - half); cam.position.y = tall ? 2.25 : 2.7; }
  new ResizeObserver(size).observe(canvas); size();
  const ray = new T.Raycaster(), m2 = new T.Vector2(); let down = null;
  const norm = e => { const b = canvas.getBoundingClientRect(); return m2.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)); };
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, pan: panTo, moved: false }; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { const n = norm(e); aim.set(T.MathUtils.clamp(n.x - pan * -.12, -1, 1), T.MathUtils.clamp(n.y - .15, -1, 1)); if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 9) down.moved = true; if (down.moved) { intro = 0; panTo = T.MathUtils.clamp(down.pan - dx * .011, -lim, lim); } });
  canvas.addEventListener('pointercancel', () => down = null);
  canvas.addEventListener('pointerup', e => { const d0 = down; down = null; if (!d0 || d0.moved) return; ray.setFromCamera(norm(e), cam); const hit = ray.intersectObjects(tappable, true)[0]; if (!hit) return; let o = hit.object; while (o && !o.userData.tap) o = o.parent; if (!o) return; const res = o.userData.tap.fn(hit); if (res !== false) { if (o.userData.tap.name !== 'orb' && o.userData.tap.name !== 'tree') sparkle(hit.point.x, hit.point.y, hit.point.z + .2); onTap(o.userData.tap.name); } });

  const timer = new T.Timer(); let slow = 0, frames = 0;
  renderer.setAnimationLoop(now => { timer.update(now); const raw = timer.getDelta(), dt = Math.min(.05, raw), t = timer.getElapsed(); pan += (panTo - pan) * (1 - Math.exp(-Math.min(raw, .3) * (intro ? 1.5 : 7))); pan = T.MathUtils.clamp(pan, -Math.max(lim, 4.2), Math.max(lim, 4.2)); cam.position.x = pan; cam.position.z = camZ; cam.lookAt(pan * .97, cam.aspect < .8 ? 2.2 : 2.15, 0); for (const f of ticks) f(t, dt); renderer.render(scene, cam);
    // slower phones: drop sharpness before dropping smoothness
    if (++frames > 60 && frames < 400) { slow += timer.getDelta() > .034 ? 1 : 0; if (frames === 399 && slow > 170) { renderer.setPixelRatio(1); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); } } });

  return { lookAt: x => { intro = 0; panTo = T.MathUtils.clamp(x, -lim, lim); }, flySleigh: () => { fly = 0; }, jolly: () => { jolly = 1.7; }, wave: () => { wave = 1.8; }, facePlayer: () => aim.set(0, 0) };
}
