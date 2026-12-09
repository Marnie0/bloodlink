import { ArrowLeft, ArrowRight } from 'lucide-react';
import Notice from '@/components/ui/Notice';
import { paperReady, reviewText } from '../requesterRules';
import { buttonClass } from '../requesterStyles';
import Field from './Field';
import FileUpload from './FileUpload';
import StepCard from './StepCard';

function HospitalField({ hospitals, value, onChange }) {
  if (hospitals.phase === 'error') {
    return (
      <div className="sm:col-span-2">
        <Notice tone="err" title="تعذّر تحميل قائمة المستشفيات">
          {hospitals.error.message}{' '}
          <button type="button" onClick={hospitals.retry} className="font-bold underline">
            إعادة المحاولة
          </button>
        </Notice>
      </div>
    );
  }

  const loading = hospitals.phase === 'loading';
  const options = (hospitals.list ?? []).map((hospital) => ({
    value: hospital.id,
    label: `${hospital.name} · ${hospital.area}${hospital.partner ? ' (شريك)' : ''}`,
  }));

  return (
    <div className="sm:col-span-2">
      <Field
        id="hospital"
        label="المستشفى"
        required
        options={options}
        placeholder={loading ? 'جارٍ تحميل المستشفيات…' : 'اختر المستشفى'}
        disabled={loading}
        value={value}
        onChange={onChange}
        hint={
          !loading && options.length === 0
            ? 'لا توجد مستشفيات متاحة الآن. حاول لاحقاً.'
            : 'المستشفى الذي أصدر الورقة، وفيه سيتم التبرع.'
        }
      />
    </div>
  );
}

export default function PaperStep({ draft, hospitals, onFieldChange, onPick, onBack, onNext }) {
  const hospital = hospitals.list?.find((item) => item.id === draft.hospitalId);

  return (
    <div>
      <StepCard title="الخطوة 2 من 4: ورقة المستشفى">
        <div className="grid gap-4 sm:grid-cols-2">
          <HospitalField
            hospitals={hospitals}
            value={draft.hospitalId}
            onChange={(event) => onFieldChange({ hospitalId: event.target.value })}
          />
        </div>

        <p className="mt-5 mb-1.5 text-[0.88rem] font-bold">
          صورة الورقة <span className="text-crimson-ink">*</span>
        </p>
        <p className="text-tiny text-ink-2 mb-3">
          يجب أن يظهر ختم المستشفى واسم المريض والفصيلة وعدد الوحدات بوضوح. JPG أو PNG أو PDF، حتى 4 ميجابايت.
        </p>

        <label className="border-line bg-surface-2 rounded-field mb-3 flex cursor-pointer items-start gap-3 border p-3 text-[0.88rem] font-semibold">
          <input
            type="checkbox"
            checked={draft.consent}
            onChange={(event) => onFieldChange({ consent: event.target.checked })}
            className="accent-navy mt-1 size-4"
          />
          أوافق على أن يراجع فريق BloodLink الورقة، وأن يتحقق المستشفى الشريك من بياناتها. لا تُعرض الورقة لأي
          مستخدم.
        </label>

        <FileUpload file={draft.file} onPick={onPick} disabled={!draft.consent} />
        {!draft.consent && <p className="text-tiny text-ink-3 mt-2">وافق على المراجعة أولًا لرفع الورقة.</p>}

        {hospital && draft.file && (
          <div className="mt-4">
            <Notice tone="info" title="بعد الإرسال">
              {reviewText(hospital)} يُعرض الطلب للمتبرعين بعد قبول الورقة، وتتابع حالته من صفحة الطلب.
            </Notice>
          </div>
        )}
      </StepCard>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className={buttonClass('line')}>
          <ArrowRight className="size-4" aria-hidden="true" />
          السابق: بيانات المريض
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!paperReady(draft)}
          className={buttonClass('primary')}
        >
          التالي: المراجعة
          <ArrowLeft className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
