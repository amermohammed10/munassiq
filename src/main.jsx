import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Award, CalendarDays, Camera, ClipboardList, Inbox, Landmark, LayoutDashboard, Megaphone, MessageSquarePlus, Smile, Sparkles, Users } from 'lucide-react'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/latin-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/ibm-plex-sans-arabic/latin-600.css'
import '@fontsource/el-messiri/arabic-700.css'
import '@fontsource/el-messiri/latin-700.css'
import './styles/app.css'
import { StoreProvider } from './lib/store.jsx'
import Landing from './landing/Landing.jsx'

// البوابات تُحمَّل عند الحاجة فقط حتى تبقى الصفحة الرئيسية خفيفة
const pick = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })))
const A = () => import('./portals/association/pages.jsx'), V = () => import('./portals/association/Advisor.jsx'), P = () => import('./portals/preacher/pages.jsx'), I = () => import('./portals/imam/pages.jsx'), F = () => import('./components/Feedback.jsx')
const Shell = lazy(() => import('./components/Shell.jsx')), Present = lazy(() => import('./landing/Present.jsx')), Guide = lazy(() => import('./landing/Guide.jsx'))

const PORTALS = {
  association: [
    ['', 'لوحة الجمعية', LayoutDashboard, null, pick(A, 'Dashboard')], ['advisor', 'المستشار الذكي', Sparkles, null, pick(V, 'default')], ['mosques', 'المساجد', Landmark, null, pick(A, 'Mosques')], ['preachers', 'الدعاة', Users, null, pick(A, 'Preachers')],
    ['opportunities', 'المناشط والفرص', Megaphone, null, pick(A, 'Opportunities')], ['requests', 'طلبات التنسيق', Inbox, 'requests', pick(A, 'Requests')], ['schedule', 'جدول المناشط', CalendarDays, null, pick(A, 'ScheduleAll')],
    ['hours', 'الساعات التطوعية', Award, null, pick(A, 'Hours')], ['reports', 'التقارير والتحليلات', ClipboardList, null, pick(V, 'Reports')],
  ],
  preacher: [
    ['', 'لوحتي', LayoutDashboard, null, pick(P, 'Dashboard')], ['opportunities', 'الفرص واقتراح منشط', Megaphone, null, pick(P, 'Opportunities')], ['requests', 'طلباتي', Inbox, null, pick(P, 'Requests')], ['schedule', 'جدولي', CalendarDays, null, pick(P, 'MySchedule')], ['record', 'سجلي وساعاتي', Award, null, pick(P, 'Record')], ['feedback', 'قياس الرضا', Smile, 'feedback', pick(F, 'PreacherFeedback')],
  ],
  imam: [
    ['', 'لوحة المسجد', LayoutDashboard, null, pick(I, 'Dashboard')], ['needs', 'احتياج المسجد', MessageSquarePlus, null, pick(I, 'Needs')], ['schedule', 'جدول المسجد', CalendarDays, null, pick(I, 'ImamSchedule')], ['docs', 'تأكيد التنفيذ', Camera, 'docs', pick(I, 'Docs')], ['hours', 'ساعاتي التطوعية', Award, null, pick(I, 'ImamHours')], ['feedback', 'قياس الرضا', Smile, 'feedback', pick(F, 'ImamFeedback')],
  ],
}
const Scroll = () => { const { pathname } = useLocation(); useEffect(() => { scrollTo(0, 0) }, [pathname]); return null }

createRoot(document.getElementById('root')).render(
  <StrictMode><StoreProvider><HashRouter><Scroll /><Suspense fallback={<div className="boot" />}><Routes>
    <Route path="/" element={<Landing />} /><Route path="/present" element={<Present />} /><Route path="/guide" element={<Guide />} />
    {Object.entries(PORTALS).map(([role, nav]) => <Route key={role} path={`/${role}`} element={<Shell role={role} nav={nav} />}>{nav.map(([path, , , , C]) => <Route key={path} {...(path ? { path } : { index: true })} element={<C />} />)}</Route>)}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense></HashRouter></StoreProvider></StrictMode>,
)
