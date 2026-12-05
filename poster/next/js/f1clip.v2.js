// Letter F, v2 (MAIN·25b, 2026-12-05; Mo 07:24: "put the mouse behaving up top, three different clips, each appearing and in
// line with the trial elapsing"). Everything f1clip.js draws (the poster's F1, S1Oro IT, one session, three trials in a row: a
// playhead runs through the 3 x 14.9 s of recording, the heat map fills in behind it, the hand height draws above, each lick /
// pellet-in-mouth / hand-lift line appears as the playhead reaches it), plus the side camera over each trial: trial i's clip sits
// above trial i's stretch of the chart, appears as the playhead enters that trial and plays on the chart's own clock (time in
// the trial = p x 3L - i x L, the same p -> time mapping as the chart), then holds its last frame, dimmed.
// Data: media/f1.json + f1.webp (build/f1.py); media/f1cams.json + f1cams_<trial>_<sheet>.webp (build/f1cams.py: side camera,
// 15 frames per second of trial time, frame k at k / 15 s from the trial's first 2P frame, the axis of f1.json's event times).
// p = 0..1 through it. Same export and contract as f1clip.js.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const EVC = ['#E0A000', '#1A9850', '#D93A3A'];
const font = (ctx, d, px, w = 600) => { ctx.font = `${w} ${px * d}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`; };
const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });

// Clip frames: per trial, `stride` sheets; sheet s holds frames s, s + stride, ... (the first sheet alone covers the trial).
class ClipSheets {
  constructor(meta, base) { this.M = meta; this.base = base; this.img = meta.trials.map(() => new Array(meta.stride).fill(null)); }
  async load(onEach) {   // first sheet of every trial, then the rest, so each trial can play early
    const M = this.M;
    for (let s = 0; s < M.stride; s++) for (let i = 0; i < M.trials.length; i++) {
      try { this.img[i][s] = await load(this.base + M.trials[i].sheets[s]); onEach && onEach(); } catch (e) { /* keep going */ }
    }
  }
  pick(i, k) {           // the nearest frame of trial i whose sheet has loaded
    const M = this.M, im = this.img[i]; let best = -1, bd = 1e9;
    for (let s = 0; s < M.stride; s++) {
      if (!im[s]) continue;
      const last = s + Math.floor((M.n - 1 - s) / M.stride) * M.stride;
      const j = clamp(s + Math.round((k - s) / M.stride) * M.stride, s, last), dd = Math.abs(j - k);
      if (dd < bd) { bd = dd; best = j; }
    }
    return best;
  }
  draw(ctx, i, k, x, y, w, h) {
    const j = this.pick(i, k); if (j < 0) return false;
    const M = this.M, s = j % M.stride, q = (j - s) / M.stride, r = Math.floor(q / M.cols), c = q % M.cols, [tw, th] = M.tile;
    ctx.drawImage(this.img[i][s], c * tw, r * th, tw, th, x, y, w, h);
    return true;
  }
}

