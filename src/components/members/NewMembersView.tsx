import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { AgeClass, Member, MembershipStatus } from '../../types/chms';
import { PersonAvatar } from '../common/PersonAvatar';
import {
  UserPlus,
  ArrowRightLeft,
  Users,
  Search,
  Filter,
  Church,
  Calendar,
  Sparkles,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle,
} from 'lucide-react';

export const NewMembersView: React.FC = () => {
  const { effectiveJurisdiction, effectiveAssemblyId } = useAuth();
  const assemblies = storageService.getAssemblies();
  const allMembers = storageService.getMembers(
    effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined
  );

  // New Members & Movements: New Convert, Transferred In, Transferred Out
  const movementMembers = allMembers.filter(
    (m) => m.membershipStatus !== 'Full Member'
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [movementFilter, setMovementFilter] = useState<'ALL' | MembershipStatus>('ALL');
  const [assemblyFilter, setAssemblyFilter] = useState('ALL');
  const [ageClassFilter, setAgeClassFilter] = useState<'ALL' | AgeClass>('ALL');

  // Summary Metrics Breakdown
  const totalNewConverts = movementMembers.filter((m) => m.membershipStatus === 'New Convert').length;
  const totalTransferredIn = movementMembers.filter((m) => m.membershipStatus === 'Transferred In').length;
  const totalTransferredOut = movementMembers.filter((m) => m.membershipStatus === 'Transferred Out').length;

  const totalAdults = movementMembers.filter((m) => m.ageClass === 'Adult').length;
  const totalTeens = movementMembers.filter((m) => m.ageClass === 'Teen').length;
  const totalChildren = movementMembers.filter((m) => m.ageClass === 'Child').length;

  // Filtered rows
  const filtered = movementMembers.filter((m) => {
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = m.fullName.toLowerCase().includes(q);
      const matchPhone = m.phone.toLowerCase().includes(q);
      const matchAssembly = m.localAssemblyName.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchAssembly) return false;
    }
    if (movementFilter !== 'ALL' && m.membershipStatus !== movementFilter) return false;
    if (assemblyFilter !== 'ALL' && m.localAssemblyId !== assemblyFilter) return false;
    if (ageClassFilter !== 'ALL' && m.ageClass !== ageClassFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <UserPlus className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">New Members &amp; Membership Movement</h2>
              <p className="text-xs text-slate-500">
                District-wide tracking of New Converts, Inbound Transfers, Outbound Transfers, and Age Demographics
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Movement & Demographics Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> New Converts
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalNewConverts}</div>
          <div className="text-[10px] text-slate-500">Harvest Souls</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1">
            <ArrowDownLeft className="w-3 h-3" /> Transferred In
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalTransferredIn}</div>
          <div className="text-[10px] text-slate-500">Commendation Received</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3" /> Transferred Out
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalTransferredOut}</div>
          <div className="text-[10px] text-slate-500">Letters Issued</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1">
            <Users className="w-3 h-3" /> Adults
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalAdults}</div>
          <div className="text-[10px] text-slate-500">Age 20+</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-purple-700 flex items-center gap-1">
            <Users className="w-3 h-3" /> Teens
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalTeens}</div>
          <div className="text-[10px] text-slate-500">Youth &amp; Students</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1">
            <Users className="w-3 h-3" /> Children
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalChildren}</div>
          <div className="text-[10px] text-slate-500">Dedicated / Sunday School</div>
        </div>
      </div>

      {/* Local Assembly Breakdown Grid (for District Pastor & Clerk) */}
      {effectiveJurisdiction !== 'local' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">New Souls Distribution by Local Assembly</h3>
            <span className="text-xs text-slate-500">Click a local to filter list below</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {assemblies.map((ass) => {
              const assMovements = movementMembers.filter((m) => m.localAssemblyId === ass.id);
              const converts = assMovements.filter((m) => m.membershipStatus === 'New Convert').length;
              const transfers = assMovements.filter((m) => m.membershipStatus.includes('Transfer')).length;
              const isSelected = assemblyFilter === ass.id;

              return (
                <button
                  key={ass.id}
                  onClick={() => setAssemblyFilter(isSelected ? 'ALL' : ass.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-400/20'
                      : 'bg-slate-50/70 border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-800 truncate">{ass.name.replace(' Assembly', '')}</div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-emerald-700 font-bold">+{converts} Converts</span>
                    <span className="text-slate-500 font-medium">{transfers} Transf.</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter controls */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search new member by name, phone or address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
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
            value={movementFilter}
            onChange={(e) => setMovementFilter(e.target.value as any)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none"
          >
            <option value="ALL">All Movement Types</option>
            <option value="New Convert">New Convert</option>
            <option value="Transferred In">Transferred In</option>
            <option value="Transferred Out">Transferred Out</option>
          </select>

          <select
            value={ageClassFilter}
            onChange={(e) => setAgeClassFilter(e.target.value as any)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none"
          >
            <option value="ALL">All Age Classes</option>
            <option value="Adult">Adult</option>
            <option value="Teen">Teen</option>
            <option value="Child">Child</option>
          </select>
        </div>
      </div>

      {/* Movement Members Table & Mobile Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Mobile Movement Cards (sm:hidden) */}
        <div className="block sm:hidden divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No new converts or transfers match current filters.
            </div>
          ) : (
            filtered.map((m) => (
              <div key={m.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <PersonAvatar
                      photoUrl={m.photoUrl}
                      name={m.fullName}
                      gender={m.gender}
                      size="md"
                    />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm leading-tight">{m.fullName}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {m.localAssemblyName} • {m.gender}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      m.membershipStatus === 'New Convert'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : m.membershipStatus === 'Transferred In'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {m.membershipStatus === 'New Convert' && <Sparkles className="w-3 h-3" />}
                    {m.membershipStatus === 'Transferred In' && <ArrowDownLeft className="w-3 h-3" />}
                    {m.membershipStatus === 'Transferred Out' && <ArrowUpRight className="w-3 h-3" />}
                    <span>{m.membershipStatus}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                      {m.ageClass}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Rec: {m.dateJoined}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-600">
                    {m.phone || 'No phone'}
                  </span>
                </div>

                {m.pastoralNotes && (
                  <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg italic border border-slate-100">
                    "{m.pastoralNotes}"
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View (hidden sm:block) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-5 py-3.5">Member Name</th>
                <th className="px-5 py-3.5">Local Assembly</th>
                <th className="px-5 py-3.5">Movement Category</th>
                <th className="px-5 py-3.5">Age Class</th>
                <th className="px-5 py-3.5">Date Recorded</th>
                <th className="px-5 py-3.5">Pastoral Remarks / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    No new converts or transfers match current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <PersonAvatar
                          photoUrl={m.photoUrl}
                          name={m.fullName}
                          gender={m.gender}
                          size="md"
                        />
                        <div>
                          <div className="font-bold text-slate-900 text-sm leading-tight">{m.fullName}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{m.gender} • {m.phone || 'No phone'}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-800">{m.localAssemblyName}</div>
                      <div className="text-[11px] text-slate-500">{m.address}</div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                          m.membershipStatus === 'New Convert'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : m.membershipStatus === 'Transferred In'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {m.membershipStatus === 'New Convert' && <Sparkles className="w-3.5 h-3.5" />}
                        {m.membershipStatus === 'Transferred In' && <ArrowDownLeft className="w-3.5 h-3.5" />}
                        {m.membershipStatus === 'Transferred Out' && <ArrowUpRight className="w-3.5 h-3.5" />}
                        <span>{m.membershipStatus}</span>
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-700 font-semibold rounded-lg text-[11px]">
                        {m.ageClass}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-600 font-medium">
                      {m.dateJoined}
                    </td>

                    <td className="px-5 py-4 max-w-xs text-slate-600 italic">
                      {m.pastoralNotes || 'Registered in official district census'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
