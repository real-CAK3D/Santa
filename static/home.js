// Putting Santa on the phone's home screen, already signed in.
// Android: Chrome gives the page a real "Add" button, and the app shares her sign-in with Chrome.
// iPhone: only the person can add it, from the Share menu, and the new app starts with empty storage. So while the card
// is open the sign-in is kept after the # in the address, which the iPhone saves with the icon. That part of an address
// is never sent to any website, and it is taken away again as soon as the card closes.
const $ = s => document.querySelector(s), box = $('#home'), ua = navigator.userAgent;
export const onHome = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const iPhone = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/.test(ua), inApp = /FBAN|FBAV|Instagram|; wv\)/.test(ua);
export const canAdd = !onHome && (iPhone || android);
const tidy = () => { if (location.hash.startsWith('#home=')) history.replaceState(null, '', location.pathname + location.search); };

// The first time the new app opens, it picks up the sign-in that came with the icon.
try {
  const m = location.hash.match(/^#home=(.+)$/);
  if (m && onHome && !localStorage.getItem('santa-token')) { const { t, n } = JSON.parse(decodeURIComponent(m[1])); if (typeof t === 'string' && t) { localStorage.setItem('santa-token', t); if (typeof n === 'string' && n) localStorage.setItem('santa-friend', n); } }
} catch { /* then she types the passcode once */ }
tidy();

function draw(state = inApp ? 'inapp' : window.homePrompt ? 'button' : iPhone ? 'iphone' : 'menu') { box.dataset.state = state; $('#homeTitle').textContent = state === 'done' ? 'Look on your home screen' : 'Add Santa to your home screen'; $('#homeLater').textContent = state === 'done' ? 'Stay here for now' : 'Not now'; }
addEventListener('home-ready', () => { if (box.open && box.dataset.state === 'menu') draw(); });
addEventListener('appinstalled', () => { window.homePrompt = null; if (box.open) draw('done'); });
$('#homeAdd').onclick = async () => { const ask = window.homePrompt; if (!ask) return draw(); window.homePrompt = null; ask.prompt(); const { outcome } = await ask.userChoice; draw(outcome === 'accepted' ? 'done' : 'menu'); };
$('#homeLater').onclick = () => box.close();

/** Shows the card, and finishes when it is closed. */
export function offerHome(token, name) {
  if (!canAdd || box.open) return Promise.resolve();
  if (iPhone && token) history.replaceState(null, '', '#home=' + encodeURIComponent(JSON.stringify({ t: token, n: name })));
  draw(); box.showModal(); return new Promise(done => box.addEventListener('close', () => { tidy(); done(); }, { once: true }));
}
