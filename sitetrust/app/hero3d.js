import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

const LAT = 5.534 * Math.PI / 180;
// Sun for Kasoa on 18 November: declination about -19.4 degrees, solar noon about 11:48 GMT
export function sunDir(hour) {
  const dec = -19.4 * Math.PI / 180, H = (hour - 11.8) * 15 * Math.PI / 180;
  const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H));
  let az = Math.acos((Math.sin(dec) - Math.sin(alt) * Math.sin(LAT)) / (Math.cos(alt) * Math.cos(LAT)));
  if (H > 0) az = 2 * Math.PI - az;
  return { alt, az, v: new THREE.Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)) };
}

function canvasTex(w, h, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function noiseTex(base, amp, size = 256) {
  return canvasTex(size, size, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() - .5) * amp; d.data[i] = base[0] + n; d.data[i + 1] = base[1] + n; d.data[i + 2] = base[2] + n; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });
}

export class Hero {
  constructor(el, opts = {}) {
    this.el = el; this.opts = opts; this.mode = opts.mode || 'clay'; this.stage = opts.stage ?? 5; this.hour = opts.hour ?? 15.5;
    this.variant = { storeys: 2, roof: 'flat', paint: '#EFEDE7', accent: '#2C2F33', seed: 0 };
    this.ready = new Promise(res => this._ready = res);
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(r.domElement); r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none';
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#E6E9E3'); s.fog = new THREE.Fog('#E6E9E3', 70, 150);
    const cam = this.camera = new THREE.PerspectiveCamera(30, 1, .5, 400); cam.position.set(42, 24, 50);
    const c = this.controls = new OrbitControls(cam, r.domElement); c.target.set(0, 2.6, 0); c.enableDamping = true; c.dampingFactor = .07;
    c.minDistance = 26; c.maxDistance = 110; c.maxPolarAngle = Math.PI * .47; c.minPolarAngle = .25; c.enablePan = false; c.autoRotate = opts.autoRotate !== false; c.autoRotateSpeed = .35;
    c.addEventListener('start', () => { c.autoRotate = false; this.opts.onInteract && this.opts.onInteract(); });
    this.sun = new THREE.DirectionalLight('#fff6e8', 3.4); this.sun.castShadow = true; const sc = this.sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.far = 160;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .03; this.sun.shadow.radius = 4; s.add(this.sun); s.add(this.sun.target);
    this.hemi = new THREE.HemisphereLight('#dfe9f5', '#b6ab98', .35); s.add(this.hemi);
    this.mats();
    this.ground();
    this.group = new THREE.Group(); s.add(this.group);
    // post processing
    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(s, cam));
    if (opts.quality !== 'low') { this.ao = new GTAOPass(s, cam, 2, 2); this.ao.updateGtaoMaterial({ radius: .9, distanceExponent: 1.4, thickness: 1.6, scale: 1.1, samples: 16 }); this.ao.blendIntensity = 1; this.composer.addPass(this.ao); }
    this.composer.addPass(new OutputPass());
    this.smaa = new SMAAPass(2, 2); this.composer.addPass(this.smaa);
    { const pm = new THREE.PMREMGenerator(r); this.envClay = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); s.environment = this.envClay; }
    new THREE.TextureLoader().load(opts.sky || 'assets/sky.jpg', (tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
      const pm = new THREE.PMREMGenerator(r); this.env = pm.fromEquirectangular(tex).texture; tex.dispose(); pm.dispose();
      this.applyMode(); setTimeout(() => this._ready(), 250);
    }, undefined, () => this._ready());
    this.build(); this.setHour(this.hour);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el); this.resize();
    this.hotspots = [];
    const loop = () => { if (this.dead) return; this.raf = requestAnimationFrame(loop); this.tick(); }; loop();
  }
  mats() {
    const L = (u) => { const t = new THREE.TextureLoader().load(u, () => this.dirty = 2); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const grass = L('assets/grass.jpg'); grass.repeat.set(14, 14);
    const wood = L('assets/wood.jpg'); wood.repeat.set(1, 3); wood.rotation = Math.PI / 2;
    const pav = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#C9C3B8'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const o = y % 2 ? 32 : 0; const v = 190 + Math.random() * 24; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x * 64 + o + 2, y * 32 + 2, 60, 28); } }, 6);
    const blocks = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9D9A93'; g.fillRect(0, 0, w, h); for (let y = 0; y < 6; y++) for (let x = -1; x < 3; x++) { const o = y % 2 ? 64 : 0; const v = 170 + Math.random() * 20; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x * 128 + o + 3, y * 43 + 3, 122, 37); } }, 1);
    const earth = noiseTex([184, 146, 112], 12); earth.repeat.set(4, 6);
    const plaster = noiseTex([238, 236, 230], 10);
    this.M = {
      real: {
        wall: new THREE.MeshStandardMaterial({ color: '#ffffff', map: plaster, roughness: .88 }),
        accentWall: new THREE.MeshStandardMaterial({ color: '#4A5560', roughness: .8 }),
        frame: new THREE.MeshStandardMaterial({ color: '#2B2E32', roughness: .35, metalness: .6 }),
        glass: new THREE.MeshPhysicalMaterial({ color: '#8EA7B8', roughness: .04, metalness: .1, transparent: true, opacity: .55, envMapIntensity: 1.6 }),
        timber: new THREE.MeshStandardMaterial({ map: wood, color: '#C89A6A', roughness: .6 }),
        concrete: new THREE.MeshStandardMaterial({ color: '#B9B5AD', roughness: .9 }),
        roof: new THREE.MeshStandardMaterial({ color: '#3B4148', roughness: .45, metalness: .55 }),
        grass: new THREE.MeshStandardMaterial({ map: grass, color: '#A3B08A', roughness: 1 }),
        paving: new THREE.MeshStandardMaterial({ map: pav, roughness: .9 }),
        earth: new THREE.MeshStandardMaterial({ map: earth, roughness: 1 }),
        blocks: new THREE.MeshStandardMaterial({ map: blocks, roughness: .95 }),
        steel: new THREE.MeshStandardMaterial({ color: '#555B61', roughness: .4, metalness: .7 }),
        leaf: new THREE.MeshStandardMaterial({ color: '#5B7A43', roughness: .85 }),
        trunk: new THREE.MeshStandardMaterial({ color: '#6B5845', roughness: .9 }),
        pillar: new THREE.MeshStandardMaterial({ color: '#D9D4CA', roughness: .8 }),
        pillarTop: new THREE.MeshStandardMaterial({ color: '#C7372C', roughness: .7 }),
        water: new THREE.MeshPhysicalMaterial({ color: '#6FA7C0', roughness: .05, metalness: .1, envMapIntensity: 1.5 }),
      },
    };
    const clay = (c, r = .92) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    this.M.clay = {
      wall: clay('#F4F2EE'), accentWall: clay('#E2DED7'), frame: clay('#9BA3AB', .6), glass: new THREE.MeshStandardMaterial({ color: '#C7D3DC', roughness: .15, transparent: true, opacity: .5 }),
      timber: clay('#E7DDCF'), concrete: clay('#E4E1DA'), roof: clay('#D9D6CF'), grass: clay('#E9E7E0', 1), paving: clay('#E2DFD8'), earth: clay('#DCD6CC', 1), blocks: clay('#E6E2DA'),
      steel: clay('#B8BEC4', .5), leaf: new THREE.MeshStandardMaterial({ color: '#F1EFEA', roughness: .95 }), trunk: clay('#E1DCD3'), pillar: clay('#F4F2EE'), pillarTop: clay('#F2B705', .7), water: clay('#D3DEE4', .3),
    };
  }
  m(k) { return this.M[this.mode][k]; }
  ground() {
    this.groundGroup = new THREE.Group(); this.scene.add(this.groundGroup);
  }
  // ---------- model ----------
  box(w, h, d, x, y, z, mat, parent = this.group, cast = true) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.m(mat)); g.position.set(x, y + h / 2, z); g.castShadow = cast; g.receiveShadow = true; g.userData.mat = mat; parent.add(g); return g;
  }
  // a wall along x or z with rectangular openings [u0,u1,v0,v1] (along, height)
  wall(axis, a0, a1, c, y0, h, t, openings, mat, glassFrames = true) {
    const along = a1 - a0, cuts = [0, along]; openings.forEach(o => cuts.push(o[0], o[1])); const xs = [...new Set(cuts)].sort((p, q) => p - q);
    const put = (u0, u1, v0, v1, m) => { if (u1 - u0 < .01 || v1 - v0 < .01) return; const mid = a0 + (u0 + u1) / 2, len = u1 - u0;
      if (axis === 'x') this.box(len, v1 - v0, t, mid, y0 + v0, c, m); else this.box(t, v1 - v0, len, c, y0 + v0, mid, m); };
    for (let i = 0; i < xs.length - 1; i++) { const u0 = xs[i], u1 = xs[i + 1]; const o = openings.find(q => q[0] <= u0 + 1e-6 && q[1] >= u1 - 1e-6);
      if (!o) put(u0, u1, 0, h, mat); else { put(u0, u1, 0, o[2], mat); put(u0, u1, o[3], h, mat);
        if (this.stage >= 5 && glassFrames) { // glass and frame
          const mid = a0 + (u0 + u1) / 2, len = u1 - u0, gh = o[3] - o[2];
          if (axis === 'x') { this.box(len, gh, .04, mid, y0 + o[2], c, 'glass', this.group, false); this.box(len, .08, t + .06, mid, y0 + o[2] - .04, c, 'frame'); this.box(len, .08, t + .06, mid, y0 + o[3] - .04, c, 'frame'); this.box(.07, gh, t + .06, mid - len / 2 + .035, y0 + o[2], c, 'frame'); this.box(.07, gh, t + .06, mid + len / 2 - .035, y0 + o[2], c, 'frame'); if (len > 2.2) this.box(.06, gh, .1, mid, y0 + o[2], c, 'frame'); }
          else { this.box(.04, gh, len, c, y0 + o[2], mid, 'glass', this.group, false); this.box(t + .06, .08, len, c, y0 + o[2] - .04, mid, 'frame'); this.box(t + .06, .08, len, c, y0 + o[3] - .04, mid, 'frame'); this.box(t + .06, gh, .07, c, y0 + o[2], mid - len / 2 + .035, 'frame'); this.box(t + .06, gh, .07, c, y0 + o[2], mid + len / 2 - .035, 'frame'); }
        } } }
  }
  tree(x, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); this.group.add(g);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.12 * s, .2 * s, 3 * s, 7), this.m('trunk')); tr.position.y = 1.5 * s; tr.castShadow = true; tr.userData.mat = 'trunk'; g.add(tr);
    const rnd = mulberry(Math.round(x * 13 + z * 7));
    for (let i = 0; i < 7; i++) { const r = (.9 + rnd() * .6) * s; const geo = new THREE.IcosahedronGeometry(r, 4); const pa = geo.attributes.position; for (let k = 0; k < pa.count; k++) { const f = 1 + (Math.sin(pa.getX(k) * 3.1 + i) * Math.cos(pa.getZ(k) * 2.7) * .06); pa.setXYZ(k, pa.getX(k) * f, pa.getY(k) * f * .9, pa.getZ(k) * f); } geo.computeVertexNormals(); const b = new THREE.Mesh(geo, this.m('leaf')); b.position.set((rnd() - .5) * 1.8 * s, (3 + rnd() * 1.6) * s, (rnd() - .5) * 1.8 * s); b.castShadow = true; b.receiveShadow = true; b.userData.mat = 'leaf'; g.add(b); }
  }
  clear() { this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.scene.remove(this.group); this.group = new THREE.Group(); this.scene.add(this.group);
    this.groundGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.scene.remove(this.groundGroup); this.groundGroup = new THREE.Group(); this.scene.add(this.groundGroup); }
  build() {
    this.clear(); const st = this.stage, V = this.variant, G = this.groundGroup;
    // site: plot 100 x 70 ft = 30.5 x 21.3 m, house sits towards the back
    const PX = 21.3, PZ = 30.5;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(80, 64), this.m('grass')); disc.rotation.x = -Math.PI / 2; disc.receiveShadow = true; disc.userData.mat = 'grass'; G.add(disc);
    if (st < 5) { const pad = new THREE.Mesh(new THREE.PlaneGeometry(PX + 2, PZ + 2), this.m('earth')); pad.rotation.x = -Math.PI / 2; pad.position.set(0, .015, 3); pad.receiveShadow = true; pad.userData.mat = 'earth'; G.add(pad); }
    if (st >= 5) { const drive = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 11), this.m('paving')); drive.rotation.x = -Math.PI / 2; drive.position.set(5.2, .02, 10.2); drive.receiveShadow = true; drive.userData.mat = 'paving'; G.add(drive);
      const path = new THREE.Mesh(new THREE.PlaneGeometry(PX + 1, 2.4), this.m('paving')); path.rotation.x = -Math.PI / 2; path.position.set(0, .02, 5.7); path.receiveShadow = true; path.userData.mat = 'paving'; G.add(path); }
    // survey pillars at the four corners, and the boundary
    const corners = [[-PX / 2, -PZ / 2 + 3], [PX / 2, -PZ / 2 + 3], [PX / 2, PZ / 2 + 3], [-PX / 2, PZ / 2 + 3]];
    this.pillars = corners.map(([x, z], i) => { const p = this.box(.32, .55, .32, x, 0, z, 'pillar'); this.box(.34, .08, .34, x, .55, z, 'pillarTop'); return new THREE.Vector3(x, .9, z); });
    if (st >= 5) { // boundary wall with gate opening on the front
      const h = 2.1, t = .2; const [a, b, c, d] = corners;
      this.box(PX, h, t, 0, 0, a[1], 'wall'); this.box(t, h, PZ, a[0], 0, (a[1] + d[1]) / 2, 'wall'); this.box(t, h, PZ, b[0], 0, (b[1] + c[1]) / 2, 'wall');
      this.box(PX / 2 - 3.2, h, t, -PX / 4 - 1.6, 0, d[1], 'wall'); this.box(PX / 2 - 6.6, h, t, PX / 2 - (PX / 2 - 6.6) / 2, 0, d[1], 'wall');
      this.box(3.6, 1.9, .08, 4.9, .1, d[1], 'steel');
    } else { // string line between pillars
      const pts = this.pillars.concat([this.pillars[0]]).map(v => new THREE.Vector3(v.x, .5, v.z)); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: '#F2B705', dashSize: .6, gapSize: .35 })); l.computeLineDistances(); this.group.add(l);
    }
    // house footprint: ground floor 15 x 10, upper floor 11 x 9.5 shifted left, carport on the right
    const W = 15, D = 10, x0 = -W / 2, z0 = -D / 2 - 2.5, H1 = 3.2, H2 = 3.0, SL = .3, T = .22;
    if (st >= 1) { // footings / plinth
      this.box(W + .6, .45, D + .6, x0 + W / 2, 0, z0 + D / 2, st >= 2 ? 'concrete' : 'concrete');
    }
    if (st === 1) { for (let i = 0; i < 6; i++) this.box(.35, .9, .35, x0 + i * (W / 5), .45, z0, 'blocks'); }
    const y1 = .45;
    if (st >= 2) {
      const lintel = st === 2 ? 2.1 : H1; const ow = st >= 3;
      const op = (arr) => st === 2 ? arr.map(o => [o[0], o[1], o[2], 99]) : arr;
      const wm = st >= 5 ? 'wall' : 'blocks';
      this.wall('x', x0, x0 + W, z0 + D, y1, lintel, T, op([[1, 3.6, .9, 2.4], [4.8, 9.6, 0, 2.6], [11, 13.6, .9, 2.4]]), wm);
      this.wall('x', x0, x0 + W, z0, y1, lintel, T, op([[2, 4, 1, 2.3], [9, 11, 1, 2.3]]), wm);
      this.wall('z', z0, z0 + D, x0, y1, lintel, T, op([[3, 6.5, .9, 2.4]]), wm);
      this.wall('z', z0, z0 + D, x0 + W, y1, lintel, T, op([[2, 4.5, .9, 2.4]]), wm);
    }
    if (st >= 3) { // columns + first floor slab with cantilever balcony
      [[x0, z0], [x0 + W, z0], [x0, z0 + D], [x0 + W, z0 + D]].forEach(([x, z]) => this.box(.35, H1, .35, x, y1, z, 'concrete'));
      this.box(W + .5, SL, D + .5, x0 + W / 2, y1 + H1, z0 + D / 2, 'concrete');
      this.box(6.5, SL, 2.2, x0 + 3.6, y1 + H1, z0 + D + 1.3, 'concrete');
      // carport
      this.box(5.6, .25, 6, x0 + W + 3, y1 + H1 - .1, z0 + D - 2.4, 'concrete'); this.box(.25, H1 - .1, .25, x0 + W + 5.6, y1, z0 + D + .4, 'steel'); this.box(.25, H1 - .1, .25, x0 + W + 5.6, y1, z0 + D - 5.2, 'steel');
    }
    const y2 = y1 + H1 + SL, uw = V.storeys > 1 ? 11 : 0;
    if (st >= 4 && V.storeys > 1) {
      const ux0 = x0, uz0 = z0 + .4, ud = D - .8, wm = st >= 5 ? 'wall' : 'blocks';
      this.wall('x', ux0, ux0 + uw, uz0 + ud, y2, H2, T, [[.8, 6, 0, 2.5], [7.2, 9.8, .9, 2.3]], wm);
      this.wall('x', ux0, ux0 + uw, uz0, y2, H2, T, [[2, 4, 1, 2.2], [6.5, 8.5, 1, 2.2]], wm);
      this.wall('z', uz0, uz0 + ud, ux0, y2, H2, T, [[2.5, 5.5, .9, 2.3]], wm);
      this.wall('z', uz0, uz0 + ud, ux0 + uw, y2, H2, T, [[1.5, 3.5, .9, 2.3]], wm);
      if (V.roof === 'flat') { // roof slab with deep overhang and parapet
        this.box(uw + 1.6, .28, ud + 2.4, ux0 + uw / 2, y2 + H2, uz0 + ud / 2 + .6, 'concrete');
        if (st >= 5) this.box(uw + 1.6, .12, .12, ux0 + uw / 2, y2 + H2 + .28, uz0 + ud + 1.74, 'frame');
      } else this.hipRoof(ux0 - .7, uz0 - .7, uw + 1.4, ud + 1.4, y2 + H2, 2.4);
      // roof terrace parapet over the right part of the ground floor
      this.box(W - uw + .5, .9, .12, ux0 + uw + (W - uw) / 2, y2, z0 + D + .2, st >= 5 ? 'wall' : 'blocks');
      if (st >= 5) { // timber louvres on the balcony, glass balustrade
        for (let i = 0; i < 12; i++) this.box(.06, H2 - .2, .28, ux0 + .9 + i * .45, y2 + .1, uz0 + ud + 1.95, 'timber');
        this.box(6.3, 1, .04, x0 + 3.6, y2, z0 + D + 2.35, 'glass', this.group, false);
      }
    } else if (st >= 4) { if (V.roof === 'flat') this.box(W + 1.6, .28, D + 2, x0 + W / 2, y1 + H1, z0 + D / 2 + .3, 'concrete'); else this.hipRoof(x0 - .7, z0 - .7, W + 1.4, D + 1.4, y1 + H1, 2.6); }
    if (st >= 5) {
      this.box(2.6, .04, .9, x0 + W - 1.6, y1 + .3, z0 + D + .55, 'paving');
      this.tree(-8.5, 9, 1.1); this.tree(8.6, -15, .9); this.tree(-9.2, -13, 1.25);
      // accent cladding panel by the entrance
      this.box(1.2, H1, .05, x0 + 10.3, y1, z0 + D + .14, 'timber');
    }
    // hotspots in world space
    this.spots = [
      { id: 'plot', v: this.pillars[2].clone().add(new THREE.Vector3(0, .6, 0)) },
      { id: 'build', v: new THREE.Vector3(x0 + 4, y1 + (st >= 4 ? H1 + H2 + 1.6 : 3), z0 + D / 2) },
      { id: 'money', v: new THREE.Vector3(x0 + W + 2.6, y1 + 1.2, z0 + D + 3.5) },
    ];
    this.applyMode(); this.dirty = 3;
  }
  hipRoof(x, z, w, d, y, h) {
    const r = Math.min(w, d) / 2, g = new THREE.BufferGeometry();
    const A = [x, y, z], B = [x + w, y, z], C = [x + w, y, z + d], D = [x, y, z + d];
    const ridge = w >= d ? [[x + r, y + h, z + d / 2], [x + w - r, y + h, z + d / 2]] : [[x + w / 2, y + h, z + r], [x + w / 2, y + h, z + d - r]];
    const [E, F] = ridge; const v = [];
    const tri = (p, q, s) => v.push(...p, ...q, ...s);
    if (w >= d) { tri(A, E, B); tri(B, E, F); tri(B, F, C); tri(C, F, D); tri(D, F, E); tri(D, E, A); }
    else { tri(A, E, B); tri(B, E, F); tri(B, F, C); tri(C, F, D); tri(D, F, E); tri(D, E, A); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.m('roof')); m.material.side = THREE.DoubleSide; m.castShadow = true; m.receiveShadow = true; m.userData.mat = 'roof'; this.group.add(m);
  }
  applyMode() {
    const set = (o) => { if (o.isMesh && o.userData.mat) o.material = this.m(o.userData.mat); };
    this.group.traverse(set); this.groundGroup.traverse(set);
    this.scene.environment = this.mode === 'clay' ? this.envClay : (this.env || this.envClay);
    this.scene.environmentIntensity = this.mode === 'clay' ? .42 : .95;
    const bg = this.mode === 'clay' ? '#E8EAE5' : '#DCE5EA'; this.scene.background.set(bg); this.scene.fog.color.set(bg); this.dirty = 3;
  }
  setMode(m) { this.mode = m; this.applyMode(); }
  setStage(s) { this.stage = s; this.build(); }
  setVariant(v) { Object.assign(this.variant, v); this.build(); }
  setHour(h) { this.hour = h; const s = sunDir(h); const up = Math.max(0, s.v.y);
    this.sun.position.copy(s.v).multiplyScalar(60); this.sun.target.position.set(0, 0, 0);
    this.sun.intensity = up > 0 ? 0.6 + 2.8 * Math.min(1, up * 2.2) : 0; const warm = 1 - Math.min(1, up * 2.5);
    this.sun.color.setRGB(1, .94 - warm * .22, .86 - warm * .42); this.hemi.intensity = .2 + up * .35; this.dirty = 3; return s; }
  resize() { const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.renderer.setSize(w, h, false); this.composer.setSize(w, h); this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 42 : 30; const ox = this.opts.offsetX && w > 900 ? this.opts.offsetX : 0;
    if (ox) { const fw = w * ox * 2; this.camera.aspect = fw / h; this.camera.setViewOffset(fw, h, 0, 0, w, h); } else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix(); this.dirty = 3; }
  tick() {
    const moved = this.controls.update(); if (moved || this.controls.autoRotate) this.dirty = Math.max(this.dirty || 0, 1);
    if (!this.dirty) return; this.dirty--;
    this.composer.render();
    if (this.opts.onFrame) { const w = this.el.clientWidth, h = this.el.clientHeight; const pts = (this.spots || []).map(s => { const p = s.v.clone().project(this.camera); return { id: s.id, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, vis: p.z < 1 }; }); this.opts.onFrame(pts); }
  }
  snapshot(variant, stage = 5, view = [30, 16, 34]) {
    const keep = { v: { ...this.variant }, st: this.stage, p: this.camera.position.clone(), t: this.controls.target.clone(), ar: this.controls.autoRotate };
    this.variant = { ...this.variant, ...variant }; this.stage = stage; this.build(); this.camera.position.set(...view); this.camera.lookAt(this.controls.target);
    this.camera.clearViewOffset(); this.camera.aspect = this.el.clientWidth / this.el.clientHeight; this.camera.updateProjectionMatrix();
    this.composer.render(); const url = this.renderer.domElement.toDataURL('image/jpeg', .82);
    this.variant = keep.v; this.stage = keep.st; this.build(); this.resize(); this.camera.position.copy(keep.p); this.controls.target.copy(keep.t); this.controls.autoRotate = keep.ar; this.dirty = 3; return url;
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.clear(); this.renderer.dispose(); this.el.innerHTML = ''; }
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
