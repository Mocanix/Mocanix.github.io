// Letters G, I and J on the quick page (MAIN·25b, 2026-12-04), built from poster v14's figures (real_data.py ladder() and hero()), with
// the poster's own arrays (media/gij.json, build/gij.py). Each is a function of p = 0..1, so the clip can be scrubbed.
//   G: one cell's 95 trials -> its average -> that average IS one row of all 122 cells' averages -> their average (the peak as food
//      reaches the mouth).
//   I / J: the IT and PT averages -> each cell's mean 0.5-4 s after hand lift falls into a strip -> the cells sort into their response
//      types -> each type's trace, with its share of this session's cells.
// v12 (MAIN·25b 2026-12-05, Mo 07:24: "show a movie of a single cell from my recordings ... zoom in on ONE bright and nice dynamics
// neuron and make the dynamic clip just loop"): while G shows one cell's trials and its dot (p 0-0.67), the same cell plays in a small
// square: its real registered two-photon movie (suite2p data.bin, one trial, 105 frames at the recorded 30.27 frames/s), its outline
// ringed, its dF/F under it with a playhead. It loops on the wall clock while the part plays. Data: media/g1cell.json + g1cell.webp
// (build/g1cell.py 51 105 72 --write: an 80 µm square at 1.115 µm/px, Experiment.xml widthUM / pixelX). makeIJ is unchanged; without
// the movie files G draws as before.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// a type's number on its own colour: dark on the pale shades (type 3's near-white circle hid a white "3"; MAIN·25b 12-04 21:4x)
const onShade = (c) => { const n = parseInt(String(c).slice(1, 7), 16); return 0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255) > 170 ? '#0b0e13' : '#fff'; };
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
// G's example cell in the real recording (v12); null if the files are missing, and G then draws as before
const getMovie = (M) => Promise.all([fetch(M + 'g1cell.json?v=2').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }), load(M + 'g1cell.webp?v=2')])
  .then(([info, img]) => ({ info, img })).catch(() => null);
