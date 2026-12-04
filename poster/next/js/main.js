// Poster companion v2 (CAREER·8, 2026-12-03): scroll engine, the zoom-out HUD, the trial, chapter wiring.
import { FieldPainter, CamSheets, loadImage } from './field.js';
import { Trial, pOfHold, tAt } from './trial.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const M = 'media/';

const getJSON = (u) => fetch(M + u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const [trial, win, camsMeta] = await Promise.all([getJSON('trial.json'), getJSON('window.json'), getJSON('cams.json')]);
const [fieldImg, windowImg] = await Promise.all([loadImage(M + 'field.webp'), loadImage(M + 'window.webp')]);
document.body.classList.add('ready');

const painter = new FieldPainter(fieldImg, trial);
const fieldCanvas = document.createElement('canvas'); fieldCanvas.width = fieldCanvas.height = 512;
const fctx = fieldCanvas.getContext('2d');

const cams = new CamSheets(camsMeta, M);
const trialView = new Trial($('#trial'), { trial, fieldImg, cams });
cams.load(() => trialView.draw(trialView.t, true));

// ------------------------------------------------------------------------------------------------- the zoom-out
let dive = null;
try {
  const mod = await import('./dive.js');
  dive = await mod.createDive({ canvas: $('#gl'), fieldCanvas, win, windowImg });
} catch (e) {
  console.warn('3D view unavailable, showing the flat view', e);
  document.body.classList.add('no3d');
}
const flat = $('#flat'), flatCtx = flat.getContext('2d');

const cue = $('#dive .cue'), caps = $$('#dive .dcap'), dots = $$('#dive .rail li'), intro = $('#dive .intro'), scaleEl = $('#dive .scale'), scaleBar = $('#dive .scale i'), scaleLab = $('#dive .scale b');
function niceScale(mmPerPx) {
  const opts = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 50];
  let best = opts[0]; for (const o of opts) if (o / mmPerPx <= 150) best = o;
  return best;
}
function hud(p, info) {
  intro.style.opacity = 1 - ss(0.025, 0.075, p);
  intro.style.transform = `translateY(${-30 * ss(0.02, 0.08, p)}px)`;
  cue.style.opacity = 1 - ss(0.015, 0.05, p);
  for (const c of caps) { const a = +c.dataset.a, b = +c.dataset.b; c.classList.toggle('on', p >= a && p < b); }
  const stage = [0.17, 0.30, 0.5, 0.66, 0.82].filter((x) => p >= x).length;
  dots.forEach((d, i) => d.classList.toggle('on', i <= stage));
  if (info && info.mmPerPx > 0) {
    const L = niceScale(info.mmPerPx); scaleEl.classList.add('on');
    scaleBar.style.width = (L / info.mmPerPx).toFixed(1) + 'px';
    scaleLab.textContent = L < 1 ? Math.round(L * 1000) + ' µm' : L + ' mm';
  } else scaleEl.classList.remove('on');
}
function flatView(p) {           // no WebGL: the field, then this mouse's window with the field's square
  const r = flat.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  if (flat.width !== Math.round(r.width * dpr)) { flat.width = Math.round(r.width * dpr); flat.height = Math.round(r.height * dpr); }
  const W = flat.width, H = flat.height, c = flatCtx; c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H);
  const k = ss(0.15, 0.45, p), S = Math.min(W, H) * 0.86, x = (W - S) / 2, y = (H - S) / 2;
  c.globalAlpha = 1 - k; c.drawImage(fieldCanvas, x, y, S, S);
  c.globalAlpha = k; c.drawImage(windowImg, x, y, S, S); c.globalAlpha = 1;
}

// ------------------------------------------------------------------------------------------------- scroll engine
const dv = $('#dive'), tv = $('#trial');
const prog = (el) => { const r = el.getBoundingClientRect(), h = r.height - innerHeight; return h > 0 ? clamp(-r.top / h, 0, 1) : 0; };
const near = (el, m = 80) => { const r = el.getBoundingClientRect(); return r.bottom > -m && r.top < innerHeight + m; };
let raf = 0, playing = false, lastNow = 0;

function frame(now) {
  raf = 0;
  let again = false;
  if (near(dv)) {
    const p = prog(dv);
    const tl = ((now / 1000) % 8) - 2.5;                  // the trial's 8 s, looping at real speed
    fctx.clearRect(0, 0, 512, 512); painter.paint(fctx, tl, { size: 512, others: 0.14 });
    if (dive) hud(p, dive.render(p, now)); else { hud(p, null); flatView(p); }
    again = true;
  }
  if (playing) { stepPlay(now); again = true; }
  if (near(tv)) trialView.update(prog(tv));
  for (const ch of chapters) if (near(ch.el)) ch.update(prog(ch.el));
  if (again && !document.hidden) raf = requestAnimationFrame(frame);
  lastNow = now;
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
addEventListener('scroll', kick, { passive: true });
addEventListener('resize', () => { dive && dive.resize(); trialView.layout(); kick(); });
document.addEventListener('visibilitychange', kick);

// ------------------------------------------------------------------------------------------------- trial controls
const scrollTop = (el, p) => { const r = el.getBoundingClientRect(); return scrollY + r.top + p * (r.height - innerHeight); };
for (const b of $$('#trial .chip')) b.addEventListener('click', () => { stopPlay(); scrollTo({ top: scrollTop(tv, pOfHold(trialView.TL, b.dataset.go)), behavior: 'smooth' }); });
const playBtn = $('#play');
function stepPlay(now) {
  const dt = Math.min(0.05, (now - (stepPlay.last || now)) / 1000); stepPlay.last = now;
  const p = prog(tv), { s } = tAt(trialView.TL, p), U = trialView.TL.U;
  const rate = s.kind === 'hold' ? 0.75 : 0.5;            // half speed through the trial; a short pause at each moment
  const np = p + rate * dt / U;
  if (np >= 0.999) { stopPlay(); return; }
  scrollTo({ top: scrollTop(tv, np), behavior: 'instant' });
}
function startPlay() {
  const r = tv.getBoundingClientRect();
  if (r.top > 2 || prog(tv) > 0.995) scrollTo({ top: scrollTop(tv, prog(tv) > 0.995 ? 0 : Math.max(0, prog(tv))), behavior: 'instant' });
  playing = true; stepPlay.last = 0; playBtn.classList.add('on'); playBtn.setAttribute('aria-label', 'Pause'); kick();
}
function stopPlay() { playing = false; playBtn.classList.remove('on'); playBtn.setAttribute('aria-label', 'Play the trial'); }
playBtn.addEventListener('click', () => (playing ? stopPlay() : startPlay()));
for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, (e) => { if (playing && !(e.target && e.target.closest && e.target.closest('#play'))) stopPlay(); }, { passive: true });

// ------------------------------------------------------------------------------------------------- chapters
// Each data chapter registers {el, update(p)} (charts.js); loaded after the opener so the first screen comes first.
const chapters = [];
try { const C = await import('./charts.js'); for (const ch of await C.build()) chapters.push(ch); } catch (e) { console.warn('charts', e); }

// poster map + copy email
try { const N = await import('./nav.js'); N.build(); } catch (e) { console.warn('nav', e); }
const copy = $('#copy');
if (copy) copy.addEventListener('click', async () => {
  const t = $('#mail').textContent.trim();
  try { await navigator.clipboard.writeText(t); copy.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('#mail')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = 'Selected: press copy'; }
  setTimeout(() => (copy.textContent = 'Copy email'), 2200);
});
kick();
