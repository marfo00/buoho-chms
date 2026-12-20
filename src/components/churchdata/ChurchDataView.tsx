import React, { useEffect, useMemo, useState } from 'react';
import { Network, Plus, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { Ministry, MinistryMember } from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

export const ChurchDataView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, hasPermission } = useAuth();
  const { notify } = useToast();

  const [ministries, setMinistries] = useState<Ministry[]>(() => storageService.getMinistries());
  const [mmLinks, setMmLinks] = useState<MinistryMember[]>(() => storageService.getMinistryMembers());
  const [members] = useState(() => storageService.getMembers());
  const settings = storageService.getSettings();

  const [createOpen, setCreateOpen] = useState(false);
  const [assignMin, setAssignMin] = useState<Ministry | null>(null);
  const [assignMemberId, setAssignMemberId] = useState('');
  const [assignRole, setAssignRole] = useState<MinistryMember['roleInMinistry']>('Member');
  const [form, setForm] = useState({ name: '', code: '', description: '', leaderName: '', meetingSchedule: '' });

  useEffect(() => {
    const reload = () => {
      setMinistries(storageService.getMinistries());
      setMmLinks(storageService.getMinistryMembers());
    };
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ministries.filter((m) => !q || `${m.name} ${m.code} ${m.leaderName || ''}`.toLowerCase().includes(q));
  }, [ministries, searchQuery]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) return;
    storageService.saveMinistry(
      {
        id: `min-${Date.now().toString(36)}`,
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || undefined,
        leaderName: form.leaderName.trim() || undefined,
        meetingSchedule: form.meetingSchedule.trim() || undefined,
        districtId: 'dist-buoho',
        status: 'Active',
        createdAt: new Date().toISOString(),
      },
      currentUser
    );
    setCreateOpen(false);
    setForm({ name: '', code: '', description: '', leaderName: '', meetingSchedule: '' });
    notify('Ministry created.', 'success');
  };

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignMin || !assignMemberId) return;
    storageService.addMinistryMember(
      {
        id: `mm-${Date.now().toString(36)}`,
        ministryId: assignMin.id,
        memberId: assignMemberId,
        roleInMinistry: assignRole,
        joinedAt: new Date().toISOString().slice(0, 10),
        status: 'Active',
      },
      currentUser
    );
    setAssignMemberId('');
    notify('Member linked to ministry.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* District Hierarchy Summary */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#12307D]">Organizational Hierarchy</div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-3 text-xs">
          <div>
            <div className="text-slate-500">Organization / HQ</div>
            <div className="font-bold text-slate-900 mt-0.5">{settings.organizationName}</div>
          </div>
          <div>
            <div className="text-slate-500">Area</div>
            <div className="font-bold text-slate-900 mt-0.5">{settings.areaName}</div>
          </div>
          <div>
            <div className="text-slate-500">District</div>
            <div className="font-bold text-slate-900 mt-0.5">{settings.districtName} ({settings.districtCode})</div>
          </div>
          <div>
            <div className="text-slate-500">Locale / Currency</div>
            <div className="font-bold text-slate-900 mt-0.5">{settings.country} &middot; {settings.currencySymbol} ({settings.currencyCode})</div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Ministries &amp; Auxiliaries</h3>
          <p className="text-xs text-slate-500">Linked directly to the central members directory (no duplicate profiles).</p>
        </div>
        {hasPermission('ministries.manage') && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-9 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> Add Ministry
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((m) => {
          const count = mmLinks.filter((l) => l.ministryId === m.id).length;
          return (
            <div key={m.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-semibold text-[#12307D]">{m.code}</span>
                  <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {count}
                  </span>
                </div>
                <h4 className="text-base font-bold text-slate-900 mt-1">{m.name}</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{m.description || 'No description provided.'}</p>
                {m.leaderName && <div className="text-xs text-slate-700 mt-2">Leader: <span className="font-semibold">{m.leaderName}</span></div>}
              </div>
              {hasPermission('ministries.manage') && (
                <button
                  type="button"
                  onClick={() => setAssignMin(m)}
                  className="h-8 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg w-fit cursor-pointer"
                >
                  Manage Members
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add Ministry / Auxiliary" maxWidth="md">
        <form onSubmit={handleCreate} className="space-y-3 text-sm">
          <div className="grid grid-cols-3 gap-2.5">
            <input required placeholder="Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="col-span-2 h-10 px-3 border border-slate-200 rounded-xl" />
            <input required placeholder="Code" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl font-mono uppercase" />
          </div>
          <textarea rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
          <input placeholder="Leader Name (optional)" value={form.leaderName} onChange={(e) => setForm((p) => ({ ...p, leaderName: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setCreateOpen(false)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(assignMin)} onClose={() => setAssignMin(null)} title={`${assignMin?.name || 'Ministry'} — Members`} maxWidth="lg">
        {assignMin && (
          <div className="space-y-4 text-sm">
            {members.length === 0 ? (
              <div className="p-4 text-center rounded-xl bg-slate-50 text-xs text-slate-500">
                <Network className="w-5 h-5 mx-auto mb-1 text-slate-400" />
                Register members first to assign them to this ministry.
              </div>
            ) : (
              <form onSubmit={handleAssign} className="flex flex-col sm:flex-row gap-2">
                <select required value={assignMemberId} onChange={(e) => setAssignMemberId(e.target.value)} className="flex-1 h-10 px-3 border border-slate-200 rounded-xl bg-white text-xs">
                  <option value="">Select member...</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.localAssemblyName})</option>)}
                </select>
                <select value={assignRole} onChange={(e) => setAssignRole(e.target.value as MinistryMember['roleInMinistry'])} className="h-10 px-3 border border-slate-200 rounded-xl bg-white text-xs">
                  {(['Member', 'Leader', 'Assistant Leader', 'Secretary', 'Treasurer', 'Executive'] as MinistryMember['roleInMinistry'][]).map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <button type="submit" className="h-10 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Link</button>
              </form>
            )}
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
              {mmLinks
                .filter((l) => l.ministryId === assignMin.id)
                .map((l) => {
                  const mem = members.find((m) => m.id === l.memberId);
                  return (
                    <div key={l.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">{mem?.fullName || l.memberId}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">{l.roleInMinistry}</span>
                        <button type="button" onClick={() => storageService.removeMinistryMember(l.id)} className="text-rose-600 hover:underline cursor-pointer">Remove</button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
