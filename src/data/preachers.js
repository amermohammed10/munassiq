// بيانات افتراضية للعرض. حالة التصريح مُدخلة يدويًا في النموذج ولا يوجد ربط بمنصة تيسير
export const PREACHERS = [
  { id: 'p1', name: 'الشيخ عبدالله القحطاني', gov: 'riyadh', topics: ['aqeedah', 'tafsir'], types: ['kalima', 'dars', 'muhadara'], days: [0, 2, 4], slots: ['maghrib', 'isha'], permit: 'valid' },
  { id: 'p2', name: 'الشيخ محمد الشهري', gov: 'jeddah', topics: ['seerah', 'akhlaq', 'family'], types: ['kalima', 'muhadara', 'yawm'], days: [1, 3, 5], slots: ['maghrib', 'isha'], permit: 'valid' },
  { id: 'p3', name: 'الشيخ أحمد الغامدي', gov: 'madinah', topics: ['family', 'akhlaq'], types: ['kalima', 'muhadara'], days: [0, 1, 3, 6], slots: ['isha'], permit: 'valid' },
  { id: 'p4', name: 'الشيخ خالد العسيري', gov: 'abha', topics: ['fiqh', 'akhlaq'], types: ['kalima', 'dars', 'yawm'], days: [1, 2, 3, 4, 6], slots: ['asr', 'isha'], permit: 'valid' },
  { id: 'p5', name: 'الشيخ إبراهيم الشمري', gov: 'hail', topics: ['hadith', 'seerah', 'fiqh'], types: ['kalima', 'dars'], days: [4, 5, 6], slots: ['asr', 'isha'], permit: 'valid' },
  { id: 'p6', name: 'الشيخ سعيد الدوسري', gov: 'dammam', topics: ['aqeedah', 'fiqh'], types: ['kalima', 'dars'], days: [0, 1, 2, 3, 4], slots: ['maghrib', 'isha'], permit: 'expired' },
  { id: 'p7', name: 'الشيخ علي الهاجري', gov: 'ahsa', topics: ['tafsir', 'family'], types: ['kalima', 'dars', 'muhadara'], days: [2, 4, 6], slots: ['isha'], permit: 'valid' },
  { id: 'p8', name: 'الشيخ فهد البارقي', gov: 'tabuk', topics: ['akhlaq', 'seerah'], types: ['kalima', 'muhadara'], days: [0, 3, 5], slots: ['maghrib', 'isha'], permit: 'renewing' },
]
