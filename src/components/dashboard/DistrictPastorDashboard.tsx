import React, { useEffect, useState } from 'react';
import { ClipboardPlus, MapPin, Users, Home, CalendarCheck } from 'lucide-react';
import { storageService } from '../../services/storageService';
import { useAuth } from '../../context/AuthContext';

export const DistrictPastorDashboard: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { currentUser } = useAuth();
  const [, setTick] = useState(0);

  useEffect(() => {
    const reload = () => setTick((t) => t + 1);
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const households = storageService.getHouseholds();
  const members = storageService.getMembers();
  const plans = storageService.getVisitationPlans();
  const followUps = storageService.getFollowUpTasks().filter((f) => f.status !== 'Completed');
  const attendance = storageService.getAttendance();

  return (
    <div className="space-y-5">
      <div className="bg-[#0B1B4F] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#F8C300]">District Pastoral Oversight</p>
          <h2 className="text-xl font-bold mt-1">Welcome, {currentUser?.name}</h2>
          <p className="text-xs text-slate-300 mt-1">Pastoral care, households, visitation follow-ups, and verified service reports.</p>
        </div>
        <button type="button" onClick={() => onNavigate('collection')} className="h-11 px-4 bg-[#F8C300] text-[#0B1B4F] font-bold text-xs rounded-xl inline-flex items-center gap-2 shrink-0 cursor-pointer">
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
          <div className="text-xs text-slate-500">Registered Members</div>
        </button>
        <button type="button" onClick={() => onNavigate('visitation')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <MapPin className="w-4 h-4 text-amber-600 mb-2" />
          <div className="text-2xl font-bold tabular-nums">{followUps.length}</div>
          <div className="text-xs text-slate-500">Open Follow-Ups ({plans.filter((p) => p.status === 'Planned').length} planned)</div>
        </button>
        <button type="button" onClick={() => onNavigate('attendance')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <CalendarCheck className="w-4 h-4 text-emerald-700 mb-2" />
          <div className="text-2xl font-bold tabular-nums">{attendance.length}</div>
          <div className="text-xs text-slate-500">Attendance Logs</div>
        </button>
      </div>
    </div>
  );
};
