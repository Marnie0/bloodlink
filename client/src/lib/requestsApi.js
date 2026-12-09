// Blood requests: the form's hospital list, sending a request, "طلباتي" and the progress page.
import { request } from '@/lib/api';

// The server answers in English for developers. These are what the user reads.
const SERVER_MESSAGES = {
  'Paper file is required': 'ارفع صورة ورقة المستشفى (الخطوة 2).',
  'Invalid file type. Only JPG, PNG or PDF are allowed.':
    'الملف ليس صورة أو PDF سليماً. ارفع صورة JPG أو PNG أو ملف PDF (الخطوة 2).',
  'Invalid file type. Only JPEG, PNG and PDF are allowed.':
    'نوع الملف غير مدعوم. ارفع صورة JPG أو PNG أو ملف PDF (الخطوة 2).',
  'File is larger than 4 MB': 'حجم الملف أكبر من 4 ميجابايت (الخطوة 2).',
  'Invalid hospital': 'اختر المستشفى من القائمة (الخطوة 2).',
  'The hospital must exist and be approved': 'هذا المستشفى لم يعد متاحاً. اختر مستشفى آخر (الخطوة 2).',
  'Patient name is required': 'اكتب اسم المريض كما في الورقة (الخطوة 1).',
  'Invalid blood type': 'اختر فصيلة الدم (الخطوة 1).',
  'Units must be from 1 to 6': 'عدد الوحدات من 1 إلى 6 (الخطوة 1).',
  'Invalid urgency': 'اختر درجة الاستعجال (الخطوة 1).',
  'neededBy must be a date in the future': 'موعد الاحتياج مرّ. اختر موعداً في المستقبل (الخطوة 1).',
  'Only the request owner can see this list': 'هذه الصفحة لصاحب الطلب فقط.',
};

const STATUS_MESSAGES = {
  0: 'تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت وحاول مرة أخرى.',
  400: 'بعض البيانات غير صحيحة. راجع الخطوات وحاول مرة أخرى.',
  401: 'انتهت جلستك. سجّل الدخول مرة أخرى.',
  403: 'هذه الصفحة لصاحب الطلب فقط.',
  404: 'لم نجد هذا الطلب. تأكد من الرابط.',
  413: 'حجم الملف أكبر من 4 ميجابايت (الخطوة 2).',
  429: 'محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.',
};
const OTHER = 'حدث خطأ غير متوقع. حاول مرة أخرى بعد قليل.';

function apiError(status, serverMessage) {
  // "Your account is banned" and similar come from the login check
  const blocked = status === 403 && /^Your account is/.test(serverMessage ?? '');
  const error = new Error(
    blocked
      ? 'هذا الحساب موقوف حالياً. تواصل مع فريق الدعم.'
      : (SERVER_MESSAGES[serverMessage] ?? STATUS_MESSAGES[status] ?? OTHER),
  );
  error.status = status;
  return error;
}

// Returns body.data, or throws an Error with an Arabic message and the HTTP status (0 = no connection)
async function call(path, options) {
  let result;
  try {
    result = await request(path, options);
  } catch (error) {
    throw apiError(error.status ?? 0);
  }
  const { response, data } = result;
  if (!response.ok) throw apiError(response.status, data.message);
  return data.data;
}

// Every approved hospital (partner or not) for the form's list
export async function getFormHospitals() {
  const { hospitals } = await call('/hospitals?scope=approved');
  return hospitals.map((h) => ({ id: h.id ?? h._id, name: h.name, area: h.area, partner: h.partner }));
}

// POST /api/requests (multipart). Returns the new request's reference code.
export async function createRequest(draft) {
  const form = new FormData();
  form.append('hospitalId', draft.hospitalId);
  form.append('patientName', draft.patientName.trim());
  form.append('bloodType', draft.bloodType);
  form.append('units', String(draft.units));
  form.append('urgency', draft.urgency);
  // datetime-local has no time zone: turn it into an exact moment here, in the user's own time zone
  form.append('neededBy', new Date(draft.neededBy).toISOString());
  form.append('paper', draft.file);
  const data = await call('/requests', { method: 'POST', body: form });
  return data.request.referenceCode;
}

export async function getMyRequests() {
  const { requests } = await call('/requests/mine');
  return requests;
}

// Statuses that use one of the request's units (same list as the server's Donation.HOLDS_UNIT)
const HOLDS_UNIT = ['pledged', 'donated'];

// The progress page: the request + its donors (owner only). The link can hold the BL- code or the id.
export async function getRequestProgress(id) {
  const ref = encodeURIComponent(id);
  const [request, list] = await Promise.all([call(`/requests/${ref}`), call(`/requests/${ref}/donations`)]);
  return {
    id: request.referenceCode,
    status: request.status,
    trust: request.trust,
    bloodType: request.bloodType,
    neededBy: request.neededBy,
    createdAt: request.createdAt,
    paperConfirmedAt: request.paperConfirmedAt,
    hospital: {
      name: request.hospital?.name,
      area: request.hospital?.area,
      partner: Boolean(request.hospital?.partner),
    },
    unitsNeeded: request.units,
    // phones are only here because these donors accepted (FR-17)
    pledges: list.donations
      .filter((d) => HOLDS_UNIT.includes(d.status))
      .map((d) => ({
        id: d.id,
        status: d.status,
        donor: d.donor,
        acceptedAt: d.createdAt,
        phone: d.donor.phone,
      })),
    awaitingMe: list.donations.filter(
      (d) => d.status === 'pledged' && d.donorConfirmed && !d.requesterConfirmed,
    ).length,
  };
}
