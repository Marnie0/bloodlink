import { useState, useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { submitHospitalJoinRequest } from './hospitalApi';

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB, the server's limit (Vercel refuses bigger bodies)
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const EGYPT_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'الدقهلية',
  'الشرقية',
  'القليوبية',
  'الغربية',
  'المنوفية',
  'البحيرة',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'الوادي الجديد',
  'مطروح',
  'شمال سيناء',
  'جنوب سيناء',
];

const BLOCKED_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'fake.com',
  'asdasd.com',
  'asdf.com',
  'qwerty.com',
  'mailinator.com',
  'yopmail.com',
  'guerrillamail.com',
  '10minutemail.com',
  'tempmail.com',
  'temp-mail.org',
]);

async function fetchMXRecords(domain) {
  const endpoints = [
    {
      url: `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`,
      headers: { Accept: 'application/dns-json' },
    },
    {
      url: `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=MX`,
      headers: {},
    },
  ];

  for (const endpoint of endpoints) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(endpoint.url, {
        headers: endpoint.headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) return await res.json();
    } catch {
      clearTimeout(timeoutId);
    }
  }
  return null;
}

async function verifyEmailDomainMX(email) {
  const domain = email.split('@')[1]?.toLowerCase().trim();
  if (!domain) {
    return { valid: false, reason: 'صيغة البريد الإلكتروني غير صحيحة.' };
  }

  if (BLOCKED_DOMAINS.has(domain)) {
    return { valid: false, reason: `النطاق "${domain}" غير مسموح به، يرجى استخدام بريد رسمي.` };
  }

  const data = await fetchMXRecords(domain);

  // The lookup is only a helper. Hospital networks often block DNS-over-HTTPS,
  // and that must not stop a real application (the server validates the email as well).
  if (!data) {
    console.warn('DNS lookup unavailable, skipping the email domain check.');
    return { valid: true };
  }

  if (data.Status === 3) {
    return { valid: false, reason: `النطاق "${domain}" غير موجود، تأكد من كتابة البريد بشكل صحيح.` };
  }

  const validMXRecords = (data.Answer || []).filter(
    (record) => record.type === 15 && record.data && record.data.trim() !== '0 .'
  );

  if (validMXRecords.length === 0) {
    return { valid: false, reason: `النطاق "${domain}" غير صالح لاستقبال رسائل البريد الإلكتروني.` };
  }

  return { valid: true };
}

