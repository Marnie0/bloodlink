// ثوابت صفحة تقديم الطلب. لو عايز تغيّر اختيار، غيّره هنا.

// خطوات الصفحة: key هو اللي بيظهر في الرابط /requests/new/:step
export const STEPS = [
  { key: 'details', label: 'بيانات المريض' },
  { key: 'paper', label: 'ورقة المستشفى' },
  { key: 'review', label: 'المراجعة' },
  { key: 'send', label: 'الإقرار والإرسال' },
];

export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// المهلة اللي الطلب لازم يتغطّى فيها. نفس القيم في كل الموقع: normal | urgent | critical
export const URGENCY = [
  { value: 'critical', label: 'عاجل جدًا (خلال 6 ساعات)' },
  { value: 'urgent', label: 'عاجل (خلال 24 ساعة)' },
  { value: 'normal', label: 'خلال 3 أيام' },
];

export const UNITS_MAX = 6;

export const PATIENT_NAME_MAX = 120; // same limit as the server

// حدود رفع الورقة: 4 ميجا، لأن Vercel بيرفض أي طلب أكبر من 4.5 ميجا (PR #49)
export const MAX_FILE_MB = 4;
export const ACCEPTED_FILES = ['image/jpeg', 'image/png', 'application/pdf'];
