import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

export const isTouch = () => matchMedia('(hover: none), (pointer: coarse)').matches;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

let lenis = null, locks = 0;
export const menuJump = { at: -1e9 }; // when a link last scrolled the page
export function startScroll() {
  gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.ticker.lagSmoothing(0);
  if (calm() || isTouch()) return () => {};
  lenis = new Lenis({ lerp: .11 }); if (locks) lenis.stop();
  const tick = t => lenis.raf(t * 1000); gsap.ticker.add(tick); lenis.on('scroll', ScrollTrigger.update);
  return () => { gsap.ticker.remove(tick); lenis.destroy(); lenis = null; };
}
export const velocity = () => lenis?.velocity ?? 0;
export function scrollTo(target, { duration = 1.4, instant = false } = {}) {
  menuJump.at = performance.now();
  const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY;
  if (lenis) lenis.scrollTo(y, { duration, immediate: instant, force: true, easing: x => 1 - Math.pow(1 - x, 4) });
  else window.scrollTo({ top: y, behavior: instant || calm() ? 'instant' : 'smooth' });
}
export function goTo(id) { const el = document.getElementById(id); if (el) { scrollTo(el); history.replaceState(null, '', id === 'home' ? '#' : '#' + id); } }
export function lock() { if (++locks === 1) { lenis?.stop(); document.documentElement.classList.add('locked'); } let done = false; return () => { if (done) return; done = true; if (--locks === 0) { document.documentElement.classList.remove('locked'); lenis?.start(); } }; }

// progress 0..1 of a tall section with one pinned screen inside
export function pinned(el, fn) {
  const t = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: s => fn(s.progress), onRefresh: s => fn(s.progress) }); return () => t.kill();
}
// tells when an element is near the screen
export function near(el, margin, fn) { const o = new IntersectionObserver(e => fn(e[e.length - 1].isIntersecting), { rootMargin: margin }); o.observe(el); return () => o.disconnect(); }
export function sleepWatch() {
  const o = new IntersectionObserver(es => es.forEach(e => e.target.toggleAttribute('data-asleep', !e.isIntersecting)), { rootMargin: '10%' });
  document.querySelectorAll('main > section, main > footer, main > .band').forEach(s => o.observe(s)); return () => o.disconnect();
}
