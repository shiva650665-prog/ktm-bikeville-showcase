'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ROOMS, PHOTOS, PROMISES, BIKES } from '../lib/data';
import { near, scrollTo } from '../lib/scroll';
import { openBike } from '../lib/openBike';
import { ui } from '../lib/store';
import { Odometer, Paragraph } from './Text';

export default function Riders() {
  const sec = useRef(null), cv = useRef(null), G = useRef(null), mod = useRef(null), [room, setRoom] = useState(0), [end, setEnd] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => {
    let dead = false, vis = false, loading = false; const load = async () => { if (loading || !ui.get().ready) return; loading = true; const m = mod.current = await import('../lib/three/gallery'); if (dead) return; const g = G.current = new m.Gallery(cv.current, { room: setRoom, ready: () => { setReady(true); g.p = p; g.jump(); if (vis) g.start(); } }); try { await g.build(); } catch (e) { console.error('Gallery could not start', e); } };
    let p = 0, close = false; const st = ScrollTrigger.create({ trigger: sec.current, start: 'top 50%', end: 'bottom bottom', onUpdate: s => { p = s.progress; if (G.current) G.current.p = p; setEnd(p > .9); }, onRefresh: s => { p = s.progress; if (G.current) G.current.p = p; } });
    const offs = [near(sec.current, '200% 0px', v => { close = v; if (v) load(); }), near(sec.current, '0px', v => { vis = v; const g = G.current; if (!g?.ready) return; if (v) { g.jump(); g.start(); } else g.stop(); }), ui.sub(() => close && load())]; const ro = new ResizeObserver(() => G.current?.resize()); ro.observe(cv.current);
    return () => { dead = true; offs.forEach(o => o()); ro.disconnect(); st.kill(); G.current?.destroy(); G.current = null; };
  }, []);
  const spot = e => { const r = cv.current.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
  const walk = i => { const el = sec.current, top = el.getBoundingClientRect().top + scrollY, vh = innerHeight, a = top - vh * .5, b = top + el.offsetHeight - vh, y = i ? a + (b - a) * mod.current.progressOf(i) : top; scrollTo(y, { duration: Math.max(1.4, Math.min(4, Math.abs(y - scrollY) / (b - a) * 7)) }); };
  return <section id="riders" ref={sec} className="riders later"><div className="stage" data-end={end || undefined}><canvas ref={cv} aria-hidden="true" onPointerMove={e => { const g = G.current; if (!g?.ready || e.pointerType !== 'mouse') return; const [x, y] = spot(e); g.mouse.x = x; g.mouse.y = y; g.hover = g.pick(x, y); cv.current.style.cursor = g.hover ? 'pointer' : ''; }} onPointerLeave={() => { if (G.current) G.current.hover = null; }} onClick={e => { const id = G.current?.ready && G.current.pick(...spot(e)); if (id) openBike(id); }} />
    {!ready && <span className="loading" role="status">Opening the gallery</span>}
    <div className="plates" role="group" aria-label="Rooms">{ROOMS.map((r, i) => <button type="button" key={r.id} aria-current={room === i || undefined} disabled={!ready} onClick={() => walk(i)}><span>{r.name}</span></button>)}</div>
    <div className="trust" data-host="" data-on={end ? '' : undefined} aria-hidden="true"><Paragraph>From your first test ride to years of after-sales service, Bikeville stands behind every KTM we sell, with a dealership network you can rely on.</Paragraph><div><Odometer value="4.8★" /><small>customer rating</small></div></div>
    <div className="sr"><h2>Ridden by passion, powered by trust</h2>{ROOMS.map(r => <p key={r.id}>{r.name}: {r.line}</p>)}<ul>{PHOTOS.map(p => <li key={p.id}>{p.title}: {p.text}</li>)}{PROMISES.map(p => <li key={p}>{p}</li>)}</ul><p>From your first test ride to years of after-sales service, Bikeville stands behind every KTM we sell, with a dealership network you can rely on. 4.8 star customer rating.</p>{BIKES.map(b => <button type="button" key={b.id} onClick={() => openBike(b.id)}>Configure {b.name}</button>)}</div>
  </div></section>;
}
