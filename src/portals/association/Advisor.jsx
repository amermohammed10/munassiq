// المستشار الذكي والتقارير: محاكاة بقواعد ثابتة معلنة، والقرار للجمعية
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList, Copy, Lightbulb, Megaphone, Printer, Radar, RotateCcw, ShieldAlert, SlidersHorizontal, Smile, Sparkles, UserSearch } from 'lucide-react'
import { AUDIENCES, DEFAULT_WEIGHTS, GOVS, SLOTS, TOPICS, TYPES } from '../../data/config.js'
import { count, fmtFull, fmtLong, W } from '../../lib/dates.js'
import { buildReport, byId, coverageLevel, matchPreachers, monthly, pct, ranking, satisfaction, suggestPlan, suggestTitles, summary, typeMix, WEIGHT_LABELS } from '../../lib/logic.js'
import { useStore } from '../../lib/store.jsx'
import { copyText, Parts } from '../../components/ActivityDialog.jsx'
import { Columns, Split } from '../../components/charts.jsx'
import { Card, Empty, Field, Meter, Modal, Page, Select, Tabs, Tag } from '../../components/ui.jsx'
import { Stars } from '../../components/Feedback.jsx'
import { OppForm } from './pages.jsx'

/** خطوات تحليل قصيرة تُظهر ما الذي تُراجعه القواعد فعلًا */
function Scan({ steps, onDone }) {
  const [i, set] = useState(0)
  useEffect(() => { const t = setTimeout(() => (i < steps.length ? set(i + 1) : onDone()), i < steps.length ? 420 : 260); return () => clearTimeout(t) }, [i])
  return <div className="scan"><div className="radar"><i /><i /><i /><Sparkles size={30} /></div><ul>{steps.map((x, k) => <li key={x} className={k < i ? 'ok' : ''}>{x}</li>)}</ul></div>
}

export default function Advisor() {
  const { s } = useStore(), [params, setParams] = useSearchParams(), tab = params.get('tab') || 'need', [ready, setReady] = useState(() => sessionStorage.getItem('scan') === '1'), [how, setHow] = useState(false)
  const done = () => { sessionStorage.setItem('scan', '1'); setReady(true) }
  const setTab = (t) => setParams((p) => { p.set('tab', t); return p }, { replace: true })
  return (
    <Page title="المستشار الذكي" desc="يرتب المساجد حسب حاجتها ويوضح السبب، والقرار للجمعية." actions={<button className="btn ghost" onClick={() => setHow(true)}><Lightbulb size={17} />كيف يعمل؟</button>}>
      {!ready ? <Scan onDone={done} steps={[`قراءة سجل ${count(s.activities.length, W.activity)}`, `حساب التغطية في ${count(s.mosques.length, W.mosque)}`, 'مراجعة التصاريح والمواعيد', 'ترتيب الأولويات']} /> : <>
        <Tabs value={tab} onChange={setTab} items={[['need', 'تحليل الاحتياج', Radar], ['match', 'ترشيح الدعاة', UserSearch], ['idea', 'إعداد فرصة', Megaphone], ['report', 'التقرير الشهري', ClipboardList]]} />
        {tab === 'need' && <Need go={setTab} />}{tab === 'match' && <Match />}{tab === 'idea' && <Idea />}{tab === 'report' && <Report />}</>}
      <Modal open={how} onClose={() => setHow(false)} title="كيف يعمل المستشار؟"><p>في هذا النموذج الأولي يعمل المستشار بقواعد حسابية ثابتة على البيانات التجريبية داخل المتصفح. لا يوجد اتصال بنموذج ذكاء اصطناعي.</p><p>كل درجة تظهر معها أسبابها ونقاطها، ويمكن للجمعية تعديل أوزانها. ولا ينشر المستشار شيئًا ولا يعتمده من تلقاء نفسه.</p><p>المقترح مستقبلًا: نموذج لغوي يصوغ التقارير ويقترح العناوين، بمراجعة المختصين.</p></Modal>
    </Page>
  )
}