// the looping movie: the frame on the wall clock, the cell's outline, a 20 µm bar; under (laptop) or beside (phone) it, the cell's dF/F
// over the loop with a playhead. All in canvas px; `a` fades it.
function drawMovie(ctx, d, mv, L, a) {
  const { info: I, img } = mv, n = I.n, fi = Math.floor((performance.now() / 1000) * I.fps) % n, S = L.S, k = S / I.crop.size;
  ctx.save(); ctx.globalAlpha = a;
  font(ctx, d, L.wide ? 13 : 11.5, 700); ctx.textAlign = 'left'; ctx.fillStyle = C.ink2;
  const w1 = ctx.measureText('One ').width, w2 = ctx.measureText('S1Oro ').width, w3 = ctx.measureText('IT').width;
  ctx.fillText('One ', L.x, L.ly); ctx.fillStyle = C.s1; ctx.fillText('S1Oro ', L.x + w1, L.ly); ctx.fillStyle = C.it; ctx.fillText('IT', L.x + w1 + w2, L.ly);
  ctx.fillStyle = C.ink2; ctx.fillText(' neuron, real recording', L.x + w1 + w2 + w3, L.ly);
  // the frame, smoothly scaled, in a rounded square
  ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(L.x, L.y, S, S, 8 * d); else ctx.rect(L.x, L.y, S, S); ctx.clip();
  ctx.fillStyle = '#000'; ctx.fillRect(L.x, L.y, S, S); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (fi % I.cols) * I.fw, Math.floor(fi / I.cols) * I.fw, I.fw, I.fw, L.x, L.y, S, S); ctx.restore();
  ctx.strokeStyle = 'rgba(238,241,245,.18)'; ctx.lineWidth = d; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(L.x, L.y, S, S, 8 * d); else ctx.rect(L.x, L.y, S, S); ctx.stroke();
  // the cell's outline: the boundary of suite2p's soma pixels (no dilation), thin, in its type's colour
  ctx.strokeStyle = C.it; ctx.lineWidth = 1.2 * d; ctx.lineJoin = 'round'; ctx.beginPath();
  I.outline.forEach(([x, y], i) => { const X = L.x + x * k, Y = L.y + y * k; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.stroke();
  // 20 µm
  const bar = 20 / I.um_per_px_raw * k, bx = L.x + S - 10 * d - bar, by = L.y + S - 10 * d;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4 * d; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bar, by); ctx.stroke();
  font(ctx, d, 10, 700); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText('20 µm', bx + bar / 2, by - 5 * d);
  // the cell's dF/F over the loop and the playhead
  const v = I.dff, lo = Math.min(0, ...v) - 8, hi = Math.max(...v) + 8, T = L.t;
  const X = (i) => T.x + i / (n - 1) * T.w, Y = (u) => T.y + (1 - (u - lo) / (hi - lo)) * T.h;
  ctx.save(); ctx.strokeStyle = 'rgba(238,241,245,.28)'; ctx.lineWidth = d; ctx.setLineDash([3 * d, 4 * d]); ctx.beginPath(); ctx.moveTo(T.x, Y(0)); ctx.lineTo(T.x + T.w, Y(0)); ctx.stroke(); ctx.restore();
  ctx.strokeStyle = C.it; ctx.lineWidth = 2 * d; ctx.beginPath(); v.forEach((u, i) => (i ? ctx.lineTo(X(i), Y(u)) : ctx.moveTo(X(i), Y(u)))); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4 * d; ctx.beginPath(); ctx.moveTo(X(fi), T.y); ctx.lineTo(X(fi), T.y + T.h); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X(fi), Y(v[fi]), 3.2 * d, 0, 7); ctx.fill();
  // a 100 % dF/F bar at the right end, and what the line is
  const yb = Y(0), yt = Y(100); ctx.strokeStyle = C.ink2; ctx.lineWidth = 1.6 * d; ctx.beginPath(); ctx.moveTo(T.x + T.w + 6 * d, yb); ctx.lineTo(T.x + T.w + 6 * d, yt); ctx.stroke();
  font(ctx, d, 10, 600); ctx.fillStyle = C.ink3; ctx.textAlign = 'left'; ctx.save(); ctx.translate(T.x + T.w + 18 * d, (yb + yt) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('100%', 0, 0); ctx.restore();
  font(ctx, d, L.wide ? 11.5 : 10.5, 600); ctx.fillStyle = C.ink3; ctx.textAlign = 'left';
  const secs = `${(n / I.fps).toFixed(1)} s, real speed`;
  if (L.wide) ctx.fillText(`this cell's ΔF/F · ${secs}`, T.x, T.y - 6 * d);
  else { ctx.fillText("this cell's ΔF/F", T.x, T.y - 6 * d); ctx.fillText(secs, T.x, T.y + T.h + 14 * d); }
  ctx.restore();
}

