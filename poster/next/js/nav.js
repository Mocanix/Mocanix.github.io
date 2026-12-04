// Poster map (CAREER·8, 2026-12-03): the poster's own layout, drawn from its panel boxes (redo/poster_redo_v6_boxes.json,
// inches on the 48 x 36 in poster), no poster pixels. Tap a panel to jump to the part of this page that expands it.
const R = [
  // id, x, y, w, h (in), letter, title, target section, progress within it
  ['qr', 5.2, 0.4, 2.2, 2.2, '', 'See it happen', 'dive', 0],
  ['a1', 0.7, 4.7, 8.9, 7.3, 'A', 'Self-made touch is gated', 'ch-question', 0.5],
  ['a2', 10.2, 4.7, 8.8, 7.1, 'A', 'Genetic capture of IT and PT', 'methods', 0],
  ['b', 0.7, 13.1, 18.4, 4.7, 'B', 'The task: hands bring food to the mouth', 'trial', 0.02],
  ['c', 0.7, 18.9, 18.4, 5.2, 'C', 'Both areas light up; where they are', 'dive', 0.38],
  ['d', 0.7, 25.2, 18.4, 4.8, 'D', 'Recording IT and PT in each area', 'dive', 0.06],
  ['e', 0.7, 30.3, 18.4, 5.1, 'E', 'The proposed circuit', 'ch-circuit', 0.55],
  ['f', 19.7, 4.7, 13.5, 5.8, 'F', 'S1Oro IT across trials', 'ch-s1oro', 0.24],
  ['g', 19.7, 11.6, 13.5, 8.7, 'G', 'One neuron, then all of them', 'ch-s1oro', 0.45],
  ['i', 19.7, 21.4, 13.5, 14.0, 'I', 'S1Oro: PT fall, IT stay near baseline', 'ch-s1oro', 0.72],
  ['j', 33.8, 4.7, 13.5, 13.2, 'J', 'FLMo: IT rise and stay up, PT dip', 'ch-flmo', 0.55],
  ['h', 33.8, 19.8, 13.5, 7.4, 'H', 'Take-home', 'ch-circuit', 0.85],
  ['hm', 33.8, 27.4, 9.0, 8.0, 'H', 'Every mouse', 'ch-mice', 0.7],
  ['nx', 43.0, 27.4, 4.3, 8.0, '', 'Next', 'next', 0],
];
const COLS = [[0.7, 19.1, '1', 'Does motor cortex quiet self-made touch?'], [19.7, 33.2, '2', 'S1Oro: one session, then IT vs PT'], [33.8, 47.3, '3', 'FLMo: IT vs PT']];

function goTo(id, p) {
  const el = document.getElementById(id); if (!el) return;
  const r = el.getBoundingClientRect(), span = Math.max(0, r.height - innerHeight);
  scrollTo({ top: scrollY + r.top + p * span + (span ? 0 : -60), behavior: 'smooth' });
}

export function build() {
  const dlg = document.createElement('div'); dlg.id = 'map'; dlg.className = 'map'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', 'Poster map'); dlg.hidden = true;
  const rects = R.map(([id, x, y, w, h, L, t]) => `<g class="rg" data-id="${id}" tabindex="0" role="button" aria-label="${(L ? 'Panel ' + L + ': ' : '') + t}">
      <rect x="${x + 0.12}" y="${y + 0.12}" width="${w - 0.24}" height="${h - 0.24}" rx="0.35"/>
      ${L ? `<text class="L" x="${x + 0.55}" y="${y + 1.35}">${L}</text>` : ''}
      <foreignObject x="${x + 0.4}" y="${y + (L ? 1.7 : 0.45)}" width="${w - 0.8}" height="${h - (L ? 1.9 : 0.6)}"><div xmlns="http://www.w3.org/1999/xhtml" class="ft">${t}</div></foreignObject></g>`).join('');
  const cols = COLS.map(([x0, x1, n, t]) => `<g class="col"><rect x="${x0}" y="3.05" width="${x1 - x0}" height="0.8" rx="0.4"/><text x="${x0 + 0.5}" y="3.66">${n}  ${t}</text></g>`).join('')
    + `<g class="col"><rect x="33.8" y="18.95" width="13.5" height="0.8" rx="0.4"/><text x="34.3" y="19.56">4  Take-home</text></g>`;
  dlg.innerHTML = `<div class="mapin"><div class="maphead"><div><p class="tag">Poster map</p><h2>Tap a panel to see it here</h2></div><button type="button" class="x" aria-label="Close">&times;</button></div>
    <svg viewBox="0 0 48 36" class="msvg"><rect x="0" y="0" width="48" height="36" rx="0.6" class="paper"/>
    <text x="9" y="1.45" class="ttl">Cortical corollary discharge circuits for coordinated dexterous movement</text>${cols}${rects}</svg>
    <p class="mapnote">Each box is a panel of the printed poster, in its place. The page opens it up: the moving trial, the data behind each figure, every neuron and every mouse.</p></div>`;
  document.body.appendChild(dlg);
  const btn = document.getElementById('mapbtn');
  const open = () => {
    // highlight the panels of the section on screen
    const mid = innerHeight / 2; let cur = null;
    for (const s of document.querySelectorAll('main > section, #chapters > section')) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid) cur = s.id; }
    for (const g of dlg.querySelectorAll('.rg')) g.classList.toggle('cur', R.find((x) => x[0] === g.dataset.id)[7] === cur);
    dlg.hidden = false; document.documentElement.classList.add('maplock'); dlg.querySelector('.x').focus();
  };
  const close = () => { dlg.hidden = true; document.documentElement.classList.remove('maplock'); btn.focus(); };
  btn.addEventListener('click', open);
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('.x')) return close();
    const g = e.target.closest('.rg'); if (!g) return; const r = R.find((x) => x[0] === g.dataset.id); close(); setTimeout(() => goTo(r[7], r[8]), 30);
  });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.rg')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
}
