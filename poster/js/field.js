// The two-photon field with each cell lit by its own dF/F (CAREER·8, 2026-12-03).
// Data: media/trial.json (assets.py): per cell its Suite2p footprint (run-length rows), its area (f = FLMo, s = S1Oro,
// o = outside both areas) and, for FLMo / S1Oro cells, dF/F in 0.1 % steps for every 2P frame of the trial window.

export const COL = {
  f: [224, 114, 42],    // FLMo  #E0722A (poster)
  s: [46, 111, 176],    // S1Oro #2E6FB0 (poster)
};
const HOT = [255, 236, 200];

export function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
}

export class FieldPainter {
  constructor(img, trial) {
    const N = this.N = trial.px;
    this.T = trial;
    this.cells = trial.cells.map((c) => {
      const p = [];
      for (const [y, x0, len] of c.r) for (let x = x0; x < x0 + len; x++) p.push(y * N + x);
      return { k: c.k, v: c.v || null, p: Int32Array.from(p), m: c.m };
    });
    this.base = document.createElement('canvas'); this.base.width = this.base.height = N;
    const b = this.base.getContext('2d');
    b.filter = 'none';
    b.drawImage(img, 0, 0, N, N);
    // cool, dimmed mean image: the cells' own colour is the signal
    const id = b.getImageData(0, 0, N, N), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = d[i] * 0.62;
      d[i] = g * 0.86; d[i + 1] = g * 0.95; d[i + 2] = g * 1.0;
    }
    b.putImageData(id, 0, 0);
    // the same image in tissue tones (dark rose to muted pink), for fields seen on the brain's surface
    this.tissue = document.createElement('canvas'); this.tissue.width = this.tissue.height = N;
    { const t = this.tissue.getContext('2d'); t.drawImage(img, 0, 0, N, N); const q = t.getImageData(0, 0, N, N), e = q.data;
      for (let i = 0; i < e.length; i += 4) { const g = e[i] / 255; e[i] = 26 + 120 * g; e[i + 1] = 14 + 74 * g; e[i + 2] = 15 + 70 * g; } t.putImageData(q, 0, 0); }
    // soft edge: the field melts into whatever is around it (no square)
    this.mask = document.createElement('canvas'); this.mask.width = this.mask.height = N;
    { const m = this.mask.getContext('2d'), q = m.createImageData(N, N), e = q.data, sm = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / (N - 1), v = y / (N - 1), r = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2);
        const a = sm(0, 0.2, Math.min(u, 1 - u)) * sm(0, 0.2, Math.min(v, 1 - v)) * (1 - sm(0.95, 1.38, r)); e[(y * N + x) * 4 + 3] = Math.round(255 * a); }
      m.putImageData(q, 0, 0); }
    this.round = document.createElement('canvas'); this.round.width = this.round.height = N;
    { const m = this.round.getContext('2d'), g = m.createRadialGradient(N / 2, N / 2, N * 0.18, N / 2, N / 2, N * 0.56);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.fillRect(0, 0, N, N); }
    this.glow = document.createElement('canvas'); this.glow.width = this.glow.height = N;
    this.gctx = this.glow.getContext('2d');
    this.gid = this.gctx.createImageData(N, N);
    this.small = document.createElement('canvas'); this.small.width = this.small.height = N / 4;
    this.sctx = this.small.getContext('2d');
    this.tiny = document.createElement('canvas'); this.tiny.width = this.tiny.height = N / 16;
    this.tctx = this.tiny.getContext('2d');
    this.last = [];
  }

  frameAt(t) {
    const T = this.T; return Math.max(0, Math.min(T.n - 1, Math.round((t - T.t0) * T.fs)));
  }

  level(c, i) {
    if (!c.v) return null; const v = c.v[i]; return v == null ? null : v / 10;
  }

  // gain: how strongly activity lights a cell (0..1 dF/F per full glow); others: alpha of outside-area cells
  paint(ctx, t, { size = this.N, others = 0.0, base = 1, gain = 1 / 40, ring = 0, tint = 'cool', feather = false, blend = 'lighter', floor = 0.10, hot = true, cols = COL } = {}) {
    const N = this.N, d = this.gid.data, i = this.frameAt(t);
    for (const p of this.last) { d[p * 4 + 3] = 0; }
    this.last = [];
    for (const c of this.cells) {
      let a, col;
      if (c.k === 'o') { if (!others) continue; a = others; col = [150, 158, 170]; }
      else {
        const v = this.level(c, i); if (v == null) continue;
        a = Math.max(0, Math.min(1, v * gain)); a = Math.pow(a, 0.8);
        const cc = cols[c.k], h = hot ? Math.max(0, a - 0.55) / 0.45 : 0;   // hot = false: each area keeps its own colour (quick page, B)
        col = [cc[0] + (HOT[0] - cc[0]) * h, cc[1] + (HOT[1] - cc[1]) * h, cc[2] + (HOT[2] - cc[2]) * h];
        a = floor + (1 - floor) * a;
      }
      const A = Math.round(a * 255);
      for (const p of c.p) { const q = p * 4; d[q] = col[0]; d[q + 1] = col[1]; d[q + 2] = col[2]; d[q + 3] = A; }
      for (const p of c.p) this.last.push(p);
    }
    this.gctx.putImageData(this.gid, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (feather) ctx.clearRect(0, 0, size, size);
    if (base > 0) { ctx.globalAlpha = base; ctx.drawImage(tint === 'tissue' ? this.tissue : this.base, 0, 0, size, size); ctx.globalAlpha = 1; }
    // bloom: the cells, then two blurred copies (drawn down and up again), added on top
    this.sctx.clearRect(0, 0, N / 4, N / 4); this.sctx.drawImage(this.glow, 0, 0, N / 4, N / 4);
    this.tctx.clearRect(0, 0, N / 16, N / 16); this.tctx.drawImage(this.glow, 0, 0, N / 16, N / 16);
    ctx.globalCompositeOperation = blend;
    ctx.drawImage(this.glow, 0, 0, size, size);
    ctx.globalAlpha = 0.85; ctx.drawImage(this.small, 0, 0, size, size);
    ctx.globalAlpha = 0.55; ctx.drawImage(this.tiny, 0, 0, size, size);
    if (feather) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(feather === 'round' ? this.round : this.mask, 0, 0, size, size); }
    ctx.restore();
    if (ring) { ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${ring})`; ctx.lineWidth = size / 256; ctx.strokeRect(0, 0, size, size); ctx.restore(); }
  }
}

// Camera frames: 8 sheets, sheet s holds frames s, s+8, s+16 ... (assets.py); the first sheet alone covers the trial.
export class CamSheets {
  constructor(meta, base) {
    this.M = meta; this.img = new Array(meta.stride).fill(null); this.base = base;
    this.order = [0, 4, 2, 6, 1, 5, 3, 7].filter((s) => s < meta.stride);
  }
  async load(onEach) {
    for (const s of this.order) {
      try { this.img[s] = await loadImage(this.base + this.M.sheets[s]); onEach && onEach(s); } catch (e) { /* keep going */ }
    }
  }
  ready() { return this.img.some(Boolean); }
  // nearest frame whose sheet has loaded
  pick(i) {
    const M = this.M; let best = -1, bd = 1e9;
    for (let s = 0; s < M.stride; s++) {
      if (!this.img[s]) continue;
      const k = Math.round((i - s) / M.stride), j = Math.max(0, Math.min(M.n - 1, s + k * M.stride));
      const jj = (j - s) % M.stride === 0 ? j : s + Math.floor((M.n - 1 - s) / M.stride) * M.stride;
      const dd = Math.abs(jj - i); if (dd < bd) { bd = dd; best = jj; }
    }
    return best;
  }
  draw(ctx, i, x, y, w, h, which = 'both') {
    const j = this.pick(i); if (j < 0) return false;
    const M = this.M, s = j % M.stride, q = (j - s) / M.stride, r = Math.floor(q / M.cols), c = q % M.cols;
    const [tw, th] = M.tile, im = this.img[s];
    if (which === 'both') ctx.drawImage(im, c * tw, r * th, tw, th, x, y, w, h);
    else { const half = tw / 2, ox = which === 'side' ? 0 : half; ctx.drawImage(im, c * tw + ox, r * th, half, th, x, y, w, h); }
    return true;
  }
}
