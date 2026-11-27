/* SiteProve prototype: checks on uploaded site photos.
   These run for real in the browser: photo metadata (time, GPS, camera, editing software),
   duplicate detection by image fingerprint, screenshot signs, distance from the site,
   and an optional AI review when this page is allowed to ask Claude. */
(function () {
  'use strict';

  // ---------- Photo metadata (EXIF) reader for JPEG files ----------
  function readExif(buf) {
    const v = new DataView(buf);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xFFD8) return null; // not a JPEG
    let off = 2;
    while (off + 4 < v.byteLength) {
      const marker = v.getUint16(off);
      const size = v.getUint16(off + 2);
      if (marker === 0xFFE1 && v.getUint32(off + 4) === 0x45786966) return parseTiff(v, off + 10);
      if ((marker & 0xFF00) !== 0xFF00) break;
      off += 2 + size;
    }
    return {};
  }

  function parseTiff(v, start) {
    const little = v.getUint16(start) === 0x4949;
    const u16 = o => v.getUint16(o, little);
    const u32 = o => v.getUint32(o, little);
    const out = {};
    function str(o, n) { let s = ''; for (let i = 0; i < n; i++) { const c = v.getUint8(o + i); if (c) s += String.fromCharCode(c); } return s.trim(); }
    function rational(o) { const d = u32(o + 4); return d ? u32(o) / d : 0; }
    function readIfd(ifdOff, tags) {
      const at = start + ifdOff;
      if (at + 2 > v.byteLength) return;
      const n = u16(at);
      for (let i = 0; i < n; i++) {
        const e = at + 2 + i * 12;
        if (e + 12 > v.byteLength) return;
        const tag = u16(e), type = u16(e + 2), count = u32(e + 4);
        const valOff = (type === 2 && count > 4) || type === 5 ? start + u32(e + 8) : e + 8;
        tags(tag, type, count, valOff, e);
      }
    }
    let exifPtr = 0, gpsPtr = 0;
    readIfd(u32(start + 4), (tag, type, count, o, e) => {
      if (tag === 0x010F) out.make = str(o, count);
      else if (tag === 0x0110) out.model = str(o, count);
      else if (tag === 0x0131) out.software = str(o, count);
      else if (tag === 0x0132) out.dateTime = str(o, count);
      else if (tag === 0x8769) exifPtr = u32(e + 8);
      else if (tag === 0x8825) gpsPtr = u32(e + 8);
    });
    if (exifPtr) readIfd(exifPtr, (tag, type, count, o) => {
      if (tag === 0x9003) out.original = str(o, count);
    });
    if (gpsPtr) {
      const g = {};
      readIfd(gpsPtr, (tag, type, count, o) => {
        if (tag === 1) g.latRef = String.fromCharCode(v.getUint8(o));
        else if (tag === 3) g.lngRef = String.fromCharCode(v.getUint8(o));
        else if (tag === 2 && type === 5) g.lat = rational(o) + rational(o + 8) / 60 + rational(o + 16) / 3600;
        else if (tag === 4 && type === 5) g.lng = rational(o) + rational(o + 8) / 60 + rational(o + 16) / 3600;
      });
      if (g.lat != null && g.lng != null) {
        out.lat = g.latRef === 'S' ? -g.lat : g.lat;
        out.lng = g.lngRef === 'W' ? -g.lng : g.lng;
      }
    }
    return out;
  }

  function exifDate(s) {
    if (!s) return null;
    const m = s.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null;
  }

  // ---------- Image fingerprint (difference hash) ----------
  function loadImage(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => res({ img, url });
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('This file could not be opened as an image.')); };
      img.src = url;
    });
  }

  function dHash(img) {
    const c = document.createElement('canvas');
    c.width = 9; c.height = 8;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, 9, 8);
    const d = x.getImageData(0, 0, 9, 8).data;
    const g = [];
    for (let i = 0; i < 72; i++) g.push(d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114);
    let bits = '';
    for (let r = 0; r < 8; r++) for (let col = 0; col < 8; col++) bits += g[r * 9 + col] > g[r * 9 + col + 1] ? '1' : '0';
    return bits;
  }
  function hamming(a, b) { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; }

  function thumb(img, w) {
    const c = document.createElement('canvas');
    const r = img.naturalHeight / img.naturalWidth;
    c.width = w; c.height = Math.round(w * r);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.78);
  }

  const SCREEN_WIDTHS = [720, 750, 828, 1080, 1125, 1170, 1179, 1242, 1284, 1290, 1440, 1920, 2560];
  const EDITORS = /photoshop|lightroom|snapseed|picsart|canva|gimp|facetune|remini|meitu|vsco/i;

  // Runs every check on one photo. known = fingerprints already in the system.
  async function analyse(file, site, known) {
    const findings = [];
    const buf = await file.arrayBuffer();
    const exif = readExif(buf);
    const { img, url } = await loadImage(file);
    const fp = dHash(img);
    const w = img.naturalWidth, h = img.naturalHeight;
    const now = new Date();

    // 1. Duplicate or reused photo
    const dup = known.find(k => hamming(k.fp, fp) <= 6);
    if (dup) findings.push({ sev: 'bad', key: 'reused', text: 'Same picture already used for ' + dup.where + '. A reused photo cannot prove new work.' });
    else findings.push({ sev: 'good', key: 'new', text: 'New picture: no match among ' + known.length + ' photos already in the system.' });

    // 2. Capture time
    const taken = exif ? exifDate(exif.original || exif.dateTime) : null;
    if (!exif) findings.push({ sev: 'warn', key: 'notjpeg', text: 'Not a camera photo format (' + (file.type || 'unknown') + '). Screenshots and downloaded images often look like this.' });
    else if (!taken) findings.push({ sev: 'warn', key: 'notime', text: 'No capture time inside the file. It may have been downloaded, forwarded on WhatsApp, or edited.' });
    else {
      const days = (now - taken) / 864e5;
      if (days > 3) findings.push({ sev: 'warn', key: 'old', text: 'Taken ' + Math.round(days) + ' days ago (' + taken.toLocaleDateString('en-GB') + '). Fresh evidence should be under 3 days old.' });
      else if (days < -0.1) findings.push({ sev: 'bad', key: 'future', text: 'Capture time is in the future. The phone clock or the file was changed.' });
      else findings.push({ sev: 'good', key: 'fresh', text: 'Taken ' + (days < 1 ? 'today' : Math.round(days) + ' day(s) ago') + ', ' + taken.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + '.' });
    }

    // 3. Location
    if (exif && exif.lat != null && site) {
      const km = window.BC_SCORE.distanceKm({ lat: exif.lat, lng: exif.lng }, site);
      if (km > 0.3) findings.push({ sev: 'bad', key: 'far', text: 'Taken ' + (km < 10 ? km.toFixed(1) : Math.round(km)) + ' km from the registered site.' });
      else findings.push({ sev: 'good', key: 'onsite', text: 'Taken on site (' + Math.round(km * 1000) + ' m from the registered location).' });
    } else if (exif) findings.push({ sev: 'warn', key: 'nogps', text: 'No location inside the photo. Turn on location for the phone camera, or capture in the SiteProve app.' });

    // 4. Camera and editing software
    if (exif && (exif.make || exif.model)) findings.push({ sev: 'good', key: 'camera', text: 'Camera: ' + [exif.make, exif.model].filter(Boolean).join(' ') + '.' });
    if (exif && exif.software && EDITORS.test(exif.software)) findings.push({ sev: 'bad', key: 'edited', text: 'Saved by editing software (' + exif.software + ').' });

    // 5. Screenshot signs
    const portraitTall = h / w > 1.9;
    if ((!exif || !exif.make) && (SCREEN_WIDTHS.includes(w) && portraitTall || file.type === 'image/png')) {
      findings.push({ sev: 'bad', key: 'screenshot', text: 'Looks like a screenshot (' + w + ' x ' + h + ', no camera details).' });
    }

    const bad = findings.some(f => f.sev === 'bad');
    const warn = findings.some(f => f.sev === 'warn');
    const verdict = bad ? 'fail' : warn ? 'review' : 'pass';
    const data = { name: file.name, size: file.size, w, h, exif, fp, findings, verdict, thumb: thumb(img, 360) };
    URL.revokeObjectURL(url);
    return data;
  }

  // ---------- AI review (only when the page is allowed to ask Claude) ----------
  let samplePromise = null;
  function getSample() {
    if (!samplePromise) {
      samplePromise = (window.claude && window.claude.use) ? window.claude.use('sample').catch(() => null) : Promise.resolve(null);
    }
    return samplePromise;
  }

  async function aiReview(file, claim, challenge) {
    const sample = await getSample();
    if (!sample) return { unavailable: true };
    try {
      const lim = sample.limits ? await sample.limits() : { images: true };
      if (!lim || !lim.images) return { unavailable: true };
    } catch (e) { return { unavailable: true }; }
    const prompt = [
      'You check construction site evidence photos for SiteProve, a building safety record in Ghana.',
      'The site team claims this photo shows: ' + claim + '.',
      challenge ? 'They were asked to write the one-time code ' + challenge + ' on paper and show it in the photo.' : '',
      'Look only at the image. Reply with JSON only, no other text, in this shape:',
      '{"shows":"one sentence on what is actually visible","matchesClaim":"yes|partly|no|unclear","markings":"brand, size or standards marks you can read, or none",',
      '"countEstimate":"how many items or bundles you can count, or unknown","challengeCodeVisible":"yes|no|not asked",',
      '"looksLikeScreenOrScreenshot":"yes|no","looksLikeStockOrInternetImage":"yes|no","concerns":["short concern", "..."]}'
    ].filter(Boolean).join('\n');
    try {
      const res = await sample(prompt, { images: [file], modelTier: 'default' });
      const text = (res && res.text) || '';
      const m = text.match(/\{[\s\S]*\}/);
      return m ? JSON.parse(m[0]) : { shows: text.slice(0, 300) };
    } catch (e) {
      if (e && e.code === 'not_granted') return { unavailable: true };
      if (e && e.code === 'rate_limited') return { error: 'The AI review is busy. Try again in a minute.' };
      return { error: 'The AI review could not run on this photo.' };
    }
  }

  function challengeCode() {
    const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = 'SP-';
    for (let i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)];
    return s;
  }

  window.BC_EVIDENCE = { analyse, aiReview, readExif, challengeCode, getSample };
})();
