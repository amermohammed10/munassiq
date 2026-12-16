// الحالة المحلية للنموذج: كل التغييرات تُحفظ في LocalStorage ولا تغادر المتصفح
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { buildSeed, VERSION } from '../data/seed.js'
import { TOPICS, TYPES } from '../data/config.js'
import { byId, hasConflict, mosqueStats, summary } from './logic.js'

const KEY = 'munassiq:state'
const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s?.version === VERSION) return s
  } catch { /* تخزين غير متاح أو تالف: نبدأ من البيانات الأولية */ }
  return buildSeed()
}
let seq = 0
const uid = (p) => `${p}${Date.now().toString(36)}${seq++}`

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  const [toasts, setToasts] = useState([])

  const toast = useCallback((text, tone = 'ok') => {
    const id = uid('t')
    setToasts((t) => [...t.slice(-2), { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { toast('تعذر حفظ التغييرات في المتصفح. ستبقى حتى تحديث الصفحة.', 'err') }
  }, [state, toast])

  const actions = useMemo(() => {
    const patch = (list, id, p) => list.map((x) => (x.id === id ? { ...x, ...p } : x))
    const entry = (kind, text, to) => ({ id: uid('l'), kind, text, at: Date.now(), to })
    const run = (fn) => setState((s) => ({ ...s, ...fn(s) }))
    const desc = (s, a) => `${TYPES[a.type].label} في ${byId(s.mosques, a.mosqueId).name}`
    const route = (a) => ['association', `imam:${a.mosqueId}`, ...(a.preacherId ? [`preacher:${a.preacherId}`] : [])]

    return {
      reset() { setState(buildSeed()) },
      setPersona: (p) => run((s) => ({ persona: { ...s.persona, ...p } })),
      markSeen: (key) => run((s) => ({ seen: { ...s.seen, [key]: Date.now() } })),
      setWeights: (weights) => run(() => ({ weights })),

      saveMosque: (m) => run((s) => ({ mosques: m.id ? patch(s.mosques, m.id, m) : [...s.mosques, { ...m, id: uid('m') }] })),
      savePreacher: (p) => run((s) => ({ preachers: p.id ? patch(s.preachers, p.id, p) : [...s.preachers, { ...p, id: uid('p') }] })),

      /** نشر فرصة أو أكثر. أول فرصة منشورة تصبح محور مسار العرض */
      publish(list, track = true) {
        const items = list.map(({ needId, match, priority, ...o }) => ({ needId, a: { audience: 'all', source: 'association', ...o, id: uid('a'), preacherId: null, doc: null, status: 'available' } }))
        run((s) => {
          const first = items[0].a, m = byId(s.mosques, first.mosqueId)
          return {
            activities: [...s.activities, ...items.map((x) => x.a)],
            needs: s.needs.map((n) => { const hit = items.find((x) => x.needId === n.id); return hit ? { ...n, status: 'converted', activityId: hit.a.id } : n }),
            log: [...items.map(({ a }) => entry('publish', `نشرت الجمعية فرصة: ${desc(s, a)}`, [`imam:${a.mosqueId}`, 'association', ...(a.suggestedPreacherId ? [`preacher:${a.suggestedPreacherId}`] : [])])), ...s.log],
            journey: track ? { activityId: first.id, before: { coverage: summary(s).coverage, pct: mosqueStats(s, m).pct } } : s.journey,
          }
        })
        return items[0].a.id
      },
      request(activityId, preacherId) {
        run((s) => {
          const a = { ...byId(s.activities, activityId), preacherId }
          if (a.status !== 'available') return {}
          return {
            activities: patch(s.activities, activityId, { status: 'pending', preacherId }),
            requests: [{ id: uid('r'), activityId, preacherId, status: 'pending', reason: '', at: Date.now() }, ...s.requests],
            log: [entry('request', `أرسل ${byId(s.preachers, preacherId).name} طلب تنفيذ ${desc(s, a)}`, ['association', `imam:${a.mosqueId}`]), ...s.log],
          }
        })
      },
      decide(requestId, ok, reason = '') {
        run((s) => {
          const r = byId(s.requests, requestId), a = byId(s.activities, r.activityId), p = byId(s.preachers, r.preacherId)
          if (ok && (p.permit !== 'valid' || hasConflict(s, p.id, a.day, a.slot, a.id))) return {}
          return {
            requests: patch(s.requests, requestId, { status: ok ? 'approved' : 'rejected', reason }),
            activities: patch(s.activities, a.id, ok ? { status: 'approved' } : { status: 'available', preacherId: null }),
            log: [entry(ok ? 'approve' : 'reject', ok ? `اعتمدت الجمعية ${desc(s, a)} مع ${p.name}` : `اعتذرت الجمعية عن طلب ${p.name}: ${desc(s, a)}`, ok ? route(a) : ['association', `preacher:${p.id}`]), ...s.log],
          }
        })
      },
      withdraw: (requestId) => run((s) => {
        const r = byId(s.requests, requestId), a = byId(s.activities, r.activityId)
        return {
          requests: patch(s.requests, requestId, { status: 'cancelled' }),
          activities: patch(s.activities, a.id, { status: 'available', preacherId: null }),
          log: [entry('cancel', `سحب ${byId(s.preachers, r.preacherId).name} طلبه: ${desc(s, a)}`, ['association']), ...s.log],
        }
      }),
      cancel: (id) => run((s) => {
        const a = byId(s.activities, id)
        return {
          activities: patch(s.activities, id, { status: 'cancelled' }),
          requests: s.requests.map((r) => (r.activityId === id && ['pending', 'approved'].includes(r.status) ? { ...r, status: 'cancelled' } : r)),
          log: [entry('cancel', `ألغت الجمعية ${desc(s, a)}`, route(a)), ...s.log],
        }
      }),
      /** تأكيد الإمام يكفي: يُحتسب التنفيذ والساعات مباشرة بلا مراجعة إضافية */
      document: (id, doc) => run((s) => {
        const a = byId(s.activities, id), none = doc.outcome === 'none'
        return {
          activities: patch(s.activities, id, none ? { status: 'cancelled', doc: { ...doc, at: Date.now() } } : { status: 'done', doneAt: Date.now(), doc: { ...doc, at: Date.now() } }),
          log: [entry(none ? 'cancel' : 'done', none ? `أفاد إمام ${byId(s.mosques, a.mosqueId).name} بأن ${TYPES[a.type].label} لم يُنفذ` : `أكد إمام ${byId(s.mosques, a.mosqueId).name} تنفيذ ${TYPES[a.type].label}، واحتُسبت الساعات`, route(a)), ...s.log],
        }
      }),
      /** الداعية يقترح منشطًا جديدًا: يذهب مباشرة طلبًا إلى الجمعية */
      propose: (o, preacherId) => run((s) => {
        const a = { audience: 'all', ...o, id: uid('a'), source: 'preacher', preacherId, doc: null, status: 'pending' }
        return {
          activities: [...s.activities, a],
          requests: [{ id: uid('r'), activityId: a.id, preacherId, status: 'pending', reason: '', at: Date.now(), proposed: true }, ...s.requests],
          log: [entry('request', `اقترح ${byId(s.preachers, preacherId).name} ${desc(s, a)}`, ['association', `imam:${a.mosqueId}`]), ...s.log],
        }
      }),
      /** رفع جدول: الصف الذي فيه داعية مصرح له يُعتمد مباشرة، والباقي ينزل فرصًا متاحة */
      importRows: (rows) => run((s) => {
        const acts = rows.map((o) => ({ audience: 'all', ...o, id: uid('a'), source: 'upload', doc: null, status: o.preacherId ? 'approved' : 'available', preacherId: o.preacherId || null }))
        const fixed = acts.filter((a) => a.preacherId).length
        return {
          activities: [...s.activities, ...acts],
          log: [entry('publish', `رفعت الجمعية جدولًا فيه ${acts.length} منشطًا: ${fixed} معتمدة و${acts.length - fixed} فرص متاحة`, ['association', ...new Set(acts.map((a) => `imam:${a.mosqueId}`)), ...new Set(acts.filter((a) => a.preacherId).map((a) => `preacher:${a.preacherId}`))]), ...s.log],
        }
      }),
      /** قياس الرضا بعد المنشط: يصل إلى الجمعية والمستشار الذكي */
      rate: (id, role, f) => run((s) => {
        const a = byId(s.activities, id)
        const who = role === 'imam' ? 'إمام المسجد' : byId(s.preachers, a.preacherId).name
        return {
          activities: patch(s.activities, id, { feedback: { ...a.feedback, [role]: { ...f, at: Date.now() } } }),
          log: [entry('rate', `قيّم ${who} ${desc(s, a)}: ${f.score} من 5`, ['association']), ...s.log],
        }
      }),
      addNeed: (n) => run((s) => ({
        needs: [{ ...n, id: uid('n'), status: 'new', activityId: null, at: Date.now() }, ...s.needs],
        log: [entry('need', `أبلغ إمام ${byId(s.mosques, n.mosqueId).name} عن احتياج: ${TYPES[n.type].label} في ${TOPICS[n.topic]}`, ['association']), ...s.log],
      })),
    }
  }, [])

  const value = useMemo(() => ({ s: state, ...actions, toast, toasts }), [state, actions, toast, toasts])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
