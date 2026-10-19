import {
  ChurchOfficer,
  LocalAssembly,
  Member,
  ReportReturn,
  User,
  WelfareEvent,
  AttendanceRecord,
  AuditLog,
} from '../types/chms';
import {
  INITIAL_ASSEMBLIES,
  INITIAL_AUDIT_LOGS,
  INITIAL_MEMBERS,
  INITIAL_OFFICERS,
  INITIAL_RETURNS,
  INITIAL_USERS,
  INITIAL_WELFARE_EVENTS,
  INITIAL_ATTENDANCE,
} from '../data/mockData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

class StorageService {
  private users: User[] = [];
  private officers: ChurchOfficer[] = [];
  private members: Member[] = [];
  private assemblies: LocalAssembly[] = [];
  private welfareEvents: WelfareEvent[] = [];
  private returns: ReportReturn[] = [];
  private attendance: AttendanceRecord[] = [];
  private auditLogs: AuditLog[] = [];

  constructor() {
    this.init();
    if (isSupabaseConfigured() && supabase) {
      this.syncFromSupabase();
    }
  }

  private init() {
    try {
      const storedUsers = localStorage.getItem('chms_users');
      this.users = storedUsers ? JSON.parse(storedUsers) : INITIAL_USERS;

      const storedOfficers = localStorage.getItem('chms_officers');
      if (storedOfficers) {
        try {
          const parsed = JSON.parse(storedOfficers);
          if (Array.isArray(parsed) && parsed.length >= INITIAL_OFFICERS.length) {
            // Check if photoUrls are populated
            const hasPhotos = parsed.some((o: ChurchOfficer) => Boolean(o.photoUrl));
            this.officers = hasPhotos ? parsed : INITIAL_OFFICERS;
          } else {
            // Merge custom added officers with new baseline officers
            const existingIds = new Set(parsed.map((o: ChurchOfficer) => o.id));
            const merged = [...INITIAL_OFFICERS];
            for (const off of parsed) {
              if (!INITIAL_OFFICERS.some((io) => io.id === off.id)) {
                merged.push(off);
              }
            }
            merged.sort((a, b) => a.fullName.localeCompare(b.fullName));
            this.officers = merged;
            this.save('chms_officers', this.officers);
          }
        } catch {
          this.officers = INITIAL_OFFICERS;
        }
      } else {
        this.officers = INITIAL_OFFICERS;
        this.save('chms_officers', this.officers);
      }

      const storedMembers = localStorage.getItem('chms_members');
      if (storedMembers) {
        try {
          const parsed = JSON.parse(storedMembers);
          const hasPhotos = parsed.some((m: Member) => Boolean(m.photoUrl));
          this.members = hasPhotos ? parsed : INITIAL_MEMBERS;
        } catch {
          this.members = INITIAL_MEMBERS;
        }
      } else {
        this.members = INITIAL_MEMBERS;
        this.save('chms_members', this.members);
      }

      this.assemblies = INITIAL_ASSEMBLIES;
      this.save('chms_assemblies', this.assemblies);

      const storedWelfare = localStorage.getItem('chms_welfare');
      this.welfareEvents = storedWelfare ? JSON.parse(storedWelfare) : INITIAL_WELFARE_EVENTS;

      const storedReturns = localStorage.getItem('chms_returns');
      this.returns = storedReturns ? JSON.parse(storedReturns) : INITIAL_RETURNS;

      const storedAttendance = localStorage.getItem('chms_attendance');
      this.attendance = storedAttendance ? JSON.parse(storedAttendance) : INITIAL_ATTENDANCE;

      const storedLogs = localStorage.getItem('chms_audit_logs');
      this.auditLogs = storedLogs ? JSON.parse(storedLogs) : INITIAL_AUDIT_LOGS;
    } catch {
      this.users = INITIAL_USERS;
      this.officers = INITIAL_OFFICERS;
      this.members = INITIAL_MEMBERS;
      this.assemblies = INITIAL_ASSEMBLIES;
      this.welfareEvents = INITIAL_WELFARE_EVENTS;
      this.returns = INITIAL_RETURNS;
      this.attendance = INITIAL_ATTENDANCE;
      this.auditLogs = INITIAL_AUDIT_LOGS;
    }
  }

