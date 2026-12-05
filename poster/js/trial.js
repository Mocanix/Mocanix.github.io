// One trial, scroll = time (CAREER·8, 2026-12-03). Cameras, the field's cells, every cell's trace and each area's mean.
// Caption numbers are the area means of this trial at each moment (assets.py prints them; checked 19:5x):
// lick bout -0.45 s: FLMo 25.0 %, S1Oro 23.4 % | pellet in mouth: 24.6, 22.2 | hand lift +0.92: 2.6, 0.0 |
// first bite +1.45: 4.7, -0.3 | bites +1.94 / +3.02 / +4.49: FLMo 11.0 / 10.1 / 14.0, S1Oro 0.1 / 0.2 / -0.4.
import { FieldPainter } from './field.js?v=9';

const EV = { lick: '#E0A000', pim: '#1A9850', lift: '#D93A3A' };
const AREA = { flmo: { k: 'f', name: 'FLMo', col: '#E0722A' }, s1oro: { k: 's', name: 'S1Oro', col: '#4F8FD6' } };

export function buildTimeline(ev) {
  // segments in scroll units: 1 unit per second of trial, plus holds at each moment
  const H = [
    { t: -2.5, u: 0.9, id: 'start' },
    { t: ev.lick, u: 1.1, id: 'lick' },
    { t: 0, u: 1.1, id: 'pim' },
    { t: ev.lift, u: 1.1, id: 'lift' },
    { t: ev.first, u: 1.0, id: 'first' },
    { t: ev.bites[0], u: 1.0, id: 'bite1' },
    { t: ev.bites[1], u: 1.0, id: 'bite2' },
    { t: ev.bites[2], u: 1.1, id: 'bite3' },
    { t: 5.5, u: 1.2, id: 'end' },
  ];
  const seg = []; let U = 0;
  for (let i = 0; i < H.length; i++) {
    if (i > 0) { const du = (H[i].t - H[i - 1].t) * 1.0; seg.push({ kind: 'move', t0: H[i - 1].t, t1: H[i].t, u0: U, u1: U + du }); U += du; }
    seg.push({ kind: 'hold', t0: H[i].t, t1: H[i].t, u0: U, u1: U + H[i].u, id: H[i].id }); U += H[i].u;
  }
  return { seg, U, holds: H };
}

export function tAt(TL, p) {
  const u = p * TL.U; for (const s of TL.seg) if (u <= s.u1) { const f = s.u1 > s.u0 ? (u - s.u0) / (s.u1 - s.u0) : 0; return { t: s.t0 + (s.t1 - s.t0) * f, s }; }
  const s = TL.seg[TL.seg.length - 1]; return { t: s.t1, s };
}
export function pOfHold(TL, id) { const s = TL.seg.find((x) => x.id === id); return s ? (s.u0 + (s.u1 - s.u0) * 0.5) / TL.U : 0; }

export class Trial {
  constructor(root, { trial, fieldImg, cams, one = null }) {
    this.root = root; this.T = trial; this.cams = cams; this.one = one;   // one: media/b_cells.json (quick page, B)
    this.painter = new FieldPainter(fieldImg, trial);
    this.TL = buildTimeline(trial.events);
    this.cv = { cam: root.querySelector('#cv-cam'), field: root.querySelector('#cv-field'), tr: root.querySelector('#cv-tr') };
    this.ctx = {}; for (const k in this.cv) this.ctx[k] = this.cv[k].getContext('2d');
    this.clock = root.querySelector('#clock'); this.cap = root.querySelectorAll('.cap'); this.chips = root.querySelectorAll('.chip');
    this.t = -2.5;
    this.series = {};
    for (const a in AREA) {
      const k = AREA[a].k, rows = trial.cells.filter((c) => c.k === k && c.v).map((c) => c.v.map((x) => (x == null ? NaN : x / 10)));
      this.series[a] = { rows, mean: trial.mean[a].map((x) => x / 10) };
    }
    new ResizeObserver(() => this.layout()).observe(root.querySelector('.inst'));
    this.layout();
  }

