// The quick page, "during the poster" (MAIN·25b, 2026-12-04; Mo 08:19-08:21: the page must augment the poster while he talks,
// not compete with him; "make it as not clunky as technologically possible"). One letter per section of the printed poster
// (v10: A B C D E F G I J H). Tapping a letter plays that section's moving version once (5-14 s) and holds its last frame;
// a 3-7 word label is the only text. Nothing scrolls and nothing plays by itself, so the judge can look up at Mo or the poster
// at any moment and lose nothing. The pictures are the full page's own renderers (charts.js, a1a2.js, trial.js, dive.js),
// driven by a clip clock instead of scrolling.
import { FieldPainter, CamSheets, loadImage } from './field.js?v=9';
import { Trial } from './trial.js?v=4';
import { makeF1 } from './f1clip.js?v=1';
import { makeQ } from './qclip.js?v=3';
import { makeG, makeIJ } from './gijclip.js?v=8';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const M = 'media/';
const getJSON = (u) => fetch(M + u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });

// ------------------------------------------------------------------------------------------------- the clips
// seg: { d: deck id, p: [from, to] (that deck's own progress), s: seconds, e: 'lin' | 'io' }
// "Touch ↓" over one S1Oro IT cell (type 3), or the softer wording: Mo's call (NB·43 09:13); ?touch=soft shows the second
const TOUCH = new URLSearchParams(location.search).get('touch') === 'soft' ? ' <b style="color:#5d9be0">Touch&nbsp;↓</b><span style="font-size:.5em;color:#aab3be;white-space:nowrap">&nbsp;(some cells)</span>' : ' <b style="color:#5d9be0">Touch&nbsp;↓</b>';
const CLIPS = [
  { k: 'A', lab: 'M1 and S1: the copy, the subtraction, the cell types', segs: [{ d: 'ch-question', p: [0.14, 0.14], s: 1.2 }, { d: 'ch-question', p: [0.19, 0.53], s: 5.5, e: 'lin' }, { d: 'ch-question', p: [0.53, 0.975], s: 9, e: 'lin' }] },
  { k: 'Q', lab: 'Which type sends it, which receives it?', segs: [{ d: 'ch-q', p: [0, 1], s: 8, e: 'lin' }] },
  // B (Mo 09:03): the words build up with the trace, brief and huge: what happens, then motor up, touch down
  { k: 'B', lab: 'Food in', big: true, build: (t, ev) => [
      [0, 'Food in.'], [ev.lift, ' Hands lift.'], [ev.lift + 0.7, ' <b style="color:#E0722A">Motor&nbsp;↑</b>'], [ev.lift + 1.5, TOUCH]]
      .filter(([at]) => t >= at).map(([, w]) => w).join('') || 'One trial',
    segs: [{ d: 'trial', p: [0.0, 1.0], s: 13, e: 'lin' }] },
  { k: 'C', lab: 'Into the window over both areas', segs: [{ d: 'dive', p: [1.0, 0.5], s: 6.5 }] },
  { k: 'D', lab: 'Down to single neurons, firing', segs: [{ d: 'dive', p: [0.5, 0.0], s: 6.5 }, { d: 'dive', p: [0.0, 0.0], s: 2.5 }] },
  { k: 'F', lab: '122 S1Oro IT neurons, three trials', segs: [{ d: 'ch-f1', p: [0, 1], s: 11, e: 'lin' }] },
  // G, I, J follow poster v14's figures (real_data.py ladder() / hero(); js/gijclip.js)
  { k: 'G', lab: 'One cell, every trial', step: (p) => (p < 0.3 ? 'One cell, every trial' : p < 0.46 ? 'Average its trials = one dot' : p < 0.67 ? 'One dot per cell, by type' : 'Types make the average'), segs: [{ d: 'ch-g', p: [0, 1], s: 14, e: 'lin' }] },   // poster v17-v19 G1 (ladder2)
  { k: 'I', lab: 'S1Oro: IT and PT, averaged', step: (p) => (p < 0.27 ? 'S1Oro: IT and PT, averaged' : p < 0.5 ? 'Each cell while handling' : p < 0.7 ? 'Sorted into response types' : (innerWidth < 900 && chapters['ch-ij'].label(p)) || 'Each type: PT falls, IT near baseline'), segs: [{ d: 'ch-ij', p: [0, 1], s: 12, e: 'lin' }] },
  { k: 'J', lab: 'FLMo: IT and PT, averaged', step: (p) => (p < 0.27 ? 'FLMo: IT and PT, averaged' : p < 0.5 ? 'Each cell while handling' : p < 0.7 ? 'Sorted into response types' : (innerWidth < 900 && chapters['ch-jj'].label(p)) || 'Each type: IT rises and stays up'), segs: [{ d: 'ch-jj', p: [0, 1], s: 12, e: 'lin' }] },
  { k: 'H', lab: 'Every mouse, then the circuit', segs: [{ d: 'ch-mice', p: [0.0, 1.0], s: 6.5 }, { d: 'ch-circuit', p: [0.3, 1.0], s: 5 }] },
];
const ease = { lin: (t) => t, io: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) };

