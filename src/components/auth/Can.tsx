import React from 'react';
import { usePermission } from '../../hooks/usePermission';
import type { Permission } from '../../../shared/permissions';

interface CanProps {
  perform: Permission | Permission[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const Can: React.FC<CanProps> = ({ perform, fallback = null, children }) => {
  const allowed = usePermission(perform);
  return <>{allowed ? children : fallback}</>;
};
