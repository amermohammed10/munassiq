import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, BookOpen, Building2, CalendarX2, Check, Mic, MonitorPlay, MoonStar, PhoneOff, ShieldCheck, Sparkles, Shuffle } from 'lucide-react'
import logo from '../assets/hodah-logo.png'
import '../styles/landing.css'
import { BUILT, PHASES, PLANNED } from '../data/roadmap.js'
import { Brand } from '../components/ui.jsx'
import { Scene, Survey } from './parts.jsx'

/** الدورة المبسطة: أربع خطوات فقط من إضافة المنشط إلى احتساب أثره */
export const CYCLE = [
  [Building2, 'الجمعية', 'تضيف المناشط', 'منشطًا واحدًا أو جدولًا كاملًا، والمستشار الذكي يقترح المساجد الأحوج.'],
  [Mic, 'الداعية', 'يختار أو يقترح', 'يطلب فرصة تناسبه، أو يقترح منشطًا جديدًا بنفسه.'],
  [ShieldCheck, 'الجمعية', 'تعتمد', 'بعد التحقق من تصريح تيسير وعدم تعارض المواعيد.'],
  [MoonStar, 'الإمام', 'يؤكد التنفيذ', 'بضغطة بعد المنشط، فتُحتسب ساعات تطوعية للداعية وللإمام.'],
]
export const ENTRIES = [
  ['association', 'الجمعية', Building2, 'تضيف المناشط أو ترفع جدولًا، وتعتمد الطلبات، وتصدّر الجدول إلى Word.'],
  ['preacher', 'الداعية', Mic, 'يختار الفرصة المناسبة أو يقترح منشطًا، ويتابع جدوله وساعاته.'],
  ['imam', 'الإمام', MoonStar, 'يبلغ عن احتياج مسجده، وينسخ الإعلان، ويؤكد التنفيذ.'],
]
const PROBLEMS = [
  [PhoneOff, 'الإمام لا يعرف من يتواصل معه', 'يريد كلمة أو درسًا لجماعته، ولا يعرف أي داعية متاح ومصرح له.'],
  [CalendarX2, 'الداعية لا يعرف أي مسجد يحتاجه', 'مستعد للمشاركة، لكن الفرص لا تصله منظمة، ولا يجد تذكيرًا ولا حافزًا، فيقل تفاعل بعض الدعاة.'],
  [Shuffle, 'المناشط تتكرر وتغيب', 'تتجمع في مساجد بعينها، وتغيب عن مساجد الأحياء الطرفية والقرى.'],
]

export const Phases = () => <ol className="phases">{PHASES.map((p) => <li key={p.when}><small>{p.when}</small><b>{p.title}</b><p>{p.text}</p></li>)}</ol>

