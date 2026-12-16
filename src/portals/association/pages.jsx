// شاشات بوابة الجمعية عدا المستشار والتقارير
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, CalendarCheck, CalendarClock, FileText, Hourglass, Upload, Megaphone, MessageSquarePlus, Pencil, Plus, Sparkles, Users, Landmark } from 'lucide-react'
import { AUDIENCES, GOVS, IMAM_HOURS, PERMIT, SETTINGS, SLOTS, TOPICS, TYPES, WEEKDAYS, WINDOW_DAYS } from '../../data/config.js'
import { addDays, ago, count, fmtShort, today, W } from '../../lib/dates.js'
import { allHours, byId, coverageLevel, hoursFor, imamHoursFor, matchPreachers, monthly, mosqueStats, ranking, statusOf, suggestTitles, summary, typeMix } from '../../lib/logic.js'
import { useStore } from '../../lib/store.jsx'
import { usePortal } from '../../components/Shell.jsx'
import { ActivityTable, bySoonest, Log, OppCard, Schedule } from '../../components/activities.jsx'
import { Columns, MosqueBars, Ring, Split } from '../../components/charts.jsx'
import { ExportDialog, ImportDialog } from '../../components/tools.jsx'
import { Card, Chips, Empty, Evidence, Field, Meter, Modal, Num, Page, Permit, Select, Stars, Stat, Status, Tabs, Tag } from '../../components/ui.jsx'

export function Dashboard() {
  const { s } = useStore(), k = summary(s), top = ranking(s).slice(0, 4)
  return (
    <Page title="لوحة الجمعية" desc={`المؤشرات محسوبة على آخر ${WINDOW_DAYS} يومًا.`} actions={<Link className="btn" to="/association/advisor"><Sparkles size={17} />افتح المستشار</Link>}>
      <div className="dash-top">
        <section className="hero-kpi">
          <div><h2>نسبة المساجد المخدومة</h2><strong><Num value={k.coverage} />%</strong><p>{k.reached} من {k.mosques} مسجدًا نُفذ فيها منشط واحد معتمد على الأقل خلال {WINDOW_DAYS} يومًا.</p></div>
          <div className="dots" aria-hidden="true">{[...k.rows].sort((a, b) => b.st.reached - a.st.reached).map(({ m, st }) => <svg key={m.id} viewBox="0 0 24 28" className={st.reached ? 'lit' : ''}><title>{m.name}</title><path d="M3 27V14c0-5 6-5 9-11 3 6 9 6 9 11v13z" /></svg>)}</div>
        </section>
        <div className="stats">
          <Stat icon={Landmark} label="المساجد" value={k.mosques} note={`${k.onTarget} بلغت مستهدفها`} />
          <Stat icon={Users} label="الدعاة" value={k.preachers} note={`${s.preachers.filter((p) => p.permit === 'valid').length} بتصريح سارٍ`} />
          <Stat icon={Megaphone} label="الفرص المتاحة" value={k.available} note="بانتظار داعية" />
          <Stat icon={Hourglass} label="طلبات معلقة" value={k.pending} note={`و${count(k.newNeeds, ['احتياج جديد', 'احتياجان جديدان', 'احتياجات جديدة', 'احتياجًا جديدًا'])}`} />
          <Stat icon={CalendarCheck} label="المناشط المنفذة" value={k.done} note={`آخر ${WINDOW_DAYS} يومًا`} />
          <Stat icon={Award} label="الساعات التطوعية" value={k.hours.recent} note={`للدعاة والأئمة، و${k.hours.expected} متوقعة`} />
        </div>
      </div>
      <div className="cols-2-1">
        <Card title="المساجد ذات الأولوية" action={<Link className="link" to="/association/advisor">لماذا هذا الترتيب؟</Link>}>
          <ul className="prio">{top.map((r) => {
            const best = matchPreachers(s, { mosqueId: r.m.id, topic: r.m.needs[0], type: 'kalima', slot: r.m.slot }).find((x) => !x.blocked)
            return <li key={r.m.id}><span className={`score t-${r.level.tone}`}>{r.score}</span><div><b>{r.m.name}</b><small>{GOVS[r.m.gov].label}، {r.parts[1].why}</small><p><Sparkles size={14} />{r.st.open || r.st.upcoming ? r.parts[2].why : `كلمة في ${TOPICS[r.m.needs[0]]} مع ${best?.p.name}`}</p></div><Link className="btn ghost sm" to={`/association/advisor?mosque=${r.m.id}`}>التفاصيل</Link></li>
          })}</ul>
        </Card>
        <Card title="آخر العمليات"><Log items={s.log.filter((l) => l.to.includes('association')).slice(0, 6)} /></Card>
      </div>
      <div className="cols-3">
        <Card title="المناشط المنفذة شهريًا"><Columns data={monthly(s)} label="المناشط المنفذة شهريًا" /></Card>
        <Card title="توزيع أنواع المناشط"><Split data={typeMix(s)} /></Card>
        <Card title="تحقيق المستهدف"><div className="center"><Ring value={Math.round((k.onTarget / k.mosques) * 100)} label="بلغت مستهدفها" /><p className="muted">{k.onTarget} من {k.mosques} مسجدًا</p></div></Card>
      </div>
      <Card title="تغطية المساجد: المنفذ مقابل المستهدف" action={<Link className="link" to="/association/mosques">كل المساجد</Link>}><MosqueBars rows={k.rows} /></Card>
    </Page>
  )
}

