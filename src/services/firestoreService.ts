import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
  Firestore,
  QueryConstraint,
} from 'firebase/firestore';
import {
  AppSettings,
  AttendanceEntry,
  AttendanceRecord,
  AuditLog,
  ChurchOfficer,
  District,
  DocumentRecord,
  FinanceCategory,
  FinancialTransaction,
  FollowUpTask,
  Household,
  HouseholdMemberLink,
  LocalAssembly,
  Member,
  MemberRelationship,
  MembershipDraft,
  MembershipFormConfig,
  Ministry,
  MinistryMember,
  MinutesRecord,
  ReportReturn,
  ReportTemplate,
  TitheRecord,
  VisitationPlan,
  VisitationRecord,
  WelfareEvent,
} from '../types/chms';
import { auth, db, handleFirestoreError, isFirebaseConfigured, OperationType } from '../lib/firebase';

export const COLLECTIONS = {
  USERS: 'users',
  SYSTEM: 'system',
  DISTRICTS: 'districts',
  ASSEMBLIES: 'local_assemblies',
  OFFICERS: 'church_officers',
  HOUSEHOLDS: 'households',
  HOUSEHOLD_LINKS: 'household_links',
  MEMBERS: 'members',
  MEMBER_RELATIONSHIPS: 'member_relationships',
  MINISTRIES: 'ministries',
  MINISTRY_MEMBERS: 'ministry_members',
  ATTENDANCE: 'attendance_records',
  ATTENDANCE_ENTRIES: 'attendance_entries',
  VISITATION_PLANS: 'visitation_plans',
  VISITATION_RECORDS: 'visitation_records',
  FOLLOW_UPS: 'follow_up_tasks',
  FINANCE_CATEGORIES: 'finance_categories',
  TRANSACTIONS: 'financial_transactions',
  TITHE: 'tithe_records',
  WELFARE: 'welfare_events',
  RETURNS: 'report_returns',
  MINUTES: 'minutes_records',
  DOCUMENTS: 'documents',
  TEMPLATES: 'report_templates',
  FORM_CONFIGS: 'membership_form_configs',
  FORM_DRAFTS: 'membership_drafts',
  AUDIT_LOGS: 'audit_logs',
} as const;

export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function requireDb(): Firestore {
  if (!isFirebaseConfigured() || !db) {
    throw new Error('Firebase Firestore is not configured.');
  }
  return db;
}

export function canSyncFirestore(): boolean {
  return Boolean(isFirebaseConfigured() && db && auth?.currentUser);
}

export async function getDocumentById<T>(collectionName: string, id: string): Promise<T | null> {
  const firestore = requireDb();
  try {
    const snap = await getDoc(doc(firestore, collectionName, id));
    return snap.exists() ? (snap.data() as T) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${collectionName}/${id}`);
  }
}

export async function listCollection<T>(
  collectionName: string,
  constraints: QueryConstraint[] = []
): Promise<T[]> {
  const firestore = requireDb();
  try {
    const q = constraints.length > 0
      ? query(collection(firestore, collectionName), ...constraints)
      : collection(firestore, collectionName);
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as T);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function upsertDocument<T extends object>(
  collectionName: string,
  id: string,
  data: T
): Promise<void> {
  const firestore = requireDb();
  try {
    await setDoc(doc(firestore, collectionName, id), stripUndefined(data) as Record<string, unknown>, {
      merge: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${collectionName}/${id}`);
  }
}

export async function removeDocument(collectionName: string, id: string): Promise<void> {
  const firestore = requireDb();
  try {
    await deleteDoc(doc(firestore, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${id}`);
  }
}

export async function batchUpsertDocuments<T extends { id: string }>(
  collectionName: string,
  items: T[]
): Promise<number> {
  const firestore = requireDb();
  let written = 0;
  const CHUNK_SIZE = 400; // Firestore limit is 500 writes per batch
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    const chunk = items.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(firestore);
    for (const item of chunk) {
      batch.set(
        doc(firestore, collectionName, item.id),
        stripUndefined(item) as Record<string, unknown>,
        { merge: true }
      );
    }
    try {
      await batch.commit();
      written += chunk.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${collectionName} (batch)`);
    }
  }
  return written;
}

