import { useAuth } from '../context/AuthContext';
import { computeEffectivePermissions, type Permission } from '../../shared/permissions';

export function usePermission(permission: Permission | Permission[]): boolean {
  const { currentUser, isAuthenticated, permissions } = useAuth();
  if (!isAuthenticated || !currentUser) return false;
  const effective = permissions.length > 0 ? permissions : computeEffectivePermissions(currentUser);
  const required = Array.isArray(permission) ? permission : [permission];
  return required.every((perm) => effective.includes(perm));
}

export function usePermissions(): readonly Permission[] {
  const { permissions } = useAuth();
  return permissions;
}