/* ---------- المساجد ---------- */
const NEW_MOSQUE = { name: '', gov: 'abha', setting: 'village', imam: '', worshippers: 50, target: 2, needs: ['fiqh'], audience: 'all', slot: 'isha' }
export function Mosques() {
  const st = useStore(), { s } = st, [q, setQ] = useState(''), [gov, setGov] = useState(''), [set_, setSet] = useState(''), [edit, setEdit] = useState(null)
  const rows = s.mosques.filter((m) => m.name.includes(q.trim()) && (!gov || m.gov === gov) && (!set_ || m.setting === set_)).map((m) => ({ m, st: mosqueStats(s, m) }))
  const f = (k) => (v) => setEdit({ ...edit, [k]: v?.target ? v.target.value : v })
  const ok = edit && edit.name.trim() && edit.imam.trim() && edit.needs.length && +edit.target > 0
  return (
    <Page title="المساجد" desc="البيانات والتصنيف والمستهدف الشهري لكل مسجد." actions={<button className="btn" onClick={() => setEdit(NEW_MOSQUE)}><Plus size={17} />إضافة مسجد</button>}>
      <Card>
        <div className="toolbar"><input type="search" placeholder="ابحث باسم المسجد" aria-label="ابحث باسم المسجد" value={q} onChange={(e) => setQ(e.target.value)} /><Select value={gov} onChange={setGov} options={GOVS} all="كل المدن" aria-label="المدينة" /><Select value={set_} onChange={setSet} options={SETTINGS} all="كل التصنيفات" aria-label="التصنيف" /></div>
        {rows.length ? <table className="stack"><thead><tr><th>المسجد</th><th>التصنيف</th><th>الإمام</th><th>المنفذ والمستهدف</th><th>التغطية</th><th /></tr></thead>
          <tbody>{rows.map(({ m, st: x }) => { const l = coverageLevel(x); return <tr key={m.id}><td data-l="المسجد"><b>{m.name}</b><small>{GOVS[m.gov].label}، نحو {m.worshippers} مصليًا</small></td><td data-l="التصنيف">{SETTINGS[m.setting].label}</td><td data-l="الإمام">{m.imam}</td><td data-l="المنفذ"><div className="meter-cell"><Meter value={x.pct} /><span>{x.done} من {m.target}</span></div></td><td data-l="التغطية"><Tag tone={l.tone}>{l.label}</Tag></td><td><button className="icon-btn" aria-label={`تعديل ${m.name}`} onClick={() => setEdit(m)}><Pencil size={16} /></button></td></tr> })}</tbody></table> : <Empty title="لا يوجد مسجد بهذه التصفية" />}
      </Card>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'تعديل بيانات المسجد' : 'إضافة مسجد'} footer={<button className="btn" disabled={!ok} onClick={() => { st.saveMosque({ ...edit, target: +edit.target, worshippers: +edit.worshippers }); st.toast(edit.id ? 'حُفظت بيانات المسجد' : 'أضيف المسجد'); setEdit(null) }}>حفظ</button>}>
        {edit && <><div className="grid2"><Field label="اسم المسجد"><input value={edit.name} onChange={f('name')} /></Field><Field label="اسم الإمام"><input value={edit.imam} onChange={f('imam')} /></Field>
          <Field label="المدينة"><Select value={edit.gov} onChange={f('gov')} options={GOVS} /></Field><Field label="التصنيف"><Select value={edit.setting} onChange={f('setting')} options={SETTINGS} /></Field>
          <Field label="عدد المصلين التقريبي"><input type="number" min="1" value={edit.worshippers} onChange={f('worshippers')} /></Field><Field label="المستهدف الشهري"><input type="number" min="1" max="12" value={edit.target} onChange={f('target')} /></Field>
          <Field label="الفئة الأكثر حضورًا"><Select value={edit.audience} onChange={f('audience')} options={AUDIENCES} /></Field><Field label="الوقت الأنسب"><Select value={edit.slot} onChange={f('slot')} options={SLOTS} /></Field></div>
          <div className="field"><span>المواضيع التي يحتاجها المصلون</span><Chips value={edit.needs} onChange={f('needs')} options={TOPICS} /></div></>}
      </Modal>
    </Page>
  )
}

