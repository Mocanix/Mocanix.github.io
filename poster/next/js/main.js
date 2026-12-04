// Poster companion v2 (CAREER·8, 2026-12-03; Mo 21:04: "optimize this to work WITH the poster"). The page follows the poster:
// eight stops, A to H, in the poster's reading order, each with the same red letter on the printed poster. Each deck carries
// only the words a judge can take in while listening to Mo (budget per stop in media/poster.json). A deck ends on its question,
// full screen; tapping it zooms out onto the real poster, lights the next stop, and zooms into it. The page itself never scrolls
// (each deck scrolls inside itself), so Safari's toolbar never jumps. A tray at the top collects one glyph per stop seen.
import { FieldPainter, CamSheets, loadImage } from './field.js?v=9';
import { Trial, pOfHold, tAt } from './trial.js?v=4';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const M = 'media/';

const getJSON = (u) => fetch(M + u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const [trial, win, camsMeta, FLD, PJ] = await Promise.all([getJSON('trial.json'), getJSON('window.json'), getJSON('cams.json'), getJSON('fields.json'), getJSON('poster.json')]);
const [fieldImg, windowImg, mainImg, mainData] = await Promise.all([loadImage(M + 'field.webp'), loadImage(M + 'window_tissue.webp'), loadImage(M + FLD.main.img), getJSON(FLD.main.data)]);
win.field = FLD.main.corners;                                  // the opening field (fields.py): its own Tessera placement
document.body.classList.add('ready');

const painter = new FieldPainter(mainImg, mainData);           // the zoom-out's field, its own neurons and trial
const fieldCanvas = document.createElement('canvas'); fieldCanvas.width = fieldCanvas.height = 512;
const fctx = fieldCanvas.getContext('2d');
const cams = new CamSheets(camsMeta, M);
const trialView = new Trial($('#trial'), { trial, fieldImg, cams });
cams.load(() => trialView.draw(trialView.t, true));

// ------------------------------------------------------------------------------------------------- stop C: the zoom-out
let dive = null;
try { const mod = await import('./dive.js?v=8'); dive = await mod.createDive({ canvas: $('#gl'), fieldCanvas, win, windowImg }); }
catch (e) { console.warn('3D view unavailable, showing the flat view', e); document.body.classList.add('no3d'); }
const surf = [];
if (dive) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  surf.push({ painter, cv, ctx: cv.getContext('2d'), size: 512, idx: dive.addField(FLD.main.corners, cv, 8) });
  (async () => {
    for (const [k, e] of FLD.extras.entries()) {
      try {
        const [im, dd] = await Promise.all([loadImage(M + e.img), getJSON(e.data)]);
        const c2 = document.createElement('canvas'); c2.width = c2.height = 256;
        surf.push({ painter: new FieldPainter(im, dd), cv: c2, ctx: c2.getContext('2d'), size: 256, idx: dive.addField(e.corners, c2, k) }); try { kick(); } catch (_) { /* the frame loop is not set up yet; it draws the field when it starts */ }
      } catch (err) { console.warn('field', e.tag, err); }
    }
  })();
}
let frameNo = 0;
const flat = $('#flat'), flatCtx = flat.getContext('2d');
const cue = $('#dive .cue'), caps = $$('#dive .dcap'), dots = $$('#dive .rail li'), scaleEl = $('#dive .scale'), scaleBar = $('#dive .scale i'), scaleLab = $('#dive .scale b');
function niceScale(mmPerPx) { const o = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 50]; let b = o[0]; for (const v of o) if (v / mmPerPx <= 150) b = v; return b; }
function hud(p, info) {
  if (cue) cue.style.opacity = 1 - ss(0.015, 0.05, p);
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
try { const C = await import('./charts.js?v=19'); for (const ch of await C.build()) chapters[ch.el.id] = ch; } catch (e) { console.warn('charts', e); }

// ------------------------------------------------------------------------------------------------- decks and stops
const decks = $$('#decks > .deck'), ids = decks.map((d) => d.id);
const STOP = {}; for (const s of PJ.stops) STOP[s.deck] = s;
const sc = (d) => d.querySelector('.scroller');
const prog = (d) => { const s = sc(d), h = s.scrollHeight - s.clientHeight; return h > 0 ? clamp(s.scrollTop / h, 0, 1) : 0; };
const setProg = (d, p) => { const s = sc(d); s.scrollTop = p * (s.scrollHeight - s.clientHeight); };
const ST = '#aab3be', FLC = '#E0722A', S1C = '#5d9be0', ITC = '#00BFBF', PTC = '#BF00BF', CDC = '#E0473F', HL = '#D93A3A';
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
// each stop ends on a question that opens the next one (where it lands on the screen changes), and leaves a glyph in the tray
const META = {
  'ch-question': { q: 'So what does the mouse actually do?', v: 'v-cl', g: 'minus', lab: 'Expected touch, subtracted' },
  'trial': { q: 'Where are these neurons?', v: 'v-tr', g: 'trial', lab: 'Each bite: FLMo climbs, S1Oro stays flat' },
  'dive': { q: 'Which touch neurons go quiet?', v: 'v-bl', g: 'field', lab: 'Every field in this mouse' },
  'ch-s1oro': { q: 'What *happens* in motor cortex during this sensory input?', v: 'v-c', g: 's1pt', lab: 'S1Oro PT fall and stay down' },   // Mo 21:17
  'ch-flmo': { q: 'Does every mouse show it?', v: 'v-br', g: 'flit', lab: 'FLMo IT rise and stay up' },
  'ch-mice': { q: 'What could link them?', v: 'v-tl', g: 'mice', lab: 'Every mouse: no overlap' },
  'ch-circuit': { q: 'How will we test it?', v: 'v-cr', g: 'cd', lab: 'A candidate corollary discharge' },
};

const prevBtn = $('#prevbtn'), tray = $('#tray'), fly = $('#fly'), stopb = $('#stopb');
const segs = $('.segs'); segs.innerHTML = ids.map(() => '<i><b></b></i>').join(''); const segB = $$('.segs b');
let cur = 0, busy = false, askFor = null, seen = new Set();
decks[0].classList.add('on');
function updateStop() {
  const s = STOP[decks[cur].id]; if (!s) return;
  stopb.querySelector('.sl').textContent = s.stop; stopb.querySelector('.st').textContent = s.title;
}

function deckUpdate(d, now) {
  const p = prog(d), id = d.id;
  if (id === 'dive') {
    const tl = ((now / 1000) % 8) - 2.5; frameNo++;
    if (p < 0.34) painter.paint(fctx, tl, { size: 512, feather: true });
    if (dive && p > 0.1 && p < 0.9) for (const f of surf) { if (f.size < 512 && frameNo % 2) continue; f.painter.paint(f.ctx, tl, { size: f.size, base: 0, blend: 'source-over', feather: 'round', gain: 1 / 30, floor: 0.5 }); dive.touch(f.idx); }
    if (dive) hud(p, dive.render(p, now)); else { hud(p, null); flatView(p); }
    return true;
  }
  if (id === 'trial') trialView.update(p);
  else if (chapters[id]) chapters[id].update(p);
  return false;
}

// ------------------------------------------------------------------------------------------------- each stop plays by itself
// Mo 21:31 / 22:01: no scrolling needed. Each stop plays at the pace of his talk at that part of the poster (talk_s in
// poster.json: A 40 s, B 50, C 40, D 70, E 45, F 30, G 35); its question comes up when it ends. Scrolling still works, to look
// back or ahead: it takes over, and play carries on from there 2 s after the hand lets go. The pause button stops it.
const DUR = {}; for (const s of PJ.stops) DUR[s.deck] = s.talk_s;
let raf = 0, playing = false, paused = false, userUntil = 0, autoLast = 0, autoTop = -1;
const ppBtn = $('#ppbtn');
function setPaused(v) { paused = v; ppBtn.classList.toggle('paused', v); ppBtn.setAttribute('aria-label', v ? 'Play' : 'Pause'); autoLast = 0; kick(); }
ppBtn.addEventListener('click', () => setPaused(!paused));
function autoStep(d, now) {
  const D = DUR[d.id]; if (!D || !META[d.id]) return false;
  const dt = autoLast ? Math.min(0.1, (now - autoLast) / 1000) : 0; autoLast = now;
  if (paused || busy || !ask.hidden || holdRes) return false;
  if (now < userUntil) return true;                                 // a hand is on it: wait, then carry on from there
  const s = sc(d), H = s.scrollHeight - s.clientHeight; if (H <= 0) return false;
  const p = s.scrollTop / H; if (p >= 0.999) return false;
  autoTop = Math.min(1, p + dt / D) * H; s.scrollTop = autoTop; return true;
}
function frame(now) {
  raf = 0;
  const d = decks[cur]; let again = deckUpdate(d, now);
  if (autoStep(d, now)) again = true;
  if (busy) again = true;
  const p = prog(d);
  segB.forEach((b, i) => { b.style.width = (i < cur ? 100 : i === cur ? p * 100 : 0) + '%'; });
  if (!busy && META[d.id] && p > 0.995) showAsk(d); else if (askFor && (busy || p < 0.93)) hideAsk();
  const showPrev = !busy && cur > 0 && p < 0.015;
  if (showPrev !== !prevBtn.hidden) { prevBtn.hidden = !showPrev; if (showPrev) { const s = STOP[ids[cur - 1]]; prevBtn.querySelector('span').textContent = 'Back to ' + (s ? s.stop + ' · ' + s.title : 'the start'); } }
  if (d.id === 'ch-circuit') circuitAssembly(p);
  if (again && !document.hidden) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
for (const d of decks) {
  const s = sc(d), hand = () => { userUntil = performance.now() + 2000; kick(); };
  s.addEventListener('scroll', () => { if (Math.abs(s.scrollTop - autoTop) > 3) userUntil = Math.max(userUntil, performance.now() + 2000); kick(); }, { passive: true });
  for (const ev of ['wheel', 'touchstart', 'touchmove', 'pointerdown']) s.addEventListener(ev, hand, { passive: true });
}
addEventListener('resize', () => { dive && dive.resize(); trialView.layout(); kick(); });
document.addEventListener('visibilitychange', kick);

// ------------------------------------------------------------------------------------------------- swiping, the way the poster moves
// The finger moves the way the poster will move to reach the next stop: next stop below on the poster = swipe up, to the right =
// swipe left, above = swipe down. You drag the question itself, or the next stop's letter, which peeks in from that edge (Mo 21:31).
const VEC = { up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0] };
const FROM = { up: 'bottom', left: 'right', down: 'top', right: 'left' };
const PI = { bottom: 'translateX(-50%)', top: 'translateX(-50%)', right: 'translateY(-50%)', left: 'translateY(-50%)' };
const centre = (r) => [r[0] + r[2] / 2, r[1] + r[3] / 2];
function dirBetween(sa, sb) {
  if (!sa || !sb) return 'up';
  const [ax, ay] = centre(sa.rect), [bx, by] = centre(sb.rect), vx = bx - ax, vy = by - ay;
  return Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'left' : 'right') : (vy > 0 ? 'up' : 'down');
}
function swipeable(el, o) {
  let st = null, acc = 0;
  const span = () => (VEC[o.dir()][0] ? innerWidth : innerHeight) * 0.24;
  const proj = (dx, dy) => { const v = VEC[o.dir()]; return dx * v[0] + dy * v[1]; };
  el.addEventListener('pointerdown', (e) => { if (!o.on() || e.button > 0) return; st = { x: e.clientX, y: e.clientY, t: performance.now(), d: 0, moved: false }; try { el.setPointerCapture(e.pointerId); } catch (_) { /* old browsers */ } el.classList.add('dragging'); });
  el.addEventListener('pointermove', (e) => { if (!st) return; const d = proj(e.clientX - st.x, e.clientY - st.y); st.d = d; if (Math.hypot(e.clientX - st.x, e.clientY - st.y) > 8) st.moved = true; o.move(d, d / span()); });
  const up = (e) => {
    if (!st) return; const { d, t, moved } = st; st = null; el.classList.remove('dragging');
    const vel = d / Math.max(1, performance.now() - t);
    if (d > span() || (vel > 0.45 && d > 28)) o.commit();
    else if (d < -80 || (vel < -0.5 && d < -36)) { o.move(0, 0, true); o.back(); }
    else { o.move(0, 0, true); if (!moved && e.target && e.target.closest && e.target.closest(o.tapSel || '.peek')) o.commit(); }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => {
    if (!o.on()) return; e.preventDefault();
    const dir = o.dir(), sideways = VEC[dir][0] !== 0, trackpadX = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    // a wheel's deltaY > 0 is a finger moving up; trackpads give sideways deltas for sideways stops; a plain mouse wheel: down = on
    const f = sideways ? (trackpadX ? (dir === 'left' ? e.deltaX : -e.deltaX) : e.deltaY) : (dir === 'up' ? e.deltaY : -e.deltaY);
    acc += f; o.move(Math.max(-90, Math.min(span(), acc * 0.6)), acc / (span() * 1.5));
    clearTimeout(el._wt); el._wt = setTimeout(() => { acc = 0; o.move(0, 0, true); }, 260);
    if (acc > span() * 1.5) { acc = 0; clearTimeout(el._wt); o.commit(); } else if (acc < -span() * 1.5) { acc = 0; clearTimeout(el._wt); o.move(0, 0, true); o.back(); }
  }, { passive: false });
}

