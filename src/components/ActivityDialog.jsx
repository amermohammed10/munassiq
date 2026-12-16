// نافذة المنشط: تعرض حالته وتفاصيله، وتتغير أزرارها حسب الدور
import { useRef, useState } from 'react'
import { Check, CheckCheck, Copy, ImagePlus, Send, ShieldAlert, ShieldCheck } from 'lucide-react'
import { AUDIENCES, FEEDBACK, GOVS, IMAM_HOURS, SLOTS, STATUS, TOPICS, TYPES } from '../data/config.js'
import { fmtLong, count, W } from '../lib/dates.js'
import { byId, hasConflict, matchPreachers, statusOf } from '../lib/logic.js'
import { useStore } from '../lib/store.jsx'
import { Evidence, Field, Modal, Permit, RATE_LABELS, Select, Stars, Status } from './ui.jsx'

export const OUTCOMES = { full: 'نُفذ كاملًا', partial: 'نُفذ جزئيًا', none: 'لم يُنفذ' }
const FLOW = ['available', 'pending', 'approved', 'done']
const STEP = { available: 0, pending: 1, approved: 2, awaiting_doc: 2, done: 3 }

export const copyText = async (text) => {
  try { await navigator.clipboard.writeText(text) } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text }); (document.querySelector('dialog[open]') || document.body).append(t); t.select(); document.execCommand('copy'); t.remove()
  }
}
const shrink = (file) => new Promise((res, rej) => {
  const url = URL.createObjectURL(file), im = new Image()
  im.onload = () => { const k = Math.min(1, 800 / im.width), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.7)) }
  im.onerror = rej; im.src = url
})

export function ActivityDialog({ id, role, onClose }) {
  const st = useStore(), { s } = st
  const a = id && byId(s.activities, id)
  return (
    <Modal open={!!a} onClose={onClose} title={a ? a.title : ''} wide>
      {a && <Body key={a.id + a.status} a={a} role={role} st={st} onClose={onClose} />}
    </Modal>
  )
}

function Body({ a, role, st, onClose }) {
  const { s, toast } = st
  const status = statusOf(a), m = byId(s.mosques, a.mosqueId), p = a.preacherId && byId(s.preachers, a.preacherId), at = STEP[status] ?? -1
  const facts = [
    ['المسجد', `${m.name}، ${GOVS[m.gov].label}`], ['الإمام', m.imam], ['الداعية', p?.name || 'لم يُحدد بعد'], ['النوع', TYPES[a.type].label], ['الموضوع', TOPICS[a.topic]],
    ['الجمهور', AUDIENCES[a.audience]], ['الموعد', `${fmtLong(a.day)}، ${SLOTS[a.slot].label}`], ['الساعات التطوعية', `${count(TYPES[a.type].hours, W.hour)} للداعية و${count(IMAM_HOURS, W.hour)} للإمام${status === 'done' ? '، مستحقة' : '، متوقعة'}`],
  ]
  return (
    <>
      {at >= 0 ? <ol className="flow">{FLOW.map((k, i) => <li key={k} className={i < at || status === 'done' ? 'past' : i === at ? 'now' : ''}><i>{(i < at || status === 'done') && <Check size={11} />}</i>{k === 'approved' && status === 'awaiting_doc' ? STATUS.awaiting_doc.label : STATUS[k].label}</li>)}</ol> : <p><Status a={a} /></p>}
      <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {a.doc && <div className="docbox"><Evidence photo={a.doc.photo} /><div><b>{OUTCOMES[a.doc.outcome]}</b><span>الحضور التقريبي: {a.doc.attendance}</span>{a.doc.note && <p>{a.doc.note}</p>}</div></div>}
      {a.status === 'done' && <Rated a={a} />}
      {role === 'association' && <Association {...{ a, p, status, st, onClose }} />}
      {role === 'preacher' && <Preacher {...{ a, status, st, onClose }} />}
      {role === 'imam' && s.persona.mosqueId === a.mosqueId && <Imam {...{ a, p, m, status, st, toast }} />}
    </>
  )
}

function Association({ a, p, status, st, onClose }) {
  const { s, toast } = st, [why, setWhy] = useState(''), [mode, setMode] = useState(null)
  if (status === 'pending') {
    const r = s.requests.find((x) => x.activityId === a.id && x.status === 'pending')
    const match = matchPreachers(s, a).find((x) => x.p.id === p.id)
    return (
      <div className="act">
        <div className={`note ${match.blocked ? 'bad' : 'good'}`}>{match.blocked ? <ShieldAlert size={18} /> : <ShieldCheck size={18} />}<span>تصريح منصة تيسير: <Permit value={p.permit} />{match.blocked ? `. لا يمكن الاعتماد: ${match.blocked}.` : `. لا تعارض في المواعيد. درجة الملاءمة ${match.score} من 100.`}</span></div>
        {mode === 'reject' && <Field label="سبب الاعتذار (يظهر للداعية)"><input value={why} onChange={(e) => setWhy(e.target.value)} autoFocus /></Field>}
        <div className="row">
          {mode !== 'reject' && <button className="btn" disabled={!!match.blocked} onClick={() => { st.decide(r.id, true); toast('اعتُمد الطلب وأضيف الموعد إلى جداول الأطراف الثلاثة') }}><Check size={17} />اعتماد الطلب</button>}
          <button className="btn danger" onClick={() => { if (mode !== 'reject') return setMode('reject'); st.decide(r.id, false, why || 'لم يُذكر سبب'); toast('رُفض الطلب وعادت الفرصة متاحة'); onClose() }}>{mode === 'reject' ? 'تأكيد الرفض' : 'رفض'}</button>
        </div>
      </div>
    )
  }
  if (['available', 'approved'].includes(status)) return <div className="act row"><button className="btn danger" onClick={() => { st.cancel(a.id); toast('أُلغي المنشط'); onClose() }}>إلغاء المنشط</button></div>
  return null
}

