import { createWorld } from './world.js';
import { LINK_ID } from './link.js';
import { createMusic } from './music.js';
import { createDraw } from './draw.js';

const $ = s => document.querySelector(s);
const bubble = $('#bubble'), heard = $('#heard'), dock = $('#dock'), talk = $('#talk');
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- finding Santa ----------
   On the PC itself Santa is right here. On the website, his PC leaves its current address in a small note. */
const away = location.hostname.endsWith('.vercel.app');
let base = '', token = localStorage.getItem('santa-token') || '';
async function findSanta() {
  if (!away) return;
  const r = await fetch(`https://api.github.com/gists/${LINK_ID}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('offline');
  const url = (await r.json()).files?.['santa-link.txt']?.content?.trim() || '';
  if (!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(url)) throw new Error('offline');
  base = url;
}
async function api(path, body) {
  const form = body instanceof FormData, opt = { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token } };
  if (body) { opt.body = form ? body : JSON.stringify(body); if (!form) opt.headers['Content-Type'] = 'application/json'; }
  let r;
  try { r = await fetch(base + path, opt); } catch { throw Object.assign(new Error('offline'), { offline: true }); }
  if (r.status === 401) { token = ''; localStorage.removeItem('santa-token'); showDoor(); }
  if (r.status >= 502) throw Object.assign(new Error('offline'), { offline: true });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(typeof e.detail === 'string' ? e.detail : 'Something went wrong. Try again.'); }
  return r;
}

/* ---------- sound ---------- */
const actx = new (window.AudioContext || window.webkitAudioContext)(), music = createMusic(actx), ear = actx.createAnalyser(); ear.fftSize = 512; ear.connect(actx.destination);
const wave = new Uint8Array(512);
const level = () => { ear.getByteTimeDomainData(wave); let m = 0; for (const v of wave) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, Math.max(0, m - 3) / 45); };
addEventListener('pointerdown', () => actx.resume(), true);
function tone(freq, at = 0, len = .5, vol = .13, type = 'sine', to = freq) {
  const t = actx.currentTime + at, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + len + .05);
}
const bell = (f, at = 0) => { tone(f, at, .9, .12); tone(f * 2.76, at, .45, .04); tone(f * 5.4, at, .2, .02); };
const jingle = () => { for (let i = 0; i < 6; i++) bell(1900 + Math.random() * 500, i * .11); };
const giggle = () => { for (let i = 0; i < 5; i++) tone(760 + Math.random() * 260, i * .1, .09, .1, 'triangle', 1150); };
// Jingle Bells (1857), one note for each ornament tapped
const tune = [329.6, 329.6, 329.6, 329.6, 329.6, 329.6, 329.6, 392, 261.6, 293.7, 329.6, 349.2, 349.2, 349.2, 349.2, 349.2, 329.6, 329.6, 329.6, 329.6, 293.7, 293.7, 329.6, 293.7, 392]; let note = 0;
// The music goes quiet while Santa talks and silent while he listens, so he only hears her.
let musicOn = localStorage.getItem('santa-music') !== 'off';
const noteBtn = $('#music');
function setMusic(on) { musicOn = on; localStorage.setItem('santa-music', on ? 'on' : 'off'); noteBtn.setAttribute('aria-pressed', on); noteBtn.setAttribute('aria-label', on ? 'Turn the music off' : 'Turn the music on'); on ? music.start() : music.stop(); }
noteBtn.onclick = () => setMusic(!musicOn);
document.addEventListener('visibilitychange', () => document.hidden ? actx.suspend() : actx.resume());
const nextNote = () => bell(tune[note++ % tune.length] * 2);

/* ---------- Santa talking ---------- */
let who = { name: '', lines: {} }, history = [], busy = false, ready = false, hideTimer, playing = null;
// No music behind the bells, so she can hear her own song.
const bed = () => world.view === 'bells' ? 0 : 1;
const setBusy = b => { busy = b; music.set(b ? .3 * bed() : bed()); dock.classList.toggle('busy', b); };
function show(text, linger) { clearTimeout(hideTimer); bubble.hidden = !text; bubble.textContent = text.replace(/\[(laugh|chuckle)\]\s*/gi, ''); if (linger) hideTimer = setTimeout(() => bubble.hidden = true, linger); }
const voices = new Map();
function voice(text) {
  if (!voices.has(text)) { const p = api('/api/speak', { text }).then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b)); voices.set(text, p); p.catch(() => voices.delete(text)); if (voices.size > 60) voices.delete(voices.keys().next().value); }
  return voices.get(text);
}
const play = buf => new Promise(done => { const s = actx.createBufferSource(); s.buffer = buf; s.connect(ear); s.onended = done; playing = s; s.start(); setTimeout(done, buf.duration * 1000 + 1500); });
async function say(parts) {
  let chain = Promise.resolve(); const jobs = parts.map(p => { const j = chain.then(() => voice(p)); chain = j.catch(() => {}); return j; });
  jobs.forEach(j => j.catch(() => {}));
  for (let i = 0; i < parts.length; i++) { const buf = await jobs[i]; show(parts[i]); if (/^ho ho ho/i.test(parts[i])) world.jolly(); await play(buf); }
  show(parts.at(-1) || '', 2500);
}
function trouble(e) {
  if (e.offline || e.message === 'offline') { ready = false; show('Santa is napping! You can still play in his room.', 6000); retrySoon(); }
  else show(e.message, 6000);
}
async function turn(fn) { if (busy) return; if (!ready) { show('Santa is napping! You can still play in his room.', 4000); return; } setBusy(true); world.facePlayer(); try { await fn(); } catch (e) { trouble(e); } finally { setBusy(false); } }
// Santa knows many versions of every line. This picks one she hasn't heard, and remembers it for next time.
let saidBefore = {}; try { saidBefore = JSON.parse(localStorage.getItem('santa-said')) || {}; } catch { /* start fresh */ }
const one = a => a[Math.random() * a.length | 0];
function unheard(key, all, id = v => v.join(' ')) {
  if (!all.length) return undefined; let used = Array.isArray(saidBefore[key]) ? saidBefore[key] : [], left = all.filter(v => !used.includes(id(v)));
  if (!left.length) { used = used.slice(-1); left = all.filter(v => !used.includes(id(v))); if (!left.length) left = all; }
  const v = one(left); saidBefore[key] = [...used, id(v)]; localStorage.setItem('santa-said', JSON.stringify(saidBefore)); return v;
}
const line = key => unheard(key, who.lines[key] || []) || [];
// For lines that must start instantly: the next one is always loaded ahead.
const ahead = {}, load = key => { ahead[key] = line(key); ahead[key].forEach(s => voice(s).catch(() => {})); };
const instant = key => { if (!ahead[key]?.length) load(key); const v = ahead[key]; load(key); return v; };
const localNow = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
// Santa's sentences arrive one by one while he is still thinking of the rest.
async function* sentences(r) {
  const read = r.body.getReader(), dec = new TextDecoder(); let buf = '';
  for (;;) { const { value, done } = await read.read(); if (done) return; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf('\n\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); if (l.startsWith('data: ')) yield JSON.parse(l.slice(6)); } }
}
const ponder = () => instant('think');
async function answer(message, { cover, path = '/api/chat', body } = {}) {
  const parts = []; let ended = false, failed = null, ring = () => {};
  (async () => { try { for await (const s of sentences(await api(path, body || { message, history, now: localNow() }))) { parts.push(s); voice(s).catch(() => {}); ring(); } } catch (e) { failed = e; } ended = true; ring(); })();
  cover ??= say(ponder()); await cover.catch(() => {}); show('…'); let i = 0, filled = false;
  for (;;) {
    if (i < parts.length) {
      const job = voice(parts[i]);
      // Still recording? Fill a long silence with one more short line.
      if (!i && !filled && await Promise.race([job.then(() => false, () => false), sleep(2600).then(() => true)])) { filled = true; await say(instant('more')).catch(() => {}); show('…'); }
      const buf = await job; show(parts[i]); if (/^ho ho ho/i.test(parts[i])) world.jolly(); await play(buf); i++;
    } else if (ended) break;
    else if (await Promise.race([new Promise(r => { ring = () => r(false); if (i < parts.length || ended) r(false); }), sleep(filled || i ? 1e6 : 2600).then(() => true)])) { filled = true; await say(instant('more')).catch(() => {}); show('…'); }
  }
  if (failed && !parts.length) throw failed;
  show(parts.at(-1) || '', 2500);
  history.push({ role: 'user', content: message }, { role: 'assistant', content: parts.join(' ') }); history = history.slice(-12);
}

/* ---------- tapping things in the room ---------- */
const lastSaid = {}; let hung = 0;
const pop = (f, a = 0) => tone(f, a, .12, .1, 'triangle', f * 1.6), thud = () => { tone(150, 0, .16, .17, 'triangle', 55); tone(900, .02, .1, .03, 'square', 300); };
// Sounds that never make Santa talk.
const SOUNDS = { note: f => bell(f), flip: () => tone(420, 0, .09, .07, 'triangle', 720), swish: () => tone(700, 0, .22, .05, 'sine', 240), plink: n => bell([523, 587, 659, 784, 880][(n - 1) % 5] * 2), chime: () => [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * .1)), poof2: () => { pop(520); pop(780, .09); } };
function tapped(name, v) {
  if (SOUNDS[name]) return SOUNDS[name](v);
  if (name === 'liftoff') return jingle();
  if (name === 'shop') return visit('shop');
  if (name === 'star') return star();
  if (name === 'pickle' && wish?.to === 'pickle' && !wish.done) return grant();
  if (name === 'icing') nextNote();
  if (name === 'tree' && ++hung % 6 === 0) setTimeout(star, 400);
  if (name === 'bough') return; // the tree itself says when something was hung
  if (name === 'orb') return nextNote();
  ({ elf: giggle, reindeer: jingle, trip: jingle, present: () => [523, 659, 784, 1047].forEach((f, i) => bell(f, i * .09)), clock: () => { bell(784); bell(622, .4); bell(698, .8); bell(466, 1.2); }, tree: nextNote, cookie: () => [0, .16, .32].forEach(a => tone(190, a, .07, .16, 'square', 90)), fire: () => tone(120, 0, .6, .12, 'triangle', 60),
    train: () => { for (const a of [0, .45]) { tone(622, a, .35, .07, 'triangle'); tone(784, a, .35, .06, 'triangle'); } for (let i = 0; i < 8; i++) tone(90, 1 + i * .16, .07, .1, 'square', 60); },
    cat: () => { tone(620, 0, .28, .1, 'triangle', 900); tone(900, .26, .4, .1, 'triangle', 480); }, nutcracker: () => { for (let i = 0; i < 8; i++) tone(i % 2 ? 240 : 320, i * .39, .05, .14, 'square', 120); },
    jack: () => { tone(180, 0, .5, .16, 'triangle', 900); tone(420, .3, .5, .1, 'sine', 260); }, ginger: () => { for (let i = 0; i < 10; i++) tone(500 + i * 45, i * .07, .05, .09, 'triangle', 700 + i * 45); },
    machine: () => { for (let i = 0; i < 7; i++) tone(150 + i * 40, i * .09, .1, .08, 'sawtooth', 220 + i * 40); bell(1047, .75); }, launch: jingle, board: () => { bell(1319); bell(1568, .14); }, mrsclaus: () => [523, 587, 659, 784, 659].forEach((f, i) => tone(f, i * .24, .3, .07, 'triangle')), oven: () => { bell(1568); bell(1568, .22); }, fed: () => { for (const a of [0, .18, .36]) tone(230, a, .07, .13, 'square', 110); bell(1047, .55); }, nope: () => { tone(330, 0, .16, .08, 'triangle', 280); tone(262, .18, .22, .08, 'triangle', 220); }, snowhit: () => { thud(); setTimeout(giggle, 130); }, splat: () => { thud(); tone(220, .05, .5, .07, 'sine', 90); }, matched: () => [659, 880, 1047].forEach((f, i) => bell(f, i * .09)), song: jingle, poof: () => { thud(); giggle(); }, whee: () => tone(380, 0, .7, .09, 'sine', 1250), dressed: () => {}, art: () => { bell(1047); bell(1319, .12); }, packed: () => [523, 659, 784].forEach((f, i) => bell(f, i * .1)), drop: () => tone(900, 0, .5, .06, 'sine', 300), delivered: () => { bell(1047); bell(1319, .1); }, deer: jingle, treedone: jingle, reel: () => [523, 587, 659, 784, 880, 1047].forEach((f, i) => bell(f, i * .12)), topper: () => [1047, 1319, 1568].forEach((f, i) => bell(f, i * .12)), snowman: () => tone(300, 0, .16, .12, 'triangle', 620), pickle: giggle, kettle: () => tone(900, 0, 1.3, .06, 'sine', 1900), flour: () => tone(110, 0, .25, .14, 'triangle', 60), sleeper: () => { tone(140, 0, .6, .12, 'sawtooth', 70); giggle(); }, santa: () => {} })[name]?.();
  if (busy || !ready) { if (!ready && name === 'santa') show('Santa is napping! You can still play in his room.', 4000); return; }
  if (name === 'clock') return turn(() => { const d = new Date(), t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(':00', " o'clock"); return say([...line('clock'), `My clock says it is ${t}.`]); });
  if (name === 'santa') return turn(() => say(line('santa')));
  // After the first time, only talk about a thing now and then so play isn't interrupted.
  const n = performance.now(); if (lastSaid[name] && n - lastSaid[name] < (name === 'trip' || name === 'launch' ? 8000 : 22000)) return; lastSaid[name] = n;
  turn(() => say(line(name)));
}
const world = createWorld($('#room'), { onTap: tapped, level });

/* ---------- the map: places to visit and games to play ---------- */
const PLACES = { room: "Santa's living room", shop: 'The elves in their workshop', kitchen: "Mrs. Claus's kitchen", stable: 'The stable. Drag a snack to the reindeer who wants it', pack: 'The packing table. Put the toy in the picture into the box', bigtree: 'Your Christmas tree. Drag ornaments onto it, and tap the lights and the topper', ride: 'The sleigh ride. Tap to drop presents down the chimneys', snow: 'A snowball fight. Tap the elves when they pop up', match: 'Picture cards. Turn over two that are the same', bells: 'Christmas bells. Tap the bell that glows to play a song', slide: 'The snowy slide. Move your finger left and right to steer', dress: 'Dress up Santa. Tap the things on the table' }, map = $('#map'); let moving = false;
async function visit(to) {
  map.close(); if (to === 'draw') return drawing(); if (moving || world.view === to) return; moving = true; const room = $('#room'); room.classList.add('away'); await sleep(260);
  world.go(to); room.setAttribute('aria-label', PLACES[to] + '. Tap things to play.'); room.classList.remove('away'); moving = false; if (!busy && !holding) music.set(bed());
  if (to !== 'room' && ready && !busy && !lastSaid['in ' + to]) { lastSaid['in ' + to] = 1; turn(() => say(line(to))); }
}
$('#go').onclick = () => { showWish(); map.querySelectorAll('[data-to]').forEach(b => b.setAttribute('aria-current', b.dataset.to === world.view)); map.showModal(); };
map.querySelectorAll('[data-to]').forEach(b => b.onclick = () => visit(b.dataset.to)); $('#closeMap').onclick = () => map.close();

/* ---------- gold stars and the sticker book ---------- */
const STICKERS = [['🦌', 'Rudolph'], ['🎄', 'Christmas tree'], ['⛄', 'Snowman'], ['🍪', 'Cookie'], ['🎁', 'Present'], ['🧸', 'Teddy bear'], ['🔔', 'Bell'], ['🚂', 'Train'], ['🧦', 'Stocking'], ['❄️', 'Snowflake'], ['🤶', 'Mrs. Claus'], ['🎅', 'Santa'], ['🐧', 'Penguin'], ['🛷', 'Sled'], ['🍭', 'Lollipop'], ['🎨', 'Paints'], ['🎵', 'Music'], ['🧤', 'Mittens'], ['🥛', 'Milk'], ['🕯️', 'Candle'], ['🦉', 'Snowy owl'], ['🏠', 'Gingerbread house'], ['👑', 'Crown'], ['🌟', 'Christmas star']], PER = 3, book = $('#book');
let stars = Math.max(0, Math.floor(+localStorage.getItem('santa-stars')) || 0); const earned = () => Math.min(STICKERS.length, Math.floor(stars / PER)), showStars = () => { $('#starCount').textContent = stars; $('#stars').setAttribute('aria-label', `${stars} gold stars. Open your sticker book`); }; showStars();
function star(n = 1, key = 'star') {
  if (key === 'star' && wish && !wish.done && wish.to === world.view) return grant();
  const had = earned(); stars += n; localStorage.setItem('santa-stars', stars); showStars(); [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * .1));
  const s = document.createElement('div'); s.className = 'fly'; s.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><use href="#i-star"/></svg>'; document.body.append(s); s.onanimationend = () => s.remove(); setTimeout(() => s.remove(), 2500);
  const fresh = earned() > had, speak = () => turn(() => say(line(fresh && key === 'star' ? 'sticker' : key)));
  if (ready && !busy) speak(); else if (ready && key !== 'star') { let tries = 0; const wait = setInterval(() => { if (!busy || ++tries > 40) { clearInterval(wait); if (ready && !busy) speak(); } }, 250); } else if (fresh) show('You got a new sticker!', 3500);
}

/* ---------- Santa's wish: a different little job each visit, with a surprise at the end ---------- */
const WISHES = { stable: 'Feed the reindeer', pack: 'Pack the presents', ride: 'Deliver the gifts', kitchen: 'Ice all the cookies', bigtree: 'Hang ornaments on your tree', pickle: 'Find Pickle the elf', snow: 'Win the snowball fight', match: 'Match all the pictures', bells: 'Play a song on the bells', slide: 'Ride down the snowy slide', dress: 'Dress me up', draw: 'Draw me a picture' };
const SHOWERS = [['⭐', '🌟', '✨'], ['❄️', '❅', '❆'], ['🍪', '🥛', '🧁'], ['🎁', '🧸', '🪀'], ['❤️', '💚', '💛'], ['🍬', '🍭', '🍫'], ['🔔', '🎄', '🎅'], ['🐧', '⛄', '❄️']]; let wish = null;
function newWish() { wish = { to: unheard('wish', Object.keys(WISHES), v => v), done: false }; }
function showWish() { $('#wish').textContent = !wish ? '' : wish.done ? "You made Santa's wish come true!" : `Santa's wish: ${WISHES[wish.to]}`; map.querySelectorAll('[data-to]').forEach(b => b.classList.toggle('wished', !!wish && !wish.done && b.dataset.to === wish.to)); }
function grant() {
  wish.done = true; star(2, 'granted'); jingle(); world.jolly(); const sort = unheard('shower', SHOWERS), sky = document.createElement('div'); sky.className = 'shower'; sky.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 36; i++) { const s = document.createElement('span'); s.textContent = one(sort); s.style.cssText = `left:${Math.random() * 100}%;font-size:${1.4 + Math.random() * 1.8}rem;animation-delay:${Math.random() * 2.6}s;animation-duration:${2.6 + Math.random() * 2}s`; sky.append(s); } document.body.append(sky); setTimeout(() => sky.remove(), 7500);
}
$('#stars').onclick = () => { const n = earned(); $('#stickers').replaceChildren(...STICKERS.map(([pic, name], i) => { const li = document.createElement('li'); li.className = i < n ? 'have' : ''; li.textContent = i < n ? pic : '?'; li.setAttribute('aria-label', i < n ? name : 'Not found yet'); return li; })); const left = PER - stars % PER; $('#bookNote').textContent = n === STICKERS.length ? 'You found every sticker!' : `${left} more ${left === 1 ? 'star' : 'stars'} for your next sticker`; book.showModal(); };
$('#closeBook').onclick = () => book.close();

/* ---------- hold to talk ---------- */
let rec, stream, holding = false;
const letGoOfMic = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
async function startTalk() {
  if (busy || holding) return; if (!ready) return turn(() => {});
  holding = true; talk.classList.add('on'); music.set(0); world.facePlayer();
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch { holding = false; music.set(bed()); talk.classList.remove('on'); show('Santa needs the microphone. Ask a grown-up to allow it in settings.', 6000); return; }
  if (!holding) { letGoOfMic(); music.set(bed()); show('Hold the red button while you talk.', 4000); return; }
  const chunks = [], began = performance.now(); rec = new MediaRecorder(stream); rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = () => { letGoOfMic(); music.set(bed()); if (performance.now() - began < 500) { show('Hold the red button while you talk.', 4000); return; } hear(new Blob(chunks, { type: rec.mimeType })); };
  rec.start(); show('Santa is listening…'); setTimeout(() => rec?.state === 'recording' && stopTalk(), 25000);
}
function stopTalk() { if (!holding) return; holding = false; talk.classList.remove('on'); if (rec?.state === 'recording') rec.stop(); }
function hear(blob) {
  turn(async () => {
    // Santa says "Hmm" the moment she lets go, while the PC works out what she said.
    const cover = say(ponder()); cover.catch(() => {});
    const f = new FormData(); f.append('audio', blob, 'talk'); const { text } = await (await api('/api/listen', f)).json();
    if (!text) { await cover.catch(() => {}); show("Santa didn't hear that. Try again, a little louder.", 5000); return; }
    heard.textContent = `You said: ${text}`; heard.hidden = false; setTimeout(() => heard.hidden = true, 9000); await answer(text, { cover });
  });
}
talk.addEventListener('pointerdown', e => { e.preventDefault(); talk.setPointerCapture(e.pointerId); startTalk(); });
for (const ev of ['pointerup', 'pointercancel']) talk.addEventListener(ev, stopTalk);
const spaceOk = e => (e.code === 'Space' || (e.code === 'Enter' && document.activeElement === talk)) && !/INPUT|TEXTAREA|SUMMARY/.test(document.activeElement.tagName) && !document.querySelector('dialog[open]') && (document.activeElement === talk || document.activeElement === document.body);
addEventListener('keydown', e => { if (spaceOk(e)) { e.preventDefault(); if (!e.repeat) startTalk(); } });
addEventListener('keyup', e => { if (holding && (e.code === 'Space' || e.code === 'Enter')) stopTalk(); });
addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });

/* ---------- show Santa a picture ---------- */
$('#photo').onclick = () => { if (busy) return; if (!ready) return turn(() => {}); $('#file').click(); api('/api/glasses', {}).catch(() => {}); };
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let small; try { small = await shrink(f); } catch { show("Santa couldn't open that picture. Try another one.", 5000); return; }
  await showSanta(small);
};
async function showSanta(small, art) {
  const img = $('#snap img'); URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(small); $('#snap').hidden = false;
  await turn(() => { const form = new FormData(); form.append('photo', small, 'photo.jpg'); if (art) { form.append('drawing', 'true'); form.append('about', art.about); } return answer(art ? '(She showed Santa a picture she drew.)' : '(She showed Santa a photo.)', { cover: say(line('look')), path: '/api/look', body: form }); });
  setTimeout(() => $('#snap').hidden = true, 5000);
}
/* ---------- the drawing table ---------- */
const easel = createDraw({ sound: f => tone(f, 0, .1, .06, 'triangle'), async onShow({ blob, url, about, drew }) {
  if (!drew) { show('Draw something first, then show Santa.', 4000); return; }
  try { localStorage.setItem('santa-drawing', url); } catch { /* the phone is full: it still hangs there today */ } world.hang(url);
  while (busy) await sleep(200); // let him finish his sentence first
  if (ready) await showSanta(blob, { about }); else show('Your picture is above the fireplace now!', 5000);
  easel.fresh(); wish?.to === 'draw' && !wish.done ? grant() : star(1, 'hung');
} });
function drawing() { easel.open(); if (ready && !busy) { turn(() => say(line('draw'))); api('/api/glasses', {}).catch(() => {}); } }
{ const url = localStorage.getItem('santa-drawing'); if (url?.startsWith('data:image/jpeg')) world.hang(url); }
// Redrawing it small also strips the location and other details phones hide in photos.
async function shrink(f) {
  const url = URL.createObjectURL(f), i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 448 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blank')), 'image/jpeg', .85));
}

