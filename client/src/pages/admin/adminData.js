export const statusLabels = {
  pending: 'بانتظار المراجعة',
  approved: 'مقبول',
  rejected: 'مرفوض',
  open: 'بلاغ مفتوح',
  dismissed: 'حُفظ البلاغ',
  warned: 'تم تسجيل تنبيه',
  banned: 'تم الحظر',
};
export const statusTones = {
  pending: 'warn',
  approved: 'ok',
  rejected: 'danger',
  open: 'warn',
  dismissed: 'neutral',
  warned: 'info',
  banned: 'danger',
};
export const formatNumber = (number) =>
  Number.isFinite(number) ? new Intl.NumberFormat('ar-EG').format(number) : '—';
export const formatDate = (value, withTime = false) => {
  if (!value || !Number.isFinite(new Date(value).getTime())) return 'غير متاح';
  return new Intl.DateTimeFormat('ar-EG', {
    timeZone: 'Africa/Cairo',
    day: 'numeric',
    month: 'short',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : { year: 'numeric' }),
  }).format(new Date(value));
};
