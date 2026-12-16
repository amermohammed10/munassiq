// ثوابت المنصة: الأنواع والمواضيع والأوقات والحالات
// المواضيع والفئات والأوقات مأخوذة من خيارات استبيان الأئمة الميداني

export const TYPES = {
  kalima: { label: 'كلمة', hours: 1, color: '#0F8668' },
  dars: { label: 'درس', hours: 2, color: '#CF7F35' },
  muhadara: { label: 'محاضرة', hours: 2, color: '#4A63C8' },
  yawm: { label: 'يوم علمي', hours: 4, color: '#A33E63' },
}

// ساعات الإمام عن كل منشط مؤكد: الإعلان لجماعته واستضافة المنشط وتأكيد تنفيذه
export const IMAM_HOURS = 1

// قياس الرضا بعد المنشط: ما يجيب عنه الإمام والداعية، وتصل نتائجه إلى المستشار الذكي
export const FEEDBACK = {
  imam: {
    title: 'رضاك عن المنشط',
    tags: { topic: 'الموضوع ناسب جماعتي', time: 'التزم الداعية بالموعد', engage: 'تفاعلت الجماعة', length: 'المدة مناسبة' },
    again: 'تودّ تكرار المنشط مع الداعية نفسه؟',
  },
  preacher: {
    title: 'رضاك عن التجربة',
    tags: { informed: 'الإمام كان على علم بالموعد', announced: 'الإعلان وصل إلى الجماعة', fit: 'الموضوع ناسب الحاضرين', easy: 'التنسيق كان سهلًا' },
    again: 'تودّ العودة إلى هذا المسجد؟',
  },
}
// ما يوصي به المستشار إذا قلّ تحقق أحد البنود عن 70%
export const FEEDBACK_REC = {
  topic: 'مطابقة موضوع المنشط مع احتياج المسجد الذي أبلغ عنه الإمام.',
  time: 'تذكير الداعية بموعده قبل يوم من المنشط.',
  engage: 'اختيار مواضيع أقرب إلى فئة جماعة المسجد.',
  length: 'الالتزام بالمدة المناسبة لنوع المنشط.',
  informed: 'إشعار الإمام بموعد المنشط قبل يومين.',
  announced: 'تذكير الأئمة بنشر الإعلان الجاهز لجماعتهم قبل الموعد.',
  fit: 'مراجعة احتياج المسجد قبل اختيار الموضوع.',
  easy: 'تبسيط خطوات الطلب والاعتماد على الدعاة.',
}

export const TOPICS = {
  aqeedah: 'العقيدة والتوحيد',
  fiqh: 'الفقه وأحكام العبادات',
  seerah: 'السيرة والتاريخ الإسلامي',
  tafsir: 'التفسير وعلوم القرآن',
  hadith: 'الحديث وعلومه',
  akhlaq: 'الأخلاق والآداب الإسلامية',
  family: 'مواضيع أسرية وتربوية',
}

export const AUDIENCES = {
  all: 'عموم المصلين',
  elders: 'كبار السن',
  youth: 'الشباب',
  kids: 'الأطفال',
  women: 'النساء',
}

export const SLOTS = {
  asr: { label: 'بعد العصر', time: '3:45 م', order: 1 },
  maghrib: { label: 'بعد المغرب', time: '6:00 م', order: 2 },
  isha: { label: 'بعد العشاء', time: '7:30 م', order: 3 },
}

export const SETTINGS = {
  center: { label: 'مركز مدينة', remote: 0.1 },
  edge: { label: 'حي طرفي', remote: 0.5 },
  village: { label: 'قرية', remote: 1 },
}

export const STATUS = {
  available: { label: 'متاح', tone: 'green' },
  pending: { label: 'بانتظار الاعتماد', tone: 'amber' },
  approved: { label: 'معتمد', tone: 'blue' },
  awaiting_doc: { label: 'بانتظار تأكيد الإمام', tone: 'copper' },
  done: { label: 'منفذ', tone: 'solid' },
  rejected: { label: 'مرفوض', tone: 'red' },
  cancelled: { label: 'ملغى', tone: 'gray' },
}

export const PERMIT = {
  valid: { label: 'سارٍ', tone: 'solid' },
  renewing: { label: 'قيد التجديد', tone: 'amber' },
  expired: { label: 'منتهٍ', tone: 'red' },
}

// مدن من مناطق مختلفة في المملكة (بيانات تجريبية). الإحداثيات تقريبية لحساب المسافة المباشرة
export const GOVS = {
  riyadh: { label: 'الرياض', lat: 24.71, lng: 46.68 },
  kharj: { label: 'الخرج', lat: 24.15, lng: 47.31 },
  jeddah: { label: 'جدة', lat: 21.54, lng: 39.17 },
  madinah: { label: 'المدينة المنورة', lat: 24.47, lng: 39.61 },
  dammam: { label: 'الدمام', lat: 26.43, lng: 50.1 },
  ahsa: { label: 'الأحساء', lat: 25.38, lng: 49.59 },
  abha: { label: 'أبها', lat: 18.22, lng: 42.5 },
  hail: { label: 'حائل', lat: 27.52, lng: 41.69 },
  tabuk: { label: 'تبوك', lat: 28.38, lng: 36.57 },
}

// أوزان درجة الأولوية الافتراضية. الجمعية تعدلها من شاشة المستشار
export const DEFAULT_WEIGHTS = { gap: 40, recency: 30, upcoming: 15, remote: 15 }
export const WINDOW_DAYS = 30
export const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