// ------------------------------------------------------------------------------------------------- the dock, the label
// order and letters come from the printed poster's panel boxes (media/quick.json); a clip whose letter is not on the poster is left out
try { const QJ = await fetch(M + 'quick.json').then((r) => r.json()); const ord = QJ.letters.map((l) => l.k);
  const miss = ord.filter((k) => !CLIPS.some((c) => c.k === k)); if (miss.length) console.warn('poster letters with no clip:', miss.join(' '));
  const keep = CLIPS.filter((c) => ord.includes(c.k)).sort((x, y) => ord.indexOf(x.k) - ord.indexOf(y.k)); CLIPS.length = 0; CLIPS.push(...keep);
} catch (e) { console.warn('quick.json', e); }
const dock = $('#dock'), qlab = $('#qlab'), qk = $('#qlab .k'), qt = $('#qlab .t'), intro = $('#qintro');
dock.innerHTML = CLIPS.map((c, i) => `<button type="button" data-i="${i}" aria-label="Play part ${c.k}: ${c.lab}"><i aria-hidden="true"></i><b>${c.k}</b></button>`).join('');
const btns = $$('#dock button');

// ------------------------------------------------------------------------------------------------- data and renderers
const [trial, win, camsMeta, FLD, BC] = await Promise.all([getJSON('trial.json'), getJSON('window.json'), getJSON('cams.json'), getJSON('fields.json'), getJSON('b_cells.json').catch(() => null)]);
const [fieldImg, windowImg, mainImg, mainData] = await Promise.all([loadImage(M + 'field.webp'), loadImage(M + 'window_tissue.webp'), loadImage(M + FLD.main.img), getJSON(FLD.main.data)]);
win.field = FLD.main.corners;
const painter = new FieldPainter(mainImg, mainData);
const fieldCanvas = document.createElement('canvas'); fieldCanvas.width = fieldCanvas.height = 512;
const fctx = fieldCanvas.getContext('2d');
const cams = new CamSheets(camsMeta, M);
const trialView = new Trial($('#trial'), { trial, fieldImg, cams, one: BC });
cams.load(() => trialView.draw(trialView.t, true));
let dive = null;
try { const mod = await import('./dive.js?v=8'); dive = await mod.createDive({ canvas: $('#gl'), fieldCanvas, win, windowImg }); }
catch (e) { console.warn('3D view unavailable', e); document.body.classList.add('no3d'); }
const surf = [];
if (dive) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  surf.push({ painter, cv, ctx: cv.getContext('2d'), size: 512, idx: dive.addField(FLD.main.corners, cv, 8) });
  (async () => { for (const [k, e] of FLD.extras.entries()) { try {
    const [im, dd] = await Promise.all([loadImage(M + e.img), getJSON(e.data)]);
    const c2 = document.createElement('canvas'); c2.width = c2.height = 256;
    surf.push({ painter: new FieldPainter(im, dd), cv: c2, ctx: c2.getContext('2d'), size: 256, idx: dive.addField(e.corners, c2, k) });
  } catch (err) { console.warn('field', e.tag, err); } } })();
}
const flat = $('#flat'), flatCtx = flat.getContext('2d');
function flatView(p) {
  const r = flat.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  if (flat.width !== Math.round(r.width * dpr)) { flat.width = Math.round(r.width * dpr); flat.height = Math.round(r.height * dpr); }
  const W = flat.width, H = flat.height, c = flatCtx, k = clamp((p - 0.15) / 0.3, 0, 1), S = Math.min(W, H) * 0.86;
  c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H); c.globalAlpha = 1 - k; c.drawImage(fieldCanvas, (W - S) / 2, (H - S) / 2, S, S); c.globalAlpha = k; c.drawImage(windowImg, (W - S) / 2, (H - S) / 2, S, S); c.globalAlpha = 1;
}
const chapters = {};
try { const C = await import('./charts.js?v=23'); for (const ch of await C.build()) chapters[ch.el.id] = ch; } catch (e) { console.warn('charts', e); }
try { const F = await makeF1(M); chapters['ch-f1'] = F; } catch (e) { console.warn('f1', e); }
try { chapters['ch-q'] = makeQ(); } catch (e) { console.warn('q', e); }
try { chapters['ch-g'] = await makeG(M); chapters['ch-ij'] = await makeIJ('I', M); chapters['ch-jj'] = await makeIJ('J', M); } catch (e) { console.warn('gij', e); }
const decks = Object.fromEntries($$('#decks > .deck').map((d) => [d.id, d]));
let frameNo = 0;
function render(id, p, now) {                       // draw one deck at its own progress p
  if (id === 'dive') {
    const tl = ((now / 1000) % 8) - 2.5; frameNo++;
    if (p < 0.34) painter.paint(fctx, tl, { size: 512, feather: true });
    if (dive && p > 0.1 && p < 0.9) for (const f of surf) { if (f.size < 512 && frameNo % 2) continue; f.painter.paint(f.ctx, tl, { size: f.size, base: 0, blend: 'source-over', feather: 'round', gain: 1 / 30, floor: 0.5 }); dive.touch(f.idx); }
    if (dive) dive.render(p, now); else flatView(p);
    return true;                                     // the field's neurons keep firing while it is on screen
  }
  if (id === 'trial') trialView.update(p);
  else if (chapters[id]) chapters[id].update(p);
  return false;
}
document.body.classList.add('ready');

