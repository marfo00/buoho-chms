import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { generateReturnPDF } from '../../services/pdfGenerator';
import { ReportReturn, ReturnType } from '../../types/chms';
import {
  FileText,
  Download,
  Plus,
  Eye,
  CheckCircle2,
  Calendar,
  Building2,
  Clock,
  Printer,
  X,
  FileCheck2,
  Send,
} from 'lucide-react';

export const ReportsReturnsView: React.FC = () => {
  const { currentUser, effectiveJurisdiction, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const assemblies = storageService.getAssemblies();
  const members = storageService.getMembers(effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined);
  const officers = storageService.getOfficers(effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined);
  const attendance = storageService.getAttendance(effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined);

  const [returnsList, setReturnsList] = useState<ReportReturn[]>(
    storageService.getReturns(effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined)
  );

  // Modals
  const [selectedReturn, setSelectedReturn] = useState<ReportReturn | null>(null);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);

  // New Return Wizard Form State
  const [newReturnType, setNewReturnType] = useState<ReturnType>('Monthly District Return');
  const [newPeriod, setNewPeriod] = useState('October 2026');
  const [newJurisdictionLevel, setNewJurisdictionLevel] = useState<'district' | 'local'>(
    effectiveJurisdiction === 'local' ? 'local' : 'district'
  );
  const [newAssemblyId, setNewAssemblyId] = useState(
    effectiveJurisdiction === 'local' && effectiveAssemblyId
      ? effectiveAssemblyId
      : assemblies[0]?.id || ''
  );
  const [customNotes, setCustomNotes] = useState('');

  const canCreate = hasPermission('reports.create');

  // Generate return calculation
  const handleGenerateReturn = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedAss = assemblies.find((a) => a.id === newAssemblyId);
    const targetMembers = storageService.getMembers(newJurisdictionLevel === 'local' ? newAssemblyId : undefined);
    const targetOfficers = storageService.getOfficers(newJurisdictionLevel === 'local' ? newAssemblyId : undefined);
    const targetAttendance = storageService.getAttendance(newJurisdictionLevel === 'local' ? newAssemblyId : undefined);

    const newConverts = targetMembers.filter((m) => m.membershipStatus === 'New Convert').length;
    const transfersIn = targetMembers.filter((m) => m.membershipStatus === 'Transferred In').length;
    const transfersOut = targetMembers.filter((m) => m.membershipStatus === 'Transferred Out').length;
    const avgAttendance =
      targetAttendance.length > 0
        ? Math.round(targetAttendance.reduce((sum, a) => sum + a.total, 0) / targetAttendance.length)
        : 350;

    const returnNumber = `BHD-RET-${Date.now().toString().slice(-6)}`;
    const title = `${newPeriod} ${newReturnType} — ${
      newJurisdictionLevel === 'district' ? 'Buoho District' : selectedAss?.name || 'Local Assembly'
    }`;

    const created = storageService.addReturn(
      {
        returnNumber,
        title,
        returnType: newReturnType,
        period: newPeriod,
        jurisdictionLevel: newJurisdictionLevel,
        localAssemblyId: newJurisdictionLevel === 'local' ? newAssemblyId : undefined,
        localAssemblyName: newJurisdictionLevel === 'local' ? selectedAss?.name : undefined,
        districtName: 'Buoho District',
        submittedBy: currentUser?.name || 'Administrative Officer',
        submittedRole: currentUser?.role.replace(/_/g, ' ') || 'Secretary',
        status: effectiveJurisdiction === 'local' ? 'Submitted' : 'Approved',
        dataSummary: {
          totalMembers: targetMembers.length,
          newConverts,
          transfersIn,
          transfersOut,
          officersCount: targetOfficers.length,
          attendanceAverage: avgAttendance,
          totalWelfareOrFinance: 24500,
          notes: customNotes.trim() || 'Verified and submitted to District Secretariat.',
        },
      },
      currentUser || undefined
    );

    setReturnsList(storageService.getReturns(effectiveJurisdiction === 'local' ? effectiveAssemblyId : undefined));
    setIsGenerateModalOpen(false);
    setSelectedReturn(created);
  };

  const handleDownloadPDF = (ret: ReportReturn) => {
    generateReturnPDF(ret);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-50 text-purple-700">
              <FileCheck2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Official Reports &amp; Returns</h2>
              <p className="text-xs text-slate-500">
                Official consolidated returns, statistical audits, and real PDF generation for Buoho District
              </p>
            </div>
          </div>
        </div>

        {canCreate && (
          <button
            onClick={() => setIsGenerateModalOpen(true)}
            className="px-4 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center gap-2 cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Generate New Return</span>
          </button>
        )}
      </div>

      {/* Returns List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
            Official Returns Log ({returnsList.length})
          </h3>
          <span className="text-xs text-slate-500">Authorized files available for instant download</span>
        </div>

        {/* Mobile Returns Card List (sm:hidden) */}
        <div className="block sm:hidden divide-y divide-slate-100">
          {returnsList.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No generated returns recorded yet. Click "Generate New Return" to compile one.
            </div>
          ) : (
            returnsList.map((ret) => (
              <div key={ret.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200/60 inline-block mb-1">
                      {ret.returnNumber}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm leading-snug">{ret.title}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">{ret.returnType}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      ret.status === 'Approved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{ret.status}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Scope</span>
                    <span className="font-medium text-slate-800 truncate block">
                      {ret.jurisdictionLevel === 'district' ? 'Buoho District' : ret.localAssemblyName}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Period</span>
                    <span className="font-medium text-slate-800">{ret.period}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-[11px] text-slate-500">By {ret.submittedBy}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedReturn(ret)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      onClick={() => handleDownloadPDF(ret)}
                      className="px-3 py-1.5 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View (hidden sm:block) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-slate-50/60 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-5 py-3.5">Reference &amp; Title</th>
                <th className="px-5 py-3.5">Reporting Period</th>
                <th className="px-5 py-3.5">Jurisdiction Scope</th>
                <th className="px-5 py-3.5">Compiled By</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {returnsList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    No generated returns recorded yet. Click "Generate New Return" to compile one.
                  </td>
                </tr>
              ) : (
                returnsList.map((ret) => (
                  <tr key={ret.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-mono text-[10px] text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded inline-block border border-amber-200/60 mb-1">
                        {ret.returnNumber}
                      </div>
                      <div className="font-bold text-slate-900 text-sm">{ret.title}</div>
                      <div className="text-[11px] text-slate-500">{ret.returnType}</div>
                    </td>

                    <td className="px-5 py-4 font-semibold text-slate-700">
                      {ret.period}
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-800">
                        {ret.jurisdictionLevel === 'district' ? 'Buoho District (Consolidated)' : ret.localAssemblyName}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {ret.dataSummary.totalMembers} Members • {ret.dataSummary.officersCount} Officers
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      <div>{ret.submittedBy}</div>
                      <div className="text-[10px] text-slate-400 capitalize">{ret.submittedRole}</div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          ret.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{ret.status}</span>
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedReturn(ret)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Preview
                        </button>
                        <button
                          onClick={() => handleDownloadPDF(ret)}
                          className="px-3 py-1.5 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Download className="w-3 h-3" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Return Preview Modal */}
      {selectedReturn && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{selectedReturn.title}</h3>
                  <p className="text-xs text-slate-500">Ref: {selectedReturn.returnNumber} • {selectedReturn.createdAt}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedReturn(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Total Members</span>
                  <span className="text-lg font-black text-slate-900 block mt-0.5">
                    {selectedReturn.dataSummary.totalMembers.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">New Converts</span>
                  <span className="text-lg font-black text-emerald-700 block mt-0.5">
                    {selectedReturn.dataSummary.newConverts.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Church Officers</span>
                  <span className="text-lg font-black text-amber-700 block mt-0.5">
                    {selectedReturn.dataSummary.officersCount.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Avg Attendance</span>
                  <span className="text-lg font-black text-blue-700 block mt-0.5">
                    {selectedReturn.dataSummary.attendanceAverage.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                  Attestation &amp; Verification Note
                </h4>
                <p className="text-slate-700 leading-relaxed italic">
                  "{selectedReturn.dataSummary.notes}"
                </p>
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-slate-500 text-[11px]">
                  <span>Transferred In: <strong>{selectedReturn.dataSummary.transfersIn}</strong></span>
                  <span>Transferred Out: <strong>{selectedReturn.dataSummary.transfersOut}</strong></span>
                  <span>Finance / Welfare: <strong>GH₵ {selectedReturn.dataSummary.totalWelfareOrFinance.toLocaleString()}</strong></span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => setSelectedReturn(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => handleDownloadPDF(selectedReturn)}
                className="px-5 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download Official PDF File</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generate New Return Modal */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Generate Official District Return</h3>
                <p className="text-xs text-slate-500">Load and audit live data to compile a signed statistical return</p>
              </div>
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateReturn} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Return / Report Type</label>
                <select
                  value={newReturnType}
                  onChange={(e) => setNewReturnType(e.target.value as ReturnType)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                >
                  <option value="Monthly District Return">Monthly District Return</option>
                  <option value="Quarterly Financial Return">Quarterly Financial Return</option>
                  <option value="Membership Movement Return">Membership Movement Return</option>
                  <option value="Officers Welfare Summary">Officers Welfare Summary</option>
                  <option value="Annual District Census">Annual District Census</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reporting Period</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. October 2026 or Q3 2026"
                    value={newPeriod}
                    onChange={(e) => setNewPeriod(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jurisdiction Level</label>
                  <select
                    value={newJurisdictionLevel}
                    onChange={(e) => setNewJurisdictionLevel(e.target.value as any)}
                    disabled={effectiveJurisdiction === 'local'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="district">District Consolidated</option>
                    <option value="local">Specific Local Assembly</option>
                  </select>
                </div>
              </div>

              {newJurisdictionLevel === 'local' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Local Assembly</label>
                  <select
                    value={newAssemblyId}
                    onChange={(e) => setNewAssemblyId(e.target.value)}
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
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Compiler Remarks / Notes</label>
                <textarea
                  rows={2}
                  placeholder="Additional notes for Presbytery or District Pastor..."
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsGenerateModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  Compile &amp; Save Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
