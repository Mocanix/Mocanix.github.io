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
// band = the poster's own section tab; name = its words for that part; segs = which picture plays, and how (deck progress p, seconds);
// cap = the narration line while it plays (f = 0..1 of the part); ask = the question that leads to the next part (Hemanth's rule:
// no FLMo / S1Oro before the cortex-wide screen, part C).
let TR = null;   // the trial (part B), for its built-up words
const TOUCH = ' <b class="s1">Touch&nbsp;↓</b>';
const STOPS = [
  { k: 'A', band: 'Why it matters', name: 'every movement makes its own touch', group: 'charts',
    segs: [{ d: 'ch-question', p: [0.14, 0.14], s: 1.2 }, { d: 'ch-question', p: [0.19, 0.53], s: 5.5, e: 'lin' }, { d: 'ch-question', p: [0.53, 0.975], s: 9, e: 'lin' }],
    cap: (f) => (f < 0.08 ? 'Motor cortex M1, touch cortex S1' : f < 0.17 ? 'Every movement makes its own touch' : f < 0.26 ? 'M1 may send S1 a copy of the command'
      : f < 0.43 ? 'The expected touch is subtracted' : f < 0.74 ? 'Slice across M1 and S1' : 'Two output cell types: IT and PT'),
    ask: 'Which cells would carry such a copy?' },
  { k: 'Q', band: 'The question', name: 'which type sends it, which receives it?', group: 'q',
    segs: [{ d: 'ch-q', p: [0, 1], s: 8, e: 'lin' }],
    cap: (f) => (f < 0.3 ? 'Does M1 change S1 during movement?' : 'Which type sends it, which receives it?'),
    ask: 'How do we catch it in action?' },
  { k: 'B', band: 'How we ask it', name: 'a dexterous task', group: 'trial', big: true,
    segs: [{ d: 'trial', p: [0, 1], s: 13, e: 'lin' }],
    cap: (f, t) => { const ev = TR && TR.events; if (!ev) return 'One real trial';
      return [[0, 'Food in.'], [ev.lift, ' Hands lift.'], [ev.lift + 0.7, ' <b class="fl">Motor&nbsp;↑</b>'], [ev.lift + 1.5, TOUCH]].filter(([at]) => t >= at).map(([, w]) => w).join('') || 'One real trial'; },
    ask: 'Where in the cortex do we look?' },
  { k: 'C', band: 'How we ask it', name: 'the areas', group: 'dive',
    segs: [{ d: 'dive', p: [1.0, 0.5], s: 6.5 }],
    cap: (f) => (f < 0.45 ? 'Through a 3 mm glass window' : 'Frontal lateral motor cortex (FLMo) and S1-mouth-touch (S1Oro)'),
    ask: 'Which cells do we record there?' },
  { k: 'D', band: 'How we ask it', name: 'the cells', group: 'dive',
    segs: [{ d: 'dive', p: [0.5, 0.0], s: 6.5 }, { d: 'dive', p: [0, 0], s: 2.5 }],
    cap: (f) => (f < 0.6 ? 'Down to single neurons' : 'Each dot: one neuron, firing'),
    ask: 'What does S1Oro do as the food arrives?' },
  { k: 'F', band: 'What we found · 1', name: 'S1Oro feels the food arrive', group: 'f1',
    segs: [{ d: 'ch-f1', p: [0, 1], s: 11, e: 'lin' }],
    cap: () => '122 S1Oro IT neurons, three trials in a row',
    ask: 'How do 122 cells make one answer?' },
  { k: 'G', band: 'What we found · 1', name: 'a peak as food reaches the mouth', group: 'gij',
    segs: [{ d: 'ch-g', p: [0, 1], s: 14, e: 'lin' }],
    cap: (f) => (f < 0.3 ? 'One cell, every trial' : f < 0.46 ? 'Average its trials: one dot' : f < 0.67 ? 'One dot per cell, by type' : 'Types make the average'),
    ask: 'Do IT and PT cells agree?' },
  { k: 'I', band: 'What we found · 2', name: "S1Oro's PT cells quiet down", group: 'gij',
    segs: [{ d: 'ch-ij', p: [0, 1], s: 12, e: 'lin' }],
    cap: (f) => (f < 0.27 ? 'S1Oro: IT and PT, averaged' : f < 0.5 ? 'Each cell while handling' : f < 0.7 ? 'Sorted into response types' : (innerWidth < 900 && R.ch['ch-ij'] && R.ch['ch-ij'].label(f)) || 'PT falls; IT stays near baseline'),
    ask: 'And what *happens* in motor cortex meanwhile?' },
  { k: 'J', band: 'What we found · 3', name: "FLMo's IT cells light up", group: 'gij',
    segs: [{ d: 'ch-jj', p: [0, 1], s: 12, e: 'lin' }],
    cap: (f) => (f < 0.27 ? 'FLMo: IT and PT, averaged' : f < 0.5 ? 'Each cell while handling' : f < 0.7 ? 'Sorted into response types' : (innerWidth < 900 && R.ch['ch-jj'] && R.ch['ch-jj'].label(f)) || 'IT rises and stays up'),
    ask: 'Does it hold in every mouse?' },
  { k: 'H', band: 'What it means', name: 'a candidate copy, and what we test next', group: 'h',
    segs: [{ d: 'ch-h', p: [0, 1], s: 12, e: 'lin' }],
    cap: (f) => (f < 0.5 ? 'The example holds across mice' : 'The model: a candidate corollary discharge'),
    ask: 'What would prove it?' },
];
const total = (c) => c.segs.reduce((a, s) => a + s.s, 0);
function at(c, sec) {                                   // part time (s) -> [deck, p]
  let t = sec;
  for (const s of c.segs) { if (t <= s.s) { const u = ease[s.e || 'io'](clamp(t / s.s, 0, 1)); return [s.d, s.p[0] + (s.p[1] - s.p[0]) * u]; } t -= s.s; }
  const s = c.segs[c.segs.length - 1]; return [s.d, s.p[1]];
}

