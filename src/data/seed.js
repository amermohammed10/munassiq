// يبني حالة البداية نسبةً إلى تاريخ اليوم، حتى تبقى البيانات منطقية في أي يوم يُفتح فيه العرض
import { MOSQUES } from './mosques.js'
import { PREACHERS } from './preachers.js'
import { DEFAULT_WEIGHTS } from './config.js'
import { addDays, nextWeekday, today } from '../lib/dates.js'

export const VERSION = 3

// [المسجد، الداعية، النوع، الموضوع، العنوان، منذ كم يوم، الوقت، الحضور]
const RECENT = [
  ['m1', 'p3', 'kalima', 'akhlaq', 'حق الجار في الإسلام', 3, 'isha', 130],
  ['m1', 'p1', 'dars', 'tafsir', 'هدايات من سورة الحجرات', 8, 'isha', 96],
  ['m1', 'p4', 'kalima', 'fiqh', 'أخطاء شائعة في الوضوء والصلاة', 14, 'isha', 118],
  ['m1', 'p3', 'muhadara', 'family', 'الأبناء والأجهزة: توجيه بلا صدام', 20, 'isha', 160],
  ['m1', 'p1', 'kalima', 'aqeedah', 'أثر التوحيد في طمأنينة القلب', 26, 'maghrib', 105],
  ['m2', 'p3', 'kalima', 'akhlaq', 'الصدق والأمانة في العمل', 4, 'isha', 140],
  ['m2', 'p4', 'dars', 'fiqh', 'أحكام المسافر: القصر والجمع', 11, 'isha', 88],
  ['m2', 'p2', 'muhadara', 'seerah', 'شباب حول الرسول ﷺ', 17, 'isha', 175],
  ['m2', 'p3', 'kalima', 'family', 'صلة الرحم: خطوات عملية', 24, 'isha', 122],
  ['m5', 'p1', 'dars', 'tafsir', 'كيف نتدبر القرآن؟', 6, 'isha', 84],
  ['m5', 'p2', 'yawm', 'seerah', 'السيرة في يوم: محطات ومعالم', 15, 'asr', 140],
  ['m5', 'p4', 'kalima', 'akhlaq', 'بر الوالدين في زمن الانشغال', 23, 'isha', 92],
  ['m11', 'p3', 'kalima', 'family', 'تربية الأبناء على الصلاة', 9, 'isha', 70],
  ['m11', 'p4', 'kalima', 'akhlaq', 'حق الجار في الإسلام', 21, 'isha', 64],
  ['m9', 'p1', 'kalima', 'aqeedah', 'حسن الظن بالله عند الشدائد', 18, 'maghrib', 58],
  ['m3', 'p3', 'kalima', 'family', 'صلة الرحم: خطوات عملية', 27, 'isha', 41],
  ['m8', 'p2', 'kalima', 'akhlaq', 'الصدق والأمانة في العمل', 22, 'isha', 46],
]

// سجل الأشهر السابقة: تركيز واضح في مراكز المدن، وهو ما تكشفه لوحة الجمعية
const OLD_M = ['m1', 'm2', 'm5', 'm1', 'm11', 'm2', 'm9', 'm1', 'm5', 'm2', 'm3', 'm1', 'm2', 'm8', 'm5', 'm11', 'm1', 'm2', 'm9', 'm5']
const OLD_P = ['p3', 'p1', 'p4', 'p2', 'p3', 'p4', 'p1', 'p3', 'p5', 'p7']
const OLD_T = ['kalima', 'kalima', 'dars', 'kalima', 'muhadara', 'kalima', 'dars', 'kalima']
const OLD_TITLES = {
  fiqh: 'صفة الصلاة كما علّمنا النبي ﷺ',
  akhlaq: 'بر الوالدين في زمن الانشغال',
  seerah: 'مواقف من رحمة النبي ﷺ بالناس',
  tafsir: 'وقفات مع سورة الفاتحة',
  family: 'المودة والرحمة: كيف نبني بيتًا مطمئنًا؟',
  aqeedah: 'أركان الإيمان: كيف نعيشها كل يوم؟',
  hadith: 'إنما الأعمال بالنيات: وقفات عملية',
}

