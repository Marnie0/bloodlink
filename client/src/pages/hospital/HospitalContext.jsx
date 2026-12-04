import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  adjustBloodInventory,
  cancelHospitalBloodRequest,
  cancelHospitalDonation,
  confirmHospitalDonation,
  confirmHospitalPaper,
  createHospitalBloodRequest,
  dispenseBloodForRequest,
  fetchHospitalDashboard,
  rejectHospitalPaper,
  resetAllMockData,
  resetDemoPapers,
} from './hospitalApi';
import { HospitalContext } from './hospitalContextValue';

const sameId = (a, b) => String(a) === String(b);

/**
 * ملاحظة معمارية: يُفضّل وضع <HospitalProvider> حول مسارات لوحة المستشفى المحمية فقط
 * حتى لا يتم استدعاء GET /api/hospital/dashboard في الصفحات العامة قبل تسجيل الدخول.
 */
export function HospitalProvider({ children }) {
  const [hospital, setHospital] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [pendingPapers, setPendingPapers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadControllerRef = useRef(null);

  // الجلب الفعلي للبيانات: لا يستدعي أي setState بشكل متزامن (فقط بعد await)
  // عشان يتنادى من useEffect بدون ما يعمل cascading renders
  const fetchDashboard = useCallback(
    async ({ signal: externalSignal, simulateError = false, silent = false } = {}) => {
      // إلغاء أي طلب سابق قيد التنفيذ لمنع الـ Race Condition
      loadControllerRef.current?.abort();
      const controller = new AbortController();
      loadControllerRef.current = controller;

      const onExternalAbort = () => controller.abort();
      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort();
        } else {
          externalSignal.addEventListener('abort', onExternalAbort, { once: true });
        }
      }

      try {
        const data = await fetchHospitalDashboard({
          signal: controller.signal,
          simulateError,
        });

        if (loadControllerRef.current !== controller) return;

        setError('');
        setHospital(data.hospital);
        setInventory(data.inventory || []);
        setDonations(data.donations || []);
        setRequests(data.requests || []);
        setPendingPapers(data.pendingPapers || []);
      } catch (err) {
        if (err.name === 'AbortError' || loadControllerRef.current !== controller) return;
        if (!silent) {
          setError(err.message || 'تعذّر تحميل بيانات المستشفى.');
        }
      } finally {
        externalSignal?.removeEventListener('abort', onExternalAbort);
        if (loadControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [],
  );

  // إعادة التحميل من الواجهة: نظهر حالة التحميل أولاً ثم نجلب البيانات
  const loadAll = useCallback(
    (options = {}) => {
      if (!options.silent) {
        setLoading(true);
        setError('');
      }
      return fetchDashboard(options);
    },
    [fetchDashboard],
  );

  // أول تحميل: loading = true كقيمة ابتدائية، فمفيش حاجة نعملها قبل الجلب
  useEffect(() => {
    // جلب البيانات من الـ API عند أول تحميل: الـ setState بيحصل بعد await وليس بشكل متزامن
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboard();
    return () => {
      loadControllerRef.current?.abort();
    };
  }, [fetchDashboard]);

  const syncOnConflict = useCallback(
    async (err) => {
      if (err?.status === 409) {
        await loadAll({ silent: true });
      }
    },
    [loadAll],
  );

  // 1. تعديل المخزون بالـ delta (+1 / -1) والاعتماد على الرصيد الراجع من السيرفر
  const adjustBloodUnits = useCallback(
    async (bloodType, delta) => {
      try {
        const updated = await adjustBloodInventory(bloodType, delta);
        setInventory((prev) =>
          prev.map((row) =>
            row.bloodType === updated.bloodType
              ? { ...row, units: updated.units, updatedAt: updated.updatedAt ?? row.updatedAt }
              : row,
          ),
        );
        return updated;
      } catch (err) {
        await syncOnConflict(err);
        throw err;
      }
    },
    [syncOnConflict],
  );

  // 2. تأكيد تبرع وارد -> يضيف للمخزون فوراً بدون Refresh
  const confirmDonation = useCallback(
    async (donationId) => {
      try {
        const result = await confirmHospitalDonation(donationId);
        if (result?.donation) {
          setDonations((prev) =>
            prev.map((item) => (sameId(item.id, donationId) ? result.donation : item)),
          );
        }
        if (result?.inventoryItem) {
          setInventory((prev) =>
            prev.map((row) =>
              row.bloodType === result.inventoryItem.bloodType
                ? result.inventoryItem
                : row,
            ),
          );
        } else {
          await loadAll({ silent: true });
        }
        return result;
      } catch (err) {
        await syncOnConflict(err);
        throw err;
      }
    },
    [loadAll, syncOnConflict],
  );

  // 3. إلغاء تبرع وارد
  const cancelDonation = useCallback(
    async (donationId) => {
      try {
        const result = await cancelHospitalDonation(donationId);
        setDonations((prev) =>
          prev.map((item) =>
            sameId(item.id, donationId) ? { ...item, status: 'cancelled' } : item,
          ),
        );
        return result;
      } catch (err) {
        await syncOnConflict(err);
        throw err;
      }
    },
    [syncOnConflict],
  );

  // 4. إنشاء طلب دم جديد
  const createRequest = useCallback(async (payload) => {
    const created = await createHospitalBloodRequest(payload);
    setRequests((prev) => [created, ...prev]);
    return created;
  }, []);

  // 5. صرف أكياس (كامل أو جزئي) لصالح طلب قسم مع معالجة 409 Conflict
  const dispenseRequest = useCallback(
    async (requestId, unitsToDispense) => {
      try {
        const result = await dispenseBloodForRequest(requestId, unitsToDispense);
        if (result?.request) {
          setRequests((prev) =>
            prev.map((item) => (sameId(item.id, requestId) ? result.request : item)),
          );
        }
        if (result?.inventoryItem) {
          setInventory((prev) =>
            prev.map((row) =>
              row.bloodType === result.inventoryItem.bloodType
                ? result.inventoryItem
                : row,
            ),
          );
        } else {
          await loadAll({ silent: true });
        }
        return result;
      } catch (err) {
        await syncOnConflict(err);
        throw err;
      }
    },
    [loadAll, syncOnConflict],
  );

  // 6. إلغاء طلب قسم
  const cancelRequest = useCallback(
    async (requestId) => {
      try {
        const result = await cancelHospitalBloodRequest(requestId);
        setRequests((prev) =>
          prev.map((item) =>
            sameId(item.id, requestId)
              ? result?.request || { ...item, status: 'cancelled' }
              : item,
          ),
        );
        return result;
      } catch (err) {
        await syncOnConflict(err);
        throw err;
      }
    },
    [syncOnConflict],
  );

  // 7. تأكيد ورقة في HospitalPapersPage -> لو طلب دم يظهر فوراً في الداشبورد بدون Refresh
  const confirmPaper = useCallback(
    async (paperId) => {
      try {
        const result = await confirmHospitalPaper(paperId);
        setPendingPapers((prev) => prev.filter((item) => !sameId(item.id, paperId)));

        if (result?.addedRequest) {
          setRequests((prev) => {
            const exists = prev.some((r) => sameId(r.id, result.addedRequest.id));
            return exists ? prev : [result.addedRequest, ...prev];
          });
        }
        return result;
      } catch (err) {
        await syncOnConflict(err);
        throw err;
      }
    },
    [syncOnConflict],
  );

  // 8. رفض ورقة في HospitalPapersPage
  const rejectPaper = useCallback(
    async (paperId, reason = '') => {
      try {
        const result = await rejectHospitalPaper(paperId, reason);
        setPendingPapers((prev) => prev.filter((item) => !sameId(item.id, paperId)));
        return result;
      } catch (err) {
        await syncOnConflict(err);
        throw err;
      }
    },
    [syncOnConflict],
  );

  // 9. إعادة تحميل الأمثلة التجريبية للأوراق بدون تكرار
  const reloadDemoPapers = useCallback(async () => {
    const fresh = await resetDemoPapers();
    setPendingPapers(fresh || []);
    return fresh;
  }, []);

  // 10. إعادة ضبط كل البيانات التجريبية مع إلغاء أي تحميل جاري
  const resetDemoAll = useCallback(async () => {
    loadControllerRef.current?.abort();
    loadControllerRef.current = null;
    setError('');
    const data = await resetAllMockData();
    setHospital(data.hospital);
    setInventory(data.inventory || []);
    setDonations(data.donations || []);
    setRequests(data.requests || []);
    setPendingPapers(data.pendingPapers || []);
    setLoading(false);
    return data;
  }, []);

  const value = useMemo(
    () => ({
      hospital,
      inventory,
      donations,
      requests,
      pendingPapers,
      loading,
      error,
      loadAll,
      adjustBloodUnits,
      confirmDonation,
      cancelDonation,
      createRequest,
      dispenseRequest,
      cancelRequest,
      confirmPaper,
      rejectPaper,
      reloadDemoPapers,
      resetDemoAll,
    }),
    [
      hospital,
      inventory,
      donations,
      requests,
      pendingPapers,
      loading,
      error,
      loadAll,
      adjustBloodUnits,
      confirmDonation,
      cancelDonation,
      createRequest,
      dispenseRequest,
      cancelRequest,
      confirmPaper,
      rejectPaper,
      reloadDemoPapers,
      resetDemoAll,
    ],
  );

  return (
    <HospitalContext.Provider value={value}>{children}</HospitalContext.Provider>
  );
}
