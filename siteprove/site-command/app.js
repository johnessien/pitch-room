/* BuildCheck contractor console */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'buildcheck.v3';
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !S.projects) S = JSON.parse(JSON.stringify(BC_SEED));
  ['weighs', 'cubes', 'checks', 'engineers'].forEach(k => { if (!S[k]) S[k] = JSON.parse(JSON.stringify(BC_SEED[k])); });
  S.sel = S.sel || 'ACC-114';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  const proj = id => S.projects.find(p => p.id === id);
  const cur = () => proj(S.sel) || S.projects[0];
  const money = v => 'GH₵ ' + (v >= 1e6 ? (v / 1e6).toFixed(2) + 'm' : Math.round(v / 1000) + 'k');
  const fmtDate = d => { const x = new Date(d + 'T12:00:00Z'); return x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };

  const ICON = {
    overview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
    site: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>',
    cameras: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 7h12a2 2 0 012 2v6a2 2 0 01-2 2H3z"/><path d="M17 10.5l4-2.5v8l-4-2.5"/><circle cx="8" cy="12" r="2.2"/></svg>',
    materials: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="7" cy="8" r="2.5"/><circle cx="13" cy="8" r="2.5"/><circle cx="10" cy="13" r="2.5"/><path d="M4 20h16M17 6v11"/></svg>',
    inspections: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 4h6v3H9z"/><path d="M7 5H5v16h14V5h-2"/><path d="M8.5 13.5l2.3 2.3 4.7-5"/></svg>',
    checks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 21V9l8-5 8 5v12"/><path d="M9 21v-6h6v6"/><circle cx="17.5" cy="17.5" r="3"/><path d="M19.7 19.7L22 22"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 21s7-6.1 7-11.5A7 7 0 005 9.5C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6M8 11h2M14 11h2"/></svg>',
    road: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 3L4 21M16 3l4 18M12 4v3M12 10v4M12 17v3"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>'
  };
  const VIEWS = [
    ['overview', 'Command'], ['site', 'Site'], ['inspections', 'Hold points'], ['materials', 'Materials'], ['cameras', 'Cameras'], ['checks', 'Checks'], ['reports', 'Public']
  ];
  const TITLES = { checks: 'Structural checks', overview: 'Site command', site: 'Site model', cameras: 'Site cameras', materials: 'Materials and tests', inspections: 'Hold points and sign-off', reports: 'Public board, reports and assembly view' };

  $('#nav').innerHTML = VIEWS.map(([k, n]) => `<a href="#${k}" data-v="${k}">${ICON[k]}<span>${n}</span></a>`).join('');
  function fillProjSel() { $('#projSel').innerHTML = S.projects.map(p => `<option value="${p.id}" ${p.id === S.sel ? 'selected' : ''}>${esc(p.id)} · ${esc(p.name)}</option>`).join(''); }
  fillProjSel();
  $('#projSel').addEventListener('change', e => { S.sel = e.target.value; save(); render(); });

  const root = document.documentElement;
  function themeNow() { return root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }
  root.dataset.theme = 'dark'; try { const t = localStorage.getItem('buildcheck.theme'); if (t) root.dataset.theme = t; } catch (e) { }
  function themeLabel() { $('#themeBtn').textContent = themeNow() === 'dark' ? 'Light mode' : 'Dark mode'; }
  themeLabel();
  $('#themeBtn').onclick = () => { root.dataset.theme = themeNow() === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('buildcheck.theme', root.dataset.theme); } catch (e) { } themeLabel(); render(); };
  setInterval(clock, 1000); clock();
  function clock() { const d = new Date(); $('#clock').textContent = String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }

  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }
  function openDrawer(title, html, bind) {
    $('#dTitle').textContent = title; $('#dBody').innerHTML = html; $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; bind && bind($('#dBody'));
  }
  function closeDrawer() { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#scrim').hidden = true; }
  $('#dClose').onclick = closeDrawer; $('#scrim').onclick = closeDrawer;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

  // ---------- helpers ----------
  const statusPill = s => ({ passed: '<span class="pill p-ok">Passed</span>', due: '<span class="pill p-warn">Due</span>', failed: '<span class="pill p-bad">Failed</span>', conditional: '<span class="pill p-info">Passed with conditions</span>' }[s] || esc(s));
  const resPill = r => ({ pass: '<span class="pill p-ok">Pass</span>', fail: '<span class="pill p-bad">Fail</span>', pending: '<span class="pill p-mute">Awaiting result</span>' }[r] || esc(r));
  function health(p) {
    if (p.quietDays >= 30) return '<span class="pill p-bad">Stalled ' + p.quietDays + ' d</span>';
    if (p.quietDays >= 14) return '<span class="pill p-warn">Quiet ' + p.quietDays + ' d</span>';
    if (S.inspections.some(i => i.proj === p.id && i.status === 'failed') && S.inspections.some(i => i.proj === p.id && i.status === 'due' && /retest/i.test(i.part))) return '<span class="pill p-warn">Retest due</span>';
    if (S.inspections.some(i => i.proj === p.id && i.status === 'due')) return '<span class="pill p-info">Hold point due</span>';
    return '<span class="pill p-ok">On track</span>';
  }
  function progress(p) {
    if (p.kind === 'road') { const done = p.seg.reduce((a, b) => a + b, 0) / (p.seg.length * 4); return Math.round(Math.min(1, (done * 4 + 1) / 7) * 100); }
    const base = p.stage / 7; const extra = p.stage === 4 ? ((p.slabsDone || 0) / Math.max(1, (p.floors || 2) - 1)) / 7 : 0;
    return Math.round((base + extra) * 100);
  }
  function spark(canvas, vals, color) {
    const dpr = Math.min(2, devicePixelRatio || 1); const w = canvas.clientWidth || 84, h = canvas.clientHeight || 30; canvas.width = w * dpr; canvas.height = h * dpr;
    const g = canvas.getContext('2d'); g.scale(dpr, dpr);
    const mx = Math.max(...vals), mn = Math.min(...vals); const X = i => 2 + i * (w - 6) / (vals.length - 1), Y = v => h - 3 - (v - mn) / ((mx - mn) || 1) * (h - 8);
    g.beginPath(); vals.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)));
    g.strokeStyle = color; g.lineWidth = 1.6; g.stroke();
    g.lineTo(X(vals.length - 1), h); g.lineTo(X(0), h); g.closePath(); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, color + '55'); gr.addColorStop(1, color + '00'); g.fillStyle = gr; g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(X(vals.length - 1), Y(vals[vals.length - 1]), 2.6, 0, 7); g.fill();
  }
  function countUp(el, to, dec = 0, suffix = '') {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; const t0 = performance.now(), D = 900;
    if (reduce) return;
    el.innerHTML = (0).toFixed(dec) + (suffix ? `<small>${suffix}</small>` : '');
    const node = el.firstChild;
    (function f(now) { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); node.nodeValue = (to * e).toFixed(dec); if (k < 1) requestAnimationFrame(f); })(performance.now());
  }

  // ---------- disposables ----------
  let disp = [];
  function cleanup() { disp.forEach(d => { try { d.dispose(); } catch (e) { } }); disp = []; }

  // ---------- certificate, money and materials logic (from the 19 Nov proposal) ----------
  const SHORT = { building: ['Setting out', 'Foundation', 'Ground slab', 'Frame', 'Slabs', 'Roof', 'Handover'], road: ['Clearing', 'Subgrade', 'Sub-base', 'Base', 'Surfacing', 'Drainage', 'Handover'] };
  const PAY_W = { building: [0.05, 0.15, 0.12, 0.18, 0.25, 0.15, 0.10], road: [0.06, 0.16, 0.18, 0.2, 0.25, 0.1, 0.05] };
  function holdChain(p) {
    const st = BC_STAGES[p.kind];
    return st.map((s, i) => ({ s, i })).filter(x => x.s.hold).map(({ s, i }) => {
      const ins = S.inspections.filter(x => x.proj === p.id && x.stage === s.n).sort((a, b) => b.date.localeCompare(a.date));
      const last = ins[0], signed = ins.find(x => x.status === 'passed' || x.status === 'conditional');
      let state = i > p.stage ? 'future' : i < p.stage ? 'signed' : 'open';
      if (last && last.status === 'failed') state = 'failed';
      else if (last && last.status === 'due' && i <= p.stage) state = ins.some(x => x.status === 'failed') ? 'failed' : 'due';
      return { stage: s.n, idx: i, state, last, signed, ins };
    });
  }
  function certCount(p) { const c = holdChain(p); return { done: c.filter(h => h.state === 'signed').length, total: c.length, chain: c }; }
  function pay(p) {
    const w = PAY_W[p.kind]; let rel = 0, held = 0, lock = 0;
    w.forEach((x, i) => { const v = p.value * x; if (i < p.stage) rel += v; else if (i === p.stage) held += v; else lock += v; });
    return { rel, held, lock, heldStage: BC_STAGES[p.kind][Math.min(6, p.stage)].n };
  }
  function weighCalc(w) {
    const std = BC_REBAR[w.bar], dev = (w.kg - std) / std * 100, d = Math.sqrt(w.kg * 162.2);
    return { std, dev, d, ok: Math.abs(dev) <= 4.5 };
  }
  const ago = d => { if (!d) return ''; const n = Math.round((Date.parse('2026-11-20') - Date.parse(d)) / 864e5); return n === 0 ? 'today' : n === 1 ? 'yesterday' : n > 0 ? n + ' days ago' : 'in ' + (-n) + ' days'; };

  // ---------- images rendered from each site model, made in the background ----------
  const snapQ = [], snapDone = {};
  function snapKey(p, view, w, h, stage) { return [p.id, view, w, h, stage == null ? '' : stage].join('~'); }
  function snapImg(p, view, w, h, stage, cls) {
    const k = snapKey(p, view, w, h, stage);
    if (snapDone[k]) return `<img class="${cls || ''}" src="${snapDone[k]}" alt="" width="${w}" height="${h}">`;
    if (!snapQ.some(j => j.k === k)) snapQ.push({ k, p, view, w, h, stage });
    pumpSnaps();
    return `<img class="${cls || ''} loading" data-snap="${k}" alt="" width="${w}" height="${h}">`;
  }
  let pumping = false;
  function pumpSnaps() {
    if (pumping) return; pumping = true;
    const step = () => {
      const j = snapQ.shift(); if (!j) { pumping = false; return; }
      let url = ''; try { url = BCTwin.snap(j.p, j.view, j.w, j.h, j.stage); } catch (e) { url = ''; }
      snapDone[j.k] = url;
      document.querySelectorAll(`img[data-snap="${j.k}"]`).forEach(im => { if (url) im.src = url; im.classList.remove('loading'); });
      setTimeout(step, 16);
    };
    setTimeout(step, 60);
  }

  // ---------- hover cards ----------
  const pop = document.createElement('div'); pop.className = 'pop'; pop.setAttribute('role', 'tooltip'); document.body.appendChild(pop);
  let popOwner = null;
  function showPop(html, x, y, owner) {
    if (owner !== popOwner) { pop.innerHTML = html; popOwner = owner; }
    pop.classList.add('on');
    const r = pop.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    let L = x + 18, Tp = y + 14; if (L + r.width > W - 12) L = x - r.width - 18; if (Tp + r.height > H - 12) Tp = Math.max(12, H - r.height - 12); if (L < 12) L = 12;
    pop.style.transform = `translate(${Math.round(L)}px,${Math.round(Tp)}px)`;
  }
  function hidePop() { pop.classList.remove('on'); popOwner = null; }
  function bindPops(root, build) {
    root.querySelectorAll('[data-pop]').forEach(el => {
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return; showPop(build(el.dataset.pop, el), e.clientX, e.clientY, el); });
      el.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || popOwner !== el) return; showPop('', e.clientX, e.clientY, el); });
      el.addEventListener('pointerleave', hidePop);
    });
  }
  const stTxt = { signed: 'Certified', due: 'Inspection due', failed: 'Failed, re-check booked', open: 'Not yet requested', future: 'Later stage' };
  const stCls = { signed: 'ok', due: 'warn', failed: 'bad', open: 'mute', future: 'mute' };

  function cardProject(p) {
    const c = certCount(p), m = pay(p), stage = BC_STAGES[p.kind][Math.min(6, p.stage)].n;
    return `<div class="pc-img">${snapImg(p, 'close', 600, 340)}<span class="tag">${p.kind === 'road' ? 'Road' : 'Building'} · model view</span></div>
      <div class="pc-b"><div class="pc-t">${esc(p.name)}</div><div class="hint">${esc(p.town)} · ${esc(p.client)}</div>
      <dl class="mini"><dt>Stage</dt><dd>${esc(stage)}</dd><dt>Certified</dt><dd class="mono">${c.done} of ${c.total} hold points</dd><dt>Held in SiteTrust</dt><dd class="mono">${money(m.held)}</dd><dt>Crew today</dt><dd class="mono">${p.crew || 0}${p.quietDays >= 14 ? ` · quiet ${p.quietDays} d` : ''}</dd></dl></div>`;
  }
  function cardHold(p, h) {
    const ins = h.last; const m = pay(p);
    return `<div class="pc-img">${snapImg(p, 'close', 600, 340, h.idx)}<span class="tag">${esc(h.stage)} · model view</span></div>
      <div class="pc-b"><div class="pc-t">${esc(ins ? ins.part : h.stage)}</div><div class="st ${stCls[h.state]}">${stTxt[h.state]}${ins && ins.date ? ' · ' + fmtDate(ins.date) : ''}</div>
      ${ins && ins.inspector ? `<div class="sig"><b>${esc(ins.inspector)}</b><span class="mono">${esc(ins.licence)}</span></div>` : ''}
      ${ins ? `<p>${esc(ins.note)}</p>` : `<p>${esc(BC_STAGES[p.kind][h.idx].d)}</p>`}
      ${h.idx === p.stage ? `<div class="money-line">${money(m.held)} stays in SiteTrust until this is certified</div>` : ''}</div>`;
  }
  function cardAnchor(p, a) {
    const chain = holdChain(p);
    if (a.kind === 'cam') {
      const idle = Math.round((p.crew || 0) * 0.14);
      return `<div class="pc-img">${snapImg(p, 'cam', 600, 340)}<span class="tag live">Detections from ${esc((p.cams[0] || {}).id || 'CAM')}</span></div>
        <div class="pc-b"><div class="pc-t">${esc(a.title)}</div><dl class="mini"><dt>People in view</dt><dd class="mono">${p.crew || 0}</dd><dt>Working</dt><dd class="mono up">${(p.crew || 0) - idle}</dd><dt>Idle over 10 min</dt><dd class="mono" style="color:var(--idle)">${idle}</dd></dl><div class="hint">Click to open the camera. Faces are blurred and no names are kept.</div></div>`;
    }
    if (a.kind === 'hold' || a.kind === 'issue') { const h = chain.find(x => x.stage === a.ref) || chain.find(x => x.idx === p.stage) || chain[0]; return cardHold(p, h); }
    if (a.kind === 'board') {
      const c = certCount(p), lastS = S.inspections.filter(i => i.proj === p.id && i.inspector).sort((x, y) => y.date.localeCompare(x.date))[0];
      return `<div class="pc-b board-mini"><div class="qr sm">${qrSvg('https://buildcheck.app/s/' + p.id)}</div><div><div class="pc-t">QR site board</div><div class="hint">What anyone at the gate sees when they scan</div>
        <dl class="mini"><dt>Certified</dt><dd class="mono">${c.done} of ${c.total}</dd><dt>Last inspection</dt><dd>${lastS ? fmtDate(lastS.date) : 'None yet'}</dd><dt>Engineer</dt><dd>${lastS ? esc(lastS.inspector) : '·'}</dd></dl></div></div>`;
    }
    if (a.kind === 'yard') {
      const ws = S.weighs.filter(w => w.proj === p.id), bs = S.batches.filter(b => b.proj === p.id);
      return `<div class="pc-img">${snapImg(p, 'hero', 600, 340)}<span class="tag">Material yard · model view</span></div><div class="pc-b"><div class="pc-t">Material yard</div>
        ${ws.slice(0, 2).map(w => { const c = weighCalc(w); return `<div class="wrow"><span class="mono">Y${w.bar}</span><span class="mono">${w.kg.toFixed(3)} kg/m</span><span class="st ${c.ok ? 'ok' : 'bad'}">${c.dev > 0 ? '+' : ''}${c.dev.toFixed(1)}%</span></div>`; }).join('') || '<div class="hint">No rebar weighed on this site yet.</div>'}
        <div class="hint">${bs.length} deliveries recorded · ${bs.filter(b => b.counted != null && b.counted < b.qty).length} short</div></div>`;
    }
    if (a.kind === 'plant') return `<div class="pc-img">${snapImg(p, 'close', 600, 340)}<span class="tag">Paving front · model view</span></div><div class="pc-b"><div class="pc-t">Roller and grader</div><dl class="mini"><dt>Roller working</dt><dd class="mono">5 h 40 min today</dd><dt>Grader working</dt><dd class="mono">3 h 05 min today</dd></dl><div class="hint">From the mast camera's machine tracking.</div></div>`;
    return '';
  }
  function cardPart(p, info) {
    const ins = S.inspections.filter(i => i.proj === p.id && i.stage === info.stage).sort((a, b) => b.date.localeCompare(a.date))[0];
    const st = { done: ['ok', 'Built and checked'], now: ['warn', 'Being built now'], next: ['mute', 'Not started'], bad: ['bad', 'Failed test'] }[info.state] || ['mute', ''];
    return `<div class="pc-b"><div class="pc-t">${esc(info.part)}</div><div class="hint">${esc(info.stage)}${info.hold ? ' · hold point' : ''}</div><div class="st ${st[0]}">${st[1]}</div><p>${esc(info.desc)}</p>
      ${ins ? `<div class="sig"><b>${esc(ins.inspector || 'Not signed yet')}</b><span class="mono">${esc(ins.licence || '')} ${fmtDate(ins.date)}</span></div>` : ''}</div>`;
  }

  // ---------- command overview ----------
  function viewOverview(w) {
    const P = S.projects, p = cur();
    const f = S.dockFilter || 'all';
    const due = S.inspections.filter(i => i.status === 'due').length, failed = S.inspections.filter(i => i.status === 'failed').length;
    const heldAll = P.reduce((a, x) => a + pay(x).held, 0);
    const chain = holdChain(p), m = pay(p), c = certCount(p);
    const ws = S.weighs.filter(x => x.proj === p.id), cs = S.cubes.filter(x => x.proj === p.id), evs = S.events.filter(e => e.proj === p.id);
    const stages = BC_STAGES[p.kind];
    w.className = 'view cmd';
    w.innerHTML = `
    <aside class="dock" aria-label="Sites">
      <div class="dock-h"><div class="seg" role="group" aria-label="Filter sites">${[['all', 'All'], ['building', 'Buildings'], ['road', 'Roads']].map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${f === k}">${n}</button>`).join('')}</div></div>
      <p class="dock-sum">${P.length} sites. <b class="warn-t">${due} inspections due</b>, <b class="bad-t">${failed} failed</b>. ${money(heldAll)} held in SiteTrust until certified.</p>
      <div class="cards">${P.filter(x => f === 'all' || x.kind === f).map(x => { const cc = certCount(x); return `
        <button type="button" class="scard ${x.id === p.id ? 'sel' : ''}" data-p="${x.id}" data-pop="p:${x.id}">
          <span class="sc-img">${snapImg(x, 'hero', 480, 270)}${snapImg(x, 'cam', 480, 270, null, 'alt')}${x.quietDays >= 30 ? '<span class="flag">Stalled ' + x.quietDays + ' days</span>' : ''}</span>
          <span class="sc-b"><span class="sc-t">${esc(x.name)}</span><span class="sc-s"><span class="mono">${esc(x.id)}</span> · ${esc(BC_STAGES[x.kind][Math.min(6, x.stage)].n)}</span>
          <span class="chain" aria-label="${cc.done} of ${cc.total} hold points certified">${cc.chain.map(h => `<i class="${h.state}"></i>`).join('')}</span></span>
        </button>`; }).join('')}</div>
    </aside>
    <section class="stagearea" aria-label="Site model">
      <div class="twin3d" id="twin"></div>
      <div class="anchors" id="anchors"></div>
      <div class="ov-title"><div class="ot-k mono">${esc(p.id)} · ${esc(p.town)}</div><h2>${esc(p.name)}</h2>
        <div class="ot-s">${p.kind === 'road' ? p.lengthKm + ' km road' : p.floors + ' storeys'} · ${esc(p.client)} · ${money(p.value)}</div></div>
      <div class="ov-ctl"><button class="ib" type="button" id="zIn" aria-label="Zoom in">${ICON.plus}</button><button class="ib" type="button" id="zOut" aria-label="Zoom out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg></button><button class="ib" type="button" id="zReset" aria-label="Reset view"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12a8 8 0 108-8"/><path d="M4 4v5h5"/></svg></button></div>
      <div class="ov-hint">Drag to turn · scroll to zoom · right-drag to move · hover anything for its record</div>
      <div class="scrub" id="scrub">
        <button class="play" type="button" id="play" aria-label="Replay the build stage by stage"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5l12 7-12 7z"/></svg></button>
        <div class="track" id="track">${stages.map((s, i) => { const h = chain.find(x => x.idx === i); const cls = i < p.stage ? 'done' : i === p.stage ? 'now' : 'next'; return `<button type="button" class="tk ${cls} ${h ? 'hp ' + h.state : ''}" data-i="${i}" data-pop="t:${i}" ${i > p.stage ? 'disabled' : ''}><i></i><span>${esc(SHORT[p.kind][i])}</span></button>`; }).join('')}<div class="fill" id="fill"></div></div>
        <div class="scrub-lab mono" id="scrubLab">Now · ${esc(stages[Math.min(6, p.stage)].n)}</div>
      </div>
    </section>
    <aside class="record" aria-label="Stage record">
      <section class="rs"><div class="rs-h"><h3>Certificate</h3><span class="mono">${c.done} of ${c.total} hold points</span></div>
        <div class="hchain">${chain.map(h => { const i = h.last; return `
          <div class="hrow ${h.state}" data-pop="h:${h.idx}">
            <span class="hk"></span>
            <div class="hb"><div class="hn">${esc(i && h.state !== 'future' ? i.part : h.stage)}</div>
              <div class="hd">${h.state === 'signed' || (h.signed && h.state !== 'failed' && h.state !== 'due') ? (h.signed ? `Signed by ${esc(h.signed.inspector)} · <span class="mono">${esc(h.signed.licence)}</span> · ${fmtDate(h.signed.date)}` : 'Certified before BuildCheck records') : h.state === 'failed' ? `${esc((h.ins.find(x => x.status === 'failed') || {}).note || 'Failed')}` : h.state === 'due' ? `Engineer booked ${fmtDate(i.date)} · ${esc(i.note)}` : h.state === 'open' ? 'Ready when the site requests it' : 'Later stage'}</div></div>
            ${h.state === 'due' || h.state === 'failed' ? `<button class="btn sm ${h.state === 'due' ? 'primary' : ''}" type="button" data-sign="${(h.ins.find(x => x.status === 'due') || {}).id || ''}">${h.state === 'due' ? 'Sign off' : 'Re-check'}</button>` : h.state === 'open' ? `<button class="btn sm" type="button" data-req="${h.idx}">Request</button>` : ''}
          </div>`; }).join('')}</div></section>
      <section class="rs"><div class="rs-h"><h3>SiteTrust stage money</h3><span class="mono">${money(p.value)}</span></div>
        <div class="paybar" role="img" aria-label="Released ${money(m.rel)}, held ${money(m.held)}, not yet due ${money(m.lock)}"><i class="rel" style="flex:${m.rel}"></i><i class="held" style="flex:${m.held}"></i><i class="lock" style="flex:${m.lock}"></i></div>
        <div class="paylegend"><span><i class="rel"></i>Released <b class="mono">${money(m.rel)}</b></span><span><i class="held"></i>Held <b class="mono">${money(m.held)}</b></span><span><i class="lock"></i>Later <b class="mono">${money(m.lock)}</b></span></div>
        <p class="note">The ${esc(m.heldStage.toLowerCase())} payment is released only when a panel engineer certifies the stage. Simulated until a partner bank is signed.</p></section>
      <section class="rs"><div class="rs-h"><h3>Rebar weighed on delivery</h3><button class="lnk" type="button" id="newWeigh">Weigh a bar</button></div>
        ${ws.length ? `<table class="tight"><thead><tr><th>Bar</th><th class="num">kg/m</th><th class="num">Standard</th><th class="num">True size</th><th></th></tr></thead><tbody>${ws.map(x => { const k = weighCalc(x); return `<tr data-pop="w:${x.id}"><td class="mono">Y${x.bar}</td><td class="mono num">${x.kg.toFixed(3)}</td><td class="mono num">${k.std.toFixed(3)}</td><td class="mono num">${k.d.toFixed(1)} mm</td><td><span class="st ${k.ok ? 'ok' : 'bad'}">${k.dev > 0 ? '+' : ''}${k.dev.toFixed(1)}%</span></td></tr>`; }).join('')}</tbody></table>` : '<p class="note">No rebar weighed on this site yet. The site agent weighs one measured metre on a hook scale.</p>'}</section>
      <section class="rs"><div class="rs-h"><h3>Concrete cubes</h3></div>
        ${cs.length ? cs.map(x => `<div class="cube ${x.status}"><div><div>${esc(x.element)}</div><div class="hint">${x.set} cubes · ${esc(x.lab)}${x.sent ? ' · sent ' + fmtDate(x.sent) : ''}</div></div><div class="mono">${x.status === 'pass' ? x.mpa + ' N/mm²' : x.status === 'curing' ? 'result ' + ago(x.due) : 'not sent'}</div></div>`).join('') : '<p class="note">No cube samples on this site yet.</p>'}</section>
      <section class="rs"><div class="rs-h"><h3>From the cameras</h3><a class="lnk" href="#cameras">Open</a></div>
        ${p.cams.length ? `<div class="camthumb" data-pop="a:cam">${snapImg(p, 'cam', 640, 360)}</div><canvas id="hourCv" style="width:100%;height:120px;display:block;margin-top:10px"></canvas>` : '<p class="note">No camera on this site.</p>'}</section>
      <section class="rs"><div class="rs-h"><h3>Today</h3></div>
        ${evs.length ? evs.map(e => `<div class="evr"><time class="mono">${esc(e.t)}</time><span>${esc(e.text)}</span></div>`).join('') : '<p class="note">Nothing recorded today.</p>'}</section>
    </aside>`;

    // dock
    w.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.dockFilter = b.dataset.f; save(); render(); });
    w.querySelectorAll('.scard').forEach(b => b.onclick = () => { S.sel = b.dataset.p; save(); fillProjSel(); hidePop(); render(); });
    // pops
    bindPops(w, (key) => {
      const [t, v] = key.split(':');
      if (t === 'p') return cardProject(proj(v));
      if (t === 'h') return cardHold(p, chain.find(h => h.idx === +v));
      if (t === 't') { const h = chain.find(x => x.idx === +v); if (h) return cardHold(p, h); return `<div class="pc-img">${snapImg(p, 'close', 600, 340, +v)}<span class="tag">${esc(stages[+v].n)} · model view</span></div><div class="pc-b"><div class="pc-t">${esc(stages[+v].n)}</div><p>${esc(stages[+v].d)}</p><div class="hint">Checked remotely from site photos. Not a hold point.</div></div>`; }
      if (t === 'w') { const x = S.weighs.find(y => y.id === v), k = weighCalc(x); return `<div class="pc-b"><div class="pc-t">Y${x.bar} weigh check · ${x.id}</div><dl class="mini"><dt>Measured</dt><dd class="mono">${x.kg.toFixed(3)} kg per metre</dd><dt>BS 4449 mass</dt><dd class="mono">${k.std.toFixed(3)} kg per metre</dd><dt>Difference</dt><dd class="mono">${k.dev.toFixed(1)}% (limit ±4.5%)</dd><dt>True diameter</dt><dd class="mono">${k.d.toFixed(2)} mm</dd><dt>Bar marks</dt><dd>${esc(x.marks)}</dd><dt>Weighed by</dt><dd>${esc(x.by)}, ${fmtDate(x.date)}</dd></dl>${k.ok ? '' : '<div class="st bad">Undersized. Hold the bars and tell the engineer before fixing.</div>'}<div class="hint">GS 788 table to be confirmed with GSA before this goes live.</div></div>`; }
      if (t === 'a') return cardAnchor(p, { kind: v, title: (p.cams[0] || {}).name });
      return '';
    });
    w.querySelectorAll('[data-sign]').forEach(b => b.onclick = () => { const i = S.inspections.find(x => x.id === b.dataset.sign); if (i) signOff(i); else toast('Book the re-check from Hold points.'); });
    w.querySelectorAll('[data-req]').forEach(b => b.onclick = () => requestInspection(p, +b.dataset.req));
    $('#newWeigh').onclick = () => weighDrawer(p);
    if ($('#hourCv')) hourChart($('#hourCv'), p);

    // 3D + anchors
    const anchorsEl = $('#anchors'); const anc = {};
    const ICO = { hold: '<svg viewBox="0 0 12 12"><path d="M6 1l5 5-5 5-5-5z" fill="currentColor"/></svg>', issue: '<svg viewBox="0 0 12 12"><path d="M6 1l5 9H1z" fill="currentColor"/></svg>', cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h12v10H3z"/><path d="M15 10l5-3v10l-5-3"/></svg>', board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z"/></svg>', yard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18h18M5 18V9h6v9M13 18v-5h6v5"/></svg>', plant: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="7" cy="16" r="3"/><path d="M10 16h8l2-5h-7V7H6v6"/></svg>' };
    let hovPart = null;
    const tw = BCTwin.mount($('#twin'), p, {
      onAnchors(list) {
        const seen = {};
        list.forEach(({ a, x, y, vis }) => {
          const k = a.id; seen[k] = 1; let el = anc[k];
          if (!el) {
            el = document.createElement('button'); el.type = 'button'; el.className = 'anc k-' + a.kind; el.dataset.k = a.kind;
            el.innerHTML = `<span class="pin">${ICO[a.kind] || ''}</span><span class="lab">${esc(a.kind === 'hold' ? 'Hold point · ' + a.title : a.title)}</span>`;
            el.addEventListener('pointerenter', e => showPop(cardAnchor(p, el._a), e.clientX, e.clientY, el));
            el.addEventListener('pointermove', e => popOwner === el && showPop('', e.clientX, e.clientY, el));
            el.addEventListener('pointerleave', hidePop);
            el.addEventListener('click', () => anchorClick(p, el._a));
            anchorsEl.appendChild(el); anc[k] = el;
          }
          if (el._t !== a.title) { el._t = a.title; el.querySelector('.lab').textContent = a.kind === 'hold' ? 'Hold point · ' + a.title : a.title; }
          el._a = a; el.hidden = !vis; el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        });
        Object.keys(anc).forEach(k => { if (!seen[k]) anc[k].hidden = true; });
      },
      onHover(info, x, y) {
        if (!info) { if (hovPart) { hovPart = null; hidePop(); } return; }
        if (hovPart !== info) { hovPart = info; popOwner = null; }
        showPop(cardPart(p, info), x, y, info);
      },
      onPick(info) {
        if (!info) return;
        const h = chain.find(x => x.stage === info.stage);
        if (h && (h.state === 'due') && h.last) signOff(h.last);
      }
    });
    disp.push(tw);
    $('#zIn').onclick = () => tw.zoom(0.8); $('#zOut').onclick = () => tw.zoom(1.25); $('#zReset').onclick = () => tw.reset();

    // time-lapse scrubber
    let shown = p.stage, playT = null;
    const lab = $('#scrubLab'), fill = $('#fill'), ticks = [...w.querySelectorAll('.tk')];
    function setShown(i, quiet) {
      i = Math.max(0, Math.min(p.stage, i)); if (i === shown && !quiet) return; shown = i;
      tw.setStage(i === p.stage ? null : i);
      ticks.forEach((t, k) => t.classList.toggle('on', k === i));
      fill.style.width = `calc(${(i / (stages.length - 1)) * 100}% )`;
      lab.textContent = (i === p.stage ? 'Now · ' : 'Replay · ') + stages[i].n;
    }
    fill.style.width = `${(p.stage / (stages.length - 1)) * 100}%`; ticks[Math.min(6, p.stage)].classList.add('on');
    ticks.forEach(t => t.onclick = () => { stopPlay(); setShown(+t.dataset.i); });
    function stopPlay() { if (playT) { clearInterval(playT); playT = null; $('#play').classList.remove('on'); } }
    $('#play').onclick = () => {
      if (playT) { stopPlay(); return; }
      $('#play').classList.add('on'); let i = 0; setShown(0, true);
      playT = setInterval(() => { i++; if (i > p.stage) { stopPlay(); return; } setShown(i); }, 1300);
    };
    disp.push({ dispose() { stopPlay(); hidePop(); } });
  }
  function anchorClick(p, a) {
    hidePop();
    if (a.kind === 'cam') { location.hash = 'cameras'; return; }
    if (a.kind === 'board') { boardDrawer(p); return; }
    if (a.kind === 'yard') { weighDrawer(p); return; }
    const chain = holdChain(p); const h = chain.find(x => x.stage === a.ref) || chain.find(x => x.idx === p.stage);
    if (h && h.last && h.last.status === 'due') signOff(h.last); else if (h) requestInspection(p, h.idx);
  }
  function requestInspection(p, idx) {
    const st = BC_STAGES[p.kind][idx]; const eng = S.engineers.find(e => p.region === 'Ashanti' ? /Ofori/.test(e.name) : /Boateng|Asante/.test(e.name)) || S.engineers[0];
    openDrawer('Request inspection', `
      <div><div style="font-weight:500">${esc(st.n)}</div><div class="hint">${esc(p.id)} · ${esc(p.name)}</div></div>
      <p class="note" style="margin:0">${esc(st.d)}</p>
      <div class="form"><label class="f">Ready from <input class="inp" type="date" id="rqD" value="2026-11-23"></label>
        <label class="f">Panel engineer <select class="inp" id="rqE">${S.engineers.map(e => `<option ${e === eng ? 'selected' : ''}>${esc(e.name)} · ${esc(e.licence)} · ${e.days} d average</option>`).join('')}</select></label>
        <label class="f full">Note for the engineer <textarea class="inp" id="rqN" rows="3" placeholder="What is ready, access, contact on site"></textarea></label></div>
      <div class="hint">The site gets a WhatsApp reminder the day before. The stage money stays in SiteTrust until the engineer certifies it.</div>
      <div class="tools"><button class="btn primary" type="button" id="rqGo">Send request</button></div>`, body => {
      $('#rqGo', body).onclick = () => {
        const id = 'HP-' + (1040 + S.inspections.length);
        S.inspections.push({ id, proj: p.id, stage: st.n, part: st.n, status: 'due', date: $('#rqD', body).value, inspector: '', licence: '', note: $('#rqN', body).value || 'Requested from the site record.' });
        S.events.unshift({ t: new Date().toISOString().slice(11, 16), proj: p.id, kind: 'hold', text: `Inspection requested for ${st.n}.` });
        save(); closeDrawer(); render(); toast('Inspection requested. ' + id);
      };
    });
  }
  function weighDrawer(p) {
    const list = S.weighs.filter(x => x.proj === p.id);
    openDrawer('Rebar weigh check', `
      <p class="note" style="margin:0">Cut or mark one metre of bar, hang it on a hook scale and enter the reading. BuildCheck works out the true diameter from the mass and compares it with the standard.</p>
      <div class="form"><label class="f">Bar on the drawing <select class="inp" id="wB">${Object.keys(BC_REBAR).map(k => `<option value="${k}" ${k === '16' ? 'selected' : ''}>Y${k}</option>`).join('')}</select></label>
        <label class="f">Mass of 1.000 m (kg) <input class="inp mono" id="wK" type="number" step="0.001" min="0" value="1.540"></label>
        <label class="f full">Marks rolled on the bar <input class="inp" id="wM" placeholder="e.g. TSL 16 B500B"></label></div>
      <div class="wres" id="wR"></div>
      <div class="tools"><button class="btn primary" type="button" id="wS">Save weigh check</button></div>
      ${list.length ? `<h3 class="dh">Earlier on this site</h3>${list.map(x => { const k = weighCalc(x); return `<div class="wrow"><span class="mono">Y${x.bar} · ${fmtDate(x.date)}</span><span class="mono">${x.kg.toFixed(3)} kg/m</span><span class="st ${k.ok ? 'ok' : 'bad'}">${k.dev > 0 ? '+' : ''}${k.dev.toFixed(1)}%</span></div>`; }).join('')}` : ''}
      <div class="hint">Mass per metre from BS 4449. Ghana's GS 788 table and tolerance must be confirmed with GSA before this check is used for sign-off.</div>`, body => {
      const upd = () => { const x = { bar: +$('#wB', body).value, kg: +$('#wK', body).value || 0 }; const k = weighCalc(x);
        $('#wR', body).innerHTML = `<div class="big mono">${k.d.toFixed(1)}<small> mm</small></div><div>True diameter from mass. Standard Y${x.bar} weighs <span class="mono">${k.std.toFixed(3)}</span> kg per metre.</div><div class="st ${k.ok ? 'ok' : 'bad'}">${k.dev > 0 ? '+' : ''}${k.dev.toFixed(1)}% ${k.ok ? 'within the ±4.5% limit' : 'outside the ±4.5% limit. Undersized bar, hold it.'}</div>`; };
      ['wB', 'wK'].forEach(id => $('#' + id, body).oninput = upd); upd();
      $('#wS', body).onclick = () => { const x = { id: 'WG-' + (330 + S.weighs.length), proj: p.id, batch: '', bar: +$('#wB', body).value, kg: +$('#wK', body).value, by: 'You', date: '2026-11-20', marks: $('#wM', body).value || 'Not recorded' }; S.weighs.unshift(x); save(); closeDrawer(); render(); toast('Weigh check saved'); };
    });
  }
  function boardDrawer(p) {
    const c = certCount(p), lastS = S.inspections.filter(i => i.proj === p.id && i.inspector).sort((x, y) => y.date.localeCompare(x.date))[0];
    openDrawer('QR site board', `
      <div class="phone"><div class="ph-top"><b>BuildCheck</b><span>Site record</span></div>
        <div class="ph-img">${snapImg(p, 'hero', 520, 300)}</div>
        <div class="ph-body"><div class="pc-t">${esc(p.name)}</div><div class="hint">${esc(p.town)} · Permit ${esc(p.permit || 'AMA/BP/2026/0' + (300 + p.value % 97))}</div>
          <div class="ph-cert"><span class="mono">${c.done} of ${c.total}</span> structural stages certified</div>
          ${c.chain.map(h => `<div class="ph-row ${h.state}"><i></i><span>${esc(h.stage)}</span><span class="mono">${h.signed ? fmtDate(h.signed.date) : stTxt[h.state]}</span></div>`).join('')}
          <dl class="mini"><dt>Last inspection</dt><dd>${lastS ? fmtDate(lastS.date) : 'None yet'}</dd><dt>Engineer</dt><dd>${lastS ? esc(lastS.inspector) + ' · ' + esc(lastS.licence) : '·'}</dd></dl>
          <button class="btn" type="button" style="width:100%">Report a problem at this site</button></div></div>
      <div class="label-card"><div class="qr">${qrSvg('https://buildcheck.app/s/' + p.id)}</div><div><div class="mono" style="font-size:16px">${esc(p.id)}</div><div class="hint">Print this code on the board at the gate. Anyone who scans it sees the page above. Shown only where the owner agrees.</div></div></div>`);
  }

  // ---------- structural checks ----------
  function viewChecks(w) {
    const R = { green: ['ok', 'Safe'], amber: ['warn', 'Safe after repairs'], red: ['bad', 'Do not occupy'], booked: ['mute', 'Booked'] };
    w.innerHTML = `
    <div class="grid g-2-1">
      <section class="panel"><div class="ph"><h2>Structural checks</h2><span class="sub">Existing and unfinished buildings, one-off visit and report</span><div class="spacer"></div><button class="btn primary sm" type="button" id="bk">${ICON.plus} Book a check</button></div>
        <div class="checks">${S.checks.map(x => `<div class="chk"><span class="rate ${R[x.rating][0]}">${R[x.rating][1]}</span>
          <div><div class="pc-t">${esc(x.addr)}</div><div class="hint">${esc(x.kind)} · ${x.storeys} storeys · for ${esc(x.for)} · ${fmtDate(x.date)}</div><p>${esc(x.findings)}</p>
          ${x.engineer ? `<div class="sig"><b>${esc(x.engineer)}</b><span class="mono">${esc(x.licence)}</span></div>` : ''}</div>
          <div class="mono num">GH₵ ${x.price.toLocaleString()}</div></div>`).join('')}</div></section>
      <section class="panel"><div class="ph"><h2>Engineer panel</h2><span class="sub">Licence checked, paid per inspection</span></div>
        <div class="feed">${S.engineers.map(e => `<div class="ev" style="grid-template-columns:minmax(0,1fr) auto"><div><div>${esc(e.name)}</div><div class="who"><span class="mono">${esc(e.licence)}</span> · ${esc(e.area)}</div></div><div class="mono" style="text-align:right">${e.jobs} jobs<div class="who">${e.days} d to inspect</div></div></div>`).join('')}</div>
        <div class="pb note">The first panel is 5 to 8 engineers from the sponsor's network. Each signs in their own name and carries their own cover. Names here are examples.</div></section>
    </div>`;
    $('#bk').onclick = () => openDrawer('Book a structural check', `
      <div class="form"><label class="f full">Building address <input class="inp" id="cA" placeholder="Street, town"></label>
      <label class="f">Type <select class="inp" id="cK"><option>Existing building</option><option>Unfinished building</option></select></label>
      <label class="f">Storeys <input class="inp" id="cS" type="number" min="1" value="2"></label>
      <label class="f full">Who it is for <select class="inp" id="cF"><option>Owner</option><option>Buyer before purchase</option><option>Bank pre-disbursement</option><option>School board</option><option>Church building committee</option><option>Landlord or hostel</option></select></label></div>
      <div class="hint">A panel engineer visits, checks visually and with non-destructive tests, and issues a rating with a written report.</div>
      <div class="tools"><button class="btn primary" type="button" id="cGo">Book</button></div>`, body => {
      $('#cGo', body).onclick = () => { S.checks.unshift({ id: 'SC-' + (110 + S.checks.length), addr: $('#cA', body).value || 'Address not given', kind: $('#cK', body).value, storeys: +$('#cS', body).value || 1, for: $('#cF', body).value, engineer: '', licence: '', date: '2026-11-25', rating: 'booked', price: 3000 + 400 * (+$('#cS', body).value || 1), findings: 'Booked.' }); save(); closeDrawer(); render(); toast('Structural check booked'); };
    });
  }

  // ---------- command palette ----------
  const pal = document.createElement('div'); pal.className = 'pal'; pal.hidden = true;
  pal.innerHTML = '<div class="pal-box" role="dialog" aria-label="Search"><input class="pal-in" id="palIn" placeholder="Jump to a site, screen or action" autocomplete="off"><div class="pal-list" id="palList" role="listbox"></div></div>';
  document.body.appendChild(pal);
  let palSel = 0, palItems = [];
  function palAll() {
    const p = cur();
    return [
      ...S.projects.map(x => ({ g: 'Sites', t: x.name, s: x.id + ' · ' + x.town, run: () => { S.sel = x.id; save(); fillProjSel(); location.hash = 'overview'; render(); } })),
      ...VIEWS.map(([k, n]) => ({ g: 'Screens', t: TITLES[k], s: n, run: () => { location.hash = k; } })),
      { g: 'Actions', t: 'Weigh a rebar delivery', s: p.id, run: () => weighDrawer(p) },
      { g: 'Actions', t: 'Open the QR site board', s: p.id, run: () => boardDrawer(p) },
      { g: 'Actions', t: 'Book a structural check', s: 'Existing or unfinished building', run: () => { location.hash = 'checks'; setTimeout(() => $('#bk') && $('#bk').click(), 50); } },
      { g: 'Actions', t: 'Record a delivery', s: p.id, run: () => newBatch(p) },
      ...S.inspections.filter(i => i.status === 'due').map(i => ({ g: 'Actions', t: 'Sign off ' + i.part, s: i.proj + ' · ' + i.stage, run: () => signOff(i) }))
    ];
  }
  function palDraw() {
    const q = $('#palIn').value.trim().toLowerCase();
    palItems = palAll().filter(x => !q || (x.t + ' ' + x.s + ' ' + x.g).toLowerCase().includes(q)).slice(0, 14);
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1)); let g = '';
    $('#palList').innerHTML = palItems.map((x, i) => (x.g !== g ? `<div class="pal-g">${g = x.g}</div>` : '') + `<button type="button" class="pal-i ${i === palSel ? 'on' : ''}" data-i="${i}" role="option" aria-selected="${i === palSel}"><span>${esc(x.t)}</span><span class="hint">${esc(x.s)}</span></button>`).join('') || '<div class="empty">Nothing matches</div>';
    $('#palList').querySelectorAll('.pal-i').forEach(b => { b.onclick = () => palRun(+b.dataset.i); b.onmouseenter = () => { palSel = +b.dataset.i; $('#palList').querySelectorAll('.pal-i').forEach(x => x.classList.toggle('on', x === b)); }; });
  }
  function palOpen() { pal.hidden = false; $('#palIn').value = ''; palSel = 0; palDraw(); $('#palIn').focus(); }
  function palClose() { pal.hidden = true; }
  function palRun(i) { const x = palItems[i]; palClose(); x && x.run(); }
  pal.addEventListener('click', e => { if (e.target === pal) palClose(); });
  $('#palIn').addEventListener('input', () => { palSel = 0; palDraw(); });
  $('#palIn').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { palSel = Math.min(palItems.length - 1, palSel + 1); palDraw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { palSel = Math.max(0, palSel - 1); palDraw(); e.preventDefault(); }
    else if (e.key === 'Enter') { palRun(palSel); e.preventDefault(); }
    else if (e.key === 'Escape') palClose();
  });
  document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? palOpen() : palClose(); } });
  const sb = $('#searchBtn'); if (sb) sb.onclick = palOpen;

  // ---------- views ----------
  function kpi(lab, v, s, note, sp, c) {
    return `<div class="kpi"><span class="lab">${lab}</span><span class="val">${v}${s ? `<small>${s}</small>` : ''}</span><span class="note">${note}</span></div>`;
  }
  function mapSvg() {
    const B = [[-3.1, 5.1], [-2.0, 4.75], [-1.0, 5.15], [0.0, 5.6], [0.7, 5.85], [1.2, 6.1], [0.65, 6.9], [0.55, 7.5], [0.6, 8.3], [0.35, 9.0], [0.5, 10.0], [0.0, 10.6], [0.1, 11.1], [-0.6, 11.1], [-1.5, 11.0], [-2.8, 11.0], [-2.85, 10.4], [-2.9, 9.6], [-2.6, 8.2], [-3.0, 7.4], [-3.2, 6.5], [-3.0, 5.5]];
    const X = lo => (lo + 3.4) / 4.8 * 240 + 20, Y = la => (11.4 - la) / 6.9 * 330 + 10;
    const path = 'M' + B.map(([a, b]) => X(a).toFixed(1) + ' ' + Y(b).toFixed(1)).join('L') + 'Z';
    return `<svg viewBox="0 0 280 350" role="img" aria-label="Map of project sites in Ghana">
      <path d="${path}" style="fill:var(--panel-2);stroke:var(--line-2)" stroke-width="1.5"/>
      ${S.projects.map(p => { const c = p.quietDays >= 30 ? 'var(--bad)' : p.id === S.sel ? 'var(--steel)' : 'var(--muted)'; const x = X(p.lon), y = Y(p.lat); const right = x < 150;
        return `<g data-pin="${p.id}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="11" style="fill:${c}" opacity=".16"/><circle cx="${x}" cy="${y}" r="4.5" style="fill:${c}"/><text x="${right ? x + 9 : x - 9}" y="${y + 4}" text-anchor="${right ? 'start' : 'end'}" style="fill:var(--fg-2)" font-size="10.5" font-family="Geist Mono, monospace">${esc(p.id)}</text></g>`; }).join('')}
    </svg>`;
  }
  function mountTwin(el, p) {
    const hud = $('#twHud'), tip = $('#twTip'), sub = $('#twSub');
    if (sub) sub.textContent = `${p.id} · ${p.name}`;
    if (hud) hud.innerHTML = `<span class="chip">${ICON[p.kind].replace('<svg', '<svg width="14" height="14"')} ${p.kind === 'road' ? p.lengthKm + ' km road' : p.floors + ' storeys'}</span><span class="chip">Stage ${Math.min(7, p.stage + 1)} of 7 · ${esc(BC_STAGES[p.kind][Math.min(6, p.stage)].n)}</span>`;
    const t = BCTwin.mount(el, p, { onPick: info => {
      if (!tip) return;
      if (!info) { tip.hidden = true; return; }
      tip.hidden = false;
      const st = { done: '<span class="pill p-ok">Built and checked</span>', now: '<span class="pill p-info">In progress</span>', next: '<span class="pill p-mute">Not started</span>', bad: '<span class="pill p-bad">Failed test</span>' }[info.state] || '';
      tip.innerHTML = `<b>${esc(info.part)}</b><div class="hint">${esc(info.stage)}</div><div class="mt">${st} ${info.hold ? '<span class="hold">Hold point</span>' : ''}</div><div class="mt" style="color:var(--fg-2)">${esc(info.desc)}</div>`;
    } });
    disp.push(t);
  }

  function viewSite(w) {
    const p = cur(), stages = BC_STAGES[p.kind];
    const ins = S.inspections.filter(i => i.proj === p.id).sort((a, b) => b.date.localeCompare(a.date));
    const bat = S.batches.filter(b => b.proj === p.id);
    w.innerHTML = `
    <div class="panel strip">
      ${tile('Progress', progress(p) + '%', BC_STAGES[p.kind][Math.min(6, p.stage)].n)}
      ${tile('Contract value', money(p.value), esc(p.client))}
      ${tile('Programme', fmtDate(p.start) + ' to ' + fmtDate(p.due), new Date(p.due).getFullYear())}
      ${tile('Crew today', p.crew || 0, p.cams.length ? p.cams.length + ' camera' + (p.cams.length > 1 ? 's' : '') : 'No camera')}
      ${tile('Hold points passed', ins.filter(i => i.status === 'passed').length + ' of ' + (ins.length), ins.some(i => i.status === 'failed') ? '1 failed, retest booked' : 'No failures')}
      ${tile('Last activity', p.quietDays ? p.quietDays + ' days ago' : 'Today', p.quietDays >= 30 ? 'Stall flag raised' : p.quietDays >= 14 ? 'Quiet site' : 'Active')}
    </div>
    <div class="grid g-2-1">
      <section class="panel"><div class="ph"><h2>${esc(p.name)}</h2><span class="sub">${esc(p.town)}</span><div class="spacer"></div>${health(p)}</div>
        <div class="twin" id="twin" style="height:500px"><div class="hud" id="twHud"></div><div class="legend">
          <span><i style="background:#8a9aa8"></i>Built and checked</span><span><i style="background:#5DB6C8"></i>In progress</span><span><i style="background:#2D4152"></i>Not started</span>${p.kind === 'road' ? '<span><i style="background:#E0584D"></i>Failed test</span>' : ''}</div><div class="tip" id="twTip">Tap any part of the model to see its stage and checks.</div></div></section>
      <section class="panel"><div class="ph"><h2>Stage plan</h2><span class="sub">${stages.filter(s => s.hold).length} hold points</span></div>
        <div class="stages">${stages.map((s, i) => `<div class="stage ${i < p.stage ? 'done' : i === p.stage ? 'now' : ''}"><span class="mk">${i < p.stage ? '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg>' : i + 1}</span><div><div class="nm">${esc(s.n)}</div><div class="ds">${esc(s.d)}</div></div><div>${s.hold ? '<span class="hold">Hold</span>' : ''}</div></div>`).join('')}</div></section>
    </div>
    <div class="grid g-1-1">
      <section class="panel"><div class="ph"><h2>Inspections</h2><div class="spacer"></div><a class="btn sm ghost" href="#inspections">Sign off</a></div>
        <div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Part</th><th>Inspector</th><th>Result</th></tr></thead><tbody>
        ${ins.map(i => `<tr><td class="mono">${fmtDate(i.date)}</td><td>${esc(i.part)}<div class="hint">${esc(i.stage)}</div></td><td>${esc(i.inspector || '·')}<div class="hint">${esc(i.licence)}</div></td><td>${statusPill(i.status)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">No inspections yet</td></tr>'}
        </tbody></table></div></section>
      <section class="panel"><div class="ph"><h2>Materials on this site</h2><div class="spacer"></div><a class="btn sm ghost" href="#materials">All batches</a></div>
        <div class="tbl-wrap"><table><thead><tr><th>Batch</th><th>Material</th><th class="num">Delivered</th><th class="num">Counted</th><th>Test</th></tr></thead><tbody>
        ${bat.map(b => `<tr><td class="mono">${b.id}</td><td>${esc(b.mat)}</td><td class="mono">${b.qty.toLocaleString()} ${b.unit}</td><td class="mono">${b.counted == null ? '·' : b.counted < b.qty ? `<span class="down">${b.counted.toLocaleString()}</span>` : b.counted.toLocaleString()}</td><td>${resPill(b.result)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No batches yet</td></tr>'}
        </tbody></table></div></section>
    </div>`;
    mountTwin($('#twin'), p);
  }
  function tile(lab, v, note) { return `<div class="kpi"><span class="lab">${lab}</span><span class="val">${v}</span><span class="note">${note}</span></div>`; }

  function viewCameras(w) {
    const p = cur();
    const hasCam = p.cams.length > 0;
    w.innerHTML = `
    <div class="grid g-2-1">
      <section class="panel"><div class="ph"><h2>${hasCam ? esc(p.cams[0].name) : 'No camera on this site'}</h2><span class="pill p-mute">Demo feed, simulated</span><div class="spacer"></div>
          <div class="seg" role="group" aria-label="Overlay"><button type="button" aria-pressed="false" id="heatBtn">Heatmap</button><button type="button" aria-pressed="true" id="boxBtn" disabled>Tracking</button></div></div>
        <div class="cam" id="simCam"><canvas id="simCv"></canvas><div class="osd"><span class="rec">REC</span><span>${esc(p.id)} · CAM ${hasCam ? p.cams[0].id : '-'}</span></div><div class="osd-r" id="simClock"></div>
          <div class="note">This is a simulated feed showing what a pole camera produces. Load real footage below to run the detector.</div></div>
        <div class="statrow"><div><div class="lab">People in view</div><div class="v" id="sPeople">0</div></div><div><div class="lab">Working</div><div class="v up" id="sActive">0</div></div><div><div class="lab">Idle</div><div class="v" style="color:var(--idle)" id="sIdle">0</div></div><div><div class="lab">Machines working</div><div class="v" id="sMach">0</div></div></div>
      </section>
      <section class="panel"><div class="ph"><h2>Zones</h2><span class="sub">Working and idle, live</span></div>
        <div class="zones" id="zones"></div>
        <div class="ph" style="border-top:1px solid var(--line)"><h2>Idle longest</h2><span class="sub">Counted by zone, no faces kept</span></div>
        <div class="feed" id="idleList"></div>
      </section>
    </div>
    <div class="grid g-1-1">
      <section class="panel"><div class="ph"><h2>Crew through the day</h2><span class="sub">People in view each hour</span><div class="spacer"></div><span class="chip"><i style="width:9px;height:9px;background:var(--ok);border-radius:2px;display:inline-block"></i>Working</span><span class="chip"><i style="width:9px;height:9px;background:var(--idle);border-radius:2px;display:inline-block"></i>Idle</span></div>
        <div class="pb"><canvas id="hourCv" style="width:100%;height:220px;display:block"></canvas></div></section>
      <section class="panel"><div class="ph"><h2>How the camera decides</h2></div><div class="pb" style="display:flex;flex-direction:column;gap:10px;color:var(--fg-2)">
        <p style="margin:0">Each person and machine gets a box and an ID number. A person counts as working when their box moves, or the picture inside it changes, over a 3 second window. If neither happens they count as idle, and the idle timer starts.</p>
        <p style="margin:0">The camera reports counts by zone and by hour. It does not recognise faces or names. Faces are blurred on screen and nothing identifying is stored, in line with Ghana's Data Protection Act, 2012 (Act 843).</p>
        <p style="margin:0">Use it to plan crews and spot stoppages, not to discipline individuals. A person on a break in the shade is idle by design.</p>
      </div></section>
    </div>
    <section class="panel"><div class="ph"><h2>Analyse your own footage</h2><span class="sub">Runs in this browser. Nothing is uploaded anywhere.</span><div class="spacer"></div>
        <label class="check" style="padding:0"><input type="checkbox" id="blurChk" checked> Blur faces</label></div>
      <div class="pb"><div class="split">
        <div style="flex:2 1 420px">
          <div class="cam free" id="anCam" hidden><div class="osd"><span>FOOTAGE · DETECTOR</span></div></div>
          <div class="drop" id="anDrop">${ICON.upload.replace('<svg', '<svg width="28" height="28"')}<div><b>Drop a site video or photo here</b></div><div class="hint">MP4 from a phone or CCTV export works best. A view from height, with people at least 40 pixels tall, gives the best counts.</div>
            <label class="btn primary">Choose file<input type="file" id="anFile" accept="video/*,image/*" hidden></label></div>
        </div>
        <div style="flex:1 1 260px;display:flex;flex-direction:column;gap:12px">
          <div class="hint" id="anStatus">The detector is an open model (COCO-SSD, MobileNet v2) that finds people, trucks and cars. It loads the first time you choose a file.</div>
          <dl class="kv" id="anStats"><dt>People now</dt><dd class="mono">·</dd><dt>Working</dt><dd class="mono">·</dd><dt>Idle</dt><dd class="mono">·</dd><dt>Machines and vehicles</dt><dd class="mono">·</dd><dt>Different people seen</dt><dd class="mono">·</dd><dt>Working time</dt><dd class="mono">·</dd><dt>Idle time</dt><dd class="mono">·</dd></dl>
          <label class="f">Detection confidence <input type="range" id="anScore" min="0.3" max="0.8" step="0.05" value="0.45"></label>
          <div class="tools"><button class="btn sm" type="button" id="anPause" disabled>Pause</button><label class="btn sm">Another file<input type="file" id="anFile2" accept="video/*,image/*" hidden></label></div>
        </div>
      </div></div>
    </section>
    <section class="panel"><div class="ph"><h2>Count and size from a photo</h2><span class="sub">Rods, bags, blocks</span><div class="spacer"></div>
        <div class="seg" role="group" aria-label="Tool"><button type="button" data-m="rods" aria-pressed="true">Rod bundle</button><button type="button" data-m="tap" aria-pressed="false">Bags and blocks</button><button type="button" data-m="size" aria-pressed="false">Rod size</button></div></div>
      <div class="pb"><div class="split">
        <div style="flex:2 1 420px"><div class="counter" id="ctWrap"></div></div>
        <div style="flex:1 1 260px;display:flex;flex-direction:column;gap:12px" id="ctSide"></div>
      </div></div>
    </section>`;

    // simulated feed
    const cv = $('#simCv');
    if (hasCam) {
      const sim = BCCam.SiteSim(cv, p, st => {
        $('#sPeople').textContent = st.people; $('#sActive').textContent = st.active; $('#sIdle').textContent = st.idle; $('#sMach').textContent = st.machinesWorking + ' / ' + st.machines;
        $('#zones').innerHTML = st.zones.map(z => { const t = z.active + z.idle || 0; return `<div class="zone"><div>${esc(z.n)}</div><div class="stack" title="${z.active} working, ${z.idle} idle">${t ? `<i style="width:${z.active / Math.max(t, 1) * 100}%;background:var(--ok)"></i><i style="width:${z.idle / Math.max(t, 1) * 100}%;background:var(--idle)"></i>` : ''}</div><div class="mono" style="text-align:right">${z.active}<span class="hint">/${t}</span></div></div>`; }).join('');
        $('#idleList').innerHTML = st.idleList.slice(0, 4).map(i => `<div class="ev"><time>#${i.id}</time><div><div>Idle ${BCCam.mmss(i.idleFor)} min</div><div class="who">${esc(i.zone)}</div></div></div>`).join('') || '<div class="empty">Everyone in view is working.</div>';
        const d = new Date(); $('#simClock').textContent = d.toISOString().slice(0, 10) + ' ' + d.toISOString().slice(11, 19) + ' GMT';
      });
      disp.push(sim);
      $('#heatBtn').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); sim.setHeat(on); };
    } else {
      $('#simCam').innerHTML = '<div class="empty" style="position:absolute;inset:0;display:grid;place-items:center">No camera is fitted on this site. Add one in site settings, or load footage below.</div>';
    }
    hourChart($('#hourCv'), p);

    // analyser
    let an = null; const stEl = $('#anStatus');
    const status = m => stEl.textContent = m;
    async function onFile(f) {
      if (!f) return;
      $('#anDrop').hidden = true; $('#anCam').hidden = false;
      if (!an) { an = BCCam.Analyzer($('#anCam'), st => {
        const dd = $('#anStats').querySelectorAll('dd');
        const v = [st.people, st.active ?? 'needs video', st.idle ?? 'needs video', st.machines, st.unique, st.activeMin != null ? st.activeMin.toFixed(1) + ' person-min' : '·', st.idleMin != null ? st.idleMin.toFixed(1) + ' person-min' : '·'];
        dd.forEach((d, i) => d.textContent = v[i]);
      }, status); disp.push(an); an.setBlur($('#blurChk').checked); }
      try { await an.loadFile(f); $('#anPause').disabled = !f.type.startsWith('video'); } catch (e) { status(e.message || 'Could not analyse this file.'); }
    }
    $('#anFile').onchange = e => onFile(e.target.files[0]);
    $('#anFile2').onchange = e => onFile(e.target.files[0]);
    $('#anPause').onclick = e => { if (!an) return; const paused = an.pause(); e.currentTarget.textContent = paused ? 'Play' : 'Pause'; };
    $('#blurChk').onchange = e => an && an.setBlur(e.target.checked);
    $('#anScore').oninput = e => an && an.setScore(+e.target.value);
    const drop = $('#anDrop');
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); onFile(e.dataTransfer.files[0]); });

    // counter
    let mode = 'rods', last = {};
    const side = $('#ctSide');
    const batchOpts = S.batches.filter(b => b.proj === p.id && b.counted !== undefined && ['bars', 'bags', 'blocks'].includes(b.unit));
    function drawSide() {
      if (mode === 'size') {
        const r = last.result;
        side.innerHTML = `<div><div class="lab hint" style="text-transform:uppercase;letter-spacing:.08em">Bar diameter</div><div class="big">${r ? r.near + '<small style="font-size:20px"> mm</small>' : '·'}</div><div class="hint">${r ? 'Measured ' + r.mm.toFixed(1) + ' mm, nearest standard size Y' + r.near : ''}</div></div>
          <ol style="margin:0;padding-left:18px;color:var(--fg-2);display:flex;flex-direction:column;gap:6px">
            <li ${last.step >= 2 ? 'style="color:var(--muted)"' : ''}>Tap both ends of the long edge of a bank card held next to the bars (85.6 mm).</li>
            <li ${last.step >= 4 ? 'style="color:var(--muted)"' : ''}>Tap both edges of one bar end, straight across.</li></ol>
          <div class="hint">Hold the card flat at the same distance as the bar ends. Ribs add about 1 mm, so the tool rounds to the nearest standard size.</div>
          <div class="tools"><label class="btn sm">Use my photo<input type="file" accept="image/*" hidden id="ctFile"></label><button class="btn sm ghost" type="button" id="ctClear">Start again</button></div>`;
      } else {
        const short = n => { const b = batchOpts.find(x => x.id === ($('#ctBatch') || {}).value); return b ? n - b.qty : null; };
        side.innerHTML = `<div><div class="lab hint" style="text-transform:uppercase;letter-spacing:.08em">${mode === 'rods' ? 'Bar ends counted' : 'Items counted'}</div><div class="big">${last.count || 0}</div>
            <div class="hint">${mode === 'rods' ? `${last.auto || 0} found automatically, ${last.manual || 0} added by hand` : 'Tap each bag or block to count it. Tap again to remove.'}${last.isTest && mode === 'rods' ? `. Test image holds ${last.trueCount}.` : ''}</div></div>
          ${mode === 'rods' ? `<label class="f">Sensitivity <input type="range" id="ctSens" min="0" max="1" step="0.05" value="0.5"></label><label class="f">Bar size in photo <input type="range" id="ctScale" min="6" max="40" step="1" value="15"></label>` :
            `<div class="form"><label class="f">Rows <input class="inp" id="stR" type="number" min="0" value="10"></label><label class="f">Columns <input class="inp" id="stC" type="number" min="0" value="6"></label><label class="f">Layers <input class="inp" id="stL" type="number" min="0" value="5"></label><label class="f">Stack total <output class="inp mono" id="stT">300</output></label></div><div class="hint">For neat stacks, count rows and columns on the face and layers on the side.</div>`}
          <label class="f">Compare with delivery <select class="inp" id="ctBatch"><option value="">Choose a batch</option>${batchOpts.map(b => `<option value="${b.id}">${b.id} · ${esc(b.mat)} · ${b.qty} ${b.unit}</option>`).join('')}</select></label>
          <div id="ctVar" class="hint"></div>
          <div class="tools"><button class="btn sm primary" type="button" id="ctSave">Save count to batch</button><label class="btn sm">Use my photo<input type="file" accept="image/*" hidden id="ctFile"></label><button class="btn sm ghost" type="button" id="ctClear">Clear marks</button></div>
          <div class="hint">Automatic counts are estimates. Check the circles and tap to fix any the tool missed or doubled before saving.</div>`;
        const upd = () => { const sel = $('#ctBatch').value; const b = batchOpts.find(x => x.id === sel); const n = currentCount(); $('#ctVar').innerHTML = b ? (n === b.qty ? `<span class="pill p-ok">Matches delivery note</span>` : `<span class="pill ${n < b.qty ? 'p-bad' : 'p-warn'}">${n - b.qty > 0 ? '+' : ''}${n - b.qty} against ${b.qty} on the note</span>`) : ''; };
        $('#ctBatch').onchange = upd;
        if (mode === 'rods') { $('#ctSens').oninput = e => ct.setSens(+e.target.value); $('#ctScale').oninput = e => ct.setScale(+e.target.value); }
        else ['stR', 'stC', 'stL'].forEach(id => $('#' + id).oninput = () => { $('#stT').textContent = (+$('#stR').value) * (+$('#stC').value) * (+$('#stL').value); upd(); });
        $('#ctSave').onclick = () => { const b = S.batches.find(x => x.id === $('#ctBatch').value); if (!b) { toast('Choose a batch to save the count to.'); return; } b.counted = currentCount(); save(); toast(`Saved ${b.counted} to ${b.id}`); upd(); };
        upd();
      }
      $('#ctFile').onchange = e => e.target.files[0] && ct.load(e.target.files[0]);
      $('#ctClear').onclick = () => ct.clear();
    }
    function currentCount() { if (mode === 'tap' && !(last.count) && $('#stT')) return +$('#stT').textContent; return last.count || 0; }
    const ct = BCCam.Counter($('#ctWrap'), st => {
      const prevMode = last.mode; last = st;
      if (prevMode !== st.mode || !$('#ctClear')) drawSide();
      else if (st.mode === 'size') drawSide();
      else { const big = side.querySelector('.big'); if (big) big.textContent = st.count; const hint = side.querySelector('.big + .hint'); if (hint && st.mode === 'rods') hint.textContent = `${st.auto} found automatically, ${st.manual} added by hand${st.isTest ? `. Test image holds ${st.trueCount}.` : ''}`; const b = $('#ctBatch'); b && b.onchange && b.onchange(); }
    });
    w.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { w.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', x === b)); mode = b.dataset.m; ct.setMode(mode); });
  }

  function hourChart(cv, p) {
    const dpr = Math.min(2, devicePixelRatio || 1); const W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const hours = []; let s = p.id.length * 31 + (p.crew || 0);
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const nowH = Math.max(7, Math.min(17, new Date().getUTCHours()));
    for (let h = 6; h <= 18; h++) {
      const shape = h < 7 ? 0.25 : h === 12 ? 0.55 : h > 16 ? 0.5 : 1;
      const tot = h > nowH ? 0 : Math.round((p.crew || 0) * shape * (0.85 + rnd() * 0.2));
      const idle = h === 12 ? Math.round(tot * 0.7) : Math.round(tot * (0.08 + rnd() * 0.12));
      hours.push({ h, work: tot - idle, idle, future: h > nowH });
    }
    const pad = { l: 30, r: 8, t: 8, b: 22 }, cw = W - pad.l - pad.r, ch = H - pad.t - pad.b;
    const max = Math.max(5, Math.ceil(Math.max(...hours.map(x => x.work + x.idle)) / 5) * 5);
    const T = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); const cMuted = T('--muted'), cLine = T('--line'), cOk = T('--ok'), cIdle = T('--idle'), cLine2 = T('--line-2');
    g.font = '11px Geist Mono, monospace'; g.fillStyle = cMuted; g.strokeStyle = cLine; g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const v = max * i / 4, y = pad.t + ch - ch * i / 4; g.beginPath(); g.moveTo(pad.l, y + .5); g.lineTo(W - pad.r, y + .5); g.stroke(); g.textAlign = 'right'; g.fillText(Math.round(v), pad.l - 6, y + 4); }
    const bw = cw / hours.length;
    hours.forEach((x, i) => {
      const X = pad.l + i * bw + bw * 0.18, w = bw * 0.64;
      const hw = ch * x.work / max, hi = ch * x.idle / max;
      if (x.future) { g.strokeStyle = cLine2; g.setLineDash([3, 3]); g.strokeRect(X, pad.t + ch - 6, w, 6); g.setLineDash([]); }
      g.fillStyle = cOk; g.fillRect(X, pad.t + ch - hw, w, hw);
      g.fillStyle = cIdle; g.fillRect(X, pad.t + ch - hw - hi, w, hi);
      g.fillStyle = cMuted; g.textAlign = 'center'; if (i % 2 === 0) g.fillText(String(x.h).padStart(2, '0'), X + w / 2, H - 6);
    });
  }

  function viewMaterials(w) {
    const p = cur(); let filter = S.matFilter || 'all';
    function rows() {
      const list = S.batches.filter(b => filter === 'all' || b.proj === filter).sort((a, b) => b.date.localeCompare(a.date));
      return list.map(b => `<tr class="click" data-b="${b.id}"><td class="mono">${b.id}</td><td>${esc(b.mat)}<div class="hint">${esc(b.supplier)} · ${esc(b.ref)}</div></td><td class="mono">${esc(b.proj)}</td><td class="mono">${fmtDate(b.date)}</td><td class="mono">${b.qty.toLocaleString()} ${b.unit}</td><td class="mono">${b.counted == null ? '·' : b.counted < b.qty ? `<span class="down">${b.counted.toLocaleString()} (${b.counted - b.qty})</span>` : b.counted.toLocaleString()}</td><td>${esc(b.test)}${b.value ? `<div class="hint">${esc(b.value)}</div>` : ''}</td><td>${resPill(b.result)}</td></tr>`).join('');
    }
    const byMat = {}; S.batches.forEach(b => { const k = b.mat.split(/[ ,]/)[0]; byMat[k] = byMat[k] || { pass: 0, fail: 0, pending: 0 }; byMat[k][b.result]++; });
    w.innerHTML = `
    <div class="grid g-3">
      ${Object.entries(byMat).slice(0, 3).map(([k, v]) => `<div class="panel kpi"><span class="lab">${esc(k)} batches</span><span class="val">${v.pass + v.fail + v.pending}</span><span class="note"><span class="up">${v.pass} passed</span> · <span class="${v.fail ? 'down' : ''}">${v.fail} failed</span> · ${v.pending} waiting</span></div>`).join('')}
    </div>
    <section class="panel"><div class="ph"><h2>Batch register</h2><span class="sub">Every delivery gets a QR label that follows its samples to the lab</span><div class="spacer"></div>
      <select class="inp" id="mf" style="width:auto"><option value="all">All projects</option>${S.projects.map(x => `<option value="${x.id}" ${filter === x.id ? 'selected' : ''}>${x.id}</option>`).join('')}</select>
      <button class="btn primary sm" type="button" id="addB">${ICON.plus} Record delivery</button></div>
      <div class="tbl-wrap"><table><thead><tr><th>Batch</th><th>Material</th><th>Site</th><th>Date</th><th class="num">Delivered</th><th class="num">Counted</th><th>Test</th><th>Result</th></tr></thead><tbody id="mb">${rows()}</tbody></table></div></section>`;
    $('#mf').onchange = e => { filter = S.matFilter = e.target.value; save(); $('#mb').innerHTML = rows(); bindRows(); };
    function bindRows() { w.querySelectorAll('[data-b]').forEach(r => r.onclick = () => batchDrawer(S.batches.find(b => b.id === r.dataset.b))); }
    bindRows();
    $('#addB').onclick = () => newBatch(p);
  }
  function qrSvg(text) {
    if (!window.qrcode) return `<div class="mono" style="color:#000;font-size:11px">${esc(text)}</div>`;
    const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }
  function batchDrawer(b) {
    openDrawer(b.id, `
      <div class="label-card"><div class="qr">${qrSvg('BUILDCHECK:' + b.id)}</div><div><div class="mono" style="font-size:18px">${b.id}</div><div>${esc(b.mat)}</div><div class="hint">${esc(b.proj)} · ${esc(b.stage)}</div><div class="hint">Scan to open this batch and its test results</div></div></div>
      <dl class="kv"><dt>Supplier</dt><dd>${esc(b.supplier)}</dd><dt>Reference</dt><dd>${esc(b.ref)}</dd><dt>Delivered</dt><dd class="mono">${b.qty.toLocaleString()} ${b.unit} · ${fmtDate(b.date)}</dd><dt>Counted on site</dt><dd class="mono">${b.counted == null ? 'Not counted' : b.counted.toLocaleString() + ' ' + b.unit}</dd><dt>Test</dt><dd>${esc(b.test)}</dd><dt>Result</dt><dd>${resPill(b.result)} ${b.value ? esc(b.value) : ''}</dd></dl>
      ${b.result === 'pending' ? `<div class="form"><label class="f">Result <select class="inp" id="rRes"><option value="pass">Pass</option><option value="fail">Fail</option></select></label><label class="f">Value <input class="inp" id="rVal" placeholder="e.g. 28.6 N/mm²"></label><div class="full"><button class="btn primary" type="button" id="rSave">Record lab result</button></div></div>` : ''}
      <div class="hint">Stick the label on the delivery note and on each sample bag or cube mould. The lab scans it when the result comes back, so the result cannot be attached to the wrong batch.</div>`, body => {
      const s = $('#rSave', body); if (s) s.onclick = () => { b.result = $('#rRes', body).value; b.value = $('#rVal', body).value || b.value; save(); closeDrawer(); render(); toast('Result recorded for ' + b.id); };
    });
  }
  function newBatch(p) {
    const n = 24130 + S.batches.length + 1;
    openDrawer('Record delivery', `
      <div class="form">
        <label class="f full">Site <select class="inp" id="nP">${S.projects.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${x.id} · ${esc(x.name)}</option>`).join('')}</select></label>
        <label class="f">Material <select class="inp" id="nM">${['Rebar Y10', 'Rebar Y12', 'Rebar Y16', 'Rebar Y20', 'Cement 42.5R', 'Cement 32.5R', 'Sandcrete block, 6 inch', 'Sandcrete block, 5 inch', 'Concrete cubes, C25', 'Laterite sub-base', 'Crushed stone base', 'Asphalt, AC 14'].map(m => `<option>${m}</option>`).join('')}</select></label>
        <label class="f">Quantity on delivery note <input class="inp" id="nQ" type="number" min="1" value="100"></label>
        <label class="f">Supplier <input class="inp" id="nS" value=""></label>
        <label class="f">Heat, lot or ticket number <input class="inp" id="nR" value=""></label>
        <label class="f full">Test required <select class="inp" id="nT"><option>Bend and tensile</option><option>Mill certificate</option><option>Crushing strength</option><option>28-day strength</option><option>CBR</option><option>Grading and density</option><option>Core thickness</option></select></label>
        <div class="full"><button class="btn primary" type="button" id="nSave">Create batch and QR label</button></div>
      </div>`, body => {
      $('#nSave', body).onclick = () => {
        const m = $('#nM', body).value; const unit = /Rebar/.test(m) ? 'bars' : /Cement/.test(m) ? 'bags' : /block/.test(m) ? 'blocks' : /cubes/.test(m) ? 'cubes' : /Asphalt/.test(m) ? 't' : 'm³';
        const code = /Rebar/.test(m) ? 'R' : /Cement/.test(m) ? 'C' : /block/.test(m) ? 'B' : /cubes/.test(m) ? 'K' : /Asphalt/.test(m) ? 'A' : 'S';
        const pr = proj($('#nP', body).value);
        const b = { id: `BC-${code}-${n}`, proj: pr.id, mat: m, qty: +$('#nQ', body).value || 0, unit, counted: null, supplier: $('#nS', body).value || 'Not given', ref: $('#nR', body).value || 'Not given', test: $('#nT', body).value, result: 'pending', stage: BC_STAGES[pr.kind][Math.min(6, pr.stage)].n, date: new Date().toISOString().slice(0, 10) };
        S.batches.push(b); save(); render(); batchDrawer(b); toast('Batch ' + b.id + ' created');
      };
    });
  }

  function viewInspections(w) {
    const list = S.inspections.slice().sort((a, b) => (a.status === 'due' ? 0 : 1) - (b.status === 'due' ? 0 : 1) || b.date.localeCompare(a.date));
    const due = list.filter(i => i.status === 'due');
    w.innerHTML = `
    <div class="grid g-1-1">
      <section class="panel"><div class="ph"><h2>Waiting for sign-off</h2><span class="sub">The next stage stays locked until a licensed inspector passes this one</span></div>
        <div class="feed">${due.map(i => `<div class="ev" style="grid-template-columns:60px minmax(0,1fr) auto;align-items:center"><time>${fmtDate(i.date)}</time><div><div>${esc(i.part)}</div><div class="who">${esc(i.proj)} · ${esc(i.stage)} · ${esc(i.note)}</div></div><button class="btn sm primary" type="button" data-sign="${i.id}">Sign off</button></div>`).join('') || '<div class="empty">Nothing waiting. All hold points are signed off.</div>'}</div></section>
      <section class="panel"><div class="ph"><h2>How a hold point works</h2></div><div class="pb" style="color:var(--fg-2);display:flex;flex-direction:column;gap:10px">
        <p style="margin:0">Each project has a stage plan. Stages marked as hold points (foundation, every slab and the roof for buildings, every layer for roads) need an inspector on site before the next stage starts.</p>
        <p style="margin:0">The inspector works through the checklist, adds photos and signs with their name and GhIE licence number. A fail sends the site a list of what to fix and books a retest.</p>
        <p style="margin:0">Other stages are checked remotely from the site photo list and the camera record.</p></div></section>
    </div>
    <section class="panel"><div class="ph"><h2>Inspection record</h2></div><div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Date</th><th>Site</th><th>Stage and part</th><th>Inspector</th><th>Result</th><th>Notes</th></tr></thead><tbody>
      ${list.map(i => `<tr><td class="mono">${i.id}</td><td class="mono">${fmtDate(i.date)}</td><td class="mono">${esc(i.proj)}</td><td>${esc(i.part)}<div class="hint">${esc(i.stage)}</div></td><td>${esc(i.inspector || '·')}<div class="hint">${esc(i.licence)}</div></td><td>${statusPill(i.status)}</td><td style="min-width:220px">${esc(i.note)}</td></tr>`).join('')}
    </tbody></table></div></section>`;
    w.querySelectorAll('[data-sign]').forEach(b => b.onclick = () => signOff(S.inspections.find(i => i.id === b.dataset.sign)));
  }
  function signOff(i) {
    const items = BC_CHECKLISTS[i.stage] || ['Work matches the approved drawing', 'Photos uploaded'];
    openDrawer('Sign off ' + i.id, `
      <div><div style="font-weight:500">${esc(i.part)}</div><div class="hint">${esc(i.proj)} · ${esc(i.stage)}</div></div>
      <div>${items.map((t, k) => `<label class="check"><input type="checkbox" data-k="${k}"> ${esc(t)}</label>`).join('')}</div>
      <div class="form"><label class="f">Inspector name <input class="inp" id="iN" placeholder="Full name"></label><label class="f">GhIE licence number <input class="inp" id="iL" placeholder="e.g. M.2231"></label>
      <label class="f full">Notes <textarea class="inp" id="iT" rows="3" placeholder="What you checked, what needs fixing"></textarea></label>
      <label class="f full">Photos <input class="inp" type="file" id="iP" accept="image/*" multiple></label></div>
      <div class="hint" id="iMsg"></div>
      <div class="tools"><button class="btn primary" type="button" id="iPass">Pass</button><button class="btn" type="button" id="iCond">Pass with conditions</button><button class="btn" type="button" id="iFail" style="color:var(--bad)">Fail</button></div>`, body => {
      const go = st => {
        const all = [...body.querySelectorAll('[data-k]')].every(c => c.checked);
        const nm = $('#iN', body).value.trim(), lc = $('#iL', body).value.trim();
        if (!nm || !lc) { $('#iMsg', body).textContent = 'Add the inspector name and licence number to sign.'; return; }
        if (st !== 'failed' && !all) { $('#iMsg', body).textContent = 'Tick every checklist item to pass, or use Fail and list what to fix.'; return; }
        i.status = st; i.inspector = nm; i.licence = lc; i.note = $('#iT', body).value.trim() || (st === 'failed' ? 'Failed. See checklist.' : 'Passed.'); i.date = new Date().toISOString().slice(0, 10);
        const p = proj(i.proj);
        if (st !== 'failed' && p) {
          if (p.kind === 'building' && i.stage === 'Upper slabs') { p.slabsDone = (p.slabsDone || 0) + 1; if (p.slabsDone >= (p.floors || 2) - 1) p.stage = Math.max(p.stage, 5); }
          else if (p.kind === 'road' && /retest/i.test(i.part)) { p.failSeg = []; p.seg = p.seg.map(v => (v === 2 ? 3 : v)); }
          else { const idx = BC_STAGES[p.kind].findIndex(s => s.n === i.stage); if (idx >= 0) p.stage = Math.max(p.stage, idx + 1); }
          S.events.unshift({ t: new Date().toISOString().slice(11, 16), proj: p.id, kind: 'hold', text: `${i.part} signed off by ${nm}. Next stage unlocked.` });
        } else if (p) S.events.unshift({ t: new Date().toISOString().slice(11, 16), proj: p.id, kind: 'hold', text: `${i.part} failed. Retest needed.` });
        save(); closeDrawer(); render(); toast(st === 'failed' ? 'Recorded as failed. Site notified.' : 'Signed off. Next stage unlocked.');
      };
      $('#iPass', body).onclick = () => go('passed'); $('#iCond', body).onclick = () => go('conditional'); $('#iFail', body).onclick = () => go('failed');
    });
  }

  function viewReports(w) {
    const P = S.projects.slice().sort((a, b) => b.quietDays - a.quietDays);
    w.innerHTML = `
    <div class="grid g-2-1">
      <section class="panel"><div class="ph"><h2>Site activity</h2><span class="sub">Flag at 14 quiet days, stall at 30</span></div>
        <div class="tbl-wrap"><table><thead><tr><th>Site</th><th>Last activity</th><th style="width:40%">Quiet days</th><th>Status</th></tr></thead><tbody>
        ${P.map(p => `<tr><td>${esc(p.name)}<div class="hint">${esc(p.id)}</div></td><td class="mono">${p.quietDays ? p.quietDays + ' days ago' : 'Today'}</td><td><div class="bar" style="height:7px;position:relative"><i style="width:${Math.min(100, p.quietDays / 45 * 100)}%;background:${p.quietDays >= 30 ? 'var(--bad)' : p.quietDays >= 14 ? 'var(--warn)' : 'var(--ok)'}"></i></div><div class="hint mono" style="display:flex;justify-content:space-between"><span>0</span><span>14</span><span>30</span><span>45</span></div></td><td>${health(p)}</td></tr>`).join('')}
        </tbody></table></div></section>
      <section class="panel"><div class="ph"><h2>Sites</h2></div><div class="pb map">${mapSvg()}</div></section>
    </div>
    <section class="panel"><div class="ph"><h2>Public reports</h2><span class="sub">From the QR board at each site gate</span></div>
      <div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Date</th><th>Site</th><th>Report</th><th>Status</th><th></th></tr></thead><tbody>
      ${S.reports.map(r => `<tr><td class="mono">${r.id}</td><td class="mono">${fmtDate(r.date)}</td><td class="mono">${esc(r.proj)}</td><td style="min-width:260px">${esc(r.text)}</td><td>${({ new: '<span class="pill p-warn">New</span>', checked: '<span class="pill p-info">Checked</span>', closed: '<span class="pill p-mute">Closed</span>' })[r.status]}</td><td>${r.status !== 'closed' ? `<button class="btn sm" type="button" data-r="${r.id}">${r.status === 'new' ? 'Mark checked' : 'Close'}</button>` : ''}</td></tr>`).join('')}
      </tbody></table></div></section>`;
    w.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = S.reports.find(x => x.id === b.dataset.r); r.status = r.status === 'new' ? 'checked' : 'closed'; save(); render(); });
    w.querySelectorAll('[data-pin]').forEach(b => b.addEventListener('click', () => { S.sel = b.dataset.pin; save(); fillProjSel(); location.hash = 'site'; }));
  }

  const RENDER = { overview: viewOverview, site: viewSite, cameras: viewCameras, materials: viewMaterials, inspections: viewInspections, reports: viewReports, checks: viewChecks };
  function render() {
    cleanup();
    let v = (location.hash || '').slice(1); if (!RENDER[v]) v = 'overview';
    document.querySelectorAll('#nav a').forEach(a => a.setAttribute('aria-current', a.dataset.v === v ? 'page' : 'false'));
    $('#vtitle').textContent = TITLES[v];
    const w = $('#work'); w.classList.toggle('full', v === 'overview'); w.innerHTML = '<div class="view"></div>'; w.scrollTop = 0; hidePop();
    RENDER[v](w.firstChild);
  }
  window.addEventListener('hashchange', render);
  render();
})();
