import { Link, useLocation, useParams } from 'react-router-dom';
import Breadcrumb from '@/components/ui/Breadcrumb';
import Notice from '@/components/ui/Notice';
import { useRequestProgress } from './useRequestProgress';
import ProgressHeader from './components/ProgressHeader';
import ProgressSummary from './components/ProgressSummary';
import DonorPledgeList from './components/DonorPledgeList';
import RequestTimeline from './components/RequestTimeline';
import ShareCard from './components/ShareCard';
import { ProgressError, ProgressSkeleton } from './components/ProgressStates';
import { buttonClass } from './requesterStyles';

// The donor's page for this request: what a shared link opens. Never a phone number in it.
function shareData(progress) {
  return {
    bloodType: progress.bloodType,
    hospital: progress.hospital.name,
    area: progress.hospital.area,
    trust: progress.trust,
    shareUrl: `${window.location.host}/donor/requests/${progress.id}`,
  };
}

// 'pending' | 'rejected' | 'cancelled' | 'completed' | 'expired' | 'open'
function progressPhase(progress) {
  if (['pending', 'rejected', 'cancelled', 'completed', 'expired'].includes(progress.status))
    return progress.status;
  return new Date(progress.neededBy) <= new Date() ? 'expired' : 'open';
}

function PhaseNotice({ phase }) {
  if (phase === 'pending') {
    return (
      <Notice tone="info" title="ورقة المستشفى قيد المراجعة">
        لم يظهر الطلب للمتبرعين بعد. يظهر لهم فور قبول الورقة، وتتغير حالته هنا تلقائيًا.
      </Notice>
    );
  }
  if (phase === 'rejected') {
    return (
      <Notice tone="err" title="لم تُقبل ورقة المستشفى">
        لن يظهر هذا الطلب للمتبرعين. يمكنك تقديم طلب جديد بصورة أوضح للورقة.
        <Link to="/requests/new" className={`${buttonClass('primary')} mt-3`}>
          تقديم طلب جديد
        </Link>
      </Notice>
    );
  }
  if (phase === 'cancelled') {
    return (
      <Notice tone="info" title="أُلغي هذا الطلب">
        لا يظهر للمتبرعين ولا يقبل موافقات جديدة.
      </Notice>
    );
  }
  if (phase === 'completed') {
    return (
      <Notice tone="ok" title="اكتمل هذا الطلب وأُغلق">
        شكرًا لكل من ساعد. لن يصل هذا الطلب لمتبرعين جدد.
      </Notice>
    );
  }
  if (phase === 'expired') {
    return (
      <Notice tone="warn" title="انتهت مهلة هذا الطلب">
        لا يقبل موافقات جديدة. إن احتجت دمًا مرة أخرى، قدّم طلبًا جديدًا.
      </Notice>
    );
  }
  return null;
}

function RequestProgressView({ id }) {
  const location = useLocation();
  const { progress, error, retry } = useRequestProgress(id);

  let content;
  if (progress) {
    const phase = progressPhase(progress);
    const pledged = progress.pledges.length;
    const sentToDonors = !['pending', 'rejected'].includes(phase);
    // Self-confirm is for non-partner hospitals only (FR-20). Partner hospitals record it at the desk.
    const canSelfConfirm =
      sentToDonors && !progress.hospital.partner && progress.pledges.some((p) => p.status === 'pledged');

    content = (
      <>
        <ProgressHeader progress={progress} phase={phase} />
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="grid gap-4">
            <PhaseNotice phase={phase} />
            {sentToDonors && (
              <>
                <ProgressSummary
                  pledged={pledged}
                  needed={progress.unitsNeeded}
                  trust={progress.trust}
                  phase={phase}
                />
                <DonorPledgeList
                  pledges={progress.pledges}
                  needed={progress.unitsNeeded}
                  open={phase === 'open'}
                />
                {canSelfConfirm && (
                  <div>
                    {progress.awaitingMe > 0 && (
                      <p className="text-small text-ink-2 mb-2">
                        {progress.awaitingMe === 1
                          ? 'متبرع أكّد أنه تبرّع، وينتظر تأكيدك.'
                          : `${progress.awaitingMe} متبرعين أكّدوا أنهم تبرّعوا، وينتظرون تأكيدك.`}
                      </p>
                    )}
                    <Link to={`/requests/${progress.id}/confirm`} className={buttonClass('primary')}>
                      تأكيد التبرع
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
          <aside className="grid gap-4">
            {phase === 'open' && (
              <div id="share">
                <ShareCard request={shareData(progress)} />
              </div>
            )}
            <RequestTimeline progress={progress} pledged={pledged} />
            <Notice tone="gold">
              التقوا داخل {progress.hospital.name} فقط. لا أموال، والقرار الطبي للمستشفى.
            </Notice>
          </aside>
        </div>
      </>
    );
  } else if (error) {
    content = <ProgressError error={error} id={id} from={location} onRetry={retry} />;
  } else {
    content = <ProgressSkeleton />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10">
      <Breadcrumb
        items={[
          { label: 'الرئيسية', to: '/' },
          { label: 'طلباتي', to: '/requests' },
          { label: `الطلب ${progress?.id ?? id}` },
        ]}
      />
      {content}
    </div>
  );
}

// key={id}: لما تنتقل من طلب لطلب، الصفحة تبدأ من الصفر
// بدل ما تعرض بيانات الطلب القديم لحد ما الجديد يحمّل.
export default function RequestProgressPage() {
  const { id } = useParams();
  return <RequestProgressView key={id} id={id} />;
}