  layout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const k in this.cv) { const c = this.cv[k], r = c.getBoundingClientRect(); c.width = Math.max(2, Math.round(r.width * dpr)); c.height = Math.max(2, Math.round(r.height * dpr)); }
    this.dpr = dpr; this.draw(this.t, true);
  }

  update(p) { const { t, s } = tAt(this.TL, p); this.draw(t); this.caption(s, t); }

  caption(s, t) {
    // the caption for the hold we are in, or the move just before a hold
    let id = s.kind === 'hold' ? s.id : null;
    if (!id) { const nxt = this.TL.seg.find((x) => x.kind === 'hold' && x.t0 >= t); id = nxt ? 'to-' + nxt.id : 'end'; }
    for (const c of this.cap) c.classList.toggle('on', c.dataset.k.split(' ').includes(id));
    for (const c of this.chips) c.classList.toggle('on', c.dataset.k.split(' ').some((k) => k === id || 'to-' + k === id));
  }

  draw(t, force = false) {
    if (!force && Math.abs(t - this.t) < 1e-4) return; this.t = t;
    const T = this.T, i = this.painter.frameAt(t);
    // clock
    const tc = this.one ? t - T.events.lift : t;   // quick page B: the clock counts from hand lift, like its traces (NB·43)
    const s = (tc >= 0 ? '+' : '−') + Math.abs(tc).toFixed(2);
    if (this.clock.textContent !== s) this.clock.textContent = s;
    if (this.one && !this._cl) { const sm = this.root.querySelector('.clockbox small'); if (sm) sm.textContent = 's from hand lift'; this._cl = 1; }
    // cameras
    const cc = this.ctx.cam, cw = this.cv.cam.width, ch = this.cv.cam.height;
    cc.fillStyle = '#050608'; cc.fillRect(0, 0, cw, ch);
    if (!this.cams.draw(cc, i, 0, 0, cw, ch)) { cc.fillStyle = '#9aa3ad'; cc.font = `${12 * this.dpr}px system-ui`; cc.fillText('loading the cameras…', 12 * this.dpr, 22 * this.dpr); }
    cc.fillStyle = 'rgba(5,6,8,.55)'; const lab = (x, txt) => { cc.font = `600 ${10.5 * this.dpr}px system-ui, sans-serif`; const w = cc.measureText(txt).width + 12 * this.dpr; cc.fillRect(x, 6 * this.dpr, w, 18 * this.dpr); cc.fillStyle = '#e9edf2'; cc.fillText(txt, x + 6 * this.dpr, 19 * this.dpr); cc.fillStyle = 'rgba(5,6,8,.55)'; };
    lab(6 * this.dpr, 'SIDE CAMERA'); lab(cw / 2 + 6 * this.dpr, 'FRONT CAMERA');
    cc.fillStyle = '#050608'; cc.fillRect(cw / 2 - this.dpr, 0, 2 * this.dpr, ch);
    // field
    const fc = this.ctx.field, fw = this.cv.field.width;
    fc.clearRect(0, 0, fw, fw);
    if (this.one) {   // quick page (Mo 09:03): the areas in the page's own FLMo / S1Oro colours, no white-hot; the two traced cells ringed
      this.painter.paint(fc, t, { size: fw, others: 0.08, base: 0.55, floor: 0.38, hot: false, blend: 'source-over', cols: { f: [224, 114, 42], s: [93, 155, 224] } });
      const k = fw / 512, d = this.dpr;
      for (const [key, col] of [['fl', '#E0722A'], ['s1', '#5d9be0']]) {
        const c = T.cells[this.one[key].cell]; if (!c) continue; const x = c.m[1] * k, y = c.m[0] * k;
        fc.lineWidth = 2.5 * d; fc.strokeStyle = '#fff'; fc.beginPath(); fc.arc(x, y, 9 * d, 0, 7); fc.stroke();
        fc.lineWidth = 1.5 * d; fc.strokeStyle = col; fc.beginPath(); fc.arc(x, y, 12 * d, 0, 7); fc.stroke();
      }
    } else this.painter.paint(fc, t, { size: fw, others: 0.16 });
    // traces
    this.traces(t);
  }

  // quick page, B (Mo 09:03): ONE trace per area, a chosen cell's average over the session's stereotyped (canonical) trials,
  // aligned to hand lift and smoothed (build/b_cells.py); the playhead runs at the trial's time from its own hand lift
  oneTraces(t) {
    const c = this.ctx.tr, W = this.cv.tr.width, H = this.cv.tr.height, d = this.dpr, O = this.one, ev = this.T.events;
    c.clearRect(0, 0, W, H);
    // the small print first, so the plots leave room for every line of it. NB·43 13:24: say what the type shares are shares of
    // (all IT cells clustered at 30 frames/s, the poster's I / J populations), not this field
    c.font = `${9.5 * d}px system-ui, sans-serif`;
    const fmt = (n) => n.toLocaleString('en-US');
    const dis = `Each: the clearest example of its area in this field (${O.fl.n_area_field} FLMo IT, ${O.s1.n_area_field} S1Oro IT cells), averaged over ${O.n_canonical} stereotyped trials, aligned to hand lift, smoothed. Type shares are of all IT cells clustered at 30 frames/s: ${fmt(O.fl.n_pooled)}\u00a0FLMo (${O.fl.n_mice_pooled}\u00a0mice), ${fmt(O.s1.n_pooled)}\u00a0S1Oro (${O.s1.n_mice_pooled}\u00a0mice).`;
    const words = dis.split(' '), lines = []; let ln = '';
    for (const w of words) { if (ln && c.measureText(ln + ' ' + w).width > W - 10 * d) { lines.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } lines.push(ln);
    const padL = 12 * d, padR = 12 * d, padT = 6 * d, padB = (22 + 12 * lines.length) * d, gap = 8 * d;
    const x0 = -2.5 - ev.lift, x1 = 5.5 - ev.lift, X = (x) => padL + (x - x0) / (x1 - x0) * (W - padL - padR);
    const ph = (H - padT - padB - gap) / 2, now = t - ev.lift;
    for (const [key, top, col, name] of [['fl', padT, '#E0722A', 'FLMo'], ['s1', padT + ph + gap, '#5d9be0', 'S1Oro']]) {
      const tr = O[key].trace, lo = Math.min(...tr), hi = Math.max(...tr), pad = (hi - lo) * 0.15, yr = [Math.min(lo - pad, -2), hi + pad];
      const lh = 17 * d, Y = (v) => top + lh + (1 - (v - yr[0]) / (yr[1] - yr[0])) * (ph - lh);   // the trace starts under its label line
      c.strokeStyle = 'rgba(233,237,242,.22)'; c.lineWidth = d; c.setLineDash([3 * d, 4 * d]); c.beginPath(); c.moveTo(padL, Y(0)); c.lineTo(W - padR, Y(0)); c.stroke(); c.setLineDash([]);
      if (now >= 0) { c.strokeStyle = EV.lift; c.lineWidth = 2 * d; c.beginPath(); c.moveTo(X(0), top); c.lineTo(X(0), top + ph); c.stroke(); }
      c.save(); c.beginPath(); c.rect(padL, top, W - padL - padR, ph); c.clip();
      c.strokeStyle = col; c.lineWidth = 3.4 * d; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); let pen = false, lx = 0, ly = 0;
      for (let k = 0; k < tr.length; k++) { const x = O.t0 + k * O.dt; if (x < x0) continue; if (x > now || x > x1) break; lx = X(x); ly = Y(tr[k]); pen ? c.lineTo(lx, ly) : c.moveTo(lx, ly); pen = true; }
      c.stroke(); c.restore();
      if (pen) { c.fillStyle = '#fff'; c.beginPath(); c.arc(lx, ly, 4.6 * d, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(lx, ly, 3 * d, 0, 7); c.fill(); }
      // one line: the cell, then its response type in the pooled clustering and that type's share of all the area's IT cells
      const OC = O[key], nm = name + ' IT cell'; c.fillStyle = col; c.font = `800 ${12.5 * d}px system-ui, sans-serif`; c.textAlign = 'left'; c.fillText(nm, padL + 2 * d, top + 12 * d);
      const nw = c.measureText(nm + '  ').width, lab = `type ${OC.type} "${OC.type_name}" · ${OC.type_share_pooled}% of all ${name} IT`;
      c.font = `600 ${10 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(214,220,227,.9)';
      const room = W - padR - (padL + 2 * d + nw), wl = c.measureText(lab).width;   // a narrow phone: shrink the line, never cut it
      if (wl > room) c.font = `600 ${Math.max(7.5, 10 * room / wl) * d}px system-ui, sans-serif`;
      c.fillText(lab, padL + 2 * d + nw, top + 12 * d);
      // a 10 % bar for scale
      c.strokeStyle = 'rgba(233,237,242,.6)'; c.lineWidth = 2 * d; const bx = W - padR - 2 * d; c.beginPath(); c.moveTo(bx, Y(0)); c.lineTo(bx, Y(10)); c.stroke();
      c.fillStyle = 'rgba(233,237,242,.75)'; c.font = `${10 * d}px system-ui, sans-serif`; c.textAlign = 'right'; c.fillText('10%', bx - 4 * d, (Y(0) + Y(10)) / 2 + 3 * d);
    }
    c.fillStyle = 'rgba(167,176,187,.95)'; c.font = `${10 * d}px system-ui, sans-serif`; c.textAlign = 'center';
    c.fillText('hand lift', X(0), H - padB + 12 * d);
    c.font = `${9.5 * d}px system-ui, sans-serif`;   // NB·43: the cells were chosen, how many from, and what the type shares are of
    lines.forEach((l, k, a) => c.fillText(l, W / 2, H - 4 * d - (a.length - 1 - k) * 12 * d));
  }

  traces(t) {
    if (this.one) return this.oneTraces(t);
    const c = this.ctx.tr, W = this.cv.tr.width, H = this.cv.tr.height, d = this.dpr, T = this.T;
    c.clearRect(0, 0, W, H);
    const padL = 34 * d, padR = 10 * d, padT = 8 * d, padB = 22 * d, gap = 10 * d;
    const x0 = -2.5, x1 = 5.5, X = (x) => padL + (x - x0) / (x1 - x0) * (W - padL - padR);
    const ph = (H - padT - padB - gap) / 2;
    const yr = [-15, 60];
    const ev = T.events, tt = (k) => T.t0 + k / T.fs, kmax = this.painter.frameAt(t);
    const panels = [['flmo', padT], ['s1oro', padT + ph + gap]];
    for (const [a, top] of panels) {
      const Y = (v) => top + (1 - (v - yr[0]) / (yr[1] - yr[0])) * ph, A = AREA[a], S = this.series[a];
      // frame
      c.strokeStyle = 'rgba(233,237,242,.10)'; c.lineWidth = d; c.beginPath(); c.moveTo(padL, Y(0)); c.lineTo(W - padR, Y(0)); c.stroke();
      c.fillStyle = A.col; c.font = `700 ${11 * d}px system-ui, sans-serif`; c.textAlign = 'left'; c.fillText(A.name + ' IT', padL + 4 * d, top + 12 * d);
      c.fillStyle = 'rgba(167,176,187,.9)'; c.font = `${9.5 * d}px system-ui, sans-serif`; c.textAlign = 'right';
      c.fillText('0', padL - 5 * d, Y(0) + 3 * d); c.fillText('40%', padL - 5 * d, Y(40) + 3 * d);
      c.strokeStyle = 'rgba(233,237,242,.07)'; c.beginPath(); c.moveTo(padL, Y(40)); c.lineTo(W - padR, Y(40)); c.stroke();
      // event lines that have happened
      for (const [k, x] of [['lick', ev.lick], ['pim', 0], ['lift', ev.lift]]) {
        if (t < x) continue; c.strokeStyle = EV[k]; c.globalAlpha = 0.85; c.lineWidth = 1.6 * d; c.beginPath(); c.moveTo(X(x), top); c.lineTo(X(x), top + ph); c.stroke(); c.globalAlpha = 1;
      }
      for (const b of [ev.first, ...ev.bites]) { if (t < b || b > x1) continue; c.strokeStyle = 'rgba(233,237,242,.35)'; c.lineWidth = d; c.setLineDash([2 * d, 3 * d]); c.beginPath(); c.moveTo(X(b), top); c.lineTo(X(b), top + ph); c.stroke(); c.setLineDash([]); }
      // every cell, faint, revealed up to now
      c.save(); c.beginPath(); c.rect(padL, top, W - padL - padR, ph); c.clip();
      c.strokeStyle = A.col; c.globalAlpha = 0.16; c.lineWidth = 0.9 * d;
      for (const r of S.rows) { c.beginPath(); let pen = false; for (let k = 0; k <= kmax; k++) { const v = r[k]; if (!isFinite(v)) { pen = false; continue; } const px = X(tt(k)), py = Y(v); if (pen) c.lineTo(px, py); else { c.moveTo(px, py); pen = true; } } c.stroke(); }
      // the area mean, bold
      c.globalAlpha = 1; c.lineWidth = 2.6 * d; c.lineJoin = 'round'; c.beginPath();
      for (let k = 0; k <= kmax; k++) { const px = X(tt(k)), py = Y(S.mean[k]); if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
      c.restore();
      // now
      const v = S.mean[kmax]; c.fillStyle = '#fff'; c.beginPath(); c.arc(X(tt(kmax)), Y(v), 4.2 * d, 0, 7); c.fill(); c.fillStyle = A.col; c.beginPath(); c.arc(X(tt(kmax)), Y(v), 2.8 * d, 0, 7); c.fill();
    }
    // time axis
    c.fillStyle = 'rgba(167,176,187,.95)'; c.font = `${9.5 * d}px system-ui, sans-serif`; c.textAlign = 'center';
    for (let s = -2; s <= 5; s++) c.fillText((s > 0 ? '+' : s < 0 ? '−' : '') + Math.abs(s), X(s), H - 7 * d);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2 * d; c.beginPath(); c.moveTo(X(t), padT); c.lineTo(X(t), H - padB + 2 * d); c.stroke();
  }
}