/* ---------- الدعاة ---------- */
const DAYS = Object.fromEntries(WEEKDAYS.map((d, i) => [i, d]))
const NEW_PREACHER = { name: '', gov: 'abha', topics: ['fiqh'], types: ['kalima'], days: [1, 3], slots: ['isha'], permit: 'valid' }
export function Preachers() {
  const st = useStore(), { s } = st, [edit, setEdit] = useState(null), [topic, setTopic] = useState(''), [permit, setPermit] = useState('')
  const f = (k) => (v) => setEdit({ ...edit, [k]: v?.target ? v.target.value : v })
  const list = s.preachers.filter((p) => (!topic || p.topics.includes(topic)) && (!permit || p.permit === permit))
  return (
    <Page title="الدعاة" desc="التخصصات والأوقات المتاحة وحالة التصريح. لا يُعتمد منشط لداعية بلا تصريح سارٍ." actions={<button className="btn" onClick={() => setEdit(NEW_PREACHER)}><Plus size={17} />إضافة داعية</button>}>
      <div className="toolbar"><Select value={topic} onChange={setTopic} options={TOPICS} all="كل التخصصات" aria-label="التخصص" /><Select value={permit} onChange={setPermit} options={PERMIT} all="كل حالات التصريح" aria-label="التصريح" /></div>
      <div className="people-grid">{list.map((p) => { const h = hoursFor(s, p.id); return (
        <article className="card person" key={p.id}>
          <div className="row between"><div className="who"><i>{p.name.replace('الشيخ ', '')[0]}</i><span><b>{p.name}</b><small>{GOVS[p.gov].label}</small></span></div><button className="icon-btn" aria-label={`تعديل ${p.name}`} onClick={() => setEdit(p)}><Pencil size={16} /></button></div>
          <p className="tags">{p.topics.map((t) => <Tag key={t}>{TOPICS[t]}</Tag>)}</p>
          <dl><div><dt>الأيام</dt><dd>{p.days.map((d) => WEEKDAYS[d]).join('، ')}</dd></div><div><dt>الأوقات</dt><dd>{p.slots.map((x) => SLOTS[x].label).join('، ')}</dd></div><div><dt>الساعات المستحقة</dt><dd>{h.earned}</dd></div><div><dt>تصريح تيسير</dt><dd><Permit value={p.permit} /></dd></div></dl>
        </article>) })}</div>
      {!list.length && <Empty title="لا يوجد داعية بهذه التصفية" />}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'تعديل بيانات الداعية' : 'إضافة داعية'} footer={<button className="btn" disabled={!edit?.name.trim() || !edit.topics.length || !edit.days.length || !edit.slots.length || !edit.types.length} onClick={() => { st.savePreacher({ ...edit, days: edit.days.map(Number).sort() }); st.toast(edit.id ? 'حُفظت بيانات الداعية' : 'أضيف الداعية'); setEdit(null) }}>حفظ</button>}>
        {edit && <><div className="grid2"><Field label="الاسم"><input value={edit.name} onChange={f('name')} /></Field><Field label="المدينة"><Select value={edit.gov} onChange={f('gov')} options={GOVS} /></Field>
          <Field label="تصريح منصة تيسير" hint="تدخله الجمعية يدويًا في النموذج. الربط الآلي مقترح مستقبلًا."><Select value={edit.permit} onChange={f('permit')} options={PERMIT} /></Field></div>
          {[['التخصصات', 'topics', TOPICS], ['أنواع المناشط', 'types', TYPES], ['الأيام المتاحة', 'days', DAYS], ['الأوقات المتاحة', 'slots', SLOTS]].map(([l, k, o]) => <div className="field" key={k}><span>{l}</span><Chips value={edit[k].map(String)} onChange={f(k)} options={o} /></div>)}</>}
      </Modal>
    </Page>
  )
}

