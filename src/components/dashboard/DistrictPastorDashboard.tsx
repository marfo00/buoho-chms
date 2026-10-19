import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import {
  Users,
  ShieldCheck,
  Church,
  UserPlus,
  Heart,
  FileCheck2,
  CalendarCheck,
  ArrowRight,
  MapPin,
  Clock,
  Sparkles,
  HeartHandshake,
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string) => void;
}

export const DistrictPastorDashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { currentUser } = useAuth();
  const members = storageService.getMembers();
  const officers = storageService.getOfficers();
  const assemblies = storageService.getAssemblies();
  const returns = storageService.getReturns();
  const welfareEvents = storageService.getWelfareEvents();

  const newConverts = members.filter((m) => m.membershipStatus === 'New Convert');
  const transferredIn = members.filter((m) => m.membershipStatus === 'Transferred In');
  const followUpRequired = members.filter((m) => m.followUpNeeded);

  return (
    <div className="space-y-6">
      {/* Pastoral Oversight Banner */}
      <div className="bg-gradient-to-r from-[#0B132B] via-[#101D42] to-[#0B132B] rounded-2xl p-6 md:p-8 text-white shadow-lg border border-slate-800 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-400 text-xs font-bold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              District Pastoral Oversight &amp; Shepherding
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              Grace &amp; Peace, {currentUser?.name}
            </h1>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-xl">
              Spiritual leadership, membership shepherding, and supervisory oversight across all {assemblies.length} local assemblies in Buoho District.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('welfare')}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl text-xs transition-all shadow-md flex items-center gap-2 cursor-pointer ring-2 ring-amber-400/40 active:scale-98"
            >
              <HeartHandshake className="w-4 h-4 text-slate-950" />
              <span>Officers Welfare ({welfareEvents.length})</span>
            </button>
            <button
              onClick={() => onNavigate('new_members')}
              className="px-4 py-2.5 bg-slate-800/90 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-colors border border-slate-700 flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-amber-400" />
              <span>New Converts ({newConverts.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Officers Welfare Quick Banner for Pastor */}
      {welfareEvents.length > 0 && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-amber-300/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-amber-50/60 via-white to-amber-50/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shrink-0 shadow-xs">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">Active Officers Welfare Ledger</h3>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                  WhatsApp Engine Ready
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Latest: <strong>{welfareEvents[0]?.title}</strong> — GH₵ {welfareEvents[0]?.calculatedTotal?.toLocaleString()} ({welfareEvents[0]?.contributions?.length} officer contributions reconciled)
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('welfare')}
            className="px-3.5 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <span>Open Welfare Module</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Pastoral Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">District Flock</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{members.length}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              Active registered souls
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">New Converts</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <UserPlus className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-emerald-700">{newConverts.length}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              Awaiting water baptism &amp; foundation
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Church Presbytery</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{officers.length}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              Elders, Deacons &amp; Deaconesses
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Follow-Up Required</span>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
              <Heart className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-rose-700">{followUpRequired.length}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              Souls flagged for pastoral visit
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Section: Local Assemblies Status & Souls Needing Shepherding */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Local Assemblies Pastoral Oversight */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Local Assemblies Pastoral Summary</h3>
              <p className="text-xs text-slate-500">Presiding elders and officer counts under your supervision</p>
            </div>
            <button
              onClick={() => onNavigate('locals')}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
            >
              <span>View All Locals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {assemblies.map((assembly) => {
              const assOfficers = officers.filter((o) => o.localAssemblyId === assembly.id);
              const assMembers = members.filter((m) => m.localAssemblyId === assembly.id);
              const assConverts = assMembers.filter((m) => m.membershipStatus === 'New Convert').length;

              return (
                <div key={assembly.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      <Church className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{assembly.name}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{assembly.location}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        Presiding Elder: <strong className="text-slate-800">{assembly.presidingElderName}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-left sm:text-right self-end sm:self-center">
                    <div className="bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                      <div className="text-xs font-bold text-slate-900">{assOfficers.length} Officers</div>
                      <div className="text-[10px] text-slate-500">{assMembers.length} Members</div>
                    </div>
                    {assConverts > 0 && (
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-full border border-emerald-200">
                        +{assConverts} Converts
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Souls Needing Pastoral Care */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Pastoral Care Follow-Up</h3>
              <p className="text-xs text-slate-500">Souls flagged for prayer or visitation</p>
            </div>
            <button
              onClick={() => onNavigate('members')}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              All Members
            </button>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto">
            {followUpRequired.map((member) => (
              <div key={member.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900 text-sm">{member.fullName}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                    {member.membershipStatus}
                  </span>
                </div>
                <div className="text-slate-500 text-[11px] mb-2">{member.localAssemblyName} • {member.phone}</div>
                {member.pastoralNotes && (
                  <p className="text-slate-700 bg-white p-2 rounded-lg border border-slate-200/60 italic text-[11px] leading-relaxed">
                    "{member.pastoralNotes}"
                  </p>
                )}
                <div className="mt-2 text-[10px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Last visited: {member.lastVisited || 'Not recorded'}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              onClick={() => onNavigate('reports')}
              className="w-full py-2.5 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Review Submitted District Returns</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
