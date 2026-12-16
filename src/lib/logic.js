// حسابات التغطية والساعات، وقواعد المستشار الذكي (محاكاة بقواعد ثابتة، بلا اتصال بأي نموذج)
import { FEEDBACK, FEEDBACK_REC, GOVS, IMAM_HOURS, SETTINGS, SLOTS, TOPICS, TYPES, WINDOW_DAYS } from '../data/config.js'
import { TITLES } from '../data/titles.js'
import { addDays, count, diffDays, fmtMonth, fromDay, today, toDay, W, weekday } from './dates.js'

export const byId = (list, id) => list.find((x) => x.id === id)
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0)

/** الحالة المعروضة: المعتمد الذي مضى موعده ينتظر تأكيد الإمام */
export const statusOf = (a) => (a.status === 'approved' && (a.elapsed || a.day < today()) ? 'awaiting_doc' : a.status)
/** يوم الاحتساب: المنشط المحاكى انتهاؤه يُحسب في يوم اليوم */
const metricDay = (a) => (a.day > today() ? today() : a.day)
const inWindow = (a) => a.status === 'done' && diffDays(today(), metricDay(a)) < WINDOW_DAYS

export function mosqueStats(s, m) {
  const acts = s.activities.filter((a) => a.mosqueId === m.id)
  const allDone = acts.filter((a) => a.status === 'done')
  const done = allDone.filter(inWindow).length
  const last = allDone.reduce((x, a) => (metricDay(a) > x ? metricDay(a) : x), '')
  return {
    done, total: allDone.length, pct: Math.min(100, pct(done, m.target)), reached: done > 0,
    sinceLast: last ? diffDays(today(), last) : null,
    upcoming: acts.filter((a) => statusOf(a) === 'approved').length,
    open: acts.filter((a) => ['available', 'pending'].includes(a.status)).length,
    toDocument: acts.filter((a) => statusOf(a) === 'awaiting_doc').length,
  }
}
export const coverageLevel = (st) =>
  !st.reached ? { label: 'غير مخدوم', tone: 'red' } : st.pct >= 100 ? { label: 'بلغ المستهدف', tone: 'solid' } : st.pct >= 60 ? { label: 'قريب من المستهدف', tone: 'green' } : { label: 'تغطية منخفضة', tone: 'amber' }

export function hoursFor(s, pid) {
  const mine = s.activities.filter((a) => !pid || a.preacherId === pid)
  const sum = (l) => l.reduce((t, a) => t + TYPES[a.type].hours, 0)
  const earned = mine.filter((a) => a.status === 'done')
  return { earned: sum(earned), recent: sum(earned.filter(inWindow)), expected: sum(mine.filter((a) => a.status === 'approved')) }
}

/** ساعات الإمام: ساعة عن كل منشط مؤكد في مسجده (حافز للإعلان والاستضافة والتأكيد) */
export function imamHoursFor(s, mid) {
  const mine = s.activities.filter((a) => !mid || a.mosqueId === mid)
  const earned = mine.filter((a) => a.status === 'done')
  return { earned: earned.length * IMAM_HOURS, recent: earned.filter(inWindow).length * IMAM_HOURS, expected: mine.filter((a) => a.status === 'approved').length * IMAM_HOURS }
}

/** مجموع ساعات الدعاة والأئمة معًا */
export function allHours(s) {
  const p = hoursFor(s), i = imamHoursFor(s)
  return { earned: p.earned + i.earned, recent: p.recent + i.recent, expected: p.expected + i.expected, preachers: p, imams: i }
}

export function summary(s) {
  const rows = s.mosques.map((m) => ({ m, st: mosqueStats(s, m) }))
  const c = (k) => s.activities.filter((a) => statusOf(a) === k).length
  const reached = rows.filter((r) => r.st.reached).length
  return {
    rows, reached, mosques: rows.length, coverage: pct(reached, rows.length), onTarget: rows.filter((r) => r.st.pct >= 100).length,
    preachers: s.preachers.length, available: c('available'), pending: c('pending'), toDocument: c('awaiting_doc'),
    done: s.activities.filter(inWindow).length, hours: allHours(s), newNeeds: s.needs.filter((x) => x.status === 'new').length,
  }
}