/* ---------- الفرص ---------- */
export function OppForm({ init, onClose }) {
  const st = useStore(), { s } = st, [o, set] = useState(null), cur = o || init
  const f = (k) => (v) => set({ ...cur, [k]: v?.target ? v.target.value : v })
  const m = cur && byId(s.mosques, cur.mosqueId)
  const best = cur && matchPreachers(s, cur).find((x) => !x.blocked)
  const close = () => { set(null); onClose() }
  return (
    <Modal open={!!init} onClose={close} title="منشط جديد" wide footer={<button className="btn" disabled={!cur?.title.trim() || cur.day < today()} onClick={() => { st.publish([{ ...cur, suggestedPreacherId: best?.p.id }]); st.toast('أضيف المنشط، وأصبح ظاهرًا للدعاة'); close() }}><Megaphone size={17} />نشر للدعاة</button>}>
      {cur && <>
        <div className="grid2"><Field label="المسجد"><Select value={cur.mosqueId} onChange={(id) => { const x = byId(s.mosques, id); set({ ...cur, mosqueId: id, topic: x.needs[0], slot: x.slot, audience: x.audience, needId: undefined }) }} options={Object.fromEntries(s.mosques.map((x) => [x.id, `${x.name}، ${GOVS[x.gov].label}`]))} /></Field>
          <Field label="نوع المنشط"><Select value={cur.type} onChange={f('type')} options={TYPES} /></Field><Field label="الموضوع" hint={m.needs.includes(cur.topic) ? 'من المواضيع التي يحتاجها هذا المسجد' : ''}><Select value={cur.topic} onChange={f('topic')} options={TOPICS} /></Field><Field label="الجمهور"><Select value={cur.audience} onChange={f('audience')} options={AUDIENCES} /></Field>
          <Field label="التاريخ"><input type="date" min={today()} value={cur.day} onChange={f('day')} /></Field><Field label="الوقت"><Select value={cur.slot} onChange={f('slot')} options={SLOTS} /></Field></div>
        <Field label="العنوان"><input value={cur.title} onChange={f('title')} placeholder="اكتب العنوان أو اختر من المقترحات" /></Field>
        <div className="suggest">{suggestTitles(cur.topic, cur.type, cur.audience).map((t) => <button type="button" key={t.title} onClick={() => f('title')(t.title)}>{t.title}</button>)}</div>
        <p className="muted">العناوين مقترحات أولية، واعتماد المحتوى الشرعي مسؤولية المختصين في الجمعية.</p>
        {best && <div className="note good"><Sparkles size={18} /><span>الأنسب لهذه الفرصة: <b>{best.p.name}</b> بدرجة {best.score} من 100.</span></div>}
      </>}
    </Modal>
  )
}
const blank = (s, m = ranking(s)[0].m) => ({ mosqueId: m.id, type: 'kalima', topic: m.needs[0], audience: m.audience, slot: m.slot, day: addDays(today(), 5), title: '' })

