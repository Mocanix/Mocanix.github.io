// Data chapters (CAREER·8, 2026-12-03): the poster's columns 1A, 2, 3 and 4, drawn from the poster's own arrays
// (media/chapters.json + heatmaps, written by build/data.py from threads/MAIN/poster_talk/redo/data). Every picture is a
// function of scroll position, so scrolling back up runs it backwards.
import { loadImage } from './field.js?v=9';

const C = { it: '#00BFBF', pt: '#BF00BF', fl: '#E0722A', s1: '#5d9be0', cd: '#E0473F', lick: '#E0A000', pim: '#1A9850', lift: '#D93A3A',
  ink: '#eef1f5', ink2: '#aab3be', ink3: '#6f7986', line: 'rgba(238,241,245,.12)' };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const QUICK = document.body.classList.contains('quick');   // the quick page (quick.js): no step text, the picture takes the screen

// --------------------------------------------------------------------------------------------------- chapter shell
function makeChapter({ id, h, tag, steps, first = false, intro = '' }) {
  const sec = document.createElement('section'); sec.className = 'deck ch'; sec.id = id;
  sec.innerHTML = `<div class="scroller" tabindex="-1"><div class="spacer" style="--h:${h}"><div class="stage"><canvas class="chc" aria-hidden="true"></canvas><div class="chtext"><p class="tag">${tag}</p>${
    steps.map((s) => `<div class="step" data-a="${s.a}" data-b="${s.b}"><h3>${s.t}</h3>${s.p ? `<p>${s.p}</p>` : ''}</div>`).join('')}</div>${intro}<div class="cue ccue" aria-hidden="true">Scroll<i></i></div></div></div></div>`;
  document.getElementById('decks').insertBefore(sec, document.getElementById(first ? 'trial' : 'reference'));
  const cv = sec.querySelector('canvas'), ctx = cv.getContext('2d'), st = [...sec.querySelectorAll('.step')];
  st.cue = sec.querySelector('.ccue');
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); return d; };
  let dpr = size(); addEventListener('resize', () => { dpr = size(); });
  return { sec, cv, ctx, st, get dpr() { return dpr; } };
}
function steps(st, p) { for (const s of st) s.classList.toggle('on', p >= +s.dataset.a && p < +s.dataset.b); if (st.cue) st.cue.style.opacity = 1 - ss(0.008, 0.035, p); }
// the plot area: right of the text on wide screens, above it on phones
function plotBox(W, H, d) {
  const wide = W / d >= 900;
  if (QUICK) return wide ? { x: W * 0.1, y: H * 0.15, w: W * 0.8, h: H * 0.66, wide } : { x: 40 * d, y: H * 0.15, w: W - 56 * d, h: H * 0.6, wide };
  return wide ? { x: W * 0.43, y: H * 0.16, w: W * 0.52, h: H * 0.70, wide } : { x: 46 * d, y: H * 0.115, w: W - 62 * d, h: H * 0.45, wide };
}

// --------------------------------------------------------------------------------------------------- drawing kit
function font(ctx, d, px, w = 500) { if (QUICK && ctx.canvas.width / d < 600) px *= 1.28; ctx.font = `${w} ${px * d}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`; }
function timeAxis(ctx, d, X, y, x0 = -2, x1 = 4, label = 'time from hand lift (s)', step = 1) {
  font(ctx, d, 10.5); ctx.fillStyle = C.ink3; ctx.textAlign = 'center';
  for (let s = Math.ceil(x0); s <= x1; s += step) ctx.fillText((s > 0 ? '+' : s < 0 ? '−' : '') + Math.abs(s), X(s), y + 14 * d);
  if (label) { ctx.fillText(label, X((x0 + x1) / 2), y + 30 * d); }
}
function evLines(ctx, d, X, top, bot, ev, a = 1, labels = true) {
  const L = [['lick', ev.lick, 'lick'], ['pim', ev.pim, 'pellet in mouth'], ['lift', 0, 'hand lift']];
  ctx.save(); ctx.globalAlpha = a;
  for (const [k, x, nm] of L) {
    if (x == null) continue; ctx.strokeStyle = C[k]; ctx.lineWidth = (k === 'lift' ? 2.4 : 1.6) * d; ctx.beginPath(); ctx.moveTo(X(x), top); ctx.lineTo(X(x), bot); ctx.stroke();
  }
  if (labels) {
    font(ctx, d, 10, 600); ctx.textAlign = 'left';
    let yy = top - 6 * d;
    ctx.fillStyle = C.lift; ctx.fillText('hand lift', X(0) + 4 * d, yy);
    ctx.fillStyle = C.pim; ctx.textAlign = 'right'; ctx.fillText('pellet in mouth', X(ev.pim) - 4 * d, yy);
  }
  ctx.restore();
}
function shadeWindow(ctx, d, X, top, bot, a = 1) {   // the 0.5-4 s window the poster measures
  ctx.save(); ctx.globalAlpha = 0.07 * a; ctx.fillStyle = C.ink; ctx.fillRect(X(0.5), top, X(4) - X(0.5), bot - top); ctx.restore();
}
function trace(ctx, d, X, Y, arr, t0, dt, col, lw, upTo = 99, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw * d; ctx.lineJoin = 'round'; ctx.beginPath(); let pen = false;
  for (let i = 0; i < arr.length; i++) { const t = t0 + i * dt; if (t > upTo) break; const v = arr[i]; if (v == null) { pen = false; continue; } const x = X(t), y = Y(v); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; }
  ctx.stroke(); ctx.restore();
}
function band(ctx, X, Y, m, s, t0, dt, col, a, upTo = 99) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); let n = 0;
  for (let i = 0; i < m.length; i++) { const t = t0 + i * dt; if (t > upTo) break; n = i; i ? ctx.lineTo(X(t), Y(m[i] + s[i])) : ctx.moveTo(X(t), Y(m[i] + s[i])); }
  for (let i = n; i >= 0; i--) { const t = t0 + i * dt; ctx.lineTo(X(t), Y(m[i] - s[i])); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function heat(ctx, img, x, y, w, h, rowsShown, a = 1) {
  if (!img) return; const n = img.naturalHeight, k = Math.max(0, Math.min(n, rowsShown)); if (k < 1) return;
  ctx.save(); ctx.globalAlpha = a; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, img.naturalWidth, k, x, y, w, h * k / n); ctx.restore();
}
function yTicks(ctx, d, Y, x, vals, unit = '%') {
  font(ctx, d, QUICK ? 12 : 10); ctx.fillStyle = C.ink3; ctx.textAlign = 'right';
  for (const v of vals) ctx.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + (v ? unit : ''), x - 6 * d, Y(v) + 3.5 * d);
}
function zero(ctx, d, X, Y, x0, x1) { ctx.strokeStyle = 'rgba(238,241,245,.28)'; ctx.lineWidth = d; ctx.setLineDash([3 * d, 4 * d]); ctx.beginPath(); ctx.moveTo(X(x0), Y(0)); ctx.lineTo(X(x1), Y(0)); ctx.stroke(); ctx.setLineDash([]); }
// a simple deterministic swarm: dots binned by value, spread sideways within each bin
function swarm(vals, binW) {
  const bins = new Map(), out = new Array(vals.length);
  vals.forEach((v, i) => { const b = Math.round(v / binW); const k = bins.get(b) || 0; bins.set(b, k + 1); out[i] = { v, k }; });
  return out.map(({ v, k }) => ({ v, dx: (k % 2 ? 1 : -1) * Math.ceil(k / 2) }));
}

