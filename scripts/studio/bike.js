// A motorcycle built from code. Forward is +x, up is +y, the rider's right is +z. Units are metres.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { BODY, sculptor } from './body.js'; import { REAL, skin } from './real.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
const tess = new TessellateModifier(.07, 5);
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;

const M = (color, rough, metal, extra = {}) => Object.assign(new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, ...extra }), {});
export function materials(p) {
  const m = {
    paint: M(p.paint, .3, .05, { clearcoat: 1, clearcoatRoughness: .08 }),
    panel: M(p.panel, .34, .05, { clearcoat: .9, clearcoatRoughness: .12 }),
    trim: M(p.trim, .4, .05, { clearcoat: .6 }),
    frame: M(p.frame, .38, .15, { clearcoat: .7 }),
    rim: M(p.rim, .35, .5, { clearcoat: .5 }),
    tyre: M(0x17181a, .82, 0), seat: M(p.seat ?? 0x1b1c1f, .78, 0), black: M(0x1c1d20, .5, .25), plastic: M(0x232427, .62, .05),
    engine: M(0x3b3d41, .42, .75), alu: M(0xb9bcc0, .3, .95), steel: M(0xd9d6cf, .22, 1), pipe: M(0xc3b299, .24, 1),
    gold: M(p.fork ?? 0x26282c, .3, .85), disc: M(0xc9ccd0, .28, 1), red: M(0xb3140f, .35, .1),
    glass: M(0xbfc6cc, .06, 0, { transparent: true, opacity: .38, side: 2, depthWrite: false }),
    lens: M(0x8d959c, .08, .6, { clearcoat: 1 }), light: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.1 }),
    gloss: M(0x101114, .16, .1, { clearcoat: 1, clearcoatRoughness: .05 }), cream: M(0xd9d3bd, .5, 0), num: M(0xffffff, .4, 0), dark: M(0x141518, .4, 0),
    groove: M(0x070708, .95, 0), amber: M(0xff8a00, .3, 0, { emissive: 0x7a3300 }), badge: M(0xff6600, .4, 0),
  };
  for (const k in m) m[k].name = k; for (const k of ['paint', 'panel', 'trim', 'plastic', 'gloss']) m[k].side = 2;
  return m;
}

