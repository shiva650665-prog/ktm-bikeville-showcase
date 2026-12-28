'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { REELS, cover, byId, inr } from '../lib/data';
import { near, calm, ease, lock } from '../lib/scroll';
import { openBike } from '../lib/openBike';
import { ui } from '../lib/store';
import { Headline, Paragraph, Icon } from './Text';
import Button, { IconButton } from './Button';
const N = 12, K = REELS.length, time = s => `0:${String(s).padStart(2, '0')}`, mod = (a, n) => ((a % n) + n) % n;

export default function Blogs() {
  const root = useRef(null), ring = useRef(null), W = useRef({ pos: 1, goal: null, rest: 0, hover: false, paused: false, drag: null, moved: 0, vis: false, stopped: false }), [paused, setPaused] = useState(false), [view, setView] = useState(null), [mid, setMid] = useState(1);
  W.current.paused = paused; W.current.stopped = view !== null;
  useEffect(() => {
    const s = W.current, el = ring.current, cards = [...el.children], still = calm(); let cw = 1, half = 1, last = -1; const meter = root.current.querySelector('.meter');
    const size = () => { cw = cards[0].offsetWidth; half = el.clientWidth / 2; }; const ro = new ResizeObserver(size); ro.observe(el); size(); const off = near(el, '0px', v => { s.vis = v; });
    const f = (t, dms) => { if (!s.vis) return; const dt = Math.min(dms / 1000, .05), now = performance.now(); if (s.stopped) return;
      if (s.drag) { /* follows the finger */ } else if (s.goal !== null) { s.pos += (s.goal - s.pos) * ease(7, dt); if (Math.abs(s.goal - s.pos) < .002) { s.pos = s.goal; s.goal = null; s.rest = now + 2500; } } else if (!s.paused && !s.hover && !still && now > s.rest) s.pos += .13 * dt;
      cards.forEach((c, i) => { const o = mod(i - s.pos + N / 2, N) - N / 2, a = Math.abs(o), x = Math.sign(o) * 1.12 * Math.pow(a, 1.055) * cw; if (Math.abs(x) > half + cw * 1.2) { if (c.style.visibility !== 'hidden') c.style.visibility = 'hidden'; return; } c.style.visibility = ''; c.style.transform = `translate(-50%,0) translate3d(${x.toFixed(1)}px,0,${(-.4 * Math.pow(a, 1.4) * cw).toFixed(1)}px) rotateY(${(-Math.sign(o) * Math.min(a * 9, 45)).toFixed(2)}deg)`; c.style.zIndex = 50 - Math.round(a * 4); });
      const m = mod(Math.round(s.pos), N); if (m !== last) { last = m; setMid(m); } const fr = s.pos - Math.floor(s.pos); meter?.style.setProperty('--m', mod(fr + .5, 1)); };
    gsap.ticker.add(f);
    const down = e => { if (e.button) return; s.drag = { x: e.clientX, y: e.clientY, p: s.pos, t: performance.now(), v: 0, lx: e.clientX, id: e.pointerId }; s.moved = 0; s.goal = null; }, move = e => { const d = s.drag; if (!d) return; const dx = e.clientX - d.x; s.moved = Math.max(s.moved, Math.abs(dx)); if (s.moved > 6) { if (!el.hasPointerCapture(d.id)) try { el.setPointerCapture(d.id); } catch {} s.pos = d.p - dx / (cw * 1.12); const n = performance.now(); d.v = .6 * d.v + .4 * ((e.clientX - d.lx) / Math.max(1, n - d.t)); d.lx = e.clientX; d.t = n; } }, up = () => { const d = s.drag; if (!d) return; s.drag = null; if (s.moved > 6) s.goal = Math.round(s.pos - d.v * 260 / cw); };
    let wh = 0; const wheel = e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); s.goal = null; s.pos += e.deltaX / (cw * 1.12); clearTimeout(wh); wh = setTimeout(() => { s.goal = Math.round(s.pos); }, 140); };
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false });
    return () => { gsap.ticker.remove(f); off(); ro.disconnect(); el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); };
  }, []);
  const step = d => { const s = W.current; s.goal = Math.round(s.goal ?? s.pos) + d; };
  return <section id="blogs" ref={root} className="blogs later"><header><Headline text="Rider blogs" /><Paragraph>Wheelies, drifts and loose dirt, filmed by KTM and its riders. Tap a video to watch it.</Paragraph><div className="ctl"><IconButton icon="prev" label="Previous reel" move="left" onClick={() => step(-1)} /><IconButton className="dark" icon={paused ? 'play' : 'pause'} label={paused ? 'Let the reels roll' : 'Stop the reels'} onClick={() => setPaused(p => !p)}><svg className="meter" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30.500" pathLength="1" /></svg></IconButton><IconButton icon="next" label="Next reel" move="right" onClick={() => step(1)} /></div></header>
    <div className="ring" ref={ring} data-lenis-prevent-touch onPointerEnter={e => { if (e.pointerType === 'mouse') W.current.hover = true; }} onPointerLeave={() => { W.current.hover = false; }} onFocus={() => { W.current.hover = true; }} onBlur={() => { W.current.hover = false; }} onClickCapture={e => { if (W.current.moved > 6) { e.stopPropagation(); e.preventDefault(); W.current.moved = 0; } }}>
      {Array.from({ length: N }, (_, i) => { const r = REELS[i % K]; return <button type="button" key={i} className={`card ${mid === i ? 'mid' : ''}`} aria-label={`Watch: ${r.title}`} tabIndex={i < K ? 0 : -1} aria-hidden={i >= K || undefined} onFocus={e => { if (e.target.matches(':focus-visible')) W.current.goal = i + Math.round((W.current.pos - i) / N) * N; }} onClick={e => setView({ i: i % K, box: e.currentTarget.getBoundingClientRect(), from: e.currentTarget })}><img src={cover(r)} alt="" draggable="false" loading="lazy" /><span className="top"><b>{r.tag}</b><b>{time(r.len)}</b></span><span className="playb"><Icon n="play" s={26} /></span><span className="bot"><strong>{r.title}</strong><small>{byId[r.bike].name}</small></span></button>; })}</div>
    {view && <Viewer start={view} onClose={() => { const f = view.from; setView(null); f?.focus({ preventScroll: true }); }} />}</section>;
}

