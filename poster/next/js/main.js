// Poster companion v2 (CAREER·8, 2026-12-03). Decks: one at a time, each scrolled inside itself (the page never scrolls,
// so Safari's toolbar never jumps). At the end of a deck a question with an arrow appears, somewhere different each time;
// tapping it opens the next deck through an iris that grows from the arrow. Each deck finished drops a glyph of its finding
// into the tray at the top (the recap); at the take-home the FLMo IT and S1Oro PT glyphs fly into the circuit.
import { FieldPainter, CamSheets, loadImage } from './field.js?v=7';
import { Trial, pOfHold, tAt } from './trial.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const M = 'media/';

const getJSON = (u) => fetch(M + u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const [trial, win, camsMeta, FLD] = await Promise.all([getJSON('trial.json'), getJSON('window.json'), getJSON('cams.json'), getJSON('fields.json')]);
const [fieldImg, windowImg, mainImg, mainData] = await Promise.all([loadImage(M + 'field.webp'), loadImage(M + 'window_tissue.webp'), loadImage(M + FLD.main.img), getJSON(FLD.main.data)]);
win.field = FLD.main.corners;                                  // the opening field (fields.py): its own Tessera placement
document.body.classList.add('ready');

const painter = new FieldPainter(mainImg, mainData);           // the opening field, its own neurons and trial
const fieldCanvas = document.createElement('canvas'); fieldCanvas.width = fieldCanvas.height = 512;
const fctx = fieldCanvas.getContext('2d');
const cams = new CamSheets(camsMeta, M);
const trialView = new Trial($('#trial'), { trial, fieldImg, cams });
cams.load(() => trialView.draw(trialView.t, true));

// ------------------------------------------------------------------------------------------------- the zoom-out
let dive = null;
try { const mod = await import('./dive.js?v=7'); dive = await mod.createDive({ canvas: $('#gl'), fieldCanvas, win, windowImg }); }
catch (e) { console.warn('3D view unavailable, showing the flat view', e); document.body.classList.add('no3d'); }
// every field on this window glows on the brain's surface (main first, the others as they load)
const surf = [];
if (dive) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  surf.push({ painter, cv, ctx: cv.getContext('2d'), size: 512, idx: dive.addField(FLD.main.corners, cv, 8) });
  (async () => {
    for (const [k, e] of FLD.extras.entries()) {
      try {
        const [im, dd] = await Promise.all([loadImage(M + e.img), getJSON(e.data)]);
        const c2 = document.createElement('canvas'); c2.width = c2.height = 256;
        surf.push({ painter: new FieldPainter(im, dd), cv: c2, ctx: c2.getContext('2d'), size: 256, idx: dive.addField(e.corners, c2, k) }); kick();
      } catch (err) { console.warn('field', e.tag, err); }
    }
  })();
}
let frameNo = 0;
const flat = $('#flat'), flatCtx = flat.getContext('2d');
const cue = $('#dive .cue'), caps = $$('#dive .dcap'), dots = $$('#dive .rail li'), intro = $('#dive .intro'), scaleEl = $('#dive .scale'), scaleBar = $('#dive .scale i'), scaleLab = $('#dive .scale b');
function niceScale(mmPerPx) { const o = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 50]; let b = o[0]; for (const v of o) if (v / mmPerPx <= 150) b = v; return b; }
function hud(p, info) {
  intro.style.opacity = 1 - ss(0.025, 0.075, p); intro.style.transform = `translateY(${-30 * ss(0.02, 0.08, p)}px)`;
  cue.style.opacity = 1 - ss(0.015, 0.05, p);
  for (const c of caps) c.classList.toggle('on', p >= +c.dataset.a && p < +c.dataset.b);
  const stage = [0.17, 0.30, 0.48, 0.64].filter((x) => p >= x).length; dots.forEach((d, i) => d.classList.toggle('on', i <= stage));
  if (info && info.mmPerPx > 0) { const L = niceScale(info.mmPerPx); scaleEl.classList.add('on'); scaleBar.style.width = (L / info.mmPerPx).toFixed(1) + 'px'; scaleLab.textContent = L < 1 ? Math.round(L * 1000) + ' µm' : L + ' mm'; }
  else scaleEl.classList.remove('on');
}
function flatView(p) {
  const r = flat.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  if (flat.width !== Math.round(r.width * dpr)) { flat.width = Math.round(r.width * dpr); flat.height = Math.round(r.height * dpr); }
  const W = flat.width, H = flat.height, c = flatCtx; c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H);
  const k = ss(0.15, 0.45, p), S = Math.min(W, H) * 0.86, x = (W - S) / 2, y = (H - S) / 2;
  c.globalAlpha = 1 - k; c.drawImage(fieldCanvas, x, y, S, S); c.globalAlpha = k; c.drawImage(windowImg, x, y, S, S); c.globalAlpha = 1;
}

