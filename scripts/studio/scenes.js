import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeBike } from './bike.js'; import { loadReal, REAL } from './real.js';
export const url = (c, type = 'image/webp', q = .82) => c.toDataURL(type, q);
let R;
export function renderer(w, h) {
  if (!R) { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; document.body.append(R.domElement); }
  R.setPixelRatio(1); R.setSize(w, h); return R;
}
let envTex; export const env = () => envTex ??= new THREE.PMREMGenerator(renderer(64, 64)).fromScene(new RoomEnvironment(), .03).texture;
// three-quarter camera that every cut-out shares
export function shootCamera(aspect) { const c = new THREE.PerspectiveCamera(20, aspect, .1, 50); const a = .62; c.position.set(.74 + Math.sin(a) * 5.4, 1.35, Math.cos(a) * 5.4); c.lookAt(.72, .56, 0); c.updateMatrixWorld(); return c; }
function studioScene(bike) {
  const s = new THREE.Scene(); s.environment = env(); s.environmentIntensity = .7; s.add(bike);
  const k = new THREE.DirectionalLight(0xffffff, 2.1); k.position.set(2.5, 5, 4); k.castShadow = true; k.shadow.mapSize.set(4096, 4096); Object.assign(k.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5 }); k.shadow.bias = -.0004; k.shadow.normalBias = .01; k.shadow.radius = 5; k.target.position.set(.7, .5, 0); s.add(k, k.target);
  const f = new THREE.DirectionalLight(0xffffff, .9); f.position.set(-4, 2, 3); s.add(f); const r = new THREE.DirectionalLight(0xffffff, 1.6); r.position.set(3, 3, -5); s.add(r); return s;
}
window.studioScene = studioScene; window.loadReal = async k => { const R = await loadReal(k, renderer(64, 64)); return { front: R.front, fr: R.fr, rr: R.rr, k: R.k, gone: R.gone }; }; window.REAL = REAL;
// views from all sides for checking: az, height, and an optional close-up [x, y, width]
window.turn = (key, az, up = .25, close, W = 900) => { const b = makeBike(key), s = studioScene(b), r = renderer(W, W * .7); s.background = new THREE.Color(0xececec); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .82; const [cx, cy, cw] = close ?? [b.userData.wb / 2, .6, 2.35], c = new THREE.PerspectiveCamera(16, 1 / .7, .1, 50), d = cw / 2 / Math.tan(8 * Math.PI / 180) * .7; c.position.set(cx + Math.sin(az) * d, cy + up * d * .5, Math.cos(az) * d); c.lookAt(cx, cy, 0); r.render(s, c); return r.domElement.toDataURL('image/webp', .92); };
window.shootBike = (key, W = 1000) => {
  const bike = makeBike(key); bike.getObjectByName('stand').visible = false; const cam = shootCamera(1); const scene = studioScene(bike); bike.updateMatrixWorld(true);
  // frame the bike tightly
  const box = { x0: 1, x1: -1, y0: 1, y1: -1 }, v = new THREE.Vector3();
  bike.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(cam); box.x0 = Math.min(box.x0, v.x); box.x1 = Math.max(box.x1, v.x); box.y0 = Math.min(box.y0, v.y); box.y1 = Math.max(box.y1, v.y); } });
  const pad = .015, bw = (box.x1 - box.x0) * (1 + 2 * pad), bh = (box.y1 - box.y0) * (1 + 2 * pad), H = Math.round(W * bh / bw / 2) * 2, S = 2000;
  const full = W / (bw / 2), ox = (box.x0 - (box.x1 - box.x0) * pad + 1) / 2 * full, oy = (1 - box.y1 - (box.y1 - box.y0) * pad) / 2 * full; cam.setViewOffset(full, full, ox, oy, W, H); cam.updateProjectionMatrix();
  const r = renderer(W, H); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .82; r.setClearColor(0, 0);
  const big = document.createElement('canvas'); big.width = W; big.height = H; const c2 = big.getContext('2d', { willReadFrequently: true });
  const shot = () => { r.setPixelRatio(2); r.render(scene, cam); c2.clearRect(0, 0, W, H); c2.imageSmoothingQuality = 'high'; c2.drawImage(r.domElement, 0, 0, W, H); r.setPixelRatio(1); };
  c2.filter = 'saturate(1.3)'; shot(); c2.filter = 'none'; const photo = url(big, 'image/webp', .9), png = url(big, 'image/png'); const alpha = c2.getImageData(0, 0, W, H).data;
  // normals in view space + linear depth
  const near = 4.2, far = 6.6;
  const nm = new THREE.ShaderMaterial({ side: 2, vertexShader: 'varying vec3 n;varying float d;void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec3 n;varying float d;void main(){vec3 m=normalize(n);if(m.z<0.)m=-m;gl_FragColor=vec4(m.xy*.5+.5,1.-clamp((d-${near.toFixed(2)})/${(far - near).toFixed(2)},0.,1.),1.);}` });
  scene.overrideMaterial = nm; r.toneMapping = THREE.NoToneMapping; const glass = []; bike.traverse(o => { if ((o.name === 'glass' || o.name === 'decal')) { glass.push(o); o.visible = false; } }); shot(); scene.overrideMaterial = null; const map = c2.getImageData(0, 0, W, H), D = map.data;
  // depth: smooth inside the body, spread past the silhouette
  const n = W * H, val = new Float32Array(n), w = new Float32Array(n); for (let i = 0; i < n; i++) { w[i] = D[i * 4 + 3] > 200 ? 1 : 0; val[i] = D[i * 4 + 2] / 255 * w[i]; }
  const blur = (a, rad) => { const t = new Float32Array(n); for (let pass = 0; pass < 2; pass++) { for (let y = 0; y < H; y++) { let s = 0; for (let x = -rad; x < W + rad; x++) { if (x + rad < W && x + rad >= 0) s += a[y * W + x + rad]; if (x - rad - 1 >= 0 && x - rad - 1 < W) s -= a[y * W + x - rad - 1]; if (x >= 0 && x < W) t[y * W + x] = s; } } for (let x = 0; x < W; x++) { let s = 0; for (let y = -rad; y < H + rad; y++) { if (y + rad < H && y + rad >= 0) s += t[(y + rad) * W + x]; if (y - rad - 1 >= 0 && y - rad - 1 < H) s -= t[(y - rad - 1) * W + x]; if (y >= 0 && y < H) a[y * W + x] = s / ((2 * rad + 1) ** 2); } } } };
  let lo = 1, hi = 0; const v1 = val.slice(), w1 = w.slice(); blur(v1, 14); blur(w1, 14); const v2 = val.slice(), w2 = w.slice(); blur(v2, 90); blur(w2, 90); const out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = w1[i] > .03 ? v1[i] / w1[i] : v2[i] / Math.max(w2[i], 1e-4); out[i] = a; if (w[i]) { lo = Math.min(lo, a); hi = Math.max(hi, a); } }
  for (let i = 0; i < n; i++) { const inn = w[i]; if (!inn) { D[i * 4] = 128; D[i * 4 + 1] = 128; } D[i * 4 + 2] = Math.max(0, Math.min(255, (out[i] - lo) / (hi - lo) * 255)); D[i * 4 + 3] = 255; }
  c2.putImageData(map, 0, 0); const mapUrl = url(big, 'image/webp', .9); glass.forEach(o => o.visible = true);
  // paint mask: panels red, shading green, trim blue
  const keep = {}; const M = bike.userData.mats; bike.traverse(o => { if (o.isMesh) { keep[o.uuid] = o.material; o.material = new THREE.MeshBasicMaterial({ color: o.name === 'panel' ? 0xff0000 : o.name === 'trim' ? 0x0000ff : 0, transparent: o.name === 'glass', opacity: o.name === 'glass' ? .3 : 1 }); } }); shot(); const mk = c2.getImageData(0, 0, W, H), K = mk.data;
  for (let i = 0; i < n; i++) { const l = Math.max(alpha[i * 4], alpha[i * 4 + 1], alpha[i * 4 + 2]); K[i * 4 + 1] = l; K[i * 4 + 3] = 255; } c2.putImageData(mk, 0, 0); const maskUrl = url(big, 'image/webp', .9);
  bike.traverse(o => { if (o.isMesh) o.material = keep[o.uuid]; });
  const pt = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2, (1 - q.y) / 2].map(v => +v.toFixed(4)); }; const u = bike.userData;
  return { photo, png, map: mapUrl, mask: maskUrl, w: W, h: H, rear: pt(new THREE.Vector3(u.rear.x, 0, 0)), front: pt(new THREE.Vector3(u.front.x, 0, 0)), light: pt(u.light) };
};
window.studioRenderer = () => renderer(64, 64);
import './bake.js';
import './films.js';

// flat side picture, 1 pixel = 2 mm, x -.6..2, y 0..1.4; side 1 = the rider's right
window.flat = (key, side = 1) => { const b = makeBike(key), s = new THREE.Scene(), r = renderer(1300, 700); s.background = new THREE.Color(0xdddddd); s.add(b, new THREE.AmbientLight(0xffffff, 3)); r.toneMapping = THREE.NoToneMapping; const c = new THREE.OrthographicCamera(-1.3, 1.3, .7, -.7, .1, 20); c.position.set(.7, .7, side * 6); c.lookAt(.7, .7, 0); r.render(s, c); return r.domElement.toDataURL('image/webp', .95); };
