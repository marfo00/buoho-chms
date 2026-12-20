import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Droplets,
  Edit2,
  FileDown,
  FileText,
  Heart,
  History,
  Home,
  Link2,
  Lock,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { computeAgeFromIso, formatIsoToDmy } from '../../lib/dateUtils';
import {
  isNonBiologicalLabel,
  RELATIONSHIP_OPTIONS,
  resolveFamilyConnections,
  ResolvedFamilyConnection,
} from '../../lib/relationshipUtils';
import { generateMemberRegistrationPdf } from '../../services/pdfGenerator';
import { storageService } from '../../services/storageService';
import {
  AttendanceEntry,
  AttendanceRecord,
  AuditLog,
  FollowUpTask,
  Household,
  Member,
  MemberRelationship,
  MemberRelationshipType,
  VisitationPlan,
  VisitationRecord,
} from '../../types/chms';
import { PersonAvatar } from '../common/PersonAvatar';
import { useToast } from '../common/ToastProvider';

type ProfileTab =
  | 'overview'
  | 'personal'
  | 'family'
  | 'membership'
  | 'baptism'
  | 'attendance'
  | 'visitation'
  | 'documents';

interface MemberProfileViewProps {
  member: Member;
  household?: Household | null;
  canEdit: boolean;
  onEdit: () => void;
  onSelectMember?: (member: Member) => void;
  onBack?: () => void;
  backLabel?: string;
  onRegisterFamilyMember?: (householdId?: string, defaultRelation?: MemberRelationshipType) => void;
  onClose?: () => void;
}

const NOT_PROVIDED = 'Not provided';

const Row: React.FC<{ label: string; value?: string | number | boolean | null }> = ({ label, value }) => {
  const isMissing = value === null || value === undefined || value === '';
  const display = value === true ? 'Yes' : value === false ? 'No' : isMissing ? NOT_PROVIDED : String(value);
  return (
    <div className="py-2 border-b border-slate-100 last:border-b-0 flex items-start justify-between gap-4 text-xs">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span
        className={`text-right break-words ${
          isMissing ? 'text-slate-400 italic font-normal' : 'font-semibold text-slate-900'
        }`}
      >
        {display}
      </span>
    </div>
  );
};

const SectionCard: React.FC<{ title: string; icon?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }> = ({
  title,
  icon,
  action,
  children,
}) => (
  <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5">
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-1">
      <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B1B4F] flex items-center gap-1.5">
        {icon}
        {title}
      </h4>
      {action}
    </div>
    {children}
  </div>
);

const TABS: { id: ProfileTab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <UserCheck className="w-3.5 h-3.5" /> },
  { id: 'personal', label: 'Personal', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'family', label: 'Family', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'membership', label: 'Membership', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  { id: 'baptism', label: 'Baptism & Dedication', icon: <Droplets className="w-3.5 h-3.5" /> },
  { id: 'attendance', label: 'Attendance', icon: <Calendar className="w-3.5 h-3.5" /> },
  { id: 'visitation', label: 'Visitation & Follow-up', icon: <Heart className="w-3.5 h-3.5" /> },
  { id: 'documents', label: 'Documents & History', icon: <History className="w-3.5 h-3.5" /> },
];

