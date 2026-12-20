import React, { useEffect, useMemo, useState } from 'react';
import { UserPlus, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { Member } from '../../types/chms';
import { PersonAvatar } from '../common/PersonAvatar';
import { useToast } from '../common/ToastProvider';

export const NewMembersView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, hasPermission } = useAuth();
  const { notify } = useToast();
  const [members, setMembers] = useState<Member[]>(() => storageService.getMembers());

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

  return (
    <div className="space-y-4">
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
              <div key={m.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <PersonAvatar name={m.fullName} photoUrl={m.photoUrl} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{m.fullName}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {m.membershipStatus} &middot; {m.localAssemblyName} &middot; {m.verificationStatus}
                    </div>
                  </div>
                </div>
                {hasPermission('new_members.verify') && m.verificationStatus !== 'Verified' && (
                  <button
                    type="button"
                    onClick={() => verifyMember(m)}
                    className="h-8 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