export interface FirestoreSyncScope {
  role: string;
  districtId: string;
  assemblyId?: string;
}

export interface FirestoreSyncSnapshot {
  settings: AppSettings | null;
  assemblies: LocalAssembly[];
  officers: ChurchOfficer[];
  households: Household[];
  householdLinks: HouseholdMemberLink[];
  members: Member[];
  memberRelationships: MemberRelationship[];
  ministries: Ministry[];
  ministryMembers: MinistryMember[];
  attendance: AttendanceRecord[];
  attendanceEntries: AttendanceEntry[];
  visitationPlans: VisitationPlan[];
  visitationRecords: VisitationRecord[];
  followUpTasks: FollowUpTask[];
  financeCategories: FinanceCategory[];
  transactions: FinancialTransaction[];
  titheRecords: TitheRecord[];
  welfareEvents: WelfareEvent[];
  returns: ReportReturn[];
  minutes: MinutesRecord[];
  documents: DocumentRecord[];
  templates: ReportTemplate[];
  formConfig: MembershipFormConfig | null;
  drafts: MembershipDraft[];
  auditLogs: AuditLog[];
}

function scopeConstraints(scope: FirestoreSyncScope, assemblyField = 'localAssemblyId'): QueryConstraint[] {
  if (scope.role === 'superadmin') return [];
  if (scope.role === 'district_pastor' || scope.role === 'district_clerk') {
    return [where('districtId', '==', scope.districtId)];
  }
  if (scope.assemblyId) {
    return [
      where('districtId', '==', scope.districtId),
      where(assemblyField, '==', scope.assemblyId),
    ];
  }
  return [where('districtId', '==', scope.districtId)];
}

async function safeList<T>(name: string, constraints: QueryConstraint[]): Promise<T[]> {
  try {
    return await listCollection<T>(name, constraints);
  } catch {
    return [];
  }
}

