/*  الـ Provider بتاع صفحات المتبرع التلاتة: بيجيب الداتا من الـ backend ويوزعها على الصفحات بالـ Context.
    الدوال اللي بتكلم الـ backend موجودة في donorApi.js.
    donorData.js لسه موجود كمرجع لشكل البيانات، بس مبقاش بيتستخدم خالص. */
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { DonorContext } from "./DonorContext";
import {
  askForManualReview,
  changeAvailability,
  getDonationHistory,
  getDonorProfile,
  getHospitals,
  getNearbyRequests,
  uploadCertificate,
} from "./donorApi";

export default function DonorProvider({ children }) {
  // مين عامل login؟ مش هنكلم /api/donor غير لو هو متبرع
  const { user, loading: authLoading, invalidateSession } = useAuth();
  const isDonor = !authLoading && Boolean(user?.roles?.includes("donor"));
  // حساب مش متبرع (صاحب طلب بس مثلاً): الصفحات تعرض رسالة الخطأ بدل "جارٍ التحميل" على طول
  const notDonor = !authLoading && !isDonor;

  //  (أ) بيانات المتبرع (كارت المتبرع + مفتاح الاستقبال)
  const [donor, setDonor] = useState(null);
  const [profileReloadCount, setProfileReloadCount] = useState(0);
  const [isSavingAvailability, setIsSavingAvailability] = useState(false);

  //  (ب) الطلبات القريبة (صفحة الطلبات + العداد اللي في قايمة حسابي)
  const [requests, setRequests] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [allRequestsCount, setAllRequestsCount] = useState(null);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [requestsReloadCount, setRequestsReloadCount] = useState(0);

  //  (ج) المستشفيات (القايمة المنسدلة في صفحة الشهادة)
  const [hospitals, setHospitals] = useState([]);
  const [hospitalsError, setHospitalsError] = useState(false);

  //  (د) سجل التبرعات
  const [donations, setDonations] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);
  const [historyReloadCount, setHistoryReloadCount] = useState(0);

  // بيانات المتبرع: أول ما نتأكد إنه متبرع، وتاني بعد رفع شهادة أو طلب مراجعة (عشان علامة الثقة تتحدث)
  useEffect(() => {
    if (!isDonor) return;
    getDonorProfile()
      .then(setDonor)
      .catch((error) => {
        // 401 = الجلسة خلصت: نمسح المستخدم، و ProtectedRoute يوديه صفحة الدخول
        if (error.status === 401) invalidateSession();
      });
  }, [isDonor, profileReloadCount, invalidateSession]);

  // المستشفيات: مرة واحدة
  useEffect(() => {
    if (!isDonor) return;
    getHospitals()
      .then(setHospitals)
      .catch(() => setHospitalsError(true));
  }, [isDonor]);

  // الطلبات: بتتحمل أول مرة، وكل ما الفلتر يتغير، وكل ما يدوس "إعادة المحاولة".
  useEffect(() => {
    if (!isDonor) return;
    let isCancelled = false; // لو الفلتر اتغير قبل ما الرد يوصل، نتجاهل الرد القديم

    getNearbyRequests(selectedFilter)
      .then((requestsList) => {
        if (isCancelled) return;
        setRequests(requestsList);
        setLastUpdate(new Date());
        setRequestsLoading(false);
        if (selectedFilter === "all") setAllRequestsCount(requestsList.length);
      })
      .catch((error) => {
        if (isCancelled) return;
        if (error.status === 401) invalidateSession();
        setRequestsError(true);
        setRequestsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [isDonor, selectedFilter, requestsReloadCount, invalidateSession]);

  // السجل: أول مرة، وكل ما يدوس "إعادة المحاولة"
  useEffect(() => {
    if (!isDonor) return;
    getDonationHistory()
      .then((donationsList) => {
        setDonations(donationsList);
        setHistoryLoading(false);
      })
      .catch(() => {
        setHistoryError(true);
        setHistoryLoading(false);
      });
  }, [isDonor, historyReloadCount]);

  //  الأفعال (Actions) اللي الصفحات بتناديها

  // مفتاح "متاح لاستقبال الطلبات": بنغير الشاشة فوراً، ولو الـ backend رفض بنرجع المفتاح زي ما كان.
  // وطول ما فيه طلب شغال بنتجاهل أي ضغطة تانية، عشان الطلبات ماتوصلش بترتيب غلط
  async function toggleAvailability(newValue) {
    if (!donor || isSavingAvailability) return;
    const oldValue = donor.available;
    setIsSavingAvailability(true);
    setDonor({ ...donor, available: newValue });
    try {
      const result = await changeAvailability(newValue);
      setDonor((current) => ({ ...current, available: result.available }));
    } catch (error) {
      if (error.status === 401) invalidateSession();
      setDonor((current) => ({ ...current, available: oldValue }));
    }
    setIsSavingAvailability(false);
  }

  // المتبرع داس على فلتر: نظهر "جارٍ التحميل" وبعدين الـ useEffect اللي فوق يجيب الطلبات
  function changeFilter(filterName) {
    setRequestsLoading(true);
    setRequestsError(false);
    setSelectedFilter(filterName);
  }

  // زرار "إعادة المحاولة" في الطلبات
  function reloadRequests() {
    setRequestsLoading(true);
    setRequestsError(false);
    setRequestsReloadCount(requestsReloadCount + 1);
    if (!donor) setProfileReloadCount(profileReloadCount + 1); // لو الكارت كمان فشل نجربه تاني
  }

  // زرار "إعادة المحاولة" في السجل
  function reloadHistory() {
    setHistoryLoading(true);
    setHistoryError(false);
    setHistoryReloadCount(historyReloadCount + 1);
  }

  // رفع الشهادة: بترجع رد الـ backend زي ما هو { paperId, status, extracted, problems }
  // وبعدها نحدّث الكارت عشان علامة الثقة تتغير
  async function sendCertificate(formValues) {
    const result = await uploadCertificate(formValues);
    setProfileReloadCount(profileReloadCount + 1);
    return result;
  }

  // طلب مراجعة يدوية لشهادة معينة (CertificatePage بيبعت result.paperId)
  async function requestManualReview(paperId) {
    const result = await askForManualReview(paperId);
    setProfileReloadCount(profileReloadCount + 1);
    return result;
  }

  // كل اللي الصفحات تحتاجه بيتحط في object واحد (نفس الأسماء القديمة)
  const value = {
    donor,
    toggleAvailability,

    requests,
    selectedFilter,
    changeFilter,
    allRequestsCount,
    requestsLoading,
    requestsError: requestsError || notDonor,
    lastUpdate,
    reloadRequests,

    hospitals,
    hospitalsError: hospitalsError || notDonor,
    sendCertificate,
    requestManualReview,

    donations,
    historyLoading,
    historyError: historyError || notDonor,
    reloadHistory,
  };

  return (
    <DonorContext.Provider value={value}>{children}</DonorContext.Provider>
  );
}
