// هيكل البوابات: القائمة الجانبية والشريط العلوي ومسار العرض للجنة
import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import { Bell, BookOpen, Building2, Check, ChevronDown, ChevronLeft, ChevronRight, Home, Menu, Mic, MoonStar, PanelRightClose, Play, RotateCcw, X } from 'lucide-react'
import { GOVS } from '../data/config.js'
import { ago, fmtHijri, fmtLong, today } from '../lib/dates.js'
import { byId, mosqueStats, summary } from '../lib/logic.js'
import { useStore } from '../lib/store.jsx'
import { ActivityDialog } from './ActivityDialog.jsx'
import { Brand, Empty, Toasts } from './ui.jsx'

export const ROLES = {
  association: { label: 'الجمعية', icon: Building2, text: 'تنشر المناشط وتعتمد الطلبات' },
  preacher: { label: 'الداعية', icon: Mic, text: 'يختار فرصة أو يقترح منشطًا' },
  imam: { label: 'الإمام', icon: MoonStar, text: 'يبلغ عن احتياجه ويؤكد التنفيذ' },
}
export const usePortal = () => useOutletContext()

function Drop({ button, children, label }) {
  const [open, set] = useState(false)
  return (
    <div className="drop" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && set(false)} onKeyDown={(e) => e.key === 'Escape' && set(false)}>
      <button type="button" className="drop-btn" aria-expanded={open} aria-label={label} onClick={() => set(!open)}>{button}</button>
      {open && <div className="drop-menu" tabIndex={-1} onClick={(e) => e.target.closest('[data-close]') && set(false)}>{children}</div>}
    </div>
  )
}

