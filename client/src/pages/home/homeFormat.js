// Small helpers for the home page text.

// The white card look used by every home card
export const cardClass = 'rounded-card border border-line bg-surface shadow-card hc:border-2';

// 18 → "١٨" (Arabic digits inside Arabic sentences)
export const arNum = (n) => (n == null ? '—' : n.toLocaleString('ar-EG'));

// 3482 → "3,482" (big stat numbers stay Latin, like the design)
export const enNum = (n) => (n == null ? '—' : n.toLocaleString('en-US'));

// The deadline → "خلال ١٨ ساعة" / "خلال يومين" / "خلال ٣ أيام" (counted from now, at least 1 hour)
export function timeLeft(neededBy) {
  const hours = Math.max(1, Math.ceil((new Date(neededBy) - Date.now()) / 3_600_000));
  if (hours < 48) return `خلال ${arNum(hours)} ساعة`;
  const days = Math.round(hours / 24);
  return days === 2 ? 'خلال يومين' : `خلال ${arNum(days)} أيام`;
}

// 1 → "مريض واحد يحتاج", 2 → "مريضان يحتاجان", 3 → "٣ مرضى يحتاجون"
export function patientsNeed(n) {
  if (n === 1) return 'مريض واحد يحتاج';
  if (n === 2) return 'مريضان يحتاجان';
  return `${arNum(n)} مرضى يحتاجون`;
}

// "O-" → "O−" (a real minus sign, easier to read than a hyphen)
export const typeLabel = (type) => type.replace('-', '−');