// ------------------------------------------------------------------------------------------------- the player
let cur = -1, t0 = 0, raf = 0, shownDeck = null, done = false, pausedAt = 0, showAt = 0;
const total = (c) => c.segs.reduce((a, s) => a + s.s, 0);
function at(c, sec) {                                // clip time (s) -> [deck, p]
  let t = sec;
  for (const s of c.segs) { if (t <= s.s) { const u = (ease[s.e || 'io'])(clamp(t / s.s, 0, 1)); return [s.d, s.p[0] + (s.p[1] - s.p[0]) * u]; } t -= s.s; }
  const s = c.segs[c.segs.length - 1]; return [s.d, s.p[1]];
}
function show(id) {
  if (shownDeck === id) return;
  const a = shownDeck && decks[shownDeck], b = decks[id]; shownDeck = id; showAt = performance.now();
  for (const x of Object.values(decks)) if (x !== a && x !== b) { x.classList.remove('on'); x.style.zIndex = ''; }   // never more than two
  b.classList.add('on'); b.style.zIndex = 2; if (a) a.style.zIndex = 1;
  if (a) { setTimeout(() => { if (shownDeck !== a.id) a.classList.remove('on'); }, 300); a.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }).finished.then(() => { a.getAnimations().forEach((x) => x.cancel()); if (shownDeck !== a.id) a.classList.remove('on'); }).catch(() => {}); }
  b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }).finished.then(() => { if (a && shownDeck !== a.id) a.classList.remove('on'); b.style.zIndex = ''; if (a) a.style.zIndex = ''; }).catch(() => {});
}
function frame(now) {
  raf = 0; if (cur < 0) return;
  const c = CLIPS[cur], T = total(c), sec = Math.min(T, (now - t0) / 1000);
  const [id, p] = at(c, sec);
  if (c.noA12) decks['ch-question'].dataset.noA12 = '1'; else delete decks['ch-question'].dataset.noA12;
  show(id);
  if (now - showAt > 320) for (const x of Object.values(decks)) if (x.id !== shownDeck && x.classList.contains('on')) { x.getAnimations().forEach((y) => y.cancel()); x.classList.remove('on'); }   // no stop lingers behind a clip
  const live = render(id, p, now);
  if (c.build) { const h = c.build(trialView.t, trial.events); if (h !== qt.innerHTML) qt.innerHTML = h; }
  if (c.step) { const h = c.step(sec / T); if (h !== qt.innerHTML) qt.innerHTML = h; }
  btns[cur].style.setProperty('--p', (sec / T).toFixed(4));
  if (sec >= T && !done) { done = true; btns[cur].classList.add('done'); const nx = btns[cur + 1]; if (nx) nx.classList.add('nudge'); }
  if ((!done || live) && !document.hidden) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
function play(i, tap = false) {
  if (i < 0 || i >= CLIPS.length) return;
  if (tap && navigator.vibrate) try { navigator.vibrate(6); } catch (_) { /* no haptics */ }
  btns.forEach((b) => b.classList.remove('on', 'done', 'nudge')); btns.forEach((b) => b.style.removeProperty('--p'));
  cur = i; done = false; t0 = performance.now(); btns[i].classList.add('on');
  btns[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  const c = CLIPS[i]; qk.textContent = c.k; qt.textContent = c.lab; document.body.dataset.clip = c.k; qlab.classList.toggle('big', !!c.big);
  qlab.hidden = false; qlab.getAnimations().forEach((a) => a.cancel());
  qlab.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.2,1)' });
  if (intro && !intro.hidden) { intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }); setTimeout(() => { intro.hidden = true; }, 240); }
  history.replaceState(null, '', '#' + c.k);
  if (raf) { cancelAnimationFrame(raf); raf = 0; } kick();
}
dock.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) play(+b.dataset.i, e.isTrusted); });
// swipe sideways anywhere on the picture: next / previous letter
{ let sx = 0, sy = 0, st = 0;
  addEventListener('pointerdown', (e) => { if (e.target.closest('#dock')) return; sx = e.clientX; sy = e.clientY; st = performance.now(); }, { passive: true });
  addEventListener('pointerup', (e) => {
    if (!st || e.target.closest('#dock')) return; const dx = e.clientX - sx, dy = e.clientY - sy, dt = performance.now() - st; st = 0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy) && dt < 700) play(cur < 0 ? 0 : cur + (dx < 0 ? 1 : -1), true);
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && cur >= 0 && done) play(cur, true);           // tap the picture after it ends: replay
  }, { passive: true });
}
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); play(cur + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); play(Math.max(0, cur - 1)); }
  else { const i = CLIPS.findIndex((c) => c.k === e.key.toUpperCase()); if (i >= 0) play(i); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pausedAt = performance.now();
  else if (pausedAt) { t0 += performance.now() - pausedAt; pausedAt = 0; kick(); }   // resume where it was
});
addEventListener('resize', () => { if (dive) dive.resize(); trialView.layout(); if (cur >= 0) { if (done) { done = false; t0 = performance.now() - total(CLIPS[cur]) * 1000; } kick(); } });

