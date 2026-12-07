import { request } from '@/lib/api';

export const idOf = (value) => (typeof value === 'string' ? value : value?.id || value?._id || '');
const text = (value) => (typeof value === 'string' && value.trim() ? value : 'غير متاح');
export const documentTypes = { blood_request: 'طلب دم', blood_certificate: 'شهادة فصيلة' };
const categories = {
  money: 'مقابل مادي',
  misinformation: 'بيانات مضللة',
  abuse: 'إساءة استخدام',
  other: 'أخرى',
};
function base(item) {
  const id = idOf(item);
  return {
    id,
    reference: item.referenceCode || id,
    status: item.status,
    date: item.createdAt,
    note: item.note,
    reviewedAt: item.reviewedAt,
    reviewedBy: item.reviewedBy?.name,
  };
}
export const normalizePaper = (item) => ({
  ...base(item),
  reference: item.referenceNumber || idOf(item),
  name: text(item.owner?.name),
  hospital: text(item.hospital?.name),
  documentType: item.documentType,
  type: documentTypes[item.documentType] || 'غير متاح',
  blood: item.bloodType || '—',
  urgent: item.isUrgent === true,
  issue: item.reviewReason || 'لا يوجد سبب مسجّل',
  note: item.reviewNote,
  documentUrl: item.documentUrl,
});
export const normalizeHospital = (item) => ({
  ...base(item),
  name: text(item.name),
  area: [...new Set([item.area, item.governorate].filter(Boolean))].join('، ') || 'غير متاح',
  address: item.address,
  contact: text(item.contact),
  email: text(item.email),
  phone: text(item.phone),
  license: text(item.license),
  documentUrl: item.documentUrl,
  owner: item.ownerId?.name,
  ownerStatus: item.ownerId?.status,
});
export const normalizeReport = (item) => ({
  ...base(item),
  subject: text(item.subject),
  account: text(item.userId?.name),
  userId: idOf(item.userId),
  accountStatus: item.userId?.status,
  reporter: text(item.reporterId?.name),
  reporterId: idOf(item.reporterId),
  request: item.requestId?.referenceCode || idOf(item.requestId) || 'غير مرتبط بطلب',
  category: categories[item.category] || 'غير متاح',
  priority: item.priority,
  details: item.details || 'لا توجد تفاصيل مسجّلة',
  evidence: item.evidence || 'لا توجد أدلة مرفقة',
});
export const normalizeBan = (item) => ({
  ...base(item),
  name: text(item.name),
  reason: item.moderationNote || 'لا يوجد سبب مسجّل',
  date: item.moderatedAt,
  reviewedBy: item.moderatedBy?.name,
});
function normalizeActivity(item) {
  const verbs = {
    approved: item.type === 'hospital' ? 'اعتماد المستشفى' : 'قبول الورقة',
    rejected: 'رفض الطلب',
    dismissed: 'حفظ البلاغ',
    warned: 'تسجيل تنبيه',
    banned: 'حظر الحساب',
    unban: 'إلغاء الحظر',
  };
  return {
    id: `${item.type}-${idOf(item)}`,
    date: item.date,
    text: `${verbs[item.action] || 'مراجعة'} · ${item.name || item.referenceNumber || 'حساب غير متاح'}`,
    tone: ['rejected', 'banned'].includes(item.action) ? 'danger' : 'info',
  };
}
const normalizers = {
  papers: normalizePaper,
  hospitals: normalizeHospital,
  reports: normalizeReport,
  bans: normalizeBan,
};
const messages = {
  400: 'بعض البيانات غير صحيحة. راجع المدخلات والسبب المكتوب.',
  401: 'انتهت جلسة الدخول. سجّل الدخول مرة أخرى.',
  403: 'لا يملك حسابك صلاحية تنفيذ هذا الإجراء، أو أن الحساب غير نشط.',
  404: 'السجل المطلوب غير موجود أو لم يعد متاحًا.',
  409: 'تغيّرت حالة السجل أو تعارض القرار مع بياناته. حدّث التفاصيل قبل المحاولة مجددًا.',
  429: 'محاولات كثيرة. انتظر قليلًا قبل المحاولة مرة أخرى.',
};
async function adminRequest(path, options) {
  const { response, data } = await request(`/dashboard${path}`, options);
  if (!response.ok)
    throw Object.assign(
      new Error(messages[response.status] || 'تعذّر إتمام الطلب على الخادم. حاول مرة أخرى.'),
      {
        status: response.status,
        details: typeof data.message === 'string' ? data.message : '',
      },
    );
  if (!Object.hasOwn(data, 'data')) throw new Error('استجابة الخادم غير متوقعة. حاول تحديث الصفحة.');
  return data;
}
export function resourcePath(resource, params = {}) {
  if (resource === 'overview') return '/overview';
  if (params.id) return `/${resource}/${encodeURIComponent(params.id)}`;
  const query = new URLSearchParams();
  for (const field of ['search', 'status', 'type', 'page', 'limit']) {
    const value = params[field];
    if (value !== undefined && value !== '' && value !== 'all') query.set(field, value);
  }
  return `/${resource}?${query}`;
}
export async function getAdminData(resource, path, signal) {
  const result = await adminRequest(path, { signal });
  if (resource === 'overview') {
    if (!result.data?.statistics || !result.data?.needsAttention)
      throw new Error('إحصائيات الخادم غير مكتملة.');
    return {
      ...result.data,
      demoFields: Array.isArray(result.data.demoFields) ? result.data.demoFields : [],
      latestPendingPapers: (result.data.latestPendingPapers || []).map(normalizePaper),
      activities: (result.data.recentActions || []).map(normalizeActivity),
    };
  }
  if (Array.isArray(result.data)) {
    if (!result.pagination) throw new Error('بيانات الصفحات غير متاحة من الخادم.');
    return {
      items: result.data.map(normalizers[resource]),
      pagination: result.pagination,
      statistics: result.statistics,
    };
  }
  if (!result.data || !idOf(result.data)) throw new Error('بيانات السجل غير مكتملة من الخادم.');
  return normalizers[resource](result.data);
}
export const reviewRecord = (resource, id, status, note) =>
  adminRequest(`/${resource}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: resource === 'papers' ? { status, reviewNote: note } : { status, note },
  });
export const unbanUser = (id, note) =>
  adminRequest(`/users/${encodeURIComponent(id)}/unban`, { method: 'PATCH', body: { note } });
