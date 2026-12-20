// Five doors, one for each day before Christmas, and a present on Christmas morning.
// Each door is a little job for Santa. A finished job lights a candle over his fireplace.
// A door she missed can still be opened later, so nobody is ever too late.
export const DAYS = [
  { date: 20, left: 5, to: 'bigtree', pic: '🎄', job: 'Decorate the tree', how: 'Hang six things on your Christmas tree.' },
  { date: 21, left: 4, to: 'bake', pic: '🍪', job: 'Bake for Santa', how: 'Frost some cookies and send them to Santa.' },
  { date: 22, left: 3, to: 'stable', pic: '🦌', job: 'Feed the reindeer', how: 'Give every reindeer the right snack.' },
  { date: 23, left: 2, to: 'pack', pic: '🎁', job: 'Pack the presents', how: 'Help the elves with the last presents.' },
  { date: 24, left: 1, to: 'story', pic: '📖', job: 'Christmas Eve story', how: 'Sit by the fire while Santa reads to you.' },
  { date: 25, left: 0, to: 'gift', pic: '🔔', job: 'Christmas morning', how: 'There is a present on Santa\'s lap. Open it!' },
];
const KEY = 'santa-count', $ = s => document.querySelector(s), box = $('#count');

export function createCountdown({ onPick, onOpen, sound }) {
  const now = () => { const d = new Date(); return d.getMonth() === 11 ? d.getDate() : 0; }, year = new Date().getFullYear();
  let state = { year, open: [], done: [] }; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.year === year && Array.isArray(s.open) && Array.isArray(s.done)) state = s; } catch { /* start fresh */ }
  const save = () => localStorage.setItem(KEY, JSON.stringify(state)), today = () => DAYS.find(d => d.date === now()), sleeps = () => Math.max(0, 25 - now());
  let chosen = null;
  function draw() {
    const n = sleeps(); $('#countTitle').textContent = now() > 25 ? 'Christmas is over, see you next year!' : n ? `${n} ${n === 1 ? 'night' : 'nights'} until Christmas` : 'Merry Christmas!';
    $('#doors').replaceChildren(...DAYS.map(d => { const b = document.createElement('button'), open = state.open.includes(d.date), done = state.done.includes(d.date), can = d.date <= now(); b.className = [open && 'open', done && 'done', can && !open && 'ready', chosen === d && 'chosen', !d.left && 'big'].filter(Boolean).join(' ');
      b.innerHTML = '<i></i><b></b>'; b.firstChild.textContent = d.pic; b.lastChild.textContent = d.left || '🎁'; b.setAttribute('aria-label', open ? `${d.job}${done ? ', finished' : ''}` : d.left ? `Door ${d.left}${can ? ', ready to open' : ', not yet'}` : `Christmas morning${can ? ', ready to open' : ', not yet'}`); b.onclick = () => pick(d, b); return b; }));
    $('#countJob').textContent = chosen ? chosen.job : today() && !state.open.includes(now()) ? 'A door is ready. Tap it!' : state.done.length ? `You lit ${state.done.filter(d => d < 25).length} of 5 candles` : now() < 20 ? 'The first door opens on December 20.' : 'Tap a door.'; $('#countHow').textContent = chosen ? state.done.includes(chosen.date) ? !chosen.left ? 'Come and read your letter again!' : 'You already did this one. Do it again if you like!' : chosen.how : ''; $('#countGo').hidden = !chosen;
  }
  function pick(d, b) {
    if (d.date > now()) { sound('wait'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return onPick(now() < 20 ? 'count_soon' : 'count_wait'); }
    chosen = d; if (!state.open.includes(d.date)) { state.open.push(d.date); save(); sound('open'); } draw(); onPick('count_' + d.left);
  }
  $('#closeCount').onclick = () => box.close(); $('#countGo').onclick = () => { box.close(); onOpen(chosen); };
  return {
    show() { chosen = null; draw(); box.showModal(); }, sleeps, today,
    get active() { return now() > 0 && now() <= 31; }, get waiting() { const d = today(); return !!d && !state.open.includes(d.date); }, get candles() { return state.done.filter(d => d < 25).length; },
    did: date => state.done.includes(date), finish(d) { if (!state.done.includes(d.date)) { state.done.push(d.date); save(); return true; } return false; },
  };
}
