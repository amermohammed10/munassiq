import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, CalendarCheck, CalendarClock, FileText, Hourglass, Plus, ShieldAlert } from 'lucide-react'
import { GOVS, SLOTS, TOPICS, TYPES, WEEKDAYS } from '../../data/config.js'
import { ago, count, fmtLong, fmtShort, today, W, weekday } from '../../lib/dates.js'
import { byId, hoursFor, matchPreachers, statusOf } from '../../lib/logic.js'
import { useStore } from '../../lib/store.jsx'
import { usePortal } from '../../components/Shell.jsx'
import { ActivityTable, bySoonest, dayBadge, OppCard, Schedule } from '../../components/activities.jsx'
import { ExportDialog, ProposeDialog } from '../../components/tools.jsx'
import { HoursLog } from '../association/pages.jsx'
import { FeedbackNudge } from '../../components/Feedback.jsx'
import { Card, Empty, Mark, Page, Permit, Select, Stat, Status, Tag } from '../../components/ui.jsx'

const scored = (s, me) => s.activities.filter((a) => a.status === 'available').map((a) => ({ a, r: matchPreachers(s, a).find((x) => x.p.id === me.id) })).sort((x, y) => y.r.score - x.r.score)
const PermitWarn = ({ me }) => me.permit !== 'valid' && <div className="note bad"><ShieldAlert size={18} /><span>تصريحك في منصة تيسير: <Permit value={me.permit} /> لا يمكنك إرسال طلبات حتى يصبح ساريًا.</span></div>

export function Dashboard() {
  const { s } = useStore(), { me, open } = usePortal(), h = hoursFor(s, me.id), mine = s.activities.filter((a) => a.preacherId === me.id)
  const next = mine.filter((a) => statusOf(a) === 'approved').sort(bySoonest)
  return (
    <Page title={`أهلًا، ${me.name}`} desc={`${GOVS[me.gov].label}. ${me.topics.map((t) => TOPICS[t]).join('، ')}.`}>
      <PermitWarn me={me} />
      <FeedbackNudge role="preacher" me={me} />
      <div className="stats four"><Stat icon={CalendarClock} label="مواعيد قادمة" value={next.length} /><Stat icon={Hourglass} label="طلبات معلقة" value={mine.filter((a) => a.status === 'pending').length} /><Stat icon={CalendarCheck} label="مناشط منفذة" value={mine.filter((a) => a.status === 'done').length} /><Stat icon={Award} label="ساعات مستحقة" value={h.earned} note={`و${h.expected} متوقعة`} /></div>
      <Card title="الأنسب لك الآن" action={<Link className="link" to="/preacher/opportunities">كل الفرص</Link>}>
        <div className="opp-grid">{scored(s, me).slice(0, 3).map(({ a, r }) => <OppCard key={a.id} a={a} badge={<Tag tone={a.suggestedPreacherId === me.id ? 'copper' : 'green'}>{a.suggestedPreacherId === me.id ? 'رشحك المستشار' : 'ملاءمة'} {r.score}</Tag>} />)}</div>
      </Card>
      <Card title="مواعيدك القادمة">{next.length ? <ul className="next">{next.map((a) => <li key={a.id}><button type="button" onClick={() => open(a.id)}>{dayBadge(a.day)}<span><b>{a.title}</b><small>{byId(s.mosques, a.mosqueId).name}، {fmtLong(a.day)}، {SLOTS[a.slot].label}</small></span></button></li>)}</ul> : <Empty title="لا مواعيد قادمة" text="اختر فرصة مناسبة، أو اقترح منشطًا جديدًا." />}</Card>
    </Page>
  )
}

export function Opportunities() {
  const { s } = useStore(), { me } = usePortal(), [add, setAdd] = useState(false), [gov, setGov] = useState(''), [type, setType] = useState(''), [mosque, setMosque] = useState(''), [day, setDay] = useState('')
  const list = scored(s, me).filter(({ a }) => { const m = byId(s.mosques, a.mosqueId); return (!gov || m.gov === gov) && (!type || a.type === type) && (!mosque || m.id === mosque) && (!day || weekday(a.day) === +day) })
  return (
    <Page title="الفرص المتاحة" desc="مرتبة حسب ملاءمتها لك. لم تجد ما يناسبك؟ اقترح منشطًا." actions={<button className="btn" onClick={() => setAdd(true)}><Plus size={17} />اقتراح منشط جديد</button>}>
      <PermitWarn me={me} />
      <div className="toolbar"><Select value={gov} onChange={setGov} options={GOVS} all="كل المدن" aria-label="المدينة" /><Select value={mosque} onChange={setMosque} options={Object.fromEntries(s.mosques.map((m) => [m.id, m.name]))} all="كل المساجد" aria-label="المسجد" /><Select value={type} onChange={setType} options={TYPES} all="كل الأنواع" aria-label="النوع" /><Select value={day} onChange={setDay} options={Object.fromEntries(WEEKDAYS.map((d, i) => [i, d]))} all="كل الأيام" aria-label="اليوم" /></div>
      <ProposeDialog open={add} onClose={() => setAdd(false)} me={me} />
      {list.length ? <div className="opp-grid">{list.map(({ a, r }) => <OppCard key={a.id} a={a} badge={<Tag tone={a.suggestedPreacherId === me.id ? 'copper' : r.score >= 70 ? 'green' : 'gray'}>{a.suggestedPreacherId === me.id ? 'رشحك المستشار' : 'ملاءمة'} {r.score}</Tag>} />)}</div> : <Empty title="لا فرص بهذه التصفية" text="وسّع التصفية أو عد لاحقًا." />}
    </Page>
  )
}

