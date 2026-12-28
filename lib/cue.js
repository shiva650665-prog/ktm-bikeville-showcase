import { useEffect, useRef } from 'react';
import { ui } from './store';
// Plays an entrance once when it comes into view. Inside a [data-host] it plays each time that host switches on.
export function watchCue(el, play, stop = () => {}) {
  const host = el.closest('[data-host]'); let due = !host || host.hasAttribute('data-on'), seen = false, done = false;
  const check = () => { if (done || !due || !seen || !ui.get().ready) return; due = false; if (!host) { done = true; io.disconnect(); } play(); };
  const io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) check(); }, { threshold: .15 }); io.observe(el);
  const mo = host && new MutationObserver(() => { if (host.hasAttribute('data-on')) { due = true; check(); } else { due = false; stop(); } });
  mo?.observe(host, { attributes: true, attributeFilter: ['data-on'] }); const un = ui.sub(check);
  return () => { io.disconnect(); mo?.disconnect(); un(); };
}
export function useCue() { const ref = useRef(null); useEffect(() => { const el = ref.current; el.classList.add('cue'); return watchCue(el, () => el.classList.add('in'), () => el.classList.remove('in')); }, []); return ref; }
