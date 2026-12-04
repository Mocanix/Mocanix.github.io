// Poster companion v2 (CAREER·8, 2026-12-03; Mo 21:04: "optimize this to work WITH the poster"). The page follows the poster:
// eight stops, A to H, in the poster's reading order, each with the same red letter on the printed poster. Each deck carries
// only the words a judge can take in while listening to Mo (budget per stop in media/poster.json). A deck ends on its question,
// full screen; tapping it zooms out onto the real poster, lights the next stop, and zooms into it. The page itself never scrolls
// (each deck scrolls inside itself), so Safari's toolbar never jumps. A tray at the top collects one glyph per stop seen.
import { FieldPainter, CamSheets, loadImage } from './field.js?v=8';
import { Trial, pOfHold, tAt } from './trial.js';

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
        surf.push({ painter: new FieldPainter(im, dd), cv: c2, ctx: c2.getContext('2d'), size: 256, idx: dive.addField(e.corners, c2, k) }); kick();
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
try { const C = await import('./charts.js?v=8'); for (const ch of await C.build()) chapters[ch.el.id] = ch; } catch (e) { console.warn('charts', e); }

// ------------------------------------------------------------------------------------------------- decks and stops
const decks = $$('#decks > .deck'), ids = decks.map((d) => d.id);
const STOP = {}; for (const s of PJ.stops) STOP[s.deck] = s;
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

let raf = 0, playing = false;
function frame(now) {
  raf = 0;
  const d = decks[cur]; let again = deckUpdate(d, now);
  if (playing) { stepPlay(now); again = true; }
  if (busy) again = true;
  const p = prog(d);
  segB.forEach((b, i) => { b.style.width = (i < cur ? 100 : i === cur ? p * 100 : 0) + '%'; });
  if (!busy && META[d.id] && p > 0.965) showAsk(d); else if (askFor && (busy || p < 0.93)) hideAsk();
  const showPrev = !busy && cur > 0 && p < 0.015;
  if (showPrev !== !prevBtn.hidden) { prevBtn.hidden = !showPrev; if (showPrev) { const s = STOP[ids[cur - 1]]; prevBtn.querySelector('span').textContent = 'Back to ' + (s ? s.stop + ' · ' + s.title : 'the start'); } }
  if (d.id === 'ch-circuit') circuitAssembly(p);
  if (again && !document.hidden) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
for (const d of decks) sc(d).addEventListener('scroll', kick, { passive: true });
addEventListener('resize', () => { dive && dive.resize(); trialView.layout(); kick(); });
document.addEventListener('visibilitychange', kick);

// ------------------------------------------------------------------------------------------------- the question, full screen
const ask = $('#ask'), askQ = $('#ask .askq'), askNL = $('#ask .nl'), askNT = $('#ask .nt');
function showAsk(d) {
  if (askFor === d.id) return; askFor = d.id;
  const m = META[d.id], nx = STOP[ids[cur + 1]] || { stop: '', title: '' };
  askQ.innerHTML = m.q.split(' ').map((w) => /^\*.+\*$/.test(w) ? `<span class="w cd">${w.slice(1, -1)}</span>` : `<span class="w">${w}</span>`).join(' ');
  askNL.textContent = nx.stop; askNT.textContent = 'Next on the poster · ' + nx.title;
  ask.className = 'ask ' + m.v; ask.hidden = false;
  const gx = m.v[3] === 'l' ? '28%' : m.v[3] === 'r' ? '72%' : '50%', gy = m.v[2] === 't' ? '28%' : m.v[2] === 'b' ? '72%' : '50%';
  ask.style.setProperty('--gx', gx); ask.style.setProperty('--gy', gy);
  ask.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, fill: 'both' });
  [...askQ.querySelectorAll('.w')].forEach((w, k) => w.animate([{ opacity: 0, transform: 'translateY(.55em)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 160 + k * 75, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'both' }));
  askNL.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.18)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 640, delay: 80, fill: 'both' });
  $('#ask .askgo').animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: 260 + m.q.split(' ').length * 75, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'both' });
  document.documentElement.classList.add('asking');
  if (!seen.has(d.id)) { seen.add(d.id); recap(d, m); }
}
function hideAsk() { if (!askFor) return; askFor = null; ask.hidden = true; document.documentElement.classList.remove('asking'); }
ask.addEventListener('click', () => go(cur + 1));
ask.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(cur + 1); } });
// scrolling up on the question takes you back into the deck
ask.addEventListener('wheel', (e) => { if (e.deltaY < 0) sc(decks[cur]).scrollTop += e.deltaY; }, { passive: true });
{ let y0 = null; ask.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
  ask.addEventListener('touchmove', (e) => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; if (dy > 24) { sc(decks[cur]).scrollTop -= dy * 2; y0 = null; } }, { passive: true }); }
addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' && !ask.hidden) { e.preventDefault(); go(cur + 1); } });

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
const tourEl = $('#tour'), tpv = $('#tour .tpv'), tourImg = $('#tour img'), tlab = $('#tour .tlab'), tcap = $('#tour .tcap');
tpv.style.setProperty('--pw', PJ.w + 'px'); tpv.style.setProperty('--ph', PJ.h + 'px'); tpv.style.setProperty('--ls', '74px');
tlab.innerHTML = PJ.stops.map((s) => `<b data-s="${s.stop}" style="left:${s.rect[0]}px;top:${s.rect[1]}px;width:${s.rect[2]}px;height:${s.rect[3]}px"></b><i style="left:${s.rect[0]}px;top:${s.rect[1]}px">${s.stop}</i>`).join('');
let posterP = null;
const loadPoster = () => posterP || (posterP = loadImage(M + PJ.img).then((im) => { tourImg.src = im.src; return true; }).catch(() => false));
setTimeout(loadPoster, 1200);
function view(r, fill) {
  const vw = innerWidth, vh = innerHeight, s = Math.min(vw / r[2], vh / r[3]) * fill;
  return `translate(${vw / 2 - s * (r[0] + r[2] / 2)}px,${vh / 2 - s * (r[1] + r[3] / 2)}px) scale(${s})`;
}
tourEl.addEventListener('click', () => tourEl.getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { /* infinite or idle */ } }));
async function go(i, { p = 0 } = {}) {
  if (busy || i < 0 || i >= decks.length) return;
  if (i === cur) { setProg(decks[i], p); kick(); return; }
  busy = true; hideAsk(); prevBtn.hidden = true; stopPlay();
  const a = decks[cur], b = decks[i], sa = STOP[a.id], sb = STOP[b.id];
  const ok = await Promise.race([loadPoster(), new Promise((r) => setTimeout(() => r(false), 1500))]);
  const done = () => { busy = false; sc(b).focus({ preventScroll: true }); history.replaceState(null, '', '#' + b.id); kick(); };
  if (!ok || !sa || !sb || !tourImg.complete) {                      // no poster yet: a plain cross-fade
    b.classList.add('on'); setProg(b, p); b.style.zIndex = 3; a.style.zIndex = 2; cur = i; updateStop(); kick();
    await b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 }).finished.catch(() => {});
    a.classList.remove('on'); a.style.zIndex = b.style.zIndex = ''; done(); return;
  }
  const full = [0, 0, PJ.w, PJ.h], ease = 'cubic-bezier(.65,0,.25,1)';
  const T = { fin: 280, out: 720, hold: 560, zin: 720, fout: 320 }, total = T.out + T.hold + T.zin;
  const hl = tlab.querySelector(`b[data-s="${sb.stop}"]`);
  tcap.querySelector('b').textContent = sb.stop; tcap.querySelector('span').textContent = sb.title;
  tpv.style.transform = view(sa.rect, 1.0); tourEl.hidden = false;
  // 1. the current deck gives way to its own panel on the poster
  a.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: T.fin, fill: 'forwards' });
  await tourEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.fin, fill: 'forwards' }).finished.catch(() => {});
  a.classList.remove('on'); a.getAnimations().forEach((x) => x.cancel());
  b.classList.add('on'); setProg(b, p); cur = i; updateStop(); kick();      // the next deck waits under the poster
  // 2-4. zoom out to the whole poster, light the next stop, zoom into it
  const z = tpv.animate([
    { transform: view(sa.rect, 1.0), offset: 0, easing: ease }, { transform: view(full, 0.94), offset: T.out / total },
    { transform: view(full, 0.94), offset: (T.out + T.hold) / total, easing: ease }, { transform: view(sb.rect, 1.0), offset: 1 }], { duration: total, fill: 'forwards' });
  if (hl) hl.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0.35, offset: 0.5 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }], { duration: T.hold + T.zin * 0.5, delay: T.out * 0.75, fill: 'forwards' });
  tcap.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none', offset: 0.25 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: T.hold + T.zin, delay: T.out * 0.6, fill: 'forwards' });
  await z.finished.catch(() => {});
  // 5. the next deck rises out of its panel
  b.animate([{ opacity: 0, transform: 'scale(1.05)' }, { opacity: 1, transform: 'none' }], { duration: T.fout + 120, easing: 'ease-out' });
  await tourEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.fout, fill: 'forwards' }).finished.catch(() => {});
  tourEl.hidden = true; [tourEl, tpv, tcap, ...tlab.children].forEach((e) => e.getAnimations().forEach((x) => x.cancel()));
  done();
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
