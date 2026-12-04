// Data chapters (CAREER·8, 2026-12-03): the poster's columns 1A, 2, 3 and 4, drawn from the poster's own arrays
// (media/chapters.json + heatmaps, written by build/data.py from threads/MAIN/poster_talk/redo/data). Every picture is a
// function of scroll position, so scrolling back up runs it backwards.
import { loadImage } from './field.js';

const C = { it: '#00BFBF', pt: '#D23FD2', fl: '#E0722A', s1: '#5d9be0', cd: '#E0473F', lick: '#E0A000', pim: '#1A9850', lift: '#D93A3A',
  ink: '#eef1f5', ink2: '#aab3be', ink3: '#6f7986', line: 'rgba(238,241,245,.12)' };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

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
  return wide ? { x: W * 0.43, y: H * 0.16, w: W * 0.52, h: H * 0.70, wide } : { x: 46 * d, y: H * 0.115, w: W - 62 * d, h: H * 0.45, wide };
}

// --------------------------------------------------------------------------------------------------- drawing kit
function font(ctx, d, px, w = 500) { ctx.font = `${w} ${px * d}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`; }
function timeAxis(ctx, d, X, y, x0 = -2, x1 = 4, label = 'time from hand lift (s)') {
  font(ctx, d, 10.5); ctx.fillStyle = C.ink3; ctx.textAlign = 'center';
  for (let s = Math.ceil(x0); s <= x1; s++) ctx.fillText((s > 0 ? '+' : s < 0 ? '−' : '') + Math.abs(s), X(s), y + 14 * d);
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
  font(ctx, d, 10); ctx.fillStyle = C.ink3; ctx.textAlign = 'right';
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
export async function build() {
  const D = await fetch('media/chapters.json').then((r) => r.json());
  const img = {};
  const want = { g1: D.files.g1, g2: D.files.g2, map: 's1_map.webp' };
  for (const g in D.groups) want[g] = D.groups[g].file;
  await Promise.all(Object.entries(want).map(async ([k, f]) => { try { img[k] = await loadImage('media/' + f); } catch (e) { img[k] = null; } }));
  const T0 = D.t0, DT = D.dt, G = D.groups;
  const out = [];

  // ============================================================ Poster 1 A: self-made touch (schematic, as on the poster)
  {
    const ch = makeChapter({ id: 'ch-question', h: 330, tag: 'Stop A · the question', first: true, intro: `<div class="intro"><div class="wrap">
      <p class="eyebrow">Poster · 32nd Annual Neuroscience Poster Session · UTHealth Houston · 5 December 2026</p>
      <h1>Cortical <span class="cd">corollary discharge</span> circuits for coordinated dexterous movement</h1>
      <p class="by"><b>Mohanad El&#8209;Sobky</b> &amp; Hemanth Mohan · Mohan Lab, UTHealth Houston</p>
      <p class="hint">Follow along with the poster: each part here has a red letter there.</p></div></div>`, steps: [
      { a: 0.16, b: 0.42, t: 'Its own hands bring food to its mouth' },
      { a: 0.42, b: 0.68, t: 'The brain may send a copy: a <b class="cd">corollary discharge</b>' },
      { a: 0.68, b: 1.01, t: 'Expected touch is subtracted' }] });
    const g = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2);
    out.push({ el: ch.sec, update(p) {
      steps(ch.st, p); const it0 = ch.sec.querySelector('.intro'); if (it0) { it0.style.opacity = 1 - ss(0.07, 0.15, p); it0.style.transform = `translateY(${-24 * ss(0.06, 0.15, p)}px)`; }
      const { ctx, cv } = ch, d = ch.dpr, W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      const B = plotBox(W, H, d), panelW = B.w / 3.4, gapW = (B.w - 3 * panelW) / 2, top = B.y + B.h * 0.18, bh = B.h * 0.6;
      const q1 = ss(0.18, 0.36, p), q2 = ss(0.44, 0.62, p), q3 = ss(0.70, 0.9, p); if (p < 0.12) return;
      const panels = [['touch arriving', C.s1, (x) => g(x, 0.5, 0.11), q1, '+'], ['expected touch (copy of the command)', C.cd, (x) => 0.86 * g(x, 0.5, 0.12), q2, '−'], ['what is left', C.s1, (x) => g(x, 0.5, 0.11) - 0.86 * g(x, 0.5, 0.12) * q3 + 0 * x, q3, '=']];
      panels.forEach(([lab, col, f, q, op], i) => {
        const x0 = B.x + i * (panelW + gapW), y0 = top + bh;
        ctx.strokeStyle = 'rgba(238,241,245,.18)'; ctx.lineWidth = d; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + panelW, y0); ctx.stroke();
        if (i === 1) { ctx.save(); ctx.globalAlpha = 0.12 * q; ctx.fillStyle = C.cd; ctx.fillRect(x0 - 6 * d, top - 10 * d, panelW + 12 * d, bh + 20 * d); ctx.restore(); }
        ctx.save(); ctx.globalAlpha = i === 2 ? Math.max(0.25, q) : 1; ctx.strokeStyle = col; ctx.lineWidth = 3 * d; ctx.lineJoin = 'round'; ctx.beginPath();
        const N = 80; for (let k = 0; k <= N; k++) { const x = k / N, v = i === 2 ? (g(x, 0.5, 0.11) - 0.86 * g(x, 0.5, 0.12) * q3) : f(x) * q; const px = x0 + x * panelW, py = y0 - v * bh * 0.95; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke(); ctx.restore();
        if (i === 2 && q3 > 0) { ctx.save(); ctx.globalAlpha = 0.35 * (1 - q3 * 0.6); ctx.setLineDash([4 * d, 4 * d]); ctx.strokeStyle = C.s1; ctx.lineWidth = 2 * d; ctx.beginPath(); for (let k = 0; k <= 80; k++) { const x = k / 80, px = x0 + x * panelW, py = y0 - g(x, 0.5, 0.11) * bh * 0.95; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore(); }
        font(ctx, d, 11.5, 600); ctx.fillStyle = i === 1 ? C.cd : C.ink2; ctx.textAlign = 'center'; ctx.globalAlpha = i === 0 ? Math.max(0.35, q1) : i === 1 ? Math.max(0.2, q2) : Math.max(0.2, q3);
        const words = lab.split(' '), lines = []; let ln = ''; for (const w of words) { if (ctx.measureText(ln + ' ' + w).width > panelW && ln) { lines.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } lines.push(ln);
        lines.forEach((l, j) => ctx.fillText(l, x0 + panelW / 2, y0 + (18 + 15 * j) * d)); ctx.globalAlpha = 1;
        if (i > 0) { font(ctx, d, 26, 300); ctx.fillStyle = C.ink2; ctx.fillText(op, x0 - gapW / 2, top + bh * 0.62); }
      });
      font(ctx, d, 10, 600); ctx.fillStyle = C.ink3; ctx.textAlign = 'left'; ctx.fillText('SCHEMATIC, AS ON THE POSTER', B.x, top - 22 * d);
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.85, 0.45);
  }

  // ============================================================ Poster 2: S1Oro, one neuron -> all -> IT vs PT -> every neuron
  {
    const g1 = D.g1, it = G.s1oro_IT, pt = G.s1oro_PT;
    const ch = makeChapter({ id: 'ch-s1oro', h: 760, tag: 'Stop D · S1Oro', steps: [
      { a: 0, b: 0.14, t: 'One <span class="s1">S1Oro</span> neuron' },
      { a: 0.14, b: 0.34, t: 'Trial after trial, it fires as food reaches the mouth' },
      { a: 0.34, b: 0.56, t: `All ${it.n}: a peak, then back to baseline` },
      { a: 0.56, b: 0.80, t: '<span class="pt">PT</span> neurons fall and stay down' },
      { a: 0.80, b: 1.01, t: 'Each dot is one neuron', p: `<span class="it">IT</span> ${it.median > 0 ? '+' : '−'}${Math.abs(it.median).toFixed(2)}% · <span class="pt">PT</span> −${Math.abs(pt.median).toFixed(2)}%` }] });
    const sw = { it: swarm(it.level, 1.2), pt: swarm(pt.level, 1.2) };
    out.push({ el: ch.sec, update(p) {
      steps(ch.st, p); const { ctx, cv } = ch, d = ch.dpr, W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      const B = plotBox(W, H, d);
      // stage 0: the field with every neuron, the example neuron ringed
      const q0 = 1 - ss(0.12, 0.2, p);
      if (q0 > 0.01 && img.map) {
        const S = Math.min(B.w, B.h), x = B.x + (B.w - S) / 2, y = B.y + (B.h - S) / 2, k = S / D.map.px, a = ss(0.0, 0.06, p) * q0;
        ctx.save(); ctx.globalAlpha = a; ctx.drawImage(img.map, x, y, S, S);
        for (let i = 0; i < D.map.loc.length; i++) { const [yy, xx] = D.map.loc[i]; ctx.fillStyle = 'rgba(0,191,191,.75)'; ctx.beginPath(); ctx.arc(x + xx * k, y + yy * k, 2.4 * d, 0, 7); ctx.fill(); }
        const [cy, cx] = D.map.loc[g1.cell], pulse = 1 + 0.25 * Math.sin(performance.now() / 300);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.arc(x + cx * k, y + cy * k, 11 * d * pulse, 0, 7); ctx.stroke();
        ctx.restore();
      }
      // shared axes for the heat maps and traces
      const hmH = B.h * 0.58, trTop = B.y + hmH + 16 * d, trH = B.h - hmH - 16 * d;
      const X = (t) => B.x + (t - T0) / 6 * B.w;
      const show = ss(0.13, 0.2, p);
      if (show > 0.01) {
        ctx.save(); ctx.globalAlpha = show;
        const ev = { lick: g1.lick ? null : null, pim: it.ev.pim, lick2: it.ev.lick };
        // which map
        const qG1 = ss(0.15, 0.27, p), toMean1 = ss(0.27, 0.33, p), qG2 = ss(0.36, 0.48, p), qIP = ss(0.58, 0.68, p);
        if (p < 0.345) { heat(ctx, img.g1, B.x, B.y, B.w, hmH, qG1 * g1.n, 1 - toMean1 * 0.65); }
        else if (p < 0.565) { heat(ctx, img.g2, B.x, B.y, B.w, hmH, qG2 * it.n, 1 - ss(0.49, 0.55, p) * 0.6); }
        else {
          const half = (B.w - 12 * d) / 2;
          heat(ctx, img.s1oro_IT, B.x, B.y, half, hmH, ss(0.57, 0.64, p) * it.n, 1 - ss(0.82, 0.88, p) * 0.85);
          heat(ctx, img.s1oro_PT, B.x + half + 12 * d, B.y, half, hmH, qIP * pt.n, 1 - ss(0.82, 0.88, p) * 0.85);
          font(ctx, d, 11, 700); ctx.textAlign = 'left'; ctx.fillStyle = C.it; ctx.fillText(`IT · ${it.n}`, B.x, B.y - 6 * d); ctx.fillStyle = C.pt; ctx.fillText(`PT · ${pt.n}`, B.x + half + 12 * d, B.y - 6 * d);
        }
        if (p < 0.565) { font(ctx, d, 11, 700); ctx.textAlign = 'left'; ctx.fillStyle = C.it; ctx.fillText(p < 0.345 ? `one neuron · ${g1.n} trials` : `IT · ${it.n} neurons`, B.x, B.y - 6 * d); }
        evLines(ctx, d, X, B.y, B.y + hmH, { lick: it.ev.lick, pim: it.ev.pim }, 0.9 * (1 - ss(0.82, 0.86, p)), false);
        // traces under the map
        const yr = p < 0.345 ? [-20, 70] : [-12, 18];
        const Y = (v) => trTop + (1 - (v - yr[0]) / (yr[1] - yr[0])) * trH;
        if (p < 0.82) {
          shadeWindow(ctx, d, X, trTop, trTop + trH, ss(0.56, 0.62, p));
          zero(ctx, d, X, Y, -2, 4);
          if (p < 0.345) trace(ctx, d, X, Y, g1.mean, T0, DT, C.it, 2.6, lerp(-2, 4, toMean1 > 0 ? 1 : qG1));
          else {
            band(ctx, X, Y, it.mean, it.sem, T0, DT, C.it, 0.22, lerp(-2, 4, ss(0.48, 0.54, p)));
            trace(ctx, d, X, Y, it.mean, T0, DT, C.it, 2.8, lerp(-2, 4, ss(0.48, 0.54, p)));
            if (p > 0.56) { band(ctx, X, Y, pt.mean, pt.sem, T0, DT, C.pt, 0.22, lerp(-2, 4, ss(0.68, 0.76, p))); trace(ctx, d, X, Y, pt.mean, T0, DT, C.pt, 2.8, lerp(-2, 4, ss(0.68, 0.76, p))); }
          }
          yTicks(ctx, d, Y, B.x, p < 0.345 ? [0, 50] : [-10, 0, 10]);
          timeAxis(ctx, d, X, trTop + trH);
        }
        ctx.restore();
      }
      // stage 4: every neuron as a dot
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
          font(ctx, d, 13, 700); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText((g.median > 0 ? '+' : '−') + Math.abs(g.median).toFixed(2) + '%', cx[k] + 44 * d, Y(g.median) + 4 * d);
          ctx.globalAlpha = q4; font(ctx, d, 12, 700); ctx.fillStyle = C[k]; ctx.textAlign = 'center'; ctx.fillText(`${k.toUpperCase()} · ${g.n} neurons`, cx[k], B.y + B.h * 0.97);
        }
        ctx.globalAlpha = 1;
      }
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.72, 0.62);
  }

  // ============================================================ Poster 3: FLMo, IT vs PT
  {
    const it = G.flmo_IT, pt = G.flmo_PT;
    const ch = makeChapter({ id: 'ch-flmo', h: 520, tag: 'Stop E · FLMo', steps: [
      { a: 0, b: 0.36, t: `<span class="fl">FLMo</span>: ${it.n} IT, ${pt.n} PT neurons` },
      { a: 0.36, b: 0.70, t: 'After hand lift, <span class="it">IT</span> rise and stay up' },
      { a: 0.70, b: 1.01, t: 'Each dot is one neuron', p: `<span class="it">IT</span> +${it.median.toFixed(2)}% · <span class="pt">PT</span> −${Math.abs(pt.median).toFixed(2)}%` }] });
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
          font(ctx, d, 13, 700); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText((g.median > 0 ? '+' : '−') + Math.abs(g.median).toFixed(2) + '%', cx[k] + 50 * d, Y(g.median) + 4 * d);
          ctx.globalAlpha = q; font(ctx, d, 12, 700); ctx.fillStyle = C[k]; ctx.textAlign = 'center'; ctx.fillText(`${k.toUpperCase()} · ${g.n} neurons`, cx[k], B.y + B.h * 0.97);
        }
        ctx.globalAlpha = 1;
      }
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.3, 0.35);
  }

  // ============================================================ Poster 4: every mouse
  {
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
        font(ctx, d, faint ? 11 : 13, 700); ctx.fillStyle = faint ? C.ink2 : C.ink; ctx.textAlign = 'center'; ctx.fillText(lab, x0, B.y + B.h * 0.94);
        font(ctx, d, 10.5, 500); ctx.fillStyle = C.ink3; ctx.fillText(`${vals.length} mice`, x0, B.y + B.h * 0.94 + 15 * d);
        ctx.globalAlpha = 1;
      });
      const qb = ss(0.58, 0.7, p);
      if (qb > 0.001) {
        const lo = Math.min(...M.flmo_IT), hi = Math.max(...M.s1oro_PT), yA = Y(lo), yB = Y(hi);
        ctx.save(); ctx.globalAlpha = qb; ctx.fillStyle = 'rgba(224,71,63,.10)'; ctx.fillRect(xs[0] - 40 * d, yA, xs[1] - xs[0] + 80 * d, yB - yA);
        ctx.setLineDash([4 * d, 4 * d]); ctx.strokeStyle = C.cd; ctx.lineWidth = 1.5 * d; for (const yy of [yA, yB]) { ctx.beginPath(); ctx.moveTo(xs[0] - 40 * d, yy); ctx.lineTo(xs[1] + 40 * d, yy); ctx.stroke(); }
        ctx.setLineDash([]); const by = Y(13); ctx.strokeStyle = C.ink; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.moveTo(xs[0], by + 8 * d); ctx.lineTo(xs[0], by); ctx.lineTo(xs[1], by); ctx.lineTo(xs[1], by + 8 * d); ctx.stroke();
        font(ctx, d, 12.5, 700); ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.fillText('U = 24, p = 0.012', (xs[0] + xs[1]) / 2, by - 8 * d); ctx.restore();
      }
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.3, 0.2);
  }

  // ============================================================ Poster 4: the take-home circuit
  {
    const a = G.flmo_IT, b = G.s1oro_PT;
    const ch = makeChapter({ id: 'ch-circuit', h: 420, tag: 'Stop G · take-home', steps: [
      { a: 0, b: 0.34, t: 'Mirror images after hand lift' },
      { a: 0.34, b: 0.70, t: 'Is it a <b class="cd">corollary discharge</b>?' },
      { a: 0.70, b: 1.01, t: '<span class="fl">FLMo</span> <span class="it">IT</span> up, <span class="s1">S1Oro</span> <span class="pt">PT</span> down' }] });
    out.push({ el: ch.sec, update(p) {
      steps(ch.st, p); const { ctx, cv } = ch, d = ch.dpr, W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      const B = plotBox(W, H, d), q1 = ss(0.02, 0.28, p), q2 = ss(0.36, 0.62, p);
      // mirror traces
      const tr = { x: B.x, y: B.y + B.h * 0.48, w: B.w, h: B.h * 0.46 }, yr = [-10, 20], X = (t) => tr.x + (t - T0) / 6 * tr.w, Y = (v) => tr.y + (1 - (v - yr[0]) / (yr[1] - yr[0])) * tr.h;
      ctx.save(); ctx.globalAlpha = 1 - 0.35 * q2;
      shadeWindow(ctx, d, X, tr.y, tr.y + tr.h, 1); zero(ctx, d, X, Y, -2, 4);
      const up = lerp(-2, 4, q1); band(ctx, X, Y, a.mean, a.sem, T0, DT, C.it, 0.2, up); trace(ctx, d, X, Y, a.mean, T0, DT, C.it, 3, up);
      band(ctx, X, Y, b.mean, b.sem, T0, DT, C.pt, 0.2, up); trace(ctx, d, X, Y, b.mean, T0, DT, C.pt, 3, up);
      ctx.strokeStyle = C.lift; ctx.lineWidth = 1.6 * d; ctx.beginPath(); ctx.moveTo(X(0), tr.y); ctx.lineTo(X(0), tr.y + tr.h); ctx.stroke();
      yTicks(ctx, d, Y, tr.x, [-10, 0, 10, 20]); timeAxis(ctx, d, X, tr.y + tr.h);
      font(ctx, d, 12, 700); ctx.textAlign = 'right'; ctx.fillStyle = C.it; ctx.fillText('FLMo IT', tr.x + tr.w, Y(a.mean[150]) - 10 * d); ctx.fillStyle = C.pt; ctx.fillText('S1Oro PT', tr.x + tr.w, Y(b.mean[150]) + 18 * d);
      ctx.restore();
      // the circuit: two areas, the proposed link
      const top = B.y, hh = B.h * 0.36, bw = B.w * 0.36, L = { x: B.x, y: top }, R = { x: B.x + B.w - bw, y: top };
      const box = (o, col, name, a_) => { ctx.save(); ctx.globalAlpha = a_; ctx.strokeStyle = col; ctx.lineWidth = 2 * d; ctx.fillStyle = 'rgba(15,20,27,.9)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(o.x, o.y, bw, hh, 12 * d) : ctx.rect(o.x, o.y, bw, hh); ctx.fill(); ctx.stroke(); font(ctx, d, 15, 800); ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(name, o.x + 14 * d, o.y + 24 * d); ctx.restore(); };
      const qb = ss(0.3, 0.42, p); box(L, C.fl, 'FLMo', qb); box(R, C.s1, 'S1Oro', qb);
      const cell = (x, y, col, dir, txt, a_) => { ctx.save(); ctx.globalAlpha = a_; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 9 * d, y + 12 * d); ctx.lineTo(x, y - 6 * d); ctx.lineTo(x + 9 * d, y + 12 * d); ctx.closePath(); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5 * d; ctx.beginPath(); ctx.moveTo(x, y - 6 * d); ctx.lineTo(x, y - 16 * d); ctx.stroke();
        ctx.lineWidth = 4 * d; ctx.beginPath(); const ax = x + 26 * d; if (dir > 0) { ctx.moveTo(ax, y + 14 * d); ctx.lineTo(ax, y - 12 * d); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax - 7 * d, y - 6 * d); ctx.lineTo(ax, y - 16 * d); ctx.lineTo(ax + 7 * d, y - 6 * d); ctx.fill(); } else if (dir < 0) { ctx.moveTo(ax, y - 14 * d); ctx.lineTo(ax, y + 10 * d); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax - 7 * d, y + 4 * d); ctx.lineTo(ax, y + 14 * d); ctx.lineTo(ax + 7 * d, y + 4 * d); ctx.fill(); } else { ctx.moveTo(ax - 8 * d, y); ctx.lineTo(ax + 8 * d, y); ctx.stroke(); }
        font(ctx, d, 12, 600); ctx.fillStyle = C.ink2; ctx.textAlign = 'left'; ctx.fillText(txt, ax + 16 * d, y + 5 * d); ctx.restore(); };
      cell(L.x + 26 * d, L.y + hh * 0.48, C.it, 1, 'IT  rise, stay up', qb); cell(L.x + 26 * d, L.y + hh * 0.8, C.pt, -0.5, 'PT  dip slightly', qb * 0.45);
      cell(R.x + 26 * d, R.y + hh * 0.48, C.it, 0, 'IT  near baseline', qb * 0.45); cell(R.x + 26 * d, R.y + hh * 0.8, C.pt, -1, 'PT  fall, stay down', qb);
      if (q2 > 0.001) {
        const s = { x: L.x + bw, y: L.y + hh * 0.48 }, e = { x: R.x, y: R.y + hh * 0.8 };
        ctx.save(); ctx.strokeStyle = C.cd; ctx.lineWidth = 4 * d; ctx.setLineDash([10 * d, 7 * d]); ctx.lineCap = 'round';
        const px = lerp(s.x, e.x, q2), py = lerp(s.y, e.y, q2); ctx.beginPath(); ctx.moveTo(s.x + 6 * d, s.y); ctx.lineTo(px - 6 * d, py); ctx.stroke(); ctx.setLineDash([]);
        if (q2 > 0.96) { const ang = Math.atan2(e.y - s.y, e.x - s.x); ctx.fillStyle = C.cd; ctx.beginPath(); ctx.moveTo(e.x - 2 * d, e.y); ctx.lineTo(e.x - 18 * d * Math.cos(ang - 0.45), e.y - 18 * d * Math.sin(ang - 0.45)); ctx.lineTo(e.x - 18 * d * Math.cos(ang + 0.45), e.y - 18 * d * Math.sin(ang + 0.45)); ctx.fill(); }
        font(ctx, d, 12, 700); ctx.textAlign = 'center'; ctx.globalAlpha = ss(0.5, 0.62, p);
        { const tx = (s.x + e.x) / 2, ty = (s.y + e.y) / 2 - 16 * d, tw = ctx.measureText('proposed corollary discharge').width + 16 * d;
          ctx.fillStyle = 'rgba(7,9,13,.92)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(tx - tw / 2, ty - 13 * d, tw, 19 * d, 9 * d) : ctx.rect(tx - tw / 2, ty - 13 * d, tw, 19 * d); ctx.fill();
          ctx.fillStyle = C.cd; ctx.fillText('proposed corollary discharge', tx, ty); }
        ctx.restore();
      }
    } });
    out[out.length - 1].anchor = anchorFn(ch, 0.5, 0.2);
    out[out.length - 1].slots = () => { const r = ch.cv.getBoundingClientRect(), d = ch.dpr, B = plotBox(ch.cv.width, ch.cv.height, d), hh = B.h * 0.36, bw = B.w * 0.36;
      const Lx = B.x, Rx = B.x + B.w - bw, y0 = B.y; return { it: { x: r.left + (Lx + 52 * d) / d, y: r.top + (y0 + hh * 0.48) / d }, pt: { x: r.left + (Rx + 52 * d) / d, y: r.top + (y0 + hh * 0.8) / d } }; };
  }
  return out;
}
