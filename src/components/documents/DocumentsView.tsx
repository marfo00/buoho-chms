import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileText, FolderOpen, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { generateTemplatePdf } from '../../services/pdfGenerator';
import { uploadOfficialDocument, deleteStoredFile } from '../../services/firebaseStorageService';
import { canSyncFirestore } from '../../services/firestoreService';
import { DocumentRecord, MinutesRecord, ReportTemplate } from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

const MAX_INLINE_FILE_BYTES = 1.5 * 1024 * 1024; // 1.5MB local storage safety limit

export const DocumentsView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const { currentUser, effectiveAssemblyId, effectiveRole, hasPermission } = useAuth();
  const { notify, confirm } = useToast();

  const isSuperadmin = effectiveRole === 'superadmin';
  const [tab, setTab] = useState<'minutes' | 'files' | 'templates'>('minutes');
  const [minutes, setMinutes] = useState<MinutesRecord[]>(() => storageService.getMinutes());
  const [docs, setDocs] = useState<DocumentRecord[]>(() => storageService.getDocuments());
  const [templates] = useState<ReportTemplate[]>(() => storageService.getReportTemplates());

  const [minOpen, setMinOpen] = useState(false);
  const [editingMinutes, setEditingMinutes] = useState<MinutesRecord | null>(null);
  const [docOpen, setDocOpen] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<ReportTemplate | null>(null);
  const [templateValues, setTemplateValues] = useState<Record<string, string>>({});

  const assemblies = storageService.getAssemblies();
  const canManage = isSuperadmin || hasPermission('documents.manage');

  const [minForm, setMinForm] = useState({
    title: '',
    meetingType: 'District Council' as MinutesRecord['meetingType'],
    meetingDate: new Date().toISOString().slice(0, 10),
    venue: '',
    chairperson: '',
    secretary: currentUser?.name || '',
    agenda: '',
    discussion: '',
    decisions: '',
    status: 'Draft' as MinutesRecord['status'],
  });

  const [docForm, setDocForm] = useState<{
    title: string;
    category: DocumentRecord['category'];
    visibility: DocumentRecord['visibility'];
    description: string;
    fileName: string;
    fileType: string;
    fileSizeBytes: number;
    storagePath?: string;
    dataUrl?: string;
  }>({
    title: '',
    category: 'Official Letter',
    visibility: 'district',
    description: '',
    fileName: '',
    fileType: '',
    fileSizeBytes: 0,
  });

  useEffect(() => {
    const reload = () => {
      setMinutes(storageService.getMinutes());
      setDocs(storageService.getDocuments());
    };
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const q = searchQuery.trim().toLowerCase();
  const scopedMinutes = useMemo(
    () => minutes.filter((m) => (!effectiveAssemblyId || m.localAssemblyId === effectiveAssemblyId) && (!q || `${m.title} ${m.meetingType}`.toLowerCase().includes(q))),
    [minutes, effectiveAssemblyId, q]
  );
  const scopedDocs = useMemo(
    () => docs.filter((d) => (!effectiveAssemblyId || !d.localAssemblyId || d.localAssemblyId === effectiveAssemblyId) && (!q || `${d.title} ${d.fileName} ${d.category}`.toLowerCase().includes(q))),
    [docs, effectiveAssemblyId, q]
  );

  const openCreateMinutes = () => {
    setEditingMinutes(null);
    setMinForm({
      title: '',
      meetingType: 'District Council',
      meetingDate: new Date().toISOString().slice(0, 10),
      venue: '',
      chairperson: '',
      secretary: currentUser?.name || '',
      agenda: '',
      discussion: '',
      decisions: '',
      status: 'Draft',
    });
    setMinOpen(true);
  };

  const openEditMinutes = (m: MinutesRecord) => {
    setEditingMinutes(m);
    setMinForm({
      title: m.title,
      meetingType: m.meetingType,
      meetingDate: m.meetingDate,
      venue: m.venue || '',
      chairperson: m.chairperson,
      secretary: m.secretary,
      agenda: m.agenda,
      discussion: m.discussion,
      decisions: m.decisions,
      status: m.status,
    });
    setMinOpen(true);
  };

  const handleSaveMinutes = (e: React.FormEvent) => {
    e.preventDefault();
    const asm = effectiveAssemblyId ? assemblies.find((a) => a.id === effectiveAssemblyId) : undefined;
    const now = new Date().toISOString();
    const nextStatus = isSuperadmin ? minForm.status : (editingMinutes?.status || 'Draft');
    storageService.saveMinutes(
      editingMinutes
        ? {
            ...editingMinutes,
            title: minForm.title.trim(),
            meetingType: minForm.meetingType,
            meetingDate: minForm.meetingDate,
            venue: minForm.venue.trim() || undefined,
            chairperson: minForm.chairperson.trim(),
            secretary: minForm.secretary.trim(),
            agenda: minForm.agenda.trim(),
            discussion: minForm.discussion.trim(),
            decisions: minForm.decisions.trim(),
            status: nextStatus,
            approvedBy: nextStatus === 'Approved' ? (editingMinutes.approvedBy || currentUser?.name) : undefined,
            approvedAt: nextStatus === 'Approved' ? (editingMinutes.approvedAt || now) : undefined,
            updatedAt: now,
          }
        : {
            id: `min-${Date.now().toString(36)}`,
            referenceNumber: `MIN-${now.slice(0, 10).replace(/-/g, '')}-${String(minutes.length + 1).padStart(2, '0')}`,
            title: minForm.title.trim(),
            meetingType: minForm.meetingType,
            meetingDate: minForm.meetingDate,
            districtId: 'dist-buoho',
            localAssemblyId: asm?.id,
            localAssemblyName: asm?.name,
            venue: minForm.venue.trim() || undefined,
            chairperson: minForm.chairperson.trim(),
            secretary: minForm.secretary.trim(),
            attendees: [],
            agenda: minForm.agenda.trim(),
            discussion: minForm.discussion.trim(),
            decisions: minForm.decisions.trim(),
            actionItems: [],
            status: 'Draft',
            createdAt: now,
            updatedAt: now,
          },
      currentUser
    );
    setMinOpen(false);
    setEditingMinutes(null);
    notify(editingMinutes ? 'Meeting minutes updated.' : 'Meeting minutes saved.', 'success');
  };

  const handleDeleteMinutes = async (m: MinutesRecord) => {
    const ok = await confirm({
      title: 'Delete Meeting Minutes',
      message: `Permanently delete "${m.title}" (${m.referenceNumber})?`,
      confirmLabel: 'Delete Minutes',
      destructive: true,
    });
    if (!ok) return;
    storageService.deleteMinutes(m.id, currentUser);
    if (editingMinutes?.id === m.id) {
      setMinOpen(false);
      setEditingMinutes(null);
    }
    notify('Meeting minutes removed.', 'info');
  };

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    if (canSyncFirestore()) {
      try {
        const tempId = `doc-${Date.now().toString(36)}`;
        const uploaded = await uploadOfficialDocument('dist-buoho', effectiveAssemblyId, tempId, file);
        setDocForm((p) => ({
          ...p,
          title: p.title || file.name.replace(/\.[^.]+$/, ''),
          fileName: uploaded.fileName,
          fileType: uploaded.fileType,
          fileSizeBytes: uploaded.fileSizeBytes,
          storagePath: uploaded.storagePath,
          dataUrl: uploaded.downloadUrl,
        }));
        notify('File uploaded to Firebase Storage.', 'success');
        return;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Firebase Storage upload failed.', 'error');
        return;
      }
    }
    if (file.size > MAX_INLINE_FILE_BYTES) {
      notify('File exceeds 1.5 MB local storage limit. Sign in with Firebase Storage enabled for larger files.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDocForm((p) => ({
        ...p,
        title: p.title || file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSizeBytes: file.size,
        dataUrl: String(reader.result),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.fileName) {
      notify('Please choose a file to upload.', 'error');
      return;
    }
    const asm = effectiveAssemblyId ? assemblies.find((a) => a.id === effectiveAssemblyId) : undefined;
    storageService.saveDocument(
      {
        id: `doc-${Date.now().toString(36)}`,
        title: docForm.title.trim(),
        category: docForm.category,
        fileName: docForm.fileName,
        fileType: docForm.fileType,
        fileSizeBytes: docForm.fileSizeBytes,
        storagePath: docForm.storagePath,
        dataUrl: docForm.dataUrl,
        districtId: 'dist-buoho',
        localAssemblyId: asm?.id,
        localAssemblyName: asm?.name,
        visibility: docForm.visibility,
        description: docForm.description.trim() || undefined,
        uploadedBy: currentUser?.name || '',
        createdAt: new Date().toISOString(),
      },
      currentUser
    );
    setDocOpen(false);
    setDocForm({ title: '', category: 'Official Letter', visibility: 'district', description: '', fileName: '', fileType: '', fileSizeBytes: 0 });
    notify('Document archived.', 'success');
  };

  const handleDeleteDoc = async (doc: DocumentRecord) => {
    const ok = await confirm({
      title: 'Delete Document',
      message: `Remove "${doc.title}" from the repository?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    if (doc.storagePath && canSyncFirestore()) {
      await deleteStoredFile(doc.storagePath).catch(() => undefined);
    }
    storageService.deleteDocument(doc.id, currentUser);
    notify('Document removed.', 'info');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1 bg-white border border-slate-200 p-1 rounded-xl w-fit">
          {(
            [
              { id: 'minutes', label: 'Minutes' },
              { id: 'files', label: 'Documents' },
              { id: 'templates', label: 'Templates' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === t.id ? 'bg-[#0B1B4F] text-white' : 'text-slate-600'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          {canManage && tab === 'minutes' && (
            <button type="button" onClick={openCreateMinutes} className="h-9 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> New Minutes
            </button>
          )}
          {canManage && tab === 'files' && (
            <button type="button" onClick={() => setDocOpen(true)} className="h-9 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#F8C300]" /> Upload Document
            </button>
          )}
        </div>
      </div>

      {tab === 'minutes' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {scopedMinutes.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              <FileText className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              No meeting minutes recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {scopedMinutes.map((m) => (
                <div key={m.id} className="px-5 py-4 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-sm font-bold text-slate-900">{m.title}</span>
                      <span className="ml-2 text-xs font-mono text-slate-500">{m.meetingDate}</span>
                    </div>
                    {canManage && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditMinutes(m)}
                          className="p-1.5 text-slate-500 hover:text-[#12307D] rounded-lg hover:bg-slate-100 cursor-pointer"
                          title="Edit minutes"
                          aria-label={`Edit ${m.title}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {isSuperadmin && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteMinutes(m)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                            title="Delete minutes"
                            aria-label={`Delete ${m.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">{m.referenceNumber} &middot; {m.meetingType} &middot; Chair: {m.chairperson || '—'} &middot; {m.status}</div>
                  {m.decisions && <p className="text-xs text-slate-700 pt-1"><span className="font-semibold">Decisions:</span> {m.decisions}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'files' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {scopedDocs.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              <FolderOpen className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              No documents uploaded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {scopedDocs.map((d) => (
                <div key={d.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{d.title}</div>
                    <div className="text-xs text-slate-500 truncate">{d.category} &middot; {d.fileName} &middot; {(d.fileSizeBytes / 1024).toFixed(1)} KB</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {d.dataUrl && (
                      <a href={d.dataUrl} download={d.fileName} className="h-8 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> Save
                      </a>
                    )}
                    {canManage && (
                      <button type="button" onClick={() => void handleDeleteDoc(d)} className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer" aria-label="Delete document">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {templates.map((tpl) => (
            <div key={tpl.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#12307D]">{tpl.category}</div>
                <h4 className="text-base font-bold text-slate-900 mt-1">{tpl.name}</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{tpl.description}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTemplate(tpl);
                  setTemplateValues({});
                }}
                className="h-9 px-3.5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl w-fit cursor-pointer"
              >
                Use Template &amp; Export PDF
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={minOpen}
        onClose={() => { setMinOpen(false); setEditingMinutes(null); }}
        title={editingMinutes ? `Edit ${editingMinutes.referenceNumber}` : 'Create Meeting Minutes'}
        maxWidth="xl"
      >
        <form onSubmit={handleSaveMinutes} className="space-y-3 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Meeting Title *" value={minForm.title} onChange={(e) => setMinForm((p) => ({ ...p, title: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
            <select value={minForm.meetingType} onChange={(e) => setMinForm((p) => ({ ...p, meetingType: e.target.value as MinutesRecord['meetingType'] }))} className="h-10 px-3 border border-slate-200 rounded-xl bg-white">
              <option>District Council</option>
              <option>Presbytery</option>
              <option>Local Session</option>
              <option>Secretariat</option>
              <option>Ministry Executive</option>
              <option>General</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="date" value={minForm.meetingDate} onChange={(e) => setMinForm((p) => ({ ...p, meetingDate: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
            <input placeholder="Chairperson" value={minForm.chairperson} onChange={(e) => setMinForm((p) => ({ ...p, chairperson: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
            <input placeholder="Secretary" value={minForm.secretary} onChange={(e) => setMinForm((p) => ({ ...p, secretary: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Venue (optional)" value={minForm.venue} onChange={(e) => setMinForm((p) => ({ ...p, venue: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
            {editingMinutes && (
              <select disabled={!isSuperadmin} value={minForm.status} onChange={(e) => setMinForm((p) => ({ ...p, status: e.target.value as MinutesRecord['status'] }))} className="h-10 px-3 border border-slate-200 rounded-xl bg-white disabled:bg-slate-50">
                <option value="Draft">Draft</option>
                <option value="Submitted">Submitted</option>
                <option value="Approved">Approved</option>
              </select>
            )}
          </div>
          <textarea rows={2} placeholder="Agenda items" value={minForm.agenda} onChange={(e) => setMinForm((p) => ({ ...p, agenda: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
          <textarea rows={3} placeholder="Key discussion points" value={minForm.discussion} onChange={(e) => setMinForm((p) => ({ ...p, discussion: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
          <textarea rows={2} placeholder="Decisions & resolutions" value={minForm.decisions} onChange={(e) => setMinForm((p) => ({ ...p, decisions: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              {editingMinutes && isSuperadmin && (
                <button type="button" onClick={() => void handleDeleteMinutes(editingMinutes)} className="h-10 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setMinOpen(false); setEditingMinutes(null); }} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">{editingMinutes ? 'Save Changes' : 'Save Minutes'}</button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal open={docOpen} onClose={() => setDocOpen(false)} title="Upload Document" maxWidth="md">
        <form onSubmit={handleSaveDoc} className="space-y-3 text-sm">
          <input required placeholder="Document Title *" value={docForm.title} onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          <div className="grid grid-cols-2 gap-2.5">
            <select value={docForm.category} onChange={(e) => setDocForm((p) => ({ ...p, category: e.target.value as DocumentRecord['category'] }))} className="h-10 px-3 border border-slate-200 rounded-xl bg-white">
              <option>Official Letter</option>
              <option>Circular</option>
              <option>Policy</option>
              <option>Minutes</option>
              <option>Financial Sheet</option>
              <option>Return</option>
              <option>Other</option>
            </select>
            <select value={docForm.visibility} onChange={(e) => setDocForm((p) => ({ ...p, visibility: e.target.value as DocumentRecord['visibility'] }))} className="h-10 px-3 border border-slate-200 rounded-xl bg-white">
              <option value="district">District Staff</option>
              <option value="local">Local &amp; District</option>
              <option value="restricted">Restricted</option>
            </select>
          </div>
          <input type="file" onChange={(e) => handleFilePick(e.target.files?.[0])} className="w-full text-xs border border-dashed border-slate-300 rounded-xl p-3 bg-slate-50" />
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setDocOpen(false)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Save Document</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(activeTemplate)} onClose={() => setActiveTemplate(null)} title={activeTemplate?.name || 'Template'} maxWidth="lg">
        {activeTemplate && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              generateTemplatePdf(
                activeTemplate.name,
                activeTemplate.defaultHeader,
                activeTemplate.fields.map((f) => ({ label: f.label, value: templateValues[f.key] || '' }))
              );
              notify('PDF generated.', 'success');
              setActiveTemplate(null);
            }}
            className="space-y-3 text-sm"
          >
            {activeTemplate.fields.map((f) => (
              <div key={f.key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{f.label}</label>
                {f.type === 'textarea' ? (
                  <textarea rows={3} value={templateValues[f.key] || ''} onChange={(e) => setTemplateValues((p) => ({ ...p, [f.key]: e.target.value }))} className="w-full p-3 border border-slate-200 rounded-xl" />
                ) : (
                  <input type={f.type} value={templateValues[f.key] || ''} onChange={(e) => setTemplateValues((p) => ({ ...p, [f.key]: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
                )}
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setActiveTemplate(null)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
                <Download className="w-4 h-4" /> Export PDF
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
