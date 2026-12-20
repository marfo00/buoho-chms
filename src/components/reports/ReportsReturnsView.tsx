import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { generateReturnPdf } from '../../services/pdfGenerator';
import { ReportReturn, ReturnType } from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

export const ReportsReturnsView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();

  const isSuperadmin = effectiveRole === 'superadmin';
  const settings = storageService.getSettings();
  const assemblies = storageService.getAssemblies();
  const [returns, setReturns] = useState<ReportReturn[]>(() => storageService.getReturns());
  const [createOpen, setCreateOpen] = useState(false);
  const [editingReturn, setEditingReturn] = useState<ReportReturn | null>(null);

  const [form, setForm] = useState({
    returnType: 'Monthly District Return' as ReturnType,
    period: new Date().toISOString().slice(0, 7),
    localAssemblyId: effectiveAssemblyId || '',
    notes: '',
  });

  const [editForm, setEditForm] = useState({
    title: '',
    returnType: 'Monthly District Return' as ReturnType,
    period: '',
    localAssemblyId: '',
    status: 'Draft' as ReportReturn['status'],
    totalMembers: 0,
    newConverts: 0,
    transfersIn: 0,
    transfersOut: 0,
    officersCount: 0,
    attendanceAverage: 0,
    totalWelfareOrFinance: 0,
    notes: '',
  });

  useEffect(() => {
    const reload = () => setReturns(storageService.getReturns());
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const q = searchQuery.trim().toLowerCase();
  const scopedReturns = useMemo(
    () =>
      returns.filter((r) => {
        if (effectiveAssemblyId && r.localAssemblyId !== effectiveAssemblyId) return false;
        if (q && !`${r.title} ${r.returnNumber} ${r.period}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [returns, effectiveAssemblyId, q]
  );

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const asmId = effectiveAssemblyId || form.localAssemblyId || undefined;
    const asm = asmId ? assemblies.find((a) => a.id === asmId) : undefined;

    // Strictly compute real values from stored records (NO hardcoded 24500 or 350!)
    const members = storageService.getMembers().filter((m) => !asmId || m.localAssemblyId === asmId);
    const officers = storageService.getOfficers().filter((o) => (!asmId || o.localAssemblyId === asmId) && o.status !== 'Archived');
    const attendance = storageService.getAttendance().filter((a) => !asmId || a.localAssemblyId === asmId);
    const transactions = storageService.getTransactions().filter((t) => !asmId || t.localAssemblyId === asmId);
    const welfare = storageService.getWelfareEvents();

    const avgAttendance =
      attendance.length > 0 ? Math.round(attendance.reduce((s, a) => s + a.total, 0) / attendance.length) : 0;
    const financeSum = transactions
      .filter((t) => t.type === 'Income')
      .reduce((s, t) => s + t.amount, 0);
    const welfareSum = welfare.reduce((s, w) => s + w.calculatedTotal, 0);

    const codePrefix = asm?.code || settings.districtCode || 'DIST';
    const ret: ReportReturn = {
      id: `ret-${Date.now().toString(36)}`,
      returnNumber: `${codePrefix}-${form.period}-${String(returns.length + 1).padStart(2, '0')}`,
      title: `${form.returnType} (${form.period})`,
      returnType: form.returnType,
      period: form.period,
      jurisdictionLevel: asmId ? 'local' : 'district',
      localAssemblyId: asm?.id,
      localAssemblyName: asm?.name,
      districtName: settings.districtName,
      submittedBy: currentUser?.name || '',
      submittedRole: effectiveRole,
      status: 'Draft',
      createdAt: new Date().toISOString(),
      dataSummary: {
        totalMembers: members.length,
        newConverts: members.filter((m) => m.membershipStatus === 'New Convert').length,
        transfersIn: members.filter((m) => m.membershipStatus === 'Transferred In').length,
        transfersOut: members.filter((m) => m.membershipStatus === 'Transferred Out').length,
        officersCount: officers.length,
        attendanceAverage: avgAttendance,
        totalWelfareOrFinance: form.returnType === 'Officers Welfare Summary' ? welfareSum : financeSum,
        notes: form.notes.trim() || undefined,
      },
    };

    storageService.saveReturn(ret, currentUser);
    setCreateOpen(false);
    setForm((p) => ({ ...p, notes: '' }));
    notify(`Generated draft return ${ret.returnNumber} from live records.`, 'success');
  };

  const openEditReturn = (r: ReportReturn) => {
    setEditingReturn(r);
    setEditForm({
      title: r.title,
      returnType: r.returnType,
      period: r.period,
      localAssemblyId: r.localAssemblyId || '',
      status: r.status,
      totalMembers: r.dataSummary.totalMembers,
      newConverts: r.dataSummary.newConverts,
      transfersIn: r.dataSummary.transfersIn,
      transfersOut: r.dataSummary.transfersOut,
      officersCount: r.dataSummary.officersCount,
      attendanceAverage: r.dataSummary.attendanceAverage,
      totalWelfareOrFinance: r.dataSummary.totalWelfareOrFinance,
      notes: r.dataSummary.notes || '',
    });
  };

  const handleSaveReturnEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReturn) return;
    const asm = editForm.localAssemblyId ? assemblies.find((a) => a.id === editForm.localAssemblyId) : undefined;
    const nextStatus = isSuperadmin ? editForm.status : editingReturn.status;
    storageService.saveReturn(
      {
        ...editingReturn,
        title: editForm.title.trim() || editingReturn.title,
        returnType: editForm.returnType,
        period: editForm.period,
        jurisdictionLevel: asm ? 'local' : 'district',
        localAssemblyId: asm?.id,
        localAssemblyName: asm?.name,
        status: nextStatus,
        approvedBy: nextStatus === 'Approved' ? (editingReturn.approvedBy || currentUser?.name) : undefined,
        approvedAt: nextStatus === 'Approved' ? (editingReturn.approvedAt || new Date().toISOString()) : undefined,
        dataSummary: {
          totalMembers: Number(editForm.totalMembers) || 0,
          newConverts: Number(editForm.newConverts) || 0,
          transfersIn: Number(editForm.transfersIn) || 0,
          transfersOut: Number(editForm.transfersOut) || 0,
          officersCount: Number(editForm.officersCount) || 0,
          attendanceAverage: Number(editForm.attendanceAverage) || 0,
          totalWelfareOrFinance: Number(editForm.totalWelfareOrFinance) || 0,
          notes: editForm.notes.trim() || undefined,
        },
      },
      currentUser
    );
    setEditingReturn(null);
    notify(`Updated return ${editingReturn.returnNumber}.`, 'success');
  };

  const handleDeleteReturn = async (r: ReportReturn) => {
    const ok = await confirm({
      title: 'Delete Return',
      message: `Permanently delete return "${r.title}" (${r.returnNumber})?`,
      confirmLabel: 'Delete Return',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteReturn(r.id, currentUser);
    if (editingReturn?.id === r.id) setEditingReturn(null);
    notify(`Deleted return ${r.returnNumber}.`, 'info');
  };

  const advanceStatus = (r: ReportReturn, next: ReportReturn['status']) => {
    storageService.saveReturn(
      {
        ...r,
        status: next,
        approvedBy: next === 'Approved' ? currentUser?.name : r.approvedBy,
        approvedAt: next === 'Approved' ? new Date().toISOString() : r.approvedAt,
      },
      currentUser
    );
    notify(`Return ${r.returnNumber} marked ${next}.`, 'success');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Every return is computed live from recorded members, officers, attendance, welfare, and financial entries.
        </p>
        {hasPermission('reports.create') && (
          <button type="button" onClick={() => setCreateOpen(true)} className="h-9 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> Generate Return
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {scopedReturns.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            <FileText className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            No returns generated yet. Click “Generate Return” to compile a snapshot from live records.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {scopedReturns.map((r) => {
              const rowEditable = isSuperadmin || (hasPermission('reports.create') && r.status === 'Draft');
              return (
                <div key={r.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{r.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      <span className="font-mono">{r.returnNumber}</span> &middot; {r.localAssemblyName || r.districtName} &middot; Members: {r.dataSummary.totalMembers} &middot; Officers: {r.dataSummary.officersCount} &middot; Avg Attendance: {r.dataSummary.attendanceAverage} &middot; <span className="font-semibold text-slate-800">{r.status}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button type="button" onClick={() => generateReturnPdf(r)} className="h-8 px-3 bg-white border border-slate-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer">
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                    {r.status === 'Draft' && hasPermission('reports.create') && (
                      <button type="button" onClick={() => advanceStatus(r, 'Submitted')} className="h-8 px-3 bg-[#12307D] text-white text-xs font-semibold rounded-lg cursor-pointer">
                        Submit
                      </button>
                    )}
                    {r.status === 'Submitted' && hasPermission('welfare.verify') && (
                      <button type="button" onClick={() => advanceStatus(r, 'Approved')} className="h-8 px-3 bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    {rowEditable && (
                      <button
                        type="button"
                        onClick={() => openEditReturn(r)}
                        className="p-1.5 text-slate-500 hover:text-[#12307D] rounded-lg hover:bg-slate-100 cursor-pointer"
                        title="Edit return"
                        aria-label={`Edit ${r.returnNumber}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isSuperadmin && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteReturn(r)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                        title="Delete return"
                        aria-label={`Delete ${r.returnNumber}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Generate Official Return" maxWidth="md">
        <form onSubmit={handleGenerate} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Return Type</label>
            <select value={form.returnType} onChange={(e) => setForm((p) => ({ ...p, returnType: e.target.value as ReturnType }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
              <option>Monthly District Return</option>
              <option>Quarterly Financial Return</option>
              <option>Membership Movement Return</option>
              <option>Officers Welfare Summary</option>
              <option>Annual District Census</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reporting Period</label>
              <input type="month" required value={form.period} onChange={(e) => setForm((p) => ({ ...p, period: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Scope</label>
              <select disabled={Boolean(effectiveAssemblyId)} value={form.localAssemblyId} onChange={(e) => setForm((p) => ({ ...p, localAssemblyId: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                <option value="">Whole District</option>
                {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <textarea rows={3} placeholder="Remarks / notes (optional)" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setCreateOpen(false)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Compile Return</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editingReturn)} onClose={() => setEditingReturn(null)} title={editingReturn ? `Edit ${editingReturn.returnNumber}` : 'Edit Return'} maxWidth="lg">
        <form onSubmit={handleSaveReturnEdit} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
            <input required value={editForm.title} onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Return Type</label>
              <select value={editForm.returnType} onChange={(e) => setEditForm((p) => ({ ...p, returnType: e.target.value as ReturnType }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                <option>Monthly District Return</option>
                <option>Quarterly Financial Return</option>
                <option>Membership Movement Return</option>
                <option>Officers Welfare Summary</option>
                <option>Annual District Census</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Period</label>
              <input type="month" required value={editForm.period} onChange={(e) => setEditForm((p) => ({ ...p, period: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select disabled={!isSuperadmin} value={editForm.status} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value as ReportReturn['status'] }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                <option value="Draft">Draft</option>
                <option value="Submitted">Submitted</option>
                <option value="Approved">Approved</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Scope</label>
            <select disabled={Boolean(effectiveAssemblyId) && !isSuperadmin} value={editForm.localAssemblyId} onChange={(e) => setEditForm((p) => ({ ...p, localAssemblyId: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
              <option value="">Whole District</option>
              {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Total Members</label>
              <input type="number" min={0} value={editForm.totalMembers} onChange={(e) => setEditForm((p) => ({ ...p, totalMembers: Number(e.target.value || 0) }))} className="w-full h-9 px-2.5 border border-slate-200 rounded-xl tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Officers Count</label>
              <input type="number" min={0} value={editForm.officersCount} onChange={(e) => setEditForm((p) => ({ ...p, officersCount: Number(e.target.value || 0) }))} className="w-full h-9 px-2.5 border border-slate-200 rounded-xl tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Avg Attendance</label>
              <input type="number" min={0} value={editForm.attendanceAverage} onChange={(e) => setEditForm((p) => ({ ...p, attendanceAverage: Number(e.target.value || 0) }))} className="w-full h-9 px-2.5 border border-slate-200 rounded-xl tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">New Converts</label>
              <input type="number" min={0} value={editForm.newConverts} onChange={(e) => setEditForm((p) => ({ ...p, newConverts: Number(e.target.value || 0) }))} className="w-full h-9 px-2.5 border border-slate-200 rounded-xl tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Transfers In</label>
              <input type="number" min={0} value={editForm.transfersIn} onChange={(e) => setEditForm((p) => ({ ...p, transfersIn: Number(e.target.value || 0) }))} className="w-full h-9 px-2.5 border border-slate-200 rounded-xl tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Transfers Out</label>
              <input type="number" min={0} value={editForm.transfersOut} onChange={(e) => setEditForm((p) => ({ ...p, transfersOut: Number(e.target.value || 0) }))} className="w-full h-9 px-2.5 border border-slate-200 rounded-xl tabular-nums" />
            </div>
            <div className="col-span-2">
              <label className="block font-semibold text-slate-600 mb-1">Finance / Welfare Total</label>
              <input type="number" step="0.01" min={0} value={editForm.totalWelfareOrFinance} onChange={(e) => setEditForm((p) => ({ ...p, totalWelfareOrFinance: Number(e.target.value || 0) }))} className="w-full h-9 px-2.5 border border-slate-200 rounded-xl tabular-nums" />
            </div>
          </div>
          <textarea rows={2} placeholder="Remarks / notes (optional)" value={editForm.notes} onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              {editingReturn && isSuperadmin && (
                <button type="button" onClick={() => void handleDeleteReturn(editingReturn)} className="h-10 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditingReturn(null)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Save Changes</button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
