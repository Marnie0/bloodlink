import {
  BLOOD_TYPES,
  HOSPITAL_INFO,
  INITIAL_BLOOD_INVENTORY,
  INITIAL_HOSPITAL_REQUESTS,
  INITIAL_INCOMING_DONATIONS,
  INITIAL_PENDING_PAPERS,
} from './hospitalData';

// عند جاهزية الـ Backend: اضبط VITE_MOCK_MODE=false و VITE_API_BASE_URL في ملف .env
export const IS_MOCK_MODE = import.meta.env.VITE_MOCK_MODE !== 'false';

const RAW_API_BASE =
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '/api';
const API_BASE = RAW_API_BASE.replace(/\/+$/, '');
const STORAGE_KEY = 'bloodlink_hospital_mock_v3';
const VALID_URGENCIES = new Set(['critical', 'urgent', 'normal']);
const DEFAULT_TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(message, { status = 500, errors = null, code = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors; // لأخطاء 422 مثل { licenseNumber: '...', email: '...' }
    this.code = code;
  }
}

function assertValidId(value, label, code = 'INVALID_ID') {
  const normalized = value === null || value === undefined ? '' : String(value).trim();
  if (!normalized) {
    throw new ApiError(`معرّف ${label} غير صالح أو مفقود.`, {
      status: 400,
      code,
    });
  }
  return normalized;
}

function getCairoDateString(date = new Date()) {
  const parsed = date instanceof Date ? date : new Date(date);
  const validDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(validDate);
  } catch {
    return validDate.toISOString().slice(0, 10);
  }
}

function generateRequestId(existingRequests = []) {
  const year = getCairoDateString().slice(0, 4);
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 6).toUpperCase()
      : `${Date.now().toString(36).slice(-4)}${Math.floor(10 + Math.random() * 89)}`.toUpperCase();

  const candidate = `REQ-${year}-${suffix}`;
  if (existingRequests.some((r) => String(r.id) === candidate)) {
    return `REQ-${year}-${Date.now().toString(36).toUpperCase()}`;
  }
  return candidate;
}

function createInitialStore() {
  return {
    hospital: { ...HOSPITAL_INFO },
    inventory: INITIAL_BLOOD_INVENTORY.map((item) => ({ ...item })),
    donations: INITIAL_INCOMING_DONATIONS.map((item) => ({ ...item })),
    requests: INITIAL_HOSPITAL_REQUESTS.map((req) => ({ ...req })),
    pendingPapers: INITIAL_PENDING_PAPERS.map((paper) => ({ ...paper })),
  };
}

let memoryFallbackStore = null;

function isValidStore(parsed) {
  return (
    parsed &&
    typeof parsed === 'object' &&
    parsed.hospital &&
    Array.isArray(parsed.inventory) &&
    Array.isArray(parsed.donations) &&
    Array.isArray(parsed.requests) &&
    Array.isArray(parsed.pendingPapers)
  );
}

function readMockStore() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidStore(parsed)) {
        memoryFallbackStore = parsed;
        return parsed;
      }
    }
  } catch {
    // في حال تعذر الوصول لـ sessionStorage نستخدم النسخة الموجودة بالذاكرة
  }

  if (!memoryFallbackStore) {
    memoryFallbackStore = createInitialStore();
    writeMockStore(memoryFallbackStore);
  }
  return memoryFallbackStore;
}

function writeMockStore(nextStore) {
  memoryFallbackStore = nextStore;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextStore));
  } catch {
    // تجاهل أخطاء امتلاء أو تقييد sessionStorage
  }
}

function getAuthToken() {
  try {
    // نفس المفتاح المستخدم في AuthProvider (حسب خيار "تذكرني")
    return localStorage.getItem('bl-token') ?? sessionStorage.getItem('bl-token');
  } catch {
    return null;
  }
}

