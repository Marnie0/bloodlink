import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ClipboardList, Droplet, Hospital, MapPin, Search, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { arNum } from './homeFormat';
import { usePublicStats } from './usePublicStats';
import { useUrgentRequests } from './useUrgentRequests';
import HomeHero from './components/HomeHero';
import HowItWorks from './components/HowItWorks';
import PageFeedback from './components/PageFeedback';
import PartnerHospitals from './components/PartnerHospitals';
import PlatformStats from './components/PlatformStats';
import RulesBar from './components/RulesBar';
import ServiceTile from './components/ServiceTile';
import TrustLevels from './components/TrustLevels';
import TypeFilter from './components/TypeFilter';
import UrgentCard from './components/UrgentCard';

// The lookup lives in the hero, so this tile just moves focus there instead of changing page
function focusLookup(event) {
  event.preventDefault();
  document.getElementById('ref')?.focus();
}

// SRV-02 depends on who is looking: guests sign up, donors see nearby requests,
// hospital staff go to their portal, everyone else to their own requests
function accountTile(user) {
  if (!user)
    return {
      to: '/signup',
      icon: UserPlus,
      title: 'تسجيل متبرع',
      text: 'أنشئ حساباً وارفع شهادة فصيلة الدم.',
      meta: '١٠ دقائق · مجاناً',
      cta: 'ابدأ',
    };
  if (user.roles.includes('donor'))
    return {
      to: '/donor/requests',
      icon: MapPin,
      title: 'الطلبات القريبة',
      text: 'طلبات نشطة قريبة منك تناسب فصيلتك.',
      meta: 'لحسابك',
      cta: 'تصفّح',
    };
  if (user.roles.includes('hospital') && !user.roles.includes('requester'))
    return {
      to: '/hospital',
      icon: Hospital,
      title: 'بوابة المستشفى',
      text: 'وصول المتبرعين اليوم والأوراق التي تنتظر التأكيد.',
      meta: 'لحسابك',
      cta: 'افتح',
    };
  return {
    to: '/requests',
    icon: ClipboardList,
    title: 'طلباتي',
    text: 'تابع حالة طلباتك والمتبرعين الذين وافقوا.',
    meta: 'لحسابك',
    cta: 'عرض',
  };
}

export default function HomePage() {
  const { user } = useAuth();
  const { hash } = useLocation();
  const stats = usePublicStats();
  const urgent = useUrgentRequests();

  // Links like "/#partners" or "/#ref" (from the header search): scroll to that part,
  // and put the cursor in it if it's a field
  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (target instanceof HTMLInputElement) target.focus();
    else target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  return (
    <>
      <HomeHero activeRequests={stats?.activeRequests} partnerHospitals={stats?.partnerHospitals} />

      <div className="mx-auto max-w-7xl px-4 pb-10">
        <div className="relative z-2 -mt-[72px] grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <UrgentCard phase={urgent.phase} requests={urgent.requests} />

          <ServiceTile
            primary
            to="/requests/new"
            code="SRV-01"
            icon={Droplet}
            title="طلب دم"
            text="لمريض في مستشفى، بورقة رسمية تثبت الاحتياج."
            meta="فوري · مجاناً"
            cta="ابدأ الخدمة"
          />
          <ServiceTile code="SRV-02" {...accountTile(user)} />
          <ServiceTile
            to="/"
            onClick={focusLookup}
            code="SRV-03"
            icon={Search}
            title="الاستعلام عن طلب"
            text="بالرقم المرجعي، بدون تسجيل."
            meta="بدون حساب"
            cta="استعلم"
          />
          <ServiceTile
            to="/#partners"
            code="SRV-04"
            icon={Hospital}
            title="المستشفيات الشريكة"
            text="المستشفيات التي تؤكد التبرعات على المنصة."
            meta={`${arNum(stats?.partnerHospitals)} مستشفى`}
            cta="تصفّح"
          />

          <TypeFilter counts={stats?.activeByType ?? {}} />
          <PlatformStats stats={stats ?? {}} />
          <HowItWorks />
          <TrustLevels />
          <RulesBar />
        </div>

        <PartnerHospitals />
        <PageFeedback />
      </div>
    </>
  );
}