/* ---------- the list ---------- */
const scroll = $('#scroll');
function fillList(naughty) {
  $('#niceTab').setAttribute('aria-pressed', !naughty); $('#naughtyTab').setAttribute('aria-pressed', naughty);
  const rows = naughty ? ['Pickle the elf (ate the gingerbread doors)', 'The cat who climbed the tree', 'One very sneaky snowman'] : [who.name || 'You', 'Rudolph', 'Mrs. Claus', 'Button the elf', 'Tinsel the elf'];
  $('#names').replaceChildren(...rows.map((r, i) => { const li = document.createElement('li'), b = document.createElement('button'); if (!naughty && !i) li.className = 'me'; b.setAttribute('aria-label', `Check ${r}`); let n = 0; b.onclick = () => { n = n % 2 + 1; b.textContent = n === 2 ? '✓✓' : '✓'; b.style.fontSize = n === 2 ? '.8rem' : ''; bell(900 + i * 120); }; li.append(b, r); return li; }));
}
const tellList = key => { if (ready && !busy) turn(() => say(line(key))); };
$('#list').onclick = () => { fillList(false); scroll.showModal(); tellList('nice'); };
$('#niceTab').onclick = () => { fillList(false); tellList('nice'); };
$('#naughtyTab').onclick = () => { fillList(true); tellList('naughty'); };
$('#closeList').onclick = () => scroll.close();

