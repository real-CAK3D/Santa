// Santa's room in 3D. Everything is built from shapes here: no downloaded models.
import * as T from './vendor/three.js';
import { C, R, still, mat, velvet, mesh, ball, box, canvasTex, fluff, ring, gold, blush, toys, makeElf, makeDeer, makeSparkle, snowMat, pictureFrame, chatter } from './kit.js';
import { createShelf } from './shelf.js';
import { addFun } from './fun.js';
import { createShop } from './shop.js';
import { createKitchen } from './kitchen.js';
import { createStable, createPacking, createRide } from './games.js';
import { createTree, roomTree } from './tree.js';
import { createSnow, createMatch, createBells, createSlide, createDress } from './play.js';
import { createBake } from './bake.js';
import { bigChair, createCozy } from './cozy.js';
import { PLAIN, outfit, makeCoat, paintHair, wardrobe } from './wardrobe.js';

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
  snowG.setAttribute('position', new T.BufferAttribute(sp, 3)); win.add(new T.Points(snowG, snowMat(.06)));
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
  const santa = new T.Group(); santa.position.set(0, 0, .15); scene.add(santa); bigChair(scene); chatter.level = level;
  const red = velvet(C.coat), fur = mat(C.fur, 1, { emissive: 0x3a332c }), skin = new T.MeshPhysicalMaterial({ color: C.skin, roughness: .55, sheen: .5, sheenColor: new T.Color(0xff9a80), sheenRoughness: .6 });
  const coat = mesh(new T.LatheGeometry([[.02, .55], [.9, .55], [1.06, .72], [1.1, .95], [1.0, 1.4], [.78, 1.85], [.5, 2.15], [.02, 2.25]].map(p => new T.Vector2(...p)), 44), red, 0, 0, 0, santa); coat.scale.z = .88;
  // legs, bent over the edge of the seat
  const clothes = [coat]; for (const k of [-1, 1]) { const th = mesh(new T.CapsuleGeometry(.3, .6, 8, 20), red, k * .44, .8, .78, santa); th.rotation.x = Math.PI / 2 - .08; const shin = mesh(new T.CapsuleGeometry(.23, .34, 8, 18), red, k * .47, .56, 1.16, santa); clothes.push(th, shin); fluff([...ring(.25, .25, .4, 40, .02), ...ring(.25, .25, .46, 40, .02)].map(p => new T.Vector3(p.x + k * .47, p.y, p.z + 1.16)), .06, fur, santa); }
  fluff(Array.from({ length: 90 }, (_, i) => { const y = 1.4 + i / 90 * .45, r = y < .95 ? 1.1 : 1.1 - (y - .95) * .36; return new T.Vector3(R(-.08, .08), y, r * .88 + R(-.02, .04)); }), .07, fur, santa);
  const belt = mesh(new T.CylinderGeometry(1.1, 1.12, .2, 44, 1, true), new T.MeshPhysicalMaterial({ color: 0x17100c, roughness: .35, clearcoat: .6, side: T.DoubleSide }), 0, 1.2, 0, santa); belt.scale.set(.965, 1, .88);
  for (const [w, h, x, y] of [[.5, .07, 0, .17], [.5, .07, 0, -.17], [.07, .4, -.22, 0], [.07, .4, .22, 0]]) box(w * .86, h * .86, .07, gold, x * .86, 1.2 + y * .86, .97, santa);
  const boot = new T.MeshPhysicalMaterial({ color: 0x120d0b, roughness: .3, clearcoat: .7 }); for (const x of [-.45, .45]) { const b = ball(.34, boot, x * 1.05, .2, 1.3, santa); b.scale.set(.95, .68, 1.45); }

  const head = new T.Group(); head.position.set(0, 2.55, .12); santa.add(head);
  const face = ball(.56, skin, 0, 0, 0, head); face.scale.set(1, 1.04, .94);
  for (const x of [-.31, .31]) { const c = ball(.15, blush, x, -.07, .4, head); c.scale.z = .55; c.castShadow = false; }
  ball(.125, new T.MeshPhysicalMaterial({ color: 0xe58a70, roughness: .45, sheen: .5 }), 0, -.02, .57, head);
  for (const x of [-.56, .56]) ball(.12, skin, x, -.02, 0, head);
  const eyes = [], lids = []; for (const x of [-.2, .2]) { const e = new T.Group(); e.position.set(x, .13, .435); head.add(e); ball(.098, new T.MeshPhysicalMaterial({ color: 0xfffdf8, roughness: .12, clearcoat: 1 }), 0, 0, 0, e);
    const look = new T.Group(); e.add(look); const iris = mesh(new T.CircleGeometry(.054, 28), mat(0x3f7fb5, .3), 0, 0, .096, look); const pupil = mesh(new T.CircleGeometry(.028, 22), new T.MeshBasicMaterial({ color: 0x050505 }), 0, 0, .1, look); const glint = mesh(new T.CircleGeometry(.012, 12), new T.MeshBasicMaterial({ color: 0xffffff }), .018, .02, .103, look); [iris, pupil, glint].forEach(o => o.castShadow = false); eyes.push(look);
    const lid = mesh(new T.SphereGeometry(.108, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin, 0, 0, 0, e); lid.rotation.x = -.55; lid.castShadow = false; lids.push(lid);
    const brow = Array.from({ length: 22 }, (_, i) => new T.Vector3(x + (i / 21 - .5) * .26, .275 + Math.sin(i / 21 * Math.PI) * .075 + R(-.01, .01), .525 - Math.abs(x + (i / 21 - .5) * .26) * .28)); fluff(brow, .036, fur, head); }
  const specs = []; const wire = mat(C.gold, .2, { metalness: 1 }); for (const x of [-.2, .2]) { const g = mesh(new T.TorusGeometry(.135, .011, 8, 36), wire, x, .07, .58, head); g.scale.y = .8; specs.push(g); } specs.push(mesh(new T.TorusGeometry(.065, .01, 6, 16, Math.PI), wire, 0, .075, .6, head));
  // beard: rows of curls hanging from cheek to cheek
  const beard = new T.Group(); head.add(beard); const curls = [];
  for (let r = 0; r < 11; r++) { const v = r / 10, w = .56 * Math.cos(v * 1.28) + .03, n = Math.round(34 - v * 20); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2.75 * (1 - v * .12); if (r < 3 && Math.abs(a) < .62) continue; curls.push(new T.Vector3(Math.sin(a) * w + R(-.02, .02), -.14 - v * .86 + R(-.03, .03), Math.cos(a) * (.5 - v * .04) + .05 + v * .08 + R(-.02, .03))); } }
  const coreM = fur.clone(), whiskers = [fluff(curls, .083, fur, beard)]; const core = ball(.46, coreM, 0, -.5, .1, beard); core.scale.set(.95, .95, .78);
  const mouth = new T.Group(); mouth.position.set(0, -.285, .545); head.add(mouth);
  const smile = mesh(new T.TorusGeometry(.13, .02, 8, 24, Math.PI * .8), mat(0x9c3a36, .5), 0, .1, .03, mouth); smile.rotation.z = Math.PI * 1.1; const lips = ball(.125, mat(0xb04a44, .5), 0, 0, 0, mouth); lips.scale.set(1.05, .42, .35); const hole = ball(.105, new T.MeshBasicMaterial({ color: 0x2a0808 }), 0, 0, .022, mouth); hole.scale.set(1, .2, .3); const tongue = ball(.06, mat(0xd0655f, .4), 0, -.015, .045, mouth); tongue.scale.set(1, .1, .25);
  const tache = new T.Group(); tache.position.set(0, -.16, .56); head.add(tache);
  for (const s of [-1, 1]) whiskers.push(fluff(Array.from({ length: 46 }, (_, i) => { const u = i / 45; return new T.Vector3(s * (.03 + u * .36), -.005 - Math.sin(u * 2.6) * .06 + u * .03 + R(-.03, .03) * (1 - u * .6), .03 - u * u * .2 + R(-.02, .02)); }), .052, fur, tache));
  // hat that flops to one side
  const hat = new T.Group(); hat.position.y = .43; hat.rotation.x = -.24; head.add(hat);
  const hg = new T.CylinderGeometry(.05, .58, 1.25, 36, 14, true); hg.translate(0, .62, 0); const hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i) / 1.25, k = y * y; hp.setX(i, hp.getX(i) + k * .72); hp.setY(i, hp.getY(i) - k * k * .68); } hg.computeVertexNormals(); const hc = mesh(hg, velvet(C.coat), 0, 0, 0, hat); hc.material.side = T.DoubleSide;
  fluff([...ring(.57, .54, .02, 80, .03), ...ring(.58, .55, .11, 80, .03)], .085, fur, hat);
  const pom = new T.Group(); pom.position.set(.76, .5, 0); hat.add(pom); fluff(Array.from({ length: 70 }, () => new T.Vector3().randomDirection().multiplyScalar(.1)), .07, fur, pom);
  const arms = []; for (const s of [-1, 1]) { const a = new T.Group(); a.position.set(s * .78, 1.82, .1); santa.add(a); const up = mesh(new T.CapsuleGeometry(.25, .72, 6, 18), red, 0, -.42, 0, a); up.castShadow = true; clothes.push(up);
    fluff([...ring(.25, .25, -.88, 40, .02), ...ring(.25, .25, -.96, 40, .02)], .065, fur, a); const m = ball(.23, velvet(0x1c4a34), 0, -1.12, 0, a); m.scale.set(.9, 1.1, .8); const th = ball(.1, velvet(0x1c4a34), -s * .18, -1.06, .06, a); th.scale.y = 1.4; a.rotation.set(-.55, 0, s * .4); arms.push(a); }
  const mood = { left: 0, right: 0, tip: 0, chew: 0 };
  let wave = 0, jolly = 0, nod = 0, sq = 0, blinkAt = 2; const gaze = new T.Vector2(), aim = new T.Vector2();
  ticks.push((t, dt) => {
    mood.chew = Math.max(0, mood.chew - dt); const l = Math.max(level(), mood.chew > 0 ? .22 + .2 * Math.sin(t * 15) : 0); sq += (l - sq) * Math.min(1, dt * 22); wave = Math.max(0, wave - dt); jolly = Math.max(0, jolly - dt); nod = Math.max(0, nod - dt);
    hole.scale.y = .2 + sq * .95; lips.scale.y = .42 + sq * .72; tongue.scale.y = .1 + sq * .35; mouth.position.y = -.285 - sq * .035; tache.position.y = -.16 + sq * .014; beard.position.y = -sq * .045; beard.rotation.x = sq * .05;
    const laugh = jolly > 0 ? Math.sin(t * 17) * .02 : 0; coat.scale.y = 1 + Math.sin(t * 1.5) * .008 + laugh; head.position.y = 2.55 + Math.sin(t * 1.5) * .012 + laugh * 1.6;
    gaze.lerp(aim, Math.min(1, dt * 5)); head.rotation.y = gaze.x * .38 + Math.sin(t * .6) * .035; head.rotation.x = -gaze.y * .16 + sq * -.05 + (nod > 0 ? Math.sin(t * 9) * .09 : 0) - mood.tip * .16; head.rotation.z = Math.sin(t * .8) * .025; eyes.forEach(e => e.rotation.set(-gaze.y * .25, gaze.x * .4, 0));
    blinkAt -= dt; if (blinkAt < -.14) blinkAt = R(1.8, 5); const shut = blinkAt < 0 ? Math.sin(-blinkAt / .14 * Math.PI) : 0; lids.forEach(o => o.rotation.x = -.55 + shut * 1.35);
    pom.rotation.z = Math.sin(t * 2) * .1 + laugh * 4; const w = Math.min(1, wave * 2); const aimArm = (a, k, use, z, x) => { a.rotation.z += (T.MathUtils.lerp(z, -k * .5, use) - a.rotation.z) * Math.min(1, dt * 9); a.rotation.x += (T.MathUtils.lerp(x, -2.05, use) - a.rotation.x) * Math.min(1, dt * 9); }; aimArm(arms[1], 1, mood.right, w ? 2.45 + Math.sin(t * 9) * .25 : .4, -.55); aimArm(arms[0], -1, mood.left, -.4, -.55 - Math.min(.3, level()) * .9);
  });
  tap(santa, 'santa', () => { jolly = 1.7; wave = 1.7; });
  // He keeps on whatever she dressed him in. Each time the app opens he is back in his red suit.
  const { coatM, setCoat } = makeCoat(), hd = new T.Group(), neckwear = new T.Group(); hd.scale.setScalar(1.33); head.add(hd); neckwear.scale.setScalar(1.32); neckwear.position.set(0, -.52, .02); santa.add(neckwear); let worn = '', extras = null; const usual = specs;
  function wear() { const now = JSON.stringify(outfit); if (now === worn) return false; const first = !worn, plain = now === JSON.stringify(PLAIN); worn = now; if (first && plain) return false; extras ??= wardrobe({ hd, S: neckwear, ticks }); setCoat(outfit.coat); clothes.forEach(o => o.material = outfit.coat ? coatM : red); paintHair(whiskers, outfit.beard); coreM.color.set([0xfffaf0, 0xff9ccb, 0x7cc4ff, 0x8be08b, 0xc79bff, 0xffc25a, 0xffe066][outfit.beard]);
    for (const key of ['hat', 'eyes', 'neck']) extras[key].forEach((g, i) => g.visible = i === outfit[key]); extras.hat[0].visible = false; extras.eyes[1].visible = false; hat.visible = !outfit.hat; usual.forEach(o => o.visible = outfit.eyes === 1); return !plain; }

  // ---------- tree ----------
  const tree = new T.Group(); tree.position.set(3, 0, -1.1); scene.add(tree); mesh(new T.CylinderGeometry(.16, .22, .6, 12), mat(0x4a2b17, 1), 0, .3, 0, tree);
  const needle = new T.ConeGeometry(.055, .46, 5); needle.translate(0, .2, 0); const N = 1500, nd = new T.InstancedMesh(needle, mat(0xffffff, .85), N), d = new T.Object3D(), tint = new T.Color();
  const treeR = y => (1.28 * (1 - (y - .45) / 3.75)) * (.84 + .16 * (1 - ((y * 1.9) % 1)));
  for (let i = 0; i < N; i++) { const u = 1 - Math.sqrt(1 - Math.random()), y = .45 + u * 3.6, a = R(0, 6.283), r = treeR(y) * R(.72, 1); d.position.set(Math.cos(a) * r * .86, y, Math.sin(a) * r * .86); d.rotation.set(0, -a, -1.95 + R(-.25, .25), 'YXZ'); d.scale.setScalar(R(.7, 1.25)); d.updateMatrix(); nd.setMatrixAt(i, d.matrix); nd.setColorAt(i, tint.setHSL(.39 + R(-.02, .02), .62, R(.035, .1))); } nd.castShadow = nd.receiveShadow = true; tree.add(nd);
  const skin2 = mesh(new T.ConeGeometry(1.08, 3.7, 28), mat(0x0e3323, 1), 0, 2.2, 0, tree);
  const LN = 80, lg = new T.InstancedMesh(new T.SphereGeometry(.042, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), LN), hues = [0xffc861, 0xff4d4d, 0x5fd0ff, 0x7dff9a]; for (let i = 0; i < LN; i++) { const u = i / LN, y = .65 + u * 3.2, a = u * 34, r = treeR(y) * .99; d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix(); lg.setMatrixAt(i, d.matrix); lg.setColorAt(i, tint.set(hues[i % 4])); } tree.add(lg);
  const treeGlow = new T.PointLight(0xffd08a, 5, 5); treeGlow.position.set(2.4, 2.2, .6); scene.add(treeGlow); let tw = 0; ticks.push((t) => { if (t - tw < .12) return; tw = t; for (let i = 0; i < LN; i++) lg.setColorAt(i, tint.set(hues[i % 4]).multiplyScalar(.35 + .95 * Math.max(0, Math.sin(t * 2.2 + (i % 4) * 1.57)))); lg.instanceColor.needsUpdate = true; });
  const starShape = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .13 : .31; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const star = mesh(new T.ExtrudeGeometry(starShape, { depth: .07, bevelSize: .02, bevelThickness: .03 }), new T.MeshStandardMaterial({ color: 0xffd36a, metalness: .7, roughness: .25, emissive: 0xffa928, emissiveIntensity: .7 }), 0, 4.35, 0, tree); ticks.push(t => star.rotation.y = Math.sin(t * .7) * .5);
  // It wears whatever she put on her own Christmas tree. Tapping it hangs one more.
  const mine = roomTree({ tree, radius: treeR, ticks, plain: (lights, top) => { lg.visible = lights; star.visible = top; } });
  tap(tree, 'tree', hit => { const p = tree.worldToLocal(hit.point.clone()); mine.add(Math.atan2(p.z, p.x), p.y); });

  // ---------- presents ----------
  [[2.2, .38, .5, 0xc21f35, 0xf4dfae, .2], [3.0, .5, .58, 0x1d5a3a, 0xd23b47, -.2], [3.8, .38, .48, 0x2c5f94, 0xf1f1f1, .35]].forEach(([x, z, s, a, b, ry], i) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const pa = mat(a, .42), rib = new T.MeshPhysicalMaterial({ color: b, roughness: .3, sheen: 1 });
    box(s, s * .8, s, pa, 0, s * .4, 0, g); box(s * .16, s * .81, s * 1.01, rib, 0, s * .4, 0, g); box(s * 1.01, s * .81, s * .16, rib, 0, s * .4, 0, g); const toy = new T.Group(); toy.visible = false; g.add(toy); toys[i](toy);
    const lid = new T.Group(); lid.position.set(0, s * .8, -s * .5); g.add(lid); box(s * 1.1, s * .18, s * 1.1, pa, 0, s * .09, s * .5, lid); box(s * .17, s * .19, s * 1.11, rib, 0, s * .09, s * .5, lid); box(s * 1.11, s * .19, s * .17, rib, 0, s * .09, s * .5, lid); for (const k of [-1, 1]) { const l = mesh(new T.TorusGeometry(s * .13, s * .045, 10, 22), rib, k * s * .13, s * .27, s * .5, lid); l.rotation.y = k * .5; l.scale.y = .75; }
    let open = 0, want = 0; ticks.push((t, dt) => { open += (want - open) * Math.min(1, dt * 6); lid.rotation.x = -open * 1.9; toy.visible = open > .08; toy.position.y = s * .25 + open * s * .75 + Math.sin(t * 3) * .03 * open; toy.rotation.y = t * 1.2; toy.scale.setScalar(.35 + open * .85); }); tap(g, 'present', () => { want = want ? 0 : 1; if (want) sparkle(g.position.x, s * 1.3, z); return !!want; }); });

  // ---------- elves ----------
  [[-1.55, 1.25, .82], [1.45, 1.4, .76], [-3.1, .5, .88]].forEach(([x, z, s], i) => { const { g: e, hd, arms: ea } = makeElf(i); e.position.set(x, 0, z); e.scale.setScalar(s); e.rotation.y = -x * .16; scene.add(e);
    let hop = 0; const ph = R(0, 6); ticks.push((t, dt) => { hop = Math.max(0, hop - dt); const u = 1 - hop / .9; e.position.y = hop ? Math.abs(Math.sin(u * Math.PI * 2)) * .55 * (1.2 - u) : 0; e.rotation.y = -x * .16 + (hop ? u * Math.PI * 2 : 0); hd.rotation.z = Math.sin(t * 1.6 + ph) * .07; hd.rotation.y = Math.sin(t * .7 + ph) * .25;
      // now and then each elf gives a little wave
      const hi = hop > 0 || (t * .35 + ph) % 5 < .55; ea.forEach((a, k) => { const s2 = k ? 1 : -1, to = (hop > 0 || k === 1) && hi ? s2 * (2.5 + Math.sin(t * 12) * .25) : s2 * .75; a.rotation.z += (to - a.rotation.z) * Math.min(1, dt * 9); }); }); tap(e, 'elf', () => { hop = .9; }); });

  // ---------- Rudolph ----------
  const { g: deer, head: dh, nose, light: nl } = makeDeer(); deer.position.set(-4.7, 0, -.5); deer.rotation.y = .75; scene.add(deer);
  let glow = 0; ticks.push((t, dt) => { glow = Math.max(0, glow - dt * .6); const g = .6 + Math.sin(t * 2) * .2 + glow * 1.6; nose.material.emissiveIntensity = g; nl.intensity = g * 1.1; dh.rotation.x = Math.sin(t * .9) * .06 + (glow > 0 ? Math.sin(t * 10) * .12 : 0); dh.rotation.y = Math.sin(t * .5) * .2; }); tap(deer, 'reindeer', () => { glow = 1; });

  // ---------- garland, lights over the room ----------
  const gp = []; for (let i = 0; i <= 260; i++) { const u = i / 260, x = -8 + u * 16; gp.push(new T.Vector3(x, 5.15 - Math.abs(Math.sin(u * Math.PI * 6)) * .42 + R(-.05, .05), -2.4 + R(-.05, .06))); } fluff(gp, .12, mat(0x1d5a3a, 1), scene); for (let i = 6; i < 260; i += 11) { const b = new T.Mesh(new T.SphereGeometry(.06, 10, 8), new T.MeshBasicMaterial({ color: hues[(i / 11 | 0) % 4], toneMapped: false })); b.position.copy(gp[i]); b.position.z += .13; scene.add(b); }

  // ---------- sparkles ----------
  const sparkle = makeSparkle(scene, ticks);

  // ---------- new toys ----------
  const fun = addFun({ scene, tap, ticks, hearth, onEvent: onTap });
  const cozy = createCozy({ scene, hearth, tap, ticks, santa, mood, mouth, sparkle, onEvent: onTap });

  // ---------- her drawings: one above the fireplace, one in the kitchen, one in the workshop ----------
  const WALLS = { room: [0, 4.05, .2, .92], kitchen: [-1.5, 3.3, -2.45, .92], shop: [-.15, 3.68, -2.78, .88] }, urls = {}, hung = {};
  function hang(where, url) { if (url) urls[where] = url; if (!urls[where] || !places[where]) return; (hung[where] ??= pictureFrame(where === 'room' ? { scene: hearth, tap, ticks } : places[where], ...WALLS[where]))(urls[where]); }

  // ---------- camera: swipe to look around ----------
  let pan = still ? 0 : -4.2, panTo = 0, intro = still ? 0 : 1, lim = 4, camZ = 9, vel = 0;
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false); cam.aspect = w / h; const tall = cam.aspect < .8; cam.fov = tall ? 44 : 36; camZ = tall ? 9.4 : 10.2; cam.updateProjectionMatrix(); const half = Math.tan(cam.fov * Math.PI / 360) * (camZ + 1) * cam.aspect; lim = Math.max(.4, 6.1 - half); cam.position.y = tall ? 2.25 : 2.7; }
  new ResizeObserver(size).observe(canvas); size();
  const seenNow = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; // hidden things can't be tapped
  const ray = new T.Raycaster(), m2 = new T.Vector2(); let down = null;
  const builders = { shop: createShop, kitchen: createKitchen, stable: createStable, pack: createPacking, ride: createRide, bigtree: createTree, snow: createSnow, match: createMatch, bells: createBells, slide: createSlide, dress: createDress, bake: createBake }, places = { room: { scene, ticks, tappable, sparkle, enter: () => { if (wear()) onTap('dressed_room'); else if (mine.refresh()) onTap('roomtree'); } } }, seen = {}, shelf = createShelf({ onEvent: onTap }); let view = 'room', here = places.room;
  const norm = e => { const b = canvas.getBoundingClientRect(); return m2.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)); };
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, pan: panTo, moved: false }; vel = 0; ray.setFromCamera(norm(e), cam); down.elf = shelf.hit(ray); here.steer?.(spot(e, -1.2).x); if (here.paint && !down.elf) { ray.setFromCamera(norm(e), cam); here.paint(ray, true); } if (here.drags && !down.elf) { ray.setFromCamera(norm(e), cam); const h = ray.intersectObjects(here.drags.filter(o => o.visible), true)[0]; let o = h?.object; while (o && !o.userData.drag) o = o.parent; if (o && o.userData.drag.start()) down.held = o.userData.drag; } canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { const n = norm(e); aim.set(T.MathUtils.clamp(n.x - pan * -.12, -1, 1), T.MathUtils.clamp(n.y - .15, -1, 1)); here.steer?.(spot(e, -1.2).x); if (!down) return; if (here.paint) { ray.setFromCamera(norm(e), cam); here.paint(ray, false); return; } const dx = e.clientX - down.x; if (Math.hypot(dx, e.clientY - down.y) > 9) down.moved = true; if (down.held) { if (down.moved) down.held.move(spot(e, down.held.z + .15)); return; } if (down.moved && !here.still) { intro = 0; panTo = T.MathUtils.clamp(down.pan - dx * .011, -lim, lim); } });
  canvas.addEventListener('pointercancel', () => { down?.held?.drop(new T.Vector3(0, -9, 0)); down = null; });
  const spot = (e, z) => { ray.setFromCamera(norm(e), cam); return ray.ray.at((z - ray.ray.origin.z) / ray.ray.direction.z, new T.Vector3()); };
  canvas.addEventListener('pointerup', e => { const d0 = down; down = null; if (!d0) return; if (d0.elf && !d0.moved) return shelf.tap(); if (here.paint) return; if (d0.held) { d0.moved ? d0.held.drop(spot(e, d0.held.z + .15), ray) : d0.held.tap(); return; } if (here.anywhere) { ray.setFromCamera(norm(e), cam); here.anywhere(ray.ray); return; } if (d0.moved) return; ray.setFromCamera(norm(e), cam); const hit = ray.intersectObjects(here.tappable, true).find(h => seenNow(h.object)); if (!hit) return; let o = hit.object; while (o && !o.userData.tap) o = o.parent; if (!o) return; for (let q = hit.object; q; q = q.parent) if (q.userData.elf) chatter.who = q; const res = o.userData.tap.fn(hit); if (res !== false) { if (o.userData.tap.name !== 'orb' && o.userData.tap.name !== 'tree' && o.userData.tap.name !== 'bough') here.sparkle(hit.point.x, hit.point.y, hit.point.z + .2); onTap(o.userData.tap.name); } });

  const timer = new T.Timer(); let slow = 0, frames = 0;
  renderer.setAnimationLoop(now => { timer.update(now); const raw = timer.getDelta(), dt = Math.min(.05, raw), t = timer.getElapsed(); pan += (panTo - pan) * (1 - Math.exp(-Math.min(raw, .3) * (intro ? 1.5 : 7))); pan = T.MathUtils.clamp(pan, -Math.max(lim, 4.2), Math.max(lim, 4.2)); cam.position.x = pan; cam.position.z = camZ; cam.lookAt(pan * .97, cam.aspect < .8 ? 2.2 : 2.15, 0); for (const f of here.ticks) f(t, dt); shelf.tick(t, dt); renderer.render(here.scene, cam);
    // slower phones: drop sharpness before dropping smoothness
    if (++frames > 60 && frames < 400) { slow += timer.getDelta() > .034 ? 1 : 0; if (frames === 399 && slow > 170) { renderer.setPixelRatio(1); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); } } });

  // Going between the rooms. Each is built on the first visit and remembers where she was looking.
  function go(to) { if (to === view) return; here.leave?.(); const fresh = !places[to]; places[to] ??= builders[to]({ environment: scene.environment, onEvent: onTap, level }); if (fresh) hang(to); seen[view] = panTo; view = to; chatter.who = null; here = places[to]; here.enter?.(); shelf.visit(here, to); intro = 0; vel = 0; pan = panTo = T.MathUtils.clamp(seen[to] || 0, -lim, lim); }
  shelf.visit(here, view);
  return { go, hang, shelf, cozy, get here() { return here; }, undress: () => { Object.assign(outfit, PLAIN); wear(); }, get view() { return view; }, stats: () => renderer.info.render, lookAt: x => { if (here.still) return; intro = 0; panTo = T.MathUtils.clamp(x, -lim, lim); }, flySleigh: () => { fly = 0; }, jolly: () => { jolly = 1.7; }, wave: () => { wave = 1.8; }, facePlayer: () => aim.set(0, 0) };
}
