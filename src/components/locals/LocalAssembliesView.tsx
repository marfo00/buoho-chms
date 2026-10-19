import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { ChurchOfficer, LocalAssembly, OfficerRole } from '../../types/chms';
import { PersonAvatar } from '../common/PersonAvatar';
import {
  Church,
  MapPin,
  Phone,
  Users,
  ShieldCheck,
  Search,
  Calendar,
  Building2,
  CheckCircle2,
  ChevronRight,
  X,
  ExternalLink,
  MessageSquare,
  ArrowRightLeft,
  Plus,
} from 'lucide-react';

export const LocalAssembliesView: React.FC = () => {
  const { effectiveJurisdiction, effectiveAssemblyId, hasPermission } = useAuth();
  const allAssemblies = storageService.getAssemblies();
  const members = storageService.getMembers();
  const [officers, setOfficers] = useState<ChurchOfficer[]>(storageService.getOfficers());

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'cards' | 'roster'>('cards');
  const [selectedAssembly, setSelectedAssembly] = useState<LocalAssembly | null>(null);

  // Transfer / Reassign Modal State
  const [transferOfficer, setTransferOfficer] = useState<ChurchOfficer | null>(null);
  const [targetAssemblyId, setTargetAssemblyId] = useState<string>('');

  const displayedAssemblies = allAssemblies
    .filter((a) => (effectiveJurisdiction === 'local' ? a.id === effectiveAssemblyId : true))
    .filter((a) => {
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return (
        a.name.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.presidingElderName.toLowerCase().includes(q) ||
        a.secretaryName.toLowerCase().includes(q)
      );
    });

  const handleTransferOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferOfficer || !targetAssemblyId) return;

    const targetAssembly = allAssemblies.find((a) => a.id === targetAssemblyId);
    if (!targetAssembly) return;

    storageService.updateOfficer(transferOfficer.id, {
      localAssemblyId: targetAssembly.id,
      localAssemblyName: targetAssembly.name,
    });

    const updatedOfficers = storageService.getOfficers();
    setOfficers(updatedOfficers);
    setTransferOfficer(null);
  };

  // Get officers allocated to a specific assembly
  const getAssemblyOfficers = (assemblyId: string) => {
    return officers
      .filter((o) => o.localAssemblyId === assemblyId)
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Church className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Local Assemblies &amp; Officers Allocation</h2>
              <p className="text-xs text-slate-500">
                Directory of local assemblies in Buoho District with allocated church officers and station leadership
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Tab Switcher */}
          <div className="bg-slate-100 p-1 rounded-xl flex text-xs font-semibold">
            <button
              onClick={() => setActiveTab('cards')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'cards' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Assemblies Overview
            </button>
            <button
              onClick={() => setActiveTab('roster')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'roster' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Locals Officers Roster
            </button>
          </div>

          <div className="hidden sm:block text-xs text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-medium">
            District HQ: <strong>Buoho Central</strong>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by local assembly name, location or elder..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Showing <strong>{displayedAssemblies.length}</strong> Local {displayedAssemblies.length === 1 ? 'Assembly' : 'Assemblies'} • <strong>{officers.length}</strong> Total Allocated Officers
        </div>
      </div>

      {/* Main Content: Assemblies Cards or Comprehensive Allocation Table */}
      {activeTab === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedAssemblies.map((assembly) => {
            const assMembers = members.filter((m) => m.localAssemblyId === assembly.id).length;
            const allocatedOfficers = getAssemblyOfficers(assembly.id);
            const presiding = allocatedOfficers.find((o) => o.officerRole === 'Presiding Elder') ||
                              officers.find((o) => o.fullName.toLowerCase().includes(assembly.presidingElderName.toLowerCase()));

            // Role Breakdown
            const eldersCount = allocatedOfficers.filter((o) => o.officerRole === 'Elder').length;
            const deaconsCount = allocatedOfficers.filter((o) => o.officerRole === 'Deacon').length;
            const deaconessesCount = allocatedOfficers.filter((o) => o.officerRole === 'Deaconess').length;
            const pastorCount = allocatedOfficers.filter((o) => o.officerRole === 'Pastor' || o.officerRole === "Pastor's Wife").length;

            return (
              <div
                key={assembly.id}
                className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Top Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shadow-xs">
                      {assembly.code}
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                      Est. {assembly.establishedYear}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug group-hover:text-amber-800 transition-colors">
                    {assembly.name}
                  </h3>

                  <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{assembly.location}</span>
                  </div>

                  {/* Station Presiding Elder Highlight */}
                  <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
                    <PersonAvatar
                      photoUrl={presiding?.photoUrl}
                      name={assembly.presidingElderName}
                      role="Presiding Elder"
                      gender="Male"
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Station Presiding Elder</div>
                      <div className="font-bold text-slate-900 text-xs truncate">{assembly.presidingElderName}</div>
                      <div className="text-[11px] text-slate-500 font-mono truncate">{assembly.phone}</div>
                    </div>
                  </div>

                  {/* Officers Allocation Breakdown Pills */}
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                    {pastorCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        {pastorCount} Pastoral
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      1 Presiding
                    </span>
                    {eldersCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                        {eldersCount} {eldersCount === 1 ? 'Elder' : 'Elders'}
                      </span>
                    )}
                    {deaconsCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                        {deaconsCount} {deaconsCount === 1 ? 'Deacon' : 'Deacons'}
                      </span>
                    )}
                    {deaconessesCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                        {deaconessesCount} {deaconessesCount === 1 ? 'Deaconess' : 'Deaconesses'}
                      </span>
                    )}
                  </div>

                  {/* Key Metadata */}
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Local Secretary:</span>
                      <span className="text-slate-700 font-medium">{assembly.secretaryName}</span>
                    </div>
                  </div>
                </div>

                {/* Footer Count & View Officers CTA */}
                <div className="mt-5 pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="bg-amber-50/60 p-2 rounded-xl border border-amber-100">
                      <span className="text-amber-700 block text-[10px] font-bold uppercase">Allocated Officers</span>
                      <span className="text-base font-black text-slate-900">{allocatedOfficers.length}</span>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Members</span>
                      <span className="text-base font-black text-slate-900">{assMembers}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedAssembly(assembly)}
                    className="w-full py-2 px-3 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>View Allocated Officers ({allocatedOfficers.length})</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-auto" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Roster: All Locals Side-by-Side */
        <div className="space-y-6">
          {displayedAssemblies.map((assembly) => {
            const allocatedOfficers = getAssemblyOfficers(assembly.id);
            return (
              <div
                key={assembly.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden"
              >
                {/* Header */}
                <div className="p-4 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                      {assembly.code}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{assembly.name}</h3>
                      <p className="text-xs text-slate-500">
                        {assembly.location} • Presiding Elder: <strong>{assembly.presidingElderName}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-amber-100 text-amber-900 font-bold text-xs rounded-full">
                      {allocatedOfficers.length} Officers Allocated
                    </span>
                    <button
                      onClick={() => setSelectedAssembly(assembly)}
                      className="px-3 py-1 bg-slate-900 text-amber-400 text-xs font-bold rounded-lg cursor-pointer hover:bg-slate-800"
                    >
                      Manage Roster
                    </button>
                  </div>
                </div>

                {/* Allocated Officers Grid */}
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {allocatedOfficers.length === 0 ? (
                    <div className="col-span-full py-6 text-center text-slate-400 text-xs">
                      No officers currently allocated to this local assembly.
                    </div>
                  ) : (
                    allocatedOfficers.map((officer) => (
                      <div
                        key={officer.id}
                        className="p-3.5 rounded-xl border border-slate-200/80 hover:border-amber-400/80 hover:shadow-xs transition-all bg-white flex items-start gap-3"
                      >
                        <PersonAvatar
                          photoUrl={officer.photoUrl}
                          name={officer.fullName}
                          role={officer.officerRole}
                          gender={officer.gender}
                          size="md"
                        />
                        <div className="min-w-0 flex-1 text-xs">
                          <div className="font-bold text-slate-900 truncate">{officer.fullName}</div>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              {officer.officerRole}
                            </span>
                            <span className="text-[10px] text-emerald-700 font-medium">
                              {officer.status}
                            </span>
                          </div>
                          <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between">
                            <span className="font-mono">{officer.phone}</span>
                            <div className="flex gap-1.5">
                              {officer.phone && (
                                <a
                                  href={`tel:${officer.phone.replace(/\s+/g, '')}`}
                                  className="p-1 rounded bg-slate-100 text-slate-700 hover:bg-slate-200"
                                  title="Call Officer"
                                >
                                  <Phone className="w-3 h-3" />
                                </a>
                              )}
                              <button
                                onClick={() => {
                                  setTransferOfficer(officer);
                                  setTargetAssemblyId(officer.localAssemblyId);
                                }}
                                className="p-1 rounded bg-slate-100 text-slate-700 hover:bg-amber-100 hover:text-amber-900"
                                title="Reallocate Local Assembly"
                              >
                                <ArrowRightLeft className="w-3 h-3" />
                              </button>
                            </div>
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

      {/* Local Assembly Officer Detail Modal */}
      {selectedAssembly && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fadeIn"
          onClick={() => setSelectedAssembly(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-[#0B132B] to-[#1E293B] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-sm shrink-0">
                  {selectedAssembly.code}
                </div>
                <div>
                  <h3 className="font-bold text-white text-base leading-snug">{selectedAssembly.name}</h3>
                  <p className="text-xs text-amber-200/90 flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{selectedAssembly.location}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedAssembly(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Stats Bar */}
            <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Presiding Elder</span>
                  <span className="font-bold text-slate-800">{selectedAssembly.presidingElderName}</span>
                </div>
                <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Local Secretary</span>
                  <span className="font-bold text-slate-800">{selectedAssembly.secretaryName}</span>
                </div>
              </div>
              <span className="px-3 py-1 bg-amber-100 text-amber-900 font-bold rounded-full text-xs">
                {getAssemblyOfficers(selectedAssembly.id).length} Allocated Officers
              </span>
            </div>

            {/* Allocated Officers List (Scrollable) */}
            <div className="p-5 overflow-y-auto space-y-3 flex-1">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Official Church Officers Allocated to {selectedAssembly.name}
                </h4>
                <span className="text-[11px] text-slate-400">Alphabetical Order</span>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                {getAssemblyOfficers(selectedAssembly.id).map((officer) => (
                  <div key={officer.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <PersonAvatar
                        photoUrl={officer.photoUrl}
                        name={officer.fullName}
                        role={officer.officerRole}
                        gender={officer.gender}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 text-xs truncate flex items-center gap-1.5">
                          <span>{officer.fullName}</span>
                          {officer.officerRole === 'Presiding Elder' && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-800 text-[9px] font-bold border border-emerald-200">
                              Station Head
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            {officer.officerRole}
                          </span>
                          <span className="text-[10px] text-slate-400">Ordained: {officer.dateOrdained || '—'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {officer.phone && (
                        <>
                          <a
                            href={`tel:${officer.phone.replace(/\s+/g, '')}`}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 text-xs flex items-center gap-1 font-mono"
                            title="Call Phone"
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-500" />
                            <span className="hidden sm:inline text-[11px]">{officer.phone}</span>
                          </a>
                          <a
                            href={`https://wa.me/${officer.phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs"
                            title="WhatsApp Chat"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </a>
                        </>
                      )}

                      <button
                        onClick={() => {
                          setTransferOfficer(officer);
                          setTargetAssemblyId(officer.localAssemblyId);
                        }}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-amber-100 hover:text-amber-900 text-xs"
                        title="Reallocate / Transfer to Another Local"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setSelectedAssembly(null)}
                className="px-4 py-2 bg-slate-900 text-amber-400 font-bold rounded-xl text-xs hover:bg-slate-800 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transfer / Reallocate Local Assembly Modal */}
      {transferOfficer && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-60 animate-fadeIn"
          onClick={() => setTransferOfficer(null)}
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
                  <h3 className="text-base font-bold text-slate-900">Reallocate Officer to Local</h3>
                  <p className="text-xs text-slate-500">{transferOfficer.fullName}</p>
                </div>
              </div>
              <button
                onClick={() => setTransferOfficer(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1.5">
              <div className="text-slate-500">Current Local Assembly:</div>
              <div className="font-bold text-slate-900 text-sm">{transferOfficer.localAssemblyName}</div>
              <div className="text-amber-700 font-semibold">{transferOfficer.officerRole}</div>
            </div>

            <form onSubmit={handleTransferOfficer} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Select New Local Assembly
                </label>
                <select
                  value={targetAssemblyId}
                  onChange={(e) => setTargetAssemblyId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                >
                  {allAssemblies.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTransferOfficer(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs cursor-pointer shadow-xs"
                >
                  Save Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
