import React, { useEffect, useMemo, useState } from 'react';
import { Home, MapPin, Plus, Users, CheckCircle2, Lock, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { Household, HouseholdMemberLink, Member } from '../../types/chms';
import { Modal } from '../common/Modal';
import { PersonAvatar } from '../common/PersonAvatar';
import { useToast } from '../common/ToastProvider';

export const HouseholdsDirectoryView: React.FC<{
  searchQuery?: string;
  onNavigate?: (tab: string) => void;
}> = ({ searchQuery = '', onNavigate }) => {
  const { currentUser, effectiveAssemblyId, hasPermission } = useAuth();
  const { notify } = useToast();

  const [households, setHouseholds] = useState<Household[]>(() => storageService.getHouseholds());
  const [members, setMembers] = useState<Member[]>(() => storageService.getMembers());
  const [links, setLinks] = useState<HouseholdMemberLink[]>(() => storageService.getHouseholdLinks());
  const [assemblyFilter, setAssemblyFilter] = useState(effectiveAssemblyId || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedHousehold, setSelectedHousehold] = useState<Household | null>(null);

  const assemblies = storageService.getAssemblies();
  const canViewGps = hasPermission('households.gps');

  useEffect(() => {
    const reload = () => {
      setHouseholds(storageService.getHouseholds());
      setMembers(storageService.getMembers());
      setLinks(storageService.getHouseholdLinks());
    };
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return households.filter((h) => {
      if (effectiveAssemblyId && h.localAssemblyId !== effectiveAssemblyId) return false;
      if (!effectiveAssemblyId && assemblyFilter !== 'all' && h.localAssemblyId !== assemblyFilter) return false;
      if (statusFilter !== 'all' && h.verificationStatus !== statusFilter) return false;
      if (q) {
        const hay = `${h.name} ${h.householdCode} ${h.headName || ''} ${h.community} ${h.residentialAddress} ${h.primaryPhone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [households, effectiveAssemblyId, assemblyFilter, statusFilter, searchQuery]);

  const markVerified = (h: Household) => {
    const updated: Household = {
      ...h,
      verificationStatus: 'Verified',
      verificationIssues: undefined,
    };
    storageService.saveHousehold(updated, currentUser);
    setSelectedHousehold(updated);
    notify(`Marked ${h.name} as Verified.`, 'success');
  };

  const selectedMembers = useMemo(() => {
    if (!selectedHousehold) return [];
    const hLinks = links.filter((l) => l.householdId === selectedHousehold.id);
    return hLinks
      .map((l) => ({
        link: l,
        member: members.find((m) => m.id === l.memberId),
      }))
      .filter((item): item is { link: HouseholdMemberLink; member: Member } => Boolean(item.member));
  }, [selectedHousehold, links, members]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!effectiveAssemblyId && (
            <select
              value={assemblyFilter}
              onChange={(e) => setAssemblyFilter(e.target.value)}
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
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl"
          >
            <option value="all">All Verification States</option>
            <option value="Verified">Verified</option>
            <option value="Unverified">Unverified</option>
            <option value="Incomplete">Incomplete</option>
            <option value="Pending Verification">Pending Verification</option>
          </select>
        </div>

        {hasPermission('households.create') && (
          <button
            type="button"
            onClick={() => onNavigate?.('collection')}
            className="h-9 px-4 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F8C300]" />
            Register Household
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Home className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
            <h3 className="text-sm font-bold text-slate-900">No households recorded yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Use Household Data Collection Mode to capture real homes, family relationships, photos, and GPS locations during visits.
            </p>
            {hasPermission('households.create') && (
              <button
                type="button"
                onClick={() => onNavigate?.('collection')}
                className="mt-4 h-10 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                Start First Household Registration
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Household</th>
                  <th className="text-left px-4 py-3 font-semibold">Assembly</th>
                  <th className="text-left px-4 py-3 font-semibold">Community</th>
                  <th className="text-right px-4 py-3 font-semibold">Members</th>
                  <th className="text-left px-4 py-3 font-semibold">GPS</th>
                  <th className="text-left px-4 py-3 font-semibold">Verification</th>
                  <th className="text-left px-5 py-3 font-semibold">Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((h) => {
                  const mCount = members.filter((m) => m.householdId === h.id).length;
                  return (
                    <tr
                      key={h.id}
                      onClick={() => setSelectedHousehold(h)}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="px-5 py-3">
                        <div className="font-semibold text-slate-900">{h.name}</div>
                        <div className="text-xs text-slate-500 font-mono">{h.householdCode}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{h.localAssemblyName}</td>
                      <td className="px-4 py-3 text-xs text-slate-700">{h.community}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-xs font-semibold">{mCount}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {h.gps ? (canViewGps ? 'Captured' : 'Restricted') : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`font-semibold ${
                            h.verificationStatus === 'Verified'
                              ? 'text-emerald-700'
                              : h.verificationStatus === 'Incomplete'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {h.verificationStatus}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {h.syncStatus === 'synced' ? 'Synced' : h.syncStatus === 'pending_sync' ? 'Pending' : 'Local'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Household Detail Modal */}
      <Modal
        open={Boolean(selectedHousehold)}
        onClose={() => setSelectedHousehold(null)}
        title={selectedHousehold?.name || 'Household'}
        subtitle={selectedHousehold ? `${selectedHousehold.householdCode} · ${selectedHousehold.localAssemblyName}` : ''}
        maxWidth="2xl"
        footer={
          selectedHousehold && hasPermission('households.edit') && selectedHousehold.verificationStatus !== 'Verified' ? (
            <button
              type="button"
              onClick={() => markVerified(selectedHousehold)}
              className="h-9 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Mark Verified
            </button>
          ) : undefined
        }
      >
        {selectedHousehold && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-semibold">Address &amp; Community</div>
                <div className="text-slate-900 mt-1">{selectedHousehold.community}</div>
                {selectedHousehold.residentialAddress && <div className="text-slate-700">{selectedHousehold.residentialAddress}</div>}
                {selectedHousehold.digitalAddress && <div className="font-mono text-slate-600 mt-0.5">{selectedHousehold.digitalAddress}</div>}
                {selectedHousehold.landmark && <div className="text-slate-600 mt-1">Landmark: {selectedHousehold.landmark}</div>}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Household Location
                </div>
                {selectedHousehold.gps ? (
                  canViewGps ? (
                    <div className="mt-1 space-y-1.5">
                      <div className="font-mono text-slate-900 tabular-nums">
                        {selectedHousehold.gps.latitude}, {selectedHousehold.gps.longitude}
                      </div>
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${selectedHousehold.gps.latitude}&mlon=${selectedHousehold.gps.longitude}#map=17/${selectedHousehold.gps.latitude}/${selectedHousehold.gps.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#12307D] font-semibold hover:underline"
                      >
                        Open Map <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ) : (
                    <div className="mt-1 flex items-center gap-1 text-slate-500">
                      <Lock className="w-3.5 h-3.5" /> Coordinates restricted by permission
                    </div>
                  )
                ) : (
                  <div className="text-slate-500 mt-1">No GPS coordinates captured yet.</div>
                )}
              </div>
            </div>

            {selectedHousehold.verificationIssues && selectedHousehold.verificationIssues.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <div className="font-bold">Items Requiring Review</div>
                {selectedHousehold.verificationIssues.map((iss, i) => (
                  <div key={i}>&middot; {iss}</div>
                ))}
              </div>
            )}

            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                <Users className="w-3.5 h-3.5" /> Linked Household Members ({selectedMembers.length})
              </div>
              {selectedMembers.length === 0 ? (
                <div className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-xl">
                  No individual profiles linked yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                  {selectedMembers.map(({ link, member }) => (
                    <div key={member.id} className="px-4 py-3 flex items-center gap-3 bg-white">
                      <PersonAvatar name={member.fullName} photoUrl={member.photoUrl} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-slate-900 truncate">{member.fullName}</div>
                        <div className="text-xs text-slate-500">
                          {link.relationshipToHead} &middot; {member.ageClass} &middot; {member.membershipStatus}
                        </div>
                      </div>
                      <div className="text-xs text-slate-600 font-mono shrink-0">{member.phone || '—'}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
