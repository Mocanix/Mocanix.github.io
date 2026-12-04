// Poster map (CAREER·8, 2026-12-03; Mo 21:04: "assume I will label the poster according to the label you have in your 'jump to
// this part' button that opens up a render"). The real poster (media/poster.webp) with the eight stops A-H drawn on it at their
// panels (media/poster.json); the same red letters go on the printed poster. Tap a stop to go there.
export function build() {
  const D = window.__decks, PJ = D.stops;
  const dlg = document.createElement('div'); dlg.id = 'map'; dlg.className = 'map'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', 'Poster map'); dlg.hidden = true;
  const pct = (v, t) => (100 * v / t).toFixed(3) + '%';
  const marks = PJ.stops.map((s) => `<button type="button" class="mk" data-deck="${s.deck}" aria-label="Stop ${s.stop}: ${s.title}"
      style="left:${pct(s.rect[0], PJ.w)};top:${pct(s.rect[1], PJ.h)};width:${pct(s.rect[2], PJ.w)};height:${pct(s.rect[3], PJ.h)}"><i>${s.stop}</i></button>`).join('');
  const list = PJ.stops.map((s) => `<button type="button" class="ml2" data-deck="${s.deck}"><i>${s.stop}</i><span>${s.title}</span></button>`).join('');
  dlg.innerHTML = `<div class="mapin"><div class="maphead"><div><p class="tag">Poster map</p><h2>Find the red letters on the poster</h2></div><button type="button" class="x" aria-label="Close">&times;</button></div>
    <div class="mapimg"><img src="media/${PJ.img}" alt="The poster, with the eight stops marked" decoding="async">${marks}</div>
    <div class="mlist">${list}</div></div>`;
  document.body.appendChild(dlg);
  const btn = document.getElementById('mapbtn');
  const open = () => {
    const cur = D.current();
    for (const b of dlg.querySelectorAll('[data-deck]')) b.classList.toggle('cur', b.dataset.deck === cur);
    dlg.hidden = false; document.documentElement.classList.add('maplock'); dlg.querySelector('.x').focus();
  };
  const close = () => { dlg.hidden = true; document.documentElement.classList.remove('maplock'); btn.focus(); };
  btn.addEventListener('click', open);
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('.x')) return close();
    const b = e.target.closest('[data-deck]'); if (!b) return; close(); setTimeout(() => D.go(b.dataset.deck, 0), 40);
  });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}