async function parseResponseBody(res) {
  if (res.status === 204) return null;

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await res.json();
    } catch {
      return null;
    }
  }

  let text;
  try {
    text = await res.text();
  } catch {
    return null;
  }

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, signal, timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  let serializedBody;
  if (body !== undefined) {
    if (isFormData) {
      serializedBody = body;
    } else {
      try {
        serializedBody = JSON.stringify(body);
      } catch {
        throw new ApiError('تعذّر تجهيز بيانات الطلب للإرسال.', {
          status: 400,
          code: 'SERIALIZATION_ERROR',
        });
      }
    }
  }

  const requestHeaders = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const controller = new AbortController();
  let didTimeout = false;
  const onExternalAbort = () => controller.abort();

  if (signal) {
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timeoutId =
    timeoutMs > 0
      ? setTimeout(() => {
          didTimeout = true;
          controller.abort();
        }, timeoutMs)
      : null;

  let res;
  let data;

  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      // يتطلب في الـ Backend ضبط Access-Control-Allow-Credentials: true مع Origin محدد (ليس *)
      credentials: 'include',
      headers: requestHeaders,
      body: serializedBody,
      signal: controller.signal,
    });
    data = await parseResponseBody(res);
  } catch (err) {
    if (didTimeout) {
      throw new ApiError('انتهت مهلة الاتصال بالخادم، يرجى المحاولة مرة أخرى.', {
        status: 408,
        code: 'REQUEST_TIMEOUT',
      });
    }
    if (err?.name === 'AbortError' || signal?.aborted) {
      throw err;
    }
    throw new ApiError('تعذّر الاتصال بالخادم، يرجى التحقق من اتصالك بالإنترنت.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }

  if (!res.ok) {
    const fallbackMessage =
      res.status === 401
        ? 'انتهت جلسة الدخول، يرجى تسجيل الدخول مرة أخرى.'
        : res.status === 403
          ? 'ليس لديك صلاحية لتنفيذ هذا الإجراء.'
          : res.status === 409
            ? 'تعارض في البيانات؛ يرجى تحديث الصفحة والمحاولة مرة أخرى.'
            : res.status >= 500
              ? 'حدث خطأ داخلي في الخادم، يرجى المحاولة لاحقاً.'
              : 'تعذّر إتمام الطلب مع الخادم.';

    throw new ApiError(data?.message || fallbackMessage, {
      status: res.status,
      errors: data?.errors || null,
      code: data?.code || null,
    });
  }

  return data;
}

function mockDelay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

// ==================== 1. لوحة التحكم والمخزون ====================

// GET /api/hospital/dashboard
export async function fetchHospitalDashboard({ signal, simulateError = false } = {}) {
  if (!IS_MOCK_MODE) {
    return apiRequest('/hospital/dashboard', { method: 'GET', signal });
  }

  await mockDelay(250, signal);

  if (simulateError) {
    throw new ApiError('تعذّر الاتصال بخادم المستشفى.', {
      status: 503,
      code: 'MOCK_SIMULATED_ERROR',
    });
  }

  const store = readMockStore();
  return {
    hospital: { ...store.hospital },
    inventory: store.inventory.map((item) => ({ ...item })),
    donations: store.donations.map((item) => ({ ...item })),
    requests: store.requests.map((req) => ({ ...req })),
    pendingPapers: store.pendingPapers.map((paper) => ({ ...paper })),
    pendingPapersCount: store.pendingPapers.length,
  };
}

// PATCH /api/hospital/inventory/:bloodType  (body: { delta: +1 | -1 })
export async function adjustBloodInventory(bloodType, delta, { signal } = {}) {
  const safeBloodType = assertValidId(bloodType, 'فصيلة الدم', 'INVALID_BLOOD_TYPE');
  const numericDelta = Number(delta);

  if (!Number.isInteger(numericDelta) || numericDelta === 0) {
    throw new ApiError('قيمة التعديل (delta) يجب أن تكون رقماً صحيحاً غير صفري.', {
      status: 422,
      code: 'INVALID_DELTA',
    });
  }

  if (!IS_MOCK_MODE) {
    return apiRequest(`/hospital/inventory/${encodeURIComponent(safeBloodType)}`, {
      method: 'PATCH',
      body: { delta: numericDelta },
      signal,
    });
  }

  await mockDelay(150, signal);
  const store = readMockStore();
  const target = store.inventory.find((row) => row.bloodType === safeBloodType);
  if (!target) {
    throw new ApiError(`فصيلة الدم ${safeBloodType} غير مسجلة في المخزون.`, {
      status: 404,
      code: 'BLOOD_TYPE_NOT_FOUND',
    });
  }

  const nextUnits = target.units + numericDelta;
  if (nextUnits < 0) {
    throw new ApiError(
      `لا يمكن خصم أكياس إضافية؛ رصيد فصيلة ${safeBloodType} الحالي هو ${target.units}.`,
      {
        status: 409,
        code: 'INSUFFICIENT_INVENTORY',
      },
    );
  }

  const now = new Date().toISOString();
  const updatedInventory = store.inventory.map((row) =>
    row.bloodType === safeBloodType ? { ...row, units: nextUnits, updatedAt: now } : row,
  );
  writeMockStore({ ...store, inventory: updatedInventory });

  return { bloodType: safeBloodType, units: nextUnits, updatedAt: now };
}

// ==================== 2. التبرعات الواردة ====================

// PATCH /api/hospital/donations/:id/confirm
// المتوقع من الـ Backend: { donation, inventoryItem, addedUnits }
export async function confirmHospitalDonation(donationId, { signal } = {}) {
  const safeId = assertValidId(donationId, 'التبرع', 'INVALID_DONATION_ID');

  if (!IS_MOCK_MODE) {
    return apiRequest(`/hospital/donations/${encodeURIComponent(safeId)}/confirm`, {
      method: 'PATCH',
      signal,
    });
  }

  await mockDelay(200, signal);
  const store = readMockStore();
  const target = store.donations.find((d) => String(d.id) === safeId);

  if (!target) {
    throw new ApiError('سجل التبرع غير موجود.', { status: 404, code: 'DONATION_NOT_FOUND' });
  }
  if (target.status === 'completed') {
    throw new ApiError('تم تأكيد هذا التبرع مسبقاً.', { status: 409, code: 'ALREADY_COMPLETED' });
  }
  if (target.status === 'cancelled') {
    throw new ApiError('لا يمكن تأكيد تبرع تم إلغاؤه.', { status: 409, code: 'ALREADY_CANCELLED' });
  }

  const now = new Date().toISOString();
  const addedUnits = Math.max(1, Math.trunc(Number(target.units) || 1));
  const updatedDonation = { ...target, status: 'completed', completedAt: now };

  let updatedInventoryItem = null;
  const updatedInventory = store.inventory.map((row) => {
    if (row.bloodType !== target.bloodType) return row;
    updatedInventoryItem = {
      ...row,
      units: row.units + addedUnits,
      updatedAt: now,
    };
    return updatedInventoryItem;
  });

  const updatedDonations = store.donations.map((d) =>
    String(d.id) === safeId ? updatedDonation : d,
  );

  writeMockStore({
    ...store,
    donations: updatedDonations,
    inventory: updatedInventory,
  });

  return {
    donation: updatedDonation,
    inventoryItem: updatedInventoryItem,
    addedUnits,
  };
}

// PATCH /api/hospital/donations/:id/cancel
export async function cancelHospitalDonation(donationId, { signal } = {}) {
  const safeId = assertValidId(donationId, 'التبرع', 'INVALID_DONATION_ID');

  if (!IS_MOCK_MODE) {
    return apiRequest(`/hospital/donations/${encodeURIComponent(safeId)}/cancel`, {
      method: 'PATCH',
      signal,
    });
  }

  await mockDelay(150, signal);
  const store = readMockStore();
  const target = store.donations.find((d) => String(d.id) === safeId);

  if (!target) {
    throw new ApiError('سجل التبرع غير موجود.', { status: 404, code: 'DONATION_NOT_FOUND' });
  }
  if (target.status === 'completed') {
    throw new ApiError('لا يمكن إلغاء تبرع تم تأكيده وإضافته للمخزون بالفعل.', {
      status: 409,
      code: 'ALREADY_COMPLETED',
    });
  }
  if (target.status === 'cancelled') {
    throw new ApiError('تم إلغاء هذا التبرع مسبقاً.', { status: 409, code: 'ALREADY_CANCELLED' });
  }

  const updatedDonations = store.donations.map((d) =>
    String(d.id) === safeId ? { ...d, status: 'cancelled' } : d,
  );
  writeMockStore({ ...store, donations: updatedDonations });

  return { id: target.id, status: 'cancelled' };
}

// ==================== 3. طلبات الأقسام الطبية ====================

// POST /api/hospital/requests
export async function createHospitalBloodRequest(payload, { signal } = {}) {
  const unitsRequired = Number(payload?.unitsRequired);
  const fieldErrors = {};

  if (!payload?.department?.trim()) {
    fieldErrors.department = 'يرجى إدخال اسم القسم الطبي.';
  }
  if (!BLOOD_TYPES.includes(payload?.bloodType)) {
    fieldErrors.bloodType = 'فصيلة الدم المختارة غير صالحة.';
  }
  if (!Number.isInteger(unitsRequired) || unitsRequired <= 0) {
    fieldErrors.unitsRequired = 'يرجى تحديد عدد أكياس صحيح أكبر من صفر.';
  }
  if (!VALID_URGENCIES.has(payload?.urgency)) {
    fieldErrors.urgency = 'درجة الاستعجال المختارة غير صالحة.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ApiError(Object.values(fieldErrors)[0], {
      status: 422,
      errors: fieldErrors,
      code: 'VALIDATION_ERROR',
    });
  }

  const sanitizedPayload = {
    department: payload.department.trim(),
    bloodType: payload.bloodType,
    unitsRequired,
    urgency: payload.urgency,
    notes: payload.notes?.trim() || '',
  };

  if (!IS_MOCK_MODE) {
    return apiRequest('/hospital/requests', {
      method: 'POST',
      body: sanitizedPayload,
      signal,
    });
  }

  await mockDelay(200, signal);
  const store = readMockStore();
  const created = {
    id: generateRequestId(store.requests),
    ...sanitizedPayload,
    unitsCollected: 0,
    status: 'active',
    createdAt: getCairoDateString(),
  };

  writeMockStore({ ...store, requests: [created, ...store.requests] });
  return created;
}

