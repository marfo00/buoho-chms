import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { AttendanceRecord, ServiceType } from '../../types/chms';
import {
  CalendarCheck,
  Plus,
  CheckCircle2,
  Users,
  Search,
  Filter,
  Church,
  Calendar,
  X,
} from 'lucide-react';

export const AttendanceAdminView: React.FC = () => {
  const { currentUser, effectiveJurisdiction, effectiveAssemblyId, hasPermission } = useAuth();
  const assemblies = storageService.getAssemblies();
  const initialRecords = storageService.getAttendance(
    effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined
  );

  const [records, setRecords] = useState<AttendanceRecord[]>(initialRecords);
  const [searchTerm, setSearchTerm] = useState('');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [assemblyFilter, setAssemblyFilter] = useState('ALL');

  // New Record Modal
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [serviceType, setServiceType] = useState<ServiceType>('Sunday Divine Service');
  const [recordDate, setRecordDate] = useState('2026-10-04');
  const [assemblyId, setAssemblyId] = useState(
    effectiveJurisdiction === 'local' && effectiveAssemblyId
      ? effectiveAssemblyId
      : assemblies[0]?.id || ''
  );
  const [adultMen, setAdultMen] = useState(90);
  const [adultWomen, setAdultWomen] = useState(140);
  const [youth, setYouth] = useState(65);
  const [children, setChildren] = useState(45);

  const canRecord = hasPermission('attendance.record');
  const canVerify = hasPermission('attendance.verify');

  const filtered = records.filter((r) => {
    if (searchTerm && !r.localAssemblyName.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (serviceFilter !== 'ALL' && r.serviceType !== serviceFilter) return false;
    if (assemblyFilter !== 'ALL' && r.localAssemblyId !== assemblyFilter) return false;
    return true;
  });

  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const ass = assemblies.find((a) => a.id === assemblyId) || assemblies[0];
    const total = Number(adultMen) + Number(adultWomen) + Number(youth) + Number(children);

    storageService.addAttendance(
      {
        serviceType,
        date: recordDate,
        localAssemblyId: ass.id,
        localAssemblyName: ass.name,
        adultMen: Number(adultMen),
        adultWomen: Number(adultWomen),
        youth: Number(youth),
        children: Number(children),
        total,
        verified: true,
        recordedBy: currentUser?.name || 'Local Recorder',
      },
      currentUser || undefined
    );

    setRecords(storageService.getAttendance(effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined));
    setIsRecordModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-50 text-purple-700">
              <CalendarCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Service Attendance Administration</h2>
              <p className="text-xs text-slate-500">
                Audited Sunday Divine Service, Midweek Teaching &amp; Revival attendance statistics
              </p>
            </div>
          </div>
        </div>

        {canRecord && (
          <button
            onClick={() => setIsRecordModalOpen(true)}
            className="px-4 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center gap-2 cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Record Service Attendance</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by local assembly..."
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
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none"
          >
            <option value="ALL">All Service Types</option>
            <option value="Sunday Divine Service">Sunday Divine Service</option>
            <option value="Midweek Teaching">Midweek Teaching</option>
            <option value="Prayer & Fasting">Prayer & Fasting</option>
            <option value="Bible Study / Cell">Bible Study / Cell</option>
            <option value="Communion">Communion</option>
            <option value="Special Revival">Special Revival</option>
          </select>
        </div>
      </div>

      {/* Attendance Table & Mobile Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Mobile Attendance Cards (sm:hidden) */}
        <div className="block sm:hidden divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No service attendance records found matching filters.
            </div>
          ) : (
            filtered.map((r) => (
              <div key={r.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm leading-tight">{r.serviceType}</h4>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{r.date}</span>
                      <span>•</span>
                      <span className="font-medium text-slate-700">{r.localAssemblyName}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Total</span>
                    <span className="font-mono font-black text-base text-slate-900">{r.total}</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-center text-xs pt-1">
                  <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Men</span>
                    <span className="font-mono font-bold text-slate-800">{r.adultMen}</span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Women</span>
                    <span className="font-mono font-bold text-slate-800">{r.adultWomen}</span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Youth</span>
                    <span className="font-mono font-bold text-slate-800">{r.youth}</span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Children</span>
                    <span className="font-mono font-bold text-slate-800">{r.children}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                  <span className="text-slate-400">Recorded by: {r.recordedBy}</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Verified</span>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View (hidden sm:block) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-5 py-3.5">Service Type &amp; Date</th>
                <th className="px-5 py-3.5">Local Assembly</th>
                <th className="px-5 py-3.5 text-center">Men</th>
                <th className="px-5 py-3.5 text-center">Women</th>
                <th className="px-5 py-3.5 text-center">Youth</th>
                <th className="px-5 py-3.5 text-center">Children</th>
                <th className="px-5 py-3.5 text-right font-bold text-slate-900">Total Count</th>
                <th className="px-5 py-3.5 text-right">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-bold text-slate-900 text-sm">{r.serviceType}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{r.date}</span>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-800">{r.localAssemblyName}</div>
                    <div className="text-[10px] text-slate-400">By {r.recordedBy}</div>
                  </td>

                  <td className="px-5 py-4 text-center font-mono">{r.adultMen}</td>
                  <td className="px-5 py-4 text-center font-mono">{r.adultWomen}</td>
                  <td className="px-5 py-4 text-center font-mono">{r.youth}</td>
                  <td className="px-5 py-4 text-center font-mono">{r.children}</td>

                  <td className="px-5 py-4 text-right font-mono font-extrabold text-slate-900 text-sm">
                    {r.total}
                  </td>

                  <td className="px-5 py-4 text-right">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Attendance Modal */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Record Service Attendance</h3>
                <p className="text-xs text-slate-500">Enter demographic breakdown for worship service</p>
              </div>
              <button
                onClick={() => setIsRecordModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAttendance} className="py-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Service Type</label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value as ServiceType)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                >
                  <option value="Sunday Divine Service">Sunday Divine Service</option>
                  <option value="Midweek Teaching">Midweek Teaching</option>
                  <option value="Prayer & Fasting">Prayer & Fasting</option>
                  <option value="Bible Study / Cell">Bible Study / Cell</option>
                  <option value="Communion">Communion</option>
                  <option value="Special Revival">Special Revival</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={recordDate}
                    onChange={(e) => setRecordDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Local Assembly</label>
                  <select
                    value={assemblyId}
                    onChange={(e) => setAssemblyId(e.target.value)}
                    disabled={effectiveJurisdiction === 'local'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    {assemblies.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Adult Men</label>
                  <input
                    type="number"
                    min="0"
                    value={adultMen}
                    onChange={(e) => setAdultMen(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Adult Women</label>
                  <input
                    type="number"
                    min="0"
                    value={adultWomen}
                    onChange={(e) => setAdultWomen(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Youth</label>
                  <input
                    type="number"
                    min="0"
                    value={youth}
                    onChange={(e) => setYouth(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Children</label>
                  <input
                    type="number"
                    min="0"
                    value={children}
                    onChange={(e) => setChildren(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-100 rounded-xl flex items-center justify-between font-bold">
                <span>Calculated Total:</span>
                <span className="text-base font-black text-slate-900 font-mono">
                  {Number(adultMen) + Number(adultWomen) + Number(youth) + Number(children)}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
