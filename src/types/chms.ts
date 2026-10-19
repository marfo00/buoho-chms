export type JurisdictionLevel = 'global' | 'district' | 'local';

export type PortalType = 'superadmin' | 'district_pastor' | 'district_secretariat' | 'local_assembly';

export type Role =
  | 'superadmin'
  | 'district_pastor'
  | 'district_clerk'
  | 'local_presiding_elder'
  | 'local_secretary';

export type Permission =
  | 'members.view'
  | 'members.create'
  | 'members.edit'
  | 'members.delete'
  | 'new_members.view'
  | 'new_members.create'
  | 'new_members.verify'
  | 'officers.view'
  | 'officers.create'
  | 'officers.edit'
  | 'officers.export'
  | 'attendance.view'
  | 'attendance.record'
  | 'attendance.verify'
  | 'attendance.export'
  | 'attendance.admin'
  | 'finance.view'
  | 'finance.record'
  | 'finance.verify'
  | 'finance.export'
  | 'welfare.view'
  | 'welfare.create'
  | 'welfare.verify'
  | 'welfare.export'
  | 'reports.view'
  | 'reports.create'
  | 'reports.export'
  | 'users.manage'
  | 'roles.manage'
  | 'settings.manage'
  | 'audit.view'
  | 'assemblies.view'
  | 'assemblies.manage'
  | 'districts.view'
  | 'districts.manage'
  | 'pastoral.view'
  | 'pastoral.edit';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  portalType: PortalType;
  jurisdictionLevel: JurisdictionLevel;
  districtId: string;
  districtName: string;
  assemblyId?: string;
  assemblyName?: string;
  avatar?: string;
  status: 'active' | 'locked' | 'inactive';
  lastLogin: string;
  createdAt: string;
  permissions: Permission[];
}

export type OfficerRole =
  | 'Pastor'
  | "Pastor's Wife"
  | 'Presiding Elder'
  | 'Elder'
  | 'Deacon'
  | 'Deaconess';

export interface ChurchOfficer {
  id: string;
  fullName: string;
  gender: 'Male' | 'Female';
  phone: string;
  email: string;
  officerRole: OfficerRole;
  districtId: string;
  districtName: string;
  localAssemblyId: string;
  localAssemblyName: string;
  status: 'Active' | 'On Leave' | 'Emeritus';
  dateOrdained: string;
  photoUrl?: string;
  notes?: string;
  linkedUserId?: string; // Optional link to a system login account
}

export type MembershipStatus =
  | 'Full Member'
  | 'New Convert'
  | 'Transferred In'
  | 'Transferred Out';

export type AgeClass = 'Adult' | 'Teen' | 'Child';

export interface Member {
  id: string;
  fullName: string;
  gender: 'Male' | 'Female';
  phone: string;
  email?: string;
  localAssemblyId: string;
  localAssemblyName: string;
  districtId: string;
  membershipStatus: MembershipStatus;
  ageClass: AgeClass;
  dateJoined: string;
  address: string;
  occupation?: string;
  maritalStatus?: string;
  waterBaptized: boolean;
  holyGhostBaptized: boolean;
  communicant: boolean;
  photoUrl?: string;
  pastoralNotes?: string;
  lastVisited?: string;
  followUpNeeded?: boolean;
}

export interface LocalAssembly {
  id: string;
  name: string;
  code: string;
  districtId: string;
  districtName: string;
  location: string;
  presidingElderName: string;
  secretaryName: string;
  phone: string;
  establishedYear: number;
  totalMembersCount?: number;
  officersCount?: number;
}

export interface District {
  id: string;
  name: string;
  areaName: string;
  pastorName: string;
  clerkName: string;
  headquartersAssembly: string;
  phone: string;
}

export type ServiceType =
  | 'Sunday Divine Service'
  | 'Midweek Teaching'
  | 'Prayer & Fasting'
  | 'Bible Study / Cell'
  | 'Communion'
  | 'Special Revival';

export interface AttendanceRecord {
  id: string;
  serviceType: ServiceType;
  date: string;
  localAssemblyId: string;
  localAssemblyName: string;
  adultMen: number;
  adultWomen: number;
  youth: number;
  children: number;
  total: number;
  verified: boolean;
  recordedBy: string;
}

export type WelfareEventType =
  | 'Retirement'
  | 'Bereavement'
  | 'Wedding'
  | 'Medical Support'
  | 'Emergency Support'
  | 'Appreciation'
  | 'Birthday'
  | 'Funeral'
  | 'Transfer'
  | 'Other';

export interface WelfareContribution {
  id: string;
  welfareEventId: string;
  rawLine: string;
  contributorName: string;
  matchedOfficerId?: string;
  matchedOfficerName?: string;
  matchedLocalAssembly?: string;
  matchStatus: 'MATCHED' | 'JOINT' | 'UNMATCHED';
  amount: number;
  isJoint: boolean;
  paymentStatus: 'Declared' | 'Received & Verified';
  verifiedAt?: string;
  notes?: string;
}

export interface WelfareEvent {
  id: string;
  title: string;
  eventType: WelfareEventType;
  recipient: string;
  declaredTotal: number;
  calculatedTotal: number;
  reconciled: boolean;
  difference: number;
  paymentInfo: string;
  rawWhatsAppText: string;
  status: 'Draft' | 'Under Review' | 'Verified' | 'Locked';
  lockedAt?: string;
  lockedBy?: string;
  createdAt: string;
  localAssemblyId?: string;
  districtId: string;
  contributions: WelfareContribution[];
}

export type ReturnType =
  | 'Monthly District Return'
  | 'Quarterly Financial Return'
  | 'Membership Movement Return'
  | 'Officers Welfare Summary'
  | 'Annual District Census';

export interface ReportReturn {
  id: string;
  returnNumber: string;
  title: string;
  returnType: ReturnType;
  period: string;
  jurisdictionLevel: 'district' | 'local';
  localAssemblyId?: string;
  localAssemblyName?: string;
  districtName: string;
  submittedBy: string;
  submittedRole: string;
  status: 'Draft' | 'Submitted' | 'Approved';
  createdAt: string;
  dataSummary: {
    totalMembers: number;
    newConverts: number;
    transfersIn: number;
    transfersOut: number;
    officersCount: number;
    attendanceAverage: number;
    totalWelfareOrFinance: number;
    notes?: string;
  };
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  role: string;
  action: string;
  module: string;
  details: string;
  severity: 'info' | 'warning' | 'critical';
}