function Need({ go }) {
  const st = useStore(), { s } = st, [params] = useSearchParams(), rank = ranking(s), k = summary(s)
  const [id, setId] = useState(params.get('mosque') || rank[0].m.id), [tune, setTune] = useState(false), r = rank.find((x) => x.m.id === id) || rank[0]
  const plan = useMemo(() => suggestPlan(s), [s.activities, s.needs, s.weights, s.preachers, s.mosques]), [off, setOff] = useState([])
  const on = plan.filter((p) => !off.includes(p.mosqueId))
  const groups = [['بلا أي منشط', k.rows.filter((x) => !x.st.reached)], ['تغطية منخفضة', k.rows.filter((x) => x.st.reached && x.st.pct < 60)], ['قريبة من المستهدف', k.rows.filter((x) => x.st.pct >= 60 && x.st.pct < 100)], ['بلغت المستهدف', k.rows.filter((x) => x.st.pct >= 100)]]
  return (
    <>
      <div className="groups">{groups.map(([l, g], i) => <div key={l} className={`g${i}`}><strong>{g.length}</strong><b>{l}</b><small>{g.map((x) => x.m.name.replace('مسجد ', '')).join('، ') || 'لا يوجد'}</small></div>)}</div>
      {plan.length > 0 && <section className="plan">
        <header><div><h2><Sparkles size={20} />خطة مقترحة للمساجد غير المخدومة</h2><p>إذا نُفذت الفرص المحددة ترتفع نسبة المساجد المخدومة من {k.coverage}% إلى {pct(k.reached + on.length, k.mosques)}%.</p></div>
          <button className="btn light" disabled={!on.length} onClick={() => { st.publish(on); st.toast(`نُشرت ${count(on.length, W.opp)} وأصبحت ظاهرة للدعاة`) }}><Megaphone size={17} />نشر {count(on.length, W.opp)}</button></header>
        <ul>{plan.map((p) => { const m = byId(s.mosques, p.mosqueId), sel = !off.includes(p.mosqueId); return <li key={p.mosqueId}><label><input type="checkbox" checked={sel} onChange={() => setOff(sel ? [...off, p.mosqueId] : off.filter((x) => x !== p.mosqueId))} /><span><b>{m.name}</b><small>{GOVS[m.gov].label}، أولوية {p.priority}</small></span></label><span><b>{p.title}</b><small>{TYPES[p.type].label} في {TOPICS[p.topic]}{p.needId && '، من بلاغ الإمام'}</small></span><span><b>{byId(s.preachers, p.suggestedPreacherId)?.name}</b><small>ملاءمة {p.match} من 100</small></span><span><b>{fmtLong(p.day)}</b><small>{SLOTS[p.slot].label}</small></span></li> })}</ul>
      </section>}
      <Satisfaction />
      <div className="cols-2-1 flip">
        <Card title="ترتيب المساجد حسب الأولوية" action={<button className="btn ghost sm" aria-expanded={tune} onClick={() => setTune(!tune)}><SlidersHorizontal size={15} />تعديل الأوزان</button>}>
          {tune && <div className="tune">{Object.entries(WEIGHT_LABELS).map(([key, l]) => <label key={key}><span>{l}<b>{s.weights[key]}</b></span><input type="range" min="0" max="60" step="5" value={s.weights[key]} onChange={(e) => st.setWeights({ ...s.weights, [key]: +e.target.value })} /></label>)}<button className="link" onClick={() => st.setWeights({ ...DEFAULT_WEIGHTS })}><RotateCcw size={14} />استعادة الأوزان الافتراضية</button></div>}
          <div className="rank">{rank.map((x) => <button key={x.m.id} aria-pressed={x.m.id === r.m.id} onClick={() => setId(x.m.id)}><span>{x.m.name}<small>{GOVS[x.m.gov].label}</small></span><span className="mbar-track"><i className={`t-${x.level.tone}`} style={{ width: `${x.score}%` }} /></span><b>{x.score}</b></button>)}</div>
        </Card>
        <Card title={r.m.name} action={<Tag tone={r.level.tone}>أولوية {r.level.label}</Tag>} className="why">
          <p className="big-score"><b>{r.score}</b> من 100</p><Parts parts={r.parts} />
          <p className="muted">يحتاج: {r.m.needs.map((t) => TOPICS[t]).join('، ')}. {coverageLevel(r.st).label}.</p>
          <button className="btn ghost" onClick={() => { sessionStorage.setItem('match', r.m.id); go('match') }}><UserSearch size={17} />من الداعية الأنسب؟</button>
        </Card>
      </div>
    </>
  )
}

