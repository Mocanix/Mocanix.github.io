// The end card's five next steps, each placed with its own small picture (MAIN·25b, 2026-12-05, Mo 07:24: "The what we would test
// next needs a cool animation that ends with placing each "next" thing we're gonna do with a cool diagram next to it").
//
// playNext(endEl) is called each time the end card opens. It puts a schematic beside each step (a third column of the step's row)
// and plays the card: the steps land one by one, each picture draws itself (outlines first, then cells, then what the experiment
// does), and it ends with all five placed. Steps below the fold on a phone land when they are scrolled to. It takes over the five
// rows' entrance from the tour's .rise fade (cancelled on the rows only, so the two do not fight); everything else on the card is
// left to the tour. Calling it again removes the old pictures and animations first. Reduced motion: the final state at once.
// Every entrance only holds an element hidden before it starts (fill 'backwards'), so the finished card is the plain page, and
// each is also finished on a timer, as in tour.js, in case a phone holds the animation clock back.
//
// The brain maps (steps 1-4) are the poster's own A1 window (media/window.json polys, in mm: Allen CCFv3 dorsal projection, right
// hemisphere, anterior up, lateral right): FLMo is the poster's zone circle (fitted to its 72 points), S1Oro its outline (smoothed
// through its 14 points). Cells, the field, pipettes, the light and the two mouth sketches are schematic: no sizes, counts or
// results are implied. Colours are the poster's (FLMo, S1Oro, IT, PT, the corollary-discharge red).

const C = { fl: '#E0722A', s1: '#5d9be0', it: '#00BFBF', pt: '#BF00BF', cd: '#E0473F', ink: '#eef1f5', ink2: '#aab3be', ink3: '#6f7986', off: '#59626e', bg: '#0b0f15', light: '#9cc9ff' };
const FONT = '-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif';
const f1 = (v) => Math.round(v * 10) / 10;
const SP = 0.85;                       // speed of the pictures (all their times below are scaled by it)
const T0 = 620, STAG = 720;            // first step lands after the heading has risen; then one step every STAG ms
const EO = 'cubic-bezier(.2,.9,.2,1)', EIO = 'cubic-bezier(.45,0,.2,1)';

// ---------------------------------------------------------------- the map (mm -> picture units, 100 x 100)
const X0 = -0.84, Y0 = -1.44, K = 100 / 1.9;
const P = (x, y) => [(x - X0) * K, (y - Y0) * K];
const FL = { c: P(-0.1372, -0.7731), r: 0.643 * K };
const ORO = [[0.6279, -0.3602], [0.3811, -0.2549], [0.2028, 0.0368], [0.1262, 0.3768], [0.1421, 0.6555], [0.2757, 0.9226], [0.4013, 1.0445],
  [0.7168, 1.028], [0.9153, 0.9514], [0.9961, 0.6923], [1.0004, 0.4007], [0.9716, 0.1054], [0.8706, -0.166], [0.7492, -0.3235]].map(([x, y]) => P(x, y));
