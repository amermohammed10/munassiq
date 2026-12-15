// العرض التقديمي للجنة: الأسهم أو المسافة للتنقل، و F لملء الشاشة
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Expand, Play, X } from 'lucide-react'
import logo from '../assets/hodah-logo.png'
import '../styles/landing.css'
import '../styles/present.css'
import { BUILT, PLANNED } from '../data/roadmap.js'
import { Brand, Mark } from '../components/ui.jsx'
import { CYCLE, Phases } from './Landing.jsx'
import { Scene, Survey } from './parts.jsx'

function Balance() {
  const [on, set] = useState(false)
  useEffect(() => { const t = setTimeout(() => set(true), 900); return () => clearTimeout(t) }, [])
  return <><Scene on={on} /><div className="sl-over"><h2>الجهد نفسه يصل إلى مساجد أكثر</h2></div></>
}
const AI = [['يقترح الآن', ['المساجد الأحوج أولًا، مع السبب', 'الداعية الأنسب لكل مسجد', 'عناوين مناسبة للاحتياج']], ['يضيف لاحقًا (مقترح)', ['قراءة الجدول المرفوع: صورة أو Word أو PDF', 'صياغة التقارير بلغة طبيعية', 'التعلم من الحضور والسجل']], ['لا يفعل أبدًا', ['اعتماد منشط بنفسه', 'كتابة المحتوى الشرعي', 'التواصل نيابة عن الجمعية']]]
const SLIDES = [
  ['dark', () => <><Scene on /><div className="sl-title"><Mark size={110} /><h1>منسق الداعية الذكي</h1><p>نوصل الداعية إلى المسجد الذي ينتظره</p></div></>],
  ['white', () => <div className="sl"><h2>كيف توصل جمعيات الدعوة المناشط بانتظام إلى المساجد الأقل تغطية؟</h2><Survey /></div>],
  ['deep', () => <div className="sl who-sl"><div><h2>المستفيد: إمام مسجد قليل التغطية</h2><p>يعرف ما يحتاجه المصلون، ويصعب عليه الوصول إلى داعية متخصص ومصرح له في الوقت المناسب.</p></div><ul><li><b>الجمعية</b>تشغّل المنصة وتعتمد</li><li><b>الداعية</b>يقدم المنشط</li><li><b>مرتادو المسجد</b>ينتفعون في النهاية</li></ul></div>],
  ['dark', Balance],
  ['mist', () => <div className="sl"><h2>أربع خطوات تجمع ثلاثة أطراف</h2><ol className="sl-flow">{CYCLE.map(([I, w, t, d], i) => <li key={t} style={{ '--i': i }}><span className="arch"><I size={34} strokeWidth={1.6} /></span><b>{w}: {t}</b><p>{d}</p></li>)}</ol></div>],
  ['deep', () => <div className="sl"><h2>المستشار الذكي يقترح، والقرار للجمعية</h2><div className="sl-ai">{AI.map(([t, l]) => <div key={t}><h3>{t}</h3><ul>{l.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div></div>],
  ['white', () => <div className="sl"><h2>قابل للتنفيذ خلال ستة أشهر</h2><Phases /><div className="now-next"><div><h3>منفذ في النموذج</h3><ul>{BUILT.slice(0, 4).map((x) => <li key={x}><i className="ok" />{x}</li>)}</ul></div><div className="next-col"><h3>مقترح للتطوير</h3><ul>{PLANNED.slice(0, 4).map((x) => <li key={x}><i />{x}</li>)}</ul></div></div></div>],
  ['mist', () => <div className="sl kpi-sl"><h2>كيف نعرف أننا نجحنا؟</h2><p className="kpi-name">نسبة المساجد التي وصلها منشط معتمد واحد على الأقل كل 30 يومًا</p><dl><div><dt>القياس</dt><dd>المساجد المخدومة من إجمالي المساجد المسجلة</dd></div><div><dt>المصدر</dt><dd>تأكيد الإمام لتنفيذ المنشط</dd></div><div><dt>الاستمرار (مقترح)</dt><dd>تشغّله الجمعية بمنسق واحد، ويتوسع منطقة بعد أخرى</dd></div></dl><figure><img src={logo} alt="شعار جمعية هداة الدعوية" /><figcaption>من الجمعيات المنفذة، وبالتنسيق مع الجمعيات الدعوية في عسير</figcaption></figure></div>],
  ['dark', () => <><Scene on /><div className="sl-title"><h1>نرى ذلك الآن في المنصة</h1><Link className="btn copper big" to="/association" onClick={() => sessionStorage.setItem('guide', '1')}><Play size={22} />بدء العرض الحي</Link></div></>],
]

export default function Present() {
  const [p, setP] = useSearchParams(), go = useNavigate(), i = Math.min(SLIDES.length - 1, Math.max(0, (+p.get('s') || 1) - 1))
  const to = (n) => n >= 0 && n < SLIDES.length && setP({ s: n + 1 }, { replace: true })
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())
  useEffect(() => {
    const k = (e) => {
      if (e.target.matches('input, select')) return
      if (['ArrowLeft', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.target.matches('button, a'))) { e.preventDefault(); to(i + 1) }
      else if (['ArrowRight', 'PageUp'].includes(e.key)) to(i - 1)
      else if (e.key === 'f' || e.key === 'F' || e.key === 'ب') full()
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [i])
  const [tone, S] = SLIDES[i]
  return (
    <div className={`land deck ${tone}`}>
      <section key={i} className="slide"><S /></section>
      <div className="deck-bar"><Brand size={30} /><span className="deck-dots">{SLIDES.map((_, n) => <button key={n} type="button" aria-label={`الشريحة ${n + 1}`} aria-current={n === i} onClick={() => to(n)} />)}</span>
        <span className="row"><button type="button" className="icon-btn" aria-label="السابق" disabled={!i} onClick={() => to(i - 1)}><ArrowRight size={19} /></button><button type="button" className="icon-btn" aria-label="التالي" disabled={i === SLIDES.length - 1} onClick={() => to(i + 1)}><ArrowLeft size={19} /></button><button type="button" className="icon-btn" aria-label="ملء الشاشة" onClick={full}><Expand size={18} /></button><button type="button" className="icon-btn" aria-label="إغلاق العرض" onClick={() => go('/')}><X size={19} /></button></span></div>
    </div>
  )
}