export function Opportunities() {
  const { s } = useStore(), { open } = usePortal(), [form, setForm] = useState(null), [up, setUp] = useState(false), [type, setType] = useState(''), [gov, setGov] = useState(''), [tab, setTab] = useState('open'), [n, setN] = useState(12)
  const pass = (a) => (!type || a.type === type) && (!gov || byId(s.mosques, a.mosqueId).gov === gov)
  const items = s.activities.filter((a) => a.status === 'available' && pass(a)).sort(bySoonest)
  const done = s.activities.filter((a) => a.status === 'done' && pass(a)).sort(bySoonest).reverse()
  const rate = (f) => f ? <Stars value={f.score} size={13} /> : <small className="muted">لم يقيّم</small>
  return (
    <Page title="المناشط والفرص" desc="أضف منشطًا، أو ارفع جدولًا كاملًا، فتنزل فرصًا يراها الدعاة." actions={<><Link className="btn ghost" to="/association/advisor"><Sparkles size={17} />اقتراحات المستشار</Link><button className="btn ghost" onClick={() => setUp(true)}><Upload size={17} />رفع جدول</button><button className="btn" onClick={() => setForm(blank(s))}><Plus size={17} />منشط جديد</button></>}>
      <div className="toolbar"><Select value={type} onChange={setType} options={TYPES} all="كل الأنواع" aria-label="النوع" /><Select value={gov} onChange={setGov} options={GOVS} all="كل المدن" aria-label="المدينة" /></div>
      <Tabs value={tab} onChange={setTab} items={[['open', 'الفرص المتاحة', Megaphone, items.length], ['done', 'المنفذة', CalendarCheck, done.length]]} />
      {tab === 'open' ? (items.length ? <div className="opp-grid">{items.map((a) => <OppCard key={a.id} a={a} badge={a.source === 'advisor' ? <Tag tone="copper">من المستشار</Tag> : null} />)}</div> : <Empty title="لا فرص متاحة الآن" text="انشر فرصة جديدة، أو اطلب من المستشار خطة للمساجد غير المخدومة." />)
        : done.length ? <><div className="done-grid">{done.slice(0, n).map((a) => { const m = byId(s.mosques, a.mosqueId), p = byId(s.preachers, a.preacherId); return (
          <button type="button" key={a.id} className="done-card" onClick={() => open(a.id)}>
            <Evidence photo={a.doc?.photo} />
            <span className="done-body"><b>{a.title}</b><small>{TYPES[a.type].label}، {m.name}. {p?.name}</small><small>{fmtShort(a.day)}، الحضور {a.doc?.attendance ?? '-'}</small>
              <span className="done-rates"><span>الإمام {rate(a.feedback?.imam)}</span><span>الداعية {rate(a.feedback?.preacher)}</span></span></span>
          </button>) })}</div>
          {done.length > n && <button className="btn ghost more" onClick={() => setN(n + 12)}>عرض المزيد</button>}</>
          : <Empty title="لا مناشط منفذة" text="تظهر هنا بعد أن يؤكد الإمام التنفيذ." />}
      <OppForm init={form} onClose={() => setForm(null)} />
      <ImportDialog open={up} onClose={() => setUp(false)} />
    </Page>
  )
}

