// The drawing table: color a picture or draw her own, add stamps, then show it to Santa.
const S = 640, INK = '#3a1712', COLORS = ['#d8283a', '#ee7d24', '#f2c230', '#3f9a45', '#2f7fc0', '#8552c4', '#f48fb8', '#8a5a36', '#1b1512', '#ffffff'], NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'Brown', 'Black', 'White'], STAMPS = ['⭐', '❄️', '❤️', '🎄', '🔔', '🍬'];
// Pictures to color in, drawn with simple lines. The last one is a blank page.
const ball = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); };
const PAGES = [
  ['a Christmas tree', 'tree', g => { g.moveTo(320, 70); for (const [x, y] of [[420, 220], [375, 220], [470, 360], [410, 360], [530, 520], [110, 520], [230, 360], [170, 360], [265, 220], [220, 220]]) g.lineTo(x, y); g.closePath(); g.rect(275, 520, 90, 70); for (const [x, y] of [[320, 180], [270, 310], [370, 320], [210, 460], [320, 440], [430, 465]]) ball(g, x, y, 20); ball(g, 320, 62, 24); }],
  ['a snowman', 'snowman', g => { ball(g, 320, 455, 140); ball(g, 320, 235, 95); g.rect(235, 120, 170, 24); g.rect(265, 34, 110, 86); ball(g, 288, 215, 8); ball(g, 352, 215, 8); g.moveTo(320, 240); g.lineTo(400, 256); g.lineTo(320, 264); g.closePath(); g.moveTo(275, 280); g.quadraticCurveTo(320, 312, 365, 280); for (const y of [395, 450, 505]) ball(g, 320, y, 12); g.moveTo(190, 410); g.lineTo(70, 320); g.moveTo(450, 410); g.lineTo(570, 320); }],
  ['a Christmas stocking', 'stocking', g => { g.rect(225, 80, 210, 90); g.moveTo(245, 170); g.lineTo(245, 375); g.quadraticCurveTo(130, 420, 125, 490); g.quadraticCurveTo(130, 570, 225, 565); g.lineTo(335, 540); g.quadraticCurveTo(415, 510, 415, 420); g.lineTo(415, 170); g.moveTo(415, 400); g.quadraticCurveTo(330, 390, 335, 540); g.moveTo(205, 400); g.quadraticCurveTo(260, 470, 225, 565); for (const [x, y] of [[300, 240], [360, 300], [300, 350]]) ball(g, x, y, 22); }],
  ['a present with a bow', 'present', g => { g.rect(130, 270, 380, 300); g.rect(105, 200, 430, 80); g.rect(280, 200, 80, 370); g.moveTo(320, 200); g.bezierCurveTo(250, 40, 110, 70, 160, 150); g.bezierCurveTo(180, 190, 260, 195, 320, 200); g.bezierCurveTo(390, 40, 530, 70, 480, 150); g.bezierCurveTo(460, 190, 380, 195, 320, 200); }],
  ['a reindeer', 'reindeer', g => { g.moveTo(435, 330); g.ellipse(320, 345, 115, 150, 0, 0, 7); ball(g, 320, 420, 42); ball(g, 272, 300, 15); ball(g, 368, 300, 15); for (const k of [-1, 1]) { const x = v => 320 + k * v; g.moveTo(x(60), 218); g.quadraticCurveTo(x(95), 130, x(80), 60); g.moveTo(x(80), 150); g.quadraticCurveTo(x(140), 140, x(165), 80); g.moveTo(x(105), 260); g.quadraticCurveTo(x(190), 200, x(215), 250); g.quadraticCurveTo(x(190), 310, x(115), 305); } }],
  ['a gingerbread man', 'gingerbread', g => { ball(g, 320, 150, 92); g.moveTo(262, 222); g.lineTo(140, 235); g.quadraticCurveTo(85, 270, 135, 310); g.lineTo(245, 320); g.lineTo(205, 510); g.quadraticCurveTo(215, 570, 275, 545); g.lineTo(320, 430); g.lineTo(365, 545); g.quadraticCurveTo(425, 570, 435, 510); g.lineTo(395, 320); g.lineTo(505, 310); g.quadraticCurveTo(555, 270, 500, 235); g.lineTo(378, 222); ball(g, 288, 135, 9); ball(g, 352, 135, 9); g.moveTo(280, 178); g.quadraticCurveTo(320, 210, 360, 178); for (const y of [275, 325, 375]) ball(g, 320, y, 14); }],
  ['a penguin', 'penguin', g => { g.moveTo(475, 340); g.ellipse(320, 340, 155, 225, 0, 0, 7); g.moveTo(425, 385); g.ellipse(320, 385, 105, 160, 0, 0, 7); ball(g, 275, 205, 14); ball(g, 365, 205, 14); g.moveTo(290, 238); g.lineTo(350, 238); g.lineTo(320, 280); g.closePath(); for (const k of [-1, 1]) { g.moveTo(320 + k * 148, 280); g.quadraticCurveTo(320 + k * 235, 350, 320 + k * 195, 450); g.quadraticCurveTo(320 + k * 160, 430, 320 + k * 150, 400); g.moveTo(320 + k * 120, 575); g.ellipse(320 + k * 70, 575, 50, 22, 0, 0, 7); } }],
  ['a bell', 'bell', g => { g.moveTo(320, 90); g.bezierCurveTo(170, 100, 200, 330, 130, 470); g.lineTo(510, 470); g.bezierCurveTo(440, 330, 470, 100, 320, 90); ball(g, 320, 72, 24); ball(g, 320, 510, 42); g.moveTo(178, 350); g.quadraticCurveTo(320, 390, 462, 350); g.moveTo(158, 410); g.quadraticCurveTo(320, 450, 482, 410); }],
  ['', 'blank', () => {}],
];

