import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpLeft,
  CalendarClock,
  Check,
  FileCheck2,
  HeartHandshake,
  PauseCircle,
  ScanLine,
  Search,
  UserX,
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
import { APPOINTMENT_STATUS, formatPaperDate, formatTime } from './hospitalData';
import { useHospital } from './useHospital';

// The three outcomes the staff can record (FR-19)
const OUTCOMES = [
  {
    value: 'donated',
    label: 'تبرّع',
    icon: Check,
    variant: 'secondary',
    done: 'سُجّل التبرع، وشكرنا المتبرع.',
  },
  {
    value: 'deferred',
    label: 'تأجيل طبي',
    icon: PauseCircle,
    variant: 'outline',
    done: 'سُجّل التأجيل الطبي.',
  },
  {
    value: 'no_show',
    label: 'لم يحضر',
    icon: UserX,
    variant: 'danger',
    done: 'سُجّل عدم الحضور، وعادت الوحدة متاحة لمتبرع آخر.',
  },
];

const CODE = /^AP-\d{4}-\d{6}$/;

const KPI_CARDS = [
  { key: 'waiting', label: 'بانتظار الحضور', icon: CalendarClock, tone: 'bg-info-lt text-info' },
  { key: 'donated', label: 'تبرّعوا اليوم', icon: HeartHandshake, tone: 'bg-teal-lt text-teal-ink' },
  { key: 'deferred', label: 'تأجيل طبي اليوم', icon: PauseCircle, tone: 'bg-surface-2 text-ink-2' },
  { key: 'noShow', label: 'لم يحضروا اليوم', icon: UserX, tone: 'bg-crimson-lt text-crimson-ink' },
];

