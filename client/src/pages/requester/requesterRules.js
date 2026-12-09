import { PATIENT_NAME_MAX, UNITS_MAX } from './requesterConstants';

// أخطاء الخطوة 1: المفتاح هو اسم الحقل. لو الكائن فاضي يبقى كله تمام.
export function detailsErrors(draft) {
  const errors = {};
  const units = Number(draft.units);

  const name = draft.patientName.trim();
  if (!name) errors.patientName = 'اكتب اسم المريض كما في الورقة';
  else if (name.length > PATIENT_NAME_MAX) errors.patientName = `الاسم أطول من ${PATIENT_NAME_MAX} حرفاً`;
  if (!draft.bloodType) errors.bloodType = 'اختر فصيلة الدم';
  if (!Number.isInteger(units) || units < 1 || units > UNITS_MAX) {
    errors.units = `عدد الوحدات من 1 إلى ${UNITS_MAX}`;
  }
  if (!draft.urgency) errors.urgency = 'اختر درجة الاستعجال';
  if (!draft.neededBy) {
    errors.neededBy = 'حدد موعد الاحتياج';
  } else if (new Date(draft.neededBy) <= new Date()) {
    errors.neededBy = 'الموعد لازم يكون في المستقبل';
  }
  return errors;
}

// خطوة الورقة جاهزة؟ مستشفى + ملف + موافقة على المراجعة
export function paperReady(draft) {
  return Boolean(draft.hospitalId && draft.file && draft.consent);
}

// Who checks the paper after sending (no automatic check: every paper is reviewed by a person)
export function reviewText(hospital) {
  return hospital?.partner
    ? `${hospital.name} شريك لنا، فيتحقق موظفوه من بيانات الورقة أو يراجعها فريق BloodLink.`
    : 'يراجع فريق BloodLink الورقة.';
}
