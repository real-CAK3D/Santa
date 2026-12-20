import { canAdd, offerHome } from './home.js';
import { createWorld } from './world.js';
import { LINK_ID } from './link.js';
import { createMusic } from './music.js';
import { createDraw } from './draw.js';
import { ALL_SPOTS, found } from './shelf.js';
import { createCountdown } from './countdown.js';
import { createCamera } from './camera.js';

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
async function api(path, body, ms = 30000) {
  const form = body instanceof FormData, opt = { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token } };
  if (AbortSignal.timeout) opt.signal = AbortSignal.timeout(ms); // never wait forever
  if (body) { opt.body = form ? body : JSON.stringify(body); if (!form) opt.headers['Content-Type'] = 'application/json'; }
  let r;
  try { r = await fetch(base + path, opt); } catch (e) { if (e.name === 'TimeoutError') throw e; throw Object.assign(new Error('offline'), { offline: true }); }
  if (r.status === 401) { token = ''; localStorage.removeItem('santa-token'); showDoor(); }
  if (r.status >= 502) throw Object.assign(new Error('offline'), { offline: true });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(typeof e.detail === 'string' ? e.detail : 'Something went wrong. Try again.'); }
  return r;
}

/* ---------- sound ---------- */
const actx = new (window.AudioContext || window.webkitAudioContext)(), music = createMusic(actx), ear = actx.createAnalyser(); ear.fftSize = 512; ear.connect(actx.destination);
const wave = new Uint8Array(512);
// Only the one who is speaking moves their mouth.
let speaking = '';
const level = (whose = '') => { if (whose !== speaking) return 0; ear.getByteTimeDomainData(wave); let m = 0; for (const v of wave) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, Math.max(0, m - 3) / 45); };
for (const ev of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(ev, () => { if (actx.state !== 'running') actx.resume().catch(() => {}); }, true);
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
let who = { name: '', lines: {} }, talks = { '': [], claus: [], elf: [] }, busy = false, ready = false, hideTimer;
// No music behind the bells, so she can hear her own song.
const bed = () => world.view === 'bells' ? 0 : 1;
const setBusy = b => { busy = b; music.set(b ? .3 * bed() : bed()); dock.classList.toggle('busy', b); };
const TAG = /^\[(claus|elf)\]\s*/, NAMES = { claus: 'Mrs. Claus', elf: 'Elf' };
function show(text, linger) { clearTimeout(hideTimer); const tag = text.match(TAG)?.[1] || ''; if (text !== '…') { bubble.dataset.who = tag; } bubble.hidden = !text; bubble.textContent = text.replace(TAG, '').replace(/\[(laugh|chuckle)\]\s*/gi, ''); if (bubble.dataset.who) bubble.dataset.name = NAMES[bubble.dataset.who]; if (linger) hideTimer = setTimeout(() => bubble.hidden = true, linger); }
const voices = new Map();
function voice(text) {
  if (!voices.has(text)) { const p = api('/api/speak', { text }, 60000).then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b)); voices.set(text, p); p.catch(() => voices.delete(text)); if (voices.size > 60) voices.delete(voices.keys().next().value); }
  return voices.get(text);
}
// Only one thing is said at a time. Each turn has a number, and a turn that has been stopped says nothing more.
let turnId = 0; const STOPPED = new Error('stopped'), check = id => { if (id !== turnId) throw STOPPED; };
function cancel() { turnId++; setBusy(false); bubble.hidden = true; }
// Phones switch the sound off by themselves, for example after the microphone or the camera. Santa waits until it is
// really on again. Before, he kept talking with no sound, and the next tap played everything he had said at once.
async function play(buf, id) {
  for (let waited = 0; actx.state !== 'running' || document.hidden; waited += 100) { check(id); if (!document.hidden) { actx.resume().catch(() => {}); if (waited === 800) show('Tap the screen to hear Santa!'); } await sleep(100); }
  check(id);
  await new Promise(done => {
    const s = actx.createBufferSource(), began = actx.currentTime; let last = began, stuck = 0; s.buffer = buf; s.connect(ear);
    const end = () => { clearInterval(watch); s.onended = null; try { s.stop(); } catch { /* already over */ } s.disconnect(); done(); };
    // The end is told by the sound's own clock, so a phone that pauses the sound pauses Santa too.
    const watch = setInterval(() => {
      const now = actx.currentTime; if (id !== turnId || now > began + buf.duration + .5) return end(); stuck = now === last && !document.hidden ? stuck + 1 : 0; last = now;
      if (stuck === 10) { (actx.state === 'running' ? actx.suspend().then(() => actx.resume()) : actx.resume()).catch(() => {}); } if (stuck === 20) { stuck = 0; show('Tap the screen to hear Santa!'); }
    }, 100);
    s.onended = end; s.start();
  });
  check(id);
}
// Says one sentence. If its sound could not be made, she can still read it and he goes on.
async function utter(text, buf, id) { check(id); show(text); speaking = text.match(TAG)?.[1] || ''; if (/^ho ho ho/i.test(text)) world.jolly(); if (buf) await play(buf, id); else { await sleep(1200 + text.length * 45); check(id); } }
const soundFor = text => voice(text).catch(e => { if (e.offline) throw e; return null; });
async function say(parts, id = turnId) {
  let chain = Promise.resolve(); const jobs = parts.map(p => chain = chain.catch(() => {}).then(() => id === turnId ? soundFor(p) : null)); jobs.forEach(j => j.catch(() => {}));
  for (let i = 0; i < parts.length; i++) await utter(parts[i], await jobs[i], id);
  show(parts.at(-1) || '', 2500);
}
function trouble(e) {
  if (e.offline || e.message === 'offline') { ready = false; show('Santa is napping! You can still play in his room.', 6000); retrySoon(); }
  else show(e.name === 'TimeoutError' || e instanceof TypeError ? 'Santa lost his train of thought. Ask him again!' : e.message, 6000);
}
async function turn(fn) {
  if (busy || holding) return; if (!ready) { show('Santa is napping! You can still play in his room.', 4000); return; }
  const id = ++turnId; setBusy(true); world.facePlayer();
  try { await fn(id); } catch (e) { if (id === turnId && e !== STOPPED) trouble(e); } finally { if (id === turnId) setBusy(false); }
}
// Santa knows many versions of every line. This picks one she hasn't heard, and remembers it for next time.
let saidBefore = {}; try { saidBefore = JSON.parse(localStorage.getItem('santa-said')) || {}; } catch { /* start fresh */ }
const one = a => a[Math.random() * a.length | 0];
function unheard(key, all, id = v => v.join(' ')) {
  if (!all.length) return undefined; let used = Array.isArray(saidBefore[key]) ? saidBefore[key] : [], left = all.filter(v => !used.includes(id(v)));
  if (!left.length) { used = used.slice(-1); left = all.filter(v => !used.includes(id(v))); if (!left.length) left = all; }
  const v = one(left); saidBefore[key] = [...used, id(v)]; localStorage.setItem('santa-said', JSON.stringify(saidBefore)); return v;
}
// Mrs. Claus and the elves speak for themselves in their own rooms.
const friendHere = () => ({ kitchen: 'claus', bake: 'claus', shop: 'elf' })[world.view] || '';
const CAST = { kitchen: 'claus_kitchen', bake: 'claus_frost', mrsclaus: 'claus_mrsclaus', oven: 'claus_oven', kettle: 'claus_kettle', flour: 'claus_flour', icing: 'claus_sprinkles', sprinkles: 'claus_sprinkles', plate: 'claus_plate', hung_kitchen: 'claus_hung', hung_shop: 'helper_hung', shop: 'helper_shop', elf: 'helper_elf', machine: 'helper_machine', launch: 'helper_launch', board: 'helper_board', sleeper: 'helper_sleeper', pickle: 'helper_pickle' }, HERE = { claus: ['claus_', 'cookie', 'art', 'shelfelf', 'think', 'more'], elf: ['helper_', 'art', 'shelfelf', 'think', 'more'] };
function cast(key) { const f = friendHere(); if (f && HERE[f].includes(key)) return HERE[f][0] + key; if ((key === 'snowhit' || key === 'song') && Math.random() < .5) return key === 'song' ? 'helper_song' : 'helper_snow'; return CAST[key] || key; }
const line = key => { const k = cast(key), all = who.lines[k]?.length ? k : key; return unheard(all, who.lines[all] || []) || []; };
// For lines that must start instantly: the next one is always loaded ahead.
const ahead = {}, load = key => { const k = cast(key); ahead[k] = line(key); ahead[k].forEach(s => voice(s).catch(() => {})); };
const instant = key => { const k = cast(key); if (!ahead[k]?.length) load(key); const v = ahead[k]; load(key); return v; };
const localNow = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
// Santa's sentences arrive one by one while he is still thinking of the rest.
async function* sentences(r) {
  const read = r.body.getReader(), dec = new TextDecoder(); let buf = '';
  try { for (;;) { const { value, done } = await read.read(); if (done) return; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf('\n\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); if (l.startsWith('data: ')) yield JSON.parse(l.slice(6)); } } } finally { read.cancel().catch(() => {}); }
}
// Waits for something, and Santa thinks out loud if it takes longer than a moment.
async function waitFor(job, id, w) {
  job.catch(() => {});
  for (;;) {
    const late = w.fills < 4 && await Promise.race([job.then(() => false, () => false), sleep(w.fills ? w.gap || 2600 : Math.max(0, 1400 + w.from - performance.now())).then(() => true)]); check(id);
    if (!late) { const v = await job; check(id); return v; }
    await say(instant(w.fills++ ? 'more' : 'think'), id); show('…');
  }
}
async function answer(message, { id = turnId, w = { from: performance.now(), fills: 0 }, cover, path = '/api/chat', body } = {}) {
  const parts = [], to = path === '/api/chat' ? friendHere() : '', history = talks[to]; let ended = false, failed = null, ring = () => {}, i = 0;
  (async () => { try { for await (const s of sentences(await api(path, body || { message, to, history, now: localNow() }, 75000))) { if (id !== turnId) return; parts.push(s); voice(s).catch(() => {}); ring(); } } catch (e) { failed = e; } ended = true; ring(); })();
  if (cover) { await cover; w.fills = 1; show('…'); }
  try {
    for (;; i++) {
      const next = (async () => { while (i >= parts.length && !ended) await new Promise(r => ring = r); return i < parts.length ? soundFor(parts[i]) : undefined; })(), buf = await waitFor(next, id, w);
      if (buf === undefined) break; await utter(parts[i], buf, id); w.fills = Math.max(1, w.fills); w.gap = 4000;
    }
  } finally { if (i) { history.push({ role: 'user', content: message }, { role: 'assistant', content: parts.slice(0, i + 1).map(p => p.replace(TAG, '')).join(' ') }); history.splice(0, Math.max(0, history.length - 12)); } }
  if (failed && !parts.length) throw failed;
  show(parts.at(-1) || '', 2500);
}

/* ---------- tapping things in the room ---------- */
const lastSaid = {}; let hung = 0;
const pop = (f, a = 0) => tone(f, a, .12, .1, 'triangle', f * 1.6), thud = () => { tone(150, 0, .16, .17, 'triangle', 55); tone(900, .02, .1, .03, 'square', 300); };
// Sounds that never make Santa talk.
const SOUNDS = { munch: () => { for (const a of [0, .09]) tone(210 + Math.random() * 80, a, .06, .12, 'square', 90); }, sip: () => { for (let i = 0; i < 5; i++) tone(330 + i * 40, i * .13, .1, .05, 'sine', 520 + i * 40); }, munching: () => pop(440), sprinkle: () => tone(1500 + Math.random() * 1400, 0, .06, .04, 'triangle'), spread: () => tone(300, 0, .28, .07, 'sine', 620), goldbell: () => { jingle(); bell(1568); bell(2093, .12); bell(1568, .5); bell(2093, .62); }, note: f => bell(f), flip: () => tone(420, 0, .09, .07, 'triangle', 720), swish: () => tone(700, 0, .22, .05, 'sine', 240), plink: n => bell([523, 587, 659, 784, 880][(n - 1) % 5] * 2), chime: () => [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * .1)), poof2: () => { pop(520); pop(780, .09); } };
function tapped(name, v) {
  if (world.view === 'bigtree') setTimeout(treeButton, 50);
  if (SOUNDS[name]) return SOUNDS[name](v);
  if (name === 'liftoff') return jingle();
  if (name === 'bake') return visit('bake');
  if (name === 'decorated') { $('#toSanta').hidden = !v || world.view !== 'bake'; return; }
  if (name === 'plate' && Array.isArray(v)) return savePlate(v);
  if (name === 'bigbox') return openGift();
  if (name === 'kettle') world.cozy.refill();
  if (name === 'shop') return visit('shop');
  if (name === 'star') return star();
  if (name === 'pickle' && wish?.to === 'pickle' && !wish.done) return grant();
  if (name === 'icing') nextNote();
  if (name === 'tree' && ++hung % 6 === 0) setTimeout(star, 400);
  if (name === 'shelfelf') { giggle(); const key = Math.random() < .6 ? 'elf_' + v.antic : 'shelfelf'; if (v.fresh) { if (busy || !ready) show(`You found Peppermint! That is ${v.count} of ${ALL_SPOTS.length}.`, 3500); return star(1, key); } return busy || !ready ? undefined : turn(() => say(line(key))); }
  if (name === 'bough') return; // the tree itself says when something was hung
  if (name === 'orb') return nextNote();
  ({ elf: giggle, reindeer: jingle, trip: jingle, present: () => [523, 659, 784, 1047].forEach((f, i) => bell(f, i * .09)), clock: () => { bell(784); bell(622, .4); bell(698, .8); bell(466, 1.2); }, tree: nextNote, cookie: () => {}, fire: () => tone(120, 0, .6, .12, 'triangle', 60),
    train: () => { for (const a of [0, .45]) { tone(622, a, .35, .07, 'triangle'); tone(784, a, .35, .06, 'triangle'); } for (let i = 0; i < 8; i++) tone(90, 1 + i * .16, .07, .1, 'square', 60); },
    cat: () => { tone(620, 0, .28, .1, 'triangle', 900); tone(900, .26, .4, .1, 'triangle', 480); }, nutcracker: () => { for (let i = 0; i < 8; i++) tone(i % 2 ? 240 : 320, i * .39, .05, .14, 'square', 120); },
    jack: () => { tone(180, 0, .5, .16, 'triangle', 900); tone(420, .3, .5, .1, 'sine', 260); }, ginger: () => { for (let i = 0; i < 10; i++) tone(500 + i * 45, i * .07, .05, .09, 'triangle', 700 + i * 45); },
    machine: () => { for (let i = 0; i < 7; i++) tone(150 + i * 40, i * .09, .1, .08, 'sawtooth', 220 + i * 40); bell(1047, .75); }, launch: jingle, board: () => { bell(1319); bell(1568, .14); }, mrsclaus: () => [523, 587, 659, 784, 659].forEach((f, i) => tone(f, i * .24, .3, .07, 'triangle')), oven: () => { bell(1568); bell(1568, .22); }, fed: () => { for (const a of [0, .18, .36]) tone(230, a, .07, .13, 'square', 110); bell(1047, .55); }, nope: () => { tone(330, 0, .16, .08, 'triangle', 280); tone(262, .18, .22, .08, 'triangle', 220); }, snowhit: () => { thud(); setTimeout(giggle, 130); }, splat: () => { thud(); tone(220, .05, .5, .07, 'sine', 90); }, matched: () => [659, 880, 1047].forEach((f, i) => bell(f, i * .09)), song: jingle, poof: () => { thud(); giggle(); }, whee: () => tone(380, 0, .7, .09, 'sine', 1250), dressed: () => {}, roomtree: jingle, art: () => { bell(1047); bell(1319, .12); }, packed: () => [523, 659, 784].forEach((f, i) => bell(f, i * .1)), drop: () => tone(900, 0, .5, .06, 'sine', 300), delivered: () => { bell(1047); bell(1319, .1); }, deer: jingle, treedone: jingle, reel: () => [523, 587, 659, 784, 880, 1047].forEach((f, i) => bell(f, i * .12)), topper: () => [1047, 1319, 1568].forEach((f, i) => bell(f, i * .12)), snowman: () => tone(300, 0, .16, .12, 'triangle', 620), pickle: giggle, kettle: () => tone(900, 0, 1.3, .06, 'sine', 1900), flour: () => tone(110, 0, .25, .14, 'triangle', 60), sleeper: () => { tone(140, 0, .6, .12, 'sawtooth', 70); giggle(); }, santa: () => {} })[name]?.();
  if (busy || !ready) { if (!ready && name === 'santa') show('Santa is napping! You can still play in his room.', 4000); return; }
  if (name === 'clock') return turn(() => { const d = new Date(), t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(':00', " o'clock"); return say([...line('clock'), `My clock says it is ${t}.`]); });
  if (name === 'santa') return turn(() => say(line('santa')));
  // After the first time, only talk about a thing now and then so play isn't interrupted.
  const n = performance.now(); if (lastSaid[name] && n - lastSaid[name] < (/cookie|cocoa|milk/.test(name) ? 9000 : name === 'trip' || name === 'launch' ? 8000 : 22000)) return; lastSaid[name] = n;
  turn(() => say(line(name)));
}
const world = createWorld($('#room'), { onTap: tapped, level });

/* ---------- the map: places to visit and games to play ---------- */
const PLACES = { bake: 'The cookie table. Pick a frosting or sprinkles, then touch the cookies', room: "Santa's living room", shop: 'The elves in their workshop', kitchen: "Mrs. Claus's kitchen", stable: 'The stable. Drag a snack to the reindeer who wants it', pack: 'The packing table. Put the toy in the picture into the box', bigtree: 'Your Christmas tree. Drag ornaments onto it, and tap the lights and the topper', ride: 'The sleigh ride. Tap to drop presents down the chimneys', snow: 'A snowball fight. Tap the elves when they pop up', match: 'Picture cards. Turn over two that are the same', bells: 'Christmas bells. Tap the bell that glows to play a song', slide: 'The snowy slide. Move your finger left and right to steer', dress: 'Dress up Santa. Tap the things on the table' }, map = $('#map'); let moving = false;
async function visit(to) {
  map.close(); if (to === 'draw') return drawing(); if (to === 'story') return storyTime(); if (moving || world.view === to) return; moving = true; const room = $('#room'); room.classList.add('away'); await sleep(260);
  $('#toSanta').hidden = true; world.go(to); treeButton(); if (friendHere()) { load('think'); load('more'); } room.setAttribute('aria-label', PLACES[to] + '. Tap things to play.'); room.classList.remove('away'); moving = false; if (!busy && !holding) music.set(bed());
  if (to !== 'room' && ready && !busy && !lastSaid['in ' + to]) { lastSaid['in ' + to] = 1; turn(() => say(line(to))); }
}
$('#go').onclick = () => { showWish(); map.querySelectorAll('[data-to]').forEach(b => b.setAttribute('aria-current', b.dataset.to === world.view)); map.showModal(); };
map.querySelectorAll('[data-to]').forEach(b => b.onclick = () => visit(b.dataset.to)); $('#closeMap').onclick = () => map.close();

/* ---------- story time: Santa reads "The Night Before Christmas" ---------- */
const stopStory = $('#stopStory');
async function storyTime() {
  if (busy) cancel(); if (!ready) return turn(() => {}); await visit('room'); if (busy) cancel(); stopStory.hidden = false; let done = false;
  await turn(async id => { await say([...line('story'), ...who.lines.tale[0], ...line('story_end')], id); done = true; }); stopStory.hidden = true; if (done && !jobDone('story')) star(1, '');
}
stopStory.onclick = () => cancel();

/* ---------- gold stars and the sticker book ---------- */
const STICKERS = [['🦌', 'Rudolph'], ['🎄', 'Christmas tree'], ['⛄', 'Snowman'], ['🍪', 'Cookie'], ['🎁', 'Present'], ['🧸', 'Teddy bear'], ['🔔', 'Bell'], ['🚂', 'Train'], ['🧦', 'Stocking'], ['❄️', 'Snowflake'], ['🤶', 'Mrs. Claus'], ['🎅', 'Santa'], ['🐧', 'Penguin'], ['🛷', 'Sled'], ['🍭', 'Lollipop'], ['🎨', 'Paints'], ['🎵', 'Music'], ['🧤', 'Mittens'], ['🥛', 'Milk'], ['🕯️', 'Candle'], ['🦉', 'Snowy owl'], ['🏠', 'Gingerbread house'], ['👑', 'Crown'], ['🌟', 'Christmas star']], PER = 3, book = $('#book');
let stars = Math.max(0, Math.floor(+localStorage.getItem('santa-stars')) || 0); const earned = () => Math.min(STICKERS.length, Math.floor(stars / PER)), showStars = () => { $('#starCount').textContent = stars; $('#stars').setAttribute('aria-label', `${stars} gold stars. Open your sticker book`); }; showStars();
function star(n = 1, key = 'star') {
  if (key === 'star' && jobDone(world.view)) return;
  if (key === 'star' && wish && !wish.done && wish.to === world.view) return grant();
  const had = earned(); stars += n; localStorage.setItem('santa-stars', stars); showStars(); [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * .1));
  const s = document.createElement('div'); s.className = 'fly'; s.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><use href="#i-star"/></svg>'; document.body.append(s); s.onanimationend = () => s.remove(); setTimeout(() => s.remove(), 2500);
  if (!key) return; const fresh = earned() > had, speak = () => turn(() => say(line(fresh && key === 'star' ? 'sticker' : key)));
  if (ready && !busy) speak(); else if (ready && key !== 'star') { let tries = 0; const wait = setInterval(() => { if (!busy || ++tries > 40) { clearInterval(wait); if (ready && !busy) speak(); } }, 250); } else if (fresh) show('You got a new sticker!', 3500);
}

/* ---------- Santa's wish: a different little job each visit, with a surprise at the end ---------- */
const WISHES = { stable: 'Feed the reindeer', pack: 'Pack the presents', ride: 'Deliver the gifts', kitchen: 'Ice all the cookies', bigtree: 'Hang ornaments on your tree', pickle: 'Find Pickle the elf', snow: 'Win the snowball fight', match: 'Match all the pictures', bells: 'Play a song on the bells', bake: 'Frost some cookies for me', slide: 'Ride down the snowy slide', dress: 'Dress me up', draw: 'Draw me a picture' };
const SHOWERS = [['⭐', '🌟', '✨'], ['❄️', '❅', '❆'], ['🍪', '🥛', '🧁'], ['🎁', '🧸', '🪀'], ['❤️', '💚', '💛'], ['🍬', '🍭', '🍫'], ['🔔', '🎄', '🎅'], ['🐧', '⛄', '❄️']]; let wish = null;
function newWish() { wish = { to: unheard('wish', Object.keys(WISHES), v => v), done: false }; }
function showWish() { $('#wish').textContent = !wish ? '' : wish.done ? "You made Santa's wish come true!" : `Santa's wish: ${WISHES[wish.to]}`; map.querySelectorAll('[data-to]').forEach(b => b.classList.toggle('wished', !!wish && !wish.done && b.dataset.to === wish.to)); }
function grant() {
  wish.done = true; star(2, 'granted'); jingle(); world.jolly(); const sort = unheard('shower', SHOWERS), sky = document.createElement('div'); sky.className = 'shower'; sky.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 36; i++) { const s = document.createElement('span'); s.textContent = one(sort); s.style.cssText = `left:${Math.random() * 100}%;font-size:${1.4 + Math.random() * 1.8}rem;animation-delay:${Math.random() * 2.6}s;animation-duration:${2.6 + Math.random() * 2}s`; sky.append(s); } document.body.append(sky); setTimeout(() => sky.remove(), 7500);
}
$('#stars').onclick = () => { const n = earned(); $('#stickers').replaceChildren(...STICKERS.map(([pic, name], i) => { const li = document.createElement('li'); li.className = i < n ? 'have' : ''; li.textContent = i < n ? pic : '?'; li.setAttribute('aria-label', i < n ? name : 'Not found yet'); return li; })); const left = PER - stars % PER; $('#bookNote').textContent = n === STICKERS.length ? 'You found every sticker!' : `${left} more ${left === 1 ? 'star' : 'stars'} for your next sticker`;
  const seen = found(); $('#elfNote').textContent = seen.length === ALL_SPOTS.length ? 'You found Peppermint in every single spot!' : seen.length ? `You found him in ${seen.length} of ${ALL_SPOTS.length} spots.` : 'Peppermint is a sneaky little elf. Look for him in every room, and tap him!'; $('#elfList').replaceChildren(...seen.map(s => { const li = document.createElement('li'); li.textContent = s.name; return li; })); book.showModal(); book.scrollTop = 0; };
