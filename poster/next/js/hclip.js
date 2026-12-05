// "What it means" on the tour (MAIN·25b, 2026-12-04), as the final poster's H1 (v22): "The example holds across mice" (one dot per
// mouse = the median of its cells, 0.5-4 s after hand lift, 30 frames/s sessions; FLMo IT and S1Oro PT, median bar, the Mann-Whitney
// test; the other two groups in a line) and then "The model" (FLMo IT up, S1Oro PT down, the candidate corollary discharge between).
// Per-mouse values: media/chapters.json "mice" (build/data.py from redo/data/per_mouse.json); the test: redo/_build/stats.json
// (FLMo IT vs S1Oro PT, exact two-sided Mann-Whitney U = 24, p = 0.012, 8 vs 3 mice). p = 0..1.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const C = { it: '#00BFBF', pt: '#BF00BF', fl: '#E0722A', s1: '#5d9be0', cd: '#E0473F', ink: '#eef1f5', ink2: '#aab3be', ink3: '#6f7986' };
const font = (ctx, d, px, w = 700) => { ctx.font = `${w} ${px * d}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`; };
const med = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const pct = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%';

// o.title: the heading over the mice (NB·43 2026-12-05 07:00: the 1-minute highlight says "Across mice", because the example just
// before it there is an S1Oro IT cell going down and the poster's heading would read as S1Oro IT falling; the full tour keeps the
// poster's heading, since part I comes first there)
export async function makeH(M = 'media/', o = {}) {
  const TITLE = o.title || 'The example holds across mice';
  const D = await fetch(M + 'chapters.json').then((r) => r.json()), MI = D.mice;
  const sec = document.createElement('section'); sec.className = 'deck ch'; sec.id = 'ch-h';
  sec.innerHTML = '<div class="scroller"><div class="spacer" style="--h:100"><div class="stage"><canvas class="chc" aria-label="Every mouse, then the model"></canvas></div></div></div>';
  document.getElementById('decks').appendChild(sec);
  const cv = sec.querySelector('canvas'), ctx = cv.getContext('2d');
  let dpr = 1; const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); };
  size(); addEventListener('resize', size);
  const ROWS = [{ key: 'flmo_IT', area: 'FLMo', typ: 'IT', ac: C.fl, tc: C.it, dir: 1 }, { key: 's1oro_PT', area: 'S1Oro', typ: 'PT', ac: C.s1, tc: C.pt, dir: -1 }]
    .map((r) => ({ ...r, v: MI[r.key], m: med(MI[r.key]) }));
  const others = [['FLMo', 'PT', MI.flmo_PT], ['S1Oro', 'IT', MI.s1oro_IT]];

  function cell(x, y, s, col, a, glow = 0) {
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
    if (glow > 0) { ctx.shadowColor = col; ctx.shadowBlur = 26 * glow * dpr; }
    ctx.beginPath(); ctx.moveTo(x - s / 2, y + s * 0.45); ctx.lineTo(x + s / 2, y + s * 0.45); ctx.lineTo(x, y - s * 0.55); ctx.closePath(); ctx.fill();
    ctx.lineWidth = Math.max(2, s * 0.09); ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x, y - s * 1.5); ctx.stroke(); ctx.restore();
  }
  function arrow(x, y0, y1, col, w, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    const dir = Math.sign(y1 - y0) || 1; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1 - dir * w * 1.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - w * 1.7, y1 - dir * w * 1.9); ctx.lineTo(x + w * 1.7, y1 - dir * w * 1.9); ctx.lineTo(x, y1); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function update(p) {
    const d = dpr, W = cv.width, H = cv.height, wide = W / d >= 900; ctx.clearRect(0, 0, W, H);
    const A = wide ? { x: W * 0.07, y: H * 0.17, w: W * 0.4, h: H * 0.5 } : { x: 22 * d, y: H * 0.11, w: W - 44 * d, h: H * 0.33 };
    const B = wide ? { x: W * 0.54, y: H * 0.17, w: W * 0.39, h: H * 0.56 } : { x: 22 * d, y: H * 0.5, w: W - 44 * d, h: H * 0.33 };
    const q1 = ss(0.0, 0.08, p), q2 = ss(0.5, 0.58, p), arc = ss(0.62, 0.86, p), lab = ss(0.8, 0.92, p);
    // ---- the example holds across mice
    font(ctx, d, wide ? 15 : 13, 800); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.globalAlpha = q1; ctx.fillText(TITLE, A.x, A.y); ctx.globalAlpha = 1;
    font(ctx, d, wide ? 11.5 : 10, 500); ctx.fillStyle = C.ink3; ctx.globalAlpha = q1; ctx.fillText('one dot per mouse = the median of its cells, 0.5–4 s after hand lift', A.x, A.y + 16 * d); ctx.globalAlpha = 1;
    const labW = (wide ? 118 : 88) * d, txtW = (wide ? 150 : 0), ax0 = A.x + labW, ax1 = A.x + A.w - txtW * d - (wide ? 30 : 0) * d;
    const X = (v) => ax0 + (v + 12) / 24 * (ax1 - ax0), rowH = wide ? A.h * 0.26 : A.h * 0.24, r0 = A.y + (wide ? 56 : 46) * d;
    // the other two groups, wrapped to the panel; on a short phone the model's heading goes under them, never on them (MAIN·25b
    // 12-05: at 375 x 667 with the highlight's Next bar, "The model" sat on the line's end)
    font(ctx, d, wide ? 11 : 9.5, 500);
    const ot = 'The other two groups: ' + others.map(([a, t, v]) => `${a} ${t} ${v.filter((x) => x < 0).length} of ${v.length} down (${pct(med(v))})`).join('; ') + ', near baseline.';
    const otL = []; { let ln = ''; for (const w of ot.split(' ')) { if (ln && ctx.measureText(ln + ' ' + w).width > A.w) { otL.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } otL.push(ln); }
    if (!wide) { const fy = r0 + 2 * rowH + (62 + 13 * (otL.length - 1) + 26) * d; if (B.y < fy) { B.h = Math.min(B.h, H - fy - 6 * d); B.y = fy; } }
    // axis and zero
    ctx.save(); ctx.globalAlpha = q1; ctx.strokeStyle = 'rgba(238,241,245,.35)'; ctx.setLineDash([4 * d, 4 * d]); ctx.lineWidth = d; ctx.beginPath(); ctx.moveTo(X(0), r0 - 10 * d); ctx.lineTo(X(0), r0 + 2 * rowH); ctx.stroke(); ctx.restore();
    font(ctx, d, 10.5, 500); ctx.fillStyle = C.ink3; ctx.textAlign = 'center'; ctx.globalAlpha = q1;
    for (const v of [-10, -5, 0, 5, 10]) ctx.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), X(v), r0 + 2 * rowH + 12 * d);
    ctx.fillText('ΔF/F while handling (%)', (ax0 + ax1) / 2, r0 + 2 * rowH + 27 * d); ctx.globalAlpha = 1;
    ROWS.forEach((R, i) => {
      const y = r0 + rowH * (i + 0.5), qa = ss(0.04 + i * 0.16, 0.2 + i * 0.16, p);
      ctx.save(); ctx.globalAlpha = Math.max(q1, 0) * 0.9; ctx.fillStyle = 'rgba(238,241,245,.05)'; ctx.fillRect(ax0 - 6 * d, y - rowH * 0.36, ax1 - ax0 + 12 * d, rowH * 0.72); ctx.restore();
      font(ctx, d, wide ? 15 : 13, 800); ctx.textAlign = 'left'; ctx.globalAlpha = q1; ctx.fillStyle = R.ac; ctx.fillText(R.area, A.x, y + 5 * d);
      const aw = ctx.measureText(R.area + ' ').width; ctx.fillStyle = R.tc; ctx.fillText(R.typ, A.x + aw, y + 5 * d); ctx.globalAlpha = 1;
      R.v.forEach((v, k) => { const a = clamp(qa * (R.v.length + 2) - k, 0, 1); if (a <= 0) return; ctx.globalAlpha = a; ctx.fillStyle = R.tc; ctx.beginPath(); ctx.arc(X(v), y + ((k % 3) - 1) * 5 * d, 5 * d, 0, 7); ctx.fill(); });
      const mb = ss(0.18 + i * 0.16, 0.26 + i * 0.16, p);
      if (mb > 0) { ctx.globalAlpha = mb; ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5 * d; ctx.beginPath(); ctx.moveTo(X(R.m), y - rowH * 0.3); ctx.lineTo(X(R.m), y + rowH * 0.3); ctx.stroke();
        const n = R.v.length, k = R.dir > 0 ? R.v.filter((v) => v > 0).length : R.v.filter((v) => v < 0).length;
        const t1 = `${k} of ${n} mice ${R.dir > 0 ? 'up' : 'down'}`, t2 = `median ${pct(R.m)}`;
        font(ctx, d, wide ? 14 : 11.5, 800); ctx.fillStyle = C.ink; ctx.textAlign = wide ? 'left' : 'right';
        if (wide) { ctx.fillText(t1, ax1 + 14 * d, y - 2 * d); font(ctx, d, 12, 500); ctx.fillStyle = C.ink2; ctx.fillText(t2, ax1 + 14 * d, y + 14 * d); }
        else { ctx.fillText(`${t1} · ${t2}`, ax1, y - rowH * 0.36 - 5 * d); }
        ctx.globalAlpha = 1; }
    });
    const st = ss(0.36, 0.44, p);
    if (st > 0) {   // the test between the two rows
      const bx = wide ? ax1 + 132 * d : A.x + A.w - 2 * d, ya = r0 + rowH * 0.5, yb = r0 + rowH * 1.5;
      ctx.save(); ctx.globalAlpha = st; ctx.strokeStyle = C.ink; ctx.lineWidth = 2 * d;
      if (wide) { ctx.beginPath(); ctx.moveTo(bx, ya); ctx.lineTo(bx + 8 * d, ya); ctx.lineTo(bx + 8 * d, yb); ctx.lineTo(bx, yb); ctx.stroke();
        font(ctx, d, 20, 900); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText('*', bx + 14 * d, (ya + yb) / 2 + 2 * d); font(ctx, d, 12.5, 800); ctx.fillText('p = 0.012', bx + 14 * d, (ya + yb) / 2 + 18 * d); }
      else { font(ctx, d, 11.5, 800); ctx.fillStyle = C.ink; ctx.textAlign = 'right'; ctx.fillText('FLMo IT vs S1Oro PT: * p = 0.012', A.x + A.w, r0 + 2 * rowH + 44 * d); }
      font(ctx, d, wide ? 11 : 9.5, 500); ctx.fillStyle = C.ink3; ctx.textAlign = 'left';
      otL.forEach((l, k) => ctx.fillText(l, A.x, r0 + 2 * rowH + (wide ? 50 : 62) * d + k * 13 * d));
      if (wide) { ctx.fillText('Mann–Whitney U, 8 vs 3 mice · all 30 frames/s sessions', A.x, r0 + 2 * rowH + 66 * d); }
      ctx.restore();
    }
    // ---- the model
    if (q2 > 0) {
      font(ctx, d, wide ? 15 : 13, 800); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.globalAlpha = q2; ctx.fillText('The model', B.x, B.y); ctx.globalAlpha = 1;
      const bw = B.w * 0.42, bh = B.h * 0.8, by = B.y + B.h * 0.14, L = { x: B.x, y: by }, Rb = { x: B.x + B.w - bw, y: by };
      for (const [o, col, name] of [[L, C.fl, 'FLMo'], [Rb, C.s1, 'S1Oro']]) {
        ctx.save(); ctx.globalAlpha = q2; ctx.strokeStyle = col; ctx.lineWidth = 2.5 * d; ctx.fillStyle = 'rgba(15,20,27,.92)';
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(o.x, o.y, bw, bh, 14 * d) : ctx.rect(o.x, o.y, bw, bh); ctx.fill(); ctx.stroke();
        font(ctx, d, wide ? 20 : 16, 800); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(name, o.x + bw / 2, o.y + 26 * d); ctx.restore();
      }
      const s = Math.min(bw * 0.22, 54 * d, bh * 0.17), cy = by + bh * 0.66, xi = (o) => o.x + bw * 0.3, xp = (o) => o.x + bw * 0.72;
      const g = ss(0.56, 0.7, p);
      // (s is capped by the box height too: in a short box the arc then clears the FLMo / S1Oro names, MAIN·25b 12-05)
      // FLMo: IT up (glowing), PT dips slightly (faint); S1Oro: IT near baseline (faint), PT falls (glowing)
      cell(xi(L), cy, s, C.it, q2, g); arrow(xi(L) + s * 0.75, cy + s * 0.2, cy - s * 1.2, C.it, 4 * d, g);
      cell(xp(L), cy, s * 0.8, C.pt, q2 * 0.45); arrow(xp(L) + s * 0.6, cy - s * 0.5, cy - s * 0.1, C.pt, 2.5 * d, g * 0.6);
      cell(xi(Rb), cy, s * 0.8, C.it, q2 * 0.45); ctx.save(); ctx.globalAlpha = g * 0.7; ctx.strokeStyle = C.it; ctx.lineWidth = 4 * d; ctx.beginPath(); ctx.moveTo(xi(Rb) + s * 0.45, cy - s * 0.5); ctx.lineTo(xi(Rb) + s * 1.0, cy - s * 0.5); ctx.stroke(); ctx.restore();
      cell(xp(Rb), cy, s, C.pt, q2, g); arrow(xp(Rb) + s * 0.75, cy - s * 1.1, cy + s * 0.3, C.pt, 4 * d, g);
      font(ctx, d, wide ? 13 : 11, 800); ctx.textAlign = 'center'; ctx.globalAlpha = q2;
      for (const [x, t, c] of [[xi(L), 'IT', C.it], [xp(L), 'PT', C.pt], [xi(Rb), 'IT', C.it], [xp(Rb), 'PT', C.pt]]) { ctx.fillStyle = c; ctx.fillText(t, x, cy + s * 0.45 + 18 * d); }
      ctx.globalAlpha = 1;
      if (arc > 0) {   // the candidate corollary discharge: FLMo IT -> S1Oro PT
        const s0 = { x: xi(L) + s * 0.2, y: cy - s * 1.6 }, e0 = { x: xp(Rb) - s * 0.2, y: cy - s * 1.6 }, mx = (s0.x + e0.x) / 2, my = by - bh * 0.02;
        const P = (t) => [lerp(lerp(s0.x, mx, t), lerp(mx, e0.x, t), t), lerp(lerp(s0.y, my, t), lerp(my, e0.y, t), t)];
        ctx.save(); ctx.strokeStyle = C.cd; ctx.lineWidth = 4 * d; ctx.setLineDash([10 * d, 7 * d]); ctx.lineCap = 'round'; ctx.beginPath();
        const N = 50, n = Math.round(N * arc); for (let i = 0; i <= n; i++) { const [x, y] = P(i / N); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
        if (arc > 0.97) { const [xa, ya] = P(1), [xb, yb] = P(0.95), an = Math.atan2(ya - yb, xa - xb); ctx.setLineDash([]); ctx.fillStyle = C.cd; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xa - 15 * d * Math.cos(an - 0.45), ya - 15 * d * Math.sin(an - 0.45)); ctx.lineTo(xa - 15 * d * Math.cos(an + 0.45), ya - 15 * d * Math.sin(an + 0.45)); ctx.closePath(); ctx.fill(); }
        ctx.restore();
        if (lab > 0) { font(ctx, d, wide ? 15 : 12.5, 800); const t = 'candidate corollary discharge', tw = ctx.measureText(t).width; ctx.globalAlpha = lab; ctx.fillStyle = 'rgba(7,9,13,.86)'; ctx.fillRect(mx - tw / 2 - 6 * d, my - 18 * d, tw + 12 * d, 22 * d); ctx.fillStyle = C.cd; ctx.textAlign = 'center'; ctx.fillText(t, mx, my - 2 * d); ctx.globalAlpha = 1; }
      }
    }
  }
  return { el: sec, update };
}
