import { Clock, FileCheck, ShieldCheck, TriangleAlert } from 'lucide-react';
import { TRUST_LABELS } from '@/pages/donor/donorConstants';

// نصوص العلامة ثابتة (FR-10)، ومن نفس المكان اللي بيستخدمه باقي الموقع
const LEVELS = {
  verified: { Icon: ShieldCheck, className: 'bg-ok-lt text-ok' },
  looks_valid: { Icon: FileCheck, className: 'bg-warn-lt text-warn' },
  needs_review: { Icon: TriangleAlert, className: 'bg-surface-2 text-ink-2' },
  pending: { Icon: Clock, className: 'bg-info-lt text-info' },
};

// <TrustBadge level="verified" />
// لو جه مستوى مش معروف من السيرفر، بيظهر "بانتظار" بدل ما الصفحة تقع
export default function TrustBadge({ level }) {
  const known = LEVELS[level] ? level : 'pending';
  const { Icon, className } = LEVELS[known];
  return (
    <span
      className={`hc:border inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.76rem] font-semibold whitespace-nowrap ${className}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {TRUST_LABELS[known].full}
    </span>
  );
}