export async function makeF1(M = 'media/') {
  const [J, img, C] = await Promise.all([fetch(M + 'f1.json').then((r) => r.json()), load(M + 'f1.webp'),
    fetch(M + 'f1cams.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)]);
  const sec = document.createElement('section'); sec.className = 'deck ch'; sec.id = 'ch-f1';
  sec.innerHTML = '<div class="scroller"><div class="spacer" style="--h:100"><div class="stage"><canvas class="chc" aria-label="S1Oro IT neurons over three trials, with the side camera over each trial"></canvas></div></div></div>';
  document.getElementById('decks').appendChild(sec);
  const cv = sec.querySelector('canvas'), ctx = cv.getContext('2d');
  let dpr = 1; const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); };
  size(); addEventListener('resize', size);
  const T = 3 * J.L;
  let hlo = Infinity, hhi = -Infinity; for (const h of J.hand) for (const v of h) { if (v < hlo) hlo = v; if (v > hhi) hhi = v; }
  let lastP = null;
  const clips = C ? new ClipSheets(C, M) : null;
  if (clips) clips.load(() => { if (lastP !== null) update(lastP); });   // a sheet arriving while paused still shows

  function update(p) {
    lastP = p;
    const d = dpr, W = cv.width, H = cv.height, wide = W / d >= 900; ctx.clearRect(0, 0, W, H);
    const now = clamp(p, 0, 1) * T;
    let B;
    if (!C) B = wide ? { x: W * 0.1, y: H * 0.16, w: W * 0.8, h: H * 0.64 } : { x: 34 * d, y: H * 0.16, w: W - 50 * d, h: H * 0.58 };
    else {
      // the clip row takes the chart's top; the chart keeps f1clip's sides and bottom (the room under it is the narration's)
      const bx = wide ? W * 0.1 : 34 * d, bw = wide ? W * 0.8 : W - 50 * d, segW = bw / 3;
      const top = Math.max(70 * d, H * 0.13), bot = wide ? H * 0.8 : H * 0.74, ar = C.tile[1] / C.tile[0];
      const cw = Math.min(segW - (wide ? 16 : 6) * d, (bot - top) * 0.36 / ar, 320 * d), ch = cw * ar;
      font(ctx, d, 10.5, 600); const one = ctx.measureText('TRIAL 1 · SIDE CAMERA').width <= cw;
      const cy = top + (one ? 17 : 30) * d;
      B = { x: bx, y: cy + ch + 22 * d, w: bw }; B.h = bot - B.y;
      // each trial's clip, above its own stretch of the chart
      for (let i = 0; i < 3; i++) {
        const tt = now - i * J.L, st = tt < 0 ? 0 : tt <= J.L ? 1 : 2;   // 0 not yet, 1 playing, 2 done
        const x = bx + (i + 0.5) * segW - cw / 2;
        ctx.globalAlpha = st === 0 ? 0.35 : st === 2 ? 0.6 : 1; ctx.textAlign = 'left'; font(ctx, d, 10.5, 600); ctx.fillStyle = '#e9edf2';
        if (one) ctx.fillText(`TRIAL ${i + 1} · SIDE CAMERA`, x, cy - 5 * d);
        else { ctx.fillText(`TRIAL ${i + 1}`, x, cy - 18 * d); ctx.fillStyle = '#9aa3ad'; ctx.fillText('SIDE CAMERA', x, cy - 5 * d); }
        ctx.globalAlpha = 1; ctx.fillStyle = '#050608'; ctx.fillRect(x, cy, cw, ch);
        if (st > 0) {
          const k = st === 1 ? clamp(Math.round(tt * C.fps), 0, C.n - 1) : C.n - 1;
          ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          ctx.globalAlpha = st === 1 ? clamp(tt / 0.8, 0, 1) : 0.5;      // fades in over its trial's first 0.8 s; a finished trial dims
          const ok = clips.draw(ctx, i, k, x, cy, cw, ch); ctx.restore();
          if (!ok) { font(ctx, d, 10, 500); ctx.fillStyle = '#9aa3ad'; ctx.fillText('loading…', x + 6 * d, cy + 16 * d); }
        }
        ctx.strokeStyle = st === 1 ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.16)'; ctx.lineWidth = (st === 1 ? 1.5 : 1) * d;
        ctx.strokeRect(x + 0.5 * d, cy + 0.5 * d, cw - d, ch - d);
      }
    }
    const hH = B.h * 0.16, gap = 10 * d, rY = B.y + hH + gap, rH = B.h - hH - gap, X = (t) => B.x + t / T * B.w;
    const xn = X(now);
    // the heat map, revealed up to the playhead (the trials sit side by side, each L s)
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 0.16; ctx.drawImage(img, B.x, rY, B.w, rH); ctx.globalAlpha = 1;
    const cols = Math.round(now / T * J.cols); if (cols > 0) ctx.drawImage(img, 0, 0, cols, J.n, B.x, rY, xn - B.x, rH); ctx.restore();
    // group edges (white, as on the poster) and the trial boundaries
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.2 * d;
    for (const e of J.edges.slice(1, -1)) { const y = rY + e / J.n * rH; ctx.beginPath(); ctx.moveTo(B.x, y); ctx.lineTo(xn, y); ctx.stroke(); }
    ctx.lineWidth = 3 * d; ctx.strokeStyle = '#fff';
    for (let i = 1; i < 3; i++) if (now >= i * J.L) { ctx.beginPath(); ctx.moveTo(X(i * J.L), rY); ctx.lineTo(X(i * J.L), rY + rH); ctx.stroke(); }
    // the hand height, drawn up to the playhead
    ctx.strokeStyle = '#e8ecf1'; ctx.lineWidth = 1.8 * d; ctx.lineJoin = 'round'; ctx.beginPath(); let pen = false;
    for (let i = 0; i < 3; i++) { const h = J.hand[i]; pen = false;
      for (let k = 0; k < h.length; k++) { const t = i * J.L + k * J.hand_dt; if (t > now) break; const y = B.y + hH - (h[k] - hlo) / (hhi - hlo) * hH; pen ? ctx.lineTo(X(t), y) : ctx.moveTo(X(t), y); pen = true; } }
    ctx.stroke();
    // event lines as the playhead passes them
    J.ev.forEach((ev, i) => ev.forEach((x, k) => { const t = i * J.L + x; if (t > now) return; ctx.strokeStyle = EVC[k]; ctx.lineWidth = (k === 2 ? 2.6 : 2) * d; ctx.beginPath(); ctx.moveTo(X(t), B.y); ctx.lineTo(X(t), rY + rH); ctx.stroke(); }));
    // the playhead
    if (p > 0 && p < 1) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5 * d; ctx.beginPath(); ctx.moveTo(xn, B.y - 4 * d); ctx.lineTo(xn, rY + rH + 4 * d); ctx.stroke(); }
    // axes, minimal
    font(ctx, d, wide ? 13 : 11, 600); ctx.fillStyle = '#aab3be'; ctx.textAlign = 'left'; ctx.fillText('hand height', B.x, B.y - 6 * d);
    ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) ctx.fillText('trial ' + (i + 1), X((i + 0.5) * J.L), rY + rH + 18 * d);
    ctx.save(); ctx.translate(B.x - 10 * d, rY + rH / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(J.n + ' neurons', 0, 0); ctx.restore();
    ctx.textAlign = 'right'; ctx.fillText(Math.round(now) + ' s', B.x + B.w, rY + rH + 18 * d);
    // colour key: the poster's 0-70 %
    const kw = Math.min(140 * d, B.w * 0.4), kx = B.x + B.w - kw, ky = rY + rH + 30 * d;
    const g = ctx.createLinearGradient(kx, 0, kx + kw, 0); ['#440154', '#3b528b', '#21918c', '#5ec962', '#fde725'].forEach((c, i) => g.addColorStop(i / 4, c));
    ctx.fillStyle = g; ctx.fillRect(kx, ky, kw, 6 * d); ctx.fillStyle = '#6f7986'; font(ctx, d, 10.5, 500); ctx.textAlign = 'left'; ctx.fillText('0', kx, ky + 18 * d); ctx.textAlign = 'right'; ctx.fillText('+' + J.lim[1] + '% ΔF/F', kx + kw, ky + 18 * d);
  }
  return { el: sec, update };
}
