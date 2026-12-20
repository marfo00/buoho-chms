import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Lock, Plus, SlidersHorizontal, Unlock, UserCog } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { ROLE_LABELS } from '../../lib/permissions';
import { Role, User } from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

export const UserManagementView: React.FC = () => {
  const { currentUser, apiFetch } = useAuth();
  const { notify } = useToast();

  const assemblies = storageService.getAssemblies();
  const officers = storageService.getOfficers();

  const [users, setUsers] = useState<Omit<User, 'permissions'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [resetResult, setResetResult] = useState<{ username: string; password: string } | null>(null);

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    role: 'local_secretary' as Role,
    assemblyId: assemblies[0]?.id || '',
    linkedOfficerId: '',
    password: '',
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const asm = assemblies.find((a) => a.id === form.assemblyId);
    const res = await apiFetch('/api/auth/users', {
      method: 'POST',
      body: JSON.stringify({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
        password: form.password,
        assemblyId: form.role === 'local_presiding_elder' || form.role === 'local_secretary' ? form.assemblyId : undefined,
        assemblyName: form.role === 'local_presiding_elder' || form.role === 'local_secretary' ? asm?.name : undefined,
        linkedOfficerId: form.linkedOfficerId || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Could not create user.', 'error');
      return;
    }
    storageService.addAuditLog(currentUser, 'User Created', 'Users', `Created account "${data.user.username}" (${data.user.role}).`, 'info');
    setCreateOpen(false);
    setForm({ name: '', username: '', email: '', phone: '', role: 'local_secretary', assemblyId: assemblies[0]?.id || '', linkedOfficerId: '', password: '' });
    notify(`Created user account "${data.user.username}".`, 'success');
    await loadUsers();
  };

  const toggleStatus = async (u: Omit<User, 'permissions'>) => {
    const nextStatus = u.status === 'active' ? 'locked' : 'active';
    const res = await apiFetch(`/api/auth/users/${u.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Failed updating status.', 'error');
      return;
    }
    storageService.addAuditLog(currentUser, 'User Status Changed', 'Users', `${u.username} set to ${nextStatus}.`, 'warning');
    notify(`Account "${u.username}" is now ${nextStatus}.`, 'success');
    await loadUsers();
  };

  const resetPassword = async (u: Omit<User, 'permissions'>) => {
    const res = await apiFetch(`/api/auth/users/${u.id}/reset-password`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Password reset failed.', 'error');
      return;
    }
    storageService.addAuditLog(currentUser, 'Password Reset', 'Users', `Issued server-hashed temporary password for "${u.username}".`, 'warning');
    setResetResult({ username: data.username, password: data.temporaryPassword });
  };

  const toggleFormConfigPermission = async (u: Omit<User, 'permissions'>) => {
    const current = u.extraPermissions || [];
    const hasGrant = current.includes('membership_form.configure');
    const next = hasGrant
      ? current.filter((p) => p !== 'membership_form.configure')
      : [...current, 'membership_form.configure'];
    const res = await apiFetch(`/api/auth/users/${u.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ extraPermissions: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Could not update permission.', 'error');
      return;
    }
    storageService.addAuditLog(
      currentUser,
      hasGrant ? 'Form Config Revoked' : 'Form Config Authorized',
      'Users',
      `${hasGrant ? 'Revoked' : 'Granted'} membership form configuration access for "${u.username}".`,
      'warning'
    );
    notify(
      hasGrant
        ? `Revoked Form Configuration access for "${u.username}".`
        : `Authorized "${u.username}" to configure the Membership Registration Form.`,
      'success'
    );
    await loadUsers();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          System user accounts are strictly separate from Church Officer records. All passwords are hashed on the server.
        </p>
        <button type="button" onClick={() => setCreateOpen(true)} className="h-9 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
          <Plus className="w-3.5 h-3.5 text-[#F8C300]" /> Create Account
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">Loading accounts...</div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            <UserCog className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No accounts found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">User</th>
                  <th className="text-left px-4 py-3 font-semibold">Role</th>
                  <th className="text-left px-4 py-3 font-semibold">Scope</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-right px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="text-xs font-mono text-slate-500">{u.username}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{ROLE_LABELS[u.role]}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{u.assemblyName || u.districtName}</td>
                    <td className="px-4 py-3 text-xs">
                      <span className={u.status === 'active' ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                        {u.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center flex-wrap justify-end gap-2">
                        {u.role === 'district_clerk' && (
                          <button
                            type="button"
                            onClick={() => void toggleFormConfigPermission(u)}
                            className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              (u.extraPermissions || []).includes('membership_form.configure')
                                ? 'bg-[#0B1B4F] text-[#F8C300]'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                            title="Allow or revoke access to Membership Form Configuration"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            {(u.extraPermissions || []).includes('membership_form.configure')
                              ? 'Form Config: On'
                              : 'Form Config: Off'}
                          </button>
                        )}
                        <button type="button" onClick={() => void resetPassword(u)} className="h-8 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                          <KeyRound className="w-3 h-3" /> Reset Password
                        </button>
                        {u.id !== currentUser?.id && (
                          <button type="button" onClick={() => void toggleStatus(u)} className="h-8 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                            {u.status === 'active' ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                            {u.status === 'active' ? 'Lock' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create System User Account" maxWidth="lg">
        <form onSubmit={handleCreate} className="space-y-3 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
            <input required placeholder="Username *" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as Role }))} className="h-10 px-3 border border-slate-200 rounded-xl bg-white">
              {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
            <input required type="password" minLength={8} placeholder="Initial Password (min 8 chars) *" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
          </div>
          {(form.role === 'local_presiding_elder' || form.role === 'local_secretary') && (
            <select value={form.assemblyId} onChange={(e) => setForm((p) => ({ ...p, assemblyId: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white">
              {assemblies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          )}
          <select value={form.linkedOfficerId} onChange={(e) => setForm((p) => ({ ...p, linkedOfficerId: e.target.value }))} className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white text-xs">
            <option value="">Optional: link to an existing Church Officer record</option>
            {officers.map((o) => <option key={o.id} value={o.id}>{o.fullName} ({o.localAssemblyName})</option>)}
          </select>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setCreateOpen(false)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">Create Account</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(resetResult)} onClose={() => setResetResult(null)} title="Temporary Password Issued" maxWidth="sm">
        {resetResult && (
          <div className="space-y-3 text-sm">
            <p className="text-xs text-slate-600">
              Share this temporary password securely with <strong>{resetResult.username}</strong>. It is now stored hashed on the server and will not be shown again.
            </p>
            <div className="p-3 rounded-xl bg-slate-100 font-mono text-sm font-bold text-slate-900 text-center select-all">
              {resetResult.password}
            </div>
            <button type="button" onClick={() => setResetResult(null)} className="w-full h-10 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">
              Done
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};
