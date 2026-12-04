// Letter F on the quick page (MAIN·25b, 2026-12-04): the poster's F1, S1Oro IT, one session, three trials in a row. A playhead
// runs through the 3 x 14.9 s of recording; behind it the heat map fills in column by column (the poster's own colours, rows in
// its order) and the hand height draws above; each lick / pellet-in-mouth / hand-lift line appears as the playhead reaches it.
// Data: media/f1.json + f1.webp (build/f1.py, from redo/data/exemplars.npz as redo/real_data.py draws F1). p = 0..1 through it.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const EVC = ['#E0A000', '#1A9850', '#D93A3A'];
const font = (ctx, d, px, w = 600) => { ctx.font = `${w} ${px * d}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`; };
const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });

export async function makeF1(M = 'media/') {
  const [J, img] = await Promise.all([fetch(M + 'f1.json').then((r) => r.json()), load(M + 'f1.webp')]);
  const sec = document.createElement('section'); sec.className = 'deck ch'; sec.id = 'ch-f1';
  sec.innerHTML = '<div class="scroller"><div class="spacer" style="--h:100"><div class="stage"><canvas class="chc" aria-label="S1Oro IT neurons over three trials"></canvas></div></div></div>';
  document.getElementById('decks').appendChild(sec);
  const cv = sec.querySelector('canvas'), ctx = cv.getContext('2d');
  let dpr = 1; const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); };
  size(); addEventListener('resize', size);
  const T = 3 * J.L;
  let hlo = Infinity, hhi = -Infinity; for (const h of J.hand) for (const v of h) { if (v < hlo) hlo = v; if (v > hhi) hhi = v; }

  function update(p) {
    const d = dpr, W = cv.width, H = cv.height, wide = W / d >= 900; ctx.clearRect(0, 0, W, H);
    const B = wide ? { x: W * 0.1, y: H * 0.16, w: W * 0.8, h: H * 0.64 } : { x: 34 * d, y: H * 0.16, w: W - 50 * d, h: H * 0.58 };
    const hH = B.h * 0.16, gap = 10 * d, rY = B.y + hH + gap, rH = B.h - hH - gap, X = (t) => B.x + t / T * B.w;
    const now = clamp(p, 0, 1) * T, xn = X(now);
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
