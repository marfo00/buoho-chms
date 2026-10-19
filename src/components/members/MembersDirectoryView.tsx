import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { AgeClass, Member, MembershipStatus } from '../../types/chms';
import { PersonAvatar } from '../common/PersonAvatar';
import {
  Users,
  Search,
  Filter,
  Plus,
  Church,
  Phone,
  Heart,
  X,
  CheckCircle2,
  Calendar,
  MapPin,
  Clock,
  Sparkles,
} from 'lucide-react';

export const MembersDirectoryView: React.FC = () => {
  const { currentUser, effectiveJurisdiction, effectiveAssemblyId, hasPermission } = useAuth();
  const assemblies = storageService.getAssemblies();
  const initialMembers = storageService.getMembers(
    effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined
  );

  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [searchTerm, setSearchTerm] = useState('');
  const [assemblyFilter, setAssemblyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [ageFilter, setAgeFilter] = useState('ALL');

  // Pastoral Care Modal
  const [pastoralMember, setPastoralMember] = useState<Member | null>(null);
  const [pastoralNotes, setPastoralNotes] = useState('');
  const [followUpFlag, setFollowUpFlag] = useState(false);

  // Add Member Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<'Male' | 'Female'>('Male');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newAssemblyId, setNewAssemblyId] = useState(
    effectiveJurisdiction === 'local' && effectiveAssemblyId
      ? effectiveAssemblyId
      : assemblies[0]?.id || ''
  );
  const [newStatus, setNewStatus] = useState<MembershipStatus>('Full Member');
  const [newAgeClass, setNewAgeClass] = useState<AgeClass>('Adult');
  const [newAddress, setNewAddress] = useState('');
  const [newOccupation, setNewOccupation] = useState('');
  const [newWaterBaptized, setNewWaterBaptized] = useState(true);
  const [newHolyGhostBaptized, setNewHolyGhostBaptized] = useState(false);
  const [newPastoralNotes, setNewPastoralNotes] = useState('');

  const canCreate = hasPermission('members.create');
  const canPastoral = hasPermission('pastoral.edit');

  // Filter members
  const filtered = members.filter((m) => {
    if (effectiveJurisdiction === 'local' && effectiveAssemblyId && m.localAssemblyId !== effectiveAssemblyId) {
      return false;
    }
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = m.fullName.toLowerCase().includes(q);
      const matchPhone = m.phone.toLowerCase().includes(q);
      const matchAssembly = m.localAssemblyName.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchAssembly) return false;
    }
    if (assemblyFilter !== 'ALL' && m.localAssemblyId !== assemblyFilter) return false;
    if (statusFilter !== 'ALL' && m.membershipStatus !== statusFilter) return false;
    if (ageFilter !== 'ALL' && m.ageClass !== ageFilter) return false;
    return true;
  });

  const handleOpenPastoralCare = (member: Member) => {
    setPastoralMember(member);
    setPastoralNotes(member.pastoralNotes || '');
    setFollowUpFlag(Boolean(member.followUpNeeded));
  };

  const handleSavePastoralCare = () => {
    if (!pastoralMember) return;
    const updated = storageService.updateMember(
      pastoralMember.id,
      {
        pastoralNotes,
        followUpNeeded: followUpFlag,
        lastVisited: new Date().toISOString().split('T')[0],
      },
      currentUser || undefined
    );
    setMembers(storageService.getMembers(effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined));
    setPastoralMember(null);
  };

  const handlePhotoUpdate = (memberId: string, newUrl: string) => {
    storageService.updateMember(memberId, { photoUrl: newUrl });
    const refreshed = storageService.getMembers(
      effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined
    );
    setMembers(refreshed);
    if (pastoralMember && pastoralMember.id === memberId) {
      setPastoralMember({ ...pastoralMember, photoUrl: newUrl });
    }
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const assembly = assemblies.find((a) => a.id === newAssemblyId) || assemblies[0];
    storageService.addMember(
      {
        fullName: newName.trim(),
        gender: newGender,
        phone: newPhone.trim(),
        email: newEmail.trim() || undefined,
        localAssemblyId: assembly.id,
        localAssemblyName: assembly.name,
        districtId: 'dist-buoho',
        membershipStatus: newStatus,
        ageClass: newAgeClass,
        dateJoined: new Date().toISOString().split('T')[0],
        address: newAddress.trim() || 'Buoho',
        occupation: newOccupation.trim() || undefined,
        waterBaptized: newWaterBaptized,
        holyGhostBaptized: newHolyGhostBaptized,
        communicant: newWaterBaptized,
        pastoralNotes: newPastoralNotes.trim() || undefined,
        followUpNeeded: newStatus === 'New Convert',
      },
      currentUser || undefined
    );

    setMembers(storageService.getMembers(effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined));
    setIsAddModalOpen(false);
    // Reset form
    setNewName('');
    setNewPhone('');
    setNewEmail('');
    setNewAddress('');
    setNewOccupation('');
    setNewPastoralNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Members Directory</h2>
              <p className="text-xs text-slate-500">
                Single source of truth for church membership records &amp; pastoral care in Buoho District
              </p>
            </div>
          </div>
        </div>

        {canCreate && (
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center gap-2 cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Member</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search member by full name, phone number, address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {effectiveJurisdiction !== 'local' && (
            <select
              value={assemblyFilter}
              onChange={(e) => setAssemblyFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none"
            >
              <option value="ALL">All Local Assemblies</option>
              {assemblies.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="Full Member">Full Member</option>
            <option value="New Convert">New Convert</option>
            <option value="Transferred In">Transferred In</option>
            <option value="Transferred Out">Transferred Out</option>
          </select>

          <select
            value={ageFilter}
            onChange={(e) => setAgeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none"
          >
            <option value="ALL">All Age Classes</option>
            <option value="Adult">Adult</option>
            <option value="Teen">Teen</option>
            <option value="Child">Child</option>
          </select>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Mobile Member Cards View (sm:hidden) */}
        <div className="block sm:hidden divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No members match the current filter criteria.
            </div>
          ) : (
            filtered.map((member) => (
              <div key={member.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <PersonAvatar
                      photoUrl={member.photoUrl}
                      name={member.fullName}
                      gender={member.gender}
                      size="md"
                    />
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{member.fullName}</div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        {member.localAssemblyName} • {member.gender}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      member.membershipStatus === 'New Convert'
                        ? 'bg-emerald-100 text-emerald-800'
                        : member.membershipStatus.includes('Transfer')
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {member.membershipStatus}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                      {member.ageClass}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                        member.waterBaptized
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {member.waterBaptized ? 'Water Baptized' : 'Unbaptized'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-600">
                    {member.phone || 'No phone'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                  <span className="text-slate-400">Joined: {member.dateJoined}</span>
                  <button
                    onClick={() => handleOpenPastoralCare(member)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      member.followUpNeeded
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    <Heart className="w-3 h-3 text-rose-500" />
                    <span>{member.followUpNeeded ? 'Follow-Up' : 'Care Notes'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop & Tablet Table (hidden sm:block) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-5 py-3.5">Member Name</th>
                <th className="px-5 py-3.5">Local Assembly</th>
                <th className="px-5 py-3.5">Status &amp; Age</th>
                <th className="px-5 py-3.5">Contact Phone</th>
                <th className="px-5 py-3.5">Baptism Status</th>
                <th className="px-5 py-3.5 text-right">Pastoral Care</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    No members match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <PersonAvatar
                          photoUrl={member.photoUrl}
                          name={member.fullName}
                          gender={member.gender}
                          size="md"
                        />
                        <div>
                          <div className="font-bold text-slate-900 text-sm leading-tight">
                            {member.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {member.gender} • Joined {member.dateJoined}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-800">{member.localAssemblyName}</div>
                      <div className="text-[11px] text-slate-500">{member.address}</div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            member.membershipStatus === 'New Convert'
                              ? 'bg-emerald-100 text-emerald-800'
                              : member.membershipStatus.includes('Transfer')
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {member.membershipStatus}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700">
                          {member.ageClass}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-700 font-mono text-[11px]">
                      {member.phone || '—'}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span
                          title={member.waterBaptized ? 'Water Baptized' : 'Not Water Baptized'}
                          className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                            member.waterBaptized
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {member.waterBaptized ? 'Water: Yes' : 'Water: No'}
                        </span>
                        {member.holyGhostBaptized && (
                          <span
                            title="Holy Ghost Baptized"
                            className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-amber-50 text-amber-800 border border-amber-200"
                          >
                            HG
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleOpenPastoralCare(member)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          member.followUpNeeded
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5 text-rose-500" />
                        <span>{member.followUpNeeded ? 'Follow-Up Needed' : 'Care Notes'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pastoral Care Modal */}
      {pastoralMember && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <PersonAvatar
                  photoUrl={pastoralMember.photoUrl}
                  name={pastoralMember.fullName}
                  gender={pastoralMember.gender}
                  size="lg"
                  editable={true}
                  onPhotoChange={(newUrl) => handlePhotoUpdate(pastoralMember.id, newUrl)}
                />
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{pastoralMember.fullName}</h3>
                  <p className="text-xs text-slate-500">
                    Pastoral Care &amp; Shepherding • {pastoralMember.localAssemblyName}
                  </p>
                  <p className="text-[10px] text-amber-700 font-medium">Click camera icon to update member photo</p>
                </div>
              </div>
              <button
                onClick={() => setPastoralMember(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Last Visited Date</span>
                  <span className="font-semibold text-slate-800 mt-0.5 block">
                    {pastoralMember.lastVisited || 'Not recorded'}
                  </span>
                </div>
                <div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={followUpFlag}
                      onChange={(e) => setFollowUpFlag(e.target.checked)}
                      className="w-4 h-4 accent-amber-500 rounded"
                    />
                    <span className="font-bold text-rose-700">Flag for Follow-Up</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Pastoral Notes, Prayer Requests &amp; Counseling Updates
                </label>
                <textarea
                  rows={4}
                  placeholder="Record spiritual condition, home visit observations, prayer requests or salvation commitments..."
                  value={pastoralNotes}
                  onChange={(e) => setPastoralNotes(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 text-xs"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => setPastoralMember(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePastoralCare}
                className="px-5 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs shadow-sm cursor-pointer"
              >
                Save Pastoral Care Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Add New Church Member</h3>
                <p className="text-xs text-slate-500">Record a soul on the official membership roll</p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kwabena Darko"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Age Category</label>
                  <select
                    value={newAgeClass}
                    onChange={(e) => setNewAgeClass(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="Adult">Adult</option>
                    <option value="Teen">Teen</option>
                    <option value="Child">Child</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Membership Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="Full Member">Full Member</option>
                    <option value="New Convert">New Convert</option>
                    <option value="Transferred In">Transferred In</option>
                    <option value="Transferred Out">Transferred Out</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Local Assembly</label>
                  <select
                    value={newAssemblyId}
                    onChange={(e) => setNewAssemblyId(e.target.value)}
                    disabled={effectiveJurisdiction === 'local'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    {assemblies.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+233 24 000 0000"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Occupation</label>
                  <input
                    type="text"
                    placeholder="e.g. Teacher, Trader..."
                    value={newOccupation}
                    onChange={(e) => setNewOccupation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Residential Address</label>
                <input
                  type="text"
                  placeholder="e.g. Buoho Block 4, House 12"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="flex gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newWaterBaptized}
                    onChange={(e) => setNewWaterBaptized(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 rounded"
                  />
                  <span className="font-semibold text-slate-800">Water Baptized</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newHolyGhostBaptized}
                    onChange={(e) => setNewHolyGhostBaptized(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 rounded"
                  />
                  <span className="font-semibold text-slate-800">Holy Ghost Baptized</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
