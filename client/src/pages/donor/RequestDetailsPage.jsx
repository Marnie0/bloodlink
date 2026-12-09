import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Banknote, Building2, Check, Clock, Heart, HeartHandshake, SearchX, ShieldCheck } from 'lucide-react';
import Breadcrumb from '@/components/ui/Breadcrumb';
import PageHeader from '@/components/ui/PageHeader';
import Ref from '@/components/ui/Ref';
import Button from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';
import Toast from '@/components/ui/Toast';
import RequestSkeleton from '@/components/ui/TableSkeleton';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import { useAuth } from '@/context/AuthContext';
import {
  acceptRequest,
  cancelDonation,
  confirmDonation,
  getRequest,
  reportRequest,
} from '@/lib/donationsApi';
import { pageView, toDetails } from './requestDetailsModel';
import { useDonor } from './DonorContext';
import RequestDetails from './components/RequestDetails';
import RequestSidebar from './components/RequestSidebar';
import ReportSheet from './components/ReportSheet';
import AcceptedView from './components/AcceptedView';
import AcceptSheet from './components/AcceptSheet';

/* ---------------- constants (not from the API) ---------------- */

// Partner hospitals can add their own steps (hospital.arrivalSteps); these are used when they haven't
const arrivalGuide = (hospital) =>
  hospital.partner
    ? {
        heading: 'عند وصولك إلى المستشفى',
        steps: hospital.arrivalSteps.length
          ? hospital.arrivalSteps
          : [
              {
                title: `اذهب إلى بنك الدم في ${hospital.name}`,
                text: hospital.bloodBank ?? hospital.address ?? '',
              },
              {
                title: 'اعرض رمز الحضور وبطاقة الرقم القومي',
                text: 'يسجّل الموظف وصولك برقم الموعد الظاهر تحت الرمز.',
              },
              {
                title: 'الفريق الطبي يفحصك ويقرر',
                text: 'قد يُؤجَّل التبرع لأسباب طبية، وهذا طبيعي ولن يؤثر على حسابك.',
              },
            ],
      }
    : {
        heading: 'الخطوات',
        steps: [
          { title: 'اتفقا على موعد داخل المستشفى', text: 'تواصل مع صاحب الطلب من الرقم الظاهر بجانبك.' },
          { title: `اذهب إلى بنك الدم في ${hospital.name}`, text: 'المستشفى يفحصك ويقرر طبياً.' },
          {
            title: 'بعد التبرع اضغط «تبرعتُ بالفعل»',
            text: 'ثم يؤكد صاحب الطلب، ويُسجَّل التبرع «بتأكيد ذاتي».',
          },
        ],
      };

const notices = {
  beforeAccept: {
    tone: 'warn',
    title: 'قبل أن توافق',
    text: 'اللقاء داخل المستشفى فقط. لا تدفع ولا تقبل أي أموال. القرار النهائي بشأن تبرعك يعود للفريق الطبي.',
  },
  free: {
    tone: 'err',
    title: 'التبرع مجاني تماماً',
    text: 'إذا طلب منك أحد مالاً أو عرضه عليك، أبلغنا فوراً.',
  },
};

const sheetChecks = [
  { icon: Building2, text: 'سألتقي صاحب الطلب داخل المستشفى فقط' },
  { icon: Banknote, text: 'لن أدفع ولن أقبل أي أموال' },
  { icon: ShieldCheck, text: 'الفريق الطبي في المستشفى هو من يقرر' },
];

const reportReasons = [
  { id: 'misleading', label: 'معلومات الطلب تبدو مضلّلة' },
  { id: 'money', label: 'طلب أو عرض مقابل مادي' },
  { id: 'abuse', label: 'سلوك مسيء من صاحب الطلب' },
  { id: 'duplicate', label: 'هذا الطلب مكرر' },
  { id: 'other', label: 'سبب آخر' },
];

const breadcrumbs = [
  { label: 'الرئيسية', to: '/' },
  { label: 'الطلبات القريبة', to: '/donor/requests' },
];

const trustChips = { verified: '✓ طلب موثّق', looks_valid: '✦ ورقة تبدو سليمة' };

const statusChips = {
  before: 'الحالة: بانتظار ردّك',
  accepted: 'الحالة: تمت موافقتك',
  closed: 'الحالة: مغلق',
  declined: 'الحالة: اعتذرت',
  finished: 'الحالة: سُجّلت النتيجة',
};

// Full-page messages instead of the request card
const endStates = {
  closed: {
    icon: Check,
    title: 'هذا الطلب لم يعد يحتاج متبرعين',
    text: 'وافق العدد المطلوب من المتبرعين، أو انتهت مدة الطلب. لن تُطلب منك أي خطوة.',
  },
  declined: {
    icon: Heart,
    title: 'شكراً لك، سجّلنا اعتذارك',
    text: 'لن تُطلب منك أي خطوة. يمكنك دائماً مساعدة طلب آخر قريب منك.',
  },
  donated: {
    icon: HeartHandshake,
    title: 'سُجّل تبرعك لهذا الطلب، شكراً لك',
    text: 'تجده في سجل تبرعاتك.',
    link: { to: '/donor/history', label: 'سجل تبرعاتي' },
  },
  no_show: {
    icon: Clock,
    title: 'أُغلقت موافقتك على هذا الطلب',
    text: 'سُجّل أنك لم تحضر إلى المستشفى. يمكنك مساعدة طلب آخر قريب منك.',
  },
  deferred: {
    icon: Clock,
    title: 'أُغلقت موافقتك على هذا الطلب',
    text: 'قرر الفريق الطبي تأجيل تبرعك، وهذا طبيعي ولن يؤثر على حسابك.',
  },
};

