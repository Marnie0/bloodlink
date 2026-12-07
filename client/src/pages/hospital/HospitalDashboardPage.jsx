import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpLeft,
  Check,
  CheckCircle2,
  Droplets,
  FileCheck2,
  Filter,
  HeartHandshake,
  Minus,
  Plus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import HospitalLayout from './components/HospitalLayout';
import Panel from '@/components/ui/Panel';
import BloodTypeChip from '@/components/ui/BloodTypeChip';
import Button from '@/components/ui/Button';
import Ltr from '@/components/ui/Ltr';
import HeaderChip from '@/components/ui/HeaderChip';
import TableSkeleton from '@/components/ui/TableSkeleton';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import {
  BLOOD_TYPES,
  INVENTORY_THRESHOLDS,
  formatPaperDate,
} from './hospitalData';
import { IS_MOCK_MODE } from './hospitalApi';
import { useHospital } from './useHospital';

const URGENCY_META = {
  critical: { label: 'طارئ جداً', badgeClass: 'bg-crimson-lt text-crimson-ink' },
  urgent: { label: 'عاجل', badgeClass: 'bg-info-lt text-info' },
  normal: { label: 'اعتيادي', badgeClass: 'bg-surface-2 text-ink-2 border border-line' },
};

const STATUS_META = {
  active: { label: 'نشط', badgeClass: 'bg-info-lt text-info' },
  fulfilled: { label: 'تم الصرف', badgeClass: 'bg-teal-lt text-teal-ink' },
  cancelled: { label: 'ملغي', badgeClass: 'bg-surface-2 text-ink-3 border border-line' },
};

const DONATION_STATUS_META = {
  pending: { label: 'بانتظار التأكيد', badgeClass: 'bg-info-lt text-info' },
  completed: { label: 'أُضيف للمخزون', badgeClass: 'bg-teal-lt text-teal-ink' },
  cancelled: { label: 'ملغي', badgeClass: 'bg-surface-2 text-ink-3 border border-line' },
};

const TOAST_STYLES = {
  ok: {
    border: 'border-r-teal-ink',
    iconBg: 'bg-teal-lt text-teal-ink',
    Icon: CheckCircle2,
  },
  warn: {
    border: 'border-r-crimson-ink',
    iconBg: 'bg-crimson-lt text-crimson-ink',
    Icon: AlertCircle,
  },
  info: {
    border: 'border-r-info',
    iconBg: 'bg-info-lt text-info',
    Icon: AlertTriangle,
  },
};

function getStockLevel(units) {
  if (units <= INVENTORY_THRESHOLDS.critical) {
    return {
      key: 'critical',
      label: 'حرج',
      badgeClass: 'bg-crimson-lt text-crimson-ink',
      barClass: 'bg-crimson-ink',
    };
  }
  if (units <= INVENTORY_THRESHOLDS.low) {
    return {
      key: 'low',
      label: 'منخفض',
      badgeClass: 'bg-info-lt text-info',
      barClass: 'bg-info',
    };
  }
  return {
    key: 'safe',
    label: 'آمن',
    badgeClass: 'bg-teal-lt text-teal-ink',
    barClass: 'bg-teal-ink',
  };
}

function getErrorMessage(err, fallback) {
  if (typeof err === 'string' && err.trim()) return err;
  if (err && typeof err.message === 'string' && err.message.trim()) {
    return err.message;
  }
  return fallback;
}

function addToSet(setter, key) {
  setter((prev) => {
    const next = new Set(prev);
    next.add(key);
    return next;
  });
}

function removeFromSet(setter, key) {
  setter((prev) => {
    if (!prev.has(key)) return prev;
    const next = new Set(prev);
    next.delete(key);
    return next;
  });
}

const INITIAL_NEW_REQUEST = {
  department: '',
  bloodType: 'O-',
  unitsRequired: 2,
  urgency: 'urgent',
  notes: '',
};

