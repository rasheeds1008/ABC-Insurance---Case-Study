import { useSelector } from 'react-redux';
import { can, canActOnRow } from '../utils/rbac';

// Hook returning permission predicates bound to the current user's role.
export function usePermissions() {
  const role = useSelector((s) => s.auth.role);
  const region = useSelector((s) => s.auth.region);
  return {
    role,
    region,
    can: (permission) => can(role, permission),
    canActOnRow: (row) => canActOnRow(role, region, row),
  };
}
