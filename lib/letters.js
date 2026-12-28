// Headline letters under the cursor widen, their neighbours give up exactly as much, so a word never changes size.
import gsap from 'gsap';
import { isTouch, calm, ease } from './scroll';
const all = new Set(); let px = -1e4, py = -1e4, scrolled = 0, on = false, dirty = true;
const bell = (d, r) => Math.exp(-(d * d) / (r * r) * 2.2);
export const restWidth = (i, n, last) => last && n > 1 ? 50 + 75 * Math.pow(i / (n - 1), 1.5) : 62;
export function register(el) {
  if (isTouch() || calm()) return () => {};
  const h = { el, words: [], sweep: null, visible: false }; all.add(h);
  const io = new IntersectionObserver(e => { h.visible = e[0].isIntersecting; dirty = true; }); io.observe(el);
  const ro = new ResizeObserver(() => { h.words = []; dirty = true; }); ro.observe(el.parentElement);
  if (!on) { on = true; addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true }); addEventListener('scroll', () => { scrolled = performance.now(); dirty = true; }, { passive: true }); gsap.ticker.add(frame); }
  h.sweepNow = () => { h.sweep = performance.now(); };
  return Object.assign(() => { all.delete(h); io.disconnect(); ro.disconnect(); }, { sweep: h.sweepNow });
}
function measure(h) {
  const ws = [...h.el.querySelectorAll('.w')]; h.words = ws.map(w => ({ w, L: [...w.children].map(el => ({ el, open: 0, rest: +el.dataset.w, now: +el.dataset.w })) }));
  const set = k => h.words.forEach(w => w.L.forEach(l => { l.el.style.fontStretch = (k ?? l.rest) + '%'; })), read = k => h.words.forEach(w => w.L.forEach(l => { l[k] = l.el.offsetWidth; }));
  h.words.forEach(w => { w.w.style.width = ''; }); set(50); read('narrow'); set(125); read('wide'); set(null); h.words.forEach(w => { w.L.forEach(l => { l.even = l.el.offsetWidth; }); });
}
function frame(time, dms) {
  const now = performance.now(), dt = Math.min(dms / 1000, .05), still = now - scrolled > 120; const live = [];
  for (const h of all) { if (!h.visible || !h.el.classList.contains('in')) continue; const busy = h.busy; if (!still && !busy) continue; live.push(h); }
  if (!live.length) return;
  for (const h of live) { if (!h.words.length && still) { measure(h); h.box = null; } if ((dirty || !h.box) && still) { h.box = h.el.getBoundingClientRect(); h.words.forEach(w => w.L.forEach(l => { const r = l.el.getBoundingClientRect(); l.x = r.left + r.width / 2 - h.box.left; l.y = r.top + r.height / 2 - h.box.top; })); h.size = h.words[0]?.L[0]?.el.offsetHeight || 60; } }
  if (still) dirty = false;
  for (const h of live) {
    if (!h.box) continue; const cx = px - h.box.left, cy = py - h.box.top, R = h.size * 1.15; let sw = null; if (h.sweep) { const p = (now - h.sweep) / 1150; if (p > 1.15) h.sweep = null; else sw = p * (h.box.width + 2 * R) - R; }
    let busy = !!h.sweep;
    for (const { L } of h.words) {
      let grow = 0, room = 0; for (const l of L) { const a = bell(Math.hypot(l.x - cx, l.y - cy), R), b = sw === null ? 0 : bell(l.x - sw, R), goal = Math.max(a, b) < .02 ? 0 : Math.max(a, b); l.open += (goal - l.open) * ease(goal > l.open ? 15 : 4.5, dt); if (l.open < .004) l.open = 0; else busy = true; grow += l.open * (l.wide - l.even); room += (1 - l.open) * (l.even - l.narrow); }
      const give = grow ? Math.min(1, room / grow) : 0, take = room ? Math.min(1, grow / room) : 0;
      for (const l of L) { const d = l.open * give * (l.wide - l.even) - (1 - l.open) * take * (l.even - l.narrow); const t = d > 0 ? l.rest + (125 - l.rest) * d / Math.max(1, l.wide - l.even) : l.rest + (l.rest - 50) * d / Math.max(1, l.even - l.narrow); const w = Math.round(t * 2) / 2; if (w !== l.now) { l.now = w; l.el.style.fontStretch = w + '%'; } const o = Math.round(l.open * 50) / 50; if (o !== l.o) { l.o = o; l.el.style.setProperty('--o', o); } }
    }
    h.busy = busy;
  }
}