/* ---- shape helpers ---- */
function catmull(rows, t) { // rows of equal-length numbers
  const n = rows.length - 1, f = Math.min(t * n, n - 1e-6), i = Math.floor(f), u = f - i;
  const g = k => rows[Math.max(0, Math.min(n, k))];
  return g(i).map((_, c) => { const a = g(i - 1)[c], b = g(i)[c], d = g(i + 1)[c], e = g(i + 2)[c];
    return .5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u); });
}
// stations: [x, yBottom, yTop, halfWidth, squareness 2..6, yWidest 0..1]
function loft(st, nx = 40, nr = 36) {
  const pos = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const [x, y0, y1, w, q, wy] = catmull(st, i / nx), my = lerp(y0, y1, wy);
    for (let j = 0; j <= nr; j++) {
      const a = j / nr * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / Math.max(1.6, q);
      const zz = Math.sign(c) * Math.pow(Math.abs(c), e) * Math.max(w, .001), yy = Math.sign(s) * Math.pow(Math.abs(s), e);
      pos.push(x, yy > 0 ? my + yy * (y1 - my) : my + yy * (my - y0), zz);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j, b = a + nr + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  for (const [e, flip] of [[0, 0], [nx, 1]]) { // caps
    const base = pos.length / 3, off = e * (nr + 1); let cx = 0, cy = 0;
    for (let j = 0; j < nr; j++) { cx += pos[(off + j) * 3]; cy += pos[(off + j) * 3 + 1]; }
    pos.push(cx / nr, cy / nr, 0);
    for (let j = 0; j < nr; j++) flip ? idx.push(base, off + j, off + j + 1) : idx.push(base, off + j + 1, off + j);
  }
  // the skin must face outward whichever way the stations run
  for (const [from, to] of [[0, nx * nr * 6], [nx * nr * 6, idx.length]]) { let vol = 0; const mx = (st[0][0] + st.at(-1)[0]) / 2, my = (st[0][1] + st[0][2]) / 2, a = V(0, 0), b = V(0, 0), c = V(0, 0); for (let i = from; i < to; i += 3) { [a, b, c].forEach((v, k) => v.set(pos[idx[i + k] * 3] - mx, pos[idx[i + k] * 3 + 1] - my, pos[idx[i + k] * 3 + 2])); vol += a.dot(b.cross(c)); } if (vol < 0) for (let i = from; i < to; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a flat panel with rounded corners, extruded; bow pushes its middle outward, flare leans it with x
function plate(pts, z, th = .012, { bow = 0, flare = 0, tilt = 0, round = .02, bevel = .005, on = null } = {}) {
  const s = new THREE.Shape(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = V(...pts[i]), a = V(...pts[(i + n - 1) % n]), b = V(...pts[(i + 1) % n]);
    const r1 = Math.min(round, p.distanceTo(a) * .45), r2 = Math.min(round, p.distanceTo(b) * .45);
    const s1 = p.clone().lerp(a, r1 / p.distanceTo(a)), s2 = p.clone().lerp(b, r2 / p.distanceTo(b));
    i ? s.lineTo(s1.x, s1.y) : s.moveTo(s1.x, s1.y); s.quadraticCurveTo(p.x, p.y, s2.x, s2.y);
  }
  s.closePath();
  let g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 5 });
  if (bow || on) g = tess.modify(g);
  g.computeBoundingBox(); const bb = g.boundingBox; if (on) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = (P.getX(i) - on.cx) / on.hx, v = (P.getY(i) - on.cy) / on.hy; P.setZ(i, P.getZ(i) * Math.sign(on.z) + on.z + on.bow * (1 - v * v) + on.flare * u); } return toCreasedNormals(g, .7); }
  const cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, hx = (bb.max.x - bb.min.x) / 2, hy = (bb.max.y - bb.min.y) / 2;
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const u = (P.getX(i) - cx) / hx, v = (P.getY(i) - cy) / hy; P.setZ(i, P.getZ(i) + z + bow * (1 - v * v) + flare * u + tilt * v); }
  return bow ? toCreasedNormals(g, .7) : (g.computeVertexNormals(), g);
}
const mirrorZ = g => { const m = g.clone().applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1)); const ix = m.index; if (ix) { const a = ix.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } } else for (const k in m.attributes) { const at = m.attributes[k], s = at.itemSize, a = at.array; for (let i = 0; i < a.length; i += 3 * s) for (let c = 0; c < s; c++) { const t = a[i + c]; a[i + c] = a[i + s + c]; a[i + s + c] = t; } } m.computeVertexNormals(); return m; };
function tube(pts, r, seg = 0) {
  const c = pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .5);
  return new THREE.TubeGeometry(c, seg || (pts.length === 2 ? 1 : pts.length * 9), r, 14, false);
}
function cyl(a, b, r1, r2 = r1, seg = 24) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r1, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; }
const box = (x, y, z, w, h, d, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateZ(rz); g.translate(x, y, z); return g; };
const drum = (x, y, z, r, d, seg = 32) => { const g = new THREE.CylinderGeometry(r, r, d, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
// curved mudguard hugging a wheel
function fender(cx, cy, r0, r1, a0, a1, w0, w1, arch = .03) {
  const pos = [], idx = [], nx = 28, nz = 12;
  for (let k = 0; k < 2; k++) for (let i = 0; i <= nx; i++) { const t = i / nx, a = lerp(a0, a1, t), r = lerp(r0, r1, t), w = lerp(w0, w1, t) * Math.min(1, Math.sqrt(Math.min(t, 1 - t) * 9) + .35);
    for (let j = 0; j <= nz; j++) { const v = j / nz * 2 - 1, rr = r - arch * v * v * 1.3 - k * .007; pos.push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, v * w); } }
  const N = (nx + 1) * (nz + 1);
  for (let k = 0; k < 2; k++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = k * N + i * (nz + 1) + j, b = a + nz + 1; const f = (a1 < a0) !== !!k; f ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

class Kit { // collects geometry by named part and material, then merges it
  constructor(mats) { this.m = mats; this.parts = {}; }
  add(part, mat, ...geos) { const p = this.parts[part] ??= {}; (p[mat] ??= []).push(...geos); return this; }
  both(part, mat, g) { return this.add(part, mat, g, mirrorZ(g)); }
  build() {
    const root = new THREE.Group();
    for (const [name, byMat] of Object.entries(this.parts)) {
      const g = new THREE.Group(); g.name = name;
      for (const [mat, list] of Object.entries(byMat)) {
        const clean = list.map(x => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (k !== 'position' && k !== 'normal') y.deleteAttribute(k); return y; });
        const mesh = new THREE.Mesh(mergeGeometries(clean), this.m[mat]); mesh.castShadow = mat !== 'glass'; mesh.receiveShadow = true; mesh.name = mat; g.add(mesh);
      }
      root.add(g);
    }
    return root;
  }
}

function wheel(kit, part, r, w, rimR, { knobby, spokes, discR, discSides }) {
  const prof = []; const n = 14, side = r - rimR;
  prof.push(new THREE.Vector2(rimR - .004, -w * .36));
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n, e = knobby ? .55 : .8; prof.push(new THREE.Vector2(rimR + side * (.18 + .82 * Math.pow(Math.cos(a), e)), Math.sin(a) * w / 2)); }
  prof.push(new THREE.Vector2(rimR - .004, w * .36));
  const tyre = new THREE.LatheGeometry(prof, 72); tyre.rotateX(Math.PI / 2); kit.add(part, 'tyre', tyre);
  if (knobby) { const N = 44; for (let i = 0; i < N; i++) for (let j = -2; j <= 2; j++) { if ((i + j) % 2 && Math.abs(j) < 2) continue; const a = (i + (j % 2 ? .5 : 0)) / N * Math.PI * 2, off = Math.abs(j) / 2; const g = new THREE.BoxGeometry(.03, .022, w * .19); g.rotateX(-j * .3); g.translate(0, r - .002 - off * off * .022, j * w * .225); g.rotateZ(a); kit.add(part, 'tyre', g); } }
  else for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / 22 * Math.PI * 2; const g = new THREE.BoxGeometry(.005, .004, w * .42); g.rotateY(s * .55); g.rotateX(s * .42); g.translate(0, r - .0155, s * w * .25); g.rotateZ(a); kit.add(part, 'black', g); }
  const rp = [[-.42, .012], [-.42, -.014], [-.2, -.03], [0, -.034], [.2, -.03], [.42, -.014], [.42, .012]].map(([a, b]) => new THREE.Vector2(rimR + b, a * w));
  const rim = new THREE.LatheGeometry([...rp, ...rp.slice().reverse().map(p => new THREE.Vector2(p.x + .006, p.y)), rp[0]], 72); rim.rotateX(Math.PI / 2); kit.add(part, 'rim', rim);
  kit.add(part, 'black', drum(0, 0, 0, .042, w * .95)).add(part, 'alu', drum(0, 0, 0, .017, w * 1.7), drum(0, 0, w * .86, .026, .02, 6));
  if (spokes === 'wire') for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, s = i % 2 ? 1 : -1, b = a + (i % 4 < 2 ? .32 : -.32); kit.add(part, 'steel', cyl(V(Math.cos(b) * .042, Math.sin(b) * .042, s * w * .34), V(Math.cos(a) * (rimR - .03), Math.sin(a) * (rimR - .03), s * .008), .0022, .0022, 6)); }
  else for (let i = 0; i < spokes; i++) for (const d of [-1, 1]) { const a = i / spokes * Math.PI * 2; const sh = new THREE.Shape(); sh.moveTo(.03, -.02); sh.lineTo(rimR - .02, d * .05 - .012); sh.lineTo(rimR - .02, d * .05 + .012); sh.lineTo(.03, .02); const g = new THREE.ExtrudeGeometry(sh, { depth: .026, bevelEnabled: true, bevelSize: .004, bevelThickness: .008, bevelSegments: 1 }); g.translate(0, 0, -.013); g.rotateZ(a); kit.add(part, 'rim', g); }
  for (const s of discSides) { const z = s * w * .62, sh = new THREE.Shape(), lite = globalThis.LITE, ring = (p, q) => { const n = lite ? 8 : 1; for (let i = 0; i < n; i++) p.absarc(0, 0, q, i / n * Math.PI * 2, (i + 1) / n * Math.PI * 2); }; ring(sh, discR); const h = new THREE.Path(); ring(h, discR * .72); sh.holes.push(h);
    for (let i = 0; i < 30; i++) for (const q of [.79, .87, .94]) { const a = (i + q * 7) / 30 * Math.PI * 2, hh = new THREE.Path(); hh.absarc(Math.cos(a) * discR * q, Math.sin(a) * discR * q, .0042, 0, Math.PI * 2); sh.holes.push(hh); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: .005, bevelEnabled: false, curveSegments: lite ? 7 : 36 }); g.translate(0, 0, z - .0025); kit.add(part, 'disc', g);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; kit.add(part, 'black', cyl(V(Math.cos(a) * .035, Math.sin(a) * .035, z), V(Math.cos(a + .25) * discR * .76, Math.sin(a + .25) * discR * .76, z), .006)); } }
}

