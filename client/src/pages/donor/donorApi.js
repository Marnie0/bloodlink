// الملف ده فيه كل الاتصال بين صفحات المتبرع والـ backend.
// كل دالة بتنادي endpoint واحد من /api/donor وبترجع الداتا اللي الصفحة محتاجاها.
//
// request() جاية من lib/api.js (نفس اللي صفحة الدخول بتستخدمها):
// - بتحط /api قبل المسار (أو VITE_SESSION_API_BASE_URL لو متحدد)
// - بتبعت الـ cookie بتاع الدخول (credentials: 'include')
// - بتحول الـ body لـ JSON، ولو الـ body FormData (ملف) بتبعته زي ما هو
import { request } from '@/lib/api';

// الـ backend بيرد بالإنجليزي للمبرمجين. دي الرسائل اللي المتبرع بيشوفها
const SERVER_MESSAGES = {
  'File is larger than 5 MB': 'حجم الملف أكبر من 5 ميجابايت.',
  'Invalid file type. Only JPG, PNG or PDF are allowed.': 'الملف يجب أن يكون JPG أو PNG أو PDF.',
  'File content is not a valid JPG, PNG or PDF': 'الملف ليس صورة أو PDF سليماً. اختر الملف الأصلي.',
  'Certificate file is required': 'اختر ملف الشهادة.',
  'Hospital not found': 'هذا المستشفى لم يعد متاحاً. اختر مستشفى آخر.',
  'Consent is required for non-partner hospitals': 'وافق على مراجعة الشهادة قبل الرفع.',
  'Certificate date cannot be in the future': 'تاريخ الشهادة لا يمكن أن يكون في المستقبل.',
  'Certificate upload failed, try again': 'تعذّر رفع الملف الآن. حاول مرة أخرى.',
  'Too many uploads, try again later': 'رفعت ملفات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.',
  'This certificate has already been reviewed': 'تمت مراجعة هذه الشهادة بالفعل.',
  'Certificate not found': 'لم نجد هذه الشهادة. ارفعها مرة أخرى.',
};

const STATUS_MESSAGES = {
  401: 'انتهت جلستك. سجّل الدخول مرة أخرى.',
  403: 'هذه الصفحة للمتبرعين فقط.',
  413: 'حجم الملف أكبر من 5 ميجابايت.',
  429: 'محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.',
};

// لو الرد مش ناجح بنرمي Error فيه رسالة عربي والـ status (401، 403، 413...) عشان DonorProvider يعرف يتصرف
function throwIfFailed(response, data, fallbackMessage) {
  if (!response.ok) {
    const message = SERVER_MESSAGES[data.message] ?? STATUS_MESSAGES[response.status] ?? fallbackMessage;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
}

// GET /api/donor/profile  ->  بيانات كارت المتبرع
export async function getDonorProfile() {
  const { response, data } = await request('/donor/profile');
  throwIfFailed(response, data, 'تعذر تحميل بيانات المتبرع');
  return data.data;
}

// PATCH /api/donor/availability  ->  body: { available: true/false }
export async function changeAvailability(isAvailable) {
  const { response, data } = await request('/donor/availability', {
    method: 'PATCH',
    body: { available: isAvailable },
  });
  throwIfFailed(response, data, 'تعذر تغيير الحالة');
  return data.data; // { available }
}

// GET /api/donor/requests?filter=urgent  ->  مصفوفة الطلبات (الفلترة بتحصل في الـ backend)
export async function getNearbyRequests(filterName) {
  const { response, data } = await request(`/donor/requests?filter=${filterName}`);
  throwIfFailed(response, data, 'تعذر تحميل الطلبات');
  return data.data.requests;
}

// GET /api/donor/hospitals  ->  المستشفيات (شريك + غير شريك)
export async function getHospitals() {
  const { response, data } = await request('/donor/hospitals');
  throwIfFailed(response, data, 'تعذر تحميل المستشفيات');
  return data.data.hospitals;
}

// POST /api/donor/certificate  ->  الملف بيتبعت multipart/form-data مش JSON
// formValues = { file, hospitalId, certificateDate } من CertificateForm
export async function uploadCertificate(formValues) {
  const formData = new FormData();
  formData.append('hospitalId', formValues.hospitalId);
  formData.append('date', formValues.certificateDate);
  // CertificateForm مش بيسمح بالرفع غير بعد ما المتبرع يوافق على المراجعة، فهي دايماً true هنا
  // (اسم الحقل aiConsent من الـ backend، بس مفيش فحص آلي: الشهادة بيراجعها شخص)
  formData.append('aiConsent', 'true');
  formData.append('file', formValues.file);

  // request() بتبعت الـ FormData زي ما هي، والمتصفح بيكتب Content-Type والـ boundary لوحده
  const { response, data } = await request('/donor/certificate', { method: 'POST', body: formData });
  throwIfFailed(response, data, 'تعذر رفع الشهادة');
  return data.data; // { paperId, referenceNumber, status, extracted, problems }
}

// POST /api/donor/certificate/manual-review  ->  body: { paperId }
export async function askForManualReview(paperId) {
  const { response, data } = await request('/donor/certificate/manual-review', {
    method: 'POST',
    body: { paperId },
  });
  throwIfFailed(response, data, 'تعذر طلب المراجعة');
  return data.data;
}

// GET /api/donor/history  ->  مصفوفة التبرعات اللي خلصت
export async function getDonationHistory() {
  const { response, data } = await request('/donor/history');
  throwIfFailed(response, data, 'تعذر تحميل السجل');
  return data.data.donations;
}
