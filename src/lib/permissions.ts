import { Permission, PortalType, Role, User } from '../types/chms';

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  superadmin: [
    'members.view', 'members.create', 'members.edit', 'members.delete',
    'households.view', 'households.create', 'households.edit', 'households.gps',
    'new_members.view', 'new_members.create', 'new_members.verify',
    'officers.view', 'officers.create', 'officers.edit', 'officers.export',
    'attendance.view', 'attendance.record', 'attendance.verify', 'attendance.export', 'attendance.admin',
    'visitation.view', 'visitation.plan', 'visitation.record', 'visitation.verify',
    'ministries.view', 'ministries.manage',
    'finance.view', 'finance.record', 'finance.verify', 'finance.export',
    'tithe.view', 'tithe.record',
    'welfare.view', 'welfare.create', 'welfare.verify', 'welfare.export',
    'documents.view', 'documents.manage',
    'reports.view', 'reports.create', 'reports.export',
    'users.manage', 'roles.manage', 'settings.manage', 'audit.view',
    'assemblies.view', 'assemblies.manage', 'districts.view', 'districts.manage',
    'pastoral.view', 'pastoral.edit',
    'membership_form.configure',
  ],
  district_pastor: [
    'members.view', 'members.create', 'members.edit',
    'households.view', 'households.create', 'households.edit', 'households.gps',
    'new_members.view', 'new_members.verify',
    'officers.view', 'officers.export',
    'attendance.view', 'attendance.verify', 'attendance.export',
    'visitation.view', 'visitation.plan', 'visitation.record', 'visitation.verify',
    'ministries.view', 'ministries.manage',
    'finance.view', 'finance.export',
    'tithe.view',
    'welfare.view', 'welfare.verify', 'welfare.export',
    'documents.view', 'documents.manage',
    'reports.view', 'reports.export',
    'assemblies.view', 'districts.view',
    'pastoral.view', 'pastoral.edit',
  ],
  district_clerk: [
    'members.view', 'members.create', 'members.edit',
    'households.view', 'households.create', 'households.edit', 'households.gps',
    'new_members.view', 'new_members.create', 'new_members.verify',
    'officers.view', 'officers.create', 'officers.edit', 'officers.export',
    'attendance.view', 'attendance.verify', 'attendance.export',
    'visitation.view', 'visitation.plan', 'visitation.record',
    'ministries.view', 'ministries.manage',
    'finance.view', 'finance.record', 'finance.verify', 'finance.export',
    'tithe.view', 'tithe.record',
    'welfare.view', 'welfare.create', 'welfare.verify', 'welfare.export',
    'documents.view', 'documents.manage',
    'reports.view', 'reports.create', 'reports.export',
    'assemblies.view', 'assemblies.manage', 'districts.view',
  ],
  local_presiding_elder: [
    'members.view', 'members.create', 'members.edit',
    'households.view', 'households.create', 'households.edit', 'households.gps',
    'new_members.view', 'new_members.create', 'new_members.verify',
    'officers.view',
    'attendance.view', 'attendance.record', 'attendance.verify', 'attendance.admin',
    'visitation.view', 'visitation.plan', 'visitation.record',
    'ministries.view', 'ministries.manage',
    'finance.view', 'finance.record', 'finance.verify',
    'tithe.view', 'tithe.record',
    'documents.view', 'documents.manage',
    'reports.view', 'reports.create', 'reports.export',
    'assemblies.view',
    'pastoral.view', 'pastoral.edit',
  ],
  local_secretary: [
    'members.view', 'members.create', 'members.edit',
    'households.view', 'households.create', 'households.edit', 'households.gps',
    'new_members.view', 'new_members.create',
    'officers.view',
    'attendance.view', 'attendance.record', 'attendance.admin',
    'visitation.view', 'visitation.record',
    'ministries.view',
    'documents.view', 'documents.manage',
    'reports.view', 'reports.create',
    'assemblies.view',
  ],
};

export const ROLE_TO_PORTAL: Record<Role, PortalType> = {
  superadmin: 'superadmin',
  district_pastor: 'district_pastor',
  district_clerk: 'district_secretariat',
  local_presiding_elder: 'local_assembly',
  local_secretary: 'local_assembly',
};

export const ROLE_LABELS: Record<Role, string> = {
  superadmin: 'Superadmin',
  district_pastor: 'District Pastor',
  district_clerk: 'District Clerk / Secretary',
  local_presiding_elder: 'Local Presiding Elder',
  local_secretary: 'Local Secretary',
};

export const PORTAL_LABELS: Record<PortalType, string> = {
  superadmin: 'Superadmin',
  district_pastor: 'District Pastor',
  district_secretariat: 'District Secretariat',
  local_assembly: 'Local Assembly',
};

export const canAccessAssembly = (
  user: Pick<User, 'role' | 'jurisdictionLevel' | 'assemblyId'> | null,
  effectivePortal: PortalType,
  effectiveAssemblyId: string | undefined,
  targetAssemblyId: string | undefined
): boolean => {
  if (!user) return false;
  if (effectivePortal === 'superadmin' || effectivePortal === 'district_pastor' || effectivePortal === 'district_secretariat') {
    return true;
  }
  const scopeId = effectiveAssemblyId || user.assemblyId;
  if (!scopeId) return false;
  return !targetAssemblyId || targetAssemblyId === scopeId;
};
