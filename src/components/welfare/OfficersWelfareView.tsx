import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, HeartHandshake, Lock, Pencil, Sparkles, Trash2, Unlock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { extractWelfareMessage } from '../../services/welfareExtractor';
import { generateWelfareEventPdf } from '../../services/pdfGenerator';
import { SAMPLE_WHATSAPP_TEXT } from '../../data/seedData';
import { WelfareEvent, WelfareEventType } from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

const WELFARE_TYPES: WelfareEventType[] = [
  'Retirement',
  'Bereavement',
  'Wedding',
  'Medical Support',
  'Emergency Support',
  'Appreciation',
  'Birthday',
  'Funeral',
  'Transfer',
  'Other',
];

export const OfficersWelfareView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();

  const isSuperadmin = effectiveRole === 'superadmin';
  const settings = storageService.getSettings();
  const sym = settings.currencySymbol || 'GH₵';
  const officers = storageService.getOfficers();

  const [events, setEvents] = useState<WelfareEvent[]>(() => storageService.getWelfareEvents());
  const [selectedId, setSelectedId] = useState<string | null>(events[0]?.id || null);
  const [rawText, setRawText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [editEventOpen, setEditEventOpen] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    eventType: 'Other' as WelfareEventType,
    recipient: '',
    declaredTotal: '',
    paymentInfo: '',
    status: 'Under Review' as WelfareEvent['status'],
  });

  useEffect(() => {
    const reload = () => setEvents(storageService.getWelfareEvents());
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const selected = useMemo(
    () => events.find((e) => e.id === selectedId) || events[0] || null,
    [events, selectedId]
  );

  const canEditRows = Boolean(selected && (isSuperadmin || selected.status !== 'Locked'));

  const handleExtract = async () => {
    if (!rawText.trim()) {
      notify('Paste a WhatsApp contribution message first.', 'error');
      return;
    }
    setExtracting(true);
    const id = `welf-${Date.now().toString(36)}`;
    const result = await extractWelfareMessage(rawText, id, officers);
    setExtracting(false);

    const newEvent: WelfareEvent = {
      id,
      title: result.recipient ? `${result.eventType}: ${result.recipient}` : `${result.eventType} Welfare Event`,
      eventType: result.eventType,
      recipient: result.recipient,
      declaredTotal: result.declaredTotal,
      calculatedTotal: result.calculatedTotal,
      reconciled: result.reconciled,
      difference: result.difference,
      paymentInfo: result.paymentInfo,
      rawWhatsAppText: rawText,
      status: 'Under Review',
      createdAt: new Date().toISOString(),
      districtId: 'dist-buoho',
      contributions: result.contributions,
    };
    storageService.saveWelfareEvent(newEvent, currentUser);
    setSelectedId(id);
    setRawText('');
    notify(
      `Extracted ${result.contributions.length} line(s) via ${result.engineUsed === 'ai' ? 'AI' : 'local rules'}. Please review before verifying.`,
      'success'
    );
  };

  const openEditEvent = () => {
    if (!selected) return;
    setEventForm({
      title: selected.title,
      eventType: selected.eventType,
      recipient: selected.recipient,
      declaredTotal: selected.declaredTotal !== null ? String(selected.declaredTotal) : '',
      paymentInfo: selected.paymentInfo,
      status: selected.status,
    });
    setEditEventOpen(true);
  };

  const handleSaveEventDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const rawDecl = eventForm.declaredTotal.trim();
    const declaredTotal = rawDecl === '' ? null : Number(rawDecl);
    if (declaredTotal !== null && (Number.isNaN(declaredTotal) || declaredTotal < 0)) {
      notify('Enter a valid declared total or leave blank.', 'error');
      return;
    }
    const calc = selected.contributions.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const diff = declaredTotal !== null ? Number((calc - declaredTotal).toFixed(2)) : 0;
    const reconciled = declaredTotal !== null && Math.abs(diff) < 0.01;
    const nextStatus = isSuperadmin ? eventForm.status : selected.status;
    storageService.saveWelfareEvent(
      {
        ...selected,
        title: eventForm.title.trim() || selected.title,
        eventType: eventForm.eventType,
        recipient: eventForm.recipient.trim(),
        declaredTotal,
        calculatedTotal: calc,
        difference: diff,
        reconciled,
        paymentInfo: eventForm.paymentInfo.trim(),
        status: nextStatus,
        lockedAt: nextStatus === 'Locked' ? (selected.lockedAt || new Date().toISOString()) : undefined,
        lockedBy: nextStatus === 'Locked' ? (selected.lockedBy || currentUser?.name) : undefined,
      },
      currentUser
    );
    setEditEventOpen(false);
    notify('Welfare event details updated.', 'success');
  };

  const handleDeleteEvent = async () => {
    if (!selected) return;
    const ok = await confirm({
      title: 'Delete Welfare Event',
      message: `Permanently delete "${selected.title}" and all ${selected.contributions.length} contribution row(s)?`,
      confirmLabel: 'Delete Event',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteWelfareEvent(selected.id, currentUser);
    setEditEventOpen(false);
    setSelectedId(null);
    notify(`Deleted welfare event "${selected.title}".`, 'info');
  };

  const updateContribution = (
    contribId: string,
    patch: Partial<WelfareEvent['contributions'][number]>
  ) => {
    if (!selected || (!isSuperadmin && selected.status === 'Locked')) return;
    const nextContribs = selected.contributions.map((c) => (c.id === contribId ? { ...c, ...patch } : c));
    const calc = nextContribs.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const diff = selected.declaredTotal !== null ? Number((calc - selected.declaredTotal).toFixed(2)) : 0;
    const reconciled = selected.declaredTotal !== null && Math.abs(diff) < 0.01;
    storageService.saveWelfareEvent(
      { ...selected, contributions: nextContribs, calculatedTotal: calc, difference: diff, reconciled },
      currentUser
    );
  };

  const setStatus = (status: WelfareEvent['status']) => {
    if (!selected) return;
    storageService.saveWelfareEvent(
      {
        ...selected,
        status,
        lockedAt: status === 'Locked' ? new Date().toISOString() : status === 'Under Review' || status === 'Draft' ? undefined : selected.lockedAt,
        lockedBy: status === 'Locked' ? currentUser?.name : status === 'Under Review' || status === 'Draft' ? undefined : selected.lockedBy,
      },
      currentUser
    );
    notify(`Welfare event marked ${status}.`, 'success');
  };

  const q = searchQuery.trim().toLowerCase();
  const visibleEvents = events.filter((e) => !q || `${e.title} ${e.recipient} ${e.eventType}`.toLowerCase().includes(q));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Column: Extractor & Event List */}
      <div className="lg:col-span-4 space-y-4">
        {hasPermission('welfare.create') && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Extract WhatsApp List</h3>
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_WHATSAPP_TEXT)}
                className="text-[11px] font-semibold text-[#12307D] hover:underline cursor-pointer"
              >
                Load sample format
              </button>
            </div>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste officers welfare WhatsApp message here..."
              className="w-full p-3 text-xs border border-slate-200 rounded-xl font-mono"
            />
            <button
              type="button"
              disabled={extracting}
              onClick={() => void handleExtract()}
              className="w-full h-10 bg-[#0B1B4F] hover:bg-[#12307D] disabled:opacity-60 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#F8C300]" />
              {extracting ? 'Extracting...' : 'Parse & Reconcile'}
            </button>
            <p className="text-[11px] text-slate-500">
              Missing declared totals stay blank (never guessed). Joint entries stay unsplit for review.
            </p>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-700">
            Saved Welfare Events ({visibleEvents.length})
          </div>
          {visibleEvents.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              <HeartHandshake className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
              No welfare events recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {visibleEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedId(ev.id)}
                  className={`w-full text-left px-4 py-3 cursor-pointer ${selected?.id === ev.id ? 'bg-slate-50' : 'hover:bg-slate-50/60'}`}
                >
                  <div className="text-xs font-bold text-slate-900 truncate">{ev.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {ev.status} &middot; {sym} {ev.calculatedTotal.toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Review & Reconciliation Sheet */}
      <div className="lg:col-span-8">
        {!selected ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500">
            Paste a WhatsApp welfare message on the left to begin reconciliation.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{selected.title}</h3>
                <div className="text-xs text-slate-500 mt-0.5">
                  {selected.eventType} &middot; Recipient: {selected.recipient || '—'} &middot; Status:{' '}
                  <span className="font-semibold text-slate-800">{selected.status}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => generateWelfareEventPdf(selected)} className="h-8 px-3 bg-white border border-slate-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer">
                  <Download className="w-3.5 h-3.5" /> PDF
                </button>
                {(isSuperadmin || (hasPermission('welfare.create') && selected.status !== 'Locked')) && (
                  <button type="button" onClick={openEditEvent} className="h-8 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer">
                    <Pencil className="w-3.5 h-3.5" /> Edit Details
                  </button>
                )}
                {hasPermission('welfare.verify') && selected.status !== 'Verified' && selected.status !== 'Locked' && (
                  <button type="button" onClick={() => setStatus('Verified')} className="h-8 px-3 bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Verified
                  </button>
                )}
                {hasPermission('welfare.verify') && selected.status === 'Verified' && (
                  <button type="button" onClick={() => setStatus('Locked')} className="h-8 px-3 bg-[#0B1B4F] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer">
                    <Lock className="w-3.5 h-3.5" /> Lock
                  </button>
                )}
                {isSuperadmin && selected.status === 'Locked' && (
                  <button type="button" onClick={() => setStatus('Under Review')} className="h-8 px-3 bg-amber-600 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer">
                    <Unlock className="w-3.5 h-3.5" /> Unlock
                  </button>
                )}
                {isSuperadmin && (
                  <button type="button" onClick={() => void handleDeleteEvent()} className="h-8 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer" title="Delete event">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 px-5 py-3 bg-slate-50 border-b border-slate-100 text-xs">
              <div>
                <div className="text-slate-500">Declared Total</div>
                <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                  {selected.declaredTotal !== null ? `${sym} ${selected.declaredTotal.toLocaleString()}` : 'Not declared'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Calculated Sum</div>
                <div className="font-bold text-[#12307D] tabular-nums mt-0.5">{sym} {selected.calculatedTotal.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-slate-500">Reconciliation</div>
                <div className={`font-bold mt-0.5 ${selected.declaredTotal === null ? 'text-slate-600' : selected.reconciled ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {selected.declaredTotal === null ? 'Awaiting total' : selected.reconciled ? 'Reconciled' : `Diff: ${sym} ${selected.difference}`}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50/50 border-b border-slate-100 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Contributor</th>
                    <th className="text-left px-3 py-2.5 font-semibold">Matched Officer</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Amount ({sym})</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selected.contributions.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-2.5">
                        <input
                          disabled={!canEditRows}
                          value={c.contributorName}
                          onChange={(e) => updateContribution(c.id, { contributorName: e.target.value })}
                          className="w-full bg-transparent border-b border-transparent focus:border-[#12307D] focus:outline-none font-medium text-slate-900"
                        />
                        {c.isDuplicateWarning && (
                          <div className="text-[10px] text-amber-700 inline-flex items-center gap-0.5 mt-0.5">
                            <AlertTriangle className="w-3 h-3" /> Possible duplicate
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {c.isJoint ? (
                          <span className="text-slate-500 italic">Joint entry (unsplit)</span>
                        ) : (
                          <select
                            disabled={!canEditRows}
                            value={c.matchedOfficerId || ''}
                            onChange={(e) => {
                              const off = officers.find((o) => o.id === e.target.value);
                              updateContribution(c.id, {
                                matchedOfficerId: off?.id,
                                matchedOfficerName: off?.fullName,
                                matchedLocalAssembly: off?.localAssemblyName,
                                matchStatus: off ? 'MATCHED' : 'UNMATCHED',
                              });
                            }}
                            className="max-w-[180px] h-7 px-1.5 border border-slate-200 rounded-lg bg-white text-[11px]"
                          >
                            <option value="">Unmatched — pick officer</option>
                            {officers.map((o) => <option key={o.id} value={o.id}>{o.fullName}</option>)}
                          </select>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <input
                          disabled={!canEditRows}
                          type="number"
                          min={0}
                          value={c.amount}
                          onChange={(e) => updateContribution(c.id, { amount: Number(e.target.value || 0) })}
                          className="w-20 text-right tabular-nums border border-slate-200 rounded-lg px-2 py-1"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          disabled={!canEditRows}
                          onClick={() =>
                            updateContribution(c.id, {
                              paymentStatus: c.paymentStatus === 'Received & Verified' ? 'Declared' : 'Received & Verified',
                            })
                          }
                          className={`text-[11px] font-semibold cursor-pointer ${c.paymentStatus === 'Received & Verified' ? 'text-emerald-700' : 'text-slate-500'}`}
                        >
                          {c.paymentStatus}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Edit Welfare Event Details Modal */}
      <Modal open={editEventOpen} onClose={() => setEditEventOpen(false)} title="Edit Welfare Event Details" maxWidth="md">
        <form onSubmit={handleSaveEventDetails} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Event Title</label>
            <input required value={eventForm.title} onChange={(e) => setEventForm((p) => ({ ...p, title: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Event Type</label>
              <select value={eventForm.eventType} onChange={(e) => setEventForm((p) => ({ ...p, eventType: e.target.value as WelfareEventType }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                {WELFARE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Declared Total ({sym})</label>
              <input type="number" step="0.01" min="0" placeholder="Leave blank if undeclared" value={eventForm.declaredTotal} onChange={(e) => setEventForm((p) => ({ ...p, declaredTotal: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Recipient</label>
            <input value={eventForm.recipient} onChange={(e) => setEventForm((p) => ({ ...p, recipient: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Info</label>
            <input value={eventForm.paymentInfo} onChange={(e) => setEventForm((p) => ({ ...p, paymentInfo: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          {isSuperadmin && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Status (Superadmin Override)</label>
              <select value={eventForm.status} onChange={(e) => setEventForm((p) => ({ ...p, status: e.target.value as WelfareEvent['status'] }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
                <option value="Draft">Draft</option>
                <option value="Under Review">Under Review</option>
                <option value="Verified">Verified</option>
                <option value="Locked">Locked</option>
              </select>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              {isSuperadmin && (
                <button type="button" onClick={() => void handleDeleteEvent()} className="h-10 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditEventOpen(false)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Save Changes</button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
