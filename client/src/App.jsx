import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import UtilityBar from '@/components/layout/UtilityBar';
import AdminLayout from '@/pages/admin/AdminLayout';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import BottomTabBar from '@/components/layout/BottomTabBar';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import HomePage from '@/pages/home/HomePage';
import SignupPage from '@/pages/auth/SignupPage';
import LoginPage from '@/pages/auth/LoginPage';
import TermsPage from '@/pages/static/TermsPage';
import NotFoundPage from '@/pages/static/NotFoundPage';
import DonorRequestsPage from '@/pages/donor/DonorRequestsPage';
import RequestDetailsPage from '@/pages/donor/RequestDetailsPage';
import CertificatePage from '@/pages/donor/CertificatePage';
import DonationHistoryPage from '@/pages/donor/DonationHistoryPage';
import NewRequestPage from '@/pages/requester/NewRequestPage';
import MyRequestsPage from '@/pages/requester/MyRequestsPage';
import RequestProgressPage from '@/pages/requester/RequestProgressPage';
import ConfirmDonationPage from '@/pages/requester/ConfirmDonationPage';
import { HospitalProvider } from '@/pages/hospital/HospitalContext';
import HospitalDashboardPage from '@/pages/hospital/HospitalDashboardPage';
import HospitalPapersPage from '@/pages/hospital/HospitalPapersPage';
import HospitalJoinPage from '@/pages/hospital/HospitalJoinPage';
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage';
import AdminPapersPage from '@/pages/admin/AdminPapersPage';
import AdminReportsPage from '@/pages/admin/AdminReportsPage';
import AdminHospitalsPage from '@/pages/admin/AdminHospitalsPage';
import DonorLayout from '@/pages/donor/DonorLayout';

function HospitalPortalLayout() {
  return (
    <HospitalProvider>
      <Outlet />
    </HospitalProvider>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  const isHospitalJoin = pathname === '/hospital/join' || pathname.startsWith('/hospital/join/');
  const isHospitalPortal = (pathname === '/hospital' || pathname.startsWith('/hospital/')) && !isHospitalJoin;

  return (
    <div className="flex min-h-dvh flex-col">
      {!isAdmin && <UtilityBar />}
      {!isAdmin && <Header />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="signup" element={<SignupPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="terms" element={<TermsPage />} />

          <Route path="hospital/join" element={<HospitalJoinPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="donor" element={<DonorLayout />}>
              <Route path="requests" element={<DonorRequestsPage />} />
              <Route path="requests/:id" element={<RequestDetailsPage />} />
              <Route path="certificate" element={<CertificatePage />} />
              <Route path="history" element={<DonationHistoryPage />} />
            </Route>

            <Route path="requests">
              <Route index element={<MyRequestsPage />} />
              <Route path="new/:step?" element={<NewRequestPage />} />
              <Route path=":id" element={<RequestProgressPage />} />
              <Route path=":id/confirm" element={<ConfirmDonationPage />} />
            </Route>

            <Route element={<ProtectedRoute role="hospital" />}>
              <Route path="hospital" element={<HospitalPortalLayout />}>
                <Route index element={<HospitalDashboardPage />} />
                <Route path="papers" element={<HospitalPapersPage />} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute role="admin" />}>
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="papers" element={<AdminPapersPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="hospitals" element={<AdminHospitalsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && !isHospitalPortal && <BottomTabBar />}
    </div>
  );
}
