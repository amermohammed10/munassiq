// عناصر مشتركة بين الصفحة الرئيسية والعرض التقديمي
import { useEffect, useRef, useState } from 'react'
import { DEFAULT_WEIGHTS, SETTINGS } from '../data/config.js'
import { IMAM_SURVEY } from '../data/evidence.js'
import { WEIGHT_LABELS } from '../lib/logic.js'
import { Num } from '../components/ui.jsx'

/** منحنى ناعم يمر بين النقاط */
const ridge = (pts) => {
  let d = `M${pts[0][0]} 900L${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [x, y] = pts[i], m = (a + x) / 2; d += `C${m} ${b} ${m} ${y} ${x} ${y}` }
  return `${d}L${pts.at(-1)[0]} 900Z`
}
const R = {
  far: ridge([[-60, 500], [120, 430], [300, 492], [520, 392], [700, 470], [900, 412], [1090, 480], [1290, 384], [1480, 462], [1680, 420]]),
  mid: ridge([[-60, 590], [160, 520], [340, 606], [560, 536], [760, 628], [960, 566], [1200, 540], [1400, 604], [1680, 520]]),
  near: ridge([[-60, 700], [140, 640], [350, 660], [520, 726], [700, 700], [880, 742], [1080, 700], [1280, 640], [1480, 690], [1680, 630]]),
  front: ridge([[-60, 800], [260, 776], [520, 812], [800, 796], [1080, 818], [1340, 780], [1680, 806]]),
}
// المساجد: أربعة في المدينة وثمانية في القرى [x, y, الحجم]
const CITY = [[690, 806, 1.15], [776, 800, 1.35], [872, 803, 1.3], [958, 810, 1.1]]
const VILLAGE = [[352, 660, 0.82], [446, 700, 0.86], [560, 538, 0.62], [652, 590, 0.66], [1010, 560, 0.62], [1106, 548, 0.64], [1194, 668, 0.84], [1280, 642, 0.8]]
const ALL = [...CITY, ...VILLAGE]
export const SCENE = { total: ALL.length, lights: 16, before: CITY.length, after: ALL.length }

const spot = ([x, y, k], i, n) => [x + (i - (n - 1) / 2) * 15 * k, y - 62 * k - (n > 2 && i % 3 ? 7 : 0)]
const LIGHTS = Array.from({ length: 16 }, (_, i) => {
  const c = i >> 2, j = i % 4
  return { from: spot(CITY[c], j, 4), to: j < 2 ? spot(CITY[c], j, 2) : spot(VILLAGE[[3, 2, 1, 0, 4, 5, 6, 7][c * 2 + j - 2]], 0, 1), moves: j >= 2, delay: j >= 2 ? (c * 2 + j - 2) * 110 : 0 }
})
const DELAY = (v) => 900 + [3, 2, 1, 0, 4, 5, 6, 7].indexOf(v) * 110

const Mosque = ({ p: [x, y, k], lit, delay = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} className={`mosque ${lit ? 'lit' : ''}`} style={{ '--d': `${delay}ms` }}>
    <path className="body" d="M-20 0v-20h4c0-12 10-13 14-21 4 8 14 9 14 21h4V0zM20 0v-44l3.500-7 3.500 7V0z" /><path className="edge" d="M-2-41v-8" /><path className="glow" d="M-8 0v-9c0-5 4-5 6-8 2 3 6 3 6 8v9zM22-38h3v5h-3z" />
  </g>
)
const House = ({ x, y, h }) => <g transform={`translate(${x} ${y})`}><path d={`M-11 0L-8-${h}H8L11 0z`} fill="#0b2f29" /><path d={`M-8-${h}H8`} stroke="#d9c2ad" strokeWidth="1.600" /><path d={`M-3-${h - 9}h2v4h-2zM2-${h - 9}h2v4h-2zM-3-${h - 18}h2v4h-2z`} fill="#c8956c" opacity=".7" /></g>

/** مشهد المساجد بين الجبال: العدد نفسه من المناشط، وتوزيع مختلف */
export function Scene({ on }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches) return
    const move = (e) => { el.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3)) }
    addEventListener('pointermove', move, { passive: true }); return () => removeEventListener('pointermove', move)
  }, [])
  return (
    <svg ref={ref} className={`scene ${on ? 'on' : ''}`} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" role="img" aria-label={on ? 'المناشط موزعة على كل المساجد في المدينة والقرى' : 'المناشط متركزة في مساجد المدينة، ومساجد القرى بلا مناشط'}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#08231f" /><stop offset=".24" stopColor="#12493e" /><stop offset=".38" stopColor="#4f8a73" /><stop offset=".5" stopColor="#e2b48c" /></linearGradient>
        <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b917d" /><stop offset=".4" stopColor="#8db09c" /></linearGradient>
        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c6a5a" /><stop offset=".6" stopColor="#4a8271" /></linearGradient>
        <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#164b40" /><stop offset="1" stopColor="#1d5a4c" /></linearGradient>
        <radialGradient id="lamp"><stop offset="0" stopColor="#fff3d9" /><stop offset=".35" stopColor="#ffd592" /><stop offset="1" stopColor="#ffd592" stopOpacity="0" /></radialGradient>
        <radialGradient id="fog"><stop offset="0" stopColor="#f3e6da" stopOpacity=".55" /><stop offset="1" stopColor="#f3e6da" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="-100" width="1800" height="900" fill="url(#sky)" />
      <path d="M642 96a44 44 0 1 0 40 62 36 36 0 1 1-40-62z" fill="#f1dcc7" />
      <g fill="#fff" opacity=".5">{[[90, 90], [420, 70], [520, 190], [640, 60], [760, 150], [160, 250], [390, 260], [960, 50], [1180, 90], [1400, 60], [1510, 170]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? 1.5 : 2.2} />)}</g>
      <g className="par p1"><path d={R.far} fill="url(#g1)" /></g>
      <ellipse className="fog f1" cx="500" cy="560" rx="560" ry="46" fill="url(#fog)" />
      <g className="par p2"><path d={R.mid} fill="url(#g2)" />{VILLAGE.slice(2, 6).map((p, i) => <Mosque key={i} p={p} lit={on} delay={DELAY(i + 2)} />)}</g>
      <ellipse className="fog f2" cx="1150" cy="664" rx="620" ry="40" fill="url(#fog)" />
      <g className="par p3"><path d={R.near} fill="url(#g3)" />
        <g className="terrace">{[0, 1, 2, 3].map((i) => <path key={i} d={`M${1120 + i * 22} ${702 + i * 17}C${1200 + i * 10} ${672 + i * 17} ${1310} ${664 + i * 18} ${1440 - i * 14} ${700 + i * 16}`} />)}{[0, 1, 2].map((i) => <path key={i} d={`M${150 + i * 18} ${668 + i * 18}C${240} ${650 + i * 18} ${330} ${672 + i * 18} ${430 - i * 16} ${716 + i * 14}`} />)}</g>
        {[0, 1, 6, 7].map((i) => <Mosque key={i} p={VILLAGE[i]} lit={on} delay={DELAY(i)} />)}</g>
      <g className="ribbons">{VILLAGE.map(([x, y, k], i) => <path key={i} pathLength="1" style={{ '--d': `${DELAY(i) - 800}ms` }} d={`M824 742C${824 + (x - 824) * 0.2} ${y - 60} ${824 + (x - 824) * 0.7} ${y - 150 * k} ${x} ${y - 62 * k}`} />)}</g>
      <g className="par p4"><path d={R.front} fill="#0c332c" />{[[628, 812, 44], [734, 806, 52], [822, 806, 40], [914, 808, 54], [1004, 816, 42], [596, 814, 32], [1034, 818, 30]].map(([x, y, h]) => <House key={x} {...{ x, y, h }} />)}{CITY.map((p, i) => <Mosque key={i} p={p} lit />)}</g>
      <g className="lights">{LIGHTS.map((l, i) => { const [x, y] = on ? l.to : l.from; return <g key={i} className="lx" style={{ transform: `translateX(${x}px)`, '--d': `${on ? l.delay : 0}ms` }}><g className="ly" style={{ transform: `translateY(${y}px)` }}><circle r="15" fill="url(#lamp)" /><circle r="3.600" fill="#fffaf0" /></g></g> })}</g>
    </svg>
  )
}
export const Toggle = ({ on, set }) => (
  <div className="balance">
    <div className="seg" role="group" aria-label="طريقة توزيع المناشط"><button type="button" aria-pressed={!on} onClick={() => set(false)}>بلا تنسيق</button><button type="button" aria-pressed={on} onClick={() => set(true)}>مع منسق الداعية الذكي</button></div>
    <dl><div><dt>المناشط</dt><dd>{SCENE.lights}</dd></div><div className="hl"><dt>مساجد وصلها منشط</dt><dd><Num value={on ? SCENE.after : SCENE.before} /> <small>من {SCENE.total}</small></dd></div></dl>
    <p>الجهد نفسه، وتوزيع يصل إلى الجميع. مثال توضيحي ببيانات افتراضية.</p>
  </div>
)

/** استبيان الأئمة: 15 مسجدًا يتلون منها ما ينطبق عليه كل اكتشاف */
export function Survey() {
  return (
    <div className="survey">
      <div className="findings">{IMAM_SURVEY.findings.map((x) => <div key={x.id} className="finding"><small>{x.level}</small><b>{x.title}</b><p>{x.text}</p></div>)}</div>
      <p className="source">{IMAM_SURVEY.note}</p>
    </div>
  )
}

/** تجربة حية لدرجة الأولوية بالأوزان الافتراضية نفسها المستخدمة في المنصة */
export function Scorer() {
  const [v, set] = useState({ done: 0, days: 45, setting: 'village', coming: false }), target = 3, w = DEFAULT_WEIGHTS
  const pts = { gap: w.gap * (1 - v.done / target), recency: (w.recency * Math.min(60, v.days)) / 60, upcoming: v.coming ? 0 : w.upcoming, remote: w.remote * SETTINGS[v.setting].remote }
  const score = Math.round(Object.values(pts).reduce((a, b) => a + b, 0)), lv = score >= 70 ? ['عاجلة', 'hot'] : score >= 45 ? ['متوسطة', 'mid'] : ['مستقرة', 'calm']
  return (
    <div className="scorer">
      <div className="knobs">
        <label><span>مناشط نُفذت هذا الشهر <b>{v.done} من {target}</b></span><input type="range" min="0" max="3" value={v.done} onChange={(e) => set({ ...v, done: +e.target.value })} /></label>
        <label><span>أيام منذ آخر منشط <b>{v.days}</b></span><input type="range" min="0" max="90" step="5" value={v.days} onChange={(e) => set({ ...v, days: +e.target.value })} /></label>
        <div className="seg" role="group" aria-label="موقع المسجد">{Object.entries(SETTINGS).map(([k, x]) => <button type="button" key={k} aria-pressed={v.setting === k} onClick={() => set({ ...v, setting: k })}>{x.label}</button>)}</div>
        <label className="check"><input type="checkbox" checked={v.coming} onChange={(e) => set({ ...v, coming: e.target.checked })} />له موعد معتمد قادم</label>
      </div>
      <div className={`gauge ${lv[1]}`}><strong>{score}</strong><span>أولوية {lv[0]}</span>
        <ul>{Object.entries(pts).map(([k, p]) => <li key={k}><span>{WEIGHT_LABELS[k]}</span><i><u style={{ width: `${(p / w[k]) * 100}%` }} /></i><b>{Math.round(p)}</b></li>)}</ul></div>
    </div>
  )
}