function Preacher({ a, status, st, onClose }) {
  const { s, toast } = st, me = byId(s.preachers, s.persona.preacherId)
  if (status === 'available') {
    const match = matchPreachers(s, a).find((x) => x.p.id === me.id)
    const blocked = me.permit !== 'valid' ? 'تصريحك في منصة تيسير غير سارٍ. جدده ثم أرسل الطلب.' : hasConflict(s, me.id, a.day, a.slot) ? 'لديك موعد آخر في الوقت نفسه.' : null
    return (
      <div className="act">
        <h3>ملاءمة الفرصة لك: {match.score} من 100</h3><Parts parts={match.parts} />
        {blocked && <div className="note bad"><ShieldAlert size={18} />{blocked}</div>}
        <button className="btn" disabled={!!blocked} onClick={() => { st.request(a.id, me.id); toast('أُرسل طلبك إلى الجمعية') }}><Send size={17} />إرسال طلب التنفيذ</button>
      </div>
    )
  }
  const r = s.requests.find((x) => x.activityId === a.id && x.preacherId === me.id && x.status === 'pending')
  return r ? <div className="act row"><button className="btn ghost" onClick={() => { st.withdraw(r.id); toast('سُحب الطلب'); onClose() }}>سحب الطلب</button></div> : null
}

function Imam({ a, p, m, status, st, toast }) {
  const file = useRef(null), [d, set] = useState({ outcome: 'full', attendance: '', note: '', photo: null }), [err, setErr] = useState('')
  if (!['approved', 'awaiting_doc'].includes(status)) return null
  const text = `السلام عليكم ورحمة الله وبركاته\nندعوكم لحضور ${TYPES[a.type].label} بعنوان: «${a.title}»\nيقدمها: ${p.name}\nالمكان: ${m.name}، ${GOVS[m.gov].label}\nالموعد: ${fmtLong(a.day)}، ${SLOTS[a.slot].label}`
  const none = d.outcome === 'none'
  const send = () => {
    if (!none && !(+d.attendance > 0)) return setErr('اكتب عدد الحضور التقريبي')
    st.document(a.id, { ...d, attendance: none ? 0 : +d.attendance }); toast(none ? 'سُجل أن المنشط لم يُنفذ' : 'شكرًا لك. احتُسب التنفيذ والساعات، وقيّم المنشط من «قياس الرضا»')
  }
  return (
    <div className="act">
      {status === 'approved' && <><h3>نص الإعلان للوحة المسجد أو واتساب</h3><pre className="announce">{text}</pre>
        <button className="btn ghost" onClick={async () => { await copyText(text); toast('نُسخ نص الإعلان') }}><Copy size={17} />نسخ الإعلان</button></>}
      <h3>بعد المنشط: تأكيد التنفيذ</h3>
      {status === 'approved' && <small className="muted">في التشغيل الفعلي يُفتح التأكيد بعد الموعد. هنا متاح الآن لتجربة الدورة كاملة.</small>}
      <div className="grid2"><Field label="هل نُفذ؟"><Select value={d.outcome} onChange={(outcome) => set({ ...d, outcome })} options={OUTCOMES} /></Field>
        {!none && <Field label="عدد الحضور التقريبي"><input type="number" min="1" inputMode="numeric" value={d.attendance} onChange={(e) => set({ ...d, attendance: e.target.value })} /></Field>}</div>
      {!none && <div className="upload">{d.photo && <Evidence photo={d.photo} />}<div className="row">
        <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files[0]; if (!f) return; try { const photo = await shrink(f); set((x) => ({ ...x, photo })); setErr('') } catch { setErr('تعذر فتح الصورة. اختر ملف JPG أو PNG.') } }} />
        <button className="btn ghost" onClick={() => file.current.click()}><ImagePlus size={17} />إرفاق صورة (اختياري)</button></div></div>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" onClick={send}><CheckCheck size={17} />تأكيد</button>
    </div>
  )
}

export const Parts = ({ parts }) => (
  <ul className="parts">{parts.map((x) => <li key={x.label}><span>{x.label}</span><span className="part-bar"><i style={{ width: `${x.max ? (x.points / x.max) * 100 : 0}%` }} /></span><b>{x.points}<small>/{x.max}</small></b><em>{x.why}</em></li>)}</ul>
)

/** قياس الرضا لمنشط منفذ: ما قاله الإمام والداعية، مرجعًا للجمعية */
export function Rated({ a }) {
  return (
    <div className="rated-box">{['imam', 'preacher'].map((role) => { const f = a.feedback?.[role]; return (
      <section key={role}><b>{role === 'imam' ? 'تقييم الإمام' : 'تقييم الداعية'}</b>
        {f ? <><span className="row"><Stars value={f.score} size={15} /><small>{RATE_LABELS[f.score]}</small></span>
          {f.tags.length > 0 && <ul>{f.tags.map((t) => <li key={t}>{FEEDBACK[role].tags[t]}</li>)}</ul>}
          <small>{f.again ? (role === 'imam' ? 'يودّ تكرار المنشط مع الداعية' : 'يودّ العودة إلى المسجد') : (role === 'imam' ? 'لا يودّ التكرار' : 'لا يودّ العودة')}</small>
          {f.note && <p>«{f.note}»</p>}</> : <small className="muted">لم يقيّم بعد</small>}
      </section>) })}</div>
  )
}
