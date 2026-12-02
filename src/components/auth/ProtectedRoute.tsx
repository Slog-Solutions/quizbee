import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';

interface ProtectedRouteProps {
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, currentUser, isLoadingAuth } = useQuizbee();
  const location = useLocation();

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] text-[#3D172D]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-[#FF319F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-[#756873]">Verifying workspace session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};

export const RequireAuth = ProtectedRoute;