// ================================================================================================= loading, part by part
const R = { ch: {} };                                   // renderers
const LOAD = {
  charts: async () => { const C = await import('./charts.js?v=25'); for (const ch of await C.build({ only: ['ch-question'] })) R.ch[ch.el.id] = ch; },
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
  f1: async () => { const m = await import('./f1clip.js?v=1'); R.ch['ch-f1'] = await m.makeF1(M); },
  gij: async () => { const m = await import('./gijclip.js?v=8'); R.ch['ch-g'] = await m.makeG(M); R.ch['ch-ij'] = await m.makeIJ('I', M); R.ch['ch-jj'] = await m.makeIJ('J', M); },
  h: async () => { const m = await import('./hclip.js?v=2'); R.ch['ch-h'] = await m.makeH(M); },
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
  for (const g of ['q', 'trial', 'dive', 'f1', 'gij', 'h']) { try { await need(g); } catch (e) { console.warn(g, e); } }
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
    if (!['welcome', 'ask', 'end'].includes(state) || touching) { setTimeout(idle, 400); return; }
    const [c, f] = toWarm.shift(), [id, p] = at(c, total(c) * f);
    if (id !== shown) { try { render(id, p, performance.now()); } catch (_) { /* skip */ } }
    setTimeout(idle, 60);
  };
  (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(go_, { timeout: 500 });
}

// ================================================================================================= the screens
const body = document.body, hud = $('#hud'), segs = $('#hud .tsegs'), hBand = $('#hud .band'), hCnt = $('#hud .cnt'), hLeft = $('#hud .left');
const cap = $('#cap'), capT = $('#cap .nt'), hint = $('#hint');
const askEl = $('#ask2'), askQ = $('#ask2 .q'), askBand = $('#ask2 .nx .band'), askName = $('#ask2 .nx .nm');
const flight = $('#flight'), fv = $('#flight .fv'), fhl = $('#flight .hl'), fcap = $('#flight .fcap');
const mapEl = $('#map'), mStage = $('#map .mstage'), mRegs = $('#map .regs'), mList = $('#map .plist');
const endEl = $('#end'), welcome = $('#welcome');
segs.innerHTML = STOPS.map(() => '<i><b></b></i>').join(''); const segB = $$('#hud .tsegs b');
let state = 'welcome', cur = -1, t0 = 0, held = 0, holdAt = 0, raf = 0, busy = false, touching = false, lastCap = '';
const setState = (s) => { state = s; body.dataset.state = s; };
setState('welcome');

