import Notice from '@/components/ui/Notice';
import Ref from '@/components/ui/Ref';
import QrTicket from './QrTicket';
import NoQrCard from './NoQrCard';
import ArrivalSteps from './ArrivalSteps';

export default function AcceptedView({ request, firstName, guide, busy, onCancel, onSelfConfirm }) {
  const { hospital, donation } = request;
  const { location, name, address } = hospital;
  const destination = location ? `${location.lat},${location.lng}` : `${name} ${address ?? ''}`;
  const directionsHref = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;

  return (
    <div className="grid gap-[18px]">
      <Notice tone="ok" title={`تم تسجيل موافقتك${firstName ? ` - شكراً لك يا ${firstName}` : ''}`}>
        {hospital.partner ? (
          <>
            أبلغنا صاحب الطلب. رقم الموعد <Ref>{donation.code}</Ref>
          </>
        ) : (
          'أبلغنا صاحب الطلب، ورقمه ظاهر لك الآن للتنسيق.'
        )}
      </Notice>

      <div className="grid gap-[18px] md:grid-cols-[300px_minmax(0,1fr)]">
        {hospital.partner ? (
          <QrTicket donation={donation} hospitalName={hospital.name} />
        ) : (
          <NoQrCard
            hospitalName={hospital.name}
            confirmed={donation.donorConfirmed === 'donated'}
            confirming={busy === 'confirm'}
            onConfirm={onSelfConfirm}
          />
        )}
        <ArrivalSteps
          guide={guide}
          summary={hospital.partner ? donation.summary : []}
          directionsLabel="الاتجاهات"
          directionsHref={directionsHref}
          cancelling={busy === 'cancel'}
          onCancel={onCancel}
        />
      </div>
    </div>
  );
}
