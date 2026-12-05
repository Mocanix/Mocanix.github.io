// Letter Q on the quick page (MAIN·25b, 2026-12-04): the poster's Q1, the question, as a schematic (no data). M1 and S1 each hold an
// IT and a PT neuron (poster v20: no FLMo / S1Oro above the C row, Hemanth's rule); the red dashed copy draws from M1 to S1 with a "?", then its two ends step through the four
// pairings (IT or PT sends it, IT or PT receives it): the poster's "which type sends it, which receives it?". p = 0..1.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const C = { it: '#00BFBF', pt: '#BF00BF', fl: '#E0722A', s1: '#5d9be0', cd: '#E0473F', ink: '#eef1f5', ink2: '#aab3be' };
const font = (ctx, d, px, w = 700) => { ctx.font = `${w} ${px * d}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`; };

export function makeQ() {
  const sec = document.createElement('section'); sec.className = 'deck ch'; sec.id = 'ch-q';
  sec.innerHTML = '<div class="scroller"><div class="spacer" style="--h:100"><div class="stage"><canvas class="chc" aria-label="The question: which type in M1 sends the copy, which type in S1 receives it"></canvas></div></div></div>';
  document.getElementById('decks').appendChild(sec);
  const cv = sec.querySelector('canvas'), ctx = cv.getContext('2d');
  let dpr = 1; const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); };
  size(); addEventListener('resize', size);
  const PAIRS = [['it', 'it'], ['it', 'pt'], ['pt', 'it'], ['pt', 'pt']];

  function cell(x, y, s, col, a, lit) {
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
    if (lit > 0) { ctx.shadowColor = col; ctx.shadowBlur = 22 * lit * dpr; }
    ctx.beginPath(); ctx.moveTo(x - s / 2, y + s * 0.45); ctx.lineTo(x + s / 2, y + s * 0.45); ctx.lineTo(x, y - s * 0.55); ctx.closePath(); ctx.fill();
    ctx.lineWidth = Math.max(2, s * 0.09); ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x, y - s * 1.6); ctx.stroke(); ctx.restore();
  }
  function update(p) {
    const d = dpr, W = cv.width, H = cv.height, wide = W / d >= 700; ctx.clearRect(0, 0, W, H);
    const bw = wide ? Math.min(W * 0.26, 340 * d) : W * 0.42, bh = bw * (wide ? 0.78 : 1.1), gap = wide ? W * 0.16 : W * 0.08;
    const x0 = (W - 2 * bw - gap) / 2, y0 = H * 0.5 - bh / 2, L = { x: x0, y: y0 }, R = { x: x0 + bw + gap, y: y0 };
    const qb = ss(0, 0.12, p);
    for (const [o, col, name] of [[L, C.fl, 'M1'], [R, C.s1, 'S1']]) {
      ctx.save(); ctx.globalAlpha = qb; ctx.strokeStyle = col; ctx.lineWidth = 2.5 * d; ctx.fillStyle = 'rgba(15,20,27,.9)';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(o.x, o.y, bw, bh, 14 * d) : ctx.rect(o.x, o.y, bw, bh); ctx.fill(); ctx.stroke();
      font(ctx, d, wide ? 22 : 18, 800); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(name, o.x + bw / 2, o.y - 12 * d); ctx.restore();
    }
    // which pairing is lit now: none until the arrow has drawn, then each of the four in turn
    const arrowP = ss(0.14, 0.34, p), k = p < 0.38 ? -1 : Math.min(3, Math.floor((p - 0.38) / 0.62 * 4.0)), ph = p < 0.38 ? 0 : ((p - 0.38) / 0.62 * 4) % 1;
    const lit = k < 0 ? null : PAIRS[k], glow = k < 0 ? 0 : ss(0, 0.2, ph);
    const s = Math.min(bw * 0.2, 46 * d), cy = o_ => o_.y + bh * 0.66, pos = (o, t) => ({ x: o.x + bw * (t === 'it' ? 0.32 : 0.68), y: cy(o) });
    for (const [o, side] of [[L, 0], [R, 1]]) for (const t of ['it', 'pt']) {
      const q = pos(o, t), on = lit && lit[side] === t; cell(q.x, q.y, s, C[t], qb * (lit && !on ? 0.35 : 1), on ? glow : 0);
      font(ctx, d, wide ? 16 : 15, 800); ctx.save(); ctx.globalAlpha = qb * (lit && !on ? 0.35 : 1); ctx.fillStyle = C[t]; ctx.textAlign = 'center'; ctx.fillText(t.toUpperCase(), q.x, q.y + s * 0.45 + 20 * d); ctx.restore();
    }
    // the copy: from the lit M1 cell (or the box) to the lit S1 cell (or the box)
    if (arrowP > 0) {
      const a0 = lit ? pos(L, lit[0]) : { x: L.x + bw, y: L.y + bh * 0.4 }, a1 = lit ? pos(R, lit[1]) : { x: R.x, y: R.y + bh * 0.4 };
      const s0 = lit ? { x: a0.x, y: a0.y - s * 1.6 } : a0, e0 = lit ? { x: a1.x, y: a1.y - s * 1.6 } : a1;
      const mx = (s0.x + e0.x) / 2, my = Math.min(s0.y, e0.y) - bh * 0.42, P = (t) => [lerp(lerp(s0.x, mx, t), lerp(mx, e0.x, t), t), lerp(lerp(s0.y, my, t), lerp(my, e0.y, t), t)];
      ctx.save(); ctx.strokeStyle = C.cd; ctx.lineWidth = 3.5 * d; ctx.setLineDash([9 * d, 6 * d]); ctx.lineCap = 'round'; ctx.beginPath();
      const N = 50, n = Math.round(N * arrowP); for (let i = 0; i <= n; i++) { const [x, y] = P(i / N); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      if (arrowP > 0.97) { const [xa, ya] = P(1), [xb, yb] = P(0.95), an = Math.atan2(ya - yb, xa - xb); ctx.setLineDash([]); ctx.fillStyle = C.cd; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xa - 14 * d * Math.cos(an - 0.45), ya - 14 * d * Math.sin(an - 0.45)); ctx.lineTo(xa - 14 * d * Math.cos(an + 0.45), ya - 14 * d * Math.sin(an + 0.45)); ctx.closePath(); ctx.fill(); }
      const [qx, qy] = P(0.5); font(ctx, d, wide ? 40 : 32, 900); ctx.fillStyle = C.cd; ctx.textAlign = 'center'; ctx.globalAlpha = ss(0.25, 0.34, p); ctx.fillText('?', qx, qy - 10 * d);
      ctx.restore();
    }
  }
  return { el: sec, update };
}
