/* SiteProve prototype: cross-filter kit (BC_XF).
   Power BI style: click a donut slice, a bar or a legend item and every chart, list, table, map pin and figure
   on the same board filters to match. Charts recount from the rows on the page, so they never disagree.
   Markup contract
     board   [data-xf="name"]                       one independent set of filters
     row     [data-xf-row="src"] data-f-<dim>="val"   optional data-w (weight), data-xf-id (for map pins)
     chart   BC_XF.donut({...}) / BC_XF.bars({...})  aggregate rows of one src by one dim
     figure  [data-xf-kpi="count|avg:attr"] data-src  recounted, numbers tween
     chips   [data-xf-active]                         shows the active filters with remove buttons
     empty   [data-xf-empty="src"]                    shown when no row of src is visible
   Motion: slices tween and the chosen one pops out; rows slide into place (FLIP, transform only);
   numbers count. Reduced motion: instant. Keyboard: Tab to a slice or bar, Enter toggles, Escape clears. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const ease = t => 1 - Math.pow(1 - t, 3);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const key = d => 'f' + d.charAt(0).toUpperCase() + d.slice(1);
  const MEMORY = window.BC_XF_MEMORY = window.BC_XF_MEMORY || {};
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function arc(r0, r1, a0, a1) {
    if (a1 - a0 < 0.0005) return '';
    if (a1 - a0 >= TAU - 0.0005) a1 = a0 + TAU - 0.0005;
    const big = a1 - a0 > Math.PI ? 1 : 0;
    const p = (r, a) => (100 + r * Math.cos(a - Math.PI / 2)).toFixed(2) + ' ' + (100 + r * Math.sin(a - Math.PI / 2)).toFixed(2);
    return `M${p(r1, a0)} A${r1} ${r1} 0 ${big} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 ${big} 0 ${p(r0, a0)}Z`;
  }

  // cfg: { src, dim, title, unit, cats: [{ v, label, color }], theme: 'dark'|'light' }
  function donut(cfg) {
    const cats = JSON.stringify(cfg.cats.map(c => ({ v: c.v, label: c.label, color: c.color })));
    return `<figure class="xf-donut ${cfg.theme === 'dark' ? 'dark' : ''}" data-xf-chart="donut" data-src="${esc(cfg.src)}" data-dim="${esc(cfg.dim)}" data-cats='${esc(cats)}' data-title="${esc(cfg.title)}" data-unit="${esc(cfg.unit || '')}">
      <svg viewBox="0 0 200 200" role="group" aria-label="${esc(cfg.title)}. Select a part to filter the page.">
        <circle class="xf-tick" cx="100" cy="100" r="99"></circle>
        <circle class="xf-track" cx="100" cy="100" r="77"></circle>
        <g class="xf-slices">${cfg.cats.map(c => `<path class="xf-slice" data-val="${esc(c.v)}" style="--c:${c.color}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(c.label)}"></path>`).join('')}</g>
        <text class="xf-c-n" x="100" y="98" text-anchor="middle">0</text>
        <text class="xf-c-l" x="100" y="122" text-anchor="middle">${esc(cfg.title)}</text>
      </svg>
      <figcaption class="xf-legend">${cfg.cats.map(c => `<button type="button" class="xf-leg" data-val="${esc(c.v)}" aria-pressed="false"><i style="background:${c.color}"></i><span>${esc(c.label)}</span><em class="xf-sh">0%</em><b class="num">0</b></button>`).join('')}</figcaption>
      <div class="xf-strip" aria-hidden="true">${cfg.cats.map(c => `<i data-val="${esc(c.v)}" style="background:${c.color}"></i>`).join('')}</div>
    </figure>`;
  }
  // cfg: { src, dim, title, cats: [{ v, label }], color }
  function bars(cfg) {
    const cats = JSON.stringify(cfg.cats.map(c => ({ v: c.v, label: c.label })));
    return `<div class="xf-bars" data-xf-chart="bars" data-src="${esc(cfg.src)}" data-dim="${esc(cfg.dim)}" data-cats='${esc(cats)}' role="group" aria-label="${esc(cfg.title)}">
      ${cfg.cats.map(c => `<button type="button" class="xf-bar" data-val="${esc(c.v)}" aria-pressed="false"><span class="xf-bar-l">${esc(c.label)}</span><span class="xf-bar-t"><i style="${cfg.color ? 'background:' + cfg.color : ''}"></i></span><b class="xf-bar-n num">0</b></button>`).join('')}
    </div>`;
  }

  // Figures stay readable at any size: 346472 -> 346.5k, 1250000 -> 1.25M, 4210 -> 4,210
  function fmt(n) {
    const a = Math.abs(n);
    if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'M';
    if (a >= 1e4) return (n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'k';
    return Math.round(n).toLocaleString('en-GB');
  }
  function fitCentre(el) { // donut centre shrinks for long figures so it never spills out of the ring
    const len = (el.textContent || '').length;
    el.style.fontSize = (len <= 3 ? 40 : len === 4 ? 34 : len === 5 ? 29 : 25) + 'px';
  }
  function tweenNum(el, to, suffix, delay) {
    const from = parseFloat(el.dataset.now) || 0; el.dataset.now = to;
    const isC = el.classList && el.classList.contains('xf-c-n');
    const put = v => { el.textContent = fmt(v) + (suffix || ''); if (isC) fitCentre(el); };
    if (reduce() || from === to) { put(to); return; }
    const t0 = performance.now() + (delay || 0);
    (function f(t) { const p = Math.max(0, Math.min(1, (t - t0) / 700)); put(from + (to - from) * ease(p)); if (p < 1) requestAnimationFrame(f); })(performance.now());
  }

  function mountBoard(board) {
    const name = board.dataset.xf;
    const F = MEMORY[name] = MEMORY[name] || {};
    const rows = () => [...board.querySelectorAll('[data-xf-row]')];
    const charts = [...board.querySelectorAll('[data-xf-chart]')];
    const angles = new WeakMap();
    let first = true;

    const val = (row, dim) => row.dataset[key(dim)];
    function matches(row, except) {
      for (const d in F) { if (d === except) continue; const v = val(row, d); if (v != null && v !== F[d]) return false; }
      return true;
    }
    const weight = r => +(r.dataset.w || 1);

    function drawDonut(fig) {
      const src = fig.dataset.src, dim = fig.dataset.dim, cats = JSON.parse(fig.dataset.cats);
      const counts = cats.map(c => rows().filter(r => r.dataset.xfRow === src && val(r, dim) === c.v && matches(r, dim)).reduce((a, r) => a + weight(r), 0));
      const total = counts.reduce((a, b) => a + b, 0) || 1;
      let a = 0; const target = counts.map(n => { const s = a; a += TAU * n / total; return [s, a]; });
      const paths = [...fig.querySelectorAll('.xf-slice')];
      const prev = angles.get(fig) || target.map(() => [0, 0]);
      angles.set(fig, target);
      const sel = F[dim];
      const draw = k => paths.forEach((p, i) => {
        const a0 = prev[i][0] + (target[i][0] - prev[i][0]) * k, a1 = prev[i][1] + (target[i][1] - prev[i][1]) * k;
        p.setAttribute('d', arc(sel === cats[i].v ? 58 : 62, sel === cats[i].v ? 98 : 92, a0 + 0.012, a1 - 0.012));
      });
      if (reduce()) draw(1); else { const dur = first ? 1100 : 650, t0 = performance.now() + (first ? 150 : 0); draw(0); (function f(t) { const p = Math.max(0, Math.min(1, (t - t0) / dur)); draw(ease(p)); if (p < 1) requestAnimationFrame(f); })(performance.now()); }
      paths.forEach((p, i) => {
        const mid = (target[i][0] + target[i][1]) / 2, on = sel === cats[i].v;
        p.style.setProperty('--dx', (Math.sin(mid) * (on ? 7 : 0)).toFixed(2) + 'px');
        p.style.setProperty('--dy', (-Math.cos(mid) * (on ? 7 : 0)).toFixed(2) + 'px');
        p.classList.toggle('on', on); p.classList.toggle('dim', !!sel && !on);
        p.setAttribute('aria-pressed', String(on)); p.setAttribute('aria-label', cats[i].label + ': ' + counts[i]);
      });
      const sum = counts.reduce((x, y) => x + y, 0);
      fig.querySelectorAll('.xf-leg').forEach((b, i) => { b.setAttribute('aria-pressed', String(sel === cats[i].v)); b.classList.toggle('dim', !!sel && sel !== cats[i].v); tweenNum(b.querySelector('b'), counts[i]); const sh = b.querySelector('.xf-sh'); if (sh) sh.textContent = sum ? Math.round(100 * counts[i] / sum) + '%' : '0%'; });
      fig.querySelectorAll('.xf-strip i').forEach((s, i) => { s.style.flexGrow = counts[i]; s.classList.toggle('dim', !!sel && sel !== cats[i].v); });
      const si = cats.findIndex(c => c.v === sel);
      tweenNum(fig.querySelector('.xf-c-n'), si >= 0 ? counts[si] : counts.reduce((x, y) => x + y, 0));
      fig.querySelector('.xf-c-l').textContent = si >= 0 ? cats[si].label : fig.dataset.title;
    }
    function drawBars(box) {
      const src = box.dataset.src, dim = box.dataset.dim, cats = JSON.parse(box.dataset.cats);
      const counts = cats.map(c => rows().filter(r => r.dataset.xfRow === src && val(r, dim) === c.v && matches(r, dim)).reduce((a, r) => a + weight(r), 0));
      const max = Math.max(1, ...counts), sel = F[dim];
      const wasFirst = first;
      box.querySelectorAll('.xf-bar').forEach((b, i) => {
        const bar = b.querySelector('i'), to = 'scaleX(' + (counts[i] / max).toFixed(3) + ')';
        if (wasFirst && !reduce()) { bar.style.transitionDelay = (120 + i * 45) + 'ms'; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transform = to; setTimeout(() => { bar.style.transitionDelay = ''; }, 1400); })); }
        else bar.style.transform = to;
        tweenNum(b.querySelector('.xf-bar-n'), counts[i]);
        b.setAttribute('aria-pressed', String(sel === cats[i].v)); b.classList.toggle('dim', !!sel && sel !== cats[i].v);
        b.classList.toggle('zero', counts[i] === 0);
      });
    }
    function apply() {
      const all = rows();
      const before = new Map();
      const motion = !reduce() && !first;
      if (motion) all.forEach(r => { if (!r.hidden) before.set(r, r.getBoundingClientRect()); });
      all.forEach(r => { r.hidden = !matches(r); });
      // map pins and anything else that follows a row
      const hiddenIds = new Set(all.filter(r => r.hidden && r.dataset.xfId).map(r => r.dataset.xfId));
      const anyFilter = Object.keys(F).length > 0;
      board.querySelectorAll('.pin[data-id]').forEach(p => p.classList.toggle('xf-off', anyFilter && hiddenIds.has(p.dataset.id)));
      if (motion) all.forEach(r => {
        if (r.hidden) return;
        const b = before.get(r), a = r.getBoundingClientRect();
        if (!b) { r.animate([{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' }); return; }
        const dy = b.top - a.top, dx = b.left - a.left;
        if (Math.abs(dy) > 0.5 || Math.abs(dx) > 0.5) r.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' });
      });
      charts.forEach(c => c.dataset.xfChart === 'donut' ? drawDonut(c) : drawBars(c));
      board.querySelectorAll('[data-xf-kpi]').forEach(k => {
        const src = k.dataset.src, vis = all.filter(r => r.dataset.xfRow === src && !r.hidden), mode = k.dataset.xfKpi;
        let n = 0;
        if (mode === 'count') n = vis.length; // figures count rows; money weights only shape the charts
        else if (mode.startsWith('avg:')) { const at = mode.slice(4); n = vis.length ? vis.reduce((a, r) => a + +r.dataset[at], 0) / vis.length : 0; }
        else if (mode.startsWith('lt:')) { const [at, lim] = mode.slice(3).split(','); n = vis.filter(r => +r.dataset[at] < +lim).length; }
        tweenNum(k, n, k.dataset.suffix || '');
        // a thin meter under the figure: how much of the board this figure is
        const tile = k.closest('.dk, .ctile');
        if (tile) {
          const allN = all.filter(r => r.dataset.xfRow === src).length || 1;
          const share = mode.startsWith('avg:') ? n / (k.dataset.suffix === '%' ? 100 : Math.max(n, 1)) : mode.startsWith('lt:') ? n / all.filter(r => r.dataset.xfRow === src).length : n / allN;
          let m = tile.querySelector('.dk-m'); if (!m) { m = document.createElement('i'); m.className = 'dk-m'; m.innerHTML = '<s></s>'; tile.appendChild(m); }
          requestAnimationFrame(() => { m.firstChild.style.transform = 'scaleX(' + Math.max(0, Math.min(1, share)).toFixed(3) + ')'; });
          let of = tile.querySelector('.dk-of');
          if (mode === 'count' && Object.keys(F).length) { if (!of) { of = document.createElement('em'); of.className = 'dk-of'; k.after(of); } of.textContent = 'of ' + fmt(allN); }
          else if (of) of.remove();
        }
      });
      board.querySelectorAll('[data-xf-empty]').forEach(e => { e.hidden = all.some(r => r.dataset.xfRow === e.dataset.xfEmpty && !r.hidden); });
      board.querySelectorAll('[data-xf-active]').forEach(box => {
        const labels = {}; charts.forEach(c => JSON.parse(c.dataset.cats).forEach(x => { labels[c.dataset.dim + ':' + x.v] = x.label; }));
        box.innerHTML = Object.keys(F).map(d => `<button type="button" class="xf-chip" data-xf-clear="${esc(d)}">${esc(labels[d + ':' + F[d]] || F[d])}<span aria-hidden="true">×</span><span class="sr-only">Remove filter</span></button>`).join('') +
          (anyFilter ? '<button type="button" class="xf-clear" data-xf-clear="*">Clear all</button>' : `<span class="xf-hint">${esc(box.dataset.hint || 'Select any chart to filter')}</span>`);
      });
      board.classList.toggle('xf-filtered', anyFilter);
      first = false;
    }
    function toggle(dim, v) { if (F[dim] === v) delete F[dim]; else F[dim] = v; apply(); }

    const onClick = e => {
      const c = e.target.closest('[data-xf-clear]');
      if (c) { if (c.dataset.xfClear === '*') Object.keys(F).forEach(k => delete F[k]); else delete F[c.dataset.xfClear]; apply(); return; }
      const s = e.target.closest('.xf-slice, .xf-leg, .xf-bar'); if (!s) return;
      const chart = s.closest('[data-xf-chart]'); toggle(chart.dataset.dim, s.dataset.val);
    };
    const onKey = e => {
      if (e.key === 'Escape' && Object.keys(F).length) { Object.keys(F).forEach(k => delete F[k]); apply(); return; }
      const s = e.target.closest('.xf-slice'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(s.closest('[data-xf-chart]').dataset.dim, s.dataset.val); }
    };
    // hover preview on slices: the centre shows that part before you click
    const onOver = e => {
      const s = e.target.closest('.xf-slice, .xf-leg'); if (!s) return;
      const fig = s.closest('.xf-donut'); if (!fig) return;
      const cats = JSON.parse(fig.dataset.cats), i = cats.findIndex(c => c.v === s.dataset.val);
      const leg = fig.querySelectorAll('.xf-leg b')[i];
      const cn = fig.querySelector('.xf-c-n'); cn.textContent = leg ? fmt(+(leg.dataset.now || 0)) : ''; fitCentre(cn);
      fig.querySelector('.xf-c-l').textContent = cats[i].label;
      fig.querySelectorAll('.xf-slice')[i].classList.add('hov');
    };
    const onOut = e => {
      const s = e.target.closest('.xf-slice, .xf-leg'); if (!s) return;
      const fig = s.closest('.xf-donut'); if (!fig) return;
      fig.querySelectorAll('.xf-slice').forEach(p => p.classList.remove('hov'));
      const dim = fig.dataset.dim, cats = JSON.parse(fig.dataset.cats), si = cats.findIndex(c => c.v === F[dim]);
      const legs = [...fig.querySelectorAll('.xf-leg b')];
      const cn = fig.querySelector('.xf-c-n'); cn.textContent = fmt(si >= 0 ? +legs[si].dataset.now : legs.reduce((a, b) => a + (+b.dataset.now || 0), 0)); fitCentre(cn);
      fig.querySelector('.xf-c-l').textContent = si >= 0 ? cats[si].label : fig.dataset.title;
    };
    board.addEventListener('click', onClick); board.addEventListener('keydown', onKey);
    board.addEventListener('pointerover', onOver); board.addEventListener('pointerout', onOut);
    board.addEventListener('focusin', onOver); board.addEventListener('focusout', onOut);
    apply();
    return () => { board.removeEventListener('click', onClick); board.removeEventListener('keydown', onKey); board.removeEventListener('pointerover', onOver); board.removeEventListener('pointerout', onOut); board.removeEventListener('focusin', onOver); board.removeEventListener('focusout', onOut); };
  }

  function mount(root) {
    root.querySelectorAll('.dk b, .ctile b').forEach(b => { const L = (b.textContent || '').trim().length; b.classList.toggle('xf-long', L > 7); b.classList.toggle('xf-xlong', L > 10); });
    const offs = [...root.querySelectorAll('[data-xf]')].map(mountBoard);
    return () => offs.forEach(f => f());
  }
  window.BC_XF = { donut, bars, mount, fmt };
})();