/* ---- the five bikes ---- */
const OR = 0xff6a00, BK = 0x1e2024, WH = 0xf1f0ec, BL = 0x1553b0, NV = 0x173f86;
export const SPECS = {
  adv:   { kind: 'adv', paint: OR, panel: OR, trim: BK, frame: OR, rim: 0x1b1c1f, wb: 1.56, fr: .335, rr: .325, fw: .125, rw: .172, frim: .245, rrim: .225, lift: .05, spokes: 5 },
  duke:  { kind: 'naked', paint: OR, panel: OR, trim: WH, frame: OR, rim: 0x1b1c1f, wb: 1.49, fr: .3, rr: .315, fw: .122, rw: .198, frim: .216, rrim: .216, lift: 0, spokes: 5 },
  exc:   { kind: 'enduro', paint: OR, panel: WH, trim: BL, frame: OR, rim: 0x1b1c1f, wb: 1.485, fr: .352, rr: .34, fw: .098, rw: .138, frim: .272, rrim: .238, lift: .13, spokes: 'wire', knobby: true, seat: 0x2a6fc4, fork: 0xc9ccd0 },
  end:   { kind: 'enduro', paint: OR, panel: OR, trim: WH, frame: OR, rim: 0x1b1c1f, wb: 1.475, fr: .345, rr: .33, fw: .1, rw: .14, frim: .265, rrim: .23, lift: .09, spokes: 'wire', knobby: true, mirrors: true, road: true },
  rc:    { kind: 'small', paint: OR, panel: NV, trim: WH, frame: OR, rim: 0x1b1c1f, wb: 1.36, fr: .3, rr: .305, fw: .112, rw: .152, frim: .216, rrim: .216, lift: -.01, spokes: 5 },
};