/* ---------- grown-ups (press and hold the lock) ---------- */
const gear = $('#gear'), grown = $('#grown'); let hold;
const openGrown = () => { gear.classList.remove('held'); $('#kName').value = who.name; $('#kAge').value = who.age ?? ''; $('#kAbout').value = who.about || ''; $('#state').textContent = ready ? "Santa's PC is on and connected." : "Santa's PC is off or not connected. Start Santa on the PC."; grown.showModal(); };
gear.onpointerdown = () => { gear.classList.add('held'); hold = setTimeout(openGrown, 900); };
gear.onpointerup = gear.onpointerleave = () => { clearTimeout(hold); if (gear.classList.contains('held')) { gear.classList.remove('held'); show('Grown-ups: press and hold the lock.', 2500); } };
gear.onkeydown = e => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); openGrown(); } };
const typed = fn => { const t = $('#typed').value.trim(); if (!t) return; grown.close(); turn(() => fn(t)); };
const pieces = t => t.replace(/\bho(?:[\s,!.-]+ho)+\b[\s,!.]*/gi, '\nHo ho ho!\n').split('\n').flatMap(b => b.split(/(?<!\b(?:Mrs|Mr|Ms|Dr|St)\.)(?<=[.!?])\s+/)).map(s => s.trim()).filter(s => /[\p{L}\p{N}]/u.test(s));
$('#say').onclick = () => typed(t => { history.push({ role: 'assistant', content: t }); return say(pieces(t)); });
$('#ask').onclick = () => typed(t => answer(t));
$('#closeGrown').onclick = () => grown.close();
$('#kid').onsubmit = async e => { e.preventDefault(); try { await api('/api/child', { name: $('#kName').value, age: +$('#kAge').value, about: $('#kAbout').value }); await hello(); $('#state').textContent = 'Saved. Santa needs about a minute to learn to say her name.'; grown.scrollTop = 0; } catch (err) { $('#state').textContent = err.offline ? "Couldn't save. Santa's PC is not connected." : err.message; grown.scrollTop = 0; } };

