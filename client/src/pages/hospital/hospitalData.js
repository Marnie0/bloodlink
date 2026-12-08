// Labels and date helpers for the hospital portal (the data itself comes from the API).

// Donation status → what the staff read
export const APPOINTMENT_STATUS = {
  pledged: { label: 'بانتظار الحضور', badgeClass: 'bg-info-lt text-info' },
  donated: { label: 'تبرّع', badgeClass: 'bg-teal-lt text-teal-ink' },
  deferred: { label: 'تأجيل طبي', badgeClass: 'bg-surface-2 text-ink-2 border border-line' },
  no_show: { label: 'لم يحضر', badgeClass: 'bg-crimson-lt text-crimson-ink' },
};

const PAPER_DATE_FORMATTER = new Intl.DateTimeFormat('ar-EG', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Africa/Cairo',
});

const TIME_FORMATTER = new Intl.DateTimeFormat('ar-EG', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Africa/Cairo',
});

// تنسيق التاريخ بالعربي بأمان مع منع ترحيل اليوم بين المناطق الزمنية
export function formatPaperDate(isoDate) {
  if (!isoDate) return '—';
  try {
    const normalized =
      typeof isoDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? `${isoDate}T12:00:00Z` : isoDate;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return '—';
    return PAPER_DATE_FORMATTER.format(date);
  } catch {
    return '—';
  }
}

// "١٠:٤٧ ص" in Cairo time
export function formatTime(isoDate) {
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime()) ? '—' : TIME_FORMATTER.format(date);
}