export async function fetchFirestoreSnapshot(scope: FirestoreSyncScope): Promise<FirestoreSyncSnapshot> {
  const isDistrictOrSuper =
    scope.role === 'superadmin' || scope.role === 'district_pastor' || scope.role === 'district_clerk';
  const sc = scopeConstraints(scope);
  const districtOnly = scope.role === 'superadmin' ? [] : [where('districtId', '==', scope.districtId)];

  const [
    settings,
    assemblies,
    officers,
    households,
    householdLinks,
    members,
    memberRelationships,
    ministries,
    ministryMembers,
    attendance,
    attendanceEntries,
    visitationPlans,
    visitationRecords,
    followUpTasks,
    financeCategories,
    transactions,
    titheRecords,
    welfareEvents,
    returns,
    minutes,
    documents,
    templates,
    formConfigs,
    drafts,
    auditLogs,
  ] = await Promise.all([
    getDocumentById<AppSettings>(COLLECTIONS.SYSTEM, 'settings').catch(() => null),
    safeList<LocalAssembly>(COLLECTIONS.ASSEMBLIES, scopeConstraints(scope, 'id')),
    safeList<ChurchOfficer>(COLLECTIONS.OFFICERS, sc),
    safeList<Household>(COLLECTIONS.HOUSEHOLDS, sc),
    safeList<HouseholdMemberLink>(COLLECTIONS.HOUSEHOLD_LINKS, sc),
    safeList<Member>(COLLECTIONS.MEMBERS, sc),
    safeList<MemberRelationship>(COLLECTIONS.MEMBER_RELATIONSHIPS, sc),
    safeList<Ministry>(COLLECTIONS.MINISTRIES, districtOnly),
    safeList<MinistryMember>(COLLECTIONS.MINISTRY_MEMBERS, sc),
    safeList<AttendanceRecord>(COLLECTIONS.ATTENDANCE, sc),
    safeList<AttendanceEntry>(COLLECTIONS.ATTENDANCE_ENTRIES, sc),
    safeList<VisitationPlan>(COLLECTIONS.VISITATION_PLANS, sc),
    safeList<VisitationRecord>(COLLECTIONS.VISITATION_RECORDS, sc),
    safeList<FollowUpTask>(COLLECTIONS.FOLLOW_UPS, sc),
    safeList<FinanceCategory>(COLLECTIONS.FINANCE_CATEGORIES, [where('districtId', '==', scope.districtId)]),
    safeList<FinancialTransaction>(COLLECTIONS.TRANSACTIONS, sc),
    safeList<TitheRecord>(COLLECTIONS.TITHE, sc),
    isDistrictOrSuper ? safeList<WelfareEvent>(COLLECTIONS.WELFARE, districtOnly) : Promise.resolve([]),
    safeList<ReportReturn>(COLLECTIONS.RETURNS, sc),
    safeList<MinutesRecord>(COLLECTIONS.MINUTES, sc),
    safeList<DocumentRecord>(COLLECTIONS.DOCUMENTS, sc),
    safeList<ReportTemplate>(COLLECTIONS.TEMPLATES, [where('districtId', '==', scope.districtId)]),
    safeList<MembershipFormConfig>(COLLECTIONS.FORM_CONFIGS, [where('status', '==', 'published'), limit(5)]),
    safeList<MembershipDraft>(
      COLLECTIONS.FORM_DRAFTS,
      isDistrictOrSuper
        ? districtOnly
        : auth?.currentUser
        ? [where('recordedByUserId', '==', auth.currentUser.uid)]
        : []
    ),
    isDistrictOrSuper
      ? safeList<AuditLog>(COLLECTIONS.AUDIT_LOGS, [orderBy('timestamp', 'desc'), limit(250)])
      : Promise.resolve([]),
  ]);

  const sortedForm = [...formConfigs].sort((a, b) => (b.version || 0) - (a.version || 0))[0] || null;

  return {
    settings,
    assemblies,
    officers,
    households,
    householdLinks,
    members,
    memberRelationships,
    ministries,
    ministryMembers,
    attendance,
    attendanceEntries,
    visitationPlans,
    visitationRecords,
    followUpTasks,
    financeCategories,
    transactions,
    titheRecords,
    welfareEvents,
    returns,
    minutes,
    documents,
    templates,
    formConfig: sortedForm,
    drafts,
    auditLogs,
  };
}

