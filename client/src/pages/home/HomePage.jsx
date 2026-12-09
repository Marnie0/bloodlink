import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Droplet, Hospital, Search, UserPlus } from 'lucide-react';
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

export default function HomePage() {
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
          <ServiceTile
            to="/signup"
            code="SRV-02"
            icon={UserPlus}
            title="تسجيل متبرع"
            text="أنشئ حساباً وارفع شهادة فصيلة الدم."
            meta="١٠ دقائق · مجاناً"
            cta="ابدأ"
          />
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