// first screen: a still of A behind the intro; a letter in the address opens that part (the QR can carry one later)
show('ch-question'); render('ch-question', 0.14, performance.now());
{ const k = location.hash.slice(1).toUpperCase(), i = CLIPS.findIndex((c) => c.k === k); if (i >= 0) play(i); }
// warm-up: draw every clip a few times off screen while the title is up, so the first tap never waits on the 3D view's first
// frame (about 1.1 s on the laptop: shaders and textures) or the camera sheets' decoding (measured with __q.bench())
{
  const jobs = []; CLIPS.forEach((c) => { const n = c.k === 'B' ? 24 : 4; for (let j = 0; j < n; j++) jobs.push(at(c, total(c) * j / (n - 1))); });   // B: every camera sheet
  const step = () => { if (!jobs.length) { if (cur < 0) render('ch-question', 0.14, performance.now()); return; } if (cur >= 0) { jobs.length = 0; return; } const [id, p] = jobs.shift(); try { render(id, p, performance.now()); } catch (_) { /* skip */ } setTimeout(step, 30); };
  setTimeout(step, 400);
}

// for checking: time each clip's drawing, without the screen (ms per frame: median and worst)
window.__q = {
  play, clips: CLIPS,
  seek(i, f) { play(i); t0 = performance.now() - f * total(CLIPS[i]) * 1000; done = false; kick(); },
  bench(n = 24) {
    const out = {};
    CLIPS.forEach((c, i) => { const ts = []; for (let j = 0; j < n; j++) { const [id, p] = at(c, total(c) * j / (n - 1)); show(id); const a = performance.now(); render(id, p, a); ts.push(performance.now() - a); }
      ts.sort((x, y) => x - y); out[c.k] = { med: +ts[n >> 1].toFixed(1), max: +ts[n - 1].toFixed(1) }; });
    return out;
  },
};
