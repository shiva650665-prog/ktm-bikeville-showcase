// Real bikes: scanned-looking models made from product photos (real/<key>.glb), straightened, repainted and given crisp wheels.
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const REAL = {}; // key -> { geo, map, orm, front, rear, fr, rr }
// turn: degrees that bring the front to +x. cut: half width of the soft wheel; hub: [radius, half width] of the parts around the axle that go too
// f, r: the wheels as measured on the raw model [x, y, radius]
const SET = {
  rc: { turn: 270, wb: 1.347, f: [.3517, -.166, .1487], r: [-.3312, -.1433, .1642], cut: [.066, .086], hub: [[.17, .066], [.15, .088]], grow: [1.04, 1.045] },
  end: { turn: 0, wb: 1.475, f: [.3388, -.1872, .1627], r: [-.3265, -.1829, .1591], cut: [.056, .076], hub: [[.16, .07], [.15, .075]], grow: [1.05, 1.05] },
  duke: { turn: 90, wb: 1.491, f: [.3553, -.1645, .1451], r: [-.339, -.1332, .1613], cut: [.07, .108], hub: [[.18, .072], [.15, .08]], grow: [1.03, 1.05] },
};
const PAINT = {
  rc: 'if(blue>.0){c=mix(c,vec3(.105,.255,.5)*(.72+v*.75),blue);K.y=max(K.y,blue);}float vio=smoothstep(225.,235.,h.x)*smoothstep(320.,305.,h.x)*(1.-blue);c=mix(c,vec3(dot(c,vec3(.33)))*.8,vio*.85);if(on>.5&&p.x>.45&&p.x<.95&&p.y<.52&&K.x+K.y<.2)c*=.62;',
  end: '', duke: '',
};
const QUAD = 'uniform vec2 jit;varying vec2 u;varying vec3 p,m;void main(){u=uv;p=position;m=normal;gl_Position=vec4(uv*2.-1.+jit,0.,1.);}';
const frag = key => `uniform sampler2D t,o,art;uniform vec4 ar;uniform float on,mode;varying vec2 u;varying vec3 p,m;
vec3 hsv(vec3 c){float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b)),d=a-b,h=0.;if(d>1e-4){if(a==c.r)h=mod((c.g-c.b)/d,6.);else if(a==c.g)h=(c.b-c.r)/d+2.;else h=(c.r-c.g)/d+4.;}return vec3(h*60.,a>0.?d/a:0.,a);}
void main(){vec3 c=texture2D(t,u).rgb;vec4 q=texture2D(o,u);vec3 h=hsv(c);float s=h.y,v=h.z;vec4 K=vec4(0.);
  // greys: real plastic and rubber is never pure black
  vec3 g=mix(vec3(dot(c,vec3(.33))),c,.8);g=.035+pow(g,vec3(.85))*.965;
  float warm=(1.-smoothstep(42.,55.,h.x))+smoothstep(335.,345.,h.x),orange=clamp(warm,0.,1.)*smoothstep(.45,.72,s)*smoothstep(.22,.45,v),blue=smoothstep(200.,215.,h.x)*(1.-smoothstep(262.,275.,h.x))*smoothstep(.35,.6,s)*smoothstep(.04,.14,v);
  c=mix(g,vec3(1.,.385,.0)*mix(.88,1.03,smoothstep(.3,1.,v))+vec3(0.,.04,.02)*(1.-s),orange);K.x=orange;
  ${PAINT[key]}
  if(on>.5&&normalize(m).z*sign(p.z)>-.03){vec2 a=(p.xy-ar.xy)/ar.zw;if(a.x>0.&&a.x<1.&&a.y>0.&&a.y<1.){vec4 A=texture2D(art,vec2(a.x,1.-(p.z>0.?1.-a.y:2.-a.y)*.5));A.rgb/=max(A.a,.01);float w=A.a*step(ARTZ+FORK,abs(p.z));c=mix(c,A.rgb,w);vec3 H=hsv(A.rgb);float O=step(.6,H.y)*step(H.x,45.);K.x=mix(K.x,O,w);K.y=mix(K.y,step(.4,H.y)*step(190.,H.x),w);}}
  float white=smoothstep(.62,.8,min(c.r,min(c.g,c.b)));K.z=max(white,max(K.x,K.y)); // painted, so lacquered
  float ro=mix(clamp(q.g,.34,.95),.3,K.z),me=q.b*(1.-K.z);
  gl_FragColor=mode<.5?vec4(c,1.):mode<1.5?vec4(K.z,ro,me,1.):vec4(K.x,ro,max(K.y,0.),1.);}`;
