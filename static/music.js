// Christmas carols played live by a little music box, so there are no song files to download.
// Every tune here is old enough to belong to everyone (the newest, Jingle Bells, is from 1857).
// Notes: c = C5, C = C4, c' = C6, # sharp, - flat, then the length in beats. r = rest. Chords: one per bar, "G/C" splits a bar, small letter = minor.
export const SONGS = [
  { name: 'Jingle Bells', bpm: 176, beats: 4, bells: 1, tune: `G1 e1 d1 c1 | G3 G.5 G.5 | G1 e1 d1 c1 | A4 | A1 f1 e1 d1 | B4 | g1 g1 f1 d1 | e4 | G1 e1 d1 c1 | G4 | G1 e1 d1 c1 | A3 A1 | A1 f1 e1 d1 | g1 g1 g1 g1 | a1 g1 f1 d1 | c2 g2 |
      e1 e1 e2 | e1 e1 e2 | e1 g1 c1.5 d.5 | e4 | f1 f1 f1.5 f.5 | f1 e1 e1 e.5 e.5 | e1 d1 d1 e1 | d2 g2 | e1 e1 e2 | e1 e1 e2 | e1 g1 c1.5 d.5 | e4 | f1 f1 f1.5 f.5 | f1 e1 e1 e.5 e.5 | g1 g1 f1 d1 | c4`,
    chords: 'C C C F F G G C C C C F F G G C C C C C F C G G C C C C F C G C' },
  { name: 'Silent Night', bpm: 84, beats: 3, tune: `g1.5 a.5 g1 | e3 | g1.5 a.5 g1 | e3 | d'2 d'1 | b3 | c'2 c'1 | g3 | a2 a1 | c'1.5 b.5 a1 | g1.5 a.5 g1 | e3 | a2 a1 | c'1.5 b.5 a1 | g1.5 a.5 g1 | e3 | d'2 d'1 | f'1.5 d'.5 b1 | c'3 | e'3 | c'1 g1 e1 | g1.5 f.5 d1 | c3 | c2 r1`,
    chords: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
  { name: 'Deck the Halls', bpm: 138, beats: 4, bells: 1, tune: `g1.5 f.5 e1 d1 | c1 d1 e1 c1 | d.5 e.5 f.5 d.5 e1.5 d.5 | c1 B1 c2 | g1.5 f.5 e1 d1 | c1 d1 e1 c1 | d.5 e.5 f.5 d.5 e1.5 d.5 | c1 B1 c2 | d1.5 e.5 f1 d1 | e1.5 f.5 g1 d1 | e.5 f#.5 g1 a.5 b.5 c'1 | b1 a1 g2 | g1.5 f.5 e1 d1 | c1 d1 e1 c1 | a.5 a.5 a.5 a.5 g1.5 f.5 | e1 d1 c2`,
    chords: 'C C G/C G/C C C G/C G/C G C C/F D/G C C F/C G/C' },
  { name: 'We Wish You a Merry Christmas', bpm: 150, beats: 3, bells: 1, tune: `r2 G1 | c1 c.5 d.5 c.5 B.5 | A1 A1 A1 | d1 d.5 e.5 d.5 c.5 | B1 G1 G1 | e1 e.5 f.5 e.5 d.5 | c1 A1 G.5 G.5 | A1 d1 B1 | c2 G1 | c1 c1 c1 | B2 B1 | c1 B1 A1 | G2 d1 | e1 d1 c1 | g1 G1 G.5 G.5 | A1 d1 B1 | c3`,
    chords: 'C C F D G C F G C C G D G C C G C' },
  { name: 'Joy to the World', bpm: 92, beats: 2, tune: `c'1 b.75 a.25 | g1.5 f.5 | e1 d1 | c1.5 g.5 | a1.5 a.5 | b1.5 b.5 | c'1.5 c'.5 | c'.5 b.5 a.5 g.5 | g.75 f.25 e.5 c'.5 | c'.5 b.5 a.5 g.5 | g.75 f.25 e.5 e.5 | e.5 e.5 e.5 e.25 f.25 | g1.5 f.25 e.25 | d.5 d.5 d.5 d.25 e.25 | f1.5 e.25 d.25 | c.5 c'1 a.5 | g.75 f.25 e.5 f.5 | e1 d1 | c2`,
    chords: 'C C C/G C F G C C C C C C C G G C C C/G C' },
  { name: 'O Christmas Tree', bpm: 104, beats: 3, tune: `r2 G1 | c.75 c.25 c1 d1 | e.75 e.25 e1.5 e.5 | d.5 e.5 f1 B1 | d1 c1 G1 | c.75 c.25 c1 d1 | e.75 e.25 e1.5 e.5 | d.5 e.5 f1 B1 | d1 c1 r.5 g.5 | g.5 e.5 a1.5 g.5 | g.5 f.5 f1.5 f.5 | f.5 d.5 g1.5 f.5 | f.5 e.5 e1 G1 | c.75 c.25 c1 d1 | e.75 e.25 e1.5 e.5 | d.5 e.5 f1 B1 | d1 c2`,
    chords: 'C C C G C C C G C C G G C C C G C' },
  { name: 'The First Noel', bpm: 104, beats: 3, tune: `r2 e.5 d.5 | c1.5 d.5 e.5 f.5 | g2 a.5 b.5 | c'1 b1 a1 | g2 a.5 b.5 | c'1 b1 a1 | g1 a1 b1 | c'1 g1 f1 | e2 e.5 d.5 | c1.5 d.5 e.5 f.5 | g2 c'.5 b.5 | a2 a1 | g3 | c'1 b1 a1 | g1 a1 b1 | c'1 g1 f1 | e3`,
    chords: 'C C C F C F G C C C C F C F G C C' },
  { name: 'O Come, All Ye Faithful', bpm: 112, beats: 4, tune: `r3 G1 | G2 D1 G1 | A2 D2 | B1 A1 B1 c1 | B2 A1 G1 | G2 F#1 E1 | F#1 G1 A1 B1 | F#2 E1.5 D.5 | D3 r1 | d2 c1 B1 | c2 B2 | A1 B1 G1 A1 | F#1.5 E.5 D1 G1 | G1 F#1 G1 A1 | G2 D1 B1 | B1 A1 B1 c1 | B2 A1 B1 | c1 B1 A1 G1 | F#2 G1 c1 | B2 A1.5 G.5 | G3 r1`,
    chords: 'G G D G G/D e/D D D/A D G C/G D D G G G G/D a D/C G/D G' },
  { name: 'Away in a Manger', bpm: 100, beats: 3, tune: `r2 c1 | c1 B-1 A1 | A1 G1 F1 | F1 E1 D1 | C2 C1 | C1 D1 C1 | C1 G1 E1 | D1 C1 F1 | A2 c1 | c1 B-1 A1 | A1 G1 F1 | F1 E1 D1 | C2 C1 | B-1 A1 G1 | A1 G1 F1 | G1 D1 E1 | F3`,
    chords: 'F F F B- F C C F F F F B- F C F C F' },
  { name: 'Good King Wenceslas', bpm: 140, beats: 4, bells: 1, tune: `G1 G1 G1 A1 | G1 G1 D2 | E1 D1 E1 F#1 | G2 G2 | G1 G1 G1 A1 | G1 G1 D2 | E1 D1 E1 F#1 | G2 G2 | d1 c1 B1 A1 | B1 A1 G2 | E1 D1 E1 F#1 | G2 G2 | D1 D1 E1 F#1 | G1 G1 A2 | d1 c1 B1 A1 | G2 c2 | G4`,
    chords: 'G G C/D G G G C/D G G/D G C/D G D G/D G/D G/C G' },
  { name: 'Angels We Have Heard on High', bpm: 126, beats: 4, tune: `A1 A1 A1 c1 | c1.5 B-.5 A2 | A1 G1 A1 c1 | A1.5 G.5 F2 | A1 A1 A1 c1 | c1.5 B-.5 A2 | A1 G1 A1 c1 | A1.5 G.5 F2 | c2 d.5 c.5 B-.5 A.5 | B-2 c.5 B-.5 A.5 G.5 | A2 B-.5 A.5 G.5 F.5 | G1.5 C.5 C2 | F1 G1 A1 B-1 | A2 G2 | c2 d.5 c.5 B-.5 A.5 | B-2 c.5 B-.5 A.5 G.5 | A2 B-.5 A.5 G.5 F.5 | G1.5 C.5 C2 | F1 G1 A1 B-1 | A2 G2 | F4`,
    chords: 'F C/F F C/F F C/F F C/F F g F C F F/C F g F C F F/C F' },
  { name: 'Hark! The Herald Angels Sing', bpm: 120, beats: 4, tune: `D1 G1 G1.5 F#.5 | G1 B1 B1 A1 | d1 d1 d1.5 c.5 | B1 A1 B2 | D1 G1 G1.5 F#.5 | G1 B1 B1 A1 | d1 A1 A1.5 F#.5 | F#1 E1 D2 | d1 d1 d1 G1 | c1 B1 B1 A1 | d1 d1 d1 G1 | c1 B1 B1 A1 | e1 e1 e1 d1 | c1 B1 c2 | A1 B.5 c.5 d1.5 G.5 | G1 A1 B2 | e1.5 e.5 e1 d1 | c1 B1 c2 | A1 B.5 c.5 d1.5 G.5 | G1 A1 G2`,
    chords: 'G G/D G D/G G G/D D A/D G D/G G D/G C a D/G D/G C a D/G D/G' },
];

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (letter, mark) => (letter === letter.toUpperCase() ? 60 : 72) + STEP[letter.toUpperCase()] + (mark.includes('#') ? 1 : 0) - (mark.includes('-') ? 1 : 0) + (mark.includes("'") ? 12 : 0);
const hz = m => 440 * 2 ** ((m - 69) / 12);
export function read(song) {
  const notes = [], bars = song.tune.split('|').map(b => b.trim().split(/\s+/)), chords = song.chords.split(/\s+/), odd = [];
  let at = 0;
  bars.forEach((bar, i) => { let sum = 0; for (const n of bar) { const [, l, mark, len] = n.match(/^([A-Ga-gr])([#'-]*)([\d.]+)$/); if (l !== 'r') notes.push({ at: at + sum, len: +len, m: midi(l, mark) }); sum += +len; } if (Math.abs(sum - song.beats) > 1e-6) odd.push(i + 1); at += song.beats; });
  const harmony = []; chords.forEach((c, i) => { const parts = c.split('/'); parts.forEach((p, k) => { const minor = p[0] !== p[0].toUpperCase(), root = 48 + STEP[p[0].toUpperCase()] + (p[1] === '-' ? -1 : 0); harmony.push({ at: (i + k / parts.length) * song.beats, len: song.beats / parts.length, root: root > 55 ? root - 12 : root, third: minor ? 3 : 4 }); }); });
  return { notes, harmony, beats: at, odd, match: bars.length === chords.length };
}

export function createMusic(ctx, out = ctx.destination) {
  const vol = ctx.createGain(), mix = ctx.createGain(), wet = ctx.createGain(), room = ctx.createConvolver(); vol.gain.value = 0; mix.gain.value = .27; wet.gain.value = .5;
  const len = ctx.sampleRate * 2.2, imp = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; } room.buffer = imp;
  mix.connect(vol); mix.connect(room).connect(wet).connect(vol); vol.connect(out);
  const hiss = ctx.createBuffer(1, ctx.sampleRate * .12, ctx.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; }
  function ping(f, t, dur, v, kind) {
    const parts = kind === 'box' ? [[1, 1], [3.01, .22], [5.6, .07]] : kind === 'flute' ? [[1, 1], [2, .18], [3, .05]] : [[1, 1], [2, .3]];
    for (const [k, a] of parts) { const o = ctx.createOscillator(), g = ctx.createGain(), end = t + (kind === 'flute' ? dur + .12 : Math.max(dur, .5) * 1.6 / Math.sqrt(k)); o.frequency.value = f * k;
      g.gain.setValueAtTime(.0001, t); if (kind === 'flute') { g.gain.linearRampToValueAtTime(v * a, t + .05); g.gain.setValueAtTime(v * a, t + Math.max(.06, dur - .04)); g.gain.linearRampToValueAtTime(.0001, end); } else { g.gain.exponentialRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, end); }
      o.connect(g).connect(mix); o.start(t); o.stop(end + .02); }
  }
  function pad(root, third, t, dur) { for (const s of [12, 12 + third, 19]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz(root + s); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.022, t + Math.min(.4, dur / 2)); g.gain.linearRampToValueAtTime(.0001, t + dur + .25); o.connect(g).connect(mix); o.start(t); o.stop(t + dur + .3); } }
  function shake(t, v) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = 7200; f.Q.value = 2.5; g.gain.value = v; s.connect(f).connect(g).connect(mix); s.start(t); }
  // Each carol is played twice: music box first, then a soft flute with the box an octave above.
  function events(song) {
    const { notes, harmony, beats } = read(song), b = 60 / song.bpm, ev = [];
    for (const pass of [0, 1]) { const off = pass * beats;
      for (const n of notes) ev.push([(off + n.at) * b, t => { if (pass) { ping(hz(n.m), t, n.len * b, .1, 'flute'); ping(hz(n.m + 12), t, n.len * b, .05, 'box'); } else ping(hz(n.m), t, n.len * b, .17, 'box'); }]);
      for (const h of harmony) { ev.push([(off + h.at) * b, t => { pad(h.root, h.third, t, h.len * b); ping(hz(h.root), t, h.len * b, .1, 'harp'); }]); const tones = [12, 12 + h.third, 19, 12 + h.third]; for (let k = 1; k < h.len; k++) ev.push([(off + h.at + k) * b, t => ping(hz(h.root + tones[k % 4]), t, b, .045, 'harp')]); }
      if (song.bells) for (let k = 0; k < beats; k++) ev.push([(off + k) * b, t => shake(t, k % 2 ? .05 : .09)]);
    }
    return { ev: ev.sort((x, y) => x[0] - y[0]), dur: beats * 2 * b };
  }
  let on = false, level = 1, order = [], last = -1, cur = null, i = 0, t0 = 0, timer = 0, title = '';
  const loud = () => vol.gain.setTargetAtTime(on ? level : 0, ctx.currentTime, level < 1 || !on ? .08 : .6);
  function next(when) { if (!order.length) { order = SONGS.map((_, k) => k).sort(() => Math.random() - .5); if (order[0] === last) order.push(order.shift()); } last = order.shift(); title = SONGS[last].name; cur = events(SONGS[last]); i = 0; t0 = when; }
  function feed() { if (!on || ctx.state !== 'running') return; const now = ctx.currentTime; if (!cur) next(now + .3); if (now - t0 - (cur.ev[i]?.[0] ?? cur.dur) > 1) t0 = now + .1 - (cur.ev[i]?.[0] ?? cur.dur); while (i < cur.ev.length && t0 + cur.ev[i][0] < now + 1.2) { cur.ev[i][1](Math.max(now, t0 + cur.ev[i][0])); i++; } if (i >= cur.ev.length && now > t0 + cur.dur) next(now + 1.6); }
  return {
    start() { on = true; loud(); clearInterval(timer); timer = setInterval(feed, 250); feed(); },
    stop() { on = false; loud(); clearInterval(timer); cur = null; },
    set(l) { level = l; loud(); },                       // 1 = normal, less while Santa talks, 0 while he listens
    skip() { if (on) next(ctx.currentTime + .2); },
    get title() { return on ? title : ''; }, events, vol,
  };
}
