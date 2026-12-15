// هيكل البوابات: القائمة الجانبية والشريط العلوي ومسار العرض للجنة
import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import { Bell, BookOpen, Building2, Check, ChevronDown, Home, Menu, Mic, MoonStar, PanelRightClose, Play, RotateCcw, X } from 'lucide-react'
import { GOVS } from '../data/config.js'
import { ago, fmtHijri, fmtLong, today } from '../lib/dates.js'
import { byId, mosqueStats, statusOf, summary } from '../lib/logic.js'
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
  const k = summary(s), badges = { requests: k.pending + k.newNeeds, docs: role === 'imam' ? mosqueStats(s, me).toDocument : 0 }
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
      <Guide role={role} />
      <ActivityDialog id={params.get('open')} role={role} onClose={() => open(null)} />
      <Toasts items={toasts} />
    </div>
  )
}

/** مسار العرض: يقود المحكم خطوة بخطوة في الدورة كاملة ويتتبع تقدمها من البيانات نفسها */
function Guide({ role }) {
  const st = useStore(), { s } = st, go = useNavigate(), [open, set] = useState(() => sessionStorage.getItem('guide') === '1')
  const toggle = (v) => { sessionStorage.setItem('guide', v ? '1' : '0'); set(v) }
  const j = s.journey, a = j && byId(s.activities, j.activityId)
  const at = !a || ['cancelled'].includes(a.status) ? 0 : { available: 1, pending: 2, approved: 3, awaiting_doc: 3, done: 4 }[statusOf(a)]
  const m = a && byId(s.mosques, a.mosqueId), pid = a?.preacherId || a?.suggestedPreacherId || 'p4'
  const to = (r, path, persona) => { if (persona) st.setPersona(persona); go(`/${r}${path}`) }
  const steps = [
    ['الجمعية', 'انشر فرصة لأعلى المساجد أولوية من خطة المستشار', () => to('association', '/advisor')],
    ['الداعية', 'أرسل طلب تنفيذ الفرصة', () => to('preacher', `/opportunities?open=${a.id}`, { preacherId: pid })],
    ['الجمعية', 'راجع التصريح واعتمد الطلب', () => to('association', `/requests?open=${a.id}`)],
    ['الإمام', 'انسخ الإعلان، ثم أكد التنفيذ', () => to('imam', `/schedule?open=${a.id}`, { mosqueId: a.mosqueId })],
  ]
  if (!open) return <button type="button" className="guide-fab" onClick={() => toggle(true)}><Play size={16} />مسار العرض</button>
  return (
    <section className="guide" aria-label="مسار العرض">
      <header><b>مسار العرض</b><small>{Math.min(at, 4)} من 4</small><button type="button" className="icon-btn" aria-label="إخفاء مسار العرض" onClick={() => toggle(false)}><X size={16} /></button></header>
      <ol>{steps.map(([who, text, act], i) => <li key={text} className={i < at ? 'past' : i === at ? 'now' : ''}><i>{i < at ? <Check size={12} /> : i + 1}</i><div><b>{who}</b><span>{text}</span>{i === at && <button type="button" className="btn sm" onClick={act}>انتقل إلى الخطوة</button>}</div></li>)}</ol>
      {at === 4 && <div className="guide-end"><p>ارتفعت نسبة المساجد المخدومة من <b>{j.before.coverage}%</b> إلى <b>{summary(s).coverage}%</b>، ومؤشر {m.name} من {j.before.pct}% إلى {mosqueStats(s, m).pct}%.</p><button type="button" className="btn sm" onClick={() => to('association', '/reports')}>عرض التقرير</button></div>}
    </section>
  )
}
