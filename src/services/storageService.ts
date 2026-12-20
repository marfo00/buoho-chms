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
  MemberRelationshipType,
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
import { isSupabaseConfigured, supabase } from '../lib/supabase';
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

function mapMemberRowToModel(r: Record<string, unknown>): Member {
  const membershipStatus = (r.membership_status as Member['membershipStatus']) || 'Full Member';
  const rawType = r.member_type ? String(r.member_type) : undefined;
  const memberType: Member['memberType'] =
    rawType === 'New Convert' || rawType === 'Member'
      ? rawType
      : membershipStatus === 'New Convert'
      ? 'New Convert'
      : 'Member';
  return {
    id: String(r.id),
    memberCode: r.member_code ? String(r.member_code) : undefined,
    fullName: String(r.full_name || ''),
    firstName: r.first_name ? String(r.first_name) : undefined,
    middleName: r.middle_name ? String(r.middle_name) : undefined,
    lastName: r.last_name ? String(r.last_name) : undefined,
    gender: (r.gender as Member['gender']) || 'Unknown',
    dateOfBirth: r.date_of_birth ? String(r.date_of_birth) : undefined,
    placeOfBirth: r.place_of_birth ? String(r.place_of_birth) : undefined,
    hometown: r.hometown ? String(r.hometown) : undefined,
    approximateAge: r.approximate_age != null ? Number(r.approximate_age) : undefined,
    nationality: r.nationality ? String(r.nationality) : undefined,
    phone: String(r.phone || ''),
    alternatePhone: r.alternate_phone ? String(r.alternate_phone) : undefined,
    email: r.email ? String(r.email) : undefined,
    householdId: r.household_id ? String(r.household_id) : undefined,
    relationshipToHead: r.relationship_to_head as Member['relationshipToHead'],
    localAssemblyId: String(r.local_assembly_id || ''),
    localAssemblyName: String(r.local_assembly_name || ''),
    districtId: String(r.district_id || 'dist-buoho'),
    memberType,
    membershipStatus,
    ageClass: (r.age_class as Member['ageClass']) || 'Adult',
    dateJoined: String(r.date_joined || ''),
    dateConverted: r.date_converted ? String(r.date_converted) : undefined,
    dateBaptized: r.date_baptized ? String(r.date_baptized) : undefined,
    previousChurch: r.previous_church ? String(r.previous_church) : undefined,
    address: String(r.address || ''),
    addressLine1: r.address_line_1 ? String(r.address_line_1) : undefined,
    streetName: r.street_name ? String(r.street_name) : undefined,
    cityTown: r.city_town ? String(r.city_town) : undefined,
    community: r.community ? String(r.community) : undefined,
    digitalAddress: r.digital_address ? String(r.digital_address) : undefined,
    gpsAddress: r.gps_address ? String(r.gps_address) : undefined,
    gps:
      r.gps_lat != null && r.gps_lng != null
        ? {
            latitude: Number(r.gps_lat),
            longitude: Number(r.gps_lng),
            accuracy: r.gps_accuracy != null ? Number(r.gps_accuracy) : undefined,
            capturedAt: String(r.gps_captured_at || r.updated_at || new Date().toISOString()),
          }
        : undefined,
    educationLevel: r.education_level ? String(r.education_level) : undefined,
    educationOther: r.education_other ? String(r.education_other) : undefined,
    occupation: r.occupation ? String(r.occupation) : undefined,
    employmentStatus: r.employment_status ? String(r.employment_status) : undefined,
    skills: Array.isArray(r.skills) ? r.skills.map(String) : undefined,
    maritalStatus: r.marital_status ? String(r.marital_status) : undefined,
    emergencyContactName: r.emergency_contact_name ? String(r.emergency_contact_name) : undefined,
    emergencyContactPhone: r.emergency_contact_phone ? String(r.emergency_contact_phone) : undefined,
    nextOfKinName: r.next_of_kin_name ? String(r.next_of_kin_name) : undefined,
    nextOfKinPhone: r.next_of_kin_phone ? String(r.next_of_kin_phone) : undefined,
    waterBaptized: Boolean(r.water_baptized),
    waterBaptismPlace: r.water_baptism_place ? String(r.water_baptism_place) : undefined,
    waterBaptismDistrictOrChurch: r.water_baptism_district_or_church ? String(r.water_baptism_district_or_church) : undefined,
    waterBaptismMinister: r.water_baptism_minister ? String(r.water_baptism_minister) : undefined,
    holyGhostBaptized: Boolean(r.holy_ghost_baptized),
    holySpiritBaptismDate: r.holy_spirit_baptism_date ? String(r.holy_spirit_baptism_date) : undefined,
    dedicated: r.dedicated != null ? Boolean(r.dedicated) : undefined,
    dedicationDate: r.dedication_date ? String(r.dedication_date) : undefined,
    dedicationMinister: r.dedication_minister ? String(r.dedication_minister) : undefined,
    dedicationChurch: r.dedication_church ? String(r.dedication_church) : undefined,
    communicant: Boolean(r.communicant),
    photoUrl: r.photo_url ? String(r.photo_url) : undefined,
    pastoralNotes: r.pastoral_notes ? String(r.pastoral_notes) : undefined,
    lastVisited: r.last_visited ? String(r.last_visited) : undefined,
    followUpNeeded: Boolean(r.follow_up_needed),
    customFields: r.custom_fields && typeof r.custom_fields === 'object' ? (r.custom_fields as Record<string, unknown>) : undefined,
    changeHistory: Array.isArray(r.change_history) ? (r.change_history as MemberChangeEntry[]) : undefined,
    formConfigVersion: r.form_config_version != null ? Number(r.form_config_version) : undefined,
    isDraft: Boolean(r.is_draft),
    verificationStatus: (r.verification_status as Member['verificationStatus']) || 'Unverified',
    verificationIssues: Array.isArray(r.verification_issues) ? r.verification_issues.map(String) : undefined,
    syncStatus: 'synced',
    dataOrigin: (r.data_origin as Member['dataOrigin']) || 'manual',
    recordedBy: r.recorded_by ? String(r.recorded_by) : undefined,
    createdAt: String(r.created_at || new Date().toISOString()),
    updatedAt: String(r.updated_at || new Date().toISOString()),
  };
}

