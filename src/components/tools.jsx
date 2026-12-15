// أدوات تختصر العمل: رفع جدول جاهز، وتصدير الجدول المعتمد إلى Word، واقتراح الداعية لمنشط جديد
import { useMemo, useRef, useState } from 'react'
import { Check, Download, FileSpreadsheet, FileText, Send, ShieldAlert, Upload } from 'lucide-react'
import { GOVS, SLOTS, TOPICS, TYPES, WEEKDAYS } from '../data/config.js'
import { addDays, fmtFull, fmtMonthYear, fromDay, toDay, today, weekday } from '../lib/dates.js'
import { byId, distanceKm, hasConflict, statusOf, suggestTitles } from '../lib/logic.js'
import { buildDocx, download } from '../lib/docx.js'
import { useStore } from '../lib/store.jsx'
import { Field, Modal, Select } from './ui.jsx'

/* ---------- رفع جدول ---------- */
const COLS = ['التاريخ', 'الوقت', 'المسجد', 'النوع', 'العنوان', 'الموضوع', 'الداعية']
const digits = (t) => String(t || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim()
const norm = (t) => String(t || '').replace(/^(مسجد|جامع|الشيخ)\s+/, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim()

function parseDate(t) {
  const x = digits(t), iso = x.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/), dmy = x.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/)
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : dmy ? [dmy[3], dmy[2], dmy[1]] : []
  if (!y) return null
  const day = toDay(new Date(+y, +m - 1, +d, 12))
  return fromDay(day).getDate() === +d ? day : null
}
const parseSlot = (t) => (/عصر/.test(t) ? 'asr' : /مغرب/.test(t) ? 'maghrib' : /عشاء|عشا/.test(t) ? 'isha' : null)
const parseType = (t) => (/يوم/.test(t) ? 'yawm' : /محاضر/.test(t) ? 'muhadara' : /درس|دروس/.test(t) ? 'dars' : /كلم/.test(t) ? 'kalima' : null)
const parseTopic = (t) => Object.keys(TOPICS).find((k) => t && (TOPICS[k].includes(t.trim()) || norm(TOPICS[k]).startsWith(norm(t).split(' ')[0])))

function splitRows(text) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim())
  const d = lines.some((l) => l.includes('\t')) ? '\t' : (text.match(/;/g) || []).length > (text.match(/,/g) || []).length ? ';' : ','
  return lines.map((l) => {
    const out = []; let cur = '', q = false
    for (const c of l) { if (c === '"') q = !q; else if (c === d && !q) { out.push(cur.trim()); cur = '' } else cur += c }
    return [...out, cur.trim()]
  })
}

/** يحول النص إلى صفوف مفحوصة: لكل صف إما منشط صالح أو سبب واضح لرفضه */
export function checkRows(s, text) {
  let rows = splitRows(text), order = COLS.map((_, i) => i)
  if (rows[0]?.some((c) => c.includes('المسجد'))) { const h = rows.shift(); order = COLS.map((c) => h.findIndex((x) => x.includes(c))) }
  const taken = []
  return rows.map((r) => {
    const v = order.map((i) => (i >= 0 ? r[i] || '' : '')), [dt, sl, mq, ty, title, tp, pr] = v
    const day = parseDate(dt), slot = parseSlot(sl), type = parseType(ty), m = s.mosques.find((x) => norm(x.name) === norm(mq)) || s.mosques.find((x) => mq && norm(x.name).includes(norm(mq)))
    const p = pr ? s.preachers.find((x) => norm(x.name) === norm(pr) || norm(x.name).includes(norm(pr))) : null
    const err = !day ? 'التاريخ غير مفهوم' : day < today() ? 'التاريخ مضى' : !slot ? 'الوقت: عصر أو مغرب أو عشاء' : !m ? 'المسجد غير مسجل في المنصة' : !type ? 'النوع: كلمة أو درس أو محاضرة أو يوم علمي' : !title ? 'العنوان فارغ'
      : pr && !p ? 'الداعية غير مسجل' : p && p.permit !== 'valid' ? 'تصريح الداعية في تيسير غير سارٍ' : p && (hasConflict(s, p.id, day, slot) || taken.includes(`${p.id}${day}${slot}`)) ? 'الداعية مشغول في هذا الموعد' : null
    if (p && !err) taken.push(`${p.id}${day}${slot}`)
    return { v, err, a: err ? null : { mosqueId: m.id, type, topic: parseTopic(tp) || m.needs[0], title, day, slot, audience: m.audience, preacherId: p?.id || null } }
  })
}