// POST /api/hospital/requests/:id/dispense
// المتوقع من الـ Backend: { request, inventoryItem, dispensedUnits, isFulfilled }
export async function dispenseBloodForRequest(requestId, unitsToDispense, { signal } = {}) {
  const safeId = assertValidId(requestId, 'الطلب', 'INVALID_REQUEST_ID');
  const parsedUnits = Number(unitsToDispense);

  if (!Number.isInteger(parsedUnits) || parsedUnits <= 0) {
    throw new ApiError('يرجى تحديد عدد أكياس صحيح أكبر من صفر للصرف.', {
      status: 422,
      code: 'INVALID_UNITS',
    });
  }

  if (!IS_MOCK_MODE) {
    return apiRequest(`/hospital/requests/${encodeURIComponent(safeId)}/dispense`, {
      method: 'POST',
      body: { units: parsedUnits },
      signal,
    });
  }

  await mockDelay(200, signal);
  const store = readMockStore();
  const target = store.requests.find((r) => String(r.id) === safeId);

  if (!target) {
    throw new ApiError('طلب الدم غير موجود.', { status: 404, code: 'REQUEST_NOT_FOUND' });
  }
  if (target.status !== 'active') {
    throw new ApiError('هذا الطلب مغلق بالفعل.', { status: 409, code: 'REQUEST_CLOSED' });
  }

  const remaining = Math.max(0, target.unitsRequired - (target.unitsCollected || 0));
  if (remaining <= 0) {
    throw new ApiError('تم استيفاء جميع الأكياس المطلوبة لهذا الطلب.', {
      status: 409,
      code: 'REQUEST_ALREADY_FULFILLED',
    });
  }

  if (parsedUnits > remaining) {
    throw new ApiError(
      `العدد المطلوب صرفه (${parsedUnits}) يتجاوز المتبقي لهذا الطلب (${remaining} كيس).`,
      { status: 422, code: 'EXCEEDS_REMAINING_UNITS' },
    );
  }

  const stockItem = store.inventory.find((i) => i.bloodType === target.bloodType);
  const available = stockItem?.units ?? 0;

  if (available < parsedUnits) {
    throw new ApiError(
      `المتاح من فصيلة ${target.bloodType} هو ${available} كيس فقط، ولا يكفي لصرف ${parsedUnits} كيس.`,
      { status: 409, code: 'INSUFFICIENT_INVENTORY' },
    );
  }

  const now = new Date().toISOString();
  let updatedInventoryItem = null;
  const updatedInventory = store.inventory.map((row) => {
    if (row.bloodType !== target.bloodType) return row;
    updatedInventoryItem = {
      ...row,
      units: row.units - parsedUnits,
      updatedAt: now,
    };
    return updatedInventoryItem;
  });

  const nextCollected = (target.unitsCollected || 0) + parsedUnits;
  const isFulfilled = nextCollected >= target.unitsRequired;
  const updatedRequest = {
    ...target,
    unitsCollected: Math.min(target.unitsRequired, nextCollected),
    status: isFulfilled ? 'fulfilled' : 'active',
  };

  const updatedRequests = store.requests.map((r) =>
    String(r.id) === safeId ? updatedRequest : r,
  );

  writeMockStore({
    ...store,
    inventory: updatedInventory,
    requests: updatedRequests,
  });

  return {
    request: updatedRequest,
    inventoryItem: updatedInventoryItem,
    dispensedUnits: parsedUnits,
    isFulfilled,
  };
}