export function monthly(s, months = 6) {
  const d = new Date()
  return Array.from({ length: months }, (_, i) => {
    const key = toDay(new Date(d.getFullYear(), d.getMonth() - (months - 1 - i), 1))
    return { label: fmtMonth(key), value: s.activities.filter((a) => a.status === 'done' && metricDay(a).slice(0, 7) === key.slice(0, 7)).length }
  })
}
export const typeMix = (s) => Object.entries(TYPES).map(([k, t]) => ({ key: k, label: t.label, color: t.color, value: s.activities.filter((a) => a.type === k && a.status === 'done').length }))

/* ---------- المستشار: الأولوية ---------- */
export const WEIGHT_LABELS = { gap: 'الفجوة عن المستهدف', recency: 'طول الانقطاع', upcoming: 'غياب موعد قادم', remote: 'البعد عن مركز المدينة' }

export function priority(s, m, weights = s.weights) {
  const st = mosqueStats(s, m)
  const f = {
    gap: 1 - Math.min(1, st.done / m.target),
    recency: st.sinceLast === null ? 1 : Math.min(1, st.sinceLast / 60),
    upcoming: st.upcoming ? 0 : st.open ? 0.5 : 1,
    remote: SETTINGS[m.setting].remote,
  }
  const why = {
    gap: `نُفذ ${st.done} من مستهدف ${m.target} خلال ${WINDOW_DAYS} يومًا`,
    recency: st.sinceLast === null ? 'لم يُسجل فيه أي منشط' : `آخر منشط قبل ${count(st.sinceLast, ['يوم', 'يومين', 'أيام', 'يومًا'])}`,
    upcoming: st.upcoming ? 'له موعد معتمد قادم' : st.open ? 'له فرصة منشورة لم تُعتمد بعد' : 'لا موعد قادم ولا فرصة منشورة',
    remote: `${SETTINGS[m.setting].label} في ${GOVS[m.gov].label}`,
  }
  const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1
  const parts = Object.keys(f).map((k) => ({ key: k, label: WEIGHT_LABELS[k], points: Math.round((f[k] * weights[k] * 100) / total), max: Math.round((weights[k] * 100) / total), why: why[k] }))
  const score = Math.min(100, parts.reduce((t, p) => t + p.points, 0))
  return { m, st, parts, score, level: score >= 70 ? { label: 'عاجلة', tone: 'red' } : score >= 45 ? { label: 'متوسطة', tone: 'amber' } : { label: 'مستقرة', tone: 'green' } }
}
export const ranking = (s, w) => s.mosques.map((m) => priority(s, m, w)).sort((a, b) => b.score - a.score)

