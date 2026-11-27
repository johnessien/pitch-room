/* Camera layer: simulated pole-camera feed, real in-browser detection on uploaded footage, and photo counting and sizing. */
(function () {
  const LW = 1280, LH = 720;
  const COL = { active: '#4DB883', idle: '#9A86D8', machine: '#EFA13A', zone: 'rgba(93,182,200,0.55)' };

  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  /* ---------- Simulated site feed ---------- */
  function layoutFor(p) {
    if (p.kind === 'road') return {
      zones: [
        { n: 'Base course front', x: 120, y: 250, w: 640, h: 210, work: true },
        { n: 'Roller and grader lane', x: 780, y: 250, w: 400, h: 210, work: true },
        { n: 'Side drain works', x: 120, y: 480, w: 640, h: 120, work: true },
        { n: 'Stockpile and tippers', x: 800, y: 500, w: 360, h: 170, work: true },
        { n: 'Shade and rest', x: 80, y: 70, w: 260, h: 140, work: false }
      ],
      machines: [{ n: 'Roller', w: 70, h: 40, path: [[820, 300], [1150, 300], [820, 330], [1150, 330]] }, { n: 'Grader', w: 92, h: 36, path: [[840, 420], [1160, 410]] }, { n: 'Tipper', w: 84, h: 40, path: [[1240, 600], [960, 600], [1240, 640]] }]
    };
    return {
      zones: [
        { n: 'Slab deck (level 2)', x: 420, y: 150, w: 460, h: 310, work: true },
        { n: 'Rebar yard', x: 70, y: 420, w: 280, h: 220, work: true },
        { n: 'Mixer bay', x: 940, y: 440, w: 260, h: 200, work: true },
        { n: 'Block and cement store', x: 960, y: 110, w: 250, h: 220, work: true },
        { n: 'Shade and rest', x: 80, y: 90, w: 230, h: 150, work: false }
      ],
      machines: [{ n: 'Mixer', w: 70, h: 52, path: [[1060, 540], [1066, 546]] }, { n: 'Delivery truck', w: 110, h: 46, path: [[1290, 690], [640, 670], [640, 670], [1290, 690]] }]
    };
  }

  function groundTexture(p) {
    const c = document.createElement('canvas'); c.width = LW; c.height = LH;
    const g = c.getContext('2d'); const r = rng(p.id.length * 97 + 7);
    g.fillStyle = p.kind === 'road' ? '#3b3329' : '#3a3026'; g.fillRect(0, 0, LW, LH);
    for (let i = 0; i < 9000; i++) { const v = 40 + r() * 50 | 0; g.fillStyle = `rgba(${v + 30},${v + 20},${v},${0.25 + r() * 0.3})`; g.fillRect(r() * LW, r() * LH, 1 + r() * 2.5, 1 + r() * 2.5); }
    if (p.kind === 'road') {
      // corridor layers
      g.fillStyle = '#8a7556'; g.fillRect(0, 240, LW, 230);
      g.fillStyle = '#7b8086'; g.fillRect(0, 262, 780, 186);
      for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(200,200,205,${r() * 0.18})`; g.fillRect(r() * 780, 262 + r() * 186, 2, 2); }
      g.fillStyle = '#2a2e33'; g.fillRect(0, 262, 300, 186);
      g.strokeStyle = 'rgba(233,226,200,.8)'; g.setLineDash([26, 22]); g.lineWidth = 4; g.beginPath(); g.moveTo(0, 355); g.lineTo(300, 355); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#2b241d'; g.fillRect(120, 500, 640, 40);
      g.fillStyle = '#9c8763'; [[900, 560, 90], [1030, 590, 70]].forEach(([x, y, rr]) => { g.beginPath(); g.ellipse(x, y, rr, rr * 0.6, 0, 0, 7); g.fill(); });
    } else {
      // slab deck with rebar mesh
      g.fillStyle = '#6f777e'; g.fillRect(420, 150, 460, 310);
      g.fillStyle = '#5d4a3a'; g.fillRect(420, 150, 300, 310);
      g.strokeStyle = 'rgba(150,90,60,.85)'; g.lineWidth = 1.5;
      for (let x = 426; x < 720; x += 12) { g.beginPath(); g.moveTo(x, 154); g.lineTo(x, 456); g.stroke(); }
      for (let y = 156; y < 456; y += 12) { g.beginPath(); g.moveTo(424, y); g.lineTo(718, y); g.stroke(); }
      g.fillStyle = '#8e969c'; for (let x = 430; x < 880; x += 112) for (let y = 160; y < 460; y += 140) g.fillRect(x, y, 14, 14);
      // rebar bundles
      g.strokeStyle = '#8a5a3c'; g.lineWidth = 2;
      for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(90, 470 + i * 5); g.lineTo(330, 466 + i * 5); g.stroke(); }
      // cement store: bag stacks
      for (let sx = 0; sx < 4; sx++) for (let sy = 0; sy < 3; sy++) { g.fillStyle = '#c9c2b0'; g.fillRect(985 + sx * 52, 135 + sy * 58, 44, 50); g.strokeStyle = '#8f8875'; g.strokeRect(985 + sx * 52, 135 + sy * 58, 44, 50); }
      g.fillStyle = '#9aa1a6'; for (let i = 0; i < 6; i++) g.fillRect(990 + i * 34, 270, 28, 44);
      // shade canopy
      g.fillStyle = 'rgba(30,40,50,.55)'; g.fillRect(80, 90, 230, 150);
      // access track
      g.fillStyle = 'rgba(120,100,78,.6)'; g.fillRect(600, 640, 700, 60);
    }
    // boundary hoarding
    g.strokeStyle = '#a7b4bd'; g.lineWidth = 3; g.setLineDash([10, 6]); g.strokeRect(30, 40, LW - 60, LH - 70); g.setLineDash([]);
    // vignette
    const vg = g.createRadialGradient(LW / 2, LH / 2, LH * 0.3, LW / 2, LH / 2, LW * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, LW, LH);
    return c;
  }

  function SiteSim(canvas, project, onStats) {
    const ctx = canvas.getContext('2d');
    const lay = layoutFor(project), tex = groundTexture(project);
    const r = rng(project.id.charCodeAt(0) * 131 + project.crew);
    const n = Math.max(0, Math.min(26, project.crew || 0));
    const workZones = lay.zones.filter(z => z.work), rest = lay.zones.find(z => !z.work);
    const pick = z => ({ x: z.x + 20 + r() * (z.w - 40), y: z.y + 20 + r() * (z.h - 40) });
    const agents = [];
    for (let i = 0; i < n; i++) {
      const z = workZones[i % workZones.length]; const p0 = pick(z);
      agents.push({ id: 101 + i, x: p0.x, y: p0.y, tx: p0.x, ty: p0.y, zone: z, mode: 'work', t: r() * 8, speed: 0, idleFor: 0, hist: [], ph: r() * 6 });
    }
    // two people start idle in the rest area for a realistic first frame
    agents.slice(0, Math.min(3, n)).forEach((a, k) => { const p0 = pick(rest); Object.assign(a, { x: p0.x, y: p0.y, tx: p0.x, ty: p0.y, zone: rest, mode: 'idle', t: 30 + k * 10, idleFor: 260 + k * 140 }); });
    const machines = lay.machines.map(m => ({ ...m, k: 0, s: r(), x: m.path[0][0], y: m.path[0][1] }));
    const heat = new Float32Array(32 * 18);
    let showHeat = false, blur = true, raf, alive = true, last = performance.now(), statT = 0;
    const SPEED = 12; // site seconds per real second for the demo

    function step(dt) {
      const sdt = dt * SPEED;
      agents.forEach(a => {
        a.t -= dt;
        if (a.t <= 0) {
          const roll = r();
          if (a.mode !== 'idle' && roll < 0.07) { a.mode = 'idle'; a.zone = r() < 0.6 ? rest : a.zone; const p = pick(a.zone); a.tx = p.x; a.ty = p.y; a.t = 18 + r() * 30; }
          else if (a.mode === 'idle' && roll < 0.55) { a.mode = 'work'; a.zone = workZones[(r() * workZones.length) | 0]; const p = pick(a.zone); a.tx = p.x; a.ty = p.y; a.t = 6 + r() * 10; }
          else if (a.mode === 'work') { const p = r() < 0.75 ? pick(a.zone) : pick(a.zone = workZones[(r() * workZones.length) | 0]); a.tx = p.x; a.ty = p.y; a.t = 4 + r() * 9; }
          else a.t = 6 + r() * 10;
        }
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
        const v = 46 * dt;
        let mx = 0, my = 0;
        if (d > 2) { mx = dx / d * Math.min(v, d); my = dy / d * Math.min(v, d); }
        else if (a.mode === 'work') { a.ph += dt * 3; mx = Math.cos(a.ph) * 9 * dt; my = Math.sin(a.ph * 1.3) * 7 * dt; }
        a.x += mx; a.y += my;
        // classifier: same rule as the real-footage tracker (motion over a window)
        a.hist.push(Math.hypot(mx, my)); if (a.hist.length > 90) a.hist.shift();
        const motion = a.hist.reduce((s, v) => s + v, 0);
        a.active = motion > 6;
        a.idleFor = a.active ? 0 : a.idleFor + sdt;
        const hx = Math.min(31, Math.max(0, a.x / LW * 32 | 0)), hy = Math.min(17, Math.max(0, a.y / LH * 18 | 0)); heat[hy * 32 + hx] += dt;
      });
      machines.forEach(m => {
        const tgt = m.path[(m.k + 1) % m.path.length]; const dx = tgt[0] - m.x, dy = tgt[1] - m.y, d = Math.hypot(dx, dy);
        const v = 40 * dt; if (d < v) { m.k = (m.k + 1) % m.path.length; } else { m.x += dx / d * v; m.y += dy / d * v; }
        m.moving = d > 1 && m.path.length > 2;
        if (m.path.length === 2) m.moving = true;
      });
    }
    function box(x, y, w, h, color, text, sub) {
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      const L = 7; ctx.lineWidth = 3.5; ctx.beginPath();
      [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([cx, cy, sx, sy]) => { ctx.moveTo(cx, cy + sy * L); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * L, cy); });
      ctx.stroke();
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      const tw = ctx.measureText(text).width + 10;
      ctx.fillStyle = color; ctx.fillRect(x - 1, y - 19, tw, 18);
      ctx.fillStyle = '#071017'; ctx.fillText(text, x + 4, y - 6);
      if (sub) { ctx.font = '500 12px "IBM Plex Mono", monospace'; ctx.fillStyle = color; ctx.fillText(sub, x, y + h + 14); }
    }
    function draw() {
      const W = canvas.width, H = canvas.height;
      ctx.setTransform(W / LW, 0, 0, H / LH, 0, 0);
      ctx.drawImage(tex, 0, 0);
      if (showHeat) {
        let mx = 0; for (let i = 0; i < heat.length; i++) mx = Math.max(mx, heat[i]);
        for (let y = 0; y < 18; y++) for (let x = 0; x < 32; x++) {
          const v = heat[y * 32 + x] / (mx || 1); if (v < 0.04) continue;
          ctx.fillStyle = `rgba(${Math.round(80 + 175 * v)},${Math.round(180 - 90 * v)},${Math.round(200 - 150 * v)},${0.18 + v * 0.42})`;
          ctx.fillRect(x * 40, y * 40, 40, 40);
        }
      }
      ctx.font = '600 13px "IBM Plex Sans", sans-serif';
      lay.zones.forEach(z => {
        ctx.setLineDash([8, 6]); ctx.strokeStyle = z.work ? COL.zone : 'rgba(154,134,216,.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(z.x, z.y, z.w, z.h); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(6,12,17,.7)'; const tw = ctx.measureText(z.n).width + 12; ctx.fillRect(z.x, z.y, tw, 20);
        ctx.fillStyle = '#cfe3ea'; ctx.fillText(z.n, z.x + 6, z.y + 14);
      });
      machines.forEach(m => {
        ctx.save(); ctx.translate(m.x, m.y);
        ctx.fillStyle = '#d9a441'; ctx.fillRect(-m.w / 2, -m.h / 2, m.w, m.h);
        ctx.fillStyle = '#2b2b2b'; ctx.fillRect(-m.w / 2 + 6, -m.h / 2 + 6, m.w * 0.3, m.h - 12);
        ctx.restore();
        box(m.x - m.w / 2 - 6, m.y - m.h / 2 - 6, m.w + 12, m.h + 12, COL.machine, `${m.n.toUpperCase()} ${m.moving ? 'WORKING' : 'PARKED'}`);
      });
      agents.forEach(a => {
        // top-down figure: shadow, hard hat, shoulders
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(a.x + 4, a.y + 5, 11, 8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = a.id % 3 ? '#e66d2f' : '#d4d93a'; ctx.beginPath(); ctx.ellipse(a.x, a.y, 11, 8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = a.id % 4 ? '#f3c623' : '#f1f1ee'; ctx.beginPath(); ctx.arc(a.x, a.y - 1, 5.5, 0, 7); ctx.fill();
        const c = a.active ? COL.active : COL.idle;
        const sub = a.active ? null : 'idle ' + mmss(a.idleFor);
        box(a.x - 16, a.y - 16, 32, 32, c, '#' + a.id, sub);
      });
      if (blur) { /* privacy: figures are drawn without faces; on real footage person boxes are pixelated */ }
    }
    function stats() {
      const zones = lay.zones.map(z => ({ n: z.n, work: z.work, active: 0, idle: 0 }));
      agents.forEach(a => { const zi = lay.zones.findIndex(z => a.x >= z.x && a.x <= z.x + z.w && a.y >= z.y && a.y <= z.y + z.h); const zs = zones[zi >= 0 ? zi : 0]; if (zi < 0) { } a.active ? zs.active++ : zs.idle++; });
      const active = agents.filter(a => a.active).length;
      const idleList = agents.filter(a => !a.active).map(a => ({ id: a.id, zone: a.zone.n, idleFor: a.idleFor })).sort((x, y) => y.idleFor - x.idleFor);
      return { people: agents.length, active, idle: agents.length - active, machines: machines.length, machinesWorking: machines.filter(m => m.moving).length, zones, idleList };
    }
    function loop(now) {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      step(dt); draw();
      statT += dt; if (statT > 0.5) { statT = 0; onStats && onStats(stats()); }
      raf = requestAnimationFrame(loop);
    }
    function resize() { const r = canvas.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.max(320, r.width * dpr | 0); canvas.height = Math.max(180, r.height * dpr | 0); }
    const ro = new ResizeObserver(resize); ro.observe(canvas); resize();
    for (let i = 0; i < 240; i++) step(1 / 30);
    raf = requestAnimationFrame(loop);
    return { setHeat(v) { showHeat = v; }, dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); }, stats };
  }
  function mmss(s) { s = Math.round(s); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); }

  /* ---------- Real detection on uploaded footage ---------- */
  let modelPromise = null;
  function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + src)); document.head.appendChild(s); }); }
  function loadModel(status) {
    if (modelPromise) return modelPromise;
    modelPromise = (async () => {
      status('Loading detection engine');
      if (!window.tf) await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
      if (!window.cocoSsd) await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js');
      status('Loading model weights (18 MB, first time only)');
      const url = new URL('model/model.json', location.href).href;
      const m = await cocoSsd.load({ base: 'lite_mobilenet_v2', modelUrl: url });
      status('Model ready');
      return m;
    })();
    modelPromise.catch(() => { modelPromise = null; });
    return modelPromise;
  }
  const KEEP = { person: 'person', truck: 'machine', car: 'vehicle', bus: 'vehicle', motorcycle: 'vehicle', bicycle: 'vehicle' };

  function iou(a, b) {
    const x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]), x2 = Math.min(a[0] + a[2], b[0] + b[2]), y2 = Math.min(a[1] + a[3], b[1] + b[3]);
    const i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1); return i / (a[2] * a[3] + b[2] * b[3] - i + 1e-6);
  }

  function Analyzer(stage, onStats, status) {
    // stage: .cam element; we create video + canvas
    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d');
    stage.querySelectorAll('canvas,video,img').forEach(n => n.remove());
    stage.prepend(canvas);
    const small = document.createElement('canvas'); small.width = 96; small.height = 54; const sctx = small.getContext('2d', { willReadFrequently: true });
    let prevSmall = null;
    let video = null, img = null, model = null, alive = true, tracks = [], nextId = 1, raf, busy = false, lastDet = 0, dets = [];
    let blur = true, minScore = 0.45;
    const seen = new Set(); let activeSec = 0, idleSec = 0, lastT = null;
    function size(w, h) { canvas.width = w; canvas.height = h; }
    function pix(x, y, w, h) {
      x = Math.max(0, x | 0); y = Math.max(0, y | 0); w = Math.min(canvas.width - x, w | 0); h = Math.min(canvas.height - y, h | 0); if (w < 4 || h < 4) return;
      const s = Math.max(4, Math.round(w / 9));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(canvas, x, y, w, h, x, y, Math.ceil(w / s), Math.ceil(h / s));
      ctx.drawImage(canvas, x, y, Math.ceil(w / s), Math.ceil(h / s), x, y, w, h);
      ctx.imageSmoothingEnabled = true;
    }
    function motionMap(src) {
      sctx.drawImage(src, 0, 0, 96, 54);
      const d = sctx.getImageData(0, 0, 96, 54).data; const g = new Float32Array(96 * 54);
      for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
      let diff = null; if (prevSmall) { diff = new Float32Array(g.length); for (let i = 0; i < g.length; i++) diff[i] = Math.abs(g[i] - prevSmall[i]); }
      prevSmall = g; return diff;
    }
    function update(preds, t, diff) {
      const items = preds.filter(p => KEEP[p.class] && p.score >= minScore).map(p => ({ cls: KEEP[p.class], raw: p.class, bbox: p.bbox, score: p.score }));
      const used = new Set();
      items.forEach(it => {
        let best = null, bi = 0.25;
        tracks.forEach(tr => { if (used.has(tr) || tr.cls !== it.cls) return; const v = iou(tr.bbox, it.bbox); if (v > bi) { bi = v; best = tr; } });
        if (!best) { best = { id: nextId++, cls: it.cls, hist: [], firstT: t, idleFor: 0, active: true }; tracks.push(best); }
        used.add(best); best.bbox = it.bbox; best.score = it.score; best.lastT = t; best.raw = it.raw;
        best.hist.push({ t, cx: it.bbox[0] + it.bbox[2] / 2, cy: it.bbox[1] + it.bbox[3] / 2, h: it.bbox[3] });
        while (best.hist.length && t - best.hist[0].t > 3) best.hist.shift();
        // activity = centroid travel over the last 3 s relative to body height, plus pixel change inside the box
        let travel = 0; for (let i = 1; i < best.hist.length; i++) travel += Math.hypot(best.hist[i].cx - best.hist[i - 1].cx, best.hist[i].cy - best.hist[i - 1].cy);
        const span = best.hist.length > 1 ? best.hist[best.hist.length - 1].t - best.hist[0].t : 0;
        let energy = 0;
        if (diff) {
          const sx = 96 / canvas.width, sy = 54 / canvas.height; let n = 0;
          for (let y = Math.floor(it.bbox[1] * sy); y < Math.min(54, Math.ceil((it.bbox[1] + it.bbox[3]) * sy)); y++) for (let x = Math.floor(it.bbox[0] * sx); x < Math.min(96, Math.ceil((it.bbox[0] + it.bbox[2]) * sx)); x++) { energy += diff[y * 96 + x] || 0; n++; }
          energy = n ? energy / n : 0;
        }
        const rel = span > 0.5 ? travel / (it.bbox[3] + 1) / span : 0.2;
        best.motion = rel; best.energy = energy;
        best.active = rel > 0.06 || energy > 6;
        if (best.cls === 'person') seen.add(best.id);
      });
      tracks = tracks.filter(tr => t - (tr.lastT || 0) < 2.5 && t >= (tr.lastT || 0) - 0.01);
      return items;
    }
    function render(src, w, h) {
      ctx.drawImage(src, 0, 0, w, h);
      const live = tracks.filter(tr => tr.lastT !== undefined && Math.abs((video ? video.currentTime : 0) - tr.lastT) < 0.6 || !video);
      if (blur) live.filter(tr => tr.cls === 'person').forEach(tr => { const b = tr.bbox; pix(b[0], b[1], b[2], b[3] * 0.38); });
      const lw = Math.max(2, w / 500);
      live.forEach(tr => {
        const b = tr.bbox; const c = tr.cls === 'person' ? (tr.active ? COL.active : COL.idle) : COL.machine;
        ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.strokeRect(b[0], b[1], b[2], b[3]);
        const fs = Math.max(12, w / 80); ctx.font = `600 ${fs}px "IBM Plex Mono", monospace`;
        const tx = `${tr.cls === 'person' ? 'P' : tr.cls === 'machine' ? 'M' : 'V'}${tr.id} ${tr.cls === 'person' ? (tr.active ? 'ACTIVE' : 'IDLE') : tr.raw.toUpperCase()} ${Math.round(tr.score * 100)}%`;
        const tw = ctx.measureText(tx).width + 8; ctx.fillStyle = c; ctx.fillRect(b[0] - lw / 2, b[1] - fs - 6, tw, fs + 6);
        ctx.fillStyle = '#071017'; ctx.fillText(tx, b[0] + 4, b[1] - 5);
      });
    }
    function emit() {
      const people = tracks.filter(t => t.cls === 'person');
      onStats({ people: people.length, active: people.filter(t => t.active).length, idle: people.filter(t => !t.active).length, machines: tracks.filter(t => t.cls !== 'person').length, unique: seen.size, activeMin: activeSec / 60, idleMin: idleSec / 60, mode: video ? 'video' : 'image' });
    }
    async function ensure() { model = await loadModel(status); }
    async function loadFile(file) {
      tracks = []; seen.clear(); nextId = 1; activeSec = 0; idleSec = 0; lastT = null; prevSmall = null;
      if (video) { video.pause(); URL.revokeObjectURL(video.src); video = null; }
      const url = URL.createObjectURL(file);
      await ensure();
      if (file.type.startsWith('video')) {
        video = document.createElement('video'); video.muted = true; video.loop = true; video.playsInline = true; video.src = url;
        await new Promise((ok, no) => { video.onloadeddata = ok; video.onerror = () => no(new Error('This video format cannot be played in the browser. Try MP4 (H.264).')); });
        const sc = Math.min(1, 1280 / video.videoWidth); size(video.videoWidth * sc | 0, video.videoHeight * sc | 0);
        await video.play(); status('Analysing video');
        loop();
      } else {
        img = new Image(); img.src = url; await img.decode();
        const sc = Math.min(1, 1600 / img.naturalWidth); size(img.naturalWidth * sc | 0, img.naturalHeight * sc | 0);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        status('Detecting');
        const preds = await model.detect(canvas, 60, 0.3);
        dets = update(preds, 0, null);
        tracks.forEach(t => { t.active = null; });
        render(img, canvas.width, canvas.height);
        const people = tracks.filter(t => t.cls === 'person').length;
        onStats({ people, active: null, idle: null, machines: tracks.filter(t => t.cls !== 'person').length, unique: people, mode: 'image' });
        status(`Done. ${people} ${people === 1 ? 'person' : 'people'} found. Activity needs video, a single photo cannot show movement.`);
      }
    }
    async function loop() {
      if (!alive || !video) return;
      const t = video.currentTime;
      const diff = motionMap(video);
      if (!busy && performance.now() - lastDet > 160) {
        busy = true; lastDet = performance.now();
        try { const preds = await model.detect(video, 40, 0.3); dets = update(preds, video.currentTime, diff); } catch (e) { }
        busy = false;
      }
      if (lastT !== null && t > lastT && t - lastT < 1) { const dt = t - lastT; tracks.filter(x => x.cls === 'person').forEach(x => x.active ? activeSec += dt : idleSec += dt); }
      if (lastT !== null && t < lastT) { tracks = []; }
      lastT = t;
      render(video, canvas.width, canvas.height);
      emit();
      raf = requestAnimationFrame(loop);
    }
    return {
      loadFile, setBlur(v) { blur = v; if (img && !video) { ctx.drawImage(img, 0, 0, canvas.width, canvas.height); render(img, canvas.width, canvas.height); } },
      setScore(v) { minScore = v; },
      pause() { video && (video.paused ? video.play() : video.pause()); return video ? video.paused : true; },
      dispose() { alive = false; cancelAnimationFrame(raf); if (video) { video.pause(); URL.revokeObjectURL(video.src); } }
    };
  }

  /* ---------- Photo counting and sizing ---------- */
  function testPattern() {
    const c = document.createElement('canvas'); c.width = 900; c.height = 600; const g = c.getContext('2d'); const r = rng(42);
    const bg = g.createLinearGradient(0, 0, 0, 600); bg.addColorStop(0, '#2c2620'); bg.addColorStop(1, '#1c1814'); g.fillStyle = bg; g.fillRect(0, 0, 900, 600);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,240,220,${r() * 0.05})`; g.fillRect(r() * 900, r() * 600, 2, 2); }
    // bundle of bar ends, hex packed inside an ellipse
    const R = 15.5; let k = 0;
    for (let row = 0; row < 15; row++) for (let col = 0; col < 22; col++) {
      const x = 170 + col * R * 2.05 + (row % 2) * R, y = 100 + row * R * 1.78;
      const ex = (x - 450) / 290, ey = (y - 300) / 205; if (ex * ex + ey * ey > 1) continue;
      if (r() < 0.04) continue; k++;
      const jx = (r() - 0.5) * 3, jy = (r() - 0.5) * 3;
      g.fillStyle = '#100d0b'; g.beginPath(); g.arc(x + jx + 1.5, y + jy + 2, R, 0, 7); g.fill();
      const gr = g.createRadialGradient(x + jx - 4, y + jy - 5, 2, x + jx, y + jy, R);
      const rust = r();
      gr.addColorStop(0, rust < 0.3 ? '#c99a7c' : '#d6d3cd'); gr.addColorStop(0.65, rust < 0.3 ? '#8d5a3e' : '#9c958c'); gr.addColorStop(1, '#4a3b30');
      g.fillStyle = gr; g.beginPath(); g.arc(x + jx, y + jy, R - 1.2, 0, 7); g.fill();
    }
    // reference card, bottom right
    g.fillStyle = '#e9edf0'; g.fillRect(700, 470, 171, 108); g.fillStyle = '#5DB6C8'; g.fillRect(700, 470, 171, 18);
    g.fillStyle = '#18303a'; g.font = '600 12px "IBM Plex Mono", monospace'; g.fillText('REFERENCE CARD 85.6 mm', 706, 508);
    g.fillStyle = 'rgba(255,255,255,.65)'; g.font = '500 13px "IBM Plex Sans", sans-serif'; g.fillText('Test image (generated), not a site photo', 18, 584);
    c.trueCount = k;
    return c;
  }

  function detectEnds(img, sens, scaleHint) {
    // Adaptive threshold on brightness, light erosion, connected components, size filter around the median.
    const W = img.width, H = img.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, W, H).data; const L = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) L[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    const I = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) { s += L[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + s; } }
    const rad = Math.max(6, Math.round(scaleHint * 1.6));
    const B = new Uint8Array(W * H); const off = 4 + (1 - sens) * 26;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const x0 = Math.max(0, x - rad), x1 = Math.min(W, x + rad), y0 = Math.max(0, y - rad), y1 = Math.min(H, y + rad);
      const m = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      B[y * W + x] = L[y * W + x] > m + off - 12 && L[y * W + x] > 60 ? 1 : 0;
    }
    // erosion x2 to split touching ends
    let E = B;
    for (let it = 0; it < 2; it++) { const N = new Uint8Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; N[i] = E[i] && E[i - 1] && E[i + 1] && E[i - W] && E[i + W] ? 1 : 0; } E = N; }
    const lab = new Int32Array(W * H); const comps = []; const st = [];
    for (let i = 0; i < W * H; i++) {
      if (!E[i] || lab[i]) continue; let n = 0, sx = 0, sy = 0; st.push(i); lab[i] = comps.length + 1;
      while (st.length) { const j = st.pop(); n++; const x = j % W, y = (j / W) | 0; sx += x; sy += y; [j - 1, j + 1, j - W, j + W].forEach(k => { if (k >= 0 && k < W * H && E[k] && !lab[k]) { lab[k] = comps.length + 1; st.push(k); } }); }
      comps.push({ x: sx / n, y: sy / n, a: n });
    }
    const sorted = comps.map(c => c.a).filter(a => a > 12).sort((a, b) => a - b);
    const med = sorted[(sorted.length / 2) | 0] || 0;
    return comps.filter(c => c.a > med * 0.3 && c.a < med * 3).map(c => ({ x: c.x, y: c.y, r: Math.sqrt(med / Math.PI) + 3 }));
  }

  const BAR_SIZES = [8, 10, 12, 16, 20, 25, 32];
  function Counter(wrap, onChange) {
    const canvas = document.createElement('canvas'); wrap.innerHTML = ''; wrap.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let img = testPattern(), marks = [], mode = 'rods', sens = 0.5, scale = 15, pts = [], result = null, isTest = true;
    function fit(src) { const sc = Math.min(1, 1100 / (src.naturalWidth || src.width)); const c = document.createElement('canvas'); c.width = (src.naturalWidth || src.width) * sc | 0; c.height = (src.naturalHeight || src.height) * sc | 0; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; }
    function run() { if (mode === 'rods') { marks = detectEnds(img, sens, scale * img.width / 900); } draw(); emit(); }
    function draw() {
      canvas.width = img.width; canvas.height = img.height; ctx.drawImage(img, 0, 0);
      const lw = Math.max(1.5, img.width / 600);
      if (mode !== 'size') marks.forEach((m, i) => {
        ctx.strokeStyle = m.manual ? '#EFA13A' : '#5DB6C8'; ctx.lineWidth = lw * 1.4; ctx.beginPath(); ctx.arc(m.x, m.y, m.r || 12, 0, 7); ctx.stroke();
        if (mode === 'tap' || marks.length < 400) { ctx.fillStyle = 'rgba(6,16,22,.75)'; ctx.font = `600 ${Math.max(10, img.width / 90)}px "IBM Plex Mono", monospace`; const t = String(i + 1); const tw = ctx.measureText(t).width; ctx.fillRect(m.x - tw / 2 - 2, m.y - 7, tw + 4, 14); ctx.fillStyle = '#e4ebf1'; ctx.fillText(t, m.x - tw / 2, m.y + 4); }
      });
      if (mode === 'size') {
        ctx.lineWidth = lw * 1.5;
        pts.forEach((p, i) => { ctx.fillStyle = i < 2 ? '#5DB6C8' : '#EFA13A'; ctx.beginPath(); ctx.arc(p.x, p.y, lw * 3, 0, 7); ctx.fill(); });
        if (pts.length >= 2) { ctx.strokeStyle = '#5DB6C8'; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y); ctx.stroke(); }
        if (pts.length >= 4) { ctx.strokeStyle = '#EFA13A'; ctx.beginPath(); ctx.moveTo(pts[2].x, pts[2].y); ctx.lineTo(pts[3].x, pts[3].y); ctx.stroke(); }
      }
    }
    function emit() {
      if (mode === 'size') {
        if (pts.length >= 4) {
          const card = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y), bar = Math.hypot(pts[3].x - pts[2].x, pts[3].y - pts[2].y);
          const mm = bar / card * 85.6; const near = BAR_SIZES.reduce((a, b) => Math.abs(b - mm) < Math.abs(a - mm) ? b : a);
          result = { mm, near };
        } else result = null;
        onChange({ mode, step: pts.length, result, isTest });
      } else onChange({ mode, count: marks.length, auto: marks.filter(m => !m.manual).length, manual: marks.filter(m => m.manual).length, isTest, trueCount: isTest ? img.trueCount : null });
    }
    canvas.addEventListener('click', e => {
      const r = canvas.getBoundingClientRect(); const x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
      if (mode === 'size') { if (pts.length >= 4) pts = []; pts.push({ x, y }); draw(); emit(); return; }
      const hit = marks.findIndex(m => Math.hypot(m.x - x, m.y - y) < (m.r || 12));
      if (hit >= 0) marks.splice(hit, 1); else marks.push({ x, y, r: mode === 'tap' ? Math.max(10, img.width / 70) : (marks[0] && marks[0].r) || 14, manual: true });
      draw(); emit();
    });
    run();
    return {
      setMode(m) { mode = m; pts = []; if (m === 'rods') run(); else if (m === 'tap') { marks = []; draw(); emit(); } else { draw(); emit(); } },
      setSens(v) { sens = v; if (mode === 'rods') run(); },
      setScale(v) { scale = v; if (mode === 'rods') run(); },
      async load(file) { const im = new Image(); im.src = URL.createObjectURL(file); await im.decode(); img = fit(im); isTest = false; pts = []; marks = []; if (mode === 'rods') run(); else { draw(); emit(); } },
      reset() { img = testPattern(); isTest = true; pts = []; marks = []; if (mode === 'rods') run(); else { draw(); emit(); } },
      clear() { marks = []; pts = []; draw(); emit(); }
    };
  }

  window.BCCam = { SiteSim, Analyzer, Counter, loadModel, mmss };
})();
