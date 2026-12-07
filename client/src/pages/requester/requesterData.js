// مفيش سيرفر للطلبات لسه، فالبيانات هنا وهمية.
// لما السيرفر يجهز، بنبدّل اللي جوه getRequestProgress بـ fetch وخلاص.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

const REQUESTS = {
  // 2 من 3 وحدات ليها متبرع (الحالة العادية)
  'BL-2026-004213': {
    id: 'BL-2026-004213',
    status: 'approved',
    hospital: { name: 'مستشفى النور', area: 'مدينة نصر' },
    bloodType: 'O+',
    neededBy: '2026-11-12T06:00:00+02:00',
    trust: 'verified',
    unitsNeeded: 3,
    wave: { radiusKm: 5, notified: 14, nextRadiusKm: 15 },
    pledges: [
      {
        id: 'AP-2026-118201',
        donor: { name: 'أحمد محمود', trust: 'verified' },
        distanceKm: 2.4,
        acceptedAt: '2026-11-08T10:05:00+02:00',
        phone: '01012345678',
      },
      {
        id: 'AP-2026-118188',
        donor: { name: 'كريم حسن', trust: 'looks_valid' },
        distanceKm: 4.1,
        acceptedAt: '2026-11-08T08:40:00+02:00',
        phone: '01198762290',
      },
    ],
    timeline: [
      { at: '2026-11-07T21:12:00+02:00', event: 'submitted' },
      { at: '2026-11-07T22:05:00+02:00', event: 'paper_confirmed' },
      { at: '2026-11-07T22:06:00+02:00', event: 'wave_sent' },
    ],
  },

  // لسه محدش وافق (الحالة الفاضية)
  'BL-2026-004220': {
    id: 'BL-2026-004220',
    status: 'approved',
    hospital: { name: 'مستشفى الرحمة العام', area: 'العباسية' },
    bloodType: 'A+',
    neededBy: '2026-11-12T12:00:00+02:00',
    trust: 'looks_valid',
    unitsNeeded: 2,
    wave: { radiusKm: 5, notified: 9, nextRadiusKm: 15 },
    pledges: [],
    timeline: [
      { at: '2026-11-08T09:30:00+02:00', event: 'submitted' },
      { at: '2026-11-08T09:31:00+02:00', event: 'wave_sent' },
    ],
  },

  // Both donors pledged; waiting for the requester to confirm (same data as ConfirmDonationPage)
  'BL-2026-004205': {
    id: 'BL-2026-004205',
    status: 'approved',
    hospital: { name: 'مستشفى الرحمة العام', area: 'العباسية' },
    bloodType: 'A+',
    neededBy: '2026-11-07T18:00:00+02:00',
    trust: 'looks_valid',
    unitsNeeded: 2,
    wave: { radiusKm: 5, notified: 11, nextRadiusKm: 15 },
    pledges: [
      {
        id: 'AP-2026-118188',
        donor: { name: 'كريم حسن', trust: 'looks_valid' },
        distanceKm: 4.1,
        acceptedAt: '2026-11-05T16:20:00+02:00',
        phone: '01198762290',
      },
      {
        id: 'AP-2026-118215',
        donor: { name: 'نور عادل', trust: 'verified' },
        distanceKm: 3.2,
        acceptedAt: '2026-11-06T09:10:00+02:00',
        phone: '01022446688',
      },
    ],
    timeline: [
      { at: '2026-11-05T14:30:00+02:00', event: 'submitted' },
      { at: '2026-11-05T14:31:00+02:00', event: 'wave_sent' },
    ],
  },

  // The paper is still being reviewed: not sent to donors yet
  'BL-2026-004198': {
    id: 'BL-2026-004198',
    status: 'pending',
    hospital: { name: 'مستشفى الأمل', area: 'الدقي' },
    bloodType: 'B-',
    neededBy: '2026-11-11T20:00:00+02:00',
    trust: 'needs_review',
    unitsNeeded: 2,
    wave: { radiusKm: 5, notified: 0, nextRadiusKm: 15 },
    pledges: [],
    timeline: [{ at: '2026-11-08T11:05:00+02:00', event: 'submitted' }],
  },

  // An old request: all 4 units donated, closed
  'BL-2026-003871': {
    id: 'BL-2026-003871',
    status: 'completed',
    hospital: { name: 'مستشفى الشفاء التخصصي', area: 'المعادي' },
    bloodType: 'O+',
    neededBy: '2026-10-16T08:00:00+02:00',
    trust: 'verified',
    unitsNeeded: 4,
    wave: { radiusKm: 5, notified: 18, nextRadiusKm: 15 },
    pledges: [
      {
        id: 'AP-2026-097301',
        donor: { name: 'محمد سامي', trust: 'verified' },
        distanceKm: 1.8,
        acceptedAt: '2026-10-14T12:05:00+02:00',
        phone: '01011223344',
      },
      {
        id: 'AP-2026-097315',
        donor: { name: 'سارة إبراهيم', trust: 'verified' },
        distanceKm: 3.6,
        acceptedAt: '2026-10-14T13:40:00+02:00',
        phone: '01255667788',
      },
      {
        id: 'AP-2026-097322',
        donor: { name: 'عمر خالد', trust: 'looks_valid' },
        distanceKm: 4.4,
        acceptedAt: '2026-10-14T15:15:00+02:00',
        phone: '01533445566',
      },
      {
        id: 'AP-2026-097340',
        donor: { name: 'ياسمين علي', trust: 'verified' },
        distanceKm: 2.9,
        acceptedAt: '2026-10-14T18:30:00+02:00',
        phone: '01099887766',
      },
    ],
    timeline: [
      { at: '2026-10-14T11:00:00+02:00', event: 'submitted' },
      { at: '2026-10-14T11:40:00+02:00', event: 'paper_confirmed' },
      { at: '2026-10-14T11:41:00+02:00', event: 'wave_sent' },
    ],
  },
};

