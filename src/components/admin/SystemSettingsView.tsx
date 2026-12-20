import React, { useEffect, useState } from 'react';
import { Database, Download, Image as ImageIcon, RefreshCw, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { indexedDbService } from '../../services/indexedDbService';
import { isFirebaseConfigured } from '../../lib/firebase';
import { uploadBrandingLogo } from '../../services/firebaseStorageService';
import { canSyncFirestore } from '../../services/firestoreService';
import { compressImageFile } from '../../lib/imageUtils';
import { AppSettings } from '../../types/chms';
import { ChurchLogo } from '../common/ChurchLogo';
import { useToast } from '../common/ToastProvider';

export const SystemSettingsView: React.FC = () => {
  const { currentUser } = useAuth();
  const { notify } = useToast();

  const [form, setForm] = useState<AppSettings>(() => storageService.getSettings());
  const [queueCount, setQueueCount] = useState(0);
  const [dbStatus, setDbStatus] = useState<string>('');
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    void indexedDbService.listQueue().then((q) => setQueueCount(q.length));
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    storageService.saveSettings(form, currentUser);
    notify('District settings saved and applied to reports and branding.', 'success');
  };

  const handleLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      if (canSyncFirestore()) {
        const uploaded = await uploadBrandingLogo(file);
        setForm((p) => ({ ...p, logoUrl: uploaded.downloadUrl }));
        notify('Logo uploaded to Firebase Storage — click Save Settings to apply.', 'info');
      } else {
        const dataUrl = await compressImageFile(file, 256, 0.9);
        setForm((p) => ({ ...p, logoUrl: dataUrl }));
        notify('Logo loaded locally — click Save Settings to apply.', 'info');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Logo upload failed.', 'error');
    }
  };

  const handleExportBackup = () => {
    const json = storageService.exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `buoho-chms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('JSON backup downloaded.', 'success');
  };

  const handleTestDb = async () => {
    setTesting(true);
    const res = await storageService.testFirebaseConnection();
    setTesting(false);
    setDbStatus(res.message);
    notify(res.message, res.ok ? 'success' : 'info');
  };

  return (
    <div className="max-w-3xl space-y-5">
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <ChurchLogo size="lg" label={form.logoLabel} customLogoUrl={form.logoUrl} />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Official Branding &amp; District Details</h3>
              <p className="text-xs text-slate-500">Used dynamically across sidebar, login screen, and exported PDFs.</p>
            </div>
          </div>
          <label className="cursor-pointer h-9 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 shrink-0">
            <ImageIcon className="w-3.5 h-3.5" /> Upload Logo
            <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleLogoUpload(e.target.files?.[0])} />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Organization Name</label>
            <input value={form.organizationName} onChange={(e) => setForm({ ...form, organizationName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Area Name</label>
            <input value={form.areaName} onChange={(e) => setForm({ ...form, areaName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">District Name</label>
            <input value={form.districtName} onChange={(e) => setForm({ ...form, districtName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Logo Ribbon Label</label>
            <input value={form.logoLabel} onChange={(e) => setForm({ ...form, logoLabel: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">District Pastor (PDF Signatory)</label>
            <input value={form.pastorName} onChange={(e) => setForm({ ...form, pastorName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">District Clerk / Secretary</label>
            <input value={form.clerkName} onChange={(e) => setForm({ ...form, clerkName: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Country</label>
            <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Timezone</label>
            <input value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl font-mono text-xs" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Code</label>
            <input value={form.currencyCode} onChange={(e) => setForm({ ...form, currencyCode: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Symbol</label>
            <input value={form.currencySymbol} onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })} className="w-full h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" className="h-10 px-5 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>
      </form>

      {/* Database & Backup */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-[#12307D]" /> Persistence &amp; Synchronization
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Firebase configured: <strong>{isFirebaseConfigured() ? 'Yes' : 'No (Local Offline Mode)'}</strong> &middot; Queued sync items: <strong className="tabular-nums">{queueCount}</strong>
            </p>
            {dbStatus && <p className="text-xs text-slate-700 mt-1.5">{dbStatus}</p>}
          </div>
          <button type="button" onClick={() => void handleTestDb()} disabled={testing} className="h-9 px-3.5 bg-slate-100 hover:bg-slate-200 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 shrink-0 cursor-pointer">
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} /> Test Connection
          </button>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-600">Download a complete JSON snapshot of all current records for safe backup.</div>
          <button type="button" onClick={handleExportBackup} className="h-9 px-3.5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 shrink-0 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Backup JSON
          </button>
        </div>
      </div>
    </div>
  );
};
