import React, { useEffect, useMemo, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { storageService } from '../../services/storageService';
import { AuditLog } from '../../types/chms';

export const AuditLogsView: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const [logs, setLogs] = useState<AuditLog[]>(() => storageService.getAuditLogs());
  const [severity, setSeverity] = useState('all');

  useEffect(() => {
    const reload = () => setLogs(storageService.getAuditLogs());
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (severity !== 'all' && l.severity !== severity) return false;
      if (q && !`${l.action} ${l.module} ${l.userName} ${l.details}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [logs, severity, searchQuery]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl">
          <option value="all">All Severities ({logs.length})</option>
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            <ScrollText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No audit events recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Timestamp</th>
                  <th className="text-left px-4 py-3 font-semibold">User</th>
                  <th className="text-left px-4 py-3 font-semibold">Action</th>
                  <th className="text-left px-4 py-3 font-semibold">Module</th>
                  <th className="text-left px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap">{new Date(l.timestamp).toLocaleString()}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">{l.userName}</td>
                    <td className={`px-4 py-2.5 font-semibold whitespace-nowrap ${l.severity === 'critical' ? 'text-rose-700' : l.severity === 'warning' ? 'text-amber-700' : 'text-slate-800'}`}>{l.action}</td>
                    <td className="px-4 py-2.5 text-slate-600">{l.module}</td>
                    <td className="px-4 py-2.5 text-slate-700">{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