/* ---------- المستشار: ترشيح الدعاة ---------- */
export function distanceKm(a, b) {
  const [p, q] = [GOVS[a], GOVS[b]], r = Math.PI / 180
  const h = Math.sin(((q.lat - p.lat) * r) / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin(((q.lng - p.lng) * r) / 2) ** 2
  return Math.round(12742 * Math.asin(Math.sqrt(h)))
}
export const hasConflict = (s, pid, day, slot, exceptId) =>
  s.activities.some((a) => a.preacherId === pid && a.id !== exceptId && a.day === day && a.slot === slot && ['approved', 'pending'].includes(a.status))

/* ---------- قياس الرضا ---------- */
const avg = (l) => (l.length ? Math.round((l.reduce((t, x) => t + x, 0) / l.length) * 10) / 10 : null)
const rateCache = new WeakMap()
/** متوسط تقييم الأئمة لكل داعية، محسوب مرة واحدة لكل نسخة من المناشط */
export function imamRatings(s) {
  if (!rateCache.has(s.activities)) {
    const by = {}
    s.activities.forEach((a) => { const f = a.feedback?.imam; if (a.status === 'done' && f && a.preacherId) (by[a.preacherId] ||= []).push(f.score) })
    rateCache.set(s.activities, Object.fromEntries(Object.entries(by).map(([k, l]) => [k, { avg: avg(l), n: l.length }])))
  }
  return rateCache.get(s.activities)
}

/** نتائج قياس الرضا: المتوسطات ونسبة تحقق كل بند، وما يوصي به المستشار */
export function satisfaction(s) {
  const done = s.activities.filter((a) => a.status === 'done')
  const pack = (role, list = done) => {
    const fs = list.map((a) => a.feedback?.[role]).filter(Boolean)
    return {
      n: fs.length, avg: avg(fs.map((f) => f.score)), again: pct(fs.filter((f) => f.again).length, fs.length),
      tags: Object.entries(FEEDBACK[role].tags).map(([key, label]) => ({ key, label, pct: pct(fs.filter((f) => f.tags.includes(key)).length, fs.length) })),
    }
  }
  const imam = pack('imam'), preacher = pack('preacher')
  const remote = pack('preacher', done.filter((a) => byId(s.mosques, a.mosqueId).setting !== 'center'))
  const insights = []
  const ann = remote.tags.find((t) => t.key === 'announced'), annAll = preacher.tags.find((t) => t.key === 'announced')
  if (remote.n && ann.pct < 70) insights.push({ text: `في القرى والأحياء الطرفية: أفاد الدعاة أن الإعلان وصل إلى الجماعة في ${ann.pct}% فقط من المناشط، مقابل ${annAll.pct}% عمومًا.`, rec: FEEDBACK_REC.announced })
  ;[...imam.tags, ...preacher.tags].filter((t) => t.pct < 70 && t.key !== 'announced').forEach((t) => insights.push({ text: `«${t.label}» تحقق في ${t.pct}% من التقييمات.`, rec: FEEDBACK_REC[t.key] }))
  return { imam, preacher, insights, pending: done.filter((a) => !a.feedback?.imam || !a.feedback?.preacher).length }
}

export function matchPreachers(s, { mosqueId, topic, type, day, slot, id }) {
  const m = byId(s.mosques, mosqueId), rates = imamRatings(s)
  return s.preachers.map((p) => {
    const km = distanceKm(p.gov, m.gov)
    const record = s.activities.filter((a) => a.preacherId === p.id && a.status === 'done').length
    const dayOk = !day || p.days.includes(weekday(day)), slotOk = p.slots.includes(slot)
    const parts = [
      { label: 'التخصص', max: 30, points: p.topics.includes(topic) ? 30 : 0, why: p.topics.includes(topic) ? TOPICS[topic] : 'الموضوع خارج تخصصه' },
      { label: 'الوقت المتاح', max: 20, points: (dayOk ? 10 : 0) + (slotOk ? 10 : 0), why: dayOk && slotOk ? `متاح ${SLOTS[slot].label}` : !dayOk ? 'اليوم خارج أيامه المتاحة' : 'الوقت خارج أوقاته' },
      { label: 'القرب', max: 20, points: Math.round(20 * (1 - Math.min(km, 150) / 150)), why: km < 8 ? 'في المدينة نفسها' : `نحو ${km} كم مباشرة` },
      { label: 'نوع المنشط', max: 10, points: p.types.includes(type) ? 10 : 0, why: p.types.includes(type) ? `يقدم: ${TYPES[type].label}` : `لا يقدم: ${TYPES[type].label}` },
      { label: 'سجل التنفيذ', max: 10, points: Math.min(10, record), why: count(record, W.activity) },
      { label: 'رضا الأئمة', max: 10, points: rates[p.id] ? Math.round(((rates[p.id].avg - 1) / 4) * 10) : 5, why: rates[p.id] ? `متوسط تقييم الأئمة ${rates[p.id].avg} من 5` : 'لا تقييمات بعد' },
    ]
    const blocked = p.permit !== 'valid' ? (p.permit === 'expired' ? 'التصريح منتهٍ' : 'التصريح قيد التجديد') : day && hasConflict(s, p.id, day, slot, id) ? 'لديه موعد في الوقت نفسه' : null
    return { p, parts, blocked, score: parts.reduce((t, x) => t + x.points, 0) }
  }).sort((a, b) => !!a.blocked - !!b.blocked || b.score - a.score)
}

/* ---------- المستشار: العناوين والخطة والتقرير ---------- */
export function suggestTitles(topic, type, audience) {
  return TITLES[topic]
    .map(([title, aud, types]) => ({ title, fit: (aud[0] === audience ? 3 : aud.includes(audience) ? 2 : 0) + (types.includes(type) ? 2 : 0) }))
    .sort((a, b) => b.fit - a.fit).slice(0, 3)
}

/** فرصة لكل مسجد غير مخدوم وبلا موعد، بأفضل داعية ويوم خلال أسبوعين */
export function suggestPlan(s) {
  const taken = new Set()
  return ranking(s).filter((r) => !r.st.reached && !r.st.upcoming && !r.st.open && !r.st.toDocument).map((r) => {
    const { m } = r
    const need = s.needs.find((x) => x.mosqueId === m.id && x.status === 'new')
    const base = { mosqueId: m.id, topic: need?.topic || m.needs[0], type: need?.type || 'kalima', slot: need?.slot || m.slot, audience: need?.audience || m.audience }
    let best = null
    for (let i = 2; i <= 14; i++) {
      const day = addDays(today(), i)
      const top = matchPreachers(s, { ...base, day }).find((x) => !x.blocked && !taken.has(`${x.p.id}${day}`))
      if (top && (!best || top.score > best.top.score)) best = { top, day }
    }
    if (best) taken.add(`${best.top.p.id}${best.day}`)
    return { ...base, day: best?.day || addDays(today(), 7), title: suggestTitles(base.topic, base.type, base.audience)[0].title, suggestedPreacherId: best?.top.p.id, match: best?.top.score, priority: r.score, needId: need?.id, source: 'advisor' }
  })
}

export function buildReport(s) {
  const k = summary(s), rank = ranking(s)
  const unreached = k.rows.filter((r) => !r.st.reached).map((r) => r.m)
  const center = s.activities.filter((a) => inWindow(a) && byId(s.mosques, a.mosqueId).setting === 'center').length
  const centers = s.mosques.filter((m) => m.setting === 'center').length
  const badPermit = s.preachers.filter((p) => p.permit !== 'valid')
  const ch = []
  if (center > k.done / 2) ch.push(`تركز المناشط: ${pct(center, k.done)}% منها في ${count(centers, W.mosque)} بمراكز المدن.`)
  if (unreached.length) ch.push(`مساجد بلا أي منشط خلال الفترة: ${unreached.length}، ومنها ${unreached.slice(0, 3).map((m) => m.name).join('، ')}.`)
  if (k.toDocument) ch.push(`مناشط مضى موعدها ولم يؤكد الإمام تنفيذها: ${k.toDocument}.`)
  if (badPermit.length) ch.push(`دعاة بلا تصريح سارٍ: ${badPermit.length}.`)
  const top = rank.filter((r) => !r.st.reached).slice(0, 3)
  const rec = top.map((r) => {
    const best = matchPreachers(s, { mosqueId: r.m.id, topic: r.m.needs[0], type: 'kalima', slot: r.m.slot }).find((x) => !x.blocked)
    return `توجيه كلمة في ${TOPICS[r.m.needs[0]]} إلى ${r.m.name}، والأنسب لها ${best.p.name}.`
  })
  if (k.toDocument) rec.push('تذكير الأئمة بتأكيد تنفيذ المناشط المتأخرة حتى تُحتسب الساعات.')
  if (badPermit.length) rec.push(`متابعة تجديد تصريح: ${badPermit.map((p) => p.name).join('، ')}.`)
  const sat = satisfaction(s)
  sat.insights.slice(0, 2).forEach((x) => { ch.push(x.text); rec.push(x.rec) })
  return {
    from: addDays(today(), -WINDOW_DAYS + 1), to: today(), k, least: rank.slice(0, 5), challenges: ch, recommendations: rec,
    text: `نُفذ خلال الفترة ${count(k.done, W.activity)} في ${count(k.reached, W.mosque)} من أصل ${k.mosques}، فبلغت نسبة المساجد المخدومة ${k.coverage}%. وعدد المساجد التي بلغت مستهدفها الشهري ${k.onTarget}، وقدم الدعاة ${count(k.hours.preachers.recent, W.hour)} تطوعية معتمدة، واحتُسب للأئمة ${count(k.hours.imams.recent, W.hour)}.`,
  }
}

/** شبكة شهر للتقويم تبدأ من الأحد */
export function monthGrid(anchor) {
  const d = fromDay(anchor), first = toDay(new Date(d.getFullYear(), d.getMonth(), 1, 12))
  const start = addDays(first, -weekday(first)), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return Array.from({ length: Math.ceil((weekday(first) + days) / 7) * 7 }, (_, i) => addDays(start, i))
}