/* ---------- front door ---------- */
const door = $('#door'), nameBox = $('#who'), codeBox = $('#code'), msg = $('#doorMsg');
let friend = localStorage.getItem('santa-friend') || '';
// 'new' asks for her name and the passcode. 'back' knows both. 'switch' asks only who is here now.
function doorFor(mode) {
  door.dataset.mode = mode; const back = mode === 'back'; nameBox.parentElement.hidden = back; nameBox.required = !back; codeBox.parentElement.hidden = mode !== 'new'; codeBox.required = mode === 'new';
  $('#doorTitle').textContent = back ? `Hello again, ${friend}!` : "Who's there?"; $('#knock').textContent = back ? 'Knock knock!' : 'Open the door'; $('#other').hidden = !back; $('#other').textContent = `I'm not ${friend}`;
}
function showDoor() { ready = false; doorFor('new'); door.classList.remove('gone'); dock.hidden = gear.hidden = $('#side').hidden = noteBtn.hidden = true; }
function comeIn() { door.classList.add('gone'); dock.hidden = gear.hidden = $('#side').hidden = noteBtn.hidden = false; setMusic(musicOn); }
async function hello() { who = await (await api('/api/hello')).json(); ready = true; if (who.name) localStorage.setItem('santa-friend', friend = who.name); load('think'); load('more'); }
let retry; function retrySoon() { clearTimeout(retry); retry = setTimeout(async () => { try { await findSanta(); await hello(); show('Santa is awake!', 3000); } catch { if (token) retrySoon(); } }, 75000); }
$('#other').onclick = () => { nameBox.value = ''; doorFor('switch'); nameBox.focus(); };
door.onsubmit = async e => {
  e.preventDefault(); actx.resume(); const mode = door.dataset.mode, name = nameBox.value.trim(); msg.textContent = 'Knocking…'; $('#knock').disabled = true;
  try {
    if (!base) await findSanta();
    if (mode === 'new') { token = (await (await api('/api/login', { code: codeBox.value, name })).json()).token; localStorage.setItem('santa-token', token); } else if (mode === 'switch') await api('/api/me', { name });
    await hello(); codeBox.value = ''; history = []; msg.textContent = ''; comeIn(); world.wave();
    // "Who do I have here?" plays while her name is being recorded for the first time.
    newWish();
    turn(async () => { const found = line('found'), job = line('wish_' + wish.to); [...found, ...job].forEach(s => voice(s).catch(() => {})); await say(line('hello')); world.jolly(); await say(found); await say(job); });
  } catch (err) {
    const off = err.offline || err.message === 'offline'; base = '';
    if (off && mode === 'back') { msg.textContent = ''; comeIn(); newWish(); trouble(err); }
    else msg.textContent = off ? "Santa's PC is off right now. Start Santa on the PC, then try again." : door.dataset.mode !== mode ? 'Please type the passcode again.' : err.message;
  } finally { $('#knock').disabled = false; }
};
doorFor(!token ? 'new' : friend ? 'back' : 'switch');
if (token) findSanta().catch(() => {});
if ('serviceWorker' in navigator && away) navigator.serviceWorker.register('sw.js');