$('#closeBook').onclick = () => book.close();

/* ---------- hold to talk ---------- */
let rec, stream, holding = false;
const letGoOfMic = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
async function startTalk() {
  if (holding) return; if (!ready) return turn(() => {}); if (busy) cancel(); // holding the button always gets his attention
  holding = true; bubble.hidden = true; talk.classList.add('on'); music.set(0); world.facePlayer();
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch { holding = false; music.set(bed()); talk.classList.remove('on'); show('The microphone is turned off. Ask a grown-up to allow it in settings.', 6000); return; }
  if (!holding) { letGoOfMic(); music.set(bed()); show('Hold the red button while you talk.', 4000); return; }
  const chunks = [], began = performance.now(); rec = new MediaRecorder(stream); rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = () => { letGoOfMic(); music.set(bed()); if (performance.now() - began < 500) { show('Hold the red button while you talk.', 4000); return; } hear(new Blob(chunks, { type: rec.mimeType })); };
  const mine = rec; rec.start(); show(({ claus: 'Mrs. Claus is listening…', elf: 'The elves are listening…' })[friendHere()] || 'Santa is listening…'); setTimeout(() => mine.state === 'recording' && stopTalk(), 25000);
}
function stopTalk() { if (!holding) return; holding = false; talk.classList.remove('on'); if (rec?.state === 'recording') rec.stop(); }
function hear(blob) {
  if (busy) cancel();
  turn(async id => {
    show('…'); const w = { from: performance.now(), fills: 0 }, f = new FormData(); f.append('audio', blob, 'talk'); const { text } = await waitFor(api('/api/listen', f, 25000).then(r => r.json()), id, w);
    if (!text) { show("I didn't hear that. Try again, a little louder.", 5000); return; }
    heard.textContent = `You said: ${text}`; heard.hidden = false; setTimeout(() => heard.hidden = true, 9000); await answer(text, { id, w });
  });
}
talk.addEventListener('pointerdown', e => { e.preventDefault(); talk.setPointerCapture(e.pointerId); startTalk(); });
for (const ev of ['pointerup', 'pointercancel']) talk.addEventListener(ev, stopTalk);
const spaceOk = e => (e.code === 'Space' || (e.code === 'Enter' && document.activeElement === talk)) && !/INPUT|TEXTAREA|SUMMARY/.test(document.activeElement.tagName) && !document.querySelector('dialog[open]') && (document.activeElement === talk || document.activeElement === document.body);
addEventListener('keydown', e => { if (spaceOk(e)) { e.preventDefault(); if (!e.repeat) startTalk(); } });
addEventListener('keyup', e => { if (holding && (e.code === 'Space' || e.code === 'Enter')) stopTalk(); });
addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });

/* ---------- show Santa a picture ---------- */
$('#photo').onclick = () => { if (!ready) return turn(() => {}); if (busy) cancel(); camera.open(); api('/api/glasses', {}).catch(() => {}); };
const camera = createCamera({ sound: () => { tone(1800, 0, .04, .12, 'square', 500); tone(900, .07, .05, .1, 'square', 300); }, async onPhoto(f) {
  let small; try { small = await shrink(f); } catch { show("Santa couldn't open that picture. Try another one.", 5000); return; }
  if (world.view !== 'room') await visit('room'); await showSanta(small);
} });
async function showSanta(small) {
  if (busy) cancel(); const img = $('#snap img'); URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(small); $('#snap').hidden = false;
  await turn(id => { const form = new FormData(); form.append('photo', small, 'photo.jpg'); return answer('(She showed Santa a photo.)', { id, cover: say(line('look'), id), path: '/api/look', body: form }); });
  setTimeout(() => $('#snap').hidden = true, 5000);
}
/* ---------- the drawing table: three drawings can hang at the North Pole ---------- */
const SPOTS = { room: 'hung', kitchen: 'hung_kitchen', shop: 'hung_shop' }, hangBox = $('#hang'), artKey = p => 'santa-art-' + p; let fresh = null;
{ const old = localStorage.getItem('santa-drawing'); if (old) { if (!localStorage.getItem(artKey('room'))) localStorage.setItem(artKey('room'), old); localStorage.removeItem('santa-drawing'); } }
const showArt = p => { const url = localStorage.getItem(artKey(p)); if (url?.startsWith('data:image/jpeg')) world.hang(p, url); return url; }; Object.keys(SPOTS).forEach(showArt);
const easel = createDraw({ sound: f => tone(f, 0, .1, .06, 'triangle'), onShow(art) {
  if (!art.drew) { show('Draw something first, then show Santa.', 4000); return; }
  if (busy) cancel(); const page = who.lines['page_' + art.page] ? line('page_' + art.page) : []; fresh = { ...art, more: art.page === 'blank' ? page.slice(1) : [] };
  hangBox.querySelectorAll('[data-hang]').forEach(b => { const url = localStorage.getItem(artKey(b.dataset.hang)), i = b.querySelector('img'); i.hidden = !url; if (url) i.src = url; }); $('#hangNew').src = art.url; hangBox.showModal();
  if (ready) { const words = [...page.slice(0, art.page === 'blank' ? 1 : 2), ...line('color_' + art.color)]; turn(id => say(words, id)); talks[''].push({ role: 'user', content: '(She showed Santa a picture she drew.)' }, { role: 'assistant', content: words.join(' ') }); }
} });
hangBox.querySelectorAll('[data-hang]').forEach(b => b.onclick = async () => {
  const to = b.dataset.hang, { url, more } = fresh; hangBox.close(); if (busy) cancel();
  try { localStorage.setItem(artKey(to), url); } catch { /* the phone is full: it still hangs there today */ } world.hang(to, url); easel.fresh(); lastSaid['in ' + to] = 1; await visit(to); world.lookAt({ room: -1.9, kitchen: -.7, shop: 0 }[to]);
  if (wish?.to === 'draw' && !wish.done) return grant(); star(1, ''); if (ready) turn(() => say([...line(SPOTS[to]), ...more])); else show('Your picture is on the wall now!', 5000);
});
$('#moreDraw').onclick = () => { hangBox.close(); if (busy) cancel(); easel.open(); };
function drawing() { easel.open(); if (ready && !busy) turn(() => say(line('draw'))); }
// Redrawing it small also strips the location and other details phones hide in photos.
async function shrink(f) {
  const url = URL.createObjectURL(f), i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 448 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blank')), 'image/jpeg', .85));
}

