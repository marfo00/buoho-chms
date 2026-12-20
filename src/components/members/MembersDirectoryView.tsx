import React, { useEffect, useMemo, useState } from 'react';
import { Camera, Edit3, Plus, Users, Trash2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { AgeClass, Member, MembershipStatus, VerificationStatus } from '../../types/chms';
import { Modal } from '../common/Modal';
import { PersonAvatar } from '../common/PersonAvatar';
import { compressImageFile } from '../../lib/imageUtils';
import { useToast } from '../common/ToastProvider';

const PAGE_SIZE = 25;

export const MembersDirectoryView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();
  const isSuperadmin = effectiveRole === 'superadmin';
  const canEdit = isSuperadmin || hasPermission('members.edit');
  const canDelete = isSuperadmin || hasPermission('members.delete');

  const [members, setMembers] = useState<Member[]>(() => storageService.getMembers());
  const [assemblyFilter, setAssemblyFilter] = useState(effectiveAssemblyId || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Member | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState<Member | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const assemblies = storageService.getAssemblies();

  const [draft, setDraft] = useState({
    fullName: '',
    gender: 'Unknown' as 'Male' | 'Female' | 'Unknown',
    phone: '',
    email: '',
    localAssemblyId: effectiveAssemblyId || assemblies[0]?.id || 'loc-buoho-central',
    membershipStatus: 'Full Member' as MembershipStatus,
    ageClass: 'Adult' as AgeClass,
    dateOfBirth: '',
    address: '',
    occupation: '',
    educationLevel: '',
    maritalStatus: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    waterBaptized: false,
    holyGhostBaptized: false,
    communicant: false,
    pastoralNotes: '',
    photoUrl: '',
  });

  useEffect(() => {
    const reload = () => setMembers(storageService.getMembers());
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (effectiveAssemblyId && m.localAssemblyId !== effectiveAssemblyId) return false;
      if (!effectiveAssemblyId && assemblyFilter !== 'all' && m.localAssemblyId !== assemblyFilter) return false;
      if (statusFilter !== 'all' && m.membershipStatus !== statusFilter) return false;
      if (q) {
        const hay = `${m.fullName} ${m.phone} ${m.localAssemblyName} ${m.occupation || ''} ${m.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [members, effectiveAssemblyId, assemblyFilter, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSaveNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.fullName.trim()) {
      notify('Full name is required.', 'error');
      return;
    }
    const asm = assemblies.find((a) => a.id === draft.localAssemblyId) || assemblies[0];
    const now = new Date().toISOString();
    const member: Member = {
      id: `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      fullName: draft.fullName.trim(),
      gender: draft.gender,
      phone: draft.phone.trim(),
      email: draft.email.trim() || undefined,
      localAssemblyId: asm?.id || draft.localAssemblyId,
      localAssemblyName: asm?.name || 'Buoho Central Assembly',
      districtId: 'dist-buoho',
      membershipStatus: draft.membershipStatus,
      ageClass: draft.ageClass,
      dateJoined: now.slice(0, 10),
      dateOfBirth: draft.dateOfBirth || undefined,
      address: draft.address.trim(),
      occupation: draft.occupation.trim() || undefined,
      educationLevel: draft.educationLevel.trim() || undefined,
      maritalStatus: draft.maritalStatus || undefined,
      emergencyContactName: draft.emergencyContactName.trim() || undefined,
      emergencyContactPhone: draft.emergencyContactPhone.trim() || undefined,
      waterBaptized: draft.waterBaptized,
      holyGhostBaptized: draft.holyGhostBaptized,
      communicant: draft.communicant,
      pastoralNotes: draft.pastoralNotes.trim() || undefined,
      photoUrl: draft.photoUrl || undefined,
      verificationStatus: 'Unverified',
      syncStatus: 'saved_local',
      dataOrigin: 'manual',
      recordedBy: currentUser?.name,
      createdAt: now,
      updatedAt: now,
    };
    storageService.addMember(member, currentUser);
    setCreateOpen(false);
    setDraft((p) => ({ ...p, fullName: '', phone: '', email: '', address: '', photoUrl: '' }));
    notify(`Added ${member.fullName}.`, 'success');
  };

  const openMember = (m: Member, startEditing = false) => {
    setSelected(m);
    setEditForm({ ...m });
    setEditMode(startEditing && canEdit);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm || !editForm.fullName.trim()) {
      notify('Full name is required.', 'error');
      return;
    }
    const asm = assemblies.find((a) => a.id === editForm.localAssemblyId);
    const updated: Member = {
      ...editForm,
      fullName: editForm.fullName.trim(),
      phone: editForm.phone.trim(),
      email: editForm.email?.trim() || undefined,
      address: editForm.address.trim(),
      occupation: editForm.occupation?.trim() || undefined,
      educationLevel: editForm.educationLevel?.trim() || undefined,
      maritalStatus: editForm.maritalStatus?.trim() || undefined,
      emergencyContactName: editForm.emergencyContactName?.trim() || undefined,
      emergencyContactPhone: editForm.emergencyContactPhone?.trim() || undefined,
      pastoralNotes: editForm.pastoralNotes?.trim() || undefined,
      localAssemblyName: asm?.name || editForm.localAssemblyName,
    };
    storageService.updateMember(updated, currentUser);
    setSelected(updated);
    setEditForm(updated);
    setEditMode(false);
    notify(`Saved changes to ${updated.fullName}.`, 'success');
  };

  const handlePhotoChange = async (file: File | undefined, isNew: boolean) => {
    if (!file) return;
    try {
      const url = await compressImageFile(file);
      if (isNew) {
        setDraft((p) => ({ ...p, photoUrl: url }));
      } else if (selected) {
        const updated = { ...(editForm || selected), photoUrl: url };
        storageService.updateMember(updated, currentUser);
        setSelected(updated);
        setEditForm(updated);
      }
      notify('Photo updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load photo.', 'error');
    }
  };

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
    setEditForm(null);
    setEditMode(false);
    notify(`Removed ${m.fullName}.`, 'info');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!effectiveAssemblyId && (
            <select
              value={assemblyFilter}
              onChange={(e) => {
                setAssemblyFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl"
            >
              <option value="all">All Assemblies</option>
              {assemblies.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          )}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl"
          >
            <option value="all">All Statuses</option>
            <option value="Full Member">Full Member</option>
            <option value="New Convert">New Convert</option>
            <option value="Transferred In">Transferred In</option>
            <option value="Visitor">Visitor</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {hasPermission('members.create') && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-9 px-4 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> Add Member
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
            <h3 className="text-sm font-bold text-slate-900">No members recorded yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Members registered via Household Data Collection Mode or added directly appear here with full family links.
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
                    <th className="text-left px-4 py-3 font-semibold">Age Group</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-left px-5 py-3 font-semibold">Verification</th>
                    {canEdit && <th className="text-right px-5 py-3 font-semibold">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paged.map((m) => (
                    <tr key={m.id} onClick={() => openMember(m, false)} className="hover:bg-slate-50 cursor-pointer">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <PersonAvatar name={m.fullName} photoUrl={m.photoUrl} size="sm" />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">{m.fullName}</div>
                            <div className="text-xs text-slate-500 truncate">{m.relationshipToHead || m.occupation || 'Member'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{m.localAssemblyName}</td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-600">{m.phone || '—'}</td>
                      <td className="px-4 py-3 text-xs text-slate-700">{m.ageClass}</td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-800">{m.membershipStatus}</td>
                      <td className="px-5 py-3 text-xs text-slate-500">{m.verificationStatus}</td>
                      {canEdit && (
                        <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openMember(m, true)}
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

      {/* Add Member Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Church Member"
        subtitle="Only full name and assembly are mandatory; unknown fields may be left blank."
        maxWidth="xl"
      >
        <form onSubmit={handleSaveNew} className="space-y-3.5 text-sm">
          <div className="flex items-center gap-3">
            <PersonAvatar name={draft.fullName || 'New Member'} photoUrl={draft.photoUrl} size="lg" />
            <label className="cursor-pointer h-9 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
              <Camera className="w-4 h-4" /> Upload / Take Photo
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void handlePhotoChange(e.target.files?.[0], true)} />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input required value={draft.fullName} onChange={(e) => setDraft((p) => ({ ...p, fullName: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Local Assembly *</label>
              <select
                disabled={Boolean(effectiveAssemblyId)}
                value={draft.localAssemblyId}
                onChange={(e) => setDraft((p) => ({ ...p, localAssemblyId: e.target.value }))}
                className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50"
              >
                {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input value={draft.phone} onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
              <select value={draft.gender} onChange={(e) => setDraft((p) => ({ ...p, gender: e.target.value as 'Male' | 'Female' | 'Unknown' }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                <option value="Unknown">Not specified</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age Group</label>
              <select value={draft.ageClass} onChange={(e) => setDraft((p) => ({ ...p, ageClass: e.target.value as AgeClass }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                <option value="Adult">Adult</option>
                <option value="Teen">Teen</option>
                <option value="Child">Child</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select value={draft.membershipStatus} onChange={(e) => setDraft((p) => ({ ...p, membershipStatus: e.target.value as MembershipStatus }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                <option value="Full Member">Full Member</option>
                <option value="New Convert">New Convert</option>
                <option value="Transferred In">Transferred In</option>
                <option value="Visitor">Visitor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
              <input type="date" value={draft.dateOfBirth} onChange={(e) => setDraft((p) => ({ ...p, dateOfBirth: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Address / Community" value={draft.address} onChange={(e) => setDraft((p) => ({ ...p, address: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            <input placeholder="Occupation" value={draft.occupation} onChange={(e) => setDraft((p) => ({ ...p, occupation: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div className="flex flex-wrap gap-4 pt-1 text-xs">
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={draft.waterBaptized} onChange={(e) => setDraft((p) => ({ ...p, waterBaptized: e.target.checked }))} /> Water Baptized</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={draft.holyGhostBaptized} onChange={(e) => setDraft((p) => ({ ...p, holyGhostBaptized: e.target.checked }))} /> Holy Spirit Baptized</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={draft.communicant} onChange={(e) => setDraft((p) => ({ ...p, communicant: e.target.checked }))} /> Communicant</label>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Save Member</button>
          </div>
        </form>
      </Modal>

      {/* Member Detail / Edit Modal */}
      <Modal
        open={Boolean(selected && editForm)}
        onClose={() => { setSelected(null); setEditForm(null); setEditMode(false); }}
        title={editMode ? `Edit: ${selected?.fullName || 'Member'}` : (selected?.fullName || 'Member Profile')}
        subtitle={selected ? `${selected.localAssemblyName} · ${selected.membershipStatus}` : ''}
        maxWidth="xl"
        footer={
          selected && editForm ? (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(selected)}
                    className="h-9 px-3.5 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                {canEdit && !editMode && (
                  <button
                    type="button"
                    onClick={() => setEditMode(true)}
                    className="h-9 px-4 bg-[#0B1B4F] hover:bg-[#12307D] text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Member
                  </button>
                )}
                {canEdit && editMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => { setEditForm({ ...selected }); setEditMode(false); }}
                      className="h-9 px-3.5 text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      form="edit-member-form"
                      className="h-9 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Save Changes
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : undefined
        }
      >
        {selected && editForm && !editMode && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-4">
              <PersonAvatar name={selected.fullName} photoUrl={selected.photoUrl} size="xl" />
              <div className="space-y-1.5">
                <div className="text-xs text-slate-500">
                  {selected.gender || 'Unspecified'} &middot; {selected.ageClass} &middot; {selected.verificationStatus}
                </div>
                {canEdit && (
                  <label className="cursor-pointer inline-flex items-center gap-1.5 h-8 px-3 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold text-slate-700">
                    <Camera className="w-3.5 h-3.5" /> Update Photo
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void handlePhotoChange(e.target.files?.[0], false)} />
                  </label>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-t border-slate-100 pt-4">
              <div><span className="text-slate-500">Phone:</span> <span className="font-mono text-slate-900">{selected.phone || '—'}</span></div>
              <div><span className="text-slate-500">Email:</span> <span className="text-slate-900">{selected.email || '—'}</span></div>
              <div><span className="text-slate-500">DOB:</span> <span className="text-slate-900">{selected.dateOfBirth || '—'}</span></div>
              <div><span className="text-slate-500">Marital Status:</span> <span className="text-slate-900">{selected.maritalStatus || '—'}</span></div>
              <div><span className="text-slate-500">Address:</span> <span className="text-slate-900">{selected.address || '—'}</span></div>
              <div><span className="text-slate-500">Occupation:</span> <span className="text-slate-900">{selected.occupation || '—'}</span></div>
              <div><span className="text-slate-500">Education:</span> <span className="text-slate-900">{selected.educationLevel || '—'}</span></div>
              <div><span className="text-slate-500">Emergency Contact:</span> <span className="text-slate-900">{selected.emergencyContactName ? `${selected.emergencyContactName}${selected.emergencyContactPhone ? ` (${selected.emergencyContactPhone})` : ''}` : '—'}</span></div>
              <div><span className="text-slate-500">Water Baptized:</span> <span className="text-slate-900">{selected.waterBaptized ? 'Yes' : 'No'}</span></div>
              <div><span className="text-slate-500">Holy Spirit:</span> <span className="text-slate-900">{selected.holyGhostBaptized ? 'Yes' : 'No'}</span></div>
              <div><span className="text-slate-500">Communicant:</span> <span className="text-slate-900">{selected.communicant ? 'Yes' : 'No'}</span></div>
              <div><span className="text-slate-500">Last Visited:</span> <span className="text-slate-900">{selected.lastVisited || 'Never recorded'}</span></div>
              {selected.pastoralNotes && (
                <div className="sm:col-span-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-500 font-semibold block mb-0.5">Pastoral Notes</span>
                  <span className="text-slate-800">{selected.pastoralNotes}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {selected && editForm && editMode && (
          <form id="edit-member-form" onSubmit={handleSaveEdit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input required value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Local Assembly</label>
                <select
                  disabled={!isSuperadmin && Boolean(effectiveAssemblyId)}
                  value={editForm.localAssemblyId}
                  onChange={(e) => setEditForm({ ...editForm, localAssemblyId: e.target.value })}
                  className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50"
                >
                  {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl font-mono" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input type="email" value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date of Birth</label>
                <input type="date" value={editForm.dateOfBirth || ''} onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                <select value={editForm.gender || 'Unknown'} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as 'Male' | 'Female' | 'Unknown' })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                  <option value="Unknown">Not specified</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Age Group</label>
                <select value={editForm.ageClass} onChange={(e) => setEditForm({ ...editForm, ageClass: e.target.value as AgeClass })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                  <option value="Adult">Adult</option>
                  <option value="Teen">Teen</option>
                  <option value="Child">Child</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Membership Status</label>
                <select value={editForm.membershipStatus} onChange={(e) => setEditForm({ ...editForm, membershipStatus: e.target.value as MembershipStatus })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                  <option value="Full Member">Full Member</option>
                  <option value="New Convert">New Convert</option>
                  <option value="Transferred In">Transferred In</option>
                  <option value="Transferred Out">Transferred Out</option>
                  <option value="Visitor">Visitor</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address / Community</label>
                <input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Occupation</label>
                <input value={editForm.occupation || ''} onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Education Level</label>
                <input value={editForm.educationLevel || ''} onChange={(e) => setEditForm({ ...editForm, educationLevel: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Marital Status</label>
                <input value={editForm.maritalStatus || ''} onChange={(e) => setEditForm({ ...editForm, maritalStatus: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Verification Status</label>
                <select value={editForm.verificationStatus} onChange={(e) => setEditForm({ ...editForm, verificationStatus: e.target.value as VerificationStatus })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                  <option value="Verified">Verified</option>
                  <option value="Pending Verification">Pending Verification</option>
                  <option value="Unverified">Unverified</option>
                  <option value="Incomplete">Incomplete</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Emergency Contact Name</label>
                <input value={editForm.emergencyContactName || ''} onChange={(e) => setEditForm({ ...editForm, emergencyContactName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Emergency Contact Phone</label>
                <input value={editForm.emergencyContactPhone || ''} onChange={(e) => setEditForm({ ...editForm, emergencyContactPhone: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl font-mono" />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={editForm.waterBaptized} onChange={(e) => setEditForm({ ...editForm, waterBaptized: e.target.checked })} /> Water Baptized</label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={editForm.holyGhostBaptized} onChange={(e) => setEditForm({ ...editForm, holyGhostBaptized: e.target.checked })} /> Holy Spirit Baptized</label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={editForm.communicant} onChange={(e) => setEditForm({ ...editForm, communicant: e.target.checked })} /> Communicant</label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={Boolean(editForm.followUpNeeded)} onChange={(e) => setEditForm({ ...editForm, followUpNeeded: e.target.checked })} /> Follow-Up Needed</label>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pastoral Notes</label>
              <textarea rows={2} value={editForm.pastoralNotes || ''} onChange={(e) => setEditForm({ ...editForm, pastoralNotes: e.target.value })} className="w-full p-3 border border-slate-200 rounded-xl" />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
