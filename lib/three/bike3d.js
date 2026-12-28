import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import './common';
// Real 3D bikes. scripts/studio/bake.mjs writes the files: place, normal, open direction + openness, colour, surface.
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
export const TURN = -.62; // three-quarter view
const files = new Map();
export const flip = { value: 1 }; // -1 while the mirror picture is drawn
MeshoptDecoder.useWorkers?.(2); // models are unpacked beside the page, not in its way
const picture = url => new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).loadAsync(url).then(b => { const t = new THREE.Texture(b); t.needsUpdate = true; t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; });
export function loadModel(id, lod) {
  const key = `/models/${id}-${lod}.bin?v=4`; if (!files.has(key)) { const p = (async () => {
    const res = await fetch(key); if (!res.ok) throw new Error(key + ' ' + res.status); const buf = await res.arrayBuffer(); await MeshoptDecoder.ready; const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n, geo = {}, st = head.st ?? 24, skin = head.tex && await Promise.all([picture(`/models/${id}-c.webp?v=4`), picture(`/models/${id}-m.webp?v=4`)]);
    for (const s of head.sections) {
      const [vb, ib] = await Promise.all([MeshoptDecoder.decodeGltfBufferAsync(s.count, st, new Uint8Array(buf.slice(at + s.v[0], at + s.v[0] + s.v[1])), 'ATTRIBUTES'), MeshoptDecoder.decodeGltfBufferAsync(s.n, 4, new Uint8Array(buf.slice(at + s.i[0], at + s.i[0] + s.i[1])), 'TRIANGLES')]);
      const g = new THREE.BufferGeometry(), a = new THREE.InterleavedBuffer(new Int16Array(vb.buffer), st / 2), b = new THREE.InterleavedBuffer(new Int8Array(vb.buffer), st), c = new THREE.InterleavedBuffer(vb, st);
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(a, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 8, true)); g.setAttribute('open', new THREE.InterleavedBufferAttribute(b, 4, 12, true)); g.setAttribute('col', new THREE.InterleavedBufferAttribute(c, 3, 16, true)); g.setAttribute('kind', new THREE.InterleavedBufferAttribute(c, 1, 19)); g.setAttribute('surf', new THREE.InterleavedBufferAttribute(c, 3, 20, true)); if (st === 28) g.setAttribute('uv', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Uint16Array(vb.buffer), 14), 2, 12, true));
      const ix = new Uint32Array(ib.buffer); g.setIndex(new THREE.BufferAttribute(s.count < 65536 ? new Uint16Array(ix) : ix, 1)); g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 3 * head.q); geo[s.k] = g; }
    return { ...head, geo, skin }; })(); p.catch(() => files.delete(key)); files.set(key, p); } return files.get(key);
}
const VS = `uniform float flip;attribute vec4 open;attribute vec3 col,surf;attribute float kind;varying vec3 n,w,c,s,o;varying float a,k,lx;
#ifdef REAL
varying vec3 lp;
#endif
#ifdef SKIN
varying vec2 u;
#endif
void main(){
#ifdef REAL
lp=position/16000.;
#endif
#ifdef SKIN
u=uv;
#endif
mat3 m=mat3(modelMatrix);n=normalize(m*normal);o=normalize(m*open.xyz);a=open.w;c=col;s=surf;k=kind;lx=position.x;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;p.y*=flip;gl_Position=projectionMatrix*viewMatrix*p;}`;
const FS = `
#ifdef REAL
uniform vec4 lamp;varying vec3 lp;
#endif
#ifdef SKIN
varying vec2 u;uniform sampler2D tC,tM;
#endif
varying vec3 n,w,c,s,o;varying float a,k,lx;uniform vec3 key,keyDir,fill,bounce,rim,cMain,cPanel,cTrim;uniform float rimSide,expo,fin,strip,dim,op,lampOn,boxes,q,flip;
vec3 lin(vec3 x){return x*x*(x*.305+.682)+x*.0125;}
float rect(vec2 p,vec2 h,float e){vec2 d=smoothstep(h+e,h-e,abs(p));return d.x*d.y;}
// the room the bike stands in: floor, walls and three softboxes. e is how blurred the surface shows it.
vec3 room(vec3 d,float e){vec3 F=lin(fill);vec3 r=mix(lin(bounce)*.55+F*.05,F*.62,smoothstep(-.12-e*.8,.3+e*.8,d.y));
  float s=.05+e*1.3,g=boxes/(1.+e*e*7.);vec3 K=lin(key);
  r+=(K*2.6+F)*g*rect(d.xz/max(d.y,.02)-vec2(0.,.55),vec2(3.2,.42),s)*smoothstep(.02,.2,d.y);
  r+=(K*2.+F)*g*rect(d.xz/max(d.y,.02)-vec2(0.,-1.1),vec2(3.2,.22),s)*smoothstep(.02,.2,d.y)*.8;
  r+=(K+F)*g*rect(d.xy/max(d.z,.02)-vec2(-1.5*sign(keyDir.x+.01),.5),vec2(.28,1.1),s)*smoothstep(.02,.2,d.z);
  vec3 R=lin(rim);r+=R*2.4*g*smoothstep(.62-e*.5,.98,dot(d,normalize(vec3(rimSide*1.6,.5,-.75))));return r;}
void main(){
  #ifdef FADE
  if(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)>op)discard;
  #endif
  vec3 N=normalize(n),E=normalize(cameraPosition*vec3(1.,flip,1.)-w);if(dot(N,E)<0.)N=mix(N,E,min(1.,-dot(N,E)*1.05));N=normalize(N);
  vec3 col=c;col=mix(col,k>.5&&k<1.5?cMain:k>1.5&&k<2.5?cPanel:k>2.5&&k<3.5?cTrim:k>4.5?cTrim:col,fin);col=lin(col);
  float ro=s.x,me=s.y,cc=s.z;
  #ifdef REAL
  float led=smoothstep(lamp.w,lamp.w*.6,distance(lp,lamp.xyz))*smoothstep(.38,.75,dot(c,vec3(.3,.6,.1)));
  #endif
  #ifdef SKIN
  if(k>5.5){vec3 t=texture2D(tC,u).rgb,m=texture2D(tM,u).rgb;float g=dot(t,vec3(.3,.6,.1));vec3 P=mix(t,cMain*mix(.72,1.05,smoothstep(.2,.75,g)),m.r);P=mix(P,cPanel*mix(.75,1.1,smoothstep(.1,.45,g)),m.b);col=lin(mix(t,P,fin));float white=smoothstep(.6,.8,min(t.r,min(t.g,t.b)));cc=max(m.r,max(m.b,white));ro=m.g;me=0.;led=smoothstep(lamp.w,lamp.w*.6,distance(lp,lamp.xyz))*smoothstep(.38,.75,g);}
  #endif
  float ao=clamp(a,0.,1.);ao=mix(ao,1.,.04);vec3 L=normalize(keyDir),R=reflect(-E,N),K=lin(key);
  // openness is a cone: light and reflections only count when they come in through it
  float cone=sqrt(1.-ao*.98),sh=smoothstep(cone-.3,cone+.22,dot(normalize(o),L)),so=smoothstep(cone-.55,cone+.3,dot(normalize(o),R))*mix(ao,1.,.35);
  float nl=max(0.,dot(N,L)),nv=max(.001,dot(N,E)),fr=pow(1.-nv,5.);
  vec3 dif=col*(1.-me)*(room(N,1.)*(.35+.65*ao)*ao*1.25+K*nl*sh*1.15);
  vec3 f0=mix(vec3(.04),col,me),F=f0+(max(vec3(1.-ro),f0)-f0)*fr;vec3 H=normalize(L+E);float nh=max(0.,dot(N,H)),al=max(.02,ro*ro),dd=nh*nh*(al*al-1.)+1.;float D=al*al/(dd*dd)*.25;
  vec3 spec=(room(R,ro)*so+K*min(D,14.)*nl*sh*.55)*F;
  float cf=(.045+.955*fr)*cc;vec3 coat=(room(R,.05)*so*1.25+K*min(60.,pow(nh,700.)*60.)*nl*sh)*cf;
  vec3 x=dif*(1.-cf)+spec*(1.-cf)+coat;
  if(k>3.5&&k<4.5)x=mix(vec3(.55,.6,.66),vec3(1.7,1.75,1.7),lampOn);
  float b=(lx*q+.45-strip*2.4)*3.4;x+=exp(-b*b)*(.05+col*.5+room(R,.1)*F);
  
  #ifdef REAL
  x+=led*lampOn*vec3(1.5,1.55,1.5);
  #endif
  x*=expo;x=max(mix(vec3(dot(x,vec3(.3,.6,.1))),x,1.07),0.);float m=max(x.r,max(x.g,x.b));if(m>.62){float y=.62+.38*(1.-exp(-(m-.62)/.5));x=mix(x*y/m,vec3(y),clamp((m-1.1)*.16,0.,.7));}
  gl_FragColor=vec4(pow(max(x,0.),vec3(.4545))*dim,flip<0.?exp(-max(w.y,0.)*.85)*op:1.);}`;