const toasts = {
  accepted: 'تم تسجيل موافقتك، شكراً لك',
  cancelled: 'أُلغيت موافقتك',
  confirmed: 'سجّلنا تأكيدك. بانتظار تأكيد صاحب الطلب.',
  reported: 'وصلنا بلاغك، سيراجعه فريقنا',
};

/* ---------------- small pieces ---------------- */
const Chip = ({ children }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-[11px] py-1 text-[0.74rem] font-medium backdrop-blur-sm">
    {children}
  </span>
);

const Shell = ({ children }) => (
  <div className="mx-auto w-full max-w-[1240px] px-4 py-10 md:px-6">{children}</div>
);

const BackToRequests = () => (
  <Button as={Link} to="/donor/requests" variant="secondary" size="sm">
    طلبات أخرى قريبة
  </Button>
);

// Why the accept button is off, or null when the donor can accept
function acceptBlockedReason(user, request) {
  if (!user?.roles.includes('donor')) return 'الموافقة على الطلبات متاحة لحسابات المتبرعين فقط.';
  if (!request.compatibleWithMe) {
    return `فصيلة دمك (${user.bloodType ?? 'غير مسجّلة'}) غير متوافقة مع فصيلة هذا الطلب (${request.bloodType}).`;
  }
  return null;
}