// PATCH /api/hospital/requests/:id/status
export async function cancelHospitalBloodRequest(requestId, { signal } = {}) {
  const safeId = assertValidId(requestId, 'الطلب', 'INVALID_REQUEST_ID');

  if (!IS_MOCK_MODE) {
    return apiRequest(`/hospital/requests/${encodeURIComponent(safeId)}/status`, {
      method: 'PATCH',
      body: { status: 'cancelled' },
      signal,
    });
  }

  await mockDelay(180, signal);
  const store = readMockStore();
  const target = store.requests.find((r) => String(r.id) === safeId);
  if (!target) {
    throw new ApiError('طلب الدم غير موجود.', { status: 404, code: 'REQUEST_NOT_FOUND' });
  }
  if (target.status !== 'active') {
    throw new ApiError('لا يمكن إلغاء طلب مغلق بالفعل.', {
      status: 409,
      code: 'REQUEST_CLOSED',
    });
  }

  const updatedRequest = { ...target, status: 'cancelled' };
  const updatedRequests = store.requests.map((r) =>
    String(r.id) === safeId ? updatedRequest : r,
  );
  writeMockStore({ ...store, requests: updatedRequests });

  return { request: updatedRequest };
}

// ==================== 4. أوراق بانتظار التأكيد ====================

