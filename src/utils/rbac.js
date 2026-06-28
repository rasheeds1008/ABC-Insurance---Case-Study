// -----------------------------------------------------------------------------
// RBAC policy. The frontend uses this ONLY for UX (show / hide / disable).
// The backend remains the source of truth and must re-check every mutation.
// Permissions are intentionally coarse-grained and declarative so the same map
// can be mirrored on the server.
// -----------------------------------------------------------------------------

export const PERMISSIONS = {
  VIEW_GRID: 'view_grid',
  EDIT_RECORD: 'edit_record',
  DELETE_RECORD: 'delete_record',
  ASSIGN_RECORD: 'assign_record',
  VIEW_DOCUMENT: 'view_document',
  EDIT_DOCUMENT: 'edit_document', // split / merge / delete page
  COMMENT_DOCUMENT: 'comment_document',
  ANNOTATE_DOCUMENT: 'annotate_document',
};

export const ROLES = {
  admin: {
    label: 'Administrator',
    permissions: Object.values(PERMISSIONS),
  },
  adjuster: {
    label: 'Claims Adjuster',
    permissions: [
      PERMISSIONS.VIEW_GRID,
      PERMISSIONS.EDIT_RECORD,
      PERMISSIONS.ASSIGN_RECORD,
      PERMISSIONS.VIEW_DOCUMENT,
      PERMISSIONS.EDIT_DOCUMENT,
      PERMISSIONS.COMMENT_DOCUMENT,
      PERMISSIONS.ANNOTATE_DOCUMENT,
    ],
  },
  reviewer: {
    label: 'Reviewer',
    permissions: [
      PERMISSIONS.VIEW_GRID,
      PERMISSIONS.ASSIGN_RECORD,
      PERMISSIONS.VIEW_DOCUMENT,
      PERMISSIONS.COMMENT_DOCUMENT,
      PERMISSIONS.ANNOTATE_DOCUMENT,
    ],
  },
  readonly: {
    label: 'Read Only',
    permissions: [PERMISSIONS.VIEW_GRID, PERMISSIONS.VIEW_DOCUMENT],
  },
};

export function can(role, permission) {
  const def = ROLES[role];
  if (!def) return false;
  return def.permissions.includes(permission);
}

// Row-level scoping example: reviewers and read-only users in a region only
// "own" actions on rows in their region. This mirrors row-level authorization
// that the backend would enforce; the client uses it to disable actions early.
export function canActOnRow(role, region, row) {
  if (role === 'admin' || role === 'adjuster') return true;
  return row.region === region;
}