// ------------------------------------------------------------------------------------------------- the question, full screen
const ask = $('#ask'), askIn = $('#ask .askin'), askQ = $('#ask .askq'), askPeek = $('#ask .peek');
let askDir = 'up';
function showAsk(d) {
  if (askFor === d.id) return; askFor = d.id;
  const m = META[d.id], sa = STOP[d.id], sb = STOP[ids[cur + 1]] || { stop: '', title: '' };
  askDir = dirBetween(sa, sb);
  askQ.innerHTML = m.q.split(' ').map((w) => /^\*.+\*$/.test(w) ? `<span class="w cd">${w.slice(1, -1)}</span>` : `<span class="w">${w}</span>`).join(' ');
  askPeek.querySelector('.nl').textContent = sb.stop; askPeek.querySelector('.nt').textContent = sb.title;
  askPeek.dataset.from = FROM[askDir]; askIn.style.transform = ''; askPeek.style.transform = '';
  ask.className = 'ask ' + m.v; ask.dataset.dir = askDir; ask.hidden = false;
  ask.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 460, fill: 'both' });
  [...askQ.querySelectorAll('.w')].forEach((w, k) => w.animate([{ opacity: 0, transform: 'translateY(.5em) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 180 + k * 70, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'both' }));
  const v = VEC[askDir], pi = PI[askPeek.dataset.from];
  askPeek.animate([{ transform: `${pi} translate(${-v[0] * 140}px,${-v[1] * 140}px)`, opacity: 0 }, { transform: pi, opacity: 1 }], { duration: 700, delay: 300 + m.q.split(' ').length * 70, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' });
  document.documentElement.classList.add('asking');
  if (!seen.has(d.id)) { seen.add(d.id); recap(d, m); }
}
function hideAsk() { if (!askFor) return; askFor = null; ask.hidden = true; document.documentElement.classList.remove('asking'); }
swipeable(ask, {
  on: () => !ask.hidden && !busy, dir: () => askDir,
  move: (d, f, snap) => {
    const v = VEC[askDir], k = Math.max(-90, d), pi = PI[askPeek.dataset.from];
    if (snap) {
      askIn.animate([{ transform: askIn.style.transform || 'none' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.2,1)' });
      askPeek.animate([{ transform: askPeek.style.transform || pi }, { transform: pi }], { duration: 320, easing: 'cubic-bezier(.2,.9,.2,1)' });
      askIn.style.transform = ''; askPeek.style.transform = ''; return;
    }
    askIn.style.transform = `translate(${v[0] * k * 0.5}px,${v[1] * k * 0.5}px)`; askIn.style.opacity = String(1 - clamp(f, 0, 1) * 0.35);
    askPeek.style.transform = `${pi} translate(${v[0] * k}px,${v[1] * k}px) scale(${1 + clamp(f, 0, 1) * 0.12})`;
  },
  commit: () => {
    const v = VEC[askDir], pi = PI[askPeek.dataset.from];
    askIn.animate([{ transform: askIn.style.transform || 'none', opacity: askIn.style.opacity || 1 }, { transform: `translate(${v[0] * innerWidth * 0.6}px,${v[1] * innerHeight * 0.6}px)`, opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    askPeek.animate([{ transform: askPeek.style.transform || pi }, { transform: `${pi} translate(${v[0] * innerWidth * 0.35}px,${v[1] * innerHeight * 0.35}px) scale(1.25)`, opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => { askIn.getAnimations().forEach((a) => a.cancel()); askPeek.getAnimations().forEach((a) => a.cancel()); askIn.style.transform = ''; askIn.style.opacity = ''; askPeek.style.transform = ''; go(cur + 1); }, 240);
  },
  back: () => { hideAsk(); setProg(decks[cur], Math.max(0, prog(decks[cur]) - 0.07)); kick(); },
});
addEventListener('keydown', (e) => {
  const fwd = ['ArrowDown', 'ArrowRight', 'Enter', ' ', 'PageDown'].includes(e.key), bk = ['ArrowUp', 'ArrowLeft', 'Escape', 'PageUp'].includes(e.key);
  if (e.key === ' ' && ask.hidden && !holdRes && !busy) { e.preventDefault(); setPaused(!paused); return; }
  if (!ask.hidden && !busy) { if (fwd) { e.preventDefault(); go(cur + 1); } else if (bk) { e.preventDefault(); hideAsk(); setProg(decks[cur], Math.max(0, prog(decks[cur]) - 0.07)); } }
  else if (holdRes) { if (fwd) { e.preventDefault(); const r = holdRes; holdRes = null; r('next'); } else if (bk) { e.preventDefault(); const r = holdRes; holdRes = null; r('back'); } }
});

// ------------------------------------------------------------------------------------------------- the recap tray
function anchorOf(d) {
  if (d.id === 'trial') { const r = $('#cv-tr').getBoundingClientRect(); return { x: r.left + r.width * 0.6, y: r.top + r.height * 0.4 }; }
  if (chapters[d.id] && chapters[d.id].anchor) return chapters[d.id].anchor();
  return { x: innerWidth / 2, y: innerHeight * 0.42 };
}
function addTrayGlyph(id, m) {
  const b = document.createElement('button'); b.className = 'tg new'; b.type = 'button'; b.dataset.deck = id; b.title = m.lab; b.setAttribute('aria-label', m.lab + ' (go back to it)');
  b.innerHTML = GL[m.g]; b.addEventListener('click', () => go(ids.indexOf(id), { p: 1 }));
  const after = [...tray.children].find((x) => ids.indexOf(x.dataset.deck) > ids.indexOf(id));
  tray.insertBefore(b, after || null); setTimeout(() => b.classList.remove('new'), 1600); return b;
}
function flyTo(svgHTML, label, from, toRect, { dur = 1000, done } = {}) {
  const g = document.createElement('div'); g.className = 'fg'; g.innerHTML = svgHTML; fly.appendChild(g);
  const t = document.createElement('div'); t.className = 'fl2'; t.textContent = label; if (label) fly.appendChild(t);
  const tx = toRect.left + toRect.width / 2 - 17, ty = toRect.top + toRect.height / 2 - 17, fx = from.x - 17, fy = from.y - 17;
  const mx = (fx + tx) / 2 + (tx > fx ? -60 : 60), my = Math.min(fy, ty) - 80;
  const a = g.animate([
    { transform: `translate(${fx}px,${fy}px) scale(2.4)`, opacity: 0 }, { transform: `translate(${fx}px,${fy}px) scale(2.1)`, opacity: 1, offset: 0.18 },
    { transform: `translate(${mx}px,${my}px) scale(1.5)`, opacity: 1, offset: 0.6 }, { transform: `translate(${tx}px,${ty}px) scale(1)`, opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
  if (label) t.animate([{ transform: `translate(${fx - 10}px,${fy + 34}px)`, opacity: 0 }, { transform: `translate(${fx - 10}px,${fy + 30}px)`, opacity: 1, offset: 0.2 },
    { transform: `translate(${fx - 10}px,${fy + 26}px)`, opacity: 1, offset: 0.55 }, { transform: `translate(${fx - 10}px,${fy + 20}px)`, opacity: 0 }], { duration: dur * 1.2, fill: 'forwards' });
  a.finished.then(() => { done && done(); g.remove(); t.remove(); }).catch(() => { g.remove(); t.remove(); });
}
function recap(d, m) {
  const from = anchorOf(d), slot = addTrayGlyph(d.id, m); slot.style.visibility = 'hidden';
  requestAnimationFrame(() => flyTo(GL[m.g], m.lab, from, slot.getBoundingClientRect(), { dur: 1100, done: () => { slot.style.visibility = ''; slot.classList.add('new'); setTimeout(() => slot.classList.remove('new'), 1400); } }));
}
let assembled = false;
function circuitAssembly(p) {
  if (p < 0.24) { assembled = false; return; }
  if (assembled || p > 0.5) return; assembled = true;
  const ch = chapters['ch-circuit']; if (!ch || !ch.slots) return; const S = ch.slots();
  for (const [g, key, deck] of [['flit', 'it', 'ch-flmo'], ['s1pt', 'pt', 'ch-s1oro']]) {
    const src = tray.querySelector(`.tg[data-deck="${deck}"]`); if (!src) continue;
    const r = src.getBoundingClientRect(), to = S[key];
    flyTo(GL[g], '', { x: r.left + r.width / 2, y: r.top + r.height / 2 }, { left: to.x - 17, top: to.y - 17, width: 34, height: 34 }, { dur: 1050 });
  }
}

// ------------------------------------------------------------------------------------------------- the poster tour between stops
// Swipe once: the deck gives way to its own panel on the real poster, the view pulls back, a path runs from this stop to the
// next one, and it waits there while Mo points at the printed poster. Swipe again (the same way) to zoom into the next stop;
// the other way to go back.
const tourEl = $('#tour'), tpv = $('#tour .tpv'), tourImg = $('#tour img'), tlab = $('#tour .tlab'), tcap = $('#tour .tcap'), tpeek = $('#tour .tpeek');
const tpath = $('#tour .tpath'), tpathP = tpath.querySelector('path');
tpv.style.setProperty('--pw', PJ.w + 'px'); tpv.style.setProperty('--ph', PJ.h + 'px'); tpv.style.setProperty('--ls', '74px');
tpath.setAttribute('width', PJ.w); tpath.setAttribute('height', PJ.h); tpath.setAttribute('viewBox', `0 0 ${PJ.w} ${PJ.h}`);
tlab.innerHTML = PJ.stops.map((s) => `<b data-s="${s.stop}" style="left:${s.rect[0]}px;top:${s.rect[1]}px;width:${s.rect[2]}px;height:${s.rect[3]}px"></b><i data-s="${s.stop}" style="left:${s.rect[0]}px;top:${s.rect[1]}px">${s.stop}</i>`).join('');
let posterP = null, holdRes = null, tourDir = 'up';
const loadPoster = () => posterP || (posterP = loadImage(M + PJ.img).then((im) => { tourImg.src = im.src; return true; }).catch(() => false));
setTimeout(loadPoster, 1200);
function view(r, fill) {
  const vw = innerWidth, vh = innerHeight, s = Math.min(vw / r[2], vh / r[3]) * fill;
  return `translate(${vw / 2 - s * (r[0] + r[2] / 2)}px,${vh / 2 - s * (r[1] + r[3] / 2)}px) scale(${s})`;
}
function holdView(ra, rb) {           // wide screens: the whole poster; phones (tall): the two stops and what lies between
  if (innerWidth >= innerHeight) return [0, 0, PJ.w, PJ.h];
  const x0 = Math.min(ra[0], rb[0]), y0 = Math.min(ra[1], rb[1]), x1 = Math.max(ra[0] + ra[2], rb[0] + rb[2]), y1 = Math.max(ra[1] + ra[3], rb[1] + rb[3]);
  const m = Math.max(x1 - x0, y1 - y0) * 0.1; return [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m];
}
swipeable(tourEl, {
  on: () => !!holdRes, dir: () => tourDir, tapSel: '.tpeek, .tlab b.nx, .tlab i.nx',
  move: (d, f, snap) => {
    const v = VEC[tourDir], k = Math.max(-80, Math.min(200, d)), pi = PI[tpeek.dataset.from];
    if (snap) { tpv.style.translate = ''; tpeek.style.transform = ''; return; }
    tpv.style.translate = `${v[0] * k * 0.35}px ${v[1] * k * 0.35}px`;
    tpeek.style.transform = `${pi} translate(${v[0] * k}px,${v[1] * k}px) scale(${1 + clamp(f, 0, 1) * 0.12})`;
  },
  commit: () => { const r = holdRes; holdRes = null; tpv.style.translate = ''; tpeek.style.transform = ''; r && r('next'); },
  back: () => { const r = holdRes; holdRes = null; tpv.style.translate = ''; tpeek.style.transform = ''; r && r('back'); },
});
async function go(i, { p = 0 } = {}) {
  if (busy || i < 0 || i >= decks.length) return;
  if (i === cur) { setProg(decks[i], p); kick(); return; }
  busy = true; hideAsk(); prevBtn.hidden = true; stopPlay();
  const a = decks[cur], b = decks[i], sa = STOP[a.id], sb = STOP[b.id], hold = i === cur + 1;
  const ok = await Promise.race([loadPoster(), new Promise((r) => setTimeout(() => r(false), 1500))]);
  const done = (d) => { busy = false; autoLast = 0; userUntil = 0; autoTop = -1; if (paused) setPaused(false); sc(d).focus({ preventScroll: true }); history.replaceState(null, '', '#' + d.id); kick(); };
  if (!ok || !sa || !sb || !tourImg.complete) {                      // no poster yet: a plain cross-fade
    b.classList.add('on'); setProg(b, p); b.style.zIndex = 3; a.style.zIndex = 2; cur = i; updateStop(); kick();
    await b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 }).finished.catch(() => {});
    a.classList.remove('on'); a.style.zIndex = b.style.zIndex = ''; done(b); return;
  }
  const ease = 'cubic-bezier(.65,0,.25,1)', HV = hold ? holdView(sa.rect, sb.rect) : [0, 0, PJ.w, PJ.h];
  tourDir = dirBetween(sa, sb);
  for (const x of tlab.children) x.classList.remove('cur', 'nx');
  tlab.querySelectorAll(`[data-s="${sa.stop}"]`).forEach((x) => x.classList.add('cur')); tlab.querySelectorAll(`[data-s="${sb.stop}"]`).forEach((x) => x.classList.add('nx'));
  const hl = tlab.querySelector(`b[data-s="${sb.stop}"]`);
  const [ax, ay] = centre(sa.rect), [bx, by] = centre(sb.rect), L = Math.hypot(bx - ax, by - ay) || 1;
  const mx = (ax + bx) / 2 + (by - ay) / L * L * 0.16, my = (ay + by) / 2 - (bx - ax) / L * L * 0.16;
  tpathP.setAttribute('d', `M${ax},${ay} Q${mx},${my} ${bx},${by}`); tpathP.style.strokeWidth = '9';
  const PL = tpathP.getTotalLength(); tpathP.style.strokeDasharray = `${PL}`; tpathP.style.strokeDashoffset = `${PL}`;
  tcap.querySelector('.tk').textContent = 'On the poster'; tcap.querySelector('.tt').textContent = `${sa.stop}  \u2192  ${sb.stop}`;
  tpv.style.transform = view(sa.rect, 1.0); tpv.style.translate = ''; tourEl.hidden = false;
  // 1. the deck gives way to its own panel on the poster
  a.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 280, fill: 'forwards' });
  await tourEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, fill: 'forwards' }).finished.catch(() => {});
  a.classList.remove('on'); a.getAnimations().forEach((x) => x.cancel());
  // 2. pull back; the path runs to the next stop, which lights up
  await tpv.animate([{ transform: view(sa.rect, 1.0) }, { transform: view(HV, 0.92) }], { duration: 780, easing: ease, fill: 'forwards' }).finished.catch(() => {});
  tpv.style.transform = view(HV, 0.92); tpv.getAnimations().forEach((x) => x.cancel());
  tpathP.animate([{ strokeDashoffset: PL }, { strokeDashoffset: 0 }], { duration: 650, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
  if (hl) hl.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.4, offset: 0.6 }, { opacity: 1 }], { duration: 1300, delay: 420, iterations: hold ? Infinity : 1, fill: 'forwards' });
  tcap.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 200, fill: 'forwards' });
  let res = 'next';
  if (hold) {                         // 3. wait here: this is when Mo points at the printed poster
    tpeek.querySelector('.nl').textContent = sb.stop; tpeek.querySelector('.nt').textContent = sb.title;
    tpeek.dataset.from = FROM[tourDir]; tpeek.style.transform = ''; tourEl.dataset.dir = tourDir;
    tourEl.classList.add('holding');
    const v = VEC[tourDir], pi = PI[tpeek.dataset.from];
    tpeek.animate([{ transform: `${pi} translate(${-v[0] * 140}px,${-v[1] * 140}px)`, opacity: 0 }, { transform: pi, opacity: 1 }], { duration: 650, delay: 500, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' });
    res = await new Promise((r) => { holdRes = r; });
    tourEl.classList.remove('holding');
  } else await new Promise((r) => setTimeout(r, 380));
  const target = res === 'back' ? a : b, tr = res === 'back' ? sa : sb;
  // 4. zoom into the stop (the next one, or back into this one)
  target.classList.add('on'); setProg(target, res === 'back' ? 1 : p);
  if (res !== 'back') { cur = i; updateStop(); }
  kick();
  tcap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
  await tpv.animate([{ transform: view(HV, 0.92) }, { transform: view(tr.rect, 1.0) }], { duration: 760, easing: ease, fill: 'forwards' }).finished.catch(() => {});
  // 5. the deck rises out of its panel
  target.animate([{ opacity: 0, transform: 'scale(1.05)' }, { opacity: 1, transform: 'none' }], { duration: 440, easing: 'ease-out' });
  await tourEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' }).finished.catch(() => {});
  tourEl.hidden = true; [tourEl, tpv, tcap, tpathP, tpeek, ...tlab.children].forEach((e) => e.getAnimations().forEach((x) => x.cancel()));
  done(target);
}
window.__decks = {
  go: (id, p = 0) => { const i = ids.indexOf(id); if (i >= 0) go(i, { p }); },
  goEl: (el) => { const d = el.closest('.deck'), i = ids.indexOf(d.id); if (i === cur) sc(d).scrollTo({ top: el.offsetTop - 70, behavior: 'smooth' }); else go(i).then(() => { sc(d).scrollTop = el.offsetTop - 70; }); },
  stops: PJ, current: () => ids[cur],
};
prevBtn.addEventListener('click', () => go(cur - 1, { p: 1 }));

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

// ------------------------------------------------------------------------------------------------- iPhone Safari
// iPhone Safari gives pages no full-screen. What it does do: a real swipe that scrolls the page hides its bars, and with the
// page never scrolling after that (every deck scrolls inside itself), they stay hidden. So on iPhone the page opens on a title
// screen that asks for one swipe up.
{
  const iPhone = /iPhone|iPod/.test(navigator.userAgent) && !(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  if (iPhone && !standalone) {
    const stt = $('#starter'); document.documentElement.classList.add('iosbar'); stt.hidden = false; setPaused(true);
    const off = () => {
      if (scrollY < 20) return; removeEventListener('scroll', off); setPaused(false);
      stt.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-50px)' }], { duration: 420, easing: 'ease-in', fill: 'forwards' }).finished.then(() => stt.remove()).catch(() => stt.remove());
      setTimeout(() => dispatchEvent(new Event('resize')), 450);
    };
    addEventListener('scroll', off, { passive: true });
  }
}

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
try { const N = await import('./nav.js?v=8'); N.build(); } catch (e) { console.warn('nav', e); }
stopb.addEventListener('click', () => $('#mapbtn').click());
const copy = $('#copy');
if (copy) copy.addEventListener('click', async () => {
  const t = $('#mail').textContent.trim();
  try { await navigator.clipboard.writeText(t); copy.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('#mail')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = 'Selected: press copy'; }
  setTimeout(() => (copy.textContent = 'Copy email'), 2200);
});

{ const h = location.hash.slice(1), i = ids.indexOf(h); if (i > 0) { decks[0].classList.remove('on'); decks[i].classList.add('on'); cur = i; } }
updateStop(); sc(decks[cur]).focus({ preventScroll: true });
kick();