// GET /api/hospital/papers?status=pending
export async function fetchPendingPapers({ signal, simulateError = false } = {}) {
  if (!IS_MOCK_MODE) {
    return apiRequest('/hospital/papers?status=pending', { method: 'GET', signal });
  }

  await mockDelay(250, signal);

  if (simulateError) {
    throw new ApiError('تعذّر الاتصال بخادم المستشفى.', {
      status: 503,
      code: 'MOCK_SIMULATED_ERROR',
    });
  }

  const store = readMockStore();
  return store.pendingPapers.map((p) => ({ ...p }));
}

// PATCH /api/hospital/papers/:id/confirm
// المتوقع من الـ Backend: { id, status: 'verified', remainingCount, addedRequest? }
export async function confirmHospitalPaper(paperId, { signal } = {}) {
  const safeId = assertValidId(paperId, 'الورقة', 'INVALID_PAPER_ID');

  if (!IS_MOCK_MODE) {
    return apiRequest(`/hospital/papers/${encodeURIComponent(safeId)}/confirm`, {
      method: 'PATCH',
      signal,
    });
  }

  await mockDelay(180, signal);
  const store = readMockStore();
  const targetPaper = store.pendingPapers.find((p) => String(p.id) === safeId);
  if (!targetPaper) {
    throw new ApiError('هذه الورقة غير موجودة أو تمت مراجعتها مسبقاً.', {
      status: 409,
      code: 'PAPER_ALREADY_REVIEWED',
    });
  }

  const updatedPapers = store.pendingPapers.filter((p) => String(p.id) !== safeId);
  let updatedRequests = store.requests;
  let addedRequest = null;

  if (targetPaper.kind === 'request') {
    const alreadyExists = store.requests.some((r) => String(r.id) === String(targetPaper.id));
    if (!alreadyExists) {
      const patientName = targetPaper.nameOnPaper?.trim();
      addedRequest = {
        id: targetPaper.id,
        department: targetPaper.department || 'قسم طبي',
        bloodType: targetPaper.bloodType,
        unitsRequired: Math.max(1, Math.trunc(Number(targetPaper.unitsRequired) || 2)),
        unitsCollected: 0,
        urgency: targetPaper.urgency || 'urgent',
        status: 'active',
        createdAt: targetPaper.paperDate || getCairoDateString(),
        notes: patientName ? `طلب موثّق للمريض: ${patientName}` : 'طلب موثّق',
      };
      updatedRequests = [addedRequest, ...store.requests];
    }
  }

  writeMockStore({
    ...store,
    pendingPapers: updatedPapers,
    requests: updatedRequests,
  });

  return {
    id: targetPaper.id,
    status: 'verified',
    remainingCount: updatedPapers.length,
    addedRequest,
  };
}

