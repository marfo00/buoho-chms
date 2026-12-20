import React, { useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  FileDown,
  FileText,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { generateBlankMembershipFormPdf } from '../../services/pdfGenerator';
import { Member, MembershipDraft } from '../../types/chms';
import { Modal } from '../common/Modal';
import { PersonAvatar } from '../common/PersonAvatar';
import { useToast } from '../common/ToastProvider';
import { MembershipRegistrationForm } from './MembershipRegistrationForm';
import { MemberProfileView } from './MemberProfileView';

const PAGE_SIZE = 25;

export const MembersDirectoryView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();
  const isSuperadmin = effectiveRole === 'superadmin';
  const canCreate = isSuperadmin || hasPermission('members.create');
  const canEdit = isSuperadmin || hasPermission('members.edit');
  const canDelete = isSuperadmin || hasPermission('members.delete');

  const [members, setMembers] = useState<Member[]>(() => storageService.getMembers());
  const [drafts, setDrafts] = useState<MembershipDraft[]>(() => storageService.getMembershipDrafts());
  const [assemblyFilter, setAssemblyFilter] = useState(effectiveAssemblyId || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [communicantFilter, setCommunicantFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<Member | null>(null);
  const [profileHistory, setProfileHistory] = useState<Member[]>([]);
  const [formState, setFormState] = useState<{
    open: boolean;
    editingMember: Member | null;
    initialDraft: MembershipDraft | null;
    defaultHouseholdId?: string;
  }>({
    open: false,
    editingMember: null,
    initialDraft: null,
  });

  const assemblies = storageService.getAssemblies();
  const households = storageService.getHouseholds();

  useEffect(() => {
    const reload = () => {
      setMembers(storageService.getMembers());
      setDrafts(storageService.getMembershipDrafts());
    };
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const scopedDrafts = useMemo(
    () =>
      drafts.filter((d) => !effectiveAssemblyId || d.assemblyId === effectiveAssemblyId),
    [drafts, effectiveAssemblyId]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (effectiveAssemblyId && m.localAssemblyId !== effectiveAssemblyId) return false;
      if (!effectiveAssemblyId && assemblyFilter !== 'all' && m.localAssemblyId !== assemblyFilter) return false;
      if (statusFilter !== 'all' && m.membershipStatus !== statusFilter) return false;
      const resolvedType = m.memberType || (m.membershipStatus === 'New Convert' ? 'New Convert' : 'Member');
      if (typeFilter !== 'all' && resolvedType !== typeFilter) return false;
      if (communicantFilter === 'yes' && !m.communicant) return false;
      if (communicantFilter === 'no' && m.communicant) return false;
      if (q) {
        const hay = `${m.fullName} ${m.phone} ${m.localAssemblyName} ${m.occupation || ''} ${m.address} ${m.community || ''} ${m.hometown || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [members, effectiveAssemblyId, assemblyFilter, statusFilter, typeFilter, communicantFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleDelete = async (m: Member) => {
    const ok = await confirm({
      title: 'Remove Member Profile',
      message: `Permanently remove "${m.fullName}" from this register?`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteMember(m.id, currentUser);
    setSelected(null);
    notify(`Removed ${m.fullName}.`, 'info');
  };

  const selectedHousehold = selected?.householdId
    ? households.find((h) => h.id === selected.householdId) || null
    : null;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!effectiveAssemblyId && (
            <select
              value={assemblyFilter}
              onChange={(e) => { setAssemblyFilter(e.target.value); setPage(1); }}
              className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl"
            >
              <option value="all">All Assemblies</option>
              {assemblies.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          )}
          <select
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl"
          >
            <option value="all">All Member Types</option>
            <option value="Member">Member</option>
            <option value="New Convert">New Convert</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl"
          >
            <option value="all">All Statuses</option>
            <option value="Full Member">Full Member</option>
            <option value="New Convert">New Convert</option>
            <option value="Transferred In">Transferred In</option>
            <option value="Visitor">Visitor</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select
            value={communicantFilter}
            onChange={(e) => { setCommunicantFilter(e.target.value); setPage(1); }}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl"
          >
            <option value="all">Communicant: All</option>
            <option value="yes">Communicants Only</option>
            <option value="no">Non-Communicants</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => generateBlankMembershipFormPdf()}
            className="h-9 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" /> Blank Form PDF
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() =>
                setFormState({ open: true, editingMember: null, initialDraft: null })
              }
              className="h-9 px-4 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> Register Member
            </button>
          )}
        </div>
      </div>

      {/* Saved Drafts Strip */}
      {canCreate && scopedDrafts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2">
          <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            Saved Registration Drafts ({scopedDrafts.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {scopedDrafts.map((d) => (
              <div
                key={d.id}
                className="inline-flex items-center gap-2 bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() =>
                    setFormState({ open: true, editingMember: null, initialDraft: d })
                  }
                  className="font-semibold text-[#0B1B4F] hover:underline cursor-pointer"
                >
                  Resume: {d.displayName}
                </button>
                <span className="text-[10px] text-slate-400">
                  {new Date(d.updatedAt).toLocaleDateString()}
                </span>
                <button
                  type="button"
                  onClick={() => void storageService.deleteMembershipDraft(d.id)}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Discard draft"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Directory Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
            <h3 className="text-sm font-bold text-slate-900">No members matching filters</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Use the Church Membership Registration Form or Household Data Collection Mode to add members.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Member</th>
                    <th className="text-left px-4 py-3 font-semibold">Assembly</th>
                    <th className="text-left px-4 py-3 font-semibold">Phone</th>
                    <th className="text-left px-4 py-3 font-semibold">Type / Status</th>
                    <th className="text-left px-4 py-3 font-semibold">Communicant</th>
                    <th className="text-left px-5 py-3 font-semibold">Sync</th>
                    {canEdit && <th className="text-right px-5 py-3 font-semibold">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paged.map((m) => (
                    <tr
                      key={m.id}
                      onClick={() => { setProfileHistory([]); setSelected(m); }}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <PersonAvatar name={m.fullName} photoUrl={m.photoUrl} size="sm" />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">{m.fullName}</div>
                            <div className="text-xs text-slate-500 truncate">
                              {m.relationshipToHead || m.occupation || m.ageClass}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{m.localAssemblyName}</td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-600">{m.phone || '—'}</td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-800">
                        {m.memberType || m.membershipStatus}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`font-semibold ${
                            m.communicant ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {m.communicant ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {m.syncStatus === 'synced'
                          ? 'Synced'
                          : m.syncStatus === 'pending_sync'
                          ? 'Pending'
                          : 'Local'}
                      </td>
                      {canEdit && (
                        <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() =>
                              setFormState({
                                open: true,
                                editingMember: m,
                                initialDraft: null,
                              })
                            }
                            className="h-7 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Page {page} of {totalPages} &middot; {filtered.length} member(s)
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Member Profile Modal (8 connected tabs + cross-family navigation) */}
      <Modal
        open={Boolean(selected)}
        onClose={() => { setSelected(null); setProfileHistory([]); }}
        title={selected?.fullName || 'Member Profile'}
        subtitle={selected ? `${selected.localAssemblyName} · ${selected.memberType || selected.membershipStatus}` : ''}
        maxWidth="2xl"
        footer={
          selected && canDelete ? (
            <div className="flex justify-start w-full">
              <button
                type="button"
                onClick={() => void handleDelete(selected)}
                className="h-9 px-3.5 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove Member
              </button>
            </div>
          ) : undefined
        }
      >
        {selected && (
          <MemberProfileView
            member={selected}
            household={selectedHousehold}
            canEdit={canEdit}
            onEdit={() => {
              const target = selected;
              setSelected(null);
              setProfileHistory([]);
              setFormState({ open: true, editingMember: target, initialDraft: null });
            }}
            onSelectMember={(next) => {
              setProfileHistory((prev) => [...prev, selected]);
              setSelected(next);
            }}
            onBack={
              profileHistory.length > 0
                ? () => {
                    const prevMember = profileHistory[profileHistory.length - 1];
                    setProfileHistory((prev) => prev.slice(0, -1));
                    setSelected(prevMember);
                  }
                : undefined
            }
            backLabel={
              profileHistory.length > 0
                ? `Back to ${profileHistory[profileHistory.length - 1].fullName}`
                : undefined
            }
            onRegisterFamilyMember={(hhId) => {
              setSelected(null);
              setProfileHistory([]);
              setFormState({
                open: true,
                editingMember: null,
                initialDraft: null,
                defaultHouseholdId: hhId,
              });
            }}
          />
        )}
      </Modal>

      {/* Configurable Registration / Edit Form Modal */}
      <Modal
        open={formState.open}
        onClose={() =>
          setFormState({ open: false, editingMember: null, initialDraft: null })
        }
        title={
          formState.editingMember
            ? `Edit Member: ${formState.editingMember.fullName}`
            : formState.initialDraft
            ? `Resume Draft: ${formState.initialDraft.displayName}`
            : 'Church Membership Registration Form'
        }
        maxWidth="2xl"
      >
        {formState.open && (
          <MembershipRegistrationForm
            editingMember={formState.editingMember}
            initialDraft={formState.initialDraft}
            defaultHouseholdId={formState.defaultHouseholdId}
            onSaved={(saved) => {
              if (formState.editingMember) {
                setSelected(saved);
              }
            }}
            onCancel={() =>
              setFormState({ open: false, editingMember: null, initialDraft: null })
            }
          />
        )}
      </Modal>
    </div>
  );
};