export async function loadReal(key, r) {
  const S = SET[key], g = await new GLTFLoader().loadAsync(`/real/${key}.glb`); let mesh; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) mesh = o; });
  let geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld).rotateY(S.turn * Math.PI / 180); const P = geo.attributes.position;
  const F = S.f, R = S.r;
  // level the ground, put the rear axle at x = 0, scale to the real wheelbase
  const k = S.wb / Math.hypot(F[0] - R[0], F[1] - R[1]), dy = (F[1] - F[2]) - (R[1] - R[2]), a = -Math.atan2(dy, F[0] - R[0]); geo.translate(-R[0], -R[1], 0).rotateZ(a).scale(k, k, k); const rr = R[2] * k, fr = F[2] * k; geo.translate(0, rr, 0); const front = V(F[0] - R[0], F[1] - R[1]).applyAxisAngle(V(0, 0, 1), a).multiplyScalar(k).add(V(0, rr)), rear = V(0, rr);
  // take the soft wheels out
  const ix = geo.index.array, keep = [], gone = [0, 0]; const inWheel = (x, y, z, c, rad, w, hub, grow) => { const d = Math.hypot(x - c.x, y - c.y), q = Math.abs(z); return d < rad * grow && q < w && d > rad * .5 || d < rad * .62 && q < hub[1] || d < hub[0] && q < hub[1]; };
  const tc = document.createElement('canvas'), TW = tc.width = tc.height = 1024, tx = tc.getContext('2d', { willReadFrequently: true }); tx.drawImage(mesh.material.map.image, 0, 0, TW, TW); const td = tx.getImageData(0, 0, TW, TW).data, uv = geo.attributes.uv, pale = i => { const o = ((uv.getY(i) * TW | 0) * TW + (uv.getX(i) * TW | 0)) * 4; return Math.min(td[o], td[o + 1], td[o + 2]) > 95; };
  const disc = (i, x, y, z, c, rad) => { const d = Math.hypot(x - c.x, y - c.y); return d > .045 && d < rad && Math.abs(z) < .125 && pale(ix[i]); };
  for (let i = 0; i < ix.length; i += 3) { let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { x += P.getX(ix[i + j]) / 3; y += P.getY(ix[i + j]) / 3; z += P.getZ(ix[i + j]) / 3; } if (inWheel(x, y, z, front, fr, S.cut[0], S.hub[0], S.grow[0])) { gone[0]++; continue; } if (key === 'end' && Math.abs(z) < .125 && Math.hypot(x - front.x, y - front.y) < .21 && (x > front.x + .035 || y < front.y - .04)) continue; if (disc(i, x, y, z, rear, .16) || disc(i, x, y, z, front, .1)) continue; if (inWheel(x, y, z, rear, rr, S.cut[1], S.hub[1], S.grow[1])) { gone[1]++; continue; } keep.push(ix[i], ix[i + 1], ix[i + 2]); }
  // scraps of tyre that hang in the air: loose pieces that lie wholly beside a wheel, or tiny specks
  { const id = new Map(), at = new Int32Array(P.count); for (let i = 0; i < P.count; i++) { const h = `${Math.round(P.getX(i) * 4000)},${Math.round(P.getY(i) * 4000)},${Math.round(P.getZ(i) * 4000)}`; let q = id.get(h); if (q === undefined) id.set(h, q = i); at[i] = q; } const up = Int32Array.from(at), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < keep.length; i += 3) { const a = root(at[keep[i]]); up[root(at[keep[i + 1]])] = a; up[root(at[keep[i + 2]])] = root(a); }
    const info = new Map(); for (let i = 0; i < keep.length; i++) { const v = keep[i], q = root(at[v]); let o = info.get(q); if (!o) info.set(q, o = { n: 0, f: true, r: true }); o.n++; const x = P.getX(v), y = P.getY(v), z = Math.abs(P.getZ(v)); if (z > S.cut[0] + .012 || Math.hypot(x - front.x, y - front.y) > fr * 1.16) o.f = false; if (z > S.cut[1] + .012 || Math.hypot(x, y - rr) > rr * 1.16) o.r = false; }
    let j = 0; for (let i = 0; i < keep.length; i += 3) { const o = info.get(root(at[keep[i]])); if (o.f || o.r || o.n < 60) { gone[2] = (gone[2] ?? 0) + 1; continue; } keep[j++] = keep[i]; keep[j++] = keep[i + 1]; keep[j++] = keep[i + 2]; } keep.length = j; }
  geo.setIndex(keep); geo.deleteAttribute('tangent');
  // repaint in texture space
  const src = mesh.material.map, orm = mesh.material.roughnessMap, W = Math.min(4096, src.image.width), paint = (await ART[key]?.()) ?? null; src.colorSpace = orm.colorSpace = THREE.NoColorSpace; src.needsUpdate = orm.needsUpdate = true; const U = { t: { value: src }, o: { value: orm }, art: { value: paint?.tex ?? null }, ar: { value: new THREE.Vector4(...(paint?.at ?? [0, 0, 1, 1])) }, on: { value: 0 }, mode: { value: 0 }, jit: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: QUAD, fragmentShader: frag(key).replace('ARTZ', (paint?.z ?? 0).toFixed(3)).replace('FORK', key === 'rc' ? '.05*step(1.13,p.x)*step(p.x,1.34)*step(p.y,.74)' : '0.'), depthTest: false, depthWrite: false, side: 2 }), sc = new THREE.Scene(), full = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat), body = new THREE.Mesh(geo, mat); full.frustumCulled = body.frustumCulled = false; const cam = new THREE.Camera(), rt = new THREE.WebGLRenderTarget(W, W, { depthBuffer: false }), out = [];
  const auto = r.autoClear; r.autoClear = false; for (let m = 0; m < 3; m++) { U.mode.value = m; r.setRenderTarget(rt); U.on.value = 0; sc.clear(); sc.add(full); r.render(sc, cam); if (paint) { U.on.value = 1; sc.clear(); sc.add(body); for (const q of [2.5, 1.2, 0]) for (let i = 0; i < (q ? 8 : 1); i++) { U.jit.value.set(Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)).multiplyScalar(q * 2 / W); r.render(sc, cam); } U.jit.value.set(0, 0); } const px = new Uint8Array(W * W * 4); r.readRenderTargetPixels(rt, 0, 0, W, W, px); const cv = document.createElement('canvas'); cv.width = cv.height = W; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, W), 0, 0); out.push(cv); } r.setRenderTarget(null); r.autoClear = auto; rt.dispose(); src.dispose(); orm.dispose();
  const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  REAL[key] = { geo, front, rear, fr, rr, k, canvas: out, map: T(out[0], true), orm: T(out[1]), gone }; return REAL[key];
}
// Clean graphics drawn in side view, in metres. Upper half of the picture is the right side, lower half the left.
function sheet(x0, y0, w, h, z, draw) {
  const S = 3000, cv = document.createElement('canvas'); cv.width = w * S; cv.height = h * S * 2; const x = cv.getContext('2d');
  for (const side of [0, 1]) { x.setTransform(S, 0, 0, -S, -x0 * S, (y0 + h) * S + side * h * S); const poly = (c, ...p) => { x.fillStyle = c; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.fill(); };
    const text = (t, c, cx, cy, size, slope = 0, line) => { x.save(); x.translate(cx, cy); x.rotate(slope); x.scale(side ? -.001 : .001, -.001); x.transform(1, 0, -.22, 1, 0, 0); x.font = `900 ${size * 1000}px Saira`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (line) { x.strokeStyle = line; x.lineWidth = size * 90; x.strokeText(t, 0, 0); } x.fillStyle = c; x.fillText(t, 0, 0); x.restore(); }; draw(poly, text, x); }
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8; tex.colorSpace = THREE.NoColorSpace; return { tex, at: [x0, y0, w, h], z };
}
const OR = '#ff6000', NAVY = '#1c4686', WHITE = '#eceff2', INK = '#17181b';
const ART = {
  rc: () => sheet(.6, .18, .95, .9, .085, (poly, text) => {
    poly(NAVY, [.68, .81], [.82, .875], [1.0, .905], [1.2, .915], [1.46, .785], [1.47, .755], [1.25, .635], [1.12, .56], [1.075, .5], [1.065, .22], [.97, .185], [.84, .5], [.68, .735]);
    poly(OR, [1.465, .772], [1.1, .858], [.895, .655], [.9, .6], [.955, .5], [.985, .25], [1.055, .25], [1.07, .505], [1.12, .555], [1.25, .635], [1.47, .752]);
    poly(NAVY, [1.0, .763], [1.36, .705], [1.215, .607], [.915, .66]); for (let i = 0; i < 3; i++) { const f = i * .335, g = f + .22, L = t => [1.0 - .085 * t - .008, .758 - .098 * t], R = t => [1.345 - .13 * t, .7 - .092 * t]; poly(WHITE, L(f), R(f), R(g), L(g)); }
    text('390', NAVY, 1.0, .574, .05, -.12); text('RC', WHITE, .805, .775, .135, -.02, NAVY);
    poly(NAVY, [.8, 1.035], [.93, 1.01], [.955, .945], [.8, .94]); text('KTM', OR, .875, .985, .042, -.18); }),
  end: () => sheet(.6, .7, .65, .35, .07, (poly, text) => {
    poly('#26282b', [.655, 1.0], [.98, 1.0], [.985, .94], [.8, .895], [.735, .905], [.655, .965]); poly(OR, [.665, .955], [.84, .955], [.97, .915], [1.0, .985], [1.17, .952], [1.1, .85], [.95, .815], [.93, .86], [.8, .9], [.72, .92], [.655, .915]); poly('#26282b', [.75, .985], [.905, .965], [.82, .945], [.965, .928], [.8, .925], [.87, .943], [.72, .968]);
    poly(WHITE, [.93, .9], [1.02, .893], [1.0, .905], [1.1, .872], [1.03, .858], [1.05, .872], [.94, .882]); text('KTM', INK, 1.075, .935, .036, -.1); text('ENDURO R', INK, 1.005, .84, .021, -.04); }),
};
export function skin(R) { return Object.assign(new THREE.MeshPhysicalMaterial({ map: R.map, roughnessMap: R.orm, metalnessMap: R.orm, roughness: 1, metalness: 1, clearcoat: 1, clearcoatMap: R.orm, clearcoatRoughness: .08, side: 2 }), { name: 'skin' }); }
