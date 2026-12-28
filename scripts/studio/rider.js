// A simple rider: joints in, leathers, boots, gloves and a helmet out.
import * as THREE from 'three';
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export function makeRider({ hip, chest, head, elbow, hand, knee, foot, lookRot = 0, up = 1, jacket = 0x1c1e22, legs = 0x15161a, helmet = 0xff5400, accent = 0xff5400 }) {
  const g = new THREE.Group(), mat = (c, r = .7) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: r < .5 ? 1 : 0 });
  const J = mat(jacket), L = mat(legs), A = mat(accent, .6), B = mat(0x101113, .5), H = mat(helmet, .25);
  const limb = (a, b, r1, r2, m) => { const d = b.clone().sub(a), l = d.length(), o = new THREE.Mesh(new THREE.LatheGeometry([[0, -r1 * .8], [r1 * .75, -r1 * .5], [r1, 0], [(r1 + r2) / 2 * 1.06, l * .45], [r2, l], [r2 * .75, l + r2 * .5], [0, l + r2 * .8]].map(p => new THREE.Vector2(...p)), 20), m); o.quaternion.setFromUnitVectors(V(0, 1), d.normalize()); o.position.copy(a); o.castShadow = true; g.add(o); return o; };
  const torso = limb(hip, chest, .15, .175, J); torso.scale.z = 1.12;
  limb(chest.clone().lerp(hip, .1), head.clone().lerp(chest, .45), .11, .07, J);
  { const o = limb(hip.clone().lerp(chest, .55), hip.clone().lerp(chest, .72), .172, .178, A); o.scale.z = 1.15; }
  for (const s of [-1, 1]) {
    const m = v => V(v.x, v.y, v.z * s), sh = chest.clone().add(V(0, .0, .19 * s)), hp = hip.clone().add(V(0, 0, .1 * s));
    limb(sh, m(elbow), .078, .055, J); limb(m(elbow), m(hand), .056, .038, J); limb(m(hand).lerp(m(elbow), .12), m(hand), .045, .044, B);
    limb(hp, m(knee), .098, .068, L); limb(m(knee), m(foot), .068, .048, L); limb(m(knee).lerp(hp, .06), m(knee).lerp(m(foot), .1), .074, .07, A);
    limb(m(foot).lerp(m(knee), .4), m(foot), .06, .052, B); limb(m(foot).add(V(-.05, -.03 * up, 0)), m(foot).add(V(.15, -.035 * up, 0)), .045, .036, B);
  }
  const h = new THREE.Group(); h.position.copy(head); h.rotation.z = lookRot; g.add(h);
  const add = (geo, m, x, y, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, 0); o.scale.set(sx, sy, sz); o.castShadow = true; h.add(o); return o; };
  const S = new THREE.SphereGeometry(.135, 32, 24); add(S, H, 0, 0, 1.08, 1.05, .92); add(S, H, .06, -.065, .82, .55, .72);
  add(new THREE.SphereGeometry(.137, 32, 16, -1.05, 2.1, 1.12, .62), mat(0x0a0c10, .08), .012, .004, 1.08, 1.05, .93).rotation.y = Math.PI / 2 + Math.PI / 2;
  return g;
}
// seated on a bike; crouch 0 = upright, 1 = full tuck
export function seated(bike, crouch = .35, extra = {}) {
  const u = bike.userData, s = u.seat, b = u.bar, hip = V(s.x + .02, s.y + .1), a = .35 + crouch * .85, chest = V(hip.x + Math.sin(a) * .46, hip.y + Math.cos(a) * .46);
  const head = V(chest.x + .1 + crouch * .12, chest.y + .23 - crouch * .06), hand = V(b.x - .09, b.y + .035, .32), elbow = V((chest.x + hand.x) / 2 - .06, Math.min(chest.y, hand.y + .16) - .04, .4);
  return makeRider({ hip, chest, head, elbow, hand, knee: V(hip.x + .4, hip.y - .1, .23), foot: V(u.peg.x, u.peg.y + .04, .24), ...extra });
}
