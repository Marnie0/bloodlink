import { Link } from 'react-router-dom';
import { HeartHandshake } from 'lucide-react';
import EmptyState from '@/components/ui/EmptyState';
import { buttonClass } from '../donorStyles';

// A logged-in account without the donor role (a requester only) opened a donor page
export default function NotDonorState() {
  return (
    <div className="mx-auto max-w-310 px-4 py-10 md:px-6">
      <div className="rounded-card border-line bg-surface shadow-card border">
        <EmptyState
          icon={HeartHandshake}
          title="هذه الصفحة للمتبرعين"
          actions={
            <Link to="/requests" className={buttonClass('primary', 'sm')}>
              طلباتي
            </Link>
          }
        >
          حسابك مسجّل كصاحب طلب. الطلبات القريبة والشهادة وسجل التبرعات تظهر لحسابات المتبرعين فقط.
        </EmptyState>
      </div>
    </div>
  );
}
