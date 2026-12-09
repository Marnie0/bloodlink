import { Link } from 'react-router-dom';
import { AlertTriangle, SearchX } from 'lucide-react';

// أول ما الصفحة بتحمّل
export function ProgressSkeleton() {
  return (
    <div aria-busy="true" className="mt-2.5">
      <span className="sr-only">جارٍ تحميل الطلب...</span>
      <div className="bg-line-2 rounded-hero h-28 animate-pulse motion-reduce:animate-none" />
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-4">
          <div className="bg-line-2 rounded-card h-32 animate-pulse motion-reduce:animate-none" />
          <div className="bg-line-2 rounded-card h-56 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="bg-line-2 rounded-card h-64 animate-pulse motion-reduce:animate-none" />
      </div>
    </div>
  );
}

// لما التحميل يفشل ومفيش حاجة نعرضها
// 404/400: رابط غلط · 403: طلب حد تاني · 401: الجلسة انتهت · غير كده: مشكلة اتصال، فيه إعادة محاولة
const VIEWS = {
  notFound: {
    Icon: SearchX,
    title: 'لم نجد هذا الطلب',
    text: 'تأكد من الرابط، أو افتح الطلب من صفحة «طلباتي».',
  },
  notMine: {
    Icon: SearchX,
    title: 'هذه الصفحة لصاحب الطلب فقط',
    text: 'إن أردت التبرع لهذا الطلب، افتحه من صفحة المتبرع.',
  },
  session: { Icon: AlertTriangle, title: 'انتهت جلستك', text: 'سجّل الدخول مرة أخرى لمتابعة طلبك.' },
};

export function ProgressError({ error, id, from, onRetry }) {
  let view = { Icon: AlertTriangle, title: 'تعذّر تحميل حالة الطلب', text: error.message };
  if ([400, 404].includes(error.status)) view = VIEWS.notFound;
  if (error.status === 403) view = VIEWS.notMine;
  if (error.status === 401) view = VIEWS.session;
  const canRetry = ![400, 401, 403, 404].includes(error.status);
  const { Icon } = view;

  const link = 'border-line hover:border-ink-3 rounded-field border px-4 py-2 text-[0.88rem] font-semibold';
  return (
    <div
      role="alert"
      className="bg-surface border-line rounded-card shadow-card mt-2.5 border px-5 py-10 text-center"
    >
      <span className="bg-crimson-lt text-crimson-ink mx-auto mb-3.5 grid size-18 place-items-center rounded-[22px]">
        <Icon className="size-8" aria-hidden="true" />
      </span>
      <h1 className="text-[1.2rem] font-extrabold">{view.title}</h1>
      <p className="text-ink-2 mx-auto mt-1 max-w-md">{view.text}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {canRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="bg-navy rounded-field px-4 py-2 text-[0.88rem] font-semibold text-white"
          >
            إعادة المحاولة
          </button>
        )}
        {error.status === 401 && (
          <Link to="/login" state={{ from }} className={link}>
            تسجيل الدخول
          </Link>
        )}
        {error.status === 403 && (
          <Link to={`/donor/requests/${id}`} className={link}>
            صفحة المتبرع لهذا الطلب
          </Link>
        )}
        <Link to="/requests" className={link}>
          طلباتي
        </Link>
      </div>
    </div>
  );
}
