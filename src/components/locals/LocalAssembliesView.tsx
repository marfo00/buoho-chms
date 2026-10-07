import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { LocalAssembly } from '../../types/chms';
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
} from 'lucide-react';

export const LocalAssembliesView: React.FC = () => {
  const { effectiveJurisdiction, effectiveAssemblyId } = useAuth();
  const allAssemblies = storageService.getAssemblies();
  const members = storageService.getMembers();
  const officers = storageService.getOfficers();

  const [searchTerm, setSearchTerm] = useState('');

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
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Local Assemblies of Buoho District</h2>
              <p className="text-xs text-slate-500">
                Administrative directory of established local churches, station elders, and secretariats
              </p>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-medium">
          District Headquarters: <strong>Buoho Central</strong>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by local assembly name, location or elder..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>
      </div>

      {/* Assemblies Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayedAssemblies.map((assembly) => {
          const assMembers = members.filter((m) => m.localAssemblyId === assembly.id).length;
          const assOfficers = officers.filter((o) => o.localAssemblyId === assembly.id).length;

          return (
            <div
              key={assembly.id}
              className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs">
                    {assembly.code}
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                    Est. {assembly.establishedYear}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 leading-snug">{assembly.name}</h3>

                <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{assembly.location}</span>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Presiding Elder:</span>
                    <strong className="text-slate-800">{assembly.presidingElderName}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Local Secretary:</span>
                    <span className="text-slate-700 font-medium">{assembly.secretaryName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Contact Telephone:</span>
                    <span className="text-slate-700 font-mono text-[11px]">{assembly.phone}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-center text-xs">
                <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Officers</span>
                  <span className="text-base font-black text-slate-900">{assOfficers}</span>
                </div>
                <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Members</span>
                  <span className="text-base font-black text-slate-900">{assMembers}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
