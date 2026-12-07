import { adminClasses as ui, toneClasses as tones } from './adminClasses';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpLeft,
  Clock3,
  Droplets,
  FileCheck2,
  Flag,
  Hospital,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAdmin } from './AdminContext';
import { Badge, EmptyState, Panel, LoadingState, ErrorState } from './AdminUI';
import { formatDate, formatNumber } from './adminData';
import { useAuth } from '@/context/AuthContext';

export default function AdminDashboardPage() {
  const { overview } = useAdmin();
  const { user } = useAuth();
  if (overview.loading) return <LoadingState />;
  if (overview.error) return <ErrorState error={overview.error} onRetry={overview.refresh} />;
  const data = overview.data;
  if (!data) return null;
  const { statistics, needsAttention, demoFields } = data;
  const queues = [
    {
      title: 'أوراق تحتاج إلى مراجعتك',
      count: needsAttention.pendingPapers,
      text: 'مستندات تعذّر فحصها آليًا',
      to: '/admin/papers',
      icon: FileCheck2,
      tone: 'info',
    },
    {
      title: 'بلاغات بانتظار الإجراء',
      count: needsAttention.openReports,
      text: 'راجع التفاصيل واتخذ القرار',
      to: '/admin/reports',
      icon: Flag,
      tone: 'danger',
    },
    {
      title: 'طلبات شراكة جديدة',
      count: needsAttention.pendingHospitals,
      text: 'مستشفيات ترغب في الانضمام',
      to: '/admin/hospitals',
      icon: Hospital,
      tone: 'teal',
    },
  ];
  const stats = [
    {
      title: 'طلبات الدم النشطة',
      value: formatNumber(statistics.activeRequests),
      label: 'تحتاج إلى متبرعين الآن',
      icon: Droplets,
      tone: 'danger',
    },
    {
      title: 'المتبرعون المسجّلون',
      value: formatNumber(statistics.registeredDonors),
      label: `${formatNumber(statistics.verifiedDonors)} متبرعين موثّقين${demoFields.includes('verifiedDonors') ? ' · قيمة توضيحية' : ''}`,
      icon: Users,
      tone: 'teal',
    },
    {
      title: 'متوسط أول استجابة',
      value: formatNumber(statistics.averageFirstResponseMinutes),
      unit: 'دقيقة',
      label: `من نشر الطلب حتى أول قبول${demoFields.includes('averageFirstResponseMinutes') ? ' · قيمة توضيحية' : ''}`,
      icon: Clock3,
      tone: 'info',
    },
    {
      title: 'البلاغات المفتوحة',
      value: formatNumber(queues[1].count),
      label: `${formatNumber(statistics.bannedUsers)} حسابات محظورة حاليًا`,
      icon: Flag,
      tone: 'warn',
    },
  ];
  const pendingPapers = data.latestPendingPapers;
  return (
    <>
      <div className={ui.sectionHeading}>
        <div>
          <h2>أهلًا {user.name?.split(' ')[0] || 'بك'}، يوم جديد وفرصة للمساعدة</h2>
          <p>إليك ملخص المنصة وما يحتاج إلى متابعتك.</p>
        </div>
        <Badge tone="neutral">{demoFields.length ? 'تتضمن قيمًا توضيحية محددة' : 'إحصائيات المنصة'}</Badge>
      </div>
      <div className={ui.stats}>
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <section className={ui.stat} key={stat.title}>
              <div className={ui.statTop}>
                <span>{stat.title}</span>
                <span className={`${ui.iconTile} ${tones[stat.tone]}`}>
                  <Icon size={21} />
                </span>
              </div>
              <div className={ui.statValue}>
                {stat.value}
                <small>{stat.unit}</small>
              </div>
              <p>{stat.label}</p>
            </section>
          );
        })}
      </div>
      <h2 className={ui.sectionTitle}>
        يحتاج إلى اهتمامك
        <span />
      </h2>
      <div className={ui.queueGrid}>
        {queues.map((queue) => {
          const Icon = queue.icon;
          return (
            <Link className={ui.queue} key={queue.to} to={queue.to}>
              <div className={ui.queueTop}>
                <span className={`${ui.iconTile} ${tones[queue.tone]}`}>
                  <Icon size={22} />
                </span>
                <strong>{formatNumber(queue.count)}</strong>
              </div>
              <h3>{queue.title}</h3>
              <p>{queue.text}</p>
              <span className={ui.queueLink}>
                فتح قائمة المراجعة
                <ArrowLeft size={17} />
              </span>
            </Link>
          );
        })}
      </div>
      <div className={ui.dashboardGrid}>
        <Panel
          title="أحدث الأوراق المعلّقة"
          aside={
            <Link className={ui.textLink} to="/admin/papers">
              عرض الكل
              <ArrowLeft size={15} />
            </Link>
          }
        >
          {pendingPapers.length ? (
            <div className={ui.pendingList}>
              {pendingPapers.slice(0, 3).map((item) => (
                <Link key={item.id} className={ui.pendingItem} to={`/admin/papers?review=${item.id}`}>
                  <span className={ui.fileIcon}>
                    <FileCheck2 size={22} />
                  </span>
                  <div>
                    <b>{item.name}</b>
                    <small>
                      {item.type} · {item.hospital}
                    </small>
                    <span className={ui.ref}>{item.reference}</span>
                  </div>
                  <span className={ui.pendingEnd}>
                    <Badge tone={item.urgent ? 'danger' : 'warn'}>
                      {item.urgent ? 'عاجل' : 'مراجعة يدوية'}
                    </Badge>
                    <ArrowUpLeft size={18} />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="انتهيت من مراجعة الأوراق" text="لا توجد أوراق بانتظار المراجعة حاليًا." />
          )}
        </Panel>
        <Panel title="آخر إجراءات الإدارة" aside={<span className={ui.small}>سجل الإدارة</span>}>
          {!data.activities.length && (
            <EmptyState title="لا توجد إجراءات مسجّلة" text="تظهر هنا قرارات الإدارة المسجّلة على الخادم." />
          )}
          <ol className={ui.timeline}>
            {data.activities.slice(0, 4).map((item) => (
              <li key={item.id}>
                <span className={`${ui.timelineDot} ${tones[item.tone]}`} />
                <div>
                  <p>{item.text}</p>
                  <time dateTime={item.date}>{formatDate(item.date, true)}</time>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
      <div className={ui.guidance}>
        <ShieldCheck size={29} />
        <div>
          <h3>مراجعة دقيقة، ومجتمع أكثر أمانًا</h3>
          <p>قبول الورقة قرار مراجعة إدارية للمستند، ولا يُعد تحققًا طبيًا أو تأكيدًا لصلاحية التبرع.</p>
        </div>
        <Link to="/admin/papers" className={`${ui.btn} ${ui.btnOutline} ${ui.btnSmall}`}>
          مراجعة الأوراق
          <ArrowLeft size={15} />
        </Link>
      </div>
    </>
  );
}
