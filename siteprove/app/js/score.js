/* SiteProve prototype: builds each project's record and works out its certification score.
   Draft rules: only items an engineer, lab or verified check has confirmed count as certified. */
(function () {
  'use strict';
  const D = window.BC_DATA;

  // Small deterministic hash so generated sample projects look the same on every load.
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 10000) / 10000;
  }

  function stageIndex(stages, id) {
    if (id === 'complete') return stages.length; // every stage done
    const i = stages.findIndex(s => s.id === id);
    return i < 0 ? 0 : i;
  }

  // Builds a project's stages with a status on every item.
  function buildRecord(p) {
    const stages = D.stageTemplate(p.floors).map(s => ({ ...s, items: s.items.map(it => ({ ...it })) }));
    const now = stageIndex(stages, p.stageNow);
    const hand = D.HAND[p.id];
    stages.forEach((st, si) => {
      st.state = si < now ? 'done' : (si === now && p.stageNow !== 'complete') ? 'current' : 'upcoming';
      st.items.forEach((it, ii) => {
        const due = si <= now;
        if (hand) {
          const h = hand[it.id];
          if (h) { Object.assign(it, h); it.status = h.s; }
          else it.status = due ? 'missing' : 'upcoming';
          if (!due && it.status !== 'upcoming' && !h) it.status = 'upcoming';
          return;
        }
        if (!due) { it.status = 'upcoming'; return; }
        // On the current stage, later items are not due yet.
        if (si === now && ii >= Math.ceil(st.items.length / 2) && p.stageNow !== 'complete') { it.status = 'upcoming'; return; }
        const q = p.q == null ? 0.6 : p.q;
        const r = hash(p.id.replace(/^SP-/, 'BC-') + it.id); // same sample scores as before the rename
        if (r < q) it.status = 'verified';
        else if (r < q + (1 - q) * 0.35) it.status = 'pending';
        else if (r < q + (1 - q) * 0.5) it.status = 'failed';
        else it.status = 'missing';
        if (it.status === 'verified') { it.by = p.team.engineer ? proName(p.team.engineer) : 'Panel engineer'; it.date = p.start; }
      });
      // Work that overlaps (for example electrical first fix during roofing) marks a later stage as started.
      if (st.state === 'upcoming' && st.items.some(it => it.status !== 'upcoming')) st.state = 'current';
    });
    return stages;
  }

  function proName(id) {
    const pr = D.PROS.find(x => x.id === id);
    return pr ? pr.name + ', ' + pr.reg : '';
  }

  // Score: each category carries a fixed share; inside a category every due item counts equally.
  // certified = verified only; pending and failed are shown separately and never count.
  function score(p, stages, opts) {
    const all = opts && opts.final;
    const cats = {};
    Object.keys(D.CATEGORIES).forEach(k => { cats[k] = { due: 0, verified: 0, pending: 0, failed: 0, missing: 0 }; });
    stages.forEach(st => st.items.forEach(it => {
      if (it.status === 'upcoming' && !all) return;
      const c = cats[it.cat];
      c.due++;
      if (it.status === 'verified') c.verified++;
      else if (it.status === 'pending') c.pending++;
      else if (it.status === 'failed') c.failed++;
      else c.missing++;
    }));
    // Evidence integrity: share of photo sets that passed the live-photo checks.
    const mats = D.MATERIALS.filter(m => m.project === p.id);
    const extra = (window.BC_STATE && window.BC_STATE.uploads || []).filter(u => u.project === p.id);
    const ev = cats.integrity;
    if (mats.length || extra.length) {
      mats.forEach(m => { if (m.photos === 0) return; ev.due++; if (m.checks.live === 'pass' && m.checks.invoice === 'match') ev.verified++; else ev.pending++; });
      extra.forEach(u => { ev.due++; if (u.accepted) ev.verified++; else if (u.verdict === 'fail') ev.failed++; else ev.pending++; });
    } else {
      // Generated projects: integrity follows the share of verified items.
      const t = stages.reduce((a, s) => a + s.items.filter(i => i.status !== 'upcoming').length, 0);
      const v = stages.reduce((a, s) => a + s.items.filter(i => i.status === 'verified').length, 0);
      if (t) { ev.due = t; ev.verified = v; ev.pending = 0; ev.missing = t - v; }
    }
    let wSum = 0, cert = 0, pend = 0, bad = 0;
    Object.keys(cats).forEach(k => {
      const c = cats[k];
      if (!c.due) return;
      const w = D.CATEGORIES[k].weight;
      wSum += w;
      cert += w * c.verified / c.due;
      pend += w * c.pending / c.due;
      bad += w * (c.failed + c.missing) / c.due;
    });
    const pct = wSum ? Math.round(100 * cert / wSum) : 0;
    return {
      pct,
      pending: wSum ? Math.round(100 * pend / wSum) : 0,
      gaps: wSum ? Math.round(100 * bad / wSum) : 0,
      cats,
      level: level(pct)
    };
  }

  function level(pct) {
    if (pct >= 100) return { key: 'full', name: 'Fully certified', note: 'Every due check verified' };
    if (pct >= 80) return { key: 'high', name: 'Well certified', note: '80 to 99% verified' };
    if (pct >= 50) return { key: 'part', name: 'Partly certified', note: '50 to 79% verified' };
    return { key: 'low', name: 'Low certification', note: 'Under 50% verified' };
  }

  function progress(stages) {
    const done = stages.filter(s => s.state === 'done').length;
    const cur = stages.some(s => s.state === 'current') ? 0.5 : 0;
    return Math.round(100 * (done + cur) / stages.length);
  }

  // Rebar check: mass per metre = 0.00785 kg per mm2 per m, so d = sqrt(mass / (0.00785 * pi / 4)).
  function rebar(size, length, mass) {
    const perM = mass / length;
    const nominal = 0.00785 * Math.PI / 4 * size * size;
    const d = Math.sqrt(perM / (0.00785 * Math.PI / 4));
    const dev = (perM - nominal) / nominal * 100;
    const tol = 4.5; // prototype tolerance, to confirm against GS 788
    return { perM, nominal, d, dev, pass: Math.abs(dev) <= tol, tol };
  }

  // Working days from a date (Mon to Fri), for lab turnaround.
  function addWorkingDays(iso, n) {
    const d = new Date(iso + 'T12:00:00');
    let added = 0;
    while (added < n) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w !== 0 && w !== 6) added++; }
    return d.toISOString().slice(0, 10);
  }
  const TURNAROUND = { Normal: 21, Urgent: 10, Express: 5 };

  function distanceKm(a, b) {
    const R = 6371, t = Math.PI / 180;
    const dLat = (b.lat - a.lat) * t, dLng = (b.lng - a.lng) * t;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }

  window.BC_SCORE = { buildRecord, score, level, progress, rebar, addWorkingDays, TURNAROUND, distanceKm, proName, hash };
})();
