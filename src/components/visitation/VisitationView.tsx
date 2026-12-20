import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Crosshair, Download, MapPin, Plus, ClipboardList } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { generateVisitationReportPdf } from '../../services/pdfGenerator';
import {
  FollowUpTask,
  GpsLocation,
  VisitationPlan,
  VisitationPurpose,
  VisitationRecord,
} from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

const PURPOSES: VisitationPurpose[] = [
  'New Convert Follow-Up',
  'Member Care',
  'Absentee Check-In',
  'Hospital / Sick Visit',
  'Bereavement / Comfort',
  'Family Counseling',
  'House-to-House Census',
  'Leadership Visit',
  'Other',
];

export const VisitationView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, hasPermission } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<'plans' | 'records' | 'followups'>('plans');
  const [plans, setPlans] = useState<VisitationPlan[]>(() => storageService.getVisitationPlans());
  const [records, setRecords] = useState<VisitationRecord[]>(() => storageService.getVisitationRecords());
  const [tasks, setTasks] = useState<FollowUpTask[]>(() => storageService.getFollowUpTasks());
  const [planOpen, setPlanOpen] = useState(false);
  const [executePlan, setExecutePlan] = useState<VisitationPlan | null>(null);
  const [directRecordOpen, setDirectRecordOpen] = useState(false);

  const assemblies = storageService.getAssemblies();
  const households = storageService.getHouseholds();
  const members = storageService.getMembers();

  const [planForm, setPlanForm] = useState({
    title: '',
    purpose: 'Member Care' as VisitationPurpose,
    localAssemblyId: effectiveAssemblyId || assemblies[0]?.id || 'loc-buoho-central',
    householdId: '',
    scheduledDate: new Date().toISOString().slice(0, 10),
    leadOfficerName: currentUser?.name || '',
    assignedTeamText: '',
    priority: 'Normal' as VisitationPlan['priority'],
    notes: '',
  });

  const [execForm, setExecForm] = useState<{
    summary: string;
    prayerRequests: string;
    followUpRequired: boolean;
    nextVisitDate: string;
    followUpTitle: string;
    gps?: GpsLocation;
  }>({
    summary: '',
    prayerRequests: '',
    followUpRequired: false,
    nextVisitDate: '',
    followUpTitle: '',
  });

  useEffect(() => {
    const reload = () => {
      setPlans(storageService.getVisitationPlans());
      setRecords(storageService.getVisitationRecords());
      setTasks(storageService.getFollowUpTasks());
    };
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const q = searchQuery.trim().toLowerCase();

  const scopedPlans = useMemo(
    () =>
      plans.filter((p) => {
        if (effectiveAssemblyId && p.localAssemblyId !== effectiveAssemblyId) return false;
        if (q && !`${p.title} ${p.householdName || ''} ${p.localAssemblyName} ${p.leadOfficerName}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [plans, effectiveAssemblyId, q]
  );

  const scopedRecords = useMemo(
    () =>
      records.filter((r) => {
        if (effectiveAssemblyId && r.localAssemblyId !== effectiveAssemblyId) return false;
        if (q && !`${r.summary} ${r.householdName || ''} ${r.localAssemblyName} ${r.purpose}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [records, effectiveAssemblyId, q]
  );

  const scopedTasks = useMemo(
    () =>
      tasks.filter((t) => {
        if (effectiveAssemblyId && t.localAssemblyId !== effectiveAssemblyId) return false;
        if (q && !`${t.title} ${t.subjectName} ${t.assignedTo}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [tasks, effectiveAssemblyId, q]
  );

  const captureGps = () => {
    if (!navigator.geolocation) {
      notify('GPS not available on this device.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setExecForm((p) => ({
          ...p,
          gps: {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Math.round(pos.coords.accuracy),
            capturedAt: new Date().toISOString(),
          },
        }));
        notify('Visit GPS captured.', 'success');
      },
      () => notify('GPS permission denied or unavailable.', 'error'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const asm = assemblies.find((a) => a.id === planForm.localAssemblyId) || assemblies[0];
    const hh = households.find((h) => h.id === planForm.householdId);
    const now = new Date().toISOString();
    const plan: VisitationPlan = {
      id: `vp-${Date.now().toString(36)}`,
      title: planForm.title.trim() || `${planForm.purpose} — ${hh?.name || asm.name}`,
      purpose: planForm.purpose,
      districtId: 'dist-buoho',
      localAssemblyId: asm.id,
      localAssemblyName: asm.name,
      householdId: hh?.id,
      householdName: hh?.name,
      scheduledDate: planForm.scheduledDate,
      leadOfficerName: planForm.leadOfficerName.trim() || currentUser?.name || '',
      assignedTeam: planForm.assignedTeamText.split(',').map((s) => s.trim()).filter(Boolean),
      status: 'Planned',
      priority: planForm.priority,
      notes: planForm.notes.trim() || undefined,
      createdBy: currentUser?.name || '',
      createdAt: now,
      updatedAt: now,
    };
    storageService.saveVisitationPlan(plan, currentUser);
    setPlanOpen(false);
    setPlanForm((p) => ({ ...p, title: '', householdId: '', assignedTeamText: '', notes: '' }));
    notify('Visit scheduled.', 'success');
  };

  const handleCompleteVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!execForm.summary.trim()) {
      notify('Please enter a brief visit summary.', 'error');
      return;
    }
    const now = new Date().toISOString();
    const asmId = executePlan?.localAssemblyId || effectiveAssemblyId || assemblies[0]?.id || 'loc-buoho-central';
    const asm = assemblies.find((a) => a.id === asmId) || assemblies[0];
    const rec: VisitationRecord = {
      id: `vr-${Date.now().toString(36)}`,
      planId: executePlan?.id,
      districtId: 'dist-buoho',
      localAssemblyId: asm.id,
      localAssemblyName: asm.name,
      householdId: executePlan?.householdId,
      householdName: executePlan?.householdName,
      visitDate: now.slice(0, 10),
      completedAt: now,
      teamMembers: executePlan ? [executePlan.leadOfficerName, ...executePlan.assignedTeam].filter(Boolean) : [currentUser?.name || ''],
      presentMembers: [],
      absentMembers: [],
      purpose: executePlan?.purpose || 'Member Care',
      summary: execForm.summary.trim(),
      prayerRequests: execForm.prayerRequests.trim() || undefined,
      followUpRequired: execForm.followUpRequired,
      nextVisitDate: execForm.nextVisitDate || undefined,
      gps: execForm.gps,
      recordedBy: currentUser?.name || '',
      syncStatus: 'saved_local',
      createdAt: now,
    };
    storageService.saveVisitationRecord(rec, currentUser);

    if (executePlan) {
      storageService.saveVisitationPlan({ ...executePlan, status: 'Completed' }, currentUser);
    }

    if (execForm.followUpRequired) {
      storageService.saveFollowUpTask(
        {
          id: `fu-${Date.now().toString(36)}`,
          visitationRecordId: rec.id,
          districtId: 'dist-buoho',
          localAssemblyId: asm.id,
          localAssemblyName: asm.name,
          householdId: rec.householdId,
          subjectName: rec.householdName || asm.name,
          title: execForm.followUpTitle.trim() || `Follow-up: ${rec.purpose}`,
          assignedTo: rec.teamMembers[0] || currentUser?.name || '',
          dueDate: execForm.nextVisitDate || now.slice(0, 10),
          priority: 'Normal',
          status: 'Open',
          createdAt: now,
        },
        currentUser
      );
    }

    setExecutePlan(null);
    setDirectRecordOpen(false);
    setExecForm({ summary: '', prayerRequests: '', followUpRequired: false, nextVisitDate: '', followUpTitle: '' });
    notify('Visit report saved.', 'success');
  };

  const completeTask = (t: FollowUpTask) => {
    storageService.saveFollowUpTask({ ...t, status: 'Completed', completedAt: new Date().toISOString() }, currentUser);
    notify('Follow-up marked completed.', 'success');
  };

  const openTasksCount = scopedTasks.filter((t) => t.status !== 'Completed').length;

  return (
    <div className="space-y-4">
      {/* Live KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Planned Visits</div>
          <div className="text-2xl font-bold tabular-nums mt-1">{scopedPlans.filter((p) => p.status === 'Planned').length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Completed Visits</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-emerald-700">{scopedRecords.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Open Follow-Ups</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-amber-700">{openTasksCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Households Tracked</div>
          <div className="text-2xl font-bold tabular-nums mt-1">{households.length + members.filter((m) => m.followUpNeeded).length * 0}</div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1 bg-white border border-slate-200 p-1 rounded-xl w-fit">
          {(
            [
              { id: 'plans', label: 'Visit Plans' },
              { id: 'records', label: 'Visit Records' },
              { id: 'followups', label: `Follow-Ups (${openTasksCount})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-[#0B1B4F] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {scopedRecords.length > 0 && (
            <button
              type="button"
              onClick={() => generateVisitationReportPdf(scopedRecords)}
              className="h-9 px-3 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> PDF Report
            </button>
          )}
          {hasPermission('visitation.record') && (
            <button
              type="button"
              onClick={() => setDirectRecordOpen(true)}
              className="h-9 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5" /> Log Visit
            </button>
          )}
          {hasPermission('visitation.plan') && (
            <button
              type="button"
              onClick={() => setPlanOpen(true)}
              className="h-9 px-4 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> Schedule Visit
            </button>
          )}
        </div>
      </div>

      {/* Tab Content */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {tab === 'plans' &&
          (scopedPlans.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              <Calendar className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              No visitation plans scheduled yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {scopedPlans.map((p) => (
                <div key={p.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{p.title}</div>
                    <div className="text-xs text-slate-500">
                      {p.scheduledDate} &middot; {p.localAssemblyName} &middot; Lead: {p.leadOfficerName} &middot; {p.status}
                    </div>
                  </div>
                  {p.status === 'Planned' && hasPermission('visitation.record') && (
                    <button
                      type="button"
                      onClick={() => setExecutePlan(p)}
                      className="h-8 px-3 bg-emerald-700 text-white text-xs font-semibold rounded-lg shrink-0 cursor-pointer"
                    >
                      Complete Visit
                    </button>
                  )}
                </div>
              ))}
            </div>
          ))}

        {tab === 'records' &&
          (scopedRecords.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              <MapPin className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              No completed visit records yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {scopedRecords.map((r) => (
                <div key={r.id} className="px-5 py-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{r.purpose} — {r.householdName || r.localAssemblyName}</span>
                    <span className="text-xs font-mono text-slate-500">{r.visitDate}</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{r.summary}</p>
                  <div className="text-[11px] text-slate-500">
                    Recorded by {r.recordedBy}{r.gps ? ` · GPS captured` : ''}{r.followUpRequired ? ' · Follow-up required' : ''}
                  </div>
                </div>
              ))}
            </div>
          ))}

        {tab === 'followups' &&
          (scopedTasks.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">No follow-up tasks queued.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {scopedTasks.map((t) => (
                <div key={t.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{t.title}</div>
                    <div className="text-xs text-slate-500">
                      {t.subjectName} &middot; Due {t.dueDate} &middot; Assigned: {t.assignedTo} &middot; {t.status}
                    </div>
                  </div>
                  {t.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => completeTask(t)}
                      className="h-8 px-3 bg-[#0B1B4F] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Done
                    </button>
                  )}
                </div>
              ))}
            </div>
          ))}
      </div>

      {/* Schedule Plan Modal */}
      <Modal open={planOpen} onClose={() => setPlanOpen(false)} title="Schedule Visitation Plan" maxWidth="lg">
        <form onSubmit={handleCreatePlan} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Purpose</label>
            <select value={planForm.purpose} onChange={(e) => setPlanForm((p) => ({ ...p, purpose: e.target.value as VisitationPurpose }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
              {PURPOSES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assembly</label>
              <select disabled={Boolean(effectiveAssemblyId)} value={planForm.localAssemblyId} onChange={(e) => setPlanForm((p) => ({ ...p, localAssemblyId: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Date</label>
              <input type="date" required value={planForm.scheduledDate} onChange={(e) => setPlanForm((p) => ({ ...p, scheduledDate: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Household (Optional)</label>
            <select value={planForm.householdId} onChange={(e) => setPlanForm((p) => ({ ...p, householdId: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
              <option value="">General / select later</option>
              {households.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.householdCode})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Lead Officer" value={planForm.leadOfficerName} onChange={(e) => setPlanForm((p) => ({ ...p, leadOfficerName: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
            <input placeholder="Team members (comma-separated)" value={planForm.assignedTeamText} onChange={(e) => setPlanForm((p) => ({ ...p, assignedTeamText: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <textarea rows={2} placeholder="Visit notes / directions" value={planForm.notes} onChange={(e) => setPlanForm((p) => ({ ...p, notes: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setPlanOpen(false)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Save Plan</button>
          </div>
        </form>
      </Modal>

      {/* Complete / Log Visit Modal */}
      <Modal
        open={Boolean(executePlan) || directRecordOpen}
        onClose={() => {
          setExecutePlan(null);
          setDirectRecordOpen(false);
        }}
        title={executePlan ? `Complete: ${executePlan.title}` : 'Log Completed Visit'}
        maxWidth="lg"
      >
        <form onSubmit={handleCompleteVisit} className="space-y-3 text-sm">
          <textarea required rows={3} placeholder="Summary of visit & observations *" value={execForm.summary} onChange={(e) => setExecForm((p) => ({ ...p, summary: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
          <textarea rows={2} placeholder="Prayer requests / pastoral care notes (optional)" value={execForm.prayerRequests} onChange={(e) => setExecForm((p) => ({ ...p, prayerRequests: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
            <span className="font-mono text-slate-600">
              {execForm.gps ? `${execForm.gps.latitude}, ${execForm.gps.longitude}` : 'Optional visit GPS'}
            </span>
            <button type="button" onClick={captureGps} className="inline-flex items-center gap-1 text-[#12307D] font-semibold cursor-pointer">
              <Crosshair className="w-3.5 h-3.5" /> Capture GPS
            </button>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={execForm.followUpRequired} onChange={(e) => setExecForm((p) => ({ ...p, followUpRequired: e.target.checked }))} />
            Create follow-up task
          </label>
          {execForm.followUpRequired && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input placeholder="Follow-up action title" value={execForm.followUpTitle} onChange={(e) => setExecForm((p) => ({ ...p, followUpTitle: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
              <input type="date" value={execForm.nextVisitDate} onChange={(e) => setExecForm((p) => ({ ...p, nextVisitDate: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => { setExecutePlan(null); setDirectRecordOpen(false); }} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className="h-10 px-5 bg-emerald-700 text-white text-xs font-semibold rounded-xl cursor-pointer">Save Visit Record</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
