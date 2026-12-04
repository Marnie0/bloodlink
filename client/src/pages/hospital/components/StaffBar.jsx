import { Building2, ShieldCheck, UserCheck } from 'lucide-react';
import Ltr from '@/components/ui/Ltr';
import { HOSPITAL_INFO } from '../hospitalData';
import { IS_MOCK_MODE } from '../hospitalApi';

export default function StaffBar({ hospital }) {
  const activeHospital = hospital ?? (IS_MOCK_MODE ? HOSPITAL_INFO : null);

  if (!activeHospital) {
    return (
      <div
        className="border-line bg-surface hc:border-b-2 border-b text-[0.8rem]"
        aria-busy="true"
      >
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="bg-surface-2 h-6 w-52 animate-pulse rounded-md" />
          <div className="bg-surface-2 h-4 w-40 animate-pulse rounded-md" />
        </div>
      </div>
    );
  }

  const staffName = activeHospital.staff?.name;
  const staffRole = activeHospital.staff?.role;

  return (
    <div className="border-line bg-surface hc:border-b-2 border-b text-[0.8rem]">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        {/* اسم المستشفى وكوده */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-teal-lt text-teal-ink grid size-7 place-items-center rounded-lg">
            <Building2 className="size-4" aria-hidden="true" />
          </span>
          <strong className="font-head text-head font-bold">{activeHospital.name}</strong>
          {activeHospital.id && (
            <span className="border-line bg-surface-2 text-ink-2 rounded-md border px-2 py-0.5 text-[0.72rem]">
              <Ltr bold>{activeHospital.id}</Ltr>
            </span>
          )}
          {activeHospital.active && (
            <span className="bg-ok-lt text-ok inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              مستشفى شريك مفعّل
            </span>
          )}
        </div>

        {/* بيانات الموظف المناوب */}
        {staffName && (
          <div className="text-ink-2 flex items-center gap-2 text-[0.76rem]">
            <UserCheck className="text-teal-ink size-4 shrink-0" aria-hidden="true" />
            <span>
              <b className="text-ink font-semibold">{staffName}</b>
              {staffRole ? ` · ${staffRole}` : ''}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}