/** نتائج قياس الرضا بعد المناشط: تدخل في ترشيح الدعاة، وتتحول ملاحظاتها إلى توصيات */
function Satisfaction() {
  const { s } = useStore(), r = satisfaction(s)
  if (!r.imam.n && !r.preacher.n) return null
  const side = (title, x) => (
    <section><header><b>{title}</b>{x.avg !== null && <span className="sat-avg"><strong>{x.avg}</strong>من 5<Stars value={Math.round(x.avg)} size={15} /></span>}</header>
      <ul className="sat-tags">{x.tags.map((t) => <li key={t.key}><span>{t.label}</span><Meter value={t.pct} tone={t.pct < 70 ? 'warn' : ''} /><b>{t.pct}%</b></li>)}</ul>
      <small>من {x.n} تقييمًا، ويودّ التكرار {x.again}%</small></section>
  )
  return (
    <Card title="ما يقوله الأئمة والدعاة بعد المناشط" className="sat" action={<Tag tone="copper"><Smile size={14} />من قياس الرضا</Tag>}>
      <div className="sat-cols">{side('رضا الأئمة عن المناشط', r.imam)}{side('رضا الدعاة عن التجربة', r.preacher)}</div>
      {r.insights.length > 0 && <div className="sat-ins"><b><Sparkles size={16} />ما يوصي به المستشار</b><ul>{r.insights.slice(0, 3).map((x) => <li key={x.text}>{x.text} <em>التوصية: {x.rec}</em></li>)}</ul></div>}
      <p className="muted">تقييم الأئمة لكل داعية يدخل في «ترشيح الدعاة» بند «رضا الأئمة»، وملاحظات الدعاة تظهر في التقرير الشهري تحديات وتوصيات.</p>
    </Card>
  )
}

function Match() {
  const { s } = useStore(), [form, setForm] = useState(null)
  const start = byId(s.mosques, sessionStorage.getItem('match')) || ranking(s)[0].m
  const pick = (m) => ({ mosqueId: m.id, topic: m.needs[0], type: 'kalima', slot: m.slot, audience: m.audience })
  const [q, set] = useState(() => pick(start)), rows = matchPreachers(s, q), f = (k) => (v) => set({ ...q, [k]: v })
  return (
    <Card title="من الداعية الأنسب؟">
      <div className="grid4"><Field label="المسجد"><Select value={q.mosqueId} onChange={(id) => set(pick(byId(s.mosques, id)))} options={Object.fromEntries(s.mosques.map((m) => [m.id, m.name]))} /></Field><Field label="الموضوع"><Select value={q.topic} onChange={f('topic')} options={TOPICS} /></Field><Field label="النوع"><Select value={q.type} onChange={f('type')} options={TYPES} /></Field><Field label="الوقت"><Select value={q.slot} onChange={f('slot')} options={SLOTS} /></Field></div>
      <div className="match">{rows.map((r, i) => <article key={r.p.id} className={r.blocked ? 'blocked' : i === 0 ? 'best' : ''}><header><div className="who"><i>{r.p.name.replace('الشيخ ', '')[0]}</i><span><b>{r.p.name}</b><small>{GOVS[r.p.gov].label}</small></span></div>{r.blocked ? <Tag tone="red">مستبعد</Tag> : <strong>{r.score}</strong>}</header>
        {r.blocked ? <p className="note bad"><ShieldAlert size={17} />{r.blocked}</p> : <Parts parts={r.parts} />}</article>)}</div>
      <button className="btn" onClick={() => setForm({ ...q, title: suggestTitles(q.topic, q.type, q.audience)[0].title, day: suggestPlan(s).find((p) => p.mosqueId === q.mosqueId)?.day || rows[0] && nextFree(rows[0].p), source: 'advisor' })}><Megaphone size={17} />إنشاء فرصة بهذه البيانات</button>
      <OppForm init={form} onClose={() => setForm(null)} />
    </Card>
  )
}
import { addDays, today, weekday } from '../../lib/dates.js'
const nextFree = (p) => { for (let i = 2; i < 10; i++) { const d = addDays(today(), i); if (p.days.includes(weekday(d))) return d } return addDays(today(), 5) }

