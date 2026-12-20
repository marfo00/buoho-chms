import {
  AppSettings,
  AttendanceEntry,
  AttendanceRecord,
  AuditLog,
  ChurchOfficer,
  DocumentRecord,
  FinanceCategory,
  FinancialTransaction,
  FollowUpTask,
  Household,
  HouseholdMemberLink,
  LocalAssembly,
  Member,
  MemberChangeEntry,
  MemberRelationship,
  MembershipDraft,
  MembershipFormConfig,
  Ministry,
  MinistryMember,
  MinutesRecord,
  ReportReturn,
  ReportTemplate,
  SyncQueueItem,
  TitheRecord,
  User,
  VisitationPlan,
  VisitationRecord,
  WelfareEvent,
} from '../types/chms';
import {
  INITIAL_ASSEMBLIES,
  INITIAL_ATTENDANCE,
  INITIAL_AUDIT_LOGS,
  INITIAL_FINANCE_CATEGORIES,
  INITIAL_MEMBERS,
  INITIAL_MINISTRIES,
  INITIAL_OFFICERS,
  INITIAL_REPORT_TEMPLATES,
  INITIAL_RETURNS,
  INITIAL_SETTINGS,
  INITIAL_WELFARE_EVENTS,
} from '../data/seedData';
import { computeMemberChanges, createDefaultMembershipFormConfig } from '../data/defaultMembershipForm';
import { detectRelationshipConflict } from '../lib/relationshipUtils';
import { isFirebaseConfigured, testConnection } from '../lib/firebase';
import { canSyncFirestore, fetchFirestoreSnapshot, firestoreApi, FirestoreSyncScope } from './firestoreService';
import { indexedDbService } from './indexedDbService';

const KEYS = {
  SETTINGS: 'chms_v2_settings',
  ASSEMBLIES: 'chms_v2_assemblies',
  OFFICERS: 'chms_v2_officers',
  HOUSEHOLDS: 'chms_v2_households',
  HOUSEHOLD_LINKS: 'chms_v2_household_links',
  MEMBERS: 'chms_v2_members',
  MEMBER_RELATIONSHIPS: 'chms_v2_member_relationships',
  MINISTRIES: 'chms_v2_ministries',
  MINISTRY_MEMBERS: 'chms_v2_ministry_members',
  ATTENDANCE: 'chms_v2_attendance',
  ATTENDANCE_ENTRIES: 'chms_v2_attendance_entries',
  VISITATION_PLANS: 'chms_v2_visitation_plans',
  VISITATION_RECORDS: 'chms_v2_visitation_records',
  FOLLOW_UPS: 'chms_v2_follow_ups',
  FINANCE_CATS: 'chms_v2_finance_cats',
  TRANSACTIONS: 'chms_v2_transactions',
  TITHE: 'chms_v2_tithe',
  WELFARE: 'chms_v2_welfare',
  RETURNS: 'chms_v2_returns',
  MINUTES: 'chms_v2_minutes',
  DOCUMENTS: 'chms_v2_documents',
  TEMPLATES: 'chms_v2_templates',
  AUDIT: 'chms_v2_audit',
  MEMBERSHIP_FORM_CONFIG: 'chms_v2_membership_form_config',
  MEMBERSHIP_FORM_DRAFT: 'chms_v2_membership_form_draft',
  MEMBERSHIP_DRAFTS: 'chms_v2_membership_drafts',
};

const emitUpdate = () => {
  window.dispatchEvent(new CustomEvent('chms-data-updated'));
};

const makeId = (prefix: string) =>
  `${prefix}-${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)}`;

class StorageService {
  private initialized = false;
  private memoryFallback = new Map<string, string>();
  public lastSyncError: string | null = null;
  public lastSyncedAt: string | null = null;

  private safeGetRaw(key: string): string | null {
    try {
      if (typeof localStorage !== 'undefined') {
        const val = localStorage.getItem(key);
        if (val !== null) return val;
      }
    } catch {
      // Storage blocked (e.g., restricted iframe / private mode) — fall back to memory
    }
    return this.memoryFallback.get(key) ?? null;
  }