/* ---------- الطلبات واحتياجات الأئمة ---------- */
export function Requests() {
  const { s } = useStore(), { open } = usePortal(), [tab, setTab] = useState('pending'), [form, setForm] = useState(null)
  const pending = s.requests.filter((r) => r.status === 'pending'), needs = s.needs.filter((n) => n.status === 'new'), old = s.requests.filter((r) => r.status !== 'pending')
  const row = (r) => {
    const a = byId(s.activities, r.activityId), p = byId(s.preachers, r.preacherId), m = byId(s.mosques, a.mosqueId)
    return <li key={r.id}><div><b>{p.name}{r.proposed && <> <Tag tone="copper">اقتراح من الداعية</Tag></>}</b><span>{TYPES[a.type].label}: {a.title}</span><small>{m.name}، {GOVS[m.gov].label}. {fmtShort(a.day)} {SLOTS[a.slot].label}. {ago(r.at)}</small>{r.reason && <small>السبب: {r.reason}</small>}</div><span className="row">{r.status === 'pending' ? <><span className="muted">التصريح</span><Permit value={p.permit} /><button className="btn sm" onClick={() => open(a.id)}>مراجعة الطلب</button></> : <Status value={r.status} />}</span></li>
  }
  return (
    <Page title="طلبات التنسيق" desc="طلبات الدعاة بانتظار الاعتماد، واحتياجات أبلغ عنها الأئمة.">
      <Card><Tabs value={tab} onChange={setTab} items={[['pending', 'بانتظار الاعتماد', Hourglass, pending.length], ['needs', 'احتياجات الأئمة', MessageSquarePlus, needs.length], ['old', 'السابقة', CalendarClock]]} />
        {tab === 'needs' ? (needs.length ? <ul className="list">{needs.map((n) => { const m = byId(s.mosques, n.mosqueId); return <li key={n.id}><div><b>{m.name}، {GOVS[m.gov].label}</b><span>{TYPES[n.type].label} في {TOPICS[n.topic]}، {SLOTS[n.slot].label}، {AUDIENCES[n.audience]}</span>{n.note && <small>«{n.note}»</small>}</div><button className="btn sm" onClick={() => setForm({ ...blank(s, m), topic: n.topic, type: n.type, slot: n.slot, audience: n.audience, needId: n.id, source: 'imam', title: suggestTitles(n.topic, n.type, n.audience)[0].title })}>تحويل إلى فرصة</button></li> })}</ul> : <Empty title="لا احتياجات جديدة" text="تظهر هنا احتياجات المساجد التي يبلغ عنها الأئمة." />)
          : (tab === 'pending' ? pending : old).length ? <ul className="list">{(tab === 'pending' ? pending : old).map(row)}</ul> : <Empty title="لا طلبات معلقة" text="كل الطلبات عولجت." />}
      </Card>
      <OppForm init={form} onClose={() => setForm(null)} />
    </Page>
  )
}

export function ScheduleAll() {
  const { s } = useStore(), [ex, setEx] = useState(false), items = s.activities.filter((a) => a.status !== 'available')
  return <Page title="جدول المناشط" desc="كل المناشط في المساجد، بالتقويم أو القائمة." actions={<button className="btn" onClick={() => setEx(true)}><FileText size={17} />تصدير Word</button>}><Schedule items={items} /><ExportDialog open={ex} onClose={() => setEx(false)} items={items} /></Page>
}

