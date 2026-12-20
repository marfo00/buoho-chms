import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { generateFinanceAuditPdf } from '../../services/pdfGenerator';
import { FinanceEntryType, FinancialTransaction, Member, TitheRecord } from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

export const FinanceView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();

  const settings = storageService.getSettings();
  const sym = settings.currencySymbol || 'GH₵';
  const assemblies = storageService.getAssemblies();
  const categories = storageService.getFinanceCategories();
  const isSuperadmin = effectiveRole === 'superadmin';
  const canEditTx = isSuperadmin || hasPermission('finance.record');
  const canEditTithe = isSuperadmin || hasPermission('tithe.record');

  const [tab, setTab] = useState<'transactions' | 'tithe'>('transactions');
  const [transactions, setTransactions] = useState<FinancialTransaction[]>(() => storageService.getTransactions());
  const [tithes, setTithes] = useState<TitheRecord[]>(() => storageService.getTitheRecords());
  const [members, setMembers] = useState<Member[]>(() => storageService.getMembers());
  const [txOpen, setTxOpen] = useState(false);
  const [titheOpen, setTitheOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinancialTransaction | null>(null);
  const [editingTithe, setEditingTithe] = useState<TitheRecord | null>(null);

  const [txForm, setTxForm] = useState({
    type: 'Income' as FinanceEntryType,
    categoryId: categories.find((c) => c.type === 'Income')?.id || '',
    localAssemblyId: effectiveAssemblyId || assemblies[0]?.id || '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    paymentMethod: 'Cash' as FinancialTransaction['paymentMethod'],
    payerOrPayee: '',
    description: '',
    verificationStatus: 'Pending Verification' as FinancialTransaction['verificationStatus'],
  });

  const [titheForm, setTitheForm] = useState({
    localAssemblyId: effectiveAssemblyId || assemblies[0]?.id || 'loc-buoho-central',
    memberId: '',
    contributorName: '',
    amount: '',
    periodMonth: new Date().toISOString().slice(0, 7),
    datePaid: new Date().toISOString().slice(0, 10),
    paymentMethod: 'Cash' as TitheRecord['paymentMethod'],
    notes: '',
    verificationStatus: 'Pending Verification' as TitheRecord['verificationStatus'],
  });

  useEffect(() => {
    const reload = () => {
      setTransactions(storageService.getTransactions());
      setTithes(storageService.getTitheRecords());
      setMembers(storageService.getMembers());
    };
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const q = searchQuery.trim().toLowerCase();

  const scopedTx = useMemo(
    () =>
      transactions.filter((t) => {
        if (effectiveAssemblyId && t.localAssemblyId !== effectiveAssemblyId) return false;
        if (q && !`${t.referenceNumber} ${t.categoryName} ${t.description} ${t.localAssemblyName || ''}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [transactions, effectiveAssemblyId, q]
  );

  const scopedTithe = useMemo(
    () =>
      tithes.filter((t) => {
        if (effectiveAssemblyId && t.localAssemblyId !== effectiveAssemblyId) return false;
        if (q && !`${t.receiptNumber} ${t.contributorName} ${t.periodMonth}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [tithes, effectiveAssemblyId, q]
  );

  const totalIncome = scopedTx.filter((t) => t.type === 'Income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = scopedTx.filter((t) => t.type === 'Expense').reduce((s, t) => s + t.amount, 0);
  const totalTithe = scopedTithe.reduce((s, t) => s + t.amount, 0);

  const openCreateTx = () => {
    setEditingTx(null);
    setTxForm({
      type: 'Income',
      categoryId: categories.find((c) => c.type === 'Income')?.id || '',
      localAssemblyId: effectiveAssemblyId || assemblies[0]?.id || '',
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: 'Cash',
      payerOrPayee: '',
      description: '',
      verificationStatus: 'Pending Verification',
    });
    setTxOpen(true);
  };

  const openEditTx = (tx: FinancialTransaction) => {
    setEditingTx(tx);
    setTxForm({
      type: tx.type,
      categoryId: tx.categoryId,
      localAssemblyId: tx.localAssemblyId || '',
      amount: String(tx.amount),
      date: tx.date,
      paymentMethod: tx.paymentMethod,
      payerOrPayee: tx.payerOrPayee || '',
      description: tx.description,
      verificationStatus: tx.verificationStatus,
    });
    setTxOpen(true);
  };

  const openCreateTithe = () => {
    setEditingTithe(null);
    setTitheForm({
      localAssemblyId: effectiveAssemblyId || assemblies[0]?.id || 'loc-buoho-central',
      memberId: '',
      contributorName: '',
      amount: '',
      periodMonth: new Date().toISOString().slice(0, 7),
      datePaid: new Date().toISOString().slice(0, 10),
      paymentMethod: 'Cash',
      notes: '',
      verificationStatus: 'Pending Verification',
    });
    setTitheOpen(true);
  };

  const openEditTithe = (rec: TitheRecord) => {
    setEditingTithe(rec);
    setTitheForm({
      localAssemblyId: rec.localAssemblyId,
      memberId: rec.memberId || '',
      contributorName: rec.contributorName,
      amount: String(rec.amount),
      periodMonth: rec.periodMonth,
      datePaid: rec.datePaid,
      paymentMethod: rec.paymentMethod,
      notes: rec.notes || '',
      verificationStatus: rec.verificationStatus,
    });
    setTitheOpen(true);
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(txForm.amount);
    if (Number.isNaN(amount) || amount <= 0) {
      notify('Enter a valid amount greater than zero.', 'error');
      return;
    }
    const cat = categories.find((c) => c.id === txForm.categoryId) || categories.find((c) => c.type === txForm.type) || categories[0];
    const asm = assemblies.find((a) => a.id === txForm.localAssemblyId);
    const nextStatus = isSuperadmin ? txForm.verificationStatus : (editingTx?.verificationStatus || 'Pending Verification');
    const tx: FinancialTransaction = editingTx
      ? {
          ...editingTx,
          localAssemblyId: asm?.id,
          localAssemblyName: asm?.name || settings.districtName,
          type: txForm.type,
          categoryId: cat?.id || editingTx.categoryId,
          categoryName: cat?.name || txForm.type,
          amount,
          date: txForm.date,
          paymentMethod: txForm.paymentMethod,
          payerOrPayee: txForm.payerOrPayee.trim() || undefined,
          description: txForm.description.trim() || cat?.name || '',
          verificationStatus: nextStatus,
          verifiedBy: nextStatus === 'Verified' ? (editingTx.verifiedBy || currentUser?.name) : nextStatus === 'Pending Verification' || nextStatus === 'Draft' ? undefined : editingTx.verifiedBy,
          verifiedAt: nextStatus === 'Verified' ? (editingTx.verifiedAt || new Date().toISOString()) : nextStatus === 'Pending Verification' || nextStatus === 'Draft' ? undefined : editingTx.verifiedAt,
        }
      : {
          id: `tx-${Date.now().toString(36)}`,
          referenceNumber: `FIN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(transactions.length + 1).padStart(3, '0')}`,
          districtId: 'dist-buoho',
          localAssemblyId: asm?.id,
          localAssemblyName: asm?.name || settings.districtName,
          type: txForm.type,
          categoryId: cat?.id || 'custom',
          categoryName: cat?.name || txForm.type,
          amount,
          currency: settings.currencyCode || 'GHS',
          date: txForm.date,
          paymentMethod: txForm.paymentMethod,
          payerOrPayee: txForm.payerOrPayee.trim() || undefined,
          description: txForm.description.trim() || cat?.name || '',
          recordedBy: currentUser?.name || '',
          verificationStatus: 'Pending Verification',
          syncStatus: 'saved_local',
          createdAt: new Date().toISOString(),
        };
    storageService.saveTransaction(tx, currentUser);
    setTxOpen(false);
    setEditingTx(null);
    notify(editingTx ? `Updated ${tx.referenceNumber}.` : `Recorded ${tx.referenceNumber}.`, 'success');
  };

  const handleDeleteTx = async (tx: FinancialTransaction) => {
    const ok = await confirm({
      title: 'Delete Transaction',
      message: `Permanently delete ${tx.referenceNumber} (${sym} ${tx.amount.toLocaleString()})? This action is logged in the audit trail.`,
      confirmLabel: 'Delete Entry',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteTransaction(tx.id, currentUser);
    if (editingTx?.id === tx.id) {
      setTxOpen(false);
      setEditingTx(null);
    }
    notify(`Deleted ${tx.referenceNumber}.`, 'info');
  };

  const handleSaveTithe = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(titheForm.amount);
    if (Number.isNaN(amount) || amount <= 0) {
      notify('Enter a valid tithe amount.', 'error');
      return;
    }
    const asm = assemblies.find((a) => a.id === titheForm.localAssemblyId) || assemblies[0];
    const mem = members.find((m) => m.id === titheForm.memberId);
    const nextStatus = isSuperadmin ? titheForm.verificationStatus : (editingTithe?.verificationStatus || 'Pending Verification');
    const rec: TitheRecord = editingTithe
      ? {
          ...editingTithe,
          localAssemblyId: asm.id,
          localAssemblyName: asm.name,
          memberId: mem?.id,
          contributorName: mem?.fullName || titheForm.contributorName.trim() || 'Anonymous Contributor',
          amount,
          periodMonth: titheForm.periodMonth,
          datePaid: titheForm.datePaid,
          paymentMethod: titheForm.paymentMethod,
          notes: titheForm.notes.trim() || undefined,
          verificationStatus: nextStatus,
          verifiedBy: nextStatus === 'Verified' ? (editingTithe.verifiedBy || currentUser?.name) : nextStatus === 'Pending Verification' ? undefined : editingTithe.verifiedBy,
        }
      : {
          id: `tth-${Date.now().toString(36)}`,
          receiptNumber: `TTH-${titheForm.periodMonth.replace('-', '')}-${String(tithes.length + 1).padStart(3, '0')}`,
          districtId: 'dist-buoho',
          localAssemblyId: asm.id,
          localAssemblyName: asm.name,
          memberId: mem?.id,
          contributorName: mem?.fullName || titheForm.contributorName.trim() || 'Anonymous Contributor',
          amount,
          currency: settings.currencyCode || 'GHS',
          periodMonth: titheForm.periodMonth,
          datePaid: titheForm.datePaid,
          paymentMethod: titheForm.paymentMethod,
          notes: titheForm.notes.trim() || undefined,
          recordedBy: currentUser?.name || '',
          verificationStatus: 'Pending Verification',
          createdAt: new Date().toISOString(),
        };
    storageService.saveTitheRecord(rec, currentUser);
    setTitheOpen(false);
    setEditingTithe(null);
    notify(editingTithe ? `Updated tithe receipt ${rec.receiptNumber}.` : `Tithe receipt ${rec.receiptNumber} recorded.`, 'success');
  };

  const handleDeleteTithe = async (rec: TitheRecord) => {
    const ok = await confirm({
      title: 'Delete Tithe Receipt',
      message: `Permanently delete ${rec.receiptNumber} for ${rec.contributorName} (${sym} ${rec.amount.toLocaleString()})?`,
      confirmLabel: 'Delete Receipt',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteTitheRecord(rec.id, currentUser);
    if (editingTithe?.id === rec.id) {
      setTitheOpen(false);
      setEditingTithe(null);
    }
    notify(`Deleted ${rec.receiptNumber}.`, 'info');
  };

  const verifyTx = (tx: FinancialTransaction) => {
    storageService.saveTransaction(
      { ...tx, verificationStatus: 'Verified', verifiedBy: currentUser?.name, verifiedAt: new Date().toISOString() },
      currentUser
    );
    notify(`Verified ${tx.referenceNumber}.`, 'success');
  };

  const exportCsv = () => {
    const header = ['Reference', 'Date', 'Assembly', 'Type', 'Category', 'Amount', 'Currency', 'Status'];
    const rows = scopedTx.map((t) => [
      t.referenceNumber, t.date, t.localAssemblyName || '', t.type, t.categoryName, t.amount, t.currency, t.verificationStatus,
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Recorded Income</div>
          <div className="text-xl font-bold text-emerald-700 tabular-nums mt-1">{sym} {totalIncome.toLocaleString()}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Recorded Expenses</div>
          <div className="text-xl font-bold text-rose-700 tabular-nums mt-1">{sym} {totalExpense.toLocaleString()}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Net Balance</div>
          <div className="text-xl font-bold text-slate-900 tabular-nums mt-1">{sym} {(totalIncome - totalExpense).toLocaleString()}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Recorded Tithes</div>
          <div className="text-xl font-bold text-[#12307D] tabular-nums mt-1">{sym} {totalTithe.toLocaleString()}</div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1 bg-white border border-slate-200 p-1 rounded-xl w-fit">
          <button type="button" onClick={() => setTab('transactions')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'transactions' ? 'bg-[#0B1B4F] text-white' : 'text-slate-600'}`}>Transactions</button>
          {hasPermission('tithe.view') && (
            <button type="button" onClick={() => setTab('tithe')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'tithe' ? 'bg-[#0B1B4F] text-white' : 'text-slate-600'}`}>Tithe Register</button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportCsv} className="h-9 px-3 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button type="button" onClick={() => generateFinanceAuditPdf(scopedTx, scopedTithe, 'Current Ledger Snapshot')} className="h-9 px-3 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Audit PDF
          </button>
          {hasPermission('finance.record') && tab === 'transactions' && (
            <button type="button" onClick={openCreateTx} className="h-9 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> Record Entry
            </button>
          )}
          {hasPermission('tithe.record') && tab === 'tithe' && (
            <button type="button" onClick={openCreateTithe} className="h-9 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> Record Tithe
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {tab === 'transactions' ? (
          scopedTx.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              <Wallet className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              No financial transactions recorded yet. All totals above reflect actual ledger entries only.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Reference</th>
                    <th className="text-left px-4 py-3 font-semibold">Category</th>
                    <th className="text-left px-4 py-3 font-semibold">Assembly</th>
                    <th className="text-right px-4 py-3 font-semibold">Amount</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    {canEditTx && <th className="text-right px-5 py-3 font-semibold">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scopedTx.map((t) => {
                    const rowEditable = isSuperadmin || (canEditTx && t.verificationStatus !== 'Locked');
                    return (
                      <tr key={t.id}>
                        <td className="px-5 py-3">
                          <div className="font-mono text-xs font-semibold text-slate-900">{t.referenceNumber}</div>
                          <div className="text-[11px] text-slate-500">{t.date}</div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="font-medium text-slate-900">{t.categoryName}</div>
                          <div className="text-slate-500">{t.description}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">{t.localAssemblyName}</td>
                        <td className={`px-4 py-3 text-right tabular-nums text-xs font-bold ${t.type === 'Income' ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {t.type === 'Expense' ? '-' : '+'}{sym} {t.amount.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="flex items-center gap-2">
                            <span className={t.verificationStatus === 'Verified' ? 'text-emerald-700 font-semibold' : t.verificationStatus === 'Locked' ? 'text-slate-800 font-semibold' : 'text-amber-700'}>{t.verificationStatus}</span>
                            {hasPermission('finance.verify') && t.verificationStatus !== 'Verified' && t.verificationStatus !== 'Locked' && (
                              <button type="button" onClick={() => verifyTx(t)} className="text-[11px] font-semibold text-[#12307D] hover:underline cursor-pointer">
                                Verify
                              </button>
                            )}
                          </div>
                        </td>
                        {canEditTx && (
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            {rowEditable && (
                              <button
                                type="button"
                                onClick={() => openEditTx(t)}
                                className="p-1.5 text-slate-500 hover:text-[#12307D] rounded-lg hover:bg-slate-100 cursor-pointer"
                                title="Edit transaction"
                                aria-label={`Edit ${t.referenceNumber}`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isSuperadmin && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteTx(t)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 ml-1 cursor-pointer"
                                title="Delete transaction"
                                aria-label={`Delete ${t.referenceNumber}`}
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
          )
        ) : scopedTithe.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">No tithe receipts recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Receipt</th>
                  <th className="text-left px-4 py-3 font-semibold">Contributor</th>
                  <th className="text-left px-4 py-3 font-semibold">Period</th>
                  <th className="text-right px-4 py-3 font-semibold">Amount</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  {canEditTithe && <th className="text-right px-5 py-3 font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedTithe.map((t) => {
                  const rowEditable = isSuperadmin || (canEditTithe && t.verificationStatus !== 'Locked');
                  return (
                    <tr key={t.id}>
                      <td className="px-5 py-3 font-mono text-xs">{t.receiptNumber}</td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-900">{t.contributorName}</td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-600">{t.periodMonth}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-xs font-bold text-[#12307D]">{sym} {t.amount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{t.verificationStatus}</td>
                      {canEditTithe && (
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          {rowEditable && (
                            <button
                              type="button"
                              onClick={() => openEditTithe(t)}
                              className="p-1.5 text-slate-500 hover:text-[#12307D] rounded-lg hover:bg-slate-100 cursor-pointer"
                              title="Edit tithe receipt"
                              aria-label={`Edit ${t.receiptNumber}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isSuperadmin && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteTithe(t)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 ml-1 cursor-pointer"
                              title="Delete tithe receipt"
                              aria-label={`Delete ${t.receiptNumber}`}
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
        )}
      </div>

      {/* Add / Edit Transaction Modal */}
      <Modal
        open={txOpen}
        onClose={() => { setTxOpen(false); setEditingTx(null); }}
        title={editingTx ? `Edit ${editingTx.referenceNumber}` : 'Record Financial Transaction'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveTx} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2.5">
            <select value={txForm.type} onChange={(e) => {
              const type = e.target.value as FinanceEntryType;
              setTxForm((p) => ({ ...p, type, categoryId: categories.find((c) => c.type === type)?.id || '' }));
            }} className="h-10 px-3 border border-slate-200 rounded-xl bg-white">
              <option value="Income">Income</option>
              <option value="Expense">Expense</option>
            </select>
            <select value={txForm.categoryId} onChange={(e) => setTxForm((p) => ({ ...p, categoryId: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl bg-white">
              {categories.filter((c) => c.type === txForm.type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input required type="number" step="0.01" min="0.01" placeholder={`Amount (${sym})`} value={txForm.amount} onChange={(e) => setTxForm((p) => ({ ...p, amount: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl tabular-nums" />
            <input required type="date" value={txForm.date} onChange={(e) => setTxForm((p) => ({ ...p, date: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <select disabled={Boolean(effectiveAssemblyId) && !isSuperadmin} value={txForm.localAssemblyId} onChange={(e) => setTxForm((p) => ({ ...p, localAssemblyId: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
              <option value="">District Office</option>
              {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={txForm.paymentMethod} onChange={(e) => setTxForm((p) => ({ ...p, paymentMethod: e.target.value as FinancialTransaction['paymentMethod'] }))} className="h-10 px-3 border border-slate-200 rounded-xl bg-white">
              <option value="Cash">Cash</option>
              <option value="Mobile Money">Mobile Money</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <input placeholder="Payer / payee (optional)" value={txForm.payerOrPayee} onChange={(e) => setTxForm((p) => ({ ...p, payerOrPayee: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          <input placeholder="Description / notes" value={txForm.description} onChange={(e) => setTxForm((p) => ({ ...p, description: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          {editingTx && isSuperadmin && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Verification Status (Superadmin Override)</label>
              <select value={txForm.verificationStatus} onChange={(e) => setTxForm((p) => ({ ...p, verificationStatus: e.target.value as FinancialTransaction['verificationStatus'] }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                <option value="Draft">Draft</option>
                <option value="Pending Verification">Pending Verification</option>
                <option value="Verified">Verified</option>
                <option value="Locked">Locked</option>
              </select>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              {editingTx && isSuperadmin && (
                <button type="button" onClick={() => void handleDeleteTx(editingTx)} className="h-10 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setTxOpen(false); setEditingTx(null); }} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
                <CheckCircle2 className="w-4 h-4" /> {editingTx ? 'Save Changes' : 'Save Entry'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Tithe Modal */}
      <Modal
        open={titheOpen}
        onClose={() => { setTitheOpen(false); setEditingTithe(null); }}
        title={editingTithe ? `Edit ${editingTithe.receiptNumber}` : 'Record Tithe Receipt'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveTithe} className="space-y-3 text-sm">
          <select disabled={Boolean(effectiveAssemblyId) && !isSuperadmin} value={titheForm.localAssemblyId} onChange={(e) => setTitheForm((p) => ({ ...p, localAssemblyId: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
            {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select value={titheForm.memberId} onChange={(e) => setTitheForm((p) => ({ ...p, memberId: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
            <option value="">Select registered member (optional)</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.localAssemblyName})</option>)}
          </select>
          {!titheForm.memberId && (
            <input placeholder="Contributor name (or leave blank for Anonymous)" value={titheForm.contributorName} onChange={(e) => setTitheForm((p) => ({ ...p, contributorName: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <input required type="number" step="0.01" min="0.01" placeholder={`Amount (${sym})`} value={titheForm.amount} onChange={(e) => setTitheForm((p) => ({ ...p, amount: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl tabular-nums" />
            <input required type="month" value={titheForm.periodMonth} onChange={(e) => setTitheForm((p) => ({ ...p, periodMonth: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input required type="date" value={titheForm.datePaid} onChange={(e) => setTitheForm((p) => ({ ...p, datePaid: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
            <select value={titheForm.paymentMethod} onChange={(e) => setTitheForm((p) => ({ ...p, paymentMethod: e.target.value as TitheRecord['paymentMethod'] }))} className="h-10 px-3 border border-slate-200 rounded-xl bg-white">
              <option value="Cash">Cash</option>
              <option value="Mobile Money">Mobile Money</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <input placeholder="Notes (optional)" value={titheForm.notes} onChange={(e) => setTitheForm((p) => ({ ...p, notes: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          {editingTithe && isSuperadmin && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Verification Status (Superadmin Override)</label>
              <select value={titheForm.verificationStatus} onChange={(e) => setTitheForm((p) => ({ ...p, verificationStatus: e.target.value as TitheRecord['verificationStatus'] }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                <option value="Pending Verification">Pending Verification</option>
                <option value="Verified">Verified</option>
                <option value="Locked">Locked</option>
              </select>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              {editingTithe && isSuperadmin && (
                <button type="button" onClick={() => void handleDeleteTithe(editingTithe)} className="h-10 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setTitheOpen(false); setEditingTithe(null); }} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">{editingTithe ? 'Save Changes' : 'Save Tithe'}</button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
