import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Edit3, Plus, Trash2, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { AttendanceEntry, AttendanceRecord, AttendanceStatus, ServiceType } from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

const SERVICE_TYPES: ServiceType[] = [
  'Sunday Divine Service',
  'Midweek Teaching',
  'Prayer & Fasting',
  'Bible Study / Cell',
  'Communion',
  'Special Revival',
  'Youth Service',
  'Ministry Meeting',
];

export const AttendanceAdminView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();
  const isSuperadmin = effectiveRole === 'superadmin';
  const canEdit = isSuperadmin || hasPermission('attendance.admin');

  const [records, setRecords] = useState<AttendanceRecord[]>(() => storageService.getAttendance());
  const [members, setMembers] = useState(() => storageService.getMembers());
  const [open, setOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [mode, setMode] = useState<'aggregate' | 'individual'>('aggregate');
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});

  const assemblies = storageService.getAssemblies();
  const defaultForm = () => ({
    serviceType: 'Sunday Divine Service' as ServiceType,
    date: new Date().toISOString().slice(0, 10),
    localAssemblyId: effectiveAssemblyId || assemblies[0]?.id || 'loc-buoho-central',
    adultMen: 0,
    adultWomen: 0,
    youth: 0,
    children: 0,
    visitors: 0,
    notes: '',
    verified: false,
  });
  const [form, setForm] = useState(defaultForm);

  useEffect(() => {
    const reload = () => {
      setRecords(storageService.getAttendance());
      setMembers(storageService.getMembers());
    };
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const openCreate = () => {
    setEditingRecord(null);
    setMode('aggregate');
    setMarks({});
    setForm(defaultForm());
    setOpen(true);
  };

  const openEdit = (r: AttendanceRecord) => {
    setEditingRecord(r);
    setMode(r.mode);
    setForm({
      serviceType: r.serviceType,
      date: r.date,
      localAssemblyId: r.localAssemblyId,
      adultMen: r.adultMen,
      adultWomen: r.adultWomen,
      youth: r.youth,
      children: r.children,
      visitors: r.visitors || 0,
      notes: r.notes || '',
      verified: r.verified,
    });
    if (r.mode === 'individual') {
      const savedEntries = storageService.getAttendanceEntries(r.id);
      const nextMarks: Record<string, AttendanceStatus> = {};
      savedEntries.forEach((e) => {
        if (e.memberId) nextMarks[e.memberId] = e.status;
      });
      setMarks(nextMarks);
    } else {
      setMarks({});
    }
    setOpen(true);
  };

  const rosterMembers = useMemo(
    () => members.filter((m) => m.localAssemblyId === form.localAssemblyId),
    [members, form.localAssemblyId]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (effectiveAssemblyId && r.localAssemblyId !== effectiveAssemblyId) return false;
      if (q && !`${r.serviceType} ${r.localAssemblyName} ${r.date}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [records, effectiveAssemblyId, searchQuery]);

  const computedAggregateTotal =
    Number(form.adultMen || 0) +
    Number(form.adultWomen || 0) +
    Number(form.youth || 0) +
    Number(form.children || 0) +
    Number(form.visitors || 0);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const asm = assemblies.find((a) => a.id === form.localAssemblyId) || assemblies[0];
    const id = editingRecord ? editingRecord.id : `att-${Date.now().toString(36)}`;
    let adultMen = Number(form.adultMen || 0);
    let adultWomen = Number(form.adultWomen || 0);
    let youth = Number(form.youth || 0);
    let children = Number(form.children || 0);
    let visitors = Number(form.visitors || 0);
    let absentCount = 0;
    let excusedCount = 0;
    let entries: AttendanceEntry[] | undefined;

    if (mode === 'individual' && rosterMembers.length > 0) {
      adultMen = 0;
      adultWomen = 0;
      youth = 0;
      children = 0;
      visitors = 0;
      entries = rosterMembers.map((m) => {
        const st = marks[m.id] || 'Absent';
        if (st === 'Absent') absentCount += 1;
        else if (st === 'Excused') excusedCount += 1;
        else if (st === 'Visitor') visitors += 1;
        else if (st === 'Present') {
          if (m.ageClass === 'Child') children += 1;
          else if (m.ageClass === 'Teen') youth += 1;
          else if (m.gender === 'Female') adultWomen += 1;
          else adultMen += 1;
        }
        return {
          id: `ae-${id}-${m.id}`,
          sessionId: id,
          memberId: m.id,
          memberName: m.fullName,
          gender: m.gender,
          ageClass: m.ageClass,
          status: st,
          markedAt: new Date().toISOString(),
        };
      });
    }

    const total = adultMen + adultWomen + youth + children + visitors;
    const record: AttendanceRecord = {
      id,
      serviceType: form.serviceType,
      date: form.date,
      localAssemblyId: asm.id,
      localAssemblyName: asm.name,
      districtId: 'dist-buoho',
      mode,
      adultMen,
      adultWomen,
      youth,
      children,
      visitors,
      absentCount: mode === 'individual' ? absentCount : undefined,
      excusedCount: mode === 'individual' ? excusedCount : undefined,
      total,
      notes: form.notes.trim() || undefined,
      verified: editingRecord ? form.verified : false,
      verifiedBy: editingRecord && form.verified ? (editingRecord.verifiedBy || currentUser?.name) : undefined,
      verifiedAt: editingRecord && form.verified ? (editingRecord.verifiedAt || new Date().toISOString()) : undefined,
      recordedBy: editingRecord ? editingRecord.recordedBy : (currentUser?.name || ''),
      recordedByUserId: editingRecord ? editingRecord.recordedByUserId : currentUser?.id,
      createdAt: editingRecord?.createdAt,
    };

    storageService.saveAttendance(record, entries, currentUser);
    setOpen(false);
    setEditingRecord(null);
    setMarks({});
    notify(editingRecord ? `Attendance updated (${total} total).` : `Attendance recorded (${total} total).`, 'success');
  };

  const handleDelete = async (r: AttendanceRecord) => {
    const ok = await confirm({
      title: 'Delete Attendance Record',
      message: `Remove ${r.serviceType} (${r.date}) at ${r.localAssemblyName} (${r.total} total)?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteAttendance(r.id, currentUser);
    setOpen(false);
    setEditingRecord(null);
    notify('Attendance record deleted.', 'info');
  };

  const toggleVerify = (r: AttendanceRecord) => {
    storageService.saveAttendance(
      {
        ...r,
        verified: !r.verified,
        verifiedBy: !r.verified ? currentUser?.name : undefined,
        verifiedAt: !r.verified ? new Date().toISOString() : undefined,
      },
      undefined,
      currentUser
    );
    notify(!r.verified ? 'Attendance verified.' : 'Verification removed.', 'success');
  };

  const avgTotal =
    filtered.length > 0 ? Math.round(filtered.reduce((s, r) => s + r.total, 0) / filtered.length) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          {filtered.length} recorded service(s) &middot; Average total:{' '}
          <span className="font-bold text-slate-900 tabular-nums">{avgTotal}</span> &middot; Verified:{' '}
          <span className="font-bold text-emerald-700 tabular-nums">
            {filtered.filter((r) => r.verified).length}
          </span>
        </div>

        {(isSuperadmin || hasPermission('attendance.record')) && (
          <button
            type="button"
            onClick={openCreate}
            className="h-9 px-4 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> Record Attendance
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarCheck className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
            <h3 className="text-sm font-bold text-slate-900">No attendance records yet</h3>
            <p className="text-xs text-slate-500 mt-1">Record service counts or mark individual member attendance.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Date &amp; Service</th>
                  <th className="text-left px-4 py-3 font-semibold">Assembly</th>
                  <th className="text-right px-3 py-3 font-semibold">Men</th>
                  <th className="text-right px-3 py-3 font-semibold">Women</th>
                  <th className="text-right px-3 py-3 font-semibold">Youth</th>
                  <th className="text-right px-3 py-3 font-semibold">Child</th>
                  <th className="text-right px-3 py-3 font-semibold">Visitors</th>
                  <th className="text-right px-4 py-3 font-semibold">Total</th>
                  <th className="text-left px-4 py-3 font-semibold">Verification</th>
                  {canEdit && <th className="text-right px-5 py-3 font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-slate-900">{r.serviceType}</div>
                      <div className="text-xs font-mono text-slate-500">{r.date} &middot; {r.mode}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{r.localAssemblyName}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-xs">{r.adultMen}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-xs">{r.adultWomen}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-xs">{r.youth}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-xs">{r.children}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-xs">{r.visitors || 0}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold text-slate-900">{r.total}</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className={r.verified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-medium'}>
                          {r.verified ? 'Verified' : 'Unverified'}
                        </span>
                        {(isSuperadmin || hasPermission('attendance.verify')) && (
                          <button
                            type="button"
                            onClick={() => toggleVerify(r)}
                            className="text-[11px] font-semibold text-[#12307D] hover:underline cursor-pointer"
                          >
                            {r.verified ? 'Undo' : 'Verify'}
                          </button>
                        )}
                      </div>
                    </td>
                    {canEdit && (
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(r)}
                            className="h-7 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          {isSuperadmin && (
                            <button
                              type="button"
                              onClick={() => void handleDelete(r)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                              aria-label="Delete attendance record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => { setOpen(false); setEditingRecord(null); }}
        title={editingRecord ? 'Edit Service Attendance' : 'Record Service Attendance'}
        subtitle={editingRecord ? `${editingRecord.localAssemblyName} · ${editingRecord.date}` : undefined}
        maxWidth="xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
              <button type="button" onClick={() => setMode('aggregate')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mode === 'aggregate' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>Aggregate Counts</button>
              <button type="button" onClick={() => setMode('individual')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mode === 'individual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>Individual Roster ({rosterMembers.length})</button>
            </div>
            {editingRecord && (isSuperadmin || hasPermission('attendance.verify')) && (
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={form.verified} onChange={(e) => setForm((p) => ({ ...p, verified: e.target.checked }))} />
                Verified
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Service Type</label>
              <select value={form.serviceType} onChange={(e) => setForm((p) => ({ ...p, serviceType: e.target.value as ServiceType }))} className="w-full h-10 px-2.5 border border-slate-200 rounded-xl bg-white text-xs">
                {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input type="date" required value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="w-full h-10 px-2.5 border border-slate-200 rounded-xl text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assembly</label>
              <select disabled={!isSuperadmin && Boolean(effectiveAssemblyId)} value={form.localAssemblyId} onChange={(e) => setForm((p) => ({ ...p, localAssemblyId: e.target.value }))} className="w-full h-10 px-2.5 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50 text-xs">
                {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>

          {mode === 'aggregate' ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {(['adultMen', 'adultWomen', 'youth', 'children', 'visitors'] as const).map((field) => (
                  <div key={field}>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1 capitalize">
                      {field === 'adultMen' ? 'Men' : field === 'adultWomen' ? 'Women' : field}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form[field]}
                      onChange={(e) => setForm((p) => ({ ...p, [field]: Number(e.target.value || 0) }))}
                      className="w-full h-10 px-3 border border-slate-200 rounded-xl tabular-nums"
                    />
                  </div>
                ))}
              </div>
              <div className="text-right text-sm font-bold text-slate-900 tabular-nums">
                Auto Total: {computedAggregateTotal}
              </div>
            </>
          ) : rosterMembers.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
              <Users className="w-6 h-6 text-slate-400 mx-auto mb-1" />
              No individual members registered in this assembly yet. Use Aggregate Counts for now.
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<string, AttendanceStatus> = {};
                    rosterMembers.forEach((m) => (next[m.id] = 'Present'));
                    setMarks(next);
                  }}
                  className="text-xs font-semibold text-[#12307D] hover:underline cursor-pointer"
                >
                  Mark All Present
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {rosterMembers.map((m) => (
                  <div key={m.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-900 truncate">{m.fullName}</span>
                    <div className="flex gap-1 shrink-0">
                      {(['Present', 'Absent', 'Excused'] as AttendanceStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setMarks((p) => ({ ...p, [m.id]: st }))}
                          className={`px-2 py-1 rounded-lg font-semibold cursor-pointer ${
                            (marks[m.id] || 'Absent') === st
                              ? st === 'Present'
                                ? 'bg-emerald-700 text-white'
                                : st === 'Excused'
                                ? 'bg-amber-600 text-white'
                                : 'bg-slate-700 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {st[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes (Optional)</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="w-full p-2.5 border border-slate-200 rounded-xl text-xs" placeholder="Service notes or correction reason..." />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {editingRecord && isSuperadmin ? (
              <button
                type="button"
                onClick={() => void handleDelete(editingRecord)}
                className="h-10 px-3.5 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            ) : <div />}
            <div className="flex gap-2">
              <button type="button" onClick={() => { setOpen(false); setEditingRecord(null); }} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
                <CheckCircle2 className="w-4 h-4" /> {editingRecord ? 'Save Changes' : 'Save Attendance'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
