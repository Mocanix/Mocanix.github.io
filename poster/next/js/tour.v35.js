// The guided tour (MAIN·25b, 2026-12-04 13:xx; Mo 12:45, after John and Hemanth struggled with the letter dock: "The first page should
// instruct them on how to use the guide. Drop the letters ... swipe to the right to move between each animation. At the end of each,
// the background goes the way it does and big text appears that suggests the next question. ... a bar that makes it easy for them to
// understand how long is left ... Have the animation ignore any inputs until it's done. Then allow us to either go back (smaller) or go
// ahead (the large suggestive swipe right) ... a poster render they can click to at any point that will zoom out to a full poster render
// and ask (which part do you want to revisit?) and then move on to the next one ... use obviously the final version of this poster").
//
// Flow: welcome (how to use it; slide to start) -> for each part of the poster, in its reading order: a short zoom on the printed poster
// to that part (so the eye knows where to look up to) -> the part's animation, which plays by itself while every touch is ignored (a
// segmented bar shows what is left) -> the frosted end screen with the question that leads on, a large slide-right control, and small
// Back / Watch again -> ... -> "Next: the gaps we close". The poster button opens the whole poster at any time to pick a part.
// The pictures are the guide's own renderers (charts.js, a1a2.js, trial.js, dive.js, f1clip.js, gijclip.js, qclip.js, hclip.js),
// loaded part by part in tour order, so the first part plays as soon as its own few hundred KB are in.
// v33 (MAIN·25b, 2026-12-05, Mo on the QR page 06:33-06:36): B's words go small into the empty cell beside the field; the highlight
// starts on a Start button, waits after each part (a Next bar that fills as the part plays), and runs 15 % slower; each version links
// to the other from its first page and from the poster map. tour.js (v32) is kept unchanged for pages cached before the switch.
// v34 (12-05 07:2x, Mo 07:14): a bar under every part (play / pause, drag through the part, the speed from 0.25x to 2x; a tap on the
// picture pauses); the zoom between parts waits on the whole poster with the next box glowing red until a tap; each part's key point
// (the highlight: right above Next; the full tour: above the question).
// v35 (12-05 08:0x, Mo 07:57): a Home button beside Poster (back to this version's first page, which links to the other one);
// the highlight's map keeps its own 4 parts here and asks before opening the full story for any other part; the full story,
// opened that way, says so at the top, with a button back to the 1-minute version.
import { FieldPainter, CamSheets, loadImage } from './field.js?v=9';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const M = 'media/';
const getJSON = (u) => fetch(M + u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const ease = { lin: (t) => t, io: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// an entrance never leaves words hidden: it is also finished on a timer, in case the phone holds the animation clock back
// (power saving, a tab coming back from the background)
const enter = (el, kf, o) => { const a = el.animate(kf, o); setTimeout(() => { try { a.finish(); } catch (_) { /* gone */ } }, (o.duration || 0) + (o.delay || 0) + 150); return a; };
const EASE = 'cubic-bezier(.65,0,.25,1)';
// the poster's own words, in the poster's colours (areas, cell types; *word* = the corollary-discharge red)
const paint = (s) => s.replace(/\*(.+?)\*/g, '<span class="cd">$1</span>')
  .replace(/corollary discharge/g, '<span class="cd">corollary discharge</span>')
  .replace(/\bS1Oro\b/g, '<span class="s1">S1Oro</span>').replace(/\bFLMo\b/g, '<span class="fl">FLMo</span>')
  .replace(/\bM1\b(?!-)/g, '<span class="fl">M1</span>').replace(/\bS1\b(?!-)/g, '<span class="s1">S1</span>')
  .replace(/\bIT\b/g, '<span class="it">IT</span>').replace(/\bPT\b/g, '<span class="pt">PT</span>');

// ================================================================================================= the parts, in the poster's order
// band = the poster's own section tab; name = its words for that part; segs = which picture plays, and how (deck progress p, seconds at
// the first speed); lines = the narration, each line [from fraction f of the part, words]; ask = the question that leads to the next
// part (Hemanth's rule: no FLMo / S1Oro before the cortex-wide screen, part C).
// Mo 2026-12-04 20:53, on his phone: "It's too fast slow it down and keep all the text on screen for them to read if they want. Only the
// animation itself is fast. So deal with the text as appropriate." So: every line stays on screen once it has come (the newest bright,
// the earlier ones dimmed, all readable), it stays through the question at the end, and each part runs SLOW times slower, with every
// line given at least the time it takes to read before the next one comes (plan()).
let TR = null;   // the trial (part B), for its built-up words
// I and J: each response type gets its own line as its trace is drawn (on phones the chart has room only for its number and share).
// The chart draws type k from qd = ss(0.72, 0.95, p) >= 0.18 k (gijclip.js label()), so type k's line comes at that p (segs are linear)
const typeAt = (k) => { if (!k) return 0.72; const ss = (t) => t * t * (3 - 2 * t); let lo = 0, hi = 1; for (let n = 0; n < 30; n++) { const m = (lo + hi) / 2; if (ss(m) < 0.18 * k) lo = m; else hi = m; } return 0.72 + 0.23 * hi; };
const typeLines = (id) => { const ch = R.ch[id], T = ch && ch.types ? ch.types() : null; if (!T) return [];
  // the name only: each type's share is printed beside its trace in the chart, right above
  const cell = (typ, k) => (k < T[typ].K ? `<span><b class="${typ.toLowerCase()}">${typ}&nbsp;${k + 1}</b> ${T[typ].names[k]}</span>` : '<span></span>');
  return [0, 1, 2].slice(0, Math.max(T.IT.K, T.PT.K)).map((k) => [typeAt(k), cell('IT', k) + cell('PT', k), 'tr']); };
const ALL = [
  { k: 'A', band: 'Why it matters', name: 'every movement makes its own touch', group: 'charts',
    segs: [{ d: 'ch-question', p: [0.14, 0.14], s: 1.2 }, { d: 'ch-question', p: [0.19, 0.53], s: 5.5, e: 'lin' }, { d: 'ch-question', p: [0.53, 0.975], s: 9, e: 'lin' }],
    lines: [[0, 'Motor cortex M1, touch cortex S1'], [0.08, 'Every movement makes its own touch'], [0.17, 'M1 may send S1 a copy of the command'],
      [0.26, 'The expected touch is subtracted'], [0.43, 'Slice across M1 and S1'], [0.74, 'Two output cell types: IT and PT']],
    ask: 'Which cells would carry such a copy?',
    key: 'The idea: M1 may send S1 a copy of the command, carried by IT or PT cells.' },
  { k: 'Q', band: 'The question', name: 'which type sends it, which receives it?', group: 'q',
    segs: [{ d: 'ch-q', p: [0, 1], s: 8, e: 'lin' }],
    lines: [[0, 'Does M1 change S1 during movement?'], [0.3, 'Which type sends it, which receives it?']],
    ask: 'How do we catch it in action?',
    key: 'The question: which cell type sends the copy, and which one receives it.' },
  { k: 'B', band: 'How we ask it', name: 'a dexterous task', group: 'trial', big: true,
    segs: [{ d: 'trial', p: [0, 1], s: 13, e: 'lin' }],
    // the built-up words, beside the field (Mo 12-05 06:33: "have that text be smaller in that black space to the right"): one short
    // line per moment, each kept as it comes; the full tour's question screen after B shows them as one line under the frost
    cap: (f, t) => { const ev = TR && TR.events, one = '<span class="bw">One real trial</span>'; if (!ev) return one;
      const ln = []; for (const [at, k, w] of [[0, 0, 'Food in.'], [ev.lift, 1, 'Hands lift.'], [ev.lift + 0.7, 2, '<b class="fl">Motor&nbsp;↑</b>'], [ev.lift + 1.5, 2, '<b class="s1">Touch&nbsp;↓</b>']]) if (t >= at) ln[k] = ln[k] ? ln[k] + ' ' + w : w;
      return ln.length ? ln.filter(Boolean).map((w) => `<span class="bw">${w}</span>`).join(' ') : one; },
    ask: 'Where in the cortex do we look?',
    key: 'The clearest example cell of each area: after the hands lift, the FLMo cell rises and the S1Oro cell falls.' },   // NB·43 12-05 07:35
  { k: 'C', band: 'How we ask it', name: 'the areas', group: 'dive',
    segs: [{ d: 'dive', p: [1.0, 0.5], s: 6.5 }],
    lines: [[0, 'Through a 3 mm glass window'], [0.45, 'Frontal lateral motor cortex (FLMo) and S1-mouth-touch (S1Oro)']],
    ask: 'Which cells do we record there?',
    key: 'Where we record: FLMo and S1Oro, through a glass window.' },
  { k: 'D', band: 'How we ask it', name: 'the cells', group: 'dive',
    segs: [{ d: 'dive', p: [0.5, 0.0], s: 6.5 }, { d: 'dive', p: [0, 0], s: 2.5 }],
    lines: [[0, 'Down to single neurons'], [0.6, 'Each dot: one neuron, firing']],
    ask: 'What does S1Oro do as the food arrives?',
    key: 'Each dot is one neuron, so every cell can be followed on its own.' },
  { k: 'F', band: 'What we found · 1', name: 'S1Oro feels the food arrive', group: 'f1',
    segs: [{ d: 'ch-f1', p: [0, 1], s: 11, e: 'lin' }],
    lines: [[0, '122 S1Oro IT neurons, three trials in a row']],
    ask: 'How do 122 cells make one answer?',
    key: 'S1Oro responds as the food arrives at the mouth.' },
  { k: 'G', band: 'What we found · 1', name: 'a peak as food reaches the mouth', group: 'gij',
    segs: [{ d: 'ch-g', p: [0, 1], s: 14, e: 'lin' }],
    lines: [[0, 'One cell, every trial'], [0.3, 'Average its trials: one dot'], [0.46, 'One dot per cell, by type'], [0.67, 'Types make the average']],
    ask: 'Do IT and PT cells agree?',
    key: 'Cells fall into response types, and the types make up the average.' },
  { k: 'I', band: 'What we found · 2', name: "S1Oro's PT cells quiet down", group: 'gij',
    segs: [{ d: 'ch-ij', p: [0, 1], s: 12, e: 'lin' }],
    lines: () => [[0, 'S1Oro: IT and PT, averaged'], [0.27, 'Each cell while handling'], [0.5, 'Sorted into response types'], ...typeLines('ch-ij'), [0.9, 'PT falls; IT stays near baseline']],
    ask: 'And what *happens* in motor cortex meanwhile?',
    key: 'S1Oro: PT cells fall below baseline; IT cells stay near it.' },
  { k: 'J', band: 'What we found · 3', name: "FLMo's IT cells light up", group: 'gij',
    segs: [{ d: 'ch-jj', p: [0, 1], s: 12, e: 'lin' }],
    lines: () => [[0, 'FLMo: IT and PT, averaged'], [0.27, 'Each cell while handling'], [0.5, 'Sorted into response types'], ...typeLines('ch-jj'), [0.9, 'IT rises and stays up']],
    ask: 'Does it hold in every mouse?',
    key: 'FLMo: IT cells rise and stay up; PT cells dip.' },   // the poster's sentence (NB·43 12-05 07:35)
  { k: 'H', band: 'What it means', name: 'a candidate copy, and what we test next', group: 'h',
    segs: [{ d: 'ch-h', p: [0, 1], s: 12, e: 'lin' }],
    lines: [[0, 'The example holds across mice'], [0.5, 'The model: a candidate corollary discharge']],
    ask: 'What would prove it?',
    key: 'Across mice, FLMo IT rises while S1Oro PT falls: a candidate corollary discharge.' },
];
ALL.forEach((c, i) => { c.ti = i; });   // each part's place on the poster (tour.json stops), whichever list plays
// ================================================================================================= the 1-minute highlight (short.html)
// Mo 2026-12-04 23:02 (via NB·43): "let's make something that gets the most bang for our buck. Maybe the video and something else and a
// couple of clever ways to include other things ... This should not look AI generated by any means". For a judge who gives a phone 30-45 s
// at the poster: A (why it matters: the window, M1 and S1, the real sections), C (the two areas, named in full where they are first met, so
// Hemanth's rule holds), B (one real trial: both cameras and one FLMo and one S1Oro cell, disclosed as the clearest examples of their area),
// H (across mice, and the model). The tour's own pictures and words, fewer of them, played straight through; the end card leads into the
// full tour and to any part of the poster.
const SHORT = window.TOUR === 'short';
const HI = [
  { ...ALL[0], segs: [{ d: 'ch-question', p: [0.14, 0.14], s: 0.8 }, { d: 'ch-question', p: [0.19, 0.53], s: 3.8, e: 'lin' }, { d: 'ch-question', p: [0.53, 0.975], s: 6.6, e: 'lin' }],
    lines: [[0, 'Every movement makes its own touch'], [0.072, 'M1 may send S1 a copy of the command'], [0.271, 'The expected touch is subtracted'],
      [0.75, 'Two output cell types: IT and PT']] },   // 0.271: the subtraction starts (p 0.39); NB·43 23:12: it is what gives "Touch ↓" its meaning
  { ...ALL[3], segs: [{ d: 'dive', p: [1.0, 0.5], s: 4.5 }], lines: [[0, 'Frontal lateral motor cortex (FLMo) and S1-mouth-touch (S1Oro)']] },
  { ...ALL[2], segs: [{ d: 'trial', p: [0, 1], s: 11.5, e: 'lin' }] },
  // H in the highlight opens with the poster's own sentence for part I: B's one S1Oro cell is an IT cell going down, and without part I
  // "The example holds across mice" would read as S1Oro IT falling across mice; the poster says IT stays near baseline (NB·43 23:12)
  { ...ALL[9], segs: [{ d: 'ch-h', p: [0, 1], s: 8.5, e: 'lin' }],
    lines: [[0, 'S1Oro: PT cells fall below baseline; IT cells stay near it'], [0.5, 'The model: a candidate corollary discharge']] },
];
const STOPS = SHORT ? HI : ALL;
const total = (c) => c.segs.reduce((a, s) => a + s.s, 0);
function at(c, sec) {                                   // part time (s, first speed) -> [deck, p]
  let t = sec;
  for (const s of c.segs) { if (t <= s.s) { const u = ease[s.e || 'io'](clamp(t / s.s, 0, 1)); return [s.d, s.p[0] + (s.p[1] - s.p[0]) * u]; } t -= s.s; }
  const s = c.segs[c.segs.length - 1]; return [s.d, s.p[1]];
}
// the part's clock. Each line's stretch of the animation lasts SLOW times its first length, or the time its words take to read if that is
// longer (about 3.3 words a second, plus 1.4 s to look at the picture; a response-type line, 3.4 s), so no line is ever pushed off by
// the next before it can be read. Part B (its words come with the trial's own events) is slowed by SLOW alone.
const SLOW = SHORT ? 1 : 1.5;
const PACE = SHORT ? 1.15 : 1;   // Mo 12-05 06:33, on the highlight: "Slow each one down by 15%" (words, pictures and flights alike)
const words = (h) => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').split(/\s+/).filter((w) => /\w/.test(w)).length;
const READ = (l) => (l[2] === 'tr' ? 3.4 : 1.4 + 0.3 * words(l[1]));
function plan(c) {
  const T = total(c), L = typeof c.lines === 'function' ? c.lines() : c.lines;
  if (!L || !L.length) return { T, L: null, real: T * SLOW * PACE, k: () => -1, orig: (s) => s / (SLOW * PACE) };
  const D = L.map((l, i) => PACE * Math.max(SLOW * ((i + 1 < L.length ? L[i + 1][0] : 1) - l[0]) * T, READ(l)));
  const C = [0]; for (const d of D) C.push(C[C.length - 1] + d);
  const k = (s) => { let i = 0; while (i + 1 < L.length && s >= C[i + 1]) i++; return i; };
  const orig = (s) => { const i = k(s), u = clamp((s - C[i]) / D[i], 0, 1), f0 = L[i][0], f1 = i + 1 < L.length ? L[i + 1][0] : 1; return (f0 + (f1 - f0) * u) * T; };
  return { T, L, real: C[C.length - 1], k, orig };
}

// ================================================================================================= loading, part by part
const R = { ch: {} };                                   // renderers
const LOAD = {
  charts: async () => { const C = await import('./charts.js?v=28'); for (const ch of await C.build({ only: ['ch-question'] })) R.ch[ch.el.id] = ch; },
  q: async () => { const m = await import('./qclip.js?v=3'); R.ch['ch-q'] = m.makeQ(); },
  trial: async () => {
    const [{ Trial }, trial, camsMeta, BC] = await Promise.all([import('./trial.js?v=8'), getJSON('trial.json'), getJSON('cams.json'), getJSON('b_cells.json?v=2').catch(() => null)]);
    const fieldImg = await loadImage(M + 'field.webp'); TR = trial;
    R.cams = new CamSheets(camsMeta, M); R.trial = new Trial($('#trial'), { trial, fieldImg, cams: R.cams, one: BC });
    await new Promise((res) => { let done = false; const fin = () => { if (!done) { done = true; res(); } }; R.cams.load(() => { R.trial.draw(R.trial.t, true); fin(); }); setTimeout(fin, 4000); });
  },
  dive: async () => {
    const [win, FLD, windowImg] = await Promise.all([getJSON('window.json'), getJSON('fields.json'), loadImage(M + 'window_tissue.webp')]);
    const [mainImg, mainData] = await Promise.all([loadImage(M + FLD.main.img), getJSON(FLD.main.data)]);
    win.field = FLD.main.corners;
    R.painter = new FieldPainter(mainImg, mainData); R.fieldCanvas = document.createElement('canvas'); R.fieldCanvas.width = R.fieldCanvas.height = 512; R.fctx = R.fieldCanvas.getContext('2d');
    R.windowImg = windowImg; R.surf = [];
    try { const mod = await import('./dive.js?v=8'); R.dive = await mod.createDive({ canvas: $('#gl'), fieldCanvas: R.fieldCanvas, win, windowImg }); }
    catch (e) { console.warn('3D view unavailable, flat view', e); R.dive = null; document.body.classList.add('no3d'); }
    if (R.dive) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 512;
      R.surf.push({ painter: R.painter, cv, ctx: cv.getContext('2d'), size: 512, idx: R.dive.addField(FLD.main.corners, cv, 8) });
      await Promise.all(FLD.extras.map(async (e, k) => { try {
        const [im, dd] = await Promise.all([loadImage(M + e.img), getJSON(e.data)]); const c2 = document.createElement('canvas'); c2.width = c2.height = 256;
        R.surf.push({ painter: new FieldPainter(im, dd), cv: c2, ctx: c2.getContext('2d'), size: 256, idx: R.dive.addField(e.corners, c2, k) });
      } catch (err) { console.warn('field', e.tag, err); } }));
    }
  },
  // F with the mouse's behaviour over each trial (Mo 12-05 07:24); the poster's own F if the new file is not there
  f1: async () => { let m; try { m = await import('./f1clip.v2.js?v=3'); } catch (e) { m = await import('./f1clip.js?v=1'); } R.ch['ch-f1'] = await m.makeF1(M); },
  // G with a looping movie of one real neuron (Mo 12-05 07:24); the earlier file if the new one is not there
  gij: async () => { let m; try { m = await import('./gijclip.v12.js?v=5'); } catch (e) { m = await import('./gijclip.js?v=11'); } R.ch['ch-g'] = await m.makeG(M); R.ch['ch-ij'] = await m.makeIJ('I', M); R.ch['ch-jj'] = await m.makeIJ('J', M); },
  h: async () => { const m = await import('./hclip.js?v=6'); R.ch['ch-h'] = await m.makeH(M, SHORT ? { title: 'Across mice' } : {}); },   // NB·43 12-05 07:00
};
const P = {};
const need = (g) => P[g] || (P[g] = LOAD[g]().then(() => { warmSoon(g); }));
let PJ = null, posterImg = null, posterP = null;
const pjP = getJSON('tour.json').then((j) => { PJ = j; return j; }).catch((e) => { console.warn('tour.json', e); return null; });
// the poster render (474 KB) is fetched only after part A's files, so it never slows the first part on a weak connection
const loadPoster = () => posterP || (posterP = pjP.then((j) => j && loadImage(M + j.img)).then((im) => { if (!im) return null; posterImg = im; for (const el of $$('img.poster')) el.src = im.src; return im; }).catch((e) => { console.warn('poster', e); return null; }));
// everything in tour order, in the background: part A first, then the poster render, then the rest
(async () => {
  try { await need('charts'); } catch (e) { console.warn(e); }
  welcomeReady();
  await loadPoster();
  for (const g of SHORT ? ['dive', 'trial', 'h'] : ['q', 'trial', 'dive', 'f1', 'gij', 'h']) { try { await need(g); } catch (e) { console.warn(g, e); } }
})();

// ================================================================================================= drawing one deck
let frameNo = 0;
function flatView(p) {
  const flat = $('#flat'), r = flat.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  if (flat.width !== Math.round(r.width * dpr)) { flat.width = Math.round(r.width * dpr); flat.height = Math.round(r.height * dpr); }
  const W = flat.width, H = flat.height, c = flat.getContext('2d'), k = clamp((p - 0.15) / 0.3, 0, 1), S = Math.min(W, H) * 0.86;
  c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H); c.globalAlpha = 1 - k; c.drawImage(R.fieldCanvas, (W - S) / 2, (H - S) / 2, S, S); c.globalAlpha = k; c.drawImage(R.windowImg, (W - S) / 2, (H - S) / 2, S, S); c.globalAlpha = 1;
}
function render(id, p, now) {
  if (id === 'dive') {
    if (!R.painter) return false;
    const tl = ((now / 1000) % 8) - 2.5; frameNo++;
    if (p < 0.34) R.painter.paint(R.fctx, tl, { size: 512, feather: true });
    if (R.dive && p > 0.1 && p < 0.9) for (const f of R.surf) { if (f.size < 512 && frameNo % 2) continue; f.painter.paint(f.ctx, tl, { size: f.size, base: 0, blend: 'source-over', feather: 'round', gain: 1 / 30, floor: 0.5 }); R.dive.touch(f.idx); }
    if (R.dive) R.dive.render(p, now); else flatView(p);
    return true;
  }
  if (id === 'trial') { if (R.trial) R.trial.update(p); return false; }
  if (R.ch[id]) R.ch[id].update(p);
  return false;
}
let shown = null;
function show(id) {
  shown = id;
  for (const d of $$('#decks > .deck')) { const on = d.id === id; if (d.classList.contains('on') !== on) d.classList.toggle('on', on); }
}
// first draws cost the most (the 3D view: shaders and textures, about 1 s on a laptop; camera sheets: decoding). Do them while nothing
// moves on screen (welcome, the question screens, the map), never during a part.
const toWarm = [];
function warmSoon(g) { for (const c of STOPS) if (c.group === g) for (const f of [0, 0.5, 1]) toWarm.push([c, f]); idle(); }
function idle() {
  const go_ = () => {
    if (!toWarm.length) return;
    if (!(['welcome', 'ask', 'end'].includes(state) || flyWait) || touching) { setTimeout(idle, 400); return; }
    const [c, f] = toWarm.shift(), [id, p] = at(c, total(c) * f);
    if (id !== shown) { try { render(id, p, performance.now()); } catch (_) { /* skip */ } }
    setTimeout(idle, 60);
  };
  (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(go_, { timeout: 500 });
}

// ================================================================================================= the screens
const body = document.body, hud = $('#hud'), segs = $('#hud .tsegs'), hBand = $('#hud .band'), hCnt = $('#hud .cnt'), hLeft = $('#hud .left');
const cap = $('#cap'), capT = $('#cap .nt'), capL = $('#cap .log'), meas = $('#narrm'), hint = $('#hint');
const askEl = $('#ask2'), askQ = $('#ask2 .q'), askBand = $('#ask2 .nx .band'), askName = $('#ask2 .nx .nm');
const flight = $('#flight'), fv = $('#flight .fv'), fhl = $('#flight .hl'), fcap = $('#flight .fcap');
const mapEl = $('#map'), mStage = $('#map .mstage'), mRegs = $('#map .regs'), mList = $('#map .plist');
const endEl = $('#end'), welcome = $('#welcome');
const bwords = $('#bwords');   // B's built-up words, beside the field
// the bar under every part (v34, Mo 12-05 07:14: "make it so they can pause and scrub back and change the speed themselves"): while a
// part plays, play / pause, a bar to drag through the part, the time left and the speed; in the highlight, when the part ends, Back,
// Watch again and Next (Mo 06:33: "let them dwell on each page as long as they want before proceeding... it can't auto proceed")
const nbar = $('#nbar'), nbNext = $('#nbar .nb-next'), nbL = $('#nbar .nb-l'), nbBack = $('#nbar .nb-back'), nbAgain = $('#nbar .nb-again');
const ppBtn = $('#nbar .nb-pp'), scrub = $('#nbar .nb-scrub'), scTrack = $('#nbar .nb-trk'), scFill = $('#nbar .nb-fl'), scKnob = $('#nbar .nb-kn');
const nbT = $('#nbar .nb-t'), spBtn = $('#nbar .nb-sp'), spMenu = $('#nbar .nb-speeds'), pfb = $('#pfb'), tapEl = $('#flight .fcap .tap');
const NBH = nbar && scrub ? 58 : 0;   // the bar's height above the phone's bottom inset: the picture and the words sit above it
if (SHORT) document.body.classList.add('short');
segs.innerHTML = STOPS.map(() => '<i><b></b></i>').join(''); const segB = $$('#hud .tsegs b');
let state = 'welcome', cur = -1, raf = 0, busy = false, touching = false, lastCap = '', flyWait = false;
const setState = (s) => { state = s; body.dataset.state = s; };
setState('welcome');

function setHud(i) {
  const c = STOPS[i]; hBand.textContent = c.band; hCnt.textContent = `${i + 1} / ${STOPS.length}`;
  segB.forEach((b, j) => b.style.transform = `scaleX(${j < i ? 1 : 0})`);
  body.dataset.clip = c.k; cap.classList.remove('big');
}
// part B's built-up words (beside the field), or a single message line in the band
function setCap(html, band = false) { if (html === lastCap) return; lastCap = html;
  const c = STOPS[cur]; if (!band && c && c.big && bwords) { bwords.innerHTML = html; return; }
  capL.innerHTML = `<p class="ln now">${html}</p>`; nShown = 0; }

// ---------------------------------------------------------------- the narration: every line of the part stays on screen
let PL = null, nShown = 0, deckB = -1, deckTp = -1, fakeResize = false;
const lineHTML = (l, now) => `<p class="ln${l[2] === 'tr' ? ' tr' : ''}${now ? ' now' : ''}">${l[2] === 'tr' ? l[1] : paint(l[1])}</p>`;
function showLines(k) {                  // lines 0..k on screen; the newest bright, the earlier ones dimmed
  if (!PL || !PL.L || k + 1 <= nShown) return;
  const old = $$('.ln', capL), before = old.map((el) => el.getBoundingClientRect().top);
  capL.insertAdjacentHTML('beforeend', PL.L.slice(nShown, k + 1).map((l) => lineHTML(l, false)).join(''));
  const all = $$('.ln', capL); all.forEach((el, i) => el.classList.toggle('now', i === all.length - 1));
  // the lines already there move up to make room (they glide, never jump), and the new one rises in
  old.forEach((el, i) => { const dy = before[i] - el.getBoundingClientRect().top; if (Math.abs(dy) > 0.5) enter(el, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: RM ? 1 : 480, easing: EASE }); });
  all.slice(old.length).forEach((el) => enter(el, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 480, delay: RM ? 0 : 80, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
  nShown = k + 1;
}
// the viewer moved the part back: the lines that have not come yet at that point go away again
function syncLines(k) {
  if (!PL || !PL.L) return;
  if (k + 1 < nShown) { capL.innerHTML = PL.L.slice(0, k + 1).map((l, i) => lineHTML(l, i === k)).join(''); nShown = k + 1; return; }
  showLines(k);
}
// the highlight: when a part ends, its key point comes in under its words, right above Next (Mo 12-05 07:14: "At each end, the slide
// for next should have a summary next to it of what the thing they just watched gives them, the key thing they gain from it")
const keyHTML = (c) => `<p class="ln key"><span class="kl">Key point</span>${paint(c.key)}</p>`;
const bShort = () => SHORT && innerWidth < 900 && innerHeight <= 760;
function showKey() {
  const c = STOPS[cur]; if (!SHORT || !c || !c.key || (PL && PL.failed) || $('.ln.key', capL)) return;
  cap.hidden = false;
  const old = $$('.ln', capL), before = old.map((el) => el.getBoundingClientRect().top);
  old.forEach((el) => el.classList.remove('now'));
  capL.insertAdjacentHTML('beforeend', keyHTML(c));
  old.forEach((el, i) => { const dy = before[i] - el.getBoundingClientRect().top; if (Math.abs(dy) > 0.5) enter(el, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: RM ? 1 : 480, easing: EASE }); });
  enter(capL.lastElementChild, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 480, delay: RM ? 0 : 80, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' });
}
// the band holds all of this part's lines; the picture above gives up only the extra room they need beyond one line (the room every
// picture was laid out to leave), so nothing in the picture sits under the words
function setBand() {
  let h = 0, b = 0;
  const c = STOPS[cur], key = SHORT && c && c.key ? keyHTML(c) : '';   // the highlight keeps room for the key point from the start
  if ((PL && PL.L) || key) {
    meas.innerHTML = '<div class="log">' + (PL && PL.L ? PL.L.map((l, i) => lineHTML(l, i === PL.L.length - 1)).join('') : '') + key + '</div>'; h = meas.offsetHeight;
    meas.innerHTML = '<div class="log"><p class="ln now">One line</p></div>'; b = Math.max(0, h - meas.offsetHeight); meas.innerHTML = '';
    // B's picture leaves no room for a line under it: the band's whole height is room it gives up. On a short phone the highlight's
    // B keeps its full height while it plays, and gives its cameras' place to the key point when it ends (finish)
    if (c && c.big) b = bShort() && state !== 'ask' ? 0 : h;
  }
  cap.style.height = h ? h + 'px' : '';
  // the pictures place their tops at about 13 % of their height (room for the top bar); a shorter picture is also lowered by that share
  // of the room given up, so its titles stay clear of the bar on short phones (Safari with its bars: about 375 x 660)
  b += NBH; const tp = Math.round(0.14 * b);   // the highlight's Next bar sits under the words; the picture is lowered by the same share of it
  if (b !== deckB || tp !== deckTp) { deckB = b; deckTp = tp; const st = document.documentElement.style; st.setProperty('--deckB', b + 'px'); st.setProperty('--deckT', tp + 'px');
    fakeResize = true; try { dispatchEvent(new Event('resize')); } finally { fakeResize = false; } }
}

// ---------------------------------------------------------------- the part's clock: the viewer's speed, pause and scrub
// (Mo 12-05 07:14: "make it so they can pause and scrub back and change the speed themselves 0.25x, 0.5x, 0.75x, 1x, 2x")
let RATE = 1;                                // the viewer's speed, kept from part to part
const holds = new Set();                      // what holds the clock still: 'user', 'map', 'hidden', 'land', 'scrub', 'test'
let clkPos = 0, clkAt = 0, playedAt = 0;      // seconds into the part at time clkAt (ms); when the part began
const clkRun = () => holds.size === 0;
const posAt = (now) => clkPos + (clkRun() ? Math.max(0, now - clkAt) / 1000 * RATE : 0);
function rebase() { const now = performance.now(); clkPos = posAt(now); clkAt = now; }
function hold(why) { if (holds.has(why)) return; rebase(); holds.add(why); syncPlay(); }
function release(why) { if (!holds.has(why)) return; rebase(); holds.delete(why); syncPlay(); if (state === 'play' && clkRun()) kick(); }
function seekTo(sec) { clkPos = clamp(sec, 0, PL ? PL.real : 0); clkAt = performance.now(); }
function setRate(r) { rebase(); RATE = r; if (spBtn) spBtn.textContent = r + '×'; for (const b of $$('#nbar .nb-speeds button')) b.classList.toggle('on', +b.dataset.r === r); if (state === 'play') drawAt(performance.now()); }
function syncPlay() { if (!nbar) return; const p = holds.has('user'); nbar.classList.toggle('paused', p); if (ppBtn) ppBtn.setAttribute('aria-label', p ? 'Play' : 'Pause'); }
function drawAt(now) {             // the part at the clock's position: picture, words, bars (it never ends the part itself)
  const c = STOPS[cur], P = PL, sec = Math.min(P.real, posAt(now)), f = P.real ? sec / P.real : 1, o = P.orig(sec);
  const [id, p] = at(c, o); if (shown !== id) show(id);
  render(id, p, now);
  if (P.L) syncLines(P.k(sec)); else if (c.cap) setCap(c.cap(o / P.T, R.trial ? R.trial.t : 0));
  segB[cur].style.transform = `scaleX(${f.toFixed(4)})`;
  const left = Math.ceil((P.real - sec) / RATE - 1e-6), ls = left > 0 ? `${left} s` : ''; hLeft.textContent = ls;
  if (NBH) { scFill.style.transform = `scaleX(${f.toFixed(4)})`; scKnob.style.left = `${(f * 100).toFixed(2)}%`; if (nbT.textContent !== ls) nbT.textContent = ls; }
  return sec;
}
// ---------------------------------------------------------------- the frame loop: only while a part plays
function frame(now) {
  raf = 0; if (state !== 'play') return;
  const sec = drawAt(now);
  if (sec >= PL.real && !holds.has('scrub')) { finish(); return; }
  if (!document.hidden && clkRun()) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
// a phone on its side: the 'turn your phone upright' card covers the guide (CSS), and the part waits under it
const LAND = matchMedia('(orientation: landscape) and (max-height: 500px)');
function onLand() { if (LAND.matches) hold('land'); else release('land'); }
if (LAND.addEventListener) LAND.addEventListener('change', onLand); else if (LAND.addListener) LAND.addListener(onLand);
function finish() {
  setState('ask'); segB[cur].style.transform = 'scaleX(1)'; hLeft.textContent = '';
  hud.classList.add('done'); setTimeout(() => hud.classList.remove('done'), 900);
  if (spMenu) spMenu.hidden = true;
  if (SHORT) { if (STOPS[cur].big) body.classList.add('bkey'); showKey(); if (STOPS[cur].big) setBand(); nbReady(); return; }   // the highlight: the picture, its words and its key point stay; the viewer goes on when ready
  setTimeout(() => { if (state === 'ask') openAsk(); }, 280);
}

// ---------------------------------------------------------------- the question at the end of each part
function openAsk() {
  const nx = STOPS[cur + 1], c = STOPS[cur];
  // the key point of the part just watched, above the question (Mo 12-05 07:14)
  { const k = $('#ask2 .key'); if (k) { k.hidden = !c.key || !!(PL && PL.failed); $('#ask2 .key .kt').innerHTML = c.key ? paint(c.key) : ''; } }
  // B's words (beside the field while it played) come down into the band as one line, like every other part's words
  if (c.big && bwords) { capL.innerHTML = `<p class="ln now">${bwords.innerHTML}</p>`; cap.style.height = ''; cap.hidden = false; }
  // the part's words stay readable at the bottom, above the frost; the question sits in the frosted space above them
  body.style.setProperty('--nbH', (cap.hidden ? 0 : cap.offsetHeight) + 'px');
  askQ.innerHTML = paint(c.ask).split(/(<span[^>]*>.*?<\/span>)| /).filter(Boolean).map((w) => `<span class="w">${w}</span>`).join(' ');
  if (nx) { askBand.textContent = nx.band; askName.innerHTML = paint(nx.name); } else { askBand.textContent = 'To finish'; askName.textContent = 'what we test next'; }
  $('#ask2 .back').hidden = cur === 0;
  askEl.hidden = false; askEl.classList.remove('out'); sliderReset(slNext);
  enter(askEl, [{ opacity: 0 }, { opacity: 1 }], { duration: RM ? 1 : 420, easing: 'ease-out' });
  $$('#ask2 .q .w').forEach((w, k) => enter(w, [{ opacity: 0, transform: 'translateY(.4em)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 520, delay: RM ? 0 : 160 + k * 70, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
  idle();
}
function closeAsk() { if (askEl.hidden) return; askEl.hidden = true; }

// ---------------------------------------------------------------- the bar under every part: play / pause, drag, speed; the highlight's Next
function nbReady() {   // the highlight, at a part's end: Back (not on the first), Watch again, Next (the take-home after the last)
  if (!SHORT || !nbar) return;
  nbL.textContent = cur + 1 < STOPS.length ? 'Next' : 'The take-home';
  nbBack.style.visibility = cur > 0 ? '' : 'hidden';
  enter(nbNext, [{ transform: 'scale(.96)' }, { transform: 'scale(1.03)' }, { transform: 'none' }], { duration: RM ? 1 : 420, easing: 'ease-out' });
}
function nbGo(d) {   // +1 next, 0 again, -1 back: only once the part has ended, and once per tap
  if (state !== 'ask' || busy) return;
  if (d > 0) { if (cur + 1 < STOPS.length) go(cur + 1); else openEnd(); }
  else if (d === 0) go(cur, { flight: false });
  else if (cur > 0) go(cur - 1);
}
function flash(kind) {   // a big play or pause sign for a moment, in the middle, after a tap on the picture
  if (!pfb) return; pfb.classList.toggle('play', kind === 'play'); pfb.getAnimations().forEach((a) => a.cancel());
  enter(pfb, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 1, transform: 'scale(1)', offset: 0.6 }, { opacity: 0, transform: 'scale(1.1)' }], { duration: RM ? 1 : 760, easing: 'ease-out' });
}
function togglePause(fb = false) {
  if (state !== 'play') return;
  if (holds.has('user')) release('user'); else { hold('user'); drawAt(performance.now()); }
  if (fb) flash(holds.has('user') ? 'pause' : 'play');
}
if (SHORT && nbar) {
  nbNext.addEventListener('click', () => nbGo(1)); nbAgain.addEventListener('click', () => nbGo(0)); nbBack.addEventListener('click', () => nbGo(-1));
  // a swipe to the right anywhere does the same as Next, as on the full tour's question screen
  let sx = 0, sy = 0, on = false;
  addEventListener('pointerdown', (e) => { on = state === 'ask' && !e.target.closest('button, a'); sx = e.clientX; sy = e.clientY; });
  addEventListener('pointerup', (e) => { if (!on) return; on = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (dx > 70 && Math.abs(dy) < dx * 0.7) nbGo(1); });
}
if (NBH) {
  ppBtn.addEventListener('click', () => togglePause(false));
  spBtn.addEventListener('click', () => { spMenu.hidden = !spMenu.hidden; });
  for (const b of $$('#nbar .nb-speeds button')) b.addEventListener('click', () => { setRate(+b.dataset.r); spMenu.hidden = true; });
  // press anywhere on the bar and drag to move through the part; it waits while the finger is down, then goes on from there
  let drag = false;
  const seekX = (x) => { const r = scTrack.getBoundingClientRect(); seekTo(clamp((x - r.left) / Math.max(1, r.width), 0, 1) * PL.real); drawAt(performance.now()); };
  scrub.addEventListener('pointerdown', (e) => { if (state !== 'play' || !PL) return; e.preventDefault(); drag = true; try { scrub.setPointerCapture(e.pointerId); } catch (_) { /* */ } hold('scrub'); seekX(e.clientX); });
  scrub.addEventListener('pointermove', (e) => { if (drag && state === 'play') seekX(e.clientX); });
  const up = () => { if (!drag) return; drag = false; release('scrub'); if (state === 'play' && !clkRun()) drawAt(performance.now()); };
  scrub.addEventListener('pointerup', up); scrub.addEventListener('pointercancel', up);
}

// ---------------------------------------------------------------- the slide-right control (also the start)
function slider(el, onGo) {
  const knob = el.querySelector('.knob'), fill = el.querySelector('.fill'), lbl = el.querySelector('.lbl');
  const o = { el, x: 0, live: true, max: () => el.clientWidth - knob.offsetWidth - 8 };
  const setX = (x) => { o.x = x; knob.style.transform = `translateX(${x}px)`; fill.style.width = `${x + knob.offsetWidth / 2 + 4}px`; lbl.style.opacity = String(1 - clamp(x / (o.max() * 0.6), 0, 1)); };
  const commit = async () => {
    if (!o.live) return; o.live = false;
    const from = o.x, to = o.max(), t0_ = performance.now(), dur = 160;
    await Promise.race([new Promise((r) => { const st = (now) => { const k = clamp((now - t0_) / dur, 0, 1); setX(from + (to - from) * k); k < 1 ? requestAnimationFrame(st) : r(); }; requestAnimationFrame(st); }), wait(dur + 60)]);
    setX(to);
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) { /* no haptics */ }
    onGo();
  };
  let st = null;
  el.addEventListener('pointerdown', (e) => { if (!o.live) return; st = { x0: e.clientX, x: o.x, t: performance.now(), moved: false }; try { el.setPointerCapture(e.pointerId); } catch (_) { /* */ } el.classList.add('drag'); });
  el.addEventListener('pointermove', (e) => { if (!st) return; const dx = e.clientX - st.x0; if (Math.abs(dx) > 6) st.moved = true; setX(clamp(st.x + dx, 0, o.max())); });
  const up = (e) => {
    if (!st) return; const dx = e.clientX - st.x0, dt = performance.now() - st.t, moved = st.moved; st = null; el.classList.remove('drag');
    if (!moved || o.x > o.max() * 0.55 || (dx > 30 && dx / dt > 0.5)) commit();
    else { const from = o.x, t1 = performance.now(); const back = (now) => { const k = clamp((now - t1) / 220, 0, 1); setX(from * (1 - k) * (1 - k)); if (k < 1) requestAnimationFrame(back); }; requestAnimationFrame(back); }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  o.commit = commit; o.reset = () => { o.live = true; setX(0); }; return o;
}
const sliderReset = (s) => s.reset();
const slNext = slider($('#ask2 .slider'), () => go(cur + 1));
const slStart = $('#welcome .slider') ? slider($('#welcome .slider'), () => start()) : { commit: () => start(), reset() {} };
// a swipe to the right anywhere on the question screen does the same as the slider
{
  let sx = 0, sy = 0, on = false;
  askEl.addEventListener('pointerdown', (e) => { if (e.target.closest('.slider, button')) return; on = true; sx = e.clientX; sy = e.clientY; });
  askEl.addEventListener('pointerup', (e) => { if (!on) return; on = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (dx > 70 && Math.abs(dy) < dx * 0.7) slNext.commit(); });
}
$('#ask2 .back').addEventListener('click', () => go(cur - 1));
$('#ask2 .again').addEventListener('click', () => go(cur, { flight: false }));

// ---------------------------------------------------------------- welcome
let wReady = false;
// the highlight starts on its Start button, never by itself (Mo 12-05 06:33: "it should give them a 'start' option ... it starts too quick")
function welcomeReady() { wReady = true; welcome.classList.add('ready'); }
let starting = false;
async function start() {
  if (starting || state !== 'welcome') return; starting = true;
  try {
    // the first part's files and the poster render (the zoom that waits for a tap needs it): "Getting the first part ready..." until both
    // are in (live 07:34: a Start tapped before the render arrived skipped the waiting zoom and began part A at once)
    if (!wReady || !posterImg) { welcome.classList.add('waiting'); await need('charts').catch(() => {}); await Promise.race([loadPoster(), wait(8000)]); welcome.classList.remove('waiting'); }
    await go(0, { from: 'whole' });
  } finally { starting = false; }
}
{ const b = $('#welcome .startbtn'); if (b) b.addEventListener('click', () => slStart.commit()); }

// ---------------------------------------------------------------- the zoom on the printed poster between parts
const stopRect = (i) => { const r = PJ.stops[STOPS[i].ti].rect; return { x: r[0], y: r[1], w: r[2], h: r[3] }; };
const whole = () => ({ x: 0, y: 0, w: PJ.w, h: PJ.h });
const union = (a, b) => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
function view(r, fill, top = 0, bot = 0) {   // transform that fits rect r in the viewport (minus top / bottom bands)
  const vw = innerWidth, vh = innerHeight - top - bot, s = Math.min(vw / r.w, vh / r.h) * fill;
  return `translate(${(vw / 2 - s * (r.x + r.w / 2)).toFixed(1)}px,${(top + vh / 2 - s * (r.y + r.h / 2)).toFixed(1)}px) scale(${s.toFixed(5)})`;
}
// every animated step also ends on a timer and snaps to its last frame: the tour never waits on an animation event that a phone can
// delay (a background tab, power saving)
const anim = (el, kf, o) => { const a = el.animate(kf, { fill: 'forwards', ...o }); const T = (o.duration || 0) + (o.delay || 0) + 120;
  return Promise.race([a.finished, wait(T)]).then(() => { try { a.finish(); } catch (_) { /* gone */ } }).catch(() => {}); };
async function fly(from, to, c, ready) {
  fv.style.width = PJ.w + 'px'; fv.style.height = PJ.h + 'px';
  fhl.style.left = to.x + 'px'; fhl.style.top = to.y + 'px'; fhl.style.width = to.w + 'px'; fhl.style.height = to.h + 'px';
  $('#flight .fcap .band').textContent = c.band; $('#flight .fcap .nm').innerHTML = paint(c.name);
  const capH = Math.min(200, innerHeight * 0.3), top = 70, T = SHORT ? 0.6 * PACE : 1;
  for (const el of [fv, fhl, fcap]) el.getAnimations().forEach((a) => a.cancel());   // no last frame carried over from the previous flight
  // the whole poster with the next box glowing red, and nothing moves until the viewer taps (Mo 12-05 07:14: "stop zooming it like
  // that right away. Make it so it is waiting for them to tap with a glowing red hue around the box they're gonna zoom into")
  const sW = Math.min(innerWidth / PJ.w, (innerHeight - top - capH) / PJ.h) * 0.94;   // the whole poster's scale on screen
  flight.style.setProperty('--hlw', (4 / sW).toFixed(1) + 'px'); flight.style.setProperty('--hlg', (24 / sW).toFixed(1) + 'px');
  const vW = view(whole(), 0.94, top, capH), v0 = from ? view(from, 1.0) : vW, v2 = view(to, 1.0);
  fv.style.transform = v0; fhl.style.opacity = '0'; fcap.style.opacity = '0'; if (tapEl) tapEl.textContent = '';
  flight.classList.remove('wait'); flight.hidden = false;
  await anim(flight, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 * T });
  if (from) await anim(fv, [{ transform: v0 }, { transform: vW }], { duration: RM ? 1 : 700 * T, easing: EASE });
  fv.style.transform = vW;
  if (tapEl) tapEl.textContent = 'Tap anywhere to start';
  flight.classList.add('wait');
  anim(fhl, [{ opacity: 0 }, { opacity: 1 }], { duration: RM ? 1 : 320 });
  anim(fcap, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 320 });
  await tapToGo();
  flight.classList.remove('wait');
  let got = false; ready.then(() => { got = true; }, () => { got = true; });
  await wait(0); if (!got && tapEl) tapEl.textContent = 'Loading…';
  await Promise.race([ready.catch(() => {}), wait(9000)]);
  anim(fcap, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 });
  anim(fhl, [{ opacity: 1 }, { opacity: 0 }], { duration: RM ? 1 : 620 * T, easing: 'ease-in' });
  await anim(fv, [{ transform: vW }, { transform: v2 }], { duration: RM ? 1 : 760 * T, easing: EASE });
}
function tapToGo() {   // a tap anywhere (or Enter, Space, the right arrow) goes on; a tap left over from the button before does not
  return new Promise((res) => {
    const t0w = performance.now(); flyWait = true;
    const done = () => { flyWait = false; flight.removeEventListener('pointerup', up); removeEventListener('keydown', key, true); res(); };
    const up = () => { if (performance.now() - t0w > 300) done(); };
    const key = (e) => { if (['Enter', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); done(); } };
    flight.addEventListener('pointerup', up); addEventListener('keydown', key, true);
  });
}
async function flyOut() { await anim(flight, [{ opacity: 1 }, { opacity: 0 }], { duration: RM ? 1 : (SHORT ? 180 * PACE : 300) }); flight.hidden = true; flight.getAnimations().forEach((a) => a.cancel()); }

// ---------------------------------------------------------------- go to part i
async function go(i, { flight: doFly = true, from = null } = {}) {
  if (busy) return; if (i < 0) return; if (i >= STOPS.length) { openEnd(); return; }
  busy = true; const prev = cur; const c = STOPS[i];
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  setState('flight'); closeAsk(); endEl.hidden = true; welcome.hidden = true; hud.hidden = false; cap.hidden = true; body.classList.remove('bkey');
  setHud(i); segB[i].style.transform = 'scaleX(0)'; hLeft.textContent = '';
  const ready = need(c.group);
  const fromRect = from === 'whole' || prev < 0 ? null : stopRect(prev);
  if (doFly && PJ && !posterImg) await Promise.race([loadPoster(), wait(6000)]);   // the zoom waits for the poster render, rather than being skipped
  if (doFly && posterImg && PJ) await fly(from === 'map' ? null : fromRect, stopRect(i), c, ready);
  let ok = true;
  try { await ready; } catch (e) { ok = false; }
  cur = i;
  PL = plan(c); lastCap = ''; capL.innerHTML = ''; capT.innerHTML = ''; nShown = 0; cap.hidden = !!c.big; if (bwords) bwords.innerHTML = '';
  if (spMenu) spMenu.hidden = true;
  setBand();   // the room for this part's words, before its first frame is drawn
  if (!ok) { PL = { T: 1, L: null, real: 0, k: () => -1, orig: () => 0, failed: true }; cap.hidden = false; setCap(SHORT ? 'This part could not load. Tap Next to go on.' : 'This part could not load. Slide on to the next one.', true); if (!flight.hidden) await flyOut(); busy = false; setState('play'); finish(); return; }
  const [id, p] = at(c, 0); show(id); render(id, p, performance.now());
  if (PL.L) showLines(0); else setCap(c.cap(0, -99));
  if (!flight.hidden) await flyOut();
  else if (!doFly) { const d = document.getElementById(id); d && enter(d, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); }
  holds.clear(); seekTo(0); if (LAND.matches) holds.add('land'); if (document.hidden) holds.add('hidden'); syncPlay();
  playedAt = performance.now(); setState('play'); busy = false; if (NBH) drawAt(playedAt); kick();
  history.replaceState(null, '', '#' + c.k);
}

// ---------------------------------------------------------------- input is ignored while a part plays; say so, kindly
let hintT = 0;
function showHint() {
  const now = performance.now(); hud.classList.remove('pulse'); void hud.offsetWidth; hud.classList.add('pulse');
  if (now - hintT < 2500) return; hintT = now; hint.hidden = false;
  enter(hint, [{ opacity: 0, transform: 'translate(-50%,8px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 220, fill: 'forwards' });
  clearTimeout(showHint.t); showHint.t = setTimeout(() => anim(hint, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).then(() => { hint.hidden = true; hint.getAnimations().forEach((a) => a.cancel()); }), 2200);
}
// v34: a tap on the picture while a part plays pauses it (or plays it again), as on a video; the zoom between parts waits for its tap
let tapPic = null;
addEventListener('pointerdown', (e) => {
  touching = true;
  if (spMenu && !spMenu.hidden && !e.target.closest('.nb-sp, .nb-speeds')) spMenu.hidden = true;
  if (state === 'flight' && !flyWait && !e.target.closest('#pbtn, #hbtn')) { e.preventDefault(); return; }
  if (state === 'play' && !e.target.closest('#pbtn, #hbtn, #nbar, .turn, #toast')) { e.preventDefault(); tapPic = { x: e.clientX, y: e.clientY }; }
}, { passive: false, capture: true });
addEventListener('pointerup', (e) => {
  touching = false;
  if (!tapPic) return; const moved = Math.hypot(e.clientX - tapPic.x, e.clientY - tapPic.y) > 12; tapPic = null;
  if (!moved && state === 'play' && performance.now() - playedAt > 600) togglePause(true);
}, { capture: true });
addEventListener('pointercancel', () => { touching = false; tapPic = null; }, { capture: true });

// ---------------------------------------------------------------- the whole poster: revisit any part
let mapFrom = null;
function mapLayout() {
  const pad = 14, topH = $('#map .mtop').offsetHeight + 10, listH = innerWidth >= 900 ? 0 : $('#map .plist').offsetHeight + 16;
  const aw = innerWidth >= 900 ? innerWidth * 0.66 : innerWidth - 2 * pad, ah = innerHeight - topH - listH - 20;
  const k = Math.min(aw / PJ.w, ah / PJ.h), w = PJ.w * k, h = PJ.h * k;
  const left = innerWidth >= 900 ? pad + (innerWidth * 0.66 - w) / 2 + 10 : (innerWidth - w) / 2;
  const top = topH + Math.max(0, (ah - h) / 2);   // centred in the space between the title and the list
  mStage.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px`;
  return { left, top, k };
}
function buildMap() {
  if (mRegs.childElementCount) return;
  const here = new Set(STOPS.map((c) => c.ti)), other = (i) => SHORT && !here.has(i);   // the parts this version plays
  mRegs.innerHTML = PJ.stops.map((s, i) => `<button type="button" class="reg${other(i) ? ' other' : ''}" data-i="${i}" style="left:${s.rect[0] / PJ.w * 100}%;top:${s.rect[1] / PJ.h * 100}%;width:${s.rect[2] / PJ.w * 100}%;height:${s.rect[3] / PJ.h * 100}%" aria-label="${ALL[i].band}: ${ALL[i].name.replace(/"/g, '')}${other(i) ? ' (full story)' : ''}"></button>`).join('');
  const btn = (i) => `<button type="button" data-i="${i}"${other(i) ? ' class="other"' : ''}><span class="band">${ALL[i].band}</span><span class="nm">${paint(ALL[i].name)}</span>${other(i) ? '<span class="fs">Full story &#8599;</span>' : ''}</button>`;
  // the highlight (Mo 12-05 07:57: "the map should only allow them to click on the ones in the short version"): its own 4 parts first,
  // in its order; the rest marked as the full story's, and a tap on one asks before switching (mapPick)
  mList.innerHTML = (SHORT ? '<p class="grp">In this 1-minute version</p>' + STOPS.map((c) => btn(c.ti)).join('') + '<p class="grp">Only in the full story · 4 min</p>' + ALL.map((c, i) => (here.has(i) ? '' : btn(i))).join('') : ALL.map((c, i) => btn(i)).join(''))
    // the other version, from anywhere (Mo 12-05 06:36: "what if they accidentally click the 4 min option and then want to watch the
    // shorter one instead?")
    + (SHORT ? '<a class="alt" href="tour.html">Or the full story, from the start · 4 min</a>' : '<a class="alt" href="short.html">Or the 1-minute version</a>');
  for (const b of $$('#map [data-i]')) b.addEventListener('click', () => mapPick(+b.dataset.i));
}
const fullHref = (k) => `tour.html?from=short${cur >= 0 && STOPS[cur] ? '&ret=' + STOPS[cur].k : ''}#${k}`;
function mapPick(ti) {
  if (!SHORT) { pickMap(ti); return; }
  const i = STOPS.findIndex((c) => c.ti === ti);
  if (i >= 0) { pickMap(i); return; }   // one of the highlight's own parts: it plays here
  const c = ALL[ti], cf = $('#map .mconf');   // a part only the full story has: say so, and let them choose
  if (!cf) { location.assign(fullHref(c.k)); return; }
  $('#map .mconf .mct').innerHTML = `<b>${paint(c.name)}</b> is in the full story (4 min), not in this 1-minute version.`;
  cf.dataset.k = c.k; cf.hidden = false;
  enter(cf, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 260, easing: 'ease-out' });
}
{ const cf = $('#map .mconf'); if (cf) {
  $('#map .mconf .go').addEventListener('click', () => location.assign(fullHref(cf.dataset.k)));
  $('#map .mconf .stay').addEventListener('click', () => { cf.hidden = true; });
} }
async function openMap() {
  if (busy || state === 'map' || !PJ) return;
  if (!posterImg) await loadPoster(); if (!posterImg) return;
  buildMap(); mapFrom = state;
  if (state === 'play') hold('map');
  if (spMenu) spMenu.hidden = true;
  setState('map'); mapEl.hidden = false;
  const curTi = cur >= 0 && STOPS[cur] ? STOPS[cur].ti : -1; for (const b of $$('#map [data-i]')) b.classList.toggle('cur', +b.dataset.i === curTi);
  const L = mapLayout(), img = $('#map .mstage img');
  if (cur >= 0) {   // from this part, out to the whole poster
    const r = stopRect(cur), s = Math.min(innerWidth / (r.w * L.k), innerHeight / (r.h * L.k));
    const tx = innerWidth / 2 - L.left - s * (r.x + r.w / 2) * L.k, ty = innerHeight / 2 - L.top - s * (r.y + r.h / 2) * L.k;
    await anim(mStage, [{ transform: `translate(${tx}px,${ty}px) scale(${s})` }, { transform: 'none' }], { duration: RM ? 1 : 520, easing: EASE });
  } else await anim(mStage, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  mapEl.classList.add('live');
  void img;
}
async function closeMap() {
  if (state !== 'map') return; mapEl.classList.remove('live'); { const cf = $('#map .mconf'); if (cf) cf.hidden = true; }
  await anim(mapEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }); mapEl.hidden = true; mapEl.getAnimations().forEach((a) => a.cancel()); mStage.getAnimations().forEach((a) => a.cancel());
  setState(mapFrom);
  if (mapFrom === 'play') release('map');
}
async function pickMap(i) {
  if (state !== 'map') return; mapEl.classList.remove('live');
  const L = mapLayout(), r = stopRect(i), s = Math.min(innerWidth / (r.w * L.k), innerHeight / (r.h * L.k));
  const tx = innerWidth / 2 - L.left - s * (r.x + r.w / 2) * L.k, ty = innerHeight / 2 - L.top - s * (r.y + r.h / 2) * L.k;
  await anim(mStage, [{ transform: 'none' }, { transform: `translate(${tx}px,${ty}px) scale(${s})` }], { duration: RM ? 1 : 480, easing: EASE });
  holds.delete('map');
  const p_ = go(i, { flight: false });
  await wait(30); mapEl.hidden = true; mStage.getAnimations().forEach((a) => a.cancel()); await p_;
}
$('#pbtn').addEventListener('click', (e) => { e.stopPropagation(); openMap(); });
// Home (Mo 12-05 07:57: "add a home button next to the map button"): back to this version's first page, where the other version is
// one tap away. From a moving zoom it reloads the page instead (the same first page, nothing half-done left behind)
function goHome() {
  if (busy || state === 'flight') { location.replace(location.pathname + location.search); return; }
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  if (state === 'map') { mapEl.classList.remove('live'); mapEl.hidden = true; mapEl.getAnimations().forEach((a) => a.cancel()); mStage.getAnimations().forEach((a) => a.cancel()); }
  closeAsk(); endEl.hidden = true; cap.hidden = true; hud.hidden = true; flight.hidden = true; body.classList.remove('bkey');
  holds.clear(); syncPlay(); if (spMenu) spMenu.hidden = true; { const t = $('#toast'); if (t) t.hidden = true; }
  cur = -1; PL = null; setState('welcome'); welcome.hidden = false; welcome.scrollTop = 0; slStart.reset();
  history.replaceState(null, '', location.pathname + location.search);
  enter(welcome, [{ opacity: 0 }, { opacity: 1 }], { duration: RM ? 1 : 280, easing: 'ease-out' });
}
{ const h = $('#hbtn'); if (h) h.addEventListener('click', (e) => { e.stopPropagation(); goHome(); }); }
$('#map .mx').addEventListener('click', closeMap);
for (const b of $$('.open-map')) b.addEventListener('click', openMap);

// ---------------------------------------------------------------- the end
function openEnd() {
  setState('end'); closeAsk(); cap.hidden = true; hud.hidden = true; endEl.hidden = false;
  segB.forEach((b) => b.style.transform = 'scaleX(1)');
  $$('#end .rise').forEach((el, k) => enter(el, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 500, delay: RM ? 0 : 80 * k, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
  busy = false; history.replaceState(null, '', '#end'); idle();
  // the full tour: the next steps arrive one by one, each with its diagram (Mo 12-05 07:24)
  if (!SHORT) import('./next.js?v=7').then((m) => { if (m.playNext) m.playNext(endEl); }).catch((e) => console.warn('next steps', e));
}
$('#end .again').addEventListener('click', () => { endEl.hidden = true; go(0, { from: 'whole' }); });

// ---------------------------------------------------------------- keys, page visibility, resize
addEventListener('keydown', (e) => {
  if (state === 'map') { if (e.key === 'Escape') closeMap(); return; }
  if (state === 'welcome' && ['ArrowRight', 'Enter', ' '].includes(e.key)) { e.preventDefault(); slStart.commit(); return; }
  if (state === 'ask') {
    if (['ArrowRight', 'Enter', ' '].includes(e.key)) { e.preventDefault(); if (SHORT) nbGo(1); else slNext.commit(); }
    else if (e.key === 'ArrowLeft' && cur > 0) { if (SHORT) nbGo(-1); else go(cur - 1); }
  }
  if (state === 'play' && NBH && PL) {   // space pauses; the arrows move 5 s back or on
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); togglePause(true); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); seekTo(posAt(performance.now()) + (e.key === 'ArrowLeft' ? -5 : 5)); drawAt(performance.now()); if (clkRun()) kick(); }
  }
  if (e.key === 'p' || e.key === 'P') openMap();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) hold('hidden'); else release('hidden'); });
