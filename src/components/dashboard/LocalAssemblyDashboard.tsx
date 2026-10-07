import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import {
  Users,
  ShieldCheck,
  Church,
  CalendarCheck,
  UserPlus,
  Send,
  CheckCircle2,
  AlertCircle,
  Clock,
  MapPin,
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string) => void;
}

export const LocalAssemblyDashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { currentUser, effectiveAssemblyId, effectiveAssemblyName, effectiveRole } = useAuth();
  const currentAssemblyId = effectiveAssemblyId || 'loc-buoho-central';

  const assembly = storageService.getAssemblyById(currentAssemblyId) || storageService.getAssemblies()[0];
  const members = storageService.getMembers(currentAssemblyId);
  const officers = storageService.getOfficers(currentAssemblyId);
  const attendance = storageService.getAttendance(currentAssemblyId);
  const returns = storageService.getReturns(currentAssemblyId);

  const newConverts = members.filter((m) => m.membershipStatus === 'New Convert');
  const latestAttendance = attendance[0];

  const roleTitle = effectiveRole === 'local_presiding_elder' ? 'Presiding Elder' : 'Local Secretary';

  return (
    <div className="space-y-6">
      {/* Local Assembly Banner */}
      <div className="bg-gradient-to-r from-[#0B132B] via-[#101D42] to-[#0B132B] rounded-2xl p-6 md:p-8 text-white shadow-lg border border-slate-800 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/10 border border-emerald-400/30 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-3">
              <Church className="w-3.5 h-3.5" />
              <span>{assembly.name} — Local Presiding Elder Workspace</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              Welcome, {currentUser?.name}
            </h1>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-xl">
              Local assembly operations, service attendance recording, member care, and district returns submission for {assembly.name}.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('attendance')}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md flex items-center gap-2 cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4" />
              <span>Record Sunday Attendance</span>
            </button>
            <button
              onClick={() => onNavigate('reports')}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-colors border border-slate-700 flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4 text-emerald-400" />
              <span>Submit District Return</span>
            </button>
          </div>
        </div>
      </div>

      {/* Local Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Local Membership</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{members.length}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              Souls on roll in {assembly.name}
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
              Active follow-up and discipleship
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Local Officers</span>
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
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Last Divine Service</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">
              {latestAttendance ? latestAttendance.total : '—'}
            </div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              {latestAttendance ? `Recorded on ${latestAttendance.date}` : 'No attendance recorded yet'}
            </div>
          </div>
        </div>
      </div>

      {/* Assembly Details & Submission Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Assembly Profile */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Local Assembly Leadership &amp; Station</h3>
              <p className="text-xs text-slate-500">Authorized ecclesiastical officers for this assembly</p>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 mb-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Station Location:</span>
                <span className="font-semibold text-slate-800">{assembly.location}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Assembly Code:</span>
                <span className="font-semibold text-slate-800">{assembly.code}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Presiding Elder:</span>
                <span className="font-semibold text-slate-800">{assembly.presidingElderName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Local Secretary:</span>
                <span className="font-semibold text-slate-800">{assembly.secretaryName}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Recent Service Attendance</h4>
            <button
              onClick={() => onNavigate('attendance')}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 cursor-pointer"
            >
              Full Attendance Log &rarr;
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {attendance.slice(0, 3).map((rec) => (
              <div key={rec.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900">{rec.serviceType}</div>
                  <div className="text-slate-500 text-[11px]">{rec.date} • Recorded by {rec.recordedBy}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-slate-900 text-sm">{rec.total} Total</div>
                  <div className="text-[10px] text-slate-500">
                    {rec.adultMen}M / {rec.adultWomen}W / {rec.children}Ch
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* District Return Status for Local */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base mb-1">Monthly District Return</h3>
            <p className="text-xs text-slate-500 mb-4">Required transmission to District Secretariat</p>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 mb-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Current Period:</span>
                <strong className="text-slate-900">September 2026</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Return Status:</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                  SUBMITTED
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Reference:</span>
                <span className="font-mono text-slate-700">BHC-LOC-2026-09</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Your local return for September has been successfully compiled and sent to the Buoho District Secretariat for consolidation.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              onClick={() => onNavigate('reports')}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <Send className="w-4 h-4" />
              <span>Prepare Next Return</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
