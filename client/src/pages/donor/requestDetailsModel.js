import { timeAgo } from '@/components/layout/notificationsApi';

// GET /api/requests/:id answer → what the page shows. One place, so the components stay simple.

const URGENCY_LABELS = { normal: 'عادي', urgent: 'عاجل', critical: 'حرج' };

// Requests that can't take a new donor anymore
const CLOSED_STATUSES = ['completed', 'expired', 'cancelled'];

// Egypt time, Latin digits like the rest of the page: "الخميس 10/12 · 6:00 م"
const dateTime = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  timeZone: 'Africa/Cairo',
  weekday: 'long',
  day: 'numeric',
  month: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const dateOnly = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo' });

export const formatDeadline = (date) => dateTime.format(new Date(date)).replace('، ', ' · ');
export const formatDay = (date) => dateOnly.format(new Date(date));

// "سارة إبراهيم" → "سإ"
const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('');

// What the page shows: before | accepted | finished | closed
export function pageView(request) {
  const donation = request.myDonation;
  if (donation?.status === 'pledged') return 'accepted';
  if (['donated', 'no_show', 'deferred'].includes(donation?.status)) return 'finished';

  const deadlinePassed = new Date(request.neededBy) <= new Date();
  const full = request.pledgedUnits >= request.units;
  if (CLOSED_STATUSES.includes(request.status) || deadlinePassed || full) return 'closed';
  return 'before';
}

export function toDetails(api, me) {
  const { hospital, requester } = api;
  const { open, close } = hospital?.hours ?? {};
  const donation = api.myDonation;

  return {
    id: api.id, // database id, for the API calls
    ref: api.referenceCode, // what people read: BL-2026-000123
    status: api.status,
    trust: api.trust,
    bloodType: api.bloodType,
    compatibleWithMe: api.compatibleWithMe,
    unitsNeeded: api.units,
    unitsPledged: api.pledgedUnits,
    neededBy: api.neededBy,
    deadlineLabel: formatDeadline(api.neededBy),
    urgency: api.urgency,
    urgencyLabel: URGENCY_LABELS[api.urgency] ?? api.urgency,
    publishedAgo: `نُشر ${timeAgo(api.createdAt)}`,
    reason: api.reason,
    department: api.department,
    paperConfirmedAt: api.paperConfirmedAt ? formatDay(api.paperConfirmedAt) : null,
    hospital: {
      name: hospital?.name ?? '',
      area: hospital?.area ?? '',
      partner: Boolean(hospital?.partner),
      address: hospital?.address ?? null,
      bloodBank: hospital?.bloodBank ?? null,
      hours: open && close ? `${open} – ${close}` : null,
      location: hospital?.location ?? null,
      arrivalSteps: hospital?.arrivalSteps ?? [],
    },
    requester: {
      name: requester.name,
      short: requester.name,
      initials: initials(requester.name),
      relation: requester.relation,
      roleLabel: requester.relation ? `صاحب الطلب · ${requester.relation}` : 'صاحب الطلب',
      // the phone only arrives after this donor accepted (FR-17)
      phoneHint: requester.phone ? requester.phone : 'يظهر رقمه بعد موافقتك',
      phoneHref: requester.phone ? `tel:${requester.phone}` : null,
    },
    donation: donation && {
      id: donation.id,
      code: donation.code,
      status: donation.status,
      donorConfirmed: donation.donorConfirmed,
      validUntilLabel: formatDeadline(donation.validUntil),
      summary: [
        { label: 'المتبرع', value: `${me?.name ?? ''} · ${me?.bloodType ?? ''}` },
        { label: 'الموعد', value: `قبل ${formatDeadline(api.neededBy)}` },
      ],
    },
  };
}