function setHud(i) {
  const c = STOPS[i]; hBand.textContent = c.band; hCnt.textContent = `${i + 1} / ${STOPS.length}`;
  segB.forEach((b, j) => b.style.transform = `scaleX(${j < i ? 1 : 0})`);
  body.dataset.clip = c.k; cap.classList.toggle('big', !!c.big);
}
function setCap(html) { if (html !== lastCap) { lastCap = html; capT.innerHTML = html; } }

// ---------------------------------------------------------------- the frame loop: only while a part plays
const elapsed = (now) => ((holdAt || now) - t0 - held) / 1000;
function frame(now) {
  raf = 0; if (state !== 'play') return;
  const c = STOPS[cur], T = total(c), sec = Math.min(T, elapsed(now)), f = sec / T;
  const [id, p] = at(c, sec); if (shown !== id) show(id);
  render(id, p, now);
  setCap(c.big ? c.cap(f, R.trial ? R.trial.t : 0) : paint(c.cap(f)));
  segB[cur].style.transform = `scaleX(${f.toFixed(4)})`;
  const left = Math.ceil(T - sec); hLeft.textContent = left > 0 ? `${left} s` : '';
  if (sec >= T) { finish(); return; }
  if (!document.hidden && !holdAt) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
function finish() {
  setState('ask'); segB[cur].style.transform = 'scaleX(1)'; hLeft.textContent = '';
  hud.classList.add('done'); setTimeout(() => hud.classList.remove('done'), 900);
  setTimeout(() => { if (state === 'ask') openAsk(); }, 280);
}

// ---------------------------------------------------------------- the question at the end of each part
function openAsk() {
  const nx = STOPS[cur + 1], c = STOPS[cur];
  askQ.innerHTML = paint(c.ask).split(/(<span[^>]*>.*?<\/span>)| /).filter(Boolean).map((w) => `<span class="w">${w}</span>`).join(' ');
  if (nx) { askBand.textContent = nx.band; askName.innerHTML = paint(nx.name); } else { askBand.textContent = 'To finish'; askName.textContent = 'what we test next'; }
  $('#ask2 .back').hidden = cur === 0;
  askEl.hidden = false; askEl.classList.remove('out'); sliderReset(slNext);
  enter(askEl, [{ opacity: 0 }, { opacity: 1 }], { duration: RM ? 1 : 420, easing: 'ease-out' });
  $$('#ask2 .q .w').forEach((w, k) => enter(w, [{ opacity: 0, transform: 'translateY(.4em)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 520, delay: RM ? 0 : 160 + k * 70, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
  idle();
}
function closeAsk() { if (askEl.hidden) return; askEl.hidden = true; }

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
const slStart = slider($('#welcome .slider'), () => start());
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
function welcomeReady() { wReady = true; welcome.classList.add('ready'); }
async function start() {
  if (!wReady) { welcome.classList.add('waiting'); await need('charts').catch(() => {}); welcome.classList.remove('waiting'); }
  await go(0, { from: 'whole' });
}

// ---------------------------------------------------------------- the zoom on the printed poster between parts
const stopRect = (i) => { const r = PJ.stops[i].rect; return { x: r[0], y: r[1], w: r[2], h: r[3] }; };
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
  fhl.style.cssText = `left:${to.x}px;top:${to.y}px;width:${to.w}px;height:${to.h}px`;
  $('#flight .fcap .band').textContent = c.band; $('#flight .fcap .nm').innerHTML = paint(c.name);
  const capH = Math.min(150, innerHeight * 0.2), mid = from ? union(from, to) : whole();
  const T = RM ? 1 : 1;
  for (const el of [fv, fhl, fcap]) el.getAnimations().forEach((a) => a.cancel());   // no last frame carried over from the previous flight
  const v0 = from ? view(from, 1.0) : view(whole(), 0.96, 40, capH), v1 = view(mid, 0.9, 50, capH), v2 = view(to, 1.0);
  fv.style.transform = v0; fhl.style.opacity = '0'; fcap.style.opacity = '0';
  flight.hidden = false;
  await anim(flight, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 * T });
  anim(fcap, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 150 });
  await anim(fv, [{ transform: v0 }, { transform: v1 }], { duration: RM ? 1 : 560, easing: EASE });
  anim(fhl, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.55, offset: 0.65 }, { opacity: 1 }], { duration: 900 });
  await Promise.race([Promise.all([wait(RM ? 300 : 650), ready.catch(() => {})]), wait(9000)]);
  anim(fcap, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 });
  await anim(fv, [{ transform: v1 }, { transform: v2 }], { duration: RM ? 1 : 540, easing: EASE });
}
async function flyOut() { await anim(flight, [{ opacity: 1 }, { opacity: 0 }], { duration: RM ? 1 : 300 }); flight.hidden = true; flight.getAnimations().forEach((a) => a.cancel()); }