// من التحميل التالت للطلب 004213، متبرع تالت "بيوافق"
// علشان تشوف الصفحة بتتحدث لوحدها من 2 لـ 3.
let calls = 0;
const THIRD_PLEDGE = {
  id: 'AP-2026-118230',
  donor: { name: 'هالة مصطفى', trust: 'verified' },
  distanceKm: 3,
  acceptedAt: '2026-11-08T11:20:00+02:00',
  phone: '01277817781',
};

export async function getRequestProgress(id) {
  await wait(700);
  if (id === 'BL-2026-000500') fail(500, 'Server error'); // لتجربة شاشة الخطأ
  const request = REQUESTS[id];
  if (!request) fail(404, 'لم نجد هذا الطلب.');
  if (id === 'BL-2026-004213') {
    calls += 1;
    if (calls >= 3) return { ...request, pledges: [...request.pledges, THIRD_PLEDGE] };
  }
  return request;
}

// فحص الورقة. للتجربة:
//   اسم الملف فيه "unclear" -> الورقة غير واضحة
//   اسم الملف فيه "down"    -> الفحص الآلي واقف، الورقة تروح للمراجعة
//   غير كده: مستشفى شريكة -> بانتظار تأكيدها، وغير شريكة -> تبدو سليمة
export async function checkPaper({ hospital, file }) {
  await wait(1500);
  const name = file.name.toLowerCase();
  if (name.includes('down')) return { status: 'queued', problems: [] };
  if (name.includes('unclear')) {
    return { status: 'needs_review', problems: ['stamp_missing', 'date_unreadable'] };
  }
  return { status: hospital.isPartner ? 'pending_hospital' : 'looks_valid', problems: [] };
}

// إرسال الطلب. لما السيرفر يجهز هتاخد الـ draft وترجّع رقم الطلب الحقيقي.
// دلوقتي بترجّع طلب من اللي في getRequestProgress علشان صفحة المتابعة تفتح.
export async function submitRequest() {
  await wait(900);
  return { id: 'BL-2026-004220' };
}

// The logged-in user's requests ("طلباتي"). Same shape as GET /api/requests/mine.
// When the backend is ready, replace the body with a fetch to that route.
const MY_REQUESTS = [
  {
    id: 'r1',
    referenceCode: 'BL-2026-004213',
    bloodType: 'O+',
    units: 3,
    pledgedUnits: 2,
    urgency: 'urgent',
    status: 'approved',
    trust: 'verified',
    createdAt: '2026-11-07T21:12:00+02:00',
    hospital: { name: 'مستشفى النور', area: 'مدينة نصر' },
    awaitingConfirmation: 0,
  },
  {
    id: 'r2',
    referenceCode: 'BL-2026-004205',
    bloodType: 'A+',
    units: 2,
    pledgedUnits: 2,
    urgency: 'normal',
    status: 'approved',
    trust: 'looks_valid',
    createdAt: '2026-11-05T14:30:00+02:00',
    hospital: { name: 'مستشفى الرحمة العام', area: 'العباسية' },
    awaitingConfirmation: 1,
  },
  {
    id: 'r3',
    referenceCode: 'BL-2026-004220',
    bloodType: 'A+',
    units: 2,
    pledgedUnits: 0,
    urgency: 'normal',
    status: 'approved',
    trust: 'looks_valid',
    createdAt: '2026-11-08T09:30:00+02:00',
    hospital: { name: 'مستشفى الرحمة العام', area: 'العباسية' },
    awaitingConfirmation: 0,
  },
  {
    id: 'r5',
    referenceCode: 'BL-2026-004198',
    bloodType: 'B-',
    units: 2,
    pledgedUnits: 0,
    urgency: 'normal',
    status: 'pending',
    trust: 'needs_review',
    createdAt: '2026-11-08T11:05:00+02:00',
    hospital: { name: 'مستشفى الأمل', area: 'الدقي' },
    awaitingConfirmation: 0,
  },
  {
    id: 'r4',
    referenceCode: 'BL-2026-003871',
    bloodType: 'O+',
    units: 4,
    pledgedUnits: 4,
    urgency: 'normal',
    status: 'completed',
    trust: 'verified',
    createdAt: '2026-10-14T11:00:00+02:00',
    hospital: { name: 'مستشفى الشفاء التخصصي', area: 'المعادي' },
    awaitingConfirmation: 0,
  },
];

export async function getMyRequests() {
  await wait(600);
  return MY_REQUESTS;
}
