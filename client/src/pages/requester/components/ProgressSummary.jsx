import TrustBadge from './TrustBadge';

// phase: 'open' | 'expired' | 'completed' | 'cancelled' (only shown after the paper was accepted)
export default function ProgressSummary({ pledged, needed, trust, phase }) {
  const filled = pledged >= needed;
  const percent = Math.min(100, (pledged / needed) * 100);

  let note;
  if (phase === 'completed') note = 'اكتمل الطلب وأُغلق. شكرًا لكل من ساعد.';
  else if (phase === 'expired') note = 'انتهت مهلة الطلب، فلا يقبل موافقات جديدة.';
  else if (phase === 'cancelled') note = 'أُلغي الطلب، فلا يقبل موافقات جديدة.';
  else if (filled) note = 'اكتمل العدد، فلا يقبل الطلب موافقات جديدة.';
  else if (pledged === 0) note = 'سيظهر هنا كل من يوافق على طلبك. شارك الطلب ليصل إلى عدد أكبر.';
  else note = 'ما زال الطلب يقبل موافقات حتى يكتمل العدد.';

  return (
    <section className="bg-surface border-line rounded-card shadow-card border p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* aria-live: قارئ الشاشة بيعلن العدد الجديد لما متبرع يوافق */}
        <h2 aria-live="polite" className="text-[1.1rem] font-extrabold">
          {filled ? `اكتملت الوحدات ${needed} من ${needed}` : `${pledged} من ${needed} وحدات لها متبرع`}
        </h2>
        <TrustBadge level={trust} />
      </div>
      <div
        role="progressbar"
        aria-label="الوحدات التي لها متبرع"
        aria-valuemin={0}
        aria-valuemax={needed}
        aria-valuenow={pledged}
        className="bg-line-2 hc:border mt-3 h-3 overflow-hidden rounded-full"
      >
        <div className="bg-urgent h-full rounded-full" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-tiny text-ink-2 mt-2">{note}</p>
    </section>
  );
}
