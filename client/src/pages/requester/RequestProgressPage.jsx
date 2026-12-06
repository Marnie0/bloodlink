import { Link, useParams } from 'react-router-dom';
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

// الشكل اللي ShareCard مستنياه (نفس اللي في صفحة التأكيد)
function shareData(progress) {
  return {
    bloodType: progress.bloodType,
    hospital: progress.hospital.name,
    area: progress.hospital.area,
    trust: progress.trust,
    shareUrl: `bloodlink.app/r/${progress.id.split('-').pop()}`,
  };
}

function RequestProgressView({ id }) {
  const { progress, error, retry } = useRequestProgress(id);

  let content;
  if (progress) {
    const pledged = progress.pledges.length; // بيتحسب، مش متخزّن
    const status = progress.status ?? 'approved';
    const isPending = status === 'pending';
    const isClosed = status === 'completed';
    // التأكيد الذاتي للمستشفيات غير الشريكة بس (FR-20). الشريكة بتأكد بمسح QR.
    const canSelfConfirm = status === 'approved' && pledged > 0 && progress.trust !== 'verified';

    content = (
      <>
        <ProgressHeader progress={progress} />
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            {isPending ? (
              <Notice tone="info" title="ورقة المستشفى قيد المراجعة">
                لم نرسل الطلب للمتبرعين بعد. سنرسله فور اعتماد الورقة، وستصلك رسالة بالنتيجة.
              </Notice>
            ) : (
              <>
                {isClosed && (
                  <Notice tone="ok" title="اكتمل هذا الطلب وأُغلق">
                    شكرًا لكل من ساعد. لن يصل هذا الطلب لمتبرعين جدد.
                  </Notice>
                )}
                <ProgressSummary
                  pledged={pledged}
                  needed={progress.unitsNeeded}
                  wave={progress.wave}
                  trust={progress.trust}
                  closed={isClosed}
                />
                <DonorPledgeList pledges={progress.pledges} needed={progress.unitsNeeded} />
                {canSelfConfirm && (
                  <Link to={`/requests/${progress.id}/confirm`} className={`${buttonClass('primary')} mt-4`}>
                    تأكيد التبرع
                  </Link>
                )}
              </>
            )}
          </div>
          <aside className="grid gap-4">
            {status === 'approved' && (
              <div id="share">
                <ShareCard request={shareData(progress)} />
              </div>
            )}
            <RequestTimeline events={progress.timeline} pledged={pledged} />
            <Notice tone="gold">
              التقوا داخل {progress.hospital.name} فقط. لا أموال، والقرار الطبي للمستشفى.
            </Notice>
          </aside>
        </div>
      </>
    );
  } else if (error) {
    content = <ProgressError error={error} onRetry={retry} />;
  } else {
    content = <ProgressSkeleton />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10">
      <Breadcrumb
        items={[
          { label: 'الرئيسية', to: '/' },
          { label: 'طلباتي', to: '/requests' },
          { label: `الطلب ${id}` },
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