const sample = (s) => {
  const m = s.mosques, d = (n) => addDays(today(), n)
  return [COLS.join('\t'),
    [d(3), 'عشاء', m[5].name, 'كلمة', 'أحكام الصلاة للمريض', 'الفقه', 'خالد العسيري'],
    [d(4), 'مغرب', m[6].name, 'درس', 'من شمائل النبي ﷺ', 'السيرة', ''],
    [d(6), 'عشاء', m[3].name, 'كلمة', 'التوحيد وأثره في الحياة', 'العقيدة', ''],
    [d(7), 'عشاء', m[11].name, 'محاضرة', 'بيوت مطمئنة', 'الأسرة', ''],
    [d(8), 'عشاء', 'مسجد غير مسجل', 'كلمة', 'مثال لصف فيه خطأ', '', ''],
  ].map((r) => (Array.isArray(r) ? r.join('\t') : r)).join('\n')
}

export function ImportDialog({ open, onClose }) {
  const st = useStore(), { s } = st, [text, setText] = useState(''), file = useRef(null)
  const rows = useMemo(() => (text.trim() ? checkRows(s, text) : []), [s, text])
  const ok = rows.filter((r) => r.a), close = () => { setText(''); onClose() }
  const template = () => download(new Blob(['﻿' + COLS.join(',') + '\n' + `${addDays(today(), 3)},عشاء,${s.mosques[0].name},كلمة,عنوان المنشط,الفقه,`], { type: 'text/csv' }), 'قالب-جدول-المناشط.csv')
  return (
    <Modal open={open} onClose={close} title="رفع جدول المناشط" wide footer={<button className="btn" disabled={!ok.length} onClick={() => { st.importRows(ok.map((r) => r.a)); st.toast(`أضيف ${ok.length} منشطًا إلى المنصة`); close() }}><Check size={17} />إضافة {ok.length || ''} إلى المنصة</button>}>
      <p className="muted">انسخ صفوف الجدول من Excel والصقها هنا، أو ارفع ملف CSV. الأعمدة بالترتيب: {COLS.join('، ')}. الداعية اختياري: إن كتبته اعتُمد المنشط مباشرة، وإن تركته نزل فرصة للدعاة.</p>
      <div className="row">
        <input ref={file} type="file" accept=".csv,.txt,.tsv" hidden onChange={async (e) => { const f = e.target.files[0]; if (f) setText(await f.text()); e.target.value = '' }} />
        <button className="btn ghost" onClick={() => file.current.click()}><Upload size={17} />رفع ملف CSV</button>
        <button className="btn ghost" onClick={template}><Download size={17} />تنزيل القالب</button>
        <button className="btn ghost" onClick={() => setText(sample(s))}><FileSpreadsheet size={17} />تجربة بجدول نموذجي</button>
      </div>
      <Field label="الصق الجدول هنا"><textarea rows={5} dir="rtl" value={text} onChange={(e) => setText(e.target.value)} placeholder={COLS.join('    ')} /></Field>
      {rows.length > 0 && <div className="import-prev"><table><thead><tr><th /><th>التاريخ</th><th>المسجد</th><th>المنشط</th><th>الداعية</th><th>النتيجة</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className={r.err ? 'bad' : ''}><td>{i + 1}</td><td>{r.a ? fmtFull(r.a.day) : r.v[0]}</td><td>{r.a ? byId(s.mosques, r.a.mosqueId).name : r.v[2]}</td><td>{r.v[3]}: {r.v[4]}</td><td>{r.a?.preacherId ? byId(s.preachers, r.a.preacherId).name : r.v[6] || '—'}</td><td>{r.err ? <span className="err">{r.err}</span> : <span className="ok">{r.a.preacherId ? 'يُعتمد مباشرة' : 'فرصة للدعاة'}</span>}</td></tr>)}</tbody></table></div>}
    </Modal>
  )
}

/* ---------- تصدير Word ---------- */
const COLS_DOC = [['م', 500], ['التاريخ', 1700], ['اليوم', 1100], ['الوقت', 1300], ['المسجد', 2200], ['المدينة', 1400], ['النوع', 1100], ['العنوان', 3600], ['الداعية', 2138]]

