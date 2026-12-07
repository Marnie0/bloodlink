// البيانات التجريبية لبوابة المستشفى الشريك (مطابقة لـ DevKit R6)
export const HOSPITAL_INFO = {
  id: 'HP-0007',
  name: 'مستشفى النور',
  area: 'مدينة نصر، القاهرة',
  active: true,
  staff: {
    name: 'د. منى سعيد',
    role: 'مسؤولة بنك الدم · الفترة الصباحية',
  },
};

// قائمة الأوراق بانتظار التأكيد (US-15 / FR-07 / FR-11)
export const INITIAL_PENDING_PAPERS = [
  {
    id: 'BL-2026-004231',
    kind: 'request', // 'request' | 'certificate'
    department: 'قسم الجراحة',
    nameOnPaper: 'محمد إبراهيم سالم',
    bloodType: 'O+',
    unitsRequired: 2,
    urgency: 'urgent',
    paperDate: '2026-10-21',
  },
  {
    id: 'DN-2026-01902',
    kind: 'certificate',
    department: 'بنك الدم',
    nameOnPaper: 'مريم عادل',
    bloodType: 'B+',
    paperDate: '2026-10-18',
  },
  {
    id: 'BL-2026-004245',
    kind: 'request',
    department: 'وحدة الرعاية المركزة',
    nameOnPaper: 'طارق محمود عبد الرحمن',
    bloodType: 'A-',
    unitsRequired: 3,
    urgency: 'critical',
    paperDate: '2026-10-22',
  },
];

// فصائل الدم الثمانية المعتمدة في النظام
export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// عتبات تقييم حالة المخزون (أكياس دم)
export const INVENTORY_THRESHOLDS = {
  critical: 5, // أقل من أو يساوي 5 أكياس -> حرج
  low: 12, // أقل من أو يساوي 12 كيس -> منخفض
  targetCapacity: 30, // السعة المرجعية لحساب نسبة شريط التقدم
};

// المخزون التجريبي لبنك الدم
export const INITIAL_BLOOD_INVENTORY = [
  { bloodType: 'A+', units: 24, updatedAt: '2026-11-27T09:15:00+02:00' },
  { bloodType: 'A-', units: 4, updatedAt: '2026-11-27T08:40:00+02:00' },
  { bloodType: 'B+', units: 18, updatedAt: '2026-11-27T09:00:00+02:00' },
  { bloodType: 'B-', units: 9, updatedAt: '2026-11-27T07:50:00+02:00' },
  { bloodType: 'AB+', units: 14, updatedAt: '2026-11-26T22:10:00+02:00' },
  { bloodType: 'AB-', units: 3, updatedAt: '2026-11-27T09:30:00+02:00' },
  { bloodType: 'O+', units: 28, updatedAt: '2026-11-27T09:20:00+02:00' },
  { bloodType: 'O-', units: 2, updatedAt: '2026-11-27T09:35:00+02:00' },
];

// التبرعات الواردة لبنك الدم وبانتظار تأكيد إتمام التبرع لإضافتها للمخزون
export const INITIAL_INCOMING_DONATIONS = [
  {
    id: 'DON-2026-301',
    donorName: 'أحمد محمود حسن',
    bloodType: 'O-',
    units: 1,
    donationDate: '2026-11-27',
    status: 'pending', // 'pending' | 'completed' | 'cancelled'
  },
  {
    id: 'DON-2026-302',
    donorName: 'سارة خالد إبراهيم',
    bloodType: 'AB-',
    units: 1,
    donationDate: '2026-11-27',
    status: 'pending',
  },
  {
    id: 'DON-2026-303',
    donorName: 'يوسف طارق علي',
    bloodType: 'O+',
    units: 1,
    donationDate: '2026-11-26',
    status: 'completed',
  },
];

// طلبات الدم التجريبية الصادرة من المستشفى
export const INITIAL_HOSPITAL_REQUESTS = [
  {
    id: 'REQ-2026-881',
    department: 'وحدة الرعاية المركزة',
    bloodType: 'O-',
    unitsRequired: 4,
    unitsCollected: 1,
    urgency: 'critical', // 'critical' | 'urgent' | 'normal'
    status: 'active', // 'active' | 'fulfilled' | 'cancelled'
    createdAt: '2026-11-27',
    notes: 'حالة حادث طوارئ — أولوية قصوى',
  },
  {
    id: 'REQ-2026-879',
    department: 'قسم الجراحة العامة',
    bloodType: 'A-',
    unitsRequired: 3,
    unitsCollected: 2,
    urgency: 'urgent',
    status: 'active',
    createdAt: '2026-11-26',
    notes: 'تحضير لعملية جراحية صباح الغد',
  },
  {
    id: 'REQ-2026-874',
    department: 'قسم النساء والتوليد',
    bloodType: 'B+',
    unitsRequired: 2,
    unitsCollected: 2,
    urgency: 'normal',
    status: 'fulfilled',
    createdAt: '2026-11-25',
    notes: 'تم استلام الأكياس من بنك الدم المركزي',
  },
  {
    id: 'REQ-2026-870',
    department: 'قسم الطوارئ',
    bloodType: 'AB-',
    unitsRequired: 2,
    unitsCollected: 0,
    urgency: 'urgent',
    status: 'active',
    createdAt: '2026-11-27',
    notes: 'نقص حاد في الفصيلة بالثلاجة الرئيسية',
  },
];

const PAPER_DATE_FORMATTER = new Intl.DateTimeFormat('ar-EG', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Africa/Cairo',
});

// تنسيق التاريخ بالعربي بأمان مع منع ترحيل اليوم بين المناطق الزمنية
export function formatPaperDate(isoDate) {
  if (!isoDate) return '—';
  try {
    const normalized =
      typeof isoDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)
        ? `${isoDate}T12:00:00Z`
        : isoDate;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return '—';
    return PAPER_DATE_FORMATTER.format(date);
  } catch {
    return '—';
  }
}