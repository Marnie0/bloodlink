import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import { Droplet } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const links = [
  { to: '/', label: 'الرئيسية', end: true },
  { to: '/donor/requests', label: 'الطلبات القريبة', end: true },
  { to: '/donor/history', label: 'تبرعاتي' },
  { to: '/requests', label: 'طلباتي', end: true },
  { to: '/hospital', label: 'بوابة المستشفى الشريك', role: 'hospital' },
  { to: '/terms', label: 'شروط الاستخدام' },
];

export default function MainNav() {
  const { user } = useAuth();
  const visible = links.filter((link) => !link.role || user?.roles.includes(link.role));
  return (
    <nav
      aria-label="القائمة الرئيسية"
      className="bg-navy border-gold hc:bg-black hidden border-b-2 lg:block dark:bg-[#102236]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2">
          {visible.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                clsx(
                  'focus-visible:outline-gold rounded-full px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
                  isActive
                    ? 'hc:text-black bg-white font-semibold text-[#0E2A47]'
                    : 'font-medium text-white hover:bg-white/10',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
        <NavLink
          to="/requests/new"
          className={({ isActive }) =>
            clsx(
              'btn rounded-full border-0',
              isActive
                ? 'hc:text-black hover:bg-urgent bg-white font-semibold text-[#0E2A47] hover:text-white'
                : 'bg-urgent text-white',
            )
          }
        >
          <Droplet className="size-4" />
          تقديم طلب الدم
        </NavLink>
      </div>
    </nav>
  );
}
