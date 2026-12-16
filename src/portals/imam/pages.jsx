import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, CalendarCheck, CalendarClock, Camera, Hourglass, MessageSquarePlus, Send, Target } from 'lucide-react'
import { AUDIENCES, GOVS, IMAM_HOURS, SLOTS, TOPICS, TYPES, WINDOW_DAYS } from '../../data/config.js'
import { ago, count, fmtLong, W } from '../../lib/dates.js'
import { byId, coverageLevel, imamHoursFor, mosqueStats, statusOf } from '../../lib/logic.js'
import { useStore } from '../../lib/store.jsx'
import { usePortal } from '../../components/Shell.jsx'
import { ActivityTable, bySoonest, dayBadge, Log, Schedule } from '../../components/activities.jsx'
import { Ring } from '../../components/charts.jsx'
import { Card, Empty, Field, Mark, Page, Select, Stat, Status, Tag } from '../../components/ui.jsx'
import { HoursLog } from '../association/pages.jsx'
import { FeedbackNudge } from '../../components/Feedback.jsx'

const own = (s, m) => s.activities.filter((a) => a.mosqueId === m.id)

export function Dashboard() {
  const { s } = useStore(), { me, open } = usePortal(), st = mosqueStats(s, me), l = coverageLevel(st), acts = own(s, me)
  const next = acts.filter((a) => ['approved', 'pending', 'available'].includes(statusOf(a))).sort(bySoonest), todo = acts.filter((a) => statusOf(a) === 'awaiting_doc')
  return (
    <Page title={me.name} desc={`${GOVS[me.gov].label}. الإمام: ${me.imam}.`} actions={<Link className="btn" to="/imam/needs"><MessageSquarePlus size={17} />أبلغ عن احتياج</Link>}>
      <FeedbackNudge role="imam" me={me} />
      {todo.map((a) => <div className="note warn" key={a.id}><Camera size={18} /><span>انتهى موعد «{a.title}». هل نُفذ؟</span><button className="btn sm" onClick={() => open(a.id)}>تأكيد التنفيذ</button></div>)}
      <div className="cols-1-2">
        <Card title="مؤشر المسجد" action={<Tag tone={l.tone}>{l.label}</Tag>}><div className="center"><Ring value={st.pct} size={160} label="من المستهدف" /><p>نُفذ {st.done} من {me.target} خلال آخر {WINDOW_DAYS} يومًا</p></div></Card>
        <div className="stack-col"><div className="stats three"><Stat icon={Target} label="المستهدف الشهري" value={me.target} /><Stat icon={CalendarCheck} label="المنفذة" value={st.done} note={`آخر ${WINDOW_DAYS} يومًا`} /><Stat icon={CalendarClock} label="القادمة" value={st.upcoming} /></div>
          <Card title="القادم في مسجدك">{next.length ? <ul className="next">{next.map((a) => <li key={a.id}><button type="button" onClick={() => open(a.id)}>{dayBadge(a.day)}<span><b>{a.title}</b><small>{byId(s.preachers, a.preacherId)?.name || 'بانتظار داعية'}، {fmtLong(a.day)}، {SLOTS[a.slot].label}</small></span><Status a={a} /></button></li>)}</ul> : <Empty title="لا مناشط قادمة" text="أبلغ الجمعية عن احتياج مسجدك لتنشر له فرصة." />}</Card></div>
      </div>
      <Card title="آخر المستجدات"><Log items={s.log.filter((x) => x.to.includes(`imam:${me.id}`)).slice(0, 5)} />{!s.log.some((x) => x.to.includes(`imam:${me.id}`)) && <Empty title="لا مستجدات بعد" />}</Card>
    </Page>
  )
}