export const MemberProfileView: React.FC<MemberProfileViewProps> = ({
  member,
  household,
  canEdit,
  onEdit,
  onSelectMember,
  onBack,
  backLabel,
  onRegisterFamilyMember,
}) => {
  const { currentUser, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();

  const canViewPastoral = effectiveRole === 'superadmin' || hasPermission('pastoral.view');
  const canManageFamily = effectiveRole === 'superadmin' || canEdit || hasPermission('members.edit');
  const canRegister = effectiveRole === 'superadmin' || hasPermission('members.create');

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [dataTick, setDataTick] = useState(0);

  // Add / Edit Relationship modal state
  const [relModalOpen, setRelModalOpen] = useState(false);
  const [editingRel, setEditingRel] = useState<MemberRelationship | null>(null);
  const [relTargetMemberId, setRelTargetMemberId] = useState('');
  const [relMemberSearch, setRelMemberSearch] = useState('');
  const [relType, setRelType] = useState<MemberRelationshipType>('Wife');
  const [relStartDate, setRelStartDate] = useState('');
  const [relEndDate, setRelEndDate] = useState('');
  const [relNotes, setRelNotes] = useState('');
  const [relError, setRelError] = useState('');
  const [relSaving, setRelSaving] = useState(false);

  useEffect(() => {
    const reload = () => setDataTick((t) => t + 1);
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  // Reset tab only if user switches to a different member profile
  useEffect(() => {
    setRelModalOpen(false);
    setEditingRel(null);
    setRelError('');
  }, [member.id]);

  const config = useMemo(() => storageService.getMembershipFormConfig(), [dataTick]);
  const allMembers = useMemo(() => storageService.getMembers(), [dataTick]);
  const allRelationships = useMemo(() => storageService.getMemberRelationships(), [dataTick]);
  const allAttendance = useMemo(() => storageService.getAttendance(), [dataTick]);
  const allAttendanceEntries = useMemo(() => storageService.getAttendanceEntries(), [dataTick]);
  const allPlans = useMemo(() => storageService.getVisitationPlans(), [dataTick]);
  const allVisits = useMemo(() => storageService.getVisitationRecords(), [dataTick]);
  const allFollowUps = useMemo(() => storageService.getFollowUpTasks(), [dataTick]);
  const allAuditLogs = useMemo(() => storageService.getAuditLogs(), [dataTick]);

  const family = useMemo(
    () => resolveFamilyConnections(member.id, allMembers, allRelationships),
    [member.id, allMembers, allRelationships]
  );

  // Members sharing the same household who do NOT yet have an explicit MemberRelationship row
  const linkedOtherIds = useMemo(() => {
    const set = new Set<string>();
    for (const c of family.allActive) set.add(c.member.id);
    for (const c of family.allHistorical) set.add(c.member.id);
    return set;
  }, [family]);

  const unlinkedHouseholdMembers = useMemo(() => {
    if (!household) return [];
    return allMembers.filter(
      (m) => m.householdId === household.id && m.id !== member.id && !linkedOtherIds.has(m.id)
    );
  }, [household, allMembers, member.id, linkedOtherIds]);

  const memberAge = computeAgeFromIso(member.dateOfBirth) ?? member.approximateAge;

  // Attendance history for this individual member
  const memberAttendance = useMemo(() => {
    const sessionMap = new Map<string, AttendanceRecord>(allAttendance.map((r) => [r.id, r]));
    const rows = allAttendanceEntries
      .filter((e: AttendanceEntry) => e.memberId === member.id)
      .map((entry) => ({
        entry,
        session: sessionMap.get(entry.sessionId),
      }))
      .sort((a, b) => {
        const da = a.session?.date || a.entry.markedAt;
        const db = b.session?.date || b.entry.markedAt;
        return db.localeCompare(da);
      });
    const presentCount = rows.filter((r) => r.entry.status === 'Present').length;
    const totalCount = rows.length;
    const lastPresent = rows.find((r) => r.entry.status === 'Present');
    return {
      rows,
      presentCount,
      totalCount,
      ratePct: totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : null,
      lastPresentDate: lastPresent?.session?.date || (lastPresent ? lastPresent.entry.markedAt.slice(0, 10) : undefined),
    };
  }, [member.id, allAttendance, allAttendanceEntries]);

  // Visitation & follow-up linked to member or household
  const visitationData = useMemo(() => {
    const match = (item: { memberId?: string; householdId?: string }) =>
      item.memberId === member.id || (Boolean(household?.id) && item.householdId === household?.id);
    const plans: VisitationPlan[] = allPlans
      .filter(match)
      .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
    const records: VisitationRecord[] = allVisits
      .filter(match)
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
    const followUps: FollowUpTask[] = allFollowUps
      .filter(match)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
    const openFollowUps = followUps.filter((f) => f.status !== 'Completed').length;
    return { plans, records, followUps, openFollowUps };
  }, [member.id, household?.id, allPlans, allVisits, allFollowUps]);

  // Audit entries mentioning family changes or member name
  const relatedAuditLogs = useMemo(() => {
    const nameLower = member.fullName.toLowerCase();
    return allAuditLogs
      .filter(
        (log: AuditLog) =>
          (log.module === 'Family' || log.module === 'Members') &&
          (log.details.toLowerCase().includes(nameLower) || log.details.includes(member.id))
      )
      .slice(0, 25);
  }, [allAuditLogs, member.fullName, member.id]);

  // Count open follow-ups per family member (for quick card indicator)
  const getFollowUpCountFor = (memberId: string): number =>
    allFollowUps.filter((f) => f.memberId === memberId && f.status !== 'Completed').length;

  const getLastAttendedFor = (memberId: string): string | undefined => {
    const sessionMap = new Map<string, AttendanceRecord>(allAttendance.map((r) => [r.id, r]));
    const hits = allAttendanceEntries
      .filter((e) => e.memberId === memberId && e.status === 'Present')
      .map((e) => sessionMap.get(e.sessionId)?.date || e.markedAt.slice(0, 10))
      .sort((a, b) => b.localeCompare(a));
    return hits[0];
  };

  // Candidates for linking (same assembly first, exclude self; superadmin can see all)
  const candidateMembers = useMemo(() => {
    const q = relMemberSearch.trim().toLowerCase();
    return allMembers
      .filter((m) => {
        if (m.id === member.id) return false;
        if (effectiveRole !== 'superadmin' && m.localAssemblyId !== member.localAssemblyId) return false;
        if (!q) return true;
        return `${m.fullName} ${m.phone || ''} ${m.memberCode || ''} ${m.localAssemblyName}`.toLowerCase().includes(q);
      })
      .slice(0, 60);
  }, [allMembers, member.id, member.localAssemblyId, effectiveRole, relMemberSearch]);

  const openAddRelationshipModal = (preset?: {
    targetMemberId?: string;
    relation?: MemberRelationshipType;
  }) => {
    setEditingRel(null);
    setRelTargetMemberId(preset?.targetMemberId || '');
    setRelMemberSearch('');
    setRelType(preset?.relation || 'Wife');
    setRelStartDate('');
    setRelEndDate('');
    setRelNotes('');
    setRelError('');
    setRelModalOpen(true);
  };

  const openEditRelationshipModal = (conn: ResolvedFamilyConnection) => {
    setEditingRel(conn.relationship);
    setRelTargetMemberId(conn.member.id);
    setRelMemberSearch('');
    setRelType(conn.relationship.relationshipType);
    setRelStartDate(conn.relationship.startDate || '');
    setRelEndDate(conn.relationship.endDate || '');
    setRelNotes(conn.relationship.notes || '');
    setRelError('');
    setRelModalOpen(true);
  };

  const handleSaveRelationship = async (e: React.FormEvent) => {
    e.preventDefault();
    setRelError('');
    const targetId = editingRel ? editingRel.relatedMemberId : relTargetMemberId;
    const personId = editingRel ? editingRel.personId : member.id;
    if (!targetId) {
      setRelError('Please select a church member to link.');
      return;
    }

    setRelSaving(true);
    const res = await storageService.saveMemberRelationshipWithConfirmation(
      {
        id: editingRel?.id,
        createdAt: editingRel?.createdAt,
        districtId: member.districtId,
        localAssemblyId: member.localAssemblyId,
        personId,
        relatedMemberId: targetId,
        relationshipType: relType,
        startDate: relStartDate || undefined,
        endDate: relEndDate || undefined,
        notes: relNotes.trim() || undefined,
      },
      currentUser
    );
    setRelSaving(false);

    if (!res.ok && !res.relationship) {
      setRelError(res.error || 'Could not save family relationship.');
      return;
    }

    setRelModalOpen(false);
    setEditingRel(null);
    notify(
      res.mode === 'firestore'
        ? 'Family relationship saved and confirmed in Firestore.'
        : 'Family relationship saved locally.',
      res.ok ? 'success' : 'info'
    );
  };

  const handleRemoveRelationship = async (conn: ResolvedFamilyConnection) => {
    const ok = await confirm({
      title: 'Remove Family Relationship Link',
      message: `Remove the "${conn.label}" link between ${member.fullName} and ${conn.member.fullName}? Both member records will remain completely intact and will NOT be deleted.`,
      confirmLabel: 'Remove Link Only',
      destructive: true,
    });
    if (!ok) return;
    await storageService.deleteMemberRelationship(conn.relationshipId, currentUser);
    notify(`Removed family link with ${conn.member.fullName}. Member record preserved.`, 'info');
  };

  const customEntries = Object.entries(member.customFields || {}).filter(
    ([, v]) => v !== '' && v != null
  );

  const renderFamilyMemberCard = (conn: ResolvedFamilyConnection) => {
    const m = conn.member;
    const age = computeAgeFromIso(m.dateOfBirth) ?? m.approximateAge;
    const lastAtt = getLastAttendedFor(m.id);
    const openFu = getFollowUpCountFor(m.id);
    const nonBio = isNonBiologicalLabel(conn.label);

    return (
      <div
        key={`${conn.relationshipId}-${m.id}`}
        className="bg-white border border-slate-200 hover:border-[#12307D]/40 rounded-2xl p-3.5 transition-colors"
      >
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => onSelectMember?.(m)}
            disabled={!onSelectMember}
            className={`shrink-0 ${onSelectMember ? 'cursor-pointer' : ''}`}
            aria-label={`Open profile for ${m.fullName}`}
          >
            <PersonAvatar name={m.fullName} photoUrl={m.photoUrl} size="md" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                  conn.category === 'spouse'
                    ? 'bg-[#0B1B4F] text-[#F8C300]'
                    : nonBio
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-blue-50 text-[#12307D]'
                }`}
              >
                {conn.label}
              </span>
              {conn.isEnded && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-200 text-slate-700">
                  Ended {formatIsoToDmy(conn.relationship.endDate)}
                </span>
              )}
              {m.communicant && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-emerald-50 text-emerald-800">
                  Communicant
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelectMember?.(m)}
              disabled={!onSelectMember}
              className={`text-left text-sm font-bold text-slate-900 truncate block max-w-full ${
                onSelectMember ? 'hover:text-[#12307D] hover:underline cursor-pointer' : ''
              }`}
            >
              {m.fullName}
            </button>

            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-600">
              <span>{m.gender && m.gender !== 'Unknown' ? m.gender : 'Gender N/A'}</span>
              <span>{age !== undefined ? `${age} yrs` : 'Age N/A'}</span>
              <span>{m.dateOfBirth ? `DOB: ${formatIsoToDmy(m.dateOfBirth)}` : 'DOB: Not provided'}</span>
              <span>{m.memberType || m.membershipStatus}</span>
            </div>

            <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
              <div className="truncate">Phone: <span className="text-slate-700 font-mono">{m.phone || 'Not provided'}</span></div>
              <div className="truncate">Occupation: <span className="text-slate-700">{m.occupation || 'Not provided'}</span></div>
              <div className="truncate">Education: <span className="text-slate-700">{m.educationLevel || 'Not provided'}</span></div>
              <div className="truncate">Water Baptism: <span className="text-slate-700">{m.waterBaptized ? 'Yes' : 'No'}</span></div>
              {lastAtt && (
                <div className="truncate">Last Attended: <span className="text-emerald-700 font-medium">{formatIsoToDmy(lastAtt)}</span></div>
              )}
              {openFu > 0 && (
                <div className="truncate text-amber-800 font-medium">Open Follow-ups: {openFu}</div>
              )}
            </div>

            {conn.relationship.notes && (
              <p className="mt-1.5 text-[11px] text-slate-500 italic bg-slate-50 rounded-lg px-2 py-1">
                {conn.relationship.notes}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          {onSelectMember ? (
            <button
              type="button"
              onClick={() => onSelectMember(m)}
              className="text-[11px] font-bold text-[#12307D] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Open Full Profile <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span />
          )}

          {canManageFamily && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openEditRelationshipModal(conn)}
                className="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit2 className="w-3 h-3" /> Edit Link
              </button>
              <button
                type="button"
                onClick={() => void handleRemoveRelationship(conn)}
                className="h-7 px-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                title="Remove relationship link only (does not delete member)"
              >
                <Trash2 className="w-3 h-3" /> Unlink
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Back breadcrumb when navigating across family member profiles */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#12307D] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {backLabel || 'Back to Previous Profile'}
        </button>
      )}

      {/* Profile Header Banner */}
      <div className="bg-[#0B1B4F] border-b-4 border-[#F8C300] text-white rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <PersonAvatar name={member.fullName} photoUrl={member.photoUrl} size="lg" />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#F8C300] uppercase tracking-wider truncate">
                {member.localAssemblyName} &middot; {member.memberType || member.membershipStatus}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold truncate">{member.fullName}</h3>
              <div className="text-xs text-slate-300 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                {member.memberCode && <span className="font-mono">{member.memberCode}</span>}
                <span>{member.gender && member.gender !== 'Unknown' ? member.gender : 'Gender N/A'}</span>
                {memberAge !== undefined && <span>{memberAge} yrs</span>}
                <span>{member.membershipStatus}</span>
                {household && (
                  <span className="inline-flex items-center gap-1 text-[#F8C300]/90">
                    <Home className="w-3 h-3" /> {household.name}
                  </span>
                )}
              </div>
              {member.phone && (
                <div className="text-xs text-slate-200 mt-1 inline-flex items-center gap-1 font-mono">
                  <Phone className="w-3 h-3 text-[#F8C300]" /> {member.phone}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => generateMemberRegistrationPdf(member, household, config)}
              className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[#F8C300]" /> Print PDF
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="h-9 px-3.5 rounded-xl bg-[#F8C300] hover:bg-amber-400 text-[#0B1B4F] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 8 Scrollable Profile Tabs */}
      <div className="overflow-x-auto pb-1 -mx-1 px-1">
        <div className="inline-flex gap-1.5 min-w-full sm:min-w-0 bg-slate-100 p-1 rounded-xl">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            const badge =
              t.id === 'family'
                ? family.allActive.length
                : t.id === 'visitation'
                ? visitationData.openFollowUps
                : 0;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1B4F] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {badge > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      active ? 'bg-[#F8C300] text-[#0B1B4F]' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('family')}
              className="text-left bg-white border border-slate-200 hover:border-[#12307D]/40 rounded-2xl p-3.5 cursor-pointer"
            >
              <div className="text-[11px] text-slate-500 font-medium">Family Links</div>
              <div className="text-2xl font-extrabold text-[#0B1B4F] tabular-nums mt-0.5">
                {family.allActive.length}
              </div>
              <div className="text-[10px] text-slate-400">
                {household ? household.name : 'No household yet'}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('attendance')}
              className="text-left bg-white border border-slate-200 hover:border-[#12307D]/40 rounded-2xl p-3.5 cursor-pointer"
            >
              <div className="text-[11px] text-slate-500 font-medium">Attendance Rate</div>
              <div className="text-2xl font-extrabold text-[#0B1B4F] tabular-nums mt-0.5">
                {memberAttendance.ratePct !== null ? `${memberAttendance.ratePct}%` : '—'}
              </div>
              <div className="text-[10px] text-slate-400">
                {memberAttendance.lastPresentDate
                  ? `Last: ${formatIsoToDmy(memberAttendance.lastPresentDate)}`
                  : 'No roll-call recorded'}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('visitation')}
              className="text-left bg-white border border-slate-200 hover:border-[#12307D]/40 rounded-2xl p-3.5 cursor-pointer"
            >
              <div className="text-[11px] text-slate-500 font-medium">Open Follow-ups</div>
              <div className="text-2xl font-extrabold text-[#0B1B4F] tabular-nums mt-0.5">
                {visitationData.openFollowUps}
              </div>
              <div className="text-[10px] text-slate-400">
                {visitationData.records.length} visit record(s)
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('baptism')}
              className="text-left bg-white border border-slate-200 hover:border-[#12307D]/40 rounded-2xl p-3.5 cursor-pointer"
            >
              <div className="text-[11px] text-slate-500 font-medium">Communicant</div>
              <div className="text-2xl font-extrabold text-[#0B1B4F] mt-0.5">
                {member.communicant ? 'Yes' : 'No'}
              </div>
              <div className="text-[10px] text-slate-400">
                Water Baptized: {member.waterBaptized ? 'Yes' : 'No'}
              </div>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SectionCard title="Contact & Residence">
              <Row label="Phone Number" value={member.phone} />
              <Row label="Alternate Phone" value={member.alternatePhone} />
              <Row label="Email Address" value={member.email} />
              <Row label="Community" value={member.community || household?.community} />
              <Row label="Address" value={member.addressLine1 || member.address || household?.residentialAddress} />
              <Row label="Digital / GPS Address" value={member.digitalAddress || member.gpsAddress || household?.digitalAddress} />
            </SectionCard>

            <SectionCard
              title="Immediate Family Snapshot"
              action={
                <button
                  type="button"
                  onClick={() => setActiveTab('family')}
                  className="text-[11px] font-semibold text-[#12307D] hover:underline cursor-pointer"
                >
                  Manage Family
                </button>
              }
            >
              {family.allActive.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  No linked family members recorded yet. Open the Family tab to connect a spouse, child, parent, or guardian.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {family.allActive.slice(0, 5).map((conn) => (
                    <button
                      key={conn.relationshipId}
                      type="button"
                      onClick={() => onSelectMember?.(conn.member)}
                      disabled={!onSelectMember}
                      className="w-full py-2 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-lg px-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PersonAvatar name={conn.member.fullName} photoUrl={conn.member.photoUrl} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{conn.member.fullName}</div>
                          <div className="text-[11px] text-slate-500">{conn.label}</div>
                        </div>
                      </div>
                      {onSelectMember && <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />}
                    </button>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        </div>
      )}

      {/* TAB 2: PERSONAL INFORMATION */}
      {activeTab === 'personal' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard title="Identity & Background">
            <Row label="First Name" value={member.firstName} />
            <Row label="Middle Name" value={member.middleName} />
            <Row label="Last Name" value={member.lastName} />
            <Row label="Gender" value={member.gender === 'Unknown' ? undefined : member.gender} />
            <Row label="Date of Birth" value={formatIsoToDmy(member.dateOfBirth)} />
            <Row label="Computed Age" value={memberAge !== undefined ? `${memberAge} years` : undefined} />
            <Row label="Place of Birth" value={member.placeOfBirth} />
            <Row label="Hometown" value={member.hometown} />
            <Row label="Marital Status" value={member.maritalStatus} />
            <Row label="Occupation" value={member.occupation} />
            <Row
              label="Level of Education"
              value={
                member.educationLevel === 'Other' && member.educationOther
                  ? `Other — ${member.educationOther}`
                  : member.educationLevel
              }
            />
          </SectionCard>

          <SectionCard title="Contact & Emergency">
            <Row label="Primary Phone" value={member.phone} />
            <Row label="Alternate Phone" value={member.alternatePhone} />
            <Row label="Email Address" value={member.email} />
            <Row label="Emergency Contact Name" value={member.emergencyContactName} />
            <Row label="Emergency Contact Phone" value={member.emergencyContactPhone} />
            <Row label="Next of Kin Name" value={member.nextOfKinName} />
            <Row label="Next of Kin Phone" value={member.nextOfKinPhone} />
          </SectionCard>

          <SectionCard title="Residential & Location Information">
            <Row label="Address Line 1" value={member.addressLine1 || member.address || household?.residentialAddress} />
            <Row label="Street Name" value={member.streetName} />
            <Row label="City / Town" value={member.cityTown} />
            <Row label="Community" value={member.community || household?.community} />
            <Row label="Digital Address" value={member.digitalAddress || household?.digitalAddress} />
            <Row label="GPS Address" value={member.gpsAddress} />
            <Row
              label="GPS Coordinates"
              value={
                member.gps
                  ? `${member.gps.latitude.toFixed(6)}, ${member.gps.longitude.toFixed(6)}`
                  : household?.gps
                  ? `${household.gps.latitude.toFixed(6)}, ${household.gps.longitude.toFixed(6)} (from household)`
                  : undefined
              }
            />
          </SectionCard>
        </div>
      )}

      {/* TAB 3: FAMILY (Connected Relational Profiles) */}
      {activeTab === 'family' && (
        <div className="space-y-4">
          {/* Household Banner */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#12307D] flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5" />
                HOUSEHOLD: {household ? household.name.toUpperCase() : 'NOT LINKED TO A HOUSEHOLD'}
              </div>
              {household ? (
                <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                  <span className="font-mono">{household.householdCode}</span>
                  <span>{household.community || household.residentialAddress || 'Address not provided'}</span>
                  {member.relationshipToHead && <span>Role in Household: <strong>{member.relationshipToHead}</strong></span>}
                </div>
              ) : (
                <p className="text-xs text-slate-500 mt-0.5">
                  Edit this member&apos;s profile to link them to an existing household or create a new one.
                </p>
              )}
            </div>

            {canManageFamily && (
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openAddRelationshipModal()}
                  className="h-9 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-[#0B1B4F] text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" /> Link Existing Member
                </button>
                {canRegister && onRegisterFamilyMember && (
                  <button
                    type="button"
                    onClick={() => onRegisterFamilyMember(household?.id)}
                    className="h-9 px-3.5 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#F8C300]" /> Register Family Member
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Spouse Section */}
          <SectionCard
            title={`Spouse (${family.spouses.length})`}
            action={
              canManageFamily ? (
                <button
                  type="button"
                  onClick={() =>
                    openAddRelationshipModal({
                      relation: member.gender === 'Male' ? 'Wife' : member.gender === 'Female' ? 'Husband' : 'Spouse',
                    })
                  }
                  className="text-[11px] font-semibold text-[#12307D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Spouse
                </button>
              ) : undefined
            }
          >
            {family.spouses.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No spouse linked yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {family.spouses.map(renderFamilyMemberCard)}
              </div>
            )}
          </SectionCard>

          {/* Children & Grandchildren Section */}
          <SectionCard
            title={`Children & Grandchildren (${family.children.length})`}
            action={
              canManageFamily ? (
                <button
                  type="button"
                  onClick={() => openAddRelationshipModal({ relation: 'Son' })}
                  className="text-[11px] font-semibold text-[#12307D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Child / Grandchild
                </button>
              ) : undefined
            }
          >
            {family.children.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No children, grandchildren, wards, or dependents linked yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {family.children.map(renderFamilyMemberCard)}
              </div>
            )}
          </SectionCard>

          {/* Parents & Guardians Section */}
          <SectionCard
            title={`Parents & Guardians (${family.parentsAndGuardians.length})`}
            action={
              canManageFamily ? (
                <button
                  type="button"
                  onClick={() => openAddRelationshipModal({ relation: 'Father' })}
                  className="text-[11px] font-semibold text-[#12307D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Parent / Guardian
                </button>
              ) : undefined
            }
          >
            {family.parentsAndGuardians.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No parents or guardians linked yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {family.parentsAndGuardians.map(renderFamilyMemberCard)}
              </div>
            )}
          </SectionCard>

          {/* Other Relatives */}
          {family.otherRelatives.length > 0 && (
            <SectionCard title={`Other Relatives (${family.otherRelatives.length})`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {family.otherRelatives.map(renderFamilyMemberCard)}
              </div>
            </SectionCard>
          )}

          {/* Other household members not yet explicitly linked */}
          {unlinkedHouseholdMembers.length > 0 && (
            <SectionCard title={`Other Household Members — Relationship Not Set (${unlinkedHouseholdMembers.length})`}>
              <p className="text-[11px] text-slate-500 mb-2">
                These members share the same household record. Set their exact relationship (never assumed biological).
              </p>
              <div className="divide-y divide-slate-100">
                {unlinkedHouseholdMembers.map((fm) => (
                  <div key={fm.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectMember?.(fm)}
                      disabled={!onSelectMember}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                    >
                      <PersonAvatar name={fm.fullName} photoUrl={fm.photoUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{fm.fullName}</div>
                        <div className="text-[11px] text-slate-500">
                          Household role: {fm.relationshipToHead || 'Member'} &middot; {fm.ageClass}
                        </div>
                      </div>
                    </button>
                    {canManageFamily && (
                      <button
                        type="button"
                        onClick={() => openAddRelationshipModal({ targetMemberId: fm.id, relation: 'Relative' })}
                        className="h-8 px-2.5 rounded-lg bg-[#12307D] hover:bg-[#0B1B4F] text-white text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Set Relationship
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {/* Ended / Historical Relationships */}
          {family.allHistorical.length > 0 && (
            <SectionCard title={`Historical / Ended Relationships (${family.allHistorical.length})`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {family.allHistorical.map(renderFamilyMemberCard)}
              </div>
            </SectionCard>
          )}
        </div>
      )}

      {/* TAB 4: CHURCH MEMBERSHIP */}
      {activeTab === 'membership' && (
        <SectionCard title="Church Membership Details" icon={<ShieldCheck className="w-3.5 h-3.5 text-[#12307D]" />}>
          <Row label="Member Code" value={member.memberCode} />
          <Row label="Member Type" value={member.memberType || (member.membershipStatus === 'New Convert' ? 'New Convert' : 'Member')} />
          <Row label="Membership Status" value={member.membershipStatus} />
          <Row label="Age Class" value={member.ageClass} />
          <Row label="Local Assembly" value={member.localAssemblyName} />
          <Row label="Date of Conversion" value={formatIsoToDmy(member.dateConverted)} />
          <Row label="Date Joined Church" value={formatIsoToDmy(member.dateJoined)} />
          <Row label="Previous Church" value={member.previousChurch} />
          <Row label="Verification Status" value={member.verificationStatus} />
          <Row label="Data Origin" value={member.dataOrigin} />
          <Row
            label="Sync Status"
            value={
              member.syncStatus === 'synced'
                ? 'Synced (Firestore)'
                : member.syncStatus === 'pending_sync'
                ? 'Pending Sync'
                : 'Saved Locally'
            }
          />
        </SectionCard>
      )}

      {/* TAB 5: BAPTISM & DEDICATION */}
      {activeTab === 'baptism' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard title="Holy Spirit Baptism">
            <Row label="Baptized in Holy Spirit" value={member.holyGhostBaptized} />
            <Row label="Date of Holy Spirit Baptism" value={formatIsoToDmy(member.holySpiritBaptismDate)} />
          </SectionCard>

          <SectionCard title="Communion">
            <Row label="Communicant" value={member.communicant} />
          </SectionCard>

          <SectionCard title="Water Baptism">
            <Row label="Water Baptized" value={member.waterBaptized} />
            <Row label="Date of Water Baptism" value={formatIsoToDmy(member.dateBaptized)} />
            <Row label="Place of Water Baptism" value={member.waterBaptismPlace} />
            <Row label="Minister's District / Church" value={member.waterBaptismDistrictOrChurch} />
            <Row label="Officiating Minister" value={member.waterBaptismMinister} />
          </SectionCard>

          <SectionCard title="Dedication Information">
            <Row label="Dedicated" value={member.dedicated === undefined ? undefined : member.dedicated} />
            <Row label="Date of Dedication" value={formatIsoToDmy(member.dedicationDate)} />
            <Row label="Officiating Minister" value={member.dedicationMinister} />
            <Row label="Church of Dedication" value={member.dedicationChurch} />
          </SectionCard>
        </div>
      )}

      {/* TAB 6: ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-500">Sessions Marked</div>
              <div className="text-xl font-extrabold text-[#0B1B4F] tabular-nums">{memberAttendance.totalCount}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-500">Present Count</div>
              <div className="text-xl font-extrabold text-emerald-700 tabular-nums">{memberAttendance.presentCount}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-500">Last Attended</div>
              <div className="text-sm font-bold text-[#0B1B4F] mt-1">
                {memberAttendance.lastPresentDate ? formatIsoToDmy(memberAttendance.lastPresentDate) : 'Not recorded'}
              </div>
            </div>
          </div>

          <SectionCard title="Individual Service Attendance History">
            {memberAttendance.rows.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No individual attendance roll-call entries recorded for this member yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Date</th>
                      <th className="text-left px-3 py-2 font-semibold">Service</th>
                      <th className="text-left px-3 py-2 font-semibold">Status</th>
                      <th className="text-left px-3 py-2 font-semibold">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {memberAttendance.rows.map(({ entry, session }) => (
                      <tr key={entry.id}>
                        <td className="px-3 py-2 font-mono">{formatIsoToDmy(session?.date || entry.markedAt.slice(0, 10))}</td>
                        <td className="px-3 py-2">{session?.serviceType || 'Service'}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`font-bold ${
                              entry.status === 'Present'
                                ? 'text-emerald-700'
                                : entry.status === 'Absent'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {entry.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-500">{entry.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* TAB 7: VISITATION & FOLLOW-UP */}
      {activeTab === 'visitation' && (
        <div className="space-y-4">
          {canViewPastoral ? (
            <SectionCard title="Pastoral Notes (Authorized Only)" icon={<Lock className="w-3.5 h-3.5 text-[#12307D]" />}>
              <p className="text-xs text-slate-700 py-1 whitespace-pre-wrap">
                {member.pastoralNotes || 'No pastoral notes recorded.'}
              </p>
            </SectionCard>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-600 flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              Confidential pastoral and counseling notes are restricted to authorized pastoral leadership.
            </div>
          )}

          <SectionCard title={`Follow-up Tasks (${visitationData.followUps.length})`}>
            {visitationData.followUps.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No follow-up tasks linked to this member or household.</p>
            ) : (
              <div className="space-y-2 pt-1">
                {visitationData.followUps.map((task) => (
                  <div key={task.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs flex flex-wrap justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{task.title}</div>
                      <div className="text-[11px] text-slate-500">
                        Assigned: {task.assignedTo} &middot; Due: {formatIsoToDmy(task.dueDate)}
                      </div>
                      {task.details && <p className="text-slate-600 mt-1">{task.details}</p>}
                    </div>
                    <span className="px-2 py-0.5 h-fit rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-800">
                      {task.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title={`Scheduled Visits (${visitationData.plans.length})`}>
            {visitationData.plans.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No visitation plans scheduled for this member or household.</p>
            ) : (
              <div className="space-y-2 pt-1">
                {visitationData.plans.map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs flex flex-wrap justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{p.title} ({p.purpose})</div>
                      <div className="text-[11px] text-slate-500">
                        {formatIsoToDmy(p.scheduledDate)} &middot; Lead: {p.leadOfficerName}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 h-fit rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-800">
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title={`Completed Visit Records (${visitationData.records.length})`}>
            {visitationData.records.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No completed visit records yet.</p>
            ) : (
              <div className="space-y-2 pt-1">
                {visitationData.records.map((rec) => (
                  <div key={rec.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <strong className="text-slate-900">{rec.purpose}</strong>
                      <span className="text-[11px] text-slate-500 font-mono">{formatIsoToDmy(rec.visitDate)}</span>
                    </div>
                    <p className="text-slate-700">{rec.summary}</p>
                    {canViewPastoral && rec.counselingNotes && (
                      <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                        <strong>Counseling Notes:</strong> {rec.counselingNotes}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500">Recorded by: {rec.recordedBy}</div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* TAB 8: DOCUMENTS & HISTORY */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          <SectionCard title="Registration Documents">
            <div className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div className="text-xs text-slate-600">
                Export an official A4 Church of Pentecost registration summary PDF for <strong>{member.fullName}</strong>.
              </div>
              <button
                type="button"
                onClick={() => generateMemberRegistrationPdf(member, household, config)}
                className="h-9 px-3.5 rounded-xl bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-[#F8C300]" /> Download Registration PDF
              </button>
            </div>
          </SectionCard>

          {customEntries.length > 0 && (
            <SectionCard title="Additional Configured Fields">
              {customEntries.map(([k, v]) => (
                <Row
                  key={k}
                  label={k.replace(/^custom_/, '').replace(/_/g, ' ')}
                  value={typeof v === 'boolean' ? v : String(v)}
                />
              ))}
            </SectionCard>
          )}

          <SectionCard title="Profile Edit History" icon={<History className="w-3.5 h-3.5 text-[#12307D]" />}>
            {!member.changeHistory || member.changeHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No edits recorded after initial registration.</p>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 pt-1">
                {member.changeHistory.map((entry) => (
                  <div key={entry.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500 mb-1">
                      <span>
                        <strong className="text-slate-800">{entry.userName}</strong> ({entry.userRole})
                      </span>
                      <span>{new Date(entry.timestamp).toLocaleString()}</span>
                    </div>
                    <ul className="space-y-0.5 text-[11px] text-slate-700">
                      {entry.changes.map((c, idx) => (
                        <li key={`${entry.id}-${idx}`}>
                          <strong>{c.label}:</strong> {c.before} →{' '}
                          <span className="text-[#0B1B4F] font-semibold">{c.after}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Family & Record Audit Trail">
            {relatedAuditLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No family relationship audit events logged yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                {relatedAuditLogs.map((log) => (
                  <div key={log.id} className="py-2 text-xs">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-bold text-slate-800">{log.action}</span>
                      <span className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{log.details}</div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* INLINE MODAL: Add / Edit Family Relationship */}
      {relModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSaveRelationship(e)}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="bg-[#0B1B4F] text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold">
                  {editingRel ? 'Edit Family Relationship' : 'Link Family Member'}
                </h4>
                <p className="text-[11px] text-slate-300">For {member.fullName}</p>
              </div>
              <button
                type="button"
                onClick={() => setRelModalOpen(false)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              {relError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                  {relError}
                </div>
              )}

              {!editingRel ? (
                <div className="space-y-1.5">
                  <label className="block font-semibold text-slate-700">Search &amp; Select Member *</label>
                  <input
                    type="text"
                    value={relMemberSearch}
                    onChange={(e) => setRelMemberSearch(e.target.value)}
                    placeholder="Type name, phone, or member code..."
                    className="w-full h-9 px-3 border border-slate-200 rounded-xl text-xs"
                  />
                  <select
                    required
                    value={relTargetMemberId}
                    onChange={(e) => setRelTargetMemberId(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-200 rounded-xl text-xs bg-white"
                  >
                    <option value="">Choose a church member...</option>
                    {candidateMembers.map((cm) => (
                      <option key={cm.id} value={cm.id}>
                        {cm.fullName} {cm.phone ? `(${cm.phone})` : ''} — {cm.localAssemblyName}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  Editing link with{' '}
                  <strong>
                    {allMembers.find((m) => m.id === (editingRel.personId === member.id ? editingRel.relatedMemberId : editingRel.personId))?.fullName || 'Member'}
                  </strong>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Relationship Type *
                </label>
                <select
                  value={relType}
                  onChange={(e) => setRelType(e.target.value as MemberRelationshipType)}
                  className="w-full h-10 px-3 border border-slate-200 rounded-xl text-xs bg-white"
                >
                  {['Spouse', 'Children & Grandchildren', 'Parents & Guardians', 'Other Relatives'].map((grp) => (
                    <optgroup key={grp} label={grp}>
                      {RELATIONSHIP_OPTIONS.filter((o) => o.group === grp).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  The reverse relationship is displayed automatically on the other member&apos;s profile.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date (Optional)</label>
                  <input
                    type="date"
                    value={relStartDate}
                    onChange={(e) => setRelStartDate(e.target.value)}
                    className="w-full h-9 px-2.5 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End Date (If Ended)</label>
                  <input
                    type="date"
                    value={relEndDate}
                    onChange={(e) => setRelEndDate(e.target.value)}
                    className="w-full h-9 px-2.5 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={relNotes}
                  onChange={(e) => setRelNotes(e.target.value)}
                  placeholder="e.g. Legal guardian since 2022"
                  className="w-full h-9 px-3 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRelModalOpen(false)}
                  className="h-9 px-3.5 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={relSaving}
                  className="h-9 px-4 rounded-xl bg-[#0B1B4F] hover:bg-[#12307D] text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {relSaving ? 'Saving...' : editingRel ? 'Update Link' : 'Save Relationship'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
