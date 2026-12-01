export const PERMISSIONS = {
  MEMBERS_READ: 'members:read',
  MEMBERS_MANAGE: 'members:manage',
  FUNDS_READ: 'funds:read',
  FUNDS_MANAGE: 'funds:manage',
  SAVINGS_READ: 'savings:read',
  SAVINGS_MANAGE: 'savings:manage',
  NJANGI_READ: 'njangi:read',
  NJANGI_MANAGE: 'njangi:manage',
  LOANS_READ: 'loans:read',
  LOANS_APPLY: 'loans:apply',
  LOANS_REVIEW: 'loans:review',
  LOANS_APPROVE: 'loans:approve',
  LOANS_DISBURSE: 'loans:disburse',
  LOANS_REPAY: 'loans:repay',
  TRANSACTIONS_READ: 'transactions:read',
  TRANSACTIONS_CREATE: 'transactions:create',
  TRANSACTIONS_APPROVE: 'transactions:approve',
  TRANSACTIONS_REVERSE: 'transactions:reverse',
  ACCOUNTING_READ: 'accounting:read',
  ACCOUNTING_MANAGE: 'accounting:manage',
  REPORTS_READ: 'reports:read',
  REPORTS_EXPORT: 'reports:export',
  SETTINGS_MANAGE: 'settings:manage',
  AUDIT_READ: 'audit:read',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type OrgRole =
  | 'owner'
  | 'admin'
  | 'treasurer'
  | 'accountant'
  | 'loan_officer'
  | 'moderator'
  | 'auditor'
  | 'member';

const ALL_PERMISSIONS: Permission[] = Object.values(PERMISSIONS);

export const DEFAULT_ROLE_PERMISSIONS: Record<OrgRole, Permission[]> = {
  owner: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS,
  treasurer: [
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.FUNDS_READ,
    PERMISSIONS.SAVINGS_READ,
    PERMISSIONS.SAVINGS_MANAGE,
    PERMISSIONS.NJANGI_READ,
    PERMISSIONS.NJANGI_MANAGE,
    PERMISSIONS.LOANS_READ,
    PERMISSIONS.LOANS_DISBURSE,
    PERMISSIONS.LOANS_REPAY,
    PERMISSIONS.TRANSACTIONS_READ,
    PERMISSIONS.TRANSACTIONS_CREATE,
    PERMISSIONS.TRANSACTIONS_APPROVE,
    PERMISSIONS.TRANSACTIONS_REVERSE,
    PERMISSIONS.ACCOUNTING_READ,
    PERMISSIONS.REPORTS_READ,
    PERMISSIONS.REPORTS_EXPORT,
    PERMISSIONS.AUDIT_READ,
  ],
  accountant: [
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.FUNDS_READ,
    PERMISSIONS.SAVINGS_READ,
    PERMISSIONS.NJANGI_READ,
    PERMISSIONS.LOANS_READ,
    PERMISSIONS.TRANSACTIONS_READ,
    PERMISSIONS.ACCOUNTING_READ,
    PERMISSIONS.ACCOUNTING_MANAGE,
    PERMISSIONS.REPORTS_READ,
    PERMISSIONS.REPORTS_EXPORT,
    PERMISSIONS.AUDIT_READ,
  ],
  loan_officer: [
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.FUNDS_READ,
    PERMISSIONS.SAVINGS_READ,
    PERMISSIONS.LOANS_READ,
    PERMISSIONS.LOANS_REVIEW,
    PERMISSIONS.LOANS_REPAY,
    PERMISSIONS.TRANSACTIONS_READ,
    PERMISSIONS.REPORTS_READ,
  ],
  moderator: [
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.MEMBERS_MANAGE,
    PERMISSIONS.FUNDS_READ,
    PERMISSIONS.NJANGI_READ,
    PERMISSIONS.NJANGI_MANAGE,
    PERMISSIONS.TRANSACTIONS_READ,
    PERMISSIONS.TRANSACTIONS_CREATE,
    PERMISSIONS.REPORTS_READ,
  ],
  auditor: [
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.FUNDS_READ,
    PERMISSIONS.SAVINGS_READ,
    PERMISSIONS.NJANGI_READ,
    PERMISSIONS.LOANS_READ,
    PERMISSIONS.TRANSACTIONS_READ,
    PERMISSIONS.ACCOUNTING_READ,
    PERMISSIONS.REPORTS_READ,
    PERMISSIONS.REPORTS_EXPORT,
    PERMISSIONS.AUDIT_READ,
  ],
  member: [
    PERMISSIONS.FUNDS_READ,
    PERMISSIONS.SAVINGS_READ,
    PERMISSIONS.NJANGI_READ,
    PERMISSIONS.LOANS_READ,
    PERMISSIONS.LOANS_APPLY,
    PERMISSIONS.LOANS_REPAY,
    PERMISSIONS.TRANSACTIONS_READ,
    PERMISSIONS.TRANSACTIONS_CREATE,
  ],
};

export function resolveMemberPermissions(
  role: string,
  customPermissions?: string[] | null,
): Set<string> {
  const base =
    DEFAULT_ROLE_PERMISSIONS[role as OrgRole] || DEFAULT_ROLE_PERMISSIONS.member;
  const merged = new Set<string>(base);
  if (Array.isArray(customPermissions)) {
    for (const p of customPermissions) {
      if (p) merged.add(p);
    }
  }
  return merged;
}

export function hasAllPermissions(
  userPermissions: Set<string>,
  required: string[],
): boolean {
  return required.every((perm) => userPermissions.has(perm));
}
