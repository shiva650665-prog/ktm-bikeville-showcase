'use client';
import { useEffect, useRef, useState } from 'react';
import { BIKES, FINISHES, LOOKS, byId, inr, finishName } from '../lib/data';
import { near, lock, scrollTo, calm } from '../lib/scroll';
import { showroom } from '../lib/openBike';
import { cart, addToCart, cartKey, useStore } from '../lib/store';
import { Headline, Paragraph, Odometer, Icon, Roll } from './Text';
import Button from './Button';

export default function Bikes() {
  const sec = useRef(null), cv = useRef(null), stage = useRef(null), panel = useRef(null), tags = useRef([]), room = useRef(null), unlock = useRef(null), back = useRef(null), pending = useRef(null);
  const [open, setOpen] = useState(null), [shown, setShown] = useState(BIKES.at(-1).id), [finish, setFinish] = useState('orange'), [look, setLook] = useState('studio'), [parked, setParked] = useState(false), [ready, setReady] = useState(false), [flat, setFlat] = useState(true) /* photos stand in until the 3D bikes are there */, items = useStore(cart, s => s.items), openRef = useRef(null); openRef.current = open;
  const b = byId[shown], inCart = items.some(i => i.key === cartKey(shown, finish));
  useEffect(() => {
    let dead = false, S = null, seen = false, loaded = false; const offs = [];
    const insets = () => { const p = panel.current, st = stage.current, up = st.clientHeight > st.clientWidth * 1.02, bar = parseFloat(getComputedStyle(st).getPropertyValue('--barpx')) || 0; return { head: st.querySelector('.bhead').offsetTop + st.querySelector('.bhead').offsetHeight + 12, foot: 18 + bar, panelW: up ? 0 : p.offsetWidth, panelH: up ? p.offsetHeight : 0, top: up ? 60 : 0 }; };
    const load = async () => { if (loaded) return; loaded = true; const m = await import('../lib/three/showroom'); if (dead) return; S = room.current = new m.Showroom(cv.current, { insets, ready: () => { setReady(true); setFlat(false); if (pending.current) { const f = pending.current; pending.current = null; f(); } arrive(); }, parked: setParked,
      place: list => list.forEach((r, i) => { const t = tags.current[i]; if (!t) return; t.style.transform = `translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px)`; t.style.width = r.w.toFixed(1) + 'px'; t.style.height = r.h.toFixed(1) + 'px'; t.style.zIndex = 20 + Math.round(r.z * 2); }) }); try { await S.build(); } catch (e) { console.error('Showroom could not start', e); if (dead) return; setFlat(true); setParked(true); setReady(true); } };
    const arrive = () => { if (!S?.ready) return; const r = sec.current.getBoundingClientRect(); if (seen) S.start(); if (r.top < innerHeight * .3 && r.bottom > 0) { if (calm()) S.park(); else S.ride(); } else if (r.top >= innerHeight) S.reset(); };
    offs.push(near(sec.current, '0px', v => { seen = v; if (!S?.ready) return; v ? S.start() : S.stop(); arrive(); })); addEventListener('scroll', arrive, { passive: true }); offs.push(() => removeEventListener('scroll', arrive));
    load(); /* at once: the bikes are built behind the opening logo */ cv.current.addEventListener('webglcontextlost', () => setFlat(true)); cv.current.addEventListener('webglcontextrestored', () => setFlat(false));
    const ro = new ResizeObserver(() => S?.resize()); ro.observe(stage.current); offs.push(() => ro.disconnect());
    showroom.open = (id, { finish: f, instant } = {}) => { const go = () => { unlock.current?.(); unlock.current = null; scrollTo(sec.current, { instant: true }); S.start(); if (S.arrive < 90) S.park(); begin(id, f, true); }; back.current = document.activeElement; if (S?.ready) go(); else { load(); scrollTo(sec.current, { instant: true }); pending.current = go; } };
    const begin = (id, f, instant) => { const i = BIKES.findIndex(x => x.id === id); if (openRef.current) S.close(true); unlock.current ??= lock(); setShown(id); setOpen(id); setLook('studio'); const fin = f ?? byId[id].own; setFinish(fin); S.open(i, instant || calm()); S.setFinish(fin); let n = 0; const focus = () => { const g = panel.current?.querySelector('.goback'); if (!g || !openRef.current && n > 2 || document.activeElement === g || n++ > 25) return; g.focus({ preventScroll: true }); setTimeout(focus, 60); }; setTimeout(focus, 50); /* the panel can only take focus once it is visible */ };
    room.begin = begin; return () => { dead = true; offs.forEach(o => o()); S?.destroy(); showroom.open = null; unlock.current?.(); };
  }, []);
  const choose = id => { if (!room.current?.ready) { showroom.open?.(id); return; } back.current = document.activeElement; const y = sec.current.getBoundingClientRect(); if (y.top > 0 || y.bottom < innerHeight) scrollTo(sec.current, { instant: true }); if (room.current.arrive < 90) room.current.park(); room.begin(id); };
  const close = () => { if (!openRef.current) return; setOpen(null); room.current.close(calm()); setTimeout(() => { unlock.current?.(); unlock.current = null; back.current?.focus?.({ preventScroll: true }); }, calm() ? 0 : 900); };
  useEffect(() => { document.documentElement.classList.toggle('configuring', !!open); if (!open) return; const k = e => { if (document.querySelector('dialog[open]')) return; if (e.key === 'Escape') close(); const s = room.current; if (s && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); s.idle = 0; s.dragGoal += e.key === 'ArrowRight' ? .4 : -.4; } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [open]);
  const drag = useRef(null), S = () => room.current;
  const pm = e => { const s = S(); if (!s) return; const r = cv.current.getBoundingClientRect(); if (e.pointerType === 'mouse') { s.mouse.x = (e.clientX - r.left) / r.width * 2 - 1; s.mouse.y = -((e.clientY - r.top) / r.height * 2 - 1); } if (drag.current && open) { s.idle = 0; s.dragGoal = drag.current.g + (e.clientX - drag.current.x) / r.width * 6.5; if (e.pointerType === 'mouse') s.tiltGoal = Math.max(-.9, Math.min(2.6, drag.current.t + (e.clientY - drag.current.y) / r.height * 5)); } }, letGo = () => { drag.current = null; const s = S(); if (s) { s.held = false; s.idle = 0; } };
  return <section id="bikes" ref={sec} className="bikes later"><div ref={stage} className={`stage ${open ? 'conf' : ''} ${parked ? 'parked' : ''} ${flat ? 'no3d' : ''}`} onPointerMove={pm} onPointerUp={letGo} onPointerCancel={letGo}>
    <canvas ref={cv} className={open ? 'grab' : ''} aria-hidden="true" onPointerDown={e => { if (!open) return; e.currentTarget.setPointerCapture(e.pointerId); const s = S(); s.held = true; drag.current = { x: e.clientX, y: e.clientY, g: s.dragGoal, t: s.tiltGoal ?? 0 }; }} />
    <div className="bhead" inert={!!open}><Headline text="Choose your KTM" /><Paragraph>Select a bike to configure it.</Paragraph></div>
    {!ready && <span className="loading" role="status">Opening the showroom</span>}
    <div className={`tags ${BIKES.length < 4 ? 'few' : ''}`} inert={!!open || !parked && !flat}>{BIKES.map((x, i) => <button type="button" key={x.id} ref={el => { tags.current[i] = el; }} style={{ '--i': i }} aria-label={`Configure ${x.name}, ${inr(x.price)}`} onPointerEnter={e => { if (e.pointerType === 'mouse' && S()) S().hover = i; }} onPointerLeave={() => { if (S()) S().hover = -1; }} onFocus={() => { if (S()) S().hover = i; }} onBlur={() => { if (S()) S().hover = -1; }} onClick={() => { if (S()) S().hover = -1; choose(x.id); }}><img className="flat" src={x.src} alt="" loading="lazy" /><span><strong>{x.name}</strong><small>{inr(x.price)}</small><i /></span></button>)}</div>
    <aside ref={panel} className="panel" aria-label="Configurator" inert={!open} data-host="" data-on={open ? '' : undefined}><button type="button" className="goback" onClick={close}><span className="arr"><Icon n="left" /><Icon n="left" /></span><Roll>Back to all bikes</Roll></button>
      <Headline key={shown} text={b.name} as="h3" sweep /><Odometer className="price" value={inr(b.price)} />
      <div className="opt fin"><h4>Finish <span>{finishName(finish)}</span></h4><div className="sw">{FINISHES.map(f => <button type="button" key={f.id} aria-label={f.name} aria-pressed={finish === f.id} style={{ background: f.swatch }} onClick={() => { setFinish(f.id); S().setFinish(f.id); }} />)}</div></div>
      <div className="opt lit"><h4>Lighting</h4><div className="seg">{LOOKS.map(([id, n]) => <button type="button" key={id} aria-pressed={look === id} onClick={() => { setLook(id); S().lookId = id; }}>{n}</button>)}</div></div>
      <dl>{b.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div className="buy"><Button onClick={() => (inCart ? cart.set({ open: true }) : addToCart(shown, finish))}>{inCart ? 'View cart' : 'Add to cart'}</Button><p>Drag the bike to turn it all the way round.</p></div></aside>
  </div></section>;
}
