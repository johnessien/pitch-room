/* SiteProve prototype: supply chain.
   - Public Materials page: certified sellers near you, prices, wider search on a paid plan, request items, standard invoice.
   - Invoice check page (#inv-NUMBER), opened by the QR code on every invoice.
   - Private supplier workspace (stock and warehouse, receiving with checks, sales tied to projects, requests,
     deliveries, staff, prices, documents) and the manufacturer's view (batches and where they went).
   - Administration views across all suppliers (Suppliers, Price watch).
   Privacy: a supplier sees only its own workspace; administration sees all and every view is logged. */
(function () {
  'use strict';
  const D = window.BC_DATA, SD = window.BC_SUPPLY_DATA, S = window.BC_SCORE, U = window.BC_UI, G = window.BC_GEO, E = window.BC_EVIDENCE;
  const { esc, fmtDate, chip, project, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};

  SD.SUPPLIERS.forEach(s => s.lots.forEach(l => { l.owner = s.id; }));
  (function seedTrade() { const k = SD.SUPPLIERS.find(s => s.id === 's-kpone'); if (!k || k.authorised) return;
    k.authorised = [{ maker: 'mk-volta', ref: 'DL-VS-2026-014', to: '2027-03-31' }, { maker: 'mk-coast', ref: 'DL-CC-2026-221', to: '2027-01-31' }];
    k.wprices = {}; Object.keys(k.prices).forEach(pid => { k.wprices[pid] = Math.round(k.prices[pid] * 0.92 * 10) / 10; }); })();
  STATE.sales = STATE.sales || SD.SALES.map(x => x.date < '2026-11-15' ? Object.assign({ paid: { mode: /Flat/.test(x.evat) ? 'pickup' : 'held', released: x.delivered || x.date, method: /Flat/.test(x.evat) ? 'Cash' : 'MTN MoMo', ref: 'MP' + x.id.replace('INV-', '') + '01', date: x.date } }, x) : x);
  STATE.orders = STATE.orders || SD.ORDERS.slice();
  STATE.plan = STATE.plan || 'free';
  STATE.subs = STATE.subs || [];
  STATE.matProduct = STATE.matProduct || 'rod-y12';
  STATE.matRange = STATE.matRange || 10;
  STATE.matSort = STATE.matSort || 'price';
  STATE.supTab = STATE.supTab || {};
  STATE.priceProduct = STATE.priceProduct || 'rod-y12';
  STATE.matType = STATE.matType || 'all';
  STATE.matSize = STATE.matSize || 'any';
  STATE.threads = STATE.threads || {};
  STATE.basket = STATE.basket || [{ pid: 'cem-425', qty: 100 }, { pid: 'rod-y12', qty: 120 }, { pid: 'chip-34', qty: 20 }, { pid: 'sand-sharp', qty: 20 }];

  const prod = id => SD.PRODUCTS.find(p => p.id === id) || { id, name: 'Item', unit: 'piece', cat: 'Other building items', base: 0 };
  const iname = i => i.pid ? prod(i.pid).name : (i.name || 'Item');
  const trendOf = pid => SD.TREND[pid] || Array(6).fill(prod(pid).base);
  const maker = id => SD.MAKERS.find(m => m.id === id);
  const sup = id => SD.SUPPLIERS.find(s => s.id === id);
  const money = n => 'GH¢' + (Math.round(n * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const km = d => d < 1 ? Math.round(d * 1000) + ' m' : d < 10 ? d.toFixed(1) + ' km' : Math.round(d) + ' km';
  const median = a => { const b = a.slice().sort((x, y) => x - y); const n = b.length; return !n ? 0 : n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
  const here = () => STATE.you || { lat: 5.6912, lng: -0.1021, label: 'East Legon Hills (the sample house)', def: true };
  const plan = () => SD.PLANS.find(p => p.id === STATE.plan);
  const C = () => V.charts || {};
  function audit(what) { if (STATE.audit) STATE.audit.unshift({ t: new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' '), who: (STATE.user && STATE.user.name) || 'Visitor', what }); }
  const vatOn = s => (s.docs || []).some(d => /VAT/.test(d[0]) && !/^Not/.test(d[1]));
  // Ghana from 1 January 2026: VAT 15%, NHIL 2.5% and GETFund levy 2.5% on the same base (20% in all); COVID levy repealed.
  const r2 = n => Math.round(n * 100) / 100;
  function totalsOf(sale) {
    const sub = r2(sale.items.reduce((a, i) => a + i.qty * i.price, 0)), del = r2(sale.deliveryFee || 0), base = sub + del;
    const v = vatOn(SD.SUPPLIERS.find(x => x.id === sale.sid) || {});
    const vat = v ? r2(base * 0.15) : 0, nhil = v ? r2(base * 0.025) : 0, getf = v ? r2(base * 0.025) : 0;
    return { sub, del, vat, nhil, getf, tax: r2(vat + nhil + getf), total: r2(base + vat + nhil + getf), vatReg: v };
  }
  const saleTotal = sale => totalsOf(sale).total;

  // ---------- Certificate chain rules ----------
  function lotStatus(l) {
    if (l.quarantine) return { k: 'quarantine', st: 'failed', text: 'Held back: not for sale' };
    if (l.suspect) return { k: 'suspect', st: 'failed', text: 'More of this batch recorded than the maker made' };
    const m = maker(l.maker);
    if (!m) return { k: 'unknown', st: 'missing', text: 'Maker not on SiteProve' };
    if (m.cert.status !== 'valid') return { k: 'expired', st: 'failed', text: 'Maker\'s certificate expired' };
    if (!l.makerInv) return { k: 'noinv', st: 'missing', text: 'Maker\'s invoice missing' };
    if (/waiting/i.test(l.makerInv)) return { k: 'check', st: 'pending', text: 'Invoice waiting for checking' };
    if (!l.photos) return { k: 'nophoto', st: 'missing', text: 'No photos of the stock' };
    const b = SD.BATCHES.find(x => x.id === l.batch);
    if (b && !l.via && !b.sold.some(([s]) => s === l.owner)) return { k: 'batch', st: 'pending', text: 'Maker has no record of selling this batch to you' };
    return { k: 'ok', st: 'verified', text: 'Full certificate chain' };
  }
  function chainPct(s) {
    if (!s.lots.length) return s.status === 'Verified' ? 100 : 0;
    const all = s.lots.reduce((a, l) => a + l.left * (s.prices[l.product] || prod(l.product).base), 0) || 1;
    const ok = s.lots.filter(l => lotStatus(l).k === 'ok').reduce((a, l) => a + l.left * (s.prices[l.product] || prod(l.product).base), 0);
    return Math.round(100 * ok / all);
  }
  function stockOf(s, pid) {
    if (s.lots.some(l => l.product === pid)) return s.lots.filter(l => l.product === pid && lotStatus(l).k === 'ok').reduce((a, l) => a + l.left, 0);
    if (s.stock && s.stock[pid] != null) return s.stock[pid];
    if (!s.prices[pid]) return 0;
    let h = 0; (s.id + pid).split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) % 997; });
    return pid === 'blk-6' ? 2000 + h * 9 : pid.startsWith('cem') ? 300 + h * 3 : 40 + h;
  }
  function districtMedian(pid) { return median(SD.SUPPLIERS.filter(s => s.prices[pid] && S.distanceKm(s, { lat: 5.67, lng: -0.11 }) < 25).map(s => s.prices[pid])); }

  // ---------- Small charts ----------
  function spread(rows, med, o) {
    // rows: [{ v, label, tip, ok }]; a number line with the usual price band and median.
    o = o || {};
    if (!rows.length) return '';
    const W = 620, H = 118, L = 16, R = 16;
    const vals = rows.map(r => r.v).concat([med * 0.9, med * 1.1]);
    const lo = Math.min(...vals) * 0.97, hi = Math.max(...vals) * 1.03;
    const X = v => L + (W - L - R) * (v - lo) / (hi - lo || 1);
    const dots = rows.slice().sort((a, b) => a.v - b.v).map((r, i) => `<circle cx="${X(r.v)}" cy="${56 + (i % 3 - 1) * 12}" r="7" fill="${r.ok ? '#2c7a4b' : '#d99a06'}" stroke="#fff" stroke-width="2" data-tip="${esc(r.tip)}"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'Prices from each seller')}">
      <rect x="${X(med * 0.9)}" y="22" width="${X(med * 1.1) - X(med * 0.9)}" height="68" rx="6" fill="rgba(28,90,140,.09)" data-tip="${esc('Usual range: ' + money(med * 0.9) + ' to ' + money(med * 1.1))}"/>
      <line x1="${X(med)}" x2="${X(med)}" y1="16" y2="96" stroke="#1c5a8c" stroke-width="2" stroke-dasharray="4 3"/>
      <text x="${X(med)}" y="12" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1c5a8c">Usual ${money(med)}</text>
      <line x1="${L}" x2="${W - R}" y1="98" y2="98" stroke="rgba(21,33,44,.2)"/>
      ${[lo, (lo + hi) / 2, hi].map(t => `<text x="${X(t)}" y="113" font-size="10.5" fill="#4c5864" text-anchor="${t === lo ? 'start' : t === hi ? 'end' : 'middle'}">${money(Math.round(t))}</text>`).join('')}
      ${dots}</svg>`;
  }
  function bars(rows, fmt) {
    const W = 560, rowH = 30, H = rows.length * rowH + 6, lx = 190, bw = W - lx - 90, max = Math.max(...rows.map(r => r.value), 1);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">${rows.map((r, i) => { const y = i * rowH + 3, w = Math.max(2, bw * r.value / max); return `<text x="${lx - 8}" y="${y + 17}" font-size="12.5" fill="#15212c" text-anchor="end">${esc(r.label.length > 26 ? r.label.slice(0, 25) + '…' : r.label)}</text><rect x="${lx}" y="${y + 5}" width="${w}" height="16" rx="4" fill="${r.color || '#2a78d6'}" data-tip="${esc(r.tip || r.label + ': ' + fmt(r.value))}"/><text x="${lx + w + 6}" y="${y + 17}" font-size="12" font-weight="600" fill="#15212c">${fmt(r.value)}</text>`; }).join('')}</svg>`;
  }

  // ---------- Map markers for sellers ----------
  function markers(list, pid) {
    return list.filter(x => G.inMap(x.s.lat, x.s.lng)).map(x => ({
      lat: x.s.lat, lng: x.s.lng, id: x.s.id, act: 'supdetail',
      label: x.price ? (x.price < 20 ? x.price.toFixed(1) : Math.round(x.price)) : '',
      color: x.s.status !== 'Verified' ? '#7b8794' : chainPct(x.s) === 100 ? '#2c7a4b' : '#d99a06',
      tip: x.s.name + ' · ' + (x.price ? money(x.price) + ' per ' + prod(pid).unit : 'does not sell this') + ' · ' + km(x.km)
    }));
  }

  // ---------- Public: Materials ----------
  const TYPES = [['all', 'All vendors'], ['shop', 'Shops'], ['wholesale', 'Wholesalers and depots'], ['producer', 'Producers and quarries']];
  // Trade buyers (signed-in professionals, companies, vendors, staff) see exact stock and trade prices; the public sees retail prices only.
  const trade = () => { const u = STATE.user; return !!u && /pro|vendor|supplier|admin/.test(u.role); };
  const sellerType = s => /quarry|producer|mill|plant|factory/i.test(s.kind) ? 'producer' : /wholesal|depot/i.test(s.kind) ? 'wholesale' : 'shop';
  function sellers(pid, range, unfiltered) {
    const me = here();
    return SD.SUPPLIERS.map(s => ({ s, km: S.distanceKm(me, s), price: s.prices[pid] || 0, stock: stockOf(s, pid) }))
      .filter(x => x.price && x.km <= range && !x.s.hidden)
      .filter(x => unfiltered || ((STATE.matType === 'all' || sellerType(x.s) === STATE.matType) && (STATE.matSize === 'any' || x.s.size.startsWith(STATE.matSize))));
  }
  const WORDS = { stone: 'chip-34', stones: 'chip-34', gravel: 'chip-34', chipping: 'chip-34', chippings: 'chip-34', dust: 'dust', sand: 'sand-sharp', plaster: 'sand-plaster', rod: 'rod-y12', rods: 'rod-y12', iron: 'rod-y12', steel: 'rod-y12', y12: 'rod-y12', y16: 'rod-y16', y10: 'rod-y10', cement: 'cem-425', block: 'blk-6', blocks: 'blk-6', roofing: 'roof-045', roof: 'roof-045', cable: 'cab-25', wire: 'cab-25', wires: 'cab-25', pipe: 'pipe-110', pipes: 'pipe-110', tile: 'tile-60', tiles: 'tile-60' };
  function findProduct(q) {
    q = (q || '').toLowerCase().trim(); if (!q) return null;
    const sold = SD.PRODUCTS.filter(p => SD.SUPPLIERS.some(v => v.prices[p.id]));
    const byName = sold.find(p => p.name.toLowerCase().includes(q));
    if (byName && q.length > 3) return byName.id;
    const w = q.split(/[^a-z0-9]+/).find(t => WORDS[t]);
    if (w) return WORDS[w];
    const direct = sold.find(p => p.name.toLowerCase().includes(q) || p.cat.toLowerCase().includes(q));
    return direct ? direct.id : null;
  }
  V.materials = function () {
    const pid = STATE.matProduct, p = prod(pid), pl = plan(), me = here();
    const range = Math.min(STATE.matRange, pl.range);
    let list = sellers(pid, range);
    list.sort((a, b) => STATE.matSort === 'price' ? a.price - b.price : a.km - b.km);
    const all = sellers(pid, 1000);
    const hidden = sellers(pid, range, true).length - list.length;
    const beyond = all.filter(x => x.km > range).sort((a, b) => a.km - b.km);
    const cheaperFar = beyond.filter(x => x.price < (list.length ? Math.min(...list.map(y => y.price)) : Infinity));
    const med = districtMedian(pid) || p.base;
    const ok = list.filter(x => x.s.status === 'Verified');
    const cheapest = ok.length ? ok.reduce((a, b) => a.price <= b.price ? a : b) : null;
    const quick = [[5, '5 km'], [10, '10 km'], [20, '20 km'], [50, '50 km'], [100, '100 km'], [1000, 'Whole country']];
    const trend = trendOf(pid).map((v, i) => ({ v, label: SD.MONTHS[i] + ' 2026', short: SD.MONTHS[i] }));
    const html = `
      <div class="pagehead"><div><h1>Certified building materials near you</h1><p>Find checked shops, depots and factories around you, compare prices, and make sure what you buy comes from a certified maker. Every invoice made here is tied to your building project.</p></div>
        <div class="row"><a class="btn" href="#join">Sell on SiteProve</a><button class="btn primary" data-act="plans">Search further</button></div></div>
      <div class="explore">
        <section class="panel stack">
          <div class="youbar"><i></i><div><b>${me.def ? 'Showing from' : 'You are at'}</b> ${esc(STATE.youPlace || me.label)}<div class="small muted">${me.def ? 'Choose where you are for real distances' : me.lat.toFixed(5) + ', ' + me.lng.toFixed(5)}</div></div></div>
          <div class="chips">${D.AREAS.slice(0, 9).map((a, i) => `<button data-act="exarea" data-i="${i}">${esc(a.name)}</button>`).join('')}</div>
          <div class="row"><input id="mat-c" type="text" placeholder="Coordinates, e.g. 5.6912, -0.1021" aria-label="Coordinates" style="flex:1"><button class="btn" data-act="matcoords">Go</button></div>
          ${U.uploader({ id: 'matloc', label: 'Or share a photo taken where you are', hint: 'Its GPS sets your location', kind: 'image', change: 'exlocfile', multiple: false })}
          <p class="small muted">Land documents, search and site boards are on <a href="#explore">Explore</a>. Double-click the map to set a spot.</p>
          <h3>What do you need?</h3>
          <div class="row"><input id="mat-s" type="search" list="mat-list" placeholder="Type it: cement, chippings, sand, Y12…" aria-label="What do you need" style="flex:1"><button class="btn primary" data-act="matfind">Find</button></div>
          <datalist id="mat-list">${SD.PRODUCTS.filter(x => SD.SUPPLIERS.some(v => v.prices[x.id])).map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>
          ${V.searchResults ? V.searchResults() : ''}
          <div class="chips">${SD.CATS.filter(c => SD.PRODUCTS.some(x => x.cat === c && SD.SUPPLIERS.some(v => v.prices[x.id]))).map(c => `<button data-act="matcat" data-c="${esc(c)}" class="${c === p.cat ? 'on' : ''}" aria-pressed="${c === p.cat}">${esc(c)}</button>`).join('')}</div>
          <div class="chips sub">${SD.PRODUCTS.filter(x => x.cat === p.cat).map(x => `<button data-act="matprod" data-p="${x.id}" aria-pressed="${x.id === pid}" class="${x.id === pid ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>
          <h3>From whom?</h3>
          <div class="chips">${TYPES.map(([k, l]) => `<button data-act="mattype" data-k="${k}" class="${STATE.matType === k ? 'on' : ''}" aria-pressed="${STATE.matType === k}">${l}</button>`).join('')}</div>
          <div class="chips">${[['any', 'Any size'], ['Small', 'Small'], ['Medium', 'Medium'], ['Large', 'Large']].map(([k, l]) => `<button data-act="matsize" data-k="${k}" class="${STATE.matSize === k ? 'on' : ''}" aria-pressed="${STATE.matSize === k}">${l}</button>`).join('')}</div>
          <h3>How far?</h3>
          <div class="chips">${quick.map(([v, l]) => { const locked = v > pl.range; return `<button data-act="matrange" data-v="${v}" class="${range === v ? 'on' : ''}${locked ? ' locked' : ''}" aria-pressed="${range === v}">${l}${locked ? ' · Premium' : ''}</button>`; }).join('')}</div>
          <label class="field" for="mat-r">Within <b>${range >= 1000 ? 'the whole country' : range + ' km'}</b><input id="mat-r" type="range" min="1" max="${Math.min(pl.range, 100)}" value="${Math.min(range, 100)}" data-change="matrangeslider"></label>
          <div class="planbox"><div><b>${esc(pl.name)} plan</b><div class="small muted">${pl.range >= 1000 ? 'Whole country' : 'Up to ' + pl.range + ' km'}${pl.fee ? ' · ' + money(pl.fee) + ' a month' : ''}</div></div><button class="btn sm" data-act="plans">${pl.id === 'business' ? 'See plans' : 'Upgrade'}</button></div>
          <h3>Check an invoice</h3>
          <div class="row"><input id="inv-q" type="text" placeholder="Invoice number, e.g. INV-55120" aria-label="Invoice number" style="flex:1"><button class="btn" data-act="invcheck">Check</button></div>
        </section>
        <div class="stack">
          ${G.streetMap([], { id: 'matmap', focus: me, zoom: 0.55, you: STATE.you, radiusKm: STATE.you && range <= 20 ? range : 0, height: 420, pick: true, markers: markers(list, pid) })}
          <div class="kpis">
            <div class="kpi"><b>${ok.length}</b><span>Verified sellers within ${range >= 1000 ? 'Ghana' : range + ' km'}</span></div>
            <div class="kpi"><b>${cheapest ? money(cheapest.price) : 'None'}</b><span>Lowest price${cheapest ? ', ' + esc(cheapest.s.area) : ''}</span></div>
            <div class="kpi"><b>${money(med)}</b><span>Usual price in the district</span></div>
            <div class="kpi"><b>${trendOf(pid)[5] >= trendOf(pid)[0] ? '+' : ''}${Math.round(100 * (trendOf(pid)[5] - trendOf(pid)[0]) / trendOf(pid)[0])}%</b><span>Price change since June</span></div>
          </div>
          <section class="panel">
            <div class="panel-head"><h2>${esc(p.name)}, per ${esc(p.unit)}</h2><div class="tabs" role="group" aria-label="Sort"><button data-act="matsort" data-s="price" aria-pressed="${STATE.matSort === 'price'}">Cheapest first</button><button data-act="matsort" data-s="near" aria-pressed="${STATE.matSort === 'near'}">Closest first</button></div></div>
            <div class="chart">${spread(list.map(x => ({ v: x.price, ok: x.s.status === 'Verified' && chainPct(x.s) === 100, tip: x.s.name + ': ' + money(x.price) + ', ' + km(x.km) })), med, { label: 'Price from each seller compared with the usual price' })}</div>
            <p class="small muted">Each dot is one seller. Green: every item in stock has a full certificate chain. Amber: some stock needs checking.</p>
            <div class="tablewrap"><table><thead><tr><th>Seller</th><th class="n">Distance</th><th class="n">Price</th><th class="n">In stock</th><th>Certificate chain</th><th></th></tr></thead><tbody>
              ${list.map(x => { const pct = chainPct(x.s), diff = (x.price - med) / med; return `<tr class="click" data-act="supdetail" data-id="${x.s.id}" tabindex="0"><td><b>${esc(x.s.name)}</b><div class="small muted">${esc(x.s.kind)} · ${esc(x.s.size.replace(' business', ''))} · ${esc(x.s.area)}${x.s.delivery ? ' · delivers' : ' · pick up only'}${x.s.minOrder ? ' · ' + esc(x.s.minOrder) : ''}${p.custom ? ' · own listing' : ''}</div></td><td class="n num">${km(x.km)}</td><td class="n num"><b>${money(x.price)}</b>${trade() && (x.s.wprices || {})[pid] ? '<div class="small">Trade ' + money(x.s.wprices[pid]) + ' from ' + ((x.s.wmin || {})[pid] || 10) + '</div>' : ''}${diff > 0.15 ? '<div class="small" style="color:var(--bad)">' + Math.round(diff * 100) + '% above usual</div>' : diff < -0.12 ? '<div class="small" style="color:var(--good)">' + Math.round(-diff * 100) + '% below usual</div>' : ''}</td><td class="n num">${trade() ? x.stock.toLocaleString('en-GB') : x.stock > 0 ? 'In stock' : 'Out'}</td>
                <td>${x.s.status !== 'Verified' ? chip('pending', 'Seller not yet verified') : pct === 100 ? chip('verified', 'Full chain') : chip('pending', pct + '% of stock checked')}</td>
                <td>${x.s.status === 'Verified' ? `<button class="btn sm primary" data-act="matreq" data-id="${x.s.id}">Request quote</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="6" class="muted">No verified seller of ${esc(p.name.toLowerCase())} within ${range} km. Try a wider range.</td></tr>`}
            </tbody></table></div>
            ${hidden > 0 ? `<p class="small muted" style="margin-top:10px">${hidden} more in range hidden by your filters.</p>` : ''}
            ${p.bulk ? '<p class="small muted">Stones, chippings and sand are priced per tonne. Prices per tipper trip are converted to tonnes from the weighbridge ticket, so sellers compare fairly. Every trip must carry a Minerals Commission waybill.</p>' : ''}
            ${beyond.length ? `<p class="small" style="margin-top:10px">${beyond.length} more seller${beyond.length === 1 ? '' : 's'} further away${cheaperFar.length ? ', ' + cheaperFar.length + ' of them cheaper (from ' + money(Math.min(...cheaperFar.map(x => x.price))) + ' in ' + esc(cheaperFar.sort((a, b) => a.price - b.price)[0].s.area) + ')' : ''}. ${beyond[0].km > pl.range ? '<a href="#" data-act="plans">Search further with a paid plan</a>.' : 'Widen the range to see them.'}</p>` : ''}
          </section>
          ${basketPanel(range)}
          <div class="grid g2">
            <section class="panel"><h3>Usual price across the district</h3><p class="small muted">Median of certified sellers each month, ${esc(p.name)}</p><div class="chart">${C().area ? C().area(trend, { label: 'Usual price by month', unit: 'GH¢' }) : ''}</div></section>
            <section class="panel stack"><h3>How buying here protects your building</h3>
              <ul class="findings"><li class="good"><i></i><span>Only sellers with a checked business registration and tax number can sell here.</span></li>
              <li class="good"><i></i><span>Each item is traced to a certified maker, its batch number and the maker's invoice.</span></li>
              <li class="good"><i></i><span>Your invoice carries the project code, so the delivery lands in the building's record and counts toward its certification.</span></li>
              <li class="good"><i></i><span>Each invoice has a QR code anyone can scan to check it is genuine.</span></li></ul></section>
          </div>
        </div>
      </div>`;
    return { title: 'Materials', nav: 'materials', html };
  };
  // Price a whole list: which single vendor is cheapest for everything, and the cheapest split.
  function basketPanel(range) {
    const me = here(), b = STATE.basket;
    const vend = SD.SUPPLIERS.filter(v => v.status === 'Verified' && !v.hidden && S.distanceKm(me, v) <= range).map(v => {
      const have = b.filter(i => v.prices[i.pid] && stockOf(v, i.pid) >= i.qty), miss = b.filter(i => !have.includes(i));
      return { v, km: S.distanceKm(me, v), have, miss, total: have.reduce((a, i) => a + i.qty * v.prices[i.pid], 0) };
    }).filter(x => x.have.length).sort((a, c) => (a.miss.length - c.miss.length) || (a.total - c.total));
    const split = b.map(i => { const opts = vend.filter(x => x.have.includes(i)).sort((a, c) => a.v.prices[i.pid] - c.v.prices[i.pid]); return { i, best: opts[0] }; });
    const splitTotal = split.reduce((a, x) => a + (x.best ? x.i.qty * x.best.v.prices[x.i.pid] : 0), 0);
    const splitN = new Set(split.filter(x => x.best).map(x => x.best.v.id)).size;
    const full = vend.filter(x => !x.miss.length);
    return `<section class="panel stack"><div class="panel-head"><h2>Price a whole list</h2><span class="small muted">Compare every vendor in range for everything you need at once</span></div>
      <div class="stack" style="gap:8px">${b.map((i, k) => `<div class="row"><select data-change="bkp" data-k="${k}" aria-label="Item" style="flex:1">${SD.PRODUCTS.filter(p => SD.SUPPLIERS.some(v => v.prices[p.id])).map(p => `<option value="${p.id}" ${p.id === i.pid ? 'selected' : ''}>${esc(p.name)} (per ${esc(p.unit)})</option>`).join('')}</select><input type="number" min="1" value="${i.qty}" data-change="bkq" data-k="${k}" aria-label="Quantity" style="width:100px"><button class="btn sm danger" data-act="bkdel" data-k="${k}" aria-label="Remove">Remove</button></div>`).join('')}
        <div><button class="btn sm" data-act="bkadd">Add an item</button></div></div>
      ${vend.length ? `<div class="tablewrap"><table><thead><tr><th>Vendor</th><th class="n">Distance</th><th>Has in stock</th><th class="n">Total for what they have</th><th></th></tr></thead><tbody>
        ${vend.slice(0, 8).map((x, n) => `<tr><td><b>${esc(x.v.name)}</b>${n === 0 && !x.miss.length ? ' ' + chip('verified', 'Cheapest for everything') : ''}<div class="small muted">${esc(x.v.kind)}</div></td><td class="n num">${km(x.km)}</td><td class="small">${x.miss.length ? x.have.length + ' of ' + b.length + '<div class="muted">Missing: ' + x.miss.map(i => esc(prod(i.pid).name)).join(', ') + '</div>' : 'Everything'}</td><td class="n num"><b>${money(Math.round(x.total))}</b></td><td><button class="btn sm ${n === 0 ? 'primary' : ''}" data-act="bkreq" data-id="${x.v.id}">Request ${x.miss.length ? 'these' : 'all'}</button></td></tr>`).join('')}
      </tbody></table></div>
      <div class="split"><div><b>Cheapest split:</b> ${money(Math.round(splitTotal))} from ${splitN} vendor${splitN === 1 ? '' : 's'}${full.length ? ', saving ' + money(Math.max(0, Math.round(full[0].total - splitTotal))) + ' against one vendor for everything' : ''}.</div>
        <ul class="small">${split.map(x => `<li>${esc(prod(x.i.pid).name)} x ${x.i.qty}: ${x.best ? esc(x.best.v.name) + ' at ' + money(x.best.v.prices[x.i.pid]) : '<span style="color:var(--bad)">no vendor in range has enough</span>'}</li>`).join('')}</ul></div>` : '<p class="muted small">No vendor in range has these items. Widen the range.</p>'}
    </section>`;
  }
  CH.bkp = el => { STATE.basket[+el.dataset.k].pid = el.value; window.BC_APP.render(); };
  CH.bkq = el => { STATE.basket[+el.dataset.k].qty = Math.max(1, +el.value || 1); window.BC_APP.render(); };
  ACT.bkadd = () => { STATE.basket.push({ pid: 'blk-6', qty: 500 }); window.BC_APP.render(); };
  ACT.bkdel = el => { STATE.basket.splice(+el.dataset.k, 1); window.BC_APP.render(); };
  ACT.bkreq = el => {
    const v = sup(el.dataset.id), items = STATE.basket.filter(i => v.prices[i.pid] && stockOf(v, i.pid) >= i.qty).map(i => ({ ...i }));
    U.modal(`<h3>Request ${items.length} items from ${esc(v.name)}</h3><ul class="items">${items.map(i => `<li><span>${esc(prod(i.pid).name)} x ${i.qty}</span><span class="num">${money(i.qty * v.prices[i.pid])}</span></li>`).join('')}</ul>
      <div class="form-grid"><label class="field" for="rq-c">Project code<input id="rq-c" type="text" value="${esc(STATE.lastProject || 'SP-ACC-0151')}"></label><label class="field" for="rq-r">You are buying as<select id="rq-r"><option>Main contractor</option><option>Electrician</option><option>Plumber</option><option>Owner</option><option>Engineer or architect</option></select></label>
      <label class="field" for="rq-n">Your name or company<input id="rq-n" type="text" value="${esc(STATE.user ? STATE.user.name : '')}"></label><label class="field" for="rq-h">How<select id="rq-h">${v.delivery ? '<option>Delivery to site</option>' : ''}<option>I will pick up</option></select></label>
        <label class="field" for="rq-pay">How you will pay<select id="rq-pay"><option value="held">Through SiteProve, held until delivery</option><option value="direct">Directly to the vendor</option><option value="delivery">On delivery</option><option value="pickup">On pickup at the shop</option></select></label></div>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="bkreqgo" data-id="${v.id}">Send request</button></div>`);
    STATE.bkItems = items;
  };
  ACT.bkreqgo = el => sendOrder(sup(el.dataset.id), STATE.bkItems);
  ACT.matprod = el => { STATE.matProduct = el.dataset.p; window.BC_APP.render(); };
  ACT.matcat = el => { STATE.matProduct = SD.PRODUCTS.find(x => x.cat === el.dataset.c && SD.SUPPLIERS.some(v => v.prices[x.id])).id; window.BC_APP.render(); };
  ACT.mattype = el => { STATE.matType = el.dataset.k; window.BC_APP.render(); };
  ACT.matsize = el => { STATE.matSize = el.dataset.k; window.BC_APP.render(); };
  ACT.matfind = () => { const i = document.getElementById('mat-s') || document.getElementById('buy-s'); const id = findProduct(i && i.value); if (!id) { U.toast('Not found. Try a word like cement, rods, chippings, sand, blocks or roofing.'); return; } STATE.matProduct = id; if (location.hash !== '#materials') location.hash = 'materials'; else window.BC_APP.render(); };
  ACT.buycat = el => { STATE.matProduct = el.dataset.p; location.hash = 'materials'; };
  ACT.matsort = el => { STATE.matSort = el.dataset.s; window.BC_APP.render(); };
  ACT.matrange = el => { const v = +el.dataset.v; if (v > plan().range) { ACT.plans(null, null, v); return; } STATE.matRange = v; window.BC_APP.render(); };
  CH.matrangeslider = el => { STATE.matRange = +el.value; window.BC_APP.render(); };
  ACT.matcoords = () => { const c = G.parseCoords(document.getElementById('mat-c').value); if (!c) { U.toast('Write the coordinates as latitude, longitude, for example 5.6912, -0.1021.'); return; } G.setYou(c.lat, c.lng, 'the coordinates you entered'); };
  ACT.invcheck = () => { const q = (document.getElementById('inv-q').value || '').trim().toUpperCase(); if (!q) { U.toast('Type the invoice number printed on the invoice.'); return; } location.hash = 'inv-' + q; };

  // Plans (sample fees; payment simulated)
  ACT.plans = (el, ev, want) => {
    if (ev) ev.preventDefault();
    U.modal(`<h3>Search further for materials</h3><p class="small muted">${want ? 'Searching ' + (want >= 1000 ? 'the whole country' : 'up to ' + want + ' km') + ' needs a paid plan. ' : ''}Fees are samples to agree. Payment by Mobile Money is simulated in this prototype.</p>
      <div class="plans">${SD.PLANS.map(p => `<div class="plan ${p.id === STATE.plan ? 'on' : ''}"><b>${esc(p.name)}</b><div class="price">${p.fee ? money(p.fee) + '<span> a month</span>' : 'Free'}</div><ul>${p.what.map(w => '<li>' + esc(w) + '</li>').join('')}</ul>${p.id === STATE.plan ? '<span class="chip st-verified">Your plan</span>' : `<button class="btn ${p.id === 'pro' ? 'primary' : ''}" data-act="plango" data-p="${p.id}">${p.fee ? 'Choose and pay' : 'Go back to free'}</button>`}</div>`).join('')}</div>
      <div class="row spread"><span class="small muted">Vendors do not pay to be found. They pay a small fee per invoice made through SiteProve (sample).</span><button class="btn" data-act="closemodal">Close</button></div>`);
  };
  ACT.plango = el => {
    const p = SD.PLANS.find(x => x.id === el.dataset.p);
    STATE.plan = p.id;
    if (p.fee) STATE.subs.push({ plan: p.id, fee: p.fee, who: (STATE.user && STATE.user.name) || 'Public user', date: TODAY });
    audit('Search plan changed to ' + p.name);
    U.closeModal();
    if (p.fee) STATE.matRange = Math.min(Math.max(STATE.matRange, 50), p.range);
    U.toast(p.fee ? p.name + ' plan active. Paid ' + money(p.fee) + ' by Mobile Money (simulated).' : 'Back on the free plan.');
    window.BC_APP.render();
  };

  // Seller card (public): only what a buyer needs, never their customers.
  ACT.supdetail = (el, ev) => {
    if (ev) ev.preventDefault();
    const s = sup(el.dataset.id), me = here(), pct = chainPct(s);
    U.drawer(`<div class="small muted">${esc(s.kind)} · ${esc(s.size)}</div><h2>${esc(s.name)}</h2>
      <div class="row">${chip(s.status === 'Verified' ? 'verified' : 'pending', s.status === 'Verified' ? 'Business checked' : 'Not yet verified')} ${s.status === 'Verified' ? (pct === 100 ? chip('verified', 'Full certificate chain') : chip('pending', pct + '% of stock checked')) : ''}</div>
      ${s.minOrder ? '<p class="small"><b>Minimum order:</b> ' + esc(s.minOrder) + '</p>' : ''}<p class="small">${esc(s.area)} · ${km(S.distanceKm(me, s))} from ${me.def ? 'the sample house' : 'you'} · on SiteProve since ${s.since} · ${s.delivery ? 'delivers to site' : 'pick up only'}</p>
      <h3>Prices</h3><div class="tablewrap"><table><tbody>${Object.entries(s.prices).map(([pid, v]) => `<tr><td>${esc(prod(pid).name)}<div class="small muted">per ${esc(prod(pid).unit)}</div></td><td class="n num"><b>${money(v)}</b></td><td class="n num small muted">${stockOf(s, pid).toLocaleString('en-GB')} in stock</td></tr>`).join('')}</tbody></table></div>
      ${s.docs.length ? `<h3>Checked documents</h3><ul class="items">${s.docs.map(d => `<li><span class="small">${esc(d[0])}</span>${chip(/Verified|Connected/.test(d[1]) ? 'verified' : /Expires|Uploaded/.test(d[1]) ? 'pending' : 'upcoming', d[1])}</li>`).join('')}</ul>` : ''}
      <p class="small muted">Stock, staff and customer records are private to the seller and SiteProve administration.</p>
      ${s.status === 'Verified' ? `<button class="btn primary" data-act="matreq" data-id="${s.id}">Request items</button>` : ''}`);
  };

  // Request items (phase 2 ordering)
  ACT.matreq = (el, ev) => {
    if (ev) ev.preventDefault();
    const s = sup(el.dataset.id), u = STATE.user;
    const pids = Object.keys(s.prices);
    const sel = pids.includes(STATE.matProduct) ? STATE.matProduct : pids[0];
    U.modal(`<h3>Request items from ${esc(s.name)}</h3>
      <div class="form-grid">
        <label class="field" for="rq-p">Item<select id="rq-p" data-change="rqcalc">${pids.map(pid => `<option value="${pid}" ${pid === sel ? 'selected' : ''}>${esc(prod(pid).name)} · ${money(s.prices[pid])} per ${esc(prod(pid).unit)}</option>`).join('')}</select></label>
        <label class="field" for="rq-q">Quantity<input id="rq-q" type="number" min="1" value="${sel.startsWith('blk') ? 500 : sel.startsWith('cem') ? 50 : prod(sel).bulk ? 20 : 20}" data-change="rqcalc"></label>
        <label class="field" for="rq-c">Project code (from the site board)<input id="rq-c" type="text" value="${esc(STATE.lastProject || 'SP-ACC-0151')}"></label>
        <label class="field" for="rq-r">You are buying as<select id="rq-r"><option>Main contractor</option><option>Electrician</option><option>Plumber</option><option>Owner</option><option>Engineer or architect</option><option>Other</option></select></label>
        <label class="field" for="rq-n">Your name or company<input id="rq-n" type="text" value="${esc(u ? u.name : '')}"></label>
        <label class="field" for="rq-h">How<select id="rq-h">${s.delivery ? '<option>Delivery to site</option>' : ''}<option>I will pick up</option></select></label>
        <label class="field" for="rq-pay">How you will pay<select id="rq-pay"><option value="held">Through SiteProve, held until delivery</option><option value="direct">Directly to the vendor</option><option value="delivery">On delivery</option><option value="pickup">On pickup at the shop</option></select></label>
      </div>
      <p class="small" id="rq-total"></p>
      <p class="small muted">When the seller accepts, SiteProve makes the invoice: it names the maker, batch and certificate of every item and carries your project code, so the delivery goes into the building's record.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="matreqgo" data-id="${s.id}">Send request</button></div>`);
    CH.rqcalc(null, null, s);
  };
  CH.rqcalc = (el, ev, sIn) => {
    const box = document.getElementById('rq-total'); if (!box) return;
    const s = sIn || sup(document.querySelector('[data-act="matreqgo"]').dataset.id);
    const pid = document.getElementById('rq-p').value, q = +document.getElementById('rq-q').value || 0;
    const st = stockOf(s, pid);
    box.innerHTML = `Estimated: <b>${money(q * s.prices[pid])}</b> before VAT and levies. ${q > st ? '<span style="color:var(--bad)">Only ' + st.toLocaleString('en-GB') + ' certified in stock.</span>' : st.toLocaleString('en-GB') + ' certified in stock.'}`;
  };
  ACT.matreqgo = el => {
    const pid = document.getElementById('rq-p').value, qty = +document.getElementById('rq-q').value || 0;
    if (!qty) { U.toast('Enter a quantity.'); return; }
    sendOrder(sup(el.dataset.id), [{ pid, qty }]);
  };
  function sendOrder(s, items) {
    const code = (document.getElementById('rq-c').value || '').trim().toUpperCase();
    if (code && !project(code)) { U.toast('No project with code ' + code + '. Check the site board, or leave it empty.'); return; }
    const o = { id: 'ORD-' + (1042 + STATE.orders.length), sid: s.id, date: TODAY, buyer: { name: document.getElementById('rq-n').value.trim() || 'Public buyer', role: document.getElementById('rq-r').value }, project: code, items, how: document.getElementById('rq-h').value, pay: (document.getElementById('rq-pay') || {}).value || 'held', status: 'New' };
    STATE.orders.unshift(o); STATE.lastProject = code || STATE.lastProject;
    audit('Request ' + o.id + ' sent to ' + s.name);
    U.closeModal();
    if (s.id === 's-kpone') {
      U.modal(`<h3>Request sent</h3><p>${esc(s.name)} has your request <b>${o.id}</b>. When they accept, the invoice is made and ${code ? 'the delivery is added to ' + code + '.' : 'sent to you.'}</p><p class="small muted">To see the seller's side, sign in as the demo Kpone Building Supplies account and open Requests.</p><div class="row spread"><button class="btn" data-act="closemodal">Close</button><button class="btn primary" data-act="signas" data-acc="sup-kpone">Open the seller's workspace (demo)</button></div>`);
    } else {
      setTimeout(() => {
        const sale = acceptOrder(o);
        U.toast(s.name + ' accepted ' + o.id + ' (simulated). Invoice ' + sale.id + ' is ready.');
        showInvoice(sale);
      }, 1200);
      U.toast('Request ' + o.id + ' sent to ' + s.name + '.');
    }
  }

  // Turn a request into a sale and an invoice; take stock from certified lots, oldest first.
  function acceptOrder(o) {
    const s = sup(o.sid);
    const items = [];
    o.items.forEach(it => {
      let need = it.qty;
      const lots = s.lots.filter(l => l.product === it.pid && lotStatus(l).k === 'ok' && l.left > 0).sort((a, b) => a.received.localeCompare(b.received));
      if (!lots.length && s.lots.some(l => l.product === it.pid)) { items.push({ pid: it.pid, qty: it.qty, price: s.prices[it.pid], backorder: true }); return; }
      if (!lots.length) { items.push({ pid: it.pid, qty: it.qty, price: s.prices[it.pid] }); if (s.stock && s.stock[it.pid] != null) s.stock[it.pid] = Math.max(0, s.stock[it.pid] - it.qty); return; }
      lots.forEach(l => { if (need <= 0) return; const take = Math.min(need, l.left); l.left -= take; need -= take; items.push({ pid: it.pid, qty: take, price: s.prices[it.pid], lot: l.id }); });
      (s.moves = s.moves || []).unshift({ pid: it.pid, change: -(it.qty - need), reason: 'Sold on invoice', note: o.project || '', by: (STATE.user && STATE.user.name) || 'System', t: new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' ') });
      if (need > 0) items.push({ pid: it.pid, qty: need, price: s.prices[it.pid], backorder: true });
    });
    const n = 57000 + STATE.sales.length;
    const sale = { id: 'INV-' + n, sid: s.id, date: TODAY, buyer: o.buyer, project: o.project, items, evat: vatOn(s) ? 'SDC-26-1121-' + (90600 + STATE.sales.length) + ' (simulated)' : 'Flat invoice, not VAT registered', delivered: '', order: o.id, fresh: true, payOn: o.pay === 'delivery' || o.pay === 'pickup' ? o.pay : '' };
    STATE.sales.unshift(sale);
    o.status = 'Accepted'; o.invoice = sale.id;
    if (o.how === 'Delivery to site' && s.fleet) s.fleet.unshift({ truck: 'GT 4471-22 (sample)', driver: (s.staff.find(x => /driver/i.test(x.role)) || {}).name || 'Driver', to: o.project || 'Buyer', load: items.map(i => prod(i.pid).name + ' x ' + i.qty).join(', '), status: 'Loading', left: '', sale: sale.id });
    audit('Invoice ' + sale.id + ' made for ' + (o.project || 'a buyer with no project code'));
    return sale;
  }

  // ---------- Invoice ----------
  function invoiceHtml(sale, o) {
    o = o || {};
    const s = sup(sale.sid), p = sale.project ? project(sale.project) : null, total = saleTotal(sale);
    const rows = sale.items.map(i => {
      const pr = prod(i.pid), lot = i.lot ? s.lots.find(l => l.id === i.lot) : null, m = lot ? maker(lot.maker) : SD.MAKERS.find(mk => mk.products.includes(i.pid));
      return `<tr><td><b>${esc(pr.name)}</b><div class="small muted">Maker: ${esc(m ? m.name : 'Not recorded')}${lot ? ' · batch <span class="code">' + esc(lot.batch) + '</span>' : ''}</div><div class="small muted">${m ? esc(m.cert.no) + ', ' + esc(m.cert.standard) : ''}</div>${i.backorder ? '<div class="small" style="color:var(--bad)">To follow: not enough certified stock</div>' : ''}</td><td class="n num">${i.qty.toLocaleString('en-GB')}</td><td class="n num">${money(i.price)}</td><td class="n num">${money(i.qty * i.price)}</td></tr>`;
    }).join('');
    return `<div class="invoice">
      <div class="inv-head"><div><div class="small muted">SiteProve standard invoice</div><h2 class="code">${esc(sale.id)}</h2><div class="small">${fmtDate(sale.date)}</div></div><div class="qr" data-qr="${esc(sale.id)}" data-qrurl="https://johnessien.github.io/pitch-room/siteprove/app/#inv-${esc(sale.id)}"></div></div>
      <div class="grid g2" style="gap:12px">
        <div><div class="small muted">Seller</div><b>${esc(s.name)}</b><div class="small">${esc(s.area)} · ${chip('verified', 'Business checked')}</div><div class="small muted">${vatOn(s) ? 'VAT registered, E-VAT invoicing' : 'Not VAT registered'}</div></div>
        <div><div class="small muted">For the building</div>${p ? `<b><a href="#p-${p.id}">${esc(p.name)}</a></b><div class="small">${esc(p.area)} · <span class="code">${p.id}</span></div>` : '<b>No project code</b><div class="small" style="color:var(--bad)">This purchase does not count toward any building record</div>'}
          <div class="small muted">Bought by: ${o.public ? esc(sale.buyer.role) : esc(sale.buyer.name) + ', ' + esc(sale.buyer.role)}</div></div>
      </div>
      <div class="tablewrap"><table><thead><tr><th>Item and certificate</th><th class="n">Qty</th><th class="n">Unit</th><th class="n">Amount</th></tr></thead><tbody>${rows}
        <tr><td colspan="3"><b>Total before VAT and levies</b></td><td class="n num"><b>${money(total)}</b></td></tr></tbody></table></div>
      <p class="small muted">VAT and levies are worked out by the GRA certified invoicing system (E-VAT) when the seller is VAT registered. Reference: <span class="code">${esc(sale.evat)}</span>. The E-VAT link is simulated in this prototype.</p>
      ${sale.flag ? `<ul class="findings"><li class="bad"><i></i><span>${esc(sale.flag)}</span></li></ul>` : ''}
      ${payBlock(sale, o)}
      <p class="small muted">Scan the QR code, or type the number on the Materials page, to check this invoice is genuine.</p></div>`;
  }
  // Payment. Every vendor is checked and approved by SiteProve, so the buyer can choose:
  //  held     pay through SiteProve now; held and released to the vendor when the buyer confirms delivery
  //  direct   pay the approved vendor directly now (for example when the vendor needs the money to release the goods)
  //  delivery pay on delivery, in person (cash or Mobile Money to the driver); the vendor records it
  //  pickup   pay at the shop when collecting; the vendor records it
  // Whichever way, the payment is recorded against the invoice and the building, and a receipt is issued.
  const MODES = { held: 'Through SiteProve, held until delivery', direct: 'Directly to the vendor', delivery: 'On delivery', pickup: 'On pickup at the shop' };
  function payBlock(sale, o) {
    if (o.public && !o.buyer) return sale.paid ? `<p>${chip('verified', 'Paid')}</p>` : '';
    const u = STATE.user, vendorSide = u && u.role === 'supplier' && u.sid === sale.sid;
    const msgs = (STATE.threads[sale.id] || []).length, total = money(saleTotal(sale));
    const msgBtn = `<button class="btn sm" data-act="msg" data-id="${sale.id}">${vendorSide ? 'Message the buyer' : 'Message the vendor'}${msgs ? ' (' + msgs + ')' : ''}</button>`;
    if (sale.paid) {
      const held = sale.paid.mode === 'held' && !sale.paid.released;
      return `<div class="paybox ${held ? '' : 'paid'}"><div>${held ? chip('pending', 'Paid ' + total + ', held by SiteProve') : chip('verified', 'Paid ' + total)}<div class="small muted">${esc(MODES[sale.paid.mode] || 'Paid')} · ${esc(sale.paid.method)} · ref <span class="code">${esc(sale.paid.ref)}</span> · ${fmtDate(sale.paid.date)}${sale.paid.released ? ' · released to the vendor ' + fmtDate(sale.paid.released) : ''}</div>${held ? `<div class="small">${vendorSide ? 'The money is secured: dispatch now. It is released to you when the receiver signs the waybill.' : 'When the goods arrive, sign the waybill for what arrived. SiteProve then pays the vendor for it; anything short comes back to your wallet.'}</div>` : ''}</div>
        <div class="row">${held && !vendorSide ? `<button class="btn sm good" data-act="payrelease" data-id="${sale.id}">Sign for what arrived</button>` : ''}<button class="btn sm" data-act="doctab" data-id="${sale.id}" data-k="receipt">${held ? 'Deposit slip' : 'Receipt'}</button>${msgBtn}</div></div>`;
    }
    if (vendorSide) return `<div class="paybox"><div><b>Waiting for payment</b><div class="small muted">${sale.payOn ? 'Buyer will pay ' + MODES[sale.payOn].toLowerCase() + '. Record it when you receive it.' : 'The buyer has not paid yet.'}</div></div><div class="row">${sale.payOn ? `<button class="btn sm primary" data-act="payrecord" data-id="${sale.id}">Record payment received</button>` : ''}<button class="btn sm" data-act="pay" data-id="${sale.id}" data-mode="direct" data-side="vendor">Send Mobile Money prompt</button>${msgBtn}</div></div>`;
    return `<div class="paybox"><div><b>Pay ${total}</b><div class="small muted">${sale.payOn ? 'You chose to pay ' + MODES[sale.payOn].toLowerCase() + '.' : 'Every vendor on SiteProve is checked and approved. Choose how to pay:'}</div></div>
      <div class="paychoices">
        <button class="btn sm primary" data-act="pay" data-id="${sale.id}" data-mode="held">Pay through SiteProve<span>Held until you confirm delivery</span></button>
        <button class="btn sm" data-act="pay" data-id="${sale.id}" data-mode="direct">Pay the vendor directly<span>When they need payment to release the goods</span></button>
        ${sale.payOn ? '' : `<button class="btn sm" data-act="payon" data-id="${sale.id}" data-mode="delivery">Pay on delivery<span>Cash or Mobile Money to the driver</span></button><button class="btn sm" data-act="payon" data-id="${sale.id}" data-mode="pickup">Pay on pickup<span>At the shop when you collect</span></button>`}
      </div>${msgBtn}</div>`;
  }
  ACT.pay = el => {
    const sale = STATE.sales.find(x => x.id === el.dataset.id), vendor = el.dataset.side === 'vendor', mode = el.dataset.mode || 'direct';
    U.modal(`<h3>${vendor ? 'Send a Mobile Money prompt to the buyer' : mode === 'held' ? 'Pay through SiteProve' : 'Pay the vendor directly'}</h3>
      <p class="small">${esc(sup(sale.sid).name)} · invoice <span class="code">${sale.id}</span> · <b>${money(saleTotal(sale))}</b></p>
      <p class="small">${mode === 'held' ? 'SiteProve holds the money and releases it to the vendor when you confirm the goods arrived. If they never arrive, you get it back.' : 'The money goes straight to the vendor\'s registered merchant account. The vendor is checked and approved by SiteProve, and the payment is recorded on the invoice and the building record.'}</p>
      <div class="form-grid"><label class="field" for="pm-n">Network<select id="pm-n"><option>MTN MoMo</option><option>Telecel Cash</option><option>AT Money</option><option>Bank card</option></select></label>
      <label class="field" for="pm-p">${vendor ? 'Buyer\'s' : 'Your'} Mobile Money number<input id="pm-p" type="tel" placeholder="024 000 0000"></label></div>
      <p class="small muted">A prompt appears on the phone. The payer approves it there with their own PIN; nobody types a PIN into SiteProve. Simulated in this prototype: no money moves.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="paygo" data-id="${sale.id}" data-mode="${mode}">Send prompt</button></div>`);
  };
  ACT.paygo = el => {
    const sale = STATE.sales.find(x => x.id === el.dataset.id), mode = el.dataset.mode, net = document.getElementById('pm-n').value, ph = (document.getElementById('pm-p').value || '').replace(/\D/g, '');
    if (ph.length < 9) { U.toast('Enter the Mobile Money number (10 digits).'); return; }
    const box = document.querySelector('#overlay .modal') || document.getElementById('overlay');
    const masked = '*'.repeat(Math.max(0, ph.length - 3)) + ph.slice(-3);
    box.innerHTML = `<h3>Prompt sent</h3><p>A ${esc(net)} prompt for <b>${money(saleTotal(sale))}</b> was sent to ${masked}.</p><p class="small muted">Waiting for approval on the phone. In this prototype, choose what happens on the phone:</p>
      <div class="row"><button class="btn primary" data-act="payphone" data-r="ok">Approved on the phone</button><button class="btn" data-act="payphone" data-r="funds">Not enough balance</button><button class="btn" data-act="payphone" data-r="timeout">No answer in 2 minutes</button><button class="btn" data-act="payphone" data-r="cancel">Payer cancelled</button></div>`;
    const fail = (title, line) => {
      audit('Payment for ' + sale.id + ' failed: ' + title + ' (simulated)');
      box.innerHTML = (V.nextBox ? V.nextBox({ tone: 'bad', title, lines: [line, 'Nothing was taken from the account. The invoice stays open and the goods are not released.'], actions: [`<button class="btn sm primary" data-act="pay" data-id="${sale.id}" data-mode="${mode}">Try again</button>`, mode === 'held' ? `<button class="btn sm" data-act="pay" data-id="${sale.id}" data-mode="direct">Pay the vendor directly</button>` : '', `<button class="btn sm quiet" data-act="closemodal">Pay later</button>`] }) : '<p>' + title + '</p>');
    };
    ACT.payphone = b => {
      const r = b.dataset.r;
      if (r === 'funds') return fail('Payment declined: not enough balance', 'Top up the Mobile Money wallet, or pay with another number or a bank card.');
      if (r === 'timeout') return fail('No answer from the phone', 'The prompt expired after 2 minutes. Check the phone has signal and try again.');
      if (r === 'cancel') return fail('The payer cancelled the prompt', 'If this was a mistake, send the prompt again.');
      box.innerHTML = '<h3>Approved</h3><p class="small muted">Confirming with the network…</p>';
      ok();
    };
    const ok = () => setTimeout(() => {
      sale.paid = { mode, method: net, ref: 'MP' + String(Date.now()).slice(-9), date: TODAY, phone: '***' + ph.slice(-3) };
      audit('Payment for ' + sale.id + ': ' + MODES[mode] + ' (' + net + ', simulated)');
      U.closeModal(); window.BC_APP.render(); showReceipt(sale);
      U.toast(mode === 'held' ? 'Paid. SiteProve holds it until you confirm delivery.' : 'Paid to the vendor. Receipt sent by SMS and WhatsApp (simulated).');
    }, 700);
  };
  ACT.payon = el => { const sale = STATE.sales.find(x => x.id === el.dataset.id); sale.payOn = el.dataset.mode; audit(sale.id + ': buyer will pay ' + MODES[sale.payOn].toLowerCase()); U.toast(sale.payOn === 'pickup' ? 'Agreed: you pay at the shop when you collect. The vendor records it and you get the receipt.' : 'Agreed: you pay when the goods arrive. The driver records it and you get the receipt.'); showInvoice(sale, { buyer: true }); window.BC_APP.render(); };
  ACT.payrecord = el => {
    const sale = STATE.sales.find(x => x.id === el.dataset.id);
    U.modal(`<h3>Record payment received</h3><p class="small">${esc(sale.buyer.name)} · <b>${money(saleTotal(sale))}</b> · ${esc(MODES[sale.payOn])}</p><label class="field" for="pr-m">How they paid<select id="pr-m"><option>Cash</option><option>MTN MoMo</option><option>Telecel Cash</option><option>AT Money</option><option>Bank transfer</option></select></label><label class="field" for="pr-r">Reference (for Mobile Money or bank)<input id="pr-r" type="text"></label><div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="payrecordgo" data-id="${sale.id}">Record and send receipt</button></div>`);
  };
  ACT.payrecordgo = el => { const sale = STATE.sales.find(x => x.id === el.dataset.id); sale.paid = { mode: sale.payOn, method: document.getElementById('pr-m').value, ref: document.getElementById('pr-r').value.trim() || 'CASH-' + String(Date.now()).slice(-6), date: TODAY }; audit(sale.id + ': payment recorded (' + sale.paid.method + ', ' + MODES[sale.paid.mode].toLowerCase() + ')'); U.closeModal(); window.BC_APP.render(); showReceipt(sale); };
  ACT.payrelease = el => { const sale = STATE.sales.find(x => x.id === el.dataset.id); sale.paid.released = TODAY; if (!sale.delivered) sale.delivered = TODAY; audit(sale.id + ': buyer confirmed delivery; payment released to ' + sup(sale.sid).name); U.closeModal(); U.toast('Thank you. The payment is released to ' + sup(sale.sid).name + ' and the delivery is on the building record.'); window.BC_APP.render(); };
  function showReceipt(sale) {
    if (V.openDoc) { V.openDoc(sale, 'receipt'); return; }
    const s = sup(sale.sid), p = sale.project ? project(sale.project) : null;
    U.drawer(`<div class="invoice"><div class="inv-head"><div><div class="small muted">Payment receipt</div><h2 class="code">RCT-${esc(sale.id.replace('INV-', ''))}</h2><div class="small">${fmtDate(sale.paid.date)}</div></div><div class="qr" data-qr="${esc(sale.id)}" data-qrurl="https://johnessien.github.io/pitch-room/siteprove/app/#inv-${esc(sale.id)}"></div></div>
      <dl class="small" style="display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0">
        <dt class="muted">Received by</dt><dd style="margin:0"><b>${esc(s.name)}</b></dd>
        <dt class="muted">Paid by</dt><dd style="margin:0">${esc(sale.buyer.name)}, ${esc(sale.buyer.role)}</dd>
        <dt class="muted">Amount</dt><dd style="margin:0"><b>${money(saleTotal(sale))}</b></dd>
        <dt class="muted">How</dt><dd style="margin:0">${sale.paid.mode === 'held' ? 'Through SiteProve, ' + (sale.paid.released ? 'released to the vendor ' + fmtDate(sale.paid.released) : 'held until delivery is confirmed') : esc(MODES[sale.paid.mode] || 'Paid')}</dd>
        <dt class="muted">Method</dt><dd style="margin:0">${esc(sale.paid.method)}${sale.paid.phone ? ', ' + esc(sale.paid.phone) : ''}</dd>
        <dt class="muted">Reference</dt><dd style="margin:0" class="code">${esc(sale.paid.ref)}</dd>
        <dt class="muted">For invoice</dt><dd style="margin:0"><a href="#" data-act="invoice" data-id="${sale.id}">${sale.id}</a></dd>
        <dt class="muted">Building</dt><dd style="margin:0">${p ? esc(p.name) + ', ' + esc(p.area) + ' <span class="code">' + p.id + '</span>' : 'No project code'}</dd></dl>
      <p class="small muted">Simulated payment. In the live version the reference comes from the payment provider.</p></div>`);
    U.renderQRs(document.getElementById('overlay'));
  }
  ACT.receipt = el => showReceipt(STATE.sales.find(x => x.id === el.dataset.id));
  // Messages between buyer and vendor about one invoice or request
  function thread(id) {
    const t = STATE.threads[id] || [], u = STATE.user, sale = STATE.sales.find(x => x.id === id) || STATE.orders.find(x => x.id === id);
    const vendorSide = u && u.role === 'supplier' && sale && u.sid === sale.sid;
    U.drawer(`<div class="small muted">Messages about <span class="code">${esc(id)}</span></div><h2>${vendorSide ? esc(sale.buyer.name) : esc(sup(sale.sid).name)}</h2>
      <div class="chat-log" id="th-log">${t.map(m => `<div class="msg ${(m.side === 'vendor') === !!vendorSide ? 'me' : 'bot'}">${esc(m.t)}</div>`).join('') || '<p class="small muted">No messages yet. Ask about stock, delivery time or price.</p>'}</div>
      <div class="row"><input id="th-q" type="text" placeholder="Write a message" aria-label="Message" style="flex:1"><button class="btn primary" data-act="msgsend" data-id="${esc(id)}" data-side="${vendorSide ? 'vendor' : 'buyer'}">Send</button></div>
      <p class="small muted">Messages stay with the invoice, so both sides have a record. Sending is simulated.</p>`);
  }
  ACT.msg = (el, ev) => { if (ev) ev.preventDefault(); thread(el.dataset.id); };
  ACT.msgsend = el => {
    const q = document.getElementById('th-q').value.trim(); if (!q) return;
    const id = el.dataset.id, side = el.dataset.side, t = STATE.threads[id] = STATE.threads[id] || [];
    t.push({ side, t: q }); thread(id);
    if (side === 'buyer' && !t.some(m => m.side === 'vendor')) setTimeout(() => { t.push({ side: 'vendor', t: 'Thank you. We have it in stock and can deliver within 24 hours. We will call before the truck leaves. (automatic sample reply)' }); if (document.getElementById('th-log')) thread(id); }, 1200);
  };
  function showInvoice(sale, o) { if (V.openDoc) { V.openDoc(sale, 'invoice'); return; } U.drawer(invoiceHtml(sale, o || { buyer: true })); U.renderQRs(document.getElementById('overlay')); }
  const isBuyer = sale => { const u = STATE.user; return !!sale.fresh || (u && sale.buyer.name === u.name); };
  ACT.invoice = (el, ev) => { if (ev) ev.preventDefault(); const sale = STATE.sales.find(x => x.id === el.dataset.id); if (sale) showInvoice(sale, { public: !canSee(sale.sid) && !isBuyer(sale), buyer: isBuyer(sale) }); };

  // Public check page for an invoice number
  V.invoicePage = function (id) {
    const sale = STATE.sales.find(x => x.id === id);
    const html = sale ? `<div class="pagehead"><div><h1>Invoice ${esc(id)}</h1><p>${chip('verified', 'Genuine: issued through SiteProve by a checked seller')}</p></div><a class="btn" href="#materials">Find materials</a></div>
      <section class="panel" style="max-width:860px">${invoiceHtml(sale, { public: !canSee(sale.sid) && !isBuyer(sale), buyer: isBuyer(sale) })}</section>`
      : `<section class="panel stack" style="max-width:640px"><h1>Invoice ${esc(id)}</h1>${chip('failed', 'Not found')}<p>No invoice with this number was issued through SiteProve. It may be typed wrongly, or it may not be genuine. Ask the seller to send it through SiteProve, or report it.</p><div class="row"><a class="btn" href="#materials">Back to materials</a></div></section>`;
    return { title: 'Invoice ' + id, nav: 'materials', html };
  };

  // Building record: everything bought for one project, by anyone, from any seller.
  V.projectPurchases = function (pid) {
    const list = STATE.sales.filter(x => x.project === pid);
    if (!list.length) return '';
    const buyers = new Set(list.map(x => x.buyer.name)).size, sellersN = new Set(list.map(x => x.sid)).size;
    return `<section class="panel"><div class="panel-head"><h2>Bought for this building</h2><span class="small muted">${list.length} invoices from ${sellersN} sellers, bought by ${buyers} different buyers</span></div>
      <div class="tablewrap"><table><thead><tr><th>Date</th><th>Items</th><th>Seller</th><th>Bought by</th><th>Chain</th></tr></thead><tbody>
      ${list.slice().sort((a, b) => a.date.localeCompare(b.date)).map(x => `<tr class="click" data-act="invoice" data-id="${x.id}" tabindex="0"><td>${fmtDate(x.date)}<div class="small muted code">${x.id}</div></td><td>${x.items.map(i => esc(prod(i.pid).name) + ' x ' + i.qty).join('<br>')}</td><td class="small">${esc(sup(x.sid).name)}</td><td class="small">${esc(x.buyer.role)}</td><td>${x.flag ? chip('failed', 'Check') : chip('verified', 'Certified')}</td></tr>`).join('')}
      </tbody></table></div><p class="small muted">Any buyer (contractor, electrician, plumber, owner) who gives the project code adds to this list.</p></section>`;
  };
  // For a delivery on the site record: the chain behind its invoice.
  V.chainForInvoice = function (inv) {
    const sale = STATE.sales.find(x => x.id === inv);
    if (!sale) return '';
    const s = sup(sale.sid), i0 = sale.items[0], lot = i0.lot ? s.lots.find(l => l.id === i0.lot) : null, m = lot ? maker(lot.maker) : SD.MAKERS.find(mk => mk.products.includes(i0.pid));
    return `<h3>Where it came from</h3><ol class="chain">
      <li><b>${esc(m ? m.name : 'Maker not recorded')}</b><span class="small muted">${m ? esc(m.cert.no) + ' · ' + esc(m.cert.standard) : ''}</span></li>
      ${lot ? `<li><b>Batch ${esc(lot.batch)}</b><span class="small muted">Maker's invoice ${esc(lot.makerInv || 'missing')}, received ${fmtDate(lot.received)}</span></li>` : ''}
      <li><b>${esc(s.name)}</b><span class="small muted">Business checked · ${esc(s.area)}</span></li>
      <li><b><a href="#" data-act="invoice" data-id="${sale.id}">Invoice ${esc(sale.id)}</a></b><span class="small muted">${fmtDate(sale.date)} · ${esc(sale.buyer.role)}</span></li>
      <li><b>On site</b><span class="small muted">${sale.delivered ? 'Delivered ' + fmtDate(sale.delivered) : 'Not yet delivered'}</span></li></ol>`;
  };

  // ---------- Private supplier workspace ----------
  function canSee(id) { const u = STATE.user; return !!u && (u.role === 'admin' || u.sid === id); }
  const SUP_TABS = [['overview', 'Overview'], ['business', 'Business and visibility'], ['items', 'Items, stock and prices'], ['stock', 'Certified batches'], ['receive', 'Receive stock'], ['sales', 'Sales and invoices'], ['orders', 'Requests'], ['deliveries', 'Deliveries'], ['staff', 'Staff today'], ['docs', 'Business documents']];
  const CERT_CATS = ['Cement', 'Iron rods', 'Electrical cable', 'Roofing', 'Blocks', 'Stones and chippings', 'Sand', 'Plumbing'];
  const EXTRA_CATS = ['Tools and hardware', 'Paint', 'Doors and windows', 'Timber', 'Other building items'];
  const MK_TABS = [['overview', 'Overview'], ['batches', 'Batches'], ['sellers', 'Where my products go'], ['docs', 'Certificates and documents']];

  V.supply = function (id) {
    const u = STATE.user;
    if (!id) {
      if (!u || u.role !== 'supplier') return { title: 'Sign in', nav: 'signin', html: `<section class="panel stack" style="max-width:600px"><h1>Vendor workspace</h1><p class="muted">For shops, wholesalers, depots and manufacturers. Each business sees only its own workspace.</p><div class="row"><button class="btn primary" data-act="signas" data-acc="sup-kpone">Kpone Building Supplies (demo)</button><button class="btn" data-act="signas" data-acc="sup-elh">East Legon Hardware (demo)</button><button class="btn" data-act="signas" data-acc="sup-volta">Volta Steel, manufacturer (demo)</button></div></section>` };
      id = u.sid;
    }
    if (!canSee(id)) {
      const owner = sup(id) || maker(id);
      return { title: 'Private', nav: 'portal', html: `<section class="panel stack" style="max-width:640px"><span class="lock" aria-hidden="true"></span><h1>This workspace is private</h1><p>${owner ? esc(owner.name) + '\'s stock, staff, customers and invoices' : 'This workspace'} can be seen only by that business's own staff and by SiteProve administration.</p><p class="small muted">Other vendors can never open it. Buyers see only their own invoices. ${u ? 'You are signed in as ' + esc(u.name) + '.' : ''}</p><div class="row"><a class="btn" href="#materials">Public materials map</a>${u && u.role === 'supplier' ? '<a class="btn primary" href="#supply">My own workspace</a>' : ''}</div></section>` };
    }
    return id.startsWith('mk-') ? makerSpace(maker(id)) : supplierSpace(sup(id));
  };
  function head(name, kind, extra, ini) {
    const u = STATE.user, asAdmin = u.role === 'admin';
    return `${asAdmin ? `<div class="adminbar"><b>Administration view.</b> You can see this workspace because you are SiteProve administration. This view is in the audit log. <a href="#admin" data-act="atab" data-k="supply">Back to all vendors</a></div>` : ''}
      <div class="portal-head"><span class="avatar v">${esc(ini)}</span><div><div class="small muted">${esc(kind)}</div><h1>${esc(name)}</h1><p class="small">${extra}</p></div>
      <div class="private" style="margin-left:auto"><span class="lock" aria-hidden="true"></span><div><b>Private workspace</b><div class="small muted">Your staff and SiteProve administration only</div></div></div></div>`;
  }
  function tabsBar(id, tabs, tab, counts) { return `<div class="admin-tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" data-act="suptab" data-id="${id}" data-k="${k}" aria-pressed="${k === tab}">${n}${counts && counts[k] ? '<span class="count">' + counts[k] + '</span>' : ''}</button>`).join('')}</div>`; }
  ACT.suptab = el => { STATE.supTab[el.dataset.id] = el.dataset.k; window.BC_APP.render(); };

  // What kind of business: changes prices shown, and how certificates work
  const BTYPES = { manufacturer: ['Manufacturer', 'You make what you sell. Your factory certificate covers every item you make.'], wholesaler: ['Wholesaler', 'You sell in bulk to shops and builders. You carry the makers\u2019 certificates you are authorised for, and set trade prices.'], retailer: ['Retailer', 'You sell to the public and to builders at shop prices.'] };
  const btypeOf = s => s.btype || (s.id === 's-kpone' ? 'wholesaler' : /mill|plant|factory|quarry|producer/i.test(s.kind) ? 'manufacturer' : /wholesal|depot/i.test(s.kind) ? 'wholesaler' : 'retailer');
  const ownCert = s => btypeOf(s) === 'manufacturer' && s.factoryCert && s.factoryCert.status === 'valid';
  const authFor = (s, makerId) => (s.authorised || []).some(a => a.maker === makerId);
  function businessBody(s) {
    const bt = btypeOf(s), M = SD.MAKERS;
    const pubSees = ['Name, area and map pin', 'Items and shop prices', 'Certificate status of each item', 'Verified badge'];
    const privSees = ['Exact stock levels', 'Trade prices' + (bt === 'retailer' ? ' (not used)' : ''), 'Buyers, invoices and sales', 'Staff and documents'];
    return `<div class="biz">
      <section class="biz-block"><h2>Visibility</h2>
        <div class="seg2" role="radiogroup" aria-label="Visibility">
          <button role="radio" aria-checked="${!s.hidden}" data-act="bizvis" data-id="${s.id}" data-v="public"><b>Public</b><span>On the materials map and in search</span></button>
          <button role="radio" aria-checked="${!!s.hidden}" data-act="bizvis" data-id="${s.id}" data-v="hidden"><b>Hidden</b><span>Only buyers you send a link to</span></button>
        </div>
        <div class="seesplit"><div><h3>Anyone sees</h3><ul>${pubSees.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>Only you${bt === 'retailer' ? '' : ' and trade buyers'}</h3><ul>${privSees.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      </section>
      <section class="biz-block"><h2>What you are</h2>
        <div class="seg3" role="radiogroup" aria-label="Business type">${Object.entries(BTYPES).map(([k, [n, d]]) => `<button role="radio" aria-checked="${bt === k}" data-act="biztype" data-id="${s.id}" data-v="${k}"><b>${n}</b><span>${esc(d)}</span></button>`).join('')}</div>
      </section>
      <section class="biz-block"><h2>${bt === 'manufacturer' ? 'Factory certificate' : 'Makers you are authorised to sell for'}</h2>
        ${bt === 'manufacturer' ? (ownCert(s)
          ? `<div class="certline good"><b>${esc(s.factoryCert.body)}</b><span class="code">${esc(s.factoryCert.no)}</span><span>Valid to ${fmtDate(s.factoryCert.to)}</span></div><p class="small">Every item you make is certified automatically. Items you buy in from other makers still need their maker\u2019s certificate.</p>`
          : `<p class="small muted">Add your product certificate once. Every item you make is then certified automatically.</p><button class="btn primary" data-act="bizfactory" data-id="${s.id}">Add factory certificate</button>`)
        : `<ul class="certlist">${(s.authorised || []).map(a => { const m = M.find(x => x.id === a.maker) || {}; return `<li><b>${esc(m.name || a.maker)}</b><span class="code">${esc(a.ref)}</span><span>${chip('verified', 'Authorised to ' + fmtDate(a.to))}</span></li>`; }).join('') || '<li class="muted">None yet.</li>'}</ul>
           <p class="small muted">Add the dealer letter or distribution certificate from each maker. Items from those makers then show as authorised stock.</p>
           <button class="btn" data-act="bizauth" data-id="${s.id}">Add a maker\u2019s certificate</button>`}
      </section>
    </div>`;
  }
  ACT.bizvis = el => { const s = sup(el.dataset.id); s.hidden = el.dataset.v === 'hidden'; audit((s.hidden ? 'Hid ' : 'Showed ') + s.name + ' on the public map'); U.toast(s.hidden ? 'Hidden. You no longer show on the public map or in search.' : 'Public. You show on the materials map and in search.'); window.BC_APP.render(); };
  ACT.biztype = el => { const s = sup(el.dataset.id); s.btype = el.dataset.v; audit(s.name + ' set as ' + BTYPES[s.btype][0]); window.BC_APP.render(); };
  ACT.bizfactory = el => {
    U.modal(`<h3>Factory certificate</h3><div class="form-grid"><label class="field" for="bf-b">Issued by<input id="bf-b" type="text" value="Ghana Standards Authority (sample)"></label><label class="field" for="bf-n">Certificate number<input id="bf-n" type="text" placeholder="GSA-PC-0000"></label><label class="field" for="bf-t">Valid to<input id="bf-t" type="date" value="2027-12-31"></label></div>
      ${U.uploader({ id: 'bf-f', label: 'Certificate (PDF or photo)', kind: 'any', multiple: false })}<p class="small muted">SiteProve checks the number with the issuing body before it counts <span class="sim">simulated</span>.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="bizfactorygo" data-id="${el.dataset.id}">Save</button></div>`);
  };
  ACT.bizfactorygo = el => { const s = sup(el.dataset.id), no = document.getElementById('bf-n').value.trim(); if (!no) { U.toast('Enter the certificate number.'); return; } s.factoryCert = { body: document.getElementById('bf-b').value.trim(), no, to: document.getElementById('bf-t').value, status: 'valid' }; U.clearPicked('bf-f'); audit('Factory certificate added: ' + no); U.closeModal(); U.toast('Saved. Every item you make is now certified.'); window.BC_APP.render(); };
  ACT.bizauth = el => {
    U.modal(`<h3>Add a maker\u2019s certificate</h3><div class="form-grid"><label class="field" for="ba-m">Maker<select id="ba-m">${SD.MAKERS.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></label><label class="field" for="ba-r">Letter or certificate number<input id="ba-r" type="text" placeholder="DL-2026-000"></label><label class="field" for="ba-t">Valid to<input id="ba-t" type="date" value="2027-06-30"></label></div>
      ${U.uploader({ id: 'ba-f', label: 'Dealer letter or certificate', kind: 'any', multiple: false })}
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="bizauthgo" data-id="${el.dataset.id}">Save</button></div>`);
  };
  ACT.bizauthgo = el => { const s = sup(el.dataset.id), ref = document.getElementById('ba-r').value.trim(); if (!ref) { U.toast('Enter the letter or certificate number.'); return; } (s.authorised = s.authorised || []).push({ maker: document.getElementById('ba-m').value, ref, to: document.getElementById('ba-t').value }); U.clearPicked('ba-f'); audit('Maker certificate added: ' + ref); U.closeModal(); U.toast('Saved. Items from this maker now show as authorised stock.'); window.BC_APP.render(); };

  function supplierSpace(s) {
    const tab = STATE.supTab[s.id] || 'overview';
    const sales = STATE.sales.filter(x => x.sid === s.id);
    const orders = STATE.orders.filter(x => x.sid === s.id);
    const bad = s.lots.filter(l => lotStatus(l).k !== 'ok' && l.left > 0);
    const newOrders = orders.filter(o => /^(New|Quote requested)$/.test(o.status)).length;
    const here = s.staff.filter(x => x.here).length, certified = s.staff.filter(x => x.cert).length;
    const value = s.lots.reduce((a, l) => a + l.left * (s.prices[l.product] || prod(l.product).base), 0);
    const month = sales.filter(x => x.date >= '2026-11-01').reduce((a, x) => a + saleTotal(x), 0);
    const projs = new Set(sales.filter(x => x.project).map(x => x.project));
    let body = '';
    if (tab === 'overview') {
      const byStatus = {}; s.lots.filter(l => l.left > 0).forEach(l => { const k = lotStatus(l).k === 'ok' ? 'ok' : 'check'; byStatus[k] = (byStatus[k] || 0) + l.left * (s.prices[l.product] || prod(l.product).base); });
      const byProj = {}; sales.forEach(x => { const k = x.project || (/resale/i.test(x.buyer.role) ? 'Resale to other vendors' : 'No project code'); byProj[k] = (byProj[k] || 0) + saleTotal(x); });
      const alerts = [
        ...bad.map(l => ({ sev: 'bad', text: prod(l.product).name + ', batch ' + l.batch + ': ' + lotStatus(l).text, act: `data-act="lotdetail" data-sid="${s.id}" data-id="${l.id}"` })),
        ...orders.filter(o => /^(New|Quote requested)$/.test(o.status)).map(o => ({ sev: 'warn', text: 'New request ' + o.id + ' from ' + o.buyer.name + (o.project ? ' for ' + o.project : ''), act: `data-act="suptab" data-id="${s.id}" data-k="orders"` })),
        ...sales.filter(x => x.flag).map(x => ({ sev: 'warn', text: x.id + ': ' + x.flag, act: `data-act="invoice" data-id="${x.id}"` })),
        ...s.docs.filter(d => /Expires/.test(d[1])).map(d => ({ sev: 'warn', text: d[0] + ': ' + d[1].toLowerCase(), act: '' }))];
      body = `<div class="kpis">
          <div class="kpi"><b>${money(Math.round(value))}</b><span>Stock value at your prices</span></div>
          <div class="kpi"><b style="color:${chainPct(s) === 100 ? 'var(--good)' : 'var(--reflect-deep)'}">${chainPct(s)}%</b><span>Stock with a full certificate chain</span></div>
          <div class="kpi"><b>${money(Math.round(month))}</b><span>Sales in November</span></div>
          <div class="kpi"><b>${projs.size}</b><span>Building projects supplied</span></div>
          <div class="kpi"><b>${here} of ${s.staff.length}</b><span>Staff here today</span></div>
          <div class="kpi"><b>${certified} of ${s.staff.length}</b><span>Staff with a certificate</span></div></div>
        ${V.walletVendor ? V.walletVendor(s.id) : ''}
        <div class="grid g2">
          <section class="panel"><h3>Needs your attention</h3><ul class="findings">${alerts.map(a => `<li class="${a.sev}" ${a.act} ${a.act ? 'tabindex="0" style="cursor:pointer"' : ''}><i></i><span>${esc(a.text)}</span></li>`).join('') || '<li class="good"><i></i><span>Nothing waiting.</span></li>'}</ul></section>
          <section class="panel"><h3>Stock by certificate status</h3><div class="row" style="align-items:center;gap:20px"><div class="chart" style="width:170px">${C().donut ? C().donut([{ label: 'Full chain', value: Math.round(byStatus.ok || 0), color: '#2c7a4b' }, { label: 'Needs checking', value: Math.round(byStatus.check || 0), color: '#d99a06' }], { size: 170, thick: 20, center: [chainPct(s) + '%', 'checked'], label: 'Stock by certificate status' }) : ''}</div>
            <div class="small stack" style="gap:6px"><span><i class="dot" style="background:#2c7a4b"></i> Full chain: ${money(Math.round(byStatus.ok || 0))}</span><span><i class="dot" style="background:#d99a06"></i> Needs checking: ${money(Math.round(byStatus.check || 0))}</span><span class="muted">Stock that needs checking cannot be sold through SiteProve until it is fixed.</span></div></div></section>
        </div>
        <div class="grid g2">
          <section class="panel"><h3>Sales by building project</h3><div class="chart">${bars(Object.entries(byProj).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: !k.startsWith('SP-') ? k : k + ' ' + ((project(k) || {}).name || ''), value: Math.round(v), color: k === 'No project code' ? '#d99a06' : k === 'Resale to other vendors' ? '#7b8794' : '#2a78d6' })), v => money(v))}</div></section>
          <section class="panel stack"><h3>Who can see this workspace</h3>
            <ul class="items"><li><span><b>Your staff</b><div class="small muted">By role: manager sees all; storekeeper stock; sales staff invoices</div></span>${chip('verified', 'Yes')}</li>
              <li><span><b>SiteProve administration</b><div class="small muted">Every view is logged</div></span>${chip('verified', 'Yes')}</li>
              <li><span><b>Buyers</b><div class="small muted">Only their own invoices</div></span>${chip('upcoming', 'Own invoices')}</li>
              <li><span><b>Other vendors</b></span>${chip('failed', 'Never')}</li>
              <li><span><b>The public and government</b><div class="small muted">Your public price list and certificate status; area price totals without names</div></span>${chip('upcoming', 'Totals only')}</li></ul></section>
        </div>`;
    } else if (tab === 'stock') {
      body = `<div class="panel-head"><h2>Stock and warehouse</h2><button class="btn sm primary" data-act="suptab" data-id="${s.id}" data-k="receive">Receive new stock</button></div>
        <div class="tablewrap"><table><thead><tr><th>Item</th><th>Maker and batch</th><th>Received</th><th class="n">In</th><th class="n">Left</th><th>Maker's invoice</th><th>Certificate chain</th></tr></thead><tbody>
        ${s.lots.map(l => { const st = lotStatus(l), m = maker(l.maker); return `<tr class="click" data-act="lotdetail" data-sid="${s.id}" data-id="${l.id}" tabindex="0"><td><b>${esc(prod(l.product).name)}</b><div class="small muted code">${l.id}</div></td><td class="small">${esc(m ? m.name : 'Unknown')}<div class="code">${esc(l.batch)}</div></td><td>${fmtDate(l.received)}<div class="small muted">${l.photos} photo${l.photos === 1 ? '' : 's'} · ${esc(l.by)}</div></td><td class="n num">${l.qtyIn.toLocaleString('en-GB')}</td><td class="n num"><b>${l.left.toLocaleString('en-GB')}</b></td><td class="small code">${esc(l.makerInv || 'Missing')}</td><td>${chip(st.st, st.text)}</td></tr>`; }).join('') || '<tr><td colspan="7" class="muted">No stock recorded yet.</td></tr>'}
        </tbody></table></div><p class="small muted" style="margin-top:8px">Select a row to see its full chain, from the maker's certificate to the buildings it went to.</p>`;
    } else if (tab === 'receive') {
      const pid = STATE.rcvProduct || 'rod-y12';
      const makers = SD.MAKERS.filter(m => m.products.includes(pid));
      body = `<h2>Receive new stock</h2><p class="small muted">Record every delivery into your warehouse. The checks run as you save: is the maker certified, is the batch theirs, do the photos look live and taken here.</p>
        <div class="form-grid">
          <label class="field" for="rc-p">Item<select id="rc-p" data-change="rcvprod">${SD.PRODUCTS.map(p => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
          <label class="field" for="rc-m">Maker<select id="rc-m">${makers.map(m => `<option value="${m.id}">${esc(m.name)}${m.cert.status !== 'valid' ? ' (certificate expired)' : ''}</option>`).join('')}<option value="other">Other maker, not on SiteProve</option></select></label>
          <label class="field" for="rc-b">Batch or heat number (on the tag or bag)<input id="rc-b" type="text" placeholder="e.g. VS-H2611-04"></label>
          <label class="field" for="rc-q">Quantity received (${esc(prod(pid).unit)})<input id="rc-q" type="number" min="1" value="100"></label>
          <label class="field" for="rc-i">Maker's or importer's invoice number<input id="rc-i" type="text" placeholder="E-VAT invoice number"></label>
          <label class="field" for="rc-w">Received by<select id="rc-w">${s.staff.map(x => `<option>${esc(x.name)}</option>`).join('')}</select></label>
        </div>
        <div class="grid g3">
          ${U.uploader({ id: 'rc-ph', label: 'Photos of the stock and its tags', hint: 'Show the batch number and the standards mark', kind: 'image' })}
          ${U.uploader({ id: 'rc-inv', label: 'Maker\'s invoice or delivery note', kind: 'image', accept: 'image/*,.pdf', multiple: false })}
          ${U.uploader({ id: 'rc-cert', label: 'Mill test or batch certificate', hint: 'If the maker gave one', kind: 'image', accept: 'image/*,.pdf', multiple: false })}
        </div>
        <div class="row spread"><span class="small muted">Photos are checked in your browser against the warehouse location (${esc(s.area)}).</span><button class="btn primary" data-act="rcvgo" data-id="${s.id}">Save and check</button></div>
        <div id="rc-out"></div>`;
    } else if (tab === 'sales') {
      body = `<div class="panel-head"><h2>Sales and invoices</h2><button class="btn sm primary" data-act="newsale" data-id="${s.id}">New sale</button></div>
        <p class="small muted">Every invoice names the maker, batch and certificate of each item. Give the project code from the site board, so the goods count on that building's record.</p>
        <div class="tablewrap"><table><thead><tr><th>Invoice</th><th>Buyer</th><th>Project</th><th>Items</th><th class="n">Total</th><th></th></tr></thead><tbody>
        ${sales.map(x => `<tr class="click" data-act="invoice" data-id="${x.id}" tabindex="0"><td><b class="code">${x.id}</b>${x.fresh ? ' <span class="chip plain">New</span>' : ''}<div class="small muted">${fmtDate(x.date)}</div></td><td>${esc(x.buyer.name)}<div class="small muted">${esc(x.buyer.role)}</div></td><td>${x.project ? `<span class="code">${x.project}</span><div class="small muted">${esc(project(x.project).name)}</div>` : '<span class="small" style="color:var(--bad)">No project code</span>'}</td><td class="small">${x.items.map(i => esc(prod(i.pid).name) + ' x ' + i.qty.toLocaleString('en-GB')).join('<br>')}</td><td class="n num"><b>${money(saleTotal(x))}</b></td><td>${x.flag ? chip('pending', 'Check') : ''} ${x.paid ? chip('verified', 'Paid') : chip('upcoming', 'Not paid')}</td></tr>`).join('')}
        </tbody></table></div>`;
    } else if (tab === 'orders' && V.vendorRequests) {
      body = V.vendorRequests(s);
    } else if (tab === 'orders') {
      body = `<h2>Requests from buyers</h2><p class="small muted">Requests come from the public Materials map and from professionals' portals. Accepting makes the invoice and books the delivery.</p>
        <ul class="items">${orders.map(o => `<li><span><b>${o.id}</b> · ${esc(o.buyer.name)}, ${esc(o.buyer.role)}<div class="small muted">${o.items.map(i => esc(iname(i)) + ' x ' + i.qty).join(', ')} · ${o.project ? 'for ' + o.project : 'no project code'} · ${esc(o.how)} · ${fmtDate(o.date)}</div></span>
          <span class="row">${/^(New|Quote requested)$/.test(o.status) ? `<button class="btn sm good" data-act="ordok" data-id="${o.id}">Accept and invoice</button><button class="btn sm" data-act="ordno" data-id="${o.id}">Decline</button>` : o.invoice ? `<a href="#" data-act="invoice" data-id="${o.invoice}">${chip('verified', 'Invoiced: ' + o.invoice)}</a> ${(STATE.sales.find(x => x.id === o.invoice) || {}).paid ? chip('verified', 'Paid') : chip('pending', 'Not paid yet')}` : chip('upcoming', o.status)}<button class="btn sm" data-act="msg" data-id="${o.invoice || o.id}">Messages${(STATE.threads[o.invoice || o.id] || []).length ? ' (' + STATE.threads[o.invoice || o.id].length + ')' : ''}</button></span></li>`).join('') || '<li class="muted">No requests yet.</li>'}</ul>`;
    } else if (tab === 'deliveries' && V.vendorDeliveries) {
      body = V.vendorDeliveries(s);
    } else if (tab === 'deliveries') {
      body = `<h2>Deliveries</h2><p class="small muted">The driver takes a photo when the load is down on site. Its GPS is checked against the project's location, and the delivery is added to the building's record.</p>
        <ul class="items">${s.fleet.map((f, i) => `<li><span><b>${esc(f.load)}</b><div class="small muted">To ${f.to.startsWith('SP-') ? `<span class="code">${f.to}</span> ${esc(project(f.to).name)}, ${esc(project(f.to).area)}` : esc(f.to)} · ${esc(f.truck)} · ${esc(f.driver)}${f.left ? ' · left ' + f.left : ''}</div>${f.check ? `<div class="small">${chip(f.check === 'pass' ? 'verified' : f.check === 'review' ? 'pending' : 'failed', f.check === 'pass' ? 'Photo checks passed' : f.check === 'review' ? 'Photo needs review' : 'Photo failed checks')}</div>` : ''}</span>
          <span>${f.status === 'Delivered' ? chip('verified', 'Delivered') : `${chip('pending', f.status)} <button class="btn sm primary" data-act="delivered" data-sid="${s.id}" data-i="${i}">Mark delivered</button>`}</span></li>`).join('') || '<li class="muted">No deliveries booked. This seller offers pick up only.</li>'}</ul>`;
    } else if (tab === 'staff') {
      body = `<div class="panel-head"><h2>Staff today</h2><span class="small muted">${here} of ${s.staff.length} here · ${certified} with a certificate</span></div>
        <div class="bar" style="max-width:360px;margin-bottom:12px"><i class="g" style="width:${100 * here / s.staff.length}%"></i></div>
        <div class="tablewrap"><table><thead><tr><th>Name</th><th>Role</th><th>Certificate</th><th>Here today</th></tr></thead><tbody>
        ${s.staff.map((x, i) => `<tr><td><b>${esc(x.name)}</b>${x.lead ? ' <span class="chip plain">Leader</span>' : ''}</td><td>${esc(x.role)}</td><td class="small">${x.cert ? esc(x.cert) : '<span class="muted">Works under the manager</span>'}</td><td><label class="row small" for="here${i}"><input id="here${i}" type="checkbox" data-change="staffhere" data-sid="${s.id}" data-i="${i}" ${x.here ? 'checked' : ''}> ${x.here ? 'Here' : 'Away'}</label></td></tr>`).join('')}
        </tbody></table></div>
        <div style="margin-top:14px">${U.uploader({ id: 'st-photo', label: 'Morning check-in photo of the team', hint: 'Checked for a live picture taken at the warehouse', kind: 'image', change: 'staffphoto', multiple: false })}</div><div id="st-out"></div>`;
    } else if (tab === 'business') {
      body = businessBody(s);
    } else if (tab === 'items') {
      s.reorder = s.reorder || {};
      const rows = Object.keys(s.prices).map(pid => ({ pid, p: prod(pid), q: stockOf(s, pid), lvl: s.reorder[pid] != null ? s.reorder[pid] : (prod(pid).bulk ? 40 : pid.startsWith('blk') ? 1000 : 50) }));
      const low = rows.filter(r => r.q <= r.lvl).length;
      body = `<div class="panel-head"><h2>Items, stock and prices</h2><div class="row"><button class="btn sm" data-act="itemadd" data-id="${s.id}">Add an item</button><button class="btn sm primary" data-act="savepr" data-id="${s.id}">Save prices and levels</button></div></div>
        <p class="small muted">Everything you sell, including your own items. Prices show on the public materials map. Items that need a certificate (cement, rods, cables, roofing, blocks, stones, sand, pipes) can only be invoiced when the stock is traced to a certified maker. ${low ? '<b style="color:var(--bad)">' + low + ' item' + (low === 1 ? '' : 's') + ' at or below the reorder level.</b>' : ''}</p>
        <div class="tablewrap"><table><thead><tr><th>Item</th><th class="n">${btypeOf(s) === 'retailer' ? 'Price (GH¢)' : 'Shop price'}</th>${btypeOf(s) === 'retailer' ? '' : '<th class="n">Trade price</th>'}<th class="n">In stock</th><th class="n">Reorder at</th><th>Certificate</th><th></th></tr></thead><tbody>
        ${rows.map(({ pid, p: pr, q, lvl }) => { const needs = CERT_CATS.includes(pr.cat), lotsFor = s.lots.filter(l => l.product === pid); const certTxt = !needs ? chip('upcoming', 'Not needed') : lotsFor.length ? (lotsFor.every(l => lotStatus(l).k === 'ok' || !l.left) ? chip('verified', 'Traced') : chip('pending', 'Some batches need checking')) : pr.custom && (pr.maker === 'own' || (!pr.maker && btypeOf(s) === 'manufacturer')) ? (ownCert(s) ? chip('verified', 'Own factory certificate') : chip('missing', 'Add your factory certificate')) : pr.custom && !pr.maker ? chip('missing', 'Add the maker') : chip('verified', authFor(s, pr.maker) ? 'Authorised dealer' : 'Maker certified'); return `<tr><td><b>${esc(pr.name)}</b>${pr.custom ? ' <span class="chip plain">Own item</span>' : ''}<div class="small muted">${esc(pr.cat)} · per ${esc(pr.unit)}</div></td>
          <td class="n"><input type="number" step="0.1" min="0" value="${s.prices[pid]}" data-price="${pid}" aria-label="Price for ${esc(pr.name)}" style="width:100px;text-align:right"></td>${btypeOf(s) === 'retailer' ? '' : `<td class="n"><input type="number" step="0.1" min="0" value="${(s.wprices || {})[pid] || Math.round(s.prices[pid] * 0.92 * 10) / 10}" data-wprice="${pid}" aria-label="Trade price for ${esc(pr.name)}" style="width:100px;text-align:right"></td>`}
          <td class="n num"><b style="color:${q <= lvl ? 'var(--bad)' : 'inherit'}">${q.toLocaleString('en-GB')}</b>${q <= lvl ? '<div class="small" style="color:var(--bad)">Low</div>' : ''}</td>
          <td class="n"><input type="number" min="0" value="${lvl}" data-reorder="${pid}" aria-label="Reorder level for ${esc(pr.name)}" style="width:80px;text-align:right"></td>
          <td>${certTxt}</td>
          <td><div class="row"><button class="btn sm" data-act="stockadj" data-id="${s.id}" data-p="${pid}">Adjust stock</button><button class="btn sm danger" data-act="itemdel" data-id="${s.id}" data-p="${pid}" aria-label="Stop selling ${esc(pr.name)}">Remove</button></div></td></tr>`; }).join('')}
        </tbody></table></div>
        <h3 style="margin-top:16px">Usual price check</h3>
        <ul class="findings">${rows.filter(r => !r.p.custom).map(({ pid, p: pr }) => { const m = districtMedian(pid), d = (s.prices[pid] - m) / m; return `<li class="${d > 0.15 ? 'bad' : d < -0.12 ? 'warn' : 'good'}"><i></i><span>${esc(pr.name)}: yours ${money(s.prices[pid])}, usual ${money(m)}${d > 0.15 ? ', ' + Math.round(d * 100) + '% above: buyers see a warning' : d < -0.12 ? ', ' + Math.round(-d * 100) + '% below: buyers may ask why' : ''}</span></li>`; }).join('')}</ul>
        <h3 style="margin-top:16px">Stock movements</h3>
        <ul class="items">${(s.moves || []).slice(0, 12).map(m => `<li><span>${esc(prod(m.pid).name)}: <b>${m.change > 0 ? '+' : ''}${m.change.toLocaleString('en-GB')}</b> · ${esc(m.reason)}${m.note ? ' · ' + esc(m.note) : ''}<div class="small muted">${esc(m.by)} · ${esc(m.t)}</div></span></li>`).join('') || '<li class="muted small">No movements recorded yet. Sales, deliveries in and adjustments appear here.</li>'}</ul>`;
    } else {
      body = `<div class="panel-head"><h2>Business documents</h2><button class="btn sm" data-act="supdoc" data-id="${s.id}">Add a document</button></div>
        <ul class="items">${s.docs.map(d => `<li><span>${esc(d[0])}</span>${chip(/Verified|Connected/.test(d[1]) ? 'verified' : /Expires|Uploaded/.test(d[1]) ? 'pending' : 'upcoming', d[1])}</li>`).join('')}</ul>
        <p class="small muted">Business registration is checked with the Office of the Registrar of Companies, tax and VAT with the Ghana Revenue Authority (simulated here).</p>`;
    }
    const html = head(s.name, 'Vendor workspace · ' + s.kind + ' · ' + s.size, `${esc(s.area)} · on SiteProve since ${s.since} ${chip(s.status === 'Verified' ? 'verified' : 'pending', s.status)}`, s.name.split(' ').slice(0, 2).map(w => w[0]).join(''))
      + tabsBar(s.id, SUP_TABS, tab, { orders: newOrders, stock: bad.length })
      + `<section class="panel">${body}</section>`;
    return { title: s.name, nav: 'portal', html };
  }

  // Lot drawer: the full chain for one delivery into the warehouse
  ACT.lotdetail = (el, ev) => {
    if (ev) ev.preventDefault();
    const s = sup(el.dataset.sid), l = s.lots.find(x => x.id === el.dataset.id), m = maker(l.maker), st = lotStatus(l), b = SD.BATCHES.find(x => x.id === l.batch);
    const out = STATE.sales.filter(x => x.items.some(i => i.lot === l.id));
    U.drawer(`<div class="small muted">Stock lot <span class="code">${l.id}</span></div><h2>${esc(prod(l.product).name)}</h2>${chip(st.st, st.text)}
      <ol class="chain">
        <li class="${m && m.cert.status === 'valid' ? 'ok' : 'bad'}"><b>${esc(m ? m.name : 'Maker unknown')}</b><span class="small muted">${m ? esc(m.cert.no) + ' · ' + esc(m.cert.standard) + ' · ' + (m.cert.status === 'valid' ? 'valid to ' + fmtDate(m.cert.expires) : 'expired ' + fmtDate(m.cert.expires)) : ''}</span></li>
        <li class="${b ? 'ok' : 'warn'}"><b>Batch ${esc(l.batch)}</b><span class="small muted">${b ? esc(b.test) + ', made ' + fmtDate(b.made) : 'Not in the maker\'s batch records on SiteProve'}</span></li>
        <li class="${l.makerInv ? 'ok' : 'bad'}"><b>${l.via ? 'Bought from ' + esc(sup(l.via).name) : 'Maker\'s invoice'}</b><span class="small muted code">${esc(l.makerInv || 'Missing')}</span></li>
        <li class="ok"><b>Received at ${esc(s.area)}</b><span class="small muted">${fmtDate(l.received)} by ${esc(l.by)} · ${l.photos} photos · ${l.qtyIn.toLocaleString('en-GB')} in, ${l.left.toLocaleString('en-GB')} left</span></li>
        <li class="${out.length ? 'ok' : ''}"><b>Sold to</b><span class="small muted">${out.map(x => `<a href="#" data-act="invoice" data-id="${x.id}">${x.id}</a> ${x.project ? x.project : 'no project'} (${x.items.filter(i => i.lot === l.id).reduce((a, i) => a + i.qty, 0)})`).join(', ') || 'Nothing yet'}</span></li></ol>
      ${st.k === 'noinv' ? `${U.uploader({ id: 'lot-inv', label: 'Upload the maker\'s invoice', kind: 'image', accept: 'image/*,.pdf', multiple: false })}<button class="btn primary" data-act="lotinv" data-sid="${s.id}" data-id="${l.id}">Send for checking</button>` : ''}
      ${st.k !== 'ok' && st.k !== 'quarantine' && l.left ? `<button class="btn danger" data-act="lotq" data-sid="${s.id}" data-id="${l.id}">Hold back from sale</button>` : ''}
      ${st.k === 'expired' ? '<p class="small muted">The maker\'s certificate has expired. SiteProve blocks this stock from invoices until the maker renews, and the Ghana Standards Authority is told (simulated).</p>' : ''}`);
  };
  ACT.lotinv = el => { const l = sup(el.dataset.sid).lots.find(x => x.id === el.dataset.id); if (!U.picked('lot-inv').length) { U.toast('Photograph or choose the invoice first.'); return; } l.makerInv = 'Uploaded, waiting for checking'; U.clearPicked('lot-inv'); audit('Maker invoice uploaded for lot ' + l.id); U.closeModal(); U.toast('Invoice sent. SiteProve checks it against the maker\'s records.'); window.BC_APP.render(); };
  ACT.lotq = el => { const l = sup(el.dataset.sid).lots.find(x => x.id === el.dataset.id); l.quarantine = true; audit('Lot ' + l.id + ' held back from sale'); U.closeModal(); U.toast('Held back. It will not appear on invoices.'); window.BC_APP.render(); };

  CH.rcvprod = el => { STATE.rcvProduct = el.value; window.BC_APP.render(); };
  ACT.rcvgo = async el => {
    const s = sup(el.dataset.id), pid = document.getElementById('rc-p').value, mid = document.getElementById('rc-m').value;
    const batch = document.getElementById('rc-b').value.trim().toUpperCase(), qty = +document.getElementById('rc-q').value || 0, inv = document.getElementById('rc-i').value.trim();
    if (!batch || !qty) { U.toast('Enter the batch number and the quantity.'); return; }
    const out = document.getElementById('rc-out'); out.innerHTML = '<p class="small muted">Checking…</p>';
    const f = [];
    const m = maker(mid);
    if (!m) f.push(['bad', 'The maker is not on SiteProve. Upload their product certificate; the stock is held until it is checked.']);
    else if (m.cert.status !== 'valid') f.push(['bad', m.name + '\'s certificate (' + m.cert.no + ') expired on ' + fmtDate(m.cert.expires) + '. This stock cannot be sold through SiteProve.']);
    else f.push(['good', m.name + ' holds a valid certificate: ' + m.cert.no + ', ' + m.cert.standard + '.']);
    const b = SD.BATCHES.find(x => x.id === batch);
    if (m && SD.BATCHES.some(x => x.maker === m.id)) {
      if (!b) f.push(['warn', 'Batch ' + batch + ' is not in ' + m.name + '\'s records. The maker is asked to confirm.']);
      else if (b.maker !== m.id) f.push(['bad', 'Batch ' + batch + ' belongs to another maker.']);
      else { const out2 = b.sold.reduce((a, x) => a + x[1], 0); f.push(['good', 'Batch found: made ' + fmtDate(b.made) + ', ' + b.qty.toLocaleString('en-GB') + ' made, ' + out2.toLocaleString('en-GB') + ' already sold to registered sellers.']); if (out2 + qty > b.qty) { f.push(['bad', 'More of this batch is now recorded than the maker made. Possible fake tags: the stock is held and the maker is asked to confirm.']); STATE.rcvSuspect = true; } }
    }
    f.push(inv ? ['good', 'Maker\'s invoice ' + inv + ' recorded. In the live version its E-VAT code is checked with GRA.'] : ['bad', 'No maker\'s invoice number. The stock is saved but held until the invoice is uploaded.']);
    const photos = U.picked('rc-ph');
    let ph = 0;
    for (const file of photos.slice(0, 3)) {
      try { const r = await E.analyse(file, { lat: s.lat, lng: s.lng }, STATE.known || []); ph++; f.push([r.verdict === 'pass' ? 'good' : r.verdict === 'review' ? 'warn' : 'bad', file.name + ': ' + r.findings.filter(x => x.sev !== 'good').map(x => x.text).concat(r.verdict === 'pass' ? ['live photo checks passed'] : []).join(' ')]); (STATE.known = STATE.known || []).push({ fp: r.fp, where: 'stock at ' + s.name }); } catch (e) { f.push(['warn', file.name + ': could not be read as a photo.']); }
    }
    if (!photos.length) f.push(['bad', 'No photos. Add at least one photo showing the tags or bag print.']);
    const suspect = !!STATE.rcvSuspect; STATE.rcvSuspect = false;
    const lot = { suspect, id: 'L-2611-' + String(30 + s.lots.length), product: pid, maker: m ? m.id : 'other', batch, qtyIn: qty, left: qty, makerInv: inv, received: TODAY, photos: photos.length, by: document.getElementById('rc-w').value, owner: s.id };
    s.lots.unshift(lot);
    ['rc-ph', 'rc-inv', 'rc-cert'].forEach(U.clearPicked);
    audit('Stock received: ' + prod(pid).name + ' x ' + qty + ', batch ' + batch);
    const st = lotStatus(lot);
    out.innerHTML = `<h3>Saved as lot ${lot.id}</h3>${chip(st.st, st.text)}<ul class="findings">${f.map(([sev, t]) => `<li class="${sev}"><i></i><span>${esc(t)}</span></li>`).join('')}</ul><button class="btn" data-act="suptab" data-id="${s.id}" data-k="stock">See it in stock</button>`;
  };

  ACT.newsale = el => {
    const s = sup(el.dataset.id);
    const sellable = Object.keys(s.prices).filter(pid => stockOf(s, pid) > 0);
    U.modal(`<h3>New sale</h3><div class="form-grid">
      <label class="field" for="ns-n">Buyer<input id="ns-n" type="text" placeholder="Name or company"></label>
      <label class="field" for="ns-r">Buying as<select id="ns-r"><option>Main contractor</option><option>Electrician</option><option>Plumber</option><option>Owner</option><option>Shop (resale)</option><option>Other</option></select></label>
      <label class="field" for="ns-c">Project code from the site board<input id="ns-c" type="text" placeholder="e.g. SP-ACC-0151"></label>
      <label class="field" for="ns-p">Item (certified stock only)<select id="ns-p">${sellable.map(pid => `<option value="${pid}">${esc(prod(pid).name)} · ${stockOf(s, pid).toLocaleString('en-GB')} in stock · ${money(s.prices[pid])}</option>`).join('')}</select></label>
      <label class="field" for="ns-q">Quantity<input id="ns-q" type="number" min="1" value="20"></label></div>
      <p class="small muted">Stock without a full certificate chain is not listed. Without a project code the sale is recorded but does not count on any building.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="newsalego" data-id="${s.id}">Make invoice</button></div>`);
  };
  ACT.newsalego = el => {
    const s = sup(el.dataset.id), code = (document.getElementById('ns-c').value || '').trim().toUpperCase();
    if (code && !project(code)) { U.toast('No project with code ' + code + '.'); return; }
    const qty = +document.getElementById('ns-q').value || 0, pid = document.getElementById('ns-p').value;
    if (!qty || !pid) { U.toast('Choose an item and a quantity.'); return; }
    const o = { id: 'COUNTER-' + Date.now(), sid: s.id, date: TODAY, buyer: { name: document.getElementById('ns-n').value.trim() || 'Walk-in customer', role: document.getElementById('ns-r').value }, project: code, items: [{ pid, qty }], how: 'I will pick up', status: 'New' };
    const sale = acceptOrder(o);
    if (!code && qty * s.prices[pid] > 20000) sale.flag = 'Large sale with no project code';
    U.closeModal(); showInvoice(sale); window.BC_APP.render();
  };
  ACT.ordok = el => { const o = STATE.orders.find(x => x.id === el.dataset.id); const sale = acceptOrder(o); window.BC_APP.render(); showInvoice(sale); U.toast('Accepted. Invoice ' + sale.id + ' made' + (o.project ? ' and added to ' + o.project : '') + '.'); };
  ACT.ordno = el => { const o = STATE.orders.find(x => x.id === el.dataset.id); o.status = 'Declined'; audit('Request ' + o.id + ' declined'); window.BC_APP.render(); };
  ACT.delivered = el => {
    const s = sup(el.dataset.sid), f = s.fleet[+el.dataset.i];
    U.modal(`<h3>Load is down on site</h3><p class="small">${esc(f.load)} to ${esc(f.to)}</p>${U.uploader({ id: 'dl-ph', label: 'Photo of the load on site', hint: 'Its GPS is checked against the project location', kind: 'image', multiple: false })}<div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="deliveredgo" data-sid="${s.id}" data-i="${el.dataset.i}">Confirm delivery</button></div>`);
  };
  ACT.deliveredgo = async el => {
    const s = sup(el.dataset.sid), f = s.fleet[+el.dataset.i], file = U.picked('dl-ph')[0];
    if (!file) { U.toast('Take or choose the photo first.'); return; }
    const p = f.to.startsWith('SP-') ? project(f.to) : s;
    const r = await E.analyse(file, { lat: p.lat, lng: p.lng }, STATE.known || []);
    f.status = 'Delivered'; f.check = r.verdict; U.clearPicked('dl-ph');
    const sale = STATE.sales.find(x => x.id === f.sale); if (sale) sale.delivered = TODAY;
    audit('Delivery confirmed to ' + f.to + ' (photo ' + r.verdict + ')');
    U.closeModal(); U.toast(r.verdict === 'pass' ? 'Delivered. Photo checks passed and the delivery is on the building record.' : 'Saved. The photo needs review: ' + (r.findings.find(x => x.sev !== 'good') || {}).text);
    window.BC_APP.render();
  };
  CH.staffhere = el => { const x = sup(el.dataset.sid).staff[+el.dataset.i]; x.here = el.checked; window.BC_APP.render(); };
  CH.staffphoto = async el => {
    const file = (el.files || [])[0]; if (!file) return;
    const s = sup(STATE.user.role === 'admin' ? location.hash.replace('#supply-', '') : STATE.user.sid);
    const r = await E.analyse(file, { lat: s.lat, lng: s.lng }, STATE.known || []);
    const out = document.getElementById('st-out');
    if (out) out.innerHTML = `<ul class="findings">${r.findings.map(x => `<li class="${x.sev}"><i></i><span>${esc(x.text)}</span></li>`).join('')}</ul>`;
    audit('Morning check-in photo (' + r.verdict + ')');
    el.value = '';
  };
  ACT.savepr = el => { const s = sup(el.dataset.id); s.reorder = s.reorder || {}; s.wprices = s.wprices || {}; document.querySelectorAll('[data-wprice]').forEach(i => { const v = +i.value; if (v > 0) s.wprices[i.dataset.wprice] = v; }); document.querySelectorAll('[data-price]').forEach(i => { const v = +i.value; if (v > 0) s.prices[i.dataset.price] = v; }); document.querySelectorAll('[data-reorder]').forEach(i => { s.reorder[i.dataset.reorder] = +i.value || 0; }); audit('Price list and reorder levels updated'); U.toast('Saved. The public map shows the new prices now.'); window.BC_APP.render(); };
  const who = () => (STATE.user && STATE.user.name) || 'Staff';
  const stamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' ');
  function move(s, pid, change, reason, note) { (s.moves = s.moves || []).unshift({ pid, change, reason, note, by: who(), t: stamp() }); }
  ACT.itemadd = el => {
    const cats = SD.CATS.concat(EXTRA_CATS);
    U.modal(`<h3>Add an item you sell</h3><div class="form-grid">
      <label class="field" for="ia-n">Name<input id="ia-n" type="text" placeholder="For example Binding wire, 25 kg roll"></label>
      <label class="field" for="ia-c">Category (pick or type your own)<input id="ia-c" type="text" list="ia-cats" value="Tools and hardware"><datalist id="ia-cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
      <label class="field" for="ia-u">Sold per<input id="ia-u" type="text" placeholder="roll, bag, piece, tonne, litre"></label>
      <label class="field" for="ia-p">Price (GH¢)<input id="ia-p" type="number" min="0" step="0.1"></label>
      <label class="field" for="ia-q">Opening stock<input id="ia-q" type="number" min="0" value="0"></label>
      <label class="field" for="ia-m">Maker or brand<select id="ia-m"><option value="">Not known or not needed</option><option value="own">We make it ourselves</option>${SD.MAKERS.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}<option value="other">Other maker: I will upload its certificate</option></select></label></div>
      ${U.uploader({ id: 'ia-ph', label: 'Photo of the item', kind: 'image', multiple: false })}
      <p class="small muted">Items in cement, rods, cables, roofing, blocks, stones, sand and pipes need a certified maker before they can go on a SiteProve invoice.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="itemaddgo" data-id="${el.dataset.id}">Add item</button></div>`);
  };
  ACT.itemaddgo = el => {
    const s = sup(el.dataset.id), name = document.getElementById('ia-n').value.trim(), price = +document.getElementById('ia-p').value;
    if (!name || !price) { U.toast('Enter a name and a price.'); return; }
    const p = { id: 'x-' + Date.now().toString(36), name, cat: document.getElementById('ia-c').value, unit: document.getElementById('ia-u').value.trim() || 'piece', base: price, custom: true, owner: s.id, maker: document.getElementById('ia-m').value };
    SD.PRODUCTS.push(p); s.prices[p.id] = price; (s.stock = s.stock || {})[p.id] = +document.getElementById('ia-q').value || 0;
    if (!SD.CATS.includes(p.cat)) SD.CATS.push(p.cat);
    move(s, p.id, s.stock[p.id], 'Opening stock'); U.clearPicked('ia-ph');
    audit('New item added: ' + name); U.closeModal(); U.toast(name + ' added. It now shows on the materials map.'); window.BC_APP.render();
  };
  ACT.itemdel = el => { const s = sup(el.dataset.id), pid = el.dataset.p; delete s.prices[pid]; audit('Stopped selling ' + prod(pid).name); U.toast(prod(pid).name + ' removed from your list. Its history is kept.'); window.BC_APP.render(); };
  ACT.stockadj = el => {
    const s = sup(el.dataset.id), pid = el.dataset.p, lotItem = s.lots.some(l => l.product === pid);
    U.modal(`<h3>Adjust stock: ${esc(prod(pid).name)}</h3><p class="small">Now in stock: <b>${stockOf(s, pid).toLocaleString('en-GB')}</b> ${esc(prod(pid).unit)}</p>
      <div class="form-grid"><label class="field" for="sa-k">What happened<select id="sa-k">${lotItem ? '' : '<option>Received from supplier</option>'}<option>Sold over the counter</option><option>Damaged or lost</option><option>Count correction (up)</option><option>Count correction (down)</option><option>Moved to another branch</option></select></label>
      <label class="field" for="sa-q">Quantity<input id="sa-q" type="number" min="1" value="1"></label></div>
      <label class="field" for="sa-n">Note<input id="sa-n" type="text" placeholder="For example 3 bags torn in the rain"></label>
      ${lotItem ? '<p class="small muted">New deliveries of this item go through Receive stock, so the batch and the maker\'s invoice are checked.</p>' : ''}
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="stockadjgo" data-id="${s.id}" data-p="${pid}">Save</button></div>`);
  };
  ACT.stockadjgo = el => {
    const s = sup(el.dataset.id), pid = el.dataset.p, kind = document.getElementById('sa-k').value, q = Math.abs(+document.getElementById('sa-q').value || 0);
    if (!q) { U.toast('Enter a quantity.'); return; }
    const change = /Received|up\)/.test(kind) ? q : -q;
    const lots = s.lots.filter(l => l.product === pid && l.left > 0);
    if (lots.length) { let need = -change; if (change > 0) lots[0].left += change; else lots.forEach(l => { const t = Math.min(need, l.left); l.left -= t; need -= t; }); }
    else { s.stock = s.stock || {}; s.stock[pid] = Math.max(0, stockOf(s, pid) + change); }
    move(s, pid, change, kind, document.getElementById('sa-n').value.trim());
    audit('Stock adjusted: ' + prod(pid).name + ' ' + (change > 0 ? '+' : '') + change + ' (' + kind + ')');
    U.closeModal(); window.BC_APP.render();
  };
  ACT.supdoc = el => { U.modal(`<h3>Add a document</h3><label class="field" for="sd-n">Document<select id="sd-n"><option>Fire safety certificate for the warehouse</option><option>Tax clearance</option><option>E-VAT certified invoicing</option><option>Assembly business operating permit</option><option>Insurance for stock</option></select></label>${U.uploader({ id: 'sd-f', label: 'The document', hint: 'Photograph it or choose the file', kind: 'image', accept: 'image/*,.pdf', multiple: false })}<div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="supdocgo" data-id="${el.dataset.id}">Upload</button></div>`); };
  ACT.supdocgo = el => { const s = sup(el.dataset.id); s.docs.push([document.getElementById('sd-n').value, 'Uploaded']); U.clearPicked('sd-f'); U.closeModal(); audit('Document uploaded'); window.BC_APP.render(); };

  // ---------- Manufacturer view ----------
  function makerSpace(m) {
    const tab = STATE.supTab[m.id] || 'overview';
    const batches = SD.BATCHES.filter(b => b.maker === m.id);
    const alerts = SD.BATCH_ALERTS.filter(a => a.maker === m.id);
    const carriers = SD.SUPPLIERS.filter(s => m.products.some(pid => s.prices[pid]));
    const made = batches.reduce((a, b) => a + b.qty, 0), sold = batches.reduce((a, b) => a + b.sold.reduce((x, y) => x + y[1], 0), 0);
    const reach = STATE.sales.filter(x => x.project && x.items.some(i => { const s = sup(x.sid), l = i.lot && s.lots.find(z => z.id === i.lot); return l && l.maker === m.id; }));
    let body = '';
    if (tab === 'overview') {
      body = `<div class="kpis"><div class="kpi"><b>${batches.length}</b><span>Batches on record</span></div><div class="kpi"><b>${made.toLocaleString('en-GB')}</b><span>Units made</span></div><div class="kpi"><b>${Math.round(100 * sold / made)}%</b><span>Sold through checked sellers</span></div><div class="kpi"><b>${new Set(reach.map(x => x.project)).size}</b><span>Buildings using your product</span></div><div class="kpi"><b style="color:${alerts.length ? 'var(--bad)' : 'inherit'}">${alerts.length}</b><span>Possible fake tags</span></div></div>
        <div class="grid g2"><section class="panel"><h3>Alerts</h3><ul class="findings">${alerts.map(a => `<li class="bad"><i></i><span><b>Batch ${esc(a.batch)}:</b> ${esc(a.seen)} (${esc(a.qty)}, ${fmtDate(a.date)}). The Ghana Standards Authority is told (simulated).</span></li>`).join('') || '<li class="good"><i></i><span>No alerts.</span></li>'}
          <li class="${m.cert.status === 'valid' ? 'good' : 'bad'}"><i></i><span>Product certificate ${esc(m.cert.no)}: ${m.cert.status === 'valid' ? 'valid to ' + fmtDate(m.cert.expires) : 'expired'}</span></li></ul></section>
          <section class="panel"><h3>Sold through each seller</h3><div class="chart">${bars(carriers.map(s => ({ label: s.name.replace(' (sample)', ''), value: batches.reduce((a, b) => a + (b.sold.find(x => x[0] === s.id) || [0, 0])[1], 0) })).filter(r => r.value), v => v.toLocaleString('en-GB'))}</div></section></div>`;
    } else if (tab === 'batches') {
      body = `<div class="panel-head"><h2>Batches</h2><button class="btn sm primary" data-act="newbatch" data-id="${m.id}">Add a batch</button></div>
        <div class="tablewrap"><table><thead><tr><th>Batch</th><th>Item</th><th>Made</th><th class="n">Made</th><th class="n">Sold to checked sellers</th><th>Test</th></tr></thead><tbody>
        ${batches.map(b => { const out = b.sold.reduce((a, x) => a + x[1], 0); const al = alerts.find(a => a.batch === b.id); return `<tr class="click" data-act="batchdetail" data-id="${b.id}" tabindex="0"><td><b class="code">${b.id}</b>${al ? ' ' + chip('failed', 'Alert') : ''}</td><td>${esc(prod(b.product).name)}</td><td>${fmtDate(b.made)}</td><td class="n num">${b.qty.toLocaleString('en-GB')}</td><td class="n num">${out.toLocaleString('en-GB')}<div class="bar" style="width:90px;margin-left:auto"><i class="g" style="width:${100 * out / b.qty}%"></i></div></td><td class="small">${esc(b.test)}</td></tr>`; }).join('')}
        </tbody></table></div>`;
    } else if (tab === 'sellers') {
      body = `<h2>Where my products go</h2><p class="small muted">Sellers on SiteProve who carry your products, their prices and how their stock checks out. You see totals only, not their customers.</p>
        <div class="tablewrap"><table><thead><tr><th>Seller</th><th>Area</th>${m.products.map(pid => `<th class="n">${esc(prod(pid).name)}</th>`).join('')}<th>Stock checked</th></tr></thead><tbody>
        ${carriers.map(s => `<tr><td><b>${esc(s.name)}</b><div class="small muted">${esc(s.kind)}</div></td><td>${esc(s.area)}</td>${m.products.map(pid => `<td class="n num">${s.prices[pid] ? money(s.prices[pid]) : '<span class="muted">-</span>'}</td>`).join('')}<td>${chainPct(s) === 100 ? chip('verified', 'Full chain') : chip('pending', chainPct(s) + '%')}</td></tr>`).join('')}
        </tbody></table></div>`;
    } else {
      body = `<h2>Certificates and documents</h2><ul class="items"><li><span><b>Product certificate</b><div class="small muted">${esc(m.cert.no)} · ${esc(m.cert.standard)} · Ghana Standards Authority</div></span>${chip(m.cert.status === 'valid' ? 'verified' : 'failed', m.cert.status === 'valid' ? 'Valid to ' + fmtDate(m.cert.expires) : 'Expired')}</li>
        <li><span>Certificate of incorporation</span>${chip('verified', 'Verified')}</li><li><span>VAT registration and E-VAT</span>${chip('verified', 'Verified')}</li><li><span>Factory permit (sample)</span>${chip('verified', 'Verified')}</li></ul>`;
    }
    const html = head(m.name, 'Manufacturer workspace · ' + m.kind, `${esc(m.area)} · ${chip(m.cert.status === 'valid' ? 'verified' : 'failed', 'Product certificate ' + (m.cert.status === 'valid' ? 'valid' : 'expired'))}`, 'VS') + tabsBar(m.id, MK_TABS, tab, { overview: alerts.length }) + `<section class="panel">${body}</section>`;
    return { title: m.name, nav: 'portal', html };
  }
  ACT.batchdetail = (el, ev) => {
    if (ev) ev.preventDefault();
    const b = SD.BATCHES.find(x => x.id === el.dataset.id);
    const lots = SD.SUPPLIERS.flatMap(s => s.lots.filter(l => l.batch === b.id).map(l => ({ s, l })));
    const sales = STATE.sales.filter(x => x.items.some(i => lots.some(z => z.l.id === i.lot)));
    U.drawer(`<div class="small muted">Batch</div><h2 class="code">${esc(b.id)}</h2><p>${esc(prod(b.product).name)} · made ${fmtDate(b.made)} · ${b.qty.toLocaleString('en-GB')} units</p><p class="small">${esc(b.test)}</p>
      <h3>Sold to checked sellers</h3><ul class="items">${b.sold.map(([sid, q]) => `<li><span>${esc(sup(sid).name)}</span><span class="num">${q.toLocaleString('en-GB')}</span></li>`).join('')}</ul>
      <h3>Buildings it went into</h3><ul class="items">${sales.filter(x => x.project).map(x => `<li><span><a href="#p-${x.project}">${esc(project(x.project).name)}</a> <span class="small muted code">${x.project}</span></span><span class="small muted">${fmtDate(x.date)}</span></li>`).join('') || '<li class="muted small">None recorded yet.</li>'}</ul>
      ${SD.BATCH_ALERTS.filter(a => a.batch === b.id).map(a => `<ul class="findings"><li class="bad"><i></i><span>${esc(a.seen)} (${esc(a.qty)})</span></li></ul>`).join('')}`);
  };
  ACT.newbatch = el => { U.modal(`<h3>Add a batch</h3><div class="form-grid"><label class="field" for="nb-i">Batch or heat number<input id="nb-i" type="text" value="VS-H2611-${String(10 + SD.BATCHES.length)}"></label><label class="field" for="nb-p">Item<select id="nb-p">${maker(el.dataset.id).products.map(pid => `<option value="${pid}">${esc(prod(pid).name)}</option>`).join('')}</select></label><label class="field" for="nb-q">Quantity made<input id="nb-q" type="number" value="3000"></label></div>${U.uploader({ id: 'nb-t', label: 'Mill test certificate', kind: 'image', accept: 'image/*,.pdf', multiple: false })}<div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="newbatchgo" data-id="${el.dataset.id}">Add batch</button></div>`); };
  ACT.newbatchgo = el => { SD.BATCHES.unshift({ id: document.getElementById('nb-i').value.trim().toUpperCase(), maker: el.dataset.id, product: document.getElementById('nb-p').value, made: TODAY, qty: +document.getElementById('nb-q').value || 0, test: U.picked('nb-t').length ? 'Mill test uploaded, waiting for checking' : 'Mill test not uploaded', sold: [] }); U.clearPicked('nb-t'); audit('Batch added'); U.closeModal(); window.BC_APP.render(); };

  // ---------- Administration: all suppliers and price watch ----------
  V.adminSupply = function (tab) {
    if (tab === 'supply') {
      const vs = SD.SUPPLIERS.filter(s => s.status === 'Verified').length;
      const lotsBad = SD.SUPPLIERS.flatMap(s => s.lots.filter(l => l.left > 0 && lotStatus(l).k !== 'ok').map(l => ({ s, l })));
      const noCode = STATE.sales.filter(x => !x.project);
      const month = STATE.sales.filter(x => x.date >= '2026-11-01').reduce((a, x) => a + saleTotal(x), 0);
      const alerts = [
        ...lotsBad.map(({ s, l }) => ({ sev: 'bad', text: s.name + ': ' + prod(l.product).name + ', batch ' + l.batch + ': ' + lotStatus(l).text, href: '#supply-' + s.id })),
        ...SD.MAKERS.filter(m => m.cert.status !== 'valid').map(m => ({ sev: 'bad', text: m.name + ': product certificate ' + m.cert.no + ' expired ' + fmtDate(m.cert.expires), href: '' })),
        ...SD.BATCH_ALERTS.map(a => ({ sev: 'bad', text: 'Possible fake tags, batch ' + a.batch + ' (' + maker(a.maker).name + '): ' + a.seen, href: '#supply-' + a.maker })),
        ...STATE.sales.filter(x => x.flag).map(x => ({ sev: 'warn', text: x.id + ' from ' + sup(x.sid).name + ': ' + x.flag, href: '#inv-' + x.id }))];
      return `<div class="kpis"><div class="kpi"><b>${SD.SUPPLIERS.length}</b><span>Vendors (${vs} verified)</span></div><div class="kpi"><b>${SD.MAKERS.length}</b><span>Makers and importers</span></div><div class="kpi"><b>${money(Math.round(month))}</b><span>Invoiced through SiteProve in November</span></div><div class="kpi"><b>${Math.round(100 * (STATE.sales.length - noCode.length) / STATE.sales.length)}%</b><span>Invoices with a project code</span></div><div class="kpi"><b style="color:var(--bad)">${alerts.filter(a => a.sev === 'bad').length}</b><span>Chain alerts</span></div></div>
        <div class="grid g2" style="margin-top:16px"><section><h3>Chain alerts</h3><ul class="findings">${alerts.map(a => `<li class="${a.sev}"><i></i><span>${a.href ? `<a href="${a.href}">${esc(a.text)}</a>` : esc(a.text)}</span></li>`).join('')}</ul></section>
        <section><h3>What administration can see</h3><p class="small">Every vendor's stock, staff, invoices and buyers, so you can audit the chain. Vendors cannot see each other. Each workspace you open is written to the audit log.</p></section></div>
        <h3 style="margin-top:16px">All vendors and makers</h3><div class="tablewrap"><table><thead><tr><th>Business</th><th>Kind</th><th>Area</th><th class="n">Staff here</th><th class="n">Invoices</th><th>Stock checked</th><th>Status</th><th></th></tr></thead><tbody>
        ${SD.SUPPLIERS.map(s => `<tr><td><b>${esc(s.name)}</b><div class="small muted">${esc(s.size)}</div></td><td class="small">${esc(s.kind)}</td><td>${esc(s.area)}</td><td class="n num">${s.staff.length ? s.staff.filter(x => x.here).length + '/' + s.staff.length : '-'}</td><td class="n num">${STATE.sales.filter(x => x.sid === s.id).length}</td><td>${chainPct(s) === 100 ? chip('verified', '100%') : chip('pending', chainPct(s) + '%')}</td><td>${chip(s.status === 'Verified' ? 'verified' : 'pending', s.status)}</td><td><div class="row"><a class="btn sm" href="#supply-${s.id}" data-act="adminopen" data-id="${s.id}">Open</a>${s.status === 'Pending' ? `<button class="btn sm good" data-act="vendset" data-id="${s.id}" data-s="Verified">Approve</button>` : s.status === 'Suspended' ? `<button class="btn sm" data-act="vendset" data-id="${s.id}" data-s="Verified">Restore</button>` : `<button class="btn sm danger" data-act="vendset" data-id="${s.id}" data-s="Suspended">Suspend</button>`}</div></td></tr>`).join('')}
        ${SD.MAKERS.map(m => `<tr><td><b>${esc(m.name)}</b><div class="small muted">Maker</div></td><td class="small">${esc(m.kind)}</td><td>${esc(m.area)}</td><td class="n">-</td><td class="n">-</td><td>-</td><td>${chip(m.cert.status === 'valid' ? 'verified' : 'failed', m.cert.status === 'valid' ? 'Certified' : 'Certificate expired')}</td><td>${m.id === 'mk-volta' ? `<a class="btn sm" href="#supply-${m.id}" data-act="adminopen" data-id="${m.id}">Open workspace</a>` : ''}</td></tr>`).join('')}
        </tbody></table></div>`;
    }
    // Price watch
    const pid = STATE.priceProduct, p = prod(pid);
    const near = SD.SUPPLIERS.filter(s => s.prices[pid]);
    const byArea = {}; near.forEach(s => { (byArea[s.area] = byArea[s.area] || []).push(s.prices[pid]); });
    const med = districtMedian(pid) || p.base;
    const high = STATE.sales.flatMap(x => x.items.map(i => ({ x, i }))).filter(({ i }) => { const m2 = districtMedian(i.pid) || prod(i.pid).base; return i.price > m2 * 1.15; });
    const trend = trendOf(pid).map((v, i) => ({ v, label: SD.MONTHS[i] + ' 2026', short: SD.MONTHS[i] }));
    return `<div class="chips" style="margin-bottom:12px">${SD.PRODUCTS.map(x => `<button data-act="pwprod" data-p="${x.id}" class="${x.id === pid ? 'on' : ''}" aria-pressed="${x.id === pid}">${esc(x.name)}</button>`).join('')}</div>
      <div class="kpis"><div class="kpi"><b>${money(med)}</b><span>Usual price in the district</span></div><div class="kpi"><b>${money(Math.min(...near.map(s => s.prices[pid])))}</b><span>Lowest anywhere</span></div><div class="kpi"><b>${money(Math.max(...near.map(s => s.prices[pid])))}</b><span>Highest anywhere</span></div><div class="kpi"><b>${near.length}</b><span>Sellers reporting</span></div><div class="kpi"><b>${STATE.subs.length}</b><span>Paid search plans</span></div></div>
      <div class="grid g2" style="margin-top:16px"><section><h3>Price by area, ${esc(p.name)}</h3><div class="chart">${bars(Object.entries(byArea).map(([a, v]) => ({ label: a, value: median(v), color: median(v) > med * 1.15 ? '#b3261e' : median(v) < med * 0.9 ? '#2c7a4b' : '#2a78d6' })).sort((a, b) => b.value - a.value), v => money(v))}</div><p class="small muted">Red: more than 15% above the usual district price. Green: more than 10% below.</p></section>
        <section><h3>Usual price by month</h3><div class="chart">${C().area ? C().area(trend, { label: 'Usual price by month', unit: 'GH¢' }) : ''}</div></section></div>
      <h3 style="margin-top:16px">Sales charged well above the usual price (all items)</h3>
      <ul class="findings">${high.map(({ x, i }) => `<li class="warn"><i></i><span><a href="#inv-${x.id}">${x.id}</a>, ${esc(sup(x.sid).name)}: ${esc(prod(i.pid).name)} at ${money(i.price)} (usual ${money(districtMedian(i.pid))})${x.project ? ' for ' + x.project : ''}</span></li>`).join('') || '<li class="good"><i></i><span>None.</span></li>'}</ul>
      <p class="small muted">Prices come from sellers' public price lists and from invoices made through SiteProve. Areas outside Greater Accra need a wider plan for buyers, but administration sees them all.</p>`;
  };
  ACT.pwprod = el => { STATE.priceProduct = el.dataset.p; window.BC_APP.render(); };
  ACT.adminopen = el => { const s = sup(el.dataset.id) || maker(el.dataset.id); audit('Administration opened the workspace of ' + s.name); };

  // Purchases made by a signed-in buyer (professional or vendor portal)
  V.myPurchases = function (name) {
    const sales = STATE.sales.filter(x => x.buyer.name === name);
    const reqs = STATE.orders.filter(o => o.buyer.name === name && /^(New|Quote requested)$/.test(o.status));
    return `<section class="panel"><div class="panel-head"><h2>Materials bought for my projects</h2><a class="btn sm primary" href="#materials">Find materials near me</a></div>
      ${sales.length || reqs.length ? `<div class="tablewrap"><table><thead><tr><th>Invoice</th><th>Seller</th><th>Project</th><th>Items</th><th class="n">Total</th></tr></thead><tbody>
      ${reqs.map(o => `<tr><td>${chip('pending', 'Waiting: ' + o.id)}</td><td class="small">${esc(sup(o.sid).name)}</td><td class="code">${o.project || '-'}</td><td class="small">${o.items.map(i => esc(iname(i)) + ' x ' + i.qty).join(', ')}</td><td></td></tr>`).join('')}
      ${sales.map(x => `<tr class="click" data-act="invoice" data-id="${x.id}" tabindex="0"><td class="code">${x.id}<div class="small muted">${fmtDate(x.date)}</div></td><td class="small">${esc(sup(x.sid).name)}</td><td class="code">${x.project || '-'}</td><td class="small">${x.items.map(i => esc(prod(i.pid).name) + ' x ' + i.qty).join(', ')}</td><td class="n num">${money(saleTotal(x))}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="muted small">Nothing bought through SiteProve yet.</p>'}</section>`;
  };

  // Quick buying for a signed-in professional or company
  V.buyPanel = function (name, compact) {
    const quick = ['cem-425', 'rod-y12', 'chip-34', 'sand-sharp', 'blk-6', 'roof-045', 'cab-25', 'pipe-110'];
    const sales = STATE.sales.filter(x => x.buyer.name === name), reqs = STATE.orders.filter(o => o.buyer.name === name && /^(New|Quote requested)$/.test(o.status));
    const unpaid = sales.filter(x => !x.paid).length;
    return `<section class="panel buy stack"><div class="panel-head"><h2>Buy materials</h2><span class="small muted">Approved vendors only · compare prices around your site · pay by Mobile Money · receipts go into the building record</span></div>
      <div class="row"><input id="buy-s" type="search" list="buy-list" placeholder="What do you need? cement, chippings, sand, Y12 rods…" aria-label="What do you need" style="flex:1"><button class="btn primary" data-act="matfind">Compare prices near me</button></div>
      <datalist id="buy-list">${SD.PRODUCTS.map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>
      <div class="chips">${quick.map(id => `<button data-act="buycat" data-p="${id}">${esc(prod(id).name)}</button>`).join('')}</div>
      ${sales.length || reqs.length ? `<div class="tablewrap"><table><thead><tr><th>Invoice</th><th>Vendor</th><th>Project</th><th>Items</th><th class="n">Total</th><th>Payment</th></tr></thead><tbody>
        ${reqs.map(o => `<tr><td>${chip('pending', 'Waiting: ' + o.id)}</td><td class="small">${esc(sup(o.sid).name)}</td><td class="code">${o.project || '-'}</td><td class="small">${o.items.map(i => esc(iname(i)) + ' x ' + i.qty).join(', ')}</td><td></td><td></td></tr>`).join('')}
        ${sales.slice(0, compact ? 4 : 50).map(x => `<tr class="click" data-act="invoice" data-id="${x.id}" tabindex="0"><td class="code">${x.id}<div class="small muted">${fmtDate(x.date)}</div></td><td class="small">${esc(sup(x.sid).name)}</td><td class="code">${x.project || '-'}</td><td class="small">${x.items.map(i => esc(prod(i.pid).name) + ' x ' + i.qty).join(', ')}</td><td class="n num">${money(saleTotal(x))}</td><td>${x.paid ? chip('verified', 'Paid') : chip('pending', 'Pay now')}</td></tr>`).join('')}
      </tbody></table></div>${unpaid ? `<p class="small">${unpaid} invoice${unpaid === 1 ? '' : 's'} to pay. Open one to pay by Mobile Money.</p>` : ''}` : '<p class="small muted">Nothing bought through SiteProve yet.</p>'}</section>`;
  };

  // What a vendor needs to be approved
  V.vendorRequirements = function (inJoin) {
    return `<${inJoin ? 'details open' : 'section'} class="${inJoin ? 'req' : 'panel'}">${inJoin ? '<summary><b>What you need to join as a vendor</b></summary>' : '<h2>What a vendor needs to be approved</h2>'}
      <div class="reqs">${SD.REQUIREMENTS.map(g => `<div><h3>${esc(g.who)}</h3><ul class="items">${g.items.map(([t, d]) => `<li><span><b>${esc(t)}</b><div class="small muted">${esc(d)}</div></span></li>`).join('')}</ul></div>`).join('')}</div>
      <p class="small muted">SiteProve checks each document with the body that issued it before the vendor appears on the map (simulated in this prototype). Requirements to confirm with each body before launch.</p></${inJoin ? 'details' : 'section'}>`;
  };

  // Public directory of approved material vendors
  V.vendors = function () {
    const me = here();
    const list = SD.SUPPLIERS.map(s => ({ s, km: S.distanceKm(me, s) })).sort((a, b) => a.km - b.km);
    const html = `<div class="pagehead"><div><h1>Material vendors</h1><p>Approved sellers of building materials: shops, wholesalers, depots, producers, quarries and importers, small or large. Prices and stock are on the <a href="#materials">materials map</a>.</p></div><div class="row"><a class="btn" href="#companies">Companies and teams</a><a class="btn primary" href="#join" data-act="joinvendor">Join as a vendor</a></div></div>
      <section class="panel"><div class="tablewrap"><table><thead><tr><th>Vendor</th><th>Kind</th><th>Size</th><th class="n">Distance</th><th>Sells</th><th>Stock checked</th><th>Status</th></tr></thead><tbody>
      ${list.map(({ s, km: d }) => `<tr class="click" data-act="supdetail" data-id="${s.id}" tabindex="0"><td><b>${esc(s.name)}</b><div class="small muted">${esc(s.area)}</div></td><td class="small">${esc(s.kind)}</td><td class="small">${esc(s.size.replace(' business', ''))}</td><td class="n num">${km(d)}</td><td class="small">${[...new Set(Object.keys(s.prices).map(pid => prod(pid).cat))].map(esc).join(', ')}</td><td>${s.status !== 'Verified' ? '' : chainPct(s) === 100 ? chip('verified', 'Full chain') : chip('pending', chainPct(s) + '%')}</td><td>${chip(s.status === 'Verified' ? 'verified' : 'pending', s.status)}</td></tr>`).join('')}
      </tbody></table></div></section>
      ${V.vendorRequirements()}`;
    return { title: 'Material vendors', nav: 'pros', html };
  };
  ACT.joinvendor = () => { STATE.join = null; setTimeout(() => { const b = document.querySelector('[data-act=jtrack][data-t=supplier]'); if (b) b.click(); }, 50); };

  V.supplyHelpers = { lotStatus, chainPct, saleTotal, totalsOf, vatOn, money, sup, maker, prod, acceptOrder, payBlock, stockOf, MODES, here, km, districtMedian };
})();
