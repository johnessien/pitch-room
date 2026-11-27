/* BuildCheck site model. Builds a lit, textured 3D scene of a building or road at any stage,
   with crews, plant, stockpiles and pole cameras. Used live (mount) and for still images (snap). */
(function () {
  const T = window.THREE;
  function seeded(seed) { let s = Math.abs(seed | 0) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  // ---------- procedural textures ----------
  const TEX = {};
  function canvasTex(key, size, draw, rx, ry) {
    if (!TEX[key]) {
      const c = document.createElement('canvas'); c.width = c.height = size;
      draw(c.getContext('2d'), size, seeded(key.length * 977 + size));
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      TEX[key] = t;
    }
    const t = TEX[key].clone(); t.needsUpdate = true; t.repeat.set(rx || 1, ry || rx || 1); return t;
  }
  function speckle(g, n, s, R, cols, r0, r1, a) {
    for (let i = 0; i < n; i++) { g.globalAlpha = a == null ? 0.5 + R() * 0.5 : a; g.fillStyle = cols[(R() * cols.length) | 0]; const r = r0 + R() * (r1 - r0); g.beginPath(); g.arc(R() * s, R() * s, r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  function blotch(g, n, s, R, cols, r0, r1, a) {
    for (let i = 0; i < n; i++) {
      const x = R() * s, y = R() * s, r = r0 + R() * (r1 - r0); const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, cols[(R() * cols.length) | 0]); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.globalAlpha = 1;
  }
  const tx = {
    soil: (rx, ry) => canvasTex('soil', 512, (g, s, R) => {
      g.fillStyle = '#9b5d38'; g.fillRect(0, 0, s, s);
      blotch(g, 60, s, R, ['#8a4f2e', '#a96c43', '#7d4628', '#b27a50'], 30, 120, 0.55);
      speckle(g, 5000, s, R, ['#6e3d22', '#c08a5e', '#5b3420', '#d1a074'], 0.4, 1.6);
      g.strokeStyle = 'rgba(60,32,18,.3)'; g.lineWidth = 7;
      for (let k = 0; k < 3; k++) { const y = R() * s, a = 60 * (R() - .5), b = 90 * (R() - .5); [0, 22].forEach(o => { g.beginPath(); g.moveTo(0, y + o); g.bezierCurveTo(s * .3, y + o + a, s * .7, y + o + b, s, y + o); g.stroke(); }); }
    }, rx, ry),
    grass: (rx) => canvasTex('grass', 512, (g, s, R) => {
      g.fillStyle = '#6b7434'; g.fillRect(0, 0, s, s);
      blotch(g, 70, s, R, ['#56622a', '#7f8840', '#8c7a45', '#4b5a26'], 30, 110, 0.6);
      speckle(g, 6000, s, R, ['#3f4d1e', '#93a050', '#a39062', '#596a2c'], 0.4, 1.5);
    }, rx),
    concrete: (rx) => canvasTex('concrete', 256, (g, s, R) => {
      g.fillStyle = '#b8b4aa'; g.fillRect(0, 0, s, s);
      blotch(g, 30, s, R, ['#a8a399', '#c6c2b9', '#9d988e'], 20, 70, 0.5);
      speckle(g, 2200, s, R, ['#8f8a80', '#d4d0c7', '#7f7a71'], 0.3, 1.1, 0.5);
      g.strokeStyle = 'rgba(80,76,68,.22)'; g.lineWidth = 1; for (let y = 0; y < s; y += 64) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(s, y + .5); g.stroke(); }
    }, rx),
    block: (rx, ry) => canvasTex('block', 256, (g, s, R) => {
      g.fillStyle = '#8f8b82'; g.fillRect(0, 0, s, s);
      const bw = 64, bh = 32;
      for (let row = 0; row < s / bh; row++) for (let col = -1; col < s / bw + 1; col++) {
        const x = col * bw + (row % 2 ? bw / 2 : 0), y = row * bh; const v = 160 + (R() * 26 | 0);
        g.fillStyle = `rgb(${v},${v - 3},${v - 10})`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
      speckle(g, 1800, s, R, ['#7c786f', '#c9c5bb'], 0.3, 1, 0.45);
    }, rx, ry),
    asphalt: (rx, ry) => canvasTex('asphalt', 256, (g, s, R) => { g.fillStyle = '#2c2e31'; g.fillRect(0, 0, s, s); speckle(g, 4500, s, R, ['#45484c', '#1d1f21', '#5a5d61', '#3a3c3f'], 0.3, 1.2); }, rx, ry),
    stone: (rx, ry) => canvasTex('stone', 256, (g, s, R) => { g.fillStyle = '#86847f'; g.fillRect(0, 0, s, s); speckle(g, 3800, s, R, ['#a19e98', '#5f5d59', '#b4b0a9', '#706e69'], 0.6, 2.2); }, rx, ry),
    laterite: (rx, ry) => canvasTex('laterite', 256, (g, s, R) => { g.fillStyle = '#b4784a'; g.fillRect(0, 0, s, s); speckle(g, 3800, s, R, ['#9a5f36', '#cf9a6b', '#8a5230', '#c48558'], 0.5, 1.8); }, rx, ry),
    subgrade: (rx, ry) => canvasTex('subgrade', 256, (g, s, R) => {
      g.fillStyle = '#8f5333'; g.fillRect(0, 0, s, s); speckle(g, 3000, s, R, ['#7a452a', '#a86a43', '#6c3c24'], 0.5, 1.6);
      g.strokeStyle = 'rgba(60,30,15,.22)'; g.lineWidth = 3; for (let x = 0; x < s; x += 18) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); }
    }, rx, ry),
    ply: (rx) => canvasTex('ply', 256, (g, s, R) => {
      g.fillStyle = '#c49a62'; g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(120,80,40,.25)'; for (let i = 0; i < 60; i++) { g.lineWidth = 0.5 + R() * 1.5; g.beginPath(); const y = R() * s; g.moveTo(0, y); g.bezierCurveTo(s * .3, y + 8 * (R() - .5), s * .6, y + 8 * (R() - .5), s, y); g.stroke(); }
      g.strokeStyle = 'rgba(70,45,20,.5)'; g.lineWidth = 2; g.strokeRect(1, 1, s - 2, s / 2 - 2); g.strokeRect(1, s / 2, s - 2, s / 2 - 2);
    }, rx),
    sheet: (rx, ry) => canvasTex('sheet', 128, (g, s) => { for (let x = 0; x < s; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, '#2f4d3d'); gr.addColorStop(.5, '#4a6e58'); gr.addColorStop(1, '#2a4436'); g.fillStyle = gr; g.fillRect(x, 0, 8, s); } }, rx, ry),
    roof: (rx, ry) => canvasTex('roofsheet', 128, (g, s) => { for (let x = 0; x < s; x += 10) { const gr = g.createLinearGradient(x, 0, x + 10, 0); gr.addColorStop(0, '#6d7b84'); gr.addColorStop(.5, '#9aa8b1'); gr.addColorStop(1, '#66737c'); g.fillStyle = gr; g.fillRect(x, 0, 10, s); } }, rx, ry),
    render: (rx) => canvasTex('render', 256, (g, s, R) => { g.fillStyle = '#d9d0bd'; g.fillRect(0, 0, s, s); blotch(g, 30, s, R, ['#cfc4ae', '#e3dbc9', '#c3b69c'], 20, 80, 0.5); speckle(g, 1500, s, R, ['#bfb39a', '#ebe4d6'], 0.3, 1, 0.4); }, rx),
    sky: () => canvasTex('sky', 256, (g, s) => { const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#5f87a8'); gr.addColorStop(0.55, '#a9bfcd'); gr.addColorStop(0.8, '#dcd3c2'); gr.addColorStop(1, '#e6d9c3'); g.fillStyle = gr; g.fillRect(0, 0, s, s); })
  };

  // ---------- materials ----------
  function M(o) { return new T.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o)); }
  function mats() {
    return {
      concrete: M({ map: tx.concrete(1) }), concreteFresh: M({ map: tx.concrete(1), color: 0x9d9a93, roughness: 0.6 }),
      block: M({ map: tx.block(2, 2) }), render: M({ map: tx.render(2) }), ply: M({ map: tx.ply(1) }),
      rebar: M({ color: 0x6e3d22, roughness: 0.55, metalness: 0.55 }), steel: M({ color: 0x9aa5ad, roughness: 0.45, metalness: 0.7 }),
      scaffold: M({ color: 0xb9c0c4, roughness: 0.4, metalness: 0.75 }), board: M({ color: 0x9a7a4c, roughness: 0.95 }),
      yellow: M({ color: 0xd9a21b, roughness: 0.55, metalness: 0.2 }), dark: M({ color: 0x262a2e, roughness: 0.7 }),
      glass: M({ color: 0x2e3e48, roughness: 0.15, metalness: 0.6 }), sheet: M({ map: tx.sheet(1), side: T.DoubleSide }),
      roof: M({ map: tx.roof(1), roughness: 0.5, metalness: 0.5, side: T.DoubleSide }), timber: M({ color: 0x7b5a36 }),
      bag: M({ color: 0xd8d2c2, roughness: 1 }), sand: M({ color: 0xcfae7a, roughness: 1 }), aggregate: M({ map: tx.stone(1), roughness: 1 }),
      leaf: M({ color: 0x4f6b2c, roughness: 0.9, flatShading: true }), leaf2: M({ color: 0x3e5a25, roughness: 0.9, flatShading: true }), trunk: M({ color: 0x5a4330 }),
      cone: M({ color: 0xe8611c, roughness: 0.6 }), white: M({ color: 0xe9e7e1, roughness: 0.6 }),
      ghost: new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 }),
      ghostFill: new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false }),
      fail: new T.MeshBasicMaterial({ color: 0xd8473b, transparent: true, opacity: 0.4, depthWrite: false }),
      lane: new T.MeshBasicMaterial({ color: 0xf1ead0 }),
      vest: M({ color: 0xff7a1a, roughness: 0.6, emissive: 0x3a1500 }), vest2: M({ color: 0xc9e52b, roughness: 0.6, emissive: 0x1d2400 }),
      skin: M({ color: 0x5b3a26, roughness: 0.7 }), trouser: M({ color: 0x2b3440 }),
      helmet: M({ color: 0xf2f0ea, roughness: 0.35 }), helmetY: M({ color: 0xf0c419, roughness: 0.35 })
    };
  }

  // ---------- helpers ----------
  function box(g, m, w, h, d, x, y, z, ud) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (ud) o.userData = ud; g.add(o); return o; }
  function ghost(g, mt, w, h, d, x, y, z, ud) {
    const geo = new T.BoxGeometry(w, h, d);
    const f = new T.Mesh(geo, mt.ghostFill); f.position.set(x, y, z); if (ud) f.userData = ud; g.add(f);
    const e = new T.LineSegments(new T.EdgesGeometry(geo), mt.ghost); e.position.set(x, y, z); g.add(e); return f;
  }
  function inst(g, m, list, r, seg) {
    if (!list.length) return null;
    const im = new T.InstancedMesh(new T.CylinderGeometry(r, r, 1, seg), m, list.length);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), s = new T.Vector3();
    list.forEach((l, i) => { a.set(l[0], l[1], l[2]); b.set(l[3], l[4], l[5]); d.subVectors(b, a); const L = d.length() || 0.001; q.setFromUnitVectors(up, d.normalize()); s.set(1, L, 1); m4.compose(a.clone().add(b).multiplyScalar(0.5), q, s); im.setMatrixAt(i, m4); });
    im.castShadow = true; im.receiveShadow = true; g.add(im); return im;
  }
  const bars = (g, mt, list) => inst(g, mt.rebar, list, 0.014, 4);
  const tubes = (g, m, list, r) => inst(g, m, list, r, 6);
  function tree(g, mt, x, z, s, R) {
    const t = new T.Group(); const h = 2.2 * s;
    const tr = new T.Mesh(new T.CylinderGeometry(0.12 * s, 0.18 * s, h, 6), mt.trunk); tr.position.y = h / 2; tr.castShadow = true; t.add(tr);
    for (let i = 0; i < 3; i++) { const c = new T.Mesh(new T.IcosahedronGeometry((1.2 + R() * 0.6) * s, 0), R() > .5 ? mt.leaf : mt.leaf2); c.position.set((R() - .5) * s, h + (0.4 + i * 0.5) * s, (R() - .5) * s); c.castShadow = true; t.add(c); }
    t.position.set(x, 0, z); g.add(t);
  }
  function palm(g, mt, x, z, s, R) {
    const t = new T.Group(); const h = 6 * s;
    const tr = new T.Mesh(new T.CylinderGeometry(0.12 * s, 0.2 * s, h, 6), mt.trunk); tr.position.y = h / 2; tr.castShadow = true; t.add(tr);
    for (let i = 0; i < 7; i++) { const f = new T.Mesh(new T.ConeGeometry(0.35 * s, 3 * s, 3), mt.leaf); const a = i / 7 * Math.PI * 2; f.position.set(Math.cos(a) * 1.2 * s, h - 0.2, Math.sin(a) * 1.2 * s); f.rotation.set(Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9); f.castShadow = true; t.add(f); }
    t.position.set(x, 0, z); t.rotation.z = (R() - .5) * 0.12; g.add(t);
  }
  function house(g, mt, x, z, w, d, rot) {
    const h = new T.Group(); box(h, mt.render, w, 2.8, d, 0, 1.4, 0);
    const r = new T.Mesh(new T.CylinderGeometry(0.01, Math.max(w, d) * 0.72, 1.4, 4), mt.roof); r.rotation.y = Math.PI / 4; r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); r.position.y = 3.5; r.castShadow = true; h.add(r);
    box(h, mt.glass, 1, 1, 0.05, w * 0.25, 1.6, d / 2 + 0.01); box(h, mt.glass, 1, 1, 0.05, -w * 0.25, 1.6, d / 2 + 0.01);
    h.position.set(x, 0, z); h.rotation.y = rot || 0; g.add(h);
  }
  function worker(mt, idle, yellowHat) {
    const w = new T.Group();
    const legL = new T.Mesh(new T.BoxGeometry(0.13, 0.8, 0.16), mt.trouser); legL.position.set(-0.09, 0.4, 0); w.add(legL);
    const legR = legL.clone(); legR.position.x = 0.09; w.add(legR);
    const torso = new T.Mesh(new T.BoxGeometry(0.42, 0.6, 0.24), idle ? mt.vest2 : mt.vest); torso.position.y = 1.12; w.add(torso);
    const armL = new T.Mesh(new T.BoxGeometry(0.1, 0.55, 0.12), mt.skin); armL.position.set(-0.27, 1.12, 0); w.add(armL);
    const armR = armL.clone(); armR.position.x = 0.27; w.add(armR);
    const head = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), mt.skin); head.position.y = 1.58; w.add(head);
    const hat = new T.Mesh(new T.SphereGeometry(0.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), yellowHat ? mt.helmetY : mt.helmet); hat.position.y = 1.62; w.add(hat);
    w.traverse(o => { o.castShadow = true; });
    w.userData.limbs = { legL, legR, armL, armR };
    return w;
  }
  function wheel(g, mt, r, wd, x, y, z) { const w = new T.Mesh(new T.CylinderGeometry(r, r, wd, 16), mt.dark); w.rotation.x = Math.PI / 2; w.position.set(x, y, z); g.add(w); }
  function roller(g, mt, x, z, rot) {
    const r = new T.Group();
    const drum = new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 2.0, 20), mt.steel); drum.rotation.x = Math.PI / 2; drum.position.set(1.3, 0.75, 0); r.add(drum);
    box(r, mt.yellow, 2.4, 1.1, 1.8, -0.4, 1.0, 0); box(r, mt.dark, 0.9, 0.9, 1.2, -0.2, 2.0, 0); box(r, mt.glass, 0.85, 0.6, 1.1, -0.2, 2.05, 0);
    [-0.7, 0.7].forEach(zz => wheel(r, mt, 0.55, 0.4, -1.1, 0.55, zz));
    r.traverse(o => o.castShadow = true); r.position.set(x, 0, z); r.rotation.y = rot || 0; g.add(r); return r;
  }
  function tipper(g, mt, x, z, rot) {
    const r = new T.Group();
    box(r, mt.white, 1.8, 1.6, 2.2, 2.4, 1.4, 0); box(r, mt.glass, 0.1, 0.7, 1.9, 3.31, 1.8, 0);
    box(r, mt.yellow, 4.2, 1.2, 2.3, -0.8, 1.6, 0); box(r, mt.dark, 6.0, 0.3, 1.6, 0.4, 0.75, 0);
    [-2.2, -1.2, 2.4].forEach(xx => [-1, 1].forEach(zz => wheel(r, mt, 0.45, 0.35, xx, 0.45, zz)));
    r.traverse(o => o.castShadow = true); r.position.set(x, 0, z); r.rotation.y = rot || 0; g.add(r); return r;
  }
  function grader(g, mt, x, z, rot) {
    const r = new T.Group();
    box(r, mt.yellow, 5.4, 0.5, 0.7, 0, 1.3, 0); box(r, mt.yellow, 1.8, 1.4, 1.9, -2.0, 1.4, 0); box(r, mt.glass, 1.2, 0.9, 1.5, -0.9, 2.3, 0); box(r, mt.steel, 0.15, 0.5, 2.6, 0.6, 0.45, 0);
    [-2.4, -1.4, 2.4].forEach(xx => [-0.9, 0.9].forEach(zz => wheel(r, mt, 0.5, 0.4, xx, 0.5, zz)));
    r.traverse(o => o.castShadow = true); r.position.set(x, 0, z); r.rotation.y = rot || 0; g.add(r); return r;
  }
  function trafficCone(g, mt, x, z) { const c = new T.Mesh(new T.ConeGeometry(0.18, 0.6, 10), mt.cone); c.position.set(x, 0.3, z); c.castShadow = true; g.add(c); const b = new T.Mesh(new T.CylinderGeometry(0.11, 0.13, 0.08, 10), mt.white); b.position.set(x, 0.32, z); g.add(b); }
  function poleCam(g, mt, x, z, h, look) {
    const p = new T.Group();
    const pole = new T.Mesh(new T.CylinderGeometry(0.07, 0.11, h, 8), mt.steel); pole.position.y = h / 2; p.add(pole);
    const head = new T.Mesh(new T.BoxGeometry(0.22, 0.22, 0.42), mt.white); head.position.set(0, h - 0.28, 0.45); p.add(head);
    const arm = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.6), mt.steel); arm.position.set(0, h - 0.12, 0.25); p.add(arm);
    const panel = new T.Mesh(new T.BoxGeometry(0.6, 0.03, 0.4), mt.glass); panel.position.set(0, h * 0.62, -0.2); panel.rotation.x = 0.5; p.add(panel);
    p.traverse(o => o.castShadow = true);
    p.position.set(x, 0, z); p.lookAt(look.x, 0, look.z); g.add(p);
    return new T.Vector3(x, h - 0.28, z);
  }
  function fence(g, mt, W, D, gate) {
    const H = 2.2, segs = [[-W / 2, -D / 2, W / 2, -D / 2], [W / 2, -D / 2, W / 2, D / 2], [-W / 2, -D / 2, -W / 2, D / 2], [-W / 2, D / 2, -gate / 2, D / 2], [gate / 2, D / 2, W / 2, D / 2]];
    segs.forEach(([x1, z1, x2, z2]) => {
      const L = Math.hypot(x2 - x1, z2 - z1); const m = mt.sheet.clone(); m.map = tx.sheet(L / 1.2, 1);
      const s = new T.Mesh(new T.PlaneGeometry(L, H), m); s.position.set((x1 + x2) / 2, H / 2, (z1 + z2) / 2); s.rotation.y = -Math.atan2(z2 - z1, x2 - x1); s.castShadow = true; s.receiveShadow = true; g.add(s);
    });
  }
  function stack(g, m, nx, ny, nz, w, h, d, x, z, gap) {
    const im = new T.InstancedMesh(new T.BoxGeometry(w, h, d), m, nx * ny * nz); const m4 = new T.Matrix4(); let i = 0;
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) for (let c = 0; c < nz; c++) { m4.makeTranslation(x + a * (w + gap) - nx * (w + gap) / 2, h / 2 + b * h, z + c * (d + gap) - nz * (d + gap) / 2); im.setMatrixAt(i++, m4); }
    im.castShadow = true; im.receiveShadow = true; g.add(im); return im;
  }

  // ---------- building ----------
  function buildBuilding(work, env, mt, p, stages, view) {
    const W = 14, D = 10, H = 3.2, F = p.floors || 2, cur = view.stage, slabsDone = view.slabs;
    const st = i => i < cur ? 'done' : i === cur ? 'now' : 'next';
    const info = (si, part, extra) => Object.assign({ stage: stages[si].n, part, desc: stages[si].d, hold: !!stages[si].hold, idx: si, state: st(si) }, extra || {});
    const anchors = [];
    const R = seeded(p.id.length * 31 + (p.floors || 1));
    fence(env, mt, 34, 26, 5);
    const office = new T.Group(); box(office, mt.white, 6, 2.6, 2.4, 0, 1.3, 0); box(office, mt.glass, 1.2, 0.8, 0.04, -1.4, 1.6, 1.21); box(office, mt.glass, 1.2, 0.8, 0.04, 1.4, 1.6, 1.21); box(office, mt.dark, 0.9, 2, 0.04, 0, 1.0, 1.21);
    office.position.set(-12, 0, 9.5); env.add(office);
    // site board at the gate
    const brd = new T.Group(); box(brd, mt.white, 1.6, 1.1, 0.06, 0, 1.9, 0); box(brd, mt.steel, 0.06, 1.4, 0.06, -0.6, 0.7, 0); box(brd, mt.steel, 0.06, 1.4, 0.06, 0.6, 0.7, 0); box(brd, mt.dark, 0.42, 0.42, 0.07, 0.45, 1.9, 0.01); brd.position.set(-4.2, 0, 13.1); env.add(brd);
    anchors.push({ id: 'board', kind: 'board', pos: new T.Vector3(-4.2, 3.0, 13.1), title: 'QR site board' });
    // material yard
    const yard = new T.Group(); env.add(yard);
    bars(yard, mt, Array.from({ length: 36 }, (_, i) => { const z = 9.4 + (i % 12) * 0.05, y = 0.18 + Math.floor(i / 12) * 0.05; return [6, y, z, 12, y, z]; }));
    [6.4, 9, 11.6].forEach(x => box(yard, mt.timber, 0.1, 0.12, 1.2, x, 0.06, 9.7));
    stack(yard, mt.bag, 4, 5, 3, 0.62, 0.16, 0.42, 9, 6.4, 0.02);
    const sand = new T.Mesh(new T.ConeGeometry(2.0, 1.4, 18), mt.sand); sand.position.set(13.5, 0.7, 4); sand.scale.z = 0.8; sand.receiveShadow = sand.castShadow = true; yard.add(sand);
    const agg = new T.Mesh(new T.ConeGeometry(1.7, 1.1, 18), mt.aggregate); agg.position.set(13.5, 0.55, 0); agg.castShadow = agg.receiveShadow = true; yard.add(agg);
    stack(yard, mt.block, 3, 5, 3, 0.45, 0.22, 0.22, 13, -5, 0.02);
    const mix = new T.Group(); const drum = new T.Mesh(new T.CylinderGeometry(0.45, 0.65, 1.1, 14), mt.yellow); drum.rotation.z = 1.0; drum.position.set(0, 1.0, 0); mix.add(drum); box(mix, mt.dark, 1.2, 0.2, 0.8, 0, 0.4, 0); mix.position.set(7.5, 0, -9.5); mix.traverse(o => o.castShadow = true); env.add(mix);
    anchors.push({ id: 'yard', kind: 'yard', pos: new T.Vector3(9, 1.8, 8), title: 'Material yard' });
    house(env, mt, -26, -6, 9, 7, 0.1); house(env, mt, 25, -14, 8, 7, -0.2); house(env, mt, -4, -24, 11, 7, 0.05); house(env, mt, 22, 18, 7, 6, 0.3);
    [[-20, 15], [-24, 4], [19, 6], [16, -20], [-18, -19], [28, 2], [-30, 12], [6, 22]].forEach(([x, z], i) => (i % 3 === 0 ? palm : tree)(env, mt, x, z, 0.9 + R() * 0.5, R));

    [[-W / 2 - 1, -D / 2 - 1], [W / 2 + 1, -D / 2 - 1], [-W / 2 - 1, D / 2 + 1], [W / 2 + 1, D / 2 + 1]].forEach(([x, z]) => box(work, mt.timber, 0.08, 0.7, 0.08, x, 0.35, z));
    if (cur <= 1) { const ln = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W, 0.01, D)), new T.LineBasicMaterial({ color: 0xffffff })); ln.position.y = 0.02; work.add(ln); }
    const fs = st(1);
    if (fs === 'next') ghost(work, mt, W + 0.8, 0.3, D + 0.8, 0, 0.15, 0, info(1, 'Strip foundation'));
    else if (fs === 'now') {
      box(work, mt.concreteFresh, W + 0.8, 0.1, D + 0.8, 0, 0.05, 0, info(1, 'Strip foundation'));
      const L = []; for (let k = 0; k < 4; k++) { const y = 0.12 + k * 0.06; L.push([-W / 2, y, -D / 2, W / 2, y, -D / 2], [-W / 2, y, D / 2, W / 2, y, D / 2], [-W / 2, y, -D / 2, -W / 2, y, D / 2], [W / 2, y, -D / 2, W / 2, y, D / 2]); }
      bars(work, mt, L);
      anchors.push({ id: 'hold', kind: 'hold', pos: new T.Vector3(W / 2 + 0.6, 1.4, -D / 2), title: 'Foundation reinforcement', ref: 'Foundation' });
    } else box(work, mt.concrete, W + 0.8, 0.3, D + 0.8, 0, 0.0, 0, info(1, 'Strip foundation'));
    const gs = st(2);
    if (gs === 'next') ghost(work, mt, W, 0.25, D, 0, 0.27, 0, info(2, 'Ground slab'));
    else if (gs === 'now') {
      box(work, mt.ply, W, 0.05, D, 0, 0.17, 0, info(2, 'Ground slab'));
      const L = []; for (let x = -W / 2 + 0.2; x < W / 2; x += 0.3) L.push([x, 0.24, -D / 2 + 0.1, x, 0.24, D / 2 - 0.1]); for (let z = -D / 2 + 0.2; z < D / 2; z += 0.3) L.push([-W / 2 + 0.1, 0.26, z, W / 2 - 0.1, 0.26, z]);
      bars(work, mt, L);
    } else box(work, mt.concrete, W, 0.25, D, 0, 0.27, 0, info(2, 'Ground slab'));
    const colXs = [-W / 2 + 0.3, -W / 6, W / 6, W / 2 - 0.3], colZs = [-D / 2 + 0.3, 0, D / 2 - 0.3];
    let topY = 0.4;
    for (let lv = 0; lv < F; lv++) {
      const y0 = 0.4 + lv * H;
      const cs = lv === 0 ? st(3) : cur < 4 ? 'next' : cur > 4 ? 'done' : (slabsDone >= lv ? (slabsDone > lv ? 'done' : 'now') : 'next');
      const colInfo = lv === 0 ? info(3, 'Ground floor columns and walls') : info(4, `Level ${lv} columns and walls`, { state: cs });
      const ch = H - 0.25;
      colXs.forEach(x => colZs.forEach(z => {
        if (cs === 'next') ghost(work, mt, 0.3, ch, 0.3, x, y0 + ch / 2, z, colInfo);
        else if (cs === 'now') {
          box(work, mt.ply, 0.36, ch * 0.55, 0.36, x, y0 + ch * 0.275, z, colInfo);
          bars(work, mt, [[x - .1, y0, z - .1, x - .1, y0 + ch + .6, z - .1], [x + .1, y0, z - .1, x + .1, y0 + ch + .6, z - .1], [x - .1, y0, z + .1, x - .1, y0 + ch + .6, z + .1], [x + .1, y0, z + .1, x + .1, y0 + ch + .6, z + .1]]);
        } else box(work, mt.concrete, 0.3, ch, 0.3, x, y0 + ch / 2, z, colInfo);
      }));
      if (cs === 'done') {
        const wallH = H - 0.25, ud = Object.assign({}, colInfo, { state: 'done' });
        [-D / 2 + 0.3, D / 2 - 0.3].forEach(z => {
          for (let b = 0; b < 3; b++) {
            const x0 = colXs[b] + 0.15, x1 = colXs[b + 1] - 0.15, wdt = x1 - x0, cx = (x0 + x1) / 2;
            box(work, mt.block, wdt, 0.9, 0.2, cx, y0 + 0.45, z, ud);
            box(work, mt.block, wdt, 0.5, 0.2, cx, y0 + wallH - 0.25, z, ud);
            box(work, mt.block, wdt * 0.25, wallH - 1.4, 0.2, x0 + wdt * 0.125, y0 + 0.9 + (wallH - 1.4) / 2, z, ud);
            box(work, mt.block, wdt * 0.25, wallH - 1.4, 0.2, x1 - wdt * 0.125, y0 + 0.9 + (wallH - 1.4) / 2, z, ud);
          }
        });
        [-W / 2 + 0.3, W / 2 - 0.3].forEach(x => { for (let b = 0; b < 2; b++) { const z0 = colZs[b] + 0.15, z1 = colZs[b + 1] - 0.15; box(work, mt.block, 0.2, wallH, z1 - z0, x, y0 + wallH / 2, (z0 + z1) / 2, ud); } });
      }
      const yTop = y0 + H - 0.12;
      if (lv < F - 1) {
        const ss = cur < 4 ? 'next' : cur > 4 ? 'done' : (slabsDone > lv ? 'done' : slabsDone === lv ? 'now' : 'next');
        const name = lv === 0 ? 'First-floor slab' : lv === 1 ? 'Second-floor slab' : `Level ${lv + 1} slab`;
        const sInfo = info(4, name, { state: ss });
        if (ss === 'next') ghost(work, mt, W, 0.25, D, 0, yTop, 0, sInfo);
        else if (ss === 'now') {
          box(work, mt.ply, W, 0.04, D, 0, yTop - 0.1, 0, sInfo);
          const L = []; for (let x = -W / 2 + 0.15; x < W / 2; x += 0.2) L.push([x, yTop - 0.04, -D / 2 + 0.05, x, yTop - 0.04, D / 2 - 0.05]); for (let z = -D / 2 + 0.15; z < D / 2; z += 0.2) L.push([-W / 2 + 0.05, yTop - 0.01, z, W / 2 - 0.05, yTop - 0.01, z]);
          bars(work, mt, L);
          const P = []; for (let x = -W / 2 + 1; x < W / 2; x += 1.6) for (let z = -D / 2 + 1; z < D / 2; z += 1.6) P.push([x, y0, z, x, yTop - 0.12, z]);
          tubes(work, mt.scaffold, P, 0.025);
          anchors.push({ id: 'hold', kind: 'hold', pos: new T.Vector3(W / 2 - 1, yTop + 1.4, -D / 2 + 1), title: name + ' reinforcement', ref: 'Upper slabs' });
          topY = yTop;
        } else { box(work, mt.concrete, W, 0.25, D, 0, yTop, 0, sInfo); topY = yTop; }
      } else {
        const rs = st(5); const rInfo = info(5, 'Roof', { state: rs });
        if (rs === 'next') {
          const geo = new T.CylinderGeometry(0.01, (W / 2 + 0.6), 2.2, 4, 1);
          const e = new T.LineSegments(new T.EdgesGeometry(geo), mt.ghost); e.rotation.y = Math.PI / 4; e.scale.set(1, 1, D / W); e.position.set(0, yTop + 1.1, 0); work.add(e);
          const f = new T.Mesh(geo, mt.ghostFill); f.rotation.copy(e.rotation); f.scale.copy(e.scale); f.position.copy(e.position); f.userData = rInfo; work.add(f);
        } else if (rs === 'now') {
          box(work, mt.concrete, W + 0.2, 0.3, 0.3, 0, yTop, -D / 2 + 0.15, rInfo); box(work, mt.concrete, W + 0.2, 0.3, 0.3, 0, yTop, D / 2 - 0.15, rInfo);
          for (let x = -W / 2; x <= W / 2 + 0.01; x += 1.2) [-1, 1].forEach(sd => { const t1 = new T.Mesh(new T.BoxGeometry(0.06, 0.12, D / 2 + 0.9), mt.timber); t1.position.set(x, yTop + 1.0, sd * D / 4); t1.rotation.x = sd * 0.4; t1.castShadow = true; t1.userData = rInfo; work.add(t1); });
          anchors.push({ id: 'hold', kind: 'hold', pos: new T.Vector3(W / 2, yTop + 2.6, -D / 2), title: 'Roof structure', ref: 'Roof' });
        } else {
          const half = D / 2 + 0.8, pitch = 0.42, slope = half / Math.cos(pitch);
          [-1, 1].forEach(sd => { const m = mt.roof.clone(); m.map = tx.roof(W / 1.5, 1); const pl = new T.Mesh(new T.PlaneGeometry(W + 1.4, slope), m); pl.position.set(0, yTop + Math.sin(pitch) * slope / 2 + 0.1, sd * half / 2); pl.rotation.x = sd > 0 ? -Math.PI / 2 + pitch : -Math.PI / 2 - pitch; pl.castShadow = true; pl.receiveShadow = true; pl.userData = rInfo; work.add(pl); });
        }
        topY = Math.max(topY, yTop);
      }
    }
    if (cur >= 3 && cur <= 5) {
      const levels = cur === 3 ? 1 : cur === 4 ? Math.min(F, slabsDone + 2) : F;
      const sh = levels * H + 1, off = 1.1, L = [], step = 2, xs = [], zs = [];
      for (let x = -W / 2 - off; x <= W / 2 + off + 0.01; x += (W + 2 * off) / 8) xs.push(x);
      for (let z = -D / 2 - off; z <= D / 2 + off + 0.01; z += (D + 2 * off) / 6) zs.push(z);
      const posts = []; xs.forEach(x => { posts.push([x, -D / 2 - off]); posts.push([x, -D / 2 - off + 0.9]); }); zs.forEach(z => { posts.push([W / 2 + off, z]); posts.push([W / 2 + off - 0.9, z]); });
      posts.forEach(([x, z]) => L.push([x, 0, z, x, sh, z]));
      for (let y = step; y <= sh; y += step) {
        [-D / 2 - off, -D / 2 - off + 0.9].forEach(z => L.push([xs[0], y, z, xs[xs.length - 1], y, z]));
        [W / 2 + off, W / 2 + off - 0.9].forEach(x => L.push([x, y, zs[0], x, y, zs[zs.length - 1]]));
        box(work, mt.board, W + 2 * off, 0.04, 0.85, 0, y + 0.03, -D / 2 - off + 0.45);
        box(work, mt.board, 0.85, 0.04, D + 2 * off, W / 2 + off - 0.45, y + 0.03, 0);
      }
      for (let i = 0; i < xs.length - 1; i += 2) L.push([xs[i], 0, -D / 2 - off, xs[i + 1], sh, -D / 2 - off]);
      tubes(work, mt.scaffold, L, 0.024);
    }
    let crane = null;
    if (F >= 3 && cur >= 2 && cur <= 5) {
      crane = new T.Group(); const mh = F * H + 9, s = 0.8, L = [];
      [[-s, -s], [s, -s], [s, s], [-s, s]].forEach(([a, b]) => L.push([a, 0, b, a, mh, b]));
      for (let y = 0; y < mh - 1.6; y += 1.6) L.push([-s, y, -s, s, y + 1.6, -s], [s, y, -s, s, y + 1.6, s], [s, y, s, -s, y + 1.6, s], [-s, y, s, -s, y + 1.6, -s]);
      tubes(crane, mt.yellow, L, 0.05);
      const slew = new T.Group(); slew.position.y = mh; crane.add(slew);
      box(slew, mt.yellow, 26, 0.7, 0.7, 9, 0.5, 0); box(slew, mt.yellow, 8, 0.7, 0.7, -5, 0.5, 0); box(slew, mt.concrete, 2.2, 1.6, 1.2, -8.2, -0.2, 0); box(slew, mt.white, 1.6, 1.4, 1.3, 1.4, -0.5, 0); box(slew, mt.yellow, 0.4, 3.4, 0.4, 0, 2.2, 0);
      const hook = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, mh - 4, 4), mt.dark); hook.position.set(12, -(mh - 4) / 2 + 0.2, 0); slew.add(hook);
      const load = new T.Group(); bars(load, mt, Array.from({ length: 10 }, (_, i) => [-1.5, 0, i * 0.05 - 0.25, 1.5, 0, i * 0.05 - 0.25])); load.position.set(12, -(mh - 4) - 0.1, 0); slew.add(load);
      slew.rotation.y = -0.9; crane.userData.slew = slew;
      crane.position.set(-W / 2 - 4, 0, -D / 2 - 3); crane.traverse(o => { o.castShadow = true; }); env.add(crane);
    }
    const camPos = poleCam(env, mt, W / 2 + 5, -D / 2 - 5, 9, new T.Vector3(0, 0, 0));
    anchors.push({ id: 'cam', kind: 'cam', pos: camPos.clone().add(new T.Vector3(0, 0.9, 0)), title: (p.cams[0] || {}).name || 'Pole camera', camPos });
    const spots = [];
    if (cur >= 4) for (let i = 0; i < 10; i++) spots.push([(R() - .5) * (W - 2), topY + 0.04, (R() - .5) * (D - 2)]);
    else if (cur >= 2) for (let i = 0; i < 8; i++) spots.push([(R() - .5) * (W - 2), 0.4, (R() - .5) * (D - 2)]);
    for (let i = 0; i < 8; i++) spots.push([6 + R() * 8, 0, 3 + R() * 6]);
    for (let i = 0; i < 6; i++) spots.push([(R() - .5) * 26, 0, D / 2 + 1.5 + R() * 4]);
    return { size: Math.max(W, F * H) * 1.3, center: new T.Vector3(0, Math.min(F * H, topY + 2) * 0.42, 0), anchors, spots, crane, camPos, camLook: new T.Vector3(-1, topY * 0.5, 1) };
  }

  // ---------- road ----------
  function buildRoad(work, env, mt, p, stages, view) {
    const L = 60, Wd = 7.4, N = p.seg.length, segL = L / N;
    const seg = p.seg.map(v => Math.min(v, view.roadMax));
    const layers = [
      { h: 0.4, m: M({ map: tx.subgrade(segL / 3, 2) }), si: 1, n: 'Subgrade' },
      { h: 0.3, m: M({ map: tx.laterite(segL / 3, 2) }), si: 2, n: 'Sub-base' },
      { h: 0.24, m: M({ map: tx.stone(segL / 3, 2) }), si: 3, n: 'Base course' },
      { h: 0.1, m: M({ map: tx.asphalt(segL / 3, 2), roughness: 0.75 }), si: 4, n: 'Surfacing' }
    ];
    const anchors = []; const R = seeded(p.id.length * 53);
    const kmPer = p.lengthKm / N;
    const fails = view.roadMax >= 3 ? (p.failSeg || []) : [];
    box(env, M({ map: tx.soil(4, 0.6) }), L + 16, 0.05, Wd + 4, 0, 0.0, 0);
    [-1, 1].forEach(sd => { const dr = new T.Mesh(new T.BoxGeometry(L + 16, 0.06, 0.8), M({ color: 0x4a3222 })); dr.position.set(0, 0.01, sd * (Wd / 2 + 2.2)); dr.receiveShadow = true; env.add(dr); });
    let front = null;
    for (let s = 0; s < N; s++) {
      const x = -L / 2 + segL * (s + 0.5), prog = seg[s];
      const chTxt = `km ${fmtCh(s * kmPer)} to ${fmtCh((s + 1) * kmPer)}`;
      let y = 0.03;
      layers.forEach((ly, li) => {
        const bad = fails.includes(s) && li === 2 && prog >= 3 && prog < 4;
        const ud = { stage: ly.n, part: chTxt, desc: stages[ly.si].d + (bad ? '. Failed density test, retest booked.' : ''), hold: true, idx: ly.si, state: bad ? 'bad' : li < prog ? 'done' : 'now', seg: s };
        const w = Wd - li * 0.25;
        if (li < prog) { box(work, ly.m, segL - 0.04, ly.h, w, x, y + ly.h / 2, 0, ud); if (bad) { const f = new T.Mesh(new T.BoxGeometry(segL - 0.02, ly.h + 0.02, w + 0.02), mt.fail); f.position.set(x, y + ly.h / 2, 0); work.add(f); } }
        else if (li === prog && (!front || prog > front.li)) front = { x, y, s, li };
        y += ly.h;
      });
      if (prog === 0) ghost(work, mt, segL - 0.04, 0.4, Wd, x, 0.23, 0, { stage: 'Subgrade', part: chTxt, desc: stages[1].d, hold: true, idx: 1, state: 'next', seg: s });
      if (prog >= 4 && view.roadMax >= 4 && view.stage >= 5) {
        const ln = new T.Mesh(new T.BoxGeometry(segL * 0.45, 0.01, 0.12), mt.lane); ln.position.set(x, y + 0.006, 0); work.add(ln);
      }
    }
    // working front: first segment that is not at full progress
    const fi = seg.findIndex(v => v < 4); const fs = fi < 0 ? N - 1 : fi; const fx = -L / 2 + segL * (fs + 0.5); const fli = Math.min(3, seg[fs]);
    for (let s = 0; s <= N; s += 2) { const px = -L / 2 + segL * s; box(env, mt.white, 0.12, 1.1, 0.12, px, 0.55, Wd / 2 + 1.4); box(env, mt.cone, 0.13, 0.15, 0.13, px, 1.05, Wd / 2 + 1.4); }
    roller(env, mt, fx + 1, -1.2, 0); grader(env, mt, fx + segL * 1.2, 1.8, Math.PI); tipper(env, mt, fx + segL * 2.4, -Wd / 2 - 0.6, 0.05);
    for (let i = 0; i < 7; i++) trafficCone(env, mt, fx - segL * 0.4 + i * 2.2, Wd / 2 + 0.6);
    const pile = new T.Mesh(new T.ConeGeometry(1.6, 1.0, 16), mt.aggregate); pile.position.set(fx + segL * 3.3, 0.5, Wd / 2 + 2.8); pile.castShadow = pile.receiveShadow = true; env.add(pile);
    for (let i = 0; i < 22; i++) { const x = -L / 2 - 6 + R() * (L + 12), z = (R() > .5 ? 1 : -1) * (Wd / 2 + 5 + R() * 12); (i % 4 === 0 ? palm : tree)(env, mt, x, z, 0.8 + R() * 0.6, R); }
    house(env, mt, -18, 17, 8, 6, 0.1); house(env, mt, 4, -18, 9, 7, -0.05); house(env, mt, 22, 16, 7, 6, 0.2); house(env, mt, -34, -14, 8, 6, 0.4);
    const brd = new T.Group(); box(brd, mt.white, 1.8, 1.1, 0.06, 0, 1.9, 0); box(brd, mt.steel, 0.06, 1.4, 0.06, -0.7, 0.7, 0); box(brd, mt.steel, 0.06, 1.4, 0.06, 0.7, 0.7, 0); box(brd, mt.dark, 0.42, 0.42, 0.07, 0.5, 1.9, 0.01); brd.position.set(-L / 2 - 2, 0, Wd / 2 + 3); brd.rotation.y = 0.5; env.add(brd);
    anchors.push({ id: 'board', kind: 'board', pos: new T.Vector3(-L / 2 - 2, 3.0, Wd / 2 + 3), title: 'QR site board' });
    if (fails.length) { const s = fails[0]; anchors.push({ id: 'issue', kind: 'issue', pos: new T.Vector3(-L / 2 + segL * (s + 1), 2.2, 0), title: 'Base course density failed', ref: 'Base course' }); }
    if (view.roadMax >= 1 || fi >= 0) anchors.push({ id: 'hold', kind: 'hold', pos: new T.Vector3(fx, 2.2, -Wd / 2 + 1), title: layers[fli].n + ' at km ' + fmtCh(fs * kmPer), ref: layers[fli].n });
    const camPos = poleCam(env, mt, fx - segL * 1.5, -Wd / 2 - 3.6, 7, new T.Vector3(fx, 0, 0));
    anchors.push({ id: 'cam', kind: 'cam', pos: camPos.clone().add(new T.Vector3(0, 0.9, 0)), title: (p.cams[0] || {}).name || 'Mast camera', camPos });
    anchors.push({ id: 'plant', kind: 'plant', pos: new T.Vector3(fx + 1, 3.2, -1.2), title: 'Roller and grader' });
    const spots = []; for (let i = 0; i < 14; i++) { const sx = fx - segL + R() * segL * 4, sz = (R() - .5) * (Wd + 2); const si = Math.max(0, Math.min(N - 1, Math.floor((sx + L / 2) / segL))); let yy = 0.03; for (let li = 0; li < seg[si]; li++) yy += layers[li].h; spots.push([sx, Math.abs(sz) < Wd / 2 - 0.3 ? yy : 0.05, sz]); }
    return { size: L * 0.5, center: new T.Vector3(fx * 0.4, 0.5, 0), anchors, spots, camPos, camLook: new T.Vector3(fx + segL, 0, 0) };
  }
  function fmtCh(km) { const k = Math.floor(km + 1e-6); const m = Math.round((km - k) * 1000); return k + '+' + String(m).padStart(3, '0'); }

  // ---------- scene ----------
  function viewFor(p, stage) {
    const s = stage == null ? p.stage : stage;
    return { stage: s, slabs: s < p.stage ? (s > 4 ? (p.floors || 2) - 1 : 0) : s === p.stage ? (p.slabsDone || 0) : (p.floors || 2) - 1, roadMax: s >= p.stage ? 4 : Math.max(0, s) };
  }
  function buildScene(p, stage, opts) {
    opts = opts || {};
    const scene = new T.Scene();
    scene.background = tx.sky();
    scene.fog = new T.Fog(0xd9d2c4, 70, 190);
    scene.add(new T.HemisphereLight(0xcfe0ee, 0x8b5a3a, 1.05));
    const sun = new T.DirectionalLight(0xfff0d8, 2.4); sun.position.set(26, 38, 18); sun.castShadow = true;
    sun.shadow.mapSize.set(opts.shadow || 2048, opts.shadow || 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 140 }); scene.add(sun);
    const mt = mats();
    const ground = new T.Mesh(new T.PlaneGeometry(400, 400), M({ map: tx.grass(40) })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
    const work = new T.Group(), env = new T.Group(); scene.add(work, env);
    const stages = BC_STAGES[p.kind];
    const view = viewFor(p, stage);
    let dims;
    if (p.kind === 'road') dims = buildRoad(work, env, mt, p, stages, view);
    else {
      const plot = new T.Mesh(new T.PlaneGeometry(34, 26), M({ map: tx.soil(3, 2.3) })); plot.rotation.x = -Math.PI / 2; plot.receiveShadow = true; env.add(plot);
      const apron = new T.Mesh(new T.PlaneGeometry(5, 14), M({ map: tx.soil(0.6, 1.6) })); apron.rotation.x = -Math.PI / 2; apron.position.set(0, 0.005, 19); apron.receiveShadow = true; env.add(apron);
      dims = buildBuilding(work, env, mt, p, stages, view);
    }
    const workers = [];
    const crew = view.stage === p.stage ? (p.crew || 0) : Math.max(6, Math.round((p.crew || 12) * 0.8));
    const nW = Math.min(18, Math.round(crew * 0.6));
    const R = seeded(p.id.charCodeAt(0) * 13 + (stage || 0));
    for (let i = 0; i < nW; i++) {
      const idle = i % 7 === 6; const w = worker(mt, idle, i % 3 === 0);
      const sp = dims.spots[i % dims.spots.length]; w.position.set(sp[0] + (R() - .5) * 1.5, sp[1], sp[2] + (R() - .5) * 1.5); w.rotation.y = R() * 6.28;
      Object.assign(w.userData, { idle, home: sp, tx: w.position.x, tz: w.position.z, t: R() * 4, ph: R() * 6 });
      env.add(w); workers.push(w);
    }
    return { scene, work, env, dims, workers, sun, mt };
  }
  function disposeScene(scene) {
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
  }
  function heroPose(p, dims) { const r = p.kind === 'road'; return { theta: r ? 0.55 : 0.78, phi: r ? 1.0 : 1.08, dist: dims.size * (r ? 1.75 : 2.7) }; }

  // ---------- live mount ----------
  function mount(el, project, opts) {
    opts = opts || {};
    const fail = () => { el.insertAdjacentHTML('afterbegin', '<div class="empty">The 3D view needs WebGL and could not start in this browser.</div>'); return { dispose() { }, setStage() { }, zoom() { }, reset() { }, orbit() { } }; };
    if (!T) return fail();
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { return fail(); }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    const dom = renderer.domElement; dom.className = 'gl'; el.prepend(dom);
    let S = buildScene(project, opts.stage);
    const cam = new T.PerspectiveCamera(project.kind === 'road' ? 34 : 36, 1, 0.1, 600);
    const hl = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffb547, depthTest: false, transparent: true })); hl.renderOrder = 20; hl.visible = false; S.scene.add(hl);
    const pose = heroPose(project, S.dims);
    let tTheta = pose.theta, tPhi = pose.phi, tDist = pose.dist;
    let theta = tTheta - 0.55, phi = tPhi - 0.22, dist = tDist * 1.6;
    const target = S.dims.center.clone(), tTarget = target.clone();
    function place() { cam.position.set(target.x + dist * Math.sin(phi) * Math.sin(theta), target.y + dist * Math.cos(phi), target.z + dist * Math.sin(phi) * Math.cos(theta)); cam.lookAt(target); }
    let dragging = false, moved = 0, px = 0, py = 0, hoverXY = null, lastHover = null, pan = false;
    dom.addEventListener('contextmenu', e => e.preventDefault());
    dom.addEventListener('pointerdown', e => { dragging = true; pan = e.button === 2 || e.shiftKey; moved = 0; px = e.clientX; py = e.clientY; dom.setPointerCapture(e.pointerId); el.classList.add('grabbing'); });
    dom.addEventListener('pointermove', e => {
      const r = dom.getBoundingClientRect(); hoverXY = [e.clientX - r.left, e.clientY - r.top, e.clientX, e.clientY];
      if (!dragging) return;
      const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (pan) { const k = dist * 0.0016; const right = new T.Vector3(Math.cos(theta), 0, -Math.sin(theta)), fwd = new T.Vector3(Math.sin(theta), 0, Math.cos(theta)); tTarget.addScaledVector(right, -dx * k).addScaledVector(fwd, -dy * k); }
      else { tTheta -= dx * 0.007; tPhi = Math.min(1.42, Math.max(0.32, tPhi - dy * 0.005)); }
    });
    dom.addEventListener('pointerleave', () => { hoverXY = null; setHover(null); });
    const ray = new T.Raycaster(), v2 = new T.Vector2();
    function pick(x, y) {
      const r = dom.getBoundingClientRect(); v2.set((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1); ray.setFromCamera(v2, cam);
      const hit = ray.intersectObjects(S.work.children, false).find(h => h.object.userData && h.object.userData.stage);
      return hit ? hit.object : null;
    }
    dom.addEventListener('pointerup', e => {
      dragging = false; el.classList.remove('grabbing');
      if (moved < 6) { const r = dom.getBoundingClientRect(); const o = pick(e.clientX - r.left, e.clientY - r.top); opts.onPick && opts.onPick(o ? o.userData : null, e.clientX, e.clientY); }
    });
    dom.addEventListener('wheel', e => { e.preventDefault(); tDist = Math.min(S.dims.size * 4.5, Math.max(S.dims.size * 0.55, tDist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
    function setHover(o) {
      if (o === lastHover) return; lastHover = o;
      if (!o) { hl.visible = false; dom.style.cursor = ''; opts.onHover && opts.onHover(null); return; }
      hl.geometry.dispose(); hl.geometry = new T.EdgesGeometry(o.geometry); o.updateMatrixWorld(); hl.matrixAutoUpdate = false; hl.matrix.copy(o.matrixWorld); hl.visible = true; dom.style.cursor = 'pointer';
    }
    function resize() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const ro = new ResizeObserver(resize); ro.observe(el); resize();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { dist = tDist; theta = tTheta; phi = tPhi; }
    let raf, alive = true, t0 = performance.now(), lastT = t0, frame = 0;
    const pv = new T.Vector3();
    function tick(now) {
      if (!alive) return;
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; const t = (now - t0) / 1000; frame++;
      const k = reduce ? 1 : 1 - Math.pow(0.004, dt);
      theta += (tTheta - theta) * k; phi += (tPhi - phi) * k; dist += (tDist - dist) * k; target.lerp(tTarget, k);
      S.workers.forEach(w => {
        const u = w.userData, L = u.limbs; u.t -= dt;
        if (u.idle) return;
        if (u.t <= 0) { u.tx = u.home[0] + (Math.random() - .5) * 5; u.tz = u.home[2] + (Math.random() - .5) * 5; u.t = 3 + Math.random() * 6; }
        const dx = u.tx - w.position.x, dz = u.tz - w.position.z, d = Math.hypot(dx, dz);
        if (d > 0.15) { const sp = Math.min(d, 1.1 * dt); w.position.x += dx / d * sp; w.position.z += dz / d * sp; w.rotation.y = Math.atan2(dx, dz); const s = Math.sin(t * 7 + u.ph) * 0.5; L.legL.rotation.x = s; L.legR.rotation.x = -s; L.armL.rotation.x = -s * 0.7; L.armR.rotation.x = s * 0.7; }
        else { L.legL.rotation.x = L.legR.rotation.x = 0; L.armR.rotation.x = -0.9 + Math.sin(t * 3 + u.ph) * 0.5; }
      });
      if (S.dims.crane && !reduce) S.dims.crane.userData.slew.rotation.y = -0.9 + Math.sin(t * 0.08) * 0.9;
      place();
      if (hoverXY && !dragging && frame % 3 === 0) setHover(pick(hoverXY[0], hoverXY[1]));
      if (lastHover && opts.onHover && hoverXY) opts.onHover(lastHover.userData, hoverXY[2], hoverXY[3]);
      renderer.render(S.scene, cam);
      if (opts.onAnchors) {
        const w = dom.clientWidth, h = dom.clientHeight;
        opts.onAnchors(S.dims.anchors.map(a => { pv.copy(a.pos).project(cam); return { a, x: (pv.x * 0.5 + 0.5) * w, y: (-pv.y * 0.5 + 0.5) * h, vis: pv.z < 1 && pv.z > -1 }; }));
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return {
      setStage(stage) { setHover(null); S.scene.remove(hl); disposeScene(S.scene); S = buildScene(project, stage); S.scene.add(hl); },
      zoom(f) { tDist = Math.min(S.dims.size * 4.5, Math.max(S.dims.size * 0.55, tDist * f)); },
      reset() { const p2 = heroPose(project, S.dims); tTheta = p2.theta; tPhi = p2.phi; tDist = p2.dist; tTarget.copy(S.dims.center); },
      orbit(d) { tTheta += d; },
      dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); disposeScene(S.scene); renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); dom.remove(); }
    };
  }

  // ---------- still images ----------
  let snapR = null; const SNAP = {};
  function snapRenderer() {
    if (snapR) return snapR;
    snapR = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    snapR.shadowMap.enabled = true; snapR.shadowMap.type = T.PCFSoftShadowMap; snapR.outputColorSpace = T.SRGBColorSpace; snapR.toneMapping = T.ACESFilmicToneMapping; snapR.setPixelRatio(1);
    return snapR;
  }
  // view: 'hero' | 'cam' | 'close' | 'top'
  function snap(p, view, w, h, stage) {
    const key = [p.id, p.stage, p.slabsDone, view, w, h, stage].join('|');
    if (SNAP[key]) return SNAP[key];
    if (!T) return '';
    let r; try { r = snapRenderer(); } catch (e) { return ''; }
    r.setSize(w, h, false);
    const S = buildScene(p, stage, { shadow: 1024 });
    const cam = new T.PerspectiveCamera(view === 'cam' ? 60 : 34, w / h, 0.1, 600);
    const c = S.dims.center, sz = S.dims.size, isRoad = p.kind === 'road';
    if (view === 'cam') { const cp = S.dims.camPos.clone(), lk = S.dims.camLook; const dir = lk.clone().sub(cp).normalize(); cp.addScaledVector(dir, 1.2); cam.position.copy(cp); cam.lookAt(lk); }
    else if (view === 'close') { const th = isRoad ? -0.35 : -0.75, d = sz * (isRoad ? 0.5 : 1.15); cam.position.set(c.x + d * Math.sin(th), c.y + d * 0.4, c.z + d * Math.cos(th)); cam.lookAt(c.x, c.y * (isRoad ? 1 : 1.25), c.z); }
    else if (view === 'top') { cam.position.set(c.x + 0.01, sz * 3.0, c.z + sz * 0.7); cam.lookAt(c); }
    else { const ps = heroPose(p, S.dims); const d = ps.dist * 0.8; cam.position.set(c.x + d * Math.sin(ps.phi) * Math.sin(ps.theta), c.y + d * Math.cos(ps.phi), c.z + d * Math.sin(ps.phi) * Math.cos(ps.theta)); cam.lookAt(c); }
    cam.updateMatrixWorld();
    r.toneMappingExposure = view === 'cam' ? 0.95 : 1.0;
    r.render(S.scene, cam);
    let url;
    if (view === 'cam') {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
      g.filter = 'saturate(0.78) contrast(1.06)'; g.drawImage(r.domElement, 0, 0); g.filter = 'none';
      const R = seeded(w * 7 + h); const id = g.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (R() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0);
      const vg = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.9); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
      const v = new T.Vector3(); let n = 0, idle = 0;
      S.workers.forEach(wk => {
        v.set(wk.position.x, wk.position.y + 1.8, wk.position.z).project(cam); const x1 = (v.x * .5 + .5) * w, y1 = (-v.y * .5 + .5) * h, z = v.z;
        v.set(wk.position.x, wk.position.y, wk.position.z).project(cam); const y2 = (-v.y * .5 + .5) * h;
        if (z > 1 || x1 < 4 || x1 > w - 4 || y1 < 22 || y2 > h) return; const bh = Math.max(6, y2 - y1), bw = bh * 0.45; n++; if (wk.userData.idle) idle++;
        const col = wk.userData.idle ? '#c8b6ff' : '#7CE0A8';
        g.strokeStyle = col; g.lineWidth = 1.5; g.strokeRect(x1 - bw / 2, y1, bw, bh);
        if (bh > 18) { g.font = '600 10px ui-monospace, Menlo, monospace'; const tag = (wk.userData.idle ? 'idle ' : 'person ') + (0.82 + R() * 0.16).toFixed(2); const tw = g.measureText(tag).width + 6; g.fillStyle = col; g.fillRect(x1 - bw / 2, y1 - 13, tw, 12); g.fillStyle = '#0b0f12'; g.fillText(tag, x1 - bw / 2 + 3, y1 - 4); }
      });
      g.font = '500 11px ui-monospace, Menlo, monospace'; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, w, 20); g.fillStyle = '#e8eef0';
      g.fillText(`${(p.cams[0] || { id: 'CAM' }).id}  ${p.id}  2026-11-20 07:42`, 8, 14);
      g.textAlign = 'right'; g.fillText(`${n} people · ${idle} idle`, w - 8, 14); g.textAlign = 'left';
      url = cv.toDataURL('image/jpeg', 0.86);
    } else url = r.domElement.toDataURL('image/jpeg', 0.88);
    disposeScene(S.scene);
    SNAP[key] = url; return url;
  }

  window.BCTwin = { mount, snap, fmtCh, viewFor };
})();
