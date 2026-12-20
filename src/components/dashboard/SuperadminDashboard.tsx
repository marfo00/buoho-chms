import React, { useEffect, useState } from 'react';
import { ClipboardPlus, AlertTriangle, Home, Users, ShieldCheck, Building2, UserCog, ArrowRight } from 'lucide-react';
import { storageService } from '../../services/storageService';
import { useAuth } from '../../context/AuthContext';

export const SuperadminDashboard: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { currentUser } = useAuth();
  const [, setTick] = useState(0);

  useEffect(() => {
    const reload = () => setTick((t) => t + 1);
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const assemblies = storageService.getAssemblies();
  const officers = storageService.getOfficers();
  const flaggedOfficers = officers.filter((o) => o.verificationIssues && o.verificationIssues.length > 0).length;
  const households = storageService.getHouseholds();
  const members = storageService.getMembers();
  const returns = storageService.getReturns();
  const settings = storageService.getSettings();

  return (
    <div className="space-y-5">
      <div className="bg-[#0B1B4F] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#F8C300]">
            {settings.districtName} &middot; Superadmin
          </p>
          <h2 className="text-xl sm:text-2xl font-bold mt-1">Welcome, {currentUser?.name}</h2>
          <p className="text-xs text-slate-300 mt-1">All figures below are computed live from stored system records.</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('collection')}
          className="h-11 px-5 bg-[#F8C300] hover:bg-[#E0B000] text-[#0B1B4F] font-bold text-xs rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ClipboardPlus className="w-4 h-4" /> Start House-to-House Collection
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Local Assemblies', value: assemblies.length, icon: Building2, tab: 'locals' },
          { label: 'Recorded Households', value: households.length, icon: Home, tab: 'households' },
          { label: 'Recorded Members', value: members.length, icon: Users, tab: 'members' },
          { label: 'Imported Officers', value: officers.length, icon: ShieldCheck, tab: 'officers' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.tab)}
              className="bg-white border border-slate-200 hover:border-[#12307D] rounded-2xl p-5 text-left transition-colors cursor-pointer"
            >
              <Icon className="w-4 h-4 text-[#12307D] mb-2" />
              <div className="text-2xl font-bold text-slate-900 tabular-nums">{kpi.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{kpi.label}</div>
            </button>
          );
        })}
      </div>

      {flaggedOfficers > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>{flaggedOfficers} officer record(s)</strong> require data verification (malformed phone formats, suspect role/gender labels, or missing verified contacts).
            </span>
          </div>
          <button type="button" onClick={() => onNavigate('officers')} className="font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer">
            Review now <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">Quick Administrative Actions</h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button type="button" onClick={() => onNavigate('users')} className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-left font-semibold text-slate-800 inline-flex items-center gap-2 cursor-pointer">
              <UserCog className="w-4 h-4 text-[#12307D]" /> User Accounts
            </button>
            <button type="button" onClick={() => onNavigate('settings')} className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-left font-semibold text-slate-800 cursor-pointer">
              Settings &amp; Backup
            </button>
            <button type="button" onClick={() => onNavigate('visitation')} className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-left font-semibold text-slate-800 cursor-pointer">
              Visitation (DVMS)
            </button>
            <button type="button" onClick={() => onNavigate('finance')} className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-left font-semibold text-slate-800 cursor-pointer">
              Finance &amp; Tithe
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-slate-900">Returns Pipeline</h3>
          <div className="grid grid-cols-3 gap-3 mt-3 text-center">
            <div>
              <div className="text-xl font-bold tabular-nums">{returns.filter((r) => r.status === 'Draft').length}</div>
              <div className="text-[11px] text-slate-500">Draft</div>
            </div>
            <div>
              <div className="text-xl font-bold tabular-nums text-[#12307D]">{returns.filter((r) => r.status === 'Submitted').length}</div>
              <div className="text-[11px] text-slate-500">Submitted</div>
            </div>
            <div>
              <div className="text-xl font-bold tabular-nums text-emerald-700">{returns.filter((r) => r.status === 'Approved').length}</div>
              <div className="text-[11px] text-slate-500">Approved</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
