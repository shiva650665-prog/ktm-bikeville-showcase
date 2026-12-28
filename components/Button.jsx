'use client';
import { useCue } from '../lib/cue';
import { isTouch } from '../lib/scroll';
import { Icon, Roll } from './Text';
export default function Button({ children, kind = 'orange', halo, icon = 'right', href, onClick, className = '', ...rest }) {
  const ref = useCue(), T = href ? 'a' : 'button';
  const move = e => { if (e.pointerType !== 'mouse' || isTouch()) return; const b = ref.current, r = b.getBoundingClientRect(), k = v => Math.max(-9, Math.min(9, v * .22)); b.style.setProperty('--mx', k(e.clientX - r.left - r.width / 2) + 'px'); b.style.setProperty('--my', k(e.clientY - r.top - r.height / 2) + 'px'); };
  const leave = () => { ref.current.style.setProperty('--mx', '0px'); ref.current.style.setProperty('--my', '0px'); };
  const down = e => { const b = ref.current, r = b.getBoundingClientRect(), s = document.createElement('i'); s.className = 'ripple'; s.style.left = e.clientX - r.left + 'px'; s.style.top = e.clientY - r.top + 'px'; b.append(s); setTimeout(() => s.remove(), 700); b.classList.remove('shock'); void b.offsetWidth; b.classList.add('shock'); };
  return <T ref={ref} href={href} type={href ? undefined : 'button'} onClick={onClick} className={`btn ${kind} ${halo ? 'halo' : ''} ${className}`} onPointerMove={move} onPointerLeave={leave} onPointerDown={down} {...rest}><span className="pill"><span className="flood" /><Roll>{children}</Roll><span className="wheel"><Icon n={icon} s={18} /><Icon n={icon} s={18} /></span></span></T>;
}
export function IconButton({ icon, label, move = 'none', className = '', children, ...rest }) {
  const enter = e => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--ex', (e.clientX - r.left) / r.width * 100 + '%'); e.currentTarget.style.setProperty('--ey', (e.clientY - r.top) / r.height * 100 + '%'); };
  return <button type="button" aria-label={label} className={`iconbtn m-${move} ${className}`} onPointerEnter={enter} onPointerLeave={enter} {...rest}><span className="fillup" />{children}<Icon n={icon} /></button>;
}
