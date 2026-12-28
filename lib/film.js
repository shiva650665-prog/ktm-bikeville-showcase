// A film made of numbered pictures, played by a position between 0 and 1.
import { isTouch, ease } from './scroll';
import gsap from 'gsap';
import PACKS from './packs.json';
export class Film {
  constructor(canvas, sets, { view } = {}) { this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.sets = sets; this.view = view; this.touch = isTouch(); this.pos = this.goal = 0; this.dir = 1; this.active = false; this.far = true; this.tick = (t, d) => this.frame(d / 1000); this.resize = this.resize.bind(this); this.ro = new ResizeObserver(this.resize); this.ro.observe(canvas); gsap.ticker.add(this.tick); }
  resize() {
    const w = this.c.clientWidth, h = this.c.clientHeight; if (!w) return; const r = Math.min(devicePixelRatio || 1, 1.5); this.c.width = Math.round(w * r); this.c.height = Math.round(h * r);
    const set = this.sets(w, h); if (set.dir !== this.set?.dir) this.use(set); this.last = null; this.dirty = true;
  }
  use(set) {
    this.drop(); this.set = set; this.n = set.n; this.blobs = Array(set.n); this.bmp = new Map(); this.busy = new Set(); this.loading = 0; this.decoding = 0; this.speed = 0; this.stride = 1; this.cost = 30;
    const slow = navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType || '');
    this.queue = set.packs.map((step, k) => ({ k, step: step / set.step, tries: 0 })).filter(p => p.step >= (slow ? 4 : 1)); this.gen = (this.gen || 0) + 1; this.load();
  }
  start() { this.active = true; this.load(); }
  setFar(f) { if (f === this.far) return; this.far = f; if (f) { this.bmp?.forEach(b => b.close()); this.bmp?.clear(); } else { this.load(); this.plan(); this.dirty = true; } }
  // two files at a time, so the 3D bikes never wait behind the film
  load() {
    if (!this.active || !this.queue) return; const gen = this.gen;
    while (this.loading < 2 && this.queue.length && !(this.far && this.queue[0].step < 8)) { const p = this.queue.shift(); this.loading++;
      fetch(this.set.url(p.k), { priority: p.step < 4 ? 'low' : 'auto' }).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(async b => { const m = new DataView(await b.slice(0, 4).arrayBuffer()).getUint32(0, true), h = new Uint32Array(await b.slice(4, 4 + m * 8).arrayBuffer()); if (gen !== this.gen) return; let at = 4 + m * 8; for (let j = 0; j < m; j++) { this.blobs[h[j * 2] / this.set.step] = b.slice(at, at += h[j * 2 + 1]); } })
        .catch(() => { if (gen === this.gen && p.tries++ < 2) this.queue.push(p); }).finally(() => { if (gen !== this.gen) return; this.loading--; this.plan(); this.load(); }); }
  }
  // unpack the pictures just ahead. When the page moves faster than they unpack, take every 2nd, 4th ... so the film keeps an even pace.
  plan() {
    if (this.far || !this.blobs) return; const at = this.pos * (this.n - 1), g = this.stride, f = this.dir, want = [], keep = new Set(); let on = f > 0 ? Math.ceil(at / g) : Math.floor(at / g), back = on - f;
    for (let hop = 0, off = 0; want.length < 14 && hop < 2 * this.n; hop++) { const i = (off === 3 ? back : on) * g; if (off === 3) { back -= f; off = 0; } else { on += f; off++; } if (i >= 0 && i < this.n && this.blobs[i]) { want.push(i); keep.add(i); } } // three ahead, one behind, and so on
    let shown = -1, sd = 1e9; for (const i of this.bmp.keys()) { const d = Math.abs(i - at); if (d < sd) { sd = d; shown = i; } } keep.add(shown);
    for (const [i, b] of this.bmp) if (!keep.has(i)) { b.close(); this.bmp.delete(i); }
    const gen = this.gen; for (const i of want) { if (this.decoding >= 3) break; if (this.bmp.has(i) || this.busy.has(i)) continue; this.busy.add(i); this.decoding++; const t = performance.now();
      createImageBitmap(this.blobs[i]).then(b => { if (gen !== this.gen || this.far) return b.close(); this.cost += (Math.min(400, performance.now() - t) - this.cost) * .15; this.bmp.set(i, b); this.dirty = true; }).catch(() => {}).finally(() => { if (gen !== this.gen) return; this.busy.delete(i); this.decoding--; this.plan(); }); }
  }
  pace(dt, was) { // pictures passed per second, against what this computer can unpack
    const v = Math.abs(this.pos - was) * (this.n - 1) / Math.max(dt, .004); this.speed += (v - this.speed) * (v > this.speed ? .35 : .12); const need = this.speed * this.cost / 1000 / 3 * 1.2, s = need > 4 ? 8 : need > 2 ? 4 : need > 1 ? 2 : 1; if (s !== this.stride) { this.stride = s; this.plan(); }
  }
  set progress(p) { if (p === this.goal) return; this.dir = p > this.goal ? 1 : -1; this.goal = p; }
  frame(dt) {
    if (this.far || !this.set) return; const was = this.pos, g = this.goal - this.pos; if (g) { this.pos = !this.touch || Math.abs(g) > .33 || Math.abs(g) < 1e-4 ? this.goal : this.pos + g * ease(13, Math.min(dt, .05)); this.plan(); this.dirty = true; }
    if (g || this.speed > .5) this.pace(dt, was);
    if (!this.dirty) return; this.dirty = false; const at = this.pos * (this.n - 1); let best = -1, bd = 1e9; for (const i of this.bmp.keys()) { const d = Math.abs(i - at); if (d < bd) { bd = d; best = i; } } if (best < 0 || (best === this.last && !this.view)) return; this.last = best; this.draw(this.bmp.get(best));
  }
  draw(b) {
    const W = this.c.width, H = this.c.height, v = this.view?.(this.pos, W, H, b.width / b.height), x = this.x; this.c.dataset.on = 1;
    if (!v) { const s = Math.max(W / b.width, H / b.height), w = b.width * s, h = b.height * s; x.drawImage(b, (W - w) / 2, (H - h) / 2, w, h); return; }
    const h = v.w / (b.width / b.height), y = (H - h) / 2, sx = Math.max(0, Math.min(v.w - W, v.focus * v.w - W / 2)); x.drawImage(b, -sx, y, v.w, h);
    if (y > 0) { x.drawImage(b, 0, 0, b.width, 2, -sx, 0, v.w, y + 1); x.drawImage(b, 0, b.height - 2, b.width, 2, -sx, y + h - 1, v.w, y + 2); for (const [a, c] of [[0, y], [H, H - y]]) { const g = x.createLinearGradient(0, a, 0, c); g.addColorStop(0, 'rgba(5,6,7,.92)'); g.addColorStop(1, 'rgba(5,6,7,0)'); x.fillStyle = g; x.fillRect(0, Math.min(a, c), W, y); } }
  }
  drop() { this.gen = (this.gen || 0) + 1; this.bmp?.forEach(b => b.close()); this.bmp?.clear(); }
  destroy() { this.drop(); gsap.ticker.remove(this.tick); this.ro.disconnect(); }
}
const name = k => String(k).padStart(2, '0');
export const filmSets = (k, tall) => (w, h) => { const up = h > w, phone = Math.min(w, h) < 600; const mk = (dir, n, step = 1) => ({ dir: dir + step, n, step, packs: PACKS[`${k}/${dir}`].filter(s => s >= step), url: i => `/film/${k}/${dir}/p${name(i)}.bin?v=6` }); return phone ? (up && tall ? mk('tall', 150) : mk('small', 150)) : w <= 1100 ? mk('full', 150, 2) : mk('full', 300); };