  private safeSetRaw(key: string, serialized: string): void {
    this.memoryFallback.set(key, serialized);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, serialized);
      }
    } catch (err) {
      console.warn(`LocalStorage unavailable for ${key}; using in-memory store.`, err);
    }
  }

  private getItem<T>(key: string, fallback: T): T {
    try {
      const raw = this.safeGetRaw(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private setItem<T>(key: string, value: T): void {
    try {
      this.safeSetRaw(key, JSON.stringify(value));
    } catch (err) {
      console.error(`Failed saving ${key}:`, err);
    }
  }

  private seedIfMissing<T>(key: string, value: T): void {
    if (this.safeGetRaw(key) === null) {
      this.setItem(key, value);
    }
  }

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;

    // Seed ONLY when keys do not exist — NEVER overwrite existing user records
    this.seedIfMissing(KEYS.SETTINGS, INITIAL_SETTINGS);
    this.seedIfMissing(KEYS.ASSEMBLIES, INITIAL_ASSEMBLIES);
    this.seedIfMissing(KEYS.OFFICERS, INITIAL_OFFICERS);
    this.seedIfMissing(KEYS.HOUSEHOLDS, [] as Household[]);
    this.seedIfMissing(KEYS.HOUSEHOLD_LINKS, [] as HouseholdMemberLink[]);
    this.seedIfMissing(KEYS.MEMBERS, INITIAL_MEMBERS);
    this.seedIfMissing(KEYS.MEMBER_RELATIONSHIPS, [] as MemberRelationship[]);
    this.seedIfMissing(KEYS.MINISTRIES, INITIAL_MINISTRIES);
    this.seedIfMissing(KEYS.MINISTRY_MEMBERS, [] as MinistryMember[]);
    this.seedIfMissing(KEYS.ATTENDANCE, INITIAL_ATTENDANCE);
    this.seedIfMissing(KEYS.ATTENDANCE_ENTRIES, [] as AttendanceEntry[]);
    this.seedIfMissing(KEYS.VISITATION_PLANS, [] as VisitationPlan[]);
    this.seedIfMissing(KEYS.VISITATION_RECORDS, [] as VisitationRecord[]);
    this.seedIfMissing(KEYS.FOLLOW_UPS, [] as FollowUpTask[]);
    this.seedIfMissing(KEYS.FINANCE_CATS, INITIAL_FINANCE_CATEGORIES);
    this.seedIfMissing(KEYS.TRANSACTIONS, [] as FinancialTransaction[]);
    this.seedIfMissing(KEYS.TITHE, [] as TitheRecord[]);
    this.seedIfMissing(KEYS.WELFARE, INITIAL_WELFARE_EVENTS);
    this.seedIfMissing(KEYS.RETURNS, INITIAL_RETURNS);
    this.seedIfMissing(KEYS.MINUTES, [] as MinutesRecord[]);
    this.seedIfMissing(KEYS.DOCUMENTS, [] as DocumentRecord[]);
    this.seedIfMissing(KEYS.TEMPLATES, INITIAL_REPORT_TEMPLATES);
    this.seedIfMissing(KEYS.AUDIT, INITIAL_AUDIT_LOGS);
    this.seedIfMissing(KEYS.MEMBERSHIP_FORM_CONFIG, createDefaultMembershipFormConfig());
    this.seedIfMissing(KEYS.MEMBERSHIP_DRAFTS, [] as MembershipDraft[]);

    // Firestore sync runs after authentication via AuthContext -> syncFromFirestore(scope)
  }

  private async enqueueRemote(
    entityType: SyncQueueItem['entityType'],
    entityId: string,
    operation: 'upsert' | 'delete',
    payload: unknown
  ) {
    if (!isFirebaseConfigured()) return;
    const item: SyncQueueItem = {
      id: makeId('sync'),
      idempotencyKey: `${entityType}:${entityId}:${operation}:${Date.now()}`,
      entityType,
      entityId,
      operation,
      payload,
      status: 'pending',
      attempts: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await indexedDbService.enqueueSync(item);
  }

  private syncWrite(task: Promise<unknown>, entityType: SyncQueueItem['entityType'], entityId: string, op: 'upsert' | 'delete', payload: unknown) {
    if (!canSyncFirestore()) return;
    void task.catch((err) => {
      this.lastSyncError = err instanceof Error ? err.message : String(err);
      void this.enqueueRemote(entityType, entityId, op, payload);
    });
  }

  public async testFirebaseConnection(): Promise<{ ok: boolean; message: string }> {
    return testConnection();
  }

  public async syncFromFirestore(scope: FirestoreSyncScope): Promise<{ ok: boolean; message: string }> {
    if (!canSyncFirestore()) {
      return { ok: false, message: 'Firebase not authenticated — operating in local offline mode.' };
    }
    try {
      const snap = await fetchFirestoreSnapshot(scope);
      if (snap.settings) this.setItem(KEYS.SETTINGS, snap.settings);
      if (snap.assemblies.length > 0) this.setItem(KEYS.ASSEMBLIES, snap.assemblies);
      if (snap.officers.length > 0) this.setItem(KEYS.OFFICERS, snap.officers);
      if (snap.households.length > 0) this.setItem(KEYS.HOUSEHOLDS, snap.households);
      if (snap.householdLinks.length > 0) this.setItem(KEYS.HOUSEHOLD_LINKS, snap.householdLinks);
      if (snap.members.length > 0) this.setItem(KEYS.MEMBERS, snap.members);
      if (snap.memberRelationships.length > 0) this.setItem(KEYS.MEMBER_RELATIONSHIPS, snap.memberRelationships);
      if (snap.ministries.length > 0) this.setItem(KEYS.MINISTRIES, snap.ministries);
      if (snap.ministryMembers.length > 0) this.setItem(KEYS.MINISTRY_MEMBERS, snap.ministryMembers);
      if (snap.attendance.length > 0) this.setItem(KEYS.ATTENDANCE, snap.attendance);
      if (snap.attendanceEntries.length > 0) this.setItem(KEYS.ATTENDANCE_ENTRIES, snap.attendanceEntries);
      if (snap.visitationPlans.length > 0) this.setItem(KEYS.VISITATION_PLANS, snap.visitationPlans);
      if (snap.visitationRecords.length > 0) this.setItem(KEYS.VISITATION_RECORDS, snap.visitationRecords);
      if (snap.followUpTasks.length > 0) this.setItem(KEYS.FOLLOW_UPS, snap.followUpTasks);
      if (snap.financeCategories.length > 0) this.setItem(KEYS.FINANCE_CATS, snap.financeCategories);
      if (snap.transactions.length > 0) this.setItem(KEYS.TRANSACTIONS, snap.transactions);
      if (snap.titheRecords.length > 0) this.setItem(KEYS.TITHE, snap.titheRecords);
      if (snap.welfareEvents.length > 0) this.setItem(KEYS.WELFARE, snap.welfareEvents);
      if (snap.returns.length > 0) this.setItem(KEYS.RETURNS, snap.returns);
      if (snap.minutes.length > 0) this.setItem(KEYS.MINUTES, snap.minutes);
      if (snap.documents.length > 0) this.setItem(KEYS.DOCUMENTS, snap.documents);
      if (snap.templates.length > 0) this.setItem(KEYS.TEMPLATES, snap.templates);
      if (snap.formConfig && snap.formConfig.sections.length > 0) {
        this.setItem(KEYS.MEMBERSHIP_FORM_CONFIG, snap.formConfig);
      }
      if (snap.drafts.length > 0) this.setItem(KEYS.MEMBERSHIP_DRAFTS, snap.drafts);
      if (snap.auditLogs.length > 0) this.setItem(KEYS.AUDIT, snap.auditLogs);

      this.lastSyncedAt = new Date().toISOString();
      this.lastSyncError = null;
      emitUpdate();
      return { ok: true, message: 'Synced with Firebase Firestore.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Firestore sync failed.';
      this.lastSyncError = msg;
      return { ok: false, message: msg };
    }
  }

  // Audit Logging
  public getAuditLogs(): AuditLog[] {
    return this.getItem<AuditLog[]>(KEYS.AUDIT, []);
  }

  public addAuditLog(
    user: Pick<User, 'id' | 'name' | 'role'> | null | undefined,
    action: string,
    module: string,
    details: string,
    severity: AuditLog['severity'] = 'info'
  ): void {
    const logs = this.getAuditLogs();
    const entry: AuditLog = {
      id: makeId('aud'),
      timestamp: new Date().toISOString(),
      userId: user?.id || 'system',
      userName: user?.name || 'System',
      role: user?.role || 'system',
      action,
      module,
      details,
      severity,
    };
    logs.unshift(entry);
    this.setItem(KEYS.AUDIT, logs.slice(0, 1000));
    if (canSyncFirestore() && user?.id) {
      void firestoreApi.saveAuditLog(entry).catch(() => undefined);
    }
    emitUpdate();
  }

  // Settings
  public getSettings(): AppSettings {
    return this.getItem<AppSettings>(KEYS.SETTINGS, INITIAL_SETTINGS);
  }

  public saveSettings(settings: AppSettings, actor?: User | null): void {
    const updated = { ...settings, updatedAt: new Date().toISOString() };
    this.setItem(KEYS.SETTINGS, updated);
    if (canSyncFirestore()) {
      void firestoreApi.saveSettings(updated).catch(() => undefined);
    }
    this.addAuditLog(actor, 'Settings Updated', 'Settings', `Updated system settings for ${settings.districtName}.`, 'info');
    emitUpdate();
  }

  // Assemblies
  public getAssemblies(): LocalAssembly[] {
    return this.getItem<LocalAssembly[]>(KEYS.ASSEMBLIES, INITIAL_ASSEMBLIES);
  }

  public upsertAssembly(assembly: LocalAssembly, actor?: User | null): void {
    const list = this.getAssemblies();
    const idx = list.findIndex((a) => a.id === assembly.id);
    if (idx >= 0) list[idx] = assembly;
    else list.push(assembly);
    this.setItem(KEYS.ASSEMBLIES, list);
    if (canSyncFirestore()) {
      void firestoreApi.saveAssembly(assembly).catch(() => undefined);
    }
    this.addAuditLog(actor, idx >= 0 ? 'Assembly Updated' : 'Assembly Created', 'Assemblies', `${assembly.name} (${assembly.code})`, 'info');
    emitUpdate();
  }

  // Officers
  public getOfficers(): ChurchOfficer[] {
    return this.getItem<ChurchOfficer[]>(KEYS.OFFICERS, INITIAL_OFFICERS);
  }

  public addOfficer(officer: ChurchOfficer, actor?: User | null): void {
    const list = this.getOfficers();
    list.unshift(officer);
    this.setItem(KEYS.OFFICERS, list);
    this.recomputeAssemblyOfficerCounts();
    this.syncWrite(firestoreApi.saveOfficer(officer), 'officer', officer.id, 'upsert', officer);
    this.addAuditLog(actor, 'Officer Added', 'Officers', `Added ${officer.fullName} (${officer.officerRole}) at ${officer.localAssemblyName}.`, 'info');
    emitUpdate();
  }

  public updateOfficer(officer: ChurchOfficer, actor?: User | null): void {
    const list = this.getOfficers();
    const idx = list.findIndex((o) => o.id === officer.id);
    if (idx === -1) return;
    list[idx] = { ...officer, updatedAt: new Date().toISOString() };
    this.setItem(KEYS.OFFICERS, list);
    this.recomputeAssemblyOfficerCounts();
    this.syncWrite(firestoreApi.saveOfficer(list[idx]), 'officer', officer.id, 'upsert', list[idx]);
    this.addAuditLog(actor, 'Officer Updated', 'Officers', `Updated ${officer.fullName} (${officer.localAssemblyName}, status: ${officer.status}).`, 'info');
    emitUpdate();
  }

  private recomputeAssemblyOfficerCounts(): void {
    const officers = this.getOfficers().filter((o) => o.status !== 'Archived');
    const assemblies = this.getAssemblies().map((a) => ({
      ...a,
      officersCount: officers.filter((o) => o.localAssemblyId === a.id).length,
    }));
    this.setItem(KEYS.ASSEMBLIES, assemblies);
  }

  public deleteOfficer(id: string, actor?: User | null): void {
    const list = this.getOfficers();
    const target = list.find((o) => o.id === id);
    if (!target) return;
    this.setItem(KEYS.OFFICERS, list.filter((o) => o.id !== id));
    this.recomputeAssemblyOfficerCounts();
    this.syncWrite(firestoreApi.deleteOfficer(id), 'officer', id, 'delete', { id });
    this.addAuditLog(actor, 'Officer Deleted', 'Officers', `Removed officer "${target.fullName}" (${target.localAssemblyName}).`, 'warning');
    emitUpdate();
  }

  // Households
  public getHouseholds(): Household[] {
    return this.getItem<Household[]>(KEYS.HOUSEHOLDS, []);
  }

  public saveHousehold(household: Household, actor?: User | null): void {
    const list = this.getHouseholds();
    const idx = list.findIndex((h) => h.id === household.id);
    const synced: Household = {
      ...household,
      syncStatus: canSyncFirestore() ? 'synced' : isFirebaseConfigured() ? 'pending_sync' : 'saved_local',
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) list[idx] = synced;
    else list.unshift(synced);
    this.setItem(KEYS.HOUSEHOLDS, list);
    this.syncWrite(firestoreApi.saveHousehold(synced), 'household', synced.id, 'upsert', synced);
    this.addAuditLog(
      actor,
      idx >= 0 ? 'Household Updated' : 'Household Registered',
      'Households',
      `${synced.name} (${synced.householdCode}) at ${synced.localAssemblyName}.`,
      'info'
    );
    emitUpdate();
  }

  public deleteHousehold(id: string, actor?: User | null): void {
    const list = this.getHouseholds();
    const target = list.find((h) => h.id === id);
    if (!target) return;
    this.setItem(KEYS.HOUSEHOLDS, list.filter((h) => h.id !== id));
    this.setItem(KEYS.HOUSEHOLD_LINKS, this.getHouseholdLinks().filter((l) => l.householdId !== id));
    // Unlink householdId from members without deleting member profiles
    const members = this.getMembers().map((m) =>
      m.householdId === id ? { ...m, householdId: undefined, relationshipToHead: undefined } : m
    );
    this.setItem(KEYS.MEMBERS, members);
    this.syncWrite(firestoreApi.deleteHousehold(id), 'household', id, 'delete', { id });
    this.addAuditLog(actor, 'Household Deleted', 'Households', `Removed household "${target.name}" (${target.householdCode}).`, 'warning');
    emitUpdate();
  }

  public getHouseholdLinks(): HouseholdMemberLink[] {
    return this.getItem<HouseholdMemberLink[]>(KEYS.HOUSEHOLD_LINKS, []);
  }

  public saveHouseholdLink(link: HouseholdMemberLink): void {
    const list = this.getHouseholdLinks();
    const idx = list.findIndex((l) => l.householdId === link.householdId && l.memberId === link.memberId);
    if (idx >= 0) list[idx] = link;
    else list.push(link);
    this.setItem(KEYS.HOUSEHOLD_LINKS, list);
    void this.enqueueRemote('household_link', link.id, 'upsert', link);
    emitUpdate();
  }

  // Members
  public getMembers(): Member[] {
    return this.getItem<Member[]>(KEYS.MEMBERS, []);
  }

  public addMember(member: Member, actor?: User | null): void {
    const list = this.getMembers();
    const saved: Member = {
      ...member,
      syncStatus: canSyncFirestore() ? 'synced' : isFirebaseConfigured() ? 'pending_sync' : 'saved_local',
      createdAt: member.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    list.unshift(saved);
    this.setItem(KEYS.MEMBERS, list);
    this.syncWrite(firestoreApi.saveMember(saved), 'member', saved.id, 'upsert', saved);
    this.addAuditLog(actor, 'Member Added', 'Members', `Added ${saved.fullName} (${saved.membershipStatus}) at ${saved.localAssemblyName}.`, 'info');
    emitUpdate();
  }

  public updateMember(member: Member, actor?: User | null): void {
    const list = this.getMembers();
    const idx = list.findIndex((m) => m.id === member.id);
    if (idx === -1) return;
    const prev = list[idx];
    const diffs = computeMemberChanges(prev, member);
    const nextHistory: MemberChangeEntry[] = [...(prev.changeHistory || [])];
    if (diffs.length > 0) {
      nextHistory.unshift({
        id: makeId('chg'),
        timestamp: new Date().toISOString(),
        userId: actor?.id || 'system',
        userName: actor?.name || 'System',
        userRole: actor?.role || 'system',
        changes: diffs,
      });
    }
    const saved: Member = {
      ...member,
      changeHistory: nextHistory.slice(0, 100),
      syncStatus: canSyncFirestore() ? 'synced' : isFirebaseConfigured() ? 'pending_sync' : 'saved_local',
      updatedAt: new Date().toISOString(),
    };
    list[idx] = saved;
    this.setItem(KEYS.MEMBERS, list);
    this.syncWrite(firestoreApi.saveMember(saved), 'member', saved.id, 'upsert', saved);
    this.addAuditLog(
      actor,
      'Member Updated',
      'Members',
      `Updated ${saved.fullName} (${saved.localAssemblyName})${diffs.length > 0 ? ` — ${diffs.length} field(s) changed` : ''}.`,
      'info'
    );
    emitUpdate();
  }

  /**
   * Saves a new or edited member and attempts direct Firestore confirmation when authenticated.
   * Only reports mode='firestore' when the database confirms the write.
   */
  public async saveMemberWithConfirmation(
    member: Member,
    isEdit: boolean,
    actor?: User | null
  ): Promise<{ ok: boolean; mode: 'firestore' | 'local'; member: Member; error?: string }> {
    const now = new Date().toISOString();
    const list = this.getMembers();
    const existingIdx = list.findIndex((m) => m.id === member.id);
    let nextHistory: MemberChangeEntry[] = member.changeHistory || [];
    let diffsCount = 0;

    if (isEdit && existingIdx >= 0) {
      const prev = list[existingIdx];
      const diffs = computeMemberChanges(prev, member);
      diffsCount = diffs.length;
      nextHistory = [...(prev.changeHistory || [])];
      if (diffs.length > 0) {
        nextHistory.unshift({
          id: makeId('chg'),
          timestamp: now,
          userId: actor?.id || 'system',
          userName: actor?.name || 'System',
          userRole: actor?.role || 'system',
          changes: diffs,
        });
      }
    }

    const baseMember: Member = {
      ...member,
      changeHistory: nextHistory.slice(0, 100),
      createdAt: member.createdAt || now,
      updatedAt: now,
    };

    if (canSyncFirestore()) {
      try {
        await firestoreApi.saveMember({ ...baseMember, syncStatus: 'synced' });
        const confirmed: Member = { ...baseMember, syncStatus: 'synced' };
        if (existingIdx >= 0) list[existingIdx] = confirmed;
        else list.unshift(confirmed);
        this.setItem(KEYS.MEMBERS, list);
        this.addAuditLog(
          actor,
          isEdit ? 'Member Updated' : 'Member Registered',
          'Members',
          `${confirmed.fullName} (${confirmed.memberType || confirmed.membershipStatus}) saved and confirmed in Firestore${diffsCount > 0 ? ` — ${diffsCount} field(s) changed` : ''}.`,
          'info'
        );
        emitUpdate();
        return { ok: true, mode: 'firestore', member: confirmed };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach Firestore.';
        const localFallback: Member = { ...baseMember, syncStatus: 'pending_sync' };
        if (existingIdx >= 0) list[existingIdx] = localFallback;
        else list.unshift(localFallback);
        this.setItem(KEYS.MEMBERS, list);
        void this.enqueueRemote('member', localFallback.id, 'upsert', localFallback);
        this.addAuditLog(
          actor,
          isEdit ? 'Member Updated (Pending Sync)' : 'Member Registered (Pending Sync)',
          'Members',
          `${localFallback.fullName} saved locally — Firestore returned: ${msg}`,
          'warning'
        );
        emitUpdate();
        return { ok: false, mode: 'local', member: localFallback, error: msg };
      }
    }

    const savedLocal: Member = { ...baseMember, syncStatus: 'saved_local' };
    if (existingIdx >= 0) list[existingIdx] = savedLocal;
    else list.unshift(savedLocal);
    this.setItem(KEYS.MEMBERS, list);
    this.addAuditLog(
      actor,
      isEdit ? 'Member Updated' : 'Member Registered',
      'Members',
      `${savedLocal.fullName} (${savedLocal.memberType || savedLocal.membershipStatus}) saved to local storage${diffsCount > 0 ? ` — ${diffsCount} field(s) changed` : ''}.`,
      'info'
    );
    emitUpdate();
    return { ok: true, mode: 'local', member: savedLocal };
  }

  public deleteMember(id: string, actor?: User | null): void {
    const list = this.getMembers();
    const target = list.find((m) => m.id === id);
    if (!target) return;
    this.setItem(KEYS.MEMBERS, list.filter((m) => m.id !== id));
    this.setItem(KEYS.HOUSEHOLD_LINKS, this.getHouseholdLinks().filter((l) => l.memberId !== id));
    this.setItem(
      KEYS.MEMBER_RELATIONSHIPS,
      this.getMemberRelationships().filter((r) => r.personId !== id && r.relatedMemberId !== id)
    );
    this.setItem(KEYS.MINISTRY_MEMBERS, this.getMinistryMembers().filter((mm) => mm.memberId !== id));
    this.syncWrite(firestoreApi.deleteMember(id), 'member', id, 'delete', { id });
    this.addAuditLog(actor, 'Member Deleted', 'Members', `Removed ${target.fullName} from ${target.localAssemblyName}.`, 'warning');
    emitUpdate();
  }

  // Relational Family Relationships (single source of truth; bidirectional view computed in UI)
  public getMemberRelationships(): MemberRelationship[] {
    return this.getItem<MemberRelationship[]>(KEYS.MEMBER_RELATIONSHIPS, []);
  }

  public getRelationshipsForMember(memberId: string): MemberRelationship[] {
    return this.getMemberRelationships().filter(
      (r) => r.personId === memberId || r.relatedMemberId === memberId
    );
  }

  public async saveMemberRelationshipWithConfirmation(
    relationship: Omit<MemberRelationship, 'id' | 'createdAt' | 'updatedAt'> & {
      id?: string;
      createdAt?: string;
    },
    actor?: User | null
  ): Promise<{ ok: boolean; mode: 'firestore' | 'local'; relationship?: MemberRelationship; error?: string }> {
    const existing = this.getMemberRelationships();
    const conflict = detectRelationshipConflict(
      existing,
      relationship.personId,
      relationship.relatedMemberId,
      relationship.relationshipType,
      relationship.id
    );
    if (conflict) {
      return { ok: false, mode: 'local', error: conflict };
    }

    const now = new Date().toISOString();
    const isEdit = Boolean(relationship.id && existing.some((r) => r.id === relationship.id));
    const saved: MemberRelationship = {
      ...relationship,
      id: relationship.id || makeId('rel'),
      createdBy: relationship.createdBy || actor?.name || 'System',
      createdAt: relationship.createdAt || now,
      updatedAt: now,
    };

    const members = this.getMembers();
    const pName = members.find((m) => m.id === saved.personId)?.fullName || saved.personId;
    const rName = members.find((m) => m.id === saved.relatedMemberId)?.fullName || saved.relatedMemberId;

    const writeLocal = () => {
      const next = [...this.getMemberRelationships()];
      const idx = next.findIndex((x) => x.id === saved.id);
      if (idx >= 0) next[idx] = saved;
      else next.unshift(saved);
      this.setItem(KEYS.MEMBER_RELATIONSHIPS, next);
    };

    if (canSyncFirestore()) {
      try {
        await firestoreApi.saveRelationship(saved);
        writeLocal();
        this.addAuditLog(
          actor,
          isEdit ? 'Family Link Updated' : 'Family Link Added',
          'Family',
          `${rName} linked as ${saved.relationshipType} of ${pName}${saved.endDate ? ` (ended ${saved.endDate})` : ''} — confirmed in Firestore.`,
          'info'
        );
        emitUpdate();
        return { ok: true, mode: 'firestore', relationship: saved };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach Firestore.';
        writeLocal();
        void this.enqueueRemote('member_relationship', saved.id, 'upsert', saved);
        this.addAuditLog(
          actor,
          isEdit ? 'Family Link Updated (Pending Sync)' : 'Family Link Added (Pending Sync)',
          'Family',
          `${rName} linked as ${saved.relationshipType} of ${pName} — Firestore returned: ${msg}`,
          'warning'
        );
        emitUpdate();
        return { ok: false, mode: 'local', relationship: saved, error: msg };
      }
    }

    writeLocal();
    this.addAuditLog(
      actor,
      isEdit ? 'Family Link Updated' : 'Family Link Added',
      'Family',
      `${rName} linked as ${saved.relationshipType} of ${pName}${saved.endDate ? ` (ended ${saved.endDate})` : ''}.`,
      'info'
    );
    emitUpdate();
    return { ok: true, mode: 'local', relationship: saved };
  }

  /**
   * Removes ONLY the relationship link between two members.
   * NEVER deletes either underlying member profile.
   */
  public async deleteMemberRelationship(id: string, actor?: User | null): Promise<{ ok: boolean; error?: string }> {
    const existing = this.getMemberRelationships();
    const target = existing.find((r) => r.id === id);
    if (!target) return { ok: false, error: 'Relationship link not found.' };

    const members = this.getMembers();
    const pName = members.find((m) => m.id === target.personId)?.fullName || target.personId;
    const rName = members.find((m) => m.id === target.relatedMemberId)?.fullName || target.relatedMemberId;

    this.setItem(
      KEYS.MEMBER_RELATIONSHIPS,
      existing.filter((r) => r.id !== id)
    );

    if (canSyncFirestore()) {
      try {
        await firestoreApi.deleteRelationship(id);
      } catch {
        void this.enqueueRemote('member_relationship', id, 'delete', { id });
      }
    }

    this.addAuditLog(
      actor,
      'Family Link Removed',
      'Family',
      `Removed ${target.relationshipType} link between ${pName} and ${rName}. Both member records preserved.`,
      'warning'
    );
    emitUpdate();
    return { ok: true };
  }

  // Configurable Church Membership Registration Form
  public getMembershipFormConfig(): MembershipFormConfig {
    const stored = this.getItem<MembershipFormConfig | null>(KEYS.MEMBERSHIP_FORM_CONFIG, null);
    if (!stored || !Array.isArray(stored.sections) || stored.sections.length === 0) {
      return createDefaultMembershipFormConfig();
    }
    return stored;
  }

  public getMembershipFormDraftConfig(): MembershipFormConfig {
    const draft = this.getItem<MembershipFormConfig | null>(KEYS.MEMBERSHIP_FORM_DRAFT, null);
    if (draft && Array.isArray(draft.sections) && draft.sections.length > 0) {
      return draft;
    }
    const published = this.getMembershipFormConfig();
    return JSON.parse(JSON.stringify(published)) as MembershipFormConfig;
  }

  public saveMembershipFormDraftConfig(config: MembershipFormConfig, actor?: User | null): void {
    const updated: MembershipFormConfig = {
      ...config,
      status: 'draft',
      updatedAt: new Date().toISOString(),
      updatedBy: actor?.name || 'Admin',
    };
    this.setItem(KEYS.MEMBERSHIP_FORM_DRAFT, updated);
    emitUpdate();
  }

  public async publishMembershipFormConfig(
    config: MembershipFormConfig,
    actor?: User | null
  ): Promise<{ ok: boolean; mode: 'firestore' | 'local'; config: MembershipFormConfig; error?: string }> {
    const current = this.getMembershipFormConfig();
    const now = new Date().toISOString();
    const published: MembershipFormConfig = {
      ...config,
      id: current.id || 'default-membership-form',
      version: (current.version || 1) + 1,
      status: 'published',
      publishedAt: now,
      publishedBy: actor?.name || 'Admin',
      updatedAt: now,
      updatedBy: actor?.name || 'Admin',
    };

    this.setItem(KEYS.MEMBERSHIP_FORM_CONFIG, published);
    this.safeSetRaw(KEYS.MEMBERSHIP_FORM_DRAFT, JSON.stringify(published));

    if (canSyncFirestore()) {
      try {
        await firestoreApi.saveMembershipFormConfig(published);
        this.addAuditLog(
          actor,
          'Membership Form Published',
          'Form Builder',
          `Published Church Membership Registration Form v${published.version} to Firestore.`,
          'info'
        );
        emitUpdate();
        return { ok: true, mode: 'firestore', config: published };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach Firestore.';
        void this.enqueueRemote('membership_form_config', published.id, 'upsert', published);
        this.addAuditLog(
          actor,
          'Membership Form Published (Local)',
          'Form Builder',
          `Published v${published.version} locally — Firestore warning: ${msg}`,
          'warning'
        );
        emitUpdate();
        return { ok: false, mode: 'local', config: published, error: msg };
      }
    }

    this.addAuditLog(
      actor,
      'Membership Form Published',
      'Form Builder',
      `Published Church Membership Registration Form v${published.version} (${published.sections.length} sections).`,
      'info'
    );
    emitUpdate();
    return { ok: true, mode: 'local', config: published };
  }

  public resetMembershipFormConfig(actor?: User | null): MembershipFormConfig {
    const def = createDefaultMembershipFormConfig();
    const prev = this.getMembershipFormConfig();
    def.version = (prev.version || 1) + 1;
    def.publishedBy = actor?.name || 'Admin';
    def.updatedBy = actor?.name || 'Admin';
    this.setItem(KEYS.MEMBERSHIP_FORM_CONFIG, def);
    this.setItem(KEYS.MEMBERSHIP_FORM_DRAFT, def);
    this.addAuditLog(
      actor,
      'Membership Form Reset',
      'Form Builder',
      `Restored default 6-section Church Membership Registration Form (v${def.version}).`,
      'warning'
    );
    emitUpdate();
    return def;
  }

  // Membership Registration Drafts
  public getMembershipDrafts(): MembershipDraft[] {
    return this.getItem<MembershipDraft[]>(KEYS.MEMBERSHIP_DRAFTS, []);
  }

  public async saveMembershipDraft(draft: MembershipDraft): Promise<{ mode: 'firestore' | 'local'; error?: string }> {
    const list = this.getMembershipDrafts();
    const saved: MembershipDraft = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    const idx = list.findIndex((d) => d.id === saved.id);
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    this.setItem(KEYS.MEMBERSHIP_DRAFTS, list);

    if (canSyncFirestore()) {
      try {
        await firestoreApi.saveMembershipDraft({ ...saved, districtId: 'dist-buoho' });
        emitUpdate();
        return { mode: 'firestore' };
      } catch (err) {
        emitUpdate();
        return { mode: 'local', error: err instanceof Error ? err.message : 'Offline' };
      }
    }
    emitUpdate();
    return { mode: 'local' };
  }

  public async deleteMembershipDraft(id: string): Promise<void> {
    this.setItem(
      KEYS.MEMBERSHIP_DRAFTS,
      this.getMembershipDrafts().filter((d) => d.id !== id)
    );
    if (canSyncFirestore()) {
      try {
        await firestoreApi.deleteMembershipDraft(id);
      } catch {
        // ignore if offline
      }
    }
    emitUpdate();
  }

  // Ministries
  public getMinistries(): Ministry[] {
    return this.getItem<Ministry[]>(KEYS.MINISTRIES, INITIAL_MINISTRIES);
  }

  public saveMinistry(ministry: Ministry, actor?: User | null): void {
    const list = this.getMinistries();
    const idx = list.findIndex((m) => m.id === ministry.id);
    if (idx >= 0) list[idx] = ministry;
    else list.push(ministry);
    this.setItem(KEYS.MINISTRIES, list);
    this.addAuditLog(actor, idx >= 0 ? 'Ministry Updated' : 'Ministry Created', 'Ministries', `${ministry.name} (${ministry.code})`, 'info');
    emitUpdate();
  }

  public getMinistryMembers(): MinistryMember[] {
    return this.getItem<MinistryMember[]>(KEYS.MINISTRY_MEMBERS, []);
  }

  public addMinistryMember(mm: MinistryMember, actor?: User | null): void {
    const list = this.getMinistryMembers();
    const idx = list.findIndex((x) => x.ministryId === mm.ministryId && x.memberId === mm.memberId);
    if (idx >= 0) list[idx] = mm;
    else list.push(mm);
    this.setItem(KEYS.MINISTRY_MEMBERS, list);
    this.addAuditLog(actor, 'Ministry Assignment', 'Ministries', `Assigned member ${mm.memberId} to ministry ${mm.ministryId} as ${mm.roleInMinistry}.`, 'info');
    emitUpdate();
  }

  public removeMinistryMember(id: string): void {
    this.setItem(KEYS.MINISTRY_MEMBERS, this.getMinistryMembers().filter((x) => x.id !== id));
    emitUpdate();
  }

  // Attendance
  public getAttendance(): AttendanceRecord[] {
    return this.getItem<AttendanceRecord[]>(KEYS.ATTENDANCE, []);
  }

  public saveAttendance(record: AttendanceRecord, entries: AttendanceEntry[] | undefined, actor?: User | null): void {
    const list = this.getAttendance();
    const idx = list.findIndex((a) => a.id === record.id);
    const saved: AttendanceRecord = {
      ...record,
      syncStatus: canSyncFirestore() ? 'synced' : isFirebaseConfigured() ? 'pending_sync' : 'saved_local',
      createdAt: record.createdAt || new Date().toISOString(),
    };
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    this.setItem(KEYS.ATTENDANCE, list);

    if (entries) {
      const existing = this.getAttendanceEntries().filter((e) => e.sessionId !== record.id);
      this.setItem(KEYS.ATTENDANCE_ENTRIES, [...entries, ...existing]);
      for (const entry of entries) {
        this.syncWrite(
          firestoreApi.saveAttendanceEntry({ ...entry, districtId: saved.districtId, localAssemblyId: saved.localAssemblyId }),
          'attendance',
          entry.id,
          'upsert',
          entry
        );
      }
    }
    this.syncWrite(firestoreApi.saveAttendance(saved), 'attendance', saved.id, 'upsert', saved);
    this.addAuditLog(actor, idx >= 0 ? 'Attendance Updated' : 'Attendance Recorded', 'Attendance', `${saved.serviceType} (${saved.date}) at ${saved.localAssemblyName} — Total: ${saved.total}.`, 'info');
    emitUpdate();
  }

  public getAttendanceEntries(sessionId?: string): AttendanceEntry[] {
    const all = this.getItem<AttendanceEntry[]>(KEYS.ATTENDANCE_ENTRIES, []);
    return sessionId ? all.filter((e) => e.sessionId === sessionId) : all;
  }

  public deleteAttendance(id: string, actor?: User | null): void {
    const list = this.getAttendance();
    const target = list.find((a) => a.id === id);
    if (!target) return;
    this.setItem(KEYS.ATTENDANCE, list.filter((a) => a.id !== id));
    this.setItem(KEYS.ATTENDANCE_ENTRIES, this.getAttendanceEntries().filter((e) => e.sessionId !== id));
    this.syncWrite(firestoreApi.deleteAttendance(id), 'attendance', id, 'delete', { id });
    this.addAuditLog(actor, 'Attendance Deleted', 'Attendance', `Removed ${target.serviceType} (${target.date}) at ${target.localAssemblyName}.`, 'warning');
    emitUpdate();
  }

  // Visitation (DVMS)
  public getVisitationPlans(): VisitationPlan[] {
    return this.getItem<VisitationPlan[]>(KEYS.VISITATION_PLANS, []);
  }

  public saveVisitationPlan(plan: VisitationPlan, actor?: User | null): void {
    const list = this.getVisitationPlans();
    const idx = list.findIndex((p) => p.id === plan.id);
    if (idx >= 0) list[idx] = { ...plan, updatedAt: new Date().toISOString() };
    else list.unshift(plan);
    this.setItem(KEYS.VISITATION_PLANS, list);
    this.syncWrite(firestoreApi.saveVisitationPlan(plan), 'visitation_plan', plan.id, 'upsert', plan);
    this.addAuditLog(actor, idx >= 0 ? 'Visit Plan Updated' : 'Visit Scheduled', 'Visitation', `${plan.title} (${plan.scheduledDate}) — ${plan.status}.`, 'info');
    emitUpdate();
  }

  public getVisitationRecords(): VisitationRecord[] {
    return this.getItem<VisitationRecord[]>(KEYS.VISITATION_RECORDS, []);
  }

  public saveVisitationRecord(record: VisitationRecord, actor?: User | null): void {
    const list = this.getVisitationRecords();
    const idx = list.findIndex((r) => r.id === record.id);
    const saved: VisitationRecord = {
      ...record,
      syncStatus: canSyncFirestore() ? 'synced' : isFirebaseConfigured() ? 'pending_sync' : 'saved_local',
    };
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    this.setItem(KEYS.VISITATION_RECORDS, list);

    // Update member lastVisited if linked
    if (record.memberId) {
      const member = this.getMembers().find((m) => m.id === record.memberId);
      if (member) {
        this.updateMember(
          { ...member, lastVisited: record.visitDate, followUpNeeded: record.followUpRequired },
          actor
        );
      }
    }
    this.syncWrite(firestoreApi.saveVisitationRecord(saved), 'visitation_record', saved.id, 'upsert', saved);
    this.addAuditLog(actor, 'Visit Completed', 'Visitation', `${saved.purpose} (${saved.visitDate}) at ${saved.localAssemblyName}.`, 'info');
    emitUpdate();
  }

  public getFollowUpTasks(): FollowUpTask[] {
    return this.getItem<FollowUpTask[]>(KEYS.FOLLOW_UPS, []);
  }

  public saveFollowUpTask(task: FollowUpTask, actor?: User | null): void {
    const list = this.getFollowUpTasks();
    const idx = list.findIndex((t) => t.id === task.id);
    if (idx >= 0) list[idx] = task;
    else list.unshift(task);
    this.setItem(KEYS.FOLLOW_UPS, list);
    this.syncWrite(firestoreApi.saveFollowUpTask(task), 'follow_up', task.id, 'upsert', task);
    this.addAuditLog(actor, idx >= 0 ? 'Follow-Up Updated' : 'Follow-Up Created', 'Visitation', `${task.title} — ${task.status}.`, 'info');
    emitUpdate();
  }

  public deleteVisitationPlan(id: string, actor?: User | null): void {
    const list = this.getVisitationPlans();
    const target = list.find((p) => p.id === id);
    if (!target) return;
    this.setItem(KEYS.VISITATION_PLANS, list.filter((p) => p.id !== id));
    this.syncWrite(firestoreApi.deleteVisitationPlan(id), 'visitation_plan', id, 'delete', { id });
    this.addAuditLog(actor, 'Visit Plan Deleted', 'Visitation', `Removed plan "${target.title}".`, 'warning');
    emitUpdate();
  }

  public deleteVisitationRecord(id: string, actor?: User | null): void {
    const list = this.getVisitationRecords();
    const target = list.find((r) => r.id === id);
    if (!target) return;
    this.setItem(KEYS.VISITATION_RECORDS, list.filter((r) => r.id !== id));
    this.syncWrite(firestoreApi.deleteVisitationRecord(id), 'visitation_record', id, 'delete', { id });
    this.addAuditLog(actor, 'Visit Record Deleted', 'Visitation', `Removed visit record ${target.purpose} (${target.visitDate}).`, 'warning');
    emitUpdate();
  }

  public deleteFollowUpTask(id: string, actor?: User | null): void {
    const list = this.getFollowUpTasks();
    const target = list.find((t) => t.id === id);
    if (!target) return;
    this.setItem(KEYS.FOLLOW_UPS, list.filter((t) => t.id !== id));
    this.syncWrite(firestoreApi.deleteFollowUpTask(id), 'follow_up', id, 'delete', { id });
    this.addAuditLog(actor, 'Follow-Up Deleted', 'Visitation', `Removed follow-up "${target.title}".`, 'warning');
    emitUpdate();
  }

  // Finance & Tithe
  public getFinanceCategories(): FinanceCategory[] {
    return this.getItem<FinanceCategory[]>(KEYS.FINANCE_CATS, INITIAL_FINANCE_CATEGORIES);
  }

  public saveFinanceCategory(cat: FinanceCategory, actor?: User | null): void {
    const list = this.getFinanceCategories();
    const idx = list.findIndex((c) => c.id === cat.id);
    if (idx >= 0) list[idx] = cat;
    else list.push(cat);
    this.setItem(KEYS.FINANCE_CATS, list);
    this.addAuditLog(actor, 'Finance Category Saved', 'Finance', `${cat.name} (${cat.type})`, 'info');
    emitUpdate();
  }

  public getTransactions(): FinancialTransaction[] {
    return this.getItem<FinancialTransaction[]>(KEYS.TRANSACTIONS, []);
  }

  public saveTransaction(tx: FinancialTransaction, actor?: User | null): void {
    const list = this.getTransactions();
    const idx = list.findIndex((t) => t.id === tx.id);
    const saved: FinancialTransaction = {
      ...tx,
      syncStatus: canSyncFirestore() ? 'synced' : isFirebaseConfigured() ? 'pending_sync' : 'saved_local',
    };
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    this.setItem(KEYS.TRANSACTIONS, list);
    this.syncWrite(firestoreApi.saveTransaction(saved), 'finance', saved.id, 'upsert', saved);
    this.addAuditLog(actor, idx >= 0 ? 'Transaction Updated' : 'Transaction Recorded', 'Finance', `${saved.type} ${saved.categoryName} (${saved.currency} ${saved.amount}) — ${saved.referenceNumber}.`, 'info');
    emitUpdate();
  }

  public getTitheRecords(): TitheRecord[] {
    return this.getItem<TitheRecord[]>(KEYS.TITHE, []);
  }

  public saveTitheRecord(rec: TitheRecord, actor?: User | null): void {
    const list = this.getTitheRecords();
    const idx = list.findIndex((r) => r.id === rec.id);
    if (idx >= 0) list[idx] = rec;
    else list.unshift(rec);
    this.setItem(KEYS.TITHE, list);
    this.syncWrite(firestoreApi.saveTitheRecord(rec), 'tithe', rec.id, 'upsert', rec);
    this.addAuditLog(actor, idx >= 0 ? 'Tithe Updated' : 'Tithe Recorded', 'Finance', `Tithe receipt ${rec.receiptNumber} (${rec.currency} ${rec.amount}) for ${rec.periodMonth}.`, 'info');
    emitUpdate();
  }

  public deleteTransaction(id: string, actor?: User | null): void {
    const list = this.getTransactions();
    const target = list.find((t) => t.id === id);
    if (!target) return;
    this.setItem(KEYS.TRANSACTIONS, list.filter((t) => t.id !== id));
    this.syncWrite(firestoreApi.deleteTransaction(id), 'finance', id, 'delete', { id });
    this.addAuditLog(actor, 'Transaction Deleted', 'Finance', `Removed transaction ${target.referenceNumber} (${target.currency} ${target.amount}).`, 'warning');
    emitUpdate();
  }

  public deleteTitheRecord(id: string, actor?: User | null): void {
    const list = this.getTitheRecords();
    const target = list.find((r) => r.id === id);
    if (!target) return;
    this.setItem(KEYS.TITHE, list.filter((r) => r.id !== id));
    this.syncWrite(firestoreApi.deleteTitheRecord(id), 'tithe', id, 'delete', { id });
    this.addAuditLog(actor, 'Tithe Deleted', 'Finance', `Removed tithe receipt ${target.receiptNumber} (${target.currency} ${target.amount}).`, 'warning');
    emitUpdate();
  }

  // Welfare
  public getWelfareEvents(): WelfareEvent[] {
    return this.getItem<WelfareEvent[]>(KEYS.WELFARE, []);
  }

  public saveWelfareEvent(event: WelfareEvent, actor?: User | null): void {
    const list = this.getWelfareEvents();
    const idx = list.findIndex((e) => e.id === event.id);
    if (idx >= 0) list[idx] = event;
    else list.unshift(event);
    this.setItem(KEYS.WELFARE, list);
    this.syncWrite(firestoreApi.saveWelfareEvent(event), 'welfare_event', event.id, 'upsert', event);
    this.addAuditLog(actor, idx >= 0 ? 'Welfare Event Updated' : 'Welfare Event Created', 'Welfare', `${event.title} (${event.status}) — Calc: ${event.calculatedTotal}.`, 'info');
    emitUpdate();
  }

  public deleteWelfareEvent(id: string, actor?: User | null): void {
    const list = this.getWelfareEvents();
    const target = list.find((e) => e.id === id);
    if (!target) return;
    this.setItem(KEYS.WELFARE, list.filter((e) => e.id !== id));
    this.syncWrite(firestoreApi.deleteWelfareEvent(id), 'welfare_event', id, 'delete', { id });
    this.addAuditLog(actor, 'Welfare Event Deleted', 'Welfare', `Removed welfare event "${target.title}".`, 'warning');
    emitUpdate();
  }

  // Returns
  public getReturns(): ReportReturn[] {
    return this.getItem<ReportReturn[]>(KEYS.RETURNS, []);
  }

  public saveReturn(ret: ReportReturn, actor?: User | null): void {
    const list = this.getReturns();
    const idx = list.findIndex((r) => r.id === ret.id);
    if (idx >= 0) list[idx] = ret;
    else list.unshift(ret);
    this.setItem(KEYS.RETURNS, list);
    this.syncWrite(firestoreApi.saveReturn(ret), 'report_return', ret.id, 'upsert', ret);
    this.addAuditLog(actor, idx >= 0 ? 'Return Updated' : 'Return Created', 'Reports', `${ret.returnNumber} — ${ret.title} (${ret.status}).`, 'info');
    emitUpdate();
  }

  public deleteReturn(id: string, actor?: User | null): void {
    const list = this.getReturns();
    const target = list.find((r) => r.id === id);
    if (!target) return;
    this.setItem(KEYS.RETURNS, list.filter((r) => r.id !== id));
    this.syncWrite(firestoreApi.deleteReturn(id), 'report_return', id, 'delete', { id });
    this.addAuditLog(actor, 'Return Deleted', 'Reports', `Removed return ${target.returnNumber} — ${target.title}.`, 'warning');
    emitUpdate();
  }

  // Minutes, Documents & Templates
  public getMinutes(): MinutesRecord[] {
    return this.getItem<MinutesRecord[]>(KEYS.MINUTES, []);
  }

  public saveMinutes(record: MinutesRecord, actor?: User | null): void {
    const list = this.getMinutes();
    const idx = list.findIndex((m) => m.id === record.id);
    const saved = { ...record, updatedAt: new Date().toISOString() };
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    this.setItem(KEYS.MINUTES, list);
    this.syncWrite(firestoreApi.saveMinutes(saved), 'minutes', saved.id, 'upsert', saved);
    this.addAuditLog(actor, idx >= 0 ? 'Minutes Updated' : 'Minutes Created', 'Documents', `${saved.referenceNumber} — ${saved.title}.`, 'info');
    emitUpdate();
  }

  public deleteMinutes(id: string, actor?: User | null): void {
    const list = this.getMinutes();
    const target = list.find((m) => m.id === id);
    if (!target) return;
    this.setItem(KEYS.MINUTES, list.filter((m) => m.id !== id));
    this.syncWrite(firestoreApi.deleteMinutes(id), 'minutes', id, 'delete', { id });
    this.addAuditLog(actor, 'Minutes Deleted', 'Documents', `Removed minutes ${target.referenceNumber} — ${target.title}.`, 'warning');
    emitUpdate();
  }

  public getDocuments(): DocumentRecord[] {
    return this.getItem<DocumentRecord[]>(KEYS.DOCUMENTS, []);
  }

  public saveDocument(doc: DocumentRecord, actor?: User | null): void {
    const list = this.getDocuments();
    const idx = list.findIndex((d) => d.id === doc.id);
    if (idx >= 0) list[idx] = doc;
    else list.unshift(doc);
    this.setItem(KEYS.DOCUMENTS, list);
    const { dataUrl: _omitted, ...remoteDoc } = doc;
    this.syncWrite(firestoreApi.saveDocument(remoteDoc), 'document', doc.id, 'upsert', remoteDoc);
    this.addAuditLog(actor, 'Document Uploaded', 'Documents', `${doc.title} (${doc.fileName}).`, 'info');
    emitUpdate();
  }

  public deleteDocument(id: string, actor?: User | null): void {
    const target = this.getDocuments().find((d) => d.id === id);
    this.setItem(KEYS.DOCUMENTS, this.getDocuments().filter((d) => d.id !== id));
    this.syncWrite(firestoreApi.deleteDocument(id), 'document', id, 'delete', { id });
    if (target) {
      this.addAuditLog(actor, 'Document Deleted', 'Documents', `Removed ${target.title}.`, 'warning');
    }
    emitUpdate();
  }

  public getReportTemplates(): ReportTemplate[] {
    return this.getItem<ReportTemplate[]>(KEYS.TEMPLATES, INITIAL_REPORT_TEMPLATES);
  }

  public saveReportTemplate(tpl: ReportTemplate, actor?: User | null): void {
    const list = this.getReportTemplates();
    const idx = list.findIndex((t) => t.id === tpl.id);
    if (idx >= 0) list[idx] = tpl;
    else list.push(tpl);
    this.setItem(KEYS.TEMPLATES, list);
    this.addAuditLog(actor, 'Template Saved', 'Documents', `Saved template: ${tpl.name}.`, 'info');
    emitUpdate();
  }

  // Full JSON Backup Export
  public exportBackupJson(): string {
    const payload = {
      exportedAt: new Date().toISOString(),
      schemaVersion: '2.0',
      settings: this.getSettings(),
      assemblies: this.getAssemblies(),
      officers: this.getOfficers(),
      households: this.getHouseholds(),
      householdLinks: this.getHouseholdLinks(),
      members: this.getMembers(),
      memberRelationships: this.getMemberRelationships(),
      ministries: this.getMinistries(),
      ministryMembers: this.getMinistryMembers(),
      attendance: this.getAttendance(),
      attendanceEntries: this.getAttendanceEntries(),
      visitationPlans: this.getVisitationPlans(),
      visitationRecords: this.getVisitationRecords(),
      followUpTasks: this.getFollowUpTasks(),
      financeCategories: this.getFinanceCategories(),
      transactions: this.getTransactions(),
      titheRecords: this.getTitheRecords(),
      welfareEvents: this.getWelfareEvents(),
      returns: this.getReturns(),
      minutes: this.getMinutes(),
      documents: this.getDocuments().map(({ dataUrl: _d, ...meta }) => meta),
      templates: this.getReportTemplates(),
      membershipFormConfig: this.getMembershipFormConfig(),
      membershipDrafts: this.getMembershipDrafts(),
      auditLogs: this.getAuditLogs(),
    };
    return JSON.stringify(payload, null, 2);
  }
}

export const storageService = new StorageService();
storageService.init();