// Plays the video in YouTube's own player. Nothing is drawn over it, and nothing is fetched from the player until a card is tapped.
function Viewer({ start, onClose }) {
  const dlg = useRef(null), box = useRef(null), frame = useRef(null), closing = useRef(false), playing = useRef(true), [i, setI] = useState(start.i), r = REELS[i], b = byId[r.bike];
  const say = (func, args = []) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  const go = d => setI(k => mod(k + d, K));
  const close = then => { if (closing.current) return; closing.current = true; say('pauseVideo'); const end = () => { dlg.current?.close(); onClose(); then?.(); }; if (calm()) return end(); box.current.animate([{ opacity: 1 }, { transform: 'translateY(8vh) scale(.9)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = end; };
  useEffect(() => { const d = dlg.current; d.showModal(); box.current.focus(); const un = lock(), c = box.current, to = c.getBoundingClientRect(), f = start.box; if (!calm()) c.animate([{ transform: `translate(${f.left + f.width / 2 - to.left - to.width / 2}px,${f.top + f.height / 2 - to.top - to.height / 2}px) scale(${f.width / to.width})`, opacity: .6 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' });
    let last = 0; const hear = e => { if (e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return; let m; try { m = JSON.parse(e.data); } catch { return; } const st = m.info?.playerState; if (st === undefined) return; playing.current = st === 1 || st === 3; if (st === 0 && last !== 0) go(1); last = st; }; // the next video follows by itself
    addEventListener('message', hear); return () => { removeEventListener('message', hear); un(); }; }, []);
  const key = e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); say(playing.current ? 'pauseVideo' : 'playVideo'); } };
  return <dialog ref={dlg} className="viewer" aria-label="Video viewer" onCancel={e => { e.preventDefault(); close(); }} onKeyDown={key} onClick={e => e.target === e.currentTarget && close()}><img className="glowpic" src={cover(r)} alt="" key={r.id} />
    <div className="reel" ref={box} tabIndex={-1} autoFocus>
      <div className="player"><iframe key={r.id} ref={frame} src={`https://www.youtube-nocookie.com/embed/${r.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1`} title={`${r.title}, a YouTube video by ${r.by}`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={e => e.currentTarget.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: r.id }), '*')} /></div>
      <header><span className="ava" aria-hidden="true">{r.by.slice(0, r.by === 'KTM' ? 3 : 1)}</span><p><strong>{r.by}</strong><small>on YouTube</small></p><button type="button" aria-label="Close" onClick={() => close()}><Icon n="close" /></button></header>
      <div className="story" key={i}><h3>{r.title}</h3><p>{r.story}</p><a href={`https://www.youtube.com/shorts/${r.id}`} target="_blank" rel="noopener">Watch on YouTube</a></div>
      <div className="ridden"><p><small>The bike</small><strong>{b.name}</strong><span>{inr(b.price)}</span></p><Button onClick={() => close(() => openBike(b.id))}>See it</Button></div>
      <nav className="picks" aria-label="More videos"><button type="button" aria-label="Previous video" onClick={() => go(-1)}><Icon n="left" /></button>{REELS.map((x, k) => <button type="button" key={x.id} className="pick" aria-label={`Watch: ${x.title}`} aria-current={k === i || undefined} onClick={() => setI(k)}><img src={cover(x)} alt="" /></button>)}<button type="button" aria-label="Next video" onClick={() => go(1)}><Icon n="right" /></button></nav>
    </div></dialog>;
}