export default function HospitalDashboardPage() {
  const {
    hospital,
    staff,
    kpis,
    appointments,
    pendingCount,
    loading,
    error,
    reload,
    scanAppointment,
    saveOutcome,
  } = useHospital();

  const [code, setCode] = useState('');
  const [found, setFound] = useState(null); // the appointment shown after a scan
  const [chosen, setChosen] = useState(null); // the outcome waiting for a second click
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { tone, text }
  const inputRef = useRef(null);

  useEffect(() => {
    const prev = document.title;
    document.title = 'بوابة المستشفى · رابط الحياة';
    return () => {
      document.title = prev;
    };
  }, []);

  function clearResult() {
    setFound(null);
    setChosen(null);
  }

  async function lookUp(rawCode) {
    if (busy) return; // Enter in the box can submit while a lookup is running
    const clean = rawCode.trim().toUpperCase();
    setCode(clean);
    clearResult();
    if (!CODE.test(clean)) {
      setMessage({ tone: 'warn', text: 'الرمز غير صحيح. الصيغة: AP-2026-000000' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      setFound(await scanAppointment(clean));
    } catch (err) {
      setMessage({ tone: 'warn', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function confirmOutcome() {
    const outcome = OUTCOMES.find((item) => item.value === chosen);
    setBusy(true);
    try {
      await saveOutcome(found.code, chosen);
      setMessage({ tone: 'ok', text: `${found.donor?.name ?? 'المتبرع'}: ${outcome.done}` });
      clearResult();
      setCode('');
      inputRef.current?.focus(); // ready for the next donor
    } catch (err) {
      setMessage({ tone: 'warn', text: err.message });
      setChosen(null);
      // Already recorded (409) or expired (410): the card is out of date, so drop it and refresh the list
      if (err.status === 409 || err.status === 410) {
        clearResult();
        reload();
      }
    } finally {
      setBusy(false);
    }
  }

  const chosenOutcome = OUTCOMES.find((item) => item.value === chosen);

  return (
    <HospitalLayout
      hospital={hospital}
      staff={staff}
      breadcrumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'بوابة المستشفى' }]}
      title="لوحة اليوم"
      subtitle={
        hospital
          ? `${hospital.name} · ${hospital.area} — تسجيل وصول المتبرعين ونتيجة كل تبرع.`
          : 'تسجيل وصول المتبرعين ونتيجة كل تبرع.'
      }
      pendingCount={pendingCount}
      chips={
        kpis && (
          <HeaderChip>
            <CalendarClock className="size-3.5" aria-hidden="true" />
            <span>
              <Ltr bold>{kpis.waiting}</Ltr> بانتظار الحضور
            </span>
          </HeaderChip>
        )
      }
    >
      {loading && (
        <Panel title="جارٍ تحميل بيانات المستشفى">
          <TableSkeleton label="جارٍ جلب مواعيد اليوم…" />
        </Panel>
      )}

      {!loading && error && (
        <Panel title="تعذّر تحميل لوحة اليوم">
          <ErrorState title="تعذّر الاتصال بخادم المستشفى" onRetry={reload}>
            {error}
          </ErrorState>
        </Panel>
      )}

      {!loading && !error && kpis && (
        <div className="space-y-5">
          {/* 1. Today's numbers */}
          <section aria-label="أرقام اليوم" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {KPI_CARDS.map((card) => (
              <div key={card.key} className="border-line bg-surface rounded-2xl border p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-2 text-[0.8rem] font-semibold">{card.label}</span>
                  <span className={`inline-flex size-8 items-center justify-center rounded-xl ${card.tone}`}>
                    <card.icon className="size-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="font-head text-head mt-2 text-2xl font-bold">
                  <Ltr bold>{kpis[card.key]}</Ltr>
                </p>
              </div>
            ))}
          </section>

          {pendingCount > 0 && (
            <Notice tone="info" small>
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <FileCheck2 className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  <Ltr bold>{pendingCount}</Ltr> أوراق صادرة من مستشفاكم بانتظار التأكيد.
                </span>
                <Link
                  to="/hospital/papers"
                  className="text-teal-ink inline-flex items-center gap-1 font-semibold"
                >
                  فتح قائمة المراجعة
                  <ArrowUpLeft className="size-3.5" aria-hidden="true" />
                </Link>
              </span>
            </Notice>
          )}

          {/* 2. Check-in: scan the donor's QR or type the code */}
          <Panel
            title="تسجيل وصول متبرع"
            meta={<span className="text-tiny text-ink-3">امسح رمز QR أو اكتب الرمز</span>}
          >
            <div className="p-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  lookUp(code);
                }}
                noValidate
                className="flex flex-wrap items-center gap-2.5"
              >
                <label htmlFor="appointment-code" className="sr-only">
                  رمز الموعد
                </label>
                <div className="relative min-w-0 flex-1">
                  <ScanLine
                    className="text-ink-3 pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    id="appointment-code"
                    dir="ltr"
                    autoComplete="off"
                    autoFocus
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="AP-2026-000000"
                    aria-describedby="checkin-result"
                    className="border-line bg-surface-2 focus:border-navy w-full rounded-xl border py-2.5 ps-9 pe-3 text-start font-mono"
                  />
                </div>
                <Button type="submit" variant="primary" icon={Search} disabled={busy}>
                  بحث
                </Button>
              </form>

              <div id="checkin-result" aria-live="polite" className="mt-3 space-y-3 empty:hidden">
                {message && (
                  <Notice tone={message.tone} small>
                    {message.text}
                  </Notice>
                )}

                {found && (
                  <article className="border-line bg-surface-2 rounded-xl border p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="text-ink-3 text-tiny">المتبرع</span>
                        <h3 className="font-head text-head text-[1.05rem] font-bold">{found.donor?.name}</h3>
                        <p className="text-ink-2 mt-0.5 text-[0.8rem]">
                          موعد <Ltr bold>{found.code}</Ltr> · طلب <Ltr>{found.request?.referenceCode}</Ltr> ·
                          صالح حتى {formatPaperDate(found.validUntil)} {formatTime(found.validUntil)}
                        </p>
                      </div>
                      {found.donor?.bloodType && <BloodTypeChip type={found.donor.bloodType} />}
                    </div>

                    <p className="text-ink-2 mt-3 text-[0.8rem]">
                      افحص المتبرع أولاً، ثم سجّل النتيجة. القرار الطبي لفريق المستشفى دائماً.
                    </p>

                    {!chosenOutcome ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {OUTCOMES.map((item) => (
                          <Button
                            key={item.value}
                            variant={item.variant}
                            size="sm"
                            icon={item.icon}
                            disabled={busy}
                            onClick={() => setChosen(item.value)}
                          >
                            {item.label}
                          </Button>
                        ))}
                      </div>
                    ) : (
                      // The outcome can't be changed later, so ask once more
                      <div className="border-line bg-surface mt-3 flex flex-wrap items-center gap-2 rounded-xl border p-3">
                        <span className="text-ink text-[0.84rem] font-semibold">
                          تسجيل «{chosenOutcome.label}» لـ {found.donor?.name}؟ لا يمكن تغييره بعد الحفظ.
                        </span>
                        <Button
                          size="sm"
                          variant="primary"
                          icon={Check}
                          disabled={busy}
                          onClick={confirmOutcome}
                        >
                          تأكيد
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          icon={X}
                          disabled={busy}
                          onClick={() => setChosen(null)}
                        >
                          رجوع
                        </Button>
                      </div>
                    )}
                  </article>
                )}
              </div>
            </div>
          </Panel>

          {/* 3. Today's list */}
          <Panel
            title="مواعيد اليوم"
            meta={<span className="text-tiny text-ink-3">المنتظرون أولاً، ثم ما سُجّل اليوم</span>}
          >
            {appointments.length === 0 ? (
              <EmptyState icon={CalendarClock} tone="teal" title="لا توجد مواعيد الآن">
                عندما يقبل متبرع طلباً في مستشفاكم، يظهر موعده هنا.
              </EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[0.84rem]">
                  <caption className="sr-only">مواعيد المتبرعين في مستشفاكم</caption>
                  <thead>
                    <tr className="bg-navy text-tiny text-right font-semibold text-white">
                      <th scope="col" className="px-4 py-3">
                        الرمز
                      </th>
                      <th scope="col" className="px-4 py-3">
                        المتبرع
                      </th>
                      <th scope="col" className="px-4 py-3">
                        الطلب
                      </th>
                      <th scope="col" className="px-4 py-3">
                        الحالة
                      </th>
                      <th scope="col" className="px-4 py-3">
                        <span className="sr-only">إجراء</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((item) => {
                      const status = APPOINTMENT_STATUS[item.status] ?? APPOINTMENT_STATUS.pledged;
                      return (
                        <tr
                          key={item.code}
                          className="border-line-2 even:bg-surface-2 border-b last:border-b-0"
                        >
                          <td className="px-4 py-3 font-mono">
                            <Ltr bold>{item.code}</Ltr>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-2">
                              <b className="text-ink font-semibold">{item.donor?.name}</b>
                              {item.donor?.bloodType && <BloodTypeChip type={item.donor.bloodType} />}
                            </span>
                          </td>
                          <td className="text-ink-2 px-4 py-3">
                            <Ltr>{item.request?.referenceCode}</Ltr>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[0.74rem] font-semibold ${status.badgeClass}`}
                            >
                              {status.label}
                            </span>
                            {item.confirmedAt && (
                              <span className="text-ink-3 ms-1.5 text-[0.74rem]">
                                {formatTime(item.confirmedAt)}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {item.status === 'pledged' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                  lookUp(item.code);
                                  inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                }}
                              >
                                تسجيل الوصول
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      )}
    </HospitalLayout>
  );
}
