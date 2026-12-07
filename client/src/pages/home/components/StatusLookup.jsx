import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import Ltr from '@/components/ui/Ltr';
import Notice from '@/components/ui/Notice';
import { arNum } from '../homeFormat';

const REF = /^BL-\d{4}-\d{6}$/;

// What the lookup says for each request status
const STATUS_TEXT = {
  pending: { tone: 'info', label: 'قيد المراجعة', summary: () => 'يظهر للمتبرعين بعد قبول الورقة' },
  approved: {
    tone: 'ok',
    label: 'نشط',
    summary: (data) => `${arNum(data.pledgedUnits)} من ${arNum(data.units)} وحدات لها متبرعون`,
  },
  completed: { tone: 'info', label: 'مغلق', summary: () => 'اكتمل الطلب وأُغلق' },
  rejected: { tone: 'info', label: 'مغلق', summary: () => 'لم تُقبل الورقة الرسمية' },
  cancelled: { tone: 'info', label: 'مغلق', summary: () => 'أُلغي الطلب' },
  expired: { tone: 'info', label: 'مغلق', summary: () => 'انتهت مدة الطلب' },
};
const UNKNOWN = { tone: 'info', label: '', summary: () => '' };

// GET /api/requests/:ref/status (public, no login). null = no request with this code
async function findRequest(ref) {
  const response = await fetch(`/api/requests/${encodeURIComponent(ref)}/status`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  return body.data;
}

export default function StatusLookup() {
  const [ref, setRef] = useState('');
  const [state, setState] = useState({ status: 'idle' });
  const loading = state.status === 'loading';
  const shown = state.status === 'found' ? (STATUS_TEXT[state.data.status] ?? UNKNOWN) : null;

  async function handleSubmit(event) {
    event.preventDefault();
    const clean = ref.trim();
    if (!REF.test(clean)) {
      setState({ status: 'invalid' });
      return;
    }
    setState({ status: 'loading' });
    try {
      const found = await findRequest(clean);
      setState(found ? { status: 'found', data: found } : { status: 'notFound' });
    } catch {
      setState({ status: 'error' });
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-hero bg-surface/75 text-ink hc:bg-surface border border-white/40 p-5 shadow-[0_20px_50px_-20px_rgba(0,0,0,.5)] backdrop-blur-[18px]"
    >
      <h2 className="text-[1.05rem] font-bold">الاستعلام عن حالة طلب</h2>
      <p className="text-ink-2 mt-0.5 mb-3 text-[0.82rem]">
        أدخل الرقم المرجعي المرسل إليك في رسالة نصية عند تقديم الطلب.
      </p>

      <label htmlFor="ref" className="sr-only">
        الرقم المرجعي
      </label>
      <div className="flex items-center gap-2.5">
        <input
          id="ref"
          dir="ltr"
          value={ref}
          onChange={(e) => setRef(e.target.value.toUpperCase())}
          placeholder="BL-2026-000000"
          autoComplete="off"
          aria-describedby="ref-result"
          aria-invalid={state.status === 'invalid' || undefined}
          className="rounded-field border-line bg-surface-2 focus:border-navy min-w-0 flex-1 border px-3 py-2.5 text-start"
        />
        <button
          type="submit"
          disabled={loading}
          aria-busy={loading || undefined}
          className="bg-navy hover:bg-navy-2 rounded-field hc:border-2 hc:border-ink inline-flex min-h-11 items-center gap-2 px-5 py-2.5 text-[0.92rem] font-semibold text-white disabled:opacity-70"
        >
          {loading && (
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          )}
          استعلام
        </button>
      </div>

      <div id="ref-result" aria-live="polite" className="mt-3 empty:hidden">
        {shown && (
          <Notice
            tone={shown.tone}
            small
            className=""
            title={
              <>
                الطلب <Ltr bold>{state.data.referenceCode}</Ltr> {shown.label}
              </>
            }
          >
            {state.data.hospital?.name ?? 'مستشفى غير مسجل'} · فصيلة <Ltr>{state.data.bloodType}</Ltr> ·{' '}
            {shown.summary(state.data)}
          </Notice>
        )}
        {state.status === 'invalid' && (
          <Notice tone="warn" small className="">
            الصيغة الصحيحة: <Ltr>BL-2026-000000</Ltr>
          </Notice>
        )}
        {state.status === 'notFound' && (
          <Notice tone="warn" small className="">
            لم نجد طلباً بهذا الرقم. تأكد من الرقم في الرسالة النصية.
          </Notice>
        )}
        {state.status === 'error' && (
          <Notice tone="err" small className="">
            تعذّر الاستعلام الآن، جرّب بعد قليل.
          </Notice>
        )}
      </div>
    </form>
  );
}
