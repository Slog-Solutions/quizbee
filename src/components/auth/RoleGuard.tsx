import React from 'react';
import { Outlet } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { UserRole } from '../../types';
import { computeEffectivePermissions, type Permission } from '../../../shared/permissions';
import { AccessDeniedPage } from '../../pages/auth/AccessDeniedPage';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children?: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const { currentUser, isLoadingAuth } = useQuizbee();

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] text-[#3D172D]">
        <div className="w-8 h-8 border-4 border-[#FF319F] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentUser) {
    return <AccessDeniedPage requiredRoles={allowedRoles} currentRole="learner" />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return <AccessDeniedPage requiredRoles={allowedRoles} currentRole={currentUser.role} />;
  }

  return children ? <>{children}</> : <Outlet />;
};

interface RequirePermissionProps {
  permission: Permission | Permission[];
  children?: React.ReactNode;
}

export const RequirePermission: React.FC<RequirePermissionProps> = ({ permission, children }) => {
  const { currentUser, permissions, isLoadingAuth } = useQuizbee();

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] text-[#3D172D]">
        <div className="w-8 h-8 border-4 border-[#FF319F] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const effective = permissions.length > 0 ? permissions : computeEffectivePermissions(currentUser);
  const required = Array.isArray(permission) ? permission : [permission];
  if (!currentUser || !required.every((perm) => effective.includes(perm))) {
    return <AccessDeniedPage requiredRoles={[]} currentRole={currentUser?.role || 'learner'} />;
  }

  return children ? <>{children}</> : <Outlet />;
};

export const RequireRole = RoleGuard;
