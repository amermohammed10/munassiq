import { useState } from 'react'
import { pct } from '../lib/logic.js'

/** أعمدة سلسلة واحدة مع قيمة عند المرور */
export function Columns({ data, label }) {
  const max = Math.max(4, ...data.map((d) => d.value)), [hov, setHov] = useState(null)
  return (
    <div className="columns" role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${d.value}`).join('، ')}`}>
      {data.map((d, i) => (
        <div key={d.label} className="col" onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
          <span className={`col-v ${hov === i || i === data.length - 1 ? 'on' : ''}`}>{d.value}</span>
          <i style={{ height: `calc((100% - 50px) * ${d.value / max})` }} /><small>{d.label}</small>
        </div>
      ))}
    </div>
  )
}

/** توزيع جزء من كل: شريط مقسم مع وسيلة إيضاح تحمل القيم */
export function Split({ data }) {
  const total = data.reduce((t, d) => t + d.value, 0)
  return (
    <div className="split">
      <div className="split-bar" role="img" aria-label={data.map((d) => `${d.label} ${d.value}`).join('، ')}>{data.filter((d) => d.value).map((d) => <i key={d.key} title={`${d.label}: ${d.value} (${pct(d.value, total)}%)`} style={{ flexGrow: d.value, background: d.color }} />)}</div>
      <ul>{data.map((d) => <li key={d.key}><i style={{ background: d.color }} />{d.label}<b>{d.value}</b><small>{pct(d.value, total)}%</small></li>)}</ul>
    </div>
  )
}

export function Ring({ value, size = 132, label }) {
  const r = 52, c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" role="img" aria-label={`${label} ${value}%`}><circle cx="60" cy="60" r={r} className="ring-bg" /><circle cx="60" cy="60" r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} /></svg>
      <div><b>{value}%</b>{label && <small>{label}</small>}</div>
    </div>
  )
}

/** مقارنة المساجد: المنفذ مقابل المستهدف */
export const MosqueBars = ({ rows, onPick }) => (
  <div className="mbars">
    {[...rows].sort((a, b) => b.st.pct - a.st.pct || b.st.done - a.st.done).map(({ m, st }) => (
      <button type="button" key={m.id} onClick={() => onPick?.(m)} title={`${m.name}: ${st.done} من ${m.target}`}>
        <span>{m.name}</span><span className="mbar-track"><i className={st.reached ? '' : 'zero'} style={{ width: `${st.pct}%` }} /></span><b>{st.done} من {m.target}</b>
      </button>
    ))}
  </div>
)
