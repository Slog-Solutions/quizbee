import React from 'react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { UserRole } from '../../types';
import { AccessDeniedPage } from '../../pages/auth/AccessDeniedPage';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const { currentUser } = useQuizbee();

  if (!currentUser) {
    return <AccessDeniedPage requiredRoles={allowedRoles} currentRole="learner" />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return <AccessDeniedPage requiredRoles={allowedRoles} currentRole={currentUser.role} />;
  }

  return <>{children}</>;
};

