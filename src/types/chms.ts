export type JurisdictionLevel = 'global' | 'area' | 'district' | 'local';

export type PortalType =
  | 'superadmin'
  | 'district_pastor'
  | 'district_secretariat'
  | 'local_assembly';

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
  | 'households.view'
  | 'households.create'
  | 'households.edit'
  | 'households.gps'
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
  | 'visitation.view'
  | 'visitation.plan'
  | 'visitation.record'
  | 'visitation.verify'
  | 'ministries.view'
  | 'ministries.manage'
  | 'finance.view'
  | 'finance.record'
  | 'finance.verify'
  | 'finance.export'
  | 'tithe.view'
  | 'tithe.record'
  | 'welfare.view'
  | 'welfare.create'
  | 'welfare.verify'
  | 'welfare.export'
  | 'documents.view'
  | 'documents.manage'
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
  | 'pastoral.edit'
  | 'membership_form.configure';

export type VerificationStatus =
  | 'Verified'
  | 'Unverified'
  | 'Pending Verification'
  | 'Imported'
  | 'Incomplete'
  | 'Archived';

export type SyncStatus =
  | 'saved_local'
  | 'pending_sync'
  | 'synced'
  | 'sync_failed'
  | 'conflict';

export type DataOrigin = 'manual' | 'field_collection' | 'imported' | 'whatsapp_extract';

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
  extraPermissions?: Permission[];
  linkedOfficerId?: string;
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
  email?: string;
  officerRole: OfficerRole;
  districtId: string;
  districtName: string;
  localAssemblyId: string;
  localAssemblyName: string;
  status: 'Active' | 'On Leave' | 'Emeritus' | 'Archived';
  dateOrdained?: string;
  photoUrl?: string;
  notes?: string;
  linkedUserId?: string;
  verificationStatus: VerificationStatus;
  verificationIssues?: string[];
  dataOrigin: DataOrigin;
  updatedAt?: string;
}

export type MembershipStatus =
  | 'Full Member'
  | 'New Convert'
  | 'Visitor'
  | 'Transferred In'
  | 'Transferred Out'
  | 'Inactive';

export type AgeClass = 'Adult' | 'Teen' | 'Child';

export type FamilyRelationshipType =
  | 'Head'
  | 'Husband'
  | 'Wife'
  | 'Father'
  | 'Mother'
  | 'Son'
  | 'Daughter'
  | 'Brother'
  | 'Sister'
  | 'Guardian'
  | 'Dependent'
  | 'Relative'
  | 'Other';

export interface GpsLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  capturedAt: string;
}

