import { request } from '@/lib/api';

const MESSAGES = {
  wrong: 'البريد الإلكتروني أو كلمة المرور غير صحيحة. الرجاء المحاولة مرة أخرى.',
  network: 'حدث خطأ أثناء الاتصال بالخادم. الرجاء التحقق من اتصالك بالإنترنت.',
  duplicate: 'البريد الإلكتروني أو رقم الهاتف مستخدم بالفعل. الرجاء استخدام بريد إلكتروني أو رقم هاتف آخر.',
  invalid: 'بعض البيانات غير صحيحة. الرجاء مراجعة الحقول والمحاولة مرة أخرى.',
  blocked: 'هذا الحساب موقوف حالياً. الرجاء التواصل مع فريق الدعم.',
  tooMany: 'محاولات كثيرة. الرجاء المحاولة مرة أخرى بعد 15 دقيقة.',
  avatarSize: 'حجم الصورة الشخصية أكبر من 2 ميجابايت. اختر صورة أصغر.',
  avatarType: 'الصورة الشخصية يجب أن تكون JPG أو PNG سليمة. اختر صورة أخرى.',
  avatarUpload: 'تعذّر رفع الصورة الشخصية. حاول مرة أخرى، أو أزل الصورة وأنشئ الحساب بدونها.',
  other: 'حدث خطأ غير متوقع. الرجاء المحاولة لاحقاً.',
};

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

export async function signupRequest(values) {
  const fields = {
    name: values.name.trim(),
    email: values.email.trim().toLowerCase(),
    phone: values.phone.replace(/[\s-]/g, ''),
    password: values.password,
    roles: values.roles,
    bloodType: values.roles.includes('donor') ? values.bloodType : undefined,
    governorate: values.governorate,
    area: values.area,
    location: values.location ?? undefined,
    terms: values.terms === true,
  };

  // With a photo: multipart, the file in "avatar" and the fields as JSON text in "data"
  // (a form can only send text, and the server needs roles as a list and terms as true).
  let body = fields;
  if (values.avatar) {
    body = new FormData();
    body.append('data', JSON.stringify(fields));
    body.append('avatar', values.avatar);
  }

  const { response, data } = await request('/auth/register', { method: 'POST', body });

  if (!response.ok) {
    if (response.status === 409) fail(409, MESSAGES.duplicate);
    if (response.status === 400) fail(400, MESSAGES.invalid);
    if (response.status === 413) fail(413, MESSAGES.avatarSize);
    if (response.status === 415) fail(415, MESSAGES.avatarType);
    if (response.status === 429) fail(429, MESSAGES.tooMany);
    if (response.status === 502) fail(502, MESSAGES.avatarUpload);
    fail(response.status, MESSAGES.other);
  }

  return data.data.user;
}

export async function loginRequest({ email, password }) {
  const { response, data } = await request('/auth/login', {
    method: 'POST',
    body: { email: email.trim().toLowerCase(), password },
  });

  if (!response.ok) {
    if (response.status === 401) fail(401, MESSAGES.wrong);
    if (response.status === 403) fail(403, MESSAGES.blocked);
    if (response.status === 429) fail(429, MESSAGES.tooMany);
    if (response.status === 400) fail(400, MESSAGES.wrong);
    fail(response.status, MESSAGES.other);
  }

  return data.data.user;
}

// Asks the server who is logged in (it reads the cookie).
// Returns the user, or null if nobody is logged in (401) or the account is blocked (403).
// Other problems (server down, offline) throw, so the caller can tell them apart from "logged out".
export async function meRequest() {
  const { response, data } = await request('/auth/me');

  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) fail(response.status, MESSAGES.other);

  return data.data.user;
}

// Only the server can delete an httpOnly cookie.
export async function logoutRequest() {
  await request('/auth/logout', { method: 'POST' });
}
