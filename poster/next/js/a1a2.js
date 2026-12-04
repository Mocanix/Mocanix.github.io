// Stop A, A1 -> A2 (MAIN·25b, 2026-12-04; Mo 07:40: "brings the flat window we just saw BACK into focus, and then it rotates into
// the page so it's flat and then spreads down to make M1 and S1, with the anatomy pics appearing too").
// The window is the poster's A1: Allen CCFv3 dorsal projection in the 3 mm window, right hemisphere, anterior up, lateral right
// (media/a1_win.webp, build/a1a2.py). A horizontal line on it is one anterior-posterior level, so cutting along it gives a
// coronal face: M1 medial (left), S1 lateral (right), as A2 lays them out. The face grows to 1400 um, the depth A2 shows, at the
// window's own scale (3 mm across), with the layer lines at the depths measured on the sections. Then it splits into A2's two
// columns (schematic) and the real PlexinD1 (IT) and Fezf2 (PT) coronal sections rise between them, pia first.
// Every picture is a function of the deck's scroll progress p, so scrolling back runs it backwards.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const C = { it: '#00BFBF', pt: '#BF00BF', fl: '#E0722A', s1: '#5d9be0', cd: '#E0473F', ink: '#eef1f5', ink2: '#aab3be', ink3: '#6f7986' };
const load = (u) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = u; });
const font = (ctx, d, px, w = 600) => { ctx.font = `${w} ${px * d}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`; };

// timing within the deck (p in 0..1); the subtraction traces in charts.js run in the gap 0.24..0.53
export const T = {
  winIn: [0.075, 0.15], recede: [0.19, 0.25], back: [0.535, 0.585], cut: [0.595, 0.63], tilt: [0.63, 0.69], grow: [0.68, 0.765],
  split: [0.775, 0.865], reveal: [0.80, 0.885], cells: [0.88, 0.93], copy: [0.93, 0.975],
};

