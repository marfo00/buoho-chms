import React, { useEffect, useState } from 'react';
import { CalendarCheck, ClipboardPlus, Home, ShieldCheck, Users } from 'lucide-react';
import { storageService } from '../../services/storageService';
import { useAuth } from '../../context/AuthContext';

export const LocalAssemblyDashboard: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { currentUser, effectiveAssemblyId, effectiveAssemblyName } = useAuth();
  const [, setTick] = useState(0);

  useEffect(() => {
    const reload = () => setTick((t) => t + 1);
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const households = storageService.getHouseholds().filter((h) => !effectiveAssemblyId || h.localAssemblyId === effectiveAssemblyId);
  const members = storageService.getMembers().filter((m) => !effectiveAssemblyId || m.localAssemblyId === effectiveAssemblyId);
  const officers = storageService.getOfficers().filter((o) => (!effectiveAssemblyId || o.localAssemblyId === effectiveAssemblyId) && o.status !== 'Archived');
  const attendance = storageService.getAttendance().filter((a) => !effectiveAssemblyId || a.localAssemblyId === effectiveAssemblyId);
  const latestAtt = attendance[0];

  return (
    <div className="space-y-5">
      <div className="bg-[#0B1B4F] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#F8C300]">Local Assembly Workspace</p>
          <h2 className="text-xl font-bold mt-1">{effectiveAssemblyName || 'Local Assembly'}</h2>
          <p className="text-xs text-slate-300 mt-1">Signed in as {currentUser?.name} &middot; Scoped strictly to your local assembly.</p>
        </div>
        <button type="button" onClick={() => onNavigate('collection')} className="h-11 px-5 bg-[#F8C300] text-[#0B1B4F] font-bold text-xs rounded-xl inline-flex items-center gap-2 shrink-0 cursor-pointer">
          <ClipboardPlus className="w-4 h-4" /> Register Household
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button type="button" onClick={() => onNavigate('households')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <Home className="w-4 h-4 text-[#12307D] mb-2" />
          <div className="text-2xl font-bold tabular-nums">{households.length}</div>
          <div className="text-xs text-slate-500">Households</div>
        </button>
        <button type="button" onClick={() => onNavigate('members')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <Users className="w-4 h-4 text-[#12307D] mb-2" />
          <div className="text-2xl font-bold tabular-nums">{members.length}</div>
          <div className="text-xs text-slate-500">Members</div>
        </button>
        <button type="button" onClick={() => onNavigate('officers')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <ShieldCheck className="w-4 h-4 text-[#12307D] mb-2" />
          <div className="text-2xl font-bold tabular-nums">{officers.length}</div>
          <div className="text-xs text-slate-500">Assembly Officers</div>
        </button>
        <button type="button" onClick={() => onNavigate('attendance')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <CalendarCheck className="w-4 h-4 text-emerald-700 mb-2" />
          <div className="text-2xl font-bold tabular-nums">{latestAtt ? latestAtt.total : 0}</div>
          <div className="text-xs text-slate-500">Latest Service Total</div>
        </button>
      </div>

      {latestAtt && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Latest Attendance Breakdown — {latestAtt.serviceType} ({latestAtt.date})
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 text-center text-xs">
            <div><div className="text-lg font-bold tabular-nums">{latestAtt.adultMen}</div><div className="text-slate-500">Men</div></div>
            <div><div className="text-lg font-bold tabular-nums">{latestAtt.adultWomen}</div><div className="text-slate-500">Women</div></div>
            <div><div className="text-lg font-bold tabular-nums">{latestAtt.youth}</div><div className="text-slate-500">Youth</div></div>
            <div><div className="text-lg font-bold tabular-nums">{latestAtt.children}</div><div className="text-slate-500">Children</div></div>
            <div><div className="text-lg font-bold tabular-nums">{latestAtt.visitors || 0}</div><div className="text-slate-500">Visitors</div></div>
            <div><div className="text-lg font-bold tabular-nums text-[#12307D]">{latestAtt.total}</div><div className="text-slate-500">Total</div></div>
          </div>
        </div>
      )}
    </div>
  );
};