export function Requests() {
  const { s } = useStore(), { me, open } = usePortal(), list = s.requests.filter((r) => r.preacherId === me.id)
  return (
    <Page title="طلباتي"><Card>{list.length ? <ul className="list">{list.map((r) => { const a = byId(s.activities, r.activityId), same = a.preacherId === me.id; return <li key={r.id}><div><b>{a.title}</b><span>{byId(s.mosques, a.mosqueId).name}، {fmtShort(a.day)} {SLOTS[a.slot].label}</span><small>أُرسل {ago(r.at)}{r.reason && `. السبب: ${r.reason}`}</small></div><span className="row">{r.status === 'approved' && same ? <Status a={a} /> : <Status value={r.status} />}{same && <button className="btn ghost sm" onClick={() => open(a.id)}>التفاصيل</button>}</span></li> })}</ul> : <Empty title="لم ترسل أي طلب بعد" text="ابدأ من الفرص المتاحة." />}</Card></Page>
  )
}
export function MySchedule() {
  const { s } = useStore(), { me } = usePortal(), [ex, setEx] = useState(false), items = s.activities.filter((a) => a.preacherId === me.id)
  return <Page title="جدولي" actions={<button className="btn ghost" onClick={() => setEx(true)}><FileText size={17} />تصدير Word</button>}><Schedule items={items} hide={['preacher']} /><ExportDialog open={ex} onClose={() => setEx(false)} items={items} who={me.name} /></Page>
}

export function Record() {
  const { s } = useStore(), { me } = usePortal(), h = hoursFor(s, me.id), mine = s.activities.filter((a) => a.preacherId === me.id).sort(bySoonest).reverse(), done = mine.filter((a) => a.status === 'done')
  const villages = new Set(done.filter((a) => byId(s.mosques, a.mosqueId).setting !== 'center').map((a) => a.mosqueId)).size, level = [50, 25, 10].find((x) => h.earned >= x)
  return (
    <Page title="سجلي وساعاتي" desc="تُستحق الساعات بعد أن يؤكد الإمام تنفيذ المنشط.">
      <div className="stats three"><Stat icon={Award} label="ساعات مستحقة" value={h.earned} /><Stat icon={Hourglass} label="ساعات متوقعة" value={h.expected} /><Stat icon={CalendarCheck} label="مساجد طرفية وقرى خدمتها" value={villages} /></div>
      <div className="cols-2"><Card title="شهادتك"><div className="cert"><Mark size={56} /><small>شهادة شكر افتراضية</small><b>{me.name}</b><p>قدّم {count(done.length, W.activity)} بمجموع {count(h.earned, W.hour)} تطوعية{level ? `، وتجاوز ${level} ساعة` : ''}.</p><em>نموذج للعرض، غير صادرة عن جهة رسمية</em></div></Card>
        <Card title="إنجازاتك"><ul className="ach">{[[`أتممت ${level || 10} ساعات فأكثر`, h.earned >= 10], ['خدمت مسجدًا في قرية أو حي طرفي', villages > 0], ['نفذت 5 مناشط معتمدة', done.length >= 5], ['قدمت نوعين من المناشط أو أكثر', new Set(done.map((a) => a.type)).size > 1]].map(([t, ok]) => <li key={t} className={ok ? 'ok' : ''}><Award size={18} />{t}</li>)}</ul></Card></div>
      <Card title="سجل الساعات"><HoursLog mode="preacher" items={mine.filter((a) => ['done', 'approved'].includes(a.status))} /></Card>
      <Card title="المناشط المنفذة"><ActivityTable items={done} hide={['preacher']} /></Card>
    </Page>
  )
}