// ------------------------------------------------------------------------------------------------- chapter decks
const chapters = {};
try { const C = await import('./charts.js?v=7'); for (const ch of await C.build()) chapters[ch.el.id] = ch; } catch (e) { console.warn('charts', e); }

// ------------------------------------------------------------------------------------------------- decks
const decks = $$('#decks > .deck'), ids = decks.map((d) => d.id);
const sc = (d) => d.querySelector('.scroller');
const prog = (d) => { const s = sc(d), h = s.scrollHeight - s.clientHeight; return h > 0 ? clamp(s.scrollTop / h, 0, 1) : 0; };
const setProg = (d, p) => { const s = sc(d); s.scrollTop = p * (s.scrollHeight - s.clientHeight); };
const ST = '#aab3be', FLC = '#E0722A', S1C = '#5d9be0', ITC = '#00BFBF', PTC = '#D23FD2', CDC = '#E0473F', HL = '#D93A3A';
const svg = (b) => `<svg viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`;
const GL = {
  field: svg(`<rect x="3" y="3" width="18" height="18" rx="3.5" fill="none" stroke="${ST}" stroke-width="1.5"/><circle cx="8" cy="8.5" r="1.9" fill="${FLC}"/><circle cx="14.5" cy="7" r="1.5" fill="${FLC}"/><circle cx="11" cy="12" r="1.3" fill="#fff"/><circle cx="16" cy="15.5" r="1.9" fill="${S1C}"/><circle cx="8.5" cy="16.5" r="1.5" fill="${S1C}"/>`),
  trial: svg(`<path d="M9 3v18" stroke="${HL}" stroke-width="1.3"/><path d="M2.5 14.5h4l2-9 2 6.5 3-3 3 2 5-4" fill="none" stroke="${FLC}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M2.5 19h4l1.5-4 2 4h11" fill="none" stroke="${S1C}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`),
  minus: svg(`<path d="M2.5 19C6 19 7 5 12 5s6 14 9.5 14" fill="none" stroke="${S1C}" stroke-width="2"/><path d="M2.5 19C6 19 7 8.5 12 8.5s6 10.5 9.5 10.5" fill="none" stroke="${CDC}" stroke-width="1.7" stroke-dasharray="2.2 2"/>`),
  s1pt: svg(`<path d="M12 3.5v14M6.5 12.5 12 19l5.5-6.5" fill="none" stroke="${PTC}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  flit: svg(`<path d="M12 20.5v-14M6.5 11.5 12 5l5.5 6.5" fill="none" stroke="${ITC}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  mice: svg(`<circle cx="7" cy="4.5" r="1.7" fill="${ITC}"/><circle cx="9.5" cy="7.5" r="1.7" fill="${ITC}"/><circle cx="6.5" cy="9.5" r="1.7" fill="${ITC}"/><path d="M2.5 13h19" stroke="${CDC}" stroke-width="1.3" stroke-dasharray="2 2"/><circle cx="15.5" cy="17" r="1.7" fill="${PTC}"/><circle cx="18" cy="19.5" r="1.7" fill="${PTC}"/><circle cx="14.5" cy="20.5" r="1.7" fill="${PTC}"/>`),
  cd: svg(`<rect x="2" y="2.5" width="8" height="6" rx="1.5" fill="none" stroke="${FLC}" stroke-width="1.5"/><rect x="14" y="15.5" width="8" height="6" rx="1.5" fill="none" stroke="${S1C}" stroke-width="1.5"/><path d="M8 9.5l6 5" stroke="${CDC}" stroke-width="2" stroke-dasharray="2.4 2" stroke-linecap="round"/>`),
};
// what each deck ends on: the question that opens the next one, where its arrow sits, and the finding it leaves in the tray
const META = {
  'dive': { q: 'What happens in its brain when it eats?', pos: 'a', g: 'field', lab: 'One field, two areas' },
  'trial': { q: 'Why would the brain quiet touch it makes itself?', pos: 'b', g: 'trial', lab: 'Each bite: FLMo climbs, S1Oro stays flat' },
  'ch-question': { q: 'So which touch neurons go quiet?', pos: 'c', g: 'minus', lab: 'Expected touch, subtracted' },
  'ch-s1oro': { q: 'And motor cortex, meanwhile?', pos: 'd', g: 's1pt', lab: 'S1Oro PT fall and stay down' },
  'ch-flmo': { q: 'Does every mouse show it?', pos: 'e', g: 'flit', lab: 'FLMo IT rise and stay up' },
  'ch-mice': { q: 'What could connect them?', pos: 'f', g: 'mice', lab: 'Every mouse: no overlap' },
  'ch-circuit': { q: 'How will we test it?', pos: 'g', g: 'cd', lab: 'A candidate corollary discharge' },
};
const NAME = { 'dive': 'the opening', 'trial': 'one trial', 'ch-question': 'the question', 'ch-s1oro': 'S1Oro', 'ch-flmo': 'FLMo', 'ch-mice': 'every mouse', 'ch-circuit': 'the take-home', 'reference': 'the numbers' };

const nextBtn = $('#nextbtn'), prevBtn = $('#prevbtn'), tray = $('#tray'), fly = $('#fly');
const segs = $('.segs'); segs.innerHTML = ids.map(() => '<i><b></b></i>').join(''); const segB = $$('.segs b');
let cur = 0, busy = false, nextFor = null, seen = new Set();
decks[0].classList.add('on');

function deckUpdate(d, now) {
  const p = prog(d), id = d.id;
  if (id === 'dive') {
    const tl = ((now / 1000) % 8) - 2.5; frameNo++;
    if (p < 0.34) { painter.paint(fctx, tl, { size: 512, feather: true }); }
    if (dive && p > 0.1 && p < 0.9) for (const f of surf) { if (f.size < 512 && frameNo % 2) continue; f.painter.paint(f.ctx, tl, { size: f.size, base: 0, blend: 'source-over', feather: 'round', gain: 1 / 30, floor: 0.5 }); dive.touch(f.idx); }
    if (dive) hud(p, dive.render(p, now)); else { hud(p, null); flatView(p); }
    return true;                                     // the field keeps animating
  }
  if (id === 'trial') trialView.update(p);
  else if (chapters[id]) chapters[id].update(p);
  return false;
}

let raf = 0, playing = false;
function frame(now) {
  raf = 0;
  const d = decks[cur]; let again = deckUpdate(d, now);
  if (playing) { stepPlay(now); again = true; }
  if (busy) again = true;
  const p = prog(d);
  segB.forEach((b, i) => { b.style.width = (i < cur ? 100 : i === cur ? p * 100 : 0) + '%'; });
  if (!busy && META[d.id] && p > 0.965) showNext(d); else if (nextFor && (busy || p < 0.94)) hideNext();
  const showPrev = !busy && cur > 0 && p < 0.015;
  if (showPrev !== !prevBtn.hidden) { prevBtn.hidden = !showPrev; if (showPrev) prevBtn.querySelector('span').textContent = 'Back to ' + NAME[ids[cur - 1]]; }
  if (d.id === 'ch-circuit') circuitAssembly(p);
  if (again && !document.hidden) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
for (const d of decks) sc(d).addEventListener('scroll', kick, { passive: true });
addEventListener('resize', () => { dive && dive.resize(); trialView.layout(); kick(); });
document.addEventListener('visibilitychange', kick);

// ------------------------------------------------------------------------------------------------- the question arrow
function showNext(d) {
  if (nextFor === d.id) return;
  nextFor = d.id; const m = META[d.id]; document.documentElement.classList.add('endnext');
  nextBtn.querySelector('.q').textContent = m.q;
  nextBtn.className = 'next show pos-' + m.pos; nextBtn.hidden = false;
  const off = { a: [40, 0], b: [0, 40], c: [40, 0], d: [-40, 0], e: [0, -40], f: [40, 0], g: [0, 40] }[m.pos] || [0, 30];
  nextBtn.querySelector('.nin').animate([{ transform: `translate(${off[0]}px,${off[1]}px) scale(.92)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 650, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'both' });
  if (!seen.has(d.id)) { seen.add(d.id); recap(d, m); }
}
function hideNext() { nextFor = null; nextBtn.classList.remove('show'); nextBtn.hidden = true; document.documentElement.classList.remove('endnext'); }
nextBtn.addEventListener('click', () => {
  const r = nextBtn.querySelector('.arw').getBoundingClientRect();
  go(cur + 1, { from: { x: r.left + r.width / 2, y: r.top + r.height / 2 } });
});
prevBtn.addEventListener('click', () => go(cur - 1, { p: 1, back: true }));
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  if ((e.key === 'ArrowRight' || e.key === 'Enter') && !nextBtn.hidden && !document.querySelector('.map:not([hidden])')) { e.preventDefault(); nextBtn.click(); }
});

// ------------------------------------------------------------------------------------------------- the recap tray
function anchorOf(d) {
  if (d.id === 'trial') { const r = $('#cv-tr').getBoundingClientRect(); return { x: r.left + r.width * 0.6, y: r.top + r.height * 0.4 }; }
  if (chapters[d.id] && chapters[d.id].anchor) return chapters[d.id].anchor();
  return { x: innerWidth / 2, y: innerHeight * 0.42 };
}
function addTrayGlyph(id, m) {
  const b = document.createElement('button'); b.className = 'tg new'; b.type = 'button'; b.dataset.deck = id; b.title = m.lab; b.setAttribute('aria-label', m.lab + ' (go back to it)');
  b.innerHTML = GL[m.g]; b.addEventListener('click', () => go(ids.indexOf(id), { p: 1, back: ids.indexOf(id) < cur }));
  const order = Object.keys(META); const after = [...tray.children].find((x) => order.indexOf(x.dataset.deck) > order.indexOf(id));
  tray.insertBefore(b, after || null); setTimeout(() => b.classList.remove('new'), 1600); return b;
}
function flyTo(svgHTML, label, from, toRect, { dur = 1000, keep = false, done } = {}) {
  const g = document.createElement('div'); g.className = 'fg'; g.innerHTML = svgHTML; fly.appendChild(g);
  const t = document.createElement('div'); t.className = 'fl2'; t.textContent = label; if (label) fly.appendChild(t);
  const tx = toRect.left + toRect.width / 2 - 17, ty = toRect.top + toRect.height / 2 - 17, fx = from.x - 17, fy = from.y - 17;
  const mx = (fx + tx) / 2 + (tx > fx ? -60 : 60), my = Math.min(fy, ty) - 80;      // a short arc
  const a = g.animate([
    { transform: `translate(${fx}px,${fy}px) scale(2.4)`, opacity: 0 },
    { transform: `translate(${fx}px,${fy}px) scale(2.1)`, opacity: 1, offset: 0.18 },
    { transform: `translate(${mx}px,${my}px) scale(1.5)`, opacity: 1, offset: 0.6 },
    { transform: `translate(${tx}px,${ty}px) scale(1)`, opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
  if (label) t.animate([{ transform: `translate(${fx - 10}px,${fy + 34}px)`, opacity: 0 }, { transform: `translate(${fx - 10}px,${fy + 30}px)`, opacity: 1, offset: 0.2 },
    { transform: `translate(${fx - 10}px,${fy + 26}px)`, opacity: 1, offset: 0.55 }, { transform: `translate(${fx - 10}px,${fy + 20}px)`, opacity: 0 }], { duration: dur * 1.2, fill: 'forwards' });
  a.finished.then(() => { done && done(); if (!keep) { g.remove(); t.remove(); } }).catch(() => { g.remove(); t.remove(); });
  return g;
}
function recap(d, m) {
  const from = anchorOf(d);
  // a placeholder slot first, so the glyph has somewhere to land
  const slot = addTrayGlyph(d.id, m); slot.style.visibility = 'hidden';
  requestAnimationFrame(() => flyTo(GL[m.g], m.lab, from, slot.getBoundingClientRect(), { dur: 1100, done: () => { slot.style.visibility = ''; slot.classList.add('new'); setTimeout(() => slot.classList.remove('new'), 1400); } }));
}
// the take-home: the two findings collected earlier fly into their places in the circuit
let assembled = false;
function circuitAssembly(p) {
  if (p < 0.24) { assembled = false; return; }
  if (assembled || p > 0.5) return; assembled = true;
  const ch = chapters['ch-circuit']; if (!ch || !ch.slots) return; const S = ch.slots();
  for (const [g, key] of [['flit', 'it'], ['s1pt', 'pt']]) {
    const src = tray.querySelector(`.tg[data-deck="${g === 'flit' ? 'ch-flmo' : 'ch-s1oro'}"]`); if (!src) continue;
    const r = src.getBoundingClientRect(), to = S[key];
    flyTo(GL[g], '', { x: r.left + r.width / 2, y: r.top + r.height / 2 }, { left: to.x - 17, top: to.y - 17, width: 34, height: 34 }, { dur: 1050 });
  }
}

// ------------------------------------------------------------------------------------------------- moving between decks
function go(i, { from, p = 0, back = false } = {}) {
  if (busy || i < 0 || i >= decks.length) return;
  if (i === cur) { setProg(decks[i], p); kick(); return; }
  busy = true; hideNext(); prevBtn.hidden = true; stopPlay();
  const a = decks[cur], b = decks[i];
  b.classList.add('on'); setProg(b, p); cur = i; deckUpdate(b, performance.now());
  const x = from ? from.x : innerWidth / 2, y = from ? from.y : (back ? 0 : innerHeight);
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20;
  b.style.zIndex = 3; a.style.zIndex = 2;
  const ease = 'cubic-bezier(.7,0,.2,1)', dur = 900;
  let anB;
  try {
    anB = b.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }], { duration: dur, easing: ease });
    a.animate([{ transform: 'none', opacity: 1, filter: 'brightness(1)' }, { transform: `scale(${back ? 1.06 : 0.9})`, opacity: 0.2, filter: 'brightness(.6)' }], { duration: dur, easing: ease });
  } catch (e) { anB = null; }
  const end = () => {
    a.classList.remove('on'); a.style.zIndex = b.style.zIndex = ''; busy = false;
    sc(b).focus({ preventScroll: true }); history.replaceState(null, '', '#' + b.id); kick();
  };
  if (anB) anB.finished.then(end).catch(end); else end();
  kick();
}
window.__decks = {
  go: (id, p = 0) => { const i = ids.indexOf(id); if (i >= 0) go(i, { p, back: i < cur }); },
  goEl: (el) => { const d = el.closest('.deck'); const i = ids.indexOf(d.id); const into = () => { const s = sc(d); s.scrollTop = el.offsetTop - 70; }; if (i === cur) { sc(d).scrollTo({ top: el.offsetTop - 70, behavior: 'smooth' }); } else { go(i, { back: i < cur }); setTimeout(into, 950); } },
};
$('.top .brand').addEventListener('click', (e) => { e.preventDefault(); window.__decks.go('dive', 0); });

// ------------------------------------------------------------------------------------------------- trial controls
const tv = $('#trial');
for (const b of $$('#trial .chip')) b.addEventListener('click', () => { stopPlay(); sc(tv).scrollTo({ top: pOfHold(trialView.TL, b.dataset.go) * (sc(tv).scrollHeight - sc(tv).clientHeight), behavior: 'smooth' }); });
const playBtn = $('#play');
function stepPlay(now) {
  if (decks[cur] !== tv) { stopPlay(); return; }
  const dt = Math.min(0.05, (now - (stepPlay.last || now)) / 1000); stepPlay.last = now;
  const p = prog(tv), { s } = tAt(trialView.TL, p), U = trialView.TL.U;
  const np = p + (s.kind === 'hold' ? 0.75 : 0.5) * dt / U;
  if (np >= 0.999) { setProg(tv, 1); stopPlay(); return; }
  setProg(tv, np);
}
function startPlay() { if (prog(tv) > 0.995) setProg(tv, 0); playing = true; stepPlay.last = 0; playBtn.classList.add('on'); playBtn.setAttribute('aria-label', 'Pause'); kick(); }
function stopPlay() { if (!playing) return; playing = false; playBtn.classList.remove('on'); playBtn.setAttribute('aria-label', 'Play the trial'); }
playBtn.addEventListener('click', () => (playing ? stopPlay() : startPlay()));
for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, (e) => { if (playing && !(e.target && e.target.closest && e.target.closest('#play'))) stopPlay(); }, { passive: true });

// ------------------------------------------------------------------------------------------------- full screen
const fsBtn = $('#fsbtn'), root = document.documentElement;
const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
if (document.fullscreenEnabled || document.webkitFullscreenEnabled) {
  fsBtn.hidden = false;
  fsBtn.addEventListener('click', async () => {
    try {
      if (fsOn()) await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());
      else await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen());
    } catch (e) { console.warn('full screen refused', e); }
  });
  const onfs = () => { root.classList.toggle('isfs', !!fsOn()); fsBtn.setAttribute('aria-label', fsOn() ? 'Leave full screen' : 'Full screen'); setTimeout(() => dispatchEvent(new Event('resize')), 60); };
  document.addEventListener('fullscreenchange', onfs); document.addEventListener('webkitfullscreenchange', onfs);
}

// ------------------------------------------------------------------------------------------------- poster map + copy email
try { const N = await import('./nav.js?v=7'); N.build(); } catch (e) { console.warn('nav', e); }
const copy = $('#copy');
if (copy) copy.addEventListener('click', async () => {
  const t = $('#mail').textContent.trim();
  try { await navigator.clipboard.writeText(t); copy.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('#mail')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = 'Selected: press copy'; }
  setTimeout(() => (copy.textContent = 'Copy email'), 2200);
});

// open the deck named in the address, if any
{ const h = location.hash.slice(1), i = ids.indexOf(h); if (i > 0) { decks[0].classList.remove('on'); decks[i].classList.add('on'); cur = i; } }
sc(decks[cur]).focus({ preventScroll: true });
kick();