export default function Shell({ role, nav }) {
  const st = useStore(), { s, toasts, toast } = st, go = useNavigate(), loc = useLocation()
  const [mini, setMini] = useState(false), [side, setSide] = useState(false), [params, setParams] = useSearchParams()
  const me = role === 'preacher' ? byId(s.preachers, s.persona.preacherId) : role === 'imam' ? byId(s.mosques, s.persona.mosqueId) : null
  const key = role === 'association' ? role : `${role}:${me.id}`
  const notes = s.log.filter((l) => l.to.includes(key)), unread = notes.filter((l) => l.at > (s.seen[key] || 0)).length
  const name = role === 'association' ? 'منسق الجمعية' : role === 'preacher' ? me.name : me.imam
  const sub = role === 'association' ? 'حساب تجريبي' : role === 'preacher' ? GOVS[me.gov].label : me.name
  const toRate = role === 'association' ? 0 : s.activities.filter((a) => a.status === 'done' && !a.feedback?.[role] && (role === 'imam' ? a.mosqueId === me.id : a.preacherId === me.id)).length
  const k = summary(s), badges = { requests: k.pending + k.newNeeds, docs: role === 'imam' ? mosqueStats(s, me).toDocument : 0, feedback: toRate }
  const open = (id) => setParams((p) => { id ? p.set('open', id) : p.delete('open'); return p }, { replace: !id })
  const R = ROLES[role].icon

  return (
    <div className={`shell ${mini ? 'mini' : ''} ${side ? 'side-open' : ''}`}>
      <aside className="side">
        <Link to="/" className="side-brand" aria-label="الصفحة الرئيسية"><Brand size={40} sub={`بوابة ${ROLES[role].label}`} /></Link>
        <nav onClick={() => setSide(false)}>{nav.map(([to, label, I, badge]) => <NavLink key={to} to={`/${role}${to && `/${to}`}`} end={!to} title={label}><I size={19} /><span>{label}</span>{badges[badge] > 0 && <em>{badges[badge]}</em>}</NavLink>)}</nav>
        <div className="side-foot"><button type="button" onClick={() => setMini(!mini)} className="hide-m"><PanelRightClose size={19} /><span>طي القائمة</span></button><Link to="/guide"><BookOpen size={19} /><span>دليل الاستخدام</span></Link><Link to="/"><Home size={19} /><span>الصفحة الرئيسية</span></Link></div>
      </aside>
      <button type="button" className="scrim" aria-label="إغلاق القائمة" onClick={() => setSide(false)} />
      <div className="main">
        <header className="top">
          <button type="button" className="icon-btn show-m" aria-label="فتح القائمة" onClick={() => setSide(true)}><Menu size={20} /></button>
          <div className="top-date"><b>{fmtLong(today())}</b><small>{fmtHijri(today())}</small></div>
          <div className="role-switch" role="group" aria-label="تبديل الدور">{Object.entries(ROLES).map(([r, x]) => <button type="button" key={r} aria-pressed={r === role} onClick={() => go(`/${r}`)}><x.icon size={16} /><span>{x.label}</span></button>)}</div>
          <Drop label={`الإشعارات، ${unread} جديدة`} button={<span className="bell"><Bell size={19} />{unread > 0 && <em>{unread > 9 ? '9+' : unread}</em>}</span>}>
            <div className="menu-head"><b>الإشعارات</b>{unread > 0 && <button type="button" className="link" onClick={() => st.markSeen(key)}>تحديد الكل كمقروء</button>}</div>
            {notes.length ? <ul className="notes">{notes.slice(0, 7).map((l) => <li key={l.id} className={l.at > (s.seen[key] || 0) ? 'new' : ''}>{l.text}<small>{ago(l.at)}</small></li>)}</ul> : <Empty title="لا إشعارات بعد" />}
          </Drop>
          <Drop label="الملف الشخصي" button={<span className="me"><i><R size={17} /></i><span><b>{name}</b><small>{sub}</small></span><ChevronDown size={15} /></span>}>
            {role !== 'association' && <><div className="menu-head"><b>{role === 'preacher' ? 'تجربة المنصة بحساب داعية آخر' : 'تجربة المنصة بحساب إمام آخر'}</b></div>
              <div className="people">{(role === 'preacher' ? s.preachers : s.mosques).map((x) => <button type="button" data-close key={x.id} className={x.id === me.id ? 'on' : ''} onClick={() => { st.setPersona(role === 'preacher' ? { preacherId: x.id } : { mosqueId: x.id }); go(`/${role}`) }}>{x.name}<small>{GOVS[x.gov].label}</small></button>)}</div></>}
            <button type="button" data-close className="menu-item" onClick={() => { st.reset(); toast('عادت البيانات التجريبية إلى حالتها الأولى'); go(`/${role}`) }}><RotateCcw size={16} />إعادة ضبط البيانات التجريبية</button>
            <Link className="menu-item" to="/"><Home size={16} />الصفحة الرئيسية</Link>
          </Drop>
        </header>
        <main key={loc.pathname + key}><Suspense fallback={<div className="page"><div className="skeleton" /></div>}><Outlet context={{ open, role, me }} /></Suspense></main>
        <p className="disclaimer">نموذج أولي استعراضي. جميع الأسماء والأرقام افتراضية، والتغييرات محفوظة في متصفحك فقط.</p>
      </div>
      <Tour />
      <ActivityDialog id={params.get('open')} role={role} onClose={() => open(null)} />
      <Toasts items={toasts} />
    </div>
  )
}

/** محطات مسار العرض: جولة سريعة على أهم صفحات المنصة أمام اللجنة */
const TOUR = [
  { n: 1, who: 'الجمعية', title: 'لوحة الجمعية', text: 'صورة عامة: المساجد المخدومة والطلبات والساعات.', to: '/association' },
  { n: 2, who: 'الجمعية', title: 'المستشار الذكي', sub: 'تحليل الاحتياج', text: 'المساجد الأحوج أولًا مع السبب، وخطة جاهزة، ورضا الأئمة والدعاة.', to: '/association/advisor?tab=need' },
  { n: 2, sub: 'ترشيح الدعاة', text: 'الداعية الأنسب لكل مسجد، مع نقاط كل بند ومنها رضا الأئمة.', to: '/association/advisor?tab=match' },
  { n: 2, sub: 'إعداد فرصة', text: 'عناوين مقترحة تتحول إلى فرصة بضغطة.', to: '/association/advisor?tab=idea' },
  { n: 3, who: 'الجمعية', title: 'المناشط والفرص', text: 'إضافة منشط، أو رفع جدول Excel كاملًا.', to: '/association/opportunities' },
  { n: 4, who: 'الجمعية', title: 'طلبات التنسيق', text: 'اعتماد الطلب بعد فحص تصريح تيسير وعدم التعارض.', to: '/association/requests' },
  { n: 5, who: 'الجمعية', title: 'الساعات التطوعية', text: 'ساعات الدعاة والأئمة، حافز للطرفين.', to: '/association/hours' },
  { n: 6, who: 'الداعية', title: 'بوابة الداعية', sub: 'لوحتي', text: 'الفرص الأنسب له والقريبة منه، ومواعيده.', to: '/preacher', persona: { preacherId: 'p4' } },
  { n: 6, sub: 'قياس الرضا', text: 'يقيّم التجربة بعد المنشط في أقل من دقيقة.', to: '/preacher/feedback', persona: { preacherId: 'p4' } },
  { n: 7, who: 'الإمام', title: 'بوابة الإمام', sub: 'لوحة المسجد', text: 'مؤشر المسجد، وإعلان جاهز، وتأكيد التنفيذ بضغطة.', to: '/imam', persona: { mosqueId: 'm6' } },
  { n: 7, sub: 'قياس الرضا', text: 'يقيّم المنشط، فيصل تقييمه إلى المستشار الذكي.', to: '/imam/feedback', persona: { mosqueId: 'm6' } },
]
const GROUPS = TOUR.reduce((g, t, i) => { (g[t.n - 1] ||= { ...t, steps: [] }).steps.push(i); return g }, [])

