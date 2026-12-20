import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { generateOfficersDirectoryPdf } from '../../services/pdfGenerator';
import { ChurchOfficer, OfficerRole, VerificationStatus } from '../../types/chms';
import { Modal } from '../common/Modal';
import { PersonAvatar } from '../common/PersonAvatar';
import { useToast } from '../common/ToastProvider';

const PAGE_SIZE = 25;

export const OfficersDirectoryView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();

  const [officers, setOfficers] = useState<ChurchOfficer[]>(() => storageService.getOfficers());
  const [assemblyFilter, setAssemblyFilter] = useState(effectiveAssemblyId || 'all');
  const [flagFilter, setFlagFilter] = useState<'all' | 'flagged' | 'verified'>('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ChurchOfficer | null>(null);
  const [editForm, setEditForm] = useState<ChurchOfficer | null>(null);

  const assemblies = storageService.getAssemblies();
  const isSuperadmin = effectiveRole === 'superadmin';
  const canEdit = isSuperadmin || hasPermission('officers.edit');

  useEffect(() => {
    const reload = () => setOfficers(storageService.getOfficers());
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return officers.filter((o) => {
      if (effectiveAssemblyId && o.localAssemblyId !== effectiveAssemblyId) return false;
      if (!effectiveAssemblyId && assemblyFilter !== 'all' && o.localAssemblyId !== assemblyFilter) return false;
      if (flagFilter === 'flagged' && !(o.verificationIssues && o.verificationIssues.length > 0)) return false;
      if (flagFilter === 'verified' && o.verificationStatus !== 'Verified') return false;
      if (q && !`${o.fullName} ${o.officerRole} ${o.phone} ${o.localAssemblyName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [officers, effectiveAssemblyId, assemblyFilter, flagFilter, searchQuery]);

  const flaggedTotal = useMemo(
    () => officers.filter((o) => o.verificationIssues && o.verificationIssues.length > 0).length,
    [officers]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openOfficer = (o: ChurchOfficer) => {
    setSelected(o);
    setEditForm({ ...o });
  };

  const handleSave = (markVerified: boolean) => {
    if (!editForm) return;
    const targetAsm = assemblies.find((a) => a.id === editForm.localAssemblyId);
    const updated: ChurchOfficer = {
      ...editForm,
      fullName: editForm.fullName.trim(),
      phone: editForm.phone.trim(),
      email: editForm.email?.trim() || undefined,
      dateOrdained: editForm.dateOrdained || undefined,
      notes: editForm.notes?.trim() || undefined,
      localAssemblyName: targetAsm?.name || editForm.localAssemblyName,
      verificationStatus: markVerified ? 'Verified' : editForm.verificationStatus,
      verificationIssues: markVerified ? undefined : editForm.verificationIssues,
      updatedAt: new Date().toISOString(),
    };
    storageService.updateOfficer(updated, currentUser);
    setSelected(null);
    setEditForm(null);
    notify(markVerified ? `Verified ${updated.fullName}.` : `Updated ${updated.fullName}.`, 'success');
  };

  const handleDelete = async (o: ChurchOfficer) => {
    const ok = await confirm({
      title: 'Delete Officer Record',
      message: `Permanently delete officer "${o.fullName}" (${o.officerRole})? This action is recorded in the audit log.`,
      confirmLabel: 'Delete Officer',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteOfficer(o.id, currentUser);
    if (selected?.id === o.id) {
      setSelected(null);
      setEditForm(null);
    }
    notify(`Deleted officer ${o.fullName}.`, 'info');
  };

  return (
    <div className="space-y-4">
      {flaggedTotal > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>{flaggedTotal} imported officer record(s)</strong> have flagged data-quality items (e.g., phone format, role/gender check, or unverified contact details). No values were guessed automatically.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setFlagFilter(flagFilter === 'flagged' ? 'all' : 'flagged');
              setPage(1);
            }}
            className="font-bold underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {flagFilter === 'flagged' ? 'Show All' : 'Review Flagged'}
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {!effectiveAssemblyId && (
            <select
              value={assemblyFilter}
              onChange={(e) => {
                setAssemblyFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl"
            >
              <option value="all">All Assemblies ({officers.length})</option>
              {assemblies.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          )}
          <select
            value={flagFilter}
            onChange={(e) => {
              setFlagFilter(e.target.value as 'all' | 'flagged' | 'verified');
              setPage(1);
            }}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl"
          >
            <option value="all">All Records</option>
            <option value="flagged">Needs Review ({flaggedTotal})</option>
            <option value="verified">Verified</option>
          </select>
        </div>

        {hasPermission('officers.export') && (
          <button
            type="button"
            onClick={() => generateOfficersDirectoryPdf(filtered, assemblyFilter === 'all' ? 'All Assemblies' : assemblies.find((a) => a.id === assemblyFilter)?.name)}
            className="h-9 px-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export PDF
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="text-left px-5 py-3 font-semibold">Officer</th>
                <th className="text-left px-4 py-3 font-semibold">Role</th>
                <th className="text-left px-4 py-3 font-semibold">Assembly</th>
                <th className="text-left px-4 py-3 font-semibold">Phone</th>
                <th className="text-left px-4 py-3 font-semibold">Data Status</th>
                {canEdit && <th className="text-right px-5 py-3 font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((o) => {
                const hasIssue = Boolean(o.verificationIssues && o.verificationIssues.length > 0);
                return (
                  <tr key={o.id} onClick={() => openOfficer(o)} className="hover:bg-slate-50 cursor-pointer">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <PersonAvatar name={o.fullName} photoUrl={o.photoUrl} size="sm" />
                        <div>
                          <div className="font-semibold text-slate-900">{o.fullName}</div>
                          {o.status !== 'Active' && <div className="text-[10px] font-semibold text-slate-500">{o.status}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{o.officerRole}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{o.localAssemblyName}</td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-600">{o.phone || '—'}</td>
                    <td className="px-4 py-3 text-xs">
                      {hasIssue ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5" /> Needs Review
                        </span>
                      ) : o.verificationStatus === 'Verified' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <ShieldCheck className="w-3.5 h-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="text-slate-500">{o.verificationStatus}</span>
                      )}
                    </td>
                    {canEdit && (
                      <td className="px-5 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openOfficer(o)}
                          className="p-1.5 text-slate-500 hover:text-[#12307D] rounded-lg hover:bg-slate-100 cursor-pointer"
                          title="Edit officer"
                          aria-label={`Edit ${o.fullName}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {isSuperadmin && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(o)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 ml-1 cursor-pointer"
                            title="Delete officer"
                            aria-label={`Delete ${o.fullName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Page {page} of {totalPages} &middot; {filtered.length} officer(s)</span>
            <div className="flex gap-1.5">
              <button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer">Prev</button>
              <button type="button" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer">Next</button>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selected && editForm)}
        onClose={() => { setSelected(null); setEditForm(null); }}
        title={selected?.fullName || 'Officer Record'}
        subtitle={selected ? `${selected.officerRole} · ${selected.localAssemblyName}` : ''}
        maxWidth="lg"
        footer={
          canEdit && editForm ? (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div>
                {isSuperadmin && selected && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(selected)}
                    className="h-9 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Officer
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => handleSave(false)} className="h-9 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Save Changes</button>
                <button type="button" onClick={() => handleSave(true)} className="h-9 px-4 bg-emerald-700 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verify Record
                </button>
              </div>
            </div>
          ) : undefined
        }
      >
        {editForm && (
          <div className="space-y-4 text-sm">
            {editForm.verificationIssues && editForm.verificationIssues.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <div className="font-bold">Data Quality Flags</div>
                {editForm.verificationIssues.map((iss, idx) => <div key={idx}>&middot; {iss}</div>)}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Full Name</label>
                <input disabled={!canEdit} value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl disabled:bg-slate-50" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Phone</label>
                <input disabled={!canEdit} value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl font-mono disabled:bg-slate-50" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Email</label>
                <input disabled={!canEdit} type="email" value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl disabled:bg-slate-50" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Date Ordained</label>
                <input disabled={!canEdit} type="date" value={editForm.dateOrdained || ''} onChange={(e) => setEditForm({ ...editForm, dateOrdained: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl disabled:bg-slate-50" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Officer Role</label>
                <select disabled={!canEdit} value={editForm.officerRole} onChange={(e) => setEditForm({ ...editForm, officerRole: e.target.value as OfficerRole })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                  {(['Pastor', "Pastor's Wife", 'Presiding Elder', 'Elder', 'Deacon', 'Deaconess'] as OfficerRole[]).map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Gender</label>
                <select disabled={!canEdit} value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as 'Male' | 'Female' })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Officer Status</label>
                <select disabled={!canEdit} value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ChurchOfficer['status'] })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Emeritus">Emeritus</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Verification Status</label>
                <select disabled={!canEdit} value={editForm.verificationStatus} onChange={(e) => setEditForm({ ...editForm, verificationStatus: e.target.value as VerificationStatus })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                  {(['Verified', 'Unverified', 'Pending Verification', 'Imported', 'Incomplete', 'Archived'] as VerificationStatus[]).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Assigned Assembly (Transfer)</label>
                <select disabled={!canEdit} value={editForm.localAssemblyId} onChange={(e) => setEditForm({ ...editForm, localAssemblyId: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                  {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Notes</label>
                <textarea disabled={!canEdit} rows={2} value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} className="w-full p-3 border border-slate-200 rounded-xl disabled:bg-slate-50" />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
