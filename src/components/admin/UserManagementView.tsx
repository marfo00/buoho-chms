import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { Role, User } from '../../types/chms';
import { PersonAvatar } from '../common/PersonAvatar';
import {
  UserCog,
  Lock,
  Unlock,
  Shield,
  Plus,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  X,
  Search,
} from 'lucide-react';

export const UserManagementView: React.FC = () => {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>(storageService.getUsers());
  const assemblies = storageService.getAssemblies();
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);

  // New User Form State
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('district_clerk');
  const [assemblyId, setAssemblyId] = useState(assemblies[0]?.id || '');

  const filteredUsers = users.filter((u) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const handleToggleLock = (user: User) => {
    storageService.toggleUserLock(user.id, currentUser || undefined);
    setUsers(storageService.getUsers());
  };

  const handleResetPassword = (user: User) => {
    storageService.logAction(
      currentUser?.id || 'admin',
      currentUser?.name || 'Superadmin',
      'superadmin',
      'RESET_PASSWORD',
      'User Management',
      `Temporary credentials reset issued for @${user.username} (${user.name})`
    );
    setResetSuccessMsg(`Temporary password issued for @${user.username}: TempPass#${Math.floor(1000 + Math.random() * 9000)}`);
    setTimeout(() => setResetSuccessMsg(null), 5000);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !name.trim()) return;

    let portalType: any = 'district_secretariat';
    let jurisdictionLevel: any = 'district';
    let targetAssembly: any = undefined;

    if (role === 'superadmin') {
      portalType = 'superadmin';
      jurisdictionLevel = 'global';
    } else if (role === 'district_pastor') {
      portalType = 'district_pastor';
      jurisdictionLevel = 'district';
    } else if (role === 'district_clerk') {
      portalType = 'district_secretariat';
      jurisdictionLevel = 'district';
    } else {
      portalType = 'local_assembly';
      jurisdictionLevel = 'local';
      targetAssembly = assemblies.find((a) => a.id === assemblyId);
    }

    const permissions = storageService.getUsers().find((u) => u.role === role)?.permissions || [];

    storageService.createUser(
      {
        username: username.trim().toLowerCase(),
        name: name.trim(),
        email: email.trim() || `${username.trim()}@chms.cop.gh`,
        phone: phone.trim() || '+233 24 000 0000',
        role,
        portalType,
        jurisdictionLevel,
        districtId: 'dist-buoho',
        districtName: 'Buoho District',
        assemblyId: targetAssembly?.id,
        assemblyName: targetAssembly?.name,
        status: 'active',
        lastLogin: 'Never',
        permissions,
      },
      currentUser || undefined
    );

    setUsers(storageService.getUsers());
    setIsAddUserModalOpen(false);
    // Reset form
    setUsername('');
    setName('');
    setEmail('');
    setPhone('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-50 text-purple-700">
              <UserCog className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">System User &amp; Credential Administration</h2>
              <p className="text-xs text-slate-500">
                Restricted to Superadmin: Manage login accounts, access roles, account locking, and security credentials
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsAddUserModalOpen(true)}
          className="px-4 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center gap-2 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Provision System Account</span>
        </button>
      </div>

      {resetSuccessMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2.5 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{resetSuccessMsg}</span>
        </div>
      )}

      {/* Search Input */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search account by username, name, or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>
      </div>

      {/* Users Table & Mobile Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Mobile Users Cards (sm:hidden) */}
        <div className="block sm:hidden divide-y divide-slate-100">
          {filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No user accounts found matching query.
            </div>
          ) : (
            filteredUsers.map((user) => (
              <div key={user.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <PersonAvatar
                      photoUrl={user.avatar}
                      name={user.name}
                      role={user.role}
                      size="md"
                    />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm leading-tight">{user.name}</h4>
                      <span className="font-mono text-xs text-slate-500">@{user.username}</span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      user.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        user.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    ></span>
                    {user.status.toUpperCase()}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                  <span className="px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-800 text-[10px] capitalize">
                    {user.role.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {user.jurisdictionLevel === 'global'
                      ? 'Global Admin'
                      : user.jurisdictionLevel === 'district'
                      ? 'Buoho District'
                      : user.assemblyName?.replace(' Assembly', '') || 'Local'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-[10px] text-slate-400">Portal: {user.portalType.replace(/_/g, ' ')}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleResetPassword(user)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                    <button
                      onClick={() => handleToggleLock(user)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        user.status === 'locked'
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      {user.status === 'locked' ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Unlock</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Lock</span>
                        </>
                      )}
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
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-5 py-3.5">User Identity &amp; Login</th>
                <th className="px-5 py-3.5">System Role</th>
                <th className="px-5 py-3.5">Portal Gateway</th>
                <th className="px-5 py-3.5">Jurisdiction Scope</th>
                <th className="px-5 py-3.5">Account Status</th>
                <th className="px-5 py-3.5 text-right">Security Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <PersonAvatar
                        photoUrl={user.avatar}
                        name={user.name}
                        role={user.role}
                        size="md"
                      />
                      <div>
                        <div className="font-bold text-slate-900 text-sm leading-tight">{user.name}</div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">@{user.username}</div>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200 capitalize">
                      {user.role.replace(/_/g, ' ')}
                    </span>
                  </td>

                  <td className="px-5 py-4 font-semibold text-slate-700 capitalize">
                    {user.portalType.replace(/_/g, ' ')}
                  </td>

                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-800">
                      {user.jurisdictionLevel === 'global'
                        ? 'Global / System-Wide'
                        : user.jurisdictionLevel === 'district'
                        ? 'Buoho District'
                        : user.assemblyName || 'Local Assembly'}
                    </div>
                    <div className="text-[10px] text-slate-400 capitalize">
                      {user.jurisdictionLevel} Level
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        user.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          user.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                      ></span>
                      {user.status.toUpperCase()}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleResetPassword(user)}
                        title="Reset Credentials"
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleToggleLock(user)}
                        title={user.status === 'locked' ? 'Unlock Account' : 'Lock Account'}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          user.status === 'locked'
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        }`}
                      >
                        {user.status === 'locked' ? (
                          <Unlock className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provision Account Modal */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Provision System Account</h3>
                <p className="text-xs text-slate-500">Create login credentials for authorized personnel</p>
              </div>
              <button
                onClick={() => setIsAddUserModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Username (Login ID)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. pastor.boateng or clerk.adjei"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Legal Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bro. Emmanuel Adjei"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="superadmin">Superadmin</option>
                    <option value="district_pastor">District Pastor</option>
                    <option value="district_clerk">District Secretariat / Clerk</option>
                    <option value="local_presiding_elder">Local Presiding Elder</option>
                    <option value="local_secretary">Local Secretary</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+233 24 000 0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              {(role === 'local_presiding_elder' || role === 'local_secretary') && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Local Assembly</label>
                  <select
                    value={assemblyId}
                    onChange={(e) => setAssemblyId(e.target.value)}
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
                <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="user@cop.gh"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