// cast wheel for the real bikes: ribbed tyre with cut grooves, five split spokes, floating discs
function castWheel(kit, part, r, w, rimR, { discR, discSides }) {
  const side = r - rimR, prof = [[rimR - .006, -w * .34], [rimR + .004, -w * .4]]; for (let i = 0; i <= 36; i++) { const a = -Math.PI / 2 + Math.PI * i / 36, c = Math.cos(a), rib = Math.abs(Math.abs(i - 18) - 15) < .6 ? .0016 : Math.abs(Math.abs(i - 18) - 12) < .6 ? -.0012 : 0; prof.push([rimR + side * (.2 + .8 * Math.pow(c, .72)) + rib, Math.sin(a) * w / 2]); } prof.push([rimR + .004, w * .4], [rimR - .006, w * .34]);
  const tyre = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), globalThis.LITE ? 72 : 128); tyre.rotateX(Math.PI / 2); kit.add(part, 'tyre', tyre);
  const at = (q, h) => { const a = Math.asin(Math.max(-1, Math.min(1, q * 2))), R = rimR + side * (.2 + .8 * Math.pow(Math.cos(a), .72)) + h; return [R, q * w]; }; // grooves follow the tread
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { const n = 9, pos = [], id = [], a0 = (i + (s > 0 ? .5 : 0)) / 26 * Math.PI * 2; for (let j = 0; j <= n; j++) { const t = j / n, q = s * (.05 + t * .33), wd = .0036 * Math.sin(Math.PI * Math.min(1, .15 + t * .8)) + .0008, da = .11 * t * t + .02 * t; for (const e of [-1, 1]) { const [R, z] = at(q, .0006), a = a0 + da + e * wd / r; pos.push(Math.cos(a) * R, Math.sin(a) * R, z); } if (j < n) { const o = j * 2; id.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(id); g.computeVertexNormals(); const N = g.attributes.normal, P = g.attributes.position; for (let j = 0; j < N.count; j++) { const l = Math.hypot(P.getX(j), P.getY(j)); N.setXYZ(j, P.getX(j) / l, P.getY(j) / l, 0); } kit.add(part, 'groove', g); }
  const rp = [[-.42, .012], [-.42, -.012], [-.36, -.017], [-.2, -.03], [0, -.034], [.2, -.03], [.36, -.017], [.42, -.012], [.42, .012]].map(([a, b]) => new THREE.Vector2(rimR + b, a * w)), rim = new THREE.LatheGeometry([...rp, ...rp.slice().reverse().map(p => new THREE.Vector2(p.x + .006, p.y)), rp[0]], globalThis.LITE ? 72 : 128); rim.rotateX(Math.PI / 2); kit.add(part, 'rim', rim);
  for (let i = 0; i < 5; i++) { const sh = new THREE.Shape(), R = rimR - .022, m = R * .5; sh.moveTo(.03, -.024); sh.bezierCurveTo(.07, -.013, m * .8, -.013, m, -.016); sh.bezierCurveTo(m * 1.25, -.024, R * .85, -.05, R, -.062); sh.lineTo(R + .004, -.041); sh.bezierCurveTo(R * .9, -.033, R * .75, -.014, R * .68, 0); sh.bezierCurveTo(R * .75, .014, R * .9, .033, R + .004, .041); sh.lineTo(R, .062); sh.bezierCurveTo(R * .85, .05, m * 1.25, .024, m, .016); sh.bezierCurveTo(m * .8, .013, .07, .013, .03, .024);
    const g = toCreasedNormals(new THREE.ExtrudeGeometry(sh, { depth: .018, bevelEnabled: true, bevelSize: .005, bevelThickness: .01, bevelSegments: globalThis.LITE ? 1 : 3, curveSegments: globalThis.LITE ? 4 : 10 }), .7); g.translate(0, 0, -.009); g.rotateZ(i / 5 * Math.PI * 2 + .3); kit.add(part, 'rim', g); }
  kit.add(part, 'rim', drum(0, 0, 0, .05, w * .5)).add(part, 'black', drum(0, 0, 0, .036, w * .9)).add(part, 'alu', drum(0, 0, 0, .014, w * 1.2));
  for (const s of discSides) { const z = s * w * .5, sh = new THREE.Shape(), n = 10, wave = (p, q, k, b) => { for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, R = q + Math.cos(a * n) * k; i ? p.lineTo(Math.cos(a) * R, Math.sin(a) * R) : p.moveTo(R, 0); } }; wave(sh, discR, .0025); const h = new THREE.Path(); wave(h, discR * .74, .0025); sh.holes.push(h);
    for (let i = 0; i < 30; i++) for (const q of [.81, .87, .93]) { const a = (i + q * 9) / 30 * Math.PI * 2, hh = new THREE.Path(); hh.absarc(Math.cos(a) * discR * q, Math.sin(a) * discR * q, .0038, 0, Math.PI * 2); sh.holes.push(hh); } const g = new THREE.ExtrudeGeometry(sh, { depth: .005, bevelEnabled: false, curveSegments: globalThis.LITE ? 5 : 16 }); g.translate(0, 0, z - .0025); kit.add(part, 'disc', g);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; kit.add(part, 'black', cyl(V(Math.cos(a) * .034, Math.sin(a) * .034, z), V(Math.cos(a + .22) * discR * .76, Math.sin(a + .22) * discR * .76, z), .0042)); kit.add(part, 'alu', drum(Math.cos(a + .22) * discR * .765, Math.sin(a + .22) * discR * .765, z, .0065, .009, 8)); } }
}
// a real model with crisp wheels; the places riders hold and sit on come from the same photos
const SEATS = { rc: { seat: [.3, .86], bar: [1.07, .97], peg: [.4, .42], light: [1.46, .86] }, end: { seat: [.42, .93], bar: [1.0, 1.21], peg: [.5, .4], light: [1.25, 1.1] }, duke: { seat: [.4, .86], bar: [1.17, 1.02], peg: [.42, .42], light: [1.42, .9] } };
// the Super Duke R taken apart for the engineering film: every triangle goes to the part it belongs to
function parts(R) {
  const g = R.geo, P = g.attributes.position, U = g.attributes.uv, I = g.index.array, W = 1024, c = document.createElement('canvas'); c.width = c.height = W; const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(R.canvas[2], 0, 0, W, W); const D = cx.getImageData(0, 0, W, W).data, F = R.front, out = {};
  const side = [[.12, .99], [.25, .83], [.44, .7], [.62, .735], [.97, .755], [1.12, .62], [1.32, .55], [1.3, .8], [1.05, .915], [.86, .905], [.7, .9], [.5, .8], [.3, .86]], inside = (x, y) => { let r = false; for (let i = 0, j = side.length - 1; i < side.length; j = i++) { const [a, b] = side[i], [c, d] = side[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
  const pick = (x, y, z, o) => { const a = Math.abs(z), t = (y - F.y) / .72, fx = F.x - .36 * t, fork = Math.abs(x - fx) < .085 && y < 1.03, d = Math.hypot(x - F.x, y - F.y);
    if (y > 1.0 && x > 1.0) return 'bars'; if (x > 1.27 && y > .7 && a < .16 && x > fx + .07) return 'headlight'; if (x > fx + .05 && y < .72 && x > 1.35 || d > .3 && d < .4 && x > 1.4 && y > .5) return 'fender'; if (a > .055 && inside(x, y) && (o || Math.abs(x - fx) > .05)) return 'fairing'; if (fork && x > 1.1) return 'fork';
    if (z > .1 && (x < .5 && y < .62 && y > .12 && x > -.02 && y < .66 - x * .55 || x < .62 && x > .3 && y < .36)) return 'exhaust'; if (z > .03 && y < .32 && x > .5 && x < 1.2) return 'exhaust'; if (x < .2 && y > .78) return 'tail'; if (x < .4 && y < .66) return 'swingarm'; if (y > .78 && x < .6) return 'seat'; if (y > .8) return 'tank'; if (o) return 'frame'; return 'engine'; };
  const N = I.length / 3, tag = new Array(N), ids = new Map(), w = new Uint32Array(P.count), at = [];
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 5000)},${Math.round(P.getY(i) * 5000)},${Math.round(P.getZ(i) * 5000)}`; if (!ids.has(k)) { ids.set(k, ids.size); at.push([]); } w[i] = ids.get(k); }
  for (let t = 0; t < N; t++) { const i = t * 3, q = [0, 1, 2].map(k => (P.array[I[i] * 3 + k] + P.array[I[i + 1] * 3 + k] + P.array[I[i + 2] * 3 + k]) / 3), v = (Math.min(W - 1, U.getY(I[i]) * W | 0) * W + Math.min(W - 1, U.getX(I[i]) * W | 0)) * 4; tag[t] = pick(...q, D[v] > 110); for (let k = 0; k < 3; k++) at[w[I[i + k]]].push(t); }
  // a small loose scrap joins the part that it touches most
  for (let round = 0; round < 3; round++) { const seen = new Uint8Array(N); for (let t = 0; t < N; t++) { if (seen[t]) continue; const list = [t], near = {}; seen[t] = 1; for (let j = 0; j < list.length; j++) for (let k = 0; k < 3; k++) for (const u of at[w[I[list[j] * 3 + k]]]) if (tag[u] !== tag[t]) near[tag[u]] = (near[tag[u]] || 0) + 1; else if (!seen[u]) { seen[u] = 1; list.push(u); } const to = Object.entries(near).sort((a, b) => b[1] - a[1])[0]; if (to && list.length < 700) for (const u of list) tag[u] = to[0]; } }
  for (let t = 0; t < N; t++) (out[tag[t]] ??= []).push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]);
  return Object.entries(out).map(([n, ix]) => { const used = [...new Set(ix)], to = new Map(used.map((v, i) => [v, i])), h = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k], z = a.itemSize, f = new Float32Array(used.length * z); used.forEach((v, i) => { for (let j = 0; j < z; j++) f[i * z + j] = a.array[v * z + j]; }); h.setAttribute(k, new THREE.BufferAttribute(f, z)); } h.setIndex(ix.map(v => to.get(v))); return [n, h]; });
}
function realBike(key, apart) {
  const R = REAL[key], s = { ...SPECS[key], wb: R.front.x, fr: R.fr, rr: R.rr }, m = materials(s), k = new Kit(m), E = s.kind === 'enduro', q = SEATS[key];
  (E ? wheel : castWheel)(k, 'frontWheel', s.fr, s.fw, s.fr - (E ? .07 : .078), { knobby: s.knobby, spokes: s.spokes, discR: E ? .15 : .16, discSides: key === 'duke' ? [-1, 1] : key === 'rc' ? [1] : [-1] });
  (E ? wheel : castWheel)(k, 'rearWheel', s.rr, s.rw, s.rr - (E ? .085 : .09), { knobby: s.knobby, spokes: s.spokes, discR: .115, discSides: [1] });
  if (key === 'rc') for (const z of [-1, 1]) k.add('extra', 'plastic', tube([V(.2, .84, z * .035), V(.06, .915, z * .034), V(-.04, .945, z * .03), V(-.14, .95, z * .03)], .013, 20), box(-.04, .94, 0, .2, .012, .06, -.12));
  const bike = k.build(), sk = R.skin ??= skin(R); for (const [n, geo] of apart ? parts(R) : [['body', R.geo]]) { const g = new THREE.Group(), mesh = new THREE.Mesh(geo, sk); g.name = n; mesh.name = 'skin'; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); bike.add(g); } const st = new THREE.Group(); st.name = 'stand'; bike.add(st);
  bike.getObjectByName('frontWheel').position.copy(R.front); bike.getObjectByName('rearWheel').position.copy(R.rear); bike.getObjectByName('rearWheel').rotation.z = .2;
  const P = a => V(a[0], a[1]); bike.userData = { real: R, spec: s, mats: m, front: R.front, rear: R.rear, light: P(q.light), seat: P(q.seat), bar: P(q.bar), peg: P(q.peg), wb: R.front.x }; return bike;
}
export function makeBike(key, apart) {
  if (REAL[key]) return realBike(key, apart);
  const s = SPECS[key], m = materials(s), k = new Kit(m), E = s.kind === 'enduro', A = s.kind === 'adv', S = s.kind === 'small', L = s.lift;
  const wb = s.wb, R = V(0, s.rr), F = V(wb, s.fr);
  const rake = E ? .47 : A ? .45 : .43, dir = V(-Math.sin(rake), Math.cos(rake)); // up the fork
  const up = (d, off = 0, z = 0) => V(F.x + dir.x * d + Math.cos(rake) * off, F.y + dir.y * d + Math.sin(rake) * off, z);
  const flen = E ? .74 : A ? .7 : .6, headTop = up(flen, -.03), headLow = up(flen - .17, -.03);

  /* wheels are built at the origin so they can spin */
  wheel(k, 'frontWheel', s.fr, s.fw, s.frim, { knobby: s.knobby, spokes: s.spokes, discR: E ? .13 : .158, discSides: E ? [-1, 1].slice(1) : [-1, 1] });
  wheel(k, 'rearWheel', s.rr, s.rw, s.rrim, { knobby: s.knobby, spokes: s.spokes, discR: .112, discSides: [1] });
  { const g = []; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; g.push(box(0, 0, 0, .009, .012, .006).translate(0, .108, 0).rotateZ(a).translate(0, 0, -s.rw * .62)); } k.add('rearWheel', E ? 'frame' : 'black', new THREE.TorusGeometry(.1, .008, 8, 44).translate(0, 0, -s.rw * .62), ...g); }

  /* fork */
  const fz = s.fw / 2 + (E ? .045 : .052);
  for (const z of [-fz, fz]) {
    k.add('fork', E ? 'steel' : 'steel', cyl(up(.0, 0, z), up(flen * .5, 0, z), .019));
    k.add('fork', E || A ? 'gold' : 'gold', cyl(up(flen * .42, 0, z), up(flen + .03, 0, z), .029), cyl(up(flen * .42, 0, z), up(flen * .46, 0, z), .032));
    k.add('fork', 'alu', cyl(up(-.045, .012, z), up(.11, .004, z), .025, .021), cyl(up(flen + .03, 0, z), up(flen + .042, 0, z), .02));
    if (!E) { k.add('fork', 'black', plate([[0, 0], [.075, .01], [.09, .1], [.02, .115]].map(([a, b]) => [F.x - .15 + a, F.y - .01 + b]), Math.sign(z) * (s.fw * .62) - .018, .036, { round: .012 })); k.add('fork', 'red', drum(F.x - .105, F.y + .05, z * .98, .014, .046)); }
  }
  if (E) { k.add('fork', 'black', box(F.x - .1, F.y + .05, fz * .8, .06, .09, .04)); for (const z of [-1, 1]) k.add('fork', 'panel', plate([up(-.06, .035), up(.34, .04), up(.35, .0), up(.1, -.03), up(-.05, -.035)].map(p => [p.x, p.y]), z > 0 ? fz + .02 : -fz - .03, .01, { bow: z * .012 })).add('fork', 'trim', plate([up(.1, .036), up(.25, .038), up(.2, .004), up(.08, .0)].map(p => [p.x, p.y]), z > 0 ? fz + .047 : -fz - .05, .003, { round: .004, bevel: .001 })); }
  k.add('fork', E ? 'frame' : 'black', ...[flen - .17, flen].map(d => { const g = new THREE.BoxGeometry(.075, .032, fz * 2 + .07); g.rotateZ(rake); const p = up(d, -.012); g.translate(p.x, p.y, 0); return g; }));
  k.add('fork', 'black', cyl(headLow, headTop, .034));

  /* bars */
  const bar = up(flen + (E ? .09 : A ? .1 : .07), -.03), bw = E ? .39 : A ? .41 : S ? .36 : .38;
  k.add('bars', 'black', tube([V(bar.x - .1, bar.y + .035, -bw), V(bar.x - .05, bar.y + .04, -bw * .55), V(bar.x, bar.y - .01, -.09), V(bar.x, bar.y - .01, .09), V(bar.x - .05, bar.y + .04, bw * .55), V(bar.x - .1, bar.y + .035, bw)], .0125, 50));
  k.add('bars', 'black', box(bar.x, bar.y - .035, 0, .05, .06, .13));
  for (const z of [-1, 1]) {
    k.add('bars', 'tyre', cyl(V(bar.x - .083, bar.y + .037, z * (bw - .13)), V(bar.x - .102, bar.y + .035, z * bw), .0185));
    k.add('bars', 'black', tube([V(bar.x - .05, bar.y + .03, z * (bw - .14)), V(bar.x - .01, bar.y + .025, z * (bw - .1)), V(bar.x - .035, bar.y + .02, z * (bw + .01))], .006), box(bar.x - .062, bar.y + .035, z * (bw - .16), .04, .036, .05));
    k.add('bars', z > 0 ? 'black' : 'plastic', drum(bar.x - .03, bar.y + .075, z * (bw - .17), .02, .03));
    if (E || A) k.add('bars', E && key === 'exc' ? 'panel' : 'plastic', loft([[bar.x - .03, bar.y - .03, bar.y + .06, .005, 3, .5], [bar.x + .02, bar.y - .05, bar.y + .085, .1, 3, .5], [bar.x + .05, bar.y - .035, bar.y + .07, .075, 3, .5], [bar.x + .06, bar.y, bar.y + .03, .005, 3, .5]], 14, 20).translate(0, 0, z * (bw - .06)));
    if (key !== 'exc' && !S) { const h = S ? .2 : A ? .2 : .15, mx = bar.x - .06, my = bar.y + .05 + h, mz = z * (bw - .05 + (S ? .02 : 0)); k.add('bars', 'black', tube([V(bar.x - .05, bar.y + .045, z * (bw - .17)), V(bar.x - .02, bar.y + .04 + h * .6, z * (bw - .13)), V(mx, my - .01, mz - z * .05)], .006)); const g = new THREE.SphereGeometry(1, 20, 14); g.scale(.018, .034, .062); g.rotateX(z * .12); g.translate(mx, my + .012, mz); k.add('bars', 'black', g); const q = new THREE.SphereGeometry(1, 18, 12); q.scale(.004, .028, .054); q.rotateX(z * .12); q.translate(mx - .016, my + .012, mz); k.add('bars', 'lens', q); }
  }
  if (!E) k.add('bars', 'black', box(bar.x + .07, bar.y + .01, 0, .02, .085, .15, -.6)).add('bars', 'lens', box(bar.x + .061, bar.y + .017, 0, .006, .07, .13, -.6));

  /* key points */
  const pivot = V(wb * .41, .4 + L * .8), seatY = E ? .92 : A ? .85 : S ? .8 : .82, eng = V(wb * .53, .43 + L);

  /* engine */
  const ez = S || E ? .115 : .15;
  k.add('engine', 'engine', loft([[eng.x - .2, eng.y - .06, eng.y + .1, ez * .7, 4, .5], [eng.x - .12, eng.y - .12, eng.y + .14, ez, 4.5, .5], [eng.x + .06, eng.y - .14, eng.y + .1, ez, 4.5, .5], [eng.x + .17, eng.y - .1, eng.y + .05, ez * .85, 4, .5]], 24, 32));
  const jug = (a, len, r) => { const d = V(Math.sin(a), Math.cos(a)), b = V(eng.x + .03, eng.y + .05); for (let i = 0; i < 8; i++) { const g = new THREE.BoxGeometry(r * 2, .009, r * 1.9); g.rotateZ(-a); const p = b.clone().addScaledVector(d, .05 + i * len / 9); g.translate(p.x, p.y, 0); k.add('engine', 'engine', g); } const g = new THREE.BoxGeometry(r * 1.75, len, r * 1.7); g.rotateZ(-a); const p = b.clone().addScaledVector(d, len / 2 + .02); g.translate(p.x, p.y, 0); k.add('engine', 'black', g); const h = new THREE.BoxGeometry(r * 2.1, .06, r * 2.1); h.rotateZ(-a); const q = b.clone().addScaledVector(d, len + .04); h.translate(q.x, q.y, 0); k.add('engine', 'alu', h); };
  if (S || E) jug(.16, .2, .078); else { jug(.62, .2, .075); jug(-.62, .2, .075); }
  for (const z of [-1, 1]) {
    k.add('engine', 'black', drum(eng.x - .035, eng.y - .01, z * (ez + .012), .098, .03, 40)); k.add('engine', 'engine', drum(eng.x - .035, eng.y - .01, z * (ez + .029), .078, .014, 40)); k.add('engine', 'badge', box(eng.x - .035, eng.y - .035, z * (ez + .037), .058, .014, .004));
    k.add('engine', 'engine', drum(eng.x + .1, eng.y - .03, z * (ez + .008), .062, .03, 32), drum(eng.x - .15, eng.y + .04, z * (ez * .8), .045, .04, 24));
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.add('engine', 'alu', drum(eng.x - .035 + Math.cos(a) * .089, eng.y - .01 + Math.sin(a) * .089, z * (ez + .029), .0065, .008, 6)); }
  }
  k.add('engine', 'black', tube([V(eng.x + .1, eng.y + .02, ez), V(eng.x + .17, eng.y + .12, ez * .9), V(eng.x + .2, eng.y + .22, ez * .5)], .012), tube([V(eng.x - .1, eng.y + .12, ez * .8), V(eng.x - .02, eng.y + .22, ez), V(eng.x + .1, eng.y + .3, ez * .6)], .008));
  // radiator
  { const p = V(headLow.x - .11, headLow.y - .2 - (E ? .02 : .04)); const g = new THREE.BoxGeometry(.035, .26, E ? .1 : .3); g.rotateZ(-.12); if (E) k.add('engine', 'black', g.clone().translate(p.x, p.y + .1, .11), g.clone().translate(p.x, p.y + .1, -.11)); else k.add('engine', 'black', g.translate(p.x, p.y, 0)); }

  /* frame: steel trellis */
  for (const z of [-1, 1]) {
    const T = (a, b, r = .0145) => k.add('frame', 'frame', cyl(a, b, r)); const zz = z * (S || E ? .115 : .15);
    const h1 = V(headTop.x - .03, headTop.y - .03, z * .04), h2 = V(headLow.x - .03, headLow.y, z * .045), a = V(eng.x + .1, eng.y + .33, zz), b = V(eng.x - .1, eng.y + .33, zz * 1.05), c = V(pivot.x + .02, pivot.y + .17, zz), d = V(eng.x + .13, eng.y + .1, zz * 1.02), e = V(pivot.x, pivot.y - .07, zz);
    T(h1, a, .017); T(a, b, .017); T(b, c, .017); T(h2, d, .017); T(h2, a); T(a, V(eng.x + .02, eng.y + .15, zz * 1.05)); T(b, V(eng.x + .02, eng.y + .15, zz * 1.05)); T(c, e, .02); T(d, a);
    for (const p of [a, b, c, d]) k.add('frame', 'alu', drum(p.x, p.y, p.z + z * .012, .012, .012, 6));
    if (E) { T(b, V(.3, seatY - .1, z * .07), .012); T(c, V(.3, seatY - .14, z * .07), .012); } else if (!S) T(b, V(.45, seatY - .1, z * .08), .013);
    k.add('frame', 'black', cyl(V(pivot.x - .02, pivot.y - .07, z * (ez + .02)), V(pivot.x - .02, pivot.y - .07, z * (ez + .11)), .011), box(pivot.x - .04, pivot.y - .03, z * (ez + .005), .1, .1, .012, .4));
  }

  /* swingarm, shock, chain */
  for (const z of [-1, 1]) { const zz = z * (s.rw / 2 + .04); k.add('swingarm', key === 'exc' ? 'alu' : S ? 'plastic' : 'black', plate([[-.06, R.y - .025], [-.06, R.y + .025], [.1, R.y + .045], [pivot.x - .06, pivot.y + .055], [pivot.x + .03, pivot.y + .035], [pivot.x + .03, pivot.y - .03], [.2, R.y - .035]], zz - .017, .034, { round: .015, bevel: .007 })); k.add('swingarm', 'alu', drum(0, R.y, zz + z * .026, .022, .014, 6)); }
  k.add('swingarm', 'black', box(pivot.x - .09, pivot.y, 0, .06, .07, s.rw + .07));
  for (const o of [.105, -.05]) k.add('swingarm', 'steel', cyl(V(0, R.y + o, -s.rw * .62), V(pivot.x + .05, pivot.y + (o > 0 ? .05 : -.03), -s.rw * .62), .006));
  { const a = V(pivot.x - .13, pivot.y + .0), b = V(pivot.x - .02, seatY - .13), pts = []; for (let i = 0; i <= 90; i++) { const t = i / 90, w = t * Math.PI * 14; pts.push(V(lerp(a.x, b.x, .15 + t * .7) + Math.cos(w) * .034, lerp(a.y, b.y, .15 + t * .7), Math.sin(w) * .034)); } k.add('swingarm', E ? 'panel' : 'paint', tube(pts, .0065, 260)); k.add('swingarm', 'alu', cyl(a, b, .013), cyl(a.clone().lerp(b, .6), b, .024)); }

  /* exhaust on the +z side */
  const px = S || E ? .08 : .13;
  k.add('exhaust', 'pipe', tube(key === 'exc' ? [V(eng.x + .08, eng.y + .24, 0), V(eng.x + .2, eng.y + .16, .07), V(eng.x + .21, eng.y - .02, .14), V(eng.x + .1, eng.y - .07, .175), V(eng.x - .02, eng.y + .06, .185), V(eng.x - .12, eng.y + .15, .16), V(.38, .645, .15)] : [V(eng.x + .13, eng.y + .22, .02), V(eng.x + .27, eng.y + .1, .06), V(eng.x + .25, eng.y - .1, .09), V(eng.x + .1, eng.y - .2, .1), V(eng.x - .12, eng.y - .19, px), key === 'adv' ? V(.38, .46, .188) : S ? V(.43, .222, .148) : E ? V(.54, .302, .1) : V(.48, .25, px + .035)], E ? .021 : .025, 80));
  if (!E && !S) k.add('exhaust', 'pipe', tube([V(eng.x - .02, eng.y + .22, .05), V(eng.x + .18, eng.y + .0, .13), V(eng.x + .12, eng.y - .16, .13), V(eng.x - .05, eng.y - .2, .12)], .023, 60)).add('exhaust', 'steel', loft([[eng.x - .26, eng.y - .24, eng.y - .13, .1, 4, .5], [eng.x - .1, eng.y - .26, eng.y - .12, .13, 4, .5], [eng.x + .1, eng.y - .25, eng.y - .14, .1, 4, .5]], 16, 24));
  if (S) k.add('exhaust', 'plastic', loft([[eng.x - .24, eng.y - .22, eng.y - .13, .1, 4, .5], [eng.x - .05, eng.y - .23, eng.y - .11, .13, 4, .5], [eng.x + .22, eng.y - .16, eng.y - .02, .09, 4, .5]], 16, 24));
  { const [a, b, r, mat] = { exc: [V(.36, .66, .15), V(-.06, .86, .155), .052, 'black'], end: [V(.55, .30, .10), V(.24, .33, .14), .05, 'black'], rc: [V(.42, .22, .15), V(.06, .36, .2), .055, 'black'], duke: [V(.50, .25, .17), V(.06, .47, .235), .07, 'steel'], adv: [V(.36, .47, .19), V(-.13, .71, .235), .062, 'steel'] }[key], d = b.clone().sub(a), l = d.length(), box3 = !E;
    const st = box3 ? [[0, .45], [.12, .72], [.5, .95], [.86, 1.08], [.97, .98], [1, .7]] : [[0, .5], [.1, .9], [.22, 1], [.84, 1], [.96, .85], [1, .5]]; const g = loft(st.map(([t, q]) => [t * l, -r * q, r * q, r * q * (box3 ? .8 : .9), box3 ? 3.6 : 2.2, .5]), 34, 36), turn = new THREE.Quaternion().setFromUnitVectors(V(1, 0), d.clone().normalize()); k.add('exhaust', mat, g.applyQuaternion(turn).translate(a.x, a.y, a.z));
    const cap = loft([[.9 * l, -r * 1.07, r * 1.07, r * (box3 ? .87 : .93), box3 ? 3.6 : 2.2, .5], [1.0 * l, -r * .8, r * .8, r * .66, box3 ? 3.4 : 2.2, .5], [1.015 * l, -r * .5, r * .5, r * .42, 2.4, .5]], 10, 32); k.add('exhaust', mat === 'steel' ? 'black' : 'steel', cap.applyQuaternion(turn).translate(a.x, a.y, a.z)); k.add('exhaust', 'dark', cyl(b.clone().addScaledVector(d, .005), b.clone().addScaledVector(d, .02 / l + .01), r * .34)); }

  /* bodywork: sculpted per bike in body.js */
  const B = BODY[key](sculptor(k, { loft }), k, { V, cyl, tube, box, drum, loft }); m.num.color.set(B.num);
  if (E) {
    const [h, mat, w, hh] = B.mask; mask(k, h, mat, rake, w, hh);
    const [rx, ry] = B.root, [nx, ny] = B.tip, rows = [[0, 0, .05], [.18, .018, .072], [.42, .03, .085], [.68, .02, .08], [.88, -.004, .06], [1, -.02, .022]].map(([t, dy, w]) => { const x = lerp(rx, nx, t), y = lerp(ry, ny, t) + dy; return [x, y - .008, y + .012, w, 2.6, .35]; });
    k.add('fender', 'panel', loft(rows, 40, 24)).add('fender', 'plastic', loft(rows.map(q => [q[0] - .012, q[1] - .014, q[1] - .002, q[3] * .8, 3, .5]), 30, 20));
    k.add('tail', 'red', box(B.tailY > .95 ? -.335 : -.275, B.tailY + .012, 0, .014, .02, .07)).add('tail', 'black', cyl(V(-.2, B.tailY - .02), V(-.38, B.tailY - .15), .011), box(-.4, B.tailY - .2, 0, .008, .12, .15, -.4)); for (const z of [-.12, .12]) k.add('tail', 'amber', drum(-.33, B.tailY - .1, z, .012, .045));
  } else {
    const ty = B.tailY; k.add('tail', 'red', box(A ? -.275 : S ? -.155 : -.075, ty + .012, 0, .012, .02, .08)).add('tail', 'black', box(-.13, ty - .055, 0, .24, .018, .05, .14), box(-.31, ty - .19, 0, .01, .17, .17, -.3), box(-.265, ty - .085, 0, .05, .03, .3)); for (const z of [-.16, .16]) k.add('tail', 'amber', drum(-.27, ty - .085, z, .013, .05));
    const fm = A ? 'plastic' : S ? 'panel' : 'trim', r = s.fr + .032; k.add('fender', fm, fender(F.x, F.y, r, r, 2.35, .72, s.fw * .66, s.fw * .5, .035));
    const arc = (t, d) => [F.x + Math.cos(t) * (s.fr + d), F.y + Math.sin(t) * (s.fr + d)]; for (const z of [-1, 1]) k.add('fender', S || A ? fm : 'plastic', plate([arc(2.5, .03), arc(2.1, .034), arc(1.75, .034), arc(1.45, .03), [F.x + .0, F.y + .12], [F.x - .045, F.y - .03], [F.x - .1, F.y + .02]], z > 0 ? s.fw / 2 + .012 : -s.fw / 2 - .02, .008, { round: .025, bow: z * .012 }));
    k.add('fender', 'black', fender(R.x, R.y, s.rr + .025, s.rr + .03, 2.0, .75, s.rw * .5, s.rw * .55, .025));
  }
  // yellow-gold brake callipers' hoses, radiator hose, sump: small things that make it read as a machine
  k.add('engine', 'black', tube([V(eng.x + .2, eng.y + .1, .09), V(eng.x + .24, eng.y + .22, .11), V(headLow.x - .1, headLow.y - .06, .08)], .014)); for (const z of [-1, 1]) k.add('engine', 'alu', drum(eng.x + .1, eng.y + .06, z * (ez + .004), .02, .02, 6), drum(eng.x - .16, eng.y - .07, z * (ez * .8), .016, .03, 6));
  { const p = V(eng.x - .16, eng.y - .13, -ez * .8), q = V(eng.x - .24, .012, -ez - .19); const g = new THREE.Group(); k.add('stand', 'black', cyl(p, q, .011), box(q.x, .008, q.z, .05, .01, .04)); }
  k.add('frame', 'black', tube([V(headLow.x, headTop.y - .02, .05), V(headLow.x + .06, headLow.y - .05, fz + .02), V(F.x - .06, F.y + .16, fz + .03), V(F.x - .08, F.y + .06, fz)], .0045), tube([V(bar.x - .02, bar.y, .2), V(bar.x + .08, bar.y - .1, .12), V(headLow.x + .02, headLow.y + .02, .07)], .005), tube([V(bar.x - .02, bar.y, -.2), V(bar.x + .08, bar.y - .1, -.12), V(headLow.x + .02, headLow.y + .02, -.07)], .005));

  const bike = k.build();
  const fg = bike.getObjectByName('frontWheel'), rg = bike.getObjectByName('rearWheel'); fg.position.copy(F); rg.position.copy(R); rg.rotation.z = .2;
  bike.userData = { spec: s, mats: m, front: F, rear: R, light: B.light, seat: V(E ? .42 : .42, E ? .94 : S ? .79 : A ? .78 : .80), bar, peg: V(pivot.x - .02, pivot.y - .07), wb };
  return bike;
}
function mask(k, h, mat, rake, w, hh, twin) { // headlight cowl
  const g = loft([[-.075, -hh * .8, hh * .8, w * 1.05, 3, .55], [-.02, -hh * .95, hh * .95, w * 1.05, 3.2, .6], [.035, -hh * .9, hh * .85, w * .85, 3, .62], [.06, -hh * .6, hh * .55, w * .55, 3, .6]], 18, 30); const put = g => { g.rotateZ(twin ? .12 : .3); g.translate(h.x, h.y, 0); return g; };
  k.add('headlight', mat, put(g));
  const T = (m, pts, x, t) => { const q = plate(pts, 0, t, { round: .012, bevel: .003 }); q.rotateY(Math.PI / 2); q.translate(x, 0, 0); k.add('headlight', m, put(q)); };
  if (twin) { T('black', [[-w * .85, hh * .35], [0, hh * .7], [w * .85, hh * .35], [w * .5, -hh * .75], [-w * .5, -hh * .75]], .048, .012); T('lens', [[-w * .5, hh * .25], [w * .5, hh * .25], [w * .32, -hh * .55], [-w * .32, -hh * .55]], .061, .004); T('black', [[-w * .1, hh * .2], [w * .1, hh * .2], [w * .06, -hh * .5], [-w * .06, -hh * .5]], .067, .003);
    for (const s of [-1, 1]) T('light', [[s * w * .76, hh * .3], [s * w * .64, hh * .36], [s * w * .38, -hh * .62], [s * w * .48, -hh * .66]], .063, .004);
  } else { T('black', [[-w * .55, hh * .1], [w * .55, hh * .1], [w * .4, -hh * .7], [-w * .4, -hh * .7]], .05, .008); T('lens', [[-w * .44, hh * .02], [w * .44, hh * .02], [w * .3, -hh * .62], [-w * .3, -hh * .62]], .057, .006); T('light', [[-w * .16, -hh * .16], [w * .16, -hh * .16], [w * .12, -hh * .44], [-w * .12, -hh * .44]], .066, .003); }
}
