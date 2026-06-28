import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setRole, setRegion } from '../../store/slices/authSlice';
import { ROLES } from '../../utils/rbac';

// Demo control: switch the active role/region to see RBAC reflected across the
// grid actions and document operations in real time.
export default function RoleSwitcher() {
  const dispatch = useDispatch();
  const role = useSelector((s) => s.auth.role);
  const region = useSelector((s) => s.auth.region);
  const name = useSelector((s) => s.auth.name);

  return (
    <div className="rolebar">
      <span className="rolebar__user">👤 {name}</span>
      <label className="rolebar__field">
        Role
        <select value={role} onChange={(e) => dispatch(setRole(e.target.value))}>
          {Object.entries(ROLES).map(([key, def]) => (
            <option key={key} value={key}>
              {def.label}
            </option>
          ))}
        </select>
      </label>
      <label className="rolebar__field">
        Region
        <select value={region} onChange={(e) => dispatch(setRegion(e.target.value))}>
          {['NA', 'EU', 'APAC', 'LATAM'].map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