function anchorFn(ch, fx, fy) {
  return () => { const r = ch.cv.getBoundingClientRect(), d = ch.dpr, B = plotBox(ch.cv.width, ch.cv.height, d); return { x: r.left + (B.x + B.w * fx) / d, y: r.top + (B.y + B.h * fy) / d }; };
}

// --------------------------------------------------------------------------------------------------- build
export async function build(opts = {}) {
  // opts.only: build just these chapters (the tour page needs ch-question, ch-mice, ch-circuit; MAIN·25b 12-04 for load speed)
  const use = (id) => !opts.only || opts.only.includes(id);
  const D = await fetch('media/chapters.json').then((r) => r.json());
  const img = {};
  const want = { g1: D.files.g1, g2: D.files.g2, map: 's1_map.webp' };
  for (const g in D.groups) want[g] = D.groups[g].file;
  if (use('ch-s1oro') || use('ch-flmo')) await Promise.all(Object.entries(want).map(async ([k, f]) => { try { img[k] = await loadImage('media/' + f); } catch (e) { img[k] = null; } }));
  const T0 = D.t0, DT = D.dt, G = D.groups;
  const out = [];

  // ============================================================ Poster 1 A: self-made touch (schematic, as on the poster)
  if (use('ch-question')) {
    // MAIN·25b 2026-12-04: the poster's A1 window opens the stop, goes out of focus behind the subtraction, comes back, is cut
    // coronally, turns into the page and grows down into A2 (js/a1a2.js). The subtraction traces run in 0.19..0.56.
    const ch = makeChapter({ id: 'ch-question', h: 820, tag: 'Stop A · the question', first: true, intro: `<div class="intro"><div class="wrap">
      <p class="eyebrow">Poster · 32nd Annual Neuroscience Poster Session · UTHealth Houston · 5 December 2026</p>
      <h1>Cortical <span class="cd">corollary discharge</span> circuits for coordinated dexterous movement</h1>
      <p class="by"><b>Mohanad El&#8209;Sobky</b> &amp; Hemanth Mohan · Mohan Lab, UTHealth Houston</p>
      <p class="hint">Follow along with the poster: each part here has a red letter there.</p></div></div>`, steps: [
      { a: 0.09, b: 0.2, t: 'Motor cortex <b class="fl">M1</b> sits beside touch cortex <b class="s1">S1</b>' },
      { a: 0.2, b: 0.29, t: 'Its own hands bring food to its mouth' },
      { a: 0.29, b: 0.38, t: 'The brain may send a copy: a <b class="cd">corollary discharge</b>' },
      { a: 0.38, b: 0.565, t: 'Expected touch is subtracted' },
      { a: 0.565, b: 0.665, t: 'Slice across <b class="fl">M1</b> and <b class="s1">S1</b>' },
      { a: 0.665, b: 0.775, t: 'From the side: layers' },
      { a: 0.775, b: 0.93, t: 'Two projection types: <b class="it">IT</b> and <b style="color:var(--ptp)">PT</b>' },
      { a: 0.93, b: 1.01, t: 'Which type sends the <b class="cd">copy</b>, and which receives it?' }] });
    const g = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2);
    let A12 = null; try { A12 = await (await import('./a1a2.js?v=10')).makeA1A2(); } catch (e) { console.warn('a1a2', e); }
    out.push({ el: ch.sec, update(p) {
      steps(ch.st, p); const it0 = ch.sec.querySelector('.intro'); if (it0) { it0.style.opacity = 1 - ss(0.035, 0.085, p); it0.style.transform = `translateY(${-24 * ss(0.03, 0.085, p)}px)`; }
      const { ctx, cv } = ch, d = ch.dpr, W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      const B = plotBox(W, H, d), panelW = B.w / 3.4, gapW = (B.w - 3 * panelW) / 2, top = B.y + B.h * 0.18, bh = B.h * 0.6;
      if (A12 && !ch.sec.dataset.noA12) A12.draw(ctx, d, QUICK ? (B.wide ? { x: W * 0.06, y: H * 0.12, w: W * 0.88, h: H * 0.74, wide: true } : { x: W * 0.04, y: H * 0.135, w: W * 0.92, h: H * 0.76, wide: false }) : B.wide ? { x: W * 0.4, y: H * 0.075, w: W * 0.575, h: H * 0.86, wide: true } : { ...B, h: H * 0.5 }, p);
      const ta = ss(0.19, 0.225, p) * (1 - ss(0.525, 0.56, p)); if (ta <= 0.005) return;
      ctx.save(); ctx.globalAlpha = ta;
      const q1 = ss(0.21, 0.27, p), q2 = ss(0.30, 0.36, p), q3 = ss(0.39, 0.47, p);
      const panels = [['touch arriving', C.s1, (x) => g(x, 0.5, 0.11), q1, '+'], ['expected touch (copy of the command)', C.cd, (x) => 0.86 * g(x, 0.5, 0.12), q2, '−'], ['what is left', C.s1, (x) => g(x, 0.5, 0.11) - 0.86 * g(x, 0.5, 0.12) * q3 + 0 * x, q3, '=']];
      panels.forEach(([lab, col, f, q, op], i) => {
        const x0 = B.x + i * (panelW + gapW), y0 = top + bh;
        ctx.strokeStyle = 'rgba(238,241,245,.18)'; ctx.lineWidth = d; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + panelW, y0); ctx.stroke();
        if (i === 1) { ctx.save(); ctx.globalAlpha = ta * 0.12 * q; ctx.fillStyle = C.cd; ctx.fillRect(x0 - 6 * d, top - 10 * d, panelW + 12 * d, bh + 20 * d); ctx.restore(); }
        ctx.save(); ctx.globalAlpha = ta * (i === 2 ? Math.max(0.25, q) : 1); ctx.strokeStyle = col; ctx.lineWidth = 3 * d; ctx.lineJoin = 'round'; ctx.beginPath();
        const N = 80; for (let k = 0; k <= N; k++) { const x = k / N, v = i === 2 ? (g(x, 0.5, 0.11) - 0.86 * g(x, 0.5, 0.12) * q3) : f(x) * q; const px = x0 + x * panelW, py = y0 - v * bh * 0.95; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke(); ctx.restore();
        if (i === 2 && q3 > 0) { ctx.save(); ctx.globalAlpha = ta * 0.35 * (1 - q3 * 0.6); ctx.setLineDash([4 * d, 4 * d]); ctx.strokeStyle = C.s1; ctx.lineWidth = 2 * d; ctx.beginPath(); for (let k = 0; k <= 80; k++) { const x = k / 80, px = x0 + x * panelW, py = y0 - g(x, 0.5, 0.11) * bh * 0.95; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore(); }
        font(ctx, d, B.wide ? 16 : 12.5, 600); ctx.fillStyle = i === 1 ? C.cd : C.ink2; ctx.textAlign = 'center'; ctx.globalAlpha = ta * (i === 0 ? Math.max(0.35, q1) : i === 1 ? Math.max(0.2, q2) : Math.max(0.2, q3));
        const words = lab.split(' '), lines = []; let ln = ''; for (const w of words) { if (ctx.measureText(ln + ' ' + w).width > panelW && ln) { lines.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } lines.push(ln);
        lines.forEach((l, j) => ctx.fillText(l, x0 + panelW / 2, y0 + (B.wide ? 22 + 19 * j : 18 + 15 * j) * d)); ctx.globalAlpha = ta;
        if (i > 0) { font(ctx, d, 26, 300); ctx.fillStyle = C.ink2; ctx.fillText(op, x0 - gapW / 2, top + bh * 0.62); }
      });
      font(ctx, d, 10, 600); ctx.fillStyle = C.ink3; ctx.textAlign = 'left'; ctx.fillText('SCHEMATIC, AS ON THE POSTER', B.x, top - 22 * d);
      ctx.restore();
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.85, 0.45);
  }

  // ============================================================ Poster 2 (stop D): S1Oro. One cell -> every cell -> the map -> IT vs PT
  // Mo 2026-12-03 23:42: one cell's trace draws over time like the trial video, with its heat-map row filling underneath in the
  // poster's colours; the camera pulls back and every cell does the same; the traces go, and the rows close up into the poster's
  // G2 map. Each row closes up at the moment its cell reaches its peak, so the map assembles at the rhythm of the peak times
  // (build/data.py prints them: 105 of the 122 cells peak between -0.75 and -0.25 s from hand lift, around the session's median
  // lick -0.68 s and pellet in mouth -0.36 s), and the room the rows give up is where their average (the poster's G3) then
  // draws. The one cell is the poster's G1 cell (its 95-trial average = its row in G2). Every strip is cut from s1_g2.webp,
  // the poster's own G2 pixels; the traces are the same cells' trial averages (media/s1_g2.json, whole %).
  if (use('ch-s1oro')) {
    const g1 = D.g1, it = G.s1oro_IT, pt = G.s1oro_PT;
    const C2 = await fetch('media/s1_g2.json').then((r) => r.json());
    const N = C2.n, R1 = C2.r1, LO = C2.lim[0], HI = C2.lim[1], ROWS = C2.rows, TPK = C2.pk.map((k) => T0 + k * DT), PL = D.lim.pop;
    const LUT = Array.from({ length: 256 }, (_, i) => '#' + C2.lut.slice(i * 6, i * 6 + 6));
    const vcol = (v) => LUT[Math.round(clamp((v - LO) / (HI - LO), 0, 1) * 255)];
    const TOP1 = 80;                                                 // the one cell's axis: -30 .. +80 % (it peaks at +72 %)
    const ch = makeChapter({ id: 'ch-s1oro', h: 760, tag: 'Stop D · S1Oro', steps: [
      { a: 0, b: 0.118, t: 'One <span class="s1">S1Oro</span> neuron' },
      { a: 0.118, b: 0.258, t: 'It fires as food reaches the mouth' },
      { a: 0.258, b: 0.395, t: `Now all ${N} neurons` },
      { a: 0.395, b: 0.565, t: 'They peak together, then back to baseline' },
      { a: 0.565, b: 0.80, t: '<span class="pt">PT</span> neurons fall and stay down' },
      { a: 0.80, b: 1.01, t: 'Each dot is one neuron', p: `<span class="it">IT</span> ${it.median > 0 ? '+' : '−'}${Math.abs(it.median).toFixed(1)}% · <span class="pt">PT</span> −${Math.abs(pt.median).toFixed(1)}%` }] });
    const sw = { it: swarm(it.level, 1.2), pt: swarm(pt.level, 1.2) };
    const sweep = (a, b, p) => T0 + 6 * clamp((p - a) / (b - a), 0, 1);      // a playhead: trial time at scroll position p
    const evs = [['lick', it.ev.lick], ['pim', it.ev.pim], ['lift', 0]], evName = { lick: 'lick', pim: 'pellet in mouth', lift: 'hand lift' };
    function evl(ctx, d, X, top, bot, a, upTo = 99) {               // event lines, with a halo in the page colour (the poster: white)
      ctx.save(); ctx.lineCap = 'butt';
      for (const [k, x] of evs) {
        const q = a * ss(x - 0.02, x + 0.12, upTo); if (q <= 0.01) continue; ctx.globalAlpha = q;
        ctx.strokeStyle = 'rgba(10,12,16,.6)'; ctx.lineWidth = (k === 'lift' ? 4.8 : 4) * d; ctx.beginPath(); ctx.moveTo(X(x), top); ctx.lineTo(X(x), bot); ctx.stroke();
        ctx.strokeStyle = C[k]; ctx.lineWidth = (k === 'lift' ? 2.4 : 1.7) * d; ctx.beginPath(); ctx.moveTo(X(x), top); ctx.lineTo(X(x), bot); ctx.stroke();
      }
      ctx.restore();
    }
    function cbar(ctx, x, top, bot, w, a) {                          // the poster's viridis, lim at the bottom -> top
      if (a <= 0.01 || bot - top < 2) return; ctx.save(); ctx.globalAlpha = a; const n = 64, hh = (bot - top) / n;
      for (let i = 0; i < n; i++) { ctx.fillStyle = LUT[Math.round((i + 0.5) / n * 255)]; ctx.fillRect(x, bot - (i + 1) * hh, w, hh + 0.75); }
      ctx.restore();
    }
    function cticks(ctx, d, x, top, bot, lo, hi, a) {
      if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; font(ctx, d, 10); ctx.fillStyle = C.ink3; ctx.textAlign = 'left';
      for (let v = Math.ceil(lo / 20) * 20; v <= hi; v += 20) ctx.fillText((v < 0 ? '−' : '') + Math.abs(v), x, bot - (v - lo) / (hi - lo) * (bot - top) + 3.5 * d);
      font(ctx, d, 10, 700); ctx.textAlign = 'center'; ctx.fillStyle = C.ink2; ctx.fillText('ΔF/F (%)', x - 2 * d, top - 8 * d); ctx.restore();
    }
    function pill(ctx, d, txt, cx, cy, a) {
      ctx.save(); ctx.globalAlpha = a; font(ctx, d, 12, 700); const tw = ctx.measureText(txt).width + 16 * d;
      ctx.fillStyle = 'rgba(7,9,13,.88)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - tw / 2, cy - 13 * d, tw, 20 * d, 10 * d) : ctx.rect(cx - tw / 2, cy - 13 * d, tw, 20 * d); ctx.fill();
      ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.fillText(txt, cx, cy + 1.5 * d); ctx.restore();
    }
    out.push({ el: ch.sec, update(p) {
      steps(ch.st, p); const { ctx, cv } = ch, d = ch.dpr, W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      const B = plotBox(W, H, d), PW = B.w - 40 * d, X = (t) => B.x + (t - T0) / 6 * PW, axY = B.y + B.h;
      const hmH = B.h * 0.58, trTop = B.y + hmH + 16 * d, trH = B.h - hmH - 16 * d;
      // the one-cell frame: its trace on top, its row just above the time axis
      const sBot = axY - 3 * d, sTop = sBot - 18 * d, tTop = B.y + 30 * d, tBot = sTop - 16 * d;
      const Y1 = (v) => tBot - (v - LO) / (TOP1 - LO) * (tBot - tTop);

      // ---- stage 0: the field with every neuron; the example neuron ringed, then flown to the start of its trace
      const q0 = 1 - ss(0.105, 0.135, p), S0 = Math.min(B.w, B.h), fx0 = B.x + (B.w - S0) / 2, fy0 = B.y + (B.h - S0) / 2, fk = img.map ? S0 / D.map.px : 1;
      const [cy0, cx0] = D.map.loc[g1.cell];
      if (q0 > 0.01 && img.map) {
        const a = ss(0.0, 0.06, p) * q0;
        ctx.save(); ctx.globalAlpha = a; ctx.drawImage(img.map, fx0, fy0, S0, S0);
        for (let i = 0; i < D.map.loc.length; i++) { const [yy, xx] = D.map.loc[i]; ctx.fillStyle = 'rgba(0,191,191,.75)'; ctx.beginPath(); ctx.arc(fx0 + xx * fk, fy0 + yy * fk, 2.4 * d, 0, 7); ctx.fill(); }
        if (p < 0.105) { const pulse = 1 + 0.25 * Math.sin(performance.now() / 300); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.arc(fx0 + cx0 * fk, fy0 + cy0 * fk, 11 * d * pulse, 0, 7); ctx.stroke(); }
        ctx.restore();
      }
      if (p >= 0.105 && p < 0.142) {
        const q = ss(0.105, 0.14, p), x = lerp(fx0 + cx0 * fk, X(T0), q), y = lerp(fy0 + cy0 * fk, Y1(g1.mean[0]), q);
        ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.arc(x, y, lerp(11, 5, q) * d, 0, 7); ctx.stroke();
        ctx.globalAlpha = q; ctx.fillStyle = vcol(g1.mean[0]); ctx.beginPath(); ctx.arc(x, y, 3.4 * d, 0, 7); ctx.fill(); ctx.restore();
      }

      // ---- one cell -> every cell -> the map (p 0.115 .. 0.575)
      const show = ss(0.115, 0.14, p) * (1 - ss(0.555, 0.575, p));
      const u = ss(0.258, 0.29, p), w = ss(0.36, 0.392, p);                     // camera: one cell -> K cells -> all cells
      const t1 = sweep(0.14, 0.24, p), t2 = sweep(0.29, 0.36, p), t3 = sweep(0.402, 0.5, p);
      const K = B.wide ? 20 : 14, pH = B.h * Math.pow(1 / K, u) * Math.pow(K / N, w), half = B.h / 2 / pH, cc = clamp(R1 + 0.5, half, N - half);
      const yTop = (j) => B.y + B.h / 2 + (j - cc) * pH;
      // where a cell's zero line and row sit inside its slot, and its height per %: one cell -> a stack -> rows only
      const F0 = { z: (Y1(0) - B.y) / B.h, g: (tBot - tTop) / (TOP1 - LO) / B.h, s3: (sTop - B.y) / B.h, s4: (sBot - B.y) / B.h };
      const F1 = { z: 0.6, g: 0.55 / 30, s3: 0.65, s4: 0.93 }, F2 = { z: 0.6, g: 0.55 / 30, s3: 0.3, s4: 0.93 };
      const fr = (k) => lerp(lerp(F0[k], F1[k], u), F2[k], w), fz = fr('z'), fg = fr('g'), f3 = fr('s3'), f4 = fr('s4');
      let sumF = 0, nPk = 0;
      if (show > 0.01 && img.g2) {
        ctx.save(); ctx.beginPath(); ctx.rect(B.x - d, B.y - 2 * d, PW + 2 * d, B.h + 4 * d); ctx.clip();
        if (p < 0.392) {
          const j0 = Math.max(0, Math.floor(cc - half - 4)), j1 = Math.min(N - 1, Math.ceil(cc + half + 4)), ta = 1 - ss(0, 0.6, w);
          if (u > 0.01 && ta > 0.01) {                                  // the other cells' slots wait as faint zero lines
            ctx.globalAlpha = show * u * ta; ctx.strokeStyle = 'rgba(238,241,245,.13)'; ctx.lineWidth = d; ctx.beginPath();
            for (let j = j0; j <= j1; j++) { if (j === R1) continue; const z0 = yTop(j) + fz * pH; ctx.moveTo(X(T0), z0); ctx.lineTo(X(T0 + 6), z0); }
            ctx.stroke();
          }
          if (ta > 0.01) for (let j = j0; j <= j1; j++) {
            const own = j === R1, upTo = own ? t1 : t2; if (upTo <= T0) continue;
            const z0 = yTop(j) + fz * pH, g = fg * pH;
            trace(ctx, d, X, (v) => z0 - v * g, own ? g1.mean : ROWS[j], T0, DT, C.s1, own ? lerp(2.6, 1.8, u) : 1.15, upTo, show * ta * (own ? 1 : 0.9));
          }
          ctx.imageSmoothingEnabled = false; ctx.globalAlpha = show;
          for (let j = j0; j <= j1; j++) {
            const own = j === R1, upTo = own ? t1 : t2, fx = (upTo - T0) / 6; if (fx * 181 < 0.5) continue;
            ctx.drawImage(img.g2, 0, j, 181 * fx, 1, X(T0), yTop(j) + f3 * pH, PW * fx, Math.max(0.7 * d, (f4 - f3) * pH));
          }
        } else {
          // the rows close up: each one when the playhead passes its peak (rows are in peak order, so the closed rows are a block)
          const S = B.h / N, Rh = hmH / N; let m = 0;
          for (let j = 0; j < N; j++) { const f = ss(TPK[j], TPK[j] + 0.5, t3); sumF += f; if (TPK[j] <= t3) nPk++; if (f >= 1 && m === j) m = j + 1; }
          ctx.imageSmoothingEnabled = false; ctx.globalAlpha = show;
          if (m > 0) ctx.drawImage(img.g2, 0, 0, 181, m, X(T0), B.y, PW, m * Rh);
          for (let j = m; j < N; j++) {
            const f = ss(TPK[j], TPK[j] + 0.5, t3), y = lerp(B.y + (j + 0.3) * S, B.y + j * Rh, f), h = lerp(0.63 * S, Rh, f);
            ctx.drawImage(img.g2, 0, j, 181, 1, X(T0), y, PW, Math.max(0.7 * d, h));
          }
        }
        ctx.restore();
        evl(ctx, d, X, B.y, axY, show * 0.95, t1);                      // events appear as the first playhead passes them
        // the playheads
        for (const t of [t1, t2, t3]) if (t > T0 && t < T0 + 6) { ctx.save(); ctx.globalAlpha = show; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.2 * d; ctx.beginPath(); ctx.moveTo(X(t), B.y - 2 * d); ctx.lineTo(X(t), axY + 2 * d); ctx.stroke(); ctx.restore(); }
        // the one cell: its leading dot takes the colour of its height and drops it into the row
        if (t1 > T0 && t1 < T0 + 6) {
          const k = Math.min(g1.mean.length - 1, Math.round((t1 - T0) / DT)), v = g1.mean[k] ?? 0, x = X(t1), y = Y1(v);
          ctx.save(); ctx.globalAlpha = show; ctx.setLineDash([2.5 * d, 2.5 * d]); ctx.strokeStyle = vcol(v); ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.moveTo(x, y + 6 * d); ctx.lineTo(x, sTop - 1 * d); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 5.2 * d, 0, 7); ctx.fill(); ctx.fillStyle = vcol(v); ctx.beginPath(); ctx.arc(x, y, 3.6 * d, 0, 7); ctx.fill(); ctx.restore();
        }
        // the one cell's axes (labelled, minimal) and the event names: they go as the camera pulls back
        const a1 = show * (1 - ss(0, 0.45, u));
        if (a1 > 0.01) {
          ctx.save(); ctx.globalAlpha = a1; zero(ctx, d, X, Y1, T0, T0 + 6);
          font(ctx, d, 10); ctx.fillStyle = C.ink3; ctx.textAlign = 'right';
          for (const v of [0, 40, 80]) ctx.fillText(String(v), B.x - 13 * d, Y1(v) + 3.5 * d);
          font(ctx, d, 10, 700); ctx.fillStyle = C.ink2; ctx.translate(B.x - 34 * d, Y1(25)); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('ΔF/F (%)', 0, 0); ctx.restore();
          font(ctx, d, 10.5, 600); ctx.textAlign = 'left'; const lx = B.x + PW - 104 * d;
          evs.forEach(([k, x], i) => { const q = a1 * ss(x - 0.02, x + 0.12, t1); if (q <= 0.01) return; const yy = tTop - 4 * d + i * 14 * d;
            ctx.globalAlpha = q; ctx.strokeStyle = C[k]; ctx.lineWidth = (k === 'lift' ? 2.4 : 1.8) * d; ctx.beginPath(); ctx.moveTo(lx, yy - 3.5 * d); ctx.lineTo(lx + 12 * d, yy - 3.5 * d); ctx.stroke();
            ctx.fillStyle = C.ink2; ctx.fillText(evName[k], lx + 17 * d, yy); });
          ctx.globalAlpha = 1;
        }
        // the colour key: on the one cell's axis first (height = colour), then beside the map, as on the poster
        // (a cross-fade: sliding it across would drag it through the data)
        cbar(ctx, B.x - 10 * d, Y1(HI), Y1(LO), 5 * d, show * (1 - ss(0, 0.45, u)));
        cbar(ctx, B.x + PW + 9 * d, B.y, B.y + hmH, 6 * d, show * ss(0.45, 1, u)); cticks(ctx, d, B.x + PW + 18 * d, B.y, B.y + hmH, LO, HI, show * ss(0.55, 1, u));
        // what we are looking at
        font(ctx, d, 11, 700); ctx.textAlign = 'left'; ctx.fillStyle = C.s1; ctx.globalAlpha = show;
        ctx.fillText(u < 0.5 ? `one cell · average of its ${g1.n} trials` : `${N} cells · by peak time`, B.x, B.y - 8 * d); ctx.globalAlpha = 1;
        // the count of cells past their peak rides on the growing map
        const qa = show * ss(0.402, 0.41, p) * (1 - ss(0.498, 0.512, p));
        if (p >= 0.392 && nPk >= 2 && qa > 0.01) { font(ctx, d, 12, 700); const tw = ctx.measureText(`${nPk} of ${N} have peaked`).width + 16 * d; pill(ctx, d, `${nPk} of ${N} have peaked`, clamp(X(t3), B.x + tw / 2, B.x + PW - tw / 2), B.y + sumF * (hmH / N) + 18 * d, qa); }
      }

      // ---- IT vs PT maps (p 0.555 .. ), on the shared IT/PT scale
      if (p >= 0.555) {
        const half2 = (PW - 12 * d) / 2, Xl = (t) => B.x + (t - T0) / 6 * half2, Xr = (t) => B.x + half2 + 12 * d + (t - T0) / 6 * half2, fadeM = 1 - ss(0.82, 0.88, p) * 0.85;
        heat(ctx, img.s1oro_IT, B.x, B.y, half2, hmH, ss(0.57, 0.64, p) * it.n, fadeM);
        heat(ctx, img.s1oro_PT, B.x + half2 + 12 * d, B.y, half2, hmH, ss(0.58, 0.68, p) * pt.n, fadeM);
        const qL = ss(0.565, 0.585, p) * (1 - ss(0.82, 0.86, p));
        if (qL > 0.01) {
          ctx.save(); ctx.globalAlpha = qL; font(ctx, d, 11, 700); ctx.textAlign = 'left'; ctx.fillStyle = C.it; ctx.fillText(`IT · ${it.n}`, B.x, B.y - 8 * d); ctx.fillStyle = C.pt; ctx.fillText(`PT · ${pt.n}`, B.x + half2 + 12 * d, B.y - 8 * d); ctx.restore();
          evl(ctx, d, Xl, B.y, B.y + hmH, qL * 0.9); evl(ctx, d, Xr, B.y, B.y + hmH, qL * 0.9);
          cbar(ctx, B.x + PW + 9 * d, B.y, B.y + hmH, 6 * d, qL); cticks(ctx, d, B.x + PW + 18 * d, B.y, B.y + hmH, PL[0], PL[1], qL);
        }
      }

      // ---- the average under the map (G3), then IT and PT means
      const qM = ss(0.5, 0.545, p), axA = ss(0.115, 0.14, p) * (1 - ss(0.80, 0.82, p));
      if (axA > 0.01) { ctx.save(); ctx.globalAlpha = axA; timeAxis(ctx, d, X, axY, -2, 4, 'time from hand lift (s)', 2); ctx.restore(); }
      if (qM > 0.001 && p < 0.82) {
        const yr = [-12, 18], Y = (v) => trTop + (1 - (v - yr[0]) / (yr[1] - yr[0])) * trH, up = lerp(T0, T0 + 6, qM), toIT = ss(0.565, 0.6, p);
        ctx.save(); ctx.globalAlpha = ss(0.5, 0.508, p);
        shadeWindow(ctx, d, X, trTop, trTop + trH, ss(0.56, 0.62, p)); zero(ctx, d, X, Y, -2, 4);
        if (toIT < 1) { band(ctx, X, Y, it.mean, it.sem, T0, DT, C.s1, 0.22 * (1 - toIT), up); trace(ctx, d, X, Y, it.mean, T0, DT, C.s1, 2.8, up, 1 - toIT); }
        if (toIT > 0) { band(ctx, X, Y, it.mean, it.sem, T0, DT, C.it, 0.22 * toIT, up); trace(ctx, d, X, Y, it.mean, T0, DT, C.it, 2.8, up, toIT); }
        if (p > 0.56) { const upP = lerp(T0, T0 + 6, ss(0.68, 0.76, p)); band(ctx, X, Y, pt.mean, pt.sem, T0, DT, C.pt, 0.22, upP); trace(ctx, d, X, Y, pt.mean, T0, DT, C.pt, 2.8, upP); }
        if (p > 0.555) evl(ctx, d, X, trTop, trTop + trH, 0.6 * ss(0.56, 0.6, p));
        yTicks(ctx, d, Y, B.x, [-10, 0, 10]);
        ctx.restore();
      }

      // ---- stage 4: every neuron as a dot
      const q4 = ss(0.80, 0.9, p);
      if (q4 > 0.001) {
        const yr = [-30, 40], Y = (v) => B.y + (1 - (v - yr[0]) / (yr[1] - yr[0])) * B.h * 0.9, cx = { it: B.x + B.w * 0.3, pt: B.x + B.w * 0.72 }, sp = 2.1 * d;
        ctx.save(); ctx.globalAlpha = q4; zero(ctx, d, (x) => B.x + (x + 1) / 2 * B.w, Y, -1, 1); yTicks(ctx, d, Y, B.x, [-20, 0, 20]); ctx.restore();
        for (const [k, g] of [['it', it], ['pt', pt]]) {
          const s = sw[k]; ctx.fillStyle = C[k];
          for (let i = 0; i < s.length; i++) {
            const delay = (i / s.length) * 0.5, f = ss(0.80 + delay * 0.12, 0.86 + delay * 0.12, p);
            if (f <= 0) continue; const yv = Y(clamp(s[i].v, yr[0], yr[1])), x = cx[k] + s[i].dx * sp;
            ctx.globalAlpha = 0.85 * f; ctx.beginPath(); ctx.arc(x, lerp(B.y - 20 * d, yv, f), 2.1 * d, 0, 7); ctx.fill();
          }
          const qm = ss(0.9, 0.95, p); ctx.globalAlpha = qm; ctx.strokeStyle = C.ink; ctx.lineWidth = 3 * d; ctx.beginPath(); ctx.moveTo(cx[k] - 38 * d, Y(g.median)); ctx.lineTo(cx[k] + 38 * d, Y(g.median)); ctx.stroke();
          font(ctx, d, 13, 700); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText((g.median > 0 ? '+' : '−') + Math.abs(g.median).toFixed(1) + '%', cx[k] + 44 * d, Y(g.median) + 4 * d);
          ctx.globalAlpha = q4; font(ctx, d, 12, 700); ctx.fillStyle = C[k]; ctx.textAlign = 'center'; ctx.fillText(`${k.toUpperCase()} · ${g.n} neurons`, cx[k], B.y + B.h * 0.97);
        }
        ctx.globalAlpha = 1;
      }
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.72, 0.62);
  }

  // ============================================================ Poster 3: FLMo, IT vs PT
  if (use('ch-flmo')) {
    const it = G.flmo_IT, pt = G.flmo_PT;
    const ch = makeChapter({ id: 'ch-flmo', h: 520, tag: 'Stop E · FLMo', steps: [
      { a: 0, b: 0.36, t: `<span class="fl">FLMo</span>: ${it.n} IT, ${pt.n} PT neurons` },
      { a: 0.36, b: 0.70, t: 'After hand lift, <span class="it">IT</span> rise and stay up' },
      { a: 0.70, b: 1.01, t: 'Each dot is one neuron', p: `<span class="it">IT</span> +${it.median.toFixed(1)}% · <span class="pt">PT</span> −${Math.abs(pt.median).toFixed(1)}%` }] });
    const sw = { it: swarm(it.level, 1.6), pt: swarm(pt.level, 1.6) };
    out.push({ el: ch.sec, update(p) {
      steps(ch.st, p); const { ctx, cv } = ch, d = ch.dpr, W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      const B = plotBox(W, H, d), hmH = B.h * 0.56, trTop = B.y + hmH + 16 * d, trH = B.h - hmH - 16 * d, X = (t) => B.x + (t - T0) / 6 * B.w;
      const fade = 1 - ss(0.70, 0.78, p);
      if (fade > 0.01) {
        ctx.save(); ctx.globalAlpha = fade;
        const half = (B.w - 12 * d) / 2;
        heat(ctx, img.flmo_IT, B.x, B.y, half, hmH, ss(0.02, 0.2, p) * it.n, 1 - ss(0.4, 0.5, p) * 0.5);
        heat(ctx, img.flmo_PT, B.x + half + 12 * d, B.y, half, hmH, ss(0.1, 0.28, p) * pt.n, 1 - ss(0.4, 0.5, p) * 0.5);
        font(ctx, d, 11, 700); ctx.textAlign = 'left'; ctx.fillStyle = C.it; ctx.fillText(`IT · ${it.n}`, B.x, B.y - 6 * d); ctx.fillStyle = C.pt; ctx.fillText(`PT · ${pt.n}`, B.x + half + 12 * d, B.y - 6 * d);
        const Xl = (t) => B.x + (t - T0) / 6 * half, Xr = (t) => B.x + half + 12 * d + (t - T0) / 6 * half;
        evLines(ctx, d, Xl, B.y, B.y + hmH, it.ev, 0.9, false); evLines(ctx, d, Xr, B.y, B.y + hmH, pt.ev, 0.9, false);
        const yr = [-10, 20], Y = (v) => trTop + (1 - (v - yr[0]) / (yr[1] - yr[0])) * trH, up = lerp(-2, 4, ss(0.34, 0.6, p));
        shadeWindow(ctx, d, X, trTop, trTop + trH, ss(0.36, 0.45, p)); zero(ctx, d, X, Y, -2, 4);
        band(ctx, X, Y, it.mean, it.sem, T0, DT, C.it, 0.22, up); trace(ctx, d, X, Y, it.mean, T0, DT, C.it, 2.8, up);
        band(ctx, X, Y, pt.mean, pt.sem, T0, DT, C.pt, 0.22, up); trace(ctx, d, X, Y, pt.mean, T0, DT, C.pt, 2.8, up);
        evLines(ctx, d, X, trTop, trTop + trH, it.ev, 0.6 * ss(0.34, 0.4, p), false);
        yTicks(ctx, d, Y, B.x, [-10, 0, 10, 20]); timeAxis(ctx, d, X, trTop + trH);
        ctx.restore();
      }
      const q = ss(0.70, 0.8, p);
      if (q > 0.001) {
        const yr = [-25, 55], Y = (v) => B.y + (1 - (v - yr[0]) / (yr[1] - yr[0])) * B.h * 0.9, cx = { it: B.x + B.w * 0.3, pt: B.x + B.w * 0.72 }, sp = 1.7 * d;
        ctx.save(); ctx.globalAlpha = q; zero(ctx, d, (x) => B.x + (x + 1) / 2 * B.w, Y, -1, 1); yTicks(ctx, d, Y, B.x, [-20, 0, 20, 40]); ctx.restore();
        for (const [k, g] of [['it', it], ['pt', pt]]) {
          const s = sw[k]; ctx.fillStyle = C[k];
          for (let i = 0; i < s.length; i++) { const delay = (i / s.length) * 0.5, f = ss(0.70 + delay * 0.16, 0.77 + delay * 0.16, p); if (f <= 0) continue; ctx.globalAlpha = 0.8 * f; ctx.beginPath(); ctx.arc(cx[k] + s[i].dx * sp, lerp(B.y - 20 * d, Y(clamp(s[i].v, yr[0], yr[1])), f), 1.9 * d, 0, 7); ctx.fill(); }
          const qm = ss(0.88, 0.94, p); ctx.globalAlpha = qm; ctx.strokeStyle = C.ink; ctx.lineWidth = 3 * d; ctx.beginPath(); ctx.moveTo(cx[k] - 44 * d, Y(g.median)); ctx.lineTo(cx[k] + 44 * d, Y(g.median)); ctx.stroke();
          font(ctx, d, 13, 700); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText((g.median > 0 ? '+' : '−') + Math.abs(g.median).toFixed(1) + '%', cx[k] + 50 * d, Y(g.median) + 4 * d);
          ctx.globalAlpha = q; font(ctx, d, 12, 700); ctx.fillStyle = C[k]; ctx.textAlign = 'center'; ctx.fillText(`${k.toUpperCase()} · ${g.n} neurons`, cx[k], B.y + B.h * 0.97);
        }
        ctx.globalAlpha = 1;
      }
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.3, 0.35);
  }

  // ============================================================ Poster 4: every mouse
  if (use('ch-mice')) {
    const M = D.mice;
    const ch = makeChapter({ id: 'ch-mice', h: 440, tag: 'Stop F · every mouse', steps: [
      { a: 0, b: 0.30, t: `<span class="fl">FLMo</span> <span class="it">IT</span>: ${M.flmo_IT.filter((v) => v > 0).length} of ${M.flmo_IT.length} mice up` },
      { a: 0.30, b: 0.58, t: `<span class="s1">S1Oro</span> <span class="pt">PT</span>: ${M.s1oro_PT.filter((v) => v < 0).length} of ${M.s1oro_PT.length} mice down` },
      { a: 0.58, b: 1.01, t: 'No overlap', p: 'U = 24, p = 0.012 (8 vs 3 mice)' }] });
    const order = [['flmo_IT', 'FLMo IT', C.it], ['s1oro_PT', 'S1Oro PT', C.pt], ['flmo_PT', 'FLMo PT', C.pt], ['s1oro_IT', 'S1Oro IT', C.it]];
    const med = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
    out.push({ el: ch.sec, update(p) {
      steps(ch.st, p); const { ctx, cv } = ch, d = ch.dpr, W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      const B = plotBox(W, H, d), yr = [-10, 14], Y = (v) => B.y + (1 - (v - yr[0]) / (yr[1] - yr[0])) * B.h * 0.86;
      const xs = [0.16, 0.42, 0.7, 0.88].map((f) => B.x + f * B.w);
      zero(ctx, d, (x) => x, Y, B.x, B.x + B.w); yTicks(ctx, d, Y, B.x, [-10, -5, 0, 5, 10]);
      font(ctx, d, 10, 600); ctx.save(); ctx.translate(B.x - 40 * d, Y(2)); ctx.rotate(-Math.PI / 2); ctx.fillStyle = C.ink3; ctx.textAlign = 'center'; ctx.fillText('ΔF/F while handling (%)', 0, 0); ctx.restore();
      const qs = [ss(0.02, 0.22, p), ss(0.30, 0.48, p), ss(0.82, 0.92, p), ss(0.86, 0.96, p)];
      order.forEach(([g, lab, col], j) => {
        const q = qs[j]; if (q <= 0.001) return; const faint = j >= 2, vals = M[g], x0 = xs[j];
        vals.forEach((v, i) => { const f = ss(i / vals.length * 0.6, i / vals.length * 0.6 + 0.4, q); const xx = x0 + ((i % 3) - 1) * 9 * d; ctx.globalAlpha = (faint ? 0.55 : 1) * f; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(xx, lerp(B.y - 30 * d, Y(v), f), (faint ? 5 : 6.5) * d, 0, 7); ctx.fill(); });
        const m = med(vals); ctx.globalAlpha = q * (faint ? 0.6 : 1); ctx.strokeStyle = C.ink; ctx.lineWidth = 3 * d; ctx.beginPath(); ctx.moveTo(x0 - 26 * d, Y(m)); ctx.lineTo(x0 + 26 * d, Y(m)); ctx.stroke();
        font(ctx, d, faint ? 11 : 13, 700); ctx.fillStyle = faint ? C.ink2 : C.ink; ctx.textAlign = 'center';
        if (faint && B.w / d < 520) { const [ar, ty] = lab.split(' '); ctx.fillText(ar, x0, B.y + B.h * 0.94 - 14 * d); ctx.fillText(ty, x0, B.y + B.h * 0.94); } else ctx.fillText(lab, x0, B.y + B.h * 0.94);   // phones: area over type
        font(ctx, d, 10.5, 500); ctx.fillStyle = C.ink3; ctx.fillText(`${vals.length} mice`, x0, B.y + B.h * 0.94 + 15 * d);
        ctx.globalAlpha = 1;
      });
      const qb = ss(0.58, 0.7, p);
      if (qb > 0.001) {
        const lo = Math.min(...M.flmo_IT), hi = Math.max(...M.s1oro_PT), yA = Y(lo), yB = Y(hi);
        if (!QUICK) { ctx.save(); ctx.globalAlpha = qb; ctx.fillStyle = 'rgba(224,71,63,.10)'; ctx.fillRect(xs[0] - 40 * d, yA, xs[1] - xs[0] + 80 * d, yB - yA);
        ctx.setLineDash([4 * d, 4 * d]); ctx.strokeStyle = C.cd; ctx.lineWidth = 1.5 * d; for (const yy of [yA, yB]) { ctx.beginPath(); ctx.moveTo(xs[0] - 40 * d, yy); ctx.lineTo(xs[1] + 40 * d, yy); ctx.stroke(); } ctx.restore(); }   // the no-overlap band: a highlight H1 does not have, so not on the quick page
        ctx.save(); ctx.globalAlpha = qb; ctx.setLineDash([]); const by = Y(13); ctx.strokeStyle = C.ink; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.moveTo(xs[0], by + 8 * d); ctx.lineTo(xs[0], by); ctx.lineTo(xs[1], by); ctx.lineTo(xs[1], by + 8 * d); ctx.stroke();
        font(ctx, d, 12.5, 700); ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.fillText('U = 24, p = 0.012', (xs[0] + xs[1]) / 2, by - 8 * d); ctx.restore();
      }
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.3, 0.2);
  }

  // ============================================================ Poster 4: the take-home circuit
  if (use('ch-circuit')) {
    const a = G.flmo_IT, b = G.s1oro_PT;
    const ch = makeChapter({ id: 'ch-circuit', h: 420, tag: 'Stop G · take-home', steps: [
      { a: 0, b: 0.34, t: 'Mirror images after hand lift' },
      { a: 0.34, b: 0.70, t: 'Is it a <b class="cd">corollary discharge</b>?' },
      { a: 0.70, b: 1.01, t: '<span class="fl">FLMo</span> <span class="it">IT</span> up, <span class="s1">S1Oro</span> <span class="pt">PT</span> down' }] });
    out.push({ el: ch.sec, update(p) {
      steps(ch.st, p); const { ctx, cv } = ch, d = ch.dpr, W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      const B = plotBox(W, H, d), q1 = ss(0.02, 0.28, p), q2 = ss(0.36, 0.62, p);
      // mirror traces (the quick page leaves them out: they are I1's and J1's example-session cell averages, from different mice, not H1)
      if (!QUICK) {
      const tr = { x: B.x, y: B.y + B.h * 0.48, w: B.w, h: B.h * 0.46 }, yr = [-10, 20], X = (t) => tr.x + (t - T0) / 6 * tr.w, Y = (v) => tr.y + (1 - (v - yr[0]) / (yr[1] - yr[0])) * tr.h;
      ctx.save(); ctx.globalAlpha = 1 - 0.35 * q2;
      shadeWindow(ctx, d, X, tr.y, tr.y + tr.h, 1); zero(ctx, d, X, Y, -2, 4);
      const up = lerp(-2, 4, q1); band(ctx, X, Y, a.mean, a.sem, T0, DT, C.it, 0.2, up); trace(ctx, d, X, Y, a.mean, T0, DT, C.it, 3, up);
      band(ctx, X, Y, b.mean, b.sem, T0, DT, C.pt, 0.2, up); trace(ctx, d, X, Y, b.mean, T0, DT, C.pt, 3, up);
      ctx.strokeStyle = C.lift; ctx.lineWidth = 1.6 * d; ctx.beginPath(); ctx.moveTo(X(0), tr.y); ctx.lineTo(X(0), tr.y + tr.h); ctx.stroke();
      yTicks(ctx, d, Y, tr.x, [-10, 0, 10, 20]); timeAxis(ctx, d, X, tr.y + tr.h);
      font(ctx, d, 12, 700); ctx.textAlign = 'right'; ctx.fillStyle = C.it; ctx.fillText('FLMo IT', tr.x + tr.w, Y(a.mean[150]) - 10 * d); ctx.fillStyle = C.pt; ctx.fillText('S1Oro PT', tr.x + tr.w, Y(b.mean[150]) + 18 * d);
      ctx.restore();
      }
      // the circuit: two areas, the proposed link
      const nar = B.w / d < 520;   // phones: wider boxes, shorter lines, the link's name above the gap (MAIN·25b 12-04)
      const stack = QUICK && nar;   // quick page on phones: FLMo above S1Oro, full width, so the words can be read
      const top = QUICK ? B.y + B.h * (stack ? 0.06 : 0.22) : B.y + (nar ? 14 * d : 0), hh = B.h * (stack ? 0.3 : QUICK ? 0.42 : 0.36), bw = stack ? B.w : B.w * (nar ? 0.44 : 0.36), L = { x: B.x, y: top }, R = stack ? { x: B.x, y: top + hh + B.h * 0.2 } : { x: B.x + B.w - bw, y: top };
      const box = (o, col, name, a_) => { ctx.save(); ctx.globalAlpha = a_; ctx.strokeStyle = col; ctx.lineWidth = 2 * d; ctx.fillStyle = 'rgba(15,20,27,.9)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(o.x, o.y, bw, hh, 12 * d) : ctx.rect(o.x, o.y, bw, hh); ctx.fill(); ctx.stroke(); font(ctx, d, 15, 800); ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(name, o.x + 14 * d, o.y + 24 * d); ctx.restore(); };
      const qb = ss(0.3, 0.42, p); box(L, C.fl, 'FLMo', qb); box(R, C.s1, 'S1Oro', qb);
      const cell = (x, y, col, dir, txt, a_) => { ctx.save(); ctx.globalAlpha = a_; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 9 * d, y + 12 * d); ctx.lineTo(x, y - 6 * d); ctx.lineTo(x + 9 * d, y + 12 * d); ctx.closePath(); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5 * d; ctx.beginPath(); ctx.moveTo(x, y - 6 * d); ctx.lineTo(x, y - 16 * d); ctx.stroke();
        ctx.lineWidth = 4 * d; ctx.beginPath(); const ax = x + (nar ? 18 : 26) * d; if (dir > 0) { ctx.moveTo(ax, y + 14 * d); ctx.lineTo(ax, y - 12 * d); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax - 7 * d, y - 6 * d); ctx.lineTo(ax, y - 16 * d); ctx.lineTo(ax + 7 * d, y - 6 * d); ctx.fill(); } else if (dir < 0) { ctx.moveTo(ax, y - 14 * d); ctx.lineTo(ax, y + 10 * d); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax - 7 * d, y + 4 * d); ctx.lineTo(ax, y + 14 * d); ctx.lineTo(ax + 7 * d, y + 4 * d); ctx.fill(); } else { ctx.moveTo(ax - 8 * d, y); ctx.lineTo(ax + 8 * d, y); ctx.stroke(); }
        font(ctx, d, stack ? 13.5 : nar ? 10.5 : 12, 600); ctx.fillStyle = C.ink2; ctx.textAlign = 'left'; ctx.fillText(nar && !stack ? txt.replace(/^(IT|PT)\s+/, '') : txt, ax + (nar ? 11 : 16) * d, y + 5 * d); ctx.restore(); };
      const cx0 = (nar ? 16 : 26) * d;
      cell(L.x + cx0, L.y + hh * 0.48, C.it, 1, 'IT  rise, stay up', qb); cell(L.x + cx0, L.y + hh * 0.8, C.pt, -0.5, 'PT  dip slightly', qb * 0.45);
      cell(R.x + cx0, R.y + hh * 0.48, C.it, 0, 'IT  near baseline', qb * 0.45); cell(R.x + cx0, R.y + hh * 0.8, C.pt, -1, 'PT  fall, stay down', qb);
      if (q2 > 0.001) {
        const s = stack ? { x: L.x + bw * 0.8, y: L.y + hh } : { x: L.x + bw, y: L.y + hh * 0.48 }, e = stack ? { x: R.x + bw * 0.8, y: R.y } : { x: R.x, y: R.y + hh * 0.8 };
        ctx.save(); ctx.strokeStyle = C.cd; ctx.lineWidth = 4 * d; ctx.setLineDash([10 * d, 7 * d]); ctx.lineCap = 'round';
        const px = lerp(s.x, e.x, q2), py = lerp(s.y, e.y, q2); ctx.beginPath(); ctx.moveTo(s.x + 6 * d, s.y); ctx.lineTo(px - 6 * d, py); ctx.stroke(); ctx.setLineDash([]);
        if (q2 > 0.96) { const ang = Math.atan2(e.y - s.y, e.x - s.x); ctx.fillStyle = C.cd; ctx.beginPath(); ctx.moveTo(e.x - 2 * d, e.y); ctx.lineTo(e.x - 18 * d * Math.cos(ang - 0.45), e.y - 18 * d * Math.sin(ang - 0.45)); ctx.lineTo(e.x - 18 * d * Math.cos(ang + 0.45), e.y - 18 * d * Math.sin(ang + 0.45)); ctx.fill(); }
        font(ctx, d, 12, 700); ctx.textAlign = 'center'; ctx.globalAlpha = ss(0.5, 0.62, p);
        if (stack) { ctx.textAlign = 'right'; ctx.fillStyle = C.cd; ctx.fillText('candidate corollary discharge', s.x - 14 * d, (s.y + e.y) / 2 + 4 * d); }
        else if (nar) { const tx = (L.x + bw + R.x) / 2; ctx.fillStyle = C.cd; ctx.fillText('candidate corollary discharge', tx, top - 8 * d); }
        else { const tx = (s.x + e.x) / 2, ty = (s.y + e.y) / 2 - 16 * d, tw = ctx.measureText('candidate corollary discharge').width + 16 * d;
          ctx.fillStyle = 'rgba(7,9,13,.92)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(tx - tw / 2, ty - 13 * d, tw, 19 * d, 9 * d) : ctx.rect(tx - tw / 2, ty - 13 * d, tw, 19 * d); ctx.fill();
          ctx.fillStyle = C.cd; ctx.fillText('candidate corollary discharge', tx, ty); }
        ctx.restore();
      }
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.5, 0.2);
    out[out.length - 1].slots = () => { const r = ch.cv.getBoundingClientRect(), d = ch.dpr, B = plotBox(ch.cv.width, ch.cv.height, d), hh = B.h * 0.36, bw = B.w * 0.36;
      const Lx = B.x, Rx = B.x + B.w - bw, y0 = B.y; return { it: { x: r.left + (Lx + 52 * d) / d, y: r.top + (y0 + hh * 0.48) / d }, pt: { x: r.left + (Rx + 52 * d) / d, y: r.top + (y0 + hh * 0.8) / d } }; };
  }
  return out;
}
