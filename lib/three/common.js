import * as THREE from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { isTouch } from '../scroll';
// Every shader here works in the picture's own colour space, so three.js must not convert anything.
THREE.ColorManagement.enabled = false;
export const NOISE = `float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return ns(p)*.5+ns(p*2.1)*.25+ns(p*4.3)*.125;}`;
export const breathe = () => new Promise(r => { let ok = false; const f = () => { if (!ok) { ok = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
export function loadTexture(src, premultiply) { return new Promise((ok, no) => new THREE.TextureLoader().load(src, t => { t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = !!premultiply; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; ok(t); }, undefined, no)); }
let fontP; export const loadFont = () => (fontP ??= fetch('/fonts/saira-black.json').then(r => r.json()).then(j => new Font(j)));
export function letters(font, text, size, depth, bevel = 0) { const g = new TextGeometry(text, { font, size, depth, curveSegments: 7, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 }); g.computeBoundingBox(); return g; }
export function makeRenderer(canvas, alpha = false) { const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; return r; }
export class Sharpness { // draws fewer pixels when frames come late, and takes it back when that did not help
  constructor(renderer, apply) { const t = isTouch(); this.ratio = Math.min(devicePixelRatio || 1, t ? 1.5 : 1.75); this.min = t ? 1.1 : .85; this.late = 0; this.avg = 16; this.watch = 0; this.off = false; this.apply = apply; }
  frame(ms) { if (ms > 200 || this.off) return; this.avg += (ms - this.avg) * .08; if (this.watch) { if (--this.watch === 0) { if (this.avg > this.before * .88) { this.ratio = this.old; this.off = true; this.apply(); } this.late = 0; } return; } this.late = ms > 24 ? this.late + 1 : Math.max(0, this.late - 1); if (this.late > 45 && this.ratio > this.min) { this.before = this.avg; this.old = this.ratio; this.ratio = Math.max(this.min, this.ratio * .8); this.watch = 40; this.apply(); } }
}
export const free = scene => scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material ?? []).forEach(m => { for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture) u.value.dispose(); m.map?.dispose(); m.dispose(); }); });