export async function makeA1A2(M = 'media/') {
  const J = await fetch(M + 'a1a2.json').then((r) => r.json());
  const [tex, blur, sIT, sPT] = await Promise.all([load(M + J.tex), load(M + J.tex_blur), load(M + J.sections.IT.file), load(M + J.sections.PT.file)]);
  const S = J.size, CUT = J.cut.y, WMM = J.window_mm, DEP = J.depth_um, LAY = J.layers_um, L4 = J.l4_um, SW = J.sec_w_um;
  // A2's layout in um (redo/a2_itpt.py: column 1.8 in, gap 0.1 in, section 2.51 in, at 0.006286 in per um)
  const CW = 286, GP = 16, X_M = 0, X_I = CW + GP, X_P = X_I + SW, X_S = X_P + SW + GP, TOT = X_S + CW;
  const HEAD = 240;                                            // room above the pia for the area names and the copy arrow
  // the pieces on the cut, in um from the window's centre line (texture x 0.5)
  const segs = J.cut.segs.map((s) => ({ ...s, u0: (s.x0 - 0.5) * WMM * 1000, u1: (s.x1 - 0.5) * WMM * 1000 }));
  const m1 = segs.find((s) => s.r === 'M1'), s1 = segs.find((s) => s.r === 'S1');

  function disc(ctx, img, cx, cy, Dp, th, below, a) {
    // the window texture, turned about the cut line by th (0 = seen from above); rows behind the cut recede into the page
    if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha = a;
    if (th < 0.002 && below > 0.999) { ctx.drawImage(img, cx - Dp / 2, cy - CUT * Dp, Dp, Dp); ctx.restore(); return; }
    const F = 2.4 * Dp, cs = Math.cos(th), sn = Math.sin(th), step = 2, rc = CUT * S;
    for (let r = 0; r < S; r += step) {
      const v0 = (rc - r) / S * Dp, v1 = (rc - r - step) / S * Dp;        // distance from the cut line (+ = anterior)
      if (v0 <= 0 && below <= 0.002) break;
      const s0 = F / (F + v0 * sn), s1_ = F / (F + v1 * sn);
      const y0 = cy - v0 * cs * s0, y1 = cy - v1 * cs * s1_, w = Dp * (s0 + s1_) / 2;
      if (v0 <= 0) ctx.globalAlpha = a * below;
      ctx.drawImage(img, 0, r, S, step, cx - w / 2, y0, w, Math.max(0.6, y1 - y0 + 0.6));
    }
    ctx.restore();
  }
  function pyramid(ctx, d, x, y, s, col, tuftY, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s / 2, y + s * 0.45); ctx.lineTo(x + s / 2, y + s * 0.45); ctx.lineTo(x, y - s * 0.55); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1.6 * d; ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x, tuftY); ctx.stroke();
    ctx.lineWidth = 1.2 * d; ctx.beginPath();
    for (const [dx, dy] of [[-0.9, -0.45], [0.9, -0.45], [-0.5, -0.75], [0.55, -0.8]]) { ctx.moveTo(x, tuftY); ctx.lineTo(x + dx * s, tuftY + dy * s * 0.8); }
    for (const [dx, dy] of [[-0.9, 0.55], [0.9, 0.55], [-0.45, 0.85], [0.5, 0.9]]) { ctx.moveTo(x + Math.sign(dx) * s * 0.3, y + s * 0.4); ctx.lineTo(x + dx * s, y + s * 0.4 + dy * s * 0.6); }
    ctx.stroke(); ctx.restore();
  }
  function label(ctx, d, txt, x, y, col, px, a, align = 'center', w = 700) {
    if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; font(ctx, d, px, w); ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4 * d; ctx.strokeStyle = 'rgba(10,12,16,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); ctx.restore();
  }
  function dashed(ctx, d, x0, x1, y, col, a, lw = 1.2) {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw * d; ctx.setLineDash([4 * d, 3 * d]);
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore();
  }

  // p: deck progress. B: the plot box (charts.js plotBox). Returns how much the traces should give way (0..1).
  function draw(ctx, d, B, p) {
    const vis = ss(...T.winIn, p); if (vis <= 0) return;
    const rec = ss(...T.recede, p) * (1 - ss(...T.back, p));          // 1 = out of focus behind the traces
    const cut = ss(...T.cut, p), tilt = ss(...T.tilt, p), grow = ss(...T.grow, p), split = ss(...T.split, p);
    const reveal = ss(...T.reveal, p), cells = ss(...T.cells, p), copy = ss(...T.copy, p);
    // --- the window seen from above, then turned
    const D0 = Math.min(B.w, B.h) * 0.86;
    const Dp = D0 * lerp(0.9 + 0.1 * vis, 1.12, rec);
    const cx = B.x + B.w / 2;
    // where the cut line sits: the window's centre, moving up as the face grows below it
    const faceH0 = DEP / 1000 / WMM * Dp;                               // 1400 um at the window's scale
    const cyTop = B.y + B.h * 0.5 - (faceH0 + 0.3 * Dp * 0.5) / 2 + 0.3 * Dp * 0.5 * 0.6;
    const cyMid = B.y + B.h * 0.5 + (CUT - 0.5) * Dp;
    const cy = lerp(cyMid, cyTop, ss(T.tilt[0], T.grow[1], p));
    const th = tilt * 1.2566;                                           // 72 degrees
    const below = 1 - ss(T.tilt[0], T.tilt[0] + 0.03, p);
    const surfA = vis * lerp(1, 0.16, rec) * (1 - ss(T.split[0], T.split[0] + 0.05, p));
    const sharp = 1 - rec;
    disc(ctx, blur, cx, cy, Dp, th, below, surfA * rec);
    disc(ctx, tex, cx, cy, Dp, th, below, surfA * sharp);
    // area names on the surface, while it is seen from above
    const la = surfA * sharp * (1 - ss(T.tilt[0], T.tilt[0] + 0.025, p));
    for (const [k, col, px] of [['M1', C.fl, 26], ['S1', C.s1, 26], ['M2', C.ink2, 17]]) {
      const [u, v] = J.labels[k]; label(ctx, d, k, cx + (u - 0.5) * Dp, cy + (v - CUT) * Dp, col, px, la);
    }
    if (la > 0.02 && p < T.recede[1]) {   // scale bar on the window: 1 mm
      const mm = Dp / WMM; ctx.save(); ctx.globalAlpha = la; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5 * d;
      const bx = cx + Dp * 0.36, by = cy + (1 - CUT) * Dp - 2 * d; ctx.beginPath(); ctx.moveTo(bx - mm, by + 10 * d); ctx.lineTo(bx, by + 10 * d); ctx.stroke();
      font(ctx, d, 12); ctx.fillStyle = C.ink2; ctx.textAlign = 'center'; ctx.fillText('1 mm', bx - mm / 2, by + 24 * d); ctx.restore();
    }
    // --- the cut: a line across the window at one anterior-posterior level, drawn medial to lateral
    const half = J.cut.half * Dp;
    if (cut > 0 && split < 1) {
      ctx.save(); ctx.globalAlpha = (1 - ss(0, 0.25, split)) * (1 - grow * 0.6); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2 * d; ctx.shadowColor = 'rgba(255,255,255,.8)'; ctx.shadowBlur = 8 * d;
      ctx.setLineDash(tilt > 0 ? [] : [6 * d, 4 * d]); ctx.beginPath(); ctx.moveTo(cx - half, cy); ctx.lineTo(cx - half + 2 * half * cut, cy); ctx.stroke(); ctx.restore();
    }
    if (rec > 0.5 && p > T.recede[1]) return 0;                        // the traces have the stage
    if (grow <= 0 && split <= 0) return 0;
    // --- the coronal face: grows down from the cut, then becomes A2
    // transform from um (x from the window centre line, y below pia) to screen: face (window scale) -> A2 layout (fit to B)
    const kF = Dp / (WMM * 1000), oxF = cx, oyF = cy;
    const kA = Math.min(B.w * 0.97 / TOT, B.h * 0.97 / (DEP + HEAD)), oxA = B.x + (B.w - TOT * kA) / 2, oyA = B.y + (B.h - (DEP + HEAD) * kA) / 2 + HEAD * kA;
    const k = lerp(kF, kA, split), oy = lerp(oyF, oyA, split);
    const dep = DEP * grow;                                             // how far down the face has grown (um)
    const Y = (um) => oy + um * k;
    // each piece's left edge and width, in screen px
    const piece = (sg, fx0, fw) => {                                    // fx0, fw: the A2 column (um), null = fades out
      const xf0 = oxF + sg.u0 * kF, wf = (sg.u1 - sg.u0) * kF;
      if (fx0 == null) return { x: xf0, w: wf };
      return { x: lerp(xf0, oxA + fx0 * kA, split), w: lerp(wf, fw * kA, split) };
    };
    const hh = dep * lerp(kF, kA, split);
    for (const sg of segs) {
      const isM = sg === m1, isS = sg === s1;
      const R = piece(sg, isM ? X_M : isS ? X_S : null, CW);
      const col = isM ? C.fl : isS ? C.s1 : C.ink3;
      const a = (isM || isS) ? 1 : 1 - ss(0, 0.3, split);
      if (a <= 0.01 || R.w <= 0.5) continue;
      ctx.save(); ctx.globalAlpha = a * ((isM || isS) ? 0.2 : 0.08); ctx.fillStyle = col; ctx.fillRect(R.x, Y(0), R.w, hh);
      ctx.globalAlpha = a * ((isM || isS) ? 0.95 : 0.3); ctx.strokeStyle = col; ctx.lineWidth = 1.6 * d; ctx.strokeRect(R.x + 0.8 * d, Y(0), R.w - 1.6 * d, hh); ctx.restore();
      if (isM || isS) {
        // layer lines in the column's colour, as each depth is reached; S1 alone has an L4 (schematic)
        const bnd = isS ? [LAY[0], L4[0], ...LAY.slice(1)] : LAY;
        for (const um of bnd) if (dep >= um) dashed(ctx, d, R.x + R.w * lerp(0.02, 0.34, split), R.x + R.w * 0.98, Y(um), col, 0.65 * ss(um, um + 60, dep));
        const names = isS ? [['L1', 0, 151], ['L2/3', 151, 380], ['L4', 380, 518], ['L5a', 518, 598], ['L5b', 598, 877], ['L6', 877, DEP]]
          : [['L1', 0, 151], ['L2/3', 151, 518], ['L5a', 518, 598], ['L5b', 598, 877], ['L6', 877, DEP]];
        const nl = ss(T.split[0] + 0.03, T.split[1], p);
        for (const [nm, a0, b0] of names) label(ctx, d, nm, R.x + 4 * d, Y((a0 + b0) / 2), col, R.w / d < 90 ? 9.5 : 13, nl * ss(b0 - 20, b0, dep), 'left', 700);
        label(ctx, d, isM ? 'M1' : 'S1', R.x + R.w / 2, Y(0) - lerp(14, 26, split) * d, col, lerp(16, 28, split), ss(T.grow[0], T.grow[0] + 0.03, p));
      }
    }
    // a scale bar on the face while it is at the window's scale
    const fb = grow * (1 - split);
    if (fb > 0.02) {
      const x1 = oxF + s1.u1 * kF, xb0 = x1 - 500 * kF, yb = Y(DEP) + 14 * d;
      ctx.save(); ctx.globalAlpha = fb; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5 * d; ctx.beginPath(); ctx.moveTo(xb0, yb); ctx.lineTo(x1, yb); ctx.stroke();
      font(ctx, d, 12); ctx.fillStyle = C.ink2; ctx.textAlign = 'center'; ctx.fillText('0.5 mm', (xb0 + x1) / 2, yb + 14 * d); ctx.restore();
    }
    // --- the sections rise into the gap the columns leave, pia first (the layers line up with the columns' lines)
    if (reveal > 0) {
      const mR = piece(m1, X_M, CW), sL = piece(s1, X_S, CW);
      const gx0 = mR.x + mR.w + GP * k, gx1 = sL.x - GP * k;
      if (gx1 - gx0 > 2) {
        const wS = SW * kA, hS = DEP * kA * reveal, xI = oxA + X_I * kA, xP = oxA + X_P * kA;
        ctx.save(); ctx.beginPath(); ctx.rect(gx0, Y(0), gx1 - gx0, Math.max(hS, 30 * d)); ctx.clip();
        ctx.globalAlpha = ss(0, 0.25, reveal);
        ctx.drawImage(sIT, 0, 0, sIT.naturalWidth, sIT.naturalHeight * reveal, xI, Y(0), wS, hS);
        ctx.drawImage(sPT, 0, 0, sPT.naturalWidth, sPT.naturalHeight * reveal, xP, Y(0), wS, hS);
        const ba = Math.min(ss(0.15, 0.4, reveal), ss(0.9, 1, split));   // both badges together, once the gap is fully open
        for (const [t, x, col] of [['IT', xI, C.it], ['PT', xP, C.pt]]) {
          if (ba <= 0) continue; ctx.save(); ctx.globalAlpha = ba; font(ctx, d, 15, 800); const tw = ctx.measureText(t).width + 12 * d;
          ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 5 * d, Y(0) + 5 * d, tw, 23 * d, 5 * d) : ctx.rect(x + 5 * d, Y(0) + 5 * d, tw, 23 * d); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, x + 11 * d, Y(0) + 17 * d); ctx.restore();
        }
        ctx.restore();
        for (const um of LAY) if (DEP * reveal >= um) dashed(ctx, d, Math.max(xI, gx0), Math.min(xP + wS, gx1), Y(um), '#ffffff', 0.7 * ss(um, um + 80, DEP * reveal), 1.3);
        // grey links from the columns' lines to the sections' lines
        for (const um of LAY) if (DEP * reveal >= um) { dashed(ctx, d, mR.x + mR.w, Math.max(xI, gx0), Y(um), C.ink3, 0.5 * split, 1); dashed(ctx, d, Math.min(xP + wS, gx1), sL.x, Y(um), C.ink3, 0.5 * split, 1); }
        label(ctx, d, 'PlexinD1 (IT) and Fezf2 (PT) mice · coronal sections', (xI + xP + wS) / 2, Y(0) - 11 * d, C.ink2, 11, ss(0.3, 0.6, reveal), 'center', 500);
        if (reveal > 0.95) {   // 100 um bar on the PT section, as on the poster
          const xb1 = xP + wS - 6 * d, xb0 = xb1 - 100 * kA, yb = Y(DEP) - 16 * d;
          ctx.save(); ctx.globalAlpha = ss(0.95, 1, reveal); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * d; ctx.beginPath(); ctx.moveTo(xb0, yb); ctx.lineTo(xb1, yb); ctx.stroke();
          ctx.restore(); label(ctx, d, '100 µm', (xb0 + xb1) / 2, yb - 10 * d, '#fff', 11.5, ss(0.95, 1, reveal));
        }
      }
    }
    // --- schematic cells in each column (A2): IT in L2/3 and L5a, PT in L5b; apical dendrites up to layer 1
    if (cells > 0) {
      for (const [x0, l23] of [[X_M, 330], [X_S, 265]]) {
        const X = (um) => oxA + (x0 + um) * kA;
        const s1c = 41 * kA, s2c = 57 * kA, tuft = Y(40);
        pyramid(ctx, d, X(151), Y(l23), Math.max(s1c, 7 * d), C.it, tuft, ss(0, 0.4, cells));
        pyramid(ctx, d, X(215), Y(558), Math.max(s1c, 7 * d), C.it, tuft, ss(0.2, 0.6, cells));
        pyramid(ctx, d, X(247), Y(735), Math.max(s2c, 9 * d), C.pt, tuft, ss(0.4, 0.8, cells));
        label(ctx, d, 'IT', X(151) + Math.max(s1c, 7 * d) * 0.9 + 3 * d, Y(l23) + 1 * d, C.it, 13, ss(0.3, 0.6, cells), 'left', 800);
        label(ctx, d, 'PT', X(247) - Math.max(s2c, 9 * d) * 0.6 - 4 * d, Y(735), C.pt, 13, ss(0.6, 0.9, cells), 'right', 800);
      }
    }
    // --- the question: a copy from M1 to S1. Which type sends it, which receives it?
    if (copy > 0) {
      const x0 = oxA + (X_M + CW * 0.7) * kA, x1 = oxA + (X_S + CW * 0.3) * kA, y = Y(0) - 50 * d, mid = (x0 + x1) / 2, cyq = y - 26 * d;
      const N = 40, n = Math.round(N * copy);
      ctx.save(); ctx.strokeStyle = C.cd; ctx.lineWidth = 3 * d; ctx.setLineDash([7 * d, 5 * d]); ctx.lineCap = 'round'; ctx.beginPath();
      const P = (t) => [lerp(lerp(x0, mid, t), lerp(mid, x1, t), t), lerp(lerp(y, cyq, t), lerp(cyq, y, t), t)];
      for (let i = 0; i <= n; i++) { const [x, yy] = P(i / N); i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke();
      if (copy > 0.98) { const [xa, ya] = P(1), [xb, yb] = P(0.96), an = Math.atan2(ya - yb, xa - xb); ctx.setLineDash([]); ctx.fillStyle = C.cd; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xa - 11 * d * Math.cos(an - 0.45), ya - 11 * d * Math.sin(an - 0.45)); ctx.lineTo(xa - 11 * d * Math.cos(an + 0.45), ya - 11 * d * Math.sin(an + 0.45)); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      label(ctx, d, 'corollary discharge?', mid, cyq - 6 * d, C.cd, 14, ss(0.5, 1, copy), 'center', 700);
    }
    const sk = ss(T.split[1], T.split[1] + 0.02, p);
    if (sk > 0) { ctx.save(); ctx.globalAlpha = sk; font(ctx, d, 11, 600); ctx.fillStyle = C.ink3; ctx.textAlign = 'center'; ctx.fillText('COLUMNS SCHEMATIC · SECTIONS REAL', oxA + TOT * kA / 2, Y(DEP) + 20 * d); ctx.restore(); }
    return 1;
  }
  return { draw };
}