function mapMemberModelToRow(m: Member): Record<string, unknown> {
  return {
    id: m.id,
    member_code: m.memberCode || null,
    full_name: m.fullName,
    first_name: m.firstName || null,
    middle_name: m.middleName || null,
    last_name: m.lastName || null,
    gender: m.gender || 'Unknown',
    date_of_birth: m.dateOfBirth || null,
    place_of_birth: m.placeOfBirth || null,
    hometown: m.hometown || null,
    approximate_age: m.approximateAge ?? null,
    nationality: m.nationality || null,
    phone: m.phone || '',
    alternate_phone: m.alternatePhone || null,
    email: m.email || null,
    household_id: m.householdId || null,
    relationship_to_head: m.relationshipToHead || null,
    local_assembly_id: m.localAssemblyId,
    local_assembly_name: m.localAssemblyName,
    district_id: m.districtId,
    member_type: m.memberType || (m.membershipStatus === 'New Convert' ? 'New Convert' : 'Member'),
    membership_status: m.membershipStatus,
    age_class: m.ageClass,
    date_joined: m.dateJoined || null,
    date_converted: m.dateConverted || null,
    date_baptized: m.dateBaptized || null,
    previous_church: m.previousChurch || null,
    address: m.address || '',
    address_line_1: m.addressLine1 || null,
    street_name: m.streetName || null,
    city_town: m.cityTown || null,
    community: m.community || null,
    digital_address: m.digitalAddress || null,
    gps_address: m.gpsAddress || null,
    gps_lat: m.gps?.latitude ?? null,
    gps_lng: m.gps?.longitude ?? null,
    gps_accuracy: m.gps?.accuracy ?? null,
    gps_captured_at: m.gps?.capturedAt || null,
    education_level: m.educationLevel || null,
    education_other: m.educationOther || null,
    occupation: m.occupation || null,
    employment_status: m.employmentStatus || null,
    skills: m.skills || [],
    marital_status: m.maritalStatus || null,
    emergency_contact_name: m.emergencyContactName || null,
    emergency_contact_phone: m.emergencyContactPhone || null,
    next_of_kin_name: m.nextOfKinName || null,
    next_of_kin_phone: m.nextOfKinPhone || null,
    water_baptized: Boolean(m.waterBaptized),
    water_baptism_place: m.waterBaptismPlace || null,
    water_baptism_district_or_church: m.waterBaptismDistrictOrChurch || null,
    water_baptism_minister: m.waterBaptismMinister || null,
    holy_ghost_baptized: Boolean(m.holyGhostBaptized),
    holy_spirit_baptism_date: m.holySpiritBaptismDate || null,
    dedicated: m.dedicated ?? null,
    dedication_date: m.dedicationDate || null,
    dedication_minister: m.dedicationMinister || null,
    dedication_church: m.dedicationChurch || null,
    communicant: Boolean(m.communicant),
    photo_url: m.photoUrl || null,
    pastoral_notes: m.pastoralNotes || null,
    last_visited: m.lastVisited || null,
    follow_up_needed: Boolean(m.followUpNeeded),
    custom_fields: m.customFields || {},
    change_history: m.changeHistory || [],
    form_config_version: m.formConfigVersion ?? null,
    is_draft: Boolean(m.isDraft),
    verification_status: m.verificationStatus,
    verification_issues: m.verificationIssues || [],
    data_origin: m.dataOrigin,
    recorded_by: m.recordedBy || null,
    created_at: m.createdAt,
    updated_at: m.updatedAt,
  };
}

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

    if (isSupabaseConfigured()) {
      void this.syncFromSupabase();
    }
  }

  private async enqueueRemote(
    entityType: SyncQueueItem['entityType'],
    entityId: string,
    operation: 'upsert' | 'delete',
    payload: unknown
  ) {
    if (!isSupabaseConfigured()) return;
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

  public async testSupabaseConnection(): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured() || !supabase) {
      return { ok: false, message: 'Supabase URL or anon key is not configured in environment variables.' };
    }
    try {
      const { error } = await supabase.from('local_assemblies').select('id').limit(1);
      if (error) return { ok: false, message: error.message };
      return { ok: true, message: 'Connected to Supabase successfully.' };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : 'Connection failed.' };
    }
  }

  public async syncFromSupabase(): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured() || !supabase) {
      return { ok: false, message: 'Supabase not configured — operating in local offline mode.' };
    }
    try {
      const [
        assembliesRes,
        officersRes,
        householdsRes,
        membersRes,
        attendanceRes,
        welfareRes,
        returnsRes,
      ] = await Promise.all([
        supabase.from('local_assemblies').select('*'),
        supabase.from('church_officers').select('*'),
        supabase.from('households').select('*'),
        supabase.from('members').select('*'),
        supabase.from('attendance_records').select('*'),
        supabase.from('welfare_events').select('*, welfare_contributions(*)'),
        supabase.from('report_returns').select('*'),
      ]);

      const errors = [
        assembliesRes.error,
        officersRes.error,
        householdsRes.error,
        membersRes.error,
        attendanceRes.error,
        welfareRes.error,
        returnsRes.error,
      ].filter(Boolean);

      if (errors.length > 0) {
        this.lastSyncError = errors[0]!.message;
        return { ok: false, message: `Sync warning: ${this.lastSyncError}` };
      }

      if (assembliesRes.data && assembliesRes.data.length > 0) {
        const mapped: LocalAssembly[] = assembliesRes.data.map((r: Record<string, unknown>) => ({
          id: String(r.id),
          name: String(r.name),
          code: String(r.code || ''),
          districtId: String(r.district_id || 'dist-buoho'),
          districtName: String(r.district_name || 'Buoho District'),
          location: String(r.location || ''),
          community: r.community ? String(r.community) : undefined,
          presidingElderName: String(r.presiding_elder_name || ''),
          secretaryName: String(r.secretary_name || ''),
          phone: String(r.phone || ''),
          establishedYear: r.established_year ? Number(r.established_year) : undefined,
          status: (r.status as LocalAssembly['status']) || 'Active',
          verificationStatus: (r.verification_status as LocalAssembly['verificationStatus']) || 'Unverified',
        }));
        this.setItem(KEYS.ASSEMBLIES, mapped);
      }

      if (officersRes.data && officersRes.data.length > 0) {
        const mapped: ChurchOfficer[] = officersRes.data.map((r: Record<string, unknown>) => ({
          id: String(r.id),
          fullName: String(r.full_name),
          gender: (r.gender as 'Male' | 'Female') || 'Male',
          phone: String(r.phone || ''),
          email: r.email ? String(r.email) : undefined,
          officerRole: (r.officer_role as ChurchOfficer['officerRole']) || 'Elder',
          districtId: String(r.district_id || 'dist-buoho'),
          districtName: String(r.district_name || 'Buoho District'),
          localAssemblyId: String(r.local_assembly_id || ''),
          localAssemblyName: String(r.local_assembly_name || ''),
          status: (r.status as ChurchOfficer['status']) || 'Active',
          dateOrdained: r.date_ordained ? String(r.date_ordained) : undefined,
          photoUrl: r.photo_url ? String(r.photo_url) : undefined,
          notes: r.notes ? String(r.notes) : undefined,
          verificationStatus: (r.verification_status as ChurchOfficer['verificationStatus']) || 'Imported',
          verificationIssues: Array.isArray(r.verification_issues) ? (r.verification_issues as string[]) : undefined,
          dataOrigin: (r.data_origin as ChurchOfficer['dataOrigin']) || 'imported',
        }));
        this.setItem(KEYS.OFFICERS, mapped);
      }

      if (householdsRes.data && householdsRes.data.length > 0) {
        const mapped: Household[] = householdsRes.data.map((r: Record<string, unknown>) => ({
          id: String(r.id),
          householdCode: String(r.household_code || r.id),
          name: String(r.name),
          districtId: String(r.district_id || 'dist-buoho'),
          localAssemblyId: String(r.local_assembly_id || ''),
          localAssemblyName: String(r.local_assembly_name || ''),
          community: String(r.community || ''),
          residentialAddress: String(r.residential_address || ''),
          digitalAddress: r.digital_address ? String(r.digital_address) : undefined,
          landmark: r.landmark ? String(r.landmark) : undefined,
          directions: r.directions ? String(r.directions) : undefined,
          gps:
            r.gps_lat != null && r.gps_lng != null
              ? {
                  latitude: Number(r.gps_lat),
                  longitude: Number(r.gps_lng),
                  accuracy: r.gps_accuracy != null ? Number(r.gps_accuracy) : undefined,
                  capturedAt: String(r.gps_captured_at || r.updated_at || new Date().toISOString()),
                }
              : undefined,
          headMemberId: r.head_member_id ? String(r.head_member_id) : undefined,
          headName: r.head_name ? String(r.head_name) : undefined,
          primaryPhone: r.primary_phone ? String(r.primary_phone) : undefined,
          notes: r.notes ? String(r.notes) : undefined,
          verificationStatus: (r.verification_status as Household['verificationStatus']) || 'Unverified',
          syncStatus: 'synced',
          dataOrigin: (r.data_origin as Household['dataOrigin']) || 'field_collection',
          recordedByUserId: String(r.recorded_by_user_id || ''),
          recordedByName: String(r.recorded_by_name || ''),
          createdAt: String(r.created_at || new Date().toISOString()),
          updatedAt: String(r.updated_at || new Date().toISOString()),
        }));
        this.setItem(KEYS.HOUSEHOLDS, mapped);
      }

      if (membersRes.data && membersRes.data.length > 0) {
        const mapped: Member[] = membersRes.data.map((r: Record<string, unknown>) => mapMemberRowToModel(r));
        this.setItem(KEYS.MEMBERS, mapped);
      }

      // Optionally sync configurable membership form & drafts (safe if migration 002 not yet applied)
      try {
        const { data: cfgRows, error: cfgErr } = await supabase
          .from('membership_form_configs')
          .select('*')
          .eq('status', 'published')
          .order('version', { ascending: false })
          .limit(1);
        if (!cfgErr && cfgRows && cfgRows.length > 0) {
          const row = cfgRows[0] as Record<string, unknown>;
          const remoteCfg: MembershipFormConfig = {
            id: String(row.id),
            organizationTitle: String(row.organization_title || 'THE CHURCH OF PENTECOST'),
            formTitle: String(row.form_title || 'CHURCH MEMBERSHIP REGISTRATION FORM'),
            introText: String(row.intro_text || ''),
            version: Number(row.version || 1),
            status: (row.status as 'draft' | 'published') || 'published',
            sections: Array.isArray(row.sections) ? (row.sections as MembershipFormConfig['sections']) : [],
            publishedAt: row.published_at ? String(row.published_at) : undefined,
            publishedBy: row.published_by ? String(row.published_by) : undefined,
            updatedAt: String(row.updated_at || new Date().toISOString()),
            updatedBy: row.updated_by ? String(row.updated_by) : undefined,
          };
          if (remoteCfg.sections.length > 0) {
            this.setItem(KEYS.MEMBERSHIP_FORM_CONFIG, remoteCfg);
          }
        }
      } catch {
        // Ignore if table not yet migrated
      }

      try {
        const { data: draftRows, error: draftErr } = await supabase
          .from('membership_drafts')
          .select('*')
          .order('updated_at', { ascending: false });
        if (!draftErr && draftRows) {
          const mappedDrafts: MembershipDraft[] = draftRows.map((d: Record<string, unknown>) => ({
            id: String(d.id),
            memberId: d.member_id ? String(d.member_id) : undefined,
            householdId: d.household_id ? String(d.household_id) : undefined,
            assemblyId: String(d.assembly_id || ''),
            assemblyName: String(d.assembly_name || ''),
            displayName: String(d.display_name || 'Untitled Registration Draft'),
            values: d.values && typeof d.values === 'object' ? (d.values as Record<string, unknown>) : {},
            createdAt: String(d.created_at || new Date().toISOString()),
            updatedAt: String(d.updated_at || new Date().toISOString()),
            recordedByUserId: String(d.recorded_by_user_id || ''),
            recordedByName: String(d.recorded_by_name || ''),
          }));
          if (mappedDrafts.length > 0) {
            this.setItem(KEYS.MEMBERSHIP_DRAFTS, mappedDrafts);
          }
        }
      } catch {
        // Ignore if table not yet migrated
      }

      // Optionally sync relational member_relationships (safe if migration 003 not yet applied)
      try {
        const { data: relRows, error: relErr } = await supabase
          .from('member_relationships')
          .select('*');
        if (!relErr && relRows) {
          const mappedRels: MemberRelationship[] = relRows.map((r: Record<string, unknown>) => ({
            id: String(r.id),
            districtId: String(r.district_id || 'dist-buoho'),
            localAssemblyId: String(r.local_assembly_id || ''),
            personId: String(r.person_id),
            relatedMemberId: String(r.related_member_id),
            relationshipType: (r.relationship_type as MemberRelationshipType) || 'Relative',
            isPrimary: Boolean(r.is_primary),
            startDate: r.start_date ? String(r.start_date) : undefined,
            endDate: r.end_date ? String(r.end_date) : undefined,
            notes: r.notes ? String(r.notes) : undefined,
            createdBy: r.created_by ? String(r.created_by) : undefined,
            createdAt: String(r.created_at || new Date().toISOString()),
            updatedAt: String(r.updated_at || new Date().toISOString()),
          }));
          if (mappedRels.length > 0) {
            this.setItem(KEYS.MEMBER_RELATIONSHIPS, mappedRels);
          }
        }
      } catch {
        // Ignore if table not yet migrated
      }

      if (attendanceRes.data && attendanceRes.data.length > 0) {
        const mapped: AttendanceRecord[] = attendanceRes.data.map((r: Record<string, unknown>) => ({
          id: String(r.id),
          serviceType: (r.service_type as AttendanceRecord['serviceType']) || 'Sunday Divine Service',
          date: String(r.date),
          localAssemblyId: String(r.local_assembly_id || ''),
          localAssemblyName: String(r.local_assembly_name || ''),
          districtId: String(r.district_id || 'dist-buoho'),
          mode: (r.mode as 'individual' | 'aggregate') || 'aggregate',
          adultMen: Number(r.adult_men || 0),
          adultWomen: Number(r.adult_women || 0),
          youth: Number(r.youth || 0),
          children: Number(r.children || 0),
          visitors: Number(r.visitors || 0),
          total: Number(r.total || 0),
          verified: Boolean(r.verified),
          recordedBy: String(r.recorded_by || ''),
          syncStatus: 'synced',
        }));
        this.setItem(KEYS.ATTENDANCE, mapped);
      }

      if (welfareRes.data && welfareRes.data.length > 0) {
        const mapped: WelfareEvent[] = welfareRes.data.map((r: Record<string, unknown>) => {
          const contribs = Array.isArray(r.welfare_contributions) ? r.welfare_contributions : [];
          return {
            id: String(r.id),
            title: String(r.title),
            eventType: (r.event_type as WelfareEvent['eventType']) || 'Other',
            recipient: String(r.recipient || ''),
            declaredTotal: r.declared_total != null ? Number(r.declared_total) : null,
            calculatedTotal: Number(r.calculated_total || 0),
            reconciled: Boolean(r.reconciled),
            difference: Number(r.difference || 0),
            paymentInfo: String(r.payment_info || ''),
            rawWhatsAppText: String(r.raw_whatsapp_text || ''),
            status: (r.status as WelfareEvent['status']) || 'Draft',
            createdAt: String(r.created_at || new Date().toISOString()),
            districtId: String(r.district_id || 'dist-buoho'),
            contributions: contribs.map((c: Record<string, unknown>) => ({
              id: String(c.id),
              welfareEventId: String(c.welfare_event_id),
              rawLine: String(c.raw_line || ''),
              contributorName: String(c.contributor_name || ''),
              matchedOfficerId: c.matched_officer_id ? String(c.matched_officer_id) : undefined,
              matchedOfficerName: c.matched_officer_name ? String(c.matched_officer_name) : undefined,
              matchedLocalAssembly: c.matched_local_assembly ? String(c.matched_local_assembly) : undefined,
              matchStatus: (c.match_status as 'MATCHED' | 'JOINT' | 'UNMATCHED') || 'UNMATCHED',
              amount: Number(c.amount || 0),
              isJoint: Boolean(c.is_joint),
              paymentStatus: (c.payment_status as 'Declared' | 'Received & Verified') || 'Declared',
              notes: c.notes ? String(c.notes) : undefined,
            })),
          };
        });
        this.setItem(KEYS.WELFARE, mapped);
      }

      if (returnsRes.data && returnsRes.data.length > 0) {
        const mapped: ReportReturn[] = returnsRes.data.map((r: Record<string, unknown>) => ({
          id: String(r.id),
          returnNumber: String(r.return_number || ''),
          title: String(r.title || ''),
          returnType: (r.return_type as ReportReturn['returnType']) || 'Monthly District Return',
          period: String(r.period || ''),
          jurisdictionLevel: (r.jurisdiction_level as 'district' | 'local') || 'local',
          localAssemblyId: r.local_assembly_id ? String(r.local_assembly_id) : undefined,
          localAssemblyName: r.local_assembly_name ? String(r.local_assembly_name) : undefined,
          districtName: String(r.district_name || 'Buoho District'),
          submittedBy: String(r.submitted_by || ''),
          submittedRole: String(r.submitted_role || ''),
          status: (r.status as ReportReturn['status']) || 'Draft',
          createdAt: String(r.created_at || new Date().toISOString()),
          dataSummary: (r.data_summary as ReportReturn['dataSummary']) || {
            totalMembers: 0,
            newConverts: 0,
            transfersIn: 0,
            transfersOut: 0,
            officersCount: 0,
            attendanceAverage: 0,
            totalWelfareOrFinance: 0,
          },
        }));
        this.setItem(KEYS.RETURNS, mapped);
      }

      this.lastSyncedAt = new Date().toISOString();
      this.lastSyncError = null;
      emitUpdate();
      return { ok: true, message: 'Synced with Supabase.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed.';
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
    logs.unshift({
      id: makeId('aud'),
      timestamp: new Date().toISOString(),
      userId: user?.id || 'system',
      userName: user?.name || 'System',
      role: user?.role || 'system',
      action,
      module,
      details,
      severity,
    });
    this.setItem(KEYS.AUDIT, logs.slice(0, 1000));
    emitUpdate();
  }

  // Settings
  public getSettings(): AppSettings {
    return this.getItem<AppSettings>(KEYS.SETTINGS, INITIAL_SETTINGS);
  }

  public saveSettings(settings: AppSettings, actor?: User | null): void {
    const updated = { ...settings, updatedAt: new Date().toISOString() };
    this.setItem(KEYS.SETTINGS, updated);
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
    void this.enqueueRemote('officer', officer.id, 'upsert', officer);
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
    void this.enqueueRemote('officer', officer.id, 'upsert', list[idx]);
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
    void this.enqueueRemote('officer', id, 'delete', { id });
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
      syncStatus: isSupabaseConfigured() ? 'pending_sync' : 'saved_local',
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) list[idx] = synced;
    else list.unshift(synced);
    this.setItem(KEYS.HOUSEHOLDS, list);
    void this.enqueueRemote('household', synced.id, 'upsert', synced);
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
    void this.enqueueRemote('household', id, 'delete', { id });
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
      syncStatus: isSupabaseConfigured() ? 'pending_sync' : 'saved_local',
      createdAt: member.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    list.unshift(saved);
    this.setItem(KEYS.MEMBERS, list);
    void this.enqueueRemote('member', saved.id, 'upsert', saved);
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
      syncStatus: isSupabaseConfigured() ? 'pending_sync' : 'saved_local',
      updatedAt: new Date().toISOString(),
    };
    list[idx] = saved;
    this.setItem(KEYS.MEMBERS, list);
    void this.enqueueRemote('member', saved.id, 'upsert', saved);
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
   * Saves a new or edited member and attempts direct Supabase confirmation when configured.
   * Only reports mode='supabase' when the database confirms the write.
   */
  public async saveMemberWithConfirmation(
    member: Member,
    isEdit: boolean,
    actor?: User | null
  ): Promise<{ ok: boolean; mode: 'supabase' | 'local'; member: Member; error?: string }> {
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

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('members')
          .upsert(mapMemberModelToRow(baseMember), { onConflict: 'id' });
        if (error) {
          const localFallback: Member = { ...baseMember, syncStatus: 'pending_sync' };
          if (existingIdx >= 0) list[existingIdx] = localFallback;
          else list.unshift(localFallback);
          this.setItem(KEYS.MEMBERS, list);
          void this.enqueueRemote('member', localFallback.id, 'upsert', localFallback);
          this.addAuditLog(
            actor,
            isEdit ? 'Member Updated (Pending Sync)' : 'Member Registered (Pending Sync)',
            'Members',
            `${localFallback.fullName} saved locally — Supabase returned: ${error.message}`,
            'warning'
          );
          emitUpdate();
          return { ok: false, mode: 'local', member: localFallback, error: error.message };
        }
        const confirmed: Member = { ...baseMember, syncStatus: 'synced' };
        if (existingIdx >= 0) list[existingIdx] = confirmed;
        else list.unshift(confirmed);
        this.setItem(KEYS.MEMBERS, list);
        this.addAuditLog(
          actor,
          isEdit ? 'Member Updated' : 'Member Registered',
          'Members',
          `${confirmed.fullName} (${confirmed.memberType || confirmed.membershipStatus}) saved and confirmed in Supabase${diffsCount > 0 ? ` — ${diffsCount} field(s) changed` : ''}.`,
          'info'
        );
        emitUpdate();
        return { ok: true, mode: 'supabase', member: confirmed };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach Supabase.';
        const localFallback: Member = { ...baseMember, syncStatus: 'pending_sync' };
        if (existingIdx >= 0) list[existingIdx] = localFallback;
        else list.unshift(localFallback);
        this.setItem(KEYS.MEMBERS, list);
        void this.enqueueRemote('member', localFallback.id, 'upsert', localFallback);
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
    void this.enqueueRemote('member', id, 'delete', { id });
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
  ): Promise<{ ok: boolean; mode: 'supabase' | 'local'; relationship?: MemberRelationship; error?: string }> {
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

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase.from('member_relationships').upsert(
          {
            id: saved.id,
            district_id: saved.districtId,
            local_assembly_id: saved.localAssemblyId,
            person_id: saved.personId,
            related_member_id: saved.relatedMemberId,
            relationship_type: saved.relationshipType,
            is_primary: Boolean(saved.isPrimary),
            start_date: saved.startDate || null,
            end_date: saved.endDate || null,
            notes: saved.notes || null,
            created_by: saved.createdBy || null,
            created_at: saved.createdAt,
            updated_at: saved.updatedAt,
          },
          { onConflict: 'id' }
        );
        if (error) {
          writeLocal();
          void this.enqueueRemote('member_relationship', saved.id, 'upsert', saved);
          this.addAuditLog(
            actor,
            isEdit ? 'Family Link Updated (Pending Sync)' : 'Family Link Added (Pending Sync)',
            'Family',
            `${rName} linked as ${saved.relationshipType} of ${pName} — Supabase returned: ${error.message}`,
            'warning'
          );
          emitUpdate();
          return { ok: false, mode: 'local', relationship: saved, error: error.message };
        }
        writeLocal();
        this.addAuditLog(
          actor,
          isEdit ? 'Family Link Updated' : 'Family Link Added',
          'Family',
          `${rName} linked as ${saved.relationshipType} of ${pName}${saved.endDate ? ` (ended ${saved.endDate})` : ''} — confirmed in Supabase.`,
          'info'
        );
        emitUpdate();
        return { ok: true, mode: 'supabase', relationship: saved };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach Supabase.';
        writeLocal();
        void this.enqueueRemote('member_relationship', saved.id, 'upsert', saved);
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

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase.from('member_relationships').delete().eq('id', id);
        if (error) {
          void this.enqueueRemote('member_relationship', id, 'delete', { id });
        }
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
  ): Promise<{ ok: boolean; mode: 'supabase' | 'local'; config: MembershipFormConfig; error?: string }> {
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

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase.from('membership_form_configs').upsert(
          {
            id: published.id,
            organization_title: published.organizationTitle,
            form_title: published.formTitle,
            intro_text: published.introText,
            version: published.version,
            status: published.status,
            sections: published.sections,
            published_at: published.publishedAt,
            published_by: published.publishedBy,
            updated_at: published.updatedAt,
            updated_by: published.updatedBy,
          },
          { onConflict: 'id' }
        );
        if (error) {
          void this.enqueueRemote('membership_form_config', published.id, 'upsert', published);
          this.addAuditLog(
            actor,
            'Membership Form Published (Local)',
            'Form Builder',
            `Published v${published.version} locally — Supabase warning: ${error.message}`,
            'warning'
          );
          emitUpdate();
          return { ok: false, mode: 'local', config: published, error: error.message };
        }
        this.addAuditLog(
          actor,
          'Membership Form Published',
          'Form Builder',
          `Published Church Membership Registration Form v${published.version} to Supabase.`,
          'info'
        );
        emitUpdate();
        return { ok: true, mode: 'supabase', config: published };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach Supabase.';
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

  public async saveMembershipDraft(draft: MembershipDraft): Promise<{ mode: 'supabase' | 'local'; error?: string }> {
    const list = this.getMembershipDrafts();
    const saved: MembershipDraft = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    const idx = list.findIndex((d) => d.id === saved.id);
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    this.setItem(KEYS.MEMBERSHIP_DRAFTS, list);

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase.from('membership_drafts').upsert(
          {
            id: saved.id,
            member_id: saved.memberId || null,
            household_id: saved.householdId || null,
            assembly_id: saved.assemblyId,
            assembly_name: saved.assemblyName,
            display_name: saved.displayName,
            values: saved.values,
            recorded_by_user_id: saved.recordedByUserId,
            recorded_by_name: saved.recordedByName,
            created_at: saved.createdAt,
            updated_at: saved.updatedAt,
          },
          { onConflict: 'id' }
        );
        emitUpdate();
        if (error) return { mode: 'local', error: error.message };
        return { mode: 'supabase' };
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
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('membership_drafts').delete().eq('id', id);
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
      syncStatus: isSupabaseConfigured() ? 'pending_sync' : 'saved_local',
      createdAt: record.createdAt || new Date().toISOString(),
    };
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    this.setItem(KEYS.ATTENDANCE, list);

    if (entries) {
      const existing = this.getAttendanceEntries().filter((e) => e.sessionId !== record.id);
      this.setItem(KEYS.ATTENDANCE_ENTRIES, [...entries, ...existing]);
    }
    void this.enqueueRemote('attendance', saved.id, 'upsert', saved);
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
    void this.enqueueRemote('attendance', id, 'delete', { id });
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
    void this.enqueueRemote('visitation_plan', plan.id, 'upsert', plan);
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
      syncStatus: isSupabaseConfigured() ? 'pending_sync' : 'saved_local',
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
    void this.enqueueRemote('visitation_record', saved.id, 'upsert', saved);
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
    void this.enqueueRemote('follow_up', task.id, 'upsert', task);
    this.addAuditLog(actor, idx >= 0 ? 'Follow-Up Updated' : 'Follow-Up Created', 'Visitation', `${task.title} — ${task.status}.`, 'info');
    emitUpdate();
  }

  public deleteVisitationPlan(id: string, actor?: User | null): void {
    const list = this.getVisitationPlans();
    const target = list.find((p) => p.id === id);
    if (!target) return;
    this.setItem(KEYS.VISITATION_PLANS, list.filter((p) => p.id !== id));
    void this.enqueueRemote('visitation_plan', id, 'delete', { id });
    this.addAuditLog(actor, 'Visit Plan Deleted', 'Visitation', `Removed plan "${target.title}".`, 'warning');
    emitUpdate();
  }

  public deleteVisitationRecord(id: string, actor?: User | null): void {
    const list = this.getVisitationRecords();
    const target = list.find((r) => r.id === id);
    if (!target) return;
    this.setItem(KEYS.VISITATION_RECORDS, list.filter((r) => r.id !== id));
    void this.enqueueRemote('visitation_record', id, 'delete', { id });
    this.addAuditLog(actor, 'Visit Record Deleted', 'Visitation', `Removed visit record ${target.purpose} (${target.visitDate}).`, 'warning');
    emitUpdate();
  }

  public deleteFollowUpTask(id: string, actor?: User | null): void {
    const list = this.getFollowUpTasks();
    const target = list.find((t) => t.id === id);
    if (!target) return;
    this.setItem(KEYS.FOLLOW_UPS, list.filter((t) => t.id !== id));
    void this.enqueueRemote('follow_up', id, 'delete', { id });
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
      syncStatus: isSupabaseConfigured() ? 'pending_sync' : 'saved_local',
    };
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    this.setItem(KEYS.TRANSACTIONS, list);
    void this.enqueueRemote('finance', saved.id, 'upsert', saved);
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
    void this.enqueueRemote('tithe', rec.id, 'upsert', rec);
    this.addAuditLog(actor, idx >= 0 ? 'Tithe Updated' : 'Tithe Recorded', 'Finance', `Tithe receipt ${rec.receiptNumber} (${rec.currency} ${rec.amount}) for ${rec.periodMonth}.`, 'info');
    emitUpdate();
  }

  public deleteTransaction(id: string, actor?: User | null): void {
    const list = this.getTransactions();
    const target = list.find((t) => t.id === id);
    if (!target) return;
    this.setItem(KEYS.TRANSACTIONS, list.filter((t) => t.id !== id));
    void this.enqueueRemote('finance', id, 'delete', { id });
    this.addAuditLog(actor, 'Transaction Deleted', 'Finance', `Removed transaction ${target.referenceNumber} (${target.currency} ${target.amount}).`, 'warning');
    emitUpdate();
  }

  public deleteTitheRecord(id: string, actor?: User | null): void {
    const list = this.getTitheRecords();
    const target = list.find((r) => r.id === id);
    if (!target) return;
    this.setItem(KEYS.TITHE, list.filter((r) => r.id !== id));
    void this.enqueueRemote('tithe', id, 'delete', { id });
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
    void this.enqueueRemote('welfare_event', event.id, 'upsert', event);
    this.addAuditLog(actor, idx >= 0 ? 'Welfare Event Updated' : 'Welfare Event Created', 'Welfare', `${event.title} (${event.status}) — Calc: ${event.calculatedTotal}.`, 'info');
    emitUpdate();
  }

  public deleteWelfareEvent(id: string, actor?: User | null): void {
    const list = this.getWelfareEvents();
    const target = list.find((e) => e.id === id);
    if (!target) return;
    this.setItem(KEYS.WELFARE, list.filter((e) => e.id !== id));
    void this.enqueueRemote('welfare_event', id, 'delete', { id });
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
    void this.enqueueRemote('report_return', ret.id, 'upsert', ret);
    this.addAuditLog(actor, idx >= 0 ? 'Return Updated' : 'Return Created', 'Reports', `${ret.returnNumber} — ${ret.title} (${ret.status}).`, 'info');
    emitUpdate();
  }

  public deleteReturn(id: string, actor?: User | null): void {
    const list = this.getReturns();
    const target = list.find((r) => r.id === id);
    if (!target) return;
    this.setItem(KEYS.RETURNS, list.filter((r) => r.id !== id));
    void this.enqueueRemote('report_return', id, 'delete', { id });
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
    void this.enqueueRemote('minutes', saved.id, 'upsert', saved);
    this.addAuditLog(actor, idx >= 0 ? 'Minutes Updated' : 'Minutes Created', 'Documents', `${saved.referenceNumber} — ${saved.title}.`, 'info');
    emitUpdate();
  }

  public deleteMinutes(id: string, actor?: User | null): void {
    const list = this.getMinutes();
    const target = list.find((m) => m.id === id);
    if (!target) return;
    this.setItem(KEYS.MINUTES, list.filter((m) => m.id !== id));
    void this.enqueueRemote('minutes', id, 'delete', { id });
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
    void this.enqueueRemote('document', doc.id, 'upsert', doc);
    this.addAuditLog(actor, 'Document Uploaded', 'Documents', `${doc.title} (${doc.fileName}).`, 'info');
    emitUpdate();
  }

  public deleteDocument(id: string, actor?: User | null): void {
    const target = this.getDocuments().find((d) => d.id === id);
    this.setItem(KEYS.DOCUMENTS, this.getDocuments().filter((d) => d.id !== id));
    void this.enqueueRemote('document', id, 'delete', { id });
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