/* ---------- cookies for Santa ---------- */
const savePlate = list => { try { localStorage.setItem('santa-plate', JSON.stringify(list)); } catch { /* the phone is full */ } };
{ let list = []; try { list = JSON.parse(localStorage.getItem('santa-plate')) || []; } catch { /* none yet */ } list = Array.isArray(list) ? list.filter(c => c && ['star', 'tree', 'round', 'heart', 'bell'].includes(c.s) && Array.isArray(c.t)) : []; if (list.length) world.cozy.plate(list); }
$('#toSanta').onclick = async () => {
  const here = world.here, list = here.take?.() || []; if (!list.length) return; here.sent = true; $('#toSanta').hidden = true; savePlate(list); world.cozy.plate(list); if (busy) cancel();
  if (ready) await turn(id => say(line('plate'), id)); if (world.view === 'bake') await visit('room'); world.lookAt(.3); if (!jobDone('bake')) star();
};

/* ---------- a new tree ---------- */
function treeButton() { $('#treeNew').hidden = world.view !== 'bigtree' || !world.here.dressed?.(); }
$('#treeNew').onclick = () => $('#bare').showModal(); $('#bareNo').onclick = () => $('#bare').close();
$('#bareYes').onclick = () => { $('#bare').close(); world.here.startOver?.(); treeButton(); jingle(); if (busy) cancel(); if (ready && who.lines.tree_new) turn(id => say(line('tree_new'), id)); };

