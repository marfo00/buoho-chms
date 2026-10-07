import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import {
  FileText,
  FileCheck2,
  HeartHandshake,
  Users,
  ShieldCheck,
  Church,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Send,
  PlusCircle,
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string) => void;
}

export const DistrictSecretariatDashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { currentUser } = useAuth();
  const members = storageService.getMembers();
  const officers = storageService.getOfficers();
  const assemblies = storageService.getAssemblies();
  const returns = storageService.getReturns();
  const welfareEvents = storageService.getWelfareEvents();

  const newConvertsCount = members.filter((m) => m.membershipStatus === 'New Convert').length;
  const transfersCount = members.filter((m) => m.membershipStatus.includes('Transfer')).length;

  return (
    <div className="space-y-6">
      {/* Secretariat Banner */}
      <div className="bg-gradient-to-r from-[#0B132B] via-[#101D42] to-[#0B132B] rounded-2xl p-6 md:p-8 text-white shadow-lg border border-slate-800 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-400 text-xs font-bold uppercase tracking-wider mb-3">
              <FileCheck2 className="w-3.5 h-3.5 text-amber-400" />
              District Administrative Secretariat &amp; Records Compilation
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              Secretariat Desk: {currentUser?.name}
            </h1>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-xl">
              Central clearinghouse for collecting, validating, organizing, and compiling district statistical returns and officer welfare records.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('welfare')}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md flex items-center gap-2 cursor-pointer"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>Smart Welfare Import</span>
            </button>
            <button
              onClick={() => onNavigate('reports')}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-colors border border-slate-700 flex items-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Generate New Return</span>
            </button>
          </div>
        </div>
      </div>

      {/* Secretariat Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Compiled Membership</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{members.length}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              From {assemblies.length} submitting locals
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">New Movement Records</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-emerald-700">{newConvertsCount + transfersCount}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              {newConvertsCount} Converts, {transfersCount} Transfers
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Officers Directory</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{officers.length}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              Ecclesiastical records active
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Official Returns</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{returns.length}</div>
            <div className="text-xs text-purple-700 font-semibold mt-1">
              Compiled &amp; downloadable
            </div>
          </div>
        </div>
      </div>

      {/* Two Columns: Local Return Compilation Status & Welfare Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Local Assemblies Return Submission Tracker */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Local Assemblies Submission Tracking</h3>
              <p className="text-xs text-slate-500">Monthly statistical return readiness by local assembly</p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
            >
              <span>View All Returns</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {assemblies.map((assembly) => {
              const assReturns = returns.filter((r) => r.localAssemblyId === assembly.id);
              const hasSubmitted = assReturns.length > 0;

              return (
                <div key={assembly.id} className="py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center font-bold text-xs">
                      {assembly.code}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{assembly.name}</div>
                      <div className="text-xs text-slate-500">
                        Local Secretary: <span className="font-medium text-slate-700">{assembly.secretaryName}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {hasSubmitted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Submitted</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Pending Submission</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Welfare Events Summary */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Officers Welfare Status</h3>
              <p className="text-xs text-slate-500">Reconciled WhatsApp contributions</p>
            </div>
            <button
              onClick={() => onNavigate('welfare')}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Open Hub
            </button>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto">
            {welfareEvents.map((evt) => (
              <div key={evt.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900">{evt.recipient}</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      evt.status === 'Verified' || evt.status === 'Locked'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {evt.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">{evt.title}</div>
                <div className="mt-2 flex items-center justify-between text-xs pt-2 border-t border-slate-200/60">
                  <span className="font-extrabold text-slate-900">
                    GH₵ {evt.calculatedTotal.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {evt.contributions.length} Contributors
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              onClick={() => onNavigate('welfare')}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>Paste New WhatsApp Contribution</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
