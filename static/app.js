import { createWorld } from './world.js';
import { LINK_ID } from './link.js';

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
const actx = new (window.AudioContext || window.webkitAudioContext)(), ear = actx.createAnalyser(); ear.fftSize = 512; ear.connect(actx.destination);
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
const nextNote = () => bell(tune[note++ % tune.length] * 2);

/* ---------- Santa talking ---------- */
let who = { name: '', lines: {} }, history = [], busy = false, ready = false, hideTimer, playing = null;
const setBusy = b => { busy = b; dock.classList.toggle('busy', b); };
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
  show(parts.at(-1), 2500);
}
function trouble(e) {
  if (e.offline || e.message === 'offline') { ready = false; show('Santa is napping! You can still play in his room.', 6000); retrySoon(); }
  else show(e.message, 6000);
}
async function turn(fn) { if (busy) return; if (!ready) { show('Santa is napping! You can still play in his room.', 4000); return; } setBusy(true); world.facePlayer(); try { await fn(); } catch (e) { trouble(e); } finally { setBusy(false); } }
const line = key => who.lines[key] || [];
const localNow = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
async function answer(message, { filler = 'think', path = '/api/chat', body } = {}) {
  const job = api(path, body || { message, history, now: localNow() }).then(r => r.json()); job.catch(() => {});
  if (filler) { await say(line(filler)).catch(() => {}); show('…'); }
  const out = await job;
  history.push({ role: 'user', content: message }, { role: 'assistant', content: out.text }); history = history.slice(-12);
  await say(out.sentences);
}

/* ---------- tapping things in the room ---------- */
const lastSaid = {};
function tapped(name) {
  if (name === 'orb') return nextNote();
  ({ elf: giggle, reindeer: jingle, trip: jingle, present: () => [523, 659, 784, 1047].forEach((f, i) => bell(f, i * .09)), clock: () => { bell(784); bell(622, .4); bell(698, .8); bell(466, 1.2); }, tree: nextNote, cookie: () => [0, .16, .32].forEach(a => tone(190, a, .07, .16, 'square', 90)), fire: () => tone(120, 0, .6, .12, 'triangle', 60), santa: () => {} })[name]?.();
  if (busy || !ready) { if (!ready && name === 'santa') show('Santa is napping! You can still play in his room.', 4000); return; }
  if (name === 'clock') return turn(() => { const d = new Date(), t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(':00', " o'clock"); return say([...line('clock'), `My clock says it is ${t}.`]); });
  if (name === 'santa') return turn(() => say(['Ho ho ho!']));
  // After the first time, only talk about a thing now and then so play isn't interrupted.
  const n = performance.now(); if (lastSaid[name] && n - lastSaid[name] < (name === 'trip' ? 8000 : 45000)) return; lastSaid[name] = n;
  turn(() => say(line(name)));
}
const world = createWorld($('#room'), { onTap: tapped, level });

/* ---------- hold to talk ---------- */
let rec, stream, holding = false;
const letGoOfMic = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
async function startTalk() {
  if (busy || holding) return; if (!ready) return turn(() => {});
  holding = true; talk.classList.add('on'); world.facePlayer();
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch { holding = false; talk.classList.remove('on'); show('Santa needs the microphone. Ask a grown-up to allow it in settings.', 6000); return; }
  if (!holding) { letGoOfMic(); show('Hold the red button while you talk.', 4000); return; }
  const chunks = [], began = performance.now(); rec = new MediaRecorder(stream); rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = () => { letGoOfMic(); if (performance.now() - began < 500) { show('Hold the red button while you talk.', 4000); return; } hear(new Blob(chunks, { type: rec.mimeType })); };
  rec.start(); show('Santa is listening…'); setTimeout(() => rec?.state === 'recording' && stopTalk(), 25000);
}
function stopTalk() { if (!holding) return; holding = false; talk.classList.remove('on'); if (rec?.state === 'recording') rec.stop(); }
function hear(blob) {
  turn(async () => {
    const f = new FormData(); f.append('audio', blob, 'talk'); const { text } = await (await api('/api/listen', f)).json();
    if (!text) { show("Santa didn't hear that. Try again, a little louder.", 5000); return; }
    heard.textContent = `You said: ${text}`; heard.hidden = false; setTimeout(() => heard.hidden = true, 9000); await answer(text);
  });
}
talk.addEventListener('pointerdown', e => { e.preventDefault(); talk.setPointerCapture(e.pointerId); startTalk(); });
for (const ev of ['pointerup', 'pointercancel']) talk.addEventListener(ev, stopTalk);
const spaceOk = e => (e.code === 'Space' || (e.code === 'Enter' && document.activeElement === talk)) && !/INPUT|TEXTAREA|SUMMARY/.test(document.activeElement.tagName) && !document.querySelector('dialog[open]') && (document.activeElement === talk || document.activeElement === document.body);
addEventListener('keydown', e => { if (spaceOk(e)) { e.preventDefault(); if (!e.repeat) startTalk(); } });
addEventListener('keyup', e => { if (holding && (e.code === 'Space' || e.code === 'Enter')) stopTalk(); });
addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });

/* ---------- show Santa a picture ---------- */
$('#photo').onclick = () => { if (!busy) ready ? $('#file').click() : turn(() => {}); };
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let small; try { small = await shrink(f); } catch { show("Santa couldn't open that picture. Try another one.", 5000); return; }
  const img = $('#snap img'); URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(small); $('#snap').hidden = false;
  await turn(() => { const form = new FormData(); form.append('photo', small, 'photo.jpg'); return answer('(She showed Santa a photo.)', { filler: 'look', path: '/api/look', body: form }); });
  setTimeout(() => $('#snap').hidden = true, 5000);
};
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
const door = $('#door');
function showDoor() { ready = false; door.classList.remove('gone'); dock.hidden = gear.hidden = true; }
function comeIn() { door.classList.add('gone'); dock.hidden = gear.hidden = false; }
async function hello() { who = await (await api('/api/hello')).json(); ready = true; }
let retry; function retrySoon() { clearTimeout(retry); retry = setTimeout(async () => { try { await findSanta(); await hello(); show('Santa is awake!', 3000); } catch { if (token) retrySoon(); } }, 75000); }
door.onsubmit = async e => {
  e.preventDefault(); actx.resume(); const msg = $('#doorMsg'); msg.textContent = 'Knocking…';
  try { if (!base) await findSanta(); token = (await (await api('/api/login', { code: $('#code').value })).json()).token; localStorage.setItem('santa-token', token); await hello(); msg.textContent = ''; $('#code').value = ''; comeIn(); world.wave(); turn(() => say(line('hello'))); }
  catch (err) { msg.textContent = err.offline || err.message === 'offline' ? "Santa's PC is off right now. Start Santa on the PC, then try again." : err.message; base = ''; }
};
(async () => {
  if (!token) return; comeIn();
  try { await findSanta(); await hello(); world.wave(); show(`Hello${who.name ? ', ' + who.name : ''}! Hold the red button and talk to me.`, 7000); } catch (e) { if (token) trouble(e); }
})();
if ('serviceWorker' in navigator && away) navigator.serviceWorker.register('sw.js');
