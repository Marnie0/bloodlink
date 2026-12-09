// Donations: accept a request, cancel, confirm, and the requester's list of donors.
import { request } from '@/lib/api';

// The server answers in English for developers. These are what the user reads.
const SERVER_MESSAGES = {
  'You already accepted this request': 'سبق أن وافقت على هذا الطلب.',
  'This request is closed for you': 'لم يعد هذا الطلب متاحاً لك.',
  'This request is not open': 'هذا الطلب لم يعد مفتوحاً للموافقة.',
  'This request has expired': 'انتهت مدة هذا الطلب.',
  'This request is already full': 'اكتمل عدد المتبرعين لهذا الطلب.',
  "Your blood type isn't compatible with this request": 'فصيلة دمك غير متوافقة مع هذا الطلب.',
  "You can't accept your own request": 'لا يمكنك الموافقة على طلبك أنت.',
  'Only donors can accept requests': 'الموافقة متاحة لحسابات المتبرعين فقط.',
  'You do not have permission for this action': 'هذا الإجراء غير متاح لحسابك.',
  'This donation can no longer be cancelled': 'لا يمكن إلغاء هذه الموافقة الآن، فقد سُجّلت نتيجتها.',
  'This donation is already closed': 'سُجّلت نتيجة هذا التبرع بالفعل.',
  'Partner hospitals record the outcome themselves': 'في المستشفى الشريك يسجّل الموظفون النتيجة بأنفسهم.',
  'Donors can only confirm that they donated': 'يمكن للمتبرع تأكيد أنه تبرع فقط.',
  'This record changed. Reload it before trying again': 'تغيّرت البيانات للتو. حدّث الصفحة وحاول مرة أخرى.',
  'Only the request owner can see this list': 'هذه الصفحة لصاحب الطلب فقط.',
};

const STATUS_MESSAGES = {
  0: 'تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت وحاول مرة أخرى.',
  400: 'الرابط أو البيانات غير صحيحة.',
  401: 'انتهت جلستك. سجّل الدخول مرة أخرى.',
  403: 'هذا الإجراء غير متاح لحسابك.',
  404: 'لم نجد هذا الطلب. ربما أُلغي أو أن الرابط غير صحيح.',
  409: 'تغيّرت حالة الطلب. حدّث الصفحة وحاول مرة أخرى.',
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

// The link can hold the reference code (BL-2026-000123) or the database id
export const getRequest = (id) => call(`/requests/${encodeURIComponent(id)}`);

export const acceptRequest = (requestId) => call('/donations', { method: 'POST', body: { requestId } });

export const cancelDonation = (donationId) => call(`/donations/${donationId}`, { method: 'DELETE' });

// outcome: 'donated' | 'no_show' | 'deferred' (a donor can only say 'donated')
export const confirmDonation = (donationId, outcome) =>
  call(`/donations/${donationId}`, { method: 'PATCH', body: { outcome } });

// "سارة إبراهيم" → "سإ"
const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('');

// The donors of one of my requests (owner only): GET /api/requests/:id/donations
export async function getRequestDonations(requestId) {
  const { donations } = await call(`/requests/${encodeURIComponent(requestId)}/donations`);
  return donations.map((d) => ({
    ...d,
    acceptedAt: d.createdAt,
    donor: { ...d.donor, initials: initialsOf(d.donor.name) },
  }));
}

// Reports belong to the admin area; this works as soon as POST /api/reports exists
export const reportRequest = ({ targetId, reason, note }) =>
  call('/reports', { method: 'POST', body: { targetType: 'request', targetId, reason, note } });