/* ---------- الساعات ---------- */
export function Hours() {
  const { s } = useStore(), h = allHours(s), [who, setWho] = useState('preachers')
  const rows = who === 'preachers' ? s.preachers.map((p) => ({ id: p.id, name: p.name, h: hoursFor(s, p.id) })) : s.mosques.map((m) => ({ id: m.id, name: m.imam, sub: m.name, h: imamHoursFor(s, m.id) }))
  const max = Math.max(1, ...rows.map((r) => r.h.earned + r.h.expected))
  const [id, setId] = useState(''), key = who === 'preachers' ? 'preacherId' : 'mosqueId'
  const log = s.activities.filter((a) => ['done', 'approved'].includes(a.status) && (!id || a[key] === id)).sort(bySoonest).reverse()
  const pickWho = (v) => { setWho(v); setId('') }
  return (
    <Page title="الساعات التطوعية" desc={`تُحتسب للداعية والإمام معًا بعد تأكيد التنفيذ، حافزًا للطرفين. للداعية: الكلمة ساعة، والدرس والمحاضرة ساعتان، واليوم العلمي أربع ساعات. وللإمام ${count(IMAM_HOURS, W.hour)} عن كل منشط مؤكد في مسجده (الإعلان والاستضافة والتأكيد).`}>
      <div className="stats three"><Stat icon={Award} label="إجمالي الساعات" value={h.earned + h.expected} note="للدعاة والأئمة، مستحقة ومتوقعة" /><Stat icon={CalendarCheck} label="ساعات مستحقة" value={h.earned} note={`${h.preachers.earned} للدعاة و${h.imams.earned} للأئمة`} /><Stat icon={Hourglass} label="ساعات متوقعة" value={h.expected} note="بعد اعتماد التنسيق" /></div>
      <Card title={who === 'preachers' ? 'ساعات الدعاة' : 'ساعات الأئمة'} action={<Select value={who} onChange={pickWho} options={{ preachers: 'الدعاة', imams: 'الأئمة' }} aria-label="الفئة" />}><ul className="hours">{rows.map((r) => <li key={r.id}><span>{r.name}{r.sub && <small> ({r.sub})</small>}</span><span className="hbar"><i style={{ width: `${(r.h.earned / max) * 100}%` }} /><i className="exp" style={{ width: `${(r.h.expected / max) * 100}%` }} /></span><b>{r.h.earned}{r.h.expected > 0 && <small> و{r.h.expected} متوقعة</small>}</b></li>)}</ul><p className="legend"><i />مستحقة<i className="exp" />متوقعة</p></Card>
      <Card title="سجل الساعات" action={<Select value={id} onChange={setId} options={Object.fromEntries(rows.map((r) => [r.id, r.sub ? `${r.name} (${r.sub})` : r.name]))} all={who === 'preachers' ? 'كل الدعاة' : 'كل الأئمة'} aria-label={who === 'preachers' ? 'الداعية' : 'الإمام'} />}><HoursLog items={log} /></Card>
    </Page>
  )
}
/** سجل الساعات. mode: all (الجمعية) أو preacher أو imam */
export function HoursLog({ items, mode = 'all' }) {
  const { s } = useStore(), [n, setN] = useState(10)
  if (!items.length) return <Empty title="لا ساعات مسجلة بعد" />
  return <><table className="stack"><thead><tr><th>المنشط</th><th>الداعية</th><th>التاريخ</th>{mode !== 'imam' && <th>{mode === 'all' ? 'ساعات الداعية' : 'الساعات'}</th>}{mode !== 'preacher' && <th>{mode === 'all' ? 'ساعات الإمام' : 'ساعاتك'}</th>}<th>الاستحقاق</th></tr></thead><tbody>{items.slice(0, n).map((a) => <tr key={a.id}><td data-l="المنشط">{a.title}<small>{byId(s.mosques, a.mosqueId).name}</small></td><td data-l="الداعية">{byId(s.preachers, a.preacherId).name}</td><td data-l="التاريخ">{fmtShort(a.day)}</td>{mode !== 'imam' && <td data-l={mode === 'all' ? 'ساعات الداعية' : 'الساعات'}><b>{TYPES[a.type].hours}</b></td>}{mode !== 'preacher' && <td data-l={mode === 'all' ? 'ساعات الإمام' : 'ساعاتك'}><b>{IMAM_HOURS}</b></td>}<td data-l="الاستحقاق">{a.status === 'done' ? <Tag tone="solid">مستحقة</Tag> : <Tag tone="amber">متوقعة</Tag>}</td></tr>)}</tbody></table>{items.length > n && <button className="btn ghost more" onClick={() => setN(n + 20)}>عرض المزيد</button>}</>
}