export function ExportDialog({ open, onClose, items, who = 'جمعية الدعوة' }) {
  const months = [0, 1, 2].map((n) => { const d = fromDay(today()); return toDay(new Date(d.getFullYear(), d.getMonth() + n, 1, 12)) })
  const { s, toast } = useStore(), [month, setMonth] = useState(months[0])
  const list = items.filter((a) => a.day.slice(0, 7) === month.slice(0, 7) && ['approved', 'awaiting_doc', 'done'].includes(statusOf(a))).sort((a, b) => a.day.localeCompare(b.day) || SLOTS[a.slot].order - SLOTS[b.slot].order)
  const go = () => {
    const rows = list.map((a, i) => { const m = byId(s.mosques, a.mosqueId); return [i + 1, fmtFull(a.day), WEEKDAYS[weekday(a.day)], `${SLOTS[a.slot].label}`, m.name, GOVS[m.gov].label, TYPES[a.type].label, a.title, byId(s.preachers, a.preacherId)?.name || ''] })
    download(buildDocx({ title: `جدول المناشط الدعوية المعتمدة: ${fmtMonthYear(month)}`, subtitle: who, columns: COLS_DOC, rows, note: 'صدر من منصة منسق الداعية الذكي (نموذج أولي، بيانات تجريبية).' }), `جدول-المناشط-${month.slice(0, 7)}.docx`)
    toast('نُزّل ملف Word'); onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="تصدير الجدول المعتمد إلى Word" footer={<button className="btn" disabled={!list.length} onClick={go}><FileText size={17} />تنزيل ملف Word</button>}>
      <Field label="الشهر"><Select value={month} onChange={setMonth} options={Object.fromEntries(months.map((m) => [m, fmtMonthYear(m)]))} /></Field>
      <p>{list.length ? `في الملف ${list.length} منشطًا معتمدًا، مرتبة بالتاريخ.` : 'لا مناشط معتمدة في هذا الشهر.'}</p>
      <p className="muted">الملف جدول جاهز: يُرفع في منصة تيسير، أو يُرسل إلى المصمم.</p>
    </Modal>
  )
}

/* ---------- اقتراح الداعية ---------- */
export function ProposeDialog({ open, onClose, me }) {
  const st = useStore(), { s } = st
  const init = () => { const near = [...s.mosques].sort((x, y) => distanceKm(me.gov, x.gov) - distanceKm(me.gov, y.gov)), m = near.find((x) => x.needs.some((t) => me.topics.includes(t))) || near[0]; return { mosqueId: m.id, type: me.types[0], topic: me.topics[0], slot: me.slots[0], day: addDays(today(), 4), title: '' } }
  const [o, set] = useState(init), f = (k) => (v) => set({ ...o, [k]: v?.target ? v.target.value : v })
  const m = byId(s.mosques, o.mosqueId)
  const err = me.permit !== 'valid' ? 'تصريحك في منصة تيسير غير سارٍ، فلا يمكنك الاقتراح الآن.' : o.day < today() ? 'اختر تاريخًا قادمًا.' : hasConflict(s, me.id, o.day, o.slot) ? 'لديك موعد آخر في الوقت نفسه.' : null
  const close = () => { set(init()); onClose() }
  return (
    <Modal open={open} onClose={close} title="اقتراح منشط جديد" wide footer={<button className="btn" disabled={!!err || !o.title.trim()} onClick={() => { st.propose({ ...o, audience: m.audience }, me.id); st.toast('أُرسل اقتراحك إلى الجمعية للاعتماد'); close() }}><Send size={17} />إرسال الاقتراح</button>}>
      <p className="muted">لم تجد فرصة تناسبك؟ اختر المسجد والموضوع والموعد، ويصل اقتراحك إلى الجمعية لتعتمده.</p>
      <div className="grid2">
        <Field label="المسجد" hint={m.needs.includes(o.topic) ? 'هذا الموضوع من احتياجات المسجد' : `يحتاج: ${m.needs.map((t) => TOPICS[t]).join('، ')}`}><Select value={o.mosqueId} onChange={f('mosqueId')} options={Object.fromEntries(s.mosques.map((x) => [x.id, `${x.name}، ${GOVS[x.gov].label}`]))} /></Field>
        <Field label="نوع المنشط"><Select value={o.type} onChange={f('type')} options={TYPES} /></Field>
        <Field label="الموضوع"><Select value={o.topic} onChange={f('topic')} options={TOPICS} /></Field>
        <Field label="التاريخ"><input type="date" min={today()} value={o.day} onChange={f('day')} /></Field>
        <Field label="الوقت"><Select value={o.slot} onChange={f('slot')} options={SLOTS} /></Field>
      </div>
      <Field label="العنوان"><input value={o.title} onChange={f('title')} placeholder="اكتب العنوان أو اختر من المقترحات" /></Field>
      <div className="suggest">{suggestTitles(o.topic, o.type, m.audience).map((t) => <button type="button" key={t.title} onClick={() => f('title')(t.title)}>{t.title}</button>)}</div>
      {err && <div className="note bad"><ShieldAlert size={18} />{err}</div>}
    </Modal>
  )
}
