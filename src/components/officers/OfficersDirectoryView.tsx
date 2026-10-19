import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { ChurchOfficer, OfficerRole } from '../../types/chms';
import { PersonAvatar } from '../common/PersonAvatar';
import {
  ShieldCheck,
  Search,
  Filter,
  Plus,
  Church,
  Phone,
  Mail,
  Calendar,
  X,
  CheckCircle2,
  UserCheck,
  Building2,
  Eye,
  Edit2,
  ArrowUpDown,
  MessageSquare,
  ArrowRightLeft,
} from 'lucide-react';

export const OfficersDirectoryView: React.FC = () => {
  const { currentUser, effectiveJurisdiction, effectiveAssemblyId, hasPermission } = useAuth();
  const assemblies = storageService.getAssemblies();
  const initialOfficers = storageService.getOfficers(
    effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined
  );

  const [officers, setOfficers] = useState<ChurchOfficer[]>(initialOfficers);
  const [activeView, setActiveView] = useState<'general' | 'by_assembly'>('general');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [assemblyFilter, setAssemblyFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'AZ' | 'ZA' | 'ROLE' | 'ASSEMBLY'>('AZ');
  const [letterFilter, setLetterFilter] = useState<string>('ALL');

  // Modal states
  const [selectedOfficer, setSelectedOfficer] = useState<ChurchOfficer | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [reassignOfficer, setReassignOfficer] = useState<ChurchOfficer | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string>('');

  // New Officer Form State
  const [newFullName, setNewFullName] = useState('');
  const [newGender, setNewGender] = useState<'Male' | 'Female'>('Male');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<OfficerRole>('Elder');
  const [newAssemblyId, setNewAssemblyId] = useState(
    effectiveJurisdiction === 'local' && effectiveAssemblyId
      ? effectiveAssemblyId
      : assemblies[0]?.id || ''
  );
  const [newStatus, setNewStatus] = useState<'Active' | 'On Leave' | 'Emeritus'>('Active');
  const [newDateOrdained, setNewDateOrdained] = useState('2020-01-01');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const canAddOfficer = hasPermission('officers.create');

  // Available initial letters for alphabetical filter
  const alphabetLetters = [
    'ALL',
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L',
    'M', 'N', 'O', 'P', 'R', 'S', 'T', 'V', 'W', 'Y'
  ];

  // Handle Photo Change for an existing officer
  const handlePhotoUpdate = (officerId: string, newUrl: string) => {
    storageService.updateOfficer(officerId, { photoUrl: newUrl });
    const refreshed = storageService.getOfficers(
      effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined
    );
    setOfficers(refreshed);
    if (selectedOfficer && selectedOfficer.id === officerId) {
      setSelectedOfficer({ ...selectedOfficer, photoUrl: newUrl });
    }
  };

  // Handle Local Assembly Reassignment
  const handleReassign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignOfficer || !reassignTargetId) return;

    const targetAssembly = assemblies.find((a) => a.id === reassignTargetId);
    if (!targetAssembly) return;

    storageService.updateOfficer(reassignOfficer.id, {
      localAssemblyId: targetAssembly.id,
      localAssemblyName: targetAssembly.name,
    });

    const refreshed = storageService.getOfficers(
      effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined
    );
    setOfficers(refreshed);
    setReassignOfficer(null);
    if (selectedOfficer && selectedOfficer.id === reassignOfficer.id) {
      setSelectedOfficer({
        ...selectedOfficer,
        localAssemblyId: targetAssembly.id,
        localAssemblyName: targetAssembly.name,
      });
    }
  };

  // Filter officers
  const filteredOfficers = officers
    .filter((off) => {
      // Jurisdiction restriction
      if (effectiveJurisdiction === 'local' && effectiveAssemblyId && off.localAssemblyId !== effectiveAssemblyId) {
        return false;
      }

      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const matchName = off.fullName.toLowerCase().includes(q);
        const matchRole = off.officerRole.toLowerCase().includes(q);
        const matchLoc = off.localAssemblyName.toLowerCase().includes(q);
        const matchPhone = off.phone.toLowerCase().includes(q);
        if (!matchName && !matchRole && !matchLoc && !matchPhone) return false;
      }

      if (roleFilter !== 'ALL' && off.officerRole !== roleFilter) return false;
      if (assemblyFilter !== 'ALL' && off.localAssemblyId !== assemblyFilter) return false;
      if (statusFilter !== 'ALL' && off.status !== statusFilter) return false;

      if (letterFilter !== 'ALL') {
        const cleanName = off.fullName.replace(/^(Ps\.|Mrs\.|Eld\.|Dcn\.|Dns\.|Rev\.|Dr\.)\s*/i, '').trim();
        if (!cleanName.toUpperCase().startsWith(letterFilter)) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (sortOrder === 'AZ') {
        return a.fullName.localeCompare(b.fullName);
      }
      if (sortOrder === 'ZA') {
        return b.fullName.localeCompare(a.fullName);
      }
      if (sortOrder === 'ASSEMBLY') {
        return a.localAssemblyName.localeCompare(b.localAssemblyName) || a.fullName.localeCompare(b.fullName);
      }
      if (sortOrder === 'ROLE') {
        const hierarchy: Record<OfficerRole, number> = {
          Pastor: 1,
          "Pastor's Wife": 2,
          'Presiding Elder': 3,
          Elder: 4,
          Deacon: 5,
          Deaconess: 6,
        };
        const rankA = hierarchy[a.officerRole] || 99;
        const rankB = hierarchy[b.officerRole] || 99;
        return rankA - rankB || a.fullName.localeCompare(b.fullName);
      }
      return 0;
    });

  const handleAddOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim()) return;

    const assembly = assemblies.find((a) => a.id === newAssemblyId) || assemblies[0];
    storageService.addOfficer(
      {
        fullName: newFullName.trim(),
        gender: newGender,
        phone: newPhone.trim(),
        email: newEmail.trim(),
        officerRole: newRole,
        districtId: 'dist-buoho',
        districtName: 'Buoho District',
        localAssemblyId: assembly.id,
        localAssemblyName: assembly.name,
        status: newStatus,
        dateOrdained: newDateOrdained,
        photoUrl: newPhotoUrl.trim() || undefined,
        notes: newNotes.trim(),
      },
      currentUser || undefined
    );

    setOfficers(storageService.getOfficers(effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined));
    setIsAddModalOpen(false);
    // Reset form
    setNewFullName('');
    setNewPhone('');
    setNewEmail('');
    setNewPhotoUrl('');
    setNewNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Church Officers Directory</h2>
              <p className="text-xs text-slate-500">
                Official alphabetical register of Ministers, Elders, Deacons &amp; Deaconesses allocated across Buoho District
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="bg-slate-100 p-1 rounded-xl flex text-xs font-semibold">
            <button
              onClick={() => setActiveView('general')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeView === 'general' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Alphabetical List ({officers.length})
            </button>
            <button
              onClick={() => setActiveView('by_assembly')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeView === 'by_assembly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Local Assembly
            </button>
          </div>

          {canAddOfficer && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Register Church Officer</span>
              <span className="sm:hidden">Register</span>
            </button>
          )}
        </div>
      </div>

      {/* Assembly Distribution Metric Cards */}
      {effectiveJurisdiction !== 'local' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {assemblies.map((assembly) => {
            const count = officers.filter((o) => o.localAssemblyId === assembly.id).length;
            const isSelected = assemblyFilter === assembly.id;
            return (
              <button
                key={assembly.id}
                onClick={() => setAssemblyFilter(isSelected ? 'ALL' : assembly.id)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-amber-50/80 border-amber-400 shadow-xs ring-1 ring-amber-400/30'
                    : 'bg-white border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
                  {assembly.name.replace(' Assembly', '')}
                </div>
                <div className="text-2xl font-black text-slate-900 mt-1">{count}</div>
                <div className="text-[11px] text-amber-700 font-medium">Allocated Officers</div>
              </button>
            );
          })}
        </div>
      )}

      {/* Alphabet Index Pills */}
      <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase mr-1">Alphabet:</span>
          {alphabetLetters.map((letter) => (
            <button
              key={letter}
              onClick={() => setLetterFilter(letter)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                letterFilter === letter
                  ? 'bg-slate-900 text-amber-400 shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {letter}
            </button>
          ))}
        </div>
      </div>

      {/* Filters & Sorting Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-1 items-center gap-3 min-w-[240px]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search officer by name, phone, local..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sorting */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
              className="bg-transparent text-slate-700 font-semibold focus:outline-none py-1 text-xs"
            >
              <option value="AZ">Alphabetical (A → Z)</option>
              <option value="ZA">Alphabetical (Z → A)</option>
              <option value="ROLE">By Church Position</option>
              <option value="ASSEMBLY">By Local Assembly</option>
            </select>
          </div>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none"
          >
            <option value="ALL">All Officer Roles</option>
            <option value="Pastor">Pastor</option>
            <option value="Pastor's Wife">Pastor's Wife</option>
            <option value="Presiding Elder">Presiding Elder</option>
            <option value="Elder">Elder</option>
            <option value="Deacon">Deacon</option>
            <option value="Deaconess">Deaconess</option>
          </select>

          {/* Local Assembly Filter (for district & superadmin users) */}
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

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Emeritus">Emeritus</option>
          </select>
        </div>
      </div>

      {/* Main Content: General Table or By-Assembly Grouped View */}
      {activeView === 'general' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Mobile Card List View (sm:hidden) */}
          <div className="block sm:hidden divide-y divide-slate-100">
            {filteredOfficers.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No church officers found matching current filters.
              </div>
            ) : (
              filteredOfficers.map((officer) => (
                <div key={officer.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <PersonAvatar
                        photoUrl={officer.photoUrl}
                        name={officer.fullName}
                        role={officer.officerRole}
                        gender={officer.gender}
                        size="md"
                      />
                      <div>
                        <div className="font-bold text-slate-900 text-sm leading-tight">{officer.fullName}</div>
                        <div className="text-[11px] text-slate-500 font-medium mt-0.5">{officer.localAssemblyName}</div>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        officer.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {officer.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {officer.officerRole}
                    </span>
                    <span className="text-slate-600 font-mono text-[11px] flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {officer.phone || 'No phone'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-400">Ordained: {officer.dateOrdained || '—'}</span>
                    <div className="flex items-center gap-2">
                      {officer.phone && (
                        <a
                          href={`tel:${officer.phone.replace(/\s+/g, '')}`}
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
                          title="Call Officer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        onClick={() => setSelectedOfficer(officer)}
                        className="px-3 py-1 bg-slate-900 text-amber-400 font-bold rounded-lg text-xs cursor-pointer shadow-2xs"
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop & Tablet Table (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[720px]">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Officer &amp; Position</th>
                  <th className="px-5 py-3.5">Allocated Local Assembly</th>
                  <th className="px-5 py-3.5">Contact Phone</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Date Ordained</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOfficers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                      No church officers found matching current filters.
                    </td>
                  </tr>
                ) : (
                  filteredOfficers.map((officer) => (
                    <tr key={officer.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <PersonAvatar
                            photoUrl={officer.photoUrl}
                            name={officer.fullName}
                            role={officer.officerRole}
                            gender={officer.gender}
                            size="md"
                          />
                          <div>
                            <div className="font-bold text-slate-900 text-sm leading-tight">
                              {officer.fullName}
                            </div>
                            <span className="inline-block mt-0.5 text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              {officer.officerRole}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-800">{officer.localAssemblyName}</div>
                        <div className="text-[11px] text-slate-500">Buoho District</div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="text-slate-800 font-mono text-[11px] flex items-center gap-1.5">
                          <span>{officer.phone || '—'}</span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            officer.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : officer.status === 'On Leave'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              officer.status === 'Active' ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          ></span>
                          {officer.status}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-slate-600">
                        {officer.dateOrdained || '—'}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {officer.phone && (
                            <a
                              href={`tel:${officer.phone.replace(/\s+/g, '')}`}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                              title="Call"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => setSelectedOfficer(officer)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                          >
                            Profile
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Grouped by Assembly View */
        <div className="space-y-6">
          {assemblies
            .filter((a) => (assemblyFilter === 'ALL' ? true : a.id === assemblyFilter))
            .filter((a) => (effectiveJurisdiction === 'local' ? a.id === effectiveAssemblyId : true))
            .map((assembly) => {
              const assOfficers = filteredOfficers.filter((o) => o.localAssemblyId === assembly.id);
              return (
                <div
                  key={assembly.id}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden"
                >
                  <div className="p-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs">
                        {assembly.code}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">{assembly.name}</h3>
                        <p className="text-[11px] text-slate-500">
                          Presiding: {assembly.presidingElderName} • Secretary: {assembly.secretaryName}
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-amber-100 text-amber-900 font-bold text-xs rounded-full">
                      {assOfficers.length} Allocated Officers
                    </span>
                  </div>

                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {assOfficers.length === 0 ? (
                      <div className="col-span-full py-6 text-center text-slate-400 text-xs">
                        No officers registered in this assembly matching current filters.
                      </div>
                    ) : (
                      assOfficers.map((officer) => (
                        <div
                          key={officer.id}
                          onClick={() => setSelectedOfficer(officer)}
                          className="p-3.5 rounded-xl border border-slate-200/80 hover:border-amber-400/80 hover:shadow-xs transition-all cursor-pointer bg-white flex items-start gap-3"
                        >
                          <PersonAvatar
                            photoUrl={officer.photoUrl}
                            name={officer.fullName}
                            role={officer.officerRole}
                            gender={officer.gender}
                            size="md"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-slate-900 text-xs truncate">{officer.fullName}</div>
                            <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 mt-0.5 inline-block">
                              {officer.officerRole}
                            </span>

                            <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between">
                              <span className="font-mono">{officer.phone || 'No phone'}</span>
                              <span className="text-[10px] text-emerald-700 font-bold">{officer.status}</span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Officer Detail & Photo Edit Modal */}
      {selectedOfficer && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn"
          onClick={() => setSelectedOfficer(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <PersonAvatar
                  photoUrl={selectedOfficer.photoUrl}
                  name={selectedOfficer.fullName}
                  role={selectedOfficer.officerRole}
                  gender={selectedOfficer.gender}
                  size="xl"
                  editable={true}
                  onPhotoChange={(newUrl) => handlePhotoUpdate(selectedOfficer.id, newUrl)}
                />
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug">{selectedOfficer.fullName}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {selectedOfficer.officerRole}
                    </span>
                    <span className="text-[11px] text-emerald-700 font-bold">
                      {selectedOfficer.status}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">Click camera icon on avatar to update photo</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedOfficer(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Allocated Local Assembly</span>
                    <span className="font-bold text-slate-800 text-xs mt-0.5 block truncate">
                      {selectedOfficer.localAssemblyName}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setReassignOfficer(selectedOfficer);
                      setReassignTargetId(selectedOfficer.localAssemblyId);
                    }}
                    className="p-1 rounded bg-amber-100 text-amber-900 hover:bg-amber-200 text-[10px] font-bold"
                    title="Change Local Assembly"
                  >
                    Transfer
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Date Ordained</span>
                  <span className="font-bold text-slate-800 text-xs mt-0.5 block">
                    {selectedOfficer.dateOrdained || '—'}
                  </span>
                </div>
              </div>

              {/* Contact Actions */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Contact Telephone:</span>
                  <span className="font-bold text-slate-900 font-mono text-xs">{selectedOfficer.phone || '—'}</span>
                </div>
                {selectedOfficer.email && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Email Address:</span>
                    <span className="font-semibold text-slate-800">{selectedOfficer.email}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200/80 flex gap-2">
                  {selectedOfficer.phone && (
                    <>
                      <a
                        href={`tel:${selectedOfficer.phone.replace(/\s+/g, '')}`}
                        className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold rounded-xl text-center flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call Phone</span>
                      </a>
                      <a
                        href={`https://wa.me/${selectedOfficer.phone.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-center flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </>
                  )}
                </div>
              </div>

              {selectedOfficer.notes && (
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/60">
                  <span className="text-amber-900 font-bold block text-[10px] uppercase mb-1">Ecclesiastical Ministry &amp; Duties</span>
                  <p className="text-slate-700 leading-relaxed italic">{selectedOfficer.notes}</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => setSelectedOfficer(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Church Officer Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Register Church Officer</h3>
                <p className="text-xs text-slate-500">Add an ordained minister or local officer into church directory</p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddOfficer} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name (with honorific)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Eld. Samuel Ofori"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Officer Position</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as OfficerRole)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="Pastor">Pastor</option>
                    <option value="Pastor's Wife">Pastor's Wife</option>
                    <option value="Presiding Elder">Presiding Elder</option>
                    <option value="Elder">Elder</option>
                    <option value="Deacon">Deacon</option>
                    <option value="Deaconess">Deaconess</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as 'Male' | 'Female')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Allocate Local Assembly</label>
                  <select
                    value={newAssemblyId}
                    onChange={(e) => setNewAssemblyId(e.target.value)}
                    disabled={effectiveJurisdiction === 'local'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none font-medium"
                  >
                    {assemblies.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Emeritus">Emeritus</option>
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
                  <label className="block font-semibold text-slate-700 mb-1">Date Ordained</label>
                  <input
                    type="date"
                    value={newDateOrdained}
                    onChange={(e) => setNewDateOrdained(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Profile Photo URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Ecclesiastical Duties</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Ministry head, District finance board, prayer leader..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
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
                  Save Officer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer / Reassign Modal */}
      {reassignOfficer && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-60 animate-fadeIn"
          onClick={() => setReassignOfficer(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-50 rounded-xl text-amber-700">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Transfer Officer Local Assembly</h3>
                  <p className="text-xs text-slate-500">{reassignOfficer.fullName}</p>
                </div>
              </div>
              <button
                onClick={() => setReassignOfficer(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReassign} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reallocate to Local Assembly:
                </label>
                <select
                  value={reassignTargetId}
                  onChange={(e) => setReassignTargetId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none"
                >
                  {assemblies.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReassignOfficer(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs cursor-pointer shadow-xs"
                >
                  Save Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