/* ---------------- the page once the data is ready ---------------- */
function RequestDetailsView({ request, baseView, user, refresh }) {
  const { reloadRequests, reloadHistory } = useDonor();
  const [declined, setDeclined] = useState(false);
  const [sheet, setSheet] = useState(null); // null | "accept" | "report"
  const [busy, setBusy] = useState(null); // null | "accept" | "cancel" | "confirm" | "report"
  const [sheetError, setSheetError] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const closeToast = useCallback(() => setToast(''), []);

  const view = declined ? 'declined' : baseView;
  const { hospital, donation } = request;
  const showAside = view === 'before' || view === 'accepted';
  const endState = view === 'finished' ? endStates[donation.status] : endStates[view];

  // After an action: load the request again. If that fails the action still happened, so say so.
  const reload = async (doneMessage) => {
    // the requests list and history (Zeyad's DonorProvider) stay loaded while this page is open: refresh them too
    reloadRequests();
    reloadHistory();
    try {
      await refresh();
    } catch {
      const outdated = 'تعذّر تحديث الصفحة. حدّثها لترى آخر حالة.';
      setError(doneMessage ? `${doneMessage}، لكن ${outdated}` : outdated);
    }
  };

  const openSheet = (name) => {
    setSheetError('');
    setSheet(name);
  };

  const confirmAccept = async () => {
    setBusy('accept');
    setSheetError('');
    setError('');
    try {
      await acceptRequest(request.id);
      setSheet(null);
      setToast(toasts.accepted);
      await reload('تم تسجيل موافقتك');
    } catch (e) {
      // the page was out of date (already accepted on another tab, or the request filled up): show the truth
      if (e.status === 409) {
        setSheet(null);
        setError(e.message);
        await reload();
      } else {
        setSheetError(e.message);
      }
    } finally {
      setBusy(null);
    }
  };

  const cancelPledge = async () => {
    setBusy('cancel');
    setError('');
    try {
      await cancelDonation(donation.id);
      setToast(toasts.cancelled);
      await reload('أُلغيت موافقتك');
    } catch (e) {
      setError(e.message);
      if (e.status === 409 || e.status === 404) await reload();
    } finally {
      setBusy(null);
    }
  };

  const selfConfirm = async () => {
    setBusy('confirm');
    setError('');
    try {
      await confirmDonation(donation.id, 'donated');
      setToast(toasts.confirmed);
      await reload('سجّلنا تأكيدك');
    } catch (e) {
      setError(e.message);
      if (e.status === 409) await reload();
    } finally {
      setBusy(null);
    }
  };

  const submitReport = async (payload) => {
    setBusy('report');
    setSheetError('');
    try {
      await reportRequest(payload);
      setSheet(null);
      setToast(toasts.reported);
      return true;
    } catch (e) {
      // 404 here means the reports service isn't on the server yet, not that the request is missing
      setSheetError(e.status === 404 ? 'تعذّر إرسال البلاغ الآن. حاول مرة أخرى لاحقاً.' : e.message);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const chips = [trustChips[request.trust], statusChips[view]].filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 md:px-6">
      <Breadcrumb
        items={[
          ...breadcrumbs,
          {
            label: (
              <>
                الطلب <Ref>{request.ref}</Ref>
              </>
            ),
          },
        ]}
      />
      <PageHeader
        title={
          <>
            طلب رقم <Ref>{request.ref}</Ref>
          </>
        }
        subtitle={`${hospital.name} · ${hospital.area} · ${hospital.partner ? 'مستشفى شريك' : 'غير شريك'}`}
        chips={chips.map((label) => (
          <Chip key={label}>{label}</Chip>
        ))}
      />

      <main className="pt-[22px] pb-10">
        {error && (
          <Notice tone="err" live title="لم يكتمل الإجراء">
            {error}
          </Notice>
        )}

        <div className={showAside ? 'grid gap-[18px] lg:grid-cols-[minmax(0,1fr)_320px]' : 'grid'}>
          <div className="min-w-0">
            {view === 'before' && (
              <RequestDetails
                request={request}
                notice={notices.beforeAccept}
                blockedReason={acceptBlockedReason(user, request)}
                onAccept={() => openSheet('accept')}
                onDecline={() => setDeclined(true)}
                onReport={() => openSheet('report')}
              />
            )}

            {view === 'accepted' && (
              <AcceptedView
                request={request}
                firstName={user?.name?.split(' ')[0]}
                guide={arrivalGuide(hospital)}
                busy={busy}
                onCancel={cancelPledge}
                onSelfConfirm={selfConfirm}
              />
            )}

            {endState && (
              <div className="rounded-card border-line bg-surface shadow-card border">
                <EmptyState
                  icon={endState.icon}
                  title={endState.title}
                  actions={
                    <>
                      {endState.link && (
                        <Button as={Link} to={endState.link.to} variant="outline" size="sm">
                          {endState.link.label}
                        </Button>
                      )}
                      <BackToRequests />
                    </>
                  }
                >
                  {endState.text}
                </EmptyState>
              </div>
            )}
          </div>

          {showAside && (
            <RequestSidebar
              hospital={hospital}
              contact={view === 'accepted' ? request.requester : null}
              contactNote="اتصل به للاتفاق على موعد داخل المستشفى."
              notice={notices.free}
            />
          )}
        </div>
      </main>

      <AcceptSheet
        open={sheet === 'accept'}
        onClose={() => setSheet(null)}
        request={request}
        items={sheetChecks}
        submitting={busy === 'accept'}
        error={sheetError}
        onConfirm={confirmAccept}
      />
      <ReportSheet
        open={sheet === 'report'}
        onClose={() => setSheet(null)}
        requestId={request.id}
        requestRef={request.ref}
        reasons={reportReasons}
        submitting={busy === 'report'}
        error={sheetError}
        onSubmit={submitReport}
      />
      <Toast message={toast} onClose={closeToast} />
    </div>
  );
}

/* ---------------- loading the request ---------------- */
function useRequest(id) {
  const [state, setState] = useState({ phase: 'loading', data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getRequest(id).then(
      (data) => active && setState({ phase: 'ready', data, error: null }),
      (error) => active && setState({ phase: 'error', data: null, error }),
    );
    return () => {
      active = false;
    };
  }, [id, attempt]);

  const retry = () => {
    setState({ phase: 'loading', data: null, error: null });
    setAttempt((n) => n + 1);
  };

  // Load again without the skeleton (after accept / cancel / confirm). Throws if it fails.
  const refresh = async () => {
    const data = await getRequest(id);
    setState({ phase: 'ready', data, error: null });
  };

  return { ...state, retry, refresh };
}

function Content({ id }) {
  const { user } = useAuth();
  const location = useLocation();
  const { phase, data, error, retry, refresh } = useRequest(id);

  if (phase === 'loading') {
    return (
      <Shell>
        <RequestSkeleton />
      </Shell>
    );
  }

  if (phase === 'error') {
    // a wrong or old link: nothing to retry
    if (error.status === 404 || error.status === 400) {
      return (
        <Shell>
          <EmptyState icon={SearchX} tone="warn" title="لم نجد هذا الطلب" actions={<BackToRequests />}>
            ربما أُلغي الطلب أو أن الرابط غير صحيح.
          </EmptyState>
        </Shell>
      );
    }
    if (error.status === 401) {
      return (
        <Shell>
          <ErrorState title="انتهت جلستك">
            {error.message}{' '}
            <Link to="/login" state={{ from: location }} className="text-teal-ink font-semibold underline">
              تسجيل الدخول
            </Link>
          </ErrorState>
        </Shell>
      );
    }
    return (
      <Shell>
        <ErrorState title="تعذّر تحميل الطلب" onRetry={retry}>
          {error.message}
        </ErrorState>
      </Shell>
    );
  }

  const request = toDetails(data, user);
  return <RequestDetailsView request={request} baseView={pageView(data)} user={user} refresh={refresh} />;
}

// The link holds the reference code (BL-2026-000123) or the database id: the API accepts both
export default function RequestDetailsPage() {
  const { id } = useParams();
  // key: a new :id starts fresh (no state left over from the previous request)
  return <Content key={id} id={id} />;
}
