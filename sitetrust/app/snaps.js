// Renders portfolio pictures from the 3D model, once, and reuses them.
// They are labelled as sample renders wherever they appear.
const cache = {}; let hero = null, queue = Promise.resolve();
const V = {
  1: [{ storeys: 2, roof: 'flat' }, 5, [30, 14, 34], 'real', 15.5], 2: [{ storeys: 2, roof: 'hip' }, 5, [-34, 15, 30], 'real', 10], 3: [{ storeys: 1, roof: 'hip' }, 5, [36, 18, 26], 'clay', 14],
  4: [{ storeys: 1, roof: 'flat' }, 5, [26, 12, 38], 'real', 16.5], 5: [{ storeys: 2, roof: 'flat' }, 3, [32, 18, 30], 'real', 11], 6: [{ storeys: 2, roof: 'flat' }, 5, [-30, 12, 36], 'real', 17.4],
  7: [{ storeys: 2, roof: 'hip' }, 5, [38, 22, 18], 'real', 13], 8: [{ storeys: 1, roof: 'flat' }, 5, [-28, 16, 32], 'clay', 9],
  30: [{ storeys: 2, roof: 'flat' }, 3, [.5, 78, 6], 'real', 12], 31: [{ storeys: 2, roof: 'flat' }, 2, [.5, 78, 6], 'real', 12],
  20: [{ storeys: 2, roof: 'flat' }, 1, [30, 18, 34], 'real', 15], 21: [{ storeys: 2, roof: 'flat' }, 2, [30, 18, 34], 'real', 15], 22: [{ storeys: 2, roof: 'flat' }, 3, [30, 18, 34], 'real', 15], 23: [{ storeys: 2, roof: 'flat' }, 4, [30, 18, 34], 'real', 15],
};
async function ensure() {
  if (hero) return hero; const H = await import('./hero3d.js');
  const el = document.createElement('div'); el.style.cssText = 'position:fixed;left:-2000px;top:0;width:640px;height:420px;pointer-events:none'; document.body.appendChild(el);
  hero = new H.Hero(el, { autoRotate: false }); await hero.ready; return hero;
}
export function snap(seed) {
  seed = V[seed] ? seed : ((seed - 1) % 8) + 1;
  if (cache[seed]) return Promise.resolve(cache[seed]);
  queue = queue.then(async () => { if (cache[seed]) return cache[seed]; try { const h = await ensure(); const [v, st, view, mode, hr] = V[seed]; h.mode = mode; h.setHour(hr); cache[seed] = h.snapshot(v, st, view); } catch (e) { cache[seed] = ''; } return cache[seed]; });
  return queue;
}
export function fillSnaps(root = document) { root.querySelectorAll('img[data-snap]:not([src])').forEach(img => snap(+img.dataset.snap).then(u => { if (u) img.src = u; else img.replaceWith(Object.assign(document.createElement('div'), { className: 'empty', textContent: 'Render unavailable' })); })); }
