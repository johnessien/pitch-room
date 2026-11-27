/* SiteProve prototype: "Watch it rise" — a clay-rendered engineering model of the sample house.
   It builds itself stage by stage (site, foundation, ground floor, first-floor slab, roof, handover),
   turns slowly, and can be dragged. Scale is 1 unit = 1 metre. It is a model of the sample house
   from the home-page story, not a survey of a real site. Uses three.js r128 from cdnjs.
   Skills: real-3d (tone mapping, PBR clay, soft shadows, narrow lens, no wheel zoom, pause off screen)
   and web-motion-fx (one signature motion, reduced-motion shows the finished state). */
(function () {
  'use strict';
  const FALLBACK = [
    { short: 'Site', no: '01', title: 'It starts with a permit and a soil test.', score: 12, checks: [['Building permit on file', 'Assembly register'], ['Soil report', 'Lab report uploaded'], ['Setting out checked', 'Engineer on site']] },
    { short: 'Foundation', no: '02', title: 'Rods are weighed before they are buried.', score: 31, checks: [['Rod weigh check', 'Passed'], ['Foundation rebar', 'Signed'], ['Concrete cubes', 'Lab result']] },
    { short: 'Ground floor', no: '03', title: 'Every column is signed before concrete.', score: 49, checks: [['Column rebar', 'Signed'], ['Block sample', 'Lab'], ['Workers logged', 'Ghana Card']] },
    { short: 'First floor', no: '04', title: 'Props are checked. Slab failures start here.', score: 67, checks: [['Props and bracing', 'Signed'], ['Slab rebar', 'Live photo'], ['Formwork kept 28 days', 'Approved']] },
    { short: 'Roof and wiring', no: '05', title: 'Cable and roofing are proven, not promised.', score: 86, checks: [['Cable matched to invoice', 'Reviewed'], ['Licensed electrician', 'EWP-D-10582'], ['Roof anchorage', 'Signed']] },
    { short: 'Handover', no: '06', title: 'Certified 100%. Scan the board at the gate.', score: 100, checks: [['Final inspection', 'Signed'], ['Built to plan v2', 'Matched'], ['Certificate', 'Verifiable']] }
  ];
  const stages = () => (window.BC_STORY && window.BC_STORY.STAGES) || FALLBACK;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function html() {
    const S = stages();
    const R = 26, C = 2 * Math.PI * R;
    return `
    <section class="clay" id="clay" aria-labelledby="clay-title">
      <div class="clay-inner">
        <div class="clay-head">
          <h2 id="clay-title" class="h-display"><span class="sheet">A4</span>The sample house, stage by stage</h2>
          <p class="clay-lead">The same house as a scale model. A stage goes up only when its checks are signed, and the score on the board moves with it.</p>
        </div>
        <div class="clay-side">
          <ol class="clay-stages" role="list">
            ${S.map((s, i) => `<li><button type="button" data-clay="${i}" aria-pressed="${i === S.length - 1}">
              <span class="clay-no code">${esc(s.no)}</span>
              <span class="clay-txt"><b>${esc(s.short)}</b><em>${s.checks.length} checks signed · ${s.score}%</em></span>
            </button></li>`).join('')}
          </ol>
          <div class="clay-ctl">
            <button type="button" class="btn glassbtn sm" data-clay-act="play" aria-pressed="true">Pause</button>
            <button type="button" class="btn glassbtn sm" data-clay-act="rebuild">Build it again</button>
          </div>
        </div>
        <figure class="clay-stage">
          <canvas tabindex="0" aria-label="3D clay model of the sample two-storey house, built stage by stage. Drag or use the arrow keys to turn it."></canvas>
          <div class="clay-hud" aria-live="polite">
            <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${R}" class="ring-bg"/><circle cx="32" cy="32" r="${R}" class="ring" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" data-c="${C.toFixed(2)}"/></svg>
            <div><span class="clay-hud-pct num">0%</span><b class="clay-hud-name">Site</b><em class="clay-hud-title"></em></div>
          </div>
          <figcaption class="clay-note">Clay model of the sample house, to scale (1 unit = 1 m). Not a survey. Drag to turn.</figcaption>
          <div class="clay-fallback" hidden>The 3D model could not load here. The photo story above shows the same stages.</div>
        </figure>
      </div>
    </section>`;
  }

  function mount(root) {
    const sec = root.querySelector('#clay');
    if (!sec) return () => {};
    const canvas = sec.querySelector('canvas');
    if (!window.THREE) { sec.querySelector('.clay-fallback').hidden = false; canvas.hidden = true; return () => {}; }
    const T = window.THREE, S = stages(), N = S.length;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lin = hex => new T.Color(hex).convertSRGBToLinear();

    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (e) { sec.querySelector('.clay-fallback').hidden = false; canvas.hidden = true; return () => {}; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;

    const scene = new T.Scene();
    scene.fog = new T.Fog(lin(0x0e1316), 48, 95);
    const camera = new T.PerspectiveCamera(30, 1, 0.1, 300);

    // Light: soft sky fill plus a warm, fairly low sun so the clay shows its form
    const hemi = new T.HemisphereLight(lin(0xdfe8f0), lin(0x3a2c24), 0.5); scene.add(hemi);
    const sun = new T.DirectionalLight(lin(0xfff0dc), 1.7);
    sun.position.set(14, 18, 9); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
    scene.add(sun);
    const rim = new T.DirectionalLight(lin(0x9fc4ff), 0.35); rim.position.set(-12, 8, -14); scene.add(rim);

    // Materials (physically based: clay is rough and not metal; steel is metal)
    const M = {
      clay: { color: 0xe9e3d9, roughness: 0.92, metalness: 0 },
      clay2: { color: 0xd9d1c4, roughness: 0.95, metalness: 0 },
      roof: { color: 0xbfb6a8, roughness: 0.8, metalness: 0.05 },
      plate: { color: 0xa9694b, roughness: 1, metalness: 0 },
      steel: { color: 0x8b9199, roughness: 0.42, metalness: 0.9 },
      timber: { color: 0xc9a273, roughness: 0.82, metalness: 0 },
      leaf: { color: 0xcfd6c6, roughness: 1, metalness: 0 },
      board: { color: 0xf5b81c, roughness: 0.35, metalness: 0.1, emissive: 0x3a2a00 },
      glass: { color: 0x9db4c4, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.55, emissive: 0x000000 }
    };
    const disposables = [];
    function makeMat(key, plane) {
      const o = Object.assign({}, M[key]);
      ['color', 'emissive'].forEach(k => { if (o[k] != null) o[k] = lin(o[k]); });
      const m = new T.MeshStandardMaterial(Object.assign(o, plane ? { clippingPlanes: [plane], clipShadows: true } : {}));
      disposables.push(m); return m;
    }
    const edgeMats = {};
    function edgeMat(plane, color, op) {
      const k = (plane ? plane.uuid : 'none') + color + op;
      if (!edgeMats[k]) { edgeMats[k] = new T.LineBasicMaterial({ color: lin(color), transparent: true, opacity: op, clippingPlanes: plane ? [plane] : [] }); disposables.push(edgeMats[k]); }
      return edgeMats[k];
    }

    // ---- Site plate (always there) ----
    const base = new T.Group(); scene.add(base);
    const plateMat = makeMat('plate');
    const plate = new T.Mesh(new T.BoxGeometry(24, 0.5, 19), plateMat); plate.position.y = -0.25; plate.receiveShadow = true; base.add(plate);
    const pe = new T.LineSegments(new T.EdgesGeometry(plate.geometry), edgeMat(null, 0x2a1a12, 0.35)); pe.position.copy(plate.position); base.add(pe);
    const plinth = new T.Mesh(new T.CylinderGeometry(19, 19.6, 0.6, 72), makeMat('clay2'));
    plinth.material.color = lin(0x1a2127); plinth.position.y = -0.8; plinth.receiveShadow = true; base.add(plinth);
    // soft contact shadow under the house (ambient occlusion feel)
    const ao = document.createElement('canvas'); ao.width = ao.height = 128;
    const g2 = ao.getContext('2d'); const grd = g2.createRadialGradient(64, 64, 8, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,0.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = grd; g2.fillRect(0, 0, 128, 128);
    const aoTex = new T.CanvasTexture(ao); disposables.push(aoTex);
    const aoMesh = new T.Mesh(new T.PlaneGeometry(17, 13), new T.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }));
    aoMesh.rotation.x = -Math.PI / 2; aoMesh.position.y = 0.012; base.add(aoMesh); disposables.push(aoMesh.material);

    // ---- Stage groups ----
    const W = 12, D = 9, H = 3.0, G0 = 0.7, F1 = G0 + H + 0.22; // ground floor level, first floor level
    const XS = [-6, -2, 2, 6], ZS = [-4.5, 0, 4.5];
    const groups = [];
    function stageGroup(bottom, top) {
      const plane = new T.Plane(new T.Vector3(0, -1, 0), top + 0.05);
      const g = new T.Group(); g.userData = { plane, bottom, top, mats: {} };
      g.mat = key => (g.userData.mats[key] = g.userData.mats[key] || makeMat(key, plane));
      scene.add(g); groups.push(g); return g;
    }
    function box(g, key, w, h, d, x, y, z, opts) {
      const geo = new T.BoxGeometry(w, h, d); disposables.push(geo);
      const m = new T.Mesh(geo, g.mat(key));
      m.position.set(x, y + h / 2, z); m.castShadow = !(opts && opts.noShadow); m.receiveShadow = true;
      if (opts && opts.temp) m.userData.temp = true;
      g.add(m);
      if (!(opts && opts.noEdge)) {
        const e = new T.LineSegments(new T.EdgesGeometry(geo), edgeMat(g.userData.plane, 0x1b2630, key === 'glass' ? 0.12 : 0.2));
        e.position.copy(m.position); if (opts && opts.temp) e.userData.temp = true; g.add(e);
      }
      return m;
    }
    function cyl(g, key, r, h, x, y, z, seg, opts) {
      const geo = new T.CylinderGeometry(r, r, h, seg || 8); disposables.push(geo);
      const m = new T.Mesh(geo, g.mat(key)); m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true;
      if (opts && opts.temp) m.userData.temp = true;
      g.add(m); return m;
    }
    // A wall bay between two columns: 'wall', 'win' or 'door'. Returns openings for glazing.
    const openings = [];
    function bay(g, axis, fixed, a, b, y0, kind, floor) {
      const L = Math.abs(b - a) - 0.28, mid = (a + b) / 2, t = 0.2;
      const put = (len, h, along, y) => axis === 'x' ? box(g, 'clay', len, h, t, along, y, fixed) : box(g, 'clay', t, h, len, fixed, y, along);
      if (kind === 'wall') { put(L, H, mid, y0); return; }
      const ow = kind === 'door' ? 1.0 : Math.min(1.6, L - 1.2), sill = kind === 'door' ? 0 : 0.9, head = kind === 'door' ? 2.2 : 2.15;
      const pier = (L - ow) / 2;
      if (sill > 0) put(L, sill, mid, y0);
      put(L, H - head, mid, y0 + head);
      put(pier, head - sill, mid - ow / 2 - pier / 2, y0 + sill);
      put(pier, head - sill, mid + ow / 2 + pier / 2, y0 + sill);
      openings.push({ axis, fixed, mid, ow, y: y0 + sill, h: head - sill, kind, floor });
    }
    function walls(g, y0, plan) {
      // front (z = +D/2) and back (z = -D/2) along x; sides (x = ±W/2) along z
      for (let k = 0; k < 3; k++) { bay(g, 'x', D / 2, XS[k], XS[k + 1], y0, plan.front[k], y0); bay(g, 'x', -D / 2, XS[k], XS[k + 1], y0, plan.back[k], y0); }
      for (let k = 0; k < 2; k++) { bay(g, 'z', W / 2, ZS[k], ZS[k + 1], y0, plan.right[k], y0); bay(g, 'z', -W / 2, ZS[k], ZS[k + 1], y0, plan.left[k], y0); }
    }
    function columns(g, y0, h) { XS.forEach(x => ZS.forEach(z => box(g, 'clay2', 0.3, h, 0.3, x, y0, z))); }
    function starters(g, y) { XS.forEach(x => ZS.forEach(z => [-0.08, 0.08].forEach(dx => [-0.08, 0.08].forEach(dz => cyl(g, 'steel', 0.016, 0.85, x + dx, y, z + dz, 6, { temp: true }))))); }

    // 0 Site: setting-out pegs and strings, block stacks, rebar bundle
    const g0 = stageGroup(0, 1.2);
    [[-7, -5.5], [7, -5.5], [-7, 5.5], [7, 5.5]].forEach(([x, z]) => { box(g0, 'timber', 0.08, 1.0, 0.08, x, 0, z, { temp: true }); });
    box(g0, 'timber', 14, 0.03, 0.03, 0, 0.8, 5.5, { temp: true, noEdge: true }); box(g0, 'timber', 14, 0.03, 0.03, 0, 0.8, -5.5, { temp: true, noEdge: true });
    box(g0, 'timber', 0.03, 0.03, 11, 7, 0.8, 0, { temp: true, noEdge: true }); box(g0, 'timber', 0.03, 0.03, 11, -7, 0.8, 0, { temp: true, noEdge: true });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(g0, 'clay2', 0.9, 0.6, 0.45, -9.6 + i * 0.95, 0, 7 + j * 0.5, { temp: true });
    for (let i = 0; i < 12; i++) { const r = cyl(g0, 'steel', 0.025, 6, 0, 0, 0, 6, { temp: true }); r.rotation.z = Math.PI / 2; r.position.set(7.6, 0.1 + (i % 3) * 0.06, 7.2 + Math.floor(i / 3) * 0.06); }

    // 1 Foundation: exposed strip footing, blockwork plinth, ground slab
    const g1 = stageGroup(0, G0);
    box(g1, 'clay2', W + 0.9, 0.22, 0.7, 0, 0, D / 2); box(g1, 'clay2', W + 0.9, 0.22, 0.7, 0, 0, -D / 2);
    box(g1, 'clay2', 0.7, 0.22, D, W / 2, 0, 0); box(g1, 'clay2', 0.7, 0.22, D, -W / 2, 0, 0);
    box(g1, 'clay', W + 0.2, 0.38, 0.22, 0, 0.22, D / 2); box(g1, 'clay', W + 0.2, 0.38, 0.22, 0, 0.22, -D / 2);
    box(g1, 'clay', 0.22, 0.38, D, W / 2, 0.22, 0); box(g1, 'clay', 0.22, 0.38, D, -W / 2, 0.22, 0);
    box(g1, 'clay2', W, 0.1, D, 0, 0.6, 0);

    // 2 Ground floor: columns and block walls with openings
    const g2g = stageGroup(G0, G0 + H);
    columns(g2g, G0, H);
    walls(g2g, G0, { front: ['win', 'door', 'win'], back: ['win', 'win', 'win'], right: ['win', 'wall'], left: ['wall', 'win'] });

    // 3 First-floor slab: slab and beams, timber props below (temporary), starter bars above (temporary)
    const g3 = stageGroup(G0, F1 + 0.9);
    box(g3, 'clay2', W + 0.5, 0.22, D + 0.5, 0, G0 + H, 0);
    for (let x = -5.2; x <= 5.21; x += 1.3) for (let z = -3.6; z <= 3.61; z += 1.2) box(g3, 'timber', 0.08, H - 0.02, 0.08, x, G0, z, { temp: true, noEdge: true });
    starters(g3, F1);

    // 4 Roof and wiring: first floor, ring beam, hip roof
    const g4 = stageGroup(F1, F1 + H + 2.9);
    columns(g4, F1, H);
    walls(g4, F1, { front: ['win', 'win', 'win'], back: ['win', 'wall', 'win'], right: ['win', 'win'], left: ['win', 'wall'] });
    box(g4, 'clay2', W + 0.5, 0.25, D + 0.5, 0, F1 + H, 0);
    const roofGeo = new T.ConeGeometry(1, 1, 4, 1, false, Math.PI / 4); disposables.push(roofGeo);
    const roof = new T.Mesh(roofGeo, g4.mat('roof'));
    roof.scale.set((W + 1.6) / Math.SQRT2, 2.5, (D + 1.6) / Math.SQRT2); roof.position.y = F1 + H + 0.25 + 1.25; roof.castShadow = true; roof.receiveShadow = true; g4.add(roof);
    const re = new T.LineSegments(new T.EdgesGeometry(roofGeo), edgeMat(g4.userData.plane, 0x1b2630, 0.3)); re.scale.copy(roof.scale); re.position.copy(roof.position); g4.add(re);

    // 5 Handover: glazing, doors, boundary wall with gate and the SiteProve board, trees, driveway
    const g5 = stageGroup(0, 6);
    const glassMat = g5.mat('glass');
    openings.forEach(o => {
      const k = o.kind === 'door' ? 'timber' : 'glass';
      const m = o.axis === 'x' ? box(g5, k, o.ow, o.h, 0.05, o.mid, o.y, o.fixed + (o.fixed > 0 ? 0.03 : -0.03), { noShadow: true })
        : box(g5, k, 0.05, o.h, o.ow, o.fixed + (o.fixed > 0 ? 0.03 : -0.03), o.y, o.mid, { noShadow: true });
      if (k === 'glass') m.material = glassMat;
    });
    // boundary wall with an opening for the gate at the front
    box(g5, 'clay', 22, 1.6, 0.2, 0, 0, -8.6); box(g5, 'clay', 0.2, 1.6, 17.2, 11, 0, 0); box(g5, 'clay', 0.2, 1.6, 17.2, -11, 0, 0);
    box(g5, 'clay', 8.6, 1.6, 0.2, -6.7, 0, 8.6); box(g5, 'clay', 8.6, 1.6, 0.2, 6.7, 0, 8.6);
    box(g5, 'clay2', 0.5, 2.0, 0.5, -2.3, 0, 8.6); box(g5, 'clay2', 0.5, 2.0, 0.5, 2.3, 0, 8.6);
    box(g5, 'steel', 4.1, 1.5, 0.06, 0, 0.1, 8.6, { noEdge: true });
    const boardMesh = box(g5, 'board', 0.9, 0.6, 0.06, 2.3, 1.15, 8.9); // the reflective site board on the gate pillar
    box(g5, 'clay2', 4.2, 0.04, 4.3, 0, 0, 6.6, { noEdge: true }); // driveway
    [[-8.6, 6.4, 1.4], [8.8, -6.2, 1.7], [-9, -6.4, 1.2], [9.2, 5.6, 1.1]].forEach(([x, z, r]) => {
      cyl(g5, 'timber', 0.12, 2.4, x, 0, z, 8);
      const geo = new T.IcosahedronGeometry(r, 1); disposables.push(geo);
      const c = new T.Mesh(geo, g5.mat('leaf')); c.position.set(x, 2.4 + r * 0.8, z); c.castShadow = true; c.receiveShadow = true; g5.add(c);
    });

    // ---- Build state ----
    const STAGE_TOP = groups.map(g => g.userData.top);
    let stage = reduce ? N - 1 : 0, prog = reduce ? 1 : 0; // prog 0..1 of the current stage's rise
    let golden = 0; // handover light
    const hud = { pct: sec.querySelector('.clay-hud-pct'), name: sec.querySelector('.clay-hud-name'), title: sec.querySelector('.clay-hud-title'), ring: sec.querySelector('.ring') };
    const btns = sec.querySelectorAll('[data-clay]');
    const playBtn = sec.querySelector('[data-clay-act=play]');
    let playing = !reduce, holdUntil = 0, stageStart = performance.now();
    if (reduce) { playBtn.textContent = 'Play'; playBtn.setAttribute('aria-pressed', 'false'); }

    function applyBuild() {
      groups.forEach((g, i) => {
        const ud = g.userData;
        g.visible = i <= stage;
        const p = i < stage ? 1 : i === stage ? prog : 0;
        const e = 1 - Math.pow(1 - p, 3);
        ud.plane.constant = ud.bottom - 0.02 + (ud.top - ud.bottom + 0.1) * e;
        g.traverse(o => { if (o.userData.temp) o.visible = i === stage; });
      });
      // starter bars and props stay until the next floor is built over them
      if (stage >= 4) g3.traverse(o => { if (o.userData.temp) o.visible = false; });
      const sc = (stage ? S[stage - 1].score : 0) + (S[stage].score - (stage ? S[stage - 1].score : 0)) * Math.min(1, prog);
      hud.pct.textContent = Math.round(sc) + '%';
      const C = +hud.ring.dataset.c; hud.ring.style.strokeDashoffset = (C * (1 - sc / 100)).toFixed(1);
      hud.ring.classList.toggle('done', sc >= 100);
      hud.name.textContent = S[stage].no + ' · ' + S[stage].short; hud.title.textContent = S[stage].title;
      btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === stage)); b.classList.toggle('built', i < stage); b.classList.toggle('cur', i === stage); });
    }
    function setStage(i, instant) {
      stage = Math.max(0, Math.min(N - 1, i)); prog = instant ? 1 : 0; stageStart = performance.now(); applyBuild();
    }

    // ---- Camera: slow orbit, drag to turn, idle resumes ----
    let az = 0.72, el = 0.42, dist = 40, vAz = reduce ? 0 : 0.0016, lastUser = 0, drag = null;
    const target = new T.Vector3(0, 3.4, 0);
    function place() {
      camera.position.set(target.x + dist * Math.cos(el) * Math.sin(az), target.y + dist * Math.sin(el), target.z + dist * Math.cos(el) * Math.cos(az));
      camera.lookAt(target);
    }
    function size() {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h;
      dist = w / h < 0.9 ? 52 : w / h < 1.25 ? 44 : 40; // keep the whole plot in frame on narrow screens
      camera.updateProjectionMatrix();
    }
    const onDown = e => { drag = { x: e.clientX, y: e.clientY, az, el }; lastUser = performance.now(); canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); };
    const onMove = e => { if (!drag) return; az = drag.az - (e.clientX - drag.x) * 0.008; el = Math.max(0.12, Math.min(1.2, drag.el + (e.clientY - drag.y) * 0.005)); lastUser = performance.now(); };
    const onUp = () => { drag = null; canvas.classList.remove('grab'); };
    const onKey = e => {
      const k = e.key; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return;
      e.preventDefault(); lastUser = performance.now();
      if (k === 'ArrowLeft') az -= 0.15; if (k === 'ArrowRight') az += 0.15;
      if (k === 'ArrowUp') el = Math.min(1.2, el + 0.08); if (k === 'ArrowDown') el = Math.max(0.12, el - 0.08);
    };
    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp); canvas.addEventListener('keydown', onKey);

    const onClick = e => {
      const b = e.target.closest('[data-clay]');
      if (b) { const i = +b.dataset.clay; setStage(i, i < stage || reduce); holdUntil = performance.now() + 9000; return; }
      const a = e.target.closest('[data-clay-act]'); if (!a) return;
      if (a.dataset.clayAct === 'play') {
        playing = !playing; a.textContent = playing ? 'Pause' : 'Play'; a.setAttribute('aria-pressed', String(playing));
        if (playing && !reduce) vAz = 0.0016; holdUntil = 0;
      } else if (a.dataset.clayAct === 'rebuild') { setStage(0, false); holdUntil = 0; if (!playing) { playing = true; playBtn.textContent = 'Pause'; playBtn.setAttribute('aria-pressed', 'true'); } }
    };
    sec.addEventListener('click', onClick);

    // ---- Loop: only while on screen and the tab is visible ----
    let alive = true, onScreen = false, raf = 0, prev = performance.now();
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) prev = performance.now(); }, { threshold: 0.05 });
    io.observe(canvas);
    const sunCold = lin(0xfff0dc), sunWarm = lin(0xffb46b), hemiCold = lin(0xdfe8f0), hemiWarm = lin(0x8e9bb0);
    const winOff = lin(0x000000), winOn = lin(0xffc979), boardOn = lin(0x6b4b00);
    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (!onScreen || document.hidden) return;
      const dt = Math.min(64, now - prev); prev = now;
      // build sequence
      if (playing && !reduce) {
        if (prog < 1) { prog = Math.min(1, prog + dt / 1500); applyBuild(); }
        else if (now > holdUntil) {
          const dwell = stage === N - 1 ? 5200 : 1100;
          if (now - stageStart > 1500 + dwell) { if (stage === N - 1) setStage(0, false); else setStage(stage + 1, false); }
        }
      } else if (prog < 1) { prog = Math.min(1, prog + dt / 900); applyBuild(); }
      // handover: golden hour, windows glow, board lights up
      const gTarget = stage === N - 1 ? Math.min(1, prog * 1.2) : 0;
      golden += (gTarget - golden) * Math.min(1, dt / 500);
      sun.color.copy(sunCold).lerp(sunWarm, golden * 0.75); sun.intensity = 1.7 - golden * 0.4;
      hemi.color.copy(hemiCold).lerp(hemiWarm, golden); hemi.intensity = 0.5 - golden * 0.1;
      glassMat.emissive.copy(winOff).lerp(winOn, golden * 0.85);
      boardMesh.material.emissive.copy(lin(0x3a2a00)).lerp(boardOn, golden);
      // camera: resume a slow orbit 2.5 s after the last touch
      if (!drag && !reduce && playing && now - lastUser > 2500) az += vAz * dt / 16.7;
      place(); renderer.render(scene, camera);
    }
    window.addEventListener('resize', size);
    size(); applyBuild(); place(); renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);

    return () => {
      alive = false; cancelAnimationFrame(raf); io.disconnect();
      window.removeEventListener('resize', size); sec.removeEventListener('click', onClick);
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      disposables.forEach(d => d.dispose && d.dispose());
      renderer.dispose();
    };
  }

  window.BC_CLAY = { html, mount };
})();
