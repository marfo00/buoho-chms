import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Edit3 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { LocalAssembly } from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

export const LocalAssembliesView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, hasPermission } = useAuth();
  const { notify } = useToast();

  const [assemblies, setAssemblies] = useState<LocalAssembly[]>(() => storageService.getAssemblies());
  const [officers, setOfficers] = useState(() => storageService.getOfficers());
  const [members, setMembers] = useState(() => storageService.getMembers());
  const [households, setHouseholds] = useState(() => storageService.getHouseholds());
  const [editing, setEditing] = useState<LocalAssembly | null>(null);

  const canManage = hasPermission('assemblies.manage');

  useEffect(() => {
    const reload = () => {
      setAssemblies(storageService.getAssemblies());
      setOfficers(storageService.getOfficers());
      setMembers(storageService.getMembers());
      setHouseholds(storageService.getHouseholds());
    };
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assemblies.filter((a) => !q || `${a.name} ${a.code} ${a.location}`.toLowerCase().includes(q));
  }, [assemblies, searchQuery]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    storageService.upsertAssembly({ ...editing, verificationStatus: 'Verified' }, currentUser);
    setEditing(null);
    notify(`Updated ${editing.name}.`, 'success');
  };

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        {filtered.length} local assemblies in Buoho District &middot; Member and officer counts are computed live from stored records.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((a) => {
          const asmOfficers = officers.filter((o) => o.localAssemblyId === a.id && o.status !== 'Archived');
          const asmMembers = members.filter((m) => m.localAssemblyId === a.id);
          const asmHouses = households.filter((h) => h.localAssemblyId === a.id);
          const presiding = asmOfficers.find((o) => o.officerRole === 'Presiding Elder');
          return (
            <div key={a.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                      <Building2 className="w-3.5 h-3.5 text-[#12307D]" /> {a.code}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1 truncate">{a.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{a.location || 'Location pending verification'}</p>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...a })}
                      className="p-2 text-slate-400 hover:text-[#12307D] rounded-lg cursor-pointer"
                      aria-label={`Edit ${a.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-center">
                  <div>
                    <div className="text-lg font-bold text-slate-900 tabular-nums">{asmOfficers.length}</div>
                    <div className="text-[10px] text-slate-500 uppercase">Officers</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900 tabular-nums">{asmHouses.length}</div>
                    <div className="text-[10px] text-slate-500 uppercase">Households</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900 tabular-nums">{asmMembers.length}</div>
                    <div className="text-[10px] text-slate-500 uppercase">Members</div>
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-600 pt-2 border-t border-slate-100 space-y-0.5">
                <div>
                  <span className="text-slate-400">Presiding Elder:</span>{' '}
                  <span className="font-medium text-slate-800">
                    {presiding?.fullName || a.presidingElderName || 'Unassigned'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Status:</span>{' '}
                  <span className={a.verificationStatus === 'Verified' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-medium'}>
                    {a.verificationStatus}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit ${editing?.name || 'Assembly'}`} maxWidth="md">
        {editing && (
          <form onSubmit={handleSave} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assembly Name</label>
              <input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Location / Address</label>
              <input value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Presiding Elder</label>
                <input value={editing.presidingElderName} onChange={(e) => setEditing({ ...editing, presidingElderName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Secretary</label>
                <input value={editing.secretaryName} onChange={(e) => setEditing({ ...editing, secretaryName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input placeholder="Contact phone" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} className="h-10 px-3 border border-slate-200 rounded-xl" />
              <input type="number" placeholder="Year established" value={editing.establishedYear || ''} onChange={(e) => setEditing({ ...editing, establishedYear: e.target.value ? Number(e.target.value) : undefined })} className="h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Save &amp; Verify</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