// ---------------------------------------------------------------- go to part i
async function go(i, { flight: doFly = true, from = null } = {}) {
  if (busy) return; if (i < 0) return; if (i >= STOPS.length) { openEnd(); return; }
  busy = true; const prev = cur; const c = STOPS[i];
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  setState('flight'); closeAsk(); endEl.hidden = true; welcome.hidden = true; hud.hidden = false; cap.hidden = true;
  setHud(i); segB[i].style.transform = 'scaleX(0)'; hLeft.textContent = '';
  const ready = need(c.group);
  const fromRect = from === 'whole' || prev < 0 ? null : stopRect(prev);
  if (doFly && posterImg && PJ) await fly(from === 'map' ? null : fromRect, stopRect(i), c, ready);
  let ok = true;
  try { await ready; } catch (e) { ok = false; }
  cur = i; held = 0; holdAt = 0;
  if (!ok) { setCap('This part could not load. Slide on to the next one.'); cap.hidden = false; if (!flight.hidden) await flyOut(); busy = false; setState('play'); finish(); return; }
  const [id, p] = at(c, 0); show(id); render(id, p, performance.now());
  setCap(c.big ? c.cap(0, -99) : paint(c.cap(0))); cap.hidden = false;
  if (!flight.hidden) await flyOut();
  else if (!doFly) { const d = document.getElementById(id); d && enter(d, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); }
  t0 = performance.now(); setState('play'); busy = false; kick();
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
addEventListener('pointerdown', (e) => {
  touching = true;
  if ((state === 'play' || state === 'flight') && !e.target.closest('#pbtn')) { e.preventDefault(); showHint(); }
}, { passive: false, capture: true });
addEventListener('pointerup', () => { touching = false; }, { capture: true });
addEventListener('pointercancel', () => { touching = false; }, { capture: true });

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
  mRegs.innerHTML = PJ.stops.map((s, i) => `<button type="button" class="reg" data-i="${i}" style="left:${s.rect[0] / PJ.w * 100}%;top:${s.rect[1] / PJ.h * 100}%;width:${s.rect[2] / PJ.w * 100}%;height:${s.rect[3] / PJ.h * 100}%" aria-label="${STOPS[i].band}: ${STOPS[i].name.replace(/"/g, '')}"></button>`).join('');
  mList.innerHTML = STOPS.map((c, i) => `<button type="button" data-i="${i}"><span class="band">${c.band}</span><span class="nm">${paint(c.name)}</span></button>`).join('');
  for (const b of $$('#map [data-i]')) b.addEventListener('click', () => pickMap(+b.dataset.i));
}
async function openMap() {
  if (busy || state === 'map' || !PJ) return;
  if (!posterImg) await loadPoster(); if (!posterImg) return;
  buildMap(); mapFrom = state;
  if (state === 'play') { holdAt = performance.now(); }
  setState('map'); mapEl.hidden = false;
  for (const b of $$('#map [data-i]')) b.classList.toggle('cur', +b.dataset.i === cur);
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
  if (state !== 'map') return; mapEl.classList.remove('live');
  await anim(mapEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }); mapEl.hidden = true; mapEl.getAnimations().forEach((a) => a.cancel()); mStage.getAnimations().forEach((a) => a.cancel());
  setState(mapFrom);
  if (mapFrom === 'play') { held += performance.now() - holdAt; holdAt = 0; kick(); }
}
async function pickMap(i) {
  if (state !== 'map') return; mapEl.classList.remove('live');
  const L = mapLayout(), r = stopRect(i), s = Math.min(innerWidth / (r.w * L.k), innerHeight / (r.h * L.k));
  const tx = innerWidth / 2 - L.left - s * (r.x + r.w / 2) * L.k, ty = innerHeight / 2 - L.top - s * (r.y + r.h / 2) * L.k;
  await anim(mStage, [{ transform: 'none' }, { transform: `translate(${tx}px,${ty}px) scale(${s})` }], { duration: RM ? 1 : 480, easing: EASE });
  holdAt = 0; held = 0;
  const p_ = go(i, { flight: false });
  await wait(30); mapEl.hidden = true; mStage.getAnimations().forEach((a) => a.cancel()); await p_;
}
$('#pbtn').addEventListener('click', (e) => { e.stopPropagation(); openMap(); });
$('#map .mx').addEventListener('click', closeMap);
for (const b of $$('.open-map')) b.addEventListener('click', openMap);

