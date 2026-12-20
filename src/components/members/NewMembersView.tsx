import React, { useEffect, useMemo, useState } from 'react';
import { UserPlus, CheckCircle2, Edit3, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { Member, MembershipStatus, VerificationStatus } from '../../types/chms';
import { PersonAvatar } from '../common/PersonAvatar';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';
import { MembershipRegistrationForm } from './MembershipRegistrationForm';

export const NewMembersView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();
  const isSuperadmin = effectiveRole === 'superadmin';
  const canEdit = isSuperadmin || hasPermission('members.edit');
  const [members, setMembers] = useState<Member[]>(() => storageService.getMembers());
  const [editing, setEditing] = useState<Member | null>(null);
  const [registerConvertOpen, setRegisterConvertOpen] = useState(false);
  const assemblies = storageService.getAssemblies();

  useEffect(() => {
    const reload = () => setMembers(storageService.getMembers());
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const items = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (effectiveAssemblyId && m.localAssemblyId !== effectiveAssemblyId) return false;
      if (!['New Convert', 'Transferred In', 'Visitor'].includes(m.membershipStatus)) return false;
      if (q && !`${m.fullName} ${m.phone} ${m.localAssemblyName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [members, effectiveAssemblyId, searchQuery]);

  const verifyMember = (m: Member) => {
    storageService.updateMember({ ...m, verificationStatus: 'Verified' }, currentUser);
    notify(`Verified ${m.fullName}.`, 'success');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.fullName.trim()) return;
    const asm = assemblies.find((a) => a.id === editing.localAssemblyId);
    storageService.updateMember(
      { ...editing, fullName: editing.fullName.trim(), localAssemblyName: asm?.name || editing.localAssemblyName },
      currentUser
    );
    setEditing(null);
    notify(`Updated ${editing.fullName}.`, 'success');
  };

  const handleDelete = async (m: Member) => {
    const ok = await confirm({
      title: 'Remove Record',
      message: `Permanently remove "${m.fullName}"?`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteMember(m.id, currentUser);
    setEditing(null);
    notify(`Removed ${m.fullName}.`, 'info');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          Track new converts, transferred-in members, and visitors.
        </p>
        {(isSuperadmin || hasPermission('members.create')) && (
          <button
            type="button"
            onClick={() => setRegisterConvertOpen(true)}
            className="h-9 px-4 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#F8C300]" /> Register New Convert
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">New Converts</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {items.filter((i) => i.membershipStatus === 'New Convert').length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">Transferred In</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {items.filter((i) => i.membershipStatus === 'Transferred In').length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">Visitors</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {items.filter((i) => i.membershipStatus === 'Visitor').length}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center">
            <UserPlus className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
            <h3 className="text-sm font-bold text-slate-900">No new converts or transfers yet</h3>
            <p className="text-xs text-slate-500 mt-1">
              Record new converts or transferred-in members through Collection Mode or the Members Directory.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((m) => (
              <div key={m.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <PersonAvatar name={m.fullName} photoUrl={m.photoUrl} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{m.fullName}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {m.membershipStatus} &middot; {m.localAssemblyName} &middot; {m.verificationStatus}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...m })}
                      className="h-8 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                  )}
                  {(isSuperadmin || hasPermission('new_members.verify')) && m.verificationStatus !== 'Verified' && (
                    <button
                      type="button"
                      onClick={() => verifyMember(m)}
                      className="h-8 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit: ${editing?.fullName || ''}`} maxWidth="md">
        {editing && (
          <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
              <input required value={editing.fullName} onChange={(e) => setEditing({ ...editing, fullName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                <input value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl font-mono" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assembly</label>
                <select disabled={!isSuperadmin && Boolean(effectiveAssemblyId)} value={editing.localAssemblyId} onChange={(e) => setEditing({ ...editing, localAssemblyId: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                  {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Membership Status</label>
                <select value={editing.membershipStatus} onChange={(e) => setEditing({ ...editing, membershipStatus: e.target.value as MembershipStatus })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                  <option value="Full Member">Full Member</option>
                  <option value="New Convert">New Convert</option>
                  <option value="Transferred In">Transferred In</option>
                  <option value="Transferred Out">Transferred Out</option>
                  <option value="Visitor">Visitor</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Verification</label>
                <select value={editing.verificationStatus} onChange={(e) => setEditing({ ...editing, verificationStatus: e.target.value as VerificationStatus })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                  <option value="Verified">Verified</option>
                  <option value="Pending Verification">Pending Verification</option>
                  <option value="Unverified">Unverified</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              {isSuperadmin ? (
                <button type="button" onClick={() => void handleDelete(editing)} className="h-9 px-3 text-rose-700 hover:bg-rose-50 rounded-xl font-semibold inline-flex items-center gap-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              ) : <div />}
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditing(null)} className="h-9 px-3 font-semibold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="h-9 px-4 bg-[#0B1B4F] text-white font-semibold rounded-xl cursor-pointer">Save Changes</button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={registerConvertOpen}
        onClose={() => setRegisterConvertOpen(false)}
        title="Register New Convert"
        maxWidth="2xl"
      >
        {registerConvertOpen && (
          <MembershipRegistrationForm
            defaultMemberType="New Convert"
            onCancel={() => setRegisterConvertOpen(false)}
          />
        )}
      </Modal>
    </div>
  );
};
