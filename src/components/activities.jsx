// عناصر مشتركة لعرض المناشط: بطاقة، جدول، تقويم، وسجل العمليات
import { useState } from 'react'
import { Activity, CalendarDays, Camera, CheckCheck, ChevronLeft, ChevronRight, Clock, FileCheck2, List, MapPin, MessageSquarePlus, Megaphone, Send, Undo2, X } from 'lucide-react'
import { GOVS, SLOTS, STATUS, TOPICS, TYPES, WEEKDAYS } from '../data/config.js'
import { ago, fmtFull, fmtLong, fmtMonthYear, fmtShort, fromDay, toDay, today } from '../lib/dates.js'
import { byId, monthGrid, statusOf } from '../lib/logic.js'
import { useStore } from '../lib/store.jsx'
import { usePortal } from './Shell.jsx'
import { Empty, Select, Status, Tabs } from './ui.jsx'

export const bySoonest = (a, b) => a.day.localeCompare(b.day) || SLOTS[a.slot].order - SLOTS[b.slot].order

export function OppCard({ a, badge }) {
  const { s } = useStore(), { open } = usePortal(), m = byId(s.mosques, a.mosqueId)
  return (
    <button type="button" className="opp" onClick={() => open(a.id)} style={{ '--c': TYPES[a.type].color }}>
      <span className="row between"><span className="type"><i />{TYPES[a.type].label}</span>{badge || <Status a={a} />}</span>
      <b>{a.title}</b><small>{TOPICS[a.topic]}</small>
      <span className="meta"><MapPin size={14} />{m.name}، {GOVS[m.gov].label}</span><span className="meta"><Clock size={14} />{fmtLong(a.day)}، {SLOTS[a.slot].label}</span>
    </button>
  )
}

export function ActivityTable({ items, hide = [], empty = 'لا توجد مناشط هنا بعد' }) {
  const { s } = useStore(), { open } = usePortal(), [n, setN] = useState(12)
  if (!items.length) return <Empty title={empty} />
  const cols = [['title', 'المنشط'], ['mosque', 'المسجد'], ['preacher', 'الداعية'], ['day', 'الموعد'], ['status', 'الحالة']].filter(([k]) => !hide.includes(k))
  return (
    <>
      <table className="stack"><thead><tr>{cols.map(([k, l]) => <th key={k}>{l}</th>)}</tr></thead>
        <tbody>{items.slice(0, n).map((a) => {
          const m = byId(s.mosques, a.mosqueId)
          const cell = { title: <button type="button" className="cell-link" onClick={() => open(a.id)}>{a.title}<small>{TYPES[a.type].label}</small></button>, mosque: <>{m.name}<small>{GOVS[m.gov].label}</small></>, preacher: byId(s.preachers, a.preacherId)?.name || 'لم يُحدد', day: <>{fmtFull(a.day)}<small>{SLOTS[a.slot].label}</small></>, status: <Status a={a} /> }
          return <tr key={a.id}>{cols.map(([k, l]) => <td key={k} data-l={l}>{cell[k]}</td>)}</tr>
        })}</tbody></table>
      {items.length > n && <button type="button" className="btn ghost more" onClick={() => setN(n + 20)}>عرض المزيد ({items.length - n})</button>}
    </>
  )
}

export function Schedule({ items, hide }) {
  const { open } = usePortal(), { s } = useStore()
  const [view, setView] = useState(innerWidth < 760 ? 'list' : 'cal'), [anchor, setAnchor] = useState(today()), [status, setStatus] = useState(''), [type, setType] = useState('')
  const list = items.filter((a) => (!status || statusOf(a) === status) && (!type || a.type === type)).sort(bySoonest)
  const move = (d) => { const x = fromDay(anchor); setAnchor(toDay(new Date(x.getFullYear(), x.getMonth() + d, 1, 12))) }
  const upcoming = list.filter((a) => a.day >= today()), past = list.filter((a) => a.day < today()).reverse()
  return (
    <div className="card">
      <div className="toolbar"><Tabs value={view} onChange={setView} items={[['cal', 'التقويم', CalendarDays], ['list', 'القائمة', List]]} />
        <Select value={status} onChange={setStatus} options={STATUS} all="كل الحالات" aria-label="الحالة" /><Select value={type} onChange={setType} options={TYPES} all="كل الأنواع" aria-label="النوع" />
        {view === 'cal' && <div className="month"><button type="button" className="icon-btn" aria-label="الشهر السابق" onClick={() => move(-1)}><ChevronRight size={18} /></button><b>{fmtMonthYear(anchor)}</b><button type="button" className="icon-btn" aria-label="الشهر التالي" onClick={() => move(1)}><ChevronLeft size={18} /></button></div>}</div>
      {view === 'cal'
        ? <div className="cal-wrap"><div className="cal">{WEEKDAYS.map((d) => <b key={d}>{d}</b>)}{monthGrid(anchor).map((d) => (
            <div key={d} className={`${d.slice(0, 7) !== anchor.slice(0, 7) ? 'out' : ''} ${d === today() ? 'today' : ''}`}><span>{fromDay(d).getDate()}</span>
              {list.filter((a) => a.day === d).map((a) => <button type="button" key={a.id} className={`ev t-${STATUS[statusOf(a)].tone}`} title={`${a.title}، ${STATUS[statusOf(a)].label}`} onClick={() => open(a.id)}><b>{byId(s.mosques, a.mosqueId).name.replace('مسجد ', '')}</b>{TYPES[a.type].label} {SLOTS[a.slot].label}</button>)}</div>))}</div></div>
        : <>{upcoming.length > 0 && <><h3 className="sub">القادمة</h3><ActivityTable items={upcoming} hide={hide} /></>}{past.length > 0 && <><h3 className="sub">السابقة</h3><ActivityTable items={past} hide={hide} /></>}{!list.length && <Empty title="لا مناشط بهذه التصفية" />}</>}
    </div>
  )
}

const LOG_IC = { request: Send, need: MessageSquarePlus, doc: Camera, approve: FileCheck2, reject: X, done: CheckCheck, publish: Megaphone, return: Undo2, cancel: X }
export const Log = ({ items }) => <ul className="log">{items.map((l) => { const I = LOG_IC[l.kind] || Activity; return <li key={l.id} className={l.kind}><i><I size={15} /></i><span>{l.text}<small>{ago(l.at)}</small></span></li> })}</ul>
export const dayBadge = (d) => <span className="daybadge"><b>{fromDay(d).getDate()}</b>{fmtShort(d).replace(/[\d\s]/g, '')}</span>
