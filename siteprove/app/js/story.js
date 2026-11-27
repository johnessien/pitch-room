/* SiteProve prototype: the home page scroll story.
   One plot in Accra rises stage by stage as you scroll. Each stage shows the checks SiteProve records there,
   the score climbs, and the story ends at the gate where the site board hangs.
   Images are AI-generated illustrations, labelled as such on the page. */
(function () {
  'use strict';
  const STAGES = [
    { img: 'stage-1-site', short: 'Site', no: '01', title: 'It starts with a permit and a soil test.', body: 'Before a block is laid, the permit, the approved drawings and the soil report go on the record, and an engineer checks the setting out on site.', score: 12,
      checks: [['Building permit on file', 'Assembly register'], ['Soil report: bearing 150 kN/m²', 'Lab report uploaded'], ['Setting out checked against site plan', 'Ing. E. Mensah, GHIE-M-2231']] },
    { img: 'stage-2-foundation', short: 'Foundation', no: '02', title: 'Rods are weighed before they are buried.', body: 'One metre of rod from each bundle goes on a hook scale. Undersized rods weigh less, so they are caught before the concrete covers them.', score: 31,
      checks: [['Y12 rod: 0.881 kg per m, weighs as 11.95 mm', 'Weigh check passed'], ['Foundation rebar, cover and laps', 'Signed before the pour'], ['Concrete cubes: 27.4 MPa, target 25', 'Standards lab result']] },
    { img: 'stage-3-ground', short: 'Ground floor', no: '03', title: 'Every column is signed before concrete.', body: 'The engineer inspects each hold point in person or by live video. Blocks go to the lab with a QR label, and the result date is tracked.', score: 49,
      checks: [['Column rebar inspected', 'Ing. E. Mensah, on site'], ['Block strength sample sent to lab', 'Express service, 5 working days'], ['14 workers logged today', 'Artisans recorded by Ghana Card']] },
    { img: 'stage-4-slab', short: 'First floor', no: '04', title: 'Props are checked. Slab failures start here.', body: 'Slab collapses during casting have been traced to too few props. SiteProve will not count the floor until spacing and bracing are signed.', score: 67,
      checks: [['Props at 900 mm centres, bracing added', 'Signed before the pour'], ['Slab and beam rebar', 'Live photo with one-time code'], ['Formwork kept 28 days', 'Removal date approved']] },
    { img: 'stage-5-roof', short: 'Roof and wiring', no: '05', title: 'Cable and roofing are proven, not promised.', body: 'Photos of the actual coils and sheets must match the supplier invoice. A licensed electrician films the wiring before it disappears behind plaster.', score: 86,
      checks: [['Cable: 10 coils photographed, invoice matched', 'AI count plus engineer review'], ['Licensed wiring professional', 'EWP-D-10582'], ['Roof anchorage against wind', 'Signed on site']] },
    { img: 'stage-6-complete', short: 'Handover', no: '06', title: 'Certified 100%. Scan the board at the gate.', body: 'Neighbours, buyers, banks and insurers scan the reflective board and see every check above, who signed it and when.', score: 100, final: true,
      checks: [['Final structural inspection', 'Signed'], ['Built to approved plan, version 2', 'As-built record matched'], ['Certificate SPC-2026-00031', 'Verifiable by number']] }
  ];

  function html() {
    return `
    <section class="story" id="story" style="--n:${STAGES.length}" aria-label="How a building earns its SiteProve score">
      <div class="story-pin">
        <div class="story-media" aria-hidden="true">
          ${STAGES.map((s, i) => `<img class="story-img" data-i="${i}" src="img/${s.img}.jpg" alt="" ${i > 1 ? 'loading="lazy"' : ''} decoding="async">`).join('')}
          <div class="story-shade"></div>
          <button class="story-plaque" data-act="plaque" aria-label="Open the site board for this house" tabindex="-1"><span></span></button>
        </div>
        <div class="story-copy">
          ${STAGES.map((s, i) => `<article class="story-step" data-i="${i}" aria-hidden="${i ? 'true' : 'false'}">
            <p class="story-no"><span class="code">${s.no}</span> ${s.short}</p>
            <h2>${s.title}</h2>
            <p class="story-body">${s.body}</p>
            ${i === 0 ? '<p class="story-hint">Scroll to build it</p>' : ''}
            ${s.final ? '<div class="row" style="margin-top:18px"><a class="btn primary" href="#explore">Find projects near me</a><a class="btn glassbtn" href="#p-SP-ACC-0137">Open a certified record</a></div>' : ''}
          </article>`).join('')}
        </div>
        <aside class="story-card" aria-live="polite">
          <div class="row spread"><span class="small">SiteProve record</span><span class="story-score"><b class="num" id="story-pct">0</b>%</span></div>
          <div class="story-bar"><i id="story-fill"></i></div>
          <ul class="story-checks" id="story-checks"></ul>
        </aside>
        <nav class="story-track" aria-label="Stages">
          ${STAGES.map((s, i) => `<button data-act="storyjump" data-i="${i}" class="${i ? '' : 'on'}"><i></i><span>${s.short}</span></button>`).join('')}
        </nav>
        <p class="story-credit">Illustrations of one sample site. Real projects show the team's own live photos.</p>
      </div>
    </section>`;
  }

  let raf = 0, last = -1, shownStep = -1;
  function checksHtml(i, local) {
    const s = STAGES[i];
    const n = Math.min(s.checks.length, Math.floor(local * (s.checks.length + 1) + 1));
    return s.checks.map((c, k) => `<li class="${k < n ? 'on' : ''}"><i aria-hidden="true"></i><span><b>${c[0]}</b><em>${c[1]}</em></span></li>`).join('');
  }

  function mount(root) {
    const sec = root.querySelector('#story');
    if (!sec) return () => {};
    const imgs = sec.querySelectorAll('.story-img');
    const steps = sec.querySelectorAll('.story-step');
    const dots = sec.querySelectorAll('.story-track button');
    const pct = sec.querySelector('#story-pct'), fill = sec.querySelector('#story-fill'), list = sec.querySelector('#story-checks');
    const plaque = sec.querySelector('.story-plaque');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const N = STAGES.length;

    function frame() {
      raf = 0;
      const r = sec.getBoundingClientRect();
      const total = sec.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
      const pos = p * (N - 1) * 1.08; // a little dwell at the end
      const f = Math.min(N - 1, pos);
      if (f === last) return;
      last = f;
      const i = Math.min(N - 1, Math.floor(f + 0.5));
      imgs.forEach((im, k) => {
        const d = f - k;
        const op = Math.max(0, Math.min(1, 1 - Math.abs(d) * 1.6));
        im.style.opacity = k === 0 ? (f < 0.4 ? 1 : op) : op;
        if (!reduce) {
          const z = 1.06 - 0.06 * Math.max(0, Math.min(1, (d + 0.6) / 1.2));
          im.style.transform = 'scale(' + z.toFixed(4) + ')';
        }
      });
      // final push towards the gate plaque
      const end = Math.max(0, pos - (N - 1));
      if (!reduce && end > 0) imgs[N - 1].style.transform = 'scale(' + (1 + end * 1.6).toFixed(3) + ')';
      plaque.classList.toggle('show', f > N - 1.35);
      plaque.tabIndex = f > N - 1.35 ? 0 : -1;
      steps.forEach((s, k) => { const on = k === i; s.classList.toggle('on', on); s.setAttribute('aria-hidden', on ? 'false' : 'true'); });
      dots.forEach((d, k) => { d.classList.toggle('on', k <= i); d.classList.toggle('cur', k === i); });
      const prev = i ? STAGES[i - 1].score : 0;
      const local = Math.max(0, Math.min(1, (f - i + 0.5) * 2));
      const sc = Math.round(prev + (STAGES[i].score - prev) * local);
      pct.textContent = sc;
      fill.style.width = sc + '%';
      fill.style.background = sc >= 100 ? 'var(--good)' : sc >= 80 ? 'var(--steel)' : sc >= 50 ? 'var(--reflect-deep)' : 'var(--laterite)';
      const key = i + ':' + Math.floor(local * 4);
      if (key !== shownStep) { shownStep = key; list.innerHTML = checksHtml(i, local); }
    }
    // Keep the final zoom centred on the board plaque on the gate pillar (image pixel 1238, 610 of 1380 x 776).
    function placePlaque() {
      const W = sec.querySelector('.story-pin').clientWidth, H = sec.querySelector('.story-pin').clientHeight;
      const k = Math.max(W / 1380, H / 776);
      const x = (W - 1380 * k) / 2 + 1238 * k, y = (H - 776 * k) / 2 + 612 * k;
      imgs[N - 1].style.transformOrigin = x + 'px ' + y + 'px';
      plaque.style.left = x + 'px'; plaque.style.top = y + 'px';
    }
    function onScroll() { if (!raf) raf = requestAnimationFrame(frame); }
    function onResize() { placePlaque(); last = -1; onScroll(); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    placePlaque(); last = -1; shownStep = -1; frame();
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize); if (raf) cancelAnimationFrame(raf); raf = 0; };
  }

  window.BC_UI.ACT.storyjump = el => {
    const sec = document.getElementById('story');
    const total = sec.offsetHeight - window.innerHeight;
    const N = STAGES.length;
    const y = sec.getBoundingClientRect().top + window.scrollY + total * (+el.dataset.i / ((N - 1) * 1.08));
    window.scrollTo({ top: y + 2, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  window.BC_STORY = { html, mount, STAGES };
})();
