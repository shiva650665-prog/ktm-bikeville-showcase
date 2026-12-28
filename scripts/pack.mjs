// npm run pack   Puts the film pictures into a few big files (public/film/*/*/p00.bin ...), rough steps first, so the page asks for about 20 files and not 300.
// The big pictures go in as JPEG: a browser unpacks those twice as fast as WebP, which keeps the scroll smooth on small laptops.
// Run it after a film was rendered again, and raise ?v= in lib/film.js.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process';
const root = new URL('../public/film/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), list = {};
for (const film of fs.readdirSync(root)) for (const size of fs.readdirSync(path.join(root, film))) {
  const dir = path.join(root, film, size), pics = fs.readdirSync(dir).filter(f => /^\d{3}\.webp$/.test(f)).sort(), n = pics.length, seen = new Set(), packs = [], big = size === 'full', tmp = big && fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  if (big) execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(dir, '%03d.webp'), '-q:v', '5', '-pix_fmt', 'yuvj420p', '-start_number', '0', path.join(tmp, '%03d.jpg')]);
  for (const f of fs.readdirSync(dir)) if (/^p\d\d\.bin$/.test(f)) fs.unlinkSync(path.join(dir, f));
  for (const step of n > 200 ? [32, 16, 8, 4, 2, 1] : [16, 8, 4, 2, 1]) { const at = []; for (let i = 0; i < n; i += step) if (!seen.has(i)) { seen.add(i); at.push(i); }
    for (let k = 0; k < at.length; k += 20) { const part = at.slice(k, k + 20), data = part.map(i => fs.readFileSync(big ? path.join(tmp, pics[i].replace('webp', 'jpg')) : path.join(dir, pics[i]))), head = new Uint32Array(1 + part.length * 2); head[0] = part.length; part.forEach((i, j) => { head[1 + j * 2] = i; head[2 + j * 2] = data[j].length; }); fs.writeFileSync(path.join(dir, `p${String(packs.length).padStart(2, '0')}.bin`), Buffer.concat([Buffer.from(head.buffer), ...data])); packs.push(step); } }
  if (big) fs.rmSync(tmp, { recursive: true });
  list[`${film}/${size}`] = packs; console.log(film, size, n, 'pictures in', packs.length, 'files');
}
fs.writeFileSync(new URL('../lib/packs.json', import.meta.url), JSON.stringify(list) + '\n'); // the step of every pack, in order
