// Serves the studio page to a headless Chrome that uses the real graphics chip.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { build } from 'esbuild'; import { chromium } from 'playwright-core';
const here = path.dirname(fileURLToPath(import.meta.url)); export const root = path.resolve(here, '../..');
export const reals = () => fs.readdirSync(path.join(here, 'real')).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4));
export async function studio() {
  const out = await build({ entryPoints: [path.join(here, 'scenes.js')], bundle: true, write: false, format: 'iife', loader: { '.json': 'json', '.webp': 'dataurl' }, logLevel: 'error' });
  const files = { '/': ['text/html', fs.readFileSync(path.join(here, 'page.html'))], '/bundle.js': ['text/javascript', out.outputFiles[0].contents], '/font.ttf': ['font/ttf', fs.readFileSync(path.join(root, '.saira.ttf'))] };
  const srv = http.createServer((q, r) => { const glb = /^\/real\/(\w+)\.glb$/.exec(q.url); if (glb) { const at = path.join(here, 'real', glb[1] + '.glb'); r.writeHead(200, { 'content-type': 'model/gltf-binary' }); return fs.createReadStream(at).pipe(r); } const f = files[q.url]; if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f[0] }); r.end(f[1]); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const open = async (keys = reals()) => { const p = await browser.newPage(); p.on('console', m => { if (/CONTEXT_LOST|OUT_OF_MEMORY/.test(m.text())) { console.log('[page] graphics memory ran out: stopped, run it again'); process.exit(1); } /error|warn/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log('[page]', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('[pageerror]', e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.evaluate(() => Promise.all([document.fonts.load('900 40px Saira'), document.fonts.load('600 40px Saira'), window.ready])); await p.evaluate(async k => { for (const x of k) await window.loadReal(x); }, keys); return p; };
  return { open, close: async () => { await browser.close(); srv.closeAllConnections(); srv.close(); } };
}
export const save = (file, dataUrl) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64')); };