/** مسار العرض: زر واحد ينقل بين محطات الجولة. يعمل أيضًا بمفاتيح الأسهم وPageDown/PageUp (ومنها أجهزة التحكم بالعرض) */
function Tour() {
  const st = useStore(), go = useNavigate()
  const [open, setOpen] = useState(() => sessionStorage.getItem('tour-open') === '1')
  const [at, setAt] = useState(() => +(sessionStorage.getItem('tour-at') ?? -1))
  const toggle = (v) => { sessionStorage.setItem('tour-open', v ? '1' : '0'); setOpen(v) }
  const jump = (i) => {
    const t = TOUR[i]
    if (!t) return
    if (t.persona) st.setPersona(t.persona)
    sessionStorage.setItem('tour-at', i); setAt(i); go(t.to)
  }
  const next = TOUR[at + 1], cur = TOUR[at]
  useEffect(() => {
    if (!open) return
    const key = (e) => {
      if (e.target.closest('input, textarea, select, [contenteditable]') || e.altKey || e.ctrlKey || e.metaKey) return
      if (['PageDown', 'ArrowLeft'].includes(e.key) && at < TOUR.length - 1) { e.preventDefault(); jump(at + 1) }
      if (['PageUp', 'ArrowRight'].includes(e.key) && at > 0) { e.preventDefault(); jump(at - 1) }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open, at])
  if (!open) return <button type="button" className="guide-fab" onClick={() => toggle(true)}><Play size={16} />مسار العرض</button>
  const label = (t) => t.sub || t.title
  return (
    <section className="guide tour" aria-label="مسار العرض">
      <header><b>مسار العرض</b><small>{Math.max(0, TOUR[at]?.n || 0)} من {GROUPS.length}</small><button type="button" className="icon-btn" aria-label="إخفاء مسار العرض" onClick={() => toggle(false)}><X size={16} /></button></header>
      <ol>{GROUPS.map((g) => { const past = g.steps.every((i) => i < at), now = g.steps.includes(at); return (
        <li key={g.n} className={past ? 'past' : now ? 'now' : ''}><i>{past ? <Check size={12} /> : g.n}</i><div>
          <button type="button" className="tour-go" onClick={() => jump(g.steps[0])}><b>{g.title}</b><small>{g.who}</small></button>
          {g.steps.length > 1 && <span className="tour-subs">{g.steps.map((i) => <button type="button" key={i} aria-current={i === at} className={i < at ? 'done' : ''} onClick={() => jump(i)}>{TOUR[i].sub}</button>)}</span>}
        </div></li>) })}</ol>
      {cur && <p className="tour-say">{cur.text}</p>}
      <div className="tour-nav">
        <button type="button" className="btn ghost sm" disabled={at <= 0} onClick={() => jump(at - 1)} aria-label="المحطة السابقة"><ChevronRight size={16} />السابق</button>
        {next ? <button type="button" className="btn sm" onClick={() => jump(at + 1)}>{at < 0 ? 'ابدأ الجولة' : `التالي: ${label(next)}`}<ChevronLeft size={16} /></button>
          : <button type="button" className="btn sm" onClick={() => { sessionStorage.setItem('tour-at', -1); setAt(-1); toggle(false) }}><Check size={16} />انتهت الجولة</button>}
      </div>
    </section>
  )
}
