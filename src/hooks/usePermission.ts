import { useAuth } from '../context/AuthContext';
import { hasPermission, type Permission } from '../../shared/permissions';

export function usePermission(permission: Permission | Permission[]): boolean {
  const { currentUser, isAuthenticated } = useAuth();
  if (!isAuthenticated || !currentUser) return false;
  const required = Array.isArray(permission) ? permission : [permission];
  return required.every((perm) => hasPermission(currentUser.role, perm));
}

export function usePermissions(): readonly Permission[] {
  const { permissions } = useAuth();
  return permissions;
}