/* ---------- five days until Christmas ---------- */
const count = createCountdown({ sound: s => s === 'open' ? [523, 784, 1047, 1568].forEach((f, i) => bell(f, i * .09)) : tone(260, 0, .2, .1, 'triangle', 200), onPick: key => { if (busy) cancel(); turn(id => say(line(key), id)); }, onOpen: async d => { quest = d; if (d.to === 'gift') { await visit('room'); world.lookAt(0); if (count.did(25)) { world.cozy.keepBell(); return openLetter(); } return world.cozy.gift(); } visit(d.to); } });
let quest = null; const days = $('#days');
function showDays() { days.hidden = !count.active || !door.classList.contains('gone'); $('#daysLeft').textContent = count.sleeps() || '🔔'; $('#daysWord').textContent = ['Christmas', 'night'][count.sleeps()] || 'nights'; days.classList.toggle('waiting', count.waiting); days.setAttribute('aria-label', `${count.sleeps()} nights until Christmas. Open the doors`); world.cozy.candles(count.candles); if (count.did(25)) world.cozy.keepBell(); else if (count.today()?.left === 0) world.cozy.gift(); }
days.onclick = () => { if (busy) cancel(); count.show(); };
// True when this finished the job behind today's door.
function jobDone(where) {
  if (!quest || quest.to !== where || !count.finish(quest)) return false; quest = null; if (wish?.to === where) wish.done = true; showDays(); star(2, ''); jingle();
  setTimeout(async () => { if (busy) cancel(); await visit('room'); world.lookAt(-1.9); turn(id => say(line('count_done'), id)); }, 2200); return true;
}
// The bell comes out first, then the family's letter. The letter opens even if Santa's PC is off; then she can still read it.
async function openGift() {
  quest = null; const first = count.finish({ date: 25 }); jingle(); if (busy) cancel(); if (first) star(5, '');
  await Promise.all([turn(id => say(who.lines.bigbox.flat(), id)), sleep(3200)]); showDays(); openLetter();
}
const letterBox = $('#letter'); let letter = []; try { letter = JSON.parse(localStorage.getItem('santa-letter')) || []; } catch { /* it comes with the next hello */ }
function keepLetter(l) { if (!l?.length) return; letter = l; try { localStorage.setItem('santa-letter', JSON.stringify(l)); } catch { /* the phone is full */ } }
function openLetter() {
  if (letter.length < 2 || letterBox.open) return; $('#letterTitle').textContent = letter[0]; $('#letterFrom').textContent = letter.at(-1);
  $('#letterText').replaceChildren(...letter.slice(1, -1).map(t => { const p = document.createElement('p'); p.textContent = t; return p; }));
  document.querySelectorAll('dialog[open]').forEach(d => d.close()); letterBox.showModal(); letterBox.scrollTop = 0; readLetter();
}
function readLetter() {
  if (busy) cancel(); if (!ready) return; const spots = [$('#letterTitle'), ...$('#letterText').children, $('#letterFrom')], mark = el => spots.forEach(s => s.classList.toggle('now', s === el));
  turn(async id => {
    letter.forEach(t => voice(t).catch(() => {}));
    try { if (who.lines.letter) await say(line('letter'), id); for (const [i, el] of spots.entries()) { mark(el); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); await say([letter[i]], id); await sleep(350); check(id); } mark(); if (who.lines.letter_end) await say(line('letter_end'), id); } finally { if (id === turnId) mark(); }
  });
}
$('#letterAgain').onclick = readLetter; $('#closeLetter').onclick = () => letterBox.close(); letterBox.onclose = () => { if (busy) cancel(); jingle(); };
// The app was away for a while: Santa is back in his own clothes, and it may be a new day.
let left = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { left = Date.now(); return; } if (left && Date.now() - left > 600000) world.undress(); if (ready) showDays(); });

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
$('#say').onclick = () => typed(t => { talks[''].push({ role: 'assistant', content: t }); return say(pieces(t)); });
$('#ask').onclick = () => typed(t => answer(t));
$('#closeGrown').onclick = () => grown.close();
$('#kid').onsubmit = async e => { e.preventDefault(); try { await api('/api/child', { name: $('#kName').value, age: +$('#kAge').value, about: $('#kAbout').value }); await hello(); $('#state').textContent = 'Saved. Santa needs about a minute to learn to say her name.'; grown.scrollTop = 0; } catch (err) { $('#state').textContent = err.offline ? "Couldn't save. Santa's PC is not connected." : err.message; grown.scrollTop = 0; } };

