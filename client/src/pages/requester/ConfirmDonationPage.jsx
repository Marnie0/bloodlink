import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Clock, SearchX } from 'lucide-react';
import Breadcrumb from '@/components/ui/Breadcrumb';
import PageHeader from '@/components/ui/PageHeader';
import Notice from '@/components/ui/Notice';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import TableSkeleton from '@/components/ui/TableSkeleton';
import HeaderChip from '@/components/ui/HeaderChip';
import { TRUST_LABELS } from '@/pages/donor/donorConstants';
import { confirmDonation, getRequest, getRequestDonations } from '@/lib/donationsApi';
import { formatDay } from '@/pages/donor/requestDetailsModel';
import SelfConfirmList from './components/SelfConfirmList';
import ShareCard from './components/ShareCard';
import { buttonClass } from './requesterStyles';

const wrap = 'mx-auto w-full max-w-[1240px] px-4 md:px-6';

// Statuses that use one of the request's units (same list as the server's Donation.HOLDS_UNIT)
const HOLDS_UNIT = ['pledged', 'donated'];

/* ---------------- loading: the request, then its donors ---------------- */
async function loadPage(id) {
  const request = await getRequest(id);
  // partner hospitals record outcomes by QR / code, so there is nothing to confirm here
  if (!request.hospital?.partner) {
    request.donations = await getRequestDonations(request.id);
  }
  return request;
}