const GLASS = `varying vec3 n,w,c,s,o;varying float a,k,lx;uniform vec3 fill,key;uniform float dim,op;void main(){vec3 N=normalize(n),E=normalize(cameraPosition-w);float f=pow(1.-abs(dot(N,E)),2.5);vec3 R=reflect(-E,N);float g=smoothstep(.3,.9,R.y)*.35+f;gl_FragColor=vec4((fill*.7+key*.5)*dim,(.07+g*.5)*op);}`;
// in the mirror picture alpha tells the wet floor how far above it a point was
export const uniforms = () => ({ key: { value: C(0) }, keyDir: { value: V(0, 1, .4) }, fill: { value: C(0) }, bounce: { value: C(0) }, rim: { value: C(0) }, rimSide: { value: 0 }, cMain: { value: C('#ff6600') }, cPanel: { value: C('#fff') }, cTrim: { value: C('#fff') }, fin: { value: 0 }, strip: { value: 9 }, dim: { value: 1 }, op: { value: 1 }, lampOn: { value: 0 }, boxes: { value: 1 }, expo: { value: 1.25 }, q: { value: 1 / 16000 }, flip });
export class Bike3D {
  // reach = distance between the tyres as the three-quarter view shows it
  constructor(model, reach) {
    this.U = uniforms(); if (model.real) Object.assign(this.U, { tC: { value: null }, tM: { value: null }, lamp: { value: new THREE.Vector4(...model.light, .2) } }); this.solid = this.paint({}); this.fading = this.paint({ FADE: 1 }); this.dress(model); this.glassM = new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: VS, fragmentShader: GLASS, side: 2, transparent: true, depthWrite: false });
    const q = 1 / model.q, k = this.k = reach / ((model.front[0] - model.rear[0]) * Math.cos(TURN)); this.mid = (model.front[0] + model.rear[0]) / 2; this.model = model;
    this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); this.tilt.scale.setScalar(k); this.inner = new THREE.Group(); this.inner.position.x = -this.mid; this.tilt.add(this.inner); this.mesh = {};
    for (const s of ['body', 'front', 'rear', 'glass']) { if (!model.geo[s]) continue; const m = this.mesh[s] = new THREE.Mesh(model.geo[s], s === 'glass' ? this.glassM : s === 'body' ? this.skin[0] : this.solid); m.scale.setScalar(q); if (s === 'front' || s === 'rear') m.position.fromArray(model[s]); if (s === 'glass') m.renderOrder = 30; this.inner.add(m); }
    this.half = (model.front[0] - model.rear[0]) / 2 * k; this.light = V((model.light[0] - this.mid) * k, model.light[1] * k, 0); this.lod = 1;
  }
  paint(d) { return new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: VS, fragmentShader: FS, side: 2, defines: d }); }
  // real bikes: the close-up version wears a paint picture, the light one has its paint in the corners
  dress(model) { if (!model.real) { this.skin = [this.solid, this.fading]; return; } const d = { REAL: 1 }; if (model.skin) { d.SKIN = 1; this.U.tC.value = model.skin[0]; this.U.tM.value = model.skin[1]; } this.skin?.forEach(m => m.dispose()); this.skin = [this.paint(d), this.paint({ ...d, FADE: 1 })]; }
  use(model, lod) { for (const s in this.mesh) if (model.geo[s]) this.mesh[s].geometry = model.geo[s]; this.lod = lod; if (model.real) { this.dress(model); this.fade(this.U.op.value); } }
  fade(op) { this.U.op.value = op; const i = op > .995 ? 0 : 1; this.mesh.body.material = this.skin[i]; for (const s of ['front', 'rear']) this.mesh[s].material = i ? this.fading : this.solid; }
  roll(d) { this.mesh.front.rotation.z = -d / (this.model.fr * this.k); this.mesh.rear.rotation.z = -d / (this.model.rr * this.k) + .2; }
  nod(p) { const x = this.half; this.tilt.rotation.z = p; this.tilt.position.set(x - x * Math.cos(p), -x * Math.sin(p), 0); }
  bounds(turn = TURN) { // size on screen in the resting pose
    if (this.box) return this.box; const c = Math.cos(turn), s = Math.sin(turn), b = { l: 9, r: -9, t: 0 }; for (const n of ['body', 'front', 'rear']) { const p = this.mesh[n].geometry.attributes.position, o = n === 'body' ? [0, 0, 0] : this.model[n]; for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) / this.model.q + o[0] - this.mid) * this.k, z = (p.getZ(i) / this.model.q + o[2]) * this.k, X = x * c + z * s; b.l = Math.min(b.l, X); b.r = Math.max(b.r, X); b.t = Math.max(b.t, (p.getY(i) / this.model.q + o[1]) * this.k); } } return this.box = b; }
}
// soft contact shadow: the bike seen from under the floor, near parts dark, then blurred
export function contact(r, bike, size = 512) {
  const W = 4.6, H = 2.3, cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0, 4); cam.position.set(0, -.01, 0); cam.up.set(0, 0, 1); cam.lookAt(0, 1, 0); cam.updateMatrixWorld();
  const opt = { type: THREE.HalfFloatType, depthBuffer: true }, A = new THREE.WebGLRenderTarget(size, size / 2, opt), B = new THREE.WebGLRenderTarget(size, size / 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }), sc = new THREE.Scene(), dark = new THREE.ShaderMaterial({ side: 2, vertexShader: 'varying float h;void main(){vec4 p=modelMatrix*vec4(position,1.);h=p.y;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(exp(-max(h,0.)*3.2),exp(-max(h,0.)*.9),0.,1.);}' });
  const parent = bike.root.parent, rot = bike.root.rotation.y, pos = bike.root.position.clone(); bike.root.rotation.y = 0; bike.root.position.set(0, 0, 0); const glass = bike.mesh.glass; if (glass) glass.visible = false; sc.add(bike.root); sc.overrideMaterial = dark; sc.updateMatrixWorld(true); const old = r.getRenderTarget(), cc = r.getClearColor(C(0)), ca = r.getClearAlpha(); r.setClearColor(0, 1); r.setRenderTarget(A); r.clear(); r.render(sc, cam);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec2 c=vec2(0.),W=vec2(0.);for(int i=-12;i<=12;i++){float x=float(i)/12.;float g=exp(-x*x*3.);c.x+=texture2D(t,u+d*x*.35).r*g;c.y+=texture2D(t,u+d*x*1.5).g*g;W+=g;}gl_FragColor=vec4(c/W,0.,1.);}' })); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const U = quad.material.uniforms;
  for (const [s, t, x, y] of [[A, B, .045, 0], [B, A, 0, .09], [A, B, .03, 0], [B, A, 0, .06]]) { U.t.value = s.texture; U.d.value.set(x, y); r.setRenderTarget(t); r.clear(); r.render(qs, cam); }
  r.setRenderTarget(old); r.setClearColor(cc, ca); if (glass) glass.visible = true; bike.root.rotation.y = rot; bike.root.position.copy(pos); if (parent) parent.add(bike.root); else sc.remove(bike.root); B.dispose(); dark.dispose(); quad.material.dispose(); quad.geometry.dispose();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: A.texture }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform float k;void main(){vec2 s=texture2D(t,u).rg;gl_FragColor=vec4(0.,0.,0.,min(1.,s.x*.95+s.y*.6)*k);}' })); m.rotation.x = -Math.PI / 2; m.position.y = .006; m.userData.rt = A; return m; }