const NEED_STATUS = { new: ['بانتظار الجمعية', 'amber'], converted: ['تحول إلى فرصة', 'solid'] }
export function Needs() {
  const st = useStore(), { s } = st, { me, open } = usePortal(), init = { topic: me.needs[0], type: 'kalima', slot: me.slot, audience: me.audience, note: '' }, [n, set] = useState(init), f = (k) => (v) => set({ ...n, [k]: v })
  const list = s.needs.filter((x) => x.mosqueId === me.id)
  return (
    <Page title="احتياج المسجد" desc="أخبر الجمعية بما يحتاجه المصلون، فتنشر فرصة مناسبة للدعاة.">
      <div className="cols-2"><Card title="بلاغ جديد">
        <div className="grid2"><Field label="الموضوع"><Select value={n.topic} onChange={f('topic')} options={TOPICS} /></Field><Field label="نوع المنشط"><Select value={n.type} onChange={f('type')} options={TYPES} /></Field><Field label="الوقت الأنسب"><Select value={n.slot} onChange={f('slot')} options={SLOTS} /></Field><Field label="الفئة"><Select value={n.audience} onChange={f('audience')} options={AUDIENCES} /></Field></div>
        <Field label="توضيح مختصر (اختياري)"><textarea rows={3} maxLength={200} value={n.note} onChange={(e) => f('note')(e.target.value)} /></Field>
        <button className="btn" onClick={() => { st.addNeed({ ...n, mosqueId: me.id }); st.toast('وصل بلاغك إلى الجمعية'); set(init) }}><Send size={17} />إرسال إلى الجمعية</button></Card>
        <Card title="بلاغاتك">{list.length ? <ul className="list">{list.map((x) => <li key={x.id}><div><b>{TYPES[x.type].label} في {TOPICS[x.topic]}</b>{x.note && <span>{x.note}</span>}<small>{ago(x.at)}</small></div><span className="row"><Tag tone={NEED_STATUS[x.status][1]}>{NEED_STATUS[x.status][0]}</Tag>{x.activityId && <button className="btn ghost sm" onClick={() => open(x.activityId)}>متابعة</button>}</span></li>)}</ul> : <Empty title="لا بلاغات بعد" />}</Card></div>
    </Page>
  )
}
export function ImamSchedule() {
  const { s } = useStore(), { me } = usePortal()
  return <Page title="جدول المسجد" desc="طلبات التنسيق والمواعيد المعتمدة لمسجدك."><Schedule items={own(s, me)} hide={['mosque']} /></Page>
}
export function Docs() {
  const { s } = useStore(), { me } = usePortal(), acts = own(s, me).sort(bySoonest).reverse(), todo = acts.filter((a) => ['approved', 'awaiting_doc'].includes(statusOf(a))).reverse(), done = acts.filter((a) => a.status === 'done')
  return (
    <Page title="تأكيد التنفيذ" desc="بعد كل منشط افتحه واضغط «تأكيد»، فتُحتسب ساعات الداعية وساعاتك مباشرة.">
      <Card title="بانتظار تأكيدك"><ActivityTable items={todo} hide={['mosque']} empty="لا مناشط بانتظار التأكيد" /></Card>
      <Card title={`السجل: ${count(done.length, W.activity)}`}><ActivityTable items={done} hide={['mosque']} empty="لم يُنفذ أي منشط في مسجدك بعد" /></Card>
    </Page>
  )
}

export function ImamHours() {
  const { s } = useStore(), { me } = usePortal(), h = imamHoursFor(s, me.id), acts = own(s, me).sort(bySoonest).reverse(), done = acts.filter((a) => a.status === 'done')
  const preachers = new Set(done.map((a) => a.preacherId)).size
  return (
    <Page title="ساعاتي التطوعية" desc={`يُحتسب لك ${count(IMAM_HOURS, W.hour)} عن كل منشط تؤكد تنفيذه في مسجدك: الإعلان لجماعتك، واستضافة المنشط، وتأكيده.`}>
      <div className="stats three"><Stat icon={Award} label="ساعات مستحقة" value={h.earned} /><Stat icon={Hourglass} label="ساعات متوقعة" value={h.expected} note="مناشط معتمدة قادمة" /><Stat icon={CalendarCheck} label="دعاة استضفتهم" value={preachers} /></div>
      <Card title="شهادتك"><div className="cert"><Mark size={56} /><small>شهادة شكر افتراضية</small><b>{me.imam}</b><p>إمام {me.name}، أكد تنفيذ {count(done.length, W.activity)} في مسجده، وساعاته التطوعية: {h.earned}.</p><em>نموذج للعرض، غير صادرة عن جهة رسمية</em></div></Card>
      <Card title="سجل الساعات"><HoursLog mode="imam" items={acts.filter((a) => ['done', 'approved'].includes(a.status))} /></Card>
    </Page>
  )
}