  // Asynchronous sync from Supabase if configured
  async syncFromSupabase() {
    if (!supabase || !isSupabaseConfigured()) return;
    try {
      const [membersRes, officersRes, assembliesRes, returnsRes] = await Promise.all([
        supabase.from('members').select('*'),
        supabase.from('church_officers').select('*'),
        supabase.from('local_assemblies').select('*'),
        supabase.from('report_returns').select('*'),
      ]);

      if (membersRes.data && membersRes.data.length > 0) {
        this.members = membersRes.data.map((m: any) => ({
          id: m.id,
          fullName: m.full_name,
          gender: m.gender,
          phone: m.phone || '',
          email: m.email,
          localAssemblyId: m.local_assembly_id,
          localAssemblyName: m.local_assembly_name,
          districtId: m.district_id,
          membershipStatus: m.membership_status,
          ageClass: m.age_class,
          dateJoined: m.date_joined,
          address: m.address || '',
          occupation: m.occupation,
          maritalStatus: m.marital_status,
          waterBaptized: m.water_baptized,
          holyGhostBaptized: m.holy_ghost_baptized,
          communicant: m.communicant,
          pastoralNotes: m.pastoral_notes,
          lastVisited: m.last_visited,
          followUpNeeded: m.follow_up_needed,
        }));
        this.save('chms_members', this.members);
      }
    } catch (err) {
      console.info('Supabase initial fetch skipped, using persisted storage:', err);
    }
  }