/* ---------- front door ---------- */
$('#homeAgain').hidden = !canAdd; $('#homeAgain').onclick = () => { grown.close(); if (busy) cancel(); offerHome(token, friend); };
const door = $('#door'), nameBox = $('#who'), codeBox = $('#code'), msg = $('#doorMsg');
let friend = localStorage.getItem('santa-friend') || '';
// 'new' asks for her name and the passcode. 'back' knows both. 'switch' asks only who is here now.
function doorFor(mode) {
  door.dataset.mode = mode; const back = mode === 'back'; nameBox.parentElement.hidden = back; nameBox.required = !back; codeBox.parentElement.hidden = mode !== 'new'; codeBox.required = mode === 'new';
  $('#doorTitle').textContent = back ? `Hello again, ${friend}!` : "Who's there?"; $('#knock').textContent = back ? 'Knock knock!' : 'Open the door'; $('#other').hidden = !back; $('#other').textContent = `I'm not ${friend}`;
}
function showDoor() { ready = false; doorFor('new'); door.classList.remove('gone'); dock.hidden = gear.hidden = $('#side').hidden = noteBtn.hidden = $('#days').hidden = true; }
function comeIn() { door.classList.add('gone'); dock.hidden = gear.hidden = $('#side').hidden = noteBtn.hidden = false; showDays(); setMusic(musicOn); }
async function hello() { who = await (await api('/api/hello')).json(); ready = true; if (who.name) localStorage.setItem('santa-friend', friend = who.name); keepLetter(who.letter); load('think'); load('more'); }
let retry; function retrySoon() { clearTimeout(retry); retry = setTimeout(async () => { try { await findSanta(); await hello(); show('Santa is awake!', 3000); } catch { if (token) retrySoon(); } }, 75000); }
$('#other').onclick = () => { nameBox.value = ''; doorFor('switch'); nameBox.focus(); };
door.onsubmit = async e => {
  e.preventDefault(); actx.resume(); const mode = door.dataset.mode, name = nameBox.value.trim(); msg.textContent = 'Knocking…'; $('#knock').disabled = true;
  try {
    if (!base) await findSanta();
    if (mode === 'new') { token = (await (await api('/api/login', { code: codeBox.value, name })).json()).token; localStorage.setItem('santa-token', token); } else if (mode === 'switch') await api('/api/me', { name });
    await hello(); codeBox.value = ''; if (mode === 'new' && canAdd) { msg.textContent = ''; await offerHome(token, friend || name); actx.resume(); } talks = { '': [], claus: [], elf: [] }; msg.textContent = ''; comeIn(); world.wave();
    // "Who do I have here?" plays while her name is being recorded for the first time.
    newWish();
    turn(async () => { const door = count.waiting && count.today(), found = line('found'), job = door ? line('count_' + door.left) : count.sleeps() === 6 ? line('count_soon') : line('wish_' + wish.to); [...found, ...job].forEach(s => voice(s).catch(() => {})); const day = new Date(), special = day.getMonth() !== 11 ? '' : day.getDate() === 24 ? 'eve' : day.getDate() === 25 ? 'xmas' : day.getDate() > 25 ? 'day_after' : ''; await say(line('hello')); world.jolly(); await say(found); if (special && !door) await say(line(special)); await say(job); if (door && !document.querySelector('dialog[open]')) count.show(); });
  } catch (err) {
    const off = err.offline || err.message === 'offline'; base = '';
    if (off && mode === 'back') { msg.textContent = ''; comeIn(); newWish(); trouble(err); }
    else msg.textContent = off ? "Santa's PC is off right now. Start Santa on the PC, then try again." : door.dataset.mode !== mode ? 'Please type the passcode again.' : err.message;
  } finally { $('#knock').disabled = false; }
};
doorFor(!token ? 'new' : friend ? 'back' : 'switch');
if (token) findSanta().catch(() => {});
if ('serviceWorker' in navigator && away) navigator.serviceWorker.register('sw.js');
