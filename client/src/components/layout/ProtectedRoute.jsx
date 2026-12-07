import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export default function ProtectedRoute({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Still asking the server who is logged in: don't redirect yet
  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="جاري التحميل">
        <span className="loading loading-spinner loading-md text-navy" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (role && !user.roles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
