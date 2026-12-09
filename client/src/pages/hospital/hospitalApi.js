// The hospital portal's calls to our backend (cookie login, so no token here).
// Every function returns the response's `data`, or throws an ApiError with an Arabic message.

// Same base as the rest of the app (lib/api.js), so the proxy settings apply here too
const API_BASE = (import.meta.env.VITE_SESSION_API_BASE_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, field = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.field = field; // for duplicates: which value is already used (email, phone, license)
  }
}

// The server answers in English; the staff read Arabic. Same status → same sentence.
const MESSAGES = {
  0: 'تعذّر الاتصال بالخادم، تأكد من اتصالك بالإنترنت.',
  401: 'انتهت جلسة الدخول، سجّل الدخول مرة أخرى.',
  403: 'هذه الصفحة لموظفي المستشفيات الشريكة المعتمدة فقط.',
  413: 'حجم الملف أكبر من ٤ ميجابايت.',
  429: 'محاولات كثيرة، حاول بعد قليل.',
  500: 'حدث خطأ في الخادم، حاول لاحقاً.',
};

async function request(path, { method = 'GET', body, messages = {} } = {}) {
  const isForm = body instanceof FormData;
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body && !isForm ? JSON.stringify(body) : body,
    });
  } catch {
    throw new ApiError(MESSAGES[0], 0);
  }

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    const { status } = response;
    const field = typeof json?.field === 'string' ? json.field : null;
    const message = messages[`${status}:${field}`] ?? messages[status] ?? MESSAGES[status] ?? MESSAGES[500];
    throw new ApiError(message, status, field);
  }
  return json?.data;
}

// For scan and outcome: what each answer means at the desk
const APPOINTMENT_MESSAGES = {
  400: 'الرمز غير صحيح. الصيغة: AP-2026-000000',
  404: 'لا يوجد موعد بهذا الرمز في مستشفاكم.',
  409: 'سُجّلت نتيجة هذا التبرع من قبل.',
  410: 'انتهت صلاحية هذا الموعد.',
};

// GET /api/hospital/today → { hospital, staff, kpis, appointments, pendingPapers }
export const fetchHospitalToday = () => request('/hospital/today');

// POST /api/hospital/checkins/scan → one appointment (nothing is changed yet)
export const scanAppointment = (code) =>
  request('/hospital/checkins/scan', {
    method: 'POST',
    body: { code },
    messages: APPOINTMENT_MESSAGES,
  });

// POST /api/hospital/checkins/:code/outcome  outcome: donated | deferred | no_show
export const recordOutcome = (code, outcome) =>
  request(`/hospital/checkins/${encodeURIComponent(code)}/outcome`, {
    method: 'POST',
    body: { outcome },
    messages: APPOINTMENT_MESSAGES,
  });

// GET /api/hospital/papers → { papers }
export const fetchPendingPapers = () => request('/hospital/papers');

const PAPER_MESSAGES = {
  404: 'هذه الورقة غير موجودة.',
  409: 'تمت مراجعة هذه الورقة من قبل، أو لم يعد الطلب بانتظار المراجعة.',
};

// PATCH /api/hospital/papers/:id/confirm → { id, status, remainingCount }
export const confirmHospitalPaper = (paperId) =>
  request(`/hospital/papers/${encodeURIComponent(paperId)}/confirm`, {
    method: 'PATCH',
    messages: PAPER_MESSAGES,
  });

// PATCH /api/hospital/papers/:id/reject { reason }
export const rejectHospitalPaper = (paperId, reason = '') =>
  request(`/hospital/papers/${encodeURIComponent(paperId)}/reject`, {
    method: 'PATCH',
    body: { reason },
    messages: PAPER_MESSAGES,
  });

// POST /api/hospitals/applications (multipart, public) → { id, status }
export const submitHospitalJoinRequest = (formData) =>
  request('/hospitals/applications', {
    method: 'POST',
    body: formData,
    messages: {
      400: 'تأكد من البيانات والملف المرفق ثم أعد المحاولة.',
      409: 'هذا البريد أو رقم الموبايل أو رقم الترخيص مسجّل من قبل.',
      '409:email': 'هذا البريد الإلكتروني مسجّل من قبل.',
      '409:phone': 'رقم الموبايل هذا مسجّل من قبل.',
      '409:license': 'رقم الترخيص هذا مسجّل من قبل.',
    },
  });
