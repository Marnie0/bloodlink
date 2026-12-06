import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Droplet } from 'lucide-react';
import Breadcrumb from '@/components/ui/Breadcrumb';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import Notice from '@/components/ui/Notice';
import PageHeader from '@/components/ui/PageHeader';
import Panel from '@/components/ui/Panel';
import TableSkeleton from '@/components/ui/TableSkeleton';
import { buttonClass } from '@/pages/donor/donorStyles';
import { formatNumber } from '@/pages/donor/donorFormat';
import MyRequestsTable from './components/MyRequestsTable';
import { getMyRequests } from './requesterData';
import { requestState } from './requestState';

const FILTERS = [
  { name: 'all', label: 'الكل' },
  { name: 'active', label: 'نشطة' },
  { name: 'awaiting', label: 'بانتظار تأكيدي' },
  { name: 'closed', label: 'مغلقة' },
];

export default function MyRequestsPage() {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let ignore = false;
    getMyRequests()
      .then((data) => {
        if (!ignore) setRequests(data);
      })
      .catch((err) => {
        if (!ignore) setError(err);
      });
    return () => {
      ignore = true;
    };
  }, [attempt]);

  function retry() {
    setError(null);
    setRequests(null);
    setAttempt((a) => a + 1);
  }

  const list = requests ?? [];
  const countIn = (name) =>
    name === 'all' ? list.length : list.filter((r) => requestState(r).group === name).length;
  const shown = filter === 'all' ? list : list.filter((r) => requestState(r).group === filter);
  const awaitingCount = countIn('awaiting');

  // Only one of: error / loading / no requests at all / empty filter / the table
  let content;
  if (error) {
    content = (
      <ErrorState title="تعذّر تحميل طلباتك" onRetry={retry}>
        حدثت مشكلة في الاتصال. طلباتك لم تتأثر، حاول مرة أخرى.
      </ErrorState>
    );
  } else if (!requests) {
    content = <TableSkeleton label="جارٍ تحميل طلباتك…" />;
  } else if (list.length === 0) {
    content = (
      <EmptyState
        icon={Droplet}
        title="لم تقدّم أي طلب دم بعد"
        actions={
          <Link to="/requests/new" className={buttonClass('primary', 'sm')}>
            تقديم طلب دم
          </Link>
        }
      >
        عندما تقدّم طلباً، سيظهر هنا لتتابع المتبرعين وتؤكد التبرع. الطلب مجاني ويحتاج ورقة رسمية من المستشفى.
      </EmptyState>
    );
  } else if (shown.length === 0) {
    content = (
      <p className="text-ink-2 px-[18px] py-8 text-center text-[0.9rem]">لا توجد طلبات في هذا القسم.</p>
    );
  } else {
    content = <MyRequestsTable requests={shown} />;
  }

  return (
    <div>
      <div className="mx-auto max-w-310 px-4 md:px-6">
        <Breadcrumb items={[{ label: 'الرئيسية', to: '/' }, { label: 'طلباتي' }]} />
        <PageHeader
          title="طلباتي"
          subtitle="كل طلبات الدم التي قدّمتها. افتح أي طلب لمتابعة المتبرعين أو تأكيد التبرع."
          chips={
            list.length > 0 && (
              <Link to="/requests/new" className={buttonClass('primary', 'sm')}>
                <Droplet className="size-4" aria-hidden="true" />
                طلب دم جديد
              </Link>
            )
          }
        />
      </div>

      <div className="mx-auto max-w-310 px-4 pt-[22px] pb-10 md:px-6">
        {awaitingCount > 0 && (
          <Notice
            tone="warn"
            title={
              awaitingCount === 1
                ? 'طلب واحد ينتظر تأكيدك'
                : `${formatNumber(awaitingCount)} طلبات تنتظر تأكيدك`
            }
          >
            متبرع أكّد أنه تبرّع. أكّد أنت أيضاً من زر «تأكيد التبرع» لإغلاق الطلب.
          </Notice>
        )}

        <Panel
          title="طلباتك"
          meta={requests && <span className="text-tiny text-ink-3">{formatNumber(list.length)} طلبات</span>}
        >
          {list.length > 0 && (
            <div
              role="group"
              aria-label="تصفية"
              className="border-line-2 flex gap-2 overflow-x-auto border-b px-[18px] py-3.5"
            >
              {FILTERS.map((f) => {
                const isSelected = f.name === filter;
                return (
                  <button
                    key={f.name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setFilter(f.name)}
                    className={`font-body cursor-pointer rounded-full border px-3.5 py-1.5 text-[0.82rem] leading-normal font-medium whitespace-nowrap ${
                      isSelected ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-ink-2'
                    }`}
                  >
                    {f.label} · {formatNumber(countIn(f.name))}
                  </button>
                );
              })}
            </div>
          )}
          {content}
        </Panel>
      </div>
    </div>
  );
}
