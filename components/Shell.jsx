'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ui, useStore, cart, removeFromCart } from '../lib/store';
import { startScroll, sleepWatch, lock, goTo, menuJump, calm } from '../lib/scroll';
import { openBike, onSlats } from '../lib/openBike';
import { BIKES, MENU, byId, inr, finishName } from '../lib/data';
import { Headline, Icon, Odometer, Roll } from './Text';
import Button, { IconButton } from './Button';

const idle = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 160 }) : setTimeout(r, 40)));
export function Preloader() {
  const [gone, setGone] = useState(false), ref = useRef(null), vid = useRef(null);
  useEffect(() => {
    const stop = startScroll(), sleep = sleepWatch(), unlock = lock(); let done = false, alive = true; const v = vid.current; if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; window.scrollTo(0, 0);
    const laid = (async () => { for (const s of document.querySelectorAll('.later')) { await idle(); s.classList.remove('later'); void s.offsetHeight; } ScrollTrigger.refresh(); })();
    const finish = async () => { if (done || !alive) return; done = true; ref.current?.classList.add('out'); await laid; unlock(); ScrollTrigger.refresh(); ui.set({ ready: true }); const id = location.hash.slice(1); if (id && document.getElementById(id)) goTo(id); setTimeout(() => alive && setGone(true), 650); };
    if (calm()) finish(); else { v.play().catch(() => {}); v.addEventListener('ended', finish); }
    const a = setTimeout(() => { if (v.paused || !v.currentTime) finish(); }, 1400), b = setTimeout(finish, 3200);
    document.fonts?.ready.then(() => alive && ScrollTrigger.refresh());
    return () => { alive = false; clearTimeout(a); clearTimeout(b); stop(); sleep(); unlock(); };
  }, []);
  return gone ? null : <div ref={ref} className="preloader" aria-hidden="true"><video ref={vid} src="/video/logo.mp4?v=2" muted playsInline preload="auto" /></div>;
}
export function Slats() {
  const ref = useRef(null);
  useEffect(() => { onSlats(jump => { const el = ref.current; if (calm()) return jump(); if (el.dataset.s) return; el.dataset.s = 'in'; setTimeout(() => { jump(); setTimeout(() => { el.dataset.s = 'out'; setTimeout(() => { delete el.dataset.s; }, 750); }, 180); }, 680); }); return () => onSlats(null); }, []);
  return <div ref={ref} className="slats" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ '--i': i }} />)}</div>;
}
export function Header() {
  const ref = useRef(null), nav = useRef(null), cur = useRef('home'), [now, setNow] = useState('home'), [panel, setPanel] = useState(false), [sheet, setSheet] = useState(false), count = useStore(cart, s => s.items.length), timer = useRef(0), open = useRef(false); open.current = panel || sheet;
  useEffect(() => {
    let tops = [], len = 1, last = 0, raf = 0; const el = ref.current;
    const measure = () => { tops = MENU.map(([id]) => { const s = document.getElementById(id); return [id, s ? s.getBoundingClientRect().top + scrollY : 0]; }); len = Math.max(1, document.documentElement.scrollHeight - innerHeight); run(); };
    const run = () => { raf = 0; const y = scrollY; el.classList.toggle('compact', y > 24); el.classList.toggle('hide', y > last && y > 320 && !open.current && performance.now() - menuJump.at > 1700); if (Math.abs(y - last) > 1) last = y; el.style.setProperty('--p', Math.min(1, y / len)); let c = 'home'; for (const [id, t] of tops) if (t < y + innerHeight * .45) c = id; if (y >= len - 2) c = 'contact'; if (c !== cur.current) { cur.current = c; setNow(c); } };
    const on = () => { raf ||= requestAnimationFrame(run); }; addEventListener('scroll', on, { passive: true }); const ro = new ResizeObserver(measure); ro.observe(document.body); return () => { removeEventListener('scroll', on); ro.disconnect(); };
  }, []);
  const slide = (cls, a) => { const p = nav.current.querySelector(cls); if (!a) { p.style.opacity = 0; return; } p.style.opacity = 1; p.style.transform = `translateX(${a.offsetLeft}px)`; p.style.width = a.offsetWidth + 'px'; };
  useEffect(() => { const put = () => slide('.mark', nav.current.querySelector(`[data-id="${now}"]`)); put(); document.fonts?.ready.then(put); addEventListener('resize', put); return () => removeEventListener('resize', put); }, [now]);
  useEffect(() => { if (!sheet) return; const un = lock(), k = e => e.key === 'Escape' && setSheet(false); addEventListener('keydown', k); return () => { un(); removeEventListener('keydown', k); }; }, [sheet]);
  const go = (e, id) => { e.preventDefault(); setSheet(false); setPanel(false); setTimeout(() => goTo(id), sheet ? 60 : 0); };
  const hold = () => { clearTimeout(timer.current); setPanel(true); }, drop = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setPanel(false), 160); };
  return <><header ref={ref} className="head">
    <a className="logo" href="#home" onClick={e => go(e, 'home')} aria-label="KTM Bikeville, home"><b>KTM</b><span>Bikeville</span></a>
    <nav ref={nav} aria-label="Main" onPointerLeave={() => slide('.ghost', null)}><i className="ghost" /><i className="mark" />
      {MENU.map(([id, n]) => id === 'bikes'
        ? <span key={id} data-id={id} className={now === id ? 'on' : ''} onPointerEnter={e => { slide('.ghost', e.currentTarget); if (e.pointerType === 'mouse') hold(); }} onPointerLeave={drop} onKeyDown={e => e.key === 'Escape' && setPanel(false)}><a href="#bikes" onClick={e => go(e, id)} aria-current={now === id || undefined}><Roll>{n}</Roll></a><button type="button" aria-label="Show all bikes" aria-expanded={panel} onClick={() => setPanel(p => !p)}><Icon n="down" s={15} /></button></span>
        : <a key={id} data-id={id} href={'#' + id} className={now === id ? 'on' : ''} aria-current={now === id || undefined} onPointerEnter={e => slide('.ghost', e.currentTarget)} onClick={e => go(e, id)}><Roll>{n}</Roll></a>)}
    </nav>
    <div className="acts"><button type="button" className="mini" aria-label={`Cart, ${count} items`} onClick={() => cart.set({ open: true })}><Icon n="cart" />{count > 0 && <em key={count}>{count}</em>}</button>
      <button type="button" className="mini acc" aria-label="Contact the showroom about your account" onClick={e => go(e, 'contact')}><Icon n="user" /></button>
      <Button className="try" onClick={() => goTo('contact')}>Test ride</Button><button type="button" className="mini burger" aria-label={sheet ? 'Close menu' : 'Open menu'} aria-expanded={sheet} onClick={() => setSheet(s => !s)}><Icon n={sheet ? 'close' : 'menu'} s={24} /></button></div>
    <i className="line-p" />
    <div className="mega" data-host="" data-on={panel ? '' : undefined} inert={!panel} onPointerEnter={hold} onPointerLeave={drop}>{BIKES.map(b => <button type="button" key={b.id} onClick={() => { setPanel(false); openBike(b.id); }}><img src={b.src} alt="" width={b.geo.w} height={b.geo.h} loading="lazy" /><strong>{b.name}</strong><small>{inr(b.price)}</small></button>)}</div>
  </header>
    <div className="sheet" data-on={sheet ? '' : undefined} inert={!sheet}><nav aria-label="Phone menu">{MENU.map(([id, n], i) => <a key={id} href={'#' + id} style={{ '--i': i }} onClick={e => go(e, id)}><small>{String(i + 1).padStart(2, '0')}</small>{n}</a>)}</nav><Button onClick={() => { setSheet(false); setTimeout(() => goTo('contact'), 60); }}>Book a test ride</Button></div></>;
}
export function Cart() {
  const { items, open } = useStore(cart), ref = useRef(null), total = items.reduce((s, i) => s + byId[i.bike].price, 0), close = () => cart.set({ open: false });
  useEffect(() => { const d = ref.current; if (!open) { if (d.open) d.close(); return; } d.showModal(); return lock(); }, [open]);
  return <dialog ref={ref} className="cart" aria-label="Cart" onClose={close} onClick={e => e.target === e.currentTarget && close()}><div className="in-cart" data-host="" data-on={open ? '' : undefined}>
    <header><Headline text="Your cart" sweep={false} /><IconButton icon="close" label="Close cart" move="turn" onClick={close} /></header>
    {items.length ? <><ul>{items.map(i => { const b = byId[i.bike]; return <li key={i.key}><img src={b.src} alt="" style={b.own === i.finish ? undefined : { filter: { black: 'grayscale(1) brightness(.75)', white: 'grayscale(1) brightness(1.5)', blue: 'hue-rotate(190deg)', orange: 'none' }[i.finish] }} /><div><strong>{b.name}</strong><span>{finishName(i.finish)}</span><span>{inr(b.price)}</span><p><button type="button" onClick={() => { close(); openBike(i.bike, i.finish); }}>Edit</button><button type="button" aria-label={`Remove ${b.name}`} onClick={() => removeFromCart(i.key)}>Remove</button></p></div></li>; })}</ul><footer><span>Total</span><Odometer value={inr(total)} /></footer></>
      : <div className="empty"><p>Nothing here yet. Pick a bike, choose its finish and add it.</p><Button onClick={() => { close(); goTo('bikes'); }}>See the bikes</Button></div>}
  </div></dialog>;
}
