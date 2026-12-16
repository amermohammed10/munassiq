// قياس الرضا بعد المنشط: صفحة مشتركة بين الداعية والإمام، ونتائجها تصل إلى المستشار الذكي
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Send, Smile, Star } from 'lucide-react'
import { FEEDBACK, TYPES } from '../data/config.js'
import { fmtLong } from '../lib/dates.js'
import { byId } from '../lib/logic.js'
import { useStore } from '../lib/store.jsx'
import { usePortal } from './Shell.jsx'
import { bySoonest } from './activities.jsx'
import { Card, Chips, Empty, Field, Page, Tag } from './ui.jsx'

const LABELS = ['', 'غير راضٍ', 'راضٍ قليلًا', 'مقبول', 'راضٍ', 'راضٍ جدًا']

/** المناشط المنفذة التي تخص هذا الدور، مقسومة إلى ما ينتظر التقييم وما قُيّم */
export function myFeedback(s, role, me) {
  const mine = s.activities.filter((a) => a.status === 'done' && (role === 'imam' ? a.mosqueId === me.id : a.preacherId === me.id)).sort(bySoonest).reverse()
  return { todo: mine.filter((a) => !a.feedback?.[role]), rated: mine.filter((a) => a.feedback?.[role]) }
}

export const Stars = ({ value, onChange, size = 26 }) => (
  <div className="stars" role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} من 5`}>
    {[1, 2, 3, 4, 5].map((n) => onChange
      ? <button type="button" key={n} role="radio" aria-checked={value === n} aria-label={`${n}: ${LABELS[n]}`} className={n <= value ? 'on' : ''} onClick={() => onChange(n)}><Star size={size} /></button>
      : <Star key={n} size={size} className={n <= value ? 'on' : ''} />)}
  </div>
)

/** تنبيه في لوحة الداعية أو الإمام حين توجد مناشط بانتظار التقييم */
export function FeedbackNudge({ role, me }) {
  const { s } = useStore(), n = myFeedback(s, role, me).todo.length
  if (!n) return null
  return <div className="note"><Smile size={18} /><span>{n === 1 ? 'منشط واحد بانتظار تقييمك' : `${n} مناشط بانتظار تقييمك`}. رأيك يحسّن الترشيح والتنسيق.</span><Link className="btn sm" to={`/${role}/feedback`}>قيّم الآن</Link></div>
}

function RateForm({ a, role }) {
  const st = useStore(), { s } = st, q = FEEDBACK[role], [f, set] = useState({ score: 0, tags: [], again: null, note: '' }), [err, setErr] = useState('')
  const other = role === 'imam' ? byId(s.preachers, a.preacherId)?.name : byId(s.mosques, a.mosqueId).name
  const send = () => {
    if (!f.score) return setErr('اختر درجة رضاك من 1 إلى 5')
    st.rate(a.id, role, { ...f, again: f.again !== false })
    st.toast('شكرًا لك. وصل تقييمك إلى الجمعية والمستشار الذكي')
  }
  return (
    <article className="rate">
      <header><div><b>{a.title}</b><small>{TYPES[a.type].label}، {other}، {fmtLong(a.day)}</small></div></header>
      <Field label={q.title}><div className="rate-score"><Stars value={f.score} onChange={(score) => { set({ ...f, score }); setErr('') }} /><span>{LABELS[f.score]}</span></div></Field>
      <Field label="ما الذي تحقق؟ (اختر ما ينطبق)"><Chips value={f.tags} onChange={(tags) => set({ ...f, tags })} options={q.tags} /></Field>
      <Field label={q.again}><div className="chips">{[[true, 'نعم'], [false, 'لا']].map(([v, l]) => <button type="button" key={l} aria-pressed={f.again === v} onClick={() => set({ ...f, again: v })}>{l}</button>)}</div></Field>
      <Field label="ملاحظة (اختياري)"><textarea rows={2} maxLength={200} value={f.note} onChange={(e) => set({ ...f, note: e.target.value })} placeholder={role === 'imam' ? 'مثل: نحتاج درسًا في الطهارة لكبار السن' : 'مثل: الحضور أكثر بعد العشاء'} /></Field>
      {err && <p className="err">{err}</p>}
      <button type="button" className="btn" onClick={send}><Send size={16} />إرسال التقييم</button>
    </article>
  )
}

export default function FeedbackPage({ role }) {
  const { s } = useStore(), { me } = usePortal(), { todo, rated } = myFeedback(s, role, me), [n, setN] = useState(6)
  return (
    <Page title="قياس الرضا" desc="بعد كل منشط قيّم التجربة في أقل من دقيقة. تصل النتائج إلى المستشار الذكي، فيحسّن ترشيح الدعاة ويوصي الجمعية بما يرفع جودة المناشط.">
      <Card title={todo.length ? `بانتظار تقييمك: ${todo.length}` : 'بانتظار تقييمك'}>
        {todo.length ? <div className="rate-grid">{todo.slice(0, 2).map((a) => <RateForm key={a.id} a={a} role={role} />)}</div> : <Empty title="لا مناشط بانتظار التقييم" text="شكرًا لك، قيّمت كل مناشطك المنفذة." />}
      </Card>
      <Card title="تقييماتك السابقة">
        {rated.length ? <><ul className="rated">{rated.slice(0, n).map((a) => { const f = a.feedback[role]; return (
          <li key={a.id}><span><b>{a.title}</b><small>{role === 'imam' ? byId(s.preachers, a.preacherId)?.name : byId(s.mosques, a.mosqueId).name}، {fmtLong(a.day)}</small></span><Stars value={f.score} size={16} />{f.again ? <Tag tone="green">يكرّرها</Tag> : <Tag tone="gray">لا يكرّرها</Tag>}</li>) })}</ul>
          {rated.length > n && <button className="btn ghost more" onClick={() => setN(n + 10)}>عرض المزيد</button>}</> : <Empty title="لا تقييمات بعد" />}
      </Card>
    </Page>
  )
}
export const PreacherFeedback = () => <FeedbackPage role="preacher" />
export const ImamFeedback = () => <FeedbackPage role="imam" />
