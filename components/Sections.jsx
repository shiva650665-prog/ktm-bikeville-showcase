'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { OFFERS, TYPES, MENU, byId, inr } from '../lib/data';
import { velocity, near, isTouch, calm, goTo, ease, clamp01, lerp, scrollTo } from '../lib/scroll';
import { openBike } from '../lib/openBike';
import { ui } from '../lib/store';
import { Headline, Paragraph, Icon, Roll } from './Text';
import Button, { IconButton } from './Button';

export function Offers() {
  const ref = useRef(null);
  useEffect(() => { if (calm()) return; const row = ref.current.querySelector('.row'); let vis = false, x = 0, sp = 70, dir = 1, lean = 0, w = 0; const ro = new ResizeObserver(() => { w = row.scrollWidth / 2; }); ro.observe(row); const off = near(ref.current, '0px', v => { vis = v; });
    const f = (t, d) => { if (!vis || !w) return; const v = velocity(), dt = Math.min(d / 1000, .05); if (Math.abs(v) > .5) dir = Math.sign(v); sp += (dir * (70 + Math.min(Math.abs(v) * 26, 1500)) - sp) * .08; x = ((x - sp * dt) % w - w) % w; lean += (Math.max(-16, Math.min(16, -v * .4)) - lean) * .12; row.style.transform = `translate3d(${x}px,0,0) skewX(${lean.toFixed(2)}deg)`; };
    gsap.ticker.add(f); return () => { gsap.ticker.remove(f); off(); ro.disconnect(); }; }, []);
  return <div className="band" ref={ref}><ul className="sr">{OFFERS.map(o => <li key={o}>{o}</li>)}</ul><div className="row" aria-hidden="true">{[...OFFERS, ...OFFERS].map((o, i) => <span key={i}>{o}<i>////</i></span>)}</div></div>;
}

export function Types() {
  const [open, setOpen] = useState(TYPES.length >> 1), [pick, setPick] = useState(TYPES.map(() => 0)), timer = useRef(0), root = useRef(null), [wide, setWide] = useState([]);
  useLayoutEffect(() => { // the width at which every name fills its door
    const el = root.current, run = () => { const doors = el.querySelector('.doors'), W = doors.clientWidth, up = getComputedStyle(doors).flexDirection === 'column'; const cs = getComputedStyle(el.querySelector('.big')); const target = (up ? W : W * (1 - (TYPES.length - 1) * .115)) * (up ? .86 : .8); const x = document.createElement('canvas').getContext('2d'); const maxH = up ? el.clientHeight * .1 : el.clientHeight * .24;
      setWide(TYPES.map(t => { const p = document.createElement('span'); p.className = 'big probe'; p.textContent = t.name; el.append(p); let a = 50, b = 125, size = maxH; p.style.fontSize = size + 'px'; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; p.style.fontStretch = m + '%'; p.offsetWidth > target ? b = m : a = m; } p.style.fontStretch = a + '%'; const w = p.offsetWidth; if (w > target) size *= target / w; else if (a > 124) size = Math.min(size * target / w, maxH * 1.25); p.remove(); return { w: a, size }; })); };
    run(); document.fonts?.ready.then(run); const ro = new ResizeObserver(run); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => { const el = root.current; return near(el, '0px 0px -25% 0px', v => v && el.classList.add('down')); }, []);
  const enter = (e, i) => { if (e.pointerType !== 'mouse') return; clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(i), 90); };
  return <section id="types" ref={root} className="types later"><h2 className="sr">Types of bike</h2><svg width="0" height="0" aria-hidden="true"><filter id="ink" colorInterpolationFilters="sRGB"><feColorMatrix values=".33 .5 .17 0 0 .33 .5 .17 0 0 .33 .5 .17 0 0 0 0 0 1 0" /><feComponentTransfer><feFuncR type="table" tableValues=".05 .62 1" /><feFuncG type="table" tableValues=".04 .3 .62" /><feFuncB type="table" tableValues=".04 .1 .3" /></feComponentTransfer></filter></svg>
    <div className="doors">{TYPES.map((t, i) => { const on = open === i, b = byId[t.bikes[pick[i]]] ?? byId[t.bikes[0]], w = wide[i];
      return <div key={t.name} className={`door ${on ? 'open' : ''}`} style={{ '--i': i }} onPointerEnter={e => enter(e, i)} onPointerLeave={() => clearTimeout(timer.current)}><div className="skin">
        {!on && <button type="button" className="hit" aria-label={`Open ${t.name}`} onClick={() => setOpen(i)} />}
        <h3 className="big" style={on && w ? { fontStretch: w.w + '%', fontSize: w.size } : undefined} aria-label={t.name}>{[...t.name].map((c, k) => <span key={k} aria-hidden="true" style={{ '--k': k }}>{c}</span>)}</h3>
        <div className="pic" key={b.id}><i className="ground" /><img className="print" src={b.src} alt="" loading="lazy" /><img className="photo" src={b.src} alt={on ? b.name : ''} loading="lazy" /></div>
        <div className="info" inert={!on}><p>{t.line}</p><ul>{t.bikes.map((id, k) => <li key={id}><button type="button" aria-pressed={pick[i] === k} onClick={() => setPick(p => p.map((v, q) => (q === i ? k : v)))}><strong>{byId[id].name}</strong><span>{inr(byId[id].price)}</span></button></li>)}</ul><Button kind="dark" onClick={() => openBike(b.id)}>Configure</Button></div>
      </div></div>; })}</div></section>;
}

export function Trade() {
  const [side, setSide] = useState(null);
  const half = (k, h, line, btn, kind, go) => <article className={`half ${k}`} onPointerEnter={e => e.pointerType === 'mouse' && setSide(k)}><img src={k === 'sell' ? '/photos/sell.webp?v=5' : '/photos/find.webp?v=5'} alt="" loading="lazy" /><div><Headline text={h} /><Paragraph>{line}</Paragraph><Button kind={kind} href={go.href} onClick={go.click}>{btn}</Button></div></article>;
  return <section id="trade" className="trade later"><div className="frame" data-side={side ?? undefined} onPointerLeave={() => setSide(null)}>{half('sell', ['Want to sell', 'your bike?'], 'Get an instant valuation and trade in towards your next KTM.', 'Sell now', 'dark', { href: 'mailto:hello@ktmbikeville.com?subject=Selling%20my%20bike' })}{half('find', ['Looking for', 'a bike?'], 'Browse our full KTM range and find the one that fits your ride.', 'Find a bike', 'orange', { click: () => goTo('bikes') })}</div></section>;
}

export function Footer() {
  const root = useRef(null), b = byId['rc-390'], rev = useRef(null), api = useRef({});
  useEffect(() => {
    const el = root.current, scene = el.querySelector('.scene'), bike = el.querySelector('.fbike'), body = el.querySelector('.fbody'), head = el.querySelector('.fhead'), road = el.querySelector('.road i'), A = api.current; let done = false, ctx = null;
    const [rx, ry] = b.geo.rear, [fx, fy] = b.geo.front; const rearO = `${rx * 100}% ${ry * 100}%`, frontO = `${fx * 100}% ${fy * 100}%`;
    if (calm()) { el.classList.add('arrived'); A.ok = true; return; }
    const sp = { v: 0, x: 0 }; let run = false; const tick = (t, d) => { if (!run && Math.abs(sp.v) < 1) return; sp.x = (sp.x - sp.v * d / 1000) % 1200; road.style.transform = `translateX(${sp.x}px)`; }; gsap.ticker.add(tick);
    const ride = () => { if (done || !ui.get().ready) return; done = true; const S = scene.getBoundingClientRect(), B = bike.getBoundingClientRect(), H = head.getBoundingClientRect(), from = -(B.left - S.left + B.width + 40), stacked = H.top >= B.bottom - 20 || isTouch(); const sw = { x: from }; el.classList.add('riding');
      ctx = gsap.timeline({ onComplete: () => { A.ok = true; head.style.clipPath = ''; } }); if (stacked) head.style.clipPath = '';
      ctx.fromTo(bike, { x: from }, { x: 0, duration: 2, ease: 'expo.out', onUpdate() { if (stacked) return; const x = B.left + gsap.getProperty(bike, 'x') + B.width * rx - H.left; head.style.clipPath = `inset(-10% ${Math.max(0, 100 - x / H.width * 100)}% -10% 0)`; } }, 0)
        .to(body, { rotation: 3, transformOrigin: frontO, duration: .4, ease: 'power2.out' }, .95).to(body, { rotation: 0, duration: 1.1, ease: 'elastic.out(1,.45)' }, 1.35).add(() => el.classList.add('arrived'), .7).add(() => el.classList.add('parked'), 1.9); };
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) ride(); }, { threshold: .3 }); io.observe(scene); const un = ui.sub(() => { const r = scene.getBoundingClientRect(); if (r.top < innerHeight * .6 && r.bottom > 0) ride(); });
    A.rev = on => { if (!A.ok) return; run = on; el.classList.toggle('parked', !on); gsap.to(sp, { v: on ? 900 : 0, duration: on ? .8 : 1.2, overwrite: true }); gsap.to(body, { rotation: on ? -14 : 0, transformOrigin: rearO, duration: on ? .7 : .9, ease: on ? 'back.out(2)' : 'bounce.out', overwrite: true }); };
    return () => { io.disconnect(); un(); ctx?.kill(); gsap.ticker.remove(tick); };
  }, []);
  const rv = on => () => api.current.rev?.(on);
  return <footer id="contact" ref={root} className="foot later"><div className="plate"><i className="bolt" /><i className="bolt r" /><div className="scene"><div className="ftext"><Headline className="fhead" text={['Ride the thrill.', 'Own the road.']} sweep={false} /><p>Come down to the showroom on MG Road and take one out.</p><Button kind="light" halo icon="up" href="mailto:hello@ktmbikeville.com?subject=Test%20ride" onPointerEnter={rv(true)} onFocus={rv(true)} onBlur={rv(false)} onPointerOut={e => !e.currentTarget.contains(e.relatedTarget) && api.current.rev?.(false)}>Book a test ride</Button></div>
    <div className="fbike"><div className="fbody"><img src={b.src} alt="RC 390" width={b.geo.w} height={b.geo.h} /><i className="stand" /></div></div><div className="road" aria-hidden="true"><i /></div></div>
    <div className="cols"><div><h3>Explore</h3><ul className="links">{MENU.slice(0, 7).map(([id, n]) => <li key={id}><a href={'#' + id} onClick={e => { e.preventDefault(); goTo(id); }}><Roll>{n}</Roll></a></li>)}</ul></div><div><h3>Showroom</h3><address>KTM Bikeville Showroom<br />MG Road, Bengaluru<br />KA 560001</address></div><div><h3>Opening hours</h3><p>Mon to Fri&ensp;9am to 8pm<br />Sat and Sun&ensp;10am to 6pm</p></div><div><h3>Say hello</h3><a className="mail" href="mailto:hello@ktmbikeville.com">hello@ktmbikeville.com</a><p className="soc"><a href="https://www.instagram.com/ktmofficial/" aria-label="Instagram" target="_blank" rel="noreferrer"><Icon n="insta" /></a><a href="https://www.facebook.com/ktmofficial" aria-label="Facebook" target="_blank" rel="noreferrer"><Icon n="fb" /></a><a href="https://www.youtube.com/@ktm" aria-label="YouTube" target="_blank" rel="noreferrer"><Icon n="yt" /></a></p></div></div>
    <div className="last"><small>© 2026 KTM Bikeville. A showcase project, not affiliated with KTM AG.</small><button type="button" onClick={() => goTo('home')}><Roll>Back to top</Roll><Icon n="top" s={16} /></button></div></div></footer>;
}
