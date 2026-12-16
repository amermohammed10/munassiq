import { useEffect, useId, useRef, useState } from 'react'
import { Ban, CalendarCheck, CircleCheckBig, CircleDashed, Camera, Eye, Hourglass, Inbox, Star, X } from 'lucide-react'
import { PERMIT, STATUS } from '../data/config.js'
import { statusOf } from '../lib/logic.js'

/** علامة منسق الداعية الذكي: قوس محراب بخطوط شريطية نحاسية ونقطتين خضراوين، قريبة من روح شعار هداة */
export function Mark({ size = 36, dots = '#1fa283' }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a8734d" /><stop offset=".55" stopColor="#d3a27b" /></linearGradient></defs>
      <path d="M35 1.5l1 6h-2z" fill="#c8956c" /><circle cx="35" cy="9.6" r="2.7" fill="#c8956c" />
      <path d="M50 27c-.5-7-6-8-9.500-10-3.500-2-4.700-3.500-5.500-5.500-.8 2-2 3.500-5.500 5.500C25 19.500 20 20.500 20 29v17c0 7 5 9 13 11.500 8 2.500 14 4 16 6" fill="none" stroke="#c8956c" strokeWidth="3.400" strokeLinecap="round" />
      <path d="M27 25c1 7 22 5 23 17-5-7-22-4-23-17z" fill={`url(#${id})`} /><path d="M27 37c1 7 22 5 23 17-5-7-22-4-23-17z" fill={`url(#${id})`} />
      <path d="M12 41l4 4.500-4 4.500-4-4.500zM12 51.500l4 4.500-4 4.500-4-4.500z" fill={dots} />
    </svg>
  )
}
export const Brand = ({ size = 36, sub }) => (
  <span className="brand"><Mark size={size} /><span><b>منسق الداعية الذكي</b>{sub && <small>{sub}</small>}</span></span>
)

const ICONS = { available: CircleDashed, pending: Hourglass, approved: CalendarCheck, awaiting_doc: Camera, awaiting_review: Eye, done: CircleCheckBig, rejected: X, cancelled: Ban }
export const Tag = ({ tone = 'gray', children }) => <span className={`tag t-${tone}`}>{children}</span>
export const Status = ({ a, value }) => {
  const k = value || statusOf(a), I = ICONS[k]
  return <span className={`tag t-${STATUS[k].tone}`}><I size={13} />{STATUS[k].label}</span>
}
export const Permit = ({ value }) => <Tag tone={PERMIT[value].tone}>{PERMIT[value].label}</Tag>

export const Page = ({ title, desc, actions, children }) => (
  <div className="page">
    <header className="page-head"><div><h1>{title}</h1>{desc && <p>{desc}</p>}</div>{actions && <div className="row">{actions}</div>}</header>
    {children}
  </div>
)
export const Card = ({ title, action, children, className = '' }) => (
  <section className={`card ${className}`}>{title && <header><h2>{title}</h2>{action}</header>}{children}</section>
)
export const Empty = ({ title, text, children }) => <div className="empty"><Inbox size={26} /><b>{title}</b>{text && <p>{text}</p>}{children}</div>

/** رقم يعد تصاعديًا عند تغيره */
export function Num({ value }) {
  const [v, set] = useState(value), prev = useRef(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) { prev.current = value; set(value); return }
    const from = prev.current, t0 = performance.now(); let id
    const tick = (t) => { const k = Math.min(1, (t - t0) / 700); set(Math.round(from + (value - from) * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(tick); else prev.current = value }
    id = requestAnimationFrame(tick)
    const end = setTimeout(() => { prev.current = value; set(value) }, 900)
    return () => { cancelAnimationFrame(id); clearTimeout(end) }
  }, [value])
  return v
}
export const Stat = ({ icon: I, label, value, unit, note }) => (
  <div className="stat"><span className="stat-ic"><I size={18} /></span><small>{label}</small><strong><Num value={value} />{unit}</strong>{note && <em>{note}</em>}</div>
)
export const Meter = ({ value, tone = '' }) => <div className={`meter ${tone}`} role="img" aria-label={`${value}%`}><i style={{ width: `${value}%` }} /></div>

