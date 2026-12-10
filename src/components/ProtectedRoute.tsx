import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Spinner } from '@/components/ui/Spinner';

interface Props {
  children: ReactNode;
  adminOnly?: boolean;
}

export function ProtectedRoute({ children, adminOnly = false }: Props) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <Spinner size={32} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (adminOnly && profile && profile.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-bg text-center px-6">
        <h1 className="text-xl font-semibold text-text-main">Access denied</h1>
        <p className="text-text-sub text-sm">
          You don't have permission to view this page. Contact an administrator.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}