const smooth = (p) => {   // closed Catmull-Rom through the points, as cubic Beziers
  const n = p.length; let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`;
  }
  return d + 'Z';
};
const ORO_D = smooth(ORO);
const circ = ([cx, cy], r) => `M${f1(cx - r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 1 1 ${f1(cx + r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 1 1 ${f1(cx - r)} ${f1(cy)}Z`;
const FL_D = circ(FL.c, FL.r);
// an open arrowhead at `tip`, pointing along (dx, dy)
const head = ([x, y], dx, dy, L = 4.6, a = 0.5) => {
  const g = Math.atan2(dy, dx), p = (s) => [f1(x - L * Math.cos(g + s * a)), f1(y - L * Math.sin(g + s * a))];
  const [l, r] = [p(1), p(-1)]; return `M${l[0]} ${l[1]}L${f1(x)} ${f1(y)}L${r[0]} ${r[1]}`;
};

// ---------------------------------------------------------------- a picture = SVG markup + the animations to play on it
const attr = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${v}"`).join('');
class Dg {
  constructor(label) { this.label = label; this.s = []; this.k = []; this.n = 0; }
  add(tag, at = {}, inner = null) { const id = this.n++; this.s.push(`<${tag} data-n="${id}"${attr(at)}${inner == null ? '/>' : `>${inner}</${tag}>`}`); return id; }
  open(at = {}) { const id = this.n++; this.s.push(`<g data-n="${id}"${attr(at)}>`); return id; }
  close() { this.s.push('</g>'); }
  raw(s) { this.s.push(s); }
  on(id, kf, t, u, o = {}) { this.k.push([id, kf, t, u, o]); return id; }
  svg(bg = false) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${this.label}">` +
      (bg ? `<rect width="100" height="100" fill="${C.bg}"/>` : '') + this.s.join('') + '</svg>';
  }
  play(svg, base, A) {
    const el = {}; for (const e of svg.querySelectorAll('[data-n]')) el[e.getAttribute('data-n')] = e;
    for (const [id, kf, t, u, o] of this.k) if (el[id]) A(el[id], kf, { delay: base + t * SP, duration: u * SP, easing: o.e || EIO, fill: o.fill || 'backwards' });
  }
}
// the kinds of motion
const DRAW = [{ strokeDasharray: '1 2', strokeDashoffset: 1.01 }, { strokeDasharray: '1 2', strokeDashoffset: 0 }];   // needs pathLength="1"
const FADE = [{ opacity: 0 }, { opacity: 1 }];
const RISE = (dx, dy) => [{ opacity: 0, transform: `translate(${dx}px,${dy}px)` }, { opacity: 1, transform: 'translate(0px,0px)' }];
const PULSE = (rev) => [{ strokeOpacity: 1, strokeDasharray: '.16 3', strokeDashoffset: rev ? -1 : 0.16 }, { strokeOpacity: 1, strokeDasharray: '.16 3', strokeDashoffset: rev ? 0.16 : -1 }];
const line = (c, w = 1.3, more = {}) => ({ fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more });
const text = (d, x, y, s, c, anchor = 'middle', size = 10.5) => d.add('text', { x, y, fill: c, 'font-family': FONT, 'font-size': size, 'font-weight': 650, 'text-anchor': anchor, 'letter-spacing': '.02em' }, s);

// the two areas on the poster's window map: fills fade, outlines draw themselves
function map(d) {
  d.on(d.add('path', { d: FL_D, fill: C.fl, 'fill-opacity': 0.1 }), FADE, 260, 500);
  d.on(d.add('path', { d: ORO_D, fill: C.s1, 'fill-opacity': 0.1 }), FADE, 340, 500);
  const fl = d.add('path', { d: FL_D, ...line(C.fl, 1.3), pathLength: 1 }), s1 = d.add('path', { d: ORO_D, ...line(C.s1, 1.3), pathLength: 1 });
  d.on(fl, DRAW, 0, 650); d.on(s1, DRAW, 110, 650);
}
const dot = (d, [x, y], r, at, t) => d.on(d.add('circle', { cx: x, cy: y, r, ...at }), RISE(0, -2.5), t, 320, { e: EO });

// 1. Is it causal? Silence FLMo (hM4Di + DCZ): the link (red) from FLMo IT cells to S1Oro PT cells; DCZ arrives, the IT cells go grey
function d1() {
  const d = new Dg('Schematic: on the poster window map, DCZ silences the FLMo IT cells that are the source of the candidate link to S1Oro PT cells');
  map(d);
  const off = d.add('path', { d: FL_D, fill: C.off, 'fill-opacity': 0.24 });                 // FLMo dims as it is silenced
  d.on(off, FADE, 1650, 600);
  [[24, 22], [41, 14], [55, 27], [25, 45], [40, 33]].forEach((p, i) => {
    const id = dot(d, p, 2.4, { fill: C.it, 'fill-opacity': 0, stroke: C.off, 'stroke-width': 1.1 }, 420 + 60 * i);
    d.on(id, [{ fillOpacity: 1, stroke: C.it }, { fillOpacity: 0, stroke: C.off }], 1650 + 40 * i, 520);
  });
  [[68, 70], [81, 67], [74, 82], [87, 79], [62, 90]].forEach((p, i) => dot(d, p, 2.5, { fill: C.pt }, 540 + 60 * i));
  const L = 'M47 43C56 48 62 56 68.2 67.6';
  d.on(d.add('path', { d: L, ...line(C.cd, 1.5, { 'stroke-dasharray': '2.4 2.2', 'stroke-opacity': 0.55 }) }), FADE, 1650, 500);   // the link, its source off
  const lk = d.add('path', { d: L, ...line(C.cd, 1.6, { 'stroke-opacity': 0 }), pathLength: 1 });   // the link drawn live, then handed over
  d.on(lk, [{ strokeOpacity: 1, strokeDasharray: '1 2', strokeDashoffset: 1.01 }, { strokeOpacity: 1, strokeDasharray: '1 2', strokeDashoffset: 0, offset: 0.45 },
    { strokeOpacity: 1, strokeDasharray: '1 2', strokeDashoffset: 0, offset: 0.7 }, { strokeOpacity: 0, strokeDasharray: '1 2', strokeDashoffset: 0 }], 820, 1300, { e: 'linear' });
  const hd = d.add('path', { d: head([68.2, 67.6], 6.2, 11.6), ...line(C.cd, 1.5, { 'stroke-opacity': 0.55 }) });
  d.on(hd, FADE, 1180, 200); d.on(hd, [{ strokeOpacity: 1 }, { strokeOpacity: 0.55 }], 1650, 500);
  d.on(d.add('path', { d: L, ...line(C.ink, 2, { 'stroke-opacity': 0, 'stroke-linecap': 'butt' }), pathLength: 1 }), PULSE(false), 1260, 420, { fill: 'none', e: 'ease-in' });
  // DCZ, and its block on FLMo (the T bar) at the area's edge
  const g = d.open(); text(d, 86, 11.5, 'DCZ', C.ink2);
  const u = [37 + 0.898 * (FL.r + 3), 35 - 0.44 * (FL.r + 3)], v = [81.6, 14.4], dx = u[0] - v[0], dy = u[1] - v[1], m = Math.hypot(dx, dy), n = [-dy / m * 3.6, dx / m * 3.6];
  d.add('path', { d: `M${f1(v[0])} ${f1(v[1])}L${f1(u[0])} ${f1(u[1])}M${f1(u[0] - n[0])} ${f1(u[1] - n[1])}L${f1(u[0] + n[0])} ${f1(u[1] + n[1])}`, ...line(C.ink2, 1.4) });
  d.close(); d.on(g, RISE(5, -4), 1350, 380, { e: EO });
  return d;
}

// 2. Same trial, both areas? One two-photon field over both: the field frames FLMo and S1Oro together; the scan finds cells in both
function d2() {
  const d = new Dg('Schematic: on the poster window map, one two-photon field placed across FLMo and S1Oro');
  map(d);
  const fx = 40, fy = 38, fw = 45, fh = 45, t0 = 1250, ts = 900;
  d.on(d.add('path', { d: `M${fx} ${fy}H${fx + fw}V${fy + fh}H${fx}Z`, ...line(C.ink, 1, { 'stroke-opacity': 0.8 }), pathLength: 1 }), DRAW, 720, 520);
  const br = d.open(); const b = 6, X1 = fx + fw, Y1 = fy + fh;
  d.add('path', { d: `M${fx} ${fy + b}V${fy}H${fx + b}M${X1 - b} ${fy}H${X1}V${fy + b}M${X1} ${Y1 - b}V${Y1}H${X1 - b}M${fx + b} ${Y1}H${fx}V${Y1 - b}`, ...line(C.ink, 1.9) });
  d.close(); d.on(br, FADE, 1080, 300);
  d.on(text(d, X1, fy - 4, '2P', C.ink, 'end'), FADE, 1100, 300);
  const cells = [[[46, 44], C.fl], [[56, 42], C.fl], [[50, 55], C.fl], [[62, 50], C.fl], [[44, 63], C.fl], [[70, 66], C.s1], [[80, 64], C.s1], [[66, 77], C.s1], [[79, 76], C.s1]];
  for (const [[x, y], c] of cells) d.on(d.add('circle', { cx: x, cy: y, r: 2.3, fill: c }), [{ opacity: 0, transform: 'translate(0px,0px)' }, { opacity: 1, transform: 'translate(0px,0px)' }], t0 + (y - fy) / fh * ts, 200);
  // the scan: one bright line moving down the field, with a faint wide line under it as its glow
  for (const [w, o] of [[4.5, 0.16], [1.2, 0.95]]) {
    const s = d.add('path', { d: `M${fx} ${fy}H${X1}`, ...line(C.ink, w, { 'stroke-opacity': 0, 'stroke-linecap': 'butt' }) });
    d.on(s, [{ strokeOpacity: o, transform: 'translate(0px,0px)' }, { strokeOpacity: o, transform: `translate(0px,${fh}px)` }], t0, ts, { e: 'linear', fill: 'none' });
  }
  return d;
}

// 3. Which FLMo cells reach S1Oro? Retrograde tracer into S1Oro: injected, carried back, it lights the FLMo cells that send axons there
function d3() {
  const d = new Dg('Schematic: on the poster window map, a tracer injected into S1Oro is carried back to label the FLMo cells that project there');
  map(d);
  const grey = { fill: C.ink, 'fill-opacity': 0, stroke: C.off, 'stroke-width': 1.1 };
  [[16, 26], [38, 16], [22, 40], [30, 54], [58, 40]].forEach((p, i) => dot(d, p, 2.3, grey, 420 + 50 * i));
  const lab = [[52, 22], [28, 26], [46, 46]];
  lab.forEach((p, i) => { const h = d.add('circle', { cx: p[0], cy: p[1], r: 4.6, fill: C.ink, 'fill-opacity': 0.16 }); d.on(h, FADE, 1880 + 70 * i, 380); });
  lab.forEach((p, i) => {
    const id = dot(d, p, 2.3, { fill: C.ink, stroke: C.ink, 'stroke-width': 1.1 }, 470 + 50 * i);
    d.on(id, [{ fillOpacity: 0, stroke: C.off }, { fillOpacity: 1, stroke: C.ink }], 1880 + 70 * i, 380);
  });
  const S = [75, 77];   // the injection site in S1Oro
  for (const [r, o, t] of [[9, 0.12, 1060], [4.6, 0.34, 1120], [1.8, 0.9, 1180]]) d.on(d.add('circle', { cx: S[0], cy: S[1], r, fill: C.ink, 'fill-opacity': o }), FADE, t, 380);
  const pip = d.open(); d.add('path', { d: 'M96 45.5L77.3 74.6L100.4 49.4', ...line(C.ink2, 1.1) }); d.close();
  d.on(pip, RISE(9, -12), 720, 420, { e: EO });
  const R = 'M71.4 72.2C66 64.5 60 57 52.6 50.8';   // retrograde: from the site back towards FLMo
  d.on(d.add('path', { d: R, ...line(C.ink2, 1.1, { 'stroke-dasharray': '2.2 2' }) }), FADE, 1320, 380);
  d.on(d.add('path', { d: head([52.6, 50.8], -7.4, -6.2, 4.2), ...line(C.ink2, 1.2) }), FADE, 1500, 250);
  d.on(d.add('path', { d: R, ...line(C.ink, 2, { 'stroke-opacity': 0, 'stroke-linecap': 'butt' }), pathLength: 1 }), PULSE(false), 1380, 520, { fill: 'none', e: 'ease-in-out' });
  return d;
}

// 4. Is the link direct? ChR2 in FLMo axons, patch S1Oro: FLMo axons run into S1Oro; light on them while one S1Oro cell is patched
function d4() {
  const d = new Dg('Schematic: on the poster window map, FLMo axons carrying ChR2 run into S1Oro, where light is shone on them while an S1Oro cell is patched');
  d.raw(`<defs><radialGradient id="nx4l"><stop offset="0" stop-color="${C.light}" stop-opacity=".62"/><stop offset=".55" stop-color="${C.light}" stop-opacity=".24"/><stop offset="1" stop-color="${C.light}" stop-opacity="0"/></radialGradient></defs>`);
  map(d);
  const lt = d.add('circle', { cx: 71, cy: 77, r: 15, fill: 'url(#nx4l)' });
  d.on(lt, [{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 0.2, offset: 0.32 }, { opacity: 1, offset: 0.48 }, { opacity: 0.2, offset: 0.66 }, { opacity: 1 }], 1520, 1000, { e: 'linear' });
  d.on(text(d, 84, 13, 'ChR2', C.fl), FADE, 420, 360);
  const ax = [['M34 30C46 42 56 54 66 74', [66, 74]], ['M44 24C56 36 68 50 76.5 68.5', [76.5, 68.5]], ['M28 44C40 56 52 70 60 86', [60, 86]]];
  ax.forEach(([p, e], i) => {
    d.on(d.add('path', { d: p, ...line(C.fl, 1, { 'stroke-opacity': 0.95 }), pathLength: 1 }), DRAW, 520 + 90 * i, 640);
    d.on(d.add('circle', { cx: e[0], cy: e[1], r: 1.6, fill: C.fl }), FADE, 1100 + 90 * i, 220);
  });
  const cell = d.open(); d.add('circle', { cx: 74.5, cy: 80, r: 4.3, ...line(C.s1, 0.9, { 'stroke-opacity': 0.7 }) }); d.add('circle', { cx: 74.5, cy: 80, r: 2.7, fill: C.s1 }); d.close();
  d.on(cell, RISE(0, -2.5), 900, 320, { e: EO });
  const pip = d.open(); d.add('path', { d: 'M100.5 68.4L79 79.3L100.5 73.6', ...line(C.ink2, 1.1) }); d.close();
  d.on(pip, RISE(10, -4), 1120, 420, { e: EO });
  return d;
}

// 5. Is self-made touch the one turned down? Self-made vs piezo touch: the same touch at the mouth, made by the mouse's own hand or
// by a piezo probe; the question mark stands where the comparison will be (no result drawn)
function d5() {
  const d = new Dg('Schematic: the mouse touching its own mouth with its hand, beside a piezo probe touching the same place');
  const HEAD = 'M2 27C8 22.5 16 20.5 24 21.5C32 22.5 39.5 27.5 44.5 33.6C46 35.6 45 38 42.6 38.3C40.2 38.6 38.3 39.6 36.6 41.2C33.2 44.6 26.5 46.5 18.5 46.5C11.5 46.5 6 46 2 45.2';
  const EAR = 'M9.6 23.8C7.6 16.6 12.4 11.2 17.6 12.6C21 13.5 21.8 18 19.4 21.9';
  const MOUTH = 'M36.6 41.2L30.8 40.7';
  const flash = (x, y) => [0.2, 0.75, 1.3].map((a) => `M${f1(x + 3 * Math.cos(a))} ${f1(y + 3 * Math.sin(a))}L${f1(x + 6.4 * Math.cos(a))} ${f1(y + 6.4 * Math.sin(a))}`).join('');
  for (const [ox, t] of [[0, 0], [52, 130]]) {
    d.open(ox ? { transform: `translate(${ox} 0)` } : {});
    d.on(d.add('path', { d: HEAD, ...line(C.ink2, 1.25), pathLength: 1 }), DRAW, t, 700);
    d.on(d.add('path', { d: EAR, ...line(C.ink2, 1.15), pathLength: 1 }), DRAW, t + 260, 380);
    d.on(d.add('circle', { cx: 27.6, cy: 28.4, r: 1.5, fill: C.ink2 }), FADE, t + 520, 260);
    d.on(d.add('path', { d: MOUTH, ...line(C.ink2, 1.1) }), FADE, t + 560, 300);
    d.close();
  }
  // self: the forelimb from below (shoulder, elbow, wrist, hand), the hand at the mouth
  const J = [[7, 82], [14, 69], [24.6, 57], [33.8, 46]];
  J.slice(1).forEach((q, i) => d.on(d.add('path', { d: `M${J[i][0]} ${J[i][1]}L${q[0]} ${q[1]}`, ...line(C.ink2, 1.3), pathLength: 1 }), DRAW, 720 + 130 * i, 150, { e: 'linear' }));
  J.forEach((q, i) => d.on(d.add('circle', { cx: q[0], cy: q[1], r: 1.7, fill: C.ink2 }), FADE, 700 + 130 * i, 160));
  d.on(d.add('path', { d: flash(35.2, 45.2), ...line(C.ink, 1.2) }), RISE(-1.5, -1.5), 1160, 260, { e: EO });
  d.on(text(d, 24, 97, 'self', C.ink2), FADE, 1240, 320);
  // piezo: the actuator (a stack) and its probe, from below, to the same place
  d.open({ transform: 'translate(52 0)' });
  const pz = d.open(); d.add('path', { d: 'M28 72H40V81H28ZM28 75H40M28 78H40', ...line(C.ink2, 1.1) }); d.close(); d.on(pz, FADE, 1200, 300);
  const rod = d.add('path', { d: 'M34 72V45.6', ...line(C.ink2, 1.3) }); d.on(rod, RISE(0, 7), 1260, 380, { e: EO });
  d.on(d.add('path', { d: flash(35.4, 45.2), ...line(C.ink, 1.2) }), RISE(-1.5, -1.5), 1600, 260, { e: EO });
  d.on(text(d, 24, 97, 'piezo', C.ink2), FADE, 1660, 320);
  d.close();
  d.on(text(d, 50, 70, '?', C.ink, 'middle', 17), RISE(0, 3), 1880, 380, { e: EO });
  return d;
}

const MAKE = [d1, d2, d3, d4, d5];

// the final state of picture n (1-5) as a standalone SVG file (for checking it outside the page)
export function nextSVG(n) { return MAKE[n - 1]().svg(true); }

// ---------------------------------------------------------------- the card
const CSS = `
#end ol.nx li{grid-template-columns:30px minmax(0,1fr) var(--nxw);gap:10px;--nxw:96px}
#end ol.nx li.nx-wait{opacity:0}
#end .nx-dg{width:var(--nxw);border:1px solid var(--line,#1b232e);border-radius:10px;background:${C.bg};overflow:hidden;align-self:center;line-height:0}
#end .nx-dg svg{display:block;width:100%;height:auto}
@media (min-width:600px){#end ol.nx li{grid-template-columns:34px minmax(0,1fr) var(--nxw);gap:14px;--nxw:124px}}
@media (max-width:349px){#end ol.nx li{grid-template-columns:30px minmax(0,1fr);--nxw:120px}#end ol.nx .nx-dg{grid-column:2}}
`;
let RUN = null;
function stop() {
  if (!RUN) return;
  RUN.timers.forEach(clearTimeout);
  for (const a of RUN.anims) { try { a.cancel(); } catch (_) { /* gone */ } }
  if (RUN.io) RUN.io.disconnect();
  if (RUN.off) RUN.off();
  for (const li of RUN.items) li.classList.remove('nx-wait');
  RUN = null;
}

export function playNext(endEl) {
  endEl = endEl || document.getElementById('end'); if (!endEl) return;
  stop();
  if (!document.getElementById('next-css')) { const s = document.createElement('style'); s.id = 'next-css'; s.textContent = CSS; document.head.appendChild(s); }
  const ol = endEl.querySelector('ol'); if (!ol) return;
  ol.classList.add('nx');
  for (const old of ol.querySelectorAll('.nx-dg')) old.remove();
  const items = [...ol.children].filter((e) => e.tagName === 'LI');
  const run = RUN = { anims: [], timers: [], io: null, items, next: 0 };
  const pics = new Map();
  items.forEach((li, k) => {
    const b = li.querySelector(':scope > i'), n = (b && parseInt(b.textContent, 10)) || k + 1, mk = MAKE[n - 1]; if (!mk) return;
    const dg = mk(), box = document.createElement('div'); box.className = 'nx-dg'; box.innerHTML = dg.svg(); li.appendChild(box); pics.set(li, dg);
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;   // the final state, at once

  const A = (el, kf, o) => {
    const a = el.animate(kf, o); a.id = 'nx'; run.anims.push(a);
    run.timers.push(setTimeout(() => { try { a.finish(); } catch (_) { /* gone */ } }, (o.delay || 0) + (o.duration || 0) + 150));
    return a;
  };
  // the tour fades every .rise on the card in; for the five rows this entrance replaces it (whichever of the two is called first)
  const takeOver = () => { if (RUN !== run) return; for (const li of items) if (li.getAnimations) for (const a of li.getAnimations()) if (a.id !== 'nx') a.cancel(); };
  takeOver(); queueMicrotask(takeOver);

  const land = (li) => {
    if (RUN !== run || li.nxOn === run) return; li.nxOn = run;
    const now = performance.now(), at = Math.max(now, run.next), d = at - now; run.next = at + STAG;
    li.classList.remove('nx-wait');
    const bc = getComputedStyle(li).borderTopColor;
    A(li, [{ opacity: 0, transform: 'translateX(26px)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: d, easing: EO, fill: 'backwards' });
    A(li, [{ borderColor: 'rgba(238,241,245,.62)' }, { borderColor: bc }], { duration: 1100, delay: d + 260, easing: 'ease-out', fill: 'backwards' });
    const b = li.querySelector(':scope > i'), tx = li.querySelector(':scope > div:not(.nx-dg)'), box = li.querySelector(':scope > .nx-dg');
    if (b) A(b, [{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: d + 140, easing: EO, fill: 'backwards' });
    if (tx) A(tx, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: d + 200, easing: EO, fill: 'backwards' });
    if (box) { A(box, FADE, { duration: 300, delay: d + 230, easing: 'ease-out', fill: 'backwards' }); const svg = box.querySelector('svg'); if (svg && pics.get(li)) pics.get(li).play(svg, d + 300, A); }
  };

  for (const li of items) li.classList.add('nx-wait');
  run.next = performance.now() + T0;
  if ('IntersectionObserver' in window) {   // a step lands when it is on screen (on a phone, the last ones when scrolled to)
    run.io = new IntersectionObserver((es) => {
      es.filter((e) => e.isIntersecting).map((e) => e.target).sort((a, b) => items.indexOf(a) - items.indexOf(b)).forEach((li) => { run.io.unobserve(li); land(li); });
    }, { root: endEl, threshold: 0.35 });
    items.forEach((li) => run.io.observe(li));
  }
  // a second route to the same thing, in case the observer is late: any waiting step a scroll brings on screen lands
  const onScroll = () => {
    if (RUN !== run) return; const r = endEl.getBoundingClientRect();
    for (const li of items) { if (li.nxOn === run) continue; const b = li.getBoundingClientRect(), m = b.height * 0.35; if (b.top < r.bottom - m && b.bottom > r.top + m) land(li); }
  };
  endEl.addEventListener('scroll', onScroll, { passive: true }); run.off = () => endEl.removeEventListener('scroll', onScroll);
  run.timers.push(setTimeout(onScroll, 60), setTimeout(() => items.forEach(land), 12000));   // and never leave a step hidden
}