export interface Household {
  id: string;
  householdCode: string;
  name: string;
  districtId: string;
  localAssemblyId: string;
  localAssemblyName: string;
  community: string;
  residentialAddress: string;
  digitalAddress?: string;
  landmark?: string;
  directions?: string;
  gps?: GpsLocation;
  headMemberId?: string;
  headName?: string;
  primaryPhone?: string;
  notes?: string;
  verificationStatus: VerificationStatus;
  verificationIssues?: string[];
  syncStatus: SyncStatus;
  dataOrigin: DataOrigin;
  isDraft?: boolean;
  recordedByUserId: string;
  recordedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface HouseholdMemberLink {
  id: string;
  householdId: string;
  memberId: string;
  relationshipToHead: FamilyRelationshipType;
  isHead: boolean;
  guardianMemberId?: string;
  notes?: string;
  createdAt: string;
}

export type MemberRelationshipType =
  | 'Husband'
  | 'Wife'
  | 'Spouse'
  | 'Father'
  | 'Mother'
  | 'Adoptive Parent'
  | 'Guardian'
  | 'Grandfather'
  | 'Grandmother'
  | 'Son'
  | 'Daughter'
  | 'Adopted Son'
  | 'Adopted Daughter'
  | 'Step-Son'
  | 'Step-Daughter'
  | 'Grandson'
  | 'Granddaughter'
  | 'Grandchild'
  | 'Brother'
  | 'Sister'
  | 'Ward'
  | 'Dependent'
  | 'Relative'
  | 'Other';

export interface MemberRelationship {
  id: string;
  districtId: string;
  localAssemblyId: string;
  personId: string;
  relatedMemberId: string;
  relationshipType: MemberRelationshipType;
  isPrimary?: boolean;
  startDate?: string;
  endDate?: string;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type MemberType = 'Member' | 'New Convert';

export interface MemberChangeEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: string;
  changes: { field: string; label: string; before: string; after: string }[];
}

export interface Member {
  id: string;
  memberCode?: string;
  fullName: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  gender?: 'Male' | 'Female' | 'Unknown';
  dateOfBirth?: string;
  placeOfBirth?: string;
  hometown?: string;
  approximateAge?: number;
  nationality?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  householdId?: string;
  relationshipToHead?: FamilyRelationshipType;
  localAssemblyId: string;
  localAssemblyName: string;
  districtId: string;
  memberType?: MemberType;
  membershipStatus: MembershipStatus;
  ageClass: AgeClass;
  dateJoined: string;
  dateConverted?: string;
  dateBaptized?: string;
  previousChurch?: string;
  address: string;
  addressLine1?: string;
  streetName?: string;
  cityTown?: string;
  community?: string;
  digitalAddress?: string;
  gpsAddress?: string;
  gps?: GpsLocation;
  educationLevel?: string;
  educationOther?: string;
  occupation?: string;
  employmentStatus?: string;
  skills?: string[];
  maritalStatus?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  nextOfKinName?: string;
  nextOfKinPhone?: string;
  waterBaptized: boolean;
  waterBaptismPlace?: string;
  waterBaptismDistrictOrChurch?: string;
  waterBaptismMinister?: string;
  holyGhostBaptized: boolean;
  holySpiritBaptismDate?: string;
  dedicated?: boolean;
  dedicationDate?: string;
  dedicationMinister?: string;
  dedicationChurch?: string;
  communicant: boolean;
  ministryIds?: string[];
  photoUrl?: string;
  pastoralNotes?: string;
  lastVisited?: string;
  followUpNeeded?: boolean;
  customFields?: Record<string, unknown>;
  changeHistory?: MemberChangeEntry[];
  formConfigVersion?: number;
  isDraft?: boolean;
  verificationStatus: VerificationStatus;
  verificationIssues?: string[];
  syncStatus: SyncStatus;
  dataOrigin: DataOrigin;
  recordedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type MembershipFormFieldType =
  | 'short_text'
  | 'long_text'
  | 'number'
  | 'date'
  | 'email'
  | 'phone'
  | 'dropdown'
  | 'multiple_choice'
  | 'yes_no'
  | 'checkbox'
  | 'gps';

export interface MembershipFieldCondition {
  fieldKey: string;
  operator: 'equals' | 'not_equals';
  value: string;
}

export interface MembershipFormField {
  id: string;
  key: string;
  isCore?: boolean;
  label: string;
  type: MembershipFormFieldType;
  required: boolean;
  enabled: boolean;
  hidden: boolean;
  order: number;
  helpText?: string;
  placeholder?: string;
  options?: string[];
  allowOther?: boolean;
  otherFieldKey?: string;
  otherLabel?: string;
  dependsOn?: MembershipFieldCondition;
  width?: 'full' | 'half';
}

export interface MembershipFormSection {
  id: string;
  key: string;
  title: string;
  subtitle?: string;
  instructions?: string;
  order: number;
  hidden: boolean;
  fields: MembershipFormField[];
}

export interface MembershipFormConfig {
  id: string;
  organizationTitle: string;
  formTitle: string;
  introText: string;
  version: number;
  status: 'draft' | 'published';
  sections: MembershipFormSection[];
  publishedAt?: string;
  publishedBy?: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface MembershipDraft {
  id: string;
  memberId?: string;
  householdId?: string;
  assemblyId: string;
  assemblyName: string;
  displayName: string;
  values: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  recordedByUserId: string;
  recordedByName: string;
}

export interface LocalAssembly {
  id: string;
  name: string;
  code: string;
  districtId: string;
  districtName: string;
  location: string;
  community?: string;
  presidingElderName: string;
  presidingElderOfficerId?: string;
  secretaryName: string;
  phone: string;
  email?: string;
  establishedYear?: number;
  totalMembersCount?: number;
  officersCount?: number;
  gps?: GpsLocation;
  status: 'Active' | 'Planting' | 'Archived';
  verificationStatus: VerificationStatus;
  notes?: string;
}

export interface District {
  id: string;
  name: string;
  code?: string;
  areaName: string;
  nationalHqName?: string;
  country: string;
  region?: string;
  pastorName: string;
  clerkName: string;
  headquartersAssembly: string;
  address?: string;
  phone: string;
  email?: string;
  currencyCode: string;
  currencySymbol: string;
  timezone: string;
  dateFormat: string;
  logoUrl?: string;
}

export interface Ministry {
  id: string;
  name: string;
  code: string;
  description?: string;
  districtId: string;
  localAssemblyId?: string; // undefined = district-wide template
  leaderName?: string;
  leaderOfficerId?: string;
  secretaryName?: string;
  meetingSchedule?: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface MinistryMember {
  id: string;
  ministryId: string;
  memberId: string;
  roleInMinistry: 'Leader' | 'Assistant Leader' | 'Secretary' | 'Treasurer' | 'Executive' | 'Member';
  joinedAt: string;
  status: 'Active' | 'Inactive';
}

export type ServiceType =
  | 'Sunday Divine Service'
  | 'Midweek Teaching'
  | 'Prayer & Fasting'
  | 'Bible Study / Cell'
  | 'Communion'
  | 'Special Revival'
  | 'Youth Service'
  | 'Ministry Meeting';

export type AttendanceStatus = 'Present' | 'Absent' | 'Excused' | 'Visitor';

export interface AttendanceEntry {
  id: string;
  sessionId: string;
  memberId?: string;
  memberName: string;
  gender?: 'Male' | 'Female' | 'Unknown';
  ageClass?: AgeClass;
  status: AttendanceStatus;
  notes?: string;
  markedAt: string;
}

export interface AttendanceRecord {
  id: string;
  serviceType: ServiceType;
  date: string;
  localAssemblyId: string;
  localAssemblyName: string;
  districtId: string;
  mode: 'individual' | 'aggregate';
  adultMen: number;
  adultWomen: number;
  youth: number;
  children: number;
  visitors: number;
  absentCount?: number;
  excusedCount?: number;
  total: number;
  notes?: string;
  verified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  recordedBy: string;
  recordedByUserId?: string;
  syncStatus?: SyncStatus;
  createdAt?: string;
}

export type VisitationPurpose =
  | 'New Convert Follow-Up'
  | 'Member Care'
  | 'Absentee Check-In'
  | 'Hospital / Sick Visit'
  | 'Bereavement / Comfort'
  | 'Family Counseling'
  | 'House-to-House Census'
  | 'Leadership Visit'
  | 'Other';

export type VisitationStatus = 'Planned' | 'In Progress' | 'Completed' | 'Cancelled' | 'Rescheduled';

export interface VisitationPlan {
  id: string;
  title: string;
  purpose: VisitationPurpose;
  districtId: string;
  localAssemblyId: string;
  localAssemblyName: string;
  householdId?: string;
  householdName?: string;
  memberId?: string;
  memberName?: string;
  scheduledDate: string;
  scheduledTime?: string;
  assignedTeam: string[]; // officer/user names
  leadOfficerName: string;
  status: VisitationStatus;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface VisitationRecord {
  id: string;
  planId?: string;
  districtId: string;
  localAssemblyId: string;
  localAssemblyName: string;
  householdId?: string;
  householdName?: string;
  memberId?: string;
  memberName?: string;
  visitDate: string;
  startedAt?: string;
  arrivedAt?: string;
  completedAt?: string;
  teamMembers: string[];
  presentMembers: string[];
  absentMembers: string[];
  purpose: VisitationPurpose;
  summary: string;
  prayerRequests?: string;
  counselingNotes?: string;
  followUpRequired: boolean;
  nextVisitDate?: string;
  gps?: GpsLocation;
  recordedBy: string;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface FollowUpTask {
  id: string;
  visitationRecordId?: string;
  districtId: string;
  localAssemblyId: string;
  localAssemblyName: string;
  householdId?: string;
  memberId?: string;
  subjectName: string;
  title: string;
  details?: string;
  assignedTo: string;
  dueDate: string;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Completed' | 'Overdue';
  completedAt?: string;
  resolutionNotes?: string;
  createdAt: string;
}

export type FinanceEntryType = 'Income' | 'Expense';

export interface FinanceCategory {
  id: string;
  name: string;
  type: FinanceEntryType;
  code: string;
  description?: string;
  isSystem?: boolean;
}

export interface FinancialTransaction {
  id: string;
  referenceNumber: string;
  districtId: string;
  localAssemblyId?: string;
  localAssemblyName?: string;
  type: FinanceEntryType;
  categoryId: string;
  categoryName: string;
  amount: number;
  currency: string;
  date: string;
  paymentMethod: 'Cash' | 'Mobile Money' | 'Bank Transfer' | 'Cheque' | 'Other';
  payerOrPayee?: string;
  description: string;
  recordedBy: string;
  verificationStatus: 'Draft' | 'Pending Verification' | 'Verified' | 'Locked';
  verifiedBy?: string;
  verifiedAt?: string;
  lockedAt?: string;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface TitheRecord {
  id: string;
  receiptNumber: string;
  districtId: string;
  localAssemblyId: string;
  localAssemblyName: string;
  memberId?: string;
  contributorName: string;
  amount: number;
  currency: string;
  periodMonth: string; // e.g. 2026-12
  datePaid: string;
  paymentMethod: 'Cash' | 'Mobile Money' | 'Bank Transfer' | 'Other';
  notes?: string;
  recordedBy: string;
  verificationStatus: 'Pending Verification' | 'Verified' | 'Locked';
  verifiedBy?: string;
  createdAt: string;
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
  isDuplicateWarning?: boolean;
  notes?: string;
}

export interface WelfareEvent {
  id: string;
  title: string;
  eventType: WelfareEventType;
  recipient: string;
  declaredTotal: number | null; // null when source message has no declared total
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
  approvedBy?: string;
  approvedAt?: string;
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

export interface MinutesRecord {
  id: string;
  referenceNumber: string;
  title: string;
  meetingType: 'District Council' | 'Presbytery' | 'Local Session' | 'Secretariat' | 'Ministry Executive' | 'General';
  meetingDate: string;
  districtId: string;
  localAssemblyId?: string;
  localAssemblyName?: string;
  venue?: string;
  chairperson: string;
  secretary: string;
  attendees: string[];
  agenda: string;
  discussion: string;
  decisions: string;
  actionItems: { id: string; text: string; owner: string; dueDate?: string; completed: boolean }[];
  status: 'Draft' | 'Submitted' | 'Approved';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  category: 'Minutes' | 'Official Letter' | 'Circular' | 'Policy' | 'Financial Sheet' | 'Return' | 'Census' | 'Other';
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  storagePath?: string;
  dataUrl?: string; // small client-side attachments when cloud storage isn't configured
  districtId: string;
  localAssemblyId?: string;
  localAssemblyName?: string;
  visibility: 'district' | 'local' | 'restricted';
  description?: string;
  uploadedBy: string;
  createdAt: string;
}

export interface ReportTemplate {
  id: string;
  name: string;
  category: 'Pastoral' | 'Administrative' | 'Financial' | 'Visitation' | 'Attendance' | 'Welfare' | 'Census';
  description: string;
  fields: { key: string; label: string; type: 'text' | 'textarea' | 'date' | 'number' }[];
  defaultHeader: string;
  isSystem?: boolean;
  createdAt: string;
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

export interface AppSettings {
  organizationName: string;
  areaName: string;
  districtName: string;
  districtCode: string;
  country: string;
  region: string;
  headquartersAssembly: string;
  pastorName: string;
  clerkName: string;
  contactPhone: string;
  contactEmail: string;
  currencyCode: string;
  currencySymbol: string;
  timezone: string;
  dateFormat: string;
  logoLabel: string;
  logoUrl?: string;
  updatedAt?: string;
}

export interface SyncQueueItem {
  id: string;
  idempotencyKey: string;
  entityType:
    | 'household'
    | 'member'
    | 'household_link'
    | 'member_relationship'
    | 'officer'
    | 'attendance'
    | 'visitation_plan'
    | 'visitation_record'
    | 'follow_up'
    | 'finance'
    | 'tithe'
    | 'welfare_event'
    | 'report_return'
    | 'minutes'
    | 'document'
    | 'membership_form_config';
  entityId: string;
  operation: 'upsert' | 'delete';
  payload: unknown;
  status: 'pending' | 'syncing' | 'failed' | 'conflict' | 'synced';
  attempts: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}
