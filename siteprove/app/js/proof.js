/* SiteProve prototype: "From one photo to signed proof".
   levelup rule "Show the real product": one real task in action, a stage photo becoming a checked record.
   Playbook motions: proof rows tick in, signature stamp, score settle (+3% from 1 check).
   Sample record for the sample house SP-ACC-0151; the same checks run for real on the Photo check screen. */
(function () {
  'use strict';
  const ICON = {
    ok: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M6 10.4l2.6 2.6L14 7.6"/></svg>',
    wait: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M10 5.5V10l3 2"/></svg>'
  };
  const ROWS = [
    ['Taken', '14 Nov 2026, 10:42, on the site team’s registered phone'],
    ['Where', 'Inside the plot boundary, 12 m from the gate'],
    ['Edited', 'No editing software found in the file'],
    ['Reused', 'Not seen on any other record'],
    ['Shows', 'Slab rebar, as claimed by the contractor']
  ];
  const FROM = 71, TO = 74, R = 30, C = 2 * Math.PI * R;

  function html() {
    return `
    <section class="proof" id="proof" aria-labelledby="proof-title">
      <div class="proof-inner">
        <div class="proof-head">
          <h2 id="proof-title" class="h-display"><span class="sheet">A2</span>How one photo becomes a signed check</h2>
          <p class="proof-lead">This is the job SiteProve does all day. A site photo comes in, the checks run, an engineer signs the hold point, and the public score moves.</p>
        </div>
        <figure class="proof-photo">
          <img src="img/stage-4-slab.jpg" alt="Site photo of the first-floor slab with rebar laid and timber props below" width="1380" height="776" loading="lazy" decoding="async">
          <span class="proof-scan" aria-hidden="true"></span>
          <figcaption><span class="chip-sample">Sample record</span> AI illustration of the sample site, SP-ACC-0151.</figcaption>
        </figure>
        <article class="proof-card" aria-live="polite">
          <header class="proof-card-head">
            <div><span class="proof-k">Hold point</span><b>First-floor slab rebar</b><span class="code small">SP-ACC-0151 · Two-storey house</span></div>
            <div class="proof-score">
              <svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="${R}" class="pr-bg"/><circle cx="36" cy="36" r="${R}" class="pr-ring" stroke-dasharray="${C.toFixed(1)}" style="stroke-dashoffset:${(C * (1 - FROM / 100)).toFixed(1)}"/></svg>
              <span class="num pr-pct">${FROM}%</span>
            </div>
          </header>
          <ol class="proof-rows">
            ${ROWS.map((r, i) => `<li data-i="${i}"><span class="pr-ic">${ICON.wait}</span><span class="pr-k">${r[0]}</span><span class="pr-v">${r[1]}</span><span class="pr-state">Checking</span></li>`).join('')}
          </ol>
          <div class="proof-sign" data-state="wait">
            <div class="ps-wait">${ICON.wait}<span>Waiting for the engineer to sign</span></div>
            <div class="ps-done">
              <span class="ps-stamp" aria-hidden="true">Signed</span>
              <div><b>Ing. Efua Mensah</b><span class="code small">GHIE-M-2231 · 14 Nov 2026, 11:05</span></div>
            </div>
          </div>
          <footer class="proof-foot">
            <span class="proof-delta">+3% from 1 check</span>
            <span class="proof-next">Next: roof anchorage, due when the roof frame is up.</span>
          </footer>
        </article>
        <div class="proof-cta">
          <a class="btn primary lg" href="#site-photos">Check your own photo</a>
          <button type="button" class="btn quiet" data-proof="replay">Play it again</button>
          <p class="small muted">The photo checks run for real in your browser. The signer, dates and score here are sample data.</p>
        </div>
      </div>
    </section>`;
  }

  function mount(root) {
    const sec = root.querySelector('#proof'); if (!sec) return () => {};
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rows = [...sec.querySelectorAll('.proof-rows li')];
    const sign = sec.querySelector('.proof-sign'), ring = sec.querySelector('.pr-ring'), pct = sec.querySelector('.pr-pct');
    const timers = []; let raf = 0;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    function setRow(li, done) {
      li.classList.toggle('ok', done);
      li.querySelector('.pr-ic').innerHTML = done ? ICON.ok : ICON.wait;
      li.querySelector('.pr-state').textContent = done ? 'Pass' : 'Checking';
    }
    function setScore(v) { pct.textContent = Math.round(v) + '%'; ring.style.strokeDashoffset = (C * (1 - v / 100)).toFixed(1); }
    function reset() {
      timers.splice(0).forEach(clearTimeout); cancelAnimationFrame(raf);
      sec.classList.remove('run', 'signed', 'settled'); rows.forEach(li => setRow(li, false));
      sign.dataset.state = 'wait'; setScore(FROM);
    }
    function finish() { rows.forEach(li => setRow(li, true)); sign.dataset.state = 'done'; sec.classList.add('signed', 'settled'); setScore(TO); }
    function play() {
      reset();
      if (reduce) { finish(); return; }
      sec.classList.add('run');
      rows.forEach((li, i) => later(() => setRow(li, true), 900 + i * 520));
      const tSign = 900 + rows.length * 520 + 500;
      later(() => { sign.dataset.state = 'done'; sec.classList.add('signed'); }, tSign);
      later(() => {
        sec.classList.add('settled');
        const t0 = performance.now();
        (function f(t) { const p = Math.min(1, (t - t0) / 700), k = 1 - Math.pow(1 - p, 3); setScore(FROM + (TO - FROM) * k); if (p < 1) raf = requestAnimationFrame(f); })(t0);
      }, tSign + 450);
    }
    let started = false;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) { started = true; play(); } }, { threshold: 0.35 });
    io.observe(sec.querySelector('.proof-card'));
    const onClick = e => { if (e.target.closest('[data-proof=replay]')) play(); };
    sec.addEventListener('click', onClick);
    return () => { io.disconnect(); reset(); sec.removeEventListener('click', onClick); };
  }

  window.BC_PROOF = { html, mount };
})();
