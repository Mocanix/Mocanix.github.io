// Letters G, I and J on the quick page (MAIN·25b, 2026-12-04), built from poster v14's figures (real_data.py ladder() and hero()), with
// the poster's own arrays (media/gij.json, build/gij.py). Each is a function of p = 0..1, so the clip can be scrubbed.
//   G: one cell's 95 trials -> its average -> that average IS one row of all 122 cells' averages -> their average (the peak as food
//      reaches the mouth).
//   I / J: the IT and PT averages -> each cell's mean 0.5-4 s after hand lift falls into a strip -> the cells sort into their response
//      types -> each type's trace, with its share of this session's cells.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const C = { it: '#00BFBF', pt: '#BF00BF', s1: '#5d9be0', lick: '#E0A000', pim: '#1A9850', lift: '#D93A3A', ink: '#eef1f5', ink2: '#aab3be', ink3: '#6f7986', band: 'rgba(238,241,245,.06)' };
const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
const font = (ctx, d, px, w = 600) => { ctx.font = `${w} ${px * d}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`; };
const fmt = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%';

function shell(id, aria) {
  const sec = document.createElement('section'); sec.className = 'deck ch'; sec.id = id;
  sec.innerHTML = `<div class="scroller"><div class="spacer" style="--h:100"><div class="stage"><canvas class="chc" aria-label="${aria}"></canvas></div></div></div>`;
  document.getElementById('decks').appendChild(sec);
  const cv = sec.querySelector('canvas'), ctx = cv.getContext('2d'); const o = { sec, cv, ctx, d: 1 };
  const size = () => { const r = cv.getBoundingClientRect(); o.d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * o.d); cv.height = Math.round(r.height * o.d); };
  size(); addEventListener('resize', size); return o;
}
// a trace with its SEM band, drawn up to time `upTo`
function curve(ctx, d, X, Y, J, mu, se, col, lw, upTo = 99, a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  if (se) { ctx.fillStyle = col; ctx.globalAlpha = 0.28 * a; ctx.beginPath(); let last = 0;
    for (let i = 0; i < J.n; i++) { const t = J.T0 + i * J.dt; if (t > upTo) break; last = i; const y = Y(mu[i] + se[i]); i ? ctx.lineTo(X(t), y) : ctx.moveTo(X(t), y); }
    for (let i = last; i >= 0; i--) ctx.lineTo(X(J.T0 + i * J.dt), Y(mu[i] - se[i])); ctx.closePath(); ctx.fill(); ctx.globalAlpha = a; }
  ctx.strokeStyle = col; ctx.lineWidth = lw * d; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i < J.n; i++) { const t = J.T0 + i * J.dt; if (t > upTo) break; const y = Y(mu[i]); i ? ctx.lineTo(X(t), y) : ctx.moveTo(X(t), y); }
  ctx.stroke(); ctx.restore();
}
function axisT(ctx, d, X, y, a = 1) {
  ctx.save(); ctx.globalAlpha = a; font(ctx, d, 11, 500); ctx.fillStyle = C.ink3; ctx.textAlign = 'center';
  for (let s = -2; s <= 4; s += 2) ctx.fillText((s > 0 ? '+' : s < 0 ? '−' : '') + Math.abs(s), X(s), y + 14 * d);
  ctx.fillText('time from hand lift (s)', X(1), y + 29 * d); ctx.restore();
}
function vline(ctx, d, x, y0, y1, col, w, a = 1) { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w * d; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); ctx.restore(); }
function wrap(ctx, text, maxW) { const out = []; let ln = ''; for (const w of text.split(' ')) { if (ln && ctx.measureText(ln + ' ' + w).width > maxW) { out.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } if (ln) out.push(ln); return out; }

let JP = null; const getJ = (M) => JP || (JP = fetch(M + 'gij.json').then((r) => r.json()));

// ================================================================================================= G
export async function makeG(M = 'media/') {
  const [J, g1, g2] = await Promise.all([getJ(M), load(M + 'g1t.webp'), load(M + 'g2.webp')]);
  const G = J.G, o = shell('ch-g', 'One S1Oro IT cell over all its trials, then all 122 cells, then their average');
  const LUT = Array.from({ length: 256 }, (_, i) => '#' + J.lut.slice(i * 6, i * 6 + 6));
  const vcol = (v) => LUT[Math.round(clamp((v - G.lim2[0]) / (G.lim2[1] - G.lim2[0]), 0, 1) * 255)];
  const yr1 = [Math.min(-10, ...G.mu1.map((m, i) => m - G.se1[i])), Math.max(...G.mu1.map((m, i) => m + G.se1[i])) * 1.12];
  const yr2 = [Math.min(-6, ...G.mu2.map((m, i) => m - G.se2[i])), Math.max(...G.mu2.map((m, i) => m + G.se2[i])) * 1.18];
  function update(p) {
    const { ctx, cv } = o, d = o.d, W = cv.width, H = cv.height, wide = W / d >= 900; ctx.clearRect(0, 0, W, H);
    const cw = wide ? Math.min(W * 0.56, 820 * d) : W - 64 * d, x0 = wide ? (W - cw) / 2 : 46 * d;
    const hm = { x: x0, y: H * (wide ? 0.15 : 0.14), w: cw, h: H * (wide ? 0.34 : 0.31) }, tr = { x: x0, y: H * (wide ? 0.56 : 0.52), w: cw, h: H * (wide ? 0.24 : 0.24) };
    const X = (t) => tr.x + (t + 2) / 6 * tr.w, XH = (t) => hm.x + (t + 2) / 6 * hm.w;
    const s1 = ss(0.0, 0.06, p), rows = ss(0.02, 0.16, p), dots = ss(0.1, 0.18, p), avg1 = ss(0.16, 0.32, p);
    const swap = ss(0.36, 0.5, p), fly = ss(0.48, 0.64, p), squeeze = ss(0.7, 0.84, p), avg2 = ss(0.76, 0.94, p), note = ss(0.94, 0.99, p);
    // --- the heat maps: 95 trials (step 1) -> 122 cells (step 2), then the 122 rows squeeze down into their average (step 3)
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (swap < 1) { const k = Math.round(G.nT * rows); ctx.globalAlpha = s1 * (1 - swap);
      if (k > 0) ctx.drawImage(g1, 0, 0, g1.naturalWidth, k, hm.x, hm.y, hm.w, hm.h * k / G.nT);
      if (dots > 0) { ctx.globalAlpha = s1 * (1 - swap) * dots; for (let i = 0; i < Math.min(k, G.nT); i++) { const y = hm.y + (i + 0.5) / G.nT * hm.h;
        for (const [key, col] of [['lick', C.lick], ['pim', C.pim]]) { const v = G[key][i]; if (v == null || v < -2 || v > 4) continue; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(XH(v), y, 1.8 * d, 0, 7); ctx.fill(); } } } }
    if (swap > 0) { const yTop = lerp(hm.y, tr.y + tr.h * 0.35, squeeze), hh = lerp(hm.h, tr.h * 0.1, squeeze);
      ctx.globalAlpha = swap * (1 - squeeze); if (squeeze < 1) ctx.drawImage(g2, hm.x, yTop, hm.w, hh); }
    ctx.restore();
    vline(ctx, d, XH(0), hm.y, hm.y + hm.h, C.lift, 2.4, s1 * (1 - squeeze));
    // labels on the map
    font(ctx, d, wide ? 13 : 11.5, 700); ctx.fillStyle = C.ink2; ctx.textAlign = 'left';
    ctx.globalAlpha = s1 * (1 - swap); ctx.fillText(`one cell · ${G.nT} trials`, hm.x, hm.y - 7 * d);
    ctx.globalAlpha = swap * (1 - squeeze); ctx.fillText(`${G.nC} cells · each its average`, hm.x, hm.y - 7 * d); ctx.globalAlpha = 1;
    // --- step 1's average (bottom) -> it flies up as a strip into its own row of the 122
    const Y1 = (v) => tr.y + (1 - (v - yr1[0]) / (yr1[1] - yr1[0])) * tr.h, Y2 = (v) => tr.y + (1 - (v - yr2[0]) / (yr2[1] - yr2[0])) * tr.h;
    if (avg1 > 0 && fly < 1) {
      const a = 1 - ss(0, 0.5, fly);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = C.band; ctx.fillRect(X(0.5), tr.y, X(4) - X(0.5), tr.h); ctx.restore();
      vline(ctx, d, X(0), tr.y, tr.y + tr.h, C.lift, 2.4, a); vline(ctx, d, X(G.ev.lick), tr.y, tr.y + tr.h, C.lick, 1.6, a * 0.9); vline(ctx, d, X(G.ev.pim), tr.y, tr.y + tr.h, C.pim, 1.6, a * 0.9);
      curve(ctx, d, X, Y1, J, G.mu1, G.se1, C.s1, 3, lerp(-2, 4, avg1), a); axisT(ctx, d, X, tr.y + tr.h, a);
      font(ctx, d, wide ? 13 : 11.5, 700); ctx.globalAlpha = a; ctx.fillStyle = C.s1; ctx.textAlign = 'left'; ctx.fillText('its average', tr.x, tr.y - 7 * d); ctx.globalAlpha = 1;
    }
    const rowY = hm.y + (G.row + 0.5) / G.nC * hm.h, rowH = Math.max(2 * d, hm.h / G.nC);
    if (fly > 0 && squeeze < 1) {
      const y = lerp(tr.y + tr.h * 0.5, rowY, fly), h = lerp(tr.h * 0.18, rowH * 1.6, fly), a = 1 - squeeze;
      ctx.save(); ctx.globalAlpha = a; const n = G.rowtrace.length, sw = hm.w / n;
      for (let i = 0; i < n; i++) { ctx.fillStyle = vcol(G.rowtrace[i]); ctx.fillRect(hm.x + i * sw, y - h / 2, sw + 0.6, h); }
      ctx.lineWidth = 2.2 * d; ctx.strokeStyle = '#fff'; ctx.strokeRect(hm.x - 1 * d, y - h / 2 - 1 * d, hm.w + 2 * d, h + 2 * d);
      ctx.lineWidth = 1.4 * d; ctx.strokeStyle = C.lift; ctx.strokeRect(hm.x - 3 * d, y - h / 2 - 3 * d, hm.w + 6 * d, h + 6 * d); ctx.restore();
      const la = ss(0.6, 0.66, p) * (1 - squeeze); if (la > 0) { font(ctx, d, wide ? 15 : 13, 800); ctx.globalAlpha = la; ctx.fillStyle = C.lift; ctx.textAlign = 'right';
        const lt = "this cell's average = one row", lw_ = ctx.measureText(lt).width; ctx.fillStyle = 'rgba(7,9,13,.82)'; ctx.fillRect(hm.x + hm.w - lw_ - 8 * d, y - h / 2 - 27 * d, lw_ + 10 * d, 20 * d);
        ctx.fillStyle = '#ff6b5e'; ctx.fillText(lt, hm.x + hm.w - 3 * d, y - h / 2 - 12 * d); ctx.globalAlpha = 1; }
    }
    // --- step 3: their average
    if (avg2 > 0) {
      ctx.save(); ctx.fillStyle = C.band; ctx.fillRect(X(0.5), tr.y, X(4) - X(0.5), tr.h); ctx.restore();
      vline(ctx, d, X(0), tr.y, tr.y + tr.h, C.lift, 2.4); vline(ctx, d, X(G.ev.lick), tr.y, tr.y + tr.h, C.lick, 1.6, 0.9); vline(ctx, d, X(G.ev.pim), tr.y, tr.y + tr.h, C.pim, 1.6, 0.9);
      ctx.save(); ctx.strokeStyle = 'rgba(238,241,245,.28)'; ctx.lineWidth = d; ctx.setLineDash([3 * d, 4 * d]); ctx.beginPath(); ctx.moveTo(tr.x, Y2(0)); ctx.lineTo(tr.x + tr.w, Y2(0)); ctx.stroke(); ctx.restore();
      curve(ctx, d, X, Y2, J, G.mu2, G.se2, C.s1, 3.6, lerp(-2, 4, avg2)); axisT(ctx, d, X, tr.y + tr.h);
      font(ctx, d, wide ? 13 : 11.5, 700); ctx.fillStyle = C.s1; ctx.textAlign = 'left'; ctx.fillText(`average of all ${G.nC} · mean ± SEM`, tr.x, tr.y - 7 * d);
      if (note > 0) { let ip = 0; G.mu2.forEach((v, i) => { if (v > G.mu2[ip]) ip = i; }); const px = X(J.T0 + ip * J.dt), py = Y2(G.mu2[ip]);
        ctx.globalAlpha = note; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8 * d; ctx.beginPath(); ctx.moveTo(px + 10 * d, py); ctx.lineTo(px + 40 * d, py + 8 * d); ctx.stroke();
        font(ctx, d, wide ? 15 : 13, 800); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText('food reaches the mouth', px + 44 * d, py + 12 * d); ctx.globalAlpha = 1; }
      // 5 % bar
      ctx.strokeStyle = 'rgba(233,237,242,.6)'; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.moveTo(tr.x - 10 * d, Y2(0)); ctx.lineTo(tr.x - 10 * d, Y2(5)); ctx.stroke();
      font(ctx, d, 10.5, 500); ctx.fillStyle = C.ink3; ctx.textAlign = 'right'; ctx.fillText('5%', tr.x - 14 * d, (Y2(0) + Y2(5)) / 2 + 3 * d);
    }
  }
  return { el: o.sec, update };
}

// ================================================================================================= I / J
export async function makeIJ(letter, M = 'media/') {
  const J = await getJ(M), A = J[letter], area = letter === 'I' ? 'S1Oro' : 'FLMo';
  const o = shell('ch-' + letter.toLowerCase() + 'j', `${area}: IT and PT averages, each cell by response type, each type's trace`);
  const TCOL = { IT: C.it, PT: C.pt };
  const LIFT = { '#006B6B': '#2E9C9C', '#7A007A': '#A640A6' };   // NB·43: the poster's darkest type shades, lifted for the dark page
  for (const typ of ['IT', 'PT']) A[typ].shades = A[typ].shades.map((c) => LIFT[c] || c);
  const all = [...A.IT.mu.map((m, i) => [m - A.IT.se[i], m + A.IT.se[i]]), ...A.PT.mu.map((m, i) => [m - A.PT.se[i], m + A.PT.se[i]])].flat();
  const yrA = [Math.min(...all) - 1, Math.max(...all) + 1];
  const vals = [...A.IT.v, ...A.PT.v].filter((v) => v != null).sort((a, b) => a - b);
  const yrS = [vals[Math.floor(vals.length * 0.005)] - 2, vals[vals.length - 1] + 2];
  // a fixed jitter per cell (deterministic), and each type's sub-column
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const jit = { IT: A.IT.v.map(() => rnd() - 0.5), PT: A.PT.v.map(() => rnd() - 0.5) };
  function update(p) {
    const { ctx, cv } = o, d = o.d, W = cv.width, H = cv.height, wide = W / d >= 900; ctx.clearRect(0, 0, W, H);
    const R = wide
      ? { a: { x: W * 0.09, y: H * 0.15, w: W * 0.44, h: H * 0.36 }, s: { x: W * 0.62, y: H * 0.15, w: W * 0.3, h: H * 0.36 }, t: { y: H * 0.6, h: H * 0.2 }, cap: H * 0.875 }
      : { a: { x: 40 * d, y: H * 0.125, w: W - 56 * d, h: H * 0.2 }, s: { x: 40 * d, y: H * 0.39, w: W - 56 * d, h: H * 0.19 }, t: { y: H * 0.635, h: H * 0.165 }, cap: H * 0.835 };
    const qa = ss(0, 0.24, p), qb = ss(0.28, 0.48, p), qc = ss(0.52, 0.68, p), qd = ss(0.72, 0.95, p);
    // --- 1: the averages, the handling window shaded
    const a = R.a, XA = (t) => a.x + (t + 2) / 6 * a.w, YA = (v) => a.y + (1 - (v - yrA[0]) / (yrA[1] - yrA[0])) * a.h;
    ctx.fillStyle = C.band; ctx.fillRect(XA(0.5), a.y, XA(4) - XA(0.5), a.h);
    ctx.save(); ctx.strokeStyle = 'rgba(238,241,245,.28)'; ctx.lineWidth = d; ctx.setLineDash([3 * d, 4 * d]); ctx.beginPath(); ctx.moveTo(a.x, YA(0)); ctx.lineTo(a.x + a.w, YA(0)); ctx.stroke(); ctx.restore();
    vline(ctx, d, XA(0), a.y, a.y + a.h, C.lift, 2.4);
    for (const typ of ['IT', 'PT']) curve(ctx, d, XA, YA, J, A[typ].mu, A[typ].se, TCOL[typ], 3.2, lerp(-2, 4, qa));
    axisT(ctx, d, XA, a.y + a.h, 1);
    if (qa > 0.9) { font(ctx, d, wide ? 13 : 11.5, 800); ctx.textAlign = 'right'; ctx.globalAlpha = ss(0.9, 1, qa);
      const ends = ['IT', 'PT'].map((t) => [t, A[t].mu[A[t].mu.length - 1]]).sort((x, y) => y[1] - x[1]);
      const i2 = Math.round((2 - J.T0) / J.dt);
      ends.forEach(([t], k) => { const seg = A[t].mu.slice(i2).map((m, i) => (k ? m - A[t].se[i2 + i] : m + A[t].se[i2 + i]));
        const y = k ? YA(Math.min(...seg)) + 17 * d : YA(Math.max(...seg)) - 8 * d, txt = `${t} · ${A[t].n} cells`, tw = ctx.measureText(txt).width;
        ctx.fillStyle = 'rgba(7,9,13,.8)'; ctx.fillRect(a.x + a.w - tw - 6 * d, y - 13 * d, tw + 8 * d, 17 * d); ctx.fillStyle = TCOL[t]; ctx.fillText(txt, a.x + a.w - 2 * d, y); });
      ctx.globalAlpha = 1; }
    font(ctx, d, wide ? 13 : 11.5, 700); ctx.fillStyle = C.ink2; ctx.textAlign = 'left'; ctx.fillText('average of all cells · mean ± SEM', a.x, a.y - 7 * d);
    // --- 2 and 3: each cell's mean in the window falls into the strip, then sorts into its response type
    const s = R.s, YS = (v) => s.y + (1 - (v - yrS[0]) / (yrS[1] - yrS[0])) * s.h;
    if (qb > 0) {
      // the wedge: the window -> the strip
      ctx.save(); ctx.globalAlpha = 0.5 * qb; ctx.fillStyle = 'rgba(238,241,245,.07)'; ctx.beginPath();
      if (wide) { ctx.moveTo(XA(4), a.y); ctx.lineTo(s.x, s.y); ctx.lineTo(s.x, s.y + s.h); ctx.lineTo(XA(4), a.y + a.h); }
      else { ctx.moveTo(XA(0.5), a.y + a.h + 34 * d); ctx.lineTo(XA(4), a.y + a.h + 34 * d); ctx.lineTo(s.x + s.w, s.y); ctx.lineTo(s.x, s.y); }
      ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.save(); ctx.globalAlpha = qb; ctx.strokeStyle = 'rgba(238,241,245,.3)'; ctx.lineWidth = d; ctx.setLineDash([4 * d, 3 * d]); ctx.beginPath(); ctx.moveTo(s.x, YS(0)); ctx.lineTo(s.x + s.w, YS(0)); ctx.stroke(); ctx.restore();
      const KT = A.IT.K + A.PT.K, gap = 1.0, unit = s.w / (KT + gap + 0.6), colX = { IT: s.x + unit * (A.IT.K / 2 + 0.3), PT: s.x + unit * (A.IT.K + gap + A.PT.K / 2 + 0.3) };
      const subX = (typ, j) => (typ === 'IT' ? s.x + unit * (j + 0.8) : s.x + unit * (A.IT.K + gap + j + 0.8));
      const dotR = Math.max(1.6 * d, Math.min(3 * d, unit * 0.05));
      for (const typ of ['IT', 'PT']) {
        const Ad = A[typ], n = Ad.v.length;
        for (let i = 0; i < n; i++) {
          const v = Ad.v[i]; if (v == null) continue; const st = clamp((qb * 1.6 - (i / n) * 0.6), 0, 1); if (st <= 0) continue;
          const j = Ad.lab[i], x0 = XA(0.5 + (i % 37) / 37 * 3.5), y0 = YA(v), x1 = colX[typ] + jit[typ][i] * unit * 1.1, y1 = YS(v);
          const x2 = subX(typ, j) + jit[typ][i] * unit * 0.55, e = st * st * (3 - 2 * st), xx = lerp(lerp(x0, x1, e), x2, qc), yy = lerp(y0, y1, e);
          ctx.globalAlpha = 0.85; ctx.fillStyle = qc > 0.5 ? Ad.shades[j] : TCOL[typ]; ctx.beginPath(); ctx.arc(xx, yy, dotR, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
        // after sorting: numbered type dots under the strip, the median bar, its value and the test
        if (qc > 0.85) { const al = ss(0.85, 1, qc); ctx.globalAlpha = al;
          for (let j = 0; j < Ad.K; j++) { const x = subX(typ, j); ctx.fillStyle = Ad.shades[j]; ctx.beginPath(); ctx.arc(x, s.y + s.h + 12 * d, 8 * d, 0, 7); ctx.fill(); font(ctx, d, 10.5, 800); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(String(j + 1), x, s.y + s.h + 15.5 * d); }
          const xa = subX(typ, 0) - unit * 0.45, xb = subX(typ, Ad.K - 1) + unit * 0.45, ym = YS(Ad.median);
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5 * d; ctx.beginPath(); ctx.moveTo(xa, ym); ctx.lineTo(xb, ym); ctx.stroke();
          font(ctx, d, wide ? 13 : 11.5, 800); ctx.fillStyle = C.ink;
          if (wide) { ctx.textAlign = 'left'; ctx.fillText(fmt(Ad.median), xb + 4 * d, ym + 4 * d); } else { const tw_ = ctx.measureText(fmt(Ad.median)).width; ctx.fillStyle = 'rgba(7,9,13,.8)'; ctx.fillRect(xb - tw_ - 4 * d, ym - 19 * d, tw_ + 6 * d, 15 * d); ctx.fillStyle = C.ink; ctx.textAlign = 'right'; ctx.fillText(fmt(Ad.median), xb, ym - 7 * d); }
          font(ctx, d, wide ? 16 : 13.5, 800); ctx.fillStyle = TCOL[typ]; ctx.textAlign = 'center'; ctx.fillText(`${typ}  ${Ad.stars}`, (xa + xb) / 2, s.y - 6 * d); ctx.globalAlpha = 1; }
      }
      if (qc < 0.85) { font(ctx, d, wide ? 13 : 11.5, 700); ctx.globalAlpha = qb * (1 - ss(0.6, 0.85, qc)); ctx.fillStyle = C.ink2; ctx.textAlign = 'left'; ctx.fillText('each cell: its mean 0.5–4 s after hand lift', s.x, s.y - 7 * d); ctx.globalAlpha = 1; }
    }
    // --- 4: each response type's trace, in its dots' colour, with its share of this session's cells
    if (qd > 0) {
      const colW = wide ? W * 0.38 : (W - 56 * d) / 2 - 8 * d;
      ['IT', 'PT'].forEach((typ, c) => {
        const Ad = A[typ], x0 = wide ? W * (0.09 + c * 0.45) : 40 * d + c * (colW + 16 * d), tw = wide ? colW * 0.55 : colW, row = R.t.h / Ad.K;
        const X = (t) => x0 + (t + 2) / 6 * tw;
        font(ctx, d, wide ? 14 : 12, 800); ctx.fillStyle = TCOL[typ]; ctx.textAlign = 'left'; ctx.globalAlpha = ss(0, 0.2, qd); ctx.fillText(`${typ} response types`, x0, R.t.y - 8 * d); ctx.globalAlpha = 1;
        for (let j = 0; j < Ad.K; j++) {
          const q = ss(j * 0.18, 0.4 + j * 0.18, qd); if (q <= 0) continue;
          const lo = Math.min(0, ...Ad.tmu[j]), hi = Math.max(0, ...Ad.tmu[j]), y0 = R.t.y + j * row, Y = (v) => y0 + row * 0.9 - (v - lo) / Math.max(1e-6, hi - lo) * row * 0.8;
          ctx.save(); ctx.strokeStyle = 'rgba(238,241,245,.25)'; ctx.lineWidth = d; ctx.setLineDash([3 * d, 3 * d]); ctx.beginPath(); ctx.moveTo(x0, Y(0)); ctx.lineTo(x0 + tw, Y(0)); ctx.stroke(); ctx.restore();
          vline(ctx, d, X(0), y0 + row * 0.05, y0 + row * 0.95, C.lift, 1.6, q);
          curve(ctx, d, X, Y, J, Ad.tmu[j], Ad.tse[j], Ad.shades[j], 2.4, lerp(-2, 4, q));
          if (q > 0.6) { ctx.globalAlpha = ss(0.6, 1, q); const ty = y0 + row * 0.5;
            if (wide) { font(ctx, d, 13, 800); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText((Ad.hand[j] >= 0 ? '+' : '−') + Math.abs(Ad.hand[j]).toFixed(0) + '%', x0 + tw + 8 * d, ty + 4 * d);   // as the poster: whole %
              ctx.fillStyle = Ad.shades[j]; ctx.beginPath(); ctx.arc(x0 + tw + 62 * d, ty, 8 * d, 0, 7); ctx.fill(); font(ctx, d, 10.5, 800); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(String(j + 1), x0 + tw + 62 * d, ty + 3.5 * d);
              font(ctx, d, 12.5, 700); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText(Ad.names[j], x0 + tw + 76 * d, ty - 2 * d); ctx.fillStyle = C.ink2; ctx.fillText(`${Ad.share[j]}% of cells`, x0 + tw + 76 * d, ty + 13 * d); }
            else { font(ctx, d, 10.5, 800); ctx.fillStyle = Ad.shades[j]; ctx.textAlign = 'right'; ctx.fillText(`${j + 1} · ${Ad.share[j]}%`, x0 + tw, y0 + row * 0.22); }
            ctx.globalAlpha = 1; }
        }
      });
      // where the types and the % come from (the poster's wording)
      const ca = ss(0.3, 0.7, qd); if (ca > 0) { font(ctx, d, wide ? 11.5 : 9.5, 500); ctx.fillStyle = C.ink3; ctx.textAlign = 'left'; ctx.globalAlpha = ca;
        const [ni, mi] = A.IT.pool, [np_, mp] = A.PT.pool;
        const txt = `Response types: found by clustering every ${area} cell recorded at 30 frames/s, one type at a time (IT: ${ni.toLocaleString('en-US')} cells from ${mi} mice; PT: ${np_.toLocaleString('en-US')} cells from ${mp} mice). Shown here on this session's cells; % = share of this session's cells.`;
        const lines = wrap(ctx, txt, W - (wide ? W * 0.18 : 48 * d)); lines.forEach((l, k) => ctx.fillText(l, wide ? W * 0.09 : 24 * d, R.cap + k * (wide ? 15 : 12.5) * d)); ctx.globalAlpha = 1; }
    }
  }
  function label(p) {
    const qd = ss(0.72, 0.95, p); if (qd <= 0) return null;
    const j = Math.max(0, ...[0, 1, 2].filter((k) => qd >= k * 0.18));
    const line = (typ) => { const Ad = A[typ], k = Math.min(j, Ad.K - 1); return `<span style="color:${TCOL[typ]}">${typ} ${k + 1}</span> · ${Ad.names[k]} · ${Ad.share[k]}%`; };
    return line('IT') + '<br>' + line('PT');
  }
  return { el: o.sec, update, label };
}
