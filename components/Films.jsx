'use client';
import { useEffect, useRef, useState } from 'react';
import { Film, filmSets } from '../lib/film';
import { pinned, near, lerp, smooth, isTouch } from '../lib/scroll';
import { ui } from '../lib/store';
import { Headline, Paragraph, Odometer, Icon } from './Text';

function useFilm(kind, tall, view, preload) {
  const sec = useRef(null), cv = useRef(null), cb = useRef(null);
  useEffect(() => { const f = new Film(cv.current, filmSets(kind, tall), { view }); const offs = [pinned(sec.current, p => { f.progress = p; cb.current?.(p); }), near(sec.current, '100% 0px', on => f.setFar(!on)), near(sec.current, preload, on => on && f.start())]; return () => { offs.forEach(o => o()); f.destroy(); }; }, []);
  return { sec, cv, cb };
}
const MSG = [[0, .14, 'centre', 'KTM Bikeville', ['Ready to Race'], 'Scroll to begin the ride.'], [.18, .42, 'left', null, ['Engineered', 'in Austria'], 'Every KTM begins with obsessive engineering: race-proven parts, built to outlast the road.'], [.46, .7, 'right', null, ['Built for', 'Every Terrain'], "From city streets to backcountry trails, there's a KTM designed for how you ride."], [.74, 2, 'left', null, ['Join the', 'Orange Army'], 'Millions of riders worldwide trust KTM to deliver on the promise: Ready to Race.']];
export function Hero() {
  const { sec, cv, cb } = useFilm('hero', true, null, '0px'), [on, setOn] = useState(0);
  useEffect(() => { cb.current = p => setOn(MSG.findIndex(m => p >= m[0] && p <= m[1])); }, []);
  return <section id="home" ref={sec} className="hero" data-shade={on === 1 || on === 3 ? 'l' : on === 2 ? 'r' : 'c'}><div className="stage">
    <picture><source media="(max-width: 600px) and (orientation: portrait)" srcSet="/film/hero/tall/000.webp?v=5" /><img src="/film/hero/full/000.webp?v=5" alt="The Bikeville showroom at night, seen from the wet street" fetchPriority="high" /></picture><canvas ref={cv} aria-hidden="true" /><i className="shade" />
    {MSG.map(([, , side, kick, head, text], i) => <div key={i} className={`msg ${side}`} data-host="" data-on={on === i ? '' : undefined} aria-hidden={on !== i}>{kick && <span className="kick">{kick}</span>}<Headline as={i ? 'h2' : 'h1'} text={head} className={i ? '' : 'xl'} /><Paragraph>{text}</Paragraph></div>)}
    <ul className="stats">{[['trophy', '25+', 'Years racing'], ['gauge', '500+', 'Bikes delivered'], ['pin', '50+', 'Cities served']].map(([ic, n, l]) => <li key={l}><Icon n={ic} s={26} /><div><Odometer value={n} /><small>{l}</small></div></li>)}</ul>
    <span className={`cue-down ${on === 0 ? '' : 'off'}`} aria-hidden="true"><Icon n="down" s={18} /><Icon n="down" s={18} /></span></div></section>;
}
// on narrow screens the view travels along the loose parts
const PAN = [[0, .5], [.24, .5], [.34, .2], [.46, .42], [.58, .72], [.68, .8], [.8, .5], [1, .5]];
const pan = (p, W, H, ar) => { if (W / H >= ar) return null; if (W / H > 1.15) return { w: W, focus: .5 }; let i = 0; while (i < PAN.length - 2 && p > PAN[i + 1][0]) i++; const [a, b] = [PAN[i], PAN[i + 1]]; const focus = lerp(a[1], b[1], smooth(a[0], b[0], p)); const zoom = smooth(.1, .3, p) * (1 - smooth(.72, .92, p)), full = Math.min(H * ar, W * 2.6), whole = Math.min(full, W * 1.55); return { w: lerp(Math.max(whole, W), full, zoom), focus }; };
const CAPS = [[0, ['Built for', 'the Dirt'], 'Every KTM is tested where it matters most, off the tarmac.'], [.34, ['Engineered to', 'Push Limits'], 'Precision suspension and race-bred power, ready for any terrain.'], [.67, ['Ready When', 'You Are'], 'From the showroom to the trail, in one ride.']];
export function Engineering() {
  const { sec, cv, cb } = useFilm('eng', false, pan, '250% 0px'), [on, setOn] = useState(0);
  useEffect(() => { cb.current = p => setOn(p < .34 ? 0 : p < .67 ? 1 : 2); }, []);
  return <section id="engineering" ref={sec} className="eng later"><div className="stage"><canvas ref={cv} role="img" aria-label="A 1390 Super Duke R comes apart in mid-air, its parts are named, and it goes back together" /><i className="shade" />{CAPS.map(([, h, t], i) => <div key={i} className="cap" data-host="" data-on={on === i ? '' : undefined} aria-hidden={on !== i}><Headline text={h} /><Paragraph>{t}</Paragraph></div>)}</div></section>;
}