  private save(key: string, data: any) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }

  // --- Audit Logs ---
  getAuditLogs(): AuditLog[] {
    return [...this.auditLogs];
  }

  logAction(
    userId: string,
    userName: string,
    role: string,
    action: string,
    module: string,
    details: string,
    severity: 'info' | 'warning' | 'critical' = 'info'
  ) {
    const newLog: AuditLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toLocaleString(),
      userId,
      userName,
      role,
      action,
      module,
      details,
      severity,
    };
    this.auditLogs.unshift(newLog);
    this.save('chms_audit_logs', this.auditLogs);

    if (supabase && isSupabaseConfigured()) {
      supabase.from('audit_logs').insert([
        {
          id: newLog.id,
          user_id: newLog.userId,
          user_name: newLog.userName,
          role: newLog.role,
          action: newLog.action,
          module: newLog.module,
          details: newLog.details,
          severity: newLog.severity,
        },
      ]).then(() => {});
    }

    return newLog;
  }

  // --- Users (System Accounts) ---
  getUsers(): User[] {
    return [...this.users];
  }

  getUserById(id: string): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  updateUser(id: string, updates: Partial<User>, actorUser?: User): User {
    const index = this.users.findIndex((u) => u.id === id);
    if (index === -1) throw new Error('User not found');
    this.users[index] = { ...this.users[index], ...updates };
    this.save('chms_users', this.users);

    if (actorUser) {
      this.logAction(
        actorUser.id,
        actorUser.name,
        actorUser.role,
        'UPDATE_USER',
        'User Management',
        `Updated account for ${this.users[index].name} (@${this.users[index].username})`
      );
    }
    return this.users[index];
  }

  toggleUserLock(id: string, actorUser?: User): User {
    const user = this.getUserById(id);
    if (!user) throw new Error('User not found');
    const newStatus = user.status === 'locked' ? 'active' : 'locked';
    return this.updateUser(id, { status: newStatus }, actorUser);
  }

  createUser(user: Omit<User, 'id' | 'createdAt'>, actorUser?: User): User {
    const newUser: User = {
      ...user,
      id: `usr-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    this.users.push(newUser);
    this.save('chms_users', this.users);

    if (actorUser) {
      this.logAction(
        actorUser.id,
        actorUser.name,
        actorUser.role,
        'CREATE_USER',
        'User Management',
        `Created system user @${newUser.username} (${newUser.name}) with role ${newUser.role}`
      );
    }

    if (supabase && isSupabaseConfigured()) {
      supabase.from('system_users').insert([
        {
          id: newUser.id,
          username: newUser.username,
          name: newUser.name,
          email: newUser.email,
          phone: newUser.phone,
          role: newUser.role,
          portal_type: newUser.portalType,
          jurisdiction_level: newUser.jurisdictionLevel,
          district_id: newUser.districtId,
          district_name: newUser.districtName,
          assembly_id: newUser.assemblyId,
          assembly_name: newUser.assemblyName,
          status: newUser.status,
          last_login: newUser.lastLogin,
        },
      ]).then(() => {});
    }

    return newUser;
  }

  // --- Church Officers (Ecclesiastical Directory) ---
  getOfficers(assemblyId?: string): ChurchOfficer[] {
    if (assemblyId) {
      return this.officers.filter((o) => o.localAssemblyId === assemblyId);
    }
    return [...this.officers];
  }

  addOfficer(officer: Omit<ChurchOfficer, 'id'>, actorUser?: User): ChurchOfficer {
    const newOfficer: ChurchOfficer = {
      ...officer,
      id: `off-${Date.now()}`,
    };
    this.officers.push(newOfficer);
    this.save('chms_officers', this.officers);

    if (actorUser) {
      this.logAction(
        actorUser.id,
        actorUser.name,
        actorUser.role,
        'ADD_OFFICER',
        'Officers Directory',
        `Registered church officer ${newOfficer.fullName} (${newOfficer.officerRole}) in ${newOfficer.localAssemblyName}`
      );
    }

    if (supabase && isSupabaseConfigured()) {
      supabase.from('church_officers').insert([
        {
          id: newOfficer.id,
          full_name: newOfficer.fullName,
          gender: newOfficer.gender,
          phone: newOfficer.phone,
          email: newOfficer.email,
          officer_role: newOfficer.officerRole,
          district_id: newOfficer.districtId,
          district_name: newOfficer.districtName,
          local_assembly_id: newOfficer.localAssemblyId,
          local_assembly_name: newOfficer.localAssemblyName,
          status: newOfficer.status,
          date_ordained: newOfficer.dateOrdained,
          notes: newOfficer.notes,
        },
      ]).then(() => {});
    }

    return newOfficer;
  }

  updateOfficer(id: string, updates: Partial<ChurchOfficer>, actorUser?: User): ChurchOfficer {
    const index = this.officers.findIndex((o) => o.id === id);
    if (index === -1) throw new Error('Officer not found');
    this.officers[index] = { ...this.officers[index], ...updates };
    this.save('chms_officers', this.officers);

    if (actorUser) {
      this.logAction(
        actorUser.id,
        actorUser.name,
        actorUser.role,
        'UPDATE_OFFICER',
        'Officers Directory',
        `Updated officer record for ${this.officers[index].fullName}`
      );
    }
    return this.officers[index];
  }

  // --- Members ---
  getMembers(assemblyId?: string): Member[] {
    if (assemblyId) {
      return this.members.filter((m) => m.localAssemblyId === assemblyId);
    }
    return [...this.members];
  }

  addMember(member: Omit<Member, 'id'>, actorUser?: User): Member {
    const newMember: Member = {
      ...member,
      id: `mem-${Date.now()}`,
    };
    this.members.push(newMember);
    this.save('chms_members', this.members);

    if (actorUser) {
      this.logAction(
        actorUser.id,
        actorUser.name,
        actorUser.role,
        'ADD_MEMBER',
        'Members Directory',
        `Added member ${newMember.fullName} (${newMember.membershipStatus}, ${newMember.ageClass}) to ${newMember.localAssemblyName}`
      );
    }

    if (supabase && isSupabaseConfigured()) {
      supabase.from('members').insert([
        {
          id: newMember.id,
          full_name: newMember.fullName,
          gender: newMember.gender,
          phone: newMember.phone,
          email: newMember.email,
          local_assembly_id: newMember.localAssemblyId,
          local_assembly_name: newMember.localAssemblyName,
          district_id: newMember.districtId,
          membership_status: newMember.membershipStatus,
          age_class: newMember.ageClass,
          date_joined: newMember.dateJoined,
          address: newMember.address,
          occupation: newMember.occupation,
          water_baptized: newMember.waterBaptized,
          holy_ghost_baptized: newMember.holyGhostBaptized,
          communicant: newMember.communicant,
          pastoral_notes: newMember.pastoralNotes,
          follow_up_needed: newMember.followUpNeeded,
        },
      ]).then(() => {});
    }

    return newMember;
  }

  updateMember(id: string, updates: Partial<Member>, actorUser?: User): Member {
    const index = this.members.findIndex((m) => m.id === id);
    if (index === -1) throw new Error('Member not found');
    this.members[index] = { ...this.members[index], ...updates };
    this.save('chms_members', this.members);

    if (actorUser) {
      this.logAction(
        actorUser.id,
        actorUser.name,
        actorUser.role,
        'UPDATE_MEMBER',
        'Members Directory',
        `Updated member record for ${this.members[index].fullName}`
      );
    }
    return this.members[index];
  }

  // --- Assemblies ---
  getAssemblies(): LocalAssembly[] {
    return [...this.assemblies];
  }

  getAssemblyById(id: string): LocalAssembly | undefined {
    return this.assemblies.find((a) => a.id === id);
  }

  // --- Welfare Events & Contributions ---
  getWelfareEvents(): WelfareEvent[] {
    return [...this.welfareEvents];
  }

  saveWelfareEvent(event: WelfareEvent, actorUser?: User): WelfareEvent {
    const existingIndex = this.welfareEvents.findIndex((e) => e.id === event.id);
    if (existingIndex >= 0) {
      this.welfareEvents[existingIndex] = event;
    } else {
      this.welfareEvents.unshift(event);
    }
    this.save('chms_welfare', this.welfareEvents);

    if (actorUser) {
      this.logAction(
        actorUser.id,
        actorUser.name,
        actorUser.role,
        event.status === 'Locked' ? 'LOCK_WELFARE_EVENT' : 'SAVE_WELFARE_EVENT',
        'Officers Welfare',
        `${
          event.status === 'Locked' ? 'Locked official welfare record' : 'Drafted/Updated welfare event'
        } for ${event.recipient}: GH₵${event.calculatedTotal} (${event.contributions.length} contributors)`
      );
    }

    if (supabase && isSupabaseConfigured()) {
      supabase.from('welfare_events').upsert([
        {
          id: event.id,
          title: event.title,
          event_type: event.eventType,
          recipient: event.recipient,
          declared_total: event.declaredTotal,
          calculated_total: event.calculatedTotal,
          reconciled: event.reconciled,
          difference: event.difference,
          payment_info: event.paymentInfo,
          raw_whatsapp_text: event.rawWhatsAppText,
          status: event.status,
          locked_at: event.lockedAt,
          locked_by: event.lockedBy,
          district_id: event.districtId,
        },
      ]).then(() => {});
    }

    return event;
  }

  // --- Returns & Reports ---
  getReturns(assemblyId?: string): ReportReturn[] {
    if (assemblyId) {
      return this.returns.filter((r) => r.localAssemblyId === assemblyId);
    }
    return [...this.returns];
  }

  addReturn(newReturn: Omit<ReportReturn, 'id' | 'createdAt'>, actorUser?: User): ReportReturn {
    const created: ReportReturn = {
      ...newReturn,
      id: `ret-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    this.returns.unshift(created);
    this.save('chms_returns', this.returns);

    if (actorUser) {
      this.logAction(
        actorUser.id,
        actorUser.name,
        actorUser.role,
        'GENERATE_RETURN',
        'Reports & Returns',
        `Generated ${created.returnType} for ${created.period} (${created.returnNumber})`
      );
    }

    if (supabase && isSupabaseConfigured()) {
      supabase.from('report_returns').insert([
        {
          id: created.id,
          return_number: created.returnNumber,
          title: created.title,
          return_type: created.returnType,
          period: created.period,
          jurisdiction_level: created.jurisdictionLevel,
          local_assembly_id: created.localAssemblyId,
          local_assembly_name: created.localAssemblyName,
          district_name: created.districtName,
          submitted_by: created.submittedBy,
          submitted_role: created.submittedRole,
          status: created.status,
          data_summary: created.dataSummary,
        },
      ]).then(() => {});
    }

    return created;
  }

  // --- Attendance ---
  getAttendance(assemblyId?: string): AttendanceRecord[] {
    if (assemblyId) {
      return this.attendance.filter((a) => a.localAssemblyId === assemblyId);
    }
    return [...this.attendance];
  }

  addAttendance(record: Omit<AttendanceRecord, 'id'>, actorUser?: User): AttendanceRecord {
    const newRecord: AttendanceRecord = {
      ...record,
      id: `att-${Date.now()}`,
    };
    this.attendance.unshift(newRecord);
    this.save('chms_attendance', this.attendance);

    if (actorUser) {
      this.logAction(
        actorUser.id,
        actorUser.name,
        actorUser.role,
        'RECORD_ATTENDANCE',
        'Attendance',
        `Recorded ${newRecord.serviceType} attendance (${newRecord.total} present) for ${newRecord.localAssemblyName}`
      );
    }

    if (supabase && isSupabaseConfigured()) {
      supabase.from('attendance_records').insert([
        {
          id: newRecord.id,
          service_type: newRecord.serviceType,
          date: newRecord.date,
          local_assembly_id: newRecord.localAssemblyId,
          local_assembly_name: newRecord.localAssemblyName,
          adult_men: newRecord.adultMen,
          adult_women: newRecord.adultWomen,
          youth: newRecord.youth,
          children: newRecord.children,
          total: newRecord.total,
          verified: newRecord.verified,
          recorded_by: newRecord.recordedBy,
        },
      ]).then(() => {});
    }

    return newRecord;
  }

  // Reinitialize database state
  resetAll() {
    this.users = INITIAL_USERS;
    this.officers = INITIAL_OFFICERS;
    this.members = INITIAL_MEMBERS;
    this.assemblies = INITIAL_ASSEMBLIES;
    this.welfareEvents = INITIAL_WELFARE_EVENTS;
    this.returns = INITIAL_RETURNS;
    this.attendance = INITIAL_ATTENDANCE;
    this.auditLogs = INITIAL_AUDIT_LOGS;

    localStorage.removeItem('chms_users');
    localStorage.removeItem('chms_officers');
    localStorage.removeItem('chms_members');
    localStorage.removeItem('chms_assemblies');
    localStorage.removeItem('chms_welfare');
    localStorage.removeItem('chms_returns');
    localStorage.removeItem('chms_attendance');
    localStorage.removeItem('chms_audit_logs');
  }
}

export const storageService = new StorageService();
