/* SiteProve prototype: 3D model of a project, level by level, coloured by certification status.
   Drag to turn, use the slider to lift the floors apart, select a level to see its checks.
   Uses three.js (r128) from cdnjs. Dimensions are a sample footprint, not a survey. */
(function () {
  'use strict';
  const U = window.BC_UI, STATE = U.STATE;
  const COL = { verified: 0x4f9a6c, pending: 0xe2ad3a, failed: 0xc9564c, missing: 0xc9564c, upcoming: 0x9aa3a8 };

  function html(rec) {
    return '<div class="v3d" data-3d="' + rec.p.id + '">' +
      '<canvas tabindex="0" aria-label="3D model of ' + U.esc(rec.p.name) + ', level by level, coloured by check status. Drag or use the arrow keys to turn it."></canvas>' +
      '<div class="v3d-tip" role="status"></div>' +
      '<div class="v3d-ui"><label class="row" for="v3d-x">Lift floors apart <input id="v3d-x" type="range" min="0" max="100" value="' + (STATE.explode || 0) + '"></label>' +
      '<div class="v3d-seg" role="group" aria-label="Look"><button type="button" class="btn sm" data-v3d="mode" data-m="status" aria-pressed="' + (STATE.v3dMode !== 'clay') + '">Status colours</button><button type="button" class="btn sm" data-v3d="mode" data-m="clay" aria-pressed="' + (STATE.v3dMode === 'clay') + '">Clay</button></div>' +
      '<div class="v3d-seg" role="group" aria-label="View"><button type="button" class="btn sm" data-v3d="view" data-a="0" data-e="0.25">Front</button><button type="button" class="btn sm" data-v3d="view" data-a="1.5708" data-e="0.25">Side</button><button type="button" class="btn sm" data-v3d="view" data-a="-0.75" data-e="1.3">Top</button></div>' +
      '<button class="btn sm" data-v3d="reset" type="button">Reset view</button><span>Drag or use arrow keys to turn · select a level for its checks</span></div>' +
      '<p class="v3d-legend"><i class="lg-v"></i>Verified <i class="lg-p"></i>Pending <i class="lg-f"></i>Failed or missing <i class="lg-u"></i>Not started</p></div>';
  }

  function mount(root) {
    const box = root.querySelector('[data-3d]');
    if (!box) return () => {};
    const canvas = box.querySelector('canvas');
    if (!window.THREE) { box.innerHTML = '<div class="v3d-fallback">The 3D viewer could not load here. The drawing view shows the same record.</div>'; return () => {}; }
    const T = window.THREE;
    const rec = U.record(U.project(box.dataset['3d']));
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap; // real-3d: soft shadows
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.localClippingEnabled = true;
    const lin = hex => new T.Color(hex).convertSRGBToLinear();
    const clip = new T.Plane(new T.Vector3(0, -1, 0), reduce ? 999 : -0.7); // rises through the model on first show
    let clayMode = STATE.v3dMode === 'clay';
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36, 1, 0.1, 400);
    scene.add(new T.HemisphereLight(lin(0xf2f4f6), lin(0x8a7a68), 0.6));
    const sun = new T.DirectionalLight(lin(0xfff1e0), 1.25); // warm, fairly low sun so shadows read
    sun.position.set(20, 22, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3;
    Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 });
    scene.add(sun);

    // Ground: laterite plot with a faint grid
    const ground = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ color: lin(0xe6d7c8), roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.62; ground.receiveShadow = true; scene.add(ground);
    const grid = new T.GridHelper(60, 30, 0xb9a796, 0xc9b9a9); grid.position.y = -0.61; grid.material.opacity = 0.3; grid.material.transparent = true; scene.add(grid);

    const W = 12, Dz = 9, H = 3;
    const stageStatus = U.stageStatus;
    const byId = id => rec.stages.find(s => s.id === id);
    const levels = []; // { group, stage, baseY }

    const CLAY = { col: 0xd9d1c4, slab: 0xe2dbcf, wall: 0xeae4da, roof: 0xc4bbad };
    function mat(status, kind) {
      const up = status === 'upcoming';
      const m = new T.MeshStandardMaterial({ color: lin(COL[status]), roughness: 0.85, metalness: 0, transparent: true, opacity: up ? 0.12 : kind === 'wall' ? 0.5 : 0.94, depthWrite: !(up || kind === 'wall'), clippingPlanes: [clip], clipShadows: true });
      m.userData = { status, kind, up };
      return m;
    }
    function applyMode() {
      scene.traverse(o => {
        const m = o.material; if (!m || !m.userData || !m.userData.status) return;
        const d = m.userData;
        if (o.isLineSegments) { m.color.copy(lin(clayMode && !d.up ? COL[d.status] : d.up ? 0x7d878d : 0x1d2a33)); m.opacity = clayMode && !d.up ? 0.95 : d.up ? 0.5 : 0.55; return; }
        m.color.copy(lin(clayMode && !d.up ? (CLAY[d.kind] || CLAY.wall) : COL[d.status]));
        m.roughness = clayMode ? 0.95 : 0.85;
        m.opacity = d.up ? 0.12 : d.kind === 'wall' ? (clayMode ? 0.9 : 0.5) : 0.94;
        m.depthWrite = !(d.up || (d.kind === 'wall' && !clayMode));
        m.needsUpdate = true;
      });
    }
    function addBox(g, w, h, d, x, y, z, status, kind) {
      const geo = new T.BoxGeometry(w, h, d);
      const mesh = new T.Mesh(geo, mat(status, kind));
      mesh.position.set(x, y, z); mesh.castShadow = status !== 'upcoming' && kind !== 'wall'; mesh.receiveShadow = true;
      g.add(mesh);
      const lm = new T.LineBasicMaterial({ color: lin(status === 'upcoming' ? 0x7d878d : 0x1d2a33), transparent: true, opacity: status === 'upcoming' ? 0.5 : 0.55, clippingPlanes: [clip] });
      lm.userData = { status, kind, up: status === 'upcoming' };
      const edges = new T.LineSegments(new T.EdgesGeometry(geo), lm);
      edges.position.copy(mesh.position); g.add(edges);
      return mesh;
    }
    function storey(g, y0, status, withSlab) {
      const xs = [-W / 2, -W / 6, W / 6, W / 2], zs = [-Dz / 2, 0, Dz / 2];
      xs.forEach(x => zs.forEach(z => addBox(g, 0.3, H, 0.3, x, y0 + H / 2, z, status, 'col')));
      // walls with a window band left open
      [[W, 0.2, 0, -Dz / 2], [W, 0.2, 0, Dz / 2], [0.2, Dz, -W / 2, 0], [0.2, Dz, W / 2, 0]].forEach(([w, d, x, z]) => {
        addBox(g, w, 1.0, d, x, y0 + 0.5, z, status, 'wall');
        addBox(g, w, 0.6, d, x, y0 + H - 0.3, z, status, 'wall');
      });
      if (withSlab) addBox(g, W + 0.4, 0.22, Dz + 0.4, 0, y0 + H, 0, status, 'slab');
    }
    function level(stage, build, baseY) {
      if (!stage) return;
      const g = new T.Group();
      g.userData.stage = stage.id;
      build(g, stageStatus(stage));
      scene.add(g);
      levels.push({ group: g, stage, baseY });
    }

    const floors = rec.p.floors;
    level(byId('found'), (g, s) => { addBox(g, W + 1.2, 0.6, Dz + 1.2, 0, -0.3, 0, s, 'slab'); }, 0);
    level(byId('gf'), (g, s) => storey(g, 0, s, floors === 1 ? false : false), 1);
    for (let k = 1; k < floors; k++) level(byId('slab' + k), (g, s) => { addBox(g, W + 0.4, 0.22, Dz + 0.4, 0, k * H, 0, s, 'slab'); storey(g, k * H + 0.11, s, false); }, k + 1);
    level(byId('roof'), (g, s) => {
      const geo = new T.ConeGeometry(1, 1, 4, 1, false, Math.PI / 4);
      const m = new T.Mesh(geo, mat(s, 'roof'));
      m.scale.set((W + 1.2) / Math.SQRT2, 2.6, (Dz + 1.2) / Math.SQRT2);
      m.position.set(0, floors * H + 0.3 + 1.3, 0); m.castShadow = s !== 'upcoming';
      g.add(m);
      const lm = new T.LineBasicMaterial({ color: lin(0x1d2a33), transparent: true, opacity: 0.5, clippingPlanes: [clip] }); lm.userData = { status: s, kind: 'roof', up: s === 'upcoming' };
      const e = new T.LineSegments(new T.EdgesGeometry(geo), lm);
      e.scale.copy(m.scale); e.position.copy(m.position); g.add(e);
    }, floors + 1);

    // Camera orbit (drag), no scroll capture
    let az = STATE.az3d != null ? STATE.az3d : -0.75, el = 0.5, dist = 34, lastUser = STATE.az3d != null ? performance.now() : 0;
    const camEase = { az: null, el: null };
    const target = new T.Vector3(0, floors * H / 2, 0);
    function place() {
      camera.position.set(target.x + dist * Math.cos(el) * Math.sin(az), target.y + dist * Math.sin(el), target.z + dist * Math.cos(el) * Math.cos(az));
      camera.lookAt(target);
    }
    function size() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    let ex = (STATE.explode || 0) / 100;
    function applyExplode() { levels.forEach((l, i) => { l.group.position.y = ex * i * 2.2; }); target.y = floors * H / 2 + ex * levels.length * 1.1; dist = 34 + ex * 16; }

    const ray = new T.Raycaster(), ptr = new T.Vector2();
    const tip = box.querySelector('.v3d-tip');
    let hover = null, drag = null, moved = 0;
    function pick(ev) {
      const r = canvas.getBoundingClientRect();
      ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hits = ray.intersectObjects(levels.map(l => l.group), true).filter(h => h.object.type === 'Mesh');
      if (!hits.length) return null;
      let o = hits[0].object; while (o && !o.userData.stage) o = o.parent;
      return o ? levels.find(l => l.group === o) : null;
    }
    function highlight(l) {
      levels.forEach(x => x.group.traverse(o => { if (o.material && o.material.emissive) o.material.emissive.setHex(x === l ? 0x334455 : 0x000000); }));
    }
    function onDown(ev) { drag = { x: ev.clientX, y: ev.clientY, az, el }; moved = 0; lastUser = performance.now(); camEase.az = null; canvas.setPointerCapture && canvas.setPointerCapture(ev.pointerId); }
    function onMove(ev) {
      if (drag) {
        const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
        az = drag.az - dx * 0.008; el = Math.max(0.08, Math.min(1.35, drag.el + dy * 0.006)); STATE.az3d = az; lastUser = performance.now();
        return;
      }
      const l = pick(ev);
      if (l !== hover) { hover = l; highlight(l); }
      if (l) {
        const r = box.getBoundingClientRect();
        tip.style.display = 'block'; tip.style.left = (ev.clientX - r.left + 14) + 'px'; tip.style.top = (ev.clientY - r.top + 10) + 'px';
        tip.innerHTML = '<b>' + U.esc(l.stage.name) + '</b><br>' + U.STATUS_TEXT[stageStatus(l.stage)];
      } else tip.style.display = 'none';
    }
    function onUp(ev) {
      const wasDrag = drag && moved > 5; drag = null;
      if (wasDrag) return;
      const l = pick(ev);
      if (l) { STATE.elevSel = { project: rec.p.id, stage: l.stage.id }; window.BC_APP.render(); }
    }
    function onLeave() { tip.style.display = 'none'; if (hover) { hover = null; highlight(null); } }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointerleave', onLeave);
    const slider = box.querySelector('#v3d-x');
    const onSlide = () => { ex = slider.value / 100; STATE.explode = +slider.value; applyExplode(); };
    slider.addEventListener('input', onSlide);
    const onReset = ev => {
      const b = ev.target.closest('[data-v3d]'); if (!b) return;
      const k = b.dataset.v3d;
      if (k === 'reset') { camEase.az = -0.75; camEase.el = 0.5; STATE.az3d = null; lastUser = 0; ex = 0; slider.value = 0; STATE.explode = 0; applyExplode(); }
      if (k === 'view') { camEase.az = +b.dataset.a; camEase.el = +b.dataset.e; lastUser = performance.now() + 4000; }
      if (k === 'mode') { clayMode = b.dataset.m === 'clay'; STATE.v3dMode = clayMode ? 'clay' : 'status'; box.querySelectorAll('[data-v3d=mode]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); applyMode(); }
    };
    const onKey = ev => {
      const k = ev.key; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return;
      ev.preventDefault(); lastUser = performance.now(); camEase.az = null;
      if (k === 'ArrowLeft') az -= 0.15; if (k === 'ArrowRight') az += 0.15;
      if (k === 'ArrowUp') el = Math.min(1.35, el + 0.08); if (k === 'ArrowDown') el = Math.max(0.08, el - 0.08);
      STATE.az3d = az;
    };
    canvas.addEventListener('keydown', onKey);
    box.addEventListener('click', onReset);
    const sel = STATE.elevSel && STATE.elevSel.project === rec.p.id ? levels.find(l => l.stage.id === STATE.elevSel.stage) : null;
    if (sel) highlight(sel);

    let alive = true, raf = 0, onScreen = true;
    // real-3d: stop drawing when the model is off screen or the tab is hidden
    const vis = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }) : null;
    if (vis) vis.observe(canvas);
    function loop() {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (!onScreen || document.hidden) return;
      const now = performance.now();
      if (clip.constant < 900) { // rise floor by floor on first show, then switch the clip off
        const topY = floors * H + 3.4 + ex * levels.length * 2.2;
        clip.constant = Math.min(topY, clip.constant + 0.09);
        if (clip.constant >= topY) clip.constant = 999;
      }
      if (camEase.az != null) { az += (camEase.az - az) * 0.08; el += (camEase.el - el) * 0.08; if (Math.abs(camEase.az - az) < 0.002) camEase.az = null; }
      else if (!reduce && !drag && now - lastUser > 3000) az += 0.0022; // slow turn resumes 3 s after the last touch
      place(); renderer.render(scene, camera);
    }
    applyMode(); size(); applyExplode(); loop();
    window.addEventListener('resize', size);
    return () => {
      alive = false; cancelAnimationFrame(raf); if (vis) vis.disconnect(); canvas.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', size);
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      renderer.dispose();
    };
  }

  window.BC_3D = { html, mount };
})();
