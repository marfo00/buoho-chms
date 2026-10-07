import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import {
  Users,
  ShieldCheck,
  Church,
  CalendarCheck,
  UserCog,
  HeartHandshake,
  FileText,
  History,
  TrendingUp,
  ArrowUpRight,
  Eye,
  CheckCircle2,
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string) => void;
}

export const SuperadminDashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { currentUser, switchPerspective } = useAuth();
  const members = storageService.getMembers();
  const officers = storageService.getOfficers();
  const assemblies = storageService.getAssemblies();
  const users = storageService.getUsers();
  const returns = storageService.getReturns();
  const auditLogs = storageService.getAuditLogs().slice(0, 5);

  const newConverts = members.filter((m) => m.membershipStatus === 'New Convert').length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#0B132B] via-[#101D42] to-[#0B132B] rounded-2xl p-6 md:p-8 text-white shadow-lg border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-amber-500/10 blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-400 text-xs font-bold uppercase tracking-wider mb-3">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              Superadmin Executive Console
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              Welcome, {currentUser?.name}
            </h1>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-xl">
              System-wide administrative control, security governance, and multi-assembly oversight across Buoho District.
            </p>
          </div>

          {/* Perspective quick switcher */}
          <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-700/80 shrink-0">
            <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5 mb-2">
              <Eye className="w-3.5 h-3.5" />
              <span>Simulate Role Perspective</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => switchPerspective('district_pastor')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-all cursor-pointer"
              >
                District Pastor
              </button>
              <button
                onClick={() => switchPerspective('district_clerk')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-all cursor-pointer"
              >
                Secretariat
              </button>
              <button
                onClick={() => switchPerspective('local_presiding_elder', 'loc-buoho-central')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-all cursor-pointer"
              >
                Local Assembly
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* System Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Members</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{members.length}</div>
            <div className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mt-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+{newConverts} new converts recorded</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Church Officers</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{officers.length}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              Across {assemblies.length} local assemblies
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Local Assemblies</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Church className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{assemblies.length}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              Buoho District Headquarters
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">System Users (IT)</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <UserCog className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{users.length}</div>
            <div className="text-xs text-purple-700 font-semibold mt-1">
              Active login credentials
            </div>
          </div>
        </div>
      </div>

      {/* Assembly Breakdown & Audit Logs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Assembly Status Card */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Local Assembly Distribution</h3>
              <p className="text-xs text-slate-500">Summary counts of members and certified officers</p>
            </div>
            <button
              onClick={() => onNavigate('locals')}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
            >
              <span>Manage Locals</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {assemblies.map((assembly) => {
              const assOfficers = officers.filter((o) => o.localAssemblyId === assembly.id).length;
              const assMembers = members.filter((m) => m.localAssemblyId === assembly.id).length;
              return (
                <div key={assembly.id} className="py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                      {assembly.code.split('-')[0]}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{assembly.name}</div>
                      <div className="text-xs text-slate-500">
                        Presiding: <span className="font-medium text-slate-700">{assembly.presidingElderName}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 text-right">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">{assOfficers}</div>
                      <div className="text-[11px] text-slate-500">Officers</div>
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">{assMembers}</div>
                      <div className="text-[11px] text-slate-500">Members</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Security & Audit Feed */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Audit Trail</h3>
              <p className="text-xs text-slate-500">Recent administrative operations</p>
            </div>
            <button
              onClick={() => onNavigate('audit')}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>Full Log</span>
            </button>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                  <span className="font-bold text-slate-800">{log.userName}</span>
                  <span>{log.timestamp.split(' ')[1] || log.timestamp}</span>
                </div>
                <p className="text-slate-700 leading-snug">{log.details}</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white border border-slate-200 text-slate-600">
                    {log.module}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              onClick={() => onNavigate('users')}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserCog className="w-4 h-4" />
              <span>Manage User Accounts &amp; Permissions</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