export function Modal({ open, onClose, title, children, footer, wide }) {
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  return (
    <dialog ref={ref} className={wide ? 'wide' : ''} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => e.target === ref.current && onClose()}>
      {open && <div className="modal"><header><h2>{title}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق"><X size={18} /></button></header><div className="modal-body">{children}</div>{footer && <footer>{footer}</footer>}</div>}
    </dialog>
  )
}
export const Field = ({ label, children, hint }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
export const Select = ({ value, onChange, options, all, ...r }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} {...r}>
    {all && <option value="">{all}</option>}
    {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v.label || v}</option>)}
  </select>
)
export const Tabs = ({ value, onChange, items }) => (
  <div className="tabs" role="tablist">{items.map(([k, l, I, n]) => <button type="button" key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}>{I && <I size={16} />}{l}{n > 0 && <span className="count">{n}</span>}</button>)}</div>
)
export const Chips = ({ value, onChange, options }) => (
  <div className="chips">{Object.entries(options).map(([k, v]) => { const on = value.includes(k); return <button type="button" key={k} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])}>{v.label || v}</button> })}</div>
)

export const Toasts = ({ items }) => <div className="toasts" role="status">{items.map((t) => <div key={t.id} className={`toast ${t.tone}`}><CircleCheckBig size={17} />{t.text}</div>)}</div>

/** الشاهد: صورة رفعها الإمام، أو رسم موسوم بأنه تجريبي */
export const RATE_LABELS = ['', 'غير راضٍ', 'راضٍ قليلًا', 'مقبول', 'راضٍ', 'راضٍ جدًا']
export const Stars = ({ value, onChange, size = 26 }) => (
  <div className="stars" role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} من 5`}>
    {[1, 2, 3, 4, 5].map((n) => onChange
      ? <button type="button" key={n} role="radio" aria-checked={value === n} aria-label={`${n}: ${RATE_LABELS[n]}`} className={n <= value ? 'on' : ''} onClick={() => onChange(n)}><Star size={size} /></button>
      : <Star key={n} size={size} className={n <= value ? 'on' : ''} />)}
  </div>
)

export const Evidence = ({ photo }) => photo && photo !== 'sample'
  ? <img className="evidence" src={photo} alt="شاهد التنفيذ الذي رفعه الإمام" />
  : (
    <svg className="evidence" viewBox="0 0 320 180" role="img" aria-label="شاهد تجريبي مرسوم">
      <rect width="320" height="180" fill="#174f44" /><path d="M118 130V62c0-22 24-24 42-44 18 20 42 22 42 44v68z" fill="#e8d3bf" /><path d="M134 130V70c0-16 14-18 26-32 12 14 26 16 26 32v60z" fill="#c8956c" />
      <path d="M20 130V74c0-12 12-14 20-24 8 10 20 12 20 24v56zM260 130V74c0-12 12-14 20-24 8 10 20 12 20 24v56z" fill="#1f6a5b" /><rect y="130" width="320" height="50" fill="#0f3b33" />
      <circle cx="160" cy="92" r="10" fill="#f6ece2" /><path d="M142 130c0-18 8-26 18-26s18 8 18 26z" fill="#f6ece2" />
      {[36, 76, 116, 204, 244, 284].map((x, i) => <g key={x} fill={i % 2 ? '#9fc7ba' : '#cfe3dc'}><circle cx={x} cy="142" r="8" /><path d={`M${x - 15} 172c0-15 7-21 15-21s15 6 15 21z`} /></g>)}
      <text x="306" y="22" fill="#fff" fontSize="12" textAnchor="start" direction="rtl">شاهد تجريبي</text>
    </svg>
  )
