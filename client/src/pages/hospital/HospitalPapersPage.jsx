import { useEffect, useState } from 'react';
import {
  Check,
  FileCheck2,
  FileText,
  Info,
  ShieldCheck,
  X,
} from 'lucide-react';
import HospitalLayout from './components/HospitalLayout';
import Panel from '@/components/ui/Panel';
import Notice from '@/components/ui/Notice';
import BloodTypeChip from '@/components/ui/BloodTypeChip';
import Button from '@/components/ui/Button';
import Ltr from '@/components/ui/Ltr';
import HeaderChip from '@/components/ui/HeaderChip';
import TableSkeleton from '@/components/ui/TableSkeleton';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import { formatPaperDate } from './hospitalData';
import { useHospital } from './useHospital';

const KIND_LABELS = {
  request: { label: 'طلب دم', badgeClass: 'bg-info-lt text-info' },
  certificate: { label: 'شهادة فصيلة', badgeClass: 'bg-teal-lt text-teal-ink' },
};

export default function HospitalPapersPage() {
  // The server already sends them oldest first (FIFO)
  const { hospital, staff, papers: sortedPapers, loading, error, reload, confirmPaper, rejectPaper } = useHospital();

  const [feedback, setFeedback] = useState(null); // { tone, title, text }
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyIds, setBusyIds] = useState(() => new Set());

  useEffect(() => {
    const prev = document.title;
    document.title = 'أوراق بانتظار التأكيد · رابط الحياة';
    return () => {
      document.title = prev;
    };
  }, []);



  function markBusy(id, isBusy) {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (isBusy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function closeRejectBox() {
    setRejectingId(null);
    setRejectReason('');
  }

  // تأكيد أن الورقة صادرة من المستشفى -> لو طلب دم يظهر فوراً في الداشبورد بدون Refresh
  async function handleConfirm(paper) {
    if (busyIds.has(paper.id)) return;

    markBusy(paper.id, true);
    try {
      await confirmPaper(paper.id);
      if (rejectingId === paper.id) closeRejectBox();
      setFeedback({
        tone: 'ok',
        title: 'تم تأكيد الورقة ومنح شارة «موثّق»',
        text:
          paper.kind === 'request'
            ? `تم اعتماد المرجع ${paper.referenceNumber} (${paper.nameOnPaper}) وأصبح الطلب ظاهراً للمتبرعين.`
            : `تم اعتماد المرجع ${paper.referenceNumber} (${paper.nameOnPaper}) كصادر رسميًا من المستشفى.`,
      });
    } catch (err) {
      if (err?.status === 409 && rejectingId === paper.id) {
        closeRejectBox();
      }
      setFeedback({
        tone: 'warn',
        title: 'تعذّر تأكيد الورقة',
        text: err.message || 'يرجى المحاولة مرة أخرى.',
      });
    } finally {
      markBusy(paper.id, false);
    }
  }

  // رفض الورقة لعدم مطابقتها سجلات المستشفى
  async function handleRejectSubmit(e, paper) {
    e.preventDefault();
    if (busyIds.has(paper.id)) return;

    const cleanReason = rejectReason.trim();
    markBusy(paper.id, true);
    try {
      await rejectPaper(paper.id, cleanReason);
      closeRejectBox();
      const reasonText = cleanReason ? ` — السبب: ${cleanReason}` : '';
      setFeedback({
        tone: 'warn',
        title: 'تم تسجيل عدم صدور الورقة من المستشفى',
        text: `تم رفض المرجع ${paper.referenceNumber}${reasonText}، وسيُطلب من المستخدم رفع ورقة صحيحة.`,
      });
    } catch (err) {
      if (err?.status === 409) {
        closeRejectBox();
      }
      setFeedback({
        tone: 'warn',
        title: 'تعذّر تسجيل الرفض',
        text: err.message || 'يرجى المحاولة مرة أخرى.',
      });
    } finally {
      markBusy(paper.id, false);
    }
  }

  return (
    <HospitalLayout
      hospital={hospital}
      staff={staff}
      breadcrumbs={[
        { label: 'الرئيسية', to: '/' },
        { label: 'بوابة المستشفى', to: '/hospital' },
        { label: 'أوراق بانتظار التأكيد' },
      ]}
      title="أوراق بانتظار التأكيد"
      subtitle="طابق الرقم المرجعي والبيانات مع سجلات بنك الدم لتأكيد صدور الورقة من المستشفى."
      pendingCount={sortedPapers.length}
      chips={
        <HeaderChip>
          <FileCheck2 className="size-3.5" aria-hidden="true" />
          <span>
            <Ltr bold>{sortedPapers.length}</Ltr> بانتظار التأكيد
          </span>
        </HeaderChip>
      }
    >
      {/* إشعار نتيجة آخر إجراء (تأكيد أو رفض) */}
      {feedback && (
        <div className="mb-4">
          <Notice tone={feedback.tone} title={feedback.title} live>
            {feedback.text}
          </Notice>
        </div>
      )}

      {/* اللوحة الرئيسية لقائمة الأوراق */}
      <Panel
        title="قائمة الأوراق المعلقة"
        meta={<span className="text-tiny text-ink-3">مرتبة من الأقدم للأحدث</span>}
      >
        {loading && <TableSkeleton label="جارٍ تحميل الأوراق المعلقة…" />}

        {!loading && error && (
          <ErrorState title="تعذّر تحميل قائمة الأوراق" onRetry={reload}>
            {error || 'حدث خطأ أثناء الاتصال بخادم المستشفى. تأكد من اتصالك بالشبكة ثم أعد المحاولة.'}
          </ErrorState>
        )}

        {!loading && !error && sortedPapers.length === 0 && (
          <EmptyState
            icon={ShieldCheck}
            tone="teal"
            title="لا توجد أوراق بانتظار التأكيد حاليًا"
          >
            تمت مراجعة جميع الأوراق المنسوبة للمستشفى. ستظهر هنا أي طلبات دم أو شهادات فصيلة جديدة
            فور رفعها.
          </EmptyState>
        )}

        {!loading && !error && sortedPapers.length > 0 && (
          <>
            {/* 1. عرض الجدول للشاشات المتوسطة والكبيرة */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-[0.84rem]">
                <caption className="sr-only">
                  الأوراق المنسوبة للمستشفى وبانتظار تأكيد صدورها
                </caption>
                <thead>
                  <tr className="bg-navy text-tiny text-right font-semibold text-white">
                    <th scope="col" className="px-4 py-3">
                      الرقم المرجعي
                    </th>
                    <th scope="col" className="px-4 py-3">
                      نوع المستند
                    </th>
                    <th scope="col" className="px-4 py-3">
                      الاسم على الورقة
                    </th>
                    <th scope="col" className="px-4 py-3">
                      الفصيلة
                    </th>
                    <th scope="col" className="px-4 py-3">
                      تاريخ الرفع
                    </th>
                    <th scope="col" className="px-4 py-3">
                      قرار المستشفى
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPapers.map((paper) => {
                    const kind = KIND_LABELS[paper.kind] ?? KIND_LABELS.request;
                    const isRejecting = rejectingId === paper.id;
                    const isBusy = busyIds.has(paper.id);

                    return (
                      <tr
                        key={paper.id}
                        className="border-line-2 even:bg-surface-2 hover:bg-teal-lt/40 border-b transition-colors last:border-b-0"
                      >
                        <td className="px-4 py-3.5 align-middle">
                          <span className="text-head font-mono text-[0.82rem]">
                            <Ltr bold>{paper.referenceNumber}</Ltr>
                          </span>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.74rem] font-semibold ${kind.badgeClass}`}
                          >
                            <FileText className="size-3" aria-hidden="true" />
                            {kind.label}
                          </span>
                          {(paper.department || (paper.kind === 'request' && paper.units)) && (
                            <span className="text-ink-3 mt-0.5 block text-[0.74rem]">
                              {paper.department}
                              {paper.department && paper.kind === 'request' && paper.units
                                ? ' · '
                                : ''}
                              {paper.kind === 'request' && paper.units
                                ? `${paper.units} أكياس`
                                : ''}
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <b className="text-ink font-semibold">{paper.nameOnPaper}</b>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <BloodTypeChip type={paper.bloodType} />
                        </td>

                        <td className="text-ink-2 px-4 py-3.5 align-middle text-[0.8rem]">
                          {formatPaperDate(paper.submittedAt)}
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          {!isRejecting ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={Check}
                                disabled={isBusy}
                                onClick={() => handleConfirm(paper)}
                              >
                                صدرت منّا
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={X}
                                disabled={isBusy}
                                onClick={() => {
                                  setRejectingId(paper.id);
                                  setRejectReason('');
                                }}
                              >
                                لم تصدر منّا
                              </Button>
                            </div>
                          ) : (
                            <form
                              onSubmit={(e) => handleRejectSubmit(e, paper)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') closeRejectBox();
                              }}
                              className="bg-crimson-lt/50 border-crimson/30 grid gap-2 rounded-xl border p-2.5"
                            >
                              <label className="text-crimson-ink text-[0.75rem] font-semibold">
                                سبب الرفض (اختياري):
                                <input
                                  type="text"
                                  autoFocus
                                  value={rejectReason}
                                  onChange={(e) => setRejectReason(e.target.value)}
                                  placeholder="مثال: الرقم المرجعي غير موجود بالسجلات"
                                  maxLength={500}
                                  className="border-line bg-surface text-ink text-tiny mt-1 block w-full rounded-lg border px-2.5 py-1.5 font-normal"
                                />
                              </label>
                              <div className="flex items-center gap-1.5">
                                <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                                  تأكيد الرفض
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={closeRejectBox}
                                >
                                  إلغاء
                                </Button>
                              </div>
                            </form>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 2. عرض الكروت للموبايل (< 768px) */}
            <div className="grid gap-3 p-3.5 md:hidden">
              {sortedPapers.map((paper) => {
                const kind = KIND_LABELS[paper.kind] ?? KIND_LABELS.request;
                const isRejecting = rejectingId === paper.id;
                const isBusy = busyIds.has(paper.id);

                return (
                  <article
                    key={paper.id}
                    className="border-line bg-surface-2 rounded-xl border p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-head font-mono text-[0.8rem]">
                          <Ltr bold>{paper.referenceNumber}</Ltr>
                        </span>
                        <h3 className="font-head text-ink mt-0.5 text-[0.95rem] font-bold">
                          {paper.nameOnPaper}
                        </h3>
                      </div>
                      <BloodTypeChip type={paper.bloodType} />
                    </div>

                    <div className="text-ink-2 mt-2.5 flex flex-wrap items-center gap-2 text-[0.76rem]">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${kind.badgeClass}`}
                      >
                        {kind.label}
                      </span>
                      {paper.department && <span>· {paper.department}</span>}
                      {paper.kind === 'request' && paper.units && (
                        <span>· {paper.units} أكياس</span>
                      )}
                      <span>· {formatPaperDate(paper.submittedAt)}</span>
                    </div>

                    {!isRejecting ? (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Check}
                          disabled={isBusy}
                          onClick={() => handleConfirm(paper)}
                        >
                          صدرت منّا
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={X}
                          disabled={isBusy}
                          onClick={() => {
                            setRejectingId(paper.id);
                            setRejectReason('');
                          }}
                        >
                          لم تصدر منّا
                        </Button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => handleRejectSubmit(e, paper)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') closeRejectBox();
                        }}
                        className="bg-crimson-lt/50 border-crimson/30 mt-3 grid gap-2 rounded-xl border p-2.5"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="سبب الرفض (اختياري)…"
                          maxLength={500}
                          aria-label="سبب الرفض"
                          className="border-line bg-surface text-ink w-full rounded-lg border px-2.5 py-2 text-[0.8rem]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                            تأكيد الرفض
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={closeRejectBox}
                          >
                            إلغاء
                          </Button>
                        </div>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </Panel>

      {/* تنبيه الخصوصية وآلية التأكيد (FR-07 / FR-11) */}
      <div className="mt-4">
        <Notice tone="info" small>
          <span className="inline-flex items-center gap-1.5">
            <Info className="text-info size-4 shrink-0" aria-hidden="true" />
            <span>
              تُعرض هنا البيانات المرجعية فقط دون صورة المستند حمايةً للخصوصية. الضغط على{' '}
              <b>«صدرت منّا»</b> يمنح الطلب أو الشهادة شارة <b>«موثّق من المستشفى»</b> مباشرةً.
            </span>
          </span>
        </Notice>
      </div>
    </HospitalLayout>
  );
}