// Which color she used most, read from the paper itself. Santa talks about it.
const rgb = COLORS.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
function mainColor(paper) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.drawImage(paper, 0, 0, 64, 64); const d = q.getImageData(0, 0, 64, 64).data, n = rgb.map(() => 0);
  for (let i = 0; i < d.length; i += 4) { let best = 0, far = 1e9; rgb.forEach((p, k) => { const e = (p[0] - d[i]) ** 2 + (p[1] - d[i + 1]) ** 2 + (p[2] - d[i + 2]) ** 2; if (e < far) { far = e; best = k; } }); n[best]++; }
  const ink = n.slice(0, 9), all = ink.reduce((a, b) => a + b, 0); if (all < 6) return 'white'; return ink.filter(v => v > all * .1).length > 3 ? 'many' : NAMES[ink.indexOf(Math.max(...ink))].toLowerCase();
}

export function createDraw({ onShow, sound }) {
  const $ = s => document.querySelector(s), box = $('#draw'), paper = $('#paper'), g = paper.getContext('2d', { willReadFrequently: true }), over = $('#outline'), o = over.getContext('2d'); let color = COLORS[0], stamp = '', page = null, undo = [], marks = 0; const down = new Map();
  for (const c of [paper, over]) c.width = c.height = S;
  function fresh() {
    const left = PAGES.filter(p => p !== page); page = left[Math.random() * left.length | 0]; undo = []; marks = 0; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); o.clearRect(0, 0, S, S); o.lineWidth = 9; o.lineJoin = o.lineCap = 'round'; o.strokeStyle = INK; o.beginPath(); page[2](o); o.stroke();
    over.setAttribute('aria-label', page[0] ? `Color in ${page[0]}` : 'A blank page. Draw anything you like');
  }
  const tools = [];
  const tool = (parent, label, look, use) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', label); look(b); b.onclick = () => { use(); tools.forEach(t => t.setAttribute('aria-pressed', t === b)); sound(700 + tools.indexOf(b) * 45); }; b.setAttribute('aria-pressed', !tools.length); tools.push(b); parent.append(b); };
  COLORS.forEach((c, i) => tool($('#paints'), NAMES[i], b => b.style.background = c, () => { color = c; stamp = ''; }));
  STAMPS.forEach((s, i) => tool($('#stamps'), ['Star', 'Snowflake', 'Heart', 'Tree', 'Bell', 'Candy'][i] + ' stamp', b => b.textContent = s, () => stamp = s));
  const at = e => { const r = over.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * S, (e.clientY - r.top) / r.height * S]; };
  over.onpointerdown = e => {
    e.preventDefault(); over.setPointerCapture(e.pointerId); const [x, y] = at(e); if (!down.size) { undo.push(g.getImageData(0, 0, S, S)); if (undo.length > 8) undo.shift(); marks++; }
    if (stamp) { g.save(); g.translate(x, y); g.rotate(Math.random() * .6 - .3); g.font = '96px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(stamp, 0, 6); g.restore(); sound(1200); down.set(e.pointerId, null); return; }
    down.set(e.pointerId, [x, y]); stroke(x, y, x + .1, y);
  };
  const stroke = (x, y, X, Y) => { g.strokeStyle = color; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
  over.onpointermove = e => { const p = down.get(e.pointerId); if (!p) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = at(q); stroke(p[0], p[1], x, y); p[0] = x; p[1] = y; } };
  over.onpointerup = over.onpointercancel = e => down.delete(e.pointerId);
  $('#undo').onclick = () => { const u = undo.pop(); if (u) { g.putImageData(u, 0, 0); marks = Math.max(0, marks - 1); sound(400); } };
  $('#newPage').onclick = () => { fresh(); sound(900); }; $('#closeDraw').onclick = () => box.close();
  $('#showDraw').onclick = () => { const c = document.createElement('canvas'); c.width = c.height = 448; const q = c.getContext('2d'); q.drawImage(paper, 0, 0, 448, 448); q.drawImage(over, 0, 0, 448, 448); box.close(); onShow({ url: c.toDataURL('image/jpeg', .8), page: page[1], color: mainColor(paper), drew: marks > 0 }); };
  return { open() { if (!page) fresh(); box.showModal(); }, fresh };
}