export default function HospitalJoinPage() {
  const [formData, setFormData] = useState({
    hospitalName: '',
    licenseNumber: '',
    contactName: '',
    email: '',
    password: '',
    phone: '',
    governorate: '',
    address: '',
    documentFile: null,
    terms: false,
  });

  const [previewUrl, setPreviewUrl] = useState(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatusText, setSubmitStatusText] = useState('');
  const [submitError, setSubmitError] = useState(null);
  const [applicationId, setApplicationId] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!isPreviewModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsPreviewModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPreviewModalOpen]);

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
  }, []);

  const processFile = useCallback((file) => {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        documentFile: 'صيغة الملف غير مدعومة. يُسمح فقط بـ JPG أو PNG أو WEBP أو PDF.',
      }));
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFieldErrors((prev) => ({
        ...prev,
        documentFile: 'حجم الملف يتجاوز الحد الأقصى المسموح به (4 ميجابايت).',
      }));
      return;
    }

    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }

    setFormData((prev) => ({ ...prev, documentFile: file }));
    setFieldErrors((prev) => ({ ...prev, documentFile: '' }));
  }, []);

  const handleFileChange = useCallback(
    (e) => {
      processFile(e.target.files?.[0]);
    },
    [processFile]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDragging(false);
      processFile(e.dataTransfer.files?.[0]);
    },
    [processFile]
  );

  const handleRemoveFile = useCallback((e) => {
    e.stopPropagation();
    setPreviewUrl(null);
    setIsPreviewModalOpen(false);
    setFormData((prev) => ({ ...prev, documentFile: null }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const validateFieldsSync = () => {
    const errors = {};

    if (formData.hospitalName.trim().length < 3) {
      errors.hospitalName = 'يرجى إدخال اسم المستشفى (3 أحرف على الأقل).';
    }

    if (formData.licenseNumber.trim().length < 4) {
      errors.licenseNumber = 'يرجى إدخال رقم ترخيص طبي صحيح.';
    }

    if (formData.contactName.trim().length < 3) {
      errors.contactName = 'يرجى إدخال اسم مسؤول بنك الدم.';
    }

    if (formData.password.length < 8) {
      errors.password = 'كلمة المرور 8 أحرف على الأقل.';
    }

    if (!EMAIL_REGEX.test(formData.email.trim())) {
      errors.email = 'يرجى إدخال بريد إلكتروني بصيغة صحيحة (مثال: info@hospital.org).';
    }

    // The account's phone: an Egyptian mobile, like every account (the server checks the same)
    if (!/^01[0125]\d{8}$/.test(formData.phone.trim())) {
      errors.phone = 'يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).';
    }

    if (!formData.governorate) {
      errors.governorate = 'يرجى اختيار المحافظة.';
    }

    if (formData.address.trim().length < 5) {
      errors.address = 'يرجى إدخال العنوان التفصيلي للمستشفى.';
    }

    if (!formData.documentFile) {
      errors.documentFile = 'يرجى إرفاق الخطاب الرسمي للتفويض أو صورة الترخيص.';
    }

    if (!formData.terms) {
      errors.terms = 'يجب الموافقة على شروط الاستخدام.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateFieldsSync()) return;

    setIsSubmitting(true);
    setSubmitStatusText('جاري التحقق من البريد الإلكتروني...');

    try {
      const domainCheck = await verifyEmailDomainMX(formData.email.trim());
      if (!domainCheck.valid) {
        setFieldErrors((prev) => ({ ...prev, email: domainCheck.reason }));
        setIsSubmitting(false);
        setSubmitStatusText('');
        return;
      }

      setSubmitStatusText('جاري إرسال طلب الانضمام...');
      const dataToSubmit = new FormData();
      dataToSubmit.append('hospitalName', formData.hospitalName.trim());
      dataToSubmit.append('licenseNumber', formData.licenseNumber.trim());
      dataToSubmit.append('contactName', formData.contactName.trim());
      dataToSubmit.append('password', formData.password);
      dataToSubmit.append('email', formData.email.trim());
      dataToSubmit.append('phone', formData.phone.trim());
      dataToSubmit.append('governorate', formData.governorate);
      dataToSubmit.append('address', formData.address.trim());
      dataToSubmit.append('terms', 'true');
      dataToSubmit.append('document', formData.documentFile);

      const application = await submitHospitalJoinRequest(dataToSubmit);
      setApplicationId(application.id);
      setIsSubmitted(true);
    } catch (err) {
      // A duplicate value belongs next to its own field
      const duplicateField = { email: 'email', phone: 'phone', license: 'licenseNumber' }[err.field];
      if (err.status === 409 && duplicateField) {
        setFieldErrors((prev) => ({ ...prev, [duplicateField]: err.message }));
      } else {
        setSubmitError(err.message || 'حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setIsSubmitting(false);
      setSubmitStatusText('');
    }
  };

  // ==========================================
  // شاشة حالة الطلب (Stepper بعد التقديم)
  // ==========================================
  if (isSubmitted) {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-8" dir="rtl">
        <div className="bg-surface rounded-2xl border border-line shadow-card p-6 md:p-10 text-center">
          <div className="w-16 h-16 bg-ok-lt text-ok border border-ok/40 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-head mb-2">تم استلام طلب الانضمام بنجاح</h2>
          <p className="text-ink-2 mb-10 max-w-xl mx-auto">
            جاري مراجعة الأوراق الرسمية الخاصة بـ{' '}
            <span className="font-semibold text-head">{formData.hospitalName}</span> (رقم الطلب{' '}
            <span className="font-semibold text-head" dir="ltr">
              {applicationId}
            </span>
            ). بعد موافقة الإدارة تستطيع تسجيل الدخول بالبريد{' '}
            <span className="text-crimson-ink font-medium" dir="ltr">
              {formData.email}
            </span>{' '}
            وكلمة المرور التي اخترتها.
          </p>

          {/* Stepper */}
          <div className="flex flex-col md:flex-row items-center justify-between relative gap-8 md:gap-0 max-w-2xl mx-auto mb-8">
            <div className="hidden md:block absolute top-5 left-8 right-8 h-0.5 bg-line z-0" />

            <div className="flex flex-col items-center relative z-10 bg-surface px-3">
              <div className="w-10 h-10 bg-urgent text-white rounded-full flex items-center justify-center font-bold mb-2">
                1
              </div>
              <span className="text-sm font-semibold text-head">تقديم الطلب</span>
              <span className="text-xs text-ok mt-0.5">تم الانتهاء</span>
            </div>

            <div className="flex flex-col items-center relative z-10 bg-surface px-3">
              <div className="w-10 h-10 bg-crimson-lt text-crimson-ink border-2 border-crimson rounded-full flex items-center justify-center font-bold mb-2 animate-pulse">
                2
              </div>
              <span className="text-sm font-semibold text-head">مراجعة الأوراق</span>
              <span className="text-xs text-crimson-ink mt-0.5">قيد المراجعة</span>
            </div>

            <div className="flex flex-col items-center relative z-10 bg-surface px-3">
              <div className="w-10 h-10 bg-surface-2 text-ink-3 border border-line rounded-full flex items-center justify-center font-bold mb-2">
                3
              </div>
              <span className="text-sm font-semibold text-ink-2">تفعيل الحساب</span>
              <span className="text-xs text-ink-3 mt-0.5">في الانتظار</span>
            </div>
          </div>

          <div className="bg-surface-2 border border-line rounded-xl p-4 max-w-xl mx-auto text-right flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="space-y-1 text-sm min-w-0">
              <p className="text-ink-2">
                رقم الترخيص: <span className="text-head font-medium">{formData.licenseNumber}</span>
              </p>
              <p className="text-ink-2">
                رقم الموبايل:{' '}
                <span className="text-head font-medium" dir="ltr">
                  {formData.phone}
                </span>
              </p>
              <p className="text-ink-2">
                الموقع:{' '}
                <span className="text-head font-medium">
                  {formData.governorate} - {formData.address}
                </span>
              </p>
            </div>
            {previewUrl && (
              <img
                src={previewUrl}
                alt="المستند المرفق"
                decoding="async"
                className="w-16 h-16 rounded-lg object-cover border border-line"
              />
            )}
          </div>

          <div className="flex items-center justify-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-surface-2 hover:bg-line-2 text-head text-sm font-semibold rounded-xl border border-line transition-colors"
            >
              <span>العودة إلى الصفحة الرئيسية</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // نموذج التقديم (هوية موحدة بالأزرق الداكن Slate)
  // ==========================================
  const inputBaseClass =
    'w-full px-4 py-2.5 bg-surface-2 text-head placeholder:text-ink-3 border rounded-xl outline-none transition-colors duration-200 focus:ring-2 focus:ring-crimson/30';

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8" dir="rtl">
      <div className="bg-surface rounded-2xl border border-line shadow-card p-6 md:p-8">
        <div className="mb-8 border-b border-line pb-5">
          <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-crimson-lt text-crimson-ink border border-crimson/30 mb-3">
            بوابة المستشفيات الشريكة
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-head mb-1.5">انضم كشريك طبي</h2>
          <p className="text-ink-2 text-sm">
            أدخل بيانات المستشفى وارفق الخطاب الرسمي للتفويض لربط بنك الدم بشبكة BloodLink.
          </p>
        </div>

        {submitError && (
          <div className="mb-6 p-4 bg-crimson-lt text-crimson-ink rounded-xl text-sm border border-crimson/40">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                اسم المستشفى
              </label>
              <input
                type="text"
                name="hospitalName"
                value={formData.hospitalName}
                onChange={handleChange}
                className={`${inputBaseClass} ${
                  fieldErrors.hospitalName
                    ? 'border-crimson'
                    : 'border-line focus:border-crimson'
                }`}
                placeholder="مثال: مستشفى القصر العيني"
              />
              {fieldErrors.hospitalName && (
                <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.hospitalName}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                رقم الترخيص الطبي
              </label>
              <input
                type="text"
                name="licenseNumber"
                value={formData.licenseNumber}
                onChange={handleChange}
                className={`${inputBaseClass} ${
                  fieldErrors.licenseNumber
                    ? 'border-crimson'
                    : 'border-line focus:border-crimson'
                }`}
                placeholder="مثال: 12345678"
              />
              {fieldErrors.licenseNumber && (
                <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.licenseNumber}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                البريد الإلكتروني الرسمي (للدخول)
              </label>
              <input
                type="email"
                name="email"
                dir="ltr"
                value={formData.email}
                onChange={handleChange}
                className={`${inputBaseClass} text-right ${
                  fieldErrors.email
                    ? 'border-crimson'
                    : 'border-line focus:border-crimson'
                }`}
                placeholder="info@kasralainy.edu.eg"
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                رقم موبايل مسؤول بنك الدم
              </label>
              <input
                type="tel"
                name="phone"
                dir="ltr"
                value={formData.phone}
                onChange={handleChange}
                className={`${inputBaseClass} text-right ${
                  fieldErrors.phone
                    ? 'border-crimson'
                    : 'border-line focus:border-crimson'
                }`}
                placeholder="01xxxxxxxxx"
              />
              {fieldErrors.phone && (
                <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                المحافظة
              </label>
              <select
                name="governorate"
                value={formData.governorate}
                onChange={handleChange}
                className={`${inputBaseClass} ${
                  fieldErrors.governorate
                    ? 'border-crimson'
                    : 'border-line focus:border-crimson'
                } ${!formData.governorate ? 'text-ink-3' : 'text-head'}`}
              >
                <option value="" disabled className="bg-surface text-ink-3">
                  اختر المحافظة
                </option>
                {EGYPT_GOVERNORATES.map((gov) => (
                  <option key={gov} value={gov} className="bg-surface text-head">
                    {gov}
                  </option>
                ))}
              </select>
              {fieldErrors.governorate && (
                <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.governorate}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                العنوان التفصيلي
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className={`${inputBaseClass} ${
                  fieldErrors.address
                    ? 'border-crimson'
                    : 'border-line focus:border-crimson'
                }`}
                placeholder="مثال: شارع القصر العيني، المنيل"
              />
              {fieldErrors.address && (
                <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.address}</p>
              )}
            </div>

            <div>
              <label htmlFor="contactName" className="block text-sm font-medium text-ink mb-2">
                اسم مسؤول بنك الدم
              </label>
              <input
                id="contactName"
                type="text"
                name="contactName"
                autoComplete="name"
                value={formData.contactName}
                onChange={handleChange}
                className={`${inputBaseClass} ${
                  fieldErrors.contactName
                    ? 'border-crimson'
                    : 'border-line focus:border-crimson'
                }`}
                placeholder="مثال: د. هشام رمزي"
              />
              {fieldErrors.contactName && (
                <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.contactName}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-ink mb-2">
                كلمة مرور بوابة المستشفى
              </label>
              <input
                id="password"
                type="password"
                name="password"
                dir="ltr"
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                className={`${inputBaseClass} text-right ${
                  fieldErrors.password
                    ? 'border-crimson'
                    : 'border-line focus:border-crimson'
                }`}
                placeholder="8 أحرف على الأقل"
              />
              {fieldErrors.password ? (
                <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.password}</p>
              ) : (
                <p className="mt-1.5 text-xs text-ink-3">تدخل بها مع البريد الرسمي بعد موافقة الإدارة.</p>
              )}
            </div>
          </div>

          {/* منطقة رفع الملفات مع Drag & Drop ومعاينة الصورة */}
          <div>
            <label className="block text-sm font-medium text-ink mb-2">
              الخطاب الرسمي للتفويض (JPG / PNG / PDF)
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`mt-1 flex flex-col items-center justify-center px-5 py-6 border-2 border-dashed rounded-xl transition-colors cursor-pointer overflow-hidden ${
                isDragging
                  ? 'border-crimson bg-crimson-lt'
                  : fieldErrors.documentFile
                  ? 'border-crimson/80 bg-surface-2'
                  : 'border-line hover:border-crimson/70 bg-surface-2'
              }`}
            >
              {!formData.documentFile ? (
                <div className="space-y-2 text-center">
                  <div className="w-12 h-12 rounded-full bg-crimson-lt border border-crimson/30 text-crimson-ink flex items-center justify-center mx-auto">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.8"
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                      />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-crimson-ink">
                    اضغط لاختيار ملف أو اسحبه وأفلته هنا
                  </p>
                  <p className="text-xs text-ink-3">
                    JPG, PNG, WEBP أو PDF — الحد الأقصى 4 ميجابايت
                  </p>
                </div>
              ) : (
                <div className="w-full min-w-0 flex flex-col items-center gap-4">
                  {previewUrl ? (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsPreviewModalOpen(true);
                      }}
                      className="relative group max-w-full"
                      title="اضغط لتكبير الصورة"
                    >
                      <img
                        src={previewUrl}
                        alt="معاينة الخطاب الرسمي"
                        decoding="async"
                        className="max-h-60 w-auto max-w-full rounded-xl object-contain border border-line bg-surface-2 shadow-lg"
                      />
                      <span className="absolute bottom-2 left-2 px-2.5 py-1 text-[11px] font-medium bg-black/80 text-white rounded-md border border-white/20 opacity-90 group-hover:opacity-100">
                        اضغط للتكبير
                      </span>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-crimson-lt border border-crimson/40 text-crimson-ink flex items-center justify-center font-bold text-sm">
                      PDF
                    </div>
                  )}

                  <div className="w-full max-w-md min-w-0 text-center px-2">
                    <p
                      className="text-sm font-medium text-ink truncate"
                      title={formData.documentFile.name}
                    >
                      {formData.documentFile.name}
                    </p>
                    <p className="text-xs text-ink-3 mt-0.5">
                      {(formData.documentFile.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="px-3.5 py-1.5 text-xs font-medium bg-surface-2 text-ink border border-line rounded-lg hover:bg-line-2 transition-colors"
                    >
                      تغيير الملف
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="px-3.5 py-1.5 text-xs font-medium bg-crimson-lt text-crimson-ink border border-crimson/30 rounded-lg hover:brightness-95 transition-colors"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              )}
            </div>

            {fieldErrors.documentFile && (
              <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.documentFile}</p>
            )}
          </div>

          <div>
            <label className="flex items-start gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                name="terms"
                checked={formData.terms}
                onChange={handleChange}
                className="mt-0.5 size-4 shrink-0 accent-[var(--color-crimson)]"
              />
              <span>
                أوافق على{' '}
                <Link to="/terms" className="text-crimson-ink font-semibold underline">
                  شروط الاستخدام
                </Link>
                ، وأن رابط الحياة منصة للربط فقط والقرار الطبي للمستشفى.
              </span>
            </label>
            {fieldErrors.terms && (
              <p className="mt-1.5 text-xs text-crimson-ink">{fieldErrors.terms}</p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full md:w-auto px-8 py-3 bg-urgent shadow-urgent hover:brightness-110 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-crimson/60 transition-[filter] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>{submitStatusText || 'جاري الإرسال...'}</span>
                </>
              ) : (
                'تقديم طلب الانضمام'
              )}
            </button>
          </div>
        </form>
      </div>

      {/* نافذة تكبير الصورة */}
      {isPreviewModalOpen && previewUrl && (
        <div
          onClick={() => setIsPreviewModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setIsPreviewModalOpen(false)}
              className="absolute -top-10 left-0 px-3 py-1 text-sm bg-surface-2 text-head rounded-lg border border-line hover:bg-line-2"
            >
              إغلاق ✕
            </button>
            <img
              src={previewUrl}
              alt="معاينة كاملة للمستند"
              className="max-h-[85vh] w-auto rounded-xl border border-line shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}