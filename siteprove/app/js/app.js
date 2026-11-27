/* SiteProve prototype: routing and event wiring. Routes use plain #names. */
(function () {
  'use strict';
  const U = window.BC_UI, V = window.BC_VIEWS, CH = window.BC_CHANGE;
  const app = document.getElementById('app');
  let lastHash = null;
  let unmount = null;

  function route() {
    const h = (location.hash || '#home').slice(1);
    let m;
    if (h === 'home' || h === '') return V.home();
    if (h === 'near' || h === 'explore') return V.explore();
    if (h === 'analytics') return V.analytics();
    if (h === 'signin') return V.signin();
    if (h === 'join') return V.join();
    if (h === 'portal-pro') return V.portalPro();
    if (h === 'portal-vendor') return V.portalVendor();
    if (h === 'admin') return V.admin();
    if (h === 'vendors') return V.vendors();
    if (h === 'companies') return V.companies();
    if (h === 'materials') return V.materials();
    if (h === 'me') return V.mySpace();
    if (h === 'guide') return V.guide();
    if (h === 'team') return V.team();
    if (h === 'agency') return V.agency();
    if (h === 'agent') return V.agentView();
    if (h === 'supply') return V.supply();
    if ((m = h.match(/^supply-(.+)$/))) return V.supply(m[1]);
    if ((m = h.match(/^inv-(.+)$/))) return V.invoicePage(decodeURIComponent(m[1]));
    if (h === 'follow') return V.follow();
    if ((m = h.match(/^f-(.+)$/))) return V.followProject(m[1]);
    if (h === 'workers') return V.workers();
    if ((m = h.match(/^p-(.+)$/))) return V.project(m[1]);
    if ((m = h.match(/^cert-(.+)$/))) return V.cert(m[1]);
    if ((m = h.match(/^site-(.+)$/))) return V.site(m[1]);
    if (h === 'review') return V.review();
    if (h === 'desk') return V.desk();
    if (h === 'pros') return V.pros();
    if ((m = h.match(/^pro-(.+)$/))) return V.pro(m[1]);
    if (h === 'rules') return V.rules();
    if (h === 'profile') return V.profile();
    if (h === 'plans') return V.plans();
    if (h === 'tosign') return V.toSignPage();
    if (h === 'docs') return V.docs();
    if (h === 'activity') return V.activity();
    if (h === 'disputes') return V.disputes();
    if ((m = h.match(/^dispute-(.+)$/))) return V.dispute(m[1]);
    if (h === 'ledger') return V.ledger();
    if (h === 'seeas') return V.seeAs();
    return V.home();
  }

  // Quiet scroll reveal (web-motion-fx #1). Only elements marked .reveal; final state under reduced motion.
  function mountReveal(root, instant) {
    const els = root.querySelectorAll('.reveal');
    if (!els.length) return null;
    if (instant || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(e => e.classList.add('in')); return null; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    els.forEach((el, i) => { el.style.setProperty('--i', i % 4); io.observe(el); });
    return () => io.disconnect();
  }

  // Hero loop (promo-media): load only when motion is welcome and the connection is not in data-saver mode.
  function mountHeroVideo(root) {
    const v = root.querySelector('[data-hero-video]'); if (!v) return null;
    const c = navigator.connection;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || (c && (c.saveData || /2g/.test(c.effectiveType || '')))) { v.remove(); return null; }
    v.querySelectorAll('source').forEach(s => { s.src = s.dataset.src; });
    v.preload = 'auto'; v.load();
    const on = () => v.classList.add('on');
    v.addEventListener('playing', on, { once: true });
    const p = v.play(); if (p && p.catch) p.catch(() => v.remove());
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { const q = v.play(); if (q && q.catch) q.catch(() => {}); } else v.pause(); });
    io.observe(v);
    return () => { io.disconnect(); v.pause(); };
  }
  // Cursor spotlight on the door panels (web-motion-fx #4); fine pointers only.
  function mountSpot(root) {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return null;
    const gs = root.querySelectorAll('.spot-grid'); if (!gs.length) return null;
    const fn = e => { for (const c of e.currentTarget.children) { const r = c.getBoundingClientRect(); c.style.setProperty('--x', (e.clientX - r.left) + 'px'); c.style.setProperty('--y', (e.clientY - r.top) + 'px'); } };
    gs.forEach(g => g.addEventListener('pointermove', fn));
    return () => gs.forEach(g => g.removeEventListener('pointermove', fn));
  }

  // Scale gallery: native scroll-snap, Previous/Next, arrow keys, and drag on fine pointers
  function mountScale(root) {
    const sec = root.querySelector('.scale'); if (!sec) return null;
    const track = sec.querySelector('.scale-track');
    const step = () => { const c = track.querySelector('.scale-card'); return c ? c.getBoundingClientRect().width + 16 : 320; };
    const go = d => track.scrollBy({ left: d * step(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const onClick = e => { const b = e.target.closest('[data-scale]'); if (b) go(+b.dataset.scale); };
    const onKey = e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } };
    let drag = null;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const down = e => { if (!fine || e.button !== 0) return; drag = { x: e.clientX, left: track.scrollLeft, moved: 0 }; track.classList.add('dragging'); };
    const move = e => { if (!drag) return; const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx)); track.scrollLeft = drag.left - dx; };
    const up = () => { if (!drag) return; track.classList.remove('dragging'); drag = null; };
    sec.addEventListener('click', onClick); track.addEventListener('keydown', onKey);
    track.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { sec.removeEventListener('click', onClick); track.removeEventListener('keydown', onKey); track.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }

  function render() {
    let view;
    try { view = route(); if (window.BC_ROLES) view = window.BC_ROLES.wrap(view); }
    catch (e) { console.error(e); view = { title: 'Error', html: '<div class="panel"><h2>This screen could not load</h2><p class="muted">' + U.esc(e.message) + '</p><a href="#home">Back to the start</a></div>' }; }
    const keepScroll = lastHash === location.hash;
    const y = window.scrollY;
    if (unmount) { unmount(); unmount = null; }
    app.innerHTML = view.html;
    const un = [];
    if (window.BC_STORY) un.push(window.BC_STORY.mount(app));
    if (window.BC_3D) un.push(window.BC_3D.mount(app));
    if (window.BC_CLAY) un.push(window.BC_CLAY.mount(app));
    if (window.BC_PROOF) un.push(window.BC_PROOF.mount(app));
    if (window.BC_FLOWS) un.push(window.BC_FLOWS.mount(app));
    if (window.BC_LIVE) un.push(window.BC_LIVE.mount(app));
    if (window.BC_ROLES) un.push(window.BC_ROLES.mount(app));
    if (window.BC_XF) un.push(window.BC_XF.mount(app));
    un.push(mountHeroVideo(app));
    un.push(mountSpot(app));
    un.push(mountScale(app));
    if (window.BC_GEO) un.push(window.BC_GEO.mountMaps(app));
    if (V.mount3dChart) un.push(V.mount3dChart(app));
    const sa = document.getElementById('signin-area'); if (sa && V.signinArea) sa.innerHTML = V.signinArea();
    unmount = () => un.forEach(f => f && f());
    document.title = (view.title ? view.title + ' · ' : '') + 'SiteProve';
    document.querySelectorAll('[data-nav]').forEach(a => {
      if (a.dataset.nav === view.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    // Phones: keep the current section visible in the swipeable nav row
    const navEl = document.querySelector('.nav'), cur = navEl && navEl.querySelector('[aria-current]');
    if (navEl && cur && navEl.scrollWidth > navEl.clientWidth) navEl.scrollLeft = Math.max(0, cur.offsetLeft - navEl.clientWidth / 2 + cur.offsetWidth / 2);
    U.renderQRs(app);
    un.push(mountReveal(app, keepScroll));
    if (keepScroll) window.scrollTo(0, y); else { window.scrollTo(0, 0); }
    lastHash = location.hash;
  }

  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const fn = U.ACT[el.dataset.act];
    if (!fn) return;
    if (el.tagName === 'A' && el.getAttribute('href') && el.dataset.act === 'closemodal') { U.closeModal(); return; }
    fn(el, ev);
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') U.closeModal();
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-act][tabindex], g[data-act]')) {
      ev.preventDefault();
      const fn = U.ACT[ev.target.dataset.act];
      if (fn) fn(ev.target, ev);
    }
  });
  document.addEventListener('change', ev => {
    const el = ev.target.closest('[data-change]');
    if (!el) return;
    const fn = CH[el.dataset.change];
    if (fn) fn(el, ev);
  });
  document.addEventListener('dragover', ev => { const d = ev.target.closest('.drop'); if (d) { ev.preventDefault(); d.classList.add('over'); } });
  document.addEventListener('dragleave', ev => { const d = ev.target.closest('.drop'); if (d) d.classList.remove('over'); });
  document.addEventListener('drop', ev => {
    const d = ev.target.closest('.drop');
    if (!d) return;
    ev.preventDefault(); d.classList.remove('over');
    const input = d.querySelector('input[type=file]');
    if (input && ev.dataTransfer.files.length) {
      input.files = ev.dataTransfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  window.addEventListener('hashchange', () => {
    U.closeModal();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !calm) document.startViewTransition(render); else render();
  });

  window.BC_APP = { render };
  render();
  // Ask early whether AI review is available, so the photo screens can say so.
  window.BC_EVIDENCE.getSample();
})();
