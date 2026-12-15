// كل التواريخ محلية بصيغة YYYY-MM-DD
export const toDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fromDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const today = () => toDay(new Date())
export const addDays = (day, n) => { const d = fromDay(day); d.setDate(d.getDate() + n); return toDay(d) }
export const diffDays = (a, b) => Math.round((fromDay(a) - fromDay(b)) / 864e5)
export const weekday = (day) => fromDay(day).getDay()

/** أول يوم أسبوع محدد بعد عدد أيام لا يقل عن min */
export const nextWeekday = (from, wd, min = 1) => {
  let d = addDays(from, min)
  while (weekday(d) !== wd) d = addDays(d, 1)
  return d
}

const formatter = (opts, cal = 'gregory') => {
  const i = new Intl.DateTimeFormat(`ar-SA-u-ca-${cal}-nu-latn`, opts)
  return (day) => i.format(fromDay(day))
}
export const fmtShort = formatter({ day: 'numeric', month: 'short' })
export const fmtLong = formatter({ weekday: 'long', day: 'numeric', month: 'long' })
export const fmtFull = formatter({ day: 'numeric', month: 'long', year: 'numeric' })
export const fmtMonth = formatter({ month: 'long' })
export const fmtMonthYear = formatter({ month: 'long', year: 'numeric' })
export const fmtHijri = formatter({ day: 'numeric', month: 'long', year: 'numeric' }, 'islamic-umalqura')

export function ago(ts) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 6e4))
  if (m < 1) return 'الآن'
  if (m < 60) return `قبل ${m} د`
  const h = Math.round(m / 60)
  if (h < 24) return `قبل ${h} س`
  const d = Math.round(h / 24)
  return d === 1 ? 'أمس' : `قبل ${count(d, ['يوم', 'يومين', 'أيام', 'يومًا'])}`
}

/** صيغة العدد العربية: count(5, ['مسجد', 'مسجدان', 'مساجد', 'مسجدًا']) */
export function count(v, [one, two, few, many]) {
  if (v === 0) return `لا ${few}`
  if (v === 1) return one
  if (v === 2) return two
  const r = v % 100
  if (r >= 3 && r <= 10) return `${v} ${few}`
  return `${v} ${r <= 2 ? one : many}`
}
export const W = {
  day: ['يوم واحد', 'يومان', 'أيام', 'يومًا'],
  hour: ['ساعة واحدة', 'ساعتان', 'ساعات', 'ساعة'],
  mosque: ['مسجد واحد', 'مسجدان', 'مساجد', 'مسجدًا'],
  activity: ['منشط واحد', 'منشطان', 'مناشط', 'منشطًا'],
  opp: ['فرصة واحدة', 'فرصتان', 'فرص', 'فرصة'],
  preacher: ['داعية واحد', 'داعيتان', 'دعاة', 'داعية'],
}
