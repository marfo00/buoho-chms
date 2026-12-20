import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Lock, Plus, SlidersHorizontal, Unlock, UserCog } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import {
  createManagedUser,
  formatFirebaseAuthError,
  listAllUsers,
  profileToUser,
  sendResetEmailForAccount,
  updateManagedUser,
} from '../../services/firebaseAuthService';
import { ROLE_LABELS } from '../../lib/permissions';
import { Permission, Role, User } from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

export const UserManagementView: React.FC = () => {
  const { currentUser } = useAuth();
  const { notify } = useToast();

  const assemblies = storageService.getAssemblies();
  const officers = storageService.getOfficers();

  const [users, setUsers] = useState<Omit<User, 'permissions'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
      const profiles = await listAllUsers();
      setUsers(profiles.map(profileToUser));
    } catch (err) {
      notify(formatFirebaseAuthError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const asm = assemblies.find((a) => a.id === form.assemblyId);
      const isLocal = form.role === 'local_presiding_elder' || form.role === 'local_secretary';
      const created = await createManagedUser({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
        password: form.password,
        districtId: currentUser?.districtId || 'dist-buoho',
        districtName: currentUser?.districtName || 'Buoho District',
        assemblyId: isLocal ? form.assemblyId : undefined,
        assemblyName: isLocal ? asm?.name : undefined,
        linkedOfficerId: form.linkedOfficerId || undefined,
      });
      storageService.addAuditLog(currentUser, 'User Created', 'Users', `Created Firebase account "${created.username}" (${created.role}).`, 'info');
      setCreateOpen(false);
      setForm({ name: '', username: '', email: '', phone: '', role: 'local_secretary', assemblyId: assemblies[0]?.id || '', linkedOfficerId: '', password: '' });
      notify(`Created user account "${created.username}".`, 'success');
      await loadUsers();
    } catch (err) {
      notify(formatFirebaseAuthError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (u: Omit<User, 'permissions'>) => {
    const nextStatus = u.status === 'active' ? 'locked' : 'active';
    try {
      await updateManagedUser(u.id, { status: nextStatus });
      storageService.addAuditLog(currentUser, 'User Status Changed', 'Users', `${u.username} set to ${nextStatus}.`, 'warning');
      notify(`Account "${u.username}" is now ${nextStatus}.`, 'success');
      await loadUsers();
    } catch (err) {
      notify(formatFirebaseAuthError(err), 'error');
    }
  };

  const resetPassword = async (u: Omit<User, 'permissions'>) => {
    try {
      if (!u.email || !u.email.includes('@')) {
        notify(
          `Add a real email address for "${u.username}" to send a Firebase password reset link, or reset from Firebase Console → Authentication.`,
          'info'
        );
        return;
      }
      await sendResetEmailForAccount(u.email);
      storageService.addAuditLog(currentUser, 'Password Reset', 'Users', `Sent Firebase password reset email for "${u.username}".`, 'warning');
      notify(`Password reset email sent to ${u.email}.`, 'success');
    } catch (err) {
      notify(formatFirebaseAuthError(err), 'error');
    }
  };

  const toggleFormConfigPermission = async (u: Omit<User, 'permissions'>) => {
    const current: Permission[] = u.extraPermissions || [];
    const hasGrant = current.includes('membership_form.configure');
    const next: Permission[] = hasGrant
      ? current.filter((p) => p !== 'membership_form.configure')
      : [...current, 'membership_form.configure'];
    try {
      await updateManagedUser(u.id, { extraPermissions: next });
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
    } catch (err) {
      notify(formatFirebaseAuthError(err), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          System user accounts are managed via Firebase Authentication and Firestore, separate from Church Officer records.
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
            <input type="email" placeholder="Contact Email (optional)" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
            <input placeholder="Phone (optional)" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="h-10 px-3 border border-slate-200 rounded-xl" />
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
            <button type="submit" disabled={submitting} className="h-10 px-5 bg-[#0B1B4F] disabled:opacity-60 text-white text-xs font-semibold rounded-xl cursor-pointer">
              {submitting ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