function Idea() {
  const { s } = useStore(), top = ranking(s)[0].m, [q, set] = useState({ type: 'kalima', audience: top.audience, topic: top.needs[0] }), [form, setForm] = useState(null), f = (k) => (v) => set({ ...q, [k]: v })
  return (
    <Card title="عناوين مقترحة للفرصة">
      <div className="grid4"><Field label="النوع"><Select value={q.type} onChange={f('type')} options={TYPES} /></Field><Field label="الجمهور"><Select value={q.audience} onChange={f('audience')} options={AUDIENCES} /></Field><Field label="الموضوع"><Select value={q.topic} onChange={f('topic')} options={TOPICS} /></Field></div>
      <div className="ideas" key={JSON.stringify(q)}>{suggestTitles(q.topic, q.type, q.audience).map((t) => <article key={t.title}><h3>{t.title}</h3><p>{t.fit >= 4 ? 'مناسب للنوع والجمهور المختارين' : t.fit >= 2 ? 'مناسب لأحد الاختيارين' : 'عنوان عام في الموضوع'}</p><button className="btn ghost sm" onClick={() => setForm({ ...q, mosqueId: top.id, slot: top.slot, day: addDays(today(), 5), title: t.title, source: 'advisor' })}>استخدام العنوان</button></article>)}</div>
      <p className="note warn"><ShieldAlert size={18} />العناوين مقترحات أولية من قائمة معدة مسبقًا. اعتماد المحتوى الشرعي مسؤولية المختصين في الجمعية.</p>
      <OppForm init={form} onClose={() => setForm(null)} />
    </Card>
  )
}

export function Report({ auto }) {
  const { s, toast } = useStore(), [ready, setReady] = useState(!!auto), [busy, setBusy] = useState(false), r = buildReport(s)
  if (busy) return <Scan onDone={() => { setBusy(false); setReady(true) }} steps={['جمع المناشط المعتمدة', 'مقارنة المساجد بمستهدفها', 'صياغة التحديات والتوصيات']} />
  if (!ready) return <Card><Empty title="تقرير آخر 30 يومًا" text="يلخص الأداء والتغطية والتحديات والتوصيات من البيانات الحالية."><button className="btn" onClick={() => setBusy(true)}><Sparkles size={17} />إنشاء التقرير</button></Empty></Card>
  const plain = [`تقرير التغطية الدعوية، ${fmtFull(r.from)} إلى ${fmtFull(r.to)} (بيانات تجريبية)`, r.text, 'المساجد الأقل تغطية:', ...r.least.map((x) => `- ${x.m.name}: ${x.st.done} من ${x.m.target}`), 'أبرز التحديات:', ...r.challenges.map((x) => `- ${x}`), 'توصيات الشهر القادم:', ...r.recommendations.map((x) => `- ${x}`)].join('\n')
  return (
    <article className="card report">
      <header><div><h2>تقرير التغطية الدعوية</h2><p>{fmtFull(r.from)} إلى {fmtFull(r.to)}، بيانات تجريبية</p></div><div className="row no-print"><button className="btn ghost sm" onClick={async () => { await copyText(plain); toast('نُسخ التقرير') }}><Copy size={15} />نسخ</button><button className="btn sm" onClick={() => print()}><Printer size={15} />طباعة أو PDF</button></div></header>
      <p className="lead">{r.text}</p>
      <div className="rep-figs"><div><strong>{r.k.coverage}%</strong>مساجد مخدومة</div><div><strong>{r.k.done}</strong>مناشط منفذة</div><div><strong>{r.k.onTarget}</strong>بلغت المستهدف</div><div><strong>{r.k.hours.recent}</strong>ساعات تطوعية</div></div>
      <div className="grid2"><section><h3>المساجد الأقل تغطية</h3><ul className="lines">{r.least.map((x) => <li key={x.m.id}><b>{x.m.name}</b><span>{x.st.done} من {x.m.target}، أولوية {x.score}</span></li>)}</ul></section>
        <section><h3>أبرز التحديات</h3><ul className="bul">{r.challenges.map((x) => <li key={x}>{x}</li>)}</ul></section></div>
      <section><h3>توصيات الشهر القادم</h3><ul className="bul">{r.recommendations.map((x) => <li key={x}>{x}</li>)}</ul></section>
    </article>
  )
}

export function Reports() {
  const { s } = useStore()
  return <Page title="التقارير والتحليلات" desc="تُحدَّث تلقائيًا مع كل اعتماد جديد."><Report auto /><div className="cols-2 no-print"><Card title="المناشط المنفذة شهريًا"><Columns data={monthly(s)} label="المناشط المنفذة شهريًا" /></Card><Card title="توزيع أنواع المناشط"><Split data={typeMix(s)} /></Card></div></Page>
}
