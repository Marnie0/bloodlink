import BottomSheet from '@/components/ui/BottomSheet';
import Button from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';

export default function AcceptSheet({ open, onClose, request, items = [], submitting, error, onConfirm }) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      eyebrow={`${request.ref} · ${request.hospital.name}`}
      title="تأكيد الموافقة على التبرع"
      description="بموافقتك نشارك اسمك الأول ورقمك مع صاحب الطلب فقط، ونُصدر لك رقم موعد."
    >
      <ul className="mt-3 grid list-none gap-2 p-0">
        {items.map(({ icon: Icon, text }) => (
          <li
            key={text}
            className="rounded-tile bg-surface-2 text-small flex items-center gap-2.5 px-3.5 py-[11px]"
          >
            <Icon aria-hidden className="text-ok size-[18px] shrink-0" />
            {text}
          </li>
        ))}
      </ul>

      {error && (
        <Notice tone="err" live title="لم نسجّل موافقتك" className="mt-4">
          {error}
        </Notice>
      )}

      <Button block autoFocus loading={submitting} className="mt-4" onClick={onConfirm}>
        أؤكد، أستطيع التبرع
      </Button>
      <Button block variant="ghost" disabled={submitting} className="mt-2" onClick={onClose}>
        إلغاء
      </Button>
    </BottomSheet>
  );
}
