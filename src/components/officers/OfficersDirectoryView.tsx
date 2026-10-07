import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { ChurchOfficer, OfficerRole } from '../../types/chms';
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

  // Modal states
  const [selectedOfficer, setSelectedOfficer] = useState<ChurchOfficer | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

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
  const [newNotes, setNewNotes] = useState('');

  const canAddOfficer = hasPermission('officers.create');

  // Filter officers
  const filteredOfficers = officers.filter((off) => {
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

    return true;
  });

  const handleAddOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim()) return;

    const assembly = assemblies.find((a) => a.id === newAssemblyId) || assemblies[0];
    const created = storageService.addOfficer(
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
                Official ecclesiastical register of Ministers, Elders, Deacons &amp; Deaconesses in Buoho District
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
              General List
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
              <span>Register Church Officer</span>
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
                    ? 'bg-amber-50/70 border-amber-400 shadow-xs'
                    : 'bg-white border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
                  {assembly.name.replace(' Assembly', '')}
                </div>
                <div className="text-2xl font-black text-slate-900 mt-1">{count}</div>
                <div className="text-[11px] text-amber-700 font-medium">Officers</div>
              </button>
            );
          })}
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-1 items-center gap-3 min-w-[260px]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search officer by name, role, local..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Officer Name &amp; Position</th>
                  <th className="px-5 py-3.5">Local Assembly</th>
                  <th className="px-5 py-3.5">Contact Phone</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Date Ordained</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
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
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-amber-400/20">
                            {officer.fullName
                              .split(' ')
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join('')}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-sm leading-tight">
                              {officer.fullName}
                            </div>
                            <span className="inline-block mt-0.5 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              {officer.officerRole}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-800">{officer.localAssemblyName}</div>
                        <div className="text-[11px] text-slate-500">Buoho District</div>
                      </td>

                      <td className="px-5 py-4 text-slate-700 font-mono text-[11px]">
                        {officer.phone || '—'}
                      </td>

                      <td className="px-5 py-4">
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

                      <td className="px-5 py-4 text-slate-600">
                        {officer.dateOrdained || '—'}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedOfficer(officer)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          View Profile
                        </button>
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
                      <Church className="w-5 h-5 text-amber-600" />
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">{assembly.name}</h3>
                        <p className="text-[11px] text-slate-500">
                          Presiding: {assembly.presidingElderName} • Secretary: {assembly.secretaryName}
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-amber-100 text-amber-900 font-bold text-xs rounded-full">
                      {assOfficers.length} Officers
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
                          className="p-3.5 rounded-xl border border-slate-200/70 hover:border-amber-400/80 hover:shadow-xs transition-all cursor-pointer bg-slate-50/40"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="font-bold text-slate-900 text-sm">{officer.fullName}</div>
                              <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 mt-1 inline-block">
                                {officer.officerRole}
                              </span>
                            </div>
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                officer.status === 'Active'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {officer.status}
                            </span>
                          </div>

                          <div className="mt-3 text-[11px] text-slate-600 space-y-1">
                            <div className="flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{officer.phone || 'No phone'}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>Ordained: {officer.dateOrdained || '—'}</span>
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

      {/* Officer Detail Modal */}
      {selectedOfficer && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#0B132B] text-amber-400 flex items-center justify-center font-bold text-sm">
                  {selectedOfficer.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{selectedOfficer.fullName}</h3>
                  <p className="text-xs font-semibold text-amber-700">{selectedOfficer.officerRole}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedOfficer(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Local Assembly</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                    {selectedOfficer.localAssemblyName}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Ecclesiastical Status</span>
                  <span className="font-bold text-emerald-700 text-sm mt-0.5 block">
                    {selectedOfficer.status}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Phone Number:</span>
                  <span className="font-semibold text-slate-800 font-mono">{selectedOfficer.phone || '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Email Address:</span>
                  <span className="font-semibold text-slate-800">{selectedOfficer.email || '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Date Ordained:</span>
                  <span className="font-semibold text-slate-800">{selectedOfficer.dateOrdained || '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Jurisdiction District:</span>
                  <span className="font-semibold text-slate-800">{selectedOfficer.districtName}</span>
                </div>
              </div>

              {selectedOfficer.notes && (
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/60">
                  <span className="text-amber-900 font-bold block text-[10px] uppercase mb-1">Ecclesiastical Notes</span>
                  <p className="text-slate-700 leading-relaxed italic">{selectedOfficer.notes}</p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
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
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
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
    </div>
  );
};