export default function HospitalDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const shouldSimulateError = IS_MOCK_MODE && searchParams.get('error') === '1';

  const {
    hospital,
    inventory = [],
    donations = [],
    requests = [],
    pendingPapers = [],
    loading,
    error,
    loadAll,
    adjustBloodUnits,
    confirmDonation,
    cancelDonation,
    createRequest,
    dispenseRequest,
    cancelRequest,
    resetDemoAll,
  } = useHospital();

  // إشعار عائم (Toast) مرئي دائماً مهما كان موضع التمرير
  const [toast, setToast] = useState(null); // { id, tone, title, text }

  // حالات التحميل المستقلة لكل عنصر لمنع الضغط المزدوج وتعارض التزامن
  const [savingBloodTypes, setSavingBloodTypes] = useState(() => new Set());
  const [busyDonationIds, setBusyDonationIds] = useState(() => new Set());
  const [updatingRequestIds, setUpdatingRequestIds] = useState(() => new Set());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // التأكيد الخفيف قبل الإلغاء (Inline Confirm)
  const [confirmCancelDonationId, setConfirmCancelDonationId] = useState(null);
  const [confirmCancelRequestId, setConfirmCancelRequestId] = useState(null);

  // الفلاتر
  const [statusFilter, setStatusFilter] = useState('all');
  const [bloodTypeFilter, setBloodTypeFilter] = useState('all');

  // نموذج إنشاء طلب دم جديد
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [newRequest, setNewRequest] = useState(INITIAL_NEW_REQUEST);
  const [formError, setFormError] = useState('');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  const showToast = useCallback((tone, title, text) => {
    setToast({ id: Date.now(), tone, title, text });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const prev = document.title;
    document.title = 'لوحة تحكم المستشفى · رابط الحياة';
    return () => {
      document.title = prev;
    };
  }, []);

  // تفعيل محاكاة الخطأ عبر ?error=1 في وضع المحاكاة فقط
  useEffect(() => {
    if (!shouldSimulateError) return undefined;
    const controller = new AbortController();

    // تأخير خطوة حتى لا يلغي التحميل الأول في الـ Provider طلب المحاكاة
    const timer = setTimeout(() => {
      loadAll({ signal: controller.signal, simulateError: true });
    }, 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [shouldSimulateError, loadAll]);

  const stockByType = useMemo(() => {
    const map = {};
    for (const item of inventory) {
      map[item.bloodType] = item.units;
    }
    return map;
  }, [inventory]);

  const stats = useMemo(() => {
    const totalUnits = inventory.reduce((sum, item) => sum + (item.units || 0), 0);
    const criticalTypes = inventory.filter(
      (item) => (item.units || 0) <= INVENTORY_THRESHOLDS.critical,
    ).length;
    const activeRequests = requests.filter((req) => req.status === 'active').length;
    const pendingDonations = donations.filter((d) => d.status === 'pending').length;

    return { totalUnits, criticalTypes, activeRequests, pendingDonations };
  }, [inventory, requests, donations]);

  const filteredRequests = useMemo(() => {
    const urgencyRank = { critical: 0, urgent: 1, normal: 2 };
    const statusRank = { active: 0, fulfilled: 1, cancelled: 2 };

    return requests
      .filter((req) => {
        const matchStatus = statusFilter === 'all' || req.status === statusFilter;
        const matchBlood = bloodTypeFilter === 'all' || req.bloodType === bloodTypeFilter;
        return matchStatus && matchBlood;
      })
      .sort((a, b) => {
        const statusDiff = (statusRank[a.status] ?? 3) - (statusRank[b.status] ?? 3);
        if (statusDiff !== 0) return statusDiff;
        return (urgencyRank[a.urgency] ?? 2) - (urgencyRank[b.urgency] ?? 2);
      });
  }, [requests, statusFilter, bloodTypeFilter]);

  async function handleRefresh() {
    if (isRefreshing) return;

    setIsRefreshing(true);
    setConfirmCancelDonationId(null);
    setConfirmCancelRequestId(null);
    try {
      await loadAll();
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast(
          'warn',
          'تعذّر تحديث البيانات',
          getErrorMessage(err, 'يرجى المحاولة مجدداً.'),
        );
      }
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleRetry() {
    if (shouldSimulateError) {
      setSearchParams({}, { replace: true });
    }
    await handleRefresh();
  }

  async function handleResetDemoData() {
    if (isResetting) return;

    setIsResetting(true);
    try {
      await resetDemoAll();
      setConfirmCancelDonationId(null);
      setConfirmCancelRequestId(null);
      showToast(
        'info',
        'تمت إعادة ضبط البيانات التجريبية',
        'عادت جميع الأرصدة والطلبات والأوراق لحالتها الافتراضية.',
      );
    } catch (err) {
      showToast(
        'warn',
        'تعذّرت إعادة الضبط',
        getErrorMessage(err, 'يرجى المحاولة مجدداً.'),
      );
    } finally {
      setIsResetting(false);
    }
  }

  // تعديل رصيد فصيلة يدوياً (+1 / -1) بتمرير delta مباشرة
  async function handleAdjustUnits(item, delta) {
    if (savingBloodTypes.has(item.bloodType)) return;
    if (item.units + delta < 0) return;

    addToSet(setSavingBloodTypes, item.bloodType);
    try {
      const updated = await adjustBloodUnits(item.bloodType, delta);
      const updatedUnits = updated?.units ?? item.units + delta;
      showToast(
        'ok',
        `تم تحديث مخزون فصيلة ${item.bloodType}`,
        `الرصيد الحالي أصبح ${updatedUnits} كيس دم.`,
      );
    } catch (err) {
      showToast(
        'warn',
        'تعذّر تحديث المخزون',
        getErrorMessage(err, 'حاول مجدداً بعد لحظات.'),
      );
    } finally {
      removeFromSet(setSavingBloodTypes, item.bloodType);
    }
  }

  // تأكيد تبرع وارد -> يضيف الأكياس تلقائياً للمخزون
  async function handleConfirmDonation(donation) {
    if (busyDonationIds.has(donation.id)) return;

    addToSet(setBusyDonationIds, donation.id);
    setConfirmCancelDonationId(null);
    try {
      const result = await confirmDonation(donation.id);
      const addedUnits = result?.addedUnits ?? donation.units;
      const newBalance = result?.inventoryItem?.units;
      showToast(
        'ok',
        `تم تأكيد التبرع (+${addedUnits} كيس ${donation.bloodType})`,
        `تم اعتماد تبرع ${donation.donorName}${
          typeof newBalance === 'number'
            ? ` — الرصيد بالمخزون الآن ${newBalance} كيس.`
            : '.'
        }`,
      );
    } catch (err) {
      showToast(
        'warn',
        'تعذّر تأكيد التبرع',
        getErrorMessage(err, 'يرجى المحاولة مرة أخرى.'),
      );
    } finally {
      removeFromSet(setBusyDonationIds, donation.id);
    }
  }

  // إلغاء تبرع وارد
  async function handleCancelDonation(donation) {
    if (busyDonationIds.has(donation.id)) return;

    addToSet(setBusyDonationIds, donation.id);
    try {
      await cancelDonation(donation.id);
      setConfirmCancelDonationId(null);
      showToast(
        'warn',
        'تم إلغاء سجل التبرع',
        `تم إلغاء التبرع ${donation.id} (${donation.donorName}) دون إضافة للمخزون.`,
      );
    } catch (err) {
      showToast(
        'warn',
        'تعذّر إلغاء التبرع',
        getErrorMessage(err, 'يرجى المحاولة مرة أخرى.'),
      );
    } finally {
      removeFromSet(setBusyDonationIds, donation.id);
    }
  }

  // إنشاء طلب دم جديد لقسم طبي
  async function handleCreateRequest(e) {
    e.preventDefault();
    if (isSubmittingRequest) return;
    setFormError('');

    if (newRequest.department.trim().length < 3) {
      setFormError('يرجى إدخال اسم القسم الطبي (3 أحرف على الأقل).');
      return;
    }

    const unitsNum = Number(newRequest.unitsRequired);
    if (!Number.isInteger(unitsNum) || unitsNum < 1 || unitsNum > 50) {
      setFormError('يرجى إدخال عدد أكياس صحيح بين 1 و 50.');
      return;
    }

    setIsSubmittingRequest(true);
    try {
      const created = await createRequest({
        department: newRequest.department.trim(),
        bloodType: newRequest.bloodType,
        unitsRequired: unitsNum,
        urgency: newRequest.urgency,
        notes: newRequest.notes.trim(),
      });

      setNewRequest(INITIAL_NEW_REQUEST);
      setIsFormOpen(false);
      setStatusFilter('all');
      setBloodTypeFilter('all');
      showToast(
        'ok',
        'تم نشر طلب الدم الجديد',
        `تم تسجيل ${created?.id ?? 'الطلب'} لـ ${created?.unitsRequired ?? unitsNum} أكياس من فصيلة ${created?.bloodType ?? newRequest.bloodType}.`,
      );
    } catch (err) {
      setFormError(getErrorMessage(err, 'تعذّر إنشاء الطلب، حاول مرة أخرى.'));
    } finally {
      setIsSubmittingRequest(false);
    }
  }

  // صرف أكياس (كامل أو جزئي) لصالح طلب قسم وخصمها من المخزون
  async function handleDispenseRequest(request, unitsToDispense) {
    if (updatingRequestIds.has(request.id)) return;

    const remainingBefore = Math.max(
      0,
      request.unitsRequired - (request.unitsCollected ?? 0),
    );
    if (remainingBefore <= 0) {
      showToast(
        'info',
        'الطلب مكتمل بالفعل',
        'تم توفير جميع الأكياس المطلوبة لهذا الطلب مسبقاً.',
      );
      return;
    }

    if (unitsToDispense <= 0) {
      showToast(
        'warn',
        `مخزون فصيلة ${request.bloodType} فارغ حالياً`,
        'يرجى تأكيد تبرع وارد أو تحديث رصيد الفصيلة بالمخزون قبل الصرف للقسم.',
      );
      return;
    }

    addToSet(setUpdatingRequestIds, request.id);
    setConfirmCancelRequestId(null);
    try {
      const result = await dispenseRequest(request.id, unitsToDispense);
      const dispensed = result?.dispensedUnits ?? unitsToDispense;
      const remainingStock = result?.inventoryItem?.units;
      const updatedReq = result?.request;
      const stillNeeded = Math.max(
        0,
        (updatedReq?.unitsRequired ?? request.unitsRequired) -
          (updatedReq?.unitsCollected ?? ((request.unitsCollected ?? 0) + dispensed)),
      );
      const isFulfilled = result?.isFulfilled ?? stillNeeded === 0;

      if (isFulfilled) {
        showToast(
          'ok',
          `تم صرف ${dispensed} كيس وإغلاق الطلب`,
          `تم استكمال طلب ${request.department} (${request.bloodType})${
            typeof remainingStock === 'number'
              ? ` — المتبقي بالمخزون: ${remainingStock} كيس.`
              : '.'
          }`,
        );
      } else {
        showToast(
          'info',
          `تم صرف ${dispensed} كيس بشكل جزئي`,
          `الطلب ما زال نشطاً ومتبقي ${stillNeeded} كيس من فصيلة ${request.bloodType} لاستكماله.`,
        );
      }
    } catch (err) {
      showToast(
        'warn',
        'تعذّر صرف الأكياس من المخزون',
        getErrorMessage(err, 'يرجى المحاولة مجدداً.'),
      );
    } finally {
      removeFromSet(setUpdatingRequestIds, request.id);
    }
  }

  // إلغاء طلب قسم
  async function handleCancelRequest(request) {
    if (updatingRequestIds.has(request.id)) return;

    addToSet(setUpdatingRequestIds, request.id);
    try {
      await cancelRequest(request.id);
      setConfirmCancelRequestId(null);
      showToast(
        'warn',
        'تم إلغاء طلب الدم',
        `تم إلغاء المرجع ${request.id} (${request.department}) دون خصم أي أكياس من المخزون.`,
      );
    } catch (err) {
      showToast(
        'warn',
        'تعذّر إلغاء الطلب',
        getErrorMessage(err, 'يرجى المحاولة مجدداً.'),
      );
    } finally {
      removeFromSet(setUpdatingRequestIds, request.id);
    }
  }

  const toastStyle = toast ? (TOAST_STYLES[toast.tone] ?? TOAST_STYLES.info) : null;
  const hasActiveFilters = statusFilter !== 'all' || bloodTypeFilter !== 'all';
  const errorMessage = getErrorMessage(error, 'حدث خطأ غير متوقع أثناء الاتصال بالخادم.');
  const targetCapacity = INVENTORY_THRESHOLDS.targetCapacity || 1;

  return (
    <HospitalLayout
      hospital={hospital}
      breadcrumbs={[
        { label: 'الرئيسية', to: '/' },
        { label: 'بوابة المستشفى' },
      ]}
      title="لوحة تحكم بنك الدم"
      subtitle={
        hospital
          ? `${hospital.name} · ${hospital.area} — متابعة مخزون الفصائل والتبرعات الواردة وطلبات الأقسام.`
          : 'متابعة مخزون الفصائل والتبرعات الواردة وطلبات الأقسام.'
      }
      pendingCount={pendingPapers.length}
      chips={
        <HeaderChip>
          <Activity className="size-3.5" aria-hidden="true" />
          <span>
            <Ltr bold>{stats.activeRequests}</Ltr> طلبات نشطة
          </span>
        </HeaderChip>
      }
    >
      {/* إشعار عائم ثابت (Toast) مرئي دائماً مهما كان موضع التمرير */}
      {toast && toastStyle && (
        <div
          role="status"
          aria-live="polite"
          className={`border-line bg-surface fixed right-4 bottom-4 left-4 z-50 flex items-start gap-3 rounded-2xl border border-r-4 p-3.5 shadow-lg md:right-auto md:w-[25rem] ${toastStyle.border}`}
        >
          <span
            className={`mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-xl ${toastStyle.iconBg}`}
          >
            <toastStyle.Icon className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-head text-head text-[0.84rem] font-bold">{toast.title}</p>
            <p className="text-ink-2 mt-0.5 text-[0.76rem] leading-relaxed">{toast.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="إغلاق الإشعار"
            className="text-ink-3 hover:bg-surface-2 hover:text-ink inline-flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {loading && (
        <Panel title="جارٍ تحميل بيانات المستشفى">
          <TableSkeleton label="جارٍ جلب المخزون والتبرعات وطلبات الدم…" />
        </Panel>
      )}

      {!loading && error && (
        <Panel title="تعذّر تحميل لوحة التحكم">
          <ErrorState title="تعذّر الاتصال بخادم المستشفى" onRetry={handleRetry}>
            {errorMessage} تأكد من اتصالك بالشبكة ثم أعد المحاولة.
          </ErrorState>
        </Panel>
      )}

      {!loading && !error && (
        <div className="space-y-5">
          {/* 1. بطاقات المؤشرات السريعة (KPIs) */}
          <section
            aria-label="ملخص حالة بنك الدم"
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="border-line bg-surface rounded-2xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-2 text-[0.8rem] font-semibold">
                  إجمالي الأكياس المتاحة
                </span>
                <span className="bg-teal-lt text-teal-ink inline-flex size-8 items-center justify-center rounded-xl">
                  <Droplets className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-head text-head mt-2 text-2xl font-bold">
                <Ltr bold>{stats.totalUnits}</Ltr>
              </p>
              <span className="text-ink-3 text-tiny">يتحدّث تلقائياً مع التبرع والصرف</span>
            </div>

            <div className="border-line bg-surface rounded-2xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-2 text-[0.8rem] font-semibold">
                  فصائل بمخزون حرج
                </span>
                <span className="bg-crimson-lt text-crimson-ink inline-flex size-8 items-center justify-center rounded-xl">
                  <AlertTriangle className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-head text-crimson-ink mt-2 text-2xl font-bold">
                <Ltr bold>{stats.criticalTypes}</Ltr>
              </p>
              <span className="text-ink-3 text-tiny">
                أقل من أو يساوي {INVENTORY_THRESHOLDS.critical} أكياس
              </span>
            </div>

            <div className="border-line bg-surface rounded-2xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-2 text-[0.8rem] font-semibold">
                  تبرعات بانتظار التأكيد
                </span>
                <span className="bg-info-lt text-info inline-flex size-8 items-center justify-center rounded-xl">
                  <HeartHandshake className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-head text-head mt-2 text-2xl font-bold">
                <Ltr bold>{stats.pendingDonations}</Ltr>
              </p>
              <span className="text-ink-3 text-tiny">تُضاف للمخزون فور تأكيدها</span>
            </div>

            <Link
              to="/hospital/papers"
              className="border-line bg-surface hover:border-line-2 hover:bg-surface-2 group block rounded-2xl border p-4 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-2 text-[0.8rem] font-semibold">
                  أوراق بانتظار التأكيد
                </span>
                <span className="bg-teal-lt text-teal-ink inline-flex size-8 items-center justify-center rounded-xl">
                  <FileCheck2 className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-head text-head mt-2 text-2xl font-bold">
                <Ltr bold>{pendingPapers.length}</Ltr>
              </p>
              <span className="text-teal-ink text-tiny inline-flex items-center gap-1 font-semibold">
                <span>فتح قائمة المراجعة</span>
                <ArrowUpLeft className="size-3.5" aria-hidden="true" />
              </span>
            </Link>
          </section>

          {/* 2. لوحة مخزون فصائل الدم (الـ 8 فصائل) */}
          <Panel
            title="مخزون بنك الدم حسب الفصيلة"
            meta={
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-tiny text-ink-3">
                  يتزامن تلقائياً مع التبرعات وصرف الأقسام
                </span>
                {IS_MOCK_MODE && (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={RotateCcw}
                    disabled={isResetting}
                    onClick={handleResetDemoData}
                  >
                    {isResetting ? 'جارٍ الإعادة…' : 'إعادة ضبط التجربة'}
                  </Button>
                )}
              </div>
            }
          >
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
              {inventory.map((item) => {
                const level = getStockLevel(item.units);
                const percent = Math.max(
                  0,
                  Math.min(100, Math.round((item.units / targetCapacity) * 100)),
                );
                const isSaving = savingBloodTypes.has(item.bloodType);

                return (
                  <div
                    key={item.bloodType}
                    className="border-line bg-surface-2 rounded-xl border p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <BloodTypeChip type={item.bloodType} />
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ${level.badgeClass}`}
                      >
                        {level.label}
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between">
                      <div>
                        <span className="font-head text-head text-xl font-bold">
                          <Ltr bold>{item.units}</Ltr>
                        </span>
                        <span className="text-ink-3 mr-1 text-[0.76rem]">كيس</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAdjustUnits(item, -1)}
                          disabled={isSaving || item.units <= 0}
                          aria-label={`إنقاص مخزون فصيلة ${item.bloodType}`}
                          className="border-line bg-surface text-ink hover:bg-crimson-lt hover:text-crimson-ink inline-flex size-7 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustUnits(item, 1)}
                          disabled={isSaving}
                          aria-label={`زيادة مخزون فصيلة ${item.bloodType}`}
                          className="border-line bg-surface text-ink hover:bg-teal-lt hover:text-teal-ink inline-flex size-7 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="bg-line/60 mt-3 h-1.5 w-full overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full transition-[width] duration-200 ${level.barClass}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          {/* 3. لوحة التبرعات الواردة لبنك الدم */}
          <Panel
            title="التبرعات الواردة لبنك الدم"
            meta={
              <span className="text-tiny text-ink-3">
                تأكيد التبرع يضيف الأكياس تلقائياً إلى رصيد الفصيلة بالمخزون
              </span>
            }
          >
            {donations.length === 0 ? (
              <EmptyState
                icon={HeartHandshake}
                tone="teal"
                title="لا توجد تبرعات مسجلة حالياً"
              >
                ستظهر هنا طلبات التبرع الواردة للمستشفى لتأكيد إتمامها وإضافتها للمخزون.
              </EmptyState>
            ) : (
              <>
                {/* جدول الديسكتوب */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-[0.84rem]">
                    <caption className="sr-only">
                      التبرعات الواردة لبنك الدم وحالة إضافتها للمخزون
                    </caption>
                    <thead>
                      <tr className="bg-navy text-tiny text-right font-semibold text-white">
                        <th scope="col" className="px-4 py-3">
                          المرجع
                        </th>
                        <th scope="col" className="px-4 py-3">
                          اسم المتبرع
                        </th>
                        <th scope="col" className="px-4 py-3">
                          الفصيلة
                        </th>
                        <th scope="col" className="px-4 py-3">
                          الكمية
                        </th>
                        <th scope="col" className="px-4 py-3">
                          التاريخ
                        </th>
                        <th scope="col" className="px-4 py-3">
                          الحالة
                        </th>
                        <th scope="col" className="px-4 py-3">
                          الإجراء
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {donations.map((donation) => {
                        const statusMeta =
                          DONATION_STATUS_META[donation.status] ??
                          DONATION_STATUS_META.pending;
                        const isBusy = busyDonationIds.has(donation.id);
                        const isConfirmingCancel = confirmCancelDonationId === donation.id;

                        return (
                          <tr
                            key={donation.id}
                            className="border-line-2 even:bg-surface-2 hover:bg-teal-lt/40 border-b transition-colors last:border-b-0"
                          >
                            <td className="px-4 py-3.5 align-middle">
                              <span className="text-head font-mono text-[0.82rem]">
                                <Ltr bold>{donation.id}</Ltr>
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <b className="text-ink font-semibold">{donation.donorName}</b>
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <BloodTypeChip type={donation.bloodType} />
                            </td>
                            <td className="text-ink px-4 py-3.5 align-middle font-semibold">
                              +<Ltr bold>{donation.units}</Ltr> كيس
                            </td>
                            <td className="text-ink-2 px-4 py-3.5 align-middle text-[0.8rem]">
                              {formatPaperDate(donation.donationDate)}
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              {donation.status !== 'pending' ? (
                                <span className="text-ink-3 text-[0.76rem]">مغلق</span>
                              ) : isConfirmingCancel ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-crimson-ink text-[0.74rem] font-semibold">
                                    تأكيد الإلغاء؟
                                  </span>
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => handleCancelDonation(donation)}
                                  >
                                    نعم
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => setConfirmCancelDonationId(null)}
                                  >
                                    تراجع
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={Check}
                                    disabled={isBusy}
                                    onClick={() => handleConfirmDonation(donation)}
                                  >
                                    تأكيد التبرع (+{donation.units})
                                  </Button>
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    icon={X}
                                    disabled={isBusy}
                                    onClick={() => setConfirmCancelDonationId(donation.id)}
                                  >
                                    إلغاء
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* كروت الموبايل للتبرعات */}
                <div className="grid gap-3 p-3.5 md:hidden">
                  {donations.map((donation) => {
                    const statusMeta =
                      DONATION_STATUS_META[donation.status] ??
                      DONATION_STATUS_META.pending;
                    const isBusy = busyDonationIds.has(donation.id);
                    const isConfirmingCancel = confirmCancelDonationId === donation.id;

                    return (
                      <article
                        key={donation.id}
                        className="border-line bg-surface-2 rounded-xl border p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-head font-mono text-[0.8rem]">
                              <Ltr bold>{donation.id}</Ltr>
                            </span>
                            <h3 className="font-head text-ink mt-0.5 text-[0.95rem] font-bold">
                              {donation.donorName}
                            </h3>
                          </div>
                          <BloodTypeChip type={donation.bloodType} />
                        </div>

                        <div className="text-ink-2 mt-2 flex flex-wrap items-center gap-2 text-[0.74rem]">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span>
                            · +<Ltr bold>{donation.units}</Ltr> كيس
                          </span>
                          <span>· {formatPaperDate(donation.donationDate)}</span>
                        </div>

                        {donation.status === 'pending' &&
                          (isConfirmingCancel ? (
                            <div className="bg-crimson-lt/50 border-crimson/30 mt-3 grid gap-2 rounded-xl border p-2.5">
                              <span className="text-crimson-ink text-[0.75rem] font-semibold">
                                تأكيد إلغاء سجل التبرع؟
                              </span>
                              <div className="grid grid-cols-2 gap-2">
                                <Button
                                  variant="danger"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => handleCancelDonation(donation)}
                                >
                                  نعم، إلغاء
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => setConfirmCancelDonationId(null)}
                                >
                                  تراجع
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 grid grid-cols-2 gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={Check}
                                disabled={isBusy}
                                onClick={() => handleConfirmDonation(donation)}
                              >
                                تأكيد (+{donation.units})
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={X}
                                disabled={isBusy}
                                onClick={() => setConfirmCancelDonationId(donation.id)}
                              >
                                إلغاء
                              </Button>
                            </div>
                          ))}
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </Panel>

          {/* 4. لوحة طلبات الأقسام الطبية (صرف كامل / جزئي + إظهار الرصيد المتاح) */}
          <Panel
            title="طلبات الدم للأقسام الطبية"
            meta={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={isFormOpen ? 'outline' : 'primary'}
                  size="sm"
                  icon={isFormOpen ? X : PlusCircle}
                  onClick={() => {
                    setIsFormOpen((prev) => !prev);
                    setFormError('');
                  }}
                >
                  {isFormOpen ? 'إغلاق النموذج' : 'طلب دم جديد'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={RefreshCw}
                  disabled={isRefreshing}
                  onClick={handleRefresh}
                >
                  {isRefreshing ? 'جارٍ التحديث…' : 'تحديث'}
                </Button>
              </div>
            }
          >
            {/* نموذج إنشاء طلب دم جديد */}
            {isFormOpen && (
              <form
                onSubmit={handleCreateRequest}
                noValidate
                className="border-line bg-surface-2 border-b p-4"
              >
                <h3 className="font-head text-head mb-3 text-[0.92rem] font-bold">
                  إصدار طلب دم جديد لقسم طبي
                </h3>

                {formError && (
                  <div className="bg-crimson-lt text-crimson-ink border-crimson/30 mb-3 rounded-xl border px-3 py-2 text-[0.8rem] font-medium">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                  <label className="text-ink-2 text-[0.78rem] font-semibold">
                    القسم الطبي
                    <input
                      type="text"
                      value={newRequest.department}
                      onChange={(e) =>
                        setNewRequest((prev) => ({ ...prev, department: e.target.value }))
                      }
                      placeholder="مثال: وحدة الرعاية المركزة"
                      className="border-line bg-surface text-ink mt-1 block w-full rounded-lg border px-3 py-2 text-[0.82rem] font-normal"
                    />
                  </label>

                  <label className="text-ink-2 text-[0.78rem] font-semibold">
                    الفصيلة المطلوبة
                    <select
                      value={newRequest.bloodType}
                      onChange={(e) =>
                        setNewRequest((prev) => ({ ...prev, bloodType: e.target.value }))
                      }
                      className="border-line bg-surface text-ink mt-1 block w-full rounded-lg border px-3 py-2 text-[0.82rem] font-normal"
                    >
                      {BLOOD_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type} (متاح: {stockByType[type] ?? 0})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-ink-2 text-[0.78rem] font-semibold">
                    عدد الأكياس
                    <input
                      type="number"
                      min="1"
                      max="50"
                      step="1"
                      value={newRequest.unitsRequired}
                      onChange={(e) =>
                        setNewRequest((prev) => ({
                          ...prev,
                          unitsRequired: e.target.value,
                        }))
                      }
                      className="border-line bg-surface text-ink mt-1 block w-full rounded-lg border px-3 py-2 text-[0.82rem] font-normal"
                    />
                  </label>

                  <label className="text-ink-2 text-[0.78rem] font-semibold">
                    درجة الاستعجال
                    <select
                      value={newRequest.urgency}
                      onChange={(e) =>
                        setNewRequest((prev) => ({ ...prev, urgency: e.target.value }))
                      }
                      className="border-line bg-surface text-ink mt-1 block w-full rounded-lg border px-3 py-2 text-[0.82rem] font-normal"
                    >
                      <option value="critical">طارئ جداً</option>
                      <option value="urgent">عاجل</option>
                      <option value="normal">اعتيادي</option>
                    </select>
                  </label>
                </div>

                <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end">
                  <label className="text-ink-2 flex-1 text-[0.78rem] font-semibold">
                    ملاحظات (اختياري)
                    <input
                      type="text"
                      value={newRequest.notes}
                      onChange={(e) =>
                        setNewRequest((prev) => ({ ...prev, notes: e.target.value }))
                      }
                      placeholder="مثال: رقم الغرفة أو تفاصيل إضافية لبنك الدم"
                      className="border-line bg-surface text-ink mt-1 block w-full rounded-lg border px-3 py-2 text-[0.82rem] font-normal"
                    />
                  </label>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={isSubmittingRequest}
                  >
                    {isSubmittingRequest ? 'جارٍ النشر…' : 'نشر الطلب الآن'}
                  </Button>
                </div>
              </form>
            )}

            {/* شريط الفلاتر */}
            <div className="border-line-2 flex flex-wrap items-center gap-2.5 border-b px-4 py-3">
              <span className="text-ink-3 inline-flex items-center gap-1 text-[0.78rem] font-semibold">
                <Filter className="size-3.5" aria-hidden="true" />
                تصفية:
              </span>

              <select
                aria-label="تصفية حسب حالة الطلب"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border-line bg-surface text-ink rounded-lg border px-2.5 py-1.5 text-[0.78rem]"
              >
                <option value="all">كل الحالات</option>
                <option value="active">نشط فقط</option>
                <option value="fulfilled">تم الصرف</option>
                <option value="cancelled">ملغي</option>
              </select>

              <select
                aria-label="تصفية حسب فصيلة الدم"
                value={bloodTypeFilter}
                onChange={(e) => setBloodTypeFilter(e.target.value)}
                className="border-line bg-surface text-ink rounded-lg border px-2.5 py-1.5 text-[0.78rem]"
              >
                <option value="all">كل الفصائل</option>
                {BLOOD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    فصيلة {type}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    setBloodTypeFilter('all');
                  }}
                  className="text-crimson-ink text-[0.76rem] font-semibold hover:underline"
                >
                  إعادة ضبط الفلاتر
                </button>
              )}
            </div>

            {filteredRequests.length === 0 ? (
              <EmptyState
                icon={Droplets}
                tone="teal"
                title={
                  hasActiveFilters
                    ? 'لا توجد طلبات مطابقة للتصفية الحالية'
                    : 'لا توجد طلبات دم مسجلة حالياً'
                }
                actions={
                  hasActiveFilters ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setStatusFilter('all');
                        setBloodTypeFilter('all');
                      }}
                    >
                      عرض جميع الطلبات
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      icon={PlusCircle}
                      onClick={() => {
                        setIsFormOpen(true);
                        setFormError('');
                      }}
                    >
                      طلب دم جديد
                    </Button>
                  )
                }
              >
                {hasActiveFilters
                  ? 'يمكنك تغيير خيارات التصفية أو إصدار طلب دم جديد من الزر بالأعلى.'
                  : 'يمكنك إصدار أول طلب دم لقسم طبي باستخدام الزر أدناه.'}
              </EmptyState>
            ) : (
              <>
                {/* عرض الجدول للديسكتوب */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-[0.84rem]">
                    <caption className="sr-only">
                      طلبات الدم للأقسام الطبية وحالة صرفها من المخزون
                    </caption>
                    <thead>
                      <tr className="bg-navy text-tiny text-right font-semibold text-white">
                        <th scope="col" className="px-4 py-3">
                          المرجع
                        </th>
                        <th scope="col" className="px-4 py-3">
                          القسم والملاحظات
                        </th>
                        <th scope="col" className="px-4 py-3">
                          الفصيلة
                        </th>
                        <th scope="col" className="px-4 py-3">
                          المصروف / المتاح
                        </th>
                        <th scope="col" className="px-4 py-3">
                          الأولوية والحالة
                        </th>
                        <th scope="col" className="px-4 py-3">
                          التاريخ
                        </th>
                        <th scope="col" className="px-4 py-3">
                          صرف من المخزون
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRequests.map((req) => {
                        const urgency = URGENCY_META[req.urgency] ?? URGENCY_META.normal;
                        const status = STATUS_META[req.status] ?? STATUS_META.active;
                        const isBusy = updatingRequestIds.has(req.id);
                        const isConfirmingCancel = confirmCancelRequestId === req.id;

                        const unitsCollected = req.unitsCollected ?? 0;
                        const remaining = Math.max(0, req.unitsRequired - unitsCollected);
                        const available = stockByType[req.bloodType] ?? 0;
                        const canFulfillAll = remaining > 0 && available >= remaining;
                        const canPartialDispense =
                          remaining > 0 && available > 0 && available < remaining;
                        const unitsToDispense = Math.min(available, remaining);

                        return (
                          <tr
                            key={req.id}
                            className="border-line-2 even:bg-surface-2 hover:bg-teal-lt/40 border-b transition-colors last:border-b-0"
                          >
                            <td className="px-4 py-3.5 align-middle">
                              <span className="text-head font-mono text-[0.82rem]">
                                <Ltr bold>{req.id}</Ltr>
                              </span>
                            </td>

                            <td className="px-4 py-3.5 align-middle">
                              <b className="text-ink block font-semibold">{req.department}</b>
                              {req.notes && (
                                <span className="text-ink-3 text-[0.74rem]">{req.notes}</span>
                              )}
                            </td>

                            <td className="px-4 py-3.5 align-middle">
                              <BloodTypeChip type={req.bloodType} />
                            </td>

                            <td className="px-4 py-3.5 align-middle">
                              <span className="text-ink block font-semibold">
                                <Ltr bold>
                                  {unitsCollected} / {req.unitsRequired}
                                </Ltr>
                              </span>
                              {req.status === 'active' && remaining > 0 && (
                                <span
                                  className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold ${
                                    canFulfillAll
                                      ? 'bg-teal-lt text-teal-ink'
                                      : canPartialDispense
                                        ? 'bg-info-lt text-info'
                                        : 'bg-crimson-lt text-crimson-ink'
                                  }`}
                                >
                                  المتاح الآن: {available} كيس
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3.5 align-middle">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ${urgency.badgeClass}`}
                                >
                                  {urgency.label}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ${status.badgeClass}`}
                                >
                                  {status.label}
                                </span>
                              </div>
                            </td>

                            <td className="text-ink-2 px-4 py-3.5 align-middle text-[0.8rem]">
                              {formatPaperDate(req.createdAt)}
                            </td>

                            <td className="px-4 py-3.5 align-middle">
                              {req.status !== 'active' ? (
                                <span className="text-ink-3 text-[0.76rem]">مغلق</span>
                              ) : isConfirmingCancel ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-crimson-ink text-[0.74rem] font-semibold">
                                    تأكيد الإلغاء؟
                                  </span>
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => handleCancelRequest(req)}
                                  >
                                    نعم
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => setConfirmCancelRequestId(null)}
                                  >
                                    تراجع
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Button
                                    variant={
                                      canFulfillAll
                                        ? 'secondary'
                                        : canPartialDispense
                                          ? 'primary'
                                          : 'outline'
                                    }
                                    size="sm"
                                    icon={unitsToDispense > 0 ? Check : AlertCircle}
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleDispenseRequest(req, unitsToDispense)
                                    }
                                  >
                                    {canFulfillAll
                                      ? `توفير (-${remaining})`
                                      : canPartialDispense
                                        ? `صرف المتاح (-${available})`
                                        : 'المخزون فارغ'}
                                  </Button>
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    icon={X}
                                    disabled={isBusy}
                                    onClick={() => setConfirmCancelRequestId(req.id)}
                                  >
                                    إلغاء
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* عرض الكروت للموبايل */}
                <div className="grid gap-3 p-3.5 md:hidden">
                  {filteredRequests.map((req) => {
                    const urgency = URGENCY_META[req.urgency] ?? URGENCY_META.normal;
                    const status = STATUS_META[req.status] ?? STATUS_META.active;
                    const isBusy = updatingRequestIds.has(req.id);
                    const isConfirmingCancel = confirmCancelRequestId === req.id;

                    const unitsCollected = req.unitsCollected ?? 0;
                    const remaining = Math.max(0, req.unitsRequired - unitsCollected);
                    const available = stockByType[req.bloodType] ?? 0;
                    const canFulfillAll = remaining > 0 && available >= remaining;
                    const canPartialDispense =
                      remaining > 0 && available > 0 && available < remaining;
                    const unitsToDispense = Math.min(available, remaining);

                    return (
                      <article
                        key={req.id}
                        className="border-line bg-surface-2 rounded-xl border p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-head font-mono text-[0.8rem]">
                              <Ltr bold>{req.id}</Ltr>
                            </span>
                            <h3 className="font-head text-ink mt-0.5 text-[0.95rem] font-bold">
                              {req.department}
                            </h3>
                          </div>
                          <BloodTypeChip type={req.bloodType} />
                        </div>

                        {req.notes && (
                          <p className="text-ink-3 mt-1 text-[0.76rem]">{req.notes}</p>
                        )}

                        <div className="text-ink-2 mt-2.5 flex flex-wrap items-center gap-2 text-[0.74rem]">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${urgency.badgeClass}`}
                          >
                            {urgency.label}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${status.badgeClass}`}
                          >
                            {status.label}
                          </span>
                          <span>
                            · المصروف:{' '}
                            <Ltr bold>
                              {unitsCollected}/{req.unitsRequired}
                            </Ltr>
                          </span>
                          {req.status === 'active' && remaining > 0 && (
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold ${
                                canFulfillAll
                                  ? 'bg-teal-lt text-teal-ink'
                                  : canPartialDispense
                                    ? 'bg-info-lt text-info'
                                    : 'bg-crimson-lt text-crimson-ink'
                              }`}
                            >
                              المتاح: {available} كيس
                            </span>
                          )}
                        </div>

                        {req.status === 'active' &&
                          (isConfirmingCancel ? (
                            <div className="bg-crimson-lt/50 border-crimson/30 mt-3 grid gap-2 rounded-xl border p-2.5">
                              <span className="text-crimson-ink text-[0.75rem] font-semibold">
                                تأكيد إلغاء طلب القسم؟
                              </span>
                              <div className="grid grid-cols-2 gap-2">
                                <Button
                                  variant="danger"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => handleCancelRequest(req)}
                                >
                                  نعم، إلغاء
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => setConfirmCancelRequestId(null)}
                                >
                                  تراجع
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 grid grid-cols-2 gap-2">
                              <Button
                                variant={
                                  canFulfillAll
                                    ? 'secondary'
                                    : canPartialDispense
                                      ? 'primary'
                                      : 'outline'
                                }
                                size="sm"
                                icon={unitsToDispense > 0 ? Check : AlertCircle}
                                disabled={isBusy}
                                onClick={() =>
                                  handleDispenseRequest(req, unitsToDispense)
                                }
                              >
                                {canFulfillAll
                                  ? `توفير (-${remaining})`
                                  : canPartialDispense
                                    ? `صرف المتاح (-${available})`
                                    : 'المخزون فارغ'}
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={X}
                                disabled={isBusy}
                                onClick={() => setConfirmCancelRequestId(req.id)}
                              >
                                إلغاء
                              </Button>
                            </div>
                          ))}
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </Panel>
        </div>
      )}
    </HospitalLayout>
  );
}