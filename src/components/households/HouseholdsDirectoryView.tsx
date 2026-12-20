import React, { useEffect, useMemo, useState } from 'react';
import { Home, MapPin, Plus, Users, CheckCircle2, Lock, ExternalLink, Edit3, Trash2, Crosshair, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { Household, HouseholdMemberLink, Member, VerificationStatus } from '../../types/chms';
import { Modal } from '../common/Modal';
import { PersonAvatar } from '../common/PersonAvatar';
import { useToast } from '../common/ToastProvider';
import { MembershipRegistrationForm } from '../members/MembershipRegistrationForm';
import { MemberProfileView } from '../members/MemberProfileView';

export const HouseholdsDirectoryView: React.FC<{
  searchQuery?: string;
  onNavigate?: (tab: string) => void;
}> = ({ searchQuery = '', onNavigate }) => {
  const { currentUser, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();
  const isSuperadmin = effectiveRole === 'superadmin';
  const canEdit = isSuperadmin || hasPermission('households.edit');

  const [households, setHouseholds] = useState<Household[]>(() => storageService.getHouseholds());
  const [members, setMembers] = useState<Member[]>(() => storageService.getMembers());
  const [links, setLinks] = useState<HouseholdMemberLink[]>(() => storageService.getHouseholdLinks());
  const [assemblyFilter, setAssemblyFilter] = useState(effectiveAssemblyId || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedHousehold, setSelectedHousehold] = useState<Household | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState<Household | null>(null);
  const [gpsLat, setGpsLat] = useState('');
  const [gpsLng, setGpsLng] = useState('');
  const [registerInHousehold, setRegisterInHousehold] = useState<Household | null>(null);
  const [activeMemberProfile, setActiveMemberProfile] = useState<Member | null>(null);
  const [profileHistory, setProfileHistory] = useState<Member[]>([]);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const assemblies = storageService.getAssemblies();
  const canViewGps = isSuperadmin || hasPermission('households.gps');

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

  const openHousehold = (h: Household, startEdit = false) => {
    setSelectedHousehold(h);
    setEditForm({ ...h });
    setGpsLat(h.gps ? String(h.gps.latitude) : '');
    setGpsLng(h.gps ? String(h.gps.longitude) : '');
    setEditMode(startEdit && canEdit);
  };

  const captureGps = () => {
    if (!navigator.geolocation) {
      notify('GPS not available on this device.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLat(String(Number(pos.coords.latitude.toFixed(6))));
        setGpsLng(String(Number(pos.coords.longitude.toFixed(6))));
        notify('Updated GPS coordinates.', 'success');
      },
      () => notify('GPS permission denied or unavailable.', 'error'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm || !editForm.name.trim()) {
      notify('Household name is required.', 'error');
      return;
    }
    const asm = assemblies.find((a) => a.id === editForm.localAssemblyId);
    const latNum = gpsLat.trim() !== '' ? Number(gpsLat) : NaN;
    const lngNum = gpsLng.trim() !== '' ? Number(gpsLng) : NaN;
    const gps =
      !Number.isNaN(latNum) && !Number.isNaN(lngNum)
        ? {
            latitude: latNum,
            longitude: lngNum,
            accuracy: editForm.gps?.accuracy,
            capturedAt: editForm.gps?.capturedAt || new Date().toISOString(),
          }
        : undefined;

    const updated: Household = {
      ...editForm,
      name: editForm.name.trim(),
      householdCode: editForm.householdCode.trim(),
      community: editForm.community.trim(),
      residentialAddress: editForm.residentialAddress.trim(),
      digitalAddress: editForm.digitalAddress?.trim() || undefined,
      landmark: editForm.landmark?.trim() || undefined,
      directions: editForm.directions?.trim() || undefined,
      headName: editForm.headName?.trim() || undefined,
      primaryPhone: editForm.primaryPhone?.trim() || undefined,
      notes: editForm.notes?.trim() || undefined,
      localAssemblyName: asm?.name || editForm.localAssemblyName,
      gps,
      verificationIssues: editForm.verificationStatus === 'Verified' ? undefined : editForm.verificationIssues,
    };
    storageService.saveHousehold(updated, currentUser);
    setSelectedHousehold(updated);
    setEditForm(updated);
    setEditMode(false);
    notify(`Saved changes to ${updated.name}.`, 'success');
  };

  const handleDeleteHousehold = async (h: Household) => {
    const ok = await confirm({
      title: 'Delete Household',
      message: `Remove "${h.name}" (${h.householdCode})? Linked member profiles will remain in the Members Directory but will be unlinked.`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteHousehold(h.id, currentUser);
    setSelectedHousehold(null);
    setEditForm(null);
    setEditMode(false);
    notify(`Deleted household ${h.name}.`, 'info');
  };

  const markVerified = (h: Household) => {
    const updated: Household = {
      ...h,
      verificationStatus: 'Verified',
      verificationIssues: undefined,
    };
    storageService.saveHousehold(updated, currentUser);
    setSelectedHousehold(updated);
    setEditForm(updated);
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
                  {canEdit && <th className="text-right px-5 py-3 font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((h) => {
                  const mCount = members.filter((m) => m.householdId === h.id).length;
                  return (
                    <tr
                      key={h.id}
                      onClick={() => openHousehold(h, false)}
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
                      {canEdit && (
                        <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openHousehold(h, true)}
                            className="h-7 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Household Detail / Edit Modal */}
      <Modal
        open={Boolean(selectedHousehold && editForm)}
        onClose={() => { setSelectedHousehold(null); setEditForm(null); setEditMode(false); }}
        title={editMode ? `Edit: ${selectedHousehold?.name || 'Household'}` : (selectedHousehold?.name || 'Household')}
        subtitle={selectedHousehold ? `${selectedHousehold.householdCode} · ${selectedHousehold.localAssemblyName}` : ''}
        maxWidth="2xl"
        footer={
          selectedHousehold && editForm ? (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div>
                {isSuperadmin && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteHousehold(selectedHousehold)}
                    className="h-9 px-3.5 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!editMode && canEdit && (
                  <button
                    type="button"
                    onClick={() => setEditMode(true)}
                    className="h-9 px-4 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Household
                  </button>
                )}
                {!editMode && canEdit && selectedHousehold.verificationStatus !== 'Verified' && (
                  <button
                    type="button"
                    onClick={() => markVerified(selectedHousehold)}
                    className="h-9 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Verified
                  </button>
                )}
                {editMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => { openHousehold(selectedHousehold, false); }}
                      className="h-9 px-3.5 text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      form="edit-household-form"
                      className="h-9 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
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
        {selectedHousehold && editForm && !editMode && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-semibold">Address &amp; Community</div>
                <div className="text-slate-900 mt-1">{selectedHousehold.community}</div>
                {selectedHousehold.residentialAddress && <div className="text-slate-700">{selectedHousehold.residentialAddress}</div>}
                {selectedHousehold.digitalAddress && <div className="font-mono text-slate-600 mt-0.5">{selectedHousehold.digitalAddress}</div>}
                {selectedHousehold.landmark && <div className="text-slate-600 mt-1">Landmark: {selectedHousehold.landmark}</div>}
                {selectedHousehold.headName && <div className="text-slate-700 mt-1">Head: {selectedHousehold.headName}{selectedHousehold.primaryPhone ? ` (${selectedHousehold.primaryPhone})` : ''}</div>}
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

            {selectedHousehold.notes && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700">
                <div className="font-semibold text-slate-500 mb-0.5">Notes</div>
                {selectedHousehold.notes}
              </div>
            )}

            {selectedHousehold.verificationIssues && selectedHousehold.verificationIssues.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <div className="font-bold">Items Requiring Review</div>
                {selectedHousehold.verificationIssues.map((iss, i) => (
                  <div key={i}>&middot; {iss}</div>
                ))}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <Users className="w-3.5 h-3.5" /> Linked Household Members ({selectedMembers.length})
                </div>
                {(isSuperadmin || hasPermission('members.create')) && (
                  <button
                    type="button"
                    onClick={() => setRegisterInHousehold(selectedHousehold)}
                    className="h-8 px-3 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-[11px] font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[#F8C300]" /> Register Member in Household
                  </button>
                )}
              </div>
              {selectedMembers.length === 0 ? (
                <div className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-xl">
                  No individual profiles linked yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                  {selectedMembers.map(({ link, member }) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        setProfileHistory([]);
                        setActiveMemberProfile(member);
                      }}
                      className="w-full px-4 py-3 flex items-center gap-3 bg-white hover:bg-slate-50 text-left cursor-pointer transition-colors"
                    >
                      <PersonAvatar name={member.fullName} photoUrl={member.photoUrl} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-slate-900 truncate">{member.fullName}</div>
                        <div className="text-xs text-slate-500">
                          {link.relationshipToHead} &middot; {member.ageClass} &middot; {member.membershipStatus}
                        </div>
                      </div>
                      <div className="text-xs text-slate-600 font-mono shrink-0">{member.phone || '—'}</div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {selectedHousehold && editForm && editMode && (
          <form id="edit-household-form" onSubmit={handleSaveEdit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Household Name *</label>
                <input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Household Code</label>
                <input value={editForm.householdCode} onChange={(e) => setEditForm({ ...editForm, householdCode: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Local Assembly</label>
                <select disabled={!isSuperadmin && Boolean(effectiveAssemblyId)} value={editForm.localAssemblyId} onChange={(e) => setEditForm({ ...editForm, localAssemblyId: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                  {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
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
                <label className="block font-semibold text-slate-700 mb-1">Head of Household</label>
                <input value={editForm.headName || ''} onChange={(e) => setEditForm({ ...editForm, headName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Primary Phone</label>
                <input value={editForm.primaryPhone || ''} onChange={(e) => setEditForm({ ...editForm, primaryPhone: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Community / Area</label>
                <input value={editForm.community} onChange={(e) => setEditForm({ ...editForm, community: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Digital Address (GhanaPost)</label>
                <input value={editForm.digitalAddress || ''} onChange={(e) => setEditForm({ ...editForm, digitalAddress: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Residential Address</label>
                <input value={editForm.residentialAddress} onChange={(e) => setEditForm({ ...editForm, residentialAddress: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Landmark</label>
                <input value={editForm.landmark || ''} onChange={(e) => setEditForm({ ...editForm, landmark: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">GPS Coordinates (Optional)</span>
                <button type="button" onClick={captureGps} className="inline-flex items-center gap-1 text-[#12307D] font-semibold cursor-pointer">
                  <Crosshair className="w-3.5 h-3.5" /> Capture Current
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Latitude" value={gpsLat} onChange={(e) => setGpsLat(e.target.value)} className="h-9 px-3 border border-slate-200 rounded-lg bg-white font-mono" />
                <input placeholder="Longitude" value={gpsLng} onChange={(e) => setGpsLng(e.target.value)} className="h-9 px-3 border border-slate-200 rounded-lg bg-white font-mono" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Directions</label>
              <input value={editForm.directions || ''} onChange={(e) => setEditForm({ ...editForm, directions: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Notes</label>
              <textarea rows={2} value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} className="w-full p-3 border border-slate-200 rounded-xl" />
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(registerInHousehold)}
        onClose={() => setRegisterInHousehold(null)}
        title={
          registerInHousehold
            ? `Register Member — ${registerInHousehold.name}`
            : 'Register Member in Household'
        }
        maxWidth="2xl"
      >
        {registerInHousehold && (
          <MembershipRegistrationForm
            defaultHouseholdId={registerInHousehold.id}
            onCancel={() => setRegisterInHousehold(null)}
          />
        )}
      </Modal>

      {/* Connected 8-tab Member Profile Modal from Household */}
      <Modal
        open={Boolean(activeMemberProfile)}
        onClose={() => { setActiveMemberProfile(null); setProfileHistory([]); }}
        title={activeMemberProfile?.fullName || 'Member Profile'}
        subtitle={activeMemberProfile ? `${activeMemberProfile.localAssemblyName} · ${activeMemberProfile.memberType || activeMemberProfile.membershipStatus}` : ''}
        maxWidth="2xl"
      >
        {activeMemberProfile && (
          <MemberProfileView
            member={activeMemberProfile}
            household={
              activeMemberProfile.householdId
                ? households.find((h) => h.id === activeMemberProfile.householdId) || null
                : null
            }
            canEdit={isSuperadmin || hasPermission('members.edit')}
            onEdit={() => {
              const target = activeMemberProfile;
              setActiveMemberProfile(null);
              setProfileHistory([]);
              setEditingMember(target);
            }}
            onSelectMember={(next) => {
              setProfileHistory((prev) => [...prev, activeMemberProfile]);
              setActiveMemberProfile(next);
            }}
            onBack={
              profileHistory.length > 0
                ? () => {
                    const prevMember = profileHistory[profileHistory.length - 1];
                    setProfileHistory((prev) => prev.slice(0, -1));
                    setActiveMemberProfile(prevMember);
                  }
                : undefined
            }
            backLabel={
              profileHistory.length > 0
                ? `Back to ${profileHistory[profileHistory.length - 1].fullName}`
                : undefined
            }
            onRegisterFamilyMember={(hhId) => {
              const hh = hhId ? households.find((x) => x.id === hhId) || null : selectedHousehold;
              setActiveMemberProfile(null);
              setProfileHistory([]);
              if (hh) setRegisterInHousehold(hh);
            }}
          />
        )}
      </Modal>

      {/* Edit Member Modal opened from Household Profile */}
      <Modal
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={editingMember ? `Edit Member: ${editingMember.fullName}` : 'Edit Member'}
        maxWidth="2xl"
      >
        {editingMember && (
          <MembershipRegistrationForm
            editingMember={editingMember}
            onSaved={(saved) => {
              setEditingMember(null);
              setActiveMemberProfile(saved);
            }}
            onCancel={() => setEditingMember(null)}
          />
        )}
      </Modal>
    </div>
  );
};