export function buildSeed() {
  const now = today()
  const ts = (daysAgo, h = 0) => Date.now() - daysAgo * 864e5 - h * 36e5
  const acts = []
  let k = 0
  const add = (a) => {
    acts.push({ id: `a${++k}`, audience: 'all', source: 'association', preacherId: null, doc: null, ...a })
    return `a${k}`
  }
  const done = (m, p, type, topic, title, d, slot, attendance) =>
    add({
      mosqueId: m, preacherId: p, type, topic, title, day: addDays(now, -d), slot, status: 'done', doneAt: ts(d - 1),
      doc: { attendance, outcome: 'full', note: '', photo: 'sample', at: ts(d - 1, 2) },
    })

  RECENT.forEach((r) => done(...r))
  // مساجد القرى: آخر منشط قديم، ومسجد أبي بكر الصديق (m12) لم يُنفذ فيه أي منشط
  done('m4', 'p1', 'kalima', 'aqeedah', OLD_TITLES.aqeedah, 52, 'isha', 33)
  done('m7', 'p2', 'kalima', 'seerah', OLD_TITLES.seerah, 47, 'maghrib', 28)
  done('m6', 'p4', 'kalima', 'fiqh', OLD_TITLES.fiqh, 96, 'isha', 22)
  done('m10', 'p7', 'kalima', 'tafsir', OLD_TITLES.tafsir, 71, 'isha', 27)
  for (let i = 0; i < 46; i++) {
    const p = PREACHERS.find((x) => x.id === OLD_P[(i * 3) % OLD_P.length])
    const topic = p.topics[i % p.topics.length]
    done(OLD_M[i % OLD_M.length], p.id, OLD_T[i % OLD_T.length], topic, OLD_TITLES[topic], 33 + Math.floor(i * 2.75), i % 4 === 0 ? 'maghrib' : 'isha', 40 + ((i * 37) % 90))
  }

  // بانتظار مراجعة الشاهد: اعتماده يرفع عدد المساجد المخدومة فورًا
  const rev = add({
    mosqueId: 'm4', preacherId: 'p1', type: 'kalima', topic: 'aqeedah', title: 'حسن الظن بالله عند الشدائد', audience: 'elders', day: addDays(now, -2), slot: 'isha', status: 'awaiting_review',
    doc: { attendance: 38, outcome: 'full', note: 'تفاعل جيد من كبار السن، وطلبوا درسًا في الطهارة.', photo: 'sample', at: ts(1, 3) },
  })
  // موعدها مضى ولم توثق
  const late1 = add({ mosqueId: 'm3', preacherId: 'p3', type: 'kalima', topic: 'family', title: 'تربية الأبناء على الصلاة', day: addDays(now, -1), slot: 'isha', status: 'approved' })
  const late2 = add({ mosqueId: 'm9', preacherId: 'p4', type: 'dars', topic: 'fiqh', title: 'أحكام المسافر: القصر والجمع', day: addDays(now, -3), slot: 'isha', status: 'approved' })
  // معتمدة قادمة
  const up1 = add({ mosqueId: 'm1', preacherId: 'p3', type: 'kalima', topic: 'family', title: 'المودة والرحمة: كيف نبني بيتًا مطمئنًا؟', day: nextWeekday(now, 1, 2), slot: 'isha', status: 'approved' })
  const up2 = add({ mosqueId: 'm7', preacherId: 'p2', type: 'kalima', topic: 'seerah', title: 'شباب حول الرسول ﷺ', audience: 'youth', day: nextWeekday(now, 3, 3), slot: 'maghrib', status: 'approved' })
  const up3 = add({ mosqueId: 'm2', preacherId: 'p4', type: 'dars', topic: 'fiqh', title: 'أخطاء شائعة في الوضوء والصلاة', audience: 'youth', day: nextWeekday(now, 2, 2), slot: 'isha', status: 'approved' })
  const up4 = add({ mosqueId: 'm5', preacherId: 'p1', type: 'dars', topic: 'tafsir', title: 'هدايات من سورة الحجرات', day: nextWeekday(now, 4, 4), slot: 'isha', status: 'approved' })
  // طلبات معلقة، أحدها لداعية تصريحه قيد التجديد
  const pe1 = add({ mosqueId: 'm8', preacherId: 'p2', type: 'kalima', topic: 'akhlaq', title: 'حق الجار في الإسلام', day: nextWeekday(now, 5, 3), slot: 'isha', status: 'pending' })
  const pe2 = add({ mosqueId: 'm11', preacherId: 'p8', type: 'kalima', topic: 'akhlaq', title: 'بر الوالدين في زمن الانشغال', day: nextWeekday(now, 0, 4), slot: 'isha', status: 'pending' })
  // فرص متاحة
  add({ mosqueId: 'm3', type: 'dars', topic: 'fiqh', title: 'صفة الصلاة كما علّمنا النبي ﷺ', day: nextWeekday(now, 3, 5), slot: 'isha', status: 'available' })
  const av2 = add({ mosqueId: 'm9', type: 'kalima', topic: 'seerah', title: 'مواقف من رحمة النبي ﷺ بالناس', audience: 'youth', day: nextWeekday(now, 5, 4), slot: 'maghrib', status: 'available' })
  add({ mosqueId: 'm8', type: 'kalima', topic: 'hadith', title: 'إنما الأعمال بالنيات: وقفات عملية', day: nextWeekday(now, 6, 5), slot: 'isha', status: 'available' })
  add({ mosqueId: 'm11', type: 'muhadara', topic: 'family', title: 'الأبناء والأجهزة: توجيه بلا صدام', day: nextWeekday(now, 1, 6), slot: 'isha', status: 'available' })
  const can = add({ mosqueId: 'm2', preacherId: 'p3', type: 'kalima', topic: 'akhlaq', title: 'أدب الاختلاف والحوار', day: addDays(now, -5), slot: 'isha', status: 'cancelled' })

  const req = (id, activityId, preacherId, status, d, reason = '') => ({ id, activityId, preacherId, status, reason, at: ts(d) })
  const requests = [
    req('r1', pe1, 'p2', 'pending', 0.2),
    req('r2', pe2, 'p8', 'pending', 0.6),
    req('r10', av2, 'p4', 'rejected', 2, 'الموضوع في السيرة، وهو خارج التخصصات المسجلة في ملفك.'),
    req('r3', up1, 'p3', 'approved', 3),
    req('r4', up2, 'p2', 'approved', 4),
    req('r5', up3, 'p4', 'approved', 4.2),
    req('r6', up4, 'p1', 'approved', 5),
    req('r8', late1, 'p3', 'approved', 6),
    req('r7', rev, 'p1', 'approved', 7),
    req('r9', late2, 'p4', 'approved', 8),
    req('r11', can, 'p3', 'cancelled', 9),
  ]
  const needs = [
    { id: 'n1', mosqueId: 'm6', topic: 'fiqh', type: 'kalima', slot: 'isha', audience: 'elders', note: 'أكثر المصلين من كبار السن، ويسألون عن أحكام الطهارة والصلاة للمريض.', status: 'new', activityId: null, at: ts(1) },
  ]
  const log = [
    { id: 'l2', kind: 'request', text: 'أرسل الشيخ محمد الشهري طلب تنفيذ كلمة في مسجد السلام', at: ts(0.2), to: ['association', 'imam:m8'] },
    { id: 'l4', kind: 'request', text: 'أرسل الشيخ فهد البارقي طلب تنفيذ كلمة في مسجد التوبة', at: ts(0.6), to: ['association', 'imam:m11'] },
    { id: 'l1', kind: 'need', text: 'أبلغ إمام مسجد الهدى عن احتياج: كلمة في الفقه وأحكام العبادات', at: ts(1), to: ['association'] },
    { id: 'l3', kind: 'doc', text: 'أكد إمام مسجد عمر بن الخطاب تنفيذ كلمة', at: ts(1, 3), to: ['association', 'preacher:p1'] },
    { id: 'l7', kind: 'reject', text: 'اعتذرت الجمعية عن طلب الشيخ خالد العسيري في مسجد الصحابة', at: ts(1.5), to: ['preacher:p4', 'association'] },
    { id: 'l5', kind: 'approve', text: 'اعتمدت الجمعية كلمة الشيخ محمد الشهري في مسجد الرحمة', at: ts(3.5), to: ['association', 'preacher:p2', 'imam:m7'] },
    { id: 'l6', kind: 'approve', text: 'اعتمدت الجمعية درس الشيخ خالد العسيري في مسجد التقوى', at: ts(3.8), to: ['association', 'preacher:p4', 'imam:m2'] },
  ]

  // قياس الرضا: أكثر المناشط المنفذة مقيّمة، ونترك بعضها بانتظار تقييم الداعية (p4) وإمام مسجد الهدى (m6) للعرض
  const setting = Object.fromEntries(MOSQUES.map((m) => [m.id, m.setting]))
  const BASE = { p1: 5, p2: 4, p3: 5, p4: 5, p5: 4, p6: 4, p7: 4, p8: 4 }
  const IMAM_TAGS = ['topic', 'time', 'engage', 'length'], PRE_TAGS = ['informed', 'announced', 'fit', 'easy']
  let j = 0
  for (const a of acts) {
    if (a.status !== 'done' && a.status !== 'awaiting_review') continue
    j++
    const remote = setting[a.mosqueId] !== 'center', recent = a.day >= addDays(now, -30), fb = {}
    const leaveImam = a.mosqueId === 'm6' || (recent && j % 7 === 3)
    const leavePre = (a.preacherId === 'p4' && recent && j % 2 === 1) || (a.mosqueId === 'm6') || (recent && j % 5 === 2)
    if (!leaveImam) {
      const score = Math.max(3, BASE[a.preacherId] - (j % 5 === 0 ? 1 : 0))
      fb.imam = { score, tags: IMAM_TAGS.filter((t, i) => (j + i) % 6 !== 0 && !(t === 'length' && j % 3 === 0)), again: score >= 4, note: '', at: a.doc.at + 36e5 }
    }
    if (!leavePre) {
      // في القرى والأحياء الطرفية: الإعلان لا يصل غالبًا، وهذا ما يكشفه المستشار
      const tags = PRE_TAGS.filter((t) => !(remote && t === 'announced' && j % 3 !== 0) && !(remote && t === 'informed' && j % 4 === 0) && !(t === 'easy' && j % 6 === 1))
      fb.preacher = { score: remote ? [4, 3, 4][j % 3] : [5, 4, 5][j % 3], tags, again: true, note: '', at: a.doc.at + 72e5 }
    }
    if (fb.imam || fb.preacher) a.feedback = fb
  }

  return {
    version: VERSION,
    persona: { preacherId: 'p4', mosqueId: 'm6' },
    mosques: MOSQUES,
    preachers: PREACHERS,
    // خطوة مراجعة الشاهد أُلغيت: تأكيد الإمام يكفي لاحتساب التنفيذ
    activities: acts.map((a) => (a.status === 'awaiting_review' ? { ...a, status: 'done', doneAt: a.doc.at } : a)),
    requests,
    needs,
    log,
    weights: { ...DEFAULT_WEIGHTS },
    seen: {},
    journey: null,
  }
}