function usePage(id) {
  const [state, setState] = useState({ phase: 'loading', data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadPage(id).then(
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

  // load again without the skeleton (after saving); throws if it fails
  const refresh = async () => {
    const data = await loadPage(id);
    setState({ phase: 'ready', data, error: null });
  };

  return { ...state, retry, refresh };
}

// /requests/BL-2026-004205/confirm (the reference code, or the database id)
export default function ConfirmDonationPage() {
  const { id } = useParams();
  return <ConfirmDonationContent key={id} id={id} />;
}

function ConfirmDonationContent({ id }) {
  const location = useLocation();
  const { phase, data, error, retry, refresh } = usePage(id);

  if (phase === 'loading') {
    return (
      <div className={`${wrap} py-10`}>
        <section
          aria-busy="true"
          className="rounded-card border-line bg-surface shadow-card hc:border-2 border p-4.5"
        >
          <TableSkeleton lines={[20, 70, 70, 44]} label="جارٍ تحميل المتبرعين…" />
        </section>
      </div>
    );
  }

  if (phase === 'error') {
    // wrong link (404 / 400), or someone else's request (403)
    if ([400, 403, 404].includes(error.status)) return <NoSelfConfirm id={id} />;
    return (
      <div className={`${wrap} py-10`}>
        <section className="rounded-card border-line bg-surface shadow-card hc:border-2 border">
          {error.status === 401 ? (
            <ErrorState title="انتهت جلستك">
              {error.message}{' '}
              <Link to="/login" state={{ from: location }} className="text-teal-ink font-semibold underline">
                تسجيل الدخول
              </Link>
            </ErrorState>
          ) : (
            <ErrorState title="تعذّر تحميل المتبرعين" onRetry={retry}>
              {error.message}
            </ErrorState>
          )}
        </section>
      </div>
    );
  }

  if (data.hospital?.partner || !data.donations) return <NoSelfConfirm id={id} />;
  return <ConfirmDonationView request={data} refresh={refresh} />;
}

// Wrong link, someone else's request, or a partner hospital (confirmed by QR there, not here)
function NoSelfConfirm({ id }) {
  return (
    <div className={wrap}>
      <Breadcrumb
        items={[
          { label: 'الرئيسية', to: '/' },
          { label: 'طلباتي', to: '/requests' },
          { label: 'تأكيد التبرع' },
        ]}
      />
      <div className="rounded-card border-line bg-surface shadow-card mt-2.5 border">
        <EmptyState
          icon={SearchX}
          title="لا يوجد تأكيد ذاتي لهذا الطلب"
          actions={
            <>
              <Link to={`/requests/${id}`} className={buttonClass('navy')}>
                صفحة الطلب
              </Link>
              <Link to="/requests" className={buttonClass('line')}>
                طلباتي
              </Link>
            </>
          }
        >
          إما أن الرابط غير صحيح، أو أن الطلب في مستشفى شريك، وهناك يتأكد التبرع بمسح رمز QR داخل المستشفى.
        </EmptyState>
      </div>
    </div>
  );
}

/* ---------------- the page once the data is ready ---------------- */
function ConfirmDonationView({ request, refresh }) {
  const { donations } = request;
  const ref = request.referenceCode;
  const open = donations.filter((d) => d.status === 'pledged'); // the ones that can still be answered

  // A finished donation shows its result; an open one shows what I said before (or nothing yet)
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      donations.map((d) => [d.id, d.status === 'pledged' ? d.requesterConfirmed : d.status]),
    ),
  );
  const [declared, setDeclared] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);

  const deadlinePassed = new Date(request.neededBy) <= new Date();
  // Confirming stays possible after the deadline while donors are waiting for an answer
  const expired = request.status === 'expired' || (deadlinePassed && donations.length === 0);
  const allAnswered = open.length === 0 && donations.length > 0;

  const crumbs = [
    { label: 'الرئيسية', to: '/' },
    { label: 'طلباتي', to: '/requests' },
    { label: `الطلب ${ref}`, to: `/requests/${ref}` },
    { label: 'تأكيد التبرع' },
  ];
  const backHref = `/requests/${ref}`;

  const handleChange = (donationId, value) => {
    setSaved(false);
    setValues((v) => ({ ...v, [donationId]: value }));
    setErrors((e) => ({ ...e, pledges: { ...e.pledges, [donationId]: undefined } }));
  };

  const handleSave = async () => {
    const next = { pledges: {}, declaration: undefined };
    open.forEach((d) => {
      if (!values[d.id]) next.pledges[d.id] = 'اختر إجابة قبل الحفظ.';
    });
    if (!declared) next.declaration = 'يجب الإقرار بصحة ما سجّلته.';
    setErrors(next);
    if (Object.values(next.pledges).some(Boolean) || next.declaration) return;

    setSaving(true);
    setSaveError('');
    // only send what changed; one donor failing doesn't stop the others
    const changed = open.filter((d) => values[d.id] !== d.requesterConfirmed);
    const failed = [];
    for (const d of changed) {
      try {
        await confirmDonation(d.id, values[d.id]);
      } catch (e) {
        failed.push(`${d.donor.name}: ${e.message}`);
      }
    }

    try {
      await refresh(); // show what the server has now (a donor may have closed meanwhile)
    } catch {
      failed.push('تعذّر تحديث الصفحة. حدّثها لترى آخر حالة.');
    }
    if (failed.length) setSaveError(failed.join(' '));
    else setSaved(true);
    setSaving(false);
  };

  const shareRequest = {
    bloodType: request.bloodType,
    hospital: request.hospital.name,
    area: request.hospital.area,
    trust: request.trust,
    // the link opens the checked request page, never a phone number (FR-17)
    shareUrl: `${window.location.host}/donor/requests/${ref}`,
  };

  return (
    <>
      <div className={wrap}>
        <Breadcrumb items={crumbs} />
        <PageHeader
          title="تأكيد التبرع · مستشفى غير شريك"
          subtitle={
            <>
              طلب رقم{' '}
              <bdi dir="ltr" className="font-semibold tabular-nums">
                {ref}
              </bdi>{' '}
              · {request.hospital.name} · {request.hospital.area}
            </>
          }
          chips={
            <>
              <HeaderChip>بدون QR</HeaderChip>
              {TRUST_LABELS[request.trust] && <HeaderChip>{TRUST_LABELS[request.trust].full}</HeaderChip>}
            </>
          }
        />
      </div>

      <div className={`${wrap} pt-5 pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-10`}>
        <div className="grid grid-cols-1 items-start gap-5 *:min-w-0 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* main column */}
          <div>
            {expired ? (
              <section className="rounded-card border-line bg-surface shadow-card hc:border-2 border">
                <EmptyState
                  icon={Clock}
                  tone="warn"
                  title="انتهت مدة هذا الطلب"
                  actions={
                    <>
                      <Button as={Link} to="/requests/new" size="sm">
                        طلب جديد
                      </Button>
                      <Button as={Link} to="/" variant="outline" size="sm">
                        الرئيسية
                      </Button>
                    </>
                  }
                >
                  انتهى الموعد النهائي (<bdi dir="ltr">{formatDay(request.neededBy)}</bdi>) قبل اكتمال
                  الوحدات، فأغلقناه تلقائياً. إذا كان المريض ما زال يحتاج دماً، أنشئ طلباً جديداً بورقة حديثة.
                </EmptyState>
              </section>
            ) : (
              <>
                <Notice tone="info" title="لا يوجد رمز QR في هذا المستشفى" className="mb-4">
                  <p>
                    أكّد بنفسك من تبرع ومن لم يحضر. يؤكد المتبرع أيضاً من جهته. هذا التأكيد{' '}
                    <b>لا يغيّر علامة الثقة</b> الخاصة بالمتبرع.
                  </p>
                </Notice>

                {saved && (
                  <Notice tone="ok" live title="شكراً، سجّلنا تأكيدك" className="mb-4">
                    <p>
                      يُغلق التبرع عندما يتفق تأكيدك مع تأكيد المتبرع. «لم يحضر» و«قرار طبي» يُغلقانه فوراً،
                      إلا إذا أكّد المتبرع أنه تبرع.
                    </p>
                  </Notice>
                )}

                {saveError && (
                  <Notice tone="err" live title="لم يُحفظ كل شيء" className="mb-4">
                    <p>{saveError}</p>
                  </Notice>
                )}

                <SelfConfirmList
                  pledges={donations}
                  units={{
                    pledged: donations.filter((d) => HOLDS_UNIT.includes(d.status)).length,
                    total: request.units,
                  }}
                  values={values}
                  onChange={handleChange}
                  declared={declared}
                  onDeclaredChange={setDeclared}
                  errors={errors}
                  saving={saving}
                  done={allAnswered}
                  onSave={handleSave}
                  backHref={backHref}
                />
              </>
            )}
          </div>

          {/* side column: drops below the main column under lg */}
          <aside className="space-y-4.5">
            <ShareCard request={shareRequest} disabled={expired || request.status !== 'approved'} />
            <Notice tone="gold" small>
              <p>التبرع مجاني. إن طلب أحد مالاً، أبلغنا من زر الإبلاغ في صفحة الطلب.</p>
            </Notice>
          </aside>
        </div>
      </div>
    </>
  );
}