addEventListener('resize', () => {
  if (!fakeResize && PL && (state === 'play' || state === 'ask')) setBand();   // a turned phone: the words' room is measured again
  if (state === 'ask') body.style.setProperty('--nbH', (cap.hidden ? 0 : cap.offsetHeight) + 'px');
  if (R.dive) R.dive.resize(); if (R.trial) R.trial.layout();
  if (state === 'map') mapLayout();
  if (state === 'ask' || state === 'end') { const c = STOPS[cur]; if (c) { const [id, p] = at(c, total(c)); render(id, p, performance.now()); } }
});

// a part named in the address opens straight on it (for checking); otherwise the welcome page
{
  const k = location.hash.slice(1).toUpperCase(), i = STOPS.findIndex((c) => c.k === k);
  if (i >= 0) { welcome.hidden = true; need(STOPS[i].group).then(() => go(i, { flight: false })); }
  else if (k === 'END') { welcome.hidden = true; openEnd(); }   // back from the FAQ (or a reload) on the end card: the end card again
}
// the full story opened from the highlight's map (?from=short): it says so at the top, with a button back to the 1-minute version, at
// the part they left (Mo 12-05 07:57: "since they didn't make it they won't know that it switched")
{
  const q = new URLSearchParams(location.search), t = $('#toast');
  if (!SHORT && q.get('from') === 'short' && t) {
    const ret = q.get('ret'); $('#toast .tb').href = 'short.html' + (ret && /^[A-Z]$/.test(ret) ? '#' + ret : '');
    t.hidden = false; enter(t, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 320, delay: 300, easing: 'ease-out', fill: 'backwards' });
    $('#toast .tx').addEventListener('click', () => { t.hidden = true; });
    setTimeout(() => { if (!t.hidden) anim(t, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 }).then(() => { t.hidden = true; t.getAnimations().forEach((a) => a.cancel()); }); }, 7000);   // 7 s: it sits over the top of the part (F's clips)
  }
}
window.__t = { STOPS, go, R, need, start: () => slStart.commit(), next: () => (SHORT ? nbGo(1) : slNext.commit()), map: () => openMap(), pick: (i) => pickMap(i), cur: () => cur, state: () => state, plan: () => PL, tick: () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } frame(performance.now()); }, pause: () => hold('test'), resume: () => release('test'), plans: () => STOPS.map((c) => plan(c).real), skip(f = 0.97) { seekTo(f * PL.real); }, seek(i, f) { go(i, { flight: false }).then(() => seekTo(f * PL.real)); }, rate: (r) => setRate(r), home: () => goHome(), mpick: (ti) => mapPick(ti), holds: () => [...holds], pos: () => posAt(performance.now()), fw: () => flyWait };
