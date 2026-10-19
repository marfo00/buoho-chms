import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { extractWelfareContributions, ExtractedWelfareResult } from '../../services/welfareExtractor';
import { generateWelfareEventPDF } from '../../services/pdfGenerator';
import { ChurchOfficer, WelfareContribution, WelfareEvent, WelfareEventType } from '../../types/chms';
import { SAMPLE_WHATSAPP_TEXT } from '../../data/mockData';
import { PersonAvatar } from '../common/PersonAvatar';
import {
  HeartHandshake,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Lock,
  Download,
  Plus,
  RefreshCw,
  Search,
  Users,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
  X,
  History,
  Check,
} from 'lucide-react';

export const OfficersWelfareView: React.FC = () => {
  const { currentUser, hasPermission } = useAuth();
  const officers = storageService.getOfficers();
  const [welfareEvents, setWelfareEvents] = useState<WelfareEvent[]>(storageService.getWelfareEvents());

  const [activeTab, setActiveTab] = useState<'events' | 'import' | 'officer_history'>('events');
  const [selectedEvent, setSelectedEvent] = useState<WelfareEvent | null>(welfareEvents[0] || null);

  // Smart WhatsApp Import State
  const [whatsAppText, setWhatsAppText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedDraft, setExtractedDraft] = useState<ExtractedWelfareResult | null>(null);
  const [importEventTitle, setImportEventTitle] = useState('');

  // Officer History Tab state
  const [selectedOfficerId, setSelectedOfficerId] = useState<string>(officers[0]?.id || '');

  const canCreate = hasPermission('welfare.create');
  const canVerify = hasPermission('welfare.verify');

  // Trigger Smart AI / Pattern Extraction
  const handleExtract = async () => {
    if (!whatsAppText.trim()) return;
    setIsExtracting(true);

    try {
      const result = await extractWelfareContributions(whatsAppText, officers);
      setExtractedDraft(result);
      setImportEventTitle(`${result.eventType} Welfare for ${result.recipient}`);
    } catch (err) {
      console.error('Extraction failed:', err);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleLoadSample = () => {
    setWhatsAppText(SAMPLE_WHATSAPP_TEXT);
  };

  // Toggle contribution verified received status in draft
  const handleToggleDraftPayment = (index: number) => {
    if (!extractedDraft) return;
    const updated = [...extractedDraft.contributions];
    const curr = updated[index];
    updated[index] = {
      ...curr,
      paymentStatus: curr.paymentStatus === 'Received & Verified' ? 'Declared' : 'Received & Verified',
    };
    setExtractedDraft({
      ...extractedDraft,
      contributions: updated,
    });
  };

  // Commit extracted welfare draft into official records
  const handleSaveWelfareEvent = (status: 'Draft' | 'Verified' | 'Locked') => {
    if (!extractedDraft) return;

    const newEvent: WelfareEvent = {
      id: `welf-${Date.now()}`,
      title: importEventTitle || `${extractedDraft.eventType} Welfare for ${extractedDraft.recipient}`,
      eventType: extractedDraft.eventType,
      recipient: extractedDraft.recipient,
      declaredTotal: extractedDraft.declaredTotal || extractedDraft.calculatedTotal,
      calculatedTotal: extractedDraft.calculatedTotal,
      reconciled: extractedDraft.reconciled,
      difference: extractedDraft.difference,
      paymentInfo: extractedDraft.paymentInfo,
      rawWhatsAppText: extractedDraft.rawText,
      status,
      lockedAt: status === 'Locked' ? new Date().toISOString() : undefined,
      lockedBy: status === 'Locked' ? currentUser?.name : undefined,
      createdAt: new Date().toISOString().split('T')[0],
      districtId: 'dist-buoho',
      contributions: extractedDraft.contributions,
    };

    storageService.saveWelfareEvent(newEvent, currentUser || undefined);
    const updated = storageService.getWelfareEvents();
    setWelfareEvents(updated);
    setSelectedEvent(newEvent);
    setActiveTab('events');
    // Clear draft
    setExtractedDraft(null);
    setWhatsAppText('');
  };

  // Download PDF
  const handleDownloadPDF = (event: WelfareEvent) => {
    generateWelfareEventPDF(event);
  };

  // Lock an existing verified event
  const handleLockExistingEvent = (event: WelfareEvent) => {
    const locked: WelfareEvent = {
      ...event,
      status: 'Locked',
      lockedAt: new Date().toISOString(),
      lockedBy: currentUser?.name,
    };
    storageService.saveWelfareEvent(locked, currentUser || undefined);
    setWelfareEvents(storageService.getWelfareEvents());
    setSelectedEvent(locked);
  };

  // Compute officer history
  const selectedOfficer = officers.find((o) => o.id === selectedOfficerId);
  const officerContributionsGiven: { eventTitle: string; amount: number; date: string; status: string }[] = [];
  const officerBenefitsReceived: { eventTitle: string; totalAmount: number; date: string; status: string }[] = [];

  welfareEvents.forEach((evt) => {
    // Received check
    if (
      selectedOfficer &&
      evt.recipient.toLowerCase().includes(selectedOfficer.fullName.toLowerCase().replace(/^(ps|eld|dns|dcn)\.?\s+/i, ''))
    ) {
      officerBenefitsReceived.push({
        eventTitle: evt.title,
        totalAmount: evt.calculatedTotal,
        date: evt.createdAt,
        status: evt.status,
      });
    }

    // Given check
    evt.contributions.forEach((c) => {
      if (c.matchedOfficerId === selectedOfficerId) {
        officerContributionsGiven.push({
          eventTitle: evt.title,
          amount: c.amount,
          date: evt.createdAt,
          status: c.paymentStatus,
        });
      }
    });
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <HeartHandshake className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Officers Welfare Management</h2>
              <p className="text-xs text-slate-500">
                Official retirement, bereavement &amp; medical welfare reconciliation with Smart WhatsApp parsing
              </p>
            </div>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="bg-slate-100 p-1 rounded-xl flex flex-wrap gap-1 text-xs font-semibold w-full md:w-auto">
          <button
            onClick={() => setActiveTab('events')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all text-center cursor-pointer ${
              activeTab === 'events' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Welfare Records
          </button>
          {canCreate && (
            <button
              onClick={() => setActiveTab('import')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'import'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'text-amber-800 hover:text-amber-900 font-bold'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Smart WhatsApp Import</span>
            </button>
          )}
          <button
            onClick={() => setActiveTab('officer_history')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all text-center cursor-pointer ${
              activeTab === 'officer_history' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Officer Ledger
          </button>
        </div>
      </div>

      {/* TAB 1: WELFARE RECORDS & AUDITED EVENTS */}
      {activeTab === 'events' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Events Sidebar list */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-900 text-sm">Welfare Events ({welfareEvents.length})</h3>
              {canCreate && (
                <button
                  onClick={() => setActiveTab('import')}
                  className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Event</span>
                </button>
              )}
            </div>

            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {welfareEvents.map((event) => {
                const isSelected = selectedEvent?.id === event.id;
                return (
                  <div
                    key={event.id}
                    onClick={() => setSelectedEvent(event)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer text-xs ${
                      isSelected
                        ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-400/20'
                        : 'bg-slate-50/60 border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-900 text-sm truncate">{event.recipient}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          event.status === 'Locked'
                            ? 'bg-slate-900 text-amber-400'
                            : event.status === 'Verified'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {event.status}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 line-clamp-1">{event.title}</div>

                    <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between font-mono">
                      <span className="font-extrabold text-slate-900">
                        GH₵ {event.calculatedTotal.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-500 font-sans">
                        {event.contributions.length} Contributors
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Event Details & Contributors Table */}
          {selectedEvent ? (
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-6">
              {/* Event Header Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase mb-1">
                    <span>{selectedEvent.eventType}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{selectedEvent.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Beneficiary: <strong className="text-slate-800">{selectedEvent.recipient}</strong> • Recorded {selectedEvent.createdAt}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadPDF(selectedEvent)}
                    className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>

                  {canVerify && selectedEvent.status !== 'Locked' && (
                    <button
                      onClick={() => handleLockExistingEvent(selectedEvent)}
                      className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Lock Official Record</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Reconciliation Status Card */}
              <div
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  selectedEvent.reconciled
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50/80 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {selectedEvent.reconciled ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold text-sm">
                      {selectedEvent.reconciled
                        ? 'TOTAL RECONCILED — Balanced & Verified'
                        : `DISCREPANCY DETECTED: GH₵ ${Math.abs(selectedEvent.difference).toFixed(2)}`}
                    </div>
                    <div className="text-[11px] opacity-80">
                      Declared in WhatsApp: GH₵ {selectedEvent.declaredTotal.toLocaleString()} | Calculated from rows: GH₵ {selectedEvent.calculatedTotal.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold tracking-wider opacity-70 block">Disbursed Via</span>
                  <span className="font-semibold">{selectedEvent.paymentInfo}</span>
                </div>
              </div>

              {/* Itemized Contributor Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Contributor Roster ({selectedEvent.contributions.length})
                  </h4>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Traceable to source WhatsApp message
                  </span>
                </div>

                <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white">
                  {/* Mobile Contributor Cards (sm:hidden) */}
                  <div className="block sm:hidden divide-y divide-slate-100">
                    {selectedEvent.contributions.map((c, idx) => {
                      const matchedOfficer = officers.find(
                        (o) => o.id === c.matchedOfficerId || o.fullName === c.matchedOfficerName
                      );
                      return (
                        <div key={c.id || idx} className="p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <PersonAvatar
                                photoUrl={matchedOfficer?.photoUrl}
                                name={c.matchedOfficerName || c.contributorName}
                                role={matchedOfficer?.officerRole}
                                size="sm"
                              />
                              <div>
                                <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                                  <span>{c.contributorName}</span>
                                </div>
                                {c.isJoint && (
                                  <span className="text-[9px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded mt-0.5 inline-block border border-blue-200">
                                    Joint Contribution
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="font-mono font-black text-xs text-slate-900 shrink-0">
                              GH₵ {c.amount.toFixed(2)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] pt-1">
                            {c.matchStatus === 'MATCHED' || c.matchStatus === 'JOINT' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="truncate max-w-[150px]">{c.matchedOfficerName}</span>
                              </span>
                            ) : (
                              <span className="text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">
                                External Member
                              </span>
                            )}

                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                c.paymentStatus === 'Received & Verified'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {c.paymentStatus}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table View (hidden sm:block) */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[560px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                        <tr>
                          <th className="px-4 py-3">#</th>
                          <th className="px-4 py-3">Contributor Name</th>
                          <th className="px-4 py-3">Directory Match</th>
                          <th className="px-4 py-3">Amount (GH₵)</th>
                          <th className="px-4 py-3">Payment Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedEvent.contributions.map((c, idx) => {
                          const matchedOfficer = officers.find(
                            (o) => o.id === c.matchedOfficerId || o.fullName === c.matchedOfficerName
                          );
                          return (
                            <tr key={c.id || idx} className="hover:bg-slate-50/60">
                              <td className="px-4 py-3 text-slate-400 font-mono">{idx + 1}</td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <PersonAvatar
                                    photoUrl={matchedOfficer?.photoUrl}
                                    name={c.matchedOfficerName || c.contributorName}
                                    role={matchedOfficer?.officerRole}
                                    size="sm"
                                  />
                                  <div>
                                    <div className="font-bold text-slate-900">{c.contributorName}</div>
                                    {c.isJoint && (
                                      <span className="text-[9px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                                        Joint Contribution
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                {c.matchStatus === 'MATCHED' || c.matchStatus === 'JOINT' ? (
                                  <div className="flex items-center gap-1.5 text-emerald-700 font-medium text-[11px]">
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>{c.matchedOfficerName}</span>
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-slate-500 text-[11px] bg-slate-100 px-2 py-0.5 rounded">
                                    Unmatched / Member
                                  </span>
                                )}
                              </td>
                            <td className="px-4 py-3 font-mono font-bold text-slate-900">
                              GH₵ {c.amount.toFixed(2)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  c.paymentStatus === 'Received & Verified'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {c.paymentStatus}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Raw WhatsApp Source Accordion */}
              <details className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <summary className="font-semibold text-slate-700 cursor-pointer flex items-center justify-between">
                  <span>View Original Source WhatsApp Message</span>
                  <span className="text-[10px] text-slate-400">Click to expand audit trace</span>
                </summary>
                <pre className="mt-3 p-3 bg-white border border-slate-200 rounded-lg text-slate-700 font-mono text-[11px] whitespace-pre-wrap overflow-x-auto">
                  {selectedEvent.rawWhatsAppText}
                </pre>
              </details>
            </div>
          ) : (
            <div className="lg:col-span-2 bg-white rounded-2xl p-12 text-center text-slate-400 border border-slate-200">
              Select a welfare event to view records or start an import.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SMART WHATSAPP IMPORT WORKFLOW */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-amber-400/20 text-amber-900 font-bold text-xs">
                    STEP 1
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">Paste WhatsApp Contribution Message</h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Copy message directly from WhatsApp welfare group. Our smart engine parses contributors, amounts, and reconciles against the declared total.
                </p>
              </div>

              <button
                type="button"
                onClick={handleLoadSample}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer self-start"
              >
                Load Sample WhatsApp Text
              </button>
            </div>

            <div className="mt-4">
              <textarea
                rows={7}
                placeholder="Paste officers welfare contribution message here...
e.g.
OFFICERS WELFARE (RETIREMENT)
Recipient: Dns. Ernestina Nketiah
Contributions:
1. Ps. Thomas & Mrs. Eva Appiah — 250
2. Eld. Kwame Mensah — 200
...
Total: GH₵2,180
MoMo: 0244123456"
                value={whatsAppText}
                onChange={(e) => setWhatsAppText(e.target.value)}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={isExtracting || !whatsAppText.trim()}
                onClick={handleExtract}
                className="px-6 py-2.5 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-md disabled:opacity-50 cursor-pointer"
              >
                {isExtracting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Analyzing &amp; Matching Against Officers Directory...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Run Smart Extraction &amp; Reconciliation</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* STEP 2 & 3: EXTRACTED DRAFT REVIEW & RECONCILIATION */}
          {extractedDraft && (
            <div className="bg-white rounded-2xl p-6 border border-amber-300 shadow-md space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase mb-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>AI Extracted Draft (Awaiting Human Review)</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900">
                    {extractedDraft.eventType} Welfare for {extractedDraft.recipient}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Review and confirm extracted rows. AI draft is NOT committed to official books until you approve.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSaveWelfareEvent('Draft')}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
                  >
                    Save Draft
                  </button>
                  <button
                    onClick={() => handleSaveWelfareEvent('Verified')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify &amp; Commit Official Record</span>
                  </button>
                </div>
              </div>

              {/* Reconciliation Status Alert */}
              <div
                className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs ${
                  extractedDraft.reconciled
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-rose-50 border-rose-200 text-rose-950'
                }`}
              >
                <div className="flex items-center gap-3">
                  {extractedDraft.reconciled ? (
                    <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
                      <Check className="w-5 h-5" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center font-bold shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                  )}

                  <div>
                    <div className="font-extrabold text-sm">
                      {extractedDraft.reconciled
                        ? 'TOTAL RECONCILED (Matches Declared Total)'
                        : `DISCREPANCY DETECTED: GH₵ ${Math.abs(extractedDraft.difference).toFixed(2)}`}
                    </div>
                    <div className="text-[11px] opacity-80">
                      {extractedDraft.reconciled
                        ? `Extracted sum of all ${extractedDraft.contributions.length} rows equals exactly the declared total of GH₵ ${extractedDraft.calculatedTotal.toLocaleString()}.`
                        : `Declared Total: GH₵ ${extractedDraft.declaredTotal?.toLocaleString()} vs Calculated Sum: GH₵ ${extractedDraft.calculatedTotal.toLocaleString()}. Review individual rows.`}
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 self-end md:self-auto font-mono text-right">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Declared</span>
                    <strong className="text-sm">GH₵ {extractedDraft.declaredTotal?.toLocaleString() || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Calculated</span>
                    <strong className="text-sm text-emerald-700">GH₵ {extractedDraft.calculatedTotal.toLocaleString()}</strong>
                  </div>
                </div>
              </div>

              {/* Extracted Contributions Table */}
              <div>
                <div className="flex items-center justify-between mb-3 text-xs">
                  <h4 className="font-bold uppercase tracking-wider text-slate-700">
                    Extracted Contributor Rows ({extractedDraft.contributions.length})
                  </h4>
                  <span className="text-slate-500">
                    Click "Toggle Payment" to switch between Declared and Received
                  </span>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {/* Mobile Draft Cards (sm:hidden) */}
                  <div className="block sm:hidden divide-y divide-slate-100">
                    {extractedDraft.contributions.map((c, idx) => (
                      <div key={idx} className="p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-400 font-mono">#{idx + 1}</span>
                              <span>{c.contributorName}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate max-w-[220px]">
                              {c.rawLine}
                            </div>
                          </div>
                          <span className="font-mono font-black text-xs text-slate-900 shrink-0">
                            GH₵ {c.amount.toFixed(2)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] pt-1">
                          {c.matchStatus === 'MATCHED' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[10px]">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="truncate max-w-[130px]">{c.matchedOfficerName}</span>
                            </span>
                          ) : c.matchStatus === 'JOINT' ? (
                            <span className="text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded font-semibold text-[10px]">
                              Joint
                            </span>
                          ) : (
                            <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded font-bold text-[10px]">
                              Unmatched
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleToggleDraftPayment(idx)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                              c.paymentStatus === 'Received & Verified'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {c.paymentStatus}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Draft Table (hidden sm:block) */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[580px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                        <tr>
                          <th className="px-4 py-3">#</th>
                          <th className="px-4 py-3">Raw Line / Contributor</th>
                          <th className="px-4 py-3">Officer Directory Match</th>
                          <th className="px-4 py-3">Amount</th>
                          <th className="px-4 py-3">Payment State</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {extractedDraft.contributions.map((c, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/60">
                            <td className="px-4 py-3 text-slate-400 font-mono">{idx + 1}</td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-900">{c.contributorName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{c.rawLine}</div>
                            </td>
                            <td className="px-4 py-3">
                              {c.matchStatus === 'MATCHED' ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-medium text-[11px]">
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>MATCHED: {c.matchedOfficerName}</span>
                                </span>
                              ) : c.matchStatus === 'JOINT' ? (
                                <span className="inline-flex items-center gap-1 text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded font-medium text-[11px]">
                                  <span>JOINT: {c.contributorName}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-medium text-[11px]">
                                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                                  <span>UNMATCHED — REVIEW REQUIRED</span>
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono font-bold text-slate-900">
                              GH₵ {c.amount.toFixed(2)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  c.paymentStatus === 'Received & Verified'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {c.paymentStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleToggleDraftPayment(idx)}
                                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                              >
                                Toggle Payment
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: OFFICER WELFARE LEDGER & HISTORY */}
      {activeTab === 'officer_history' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Individual Officer Welfare History</h3>
              <p className="text-xs text-slate-500">
                Track cumulative contributions given and welfare benefits received by any officer
              </p>
            </div>

            {/* Officer Select */}
            <div className="w-72">
              <select
                value={selectedOfficerId}
                onChange={(e) => setSelectedOfficerId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                {officers.map((off) => (
                  <option key={off.id} value={off.id}>
                    {off.fullName} ({off.officerRole} - {off.localAssemblyName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedOfficer && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Contributions Given */}
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm">Contributions Made</h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-xs">
                    {officerContributionsGiven.length} Events
                  </span>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {officerContributionsGiven.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs">
                      No recorded contributions for this officer yet.
                    </div>
                  ) : (
                    officerContributionsGiven.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-white rounded-lg border border-slate-200 text-xs flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-slate-800">{item.eventTitle}</div>
                          <div className="text-[10px] text-slate-400">{item.date} • {item.status}</div>
                        </div>
                        <div className="font-mono font-bold text-slate-900">
                          GH₵ {item.amount.toFixed(2)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Welfare Benefits Received */}
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm">Welfare Packages Received</h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                    {officerBenefitsReceived.length} Events
                  </span>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {officerBenefitsReceived.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs">
                      No welfare packages disbursed to this officer to date.
                    </div>
                  ) : (
                    officerBenefitsReceived.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-white rounded-lg border border-slate-200 text-xs flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-slate-800">{item.eventTitle}</div>
                          <div className="text-[10px] text-slate-400">{item.date} • Status: {item.status}</div>
                        </div>
                        <div className="font-mono font-bold text-emerald-700">
                          GH₵ {item.totalAmount.toFixed(2)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