// ================================================================================================= G
// As poster v17-v19 (real_data.py ladder2(); Mo 09:48: "showing just the [heat map] emphasizing it's ONE cell each trial, then ... ONE cell
// from all (scatter) and then ... distinct types contribute to a population average"):
//   1 one cell, every trial (heat map, each trial's lick and pellet-in-mouth dots) -> 2 its trials average to one dot (x = mean -0.6 to
//   -0.1 s, food reaching the mouth; y = mean 0.5-4 s, handling), then every cell's dot, coloured by response type, the example ringed ->
//   3 each type's average, then the average of all 122 (mean +- SEM) on top.
export async function makeG(M = 'media/') {
  const [J, g1, mv] = await Promise.all([getJ(M), load(M + 'g1t.webp'), getMovie(M)]);
  const G = J.G, o = shell('ch-g', 'One S1Oro IT cell over all its trials, and a looping clip of it in the real recording; every cell as one dot by response type; the types and their average');
  const LIFT = { '#006B6B': '#2B7D7D', '#7FE0E0': '#C4F8F8', '#7A007A': '#8E2E8E', '#E58AE5': '#F6BDF6' }, SH = G.shades.map((c) => LIFT[c] || c);
  const xs = G.xv.filter((v) => v != null), ys = G.yv.filter((v) => v != null);
  const xr = [Math.min(...xs) - 4, Math.max(...xs) + 8], yr = [Math.min(...ys) - 3, Math.max(...ys) + 4];
  const all3 = [...G.tmu.flat(), ...G.mu2.map((m, i) => m + G.se2[i]), ...G.mu2.map((m, i) => m - G.se2[i])].filter((v) => v != null);
  const y3 = [Math.min(...all3) - 1.5, Math.max(...all3) + 2];
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); const order = G.xv.map((_, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  function update(p) {
    const { ctx, cv } = o, d = o.d, W = cv.width, H = cv.height, wide = W / d >= 900; ctx.clearRect(0, 0, W, H);
    const cw = wide ? Math.min(W * 0.4, 640 * d) : W - 64 * d;
    // phones: the two plots share what is left after fixed room for the text rows between them and above the footnote. On a shorter
    // picture (the tour's words below it, MAIN·25b 12-04 21:3x, NB·43: the footnote ran into "time from hand lift (s)") the plots
    // shrink, never the gaps; at full phone height this is the first layout to within a pixel
    const gA = Math.max(H * 0.08, 44 * d), gB = Math.max(H * 0.055, 44 * d), capG = Math.min(H * 0.845, H - 90 * d), kG = (capG - gB - gA - H * 0.13) / (H * 0.58);
    const top = wide ? { x: W * 0.08, y: H * 0.16, w: cw, h: H * 0.6 } : { x: 46 * d, y: H * 0.13, w: cw, h: H * 0.36 * kG };
    const bot = wide ? { x: W * 0.56, y: H * 0.16, w: W * 0.34, h: H * 0.6 } : { x: 46 * d, y: H * 0.13 + H * 0.36 * kG + gA, w: cw, h: H * 0.22 * kG };
    const q1 = ss(0.0, 0.2, p), dots1 = ss(0.12, 0.22, p), col = ss(0.27, 0.4, p), one = ss(0.38, 0.46, p), others = ss(0.46, 0.6, p), tint = ss(0.58, 0.66, p);
    const tr = ss(0.68, 0.86, p), allm = ss(0.84, 0.97, p);
    const XS = (v) => top.x + (v - xr[0]) / (xr[1] - xr[0]) * top.w, YS = (v) => top.y + (1 - (v - yr[0]) / (yr[1] - yr[0])) * top.h, XH = (t) => top.x + (t + 2) / 6 * top.w;
    const cx = XS(G.xv[G.cell]), cy = YS(G.yv[G.cell]);
    // --- 1: one cell, every trial; then the map collapses into the one dot its trials average to
    if (col < 1) {
      const k = Math.round(G.nT * q1), x = lerp(top.x, cx, col), y = lerp(top.y, cy, col), w = lerp(top.w, 0, col), h = lerp(top.h, 0, col);
      ctx.save(); ctx.globalAlpha = 1 - col * 0.3; ctx.imageSmoothingEnabled = false; if (k > 0) ctx.drawImage(g1, 0, 0, g1.naturalWidth, k, x, y, w, h * k / G.nT);
      if (dots1 > 0 && col < 0.2) { ctx.globalAlpha = dots1 * (1 - col * 5); for (let i = 0; i < k; i++) { const yy = top.y + (i + 0.5) / G.nT * top.h;
        for (const [key, c] of [['lick', C.lick], ['pim', C.pim]]) { const v = G[key][i]; if (v == null || v < -2 || v > 4) continue; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(XH(v), yy, 1.8 * d, 0, 7); ctx.fill(); } } }
      ctx.restore();
      if (col < 0.3) { vline(ctx, d, XH(0), top.y, top.y + top.h, C.lift, 2.4, 1 - col / 0.3); axisT(ctx, d, XH, top.y + top.h, q1 * (1 - col / 0.3));
        font(ctx, d, wide ? 13 : 11.5, 700); ctx.fillStyle = C.ink2; ctx.textAlign = 'left'; ctx.globalAlpha = q1 * (1 - col / 0.3); ctx.fillText(`one cell · ${G.nT} trials`, top.x, top.y - 7 * d); ctx.globalAlpha = 1; }
    }
    // --- 2: the scatter: axes, the example cell's dot, then every cell, then coloured by type
    if (col > 0.6) {
      const ax = ss(0.6, 1, col);
      ctx.save(); ctx.globalAlpha = ax; ctx.strokeStyle = 'rgba(238,241,245,.3)'; ctx.lineWidth = d; ctx.setLineDash([4 * d, 3 * d]); ctx.beginPath(); ctx.moveTo(top.x, YS(0)); ctx.lineTo(top.x + top.w, YS(0)); ctx.stroke();
      ctx.setLineDash([]); ctx.strokeStyle = 'rgba(238,241,245,.15)'; ctx.beginPath(); ctx.moveTo(XS(0), top.y); ctx.lineTo(XS(0), top.y + top.h); ctx.stroke();
      font(ctx, d, 11, 600); ctx.fillStyle = C.ink2; ctx.textAlign = 'center'; ctx.fillText('as food reaches the mouth (%)', top.x + top.w / 2, top.y + top.h + 18 * d);
      for (const v of [0, 25, 50]) { if (v < xr[0] || v > xr[1]) continue; ctx.fillStyle = C.ink3; ctx.fillText((v ? '+' : '') + v, XS(v), top.y + top.h + 4 * d); }
      ctx.save(); ctx.translate(top.x - 22 * d, top.y + top.h / 2); ctx.rotate(-Math.PI / 2); ctx.fillStyle = C.ink2; ctx.fillText('while handling (%)', 0, 0); ctx.restore();
      ctx.textAlign = 'right'; ctx.fillStyle = C.ink3; for (const v of [-20, 0, 20]) if (v > yr[0] && v < yr[1]) ctx.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), top.x - 6 * d, YS(v) + 4 * d);
      ctx.restore();
      const r = Math.max(2.4 * d, Math.min(4 * d, top.w / 120));
      order.forEach((i, n) => {
        if (i === G.cell) return; const v = G.xv[i], w = G.yv[i]; if (v == null || w == null) return;
        const a = clamp(others * 1.6 - (n / order.length) * 0.6, 0, 1); if (a <= 0) return;
        ctx.globalAlpha = 0.9 * a; ctx.fillStyle = tint > 0.5 ? SH[G.lab[i]] : '#9aa3ad'; ctx.beginPath(); ctx.arc(XS(v), YS(w), r, 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1; const ec = tint > 0.5 ? SH[G.lab[G.cell]] : '#eef1f5';
      ctx.fillStyle = ec; ctx.beginPath(); ctx.arc(cx, cy, r * 1.3, 0, 7); ctx.fill();
      if (one > 0) { ctx.globalAlpha = one; ctx.strokeStyle = C.lift; ctx.lineWidth = 2.6 * d; ctx.beginPath(); ctx.arc(cx, cy, 11 * d, 0, 7); ctx.stroke();
        font(ctx, d, wide ? 14 : 12.5, 800); ctx.fillStyle = '#ff6b5e'; ctx.textAlign = 'right'; ctx.fillText('example cell', cx - 14 * d, cy - 14 * d);
        const lab2 = 'average its trials = one dot'; if (others < 0.9) { ctx.globalAlpha = one * (1 - others); ctx.fillText(lab2, top.x + top.w, top.y + top.h - 8 * d); }
        ctx.globalAlpha = 1; }
      if (tint > 0.5) { ctx.globalAlpha = ss(0.5, 1, tint);   // the type numbers at the left edge, level with their clouds
        for (let j = 0; j < G.K; j++) { const v = G.yv.filter((_, i) => G.lab[i] === j).sort((a, b) => a - b), m = v[v.length >> 1]; const x = top.x + 12 * d, y = YS(m);
          ctx.fillStyle = SH[j]; ctx.beginPath(); ctx.arc(x, y, 9 * d, 0, 7); ctx.fill(); font(ctx, d, 11, 800); ctx.fillStyle = onShade(SH[j]); ctx.textAlign = 'center'; ctx.fillText(String(j + 1), x, y + 4 * d); }
        ctx.globalAlpha = 1; }
      font(ctx, d, wide ? 13 : 11.5, 700); ctx.fillStyle = C.ink2; ctx.textAlign = 'left'; ctx.globalAlpha = ax;
      ctx.fillText(tint > 0.5 ? `${G.nC} cells · colour = response type` : others > 0 ? `${G.nC} cells · one dot each` : 'one cell, all its trials averaged', top.x, top.y - 7 * d); ctx.globalAlpha = 1;
    }
    // --- v12: the same cell in the real recording, looping, in the room the types' panel takes later (laptop: right of the map; phone:
    // under it, between its axis title and the footnote line, the movie on the left and its dF/F beside it). Gone before the types come.
    const mvA = mv ? ss(0.0, 0.05, p) * (1 - ss(0.6, 0.67, p)) : 0;
    if (mvA > 0) {
      let L;
      if (wide) { const S = Math.min(260 * d, bot.h * 0.62, bot.w * 0.62), x = bot.x + (bot.w - S) / 2, y = bot.y + 22 * d;
        L = { wide, S, x, y, ly: y - 8 * d, t: { x, y: y + S + 26 * d, w: S - 30 * d, h: Math.min(60 * d, bot.y + bot.h - (y + S + 26 * d)) } }; }
      else { const yA = top.y + top.h + 40 * d, yB = Math.min(H - 10 * d, capG + 30 * d), S = clamp(Math.min(yB - yA - 22 * d, (W - 64 * d) * 0.5, 200 * d), 60 * d, 200 * d);
        const y = yA + 20 * d, tx = top.x + S + 14 * d, th = Math.min(S * 0.6, 90 * d);
        L = { wide, S, x: top.x, y, ly: y - 8 * d, t: { x: tx, y: y + (S - th) / 2 + 6 * d, w: W - tx - 36 * d, h: th } }; }
      if (L.t.h > 12 * d && L.t.w > 40 * d) drawMovie(ctx, d, mv, L, mvA);
    }
    // --- 3: the types make the average
    if (tr > 0) {
      const X = (t) => bot.x + (t + 2) / 6 * bot.w, Y = (v) => bot.y + (1 - (v - y3[0]) / (y3[1] - y3[0])) * bot.h;
      ctx.fillStyle = C.band; ctx.fillRect(X(0.5), bot.y, X(4) - X(0.5), bot.h);
      ctx.save(); ctx.strokeStyle = 'rgba(238,241,245,.28)'; ctx.lineWidth = d; ctx.setLineDash([3 * d, 4 * d]); ctx.beginPath(); ctx.moveTo(bot.x, Y(0)); ctx.lineTo(bot.x + bot.w, Y(0)); ctx.stroke(); ctx.restore();
      vline(ctx, d, X(0), bot.y, bot.y + bot.h, C.lift, 2.4);
      for (let j = 0; j < G.K; j++) { const q = ss(j * 0.2, 0.5 + j * 0.2, tr); if (q <= 0) continue; curve(ctx, d, X, Y, J, G.tmu[j], null, SH[j], 2.6, lerp(-2, 4, q));
        if (q > 0.9) { font(ctx, d, wide ? 13 : 11.5, 800); ctx.fillStyle = SH[j]; ctx.textAlign = 'right'; const yv_ = clamp(Y(G.tmu[j][G.tmu[j].length - 1]) - 7 * d, bot.y + 34 * d, bot.y + bot.h - 16 * d); ctx.fillText(`${j + 1} · ${G.share[j]}%`, bot.x + bot.w, yv_); } }
      if (allm > 0) { curve(ctx, d, X, Y, J, G.mu2, G.se2, C.s1, 4.6, lerp(-2, 4, allm));
        if (allm > 0.9) { font(ctx, d, wide ? 14 : 12.5, 800); const t_ = `all ${G.nC} cells (thick)`, tw_ = ctx.measureText(t_).width; ctx.fillStyle = 'rgba(7,9,13,.82)'; ctx.fillRect(bot.x + bot.w - tw_ - 8 * d, bot.y + 3 * d, tw_ + 8 * d, 18 * d); ctx.fillStyle = C.s1; ctx.textAlign = 'right'; ctx.fillText(t_, bot.x + bot.w - 4 * d, bot.y + 16 * d); } }
      axisT(ctx, d, X, bot.y + bot.h);
      font(ctx, d, wide ? 13 : 11.5, 700); ctx.fillStyle = C.ink2; ctx.textAlign = 'left'; ctx.fillText('each type, and all cells (thick)', bot.x, bot.y - 7 * d);
      // the poster's caption
      const ca = ss(0.3, 0.8, tr); if (ca > 0) { font(ctx, d, wide ? 11.5 : 9.5, 500); ctx.fillStyle = C.ink3; ctx.textAlign = 'left'; ctx.globalAlpha = ca;
        const txt = `Response types: clusters found on all S1Oro IT cells recorded at 30 frames/s (${G.pool[0].toLocaleString('en-US')} cells, ${G.pool[1]} mice). Dots: each cell's mean ΔF/F −0.6 to −0.1 s (food reaching the mouth) and 0.5–4 s (handling) after hand lift; % = share of this session's cells.`;
        const lines = wrap(ctx, txt, W - (wide ? W * 0.16 : 48 * d)); const y0 = wide ? H * 0.86 : capG; lines.forEach((l, k) => ctx.fillText(l, wide ? W * 0.08 : 24 * d, y0 + k * (wide ? 15 : 12.5) * d)); ctx.globalAlpha = 1; }
    }
  }
  return { el: o.sec, update };
}

// ================================================================================================= I / J
export async function makeIJ(letter, M = 'media/') {
  const J = await getJ(M), A = J[letter], area = letter === 'I' ? 'S1Oro' : 'FLMo';
  const o = shell('ch-' + letter.toLowerCase() + 'j', `${area}: IT and PT averages, each cell by response type, each type's trace`);
  const TCOL = { IT: C.it, PT: C.pt };
  const LIFT = { '#006B6B': '#2B7D7D', '#7FE0E0': '#C4F8F8', '#7A007A': '#8E2E8E', '#E58AE5': '#F6BDF6' };   // NB·43: the poster's darkest type shades, lifted for the dark page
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
      // phones: the three plots share what is left after fixed room for the text rows between them (the axis title and the IT / PT
      // test labels; the type numbers and "IT response types"). On a shorter picture they shrink, never the gaps (MAIN·25b 12-04
      // 21:3x, NB·43: those rows ran into each other at 375 x 667); at full phone height this is the first layout to within 2 px
      : (() => { const y0 = H * 0.125, cap = H * 0.835, g1 = Math.max(H * 0.065, 56 * d), g2 = Math.max(H * 0.055, 44 * d), g3 = Math.max(H * 0.035, 12 * d);
        const k = (cap - y0 - g1 - g2 - g3) / (H * 0.555), ah = H * 0.2 * k, sh = H * 0.19 * k, th = H * 0.165 * k;
        return { a: { x: 40 * d, y: y0, w: W - 56 * d, h: ah }, s: { x: 40 * d, y: y0 + ah + g1, w: W - 56 * d, h: sh }, t: { y: y0 + ah + g1 + sh + g2, h: th }, cap }; })();
    const qa = ss(0, 0.24, p), qb = ss(0.28, 0.48, p), qc = ss(0.52, 0.68, p), qd = ss(0.72, 0.95, p);
    // --- 1: the averages, the handling window shaded. On phones the curves keep the panel's bottom 20 px free, so the lower curve's
    // label ("PT · 244 cells") sits under its curve inside the panel, not on the tick row (it read "cells 4"; NB·43)
    const a = R.a, roomA = wide ? 0 : 20 * d, XA = (t) => a.x + (t + 2) / 6 * a.w, YA = (v) => a.y + (1 - (v - yrA[0]) / (yrA[1] - yrA[0])) * (a.h - roomA);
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
          for (let j = 0; j < Ad.K; j++) { const x = subX(typ, j); ctx.fillStyle = Ad.shades[j]; ctx.beginPath(); ctx.arc(x, s.y + s.h + 12 * d, 8 * d, 0, 7); ctx.fill(); font(ctx, d, 10.5, 800); ctx.fillStyle = onShade(Ad.shades[j]); ctx.textAlign = 'center'; ctx.fillText(String(j + 1), x, s.y + s.h + 15.5 * d); }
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
              ctx.fillStyle = Ad.shades[j]; ctx.beginPath(); ctx.arc(x0 + tw + 62 * d, ty, 8 * d, 0, 7); ctx.fill(); font(ctx, d, 10.5, 800); ctx.fillStyle = onShade(Ad.shades[j]); ctx.textAlign = 'center'; ctx.fillText(String(j + 1), x0 + tw + 62 * d, ty + 3.5 * d);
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
  // the response types' names and shares, for the tour's narration lines (MAIN·25b 12-04 21:xx: each type keeps its own line on screen)
  const types = () => ({ IT: { K: A.IT.K, names: A.IT.names, share: A.IT.share }, PT: { K: A.PT.K, names: A.PT.names, share: A.PT.share } });
  return { el: o.sec, update, label, types };
}