export default function Landing() {
  const [on, set] = useState(false), top = useRef(null), [solid, setSolid] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => set(true), 1400)
    const io = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting)); io.observe(top.current)
    return () => { clearTimeout(t); io.disconnect() }
  }, [])
  const jump = (id) => (e) => { e.preventDefault(); document.getElementById(id).scrollIntoView({ behavior: 'smooth' }) }
  return (
    <div className="land">
      <header className={`land-top ${solid ? 'solid' : ''}`}><Brand size={42} /><nav>{[['problem', 'المشكلة'], ['how', 'كيف يعمل'], ['users', 'المستخدمون'], ['advisor', 'المستشار الذكي']].map(([id, l]) => <a key={id} href={`#${id}`} onClick={jump(id)}>{l}</a>)}</nav><Link className="btn" to="/guide">دليل الاستخدام</Link></header>

      <section className="hero"><Scene on={on} /><i ref={top} className="hero-mark" />
        <div className="hero-text"><h1>نوصل الداعية إلى المسجد الذي ينتظره</h1><p>منصة تساعد جمعيات الدعوة في المملكة على توزيع الكلمات والدروس على المساجد بانتظام: أي مسجد يحتاج، ومن الداعية الأنسب، ومتابعة المنشط حتى تنفيذه.</p>
          <div className="row"><a className="btn copper" href="#users" onClick={jump('users')}>جرّب المنصة<ArrowLeft size={18} /></a><Link className="btn glass" to="/guide"><BookOpen size={18} />دليل الاستخدام</Link><Link className="btn glass" to="/present"><MonitorPlay size={18} />العرض التقديمي</Link></div></div>
      </section>

      <section id="problem" className="band white"><div className="wrap">
        <h2>المشكلة باختصار</h2><p className="lead">الدعاة موجودون، والمساجد تنتظر. ما ينقص هو <b>التنسيق</b>.</p>
        <div className="cards3">{PROBLEMS.map(([I, t, d]) => <div key={t}><I size={28} /><b>{t}</b><p>{d}</p></div>)}</div>
        <h3 className="mt">ماذا سمعنا من الميدان؟</h3><Survey />
      </div></section>

      <section id="how" className="band mist"><div className="wrap"><h2>كيف يعمل؟ أربع خطوات فقط</h2>
        <ol className="cycle">{CYCLE.map(([I, who, t, d], i) => <li key={t}><span className="num">{i + 1}</span><I size={26} /><b>{t}</b><small>{who}</small><p>{d}</p></li>)}</ol></div></section>

      <section id="users" className="band enter"><div className="wrap"><h2>اختر دورك وجرّب</h2><p>لا حساب ولا كلمة مرور. وتستطيع التبديل بين الأدوار في أي وقت.</p>
        <div className="entries">{ENTRIES.map(([r, l, I, d]) => <Link key={r} to={`/${r}`}><span className="arch"><I size={34} strokeWidth={1.6} /></span><b>{l}</b><p>{d}</p><em>دخول<ArrowLeft size={17} /></em></Link>)}</div></div></section>

      <section id="advisor" className="band deep"><div className="wrap"><div className="split-head"><h2><Sparkles size={28} /> المستشار الذكي</h2><p>يقترح على الجمعية أين تبدأ ومن ترسل، ويكتب سبب كل اقتراح. والقرار للجمعية دائمًا.</p></div>
        <ul className="adv-list"><li><b>أي مسجد أولًا؟</b>يرتب المساجد من الأحوج: الأبعد عن مستهدفه، والأطول انقطاعًا.</li><li><b>من الداعية الأنسب؟</b>حسب التخصص والوقت والقرب، ويستبعد من لا تصريح له.</li><li><b>ماذا نقدم؟</b>يقترح عناوين مناسبة لاحتياج المسجد وفئته.</li></ul>
        <p className="honest"><ShieldCheck size={18} />يعمل المستشار في هذا النموذج بقواعد واضحة، ولا يتصل بنموذج ذكاء اصطناعي. والذكاء الاصطناعي مرحلة مقترحة. <Link to="/guide#ai">التفاصيل في الدليل</Link></p></div></section>

      <section className="band white"><div className="wrap">
        <div className="now-next"><div><h3>منفذ في هذا النموذج</h3><ul>{BUILT.map((x) => <li key={x}><Check size={17} />{x}</li>)}</ul></div><div className="next-col"><h3>مقترح للتطوير</h3><ul>{PLANNED.map((x) => <li key={x}><i />{x}</li>)}</ul></div></div>
      </div></section>

      <footer className="land-foot"><div className="wrap"><div><Brand size={40} /><p>نموذج أولي قُدّم إلى هكثون الابتكار الدعوي. جميع بيانات المنصة افتراضية.</p></div><figure><img src={logo} alt="شعار جمعية هداة الدعوية" width="150" height="120" loading="lazy" /><figcaption>من الجمعيات المنفذة، وبالتنسيق مع الجمعيات الدعوية في عسير</figcaption></figure></div></footer>
    </div>
  )
}