// ---------------------------------------------------------------- the end
function openEnd() {
  setState('end'); closeAsk(); cap.hidden = true; hud.hidden = true; endEl.hidden = false;
  segB.forEach((b) => b.style.transform = 'scaleX(1)');
  $$('#end .rise').forEach((el, k) => enter(el, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 500, delay: RM ? 0 : 80 * k, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
  busy = false; history.replaceState(null, '', '#end'); idle();
}
$('#end .again').addEventListener('click', () => { endEl.hidden = true; go(0, { from: 'whole' }); });

// ---------------------------------------------------------------- keys, page visibility, resize
addEventListener('keydown', (e) => {
  if (state === 'map') { if (e.key === 'Escape') closeMap(); return; }
  if (state === 'welcome' && ['ArrowRight', 'Enter', ' '].includes(e.key)) { e.preventDefault(); slStart.commit(); return; }
  if (state === 'ask') {
    if (['ArrowRight', 'Enter', ' '].includes(e.key)) { e.preventDefault(); slNext.commit(); }
    else if (e.key === 'ArrowLeft' && cur > 0) go(cur - 1);
  }
  if (e.key === 'p' || e.key === 'P') openMap();
});
let hidAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (state === 'play' && !holdAt) hidAt = performance.now(); }
  else if (hidAt) { held += performance.now() - hidAt; hidAt = 0; kick(); }
});
addEventListener('resize', () => {
  if (R.dive) R.dive.resize(); if (R.trial) R.trial.layout();
  if (state === 'map') mapLayout();
  if (state === 'ask' || state === 'end') { const c = STOPS[cur]; if (c) { const [id, p] = at(c, total(c)); render(id, p, performance.now()); } }
});

// a part named in the address opens straight on it (for checking); otherwise the welcome page
{
  const k = location.hash.slice(1).toUpperCase(), i = STOPS.findIndex((c) => c.k === k);
  if (i >= 0) { welcome.hidden = true; need(STOPS[i].group).then(() => go(i, { flight: false })); }
}
window.__t = { STOPS, go, R, need, start: () => slStart.commit(), next: () => slNext.commit(), map: () => openMap(), pick: (i) => pickMap(i), cur: () => cur, state: () => state, skip(f = 0.97) { t0 = performance.now() - f * total(STOPS[cur]) * 1000; }, seek(i, f) { go(i, { flight: false }).then(() => { t0 = performance.now() - f * total(STOPS[i]) * 1000; }); } };
