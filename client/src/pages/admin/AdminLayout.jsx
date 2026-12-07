import { adminClasses as ui } from './adminClasses';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  FileCheck2,
  Flag,
  HeartPulse,
  Hospital,
  LayoutDashboard,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import AdminProvider from './AdminProvider';
import { useAdmin } from './AdminContext';
import { formatNumber } from './adminData';
import { ErrorState } from './AdminUI';
import { useAuth } from '@/context/AuthContext';

const pages = [
  {
    to: '/admin',
    title: 'لوحة الإدارة',
    subtitle: 'نظرة واضحة على المنصة، ومتابعة كل ما يحتاج إلى اهتمامك.',
    icon: LayoutDashboard,
    short: 'نظرة عامة',
  },
  {
    to: '/admin/papers',
    title: 'مراجعة الأوراق',
    subtitle: 'راجع الأوراق التي تحتاج إلى تدقيق يدوي، وسجّل قرارك وسببه.',
    icon: FileCheck2,
    short: 'مراجعة الأوراق',
    collection: 'papers',
  },
  {
    to: '/admin/reports',
    title: 'البلاغات والحظر',
    subtitle: 'راجع البلاغات، واتخذ الإجراء المناسب للحفاظ على مجتمع آمن.',
    icon: Flag,
    short: 'البلاغات والحظر',
    collection: 'reports',
  },
  {
    to: '/admin/hospitals',
    title: 'اعتماد المستشفيات',
    subtitle: 'راجع طلبات الشراكة وبيانات المنشآت قبل اعتمادها.',
    icon: Hospital,
    short: 'اعتماد المستشفيات',
    collection: 'hospitals',
  },
];
function AdminShell() {
  const { pathname } = useLocation();
  const page = pages.find((entry) => entry.to === pathname.replace(/\/$/, '')) || pages[0];
  const { overview, notice } = useAdmin();
  const { user } = useAuth();
  const attention = overview.data?.needsAttention;
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );
  useEffect(() => {
    // Clear preferences left by the removed font-size and contrast controls.
    document.documentElement.classList.remove('fs-s', 'fs-l', 'hc');
  }, []);
  const pendingCount = attention?.total;
  useEffect(() => {
    const previous = document.title;
    document.title = `${page.title} · رابط الحياة`;
    return () => {
      document.title = previous;
    };
  }, [page.title]);
  function changeTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }
  return (
    <div className={ui.app} dir="rtl">
      <a className={ui.skip} href="#admin-content">
        انتقل إلى المحتوى
      </a>
      <div className={ui.utility}>
        <div className={ui.container}>
          <span>
            <ShieldCheck size={14} /> بوابة إدارة رابط الحياة
          </span>
          <div className={ui.utilityControls}>
            <button
              onClick={changeTheme}
              aria-label={theme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </div>
      <header className={ui.header}>
        <div className={ui.container}>
          <Link className={ui.brand} to="/">
            <span className={ui.brandMark}>
              <HeartPulse size={29} />
            </span>
            <span>
              <strong>رابط الحياة</strong>
              <small>خدمات رقمية لربط المرضى بمتبرعي الدم</small>
              <em>BLOODLINK · EVERY DROP MATTERS</em>
            </span>
          </Link>
          <div className={ui.headerActions}>
            <span className={ui.adminUser}>
              <span className={ui.avatar}>{user.name?.trim().slice(0, 2) || 'إ'}</span>
              <span>
                <b>{user.name}</b>
                <small>مسؤول النظام</small>
              </span>
            </span>
          </div>
        </div>
      </header>
      <div className={ui.navband}>
        <div className={ui.container}>
          <span>
            <ShieldCheck size={18} /> مركز إدارة المنصة
          </span>
          <span className={ui.navbandNote}>معًا، نجعل كل فرصة للتبرع أكثر أمانًا</span>
        </div>
      </div>
      <div className={ui.container}>
        <nav className={ui.breadcrumb} aria-label="مسار التنقل">
          <Link to="/">الرئيسية</Link>
          <span>‹</span>
          <Link to="/admin">بوابة الإدارة</Link>
          {pathname !== '/admin' && (
            <>
              <span>‹</span>
              <span aria-current="page">{page.title}</span>
            </>
          )}
        </nav>
        <div className={ui.pageHead}>
          <div>
            <span className={ui.eyebrow}>
              <span className={ui.dot} /> إدارة المنصة
            </span>
            <h1>{page.title}</h1>
            <p>{page.subtitle}</p>
          </div>
          <span className={ui.headChip}>
            <ShieldCheck size={17} /> {formatNumber(pendingCount)} عناصر بانتظار المراجعة
          </span>
        </div>
        <div className={ui.workspace}>
          <aside className={ui.sidebar}>
            <div className={ui.sidebarLabel}>مساحة الإدارة</div>
            <nav aria-label="صفحات الإدارة">
              {pages.map((entry) => {
                const Icon = entry.icon;
                const count = entry.collection
                  ? attention?.[
                      { papers: 'pendingPapers', reports: 'openReports', hospitals: 'pendingHospitals' }[
                        entry.collection
                      ]
                    ]
                  : null;
                return (
                  <NavLink
                    end={entry.to === '/admin'}
                    key={entry.to}
                    to={entry.to}
                    className={({ isActive }) => `${ui.navItem} ${isActive ? ui.active : ''}`}
                  >
                    <Icon size={19} />
                    <span>{entry.short}</span>
                    {count !== null && <span className={ui.navCount}>{formatNumber(count)}</span>}
                  </NavLink>
                );
              })}
            </nav>
            <div className={ui.sidebarFoot}>
              <ShieldCheck size={23} />
              <h3>الثقة تبدأ بالمراجعة</h3>
              <p>كل ورقة تراجعها، وكل بلاغ تتعامل معه، يقرّب المساعدة ممن يحتاجها.</p>
            </div>
          </aside>
          <div id="admin-content" tabIndex={-1} className={ui.content}>
            {overview.error && pathname !== '/admin' && (
              <ErrorState error={overview.error} onRetry={overview.refresh} />
            )}
            <Outlet />
          </div>
        </div>
        <footer className={ui.footer}>
          <span>© {new Date().getFullYear()} رابط الحياة · كل قطرة تصنع فرقًا</span>
          <span>التبرع مجاني · اللقاء داخل المستشفى · القرار الطبي للمستشفى</span>
        </footer>
      </div>
      <div role="status" aria-live="polite" className={`${ui.toast} ${notice ? ui.toastVisible : ''}`}>
        {notice && (
          <>
            <CheckCircle2 size={21} />
            <span>{notice}</span>
          </>
        )}
      </div>
    </div>
  );
}
export default function AdminLayout() {
  const { user } = useAuth();
  if (!user?.roles?.includes('admin'))
    return (
      <div className="mx-auto max-w-3xl p-6" dir="rtl">
        <ErrorState error={{ message: 'هذه الصفحة متاحة لمسؤولي الإدارة فقط.' }} />
        <Link className={`${ui.btn} ${ui.btnOutline}`} to="/">
          العودة للرئيسية
        </Link>
      </div>
    );
  return (
    <AdminProvider>
      <AdminShell />
    </AdminProvider>
  );
}