// Convenience typed write helpers
export const firestoreApi = {
  saveSettings: (settings: AppSettings) => upsertDocument(COLLECTIONS.SYSTEM, 'settings', settings),
  saveDistrict: (district: District) => upsertDocument(COLLECTIONS.DISTRICTS, district.id, district),
  saveAssembly: (assembly: LocalAssembly) => upsertDocument(COLLECTIONS.ASSEMBLIES, assembly.id, assembly),
  saveOfficer: (officer: ChurchOfficer) => upsertDocument(COLLECTIONS.OFFICERS, officer.id, officer),
  deleteOfficer: (id: string) => removeDocument(COLLECTIONS.OFFICERS, id),
  saveHousehold: (household: Household) => upsertDocument(COLLECTIONS.HOUSEHOLDS, household.id, household),
  deleteHousehold: (id: string) => removeDocument(COLLECTIONS.HOUSEHOLDS, id),
  saveHouseholdLink: (link: HouseholdMemberLink & { districtId: string; localAssemblyId: string }) =>
    upsertDocument(COLLECTIONS.HOUSEHOLD_LINKS, link.id, link),
  saveMember: (member: Member) => upsertDocument(COLLECTIONS.MEMBERS, member.id, member),
  deleteMember: (id: string) => removeDocument(COLLECTIONS.MEMBERS, id),
  saveRelationship: (rel: MemberRelationship) => upsertDocument(COLLECTIONS.MEMBER_RELATIONSHIPS, rel.id, rel),
  deleteRelationship: (id: string) => removeDocument(COLLECTIONS.MEMBER_RELATIONSHIPS, id),
  saveMinistry: (ministry: Ministry) => upsertDocument(COLLECTIONS.MINISTRIES, ministry.id, ministry),
  saveMinistryMember: (mm: MinistryMember & { districtId: string; localAssemblyId: string }) =>
    upsertDocument(COLLECTIONS.MINISTRY_MEMBERS, mm.id, mm),
  saveAttendance: (record: AttendanceRecord) => upsertDocument(COLLECTIONS.ATTENDANCE, record.id, record),
  deleteAttendance: (id: string) => removeDocument(COLLECTIONS.ATTENDANCE, id),
  saveAttendanceEntry: (entry: AttendanceEntry & { districtId: string; localAssemblyId: string }) =>
    upsertDocument(COLLECTIONS.ATTENDANCE_ENTRIES, entry.id, entry),
  saveVisitationPlan: (plan: VisitationPlan) => upsertDocument(COLLECTIONS.VISITATION_PLANS, plan.id, plan),
  deleteVisitationPlan: (id: string) => removeDocument(COLLECTIONS.VISITATION_PLANS, id),
  saveVisitationRecord: (rec: VisitationRecord) => upsertDocument(COLLECTIONS.VISITATION_RECORDS, rec.id, rec),
  deleteVisitationRecord: (id: string) => removeDocument(COLLECTIONS.VISITATION_RECORDS, id),
  saveFollowUpTask: (task: FollowUpTask) => upsertDocument(COLLECTIONS.FOLLOW_UPS, task.id, task),
  deleteFollowUpTask: (id: string) => removeDocument(COLLECTIONS.FOLLOW_UPS, id),
  saveFinanceCategory: (cat: FinanceCategory & { districtId: string }) =>
    upsertDocument(COLLECTIONS.FINANCE_CATEGORIES, cat.id, cat),
  saveTransaction: (tx: FinancialTransaction) => upsertDocument(COLLECTIONS.TRANSACTIONS, tx.id, tx),
  deleteTransaction: (id: string) => removeDocument(COLLECTIONS.TRANSACTIONS, id),
  saveTitheRecord: (rec: TitheRecord) => upsertDocument(COLLECTIONS.TITHE, rec.id, rec),
  deleteTitheRecord: (id: string) => removeDocument(COLLECTIONS.TITHE, id),
  saveWelfareEvent: (ev: WelfareEvent) => upsertDocument(COLLECTIONS.WELFARE, ev.id, ev),
  deleteWelfareEvent: (id: string) => removeDocument(COLLECTIONS.WELFARE, id),
  saveReturn: (ret: ReportReturn) => upsertDocument(COLLECTIONS.RETURNS, ret.id, ret),
  deleteReturn: (id: string) => removeDocument(COLLECTIONS.RETURNS, id),
  saveMinutes: (rec: MinutesRecord) => upsertDocument(COLLECTIONS.MINUTES, rec.id, rec),
  deleteMinutes: (id: string) => removeDocument(COLLECTIONS.MINUTES, id),
  saveDocument: (docRec: DocumentRecord) => upsertDocument(COLLECTIONS.DOCUMENTS, docRec.id, docRec),
  deleteDocument: (id: string) => removeDocument(COLLECTIONS.DOCUMENTS, id),
  saveReportTemplate: (tpl: ReportTemplate & { districtId: string }) =>
    upsertDocument(COLLECTIONS.TEMPLATES, tpl.id, tpl),
  saveMembershipFormConfig: (cfg: MembershipFormConfig) =>
    upsertDocument(COLLECTIONS.FORM_CONFIGS, cfg.id, cfg),
  saveMembershipDraft: (draft: MembershipDraft & { districtId: string }) =>
    upsertDocument(COLLECTIONS.FORM_DRAFTS, draft.id, draft),
  deleteMembershipDraft: (id: string) => removeDocument(COLLECTIONS.FORM_DRAFTS, id),
  saveAuditLog: (log: AuditLog) => upsertDocument(COLLECTIONS.AUDIT_LOGS, log.id, log),
};