// PATCH /api/hospital/papers/:id/reject
export async function rejectHospitalPaper(paperId, reason = '', { signal } = {}) {
  const safeId = assertValidId(paperId, 'الورقة', 'INVALID_PAPER_ID');
  const cleanReason = typeof reason === 'string' ? reason.trim() : '';

  if (!IS_MOCK_MODE) {
    return apiRequest(`/hospital/papers/${encodeURIComponent(safeId)}/reject`, {
      method: 'PATCH',
      body: { reason: cleanReason },
      signal,
    });
  }

  await mockDelay(180, signal);
  const store = readMockStore();
  const targetPaper = store.pendingPapers.find((p) => String(p.id) === safeId);
  if (!targetPaper) {
    throw new ApiError('هذه الورقة غير موجودة أو تمت مراجعتها مسبقاً.', {
      status: 409,
      code: 'PAPER_ALREADY_REVIEWED',
    });
  }

  const updatedPapers = store.pendingPapers.filter((p) => String(p.id) !== safeId);
  writeMockStore({ ...store, pendingPapers: updatedPapers });

  return {
    id: targetPaper.id,
    status: 'rejected',
    reason: cleanReason,
    remainingCount: updatedPapers.length,
  };
}

// ==================== 5. طلب انضمام مستشفى جديد ====================

// POST /api/hospital/join-requests (يقبل FormData لرفع مستند الترخيص بدون Content-Type يدوي)
export async function submitHospitalJoinRequest(formData, { signal } = {}) {
  if (!formData) {
    throw new ApiError('بيانات طلب الانضمام غير مكتملة.', {
      status: 400,
      code: 'INVALID_PAYLOAD',
    });
  }

  if (!IS_MOCK_MODE) {
    return apiRequest('/hospital/join-requests', {
      method: 'POST',
      body: formData,
      signal,
    });
  }

  await mockDelay(600, signal);
  const applicationId = `HSP-${Date.now().toString().slice(-6)}`;
  return {
    applicationId,
    id: applicationId,
    status: 'under_review',
    submittedAt: new Date().toISOString(),
  };
}

// ==================== 6. أدوات المحاكاة التجريبية ====================

export async function resetDemoPapers({ signal } = {}) {
  if (!IS_MOCK_MODE) {
    return fetchPendingPapers({ signal });
  }

  await mockDelay(200, signal);
  const store = readMockStore();
  const freshPapers = INITIAL_PENDING_PAPERS.map((p) => ({ ...p }));
  writeMockStore({ ...store, pendingPapers: freshPapers });
  return freshPapers;
}

export async function resetAllMockData({ signal } = {}) {
  if (!IS_MOCK_MODE) {
    return fetchHospitalDashboard({ signal });
  }

  await mockDelay(200, signal);
  const freshStore = createInitialStore();
  writeMockStore(freshStore);
  return {
    hospital: { ...freshStore.hospital },
    inventory: freshStore.inventory.map((item) => ({ ...item })),
    donations: freshStore.donations.map((item) => ({ ...item })),
    requests: freshStore.requests.map((req) => ({ ...req })),
    pendingPapers: freshStore.pendingPapers.map((paper) => ({ ...paper })),
    pendingPapersCount: freshStore.pendingPapers.length,
  };
}