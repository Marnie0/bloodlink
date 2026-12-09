import { Heart, ShieldCheck } from 'lucide-react';
import Button from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';
import Ref from '@/components/ui/Ref';
import KeyValueTable from '@/components/ui/KeyValueTable';
import Tag from '@/components/ui/Tag';
import TrustBadge from '@/components/ui/TrustBadge';
import FactGrid from './FactGrid';

export default function RequestDetails({ request, notice, blockedReason, onAccept, onDecline, onReport }) {
  const { hospital, requester } = request;

  const facts = [
    {
      label: 'الفصيلة المطلوبة',
      value: <Ref>{request.bloodType}</Ref>,
      extra: request.compatibleWithMe && <Tag tone="ok">متوافقة معك</Tag>,
    },
    {
      label: 'الوحدات',
      value: <Ref>{request.unitsNeeded}</Ref>,
      extra: (
        <>
          وافق <Ref>{request.unitsPledged}</Ref>
        </>
      ),
    },
    { label: 'مطلوب قبل', value: request.deadlineLabel },
    {
      label: 'الاستعجال',
      value: request.urgencyLabel,
      hot: ['urgent', 'critical'].includes(request.urgency),
    },
  ];

  const rows = [
    { label: 'المستشفى', value: `${hospital.name} · ${request.department}` },
    { label: 'سبب الطلب', value: request.reason },
    {
      label: 'ورقة المستشفى',
      // only a partner hospital's confirmation makes a request "verified"
      value:
        request.trust === 'verified' ? (
          <>
            <Tag tone="ok">✓ أكّدها {hospital.name}</Tag>
            {request.paperConfirmedAt && (
              <>
                {' '}
                في <Ref>{request.paperConfirmedAt}</Ref>
              </>
            )}
          </>
        ) : (
          <TrustBadge level={request.trust} />
        ),
    },
    { label: 'صاحب الطلب', value: `${requester.short} (${requester.relation}) · ${requester.phoneHint}` },
  ];

  return (
    <article className="rounded-card border-line bg-surface shadow-card border p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-tiny text-ink-3">
          طلب رقم <Ref>{request.ref}</Ref> · {request.publishedAgo}
        </span>
        <TrustBadge level={request.trust} icon={<ShieldCheck aria-hidden className="size-3.5" />}>
          {request.trust === 'verified'
            ? `طلب موثّق${hospital.partner ? ' · مستشفى شريك' : ''}`
            : 'ورقة تبدو سليمة'}
        </TrustBadge>
      </div>

      <h2 className="mt-2.5 text-[1.25rem] font-bold md:text-[1.45rem]">هل يمكنك التبرع بالدم اليوم؟</h2>

      <FactGrid facts={facts} />
      <KeyValueTable rows={rows} />

      <Notice tone={notice.tone} title={notice.title} className="mt-4">
        {notice.text}
      </Notice>

      {blockedReason && (
        <Notice tone="info" title="لا يمكنك الموافقة على هذا الطلب" className="mt-4">
          {blockedReason}
        </Notice>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button
          icon={Heart}
          className="flex-1"
          aria-haspopup="dialog"
          disabled={Boolean(blockedReason)}
          onClick={onAccept}
        >
          نعم، أستطيع التبرع
        </Button>
        <Button variant="ghost" className="flex-1" onClick={onDecline}>
          لا أستطيع هذه المرة
        </Button>
      </div>

      <Button variant="link" size="sm" className="mt-1.5" aria-haspopup="dialog" onClick={onReport}>
        الإبلاغ عن هذا الطلب
      </Button>
    </article>
  );
}
